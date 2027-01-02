// ---- 出門：人在你家的白色大理石車庫裡，走去坐上車、開鐵捲門開出去，在村子裡自己開：改車廠、車店都自己開進去，賽道比賽，快速道路開到極速；停下來可以下車走來走去 ----
// Nick 2026-09-27：「有小村莊有改車廠要比賽要自己開去小村莊裡的賽道」
// Nick 2026-09-28：「車庫要真的可以停車然後要可以開鐵捲門自己開出去⋯買車要的話是要開去車店然後就放那些還沒買到車他買完自己開回去然後打開鐵捲門然後就可以把它開進去自己的車庫⋯
//   修車廠那些的話是真的要自己開進去不是按按鈕然後直接傳送進去」
// Nick 2026-09-28 05:34：「那個車庫是我要人可以下來走是要走上車開出去不是停在那邊轉來轉去」
// Nick 2026-09-28 05:36：「還有人走到哪時候可以下車要可以進去房子」；05:38：「自己可以下車走來走去可以自訂角色有居民可以走來走去」
// Nick 2026-09-28 05:37：「我要有在車庫裡面有一個房子小房子可以睡覺的地方」；06:28：「車庫是有升降停車格」
// 村子、賽道、你家在同一個場景（TR.scene，世界座標一樣）；村子和你家（tower.js 另外蓋一棟低畫質的，擺在 places.garage.lot）第一次出門才蓋，蓋好就留著
// 第 21 批（Nick 2026-10-17「把原本正方形的車庫直接弄掉」「可以自行決定要停在哪一層可以自己搭電梯上去」；草稿 https://claude.ai/artifact/GZcpBA7kY8HVfa7zYk3Si4，「弄好直接弄上手機」）：
//   你家＝圓圓的玻璃塔（tower.js）：一樓大廳（鐵捲門、中間的圓電梯、小房子、獎盃）、二到四樓＋地下室 B1、B2 停車（每層 8 格、車頭朝外；斜坡的口 3 格不能停＝37 格；第 26 批）
// 出門：人站在一樓大廳（走路 walk.js），現在這台停在電梯圓台上（車頭朝鐵捲門），你其他的車停在樓上的格子（輕量車 carlod.js）
//   → 走到車子旁邊按「上車」→ 按「開鐵捲門」→ 自己開出去；停住了按右邊的「下車」就下來走（車子停在原地，走回去按「上車」接著開）
//   開的那台（還有剛下來停著的那台）是完整的車（tripS）；別台都是輕量車，走過去上車才換成完整的（載入的時候「發動中⋯」）
//   這一趟車子停在哪裡都記著（tripPose）；「直接回車庫」回到車庫頁：最後開的那台停電梯圓台，停在格子裡的照停，停在外面的回到空的格子
// 停車（GAME.park，存在手機裡；下一趟出門、重新整理都還在）：
//   開（走）到電梯圓台上 → 面板按幾樓（每一樓寫還有幾格空的）→ 電梯載著你和車上去、自己轉到最近的空格子（◀ ▶ 再轉）→ 往前開進去停好、下車 → 走回電梯按 1F
//   拿車：走進電梯按那一樓 → 上車、倒車回到電梯上 → 按 1F：電梯下樓，自己轉到車頭對著鐵捲門；電梯不在你這層：電梯井旁邊按「叫電梯」
// 小房子「大便龍的家」（一樓北邊）：從門走進去，站到床邊按「睡覺」→ 躺到床上、畫面黑掉 →「睡飽了！」站在床邊；在小房子裡鏡頭不會穿過天花板（ceilingAt）
// 改車廠、車店：自己開進去，停在「改車區／買車區」→ 下面打開改車廠（引擎零件、輪胎）／車店（還沒買的車擺在店裡）→「開走」自己開出去
//   車店買了車：新車停到店門口，開它回家；原本那台車行幫你送回車庫（停在樓上空的格子）
// 回家：開到鐵捲門前面按「開鐵捲門」→ 開進去停好 →「下車」走下來；要回車庫頁（改外觀）按下面的「直接回車庫」
// 賽道：開進起跑區（慢一點）自己停到起跑線 → race.src.js 的 enterRace()；比完「開回村子」接著開，「直接回車庫」一下回到車庫
// 引擎聲：開車一個聲音（dvoice；踩著油門就一直有聲浪：drive.js 的 load）；下車熄火、上車再發動；比賽有自己的兩個，交給賽道前先收掉；電梯的馬達聲（sound.js 的 lift）
// 撞爛（damage.js）：出門就把現在這台（完整的車）接上 createDamage（garage.src.html 的 dmgOf）；drive.js 的 onImpact → crashed → dmg.hit（凹、玻璃、燈、零件、撞車聲）
//   → drv.setDamage（變慢、方向盤偏）、存進 GAME.dmg；煙、掉下來的零件每一格 dmg.update（走路的時候也冒煙）；停著的輕量車照存檔也是凹的（damageLod）；到改車廠付錢修
// 路上的人和車（npc.js）：第一次出門「出門中⋯」先做好（輕量車＋駕駛、機車＋騎士、居民放在池子裡）；每一格 npcStep：開車的時候你的車是障礙物（AI 車停、讓、按喇叭，撞到人 onHit），
//   走路的時候你是走路的人（AI 車停下來等你）；碰撞：AI 車給 drv.addColliders（撞到會凹）、走路的 walker.setMovers（車、人都擋）；板凳 addColliders 一次
// 走進房子（interiors.js）：走到門口往裡面推（walker 的 onDoor → atDoor）→ 畫面黑掉 → 蓋好這棟的裡面（自己的場景、自己的燈；村子不畫）、換碰撞和門 → 亮起來
//   裡面的大門、樓梯口也是門（走進去就回到外面門口、換樓層）；阿財車行的展示間自動門開著（人走得進去，車開不進去）
// 第 3 批（b3-int）：警察（police-ai.js）、槍（guns.js）、槍店（gunshop.js）、警察局裡面（police.js 的 buildPoliceInterior）接在這裡（見下面「警察、槍」那一段）
//   走路按圓的「揍」、開車撞人、開槍 → 星星（通緝）→ 警車從警察局開出來追（警笛、紅藍燈、小地圖的點）、包圍你、警察下車用跑的追
//   被抓到 →「被警察抓到了！」→ 關進警察局的拘留室 10 分鐘（可以繳罰款早點出來）→ 放出來站在警察局門口，車停在警察局的停車場
//   甩開：警察看不到你（躲在房子裡面也算）、開回自己的車庫關上鐵捲門＝星星清掉；通緝中自己走進警察局＝自首
//   槍店：走進去，櫃台買槍、子彈，後面的靶場練習（每把槍第一次全部打倒拿 2 萬）；拿槍走出去：瞄準、開槍、換彈匣、換槍
//   規矩：卡通、沒有血（人倒下去再爬起來）；警察永遠不開槍；小孩永遠打不到（揍、撞、開槍都一樣）；被抓不會沒收槍、子彈；開車不能用槍
// build-art.mjs 把這個檔案接在 race.src.js 後面（用得到 TR、buildTrack、enterRace、exitRace、S、GAME、engineAudio、room、built、fitD⋯；walk.js 的 createWalker、charstub.js 的 buildCharacter）
const DRIVE = { on: false, frame: driveFrame };
const SHOP_NAME = '阿輝改車廠';
const driveBar = $('drivebar'), shopEl = $('shop'), dealerEl = $('dealer'), driveOutBtn = $('driveOut'), destBtns = [...document.querySelectorAll('#dests button')];
let VIL = null, GAR = null, drv = null, dcam = null, dvoice = null, trip = false, tripS = null, lastD = 0;
let OB = null; // 第 6 批：越野車車庫（orbay.js；跟村子一起蓋，蓋好就留著）
let home = null; // 這一趟：{ open（門的碰撞現在是開的還是關的）, hw（說過快速道路了）, slow（說過開慢一點了） }
let dEye = null; // 駕駛座視角（給 drive.js 的，每一格都讀）：畫面大小變了（全螢幕、轉手機）視角跟著重算
let walker = null; // 走路（walk.js）：第一次出門做，做好就留著（回車庫頁收起來）
let tripPose = null; // 這一趟每台車停在哪裡（世界座標 { x, z, heading }；停在圓塔格子裡的多一個 tw＝第幾格，塔裡別的地方多一個 f＝第幾層）；回車庫頁就忘掉
let tripFull = null; // 村子裡用完整模型（tripS）的那台（開的、剛下車停著的、出門停在中間的、停上升降機的）；別台都是輕量車
let tripBox = null; // 完整模型的車身長方形（沒在開的時候給走路的）
const PFULL = {}; // 第 4 批：大車（怪獸卡車）換開別台以後，停在原地用完整的車（輕量車只會平平放在 y 0：越野車場的地形上不對）：key → { S（完整的車）, box（fullBox）, sd（影子）}；回車庫頁收掉
let tripDest = null; // 現在的目的地（換車、換開車的都照這個）
let parkShadow = null; // 出門停在中間那台（還沒開過，沒有開車的影子）底下的影子
let boarding = null; // 換車中（完整模型載入中）：回車庫頁了就不換
let TWR = null; // 第 21 批：這一趟 TWR[i]＝圓塔第 i 格停哪台（40 格，TOWER_BAYS 的順序：二樓先）
// 第 23 批：開進朋友的車庫（net.src.js gvStart／gvEnd）：塔（GAR）搬到他家、格子裡換成他的車（輕量車、他的樣子）；你家變成外殼、你的車照停（TWR、存檔都不動）
//   on、uid、n（名字）、slot（他家的號碼）、want[40]（他的格子）、looks（他每台車的外觀）、objs（key → { lod, cx, cz, hx, hz }）、q（還沒做的車）、tr（他的獎盃）、lift0（你家的電梯原本在哪）、in（你在他家裡面）
const GV = { on: false, uid: '', n: '', slot: -1, want: null, looks: {}, objs: {}, q: [], tr: 0, lift0: null, in: false, job: 0, mine: -1 }; // mine：第 34 批：你停進他哪一格（他也有同一款車的時候才分得出哪台是你的）
const twrNow = () => (GV.on ? GV.want : TWR); // 塔的格子現在擺誰的車
const EL = { ride: null, keys: new Set(), panel: null }; // 第 21 批：電梯（ride＝坐電梯中、keys＝掛在圓台上一起坐的車、panel＝按樓層的面板）
let VDV = null; // 第 91 批：圓環高架橋＋超大停車場（viaduct.js；只有玩家開得上去）
let PW = null; // 第 21 批：開車、走路用的世界（VIL 包一層：塔裡面的地板高度＝現在那一層）
let tripNo = 0; // 第幾趟（升降機停好的時候說話：已經是下一趟就不說）
let sleep = null, fadeEl = null; // 睡覺中 { t, woke }、黑掉的那一層（睡覺、走進門口共用）
let indoor = null; // 在房子裡面（interiors.js）：{ b（村子的那一棟）, I（buildInterior）, scene（只有房子裡面＋你＋裡面的人）, t（換完幾秒：0.4 秒內不理門口）, dist0（外面的鏡頭距離）, folks（這一層的人） }
let doorFade = null; // 門口的淡出淡入：{ t, T, phase（0 黑掉、1 黑著等蓋好、2 亮起來）, act（全黑的時候做的事）, wait（還在蓋、編譯）, say（亮的時候說的話） }
const gcam = { maxY: Infinity, house: false, auto: false }; // 走路的鏡頭：頭上多高有東西（ceilingAt）；在小房子裡（自動換第一人稱）
let panelCam = 'chase', camGo = null; // 進改車廠、車店前的視角；鏡頭慢慢移過去（看車店的車）
const camAt = new THREE.Vector3(); // 鏡頭現在看的點（camGo 從這裡移）
let BORROW_K = null, LENT_K = null; // 第 19 批（借車，net.src.js）：正在開借來的哪台；借給朋友的是哪台（藏起來、不能上）
const snooze = {}; // 剛比完：離開起跑區 30 公尺以前開回去不會又去比賽
const bayLock = {}; // 改車區、買車區：開走以後要先開出去，下次停進來才會再打開
const liftSnd = {}; // 電梯的馬達聲（sound.js 的 lift）
const SPAWN = { x: 3.6, z: -5.4, heading: Math.atan2(-5.4, -3.6) }; // 出門的時候人站哪裡（塔的本地：大廳、小房子旁邊，看著電梯上的車）
let meChar = null; // 你自己（character.js）：第一次出門在「出門中⋯」的時候先做好（第一個人會先畫大家共用的貼圖，手機 0.1～0.5 秒）；樣子＝GAME.look（自訂角色）
let NPC = null; // 路上的人和車（npc.js）：第一次出門做好就留著（回車庫頁藏起來、停住）；做不出來就沒有（不擋出門）
let crushFx = null, junkVer = -1, junkDrv = null; // 第 7 批（輾扁，crush.js）：怪獸卡車開上去把東西壓扁；junkVer＝表演場的垃圾車（第 74 批：＋路邊停的車）碰撞換過幾次、junkDrv＝放給哪個 drv
let LOOK = null; // 第 29 批：畫質（look.js）：順／漂亮／最真實；第一次出門做好（村子蓋好以後）
let police = null, gunner = null; // 第 3 批（b3-int）：警察（police-ai.js：第一次出門的載入畫面做好就留著）、槍（guns.js：做走路的時候一起做）
let PI = null, PSC = null; // 警察局一樓裡面（police.js 的 buildPoliceInterior，載入畫面蓋好一直留著：拘留室的鐵門跟著警察開關）、它自己的場景
let GS = null, GSC = null, gsDesk = null, gsFov = 60; // 槍店裡面（gunshop.js：第一次走進去才蓋，蓋好留著）、它自己的場景、櫃台的買槍畫面、打開前的視角
let townWorld = null, townTargets = null, shopWorld = null; // 槍：村子裡（子彈打得到的牆、人、車、警察）／槍店裡（只有靶場的靶）
let impounded = false; // 這次被抓：車子有沒有拖到警察局的停車場（放出來才說「你的車停在⋯」）
const OPEN_ACT = { label: '開鐵捲門', icon: 'door', onClick: () => openDoor() };
const CLOSE_ACT = { label: '關鐵捲門', icon: 'doorDown', onClick: () => closeDoor() }; // 第 3 批（b3-int）：通緝中躲回車庫（門關了＝警察找不到你）
const OUT_ACT = { label: '下車', icon: 'walk', onClick: () => leaveCar() }; // 開車 HUD 的第二顆（右邊、換視角下面）：不會被「開鐵捲門」蓋掉
const SLEEP_ACT = { label: '睡覺', icon: 'bed', onClick: () => goSleep(towerBed()) };
const DRESS_ACT = { label: '換衣服', icon: 'shirt', onClick: () => openLook('cabin') }; // 小房子的衣櫃前面：自訂角色（garage.src.html）；第 60 批：公寓 4 樓的衣櫃也是
const LIFT_BUSY = { label: '電梯動作中⋯', icon: 'lift', onClick: () => {} }; // 電梯在動的時候站在電梯井旁邊：按了不會怎樣
const CABIN_EYE = true; // 走進小房子自動換第一人稱（房間 5 × 4.2 公尺、斜天花板：第三人稱鏡頭一直被牆推到貼著頭）；走出來換回去
$('shopName').textContent = SHOP_NAME;
const inBox = (r, x, z, m = 0) => { const dx = x - r.x, dz = z - r.z, c = Math.cos(r.rot || 0), s = Math.sin(r.rot || 0); return Math.abs(dx * c - dz * s) <= r.hx + m && Math.abs(dx * s + dz * c) <= r.hz + m; };
const wrapPi = (a) => { a = (a + Math.PI) % (Math.PI * 2); return a < 0 ? a + Math.PI : a - Math.PI; };
let dealerAt = 'dealer'; // ==== 第 4 批：現在在哪一家：dealer（阿財車行：一般的車）／odealer（越野車場的越野車行：越野車）====
const saleOf = (at) => byPrice(Object.keys(CARS).filter((k) => !GAME.owned.has(k) && (PERF[k].shop || (PERF[k].offroad ? 'odealer' : 'dealer')) === at)); // 那一家擺的：還沒買的車（便宜的在前面）；第 67 批：PERF.shop 指定哪一家（越野腳踏車在阿財車行）
const forSale = () => saleOf(dealerAt); // 車店擺的：還沒買的車（便宜的在前面）
const canBuy = () => saleOf('dealer').some((k) => GAME.money >= PERF[k].price);
const dealerName = () => VIL?.places[dealerAt]?.name || '阿財車行';

// ---- 圓塔的停車格：存檔、擺車 ----
// GAME.park（存檔）＝{ mid（電梯圓台上那台＝現在這台 cur）, tower: [40]（TOWER_BAYS 的順序：二樓先；key 或 null）}
// 整理存檔的停車位：只留你的車、一台一格；現在這台 cur 停電梯圓台（它原本的格子換給原本停圓台那台）；
// 舊存檔（升降機 decks 12 格、後面的圓環車庫 ring 31 格）照順序搬進來，一台都不會不見；沒有格子的（剛買的）照價錢停空的格子（二樓先）
//   第 4 批：大車（PERF.big：怪獸卡車）、沒有輕量車的不停圓塔：車庫頁選它才看得到（停電梯圓台）；出門的時候不是開它：停在越野車車庫（第 6 批：baySpot）
const liftOK = (k) => !!LOD_CARS[k] && !PERF[k]?.big; // 停得上升降機的車（有輕量車可以掛、不會壓到隔壁那格）
const twFree = (t) => t.findIndex((k, i) => !k && !TOWER_BAYS[i]?.road); // 第 24 批：第一個空的格子（二樓先；斜坡的口對著那一格是路，不能停）
// ==== 第 6 批：越野車車庫（orbay.js）：車庫西邊自己一棟，四個停車格（4.6 × 7.5 公尺、裡面 5 公尺高），有自己的鐵捲門 ====
// Nick 2026-10-07：「越野車專屬位」；本來停在鐵捲門前面的水泥地（大車位，只有兩格、沒有遮雨）＝拿掉了
function baySpot(k) { // 那台越野車在家停哪一格（照價錢排：同一台每次停同一格）→ 世界座標；格子不夠（第五台以後）＝null
  const i = byPrice([...GAME.owned].filter((q) => !liftOK(q) && LOD_CARS[q])).indexOf(k);
  return OB && i >= 0 && i < OB.bays.length ? { ...OB.bays[i], bay: i } : null;
}
// 這一格有沒有別台停著（停進來的時候看；照 tripPose 算）
function bayTaken(i, skip) {
  const r = OB.zones.bays[i];
  for (const k of GAME.owned) { const p = tripPose?.[k]; if (!p || k === skip || p.tw != null) continue; if (inBox(r, p.x, p.z)) return k; }
  return null;
}
const carH = (k) => (PERF[k]?.big ? 3 : undefined); // 第 4 批：車子多高（走路的鏡頭從上面看過去的高度；一般的車 walk.js 當 1.4 公尺，怪獸卡車 3 公尺：鏡頭不會跑進車身裡）
function normPark() {
  const P0 = GAME.park || {}, n = TOWER_BAYS.length, t = Array(n).fill(null), seen = new Set();
  const ok = (k) => typeof k === 'string' && GAME.owned.has(k) && liftOK(k) && !seen.has(k);
  const put = (i, k) => { t[i] = k; seen.add(k); };
  if (Array.isArray(P0.tower)) P0.tower.forEach((k, i) => { if (i < n && !TOWER_BAYS[i].road && ok(k)) put(i, k); }); // 第 24 批：停在變成路的那一格（內容 17 以前的存檔）：下面照價錢換到空的格子
  for (const k of [...(Array.isArray(P0.decks) ? P0.decks : []), ...(Array.isArray(P0.ring) ? P0.ring : [])]) if (ok(k)) { const f = twFree(t); if (f >= 0) put(f, k); } // 舊存檔
  const ci = t.indexOf(cur), mid = P0.mid;
  if (ci >= 0) { t[ci] = null; seen.delete(cur); if (mid !== cur && ok(mid)) put(ci, mid); } // 開格子裡的車：原本停圓台那台換上去停它那格
  seen.add(cur);
  for (const k of byPrice([...GAME.owned])) if (ok(k)) { const f = twFree(t); if (f >= 0) put(f, k); }
  return (GAME.park = { mid: cur, tower: t });
}
// 圓塔的格子照 want 擺（R＝車庫頁的 room 或村子的 GAR）：want[i]＝第 i 格停哪台；objOf(k)＝要掛上去的 Object3D（還在載入＝null：先記名字）
// R.tk＝我們掛了什麼；同一台換格子也可以（Object3D 只會有一個 parent）
function syncTower(R, want, objOf) {
  const tk = R.tk || (R.tk = Array(TOWER_BAYS.length).fill(null));
  for (let i = 0; i < TOWER_BAYS.length; i++) {
    if (ELA.on && R === room && i === ELA.on.i) continue; // 第 33 批：電梯正在載的那格不動
    const k = want?.[i] || null, have = R.cars[i];
    if (!k) { if (have || tk[i]) R.take(i); tk[i] = null; continue; }
    const o = objOf(k, i);
    if (o) { if (have !== o || o.parent?.name !== 'towerBay' + (i + 1) || tk[i] !== k) R.put(i, o, CARS[k].btn[0]); }
    else if (tk[i] !== k || have?.isObject3D) { R.take(i); R.put(i, CARS[k].btn[0]); }
    tk[i] = k;
  }
}
// 第 i 格停的車（世界座標，車子原點＝格子中間、車頭朝外）
function towerPose(i) { const w = garWorld(TOWER_BAYS[i]); return { x: w.x, z: w.z, heading: w.heading, tw: i }; }
// 停在第幾層（格子裡的照格子；塔裡別的地方記著 f；外面＝0）
const poseF = (p) => (!p ? 0 : p.tw != null ? TOWER_BAYS[p.tw].f : p.f || 0);
const inTower = (x, z, m = 0) => { const q = garLocal(x, z); return GAR.isInside(q.x, q.z, m); };
const floorAt = (x, z) => (inTower(x, z, -0.4) ? GAR.floor : 0); // 下車、停車的那一點在第幾層
// 停在電梯圓台上的車（第 f 層；不是 skip 那台；車子中心離圓台中心 r 公尺以內）
function padCars(f, skip, r = 1.6) {
  const out = [];
  for (const k of GAME.owned) {
    const p = tripPose?.[k]; if (!p || p.tw != null || k === skip || k === LENT_K || EL.keys.has(k) || poseF(p) !== f) continue;
    const q = garLocal(p.x, p.z); if (Math.hypot(q.x, q.z) < r) out.push(k);
  }
  return out;
}
// 這一趟停在格子裡的記進存檔（重新整理也還在；回車庫頁再整理一次：normPark）
function keepPark() { if (!TWR || GV.on) return; GAME.park = { mid: padCars(0, null)[0] || null, tower: TWR.slice() }; save(); }

// ---- 停著的車（輕量車 carlod.js）：你的其他車停在車庫的升降停車格（出門的時候停在哪就在哪），還沒買的擺在車店 ----
// 一台車一份（LODS[key]），看現在在哪裡就搬過去：車庫頁的車庫（room，原點）、出門時村子裡你家（GAR）或停在村子裡的地方、車店的展示台
const LODS = {};
function lodFor(k) { // 有了就給；沒有就開始載入（載好了再排一次）
  if (!LOD_CARS[k]) return null; // 沒有輕量車的（第 4 批的怪獸卡車後來也有了：body-monster-lod.glb）
  if (LODS[k]) return LODS[k].lod;
  LODS[k] = { lod: null };
  LOD_CARS[k].load().then((sc) => {
    if (!LODS[k] || LODS[k].lod) return;
    const lod = buildLodCar(k, sc, CARS[k].state), box = new THREE.Box3().setFromObject(lod.car);
    LODS[k] = { lod, sig: JSON.stringify(CARS[k].state), cx: (box.min.x + box.max.x) / 2, cz: (box.min.z + box.max.z) / 2, hx: (box.max.x - box.min.x) / 2, hz: (box.max.z - box.min.z) / 2 };
    const sd = sh.clone(); // 停在升降機以外的影子（平台上的影子車庫自己畫）：跟頁面那片同一個網格、材質，照車身大小放大
    sd.position.set(LODS[k].cx, 0.004, LODS[k].cz); sd.scale.set(LODS[k].hx / 2.2, LODS[k].hz / 0.97, 1); sd.visible = false;
    lod.car.add(sd); LODS[k].shadow = sd;
    arrangeCars();
  }).catch((e) => { console.error(e); delete LODS[k]; }); // 沒載到：下次排的時候再試
  return null;
}
// 車身長方形（碰撞）：p＝車子原點的位置（世界）
const carBox = (B, p) => { const c = Math.cos(p.heading || 0), s = Math.sin(p.heading || 0); return { t: 'box', x: p.x + B.cx * c + B.cz * s, z: p.z - B.cx * s + B.cz * c, hx: B.hx, hz: B.hz, rot: p.heading || 0, h: 1.3 }; };
// 停在村子裡的位置 → [放在哪個 Group, 那個 Group 裡的位置]：塔裡面放進塔（一樓：大廳；樓上：那一層的 Group，cull 照鏡頭開關）；外面照地面高度（山上、越野車場）
function parkedAt(p) {
  const q = garLocal(p.x, p.z), LH = garLot().heading;
  if (GAR.isInside(q.x, q.z)) { const f = poseF(p); return [f ? GAR.floors[f] : GAR.interior, { x: q.x, y: GAR.fy(f), z: q.z, heading: (p.heading || 0) - LH }]; }
  return [VIL.group, { x: p.x, y: VIL.heightAt ? VIL.heightAt(p.x, p.z) || 0 : 0, z: p.z, heading: p.heading }];
}
let padOff = 0; // 車行轉盤擺第幾台開始（車比轉盤多：按到後面的車，轉盤換一批：lookAtCar）
function arrangeCars() {
  const inTown = !!(trip && GAR && tripPose && TWR), R = inTown ? GAR : room; // 車庫頁是攝影棚（不是豪華車庫）就沒有圓塔（room 還沒蓋）
  const shows = inTown ? VIL.places.dealer?.display || [] : [], sale = saleOf('dealer').filter((k) => LOD_CARS[k]);
  if (padOff >= sale.length) padOff = Math.max(0, Math.floor((sale.length - 1) / (shows.length || 1)) * (shows.length || 1));
  const pads = sale.slice(padOff, padOff + shows.length);
  const at = new Map(); // key → [Group, 位置, 自己的影子要不要開, 世界的位置]（格子裡的另外掛：syncTower）
  let want = null;
  if (inTown) {
    want = twrNow(); // 完整模型那台（停進格子的）也在裡面：掛的是 tripS.car；第 23 批：在朋友家＝他的車
    for (const k of GAME.owned) {
      const p = tripPose[k]; if (!p || k === tripFull || p.tw != null || k === LENT_K || EL.keys.has(k)) continue; // 完整模型那台（開的、下車停著的）不用輕量車；第 19 批：借給朋友的那台不畫；第 21 批：坐電梯中的掛在圓台上
      if (PFULL[k]) { pfullShow(k); continue; } // 第 4 批：大車換開別台：完整的車停在原地
      const [g, q] = parkedAt(p); at.set(k, [g, q, true, p]);
    }
  } else if (R) want = ELA.on ? ELA.on.want : normPark().tower; // 第 33 批：電梯載車中：照舊的格子（做完再整理）
  pads.forEach((k, i) => at.set(k, [VIL.group, shows[i], true, shows[i]]));
  const onDeck = new Set([...(inTown && GV.on ? [] : want || []), ...(inTown ? EL.keys : [])].filter((k) => k && !(inTown && k === tripFull))); // 格子裡的、坐電梯中的也不收（第 23 批：在朋友家，你格子裡的車收起來）
  for (const k of Object.keys(CARS)) {
    const w = at.get(k);
    if (!w && !onDeck.has(k)) { LODS[k]?.lod?.car.removeFromParent(); continue; }
    const lod = lodFor(k); if (!lod) continue;
    const sig = JSON.stringify(CARS[k].state);
    if (LODS[k].sig !== sig) { lod.setLook(CARS[k].state); LODS[k].sig = sig; LODS[k].dl?.update(0.016); } // 在車庫頁改過外觀（撞壞的照新的網格重播）
    const st = GAME.owned.has(k) ? GAME.dmg[k] || null : null, dsig = st ? JSON.stringify(st.h) : ''; // 撞壞的車停在升降機上、村子裡也是凹的（damage.js 的 damageLod）
    if ((LODS[k].dsig || '') !== dsig) { if (!LODS[k].dl) LODS[k].dl = damageLod(lod, null, { spec: LOD_CARS[k].spec }); LODS[k].dl.apply(st); LODS[k].dsig = dsig; }
    if (!w) { LODS[k].shadow.visible = false; continue; } // 格子裡：下面 syncTower 掛上去
    w[0].add(lod.car); lod.car.position.set(w[1].x, w[1].y || 0, w[1].z); lod.car.rotation.set(0, w[1].heading || 0, 0); // 車店的轉盤比地面高一點（y）
    LODS[k].shadow.visible = w[2];
  }
  if (R && want) syncTower(R, want, inTown && GV.on ? (k, i) => (i === GV.mine ? tripS.car : GV.objs[k]?.lod.car || null) : (k) => (inTown && k === tripFull ? tripS.car : LODS[k]?.lod ? LODS[k].lod.car : null)); // 第 32 批：朋友家：你停進他格子的那台（完整的車）
  if (inTown) { // 停著的車：開過去會撞到、走過去會擋到（第 21 批：跟你同一層的才擋：樓上的格子、你在樓上的時候外面的都不擋）
    const cols = [], padCols = [], fl = GAR.floor;
    for (const [k, w] of at) { const L = LODS[k], own = GAME.owned.has(k); if (L?.lod && w[3] && (!own || poseF(w[3]) === fl)) (own ? cols : padCols).push(carBox(L, w[3])); }
    const TW = twrNow();
    for (let i = 0; i < TW.length; i++) { const k = TW[i], L = GV.on ? i !== GV.mine && GV.objs[k] : k !== tripFull && LODS[k]; if (k && TOWER_BAYS[i].f === fl && L?.lod) cols.push(carBox(L, towerPose(i))); } // 第 23 批：朋友家的格子＝他的車
    for (const k in PFULL) { const p = tripPose[k]; if (p && k !== tripFull && poseF(p) === fl) cols.push(carBox(PFULL[k].box, p)); } // 第 4 批：停著的完整的車（大車換開別台）
    if (drv) { drv.removeColliders('parked'); drv.addColliders([...cols, ...padCols], 'parked'); }
    if (walker) { walker.removeColliders('pads'); walker.addColliders(padCols, 'pads'); walker.setCars(walkCars()); } // 你的車：走路那邊自己加碰撞（setCars）
  }
  if (inTown) oShow(); // 第 4 批：越野車行展示台上的車（買走了收掉、開車的是新的再放碰撞）
}
onCars = arrangeCars; // 車庫頁換車、買車、重新開始、車庫重蓋的時候叫（garage.src.html）
// ==== 第 33 批：車庫頁選了停在樓上（地下室）的車：電梯真的去載（以前只說「坐電梯下來了」）====
//   原本在圓台上那台（完整的車）坐電梯上去、滑進那台的格子；那台（輕量車）從格子滑到圓台上、坐電梯回一樓；到了才換成完整的車
//   這段時間 arrangeCars 照舊的格子擺（ELA.want）；再點別台、出門、換攝影棚＝馬上做完（cancel）
const ELA = { on: null, SW: 1.1 }; // on：{ key, was, i, lod, wasCar, ph: 'up'|'swap'|'down', t, want }
function elaStart(key, was, twI) {
  const R = room; if (!R || !R.group.visible || R.lift.busy || ELA.on || DRIVE.on || RACE.on) return false;
  const lod = LODS[key]?.lod?.car; if (!lod || R.cars[twI] !== lod) return false;
  const wasCar = was && was !== key && liftOK(was) && built[was]?.car || null, want = (GAME.park?.tower || []).slice(), b = TOWER_BAYS[twI]; // 第 48 批：大車（怪獸卡車）不坐電梯：圓台上那台先收起來（回越野車車庫），電梯只去載要的那台
  if (want[twI] !== key) return false;
  ELA.on = { key, was, i: twI, lod, wasCar, ph: 'up', t: 0, want };
  if (wasCar) { R.platform.attach(wasCar); wasCar.visible = true; }
  if (!R.onLift) R.onLift = (w) => { stopLiftSnd(); if (w === 'start') liftSnd.page = engineAudio.lift(); };
  if (!R.liftTo(b.f, b.heading, () => elaArrive(ELA.on))) { ELA.on = null; if (wasCar) { scene.add(wasCar); wasCar.position.set(0, 0, 0); wasCar.rotation.set(0, 0, 0); } return false; }
  return true;
}
function elaArrive(A) { // 到了那一層：原本那台滑進格子、要的那台滑到圓台上（swap），再回一樓
  if (!A || ELA.on !== A || A.ph !== 'up') return;
  const R = room; A.ph = 'swap'; A.t = 0;
  if (A.wasCar) { R.put(A.i, A.wasCar, CARS[A.was].btn[0]); A.wasCar.position.x = -TOWER.RB; } // 格子的本地：圓台中心在 x = −RB
  R.platform.add(A.lod); A.lod.position.set(TOWER.RB, 0, 0); A.lod.rotation.set(0, 0, 0); // 圓台的本地：格子在 x = +RB（圓台轉到對著格子了）
}
function elaStep(dt) {
  const A = ELA.on; if (!A) return;
  const R = room; if (!R || !R.group.visible) { elaCancel(); return; }
  if (A.ph !== 'swap') return;
  A.t = Math.min(ELA.SW, A.t + dt); const u = A.t / ELA.SW, e = u * u * (3 - 2 * u);
  if (A.wasCar) A.wasCar.position.x = -TOWER.RB * (1 - e);
  A.lod.position.x = TOWER.RB * (1 - e);
  if (A.t >= ELA.SW) { A.ph = 'down'; if (!R.liftTo(0, 0, () => elaDone(A))) elaDone(A); }
}
function elaDone(A) { if (!A || ELA.on !== A) return; ELA.on = null; elaFinish(A); }
function elaFinish(A) { // 收尾：輕量車拿下來、原本那台回原點（藏著）、格子照新的擺、要的那台（完整的車）出來
  A.lod.removeFromParent();
  arrangeCars();
  if (A.wasCar) { scene.add(A.wasCar); A.wasCar.position.set(0, 0, 0); A.wasCar.rotation.set(0, 0, 0); A.wasCar.visible = false; }
  const c = built[A.key]; if (c && cur === A.key) c.car.visible = true;
}
function elaCancel() { const A = ELA.on; if (!A) return; ELA.on = null; stopLiftSnd(); room?.liftSnap(0, 0); elaFinish(A); }
liftAnim = { start: elaStart, step: elaStep, cancel: elaCancel, vis: (k, key) => (ELA.on ? k === ELA.on.was && !!ELA.on.wasCar : k === key), get on() { return ELA.on; }, state: () => (ELA.on ? { key: ELA.on.key, was: ELA.on.was, i: ELA.on.i, ph: ELA.on.ph, lodAt: ELA.on.lod.parent?.name || null, wasAt: ELA.on.wasCar?.parent?.name || null, lodX: ELA.on.lod.position.x, wasX: ELA.on.wasCar ? ELA.on.wasCar.position.x : 0 } : null) };
arrangeCars();
// 走路可以上的車：你的車（停在哪就在哪；第 21 批：跟你同一層的才上得去）；開著的、剛下車停著的那台 walk.js 自己記著
function walkCars() {
  const list = [];
  if (!tripPose || !TWR) return list;
  for (const k of GAME.owned) {
    const p = tripPose[k]; if (!p || k === LENT_K || EL.keys.has(k)) continue; // 第 19 批：借給朋友了；第 21 批：坐電梯中
    if (poseF(p) !== GAR.floor) continue; // 第 21 批：別層的（樓上的格子；你在樓上的時候外面的）走不到
    const name = CARS[k].btn[0];
    if (k === tripFull) { if (!drv && tripS && tripBox) list.push({ key: k, name, x: p.x, z: p.z, heading: p.heading, ...tripBox, h: carH(k), dside: cdSide(k), object: tripS.car }); continue; } // 出門停在電梯圓台上、停進格子（還沒開、沒在開）
    if (PFULL[k]) { list.push({ key: k, name, x: p.x, z: p.z, heading: p.heading, ...PFULL[k].box, h: carH(k), object: PFULL[k].S.car }); continue; } // 第 4 批：大車換開別台（完整的車停著）
    const L = LODS[k]; if (!L?.lod) continue; // 還在載入：載好了會再排一次
    list.push({ key: k, name, x: p.x, z: p.z, heading: p.heading, hx: L.hx, hz: L.hz, cx: L.cx, cz: L.cz, h: carH(k), object: L.lod.car }); // h：大車（怪獸卡車）3 公尺高
  }
  return list;
}

// ---- 你家（村子裡那棟圓塔）：塔的座標 ↔ 世界座標（原點＝塔的中心、x 往門外、z＝車頭朝門時車子的右邊；只管 x、z）----
const garLot = () => HOME.lot || VIL.places.garage.lot; // 第 23 批：塔現在蓋在哪（平常＝你家；去朋友家＝他家）
function garWorld(p) {
  const L = garLot(), c = Math.cos(L.heading), s = Math.sin(L.heading);
  return { x: L.x + p.x * c + p.z * s, z: L.z - p.x * s + p.z * c, heading: (p.heading || 0) + L.heading };
}
function garLocal(x, z) {
  const L = garLot(), c = Math.cos(L.heading), s = Math.sin(L.heading), dx = x - L.x, dz = z - L.z;
  return { x: dx * c - dz * s, z: dx * s + dz * c };
}
const garCols = (open) => GAR.colliders(open, true, true); // 現在這一層的碰撞（世界座標；電梯不在這層＝井擋起來）；第 24 批：開車的（樓上的玻璃留斜坡的口）
// 第 21 批：開車、走路用的世界（VIL 包一層）：塔裡面（樓板蓋得到的地方）地板＝塔的一樓多高（山頂那間 ≈ 103）＋現在這一層；平的、柏油；外面完全照舊
//   第 24 批：外面的斜坡（rampRef 那一圈：開在斜坡上、在樓上）＝斜坡的路面高；一樓、外面＝地面
function proxyWorld() {
  const W = Object.create(VIL), R2 = TOWER.RW * TOWER.RW, UP = [0, 1, 0], RR2 = (TOWER_RAMP.R1 + 1.5) ** 2;
  const inT = (x, z) => { const L = garLot(), dx = x - L.x, dz = z - L.z; return dx * dx + dz * dz < R2; };
  const base = () => GAR.group.position.y + towerFy(GAR.floor);
  const rampH = (x, z) => { // 不配置記憶體（輪子每一步都問）
    const ref = rampRef(); if (ref == null) return null;
    const L = garLot(), dx = x - L.x, dz = z - L.z; if (dx * dx + dz * dz >= RR2) return null;
    const c = Math.cos(L.heading), s = Math.sin(L.heading), lx = dx * c - dz * s, lz = dx * s + dz * c;
    if (!TRAMP.on && Math.abs(wrapPi(Math.atan2(lz, lx) - TOWER_RAMP.A0 - ref)) > TOWER_RAMP.GW + 0.2) return null; // 在樓上：只有這一層的口那邊接斜坡（外面別的地方＝地面：停在外面的車不會浮起來）
    const y = rampAtY(lx, lz, ref);
    return y == null ? null : GAR.group.position.y + y;
  };
  // 第 27 批：隧道那段（hills.js）：玩家在上面那層（開到山上了）＝山的地面；下面那層（隧道裡）＝VIL 的（路）
  const HL = VIL.hills, top = (x, z) => !!HL && HL.high && HL.tunAt(x, z) >= 0;
  // 第 79 批（Nick「馬力機稍微墊高用一個小斜坡開上去」）：改車廠的馬力機台子（DY.h 高）＋南邊的斜坡；不配置記憶體
  const DY = VIL.places?.shop?.dyno, DR = DY && DY.ramp, dyZ0 = DR ? DY.pad.z - DY.pad.hz : 0, dyL = DR ? DR.z1 - DR.z0 : 1, DYN = DR ? (() => { const k = DY.h / dyL, n = Math.hypot(1, k); return [0, 1 / n, k / n]; })() : UP;
  const dyH = (x, z) => (!DR || Math.abs(x - DR.x) > DR.hx || z < dyZ0 || z > DR.z1 ? null : z <= DR.z0 ? DY.h : (DY.h * (DR.z1 - z)) / dyL);
  const gH = (x, z) => { if (inT(x, z)) return base(); const h = rampH(x, z); if (h != null) return h; const d = dyH(x, z); return d != null ? d : top(x, z) ? HL.topAt(x, z) : VIL.heightAt ? VIL.heightAt(x, z) : 0; };
  // 第 91 批：圓環高架橋（VDV.at 挑玩家那一層：VDV.st.py＝上一格玩家多高；問的地方離玩家 30 公尺以上（去這裡、回家）＝照地面那一層找）；不配置記憶體
  const VN = [0, 1, 0], vdY = (x, z) => { const V = VDV; if (!V) return null; const st = V.st, dx = x - st.px, dz = z - st.pz; return V.at(x, z, dx * dx + dz * dz > 900 ? gH(x, z) : st.py); };
  W.heightAt = (x, z) => { const v = vdY(x, z); return v != null ? v : gH(x, z); };
  W.terrainAt = (x, z) => (vdY(x, z) != null || (inT(x, z) ? base() !== 0 : rampH(x, z) != null || dyH(x, z) != null || top(x, z) || (VIL.terrainAt ? VIL.terrainAt(x, z) : false)));
  W.normalAt = (x, z) => (vdY(x, z) != null ? VDV.normal(x, z, VDV.Q.y, VN) || UP : inT(x, z) || rampH(x, z) != null ? UP : dyH(x, z) != null ? (z > DR.z0 ? DYN : UP) : top(x, z) ? HL.topN(x, z) : VIL.normalAt ? VIL.normalAt(x, z) : UP);
  W.surfaceAt = (x, z) => (vdY(x, z) != null || inT(x, z) || rampH(x, z) != null || dyH(x, z) != null ? 0 : top(x, z) ? 1 : VIL.surfaceAt(x, z));
  W.groundAt = gH; // 不管高架橋的地面
  return W;
}

// ---- 出門：村子、你家第一次要蓋（等招牌的字型、蓋一下子），蓋好再出門 ----
async function enterDrive() {
  if (DRIVE.on || RACE.on || trip || enterDrive.busy) return;
  if (!S) { gtoast('車子還在開進車庫，等一下'); return; }
  if (!GAME.owned.has(cur)) return;
  elaCancel(); // 第 33 批：電梯還在載車：馬上做完
  stopRev(); getOut(); engineAudio.resume(); // 在點擊裡、await 之前；坐在車裡（車庫頁的「車內」）就先下車
  trip = true; HOME.in = true; controls.enabled = false; // 第 17 批：出門一定是從車庫裡面開始（載入中名單也寫「在車庫」，不會先跳「在路上」）
  document.body.classList.add('driving'); // 車庫的東西先收起來（換車、選項），畫面變高
  if (!VIL) {
    enterDrive.busy = true;
    status.hidden = false; msg.textContent = '出門中⋯'; prog.parentElement.hidden = true;
    await Promise.race([Promise.all([document.fonts.load('700 58px "Noto Sans TC"', '終點').catch(() => {}), villageFonts(), offroadFonts(), circuitFonts(), neihuFonts(), mountainFonts(), orbayFonts(), hillsFonts()]), new Promise((r) => setTimeout(r, 1600))]);
    await new Promise((r) => setTimeout(r, 30)); // 讓「出門中」先畫出來（蓋村子要一下子，這時候畫面不會動）
    try {
      if (!TR) TR = buildTrack();
      VIL = buildVillage({ renderer }); buildOffroad(VIL, { renderer }); buildCircuit(VIL, { renderer }); buildNeihu(VIL, { renderer, streetDetail: jiangnanDetail }); buildMrt(VIL, { renderer, makeAnimal: buildAnimal, clock: () => Date.now() + (NET.off || 0) /* 第 94 批：列車照伺服器時間跑（朋友同一班車） */ }); buildMountain(VIL, { renderer }); buildHills(VIL, { renderer }); VIL.wrapHome(); VDV = buildViaduct(VIL, { renderer, lotCar: vdLotCar, dims: (k) => LOT_DIMS[k] || null, far: FAR_CARS }); TR.scene.add(VIL.group); // 第 4 批：越野車場（加進 VIL：地形高度、路、地方、碰撞、小地圖）
      const L = VIL.places.garage.lot;
      GAR = buildRoom(renderer, { quality: 'low', exterior: true }); // 第 21 批：圓塔（tower.js）；村子裡看得到玻璃、名牌；地板不反射（省）
      GAR.group.position.set(L.x, VIL.places.garage.y || 0, L.z); GAR.group.rotation.y = L.heading; TR.scene.add(GAR.group);
      GAR.onLift = onLift; // 電梯開始動、停好：馬達聲、碰撞、走得到的車
      PW = proxyWorld();
      OB = buildOrbay(VIL, { renderer }); // 第 6 批：越野車車庫（車庫西邊那棟：牆、停車格、鐵捲門的碰撞都加進 VIL 了）
      $('dealerName').textContent = dealerName();
      if (!meChar) meChar = buildCharacter(meLook());
    } catch (e) {
      console.error(e); enterDrive.busy = false; msg.textContent = '村子沒蓋好，重新整理再試一次';
      if (VIL && !GAR) { VIL.group.removeFromParent(); VIL = null; } // 下次整個重蓋
      trip = false; controls.enabled = true; document.body.classList.remove('driving');
      return;
    }
    // 路上的人和車：車的模型載好、車（含駕駛）、機車、居民先做好放在池子裡（沒做的話第一格頓快 1 秒）；最多等 12 秒，做不出來就沒有
    msg.textContent = '村子的人、車準備中⋯';
    await new Promise((r) => setTimeout(r, 30));
    if (!dcam) dcam = new THREE.PerspectiveCamera(60, 1, 0.1, 2500); // 車流、居民用鏡頭看哪裡不生、不收
    try { NPC = await makeNpc(); } catch (e) { console.error(e); NPC = null; }
    try { crushFx = makeCrush(); } catch (e) { console.error(e); crushFx = null; } // 第 7 批（輾扁）：怪獸卡車的墊子、表演場的垃圾車（垃圾車到了越野車場才做）
    // 走進房子：共用的貼圖、反射（PMREM）、材質先做好，蓋一棟編譯一次 shader（第一次進門不會頓）
    msg.textContent = '房子準備中⋯';
    await new Promise((r) => setTimeout(r, 30));
    try { await warmHouses(); } catch (e) { console.error(e); }
    // 第 3 批（b3-int）：警察（3 台警車、3 個警察先做好、編譯 shader）、警察局裡面（蓋好、編譯）、槍店招牌的字型；做不出來就沒有警察（不擋出門）
    msg.textContent = '警察局、槍店準備中⋯';
    await new Promise((r) => setTimeout(r, 30));
    try { await warmPolice(); } catch (e) { console.error(e); }
    // 第 29 批（Nick 2026-10-23「就用5號的真實度」）：畫質；第一次「漂亮／最真實」要先找樹冠、畫材質貼圖、編 shader（在這裡做，開出去不會頓）
    try {
      LOOK = createLook({ renderer, scene: TR.scene, world: VIL, getCar: lookCar, plain: () => GAR?.group || null, indoor: (c) => (!!GAR && !!TWR && inTower(c.position.x, c.position.z) ? 1 : MRTS.lvl > 0 ? 0.5 : 0), // 第 82 批：捷運站裡、車上也補光（0.7；第 94 批 0.5：顏色才不會被沖淡）
        // 用車頭到圓塔外緣的距離切換近燈。下車走到外面，車庫裡的燈仍留在車上。
        garageBeam: (x,z) => {
          if (!GAR || !TWR || RACE.on) return 0;
          const p=garLocal(x,z);
          return Math.max(0,Math.min(1,(TOWER.RO+2.5-Math.hypot(p.x,p.z))/4));
        },
        night: lookNight, headOn: () => RACE.on || !!(drv && drv.engine) /* 第 98 批：熄火＝大燈關 */, carDims: (car) => (tripS && car === tripS.car ? fullBox(tripS) : null), police: () => police?.npcCars || null, traffic: () => NPC?.traffic?.cars || null }); // 第 30 批：晚上（車燈）、自己的車的大燈放哪裡；第 32 批：警車（紅藍燈）、路上的車（大燈照路）
      const lv = lookPref(); lookBtns(lv);
      if (lv > 0) { msg.textContent = '畫面準備中⋯'; await new Promise((r) => setTimeout(r, 30)); await lookSet(lv, false); renderer.compile(TR.scene, dcam); }
    } catch (e) { console.error(e); }
    enterDrive.busy = false; status.hidden = true;
  }
  startDrive();
}
// 村子比較大：霧推遠一點、鏡頭看遠一點（賽道比賽用原本的）
let FOG0 = null;
function townFog(on) {
  const f = TR.scene.fog; if (!f) return;
  if (!FOG0) FOG0 = [f.near, f.far];
  [f.near, f.far] = on ? [150, 1500] : FOG0;
}
// 開車、走路另外要擋的：賽道的東西（stripColliders）、賽道兩邊的樹（buildTrack）；第 27 批：隧道的牆／洞口上面的欄杆（hills.js：照玩家在哪一層開關，只有玩家有）
const meCols = () => [...stripColliders(), ...(TR?.trees || []), ...(VIL?.hills ? VIL.hills.layerCols : []), ...(VDV ? VDV.cols : [])]; // 第 91 批：高架橋的護欄、橋墩、停車場的車（只給玩家）
// 走路的（walk.js）：第一次出門做（村子、你家蓋好以後），之後一直用同一個
function makeWalker() {
  walker = createWalker({ scene: TR.scene, camera: dcam, world: walkWorld(), colliders: meCols(), bounds: VIL.hills?.walkBounds, character: meChar || buildCharacter(meLook()), hudParent: stage, keyboard: true, onDoor: atDoor, onGetIn });
  walker.setGarage(GAR); // 鐵捲門：碰撞跟著門、門口給「開鐵捲門」
  if (NPC) { walker.addColliders(NPC.peds.props.colliders, 'npc-props'); walker.setMovers(NPC.MOV); } // 板凳、椅子；路上的車、居民（npcStep 每一格換）
  petWrapShift(walker); // 第 95 批：捷運、電扶梯搬你：寵物一起搬
  makeGuns(); // 第 3 批（b3-int）：槍、「揍」的按鈕、警車和警察擋人、小地圖上的警車
}
function startDrive() {
  tripS = S; tripNo++;
  for (const k in ENG) delete ENG[k]; // 第 98 批：出門每台車的引擎都是關著的（上車按「發動」）
  dmgOf(tripS, cur); // 撞爛（damage.js）：出門就接上（分類網格＋暖身，一台 0.1–0.4 秒：卡在出門這一下，不要卡在上車那一下）
  DRIVE.on = true; controls.enabled = false;
  document.body.classList.add('driving'); driveBar.hidden = false;
  const w = stage.clientWidth, h = stage.clientHeight;
  if (!dcam) dcam = new THREE.PerspectiveCamera(60, 1, 0.1, 2500);
  dcam.aspect = w / h; dcam.updateProjectionMatrix(); dcam.userData.w = w; dcam.userData.h = h;
  for (const s of TR.shadows) s.visible = false;
  for (const f of TR.flames) f.visible = false;
  townFog(true);
  for (const k of Object.keys(snooze)) delete snooze[k];
  for (const k of Object.keys(bayLock)) delete bayLock[k];
  GAR.door.t = 0; GAR.setTrophies(trophyCount()); elEnd(); stopLiftSnd(); GAR.liftSnap(0, 0); GAR.setFloor(0); rampReset(); homePlace(); // 第 17 批：你家搬到你那間（下面的停車位置都照新的 lot 算）；第 21 批：電梯在一樓、你在一樓
  if (OB) { OB.door.t = 0; obDoor.drv = null; obDoor.walk = null; } // 第 6 批：越野車車庫的鐵捲門關著
  home = { open: null, hw: false, slow: false }; hurtSaid = false;
  if (!walker) makeWalker();
  npcShow(true);
  police?.setEnabled(true); // 第 3 批（b3-int）
  if (gcam.auto && walker.cameraMode === 'eye') walker.setCamera({ mode: 'follow' }); // 上一趟在小房子裡自動換的第一人稱：換回來
  endSleep(); gcam.maxY = Infinity; gcam.house = false; gcam.auto = false; walker.setCamera({ maxY: null });
  // 這一趟：現在這台停在電梯圓台上（車頭朝鐵捲門；車庫頁選了樓上的車＝電梯已經把它送下來了），你其他的車照存檔停在樓上的格子
  const P = normPark(); TWR = P.tower.slice();
  tripPose = { [cur]: { ...VIL.places.garage.spawn, f: 0 } };
  for (let i = 0; i < TWR.length; i++) if (TWR[i]) tripPose[TWR[i]] = towerPose(i);
  for (const k of GAME.owned) if (k !== cur && !liftOK(k)) { const p = baySpot(k); if (p) tripPose[k] = p; } // 第 6 批：越野車停越野車車庫自己的格子（輕量車）
  if (GAR.tk) GAR.tk.fill(null); // 上一趟掛的東西可能被車庫頁拿走了（Object3D 只有一個 parent）：全部重掛
  parkFull();
  walker.setCars([], { keepParked: false }); // 新的一趟：上次下車停著的那台忘掉
  liftChanged(); // 輕量車掛到村子這棟的格子上、還沒買的擺到車店；碰撞（塔、只擋鏡頭的天花板）、走路可以上的車
  setDest(canShop() ? 'shop' : canBuy() ? 'dealer' : 'circuit'); // 買得起東西就先帶你去買（不然去賽車場比賽）
  walker.teleport(garWorld(SPAWN)); walker.resume();
  // 教怎麼開始：第一次出門 walk.js 先教怎麼走（3.2 秒），接著才說走去上車；已經走到車子旁邊（有「上車」）就不說
  const hint = () => { if (DRIVE.on && trip && walker.mode === 'walk' && !walker.action) walker.toast('走到車子旁邊，按「上車」', 2400); };
  if (startDrive.n++) hint(); else setTimeout(hint, 3400);
  petTripStart(); // 第 95 批：寵物（在你腳邊出現）、🚓 抓／不抓
  lastD = performance.now();
  stage.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
}
startDrive.n = 0;
// 出門停在中間那台（完整模型）：還沒上車，先停好、給它一片影子
function parkFull() {
  const Sx = tripS, p = tripPose[cur];
  TR.scene.add(Sx.car); Sx.car.visible = true; Sx.body.position.y = +CARS[cur].state.height;
  const gy = PW ? PW.heightAt(p.x, p.z) || 0 : 0; // 第 21 批：塔的一樓（山頂那間 ≈ 103）
  Sx.car.position.set(p.x, gy, p.z); Sx.car.rotation.set(0, p.heading, 0); Sx.car.updateMatrixWorld(true);
  Sx.cabin?.userData.setGauges(0, 0); Sx.cabin?.userData.setSteer?.(0);
  carLamps(Sx.car, false); // 第 98 批：停著（引擎關著）車燈不亮
  tripFull = cur; tripBox = fullBox(Sx);
  if (!parkShadow) { parkShadow = sh.clone(); parkShadow.name = 'park-shadow'; }
  const c = Math.cos(p.heading), s = Math.sin(p.heading);
  TR.scene.add(parkShadow); parkShadow.visible = true;
  parkShadow.position.set(p.x + tripBox.cx * c, gy + 0.006, p.z - tripBox.cx * s); parkShadow.rotation.set(-Math.PI / 2, 0, p.heading); parkShadow.scale.set(tripBox.hx / 2.2, tripBox.hz / 0.97, 1);
}
// 完整模型的車身長方形（跟 drive.js 量的一樣：放回原點量車身）
function fullBox(Sx, k = cur) {
  const p = Sx.car.position.clone(), r = Sx.car.rotation.clone();
  Sx.car.position.set(0, 0, 0); Sx.car.rotation.set(0, 0, 0); Sx.car.updateMatrixWorld(true);
  const b = bodyBox(Sx.body); // 第 57 批：坐在裡面的人不算（drive.js）
  Sx.car.position.copy(p); Sx.car.rotation.copy(r); Sx.car.updateMatrixWorld(true);
  return { hx: (b.max.x - b.min.x) / 2, hz: Math.max(b.max.z, -b.min.z, PERF[k]?.halfW || 0), cx: (b.max.x + b.min.x) / 2, cz: 0 }; // 第 4 批：halfW＝輪胎比車身寬的（怪獸卡車 1.905）
}
// 第 4 批：大車換開別台以後停在原地（完整的車、自己的影子）；上車、回車庫頁的時候收掉
function pfullShow(k) {
  const F = PFULL[k]; if (!F) return;
  if (F.S.car.parent !== TR.scene) TR.scene.add(F.S.car);
  F.S.car.visible = true;
  if (!F.sd) { F.sd = sh.clone(); F.sd.position.set(F.box.cx, 0.004, 0); F.sd.scale.set(F.box.hx / 2.2, F.box.hz / 0.97, 1); F.S.car.add(F.sd); }
  F.sd.visible = true;
}
function pfullOff(k, stow) { const F = PFULL[k]; if (!F) return; F.sd?.removeFromParent(); delete PFULL[k]; if (stow) stowFull(F.S); }
// 手機記憶體：完整的車最多留 3 台（k＝現在要開的；村子裡停著的大車（PFULL）不收）
function keepRecent(k) {
  const ri = recent.indexOf(k); if (ri >= 0) recent.splice(ri, 1); recent.push(k);
  while (recent.length > 3) { const i = recent.findIndex((q) => q !== k && !PFULL[q]); if (i < 0) break; dispose(recent.splice(i, 1)[0]); }
}
// 完整模型收回車庫頁（原點、不轉、輪子歸零、藏起來；還在 built 裡：車庫頁切回來不用再載）
function stowFull(Sx) {
  if (!Sx) return;
  if (CD.S === Sx) cdDrop(); // 第 98 批：車門關好（車身換回原本的網格）
  if (MIR.S === Sx) mirrorSet(false); // 第 25 批：照後鏡換回原本的
  if (RIDER.S === Sx) riderOff(); // 第 56 批：沙灘車騎的人拿下來
  seatDetach(Sx.body); // 第 57 批：坐在車上的人（你、朋友）拿下來
  scene.add(Sx.car); Sx.car.position.set(0, 0, 0); Sx.car.rotation.set(0, 0, 0); Sx.car.visible = false;
  Sx.wheels.forEach((w) => (w.rotation.z = 0)); Sx.cabin?.userData.setGauges(0.13, 0); Sx.cabin?.userData.setSteer?.(0);
}
// 開車的（drive.js）：上車、改車廠開走（裝了零件馬力變了）、車店換新車、比完賽都重新做一個
function makeDrv(pose) {
  const Sx = tripS;
  TR.scene.add(Sx.car); Sx.car.visible = true; Sx.body.position.y = +CARS[cur].state.height;
  // 駕駛座視角：車內（cabin.js）的眼睛；手機直拿畫面窄，視角放大一點（跟車庫的「車內」一樣）
  const eye = CABIN_VIEW[cur] ? { ...CABIN_VIEW[cur], fov: cabinFov(cur, dcam.aspect) } : undefined;
  if (RIDES[cur] && eye && riderMake()) { // 第 56 批：沙灘車：騎的人的眼睛往前 6 公分（人不畫）；第 62 批：街車也是
    // 第 90 批：人照畫（頭藏起來）：鏡頭往後 b、往上 u、往下看 a 度，兩隻手握把手才在畫面裡（直拿的畫面窄：手指在兩邊）
    const [b, u, a] = RIDES[cur].fp, e = [RIDER.eye[0] + 0.06 - b, RIDER.eye[1] + u, 0], dx = eye.look[0] - e[0], dy = eye.look[1] - e[1], r = Math.atan2(dy, dx) - (a * Math.PI) / 180, l = Math.hypot(dx, dy);
    eye.eye = e; eye.look = [e[0] + Math.cos(r) * l, e[1] + Math.sin(r) * l, eye.look[2]];
  }
  dEye = eye;
  const dmg = dmgOf(Sx, cur); // 撞爛（damage.js）：換開別台、車店買的新車第一次開才接上
  drv = createDrive({ car: Sx, scene: TR.scene, camera: dcam, perf: { ...PERF[cur], hp: hpOf(cur), vmax: vmaxOf(cur) /* 第 46 批 */ }, world: PW, colliders: meCols(), hudParent: stage,
    revMatchAudio: cur === 'aventador' || cur === 'supra',
    onZone: arrive, onShift: () => dvoice?.shift(), onBlip: () => (dvoice?.blip || dvoice?.shift)?.() /* 第 74 批：降檔補油；第 97 批：不斷油、轉速滑上去（sound.js blip） */, onBump: bump, onLand: orLand, halfW: PERF[cur].halfW /* 第 4 批 */, onImpact: crashed, eye, keyboard: true, camButton: true, mapLayer: walker?.mapLayer, audio: engineAudio /* 第 3 批：輪胎叫 */,
    onEngine: (on) => { ENG[cur] = on; IGN.st?.stop(); IGN.st = null; dvoice?.dispose(); dvoice = on ? engineAudio.voice(cur, { parts: partsOf(cur) }) : null; engLamps(); }, // 第 68 批：手排熄火＝引擎聲停、重新發動＝再來；第 98 批：自排也是（按「發動」「熄火」），車燈跟著
    onCrank: (sec) => { if (PERF[cur]?.bike) return; IGN.st?.stop(); IGN.st = engineAudio.starter?.({ key: cur, dur: sec + 0.05 }) || null; }, // 第 89 批：起動馬達；第 98 批：按「發動」
    crush: crushFx && crushK(cur) ? CRUSH_DRV : null }); // 第 7 批：只有怪獸卡車輾得過去（別的車完全照舊）；第 9 批：越野車（PERF.offroad） // 小地圖的底圖跟走路共用一張
  if (dmg) drv.setDamage(dmg.perf); // 撞壞的車開起來比較慢、方向盤偏
  if (tiltK === 'tilt') drv.setTilt(true, tiltFail); // 轉手機開車
  $('gearTog').hidden = !mtOk(cur); if (gearK === 'mt' && mtOk(cur)) drv.setGearbox('mt', mtOpt(cur)); document.body.classList.toggle('mtgear', drv.gearbox === 'mt'); gaugeApply(); // 第 68 批：手排；第 69 批：自排車（PERF 沒有 mt）沒有 MT，那一格也不出來；第 96 批：自排車也有（不會熄火），只有腳踏車沒有
  if (NPC) drv.addColliders(NPC.peds.props.colliders, 'npc-props'); // 板凳、椅子（路上的車 npcStep 每一格換）
  drv.addColliders(DEALER_DOOR, 'dealer-door'); // 車行的自動門開著：人走得進去，車子擋住
  drv.setCamCeil((x, z) => { if (OB?.inside(x, z, 0.6)) return OB.size.ceil - 0.75; if (TRAMP.on) return rampCeil(x, z); if (VIL.hills && !VIL.hills.high && VIL.hills.tunAt(x, z) >= 0) return VIL.hills.ceil; const c = GAR.ceilingAt(x, z, true); return c < 50 ? GAR.group.position.y + c - 0.75 : Infinity; }); // 第 27 批：隧道裡面＝拱頂底下 // 第 24 批：開在斜坡上＝上面那一圈的底下 // 第 21 批：圓塔現在這一層的天花板（一樓 4.2、樓上 2.9 公尺） // 修 5：越野車車庫裡面追車鏡頭壓在天花板下面（以前鏡頭穿出去、屋頂不畫＝看到天空）
  if (police) drv.setMarkers(police.markers); // 第 3 批（b3-int）：小地圖上的警車
  drv.teleport(pose);
  tripFull = cur; tripPose[cur] = { x: pose.x, z: pose.z, heading: pose.heading, f: floorAt(pose.x, pose.z) }; if (parkShadow) parkShadow.visible = false;
  home.open = null; obDoor.drv = null; // 門的碰撞下一格放（照門現在開著還是關著；第 6 批：越野車車庫的門一樣）
  arrangeCars(); // 停著的車：放碰撞（開車的是新的）、走路的清單
  drv.setDestination(tripDest);
  const eOn = !!ENG[cur] || !!PERF[cur]?.bike; drv.setEngine(eOn); // 第 98 批：引擎照這一趟記的（沒發動過＝關著：油門那顆是「發動」）；改車廠開走、比完賽照舊發動著
  dvoice?.dispose(); dvoice = eOn ? engineAudio.voice(cur, { parts: partsOf(cur) }) : null; engLamps();
  popDrv(); // 跳燈（86、R7）
}
// 第 89 批（Nick「車子發動要有點火」）：起動馬達的聲音（sound.js starter()）；第 98 批（Nick 2026-11-17「要可自己發動熄火…下車時車一樣發動只能在車上發動熄火」）：
//   不再上車就自己點火：油門那顆變「發動」，按了才轉起動馬達（drive.js engStep → onCrank → onEngine(true)）；換檔桿下面「熄火」→ onEngine(false)。
//   ENG[車]＝這一趟那台的引擎發動著；下車照樣發動著（引擎聲照距離小聲、大燈亮著：engOut）；停進格子、換開別台、被抓、回車庫頁＝熄火
const IGN = { st: null }, ENG = {};
function engLamps() { if (tripS?.car) carLamps(tripS.car, !!(drv && drv.engine) && !PERF[cur]?.bike); }
function engOff(k) { ENG[k] = false; if (k === cur) { IGN.st?.stop(); IGN.st = null; dvoice?.dispose(); dvoice = null; } }
// 下車走開了：引擎聲照距離小聲（7 公尺一半、30 公尺幾乎聽不到）；房子裡聽不到
function engOut(t) {
  if (!dvoice) return;
  let g = 1;
  if (walker && walker.mode !== 'off') { const w = walker.telemetry(), d = Math.hypot(w.x - t.x, w.z - t.z); g = indoor || d > 80 ? 0 : Math.min(1, 1.1 / (1 + (d / 7) * (d / 7))); }
  if (Math.abs(g - dvoice.gain) > 0.02 || (g === 0) !== (dvoice.gain === 0)) dvoice.setGain(g);
}
// 改車廠有沒有買得起的（還沒裝的引擎零件、還沒買的輪胎）
function canShop() {
  const P = PERF[cur], T = tyresOf(cur), fix = DAMAGE.cost(GAME.dmg[cur], P.price);
  return (fix > 0 && GAME.money >= fix) || P.parts.some((p) => !partsOf(cur).includes(p[0]) && GAME.money >= p[4]) || [1, 2].some((n) => !T.own.includes(n) && GAME.money >= P.tyres[n - 1]);
}
function setDest(d) {
  tripDest = d || null;
  drv?.setDestination(d); walker?.setDestination(d); // 開車、走路都跟著這個目的地（左上角、小地圖的路線、光柱）
  if (d && OB && drv && walker?.mode === 'off') { const t = drv.telemetry(); if (OB.inside(t.x, t.z)) openOrbay(); } // 修 7：在越野車車庫裡面按「去哪裡」：鐵捲門自己打開（不然路線穿過關著的門，開過去就卡住）
  destBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.d === d)));
  destOpen(false);
}
// 試玩只在玩家按「去哪裡」或大地圖「去這裡」時移動。出門、改完車等自動設定的路線不搬人。
function chooseDestination(key, mapName) {
  if (!DRIVE.on) return;
  const walking = mapWalking(), player = walking ? walker : drv;
  const place = VIL.places[key];
  if (!TRIAL_FREE || !place?.spawn) {
    setDest(key);
    if (mapName) player?.toast(`去${mapName}：跟著左上角的箭頭`, 2200);
    return;
  }
  if (mapMode() !== MAP_BIG || EL.ride || DYNO.on || boarding || ciMenuEl) return;
  // 人回到大廳、車停在門外，避開停著車的電梯。店家用停車區，spawn 是離店的出口。
  let pose = place.park || place.spawn;
  if (key === 'garage') pose = walking ? garWorld(SPAWN) : { x: place.apron.x, z: place.apron.z, heading: place.door.heading + Math.PI };
  if (walking && MRTS.lvl) mrtDown();
  if (TRAMP.on) rampReset();
  if (GAR.floor) { GAR.setFloor(0); liftChanged(); }
  hillStop(); HILL.prev = -1;
  setDest(null);
  player.teleport(pose);
  if (!walking) tripPose[cur] = { ...pose, f: 0 };
}
destBtns.forEach((b) => b.addEventListener('click', () => chooseDestination(b.dataset.d)));
// 修 11：手機橫拿全螢幕開車的時候「去哪裡」收成一顆（garage.css .dtog）：按了打開，選了、開走了就收起來
// Nick 2026-10-10「按鈕不用總是全部顯示 可以效法目的地選單那樣 點了再列出來 再點一次就收起來」：去哪裡、⋯（聲音、全螢幕、換視角）
//   平常收起來（garage.css）；停著打開的，開走了（超過 4 m/s）就收；開著的時候打開的，8 秒後收（FOLD：−1 開走就收、> 0 還有幾秒）
const FOLD = { destsopen: -1, moreopen: -1 };
// 第 75 批（Nick 2026-11-08「人在走路的時後…直接回車庫那些選項請收起來」）：走路也一樣收（garage.css 走路的 .dtog、.moretog）；「動起來」＝車超過 4 m/s、人走超過 0.6 m/s（走 1.4、跑 4.5）
const hudMoving = () => { if (!DRIVE.on) return false; if (walker?.mode === 'walk') return walker.telemetry().speed > 0.6; const t = drv?.telemetry(); return !!t && Math.abs(t.v) > 4; };
const foldStart = () => (hudMoving() ? 8 : -1);
function destOpen(on) { if (bodyFlags.destsopen === on) return; bodyFlag('destsopen', on); $('destTog').setAttribute('aria-expanded', String(on)); if (on) FOLD.destsopen = foldStart(); }
function moreOpen(on) { if (!on) { sizeOpen(false); tiltOpen(false); lookOpen(false); musOpen(false); gaugeOpen(false); } if (bodyFlags.moreopen === on) return; bodyFlag('moreopen', on); const b = $('moreTog'); b.setAttribute('aria-expanded', String(on)); b.textContent = on ? '✕' : '⋯'; if (on) FOLD.moreopen = foldStart(); }
// 按鈕大小（Nick 2026-10-10）：小 0.8、中 1（原本的）、大 1.15；每支手機自己記（carid.btnsize，不用搬家、不上雲端）
const BTN_Z = { s: 0.8, m: 1, l: 1.15 }, BTN_KEY = 'carid.btnsize';
// 「大」只放大到排得下：直拿看寬（390 寬剛好排滿＝1 倍）、橫拿看高（340 高＝1 倍）；小螢幕（或手機「顯示大小」調大）上「大」＝「中」
let btnK = 'm';
function btnZoom() { const z = BTN_Z[btnK]; if (z <= 1) return z; const W = innerWidth, H = innerHeight, cap = H <= 560 ? H / 340 : W / 390; return +Math.max(1, Math.min(z, cap)).toFixed(2); }
function btnApply() { const z = String(btnZoom()); if (document.documentElement.style.getPropertyValue('--hudz') !== z) document.documentElement.style.setProperty('--hudz', z); }
addEventListener('resize', btnApply);
function btnSize(k, keep) {
  if (!BTN_Z[k]) k = 'm';
  btnK = k; btnApply();
  for (const b of document.querySelectorAll('#sizePop button')) b.setAttribute('aria-pressed', String(b.dataset.z === k));
  if (keep) try { localStorage.setItem(BTN_KEY, k); } catch {}
}
function sizeOpen(on) { if (on) { tiltOpen(false); lookOpen(false); musOpen(false); gaugeOpen(false); } if (bodyFlags.sizeopen === on) return; bodyFlag('sizeopen', on); $('sizeTog').setAttribute('aria-expanded', String(on)); if (on) FOLD.moreopen = foldStart(); }
try { btnSize(localStorage.getItem(BTN_KEY)); } catch { btnSize('m'); }
$('sizeTog').addEventListener('click', () => sizeOpen(true));
for (const b of document.querySelectorAll('#sizePop button')) b.addEventListener('click', () => { btnSize(b.dataset.z, true); sizeOpen(false); });
// 轉手機開車（Nick 2026-10-17「把手機本身改成可以方向盤的模式」）：「⋯」那一排多一顆「🎮」→「方向盤 按鈕 ⬅➡／轉手機 📱」；
//   一開始是按鈕；每支手機自己記（carid.tilt，跟按鈕大小一樣不用搬家、不上雲端）；這支手機沒有感應器（drive.js 1.5 秒沒資料）就變回按鈕
const TILT_KEY = 'carid.tilt';
let tiltK = 'btn';
const tiltFail = () => tiltMode('btn', true);
function tiltMode(k, keep) {
  tiltK = k === 'tilt' ? 'tilt' : 'btn';
  for (const b of document.querySelectorAll('#tiltPop button')) b.setAttribute('aria-pressed', String(b.dataset.t === tiltK));
  if (keep) try { localStorage.setItem(TILT_KEY, tiltK); } catch {}
  if (drv) drv.setTilt(tiltK === 'tilt', tiltFail);
}
function tiltOpen(on) { if (on) { sizeOpen(false); lookOpen(false); musOpen(false); gaugeOpen(false); } if (bodyFlags.tiltopen === on) return; bodyFlag('tiltopen', on); $('tiltTog').setAttribute('aria-expanded', String(on)); if (on) FOLD.moreopen = foldStart(); }
try { tiltMode(localStorage.getItem(TILT_KEY)); } catch { tiltMode('btn'); }
$('tiltTog').addEventListener('click', () => tiltOpen(true));
for (const b of document.querySelectorAll('#tiltPop button')) b.addEventListener('click', () => {
  const k = b.dataset.t, ask = k === 'tilt' && typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function'; // iPhone：要先問可不可以用
  tiltOpen(false);
  if (ask) DeviceMotionEvent.requestPermission().then((r) => tiltMode(r === 'granted' ? 'tilt' : 'btn', true), tiltFail); else tiltMode(k, true);
});
// 第 68 批：手排（Nick 2026-11-06「車子做手排的」、卡片「要有離合器」→ 草稿第 2 版「照這樣做」）：「⋯」那一排多一顆「自排／手排」，按一下切換；
//   每支手機自己記（carid.gear，跟按鈕大小一樣不用搬家、不上雲端）；沒選過＝自排（跟以前一樣）。手排：drive.js setGearbox('mt')（▲ ▼、離合器、熄火、紅線斷油）
const GEAR_KEY = 'carid.gear';
// 第 96 批（Nick 2026-11-16「改成自排車也能換手排只是不會突然熄火」）：每台有引擎的車都能選 MT（腳踏車沒有）；本來是自排的（PERF 沒有 mt）手排不會熄火
const mtOk = (k) => !!PERF[k] && !PERF[k].bike, mtOpt = (k) => ({ noStall: !PERF[k]?.mt });
let gearK = 'at';
function gearMode(k, keep) {
  gearK = k === 'mt' ? 'mt' : 'at';
  const b = $('gearTog'); b.textContent = gearK === 'mt' ? 'MT' : 'AT'; b.setAttribute('aria-pressed', String(gearK === 'mt')); // 第 69 批：寫 AT／MT（Nick 2026-11-07）
  if (keep) try { localStorage.setItem(GEAR_KEY, gearK); } catch {}
  if (drv) drv.setGearbox(gearK === 'mt' && mtOk(cur) ? 'mt' : 'at', mtOpt(cur));
  document.body.classList.toggle('mtgear', !!drv && drv.gearbox === 'mt'); // 第 69 批：橫拿的「去哪裡」讓位給換檔桿（garage.css）
}
try { gearMode(localStorage.getItem(GEAR_KEY)); } catch { gearMode('at'); }
// 第 98 批（Nick 2026-11-17「在做一個選項一樣放在選單裡可選要用現在這種儀表板還是那台車的」，草稿「儀表板」那一頁「照這樣做」）：
//   「⋯」那一排多一顆儀表的按鈕 →「儀表板 遊戲的／原車的」；原車的＝下面中間換成那台車真的儀表（cabin.js cabinHud）；每支手機自己記（carid.gauge，不用搬家、不上雲端）
const GAUGE_KEY = 'carid.gauge';
let gaugeK = 'game';
const gaugeApply = () => { if (drv) drv.setGauge(gaugeK === 'car' ? cabinHud(cur) : null); };
function gaugeMode(k, keep) {
  gaugeK = k === 'car' ? 'car' : 'game';
  for (const b of document.querySelectorAll('#gaugePop button')) b.setAttribute('aria-pressed', String(b.dataset.g === gaugeK));
  if (keep) try { localStorage.setItem(GAUGE_KEY, gaugeK); } catch {}
  gaugeApply();
}
function gaugeOpen(on) { if (on) { sizeOpen(false); tiltOpen(false); lookOpen(false); musOpen(false); } if (bodyFlags.gaugeopen === on) return; bodyFlag('gaugeopen', on); $('gaugeTog').setAttribute('aria-expanded', String(on)); if (on) FOLD.moreopen = foldStart(); }
try { gaugeMode(localStorage.getItem(GAUGE_KEY)); } catch { gaugeMode('game'); }
$('gaugeTog').addEventListener('click', () => gaugeOpen(true));
for (const b of document.querySelectorAll('#gaugePop button')) b.addEventListener('click', () => { gaugeMode(b.dataset.g, true); gaugeOpen(false); gtoast(gaugeK === 'car' ? '儀表板：原車的（這台車真的儀表）' : '儀表板：遊戲的', 1400); });
$('gearTog').addEventListener('click', () => { gearMode(gearK === 'mt' ? 'at' : 'mt', true); gtoast(gearK === 'mt' ? 'MT 手排：左邊的換檔桿按著往上滑升檔、往下滑降檔' + (PERF[cur]?.mt ? '' : '（這台本來是自排：不會熄火）') : 'AT 自排：車子自己換檔', 2000); FOLD.moreopen = foldStart(); });
// 畫質（第 29 批，Nick 2026-10-23「就用5號的真實度」）：「⋯」那一排多一顆「✨」（🎮 左邊）→「畫質 最真實／漂亮／順」（look.js）；
//   每支手機自己記（carid.look，跟按鈕大小一樣不用搬家、不上雲端）；沒選過：電腦模擬的（測試）＝順，畫得了半精度＝最真實，不然＝漂亮
const LOOK_KEY = 'carid.look';
const lookCar = () => ((DRIVE.on || RACE.on) && tripS?.car) || (RACE.on && S?.car) || null; // 車漆反射天空（最真實）：現在開的這台
// 第 42 批：還沒出門（LOOK 還沒做）也照 look.js 的判斷（lookCaps）給沒選過的畫質；車庫頁「出門」下面那一格（#lookRow）跟「⋯ → ✨」一起亮
const LOOK_TIP = ['最順，舊手機也跑得動。', '漂亮，比較順。', '最漂亮，手機可能會卡。'];
function lookPref() { let v = null; try { v = localStorage.getItem(LOOK_KEY); } catch {} if (v === '0' || v === '1' || v === '2') return +v; if (LOOK) return LOOK.pref; try { return lookCaps(renderer).pref; } catch { return 0; } }
function lookBtns(lv) { for (const b of document.querySelectorAll('#lookPop button, #lookRow button')) b.setAttribute('aria-pressed', String(+b.dataset.l === lv)); $('lookTip').textContent = LOOK_TIP[lv] || ''; }
async function lookSet(lv, tell) {
  if (!LOOK) return;
  crushFx?.restoreAll(); // 壓扁的樹先長回來（樹冠的三角形換來換去，頂點原本的位置要對）
  if (tell && lv === 2 && LOOK.level !== 2) gtoast('畫質：超高（準備中⋯）', 2400);
  const got = await LOOK.set(lv);
  await Promise.all(Object.values(built).map(car => car?.setDetailQuality?.(got)));
  if (LOOK.level !== got) return;
  lookBtns(got); if (MIR.on) mirrorSet(true); // 後照鏡的圖換精度
  if (tell) gtoast('畫質：' + LOOK_NAMES[got], 1400);
}
// 第 30 批（Nick 2026-10-24，卡片選「自動輪流」）：look.js 的一天（24 分鐘）；燈亮多少變了 → 完整的車（masks.js 的車漆 shader）、輕量車（路上的車、朋友的車）的大燈、尾燈一起亮
// 第 37 批（Nick 2026-10-25「漂亮那階不順」，選 1 2 3）：出門＋漂亮＝畫的像素最多 70 萬（garage.src.html pxLow）；回車庫頁、換別的畫質就換回來
// 第 39 批：出門＋最真實＝畫 2 倍細再縮小（garage.src.html pxHigh）；第 41 批：手機的超高不畫兩倍（LOOK.max）
function pxStep() { const lv = DRIVE.on && LOOK ? LOOK.level : 0, low = lv === 1, high = lv === 2 && LOOK.max; if (low !== pxLow || high !== pxHigh) { pxLow = low; pxHigh = high; resize(); } }
function lookNight(k) { PAINT_NIGHT.value = k; buildLodCar.night(k); } // 第 31 批：路上的車的燈也跟著 0–1 慢慢亮
function lookOpen(on) { if (on) { sizeOpen(false); tiltOpen(false); musOpen(false); gaugeOpen(false); } if (bodyFlags.lookopen === on) return; bodyFlag('lookopen', on); $('lookTog').setAttribute('aria-expanded', String(on)); if (on) FOLD.moreopen = foldStart(); }
lookBtns(lookPref());
$('lookTog').addEventListener('click', () => lookOpen(true));
for (const b of document.querySelectorAll('#lookPop button')) b.addEventListener('click', () => {
  const lv = +b.dataset.l; lookOpen(false); lookBtns(lv);
  try { localStorage.setItem(LOOK_KEY, String(lv)); } catch {}
  lookSet(lv, true);
});
// 第 42 批（Nick 2026-10-25「在這個頁面就要可以改畫質 剛剛開太高 結果現在可能跑不動 根本進不去遊戲」）：車庫頁就能換；還沒出門過＝記下來，出門的時候照這個做
for (const b of document.querySelectorAll('#lookRow button')) b.addEventListener('click', () => {
  const lv = +b.dataset.l; lookBtns(lv);
  try { localStorage.setItem(LOOK_KEY, String(lv)); } catch {}
  if (LOOK) lookSet(lv, true);
  else {
    for (const car of Object.values(built)) car?.setDetailQuality?.(lv);
    gtoast('畫質：' + LOOK_NAMES[lv], 1400);
  }
});
// 跳燈（Nick 2026-10-17，草稿 https://claude.ai/artifact/NjStMe4AhSWuk9dBUELzde；popup.js）：86、R7 開車的時候「手煞車」旁邊多一顆「跳燈」（drive.js setPop）
//   按一下燈蓋立起來、燈亮；再按一下收回去。每台車記在存檔 GAME.pop（{車: 1}）；借來的車不記（下次借又是關著的）。朋友看得到（netState 的 pl）
const POP = { P: null }; // 現在開的這台的燈座（makeDrv 換）
const popT = () => (calm ? 0.12 : 0.3);
function popDrv() { // makeDrv 最後叫：放到存檔的樣子（不用轉）、按鈕出現（沒有跳燈的車＝藏起來）
  const P = tripS?.body.getObjectByName('popup')?.userData.pop || null;
  POP.P = P;
  if (P && !BORROW_K) P.set(!!GAME.pop?.[cur], 0);
  drv.setPop(P ? P.on : null, popToggle);
}
function popToggle() {
  const P = POP.P; if (!P || !drv) return;
  const on = !P.on; P.set(on, popT()); drv.setPop(on, popToggle);
  if (!BORROW_K) { GAME.pop = GAME.pop || {}; if (on) GAME.pop[cur] = 1; else delete GAME.pop[cur]; save(); }
}
const popStep = (dt) => { if (POP.P) POP.P.step(dt); }; // 只有在轉的時候才改東西
const popSend = () => (POP.P && POP.P.on && POP.P.mesh.parent && POP.P.mesh.parent === tripS?.body ? 1 : 0); // 送給朋友：燈開著嗎
function foldStep(dt, moving) { // 每一格（開車、走路）：moving＝動起來了（hudMoving）
  if (bodyFlags.destsopen && (FOLD.destsopen < 0 ? moving : (FOLD.destsopen -= dt) <= 0)) destOpen(false);
  if (bodyFlags.moreopen && (FOLD.moreopen < 0 ? moving : (FOLD.moreopen -= dt) <= 0)) moreOpen(false);
}
$('destTog').addEventListener('click', () => destOpen(!bodyFlags.destsopen));
$('moreTog').addEventListener('click', () => moreOpen(!bodyFlags.moreopen));

// 撞到東西：手機震一下（按過畫面才可以震）
function bump(s) {
  if (s > 3 && navigator.vibrate && navigator.userActivation?.hasBeenActive) try { navigator.vibrate(Math.min(60, s * 8)); } catch { /* 不能震就算了 */ }
}
// 撞到東西（drive.js 的 onImpact）→ 車子凹、玻璃破、燈破、零件掉、冒煙（damage.js，撞車聲也是它叫）；開起來變慢；存起來，到改車廠修好以前一直是壞的
let hurtSaid = false; // 這一趟說過「去改車廠修」了
function crashed(e) {
  if (!CRASH_DAMAGE) { if (e.speed > 3) try { engineAudio.crash({ strength: Math.min(1, Math.max(0.05, (e.speed - 2) / 24)), glass: 0, pan: 0 }); } catch { /* 沒聲音也沒關係 */ } return; } // 撞爛關掉：只有撞車聲
  const dmg = tripS?.dmg;
  if (!dmg || !drv) return;
  const r = dmg.hit(e);
  if (!r) return;
  drv.setDamage(dmg.perf);
  GAME.dmg[cur] = dmg.state; save();
  if (dmg.health < 0.5 && !hurtSaid) { hurtSaid = true; drv.toast(`車子撞壞了：開去${SHOP_NAME}修`, 2600); }
}
// 開進哪裡（drive.js 的 onZone）：上快速道路說一聲可以開多快
function arrive(name, inside) {
  if (!inside || !DRIVE.on || !home) return;
  if (name === 'orbay' && !home.ob && !liftOK(cur)) { home.ob = true; drv.toast('越野車車庫：開進去停在黃線的格子裡', 2800); } // 第 6 批
  if (name === 'offroad' && !home.or) { home.or = true; drv.toast('到越野車場了！越野車行買越野車，起跑區比越野賽', 2800); } // 第 4 批
  if (name === 'neihu' && !home.nhs) { home.nhs = true; drv.toast('到港墘站了！上面是捷運文湖線，可以下車走走', 2800); } // 內湖（neihu.js）
  if (name === 'mountain' && !home.mt && VIL.homeSites?.[HOME.slot]?.via !== 'mountain') { home.mt = true; drv.toast(`到山頂了！海拔 ${Math.round(VIL.mountain?.top || 100)} 公尺，下車去涼亭看風景`, 2800); } // 山（mountain.js）；第 21 批：你家就在山頂不用說
  if (name === 'highway' && !home.hw) { home.hw = true; drv.toast(`上快速道路了：油門踩到底，看 ${CARS[cur].btn[0]} 開得到幾 km/h！`, 2800); }
}

// ---- 爬山計時賽（mountain.js）：往上開過山腳的起點門開始計時，開過山頂的終點門（或開進山頂）停；每台車記最快的（GAME.best.hill）----
const HILL = { on: false, t: 0, doneT: 0, prev: -1, drv: null, el: null, tm: null, bs: null, shown: '', pr: { s: 0, d: 0, h: 0, i: 0, t: 0, side: 0 } };
const hillFmt = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
function hillHud(on) {
  if (on && !HILL.el) {
    const st = document.createElement('style'); st.textContent = '.hill-t{position:absolute;top:58px;left:10px;z-index:4;min-width:120px;padding:7px 13px 8px;border-radius:16px;background:rgba(14,15,18,0.66);color:#F2F3F5;font-family:"Noto Sans TC","PingFang TC",sans-serif;line-height:1.2;pointer-events:none;-webkit-user-select:none;user-select:none}.hill-t small{display:block;font-size:13px;font-weight:600;color:#9FE0B5}.hill-t b{display:block;font:700 30px/1.1 "Barlow Condensed","Arial Narrow",sans-serif;letter-spacing:.02em;font-variant-numeric:tabular-nums}.hill-t span{display:block;font-size:13px;font-weight:600;color:#C6CAD1}body:not(.driving) .hill-t{display:none}';
    document.head.appendChild(st);
    const el = document.createElement('div'); el.className = 'hill-t'; el.hidden = true;
    const lb = document.createElement('small'); lb.textContent = '爬山計時賽'; HILL.tm = document.createElement('b'); HILL.bs = document.createElement('span');
    el.append(lb, HILL.tm, HILL.bs); stage.appendChild(el); HILL.el = el;
  }
  if (HILL.el) HILL.el.hidden = !on;
}
function hillStop(why) {
  if (!HILL.on) return;
  HILL.on = false; hillHud(false); ghHillStop(); // 鬼影車（ghost.src.js）也收掉
  if (why && drv) drv.toast(why, 2200);
}
function hillStep(t, dt) {
  const M = VIL?.mountain; if (!M || !drv) return;
  if (HILL.drv !== drv) { HILL.drv = drv; HILL.prev = -1; hillStop(); ghHillStop(); } // 換了一台、重新出門、比賽回來
  if (t.paused || t.auto || jailed() || (walker && walker.mode === 'walk') || ciRace || orRace) { HILL.prev = -1; hillStop(HILL.on ? '爬山計時賽取消了' : null); if (HILL.doneT > 0) { HILL.doneT = 0; hillHud(false); } return; } // 下車：結果也收起來
  const tr = M.trial, onM = M.inMountain(t.x, t.z) || M.onRoad(t.x, t.z);
  const p = onM ? M.road.project(t.x, t.z, 12, HILL.pr) : null, s = p && p.i >= 0 ? p.s : -1;
  if (!HILL.on) {
    if (s >= 0 && HILL.prev >= 0 && HILL.prev < tr.s0 && s >= tr.s0 && p.d < 6 && t.v > 0.5) { // 往上開過起點
      HILL.on = true; HILL.t = 0; HILL.shown = ''; hillHud(true);
      const b = GAME.best.hill[cur]; HILL.bs.textContent = b ? `最快 ${hillFmt(b)}` : '開到山頂！';
      drv.toast(GH.arm?.board === 'hill' ? `爬山計時賽開始！追 👻 ${GH.arm.self ? '自己最快的那一趟' : GH.arm.name}` : '爬山計時賽開始！開到山頂', 1800);
      ghHillStart(t); // 錄這一趟、鬼影車出發
    }
  } else {
    HILL.t += dt; ghHillRec(t);
    const fin = (s >= tr.s1 && p.d < 8) || (t.x > M.summit.x0 && t.x < M.summit.x1 && t.z > M.summit.z0 && t.z < M.summit.z1); // 越野車走捷徑上來也算
    if (fin) {
      const tt = Math.round(HILL.t * 100) / 100, old = GAME.best.hill[cur], rec = !old || tt < old;
      if (rec) { GAME.best.hill[cur] = tt; save(); }
      const vs = ghVs('hill', tt), card = !!vs; ghHillEnd(t, tt); netHill(tt); // 交給網站的排行榜；一起比賽（net.src.js）
      HILL.on = false; HILL.tm.textContent = hillFmt(tt); HILL.bs.textContent = rec ? '新紀錄！' : `最快 ${hillFmt(old)}`;
      if (card) { drv.toast('', 0); ghCard({ t: tt, rec }); } // 第 99 批：跟鬼影車跑的：小卡片（比他快還是慢、朋友裡第幾名、再跑一次）
      else drv.toast((rec ? `到山頂了！${hillFmt(tt)}　新紀錄！` : `到山頂了！${hillFmt(tt)}（最快 ${hillFmt(old)}）`) + vs, 3200);
      HILL.doneT = 4; // 結果留 4 秒
    } else if (HILL.t > 600 || !onM || (s >= 0 && s < tr.s0 - 40)) { HILL.prev = s; hillStop('爬山計時賽取消了'); return; }
    else { const txt = hillFmt(HILL.t); if (txt !== HILL.shown) { HILL.shown = txt; HILL.tm.textContent = txt; } }
  }
  if (!HILL.on && HILL.doneT > 0) { HILL.doneT -= dt; if (HILL.doneT <= 0) hillHud(false); }
  HILL.prev = s;
}

// ---- 下車、上車（walk.js）：停住了按「下車」，車子停在原地；走到哪一台旁邊按「上車」就開那台 ----
// 第 21 批：停在圓塔樓上的空格子裡（差一點點：自己開正再下車，車頭朝外）＝停進去（車子掛到格子上）；一樓沒有格子：停在哪就在哪
function parkSpot(t) {
  const ob = orbaySpot(t); if (ob) return ob; // 第 6 批：越野車停進越野車車庫的格子
  if (!TWR || !GAR.floor || !liftOK(cur)) return null; // 第 23 批：朋友家的格子不能停 → 第 32 批：可以了（停在他家空的格子，只有這一趟；回家、被請出去、走遠了車就到門口外面）
  const q = garLocal(t.x, t.z), h = wrapPi(t.heading - garLot().heading), TW = twrNow();
  for (const b of TOWER_BAYS) {
    if (b.f !== GAR.floor || b.road || TW[b.id] || Math.abs(wrapPi(h - b.heading)) > 0.6) continue; // 歪太多（橫著停、倒車停進去）不算；第 24 批：斜坡的路不能停
    const ca = Math.cos(b.a), sa = Math.sin(b.a), u = q.x * ca + q.z * sa - TOWER.RB, v = q.z * ca - q.x * sa; // 格子的本地：u 往外、v 往旁邊
    if (u < -2.4 || u > 2.6 || Math.abs(v) > 1.5) continue; // 開到底（車頭碰到玻璃）、還在電梯口都算，parkAt 會擺正
    const w = garWorld(b);
    return { x: w.x, z: w.z, heading: t.heading + wrapPi(w.heading - t.heading), tw: b.id };
  }
  return null;
}
function leaveCar() {
  if (!drv || !walker || !DRIVE.on || !tripPose || jailed()) return; // 第 3 批：被抓到了不能下車
  const t = drv.telemetry(); if (t.paused || t.auto) return;
  if (TRAMP.on || (GAR?.floor >= 1 && !inTower(t.x, t.z, 1.2))) { drv.toast('在斜坡上不能下車', 1800); return; } // 第 24 批
  const spot = Math.abs(t.v) < 1 && !BORROW_K ? parkSpot(t) : null; // 第 19 批：借來的車不停進你的格子
  if (spot && (Math.hypot(spot.x - t.x, spot.z - t.z) > 0.02 || Math.abs(wrapPi(spot.heading - t.heading)) > 0.01)) { // 開正（0.6–1 秒）再下車
    const d = drv; drv.parkAt(spot, () => { if (drv === d && DRIVE.on && trip) outAt(spot); }); return;
  }
  outAt(spot);
}
function outAt(spot, op = null) { // 第 57 批：op＝{ seat: { side, u }, paused }（從別的位子下車）；回傳 walk.js 的那台車（null＝沒下）
  const car = walker.getOut(drv, tripS, { key: cur, name: CARS[cur].btn[0], h: carH(cur), dside: cdSide(cur), ...(op || {}) }); // 開太快、四邊都沒地方站就不下（walk.js 會說）
  if (!car) return null;
  tripPose[cur] = { x: car.x, z: car.z, heading: car.heading, f: floorAt(car.x, car.z) };
  // 第 98 批：下車引擎照樣發動著（以前這裡熄火）
  tripS?.cabin?.userData.setGauges(0, 0); tripS?.cabin?.userData.setSteer?.(0);
  const TW = twrNow(); // 第 32 批：在朋友家＝他的格子（GV.want）
  if (spot?.tw != null && liftOK(cur) && !TW[spot.tw]) { // 停進格子：車子掛到格子上；開車的收掉（上車再做一個：車子要從格子拿下來）
    dropDrv(); TW[spot.tw] = cur; tripPose[cur] = towerPose(spot.tw); if (GV.on) GV.mine = spot.tw;
    const b = TOWER_BAYS[spot.tw];
    walker.toast(`${CARS[cur].btn[0]} 停好了：${towerFlTxt(b.f)} ${b.i + 1} 號`, 2200);
  } else if (spot?.bay != null) walker.toast(`${CARS[cur].btn[0]} 停好了：越野車車庫 ${spot.bay + 1} 號格`, 2200); // 第 6 批
  arrangeCars(); keepPark();
  return car;
}
// 剛下來那台的開車（停著、還沒熄掉的 drv）收掉；walk.js 記的「剛下來那台」也忘掉：上車再做一個（停進格子、走路坐電梯的時候）
function dropDrv() { engOff(cur); drv.dispose(); drv = null; engLamps(); /* 第 98 批：停進格子、走去坐電梯＝熄火 */ home.open = null; obDoor.drv = null; walker.setCars([], { keepParked: false }); }
// 開走停在格子裡的那台：從格子拿下來（完整模型交給 makeDrv 放回村子的場景；輕量車交給 arrangeCars 收掉），那格空出來
function offTower(k) {
  const p = tripPose?.[k]; if (!p || p.tw == null) return null;
  const i = p.tw, pose = { x: p.x, z: p.z, heading: p.heading, f: TOWER_BAYS[i].f };
  twrNow()[i] = null; tripPose[k] = pose; if (GV.on && i === GV.mine) GV.mine = -1; // 第 32 批：在朋友家＝他的格子
  if (GAR.cars[i]) GAR.take(i);
  if (GAR.tk) GAR.tk[i] = null;
  keepPark();
  return pose;
}
// 坐進車裡了（walk.js 的 onGetIn）：剛下來那台＝接著開；出門停在電梯圓台上那台、停進格子那台（完整模型）＝開始開；別台（輕量車）＝換成完整的車開
// 第 57 批：seat＝{ i, side, u }（選位子）：i > 0＝坐別的位子（車子不動：paxStart）；car.hop＝朋友的車（坐上去）
function onGetIn(car, seat = null) {
  if (!trip || !DRIVE.on || !tripPose) return;
  gunner?.holster(); // 第 3 批（b3-int）：上車把槍收起來（開車不能用槍）
  if (car.hop) { hopBoard(car, seat); return; } // 第 57 批：坐朋友的車
  if (car.borrow) { netBorrowBoard(car); return; } // 第 19 批：打對密碼，坐進朋友的車
  const px = seat && seat.i > 0 ? seat.i : 0;
  if (car.drive) { // 剛下來那台：walk.js 已經 drv.resume() 了，引擎再發動
    if (px) { paxStart(cur, px); arrangeCars(); return; } // 別的位子：walk.js 沒有 resume
    dvoice?.setGain(1); // 第 98 批：下車的時候引擎照樣發動著（引擎聲照距離小聲）：上車回到原本的大聲；關著的＝按「發動」
    arrangeCars(); return;
  }
  if (car.key === tripFull && !drv) {
    const pose = offTower(car.key) || tripPose[car.key];
    makeDrv(pose); if (px) paxStart(cur, px); else towerHint(pose);
    return;
  }
  if (GAME.owned.has(car.key)) { PAX.want = px ? { k: car.key, i: px } : null; switchCar(car.key); } else walker.resume();
}
// 換開別台：原本那台停在原地（換成輕量車；停在格子裡的照停），這台載入完整的車（第一次要一下子：「發動中⋯」），從停的地方開
async function switchCar(k) {
  const tok = (boarding = { k });
  const want = PAX.want; PAX.want = null; // 第 57 批：選了別的位子：載好再坐
  const old = tripS;
  const keep = old && !liftOK(cur) && tripPose[cur] ? { p: old.car.position.clone(), r: old.car.rotation.clone() } : null; // 第 4 批：大車（怪獸卡車：有輕量車，可是輕量車只會平平放在 y 0，在越野車場的地形上會陷下去／浮起來）停在原地：擺的樣子（地形上的高度、斜度）先記下來
  engOff(cur); carLamps(old?.car, false); // 第 98 批：停著的那台熄火
  if (drv) { drv.dispose(); drv = null; } // dispose 會把車子放回原點：車庫頁收起來，村子裡換輕量車停在 tripPose
  dvoice?.dispose(); dvoice = null;
  old?.dmg?.clearDebris(); // 舊車掉在村子裡的零件、煙收掉（停著的換成輕量車：照存檔也是凹的）
  if (keep) { old.car.position.copy(keep.p); old.car.rotation.copy(keep.r); old.car.updateMatrixWorld(true); PFULL[cur] = { S: old, box: tripBox || fullBox(old) }; } // 完整的車照剛剛的樣子停著（輪子照停好的高度）
  else stowFull(old);
  if (parkShadow) parkShadow.visible = false;
  tripFull = null; arrangeCars();
  let car = built[k] || null;
  if (!car) {
    gtoast(`${CARS[k].btn[0]} 準備中⋯`, 2600); // 第 98 批：以前寫「發動中」（現在上車引擎是關著的，要自己按「發動」）
    try { car = await loadCar(k); } catch (e) { console.error(e); car = null; }
  }
  if (boarding !== tok || !trip || !DRIVE.on || !tripPose) { if (car && built[k] !== car) disposeCar(car); return; } // 等的時候回車庫頁了
  boarding = null;
  if (!car) { walker.resume(); walker.toast('車子發動不了，再按一次「上車」', 2200); return; }
  if (built[k] !== car) { if (built[k]) dispose(k); built[k] = car; scene.add(car.car); }
  if (PFULL[k]) pfullOff(k); // 第 4 批：停著的完整的車（大車換開別台停的）：就開它
  keepRecent(k);
  cur = k; S = car; tripS = car; save();
  const pose = offTower(k) || tripPose[k]; // 停在格子裡的：從格子開出來
  tripBox = fullBox(car);
  makeDrv(pose); if (want && want.k === k && seatsOf(k)[want.i]) paxStart(k, want.i); else towerHint(pose); // 第 57 批
  renderWallet(); refreshCarBtns();
}
// 第 21 批：在圓塔裡上車：樓上＝說怎麼下去；一樓門關著＝說開鐵捲門
function towerHint(pose) {
  const ug = towerUnder(GAR.floor); // 第 26 批：地下室沒有斜坡
  if (GAR.floor && inTower(pose.x, pose.z)) drv.toast(GAR.liftHere(GAR.floor) ? (ug ? '倒車回到電梯上，按 1F' : '倒車回到電梯上，按 1F（或轉到黃線，開斜坡下去）') : ug ? '開到電梯旁邊，按「叫電梯」' : '開到電梯旁邊，按「叫電梯」（或開斜坡下去）', 2800); // 第 24 批：樓上也可以走斜坡
  else if (GAR.door.t === 0 && inTower(pose.x, pose.z)) drv.toast('按「開鐵捲門」，開出去！', 2600);
}
// ---- 走進房子（interiors.js，第 2 批）：透天厝（每一層）、一樓的店、超商、福德宮、三合院 ----
// 走到門口往裡面推（walk.js 的 onDoor）→ 慢慢黑掉 → 全黑的時候蓋好這棟的裡面（同一棟每次都一樣，蓋一次幾十毫秒）、第一次進門順便編譯 shader → 慢慢亮
// 裡面是自己的場景（自己的燈；每一層的地板都在 y 0，跟村子的地面重疊：在裡面的時候村子不畫）；人、鏡頭照樣用世界座標
// 碰撞：村子的（walk.js 標 'world'，蓋住房子的地板）拿掉、換這一層的 'interior'；門：換成這一層的出口（大門回到外面門口、樓梯口換樓層）
// 警察局（police.js 的 buildPoliceInterior）、槍店（gunshop.js）：第 3 批（b3-int）開門了（蓋一次留著，不是每次重蓋：indoor.keep）；
// 阿財車行的展示間、阿輝改車廠、你的車庫本來就走得進去（不是門）
const CLOSED = {};
// 阿財車行正面玻璃的自動門（village.js：展示間 frame(−450, 0, −26)，門 x 11.25…13.95 開著）：只給開車的，車子開不進展示間
const DEALER_DOOR = [{ t: 'box', x: -437.4, z: -26.125, hx: 1.45, hz: 0.18, rot: 0, h: 3 }];
function atDoor(d) {
  if (!walker || walker.mode !== 'walk' || doorFade || sleep || !DRIVE.on) return;
  if (d && d.aptIn) { if (APTU.on) goDoor(() => aptIn()); return; } // 第 60 批：頂樓、陽台回裡面的門
  if (indoor) { // 裡面的出口（setDoors 給的是 I.exits 的 door）：大門、樓梯口
    if (indoor.t < 0.4 || indoor.jail) return; // 剛換過來（站在樓梯口旁邊）；關在拘留室裡（門給的是空的，保險）
    const e = (indoor.exits || indoor.I.exits).find((x) => x.door === d); if (!e) return;
    goDoor(() => (e.to === 'outside' ? leaveHouse(e) : e.to === 'roof' || e.to === 'balc' ? aptOut(e) : houseFloor(e))); // 第 60 批：公寓的頂樓、陽台
    return;
  }
  if (d.kind === 'police') { // 第 3 批（b3-int）：警察局：通緝中走進去＝自首（一樣關、一樣罰）；平常走進去看看（拘留室的門開著）
    if (police && police.state === 'wanted') { police.surrender(); return; }
    if (police && police.state !== 'free') return;
    goDoor(() => enterStation(false, d)); return;
  }
  if (d.kind === 'gunshop') { goDoor(() => enterGunShop(d)); return; } // 第 3 批（b3-int）：槍店
  if (d.kind === 'petshop') { goDoor(() => enterPetShop(d)); return; } // 第 95 批：大便龍寵物店（pet.src.js）
  if (d.crushed) { walker.toast('房子被壓扁了，等一下才會修好', 1800); return; } // 第 9 批：越野車輾扁的房子（離開一陣子就長回來）
  const info = CLOSED[d.kind] ? null : interiorFor(d);
  if (!info) { walker.toast(CLOSED[d.kind] || `${d.name ? d.name + '：' : ''}門鎖著`, 1800); return; }
  if (LD.b === d && LD.t > 0.3) return; // 第 65 批：門開著：自己走進去（ldStep 走過門口就換）
  if (ldStyle(d) === 'hinge') walker.toast('按「開門」', 1400); // 第 65 批：門要自己開（不再黑掉傳送進去）
}
// 門口：走路停住（HUD 收起來，人還在門口）、慢慢黑掉；全黑的時候 act()（回傳 { wait: 蓋好、編譯好的 Promise, say: 亮的時候說的話 }）
function goDoor(act) {
  walker.pause();
  doorFade = { t: 0, T: calm ? 0.12 : 0.3, phase: 0, act, wait: false, say: null };
  fader('').style.opacity = '0';
}
function fadeStep(dt) {
  const g = doorFade; g.t += dt;
  if (g.phase === 0) {
    fadeEl.style.opacity = Math.min(1, g.t / g.T).toFixed(3);
    if (g.t < g.T) return;
    g.phase = 1; g.t = 0; g.wait = true;
    let r = null;
    try { r = g.act(); } catch (e) { console.error(e); }
    g.say = r?.say || null;
    Promise.race([Promise.resolve(r?.wait), new Promise((ok) => setTimeout(ok, 4000))]).catch((e) => console.error(e)).then(() => { g.wait = false; });
    if (DRIVE.on && walker) walker.resume(); // 黑著的時候就接著走（鏡頭先放好；HUD 在黑幕下面）
    return;
  }
  if (g.phase === 1) {
    if (g.wait || g.t < 0.08) return;
    g.phase = 2; g.t = 0;
    if (g.say && walker) walker.toast(g.say, 2000);
  }
  fadeEl.style.opacity = Math.max(0, 1 - g.t / g.T).toFixed(3);
  if (g.t >= g.T) { doorFade = null; fadeEl.style.display = 'none'; }
}
// 黑掉的那一層（睡覺、門口共用）：text＝中間的字
function fader(text) {
  if (!fadeEl) {
    fadeEl = document.createElement('div'); fadeEl.className = 'sleep-fade';
    fadeEl.style.cssText = 'position:absolute;inset:0;z-index:40;background:#050506;opacity:0;pointer-events:none;display:none;place-items:center;color:#9AA1AC;font:700 30px/1 "Noto Sans TC",sans-serif;letter-spacing:.25em';
  }
  fadeEl.textContent = text;
  stage.append(fadeEl); fadeEl.style.display = 'grid';
  return fadeEl;
}
function enterHouse(b) { // 黑掉再進去（頂樓、陽台走回裡面）；從大門走進去是 ldEnter（第 65 批：不黑掉）
  const I = ldBuild(b);
  if (!I) return { say: `${b.name ? b.name + '：' : ''}門鎖著` };
  const sc = LD.sc;
  walker.removeColliders('ldcols');
  indoor = { b, I, scene: sc, t: 0, dist0: walker.cameraDist, folks: [], kind: I.kind === 'apt' ? 'apt' : 'house', live: true }; // 第 60 批：公寓；第 65 批：live＝裡面蓋在真的位置（先畫村子）
  sc.add(walker.character.group); // 你搬進房子的場景（出去再搬回村子）
  walker.removeColliders('world'); walker.setCarReach(false); // 村子的碰撞（蓋住房子的地板）拿掉；車停在外面（隔著牆）不給「上車」
  houseSet(I.spawn);
  return { wait: renderer.compileAsync ? renderer.compileAsync(sc, dcam) : null, say: I.name };
}
// 這一層：碰撞、出口（門）、鏡頭（房間放得下多遠、天花板多高）、人站到哪裡
function houseSet(spawn) {
  const I = indoor.I;
  walker.removeColliders('interior'); walker.addColliders(I.colliders, 'interior');
  if (indoor.kind === 'police') stationFolks(); // 槍店的店員 gunshop.js 自己有；第 65 批：公寓不要有人（Nick）；第 70 批：房子裡的人是 LD.folks（folks.js），蓋好就在
  walker.setDoors(indoor.jail ? [] : ldExits(indoor.exits || I.exits).map((e) => e.door)); // 關在拘留室：沒有門；第 65 批：live 的大門自己開（不是黑掉的門口）
  walker.setCamera({ maxY: I.camera.ceiling, dist: Math.min(indoor.dist0, I.camera.maxDist) });
  STAIR.y = 0; STAIR.cam = I.camera.ceiling; STAIR.busy = false; // 第 61 批
  if (spawn) walker.teleport(spawn); else { const t = walker.telemetry(); walker.teleport({ x: t.x, z: t.z, heading: t.heading }, { keepCamera: true, keepMotion: true }); } // 第 65 批：從大門走進來（null）：人不動，只換高度（房子裡面的地板）
  indoor.t = 0;
}
const ldExits = (list) => (indoor?.live ? list.filter((e) => e.to !== 'outside') : list);
function houseFloor(e) {
  const f = indoor.I.setFloor(e.to);
  houseSet(e.spawn);
  const rooms = [...new Set(f.rooms.map((r) => r.name).filter((n) => n && !/走道|樓梯/.test(n)))].slice(0, 3);
  return { say: rooms.length ? `${f.label} · ${rooms.join('、')}` : f.label };
}
// 走出大門（e＝那個出口：人站到門外 e.spawn）；e＝null：直接回車庫、換趟（人不用放）
function leaveHouse(e) {
  const H = indoor; if (!H) return null;
  indoor = null;
  walker.removeColliders('interior'); walker.addColliders(VIL.colliders, 'world');
  walker.setDoors('village'); walker.setCarReach(true);
  walker.setCamera({ maxY: null, dist: H.dist0 });
  TR.scene.add(walker.character.group);
  for (const f of H.folks) f.C.dispose();
  if (H.kind === 'gunshop') gsLeave(); // 第 3 批（b3-int）：櫃台關掉、靶場停、槍換回村子
  if (H.live) ldDrop(true); // 第 65 批：裡面跟著 LD 收掉（房子的碰撞盒換回來）
  else if (!H.keep) H.I.dispose(); // 警察局、槍店蓋一次留著
  if (e) walker.teleport(e.spawn);
  walker.toast('', 1); // 裡面說的話（幾樓、哪一間）還掛著的話收掉
  return null;
}
// 裡面的人：警察局的（stationFolks）站著不動；房子裡的人第 70 批起是 folks.js（LD.folks：走來走去、坐下站起來、進出大門）
const FOLK_POSE = { speed: 0 };
// ==== 第 65 批：房子裡面蓋在真的位置（窗戶看得到外面的村子）、門自己開 ====
//   Nick「所有建築的窗戶真的可以看外面 門也要自己開」：interiors.js 的房子（透天厝、店、超商、廟、三合院、公寓）蓋成 live（窗外不畫景、門片會動）
//   LD＝現在蓋好的那一棟（一次一棟）。在外面：房子的碰撞盒先不算（off）、改用裡面的牆（'ldcols'）＋門片（'ldleaf'）；
//   門：hinge＝走到門口按「開門」轉開（走遠了自己關）、auto＝超商的自動門（走近了滑開）、open＝店面、廟（本來就開著：走近了就蓋好）
//   走過門口（進到牆裡面）＝indoor（不黑掉、不傳送）；走出門口＝回到外面。
//   畫面：在裡面＝先畫村子（鏡頭照樓層往上移）、清掉深度再畫裡面（窗戶、門的洞看到的就是村子）；在外面＝裡面先畫到 LD.rt，門洞（LD.quad，在村子裡）貼它（前面的人、車照樣擋住）
// 第 70 批：房子裡的人（folks.js）跟門、你、路上的人（npc.js）的接頭
const LDF_HOOKS = {
  door: () => (LD.style === 'open' ? 1 : LD.t), // 門開了多少
  openDoor: () => { if (!LD.I) return; LD.hold = 0.6; if (LD.style === 'hinge') { LD.want = 1; LD.far = 0; } }, // 請門開著（每格叫）
  player: () => (walker && walker.mode === 'walk' ? walker.telemetry() : null), // 人會讓你
  leave: (look, x, z, heading) => (LD.b?.rest ? !!(RCROWD && RCROWD.spawnAt(x, z, heading, look)) : !!(NPC && NPC.peds.spawnAt(x, z, heading, look))), // 走出大門＝變成路上的人（樣子一樣）；第 92 批：休息站的超商＝變成休息站走來走去的人
};
function npcEnter(p, d, near) { // 路上的人走到門口（npc.js 的 enter；near＝還在路上快到了）：蓋好的那一棟 → 門自己開（'wait'＝還沒開先等）、走進去變成裡面的人（true）
  if (!LD.b || d.b !== LD.b || !LD.folks || LDR.on) return 0;
  const dd = Math.hypot(p.x - d.hx, p.z - d.hz);
  if (dd < 3.5) LDF_HOOKS.openDoor();
  if (near) return 0;
  if (LD.style === 'hinge' && LD.t < 0.6) return dd < 1.1 ? 'wait' : 0; // 門還沒開：門口先等（先看這個：人已經站在門線上也要等門開）
  const [lx, lz] = ldLocal(LD.b, p.x, p.z);
  if (dd < 0.35 || (Math.abs(lx) < LD.b.hx && lz < LD.b.hz + 0.1)) return LD.folks.arrive(p.ch?.look) ? true : 0;
  return 0;
}
const LD = { b: null, I: null, sc: null, proxy: null, t: 0, want: 0, far: 0, leafT: -1, cols: [], rt: null, quads: [], qmat: null, cam: null, style: 'hinge', folks: null, hold: 0 }; // 第 70 批：folks＝裡面的人（folks.js）、hold＝裡面的人要進出：門先開著（秒）
let LD_AT = null; // 「開門」對著的那一棟（外面）
// 第 66 批：在 LD 那一棟的屋頂上（走樓梯上頂樓、走出樓梯間）：村子的場景、腳下＝屋頂的高度（y）、碰撞＝頂樓那一層（女兒牆、樓梯間）'ldroof'
const LDR = { on: false, y: 0, dist0: 3 };
// ==== 第 78 批：捷運站（mrt.js）：走路的人在哪一層（0 街上、1 大廳、2 月台、3 車上）→ 碰撞換那一層的、鏡頭的天花板；坐車跟著車走；叮咚、閘門的嗶 ====
const MRTS = { lvl: 0, si: -1, dist0: null };
const MRT_OFF = { label: '下車', onClick: () => mrtOff() };
function mrtY() { return walker && walker.character ? walker.character.group.position.y : 0; }
function mrtStep(dt) {
  const M = VIL?.mrt; if (!M) return;
  M.update(dcam, dt);
  if (!walker) return;
  const walking = walker.mode === 'walk' && !indoor && !APTU.on && !LDR.on && !doorFade && !sleep && trip;
  const t = walker.telemetry(), r = M.step(dt, t.x, t.z, mrtY(), walking);
  if (r.shift) walker.shift(r.shift[0], r.shift[1], r.shift[2]);
  if (r.eject) walker.teleport({ x: r.eject.x, z: r.eject.z, heading: r.eject.heading ?? t.heading }, { keepCamera: true });
  const lvl = r.lvl;
  if (lvl !== MRTS.lvl || (lvl > 0 && lvl < 3 && r.si !== MRTS.si)) {
    if (MRTS.lvl === 0 && lvl > 0) { walker.removeColliders('world'); walker.setCarReach(false); MRTS.dist0 = walker.cameraDist; }
    walker.removeColliders('mrt1'); walker.removeColliders('mrt2');
    if (lvl === 0) { if (MRTS.lvl > 0) { walker.addColliders(VIL.colliders, 'world'); walker.setMovers(NPC ? NPC.MOV : police?.movers || null); walker.setCarReach(true); walker.setCamera({ maxY: null, dist: MRTS.dist0 || 3.4 }); walker.setAction(null); } }
    else { if (lvl < 3) walker.addColliders(M.cols(r.si, lvl), 'mrt' + lvl); walker.setMovers(M.movers); walker.setCamera({ dist: lvl === 3 ? Math.min(MRTS.dist0 || 3.4, 2.6) : MRTS.dist0 || 3.4 }); }
    MRTS.lvl = lvl; MRTS.si = r.si;
  }
  if (lvl > 0) {
    walker.setCamera({ maxY: r.cap }); // 天花板、出入口的罩子（mrt.js 算）
    walker.setAction(r.action === 'off' ? MRT_OFF : null);
  }
  if (r.toast) walker.toast(r.toast, 2600);
  if (r.chime) mrtSnd('chime'); if (r.beep) mrtSnd('beep');
}
function mrtOff() { // 「下車」：走到月台上
  const M = VIL?.mrt; if (!M || !walker) return; const t = walker.telemetry(), p = M.getOff(t.x, t.z); if (!p) { walker.toast('車門還沒開', 1500); return; }
  walker.teleport({ x: p.x, z: p.z, heading: p.heading }, { keepCamera: true }); walker.toast(`${p.nm}　下車了`, 2200);
}
function mrtDown() { // 直接回車庫、被抓：捷運的狀態清掉、碰撞換回街上的
  const M = VIL?.mrt; if (M) M.leave();
  if (MRTS.lvl && walker) { walker.removeColliders('mrt1'); walker.removeColliders('mrt2'); walker.addColliders(VIL.colliders, 'world'); walker.setMovers(NPC ? NPC.MOV : police?.movers || null); walker.setCarReach(true); walker.setCamera({ maxY: null, dist: MRTS.dist0 || 3.4 }); walker.setAction(null); }
  MRTS.lvl = 0; MRTS.si = -1;
}
function mrtSnd(kind) { // 叮咚（列車到站）、嗶（閘門）：跟引擎聲同一條總輸出（音量、靜音）
  try {
    const ctx = engineAudio.context, out = engineAudio.input; if (!ctx || !out || engineAudio.muted) return;
    const t0 = ctx.currentTime + 0.02, notes = kind === 'beep' ? [[1320, 0, 0.1, 0.12]] : [[988, 0, 0.4, 0.16], [784, 0.32, 0.55, 0.16]];
    for (const [f, d, dur, lv] of notes) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t0 + d); g.gain.exponentialRampToValueAtTime(lv, t0 + d + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + dur); o.connect(g); g.connect(out); o.start(t0 + d); o.stop(t0 + d + dur + 0.05); setTimeout(() => { try { g.disconnect(); } catch {} }, (d + dur) * 1000 + 300); }
  } catch { /* 沒有聲音就算了 */ }
}
const LD_OPEN = { label: '開門', icon: 'door', onClick: () => ldOpenNow() };
const LD_V2 = new THREE.Vector2(), LD_CC = new THREE.Color(), LD_FR = new THREE.Frustum(), LD_M4 = new THREE.Matrix4();
function ldLocal(b, x, z) { const dx = x - b.x, dz = z - b.z, c = Math.cos(b.rot || 0), s = Math.sin(b.rot || 0); return [dx * c - dz * s, dx * s + dz * c]; }
function ldStyle(b) { const k = interiorFor(b)?.kind; return k === 'store' ? 'auto' : k === 'temple' || (k === 'house' && b.front === 'shop') ? 'open' : 'hinge'; }
function ldInfo(b) { if (b._ld === undefined) b._ld = interiorFor(b) || null; return b._ld; }
function ldHouseCols(b) { // 村子的碰撞盒裡面蓋住這一棟的（透天厝、公寓＝一個盒子；超商、廟⋯也是）
  const out = [];
  for (const c of VIL.colliders) { if (c.t !== 'box' || c.off) continue; const [lx, lz] = ldLocal(b, c.x, c.z); if (Math.abs(lx) < b.hx + 0.05 && Math.abs(lz) < b.hz + 0.05 && Math.max(c.hx, c.hz) > 1.2) out.push(c); }
  return out;
}
function ldBuild(b) {
  if (LD.b === b && LD.I) return LD.I;
  ldDrop();
  if (LD.b) return null; // 還在別棟裡面（不會發生：保險）
  let I = null;
  try { I = buildInterior(b, { renderer, quality: roomQ, live: true }); } catch (e) { console.error(e); I = null; }
  if (!I) return null;
  const sc = new THREE.Scene(); sc.name = 'indoor'; sc.background = null; sc.add(I.group);
  const proxy = new THREE.Group(); proxy.name = 'ld-me'; sc.add(proxy); // 外面看門洞的時候：你借放在這裡（高度照房子的地板）
  const style = I.doorStyle, open = style === 'open';
  Object.assign(LD, { b, I, sc, proxy, style, t: open ? 1 : 0, want: open ? 1 : 0, far: 0, leafT: -1, cols: ldHouseCols(b) });
  I.setDoorT(LD.t);
  for (const c of LD.cols) c.off = true;
  if (!indoor) walker.addColliders(I.colliders, 'ldcols');
  ldLeafCols(true);
  ldQuads();
  // 第 70 批：裡面的人（公寓沒有人）：一蓋好就在（門開著從外面看得到）；附近走路的人比較常回這一家
  LD.folks = I.kind !== 'apt' ? createFolks({ I, b, scene: sc, makeCharacter: buildCharacter, randomLook, hooks: LDF_HOOKS }) : null; LD.hold = 0;
  NPC?.peds.setHome(LD.folks ? b : null);
  return I;
}
function ldDrop(force = false) { // 收掉（在裡面不收，除非 force：leaveHouse、回車庫）
  if (!LD.b) return;
  if (!force && indoor?.live) return;
  if (LDR.on) ldRoofDrop(); // 第 66 批
  for (const c of LD.cols) c.off = false;
  walker?.removeColliders('ldcols'); walker?.removeColliders('ldleaf');
  for (const q of LD.quads) { q.removeFromParent(); q.geometry.dispose(); }
  if (walker?.character && walker.character.group.parent === LD.proxy) TR.scene.add(walker.character.group);
  if (LD.b.kind === 'apt') aptHide(-1, false, false);
  LD.folks?.dispose(); NPC?.peds.setHome(null); // 第 70 批
  LD.I.dispose();
  Object.assign(LD, { b: null, I: null, sc: null, proxy: null, t: 0, want: 0, cols: [], quads: [], folks: null, hold: 0 });
  LD_AT = null;
  if (walker && !indoor && !APTU.on) walker.setDoors('village'); // 牆擋回來了：門重新找（門開著的時候 walk.js 當它是開著的洞，不算門）
}
function ldLeafCols(force) { // 門片的碰撞（轉到哪裡擋到哪裡）
  if (!walker || !LD.I) return;
  if (LDR.on) { walker.removeColliders('ldleaf'); LD.leafT = -1; return; } // 第 66 批：在屋頂上（門片在樓下，xz 在屋頂裡面會擋人）
  if (!force && Math.abs(LD.t - LD.leafT) < 0.08 && LD.t !== 0 && LD.t !== 1) return;
  if (!force && LD.t === LD.leafT) return;
  LD.leafT = LD.t;
  walker.removeColliders('ldleaf');
  const ease = LD.t * LD.t * (3 - 2 * LD.t);
  walker.addColliders(LD.I.doorCols(ease), 'ldleaf');
}
function ldOpenNow() {
  const b = indoor?.live ? indoor.b : LD_AT; if (!b) return;
  if (!ldBuild(b)) return;
  LD.want = 1; LD.far = 0;
  walker.setAction(null);
}
function ldDoorDist(x, z) { // 離最近的門洞多遠（世界）
  let best = Infinity;
  for (const p of LD.I?.portals || []) { const cx = (p.a[0] + p.b[0]) / 2, cz = (p.a[1] + p.b[1]) / 2, d = Math.hypot(x - cx, z - cz); if (d < best) best = d; }
  return best;
}
// 「開門」：外面站在門口前面（interiorFor 的 enter 前後 2 公尺）；裡面站在大門旁邊；門已經開了就不給
function ldAct(t) {
  if (doorFade || sleep || jailed() || LDR.on) return null;
  if (indoor?.live) {
    if (indoor.I.floor !== 0 || LD.style !== 'hinge' || LD.want > 0) return null;
    return ldDoorDist(t.x, t.z) < 1.9 ? LD_OPEN : null;
  }
  return LD_AT && !(LD.b === LD_AT && LD.want > 0) && ldStyle(LD_AT) === 'hinge' ? LD_OPEN : null;
}
// 每一格：找門口（外面）、門開關、走過門口換裡面／外面、走遠了收掉
function ldScan(t) {
  LD_AT = null;
  let near = null, nd = Infinity;
  for (const b of VIL.buildings) {
    if (Math.abs(b.x - t.x) > 30 || Math.abs(b.z - t.z) > 30) continue;
    const e = ldInfo(b)?.enter; if (!e || b.crushed) continue;
    const dx = t.x - e.x, dz = t.z - e.z, c = Math.cos(e.rot), s = Math.sin(e.rot), lx = dx * c - dz * s, lz = dx * s + dz * c; // 門口前面的長方形（本地：z 往外）
    if (Math.abs(lx) < e.hx + 0.6 && lz > -0.6 && lz < 2.4) { const d = Math.abs(lz) + Math.abs(lx) * 0.3; if (d < nd) { nd = d; near = b; } }
  }
  LD_AT = near;
  if (near && near !== LD.b && ldStyle(near) !== 'hinge') ldBuild(near); // 超商、店面、廟：走到門口就蓋好（自動門、開著的店面）
}
function ldStep(dt) {
  if (!walker) return;
  const walking = walker.mode === 'walk';
  if (walking && !indoor && !APTU.on && !LDR.on && !MRTS.lvl && !doorFade) ldScan(walker.telemetry()); else if (!indoor) LD_AT = null; // 第 78 批：在捷運站裡不掃房子
  if (!LD.b) return;
  if (LDR.on) { // 第 66 批：在屋頂上：走進樓梯間的門口＝回到裡面（頂樓那一層）；被搬走了（去這裡、被抓）＝收掉
    if (indoor) ldRoofDrop();
    else {
      const t = walker.telemetry(), [lx, lz] = ldLocal(LD.b, t.x, t.z), S = LD.I.floors[LD.I.roofFl]?.stair;
      if (!S || Math.abs(lx) > LD.b.hx + 1.5 || Math.abs(lz) > LD.b.hz + 1.5) { ldDrop(); return; }
      if (walking && !doorFade && !sleep && lx > S.xs0 - 0.05 && lx < S.xs1 + 0.05 && lz > S.zSB - 0.02) ldRoofIn();
      return;
    }
  }
  if (!walking && !indoor && walker.mode === 'off') { ldDrop(); return; } // 開車了：房子的碰撞盒換回來（車子不會從門開進去）
  const I = LD.I, t = walker.telemetry(), dd = ldDoorDist(t.x, t.z);
  if (LD.hold > 0) LD.hold -= dt; // 第 70 批：裡面的人、路上的人要進出：門先開著
  if (LD.style === 'auto') LD.want = (walking && dd < 2.8) || LD.hold > 0 ? 1 : 0;
  else if (LD.style === 'hinge' && LD.want > 0) { if (LD.hold > 0) LD.far = 0; else if (!walking || dd > 3.2) { LD.far += dt; if (LD.far > 0.8) LD.want = 0; } else LD.far = 0; }
  if (LD.t !== LD.want) {
    const sp = dt / (LD.style === 'auto' ? 0.45 : 0.6);
    LD.t = LD.want > LD.t ? Math.min(LD.want, LD.t + sp) : Math.max(LD.want, LD.t - sp);
    I.setDoorT(LD.t * LD.t * (3 - 2 * LD.t));
    ldLeafCols(false);
  }
  if (LD.folks) { if (LD.folks.floor !== I.floor) LD.folks.setFloor(I.floor); LD.folks.update(dt); } // 第 70 批：裡面的人走來走去、進出
  if (walking && !doorFade && !sleep) {
    const b = LD.b, [lx, lz] = ldLocal(b, t.x, t.z);
    if (!indoor && LD.t > 0.5 && Math.abs(lx) < b.hx - 0.05 && lz < b.hz - 0.12 && lz > -b.hz) ldEnter();
    else if (indoor?.live && indoor.I === I && I.floor === 0 && lz > b.hz + 0.12) ldLeave();
    else if (indoor?.live && indoor.I === I && I.roofFl > 0 && I.floor === I.roofFl && I.stair && lz < I.stair.zSB - 0.25) ldRoofOut(); // 第 66 批：走出頂樓的樓梯間
  }
  if (LDR.on) return; // 剛走上屋頂（下面兩條是走開了才收）
  if (!indoor && !LD.want && LD.t === 0 && LD.style === 'hinge' && dd > 6) ldDrop(); // 門關好了、走開了
  else if (!indoor && dd > 22) ldDrop(); // 店面、超商：走遠了
  if (LD.b?.kind === 'apt') aptHide(LD.b.slot, LD.t > 0 || !!indoor, !!indoor?.live); // 公寓：大門、窗戶的玻璃
}
function ldEnter() { // 走過大門進來（不黑掉）
  const I = LD.I, b = LD.b;
  walker.removeColliders('ldcols');
  indoor = { b, I, scene: LD.sc, t: 0, dist0: walker.cameraDist, folks: [], kind: I.kind === 'apt' ? 'apt' : 'house', live: true };
  LD.sc.add(walker.character.group);
  walker.removeColliders('world'); walker.setCarReach(false);
  houseSet(null);
  walker.toast(I.name, 1600);
}
function ldLeave() { // 走出大門（不黑掉）
  const H = indoor; martLeave(H); indoor = null; // 第 81 批：拿著沒付錢的走出超商
  walker.removeColliders('interior'); walker.addColliders(VIL.colliders, 'world'); walker.addColliders(LD.I.colliders, 'ldcols');
  walker.setDoors('village'); walker.setCarReach(true);
  walker.setCamera({ maxY: null, dist: H.dist0 });
  TR.scene.add(walker.character.group);
  for (const f of H.folks) f.C.dispose();
  const t = walker.telemetry(); walker.teleport({ x: t.x, z: t.z, heading: t.heading }, { keepCamera: true, keepMotion: true }); // 高度換回村子的
  walker.toast('', 1);
}
// 第 66 批：走出頂樓的樓梯間（不黑掉）：村子的場景、腳下＝屋頂（walkWorld）、碰撞＝村子＋頂樓那一層（女兒牆、樓梯間的牆）；門口外面看進去＝門洞（ldPortal 畫頂樓那一層）
function ldRoofOut() {
  const H = indoor, I = LD.I; indoor = null;
  Object.assign(LDR, { on: true, y: (LD.b.y || 0) + I.floor * 3.3, dist0: H.dist0 });
  walker.removeColliders('interior'); walker.removeColliders('ldleaf'); LD.leafT = -1;
  walker.addColliders(VIL.colliders, 'world');
  walker.addColliders(I.colliders.map((c) => (c.y0 == null ? { ...c, h: (c.h ?? 9) + LDR.y } : { ...c, h: (c.h ?? 9) + LDR.y, y0: c.y0 + LDR.y })), 'ldroof'); // 高度換成世界的（鏡頭的線是世界的高度）
  walker.setDoors([]); walker.setCarReach(false); walker.setAction(null);
  walker.setCamera({ maxY: null, dist: H.dist0 });
  TR.scene.add(walker.character.group);
  for (const f of H.folks) f.C.dispose();
  const t = walker.telemetry(); walker.teleport({ x: t.x, z: t.z, heading: t.heading }, { keepCamera: true, keepMotion: true }); // 高度換成屋頂的
}
function ldRoofIn() { // 從屋頂走回樓梯間
  LDR.on = false;
  walker.removeColliders('ldroof'); walker.removeColliders('world');
  indoor = { b: LD.b, I: LD.I, scene: LD.sc, t: 0, dist0: LDR.dist0, folks: [], kind: 'house', live: true };
  LD.sc.add(walker.character.group); walker.setCarReach(false);
  houseSet(null);
  ldLeafCols(true);
}
function ldRoofDrop() { // 屋頂那一套收掉（ldDrop、被別的地方接走）
  if (!LDR.on) return;
  LDR.on = false;
  walker?.removeColliders('ldroof');
  if (walker && !indoor) { walker.setDoors('village'); walker.setCarReach(true); walker.setCamera({ maxY: null }); }
}
const ldOnRoof = (x, z) => { const b = LD.b; if (!b) return false; const [lx, lz] = ldLocal(b, x, z); return Math.abs(lx) < b.hx + 0.6 && Math.abs(lz) < b.hz + 0.6; };
// 門洞（外面看進去）：村子裡一片四邊形，貼 LD.rt（裡面從同一個鏡頭畫的）；第 66 批：頂樓樓梯間的門口也是（userData.fl＝哪一層）
function ldQuads() {
  if (!LD.qmat) {
    LD.qmat = new THREE.ShaderMaterial({
      uniforms: { map: { value: null } },
      vertexShader: 'varying vec4 vP;\nvoid main() { vP = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = vP; }',
      fragmentShader: 'uniform sampler2D map;\nvarying vec4 vP;\nvoid main() {\n  vec4 c = texture2D(map, vP.xy / vP.w * 0.5 + 0.5);\n  gl_FragColor = c;\n  #include <tonemapping_fragment>\n  #include <colorspace_fragment>\n}',
      transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: true,
    });
    LD.cam = new THREE.PerspectiveCamera();
  }
  const fls = [0]; if (LD.I.roofFl > 0) fls.push(LD.I.roofFl);
  for (const fl of fls) for (const p of LD.I.floors[fl].portals) {
    const y0 = (LD.b.y || 0) + fl * 3.3, g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([p.a[0], y0, p.a[1], p.b[0], y0, p.b[1], p.b[0], y0 + p.y1, p.b[1], p.a[0], y0 + p.y1, p.a[1]], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    const m = new THREE.Mesh(g, LD.qmat); m.name = 'ld-portal'; m.frustumCulled = false; m.renderOrder = 5; m.visible = false; m.userData.fl = fl;
    TR.scene.add(m); LD.quads.push(m);
  }
}
function ldRaw(sc, cam) { if (LOOK?.raw) LOOK.raw(sc, cam); else renderer.render(sc, cam); }
function ldIndoorDraw() { // 在裡面：村子（鏡頭搬到真的高度）→ 清深度 → 裡面（窗戶、門的洞看到的就是村子）
  const I = LD.I, yoff = (LD.b?.y || 0) + I.floor * 3.3;
  for (const q of LD.quads) q.visible = false;
  dcam.position.y += yoff; dcam.updateMatrixWorld();
  const f0 = renderer.info.render.frame;
  worldDraw();
  dcam.position.y -= yoff; dcam.updateMatrixWorld();
  if (renderer.info.render.frame === f0) return; // 村子這一格沒畫（測試停住畫面）：裡面也不疊上去
  const ac = renderer.autoClear; renderer.autoClear = false; renderer.setRenderTarget(null); renderer.clearDepth();
  ldRaw(LD.sc, dcam);
  renderer.autoClear = ac;
}
function ldPortal() { // 在外面：門開著、門洞在畫面裡 → 裡面先畫到 rt（同一個鏡頭；你也借進去，站在門口裡外都對）
  const fl = LDR.on ? LD.I.floor : 0, base = (LD.b?.y || 0) + fl * 3.3; // 第 66 批：在屋頂上＝頂樓樓梯間的門口（沒有門片：一直開著）
  let vis = (fl > 0 || LD.t > 0.001) && LD.quads.length > 0;
  if (vis) { // 門洞在畫面裡才畫裡面
    LD_FR.setFromProjectionMatrix(LD_M4.multiplyMatrices(dcam.projectionMatrix, dcam.matrixWorldInverse)); vis = false;
    for (const q of LD.quads) { if (q.userData.fl !== fl) continue; if (!q.geometry.boundingSphere) q.geometry.computeBoundingSphere(); if (LD_FR.intersectsSphere(q.geometry.boundingSphere)) { vis = true; break; } }
  }
  if (vis) {
    renderer.getDrawingBufferSize(LD_V2);
    const w = Math.max(64, Math.round(LD_V2.x * 0.7)), h = Math.max(64, Math.round(LD_V2.y * 0.7));
    if (!LD.rt) { LD.rt = new THREE.WebGLRenderTarget(w, h, { type: LOOK?.half ? THREE.HalfFloatType : THREE.UnsignedByteType, depthBuffer: true }); LD.qmat.uniforms.map.value = LD.rt.texture; }
    else if (LD.rt.width !== w || LD.rt.height !== h) LD.rt.setSize(w, h);
    const C = LD.cam; C.copy(dcam); C.position.y -= base; C.updateMatrixWorld();
    const me = walker?.character?.group, home = me?.parent;
    if (me && home === TR.scene) { LD.proxy.position.y = -base; LD.proxy.add(me); }
    const cc = renderer.getClearColor(LD_CC), ca = renderer.getClearAlpha();
    renderer.setRenderTarget(LD.rt); renderer.setClearColor(0x000000, 0); renderer.clear(); ldRaw(LD.sc, C); renderer.setRenderTarget(null); renderer.setClearColor(cc, ca);
    if (me && home === TR.scene) TR.scene.add(me);
  }
  for (const q of LD.quads) q.visible = vis && q.userData.fl === fl;
}
// 載入畫面：字型、共用的貼圖／PMREM／材質；再蓋一棟透天厝和你一起編譯（所有房子共用同一組材質、同一組燈：之後每一棟都不用再編譯）
let HOUSE_WARM = null;
async function warmHouses() {
  const T0 = performance.now();
  await interiorFonts();
  buildInterior(null, { renderer, quality: roomQ });
  const T1 = performance.now();
  const b = VIL.buildings.find((x) => interiorFor(x)?.kind === 'house'), I = b ? buildInterior(b, { renderer, quality: roomQ }) : null;
  if (I) {
    const sc = new THREE.Scene(); sc.add(I.group);
    const me = meChar && !meChar.group.parent ? meChar.group : null; if (me) sc.add(me);
    try { if (renderer.compileAsync) await renderer.compileAsync(sc, dcam); else renderer.compile(sc, dcam); } finally { me?.removeFromParent(); I.dispose(); }
  }
  HOUSE_WARM = { shared: +(T1 - T0).toFixed(0), compile: +(performance.now() - T1).toFixed(0) };
}

// ==== 第 21 批：圓塔的電梯（tower.js；Nick 2026-10-17「可以自行決定要停在哪一層可以自己搭電梯上去」，草稿 https://claude.ai/artifact/GZcpBA7kY8HVfa7zYk3Si4）====
//   開（走）到電梯圓台上停住 → 面板（直拿在左上、橫拿在上面中間）按幾樓（2F–4F、B1、B2 寫還有幾格空的）→ 電梯載著你（和車、圓台上停著的車）上去（下去）
//   開車上樓：電梯自己轉到最近的空格子（車頭朝它）；◀ ▶ 一次轉 45 度；回 1 樓：自己轉到車頭對著鐵捲門
//   坐電梯的時候：開車的、走路的停住（drive.js／walk.js 的 pause），車子、人、鏡頭用 attach 掛到圓台上跟著動；第三人稱的鏡頭放在電梯井裡（在你後面上面，不會穿過樓板）
//   電梯不在你這層：電梯井旁邊按「叫電梯」（圓台上停著的車一起下來）
const EL_R = 1.4; // 車子中心離圓台中心多近才算開上電梯（按了樓層：差一點點自己開到正中間）
const EL_CALL = { label: '叫電梯', icon: 'lift', onClick: () => elCall() };
const elFree = (f) => { const TW = twrNow(); let n = 0; for (const b of TOWER_BAYS) if (b.f === f && !b.road && !TW?.[b.id]) n++; return n; }; // 第 f 層還有幾格空的（第 24 批：每層 7 格，口那一格是路）
const elGuest = (f) => { let n = 0; for (const b of TOWER_BAYS) if (b.f === f && GV.want?.[b.id]) n++; return n; }; // 第 23 批：朋友家第 f 層停了幾台
// 現在可以按樓層嗎：0 不行；1 開車停在圓台上；2 開車停在圓台上、可是這台不能坐電梯（大車、借來的）；3 走路站在圓台上
function elWho() {
  if (!trip || !DRIVE.on || !GAR || !TWR || EL.ride || indoor || sleep || doorFade || boarding || jailed() || !GAR.liftHere(GAR.floor)) return 0;
  if (drv && walker?.mode === 'off') {
    const t = drv.telemetry(); if (t.paused || t.auto || Math.abs(t.v) > 1) return 0;
    const q = garLocal(t.x, t.z); if (Math.hypot(q.x, q.z) > EL_R) return 0;
    return liftOK(cur) && !BORROW_K ? 1 : 2; // 第 23 批：朋友家：你的車只能停一樓 → 第 32 批：朋友家也可以開車坐電梯、停他空的格子
  }
  if (walker?.mode === 'walk') { const t = walker.telemetry(), q = garLocal(t.x, t.z); return Math.hypot(q.x, q.z) < TOWER.RP - 0.35 ? 3 : 0; }
  return 0;
}
// 面板（garage.css .elpanel）：3 × 2 的樓層（2F 3F 4F／B2 B1 1F；第 26 批：地下室的按鈕是藍的），樓上（地下室）開車的時候多一排 ◀ ▶
function elPanel() {
  if (EL.panel) return EL.panel;
  const el = document.createElement('div'); el.className = 'elpanel'; el.hidden = true;
  el.innerHTML = '<div class="elg"></div><div class="elr"><button type="button" data-r="1" aria-label="往左轉">◀</button><button type="button" data-r="-1" aria-label="往右轉">▶</button></div>';
  const g = el.querySelector('.elg'), btn = [];
  for (const f of [1, 2, 3, 5, 4, 0]) { const b = document.createElement('button'); b.type = 'button'; b.dataset.f = f; b.innerHTML = `${towerFlName(f)}${f ? '<small></small>' : ''}`; if (towerUnder(f)) b.className = 'ug'; g.appendChild(b); btn[f] = b; }
  el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.f != null) elGo(+b.dataset.f, null); else elGo(GAR.floor, (+b.dataset.r * Math.PI) / 4); });
  for (const ev of ['pointerdown', 'touchstart']) el.addEventListener(ev, (e) => e.stopPropagation(), { passive: true }); // 按面板不要變成拖鏡頭
  stage.appendChild(el);
  return (EL.panel = { el, btn, row: el.querySelector('.elr'), sig: NaN });
}
// 每一格：面板開關、每一樓還有幾格（有變才改字）
function elPanelStep() {
  const w = elWho(); if (!w && !EL.panel) return;
  const P = elPanel(); if (P.el.hidden === !!w) { P.el.hidden = !w; stage.classList.toggle('el-on', !!w); } // 面板出來：提示字往下一點（不要蓋在面板上）
  if (!w) return;
  const TW = twrNow(); let sig = GAR.floor * 4 + w + (GV.on ? 7 : 0); for (let i = 0; i < TW.length; i++) sig = (sig * 3 + (TW[i] ? 1 : 0)) % 1000000007;
  if (sig === P.sig) return; P.sig = sig;
  for (let f = 0; f < TOWER.NF; f++) { P.btn[f].classList.toggle('on', f === GAR.floor); if (f) P.btn[f].querySelector('small').textContent = GV.on ? `${elGuest(f)} 台` : `空 ${elFree(f)}`; } // 第 23 批：朋友家寫他每一層有幾台
  P.row.hidden = !(GAR.floor > 0 && w === 1);
}
// 按了樓層（F）或 ◀ ▶（turn＝轉多少；F＝這一層）
function elGo(F, turn) {
  const w = elWho(); if (!w) return;
  if (w === 2) { drv.toast(BORROW_K ? '借來的車不能停在你家' : '這台太大了，不能坐電梯', 2600); return; }
  if (F === GAR.floor && turn == null) { (w === 3 ? walker : drv).toast(`這裡就是 ${towerFlTxt(F)}`, 1600); return; }
  const big = padCars(GAR.floor, w === 1 ? cur : null).find((k) => !liftOK(k)); // 越野車停在圓台上：電梯載不動（不然會被載上樓）
  if (big) { (w === 3 ? walker : drv).toast(`${CARS[big].btn[0]}太大了，電梯載不動：先開走`, 2400); return; }
  if (w === 1) { // 開車：差一點點先開到正中間（方向不變）
    const t = drv.telemetry(), c = garWorld({ x: 0, z: 0 }), d = drv;
    if (Math.hypot(t.x - c.x, t.z - c.z) > 0.02) { drv.parkAt({ x: c.x, z: c.z, heading: t.heading }, () => { if (drv === d && DRIVE.on && trip && !EL.ride) elRide(F, turn, true); }); return; }
  }
  elRide(F, turn, true);
}
// 電梯去第 F 層：me＝你坐上去（開車或走路）；圓台上停著的車一起；turn＝轉多少（null：開車上樓轉到最近的空格子、回 1 樓轉到車頭朝鐵捲門）
function elRide(F, turn, me) {
  if (EL.ride || GAR.lift.busy) return;
  const LH = garLot().heading, P = GAR.platform, rot0 = GAR.lift.rot;
  const driving = me && !!drv && walker.mode === 'off';
  let dr = turn ?? 0;
  if (driving && turn == null) {
    const hl = wrapPi(drv.telemetry().heading - LH); // 車頭（塔的本地）
    if (F > 0) { const TW = twrNow(); let best = null; for (const b of TOWER_BAYS) if (b.f === F && !b.road && !TW[b.id]) { const d = wrapPi(b.heading - hl); if (best === null || Math.abs(d) < Math.abs(best)) best = d; } dr = best ?? 0; }
    else dr = wrapPi(-hl);
  }
  if (me && !driving && drv && !BORROW_K) { dropDrv(); parkFull(); arrangeCars(); } // 下了車走去坐電梯：剛下來那台照停好的樣子停著（到別層 walk.js 不會再當它在旁邊；在圓台上就一起坐）
  const from = me ? GAR.floor : GAR.lift.floor, pads = padCars(from, drv && walker.mode === 'off' ? cur : null); // 第 24 批：正在開的那台不算（從斜坡上樓叫電梯：它的 tripPose 還是一樓圓台上）
  const R = { F, n: tripNo, me, drive: driving, turn: turn != null, riders: [], cam: false };
  if (!GAR.liftTo(F, rot0 + dr, () => elArrive(R))) return;
  EL.ride = R;
  const add = (o, k, hw) => { if (!o) return; R.riders.push({ o, k, hl: wrapPi(hw - LH - rot0) }); P.attach(o); if (k) EL.keys.add(k); };
  if (driving) { drv.pause(); add(tripS.car, cur, drv.telemetry().heading); }
  else if (me) { const t = walker.telemetry(); walker.pause(); add(walker.character.group, null, t.heading); }
  for (const k of pads) { const p = tripPose[k]; add(k === tripFull ? tripS.car : PFULL[k] ? PFULL[k].S.car : LODS[k]?.lod?.car, k, p.heading); }
  if (pads.includes(tripFull) && parkShadow) parkShadow.visible = false;
  if (me) { // 鏡頭：第一人稱跟著掛上去；第三人稱放在電梯井裡（你後面 2.9 公尺、高一點，看著圓台中間）
    R.cam = true;
    if ((driving ? drv.cameraMode : walker.cameraMode) === 'eye') P.attach(dcam);
    else {
      const h = R.riders[0]?.hl || 0, v = new THREE.Vector3();
      P.add(dcam); dcam.position.set(-Math.cos(h) * 2.9, driving ? 2.6 : 2.3, Math.sin(h) * 2.9); dcam.quaternion.identity();
      P.updateMatrixWorld(true); dcam.lookAt(P.localToWorld(v.set(0, 0.8, 0)));
    }
    (driving ? drv : walker).toast(R.turn ? '電梯轉一下⋯' : `電梯去 ${towerFlTxt(F)}⋯`, 1400); // 全螢幕的提示（跟到了那一句同一個地方）
  }
}
// 電梯停好了：掛在圓台上的放回村子的場景（世界的位置、方向照圓台轉的算），開車的、走路的接著動
function elArrive(R) {
  if (EL.ride !== R) return;
  EL.ride = null;
  const LH = garLot().heading, rot = GAR.lift.rot, F = R.F, v = new THREE.Vector3();
  if (R.me) GAR.setFloor(F);
  let me = null;
  for (const r of R.riders) {
    r.o.getWorldPosition(v); TR.scene.attach(r.o);
    const pose = { x: v.x, z: v.z, heading: LH + rot + r.hl };
    if (!r.k) me = pose; // 走路的你
    else if (R.drive && r.k === cur) { me = pose; tripPose[cur] = { ...pose, f: F }; }
    else tripPose[r.k] = { ...pose, f: F };
  }
  EL.keys.clear();
  if (R.cam && dcam.parent === GAR.platform) dcam.removeFromParent();
  if (me && R.drive && drv) { drv.teleport(me); drv.resume(); }
  else if (me && walker) { walker.teleport(me, { keepCamera: false }); walker.resume(); }
  if (tripFull && tripPose[tripFull] && !(R.drive && tripFull === cur) && R.riders.some((r) => r.k === tripFull)) parkFull(); // 圓台上停著的完整的車：照新的位置放好、影子
  liftChanged(); keepPark();
  if (!R.me || R.turn) return;
  if (!R.drive) walker.toast(F && GV.on ? `${towerFlTxt(F)}：${GV.n}的車 ${elGuest(F)} 台（只能看）` : towerFlTxt(F), GV.on && F ? 2400 : 1600);
  else if (F) drv.toast(elFree(F) ? `${towerFlTxt(F)}：往前開進空的格子，停好再下車` : towerUnder(F) ? `${towerFlTxt(F)} 停滿了` : `${towerFlTxt(F)}停滿了（轉到黃線，可以開斜坡下去）`, 2600); // 第 26 批：地下室沒有斜坡
  else drv.toast(GAR.door.t === 0 ? '1 樓：按「開鐵捲門」開出去' : '1 樓', 2200);
}
// 叫電梯：電梯不在你這層（沒在動）、你在電梯井旁邊（離中間 RI＋2.6 公尺以內）
function elCallAct(x, z) {
  if (!GAR || !TWR || EL.ride?.me) return null; // 叫來的電梯在動：「電梯動作中⋯」
  const q = garLocal(x, z); if (!GAR.isInside(q.x, q.z) || Math.hypot(q.x, q.z) > TOWER.RI + 2.6) return null;
  if (GAR.lift.busy) return LIFT_BUSY;
  return GAR.liftHere(GAR.floor) ? null : EL_CALL;
}
function elCall(pre = '') { // pre：第 24 批，從斜坡開進樓上（「3 樓：電梯上來了⋯」）
  if (!GAR || GAR.lift.busy || EL.ride || GAR.liftHere(GAR.floor)) return;
  const big = padCars(GAR.lift.floor, drv && walker.mode === 'off' ? cur : null).find((k) => !liftOK(k));
  if (big) { (drv && walker.mode === 'off' ? drv : walker).toast(`${CARS[big].btn[0]}太大了，電梯載不動`, 2400); return; }
  const dn = GAR.fy(GAR.lift.floor) > GAR.fy(GAR.floor); elRide(GAR.floor, 0, false); // 第 26 批：照高度（地下室的號碼比較大）
  (drv && walker.mode === 'off' ? drv : walker).toast(pre + (dn ? '電梯下來了⋯' : '電梯上來了⋯'), pre ? 2200 : 1600);
}
// 不坐了（回車庫頁、重新出門、被抓）：掛在圓台上的放回場景、鏡頭拿下來、面板收起來（電梯自己動完）
function elEnd() {
  const R = EL.ride; EL.ride = null; EL.keys.clear();
  if (R) for (const r of R.riders) if (r.o.parent === GAR.platform) TR.scene.attach(r.o);
  if (dcam?.parent === GAR?.platform) dcam.removeFromParent();
  if (EL.panel) { EL.panel.el.hidden = true; stage.classList.remove('el-on'); }
}
function stopLiftSnd() { for (const k of Object.keys(liftSnd)) { liftSnd[k]?.stop(); delete liftSnd[k]; } }
// tower.js 的 onLift：開始動（馬達聲）、停好（聲音停）；兩個時候碰撞（電梯井）、走得到的車都換
function onLift(what) {
  stopLiftSnd();
  if (what === 'start') { liftSnd.tower = engineAudio.lift(); shaftCut(); }
  liftChanged();
}
function liftChanged() {
  if (!trip || !tripPose || !GAR) return;
  if (home) home.open = null; // 開車的 'garage' 碰撞下一格重給（這一層、電梯在不在這層）
  if (walker) { walker.setGarage(GAR); walker.removeColliders('garcam'); walker.addColliders(garCamCols(), 'garcam'); obDoor.walk = null; } // 只擋鏡頭的（天花板、小房子的屋頂）只給走路的
  arrangeCars(); // 停著的車的碰撞（同一層的才擋）、走路可以上的車
}
// 只擋鏡頭的盒子（世界座標、世界的高度；drive.js 不看 y0，不要給開車的）：tower.js 的（這一層的天花板；一樓：小房子的屋頂、門楣）＋小房子門洞上面那塊牆
//   （第三人稱在小房子裡面，鏡頭不會從門洞穿出去、被門楣擋掉半個畫面）
function garCamCols() {
  const cols = GAR.cameraColliders(true);
  if (GAR.floor) return cols;
  const D = GAR.zones.houseDoor, w = garWorld({ x: D.x, z: D.z }), by = GAR.group.position.y;
  cols.push({ t: 'box', x: w.x, z: w.z, hx: D.hx, hz: D.hz + 0.02, rot: garLot().heading, y0: by + D.h, h: by + GAR.zones.house.ridge });
  return cols;
}

// ---- 小房子：床邊按「睡覺」→ 躺到床上、畫面黑掉 →「睡飽了！」站在床邊 ----
const towerBed = () => (GAR ? { ...GAR.spots.bed, wake: GAR.spots.wake, w: garWorld, by: GAR.group.position.y } : null); // 圓塔一樓小房子的床（by：塔的一樓多高（山頂那間））
function goSleep(B) { // B＝{ feet, head, y, heading（頭 → 腳）, wake, w（本地 → 世界）, by（地板高度）}：小房子（towerBed）或公寓 4 樓（aptBed，第 60 批）
  if (sleep || !walker || walker.mode !== 'walk' || !DRIVE.on || !B) return;
  walker.pause(); // HUD 收起來、不吃按鍵（角色還在）：躺到床上
  const w = B.w({ x: B.feet.x, z: B.feet.z, heading: B.heading }), ch = walker.character, by = B.by;
  ch.group.visible = true; ch.group.position.set(w.x, by + B.y, w.z); ch.group.rotation.set(0, w.heading, 0); ch.update(1 / 60, { speed: 0, state: 'fall' });
  // 鏡頭（走路的停住了不會動）：站在床尾、靠門那邊高一點，斜斜看著躺在床上的你（第一人稱的時候眼睛前面是牆）
  const hx = B.feet.x - B.head.x, hz = B.feet.z - B.head.z, l = Math.hypot(hx, hz) || 1, ux = hx / l, uz = hz / l;
  const cv = B.w({ x: B.feet.x + ux * 1.25 - uz * 1.2, z: B.feet.z + uz * 1.25 + ux * 1.2 }), cl = B.w({ x: (B.x + B.head.x) / 2, z: (B.z + B.head.z) / 2 });
  dcam.position.set(cv.x, by + 1.75, cv.z); dcam.lookAt(cl.x, by + B.y + 0.15, cl.z);
  fader('Zzz⋯').style.opacity = '0';
  sleep = { t: 0, woke: false, wake: B.w(B.wake) };
}
function sleepStep(dt) {
  const s = sleep, T1 = calm ? 0.4 : 1.2, T2 = T1 + 1.3, T3 = T2 + (calm ? 0.3 : 0.9); // 慢慢黑掉、黑著、慢慢亮
  s.t += dt;
  if (!s.woke) walker.character.update(dt, { speed: 0, state: 'fall' });
  fadeEl.style.opacity = (s.t < T1 ? s.t / T1 : s.t < T2 ? 1 : Math.max(0, 1 - (s.t - T2) / (T3 - T2))).toFixed(3);
  if (!s.woke && s.t >= T2) { s.woke = true; walker.teleport(s.wake); walker.resume(); walker.toast('睡飽了！', 2400); }
  if (s.t >= T3) { sleep = null; fadeEl.style.display = 'none'; }
}
function endSleep() { sleep = null; if (fadeEl) fadeEl.style.display = 'none'; }
// ==== 第 60 批：公寓的家（Nick 2026-10-31「自己家改成在旁邊的公寓」，草稿 https://claude.ai/artifact/GahqJPKLLPf5FYXmHeq2wU，Nick 選「照草稿做」）====
//   每個家（6 座圓塔）旁邊一棟 5 層的公寓：外殼 apt.js（aptExt：6 座 InstancedMesh）；走進大門＝房子裡面那一套（interiors.js kind 'apt'：1 樓大廳、電梯、樓梯、4 樓你的家）
//   電梯：站進電梯（I.lift）出面板（aptPanel：4F 5F 頂樓／1F 2F 3F）；頂樓（5 樓樓梯上去、或電梯按頂樓）、4 樓的陽台（客廳落地門）＝真的走到外面（APTU）：
//   換回世界的場景、只加那一層的碰撞（女兒牆、樓梯間）、走路的地板＝那一層的高度（walkWorld）、門＝回裡面的門（aptIn）；睡覺、換衣服在 4 樓的床、衣櫃（圓塔一樓的小房子照舊也可以）
const APTU = { on: false, b: null, lvl: null, y: 0, floor: 0, A: null, ext: null, panel: null };
const SLEEP_ACT_APT = { label: '睡覺', icon: 'bed', onClick: () => goSleep(aptBed()) };
function aptExt() { // 6 座公寓的外殼（蓋一次，InstancedMesh）＋ V.buildings 那幾棟的高度（山頂那座）
  const SL = VIL.places.garst.slots;
  for (const b of VIL.buildings) if (b.kind === 'apt' && SL[b.slot]) b.y = SL[b.slot].y || 0;
  if (APTU.ext) return;
  const A = (APTU.A = buildApt()), M = new THREE.Matrix4();
  APTU.ext = A.parts.map((P) => { const m = new THREE.InstancedMesh(P.geometry, P.material, SL.length); m.name = P.name; m.matrixAutoUpdate = false; m.renderOrder = P.name === 'apt-glass' ? 2 : 0; TR.scene.add(m); return m; });
  SL.forEach((q, i) => { const L = aptLotOf(VIL.homeSites[i], i); M.makeRotationY(L.heading).setPosition(L.x, q.y || 0, L.z); for (const m of APTU.ext) m.setMatrixAt(i, M); });
  for (const m of APTU.ext) { m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); }
}
// 第 65 批：公寓的外殼藏一部分（i＝哪一座）：大門的玻璃（門開著、你在裡面：門洞要看得到裡面／外面）、窗戶的玻璃（你在裡面：窗戶看出去；外殼的玻璃是不透明的盒子）
const APT_HID = { i: -1, door: false, glass: false };
function aptHide(i, door, glass) {
  if (!APTU.ext) return;
  if (APT_HID.i === i && APT_HID.door === door && APT_HID.glass === glass) return;
  const SL = VIL.places.garst.slots, M = new THREE.Matrix4();
  const put = (k, j, hide) => { const m = APTU.ext.find((q) => q.name === k); if (!m || j < 0) return; const L = aptLotOf(VIL.homeSites[j], j); M.makeRotationY(L.heading).setPosition(L.x, SL[j].y || 0, L.z); if (hide) M.scale(new THREE.Vector3(0, 0, 0)); m.setMatrixAt(j, M); m.instanceMatrix.needsUpdate = true; };
  if (APT_HID.i >= 0 && APT_HID.i !== i) { put('apt-door', APT_HID.i, false); put('apt-glass', APT_HID.i, false); }
  put('apt-door', i, door); put('apt-glass', i, glass);
  Object.assign(APT_HID, { i, door, glass });
}
const aptW = (b, x, z) => { const c = Math.cos(b.rot), s = Math.sin(b.rot); return { x: b.x + x * c + z * s, z: b.z - x * s + z * c }; }; // 公寓本地 → 世界（b＝V.buildings 那一棟）
const inApt = (x, z, m = 0) => { const b = APTU.b; if (!b) return false; const dx = x - b.x, dz = z - b.z, c = Math.cos(b.rot), s = Math.sin(b.rot); return Math.abs(dx * c - dz * s) < b.hx + m && Math.abs(dx * s + dz * c) < b.hz + m; };
// 走路用的世界：房子裡面地板都在 0（公寓蓋在山頂那座也是）；在頂樓、陽台＝那一層的高度；其他照 PW
function walkWorld() { const W = Object.create(PW); W.heightAt = (x, z) => (indoor ? stairY(x, z) : APTU.on && inApt(x, z, 0.6) ? APTU.y : LDR.on && ldOnRoof(x, z) ? LDR.y : (VIL.mrt && VIL.mrt.heightAt(x, z)) ?? VIL.neihu?.bridgeY?.(x,z) ?? PW.heightAt(x, z)); return W; } // 第 66 批：透天厝的屋頂；第 78 批：捷運站的樓梯、大廳、月台、車廂
// 第 61 批：樓梯自己走（interiors.js 的 I.stair，本地）：兩跑樓梯，同一個 xz 上面一跑、下面一跑 → 挑最接近上一格人的高度（STAIR.y）的那一面；
//   過了平台一點（高度 > 一層的一半 + 0.12）就換到上一層（人的高度 −3.3，畫面一樣）、往下也一樣；五樓往上走到 8 成＝頂樓（aptOut）
const STAIR = { y: 0, cam: null, busy: false };
function stairLocal(x, z) { const b = indoor.b, dx = x - b.x, dz = z - b.z, c = Math.cos(b.rot || 0), s = Math.sin(b.rot || 0); return [dx * c - dz * s, dx * s + dz * c]; }
function stairY(x, z) {
  const S = indoor?.I?.stair; if (!S) return 0;
  const [lx, lz] = stairLocal(x, z);
  if (lx < S.xs0 - 0.05 || lx > S.xs1 + 0.05 || lz < S.zSB || lz > S.zS1 + 0.3) return 0;
  const H = S.rise / 2, prev = STAIR.y; let best = null;
  const cand = (y) => { if (best === null || Math.abs(y - prev) < Math.abs(best - prev)) best = y; };
  if (lz >= S.zL) { if (S.up) cand(H); if (S.down) cand(-H); }
  else {
    const t = (lz - S.zSB) / (S.zL - S.zSB), sideA = Math.abs(lx - (S.xa0 + S.xa1) / 2) < Math.abs(lx - (S.xb0 + S.xb1) / 2);
    if (sideA) { if (S.up) cand(t * H); if (S.down) cand(-H - (1 - t) * H); } // 第一跑往上；下面那層上來的第二跑
    else { if (S.up) cand(H + (1 - t) * H); if (S.down) cand(-t * H); } // 第二跑往上；往下的第一跑
  }
  return best ?? 0;
}
function stairInShaft(x, z) { const S = indoor?.I?.stair; if (!S) return false; const [lx, lz] = stairLocal(x, z); return lx > S.xs0 - 0.1 && lx < S.xs1 + 0.1 && lz > S.zSB - 0.2 && lz < S.zS1 + 0.3; }
function stairStep() {
  const I = indoor.I, S = I.stair, y = walker.character.group.position.y; STAIR.y = y;
  if (!S || doorFade || sleep || walker.mode !== 'walk') return;
  const t = walker.telemetry(), cy = S.up && stairInShaft(t.x, t.z) ? Math.max(I.camera.ceiling, 4.6) : I.camera.ceiling; // 樓梯間上面是空的（到上一層）：鏡頭可以高一點
  if (cy !== STAIR.cam) { STAIR.cam = cy; walker.setCamera({ maxY: cy }); }
  const T = S.rise / 2 + 0.12;
  if (y > T && S.up) {
    if (S.top !== 'roof') stairSwap(+1);
    else if (y > S.rise * 0.82 && !STAIR.busy && indoor.kind === 'apt') { STAIR.busy = true; goDoor(() => aptOut({ to: 'roof' })); }
  } else if (y < -T && S.down) stairSwap(-1);
}
function stairSwap(dir) {
  const I = indoor.I, f = I.floor + dir; if (f < 0 || f >= I.floors.length) return;
  const t = walker.telemetry(), rise = I.stair.rise;
  I.setFloor(f);
  walker.removeColliders('interior'); walker.addColliders(I.colliders, 'interior');
  walker.setDoors(ldExits(indoor.exits || I.exits).map((e) => e.door)); // 第 70 批：這一層的人 ldStep 跟著換（LD.folks.setFloor）
  STAIR.y = walker.character.group.position.y - dir * rise; STAIR.cam = null;
  walker.teleport({ x: t.x, z: t.z, heading: t.heading }, { keepCamera: true, keepMotion: true });
  STAIR.y = walker.character.group.position.y;
  walker.toast(I.floors[f].label, 1200);
}
// 從裡面走出去：頂樓（5 樓的樓梯、電梯按頂樓）、陽台（4 樓客廳的落地門）
function aptOut(e) {
  const H = indoor; if (!H || H.kind !== 'apt') return null;
  const b = H.b, A = APTU.A || (APTU.A = buildApt()), roof = e.to === 'roof', lvl = roof ? A.roof : A.balc;
  const bf = roof ? 4 : H.I.floor, dy = roof ? 0 : (bf - 3) * 3.3; // 第 61 批：2–4 樓都有陽台（apt.js 的 balc 是 4 樓的：上下差一層 3.3）
  indoor = null;
  walker.removeColliders('interior'); for (const f of H.folks) f.C.dispose();
  if (H.live) ldDrop(true); else H.I.dispose(); // 第 65 批
  TR.scene.add(walker.character.group);
  const lot = { x: b.x, z: b.z, heading: b.rot, y: b.y || 0 };
  Object.assign(APTU, { on: true, b, lvl, y: lot.y + lvl.y + dy, floor: bf });
  walker.addColliders(aptColsAt(lvl.cols, { ...lot, y: lot.y + dy }), 'aptout');
  const dw = aptW(b, lvl.door.x, lvl.door.z), sp = aptW(b, lvl.spawn.x, lvl.spawn.z);
  walker.teleport({ x: sp.x, z: sp.z, heading: wrapPi(lvl.spawn.lh + b.rot) }); // 先站好再給門（walk.js：給門的時候站在門的範圍裡面＝那扇門先不觸發；站的地方在門的旁邊 2 公尺）
  walker.setDoors([{ x: dw.x, z: dw.z, ry: wrapPi(lvl.door.ry + b.rot), w: lvl.door.w, aptIn: true }]);
  walker.setCamera({ maxY: lvl.ceil != null ? lot.y + dy + lvl.ceil : null, dist: Math.min(H.dist0, 3.4) });
  walker.setAction(null); walker.setAction2(null);
  walker.toast('', 1);
  return { say: roof ? '頂樓' : '陽台' };
}
// 從頂樓、陽台走回裡面（門：aptOut 給的 aptIn）：頂樓 → 五樓的樓梯口；陽台 → 客廳的落地門裡面
function aptIn() {
  const b = APTU.b, roof = APTU.floor === 4;
  aptDown();
  return enterApt(b, APTU.floor, roof ? { x: -4.275, z: -6.4, lh: Math.PI / 2 } : { x: 2.0, z: 5.1, lh: Math.PI / 2 });
}
function enterApt(b, floor, spawnL) { // 走進公寓的某一層（spawnL：公寓本地）
  const r = enterHouse(b); if (!indoor) return r;
  const f = indoor.I.setFloor(floor), p = aptW(b, spawnL.x, spawnL.z);
  houseSet({ x: p.x, z: p.z, heading: wrapPi(spawnL.lh + b.rot) });
  return { wait: r.wait, say: f.label };
}
function aptDown() { // 頂樓、陽台那一層收掉（走回裡面、直接回車庫、被抓）
  if (!APTU.on) return;
  APTU.on = false; APTU.lvl = null;
  walker.removeColliders('aptout'); walker.addColliders(VIL.colliders, 'world'); walker.setDoors('village'); walker.setCarReach(true); walker.setCamera({ maxY: null });
}
// 電梯的面板（跟圓塔的同一個樣子：4F 5F 頂樓／1F 2F 3F）：站進電梯才出現
function aptPanel() {
  if (APTU.panel) return APTU.panel;
  const el = document.createElement('div'); el.className = 'elpanel apt'; el.hidden = true; el.innerHTML = '<div class="elg"></div>';
  const g = el.querySelector('.elg'), btn = {};
  for (const f of [3, 4, 'roof', 0, 1, 2]) { const b = document.createElement('button'); b.type = 'button'; b.dataset.f = f; b.textContent = f === 'roof' ? '頂樓' : `${f + 1}F`; g.appendChild(b); btn[f] = b; }
  el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; aptLiftGo(b.dataset.f === 'roof' ? 'roof' : +b.dataset.f); });
  for (const ev of ['pointerdown', 'touchstart']) el.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
  stage.appendChild(el);
  return (APTU.panel = { el, btn, cur: -1 });
}
function aptLiftWho() { // 站在公寓的電梯裡面（走路、沒在換樓層）
  if (!indoor || indoor.kind !== 'apt' || doorFade || sleep || !walker || walker.mode !== 'walk' || indoor.t < 0.4) return false;
  const L = indoor.I.lift; if (!L) return false;
  const t = walker.telemetry(), dx = t.x - L.x, dz = t.z - L.z, c = Math.cos(L.rot), s = Math.sin(L.rot);
  return Math.abs(dx * c - dz * s) < L.hx && Math.abs(dx * s + dz * c) < L.hz;
}
function aptPanelStep() {
  const w = aptLiftWho(); if (!w && !APTU.panel) return;
  const P = aptPanel(); if (P.el.hidden === !!w) { P.el.hidden = !w; stage.classList.toggle('el-on', !!w); P.cur = -1; }
  if (!w) return;
  const f = indoor.I.floor; if (f === P.cur) return; P.cur = f;
  for (const k in P.btn) P.btn[k].classList.toggle('on', String(f) === k);
}
function aptLiftGo(f) {
  if (!aptLiftWho()) return;
  const I = indoor.I, b = indoor.b;
  if (f === I.floor) { walker.toast(`這裡就是 ${f + 1} 樓`, 1600); return; }
  if (f === 'roof') { goDoor(() => aptOut({ to: 'roof' })); return; }
  goDoor(() => { const fl = I.setFloor(f), p = aptW(b, -2.75, -6.4); houseSet({ x: p.x, z: p.z, heading: wrapPi(b.rot) }); return { say: fl.label }; });
}
// 4 樓你的家：床邊「睡覺」、衣櫃前面「換衣服」
function aptBed() {
  const s = indoor?.I?.spots?.sleep?.[0]; if (!s) return null;
  const c = Math.cos(s.heading), d = -Math.sin(s.heading); // s.heading＝腳 → 頭
  return { x: s.x, z: s.z, y: s.y ?? 0.58, heading: wrapPi(s.heading + Math.PI), head: { x: s.x + c * 0.85, z: s.z + d * 0.85 }, feet: { x: s.x - c * 0.8, z: s.z - d * 0.8 }, wake: { x: s.x - c * 1.5, z: s.z - d * 1.5, heading: s.heading }, w: (p) => p, by: 0 };
}
function aptWalk() {
  const I = indoor.I; let act = null;
  if (I.floor >= 1) { // 第 61 批：2–5 樓都是你家
    const t = walker.telemetry(), s = I.spots.sleep?.[0], d = I.spots.dress?.[0];
    if (s && Math.hypot(t.x - s.x, t.z - s.z) < 1.9) act = SLEEP_ACT_APT; else if (d && Math.hypot(t.x - d.x, t.z - d.z) < 0.95) act = DRESS_ACT;
  }
  walker.setAction(act || ldAct(walker.telemetry())); // 第 65 批：一樓大門「開門」
}
// 走路在你家裡面：床邊（睡覺）、衣櫃前面（換衣服）、電梯井旁邊（叫電梯）的大按鈕；頭上多高有東西（鏡頭別穿過天花板）；小房子裡面自動第一人稱
function homeWalk() {
  const t = walker.telemetry(), q = garLocal(t.x, t.z), Z = GAR.zones, inT = GAR.isInside(q.x, q.z);
  let act = null;
  if (inT && !GAR.floor && !GV.on) { if (inBox(Z.bedSide, q.x, q.z)) act = SLEEP_ACT; else if (inBox(Z.dress, q.x, q.z)) act = DRESS_ACT; } // 第 23 批：朋友家的床、衣櫃不能用
  if (!act) act = cdWalkAct(t); // 第 98 批：車門旁邊「開車門」／「上車」（cardoor.src.js）
  if (!act && inT) act = petLobbyAct(t); // 第 95 批：大廳裡沒帶出門的寵物「🐾 帶X出門」
  if (!act && !inT) act = martTrunkAct(t); // 第 81 批：車子後面「打開後車廂」「放進去」「關後車廂」（mart.src.js）
  if (!act && inT) act = elCallAct(t.x, t.z); // 第 21 批：電梯不在這層
  if (!act && !t.near) act = orbayAct(t); // 第 6 批：站在越野車車庫門口（旁邊沒有車可以上）：「開鐵捲門」
  if (!act) act = hideAct(t.x, t.z, 0.3); // 第 3 批（b3-int）：通緝中躲回車庫：「關鐵捲門」
  if (!act) act = jnEnterAct(t) || ldAct(t); // 第 65 批：房子的門口：「開門」
  walker.setAction(act);
  const c = OB && OB.inside(t.x, t.z, -0.35) ? OB.size.ceil - 0.25 : GAR.group.position.y + GAR.ceilingAt(q.x, q.z); // 第 6 批：在越野車車庫裡面，鏡頭不要穿過天花板；第 21 批：塔的這一層
  if (c !== gcam.maxY) { gcam.maxY = c; walker.setCamera({ maxY: isFinite(c) ? c : null }); }
  const inHouse = !GAR.floor && inBox(Z.house, q.x, q.z, -0.05);
  if (CABIN_EYE && inHouse !== gcam.house) {
    gcam.house = inHouse;
    if (inHouse && walker.cameraMode === 'follow') { gcam.auto = true; walker.setCamera({ mode: 'eye' }); }
    else if (!inHouse && gcam.auto) { gcam.auto = false; if (walker.cameraMode === 'eye') walker.setCamera({ mode: 'follow' }); }
  }
}

// ---- 你家：鐵捲門（碰撞跟著門開關）、HUD 的大按鈕（開鐵捲門）、走遠了門自己關 ----
function homeAct(t) {
  const p = garLocal(t.x, t.z), Z = GAR.zones, D = Z.door.x; // 門在 x = D
  const inside = GAR.isInside(p.x, p.z) && !GAR.floor, front = p.x > D && p.x < D + 16 && Math.abs(p.z) < 9; // 一樓、門前面那塊
  if ((inside || front) && GAR.door.t === 0 && !GAR.door.moving) return OPEN_ACT;
  return drv ? hideAct(t.x, t.z, Math.max(drv.carInfo.nose, -drv.carInfo.tail)) : null; // 第 3 批（b3-int）：通緝中開進車庫：「關鐵捲門」
}
function openDoor() {
  if (!GAR || GAR.door.t > 0 || GAR.door.moving) return;
  GAR.door.open(calm ? 1.2 : 2.2); drv?.setAction(null);
}
// 每一格（走路的時候也要）：開車的碰撞跟著門、電梯（開到 0.9 才不擋車；走路的 walk.js 自己跟）；人或車離門 30 公尺以上、門下面沒有停車 → 遙控器關門
function doorStep() {
  const open = GAR.door.t >= 0.9;
  if (drv && open !== home.open) { drv.removeColliders('garage'); drv.addColliders(garCols(open), 'garage'); home.open = open; }
  if (GAR.door.t !== 1 || GAR.door.moving || !tripPose) return;
  const onFoot = !!walker && walker.mode !== 'off', t = onFoot ? walker.telemetry() : drv ? drv.telemetry() : null; if (!t) return; // 換車中（載入）先不管
  const D = GAR.zones.door.x, p = garLocal(t.x, t.z); if (Math.hypot(p.x - D, p.z) <= 30 || GAR.isInside(p.x, p.z)) return; // 在塔裡面（樓上）也不關
  for (const k of GAME.owned) {
    const q = tripPose[k]; if (!q || (k === tripFull && !onFoot)) continue; // 開著的那台就是你
    const c = garLocal(q.x, q.z); if (c.x > D - 3.2 && c.x < D + 3.6 && Math.abs(c.z) < 5.5) return; // 車停在門下面：不關
  }
  GAR.door.close(calm ? 1 : 1.8);
}

// ==== 第 24 批：外面繞圈的斜坡（tower.js TOWER_RAMP；Nick 2026-10-20「車庫外圍的那個外面那一圈的路可以弄了」，草稿 https://claude.ai/artifact/Xbe4taBBqkM6gL9VDyV3xb，Nick 選「照草稿」）====
//   開出鐵捲門右轉，從塔的右前方（45 度）開上去，往上開塔在右手邊，半圈上一層；每一層的口開進去就是那一層（電梯不在這層：自己叫上來）；從樓上的口開出來就是斜坡
//   TRAMP.on＝開在斜坡上（u＝從起點轉了多少：車子的高度、上面那一圈的天花板都照它）；在斜坡上 GAR.floor＝最近的那一層（口那邊的地板、碰撞、停著的車才接得上）
//   碰撞：開在斜坡上、在樓上＝'ramp'（矮牆、護欄；這一層的口開著）；地上看（village.js）：低的那半圈實心（rcol）、起點橫的一道（mcol：不能開上去的時候擋）：開在斜坡上、在樓上的時候 off（塔蓋在這裡的那座）
//   不能開上去：怪獸卡車（電梯也不能坐）、借來的車、在朋友家；走路也不行；在斜坡上不能下車
const TRAMP = { on: false, u: 0, lu: 1, cols: -2, cd: null, cg: -1, call: -1, warnT: 0 };
const rampOK = () => liftOK(cur) && !BORROW_K; // 第 32 批：朋友家的斜坡也開得上去
const rampRef = () => (TRAMP.on ? TRAMP.u : GAR && towerUp(GAR.floor) ? GAR.floor * Math.PI : null); // 斜坡上的點照哪一圈算：開在斜坡上＝那一圈；在樓上＝那一層的口；一樓、地下室、外面＝null（地面）
// 塔本地的點（lx, lz）在斜坡上多高（本地 y；ref 那一圈；起點前面＝null）
function rampAtY(lx, lz, ref) { const u = ref + wrapPi(Math.atan2(lz, lx) - TOWER_RAMP.A0 - ref); return u < -0.02 ? null : towerRampY(Math.min(u, TOWER_RAMP.UEND)); }
// 開在斜坡上的天花板（追車鏡頭）：上面那一圈的底下；塔裡面、外面、上面沒有了＝Infinity
function rampCeil(x, z) {
  const R = TOWER_RAMP, L = garLot(), c = Math.cos(L.heading), s = Math.sin(L.heading), dx = x - L.x, dz = z - L.z, lx = dx * c - dz * s, lz = dx * s + dz * c, r = Math.hypot(lx, lz);
  if (r < R.R0 - 0.6 || r > R.R1 + 0.6) return Infinity;
  const u = TRAMP.u + wrapPi(Math.atan2(lz, lx) - R.A0 - TRAMP.u) + 2 * Math.PI;
  return u > R.UEND + 0.3 ? Infinity : GAR.group.position.y + towerRampY(u) - R.RT - 0.45;
}
function rampReset() { TRAMP.on = false; TRAMP.u = 0; TRAMP.lu = 1; TRAMP.cols = -2; TRAMP.cd = null; TRAMP.cg = -1; TRAMP.call = -1; }
// 開在斜坡上離地多高（警察、警車的碰撞：高過 2.5 公尺就碰不到地上的）
const rampHigh = () => (TRAMP.on && towerRampY(TRAMP.u) > 2.5) || (!!VDV && VDV.st.high); // 第 91 批：在高架橋上（比地面高 3 公尺以上）也一樣：地上的警車撞不到、抓不到
function rampStep() {
  if (!GAR || !TWR || !VIL || !trip) return;
  const R = TOWER_RAMP, driving = !!drv && walker?.mode === 'off' && !EL.ride;
  let r = 0, a = 0, v = 0;
  if (driving) { const t = drv.telemetry(), L = garLot(), c = Math.cos(L.heading), s = Math.sin(L.heading), dx = t.x - L.x, dz = t.z - L.z, lx = dx * c - dz * s, lz = dx * s + dz * c; r = Math.hypot(lx, lz); a = Math.atan2(lz, lx); v = t.v; }
  if (TRAMP.on) {
    const u = TRAMP.u + wrapPi(a - R.A0 - TRAMP.u);
    if (!driving || r > R.R1 + 2.5 || u < -0.05) { TRAMP.on = false; TRAMP.lu = 1; if (GAR.floor) { GAR.setFloor(0); liftChanged(); } } // 開下來到地上（被傳送走、上了別台也是）
    else if (r < TOWER.RO - 0.4) { // 從口開進塔裡（只有那一層的口開著）
      const F = Math.max(1, Math.min(R.NE, Math.round(u / Math.PI)));
      TRAMP.on = false; if (GAR.floor !== F) { GAR.setFloor(F); liftChanged(); }
      TRAMP.call = F; drv.toast(`${F + 1} 樓`, 1400);
    } else { TRAMP.u = u; const F = Math.max(0, Math.min(R.NE, Math.round(u / Math.PI))); if (F !== GAR.floor) { GAR.setFloor(F); liftChanged(); } }
  } else if (driving && towerUp(GAR.floor)) {
    if (r > TOWER.RO + 0.1 && r < R.R1 + 1) { TRAMP.on = true; TRAMP.u = GAR.floor * Math.PI + wrapPi(a - R.ent(GAR.floor)); } // 從樓上的口開出去
  } else if (driving) {
    const lu = wrapPi(a - R.A0), ring = r > TOWER.RO && r < R.R1 + 0.8;
    if (ring && TRAMP.lu < 0 && lu >= 0 && lu < 0.6 && rampOK()) { TRAMP.on = true; TRAMP.u = lu; } // 從起點開上去
    else if (ring && lu < 0 && Math.abs(v) > 0.3 && !rampOK() && performance.now() > TRAMP.warnT) { // 不能開上去：車頭快碰到起點那一道就說（大車的車頭離中心很遠）
      const t = drv.telemetry(), L = garLot(), c = Math.cos(L.heading), s = Math.sin(L.heading), nx = t.x + Math.cos(t.heading) * drv.carInfo.nose - L.x, nz = t.z - Math.sin(t.heading) * drv.carInfo.nose - L.z, ln = wrapPi(Math.atan2(nx * s + nz * c, nx * c - nz * s) - R.A0);
      if (ln > -0.12 && ln < 0.08) { TRAMP.warnT = performance.now() + 4000; drv.toast(GV.on ? '朋友家的斜坡不能開上去' : BORROW_K ? '借來的車不能開上斜坡' : '這台太大了，不能開上斜坡', 2200); }
    }
    TRAMP.lu = ring ? lu : 1;
  }
  // 從斜坡開進樓上，電梯不在這層：叫上來
  if (TRAMP.call >= 1) { if (!driving || TRAMP.on || GAR.floor !== TRAMP.call || GAR.liftHere(GAR.floor)) TRAMP.call = -1; else if (!GAR.lift.busy && !EL.ride) { elCall(`${TRAMP.call + 1} 樓：`); TRAMP.call = -1; } }
  // 碰撞：開在斜坡上、在樓上＝斜坡的矮牆、護欄（那一層的口開著）；塔蓋在這裡的那座：實心的半圈、起點那一道
  const want = driving && (TRAMP.on || towerUp(GAR.floor)) ? GAR.floor : -1;
  if (drv && (want !== TRAMP.cols || drv !== TRAMP.cd || HOME.gs !== TRAMP.cg)) { drv.removeColliders('ramp'); if (want >= 0) drv.addColliders(GAR.rampColliders(want, true), 'ramp'); TRAMP.cols = want; TRAMP.cd = drv; TRAMP.cg = HOME.gs; }
  const q = VIL.places.garst?.slots[HOME.gs];
  if (q?.rcol) { const up = TRAMP.on || towerUp(GAR.floor), open = up || (driving && rampOK()); if (q.mcol.off !== open) q.mcol.off = open; if (q.rcol[0].off !== up) for (const c of q.rcol) c.off = up; }
}

// ==== 你的家 ====
// 第 16 批（內容 12，Nick 2026-10-11「每個人要從自己的車庫出來」）、第 17 批（Nick 2026-10-13「所有人都在車庫街有個固定位置 不管有沒有連線」）：
//   你那間＝homeSlot()：在大家的世界裡＝世界的號碼；沒連線＝存檔的 GAME.home（第一次進入世界拿到的號碼，net.src.js；還沒進過＝1 號）
// 第 21 批（Nick 2026-10-17「每個車庫分散各處」，草稿 https://claude.ai/artifact/EaTT7dijRcjfStUoV1SU4x，Nick「可以」）：
//   6 個家分散在地圖上（village.js HOME_SITES：1 車庫街、2 山頂、3 賽車場門口、4 越野車場旁邊、5 內湖入口、6 快速道路裡面）；你家＝圓塔（GAR）蓋在你那個號碼的地方
//   換號碼（出門的時候進入世界、拿到別間）：整棟搬過去，裡面的車、在裡面的人一起搬；外面的不動
//   別人那 5 間：同一個外殼（GAR.parts＋關著的門），InstancedMesh 7 個 draw call；碰撞是 village.js 的圓＋門洞（tcol、pcol；你那間 off＝不算，裡面是 GAR 自己的碰撞）
//   HOME.in：人（車）在你家裡面（net.src.js：朋友看不到，名單寫「在車庫」）
const HOME = { in: false, slot: -1, gs: -1, lot: null, ext: null }; // 第 23 批：gs＝塔（GAR）現在蓋在第幾號（平常＝slot；去朋友家＝他家）、lot＝那裡的位置
function homeSlot() { const SL = VIL?.places?.garst?.slots, n = NET.on && NET.slot >= 0 ? NET.slot : Number.isInteger(GAME.home) ? GAME.home : 0; return SL && n >= 0 && n < SL.length ? n : 0; }
const garIn = (p) => { const q = garLocal(p.x, p.z); return GAR.isInside(q.x, q.z); };
// 你那間（換號碼才做）：places.garage 換成那間、整棟搬過去（山頂那間：整棟抬高）、別人那幾間的外殼和碰撞重排
// 第 23 批：去朋友家（GV.on）＝塔搬到他家（places.garage 還是你家：回家照舊）；回來＝搬回你家；這兩次你的東西不搬（你的車本來就停在你家）
//   在朋友家的時候你換了號碼：回來再搬（先回原本那間，下一格照換號碼搬）
function homePlace() {
  if (!GAR || !VIL?.places?.garst || !VIL.homeAt) return;
  const n = (GV.on || HOME.gs !== HOME.slot) && HOME.slot >= 0 ? HOME.slot : homeSlot(), g = GV.on ? GV.slot : n;
  if (n === HOME.slot && g === HOME.gs) return;
  const P = VIL.places.garage, L0 = { ...garLot() }, swap = g !== HOME.gs && (GV.on || HOME.gs !== HOME.slot);
  if (n !== HOME.slot) { HOME.slot = n; VIL.homeAt(n, P); }
  const q = VIL.places.garst.slots[g] || VIL.places.garst.slots[n], L = q.lot;
  HOME.gs = g; HOME.lot = { x: L.x, z: L.z, heading: L.heading };
  GAR.group.position.set(L.x, q.y || 0, L.z); GAR.group.rotation.y = L.heading; GAR.group.updateMatrixWorld(true);
  homeExt(); aptExt(); // 第 60 批：公寓的外殼
  if (trip && tripPose) { if (swap) liftChanged(); else homeMove(L0); }
  if (drv && tripDest === 'garage') drv.setDestination('garage'); else if (walker && tripDest === 'garage') walker.setDestination('garage');
  shaftCut();
}
// 第 26 批：電梯井往下挖到地下室：一樓地板電梯的洞（tower.js 的 hole 在模板緩衝畫 1）那裡地面不畫（不然坐電梯下去的時候被草地蓋住）
//   地面＝塔的中間往下 5 條短線（y−0.2～+0.08）穿過的大網格（村子的草地、山、賽車場、內湖⋯；塔自己的、別人家外殼的材質不算）；材質設成模板不是 1 才畫；換了家再找一次
//   不用 Raycaster：它每個三角形都算一次射線（山 8 萬個三角形 × 5 條＝快 200 ms），也碰到名字牌（Sprite 沒有相機會壞掉）；自己先用 5 條線的框擋掉幾乎全部三角形（幾 ms）
const SHAFT = { gs: -1, vil: null, ms: 0, a: new THREE.Vector3(), b: new THREE.Vector3(), c: new THREE.Vector3(), p: new THREE.Vector3(), box: new THREE.Box3(), ray: new THREE.Ray(), inv: new THREE.Matrix4(), sph: new THREE.Sphere(), seg: [] };
function shaftCut() {
  if (!GAR?.hole || !VIL || (SHAFT.gs === HOME.gs && SHAFT.vil === VIL)) return;
  SHAFT.gs = HOME.gs; SHAFT.vil = VIL;
  const t0 = performance.now(), L = garLot(), y = GAR.group.position.y, mine = new Set();
  GAR.group.traverse((m) => { if (m.material) [].concat(m.material).forEach((x) => mine.add(x)); });
  for (const m of HOME.ext || []) mine.add(m.material);
  const pts = [[0, 0], [2.4, 0], [-2.4, 0], [0, 2.4], [0, -2.4]].map(([dx, dz]) => [L.x + dx, L.z + dz]);
  TR.scene.traverse((m) => { // 只看大的普通網格（地面都很大）：InstancedMesh（樹、房子）、Sprite、車子小東西都不看
    if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || !m.geometry?.attributes.position) return;
    const mats = [].concat(m.material); if (!mats.some((x) => x && !mine.has(x) && !x.stencilWrite)) return;
    const g = m.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
    const sp = SHAFT.sph.copy(g.boundingSphere).applyMatrix4(m.matrixWorld);
    if (sp.radius < 15 || Math.hypot(sp.center.x - L.x, sp.center.y - y, sp.center.z - L.z) > sp.radius + 3 || !shaftHit(m, pts, y - 0.2, y + 0.08)) return;
    for (const x of mats) if (x && !mine.has(x) && !x.stencilWrite) Object.assign(x, { stencilWrite: true, stencilWriteMask: 0, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilFuncMask: 0xff });
  });
  SHAFT.ms = performance.now() - t0;
}
// 網格 m 的三角形有沒有穿過其中一條直線（世界座標 x、z，y0～y1）：線搬到網格自己的座標，5 條線的框外的三角形直接跳過
function shaftHit(m, pts, y0, y1) {
  const S = SHAFT, g = m.geometry, P = g.attributes.position, I = g.index, n = I ? I.count : P.count, A = P.isInterleavedBufferAttribute ? null : P.array;
  S.inv.copy(m.matrixWorld).invert(); S.box.makeEmpty();
  pts.forEach(([x, z], k) => { const sg = S.seg[k] || (S.seg[k] = { o: new THREE.Vector3(), d: new THREE.Vector3(), len: 0 }); sg.o.set(x, y1, z).applyMatrix4(S.inv); S.p.set(x, y0, z).applyMatrix4(S.inv); S.box.expandByPoint(sg.o).expandByPoint(S.p); sg.d.subVectors(S.p, sg.o); sg.len = sg.d.length(); sg.d.divideScalar(sg.len || 1); });
  S.box.expandByScalar(1e-3);
  if (!g.boundingBox) g.computeBoundingBox();
  if (!S.box.intersectsBox(g.boundingBox)) return false;
  const { min, max } = S.box, v = (j, o) => { const q = I ? I.getX(j) : j; return o.set(A ? A[q * 3] : P.getX(q), A ? A[q * 3 + 1] : P.getY(q), A ? A[q * 3 + 2] : P.getZ(q)); };
  for (let i = 0; i + 2 < n; i += 3) {
    const a = v(i, S.a), b = v(i + 1, S.b), c = v(i + 2, S.c);
    if (Math.max(a.x, b.x, c.x) < min.x || Math.min(a.x, b.x, c.x) > max.x || Math.max(a.z, b.z, c.z) < min.z || Math.min(a.z, b.z, c.z) > max.z || Math.max(a.y, b.y, c.y) < min.y || Math.min(a.y, b.y, c.y) > max.y) continue;
    for (let k = 0; k < pts.length; k++) {
      const sg = S.seg[k]; S.ray.origin.copy(sg.o); S.ray.direction.copy(sg.d);
      if (S.ray.intersectTriangle(a, b, c, false, S.p) && S.p.distanceTo(sg.o) <= sg.len) return true;
    }
  }
  return false;
}
// 別人那幾間：GAR.parts（大理石、霧面、金色、玻璃、透明、燈）＋關著的門（門片合成一個網格），6 個位置（各自的高度），你那間縮成 0
function homeExt() {
  const SL = VIL.places.garst.slots;
  if (!HOME.ext) {
    const parts = GAR.parts.map((P) => { const m = new THREE.InstancedMesh(P.geometry, P.material, SL.length); m.renderOrder = P.name === 'glass' ? 3 : P.name === 'clear' ? 2 : 0; return m; });
    const slats = GAR.interior.getObjectByName('roomDoor'); if (slats) parts.push(new THREE.InstancedMesh(bakeSlats(slats), slats.material, SL.length));
    parts.forEach((m, i) => { m.name = 'garst-ext-' + i; m.matrixAutoUpdate = false; TR.scene.add(m); });
    HOME.ext = parts;
  }
  const M = new THREE.Matrix4(), Z = new THREE.Matrix4().makeScale(0, 0, 0);
  SL.forEach((q, i) => {
    const L = q.lot, me = i === HOME.gs; // 第 23 批：塔蓋在哪（去朋友家＝他家；你家變外殼）
    if (q.tcol) q.tcol.off = me; if (q.pcol) q.pcol.off = me; // 開車、走路、子彈、輾扁都看 off（你那間不擋，用 GAR 的玻璃、門）
    if (q.rcol) { for (const c of q.rcol) c.off = false; q.mcol.off = false; } // 第 24 批：斜坡（實心的半圈、起點那一道）先都擋；塔蓋在這裡的那座 rampStep 每一格照你在哪開關
    if (me) { for (const m of HOME.ext) m.setMatrixAt(i, Z); return; }
    M.makeRotationY(L.heading).setPosition(L.x, q.y || 0, L.z); for (const m of HOME.ext) m.setMatrixAt(i, M);
  });
  for (const m of HOME.ext) { m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); }
}
// 關著的鐵捲門（tower.js 的門片 InstancedMesh，每片的位置、顏色）合成一個網格
function bakeSlats(im) {
  const g = im.geometry, n = im.count, M = new THREE.Matrix4(), C = new THREE.Color(), names = Object.keys(g.attributes), out = {}, idx = [];
  const nv = g.attributes.position.count, gi = g.index ? g.index.array : null;
  for (const k of names) out[k] = [];
  for (let i = 0; i < n; i++) {
    im.getMatrixAt(i, M); if (im.instanceColor) im.getColorAt(i, C); else C.setRGB(1, 1, 1);
    const pg = g.clone().applyMatrix4(M);
    for (const k of names) { const a = pg.attributes[k]; for (let j = 0; j < a.count * a.itemSize; j++) out[k].push(k === 'color' ? a.array[j] * [C.r, C.g, C.b][j % 3] : a.array[j]); }
    if (gi) for (const v of gi) idx.push(v + i * nv); else for (let v = 0; v < nv; v++) idx.push(v + i * nv);
    pg.dispose();
  }
  const b = new THREE.BufferGeometry();
  for (const k of names) b.setAttribute(k, new THREE.Float32BufferAttribute(out[k], g.attributes[k].itemSize));
  b.setIndex(idx); b.computeBoundingSphere();
  return b;
}
// 換號碼的時候已經出門了：塔裡面的（舊的 lot 的本地座標）搬到新的 lot；格子裡的照新的算（格子跟著塔搬了）
function homeMove(L0) {
  const c0 = Math.cos(L0.heading), s0 = Math.sin(L0.heading);
  const old = (x, z) => { const dx = x - L0.x, dz = z - L0.z; return { x: dx * c0 - dz * s0, z: dx * s0 + dz * c0 }; };
  const moved = (p, f) => { const q = old(p.x, p.z); if (!GAR.isInside(q.x, q.z, -1)) return null; const w = garWorld({ x: q.x, z: q.z, heading: (p.heading || 0) - L0.heading }); return { x: w.x, z: w.z, heading: w.heading, f }; };
  for (const k of Object.keys(tripPose)) {
    const p = tripPose[k]; if (!p) continue;
    if (p.tw != null) { tripPose[k] = towerPose(p.tw); continue; }
    const w = moved(p, p.f || 0); if (w) tripPose[k] = w;
  }
  const onFoot = !!walker && walker.mode !== 'off', t = onFoot ? walker.telemetry() : drv ? drv.telemetry() : null, me = t && moved(t, GAR.floor);
  if (me) { if (onFoot) walker.teleport(me, { keepCamera: false }); else { drv.teleport(me); if (tripPose[cur] && tripPose[cur].tw == null) tripPose[cur] = { ...me }; } }
  const gy = (p) => (inTower(p.x, p.z) ? GAR.group.position.y + towerFy(poseF(p)) : VIL.heightAt ? VIL.heightAt(p.x, p.z) || 0 : 0);
  if (tripS?.car && tripS.car.parent === TR.scene && tripFull && tripPose[tripFull] && (!drv || cur !== tripFull)) { const p = tripPose[tripFull], y = gy(p); tripS.car.position.set(p.x, y, p.z); tripS.car.rotation.set(0, p.heading, 0); tripS.car.updateMatrixWorld(true); if (parkShadow?.parent && tripBox) { const c = Math.cos(p.heading), s = Math.sin(p.heading); parkShadow.position.set(p.x + tripBox.cx * c, y + 0.006, p.z - tripBox.cx * s); parkShadow.rotation.set(-Math.PI / 2, 0, p.heading); } }
  for (const k in PFULL) { const p = tripPose[k]; if (p && k !== cur) { const o = PFULL[k].S.car; o.position.set(p.x, gy(p), p.z); o.rotation.set(0, p.heading, 0); o.updateMatrixWorld(true); } }
  CRUSH_SAFE = null;
  liftChanged(); // 開車、走路的碰撞（塔、停著的車）跟著新的位置重給
}
// 每一格（driveStep 最前面）：換號碼、你在不在家裡面
function homeTick() {
  if (!GAR || !tripPose || !VIL) return;
  homePlace();
  const onFoot = !!walker && walker.mode !== 'off', t = onFoot ? walker.telemetry() : drv ? drv.telemetry() : null;
  const inT = !!t && !indoor && garIn(t);
  HOME.in = inT && !GV.on; GV.in = inT && GV.on; // 第 23 批：在朋友家裡面（朋友看得到你、名單寫「在他家」）
  if (t && GAR.floor && !EL.ride && !TRAMP.on && !inTower(t.x, t.z, -1.2)) { GAR.setFloor(0); liftChanged(); } // 第 21 批：不在塔裡面了（被抓、傳送）＝回到一樓；第 24 批：開在斜坡上、正從口開出去的不算
}

// ---- 第 6 批：越野車車庫（orbay.js，車庫西邊那棟）：門口的大按鈕、停進黃線的格子、碰撞跟著門 ----
// Nick 2026-10-07：「越野車專屬位」；每台越野車（沒有輕量車的大車）有自己的一格，照價錢排（baySpot）
const obDoor = { drv: null, walk: null }; // 門的碰撞現在是開的還是關的（開車的、走路的各一套；null＝下一格重給）
const OB_OPEN = { label: '開鐵捲門', icon: 'door', onClick: () => openOrbay() };
function openOrbay() {
  if (!OB || OB.door.t > 0 || OB.door.moving) return;
  OB.door.open(calm ? 1.2 : 2.2); drv?.setAction(null);
}
// 開到（或走到）越野車車庫門口（裡外各 3.4 公尺）、門關著：「開鐵捲門」
function orbayAct(t) {
  if (!OB || OB.door.t > 0 || OB.door.moving) return null;
  return inBox(OB.zones.door, t.x, t.z) ? OB_OPEN : null;
}
// 停進黃線的格子（只有越野車：有輕量車的一般車停車庫的升降機，不佔這裡）：在格子裡面、車身正、那一格還空著 → 差一點點會自己開正再下車
function orbaySpot(t) {
  if (!OB || liftOK(cur)) return null;
  for (let i = 0; i < OB.bays.length; i++) {
    const b = OB.bays[i];
    const dx = t.x - b.x, dz = t.z - b.z, ch = Math.cos(b.heading), sh = Math.sin(b.heading); // 第 10 批：越野車車庫轉過去了：照那一格的方向算
    if (Math.abs(dx * ch - dz * sh) > 2.4 || Math.abs(dx * sh + dz * ch) > 1.3) continue; // 往裡面 ±2.4、左右 ±1.3 公尺
    const h = wrapPi(t.heading - b.heading), rev = Math.abs(h) > Math.PI / 2; // 車頭朝裡面、朝門口都可以
    if (Math.abs(wrapPi(h - (rev ? Math.PI : 0))) > 0.5) continue; // 歪太多（橫著停）不算
    if (bayTaken(i, cur)) continue; // 那一格已經有別台了
    return { x: b.x, z: b.z, heading: t.heading + wrapPi(b.heading + (rev ? Math.PI : 0) - t.heading), rev, bay: i };
  }
  return null;
}
// 每一格（走路的時候也要）：門的碰撞跟著門（開車開到 0.9 才不擋車、走路 0.55 就過得去）；人或車離門 30 公尺以上、門下面沒停車 → 遙控器關門
function orbayStep() {
  if (!OB) return;
  const dOpen = OB.door.t >= 0.9;
  if (drv && dOpen !== obDoor.drv) { drv.removeColliders('orbay'); drv.addColliders(OB.doorCols(dOpen), 'orbay'); obDoor.drv = dOpen; }
  const wOpen = indoor ? null : OB.door.t >= 0.55; // 在房子裡面（interiors.js）：這道門先拿掉
  if (walker && wOpen !== obDoor.walk) { walker.removeColliders('orbay'); if (wOpen !== null) walker.addColliders(OB.doorCols(wOpen), 'orbay'); obDoor.walk = wOpen; }
  if (OB.door.t !== 1 || OB.door.moving || !tripPose) return;
  const onFoot = !!walker && walker.mode !== 'off', t = onFoot ? walker.telemetry() : drv ? drv.telemetry() : null; if (!t) return; // 換車中（載入）先不管
  const D = OB.zones.door; if (Math.hypot(t.x - D.x, t.z - D.z) <= 30) return;
  for (const k of GAME.owned) {
    const q = tripPose[k]; if (!q || (k === tripFull && !onFoot)) continue; // 開著的那台就是你
    if (inBox(D, q.x, q.z, 2.6)) return; // 車停在門下面：不關
  }
  OB.door.close(calm ? 1 : 1.8);
}

// ---- 改車廠、車店：自己開進去，停在「改車區／買車區」就打開（開慢一點經過不會開）----
function bayAct(t) {
  if (orRace) return null; // 第 4 批：越野賽比賽中不進車行
  for (const name of ['shop', 'dealer', 'odealer']) { // 第 4 批：越野車行（越野車場）
    const P = VIL.places[name]; if (!P?.bay) continue;
    if (bayLock[name]) { if (!inBox(P.bay, t.x, t.z, 2)) bayLock[name] = false; continue; }
    if (!inBox(P.bay, t.x, t.z)) continue;
    if (BORROW_K) { bayLock[name] = true; drv.toast('借來的車不能改裝，也不能在這裡買車', 2400); continue; } // 第 19 批
    const go = name === 'shop' ? intoShop : () => intoDealer(name);
    if (Math.abs(t.v) < 1.2) { go(); return null; }
    return { label: name === 'shop' ? '停在這裡改車' : '停在這裡看車', icon: 'hand', onClick: go };
  }
  return null;
}
// ---- 第 77 批（Nick 2026-11-08「改車廠裡要有一個馬力機 可以自己把車開上去 車就跟原本一樣快 換檔啥的都一樣 只是在原地 旁邊要有一個螢幕顯示剛的車速跟馬力曲線圖」）：馬力機 ----
//   阿輝改車廠東邊的門開進去＝馬力機（village.js places.shop.dyno：台子 pad、綁好的位置 pose、螢幕 screen、下來的位置 off）
//   停在台子上「上馬力機」→ 自己開正、綁在滾筒上（drive.setDyno：車不動、輪子照速度轉、油門／煞車／換檔照舊，方向盤不算）
//   滾筒（4 支，一個 InstancedMesh，照這台車的兩個軸擺、跟著車速轉）＋兩條槽；牆前面的大螢幕＝canvas 貼圖（3 格畫一次）：車速、轉速、檔位、輪上馬力，
//   曲線：這一趟每個轉速（分 48 格）跑過最大的輪上馬力（橘）、算出來的扭力（藍）、上次這台車的（灰虛線；存檔 best.dyno[車] = { hp, rpm, kmh, c[48] }）
//   「下馬力機」→ 放開、記下來、自己倒車退到門口（places.shop.dyno.off）；多 3 個 draw call（螢幕、滾筒、槽）
const DYNO = { on: false, grp: null, cv: null, ctx: null, tex: null, roll: null, slot: null, ax: [1.3, -1.3], w: 1.6, ang: 0, bins: null, peak: 0, peakX: 0, kmh: 0, fr: 0, drv: null, key: null, dirty: true };
const DY_N = 48, DY_R = 0.16; // 轉速 0～紅線分幾格；滾筒半徑
const DYM = new THREE.Matrix4(), DYQ = new THREE.Quaternion(), DYP = new THREE.Vector3(), DYS = new THREE.Vector3(1, 1, 1), DYZ = new THREE.Vector3(0, 0, 1);
function dynoBuild() {
  const D = VIL.places.shop.dyno, g = new THREE.Group(); g.name = 'dyno';
  const cv = document.createElement('canvas'); cv.width = 768; cv.height = 432;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(D.screen.w, D.screen.h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); scr.name = 'dyno-screen';
  scr.position.set(D.screen.x, D.screen.y, D.screen.z); g.add(scr); // 朝 +z（南）：對著台子上的車
  const rg = new THREE.Group(); rg.position.set(D.pose.x, D.h || 0, D.pose.z); // 第 79 批：台子墊高了 rg.rotation.y = D.pose.heading; g.add(rg); // 本地 x＝車頭方向、z＝左右（跟 drive.js 的車一樣）
  const roll = new THREE.InstancedMesh(new THREE.CylinderGeometry(DY_R, DY_R, 1, 18).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x9aa0a8, metalness: 0.75, roughness: 0.35 }), 4); roll.name = 'dyno-rollers';
  const slot = new THREE.InstancedMesh(new THREE.BoxGeometry(0.8, 0.02, 1), new THREE.MeshStandardMaterial({ color: 0x15161a, roughness: 0.9 }), 2); slot.name = 'dyno-slots';
  roll.frustumCulled = false; slot.frustumCulled = false; rg.add(roll); rg.add(slot);
  Object.assign(DYNO, { grp: g, cv, ctx: cv.getContext('2d'), tex, roll, slot });
  dynoPlace([1.3, -1.3], 1.6); TR.scene.add(g); dynoDraw(null);
}
function dynoPlace(axles, width) { // 槽、滾筒擺到兩個軸下面（本地 x＝離車子中心多遠）；width＝左右多寬
  DYNO.ax = axles; DYNO.w = width;
  for (let i = 0; i < 2; i++) { DYM.compose(DYP.set(axles[i], 0.034, 0), DYQ.identity(), DYS.set(1, 1, width)); DYNO.slot.setMatrixAt(i, DYM); }
  DYNO.slot.instanceMatrix.needsUpdate = true; dynoSpin(0);
}
function dynoSpin(ds) { // 滾筒跟著輪子轉：每個輪子前後各一支（輪胎卡在兩支中間，上面不會穿進輪胎）；車往前＝滾筒上面往後
  DYNO.ang += ds / DY_R; DYQ.setFromAxisAngle(DYZ, DYNO.ang); DYS.set(1, 1, DYNO.w - 0.1);
  for (let i = 0; i < 4; i++) { DYM.compose(DYP.set(DYNO.ax[i >> 1] + (i & 1 ? 0.24 : -0.24), -0.08, 0), DYQ, DYS); DYNO.roll.setMatrixAt(i, DYM); }
  DYNO.roll.instanceMatrix.needsUpdate = true;
}
function dynoAct(t) {
  const D = VIL.places.shop?.dyno; if (!D) return null;
  if (DYNO.on) return { label: '下馬力機', icon: 'hand', onClick: dynoOff };
  if (bayLock.dyno) { if (!inBox(D.pad, t.x, t.z, 3)) bayLock.dyno = false; return null; } // 下來以後要先開出去，再開上來才會再問
  if (!inBox(D.pad, t.x, t.z, 0.5) || Math.abs(t.v) > 6) return null;
  if (BORROW_K) { bayLock.dyno = true; drv.toast('借來的車不能上馬力機', 2400); return null; }
  return { label: '上馬力機', icon: 'hand', onClick: dynoOn };
}
function dynoOn() {
  const D = VIL.places.shop.dyno; if (!drv || DYNO.on) return;
  bayLock.dyno = true; drv.setAction(null);
  drv.parkAt(D.pose, () => {
    if (!DRIVE.on || !drv) return;
    drv.setDyno(D.pose); DYNO.on = true; DYNO.drv = drv; DYNO.bins = new Float32Array(DY_N); DYNO.peak = DYNO.peakX = DYNO.kmh = 0; DYNO.key = cur; DYNO.dirty = true;
    const hubs = tripS.wheels.map((w) => w.parent.position), xs = [...new Set(hubs.map((p) => +p.x.toFixed(2)))].sort((a, b) => b - a), wd = Math.max(...hubs.map((p) => Math.abs(p.z))); // 這台車的兩個軸在哪裡、多寬（摩托車兩個看不到的輪子位置重疊：Set）
    dynoPlace(xs.length >= 2 ? [xs[0], xs[xs.length - 1]] : [1.3, -1.3], Math.max(1.0, wd * 2 + 0.5));
    drv.toast('綁好了！踩油門、換檔，看前面的螢幕', 3200);
  });
}
function dynoOff() {
  if (!DYNO.on) return; const D = VIL.places.shop.dyno, red = drv?.telemetry().redline || PERF[cur]?.red || 8000;
  DYNO.on = false; if (drv) drv.setDyno(null);
  if (DYNO.peak > 20 && !BORROW_K) { GAME.best.dyno = GAME.best.dyno || {}; GAME.best.dyno[cur] = { hp: Math.round(DYNO.peak), rpm: Math.round((DYNO.peakX * red) / 100) * 100, kmh: Math.round(DYNO.kmh), c: Array.from(DYNO.bins, (v) => Math.round(v)) }; save(true); }
  const peak = DYNO.peak; DYNO.bins = null; DYNO.peak = 0; DYNO.dirty = true; dynoDraw(null); bayLock.dyno = true; // 螢幕換成「上次」的灰線（剛跑的這一趟）
  if (drv) { drv.setAction(null); drv.parkAt(D.off, () => { if (DRIVE.on && drv) drv.toast(peak > 20 ? `最大 ${Math.round(peak)} 匹（輪上）：記下來了，下次來比` : '下來了', 2800); }); }
}
function dynoStep(dt) {
  if (!DYNO.grp) { if (VIL?.places?.shop?.dyno) dynoBuild(); else return; }
  if (DYNO.on && (DYNO.drv !== drv || !DRIVE.on)) { DYNO.on = false; DYNO.drv = null; DYNO.dirty = true; } // 沒按「下馬力機」就換車、回車庫了：放開
  if (!DYNO.on) { if (DYNO.dirty || DYNO.key !== cur) dynoDraw(null); return; }
  const t = drv.telemetry();
  if (t.whp > 0) { const i = Math.min(DY_N - 1, Math.max(0, Math.floor(t.whpX * DY_N))); if (t.whp > DYNO.bins[i]) DYNO.bins[i] = t.whp; if (t.whp > DYNO.peak) { DYNO.peak = t.whp; DYNO.peakX = t.whpX; } }
  if (t.kmh > DYNO.kmh) DYNO.kmh = t.kmh;
  dynoSpin(t.v * dt);
  if (++DYNO.fr % 3 === 0) dynoDraw(t);
}
function dynoDraw(t) { // 螢幕（768×432）：上面一條（店名、車名）、數字（車速、轉速、檔位、輪上馬力）、曲線圖（橫軸轉速、左邊馬力、右邊扭力）
  const g = DYNO.ctx, W = 768, H = 432, red = (t && t.redline) || PERF[cur]?.red || 8000, last = GAME.best?.dyno?.[cur], name = CARS[cur]?.btn?.[0] || cur;
  DYNO.dirty = false; DYNO.key = cur;
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#0b0f16'; g.fillRect(0, 0, W, H); g.fillStyle = '#141a24'; g.fillRect(0, 0, W, 54);
  g.textBaseline = 'middle'; g.fillStyle = '#FF6A1F'; g.font = 'bold 26px sans-serif'; g.textAlign = 'left'; g.fillText('阿輝改車廠 · 馬力機', 20, 27);
  g.fillStyle = '#e6e9ef'; g.textAlign = 'right'; g.fillText(name, W - 20, 27);
  const tile = (x, label, val, unit) => { g.textAlign = 'left'; g.fillStyle = '#8b95a5'; g.font = '19px sans-serif'; g.fillText(label, x, 78); g.fillStyle = '#ffffff'; g.font = 'bold 52px sans-serif'; g.fillText(val, x, 118); if (unit) { const w = g.measureText(val).width; g.fillStyle = '#8b95a5'; g.font = '19px sans-serif'; g.fillText(unit, x + w + 8, 128); } };
  if (t) {
    const gear = t.stalled ? '熄' : t.mt ? (t.mgear === 0 ? 'N' : t.mgear < 0 ? 'R' : String(t.mgear)) : t.gear < 0 ? 'R' : String(t.gear);
    tile(20, '車速', String(Math.round(t.kmh)), 'km/h'); tile(240, '轉速', String(Math.round((t.rpm * red) / 100) * 100), 'rpm'); tile(455, '檔位', gear, ''); tile(560, '輪上馬力', String(Math.round(t.whp)), 'hp');
  } else { g.fillStyle = '#e6e9ef'; g.font = 'bold 36px sans-serif'; g.textAlign = 'left'; g.fillText('把車開上台子，按「上馬力機」', 20, 104); }
  const x0 = 64, x1 = W - 64, y0 = 398, y1 = 170, ymax = Math.max(50, Math.ceil(Math.max(hpOf(cur) * 0.95, DYNO.peak * 1.05, last ? last.hp * 1.05 : 0) / 50) * 50);
  const px = (x) => x0 + (x1 - x0) * x, py = (v) => y0 - (y0 - y1) * Math.min(1, v / ymax);
  let tq = null, tmax = 100;
  if (DYNO.bins && DYNO.peak > 0) { tq = new Float32Array(DY_N); for (let i = 0; i < DY_N; i++) { const rpm = ((i + 0.5) / DY_N) * red; tq[i] = (DYNO.bins[i] * 745.7) / ((rpm * 2 * Math.PI) / 60); } tmax = Math.max(100, Math.ceil(Math.max(...tq) / 50) * 50); }
  g.strokeStyle = '#243040'; g.lineWidth = 1; g.fillStyle = '#6b7687'; g.font = '15px sans-serif'; g.textAlign = 'center';
  for (let r = 0; r <= red; r += 1000) { const x = px(r / red); g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y1); g.stroke(); g.fillText(r / 1000 + 'k', x, y0 + 16); }
  for (let k = 0; k <= 4; k++) { const y = py((ymax * k) / 4); g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); g.textAlign = 'right'; g.fillStyle = '#FF6A1F'; g.fillText(String(Math.round((ymax * k) / 4)), x0 - 8, y); if (tq) { g.textAlign = 'left'; g.fillStyle = '#3ec5ff'; g.fillText(String(Math.round((tmax * k) / 4)), x1 + 8, y); } }
  g.fillStyle = '#6b7687'; g.textAlign = 'center'; g.fillText('轉速 rpm', (x0 + x1) / 2, H - 10);
  const line = (arr, col, w, dash, scale) => { g.strokeStyle = col; g.lineWidth = w; g.setLineDash(dash); g.beginPath(); let pen = false; for (let i = 0; i < DY_N; i++) { const v = arr[i] * scale; if (!(v > 0)) { pen = false; continue; } const x = px((i + 0.5) / DY_N), y = py(v); if (pen) g.lineTo(x, y); else g.moveTo(x, y); pen = true; } g.stroke(); g.setLineDash([]); };
  if (last && last.c) line(last.c, '#6b7280', 3, [9, 7], 1);
  if (tq) { line(tq, '#3ec5ff', 2.5, [], ymax / tmax); line(DYNO.bins, '#FF6A1F', 4, [], 1); }
  g.font = 'bold 19px sans-serif'; g.textAlign = 'left';
  if (DYNO.bins && DYNO.peak > 0) { g.fillStyle = '#FF6A1F'; g.fillText(`最大 ${Math.round(DYNO.peak)} hp @ ${Math.round((DYNO.peakX * red) / 100) * 100} rpm`, x0, y1 - 16); }
  if (last) { g.fillStyle = '#9aa3b2'; g.textAlign = 'right'; g.fillText(`上次 ${last.hp} hp @ ${last.rpm} rpm`, x1, y1 - 16); }
  g.font = '14px sans-serif'; g.textAlign = 'left'; g.fillStyle = '#FF6A1F'; g.fillText('— 馬力 hp', x0 + 8, y1 + 14); g.fillStyle = '#3ec5ff'; g.fillText('— 扭力 Nm', x0 + 98, y1 + 14); g.fillStyle = '#9aa3b2'; g.fillText('- - 上次', x0 + 190, y1 + 14);
  DYNO.tex.needsUpdate = true;
}
function panelOpen(el) {
  dvoice?.dispose(); dvoice = null; // 停好熄火（開走的時候再發動：剛裝的排氣、渦輪聽得到）
  document.body.classList.add('shopping'); driveBar.hidden = true; el.hidden = false;
  panelCam = drv.cameraMode; drv.setCameraMode('none'); // 畫面變矮變寬：鏡頭自己擺（開車暫停了不會跟著改視角）
  dcam.near = 0.1; dcam.fov = 50; dcam.updateProjectionMatrix();
  requestAnimationFrame(() => stage.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' })); // 畫面變矮了：畫面、下面的東西一起看得到
}
function panelClose() { document.body.classList.remove('shopping'); shopEl.hidden = true; dealerEl.hidden = true; camGo = null; }
// 鏡頭擺到 to、看 look（T 秒慢慢移過去；0＝直接跳過去）
function camTo(to, look, T) {
  if (!T || calm) { camGo = null; dcam.position.copy(to); camAt.copy(look); dcam.lookAt(camAt); return; }
  camGo = { p0: dcam.position.clone(), p1: to, a0: camAt.clone(), a1: look, t: 0, T };
}
// 從停好的地方看過去：前面偏右（f 往前、r 往右幾公尺），看車子中間
function viewCar(p, f, r, y, T) {
  const c = Math.cos(p.heading || 0), s = Math.sin(p.heading || 0);
  camTo(new THREE.Vector3(p.x + f * c + r * s, y, p.z - f * s + r * c), new THREE.Vector3(p.x, 0.62, p.z), T);
}
// 村子給的鏡頭（改車廠、車店展示間）：{ pos, look, fov }
function viewPlace(v, T) { dcam.fov = v.fov || 50; dcam.updateProjectionMatrix(); camTo(new THREE.Vector3(...v.pos), new THREE.Vector3(...v.look), T); }
// 開走：停在哪裡就從哪裡自己開出去（不會傳送）；裝了零件馬力變了，開車的重新做一個
function driveOff(lock, dest) {
  if (!DRIVE.on) return;
  engineAudio.resume(); panelClose(); driveBar.hidden = false;
  const t = drv.telemetry();
  drv.dispose(); makeDrv({ x: t.x, z: t.z, heading: t.heading });
  drv.setCameraMode(panelCam === 'eye' ? 'eye' : 'chase');
  bayLock[lock] = true; setDest(dest);
  stage.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
}

// 改車廠：停進改車區 → 下面打開改車廠（引擎零件、輪胎）→「開走」從出口開出去
function intoShop() {
  bayLock.shop = true; drv.setAction(null);
  drv.parkAt(VIL.places.shop.park, () => { if (!DRIVE.on) return; drv.pause(); openShop(); });
}
function openShop() {
  panelOpen(shopEl);
  if (VIL.places.shop.view) viewPlace(VIL.places.shop.view); else viewCar(VIL.places.shop.park, 5.2, 3.4, 1.8); // 改車區旁邊看車子，改車廠的裡面在後面
  say(true, GAME.money > 0 ? '想裝什麼？按一下看價錢，再按一次就裝上去' : '你現在沒有錢：先開去賽車場比賽贏獎金，再回來買');
  renderWallet(); shopItems();
}
$('shopGo').addEventListener('click', () => { if (!shopEl.hidden) driveOff('shop', canBuy() ? 'dealer' : 'track'); });

// 車店：停進買車區 → 下面是還沒買的車（按一下鏡頭移過去看那台）→ 買了新車停到店門口，開它回家
let dealerSel = null, buying = false;
function intoDealer(at = 'dealer') {
  dealerAt = at; bayLock[at] = true; drv.setAction(null); // 第 4 批：阿財車行／越野車行
  drv.parkAt(VIL.places[at].park, () => { if (!DRIVE.on) return; drv.pause(); openDealer(); });
}
function openDealer() {
  panelOpen(dealerEl); $('dealerName').textContent = dealerName(); // 第 4 批：阿財車行／越野車行
  const list = forSale();
  dealerSel = list.includes(dealerSel) ? dealerSel : list.find((k) => GAME.money >= PERF[k].price) || list[0] || null;
  $('dealerMsg').textContent = !list.length ? '車都買齊了！你的車都停在車庫' : GAME.money < PERF[list[0]].price ? '錢還不夠：先開去賽車場比賽贏獎金' : '按一下看那台車，買了自己開回家';
  renderWallet(); renderDealer();
  dcam.fov = 60; dcam.updateProjectionMatrix(); lookAtCar(dealerSel, 0); // 先看選好的那台（畫面變寬變矮了，整間看車子太小），按了別台再移過去
}
function lookAtCar(k, T = 0.8) {
  const D = VIL.places[dealerAt], n = D.display.length; let i = forSale().indexOf(k);
  if (dealerAt === 'dealer' && i >= 0) { const o = Math.floor(i / n) * n; if (o !== padOff) { padOff = o; arrangeCars(); } i -= padOff; } // 2026-10-17：車比 6 個轉盤多
  if (dealerAt === 'odealer') i = oDisp.findIndex((o, j) => oWant(j) === k); // 第 48 批：大車在門口的大圓台、普通大小的在車行裡面
  const pad = D.display[i];
  if (!pad) { viewCar(D.park, 5.2, 3.4, 1.8, T); return; }
  // 從那台車往展示間的鏡頭那邊（門口）退 5.5 公尺、高 1.6 公尺看過去：鏡頭一定在展示間裡面、中間沒有別台車
  const v = D.view?.pos || [pad.x + 5, 0, pad.z + 5], dx = v[0] - pad.x, dz = v[2] - pad.z, l = Math.hypot(dx, dz) || 1;
  const big = !!PERF[k]?.big, r = big ? 9.5 : 5.5, y0 = big ? pad.y || 0 : 0; // 第 4 批：大車（怪獸卡車）退 9.5 公尺、高 3.2 公尺（越野車行的大圓台比較高）
  camTo(new THREE.Vector3(pad.x + (dx / l) * r, y0 + (big ? 3.2 : 1.6), pad.z + (dz / l) * r), new THREE.Vector3(pad.x, y0 + (big ? 1.5 : 0.55), pad.z), T);
}
function renderDealer() {
  const el = $('dealerCars'), list = forSale();
  el.replaceChildren();
  for (const k of list) {
    const P = PERF[k], b = document.createElement('button');
    b.type = 'button'; b.className = 'part ' + (k === dealerSel ? 'sel ' : '') + (GAME.money >= P.price ? 'can' : 'cant'); b.setAttribute('aria-pressed', String(k === dealerSel));
    const t = document.createElement('b'), d = document.createElement('span'), h = document.createElement('span'), p = document.createElement('span');
    t.textContent = CARS[k].btn[0]; h.className = 'hp'; h.textContent = `${P.hp.toLocaleString('en-US')} 匹`;
    d.className = 'd'; d.textContent = `${CARS[k].name} · 極速 ${P.vmax} km/h`; p.className = 'p'; p.textContent = money(P.price);
    b.append(t, h, d, p);
    b.addEventListener('click', () => { if (buying) return; dealerSel = k; renderDealer(); lookAtCar(k); });
    el.append(b);
  }
  buyCtaD();
}
const dBuy = $('dealerBuy'), dBuyHead = $('dealerBuyHead'), dBuyNote = $('dealerBuyNote');
function buyCtaD() {
  clearTimeout(buyCtaD.t); dBuy.classList.remove('armed');
  dBuy.hidden = !dealerSel; if (!dealerSel) return;
  const P = PERF[dealerSel], lack = P.price - GAME.money;
  dBuy.disabled = lack > 0 || buying;
  dBuyHead.textContent = lack > 0 ? `還差 ${money(lack)}` : `買 ${CARS[dealerSel].btn[0]} · NT$ ${money(P.price)}`;
  dBuyNote.textContent = lack > 0 ? `這台要 NT$ ${money(P.price)}，去賽車場比賽贏錢` : `買了還剩 NT$ ${money(GAME.money - P.price)}，自己開回家`;
}
dBuy.addEventListener('click', async () => {
  const k = dealerSel;
  if (!k || buying || GAME.owned.has(k) || GAME.money < PERF[k].price || dealerEl.hidden) return;
  if (!dBuy.classList.contains('armed')) { // 按兩次才買（免得按錯）
    dBuy.classList.add('armed'); dBuyHead.textContent = `確定要買 ${CARS[k].btn[0]}？再按一次`;
    clearTimeout(buyCtaD.t); buyCtaD.t = setTimeout(buyCtaD, 3500); return;
  }
  clearTimeout(buyCtaD.t); buying = true; buyCtaD();
  dBuyHead.textContent = '車子開出來中⋯'; $('dealerMsg').textContent = `${CARS[k].btn[0]} 開到店門口中⋯`;
  let car = null;
  try { car = await loadCar(k); } catch (e) { console.error(e); }
  buying = false;
  if (!car) { $('dealerMsg').textContent = '車子沒開出來，再按一次試試'; buyCtaD(); return; }
  if (!DRIVE.on || dealerEl.hidden || GAME.owned.has(k) || GAME.money < PERF[k].price) { disposeCar(car); buyCtaD(); return; } // 等的時候離開了
  GAME.money -= PERF[k].price; GAME.owned.add(k); save(true);
  swapTripCar(k, car);
});
// 換開新車：舊的那台車行幫你送回車庫（停在圓塔樓上空的格子，輕量車），新車停在店門口，開它回家
function swapTripCar(k, car) {
  const old = tripS, oldKey = cur, oldName = CARS[cur].btn[0];
  panelClose(); driveBar.hidden = false;
  engOff(oldKey); drv.dispose(); drv = null; dvoice?.dispose(); dvoice = null; // 第 98 批：送回去的那台熄火
  old?.dmg?.clearDebris(); // 掉在村子裡的零件、煙收掉
  stowFull(old); tripFull = null; // 車庫頁那邊留著（還在 built 裡：車庫頁切回來不用再載）；送回去的是輕量車
  const where = deliver(oldKey, oldName);
  if (built[k]) dispose(k);
  built[k] = car; scene.add(car.car);
  keepRecent(k);
  cur = k; S = car; tripS = car; save(true);
  tripBox = fullBox(car);
  makeDrv(VIL.places[dealerAt].exit); // 第 4 批：阿財車行／越野車行門口
  drv.setCameraMode(panelCam === 'eye' ? 'eye' : 'chase');
  bayLock[dealerAt] = true; setDest(dealerAt === 'odealer' ? 'orace' : 'garage'); // 第 4 批：越野車行買的越野車：先帶你去起跑區比越野賽
  engineAudio.resume(); renderWallet(); refreshCarBtns();
  const d = drv; d.toast(dealerAt === 'odealer' ? `買到 ${CARS[k].btn[0]} 了！開去起跑區比越野賽` : `買到 ${CARS[k].btn[0]} 了！開回家停進車庫`, 3000); // 第 4 批
  setTimeout(() => { if (drv === d) d.toast(where, 3000); }, 3200);
  stage.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
}
// 車行把舊的那台送回車庫：停到樓上空的格子（二樓先，再來 B1、B2；你在車店看不到）；37 格都滿了停一樓大廳；回傳要說的話
function deliver(k, name) {
  if (!liftOK(k)) { // 第 6 批：越野車不停圓塔：送回越野車車庫自己的格子（格子不夠、沒有輕量車的：車庫頁選它才看得到）
    const p = baySpot(k); if (p) tripPose[k] = p; else delete tripPose[k];
    liftChanged(); keepPark();
    return p ? `${name} 車行幫你開回家了：停在越野車車庫` : `${name} 車行幫你開回車庫了（車庫頁選它就看得到）`;
  }
  const i = TWR.indexOf(k) >= 0 ? TWR.indexOf(k) : twFree(TWR);
  if (i >= 0) { TWR[i] = k; tripPose[k] = towerPose(i); liftChanged(); keepPark(); return `${name} 車行幫你送回車庫了：停在 ${towerFlTxt(TOWER_BAYS[i].f)} ${TOWER_BAYS[i].i + 1} 號`; }
  tripPose[k] = { ...garWorld({ x: -6.5, z: 4, heading: Math.PI / 2 }), f: 0 }; liftChanged(); keepPark();
  return `車庫滿了：${name} 先停在一樓大廳`;
}
$('dealerGo').addEventListener('click', () => { if (!dealerEl.hidden && !buying) driveOff(dealerAt, dealerAt === 'odealer' ? 'orace' : 'circuit'); }); // 第 4 批：越野車行開走 → 起跑區

// ---- 賽道：開進起跑區（慢一點）自己停到起跑線，交給比賽（race.src.js）；比完開回村子 ----
function trackStep(t) {
  if (snooze.track || t.auto || !inBox(VIL.places.track.zone, t.x, t.z)) { home.slow = false; return; }
  if (BORROW_K) { snooze.track = true; drv.toast('借來的車不能比直線加速', 2400); return; } // 第 19 批
  if (Math.abs(t.v) > 22) { if (!home.slow) { home.slow = true; drv.toast('開慢一點，才停得進起跑線'); } return; }
  drv.toast('直線加速：自己停到起跑線'); snooze.track = true;
  drv.parkAt(VIL.places.track.start, toRace);
}
function toRace() {
  if (!DRIVE.on) return;
  dvoice?.dispose(); dvoice = null; // 比賽有自己的兩個聲音
  stopLiftSnd();
  tripS?.dmg?.clearDebris(); // 掉在村子裡的零件、煙、嘶嘶聲收掉（車子還是凹的）
  drv.release(); // 車子放回原點、不轉、輪子歸零（carSize、putCar 要）
  DRIVE.on = false; ambOff(); pxStep(); document.body.classList.remove('driving'); bodyWalking(false); driveBar.hidden = true; VIL.hills?.update(0, null); // 第 27 批：隧道裡面暗下來的光調回來
  townFog(false); npcShow(false); police?.setEnabled(false); bodyFlag('wanted', false); // 第 3 批：比賽的時候警察藏起來（星星留著）
  petTripEnd(); // 第 95 批
  enterRace(); // 賽道已經蓋好了：不用等，這一行就進去了
  if (!RACE.on) resumeDrive(VIL.places.track.spawn, 'garage'); // 進不去（不會發生）：接著開
}
function resumeDrive(pose, dest) {
  DRIVE.on = true; controls.enabled = false;
  document.body.classList.add('driving'); driveBar.hidden = false;
  townFog(true); npcShow(true); police?.setEnabled(true);
  // 比賽可能贏了錢：開車的重新做（馬力照現在的零件），車子停在起跑區外面
  drv.dispose(); makeDrv(pose); setDest(dest);
  petTripStart(); // 第 95 批：比賽完：寵物回來
  lastD = performance.now();
  stage.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
}
function backToVillage() {
  if (!RACE.on) return;
  if (!trip || !drv) { exitRace(); return; }
  engineAudio.resume();
  exitRace(true); // 比賽收掉（對手的車、兩個聲音），車子留在賽道的場景
  snooze.track = true; // 剛從起跑區出來：離開 30 公尺以前開回去不會又去比賽
  resumeDrive(VIL.places.track.spawn, canShop() ? 'shop' : canBuy() ? 'dealer' : 'garage');
}
$('raceBack').addEventListener('click', backToVillage);

// ==== 第 4 批：越野車場（offroad.js）：賽道南邊，自己開過去 ====
// Nick 2026-09-28 05:37「還有越野車場可以買越野車去開比賽」、07:34「越野車很多台一樣可以買回車庫可自訂外觀 改引擎」
//   越野車行：停進買車區 → 跟阿財車行同一個面板（dealerAt＝'odealer'：只擺越野車）→ 買了停在車行門口，開它回家（原本那台車行幫你送回車庫）
//   展示台上還沒買的越野車：有輕量車就擺輕量車（跟阿財車行一樣：載得快、畫得少；怪獸卡車有了），沒有才擺完整的車；開到越野車場附近（260 公尺）才載、離遠了不畫；買走了收掉
//   越野賽：開進起跑區（慢一點）自己停到起跑位置 → 倒數 → 跑完 → 贏了拿獎金（GAME.money）、記在 GAME.wins['or:<比賽 id>']（不算車庫的獎盃）
//     開進起跑區就是還沒贏過的第一場（三場都贏了就一直是冠軍賽）；「再比一次」同一場；比賽中開出越野車場、「放棄比賽」、「直接回車庫」都會收掉
let orRace = null; // 越野賽（createOffroadRace）
// 越野車行的展示位（VIL.places.odealer.display）：[0] 門口的大圓台（大車：怪獸卡車）、[1] [2] [3] [4] 車行裡面（普通大小的越野車；第 48 批：吉普車；第 51 批：小越野車；第 53 批：皮卡；第 56 批：沙灘車）
//   oDisp[i]＝擺著的車 { k, S, box }；oLoading[i]＝載入中；oWant(i)＝那個位子要擺哪台（還沒買的，便宜的在前面）
const oDisp = [null, null, null, null, null], oLoading = [false, false, false, false, false];
const oWant = (i) => { const s = saleOf('odealer').filter((k) => !!PERF[k].big === !i); return (i ? s[i - 1] : s[0]) || null; };
const orLevel = () => { const i = OFFROAD_RACES.findIndex((r) => !(GAME.wins['or:' + r.id] > 0)); return i < 0 ? OFFROAD_RACES.length - 1 : i; };
// 落地（drive.js 的 onLand）：飛久了說一聲；落地太用力手機震一下
function orLand(e) {
  if (!drv || !e || e.air < 0.6) return;
  drv.toast(e.hard ? `落地太用力了！（${e.speed.toFixed(1)} m/s）` : `飛了 ${e.air.toFixed(1)} 秒！`, 1400);
  if (e.hard) bump(8);
}
// 每一格（driveStep）：展示台的車、起跑區
function orStep(t) {
  oTick(t);
  const P = VIL.places.orace; if (!P?.zone) return;
  if (snooze.orace && !inBox(P.zone, t.x, t.z, 15)) snooze.orace = false; // 開出起跑區 15 公尺才會再比
  if (orRace || snooze.orace || t.auto || !inBox(P.zone, t.x, t.z)) { home.oslow = false; return; }
  if (Math.abs(t.v) > 12) { if (!home.oslow) { home.oslow = true; drv.toast('開慢一點，才停得進起跑位置'); } return; }
  snooze.orace = true;
  const lv = orLevel();
  drv.toast(`${OFFROAD_RACES[lv].name}：自己停到起跑位置`, 1800);
  orPark(lv);
}
function orPark(lv) { // 自己停到第一個起跑位置 → 開始比賽
  const g = VIL.offroad.grid[0];
  drv.setAction(null);
  drv.parkAt({ x: g.x, z: g.z, heading: 0 }, () => orStart(lv));
}
function orStart(lv) {
  if (!DRIVE.on || !drv || orRace) return;
  const d = drv;
  d.toast('', 0); // 倒數的大數字跟提示在同一個地方：「自己停到起跑位置」先收掉
  orRace = createOffroadRace({ world: VIL, scene: TR.scene, drive: d, level: lv, hudParent: stage, createRide, calm,
    onFinish: (r) => {
      if (r.won) { GAME.money += r.prize; GAME.wins['or:' + r.id] = (GAME.wins['or:' + r.id] || 0) + 1; save(true); renderWallet(); }
      const nx = OFFROAD_RACES[r.level + 1];
      return { lines: r.won ? [`獎金 +${money(r.prize)}`, nx ? `下一場：${nx.name}（獎金 ${money(nx.prize)}）` : '三場越野賽都贏了！'] : ['再練練看！越野車在泥巴、石頭上快很多'] };
    },
    onDone: ({ again }) => {
      orEnd();
      if (drv !== d || !DRIVE.on) return;
      if (again) orPark(lv);
      else setDest(saleOf('odealer').some((k) => GAME.money >= PERF[k].price) ? 'odealer' : 'garage');
    },
    onAbort: (why) => { if (drv === d) d.toast(why === 'left' ? '開出越野車場了：比賽取消' : '比賽取消了', 2000); setTimeout(orEnd, 0); },
  });
  document.body.classList.add('orracing'); // 比賽中「去哪裡」那一排收起來（跟著檢查點開；garage.css）
  polRace(true); // 第 3 批（b3-int）：比賽的時候警察藏起來、不算犯罪（星星留著）
}
function orEnd() { document.body.classList.remove('orracing'); if (orRace) { orRace.dispose(); orRace = null; polRace(false); } }
// 越野車行的展示位：還沒買的越野車（oWant）；開到附近才載（輕量車；沒有輕量車的才載完整的車），遠了不畫
const oFree = (S2) => { if (S2.lod) { S2.car.removeFromParent(); S2.lod.dispose(); } else disposeCar(S2); }; // 收掉展示台的車（輕量車／完整的車）
function oTick(t) {
  const D = VIL.places.odealer?.display; if (!D) return;
  for (let i = 0; i < D.length && i < oDisp.length; i++) {
    const pad = D[i], k = oWant(i), near = Math.hypot(t.x - pad.x, t.z - pad.z) < 260;
    if (oDisp[i] && oDisp[i].k !== k) oShow();
    if (!oDisp[i] && k && near && !oLoading[i]) {
      oLoading[i] = true;
      (LOD_CARS[k] ? LOD_CARS[k].load().then((sc) => { const l = buildLodCar(k, sc, CARS[k].state); return { car: l.car, lod: l }; }) : loadCar(k)).then((S2) => {
        oLoading[i] = false;
        if (!trip || !VIL || oDisp[i] || oWant(i) !== k) { oFree(S2); return; }
        const b = new THREE.Box3().setFromObject(S2.car); // 車子在原點、沒轉的時候量（碰撞用）
        S2.car.position.set(pad.x, pad.y || 0, pad.z); S2.car.rotation.set(0, pad.heading || 0, 0);
        if (S2.spec?.susp) S2.spec.susp(S2, [0, 0, 0, 0], 0, 0); // 怪獸卡車：懸吊擺好（輪子踩在台子上）
        VIL.group.add(S2.car);
        oDisp[i] = { k, S: S2, box: { cx: (b.min.x + b.max.x) / 2, cz: (b.min.z + b.max.z) / 2, hx: (b.max.x - b.min.x) / 2, hz: (b.max.z - b.min.z) / 2 } };
        oShow();
      }).catch((e) => { oLoading[i] = false; console.error(e); });
    }
    if (oDisp[i]) oDisp[i].S.car.visible = near;
  }
}
// 展示台的車：買走了就收掉；還在就放碰撞（開車的重新做了也要再放：arrangeCars 叫）
function oShow() {
  const box = [];
  oDisp.forEach((o, i) => {
    if (!o) return;
    if (!trip || !VIL || oWant(i) !== o.k) { oFree(o.S); oDisp[i] = null; return; }
    const pad = VIL.places.odealer.display[i], B = o.box, c = Math.cos(pad.heading || 0), s = Math.sin(pad.heading || 0);
    box.push({ t: 'box', x: pad.x + B.cx * c + B.cz * s, z: pad.z - B.cx * s + B.cz * c, hx: B.hx, hz: B.hz, rot: pad.heading || 0, h: 3 });
  });
  for (const w of [drv, walker]) if (w) { w.removeColliders('odisp'); if (box.length) w.addColliders(box, 'odisp'); } // 第 2 批的走路：展示台上的車也擋人
}
// 回車庫頁：越野賽、展示台的車收掉（下一趟再載）
function oLeave() { orEnd(); oDisp.forEach((o, i) => { if (o) { oFree(o.S); oDisp[i] = null; } }); walker?.removeColliders('odisp'); }

// ---- 回車庫頁：「直接回車庫」（不用開，一下就回去；開車、走路、睡覺、比賽、改車廠、車店都可以按）----
function goHome() {
  if (!trip || enterDrive.busy || buying) return;
  if (RACE.on) exitRace(); // 比賽收掉、車子放回車庫
  leaveDrive();
}
// 離開村子：開車的收掉（HUD、按鍵、影子、光柱、聲音）、走路的收起來，車子放回車庫頁的原點、不轉，車庫的鏡頭、場景回來
// 停在格子裡的記進存檔（下一趟還在）；最後開的那台（cur）到電梯圓台（它停的格子給原本停圓台那台）；停在外面的回到空的格子（normPark）
function leaveDrive() {
  if (!trip) return;
  netBorrowEnd('home'); netLendHome(); // 第 19 批：開借來的車回車庫頁＝還車；借給朋友的拿回來
  gvEnd('home'); // 第 23 批：在朋友家：塔搬回你家
  seatsEnd('home'); // 第 57 批：坐在別的位子、坐朋友的車、朋友坐我的車：收掉
  petTripEnd(); // 第 95 批：寵物、沙灘車收起來
  const P = tripPose && TWR ? { mid: padCars(0, null)[0] || null, tower: TWR.slice() } : null; // 第 21 批：坐電梯中的那幾台不在裡面（normPark 再找一格）
  trip = false; DRIVE.on = false; boarding = null; ambOff(); pxStep(); VIL?.hills?.update(0, null); // 第 27 批：隧道裡面暗下來的光調回來
  panelClose(); driveBar.hidden = true;
  document.body.classList.remove('driving'); bodyWalking(false);
  dvoice?.dispose(); dvoice = null;
  stopLiftSnd(); endSleep(); elEnd();
  if (doorFade) { doorFade = null; fadeEl.style.display = 'none'; }
  aptDown(); mrtDown(); // 第 60 批：在公寓的頂樓、陽台；第 78 批：在捷運站裡、車上
  if (indoor) leaveHouse(null); // 在房子裡面按「直接回車庫」：碰撞、門、鏡頭換回村子的，你搬回村子的場景
  ldDrop(true); // 第 65 批：外面開著門的那一棟收掉
  vdTrafficOff(); vdLotOff(); if (VDV) { VDV.st.on = VDV.st.high = false; } // 第 91 批：停車場近的車收回去；第 92 批：高架上的車收掉
  crushFx?.reset(); junkVer = -1; // 第 7 批（輾扁）：墊子清掉、輾扁的車收回車流的池子、表演場的垃圾車擺回來
  oLeave(); // 第 4 批：越野賽、越野車行展示台的車收掉
  ciLeave(); // 賽車場的比賽、選對手收掉
  nhLeave(); // 內湖：「地圖資料 © OpenStreetMap 貢獻者」收起來
  police?.clear(); police?.setEnabled(false); bodyFlag('wanted', false); bodyFlag('jailed', false); // 第 3 批（b3-int）：星星、警車、拘留室都清掉（回車庫頁）
  netRaceEnd(); netHideAll(); // 一起開車：朋友的車、人收起來（回車庫頁）
  drv?.dispose(); drv = null; home = null;
  riderOff(); // 第 56 批：沙灘車騎的人拿下來（車庫頁只有車）
  walker?.pause({ hide: true });
  npcShow(false);
  if (parkShadow) parkShadow.visible = false;
  for (const k of Object.keys(PFULL)) pfullOff(k, true); // 第 4 批：停在村子裡的完整的車（大車換開別台停的）收回車庫頁
  tripPose = null; tripFull = null; tripBox = null; TWR = null;
  if (P) GAME.park = P;
  if (GAR) GAR.door.t = 0;
  if (OB) OB.door.t = 0; // 第 6 批
  if (TR) townFog(false);
  const Sx = tripS; tripS = null;
  Sx?.dmg?.clearDebris(); // 掉在村子裡的零件、煙、嘶嘶聲收掉（車子還是凹的，改車廠修好才會好）
  if (Sx && Object.values(built).includes(Sx)) {
    scene.add(Sx.car); Sx.car.position.set(0, 0, 0); Sx.car.rotation.set(0, 0, 0); Sx.car.visible = Sx === S;
    Sx.wheels.forEach((w) => (w.rotation.z = 0)); Sx.cabin?.userData.setGauges(0.13, 0); Sx.cabin?.userData.setSteer?.(0);
  }
  controls.enabled = true; controls.update();
  showCar(cur); // 在車店買了新車、走去開了別台：車庫頁換成那台（名字、選項），其他的車停回格子（onCars → normPark 整理好再存）
  renderWallet(); refreshCarBtns();
  window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
}
for (const id of ['driveHome', 'raceHome', 'shopHome', 'dealerHome']) $(id).addEventListener('click', goHome);
driveOutBtn.addEventListener('click', enterDrive);

// ---- 路上的人和車（npc.js，第 2 批）：別人開的車（駕駛座坐著人）、騎機車的、村子裡走來走去的居民 ----
// 同時最多幾台車、幾個人（手機）：量的（桌機 Chromium，走路＋開車繞村子）update 一幀 車流＋居民平均約 0.2 毫秒（開車 0.13、走路 0.2；12 台 24 人也差不多），手機慢 3～5 倍；
//   貴的是畫：8 台 14 人畫面上多 10–60 個 draw call，12 台 24 人多到 90 個左右（路上也塞：開車的要一直等）→ 手機先用 8 台、14 人；
//   載入畫面先做好：車 0.35 秒（16 台：最多 8 台＋3 台備用＋機車）、人 0.08 秒（18 個）
//   車一台＝輕量車 4 個 draw call、2 萬多個三角形＋駕駛 1 個；人一個 2 個（身體＋腳下的影子）、約 4 千個三角形
//   visible：多遠以外的人不畫；animNear／animMid：多遠以內每一格動、隔一格動（再遠 4 格一次）
const NPC_MAX = { cars: 8, people: 14, visible: 110, animNear: 35, animMid: 70 };
// 第 86 批（Nick 2026-11-08「把很多的行人換成這三隻動物但撞到它們不會被抓」）：路上走的一半是動物（animals.js：小豬、粉紅、變色龍；一隻 2 個 draw call、5～15 千個三角形）
const NPC_ANIMALS = 0.5;
const NPC_SND = { ctx: () => engineAudio.context, get out() { return engineAudio.input; }, gain: 0.16, muted: () => engineAudio.muted }; // 喇叭：跟引擎聲同一條總輸出（音量、靜音）
const NPC_SIT = { speed: 0, state: 'sit' };
const npcRnd = ((s) => () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; })(20260929); // 駕駛的樣子（固定的亂數）
// 路上的車：駕駛座坐一個大人（手放方向盤；深色玻璃看進去看得到人）。眼睛對齊 cabin.js 的駕駛眼睛（車身座標：左駕、右駕照那台車）；只坐好一次，之後不用動
function withDriver(k, l) {
  const v = CABIN_VIEW[k]; if (!v || !l.body) return l;
  let L = randomLook(npcRnd); while (L.age === 'kid') L = randomLook(npcRnd);
  const C = buildCharacter(L, { shadow: false, state: 'sit' });
  C.update(0, { speed: 0, state: 'sit', hands: 'wheel' }); C.update(0.1, NPC_SIT);
  C.group.updateMatrixWorld(true);
  const e = C.eyes.getWorldPosition(new THREE.Vector3());
  C.group.position.set(v.eye[0] - e.x, v.eye[1] - e.y, v.eye[2] - e.z); l.body.add(C.group);
  const d0 = l.dispose; l.dispose = () => { C.group.removeFromParent(); C.dispose(); d0(); };
  l.driver = C;
  return l;
}
// 第一次出門（載入畫面）：路線圖、車流、居民；先做好放在池子裡（車的模型要下載：最多等 12 秒，沒好的之後一格做一台）
//   騎機車的人 npc.js 自己叫 buildCharacter(look, { shadow: false, state: 'sit' })、手握把手（hands 'bars'）；開車的人 withDriver（hands 'wheel'）
async function makeNpc() {
  const T0 = performance.now(), g = new THREE.Group(); g.name = 'npc'; g.visible = false; TR.scene.add(g);
  npcGraphs(VIL);
  const T1 = performance.now();
  const lod = { keys: Object.keys(LOD_CARS), load: (k) => LOD_CARS[k].load(), build: (k, sc, look) => withDriver(k, buildLodCar(k, sc, look)) };
  const traffic = createTraffic({ world: VIL, scene: g, lod, camera: dcam, max: NPC_MAX.cars, makeCharacter: buildCharacter, randomLook, sound: NPC_SND, onCarHit: npcCarHit, onCrush: npcCrush, fast: npcFast });
  const peds = createPedestrians({ world: VIL, scene: g, camera: dcam, max: NPC_MAX.people, visible: NPC_MAX.visible, animNear: NPC_MAX.animNear, animMid: NPC_MAX.animMid,
    makeCharacter: buildCharacter, randomLook, makeAnimal: buildAnimal, randomAnimal, animalShare: NPC_ANIMALS, onHit: npcHit, onEnter: npcEnter });
  const warm = await Promise.race([traffic.prewarm(NPC_MAX.cars + 3), new Promise((r) => setTimeout(() => r(-1), 12000))]); // 多做 3 台（npc.js 最多做 max＋3 台）：之後開車不用再做車（一台 10～25 毫秒，手機會頓一下）
  const T2 = performance.now(), nPeds = peds.prewarm(), T3 = performance.now();
  // 每一格重複用的物件（不要每格 new）：me＝你（開車：車身中心；走路：0.3 公尺的人）、pk＝你停著的車、wme＝走路的你（居民讓開）
  const me = { x: 0, z: 0, heading: 0, v: 0, hx: 2.2, hz: 0.9, ai: false, crush: false }, pk = { x: 1e6, z: 1e6, heading: 0, v: 0, hx: 2.2, hz: 0.9, ai: false }, wme = { x: 0, z: 0, r: 0.3 };
  return { g, traffic, peds, me, pk, wme, focus: { x: 0, z: 0, heading: 0 }, OBS: [me], OBSW: [me, pk], PCARS: [me, traffic.cars], PCARSW: [pk, traffic.cars], WALK: [wme], MOV: [], NONE: [],
    hits: 0, carHits: 0, ms: 0, avg: 0, max: 0, n: 0,
    load: { graphs: Math.round(T1 - T0), cars: Math.round(T2 - T1), people: Math.round(T3 - T2), warmCars: warm, warmPeople: nPeds } };
}
function npcShow(on) { if (NPC) NPC.g.visible = on; if (NPC && !on) NPC.MOV.length = 0; }
// 你現在那台（完整模型）停在哪裡：走路的時候給 AI 車當停著的車、居民繞過去（停在塔的樓上、還沒有就放很遠）
function parkedBox(q) {
  const p = tripFull && tripPose?.[tripFull], B = tripBox;
  if (!p || !B || poseF(p) > 0) { q.x = 1e6; q.z = 1e6; return; }
  const c = Math.cos(p.heading), s = Math.sin(p.heading);
  q.x = p.x + B.cx * c; q.z = p.z - B.cx * s; q.heading = p.heading; q.hx = B.hx; q.hz = B.hz; q.v = 0;
}
// 每一格：開車（坐在車裡）→ 你的車是障礙物、AI 車的碰撞給 drv；走路（下車、睡覺、上車下車中）→ 你是走路的人、車和人給 walker 擋
function npcStep(dt) {
  const N = NPC; if (!N || !walker) return;
  const t0 = performance.now(), me = N.me, f = N.focus, hi = !!VDV && VDV.st.high; // 第 91 批：在高架橋上：地上的車、人不理你、不擋你
  if (drv && walker.mode === 'off' && !sleep) {
    const t = drv.telemetry(), ci = drv.carInfo, CX = (ci.nose + ci.tail) / 2;
    me.x = t.x + Math.cos(t.heading) * CX; me.z = t.z - Math.sin(t.heading) * CX; me.heading = t.heading; me.v = t.v; me.hx = ci.len / 2; me.hz = ci.halfW;
    if (hi) me.x = 1e6;
    me.crush = !!(crushFx && crushK(cur) && !t.paused); // 第 7 批：怪獸卡車：碰到路上的車就輾過去（npc.js 把那台拿出車流）；第 9 批：越野車（路上的人看到會撲開）
    f.x = t.x; f.z = t.z; f.heading = t.heading;
    N.traffic.update(dt, f, N.OBS, N.peds.people);
    N.peds.update(dt, f, N.PCARS, N.NONE);
    drv.removeColliders('traffic'); if (!hi) drv.addColliders(N.traffic.colliders(t.x, t.z, 30), 'traffic');
    N.MOV.length = 0;
  } else {
    const w = walker.telemetry(), out = !indoor && !hi; // 第 91 批：高架橋上也一樣；在房子裡面：外面的車、人照樣走（出來的時候村子是活的），你不擋他們、他們不擋你
    me.x = out ? w.x : 1e6; me.z = w.z; me.heading = w.heading; me.v = 0; me.hx = 0.3; me.hz = 0.3;
    f.x = w.x; f.z = w.z; f.heading = w.heading; N.wme.x = me.x; N.wme.z = w.z;
    parkedBox(N.pk);
    N.traffic.update(dt, f, N.OBSW, N.peds.people);
    N.peds.update(dt, f, N.PCARSW, N.WALK);
    if (drv) drv.removeColliders('traffic'); // 停著的車：上車那一格再放
    const M = N.MOV; M.length = 0;
    if (LD.folks) { const fc = LD.folks.colliders; for (let i = 0; i < fc.length; i++) M.push(fc[i]); } // 第 70 批：房子裡的人擋你（裡面、門口外面都算）
    if (out) {
      const tc = N.traffic.colliders(w.x, w.z, 12); for (let i = 0; i < tc.length; i++) M.push(tc[i]);
      const pc = N.peds.colliders(w.x, w.z, 4); for (let i = 0; i < pc.length; i++) M.push(pc[i]);
      if (police) { const pm = police.movers; for (let i = 0; i < pm.length; i++) M.push(pm[i]); } // 第 3 批（b3-int）：警車、下車的警察（沒出來的大小是 0，walk.js 不理）
    }
  }
  const ms = performance.now() - t0; N.ms = ms; N.n++; N.avg += (ms - N.avg) / Math.min(N.n, 300); if (N.n > 30 && ms > N.max) N.max = ms; // 量：一幀花多久（前 30 格在生車、生人不算最大）
}
// 開車撞到人（倒地→躺→爬起來→生氣；卡通的，沒有血）：旁邊的人嚇跑；第 3 批在這裡接「被警察抓」
function npcHit(p, speed, car) {
  if (!NPC || !car || car.ai === true) return; // 路上的 AI 車不會撞人（會停）
  NPC.hits++;
  NPC.peds.scare(p.x, p.z, 14);
  engineAudio.crash({ strength: Math.min(0.3, 0.06 + speed / 40), glass: 0 });
  if (p.animal) { if (drv && DRIVE.on) drv.toast(speed > 6 ? '撞到小動物了！牠會自己爬起來' : '小心，有小動物！', 1800); return; } // 第 86 批：撞到動物不會被抓（police-ai.js crime 也不算）
  if (drv && DRIVE.on) drv.toast(speed > 6 ? '撞到人了！開慢一點' : '小心，有人！', 1800);
  police?.crime('hit', p); // 第 3 批（b3-int）：開車撞人 +2★（小孩 npc.js 不會撞到）
}
// 撞到路上的車（凹、撞車聲是 drive.js 的碰撞 → damage.js）：旁邊的人嚇跑
function npcFast(k) { const P = PERF[k]; if (!P || P.big) return 0; return P.price >= 1000 ? 2 : P.price >= 150 ? 1 : 0; } // 第 92 批：路上的跑車（SUPRA、GT-R）、超跑（1000 萬以上）開快一點（npc.js fast）
function npcCarHit(car) { if (!NPC) return; NPC.carHits++; NPC.peds.scare(car.x, car.z, 12); }

// ==== 第 7 批（輾扁，crush.js）：怪獸卡車開上別人的車、路邊的東西（垃圾桶、燈箱、機車、板凳⋯）把它壓扁 ====
// Nick 2026-10-07：「可以輾別人」、「怪獸卡車啥都可輾」；人永遠不會被輾（車上的人先跳車跑掉、路上的人照舊被撞倒再爬起來）
// 開車的（drive.js）只有怪獸卡車帶 crush（CRUSH_DRV）：輾得過去的碰撞物不擋，照 crush.js 的墊子（臨時地形）爬上去
// 自己車庫裡面的東西不輾（工具車、輪胎、鐵捲門⋯都是自己的；garLocal 的不配置記憶體版本）
function inGarage(x, z) {
  if (OB && OB.inside(x, z)) return true; // 越野車車庫裡面（輪擋、工具⋯也是自己的）
  if (!GAR) return false;
  const L = garLot(), c = Math.cos(L.heading), s = Math.sin(L.heading), dx = x - L.x, dz = z - L.z;
  return GAR.isInside(dx * c - dz * s, dx * s + dz * c);
}
// 第 9 批（路變大）Nick 2026-10-09「越車可碾任何東西」：越野車（PERF.offroad；以後的越野車自己就有）什麼都輾（房子、樹、路燈、牆、警車⋯）；一般的車照舊
const offK = (k) => !!(PERF[k] && PERF[k].offroad);
const crushK = (k) => offK(k) && !PERF[k].light; // 第 56 批：沙灘車（light）很輕：不輾東西，撞到跟一般的車一樣
// 輾不到的地方（世界座標的長方形 [x0, z0, x1, z1]，第一次用到才算）：你的車庫（小房子）、車庫街的車庫、越野車車庫、改車廠、車店、槍店、警察局、越野車行、福德宮
let CRUSH_SAFE = null;
function crushSafe(x, z) {
  if (!CRUSH_SAFE) {
    const S = (CRUSH_SAFE = []), P = VIL.places;
    const add = (o, m = 1.5) => { if (!o || !isFinite(o.x)) return; const c = Math.abs(Math.cos(o.rot || 0)), s = Math.abs(Math.sin(o.rot || 0)), ex = c * o.hx + s * o.hz + m, ez = s * o.hx + c * o.hz + m; S.push([o.x - ex, o.z - ez, o.x + ex, o.z + ez]); };
    for (const k of ['orbay', 'shop', 'dealer', 'odealer']) { add(P[k]?.zone); add(P[k]?.inside); } // 你的車庫：車庫街 6 間都是 kind 'garage'（下面 buildings）
    add(P.gunshop?.building); add(P.police?.building);
    if (P.police?.lot) { const L = P.police.lot; S.push([L.x0 - 1, L.z0 - 1, L.x1 + 1, L.z1 + 1]); }
    if (P.odealer?.pos) { const [x0, z0] = P.odealer.pos; S.push([x0 - 21, z0 - 10, x0 + 21, z0 + 10]); } // 越野車行的鐵皮車棚（offroad.js：x ±18、z 78…94）
    for (const b of VIL.buildings || []) if (/^(garage|garst|dealer|police|gunshop|petshop|temple)$/.test(b.kind) || (b.kind === 'shop' && b.name === P.shop?.name)) add(b);
  }
  for (const r of CRUSH_SAFE) if (x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3]) return true;
  return false;
}
const CRUSH_DRV = { heightAt: (x, z) => (crushFx ? crushFx.heightAt(x, z) : 0), can: (c) => !!crushFx && crushFx.can(c) && !inGarage(c.x, c.z), hit: (c, v) => crushFx && crushFx.hit(c, v) };
const CRUSH_POS = { x: 0, z: 0 }; // 報警用（每格不配置記憶體）
const JUNK_LOOK = [{ paint: '#8d8f86', finish: 'matte', rim: 'gunmetal', tint: 'dark' }, { paint: '#7b6a52', finish: 'matte', rim: 'black', tint: 'dark' },
  { paint: '#5f6a72', finish: 'matte', rim: 'gunmetal', tint: 'dark' }, { paint: '#9a6b5c', finish: 'matte', rim: 'black', tint: 'dark' }, { paint: '#6f7a66', finish: 'matte', rim: 'gunmetal', tint: 'dark' }];
// 第 74 批（Nick「路停的車用車店的隨機放 豪車少一點」）：內湖環山路停車格裡的車＝車店的車（輕量車）：便宜的多（45～60 萬 6 份、～100 萬 3 份、～200 萬 1.5 份、GT-R 0.6 份、超跑各 0.06 份）；
//   每格照亂數種子固定是哪一台、什麼顏色（大家看到一樣）；騎的（沙灘車、街車、腳踏車）、怪獸卡車不放
const LOT_KINDS = [], LOT_PAINT = ['#f2f2f0', '#f2f2f0', '#f2f2f0', '#d6d8da', '#c0c3c6', '#1c1c1e', '#1c1c1e', '#4a4d52', '#8a2a24', '#1f3f7a', '#2e5a2e', '#c99a2e', '#6b4a2e']; // 白、銀、黑最多（台灣的路邊）
const lotHash = (n, sd) => { let x = (Math.imul(n | 0, 0x9e3779b1) ^ Math.imul((sd | 0) + 1, 0x85ebca6b)) >>> 0; x ^= x >>> 15; x = Math.imul(x, 0x2c1b3c6d) >>> 0; x ^= x >>> 12; return (x >>> 0) / 4294967296; };
function lotKinds() {
  if (!LOT_KINDS.length) for (const k of Object.keys(LOD_CARS)) { const P = PERF[k]; if (!P || P.big || P.lean || RIDES[k]) continue; const p = P.price; LOT_KINDS.push([k, p <= 60 ? 6 : p <= 100 ? 3 : p <= 200 ? 1.5 : p <= 500 ? 0.6 : 0.06]); }
  return LOT_KINDS;
}
function lotKind(n) { const K = lotKinds(); let tot = 0; for (const e of K) tot += e[1]; let r = lotHash(n, 1) * tot; for (const e of K) { r -= e[1]; if (r <= 0) return e[0]; } return K.length ? K[K.length - 1][0] : null; }
function lotLook(k, n) { return { ...DEFAULT_LOOK[k], paint: LOT_PAINT[Math.floor(lotHash(n, 2) * LOT_PAINT.length)] }; }
const LOT_ME = (q) => { // 我在外面哪裡（開車＝車、走路＝人；車庫頁、比賽不算）
  if (!trip || !DRIVE.on || RACE.on) return false;
  if (walker && walker.mode !== 'off') { const t = walker.telemetry(); q.x = t.x; q.z = t.z; return true; }
  if (drv) { const t = drv.telemetry(); q.x = t.x; q.z = t.z; return true; }
  return false;
};
function npcCrush(car) { if (crushFx) crushFx.hitTraffic(car); } // npc.js：路上的車被怪獸卡車輾到（已經從車流裡拿出來了）
function makeCrush() {
  return createCrush({
    world: VIL,
    getCar: (q) => { // 現在開的車（車身中心）；走路、睡覺、停住的時候不算
      if (!drv || !DRIVE.on || !walker || walker.mode !== 'off' || sleep || (VDV && VDV.st.high)) return false; // 第 91 批：在高架橋上輾不到地上的東西
      const t = drv.telemetry(); if (t.paused) return false;
      const ci = drv.carInfo, CX = (ci.nose + ci.tail) / 2;
      q.x = t.x + Math.cos(t.heading) * CX; q.z = t.z - Math.sin(t.heading) * CX;
      q.heading = t.heading; q.v = t.v; q.hx = ci.len / 2; q.hz = ci.halfW; q.big = crushK(cur); // 第 9 批：越野車（第 56 批：沙灘車不算）
      return true;
    },
    makeJunk: async (i) => { // 表演場的舊車：輕量車（一次做一台）
      const keys = Object.keys(LOD_CARS).filter((k) => !PERF[k]?.big && !PERF[k]?.lean); // 第 62 批：街車不當舊車
      const k = keys[i % keys.length]; if (!k || !TR) return null;
      const l = buildLodCar(k, await LOD_CARS[k].load(), JUNK_LOOK[i % JUNK_LOOK.length]);
      TR.scene.add(l.car);
      return l;
    },
    lots: () => (VIL.neihu && VIL.neihu.street ? VIL.neihu.street.parked : null), me: LOT_ME, // 第 74 批：內湖路邊停車格的車
    makeLot: async (i, p) => { const n = p[3] ?? i, k = lotKind(n); if (!k || !TR) return null; const l = buildLodCar(k, await LOD_CARS[k].load(), lotLook(k, n)); l.car.name = 'lot-' + k; TR.scene.add(l.car); return l; },
    recycle: (car) => NPC?.traffic.recycle(car),
    bail: (x, z, dx, dz) => (NPC ? NPC.peds.bail(x, z, dx, dz) : 0),
    sound: (kind, x, z, k) => engineAudio.crash(kind === 'glass' ? { strength: 0.12, glass: 1 } : { strength: k, glass: 0 }),
    toast: (text) => { if (drv && DRIVE.on) drv.toast(text, 2000); },
    crime: (x, z) => { CRUSH_POS.x = x; CRUSH_POS.z = z; police?.crime('crush', CRUSH_POS); }, // 村子裡輾東西＝1★（越野車場裡面 crush.js 不叫）
    any: () => crushK(cur), protect: crushSafe, // 第 9 批：越野車什麼都輾；輾不到的地方（第 56 批：沙灘車不輾）
    treeK: (j, k) => LOOK?.treeK(j, k), // 第 29 批：畫質的樹葉卡片跟著扁
    copWreck: (i, x, z) => (police && police.wreck ? police.wreck(i, x, z) : null), // 第 9 批：警車扁掉、警察下車跑掉、+2★（police-ai.js）
  });
}
// 每一格（npcStep 後面）：墊子、壓扁、輾扁的車留 20 秒再收回去、表演場的垃圾車；垃圾車的碰撞只有「不是怪獸卡車」的時候要（換了才重放）
function crushStep(dt) {
  if (!crushFx) return;
  crushFx.update(dt);
  const hi = !!VDV && VDV.st.high; // 第 91 批：在高架橋上：地上的（路邊停的車）不擋
  if (crushFx.colVer !== junkVer || junkDrv !== drv || hi !== crushStep.hi) { // 第 74 批：換了車（新的 drv）也要重放；走路的人也擋（colliders(true)：不管開的是什麼車）
    junkVer = crushFx.colVer; junkDrv = drv; crushStep.hi = hi;
    if (drv) { drv.removeColliders('junk'); if (!hi) drv.addColliders(crushFx.colliders(), 'junk'); }
    if (walker) { walker.removeColliders('junk'); if (!hi) walker.addColliders(crushFx.colliders(true), 'junk'); }
  }
}

// ==== 第 3 批（b3-int）：警察（police-ai.js）、槍（guns.js）、槍店（gunshop.js）、警察局裡面（police.js）====
// Nick 2026-10-04：「警察追人抓人、槍店買槍射擊繼續做」（2026-09-28 做好的模組接進整個遊戲）
// 警察：第一次出門的載入畫面做（3 台警車、3 個警察先做好、編譯 shader；警察局裡面也先蓋好），之後一直留著；回車庫頁 clear()＋藏起來，比賽的時候藏起來（星星留著）
//   每一格（driveStep 最後，開車、走路都更新完）：開車的時候警車給 drv 當碰撞、開車撞到下車的警察（carHit）；police.update；槍 gunner.update
//   撞到居民（npc.js 的 onHit → npcHit）報 'hit'（+2★）；按「揍」報 'punch'（+1★，揍到警察 'cop'）；槍自己報（打到人 'shoot'＝3★、打到警察 'shootCop' +1★、附近有警察的時候開槍 'gunfire'）
//   被抓到（onCaught）：開車的拉手煞車停住、走路的停住，槍收起來 → 畫面全黑（onArrest）：開的車（或剛下車停著的）拖到警察局的停車場，人關進拘留室
//   → 10 分鐘或繳罰款（onRelease）：人站在警察局門口，車在停車場
// 槍：做走路的時候一起做（makeGuns），走路才用得到（開車、上車下車中自己收起來）；房子裡、警察局裡、拘留室、槍店櫃台不能用（setEnabled(false)）
const PUNCH_BTN = [{ id: 'punch', label: '揍', key: 'KeyF', onClick: () => doPunch() }]; // 走路右下角的圓按鈕（電腦 F）；拿槍的時候收起來（開槍鈕在同一個地方，F 也是開槍）
const JUMP_BTN_ON = true; // 第 90 批：「跳」的圓按鈕（在「揍」上面；電腦空白鍵一直都可以跳）。mock https://claude.ai/artifact/CsMA2Xzt68fuUgGsxscXfT ，Nick 2026-11-14 卡片選「照這樣做」
const JUMP_B = { id: 'jump', label: '跳', onClick: () => walker.jump() };
const walkBtns = (punch) => { const b = JUMP_BTN_ON ? (punch ? [JUMP_B, ...PUNCH_BTN] : null) : (punch ? PUNCH_BTN : null); return b && petWithMe() ? [...b, PET_B] : b; }; // 第 95 批：「揍」下面「🐾上」（帶著寵物）； // 拿槍、關著：都收起來（開槍那一排在同一個地方）
const PUNCH_ME = { x: 0, z: 0, heading: 0 }, PL_CAR = { hx: 2.2, hz: 0.9, cx: 0 }; // 每一格重複用的
const GS_DESK = { label: '買槍、子彈', icon: 'hand', onClick: () => openDesk() }, GS_RANGE = { label: '開始練習', icon: 'hand', onClick: () => startRange() };
const jailed = () => !!police && (police.state === 'caught' || police.state === 'jail' || police.state === 'release'); // 被抓到、關著、放出來那一下：不能上車下車、開門、用槍
// ==== 第 93 批（Nick 2026-11-15「一般街上的警車用小黃 但塗裝是警車塗裝加警燈」「高速公路有額外的警用追逐車用GC8去查國道警車塗裝並採用」）====
//   警車＝輕量車（街上：小黃的車身 altis；國道警察：GC8）＋警車塗裝（police.js policeDecal：白底、車頭車尾藍、車門「警察」；國道＝白底紅條）＋車頂警示燈（makeLightBar）
//   出門的時候先載好兩台的輕量車資料（最多等 8 秒；載不到＝照舊用方塊警車）→ setPoliceLod：已經做好的方塊警車（警察局停著的、朋友的）全部換掉
const POL_KEY = { city: 'altis', hwy: 'gc8' }, POL_DATA = { ok: false };
async function polLodWarm() {
  if (POL_DATA.ok) return;
  try { await Promise.race([Promise.all(Object.values(POL_KEY).map((k) => LOD_CARS[k]?.load().then((d) => { POL_DATA[k] = d; }))), new Promise((r) => setTimeout(r, 8000))]); } catch (e) { console.warn('警車的輕量車載不到', e); }
  if (!POL_DATA.altis) return;
  POL_DATA.ok = true; setPoliceLod({ build: copCar });
}
function copCar(kind) { // → { group, setLights(on), update(dt), info, dispose }（police.js makePoliceCar 包在外面）
  const key = POL_KEY[kind] || 'altis', data = POL_DATA[key] || POL_DATA.altis; if (!data) return null;
  const lod = buildLodCar(data === POL_DATA[key] ? key : 'altis', data, { paint: '#f2f3f5', kit: 'stock', livery: 'none', tint: 'light', glow: 'none', height: '0', decal: policeDecal(kind, key) });
  lod.car.name = 'police-' + key;
  const r = lod.roof(), bar = makeLightBar(key === 'gc8' ? 1.0 : 1.1);
  bar.mesh.position.set(r.x, r.y - 0.01, 0); lod.body.add(bar.mesh);
  const wp = new THREE.Vector3(); let lx = NaN, lz = 0, roll = 0;
  return {
    group: lod.car, lod, bar, info: { tris: lod.tris + bar.tris, draws: lod.draws + 1 },
    setLights(on) { bar.setOn(on); },
    update(dt) { // 警示燈閃；輪子照開了多遠轉（看世界的位置）
      bar.update(dt);
      lod.car.getWorldPosition(wp);
      if (lx === lx) { const dx = wp.x - lx, dz = wp.z - lz, d = Math.hypot(dx, dz); if (d < 6 && d > 1e-4) { const q = lod.car.rotation.y + (lod.car.parent ? lod.car.parent.rotation.y : 0); roll += dx * Math.cos(q) - dz * Math.sin(q) > 0 ? d : -d; lod.setRoll(roll); } }
      lx = wp.x; lz = wp.z;
    },
    dispose() { bar.dispose(); lod.dispose(); },
  };
}
async function warmPolice() {
  await polLodWarm(); // 第 93 批：小黃、GC8 的輕量車先載好（警車一開始就是新的樣子）
  try { await Promise.race([gunShopFonts(VIL.places.gunshop?.name), new Promise((r) => setTimeout(r, 1600))]); } catch (e) { console.error(e); } // 槍店招牌、貼圖上的字
  police = createPolice({ scene: TR.scene, world: VIL, colliders: [...stripColliders(), ...(TR.trees || [])], hudParent: stage,
    obstacles: NPC ? (x, z, r) => NPC.traffic.colliders(x, z, r) : null, // 路上的車：警車會閃、會撞到
    sound: { ctx: () => engineAudio.context, get out() { return engineAudio.input; }, muted: () => engineAudio.muted, gain: 0.2 }, // 警笛：跟引擎聲同一條總輸出（音量、靜音）
    makePoliceCar, makeOfficer: () => buildCharacter(POLICE_LOOK),
    jail: { setCellDoor: (open) => PI?.setCellDoor(open) },
    getPlayer: polPlayer,
    money: { get: () => GAME.money, spend: (n) => { if (GAME.money < n) return false; GAME.money -= n; save(true); renderWallet(); return true; } },
    onCaught, onArrest, onRelease,
    toast: (text, ms, red) => { if (red) return false; const w = walker && walker.mode !== 'off' ? walker : drv; if (!w || !DRIVE.on) return false; w.toast(text, ms); return true; } }); // 警察的話：跟走路／開車的提示同一個地方（被抓到那一下的大紅字還是警察自己的）
  if (NPC) { NPC.OBS.push(...police.npcCars); NPC.OBSW.push(...police.npcCars); NPC.PCARS.push(police.npcCars); NPC.PCARSW.push(police.npcCars); } // 路上的車讓警車、居民閃警車（警車撞不飛人）
  police.preload(renderer, dcam);
  stationBuild();
  if (renderer.compileAsync) await renderer.compileAsync(PSC, dcam); else renderer.compile(PSC, dcam);
}
// 給警察看的你（每一格）：開車／走路／'off'（改車廠、車店、槍店櫃台、睡覺、換車中：警察停著等）；在房子、槍店裡面＝看不到（hidden）；在自己車庫裡、鐵捲門關著＝safe（星星清掉）
function polPlayer(o) {
  o.car = null; o.safe = false; o.hidden = !!indoor && !indoor.jail;
  if (!walker) { o.mode = 'off'; o.x = 0; o.z = 0; o.heading = 0; o.v = 0; return o; }
  const driving = !!drv && walker.mode === 'off' && !sleep, t = driving ? drv.telemetry() : walker.telemetry();
  o.x = t.x; o.z = t.z; o.heading = t.heading; o.v = driving ? t.v : t.speed;
  o.mode = !DRIVE.on || sleep || gsDesk || boarding || document.body.classList.contains('shopping') || (!driving && walker.mode === 'off') ? 'off' : driving ? 'drive' : 'walk';
  if (driving) { const ci = drv.carInfo; PL_CAR.hx = ci.len / 2; PL_CAR.hz = ci.halfW; PL_CAR.cx = (ci.nose + ci.tail) / 2; o.car = PL_CAR; }
  if (GAR && !indoor) { const q = garLocal(t.x, t.z); o.safe = !GV.on && GAR.isInside(q.x, q.z) && GAR.door.t === 0 && !GAR.door.moving; } // 第 23 批：朋友家不能躲
  if ((driving && rampHigh()) || (VDV && VDV.st.high)) o.hidden = true; // 第 24 批：開在斜坡上面（高過 2.5 公尺）：地上的警車抓不到（在下面等你）；第 91 批：高架橋上（開車、走路）
  return o;
}
function onCaught() {
  gunner?.holster(); closeDesk(true);
  if (drv && walker?.mode === 'off') { drv.setInput({ throttle: 0, brake: 0, steer: 0, handbrake: 1 }); drv.setAction(null); drv.setAction2(null); } // 手煞車（按著煞車＝倒車）
  else walker?.pause();
}
function onArrest(i) { // 畫面全黑：車拖到警察局的停車場、人關進拘留室
  if (!DRIVE.on || !walker || !trip) return;
  if (doorFade) { doorFade = null; fadeEl.style.display = 'none'; }
  endSleep(); elEnd(); // 第 21 批：坐電梯中被抓
  aptDown(); mrtDown(); if (indoor) leaveHouse(null); martArrest(); // 第 81 批：偷的東西還給超商
  impounded = false;
  if (drv) { // 開的那台（或剛下車停著的那台）：開車的收掉，完整的車停到停車場
    engOff(cur); drv.setInput(null); drv.dispose(); drv = null; dvoice?.dispose(); dvoice = null; if (home) home.open = null; obDoor.drv = null; // 第 98 批：被抓＝熄火
    tripS?.dmg?.clearDebris();
    if (tripFull === cur && i.yard && tripS) { tripPose[cur] = { x: i.yard.x, z: i.yard.z, heading: i.yard.heading }; parkFull(); impounded = true; }
    walker.setCars([], { keepParked: false }); arrangeCars();
  }
  enterStation(true);
  walker.resume();
}
function onRelease(i) { // 畫面全黑：放出來站在警察局門口（朝外）
  if (!DRIVE.on || !walker) return false;
  if (indoor) leaveHouse({ spawn: i.door }); else walker.teleport(i.door);
  walker.resume();
  return impounded; // false：車子沒拖來，警察就不說「你的車停在警察局的停車場」
}
// 警察局一樓裡面：蓋一次留著（自己的場景）；出口（大門）給 walk.js 的門；拘留室的鐵門平常開著（被抓的時候 police-ai.js 關上）
function stationBuild() {
  if (PI) return;
  PI = buildPoliceInterior({ renderer });
  PSC = new THREE.Scene(); PSC.name = 'police-in'; PSC.background = PI.background; PSC.add(PI.group);
  const ex = PI.exitDoor, lz = ex.hz - 0.35; // 大門：出口長方形靠外面那一邊往裡面 0.35 公尺（跟 interiors.js 一樣）；ry 朝裡面（往外推＝走出去）
  PI.exitsW = [{ ...ex, door: { x: ex.x + lz * Math.sin(ex.rot), z: ex.z + lz * Math.cos(ex.rot), ry: ex.rot + Math.PI, w: ex.hx } }];
  PI.setCellDoor(true); PI.update(5);
}
function enterStation(jail, b) {
  stationBuild();
  indoor = { b: b || VIL.buildings.find((x) => x.kind === 'police'), I: PI, scene: PSC, t: 0, dist0: walker.cameraDist, folks: [], kind: 'police', keep: true, jail, exits: PI.exitsW };
  PSC.add(walker.character.group);
  walker.removeColliders('world'); walker.setCarReach(false);
  houseSet(jail ? PI.cell : PI.spawn); // 碰撞（拘留室的鐵門照現在關著還是開著）、門、鏡頭、警察
  return { say: jail ? null : '警察局：拘留室在後面' };
}
// 警察局裡的警察：櫃台後面站一個、辦公桌坐一個（POLICE_LOOK；跟房子裡的人一樣，出去就收掉）
function stationFolks() {
  const H = indoor, sp = PI.spots, cols = [];
  for (const f of H.folks) f.C.dispose();
  H.folks.length = 0;
  for (const [p, st] of [[sp.counter[1], 'idle'], [sp.sit[0], 'sit']]) {
    if (!p) continue;
    let C = null; try { C = buildCharacter(POLICE_LOOK, { state: st }); } catch (e) { console.error(e); continue; }
    C.group.position.set(p.x, st === 'sit' ? Math.max(0, (p.y ?? 0.45) - 0.45) : 0, p.z); C.group.rotation.set(0, p.heading, 0);
    C.update(0, { speed: 0, state: st }); C.update(0.05, FOLK_POSE);
    H.scene.add(C.group); H.folks.push({ C, st });
    if (st !== 'sit') cols.push({ t: 'circle', x: p.x, z: p.z, r: 0.3, h: 1.7 });
  }
  if (cols.length) walker.addColliders(cols, 'interior');
}
// 槍：走路的 walker 做好以後做；「揍」的按鈕；警車、下車的警察擋人（npcStep 放進 NPC.MOV）；小地圖的警車
function makeGuns() {
  if (police) { walker.setMarkers(police.markers); if (!NPC) walker.setMovers(police.movers); }
  try {
    townWorld = { scene: TR.scene, colliders: [...VIL.colliders, ...stripColliders(), ...(TR.trees || []), ...garCols(true)], crime: true, name: 'village' };
    townTargets = [NPC && gunTargets.pedestrians(NPC.peds), NPC && gunTargets.traffic(NPC.traffic), police && gunTargets.police(police), gunTargets.boxes(gunParked, { kind: 'parked' })].filter(Boolean);
    gunner = createGunner({ scene: TR.scene, camera: dcam, renderer, walker, character: walker.character, GAME, hudParent: stage, keyboard: true, world: townWorld, targets: townTargets,
      audio: { muted: () => engineAudio.muted },
      onChange: () => save(), onEquip: (id) => walker.setButtons(walkBtns(!id)), // 拿槍：開槍鈕放在「揍」的地方（F 也變開槍）
      onCrime: (kind, info) => { police?.crime(kind, info); petCrime(kind, info); } }); // 第 95 批：寵物撲你打到的人
  } catch (e) { console.error(e); gunner = null; }
  walker.setButtons(walkBtns(true));
}
// 子彈打得到的停著的車（你的車：停在哪就在哪；剛下車停著的那台也算）：一格算一次（有開槍才問）
const GP = []; let gpN = 0, gpAt = -1;
function gunParked() {
  if (gpAt === gpN) return GP;
  gpAt = gpN; GP.length = 0;
  if (!trip || !tripPose) return GP;
  for (const c of walkCars()) { const b = carBox(c, c); b.h = c.h || 1.35; b.obj = c.object; GP.push(b); }
  if (drv && walker && walker.mode !== 'off' && tripS && tripBox && tripPose[cur]) { const b = carBox(tripBox, tripPose[cur]); b.obj = tripS.car; GP.push(b); }
  return GP;
}
// 槍什麼時候可以用：被抓到、關著、在房子／警察局裡、槍店櫃台打開的時候不行（槍店裡面可以：只有靶場打得出去）
function gunSync() {
  const on = !jailed() && !gsDesk && !(indoor && indoor.kind !== 'gunshop');
  if (on !== gunSync.on) { gunSync.on = on; gunner.setEnabled(on); }
}
// 揍：揮一拳；前面 1.2 公尺以內的人（小孩不會被打到）倒下去再爬起來（police-ai.js 判斷、報 'punch'）
const punchKnock = (p, dx, dz) => NPC?.peds.knock(p, dx, dz, 4);
function doPunch() {
  if (!walker || walker.mode !== 'walk' || !DRIVE.on) return;
  walker.play('punch');
  if (!police || jailed()) return;
  const t = walker.telemetry(); PUNCH_ME.x = t.x; PUNCH_ME.z = t.z; PUNCH_ME.heading = t.heading;
  const hit = police.punch(PUNCH_ME, NPC && !indoor ? NPC.peds.people : null, punchKnock);
  if (hit && NPC && !indoor) NPC.peds.scare(hit.x, hit.z, 10); // 旁邊的人嚇跑
  if (hit) petHit(hit); // 第 95 批：寵物衝過去撲你揍的那一個
}
// 槍店：第一次走進去才蓋（字型載入畫面等過了），之後留著；裡面是自己的場景（店員、靶 gunshop.js 自己有）
function enterGunShop(b) {
  let first = false;
  if (!GS) {
    try { GS = buildGunShopInterior({ door: b.door, name: VIL.places.gunshop?.name || b.name, renderer, makeCharacter: buildCharacter, quality: roomQ, GAME, onRangeEnd: gsRangeEnd }); } catch (e) { console.error(e); GS = null; }
    if (!GS) return { say: '槍店今天沒開' };
    GSC = new THREE.Scene(); GSC.name = 'gunshop'; GSC.background = GS.background; GSC.environment = GS.environment; GSC.add(GS.group);
    shopWorld = { scene: GSC, colliders: GS.colliders, ceiling: GS.camera.ceiling, raycast: GS.raycast, rule: GS.fireRule, crime: false, name: 'gunshop' };
    GS.exitsW = [{ ...GS.exitDoor, door: GS.doors[0] }];
    first = true;
  }
  indoor = { b, I: GS, scene: GSC, t: 0, dist0: walker.cameraDist, folks: [], kind: 'gunshop', keep: true, exits: GS.exitsW };
  GSC.add(walker.character.group);
  walker.removeColliders('world'); walker.setCarReach(false);
  houseSet(GS.spawn); GS.range.stop();
  if (gunner) { gunner.setWorld(shopWorld); gunner.setTargets([]); } // 店裡：子彈只打得到牆、靶（不算犯罪；店裡面不能開槍，後面的靶場可以）
  return { wait: first && renderer.compileAsync ? renderer.compileAsync(GSC, dcam) : null, say: `${VIL.places.gunshop?.name || '槍店'}：櫃台買槍，後面是靶場` };
}
function gsLeave() { closeDesk(true); GS?.range.stop(); if (gunner) { gunner.setWorld(townWorld); gunner.setTargets(townTargets); } }
function gsStep(dt) {
  const t = walker.telemetry(); GS.update(dt, t);
  if (gsDesk || walker.mode !== 'walk') return;
  const z = GS.zoneAt(t.x, t.z);
  walker.setAction(z === 'counter' ? GS_DESK : z === 'range' && (GS.range.state === 'idle' || GS.range.state === 'done') ? GS_RANGE : null);
}
// 櫃台：走路停住、畫面變矮（跟改車廠一樣）、鏡頭擺到櫃台、下面打開買槍畫面；「離開櫃台」接著走
function openDesk() {
  if (gsDesk || !GS || indoor?.kind !== 'gunshop' || walker.mode !== 'walk') return;
  const v = GS.views.counter, z = GS.zones.counter;
  walker.teleport({ x: z.x, z: z.z, heading: Math.atan2(-(v.look[2] - z.z), v.look[0] - z.x) }, { keepCamera: true });
  walker.setAction(null); walker.pause(); GS.setClerk('talk');
  document.body.classList.add('shopping'); driveBar.hidden = true;
  gsFov = dcam.fov; dcam.position.set(...v.pos); dcam.lookAt(...v.look); dcam.fov = v.fov || 50; dcam.near = 0.1; dcam.updateProjectionMatrix();
  gsDesk = openGunShop(dealerEl.parentElement, GAME, (kind, id) => { save(true); renderWallet(); gunner?.refresh(); if (kind === 'gun' && gunner && !gunner.telemetry().drawn) gunner.draw(id); },
    { name: VIL.places.gunshop?.name, onClose: () => closeDesk() });
  if (gsDesk.el) dealerEl.after(gsDesk.el);
  requestAnimationFrame(() => stage.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' })); // 畫面變矮了：畫面、下面的東西一起看得到
}
function closeDesk(quiet) {
  if (!gsDesk) return;
  gsDesk.close(); gsDesk = null; GS?.setClerk('idle');
  document.body.classList.remove('shopping');
  dcam.fov = gsFov; dcam.updateProjectionMatrix();
  if (quiet) return;
  driveBar.hidden = false; walker.resume({ blend: 0.5 }); gunner?.refresh();
  stage.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
}
// 靶場：站到射擊台後面按「開始練習」（沒拿槍先拿；沒有槍先去櫃台買）→ 倒數、計時；打完 onRangeEnd：紀錄、第一次全部打倒的獎金
function startRange() {
  if (!gunner || !GS) return;
  const g = gunner.telemetry();
  if (!g.drawn) { if (!(GAME.guns?.owned?.length)) { walker.toast('還沒有槍：先去櫃台買', 2000); return; } gunner.draw(); }
  GS.range.start(gunner.telemetry().cur);
}
function gsRangeEnd(res) {
  const r = gunShop.rangeResult(GAME, res.weapon, res);
  save(true); renderWallet(); GS?.range.say(r.msg); walker?.toast(r.msg, 3200);
}
function closeDoor() { if (GAR && GAR.door.t === 1 && !GAR.door.moving) GAR.door.close(calm ? 1 : 1.8); }
// 通緝中、人或車在自己車庫裡面（不在門下面）、門開著：給「關鐵捲門」（關好了＝躲起來，星星清掉）
function hideAct(x, z, hl) {
  if (!police || police.state !== 'wanted' || !GAR || GV.on || GAR.door.t !== 1 || GAR.door.moving) return null; // 第 23 批：朋友家不能躲
  const q = garLocal(x, z), D = GAR.zones.door.x;
  return GAR.isInside(q.x, q.z) && q.x + hl < D - 0.3 ? CLOSE_ACT : null;
}
// 每一格（driveStep 最後）：警車的碰撞給開車的、開車撞到下車的警察、警察、槍
function polStep(dt) {
  gpN++;
  if (police) {
    if (drv) drv.removeColliders('police');
    if (drv && walker.mode === 'off' && !sleep && !rampHigh()) { const t = drv.telemetry(); drv.addColliders(police.colliders(t.x, t.z, 60), 'police'); if (!t.paused) police.carHit(null, null); } // 第 24 批：開在斜坡上面：地上的警車撞不到
    police.update(dt);
    bodyFlag('wanted', !polRace.on && stage.classList.contains('pw-on')); bodyFlag('jailed', jailed()); // garage.css：通緝中全螢幕鈕、聲音往下推；被抓到、關著去哪裡那一排藏起來
    if (bodyFlags.jailed !== polStep.jl) { polStep.jl = bodyFlags.jailed; walker.setButtons(walkBtns(!(polStep.jl || gunner?.arms.cur))); } // 關著的時候「揍」收起來
  }
  if (gunner) { gunSync(); gunner.update(dt); }
}
// 比賽（賽車場、越野賽）的時候：警察藏起來、不算犯罪（police-ai.js crime() 關掉的時候不算）；比完照舊（星星留著）
function polRace(on) { polRace.on = !!on; if (!police) return; police.setEnabled(!on && DRIVE.on); if (on) bodyFlag('wanted', false); }
const bodyFlags = {};
function bodyFlag(k, on) { if (bodyFlags[k] !== on) { bodyFlags[k] = on; document.body.classList.toggle(k, on); } }
// 重新開始（garage.src.html）：星星清掉、槍收起來
function townReset() { police?.clear(); gunner?.holster(); gunner?.refresh(); }

// ---- 每一幀：門、升降機 → 開車 → 走路（走路一定在開車後面：上車那一下鏡頭從走路接到開車）----
function driveStep(dt) {
  GAR.update(dt); // 門、升降機在動（開、關、升、降）每一格都要跟著（停好的時候 onLift 換碰撞）
  OB?.update(dt); // 第 6 批：越野車車庫的鐵捲門
  homeTick(); doorStep(); rampStep(); orbayStep(); elPanelStep(); aptPanelStep(); // 第 17 批：換號碼就把你家搬過去；別人那幾間的外殼、碰撞；第 21 批：電梯的面板
  hillsStep(dt); // 第 27 批：隧道的哪一層、海的波浪、隧道裡面暗一點、開進深水
  vdStep(dt); // 第 91 批：高架橋：玩家在哪一層、停車場近的車
  if (drv) {
    drv.update(dt); // 開進賽道、快速道路的事（arrive）在這裡面叫
    if (drv && DRIVE.on) orRace?.update(dt); // 第 4 批：越野賽（drive.update 之後）
    if (drv && DRIVE.on) ciTick(dt); // 賽車場的比賽（circuit.src.js）
    if (drv && DRIVE.on) {
      const t = drv.telemetry();
      dvoice?.set({ rpm: t.rpm, throttle: t.load, speed: Math.abs(t.v) }); engOut(t); // 第 98 批：下車走開了照距離小聲
      tripS?.cabin?.userData.setGauges(t.rpm, t.kmh); tripS?.cabin?.userData.setSteer?.(t.steer); // 駕駛座視角看得到轉速表、速度表、方向盤跟著轉
      popStep(dt); // 跳燈：燈蓋在轉
      if (walker?.mode !== 'walk') foldStep(dt, Math.abs(t.v) > 4); // 修 11＋Nick：開走了「去哪裡」「⋯」收起來（走路的時候下面那行管，不要兩邊都扣秒數）
      if (jailed()) { drv.setAction(null); drv.setAction2(null); } // 第 3 批（b3-int）：被抓到了（手煞車停住）：沒有按鈕
      else if (!t.paused) {
        drv.setAction(elCallAct(t.x, t.z) || homeAct(t) || orbayAct(t) || dynoAct(t) || bayAct(t) || cdDriveAct(t)); // 第 98 批：門開著＝「關車門」 // HUD 的大按鈕：叫電梯、開鐵捲門（車庫、越野車車庫）、上／下馬力機（第 77 批）、停在這裡改車／看車
        const t2 = drv.telemetry(); // 停進改車區（parkAt）、開正停上升降機的時候就不能下車
        drv.setAction2(!t2.paused && !t2.auto && Math.abs(t2.v) < 1 && !DYNO.on ? OUT_ACT : null); // 停住了：右邊多一顆「下車」（綁在馬力機上不能下車）
        if (!drv.telemetry().paused) trackStep(t);
        if (drv && !drv.telemetry().paused) orStep(t); // 第 4 批：越野車場（展示台的車、起跑區）
        if (drv && !drv.telemetry().paused) ciStep(t); // 賽車場：報名處、比賽中沒有「下車」
      }
      if (drv && DRIVE.on) { const th = drv.telemetry(); hillStep(th, dt); ghHillTick(dt); ghCardStep(dt, th); } // 爬山計時賽（mountain.js）、鬼影車（ghost.src.js）、跑完的小卡片（第 99 批）
      if (snooze.track && Math.hypot(t.x - VIL.places.track.zone.x, t.z - VIL.places.track.zone.z) > 30) snooze.track = false;
    }
  }
  if (DRIVE.on) dynoStep(dt); // 第 77 批：馬力機：螢幕、滾筒（走路也要有螢幕）
  if (GHC.on && (!DRIVE.on || !drv || (walker && walker.mode === 'walk'))) ghCardHide(); // 第 99 批：爬山跑完的小卡片：下車、回車庫就收
  if (DRIVE.on) tripS?.dmg?.update(dt); // 撞壞的：冒煙、掉下來的零件、碎玻璃（下車走路的時候也冒煙）
  if (sleep) sleepStep(dt); // 睡覺：躺著的時候走路的停住了（mode off）；醒來（慢慢亮的時候）就可以走了
  if (doorFade) fadeStep(dt); // 走進門口：黑掉 → 換成房子裡面（樓上、外面）→ 亮起來
  if (indoor) { indoor.t += dt; for (const f of indoor.folks) f.C.update(dt, FOLK_POSE); } // 裡面的人：站著、坐著會動一動
  if (indoor?.kind === 'police') PI.update(dt); else if (indoor?.kind === 'gunshop' && walker) gsStep(dt); else if (indoor?.kind === 'petshop' && walker) psStep(dt); // 第 3 批：拘留室的鐵門；槍店的靶、店員、櫃台／靶場的按鈕
  if (DRIVE.on) ldStep(dt); // 第 65 批：門開關、走過門口換裡面／外面、外面的房子走近了蓋好
  if (walker && walker.mode === 'walk' && DRIVE.on) foldStep(dt, walker.telemetry().speed > 0.6); // 第 75 批：走起來了「去哪裡」「⋯」收起來（房子裡也一樣）
  if (walker && walker.mode === 'walk' && DRIVE.on && !indoor && !APTU.on && !MRTS.lvl) { homeWalk(); oTick(walker.telemetry()); }
  else if (walker && walker.mode === 'walk' && DRIVE.on && indoor?.kind === 'apt') aptWalk();
  else if (walker && walker.mode === 'walk' && DRIVE.on && indoor?.kind === 'jiangnan') walker.setAction(jnBuyAct(indoor));
  else if (walker && walker.mode === 'walk' && DRIVE.on && indoor?.live) walker.setAction(martAct(walker.telemetry()) || ldAct(walker.telemetry())); // 第 81 批：超商的貨架「拿」、櫃台「結帳」 // 第 65 批：裡面走到大門：「開門」 // 第 60 批：公寓 4 樓的床、衣櫃 // 升降機、睡覺的按鈕；鏡頭頭上多高；越野車行展示台的車（走路也看得到、擋人）
  if (DRIVE.on) npcStep(dt); // 路上的車、居民（走路的碰撞要在 walker.update 前面放好）
  if (DRIVE.on) { vdTrafficStep(dt); crowdStep(dt); } // 第 92 批：高架橋上的車、休息站的車進出（npcStep 後面：走路的 movers 這一格才放得進去）
  if (DRIVE.on) crushStep(dt); // 第 7 批（輾扁）：怪獸卡車壓扁的東西（墊子、壓扁、表演場的垃圾車）
  if (DRIVE.on) mrtStep(dt); // 第 78 批：捷運（列車的位置、車門；走路的人在哪一層、搭車跟著車走：walker.update 前面）
  walker?.update(dt); // 走路（開車的時候只有上車那一下鏡頭接過去）
  if (indoor && walker && DRIVE.on) stairStep(); // 第 61 批：樓梯自己走（走到一半換樓層）
  riderStep(dt); // 第 56 批：沙灘車騎的人（walker 後面：上車那一格就坐上去）
  if (DRIVE.on) nhTick(); // 內湖（neihu.src.js）：遠的格子收起來、地圖資料的出處、第一次到說一聲
  if (DRIVE.on && walker) polStep(dt); // 第 3 批（b3-int）：警察、槍（開車、走路都更新完以後；槍在 walker 後面）
  netStep(dt); // 一起開車（net.src.js）：朋友的車、人、名字、表情、一起比賽
  seatsStep(dt); martStep(dt); cdStep(dt); petStep(dt); // 第 98 批：車門（cardoor.src.js）； // 第 95 批：寵物跟著你（pet.src.js）； 第 81 批：超商的籃子、後車廂（seatsStep 後面：右邊第二顆按鈕） // 第 57 批：坐別的位子、坐朋友的車、朋友坐在車上（netStep 後面：朋友的車這一格的位置才是新的）
  pxStep(); clockStep(); ambStep(); // 第 31 批：角落的時間（小地圖上面）、環境聲（風、鳥、蟲、路上的車；下車走路也有）
  mapStep(); // 大地圖：小地圖點了做什麼（大地圖／比賽看整個賽道）、比賽的對手點
  bodyWalking(DRIVE.on && (walker?.mode === 'walk' || !!doorFade)); // 門口黑掉的那一下走路停住了：版面照走路的（去哪裡那一排不要跳）
}
// ==== 第 31 批：角落的時間＋環境聲 ====
// 時間：漂亮、最真實（有日夜）才顯示，在小地圖上面一條「☀ 13:05」／「🌙 22:40」（開車、走路的 HUD 都有；順沒有日夜就不顯示）
const CLK = { f: 0, s: null };
function clockTxt(h) { const m = Math.floor(h * 60) % 1440, hh = Math.floor(m / 60), mm = m % 60; return `${LOOK.sun > 0 ? '☀' : '🌙'} ${hh < 10 ? '0' : ''}${hh}:${mm < 10 ? '0' : ''}${mm}`; }
function clockStep() {
  if (CLK.f++ % 15) return;
  const s = DRIVE.on && LOOK && LOOK.level > 0 ? clockTxt(LOOK.hour) : null;
  drv?.setClock(s); walker?.setClock(s);
}
// 環境聲（sound.js ambient）：出門就有，開車、走路都有：風（走路比較大聲）、白天的鳥、晚上的蟲（看 LOOK 的天色；順＝白天）、路上最近 3 台車的引擎（照距離、左右）；回車庫頁、進比賽就收掉
let AMB = null; const AMB_S = { f: 0, wind: 1, birds: 1, crickets: 0, rain: 0, rainIn: false, cars: [{ d: 1e9, pan: 0, v: 0 }, { d: 1e9, pan: 0, v: 0 }, { d: 1e9, pan: 0, v: 0 }] };
let MUS = null; // 第 34 批：背景音樂（sound.js music）：跟環境聲一起開、一起收；房子裡面小聲
// 第 35 批（Nick 2026-10-24「做背景音樂開關 不用畫圖 直接做」）：「⋯」打開那一排 ⋯ 下面多一顆「🎵」，按一下關（變灰）、再按開；每支手機自己記（carid.music，不搬家、不上雲端）；音樂還是跟著「聲音」總開關
const MUS_KEY = 'carid.music';
// 第 39 批（Nick 2026-10-25「背景音樂可以調音量」，草稿說好）：按 🎵 出現「背景音樂 關 小 中 大」；中＝原本的音量，小一半，大 1.6 倍；舊的 'on'＝中
const MUS_LV = { off: 0, s: 1, m: 1.6, l: 2.4 }; // 第 41 批（Nick「音樂把直接全部往上升一級」）：小＝以前的中、中＝以前的大、大更大聲（以前 0.45／1／1.6）
let musV = 'm';
// 第 36 批（Nick 2026-10-25「開車跟走路音樂換一下」）：開車放賽車感的那首（'drive'）、走路（房子裡也是）放輕鬆的那首（'walk'）；換了在下一小節生效（sound.js）
function musLevel() { if (MUS) MUS.set({ level: MUS_LV[musV] * (indoor ? 0.35 : 1), style: walker && walker.mode !== 'off' ? 'walk' : 'drive' }); }
function musSet(v, keep) { musV = MUS_LV[v] !== undefined ? v : v === 'off' ? 'off' : 'm'; $('musTog').setAttribute('aria-pressed', String(musV !== 'off')); for (const b of $('musPop').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.v === musV)); if (keep) try { localStorage.setItem(MUS_KEY, musV); } catch {} musLevel(); }
function musOpen(on) { if (on) { sizeOpen(false); tiltOpen(false); lookOpen(false); gaugeOpen(false); } if (bodyFlags.musopen === on) return; bodyFlag('musopen', on); $('musTog').setAttribute('aria-expanded', String(on)); if (on) FOLD.moreopen = foldStart(); }
try { musSet(localStorage.getItem(MUS_KEY)); } catch { musSet('m'); }
$('musTog').addEventListener('click', () => { engineAudio.resume(); musOpen(!bodyFlags.musopen); });
$('musPop').addEventListener('click', (e) => { const b = e.target.closest('button[data-v]'); if (!b) return; engineAudio.resume(); musSet(b.dataset.v, true); musOpen(false); FOLD.moreopen = foldStart(); });
function ambOff() { if (AMB) { AMB.dispose(); AMB = null; } if (MUS) { MUS.dispose(); MUS = null; } }
function ambStep() {
  if (!DRIVE.on || !engineAudio.input) { ambOff(); return; }
  if (AMB_S.f++ % 6) return;
  if (!AMB) { AMB = engineAudio.ambient(); if (!AMB.alive) { AMB = null; return; } }
  let px, pz, hd; const walking = !!walker && walker.mode !== 'off';
  if (!MUS && engineAudio.music) { MUS = engineAudio.music(walking ? 'walk' : 'drive'); if (!MUS.alive) MUS = null; } musLevel();
  if (walking) { const w = walker.telemetry(); px = w.x; pz = w.z; hd = w.heading; } else if (drv) { const t = drv.telemetry(); px = t.x; pz = t.z; hd = t.heading; } else return;
  const night = LOOK && LOOK.level > 0 ? LOOK.night : 0, rain = LOOK && LOOK.level > 0 ? LOOK.rain : 0, inK = indoor ? 0.3 : 1; // 順沒有日夜＝白天；房子裡面：外面的聲音小聲
  AMB_S.wind = (walking ? 1 : 0.55) * inK * (1 + rain * 0.5); AMB_S.crickets = night * inK * (1 - rain * 0.8); AMB_S.birds = (1 - night) * inK * (1 - rain); // 第 47 批：下雨鳥不叫、蟲小聲
  AMB_S.rain = rain * inK; AMB_S.rainIn = !walking && !indoor; // 雨聲：坐在車裡悶悶的（打在車頂）
  const L = AMB_S.cars; for (const c of L) c.d = 1e9;
  const cars = NPC?.traffic?.cars; if (cars && !indoor) { const rx = Math.sin(hd), rz = Math.cos(hd); // 右手邊（heading：x = cos, z = −sin）
    for (let i = 0; i < cars.length; i++) { const c = cars[i], dx = c.x - px, dz = c.z - pz, d = Math.hypot(dx, dz); if (d > 80 || d >= L[2].d) continue;
      let j = 2; while (j > 0 && L[j - 1].d > d) { const t = L[j]; L[j] = L[j - 1]; L[j - 1] = t; j--; } const s = L[j]; s.d = d; s.v = c.v || 0; s.pan = d > 0.5 ? (dx * rx + dz * rz) / d : 0; } }
  AMB.set(AMB_S);
}
// ==== 第 27 批：山、隧道、海邊（hills.js）====
// 玩家多高 → 在隧道的哪一層（開在山上＝上面：山的地面、洞口上面的欄杆擋；隧道裡＝下面：路、隧道的牆擋）；鏡頭在隧道裡面：太陽、天空光暗一點
// 開進深水（往前開不動）：「前面是海，倒車回去」（出來再進去會再說一次）
const HLS = { sea: false };
// ==== 第 91 批（Nick 2026-11-14「在原本的快速道路上搭建一個像這樣的圓環高架橋…高架橋中間下面要有一個超大停車場有很多車車一樣從車店挑」，草稿 https://claude.ai/artifact/FAaQSJMuCUmvLgnfMcFRC2 ，「好 做完直接上線」）====
// 圓環高架橋（viaduct.js）：只有玩家開得上去；每一格記玩家多高（VDV.st.py：PW 挑那一層）、在不在橋上（on）、比地面高 3 公尺以上（high：地上的車、人、警察、輾扁的東西不理你、不擋你）
// 超大停車場：遠的車是 viaduct.js 的 InstancedMesh；你（開車、走路）在停車場裡：26 公尺內最近的 8 台換成真的輕量車（照種類重複用；顏色、哪一台跟遠的一樣）
const LOT_DIMS = { supra: [4.606, 1.971, 1.426], gtr: [4.7, 1.951, 1.33], gc8: [4.356, 1.905, 1.441], yaris: [4.027, 2.042, 1.456], p918: [4.632, 2.079, 1.167], sp3: [4.64, 2.092, 1.142], jesko: [4.7, 2.113, 1.213], rx7: [4.248, 1.878, 1.237],
  evo: [4.517, 1.899, 1.694], civic: [4.557, 2.191, 1.436], laferrari: [4.679, 2.03, 1.118], huayra: [4.549, 2.12, 1.17], senna: [4.737, 2.1, 1.238], legacy: [4.79, 2.06, 1.565], altis: [4.571, 2.084, 1.512], aventador: [4.842, 2.154, 1.137], ae86: [4.235, 1.693, 1.34],
  chiron: [4.559, 2.02, 1.233], jp4: [4.521, 2.19, 1.854], k2: [3.822, 2.066, 2.137], p8: [5.457, 2.165, 1.847] }; // 輕量車量的長、寬、高（公尺；車身中心在原點）
const VDL_SEED = 7000; // 停車場的車用自己的亂數（不要跟環山路的一樣）
function vdLotCar(n, fill = 0.66) { if (lotHash(n + VDL_SEED, 3) >= fill) return null; const k = lotKind(n + VDL_SEED); return k && LOT_DIMS[k] ? { k, paint: lotLook(k, n + VDL_SEED).paint } : null; } // 三分之二的格子有車
let RCROWD = null; // 第 92 批：休息站、停車場走來走去的人和動物（vdcrowd）
const VDL = { t: 0, q: { x: 0, z: 0 }, live: new Map(), pool: new Map(), want: [], busy: false, N: 8, R: 26, built: 0 };
function vdStep(dt) {
  const V = VDV; if (!V || !DRIVE.on) return; const st = V.st;
  const wk = walker && walker.mode !== 'off' && walker.character, p = wk ? walker.character.group.position : tripS?.car?.position;
  if (!p) { st.on = st.high = false; st.r = -1; return; }
  if (indoor || RACE.on) { st.on = st.high = false; st.r = -1; st.py = p.y; st.px = 1e9; st.pz = 1e9; }
  else {
    const y = V.at(p.x, p.z, p.y);
    st.on = y != null && Math.abs(y - p.y) < 1.2; st.high = st.on && y - PW.groundAt(p.x, p.z) > 3;
    st.py = p.y; st.px = p.x; st.pz = p.z;
    st.r = st.on ? V.Q.r : -1; st.s = V.Q.s; st.u = V.Q.u; // 第 93 批：在哪一條路（0＝主線）、s、u（國道警察照這個追你）
  }
  if (dcam && V.cull) V.cull(dcam.position.x, dcam.position.y, dcam.position.z); // 遠的停車場、休息站的車、整個休息站：太遠不畫
  // 第 92 批：ETC 門架（交流道下去前；Nick「要過一個ETC站」）：開過去嗶一聲（免費，不扣錢）
  const Q = V.Q;
  if (st.on && Q.r === 0 && Math.abs(Q.u) < V.HW && /* 第 94 批：路變寬 */ V.etc?.length) {
    const s = Q.s, s0 = st.es;
    if (s0 != null && Math.abs(s - s0) < 30) for (const e of V.etc) if ((s0 - e.s) * (s - e.s) < 0) { mrtSnd('beep'); (wk ? walker : drv)?.toast('ETC 嗶！（免費）', 2200); st.etcN = (st.etcN || 0) + 1; }
    st.es = s;
  } else st.es = null;
  vdLotStep(dt);
}
function vdLotPut(l, c) { l.setLook(lotLook(c.k, c.j + VDL_SEED)); l.car.position.set(c.x, (c.y || 0) + 0.03, c.z); l.car.rotation.set(0, c.h, 0); l.car.visible = true; VDV.lot.hide(c.inst); VDL.live.set(c, { l, k: c.k }); }
function vdLotStep(dt) {
  const L = VDV.lot; VDL.t -= dt; if (VDL.t > 0 || VDL.busy) return; VDL.t = 0.25;
  const q = VDL.q, W = VDL.want; W.length = 0;
  if (LOT_ME(q) && !VDV.st.high && !indoor) {
    const dx = q.x - VD_LOT.x, dz = q.z - VD_LOT.z;
    if (dx * dx + dz * dz < (VD_LOT.r + VDL.R) ** 2 || inRest(q.x, q.z, VDL.R)) { const R2 = VDL.R * VDL.R; for (const c of L.cars) { if (c.bad || c.taken) continue; /* 第 92 批：開走的那台（vdtraffic）不算 */ const ex = c.x - q.x, ez = c.z - q.z, d = ex * ex + ez * ez; if (d < R2) { c.d2 = d; W.push(c); } } if (W.length > VDL.N) { W.sort((a, b) => a.d2 - b.d2); W.length = VDL.N; } }
  }
  for (const [c, e] of VDL.live) if (!W.includes(c)) { e.l.car.visible = false; if (!c.taken) L.show(c.inst); VDL.live.delete(c); let a = VDL.pool.get(e.k); if (!a) VDL.pool.set(e.k, (a = [])); a.push(e.l); }
  for (const c of W) {
    if (VDL.live.has(c)) continue;
    const a = VDL.pool.get(c.k), l = a && a.pop(); if (l) { vdLotPut(l, c); continue; }
    if (!LOD_CARS[c.k] || !TR) { c.bad = true; continue; }
    VDL.busy = true; // 一次做一台（下一次 0.25 秒以後再看）
    LOD_CARS[c.k].load().then((d) => { VDL.busy = false; if (!TR || !VDV) return; const l2 = buildLodCar(c.k, d, lotLook(c.k, c.j + VDL_SEED)); l2.car.name = 'vdlot-' + c.k; l2.car.visible = false; TR.scene.add(l2.car); VDL.built++; let a2 = VDL.pool.get(c.k); if (!a2) VDL.pool.set(c.k, (a2 = [])); a2.push(l2); VDL.t = 0; })
      .catch((e) => { VDL.busy = false; c.bad = true; console.warn('停車場的車做不出來', e); });
    return;
  }
}
function vdLotOff() { if (!VDV) return; for (const [c, e] of VDL.live) { e.l.car.visible = false; if (!c.taken) VDV.lot.show(c.inst); let a = VDL.pool.get(e.k); if (!a) VDL.pool.set(e.k, (a = [])); a.push(e.l); } VDL.live.clear(); }
// ==== 第 92 批：高架橋上的車（vdtraffic.js）：少許的車（主線最多 6 台）、從車店挑、跑車開快一點；休息站有車進來、停著的倒車開走 ====
//   輕量車跟停車場近的車（VDL）用同一個池子（同一種車的輕量車拿來就用：停著的那台開走的時候不用再做一台）；一次做一台
let VDT = null, VDT_ON = true; // VDT_ON：測試開路的時候先關掉（viaduct-test 第 3、4、5 段只看路）
const VDTR = { me: { x: 0, y: 0, z: 0, on: false }, R: 700, ms: 0, n: 0, avg: 0, F: new THREE.Frustum(), M: new THREE.Matrix4(), v: new THREE.Vector3() };
const vdtSeen = (c) => VDTR.F.containsPoint(VDTR.v.set(c.x, c.y + 0.7, c.z)); // 鏡頭看得到（開到盡頭的車：看得到才停著等）
function vdtKind(n) { // 跑車、超跑多一點（高速公路上比較看得到）：28% 從跑車（SUPRA、GT-R⋯ 1 份；超跑 0.4 份）挑
  if (lotHash(n, 5) < 0.28) { const F = lotKinds().filter((e) => npcFast(e[0]) > 0); let tot = 0; for (const e of F) tot += npcFast(e[0]) === 2 ? 0.4 : 1; let r = lotHash(n, 6) * tot; for (const e of F) { r -= npcFast(e[0]) === 2 ? 0.4 : 1; if (r <= 0) return e[0]; } }
  return lotKind(n);
}
function vdtPick(k, n) { if (!k || !LOT_DIMS[k] || !LOD_CARS[k]) return null; return { k, look: lotLook(k, n), fast: npcFast(k), d: LOT_DIMS[k] }; }
// 第 93 批：國道警察（GC8 白底紅條、車頂警示燈；police.js makePoliceCar('hwy')）：自己一個池子；警笛用 police-ai 的（同一個聲音、同一條總輸出）
const VCOP = { pool: [], sir: new Map(), made: 0 };
function copFree(c) { const m = c.obj; c.obj = null; if (m) { m.group.visible = false; m.setLights(false); VCOP.pool.push(m); } const sr = VCOP.sir.get(c.id); if (sr) { sr.stop(); VCOP.sir.delete(c.id); } }
function copGet(c) { let m = VCOP.pool.pop(); if (!m) { m = makePoliceCar('hwy'); m.group.name = 'hwy-police'; VCOP.made++; } if (!m.group.parent) TR.scene.add(m.group); c.obj = m; return m; }
function copSiren(c, me) { // 追你的那台：警笛（越近越大聲、左右）
  let sr = VCOP.sir.get(c.id); const g0 = c.chase && c.lights && police && dcam ? police.sirenGain() : 0;
  if (!g0) { if (sr) { sr.stop(); VCOP.sir.delete(c.id); } return; }
  if (!sr) { sr = police.siren(c.id % 7 + 3); if (!sr) return; VCOP.sir.set(c.id, sr); }
  const dx = c.x - me.x, dz = c.z - me.z, d = Math.hypot(dx, dz), near = Math.max(0, 1 - d / 320);
  dcam.getWorldDirection(VDTR.v); const a = Math.atan2(-dz, dx) - Math.atan2(-VDTR.v.z, VDTR.v.x), pan = Math.max(-0.8, Math.min(0.8, -Math.sin(a) * 0.75));
  sr.set(g0 * near * near, 800 + 2400 * near, pan, 0);
}
function vdtFree(c) { const l = c.obj; if (!l) return; l.car.visible = false; c.obj = null; let a = VDL.pool.get(c.k); if (!a) VDL.pool.set(c.k, (a = [])); a.push(l); }
function vdtGet(c) { // 池子裡有就拿；沒有就做一台（停車場那邊在做就等）
  const a = VDL.pool.get(c.k), l = a && a.pop();
  if (l) { l.setLook(c.look); c.obj = l; return l; }
  if (VDL.busy || !LOD_CARS[c.k] || !TR) return null;
  VDL.busy = true;
  LOD_CARS[c.k].load().then((d) => { VDL.busy = false; if (!TR || !VDV) return; const l2 = buildLodCar(c.k, d, c.look); l2.car.name = 'vdlot-' + c.k; l2.car.visible = false; TR.scene.add(l2.car); VDL.built++; let a2 = VDL.pool.get(c.k); if (!a2) VDL.pool.set(c.k, (a2 = [])); a2.push(l2); })
    .catch((e) => { VDL.busy = false; c.needObj = false; console.warn('高架上的車做不出來', e); });
  return null;
}
function vdTrafficStep(dt) {
  const V = VDV; if (!V || !DRIVE.on || typeof createVdTraffic !== 'function') return;
  if (!VDT_ON) { if (VDT && VDT.cars.length) vdTrafficOff(); return; }
  const t0 = performance.now();
  if (!VDT) VDT = createVdTraffic(V, {
    pick: (n, k) => vdtPick(k || vdtKind(n), n), lotPick: (c) => vdtPick(c.k, c.j + VDL_SEED), heightAt: (x, z) => VIL.heightAt(x, z), seen: vdtSeen,
    onTake: (c) => { const e = VDL.live.get(c); if (e) { VDL.live.delete(c); e.l.car.visible = false; let a = VDL.pool.get(e.k); if (!a) VDL.pool.set(e.k, (a = [])); a.push(e.l); } }, // 近的那台輕量車放回池子（開走的那台馬上拿去用）
    onGive: (c) => { V.lot.show(c.inst); V.lot.cols[c.inst].off = false; },
    copDims: () => LOT_DIMS.gc8, wanted: () => (police && police.state === 'wanted' ? police.wanted : 0), // 第 93 批：國道警察
    copSeen: () => police?.seenBy(), caught: () => !!police?.catchBy('hwy'), copHit: (c) => police?.crime('cop', { x: c.x, z: c.z }),
  });
  const me = VDTR.me, wk = walker && walker.mode !== 'off' && walker.character, p = wk ? walker.character.group.position : tripS?.car?.position;
  me.on = !!p && !indoor && !RACE.on && !APTU.on && !MRTS.lvl && !sleep;
  if (p) { me.x = p.x; me.y = p.y; me.z = p.z; }
  me.r = me.on && V.st.on ? V.st.r : -1; me.s = V.st.s; me.u = V.st.u; me.walk = !!wk; me.v = wk ? 0 : Math.abs(drv?.telemetry().v || 0); // 第 93 批：國道警察要知道你在主線上哪裡
  if (dcam) { dcam.updateMatrixWorld(); VDTR.M.multiplyMatrices(dcam.projectionMatrix, dcam.matrixWorldInverse); VDTR.F.setFromProjectionMatrix(VDTR.M); }
  VDT.update(dt, me);
  for (const c of VDT.gone) (c.cop ? copFree : vdtFree)(c);
  const R2 = VDTR.R * VDTR.R;
  for (const c of VDT.cars) {
    const far = (c.x - me.x) ** 2 + (c.z - me.z) ** 2 > R2;
    if (c.cop) { // 第 93 批：國道警察
      const m = c.obj || copGet(c); if (c.needObj) c.needObj = false;
      m.group.visible = !far; if (far) { copSiren(c, me); continue; }
      m.group.position.set(c.x, c.y + 0.03, c.z); m.group.rotation.set(0, c.h, c.pitch); m.setLights(!!c.lights); m.update(dt); copSiren(c, me);
      continue;
    }
    if (!c.obj && (!far || c.needObj)) vdtGet(c);
    const l = c.obj; if (!l) continue;
    if (c.needObj) { c.needObj = false; if (c.lot) { V.lot.hide(c.lot.inst); V.lot.cols[c.lot.inst].off = true; } } // 輕量車放好了：停著的那台藏起來（換成這台）
    l.car.visible = !far; if (far) continue;
    l.car.position.set(c.x, c.y + 0.03, c.z); l.car.rotation.set(0, c.h, c.pitch); l.setRoll(c.roll);
  }
  // 碰撞：開車＝給 drv（同一層的）；走路＝放進 walker 的 movers（npcStep 這一格已經放好別的）
  if (drv) drv.removeColliders('vdtraffic');
  if (me.on && VDT.cars.length) {
    if (drv && walker?.mode === 'off') drv.addColliders(VDT.colliders(p.x, p.z, 30, p.y), 'vdtraffic');
    else if (wk && NPC) { const tc = VDT.colliders(p.x, p.z, 12, p.y); for (let i = 0; i < tc.length; i++) NPC.MOV.push(tc[i]); }
  }
  const ms = performance.now() - t0; VDTR.ms = ms; VDTR.n++; VDTR.avg += (ms - VDTR.avg) / Math.min(VDTR.n, 300);
}
// ==== 第 92 批：停車場、休息站走來走去的人和三隻動物（vdcrowd.js）====
const RCR = { me: { x: 0, y: 0, z: 0, on: false, walk: false, car: null }, car: { x: 0, z: 0, h: 0, v: 0, hx: 2.2, hz: 0.9 }, ms: 0, n: 0, avg: 0 };
function crowdHit(a, speed) { // 開太快閃不掉：倒下去再爬起來（卡通的，沒有血）；動物不算犯罪；第 93 批起在高架上（休息站）也算（國道警察會來）
  engineAudio.crash({ strength: Math.min(0.3, 0.06 + speed / 40), glass: 0 });
  if (a.animal) { drv?.toast(speed > 6 ? '撞到小動物了！牠會自己爬起來' : '小心，有小動物！', 1800); return; }
  drv?.toast(speed > 6 ? '撞到人了！開慢一點' : '小心，有人！', 1800);
  police?.crime('hit', { x: a.x, z: a.z, age: 'adult', animal: '' });
}
function crowdStep(dt) {
  const V = VDV; if (!V || !DRIVE.on || typeof createVdCrowd !== 'function') return;
  const t0 = performance.now();
  if (!RCROWD) RCROWD = createVdCrowd(V, { lot: VD_LOT, cols: [V.cols, VIL.colliders], heightAt: (x, z) => VIL.heightAt(x, z), scene: TR.scene,
    makePerson: (look) => buildCharacter(look || randomLook(Math.random)), makeAnimal: (look) => buildAnimal(look), onHit: crowdHit });
  const me = RCR.me, wk = walker && walker.mode !== 'off' && walker.character, p = wk ? walker.character.group.position : tripS?.car?.position;
  me.on = !!p && !indoor && !RACE.on && !APTU.on && !MRTS.lvl && !sleep;
  if (p) { me.x = p.x; me.y = p.y; me.z = p.z; }
  me.walk = !!wk; me.car = null;
  if (!wk && drv) { const t = drv.telemetry(), ci = drv.carInfo, CX = (ci.nose + ci.tail) / 2, c = RCR.car; c.x = t.x + Math.cos(t.heading) * CX; c.z = t.z - Math.sin(t.heading) * CX; c.h = t.heading; c.v = t.v; c.hx = ci.len / 2; c.hz = ci.halfW; me.car = c; }
  RCROWD.update(dt, me);
  if (wk && me.on && NPC) { const tc = RCROWD.colliders(p.x, p.z, 10, p.y); for (let i = 0; i < tc.length; i++) NPC.MOV.push(tc[i]); }
  const ms = performance.now() - t0; RCR.ms = ms; RCR.n++; RCR.avg += (ms - RCR.avg) / Math.min(RCR.n, 300);
}
function vdTrafficOff() { if (!VDT) return; VDT.clear(); for (const c of VDT.gone) (c.cop ? copFree : vdtFree)(c); VDT.gone.length = 0; drv?.removeColliders('vdtraffic'); }
function hillsStep(dt) {
  const H = VIL?.hills; if (!H || !DRIVE.on) return;
  const wk = walker && walker.mode !== 'off' && walker.character, p = wk ? walker.character.group.position : tripS?.car?.position;
  if (p) H.level(p.y);
  H.update(dt, indoor ? null : dcam, TR.scene);
  if (!p || wk || !drv) return;
  const d = H.depth(p.x, p.z);
  if (d > 0.4 && !HLS.sea) { HLS.sea = true; drv.toast('前面是海，倒車回去', 2600); } else if (d < 0.1) HLS.sea = false;
}
// ==== 大地圖（bigmap.js；Nick 2026-10-10「可以瀏覽完整地圖」「大地圖OK」，草稿 https://claude.ai/artifact/VF5wb2U1PpAnzBRyJsSSW6）====
// 開車、走路：點右上角的小地圖（下面寫「🗺 大地圖」）→ 大地圖（車子自己慢慢停、走路的人站著）；點地方 →「去這裡」＝目的地（setDest）
// 賽車場比賽：點小地圖＝小地圖變成整個賽道（比賽不會停）、再點一下回來；小地圖上的對手是有號碼的點（號碼＝名次：前面紅、後面灰）
// 越野賽、400 公尺、被抓、在房子裡面、自動開車的時候：小地圖不能點
let BIGMAP = null;
const MAPT = { drv: null, wk: null, d: null, w: null, whole: false, box: null, marks: [], race: null };
const MAP_BIG = { label: '🗺 大地圖', onClick: () => bigOpen() }, MAP_LAP = { label: '看整個賽道', onClick: () => lapView(true) }, MAP_BACK = { label: '回來', onClick: () => lapView(false) };
const mapWalking = () => !!walker && walker.mode === 'walk';
function bigMake() {
  if (BIGMAP || !VIL) return BIGMAP;
  BIGMAP = createBigMap({ parent: stage, world: VIL, layer: () => MAPT.layer || (MAPT.layer = walker?.mapLayer), // 小地圖同一張底圖
    me: () => { if (mapWalking()) { const t = walker.telemetry(); return { x: t.x, z: t.z, h: t.heading }; } const t = drv?.telemetry(); return t ? { x: t.x, z: t.z, h: t.heading } : null; },
    route: () => (mapWalking() ? walker.route : drv?.route),
    dots: () => [police?.markers, MAPT.race ? MAPT.marks : null, NET.on ? NET_GST.dots : null, NET.on ? NET.marks : null], // 朋友的家（第 21 批）、一起開車的朋友（名字寫在點旁邊）
    dest: () => TRIAL_FREE ? null : tripDest, // 試玩也能移到已經在導航的地方
    onGo: chooseDestination,
    onOpen: () => { document.body.classList.add('bigmap'); if (mapWalking()) walker.setInput({ x: 0, y: 0 }); else drv?.setInput({ throttle: 0, brake: 0.5, steer: 0 }); }, // 車子自己慢慢停
    onClose: () => { document.body.classList.remove('bigmap'); walker?.setInput(null); if (!ciRace && !orRace) drv?.setInput(null); },
  });
  return BIGMAP;
}
function bigOpen() { if (mapMode() === MAP_BIG) bigMake()?.open(); }
function lapView(on) { // 賽車場：小地圖看整個賽道
  MAPT.whole = !!on;
  if (on && !MAPT.box) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; const r = (VIL.roads || []).filter((r) => r.kind === 'circuit').sort((a, b) => b.pts.length - a.pts.length)[0]; for (const [x, z] of r ? r.pts : []) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } MAPT.box = r ? { x0: x0 - 20, x1: x1 + 20, z0: z0 - 20, z1: z1 + 20 } : null; }
  drv?.setMapView(on ? MAPT.box : null); MAPT.d = null; // 字下一格換
}
// 現在點小地圖做什麼：MAP_BIG（大地圖）、MAP_LAP／MAP_BACK（賽車場）、null（不能點）
function mapMode() {
  if (!DRIVE.on || indoor || jailed() || doorFade) return null;
  if (mapWalking()) return MAP_BIG;
  if (!drv || walker?.mode && walker.mode !== 'off') return null;
  if (ciRace) return MAPT.whole ? MAP_BACK : MAP_LAP;
  if (orRace || (race && race.phase && race.phase !== 'idle')) return null;
  const t = drv.telemetry(); if (t.auto || t.paused) return null;
  return MAP_BIG;
}
function mapStep() {
  if (BIGMAP?.isOpen && (!DRIVE.on || mapMode() !== MAP_BIG)) BIGMAP.close(); // 回車庫、被抓、上下車了：關掉
  if (MAPT.drv !== drv) { MAPT.drv = drv; MAPT.d = null; MAPT.whole = false; MAPT.race = null; }
  if (MAPT.wk !== walker) { MAPT.wk = walker; MAPT.w = null; }
  const m = mapMode(), md = m && !mapWalking() ? m : null, mw = m && mapWalking() ? m : null;
  if (drv && MAPT.d !== md) { MAPT.d = md; drv.setMapTap(md); }
  if (walker && MAPT.w !== mw) { MAPT.w = mw; walker.setMapTap(mw); }
  // 賽車場的對手點（每一格只改數字，不 new）
  const R = ciRace;
  if (R !== MAPT.race) {
    if (MAPT.whole && !R) lapView(false);
    MAPT.race = R; if (drv) drv.setMarkers(R ? MAPT.marks : null, 'race');
    if (R) { MAPT.marks.length = R.ais.length; for (let i = 0; i < R.ais.length; i++) MAPT.marks[i] = MAPT.marks[i] || { x: 0, z: 0, fill: '#e5484d', ring: '#ffffff', r: 6.5, label: 1, on: true }; }
  }
  if (R) {
    const me = R.me, ahead = (c) => (c.fin != null ? -1e9 + c.fin : -c.p); // 跑完的照時間，沒跑完的照跑多遠（小的在前面）
    for (let i = 0; i < R.ais.length; i++) {
      const a = R.ais[i], m = MAPT.marks[i], ka = ahead(a); let n = 1;
      if (ahead(me) < ka) n++;
      for (let j = 0; j < R.ais.length; j++) if (j !== i && ahead(R.ais[j]) < ka) n++;
      m.x = a.x; m.z = a.z; m.label = n; m.fill = ka < ahead(me) ? '#e5484d' : '#6b7280';
    }
  }
}
// 走路的時候 body.walking（garage.css：全螢幕的時候去哪裡那一排放到搖桿上面，不要蓋到搖桿）
function bodyWalking(on) { if (on !== bodyWalking.on) { bodyWalking.on = on; document.body.classList.toggle('walking', on); } }
// ---- 第 25 批：駕駛座的後照鏡照出後面真的東西（Nick 2026-10-21「第一人稱駕駛的時候 後照鏡要真的顯示後方景色 有車子也要顯示出來 且會跟著開車方向移動」）----
// 一台往後看的相機（駕駛眼睛的高度、車子正中間；畫的時候自己的車藏起來）畫到一張 512×170 的圖；車內後照鏡、左右兩面照後鏡各拿這張圖的一塊（左右相反＝鏡子）
// 只有駕駛座視角才畫、三格畫一次（每次約 90–110 calls、0.45M 三角形）；照後鏡（S.mats.mirrorGlass 那幾片）換成這張圖，離開駕駛座視角就換回原本的
const MIR_TH = Math.tan((32 * Math.PI) / 180), MIR_W = 512, MIR_H = 170, MIR_TV = (MIR_TH * MIR_H) / MIR_W; // 相機左右各 32 度
const MIR_EYE = [0, 1.1, 0], MIR = { on: false, S: null, rt: null, cam: null, mat: null, list: [], n: 0, calls: 0, tris: 0, v: new THREE.Vector3(), w: new THREE.Vector3(), m: new THREE.Matrix4() };
// o（車身底下的 mesh）：照它在車身上的範圍（z 左右、y 上下）算 uv＝這面鏡子看得到圖的哪一塊；t0～t1＝往左幾度的 tan（左＝正）、s＝往上（中間往下一點）
function mirUV(S, o, t0, t1, s0) {
  const g = o.geometry, p = g.attributes.position, n = p.count;
  MIR.m.copy(S.body.matrixWorld).invert().multiply(o.matrixWorld);
  let z0 = Infinity, z1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  const zy = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { const v = MIR.v.fromBufferAttribute(p, i).applyMatrix4(MIR.m); zy[i * 2] = v.z; zy[i * 2 + 1] = v.y; z0 = Math.min(z0, v.z); z1 = Math.max(z1, v.z); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); }
  const zw = Math.max(1e-4, z1 - z0), yw = Math.max(1e-4, y1 - y0), sh = ((t1 - t0) * yw) / zw, uv = new Float32Array(n * 2); // 上下看多少照鏡子的長寬比
  for (let i = 0; i < n; i++) { // 往後看的相機：圖的右邊＝車子的左邊；鏡子左右相反：鏡子左邊（z 小）看左邊（t 大）
    const t = t1 - ((zy[i * 2] - z0) / zw) * (t1 - t0), q = s0 + ((zy[i * 2 + 1] - y0) / yw - 0.5) * sh;
    uv[i * 2] = 0.5 + t / (2 * MIR_TH); uv[i * 2 + 1] = 0.5 + q / (2 * MIR_TV);
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}
function mirrorSet(on) {
  for (const e of MIR.list) { e.o.material = e.mat; if (e.cab) e.o.visible = false; } // 換回原本的
  MIR.list.length = 0; MIR.on = false; MIR.S = null;
  const S = tripS; if (!on || !S?.body) return;
  const ty = LOOK?.level > 0 && LOOK.half ? THREE.HalfFloatType : THREE.UnsignedByteType; // 第 29 批：畫質「漂亮」「最真實」用半精度（太陽比較亮，畫到這裡不會白掉）
  if (MIR.rt && MIR.rt.texture.type !== ty) { MIR.rt.dispose(); MIR.rt = null; }
  if (!MIR.rt) {
    MIR.rt = new THREE.WebGLRenderTarget(MIR_W, MIR_H, { depthBuffer: true, type: ty });
    if (!MIR.cam) MIR.cam = new THREE.PerspectiveCamera((2 * Math.atan(MIR_TV) * 180) / Math.PI, MIR_W / MIR_H, 0.3, 200);
    if (!MIR.mat) MIR.mat = new THREE.MeshBasicMaterial({ map: MIR.rt.texture, side: THREE.DoubleSide, fog: false }); else MIR.mat.map = MIR.rt.texture;
  }
  S.body.updateMatrixWorld(true);
  const cm = S.cabin?.userData.mirror;
  if (cm) { mirUV(S, cm, -0.3, 0.3, -0.035); MIR.list.push({ o: cm, mat: cm.material, cab: true }); cm.material = MIR.mat; cm.visible = true; } // 車內：正後面左右各 17 度
  const gl = S.mats?.mirrorGlass;
  if (gl) S.body.traverse((o) => {
    if (!o.isMesh || o.material !== gl || !o.geometry.attributes.position) return;
    o.getWorldPosition(MIR.w); S.body.worldToLocal(MIR.w);
    if (MIR.w.z < 0) mirUV(S, o, 0.1, 0.52, -0.04); else mirUV(S, o, -0.52, -0.1, -0.04); // 左邊那面看左後方（6～27 度），右邊看右後方
    MIR.list.push({ o, mat: gl }); o.material = MIR.mat;
  });
  MIR.on = true; MIR.S = S; MIR.n = 0;
}
function mirrorStep() {
  const want = !!(DRIVE.on && tripS?.car?.visible && !HOP.on && (PAX.on ? SCAM.mode === 'eye' : drv && drv.cameraMode === 'eye')); // 第 57 批：坐別的位子的第一人稱也照後面
  if (want !== MIR.on || (want && MIR.S !== tripS)) mirrorSet(want);
  if (!MIR.on || !MIR.list.length || MIR.n++ % 3) return; // 三格畫一次；沒有鏡子（第 56 批：沙灘車、怪獸卡車）就不畫
  const S = MIR.S, e = dEye?.eye || MIR_EYE;
  S.body.updateMatrixWorld(true);
  MIR.cam.position.set(e[0], e[1], 0).applyMatrix4(S.body.matrixWorld);
  MIR.v.set(e[0] - 10, e[1], 0).applyMatrix4(S.body.matrixWorld); MIR.cam.up.set(0, 1, 0); MIR.cam.lookAt(MIR.v);
  S.car.visible = false; // 自己的車不畫（不然看到的是自己的車尾）
  renderer.setRenderTarget(MIR.rt); renderer.render(TR.scene, MIR.cam); renderer.setRenderTarget(null);
  S.car.visible = true;
  MIR.calls = renderer.info.render.calls; MIR.tris = renderer.info.render.triangles;
}
// ==== 第 56 批：沙灘車（Z2）騎的人：你自己的樣子＋安全帽，坐在座椅上、手握把手（跟著轉）、腳踩腳踏板（z2-spec.js：Z2_RIDE、Z2_ride、Z2_steer）====
//   騎著（walker 收起來、你的人藏起來＝坐在車上）才放上去；第一人稱（鏡頭在眼睛往前 6 公分）第 90 批起也畫人、頭藏起來（看得到手握把手）；下車、回車庫頁就拿下來
//   400 公尺直線加速（race.src.js enterRace）也騎在上面：riderOn(S)；比完回車庫頁 riderOff()
//   第 62 批：N4 街車也是騎的（moto-spec.js：MOTO_RIDE、motoRide、motoSteer，n4-spec.js 包成一樣的介面）：RIDES[key]；換車就重新量眼睛
const RIDES = { z2: { R: Z2_RIDE, ride: Z2_ride, steer: Z2_steer, eye: Z2_eye, fp: [0.15, 0.05, 15] }, n4: { R: N4_RIDE, ride: N4_ride, steer: N4_steer, eye: N4_eye, fp: [0.15, 0.05, 15] },
  mtb: { R: MTB_RIDE, ride: MTB_ride, steer: MTB_steer, eye: MTB_eye, fp: [0.22, 0.05, 22] }, road: { R: ROAD_RIDE, ride: ROAD_ride, steer: ROAD_steer, eye: ROAD_eye, fp: [0.15, 0.05, 15] } }; // 第 67 批：腳踏車（bike-spec.js；steer 也讓曲柄跟著後輪轉）
// fp＝第一人稱的鏡頭（第 90 批）：[從眼睛往後幾公尺, 往上幾公尺, 再往下看幾度]：再往後會看到自己的脖子、肩膀
const RIDER = { C: null, lk: null, k: null, S: null, SK: null, eye: [0, 0, 0] };
const riderLook = () => { const L = meLook(); return { ...L, ...Z2_helmet(L) }; }; // 騎沙灘車戴安全帽（你自己的帽子就是安全帽：照它的顏色）
function riderMake(k = cur) { // 第一次騎、換了樣子、換了車：做（換）人、量眼睛（第一人稱的鏡頭）
  const L = meLook(), RD = RIDES[k] || RIDES.z2;
  if (RIDER.C && RIDER.lk === L && RIDER.k === k) return RIDER.C;
  try {
    if (!RIDER.C) { RIDER.C = buildCharacter(riderLook(), { state: 'sit', shadow: false, plant: false }); RIDER.C.group.name = 'z2-rider'; RIDER.C.group.userData.seated = true; } // 第 57 批：seated＝車子釋放前先拿下來（disposeCar）
    else RIDER.C.setLook(riderLook());
    RIDER.lk = L; RIDER.k = k; RD.eye(RIDER.C, RIDER.eye);
  } catch (e) { console.error(e); RIDER.C = null; }
  return RIDER.C;
}
function riderOn(Sx, vis = true, k = cur, fp = false) { // fp：第一人稱（第 90 批：人照樣畫、頭藏起來，看得到手握把手） // 人放到這台車上（車身底下，跟著懸吊晃；街車跟著車身往彎裡面倒）
  const RD = RIDES[k] || RIDES.z2, C = riderMake(k); if (!C || !Sx?.body) return null;
  if (C.group.parent !== Sx.body) { if (RIDER.S && RIDER.S !== Sx) riderOff(); Sx.body.add(C.group); C.group.position.fromArray(RD.R.at); C.group.rotation.set(0, 0, 0); RD.ride(C, 0, 1); }
  C.group.visible = vis; if (C.fpHead) C.fpHead(!!fp); RIDER.S = Sx; RIDER.SK = k;
  return C;
}
function riderOff() { if (RIDER.C) { RIDER.C.group.removeFromParent(); RIDER.C.group.visible = false; if (RIDER.C.fpHead) RIDER.C.fpHead(false); } if (RIDER.S?.body) (RIDES[RIDER.SK] || RIDES.z2).steer(RIDER.S.body, 0); RIDER.S = null; }
function riderStep(dt) {
  const ride = !!RIDES[cur] && DRIVE.on && !!drv && !!tripS?.body && tripS.car.visible && walker?.mode === 'off' && walker.character && !walker.character.group.visible;
  if (!ride) { if (RIDER.S) riderOff(); return; }
  const C = riderOn(tripS, true, cur, drv.cameraMode === 'eye'); if (!C) return; // 第 90 批：第一人稱也畫人（頭藏起來）
  const RD = RIDES[cur], s = drv.telemetry().steer; RD.steer(tripS.body, s);
  if (C.group.visible) RD.ride(C, s, dt);
}
function driveFrame(now) {
  const w = stage.clientWidth, h = stage.clientHeight;
  if (dcam.userData.w !== w || dcam.userData.h !== h) { dcam.aspect = w / h; dcam.updateProjectionMatrix(); dcam.userData.w = w; dcam.userData.h = h; if (dEye) dEye.fov = cabinFov(cur, dcam.aspect); }
  const dt = Math.min(0.1, (now - lastD) / 1000 || 0); lastD = now;
  driveStep(dt);
  if (!DRIVE.on) return; // 交給賽道、回車庫了這一格就不畫（車子已經放回原點）
  if (camGo) { // 車店：鏡頭慢慢移去看選的那台車
    camGo.t = Math.min(camGo.T, camGo.t + dt); const s = camGo.t / camGo.T, e = s * s * (3 - 2 * s);
    dcam.position.lerpVectors(camGo.p0, camGo.p1, e); camAt.lerpVectors(camGo.a0, camGo.a1, e); dcam.lookAt(camAt);
    if (camGo.t >= camGo.T) camGo = null;
  }
  if (indoor?.live) { ldIndoorDraw(); return; } // 第 65 批：房子（interiors.js）先畫村子再畫裡面（窗戶、門看得到外面）
  if (indoor) { renderer.render(indoor.scene, dcam); return; } // 警察局、槍店：只畫裡面（自己的燈；村子的地面跟地板重疊，不畫）
  if (LD.b) ldPortal(); // 第 65 批：外面看進開著的門（門洞）
  worldDraw();
}
function worldDraw() { // 村子（開車、走路；第 65 批：房子裡面看出去也是這個）
  GAR.cull(dcam); // 第 21 批：每一層的車只畫看得到的（在塔裡面＝只畫那一層）
  OB?.cull(dcam); // 第 6 批：鏡頭跑到越野車車庫的屋頂上面就不畫屋頂（才看得到裡面的車）
  mirrorStep(); // 第 25 批：駕駛座的後照鏡
  renderer.render(TR.scene, dcam);
}
