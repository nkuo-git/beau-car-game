// ---- 內湖（真的地圖）：Nick 最後一次匯出的 OpenStreetMap（neihu3.osm）整個範圍，約 1.76 × 1.36 公里（neihu-conv.mjs → neihu-data.js）----
// Nick 2026-10-04「從西湖站到文德站這一代附近」「港墘路 × 內湖路一段」；地圖資料 © OpenStreetMap 貢獻者（ODbL）：在內湖的時候畫面上要寫（neihu.src.js）
// 位置：直線加速賽道西頭（起跑線西邊 x −47）往南穿過護欄的口（x −57.5…−37，跟北邊去賽車場的口對稱），聯外道路沿著賽道南邊（z 22）往東，
//   穿過西邊的山谷，接到內湖路一段（範圍的西邊，世界約 (1480, −40)）；不經過起跑區（x −14…0：慢慢開進去會被拉去比直線加速），賽道東邊的盡頭照舊
//   內湖的中心（港墘路口）在世界的 NEIHU_DATA.at（約 (2102, 200)）；範圍＝匯出的長方形（邊上綠籬、路上「道路施工」的欄杆），外面一圈山（北邊最高：金面山）
//   北＝−z（跟遊戲一樣），1 公尺＝1 公尺（真的大小）
// 世界座標跟 village.js、drive.js 一樣：x 往東、y 往上、z 往南
// 【API】
//   await neihuFonts();                       招牌、路名牌的中文字
//   const N = buildNeihu(V, { renderer });    V＝buildVillage() 回傳的（buildCircuit 之後）；內湖加進 V（V.group、V.places.neihu、V.colliders、V.roads（聯外道路）、V.bounds、V.mapBounds、V.mapLive、V.info.neihu）
//     V.surfaceAt、V.route 包一層：內湖、聯外道路照這裡算（大路 0、小路／人行道／水泥地 3、公園草地 1），外面完全照舊
//     V.route(x, z, 'neihu')：從世界任何地方開到內湖（港墘站下面）；在內湖裡往外的目的地：照路網（單行道照方向）開出去，再接原本的
//     V.places.neihu：{ name: '內湖', pos, zone（港墘站下面的內湖路一段）, spawn }
//     V.npcRoads：路上的車、走路的人用的內湖的路 [{ kind: 'main'|'street'|'alley', w, pts, ow（1 單行道）, so（人行道離中線多遠）}]（npc.js；修 10）
//   N.inside(x, z)：在內湖（範圍裡、聯外道路上）；N.update(camera)：每一幀（遠的格子收起來）；N.info：{ meshes, tris, colliders, buildings, ms }；N.dispose()
// 效能：房子照 250 公尺一格合併成一個網格（牆、屋頂、騎樓、頂樓加蓋、高架、車站都是同一個材質：一張 2048×1024 的貼圖，
//   著色器裡 fract() 重複一格一格的窗戶，所以一面牆只要兩個四邊形）；路、人行道、標線、地面 500 公尺一格；樹 250 公尺一格 InstancedMesh（山上的樹一個、八面體）；
//   路名牌、直立招牌一個網格；沒有法線（flatShading）；遠的格子不畫（房子 1300、地面 1500、標線 420、樹 400 公尺）
import * as THREE from 'three';
import { NEIHU_DATA } from './neihu-data.js';
import { HOME_SITES, homeFront } from './village.js';
import { TOWER_RAMP } from './tower.js';
import { NTUN_LINK } from './hills.js'; // 第 85 批：內湖隧道（彎的）的中線
import { nhPass, nhSchoolSign } from './nhpass.js';
import { nhSlope } from './nhslope.js';
import { nhWende, nhArcWindow } from './nhwende.js';
import { nhObservedWall, nhShowroom, nhHomeFront } from './nhobserved.js';
import { nhTrim, nhSpecialFace, nhPlaza, nhPartialFace, nhEntryWall, nhLaneFront, nhZhou } from './nhsurvey.js';
import { nhBlockWall } from './nhblocks.js';
import { nhDistrict } from './nhdistrict.js';
import { nhLaneSigns } from './nhsigns.js';
import { NH_EXTRA_SHOPS, nhStoreBay } from './nhstores.js';
import { nhFronts, NH_ROWS, NH_SIGNS } from './nhfronts.js';
import { nhStreetPrep, nhStreetBuild, NH_STREET_TEXT } from './nhstreet.js'; // 第 72 批：內湖的街景（江南街、內湖路、環山路）
import { MRT_TEXT, mrtKeepOut, mrtHits, GQ_SPAN, gqMedianHeight } from './mrt.js'; // 第 78 批：捷運站（mrt.js 蓋；這裡只留軌道、隔音牆）
import { vdNear, VD_PATH, vdEndDist, VD_REST, inRest, VD_TEXT } from './viaduct.js';
import { REST_TEXT } from './vdrest.js'; import { VDS_TEXT } from './vdsign.js'; // 第 92 批：休息站的字 // 第 91 批：高架橋下面的房子不蓋；下來的那條巷子不封起來
const NH_MRT_V2 = true; // 第 78 批：車站、出入口、站名牌交給 mrt.js（false＝以前畫上去的站房）

// 打包（build-art.mjs、build-app.mjs）：整個包在一個函式裡，只露出下面這些名字
export const { buildNeihu, neihuFonts, NEIHU_TEXT, NEIHU_KEEP, nhRoadStroke } = (() => {
const TAU = Math.PI * 2;
// 第 92 批：交流道下去的大馬路（buildNeihu 一開始把這幾條路變寬）：[路的號碼, 名字（對不上就不改）]
const NH_BIG = [[67, '成功路二段456巷'], [60, '陽光街'], [4, '文德路208巷']], NH_BIG_W = 21, NH_BIG_SW = 3.6;
const SANS = '"Noto Sans TC", "PingFang TC", "Microsoft JhengHei", "Heiti TC", "WenQuanYi Zen Hei", sans-serif';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const ss = (e0, e1, v) => { const t = clamp((v - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hh = (i, k) => { let h = Math.imul(i + 1, 0x9e3779b1) ^ Math.imul(k + 7, 0x85ebca6b); h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; return (h >>> 0) / 4294967296; }; // 照編號固定的亂數
function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function fitFont(g, text, maxW, px, w = 700) { let s = px; for (; s > 8; s -= 1) { g.font = `${w} ${s}px ${SANS}`; if (g.measureText(text).width <= maxW) break; } return s; }
function segD2(px, pz, ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1e-9; let t = ((px - ax) * dx + (pz - az) * dz) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = ax + dx * t - px, ez = az + dz * t - pz; return ex * ex + ez * ez; }
function inPoly(P, x, z) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
const rotOf = (ux, uz) => Math.atan2(-uz, ux); // rotation.y：本地 +x 轉到 (ux, uz)

// ---- 店的招牌字（一般的店名，沒有牌子）----
const NH_VARIETY = true; // 第 28 批（Nick 2026-10-23「內湖的房子都要不一樣」）：每間房子不一樣（12 種一樓住家、側牆、更多店面、女兒牆、水塔、太陽能、加蓋、斜屋頂、遮雨棚、冷氣）；Nick 2026-10-23 看過範例說「照這樣做」（試做頁 v47）
const SHOPS = ['早餐', '豆漿', '麵店', '便當', '小吃', '水餃', '飲料', '咖啡', '藥局', '診所', '牙醫', '眼鏡', '文具', '書局', '洗衣', '美髮', '水電', '五金', '機車行', '寵物', '花店', '麵包', '鍋貼', '滷味', '火鍋', '補習班', '房屋', '冰店', '牛肉麵', '自助餐'];
// 第 76 批（Nick 2026-11-08「內湖的店每間都要不一樣 房子也不要一樣」）：每家店自己的名字＝前面的字 × 賣什麼（都是自己編的，沒有真的店）；shopAtlas 一次畫 424 個招牌，店照順序輪著用
const SHOP_PRE = ['王記', '阿財', '小林', '阿明', '港墘', '內湖', '碧湖', '西湖', '幸福', '好吃', '金好', '永安', '快樂', '美好', '新新', '老王', '阿嬤', '旺旺', '大同', '一品', '老街', '阿婆', '鴻運', '日日', '小馬', '黑熊', '大橘', '綠光', '星星', '月亮', '三好', '來來', '好棒', '元氣', '甜甜', '風車', '小豬', '大象', '長頸鹿', '彩虹'];
const SHOP_KIND = ['早餐店', '豆漿店', '牛肉麵', '便當', '小吃', '水餃', '飲料店', '咖啡', '藥局', '診所', '牙醫', '眼鏡', '文具', '書局', '洗衣店', '美髮', '水電', '五金', '機車行', '寵物店', '花店', '麵包店', '鍋貼', '滷味', '火鍋', '補習班', '房屋', '冰店', '自助餐', '手機行',
  '彩券行', '修車廠', '影印', '麵館', '鹹酥雞', '珍珠奶茶', '茶行', '鐘錶', '服飾', '童裝', '鞋店', '電器行', '網咖', '按摩', '美甲', '中醫', '燒烤', '壽司', '披薩', '炸雞', '蛋糕', '茶葉蛋', '玩具店', '腳踏車', '釣具', '水族館', '棉被', '窗簾', '鎖店', '相館'];
const SHOP_SUB = ['歡迎光臨', '營業中', '外帶', '24小時', '老店', '新開幕', '可外送', '好吃便宜', '每天新鮮', '手工'];
const BOARD = ['道路施工', '請改道', '內湖', '港墘', '往', '越野車場', '村子', '站'];
const D = NEIHU_DATA;
const trailNames=[...new Set(D.trails.map(t=>t[0]))];
// 聯外道路（Nick 2026-10-05「去內湖的路太遠了 可以大概三四百公尺遠就好」）：越野車場的水泥路（offroad.js 的 ACCESS）在村子南邊的口（x −112、z 94）往南直走，
//   約 350 公尺接到內湖西北角的環山路二段（範圍的位置在 neihu-conv.mjs 的 BOX_AT）
const LINK_J = [-112, 94];
const NEIHU_KEEP = []; // race.src.js：賽道旁邊的樹不要種在聯外道路上（x0, z0, x1, z1）：聯外道路不經過賽道了
const RIDGE_Z = 232; // 越野車場（圍籬 z 196、外面一圈地形到 z 229）南邊：內湖北邊那道矮山脊從這裡起
// 世界本來的草地（village.js 的 ground、race.src.js 的賽道草地）在哪裡：內湖的山在這上面平的地方壓低一點（草地蓋過去），範圍裡面挖掉（carveWorld）
const worldGround = (x, z) => (x >= -1450 && x <= -62 && Math.abs(z) <= 880) || (x > -62 && x <= 1300 && Math.abs(z) <= 1150);
// 江南街兩旁的街廓。端點用遊戲公尺，面向街道時從右排到左。
// 各戶記面寬比例、用途、虛構招牌、底色、字色和側招。看不清的店只做門窗。
const JN_ROWS = [
  [[499,1474],[517,1462.6],13,4,'white',[
    [6,'meal','茗福燒臘','fff9dc','c44e37'],[7,'cart','汪家福州乾麵','732253','fff2bc']]],
  [[519,1461.4],[526,1457],13,4,'white',[[8,'steps','韓饗宮','28242a','e7d6ac','韓式料理']]],
  [[528,1455.5],[551,1443],13,5,'red',[
    [5,'tea','珉茶','cfb073','362f2a'],[4,'plain'],[5,'wood','炭烤吐司','eddeca','654938'],
    [5,'tea','得甄 烏龍茶','1960ae','fafafa']]],
  [[553,1447],[578,1433],9,12,'stone',[]],
  [[572,1428.8],[581,1423.7],5,1,'stone',[[9,'mart','萊樂福 24H','f3f0dd','225699']]],
  [[595,1416],[624,1397.4],12,5,'orange',[
    [5.7,'tea','可布可 熟成紅茶','123950','ffecca','紅茶'],[5.6,'cart','八芳雲吉 鍋貼','b52119','ffedaf','鍋貼'],
    [2.3,'door'],[4.3,'meal','海南雞飯','f6c04c','382115','海南雞飯'],[4.6,'meal','豐和便當','f9dfc3','352827'],
    [5,'tea','鮮喝到 台灣茶','f3f5eb','956c28','台灣茶'],[4.4,'plain','藍舍奶茶','1743a4','ffffff'],
    [2.2,'door'],[5.6,'meal','港味榮華餐館','b72231','ffdeae'],[4,'shutter','早點 刈包','fff6e5','ae3434']]],
  [[637.5,1388.3],[665,1363],10,5,'orange',[
    [5,'tea','上羽林 鮮奶茶','282627','fef5e7','瑞康診療所'],[3.3,'tea','老萊茶棧','242227','edce8a'],
    [4.7,'salon','小霖髮廊','13896f','f8fff1','髮廊'],[4,'meal','米咖盒餐','ffece4','984756'],
    [4,'cart','大腹 雞湯粥麵','184932','efdb9b'],[4,'wood','沖繩飯糰','faf6ee','292622'],
    [2.4,'door'],[4.8,'tea','一沐晴','829d91','ffffff'],[4.2,'meal','小辣椒早餐','e88c9c','64253c'],
    [4,'meal','春禾餐食','213353','edd5a6'],[5.4,'tea','多睡五分 茶','f8f7ef','434751']]],
  [[676,1353],[688,1342],9,5,'grey',[
    [5,'shutter','小楠亭','d05a2b','fff7de'],[4,'plain'],[5,'plain','行動配件','eee7cd','262738']]],
  [[661,1334],[636,1357],9,12,'silver',[]],
  [[620,1379],[600,1392],8,5,'sand',[
    [6,'tea','約好紅茶商行','1c304e','e6c886'],[2,'door'],[5,'cart','通花魷魚羹','f4efda','c92322','魷魚羹'],
    [6,'clinic','瑞光好牙醫','684337','ffefcf','牙醫'],[5,'cart','老灶牛肉麵','f5cf55','85291d']]],
  [[600,1392],[584,1402.4],7,5,'grey',[
    [4,'cart'],[5,'tea','珍煮單','332624','ecd2af'],[5,'tea','麥緹 鮮奶茶','222122','ede4cd']]],
  [[561.5,1416],[546,1424.4],6,5,'red',[
    [6,'meal','喜漁 酸菜魚','163776','fff9e4'],[2,'door'],[6,'print','晶典數位印刷','255bae','ffffff','數位印刷'],
    [4,'cart','涼麵小館','ffffe5','7a4031'],[3,'wood','吐司堡','e8daca','493424']]],
  [[532,1432],[520,1438],6,5,'red',[
    [6,'wood'],[4,'plain'],[5,'meal','溫雞 雞肉飯','802124','f4d8a9']]],
  [[506,1446.5],[494,1454.5],6,4,'grey',[[4,'meal','堂湯屋','f9f7ed','282828'],[6,'shutter']]]
];
// 麗山國中正門為原點，往東為正。沿街兩個街廓中間保留巷道。
// 店名按招牌讀音換字，無法辨識的店只做門窗。
const LS_ROWS = [
  [-109,-77,4,'white',[[8,'plain'],[7,'plain'],[6,'door'],[5,'plain'],[6,'meal','莉山早點','f3ce46','292125']]],
  [-64,-45,5,'red',[[7,'meal','Q 飽哥 早午餐','ed783b','fff9e9'],[6,'gym','優希 兒童體操','194aa5','ffffff'],[6,'class','冬德教育','bd3740','fffaf1']]],
  [-45,-18,5,'white',[[7,'class','冬德教育','bd3740','fffaf1'],[4,'door'],[8,'class','文成教育','22539d','fcdc75'],[8,'class','明洸義塾','338cca','ffda51']]],
];
const JN_SIGNS = JN_ROWS.flatMap(row=>row[5]).filter(shop=>shop[2]);
// 店外立牌只畫對應的品項，不加真實商標、電話或門牌。
const JN_MENUS = [
  ['紅茶','熟成紅茶','鮮奶茶','193749'],['鍋貼','手工鍋貼','現煎出爐','aa2920'],
  ['雞飯','海南雞飯','雞肉飯','ab5e10'],['便當','今日便當','外帶餐盒','903328'],
  ['茶','烏龍茶','原葉現泡','146554'],['麵','招牌麵食','熱湯','9d3825'],
  ['飯糰','沖繩飯糰','現點現做','38352e'],['早餐','早安早餐','外帶','a44955'],
  ['吐司','炭烤吐司','現烤','7a5031'],['羹','魷魚羹','現煮','167056']
];
function menuFor(name) {
  if(!name) return -1;
  if(/奶茶|紅茶|珍煮|珉茶/.test(name)) return 0;
  if(/烏龍|台灣茶|一沐|多睡/.test(name)) return 4;
  if(/盒餐/.test(name)) return 3;
  if(/雞肉飯/.test(name)) return 2;
  if(/吐司/.test(name)) return 8;
  return JN_MENUS.findIndex(([word])=>name.includes(word));
}
const NEIHU_TEXT = [...new Set([...D.names.map((n) => n[0]).join(''), ...D.stations.map((s) => s[0]).join(''), ...D.nsigns.map((s) => s[3]).join(''), ...LS_ROWS.flat(3).join(''), ...'德崴眼鏡港墘派出所停車場施工中內湖國小歡迎光臨麗山', ...JN_MENUS.flat().join(''), ...NH_SIGNS.join(''), ...trailNames.join(''), ...NH_EXTRA_SHOPS.map(s=>s[2]).join(''), ...'行', ...JN_SIGNS.flat().join(''), ...SHOPS.join(''), ...SHOP_PRE.join(''), ...SHOP_KIND.join(''), ...SHOP_SUB.join(''), ...BOARD.join(''), ...'地圖資料©OpenStreetMap貢獻者到了', ...NH_STREET_TEXT, ...MRT_TEXT, ...VD_TEXT, ...REST_TEXT, ...VDS_TEXT].filter((ch) => ch.charCodeAt(0) > 0x2e80))].join('');
function neihuFonts(ms = 1500) {
  const f = typeof document !== 'undefined' && document.fonts;
  if (!f || !f.load) return Promise.resolve();
  return Promise.race([f.load(`700 64px ${SANS}`, NEIHU_TEXT).catch(() => {}), new Promise((r) => setTimeout(r, ms))]);
}

// ---- 讀資料（公寸 → 公尺、加上世界的位置）----
const b64i16 = (s) => { const bin = atob(s), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); return new Int16Array(u8.buffer); };
function readData() {
  const AX = D.at.x, AZ = D.at.z, W = (x, z) => [x / 10 + AX, z / 10 + AZ];
  const nodes = new Float64Array(D.nodes.length); for (let i = 0; i < D.nodes.length; i += 2) { nodes[i] = D.nodes[i] / 10 + AX; nodes[i + 1] = D.nodes[i + 1] / 10 + AZ; }
  const roads = D.roads.map(([nm, w, sw, cls, ow, gen, n]) => ({ nm, w: w / 10, sw: sw / 10, cls, ow, gen, n }));
  const S = b64i16(D.bld), bld = []; let k = 0;
  while (k < S.length) {
    const type = S[k++], f = S[k++], h = S[k++] / 10, fl = S[k++], st = fl & 31, back = !!(fl & 32), lmb = !!(fl & 64); // lmb＝地標的房子（neihu.js 自己畫）
    if (type === 1) {
      const [cx, cz] = W(S[k++], S[k++]), hx = S[k++] / 10, hz = S[k++] / 10, rot = S[k++] / 1000, ef = S[k++];
      const ux = Math.cos(rot), uz = -Math.sin(rot), vx = -uz, vz = ux;
      const P = [[cx - ux * hx - vx * hz, cz - uz * hx - vz * hz], [cx + ux * hx - vx * hz, cz + uz * hx - vz * hz], [cx + ux * hx + vx * hz, cz + uz * hx + vz * hz], [cx - ux * hx + vx * hz, cz - uz * hx + vz * hz]];
      const e = [ef & 3, (ef >> 2) & 3, (ef >> 4) & 3, (ef >> 6) & 3];
      let core = null, col = back ? null : [[cx, cz, hx, hz, rot]];
      if (e[0] === 2 && hz > 4.5) { // 騎樓：靠路那邊（第 0 邊）往裡面退 3.2
        core = [[P[0][0] + vx * 3.2, P[0][1] + vz * 3.2], [P[1][0] + vx * 3.2, P[1][1] + vz * 3.2], P[2], P[3]];
        col = [[cx + vx * 1.6, cz + vz * 1.6, hx, hz - 1.6, rot]];
      } else if (e[0] === 2) e[0] = 1;
      bld.push({ P, f, h, st, back, e, core, col, rect: [cx, cz, hx, hz, rot], gen: true }); // gen：補的長方形（第 0 邊＝靠路那邊）
    } else {
      const n = S[k++], P = []; for (let i = 0; i < n; i++) P.push(W(S[k++], S[k++]));
      const e = []; for (let i = 0; i < n; i += 8) { const v = S[k++] & 0xffff; for (let j = 0; j < 8 && i + j < n; j++) e.push((v >> (2 * j)) & 3); }
      let core = null; if (S[k++]) { core = []; for (let i = 0; i < n; i++) core.push(W(S[k++], S[k++])); }
      const m = S[k++], col = []; for (let i = 0; i < m; i++) { const [x, z] = W(S[k++], S[k++]); col.push([x, z, S[k++] / 10, S[k++] / 10, S[k++] / 1000]); }
      bld.push({ P, f, h, st, back, lm: lmb, e, core, col: back ? null : col, rect: col[0] || null });
    }
  }
  const areas = D.areas.map(([t, p]) => { const P = []; for (let i = 0; i < p.length; i += 2) P.push(W(p[i], p[i + 1])); return { t: D.areaKinds[t], P }; });
  const elev = D.elev.map(([k2, y, w, p, pi]) => { const P = [], PI = []; for (let i = 0; i < p.length; i += 2) P.push(W(p[i], p[i + 1])); for (let i = 0; i < pi.length; i += 2) PI.push(W(pi[i], pi[i + 1])); return { k: k2, y: y / 10, w: w / 10, P, piers: PI }; });
  const T = b64i16(D.trees), trees = []; for (let i = 0; i < T.length; i += 3) trees.push([T[i] / 10 + AX, T[i + 1] / 10 + AZ, T[i + 2] / 100]);
  const lm = {}; // 七個地標：形狀（世界座標）、牌子
  for (const [k, v] of Object.entries(D.lm || {})) { const o = { nm: v.nm }; for (const [kk, vv] of Object.entries(v)) { if (kk === 'nm') continue; if (kk === 'sign') { o.sign = { p: W(vv[0], vv[1]), ang: vv[2] / 1000, nm: vv[3] }; continue; } const P = []; for (let i = 0; i < vv.length; i += 2) P.push(W(vv[i], vv[i + 1])); o[kk] = P; } lm[k] = o; }
  return {
    wide: D.wide || 1, // 第 9 批（路變大）：車道是 OSM 估的幾倍
    AX, AZ, W, nodes, roads, bld, areas, elev, trees, lm,
    stations: D.stations.map(([nm, en, x, z, a, len, w]) => ({ nm, en, p: W(x, z), ang: a / 1000, len: len / 10, w: w / 10 })),
    entr: D.entr.map(([x, z, a]) => ({ p: W(x, z), ang: a / 1000 })),
    cross: D.cross.map(([x, z, a, w]) => ({ p: W(x, z), ang: a / 1000, w: w / 10 })),
    signs: D.signs.map(([x, z, a, n]) => ({ p: W(x, z), ang: a / 1000, n })),
    nsigns: D.nsigns.map(([x, z, a, nm, t]) => ({ p: W(x, z), ang: a / 1000, nm, t })),
    bars: D.bars.map(([x, z, a, w]) => ({ p: W(x, z), ang: a / 1000, w: w / 10 })),
    box: [D.box[0] / 10 + AX, D.box[1] / 10 + AZ, D.box[2] / 10 + AX, D.box[3] / 10 + AZ], edge: D.edge ?? 3, entP: W(D.entP[0], D.entP[1]), entDir: D.entDir, ent: D.ent,
  };
}

// ---- 外觀（貼圖格子的編號）----
// 0 米色小磁磚、1 白磁磚、2 紅磚色、3 粉紅、4 新的灰大樓、5 玻璃辦公大樓、6 學校、7 舊的灰公寓、8 淺綠磁磚、9 廟、10 工廠、11 鐵皮（頂樓加蓋）
// 12–14 一樓的店面、15 住家的一樓（鐵門、車庫）、16 辦公大樓的大廳、17 學校的一樓、18 屋頂（水泥）、19 鐵皮屋頂、20 純白（用頂點顏色上色）、21 車站的玻璃、22 廟的一樓、23 工廠的一樓
const GROUND_OF = [15, 15, 15, 15, 16, 16, 17, 15, 15, 22, 23];
const CELL = (i) => [i % 8, Math.floor(i / 8)];
function facadeAtlas(aniso) {
  const W = 2048, H = NH_VARIETY ? 2048 : 1024, CS = 256, IN = 248, [c, g] = cv(W, H);
  const R = rng(20261004);
  const [tc, tg] = cv(IN, IN);
  const put = (i, draw) => { // 畫一格（248×248，左右上下會重複），四周 4 像素照重複的樣子補（mipmap 不會滲別格的顏色）
    tg.save(); tg.clearRect(0, 0, IN, IN); draw(tg, IN, IN); tg.restore();
    const [cx, cy] = CELL(i), x0 = cx * CS + 4, y0 = cy * CS + 4;
    g.save(); g.beginPath(); g.rect(cx * CS, cy * CS, CS, CS); g.clip();
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) g.drawImage(tc, x0 + dx * IN, y0 + dy * IN);
    g.restore();
  };
  const tiles = (g2, w, h, base, line, s = 6) => { g2.fillStyle = base; g2.fillRect(0, 0, w, h); g2.fillStyle = line; for (let y = 0; y < h; y += s) g2.fillRect(0, y, w, 1); for (let y = 0; y < h; y += s) for (let x = (y / s) % 2 ? 0 : s; x < w; x += s * 2) g2.fillRect(x, y, 1, s); };
  const noise = (g2, w, h, n, cols, sz = 2) => { for (let i = 0; i < n; i++) { g2.fillStyle = cols[(R() * cols.length) | 0]; g2.fillRect(R() * w, R() * h, sz, sz); } };
  const win = (g2, x, y, w, h, o = {}) => { // 鋁窗（玻璃、框、中間的框）、鐵窗、冷氣
    g2.fillStyle = o.frame || '#cfd3d6'; g2.fillRect(x - 3, y - 3, w + 6, h + 6);
    const gr = g2.createLinearGradient(x, y, x + w, y + h); gr.addColorStop(0, o.g1 || '#4d6274'); gr.addColorStop(0.55, o.g2 || '#2b3a47'); gr.addColorStop(1, o.g3 || '#5f7688');
    g2.fillStyle = gr; g2.fillRect(x, y, w, h);
    if (o.curtain) { g2.fillStyle = o.curtain; g2.fillRect(x + 2, y + 2, w * 0.35, h - 4); }
    g2.fillStyle = o.frame || '#cfd3d6'; g2.fillRect(x + w / 2 - 1.5, y, 3, h);
    if (o.grille) { g2.fillStyle = o.grille; g2.fillRect(x - 6, y - 6, w + 12, 3); g2.fillRect(x - 6, y + h + 3, w + 12, 3); for (let gx = x - 6; gx <= x + w + 6; gx += 7) g2.fillRect(gx, y - 6, 2, h + 12); g2.fillStyle = 'rgba(0,0,0,0.18)'; g2.fillRect(x - 6, y + h + 6, w + 12, 3); }
    if (o.ac) { g2.fillStyle = '#e9e4d6'; g2.fillRect(x + w - 30, y + h + 8, 30, 18); g2.fillStyle = '#9b978c'; for (let k = 0; k < 4; k++) g2.fillRect(x + w - 26 + k * 7, y + h + 11, 4, 12); }
  };
  const winGrid = (g2, w, h, o) => { for (let by = 0; by < 2; by++) for (let bx = 0; bx < 2; bx++) win(g2, bx * 124 + 22, by * 124 + 28, 80, 62, { ...o, ac: o.ac && R() < 0.55, curtain: R() < 0.5 ? (R() < 0.5 ? 'rgba(230,220,200,0.55)' : 'rgba(170,190,210,0.5)') : null }); };
  const streaks = (g2, w, h, a) => { for (let i = 0; i < 14; i++) { g2.fillStyle = `rgba(40,40,40,${a * R()})`; g2.fillRect(R() * w, R() * h * 0.5, 2 + R() * 4, h * (0.3 + R() * 0.7)); } };
  // 上面的樓層（一格＝兩間 × 兩層樓）
  put(0, (g2, w, h) => { tiles(g2, w, h, '#d9c6a1', 'rgba(150,130,100,0.35)'); winGrid(g2, w, h, { grille: '#f2f2ee', ac: true }); });
  put(1, (g2, w, h) => { tiles(g2, w, h, '#e9e7e0', 'rgba(160,160,160,0.3)', 5); for (let by = 0; by < 2; by++) { win(g2, 10, by * 124 + 24, 104, 70, {}); win(g2, 134, by * 124 + 24, 104, 70, {}); g2.fillStyle = '#d7d4cc'; g2.fillRect(0, by * 124 + 96, w, 8); g2.fillStyle = '#f4f3ef'; for (let x = 4; x < w; x += 8) g2.fillRect(x, by * 124 + 74, 3, 22); g2.fillRect(0, by * 124 + 72, w, 4); } });
  put(2, (g2, w, h) => { tiles(g2, w, h, '#a85a40', 'rgba(70,30,20,0.4)', 5); noise(g2, w, h, 400, ['#9b4f37', '#b5654a', '#93452f']); winGrid(g2, w, h, { grille: '#3b3f3a', ac: true, frame: '#d6d6d0' }); });
  put(3, (g2, w, h) => { tiles(g2, w, h, '#dcaaa0', 'rgba(140,90,80,0.3)'); winGrid(g2, w, h, { grille: '#f0efe9', ac: true }); });
  put(4, (g2, w, h) => { g2.fillStyle = '#9ba4ad'; g2.fillRect(0, 0, w, h); g2.fillStyle = '#b8bfc6'; for (let by = 0; by < 2; by++) g2.fillRect(0, by * 124 + 100, w, 24); for (let by = 0; by < 2; by++) for (let bx = 0; bx < 2; bx++) { win(g2, bx * 124 + 8, by * 124 + 14, 108, 82, { frame: '#5b636b', g1: '#6c8396', g2: '#3a4f61', g3: '#86a0b4' }); g2.fillStyle = 'rgba(200,220,230,0.35)'; g2.fillRect(bx * 124 + 6, by * 124 + 72, 112, 24); g2.fillStyle = '#e8ecef'; g2.fillRect(bx * 124 + 6, by * 124 + 70, 112, 3); } });
  put(5, (g2, w, h) => { const gr = g2.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#5f84a8'); gr.addColorStop(0.5, '#3d5f80'); gr.addColorStop(1, '#6f95b8'); g2.fillStyle = gr; g2.fillRect(0, 0, w, h); g2.fillStyle = '#2d3a46'; for (let by = 0; by < 2; by++) g2.fillRect(0, by * 124 + 104, w, 20); g2.fillStyle = '#c3ccd4'; for (let x = 0; x < w; x += 31) g2.fillRect(x, 0, 3, h); for (let by = 0; by < 2; by++) g2.fillRect(0, by * 124 + 102, w, 3); g2.fillStyle = 'rgba(255,255,255,0.12)'; g2.fillRect(0, 10, w, 30); });
  put(6, (g2, w, h) => { g2.fillStyle = '#ece8dc'; g2.fillRect(0, 0, w, h); for (let by = 0; by < 2; by++) { g2.fillStyle = '#d5cfbf'; g2.fillRect(0, by * 124 + 92, w, 32); win(g2, 8, by * 124 + 22, 232, 60, { frame: '#7aa7c7', g1: '#4d6a80', g2: '#344b5c' }); g2.fillStyle = '#7aa7c7'; for (let x = 8; x < 240; x += 58) g2.fillRect(x, by * 124 + 22, 4, 60); g2.fillStyle = '#eae6da'; g2.fillRect(0, by * 124 + 96, w, 4); } });
  put(7, (g2, w, h) => { g2.fillStyle = '#a9a69d'; g2.fillRect(0, 0, w, h); noise(g2, w, h, 900, ['#9a978e', '#b5b2a9', '#8e8b83']); streaks(g2, w, h, 0.25); winGrid(g2, w, h, { grille: '#6d5a48', ac: true, frame: '#bfc2bf' }); });
  put(8, (g2, w, h) => { tiles(g2, w, h, '#adc7a6', 'rgba(80,110,80,0.3)'); winGrid(g2, w, h, { grille: '#f2f2ee', ac: true }); });
  put(9, (g2, w, h) => { g2.fillStyle = '#b3392d'; g2.fillRect(0, 0, w, h); g2.fillStyle = '#e2b13c'; for (let by = 0; by < 2; by++) g2.fillRect(0, by * 124 + 6, w, 10); for (let by = 0; by < 2; by++) for (let bx = 0; bx < 2; bx++) { g2.fillStyle = '#2e5a3a'; g2.fillRect(bx * 124 + 40, by * 124 + 40, 44, 50); g2.fillStyle = '#e2b13c'; for (let k = 0; k < 5; k++) g2.fillRect(bx * 124 + 42 + k * 9, by * 124 + 40, 3, 50); } });
  put(10, (g2, w, h) => { g2.fillStyle = '#c7cacd'; g2.fillRect(0, 0, w, h); g2.fillStyle = '#aeb2b6'; for (let x = 0; x < w; x += 8) g2.fillRect(x, 0, 3, h); for (let by = 0; by < 2; by++) { win(g2, 6, by * 124 + 40, 236, 34, { frame: '#8c9196' }); } });
  put(11, (g2, w, h) => { g2.fillStyle = '#5d86b3'; g2.fillRect(0, 0, w, h); g2.fillStyle = '#7da3cb'; for (let x = 0; x < w; x += 10) g2.fillRect(x, 0, 4, h); g2.fillStyle = 'rgba(0,0,0,0.15)'; for (let x = 6; x < w; x += 10) g2.fillRect(x, 0, 2, h); win(g2, 70, 70, 60, 50, { grille: '#ddd' }); });
  // 一樓（一格＝兩間 × 一層樓，3.6 公尺高）
  const shopFront = (g2, x, w, h, word, R2) => {
    const sc = [['#d6342b', '#fff'], ['#f3c623', '#222'], ['#1f5fae', '#fff'], ['#2a8a4a', '#fff'], ['#ffffff', '#c22'], ['#f28c28', '#fff'], ['#6b3fa0', '#fff']][(R2() * 7) | 0];
    g2.fillStyle = '#5a5650'; g2.fillRect(x, 0, w, h);
    // 第 76 批：招牌那一條只畫深色的底框（名字是 shopAtlas 的牌子，每家不一樣，貼在這條的前面）；sc、word 留著只是亂數的順序不變（店面的樣子跟以前一樣）
    void sc; void word; g2.fillStyle = '#26262b'; g2.fillRect(x + 4, 6, w - 8, 56); g2.strokeStyle = 'rgba(255,255,255,0.1)'; g2.lineWidth = 2; g2.strokeRect(x + 5, 7, w - 10, 54);
    const kind = R2();
    if (kind < 0.4) { g2.fillStyle = '#8e9296'; g2.fillRect(x + 6, 66, w - 12, h - 66); g2.fillStyle = '#a3a7ab'; for (let y = 68; y < h; y += 7) g2.fillRect(x + 6, y, w - 12, 3); g2.fillStyle = '#2a2622'; g2.fillRect(x + 6, h - 60, w - 12, 60); g2.fillStyle = '#e0c48a'; for (let k = 0; k < 6; k++) g2.fillRect(x + 12 + k * 17, h - 50 + (k % 2) * 12, 12, 10); } // 鐵捲門拉一半
    else if (kind < 0.75) { g2.fillStyle = '#c9d8e0'; g2.fillRect(x + 6, 66, w - 12, h - 66); g2.fillStyle = '#6d8a9a'; g2.fillRect(x + w / 2 - 2, 66, 4, h - 66); g2.fillStyle = 'rgba(255,240,200,0.5)'; g2.fillRect(x + 10, 80, w - 20, 40); g2.fillStyle = '#7a5a3a'; for (let k = 0; k < 4; k++) g2.fillRect(x + 14 + k * 26, h - 70, 18, 70); } // 玻璃門、裡面的架子
    else { g2.fillStyle = '#3a3330'; g2.fillRect(x + 6, 66, w - 12, h - 66); g2.fillStyle = '#ffe9b0'; g2.fillRect(x + 8, 70, w - 16, 10); g2.fillStyle = '#c84b32'; for (let k = 0; k < 5; k++) g2.fillRect(x + 12 + k * 21, h - 64, 15, 40); g2.fillStyle = '#d8d2c4'; g2.fillRect(x + 6, h - 24, w - 12, 24); } // 開著的店
  };
  for (let s = 0; s < 3; s++) put(12 + s, (g2, w, h) => { const R2 = rng(77 + s); shopFront(g2, 0, 124, h, SHOPS[(s * 2 + 3) % SHOPS.length], R2); shopFront(g2, 124, 124, h, SHOPS[(s * 7 + 11) % SHOPS.length], R2); });
  put(15, (g2, w, h) => { tiles(g2, w, h, '#c9bfae', 'rgba(110,100,90,0.35)'); g2.fillStyle = '#7b2a22'; g2.fillRect(18, 60, 70, h - 60); g2.fillStyle = '#5d1f19'; for (let y = 70; y < h; y += 16) g2.fillRect(22, y, 62, 3); g2.fillStyle = '#d8c068'; g2.fillRect(76, 140, 6, 10); g2.fillStyle = '#9097a0'; g2.fillRect(120, 50, 116, h - 50); g2.fillStyle = '#a6acb4'; for (let y = 54; y < h; y += 8) g2.fillRect(120, y, 116, 3); g2.fillStyle = '#d6d0c2'; g2.fillRect(100, 110, 14, 18); });
  put(16, (g2, w, h) => { g2.fillStyle = '#3f4a52'; g2.fillRect(0, 0, w, h); g2.fillStyle = '#9fb7c6'; g2.fillRect(0, 30, w, h - 30); g2.fillStyle = '#4c5a64'; for (let x = 0; x < w; x += 62) g2.fillRect(x, 30, 5, h - 30); g2.fillStyle = 'rgba(255,250,230,0.45)'; g2.fillRect(10, 50, w - 20, 30); g2.fillStyle = '#d8dde0'; g2.fillRect(0, 0, w, 26); });
  put(17, (g2, w, h) => { g2.fillStyle = '#e4dccb'; g2.fillRect(0, 0, w, h); win(g2, 10, 70, 104, 90, { frame: '#7aa7c7' }); win(g2, 134, 70, 104, 90, { frame: '#7aa7c7' }); g2.fillStyle = '#c96f4a'; g2.fillRect(0, h - 30, w, 30); });
  put(18, (g2, w, h) => { g2.fillStyle = '#a7a59f'; g2.fillRect(0, 0, w, h); noise(g2, w, h, 1600, ['#9a9892', '#b3b1ab', '#8f8d88', '#bab8b0'], 3); g2.fillStyle = 'rgba(60,60,60,0.25)'; g2.fillRect(0, 0, w, 3); g2.fillRect(0, 0, 3, h); });
  put(19, (g2, w, h) => { g2.fillStyle = '#4f7fae'; g2.fillRect(0, 0, w, h); g2.fillStyle = '#6f9ccb'; for (let x = 0; x < w; x += 12) g2.fillRect(x, 0, 5, h); g2.fillStyle = 'rgba(0,0,0,0.18)'; for (let x = 8; x < w; x += 12) g2.fillRect(x, 0, 2, h); noise(g2, w, h, 120, ['rgba(120,80,50,0.4)'], 4); });
  put(20, (g2, w, h) => { g2.fillStyle = '#ffffff'; g2.fillRect(0, 0, w, h); });
  put(21, (g2, w, h) => { const gr = g2.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#9ccfc4'); gr.addColorStop(1, '#5d9a90'); g2.fillStyle = gr; g2.fillRect(0, 0, w, h); g2.fillStyle = '#e8ecec'; for (let x = 0; x < w; x += 41) g2.fillRect(x, 0, 4, h); g2.fillRect(0, h / 2 - 2, w, 4); });
  put(22, (g2, w, h) => { g2.fillStyle = '#b3392d'; g2.fillRect(0, 0, w, h); g2.fillStyle = '#7a2a1c'; g2.fillRect(70, 60, 108, h - 60); g2.fillStyle = '#e2b13c'; g2.fillRect(70, 56, 108, 6); g2.fillRect(122, 60, 4, h - 60); g2.fillStyle = '#f0d070'; g2.fillRect(20, 20, w - 40, 14); });
  // 24 麗山國中：白色小磁磚＋紅磚飾帶、走廊欄杆（照片 麗山國中-1、-2）；25 西湖圖書館：灰白小口磁磚＋橫帶窗（照片 西湖圖書館-4、-6）
  put(24, (g2, w, h) => { tiles(g2, w, h, '#eceae2', 'rgba(150,150,145,0.28)', 5);
    for (let by = 0; by < 2; by++) { g2.fillStyle = '#a4533c'; g2.fillRect(0, by * 124 + 96, w, 20); noise(g2, w, h, 60, ['#95492f', '#b05f45'], 3); win(g2, 10, by * 124 + 22, 104, 66, { frame: '#dcdcd6' }); win(g2, 134, by * 124 + 22, 104, 66, { frame: '#dcdcd6' });
      g2.fillStyle = '#c9ccc8'; g2.fillRect(0, by * 124 + 88, w, 6); g2.fillStyle = '#8f9490'; for (let x = 4; x < w; x += 10) g2.fillRect(x, by * 124 + 90, 3, 6); } });
  put(25, (g2, w, h) => { tiles(g2, w, h, '#dfe2e3', 'rgba(130,135,138,0.35)', 4); noise(g2, w, h, 500, ['#d6dadc', '#e8ebec'], 2);
    for (let by = 0; by < 2; by++) { g2.fillStyle = '#c6cacb'; g2.fillRect(0, by * 124 + 18, w, 4); win(g2, 6, by * 124 + 24, 110, 58, { frame: '#e8eaea', g1: '#6b7d87', g2: '#44555f' }); win(g2, 130, by * 124 + 24, 110, 58, { frame: '#e8eaea', g1: '#6b7d87', g2: '#44555f' }); g2.fillStyle = '#cfd3d4'; g2.fillRect(0, by * 124 + 92, w, 30); } });
  put(23, (g2, w, h) => { g2.fillStyle = '#b9bdc1'; g2.fillRect(0, 0, w, h); g2.fillStyle = '#9da2a7'; g2.fillRect(20, 40, 200, h - 40); g2.fillStyle = '#b0b5ba'; for (let y = 44; y < h; y += 8) g2.fillRect(20, y, 200, 3); });
  if (NH_VARIETY) { // 第 28 批：26–31、44–49 側牆，32–43 十二種一樓住家（一格＝兩間 × 一層樓：6 公尺 × 3.6 公尺，橫的 41 px／公尺、直的 69 px／公尺），50–59 店面，60 紅瓦、61 灰瓦、62 白鐵皮、63 條紋遮雨棚
    const brickW = (g2, w, h, base) => { g2.fillStyle = base; g2.fillRect(0, 0, w, h); noise(g2, w, h, 500, ['rgba(120,50,30,0.5)', 'rgba(190,110,80,0.5)']); g2.fillStyle = 'rgba(225,215,200,0.75)'; for (let y = 0; y < h; y += 9) { g2.fillRect(0, y, w, 1.5); for (let x = (y / 9) % 2 ? 0 : 11; x < w; x += 22) g2.fillRect(x, y, 1.5, 9); } };
    const terr = (g2, w, h, base) => { g2.fillStyle = base; g2.fillRect(0, 0, w, h); noise(g2, w, h, 2600, ['#a19e96', '#cfccc4', '#8f8c85', '#d9d6cf'], 2); };
    const paint = (g2, w, h, base) => { g2.fillStyle = base; g2.fillRect(0, 0, w, h); noise(g2, w, h, 300, ['rgba(0,0,0,0.04)', 'rgba(255,255,255,0.06)'], 6); streaks(g2, w, h, 0.07); };
    const corr = (g2, w, h, base, hi) => { g2.fillStyle = base; g2.fillRect(0, 0, w, h); g2.fillStyle = hi; for (let x = 0; x < w; x += 10) g2.fillRect(x, 0, 4, h); g2.fillStyle = 'rgba(0,0,0,0.16)'; for (let x = 7; x < w; x += 10) g2.fillRect(x, 0, 2, h); };
    // [牆, 門的種類, 門的顏色, 鐵窗的顏色（null＝沒有）]
    const FAM = [
      [(g2, w, h) => tiles(g2, w, h, '#ecebe6', 'rgba(150,150,150,0.3)', 5), 'iron', '#a8322a', '#f4f4f0'], // 白磁磚＋紅鐵門
      [(g2, w, h) => tiles(g2, w, h, '#dcc9a4', 'rgba(150,130,100,0.35)', 6), 'iron', '#2f6b45', '#2f3530'], // 米色磁磚＋綠鐵門
      [(g2, w, h) => brickW(g2, w, h, '#a65a3f'), 'wood', '#6b4426', '#3b3f3a'], // 紅磚＋木門
      [(g2, w, h) => terr(g2, w, h, '#b9b6ae'), 'roll', '#3f6ea8', null], // 洗石子＋藍鐵捲門
      [(g2, w, h) => tiles(g2, w, h, '#e2b4aa', 'rgba(140,90,80,0.3)', 6), 'roll', '#e9e9e4', '#f0efe9'], // 粉紅磁磚＋白鐵捲門
      [(g2, w, h) => tiles(g2, w, h, '#b5cdb0', 'rgba(80,110,80,0.3)', 6), 'glass', '#c9d3d6', null], // 淺綠磁磚＋鋁門
      [(g2, w, h) => paint(g2, w, h, '#efe3c4'), 'iron', '#6b4a33', '#5a4636'], // 奶油色油漆＋咖啡色鐵門
      [(g2, w, h) => { paint(g2, w, h, '#a7a49b'); noise(g2, w, h, 900, ['#9a978e', '#b5b2a9', '#8e8b83']); streaks(g2, w, h, 0.3); }, 'roll', '#8a6a4a', '#6d5a48'], // 舊水泥＋生鏽的鐵捲門
      [(g2, w, h) => corr(g2, w, h, '#5f88b0', '#7da3cb'), 'iron', '#e8e8e4', null], // 藍色鐵皮屋＋白門
      [(g2, w, h) => paint(g2, w, h, '#f2f1ec'), 'wood', '#3e2a1c', null], // 白油漆＋深色木門
      [(g2, w, h) => tiles(g2, w, h, '#9a7a5e', 'rgba(60,40,30,0.35)', 5), 'roll', '#9097a0', '#e8e6df'], // 咖啡色磁磚＋灰鐵捲門
      [(g2, w, h) => tiles(g2, w, h, '#ecdca0', 'rgba(150,130,80,0.3)', 6), 'couplet', '#b8322a', '#f2f2ee'], // 淺黃磁磚＋紅門貼春聯
    ];
    const door = (g2, x, kind, colr) => { // 門（1 公尺寬、2.2 公尺高；下面貼地）
      const w = kind === 'glass' ? 62 : 44, hd = 152, y = 248 - hd;
      g2.fillStyle = 'rgba(0,0,0,0.28)'; g2.fillRect(x - 4, y - 4, w + 8, hd + 4);
      if (kind === 'glass') { g2.fillStyle = '#c9d3d6'; g2.fillRect(x, y, w, hd); const gr = g2.createLinearGradient(x, y, x + w, y + hd); gr.addColorStop(0, '#5d7484'); gr.addColorStop(1, '#2d3d49'); g2.fillStyle = gr; g2.fillRect(x + 4, y + 4, w / 2 - 6, hd - 8); g2.fillRect(x + w / 2 + 2, y + 4, w / 2 - 6, hd - 8); g2.fillStyle = 'rgba(255,255,255,0.18)'; g2.fillRect(x + 6, y + 8, 6, hd - 20); return; }
      if (kind === 'wood') { g2.fillStyle = colr; g2.fillRect(x, y, w, hd); g2.fillStyle = 'rgba(0,0,0,0.22)'; for (let k = 8; k < w; k += 9) g2.fillRect(x + k, y, 1.5, hd); g2.fillStyle = '#d8c068'; g2.fillRect(x + w - 9, y + 80, 4, 8); return; }
      g2.fillStyle = colr; g2.fillRect(x, y, w, hd); g2.fillStyle = 'rgba(0,0,0,0.2)'; for (let k = y + 10; k < y + hd; k += 18) g2.fillRect(x + 4, k, w - 8, 2); g2.fillStyle = '#d8c068'; g2.fillRect(x + w - 9, y + 80, 4, 9);
      if (kind === 'couplet') { g2.fillStyle = '#c8261f'; g2.fillRect(x - 14, y + 4, 9, 128); g2.fillRect(x + w + 5, y + 4, 9, 128); g2.fillRect(x - 8, y - 16, w + 16, 11); g2.fillStyle = '#e8c45a'; for (let k = 0; k < 6; k++) { g2.fillRect(x - 12, y + 12 + k * 20, 5, 8); g2.fillRect(x + w + 7, y + 12 + k * 20, 5, 8); }
        g2.save(); g2.translate(x + w / 2, y + 40); g2.rotate(Math.PI / 4); g2.fillStyle = '#d42a22'; g2.fillRect(-11, -11, 22, 22); g2.restore(); g2.fillStyle = '#1b1b1b'; g2.font = `900 16px ${SANS}`; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillText('福', x + w / 2, y + 41); }
    };
    const roll = (g2, x, w, colr) => { const hd = 176, y = 248 - hd; g2.fillStyle = 'rgba(0,0,0,0.3)'; g2.fillRect(x - 3, y - 14, w + 6, hd + 14); g2.fillStyle = colr; g2.fillRect(x, y, w, hd); g2.fillStyle = 'rgba(0,0,0,0.16)'; for (let k = y + 3; k < y + hd; k += 6) g2.fillRect(x, k, w, 2); g2.fillStyle = 'rgba(255,255,255,0.12)'; for (let k = y + 1; k < y + hd; k += 6) g2.fillRect(x, k, w, 1); g2.fillStyle = 'rgba(0,0,0,0.35)'; g2.fillRect(x, y + hd - 6, w, 6); g2.fillRect(x + w / 2 - 6, y + hd - 16, 12, 4); };
    const plate = (g2, x, y, nmb) => { g2.fillStyle = '#1f4f9c'; g2.fillRect(x, y, 26, 13); g2.fillStyle = '#fff'; g2.font = `700 10px ${SANS}`; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillText(nmb + '號', x + 13, y + 7); }; // 門牌
    const meter = (g2, x, y) => { g2.fillStyle = '#9da3a6'; g2.fillRect(x, y, 14, 18); g2.fillStyle = '#e8ece8'; g2.beginPath(); g2.arc(x + 7, y + 7, 4, 0, 6.283); g2.fill(); };
    const pots = (g2, x, R2) => { for (let k = 0; k < 3; k++) { const px = x + k * 15; g2.fillStyle = '#9a5a3a'; g2.fillRect(px, 232, 11, 16); g2.fillStyle = ['#3e6b34', '#4f7f3c', '#2f5a2a'][(R2() * 3) | 0]; g2.beginPath(); g2.arc(px + 5.5, 226, 8 + R2() * 4, 0, 6.283); g2.fill(); } };
    const winO = (gc, R2) => ({ grille: gc || undefined, ac: false, curtain: R2() < 0.5 ? 'rgba(230,220,200,0.55)' : null });
    FAM.forEach(([wall, dk, dc, gc], f) => {
      put(32 + f, (g2, w, h) => { const R2 = rng(500 + f); wall(g2, w, h);
        // 左邊那間：鐵捲門（車庫）或 門＋窗；右邊那間：門＋窗
        if (dk === 'roll' || R2() < 0.55) roll(g2, 9, 106, dk === 'roll' ? dc : ['#9aa0a6', '#c9cdd0', '#7f8a94'][(R2() * 3) | 0]); else { door(g2, 14, dk, dc); win(g2, 66, 103, 50, 74, winO(gc, R2)); }
        door(g2, 124 + 12, dk === 'roll' ? 'iron' : dk, dk === 'roll' ? '#7b2a22' : dc); win(g2, 124 + 70, 103, 46, 74, winO(gc, R2));
        plate(g2, 124 + 64, 84, 1 + ((R2() * 98) | 0)); if (R2() < 0.7) meter(g2, 124 + 104, 186);
        if (f === 4 || f === 9 || f === 11 || R2() < 0.25) pots(g2, 124 + 66, R2);
        g2.fillStyle = 'rgba(0,0,0,0.12)'; g2.fillRect(0, 238, w, 10); // 牆腳髒一點
      });
      put(f < 6 ? 26 + f : 38 + f, (g2, w, h) => { const R2 = rng(700 + f); wall(g2, w, h); // 側牆：一個小窗（浴室）、水管
        win(g2, 40 + R2() * 120, 60, 34, 30, { grille: gc || undefined }); g2.fillStyle = 'rgba(120,120,120,0.8)'; g2.fillRect(20 + R2() * 200, 0, 4, h); g2.fillStyle = 'rgba(0,0,0,0.12)'; g2.fillRect(0, 238, w, 10); });
    });
    const FREE = SHOPS.map((_, i) => i).filter((i) => ![3, 5, 7, 11, 18, 25].includes(i)); // 12–14 格已經用掉的店名不要再用（剩 24 個，10 格 × 2 家都不一樣）
    for (let s2 = 0; s2 < 10; s2++) put(50 + s2, (g2, w, h) => { const R2 = rng(900 + s2); shopFront(g2, 0, 124, h, SHOPS[FREE[s2 * 2]], R2); shopFront(g2, 124, 124, h, SHOPS[FREE[(s2 * 2 + 11) % FREE.length]], R2); });
    put(60, (g2, w, h) => { g2.fillStyle = '#a8492f'; g2.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { g2.fillStyle = 'rgba(0,0,0,0.28)'; g2.fillRect(0, y + 12, w, 4); for (let x = 0; x < w; x += 14) { g2.fillStyle = 'rgba(255,190,150,0.22)'; g2.fillRect(x + 2, y, 5, 12); } } noise(g2, w, h, 500, ['rgba(60,30,20,0.3)', 'rgba(200,120,90,0.3)'], 3); });
    put(61, (g2, w, h) => { g2.fillStyle = '#5b5f63'; g2.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 14) { g2.fillStyle = 'rgba(0,0,0,0.3)'; g2.fillRect(0, y + 11, w, 3); for (let x = (y / 14) % 2 ? 0 : 10; x < w; x += 20) { g2.fillStyle = 'rgba(0,0,0,0.18)'; g2.fillRect(x, y, 1.5, 11); } } noise(g2, w, h, 600, ['rgba(255,255,255,0.08)', 'rgba(0,0,0,0.12)'], 3); });
    put(62, (g2, w, h) => corr(g2, w, h, '#d9dde0', '#eef0f2'));
    put(63, (g2, w, h) => { for (let x = 0; x < w; x += 31) { g2.fillStyle = '#2e7d4a'; g2.fillRect(x, 0, 16, h); g2.fillStyle = '#f2f2ee'; g2.fillRect(x + 16, 0, 15, h); }
      // 第 63 格下半部仍是雨棚；上面空出的三小格給鐵窗、冷氣風扇和櫥窗。
      const rect = (x,y,w,h,c) => { g2.fillStyle=c; g2.fillRect(x,y,w,h); };
      // 餐館的後場、茶鋪的茶罐和公寓的小磁磚。下面 35% 仍留給條紋雨棚。
      rect(2,90,120,67,'#292522');
      rect(5,93,114,9,'#6e5641'); rect(18,96,88,2,'#ffebb9');
      rect(9,103,75,49,'#595350'); rect(15,115,65,5,'#afa28e');
      for(let j=0;j<4;j++) {
        rect(12+j*17,103,16,10,'#ecd3a1');
        rect(14+j*17,104,11,7,['#8c3325','#c59441','#704e33','#b95c3e'][j]);
        rect(14+j*17,126,12,9,'#9b9a90'); rect(13+j*17,124,14,2,'#cbc8b4');
      }
      rect(85,103,26,44,'#513e31'); rect(89,107,17,30,'#efe1c1');
      for(let i=0;i<8;i++) rect(91,109+3*i,12-i%3,1,'#994339');
      rect(4,136,112,4,'#c4bfaf'); rect(5,140,110,14,'#595047');
      rect(125,90,84,67,'#241c1a');
      for(let i=0;i<7;i++) rect(127+12*i,92,2,63,'#815534');
      for(let i=0;i<2;i++) {
        const y=110+i*19;
        rect(128,y+10,78,3,'#a57952');
        for(let j=0;j<6;j++){
          const x=132+j*12;
          rect(x,y,8,10,['#9a6a39','#b6af94','#423332'][j%3]);
          rect(x,y-1,8,2,'#e8c27a'); rect(x+3,y+3,2,5,'#f0d9b9');
        }
      }
      for(const x of [143,189]) {rect(x,91,1,9,'#b9a786'); rect(x-4,99,9,4,'#ffe3a5');}
      rect(212,90,35,67,'#b4aba2');
      for(let i=0;i<7;i++) for(let j=0;j<13;j++) rect(212+i*5,90+j*5,4,4,(i+3*j)%5?'#faf7f4':'#efefeb');
      rect(4,4,102,83,'#434d50');
      for (let i=0;i<3;i++) {
        const x = 6+i*33;
        rect(x,6,31,80,'#283339'); rect(x+1,7,29,75,'#72919b');
        rect(x+1,25,29,57,'#485964'); rect(x+2,24,29,2,'#c8c7bf');
        rect(x+2,28,6+i*4,54,'#bcb6a5');
        for (let j=0;j<4;j++) rect(x+4+j*8,27,1,57,'#252d32');
      }
      for (const y of [41,44,68,81]) rect(5,y,100,1.4,'#9ba6a5');
      rect(110,4,56,83,'#ddded7');
      const ring = (r,c) => { g2.strokeStyle=c; g2.lineWidth=1.5; g2.beginPath(); g2.arc(138,44,r,0,Math.PI*2); g2.stroke(); };
      ring(24,'#969d99'); g2.fillStyle='#353e45'; g2.fill();
      for(let r=4;r<24;r+=3) ring(r,'#898f8d');
      for(const d of [-1,1]) { g2.beginPath(); g2.moveTo(122,44+d*16); g2.lineTo(154,44-d*16); g2.stroke(); }
      rect(170,4,75,83,'#333539');
      for(let j=0;j<4;j++) {
        const y=19+j*16;
        rect(171,y,73,2,'#bf956c'); rect(171,y+2,73,1,'#ffdfa1');
        for(let i=0;i<8;i++) {
          const h=5+((i*7+j)%6);
          rect(173+i*9,y-h,7,h,['#bd765a','#ebe0bc','#588d80','#dfb464','#aebcca'][(i*3+j)%5]);
          rect(174+i*9,y-h+2,5,1,'#fff2c4');
        }
      }
      rect(172,6,72,79,'rgba(109,177,205,0.21)'); rect(184,6,3,79,'#a9b3b4'); rect(231,6,3,79,'#a9b3b4');
    });
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  const cells = []; for (let i = 0; i < (NH_VARIETY ? 64 : 32); i++) { const [cx, cy] = CELL(i); cells.push(new THREE.Vector4((cx * CS + 4) / W, 1 - (cy * CS + 4 + IN) / H, IN / W, IN / H)); }
  return { tex: t, cells };
}
// 第 76 批：每家店的招牌：一張 2048×2048：橫的 192×48 × 340（h0…h339）、直的 48×192 × 84（v0…v83）；名字每個組合只用一次、14 種顏色、三成多一行小字
const SHOP_NH = 340, SHOP_NV = 84;
function shopAtlas(aniso) {
  // 保留原有圖格。固定招牌超過 182 種後，每增加 16 種向下加 32 像素。
  const fixedCount = new Set(NH_EXTRA_SHOPS.map(s => s[2])).size;
  const extraRows = Math.max(0, Math.ceil((fixedCount - 182) / 16));
  const W = 2048, H = 2048 + 32 * extraRows;
  if (H > 4096) throw new Error('街區招牌超出貼圖');
  const [c, g] = cv(W, H), uv = {}, names = [];
  const SC = [['#d6342b', '#ffffff'], ['#f3c623', '#1a1a1a'], ['#1f5fae', '#ffffff'], ['#2a8a4a', '#ffffff'], ['#ffffff', '#c22020'], ['#f28c28', '#ffffff'], ['#6b3fa0', '#ffffff'], ['#ffffff', '#1f5fae'], ['#1a1a1a', '#f3c623'], ['#e5007d', '#ffffff'], ['#00a39a', '#ffffff'], ['#ffffff', '#2a8a4a'], ['#8a2b1a', '#ffe9b0'], ['#2b2b2b', '#e8c66a']];
  const NC = SHOP_PRE.length * SHOP_KIND.length, R = rng(20261108);
  const nameOf = (i) => { const k = (i * 1021) % NC; return SHOP_PRE[k % SHOP_PRE.length] + SHOP_KIND[Math.floor(k / SHOP_PRE.length)]; }; // 1021 跟 2400 互質：2400 個以內不重複
  const reg = (key, x, y, w, h, draw) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); draw(g, w, h); g.restore(); uv[key] = [(x + 1) / W, 1 - (y + h - 1) / H, (x + w - 1) / W, 1 - (y + 1) / H]; };
  const T = (g2, t, x, y, px, col, max, wt = 900) => { g2.fillStyle = col; g2.textAlign = 'center'; g2.textBaseline = 'middle'; fitFont(g2, t, max, px, wt); g2.fillText(t, x, y); };
  for (let i = 0; i < SHOP_NH; i++) { const nm = nameOf(i), [bg, fg] = SC[Math.floor(R() * SC.length)], sub = R() < 0.3 ? SHOP_SUB[Math.floor(R() * SHOP_SUB.length)] : null, fr = R(); names.push(nm);
    reg('h' + i, (i % 12) * 160, Math.floor(i / 12) * 36, 160, 36, (g2, w, h) => {
      g2.scale(1,h/48); h=48;
      g2.fillStyle = bg; g2.fillRect(0, 0, w, h);
      if (fr < 0.5) { g2.strokeStyle = fg; g2.lineWidth = 2; g2.strokeRect(3, 3, w - 6, h - 6); } else if (fr < 0.75) { g2.fillStyle = fg; g2.fillRect(0, h - 5, w, 5); } // 邊框／下面一條／什麼都沒有
      if (sub) { T(g2, nm, w / 2, 18, 26, fg, w - 16); T(g2, sub, w / 2, 38, 12, fg, w - 20, 700); } else T(g2, nm, w / 2, h / 2, 32, fg, w - 14);
    }); }
  // 同名連鎖店共用一格。
  const observed={'揚達空調工程':'#e1ded6','保群水電行':'#205846','惟欣牙醫診所':'#222630',
      '新吉也烤肉飯':'#303960','吳明世代服飾':'#676670','林登杉耳鼻喉科':'#1587a9',
      '台芽加油站':'#156751','鴨咪粉鴨肉麵飯':'#d6d1be','媄甲美睫':'#e3d750',
      '和發防水抓漏工程':'#4d4674','鐘國時報工商拾報經季日報訂派報處':'#cfc7b5','薑南家傳餅舖':'#e5dac5',
      '晴鞍診所':'#00655f','鞍卡有限公司':'#d9d3ac','忠油內湖加油站':'#2153a1',
      '早鞍茉寧精品咖啡':'#e1dfdd','醉美藝刻婚攝':'#744538','透沛思汽美':'#832e30',
      '玖司名車美容':'#353536','車麗烏汽車百貨':'#e7e6e1',
      '品優珈瑜伽':'#302d2b','華勝頓幼兒園':'#256baa','港錢動物醫院':'#eeece4',
      '洛可飛燈光設計':'#282725','鴻泰泰式料理':'#94322e','初米好時':'#429963',
      '錢一町拉麵':'#78432b','快樂瑪莉安英語':'#dca464','偉宏汽車':'#c34d53',
      '隆華汽車':'#20212a','盛旺汽車':'#db982b','星盞銀行':'#242428',
      '德瓏餐飲':'#2e303c','茂楷都更服務處':'#b03429','艾思美語':'#efe3b9',
      '日集壽司店':'#f4eee4','伊洛可髮藝':'#c35b32','興巴克咖啡':'#27282c',
      '金香鋪':'#edcb61','留老大滷味':'#b48757','弘森文理補習班':'#70ab71',
      '紅蘋菓生活百貨':'#a72728','竣神車業':'#e8e8e4','山冬餃子館':'#e6e4df',
      '晨燕素食便當':'#d2db8a','風華拉麵':'#eae9e9','瀚子造型髮藝':'#292930',
      '蔓庭托嬰中心':'#b65c73','雞湯杉':'#eaf1ed','藍映數位輸出':'#e5c963',
      '杉本田汽車':'#24375c','寵物宮園':'#669f40','泉國電子':'#c83933',
      '北極洸寵物':'#db8a56','缸盧碳烤燒餅舖':'#733d38','彰樺銀行':'#e6dbbd',
      '祐泉保健藥妝':'#25644b','泉信鋁門窗':'#e2dcc4','港派海鮮':'#252832',
      '柒依便利商店':'#e7e6df','麥薇登早午餐':'#217366','銀穗小吃':'#bb3b3c',
      '拾味便當':'#448647','江楠大藥局':'#185a89','發拉力汽車':'#999fa3',
      '甜萊春甜品':'#efece6','苔灣房屋':'#e6562e','可麗緹娜美容':'#372d2a',
      '悅音鋼琴教室':'#624773','車麗烏汽車':'#313b57','鵝肉旦':'#e8eee8',
      '福山藥局':'#6c8278','建康咖啡荳':'#d9c9a7','車麗烏美容':'#e3e2d6',
      '真誠中醫診所':'#736e66','泉霖不鏽鋼':'#405487','泡普音響':'#26272c',
      '崧太汽車':'#274c90','凰后美甲':'#d7d4d3','鍊一下健身':'#352d27',
      '諾奇咖啡':'#312e32','德政烏龍茶':'#15459d','麵飯米粉湯':'#d8a649',
      '芬美可手作':'#be8f5e','享時健康餐盒':'#1c61af','怡景身心SPA':'#1a9072',
      '惠豐汽車':'#c1bcb3','慶鋒汽車':'#34619e','蓉蓉園快餐':'#e7a829',
      '忠華郵局':'#098552','柒壹壹便利店':'#19764c','蓮邦銀行':'#137679',
      '忠華郵政':'#087e50','名達汽車':'#b02832',
      '裕電誠商行':'#dedbd0','金圓發傢俱廣場':'#cd735e','宜安牙醫診所':'#505056',
      '勵志帆星':'#db793b','儷安藥局':'#166052','鑫邸售屋':'#353941',
      '柯比快印':'#b16849','仙肉湯包':'#e9e6de','弘太泰式料理':'#292935',
      '金明豐水電':'#422568','純思司康':'#e8e6dc','凱希美語':'#b9314a',
      '辰兔設計':'#656365','以瑪內利美語':'#28416b','高熊麵食':'#e2e2dc',
      '岱金空調':'#75add4','大嘉房屋':'#67417e','儷山里民活動處':'#e0decd',
      '睿慷診所':'#e5e6e6','歡洗就好洗衣':'#e3e1cf','富寶水電材料':'#192753',
      '初米食堂':'#ece9dd','俐比雅美髮':'#172631','麥可王健身':'#683c5b',
      '禾昌中藥行':'#ba302e','希艾絲髮藝':'#252737','台灣大哥達通訊':'#e8572a',
      '奈思盒手機配件':'#28282e','健康咖啡荳專賣':'#245e58','悅南美食':'#e4cdc7',
      '卡莉娜印尼商店':'#eacf9e','鑫三和機車行':'#bd293b','拼泰料理':'#9ec6bf',
      '萌鴿手機配件':'#e4d977','忠油加油站':'#295baa','煦日實驗教育':'#f1db91',
      '叨叨咖啡':'#27292d','牛老柏市集':'#e8dfcd','樂客飛燈光設計':'#22242b',
      '嚐食小仁魚':'#dd8245','鈺山比價網':'#eee8df','湘傳滷味':'#d8c8b7',
      '攏予整復':'#f3eadd','江紀肉圓扁食':'#f0dfbb','伍勝串燒':'#484445',
      '遠船電訊':'#ca372e','立揚文理':'#1a579b','池尚便當':'#aa3027',
      '宏森地板':'#963338','慢姿髮藝':'#d96683','德正茶飲':'#1265b0',
      '大鳴茶飲':'#b75b41','緹沐美研':'#e4ccbe','田田掛包肉飯':'#404b52',
      '芭芳雲集':'#c34034','布兒湖義式坊':'#4e4048','璧湖托嬰中心':'#18515c',
      '萬安棠中醫診所':'#443539','嘉庭五金':'#dddcd1','電梓鎖體驗館':'#e1dedf',
      '歐凱便利店':'#b01b22','快照相館':'#e6b35b','男仕理髮':'#f0eee6',
      '明弈文理補習班':'#e7e8e3','喝湯食坊':'#812734','衣自洗自助洗衣':'#292a2f',
      '梅廉社超市':'#c85180','米洛彩色沙龍':'#bb6247','浩運殿日式炸物':'#222535',
      '宏育診所':'#175c41','茗月圓豬腸冬粉':'#edac32','貝麗義式餐廳':'#e5ded3',
      '拾金鵝':'#28232b','愛嘉食坊':'#b83c35','曉夫妻早餐店':'#f4d185',
      '德福麵攤':'#28784e',
      '傻圓外迷你鍋':'#e4c0c8','第衣劇場':'#e3c68c','洋揚剪髮':'#f1f1ee',
      '麗甄美容':'#dbb9c1','小火鍋牛羊肉':'#e5d849','北芳水餃麵':'#f4f1e6',
      '麥湘美早餐':'#aa3738','鹽水雞甘蔗雞':'#efe1d1','哆哆生活百貨':'#b8464f',
      '斯碧卡手作太空飲品':'#e4e4ea','亨瑞':'#38383c','松望豬腳':'#bd4542',
      '政巧乾洗商店':'#174c89','恰比':'#7b7876','心高橋藥局':'#e5c867',
      '台北牛金':'#8e3847','莉山水果店':'#e8d578','寵物用品':'#324665',
      '葛莉紗披薩':'#244636','日麗水電':'#194682','花芳':'#235997',
      '玖順水電材料':'#284888','七杉七大頭仔小吃':'#294a82','凱勝沙發':'#273f77',
      '冠達文理補習班':'#254d81','升大學升高中':'#c34e4d','薇三髮廊':'#ebe9e3',
      '金祥':'#252751',
      '園環阿華肉焿':'#f4ece2','學貫文理':'#26252b','星情音樂藝術':'#302f34',
      '樂麗漢堡':'#c3373c','基督教宣道會內瑚堂':'#f4eded','杉姆叔叔美語':'#f4f1eb',
      '小杏運選物販賣':'#619ead','耐圖耐汽車維修保養中心':'#165bbc','甄耶穌教會':'#f2f1e7',
      '日利冷氣大贈送':'#b4313b','梯吉義麵燉飯':'#86838b','萊特希爾汽車美容':'#302f36',
      '真真髮妝・洗衣':'#b23c58','林泉科技':'#23242b','文誠教育':'#e6bd3e',
      '鎂韻音樂':'#c77082','巧麗剪染美甲美睫越式洗髮':'#328fc1','森霖幼兒園':'#e5c998',
      '納緹咖啡':'#765039','小荷馬影印':'#702b64','麥可義大利麵燉飯':'#e8e4dd',
      '佳潤齋茶藝術文化':'#f1eee3','麗芯電腦文理補習班':'#e3aa40','阿洛斯咖啡':'#f5f2e7',
      '涼社翰排骨便當':'#b32327','舒店手作鍋物':'#e5e3da','谷川小夫格鬥用品':'#383a3c',
      '芹坊音樂教室':'#234691','明人':'#7b273c','典芋掌芋圓甜湯':'#348a9a',
      '嘟抄手':'#c44537',
      '鷗之香美食坊':'#c2d7e9','梅霖防水工程行':'#383640','李銘賢服務處':'#387bb9',
      '耶球棒壘用品':'#e4e1d8','ALLRESIPES':'#282e36','réunyon':'#2b2b31',
      '光佳窗簾':'#367872','朋欣乾洗名店':'#237982','弘明建設':'#f0ece4',
      '艾放學':'#22819b','可莉可頌':'#f4ebd9','統勝超級商店':'#e9ebeb',
      '嘉乾洗名店':'#335584','禾康藥局':'#e46443','黃嘉鮮肉包':'#aaaa9d',
      '湯尼司豬排':'#31251f','安迪斯':'#944c44','力昌眼鏡':'#e5962b',
      '鈺鈺町便當':'#f6b924','宸修鞋洗包':'#843448','辰熙珠寶':'#754126',
      '卓悅美語':'#e2cf81','泰灣房屋':'#e66443','田來春':'#e7e3dd',
      '柏世資優數學':'#345382','嘉音英語':'#d7504d','龐爺爺文具玩具':'#d88c49',
      '采晶美容美體':'#c32839','薇薇美容按摩':'#4f4950','亞瑪哈機車排檢':'#e1dddd',
      '飛納汽修冷氣':'#2448a3','禮髮120':'#f1eee9','璇酒店':'#554d49',
      '參陽機車':'#c53330','曜昇牙醫':'#244e97','配管衛浴':'#293e78',
      '佰隆建材五金':'#e7e7dc','宥床市':'#233985','陽洸廚坊':'#193e34',
      '富音助聽器':'#e68442','思惟睡眠醫學中心':'#356d9d','自助洗衣':'#c49339',
      '苞果甜點':'#e6c2cd','麗杉街鵝肉庭':'#c95425','肉與葉務':'#982331',
      '歐百拉':'#765c49','台玩彩券':'#17736f','城仕車旅停車':'#de9c33',
      '友扇鳥烏克麗麗':'#232729','凱盛沙發窗簾壁紙':'#254379','雪莉剪髮':'#443c39',
      '富愷水電行':'#227653','洗衣專家':'#393f44','登鹿食堂':'#e5dcd7',
      '狀元燒肉刈包歡樂夠特大牛排':'#e7bd5d','水果飲品':'#348957','吃虹雞肉':'#e0c8ab',
      '髮藝':'#29282c','頂邦實業有限公司':'#929284',
      '佳芯乾洗店':'#214c87','荳花店':'#fff8ed','華盛墩幼兒園':'#f5d653',
      '緹媽媽輕食咖啡':'#212426','白采小姐':'#737978','牛伊牛厚切牛排':'#b62723',
      '艾兒美甲美睫':'#1c1b20','曉庭院泰食':'#754126','蝦批店到店':'#ec4b28',
      '七展茶':'#183657','吉興臭臭鍋':'#713b85','小麥自煮餐':'#c7271f',
      '歐雅國際花藝學薈':'#191b1f','宏泉洗衣店':'#173c75','饗健康餐盒':'#f7a527',
      '仙廚房':'#e4e9e7','金日髮廊':'#873453','幸馥滷味':'#e37348',
      '姜記古早味豬腳':'#e1bf39','越南小吃':'#e8e7dc','昌宏刻印配鎖行':'#30274b',
      '七三七老山冬牛肉麵':'#b6363a','珍飽健康流食坊':'#e7e7dc','享恩台南虱目魚':'#a5302b',
      '紅梁炭烤燒餅舖':'#654339','TOKO絲莉安蒂':'#e8e8e3','三明治':'#e6a646',
      '基仕補習班':'#672746','鮮活蝦料理':'#b7333b','七三七蒙女鞋':'#f1c92e',
      '好來屋娃娃園':'#ed8eac','珍煮單茶飲':'#363138','佳茵英語':'#b6323c',
      '雞富炸雞':'#d78741','揉屋冰品':'#f0dfcd','湯一斤拉麵':'#e6e8ee',
      '雞大耶':'#e2a52e','開欣涼麵':'#d6e2b6','曉林髮廊':'#65a62c',
      '仁從眾牛排':'#a72630','烏濃茶飲':'#d2bd58','亞鈺快剪':'#212025',
      '七三柒乾拌麵':'#ebd799','泳和豆漿':'#eae6dc','佳鼎珠寶':'#28242e',
      '康仕美麗湖藥局':'#2456ae','春添藥局':'#273952','昭境中醫':'#d3c4ad',
      '杏壹港墘藥局':'#008197','柒柒潤餅刈包':'#f2eade','濟淵棠中醫診所':'#f0eff0',
      '鈺峰珠寶鑽金店':'#b82d37','柒三柒刀削麵':'#e2ac4a','向日奎文理補習班':'#185948',
      '美好食光早午餐':'#f2f0ee','富圓藥房':'#914649','柒三柒超商':'#c3383d',
      '南洋叢霖':'#e3e5df','彰畫肉圓臭豆腐':'#f1eee1','勝慶棉被寢具':'#efdee0',
      '柒三柒炒米粉':'#f1b42f','康拜手搖茶':'#af2343','飆瀚健康屋':'#ab3440',
      '水果大旺':'#e1a453','銀向雲泰美食館':'#55368b','池尚木片便當':'#f1e4d6',
      '碧杉岩桶仔雞':'#a93339','甄味肉圓':'#a4584a','古灶味麻油豬肝麵線':'#e4dcca',
      '百翰外語':'#42872e','L吉DC模型車':'#2b2a30','鼎湘小館':'#483537',
      '滷嘟香滷味':'#b02d2b','橋記麵食':'#bd3036','均禾素食':'#b12831',
      '阿和豬腸冬粉':'#f0c73d','伸仔滷味':'#a52f25','冰品甜湯':'#d7858d',
      '力才牙醫診所':'#eee5c4','市壹布行':'#f1eee5','誠記東山鴨頭':'#eae7db',
      '拓普手機配件':'#f6f6f2','阿樺食堂':'#252541','珍好味香炸雞':'#f1ce6c',
      '莊佳班麻油雞':'#f3ba24','若斯特西堤咖啡':'#204936','球堡早午餐':'#d74424',
      '勤韻音樂':'#d3e0bd','菜老師蔬食便當':'#f2f1de','生活館五金百貨':'#c99479',
      '漾仔造型髮藝':'#67696d','絲碧靜洗衣':'#49525b','速酷電動機車':'#252429',
      '芝馬街美語':'#168859','夠夠騎換電站':'#f5f4f1','匯峰汽車服務中心':'#e7e6e1',
    '宏森文理補習班':'#609758','麥味燈早午餐':'#184c3e','米栗咖啡':'#694332',
    '曼嘟髮型':'#33332d','大中樺銀樓':'#a62a27','居禾喜':'#504b48',
    '柯妮卡影像':'#2d4e99','清欣福泉':'#27584c','文芯牙醫':'#e4c867',
    '旺望精品百貨':'#153899','阿益蔬果':'#e2e9da','荳點':'#e4ba4d',
    '仲勝鐘錶眼鏡':'#70273c','仁鴻耳鼻喉科':'#26564a','環杉健康素食':'#80b451',
    '圓大藥局':'#f0f3e9','阿芹水餃':'#e6ddd0','雞達雞排茶飲':'#e1cfab',
    '江楠生活百貨':'#f1cb35','年帶電視':'#282729','霖俊民牙醫':'#f2efe2',
    '佑康中醫診所':'#eaece3','牛尚野牛肉麵':'#f2f0ec','花物記事':'#efebe1',
    '手工皂方':'#f0e8dc','呷尚飽早餐':'#242125','桐花牌廚具':'#272329',
    '玉峰珠寶銀樓':'#981c2d','摸摸購物':'#cc367a','膨派火鍋':'#252633',
    '優艾福熙健身':'#a6282a','晶誠資訊':'#343c43',
    '禾連家電':'#203a92','金媄服飾':'#b32942','集嗑人間茶館':'#15543a',
    '里記延叁溫體牛':'#bc2422','杉葉機車':'#c42528','樹民經濟便當':'#211e1b',
    '桂來彪湖南臘肉':'#b32824','譯牛車':'#292724','無勁藏串燒居酒屋':'#503729',
    '佳樂馥超市':'#e27324',
    '盛太郎和食':'#bf3934','雪求咖啡':'#103c31','賀旺淨水':'#2668a6',
    '好樂青自助洗衣':'#304769','冬港生魚片':'#da5142','大耀家電維修':'#ffbf31','一留眼鏡':'#205da8',
    '大平油漆行':'#faf6db','艾堤早餐吧':'#894b43','富慷文德藥局':'#ffe073',
    '肉杯杯茶飲':'#91cde9','康捷牙醫':'#473544','楊光自助餐':'#ffcc52','岩三石頭火鍋':'#104932','檳榔店':'#08783d',
    '雙鑫廚具':'#39383a','友車汽車':'#34383e','寵艾寵物':'#eae9df','香姑肉羹':'#ffda39',
    '摩絲漢堡':'#bc2b36','星巴客咖啡':'#262424','彼德好咖啡':'#1e3760','程大文理':'#c1861e',
    '泰迴味':'#24201c','全佳便利店':'#1b775b','安淇兒婦嬰':'#b21922','蔬禾餐館':'#77797a','燦崑電器':'#254889'};
  const extraNames=new Set();
  for (const [,,name,kind] of NH_EXTRA_SHOPS) {
    if (extraNames.has(name)) continue;
    const i=extraNames.size;
    extraNames.add(name);
    const bg=observed[name]||{bank:'#066e71',clinic:'#1476a7',auto:'#292e37',tea:'#276455',beauty:'#793d65',
      mart:'#13725a',office:'#324866'}[kind]||['#a72823','#873d1f','#825126','#253751'][i%4];
    // 前 182 格沿用原位置，後續各排從直招下方開始。
    const sx=i>=182 ? (i-182)%16*128+4 : i<160 ? i%16*120 : i<170 ? 640+(i-160)*120 : 1160+(i-170)%6*120;
    const sy=i>=182 ? 2050+Math.floor((i-182)/16)*32 : i<160 ? 1044+Math.floor(i/16)*28 : i<170 ? 1012 : 1598+Math.floor((i-170)/6)*32;
    reg('店'+name,sx,sy,120,28,(p,w,h)=>{
      p.fillStyle=bg; p.fillRect(0,0,w,h);
      p.fillStyle=kind==='mart'?'#ffae3c':'#f2d69f'; p.fillRect(2,h-4,w-4,2);
      if (kind==='appliance') {
        p.fillStyle='#c5263c'; p.fillRect(0,0,w*.42,h);
        T(p,'禾連',w*.21,h/2,17,'#fff',w*.39);
        T(p,'家電',w*.71,h/2,17,'#fff',w*.50);
        return;
      }
      if (name==='鐘國時報工商拾報經季日報訂派報處') {
        // 兩排各八字，留出下緣的色帶。
        T(p,name.slice(0,8),w/2,7,11,'#10294b',w-9);
        T(p,name.slice(8),w/2,18,11,'#10294b',w-9);
        return;
      }
      if (name==='艾堤早餐吧') {
        p.fillStyle='#212026'; p.fillRect(w/2,0,w/2,h);
        T(p,'艾堤早餐吧',w/4,h/2,14,'#fff9ed',w/2-6);
        T(p,'剪・撿頭毛',3*w/4,h/2,14,'#f3f1ef',w/2-6);
        return;
      }
      if (kind==='lunchDraw') {
        p.fillStyle='#fbfbf6'; p.fillRect(0,0,w/2,h);
        p.fillStyle='#ffe399'; p.fillRect(w/2,0,w/2,h);
        T(p,'式拾福',w/4,h/2,15,'#282733',w/2-6);
        T(p,'公益彩券',3*w/4,h/2,14,'#b62722',w/2-6);
        return;
      }
      if (name==='拓普手機配件') {
        for(const x of [1,w-22]) {
          p.fillStyle='#409858'; p.fillRect(x,3,21,10);
          p.fillStyle='#bf4166'; p.fillRect(x,19,21,4);
        }
        T(p,name,w/2,h/2,15,'#242431',w-48);
        return;
      }
      if (name==='莊佳班麻油雞'||name==='阿樺食堂'||name==='珍好味香炸雞') {
        const chicken=name==='莊佳班麻油雞';
        const fg=chicken?'#9a241d':name==='阿樺食堂'?'#f4d78c':'#af2226';
        if(chicken) {
          T(p,'腰尺',12,h/2,9,fg,18);
          T(p,'麵線',w-12,h/2,9,fg,18);
        }
        T(p,name,w/2,h/2,18,fg,chicken?w-43:w-10);
        return;
      }
      if (name==='饗健康餐盒') {
        const blue='#264d91', cream='#fff1c5';
        p.fillStyle='#d88925';
        for (let x=2;x<w;x+=4) p.fillRect(x,0,1,h);
        p.fillStyle=blue;
        p.beginPath(); p.arc(16,h/2,12,0,2*Math.PI); p.fill();
        p.fillStyle=cream; p.fillRect(7,18,18,1);
        T(p,'饗',16,11,12,cream,14);
        for (const d of [-1,1]) T(p,'饗健康',64+d,14+d,20,blue,64);
        T(p,'饗健康',64,14,20,'#fff8df',64);
        T(p,'餐盒',107,17,11,blue,23);
        return;
      }
      if (name==='歐雅國際花藝學薈') {
        T(p,'花藝',18,h/2,13,'#e1dcca',29);
        T(p,name,76,h/2,12,'#faf9f5',79);
        return;
      }
      if (name==='荳花店') {
        p.fillStyle='#fff8ed'; p.fillRect(0,0,w,h);
        p.fillStyle='#85233d';
        for (const x of [3,w-6]) p.fillRect(x,2,3,h-4);
        T(p,name,w/2,h/2,21,'#85233d',w-25);
        return;
      }
      if (name==='七展茶'||name==='小麥自煮餐') {
        const gold=name==='七展茶'?'#e9c377':'#ffdf53';
        T(p,name,w/2,h/2-1,18,gold,w-9);
        return;
      }
      if (name==='華盛墩幼兒園') {
        p.fillStyle='#28854a';
        for (const y of [0,h-4]) p.fillRect(0,y,w,4);
        const ink=['#c93628','#1a5389','#367b37','#c53432','#225185','#9c3973'];
        [...name].forEach((ch,i)=>T(p,ch,w*(i+.5)/6,h/2,18,ink[i],w/6-1));
        return;
      }
      if (name==='牛伊牛厚切牛排'||name==='緹媽媽輕食咖啡') {
        const steak=name==='牛伊牛厚切牛排';
        T(p,name.slice(0,3),w*.235,h*.5,19,'#fff9eb',w*.425);
        p.fillStyle=steak?'#ffdc7f':'#bdbcb9';
        p.fillRect(w*.47,h*.17,1,h*.66);
        T(p,name.slice(3),w*.731,h*.5,13,'#fff9eb',w*.45);
        return;
      }
      if (name==='巧麗剪染美甲美睫越式洗髮') {
        T(p,name.slice(0,2),w*.18,h*.5,20,'#fff',w*.29);
        T(p,name.slice(2),w*.66,h*.51,13,'#fff',w*.61);
        return;
      }
      if (name==='拾金鵝') {
        p.fillStyle='#18161b';
        for (let x=1;x<w;x+=4) p.fillRect(x,0,1,h);
        T(p,name,w/2,h/2,20,'#f1d595',w-10);
        return;
      }
      if (name==='鈺山比價網') {
        T(p,name,w/2,h/2,18,'#224b8f',w-8);
        return;
      }
      if (name==='芭芳雲集') {
        p.fillStyle='#f7ca52';
        p.fillRect(0,h-3,w,3);
        T(p,name,w/2,h/2-1,18,'#ffe687',w-9);
        return;
      }
      if (name==='男仕理髮') {
        for (let j=0;j<6;j++) {
          p.fillStyle=['#b92d37','#f9f7ec','#23558b'][j%3];
          p.fillRect(4,h*j/6,6,h/6);
        }
        T(p,name,w/2+5,h/2,18,'#25252a',w-18);
        return;
      }
      if (name==='曉夫妻早餐店') {
        p.fillStyle='#fff9ea';
        p.fillRect(0,0,w,h*.32);
        T(p,name,w/2,h*.59,18,'#9b421f',w-9);
        return;
      }
      if (name==='歡洗就好洗衣') {
        p.fillStyle='#ffda70';
        p.fillRect(0,0,29,h);
        p.fillStyle='#44847e';
        for (const [x,y,a,b] of [[5,7,19,8],[9,12,11,10]]) p.fillRect(x,y,a,b);
        p.fillStyle='#ffda70';
        p.fillRect(12,7,5,3);
        T(p,name,74,h/2,16,'#214456',84);
        return;
      }
      if (name==='岱金空調') {
        T(p,'岱金',w*.28,h*.48,19,'#142840',w*.44);
        T(p,'空調',w*.73,h*.48,18,'#ab222a',w*.42);
        return;
      }
      if (name==='牛老柏市集') {
        p.fillStyle='#fffef3';
        p.fillRect(0,0,w,h);
        p.fillStyle='#255890';
        p.fillRect(0,h-3,w,3);
        T(p,name,w/2,h*.46,19,'#23558b',w-14);
        return;
      }
      if (name==='忠油加油站') {
        p.fillStyle='#f2f4f7';
        p.fillRect(0,h-6,w,6);
        p.fillStyle='#ae343a';
        p.fillRect(0,h-4,w,4);
        T(p,name,w/2,h*.41,17,'#fff',w-14);
        return;
      }
      if (name==='統勝超級商店') {
        p.fillStyle='#185897';
        p.fillRect(0,h-6,w,2);
        p.fillRect(0,h-3,w,2);
        T(p,name,w/2,h/2-3,18,'#bc211c',w-9);
        return;
      }
      const navy=['鴨咪粉鴨肉麵飯','媄甲美睫','鐘國時報工商拾報經季日報訂派報處','薑南家傳餅舖','鞍卡有限公司','早鞍茉寧精品咖啡','車麗烏汽車百貨','港錢動物醫院','盛旺汽車','艾思美語','日集壽司店','金香鋪','留老大滷味','竣神車業','山冬餃子館','晨燕素食便當','風華拉麵','雞湯杉','藍映數位輸出','彰樺銀行','泉信鋁門窗','柒依便利商店','甜萊春甜品','鵝肉旦','建康咖啡荳','車麗烏美容','凰后美甲','麵飯米粉湯','芬美可手作','惠豐汽車','蓉蓉園快餐','裕電誠商行','純思司康','高熊麵食','岱金空調','歡洗就好洗衣','初米食堂','悅南美食','卡莉娜印尼商店','拼泰料理','萌鴿手機配件','煦日實驗教育','牛老柏市集','嚐食小仁魚','鈺山比價網','湘傳滷味','攏予整復','江紀肉圓扁食','慢姿髮藝','緹沐美研','嘉庭五金','電梓鎖體驗館','快照相館','男仕理髮','明弈文理補習班','茗月圓豬腸冬粉','貝麗義式餐廳','傻圓外迷你鍋','洋揚剪髮','鹽水雞甘蔗雞','斯碧卡手作太空飲品','心高橋藥局','莉山水果店','薇三髮廊','文誠教育','森霖幼兒園','麥可義大利麵燉飯','佳潤齋茶藝術文化','麗芯電腦文理補習班','阿洛斯咖啡','舒店手作鍋物','嘟抄手','鷗之香美食坊','耶球棒壘用品','可莉可頌','力昌眼鏡','鈺鈺町便當','卓悅美語','田來春','龐爺爺文具玩具','亞瑪哈機車排檢','禮髮120','佰隆建材五金','自助洗衣','苞果甜點','登鹿食堂','狀元燒肉刈包歡樂夠特大牛排','吃虹雞肉','頂邦實業有限公司','仙廚房','幸馥滷味','姜記古早味豬腳','越南小吃','珍飽健康流食坊','TOKO絲莉安蒂','三明治','七三七蒙女鞋','好來屋娃娃園','揉屋冰品','湯一斤拉麵','開欣涼麵','烏濃茶飲','七三柒乾拌麵','泳和豆漿','昭境中醫','柒柒潤餅刈包','濟淵棠中醫診所','柒三柒刀削麵','美好食光早午餐','南洋叢霖','彰畫肉圓臭豆腐','勝慶棉被寢具','柒三柒炒米粉','水果大旺','池尚木片便當','古灶味麻油豬肝麵線','阿和豬腸冬粉','力才牙醫診所','市壹布行','誠記東山鴨頭','拓普手機配件','珍好味香炸雞','莊佳班麻油雞','勤韻音樂','菜老師蔬食便當','生活館五金百貨','夠夠騎換電站','匯峰汽車服務中心','文芯牙醫','阿益蔬果','荳點','環杉健康素食','圓大藥局','阿芹水餃','雞達雞排茶飲','江楠生活百貨','霖俊民牙醫','佑康中醫診所','牛尚野牛肉麵','花物記事','手工皂方','富慷文德藥局','楊光自助餐','大平油漆行','冬港生魚片','大耀家電維修','肉杯杯茶飲'].includes(name);
      const lettering={
        '揚達空調工程':'#163783',
        '保群水電行':'#ffdc63',
        '新吉也烤肉飯':'#b72019',
        '鑫邸售屋':'#ffdc63',
        '仙肉湯包':'#163783',
        '金明豐水電':'#ffdc63',
        '儷山里民活動處':'#b72019',
        '睿慷診所':'#163783',
        '第衣劇場':'#b72019',
        '亞瑪哈機車':'#b72019',
        '麗甄美容':'#b72019',
        '小火鍋牛羊肉':'#b72019',
        '北芳水餃麵':'#b72019',
        '園環阿華肉焿':'#b72019',
        '基督教宣道會內瑚堂':'#b72019',
        '杉姆叔叔美語':'#163783',
        '耐圖耐汽車維修保養中心':'#ffdc63',
        '甄耶穌教會':'#163783',
        '日利冷氣大贈送':'#ffdc63'
      }[name];
      const fg=lettering || (name==='弘明建設'?'#6b4230':navy?'#10294b':name==='岩三石頭火鍋'?'#ffdf54':name==='香姑肉羹'?'#ae1916':name==='寵艾寵物'?'#213343':'#fffdf5');
      if (name==='新吉也烤肉飯') {
        for (const dx of [-1,0,1]) for (const dy of [-1,0,1]) {
          if (dx || dy) T(p,name,w/2+dx,h/2-1+dy,18,'#fff6e5',w-9);
        }
      }
      T(p,name,w/2,h/2-1,18,fg,w-9);
    });
  }
  for (let i = 0; i < SHOP_NV; i++) { const nm = nameOf(SHOP_NH + i), [bg, fg] = SC[Math.floor(R() * SC.length)]; names.push(nm);
    reg('v' + i, (i % 42) * 48, 1664 + Math.floor(i / 42) * 192, 48, 192, (g2, w, h) => {
      g2.fillStyle = bg; g2.fillRect(0, 0, w, h); g2.strokeStyle = fg; g2.lineWidth = 2; g2.strokeRect(3, 3, w - 6, h - 6);
      const ch = [...nm], step = Math.min(36, (h - 14) / ch.length); g2.fillStyle = fg; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.font = `900 ${Math.min(30, step * 0.86)}px ${SANS}`;
      ch.forEach((k, j) => g2.fillText(k, w / 2, 7 + step * (j + 0.5) + (h - 14 - step * ch.length) / 2));
    }); }
  // 橫招下方的 1920 × 338，最多 90 組橫招與側招，不另加貼圖或繪圖批次。
  const roadNames=NH_SIGNS;
  if (roadNames.length>96) throw new Error('沿街招牌超出貼圖');
  roadNames.forEach((name,i)=>{
    const colors={'七宜便利店':['#fff7e4','#11865c'],'炙真麵食':['#fdf9ec','#11695c'],'三合烤物':['#ffc834','#b62216'],'立萊豆漿':['#fff7df','#b51b13'],
      '甘蔗瑪瑪':['#f7f4e8','#206244'],'串久留居酒屋':['#33251d','#fff6e8'],'伍桐號茶飲':['#df7226','#fff'],
      '泉國素食':['#52a330','#fff'],'歐凱便利店':['#b01b22','#fff'],'土蒂銀行':['#146338','#fff']};
    const [bg,fg]=colors[name]||[/銀行|醫/.test(name)?'#136875':/便利|眼鏡|電信/.test(name)?'#165aa0':
      /咖啡|茶|日料/.test(name)?'#503a30':/蔬果|素食/.test(name)?'#387334':['#ae3425','#e49b22','#2c414b','#8b2738'][i%4],'#fff9ec'];
    reg('街'+name,i%16*120,1326+Math.floor(i/16)*33,120,33,(p,w,h)=>{
      p.fillStyle=bg; p.fillRect(0,0,w,h); p.fillStyle='#ffdfa2'; p.fillRect(3,h-4,w-6,2);
      T(p,name,w/2,15,21,fg,w-9);
    });
    reg('巷'+name,i%60*32,1524+Math.floor(i/60)*69,32,69,(p,w,h)=>{
      p.fillStyle=bg; p.fillRect(0,0,w,h); p.strokeStyle='#ffdfa2'; p.strokeRect(2,2,w-4,h-4);
      if(name==='世林蔬果') {
        [...'世林蔬果行'].forEach((c,j)=>{
          p.fillStyle='#faf5df'; p.fillRect(0,j*14,w,1);
          T(p,c,16,7+j*14,13,'#fff',22);
        });
        return;
      }
      const word=name.match(/銀行|診所|牙醫|咖啡|蔬果|機車|眼鏡|早餐|動物醫院|便利店|豆漿|燒餅|文具|藥妝|中醫|牛肉麵|小火鍋|鐵板燒|小吃|彩券|豬腳|便當|漢堡/)?.[0]||name.slice(0,4);
      const dy=59/word.length;
      [...word].forEach((c,t)=>T(p,c,16,5+(t+.5)*dy,Math.min(22,dy),fg,25));
    });
  });
  // 沿用同一張貼圖，右側未用的 128×1664 留給江南街，最多 40 橫招和 12 側招。
  let side = 0, row = 0;
  for (const [,kind,name,bg,fg,blade] of JN_SIGNS) {
    if (row>=40 || (blade && side>=12) || uv[name]) throw new Error('江南街招牌重複或超出貼圖範圍');
    reg(name,1920,34*row++,128,34,(p,w,h)=>{
      p.fillStyle='#'+bg; p.fillRect(0,0,w,h);
      if(kind==='mart') {
        for(const y of [1,29]) { p.fillStyle='#2375c1'; p.fillRect(0,y,w,4); }
        p.fillStyle='#f15b77'; p.fillRect(0,6,w,3);
      } else if(kind==='tea'||kind==='meal') {
        p.strokeStyle='#'+fg; p.strokeRect(3,3,w-6,h-6);
      } else if(kind==='print'||kind==='salon') {
        p.fillStyle='#8cdcaa'; p.fillRect(0,29,w,3);
      }
      T(p,name,64,kind==='mart'?19:17,kind==='mart'?16:22,'#'+fg,116);
    });
    if (!blade) continue;
    reg('側'+name,1920+side%4*32,1360+Math.floor(side/4)*100,32,100,(p,w,h)=>{
      const dark=kind==='clinic'?'#602269':blade.includes('診')?'#254789':'#'+bg;
      const ink=blade.includes('診')?'#ffe277':'#'+fg;
      p.fillStyle=dark; p.fillRect(0,0,w,h); p.strokeStyle=ink; p.strokeRect(2,2,w-4,h-4);
      const dy=Math.min(29,88/blade.length);
      [...blade].forEach((ch,j)=>T(p,ch,16,50+(j-(blade.length-1)/2)*dy,Math.min(dy,23),ink,26));
    });
    side++;
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  return { tex: t, uv, names };
}
// 路名牌、直立招牌、車站、公園學校的牌子、施工欄杆：一張 1024×2048
function signAtlas(aniso, names, boards, lms) {
  const W = 1024, H = 2048, [c, g] = cv(W, H), uv = {};
  const reg = (key, x, y, w, h, draw) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); draw(g, w, h); g.restore(); uv[key] = [(x + 1) / W, 1 - (y + h - 1) / H, (x + w - 1) / W, 1 - (y + 1) / H]; };
  const T = (g2, t, x, y, px, col, max, wt = 700) => { g2.fillStyle = col; g2.textAlign = 'center'; g2.textBaseline = 'middle'; fitFont(g2, t, max, px, wt); g2.fillText(t, x, y); };
  const extras = new Map();
  for (const row of LS_ROWS) for (const [,,name,bg,fg] of row[4]) {
    if (name) extras.set(name,['#'+bg,'#'+fg]);
  }
  extras.set('內湖國小',['#1665ab','#ffffff']);
  extras.set('停車場',['#185084','#ffffff']);
  extras.set('施工中',['#ed6e30','#ffffff']);
  extras.set('德崴眼鏡',['#203567','#ffffff']);
  extras.set('港墘派出所',['#202332','#ff7656']);
  let slot=0;
  for (const [name,[bg,fg]] of extras) {
    const i=slot++;
    reg(name,170*(i%6),1792+64*Math.floor(i/6),170,64,(p,w,h)=>{
      p.fillStyle=bg; p.fillRect(0,0,w,h);
      p.fillStyle=fg; p.fillRect(5,56,w-10,2);
      T(p,name,w/2,29,36,fg,w-18);
    });
  }
  reg('跑馬燈',608,1920,380,52,(p,w,h)=>{
    p.fillStyle='#201d1b'; p.fillRect(0,0,w,h);
    T(p,'歡迎光臨  內湖國小',w/2,h/2,34,'#ff7d37',w-20);
  });
  reg('麗山',608,1976,256,72,(p,w,h)=>{
    p.fillStyle='#8c5640'; p.fillRect(0,0,w,h);
    T(p,'麗 山',128,24,37,'#ffdf93',188);
    T(p,'Junior High School',128,55,16,'#ffe7b2',210);
  });
  reg('校柱',0,1920,72,128,(p,w,h)=>{
    p.fillStyle='#ac9671'; p.fillRect(0,0,w,h);
    [...'內湖國小'].forEach((ch,j)=>T(p,ch,w/2,17+j*31,28,'#fff9de',w-4));
  });
  reg('校牆',80,1920,512,128,(p,w,h)=>{
    p.fillStyle='#224477'; p.fillRect(0,0,w,h);
    for (let j=0;j<3;j++) {
      p.fillStyle=['#487fad','#3369aa','#143663'][j];
      p.beginPath(); p.moveTo(0,h);
      for(let i=0;i<=w;i+=4) p.lineTo(i,38+j*36+Math.sin(i*.019+j)*18);
      p.lineTo(w,h); p.fill();
    }
    T(p,'臺北市內湖區內湖國民小學',254,39,31,'#fff6d1',420);
    T(p,'NEIHU    ELEMENTARY    SCHOOL',254,71,18,'#ffce67',397);
    p.fillStyle='#fffbd9';
    for (const x of [22,396]) {
      p.beginPath(); p.moveTo(x,94); p.lineTo(x+77,71); p.lineTo(x+41,118);
      p.lineTo(x+32,99); p.lineTo(x+64,79); p.closePath(); p.fill();
    }
  });
  // 在同一張貼圖的前 1008 列放下街道、巷弄與步道。
  if (names.length>198) throw new Error('路名超出貼圖');
  names.forEach(([nm,en],i)=>reg('n'+i,i%6*170,Math.floor(i/6)*30,170,30,(p,w,h)=>{
    p.fillStyle='#1f4f9c'; p.fillRect(0,0,w,h);
    p.strokeStyle='#fff'; p.lineWidth=1.3; p.strokeRect(2,2,w-4,h-4);
    T(p,nm,w/2,en?11:15,en?16:20,'#fff',w-10);
    if (en) T(p,en,w/2,23,8,'#dfe8f5',w-12,600);
  }));
  // 直立招牌 64×256 × 16
  const SC = [['#d6342b', '#fff'], ['#f3c623', '#c0141a'], ['#ffffff', '#1f5fae'], ['#1f5fae', '#fff'], ['#2a8a4a', '#fff'], ['#f28c28', '#fff'], ['#ffffff', '#d6342b'], ['#222222', '#f3c623']];
  for (let i = 0; i < 16; i++) reg('v' + i, i * 64, 1008, 64, 256, (g2, w, h) => {
    const [bg, fg] = SC[i % SC.length], word = SHOPS[(i * 5 + 2) % SHOPS.length];
    g2.fillStyle = bg; g2.fillRect(0, 0, w, h); g2.strokeStyle = fg; g2.lineWidth = 3; g2.strokeRect(4, 4, w - 8, h - 8);
    const ch = [...word], step = Math.min(56, (h - 24) / ch.length); g2.fillStyle = fg; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.font = `900 ${Math.min(46, step * 0.86)}px ${SANS}`;
    ch.forEach((k, j) => g2.fillText(k, w / 2, 12 + step * (j + 0.5) + (h - 24 - step * ch.length) / 2));
  });
  // 車站、引導、施工、學校和公園牌，共用地標牌上方的 136 列。
  if (boards.length>28) throw new Error('公園與學校牌超出貼圖');
  boards.forEach((b,i)=>reg('b'+i,i%7*146,1264+Math.floor(i/7)*34,146,34,(g2,w,h)=>{
    g2.scale(w/256,h/68); w=256; h=68;
    if (b.t === 'station') { g2.fillStyle = '#20323f'; g2.fillRect(0, 0, w, h); g2.fillStyle = '#b07a3a'; g2.fillRect(0, h - 8, w, 8); T(g2, b.nm + '站', 92, 30, 40, '#fff', 150); T(g2, b.en || '', 196, 32, 18, '#cfe0ea', 100, 600); }
    else if (b.t === 'guide') { g2.fillStyle = '#1d7a46'; g2.fillRect(0, 0, w, h); g2.strokeStyle = '#fff'; g2.lineWidth = 3; g2.strokeRect(4, 4, w - 8, h - 8); T(g2, b.nm, w / 2 - 20, 30, 38, '#fff', w - 70); T(g2, b.en || '', w / 2 - 20, 56, 13, '#fff', w - 70, 600); g2.fillStyle = '#fff'; g2.beginPath(); if (b.arrow === 'r') { g2.moveTo(w - 18, 34); g2.lineTo(w - 38, 14); g2.lineTo(w - 38, 26); g2.lineTo(w - 60, 26); g2.lineTo(w - 60, 42); g2.lineTo(w - 38, 42); g2.lineTo(w - 38, 54); } else { g2.moveTo(w - 40, 14); g2.lineTo(w - 22, 34); g2.lineTo(w - 32, 34); g2.lineTo(w - 32, 56); g2.lineTo(w - 48, 56); g2.lineTo(w - 48, 34); g2.lineTo(w - 58, 34); } g2.closePath(); g2.fill(); }
    else if (b.t === 'work') { for (let x = -h; x < w; x += 34) { g2.fillStyle = (x / 34) % 2 ? '#f47b20' : '#ffffff'; g2.beginPath(); g2.moveTo(x, h); g2.lineTo(x + 17, h); g2.lineTo(x + 17 + h, 0); g2.lineTo(x + h, 0); g2.fill(); } g2.fillStyle = 'rgba(200,30,30,0.92)'; g2.fillRect(46, 12, w - 92, h - 24); T(g2, '道路施工 請改道', w / 2, h / 2, 26, '#fff', w - 104); }
    else if (b.t === 'school') { g2.fillStyle = '#7a1f1f'; g2.fillRect(0, 0, w, h); T(g2, b.nm, w / 2, h / 2, 36, '#f4e6c0', w - 20); }
    else { g2.fillStyle = '#5b6a52'; g2.fillRect(0, 0, w, h); g2.fillStyle = '#6f7f64'; g2.fillRect(4, 4, w - 8, h - 8); T(g2, b.nm, w / 2, h / 2, 34, '#fffbe8', w - 20); }
  }));
  // 地標的牌子 256×68 × 8（y 1400…1536）：石頭的、金字的⋯（照參考照片）
  const LST = {
    stone: ['#2a2622', '#e8c66a', 2], // 碧湖公園：黑花崗岩、金字
    white: ['#efece4', '#4a3a2c', 1], // 內湖國小：白色石牆、深褐字
    red: ['#a27b68', '#ffe095', 0], // 麗山國中
    green: ['#2f4a35', '#eef2e8', 2], // 大港墘公園：墨綠石碑
    grey: ['#c9ccce', '#ffffff', 0], // 西湖圖書館：灰白磁磚牆、白色立體字
    frieze: ['#dcd9d0', '#6a625c', 0], // 湖光教會：石頭的額枋、刻的字
    gold: ['#2b2b2b', '#d8b45e', 2], // 港墘站出入口：金色的站名牌
  };
  LST.frieze[1] = '#6a6358';
  (lms || []).slice(0, 8).forEach((m, i) => reg('L' + i, (i % 4) * 256, 1400 + Math.floor(i / 4) * 68, 256, 68, (g2, w, h) => {
    const [bg, fg, bd] = LST[m.st] || LST.white;
    g2.fillStyle = bg; g2.fillRect(0, 0, w, h);
    if (bd) { g2.strokeStyle = fg; g2.lineWidth = bd; g2.strokeRect(5, 5, w - 10, h - 10); }
    if (m.en) { T(g2, m.nm, w / 2, 28, 34, fg, w - 24); T(g2, m.en, w / 2, 54, 15, fg, w - 30, 600); } else T(g2, m.nm, w / 2, h / 2, 34, fg, w - 24);
  }));
  // 下方 256 像素給餐點插圖和雙面圓招，共用原有的招牌材質。
  JN_MENUS.forEach(([word,title,sub,color],i)=>{
    const bg='#'+color, cream='#fff1d2';
    reg('dish'+i,100*i,1536,100,152,p=>{
      const rect=(x,y,w,h,c)=>{ p.fillStyle=c; p.fillRect(x,y,w,h); };
      const oval=(x,y,w,h,c)=>{ p.fillStyle=c; p.beginPath(); p.ellipse(x,y,w,h,0,0,TAU); p.fill(); };
      rect(0,0,100,152,cream); rect(0,0,100,35,bg);
      p.strokeStyle=bg; p.lineWidth=2; p.strokeRect(4,4,92,144);
      T(p,title,50,18,20,cream,89);
      oval(50,88,39,27,'#e0c597');
      if(i===0||i===4) {
        for(const [x,y,c] of [[23,61,'#ae5d23'],[50,54,i===4?'#8baa60':'#eec491']]) {
          rect(x+3,y-12,4,20,bg); rect(x-2,y-1,32,52,'#fffdf2');
          rect(x,y+4,28,44,c); rect(x-3,y-2,34,4,'#6d4929');
          oval(x+14,y+24,9,9,bg); T(p,'茶',x+14,y+24,12,cream,14);
        }
      } else if(i===6||i===7||i===8) {
        for(let n=0;n<2;n++) {
          const x=18+22*n, y=52+13*n;
          rect(x,y,40,36,'#ad6026'); rect(x+3,y+3,34,29,'#ffe4a6');
          rect(x,y+16,40,5,'#739047'); rect(x,y+22,40,6,'#b4472b');
          if(i===6) rect(x+13,y+9,14,27,'#32352b');
        }
      } else {
        oval(50,83,39,27,bg); oval(50,79,39,26,'#fffdf4');
        oval(50,78,34,21,i===5||i===9?'#b56631':'#f8e8be');
        for(let n=0;n<5;n++) {
          const x=27+n*11, y=76+4*Math.sin(n);
          oval(x,y,6,15,i===1?'#b8662c':'#ca8848'); oval(x,y-3,5,12,i===5?'#793e21':'#ffe1a0');
        }
        for(let n=0;n<8;n++) oval(36+n*4,92+2*Math.sin(2*n),3,2,n%2?'#427942':'#8ca744');
      }
      T(p,sub,50,130,16,bg,82);
    });
    reg('disc'+i,100*i,1688,100,100,p=>{
      p.fillStyle=bg; p.fillRect(0,0,100,100);
      p.strokeStyle=cream; p.lineWidth=3; p.beginPath(); p.arc(50,50,43,0,TAU); p.stroke();
      T(p,word,50,50,40,cream,72);
    });
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
  return { tex: t, uv };
}
function detailTex(seed, base, cols, n, N, aniso, sz = 2) {
  const R = rng(seed), [c, g] = cv(N, N); g.fillStyle = base; g.fillRect(0, 0, N, N);
  for (let i = 0; i < n; i++) { g.fillStyle = cols[(R() * cols.length) | 0]; const w = 1 + R() * sz; g.fillRect(R() * N, R() * N, w, w); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function paveTex(aniso) { // 人行道的地磚（一張＝2 公尺）
  const N = 128, [c, g] = cv(N, N), R = rng(3); g.fillStyle = '#b9b2a6'; g.fillRect(0, 0, N, N);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const v = 170 + R() * 30; g.fillStyle = `rgb(${v},${v - 8},${v - 18})`; g.fillRect(x * 32 + 1, y * 32 + 1, 30, 30); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// ---- 幾何：一格（材質 × 格子）一個 ----
class Geo { // 長得很快的陣列：位置、uv、顏色（0–255）、貼圖格子編號（牆的材質才用）
  constructor(tile) { this.p = new Float32Array(3 * 1024); this.u = new Float32Array(2 * 1024); this.c = new Uint8Array(3 * 1024); this.t = tile ? new Uint8Array(1024) : null; this.i = new Uint32Array(1536); this.v = 0; this.ni = 0; }
  grow(nv, ni) {
    if (this.v + nv > this.p.length / 3) { const m = Math.max(this.p.length / 3 * 2, this.v + nv); const g = (A, k) => { const B = new A.constructor(m * k); B.set(A); return B; }; this.p = g(this.p, 3); this.u = g(this.u, 2); this.c = g(this.c, 3); if (this.t) this.t = g(this.t, 1); }
    if (this.ni + ni > this.i.length) { const B = new Uint32Array(Math.max(this.i.length * 2, this.ni + ni)); B.set(this.i); this.i = B; }
  }
  vert(x, y, z, u, v, r, g, b, cell) { const k = this.v++; this.p[k * 3] = x; this.p[k * 3 + 1] = y; this.p[k * 3 + 2] = z; this.u[k * 2] = u; this.u[k * 2 + 1] = v; this.c[k * 3] = r; this.c[k * 3 + 1] = g; this.c[k * 3 + 2] = b; if (this.t) this.t[k] = cell; return k; }
  tri(a, b, c) { this.i[this.ni++] = a; this.i[this.ni++] = b; this.i[this.ni++] = c; }
  geometry() {
    const g = new THREE.BufferGeometry(), v = this.v;
    g.setAttribute('position', new THREE.BufferAttribute(this.p.slice(0, v * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(this.u.slice(0, v * 2), 2));
    g.setAttribute('color', new THREE.BufferAttribute(this.c.slice(0, v * 3), 3, true)); if (this.t) g.setAttribute('cell', new THREE.BufferAttribute(new Float32Array(this.t.subarray(0, v)), 1));
    g.setIndex(new THREE.BufferAttribute(v > 65535 ? this.i.slice(0, this.ni) : Uint16Array.from(this.i.subarray(0, this.ni)), 1));
    g.computeBoundingSphere(); g.computeBoundingBox(); return g;
  }
}
const col255 = (hex) => { const c = new THREE.Color(hex); return [Math.round(c.r * 255), Math.round(c.g * 255), Math.round(c.b * 255)]; }; // 線性的顏色（跟材質的 color 一樣）
const shade = (c, k) => [Math.min(255, Math.round(c[0] * k)), Math.min(255, Math.round(c[1] * k)), Math.min(255, Math.round(c[2] * k))];

// 先沿原路里程裁掉路口，再偏移到標線。左右邊各自取圓角，內彎不會因
// 路半寬大於轉彎半徑而折回。相鄰兩段用同一個斷面，跨網格也沒有縫。
function roadSlice(P, off, lo, hi) {
  const out = [];
  let s = 0;
  for (let i=1; i<P.length && s<hi; i++) {
    const a=P[i-1], b=P[i], dx=b[0]-a[0], dz=b[1]-a[1], len=Math.hypot(dx,dz);
    if (len < 1e-6) continue;
    if (s+len > lo) {
      const at = d => {
        const t=d/len, offset=Array.isArray(off) ? off[i-1]+(off[i]-off[i-1])*t : off;
        return [a[0]+dx*t, a[1]+dz*t, offset];
      };
      if (!out.length) out.push(at(Math.max(0,lo-s)));
      out.push(at(Math.min(len,hi-s)));
    }
    s += len;
  }
  return out;
}
function roadDir(a,b) {
  const x=b[0]-a[0], z=b[1]-a[1], len=Math.hypot(x,z);
  return [x/(len||1), z/(len||1), len];
}
function roadJoin(P,i) {
  const a=i ? roadDir(P[i-1],P[i]) : roadDir(P[0],P[1]);
  const b=i+1<P.length ? roadDir(P[i],P[i+1]) : a;
  const k=1/Math.max(.5,1+a[0]*b[0]+a[1]*b[1]);
  return [-(a[1]+b[1])*k,(a[0]+b[0])*k];
}
function roundRoad(controls, fill) {
  const points=[controls[0]];
  for (let i=1; i<controls.length-1; i++) {
    const p=controls[i], a=roadDir(controls[i-1],p), b=roadDir(p,controls[i+1]);
    const angle=Math.atan2(a[0]*b[1]-a[1]*b[0],a[0]*b[0]+a[1]*b[1]);
    if (Math.abs(angle)<.025 || Math.abs(angle)>3.1) { points.push(p); continue; }
    const tan=Math.tan(angle/2), radius=angle*(p[2] || 0)<0 ? Math.max(2,Math.abs(p[2])) : 1.8;
    const cut=Math.min(.49*a[2],.49*b[2],radius*Math.abs(tan)), r=cut/tan;
    const x=p[0]-cut*a[0], z=p[1]-cut*a[1], n=Math.ceil(Math.abs(angle)/.095);
    for (let j=0; j<=n; j++) {
      const t=angle*j/n, along=r*Math.sin(t), across=r*(1-Math.cos(t));
      const q=[x+a[0]*along-a[1]*across,z+a[1]*along+a[0]*across];
      if (j && fill) fill(i,points[points.length-1],q);
      points.push(q);
    }
  }
  points.push(controls[controls.length-1]);
  return points;
}
function nhRoadStroke(path, w, dash, gap, phase, emit, fill) {
  if (path.length<2) return;
  const controls = path.map(([x,z,offset],i) => {
    const [nx,nz]=roadJoin(path,i);
    return [x+nx*offset,z+nz*offset,offset];
  });
  const points=w>.6 ? controls : roundRoad(controls,fill); // 停止線是橫向寬條
  const rows=points.map(([x,z],i) => {
    const [nx,nz]=roadJoin(points,i), h=w/2;
    return [[x-nx*h,z-nz*h],[x+nx*h,z+nz*h]];
  });
  let s=phase;
  for (let i=1; i<rows.length; i++) {
    const a=rows[i-1], b=rows[i], len=roadDir(points[i-1],points[i])[2];
    if (len<1e-7) continue;
    if (!dash) emit(a[0],b[0],b[1],a[1]);
    else {
      // 以整條線的距離決定虛線相位。彎中一段虛線可能橫跨好幾個斷面。
      const at=(j,t)=>[a[j][0]+(b[j][0]-a[j][0])*t,a[j][1]+(b[j][1]-a[j][1])*t];
      const period=dash+gap;
      for (let start=Math.floor(s/period)*period; start<s+len; start+=period) {
        const lo=Math.max(0,(start-s)/len), hi=Math.min(1,(start+dash-s)/len);
        if (hi>lo) emit(at(0,lo),at(0,hi),at(1,hi),at(1,lo));
      }
    }
    s+=len;
  }
}

function buildNeihu(V, opt = {}) {
  const T0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const aniso = opt.renderer ? Math.min(8, opt.renderer.capabilities.getMaxAnisotropy()) : 4;
  const N = readData(), AX = N.AX, AZ = N.AZ, [BX0, BZ0, BX1, BZ1] = N.box;
  const drawSlope = nhSlope(N);
  const ND = N.nodes, nx = (i) => ND[i * 2], nz = (i) => ND[i * 2 + 1];
  // 第 92 批：高架橋下來那條（成功路二段456巷）→ 陽光街 → 文德路208巷 → 文德路 變成大馬路（Nick「原本最後面的那條交流道下去後要過一個ETC站出去後的內湖請做大馬路」）：
  //   一邊兩線＋人行道 3.6 公尺；壓到的房子不蓋（N.bigGone）、路面上的樹、招牌、機車不放（N.mrtIn 也看 N.inBig）
  N.big = []; N.bigGone = 0;
  for (const [ri, nm] of NH_BIG) { const r = N.roads[ri]; if (!r || D.names[r.nm]?.[0] !== nm) continue; r.w0 = r.w; r.w = NH_BIG_W; r.sw = NH_BIG_SW; r.cls = Math.min(r.cls, 2); r.big = true; N.big.push(r); }
  { const SG = []; for (const r of N.big) for (let i = 1; i < r.n.length; i++) SG.push([nx(r.n[i - 1]), nz(r.n[i - 1]), nx(r.n[i]), nz(r.n[i])]);
    const d2 = (x, z) => { let m = 1e18; for (const [ax, az, bx, bz] of SG) { const ux = bx - ax, uz = bz - az, L2 = ux * ux + uz * uz || 1, t = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / L2)), ex = ax + ux * t - x, ez = az + uz * t - z, d = ex * ex + ez * ez; if (d < m) m = d; } return m; };
    N.inBig = SG.length ? (x, z, pad = 0) => d2(x, z) < (NH_BIG_W / 2 + pad) ** 2 : () => false;
    // 路名牌、公園學校的牌子（OSM 轉的時候照原本的路寬放在路邊）：現在在車道上 → 往外推到新的人行道上
    const out = (P, o) => { let m = 1e18, bx = 0, bz = 0; for (const [ax, az, cx, cz] of SG) { const ux = cx - ax, uz = cz - az, L2 = ux * ux + uz * uz || 1, t = Math.max(0, Math.min(1, ((P[0] - ax) * ux + (P[1] - az) * uz) / L2)), ex = ax + ux * t, ez = az + uz * t, d = (ex - P[0]) ** 2 + (ez - P[1]) ** 2; if (d < m) { m = d; bx = ex; bz = ez; } } const d = Math.sqrt(m) || 1e-3, k = (NH_BIG_W / 2 + o) / d; return [bx + (P[0] - bx) * k, bz + (P[1] - bz) * k]; };
    let nMv = 0; for (const q of [...N.signs, ...N.nsigns]) if (SG.length && N.inBig(q.p[0], q.p[1], 0.8)) { q.p = out(q.p, 1.3); nMv++; } N.bigMoved = nMv;
    if (SG.length) N.bld.forEach((b) => { if (b.lm || !b.P) return; const P = b.P; let hit = false; for (let i = 0; i < P.length && !hit; i++) { const a = P[i], c = P[(i + 1) % P.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]), m = Math.max(1, Math.ceil(L / 2)); for (let j = 0; j <= m && !hit; j++) hit = N.inBig(a[0] + ((c[0] - a[0]) * j) / m, a[1] + ((c[1] - a[1]) * j) / m, NH_BIG_SW + 0.3); } if (hit) { b.mrt = true; N.bigGone++; } }); }
  const edgeIn = (x, z) => Math.min(x - BX0, BX1 - x, z - BZ0, BZ1 - z); // 到範圍的邊（裡面＞0）
  const inBox = (x, z, m = 0) => x >= BX0 + m && x <= BX1 - m && z >= BZ0 + m && z <= BZ1 - m;
  const boxD = (x, z) => { const ox = x < BX0 ? BX0 - x : x > BX1 ? x - BX1 : 0, oz = z < BZ0 ? BZ0 - z : z > BZ1 ? z - BZ1 : 0; return Math.hypot(ox, oz); }; // 範圍外面幾公尺
  // 路口：一個點有幾條路（3 以上＝路口）、路口多大（最寬那條的半寬＋人行道）
  const deg = new Uint8Array(ND.length / 2); for (const r of N.roads) r.n.forEach((ni, i) => { deg[ni] += i === 0 || i === r.n.length - 1 ? 1 : 2; });
  const jR = new Float32Array(ND.length / 2); for (const r of N.roads) for (const ni of r.n) jR[ni] = Math.max(jR[ni], r.w / 2 + r.sw);
  // 修 10（2026-10-10）：路上的車、走路的人（npc.js 的 V.npcRoads）：大路、一般的路、巷子（cls ≤ 4；4＝residential，內湖大部分的路），在路口（三段以上）切開，中間直直接著的（一樣寬、一樣的單行道）接成一條；
  //   ow 1＝單行道，照點的順序開（OSM 的 −1 先反過來）；so＝人行道中間離路中線多遠（走路的人走人行道）
  function npcRoads() {
    const use = N.roads.filter((r) => r.cls <= 4 && r.n.length >= 2), dg = new Uint8Array(ND.length / 2);
    for (const r of use) r.n.forEach((ni, i) => { dg[ni] += i === 0 || i === r.n.length - 1 ? 1 : 2; });
    let ps = [];
    for (const r of use) {
      const n = r.ow === -1 ? r.n.slice().reverse() : r.n; let a = 0;
      for (let i = 1; i < n.length; i++) if (i === n.length - 1 || dg[n[i]] >= 3) { ps.push({ n: n.slice(a, i + 1), cls: r.cls, w: r.w, sw: r.sw, ow: r.ow ? 1 : 0, big: !!r.big }); a = i; }
    }
    const same = (p, q) => p.cls === q.cls && Math.abs(p.w - q.w) < 0.01 && Math.abs(p.sw - q.sw) < 0.01 && p.ow === q.ow;
    for (let more = true; more;) { // 一個點剛好是兩段的頭尾（沒有別的路）、兩段一樣：接起來（p 的尾巴接 q 的頭）
      more = false; const ends = new Map();
      for (const p of ps) for (const ni of [p.n[0], p.n[p.n.length - 1]]) { let a = ends.get(ni); if (!a) ends.set(ni, (a = [])); a.push(p); }
      for (const [ni, a] of ends) {
        if (a.length !== 2 || dg[ni] !== 2 || a[0] === a[1] || !same(a[0], a[1])) continue;
        let [p, q] = a; if (p.n[p.n.length - 1] !== ni) [p, q] = [q, p];
        if (p.n[p.n.length - 1] !== ni) { if (p.ow) continue; p.n.reverse(); } // 兩段都從這裡出發：雙向的那段反過來
        if (q.n[0] !== ni) { if (q.ow) continue; q.n.reverse(); }
        p.n = p.n.concat(q.n.slice(1)); ps = ps.filter((x) => x !== q); more = true; break;
      }
    }
    return ps.map((p) => ({ kind: p.cls <= 2 ? 'main' : p.cls === 3 ? 'street' : 'alley', w: p.w, pts: p.n.map((i) => [nx(i), nz(i)]), ow: p.ow, so: p.w / 2 + (p.sw > 0.5 ? p.sw / 2 : 0.75), lo: p.big ? (p.w * 3) / 8 : undefined })); // lo：大馬路一邊兩線，車開外線的中間（不壓到分線）
  }
  V.npcRoads = (V.npcRoads || []).concat(npcRoads());
  const colliders = [];
  // ---- 材質 ----
  const FA = facadeAtlas(aniso);
  const boards = [...N.stations.map((s) => ({ t: 'station', nm: s.nm, en: s.en })), { t: 'guide', nm: '內湖', en: 'Neihu' }, { t: 'guide', nm: '往 村子・越野車場', en: '' }, { t: 'guide', nm: '內湖', en: 'Neihu', arrow: 'r' }, { t: 'work' }, ...N.nsigns.map((s) => ({ t: s.t, nm: s.nm }))];
  // 地標的牌子（照參考照片：碧湖公園黑花崗岩金字、內湖國小白石牆、麗山國中紅褐、大港墘公園墨綠石碑、西湖圖書館灰白牆白字、湖光教會石頭額枋、港墘站金色站名）
  const LMS = [['bihu', 'stone', 'Bihu Park'], ['nhps', 'white', ''], ['lishan', 'red', ''], ['dgq', 'green', 'Dagangqian Park'], ['lib', 'grey', ''], ['church', 'frieze', ''], ['mrt', 'gold', 'GANGQIAN']]
    .filter(([k]) => N.lm[k]).map(([k, st, en]) => ({ k, st, en, nm: N.lm[k].nm }));
  const SA = signAtlas(aniso, [...D.names,...trailNames.map(n=>[n,''])], boards, LMS);
  const SH = shopAtlas(aniso); // 第 76 批：每家店的招牌
  const lmUV = (k) => SA.uv['L' + LMS.findIndex((m) => m.k === k)];
  const bIdx = (pred) => boards.findIndex(pred);
  const tAsph = detailTex(11, '#4f5156', ['#45474c', '#5b5d62', '#3e4044', '#66686c'], 5000, 256, aniso, 1.6), tPave = paveTex(aniso), tGround = detailTex(12, '#bdbab2', ['#b0ada5', '#c8c5bd', '#a9a69e'], 3000, 128, aniso, 2.5);
  const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, flatShading: true, ...o });
  // 細長的亮暗波紋共用一張小貼圖，遠處使用 mipmap，湖面不需額外的反射相機。
  const [waterCanvas,waterPen]=cv(256,256), ripple=rng(346);
  waterPen.fillStyle='#497878';
  waterPen.fillRect(0,0,256,256);
  for(let j=0;j<920;j++) {
    const x=ripple()*256, z=ripple()*256, w=1+ripple()*11;
    waterPen.fillStyle=['#51817e','#427373','#3b6a70','#638e89'][j%4];
    for(const dx of [0,-256]) waterPen.fillRect(x+dx,z,w,.6+ripple());
  }
  const waterTex=new THREE.CanvasTexture(waterCanvas);
  waterTex.colorSpace=THREE.SRGBColorSpace;
  waterTex.wrapS=waterTex.wrapT=THREE.RepeatWrapping;
  waterTex.anisotropy=aniso;
  const mats = {
    lake: std({map:waterTex,roughness:.42}),
    wall: std({ map: FA.tex, vertexColors: true, roughness: 0.85 }),
    sign: std({ map: SA.tex, vertexColors: true, emissive: 0xffffff, emissiveMap: SA.tex, emissiveIntensity: 0.25, roughness: 0.6 }),
    shop: std({ map: SH.tex, vertexColors: true, emissive: 0xffffff, emissiveMap: SH.tex, emissiveIntensity: 0.25, roughness: 0.6 }), // 第 76 批：店的招牌（晚上跟 sign 一樣加亮：look.js 看 emissiveMap＝map）
    ground: std({ map: tGround, vertexColors: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 }),
    area: std({ map: tGround, vertexColors: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
    walk: std({ map: tPave, vertexColors: true, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }),
    road: std({ map: tAsph, vertexColors: true, roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }),
    paint: std({ vertexColors: true, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -6 }),
    hill: std({ vertexColors: true, roughness: 1 }),
    tree: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }),
  };
  mats.road.userData.role = 'road'; // 第 35 批：look.js 漂亮／最真實：裂縫、補丁
  // 牆的材質：貼圖格子在著色器裡重複（fract），每個頂點一個「格子編號」→ uniform 陣列裡的 [u0, v0, du, dv]
  mats.wall.onBeforeCompile = (sh) => {
    sh.uniforms.nhCells = { value: FA.cells };
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float cell;\nuniform vec4 nhCells[' + (NH_VARIETY ? 64 : 32) + '];\nvarying vec4 vTile;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvTile = nhCells[int(cell + 0.5)];');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vTile;')
      .replace('#include <map_fragment>', 'vec2 nhUv = vTile.xy + fract(vMapUv) * vTile.zw;\nvec4 sampledDiffuseColor = textureGrad(map, nhUv, dFdx(vMapUv) * vTile.zw, dFdy(vMapUv) * vTile.zw);\ndiffuseColor *= sampledDiffuseColor;');
  };
  mats.wall.customProgramCacheKey = () => 'neihu-wall';

  // ---- 格子（tile）：材質 + 格子 → Geo ----
  const banks = new Map();
  const TB = 250, TG = 500;
  // 全區合計不到一萬一千個三角形的地面、人行道與小牌子，依材質合成四區。
  // 保留房子、道路和標線原本的細格，讓遠處的高面數模型仍可單獨隱藏。
  const sparse = new Set(['ground','area','walk','sign2','sign3']);
  const bank = (mat, x, z, size) => {
    if (sparse.has(mat)) size = 1200;
    const i = Math.floor((x - AX) / size), j = Math.floor((z - AZ) / size), key = mat + ':' + i + ',' + j;
    let b = banks.get(key);
    if (!b) {
      b = { mat, g: new Geo(mat === 'wall'), cx: AX + (i + 0.5) * size, cz: AZ + (j + 0.5) * size, size };
      banks.set(key,b);
    }
    return b.g;
  };
  const WHITE = [255, 255, 255];
  // 直立的面（牆）：從 a 到 b、y0..y1，正面朝 (a→b) 的右手邊（從上面看、z 往下：順時針的多邊形的外面）
  function wallQ(g, ax, az, bx, bz, y0, y1, u0, u1, v0, v1, cell, c0, c1 = c0) {
    // 第 28 批：從外面看 a 在右邊、b 在左邊，貼圖的 u 要從左邊（b）開始，不然招牌的字是反的
    g.grow(4, 6); const k = g.vert(ax, y0, az, u1, v0, c0[0], c0[1], c0[2], cell); g.vert(bx, y0, bz, u0, v0, c0[0], c0[1], c0[2], cell); g.vert(bx, y1, bz, u0, v1, c1[0], c1[1], c1[2], cell); g.vert(ax, y1, az, u1, v1, c1[0], c1[1], c1[2], cell);
    g.tri(k, k + 2, k + 1); g.tri(k, k + 3, k + 2); // 外面看過去逆時針
  }
  function quad3(g, P, uv, cell, c) { g.grow(4, 6); const k = g.v; for (let i = 0; i < 4; i++) g.vert(P[i][0], P[i][1], P[i][2], uv[i][0], uv[i][1], c[0], c[1], c[2], cell); g.tri(k, k + 1, k + 2); g.tri(k, k + 2, k + 3); }
  // 盒子（中心 x z、半長 hx 沿 rot、半寬 hz、y0..y1）：純白的格子＋頂點顏色
  function boxG(g, x, z, hx, hz, rot, y0, y1, c, cell = 20, top = true) {
    const ux = Math.cos(rot), uz = -Math.sin(rot), vx = -uz, vz = ux, P = [[x - ux * hx - vx * hz, z - uz * hx - vz * hz], [x + ux * hx - vx * hz, z + uz * hx - vz * hz], [x + ux * hx + vx * hz, z + uz * hx + vz * hz], [x - ux * hx + vx * hz, z - uz * hx + vz * hz]];
    for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4]; wallQ(g, a[0], a[1], b[0], b[1], y0, y1, 0.3, 0.7, 0.3, 0.7, cell, shade(c, 0.86 + 0.07 * (i % 2)), c); }
    if (top) quad3(g, [[P[0][0], y1, P[0][1]], [P[3][0], y1, P[3][1]], [P[2][0], y1, P[2][1]], [P[1][0], y1, P[1][1]]], [[0.3, 0.3], [0.3, 0.7], [0.7, 0.7], [0.7, 0.3]], cell, shade(c, 1.08));
    return P;
  }
  // 平的多邊形（從上面看朝上）：三角化
  const V2 = (p) => new THREE.Vector2(p[0], p[1]);
  drawSlope({bank, TB, facade, quad3, cylG});
  function flatPoly(g, P, y, uvS, c, cell = 0, down = false) {
    const tri = THREE.ShapeUtils.triangulateShape(P.map(V2), []); if (!tri.length) return;
    g.grow(P.length, tri.length * 3); const k = g.v;
    for (const p of P) g.vert(p[0], y, p[1], p[0] / uvS, -p[1] / uvS, c[0], c[1], c[2], cell);
    // triangulateShape 不管多邊形本來是哪個方向，吐出來的三角形都是同一個方向（正的面積）→ 照固定的方向接（本來看 isClockWise，方向反過來的多邊形（碧湖⋯）整片朝下，看不到）
    for (const [a, b, d] of tri) { if (!down) g.tri(k + a, k + d, k + b); else g.tri(k + a, k + b, k + d); } // 反過來接＝朝上（x-z 平面上「逆時針」的三角形法線朝下）
  }

  // 第 28 批：房子的小東西（遮雨棚、水塔、太陽能、加蓋、斜屋頂、女兒牆）
  const SHOP_CELLS = [12, 13, 14, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59];
  // 第 76 批：房子的牆色每棟不一樣：淺色的樓（米、白、舊灰）乘上 12 種淡淡的顏色；有顏色的（紅磚、粉紅、淺綠）只有深淺不一樣
  const LIGHT_ST = new Set([0, 1, 7]), TINTS = [[255, 255, 255], [252, 242, 224], [230, 234, 238], [248, 230, 226], [228, 238, 228], [228, 232, 244], [248, 240, 214], [238, 228, 216], [252, 234, 222], [234, 230, 242], [222, 222, 218], [240, 240, 234]];
  const UP_ALT = [1, 6, 10, 4, 0]; // 淺色的樓三成五換別種窗戶的排法（白磁磚、米色藍窗帶、灰直條、灰藍）
  const shopPl = []; let shopN = 0, vN = 0; const tintSet = new Set(); // 第 76 批：店的招牌（蓋完房子再畫進 shg）、幾種牆色
  const ROOF_COL = [[235, 233, 228], [150, 172, 150], [160, 170, 182]];
  const AWN = [[46, 125, 70], [196, 58, 48], [40, 92, 170], [226, 178, 40], [230, 230, 226], [120, 72, 40]];
  function quadUp(g, P, uv, cell, c) { // 四邊形，朝上的那面看得到（順序反了就倒過來）
    const ax = P[1][0] - P[0][0], ay = P[1][1] - P[0][1], az = P[1][2] - P[0][2], bx = P[2][0] - P[0][0], by = P[2][1] - P[0][1], bz = P[2][2] - P[0][2];
    if (az * bx - ax * bz >= 0) quad3(g, P, uv, cell, c); else quad3(g, [P[0], P[3], P[2], P[1]], [uv[0], uv[3], uv[2], uv[1]], cell, c); void ay; void by;
  }
  function triBoth(g, A, B, Cc, cell, c) { g.grow(6, 6); const k = g.v; for (const p of [A, B, Cc, A, Cc, B]) g.vert(p[0], p[1], p[2], 0.5 + p[0] / 6, p[1] / 3.6, c[0], c[1], c[2], cell); g.tri(k, k + 1, k + 2); g.tri(k + 3, k + 4, k + 5); }
  function cylG(g, x, z, r, y0, y1, c, sides = 8) { // 圓柱（水塔）
    const P = []; for (let k = 0; k < sides; k++) { const a = (k / sides) * Math.PI * 2; P.push([x + Math.cos(a) * r, z + Math.sin(a) * r]); }
    for (let k = 0; k < sides; k++) { const p = P[k], q = P[(k + 1) % sides]; wallQ(g, p[0], p[1], q[0], q[1], y0, y1, 0.3, 0.7, 0.3, 0.7, 20, shade(c, 0.78 + 0.28 * Math.max(0, Math.cos(((k + 0.5) / sides) * 6.283 - 0.8))), c); }
    flatPoly(g, P, y1, 1, shade(c, 1.06), 20);
  }
  function awning(g, a, c, L, ux, uz, ox, oz, dep, k1, k2) { // 店門口的遮雨棚：牆上 2.95 公尺往外斜下來，條紋的或一個顏色
    const m = Math.min(0.3, L * 0.05), y0 = 2.95, y1 = y0 - 0.38, x0 = a[0] + ux * m, z0 = a[1] + uz * m, x1 = c[0] - ux * m, z1 = c[1] - uz * m, U = (L - 2 * m) / 3;
    const striped = k1 < 0.3, ac = striped ? [255, 255, 255] : AWN[Math.floor(k2 * AWN.length)], cl = striped ? 63 : 20;
    const Pt = [[x0, y0, z0], [x1, y0, z1], [x1 + ox * dep, y1, z1 + oz * dep], [x0 + ox * dep, y1, z0 + oz * dep]];
    quad3(g, Pt, [[0, 0], [U, 0], [U, 0.35], [0, 0.35]], cl, ac);
    quad3(g, [Pt[0], Pt[3], Pt[2], Pt[1]], [[0, 0], [0, 0.35], [U, 0.35], [U, 0]], cl, shade(ac, 0.72));
    wallQ(g, Pt[3][0], Pt[3][2], Pt[2][0], Pt[2][2], y1 - 0.22, y1, 0, U, 0, 0.15, cl, ac, ac);
  }
  function roofBits(g, b, bi, P, n, rc, top, col, sCell, anyE) {
    const rk = hh(bi, 72);
    if (rc && b.gen && !anyE && rk < 0.14 && Math.max(rc[2], rc[3]) <= 12) { // 斜屋頂（紅瓦、灰瓦）
      const [rx, rz, hx, hz, rot] = rc, ux = Math.cos(rot), uz = -Math.sin(rot), vx = -uz, vz = ux, alongU = hx >= hz;
      const A = (alongU ? hx : hz) + 0.3, Bw = (alongU ? hz : hx) + 0.35, ax = alongU ? ux : vx, az = alongU ? uz : vz, bx = alongU ? vx : ux, bz = alongU ? vz : uz;
      const rh = 1.2 + 0.7 * hh(bi, 76), tc = hh(bi, 77) < 0.6 ? 60 : 61, ye = top - 0.12, yr = top + rh;
      const E00 = [rx - ax * A - bx * Bw, ye, rz - az * A - bz * Bw], E10 = [rx + ax * A - bx * Bw, ye, rz + az * A - bz * Bw], E01 = [rx - ax * A + bx * Bw, ye, rz - az * A + bz * Bw], E11 = [rx + ax * A + bx * Bw, ye, rz + az * A + bz * Bw];
      const R0 = [rx - ax * A, yr, rz - az * A], R1 = [rx + ax * A, yr, rz + az * A], U = (2 * A) / 3, Vv = Math.hypot(Bw, rh) / 3;
      quadUp(g, [E00, E10, R1, R0], [[0, 0], [U, 0], [U, Vv], [0, Vv]], tc, [255, 255, 255]);
      quadUp(g, [E11, E01, R0, R1], [[0, 0], [U, 0], [U, Vv], [0, Vv]], tc, [255, 255, 255]);
      triBoth(g, E00, E01, R0, sCell, col); triBoth(g, E10, E11, R1, sCell, col);
      return;
    }
    if (hh(bi, 73) < 0.55) { const ph = 0.6 + 0.5 * hh(bi, 74); // 女兒牆
      for (let i = 0; i < n; i++) { const a = P[i], c = P[(i + 1) % n], L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L < 0.05) continue;
        wallQ(g, a[0], a[1], c[0], c[1], top, top + ph, 0, L / 6, 0.5, 0.5 + ph / 3.6, sCell, col, col); wallQ(g, c[0], c[1], a[0], a[1], top, top + ph, 0, L / 6, 0.5, 0.5 + ph / 3.6, sCell, shade(col, 0.8), shade(col, 0.8)); } }
    if (!rc) return;
    const [rx, rz, hx, hz, rot] = rc, ux = Math.cos(rot), uz = -Math.sin(rot), vx = -uz, vz = ux;
    if (rk >= 0.14 && rk < 0.26 && hx > 3 && hz > 3) { // 頂樓加蓋（藍色、白色鐵皮）
      nShed++; const sx = hx * (0.5 + hh(bi, 5) * 0.3), sz = hz * (0.5 + hh(bi, 6) * 0.3), ox = (hh(bi, 7) - 0.5) * (hx - sx), oz = (0.5 + 0.5 * hh(bi, 8)) * (hz - sz), x = rx + ux * ox + vx * oz, z = rz + uz * ox + vz * oz;
      const Q = boxG(g, x, z, sx, sz, rot, top, top + 2.5, [255, 255, 255], hh(bi, 84) < 0.55 ? 11 : 62, false);
      quad3(g, [[Q[0][0], top + 2.5, Q[0][1]], [Q[3][0], top + 2.8, Q[3][1]], [Q[2][0], top + 2.8, Q[2][1]], [Q[1][0], top + 2.5, Q[1][1]]], [[0, 0], [0, sz / 3], [sx / 3, sz / 3], [sx / 3, 0]], 19, [255, 255, 255]);
      return;
    }
    if (hh(bi, 9) < 0.55 && hx > 1.6 && hz > 1.6) { // 水塔：不鏽鋼、藍色塑膠、舊的水泥
      const k = hh(bi, 78), x = rx + ux * hx * (0.55 - hh(bi, 85) * 0.3) + vx * hz * 0.55, z = rz + uz * hx * (0.55 - hh(bi, 85) * 0.3) + vz * hz * 0.55;
      if (k < 0.45) { boxG(g, x, z, 0.5, 0.5, rot, top, top + 0.35, [90, 92, 96]); cylG(g, x, z, 0.55, top + 0.35, top + 1.55, [206, 210, 214]); }
      else if (k < 0.75) cylG(g, x, z, 0.6, top, top + 1.25, [52, 104, 186]);
      else boxG(g, x, z, 0.7, 0.7, rot, top, top + 1.5, [222, 226, 230]);
    }
    if (hh(bi, 79) < 0.16 && hx > 1.6 && hz > 2.2) { // 太陽能熱水器：斜的黑藍色板子＋白色的桶子
      const x = rx - ux * hx * 0.35 + vx * hz * 0.1, z = rz - uz * hx * 0.35 + vz * hz * 0.1, w = 0.9, d = 0.55;
      const p0 = [x - ux * w - vx * d, top + 0.25, z - uz * w - vz * d], p1 = [x + ux * w - vx * d, top + 0.25, z + uz * w - vz * d], p2 = [x + ux * w + vx * d, top + 1.05, z + uz * w + vz * d], p3 = [x - ux * w + vx * d, top + 1.05, z - uz * w + vz * d];
      quadUp(g, [p0, p1, p2, p3], [[0.3, 0.3], [0.7, 0.3], [0.7, 0.7], [0.3, 0.7]], 20, [36, 50, 88]);
      boxG(g, x + vx * (d + 0.2), z + vz * (d + 0.2), w, 0.22, rot, top + 0.9, top + 1.35, [236, 236, 232]);
    }
  }
  // ==== 房子 ====
  const STY_COL = [[236, 226, 208], [240, 240, 236], [230, 214, 206], [240, 222, 216], [222, 226, 230], [220, 226, 234], [242, 240, 232], [214, 212, 206], [226, 236, 222], [240, 220, 210], [226, 228, 230]];
  const resSt = new Set([0, 1, 2, 3, 7, 8]);
  let nb = 0, nArc = 0, nShed = 0, vSigns = [];
  // 港墘到湖光教會以車站軸線定位。沿用每棟的輪廓、騎樓和分區網格，校舍另依校界辨認。
  const district = { jiangnan: 0, signed: 0, street: 0, nhps: 0, lishan: 0, passage: 0, lishanFront: 0 };
  const KO = typeof mrtKeepOut === 'function' && typeof NH_MRT_V2 !== 'undefined' && NH_MRT_V2 ? mrtKeepOut(N) : [];
  N.gangqian = KO.find(r=>r.nm==='港墘'); // 沿車站軸線安排路邊停車與行道樹
  const station = N.gangqian;
  const along = ([x,z]) => (x-station.x)*station.ux + (z-station.z)*station.uz;
  const across = ([x,z]) => (z-station.z)*station.ux - (x-station.x)*station.uz;
  const churchEnd = station && N.lm?.church ? Math.max(...N.lm.church.p.map(along)) : 0;
  const wing = N.lm?.nhps?.passage ? {p:N.lm.nhps.passage[0],ang:-.351} : null;
  function gateCoords([x,z]) {
    const a = wing.ang, dx = x-wing.p[0], dz = z-wing.p[1];
    return [dx*Math.cos(a)+dz*Math.sin(a), dz*Math.cos(a)-dx*Math.sin(a)];
  }
  // u 沿著立面，v 往外。每條邊都跟著實際方向，包括轉角和斜街。
  function facade(g, a, b) {
    const L = Math.hypot(b[0]-a[0], b[1]-a[1]), ux = (b[0]-a[0])/L, uz = (b[1]-a[1])/L;
    const pt = (u,v) => [a[0]+ux*u+uz*v, a[1]+uz*u-ux*v];
    const box = (u,v,w,d,lo,hi,col) => boxG(g,...pt(u,v),w/2,d/2,rotOf(ux,uz),lo,hi,col);
    const face = (u,v,w,lo,hi,col) => wallQ(g,...pt(u-w/2,v),...pt(u+w/2,v),lo,hi,0,1,0,1,20,col);
    return { L, pt, box, face, ux, uz };
  }
  // 先替換臨街的舊輪廓，讓小地圖、路邊物件和碰撞都讀到同一排新房子。
  const jnPlates = [], jnSides = [], jnMenus = [], jnDiscs = [];
  const jiangnanShops = [];
  function placeRows() {
    const rows = JN_ROWS.map(([a,b,depth,f,style,shops])=>{
      const {pt,L,ux,uz}=facade(null,a,b);
      const P=[a,b,pt(L,-depth),pt(0,-depth)], rect=[...pt(L/2,-depth/2),L/2,depth/2,rotOf(ux,uz)];
      const forecourt=shops.length ? 3.4 : 10;
      const zone=[pt(0,forecourt),pt(L,forecourt),P[2],P[3]];
      return {P,rect,col:[rect],e:[0,0,0,0],f,st:0,h:4+(f-1)*3.2,jn:{style,shops,zone}};
    });
    const near=([x,z])=>x>475&&x<710&&z>1290&&z<1500;
    const inside=p=>near(p) && rows.some(r=>inPoly(r.jn.zone,p[0],p[1]));
    // 保留原建物索引。沿著長邊也取樣，避免跨過空地的舊店面留在花台前面。
    for(const b of N.bld) {
      if(b.mrt||b.lm||!b.P.some(near)) continue;
      if(b.P.some(([x,z],i)=>{
        const [X,Z]=b.P[(i+1)%b.P.length];
        for(let j=0;j<6;j++) if(inside([x+(X-x)*j/6,z+(Z-z)*j/6])) return true;
        return false;
      }) || rows.some(r=>inPoly(b.P,r.rect[0],r.rect[1]))) b.mrt=true;
    }
    N.trees=N.trees.filter(p=>!inside(p));
    N.bld.push(...rows);
    // 舊的 L 形房子臨街一側已換成店面，後段仍沿著斜巷。
    const a=[538,1502], b=[514,1484], {pt,L,ux,uz}=facade(null,a,b);
    const rect=[...pt(L/2,-3),L/2,3,rotOf(ux,uz)];
    N.bld.push({P:[a,b,pt(L,-6),pt(0,-6)],rect,col:[rect],f:4,h:0,st:8,e:[0,0,0,0]});
  }
  function lishanStreet() {
    const l=N.lm?.lishan;
    if (!l?.sign) return;
    const {p:[x,z],ang}=l.sign, ux=Math.cos(ang), uz=Math.sin(ang);
    const pt=(u,v)=>[x+ux*u-uz*v,z+uz*u+ux*v];
    // 對面是開放停車場，東口是工地。舊的自動生成房屋不能壓住空地和停車格。
    for (const b of N.bld) {
      const [a,c]=b.P.reduce(([a,c],[X,Z])=>[a+(X-x)/b.P.length,c+(Z-z)/b.P.length],[0,0]);
      const u=ux*a+uz*c, v=ux*c-uz*a;
      if ((u>=-110 && u< -17 && v>12 && v<34) ||
          (b.gen && ((u>=-17 && u<69 && v>9 && v<52) ||
          (u>58 && u<111 && v<3 && v> -29) ||
          (u> -12 && u<62 && v>=52 && v<80)))) b.mrt=true;
    }
    const row=(a,b,v,w,d,f,style,shops)=>{
      const start=pt(a,v), end=pt(b,w), side=facade(null,start,end);
      const rect=[...side.pt(side.L/2,-d/2),side.L/2,d/2,rotOf(side.ux,side.uz)];
      const P=[start,end,side.pt(side.L,-d),side.pt(0,-d)];
      N.bld.push({P,rect,col:[rect],e:[0,0,0,0],f,h:4+(f-1)*3.2,st:0,ls:{style,shops}});
    };
    for (const [a,b,f,style,shops] of LS_ROWS) row(a,b,13.9-a*.071,13.9-b*.071,12,f,style,shops);
    row(109,92,-3.4,-3.9,17,5,'orange',[[6,'plain'],[4,'door'],[7,'plain']]);
    row(92,62,-22,-23,10,5,'grey',[[12,'plain'],[6,'door'],[12,'plain']]);
    // 停車場後排高樓維持主立面的深色直條。
    row(21,54,60,60,15,14,'silver',[]);
  }
  function buildRow(g,b) {
    const {style,shops}=b.jn||b.ls, {pt,L,ux,uz,box,face}=facade(g,b.P[0],b.P[1]);
    const depth=b.rect[3]*2, tall=!shops.length, top=b.h;
    const tile={orange:[187,85,33],sand:[196,159,118],white:[216,211,197],red:[221,212,193],
      grey:[151,157,153],stone:[194,166,137],silver:[203,209,209]}[style];
    const band=style==='red'?[147,84,73]:style==='silver'?[89,103,114]:[124,118,107];
    const ivory=[232,226,206], steel=[165,170,165], ink=[16,19,22], wood=[143,90,56], glass=[22,37,43];
    const panel=(u,v,w,y,h,x1,x2,col=WHITE)=>wallQ(g,...pt(u-w/2,v),...pt(u+w/2,v),y,y+h,x1/248,x2/248,165/248,240/248,63,col);
    const detail=(f,u,v,w,lo,hi,x1,x2,tint=WHITE)=>
      wallQ(g,...f(u-w/2,v),...f(u+w/2,v),lo,hi,x1/248,x2/248,94/248,156/248,63,tint);
    const glaze=(u,v,w,y,h,n)=>{
      face(u,v,w,y,y+h,glass);
      for(let i=0;i<n;i++) {
        const x=u-w/2+(i+.5)*w/n;
        face(x,v+.015,w/n-.06,y+.06,y+h-.06,i%3===1?[21,33,36]:[37,50,56]);
        face(x,v+.025,w/n-.07,y+h*.74,y+h-.08,[67,87,99]);
        face(x-w/n/2,v+.03,.042,y,y+h,steel);
      }
    };
    const cylinder=(u,v,r,y,h,c,n=8)=>cylG(g,...pt(u,v),r,y,y+h,c,n);
    const point=(u,v,y)=>{ const [x,z]=pt(u,v); return [x,y,z]; };
    // 薄片畫出鐵花窗、線槽、雨棚分隔框，不替每根鐵條增加一個物件。
    function bar(x1,y1,x2,y2,v,r,c) {
      const a=Math.atan2(y2-y1,x2-x1), dx=r*Math.sin(a), dy=-r*Math.cos(a);
      const p=[point(x1-dx,v,y1-dy),point(x2-dx,v,y2-dy),point(x2+dx,v,y2+dy),point(x1+dx,v,y1+dy)];
      quad3(g,p,[[0,0],[1,0],[1,1],[0,1]],20,c);
    }
    function grille(u,v,w,y,c) {
      for(const h of [0,.21,.3,1.61,1.84]) face(u,v,w,y+h,y+h+.034,c);
      for(let j=-6;j<=6;j++) face(u+j*w/12,v,.032,y,y+1.87,c);
      for(const s of [-1,1]) for(let j=0;j<=6;j++) {
        const x=u+s*w*.25;
        bar(x,y+1.61,x+w*.22*Math.cos(j*Math.PI/6),y+1.61+.24*Math.sin(j*Math.PI/6),v+.008,.014,c);
      }
    }
    function leaves(x,v,y,r) {
      for(let j=0;j<7;j++) {
        const a=j*2.4, w=r*.32, h=r*(.65+.32*Math.sin(4*j+x));
        const base=point(x,v,y), tip=point(x+r*Math.sin(a),v+r*Math.cos(a),y+h);
        const mid=(s)=>point(x+.58*r*Math.sin(a)+s*w*Math.cos(a),v+.58*r*Math.cos(a)-s*w*Math.sin(a),y+h*.86);
        const c=[[22,76,32],[51,108,36],[14,60,28]][j%3];
        triBoth(g,base,mid(1),tip,20,c);
        triBoth(g,base,tip,mid(-1),20,shade(c,.74));
      }
    }
    function pot(x,v,y,r) {
      cylinder(x,v,r,y,r*1.45,[118,57,36]);
      cylinder(x,v,r*1.1,y+r*1.24,r*.24,[166,89,51]);
      leaves(x,v,y+r*1.46,r*1.82);
    }
    const planter=(u,v,w,y)=>{
      box(u,v,w,.48,y,y+.29,[142,111,88]);
      box(u,v,w+.05,.54,y+.28,y+.34,[197,175,147]);
      const n=Math.max(1,Math.floor(w/.56));
      for(let k=0;k<n;k++) leaves(u+w*((k+.5)/n-.5),v,y+.34,.37+.07*Math.sin(k*7+u));
    };
    box(L/2,-depth/2,L,depth,0,top,tile);
    const apron=tall?7:2.8;
    box(L/2,apron/2,L,apron,.008,.106,[170,161,148]);
    for(let i=1;i<apron/.62;i++) box(L/2,i*.62,L,.022,.106,.109,[117,110,99]);
    for(let i=1;i<L/.7;i++) box(i*.7,apron/2,.018,apron,.106,.109,[125,118,105]);
    // 牆根和雨棚下的鋪面暗一些，排水溝蓋沿著路緣排。
    for(let i=0;i<5;i++) {
      const d=apron/5;
      box(L/2,(i+.5)*d,L,d,.106,.107,shade([170,161,148],.55+.1*i));
    }
    if(!tall) for(let u=1.6;u<L-1;u+=5) {
      box(u,apron-.29,.84,.28,.109,.116,[76,77,77]);
      for(let j=-5;j<=5;j++) box(u+.07*j,apron-.29,.034,.22,.116,.12,ink);
    }
    if(!tall) box(L/2,apron-.045,L,.09,.109,.114,[187,47,39]);
    // 巷口山牆的樓板帶繞過轉角，背面與側窗各自對齊樓層。
    for(let i=1;i<=3;i++) {
      const a=b.P[i], c=b.P[(i+1)%4], side=facade(g,a,c);
      if(i===2 || tall) wallQ(g,...side.pt(0,.025),...side.pt(side.L,.025),0,top,0,Math.round(side.L/6),0,b.f/2,27,ivory);
      else for(let y=4;y<top;y+=3.2) {
        for(let k=0;k<6;k++) detail(side.pt,depth*(k+.5)/6,.02,depth/6,y+.52,y+3.2,213,245,tile);
        side.face(depth/2,.04,depth,y,y+.52,band);
        side.face(depth*.66,.05,1.16,y+1.45,y+2.24,glass);
        side.face(depth*.66,.06,.06,y+1.45,y+2.24,ivory);
      }
    }
    const upperStart=g.ni;
    box(L/2,0,L+.13,.34,top,top+.34,band);
    const count=Math.max(1,Math.round(L/(tall?3.6:5.1))), span=L/count;
    for(let j=0;j<count;j++) {
      const u=(j+.5)*span;
      if(!tall && b.f>1 && j%3===0) {
        cylinder(u,-depth*.55,.81,top+2.6,1.56,steel,12);
        for(const h of [2.7,3.3,3.94,4.16]) cylinder(u,-depth*.55,.836,top+h,.05,ivory,12);
        cylinder(u,-depth*.55,.32,top+4.18,.15,steel);
        cylinder(u-span*.5+.05,1.11,.044,4.03,top-4,steel,6);
      }
      if(b.f>1 && j%3===0) {
        box(u,-depth*.55,span*.9,depth*.46,top,top+2.45,tile);
        box(u,-depth*.55,span*.96,depth*.5,top+2.45,top+2.6,band);
      }
      if(!tall && b.f>1 && j%3===1) {
        for(const s of [-1,1]) box(u+s*span*.45,.12,.06,.08,top,top+1.94,steel);
        box(u,-.98,span,2.85,top+1.94,top+2.03,[73,147,123]);
      }
      for(let f=1;f<b.f;f++) {
        const y=4+(f-1)*3.2, k=(f*3+j*5)%7;
        const stair=!tall&&j%3===1, bay=tall?j%3!==1:!stair;
        const d=tall?(bay?.74:.12):(stair?.12:k===3?.46:1.02);
        const w=span-(stair?1.58:tall?.83:.46);
        box(u,d/2,span-.02,d,y,y+.42,band);
        box(u,d/2,span-.04,d+.02,y+.42,y+.94,tile);
        face(u,d+.03,span-.05,y+.4,y+.47,shade(band,.66));
        if(!tall) {
          detail(pt,u,d+.023,span-.05,y+.48,y+.94,213,245,tile);
          face(u,.04,span-.05,y+.94,y+3.18,shade(tile,.56));
          if(!stair && k%3===0) for(let i=-5;i<=5;i++) face(u+i*span/12,d+.04,.12,y+.59,y+.9,ivory);
        }
        if(tall || stair) {
          box(u,d/2,span-.03,d,y+.94,y+3.19,tile);
          if(tall&&bay&&style==='stone'&&j>count/2) panel(u,d+.03,w,y+1.08,1.78,6,104);
          else glaze(u,d+.03,w,y+1.06,tall?1.86:1.2,stair?2:3);
          face(u,d+.082,w+.18,y+.95,y+1.06,ivory);
          if(tall) {
            if(!bay && style==='stone') grille(u,d+.12,w,y+1.12,steel);
            continue;
          }
          grille(u,d+.11,w,y+1.05,steel);
        } else {
          const closed=k===2||k===6;
          const v=closed?d:.15;
          if(closed) box(u,d/2,span-.08,d,y+.94,y+3.19,steel);
          if(k%3===0) glaze(u,v+.03,w,y+.96,2,4);
          else panel(u,v+.04,w,y+.96,2.09,6,104,k===4?[245,213,163]:WHITE);
          if(!closed) {
            for(const s of [-1,1]) box(u+s*(span/2-.12),d/2,.19,d,y+.93,y+3.19,tile);
            face(u,d+.03,w,y+.97,y+1.05,ivory);
            for(let n=-5;n<=5;n++) face(u+n*w/11,d+.035,.048,y+.54,y+1.04,steel);
          }
          if(k===1||k===2||k===4) {
            grille(u,d+.1,w,y+1.06,k===1?ivory:steel);
            box(u,d+.18,w+.08,.34,y+1.03,y+1.09,steel);
            box(u,d+.18,w+.08,.34,y+2.93,y+2.99,steel);
          }
          if(k===3||k===5) planter(u,d+.18,w*.68,y+.98);
          if(k===1||k===6) {
            box(u,d+.18,w+.18,.84,y+2.98,y+3.08,[36,113,86]);
            for(let n=-2;n<=2;n++) box(u+n*w/4,d+.18,.045,.86,y+2.95,y+3.09,steel);
            face(u,d+.61,w+.2,y+2.91,y+3.03,[50,92,81]);
          }
        }
        if(k%2===0) {
          const x=u+span/2-.64;
          box(x,d+.22,.88,.48,y+1.1,y+1.75,ivory);
          panel(x-.1,d+.48,.61,y+1.12,.61,111,165);
          for(const s of [-1,1]) box(x+s*.32,d+.21,.055,.6,y+1.04,y+1.1,steel);
          for(const dy of [1.28,1.37,1.46]) face(x+.308,d+.48,.15,y+dy,y+dy+.024,ink);
        }
      }
    }
    // 試玩頁把這些舊陽台的三角面留到同一格最後畫，超高時只切換繪製範圍。
    if(opt.streetDetail && b.jn && !tall && b.f>1) {
      (g.upperRows??=[]).push(g.i.slice(upperStart,g.ni));
      g.ni=upperStart;
    }
    if(style==='red'||style==='white') {
      const pole=L*.78;
      box(pole,2.45,.18,.18,.08,9.1,[110,106,98]);
      box(pole,2.45,.2,1.25,8.41,8.52,ink);
      for(let i=0;i<5;i++) box(pole,2.45,.19,.19,.18+.27*i,.31+.27*i,i%2?ink:[184,132,30]);
      for(const y of [4.51,4.7,7.5,8.6]) box(L/2,2.48,L,.025,y,y+.032,ink);
    }
    if(tall) {
      glaze(L/2,.05,L-.3,.17,3.65,Math.round(L/1.5));
      box(L/2,1.65,8,3.35,3.48,3.78,steel);
      for(const s of [-1,1]) {
        box(L/2+s*3.6,.6,.55,1.27,.1,3.51,band);
        planter(L/2+s*L*.33,2,L*.28,.12);
        for(const r of [.21,.38]) N.trees.push([...pt(L/2+L*s*r,4.4),.83]);
      }
      if(style==='stone') {
        planter(L/2,6,6,.12);
        for(let i=-5;i<=5;i++) box(L/2+i*.49,6,.23,.26,.74,.85,[215,79,72]);
      } else for(let i=0;i<23;i++) face(4,.15,6,.2+i*.15,.33+i*.15,steel);
      if(opt.streetDetail && b.jn && style==='stone') {
        (g.upperRows??=[]).push(g.i.slice(upperStart,g.ni));
        g.ni=upperStart;
      }
      return;
    }
    // 店面各有櫃檯、餐車或玻璃門。兩側的橫招和雙面側招共用原來的招牌材質。
    const scale=L/shops.reduce((sum,s)=>sum+s[0],0);
    let edge=0;
    for(const [weight,kind,name,bg,,blade] of shops) {
      const w=scale*weight, u=edge+w/2;
      edge+=w;
      if (b.ls) district.lishanFront++;
      else district.jiangnan++;
      const trim=bg?col255('#'+bg):wood;
      face(u,.02,w,.1,4,ink);
      box(u-w/2+.08,.26,.16,.54,.1,4,tile);
      if(kind==='door') {
        glaze(u,.08,w-.24,.17,2.68,2);
        for(let i=0;i<6;i++) {
          face(u-w*.23,.16,w*.32,.59+i*.18,.74+i*.18,steel);
          face(u-w*.23,.17,w*.21,.68+i*.18,.71+i*.18,ink);
        }
        for(const side of [-1,1]) box(u+side*.085,.22,.034,.09,.92,1.51,ivory);
        pot(u+.31*w,.51,.13,.163);
        for(let i=0;i<5;i++) box(u,1.23-i*.25,w+.08,.28,2.77+i*.12,2.92+i*.12,[151,56,35]);
        for(let i=-5;i<=5;i++) cylinder(u+i*w/11,1.37,.064,2.77,.143,[175,75,44]);
        continue;
      }
      if(name) {
        if (b.jn) {
          district.signed++;
          const [x,z]=pt(u,0);
          jiangnanShops.push({name,x,z,nx:uz,nz:-ux,width:w});
        }
        const signStart=g.ni;
        box(u,.69,w-.04,1.36,2.88,3.93,trim);
        const [x,z]=pt(u,1.39);
        box(u,1.398,w-.015,.06,2.87,2.916,ink);
        box(u,1.398,w-.015,.06,3.907,3.971,steel);
        if(kind==='tea'||kind==='mart') for(let i=-1;i<=1;i++) {
          box(u+i*w*.3,1.46,.036,.51,3.97,4.01,ink);
          box(u+i*w*.3,1.72,.24,.12,3.875,3.974,ink);
          box(u+i*w*.3,1.72,.204,.098,3.856,3.875,ivory);
        }
        // 近看時換成實際的燈箱厚度和出牆深度，遠看仍用原本的低面數店頭。
        if(opt.streetDetail && b.jn) {
          (g.upperRows??=[]).push(g.i.slice(signStart,g.ni));
          g.ni=signStart;
        }
        if (b.ls) jnMenus.push([x,3.41,z,-ux,-uz,w-.12,.99,SA.uv[name],false]);
        else jnPlates.push([x,3.41,z,ux,uz,w-.12,.99,SH.uv[name],uz,-ux]);
        if(blade) {
          const [X,Z]=pt(u+w*.39,1.81);
          for(const y of [4.26,6.12]) box(u+w*.39,1.2,.07,1.8,y,y+.09,ink);
          jnSides.push([X,5.18,Z,uz,-ux,.95,2.73,SH.uv['側'+name]]);
        }
        if(u<w||edge>L-.1) {
          const s=u<w?-1:1, end=L*(1+s)/2;
          box(end+s*.09,-1.14,.23,5,2.88,3.93,trim);
          const [X,Z]=pt(end+s*.23,-1.14);
          if (b.ls) jnMenus.push([X,3.41,Z,-uz,ux,4.95,.99,SA.uv[name]]);
          else jnSides.push([X,3.41,Z,-uz,ux,4.95,.99,SH.uv[name],s*ux,s*uz]);
        }
      }
      // 店門旁的木框菜單、懸臂和圓形燈箱，菜單留在騎樓內側。
      const menu=menuFor(name);
      if(menu>=0) {
        const pos=u+w*.34, width=Math.min(.62,w*.22);
        const offset=kind==='cart'?1.94:1.35;
        box(pos,offset,width+.065,.09,.31,1.36,wood);
        for(const side of [-1,1]) box(pos+side*width*.42,offset,.052,.07,.11,.36,wood);
        const [mx,mz]=pt(pos,offset+.055);
        jnMenus.push([mx,.835,mz,-ux,-uz,width,.98,SA.uv['dish'+menu],false]);
        if((kind==='tea'&&!blade)||kind==='wood'||blade==='紅茶') {
          const t=u-w*.35;
          box(t,1.84,.07,1.25,3.73,3.8,ink);
          box(t,2.25,.055,.065,3.28,3.74,ink);
          const [sx,sz]=pt(t,2.25);
          jnDiscs.push([sx,3.21,sz,uz,-ux,SA.uv['disc'+menu]]);
        }
      }
      if(kind==='tea'||kind==='cart'||kind==='meal') {
        // 店前檐下的格柵、捲門導軌和店員工作檯燈。
        for(const s of [-1,1]) {
          const post=u+s*(w*.5-.135);
          box(post,.4,.096,.14,.12,2.89,steel);
          face(post,.478,.042,.15,2.85,ink);
        }
        for(let j=0;j<3;j++) {
          const x=u+w*(j-1)*.28;
          cylinder(x,1.17,.078,2.72,.14,ink);
          cylinder(x,1.17,.063,2.704,.023,[255,233,161]);
        }
      }
      if(kind==='shutter') {
        for(let j=0;j<26;j++) face(u,.19,w-.2,.12+j*.106,.217+j*.106,[83,82,78]);
      } else if(['tea','mart','meal','cart','wood'].includes(kind)) {
        const cart=kind==='cart', mart=kind==='mart', tea=kind==='tea';
        const cw=w*(mart?.22:cart?.58:.63), x=u-.11*w, v=cart?1.35:.68;
        const counter=cart?(blade==='鍋貼'?trim:steel):tea?wood:trim;
        if(mart) panel(u,.06,w-.35,.33,2.27,172,243);
        else if(tea) detail(pt,u,.06,w-.35,.33,2.4,126,207);
        else detail(pt,u,.06,w-.35,.33,2.4,4,120,cart?WHITE:[228,194,176]);
        box(u,.63,w-.2,1.31,2.8,2.88,ink);
        box(u,.85,w*.62,.09,2.77,2.81,[255,242,190]);
        if(tea||kind==='wood') {
          for(const s of [-1,1]) for(let j=0;j<3;j++) box(u+s*(w*.5-.16-.09*j),.24,.055,.25,.12,2.8,wood);
        }
        box(x,v,cw,.65,.12,1.04,counter);
        box(x,v,cw+.09,.76,1.04,1.13,cart?ivory:steel);
        if(tea||kind==='wood') for(let i=-6;i<=6;i++) face(x+cw*i/14,v+.343,.043,.13,1.04,shade(wood,.57));
        if(cart||mart) {
          for(const s of [-1,1]) box(x+s*(cw/2-.05),v+.22,.045,.06,1.1,1.83,steel);
          box(x,v,cw,.69,1.8,1.9,steel);
          for(let i=-1;i<=1;i++) {
            box(x+i*cw*.29,v,cw*.25,.44,1.13,1.2,steel);
            for(let j=-1;j<=1;j++) box(x+i*cw*.29+j*.13,v,.112,.28,1.2,1.31,blade==='鍋貼'?ivory:[182,112+22*i,42]);
          }
        } else {
          if(tea) {
            for(let i=0;i<4;i++) {
              cylinder(x+i*.16,v,.058,1.13,.194,i%2?ivory:trim);
              cylinder(x+i*.16,v,.064,1.324,.018,ivory);
              cylinder(x+i*.16,v,.008,1.342,.063,ink,5);
            }
            box(x-cw*.31,v,.37,.32,1.13,1.54,ink);
            face(x-cw*.31,v+.17,.32,1.28,1.5,glass);
          } else for(let i=-1;i<=1;i++) {
            box(x+i*cw*.28,v,.43,.3,1.13,1.22,ivory);
            box(x+i*cw*.28,v,.35,.24,1.22,1.28,i===0?[76,123,42]:[180,102,37]);
          }
          if(!tea) for(let i=0;i<2;i++) {
            box(x-.4+i*.56,1.49,.28,.28,.13,.49,ink);
            box(x-.4+i*.56,1.49,.38,.38,.49,.55,wood);
          }
        }
        if(tea||cart) {
          const shadeColor=cart?[134,54,38]:[197,163,103];
          for(let k=0;k<3;k++) {
            const pos=x+cw*(k-1)*.3;
            cylinder(pos,.71,.012,2.45,.33,ink,6);
            cylinder(pos,.71,.093,2.34,.11,shadeColor);
            cylinder(pos,.71,.069,2.305,.04,[255,230,164]);
          }
        }
        face(u+w*.31,.14,w*.22,1.45,2.48,ivory);
        for(let i=0;i<7;i++) face(u+w*.31,.17,w*.18,1.54+i*.13,1.58+i*.13,trim);
        if(tea && w>3.85) {
          pot(u+w*.38,.65,.12,.226);
          for(const y of [2.18,2.29]) face(u+w*.31,.18,w*.19,y,y+.03,wood);
        }
        if(kind==='wood') {
          for(let j=-5;j<=5;j++) face(u+j*w*.08,.09,.06,.32,2.68,wood);
          box(u,.97,w-.12,1.95,2.66,2.79,[197,164,103]);
        }
        if(cart && style!=='orange') box(u,1.16,w-.08,2.32,2.73,2.83,[48,111,77]);
      } else {
        glaze(u,.05,w-.31,.18,2.79,4);
        if(kind==='class'||kind==='gym') {
          box(u,.22,w-.2,.23,.73,1.03,trim);
          for(const s of [-1,1]) box(u+s*(w*.5-.21),.33,.35,.67,.08,2.91,trim);
          for(let j=-2;j<=2;j++) {
            const a=u+j*w*.136;
            if(kind==='gym') {
              box(a,.23,.63,.45,.15,.51,j%2?[221,131,53]:[55,110,178]);
              cylinder(a,.27,.16,.51,.09,ivory);
            } else {
              face(a,.21,.63,1.27,2.09,ivory);
              for(let k=0;k<4;k++) face(a,.22,.55,1.4+.16*k,1.46+.16*k,trim);
            }
          }
        }
        if(kind==='steps') {
          for(let i=0;i<3;i++) box(u,1.07-i*.2,w-.56,2.1-i*.4,.11+i*.14,.25+i*.14,band);
          planter(u+w*.34,.64,.87,.54);
        }
        if(kind==='salon'||kind==='print'||kind==='clinic') {
          face(u,.19,w-.25,.98,1.27,kind==='clinic'?ivory:trim);
          box(u-w*.23,.35,w*.34,.56,.16,.79,ivory);
          box(u-w*.23,.35,w*.32,.54,.79,1.18,kind==='print'?steel:glass);
        }
        if(kind==='clinic') {
          face(u,.21,.2,1.56,2.24,ivory);
          face(u,.21,.68,1.8,2,ivory);
        }
        if(!name) box(u,.84,w-.06,1.7,2.76,2.96,style==='red'?wood:steel);
      }
    }
  }
  // 江南街路口的側面也會看到。只挑臨街且朝外的一面，避免把店畫在隔壁的牆裡。
  function onJiangnan(a,c,L) {
    const x=(a[0]+c[0])/2, z=(a[1]+c[1])/2;
    const k=NS.fronting(x,z,9);
    if (k?.key!=='jn') return false;
    const d=k.d;
    return NS.nearKey(x+3*(c[1]-a[1])/L,z-3*(c[0]-a[0])/L).d < d-1;
  }
  function shopHouse(g,a,c,ca,cc,gh,top,bf,seed,arc,stores) {
    const {L,pt,box,face,ux,uz}=facade(g,a,c), ground=facade(g,ca,cc);
    const n=stores?.length||Math.max(1,Math.round(L/6)), w=L/n, gw=ground.L/n;
    const metal=[170,176,174], dark=[53,64,69], trim=[236,229,208];
    const tile=[[180,128,113],[211,204,182],[173,183,178],[175,163,145]][seed%4];
    const panel=(f,u,v,width,lo,hi,x1,x2,tint=WHITE) =>
      wallQ(g,...f(u-width/2,v),...f(u+width/2,v),lo,hi,x1/248,x2/248,165/248,240/248,63,tint);
    if (onJiangnan(a,c,L)) district.jiangnan+=n;
    for (let j=0;j<n;j++) {
      const u=(j+.5)*w, k=(j+.5)*gw, style=(seed+7*j)%5;
      const color=[[33,95,83],[157,56,43],[51,83,115],[131,87,57],[64,65,67]][style];
      // 門面退到騎樓後牆。玻璃雙扇門與旁邊的展示櫃、半開鐵門、門楣和燈管。
      if (!stores?.[j]) {
        ground.face(k,.028,gw-.05,.06,gh-.08,dark);
        ground.face(k,.056,gw-.23,.17,2.87,[65,86,95]);
        ground.box(k,.16,gw-.09,.29,2.89,gh-.12,color);
        ground.face(k,.32,gw-.32,2.98,3.04,trim);
        ground.box(k,.19,gw-.12,.36,.06,.16,metal);
        ground.face(k,.33,gw*.66,3.18,3.26,[255,237,188]);
        for (const sign of [-1,1]) {
          ground.box(k+sign*(gw/2-.1),.12,.16,.24,.12,2.89,metal);
          ground.face(k+sign*.082,.13,.037,.89,1.54,trim);
          const sw=(gw-2.08)/2;
          panel(ground.pt,k+sign*(.89+sw/2),.08,sw,.3,2.49,172,243);
          ground.box(k+sign*.87,.1,.085,.12,.17,2.85,dark);
        }
        ground.face(k,.088,.055,.16,2.89,metal);
        ground.face(k,.12,gw-.24,2.48,2.56,metal);
        ground.face(k,.131,1.65,1.63,1.75,color);
        if (style===4) {
          ground.face(k,.23,gw-.28,1.36,2.88,metal);
          for (let i=0;i<14;i++) ground.face(k,.25,gw-.28,1.36+i*.11,1.385+i*.11,dark);
        }
      }
      if (arc) {
        box(u,-1.62,w-.1,3.2,.025,.085,[164,158,147]);
        for(let i=1;i<6;i++) box(u,-i*.54,w-.1,.023,.086,.09,[101,99,92]);
        box(u,-1.36,1.56,.32,gh-.14,gh-.02,metal);
        box(u,-1.36,1.45,.34,gh-.16,gh-.12,[255,245,192]);
      }
      if (style!==3 && !stores?.[j]) awning(g,pt(u-w/2,0),pt(u+w/2,0),w,ux,uz,uz,-ux,arc?1.03:1.38,style===1?0:1,style/5);
      // 一層一戶，交錯鐵窗、外推陽台、盆栽及冷氣。二樓下緣預留燈箱。
      box(u-w/2+.16,.22,.1,.12,gh,top,metal);
      for(let floor=1;floor<bf;floor++) {
        const y=gh+(floor-1)*(top-gh)/(bf-1), variant=(seed+floor*3+j)%7;
        const bal=floor>1 && variant<4, dep=bal ? .82 : .22;
        face(u,.034,w-.02,y,y+3.14,tile);
        face(u,.045,w-.08,y+2.76,y+2.95,shade(tile,.68));
        face(u-.24,.048,w-.55,y+(bal ? .02:.88),y+(bal ? .16:1.1),shade(tile,.65));
        box(u,.12,w-.06,.24,y+2.94,y+3.12,trim);
        panel(pt,u-.23,.075,w-1.12,y+(bal ? .28:1.15),y+2.89,6,104,variant===4?[244,204,163]:WHITE);
        box(u-.24,dep/2,w-.68,dep,y+(bal ? .07:1.08),y+(bal ? .22:1.17),trim);
        if(bal) {
          box(u-.24,dep-.05,w-.69,.11,y+.15,y+.57,variant===0?color:tile);
          face(u-.24,dep+.02,w-.7,y+.94,y+1.02,metal);
          for(let t=-4;t<=4;t++) face(u-.24+t*(w-.78)/8,dep+.035,.043,y+.56,y+.96,dark);
          if (variant===2) for(let t=0;t<3;t++) {
            box(u-.9+t*.48,.48,.35,.3,y+.22,y+.65,[160,86,62]);
            box(u-.9+t*.48,.48,.39,.37,y+.65,y+1.13-t*.1,[58,109+t*13,61]);
          }
        }
        if(variant!==3 && variant!==5) {
          const x=u+w/2-.65;
          box(x,.25,.85,.45,y+1.35,y+1.96,trim);
          panel(pt,x-.08,.49,.58,y+1.36,y+1.95,111,165);
          face(x+.29,.49,.1,y+1.79,y+1.85,color);
        }
      }
    }
  }
  // 店牌在外側梁上，騎樓內仍可通行。臨路一樓依店種配置，無資料保留住宅、櫥窗或捲門。
  const avenuePlates=[];
  const fan = (g, x, z, r, y, c, seg = 8, cell = 20, up = true) => { // 圓的蓋子
    g.grow(seg + 1, seg * 3); const k = g.vert(x, y, z, 0.5, 0.5, c[0], c[1], c[2], cell);
    for (let i = 0; i < seg; i++) { const a = (i / seg) * TAU; g.vert(x + Math.cos(a) * r, y, z + Math.sin(a) * r, 0.5 + Math.cos(a) * 0.2, 0.5 + Math.sin(a) * 0.2, c[0], c[1], c[2], cell); }
    for (let i = 0; i < seg; i++) { const a = k + 1 + i, b = k + 1 + ((i + 1) % seg); if (up) g.tri(k, b, a); else g.tri(k, a, b); }
  };
  const cyl = (g, x, z, r, y0, y1, c, seg = 8, cell = 20, cap = true) => { // 圓柱（八角）
    for (let i = 0; i < seg; i++) { const a0 = (i / seg) * TAU, a1 = ((i + 1) / seg) * TAU; wallQ(g, x + Math.cos(a1) * r, z + Math.sin(a1) * r, x + Math.cos(a0) * r, z + Math.sin(a0) * r, y0, y1, 0.3, 0.7, 0.3, 0.7, cell, shade(c, 0.86 + 0.14 * (i % 2)), c); }
    if (cap) fan(g, x, z, r, y1, shade(c, 1.06), seg, cell, true);
  };
  // 街景看得到的實體門面，位置跟著店格走。玻璃和貨架沿用後牆，外招在騎樓前。
  function observedStore(g,F,G,k,u,span,w,gh,top,name) {
    const white=[239,235,217], black=[37,41,40], wood=[133,78,44], green=[37,117,77];
    if (/蔬果/.test(name)) {
      awning(g,F.pt(k-span/2,0),F.pt(k+span/2,0),span,F.ux,F.uz,F.uz,-F.ux,1.88,1,0);
      const crate=(span-1.7)/6;
      for (let j=0;j<6;j++) {
        const x=k+(j-2.5)*crate+(j<3?-.68:.68);
        F.box(x,.58,crate-.05,1.05,0,.55,wood);
        for (let r=0;r<2;r++) {
          const v=.94-r*.51,y=.56+r*.21;
          F.box(x,v,crate-.04,.52,.54,y+.12,green);
          for(let i=-1;i<=1;i++) cyl(g,...F.pt(x+i*crate*.29,v),Math.min(.17,crate*.13),y+.09,y+.26,
            [[224,154,39],[164,190,87],[212,67,39],[245,204,101]][(j+r)%4],6);
        }
      }
    } else if (/便利店/.test(name)) {
      F.box(k,.46,span,1.03,2.4,2.98,white);
      const bands=name==='七宜便利店'?[[229,128,29],green,[200,54,38]]:[[182,31,48],white,[182,31,48]];
      bands.forEach((col,i)=>F.face(k,.99,span,2.47+i*.15,2.61+i*.15,col));
    } else if (name==='凱璿酒店' || /銀行/.test(name)) {
      const hotel=name==='凱璿酒店', stone=hotel?[161,160,153]:[190,186,172];
      const width=Math.min(10,span-.2), high=Math.min(top,hotel?7.4:5.3);
      for (const s of [-1,1]) {
        F.box(k+s*(width/2-.4),.57,.8,1.2,.02,high,stone);
        for (let j=-2;j<=2;j++) F.face(k+s*(width/2-.4)+j*.13,1.18,.04,.3,high-.2,[104,103,100]);
      }
      F.box(k,.59,width,1.2,high-.48,high,stone);
      F.box(k,.85,width,1.73,2.65,2.9,hotel?[193,103,39]:green);
      for(let i=-2;i<=2;i++) G.face(u+i*w*.14,.37,w*.125,.23,2.59,[39,64,70]);
    } else if (name==='串久留居酒屋') {
      // 轉角兩面共用木格柵、暖簾、紅燈籠和挑出的灰色陽台。
      const side=facade(g,F.pt(F.L,0),F.pt(F.L,-9.8));
      for (const wall of [F,side]) {
        const m=wall.L/2;
        wall.face(m,.41,wall.L,.04,2.8,black);
        for(let i=.1;i<wall.L;i+=.23) if(Math.abs(i-m)>1.16) wall.box(i,.48,.11,.12,.12,2.7,wood);
        wall.box(m,.47,wall.L,1,2.7,2.87,wood);
        for(let i=-2;i<=2;i++) wall.face(m+i*.52,.86,.5,1.86,2.68,white);
        for(const x of [.8,wall.L-1.1]) {
          cyl(g,...wall.pt(x,.85),.19,1.87,2.62,black,10);
          cyl(g,...wall.pt(x,.85),.27,1.94,2.54,[199,49,27],10);
        }
        for(const y of [gh,gh+3.2]) {
          wall.box(m,.48,wall.L,1.25,y,y+.25,[161,163,157]);
          wall.box(m,1,wall.L,.1,y+1.1,y+1.18,white);
          for(let i=.1;i<wall.L;i+=.45) wall.face(i,1,.046,y+.24,y+1.1,white);
        }
      }
    } else if (name==='伍桐號茶飲') {
      G.box(u,.52,w*.72,.64,0,1.11,[158,104,67]);
      for(let i=-6;i<=6;i++) G.face(u+w*i*.053,.86,.05,.12,1.06,wood);
      for(let j=-2;j<=2;j++) cyl(g,...G.pt(u+j*.42,.62),.11,1.11,1.37,white);
    } else if (name==='嘉頂珠寶') {
      for(const s of [-1,1]) {
        G.box(u+s*w*.29,.42,w*.31,.48,.2,1.05,black);
        G.face(u+s*w*.29,.67,w*.31,1.03,1.12,[234,199,118]);
        F.box(k+s*.28,1,.48,.58,.05,1.17,green);
        F.face(k+s*.28,1.3,.35,.89,.97,black);
      }
    } else if (name==='立萊豆漿' || /麵食|烤物/.test(name)) {
      for(const s of [-1,1]) F.box(k+s*(span*.5-.26),-.33,.48,.81,0,gh-.94,[230,188,100]);
      G.box(u,.57,w*.56,.72,0,.94,[175,176,165]);
      for(let i=-1;i<=1;i++) cyl(g,...G.pt(u+i*.76,.55),.3,.95,1.3,[206,208,196],10);
    }
  }
  function avenueWall(g,a,c,ca,cc,gh,top,bf,seed,arc,route,st) {
    const F=facade(g,a,c), G=facade(g,ca,cc), {street,slots}=route;
    const stats=district.routes[street], n=slots.length, w=G.L/n, span=F.L/n;
    const office=st===5 || (street===1 && a[1]>1460 && bf>=6);
    const brick=[164,101,77], ink=[45,56,60], stone=[212,208,194], metal=[132,145,147];
    const trim=[brick,[66,113,107],[178,157,115],[87,103,120],[154,143,136]][seed%5];
    const old=bf>=2 && G.L>=3.6 && (street===0 || (!office && bf<=5 && (route.fixed || slots.some(Boolean) || seed%3===0 && F.L<24)));
    if (old) shopHouse(g,a,c,ca,cc,gh,top,bf,seed,arc,slots);
    else if (bf>1) {
      if (office) {
        // 港墘路南段商辦，水平深色窗帶、石材裙樓與通高的玻璃分格。
        const m=Math.ceil(F.L/2.35), d=F.L/m, dy=(top-gh)/(bf-1);
        F.face(F.L/2,.04,F.L,gh,top,ink);
        for (let j=0;j<m;j++) {
          const k=(j+.5)*d;
          F.face(k,.06,d-.1,gh,top,j%4===0?[74,113,126]:[52,89,105]);
          if (j%3===0) F.box(k-d/2,.15,.17,.32,gh,top+.3,metal);
        }
        for(let j=1;j<bf;j++) {
          const y=gh+(j-1)*dy;
          F.face(F.L/2,.09,F.L,y,y+.82,ink);
          F.box(F.L/2,.18,F.L,.44,y,y+.18,stone);
        }
        F.box(F.L/2,.22,F.L,.56,top-.3,top+.4,stone);
      } else frontage(g,a,c,null,bf,gh,top,seed);
    }
    for (let j=0;j<n;j++) {
      const u=(j+.5)*w, k=(j+.5)*span, name=slots[j], style=(seed+3*j)%7;
      stats.bays++;
      if ((!old || name) && w>1.6) {
        const bankDoor=/銀行|診所|醫|房屋/.test(name);
        const glass=office||bankDoor||(!name && bf>=9);
        const closed=!name && !glass && style<2;
        const color=glass?stone:style%2?trim:metal;
        G.face(u,.03,w-.03,0,gh,ink);
        G.box(u,.14,w-.1,.29,2.79,gh-.11,color);
        G.face(u,.30,w-.21,2.87,2.94,[255,237,190]);
        G.face(u,.05,w-.35,.12,2.68,closed?[137,143,139]:glass?[55,86,96]:[59,72,76]);
        for (const s of [-1,1]) G.box(u+s*(w/2-.12),.09,.2,.2,0,2.8,color);
        if (closed) {
          for (let k=1;k<14;k++) G.face(u,.08,w-.34,.19*k,.19*k+.028,ink);
        } else {
          for (const s of [-1,1]) {
            G.face(u+s*w*.17,.11,.075,.1,2.69,metal);
            G.face(u+s*.085,.14,.035,.93,1.51,stone);
          }
          G.face(u,.12,.055,.1,2.8,metal);
          G.face(u,.13,w-.3,2.29,2.36,metal);
          if (name && !glass) {
            const produce=/蔬果/.test(name), mart=/便利|百貨|文具|藥妝/.test(name);
            // 蔬果架、便利商店貨架和餐飲攤的木櫃檯。
            for (const s of [-1,1]) {
              const m=u+s*w*.31, size=w*.255;
              G.box(m,.18,size,.28,.08,produce ? .46 : .82,mart?metal:trim);
              const h=produce ? .49 : .86;
              for(let row=0;row<(mart?4:produce?3:1);row++) {
                const y=h+row*.29;
                G.face(m,.34,size,y,y+.055,stone);
                for(let q=-1;q<=1;q++)
                  G.face(m+size*.314*q,.35,size*.27,y+.055,y+.23,[[200,77,44],[103,152,67],[231,182,71],[234,215,181]][(q+row+style+1)%4]);
              }
            }
          } else if (bankDoor) {
            G.box(u+.3*w,.16,.82,.31,0,1.86,metal);
            G.face(u+.3*w,.33,.58,1.07,1.54,ink);
          }
        }
        if (!glass && !closed && ((!old && style===2) || name && !/蔬果|居酒屋|便利店/.test(name))) {
          F.box(k,.58,span-.08,1.18,2.66,2.76,trim);
          F.face(k,1.19,span-.08,2.5,2.76,trim);
          for (let t=-3;t<=3;t++) F.face(k+span*.13*t,1.21,span*.044,2.5,2.76,stone);
        }
      }
      if (name) {
        observedStore(g,F,G,k,u,span,w,gh,top,name);
        const y=gh-.55;
        F.box(k,.24,span-.09,.5,y-.48,y+.48,ink);
        const [x,z]=F.pt(k,.52);
        avenuePlates.push([x,y,z,F.ux,F.uz,span-.17,.88,SH.uv['街'+name],F.uz,-F.ux]);
        if (bf>=3 && (j%2===0 || n<3 || /蔬果|豆漿/.test(name))) {
          const bx=k+span*.39;
          const [sx,sz]=F.pt(bx,1.49);
          for(const h of [gh+.65,gh+2.49]) F.box(bx,.78,.08,1.54,h,h+.1,ink);
          jnSides.push([sx,gh+1.56,sz,F.uz,-F.ux,1.04,name==='世林蔬果'?4.9:2.51,SH.uv['巷'+name]]);
        }
        stats.stores++;
      }
    }
  }
  function frontage(g, a, b, school, floors, gh, top, style) {
    const { L, box, face } = facade(g,a,b);
    const stone = [224,220,205], ink = [57,68,75], steel = [155,167,173];
    const glass = [[48,80,95],[59,90,100],[62,82,85]][style%3];
    const trim = school === 'lishan' ? [159,75,50] : school ? [184,101,65] : [[142,86,68],[96,125,125],[171,144,109]][style%3];
    const bays = Math.max(1,Math.round(L/(school ? 6 : 4.4))), w = L/bays;
    const tower = !school && floors >= 8, dy = (top-gh)/(floors-1);
    // 學校外廊、住宅陽台、辦公樓幕牆。立面只做可見面，長條樓板共用。
    box(L/2,0.19,L+0.08,0.54,top-0.14,top+0.28,stone);
    if (!school) {
      box(L/2,0.47,L,1.03,gh-0.14,gh+0.09,trim);
      face(L/2,1,L,gh-0.12,gh-0.04,stone);
    }
    for (let j=0; j<floors-1; j++) {
      const y = gh+j*dy, balcony = school || (!tower && (j+style)%3 !== 1);
      const depth = school ? 1.12 : balcony ? 0.66 : 0.23;
      box(L/2,depth/2,L,depth,y,y+0.21,stone);
      face(L/2,depth+0.01,L,y+0.02,y+0.17,trim);
      if (balcony) {
        face(L/2,depth,L,y+0.2,y+0.73,school ? stone : trim);
        face(L/2,depth,L,y+1.01,y+1.08,ink);
      }
      for (let k=0; k<bays; k++) {
        const u = (k+0.5)*w, pane = w-(tower ? 0.23 : 0.65);
        const lo = y+(tower ? 0.46 : 0.86), hi = y+dy-0.31;
        face(u,0.042,pane+0.12,lo-0.07,hi+0.07,ink);
        face(u,0.053,pane,lo,hi,(style+j*7+k*3)%5===0 ? [126,147,149] : glass);
        for (const r of [-0.24,0,0.24]) face(u+pane*r,0.066,0.065,lo,hi,steel);
        face(u,0.071,pane,hi-0.54,hi-0.47,steel);
        if (balcony) for (const s of [-0.35,0,0.35]) face(u+s*w,depth+0.01,0.05,y+0.71,y+1.06,ink);
        if (!school && !tower && (style+k+j)%3===0) {
          box(u+0.23*w,0.24,0.88,0.43,y+0.25,y+0.86,stone);
          for (let t=0; t<4; t++) face(u+0.23*w,0.47,0.68,y+0.34+t*0.11,y+0.39+t*0.11,ink);
        }
      }
    }
    for (let j=0;j<=bays;j++) {
      const u = Math.max(0.12,Math.min(L-0.12,j*w));
      if (tower || school) box(u,school ? 0.91 : 0.2,school ? 0.32 : 0.23,0.42,gh,top,school ? stone : steel);
      if (tower && j%2===0) box(u,0.4,0.11,0.19,gh,top+0.48,trim);
    }
    if (school && L>18) {
      const u = style%2 ? 2.1 : L-2.1;
      box(u,0.64,3.4,1.35,gh,top+1.1,trim);
      for (let j=0;j<6;j++) face(u-1.3+j*0.52,1.33,0.27,gh+0.43,top+0.48,stone);
    }
  }
  const LISHAN = N.lm && N.lm.lishan ? N.lm.lishan.p : null; // 麗山國中校地裡的房子：白磁磚＋紅磚飾帶的牆（格子 24，照參考照片）
  const NH_MAX_FL = 1; // 第 10 批：內湖一般的房子最多幾層（地標不變）；第 18 批（Nick 2026-10-14「對 把房子變矮」）：1 層
  const GB = 1e6; // 第 9 批：房子的編號（碰撞物的 g；村子的房子沒有 g）
  const roadAtH = NH_VARIETY ? mkRoadGrid() : null; // 第 28 批：哪一面牆對著路（那一面畫門、窗；其他畫側牆）
  const schoolGround = KO.filter(r => r.site === 'nhvs');
  { let nk = 0; if (KO.length) N.bld.forEach((b) => { if (!b.lm && b.P && mrtHits(KO, b.P)) { b.mrt = true; nk++; } }); N.mrtGone = nk; N.mrtIn = KO.length ? (x, z) => mrtHits(KO, [[x, z]]) : null; } { const mi = N.mrtIn; if (typeof vdNear === 'function') N.mrtIn = (x, z) => (mi ? mi(x, z) : false) || vdNear(x, z, 2) || N.inBig(x, z, 0.4); } // 第 92 批：高架橋、交流道下面不放樹、路燈、招牌、機車（交流道低低的，會穿過去） // 第 80 批（Nick「可把會與捷運站重疊的房子去除」）：跟捷運站重疊的房子不蓋
  { let nv = 0; if (typeof vdNear === 'function') N.bld.forEach((b) => { if (b.lm || b.mrt || !b.P) return; const P = b.P; let hit = false; for (let i = 0; i < P.length && !hit; i++) { const a = P[i], c = P[(i + 1) % P.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]), m = Math.max(1, Math.ceil(L / 3)); for (let j = 0; j <= m && !hit; j++) hit = vdNear(a[0] + ((c[0] - a[0]) * j) / m, a[1] + ((c[1] - a[1]) * j) / m, 3); } if (hit) { b.mrt = true; nv++; } }); N.vdGone = nv; } // 第 91 批：被圓環高架橋（往內湖那段）蓋到的房子不蓋
  // 港墘路口四塊三角綠地。沿用資料裡的弧形道路，不移動跨過路口的軌道。
  const trafficIslands = N.areas.filter(a => a.t === 'park' &&
    a.P.every(([x,z]) => Math.hypot(x-613,z-1110) < 54));
  // 從直線段中點閉合，第一個轉角也會切圓。路緣、草地、輪胎共用同一路徑。
  for (const island of trafficIslands) {
    const P=island.P, a=P[0], b=P[P.length-1], mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];
    const outline=roundRoad([mid,...P,mid]);
    island.outline=outline.slice(0,-1);
    const xs=P.map(p=>p[0]), zs=P.map(p=>p[1]);
    island.bounds=[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)];
  }
  function gangqianCorners() {
    const pale=[218,216,204], ink=[41,49,58], glass=[66,86,99], concrete=[170,170,166],
      brick=[164,87,65], blue=[28,51,100], silver=[185,193,194];
    // 先撤下同位置的簡化樓房。用世界座標辨識，不依賴資料匯出的序號。
    for(const b of N.bld) {
      if(b.lm || b.mrt) continue;
      const [x,z]=b.P.reduce(([a,c],[u,v])=>[a+u/b.P.length,c+v/b.P.length],[0,0]);
      if ((x>659 && x<697 && z>1056 && z<1125) ||
          (x>575 && x<635 && z>1023 && z<1060) ||
          (x>585 && x<655 && z>1163 && z<1189)) b.mrt=true;
    }
    const sign=(F,u,d,y,w,h,key)=>{
      const [x,z]=F.pt(u,d);
      jnMenus.push([x,y,z,-F.ux,-F.uz,w,h,SA.uv[key],false]);
    };
    function windowPane(F,u,w,y,h,frame=ink) {
      F.face(u,.115,w,y,y+h,frame);
      F.face(u,.14,w-.23,y+.11,y+h-.17,glass);
      F.face(u,.16,.07,y+.11,y+h-.17,silver);
      F.face(u,.17,w-.21,y+h-.52,y+h-.44,silver);
    }
    const lots=[];
    function block(a,b,depth,f,style) {
      const {pt,L,ux,uz}=facade(null,a,b);
      const rect=[...pt(L/2,-depth/2),L/2,depth/2,rotOf(ux,uz)];
      const P=[a,b,pt(L,-depth),pt(0,-depth)];
      const lot={P,rect,col:[rect],f,h:4.7+(f-1)*3.25,e:[0,0,0,0],st:0,corner:style};
      N.bld.push(lot);
      lots.push(lot);
    }
    // 兩座住宅塔的陽台朝圓環，留出中間的採光縫和臨街底座。
    block([667.8,1089],[660,1064],16,14,'north');
    block([678,1120],[669,1092],17,14,'east');
    block([632,1057],[608,1050],13,5,'optician');
    block([635,1032],[614,1024],14,12,'crown');
    block([593,1168],[626,1172],15,3,'police');
    district.corners=lots.length;
    N.trees=N.trees.filter(([x,z])=>!lots.some(b=>inPoly(b.P,x,z)) && !(x>568 && x<609 && z>1030 && z<1060) && Math.hypot(x-613,z-1110)>51);
    // 每座樓的窗洞、窗台、屋頂及底層落地玻璃，和一般街屋共用分區網格。
    function draw(g,b) {
      const {P,h,f,corner}=b, tower=corner==='north'||corner==='east', police=corner==='police', eye=corner==='optician';
      const stone=police?brick:eye?pale:tower?[190,193,196]:[202,187,161];
      flatPoly(g,P,h,4,concrete,20);
      for(let i=0;i<4;i++) {
        const a=P[i],c=P[(i+1)%4],F=facade(g,a,c),{L,box,face}=F;
        const m=L/2, n=Math.round(L/3.6), step=L/n;
        face(m,0,L,0,4.7,ink);
        face(m,0,L,4.7,h,stone);
        box(m,0,L+.15,.5,h-.31,h+.48,stone);
        for(let j=0;j<n;j++) {
          const u=step*(j+.5);
          windowPane(F,u,step-.18,.22,3.25);
          box(u-step/2,.14,.33,.51,0,4.7,police?pale:concrete);
        }
        box(m,.27,L,.89,3.61,4.6,tower?ink:pale);
        for(let k=0;k<f-1;k++) {
          const y=4.7+k*3.25;
          if(tower && i===0) {
            const bay=corner==='north'?m+.85:m-.85;
            const band=corner==='north'?0:1;
            for(const right of [0,1]) {
              const start=right?bay+3.86:0, w=right?L-start:bay-3.86;
              if (right===band) {
                windowPane(F,start+w/2,w-.6,y+.61,2.13);
                box(start+w/2,.22,w,.47,y+.12,y+.61,stone);
                for(let j=1;j<5;j++) face(start+w*j/5,.19,.12,y+.65,y+2.7,stone);
              } else for(let j=0;j<3;j++) windowPane(F,start+w*(j+.5)/3,w/3-1.19,y+.91,1.63);
            }
            face(bay,.19,7.74,y,y+3.25,ink);
            // 三段弧形陽台，玻璃女兒牆與金屬扶手。
            for(let j=-1;j<=1;j++) {
              const v=j===0?1.64:1.28;
              box(bay+j*2.54,v/2,2.56,v,y,y+.27,ink);
              face(bay+j*2.54,v,2.54,y+.27,y+1.02,[58,64,71]);
              box(bay+j*2.54,v,2.56,.085,y+1.02,y+1.1,silver);
            }
            if(k%3===1) box(bay+.52,1.42,2.15,.45,y+1.1,y+1.46,[53,84,49]);
          } else {
            if(police||eye) box(m,.07,L,.21,y-.1,y+.11,pale);
            for(let j=0;j<n;j++) {
              const u=(j+.5)*step;
              if(eye && i===0 && j%2===0) continue;
              if(eye) face(u,.07,step-.64,y,y+3.25,[167,110,85]);
              windowPane(F,u,step-(tower?1.4:.72),y+.66,2.04);
              if ((police||eye) && (j+k)%3===0) {
                box(u+.43,.38,.81,.56,y+.12,y+.64,silver);
                face(u+.43,.68,.49,y+.18,y+.57,ink);
              }
            }
          }
        }
        if (i!==0) continue;
        if(tower) {
          for(const j of [-1,1]) box(m+j*4,.8,.66,1.7,0,5.2,ink);
          box(m,.92,9,2.1,4.77,5.3,concrete);
          for(const j of [-1,1]) box(m+j*(m-1),-1.5,.58,3,h,h+2.9,ink);
          box(m,-1.5,L-1.5,3.6,h+2.6,h+2.98,ink);
          for(let j=0;j<7;j++) box(m-3+j,-3,.18,6,h+.45,h+2.68,concrete);
        } else if(police) {
          for(let j=0;j<=n;j++) box(step*j,.22,.41,.5,4.5,h,pale);
          box(m,.98,7.5,2,3.16,3.55,pale);
          sign(F,m,2.02,3.88,6.5,.85,'港墘派出所');
          for(let j=0;j<3;j++) box(m,1+j*.34,6.7,.38,0,.42-.12*j,concrete);
          // 樓頂的通訊鐵塔。
          const [x,z]=F.pt(m,-6);
          for(const dx of [-.77,.77]) for(const dz of [-.77,.77]) cylG(g,x+dx,z+dz,.081,h,h+12,ink,5);
          for(let j=0;j<7;j++) boxG(g,x,z,.91,.91,0,h+j*1.89,h+j*1.89+.1,silver);
          cylG(g,x,z,.12,h+11,h+15,silver);
        } else if(eye) {
          box(m,.54,L,1.14,3.33,4.61,blue);
          sign(F,m,1.13,3.97,8,1.15,'德崴眼鏡');
          // 櫥窗鏡架展示層。
          for(const j of [0,1,2]) box(m,.25,7,.36,.75+j*.71,.84+j*.71,pale);
          for(let j=-3;j<=3;j++) for(let r=0;r<3;r++)
            face(m+j*.9,.44,.53,.84+r*.71,1.02+r*.71,[157,125,77]);
          const [x,z]=F.pt(1,-1);
          cylG(g,x,z,1.63,4.6,h,pale,16);
          for(let j=0;j<4;j++) cylG(g,x,z,1.66,5.4+j*3.25,7.21+j*3.25,glass,16);
          box(m,-4,L-2,7,h,h+1.45,brick);
          box(m,-4,L,8,h+1.45,h+1.65,ink);
        } else {
          const [x,z]=F.pt(m,-1);
          cylG(g,x,z,2.8,0,h+1,stone,14);
          cylG(g,x,z,3.36,h,h+.94,pale,16);
          for(let j=0;j<7;j++) box(m-9+j*3,.19,.46,.43,0,h,stone);
        }
      }
    }
    // 施工圍籬與吊臂在西北，工地退到弧形道路以外。
    const site=bank('wall',589,1046,TB);
    for (const [a,b] of [[[570,1067],[589,1056]],[[589,1056],[606,1052]]]) {
      const F=facade(site,a,b),m=F.L/2;
      F.box(m,0,F.L,.28,0,3.13,ink);
      F.box(m,0,F.L,.4,3.13,3.32,pale);
      sign(F,m,.18,1.66,7.2,1.45,'施工中');
      const [x,z]=F.pt(m,0);
      colliders.push({t:'box',x,z,hx:m,hz:.15,rot:rotOf(F.ux,F.uz),h:3.3});
    }
    for(const [x,z,k] of [[582,1046,1],[600,1042,-1]]) {
      boxG(site,x,z,2.2,1.4,0,0,2.6,[201,105,40]);
      for(let j=0;j<22;j++) {
        const y=2.6+j*1.28, u=x+j*.35*k, col=j>16?brick:concrete;
        for(const side of [-1,1]) boxG(site,u+side*.43,z,.085,.16,0,y,y+1.45,col);
        boxG(site,u,z,.51,.16,0,y,y+.12,col);
      }
      cylG(site,x+7.35*k,z,.037,14,30,ink,4);
    }
    // 路口的四個交通島。沿綠地原有邊界畫紅線，向內退兩排修剪過的花叢。
    for(const {P,outline} of trafficIslands) {
      const g=bank('wall',...P[0],TB), uv=[[.3,.3],[.7,.3],[.7,.7],[.3,.7]];
      const path=outline.concat([outline[0]]);
      const curb=path.map(([x,z],i)=>{
        const [nx,nz]=roadJoin(path,i);
        return (d,y)=>[x-nx*d,y,z-nz*d];
      });
      for(let i=1;i<curb.length;i++) {
        const a=curb[i-1], b=curb[i], grey=[183,174,160], red=[196,47,40];
        quad3(g,[a(.2,.035),a(.2,.09),b(.2,.09),b(.2,.035)],uv,20,grey);
        quad3(g,[a(.2,.09),a(.2,.17),b(.2,.17),b(.2,.09)],uv,20,red);
        quad3(g,[a(.2,.17),a(.05,.17),b(.05,.17),b(.2,.17)],uv,20,red);
        quad3(g,[a(.05,.17),a(-.19,.16),b(-.19,.16),b(.05,.17)],uv,20,grey);
      }
      for(let i=0;i<P.length;i++) {
        const F=facade(g,P[i],P[(i+1)%P.length]), m=F.L/2;
        if(F.L<16) continue;
        const n=Math.floor((F.L-8)/1.2);
        for(let j=0;j<n;j++) {
          const u=m+(j-(n-1)/2)*1.2;
          F.box(u,-1.34,1.23,1.17,.06,.51+.07*Math.cos(j),[79,115,48]);
          const petal=[[220,168,44],[158,59,104],[187,56,48]][Math.floor(j/4)%3];
          for(const k of [-1,1]) cylG(g,...F.pt(u+k*.29,-.52),.31,.1,.36+.06*Math.sin(j+k),petal,6);
        }
      }
    }
    const pines=[[602,1076],[646,1098],[619,1145],[577,1123]];
    for (const [x,z] of pines) {
      const g=bank('wall',x,z,TB);
      cylG(g,x,z,.37,0,21,[85,66,53]);
      colliders.push({t:'circle',x,z,r:.39,h:21});
      cylG(g,x,z,3,.05,.52,[64,95,50],14);
      // 南洋杉每一層的枝端都向上翹，各層交錯讓天空透出來。
      for(let j=0;j<9;j++) {
        const y=5+j*1.92;
        for(let k=0;k<8;k++) {
          const a=k*Math.PI/4+j*.42+x, r=(5.14-.49*j)*(1+.12*Math.cos(a*4+j));
          const arm=(u,v,h)=>[x+r*(Math.cos(a)*u-Math.sin(a)*v),y+h,z+r*(Math.sin(a)*u+Math.cos(a)*v)];
          const root=arm(0,0,0), joint=arm(.76,0,.18), tip=arm(1,0,.99);
          for(const side of [-1,1]) {
            const edge=arm(.66,side*.192,.5),top=arm(.46,0,.85);
            triBoth(g,root,joint,edge,20,[44,76+j,48]);
            triBoth(g,root,edge,top,20,[54,91+j,56]);
            triBoth(g,edge,joint,tip,20,[50,89+j,52]);
            triBoth(g,top,edge,tip,20,[62,103+j,60]);
            triBoth(g,edge,arm(.84,side*.21,.86),joint,20,[65,101+j,57]);
          }
        }
      }
      for(let i=0;i<8;i++) {
        const u=x+Math.cos(i*.785)*3.62,v=z+Math.sin(i*.785)*3.62;
        cylG(g,u,v,1.04,.1,.8,[77,113,53],9);
        cylG(g,u,v,.83,.8,1.12,[91,125,58],9);
      }
    }
    district.pines=pines.length;
    // 校舍側的花台、矮牆和綠帶留在環道外側。
    const school=bank('wall',555,1133,TB);
    for(const [a,b] of [[[552,1109],[554,1127]],[[554,1127],[560,1141]],[[560,1141],[570,1154]]]) {
      const F=facade(school,a,b);
      F.box(F.L/2,0,F.L,.49,0,.86,concrete);
      F.box(F.L/2,0,F.L,.91,.86,1.61,[66,101,49]);
      for(let j=1;j<F.L;j+=5) N.trees.push([...F.pt(j,1.2),1.75]);
    }
    return draw;
  }
  const drawCorner=gangqianCorners();
  placeRows();
  lishanStreet();
  const infill=NH_ROWS.map(([street,a,c,depth,f,set,slots])=>{
    const {pt,L,ux,uz}=facade(null,a,c), rot=rotOf(ux,uz);
    const P=[a,c,pt(L,-depth),pt(0,-depth)];
    const rect=[...pt(L/2,-depth/2),L/2,depth/2,rot];
    const core=set?[pt(0,-set),pt(L,-set),P[2],P[3]]:null;
    const col=[[...pt(L/2,-(depth+set)/2),L/2,(depth-set)/2,rot]];
    return {P,rect,core,col,e:[set?2:0,0,0,0],f,h:0,st:0,levels:f,fixedRow:true,fronts:[{street,slots,fixed:true}]};
  });
  // 湖心亭由公園單獨繪製，不再把同一個輪廓當成有實心碰撞的普通住宅。
  for(const b of N.bld) if(N.lm.bihu.islet && inPoly(N.lm.bihu.islet,...b.P[0])) b.lm=true;
  N.bld.push(...infill);
  N.trees=N.trees.filter(([x,z])=>!infill.some(b=>inPoly(b.P,x,z) ||
    segD2(x,z,...b.P[0],...b.P[1])<16));
  const NS = nhStreetPrep({ N, nx, nz, names: D.names }); let nFix = 0; N.bld.forEach((b, bi) => { if (!b.fixedRow && NS.arcadeFix(b, bi)) nFix++; }); // 第 72 批：江南街、內湖路、環山路邊的房子照真的樓層、江南街補騎樓、一棟換成工地
  district.routes=nhFronts(N,D,nx,nz,inPoly);
  district.blocks=nhDistrict(N,D,nx,nz,inPoly,NH_EXTRA_SHOPS);
  district.blocks.drawn=0;
  N.bld.forEach((b, bi) => {
    if (b.lm || b.mrt) return; // 地標的房子（西湖圖書館、湖光教會）：下面自己做
    if (b.site) { nb++; return; } // 第 72 批：工地（nhstreet.js 自己蓋）
    const P = b.P, n = P.length; let cx = 0, cz = 0; for (const p of P) { cx += p[0]; cz += p[1]; } cx /= n; cz /= n;
    const g = bank('wall', cx, cz, TB);
    // 737 巷與麗山街的露天停車場、工地和院門。仍沿用原街面鍵，清掉整棟碰撞和屋頂。
    const openIndex=b.blockFaces?.findIndex(f=>f?.ref?.trim?.startsWith('d88Lot'));
    const openFront=b.blockFaces?.[openIndex]?.ref?.trim;
    if (openFront) {
      const o=P[openIndex], back=P[(openIndex+n-1)%n];
      const edge=facade(g,o,P[(openIndex+1)%n]), D=Math.hypot(o[0]-back[0],o[1]-back[1]);
      // 西側兩塊地之間舊輪廓相隔 2.43 公尺，現場的圍籬和鷹架連在一起。
      const span=edge.L+(openFront==='d88LotSiteWest'?2.43:0);
      const lot=facade(g,edge.pt(0,-D),edge.pt(span,-D));
      const rot=rotOf(edge.ux,edge.uz);
      lot.depth=D;
      lot.solid=(u,v,w,d,h)=>{
        const [x,z]=lot.pt(u,v);
        colliders.push({t:'box',x,z,hx:w/2,hz:d/2,rot,h});
      };
      lot.panel=(points,color)=>{
        const xyz=points.map(([u,v,h])=>{const [x,z]=lot.pt(u,v);return [x,h,z];});
        for(const i of [1,2]) triBoth(g,xyz[0],xyz[i],xyz[i+1],20,color);
      };
      flatPoly(g,[o,edge.pt(span,0),lot.pt(span,0),lot.pt(0,0)],.036,4,[128,125,115],20);
      const floors=b.observedLevels||1;
      nhLaneFront(lot,lot,3.6,3.6+3.2*(floors-1),floors,openFront);
      b.openYard=floors===1;
      // 保留移除前的順序，後面街區的隨機招牌不會換店。
      if(NH_VARIETY && resSt.has(b.st) && b.e[openIndex] && !b.back) {
        shopN+=Math.max(1,Math.round(edge.L/6));
        if(openFront==='d88LotNorth') vN++;
      }
      nb++;
      return;
    }
    if (N.lm?.dgq?.toilets && inPoly(N.lm.dgq.toilets,cx,cz)) {
      // 廁所的低屋頂和通風百葉，避免套用一般商店或公寓的入口。
      for(let i=0;i<n;i++) {
        const a=P[i], c=P[(i+1)%n];
        for(const [y,h,col] of [[0,2.55,[130,139,130]],[2.55,2.97,[47,60,56]],[2.97,3.37,[183,179,164]]]) {
          wallQ(g,...a,...c,y,h,0,1,0,1,20,col);
          wallQ(g,...c,...a,y,h,0,1,0,1,20,col);
        }
      }
      flatPoly(g,P,3.37,2,[112,145,92],20);
      for(const [x,z,hx,hz,rot] of b.col) colliders.push({t:'box',x,z,hx,hz,rot,h:3.37,g:GB+bi});
      nb++;
      return;
    }
    if (b.corner || b.jn || b.ls) {
      if (b.corner) drawCorner(g,b); else buildRow(g,b);
      const [x,z,hx,hz,rot]=b.rect;
      colliders.push({t:'box',x,z,hx,hz,rot,h:b.h,g:GB+bi});
      nb++;
      return;
    }
    const school = LISHAN && inPoly(LISHAN,cx,cz) ? 'lishan' :
      N.lm?.nhps && inPoly(N.lm.nhps.p,cx,cz) ? 'nhps' : null;
    const street = !school && !b.back && churchEnd && P.some(p => along(p)>0 && along(p)<=churchEnd && Math.abs(across(p))<43);
    const stage = school && N.lm[school].stage && inPoly(N.lm[school].stage,cx,cz);
    const passage = school === 'nhps' && wing && inPoly(P,wing.p[0]+Math.sin(wing.ang)*7,wing.p[1]-Math.cos(wing.ang)*7);
    if (passage) district.passage++;
    if (school || street) district[school || 'street']++;
    const VAR = NH_VARIETY && resSt.has(b.st) && !school; // 第 28 批：住宅的樣子才換（學校、廟、工廠、辦公大樓照舊）
    const gh = b.e.includes(2) ? 4.2 : 3.6, top0 = b.h > 2 ? b.h : b.f <= 1 ? 3.8 + hh(bi, 1) * 0.8 : gh + (b.f - 1) * 3.2;
    let bf = Math.min(b.f, NH_MAX_FL), top = VAR ? (b.e.includes(2) ? gh : gh * (0.94 + 0.16 * hh(bi, 71))) : Math.min(top0, gh + (NH_MAX_FL - 1) * 3.2); // 第 10 批（Nick「所有房子變矮」）：最多 2 層樓高；第 28 批：高高低低一點
    const parkSide = N.lm?.dgq && !school && !b.back && !inPoly(N.lm.dgq.p,cx,cz) &&
      N.lm.dgq.p.some(([x,z],i,P)=>segD2(cx,cz,x,z,...P[(i+1)%P.length])<44*44);
    const lakeRoad = roadAtH && !school && !b.back && cx>960 && cx<1640 && cz>490 && cz<1020 && roadAtH(cx,cz);
    const byLake = lakeRoad && lakeRoad.d<lakeRoad.r.w/2+22 &&
      ['內湖路二段103巷','內湖路二段179巷'].includes(D.names[lakeRoad.r.nm]?.[0]);
    // 同棟的其他牆面也會跟著改高。保留舊的直招序號，避免後面街區整排換店。
    const surveyedSince93=b.observedLevels && b.blockFaces?.some(f=>f?.ref?.fl && /^[abc](?:9[34567]|103|106|110|115|119)F/.test(f.ref.trim));
    const ov = b.observedLevels && !school ? {fl:b.observedLevels} : b.fronts && !school ? {fl:clamp(b.levels||b.f,1,40)} : parkSide || byLake ? {fl:clamp(b.f,4,18),st:4} : school ? { fl: stage ? 1 : clamp(b.f,2,6), st: 6 } :
      street ? { fl: clamp(b.f,2,15) } : NS.floorsOf(b, bi, cx, cz) ||
      (b.blockFaces ? {fl:clamp(b.blockLevels||b.f,1,18)} : null);
    if (ov) { bf = ov.fl; top = gh + (bf - 1) * 3.2 + (hh(bi, 71) - 0.5) * 0.3; } // 第 72 批：三條街邊的房子照真的樓層（照片裡 4～15 樓）
    if (ov && bf===1) top=gh;
    const one = !ov && b.f <= 1 && b.h <= 2; // 一層樓的房子：牆一次到屋頂
    const st = ov && ov.st != null ? ov.st : b.st, base = VAR ? (LIGHT_ST.has(st) ? TINTS[Math.floor(hh(bi, 72) * TINTS.length)] : WHITE) : STY_COL[st] || WHITE, tint = VAR ? 0.88 + hh(bi, 2) * 0.18 : 0.9 + hh(bi, 2) * 0.16, col = shade(base, tint), low = shade(col, VAR ? 0.86 : 0.78), gcell = GROUND_OF[st] ?? 15;
    const fam = Math.floor(hh(bi, 70) * 12), fCell = 32 + fam, sCell = fam < 6 ? 26 + fam : 38 + fam, anyE = b.e.some((x) => x); // 第 28 批：12 種一樓住家（前面）＋同一種的側牆
    const upSt = VAR && LIGHT_ST.has(st) && hh(bi, 73) < 0.35 ? UP_ALT[Math.floor(hh(bi, 74) * UP_ALT.length)] : st; if (VAR) tintSet.add(col.join()); // 第 76 批
    let faceR = null; // 第 28 批：每一面牆往外 3 公尺是不是路（人行道）；都不是的話，最靠近路的那一面（8 公尺內）
    if (VAR) { faceR = []; let bestI = -1, bestD = Infinity;
      for (let i = 0; i < n; i++) { const a = P[i], c = P[(i + 1) % n], L = Math.hypot(c[0] - a[0], c[1] - a[1]); let f = false;
        if (L >= 2) { const ux = (c[0] - a[0]) / L, uz = (c[1] - a[1]) / L, r = roadAtH((a[0] + c[0]) / 2 + uz * 3, (a[1] + c[1]) / 2 - ux * 3); if (r) { const over = r.d - (r.r.w / 2 + r.r.sw + 2.5); if (over < 0) f = true; if (over < bestD) { bestD = over; bestI = i; } } }
        faceR.push(f); }
      if (!faceR.some((x) => x)) { if (bestI >= 0 && bestD < 8) faceR[bestI] = true; else faceR = null; } }
    const C = b.core || P;
    for (let i = 0; i < n; i++) {
      const a = P[i], c = P[(i + 1) % n], L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L < 0.05) continue;
      const ca = C[i], cc = C[(i + 1) % n], Lc = Math.hypot(cc[0] - ca[0], cc[1] - ca[1]), e = b.e[i] || 0;
      const route = !school && b.fronts?.[i], block = !school && b.blockFaces?.[i];
      const front = e > 0 || (faceR ? faceR[i] : b.gen ? i === 0 : !anyE);
      const shopCell = VAR ? SHOP_CELLS[Math.floor(hh(bi, 10 + i) * SHOP_CELLS.length)] : 12 + Math.floor(hh(bi, 10 + i) * 3), wcell = e ? shopCell : !VAR ? gcell : front ? fCell : sCell;
      // 第 76 批：店的招牌（每家一個，照順序輪 340 種）貼在店面貼圖那條深色的底框前面（貼圖的 6～62 px → 牆高的 0.75～0.976）；三條街臨路的一樓 nhstreet.js 會掛燈箱，那裡不貼
      const lbox = !!(VAR && e && !b.lm && !b.back && !b.site && L >= 3.5 && !(b.gen && i !== 0) && (b.gen || e >= 1) && NS.fronting((a[0] + c[0]) / 2 + (c[1] - a[1]) / L * 2, (a[1] + c[1]) / 2 - (c[0] - a[0]) / L * 2, 6));
      const shopAt = (x0, z0, x1, z1, y1) => { if (!VAR || !e || lbox || b.back) return;
        // 這六面原有生成橫招，重畫後保留其序號。泰迴味原本只有固定招。
        if (block?.ref?.individual || ['l86Tea','l86Appliance','l86Display','l86Shutter','l86Fashion','l86Rack'].includes(block?.ref?.trim)) {
          // 本批核對的牆仍占用舊店招序號，避免影響後面的店家。
          if (block.ref.reserve && Math.hypot(x1-x0,z1-z0)>=2.2) shopN++;
          if (block.ref.fixed && Math.hypot(x1-x0,z1-z0)>=2.2 && !hasStore()) shopN++;
          return;
        }
        function hasStore() {
          const t=(((x0+x1)/2-ca[0])*(cc[0]-ca[0])+((z0+z1)/2-ca[1])*(cc[1]-ca[1]))/(Lc*Lc);
          // 保留搬走的舊店格，避免生成招牌重排或在側面開出第二家。
          if (bi===4414 && i===3 || bi===285 && i===25) return t>=.5;
          if (!block?.shops) return false;
          const slot=Math.floor(t*block.shops.length);
          if (bi===331 && i===11 && slot===6) return true;
          // 同一面增店或換位置時，依舊店格保留原招牌序號。
          if (block.ref?.fixed) {
            if (bi===265 && i===8) return slot===3;
            if ((bi===290 && i===1) || (bi===353 && i===2) || (bi===1711 && i===3)) return slot===0;
          }
          return block.shops[slot]!=null;
        }
        if ((block?.shops || (bi===285 && i===25)) && hasStore()) return;
        const Lw = Math.hypot(x1 - x0, z1 - z0); if (Lw < 2.2) return; const ux = (x1 - x0) / Lw, uz = (z1 - z0) / Lw;
        if (block?.fragment==='yard') { shopN++; return; } // 保留後面各店原有的招牌順序
        shopPl.push({ x: (x0 + x1) / 2 + uz * 0.05, z: (z0 + z1) / 2 - ux * 0.05, ux, uz, w: Math.min(Lw - 0.25, 5.8), y0: y1 * 0.75, y1: y1 * 0.976, fx: uz, fz: -ux, s: shopN++ }); };
      // 第 28 批：長的店面、長的一排住家，每 6 公尺換一家（不然整排都是同一家店）
      const gWall = (x0, z0, x1, z1, y1, Lw, u1) => {
        if (route) { wallQ(g,x0,z0,x1,z1,0,y1,0,1,0,1,20,low,col); return; }
        if (!VAR || !(e || front) || Lw < 7) { wallQ(g, x0, z0, x1, z1, 0, y1, 0, u1, 0, 1, wcell, low, col); shopAt(x0, z0, x1, z1, y1); return; }
        const k = Math.max(1, Math.round(Lw / 6));
        for (let j = 0; j < k; j++) { const t0 = j / k, t1 = (j + 1) / k, r = hh(bi, 100 + i * 17 + j), cl = e ? SHOP_CELLS[Math.floor(r * SHOP_CELLS.length)] : r < 0.5 ? fCell : 32 + Math.floor(hh(bi, 140 + i * 17 + j) * 12);
          wallQ(g, x0 + (x1 - x0) * t0, z0 + (z1 - z0) * t0, x0 + (x1 - x0) * t1, z0 + (z1 - z0) * t1, 0, y1, 0, 1, 0, 1, cl, low, col); shopAt(x0 + (x1 - x0) * t0, z0 + (z1 - z0) * t0, x0 + (x1 - x0) * t1, z0 + (z1 - z0) * t1, y1); }
      };
      if (one) gWall(a[0], a[1], c[0], c[1], top, L, L / 6);
      else {
        const gw = VAR && !ov && !(e === 2 && b.core) ? top : gh; // 第 28 批：一層樓的房子，一樓的牆直接到屋頂
        // 一樓（騎樓的話退到裡面那條線）
        // 內湖國小南翼跨在入口上。切開兩面底層牆，保留上方教室與下方穿堂。
        const ua = passage && gateCoords(ca)[0], ub = passage && gateCoords(cc)[0];
        if (passage && Math.min(ua,ub)<-4 && Math.max(ua,ub)>4 && Math.abs(gateCoords(ca)[1])<15) {
          const cut = u => [ca[0]+(cc[0]-ca[0])*(u-ua)/(ub-ua), ca[1]+(cc[1]-ca[1])*(u-ua)/(ub-ua)];
          gWall(...ca,...cut(Math.sign(ua)*4),gw,Math.abs(ua)-4,2);
          gWall(...cut(Math.sign(ub)*4),...cc,gw,Math.abs(ub)-4,2);
        } else gWall(ca[0], ca[1], cc[0], cc[1], gw, Lc, Math.max(1, Math.round(Lc / 6)));
        // 樓上
        if (top > gw + 0.01) wallQ(g, a[0], a[1], c[0], c[1], gw, top, 0, Math.max(1, Math.round(L / 6)), 0, (top - gw) / 6.4, school === 'lishan' ? 24 : upSt, col, col);
      }
      if (route) avenueWall(g,a,c,ca,cc,gh,top,bf,bi+i,e===2,route,st);
      // 從江南街 71 巷 19 號回望可見的側牆。地圖未把它列為臨街面，單獨接上正面的格柵。
      else if (!block && i===3 && b.blockFaces?.[0]?.ref?.trim==='a91F1452x0') {
        nhLaneFront(facade(g,a,c),facade(g,ca,cc),gh,top,bf,'a91F1452x3');
      }
      else if (block && Lc>1) {
        const F=facade(g,a,c), G=facade(g,ca,cc);
        const ref=block.ref, trim=ref?.trim;
        const bay=(frame,j,n)=>facade(g,frame.pt(j*frame.L/n,0),frame.pt((j+1)*frame.L/n,0));
        if (ref) {
          // 商場基座的二樓另畫拱窗、百葉和廣告，住宅陽台從三樓才開始。
          const podium=trim==='arch' || trim==='burger' || trim==='stoneTower';
          const upper=podium && bf>1 ? gh+(top-gh)/(bf-1) : gh;
          if (trim==='plaza') nhPlaza(F,gh,top,bf);
          else if (trim?.startsWith('zhou')) nhZhou(F,G,gh,top,bf,trim);
          else if (trim==='soup') nhLaneFront(F,G,gh,top,bf,trim);
          else if ((!ref.custom || trim==='c86BlueMail') && !trim?.startsWith('river') && trim!=='stone' && trim!=='blank' && trim!=='slope' && trim!=='exitGlass') {
            const count=ref.detail && L>28 ? Math.ceil(L/14) : 1;
            for (let j=0;j<count;j++) nhObservedWall(count===1?F:bay(F,j,count),G,upper,top,podium ? bf-1 : bf,bi+i+j,ref.style,ref.hex,ref.detail,trim==='water' && j===0 ? .04 : 0);
          }
          if (trim==='home' && !block.shops) {
            const n=Math.ceil(G.L/10);
            for (let j=0;j<n;j++) nhHomeFront(bay(G,j,n),gh,bi+i+j,ref.detail);
          }
          if (trim==='crates') {
            nhStoreBay(G,Lc/2,Lc,gh,'crates',bi);
            G.face(Lc/2,.052,Lc,gh-1.09,gh,[45,113,76]);
          } else if (trim==='claw') nhPartialFace(F,G,gh,top,trim);
          else if (ref.custom) nhLaneFront(F,G,gh,top,bf,trim);
          else if (ref.plain && trim!=='home') {
            nhSpecialFace(F,G,gh,top,trim,ref.hex);
            nhLaneFront(F,G,gh,top,bf,trim);
          }
          nhTrim(F,G,gh,top,bf,trim);
          if (trim==='arch') nhArcWindow(F,gh,top,bf);
          if (trim==='burger') F.face(L/2,.28,L,gh,upper,[211,181,168]);
        } else if (block.fragment) {
          const done=nhPartialFace(F,G,gh,top,block.fragment);
          // 文德路兩個轉角只確認了低樓層。上面保留原本的窗格，免得被換成整片空牆。
          if (done && bf>done) {
            const start=gh+(done-1)*(top-gh)/(bf-1);
            nhBlockWall(F,{L:0},start,top,bf-done+1,bi+i,block.style,e===2);
          }
        } else if (block.finish) {
          const {style,hex}=block.finish;
          // 一樓沿用店格和騎樓位置。樓上沿同棟樓板分層，側面不照搬正面陽台和招牌。
          nhBlockWall(F,G,gh,gh,1,bi+i,block.style,e===2,hex);
          const sideStyle=style==='shop'||style==='balcony' ? 'tile' : style;
          const count=Math.ceil(L/14);
          for(let j=0;j<count;j++)
            nhObservedWall(count===1?F:bay(F,j,count),G,gh,top,bf,bi+i+j,sideStyle,hex);
        } else nhBlockWall(F,G,gh,top,bf,bi+i,block.style,e===2);
        block.shops?.forEach((id,j,slots)=>{
          if (id==null) return;
          const [,,name,kind]=NH_EXTRA_SHOPS[id], span=L/slots.length,w=Lc/slots.length,u=(j+.5)*span;
          const display=/^[abc](?:106|110|115|119)F/.test(trim) ? nhEntryWall(G,trim) : G;
          nhStoreBay(display,(j+.5)*w,w,gh,kind,id);
          if (trim==='mall' || trim==='burger')
            nhWende(bay(F,j,slots.length),bay(G,j,slots.length),gh,top,bf,name);
          if (trim==='cars') nhShowroom(bay(F,j,slots.length),bay(G,j,slots.length),gh,top);
          // 411 巷轉角的斜牆貼近背板，早餐店牌位再讓出 8 公分。
          const [lo,right]=block.insets?.[j]||[0,0];
          const left=trim==='a87F3461x0' ? Math.max(lo,.08) : lo, mid=u+(left-right)/2, width=span-left-right;
          F.box(mid,.2,width-.09,.42,gh-1.04,gh-.08,[53,56,62]);
          const [x,z]=F.pt(mid,.43);
          avenuePlates.push([x,gh-.56,z,F.ux,F.uz,width-.17,.89,SH.uv['店'+name],F.uz,-F.ux]);
          district.blocks.drawn++;
        });
      }
      else if (NH_VARIETY && !school && !b.back && L>=3.8 && Lc>=3.8 && bf>=2 && onJiangnan(a,c,L)) {
        shopHouse(g,a,c,ca,cc,gh,top,bf,bi+i,e===2);
      } else if (VAR) { // 第 28 批：店門口的遮雨棚、牆上的冷氣
        const ux = (c[0] - a[0]) / L, uz = (c[1] - a[1]) / L, ox = uz, oz = -ux; // 往外
        if (e === 1 && L >= 2.5 && hh(bi, 80 + i) < 0.72) awning(g, a, c, L, ux, uz, ox, oz, 1.1 + 0.5 * hh(bi, 81 + i), hh(bi, 82 + i), hh(bi, 83 + i));
        if (!e && L >= 2.5 && hh(bi, 90 + i) < (front ? 0.5 : 0.3)) { const t = 0.2 + 0.6 * hh(bi, 91 + i); boxG(g, a[0] + (c[0] - a[0]) * t + ox * 0.2, a[1] + (c[1] - a[1]) * t + oz * 0.2, 0.42, 0.17, rotOf(ux, uz), 2.2, 2.75, [226, 224, 216], 20); }
      }
      if (!route && !block && bf>1 && L>=4.8 && (school || street)) {
        const u = (c[0]-a[0])/L, v = (c[1]-a[1])/L;
        const offset = station ? (across(a)+across(c))*0.5 : 0;
        if (school || (Math.abs(offset)<46 && (e || (u*station.ux+v*station.uz)*offset>0)))
          frontage(g,a,c,school,bf,gh,top,bi+i);
      }
      if (one) continue;
      if (e === 2 && b.core) { // 騎樓：天花板、柱子
        nArc++;
        quad3(g, [[a[0], gh, a[1]], [ca[0], gh, ca[1]], [cc[0], gh, cc[1]], [c[0], gh, c[1]]], [[0.3, 0.3], [0.3, 0.7], [0.7, 0.7], [0.7, 0.3]], 20, [214, 210, 200]);
        const k = Math.max(1, Math.round(L / 4.5)), ox = (c[1] - a[1]) / L, oz = -(c[0] - a[0]) / L;
        for (let j = 0; j <= k; j++) {
          const t = clamp(j / k, 0.04, 0.96), px = a[0] + (c[0] - a[0]) * t - ox * 0.4, pz = a[1] + (c[1] - a[1]) * t - oz * 0.4;
          boxG(g, px, pz, 0.32, 0.32, rotOf(c[0] - a[0], c[1] - a[1]), 0, gh, shade(col, 0.95), 20, false);
          if (!b.back) colliders.push({ t: 'circle', x: px, z: pz, r: 0.42, h: gh, g: GB + bi });
        }
      }
      // 只要原有的直招序號被保留，重畫矮店鋪也不能讓後面整條街換圖。
      // 低房原先按後面的大樓分到兩個直招序號。保留序號，避免整條街後續店名跟著換。
      const signFloors=block?.ref?.trim==='c106F927x0' ? 13 : surveyedSince93 || block?.ref?.reserve && b.observedLevels && /^[abcd]88|^[abc]91F|^[a-f]92F|^[abc](?:9[34567]|103|106|110|115|119)F/.test(block.ref.trim)
        ? b.blockLevels||b.f : bf;
      // 一樓臨路的店：樓上掛直立招牌（往外伸）
      if (!route && (block?.ref?.reserve || !(bi===285 && i===25) && !block?.shops && !block?.ref?.individual) && e && signFloors >= 3 && L >= 6 && !b.back && vSigns.length < 2200 && hh(bi, 30 + i) < (e === 2 ? 0.95 : 0.45)) {
        const m = Math.min(3, Math.floor(L / 7)); for (let j = 0; j < m; j++) { const t = (j + 0.5) / m, ox = (c[1] - a[1]) / L, oz = -(c[0] - a[0]) / L; if (N.mrtIn && N.mrtIn(a[0] + (c[0] - a[0]) * t + ox * 1.2, a[1] + (c[1] - a[1]) * t + oz * 1.2)) continue; if (bf<3 || block?.fragment==='yard' || block?.ref?.reserve) { vN++; continue; } vSigns.push({ x: a[0] + (c[0] - a[0]) * t, z: a[1] + (c[1] - a[1]) * t, ox, oz, y0: gh + 0.4, h: Math.min(top - gh - 0.6, 3 + hh(bi, 50 + j) * 2.6), s: vN++ }); } // 第 76 批：直立招牌也照順序輪（shopAtlas 的 v0…v83）
      }
    }
    // 屋頂（第 28 批：灰的、綠的防水漆、藍灰的）
    flatPoly(g, P, top, 6, VAR ? shade(ROOF_COL[hh(bi, 3) < 0.6 ? 0 : hh(bi, 3) < 0.85 ? 1 : 2], 0.92 + hh(bi, 4) * 0.1) : shade([235, 233, 228], 0.9 + hh(bi, 3) * 0.15), 18);
    // 一樓的頂點顏色暗一點已經有了；頂樓加蓋、水塔、樓梯間
    const rc = b.rect;
    // 低矮廟門和鐵皮屋用自己的金屬簷口，不再疊出住宅窗戶或加蓋。
    const metalRoof = bf===1 && b.blockFaces?.some(f=>f?.ref?.trim==='shrine' || f?.ref?.trim==='tin');
    if (VAR && !metalRoof) roofBits(g, b, bi, P, n, rc, top, col, sCell, anyE);
    if (rc && !b.back && bf >= 3 && !VAR) {
      const [rx, rz, hx, hz, rot] = rc, ux = Math.cos(rot), uz = -Math.sin(rot), vx = -uz, vz = ux;
      if (resSt.has(st) && bf <= 8 && hh(bi, 4) < 0.45 && hx > 3 && hz > 3) { // 頂樓加蓋（鐵皮屋）
        nShed++; const sx = hx * (0.55 + hh(bi, 5) * 0.3), sz = hz * (0.55 + hh(bi, 6) * 0.3), ox = (hh(bi, 7) - 0.5) * (hx - sx), oz = (hh(bi, 8) - 0.5) * (hz - sz), x = rx + ux * ox + vx * oz, z = rz + uz * ox + vz * oz;
        const Q = boxG(g, x, z, sx, sz, rot, top, top + 2.6, [255, 255, 255], 11, false);
        quad3(g, [[Q[0][0], top + 2.6, Q[0][1]], [Q[3][0], top + 2.9, Q[3][1]], [Q[2][0], top + 2.9, Q[2][1]], [Q[1][0], top + 2.6, Q[1][1]]], [[0, 0], [0, sz / 3], [sx / 3, sz / 3], [sx / 3, 0]], 19, [255, 255, 255]);
      }
      if (hh(bi, 9) < 0.6) { const x = rx + ux * hx * 0.6 - vx * hz * 0.5, z = rz + uz * hx * 0.6 - vz * hz * 0.5; boxG(g, x, z, 0.7, 0.7, rot, top, top + 1.5, [222, 226, 230]); } // 水塔
      if (bf >= 7) boxG(g, rx - ux * hx * 0.3, rz - uz * hx * 0.3, Math.min(2.5, hx * 0.3), Math.min(2, hz * 0.3), rot, top, top + 3, shade(col, 0.95), 20); // 樓梯間
    }
    if (passage) {
      const a = wing.ang, ux = Math.cos(a), uz = Math.sin(a);
      const point = (u,v) => [wing.p[0]+ux*u-uz*v,wing.p[1]+uz*u+ux*v];
      const [x,z] = point(0,-8.25);
      boxG(g,x,z,4.2,5.35,-a,gh-0.12,gh,[199,199,190]);
      for (const side of [-1,1]) {
        const [sx,sz] = point(side*10.25,-8.25);
        colliders.push({ t:'box', x:sx,z:sz,hx:6.25,hz:5.35,rot:-a,h:top,g:GB+bi });
        boxG(g,...point(side*4,-8.25),0.12,5.35,-a,0,gh,[198,179,156]);
      }
      for (const v of [-4,-8,-12]) boxG(g,...point(0,v),2.1,0.15,-a,gh-0.18,gh-0.12,WHITE);
    }
    if (b.col) for (const [x, z, hx, hz, rot] of b.col) {
      if (passage) {
        const [u,v] = gateCoords([x,z]);
        if (Math.abs(u)<16 && v>-14 && v<0) continue;
      }
      colliders.push({ t: 'box', x, z, hx, hz, rot, h: top, g: GB + bi }); // g：同一棟（第 9 批：越野車輾到一個盒子，整棟一起扁）
    }
    nb++;
  });

  // 兩排橘色公寓之間跨巷子的拱梁。最低處在車頂上方，巷口不設柱子。
  {
    const g=bank('wall',630,1393,TB);
    const {L,pt,box}=facade(g,[624,1397.4],[637.5,1388.3]);
    const stone=[181,165,144];
    for(const end of [0,L]) box(end,-.28,.48,.94,4.13,7.01,stone);
    const height=u=>5.36+2.1*(1-(2*u/L-1)**2);
    for(let i=0;i<16;i++) {
      const a=L*i/16, b=L*(i+1)/16;
      const p=(u,v,h)=>{const [x,z]=pt(u,v);return [x,height(u)+h,z];};
      const uv=[[.2,.2],[.8,.2],[.8,.8],[.2,.8]];
      quad3(g,[p(b,.2,0),p(a,.2,0),p(a,.2,.68),p(b,.2,.68)],uv,20,stone);
      quad3(g,[p(a,-.72,0),p(b,-.72,0),p(b,-.72,.68),p(a,-.72,.68)],uv,20,stone);
      quad3(g,[p(a,.2,0),p(b,.2,0),p(b,-.72,0),p(a,-.72,0)],uv,20,shade(stone,.65));
      quad3(g,[p(a,-.72,.68),p(b,-.72,.68),p(b,.2,.68),p(a,.2,.68)],uv,20,[207,195,176]);
    }
  }
  // ==== 聯外道路：越野車場的水泥路在村子南邊的口 LINK_J (−112, 94) → 往南直走 → 轉往東 → 內湖西北角的環山路二段（入口） ====
  //      第 85 批（內湖隧道變長 4 倍）：往南直走到內湖隧道北邊的洞口（z 215.5）→ 照著隧道彎（hills.js NTUN_LINK：往西南、再繞回來往東）→ 東邊的洞口出來往東直走 25 公尺出山 → 轉往入口
  const LK = (() => {
    const [jx, jz] = LINK_J, E = N.entP, d = N.entDir, W0 = 13.5, pts = []; // 第 9 批（路變大）：9 → 13.5
    const P2 = [E[0] - d[0] * 30, E[1] - d[1] * 30], T0 = NTUN_LINK.pts[0], TE = NTUN_LINK.end, td = NTUN_LINK.dir, A = [TE[0] + td[0] * 25, TE[1] + td[1] * 25]; // 進範圍前 30 公尺照入口那條路的方向
    for (let z = jz; z < T0[1] - 8; z += 20) pts.push([jx, z]);
    for (const q of NTUN_LINK.pts) pts.push([q[0], q[1]]);
    pts.push(A.slice());
    const nS = pts.length - 1, C1 = [A[0] + td[0] * 15, A[1] + td[1] * 15], C2 = [P2[0] - d[0] * 15, P2[1] - d[1] * 15];
    for (let i = 1; i <= 16; i++) { const t = i / 16, a = (1 - t) ** 3, b = 3 * (1 - t) ** 2 * t, c = 3 * (1 - t) * t * t, e = t ** 3; pts.push([a * A[0] + b * C1[0] + c * C2[0] + e * P2[0], a * A[1] + b * C1[1] + c * C2[1] + e * P2[1]]); }
    pts.push([E[0] - d[0] * 15, E[1] - d[1] * 15], [E[0], E[1]]);
    // 入口那幾條路（雙向分開的）：寬度要包得住
    let spread = 0; for (const [ri, e] of N.ent) { const r = N.roads[ri], ni = r.n[e ? r.n.length - 1 : 0]; spread = Math.max(spread, Math.abs((nx(ni) - E[0]) * -d[1] + (nz(ni) - E[1]) * d[0]) + r.w / 2); }
    const wEnd = Math.max(13, spread * 2 + 1), nT = pts.length - 1 - nS;
    const w = pts.map((_, i) => (i <= nS ? W0 : W0 + (wEnd - W0) * ss(0.3, 0.95, (i - nS) / nT)));
    w[0] = w[1] = 9; // 村子南邊的口（x −118…−106）那一段跟越野車場的水泥路一樣寬 9 公尺（第 9 批：本來 6）：口兩邊留草地（切太快會慢下來），不要整個路口都鋪成柏油
    let bx0 = Infinity, bx1 = -Infinity, bz0 = Infinity, bz1 = -Infinity, len = 0; for (const [x, z] of pts) { bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); bz0 = Math.min(bz0, z); bz1 = Math.max(bz1, z); }
    for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    return { pts, w, wEnd, nS, len, box: [bx0 - 12, bz0 - 12, bx1 + 12, bz1 + 12] };
  })();
  const linkDist = (x, z) => { const P = LK.pts; let bd = Infinity, bi = 1; for (let i = 1; i < P.length; i++) { const d = segD2(x, z, P[i - 1][0], P[i - 1][1], P[i][0], P[i][1]); if (d < bd) { bd = d; bi = i; } } return { d: Math.sqrt(bd), w: LK.w[bi] }; };

  // ==== 山：範圍外面一圈（北邊：越野車場、賽道那邊一道矮山脊，賽車場的草地（x 1250）東邊才是高的金面山；東邊也高；南邊矮；西邊（村子那邊）照聯外道路留一個山谷）====
  // 邊外 12 公尺以內是平的（路、施工欄杆、綠籬）；高度場 hillH(x, z)：範圍裡、邊外 12 公尺 → −0.02（跟地面一樣高）
  const HM = 12;
  const RING = [BX0 - 600, BZ0 - 850, BX1 + 700, BZ1 + 600], RING_FADE = 320; // 山的格子的範圍（x0, z0, x1, z1）
  const HOME_K0 = TOWER_RAMP.R1 + 40, HOME_K1 = TOWER_RAMP.R1 + 100;
  const hillH = (x, z) => {
    const ox = x < BX0 ? BX0 - x : x > BX1 ? x - BX1 : 0, oz = z < BZ0 ? BZ0 - z : z > BZ1 ? z - BZ1 : 0; if (ox <= HM && oz <= HM) return -0.02;
    const lx = x - AX, lz = z - AZ, n = Math.sin(lx * 0.0061 + 1.3) * 0.5 + Math.sin(lx * 0.013 + lz * 0.007) * 0.3 + Math.sin(lz * 0.011 - lx * 0.004 + 2) * 0.2; // −1…1
    const rise = (d, H, k) => H * (1 - Math.exp(-Math.max(0, d - HM) / k));
    let h = 0;
    if (z < BZ0) {
      const t = clamp((z - RIDGE_Z) / (BZ0 - HM - RIDGE_Z), 0, 1); // 北：越野車場和範圍中間一道矮山脊（擋住往村子、賽道那邊看的東西）
      h = Math.max(h, 30 * (0.85 + 0.3 * n) * Math.sin(Math.PI * t) ** 0.7 * ss(-70, 10, x));
      h = Math.max(h, (rise(oz, 235, 300) * (0.82 + 0.3 * n) + 80 * Math.exp(-((lx - 900) ** 2 + (lz + 1150) ** 2) / 260 ** 2) * ss(HM, 200, oz)) * ss(1270, 1420, x)); // 賽車場的草地東邊：金面山
    }
    if (z > BZ1) h = Math.max(h, rise(oz, 70, 170) * (0.75 + 0.4 * n)); // 南：矮的
    if (x > BX1) h = Math.max(h, rise(ox, 150, 230) * (0.8 + 0.35 * n)); // 東
    if (x < BX0) h = Math.max(h, 50 * (0.8 + 0.35 * n) * (1 - Math.exp(-Math.max(0, ox - HM) / 110)) * ss(N.entP[1] + 40, N.entP[1] + 140, z)); // 西：入口南邊才有山（北邊是聯外道路、村子）
    if (x < BX0 + 40 && h > 0) { const L = linkDist(x, z); h *= ss(L.w / 2 + 30, L.w / 2 + 110, L.d); } // 聯外道路的山谷（底是平的：網格 25 公尺，三角形不要戳到路面）
    h *= ss(0, RING_FADE, x - RING[0]) * ss(0, RING_FADE, RING[2] - x) * ss(0, RING_FADE, z - RING[1]) * ss(0, RING_FADE, RING[3] - z); // 第 27 批：格子的邊慢慢低到 0（外面接 hills.js 的草地、沙灘：開得過去，不是一面斷崖）
    if (h > 0) { const d = vdEndDist(x, z); if (d < 70) h *= ss(24, 70, d); } // 第 91 批：高架橋下來那段（範圍南邊外面）：山削平（格子 25 公尺：平的範圍要大一點）
    if (h > 0) for (const q of HOME_SITES) { const d = Math.hypot(x - q.x, z - q.z); if (d < HOME_K1) h *= ss(HOME_K0, HOME_K1, d); } // 第 27 批：家（5 號在入口旁邊）四周是平的（格子 25 公尺：平的範圍要大一點，三角形才不會蓋到斜坡）
    if (typeof VD_REST !== 'undefined') { const R = VD_REST, d = Math.hypot(Math.max(R.x0 - x, 0, x - R.x1), Math.max(R.z0 - z, 0, z - R.z1)); if (d < R.blend) h = R.y + 0.02 + (h - R.y - 0.02) * ss(0, R.blend, d); } // 第 92 批：休息站的平台（山脊削平、北邊填起來；邊上 45 公尺慢慢接回原本的山）
    return h - 0.02;
  };

  // ==== 高架：捷運文湖線、國道 ====
  const CON = [204, 204, 198], MRT = [190, 140, 92];
  const portals = [];
  for (const E of N.elev) {
    let P = E.P; const mrt = E.k === 'mrt', dep = mrt ? 1.9 : 2.0, w = E.w;
    const yAt = () => E.y;
    // 範圍外面：山比橋面高的地方切掉，切口做一個隧道口（文湖線往西湖、往內湖站都鑽進山裡）
    let sA = 0, sB = 0;
    { const cum = [0]; for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
      const Lt = cum[cum.length - 1], at = (s2) => { let i = 1; while (i < P.length - 1 && cum[i] < s2) i++; const t = (s2 - cum[i - 1]) / (cum[i] - cum[i - 1] || 1); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t]; };
      let s0 = -1, s1 = -1; for (let s2 = 0; s2 <= Lt; s2 += 2) { const q = at(s2); if (inBox(q[0], q[1])) { if (s0 < 0) s0 = s2; s1 = s2; } }
      if (s0 < 0) continue;
      sA = 0; for (let s2 = s0; s2 >= 0; s2 -= 2) { const q = at(s2); if (hillH(q[0], q[1]) > E.y + 1.2) { sA = s2; break; } }
      sB = Lt; for (let s2 = s1; s2 <= Lt; s2 += 2) { const q = at(s2); if (hillH(q[0], q[1]) > E.y + 1.2) { sB = s2; break; } }
      const Q = [at(sA)]; for (let i = 1; i < P.length - 1; i++) if (cum[i] > sA + 0.5 && cum[i] < sB - 0.5) Q.push(P[i]); Q.push(at(sB));
      for (const [s2, sg] of [[sA, 1], [sB, -1]]) if (s2 > 0 && s2 < Lt) { const a = at(s2), b = at(s2 + sg * 2); portals.push({ p: a, ux: (b[0] - a[0]) / 2, uz: (b[1] - a[1]) / 2, w, y: E.y }); }
      P = Q; }
    for (let i = 1; i < P.length; i++) {
      const a = P[i - 1], c = P[i], L = Math.hypot(c[0] - a[0], c[1] - a[1]); if (L < 0.1) continue;
      const ux = (c[0] - a[0]) / L, uz = (c[1] - a[1]) / L, vx = -uz, vz = ux, ya = yAt(a), yc = yAt(c), g = bank('wall', (a[0] + c[0]) / 2, (a[1] + c[1]) / 2, TB), hw = w / 2;
      if (ya < -1 && yc < -1) continue;
      const L1 = [a[0] - vx * hw, a[1] - vz * hw], L2 = [c[0] - vx * hw, c[1] - vz * hw], R1 = [a[0] + vx * hw, a[1] + vz * hw], R2 = [c[0] + vx * hw, c[1] + vz * hw];
      quad3(g, [[L1[0], ya, L1[1]], [R1[0], ya, R1[1]], [R2[0], yc, R2[1]], [L2[0], yc, L2[1]]], [[0.3, 0.3], [0.3, 0.7], [0.7, 0.7], [0.7, 0.3]], 20, mrt ? [170, 168, 160] : [150, 152, 156]); // 上面
      wallQ(g, L2[0], L2[1], L1[0], L1[1], yc - dep, yc, 0.3, 0.7, 0.3, 0.7, 20, CON); // 左邊（從左邊看）
      // 兩邊的面：照頂點的高度（斜的）
      g.grow(8, 12); { const k = g.v; for (const [p, y] of [[L1, ya], [L2, yc]]) { g.vert(p[0], y - dep, p[1], 0.5, 0.5, 190, 190, 184, 20); g.vert(p[0], y + (mrt ? 0.9 : 1.0), p[1], 0.5, 0.5, mrt ? MRT[0] : 210, mrt ? MRT[1] : 210, mrt ? MRT[2] : 205, 20); } g.tri(k, k + 1, k + 3); g.tri(k, k + 3, k + 2); }
      { const k = g.v; for (const [p, y] of [[R1, ya], [R2, yc]]) { g.vert(p[0], y - dep, p[1], 0.5, 0.5, 190, 190, 184, 20); g.vert(p[0], y + (mrt ? 0.9 : 1.0), p[1], 0.5, 0.5, mrt ? MRT[0] : 210, mrt ? MRT[1] : 210, mrt ? MRT[2] : 205, 20); } g.tri(k, k + 2, k + 3); g.tri(k, k + 3, k + 1); }
      g.grow(4, 6); { const k = g.v; for (const [p, y] of [[L1, ya], [R1, ya], [R2, yc], [L2, yc]]) g.vert(p[0], y - dep, p[1], 0.5, 0.5, 150, 150, 146, 20); g.tri(k, k + 2, k + 1); g.tri(k, k + 3, k + 2); } // 底下
    }
    // 橋墩（帽子＋柱子）：範圍外面的不要放在聯外道路上、山裡
    for (const p of E.piers) {
      if (!inBox(p[0], p[1], -2)) { if (hillH(p[0], p[1]) > 1) continue; const L = linkDist(p[0], p[1]); if (L.d < L.w / 2 + 2) continue; }
      let bi = 1, bd = Infinity; for (let i = 1; i < P.length; i++) { const d = segD2(p[0], p[1], P[i - 1][0], P[i - 1][1], P[i][0], P[i][1]); if (d < bd) { bd = d; bi = i; } }
      if (bd > (w / 2) ** 2) continue; // 切掉的那段（山裡）
      const a = P[bi - 1], c = P[bi], rot = rotOf(c[0] - a[0], c[1] - a[1]), y = yAt(p) - dep; if (y < 1.5) continue;
      const g = bank('wall', p[0], p[1], TB), cw = mrt ? 0.9 : 1.1;
      boxG(g, p[0], p[1], cw, cw, rot, 0, y - 1, CON, 20, false);
      boxG(g, p[0], p[1], 1.1, w / 2 - 0.6, rot, y - 1.2, y, shade(CON, 0.95), 20, false);
      colliders.push({ t: 'box', x: p[0], z: p[1], hx: cw, hz: cw, rot, h: y, noCrush: true }); // noCrush：第 9 批（捷運的橋墩，越野車也輾不到）
    }
  }
  for (const t of portals) { // 隧道口：橋面切口一道水泥牆（上面再高一點，下面埋進山裡）、中間黑黑的洞
    const g = bank('wall', t.p[0], t.p[1], TB), rot = rotOf(t.ux, t.uz), vx = -t.uz, vz = t.ux;
    boxG(g, t.p[0] - t.ux * 0.6, t.p[1] - t.uz * 0.6, 0.6, t.w / 2 + 2.2, rot, t.y - 4, t.y + 5.4, shade(CON, 0.92), 20);
    const x = t.p[0] - t.ux * 1.25, z = t.p[1] - t.uz * 1.25, hw = t.w / 2 - 0.4; g.grow(4, 6); const k = g.v;
    for (const [s2, yy] of [[-1, t.y], [1, t.y], [1, t.y + 4.2], [-1, t.y + 4.2]]) g.vert(x + vx * hw * s2, yy, z + vz * hw * s2, 0.5, 0.5, 28, 30, 32, 20);
    g.tri(k, k + 1, k + 2); g.tri(k, k + 2, k + 3); g.tri(k, k + 2, k + 1); g.tri(k, k + 3, k + 2);
  }
  // 路口（三條路以上）附近：jR＋2 公尺以內（轉彎會切過去的地方）
  function nearJunction(x, z) { for (let i = 0; i < deg.length; i++) if (deg[i] >= 3) { const dx = nx(i) - x, dz = nz(i) - z, r = jR[i] + 2; if (dx * dx + dz * dz < r * r) return true; } return false; }
  // ---- 車站（高架的站房）＋站的柱子：照參考照片（港墘站-1、-4、-5、-6、-7：白色站體、綠色玻璃帷幕、兩片灰色波浪屋頂、橘色鋼柱和拱、月台門）----
  const roadAt = mkRoadGrid();
  const ORA = col255('#e2661f'), MET = [150, 156, 162], GLS = [255, 255, 255];
  for (const s of N.stations) {
    const [x, z] = s.p, ux = Math.cos(s.ang), uz = Math.sin(s.ang), vx = -uz, vz = ux, rot = rotOf(ux, uz), hl = s.len / 2, hw = s.w / 2, g = bank('wall', x, z, TB);
    if (NH_MRT_V2) {
      if (s.nm === '港墘') {
        // 隔音牆從實際站房的兩端開始，跟著月台往文德偏。
        const { west, east } = GQ_SPAN, off = (east + west) / 2;
        soundWalls(x + ux * off, z + uz * off, (east - west) / 2);
      } else soundWalls(x, z, hl);
      continue;
    }
    const y0 = 8.6, yg = 15.2, P = [[x - ux * hl - vx * hw, z - uz * hl - vz * hw], [x + ux * hl - vx * hw, z + uz * hl - vz * hw], [x + ux * hl + vx * hw, z + uz * hl + vz * hw], [x - ux * hl + vx * hw, z - uz * hl + vz * hw]];
    quad3(g, [[P[0][0], y0, P[0][1]], [P[1][0], y0, P[1][1]], [P[2][0], y0, P[2][1]], [P[3][0], y0, P[3][1]]], [[0.3, 0.3], [0.3, 0.7], [0.7, 0.7], [0.7, 0.3]], 20, [176, 176, 170]); // 底下
    quad3(g, [[P[3][0], y0 + 0.5, P[3][1]], [P[2][0], y0 + 0.5, P[2][1]], [P[1][0], y0 + 0.5, P[1][1]], [P[0][0], y0 + 0.5, P[0][1]]], [[0, 0], [0, hl / 3], [hw / 3, hl / 3], [hw / 3, 0]], 18, [222, 216, 202]); // 月台地板（米色磁磚）
    // 兩邊：下面月台門（白）、上面綠色的玻璃帷幕
    for (let i = 0; i < 4; i++) { const a = P[i], c = P[(i + 1) % 4], L = Math.hypot(c[0] - a[0], c[1] - a[1]);
      wallQ(g, a[0], a[1], c[0], c[1], y0 + 0.5, y0 + 2.4, 0, L / 6, 0, 1, 20, [238, 238, 234]); // 月台門
      wallQ(g, a[0], a[1], c[0], c[1], y0 + 2.4, yg, 0, L / 6, 0, 1, 21, GLS); }
    // 橘色的鋼柱（兩排）＋上面的橫樑、拱的托架
    for (const sd of [-1, 1]) for (let t = -hl + 7; t <= hl - 7; t += 13) {
      const px = x + ux * t + vx * sd * (hw - 1.1), pz = z + uz * t + vz * sd * (hw - 1.1);
      boxG(g, px, pz, 0.42, 0.42, rot, y0 + 0.5, yg + 2.4, ORA, 20, false);
      for (let k2 = 0; k2 < 3; k2++) { const d = 0.6 + k2 * 0.6, yb = yg + 2.4 - 0.55 - k2 * 0.55; boxG(g, px - vx * sd * d, pz - vz * sd * d, 0.3, 0.3 + d / 2, rot, yb, yb + 0.5, ORA, 20, false); } // 樹狀的斜撐
    }
    for (let t = -hl + 7; t <= hl - 7; t += 13) boxG(g, x + ux * t, z + uz * t, 0.3, hw - 0.9, rot, yg + 2.0, yg + 2.4, shade(ORA, 0.92), 20, false); // 橫樑
    // 中間的站房（兩層：下面玻璃、上面白牆）
    const cl = 14, cw = hw + 1.4;
    for (const [i0, y1a, y2a, cell, cc] of [[0, yg, yg + 3.4, 21, GLS], [0, yg + 3.4, yg + 6.2, 20, [242, 242, 238]]]) {
      const Q = [[x - ux * cl - vx * cw, z - uz * cl - vz * cw], [x + ux * cl - vx * cw, z + uz * cl - vz * cw], [x + ux * cl + vx * cw, z + uz * cl + vz * cw], [x - ux * cl + vx * cw, z - uz * cl + vz * cw]];
      for (let i = 0; i < 4; i++) { const a = Q[i], c = Q[(i + 1) % 4], L = Math.hypot(c[0] - a[0], c[1] - a[1]); wallQ(g, a[0], a[1], c[0], c[1], y1a, y2a, 0, L / 6, 0, 1, cell, cc); }
    }
    // 兩片波浪屋頂（彎的金屬板，往外挑出去）：每一邊 4 段
    for (const sd of [-1, 1]) {
      const n = 4, pts = [];
      for (let i = 0; i <= n; i++) { const u = i / n, off = sd * (hw + 3) * (1 - u), yy = yg + 5.6 + 2.6 * Math.sin(u * Math.PI * 0.5) - 1.2 * u * u; pts.push([off, yy]); }
      for (let i = 1; i <= n; i++) { const [o0, y1b] = pts[i - 1], [o1, y2b] = pts[i];
        const A = [x - ux * (hl + 2) + vx * o0, z - uz * (hl + 2) + vz * o0], B = [x + ux * (hl + 2) + vx * o0, z + uz * (hl + 2) + vz * o0];
        const C2 = [x + ux * (hl + 2) + vx * o1, z + uz * (hl + 2) + vz * o1], Dd = [x - ux * (hl + 2) + vx * o1, z - uz * (hl + 2) + vz * o1];
        quad3(g, [[A[0], y1b, A[1]], [B[0], y1b, B[1]], [C2[0], y2b, C2[1]], [Dd[0], y2b, Dd[1]]], [[0.3, 0.3], [0.3, 0.7], [0.7, 0.7], [0.7, 0.3]], 20, shade(MET, sd > 0 ? 1.04 : 0.96));
        quad3(g, [[Dd[0], y2b, Dd[1]], [C2[0], y2b, C2[1]], [B[0], y1b, B[1]], [A[0], y1b, A[1]]], [[0.3, 0.3], [0.3, 0.7], [0.7, 0.7], [0.7, 0.3]], 20, shade(MET, 0.8));
      }
    }
    // 柱子：兩排，路面上不放
    for (const sd of [-1, 1]) for (let t = -hl + 6; t <= hl - 6; t += 14) {
      const px = x + ux * t + vx * sd * (hw - 2), pz = z + uz * t + vz * sd * (hw - 2), rr = roadAt(px, pz); if (rr && rr.d < rr.r.w / 2 + rr.r.sw + 0.4) continue; // 車道、人行道上不放
      if (nearJunction(px, pz)) continue; // 路口轉彎的地方也不放
      boxG(g, px, pz, 0.7, 0.7, rot, 0, y0, CON, 20, false); colliders.push({ t: 'box', x: px, z: pz, hx: 0.7, hz: 0.7, rot, h: y0, noCrush: true });
    }
    soundWalls(x, z, hl);
  }
  // 軌道兩邊：淺綠色的隔音牆（站前後各 130 公尺）
  function soundWalls(x, z, hl) {
    const mrt = N.elev.find((e) => e.k === 'mrt');
    if (mrt) for (let i = 1; i < mrt.P.length; i++) {
      const a = mrt.P[i - 1], b = mrt.P[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.5) continue;
      const n = Math.ceil(L / 8);
      for (let j = 0; j < n; j++) {
        const t = (j + 0.5) / n, mx = a[0] + (b[0] - a[0]) * t, mz = a[1] + (b[1] - a[1]) * t, d = Math.hypot(mx - x, mz - z);
        if (d > 130 || d < hl + 2) continue;
        const ex = (b[0] - a[0]) / L, ez = (b[1] - a[1]) / L, ox = -ez, oz = ex, gg = bank('wall', mx, mz, TB);
        for (const sd of [-1, 1]) boxG(gg, mx + ox * sd * (mrt.w / 2 - 0.2), mz + oz * sd * (mrt.w / 2 - 0.2), L / n / 2, 0.08, rotOf(ex, ez), mrt.y + 0.9, mrt.y + 2.5, col255('#a9cf4e'), 20, false);
      }
    }
  }
  // 捷運出入口：港墘站的照參考照片（港墘站-2：灰色鋁板的罩子、花崗岩的台座、金色的站名牌）；別站的是玻璃的小房子
  const gq = N.stations.find((s2) => s2.nm === '港墘');
  if (!NH_MRT_V2) for (const e of N.entr) {
    const [x, z] = e.p, g = bank('wall', x, z, TB), ux = Math.cos(e.ang), uz = Math.sin(e.ang), rot = rotOf(ux, uz), near = gq && Math.hypot(x - gq.p[0], z - gq.p[1]) < 130;
    if (near) {
      boxG(g, x, z, 4.0, 2.2, rot, 0, 0.5, [176, 170, 160], 20, false); // 花崗岩台座
      const Q = boxG(g, x, z, 3.7, 2.0, rot, 0.5, 3.6, [196, 200, 204], 20, false); // 鋁板的罩子
      quad3(g, [[Q[0][0], 3.9, Q[0][1]], [Q[3][0], 3.9, Q[3][1]], [Q[2][0], 3.9, Q[2][1]], [Q[1][0], 3.9, Q[1][1]]], [[0.3, 0.3], [0.3, 0.7], [0.7, 0.7], [0.7, 0.3]], 20, [150, 156, 160]);
      for (let i = 0; i < 4; i++) { const a = Q[i], c = Q[(i + 1) % 4]; wallQ(g, a[0], a[1], c[0], c[1], 3.6, 3.9, 0.3, 0.7, 0.3, 0.7, 20, [168, 172, 176]); }
      colliders.push({ t: 'box', x, z, hx: 4.0, hz: 2.2, rot, h: 3.9, noCrush: true }); // 捷運站的出入口（第 9 批：不輾）
    } else {
      const Q = boxG(g, x, z, 3.8, 1.9, rot, 0, 3.4, [255, 255, 255], 21, false);
      quad3(g, [[Q[0][0], 3.6, Q[0][1]], [Q[3][0], 3.6, Q[3][1]], [Q[2][0], 3.6, Q[2][1]], [Q[1][0], 3.6, Q[1][1]]], [[0.3, 0.3], [0.3, 0.7], [0.7, 0.7], [0.7, 0.3]], 20, [120, 128, 136]);
      colliders.push({ t: 'box', x, z, hx: 3.8, hz: 1.9, rot, h: 3.5, noCrush: true });
    }
  }

  // ==== 路網（路由、地面種類、小地圖都用）====
  function mkRoadGrid() { // 15 公尺一格：每一格經過的路段；roadAt(x, z) → 最近的 { r, k, d }
    const G = 15, grid = new Map(), key = (i, j) => i * 73856093 + j;
    N.roads.forEach((r, ri) => { for (let k = 1; k < r.n.length; k++) { const a = r.n[k - 1], b = r.n[k], m = r.w / 2 + r.sw + 1; for (let i = Math.floor((Math.min(nx(a), nx(b)) - m) / G); i <= Math.floor((Math.max(nx(a), nx(b)) + m) / G); i++) for (let j = Math.floor((Math.min(nz(a), nz(b)) - m) / G); j <= Math.floor((Math.max(nz(a), nz(b)) + m) / G); j++) { const kk = key(i, j); let L = grid.get(kk); if (!L) grid.set(kk, (L = [])); L.push(ri, k); } } });
    const out = { r: null, k: 0, d: 0 };
    return (x, z) => {
      const L = grid.get(key(Math.floor(x / G), Math.floor(z / G))); if (!L) return null; let best = Infinity, br = -1, bk = 0;
      for (let i = 0; i < L.length; i += 2) { const r = N.roads[L[i]], k = L[i + 1], a = r.n[k - 1], b = r.n[k], d = Math.sqrt(segD2(x, z, nx(a), nz(a), nx(b), nz(b))) - r.w / 2; if (d < best) { best = d; br = L[i]; bk = k; } }
      if (br < 0) return null; out.r = N.roads[br]; out.k = bk; out.d = best + out.r.w / 2; return out;
    };
  }


  // ==== 路面：柏油、人行道、標線 ====
  const ASPH = [255, 255, 255], ASPH2 = [236, 236, 240];
  function strip(gk, P, W, y, c, uvS, sizeKey) { // 一條（每段一個長方形，轉角補一個圓）
    for (let i = 1; i < P.length; i++) {
      const a = P[i - 1], b = P[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.01) continue;
      const w0 = (Array.isArray(W) ? W[i - 1] : W) / 2, w1 = (Array.isArray(W) ? W[i] : W) / 2, vx = -(b[1] - a[1]) / L, vz = (b[0] - a[0]) / L, g = bank(gk, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, sizeKey);
      g.grow(4, 6); const k = g.v;
      for (const [x, z] of [[a[0] - vx * w0, a[1] - vz * w0], [b[0] - vx * w1, b[1] - vz * w1], [b[0] + vx * w1, b[1] + vz * w1], [a[0] + vx * w0, a[1] + vz * w0]]) g.vert(x, y, z, x / uvS, -z / uvS, c[0], c[1], c[2], 0);
      g.tri(k, k + 2, k + 1); g.tri(k, k + 3, k + 2);
    }
  }
  function disc(gk, x, z, r, y, c, uvS, seg = 12) { const g = bank(gk, x, z, TG); g.grow(seg + 1, seg * 3); const k = g.v; g.vert(x, y, z, x / uvS, -z / uvS, c[0], c[1], c[2], 0); for (let i = 0; i < seg; i++) { const a = (i / seg) * TAU, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; g.vert(px, y, pz, px / uvS, -pz / uvS, c[0], c[1], c[2], 0); } for (let i = 0; i < seg; i++) g.tri(k, k + 1 + ((i + 1) % seg), k + 1 + i); }
  // 折線外側的扇形柏油。兩條線段只補夾角，不必在每個取樣點疊一整個圓。
  function asphaltFan(center,a,b,c) {
    const [x,z]=center, g=bank('road',x,z,TG);
    const cross=(a[0]-x)*(b[1]-z)-(b[0]-x)*(a[1]-z);
    g.grow(3,3);
    const k=g.v;
    for (const [u,v] of [center,a,b]) g.vert(u,.03,v,u/8,-v/8,c[0],c[1],c[2],0);
    if (cross<0) g.tri(k,k+1,k+2); else g.tri(k,k+2,k+1);
  }
  function outsideBend(P,i,r,c) {
    const p=P[i], a=roadDir(P[i-1],p), b=roadDir(p,P[i+1]);
    const angle=Math.atan2(a[0]*b[1]-a[1]*b[0],a[0]*b[0]+a[1]*b[1]);
    if (Math.abs(angle)<1e-6) return;
    const start=Math.atan2(a[1],a[0])-Math.sign(angle)*Math.PI/2;
    const n=Math.ceil(Math.abs(angle)/.095);
    let prev;
    for (let j=0;j<=n;j++) {
      const t=start+angle*j/n, q=[p[0]+r*Math.cos(t),p[1]+r*Math.sin(t)];
      if (j) asphaltFan(p,prev,q,c);
      prev=q;
    }
  }
  const rpts = (r) => r.n.map((i) => [nx(i), nz(i)]);
  for (const r of N.roads) {
    const P = rpts(r), cA = r.cls <= 2 ? ASPH : ASPH2;
    strip('road', P, r.w, 0.03, cA, 8, TG);
    for (let i=0;i<r.n.length;i++) {
      const ni=r.n[i];
      if (deg[ni]>=3) disc('road',...P[i],Math.max(r.w/2,jR[ni]-r.sw*.6),.03,cA,8,24);
      else if (i>0 && i<P.length-1) outsideBend(P,i,r.w/2,cA);
      else if (deg[ni]===2) disc('road',...P[i],r.w/2,.03,cA,8,32);
    }
    if (r.sw > 0) { strip('walk', P, r.w + 2 * r.sw, 0.022, WHITE, 2, TG); for (const ni of r.n) disc('walk', nx(ni), nz(ni), r.w / 2 + r.sw, 0.022, WHITE, 2, 12); }
  }
  // 聯外道路（柏油、兩邊護欄）
  const LKP = [[LINK_J[0], 110], ...LK.pts.slice(1)]; // 越野車場的水泥路（寬 6、z 109 以北轉東）那段不疊：z 110 以南才鋪；接口那塊低一點點（水泥路蓋在上面）
  strip('road', LKP, [LK.w[0], ...LK.w.slice(1)], 0.03, ASPH, 8, TG); strip('road', [LINK_J, [LINK_J[0], 111]], [LK.w[0], LK.w[0]], 0.008, ASPH, 8, TG);
  // 補聯外道路每個轉角外側的柏油，避免彎道上的白線底下露出草地。
  for (let i=1; i<LKP.length-1; i++) outsideBend(LKP,i,LK.w[i]/2,ASPH);
  // ---- 標線 ----
  const YEL = col255('#f2c230'), WHT = [242, 242, 238], RED = [200, 40, 32];
  function paintPath(path,w,y,c,dash=0,gap=0,phase=0,paving=null) {
    nhRoadStroke(path,w,dash,gap,phase,(a,b,d,e) => {
      const g=bank('paint',(a[0]+b[0])/2,(a[1]+b[1])/2,TG);
      g.grow(4,6);
      const k=g.v;
      for (const [x,z] of [a,b,d,e]) g.vert(x,y,z,0,0,c[0],c[1],c[2],0);
      g.tri(k,k+2,k+1); g.tri(k,k+3,k+2);
    },paving && ((i,a,b)=>asphaltFan(path[i],a,b,paving))); // 內彎切圓後白線下方也要有柏油
  }
  function line(P,off,w,y,c,dash,gap,t0,t1) {
    paintPath(roadSlice(P,off,t0,t1),w,y,c,dash,gap,t0);
  }
  // 同一條街可能拆成好幾條 way。只合併二岔接點，真正的路口保留停止線和開口。
  const edges=[], ends=new Map();
  function edgePair(P,ia,ib,d,w,c,t0,t1,paving) {
    const edge={path:roadSlice(P,d,t0,t1),ia,ib,w,c,paving};
    if (edge.path.length<2) return;
    edges.push(edge);
    for (const id of [ia,ib]) if (deg[id]===2) {
      if (!ends.has(id)) ends.set(id,[]);
      ends.get(id).push(edge);
    }
  }
  function paintEdges() {
    for (const e of edges) {
      if (e.used) continue;
      e.used=true;
      const path=e.path;
      for (let id of [e.ib,e.ia]) {
        while (ends.has(id)) {
          const next=ends.get(id).find(q=>!q.used && q.c===e.c);
          if (!next) break;
          next.used=true;
          const q=next.path;
          if (next.ib===id) q.reverse();
          id=next.ia===id ? next.ib : next.ia;
          // 寬窄路銜接時在寬的一側漸縮，接點不伸出窄路。
          const a=path[path.length-1], b=q[0], diff=a[2]-b[2];
          if (diff) {
            const [dx,dz,len]=roadDir(a,diff>0 ? path[path.length-2] : q[1]);
            const l=Math.min(len*.65,Math.max(3,Math.abs(diff)*2.5));
            const taper=[a[0]+dx*l,a[1]+dz*l,Math.max(a[2],b[2])];
            if (diff>0) path.splice(path.length-1,0,taper);
            else q.splice(1,0,taper);
            a[2]=Math.min(a[2],b[2]);
          }
          path.push(...q.slice(1));
        }
        path.reverse();
      }
      paintPath(path,e.w,.05,e.c,0,0,0,e.paving);
      paintPath(path.map(([x,z,d])=>[x,z,-d]),e.w,.05,e.c,0,0,0,e.paving);
    }
  }
  const plen = (P) => { let L = 0; for (let i = 1; i < P.length; i++) L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return L; };
  N.roads.forEach((r, ri) => {
    const P = rpts(r), L = plen(P), ia = r.n[0], ib = r.n[r.n.length - 1];
    const t0 = deg[ia] >= 3 ? jR[ia] + 1.5 : 0, t1 = L - (deg[ib] >= 3 ? jR[ib] + 1.5 : 0); if (t1 - t0 < 3) return;
    const y = 0.05, hw = r.w / 2, w0 = r.w / (D.wide || 1); // 第 9 批：標線照原本的路寬（車道數一樣、每條變寬）
    if (!r.ow) {
      if (w0 >= 8.5) { line(P, -0.13, 0.13, y, YEL, 0, 0, t0, t1); line(P, 0.13, 0.13, y, YEL, 0, 0, t0, t1); }
      else if (w0 >= 6.4) line(P, 0, 0.12, y, YEL, 4, 6, t0, t1);
      const lanes = Math.floor((w0 / 2 - 0.5) / 3.1); for (let k = 1; k < lanes; k++) for (const s of [-1, 1]) line(P, s * k * (hw / lanes), 0.12, y, WHT, 4, 6, t0, t1);
    } else { const lanes = Math.max(1, Math.floor((w0 - 0.6) / 3.1)); for (let k = 1; k < lanes; k++) line(P, -hw + (k * r.w) / lanes, 0.12, y, WHT, 4, 6, t0, t1); }
    if (r.cls <= 3) edgePair(P,ia,ib,hw-.3,.15,WHT,t0,t1,r.cls<=2 ? ASPH : ASPH2);
    else if (w0 >= 4.5 && hh(ri,1)<.55) edgePair(P,ia,ib,hw-.25,.12,hh(ri,2)<.7 ? RED : YEL,t0,t1,ASPH2);
    // 停止線（大路口前面，自己這個方向那半邊）
    if (r.cls <= 3) for (const [end, ni] of [[1, ib], [0, ia]]) {
      if (deg[ni] < 3) continue; if (r.ow === 1 && !end) continue; if (r.ow === -1 && end) continue;
      const s = end ? t1 - 0.4 : t0 + 0.4, from = r.ow ? -hw + 0.3 : end ? 0.2 : -hw + 0.3, to = r.ow ? hw - 0.3 : end ? hw - 0.3 : -0.2; // 往右開的那邊：從終點看是右邊
      const lo = end ? from : -to, hi = end ? to : -from; line(P, (lo + hi) / 2, hi - lo, y, WHT, 0, 0, s - 0.25, s + 0.25);
    }
  });
  paintEdges();
  // 江南街兩處巷口的黃網線，行穿線留在網線外。
  for(const [x,z,ang] of [[580,1415.4,-.56],[625,1386.8,-.68]]) {
    const c=Math.cos(ang), s=Math.sin(ang);
    const point=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
    const stripe=(a,b)=>line([a,b],0,.105,.054,YEL,0,0,0,20);
    for(const side of [-1,1]) {
      stripe(point(-5,5*side),point(5,5*side));
      stripe(point(5*side,-5),point(5*side,5));
      for(let k=-6;k<=6;k+=3) {
        const a=Math.max(-5,-5-k), b=Math.min(5,5-k);
        stripe(point(a,side*(a+k)),point(b,side*(b+k)));
      }
      N.cross.push({p:point(side*7.7,0),ang,w:10.2,jn:true});
    }
  }
  // 聯外道路的標線
  {
    const L=plen(LKP);
    for (const side of [-1,1]) {
      line(LKP,side*.13,.13,.05,YEL,0,0,6,L-20);
      paintPath(roadSlice(LKP,LK.w.map(w=>side*(w/2-.3)),6,L),.15,.05,WHT,0,0,0,ASPH);
    }
  }
  // 斑馬線
  for (const c of N.cross) {
    const ux = Math.cos(c.ang), uz = Math.sin(c.ang), vx = -uz, vz = ux, n = Math.max(3, Math.floor((c.w - 0.6) / 1.0)), g = bank('paint', c.p[0], c.p[1], TG);
    for (let i = 0; i < n; i++) { const off = -c.w / 2 + 0.5 + (i + 0.5) * ((c.w - 1) / n), x = c.p[0] + vx * off, z = c.p[1] + vz * off; g.grow(4, 6); const k = g.v;
      for (const [a, b] of [[-1.8, -0.22], [1.8, -0.22], [1.8, 0.22], [-1.8, 0.22]]) g.vert(x + ux * a + vx * b, 0.052, z + uz * a + vz * b, 0, 0, 240, 240, 236, 0);
      g.tri(k, k + 2, k + 1); g.tri(k, k + 3, k + 2); }
  }

  // ==== 地面：範圍裡水泥地（50 公尺一格）、邊外 12 公尺一圈草地（再外面是山的網格，接得剛好）====
  {
    const CC = [196, 192, 184], GR = col255('#8d9a6b');
    const xs = [BX0 - HM], zs = [BZ0 - HM]; for (let x = BX0; x < BX1; x += 50) xs.push(x); xs.push(BX1, BX1 + HM); for (let z = BZ0; z < BZ1; z += 50) zs.push(z); zs.push(BZ1, BZ1 + HM);
    for (let i = 1; i < xs.length; i++) for (let j = 1; j < zs.length; j++) {
      const x0 = xs[i - 1], x1 = xs[i], z0 = zs[j - 1], z1 = zs[j], mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, c = inBox(mx, mz) ? CC : GR;
      if (x1 - x0 < 0.01 || z1 - z0 < 0.01) continue;
      const g = bank('ground', mx, mz, TG); g.grow(4, 6); const k = g.v;
      for (const [x, z] of [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]) g.vert(x, -0.02, z, x / 4, -z / 4, c[0], c[1], c[2], 0);
      g.tri(k, k + 3, k + 2); g.tri(k, k + 2, k + 1);
    }
  }
  // 公園、學校、球場、水池⋯（地上的多邊形）
  const areaOut = (a) => a.P.some((p) => p[0] < RING[0] || p[0] > RING[2] || p[1] < RING[1] || p[1] > RING[3]);
  const AC = { park: col255('#7fa35c'), school: [214, 206, 188], pitch: col255('#5f9a48'), track: col255('#b55a40'), court: col255('#4c8a78'), water: col255('#5b8fbf'), play: col255('#cbb48c'), parking: [150, 152, 156], plaza: [214, 208, 196], site: col255('#a48e6c') };
  const AY = { school: 0.006, park: 0.008, parking: 0.009, plaza: 0.009, site: 0.008, pitch: 0.011, play: 0.011, court: 0.012, track: 0.012, water: 0.013 };
  const LMSKIP = []; // 地標自己畫的那幾塊（碧湖的湖、國小的操場、游泳池⋯）：一般的地面不要再鋪一次（高度差幾公釐會閃）
  for (const L of Object.values(N.lm || {})) for (const [k, P] of Object.entries(L)) { if (k === 'nm' || k === 'sign' || k === 'p' || k === 'bridge' || k === 'passage' || k.startsWith('walk')) continue; let x = 0, z = 0; for (const q of P) { x += q[0]; z += q[1]; } LMSKIP.push([x / P.length, z / P.length]); }
  for (const a of N.areas.slice().sort((p, q) => (AY[p.t] || 0) - (AY[q.t] || 0))) { let cx = 0, cz = 0; for (const p of a.P) { cx += p[0]; cz += p[1]; } cx /= a.P.length; cz /= a.P.length;
    // 內湖高工改由站區畫校地與球場，避免舊跑道的深度偏移蓋住分道線。
    if (schoolGround.length && mrtHits(schoolGround, [[cx,cz]])) continue;
    if (areaOut(a)) continue; // 第 27 批：跑出山的格子外面的（河濱公園一路到 x −2664）：外面是海，不鋪
    if (LMSKIP.some((q) => Math.hypot(q[0] - cx, q[1] - cz) < 2.5)) continue;
    flatPoly(bank('area', cx, cz, TG), a.outline || a.P, a.outline ? 0.15 : AY[a.t] || 0.01, 4, AC[a.t] || WHITE); }

  // ==== 山的網格：x 西邊 600、東邊 700 公尺外，z 北邊 850、南邊 600 公尺外；格線對齊「邊外 12 公尺」那一圈（裡面不要）；
  //      世界本來的草地上（worldGround）平的格子不畫（草地已經有了），山腳平的點壓低 6 公分（草地蓋過去，不會閃）====
  let hillTris = 0, hillMesh;
  const RG = { xs: null, zs: null, Y: null }; // 第 27 批：山的格子（高度跟畫出來的三角形一樣：hills.js 拿去當開得上去的地形）
  {
    const S = 25, axis = (a, b, c, d) => { const o = []; const n1 = Math.max(1, Math.round((b - a) / S)); for (let i = 0; i < n1; i++) o.push(a + ((b - a) * i) / n1); const n2 = Math.max(1, Math.round((c - b) / S)); for (let i = 0; i < n2; i++) o.push(b + ((c - b) * i) / n2); const n3 = Math.max(1, Math.round((d - c) / S)); for (let i = 0; i <= n3; i++) o.push(c + ((d - c) * i) / n3); return o; };
    let xs = axis(RING[0], BX0 - HM, BX1 + HM, RING[2]), zs = axis(RING[1], BZ0 - HM, BZ1 + HM, RING[3]);
    if (typeof VD_REST !== 'undefined') { const R = VD_REST, add = (a, v) => { a = a.filter((q) => Math.abs(q - v) > 6); a.push(v); return a.sort((p, q) => p - q); }; for (const v of [R.x0, R.x1, R.x0 - 20, R.x1 + 20]) xs = add(xs, v); for (const v of [R.z0, R.z1, R.z0 - 20]) zs = add(zs, v); } // 第 92 批：休息站平台的邊剛好是格子線（裡面整片是平的）
    const nI = xs.length, nJ = zs.length;
    RG.xs = Float64Array.from(xs); RG.zs = Float64Array.from(zs); RG.Y = new Float32Array(nI * nJ);
    const g = new Geo(false), R2 = rng(5), G1 = col255('#55703f'), G2 = col255('#6f8a4a'), G3 = col255('#7d8f62'), GF = col255('#8d9a6b');
    const idx = new Int32Array(nI * nJ);
    for (let j = 0; j < nJ; j++) for (let i = 0; i < nI; i++) {
      const x = xs[i], z = zs[j], h = hillH(x, z), t = clamp(h / 220, 0, 1), r = R2(), f = ss(0, 6, h); // 山腳：跟草地一樣的顏色
      const c = [G1[0] + (G3[0] - G1[0]) * t + (G2[0] - G1[0]) * r * 0.5, G1[1] + (G3[1] - G1[1]) * t + (G2[1] - G1[1]) * r * 0.5, G1[2] + (G3[2] - G1[2]) * t];
      const y = h <= 0 && worldGround(x, z) && !inBox(x, z, -HM - 0.5) ? -0.06 : h;
      g.grow(1, 0); idx[j * nI + i] = g.vert(x, y, z, 0, 0, GF[0] + (c[0] - GF[0]) * f, GF[1] + (c[1] - GF[1]) * f, GF[2] + (c[2] - GF[2]) * f, 0); RG.Y[j * nI + i] = y;
    }
    for (let j = 0; j < nJ - 1; j++) for (let i = 0; i < nI - 1; i++) {
      const mx = (xs[i] + xs[i + 1]) / 2, mz = (zs[j] + zs[j + 1]) / 2; if (mx > BX0 - HM && mx < BX1 + HM && mz > BZ0 - HM && mz < BZ1 + HM) continue; // 範圍裡（地面自己鋪）
      const a = idx[j * nI + i], b = idx[j * nI + i + 1], c = idx[(j + 1) * nI + i + 1], d = idx[(j + 1) * nI + i];
      if (worldGround(mx, mz) && Math.max(g.p[a * 3 + 1], g.p[b * 3 + 1], g.p[c * 3 + 1], g.p[d * 3 + 1]) < 0.05) continue; // 世界的草地上平的：不用畫
      g.grow(0, 6); g.tri(a, d, c); g.tri(a, c, b); hillTris += 2;
    }
    hillMesh = new THREE.Mesh(g.geometry(), mats.hill); hillMesh.name = 'nh-hill'; hillMesh.matrixAutoUpdate = false;
  }
  // 第 27 批：山的格子的高度、法線（三角形：對角線 00–11，跟上面 g.tri(a, d, c)、g.tri(a, c, b) 一樣）；範圍裡（邊外 12 公尺以內）沒有山：−Infinity
  const rseg = (a, v) => { let lo = 0, hi = a.length - 2; if (v <= a[0]) return 0; if (v >= a[hi]) return hi; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (a[m] <= v) lo = m; else hi = m - 1; } return lo; };
  const ringIn = (x, z) => x >= RING[0] && x <= RING[2] && z >= RING[1] && z <= RING[3] && !(x > BX0 - HM && x < BX1 + HM && z > BZ0 - HM && z < BZ1 + HM);
  const ringAt = (x, z) => {
    if (!ringIn(x, z)) return -Infinity;
    const xs = RG.xs, zs = RG.zs, W1 = xs.length, i = rseg(xs, x), j = rseg(zs, z), u = (x - xs[i]) / (xs[i + 1] - xs[i]), v = (z - zs[j]) / (zs[j + 1] - zs[j]), k = j * W1 + i, Y = RG.Y;
    const h00 = Y[k], h10 = Y[k + 1], h01 = Y[k + W1], h11 = Y[k + W1 + 1];
    return u >= v ? h00 + u * (h10 - h00) + v * (h11 - h10) : h00 + u * (h11 - h01) + v * (h01 - h00);
  };
  const ringN = (x, z, out) => {
    const xs = RG.xs, zs = RG.zs, W1 = xs.length, i = rseg(xs, x), j = rseg(zs, z), dx = xs[i + 1] - xs[i], dz = zs[j + 1] - zs[j], u = (x - xs[i]) / dx, v = (z - zs[j]) / dz, k = j * W1 + i, Y = RG.Y;
    const h00 = Y[k], h10 = Y[k + 1], h01 = Y[k + W1], h11 = Y[k + W1 + 1];
    const gx = (u >= v ? h10 - h00 : h11 - h01) / dx, gz = (u >= v ? h11 - h10 : h01 - h00) / dz, l = Math.sqrt(gx * gx + gz * gz + 1);
    out[0] = -gx / l; out[1] = 1 / l; out[2] = -gz / l; return out;
  };
  // 範圍的邊：一圈綠籬（矮）＋碰撞；路開出去的地方空著（施工欄杆擋）、西邊的入口（聯外道路）開口
  {
    const E = N.entP, half = LK.wEnd / 2 + 3, C = [[BX0, BZ0], [BX1, BZ0], [BX1, BZ1], [BX0, BZ1]];
    for (let s2 = 0; s2 < 4; s2++) {
      const A = C[s2], B = C[(s2 + 1) % 4], L = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.ceil(L / 8), rot = rotOf(B[0] - A[0], B[1] - A[1]);
      for (let i = 0; i < n; i++) {
        const m = [A[0] + ((B[0] - A[0]) * (i + 0.5)) / n, A[1] + ((B[1] - A[1]) * (i + 0.5)) / n], l = L / n;
        if (Math.hypot(m[0] - E[0], m[1] - E[1]) < half) continue;
        const rr = roadAt(m[0], m[1]); if (rr && rr.d < rr.r.w / 2 + rr.r.sw + l / 2 + 0.5) continue;
        boxG(bank('wall', m[0], m[1], TB), m[0], m[1], l / 2 + 0.05, 0.45, rot, 0, 1.25, col255('#3f6b35'), 20);
        colliders.push({ t: 'box', x: m[0], z: m[1], hx: l / 2 + 0.3, hz: 0.6, rot, h: 1.3 });
      }
    }
  }
  // 聯外道路的護欄（兩邊）
  {
    const P = LK.pts, gaps = HOME_SITES.map((_, n) => homeFront(n, HOME_SITES[n].apron)).filter((g) => linkDist(g[0], g[1]).d < 15); // 第 21 批：家（4、5 號）的門口：護欄開一個 20 公尺的口
    const rail = (A, B, post) => {
      const m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], rot = rotOf(B[0] - A[0], B[1] - A[1]), l = Math.hypot(B[0] - A[0], B[1] - A[1]);
      boxG(bank('wall', m[0], m[1], TB), m[0], m[1], l / 2 + 0.02, 0.12, rot, 0.35, 0.85, [214, 218, 222], 20);
      if (post) boxG(bank('wall', A[0], A[1], TB), A[0], A[1], 0.08, 0.08, rot, 0, 0.85, [170, 172, 176], 20, false);
      colliders.push({ t: 'box', x: m[0], z: m[1], hx: l / 2 + 0.05, hz: 0.25, rot, h: 0.9, noCrush: true }); // 第 9 批：聯外道路的護欄不輾（山谷）
    };
    for (const sd of [-1, 1]) for (let i = 1; i < P.length; i++) {
      const a = P[i - 1], b = P[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), vx = -(b[1] - a[1]) / L, vz = (b[0] - a[0]) / L, wa = LK.w[i - 1] / 2 + 0.6, wb = LK.w[i] / 2 + 0.6;
      const A = [a[0] + vx * sd * wa, a[1] + vz * sd * wa], B = [b[0] + vx * sd * wb, b[1] + vz * sd * wb]; if (inBox(B[0], B[1], -1) || Math.hypot(A[0] - LINK_J[0], A[1] - LINK_J[1]) < 18) continue; // 岔出來的路口（越野車場的水泥路）沒有護欄
      const near = gaps.filter((g) => segD2(g[0], g[1], A[0], A[1], B[0], B[1]) < 100);
      if (!near.length) { rail(A, B, i % 2); continue; }
      const nP = Math.ceil(Math.hypot(B[0] - A[0], B[1] - A[1])), at = (t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]; let run = -1; // 碰到口的那段：1 公尺一小段，口外面的接起來
      for (let k = 0; k <= nP; k++) {
        const q = at((k + 0.5) / nP), open = k < nP && !near.some((g) => (q[0] - g[0]) ** 2 + (q[1] - g[1]) ** 2 < 100);
        if (open && run < 0) run = k; else if (!open && run >= 0) { rail(at(run / nP), at(k / nP), true); run = -1; }
      }
    }
  }

  // ==== 牌子：路名牌（柱子＋兩面）、公園學校的牌子、車站的站名、往內湖的指示牌、施工欄杆、直立招牌 ====
  const sg = new Geo(false), shg = new Geo(false); // shg：第 76 批 店的招牌（材質 shop）
  const sq = (P, uv, c = WHITE, G = sg) => { G.grow(4, 6); const k = G.v; for (let i = 0; i < 4; i++) G.vert(P[i][0], P[i][1], P[i][2], uv[i][0], uv[i][1], c[0], c[1], c[2], 0); G.tri(k, k + 1, k + 2); G.tri(k, k + 2, k + 3); };
  // 第 76 批：店的招牌（中心 x y z，沿 (ux, uz) 寬 w、高 h）；(fx, fz) 給了＝只畫朝那邊的一面，沒給＝兩面
  const shopPlate = (x, y, z, ux, uz, w, h, uv, fx, fz) => {
    let a = [x - ux * w / 2, z - uz * w / 2], b = [x + ux * w / 2, z + uz * w / 2]; const [u0, v0, u1, v1] = uv, one = fx != null;
    if (one && -uz * fx + ux * fz < 0) [a, b] = [b, a];
    sq([[a[0], y - h / 2, a[1]], [b[0], y - h / 2, b[1]], [b[0], y + h / 2, b[1]], [a[0], y + h / 2, a[1]]], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], WHITE, shg);
    if (!one) sq([[b[0], y - h / 2, b[1]], [a[0], y - h / 2, a[1]], [a[0], y + h / 2, a[1]], [b[0], y + h / 2, b[1]]], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], WHITE, shg);
  };
  const shopUV = (i) => SH.uv['h' + ((i * 97) % SHOP_NH)]; // 第 i 家店用哪一塊招牌：97 跟 340 互質＝340 家以內不重複
  for (const args of jnPlates) shopPlate(...args);
  for (const s of shopPl) shopPlate(s.x, (s.y0 + s.y1) / 2, s.z, s.ux, s.uz, s.w, s.y1 - s.y0, shopUV(s.s), s.fx, s.fz);
  const plate = (x, y, z, ux, uz, w, h, uv, two = true) => { // 直立的牌子（中心 x y z，沿 (ux, uz) 寬 w、高 h），兩面都看得到字
    const a = [x - ux * w / 2, z - uz * w / 2], b = [x + ux * w / 2, z + uz * w / 2], [u0, v0, u1, v1] = uv;
    sq([[a[0], y - h / 2, a[1]], [b[0], y - h / 2, b[1]], [b[0], y + h / 2, b[1]], [a[0], y + h / 2, a[1]]], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
    if (two) sq([[b[0], y - h / 2, b[1]], [a[0], y - h / 2, a[1]], [a[0], y + h / 2, a[1]], [b[0], y + h / 2, b[1]]], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
  };
  for(const args of avenuePlates) shopPlate(...args);
  for(const args of jnMenus) plate(...args);
  // 圓燈箱用三角扇，兩側的字各自朝向來車。
  for(const [x,y,z,ux,uz,uv] of jnDiscs) {
    const [u0,v0,u1,v1]=uv, n=20, r=.414;
    const edge=(a,s)=>[x+ux*r*Math.cos(a)-uz*s*.058,y+r*Math.sin(a),z+uz*r*Math.cos(a)+ux*s*.058];
    const g=bank('wall',x,z,TB);
    for(let j=0;j<n;j++) {
      const a=j*TAU/n, b=(j+1)*TAU/n;
      quad3(g,[edge(a,-1),edge(b,-1),edge(b,1),edge(a,1)],[[0,0],[1,0],[1,1],[0,1]],20,[44,47,50]);
    }
    for(const s of [-1,1]) {
      sg.grow(n+1,n*3);
      const k=sg.vert(x-uz*s*.058,y,z+ux*s*.058,(u0+u1)/2,(v0+v1)/2,...WHITE,0);
      for(let j=0;j<n;j++) {
        const a=j*TAU/n;
        sg.vert(...edge(a,s),(u0+u1+s*(u1-u0)*Math.cos(a))/2,(v0+v1+(v1-v0)*Math.sin(a))/2,...WHITE,0);
        const l=k+j+1, m=k+1+(j+1)%n;
        sg.tri(k,s>0?l:m,s>0?m:l);
      }
    }
  }
  { // 路名牌
    const posts = new Map();
    for (const s of N.signs) {
      const uv = SA.uv['n' + s.n]; if (!uv) continue; const key = Math.round(s.p[0]) + ',' + Math.round(s.p[1]); const k = posts.get(key) || 0; posts.set(key, k + 1);
      if (!k) { boxG(bank('wall', s.p[0], s.p[1], TB), s.p[0], s.p[1], 0.06, 0.06, 0, 0, 3.75 + 0.3, [150, 156, 160], 20); colliders.push({ t: 'circle', x: s.p[0], z: s.p[1], r: 0.12, h: 4 }); }
      const ux = Math.cos(s.ang), uz = Math.sin(s.ang); plate(s.p[0] + ux * 0.62, 3.95 - k * 0.34, s.p[1] + uz * 0.62, ux, uz, 1.2, 0.26, uv);
    }
  }
  // ---- 大路的路名牌（Nick 2026-10-05「主要街道（十米寬以上）可以掛路牌讓我看得出我在什麼路上嗎?」）----
  //   真的寬度（車道＋兩邊人行道，OSM 的車道數／width 算出來的）≥ 10 公尺的路：每個大路口前面、長的路每 250 公尺，右邊一根桿子伸一支橫桿到近車道上面，
  //   藍底白字朝著開過來的人（40 公尺外看得到：牌子 4.6 × 0.95 公尺、字約 0.5 公尺高）；下面小的那面是前面那條路的名字
  const bigSigns = []; // [x, z, 開過來的方向 ux, uz, 路名]（測試、截圖用）
  {
    const BIG_W = 10, GAP = 250, AT_J = 13; // 路口前 13 公尺
    const atNode = new Map(); // 點 → 經過的路（有名字的）
    N.roads.forEach((r) => { if (r.nm < 0) return; r.n.forEach((ni, i) => { let a = atNode.get(ni); if (!a) atNode.set(ni, (a = [])); a.push(r); }); });
    const crossUV = (ni, r) => { const L = atNode.get(ni); if (!L) return null; let best = null; for (const o of L) if (o.nm >= 0 && o.nm !== r.nm && (!best || o.w > best.w)) best = o; return best ? SA.uv['n' + best.nm] : null; };
    const post = (px, pz, ux, uz, w, uv, uv2, nm) => { // 桿子（右邊）、橫桿、牌子（朝 −u）
      const rx = -uz, rz = ux, g = bank('wall', px, pz, TB), arm = Math.min(5.5, w * 0.3 + 1.4), cx = px - rx * arm, cz = pz - rz * arm;
      if (N.mrtIn && (N.mrtIn(px, pz) || N.mrtIn(cx, cz))) return; // 第 82 批：捷運站、出口那裡不放大路牌（會穿過樓梯）
      boxG(g, px, pz, 0.14, 0.14, 0, 0, 6.3, [148, 152, 156], 20); // 柱子
      boxG(g, (px + cx) / 2, (pz + cz) / 2, arm / 2, 0.09, rotOf(rx, rz), 6.0, 6.25, [148, 152, 156], 20, false); // 橫桿
      colliders.push({ t: 'circle', x: px, z: pz, r: 0.22, h: 6.3, reach: arm + 1 }); bigSigns.push([cx, cz, ux, uz, nm]);
      plate(cx, 5.3, cz, rx, rz, 4.6, 0.95, uv, false);
      if (uv2) plate(cx, 4.5, cz, rx, rz, 3.3, 0.68, uv2, false);
    };
    for (const r of N.roads) {
      if (r.nm < 0 || r.w / (D.wide || 1) + 2 * r.sw < BIG_W) continue; // 第 9 批：照原本的路寬挑（同一批路）
      const P = rpts(r), n = P.length; if (n < 2) continue;
      const cum = [0]; for (let i = 1; i < n; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
      const L = cum[n - 1]; if (L < 25) continue;
      const at = (s2) => { let i = 1; while (i < n - 1 && cum[i] < s2) i++; const t = (s2 - cum[i - 1]) / (cum[i] - cum[i - 1] || 1); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t, (P[i][0] - P[i - 1][0]) / (cum[i] - cum[i - 1] || 1), (P[i][1] - P[i - 1][1]) / (cum[i] - cum[i - 1] || 1)]; };
      const uv = SA.uv['n' + r.nm]; if (!uv) continue;
      const want = []; // [路上的距離, 往前（1）還是往後（−1）開, 前面那條路的牌子]
      for (let i = 0; i < n; i++) { const ni = r.n[i]; if (deg[ni] < 3) continue; const cu = crossUV(ni, r);
        if (r.ow >= 0 && cum[i] > AT_J + 6) want.push([cum[i] - AT_J, 1, cu]); // 往前開的人：路口前面
        if (r.ow <= 0 && cum[i] < L - AT_J - 6) want.push([cum[i] + AT_J, -1, cu]); }
      for (let s2 = GAP / 2; s2 < L; s2 += GAP) for (const d of [1, -1]) { if (d > 0 && r.ow < 0) continue; if (d < 0 && r.ow > 0) continue; if (!want.some((w) => w[1] === d && Math.abs(w[0] - s2) < 90)) want.push([s2, d, null]); }
      want.sort((a, b) => a[0] - b[0]);
      let last = { 1: -1e9, '-1': -1e9 };
      for (const [s2, d, cu] of want) {
        if (s2 < 8 || s2 > L - 8) continue; if (s2 - last[d] < 60) continue;
        const [x, z, dx, dz] = at(s2), ux = dx * d, uz = dz * d, rx = -uz, rz = ux; // 往右（開過去的右手邊）
        const px = x + rx * (r.w / 2 + r.sw * 0.5 + 0.8), pz = z + rz * (r.w / 2 + r.sw * 0.5 + 0.8);
        const rr = roadAt(px, pz); if (rr && rr.r !== r && rr.d < rr.r.w / 2 + 0.6) continue; // 別條路的車道上不放
        if (!inBox(px, pz, 2)) continue;
        last[d] = s2; post(px, pz, ux, uz, r.w, uv, cu, D.names[r.nm][0]);
      }
    }
  }
  for (const s of N.nsigns) { // 公園、學校的牌子（路邊，矮的）
    nhSchoolSign(s);
    const bi = bIdx((b) => b.nm === s.nm), uv = SA.uv['b' + bi]; if (!uv) continue; const ux = Math.cos(s.ang), uz = Math.sin(s.ang);
    boxG(bank('wall', s.p[0], s.p[1], TB), s.p[0], s.p[1], 1.55, 0.18, rotOf(ux, uz), 0, 1.0, s.t === 'school' ? [190, 180, 170] : [150, 146, 136], 20);
    plate(s.p[0], 1.42, s.p[1], ux, uz, 2.9, 0.78, uv, true); colliders.push({ t: 'box', x: s.p[0], z: s.p[1], hx: 1.55, hz: 0.25, rot: rotOf(ux, uz), h: 1.8 });
  }
  if (!NH_MRT_V2) for (const s of N.stations) { // 站名（站房的兩邊）
    const uv = SA.uv['b' + bIdx((b) => b.t === 'station' && b.nm === s.nm)]; if (!uv) continue; const ux = Math.cos(s.ang), uz = Math.sin(s.ang), vx = -uz, vz = ux;
    for (const sd of [-1, 1]) { const x = s.p[0] + vx * sd * (s.w / 2 + 0.08), z = s.p[1] + vz * sd * (s.w / 2 + 0.08); plate(x, 13.6, z, ux * -sd, uz * -sd, 11, 2.9, uv, false); }
  }
  { // 聯外道路：往內湖的指示牌（門架）＋回程的
    const P = LK.pts, gtry = (i, back) => {
      const a = P[i], b = P[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, vx = -uz, vz = ux, hw = LK.w[i] / 2 + 1.2, gw = bank('wall', a[0], a[1], TB);
      for (const sd of [-1, 1]) { boxG(gw, a[0] + vx * sd * hw, a[1] + vz * sd * hw, 0.18, 0.18, 0, 0, 7.2, [160, 166, 170], 20); colliders.push({ t: 'circle', x: a[0] + vx * sd * hw, z: a[1] + vz * sd * hw, r: 0.3, h: 7.2, noCrush: true }); }
      boxG(gw, a[0], a[1], 0.15, hw, rotOf(ux, uz), 6.9, 7.2, [160, 166, 170], 20);
      const uv = SA.uv['b' + bIdx((bb) => bb.t === 'guide' && !bb.arrow && (back ? bb.nm !== '內湖' : bb.nm === '內湖'))];
      if (uv) { const s = back ? 1 : -1; plate(a[0] + ux * 0.2 * s + vx * 2.2, 5.6, a[1] + uz * 0.2 * s + vz * 2.2, vx * -s, vz * -s, 5.2, 1.4, uv, false); } // 牌子朝開過來的人
    };
    const at = (s0) => { let acc = 0; for (let i = 1; i < P.length; i++) { acc += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (acc >= s0) return i - 1; } return P.length - 2; };
    gtry(at(45), false); gtry(at(LK.len - 70), true); // 進來 45 公尺：「內湖」；出去（離入口 70 公尺）：「往 村子・越野車場」
    // 農路往南開的人（村子南邊的口前面）：路邊一面「內湖 ↑」（直走；越野車場往左轉）
    const uv = SA.uv['b' + bIdx((bb) => bb.t === 'guide' && !bb.arrow && bb.nm === '內湖')], sx = LINK_J[0] + 7, sz = LINK_J[1] - 20;
    boxG(bank('wall', sx, sz, TB), sx, sz, 0.08, 0.08, 0, 0, 3.4, [160, 166, 170], 20); colliders.push({ t: 'circle', x: sx, z: sz, r: 0.15, h: 3.4 });
    if (uv) plate(sx, 3.0, sz - 0.12, -1, 0, 3.6, 0.96, uv, false); // 正面朝北（往南開過來的人看得到）
  }
  district.signs=nhLaneSigns(N,D,SA,bigSigns,nx,nz,roadAt,
    (x,z)=>typeof vdNear==='function' && vdNear(x,z,2) && !N.inBig(x,z,.4) && !mrtHits(KO,[[x,z]]),
    plate,boxG,bank,TB,inBox);
  // 外圍步道不進汽車路網，路面略低於道路，交會處讓車道標線保持完整。
  const signedPaths=new Set();
  for (const [name,kind,width,pts] of D.trails) {
    const P=[];
    for (let j=0;j<pts.length;j+=2) P.push([AX+pts[j]/10,AZ+pts[j+1]/10]);
    const bike=kind==='cycleway', gate=kind==='private';
    const col=bike?[134,196,164]:gate?[155,159,164]:[235,210,182];
    strip('walk',P,width,.026,col,2,TG);
    if (bike) strip('walk',P,.075,.028,WHITE,2,TG);
    for (const [x,z] of P) disc('walk',x,z,width/2,.026,col,2);
    N.trees=N.trees.filter(([x,z])=>!P.some((p,j)=>j && segD2(x,z,...P[j-1],...p)<(width/2+.35)**2));
    for (let i=1;i<P.length && !signedPaths.has(name);i++) {
      const F=facade(null,P[i-1],P[i]);
      if (F.L<2) continue;
      const t=Math.min(7,F.L*.65), [x,z]=F.pt(t,width/2+.22), near=roadAt(x,z);
      if (!inBox(x,z,.5) || (near && near.d<near.r.w/2+.4)) continue;
      const g=bank('wall',x,z,TB);
      boxG(g,x,z,.055,.055,0,0,2.5,[104,114,116],20);
      plate(x,2.33,z,F.uz,-F.ux,1.86,.35,SA.uv['n'+(D.names.length+trailNames.indexOf(name))]);
      if (gate) {
        boxG(g,x,z,.16,.16,0,0,1.16,[218,145,41],20);
        const G=facade(g,P[i-1],P[i]), [gx,gz]=G.pt(t,0);
        G.box(t,0,.1,width+.42,.9,1,[244,242,216]);
        for (let j=-3;j<=3;j++) G.box(t,j*.56,.12,.22,.89,1.01,[208,47,38]);
        colliders.push({t:'box',x:gx,z:gz,hx:.1,hz:width/2,rot:rotOf(G.ux,G.uz),h:1});
      }
      signedPaths.add(name);
    }
  }
  // 文德路加油站的北側通道（OSM way 1540898747）。兩端接出入口，站內不帶導航車流。
  const forecourt=[[649.4,121],[670,121],[670.8,134.2]].map(([x,z])=>[AX+x,AZ+z]);
  strip('road',forecourt,6,.026,ASPH2,8,TG);
  for (const [x,z] of forecourt) disc('road',x,z,3,.026,ASPH2,8);
  district.signedPaths=signedPaths.size;
  for (const bar of N.bars) { // 施工欄杆
    { const k = VD_PATH.n - 1; if (Math.hypot(bar.p[0] - VD_PATH.X[k], bar.p[1] - VD_PATH.Z[k]) < 30) continue; } // 第 91 批：高架橋從這條巷子的盡頭下來：不封起來
    const ux = Math.cos(bar.ang), uz = Math.sin(bar.ang), vx = -uz, vz = ux, w = N.inBig(bar.p[0], bar.p[1], 1) ? Math.max(bar.w, NH_BIG_W + 0.4) : bar.w, uv = SA.uv['b' + bIdx((b) => b.t === 'work')], gw = bank('wall', bar.p[0], bar.p[1], TB);
    const n = Math.max(1, Math.round(w / 3.2));
    for (let i = 0; i < n; i++) { const off = -w / 2 + (i + 0.5) * (w / n), x = bar.p[0] + vx * off, z = bar.p[1] + vz * off; if (uv) plate(x, 0.85, z, vx, vz, w / n - 0.15, 0.62, uv, true); for (const s of [-1, 1]) boxG(gw, x + vx * s * (w / n / 2 - 0.2), z + vz * s * (w / n / 2 - 0.2), 0.05, 0.05, 0, 0, 1.2, [235, 235, 235], 20); }
    colliders.push({ t: 'box', x: bar.p[0], z: bar.p[1], hx: w / 2 + 0.5, hz: 0.35, rot: rotOf(vx, vz), h: 1.2, noCrush: true }); // 第 9 批：路封起來的欄杆（範圍的邊）不輾
  }
  // 同一家店的轉角和側招跟其他雙面燈箱一起排，正面招牌只算一次。
  for (const args of jnSides) shopPlate(...args);
  for (const s of vSigns) { // 直立招牌：從牆往外伸 0.9 公尺、兩面都有字
    const uv = SH.uv['v' + ((s.s * 29) % SHOP_NV)]; if (!uv) continue; const x = s.x + s.ox * 0.55, z = s.z + s.oz * 0.55, ymid = s.y0 + s.h / 2; // 第 76 批：shopAtlas 的直立招牌（29 跟 84 互質）
    shopPlate(x, ymid, z, s.ox, s.oz, 0.9, s.h, uv);
  }
  // ==== 七個地標（Nick 2026-10-05「我只需要下面幾個跟實景一樣就好（位置也要正確喔）」）====
  //   形狀、位置都是 OSM 的（neihu-conv.mjs 的 lm）；外觀照 Nick 給的參考照片（/mnt/project-files/tune-game/neihu-photos）手工做，照片沒有進遊戲
  {
    const LMP = N.lm || {};
    const cenOf = (P) => { let x = 0, z = 0; for (const p of P) { x += p[0]; z += p[1]; } return [x / P.length, z / P.length]; };
    const grow = (P, d) => { const c = cenOf(P); return P.map((p) => { const dx = p[0] - c[0], dz = p[1] - c[1], l = Math.hypot(dx, dz) || 1; return [p[0] + (dx / l) * d, p[1] + (dz / l) * d]; }); }; // 往外（d＜0 往裡面）
    const cone = (g, x, z, r, y0, y1, c, seg = 8, cell = 20) => { // 尖的（涼亭、尖塔）
      for (let i = 0; i < seg; i++) { const a0 = (i / seg) * TAU, a1 = ((i + 1) / seg) * TAU; g.grow(3, 3); const k = g.v;
        g.vert(x + Math.cos(a1) * r, y0, z + Math.sin(a1) * r, 0.3, 0.3, c[0], c[1], c[2], cell); g.vert(x + Math.cos(a0) * r, y0, z + Math.sin(a0) * r, 0.7, 0.3, c[0], c[1], c[2], cell); g.vert(x, y1, z, 0.5, 0.7, shade(c, 1.1)[0], shade(c, 1.1)[1], shade(c, 1.1)[2], cell);
        g.tri(k, k + 1, k + 2); }
    };
    const edgeRun = (P, gap, fn, closed = true) => { // 沿著多邊形的邊，一段一段（每段最多 gap 公尺）
      const n = closed ? P.length : P.length - 1;
      for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.2) continue; const m = Math.ceil(L / gap), rot = rotOf(b[0] - a[0], b[1] - a[1]);
        for (let j = 0; j < m; j++) { const t0 = j / m, t1 = (j + 1) / m, mx = a[0] + (b[0] - a[0]) * (t0 + t1) / 2, mz = a[1] + (b[1] - a[1]) * (t0 + t1) / 2; fn(mx, mz, (L / m) / 2, rot, i); } }
    };
    const lmSign = (k, y, h, w) => { const L = LMP[k]; if (!L || !L.sign) return; const uv = lmUV(k); if (!uv) return; const ux = Math.cos(L.sign.ang), uz = Math.sin(L.sign.ang); plate(L.sign.p[0], y, L.sign.p[1], ux, uz, w, h, uv, true); };
    const STONE = col255('#8c8880'), WHT2 = [240, 238, 232], BRICK = col255('#a8613f'), GRN = col255('#5d7f4a');

    // ---- 碧湖公園（照片 1–8）：碧湖（內湖大陂）、湖邊的石砌駁坎、紅磚步道、白色的九曲橋、湖心小島的橘瓦涼亭、入口的黑花崗岩石碑 ----
    const BH = LMP.bihu;
    if (BH && BH.lake) {
      const lake = BH.lake, lc = cenOf(lake);
      flatPoly(bank('lake', lc[0], lc[1], TG), lake, 0.027, 19, WHITE); // 湖水：照片裡是灰綠色的（一般的水池太淺）
      const paths=Object.entries(BH).filter(([key])=>key.startsWith('walk'));
      const nearLine=(P,x,z,d)=>P.some(([a,b],i)=>i>0 && segD2(x,z,a,b,...P[i-1])<d*d);
      const onBridge=(x,z,d)=>x>1458 && x<1528 && z>810 && z<857 && nearLine(BH.bridge,x,z,d);
      // 兩段環湖主線和岔路依實際節點相接。橋端接在主線上，保留通道。
      for(const [key,path] of paths) {
        const width=key==='walk173003788'||key==='walk452639053'?3.2:2.2;
        strip('walk',path,width,.065,BRICK,2,TG);
        for(const [x,z] of path) disc('walk',x,z,width/2,.065,BRICK,2,10);
      }
      const rail=[173,184,180], pine=[46,95,71], timber=[139,88,50];
      edgeRun(lake,3.2,(x,z,h,rot)=>{
        const g=bank('wall',x,z,TB);
        boxG(g,x,z,h+.05,.48,rot,-.3,.29,STONE,20,false);
        if(onBridge(x,z,h+1.42)) return;
        colliders.push({t:'box',x,z,hx:h+.08,hz:.43,rot,h:1.18});
        boxG(g,x,z,.063,.063,rot,.27,1.21,rail);
        for(const y of [.52,.83,1.13]) boxG(g,x,z,h+.05,.041,rot,y,y+.06,rail);
      });
      // 園西的網球場與泳池，各自以長邊定向。
      for(const [name,pad] of [['court',BH.court],['pool',BH.pool],['play',BH.play]]) {
        const [x,z]=cenOf(pad), g=bank('wall',x,z,TB);
        flatPoly(bank('area',x,z,TG),pad,.073,3,name==='play'?[176,101,76]:name==='pool'?[71,165,183]:[77,136,110]);
        if(name==='play') {
          for(const s of [-1,1]) {
            const a=x+s*3, b=z+s*3;
            disc('walk',a,b,4.3,.079,[214,164,86],2,18);
            for(const u of [-1,1]) for(const v of [-1,1])
              cyl(g,a+u,b+v,.096,0,3.6,pine);
            boxG(g,a,b,1.14,1.14,0,1.46,1.62,timber);
            cone(g,a,b,2,3.5,4.69,s>0?[213,78,43]:[52,131,157],4);
            for(let j=0;j<9;j++) {
              boxG(g,a-s*(1.18+.32*j),b,.19,.57,0,0,1.58-j*.16,[213,152,55]);
              boxG(g,a,b+s*(1.2+.45*j),.6,.25,0,1.46-j*.16,1.63-j*.16,[70,149,164]);
            }
          }
          const F=facade(g,[x-2,z-2],[x+2,z+2]);
          F.box(F.L/2,0,F.L,1.2,1.4,1.62,timber);
          for(const s of [-1,1]) {
            F.box(F.L/2,s*.6,F.L,.08,2.32,2.42,pine);
            for(let u=0;u<F.L;u+=.38) F.box(u,s*.6,.05,.05,1.6,2.32,pine);
          }
          continue;
        }
        const tennis=name==='court', i=tennis?1:0, F=facade(g,pad[i],pad[i+1]);
        const mid=F.L/2, v=tennis?-7.7:8.3;
        if(tennis) {
          // 跟道路標線共用同一層，避免空拍時白線被球場蓋住。
          const paint=bank('paint',x,z,TG);
          const mark=(u,v,len,width,y,c)=>flatPoly(paint,[
            F.pt(u-len/2,v-width/2),F.pt(u+len/2,v-width/2),
            F.pt(u+len/2,v+width/2),F.pt(u-len/2,v+width/2)],y,1,c);
          mark(mid,v,23.8,10.97,.09,[63,113,146]);
          for(const d of [-5.48,-4.11,0,4.11,5.48]) mark(mid,v+d,d?23.8:12.8,.105,.14,WHT2);
          for(const d of [-11.9,-6.4,6.4,11.9]) mark(mid+d,v,.105,Math.abs(d)>7?11:8.22,.14,WHT2);
          for(let j=1;j<=9;j++) F.box(mid,v,.036,12.4,j*.1,j*.1+.029,pine);
          F.box(mid,v,.07,12.5,.94,1,WHT2);
          for(const s of [-1,1]) F.box(mid,v+s*6.2,.12,.12,0,1.12,pine);
        } else {
          for(let j=-3;j<=3;j++) F.box(mid,v+j*2.25,33,.18,.08,.24,j%2?WHT2:[47,97,159]);
          for(const s of [-1,1]) for(let j=0;j<6;j++)
            F.box(mid+16.4*s,v+(j-2.5)*2.25,.83,.81,.09,.52,WHT2);
        }
        edgeRun(pad,3.2,(a,b,h,rot)=>{
          if(!tennis) colliders.push({t:'box',x:a,z:b,hx:h+.04,hz:.1,rot,h:1.16});
          boxG(g,a,b,.065,.065,rot,0,tennis?3:1.16,pine);
          for (const y of tennis?[.35,1.68,2.94]:[.42,1.09]) boxG(g,a,b,h+.04,.042,rot,y,y+.07,pine);
        });
      }
      // 林蔭下的休息點，靠步道一側留出走道。
      for(const [x,z] of [[1491,805],[1265,861],[1212,1015],[1087,674],[1401,773],[1237,648],[1265,806],[1300,721]]) {
        const g=bank('wall',x,z,TB);
        disc('walk',x,z,3.5,.076,STONE,2);
        for (const s of [-1,1]) {
          for(const r of [-1,1]) cyl(g,x+2*s,z+2*r,.13,0,2.8,timber);
          for(const u of [-1,1]) boxG(g,x+1.8*s,z+u,.16,.14,0,0,.46,STONE);
          boxG(g,x+1.8*s,z,.32,1.4,0,.44,.55,timber);
          boxG(g,x+2.07*s,z,.06,1.4,0,.62,.95,timber);
        }
        cone(g,x,z,3.7,2.8,4.35,[83,100,88],8);
      }
      // 103 巷在湖西，179 巷在北側，內湖路二段在南側。沿原本可行車的道路放置設施。
      district.bihuRoads={};
      for(const r of N.roads) {
        const name=D.names[r.nm]?.[0], west=name==='內湖路二段103巷', north=name==='內湖路二段179巷';
        if(!west && !north && name!=='內湖路二段') continue;
        const P=rpts(r);
        for(let i=1;i<P.length;i++) {
          const F=facade(null,P[i-1],P[i]), [x,z]=F.pt(F.L/2,0);
          if(west ? z<665||z>1005||r.sw<1 : north ? x<1220||x>1600||z<535||r.w<11 :
             x<1180||x>1530||z<940) continue;
          const side=Math.sign(west?F.uz:F.ux), edge=side*(r.w/2+r.sw+.28);
          const A=facade(bank('wall',x,z,TB),P[i-1],P[i]);
          district.bihuRoads[name]=(district.bihuRoads[name]||0)+Math.round(F.L);
          for(let u=5;u<F.L-4;u+=6) {
            const [X,Z]=F.pt(u,edge);
            const hit=roadAtH?.(X,Z);
            if(!hit || hit.r!==r || nearLine(BH.walk452639053,X,Z,3.4) || paths.some(([,p])=>nearLine(p,X,Z,2))) continue;
            if(north) {
              A.box(u,edge,6,.38,0,2.1,[105,115,95]);
              A.box(u,edge,6,.5,2.1,2.23,STONE);
              A.box(u,edge,.21,.54,0,2.26,[92,101,88]);
              A.box(u,edge,6,.88,2.23,2.72,pine);
              colliders.push({t:'box',x:X,z:Z,hx:3,hz:.22,rot:rotOf(F.ux,F.uz),h:2.23});
            } else {
              for(const h of [.36,.66,.94]) A.box(u,edge,6,.062,h,h+.058,rail);
              for(const d of [-3,0,3]) {
                A.box(u+d,edge,.27,.27,0,.24,STONE);
                A.box(u+d,edge,.077,.077,.24,1.04,rail);
              }
              if(west) {
                const v=side*(r.w/2-1.36);
                A.box(u,v-side,6,.085,.052,.058,WHT2);
                A.box(u-3,v,.09,2,.052,.058,WHT2);
              }
            }
            if((u-5)%24===0) {
              cyl(bank('wall',X,Z,TB),X,Z,.093,.03,7,rail);
              A.box(u,edge,3.9,.1,6.85,6.97,rail);
              for(const d of [-1,1]) A.box(u+d*1.84,edge,.7,.39,6.7,6.86,WHT2);
            }
            const [tx,tz]=F.pt(u,edge+side*1.34);
            if(!nearLine(BH.walk452639053,tx,tz,2.1) && !inPoly(lake,tx,tz)) N.trees.push([tx,tz,1.38+hh(x,u)*.47]);
          }
        }
      }
      // 行道樹也要避開圍網和步道，因此在補完路樹之後統一清理。
      const fields=[BH.court,BH.pool,BH.play];
      N.trees=N.trees.filter(([x,z])=>x<1020||x>1550||z<550||z>1040||
        !fields.some(P=>inPoly(P,x,z)||P.some(([a,b],i)=>segD2(x,z,a,b,...P[(i+1)%P.length])<2.25)) &&
        !onBridge(x,z,2) && !paths.some(([,path])=>nearLine(path,x,z,1.85)));
      if (BH.islet) { // 湖心的小島＋涼亭（照片 碧湖公園-5）
        const isl = BH.islet, c = [1479.6,847.4], gi2 = bank('wall', c[0], c[1], TB);
        flatPoly(bank('area', c[0], c[1], TG), isl, 0.55, 4, col255('#7a8a5e'));
        disc('walk',...c,4.64,.586,[204,193,167],2,16);
        disc('walk',...c,4.17,.598,[160,139,119],2,16);
        for(const [x,z,size] of [[1475,854,1.38],[1485,854,1.1],[1484,841,1.06],[1474,841,.88]]) {
          N.trees.push([x,z,size]);
          for(let j=0;j<6;j++) {
            const a=j*TAU/6;
            cyl(gi2,x+Math.cos(a),z+Math.sin(a),.64,.53,1.22+.14*(j%3),j%2?pine:[92,135,63],7);
          }
        }
        // 橋兩側的水生植物。只放在水裡，不伸進步道或橋墩。
        for(const [x,z] of [[1458,838],[1494,836],[1498,858],[1476,861],[1507,832]]) {
          for(let j=0;j<45;j++) {
            const a=x+hh(x,j)*6-3,b=z+hh(j,z)*3-1.5;
            if(!inPoly(lake,a,b)||inPoly(isl,a,b)||onBridge(a,b,2)) continue;
            const h=.061+.009*(j%4);
            fan(gi2,a,b,.21+hh(j,x)*.19,h,j%2?[95,137,66]:[66,115,72],7);
            if(j%7===0) cone(gi2,a,b,.109,h,h+.21,[231,159,171],6);
          }
        }
        edgeRun(isl,2,(x,z,h,rot)=>{
          boxG(gi2,x,z,h+.06,.45,rot,-.2,.55,STONE,20,false);
          if(onBridge(x,z,h+1.5)) return;
          boxG(gi2,x,z,.1,.1,rot,.55,1.53,WHT2);
          for(const y of [.82,1.32]) boxG(gi2,x,z,h+.05,.09,rot,y,y+.12,WHT2);
          colliders.push({t:'box',x,z,hx:h+.06,hz:.11,rot,h:1.53});
        });
        for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; cyl(gi2, c[0] + Math.cos(a) * 2.6, c[1] + Math.sin(a) * 2.6, 0.22, 0.6, 3.5, [168, 172, 170], 8, 20, false); } // 灰色的圓柱
        boxG(gi2, c[0], c[1], 3.1, 3.1, Math.PI / 4, 3.5, 3.9, [226, 224, 216], 20, false); // 白色的額枋
        cone(gi2, c[0], c[1], 4.1, 3.9, 5.9, col255('#d8902c'), 8); // 橘色的琉璃瓦（翹的屋簷）
        cone(gi2,...c,3.2,4.7,6.4,[182,79,33],8);
        cyl(gi2,...c,.15,6.3,6.95,[112,72,37]);
      }
      if(BH.bridge) {
        const br=BH.bridge, first=br[0], last=br.at(-1);
        const level=([x,z])=>.07+.55*clamp(Math.min(Math.hypot(x-first[0],z-first[1])/7.7,Math.hypot(x-last[0],z-last[1])/5.1),0,1);
        N.bridgeY=(x,z)=>{
          if(x<1458||x>1527||z<810||z>860) return;
          if(onBridge(x,z,1.6)) return level([x,z]);
          if(inPoly(BH.islet,x,z)) return .55;
        };
        // 轉彎處的兩側欄杆取相鄰兩段的交點，避免內彎突入走道、外彎留缺口。
        const normal=(a,b)=>{
          const L=Math.hypot(b[0]-a[0],b[1]-a[1]);
          return [(b[1]-a[1])/L,(a[0]-b[0])/L];
        };
        const sides=[-1,1].map(s=>br.map(([x,z],i)=>{
          const a=Math.max(i-1,0),b=Math.min(i,br.length-2);
          const [u,v]=normal(br[a],br[a+1]), [r,t]=normal(br[b],br[b+1]);
          const d=s*1.46/(1+u*r+v*t);
          return [x+d*(u+r),z+d*(v+t)];
        }));
        const g=bank('wall',...br[0],TB);
        const plank=(p,y)=>[p[0],y,p[1]];
        for(let i=1;i<br.length;i++) {
          const a=br[i-1], b=br[i], h0=level(a), h1=level(b);
          const [r,l]=sides;
          quad3(g,[plank(l[i-1],h0),plank(r[i-1],h0),plank(r[i],h1),plank(l[i],h1)],
            [[0,0],[1,0],[1,1],[0,1]],20,[185,183,176]);
          const island=inPoly(BH.islet,(a[0]+b[0])/2,(a[1]+b[1])/2);
          if(island) continue;
          for(const side of sides) {
            const F=facade(g,side[i-1],side[i]);
            const n=Math.ceil(F.L/1.98);
            const [x,z]=F.pt(F.L/2,0);
            colliders.push({t:'box',x,z,hx:F.L/2,hz:.095,rot:rotOf(F.ux,F.uz),h:1.74});
            for(let j=0;j<n;j++) {
              const d=F.L/n,u=j*d, y=h0+(h1-h0)*(j+.5)/n;
              F.box(u+d/2,0,d+.03,.26,y-.28,y+.14,[198,195,183]);
              F.box(u+d/2,0,d+.04,.2,y+.87,y+1.01,WHT2);
              F.box(u,0,.25,.25,y,y+1.12,WHT2);
              F.box(u,0,.33,.33,y+1.12,y+1.21,WHT2);
              for(let q=1;q<4;q++) F.box(u+q*d/4,0,.088,.11,y+.13,y+.88,WHT2);
            }
            boxG(g,...side[i-1],.23,.23,0,-.45,h0-.07,STONE);
          }
        }
      }
      if (BH.sign) { // 入口的黑花崗岩石碑（照片 碧湖公園-8）
        const sp = BH.sign.p, rot = rotOf(Math.cos(BH.sign.ang), Math.sin(BH.sign.ang));
        boxG(bank('wall', sp[0], sp[1], TB), sp[0], sp[1], 2.1, 0.45, rot, 0, 2.2, [46, 40, 38], 20);
        colliders.push({ t: 'box', x: sp[0], z: sp[1], hx: 2.1, hz: 0.5, rot, h: 2.2 });
        lmSign('bihu', 1.35, 0.9, 3.0);
      }
    }

    // 兩校的校門、運動場皆依各自的 OSM 邊界定位。校名牌避開通道。
    function schoolEntrance(id, elementary) {
      const {p:[x,z],ang} = LMP[id].sign, ux = Math.cos(ang), uz = Math.sin(ang);
      const g = bank('wall',x,z,TB), rot = -ang;
      const pt = (u,v) => [x+ux*u-uz*v,z+uz*u+ux*v];
      const brick = [150,70,52], pale = [239,234,218], rail = [62,75,80], glass = [55,89,98];
      const box = (u,v,w,d,y,h,col,solid=false) => {
        const [px,pz] = pt(u,v);
        boxG(g,px,pz,w/2,d/2,rot,y,h,col);
        if (solid) colliders.push({t:'box',x:px,z:pz,hx:w/2,hz:d/2,rot,h});
      };
      const uv=lmUV(id), white=[245,244,233], gold=[221,186,113], dark=[46,77,67];
      function label(u,v,y,w,h,t) {
        const [a,b]=pt(u,v);
        plate(a,y,b,ux,uz,w,h,t,false);
      }
      const canopy=(u,v,w,d,y,top,col)=>{
        box(u,v,w,d,y,top,col);
        flatPoly(g,[pt(u-w/2,v-d/2),pt(u+w/2,v-d/2),pt(u+w/2,v+d/2),pt(u-w/2,v+d/2)],
          y,3,shade(col,.64),20,true);
      };
      const floor=(w,front,end,col)=>flatPoly(bank('area',x,z,TG),
        [pt(-w,end),pt(w,end),pt(w,front),pt(-w,front)],.071,3,col);
      if (elementary) {
        // 江南街口，兩根不同高度的白柱間留出車道，左半部是警衛室。
        floor(10,-1.9,-9,[215,205,186]);
        floor(3,-9,-19,[202,192,178]);
        for (const sd of [-1,1]) {
          const u=sd*5.5, h=sd<0?5.6:7.25;
          box(u,-4,1.3,1.7,0,h,white,true);
          box(u,-4,1.58,1.93,0,.31,STONE);
          box(u,-3.93,1.85,2.1,h-.26,h,white);
        }
        label(5.5,-3.13,3.4,1.09,4.52,SA.uv['校柱']);
        box(-3.35,-5.1,2.94,3.72,0,2.95,pale,true);
        box(-3.35,-5.1,3,3.8,1.04,2.51,glass);
        for(let i=0;i<5;i++) box(-4.79+i*.72,-3.14,.06,.09,1,2.57,rail);
        box(-3.35,-5.1,3.28,4.1,2.53,2.87,STONE);
        canopy(0,-5.16,10.84,3.67,3.05,3.3,rail);
        box(1.52,-3.19,6.42,.29,3.31,3.97,[39,37,34]);
        label(1.52,-3.026,3.64,6.23,.58,SA.uv['跑馬燈']);
        box(-3.35,-3.14,3.14,.34,.93,1.12,STONE);
        for(const v of [-3.73,-4.42,-5.11,-5.8,-6.49]) box(-1.82,v,.09,.06,1.05,2.6,white);
        for(const u of [7.4,9.44,11.48]) {
          box(u,-3.85,2.05,.33,0,1.06,white,true);
          for(let i=-4;i<=4;i++) box(u+i*.22,-3.85,.062,.091,1.05,2,rail);
          box(u,-3.85,2.05,.12,2,2.12,rail);
        }
        for (const u of [-15,15,24,36,46,58,70,78,86,98,107,118,129]) N.trees.push([...pt(u,-5.62),1.34]);
        // 彩繪牆、花圃、紅柵門及右側候車亭。
        box(-9.4,-4,6.62,.36,0,1.48,white,true);
        label(-9.4,-3.78,.82,6.61,1.41,SA.uv['校牆']);
        for(let j=0;j<29;j++) box(-12.55+j*.226,-4,.105,.16,1.47,2.17,brick);
        box(-9.4,-3.36,6.74,.74,.07,.32,[160,135,111]);
        box(-9.4,-3.36,6.53,.68,.32,.47,GRN);
        for(let i=0;i<16;i++) box(-12.32+i*.38,-3.21,.17,.21,.46,.54+i%3*.045,i%2?[209,74,70]:[242,169,101]);
        for(let j=0;j<8;j++) box(4.64-j*.14,-5.1,.08,.32,0,1.86,rail,j===3);
        for(const u of [-1.91,2.43,3.25,4.07]) {
          box(u,-2.64,.38,.38,0,.09,rail);
          cone(g,...pt(u,-2.64),.19,.09,.75,[229,84,31]);
          cyl(g,...pt(u,-2.64),.11,.3,.39,white);
        }
        for (const u of [89,94]) box(u,-2.85,.14,.17,0,2.74,rail,true);
        box(91.5,-2.84,5.7,1.93,2.6,2.78,dark);
        box(91.5,-2.94,3.4,.44,.43,.54,BRICK);
        for(const u of [90.1,92.9]) box(u,-2.94,.13,.42,.04,.44,rail);
        label(91.5,-1.84,2.51,3.6,.49,SA.uv['內湖國小']);
      } else {
        floor(7,.27,-6,[80,126,108]);
        const rose=[191,156,137], masonry=[147,90,67];
        canopy(0,-2.22,17.5,5.3,5.37,6.14,rose);
        box(0,-2.22,17.6,5.42,6.14,6.25,STONE);
        box(0,-1,7.4,.66,4.03,4.86,rose);
        label(0,-.63,4.45,7.11,.76,uv);
        for(const sd of [-1,1]) {
          const u=sd*6.12;
          box(u,-2.2,3.38,4,0,5.42,masonry,true);
          box(u,-2.2,3.51,4.11,0,.61,STONE);
          for(let j=0;j<16;j++) box(u,-.18,3.38,.044,.78+j*.28,.8+j*.28,[114,74,56]);
          box(sd*3.59,-1.35,.7,1.25,0,5.45,rose,true);
          for(let i=0;i<4;i++) box(sd*3.59,-1.35,.78+.21*i,1.29+.18*i,4.84+i*.14,5+i*.14,rose);
          // 開啟的綠色校門與兩旁公告欄
          box(sd*2.97,-2.74,.24,3.65,0,1.56,dark,true);
          box(sd*2.97,-2.74,.27,3.48,.65,1.37,pale);
          box(sd*10.66,-.44,5.64,.6,0,2.13,STONE,true);
          for(let j=0;j<4;j++) {
            const x=sd*(8.54+1.4*j);
            box(x,-.11,1.3,.08,.43,1.93,dark);
            box(x,-.05,1.13,.05,.55,1.81,pale);
            for(let k=0;k<4;k++) box(x,-.01,.9,.03,.71+.28*k,.81+.28*k,k===3?brick:glass);
          }
        }
        label(6.12,-.12,3.66,2.91,1.21,SA.uv['麗山']);
        for(let j=-3;j<=3;j++) box(-6.12+j*.23,-.11,.16,.07,3.54+.085*j*j,3.75+.085*j*j,gold);
        for(const sd of [-1,1]) for(let i=0;i<3;i++) {
          box(2.2*sd,-.51-1.74*i,.48,.28,5.28,5.37,white);
          flatPoly(g,[pt(2.2*sd-.24,-.65-1.74*i),pt(2.2*sd+.24,-.65-1.74*i),
            pt(2.2*sd+.24,-.37-1.74*i),pt(2.2*sd-.24,-.37-1.74*i)],5.28,1,white,20,true);
        }
        for (const u of [-101,-91,-83,-75,-65,-54,-42,-34,-24,-16,15,24,33,41]) {
          N.trees.push([...pt(u,u<-13 ? -2.2-.073*u : -1.86),1.36]);
        }
        lishanLots(pt,rot);
      }
    }
    function lishanLots(pt,rot) {
      const g=bank('wall',...pt(10,28),TB), grey=[99,106,106], black=[31,35,39];
      const box=(u,v,w,d,lo,hi,c,solid=false)=>{
        const [x,z]=pt(u,v);
        boxG(g,x,z,w/2,d/2,rot,lo,hi,c);
        if(solid) colliders.push({t:'box',x,z,hx:w/2,hz:d/2,rot,h:hi});
      };
      const shadeCar=[[219,221,216],[61,68,81],[174,183,185],[225,157,39],[99,36,36]];
      for(const lot of [LMP.lishan.lot,LMP.lishan.eastLot]) flatPoly(bank('area',...lot[0],TG),lot,.026,4,grey);
      district.parked=0;
      for (let i=0;i<10;i++) N.trees.push([...pt(i*5-8,51),1.31]);
      for(const v of [16.6,28.5,40.5]) for(let j=0;j<16;j++) {
        const u=-8+j*2.94;
        box(u-1.47,v,.085,5,.03,.053,WHT2);
        if((3*j+Math.round(v*2))%7<2) continue;
        const c=shadeCar[(j*7+Math.round(2*v))%5];
        box(u,v,1.87,4.38,.24,.92,c,true);
        // 斜前擋、後玻璃及車側窗
        const at=(i,j,h)=>{const [x,z]=pt(u+i,v+j);return [x,h,z];};
        const windowQuad=(a,b,c,d)=>{
          for(const tri of [[a,b,c],[a,c,d]]) triBoth(g,...tri,20,[42,60,68]);
        };
        for(const s of [-1,1]) {
          windowQuad(at(-.88,.08+s*1.76,.91),at(.88,.08+s*1.76,.91),at(.8,.23+s*1.16,1.38),at(-.8,.23+s*1.16,1.38));
          windowQuad(at(.88*s,-1.68,.91),at(.88*s,1.84,.91),at(.8*s,1.39,1.38),at(.8*s,-.93,1.38));
          box(u+s*.981,v-.79,.21,.28,.9,1.02,c);
        }
        box(u,v+.23,1.67,2.32,1.38,1.46,c);
        box(u,v,1.71,.15,.91,1.42,c);
        box(u,v-2.21,1.69,.07,.34,.64,black);
        box(u,v-2.26,.49,.07,.4,.58,WHT2);
        box(u,v-2.22,.78,.04,.69,.8,black);
        for(const s of [-1,1]) {
          box(u+s*.66,v-2.21,.46,.07,.68,.84,j%2?BRICK:WHITE);
          for(const t of [-1,1]) box(u+s*.84,v+t*1.43,.27,.61,.04,.51,black);
        }
        district.parked++;
      }
      for (const [a,b,v] of [[-12,39,12.5],[51,67,13.5]]) {
        for(let i=a;i<=b;i+=2) box(i,v,.08,.08,0,1.46,grey);
        for(let i=0;i<7;i++) box((a+b)/2,v,b-a,.047,.13+i*.21,.15+i*.21,grey);
        box((a+b)/2,v,b-a,.13,0,.14,grey,true);
      }
      const [x,z]=pt(39,12.5);
      box(39,12.5,.12,.12,0,3.3,grey);
      plate(x,2.85,z,-Math.cos(rot),Math.sin(rot),2.35,.78,SA.uv['停車場']);
      // 東側鐵皮棚與工地圍籬
      for(const u of [52,59,66]) for(const v of [16,27]) box(u,v,.17,.16,0,3.74,grey,true);
      box(59,21.5,15,12,3.64,3.83,STONE);
      box(59,27,14,.17,0,3.67,grey,true);
      for(let i=0;i<13;i++) {
        const u=63+i*2.17;
        box(u,-2.45,2.17,.25,0,1.81,[161,197,218],true);
        for(const y of [.12,.46,1,1.41]) box(u,-2.3,2.17,.08,y,y+.15,[69,124,157]);
        box(u-1,-2.26,.11,.17,0,1.96,grey);
      }
      const [cx,cz]=pt(77,-2.2);
      plate(cx,1.21,cz,Math.cos(rot),-Math.sin(rot),3.7,.93,SA.uv['施工中']);
      box(73,-9,5,3,0,1.14,black,true);
      box(73,-9,4.81,2.91,1.14,2.6,[30,104,94]);
      box(74,-9,1.93,2.4,2.6,3.84,[40,55,60]);
      for(let i=0;i<22;i++) {
        for (const s of [-1,1]) box(72-.46*i,-9+s*.51,.63,.13,2.3+i*.68,3.18+i*.68,[43,106,90]);
        box(72-.46*i,-9,.16,1.19,2.36+i*.68,2.53+i*.68,grey);
      }
      box(62.4,-9,.047,.047,6.4,17.36,black);
      box(62.4,-9,.45,.45,6,6.45,[231,160,46]);
    }
    // 在場地的長短軸上畫球場與泳道，跟著地圖方向旋轉。
    function surface(P) {
      const [x,z] = cenOf(P), g = bank('area',x,z,TG), posts = bank('wall',x,z,TB);
      const W = i => Math.hypot(P[(i+1)%4][0]-P[i][0],P[(i+1)%4][1]-P[i][1]);
      const i = W(0)>W(1) ? 0 : 1, L = W(i), w = W(1-i);
      const ux=(P[i+1][0]-P[i][0])/L, uz=(P[i+1][1]-P[i][1])/L;
      const pt = (u,v) => [x+ux*u-uz*v,z+uz*u+ux*v];
      function panel(u,v,l,d,y,h,c) { boxG(posts,...pt(u,v),l/2,d/2,rotOf(ux,uz),y,h,c); }
      const mark = (u,v,l,d,c=WHITE,y=0.088) => {
        const p = (a,b) => { const [x,z] = pt(u+a*l/2,v+b*d/2); return [x,y,z]; };
        quad3(g,[p(-1,-1),p(-1,1),p(1,1),p(1,-1)],[[0,0],[0,1],[1,1],[1,0]],20,c);
      };
      return {x,z,g,L,w,pt,panel,mark};
    }
    function courts(P, count, across = false) {
      const {L,w,pt,g,panel,mark} = surface(P);
      if (across) {
        mark(0,0,L,w,[73,132,124],0.076);
        for(let j=0;j<count;j++) {
          const mid=(j-(count-1)/2)*L/count, side=L/(2*count)-.1;
          courts([pt(mid-side,-15),pt(mid+side,-15),pt(mid+side,15),pt(mid-side,15)],1);
        }
        return;
      }
      const len = Math.min(27,L/count-1.9), width = Math.min(14,w-1.5);
      mark(0,0,L,w,[73,132,124],0.078);
      for (let j=0;j<count;j++) {
        const mid = (j-(count-1)/2)*L/count;
        mark(mid,0,0.12,width);
        fan(g,...pt(mid,0),1.95,0.091,WHITE,24);
        fan(g,...pt(mid,0),1.82,0.095,[66,121,132],24);
        for (const sign of [-1,1]) {
          const u = mid+sign*len/2;
          mark(mid,sign*width/2,len,0.14);
          mark(u,0,0.14,width);
          mark(u-sign*2.35,0,4.52,4.2,[173,97,67],0.084);
          for (const sd of [-1,1]) mark(u-sign*2.35,sd*2.1,4.7,0.12);
          mark(u-sign*4.7,0,0.12,4.3);
          panel(u+sign*0.48,0,0.16,0.18,0,3.15,[45,75,86]);
          panel(u-sign*0.15,0,1.42,0.15,2.86,3.04,STONE);
          panel(u-sign*0.86,0,0.11,1.82,2.85,3.98,WHITE);
          panel(u-sign*1.16,0,0.56,0.53,3.03,3.11,[198,65,27]);
          colliders.push({t:'circle',x:pt(u+sign*0.48,0)[0],z:pt(u+sign*0.48,0)[1],r:0.14,h:3.15});
        }
      }
    }
    function sports(L, elementary) {
      if (L.track) {
        const P = L.track, [x,z] = cenOf(P), g = bank('area',x,z,TG);
        // 每條跑道只畫環帶。球場與標線用同一種地面材質，遠看不會被深度偏移蓋掉。
        let outer=P;
        const stripe=(inset,col)=>{
          const inner=grow(P,-inset), n=P.length;
          g.grow(2*n,6*n);
          const k=g.v;
          for (const ring of [outer,inner]) for (const [x,z] of ring) g.vert(x,.035,z,x/4,z/4,...col,0);
          for (let i=0;i<n;i++) {
            const a=k+i,b=k+(i+1)%n;
            const dx=outer[(i+1)%n][0]-outer[i][0], dz=outer[(i+1)%n][1]-outer[i][1];
            if (dz*(inner[i][0]-outer[i][0])>dx*(inner[i][1]-outer[i][1])) {
              g.tri(a,b,a+n); g.tri(b,b+n,a+n);
            } else {
              g.tri(a,a+n,b); g.tri(b,a+n,b+n);
            }
          }
          outer=inner;
        };
        for (let lane=1;lane<=5;lane++) {
          stripe(lane*1.04-.13,[177,80,58]);
          stripe(lane*1.04,WHITE);
        }
        flatPoly(g,outer,.035,4,[100,143,77]);
      }
      if (L.field) {
        const {mark,L:len,w} = surface(L.field);
        mark(0,0,len,w,[86,148,89],0.069);
        for (const sd of [-1,1]) {
          mark(sd*len/2,0,0.13,w); mark(0,sd*w/2,len,0.13);
        }
        mark(0,0,0.12,w);
      }
      if (L.court) courts(L.court,elementary?3:2,elementary);
      if (L.southCourt) courts(L.southCourt,1);
      if (L.pool) {
        const {L:len,w,mark,panel} = surface(L.pool);
        mark(0,0,len+2.6,w+2.6,[196,203,199],0.055);
        mark(0,0,len,w,[58,147,186],0.061);
        for (let j=0;j<6;j++) {
          const v = (j-2.5)*w/6;
          mark(0,v,len-1.6,0.13,[33,85,117],0.07);
          if (j) mark(0,v-w/12,len,0.11,WHITE);
          panel(len/2+0.43,v,0.58,0.68,0.07,0.51,[228,222,205]);
        }
      }
      for (const P of [L.play,L.preschool]) if (P) {
        const [x,z] = cenOf(P), g = bank('wall',x,z,TB);
        flatPoly(bank('area',x,z,TG),P,0.065,3,[208,148,75]);
        for (const dx of [-1.15,1.15]) for (const dz of [-1,1]) cyl(g,x+dx,z+dz,0.1,0,2.62,[54,114,128]);
        boxG(g,x,z,1.36,1.16,0,1,1.22,BRICK);
        cone(g,x,z,2.12,2.55,3.61,[198,82,50],8);
        for (let j=0;j<5;j++) boxG(g,x+1.5+j*0.37,z,0.19,0.66,0,0.08,1.14-0.2*j,[74,141,162]);
        colliders.push({t:'box',x:x+0.92,z,hx:2.25,hz:1.2,rot:0,h:2.55});
      }
      if (L.stage) {
        const {L:len,w,panel} = surface(L.stage);
        panel(0,0,len+1.48,w+1.3,3.68,3.98,elementary ? [167,84,64] : [70,117,125]);
        for (const s of [-1,1]) panel(s*(len/2-0.25),0,0.42,w+0.35,0,3.69,WHT2);
      }
    }
    for (const id of ['nhps','lishan']) {
      const L = LMP[id]; if (!L) continue;
      const elementary = id==='nhps', gate = L.sign?.p;
      edgeRun(L.p,5.6,(mx,mz,hl,rot) => {
        if (gate && Math.hypot(mx-gate[0],mz-gate[1])<(elementary?12:13)) return;
        if (elementary && wing && mz>1100 && mx>=950 && Math.abs(gateCoords([mx,mz])[1]-7)<3) {
          // 放寬後的車道佔到原校界，沿南翼內縮到人行道。白色框、鏤空磚牆。
          mx-=1.1; mz-=3.02;
          const g=bank('wall',mx,mz,TB);
          boxG(g,mx,mz,hl+.02,.17,rot,0,.75,WHT2);
          boxG(g,mx,mz,hl+.02,.18,rot,1.74,2,WHT2);
          boxG(g,mx+Math.cos(rot)*hl,mz-Math.sin(rot)*hl,.18,.24,rot,0,2.1,WHT2);
          for(let j=-8;j<=8;j++) boxG(g,mx+Math.cos(rot)*hl*j/9,mz-Math.sin(rot)*hl*j/9,.055,.07,rot,.74,1.75,BRICK);
          for(const y of [1.04,1.4]) boxG(g,mx,mz,hl,.08,rot,y,y+.08,BRICK);
          colliders.push({t:'box',x:mx,z:mz,hx:hl,hz:.19,rot,h:2});
          return;
        }
        const g = bank('wall',mx,mz,TB);
        boxG(g,mx,mz,hl+0.04,0.2,rot,0,0.85,elementary ? BRICK : WHT2);
        boxG(g,mx,mz,hl+0.04,0.1,rot,1.66,1.76,STONE);
        for (let j=-5;j<=5;j++) {
          const u = hl*j/5.5;
          boxG(g,mx+Math.cos(rot)*u,mz-Math.sin(rot)*u,0.033,0.045,rot,0.85,1.7,[61,85,82],20,false);
        }
        boxG(g,mx+Math.cos(rot)*hl,mz-Math.sin(rot)*hl,0.22,0.25,rot,0,2,elementary ? WHT2 : BRICK);
        colliders.push({t:'box',x:mx,z:mz,hx:hl+0.1,hz:0.27,rot,h:1.76});
      });
      if (gate) schoolEntrance(id,elementary);
      sports(L,elementary);
    }

    // 大港墘公園。保留南面大草地，步道及遊戲區都沿用各自的 OSM 輪廓。
    const DG = LMP.dgq;
    if (DG) {
      const g=bank('wall',295,1255,TB), floor=bank('area',295,1255,TG);
      const wood=[122,79,52], iron=[53,63,67], turf=[102,150,61], blue=[44,132,187];
      const sand=[246,177,68], orange=[235,126,41], steel=[195,197,187];
      const block=(x,z,w,d,lo,hi,c,rot=0,solid=false)=>{
        boxG(g,x,z,w/2,d/2,rot,lo,hi,c);
        if(solid) colliders.push({t:'box',x,z,hx:w/2,hz:d/2,rot,h:hi});
      };
      const ribbon=(P,w,y,c)=>{
        strip('walk',P,w,y,c,2,TG);
        for(const [x,z] of P) disc('walk',x,z,w/2,y,c,2,12);
      };
      district.paths=0;
      for(const [key,path] of Object.entries(DG)) if(key.startsWith('walk')) {
        ribbon(path,key==='walk606065882'?3.8:2.65,.057,[212,209,202]);
        district.paths++;
      }
      flatPoly(floor,DG.plaza,.063,3,[198,194,188]);
      flatPoly(floor,grow(DG.plaza,-1.6),.067,3,[167,100,78]);
      flatPoly(floor,grow(DG.plaza,-3.2),.071,3,[214,208,195]);
      flatPoly(floor,DG.parking,.065,4,[118,120,118]);
      flatPoly(floor,DG.ramp,.079,3,[72,75,73]);
      for(const s of [-1,1]) block(275+s*3.72,1209+s*1.79,.37,18,.05,1.12,STONE,-.446,true);
      block(277,1205,7.53,8,2.61,2.89,steel,-.446);
      for(const s of [-1,1]) block(277+s*3.5,1205+s*1.69,.29,7.85,.05,2.62,STONE,-.446,true);
      plate(278.78,2.28,1201.33,-.902,-.432,3.23,.67,SA.uv['停車場']);
      // 樹池坐凳，木條逐段沿切線排列，不能把樹放在步道中央。
      N.trees=N.trees.filter(([x,z])=>!inPoly(DG.play,x,z) && !inPoly(DG.ropes,x,z) &&
        !inPoly(DG.plaza,x,z) && !inPoly(DG.ramp,x,z));
      // 草坪周圍的行道樹。先排除遊具和步道，避免樹幹擋住路線。
      const tracks=Object.entries(DG).filter(([k])=>k.startsWith('walk')).map(([,path])=>path);
      for (let x=228;x<398;x+=9) for(let z=1171;z<1376;z+=10) {
        const X=x+3*Math.sin(z), Z=z+2*Math.cos(x);
        if (!inPoly(DG.p,X,Z) || (X>250&&X<339&&Z>1280&&Z<1342) ||
            (X>261&&X<334&&Z>1181&&Z<1277) || inPoly(DG.parking,X,Z) ||
            Math.hypot(X-348,Z-1191)<10 || hh(x,z)<.39) continue;
        if(tracks.some(path=>path.some(([a,b],i)=>i && segD2(X,Z,a,b,...path[i-1])<9))) continue;
        N.trees.push([X,Z,1.02+hh(z,x)*.62]);
      }
      const parkTrees=[[270,1298],[282,1305],[294,1303],[302,1294],[287,1294]];
      flatPoly(floor,[[255,1289],[278,1274],[302,1280],[311,1296],[296,1311],[266,1306]],.066,3,[206,202,191]);
      for(const [x,z] of parkTrees) {
        N.trees.push([x,z,1.04]);
        for(let i=0;i<24;i++) {
          const a=i*TAU/24, px=x+1.38*Math.cos(a), pz=z+1.38*Math.sin(a);
          block(px,pz,.35,.52,.43,.55,wood,Math.PI/2-a);
          if(i%4===0) block(px,pz,.17,.44,.07,.44,STONE,Math.PI/2-a);
        }
        colliders.push({t:'circle',x,z,r:1.61,h:.55});
      }
      for(const [x,z] of [[298,1221],[307,1225],[285,1226],[273,1234],[327,1283],[260,1318],[300,1344],[344,1315]]) {
        for(let i=0;i<6;i++) block(x,z+i*.116,3.1,.105,.47,.54,wood);
        for(const s of [-1,1]) block(x+s*1.17,z+.28,.17,.6,.06,.48,iron);
        colliders.push({t:'box',x,z:z+.28,hx:1.55,hz:.35,rot:0,h:.54});
      }
      for(const [x,z] of [[298,1193],[321,1197],[325,1211],[296,1221],[265,1249],[281,1274],[319,1270],
        [249,1304],[273,1345],[305,1351],[336,1330],[349,1293],[369,1268],[352,1211]]) {
        cyl(g,x,z,.09,0,4.23,iron);
        cyl(g,x,z,.21,0,.45,iron);
        cyl(g,x,z,.32,4.19,4.36,[251,231,168]);
        cone(g,x,z,.53,4.36,4.52,iron,12);
        colliders.push({t:'circle',x,z,r:.16,h:4.36});
      }
      // 藍黃軟墊、蜿蜒的木棧道、蹺蹺板與攀爬區。
      flatPoly(floor,DG.play,.077,3,sand);
      flatPoly(floor,DG.ropes,.079,3,[151,179,92]);
      ribbon([[277,1243],[283,1246],[286,1251],[292,1252],[298,1247]],6.45,.085,blue);
      ribbon([[294,1255],[292,1259],[290,1263]],4.53,.085,blue);
      ribbon([[266,1255],[268,1242],[273,1234],[282,1230],[295,1233],[309,1239],[320,1235]],1.72,.082,wood);
      for(const [x,z] of [[280,1255],[285,1258]]) {
        cyl(g,x,z,.17,.09,.81,iron);
        block(x,z,3.77,.39,.68,.88,sand);
        for(const s of [-1,1]) {
          block(x+s*1.65,z,.52,.47,.87,.94,orange);
          block(x+s*1.25,z,.07,.09,.86,1.17,iron);
          block(x+s*1.25,z,.08,.51,1.14,1.23,BRICK);
          block(x+s*1.6,z,.3,.37,.09,.34,iron);
        }
        colliders.push({t:'box',x,z,hx:1.9,hz:.26,rot:0,h:1});
      }
      for(let i=0;i<7;i++) {
        const x=314-i*1.42,z=1249+i*2.5;
        for(const s of [-1,1]) {
          cyl(g,x+s*1.83,z,.124,.06,2.31,wood);
          if(i) for(const y of [.47,1.52,2.15]) block(x+s*1.83+.71,z-1.25,.053,2.91,y,y+.046,iron,-.516);
        }
        block(x,z,3.74,.26,.31,.49,wood,0,true);
      }
      // 草坡下的拱形涵洞，內壁、兩個洞口和外側分開畫，中央可以穿過。
      const quad=(a,b,c,d,col)=>{
        triBoth(g,a,b,c,20,col);
        triBoth(g,a,c,d,20,col);
      };
      const arch=(i,r,d)=>[290+r*Math.cos(i*Math.PI/20),.08+r*Math.sin(i*Math.PI/20),1247+d];
      for(let i=0;i<20;i++) {
        quad(arch(i,1.68,-2),arch(i+1,1.68,-2),arch(i+1,1.68,2),arch(i,1.68,2),[80,86,77]);
        for(const s of [-1,1]) {
          quad(arch(i,1.68,s*2),arch(i+1,1.68,s*2),arch(i+1,2,s*2),arch(i,2,s*2),turf);
          quad(arch(i,2,s*2),arch(i+1,2,s*2),arch(i+1,2.56,0),arch(i,2.56,0),shade(turf,.81+i*.013));
        }
      }
      for(const s of [-1,1]) colliders.push({t:'box',x:290+s*1.9,z:1247,hx:.53,hz:1.88,rot:0,h:2.1});
      // 溜滑梯從草坡頂接到軟墊，兩旁有低護邊和橘色扶手。
      const slope=(x,w,dy,c)=> {
        const line=[[1236,.09],[1239,2.56],[1241,2.56],[1245, .42],[1246,.26]];
        for(let i=1;i<line.length;i++) {
          const at=(j,s)=>[x+s*w,line[j][1]+dy,line[j][0]];
          quad(at(i-1,-1),at(i,-1),at(i,1),at(i-1,1),c);
          if(!dy) for(const s of [-1,1]) {
            const a=at(i-1,s),b=at(i,s);
            quad(a,b,[b[0],.087,b[2]],[a[0],.087,a[2]],turf);
          }
        }
      };
      slope(285,3.5,0,turf);
      slope(285,1,.04,steel);
      for(const s of [-1,1]) {
        slope(285+s*1.08,.105,.16,WHT2);
        for(let i=0;i<6;i++) cyl(g,285+s*1.34,1239+i*.38,.058,2.54,3.47,orange);
        block(285+s*1.34,1240,.12,2.1,3.42,3.54,orange);
      }
      for(let i=0;i<10;i++) block(282.74,1244.66-.42*i,1.23,.47,.07,.34+.25*i,STONE);
      colliders.push({t:'box',x:285,z:1241,hx:3.43,hz:4.7,rot:0,h:2.55});
      if (DG.sign) {
        const {p:[x,z],ang}=DG.sign, rot=-ang;
        block(x,z,4.47,.9,0,2.04,[43,73,51],rot,true);
        block(x,z,4.86,1.46,0,.31,STONE,rot);
        plate(x-.47*Math.sin(ang),1.18,z+.47*Math.cos(ang),Math.cos(ang),Math.sin(ang),4.18,1.36,lmUV('dgq'));
      }
    }

    // ---- 西湖圖書館（照片 1、3、4、5、6）：灰白小口磁磚（牆的格子 25）、圓弧的角、2 樓的弧形玻璃雨庇、直立的館名 ----
    const LB = LMP.lib;
    if (LB) {
      const P = LB.p, c = cenOf(P), g2 = bank('wall', c[0], c[1], TB), top = 17.5;
      for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.3) continue;
        wallQ(g2, a[0], a[1], b[0], b[1], 0, 4.2, 0, Math.max(1, Math.round(L / 6)), 0, 1, 25, [216, 220, 222], [230, 232, 234]);
        wallQ(g2, a[0], a[1], b[0], b[1], 4.2, top, 0, Math.max(1, Math.round(L / 6)), 0, (top - 4.2) / 6.4, 25, [230, 232, 234]); }
      flatPoly(g2, P, top, 6, [206, 206, 200], 18);
      { // 圓弧的角（照片 西湖圖書館-1、-5）：東南角一座圓的量體
        const a = P[0], b = P[1], cx = (a[0] + b[0]) / 2, cz = (a[1] + b[1]) / 2;
        cyl(g2, cx, cz, 5.2, 0, top, [228, 230, 232], 10, 25, true);
        // 面向路口的弧面連窗，延續到港墘路側的外牆。
        for(let j=0;j<4;j++) {
          const y=5.1+j*3.14;
          cyl(g2,cx,cz,5.29,y,y+1.85,[60,83,102],24,20,false);
          cyl(g2,cx,cz,5.36,y-.19,y,[199,211,212],24,20,false);
          for(let i=0;i<24;i++) {
            const a=i*Math.PI/12;
            boxG(g2,cx+Math.cos(a)*5.28,cz+Math.sin(a)*5.28,.065,.065,0,y,y+1.87,[183,198,203]);
          }
          for(let i=P.length-2;i<P.length;i++) {
            const F=facade(g2,P[i],P[(i+1)%P.length]),m=F.L/2;
            F.box(m,.08,F.L,.19,y,y+1.85,[64,85,101]);
            F.box(m,.19,F.L,.38,y-.19,y,[208,215,217]);
            for(let u=.8;u<F.L;u+=1.6) F.box(u,.18,.09,.1,y,y+1.85,[197,206,209]);
          }
        }
        cyl(g2, cx, cz, 5.6, 4.0, 4.5, [214, 218, 220], 10, 20, false); // 2 樓的弧形玻璃雨庇
      }
      boxG(g2, c[0], c[1], 1.6, 1.6, 0, top, top + 3.2, [226, 228, 230], 25); // 樓梯間
      const bx = P[P.length - 1]; boxG(g2, bx[0], bx[1], 1.5, 1.5, 0, 0, top + 4.5, [226, 230, 232], 25); // 館名的那道高牆（直立的字）
      const k0 = colliders.length;
      for (const [x, z, hx, hz] of [[c[0], c[1], 14, 14]]) colliders.push({ t: 'box', x, z, hx, hz, rot: 0, h: top });
      // 第 9 批（路變大）：江南街讓開以後車子開得到圖書館的每一面牆，原本只有中間一個 14×14 的箱子（邊上撞得進去 12 公尺）；
      //   每一面牆往裡面加一道 3 公尺厚的牆、圓角＝圓柱；全部同一個 g（越野車一次壓扁整棟）
      for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1) continue;
        let nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L; const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2; if (!inPoly(P, mx + nx * 0.6, mz + nz * 0.6)) { nx = -nx; nz = -nz; }
        colliders.push({ t: 'box', x: mx + nx * 1.5, z: mz + nz * 1.5, hx: L / 2, hz: 1.5, rot: rotOf(b[0] - a[0], b[1] - a[1]), h: top }); }
      { const a = P[0], b = P[1]; colliders.push({ t: 'circle', x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, r: 5.2, h: top }); }
      for (let i = k0; i < colliders.length; i++) colliders[i].g = GB - 1;
      lmSign('lib', 6.5, 1.1, 4.4);
    }

    // ---- 湖光基督教會（照片 1–6）：白色石頭的教堂、正面的大柱廊、鐘樓＋尖塔、十字架、綠色玻璃的雨庇 ----
    const CH = LMP.church;
    if (CH) {
      const P = CH.p.slice().reverse(), c = cenOf(P), g2 = bank('wall', c[0], c[1], TB), top = 15.0, SW = [238, 236, 230];
      const k0 = colliders.length; // 第 9 批（路變大）：教會的碰撞物同一個 g（越野車一次壓扁整棟）
      for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.3) continue;
        wallQ(g2, a[0], a[1], b[0], b[1], 0, top, 0, Math.max(1, Math.round(L / 6)), 0, 1, 20, shade(SW, 0.94), SW); }
      flatPoly(g2, P, top, 6, [214, 212, 206], 18);
      { // 正面沿內湖路的兩段折線，從兩端拉出柱廊。中間的牆比弦線向外凸約一公尺。
        const a = CH.p[2], b = CH.p[0], {L,ux:ex,uz:ez,box} = facade(g2,a,b), ox = ez, oz = -ex;
        for (const [start,end] of [[a,CH.p[1]],[CH.p[1],b]]) {
          const f = facade(g2,start,end);
          for (let i=0;i<3;i++) {
            const u=f.L*(i+.5)/3;
            f.face(u,.04,3.55,.1,3.86,[53,69,73]);
            f.face(u,.09,.07,.1,3.86,SW);
            for (const side of [-1,1]) f.box(u+side*.18,.14,.048,.09,.98,1.82,[183,139,72]);
            f.face(u,.05,2.7,5,10.5,[55,86,94]);
            for(let k=0;k<12;k++) f.face(u,.05,2.7*Math.sqrt(1-(k/12)**2),10.5+k*.11,10.62+k*.11,[55,86,94]);
            for(const dx of [-.72,0,.72]) f.face(u+dx,.1,.09,5,dx?11.6:11.82,SW);
            for(const h of [6.1,9.2,10.48]) f.face(u,.1,2.7,h,h+.095,SW);
            f.box(u,.14,3.12,.28,4.8,5.0,[205,201,188]);
          }
        }
        box(L/2,1.24,L,2.58,3.83,4.05,SW);
        for (let i=0;i<=12;i++) box(2+i*(L-4)/12,3.18,.085,3.55,4.29,4.39,SW);
        const n = Math.max(3, Math.min(6, Math.floor(L / 4.5)));
        for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, px = a[0] + (b[0] - a[0]) * t + ox * 1.6, pz = a[1] + (b[1] - a[1]) * t + oz * 1.6;
          cyl(g2, px, pz, 0.72, 0, 12.2, SW, 8, 20, false); cyl(g2, px, pz, 0.95, 12.2, 12.9, [246, 244, 238], 8, 20, true); // 柱子＋柱頭
          colliders.push({ t: 'circle', x: px, z: pz, r: 0.8, h: 12.9 }); }
        const mx = (a[0] + b[0]) / 2 + ox * 1.6, mz = (a[1] + b[1]) / 2 + oz * 1.6, rot = rotOf(ex, ez);
        boxG(g2, mx, mz, L / 2, 1.1, rot, 12.9, 14.6, [244, 242, 236], 20); // 額枋（上面有刻字）
        boxG(g2, mx, mz, L / 2 + 0.4, 1.4, rot, 14.6, 15.2, [236, 234, 228], 20); // 屋簷
        boxG(g2, (a[0] + b[0]) / 2 + ox * 3.2, (a[1] + b[1]) / 2 + oz * 3.2, L / 2 - 2, 1.7, rot, 4.0, 4.3, col255('#7fa89c'), 20); // 綠色玻璃的雨庇
        const uv = lmUV('church'); if (uv) plate(mx + ox * 1.15, 13.7, mz + oz * 1.15, -ex, -ez, Math.min(12, L - 2), 1.2, uv, false); // 正面的「湖光基督教會」
      }
      { // 鐘樓＋尖塔＋十字架（照片 湖光教會-1、-2、-5）
        const tx = c[0], tz = c[1], g3 = bank('wall', tx, tz, TB);
        boxG(g3, tx, tz, 3.0, 3.0, 0, 0, 20.0, SW, 20, false);
        boxG(g3, tx, tz, 3.4, 3.4, 0, 20.0, 21.0, [246, 244, 238], 20, false); // 鐘樓的檐口
        boxG(g3, tx, tz, 2.4, 2.4, 0, 21.0, 24.5, [242, 240, 234], 20, false); // 鐘的那一層（四面拱窗）
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) boxG(g3, tx + dx * 2.42, tz + dz * 2.42, dx ? 0.05 : 1.0, dx ? 1.0 : 0.05, 0, 21.6, 23.9, [52, 56, 54], 20, false); // 拱窗（暗的）
        cone(g3, tx, tz, 2.6, 24.5, 33.0, [226, 228, 226], 8); // 尖塔
        boxG(g3, tx, tz, 0.12, 0.12, 0, 33.0, 35.4, [70, 70, 68], 20, false); boxG(g3, tx, tz, 0.9, 0.1, 0, 34.0, 34.3, [70, 70, 68], 20, false); // 十字架
        colliders.push({ t: 'box', x: tx, z: tz, hx: 3.2, hz: 3.2, rot: 0, h: 21 });
      }
      for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; colliders.push({ t: 'box', x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, hx: Math.hypot(b[0] - a[0], b[1] - a[1]) / 2, hz: 0.4, rot: rotOf(b[0] - a[0], b[1] - a[1]), h: top }); }
      for (let i = k0; i < colliders.length; i++) colliders[i].g = GB - 2;
    }

    // ---- 港墘站的出入口：金色的站名牌（照片 港墘站-2）----
    if (LMP.mrt && gq && !NH_MRT_V2) { const uv = lmUV('mrt');
      if (uv) for (const e of N.entr) { const d = Math.hypot(e.p[0] - gq.p[0], e.p[1] - gq.p[1]); if (d > 130) continue; const ux = Math.cos(e.ang), uz = Math.sin(e.ang); plate(e.p[0] - uz * 2.1, 2.6, e.p[1] + ux * 2.1, ux, uz, 3.4, 0.62, uv, true); }
    }
  }

  // ==== 樹（250 公尺一格 InstancedMesh：樹幹＋樹冠一個網格；山上的樹另外一個）====
  const treeGeo = (() => {
    const g = new Geo(false), TR = col255('#6b4f37'), L1 = col255('#4f7a3a'), L2 = col255('#3f6a31');
    boxG(g, 0, 0, 0.14, 0.14, 0, 0, 2.6, TR, 0, false);
    const ico = new THREE.IcosahedronGeometry(1.9, 0).toNonIndexed(), p = ico.attributes.position; g.grow(p.count, p.count);
    for (let i = 0; i < p.count; i += 3) { const k = g.v; for (let j = 0; j < 3; j++) { const y = p.getY(i + j); const c = y > 0.5 ? L1 : L2; g.vert(p.getX(i + j) * 1.15, 3.6 + y * 0.9, p.getZ(i + j) * 1.15, 0, 0, c[0], c[1], c[2], 0); } g.tri(k, k + 1, k + 2); }
    ico.dispose(); return g.geometry();
  })();
  const hillTreeGeo = (() => { // 山上的樹：遠遠看的，一個八面體（8 個三角形，沒有樹幹）
    const g = new Geo(false), L1 = col255('#4a7036'), L2 = col255('#3b5f2e'), o = new THREE.OctahedronGeometry(2.1, 0), p = o.attributes.position; g.grow(p.count, p.count);
    for (let i = 0; i < p.count; i += 3) { const k = g.v; for (let j = 0; j < 3; j++) { const y = p.getY(i + j), c = y > 0.3 ? L1 : L2; g.vert(p.getX(i + j), 2.2 + y * 1.3, p.getZ(i + j), 0, 0, c[0], c[1], c[2], 0); } g.tri(k, k + 1, k + 2); }
    o.dispose(); return g.geometry();
  })();
  const treeTiles = new Map(), TT = 250, M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), SC = new THREE.Vector3(), PV = new THREE.Vector3(), UPV = new THREE.Vector3(0, 1, 0);
  const addTree = (x, y, z, s, hill = false) => { const key = hill ? 'hill' : Math.floor((x - AX) / TT) + ',' + Math.floor((z - AZ) / TT); let L = treeTiles.get(key); if (!L) treeTiles.set(key, (L = [])); L.push(x, y, z, s); };
  const treeCols = []; // 第 9 批：碰撞物記著是哪一格的第幾棵（越野車輾到 → 那一棵壓扁：crush.js 改 InstancedMesh 的矩陣）
  const gates=[N.lm?.nhps?.sign,wing, N.lm?.lishan?.sign].filter(Boolean);
  const inGate = (x,z) => gates.some(({p,ang}) => {
    const a=x-p[0], b=z-p[1], u=a*Math.cos(ang)+b*Math.sin(ang), v=b*Math.cos(ang)-a*Math.sin(ang);
    return v<6 && v>-26 && Math.abs(u)<(v>-4 ? 12 : 4.6);
  });
  let nSkipT = 0;
  for (const [x, z, s] of N.trees) { if (inGate(x,z) || NS.noTree(x, z) || (N.mrtIn && N.mrtIn(x, z))) { nSkipT++; continue; } addTree(x, 0, z, s); if (inBox(x, z)) { const c = { t: 'circle', x, z, r: 0.25, h: 3, tk: Math.floor((x - AX) / TT) + ',' + Math.floor((z - AZ) / TT), ti: treeTiles.get(Math.floor((x - AX) / TT) + ',' + Math.floor((z - AZ) / TT)).length / 4 - 1 }; colliders.push(c); treeCols.push(c); } }
  // 第 72 批：路邊的東西（機車、停著的車、大王椰子、路燈、公車亭、紅綠燈、變電箱、圍牆、擋土牆、工地、路牌、腳踏車站、燈箱招牌）；要在 signMesh 做出來以前（工地的「施工」牌用 plate）
  const NSB = nhStreetBuild({ S: NS, N, nx, nz, deg, jR, bank, boxG, cylG, wallQ, quad3, flatPoly, colliders, addTree, TB, TG, inBox, cv, fitFont, mats, aniso, Geo, workUV: SA.uv['b' + bIdx((b) => b.t === 'work')], GB, roadAt, AX, AZ, names: D.names, plate, shopPlate, shopUV: () => shopUV(shopN++) }); // 第 76 批：三條街的燈箱六成用每家店自己的招牌
  const signMesh = new THREE.Mesh(sg.geometry(), mats.sign); signMesh.name = 'nh-signs'; signMesh.matrixAutoUpdate = false;
  const shopMesh = new THREE.Mesh(shg.geometry(), mats.shop); shopMesh.name = 'nh-shops'; shopMesh.matrixAutoUpdate = false; // 第 76 批：店的招牌一個 mesh（跟路名牌一樣）
  { // 山上的樹（遠遠看的）：範圍外面一圈，山腳 4 公尺以上；近的密一點
    const R3 = rng(8); let n = 0;
    for (let tries = 0; n < 2600 && tries < 40000; tries++) {
      const x = BX0 - 550 + R3() * (BX1 + 650 - BX0 + 550), z = BZ0 - 800 + R3() * (BZ1 - BZ0 + 1350), d = boxD(x, z); if (d < 16 || R3() > 1.25 - d / 600) continue;
      const h = hillH(x, z); if (h < 4) continue; if (typeof inRest === 'function' && (inRest(x, z, 12) || vdNear(x, z, 3))) continue; const s = 1.8 + R3() * 1.6; addTree(x, ringAt(x, z) - 0.3, z, s, true); n++; // 第 92 批：休息站、高架橋、交流道上面不種
      const c = { t: 'circle', x, z, r: 0.55, h: 4.9 * s, tk: 'hill', ti: treeTiles.get('hill').length / 4 - 1 }; colliders.push(c); treeCols.push(c); // 第 27 批：山開得上去了，樹要擋（怪獸卡車輾得扁）
    }
  }
  const treeMeshes = [];
  for (const [key, L] of treeTiles) {
    const n = L.length / 4, m = new THREE.InstancedMesh(key === 'hill' ? hillTreeGeo : treeGeo, mats.tree, n); m.name = 'nh-trees-' + key;
    let cx = 0, cz = 0; const col = new THREE.Color();
    for (let i = 0; i < n; i++) { const x = L[i * 4], y = L[i * 4 + 1], z = L[i * 4 + 2], s = L[i * 4 + 3]; Q.setFromAxisAngle(UPV, hh(i, 70) * TAU); M4.compose(PV.set(x, y, z), Q, SC.set(s, s * (0.85 + hh(i, 71) * 0.3), s)); m.setMatrixAt(i, M4); col.setRGB(0.85 + hh(i, 72) * 0.25, 0.9 + hh(i, 73) * 0.15, 0.85 + hh(i, 74) * 0.2); m.setColorAt(i, col); cx += x; cz += z; }
    m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); m.userData.c = [cx / n, cz / n]; m.userData.hill = key === 'hill'; treeMeshes.push(m);
  }
  { const byKey = new Map(treeMeshes.map((m) => [m.name.slice(9), m])); for (const c of treeCols) { c.im = byKey.get(c.tk) || null; delete c.tk; } }
  for (const m of NSB.meshes) treeMeshes.push(m); // 第 72 批：機車、停著的車、大王椰子（跟樹一樣 250 公尺一格、400 公尺外不畫）

  // ==== 全部放進 group ====
  const group = new THREE.Group(); group.name = 'neihu';
  let tris = 0, meshes = 0; const tileMeshes = [];
  const upperTiles=[];
  const ORDER = ['ground', 'area', 'walk', 'road', 'paint', 'wall', 'sign2', 'sign3'];
  for (const [key, b] of [...banks.entries()].sort((p, q) => ORDER.indexOf(p[1].mat) - ORDER.indexOf(q[1].mat))) {
    const lowerCount=b.g.ni;
    if(b.g.upperRows) for(const indices of b.g.upperRows) {
      b.g.grow(0,indices.length);
      b.g.i.set(indices,b.g.ni);b.g.ni+=indices.length;
    }
    if (!b.g.v) continue; const m = new THREE.Mesh(b.g.geometry(), mats[b.mat]); m.name = 'nh-' + key; m.matrixAutoUpdate = false; m.updateMatrix();
    if(b.g.upperRows) upperTiles.push([m.geometry,lowerCount]);
    m.userData.c = [b.cx, b.cz]; m.userData.r = b.size * 0.75; m.userData.far = b.mat === 'paint' ? 420 : b.mat === 'sign2' || b.mat === 'sign3' ? 700 : b.mat === 'wall' ? 1300 : 1500;
    group.add(m); tileMeshes.push(m); tris += b.g.ni / 3; meshes++;
  }
  group.add(hillMesh, signMesh, shopMesh); meshes += 3; tris += hillTris + sg.ni / 3 + shg.ni / 3;
  for (const m of treeMeshes) { group.add(m); meshes++; tris += m.count * (m.geometry.index.count / 3); }
  if (V.group) V.group.add(group);

  // ==== 地面種類（surfaceAt）：2 公尺一格，第一次問才算 ====
  const roadAt2 = mkRoadGrid();
  { // 修 10（npc.js）：在車走的路（cls ≤ 4）上嗎（走路的人行道不能在這裡）；10 公尺一格
    const G = 10, grid = new Map(), key = (i, j) => i * 73856093 + j;
    N.roads.forEach((r) => { if (r.cls > 4) return; for (let k = 1; k < r.n.length; k++) { const a = r.n[k - 1], b = r.n[k], m = r.w / 2; for (let i = Math.floor((Math.min(nx(a), nx(b)) - m) / G); i <= Math.floor((Math.max(nx(a), nx(b)) + m) / G); i++) for (let j = Math.floor((Math.min(nz(a), nz(b)) - m) / G); j <= Math.floor((Math.max(nz(a), nz(b)) + m) / G); j++) { const kk = key(i, j); let L = grid.get(kk); if (!L) grid.set(kk, (L = [])); L.push(nx(a), nz(a), nx(b), nz(b), (r.w / 2 - 0.2) ** 2); } } });
    V.npcOnRoad = (x, z) => { const L = grid.get(key(Math.floor(x / G), Math.floor(z / G))); if (L) for (let i = 0; i < L.length; i += 5) if (segD2(x, z, L[i], L[i + 1], L[i + 2], L[i + 3]) < L[i + 4]) return true; return false; };
  }
  const grassAreas = N.areas.filter((a) => a.t === 'park' || a.t === 'pitch');
  const SX0 = BX0 - 20, SZ0 = BZ0 - 20, SNX = Math.ceil((BX1 - BX0 + 40) / 2), SNZ = Math.ceil((BZ1 - BZ0 + 40) / 2), SM = new Uint8Array(SNX * SNZ).fill(255);
  const LB = LK.box, LGN = Math.ceil((LB[2] - LB[0]) / 2), LGM = Math.ceil((LB[3] - LB[1]) / 2), LG = new Uint8Array(LGN * LGM); // 聯外道路：2 公尺一格（0 還沒算、1 在路上、2 不在）
  const inLink = (x, z) => {
    if (z < LINK_J[1]) return false; // 路口以北是越野車場的水泥路（村子那邊）：不算聯外道路（不然 V.route 會以為人已經在內湖那邊，算出繞一大圈的路線）
    if (x < LB[0] || x >= LB[2] || z < LB[1] || z >= LB[3]) return false;
    const i = Math.floor((x - LB[0]) / 2), j = Math.floor((z - LB[1]) / 2), k = j * LGN + i;
    if (!LG[k]) { const L = linkDist(LB[0] + i * 2 + 1, LB[1] + j * 2 + 1); LG[k] = L.d <= L.w / 2 + 1 ? 1 : 2; }
    return LG[k] === 1;
  };
  const surfCalc = (x, z) => {
    if (inLink(x, z)) return 0;
    const r = roadAt2(x, z);
    if (r && r.d <= r.r.w / 2 + 0.3) return r.r.cls <= 2 ? 0 : 3;
    if (r && r.d <= r.r.w / 2 + r.r.sw + 0.3) return 3;
    if (!inBox(x, z)) return 1; // 邊外的草地
    for (const a of grassAreas) if (inPoly(a.P, x, z)) return 1;
    return 3; // 水泥地
  };
  const surf0 = V.surfaceAt;
  const inside = (x, z) => inBox(x, z, -20) || inLink(x, z);
  V.surfaceAt = (x, z) => {
    if (inBox(x, z, -20)) { const i = Math.floor((x - SX0) / 2), j = Math.floor((z - SZ0) / 2); if (i >= 0 && j >= 0 && i < SNX && j < SNZ) { const k = j * SNX + i; let v = SM[k]; if (v === 255) v = SM[k] = surfCalc(SX0 + (i + 0.5) * 2, SZ0 + (j + 0.5) * 2); return v; } }
    if (inLink(x, z)) return 0;
    return surf0 ? surf0(x, z) : 0;
  };

  // 站下分隔島與四座交通島。提早開啟懸吊，前輪到路緣前就開始取樣。
  // 地形每個物理步會問很多次，不使用兩公尺的地面種類快取。
  const hBase = V.heightAt, tBase = V.terrainAt, nBase = V.normalAt;
  const inIslandBox = (x,z,b,pad) => x>=b[0]-pad && z>=b[1]-pad && x<=b[2]+pad && z<=b[3]+pad;
  function nearIsland(x, z) {
    if (Math.abs(x - 613) < 60 && Math.abs(z - 1110) < 60) {
      for (const island of trafficIslands) if (inIslandBox(x,z,island.bounds,5)) return true;
    }
    if (!station) return false;
    const dx = x - station.x, dz = z - station.z;
    if (Math.abs(dx) > 215 || Math.abs(dz) > 215) return false;
    const u = dx * station.ux + dz * station.uz;
    return u > -209 && u < 182 && Math.abs(dz * station.ux - dx * station.uz) < 9;
  }
  function islandHeight(x, z) {
    if (!nearIsland(x,z)) return 0;
    if (station) {
      const dx = x - station.x, dz = z - station.z;
      const h = gqMedianHeight(dx * station.ux + dz * station.uz, dz * station.ux - dx * station.uz);
      if (h) return h;
    }
    if (Math.abs(x - 613) > 55 || Math.abs(z - 1110) > 55) return 0;
    for (const {outline:P,bounds} of trafficIslands) {
      if (!inIslandBox(x,z,bounds,.4)) continue;
      if (inPoly(P, x, z)) return 0.15;
      let d2 = Infinity;
      for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
        const a = P[j], b = P[i];
        d2 = Math.min(d2, segD2(x,z,a[0],a[1],b[0],b[1]));
      }
      if (d2 < 0.16) return 0.15 * ss(0.4, 0, Math.sqrt(d2));
    }
    return 0;
  }
  V.nhMedianAt = islandHeight;
  V.heightAt = (x,z) => islandHeight(x,z) || (hBase ? hBase(x,z) : 0);
  V.terrainAt = (x,z) => nearIsland(x,z) || !!(tBase && tBase(x,z));
  const islandNormal = [0,1,0], up = [0,1,0];
  V.normalAt = (x,z) => {
    if (!nearIsland(x,z)) return nBase ? nBase(x,z) : up;
    const dx = islandHeight(x-.05,z) - islandHeight(x+.05,z);
    const dz = islandHeight(x,z-.05) - islandHeight(x,z+.05);
    const length = Math.hypot(dx,.1,dz);
    islandNormal[0] = dx/length; islandNormal[1] = .1/length; islandNormal[2] = dz/length;
    return islandNormal;
  };

  // ==== 路網、路線（V.route）====
  // 點：路的點（0..nN-1）＋聯外道路的點；邊：單行道只有一個方向
  const nN = ND.length / 2, LP = LK.pts, nL = LP.length, NT = nN + nL;
  const PX = new Float64Array(NT), PZ = new Float64Array(NT); for (let i = 0; i < nN; i++) { PX[i] = nx(i); PZ[i] = nz(i); } for (let i = 0; i < nL; i++) { PX[nN + i] = LP[i][0]; PZ[nN + i] = LP[i][1]; }
  const out = Array.from({ length: NT }, () => []), inn = Array.from({ length: NT }, () => []); // [到哪, 長度]
  const edge = (a, b, two, k = 1) => { const L = Math.hypot(PX[b] - PX[a], PZ[b] - PZ[a]) * k; out[a].push(b, L); inn[b].push(a, L); if (two) { out[b].push(a, L); inn[a].push(b, L); } }; // k：小路算長一點（路線走大路，不要鑽巷子）
  const EDGES = []; // 小地圖、投影用：[a, b, 可以 a→b, 可以 b→a, w]
  for (const r of N.roads) for (let k = 1; k < r.n.length; k++) { let a = r.n[k - 1], b = r.n[k]; const fw = r.ow !== -1, bw = r.ow !== 1; const k2 = r.cls <= 2 ? 1 : r.cls === 3 ? 1.1 : 1.35; if (fw) edge(a, b, false, k2); if (bw) edge(b, a, false, k2); EDGES.push([a, b, fw, bw, r.w]); }
  for (let i = 1; i < nL; i++) { edge(nN + i - 1, nN + i, true); EDGES.push([nN + i - 1, nN + i, true, true, LK.w[i]]); }
  for (const [ri, e] of N.ent) { const r = N.roads[ri], ni = r.n[e ? r.n.length - 1 : 0]; edge(nN + nL - 1, ni, true); EDGES.push([nN + nL - 1, ni, true, true, r.w]); }
  const EG = new Map(), EGS = 25, ek = (i, j) => i * 73856093 + j;
  EDGES.forEach((e, ei) => { const [a, b] = e, m = e[4] / 2 + 30; for (let i = Math.floor((Math.min(PX[a], PX[b]) - m) / EGS); i <= Math.floor((Math.max(PX[a], PX[b]) + m) / EGS); i++) for (let j = Math.floor((Math.min(PZ[a], PZ[b]) - m) / EGS); j <= Math.floor((Math.max(PZ[a], PZ[b]) + m) / EGS); j++) { const kk = ek(i, j); let L = EG.get(kk); if (!L) EG.set(kk, (L = [])); L.push(ei); } });
  const trees2 = new Map(); // 目標點 → { dist, next }（往目標的最短路，反著算一次記起來）
  function treeTo(t) {
    let T = trees2.get(t); if (T) return T;
    const dist = new Float64Array(NT).fill(Infinity), next = new Int32Array(NT).fill(-1); dist[t] = 0;
    const hk = new Float64Array(NT * 4 + 8), hv = new Int32Array(NT * 4 + 8); let hn = 0; // 小堆（鍵＝距離）
    const hpush = (k, v) => { let c = hn++; while (c > 0) { const p = (c - 1) >> 1; if (hk[p] <= k) break; hk[c] = hk[p]; hv[c] = hv[p]; c = p; } hk[c] = k; hv[c] = v; };
    hpush(0, t);
    while (hn) {
      const d = hk[0], u = hv[0], lk = hk[--hn], lv = hv[hn]; let c = 0;
      for (;;) { let m = 2 * c + 1; if (m >= hn) break; if (m + 1 < hn && hk[m + 1] < hk[m]) m++; if (hk[m] >= lk) break; hk[c] = hk[m]; hv[c] = hv[m]; c = m; }
      hk[c] = lk; hv[c] = lv;
      if (d > dist[u]) continue;
      const L = inn[u]; for (let i = 0; i < L.length; i += 2) { const v = L[i], nd = d + L[i + 1]; if (nd < dist[v]) { dist[v] = nd; next[v] = u; if (hn < hk.length) hpush(nd, v); } }
    }
    T = { dist, next }; trees2.set(t, T); return T;
  }
  const PRJ = { e: -1, t: 0, d: Infinity };
  function project(x, z) {
    PRJ.e = -1; PRJ.d = Infinity; const L = EG.get(ek(Math.floor(x / EGS), Math.floor(z / EGS))); if (!L) return null;
    for (const ei of L) { const [a, b] = EDGES[ei], dx = PX[b] - PX[a], dz = PZ[b] - PZ[a], l2 = dx * dx + dz * dz || 1e-9, t = clamp(((x - PX[a]) * dx + (z - PZ[a]) * dz) / l2, 0, 1), ex = PX[a] + dx * t - x, ez = PZ[a] + dz * t - z, d = ex * ex + ez * ez; if (d < PRJ.d) { PRJ.d = d; PRJ.e = ei; PRJ.t = t; } }
    return PRJ.e >= 0 ? PRJ : null;
  }
  function pathTo(x, z, t) { // (x, z) → 目標點 t（照路網、單行道照方向）
    const T = treeTo(t), p = project(x, z); if (!p) return null;
    const [a, b, fw, bw] = EDGES[p.e], L = Math.hypot(PX[b] - PX[a], PZ[b] - PZ[a]), qx = PX[a] + (PX[b] - PX[a]) * p.t, qz = PZ[a] + (PZ[b] - PZ[a]) * p.t;
    const cb = fw ? (1 - p.t) * L + T.dist[b] : Infinity, ca = bw ? p.t * L + T.dist[a] : Infinity;
    let u = cb <= ca ? b : a; if (!isFinite(Math.min(ca, cb))) { u = T.dist[a] < T.dist[b] ? a : b; if (!isFinite(T.dist[u])) return null; } // 逆向開在單行道上：還是給一條（往比較近的那頭）
    const pts = [[x, z], [qx, qz]]; for (let g = 0; u >= 0 && g < 4000; g++) { pts.push([PX[u], PZ[u]]); if (u === t) break; u = T.next[u]; }
    return pts;
  }
  // 目的地：港墘站下面（最近的大路的點）
  const st0 = N.stations.find((s) => s.nm === '港墘') || N.stations[0];
  let destNode = 0; { let bd = Infinity; const [sx, sz] = st0 ? st0.p : [AX, AZ]; N.roads.forEach((r) => { if (r.cls > 2) return; for (const ni of r.n) { const d = (nx(ni) - sx) ** 2 + (nz(ni) - sz) ** 2; if (d < bd) { bd = d; destNode = ni; } } }); }
  const destRoad = N.roads.find((r) => r.n.includes(destNode)), di = destRoad.n.indexOf(destNode), dA = destRoad.n[Math.max(0, di - 1)], dB = destRoad.n[Math.min(destRoad.n.length - 1, di + 1)];
  const dRot = rotOf(nx(dB) - nx(dA), nz(dB) - nz(dA)), dHead = Math.atan2(-(nz(dB) - nz(dA)), nx(dB) - nx(dA));
  const place = { name: '內湖', pos: [nx(destNode), nz(destNode)], zone: { x: nx(destNode), z: nz(destNode), hx: 22, hz: destRoad.w / 2 + destRoad.sw + 2, rot: dRot }, spawn: { x: nx(destNode), z: nz(destNode), heading: dHead } };
  V.places.neihu = place;
  const L0 = nN; // 聯外道路北頭（越野車場的水泥路在村子南邊的口：LINK_J）
  const join = (...rs) => { const pts = []; for (const r of rs) for (const p of r || []) { const q = pts[pts.length - 1]; if (!q || Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.05) pts.push([p[0], p[1]]); } let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return { pts, len }; };
  // 內湖裡面任兩點（照路網、單行道照方向）：測試、以後的任務用
  const routeTo = (x, z, tx, tz) => { const q = project(tx, tz); if (!q) return null; const [a, b] = EDGES[q.e], pts = pathTo(x, z, q.t < 0.5 ? a : b); return pts ? join(pts, [[tx, tz]]) : null; };
  const roadName = (x, z) => { const r = roadAt2(x, z); return r && r.r.nm >= 0 && r.d <= r.r.w / 2 + r.r.sw + 1 ? D.names[r.r.nm][0] : ''; }; // 這裡是哪條路（路名牌的名字）
  const route0 = V.route;
  const [JX, JZ] = LINK_J, atJ = (q) => Math.abs(q[0] - JX) < 2.5 && q[1] > JZ - 8 && q[1] < JZ + 4; // 路線經過村子南邊的口（越野車場的水泥路）
  V.route = (x, z, dest) => {
    const inN = inside(x, z);
    if (dest === 'neihu') {
      if (inN) { const p = pathTo(x, z, destNode); return p ? join(p) : null; }
      // 照原本的路（去越野車場：村子 → 農路 → 水泥路；在越野車場裡：開出來）開到村子南邊的口，往南直走接聯外道路
      for (const d0 of ['offroad', 'garage']) { const r = route0(x, z, d0); if (!r || !r.pts) continue; const i = r.pts.findIndex(atJ); if (i >= 0) return join(r.pts.slice(0, i), [LINK_J], pathTo(JX, JZ, destNode)); }
      const r = route0(x, z, 'offroad'); return r && r.pts ? join(r.pts, [LINK_J], pathTo(JX, JZ, destNode)) : null;
    }
    if (!inN || Math.hypot(x - JX, z - JZ) < 14) return route0(x, z, dest); // 路口附近（越野車場的水泥路和聯外道路疊在一起那十幾公尺）：去村子那邊的地方完全照舊（不然路線會先往北折回路口）
    const a = pathTo(x, z, L0); if (!a) return route0(x, z, dest);
    const b = route0(JX, JZ - 3, dest); // 水泥路上（越野車場的 V.route 會接回村子）
    return join(a, [LINK_J], b && b.pts);
  };
  // 聯外道路給小地圖、警車（路網）
  V.roads.push({ pts: LP.map((p) => p.slice()), w: 13.5, kind: 'main', noNpc: true }); // 第 9 批：聯外道路 13.5 公尺
  V.colliders.push(...colliders);
  // 範圍：走路（walk.js 照 V.bounds 限制）、警察的格子；小地圖的底圖照原本的範圍（V.mapBounds），內湖另外畫（V.mapLive）
  if (V.bounds) { if (!V.mapBounds) V.mapBounds = { ...V.bounds }; V.bounds.x1 = Math.max(V.bounds.x1, BX1 + 30); V.bounds.z1 = Math.max(V.bounds.z1, BZ1 + 30); V.bounds.z0 = Math.min(V.bounds.z0, BZ0 - 30); }

  // ==== 小地圖：照格子先做好 Path2D（路、房子、公園），附近的才畫 ====
  const MT = 200, mtiles = new Map(), mkey = (i, j) => i * 1000 + j;
  const mt = (x, z) => { const k = mkey(Math.floor((x - AX + 2000) / MT), Math.floor((z - AZ + 2000) / MT)); let t = mtiles.get(k); if (!t) mtiles.set(k, (t = { bld: null, park: null, roads: new Map() })); return t; };
  let mapReady = false;
  function mapBuild() {
    if (mapReady || typeof Path2D === 'undefined') return; mapReady = true;
    for (const b of N.bld) { if (b.back || b.mrt || b.openYard) continue; const t = mt(b.P[0][0], b.P[0][1]); if (!t.bld) t.bld = new Path2D(); b.P.forEach((p, i) => (i ? t.bld.lineTo(p[0], p[1]) : t.bld.moveTo(p[0], p[1]))); t.bld.closePath(); }
    for (const a of N.areas) { if ((a.t !== 'park' && a.t !== 'pitch' && a.t !== 'water') || areaOut(a)) continue; const t = mt(a.P[0][0], a.P[0][1]); const key = a.t === 'water' ? 'water' : 'park'; if (!t[key]) t[key] = new Path2D(); a.P.forEach((p, i) => (i ? t[key].lineTo(p[0], p[1]) : t[key].moveTo(p[0], p[1]))); t[key].closePath(); }
    for (const r of N.roads) for (let k = 1; k < r.n.length; k++) { const a = r.n[k - 1], b = r.n[k], t = mt((nx(a) + nx(b)) / 2, (nz(a) + nz(b)) / 2), wk = Math.max(5, Math.round(r.w * 0.95)) + (r.cls <= 2 ? 100 : 0); let p = t.roads.get(wk); if (!p) t.roads.set(wk, (p = new Path2D())); p.moveTo(nx(a), nz(a)); p.lineTo(nx(b), nz(b)); }
  }
  V.mapLive = (g, cx, cz, span) => { // drive.js／walk.js 的小地圖：底圖畫完、路線畫之前叫（g 已經轉成世界座標）
    if (boxD(cx, cz) > span + 400) return;
    mapBuild();
    const r = span * 0.9, i0 = Math.floor((cx - r - AX + 2000) / MT), i1 = Math.floor((cx + r - AX + 2000) / MT), j0 = Math.floor((cz - r - AZ + 2000) / MT), j1 = Math.floor((cz + r - AZ + 2000) / MT);
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (let pass = 0; pass < 3; pass++) for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const t = mtiles.get(mkey(i, j)); if (!t) continue;
      if (pass === 0) { if (t.park) { g.fillStyle = 'rgba(122,178,96,0.4)'; g.fill(t.park); } if (t.water) { g.fillStyle = 'rgba(110,160,210,0.55)'; g.fill(t.water); } if (t.bld) { g.fillStyle = 'rgba(206,210,218,0.26)'; g.fill(t.bld); } }
      else if (pass === 1) for (const [wk, p] of t.roads) { if (wk >= 100) continue; g.strokeStyle = '#c9cdd4'; g.lineWidth = wk; g.stroke(p); }
      else for (const [wk, p] of t.roads) { if (wk < 100) continue; g.strokeStyle = '#e9ebee'; g.lineWidth = wk - 100; g.stroke(p); }
    }
  };

  // ==== 在內湖的時候：世界那邊 1.6 公里外的東西不畫（霧 1500 公尺外全白；小村莊、賽車場一兩百個 draw call 省下來）====
  //   鏡頭在內湖裡面（離西北角的入口 380 公尺以上、比北邊的山脊低）：山脊後面的東西（整個在 z 262 以北）也不畫——被山和房子擋住了；很大的一群（快速道路⋯）拆開來一個一個算
  const cullList = [], hidden = new Set(); let cullReady = false;
  function cullWorld(x, y, z, on) {
    if (on && !cullReady) {
      cullReady = true; const B = new THREE.Box3(), Sp = new THREE.Sphere();
      const add = (o) => { if (o === group || /^lodcar|^bigspot/.test(o.name)) return; B.setFromObject(o); if (B.isEmpty()) return; B.getBoundingSphere(Sp); if (Sp.radius > 400 && !o.isMesh && o.children.length > 1) { for (const k of o.children) add(k); return; } cullList.push({ o, x: Sp.center.x, z: Sp.center.z, r: Sp.radius, z1: B.max.z }); };
      for (const o of V.group.children) add(o); const sc = V.group.parent;
      if (sc) for (const o of sc.children) if (o.name === 'room' || (o.isMesh && !o.name)) add(o); // 小村莊的格子、賽車場、越野車場、快速道路⋯、車庫、直線加速賽道（直接放在場景裡、不會動的那些 mesh）
    }
    const ridge = on && y < 60 && z > BZ0 + 40 && Math.hypot(x - BX0, z - BZ0) > 380;
    for (const c of cullList) {
      const far = on && (Math.hypot(c.x - x, c.z - z) - c.r > 1600 || (ridge && c.z1 < RIDGE_Z + 30));
      if (far) { if (c.o.visible) { c.o.visible = false; hidden.add(c.o); } } else if (hidden.has(c.o)) { c.o.visible = true; hidden.delete(c.o); } // 只放回自己藏的
    }
  }
  const uncull = () => { if (hidden.size) cullWorld(0, 0, 0, false); };
  // ==== 世界本來的草地（village.js 的 ground、race.src.js 1312 × 900 的賽道草地）：內湖範圍（外面多 12 公尺）挖掉，不然跟內湖的地面疊在一起會閃；dispose 放回原來的 ====
  const HOLE = [BX0 - HM, BZ0 - HM, BX1 + HM, BZ1 + HM], carved = []; let carveDone = false;
  const cut = (a, c, b, d, out) => { // 長方形 a…b × c…d 減掉 HOLE（最多 4 塊）
    const [h0, h1, h2, h3] = HOLE; if (b <= h0 || a >= h2 || d <= h1 || c >= h3) { out.push([a, c, b, d]); return; }
    if (a < h0) out.push([a, c, h0, d]); if (b > h2) out.push([h2, c, b, d]);
    const x0 = Math.max(a, h0), x1 = Math.min(b, h2); if (c < h1) out.push([x0, c, x1, h1]); if (d > h3) out.push([x0, h3, x1, d]);
  };
  function carveWorld() {
    if (carveDone || !V.group.parent) return; carveDone = true; let sc = V.group.parent; while (sc.parent) sc = sc.parent;
    const rebuild = (m, cells, toP, toUV, nrm) => {
      const P = [], Nn = [], UV = [];
      for (const [a, c, b, d] of cells) for (const [x, z] of [[a, d], [b, d], [b, c], [a, d], [b, c], [a, c]]) { const q = toP(x, z), u = toUV(x, z); P.push(q[0], q[1], q[2]); Nn.push(nrm[0], nrm[1], nrm[2]); UV.push(u[0], u[1]); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.computeBoundingSphere();
      carved.push([m, m.geometry]); m.geometry = g;
    };
    sc.traverse((m) => {
      if (!m.isMesh || carved.some((c) => c[0] === m)) return;
      const gp = m.geometry.parameters;
      if (m.name === 'ground' && !m.geometry.index && m.geometry.attributes.position.count % 6 === 0) { // 小村莊的草地：50 公尺一格、每格 6 個點（y 0）
        const A = m.geometry.attributes.position.array, cells = [];
        for (let i = 0; i < A.length; i += 18) { let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity; for (let k = 0; k < 18; k += 3) { a = Math.min(a, A[i + k]); b = Math.max(b, A[i + k]); c = Math.min(c, A[i + k + 2]); d = Math.max(d, A[i + k + 2]); } cut(a, c, b, d, cells); }
        rebuild(m, cells, (x, z) => [x, 0, z], (x, z) => [x / 6, -z / 6], [0, 1, 0]);
      } else if (m.geometry.type === 'PlaneGeometry' && gp.width === 1312 && gp.height === 900) { // 賽道的草地（轉成平躺、中心 (594, −0.02, 0)）：22 × 15 格
        const cx = m.position.x, cz = m.position.z, x0 = cx - 656, z0 = cz - 450, cells = [];
        for (let i = 0; i < gp.widthSegments; i++) for (let j = 0; j < gp.heightSegments; j++) cut(x0 + (1312 * i) / gp.widthSegments, z0 + (900 * j) / gp.heightSegments, x0 + (1312 * (i + 1)) / gp.widthSegments, z0 + (900 * (j + 1)) / gp.heightSegments, cells);
        rebuild(m, cells, (x, z) => [x - cx, -(z - cz), 0], (x, z) => [(x - x0) / 1312, (cz + 450 - z) / 900], [0, 0, 1]);
      }
    });
  }
  const uncarve = () => { for (const [m, g] of carved) { m.geometry.dispose(); m.geometry = g; } carved.length = 0; carveDone = false; };
  // ==== 每一幀：遠的格子不畫 ====
  let lastUp = -1;
  function update(camera) {
    if (!camera) return; if (!carveDone) carveWorld(); const x = camera.position.x, z = camera.position.z;
    const far = boxD(x, z) > 1600; group.visible = !far; if (far) { uncull(); return; }
    const y = camera.position.y; if (lastUp >= 0 && Math.abs(x - update.x) + Math.abs(z - update.z) + Math.abs(y - update.y) < 8) return; update.x = x; update.y = y; update.z = z; lastUp = 1;
    cullWorld(x, y, z, boxD(x, z) < 150);
    for (const m of tileMeshes) { const [mx, mz] = m.userData.c, d = Math.hypot(mx - x, mz - z) - m.userData.r; m.visible = d < m.userData.far; }
    for (const m of treeMeshes) { if (m.userData.hill) continue; const [mx, mz] = m.userData.c, d = Math.hypot(mx - x, mz - z) - 180; m.visible = d < 400; } // 路邊的樹：250 公尺一格，400 公尺外不畫（霧裡看不太到）
    NSB.updateScooters(x,y,z);
  }
  update.x = 0; update.y = 0; update.z = 0;

  district.replacedArcades=nhPass(N,colliders,GB);
  const info = { district, meshes, tris: Math.round(tris), colliders: colliders.length, bigSigns: bigSigns.length, buildings: nb, arcades: nArc, sheds: nShed, shopSigns: vSigns.length, shops: { plates: shopPl.length, total: shopN, v: vSigns.length, names: SH.names.length, tints: tintSet.size }, trees: N.trees.length - nSkipT, street: NSB.info, fixArc: nFix, big: { roads: N.big.map((r) => D.names[r.nm]?.[0]), gone: N.bigGone, moved: N.bigMoved }, ms: 0, at: [AX, AZ], box: [BX0, BZ0, BX1, BZ1] };
  if (V.info) V.info.neihu = info;
  if (NSB.poles.length) V.poles = (V.poles || []).concat(NSB.poles); // 第 72 批：內湖的路燈（look.js 晚上最近的幾支真的有光）
  let detail;
  const P = {
    setStreetDetail: opt.streetDetail && (on=>{
      if (on) detail ??= opt.streetDetail(group, JN_ROWS, mats, SANS, colliders, upperTiles);
      else { detail?.dispose(); detail=null; }
      return detail;
    }),
    jiangnanShops, bridgeY:N.bridgeY, group, info, inside, update, uncull, place, routeTo, roadName, bigSigns,
    names: D.names, link: LK, destNode, pathTo: (x, z) => pathTo(x, z, destNode), data: N, hillH, inBox,
    roadAt: (x, z) => { const r = roadAt2(x, z); return r ? { d: r.d, w: r.r.w, sw: r.r.sw, nm: r.r.nm >= 0 ? D.names[r.r.nm][0] : '' } : null; }, // 第 78 批：最近的路（離路中線幾公尺、幾寬、人行道）：mrt.js 的柱子不放在車道上
    street: NSB.spots, // 第 72 批：街景的東西在哪裡（測試、截圖）
    ringAt, ringN, ringBox: RING.slice(), // 第 27 批：外面那圈山的地形（hills.js 包進 V.heightAt）
    dispose() {
      detail?.dispose();
      NSB.disposeScooters();
      uncull(); uncarve(); group.removeFromParent(); group.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
      for (const m of Object.values(mats)) m.dispose(); for (const t of [FA.tex, SA.tex, NSB.tex, tAsph, tPave, tGround, waterTex]) t.dispose();
    },
  };
  V.neihu = P;
  const d0 = V.dispose; V.dispose = function () { P.dispose(); return d0 ? d0.apply(this, arguments) : undefined; };
  info.ms = Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - T0);
  return P;
}

return { buildNeihu, neihuFonts, NEIHU_TEXT, NEIHU_KEEP, nhRoadStroke };
})();
