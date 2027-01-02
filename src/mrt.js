// mrt.js — 第 78 批（Nick 2026-11-08「內湖的捷運站要從地面建起 要有正反方向的捷運開來開去 要真的可以搭…要可以自己走進捷運站並等車 每過一段時間來一班車」）
// 港墘站大廳與側式月台同層，上方兩座天橋換邊。文德站維持下層大廳、上層月台。
// 文湖線的列車（白色、咖啡色的帶子、4 節、無人駕駛；沒有真的 logo）兩個方向開來開去，每 90 秒一班，到站停 15 秒、車門和月台門一起開。
// 走路可以走上樓梯、過天橋、進大廳、走閘門（嗶一聲，免費）、上月台等車、走進車裡；車門關了就跟著車走（town.src.js 每一格叫 walker.shift），到站走出來、在另一站下車走回街上。
//
//   const M = buildMrt(V, { renderer });      buildNeihu 之後叫（要 V.neihu：資料、roadAt、hillH、inBox）；加進 V.group；街上擋人擋車的東西加進 V.colliders
//   M.update(camera, dt)                       每一格：時間往前、列車的位置、車門、看板；遠的站不畫
//   M.heightAt(x, z) → 高度 | null             站在捷運站的哪一層（月台、樓梯、大廳、天橋、出入口的樓梯；坐在車上＝車廂地板）；不在站裡＝null（town.src.js 的 walkWorld 接）
//   M.at(x, z) → 站的號碼 | -1                 在哪一站的範圍裡（含連廊和出入口）
//   M.cols(si, lvl)                            那一層走路要擋的（1＝大廳、2＝月台；走進去 removeColliders('world')、加這個；下來再加回 V.colliders）
//   M.movers                                   每一格換的碰撞物（月台門的門片、停著的列車的牆；坐車時＝那一節車廂的牆）；walker.setMovers
//   M.step(dt, px, pz, py, walking)            走路的人在哪裡（每一格、walker.update 前面叫）→ 回傳 { shift: [dx, dz, dth] | null, lvl, si, ride, toast, chime, action }
//   M.leave()                                  下車、被搬走（直接回車庫、被抓）：坐車的狀態清掉
//   M.setTime(t) / M.time                      測試用：時間跳到 t（秒；一個循環 180 秒）
//   M.trains() → [{ dir, k, p, s, x, z, stop, open }]  現在在跑的列車（測試）
//   M.rideRef(x, z, h) → [key, 第幾節, lu, lv, lh] | null；M.placeOn(key, ci, lu, lv, lh) → { x, z, y, h } | null   第 94 批：朋友坐同一班車（每支手機的列車照伺服器時間跑，key 一樣）
//   M.animals() → [{ k, si, lvl, sd, st, x, y, z, u, v, ride, … }]  第 87 批：捷運站裡的小動物（opt.makeAnimal＝animals.js buildAnimal；走近內湖才做）
//   M.info                                     { meshes, tris, stations: [...], T, H }
import * as THREE from 'three';

// 整個包在一個函式裡（打包是把檔案接在一起：名字不要跟別的檔案撞到）
export const { buildMrt, MRT_TEXT, mrtKeepOut, mrtHits, GQ_SPAN, gqMedianHeight } = (() => {

const MRT_TEXT = '全佳世銘單車得安石尚清泉木朋瑞林光福摩絲莫宰洋七宜信議媄華楠苔灣中託銀行世季經貿國頂科技廣場公車停靠區行政歡迎蒞臨圖書館教學大樓自行車行單維修小吃便當動物醫院山泉茶坊飲料店蔬果沙拉早餐晨光蛋餅小龍饅頭餐飲小龍漢堡羊肉爐咖啡麵食藥局便利商藍天房屋雲帆經貿國頂科技廣場臺北市立內湖高級工業職業學校往文德西湖港墘南港展覽館下一班約秒站出口捷運文湖線終點請下車叮咚月台列車進了到大廳閘門嗶免費本站是路線圖動物園木柵萬芳社區醫院辛亥麟光六張犁科技大樓安忠孝復興南京中山國松山機場直劍路內湖公東軟體園區熊貓在等你學港墘阿輝改車廠馬力機開張多喝水一天杯排隊禁止跨越危險請勿進入電扶梯靠右站穩下一班車內湖科學園區港墘站文德站下車馬力機開張一天杯 Wenhu Line No Entry';
const rotOf = (ux, uz) => Math.atan2(-uz, ux);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const TAU = Math.PI * 2, wrapA = (a) => { a = (a + Math.PI) % TAU; return a < 0 ? a + Math.PI : a - Math.PI; };
const SANS = '"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif';

// ---- 尺寸（公尺）----
const YC = 6.0, CEIL1 = 9.4; // 大廳的地板、天花板（高架橋的底是 9.6）
const PL = 30, PV0 = 3.3, PV1 = 10.4; // 月台：長 ±30、月台門在 3.3、後面的牆在 10.4（第 80 批：Nick「捷運等候區大一點」，以前 7.8）
const CU = 22, CV = 11; // 大廳 ±22 × ±11（第 80 批：以前 ±9）
const RAMP = { u0: 0, u1: 12, v0: 4.6, v1: 6.8 }; // 月台 ↔ 大廳的樓梯（兩邊各一條，v 照 ±）
const ESCV = [7.1, 8.5], HOLE1 = 8.8; // 第 80 批（Nick「要有電扶梯跟樓梯可上去」）：樓梯旁邊的電扶梯（往上：大廳 → 月台）；月台地板的洞到 8.8
const ESC_V = 0.55, STEP_D = 0.42; // 電扶梯：每秒走 0.55 公尺（水平）、一階 0.42
const GATE_U = -8; // 閘門那一排
const TRK_V = 1.95; // 兩條軌道離中線多遠（往東的在 +v＝行進方向的右手邊；車廂的外側離月台門 3.3 − 1.95 − 1.28 ＝ 7 公分）
const CAR_L = 13.8, CAR_P = 14.4, CAR_W = 1.28, DOOR_X = 3.6, DOOR_W = 1.3, CAR_H = 3.3; // 車廂：長、間距、半寬、車門在 ±3.6（寬 1.3）、車身高
const PSD_W = 1.9; // 月台門一個口的寬
const GW_W = 0.5, GW_SEE = 260; // 第 94 批：車廂中間的通道（半寬）；列車離鏡頭超過 GW_SEE 公尺就不畫通道
const H = 90, DWELL = 15, VM = 36, ACC = 2.0, CYCLE = 180; // 每 90 秒一班、停 15 秒；第 79 批：最快 36 m/s（130 公里）、平均 2.0 m/s²（S 形：起步、進站慢慢來），港墘→文德約 46 秒（以前 65 秒）
const DOOR_U = []; for (let i = 0; i < 4; i++) for (const d of [-DOOR_X, DOOR_X]) DOOR_U.push((i - 1.5) * CAR_P + d);
// 顏色（0–1）；第 94 批（Nick「捷運站顏色鮮豔一點太淡了」）：牆（WALL）杏色、月台地板（TILE）暖的沙色、大廳和樓梯的地板（TILE2）水藍、屋頂（ROOFC）文湖線的咖啡色、月台後面的牆的顏色更鮮豔（以前幾乎都是白、灰）
const WHITE = [0.93, 0.93, 0.91], WALL = [0.95, 0.56, 0.24], CONC = [0.66, 0.64, 0.60], TILE = [0.80, 0.48, 0.26], TILE2 = [0.24, 0.52, 0.68], ORA = [0.89, 0.40, 0.12], DARK = [0.22, 0.23, 0.25], STEEL = [0.60, 0.63, 0.66], ALU = [0.76, 0.78, 0.80], GLS = [0.74, 0.86, 0.90], GLSD = [0.30, 0.42, 0.50], BROWN = [0.47, 0.30, 0.17], SEAT = [0.17, 0.33, 0.66], YEL = [0.96, 0.80, 0.15], RED = [0.85, 0.15, 0.12], GREEN = [0.25, 0.70, 0.35];
const LGRY = [0.84, 0.86, 0.87], TGRN = [0.12, 0.58, 0.40], WBAND = [0.10, 0.11, 0.13], ROOFC = [0.64, 0.38, 0.17], TEAL = [0.0, 0.68, 0.72], PEACH = [1.0, 0.52, 0.24], LEMON = [1.0, 0.84, 0.12], SKY = [0.22, 0.58, 0.98], NAVY = [0.13, 0.25, 0.56], RUBBER = [0.08, 0.08, 0.09]; // 第 80 批：列車（淺灰、綠色帶子、黑色窗帶）、屋頂、月台的顏色
// 文湖線真的站名（路線圖用；站名不是商標）
const WENHU = ['動物園', '木柵', '萬芳社區', '萬芳醫院', '辛亥', '麟光', '六張犁', '科技大樓', '大安', '忠孝復興', '南京復興', '中山國中', '松山機場', '大直', '劍南路', '西湖', '港墘', '文德', '內湖', '大湖公園', '葫洲', '東湖', '南港軟體園區', '南港展覽館'];

// ---- 幾何（頂點色；本地座標 u（沿軌道）、y（世界高度）、v（橫過軌道，+v＝往東走的右手邊）----
function mesher() {
  const P = [], N = [], UV = [], C = [], I = [];
  const quad = (a, b, c, d, col) => {
    const k = P.length / 3, ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], vx = d[0] - b[0], vy = d[1] - b[1], vz = d[2] - b[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    const flat = Math.abs(ny) > 0.7;
    [a, b, c, d].forEach((p) => { P.push(p[0], p[1], p[2]); N.push(nx, ny, nz); UV.push(flat ? p[0] : Math.abs(nx) > 0.7 ? p[2] : p[0], flat ? p[2] : p[1]); C.push(col[0], col[1], col[2]); });
    I.push(k, k + 1, k + 2);
    if (c !== d) I.push(k, k + 2, k + 3); // tri 共用四角形的法線與 UV，不送出零面積的後半片。
  };
  const hq = (u0, u1, v0, v1, y, col, up = true) => (up ? quad([u0, y, v1], [u1, y, v1], [u1, y, v0], [u0, y, v0], col) : quad([u0, y, v0], [u1, y, v0], [u1, y, v1], [u0, y, v1], col)); // 平的：朝上／朝下
  const vqU = (u, v0, v1, y0, y1, col, neg = true) => (neg ? quad([u, y0, v0], [u, y0, v1], [u, y1, v1], [u, y1, v0], col) : quad([u, y0, v1], [u, y0, v0], [u, y1, v0], [u, y1, v1], col)); // 直的（u 固定）：朝 −u／+u
  const vqV = (v, u0, u1, y0, y1, col, pos = true) => (pos ? quad([u0, y0, v], [u1, y0, v], [u1, y1, v], [u0, y1, v], col) : quad([u1, y0, v], [u0, y0, v], [u0, y1, v], [u1, y1, v], col)); // 直的（v 固定）：朝 +v／−v
  const bx = (u0, u1, y0, y1, v0, v1, col, faces = null, cols = null) => { // 盒子；faces＝只畫哪幾面（pu nu py ny pv nv）
    const F = (f) => !faces || faces.includes(f), cc = (f) => (cols && (cols[f] || cols._)) || col;
    if (F('pv')) vqV(v1, u0, u1, y0, y1, cc('pv'), true); if (F('nv')) vqV(v0, u0, u1, y0, y1, cc('nv'), false);
    if (F('pu')) vqU(u1, v0, v1, y0, y1, cc('pu'), false); if (F('nu')) vqU(u0, v0, v1, y0, y1, cc('nu'), true);
    if (F('py')) hq(u0, u1, v0, v1, y1, cc('py'), true); if (F('ny')) hq(u0, u1, v0, v1, y0, cc('ny'), false);
  };
  const slopeV = (v, u0, u1, ya, yb, h, col, pos = true) => (pos ? quad([u0, ya, v], [u1, yb, v], [u1, yb + h, v], [u0, ya + h, v], col) : quad([u1, yb, v], [u0, ya, v], [u0, ya + h, v], [u1, yb + h, v], col)); // 斜的直面（樓梯旁邊的牆）
  const slopeY = (u0, u1, v0, v1, ya, yb, col, up = true) => (up ? quad([u0, ya, v1], [u1, yb, v1], [u1, yb, v0], [u0, ya, v0], col) : quad([u0, ya, v0], [u1, yb, v0], [u1, yb, v1], [u0, ya, v1], col)); // 斜的平面（樓梯的頂）
  const stairs = (u0, u1, y0, y1, v0, v1, n, colT, colR) => { // 樓梯：從 (u0, y0) 到 (u1, y1)，n 階（踏板＋立板）
    for (let i = 0; i < n; i++) {
      const ua = u0 + ((u1 - u0) * i) / n, ub = u0 + ((u1 - u0) * (i + 1)) / n, yp = y0 + ((y1 - y0) * i) / n, yt = y0 + ((y1 - y0) * (i + 1)) / n;
      hq(Math.min(ua, ub), Math.max(ua, ub), v0, v1, yt, colT, true);
      vqU(ua, v0, v1, Math.min(yp, yt), Math.max(yp, yt), colR, y1 < y0 ? false : true);
    }
  };
  const prism = (u, v, r, y0, y1, col, n = 8) => { // 第 80 批：切角的柱子（八角）
    for (let i = 0; i < n; i++) { const a0 = ((i + 0.5) / n) * TAU, a1 = ((i + 1.5) / n) * TAU, p0 = [u + r * Math.cos(a0), v + r * Math.sin(a0)], p1 = [u + r * Math.cos(a1), v + r * Math.sin(a1)];
      quad([p1[0], y0, p1[1]], [p0[0], y0, p0[1]], [p0[0], y1, p0[1]], [p1[0], y1, p1[1]], col); }
  };
  const tri = (a, b, c, col) => quad(a, b, c, c, col);
  const geometry = () => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    g.setIndex(I); g.computeBoundingSphere(); return g;
  };
  return { quad, hq, vqU, vqV, bx, slopeV, slopeY, stairs, prism, tri, geometry, get tris() { return I.length / 3; }, get empty() { return !I.length; } };
}
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function fit(g, text, px, maxW) { for (let s = px; s >= 10; s -= 2) { g.font = `700 ${s}px ${SANS}`; if (g.measureText(text).width <= maxW) return s; } return 10; }
function signMat(tex) { const m = new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.22, roughness: 0.6, transparent: true }); m.userData.role = 'sign'; return m; } // 只畫正面（背面透過玻璃看到會是反的字）
function texOf(cv) { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }

// 第 80 批（Nick「捷運等候區大一點顏色也不要那麼單調譬如說禁止跨越區捷運路線圖」）：一站一張 1024² 的圖：路線圖（本站亮起來）、4 張自己編的海報、地上的「下車」「排隊」「禁止跨越」
function routeMap(g, x0, y0, w, h, here) { // 文湖線的路線圖（站名是真的站名）
  g.fillStyle = '#fbfaf6'; g.fillRect(x0, y0, w, h); g.fillStyle = '#8a5a2b'; g.fillRect(x0, y0, w, Math.round(h * 0.2));
  g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.font = `700 ${Math.round(h * 0.13)}px ${SANS}`; g.fillText('文湖線　路線圖', x0 + 18, y0 + h * 0.1); g.textAlign = 'right'; g.font = `600 ${Math.round(h * 0.09)}px ${SANS}`; g.fillText('Wenhu Line', x0 + w - 18, y0 + h * 0.1);
  const n = WENHU.length, lx0 = x0 + 34, lx1 = x0 + w - 34, ly = y0 + h * 0.33, dx = (lx1 - lx0) / (n - 1);
  g.fillStyle = '#8a5a2b'; g.fillRect(lx0, ly - h * 0.03, lx1 - lx0, h * 0.06);
  const fs = Math.max(10, Math.min(Math.round(dx * 0.62), Math.round(h * 0.085)));
  for (let i = 0; i < n; i++) { const x = lx0 + i * dx, me = WENHU[i] === here;
    g.beginPath(); g.arc(x, ly, me ? h * 0.075 : h * 0.042, 0, TAU); g.fillStyle = me ? '#ffd23a' : '#fff'; g.fill(); g.lineWidth = Math.max(2, h * 0.018); g.strokeStyle = me ? '#c0392b' : '#8a5a2b'; g.stroke();
    g.fillStyle = me ? '#c0392b' : '#25272b'; g.textAlign = 'center'; g.font = `${me ? 800 : 600} ${fs}px ${SANS}`;
    [...WENHU[i]].forEach((ch, k) => g.fillText(ch, x, ly + h * 0.13 + k * fs * 1.04)); }
  if (here) { const i = WENHU.indexOf(here); if (i >= 0) { const x = lx0 + i * dx; g.fillStyle = '#c0392b'; g.font = `800 ${Math.round(h * 0.09)}px ${SANS}`; g.textAlign = 'center'; g.fillText('本站', x, ly - h * 0.12); } }
}
function decoAtlas(g, S) {
  const R = {};
  routeMap(g, 0, 0, 1024, 200, S.nm); R.map = [0, 0, 1024, 200];
  const ads = [ // 自己編的海報（沒有真的牌子）
    (x, y, w, h) => { g.fillStyle = '#ffd9e6'; g.fillRect(x, y, w, h); g.fillStyle = '#7ccf7a'; g.fillRect(x, y + h * 0.72, w, h * 0.28); const cx = x + w / 2, cy = y + h * 0.47, r = w * 0.27;
      g.fillStyle = '#222'; for (const q of [-1, 1]) { g.beginPath(); g.arc(cx + q * r * 0.75, cy - r * 0.75, r * 0.32, 0, TAU); g.fill(); } g.fillStyle = '#fff'; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill();
      g.fillStyle = '#222'; for (const q of [-1, 1]) { g.beginPath(); g.ellipse(cx + q * r * 0.4, cy - r * 0.05, r * 0.22, r * 0.3, q * 0.5, 0, TAU); g.fill(); } g.beginPath(); g.arc(cx, cy + r * 0.32, r * 0.12, 0, TAU); g.fill();
      g.fillStyle = '#c2185b'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${Math.round(w * 0.17)}px ${SANS}`; g.fillText('動物園', cx, y + h * 0.12); g.font = `700 ${Math.round(w * 0.1)}px ${SANS}`; g.fillStyle = '#1b5e20'; g.fillText('熊貓在等你！', cx, y + h * 0.86); },
    (x, y, w, h) => { const gr = g.createLinearGradient(x, y, x, y + h); gr.addColorStop(0, '#2b6cb0'); gr.addColorStop(1, '#90cdf4'); g.fillStyle = gr; g.fillRect(x, y, w, h);
      g.fillStyle = 'rgba(255,255,255,0.85)'; for (const [bx, bw, bh] of [[0.08, 0.18, 0.42], [0.3, 0.16, 0.6], [0.5, 0.2, 0.5], [0.74, 0.18, 0.36]]) { g.fillRect(x + w * bx, y + h * (0.88 - bh), w * bw, h * bh); }
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${Math.round(w * 0.13)}px ${SANS}`; g.fillText('內湖科學園區', x + w / 2, y + h * 0.13); g.font = `600 ${Math.round(w * 0.085)}px ${SANS}`; g.fillText('港墘站、文德站下車', x + w / 2, y + h * 0.94); },
    (x, y, w, h) => { g.fillStyle = '#ff8a1f'; g.fillRect(x, y, w, h); g.fillStyle = '#1e1e22'; g.fillRect(x, y + h * 0.62, w, h * 0.06);
      g.fillStyle = '#e53935'; g.beginPath(); g.moveTo(x + w * 0.12, y + h * 0.58); g.lineTo(x + w * 0.2, y + h * 0.44); g.lineTo(x + w * 0.42, y + h * 0.38); g.lineTo(x + w * 0.66, y + h * 0.4); g.lineTo(x + w * 0.88, y + h * 0.5); g.lineTo(x + w * 0.9, y + h * 0.58); g.closePath(); g.fill();
      g.fillStyle = '#222'; for (const q of [0.27, 0.73]) { g.beginPath(); g.arc(x + w * q, y + h * 0.59, w * 0.08, 0, TAU); g.fill(); }
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${Math.round(w * 0.15)}px ${SANS}`; g.fillText('阿輝改車廠', x + w / 2, y + h * 0.14); g.font = `700 ${Math.round(w * 0.1)}px ${SANS}`; g.fillText('馬力機開張！', x + w / 2, y + h * 0.82); },
    (x, y, w, h) => { g.fillStyle = '#26a69a'; g.fillRect(x, y, w, h); const cx = x + w / 2, cy = y + h * 0.5;
      g.fillStyle = '#e0f7fa'; g.beginPath(); g.moveTo(cx, cy - h * 0.22); g.bezierCurveTo(cx + w * 0.32, cy + h * 0.02, cx + w * 0.24, cy + h * 0.2, cx, cy + h * 0.2); g.bezierCurveTo(cx - w * 0.24, cy + h * 0.2, cx - w * 0.32, cy + h * 0.02, cx, cy - h * 0.22); g.fill();
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${Math.round(w * 0.17)}px ${SANS}`; g.fillText('多喝水', cx, y + h * 0.12); g.font = `700 ${Math.round(w * 0.1)}px ${SANS}`; g.fillText('一天 8 杯', cx, y + h * 0.88); },
  ];
  R.ads = ads.map((f, i) => { const r = [i * 256 + 8, 208, i * 256 + 248, 552]; g.fillStyle = '#fff'; g.fillRect(i * 256, 200, 256, 360); f(r[0], r[1], r[2] - r[0], r[3] - r[1]); return [i * 256, 200, i * 256 + 256, 560]; });
  // 地上：下車（黃色斜線＋往外的箭頭）、排隊（綠色箭頭往軌道）、禁止跨越（紅白斜線）
  const hatch = (x, y, w, h, c1, c2, k = 28) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = c1; g.fillRect(x, y, w, h); g.strokeStyle = c2; g.lineWidth = k * 0.45; for (let t = -h; t < w + h; t += k) { g.beginPath(); g.moveTo(x + t, y + h); g.lineTo(x + t + h, y); g.stroke(); } g.restore(); };
  { const x = 0, y = 560, w = 256, h = 256; g.fillStyle = '#c9c3b8'; g.fillRect(x, y, w, h); hatch(x + 10, y + 10, w - 20, h - 20, '#c9c3b8', '#f2c10f', 30); g.fillStyle = '#c9c3b8'; g.fillRect(x + 50, y + 70, w - 100, h - 140);
    g.fillStyle = '#f2c10f'; g.beginPath(); g.moveTo(x + w / 2, y + h - 78); g.lineTo(x + w / 2 - 40, y + h - 120); g.lineTo(x + w / 2 + 40, y + h - 120); g.closePath(); g.fill();
    g.fillStyle = '#3b3b3b'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 52px ${SANS}`; g.fillText('下車', x + w / 2, y + 112); R.off = [x, y, x + w, y + h]; }
  { const x = 256, y = 560, w = 128, h = 256; g.fillStyle = '#c9c3b8'; g.fillRect(x, y, w, h); g.fillStyle = '#2e9d57'; g.fillRect(x + 14, y + 8, w - 28, h - 16); g.fillStyle = '#c9c3b8'; g.fillRect(x + 24, y + 18, w - 48, h - 36);
    g.fillStyle = '#2e9d57'; for (const yy of [46, 120]) { g.beginPath(); g.moveTo(x + w / 2, y + yy); g.lineTo(x + w / 2 - 30, y + yy + 34); g.lineTo(x + w / 2 + 30, y + yy + 34); g.closePath(); g.fill(); }
    g.font = `800 30px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('排', x + w / 2, y + 196); g.fillText('隊', x + w / 2, y + 228); R.queue = [x, y, x + w, y + h]; }
  // 第 89 批：樓梯口旁邊的門（月台只剩 0.58 公尺）用的短的：寬的「下車」、小的「排隊」
  { const x = 0, y = 832, w = 384, h = 140; g.fillStyle = '#c9c3b8'; g.fillRect(x, y, w, h); hatch(x + 8, y + 8, w - 16, h - 16, '#c9c3b8', '#f2c10f', 26); g.fillStyle = '#c9c3b8'; g.fillRect(x + 40, y + 30, w - 80, h - 60);
    g.fillStyle = '#f2c10f'; g.beginPath(); g.moveTo(x + w - 64, y + h / 2 + 26); g.lineTo(x + w - 100, y + h / 2 - 8); g.lineTo(x + w - 28, y + h / 2 - 8); g.closePath(); g.fill();
    g.fillStyle = '#3b3b3b'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 52px ${SANS}`; g.fillText('下車', x + w / 2 - 20, y + h / 2); R.offW = [x, y, x + w, y + h]; }
  { const x = 400, y = 832, w = 140, h = 140; g.fillStyle = '#c9c3b8'; g.fillRect(x, y, w, h); g.fillStyle = '#2e9d57'; g.fillRect(x + 8, y + 8, w - 16, h - 16); g.fillStyle = '#c9c3b8'; g.fillRect(x + 16, y + 16, w - 32, h - 32);
    g.fillStyle = '#2e9d57'; g.beginPath(); g.moveTo(x + w / 2, y + 26); g.lineTo(x + w / 2 - 24, y + 54); g.lineTo(x + w / 2 + 24, y + 54); g.closePath(); g.fill();
    g.font = `800 34px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('排隊', x + w / 2, y + 90); R.queueS = [x, y, x + w, y + h]; }
  { const x = 384, y = 560, w = 256, h = 256; hatch(x, y, w, h, '#f4f4f0', '#d32f2f', 36); g.fillStyle = '#f4f4f0'; g.fillRect(x + 28, y + 92, w - 56, 72); g.fillStyle = '#d32f2f'; g.font = `800 50px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('禁止跨越', x + w / 2, y + h / 2); R.nox = [x, y, x + w, y + h]; }
  { const x = 640, y = 560, w = 384, h = 120; g.fillStyle = '#d32f2f'; g.fillRect(x, y, w, h); g.fillStyle = '#fff'; g.fillRect(x + 8, y + 8, w - 16, h - 16); g.fillStyle = '#d32f2f'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 50px ${SANS}`; g.fillText('禁止跨越', x + w / 2, y + 48); g.font = `600 26px ${SANS}`; g.fillStyle = '#333'; g.fillText('No Entry　危險 請勿進入', x + w / 2, y + 92); R.noxSign = [x, y, x + w, y + h]; }
  { const x = 640, y = 690, w = 384, h = 190; g.fillStyle = '#1f2326'; g.fillRect(x, y, w, h); g.fillStyle = '#8a5a2b'; g.fillRect(x, y, 16, h); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 64px ${SANS}`; g.fillText('電扶梯 ↑', x + w / 2 + 8, y + 70); g.font = `600 34px ${SANS}`; g.fillStyle = '#ffd24a'; g.fillText('請站穩、握好扶手', x + w / 2 + 8, y + 140); R.escSign = [x, y, x + w, y + h]; }
  return R;
}

// 列車跑一段（從停到停）：第 79 批（Nick「捷運自己慢慢啟動到慢慢停止 不要花太多時間」）：起步、進站的加速度從 0 慢慢變大再變小（S 形：
//   速度 v＝Vp·(3s²−2s³)，s＝t/TA），中間用 Vp 跑；平均加速度 ACC、最大 1.5·ACC；短的一段沒有中間（Vp＝√(L·ACC)）
function runV(L) { const da = (VM * VM) / (2 * ACC); return L >= 2 * da ? VM : Math.sqrt(L * ACC); }
function runT(L) { if (L <= 0) return 0; const Vp = runV(L), TA = Vp / ACC, da = (Vp * TA) / 2; return 2 * TA + Math.max(0, L - 2 * da) / Vp; }
function runP(L, t) { // t 秒以後走了多遠、速度
  const T = runT(L); if (t <= 0 || L <= 0) return [0, 0]; if (t >= T) return [L, 0];
  const Vp = runV(L), TA = Vp / ACC, da = (Vp * TA) / 2;
  const up = (tt) => { const s = tt / TA; return [Vp * TA * (s * s * s - 0.5 * s * s * s * s), Vp * s * s * (3 - 2 * s)]; };
  if (t < TA) return up(t);
  if (t < T - TA) return [da + Vp * (t - TA), Vp];
  const [q, v] = up(T - t); return [L - q, v];
}

// 出入口：哪一邊（s）、平台的頭在 u 幾（往 dir 的方向：5 公尺平台＋10.5 公尺樓梯下到街上）、樓梯那條帶子從 v 幾起（往外 4.6 公尺：樓梯＋電扶梯）
// 第 80 批：照探針量的路（港墘在內湖路一段上面：兩邊的車道 v −19…17；文德在文德路上面：車道 v 0…16）重新擺；跟車站重疊的房子 neihu.js 拿掉（mrtKeepOut）
function entDefs(nm) {
  // 內湖地圖的出入口投影在站軸約 (60,-28)、(-23,18)。1 號口用沿街連廊接回天橋，
  // 港墘兩邊樓梯一口氣上到月台高度，依街道落點反推樓梯長度。
  return nm === '港墘'
    ? [{ s: -1, uTop: 17, vTop: 25.7, dir: 1, walk: 17, run: 21 }, { s: 1, uTop: -4, vTop: 19.5, dir: -1, run: 20.5 }]
    : [{ s: -1, uTop: -14, vTop: 13, dir: -1 }, { s: 1, uTop: 22, vTop: 19, dir: -1 }];
}
function entOf(e, i) {
  const dir = e.dir, u0 = e.uTop, bridgeEnd = u0 + 5 * dir, uS = bridgeEnd + (e.walk || 0) * dir;
  return { ...e, n: i + 1, u0, uS, u1: uS + (e.run || 10.5) * dir, bridgeEnd, bu0: Math.min(u0, bridgeEnd), bu1: Math.max(u0, bridgeEnd), v0: e.vTop * e.s, v1: (e.vTop + 4.6) * e.s };
}
function trackOf(E) { // 軌道（折線）：累積長度、s → 位置和方向、投影
  const TP = E.P, cum = [0]; for (let i = 1; i < TP.length; i++) cum.push(cum[i - 1] + Math.hypot(TP[i][0] - TP[i - 1][0], TP[i][1] - TP[i - 1][1]));
  const LT = cum[cum.length - 1], AT = [0, 0, 1, 0];
  const at = (s, out = AT) => { s = clamp(s, 0, LT); let i = 1; while (i < TP.length - 1 && cum[i] < s) i++; const a = TP[i - 1], b = TP[i], L = cum[i] - cum[i - 1] || 1, t = (s - cum[i - 1]) / L; out[0] = a[0] + (b[0] - a[0]) * t; out[1] = a[1] + (b[1] - a[1]) * t; out[2] = (b[0] - a[0]) / L; out[3] = (b[1] - a[1]) / L; return out; };
  const proj = (x, z) => { let bs = 0, bd = Infinity; for (let i = 1; i < TP.length; i++) { const a = TP[i - 1], b = TP[i], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1, t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / L2, 0, 1), px = a[0] + dx * t, pz = a[1] + dz * t, d = (x - px) ** 2 + (z - pz) ** 2; if (d < bd) { bd = d; bs = cum[i - 1] + Math.sqrt(L2) * t; } } return bs; };
  return { TP, cum, LT, at, proj };
}
// 第 80 批（Nick「可把會與捷運站重疊的房子去除」）：車站（月台、屋頂、大廳、翼、出入口）在地上佔的長方形（站的 u、v）；neihu.js 蓋房子以前叫
function mrtKeepOut(N) {
  const E = N && N.elev && N.elev.find((e) => e.k === 'mrt'); if (!E || !N.stations || !N.stations.length) return [];
  const T = trackOf(E), out = [];
  for (const st of N.stations) { const q = T.at(T.proj(st.p[0], st.p[1])), S = { x: q[0], z: q[1], ux: q[2], uz: q[3] }, R = [];
    if (st.nm === '港墘') R.push(
      [GQ_SPAN.west - 1, GQ_SPAN.east + 1, -GQ_EDGE, GQ_EDGE],
      [-1, 65, -53, -20], [-7, 27, 11, 23],
      // 公車亭到路緣都要留空，否則內湖路自動產生的圍牆會擋住候車區。
      [-97,159,19,157,'nhvs'], [-203,-116,21,55],
      [-204,-163,-39,-20],[-147,-81,-39,-20],[-66,-1,-39,-20],[79,129,-39,-20], [10, 58, 16, 32], [19, 57, 32, 58], [-55, -10, 16, 27], [10, 29, 30, 47]);
    else R.push([-(PL + 2.5), PL + 2.5, -(PV1 + 1.8), PV1 + 1.8]);
    for (const e of entDefs(st.nm).map(entOf)) { const ua = Math.min(e.u0, e.u1 + 1.8 * e.dir), ub = Math.max(e.u0, e.u1 + 1.8 * e.dir); R.push([ua - 1.2, ub + 1.2, Math.min(e.v0, e.v1) - 1.2, Math.max(e.v0, e.v1) + 1.2]); R.push([e.bu0 - 1, e.bu1 + 1, Math.min(e.s * CV, e.v0), Math.max(e.s * CV, e.v0)]);
      // 站牌前的樹冠不要擋住出入口。
      if (st.nm === '港墘') {
        const front = e.u1 + 6 * e.dir;
        R.push([Math.min(e.u1, front), Math.max(e.u1, front), Math.min(e.v0, e.v1) - 3, Math.max(e.v0, e.v1) + 3]);
      }
    }
    for (const [u0, u1, v0, v1, site] of R) out.push({ ...S, u0, u1, v0, v1, site, nm: st.nm }); }
  return out;
}
function mrtHits(K, P) { // 這個多邊形（房子）碰到哪一個長方形：頂點在裡面、長方形的角在多邊形裡面、或邊相交
  const loc = (r, x, z) => { const dx = x - r.x, dz = z - r.z; return [dx * r.ux + dz * r.uz, -dx * r.uz + dz * r.ux]; };
  for (const r of K) { const L = P.map((p) => loc(r, p[0], p[1]));
    let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity; for (const [u, v] of L) { minU = Math.min(minU, u); maxU = Math.max(maxU, u); minV = Math.min(minV, v); maxV = Math.max(maxV, v); }
    if (maxU < r.u0 || minU > r.u1 || maxV < r.v0 || minV > r.v1) continue;
    if (L.some(([u, v]) => u >= r.u0 && u <= r.u1 && v >= r.v0 && v <= r.v1)) return true;
    const inP = (u, v) => { let c = false; for (let i = 0, j = L.length - 1; i < L.length; j = i++) { const a = L[i], b = L[j]; if ((a[1] > v) !== (b[1] > v) && u < ((b[0] - a[0]) * (v - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
    if (inP(r.u0, r.v0) || inP(r.u1, r.v0) || inP(r.u0, r.v1) || inP(r.u1, r.v1) || inP((r.u0 + r.u1) / 2, (r.v0 + r.v1) / 2)) return true;
    const segX = (a, b, c, d) => { const o = (p, q, r2) => (q[0] - p[0]) * (r2[1] - p[1]) - (q[1] - p[1]) * (r2[0] - p[0]); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; };
    const E4 = [[[r.u0, r.v0], [r.u1, r.v0]], [[r.u1, r.v0], [r.u1, r.v1]], [[r.u1, r.v1], [r.u0, r.v1]], [[r.u0, r.v1], [r.u0, r.v0]]];
    for (let i = 0; i < L.length; i++) { const a = L[i], b = L[(i + 1) % L.length]; if (E4.some(([c, d]) => segX(a, b, c, d))) return true; }
  }
  return false;
}

// 港墘站外觀依 notes/land.md 的照片紀錄。neihu3.osm 的兩側月台約在 u=-28…60，
// 兩端延伸的是遮雨棚與設備區，車門、月台可走範圍和停車點不移動。
// 港墘的兩個大廳分別接側式月台，跨線要先上天橋。尺寸依站內資訊圖估計。
const GQ_RISE = 4.3, GQ_GATE = 13.5;
const gqLeft = e => e.s < 0 ? -6 : e.bu0, gqRight = e => e.s < 0 ? e.bu1 : 6;
const gqInHall = (e, u, v, pad = 0) => {
  return u >= gqLeft(e) - pad && u <= gqRight(e) + pad && v * e.s >= PV1 - pad && v * e.s <= e.vTop + pad;
};
const GQ_SPAN = { west: -31, east: 61 }, GQ_EDGE = PV1 + 3, GQ_GLASS = [0.09, 0.46, 0.39];
function gangqianShell(M, G, YP, ceil) {
  const rim = [0.38, 0.44, 0.49], frame = [0.09, 0.17, 0.18], orange = [0.92, 0.22, 0.035];
  const { west, east } = GQ_SPAN, edge = GQ_EDGE, sill = YP + 1.14;
  // 橫跨軌道的彎板。上下兩面跟端面的厚度一起畫，從車道仰望也看得到拱肋。
  function strip(u0, u1, a, b, h, top, bottom, lip) {
    const p = (u, [v, y], d) => [u, y - d, v];
    const [l, r] = a[0] < b[0] ? [a, b] : [b, a];
    M.quad(p(u0, r, 0), p(u1, r, 0), p(u1, l, 0), p(u0, l, 0), top);
    M.quad(p(u0, l, h), p(u1, l, h), p(u1, r, h), p(u0, r, h), bottom);
    for (const u of [u0, u1]) M.quad(p(u, l, 0), p(u, r, 0), p(u, r, h), p(u, l, h), lip);
  }
  for (const s of [-1, 1]) {
    const v = s * (PV1 + 0.24), x = s < 0 ? west : east;
    // 白色的側板包過原來的月台邊，端部留出兩線列車的淨空。
    for (const [a,b] of [[west,-6],[6,east]]) M.bx(a,b,YP-1.42,sill,v-0.09,v+0.09,WHITE);
    for (const d of [-1, 1]) {
      const end = d < 0 ? west : east, lo = d < 0 ? west : PL, hi = d < 0 ? -PL : east;
      const a = s > 0 ? PV0 : v, b = s > 0 ? v : -PV0;
      M.bx(lo, hi, YP - 1.42, YP, a, b, CONC, null, { ny: rim });
      if (d < 0) G.vqV(v, lo, hi, sill, ceil, GQ_GLASS, s > 0);
      else {
        // 文德端多出的一段為設備區，靠軌道留檢修通道。深綠窗帶下是進風百葉。
        const vv = v - s * 0.22;
        M.vqV(vv, lo, hi, sill, ceil, [0.055, 0.24, 0.21], s > 0);
        M.vqV(vv + s * 0.03, lo, hi, sill, ceil - 1.6, WHITE, s > 0);
        for (let u = lo + 1.5; u < hi - 3; u += 6) {
          M.vqV(vv + s * 0.06, u, u + 3, sill + 0.2, ceil - 1.85, DARK, s > 0);
          for (let i = 0; i < 6; i++) M.bx(u, u + 3, sill + 0.3 + i * 0.17, sill + 0.37 + i * 0.17, vv - 0.18, vv + 0.18, STEEL);
        }
      }
      M.bx(end - 0.13, end + 0.13, YP - 1.45, sill, a, b, WHITE);
      G.vqU(end, a, b, sill, sill + 0.92, GLSD, d < 0);
      for (const off of [3.4, 5.2, 7, 8.8, 10.6]) M.bx(end-0.06,end+0.06,sill,sill+0.96,s*off-0.04,s*off+0.04,STEEL);
    }
    // 翠綠玻璃帷幕、分格和窗楣。月台原有的透明窗仍能往外看。
    G.vqV(v, west, east, ceil, ceil + 1.13, GQ_GLASS, s > 0);
    for (const y of [sill, ceil - 1.6, ceil, ceil + 1.13]) for(const [a,b] of [[west,-6],[6,east]]) M.bx(a,b, y - 0.065, y + 0.065, v - 0.30, v + 0.30, frame);
    for (let u = west + 1; u < east; u += 1.5) {
      if (Math.abs(u)<6) continue;
      const w = u % 6 === 0 ? 0.075 : 0.036;
      M.bx(u - w, u + w, sill, ceil + 1.13, v - 0.27, v + 0.27, rim);
      if (u % 3 === 0) M.vqV(v + s * 0.095, u - 0.018, u + 0.018, YP - 1.42, sill, STEEL, s > 0);
    }
    M.bx(west, east, ceil + 1.13, ceil + 2.33, v - 0.19, v + 0.19, WHITE);
    M.bx(west, east, ceil + 1.34, ceil + 1.67, v - 0.2, v + 0.2, rim);
    // 兩片灰色金屬浪板，中間收攏，橘色鋼拱沿著板底。
    const roof = (i) => { const t = i / 10; return [s * edge * (1 - t), ceil + 1.42 + 1.17 * t + 2.34 * Math.sin(t * Math.PI)]; };
    const ribs = [west, -24, -12, 0, 12, 24, 36, 48, east];
    for (let i = 0; i < 10; i++) {
      const a = roof(i), b = roof(i + 1);
      strip(west - 1, east + 1, a, b, 0.26, i % 2 ? rim : [0.42, 0.48, 0.53], ALU, WHITE);
      for (let u = west + 3; u < east; u += 4) strip(u - 0.035, u + 0.035, [a[0], a[1] + 0.055], [b[0], b[1] + 0.055], 0.06, STEEL, rim, rim);
      for (const u of ribs) strip(u - 0.17, u + 0.17, [a[0], a[1] - 0.26], [b[0], b[1] - 0.26], 0.38, orange, orange, orange);
    }
    M.bx(west - 1, east + 1, roof(0)[1] - 0.37, roof(0)[1], s * edge - 0.08, s * edge + 0.08, STEEL);
    for (const u of ribs) {
      // 避開既有的候車椅，橘柱落在窗框外，分岔撐住屋簷。
      if (!u) continue;
      const post = s * 11.05;
      M.bx(u - 0.22, u + 0.22, YP - 1.42, ceil + 1.96, post - 0.23, post + 0.23, orange);
      M.bx(u - 0.32, u + 0.32, YP - 1.42, YP - 0.52, post - 0.32, post + 0.32, STEEL);
      for (const [off, high] of [[13.1, 1.28], [8.1, 3.68]]) strip(u - 0.15, u + 0.15, [post, ceil - 0.82], [s * off, ceil + high], 0.34, orange, orange, orange);
    }
    // 站底整片包覆，外緣折斜收向高架梁，端面不另掛站牌。
    const base = YP - 3.55;
    M.bx(west,east,base,YP-1.42,...[s*3.3,s*8].sort((a,b)=>a-b),ALU);

    M.bx(west,east,base-0.2,base,...(s>0?[0,8]:[-8,0]),WHITE);
    for (const u of [west,east]) {
      const d = u === west ? -1 : 1;
      for (let z=4; z<10; z+=1.5) M.vqU(u+d*0.14,s*z-0.016,s*z+0.016,YP-1.45,sill,STEEL,d<0);
      M.bx(u-0.19,u+0.19,sill,ceil+2,s*8.5-0.14,s*8.5+0.14,orange);
    }
    // 兩端的折板、外側設備塔與百葉。站底往外懸挑，折角收回月台。
    const span = (a,b) => s > 0 ? [a,b] : [-b,-a];
    strip(west,east,[s*8,YP-1.42],[s*12.6,YP-0.24],2.13,ALU,LGRY,WHITE);
    for (const [a,b,d] of [[west,west+5,-1],[east-5,east,1]]) {
      const face = d < 0 ? a : b;
      const panel = (l,r,y,h,col,off) => M.vqU(face+d*off,...span(l,r),y,h,col,d<0);
      M.bx(a,b,YP-2.35,ceil+3.42,...span(11,13.25),WHITE,null,{ny:STEEL});
      M.bx(a-0.42,b+0.42,ceil+3.42,ceil+3.76,...span(7.4,13.68),ALU);
      M.bx(a-0.16,b+0.16,YP-1.4,sill+0.28,...span(8.8,11.1),WHITE);
      M.bx(a,b,YP-2.44,YP-1.7,...span(10.4,13.52),LGRY);
      panel(11.08,13.19,sill+0.35,ceil+2.96,rim,0.025);
      for (let j=0;j<22;j++) {
        const y=sill+0.43+j*0.26;
        panel(11.1,13.17,y,y+0.13,ALU,0.05);
      }
      for (const y of [YP-1.38,YP+0.02,sill]) panel(3.45,13.24,y,y+0.036,rim,0.21);
      for (const z of [9.1,10.82,12.23]) panel(z,z+0.035,YP-1.4,sill,rim,0.2);
      M.bx(face-0.14,face+0.14,sill+0.89,sill+1.04,...span(3.4,11),ALU);
      // 外緣直框、上簷和分片線
      M.bx(face-0.33,face+0.33,YP-1.45,ceil+3.45,...span(12.78,13.3),WHITE);
      M.bx(face-1.16,face+1.16,ceil+3.72,ceil+4.12,...span(5.3,13.79),LGRY);
      for(let z=6;z<13;z+=1.18) M.vqU(face+d*1.17,...span(z,z+0.036),ceil+3.73,ceil+4.1,rim,d<0);
      // 斜撐與深色陰影縫
      strip(a,b,[s*7.85,base+0.18],[s*11.8,base+1.11],0.54,LGRY,rim,ALU);
      M.bx(a,b,base-0.46,base-0.23,...span(2.2,8),ALU);
    }
    for (let u=west;u<east;u+=2) {
      if (s>0) M.hq(u,u+0.03,-8,8,base-0.22,STEEL,false);
      if ((u-west)%10===0) {
        if (s>0) M.bx(u,u+0.72,base-0.66,base-0.21,-8,8,LGRY);
        const z=s*5.8;
        M.hq(u+1,u+2.6,z-0.7,z+0.7,base-0.25,DARK,false);
        for(let j=1;j<2.6;j+=0.13) M.hq(u+j,u+j+0.045,z-0.7,z+0.7,base-0.27,STEEL,false);
      }
    }
    for(let j=1;j<8;j+=1.5) M.hq(west,east,s*j-0.014,s*j+0.014,base-0.23,STEEL,false);
  }
}

// 依 neihu3.osm 的站房、相鄰大樓和內湖高工側公車站定位。樓高、分戶和立面為估計。
// 和車站共用網格，街上的實體另設碰撞，架空的部分讓車和人通過。
// 內湖高工，面向校園看，u 大的是左邊。靜態幾何跟車站合批。
function nhvsGate(M, LI, solid, front, crown) {
  const rose = [0.62, 0.51, 0.46], navy = [0.09, 0.19, 0.26], red = [0.76, 0.105, 0.14];
  // 雨棚從校名牆往警衛室漸漸升高，分片包邊，底面藏燈。
  const height = u => 8.35 - 0.011 * Math.max(0, 44 - u) ** 2;
  for (let u = 29; u < 49; u++) {
    const a = height(u), b = height(u + 1);
    M.slopeY(u, u + 1, 25, 31, a, b, red);
    M.slopeY(u, u + 1, 25, 31, a - 0.68, b - 0.68, [0.46, 0.15, 0.15], false);
    for (const v of [25, 31]) {
      M.slopeV(v, u, u + 1, a - 0.68, b - 0.68, 0.68, red, v > 25);
      M.slopeV(v + (v > 25 ? 0.02 : -0.02), u, u + 1, a - 0.48, b - 0.48, 0.055, [0.37, 0.06, 0.07], v > 25);
    }
    M.vqV(24.99, u, u + 0.025, a - 0.68, a, DARK, false);
    if (u % 2) LI.hq(u, u + 0.2, 25.6, 25.8, a - 0.71, WHITE, false);
  }
  for (const u of [29, 49]) M.vqU(u, 25, 31, height(u) - 0.68, height(u), red, u === 29);
  for (const u of [31, 41]) {
    M.bx(u - 0.21, u + 0.21, 0, height(u) - 0.4, 27.1, 27.62, navy);
    M.bx(u - 0.7, u + 0.7, 0, 2.16, 26.6, 28, rose);
  }
  // 兩層圓弧窗與石材腰帶。
  for (const [lo, hi, r, col] of [[0, 0.22, 2.54, DARK], [0.22, 1.1, 2.5, rose], [1.1, 2.82, 2.42, navy],
    [2.82, 3.1, 2.55, ALU], [3.1, 4.24, 2.5, rose], [4.24, 5.98, 2.42, GLSD],
    [5.98, 6.26, 2.55, ALU], [6.26, 7.44, 2.5, rose], [7.44, 7.72, 2.62, WHITE]]) {
    const point=(i,y)=>[45+(r+0.066*y)*Math.cos(i*TAU/24),y,28+(r+0.066*y)*Math.sin(i*TAU/24)];
    for(let i=0;i<24;i++) M.quad(point(i+1,lo),point(i,lo),point(i,hi),point(i+1,hi),col);
    if (!lo) M.prism(45,28,2.39,0,7.7,navy,24);
  }
  for (let i = 0; i < 16; i++) {
    const a = i * TAU / 16;
    for (const y of [1.1, 4.24]) {
      const p=(h,k)=>[45+Math.cos(a+k)*(2.45+h*0.066),h,28+Math.sin(a+k)*(2.45+h*0.066)];
      M.quad(p(y,0.018),p(y,-0.018),p(y+1.75,-0.018),p(y+1.75,0.018),WHITE);
    }
  }
  solid(42.5, 47.5, 25.5, 30.5, 7.7);
  M.bx(20, 31, 0, 2.18, 26.6, 28, rose);
  M.bx(20, 31, 2.18, 2.26, 26.55, 28.05, ALU);
  solid(20, 35, 26.6, 28, 2.2);
  for (let i = 0; i < 15; i++) {
    const u = 31.5 + i * 0.23;
    M.bx(u, u + 0.045, 0.14, 1.83, 27, 27.07, STEEL);
  }
  for (const y of [0.14, 0.37, 1.68, 1.83]) M.bx(31.5, 35, y, y + 0.07, 26.96, 27.11, DARK);
  M.hq(20, 55, 18.2, 36, 0.044, [0.54, 0.51, 0.5]);
  // 校門前黃網線，在矩形邊界截斷。
  for (const dir of [-1, 1]) for (let t = -6; t <= 8; t += 2) {
    const a = Math.max(0, -t), b = Math.min(7, 9 - t);
    const pt = (k, d) => [dir > 0 ? 32 + t + k + d : 41 - t - k - d, 0.055, 19 + k];
    const q = [pt(a, 0), pt(a, 0.13), pt(b, 0.13), pt(b, 0)];
    M.quad(...(dir > 0 ? q.reverse() : q), YEL);
  }
  for (const u of [32, 41]) M.hq(u, u + 0.12, 19, 26, 0.056, YEL);
  for (const v of [19, 26]) M.hq(32, 41, v, v + 0.12, 0.057, YEL);
  for (const u of [15, 53]) {
    M.bx(u, u + 5, 0, 0.48, 24.7, 26.4, CONC);
    M.bx(u + 0.1, u + 4.9, 0.48, 0.94, 24.8, 26.3, [0.21, 0.39, 0.14]);
    solid(u, u + 5, 24.7, 26.4, 0.94);
  }
  // 站口和候車亭後方留出行人空間，停車場在 u=72 留車道。
  const trees = [];
  for (const [start,end,z] of [[-96,-54,21],[-54,20,27],[54,67,27],[77,134,21]]) {
    for (let a=start; a<end; a+=4) {
      const b=Math.min(end,a+4);
      if (!solid(a,b,z,z+0.54,2.08)) continue;
      M.bx(a,b,0,0.63,z,z+0.5,rose,['nv','pv']);
      M.bx(a,b,0.63,0.72,z-0.04,z+0.54,CONC,['nv','pv','py']);
      M.bx(a,a+0.35,0.7,2.14,z,z+0.5,rose,['nu','pu','nv','pv']);
      M.vqV(z+0.19,a+0.35,a+0.41,0.72,2.05,navy,false);
      M.bx(a-0.04,a+0.39,2.14,2.23,z-0.04,z+0.54,WHITE);
      for (const y of [0.86,1.93]) M.vqV(z+0.16,a,b,y,y+0.07,navy,false);
      front(b,a+0.36,z+0.19,0.72,2.05,BARS);
      M.hq(a,b,z+0.55,z+2.5,0.09,[0.25,0.41,0.15]);
      M.bx(a,b,0,1.15+0.2*Math.cos(a),z+0.56,z+1.45,[0.14,0.32,0.13]);
      if ((a-start)%8===0 && (a>50 || a<-55 || a>2)) trees.push([a+1,24.8,6.6+Math.sin(a)]);
      if ((a-start)%16===0 && (a>50 || a<-32 || a>2)) {
        const x=a+0.5;
        if (!solid(x-0.12,x+0.12,19,19.24,7)) continue;
        M.prism(x,19.12,0.1,0,7,STEEL);
        M.bx(x-0.07,x+0.07,6.9,7.04,17,19.16,STEEL);
        M.bx(x-0.21,x+0.21,6.78,7.06,16.4,17.5,ALU);
        LI.hq(x-0.15,x+0.15,16.48,17.4,6.77,WHITE,false);
      }
    }
  }
  for(const x of [-54,67,77,134]) {
    const end=x===134?25:27;
    M.bx(x,x+0.36,0,2,21,end,rose);
    solid(x,x+0.36,21,end,2);
  }
  // 側門車道分隔桿與兩側樹冠。
  for (let v = 26; v <= 31; v++) {
    M.prism(50.2, v, 0.1, 0, 0.86, YEL);
    M.prism(50.2, v, 0.11, 0.62, 0.74, WHITE);
  }
  for (const [u, v, h] of [...trees,[-53,24,8],[-48,24,9],[-43,24,8],[-38,24,9],[-33,24,8],[55, 27, 6], [52, 39, 7], [57, 42, 5], [33, 37, 7], [30, 43, 5]]) {
    if (!solid(u-0.27,u+0.27,v-0.27,v+0.27,h)) continue;
    M.prism(u, v, 0.27, 0, h, BROWN);
    crown(u,v,h,u < -30 ? 5.4 : 4.2);
  }
  // 側門的凸面鏡、校名牆圓形飾板。
  M.prism(48.3,26,0.055,0,3.24,STEEL);
  for(const [x,y,z,r,c] of [[48.3,3.2,25.92,0.46,ORA],[48.3,3.2,25.9,0.4,GLSD],[30.05,1.16,26.54,0.76,WHITE],[30.05,1.16,26.52,0.65,TEAL],[30.05,1.16,26.50,0.48,NAVY]]) {
    const pt=i=>[x+r*Math.cos(i*TAU/20),y+r*Math.sin(i*TAU/20),z];
    for(let i=0;i<20;i++) M.tri([x,y,z],pt(i+1),pt(i),c);
  }
  for(let u=20;u<31;u++) M.vqV(26.59,u,u+0.02,0,2.18,DARK,false);
  // 伸縮門收向校名牆，另一側保留車道柵欄。
  for(let u=32;u<35;u+=1.5) for(const d of [-1,1]) {
    M.slopeV(26.92,u,u+0.75,1+d*0.58,1,0.06,ALU,false);
    M.slopeV(26.92,u+0.75,u+1.5,1,1+d*0.58,0.06,ALU,false);
  }
  M.bx(48,48.45,0,1.23,26,26.48,YEL);
  for(let i=0;i<12;i++) M.bx(48+i*0.4,48.4+i*0.4,1,1.16,26,26.1,i%2?WHITE:RED);
  solid(48,52.8,26,26.48,1.23);
}

// 圖集右下角，招牌以下。透明的部分挖空，樹冠和鐵欄杆不用逐片建模。
const CROWN=[1280,640,320,288], HEDGE=[1600,640,448,84], BUS=[1984,728,64,292];
const BARS=[1280,932,320,92], BIKE_TILE=[1600,728,196,130], PANEL=[1798,728,176,292];
function frontageArt(g,fill) {
  let seed=71;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  function leaves(x,y,r,l) {
    for(let i=0;i<52;i++) {
      const t=TAU*rand(),d=Math.sqrt(rand())*r;
      g.fillStyle='hsl('+(82+rand()*29)+' 43% '+(l+rand()*12-6*Math.sin(t))+'%)';
      g.beginPath();g.ellipse(x+Math.cos(t)*d,y+Math.sin(t)*d,2+rand()*3,2+rand()*2,t,0,TAU);g.fill();
    }
  }
  for(let i=0;i<95;i++) {
    const t=i*2.4,r=Math.sqrt(rand()),dy=Math.sin(t)*r;
    leaves(1440+126*Math.cos(t)*r,784+106*dy,20+rand()*8,20-11*dy);
  }
  g.save();g.beginPath();g.rect(...HEDGE);g.clip();
  fill(...HEDGE,'#27452a');
  for(let i=0;i<115;i++) leaves(1600+rand()*448,646+rand()*80,16,19+rand()*9);
  g.restore();
  for(let i=0;i<19;i++) fill(1285+i*17,933,5,90,'#293f4e');
  g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fffcf1';g.font='bold 48px '+SANS;
  Array.from('公車停靠區').forEach((c,i)=>g.fillText(c,2016,759+57*i));
  fill(...PANEL,'#eae7d9');fill(1798,728,176,34,'#0f5c68');
  for(let j=0;j<6;j++) {
    const y=774+j*39;
    fill(1806,y,38,27,j%2?'#3476a1':'#bf4f35');
    fill(1850,y,108,5,'#383e49');fill(1850,y+11,86,4,'#738693');
    fill(1850,y+20,112,3,'#909a94');
  }
  g.save();g.translate(1600,728);
  for(const x of [39,157]) {
    g.beginPath();g.arc(x,90,32,0,TAU);g.strokeStyle='#262c31';g.lineWidth=7;g.stroke();
    for(let a=0;a<12;a++) {g.beginPath();g.moveTo(x,90);g.lineTo(x+31*Math.cos(a*TAU/12),90+31*Math.sin(a*TAU/12));g.strokeStyle='#a8afb3';g.lineWidth=1.5;g.stroke();}
  }
  const line=(pts,col,w)=>{g.strokeStyle=col;g.lineWidth=w;g.beginPath();for(const p of pts)g.lineTo(...p);g.stroke();};
  line([[39,90],[73,54],[92,90],[39,90],[92,90],[140,61],[157,90]],'#e39919',9);
  line([[92,90],[62,31],[51,31],[78,31]],'#43484c',6);
  line([[140,61],[131,15],[117,15]],'#353840',6);
  fill(143,26,40,26,'#5b6167');fill(5,51,49,11,'#eee9de');g.restore();
}

// 地圖的兩條單行道已加寬，中央剩下的寬度不固定。用兩側路緣內縮後的
// 控制點 [沿軌道距離, 分隔島中心, 半寬]，在港墘路口前收尾。
const GQ_BED = [[-203,0.85,0.72],[-185,0.61,0.56],[-156,0.18,0.37],[-109,-1.44,0.6],
    [-74,-2.21,1.28],[-30,-1.72,1.12],[60,-0.83,1.03],[139,-0.04,0.91],[176,0.38,1.2]];
const gravelV = u => -1.28 + 0.007 * u;
function bedIndex(u) {
  let i = 1;
  while (i < GQ_BED.length - 1 && GQ_BED[i][0] < u) i++;
  return i;
}
// 和下方模型共用斷面。路緣在輪胎接觸寬度內漸升，綠籬與景石不當成整座高牆。
function gqMedianHeight(u, v) {
  if (u < -203.2 || u > 176.2 || v < -4 || v > 2) return 0;
  let h, edge;
  if (u >= -30 && u < 60) {
    const start = Math.floor(u / 3) * 3;
    h = 0.22;
    edge = 0.85 - Math.abs(v - gravelV(start));
  } else {
    const i = bedIndex(u), [a, c, w] = GQ_BED[i - 1], [b, d, r] = GQ_BED[i];
    const t = (u - a) / (b - a);
    h = 0.26;
    edge = w + t * (r - w) - Math.abs(v - c - t * (d - c));
  }
  const f = clamp((Math.min(edge, u + 203, 176 - u) + 0.2) / 0.4, 0, 1);
  return h * f * f * (3 - 2 * f);
}
function gangqianApproach(M, solid, paint) {
  const bed = GQ_BED;
  const section = u => {
    const i=bedIndex(u), [a,v,w]=bed[i-1], [b,v1,w1]=bed[i], t=(u-a)/(b-a);
    return [v+t*(v1-v),w+t*(w1-w)];
  };
  const concrete=[0.61,0.59,0.54], seam=[0.33,0.32,0.3];
  for (const u of [-194,-167,-137,-109,-84,-56,84,112,140,171]) {
    const [v,space]=section(u), w=Math.min(0.97,space);
    // 窄處用沿行車方向加長的橢圓墩，帽梁向兩側張開銜接高架底面。
    if (!solid(u-1.28,u+1.28,v-w,v+w,9.6)) continue;
    const at = (i,y,a,b) => [u+a*Math.cos(i*TAU/12),y,v+b*Math.sin(i*TAU/12)];
    for(let i=0;i<12;i++) {
      const side=(y,a,b,h,c,d,col)=>M.quad(at(i+1,y,a,b),at(i,y,a,b),at(i,h,c,d),at(i+1,h,c,d),col);
      side(0,1.28,w,0.6,1.28,w,seam);
      side(0.6,1.18,w*0.95,8.04,1.18,w*0.95,concrete);
      side(8.04,1.18,w*0.95,8.84,1.42,3.1,concrete);
    }
    const mid=Math.max(0,-u-71.6)*0.0344;
    M.bx(u-1.46,u+1.46,8.78,9.62,mid-4.25,mid+4.25,concrete);
    M.bx(u-1.48,u+1.48,9.43,9.5,mid-4.26,mid+4.26,seam,['nv','pv','nu','pu']);
    M.prism(u+1.21,v,0.067,0,8.8,ALU,6);
  }
  // 綠籬跟著路緣轉折，兩側和頂面共用一格枝葉。站體下方保留景石。
  for(let i=1;i<bed.length;i++) {
    const [a,v,w]=bed[i-1], [b,t,r]=bed[i];
    if(a===-30) continue;
    const pt=(x,y,s)=>[a+(b-a)*x,y,v+(t-v)*x+s*(w+(r-w)*x)];
    const n=Math.ceil((b-a)/5);
    for (const s of [-1,1]) {
      M.quad(pt(0,0,s),pt(1,0,s),pt(1,0.26,s),pt(0,0.26,s),CONC);
      M.quad(pt(0,0.26,s),pt(1,0.26,s),pt(1,0.26,s*0.82),pt(0,0.26,s*0.82),WHITE);
    }
    for (let j=0;j<n;j++) {
      const l=j/n,h=(j+1)/n;
      const tip=(x,s)=>pt(x,0.92+0.07*Math.sin((a+x*(b-a))*2),s*0.83);
      for (const s of [-1,1]) paint([pt(l,0.22,s*0.9),pt(h,0.22,s*0.9),tip(h,s),tip(l,s)],HEDGE);
      paint([tip(l,1),tip(h,1),tip(h,-1),tip(l,-1)],HEDGE);
    }
    for(const x of [0,1]) if ([-203,-30,60,176].includes(x?b:a))
      paint([pt(x,0,-1),pt(x,0,1),pt(x,0.89,1),pt(x,0.89,-1)],HEDGE);
  }
  // 公車格與直行箭頭。以行車方向為正，字頂朝遠方。
  for(const [x,z,d] of [[-49,13,1],[97,-14.4,-1]]) {
    const p=(u,v)=>[x+u*d,0.067,z+v*d];
    paint([p(-6,-0.85),p(-6,0.85),p(6,0.85),p(6,-0.85)],BUS);
    for(const s of [-1,1]) {
      M.quad(p(-10,s*1.93),p(10,s*1.93),p(10,s*2.05),p(-10,s*2.05),WHITE);
      M.quad(p(s*10,-2),p(s*10,2),p(s*10+0.14,2),p(s*10+0.14,-2),WHITE);
    }
  }
  for(const [x,z,d] of [[-191,3.4,1],[-98,1.97,1],[47,2.9,1],[159,4,1],[214,-3.1,-1],[105,-4.2,-1],[-49,-5.9,-1]]) {
    for(const lane of [0,5.26]) {
      const p=(u,v)=>[x+u*d,0.068,z+(v+lane)*d];
      M.quad(p(-2,-0.16),p(-2,0.16),p(0.6,0.16),p(0.6,-0.16),WHITE);
      M.tri(p(0.6,-0.84),p(0.6,0.84),p(2.85,0),WHITE);
    }
  }
}

// 內湖路一段與高工共用一張手繪圖集。座標取自 neihu3.osm，以站軸為基準。
// 立面、樓層、鋪面為估計；原圖的球場和校界在加寬車道、站口處略往內縮。
function neihuFrontage(M, LI, solid, addMesh, sg) {
  const cv=mkCanvas(2048,1024), g=cv.getContext('2d'), decals=mesher(), uv=[];
  const paper=[1,1,1], sand=[0.84,0.76,0.65], brick=[0.54,0.22,0.14], glass=[0.12,0.24,0.29];
  const fill=(x,y,w,h,c)=>{ g.fillStyle=c; g.fillRect(x,y,w,h); };
  function paint(points,[x,y,w,h]) {
    decals.quad(...points,paper);
    const l=(x+1)/cv.width, r=(x+w-1)/cv.width, t=1-(y+1)/cv.height, b=1-(y+h-1)/cv.height;
    uv.push(l,b,r,b,r,t,l,t);
  }
  function floor(a,b,c,d,y,tile) {
    paint([[a,y,d],[b,y,d],[b,y,c],[a,y,c]],tile);
  }
  function front(a,b,z,lo,hi,tile) {
    paint([[a,lo,z],[b,lo,z],[b,hi,z],[a,hi,z]],tile);
  }
  // 葉片兩面共用朝外偏上的法線，讓樹冠整團受光，避免交錯處浮出明暗相反的平面。
  const foliage=mesher(), leafUV=[], normals=[];
  function branch(points,x,z,r) {
    const [u,v,w,h]=CROWN, l=(u+1)/cv.width, b=1-(v+h-1)/cv.height;
    const right=(u+w-1)/cv.width, t=1-(v+1)/cv.height;
    foliage.quad(...points,paper);
    leafUV.push(l,b,right,b,right,t,l,t);
    for(const [px,,pz] of points) {
      const dx=(px-x)/r,dz=(pz-z)/r,len=Math.hypot(dx,2,dz);
      normals.push(dx/len,2/len,dz/len);
    }
  }
  function crown(x,z,y,r) {
    for(let k=0;k<5;k++) {
      const a=k*2.4+x, dx=Math.cos(a)*r, dz=Math.sin(a)*r;
      const h=y+0.42*Math.cos(x+k), slope=k%2?0.32:-0.32;
      const p=(s,t)=>[x+s*dx-t*slope*dz,h+t*r*0.76,z+s*dz+t*slope*dx];
      branch([p(-1,-1),p(1,-1),p(1,1),p(-1,1)],x,z,r);
    }
    const h=y+0.6;
    branch([[x-r,h,z+r],[x+r,h,z+r],[x+r,h,z-r],[x-r,h,z-r]],x,z,r);
  }
  frontageArt(g,fill);
  gangqianApproach(M,solid,paint);
  nhvsGate(M,LI,solid,front,crown);
  // 西側跑道，中央草地與分道線。
  fill(0,0,512,1024,'#66884d');
  function oval(r,color) {
    g.beginPath(); g.arc(256,256,r,Math.PI,2*Math.PI); g.arc(256,768,r,0,Math.PI); g.closePath();
    g.fillStyle=color; g.fill(); g.lineWidth=2; g.strokeStyle='#fff3db'; g.stroke();
  }
  for(let i=0;i<=5;i++) oval(248-i*12,i===5?'#639151':'#b4513f');
  for(let i=0;i<5;i++) fill(445+i*12,748-i*10,12,3,'white');
  g.lineWidth=3; g.strokeRect(103,205,306,614); g.strokeRect(103,205,306,307);
  g.beginPath(); g.arc(256,512,65,0,TAU); g.stroke();
  for (const z of [205,722]) g.strokeRect(166,z,180,97);
  floor(-86,-39,52,145,0.075,[0,0,512,1024]);
  // 三座籃球場共用球線，球架各自有實體。
  fill(512,0,256,512,'#387976'); g.lineWidth=2.5; g.strokeRect(521,10,238,492);
  g.strokeRect(521,10,238,246); g.beginPath(); g.arc(640,256,30,0,TAU); g.stroke();
  for(const d of [-1,1]) {
    g.save(); g.translate(640,256-246*d); g.scale(1,d);
    fill(-42,1,84,100,'#ab6246'); g.strokeRect(-42,0,84,101);
    g.beginPath(); g.arc(0,101,32,0,TAU); g.stroke();
    g.beginPath(); g.arc(0,24,111,0,Math.PI); g.stroke(); g.restore();
  }
  for (const x of [-84,-68,-52]) {
    floor(x-7.4,x+7.4,28.8,50.8,0.08,[512,0,256,512]);
    for(const d of [-1,1]) {
      const z=39.8+11.4*d, back=z-1.7*d;
      solid(x-0.15,x+0.15,z-0.15,z+0.15,3.5);
      M.bx(x-0.13,x+0.13,0,3.43,z-0.13,z+0.13,TEAL);
      M.bx(x-0.09,x+0.09,3.27,3.43,back-0.9+0.85*d,back+0.9+0.85*d,STEEL);
      M.bx(x-0.95,x+0.95,2.92,4.07,back-0.05,back+0.05,WHITE);
      M.bx(x-0.27,x+0.27,3,3.08,back-0.31*d-0.26,back-0.31*d+0.26,ORA);
    }
  }
  // 窗框、磁磚、外廊和欄杆。每一層橫向重複，背面與側面也有窗。
  const walls=['#dac6a6','#ede9dc','#d2c7b9','#aec2b5','#aeb8c4','#b68269','#ecdcca','#c7d4d3'];
  for(let i=0;i<walls.length;i++) {
    const y=i*128;
    fill(768,y,512,128,walls[i]);
    for(let j=0;j<128;j+=8) fill(768,y+j,512,1,'#00000012');
    const office=i===4, school=i<2;
    for(let j=0;j<4;j++) {
      const x=768+j*128;
      fill(x+6,y+12,116,86,'#535457');
      fill(x+9,y+16,110,78,office?'#487284':school?'#415156':['#526264','#86847a','#455452','#7b8485'][(j+i)%4]);
      if(!office&&!school) {
        fill(x+11,y+18,11+(i*j)%5*10,74,'#e3d5b880');
        for(let k=0;k<8;k++) fill(x+14+k*13,y+21,1,69,'#eee7da44');
      }
      fill(x+9,y+16,110,12,'#243741');
      fill(x+9,y+34,110,2,'#afb6b2');
      for(let k=1;k<4;k++) fill(x+7+k*28,y+14,2,82,'#a0a8a5');
      if(school) {
        fill(x,y+61,128,4,'#ebe9de');
        for(let k=1;k<10;k++) fill(x+k*12,y+65,2,24,'#b7b6b1');
        fill(x,y+89,128,35,'#f0e4cc'); fill(x,y+108,128,11,i?'#407373':'#a55138');
      } else if(!office && j%2===0) {
        fill(x+65,y+76,50,32,'#d8d6ca'); fill(x+70,y+81,23,22,'#646d71');
        for(let k=0;k<6;k++) fill(x+71,y+82+k*4,22,1,'#bcc6c6');
      }
      fill(x,y,5,128,'#00000032');
    }
    fill(768,y+121,512,7,'#544f4b');
  }
  function building(a,b,c,d,n,style,base=0) {
    const step=style<2?3.85:3.3, top=base+step*n;
    if(!base) solid(a,b,c,d,top);
    M.bx(a,b,base,top,c,d,style===4?glass:sand,null,{py:CONC});
    M.bx(a-0.24,b+0.24,top,top+0.38,c-0.22,d+0.22,ALU);
    const tile=[768,128*style,512,128];
    for(let k=0;k<n;k++) {
      const y=base+k*step;
      const nx=Math.max(1,Math.round((b-a)/17)), nz=Math.max(1,Math.round((d-c)/17));
      for(let j=0;j<nx;j++) {
        const l=a+j*(b-a)/nx,r=a+(j+1)*(b-a)/nx;
        front(l,r,d+0.045,y,y+step,tile);
        front(r,l,c-0.045,y,y+step,tile);
      }
      for(let j=0;j<nz;j++) {
        const lo=c+j*(d-c)/nz, hi=c+(j+1)*(d-c)/nz;
        for(const x of [a-0.045,b+0.045]) paint([[x,y,lo],[x,y,hi],[x,y+step,hi],[x,y+step,lo]],tile);
      }
      if(style<2) M.bx(a,b,y+step-0.22,y+step,c-0.64,d+0.64,WHITE,['nv','pv','ny','py']);
    }
    if(b-a>17 && d-c>9) {
      M.bx(a+2,a+9,top+0.38,top+2.86,c+1,c+7,LGRY);
      M.bx(a+1.7,a+9.3,top+2.86,top+3.1,c+0.8,c+7.2,WHITE);
    }
    if(style<2) {
      // 屋頂女兒牆、梯間與遮陽棚。
      for(const z of [c,d]) M.bx(a,b,top+0.38,top+1,z-0.1,z+0.1,WHITE);
      for(const x of [a,b]) M.bx(x-0.1,x+0.1,top+0.38,top+1,c,d,WHITE);
      for(let z=c+3;z+3<d;z+=4.3) {
        const start=b-a>17?a+10:a+1;
        M.slopeY(start,b-1,z,z+3,top+0.66,top+1.18,glass);
        for(let x=start;x<b-1;x+=3.2) M.slopeY(x,x+0.06,z,z+3,top+0.68,top+1.2,ALU);
      }
    }
  }
  let signs=0;
  function sign(x,z,y,w,h,text,bg,back=false) {
    const left=1280+(signs%3)*256, top=Math.floor(signs++/3)*56;
    if(top+56>CROWN[1]) throw Error('內湖招牌圖集已滿');
    fill(left,top,256,56,bg);
    g.fillStyle='#fff8df'; g.textAlign='center'; g.textBaseline='middle';
    g.font='bold 40px '+SANS; g.fillText(text,left+128,top+29,242);
    const half=(back?-1:1)*w/2;
    const tile=[left,top,256,56];
    front(x-half,x+half,z,y,y+h,tile);
  }
  // 圖書館、校門內的前棟、教學大樓的兩座天井、東側三翼。
  building(-15,29,32,51,5,1);
  building(-14,28.9,51.2,73,5,0);
  building(29.1,77,52,73,5,0);
  building(-18,69,115,129,5,0);
  building(-18,69,141,152,5,0);
  for(const [a,b] of [[-18,5],[26,40],[61,69]]) building(a,b,129.1,140.9,5,0);
  building(86,125,54,150,4,1);
  for(const [c,d,end] of [[55,69,154],[83,124,156],[137,150,152]]) building(125.15,end,c,d,4,1);
  for(const [x,z,label] of [[6,32,'內湖高工圖書館'],[34,115,'教 學 大 樓']]) {
    M.bx(x-7,x+7,3.62,4,z-4,z,WHITE);
    M.bx(x-6.2,x+6.2,4,5.85,z-3.9,z-3.5,brick);
    sign(x,z-3.96,4.03,12.3,1.76,label,'#864637',true);
    for(const u of [x-6,x+6]) {
      M.bx(u-0.25,u+0.25,0,3.62,z-3.2,z-2.7,WHITE);
      solid(u-0.25,u+0.25,z-3.2,z-2.7,3.62);
    }
  }
  // 行政大樓朝校門的一面。中間玻璃門往內退，前方石材門廊、挑簷及外遮陽格柵。
  const granite=[0.6,0.51,0.46], iron=[0.17,0.18,0.19], milk=[0.95,0.91,0.83];
  M.bx(34,52,0.05,6.5,51.3,51.91,iron);
  for(let x=35;x<51;x+=2) {
    M.vqV(51.26,x,x+1.87,0.25,5.85,glass,false);
    M.vqV(51.23,x,x+1.87,3.4,3.49,ALU,false);
  }
  for(const x of [35,50]) {
    M.bx(x,x+0.85,0,6.45,47,47.95,granite);
    solid(x,x+0.85,47,47.95,6.45);
  }
  M.bx(33.5,52.5,6.38,6.76,46,52,milk,null,{ny:granite});
  M.bx(33.5,52.5,6.76,8.18,46.2,47,granite);
  sign(43,46.17,6.77,14,1.37,'行　政　大　樓','#72645d',true);
  M.bx(30,76,19.6,21.24,51.41,52,iron);
  sign(53,51.37,19.63,32,1.54,'臺北市立內湖高級工業職業學校','#842c27',true);
  for(const x of [31,36,49,57,66,74]) {
    for(let k=0;k<4;k++) M.vqV(51.06,x+0.26*k,x+0.26*k+0.12,3.85,19.6,iron,false);
    M.bx(x,x+0.14,3.85,19.6,51.08,51.85,iron,['pu','nu']);
  }
  for(const h of [8.3,12.1,15.95,19.26]) M.bx(29.2,76.9,h,h+0.16,50.91,51.8,iron,['nv','py','ny']);
  // 圓花台留在主步道旁，門口到東側的通路保留。
  const planter=(x,z,r)=>{
    if(!solid(x-r,x+r,z-r,z+r,0.78)) return;
    M.prism(x,z,r,0,0.56,granite,16);
    M.prism(x,z,r+0.09,0.56,0.7,CONC,16);
    for(let i=0;i<16;i++){
      const pt=(j,h)=>[x+r*Math.cos(j*TAU/16),h,z+r*Math.sin(j*TAU/16)];
      M.tri([x,0.74,z],pt(i+1,0.69),pt(i,0.69),[0.28,0.36,0.12]);
    }
    crown(x,z,1.21,r);
  };
  planter(43,39,2.33);
  planter(26,30,1.39);
  // 兩個天井及面向中庭的開放式外廊。轉角折返梯與花台只做外觀。
  function veranda(a,b,z) {
    for(let k=1;k<=5;k++) {
      const y=k*3.85;
      M.bx(a,b,y-0.28,y,z-2.55,z-0.1,milk,['nv','nu','pu','ny','py']);
      if(k===5) continue;
      M.bx(a,b,y,y+0.85,z-2.52,z-2.17,milk,['nv','py','pu','nu']);
      M.vqV(z-2.535,a,b,y+0.96,y+1.06,BROWN,false);
      for(let x=a+1;x+2.8<b;x+=5) {
        M.vqV(z-2.43,x,x+2.8,y+0.85,y+1.05,[0.19,0.43,0.12],false);
        M.vqV(z-2.56,x,x+0.07,y+0.8,y+1.03,STEEL,false);
      }
    }
    const n=Math.ceil((b-a)/6);
    for(let j=0;j<=n;j++) {
      const x=a+0.27+j*(b-a-0.54)/n;
      M.bx(x-0.18,x+0.18,0,19.22,z-2.03,z-1.64,milk,['nv','pu','nu']);
      solid(x-0.18,x+0.18,z-2.03,z-1.64,19.22);
    }
  }
  veranda(-17,68,115);
  for(const x of [5,40]) veranda(x+0.1,x+20.9,141);
  for(const [x,z] of [[5,141],[40,141],[7,115]]) {
    solid(x,x+9.2,z-5.65,z-2.58,16.75);
    for(let k=0;k<4;k++) {
      const y=k*3.85;
      M.bx(x,x+1.68,y+1.68,y+1.93,z-5.65,z-2.51,milk);
      M.bx(x+7.5,x+9.2,y+3.6,y+3.85,z-5.65,z-2.51,milk);
      for(const d of [0,1]) {
        const a=x+1.65,b=x+7.54,v=z-5.6+d*1.51;
        const h=y+1.93,t=y+d*3.85;
        M.slopeY(a,b,v,v+1.51,h,t,CONC);
        M.slopeV(v,a,b,h-0.19,t-0.19,1.08,milk,false);
        M.slopeV(v,a,b,h+0.9,t+0.9,0.08,BROWN,false);
      }
      M.vqV(z-5.65,x,x+1.68,y+1.92,y+2.83,milk,false);
      M.vqV(z-5.65,x+7.5,x+9.2,y+3.82,y+4.75,milk,false);
    }
  }
  // 警衛室背向校內的白色挑窗與側廊。
  M.bx(42.1,47.95,3.18,7.23,28,32.4,milk);
  M.bx(43.5,46.9,0,3.2,29.6,32.2,ALU);
  solid(43.5,46.9,29.6,32.2,7.23);
  M.vqV(32.24,44,45.5,0.06,2.75,glass);
  M.bx(42.1,48.6,7.23,7.57,28,33.52,WHITE);
  for(let i=0;i<7;i++) M.vqV(32.42,42.3+i*0.79,43.02+i*0.79,4.1,6.25,glass);
  M.bx(20.5,27.9,2.26,3.13,26.7,27.23,iron);
  sign(24.2,26.65,2.33,7.15,0.74,'歡迎蒞臨內湖高工','#7e2024',true);
  LI.vqV(26.61,20.69,27.71,2.27,2.31,RED,false);
  // 中庭留出十字步道，東北角停車場留出進出車道。
  // 分區畫地坪，避免在遠景與球場、綠地重疊閃爍。
  fill(512,512,256,256,'#c3bfb6');
  for(let j=0;j<256;j+=16) {
    fill(512,512+j,256,1,'#9d998f');
    fill(512+j,512,1,256,'#9d998f');
  }
  for(const [a,b,c,d] of [[-95,-86,53,156],[-86,-39,145,156],[-39,-20,30,156],
      [-20,78,34,76],[-20,78,112,156],[78,158,46,156],[-20,78,76,112]]) {
    floor(a,b,c,d,0.035,[512,512,256,256]);
  }
  for(const x of [-33,80]) {
    M.hq(x,x+0.22,75,154,0.056,WHITE);
    M.hq(x+7,x+7.22,75,154,0.056,WHITE);
  }
  M.hq(78,133,26,45,0.07,[0.27,0.28,0.3]);
  for(let x=80;x<=132;x+=2.6) for(const z of [26,40]) M.hq(x,x+0.12,z,z+5,0.09,WHITE);
  for (const [a,b] of [[-16,19],[28,68]]) for(const [c,d] of [[79,90],[97,108]]) {
    M.hq(a,b,c,d,0.085,[0.32,0.5,0.17]);
    for(const x of [a+4,b-4]) {
      const z=(c+d)/2;
      M.prism(x,z,0.32,0,4.5,BROWN);
      solid(x-0.32,x+0.32,z-0.32,z+0.32,5);
      crown(x,z,5.8,4.15);
    }
  }
  // 校地三面圍牆；港墘路側在轉角退縮，避免切到路口。
  function wall(a,b,c,d) {
    if(!solid(a,b,c,d,2.05)) return;
    M.bx(a,b,0,1.95,c,d,sand);
    M.bx(a,b,1.95,2.1,c,d,brick);
  }
  wall(-96,-95.5,21,156);
  wall(-96,154,155.5,156);
  wall(154,154.5,126,156);
  wall(154,158,126,126.5);
  wall(158,158.5,61,126);
  for(let i=0;i<6;i++) {
    const x=134+4*i,z=25+6*i;
    wall(x,x+0.5,z,z+6);
    wall(x,x+4,z+5.5,z+6);
  }
  // 騎樓內的玻璃門、陳列架與遮雨簷。
  for(let j=0;j<3;j++) {
    const y=768+j*80;
    fill(512,y,256,80,['#344854','#514a40','#495b62'][j]);
    for(let k=0;k<2;k++) {
      const x=518+169*k;
      for(let i=0;i<3;i++) {
        fill(x,y+17+i*17,74,3,'#a89f89');
        for(let t=0;t<7;t++) fill(x+1+10*t,y+9+i*17,7,8,['#846248','#ad9771','#92765e'][(t+i+j)%3]);
      }
      fill(x,y+57,73,20,'#293b3a');
    }
    fill(600,y+6,80,73,'#253942');
    for(const x of [599,639,679]) fill(x,y+4,2,74,'#d5d6c8');
    fill(622,y+45,36,2,'#dcddd6');
    fill(516,y+2,246,4,'#fff1c5');
  }
  // 內湖路北側。依 OSM 店家順序分段，保留 605、629、667 巷以及港墘路口。
  const palettes=['#186959','#944437','#315572','#b36932','#526640','#754452'];
  let blades=0;
  function row(a,b,n,style,shops) {
    const frontZ=-21.6;
    building(a,b,-39,frontZ,n,style,4.15);
    M.bx(a,b,0,4.15,-39,-25,glass);
    solid(a,b,-39,-25,4.15+n*3.3);
    M.bx(a,b,3.96,4.21,-25,-20.9,ALU);
    const w=(b-a)/shops.length;
    for(let j=0;j<shops.length;j++) {
      const x=a+j*w, col=palettes[(style+j)%palettes.length];
      M.bx(x,x+0.48,0,4,-22.1,-21.58,CONC);
      solid(x,x+0.48,-22.1,-21.58,4.15);
      M.bx(x+0.12,x+w-0.12,2.88,3.99,-22.1,-20.74,STEEL);
      sign(x+w/2,-20.7,2.92,w-0.25,1.05,shops[j],col);
      front(x+0.1,x+w-0.1,-24.91,0,3.38,[512,768+80*((style+j)%3),256,80]);
      M.slopeY(x+0.25,x+w-0.25,-22.1,-19.9,2.88,2.88,j%2?TEAL:brick);
      M.vqV(-19.9,x+0.25,x+w-0.25,2.65,2.89,j%2?TEAL:brick);
      // 突出騎樓的雙面招牌、鐵窗、遮雨簷與分層的室外機。
      if(j%2===0) {
        const u=x+0.7;
        M.bx(u,u+0.36,4.36,7.89,-21.68,-20.16,iron);
        // 直招使用右下方 7 × 2 格，各店各自一格。
        const sx=1600+(blades%7)*28, sy=862+Math.floor(blades++/7)*80;
        fill(sx,sy,27,79,col);g.fillStyle='#fff3c9';g.font='bold 18px '+SANS;
        [...shops[j]].slice(0,4).forEach((c,i)=>g.fillText(c,sx+13,sy+11+19*i));
        for(const v of [u-0.02,u+0.38]) {
          const [l,r]=v<u?[-21.6,-20.2]:[-20.2,-21.6];
          paint([[v,4.39,l],[v,4.39,r],[v,7.86,r],[v,7.86,l]],[sx,sy,27,79]);
        }
      }
      for(let k=0;k<n;k++) {
        const y=4.15+k*3.3;
        if((k+j)%3===0) {
          M.bx(x+0.19,x+w-0.15,y+2.76,y+2.9,-22,-20.69,CONC,['ny','py','pv']);
          front(x+0.35,x+w-0.3,-20.78,y+0.54,y+2.73,BARS);
          M.vqV(-20.75,x+0.33,x+w-0.3,y+1.57,y+1.65,iron);
        } else if((k+j)%2===0) {
          const u=x+1.5+(k%3)*0.88;
          M.bx(u,u+1.19,y+0.22,y+1.05,-21.62,-20.93,milk);
          for(let i=0;i<5;i++) M.vqV(-20.92,u+0.13,u+0.76,y+0.32+i*0.13,y+0.39+i*0.13,STEEL);
        }
      }
    }
  }
  row(-202,-164,4,2,['全佳便利店','世銘單車','單車維修','便當']);
  row(-147,-114,4,3,['得安動物醫院','石尚清泉','飲料店']);
  row(-113,-82,5,5,['木朋沙拉','瑞林早餐','晨光蛋餅']);
  row(-66,-29,4,6,['光福饅頭','餐飲','摩絲漢堡','莫宰洋羊肉']);
  row(-28,-2,4,3,['咖啡','麵食','藥局']);
  row(80,109,4,7,['七宜便利店','信議房屋','媄而美早餐']);
  row(110,128,4,2,['晨光蛋餅','小吃']);
  // 518 巷西側兩棟辦公大樓，港墘路口的三角綠地。
  for(const [a,b,n,label] of [[-202,-154,9,'世季經貿大樓'],[-153,-117,11,'國頂科技廣場']]) {
    building(a,b,26,55,n,4);
    for(let x=a+1;x<b;x+=5) M.bx(x,x+0.3,0,n*3.3,25.54,26,ALU);
    M.bx(a+5,b-5,3.85,4.3,22,26,STEEL);
    sign((a+b)/2,25.35,4.6,15,2.2,label,'#354658',true);
  }
  // 辦公大樓底層三個分行，保留入口前的人行道。
  for(const [x,label,color] of [[-194,'華楠銀行','#a22c36'],[-172,'苔灣銀行','#773c58'],[-142,'中信託銀行','#167471']]) {
    M.bx(x-5,x+5,2.87,4.08,25.18,26,STEEL);
    sign(x,25.15,2.9,9.9,1.13,label,color,true);
    for(const u of [x-4.6,x-1.4,x+1.4,x+4.6]) M.bx(u-.08,u+.08,0,2.89,25.75,26,ALU);
  }
  for(const [x,z] of [[-189,21],[-161,20],[-130,19],[160,26],[166,31],[157,-26],[169,-29]]) {
    if(!solid(x-0.28,x+0.28,z-0.28,z+0.28,6)) continue;
    M.prism(x,z,0.26,0,6,BROWN);
    crown(x,z,6.6,4.8);
  }
  M.quad([149,0.07,18],[171,0.07,18],[168,0.07,38],[160,0.07,33],[0.25,0.46,0.16]);
  // 候車亭兩側的路線牌、玻璃分格、長椅和雨遮。
  for(const x of [-51.86,-43.14])
    paint([[x,0.53,21.14],[x,0.53,22.64],[x,2.48,22.64],[x,2.48,21.14]],PANEL);
  for(let i=0;i<5;i++) {
    const u=-51.4+i*1.63;
    M.vqV(22.97,u,u+1.55,0.57,2.74,DARK,false);
    front(u+1.48,u+0.07,22.94,0.65,2.65,PANEL);
  }
  M.bx(-52,-43,2.92,3.01,20.52,20.61,YEL);
  // 沿騎樓的自行車架，單車的前後輪與車架共用透明貼圖，座墊和車把補立體厚度。
  for(const [start,z,n] of [[49,-19.9,9],[80,18.6,7]]) {
    if(!solid(start,start+n,z-0.9,z+0.9,1.23)) continue;
    for(let i=0;i<n;i++) {
      const x=start+0.5+i;
      M.bx(x-0.09,x+0.09,0,0.75,z+0.59,z+0.75,i%2?WHITE:YEL);
      if(i%4===2) continue;
      paint([[x,0.04,z-0.92],[x,0.04,z+0.92],[x,1.28,z+0.92],[x,1.28,z-0.92]],BIKE_TILE);
      M.bx(x-0.27,x+0.27,1.09,1.14,z+0.27,z+0.32,DARK,['nv','pv','py']);
      M.bx(x-0.1,x+0.1,0.94,1,z-0.43,z-0.2,DARK,['nv','pv','py']);
    }
  }
  const geo=decals.geometry();
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  const atlas={map:texOf(cv),alphaTest:0.36,roughness:0.82};
  addMesh(geo,new THREE.MeshStandardMaterial({...atlas,side:THREE.DoubleSide}),sg,'nhvs-frontage');
  const canopy=foliage.geometry();
  canopy.setAttribute('uv',new THREE.Float32BufferAttribute(leafUV,2));
  canopy.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  const idx=Array.from(canopy.index.array);
  canopy.setIndex(idx.concat(idx.slice().reverse()));
  addMesh(canopy,new THREE.MeshStandardMaterial(atlas),sg,'nhvs-canopy');
}

function gangqianStreet(M, G, LI, solid) {
  const stone = [0.51, 0.47, 0.42], cream = [0.85, 0.8, 0.7], jade = [0.055, 0.23, 0.22], shade = [0.06, 0.095, 0.12];
  const light = [1, 0.92, 0.78];
  // 分隔島的淺灰碎石、景石、圓柱腳與雨水管。
  for(const u of [-28,-17,0,17,29,43,57]) {
    const v=gravelV(u);
    if(!solid(u-1.26,u+1.26,v-0.82,v+0.82,9)) continue;
    M.prism(u,v,0.84,0,9,WHITE,20);
    M.prism(u,v,0.92,0,0.78,stone,20);
    for(const y of [0.78,3.5,6.2]) M.prism(u,v,0.852,y,y+0.045,DARK,20);
    M.prism(u+0.88,v,0.12,0,9,[0.68,0.46,0.23]);
    M.bx(u-1.4,u+1.4,8.25,8.9,-7,7,LGRY);
  }
  for(let u=-30;u<60;u+=3) {
    const v=gravelV(u);
    M.bx(u,u+3,0,0.22,v-0.85,v+0.85,CONC,null,{py:stone});
    const h=0.45+0.22*Math.sin(u*4);
    for(let i=0;i<7;i++){
      const p=j=>[u+1.2+0.81*Math.cos(j*TAU/7),0.22,v+0.49*Math.sin(j*TAU/7)];
      const q=j=>[u+1+0.45*Math.cos(j*TAU/7),h+0.14+0.09*Math.sin(j*2),v+0.29*Math.sin(j*TAU/7)];
      M.quad(p(i+1),p(i),q(i),q(i+1),i%3?stone:CONC);
      M.tri(q(i+1),q(i),[u+1,h+0.28,v+0.06],stone);
    }
  }
  // 1 號出口與連廊收進大樓，面向文德的門洞在 v=-28。騎樓通到東側人行道。
  M.bx(-1, 64, 0, 10.2, -53, -32, stone);
  solid(-1, 64, -53, -32, 10.2);
  M.bx(-1, 15, 0, 10.2, -32, -24, stone);
  solid(-1, 15, -32, -24, 10.2);
  M.bx(-1, 64, 9.88, 11, -25.5, -20, cream, null, { ny: STEEL });
  for (const u of [0, 7, 14, 24, 32, 40, 48, 56, 63]) {
    M.prism(u,-21.65,0.55,0,9.9,WHITE,16);
    M.bx(u - 0.58, u + 0.58, 0, 1.1, -22.26, -21.04, stone);
    solid(u - 0.58, u + 0.58, -22.26, -21.04, 9.9);
  }
  for (const [lo, hi] of [[-1, 16.8], [22.2, 64]]) {
    M.bx(lo, hi, 4.65, 5.87, -22.5, -20, cream, null, { ny: stone });
    M.bx(lo, hi, 5.87, 9.9, -21.4, -21, jade);
    for (let u = lo; u < hi; u += 1.8) M.bx(u, u + 0.085, 5.85, 9.9, -21, -20.7, ALU);
    M.bx(lo, hi, 7.2, 7.32, -21, -20.65, STEEL);
    LI.hq(lo, hi, -20.8, -20.62, 4.63, light, false);
  }
  for (let u = 16; u < 63; u += 4) {
    M.vqV(-31.96, u, u + 3.64, 0.46, 4, shade);
    M.vqV(-31.92, u + 0.1, u + 3.52, 1, 3.43, GLSD);
    M.vqV(-31.9, u + 1.76, u + 1.85, 1, 3.43, DARK);
  }
  // 轉角的石材柱、櫥窗和二樓窗帶，往東接到出口雨棚。
  for (let v = -52.5; v < -33; v += 4) {
    M.vqU(64.03, v, v + 3.7, 0.52, 9.88, shade, false);
    for (const y of [0.65, 5.8]) {
      M.vqU(64.06, v + 0.14, v + 3.56, y, y + 3.56, GLSD, false);
      M.vqU(64.09, v + 1.8, v + 1.9, y, y + 3.56, ALU, false);
    }
    M.bx(64, 64.36, 0, 10.2, v - 0.3, v, cream);
  }
  M.bx(64, 64.95, 4.15, 4.65, -53, -32, ALU);
  M.bx(64, 64.42, 9.88, 11, -53, -20, cream);
  // 一號出口的門洞藏進石材門框，保留中央通往樓梯的寬度。
  for(const z of [-31.48,-24.51]) {
    M.bx(61.9,64.04,0,4.15,z,z+0.78,stone);
    solid(61.9,64.04,z,z+0.78,4.15);
    for(let k=1;k<6;k++) M.vqU(64.05,z,z+0.78,k*0.68,k*0.68+0.023,shade,false);
  }
  M.bx(62,64,3.79,4.15,-31.48,-23.73,stone,null,{ny:shade});
  LI.hq(63.3,63.5,-30.5,-24.65,3.77,light,false);
  M.bx(61.3, 64, 4.65, 9.89, -32, -21.4, stone);
  M.bx(61.5, 65, 4.15, 4.65, -32, -20, ALU, null, { ny: WHITE });
  LI.hq(63.8, 64.1, -31, -23, 4.13, light, false);
  M.bx(64, 64.32, 4.73, 6.3, -31.55, -22, STEEL);
  for (let y = 6.6; y < 9.6; y += 0.35) M.bx(64, 64.23, y, y + 0.16, -31.2, -22.3, STEEL);

  // 兩段退縮的住宅，陽台前緣、分戶牆和屋頂機房。
  for (const [lo, hi, floors] of [[0, 30, 9], [32, 62, 10]]) {
    const roof = 11 + floors * 3.1;
    M.bx(lo,hi,10.2,roof,-52,-32,cream);
    M.bx(lo,hi,16.4,roof,-32,-23.5,cream);
    M.bx(lo + 6, hi - 6, roof, roof + 2.8, -46, -34, stone);
    M.bx(lo + 5.6, hi - 5.6, roof + 2.8, roof + 3, -46.3, -33.7, ALU);
    for (let u = lo; u <= hi; u += 5) M.bx(u - 0.17, u + 0.17, 16.4, roof, -23.6, -21.9, u % 10 ? stone : cream);
    for (let k = 2; k < floors; k++) {
      const y = 11 + k * 3.1;
      M.bx(lo - 0.22, hi + 0.22, y, y + 0.25, -52.3, -21.7, WHITE, null, { ny: stone });
      M.bx(lo, hi, y + 0.25, y + 1.12, -21.98, -21.8, GLSD);
      M.bx(lo, hi, y + 1.12, y + 1.2, -22, -21.76, ALU);
      for (let u = lo; u < hi; u += 5) {
        M.vqV(-23.45, u + 0.4, u + 4.6, y + 0.25, y + 2.76, shade);
        M.vqV(-23.42, u + 1.96, u + 4.5, y + 1.15, y + 2.65, GLSD);
        M.vqV(-52.04, u + 0.8, u + 4.2, y + 1, y + 2.6, GLSD, false);
      }
      for (let v = -51; v < (k<2 ? -34 : -26); v += 4.5) for (const x of [lo - 0.04, hi + 0.04]) {
        M.vqU(x, v, v + 3.1, y + 0.8, y + 2.63, shade, x < lo);
        M.vqU(x + (x < lo ? -0.02 : 0.02), v + 0.12, v + 1.97, y + 0.92, y + 2.51, GLSD, x < lo);
      }
    }
  }
  // 北側住宅退到大廳上方，外側為藍灰玻璃與百葉，內側留出樓梯淨空。
  {
    const a=22.1, b=64;
    M.bx(a,b,10.9,16.4,-21,-20,GLSD);
    for(let x=a;x<b;x+=1.6) M.vqV(-19.98,x,x+0.08,11,16.4,STEEL);
    for(const h of [11,13.5,16.2]) M.vqV(-19.96,a,b,h,h+0.14,ALU);
  }
  for (const [s,a,b] of [[1,-8,6],[-1,-6,22]]) {
    for(let u=a;u<=b;u+=7) {
      const v=s*18.5;
      M.prism(u,v,0.62,0,11.2,WHITE,16);
      solid(u-0.62,u+0.62,v-0.62,v+0.62,11.2);
      M.bx(u-0.55,u+0.55,10.6,11.25,Math.min(s*10,s*19),Math.max(s*10,s*19),ALU);
    }
  }
  // 高工側入口旁的短雨棚及坡道。
  M.bx(-3,1,0,11.2,21,24,ALU); solid(-3,1,21,24,11.2);
  M.vqV(20.97,-2.1,0.1,0.35,2.95,GLSD,false);
  M.bx(-3.4,1.5,3.15,3.58,19,24,[0.44,0.09,0.12]);
  M.slopeY(1,8,20,22,0.45,0,CONC);
  for(const v of [20,22]) {
    M.slopeV(v,1,8,1.35,0.9,0.07,STEEL,false);
    for(let u=1;u<=8;u++) M.prism(u,v,0.04,0,1.35-(u-1)*0.064,STEEL);
  }
  solid(1,8,20,22,1.36);
  M.bx(-52,-43,2.86,3.1,20.6,23.5,DARK);
  LI.hq(-51,-44,21,21.2,2.84,light,false);
  for(const u of [-51.7,-47.5,-43.3]) M.prism(u,23,0.1,0,2.86,STEEL);
  G.vqV(23,-51.7,-43.3,0.3,2.84,GQ_GLASS);
  for (const x of [-51.7,-43.3]) {
    M.bx(x-0.12,x+0.12,0.16,2.84,20.86,23,DARK);
    for (const d of [-1,1]) M.vqU(x+d*0.13,21,22.86,0.45,2.54,[0.76,0.71,0.55],d<0);
    solid(x-0.12,x+0.12,20.86,23,2.84);
  }
  M.bx(-51,-44,0.39,0.52,22.22,22.87,BROWN);
  solid(-51.8,-43.2,22.22,23.1,2.86);
  for(const [a,b] of [[-55,-32],[-27,31],[42,48],[53,60]]) M.bx(a,b,0.04,0.18,18.25,18.49,RED);

}

function buildMrt(V, opt = {}) {
  const NH = V.neihu; if (!NH || !NH.data) return null;
  const D = NH.data, E = D.elev.find((e) => e.k === 'mrt'); if (!E || !D.stations.length) return null;
  const T0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const group = new THREE.Group(); group.name = 'mrt';
  const YT = E.y, YP = YT + 1.1, CEIL2 = YP + 4.4, ROOF = CEIL2 + 0.5;
  // ---- 軌道（折線）：累積長度、s → 位置和方向、投影 ----
  const { LT, at, proj } = trackOf(E);
  // 列車跑的範圍（跟 neihu.js 一樣：範圍裡面，山比橋面高的地方＝隧道口）
  let sA = 0, sB = LT;
  { let s0 = -1, s1 = -1; for (let s = 0; s <= LT; s += 2) { const q = at(s); if (NH.inBox(q[0], q[1])) { if (s0 < 0) s0 = s; s1 = s; } }
    if (s0 >= 0) { for (let s = s0; s >= 0; s -= 2) { const q = at(s); if (NH.hillH(q[0], q[1]) > E.y + 1.2) { sA = s; break; } } for (let s = s1; s <= LT; s += 2) { const q = at(s); if (NH.hillH(q[0], q[1]) > E.y + 1.2) { sB = s; break; } } } }
  // ---- 站 ----
  const roadAt = NH.roadAt || (() => null);
  const onRoad = (x, z, m = 0.3) => { const r = roadAt(x, z); return !!r && r.d < r.w / 2 + m; }; // 車道上（人行道不算）
  const stations = D.stations.map((s) => { const q = at(proj(s.p[0], s.p[1])); return { nm: s.nm, en: s.en, s: proj(s.p[0], s.p[1]), x: q[0], z: q[1], ux: q[2], uz: q[3] }; }).sort((a, b) => a.s - b.s);
  const BEYOND = { 1: stations.length > 1 && stations[stations.length - 1].nm === '文德' ? '南港展覽館' : '動物園', [-1]: stations[0].nm === '港墘' ? '西湖' : '動物園' };
  const dirLabel = (si, dir) => { const j = si + dir; return '往' + (j >= 0 && j < stations.length ? stations[j].nm : BEYOND[dir]); };
  const colliders0 = [];
  const mats = {
    wall: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.05, side: THREE.DoubleSide }),
    glass: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.12, metalness: 0.15, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide }),
    light: new THREE.MeshBasicMaterial({ color: 0xfff3dd, toneMapped: false }),
    train: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.2, side: THREE.DoubleSide }),
    tglass: new THREE.MeshStandardMaterial({ color: 0xa9bcc6, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }), // 第 82 批：淺一點（以前 0x2a3a46、0.45：車裡看出去整片暗）
    leaf: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.2 }),
  };
  // 第 82 批（Nick「捷運站內光線太暗 車廂裡也太暗」）：站裡、車廂裡有日光燈：牆、地板、車廂自己亮一點（頂點色 × SELF），燈（三個顏色都 ≥ 0.945 的）亮很多；白天晚上、普通也一樣
  const SELF = { wall: [0.17, 1.6], train: [0.34, 1.8] }; // 第 94 批：牆自己亮 0.24 → 0.17（顏色才不會被沖淡）
  mats.wall.color.setScalar(0.62); // 第 94 批（Nick「捷運站顏色鮮豔一點太淡了」）：日光燈＋補光＋太陽一起照，顏色被沖成白的 → 反光少一點（自己亮的那一份照舊是原本的顏色）
  for (const k of Object.keys(SELF)) { const m = mats[k], [self, lamp] = SELF[k];
    m.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
#ifdef USE_COLOR
  { float lampK = step(0.945, min(vColor.r, min(vColor.g, vColor.b))); totalEmissiveRadiance += vColor.rgb * (${self.toFixed(3)} + lampK * ${lamp.toFixed(3)}); }
#endif`); };
    m.customProgramCacheKey = () => 'mrt-self-' + k; }
  let tris = 0, meshes = 0;
  const addMesh = (geo, mat, parent, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.frustumCulled = true; parent.add(m); meshes++; tris += (geo.index ? geo.index.count : geo.attributes.position.count) / 3; return m; };

  // 第 80 批：電扶梯：不動的部分（兩邊的玻璃扶手、黑色扶手帶、底下的斜面、上下的鋁板）；會動的階梯另外（InstancedMesh）；ua／ya＝下面、ub／yb＝上面
  const ESCS = [];
  function escal(M, G, S, ua, ub, ya, yb, vlo, vhi) {
    const lo = Math.min(ua, ub), hi = Math.max(ua, ub), yl = ua < ub ? ya : yb, yh = ua < ub ? yb : ya;
    M.slopeY(lo, hi, vlo, vhi, yl - 0.05, yh - 0.05, RUBBER, true); // 階梯底下暗暗的
    for (const vv of [vlo, vhi]) { M.slopeV(vv, lo, hi, yl - 0.05, yh - 0.05, 0.22, STEEL, vv > (vlo + vhi) / 2 ? false : true); G.slopeV(vv, lo, hi, yl + 0.17, yh + 0.17, 0.8, GLS, true); M.slopeY(lo, hi, vv - 0.05, vv + 0.05, yl + 1.0, yh + 1.0, RUBBER, true); M.slopeV(vv - 0.05, lo, hi, yl + 0.92, yh + 0.92, 0.08, RUBBER, false); M.slopeV(vv + 0.05, lo, hi, yl + 0.92, yh + 0.92, 0.08, RUBBER, true); }
    for (const [u, y, dd] of [[ua, ya, ua < ub ? -1 : 1], [ub, yb, ua < ub ? 1 : -1]]) M.bx(Math.min(u, u + dd * 1.0), Math.max(u, u + dd * 1.0), y - 0.05, y + 0.006, vlo, vhi, ALU); // 上下的鋁板
    ESCS.push({ S, ua, ub, ya, yb, vc: (vlo + vhi) / 2, w: vhi - vlo });
  }
  for (let si = 0; si < stations.length; si++) {
    const S = stations[si], ux = S.ux, uz = S.uz, vx = -uz, vz = ux, rot = rotOf(ux, uz);
    const toW = (u, v) => [S.x + ux * u + vx * v, S.z + uz * u + vz * v];
    const sg = new THREE.Group(); sg.name = 'mrt-st-' + S.nm; sg.position.set(S.x, 0, S.z); sg.rotation.y = rot; group.add(sg); S.group = sg;
    const gang = S.nm === '港墘', windowCol = gang ? GQ_GLASS : GLS, canopy = gang ? STEEL : ROOFC;
    const M = mesher(), G = mesher(), LI = mesher();
    const box = (u0, u1, v0, v1, y0, h, tag, extra) => { const [x, z] = toW((u0 + u1) / 2, (v0 + v1) / 2); const c = { t: 'box', x, z, hx: Math.abs(u1 - u0) / 2, hz: Math.abs(v1 - v0) / 2, rot, h, noCrush: true, ...extra }; if (y0 != null) c.y0 = y0; return c; };
    const cols1 = [], cols2 = []; S.cols = { 1: cols1, 2: cols2 };
    // 出入口、連廊和天橋的範圍與 mrtKeepOut 共用。
    S.ent = entDefs(S.nm).map(entOf);
    S.reach = Math.max(50, ...S.ent.map((e) => Math.abs(e.u1) + 4));
    S.gates = gang ? [-GQ_GATE, GQ_GATE] : S.ent.some((e) => e.bu1 > RAMP.u1) ? [GATE_U, 16] : [GATE_U]; // 閘門那幾排（出入口在兩頭的站：兩排，中間是付費區）
    // ==== 第 80 批：裝飾的圖（路線圖、海報、地上的線）：一張 1024² 一站一張 ====
    const dcv = mkCanvas(1024, 1024), dgx = dcv.getContext('2d'), DEC = decoAtlas(dgx, S), DCM = mesher(), dcuv = [];
    const decUV = (P4, r) => { const k0 = [r[0] / 1024, 1 - r[1] / 1024], k1 = [r[2] / 1024, 1 - r[3] / 1024], uv4 = [[k0[0], k0[1]], [k1[0], k0[1]], [k1[0], k1[1]], [k0[0], k1[1]]]; // P4＝左上、右上、右下、左下（看的人看到的）
      const a = P4[0], b = P4[1], c = P4[2], d = P4[3], ux2 = c[0] - a[0], uy2 = c[1] - a[1], uz2 = c[2] - a[2], vx2 = d[0] - b[0], vy2 = d[1] - b[1], vz2 = d[2] - b[2], ny2 = uz2 * vx2 - ux2 * vz2;
      DCM.quad(a, b, c, d, [1, 1, 1]); dcuv.push(...uv4); return ny2; };
    const decFloor = (uc, vNear, vFar, w, r, y = YP + 0.008) => { const sd = Math.sign(vFar - vNear) || 1; decUV([[uc - sd * w / 2, y, vNear], [uc + sd * w / 2, y, vNear], [uc + sd * w / 2, y, vFar], [uc - sd * w / 2, y, vFar]], r); }; // 字的上面朝 vNear（軌道那邊）
    const decWall = (u, y, v, w, h, r, face) => { const hw = w / 2, hh = h / 2; // face：朝哪邊（pv nv pu nu）
      const P4 = face === 'pv' ? [[u - hw, y + hh, v], [u + hw, y + hh, v], [u + hw, y - hh, v], [u - hw, y - hh, v]] : face === 'nv' ? [[u + hw, y + hh, v], [u - hw, y + hh, v], [u - hw, y - hh, v], [u + hw, y - hh, v]] : face === 'pu' ? [[u, y + hh, v + hw], [u, y + hh, v - hw], [u, y - hh, v - hw], [u, y - hh, v + hw]] : [[u, y + hh, v - hw], [u, y + hh, v + hw], [u, y - hh, v + hw], [u, y - hh, v - hw]];
      decUV(P4, r); };
    // ==== 月台層（第 80 批：深 7.1 公尺、樓梯＋電扶梯、地上的線、路線圖、海報、顏色）====
    const BAYC = [TEAL, PEACH, LEMON, SKY];
    for (const sd of [-1, 1]) {
      const a = sd * PV0, b = sd * PV1, r0 = sd * RAMP.v0, r1 = sd * RAMP.v1, h1 = sd * HOLE1, e0 = sd * ESCV[0], e1 = sd * ESCV[1], face = sd > 0 ? 'nv' : 'pv'; // face：後面的牆朝軌道
      // 地板（厚 0.6）：樓梯＋電扶梯的洞那一段分兩塊
      for (const [u0, u1, va, vb] of gang ? [[-PL,PL,a,b]] : [[-PL, RAMP.u0, a, b], [RAMP.u0, RAMP.u1, a, r0], [RAMP.u0, RAMP.u1, h1, b], [RAMP.u1, PL, a, b]]) M.bx(u0, u1, YP - 0.6, YP, Math.min(va, vb), Math.max(va, vb), CONC, null, { py: gang ? [0.68,0.6,0.53] : TILE });
      M.hq(-PL, PL, Math.min(a + sd * 0.25, a + sd * 0.55), Math.max(a + sd * 0.25, a + sd * 0.55), YP + 0.004, YEL, true); // 月台邊的黃線（導盲磚）
      M.hq(-PL, PL, Math.min(b - sd * 1.4, b - sd * 0.3), Math.max(b - sd * 1.4, b - sd * 0.3), YP + 0.003, [0.70, 0.66, 0.60], true); // 後面一條深一點的地磚
      // 月台門（全高）：門口 1.9 寬，門片另外（InstancedMesh）；固定的玻璃＋門框、上面的橫樑（咖啡色＝文湖線）
      let u = -PL;
      const edges = DOOR_U.map((d) => [d - PSD_W / 2, d + PSD_W / 2]);
      for (const [e0d, e1d] of edges) {
        G.vqV(a, u, e0d, YP, YP + 3.0, GLS, sd > 0); M.bx(e0d - 0.08, e0d, YP, YP + 3.0, a - 0.05, a + 0.05, WHITE); M.bx(e1d, e1d + 0.08, YP, YP + 3.0, a - 0.05, a + 0.05, WHITE);
        G.vqV(a, e0d, e1d, YP + 2.2, YP + 3.0, GLS, sd > 0); // 門口上面的玻璃
        cols2.push(box(u, e0d, a - 0.06, a + 0.06, YP - 0.3, YP + 3.3)); u = e1d;
      }
      G.vqV(a, u, PL, YP, YP + 3.0, GLS, sd > 0); cols2.push(box(u, PL, a - 0.06, a + 0.06, YP - 0.3, YP + 3.3));
      M.bx(-PL, PL, YP + 3.0, YP + 3.35, a - 0.12, a + 0.12, BROWN); M.bx(-PL, PL, YP + 3.35, CEIL2, a - 0.06, a + 0.06, WALL); // 橫樑＋到天花板的板子
      // 地上的線：每個門口前面黃色斜線的「下車」、兩邊綠色的「排隊」箭頭
      // 第 89 批：門口在樓梯、電扶梯的洞旁邊（月台只剩玻璃欄杆前面那一條）＝短的線，不畫到洞上面（懸空）
      for (const d of DOOR_U) { if (d + 1.8 > RAMP.u0 && d - 1.8 < RAMP.u1) { const vf = r0 - sd * 0.12, dv = Math.abs(vf - (a + sd * 0.6)); decFloor(d, a + sd * 0.6, vf, dv * 384 / 140, DEC.offW); for (const q of [-1, 1]) decFloor(d + q * 1.35, a + sd * 0.6, vf, dv, DEC.queueS); continue; }
        decFloor(d, a + sd * 0.6, a + sd * 2.0, 1.5, DEC.off); for (const q of [-1, 1]) decFloor(d + q * 1.35, a + sd * 0.6, a + sd * 3.0, 0.8, DEC.queue); }
      // 兩頭：禁止跨越（紅白斜線＋黃黑欄杆，走不過去）
      for (const su of [-1, 1]) { const ub = su * (PL - 2.6); decFloor(su * (PL - 1.3), a + sd * 0.1, b - sd * 0.1, 2.5, DEC.nox); // 字朝那一頭的外面
        M.bx(ub - 0.05, ub + 0.05, YP, YP + 1.0, Math.min(a, b) + 0.1, Math.max(a, b) - 0.1, [0.95, 0.8, 0.1]); for (let k = 0; k < 6; k++) { const vv = a + (b - a) * (k + 0.5) / 6; M.bx(ub - 0.06, ub + 0.06, YP + 0.45, YP + 0.62, vv - 0.28, vv + 0.28, [0.1, 0.1, 0.1]); }
        decWall(ub + su * -0.07, YP + 1.35, (a + b) / 2, 1.6, 0.5, DEC.noxSign, su > 0 ? 'nu' : 'pu');
        cols2.push(box(ub - 0.08, ub + 0.08, a, b, YP - 0.3, YP + 1.2)); }
      // 後面的牆：每 6 公尺一格：下面有顏色的板子、咖啡色帶子；路線圖、海報、玻璃輪流
      for (let k = 0; k < 10; k++) { const t0 = -PL + k * 6, t1 = t0 + 6, tm = t0 + 3, kind = k === 2 || k === 7 ? 'map' : k === 4 || k === 5 ? 'ads' : 'glass';
        if (gang && Math.abs(tm)<6) continue;
        M.bx(t0, t1, YP, YP + 1.0, b - 0.08, b + 0.08, gang ? WHITE : BAYC[(k + (sd > 0 ? 0 : 2)) % 4]); M.bx(t0, t1, YP + 1.0, YP + 1.12, b - 0.1, b + 0.1, BROWN);
        if (kind === 'glass') G.vqV(b, t0, t1, YP + 1.12, CEIL2, windowCol, sd > 0);
        else { M.bx(t0, t1, YP + 1.12, YP + 2.75, b - 0.06, b + 0.06, WALL); G.vqV(b, t0, t1, YP + 2.75, CEIL2, windowCol, sd > 0);
          if (kind === 'map') decWall(tm, YP + 1.93, b - sd * 0.08, 5.4, 1.06, DEC.map, face);
          else for (const q of [-1, 1]) decWall(tm + q * 1.3, YP + 1.93, b - sd * 0.08, 1.05, 1.5, DEC.ads[(k * 2 + (q > 0 ? 1 : 0) + (sd > 0 ? 0 : 1)) % 4], face); }
      }
      for (let t = -PL; t <= PL + 0.01; t += 6) if (!gang || t) M.bx(t - 0.08, t + 0.08, YP, CEIL2, b - 0.1, b + 0.1, WHITE);
      if (gang) for (const [l,r] of [[-PL,-6],[6,PL]]) cols2.push(box(l,r,b-0.1,b+0.1,YP-0.3,CEIL2));
      else cols2.push(box(-PL, PL, b - 0.1, b + 0.1, YP - 0.3, CEIL2));
      // 兩頭的牆
      M.bx(-PL - 0.15, -PL, YP, CEIL2, Math.min(a, b), Math.max(a, b), WALL); M.bx(PL, PL + 0.15, YP, CEIL2, Math.min(a, b), Math.max(a, b), WALL);
      cols2.push(box(-PL - 0.2, -PL, a, b, YP - 0.3, CEIL2)); cols2.push(box(PL, PL + 0.2, a, b, YP - 0.3, CEIL2));
      // 切角的柱子（橘）、有顏色的椅子
      for (const t of [-24, -12, 12, 24]) { M.prism(t, sd * 9.7, 0.26, YP, CEIL2, ORA); cols2.push(box(t - 0.27, t + 0.27, sd * 9.7 - 0.27, sd * 9.7 + 0.27, YP - 0.3, CEIL2)); }
      for (const [t, col] of gang ? [[-24, STEEL],[24, STEEL]] : [[-18, TEAL], [-6, LEMON], [18, PEACH]]) { M.bx(t - 1.2, t + 1.2, YP + 0.4, YP + 0.48, sd * 9.4 - 0.25, sd * 9.4 + 0.25, col); M.bx(t - 1.2, t + 1.2, YP + 0.48, YP + 0.95, sd * 9.68 - 0.04, sd * 9.68 + 0.04, col); for (const q of [-1, 1]) M.bx(t + q * 1.0 - 0.04, t + q * 1.0 + 0.04, YP, YP + 0.4, sd * 9.4 - 0.2, sd * 9.4 + 0.2, DARK); cols2.push(box(t - 1.2, t + 1.2, sd * 9.4 - 0.3, sd * 9.4 + 0.3, YP - 0.3, YP + 0.5)); }
      if (gang) {
        // 棕色月台門楣，橘色鋼柱和頂上的弧形吊帶。
        for (let t=-28.8; t<29; t+=7.2) {
          M.bx(t-0.19,t+0.19,YP,CEIL2,a-0.22,a+0.22,[0.94,0.24,0.055]);
          for (let i=0;i<6;i++) {
            const z=sd*(3.5+i*0.75), w=z+sd*0.75;
            const y=j=>CEIL2-0.12-0.66*Math.sin(Math.PI*j/6);
            M.quad([t,y(i),z],[t,y(i+1),w],[t,y(i+1)+0.12,w],[t,y(i)+0.12,z],ORA);
          }
        }
        for(let t=-27;t<27;t+=0.8) M.hq(t,t+0.015,Math.min(a,b),Math.max(a,b),YP+0.002,CONC);
        for(let v=4;v<10.4;v+=0.8) M.hq(-27,27,sd*v-0.009,sd*v+0.009,YP+0.002,CONC);
        for (const lv of [4.5,9.6]) LI.hq(-27,27,sd*lv-0.08,sd*lv+0.08,CEIL2-0.08,WHITE,false);
        continue;
      }
      // 樓梯（大廳 → 月台）：36 階＋旁邊往上的電扶梯
      M.stairs(RAMP.u0, RAMP.u1, YC, YP, Math.min(r0, r1), Math.max(r0, r1), 36, TILE2, CONC);
      M.slopeY(RAMP.u0, RAMP.u1, Math.min(r0, h1), Math.max(r0, h1), YC - 0.45, YP - 0.45, CONC, false); // 樓梯、電扶梯的底
      M.slopeY(RAMP.u0, RAMP.u1, Math.min(r1, e0), Math.max(r1, e0), YC + 0.02, YP + 0.02, CONC, true); // 中間的分隔
      M.slopeY(RAMP.u0, RAMP.u1, Math.min(e1, h1), Math.max(e1, h1), YC + 0.02, YP + 0.02, CONC, true);
      escal(M, G, S, RAMP.u0, RAMP.u1, YC, YP, Math.min(e0, e1), Math.max(e0, e1));
      for (const rv of [r0, h1]) { G.slopeV(rv, RAMP.u0, RAMP.u1, YC, YP, 1.05, GLS, rv > 0); M.bx(RAMP.u0, RAMP.u1 + 0.001, YC + 1.05, YC + 1.12, rv - 0.03, rv + 0.03, STEEL, ['py', 'ny']); }
      for (const rv of [r0, h1]) { G.vqV(rv, RAMP.u0, RAMP.u1, YP, YP + 1.05, GLS, rv > 0); M.bx(RAMP.u0, RAMP.u1, YP + 1.05, YP + 1.12, rv - 0.03, rv + 0.03, STEEL); cols2.push(box(RAMP.u0, RAMP.u1, rv - 0.05, rv + 0.05, YP - 0.3, YP + 1.2)); cols1.push(box(RAMP.u0, RAMP.u1, rv - 0.05, rv + 0.05, null, YP + 1.2)); }
      G.vqU(RAMP.u0, Math.min(r0, h1), Math.max(r0, h1), YP, YP + 1.05, GLS, true); M.bx(RAMP.u0 - 0.03, RAMP.u0 + 0.03, YP + 1.05, YP + 1.12, Math.min(r0, h1), Math.max(r0, h1), STEEL);
      cols2.push(box(RAMP.u0 - 0.05, RAMP.u0 + 0.05, r0, h1, YP - 0.3, YP + 1.2)); // 洞的低的那一頭
      // 月台的燈（天花板兩條）
      for (const lv of [5.5, 8.4]) LI.hq(-PL + 1, PL - 1, sd * lv - 0.15, sd * lv + 0.15, CEIL2 - 0.02, [1, 1, 1], false);
    }
    // 屋頂（第 80 批：斜的，有稜有角）：天花板白；上面兩片斜的屋頂（中間高）、兩頭斜下來、屋簷切角
    if (gang) gangqianShell(M, G, YP, CEIL2);
    else { const EV = PV1 + 1.4, EU = PL + 1.6, RG = ROOF + 2.2, RU = PL - 2.0;
      M.bx(-EU + 0.4, EU - 0.4, CEIL2, ROOF, -(PV1 + 0.4), PV1 + 0.4, CONC, null, { ny: WHITE, py: ROOFC });
      for (const q of [-1, 1]) { M.quad([-EU, ROOF, q * EV], [EU, ROOF, q * EV], [RU, RG, 0], [-RU, RG, 0], ROOFC); // 長的兩片（梯形）
        M.tri([q * EU, ROOF, -EV], [q * EU, ROOF, EV], [q * RU, RG, 0], ROOFC); } // 兩頭的三角形
      for (const q of [-1, 1]) { M.quad([-EU, ROOF, q * EV], [EU, ROOF, q * EV], [EU - 0.5, ROOF - 0.55, q * (EV - 0.7)], [-EU + 0.5, ROOF - 0.55, q * (EV - 0.7)], BROWN); // 屋簷下面斜的咖啡色
        M.quad([q * EU, ROOF, -EV], [q * EU, ROOF, EV], [q * (EU - 0.5), ROOF - 0.55, EV - 0.7], [q * (EU - 0.5), ROOF - 0.55, -(EV - 0.7)], BROWN); }
      for (let t = -PL + 3; t <= PL - 3 + 0.01; t += 6) for (const q of [-1, 1]) M.quad([t - 0.05, YP - 0.6, q * (PV1 + 0.12)], [t + 0.05, YP - 0.6, q * (PV1 + 0.12)], [t + 0.75, ROOF - 0.5, q * (PV1 + 0.9)], [t + 0.65, ROOF - 0.5, q * (PV1 + 0.9)], WHITE); } // 外面斜的白色鰭片
    if (gang) {
      // 東、西兩座跨軌天橋。上層欄杆只對走到橋上的人作用。
      const top = YP + GQ_RISE;
      for (const d of [-1,1]) {
        const [lo,hi] = d>0 ? [17,21] : [-21,-17];
        const [a,b] = d>0 ? [9,17] : [-17,-9];
        M.bx(lo,hi,top-0.32,top,-9,9,WHITE,null,{py:CONC});
        for (const [u,v,w] of [[21*d,-9,9],[17*d,-6,6]]) {
          G.vqU(u,v,w,top,top+1.2,GLS,d<0);
          M.bx(u-0.06,u+0.06,top+1.15,top+1.22,v,w,STEEL);
          cols1.push(box(u-0.06,u+0.06,v,w,top-0.32,top+1.2));
        }
        for(const side of [-1,1]) {
          const z=side*9;
          M.bx(lo,hi,top,top+1.2,z-0.07,z+0.07,ALU);
          cols1.push(box(lo,hi,z-0.07,z+0.07,top-0.32,top+1.2));
          const span=(v,w)=>side>0?[v,w]:[-w,-v];
          M.stairs(9*d,17*d,YP,top,...span(6,7.5),25,ALU,CONC);
          escal(M,G,S,9*d,17*d,YP,top,...span(7.6,9));
          const y0=d>0?YP:top, y1=d>0?top:YP;
          M.slopeY(a,b,...span(6,9),y0-0.28,y1-0.28,STEEL,false);
          for (const v of [side*6,z]) {
            M.slopeV(v,a,b,y0-0.28,y1-0.28,0.52,WHITE,v===z);
            G.slopeV(v,a,b,y0,y1,1.04,GLS);
            M.slopeY(a,b,v-0.04,v+0.04,y0+1,y1+1,DARK);
            const rail=box(a,b,v-0.055,v+0.055,YP-0.2,top+1.15);
            cols1.push(rail); cols2.push(rail);
          }
          cols2.push(box(d*17-0.05,d*17+0.05,...span(6,9),YP-0.1,top-0.3));
        }
      }
    } else for (let t = -PL + 6; t <= PL - 6; t += 12) M.bx(t - 0.25, t + 0.25, CEIL2 - 0.5, CEIL2, -PV1 - 0.6, PV1 + 0.6, ORA); // 橫樑
    // 軌道旁邊（月台門裡面）：兩條軌道的導軌墩（深色）
    for (const tv of [-TRK_V, TRK_V]) for (const q of [-1.05, 1.05]) M.bx(-PL, PL, YT, YT + 0.12, tv + q - 0.22, tv + q + 0.22, DARK, ['py', 'pv', 'nv']);
    if (gang) {
      for (const e of S.ent) {
        const a=gqLeft(e), b=gqRight(e), s=e.s, z=e.v0, t=YP+3.55, gate=s*GQ_GATE;
        const span=(v,w)=>s>0?[v,w]:[-w,-v];
        const [l,r]=span(PV1,e.vTop);
        M.bx(a,b,YP-1.4,YP,l,r,ALU,null,{py:[0.62,0.59,0.55]});
        M.bx(a,b,t,t+0.35,l,r,WHITE);
        for(let u=a;u<b;u+=0.8) {
          M.hq(u,u+0.016,l,r,YP+0.003,DARK);
          M.hq(u,u+0.022,l,r,t-0.01,STEEL,false);
        }
        for(let v=l;v<r;v+=0.8) {
          M.hq(a,b,v,v+0.016,YP+0.003,DARK);
          M.hq(a,b,v,v+0.022,t-0.01,STEEL,false);
        }
        for(let u=a+1;u<b;u+=3.2) LI.hq(u,u+0.18,l+0.25,r-0.25,t-0.055,WHITE,false);
        for(const u of [a,b]) {
          M.bx(u-0.08,u+0.08,YP,YP+1,l,r,WHITE);
          G.vqU(u,l,r,YP+1,t,GLSD,u===a);
          for(let v=l;v<r;v+=1.5) M.bx(u-0.07,u+0.07,YP+1,t,v,v+0.07,ALU);
          cols1.push(box(u-0.1,u+0.1,l,r,YP-0.2,t));
        }
        const [x0,x1]=s<0?[a,e.bu0]:[e.bu1,b];
        M.bx(x0,x1,YP,t,z-0.08,z+0.08,WHITE);
        M.vqV(z-s*0.09,x0,x1,YP+1,YP+1.16,ORA,s<0);
        cols1.push(box(x0,x1,z-0.1,z+0.1,YP-0.1,t));
        for(const [x,y] of [[a,-6],[6,b]]) if(y>x) cols1.push(box(x,y,s*PV1-0.1,s*PV1+0.1,YP-0.2,t));
        for(const [x,y] of [[a,-3.6],[3.6,b]]) {
          G.vqV(gate,x,y,YP,YP+1.15,GLS);
          M.bx(x,y,YP+1.13,YP+1.2,gate-0.04,gate+0.04,STEEL);
          cols1.push(box(x,y,gate-0.06,gate+0.06,YP-0.1,YP+1.2));
        }
        for(let k=-3;k<=3;k++) {
          const x=k*1.2;
          M.bx(x-0.18,x+0.18,YP,YP+1,gate-0.62,gate+0.62,STEEL,null,{py:DARK});
          cols1.push(box(x-0.18,x+0.18,gate-0.62,gate+0.62,YP-0.1,YP+1));
          M.vqV(gate+s*0.63,x-0.14,x+0.14,YP+0.05,YP+0.94,WBAND,s>0);
          M.vqV(gate+s*0.65,x-0.075,x+0.075,YP+0.52,YP+0.65,k<0?RED:GREEN,s>0);
          M.hq(x-0.11,x+0.11,...span(13.73,13.94),YP+1.01,SKY);
          for(const d of [-1,1]) M.bx(x+d*0.24-0.08,x+d*0.24+0.08,YP+0.48,YP+0.94,gate-0.055,gate+0.055,[0.51,0.03,0.06]);
        }
        M.bx(-3.23,3.23,YP+2.4,YP+3,...span(13.8,13.99),WBAND);
        for (const x of [-2.9,2.9]) M.bx(x-0.035,x+0.035,YP+3,t,...span(13.88,13.95),STEEL);
        M.hq(-4,4,...span(14.4,14.65),YP+0.01,YEL);
        // 詢問處、資訊螢幕、圓柱與橘色腰帶。
        const x=-s*4.75;
        M.bx(x-1.15,x+1.15,YP,YP+1,...span(13,15.2),STEEL);
        M.bx(x-1.2,x+1.2,YP+0.93,YP+1.06,...span(13,15.3),DARK);
        M.bx(x-0.33,x+0.33,YP+1.15,YP+1.61,...span(14.6,14.72),WBAND);
        M.vqV(s*14.73,x-0.29,x+0.29,YP+1.19,YP+1.57,SKY,s>0);
        M.prism(x,s*14.65,0.065,YP+1,YP+1.22,DARK);
        for (const u of [x-1.14,x,x+1.14]) M.prism(u,s*15.2,0.035,YP+1,t,ALU);
        G.vqV(s*15.2,x-1.15,x+1.15,YP+1,t,GLS);
        for(const u of [x-1.15,x+1.15]) G.vqU(u,...span(13,15.2),YP+1,t,GLS);
        M.bx(x-1.25,x+1.25,t-0.5,t,...span(12.9,15.3),ALU);
        cols1.push(box(x-1.15,x+1.15,...span(13,15.2),YP-0.1,t));
        M.bx(-x-0.5,-x+0.5,YP,YP+2.2,...span(13.5,14),DARK);
        decWall(-x,YP+1.27,s*14.02,0.87,1.63,DEC.ads[1],s>0?'pv':'nv');
        cols1.push(box(-x-0.5,-x+0.5,...span(13.5,14),YP-0.1,t));
        for(const u of [-5.35,5.35]) {
          M.prism(u,s*16,0.41,YP,t,WHITE,16);
          M.prism(u,s*16,0.42,YP+0.95,YP+1.1,ORA,16);
          M.prism(u,s*16,0.42,YP,YP+0.16,DARK,16);
          cols1.push(box(u-0.42,u+0.42,...span(15.58,16.42),YP-0.1,t));
        }
        for (const u of [x0+0.7,x0+1.8]) {
          M.bx(u-0.51,u+0.51,YP,YP+1.95,...span(e.vTop-0.88,e.vTop-0.14),ALU);
          M.vqV(z-s*0.89,u-0.42,u+0.42,YP+0.84,YP+1.82,DARK,s<0);
          M.vqV(z-s*0.90,u-0.33,u+0.33,YP+1.18,YP+1.67,SKY,s<0);
          M.vqV(z-s*0.91,u-0.25,u+0.25,YP+0.94,YP+1,YEL,s<0);
          cols1.push(box(u-0.51,u+0.51,...span(e.vTop-0.88,e.vTop-0.14),YP-0.1,YP+1.95));
        }
        decWall((x0+x1)/2,YP+1.82,z-s*0.12,5.4,1.06,DEC.map,s>0?'nv':'pv');
      }
    } else {
      // ==== 大廳層 ====
      M.bx(-CU, CU, YC - 0.5, YC, -CV, CV, CONC, null, { py: TILE2 });
      for (const [u0, u1, v0, v1] of [[-CU, 2, -CV, CV], [2, RAMP.u1, -RAMP.v0, RAMP.v0], [2, RAMP.u1, HOLE1, CV], [2, RAMP.u1, -CV, -HOLE1], [RAMP.u1, CU, -CV, CV]]) M.bx(u0, u1, CEIL1, CEIL1 + 0.2, v0, v1, WHITE, null, { py: CONC }); // 天花板（樓梯穿過去的地方挖掉）
      for (let k = 0; k < 11; k++) { const t0 = -CU + k * 4; M.hq(t0 + 0.1, t0 + 3.9, -1.2, 1.2, YC + 0.004, k % 2 ? [0.78, 0.72, 0.62] : [0.86, 0.82, 0.74], true); } M.hq(-CU, CU, -1.35, -1.2, YC + 0.005, BROWN, true); M.hq(-CU, CU, 1.2, 1.35, YC + 0.005, BROWN, true); // 第 80 批：大廳中間一條米色的走道、兩邊咖啡色
      decWall(-CU + 0.12, YC + 2.0, 0, 8.0, 1.56, DEC.map, 'pu'); decWall(CU - 0.12, YC + 2.0, 0, 8.0, 1.56, DEC.map, 'nu'); // 大廳兩頭的牆：大的路線圖
      for (const [t, q, k] of [[-6, 1, 0], [-2.5, 1, 1], [-6, -1, 2], [-2.5, -1, 3]]) decWall(t, YC + 1.7, q * (CV - 0.14), 1.4, 2.0, DEC.ads[k], q > 0 ? 'nv' : 'pv'); // 海報
      LI.hq(-CU + 2, CU - 2, -0.15, 0.15, CEIL1 - 0.02, [1, 1, 1], false); for (const t of [-14, 14]) LI.hq(t - 0.15, t + 0.15, -CV + 1, CV - 1, CEIL1 - 0.02, [1, 1, 1], false);
      // 四周的牆：下面白板、上面玻璃；天橋接進來的地方開口
      const wallV = (sd) => { const v = sd * CV, gaps = S.ent.filter((e) => e.s === sd).map((e) => [e.bu0, e.bu1]).sort((p, q) => p[0] - q[0]); let u = -CU; for (const [g0, g1] of gaps) { if (g0 > u) { M.bx(u, g0, YC, YC + 0.6, v - 0.08, v + 0.08, WALL); G.vqV(v, u, g0, YC + 0.6, CEIL1, windowCol, sd > 0); cols1.push(box(u, g0, v - 0.1, v + 0.1, YC - 0.3, CEIL1)); } M.bx(g0 - 0.1, g0, YC, CEIL1, v - 0.1, v + 0.1, WHITE); M.bx(g1, g1 + 0.1, YC, CEIL1, v - 0.1, v + 0.1, WHITE); u = g1; } if (u < CU) { M.bx(u, CU, YC, YC + 0.6, v - 0.08, v + 0.08, WALL); G.vqV(v, u, CU, YC + 0.6, CEIL1, windowCol, sd > 0); cols1.push(box(u, CU, v - 0.1, v + 0.1, YC - 0.3, CEIL1)); } for (let t = -CU; t <= CU + 0.01; t += 5.5) if (!gaps.some(([g0, g1]) => t > g0 - 0.2 && t < g1 + 0.2)) M.bx(t - 0.08, t + 0.08, YC, CEIL1, v - 0.1, v + 0.1, WHITE); };
      wallV(1); wallV(-1);
      for (const su of [-1,1]) {
        const u=su*CU;
          M.bx(u - 0.08, u + 0.08, YC, YC + 0.6, -CV, CV, WALL);
          G.vqU(u, -CV, CV, YC + 0.6, CEIL1, windowCol, su < 0);
          for (let t = -CV; t <= CV + 0.01; t += 6) M.bx(u - 0.1, u + 0.1, YC, CEIL1, t - 0.08, t + 0.08, WHITE);
        cols1.push(box(u - 0.1, u + 0.1, -CV, CV, YC - 0.3, CEIL1));
      }
      // 閘門（每排 9 個機身、8 個 0.65 的口，兩頭欄杆到牆）
      for (const GU of S.gates) { const n = 9, bw = 1.0, pw = 0.65, span = n * bw + (n - 1) * pw, v0 = -span / 2;
        for (let i = 0; i < n; i++) { const a = v0 + i * (bw + pw), b = a + bw; M.bx(GU - 0.2, GU + 0.2, YC, YC + 1.0, a, b, STEEL, null, { py: ALU }); M.hq(GU - 0.12, GU + 0.12, a + 0.3, a + 0.7, YC + 1.004, GREEN, true); cols1.push(box(GU - 0.22, GU + 0.22, a, b, YC - 0.3, YC + 1.1)); if (i < n - 1) { M.bx(GU - 0.02, GU + 0.02, YC + 0.45, YC + 0.95, b, b + pw, [0.6, 0.78, 0.86], ['pu', 'nu']); } }
        for (const sd of [-1, 1]) { const a = sd * span / 2, b = sd * CV; G.vqU(GU, Math.min(a, b), Math.max(a, b), YC, YC + 1.15, GLS, true); M.bx(GU - 0.03, GU + 0.03, YC + 1.15, YC + 1.22, Math.min(a, b), Math.max(a, b), STEEL); cols1.push(box(GU - 0.05, GU + 0.05, a, b, YC - 0.3, YC + 1.3)); }
        S.gatePass = []; for (let i = 0; i < n - 1; i++) S.gatePass.push(v0 + i * (bw + pw) + bw + pw / 2); }
      // 詢問處（櫃台）、售票機、柱子
      M.bx(-12.5, -10, YC, YC + 1.1, -CV + 0.4, -CV + 1.9, [0.55, 0.42, 0.30], null, { py: ALU }); cols1.push(box(-12.5, -10, -CV + 0.4, -CV + 1.9, YC - 0.3, YC + 1.2)); // 第 80 批：搬到翼的旁邊（不擋路）
      for (const t of [-12.5, -11.5, -10.5]) { M.bx(t - 0.4, t + 0.4, YC, YC + 1.8, CV - 1.0, CV - 0.3, [0.26, 0.36, 0.60], null, { nv: [0.75, 0.80, 0.86] }); cols1.push(box(t - 0.4, t + 0.4, CV - 1.0, CV - 0.3, YC - 0.3, YC + 1.9)); }
      for (const t of [-14, 14]) for (const q of [-3, 3]) { M.bx(t - 0.2, t + 0.2, YC, CEIL1, q - 0.2, q + 0.2, ORA); cols1.push(box(t - 0.2, t + 0.2, q - 0.2, q + 0.2, YC - 0.3, CEIL1)); }
    }
    // ==== 第 80 批：通到出入口的翼（6 公尺寬、有牆有屋頂的房子，橫過內湖路兩邊的人行道）＋出入口（樓梯＋往上的電扶梯，斜的屋頂）====
    for (const e of S.ent) {
      const sd = e.s, dr = e.dir, vIn = sd * CV, vOut = e.v0, b0 = e.bu0, b1 = e.bu1, lo = Math.min(vIn, vOut), hi = Math.max(vIn, vOut);
      const R2 = (a, b) => [Math.min(a, b), Math.max(a, b)];
      if (!gang) {
        // 翼：地板、下面鋁板＋上面玻璃的牆、斜的屋頂（中間高）、柱子
        M.bx(b0, b1, YC - 0.4, YC, lo, hi, CONC, null, { py: TILE2 }); M.hq(b0 + 0.6, b1 - 0.6, lo, hi, YC + 0.004, [0.84, 0.80, 0.72], true); M.hq((b0 + b1) / 2 - 0.08, (b0 + b1) / 2 + 0.08, lo, hi, YC + 0.005, BROWN, true);
        for (const uu of [b0, b1]) {
            M.bx(uu - 0.06, uu + 0.06, YC, YC + 1.0, lo, hi, ALU);
            G.vqU(uu, lo, hi, YC + 1.0, YC + 3.2, windowCol, uu === b0);
            M.bx(uu - 0.08, uu + 0.08, YC + 3.2, YC + 3.35, lo, hi, BROWN);
          cols1.push(box(uu - 0.08, uu + 0.08, lo, hi, YC - 0.3, YC + 3.3));
        }
        { const um = (b0 + b1) / 2, ey = YC + 3.35, ry = YC + 4.5; for (const [ea, eb] of [[b0 - 0.5, um], [b1 + 0.5, um]]) M.quad([ea, ey, lo], [ea, ey, hi], [eb, ry, hi], [eb, ry, lo], canopy); M.hq(b0, b1, lo, hi, YC + 3.3, WHITE, false);
          for (const vv of [lo, hi]) M.tri([b0 - 0.5, ey, vv], [b1 + 0.5, ey, vv], [um, ry, vv], canopy); }
        for (let vv = lo + 0.2; vv <= hi - 0.19; vv += Math.max(2, (hi - lo - 0.4) / Math.max(1, Math.round((hi - lo) / 5)))) for (const uu of [b0, b1]) M.bx(uu - 0.09, uu + 0.09, YC, YC + 3.2, vv - 0.09, vv + 0.09, WHITE);
        for (const vv of [lo + (hi - lo) * 0.33, lo + (hi - lo) * 0.67]) LI.hq((b0 + b1) / 2 - 1.2, (b0 + b1) / 2 + 1.2, vv - 0.12, vv + 0.12, YC + 3.28, [1, 1, 1], false);
        { const um = (b0 + b1) / 2; for (const vm of [lo + (hi - lo) * 0.35, lo + (hi - lo) * 0.7]) { const [cx, cz] = toW(um, vm); if (Math.abs(vOut - vIn) > 4 && !onRoad(cx, cz, 0.8)) { M.prism(um, vm, 0.4, 0, YC - 0.4, CONC); colliders0.push(box(um - 0.4, um + 0.4, vm - 0.4, vm + 0.4, null, YC - 0.4)); } } }
      }
      const landing = gang ? YP : YC;
      // 出入口：平台（u0…uS）在 landing、樓梯 uS…u1 下到 0；樓梯在靠翼的那一邊（ST），往上的電扶梯在外面那一邊（ES）
      const va = Math.min(e.v0, e.v1), vb = Math.max(e.v0, e.v1), [p0, p1] = R2(e.u0, e.uS), [s0, s1] = R2(e.uS, e.u1), yAt = (u) => landing * (1 - (u - e.uS) / (e.u1 - e.uS));
      const ST = R2(e.v0, e.v0 + sd * 2.6), ES = R2(e.v0 + sd * 2.95, e.v0 + sd * 4.45), DV = R2(e.v0 + sd * 2.6, e.v0 + sd * 2.95);
      M.bx(p0, p1, landing - 0.4, landing, va, vb, CONC, null, { py: gang ? CONC : TILE2 });
      M.stairs(e.uS, e.u1, landing, 0, ST[0], ST[1], gang ? 70 : 35, gang ? LGRY : TILE2, CONC);
      M.slopeY(s0, s1, va, vb, yAt(s0) - 0.4, yAt(s1) - 0.4, CONC, false); // 樓梯的底（斜的）
      M.slopeY(s0, s1, DV[0], DV[1], yAt(s0) + 0.02, yAt(s1) + 0.02, CONC, true); // 中間的分隔
      // 電扶梯外側的封邊。負 v 那側若也從 ES[1] 封到 vb，會蓋住整排樓梯。
      const edge = sd > 0 ? [ES[1], vb] : [va, ES[0]];
      M.slopeY(s0, s1, ...edge, yAt(s0) + 0.02, yAt(s1) + 0.02, CONC, true);
      escal(M, G, S, e.u1, e.uS, 0, landing, ES[0], ES[1]);
      // 盒子：下面鋁板、上面玻璃；屋頂斜的（平台上面 HT，樓梯上面斜下來到門口 RD）
      const HT = landing + 3.4, RD = gang ? 4 : 6.2, roofAt = (u) => { const f = clamp((u - e.uS) / (e.u1 - e.uS), 0, 1); return HT + (RD - HT) * f; }, bridgeSide = (vv) => Math.abs(vv - e.v0) < 1e-6, og = (vv) => vv + (vv > (va + vb) / 2 ? 0.03 : -0.03);
      e.roofAt = roofAt;
      for (const vv of [va, vb]) { const pos = gang ? vv === vb : vv > 0;
        M.slopeV(vv, s0, s1, yAt(s0), yAt(s1), 1.1, ALU, pos); // 樓梯旁邊斜的鋁板
        const ra = roofAt(s0), rb = roofAt(s1), ya = yAt(s0) + 1.1, yb = yAt(s1) + 1.1, ov = og(vv); G.quad(pos ? [s0, ya, ov] : [s1, yb, ov], pos ? [s1, yb, ov] : [s0, ya, ov], pos ? [s1, rb, ov] : [s0, ra, ov], pos ? [s0, ra, ov] : [s1, rb, ov], windowCol); // 玻璃到斜的屋頂
        if (!bridgeSide(vv)) { M.bx(p0, p1, landing, landing + 1.1, vv - 0.06, vv + 0.06, ALU); G.vqV(og(vv), p0, p1, landing + 1.1, HT, windowCol, pos); }
        for (let k = 0; k <= 4; k++) { const uu = s0 + ((s1 - s0) * k) / 4; M.bx(uu - 0.07, uu + 0.07, Math.max(0, yAt(uu) - 0.4), roofAt(uu), vv - 0.08, vv + 0.08, WHITE); } } // 斜的白色框
      M.bx(...R2(e.u0, e.u0 - 0.1 * dr), landing, landing + 1.1, va, vb, ALU); G.vqU(e.u0 - 0.05 * dr, va, vb, landing + 1.1, HT, windowCol, dr < 0); // 平台外面那一頭
      G.vqU(e.u1 + 0.05 * dr, va, vb, 2.7, RD, windowCol, dr > 0); // 門口上面的玻璃
      { const ea = e.u0 - 0.4 * dr, eb = e.u1 + 0.4 * dr, yE = RD + 0.2 - 0.4 * ((HT - RD) / Math.abs(e.u1 - e.uS)); // 屋頂：平台那一段平的、樓梯那一段斜的（往外凸 0.4，切角的邊）
        M.bx(...R2(ea, e.uS), HT, HT + 0.2, va - 0.35, vb + 0.35, canopy, null, { ny: WHITE });
        for (const [y0, y1, col, up] of [[HT + 0.2, yE, canopy, true], [HT, yE - 0.2, WHITE, false]]) M.slopeY(...(dr > 0 ? [e.uS, eb] : [eb, e.uS]), va - 0.35, vb + 0.35, ...(dr > 0 ? [y0, y1] : [y1, y0]), col, up);
        for (const vv of [va - 0.35, vb + 0.35]) M.slopeV(vv, ...(dr > 0 ? [e.uS, eb] : [eb, e.uS]), ...(dr > 0 ? [HT, yE - 0.2] : [yE - 0.2, HT]), 0.2, BROWN, vv > 0); }
      M.bx(...R2(e.u1, e.u1 + 1.8 * dr), 2.5, 2.7, va - 0.3, vb + 0.3, BROWN, null, { ny: WHITE }); // 門口外面的罩子（咖啡色）
      for (const vv of [va - 0.15, vb + 0.15]) M.prism(e.u1 + 1.5 * dr, vv, 0.11, 0, 2.5, ALU); // 門口的柱子
      if (e.walk) {
        // 靠道路那面只在天橋處開口，沿街的走廊跟平台同高。
        const [a, b] = R2(e.bridgeEnd, e.uS), v = e.v0;
        M.bx(a, b, landing, landing + 1.1, v - 0.06, v + 0.06, ALU);
        G.vqV(og(v), a, b, landing + 1.1, HT, windowCol, v === vb);
        cols1.push(box(a, b, v - 0.1, v + 0.1, landing - 0.3, HT));
        for (let u = a + 1; u < b; u += 2) {
          for (const vv of [va, vb]) M.bx(u - 0.06, u + 0.06, landing, HT, vv - 0.09, vv + 0.09, STEEL);
          LI.hq(u - 0.08, u + 0.08, va + 1, vb - 1, HT - 0.02, WHITE, false);
        }
      }
      M.bx(...R2(e.u0 - 0.1 * dr, e.u0 + 0.9 * dr), 0, 0.5, va - 0.3, vb + 0.3, [0.66, 0.64, 0.60]); // 花崗岩的台座
      // 連廊底下留下人行道，實心底座僅包住天橋落點。
      M.bx(b0 - 0.1, b1 + 0.1, 0.5, landing - 0.4, va - 0.1, vb + 0.1, ALU);
      if (e.walk) {
        for (let u = e.bridgeEnd + 8; u < e.uS; u += 9) {
          const v = (va + vb) / 2;
          M.prism(u, v, 0.48, 0, landing - 0.7, CONC);
          M.bx(u - 0.55, u + 0.55, landing - 0.72, landing - 0.4, va, vb, STEEL);
          colliders0.push(box(u - 0.48, u + 0.48, v - 0.48, v + 0.48, null, landing - 0.4));
        }
      }
      if (gang) {
        if (e.n === 2) {
          // 內湖高工側的樓梯外牆，深色台基上方是分片鋁板。
          M.bx(s0, s1, 0, 0.68, va - 0.16, va, DARK);
          for (let i = 0; i < 13; i++) {
            const u = s0 + i * 1.5;
            M.bx(u, u + 1.48, 0.68, 2.05, va - 0.13, va, ALU);
          }
          M.bx(s0, s1, 2.05, 2.15, va - 0.17, va, STEEL);
        }
        if(e.n===1) for(const v of [va,vb]) {
          const z=v===va?v+0.09:v-0.09;
          M.slopeV(z,s0,s1,yAt(s0),yAt(s1),3.35,WHITE,v===va);
          M.slopeV(z+(v===va?0.015:-0.015),s0,s1,yAt(s0)+1,yAt(s1)+1,0.15,ORA,v===va);
        }
        // 斜屋面立縫、雙層簷板和斜窗柱。
        for (let v = va - 0.25; v < vb + 0.35; v += 0.33)
          M.slopeY(s0, s1, v, v + 0.055, roofAt(s0) + 0.22, roofAt(s1) + 0.22, WHITE);
        for (const v of [va - 0.36, vb + 0.36]) {
          M.slopeV(v, s0, s1, roofAt(s0) - 0.42, roofAt(s1) - 0.42, 0.63, ALU, v > vb);
          M.slopeV(v + (v > vb ? 0.01 : -0.01), s0, s1, roofAt(s0) - 0.21, roofAt(s1) - 0.21, 0.05, DARK, v > vb);
          for (let u = s0 + 1; u < s1; u += 2.6) {
            const t = u - dr * 0.62, y = yAt(u) + 1, h = roofAt(t) - 0.39;
            const pts = [[u, y, v], [u + 0.18, y, v], [t + 0.18, h, v], [t, h, v]];
            M.quad(...(v > vb ? pts : pts.reverse()), STEEL);
          }
        }
        colliders0.push(box(b0 - 0.12, b1 + 0.12, va - 0.12, vb + 0.12, null, landing - 0.4));
        M.bx(b0 - 0.12, b1 + 0.12, 0, 0.52, va - 0.12, vb + 0.12, DARK);
        M.bx(...R2(e.u1, e.u1 + 1.84 * dr), 2.68, 3.46, va - 0.34, vb + 0.34, STEEL, null, { ny: WHITE });
        M.bx(...R2(e.u1, e.u1 + 1.79 * dr), 2.46, 2.51, va - 0.32, vb + 0.32, DARK);
        LI.hq(...R2(e.u1 + 0.5 * dr, e.u1 + 0.65 * dr), va + 0.1, vb - 0.1, 2.45, WHITE, false);
        for (const vv of [va, vb]) {
          for (let u = b0 + 1.5; u < b1; u += 1.5) M.vqV(og(vv) + (vv === vb ? 0.08 : -0.08), u - 0.025, u + 0.025, 0.52, landing - 0.4, DARK, vv === vb);
          for (const y of [1.8, 3.2, 4.6]) M.bx(b0, b1, y, y + 0.04, vv - 0.12, vv + 0.12, DARK);
          for (const d of [0, 0.9]) M.slopeV(vv + (vv === vb ? 0.09 : -0.09), s0, s1, yAt(s0) + d, yAt(s1) + d, 0.12, STEEL, vv === vb);
        }
      }
      for (const vv of [va, vb]) { const c = box(...R2(e.uS, e.u1), vv - 0.1, vv + 0.1, null, HT); colliders0.push(c); cols1.push(c);
        if (!bridgeSide(vv)) { const c2 = box(...R2(e.u0 - 0.1 * dr, e.uS), vv - 0.1, vv + 0.1, null, HT); if (!e.walk) colliders0.push(c2); cols1.push(c2); } }
      { const c = box(...R2(e.u0 - 0.15 * dr, e.u0), va, vb, null, HT); colliders0.push(c); cols1.push(c); }
      { const c = box(...R2(e.uS, e.u1), DV[0], DV[1], null, landing + 1.0); colliders0.push(c); cols1.push(c); } // 樓梯和電扶梯中間（不會從旁邊跳上去）
      for (const vv of [va - 0.15, vb + 0.15]) colliders0.push(box(...R2(e.u1 + 1.4 * dr, e.u1 + 1.6 * dr), vv - 0.12, vv + 0.12, null, 2.5));
      e.sign = gang ? { u: e.u1 + 1.86 * dr, v: (va + vb) / 2, y: 3.07, w: 5.14, h: 0.72, face: dr > 0 ? 'pu' : 'nu' } : { u: e.u1 + 1.82 * dr, v: (va + vb) / 2, y: 2.2, w: 3.6, h: 0.6, face: dr > 0 ? 'pu' : 'nu' };
      decWall(e.u1 + 0.02 * dr, 1.6, (ES[0] + ES[1]) / 2, 1.0, 0.5, DEC.escSign, dr > 0 ? 'pu' : 'nu'); // 電扶梯口的牌子
    }
    if (gang) {
      const solid = (u0, u1, v0, v1, h) => {
        const c = box(u0, u1, v0, v1, null, h);
        if (onRoad(c.x, c.z, Math.min(c.hx, c.hz))) return false;
        colliders0.push(c);
        return true;
      };
      gangqianStreet(M, G, LI, solid);
      neihuFrontage(M, LI, solid, addMesh, sg);
    }
    // ==== 柱子（街上）：月台邊 ±8.6、中間 0；車道上不放 ====
    for (const t of [-27, -16, -5, 6, 17, 27]) for (const vv of [-(PV1 + 0.8), PV1 + 0.8]) { const [x, z] = toW(t, vv); if (onRoad(x, z, 0.6)) continue; M.prism(t, vv, 0.5, 0, YP - 0.6, CONC); colliders0.push(box(t - 0.5, t + 0.5, vv - 0.5, vv + 0.5, null, YP - 0.6)); }
    if (!gang) for (const t of [-21, -10, 10, 21]) { const [x, z] = toW(t, 0); if (onRoad(x, z, 0.6)) continue; M.prism(t, 0, 0.45, 0, YC - 0.5, CONC); colliders0.push(box(t - 0.45, t + 0.45, -0.45, 0.45, null, YC - 0.5)); }
    // 大廳的底、月台底下的樑
    if (!gang) M.hq(-CU, CU, -CV, CV, YC - 0.5, [0.6, 0.6, 0.58], false);
    // ==== 字：一張圖（站名、出口、大廳的牌子、往哪裡的月台）====
    const cv = mkCanvas(1024, gang ? 1024 : 512), g = cv.getContext('2d');
    const rows = []; let ry = 0;
    const row = (h, draw) => { const r = { y: ry, h }; draw(r); rows.push(r); ry += h; return r; };
    const uvOf = (r, x0 = 0, x1 = 1024) => [x0 / 1024, 1 - (r.y + r.h) / cv.height, x1 / 1024, 1 - r.y / cv.height];
    const R = {};
    R.name = row(150, (r) => { g.fillStyle = '#f4f4f0'; g.fillRect(0, r.y, 1024, r.h); g.fillStyle = '#8a5a2b'; g.fillRect(0, r.y, 1024, 14); g.fillRect(0, r.y + r.h - 14, 1024, 14); g.fillStyle = '#1b1c1e'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${fit(g, S.nm, 96, 500)}px ${SANS}`; g.fillText(S.nm, 380, r.y + 76); g.font = `600 46px ${SANS}`; g.fillText(S.en, 760, r.y + 76); });
    R.hall = row(90, (r) => { g.fillStyle = '#8a5a2b'; g.fillRect(0, r.y, 1024, r.h); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 60px ${SANS}`; g.fillText(`${S.nm}站`, 300, r.y + 45); g.font = `600 34px ${SANS}`; g.fillText(`${S.en} Station`, 760, r.y + 45); });
    if(gang) {
      g.fillStyle='#24242a'; g.fillRect(0,R.hall.y,1024,90);
      g.fillStyle='white'; g.font='bold 62px '+SANS; g.fillText('月台   Platforms   ↑',512,R.hall.y+45);
    }
    const exitRow = (n) => row(80, (r) => { g.fillStyle = '#1f2326'; g.fillRect(0, r.y, 1024, r.h); g.fillStyle = '#8a5a2b'; g.fillRect(0, r.y, 110, r.h); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 44px ${SANS}`; g.fillText('捷運', 55, r.y + 40); g.font = `700 48px ${SANS}`; g.textAlign = 'left'; g.fillText(`${S.nm}站　出口 ${n}`, 140, r.y + 40); g.textAlign = 'right'; g.font = `600 30px ${SANS}`; g.fillText(`${S.en} Exit ${n}`, 1000, r.y + 40); });
    // 港墘的金色字牌和出口編號也放在原本的站牌圖集。
    const goldPlate = (n) => row(144, ({ y }) => {
      g.textBaseline='middle'; g.textAlign='center';
      g.fillStyle=n?'#939b9e':'#824524'; g.fillRect(0,y,1024,144);
      g.fillStyle=n?'#ffce51':'white'; g.fillRect(12,y+6,145,132);
      g.fillStyle='#212027'; g.font='bold '+(n?114:47)+'px '+SANS; g.fillText(n?String(n):'BR17',84,y+74,134);
      g.fillStyle=n?'#ffe2a0':'white'; g.font='bold 86px '+SANS; g.fillText('港墘站',410,y+71);
      g.font='bold 44px '+SANS; g.fillText('Gangqian Station',789,y+74,420);
    });
    if (gang) R.street = goldPlate(0);
    R.exit = gang ? [goldPlate(1), goldPlate(2)] : [exitRow(1), exitRow(2)];
    const wayRow = (dir) => row(80, (r) => { g.fillStyle = '#1f2326'; g.fillRect(0, r.y, 1024, r.h); g.fillStyle = '#8a5a2b'; g.fillRect(0, r.y, 1024, 8); g.fillStyle = '#fff'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = `700 50px ${SANS}`; g.fillText(`↑ ${dirLabel(si, dir)} 月台`, 40, r.y + 44); g.textAlign = 'right'; g.font = `600 28px ${SANS}`; g.fillText('文湖線 Wenhu Line', 990, r.y + 44); });
    R.way = { 1: wayRow(1), [-1]: wayRow(-1) };
    if (gang) R.school = row(160, ({ y }) => {
      g.fillStyle = '#ac9386'; g.fillRect(0, y, 1024, 160);
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#242931';
      g.font = 'bold 60px ' + SANS; g.fillText('臺北市立內湖高級工業職業學校', 512, y + 58, 994);
      g.font = 'bold 33px ' + SANS; g.fillText('Taipei Municipal Nei-Hu Vocational High School', 512, y + 120, 980);
    });
    const tex = texOf(cv), SM = mesher();
    const plate = (u, y, v, w, h, uv, facing) => { // facing：'pv' 'nv' 'pu' 'nu'（朝哪邊）
      const [a0, b0, a1, b1] = uv, hw = w / 2, hh = h / 2, P4 = facing === 'pv' ? [[u - hw, y - hh, v], [u + hw, y - hh, v], [u + hw, y + hh, v], [u - hw, y + hh, v]] : facing === 'nv' ? [[u + hw, y - hh, v], [u - hw, y - hh, v], [u - hw, y + hh, v], [u + hw, y + hh, v]] : facing === 'pu' ? [[u, y - hh, v + hw], [u, y - hh, v - hw], [u, y + hh, v - hw], [u, y + hh, v + hw]] : [[u, y - hh, v - hw], [u, y - hh, v + hw], [u, y + hh, v + hw], [u, y + hh, v - hw]];
      const k = SM.quad(P4[0], P4[1], P4[2], P4[3], [1, 1, 1]); return k;
    };
    const uvs = [];
    const plateUV = (u, y, v, w, h, uv, facing) => { plate(u, y, v, w, h, uv, facing); uvs.push([uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]); };
    if (!gang) for (const sd of [-1, 1]) plateUV(0, YP + 2.9, sd * (PV1 + 0.12), 9.6, 1.4, uvOf(R.name), sd > 0 ? 'pv' : 'nv'); // 站名：月台後面的牆外面
    if (!gang) for (const GU of S.gates) plateUV(GU + (GU < 0 ? 0.6 : -0.6), YC + 2.4, 0, 8.0, 0.7, uvOf(R.hall), GU < 0 ? 'nu' : 'pu'); // 大廳：閘門上面（從出入口走進來看得到）
    if (!gang) for (const sd of [-1, 1]) { plateUV(RAMP.u0 - 0.6, YC + 2.3, sd * 5.5, 4.4, 0.35, uvOf(R.way[sd]), 'nu'); if (S.gates.length > 1) plateUV(RAMP.u1 + 1.5, YC + 2.3, sd * 5.5, 4.4, 0.35, uvOf(R.way[sd]), 'pu'); } // 樓梯口上面：往哪裡的月台
    if (gang) {
      for (const sd of [-1, 1]) {
        const face=sd>0?'pv':'nv';
        plateUV(0,YP+2.7,sd*14,6.4,0.57,uvOf(R.hall),face);
        for(const u of [-21.6,-7.2,7.2,21.6]) plateUV(u,YP+2.72,sd*3.43,5.5,0.78,uvOf(R.street),face);
        for(const u of [-8,8]) plateUV(u,YP+2.46,sd*7.5,3.6,0.35,uvOf(R.way[-sd]),u<0?'pu':'nu');
      }
      plateUV(24.8, 1.18, 26.57, 8.75, 1.47, uvOf(R.school), 'nv');
      plateUV(64.35, 5.51, -27.54, 6.8, 1.07, uvOf(R.exit[0]), 'pu');
      plateUV(-47.5,2.74,20.58,4.4,0.61,uvOf(R.street),'nv');
    }
    for (const e of S.ent) if (!gang || e.n===2) plateUV(e.sign.u, e.sign.y, e.sign.v, e.sign.w, e.sign.h, uvOf(R.exit[e.n - 1]), e.sign.face);
    const sgeo = SM.geometry(); sgeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs.flat(), 2));
    addMesh(sgeo, signMat(tex), sg, 'mrt-signs');
    { const dt = texOf(dcv), dm = new THREE.MeshStandardMaterial({ map: dt, emissive: 0xffffff, emissiveMap: dt, emissiveIntensity: 0.1, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide }); // 第 80 批：路線圖、海報、地上的線
      const g2 = DCM.geometry(); g2.setAttribute('uv', new THREE.Float32BufferAttribute(dcuv.flat(), 2)); addMesh(g2, dm, sg, 'mrt-deco'); mats['deco' + si] = dm; }
    // 月台的看板（會變：下一班幾秒）：一張 512×128，上半＝+v 那邊、下半＝−v 那邊
    const dc = mkCanvas(512, 128), dg = dc.getContext('2d'), dtex = texOf(dc), DM = mesher(), duv = [];
    const boardU=gang?4:14;
    for (const sd of [-1, 1]) { const uv = sd > 0 ? [0, 0.5, 1, 1] : [0, 0, 1, 0.5]; for (const f of ['pu', 'nu']) { const P4 = f === 'pu' ? [[boardU, YP + 2.3, sd * 5.5 + 1.6], [boardU, YP + 2.3, sd * 5.5 - 1.6], [boardU, YP + 3.1, sd * 5.5 - 1.6], [boardU, YP + 3.1, sd * 5.5 + 1.6]] : [[boardU, YP + 2.3, sd * 5.5 - 1.6], [boardU, YP + 2.3, sd * 5.5 + 1.6], [boardU, YP + 3.1, sd * 5.5 + 1.6], [boardU, YP + 3.1, sd * 5.5 - 1.6]]; DM.quad(P4[0], P4[1], P4[2], P4[3], [1, 1, 1]); duv.push([uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]); } M.bx(boardU-0.03, boardU+0.03, YP + 3.1, CEIL2, sd * 5.5 - 0.04, sd * 5.5 + 0.04, STEEL); }
    // 共用月台的到站倒數，從兩邊大廳都看得到兩個方向。
    if (gang) for (const s of [-1,1]) for (const dir of [-1,1]) {
      const x=dir*2.1, y=YP+2.86, v=s*11.3, row=dir>0?0.5:0;
      DM.vqV(v,x-1.75,x+1.75,y-0.27,y+0.27,WHITE,s>0);
      duv.push(0,row,1,row,1,row+0.5,0,row+0.5);
      M.bx(x-0.025,x+0.025,y+0.27,YP+3.55,v-0.025,v+0.025,STEEL);
    }
    const dgeo = DM.geometry(); dgeo.setAttribute('uv', new THREE.Float32BufferAttribute(duv.flat(), 2));
    addMesh(dgeo, signMat(dtex), sg, 'mrt-board');
    S.board = { cv: dc, g: dg, tex: dtex, txt: ['', ''] };
    addMesh(M.geometry(), mats.wall, sg, 'mrt-walls'); addMesh(G.geometry(), mats.glass, sg, 'mrt-glass'); addMesh(LI.geometry(), mats.light, sg, 'mrt-lights');
    // 站外遠景保留建築、街景和玻璃，省略室內海報、電子看板與燈管。
    S.interior = ['mrt-deco','mrt-board','mrt-lights'].map(name => sg.getObjectByName(name));
    S.signs = sg.getObjectByName('mrt-signs');
    S.toW = toW; S.loc = (x, z) => { const dx = x - S.x, dz = z - S.z; return [dx * ux + dz * uz, dx * vx + dz * vz]; }; S.rot = rot;
    S.psd = []; for (const sd of [-1, 1]) for (const d of DOOR_U) S.psd.push({ sd, u: d, v: sd * PV0 }); // 月台門（門片兩片：另外的 InstancedMesh）
  }
  V.colliders.push(...colliders0);

  // ==== 月台門的門片（兩站 × 兩邊 × 8 個口 × 2 片）====
  const leafGeo = (() => { const Lm = mesher(); Lm.bx(-0.475, 0.475, 0, 2.2, -0.03, 0.03, WHITE, null, { pv: GLSD, nv: GLSD }); Lm.bx(-0.475, 0.475, 0, 0.5, -0.035, 0.035, WHITE); Lm.bx(-0.475, -0.40, 0, 2.2, -0.035, 0.035, WHITE); Lm.bx(0.40, 0.475, 0, 2.2, -0.035, 0.035, WHITE); return Lm.geometry(); })();
  const psdList = []; for (const S of stations) for (const d of S.psd) for (const q of [-1, 1]) psdList.push({ S, d, q });
  const psdIM = new THREE.InstancedMesh(leafGeo, mats.leaf, psdList.length); psdIM.name = 'mrt-psd'; psdIM.frustumCulled = false; group.add(psdIM); meshes++; tris += (leafGeo.index.count / 3) * psdList.length;
  // ==== 第 80 批：電扶梯會動的階梯（全部的電扶梯一組 InstancedMesh）====
  const stepGeo = (() => { const Sm = mesher(); Sm.bx(-STEP_D / 2 + 0.01, STEP_D / 2 - 0.01, -0.24, 0, -0.5, 0.5, [0.32, 0.33, 0.35], null, { py: [0.40, 0.41, 0.43] }); for (const q of [-1, 1]) Sm.hq(-STEP_D / 2 + 0.01, STEP_D / 2 - 0.01, q * 0.5 - q * 0.06 - 0.03, q * 0.5 - q * 0.06 + 0.03, 0.002, YEL, true); Sm.hq(STEP_D / 2 - 0.06, STEP_D / 2 - 0.01, -0.5, 0.5, 0.003, YEL, true); return Sm.geometry(); })();
  for (const e of ESCS) { e.L = Math.abs(e.ub - e.ua); e.n = Math.floor(e.L / STEP_D); }
  const nSteps = ESCS.reduce((a, e) => a + e.n, 0);
  const stepIM = new THREE.InstancedMesh(stepGeo, mats.wall, Math.max(1, nSteps)); stepIM.name = 'mrt-esc-steps'; stepIM.frustumCulled = false; group.add(stepIM); meshes++; tris += (stepGeo.index.count / 3) * nSteps;
  const SSC = new THREE.Vector3();
  function drawSteps() {
    let i = 0; const o = (time * ESC_V) % STEP_D;
    for (const e of ESCS) { const sg = Math.sign(e.ub - e.ua); Q4.setFromAxisAngle(YAX, e.S.rot); SSC.set(sg, 1, e.w - 0.16);
      for (let k = 0; k < e.n; k++) { const d = Math.min(e.L, k * STEP_D + o + STEP_D / 2), u = e.ua + sg * d, y = e.ya + ((e.yb - e.ya) * d) / e.L, [x, z] = e.S.toW(u, e.vc); V3.set(x, y, z); M4.compose(V3, Q4, SSC); stepIM.setMatrixAt(i++, M4); } }
    stepIM.count = i; stepIM.instanceMatrix.needsUpdate = true;
  }
  // ==== 列車：一節車廂的幾何（本地：x 往前、y 從橋面起、z 左右）====
  // 第 80 批（Nick「請上網查捷運的圖片 捷運太假了」）：照文湖線的車子（膠輪、4 節、無人駕駛）：淺灰的車身、綠色的帶子、黑色的窗帶、大窗、
  //   兩頭的車頭（斜的大擋風玻璃、圓的車燈；另外一組 InstancedMesh）、裡面藍色的長椅子、扶手的柱子和橫桿、深色的地板、車門上面的路線圖
  const F0 = 1.1, YS0 = F0 + 0.72, YS1 = F0 + 0.84, YW0 = F0 + 0.92, YW1 = F0 + 2.32, YTT = F0 + 2.5, YDOOR = F0 + 1.9, CX = 6.9;
  const WIN = [[-6.6, -4.45], [-2.8, -0.2], [0.2, 2.8], [4.45, 6.6]];
  const carGeo = (() => {
    const C = mesher(), hw = CAR_W, f0 = F0, hb = f0 + CAR_H, ROOFL = [0.90, 0.91, 0.92];
    C.bx(-CX, CX, 0.55, f0, -1.15, 1.15, DARK); // 底架
    for (const bx0 of [-4.6, 4.6]) { C.bx(bx0 - 1.1, bx0 + 1.1, 0.2, 0.6, -1.0, 1.0, [0.16, 0.17, 0.18]); for (const q of [-1, 1]) for (const w of [-0.75, 0.75]) C.bx(bx0 + w - 0.3, bx0 + w + 0.3, 0, 0.95, q * 0.95 - 0.16, q * 0.95 + 0.16, [0.1, 0.1, 0.1]); }
    const pieces = [[-CX, -6.6, 's'], [-6.6, -4.45, 'w'], [-4.45, -DOOR_X - DOOR_W / 2, 's'], [-DOOR_X - DOOR_W / 2, -DOOR_X + DOOR_W / 2, 'd'], [-DOOR_X + DOOR_W / 2, -2.8, 's'], [-2.8, -0.2, 'w'], [-0.2, 0.2, 's'], [0.2, 2.8, 'w'], [2.8, DOOR_X - DOOR_W / 2, 's'], [DOOR_X - DOOR_W / 2, DOOR_X + DOOR_W / 2, 'd'], [DOOR_X + DOOR_W / 2, 4.45, 's'], [4.45, 6.6, 'w'], [6.6, CX, 's']];
    for (const q of [-1, 1]) { const z = q * hw, pos = q > 0;
      const V2 = (x0, x1, a, b, col) => C.vqV(z, x0, x1, a, b, col, pos);
      for (const [x0, x1, k] of pieces) {
        if (k === 'd') { V2(x0, x1, YDOOR, YW1, WBAND); V2(x0, x1, YW1, YTT, LGRY); continue; }
        V2(x0, x1, f0, YS0, LGRY); V2(x0, x1, YS0, YS1, TGRN); V2(x0, x1, YS1, YW0, LGRY); if (k === 's') V2(x0, x1, YW0, YW1, WBAND); V2(x0, x1, YW1, YTT, LGRY);
      }
      C.quad(pos ? [-CX, YTT, z] : [CX, YTT, z], pos ? [CX, YTT, z] : [-CX, YTT, z], pos ? [CX, hb, q * 0.9] : [-CX, hb, q * 0.9], pos ? [-CX, hb, q * 0.9] : [CX, hb, q * 0.9], ROOFL); // 車頂的斜面（切角）
      for (const [x0, x1] of [[-6.6, -4.45], [-2.8, 2.8], [4.45, 6.6]]) { C.bx(x0, x1, f0, f0 + 0.45, Math.min(q * 0.8, q * 1.2), Math.max(q * 0.8, q * 1.2), SEAT); C.bx(x0, x1, f0 + 0.45, f0 + 1.08, Math.min(q * 1.12, q * 1.2), Math.max(q * 1.12, q * 1.2), NAVY); } // 藍色的長椅子（面對面）
      for (const x of [-4.45, -2.8, 2.8, 4.45]) C.bx(x - 0.03, x + 0.03, f0, f0 + 2.3, q * 0.76 - 0.03, q * 0.76 + 0.03, STEEL); // 扶手的柱子
      C.bx(-6.6, 6.6, f0 + 2.0, f0 + 2.04, q * 0.6 - 0.02, q * 0.6 + 0.02, STEEL); // 上面的橫桿
    }
    C.hq(-CX, CX, -0.9, 0.9, hb, ROOFL, true); // 車頂
    C.hq(-CX, CX, -hw, hw, f0 + 0.01, [0.30, 0.32, 0.36], true); C.hq(-CX, CX, -0.35, 0.35, f0 + 0.012, [0.38, 0.40, 0.44], true); C.hq(-CX, CX, -hw, hw, f0 + 2.3, WHITE, false); // 地板（中間淺一點）、天花板
    for (const q of [-1, 1]) C.hq(-6.6, 6.6, q * 0.45 - 0.1, q * 0.45 + 0.1, f0 + 2.29, [1, 1, 0.95], false); // 車裡的燈
    for (const q of [-1, 1]) { const x = q * CX, neg = q < 0; // 兩頭（車廂中間的走道門：深色）
      C.vqU(x, -hw, -GW_W, f0, YTT, LGRY, neg); C.vqU(x, GW_W, hw, f0, YTT, LGRY, neg); C.vqU(x, -GW_W, GW_W, f0 + 2.05, YTT, LGRY, neg); // 第 94 批：中間是通道的口（走得過去；最前面、最後面那一節被車頭蓋住）
      C.vqU(x, -hw, hw, YTT, hb, ROOFL, neg); }
    return C.geometry();
  })();
  const noseGeo = (() => { // 車頭（放在最前面、最後面那一節的外面那一頭；本地 x＝CX 往外）
    const C = mesher(), f0 = F0, hb = f0 + CAR_H;
    const prof = [[CX, 0.55, 1.15], [CX + 0.7, 0.62, 0.98], [CX + 0.78, YS0, 1.0], [CX + 0.79, YS1, 1.0], [CX + 0.8, f0 + 0.95, 1.0], [CX + 0.28, f0 + 2.5, 1.12], [CX, hb - 0.12, 0.9]]; // x、y、半寬（前面窄＝切角）
    const cols = [DARK, LGRY, TGRN, LGRY, [0.06, 0.08, 0.10], [0.9, 0.91, 0.92]];
    for (let i = 0; i < prof.length - 1; i++) { const [xa, ya, wa] = prof[i], [xb, yb, wb] = prof[i + 1]; C.quad([xa, ya, wa], [xa, ya, -wa], [xb, yb, -wb], [xb, yb, wb], cols[i]); }
    for (const q of [-1, 1]) { const P = prof.map(([x, y, w]) => [x, y, q * Math.max(w, 0.9)]); for (let i = 1; i < P.length - 1; i++) C.tri(P[0], P[i], P[i + 1], i >= 4 ? [0.06, 0.08, 0.10] : LGRY); } // 兩邊（窗那一段黑的）
    C.vqU(CX, -CAR_W, CAR_W, f0, YTT, LGRY, false); // 接到車身的那一面
    const disc = (z, y, r, col) => { const x = CX + 0.795, n = 10; for (let i = 0; i < n; i++) { const a0 = (i / n) * TAU, a1 = ((i + 1) / n) * TAU; C.tri([x, y, z], [x, y + r * Math.sin(a0), z + r * Math.cos(a0)], [x, y + r * Math.sin(a1), z + r * Math.cos(a1)], col); } };
    for (const q of [-1, 1]) { disc(q * 0.66, f0 + 0.42, 0.13, [1, 0.97, 0.84]); disc(q * 0.66, f0 + 0.42, 0.17, [0.2, 0.2, 0.22]); disc(q * 0.36, f0 + 0.42, 0.06, [0.9, 0.12, 0.1]); } // 圓的車燈（外面一圈黑）、小的紅燈
    return C.geometry();
  })();
  const gwGeo = (() => { // 第 94 批：兩節中間的通道（本地 x −0.3…0.3，畫的時候照兩節的距離拉長）：地板、兩邊的蛇腹、頂
    const C = mesher(), f0 = F0, w = GW_W + 0.06, RB = [0.16, 0.17, 0.19], RB2 = [0.26, 0.27, 0.30];
    C.hq(-0.36, 0.36, -w, w, f0 + 0.005, [0.34, 0.35, 0.38], true); C.hq(-0.36, 0.36, -w, w, f0 + 2.07, RB, false);
    for (let i = 0; i < 6; i++) { const x0 = -0.36 + (i * 0.72) / 6, x1 = x0 + 0.72 / 6, col = i % 2 ? RB : RB2; for (const q of [-1, 1]) { C.vqV(q * w, x0, x1, f0, f0 + 2.07, col, q < 0); C.vqV(q * (w + 0.04), x0, x1, f0, f0 + 2.07, col, q > 0); } C.hq(x0, x1, -w - 0.04, w + 0.04, f0 + 2.11, col, true); }
    return C.geometry();
  })();
  const carGlass = (() => { const Gm = mesher(), hw = CAR_W; for (const q of [-1, 1]) for (const [x0, x1] of WIN) Gm.vqV(q * hw, x0, x1, YW0, YW1, [1, 1, 1], q > 0); return Gm.geometry(); })();
  const carLeaf = (() => { const Lm = mesher(), w = DOOR_W / 4; Lm.bx(-w, w, 1.1, 3.0, -0.03, 0.03, LGRY, null, { pv: GLSD, nv: GLSD }); Lm.bx(-w, w, 1.1, 1.62, -0.035, 0.035, LGRY); Lm.bx(-w, w, 2.86, 3.0, -0.035, 0.035, LGRY); Lm.bx(-w, -w + 0.07, 1.1, 3.0, -0.035, 0.035, LGRY); Lm.bx(w - 0.07, w, 1.1, 3.0, -0.035, 0.035, LGRY); return Lm.geometry(); })();
  const carSignGeo = (() => { const Sm = mesher(); for (const q of [-1, 1]) for (const dx of [-DOOR_X, DOOR_X]) Sm.vqV(q * (CAR_W - 0.1), dx - 0.7, dx + 0.7, F0 + 2.04, F0 + 2.28, [1, 1, 1], q < 0); const g = Sm.geometry(), uv = []; for (let i = 0; i < 4; i++) uv.push(0, 0, 1, 0, 1, 1, 0, 1); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g; })();
  const carSignMat = (() => { const c = mkCanvas(1024, 128), g = c.getContext('2d'); routeMap(g, 0, 0, 1024, 128, null); const t = texOf(c), m = new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.35, roughness: 0.6 }); mats.csign = m; return m; })();
  // ---- 時刻：兩個方向，各自從隧道口出來、停每一站、開進另一頭的隧道口 ----
  const dirs = [1, -1].map((dir) => {
    const L = sB - sA, stops = stations.map((S, i) => ({ p: dir > 0 ? S.s - sA : sB - S.s, si: i })).sort((a, b) => a.p - b.p);
    const segs = []; let t = 0, p = 0;
    for (const st of stops) { const Lr = Math.max(0, st.p - p), T = runT(Lr); segs.push({ k: 'run', t0: t, t1: t + T, p0: p, L: Lr }); t += T; segs.push({ k: 'dwell', t0: t, t1: t + DWELL, p: st.p, si: st.si }); t += DWELL; p = st.p; }
    { const Lr = Math.max(0, L - p), T = runT(Lr); segs.push({ k: 'run', t0: t, t1: t + T, p0: p, L: Lr }); t += T; }
    return { dir, segs, total: t, phase: dir > 0 ? 0 : H / 2, L, stops };
  });
  const maxAct = dirs.reduce((n, d) => n + Math.ceil(d.total / H), 0);
  const carIM = new THREE.InstancedMesh(carGeo, mats.train, maxAct * 4); carIM.name = 'mrt-cars'; carIM.frustumCulled = false; group.add(carIM);
  const glsIM = new THREE.InstancedMesh(carGlass, mats.tglass, maxAct * 4); glsIM.name = 'mrt-car-glass'; glsIM.frustumCulled = false; group.add(glsIM);
  const dorIM = new THREE.InstancedMesh(carLeaf, mats.leaf, maxAct * 4 * 8); dorIM.name = 'mrt-car-doors'; dorIM.frustumCulled = false; group.add(dorIM);
  const noseIM = new THREE.InstancedMesh(noseGeo, mats.train, maxAct * 2); noseIM.name = 'mrt-noses'; noseIM.frustumCulled = false; group.add(noseIM); // 第 80 批：車頭
  const csIM = new THREE.InstancedMesh(carSignGeo, carSignMat, maxAct * 4); csIM.name = 'mrt-car-signs'; csIM.frustumCulled = false; group.add(csIM); // 車門上面的路線圖
  const gwIM = new THREE.InstancedMesh(gwGeo, mats.train, maxAct * 3); gwIM.name = 'mrt-gangways'; gwIM.frustumCulled = false; group.add(gwIM); // 第 94 批：車廂中間的通道
  meshes += 6; tris += (gwGeo.index.count / 3) * maxAct * 3 + (carGeo.index.count / 3 + carGlass.index.count / 3 + (carLeaf.index.count / 3) * 8 + 8) * maxAct * 4 + (noseGeo.index.count / 3) * maxAct * 2;
  const posAt = (d, tau) => { // → { p, v, open, si（停著的站，沒有＝−1）, seg }
    for (const s of d.segs) if (tau < s.t1 || s === d.segs[d.segs.length - 1]) {
      if (s.k === 'dwell') return { p: s.p, v: 0, open: clamp(Math.min(tau - s.t0 - 0.8, s.t1 - tau - 0.8) / 1.2, 0, 1), si: s.si, seg: s };
      const [q, v] = runP(s.L, tau - s.t0); return { p: s.p0 + q, v, open: 0, si: -1, seg: s };
    }
    return null;
  };
  // ---- 狀態 ----
  // 第 87 批：lap＝時間繞了幾圈（列車的 key 才不會在 180 秒那一下換掉：以前坐車剛好碰到就被當成「開進隧道了」、人留在半空中掉到街上）
  // 第 94 批（Nick「別人同時跟你搭也要看的到對方」）：時間照時鐘（opt.clock＝伺服器時間，毫秒）：每支手機同一班車在同一個地方、key 一樣（k＋lap×2＝從 1970 年算第幾班）；
  //   每一格照 dt 走，跟時鐘差一點就慢慢追（最多快慢 25%：坐在車上不會跳）；差很多又不在月台、車上＝直接跳過去；setTime（測試）以後不追時鐘
  const clock = typeof opt.clock === 'function' ? opt.clock : () => Date.now();
  let abs = clock() / 1000, lap = Math.floor(abs / CYCLE), time = abs - lap * CYCLE, sync = true;
  const LAPK = Math.round(CYCLE / H);
  const active = []; // 現在在跑的列車：{ dir, k, d, tau, p, s, open, si, cars: [{ x, z, th }], key }
  const prev = new Map(); // key → 上一格的 open（叮咚）
  const M4 = new THREE.Matrix4(), Q4 = new THREE.Quaternion(), V3 = new THREE.Vector3(), S3 = new THREE.Vector3(1, 1, 1), ZERO = new THREE.Matrix4().makeScale(0, 0, 0), YAX = new THREE.Vector3(0, 1, 0);
  const events = [];
  function trainsNow() {
    active.length = 0;
    for (const d of dirs) {
      const k1 = Math.floor((time - d.phase) / H), k0 = Math.ceil((time - d.phase - d.total) / H);
      for (let k = k0; k <= k1; k++) { const tau = time - d.phase - k * H; if (tau < 0 || tau >= d.total) continue; const ps = posAt(d, tau); if (!ps) continue;
        const key = `${d.dir}:${k + lap * LAPK}`, s = d.dir > 0 ? sA + ps.p : sB - ps.p, tr = { dir: d.dir, k, d, tau, p: ps.p, s, open: ps.open, si: ps.si, seg: ps.seg, v: ps.v, cars: [], key };
        for (let i = 0; i < 4; i++) { const cs = s + d.dir * (i - 1.5) * CAR_P, q = at(cs), tv = TRK_V * d.dir; tr.cars.push({ x: q[0] - q[3] * tv, z: q[1] + q[2] * tv, th: Math.atan2(-q[3] * d.dir, q[2] * d.dir), ux: q[2] * d.dir, uz: q[3] * d.dir, s: cs }); }
        active.push(tr);
        const po = prev.get(key); if (po != null) { if (po === 0 && ps.open > 0 && ps.si >= 0) events.push({ k: 'arrive', tr, si: ps.si }); if (po > 0 && ps.open === 0 && ps.si >= 0) events.push({ k: 'close', tr, si: ps.si }); } prev.set(key, ps.open);
      }
    }
    if (prev.size > 64) for (const k of prev.keys()) if (!active.some((t) => t.key === k)) prev.delete(k);
  }
  // 車廂本地 ↔ 世界
  const carLoc = (c, x, z) => { const dx = x - c.x, dz = z - c.z; return [dx * c.ux + dz * c.uz, -dx * c.uz + dz * c.ux]; };
  const carW = (c, lu, lv) => [c.x + c.ux * lu - c.uz * lv, c.z + c.uz * lu + c.ux * lv];
  const inCar = (c, x, z, m = 0) => { const [lu, lv] = carLoc(c, x, z); return Math.abs(lu) <= 6.9 + m && Math.abs(lv) <= CAR_W + m; };
  // ---- 畫 ----
  const camP = [0, 0];
  function drawTrains() {
    let n = 0, nd = 0, nn = 0;
    for (const tr of active) for (let ci = 0; ci < tr.cars.length; ci++) { const c = tr.cars[ci];
      Q4.setFromAxisAngle(YAX, c.th); V3.set(c.x, YT, c.z); M4.compose(V3, Q4, S3); carIM.setMatrixAt(n, M4); glsIM.setMatrixAt(n, M4); csIM.setMatrixAt(n, M4); n++;
      if (ci === 3) noseIM.setMatrixAt(nn++, M4); else if (ci === 0) { Q4.setFromAxisAngle(YAX, c.th + Math.PI); M4.compose(V3, Q4, S3); noseIM.setMatrixAt(nn++, M4); Q4.setFromAxisAngle(YAX, c.th); }
      for (const q of [-1, 1]) for (const dx of [-DOOR_X, DOOR_X]) for (const lf of [-1, 1]) { const off = lf * (DOOR_W / 4 + (q > 0 ? tr.open : 0) * (DOOR_W / 2)), lu = dx + off, lv = q * (CAR_W - 0.06), [x, z] = carW(c, lu, lv); V3.set(x, YT, z); M4.compose(V3, Q4, S3); dorIM.setMatrixAt(nd++, M4); } // 只開月台那一邊（右手邊）的門
    }
    let ng = 0; for (const tr of active) { const m = tr.cars[1]; if (Math.hypot(m.x - camP[0], m.z - camP[1]) > GW_SEE) continue; for (let ci = 0; ci + 1 < tr.cars.length; ci++) { const a = tr.cars[ci], b = tr.cars[ci + 1], [ax, az] = carW(a, CX, 0), [bx, bz] = carW(b, -CX, 0), dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
      Q4.setFromAxisAngle(YAX, Math.atan2(-dz, dx)); V3.set((ax + bx) / 2, YT, (az + bz) / 2); S3.set(Math.max(0.5, L / 0.6), 1, 1); M4.compose(V3, Q4, S3); gwIM.setMatrixAt(ng++, M4); } }
    S3.set(1, 1, 1); gwIM.count = ng; gwIM.instanceMatrix.needsUpdate = true; if (!ng) gwIM.visible = false; // 遠的車不畫通道（車廂中間那一小段，遠了看不到；省一個 draw call）
    carIM.count = n; glsIM.count = n; csIM.count = n; dorIM.count = nd; noseIM.count = nn; for (const im of [carIM, glsIM, csIM, dorIM, noseIM]) im.instanceMatrix.needsUpdate = true;
  }
  function drawPsd() {
    let i = 0;
    for (const { S, d, q } of psdList) {
      const tr = active.find((t) => t.si === stations.indexOf(S) && t.open > 0 && t.dir === d.sd); const open = tr ? tr.open : 0; // +v 那邊＝往 +s（dir 1）
      const lu = d.u + q * (0.475 + open * 0.95), [x, z] = S.toW(lu, d.v); V3.set(x, YP, z); Q4.setFromAxisAngle(YAX, S.rot); M4.compose(V3, Q4, S3); psdIM.setMatrixAt(i++, M4);
    }
    psdIM.instanceMatrix.needsUpdate = true;
  }
  function nextIn(si, dir) { // 這一站這個方向下一班還要幾秒（0＝在站）
    const d = dirs[dir > 0 ? 0 : 1], st = d.segs.find((s) => s.k === 'dwell' && s.si === si); if (!st) return null;
    let best = Infinity; for (const tr of active) if (tr.dir === dir) { if (tr.si === si) return 0; if (tr.tau < st.t0) best = Math.min(best, st.t0 - tr.tau); }
    const k1 = Math.floor((time - d.phase) / H); for (let k = k1 + 1; k <= k1 + 3; k++) { const tau = time - d.phase - k * H; const w = st.t0 - tau; if (w >= 0) { best = Math.min(best, w); break; } }
    return isFinite(best) ? best : null;
  }
  let boardT = -1;
  function drawBoards() {
    for (let si = 0; si < stations.length; si++) { const S = stations[si]; let ch = false;
      for (const [row, dir] of [[0, 1], [1, -1]]) { const w = nextIn(si, dir), lab = dirLabel(si, dir), txt = w == null ? lab : w === 0 ? `${lab}　列車到站` : `${lab}　下一班 約 ${Math.ceil(w)} 秒`; if (S.board.txt[row] === txt) continue; S.board.txt[row] = txt; ch = true;
        const g = S.board.g, y = row * 64; g.fillStyle = '#101214'; g.fillRect(0, y, 512, 64); g.fillStyle = '#8a5a2b'; g.fillRect(0, y, 10, 64); g.fillStyle = w === 0 ? '#ffd24a' : '#ffffff'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = `700 ${fit(g, txt, 34, 470)}px ${SANS}`; g.fillText(txt, 26, y + 33); }
      if (ch) S.board.tex.needsUpdate = true; }
  }
  // ==== 第 87 批（Nick 2026-11-11「做1」＝原本那句「捷運站也要有生物」）：捷運站裡的小動物 ====
  // 路上的三隻動物（animals.js，opt.makeAnimal）也住進捷運站：每站大廳 4 隻（閘門外、閘門裡各 2）、月台每邊 3 隻（有的在車門旁邊排隊）；
  // 車來了，車門附近的走進車廂坐車（站在車廂裡、跟著車走），到下一站走出來；從隧道開出來的車也會帶 1～2 隻下車；開進隧道的車上的就不見了。
  // 走路用 0.25 公尺的格子（那一層的碰撞＋樓梯、軌道那邊不能走，往外 0.5 公尺），BFS 找路再拉直（一格最多找一次路）；你、別隻擋在前面就停下來等。
  // 一隻 2 個 draw call；90 公尺外藏起來、不算動作。走路的人撞得到（M.movers 的圓），上下車那一下不擋人。
  const mkAni = typeof opt.makeAnimal === 'function' ? opt.makeAnimal : null;
  const ZG = 0.25, ZR = 0.5, ZMAX = 32, ZKINDS = ['pig', 'pinky', 'cham'], ZSPD = { pig: 0.62, pinky: 0.74, cham: 0.58 }, ZQV = PV0 + 0.95; // 排隊的地方離軌道中線多遠
  const Z = { on: false, list: [], seed: 20261111, done: new Map(), pp: null, budget: 0, navs: [], spots: [] };
  const zr = () => { let t = (Z.seed = (Z.seed + 0x6d2b79f5) >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], D8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const ZWALK = { state: 'walk', speed: 0 }, ZIDLE = { state: 'idle', speed: 0 }, ZPP = [0, 0, 0];
  function zNav(S, lvl) { // 那一層哪裡可以走（本地 u、v 的格子）、連在一起的區域
    const gang = S.nm === "港墘", U1 = lvl === 2 ? PL : CU, V1 = lvl === 2 ? PV1 : gang ? 26 : CV, U0 = -U1, V0 = -V1, nu = Math.round((U1 - U0) / ZG), nv = Math.round((V1 - V0) / ZG), free = new Uint8Array(nu * nv);
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) free[j * nu + i] = Math.abs(U0 + (i + 0.5) * ZG) <= U1 - ZR && Math.abs(V0 + (j + 0.5) * ZG) <= V1 - ZR ? 1 : 0;
    const block = (a0, a1, b0, b1) => { const i0 = Math.max(0, Math.floor((Math.min(a0, a1) - ZR - U0) / ZG)), i1 = Math.min(nu - 1, Math.floor((Math.max(a0, a1) + ZR - U0) / ZG)), j0 = Math.max(0, Math.floor((Math.min(b0, b1) - ZR - V0) / ZG)), j1 = Math.min(nv - 1, Math.floor((Math.max(b0, b1) + ZR - V0) / ZG));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) free[j * nu + i] = 0; };
    for (const c of S.cols[lvl]) { const [cu, cv] = S.loc(c.x, c.z); block(cu - c.hx, cu + c.hx, cv - c.hz, cv + c.hz); }
    if (gang) {
      if(lvl===1) {
        for(let j=0;j<nv;j++) for(let i=0;i<nu;i++) {
          const u=U0+(i+0.5)*ZG,v=V0+(j+0.5)*ZG;
          if(!S.ent.some(e=>gqInHall(e,u,v,-0.45)) || Math.abs(v)<15) free[j*nu+i]=0;
        }
      } else for(const d of [-1,1]) for(const q of [-1,1]) block(d*8.6,d*17.4,q*6,q*9);
    } else for (const q of [-1, 1]) block(RAMP.u0 - 0.6, RAMP.u1 + 0.6, q * (RAMP.v0 - 0.1), q * (HOLE1 + 0.1)); // 樓梯、電扶梯（不走上去、不擋在口）
    if (lvl === 2) block(-PL, PL, -PV0, PV0); // 月台門外面＝軌道
    else for (const q of [-1, 1]) block(-CU, CU, q * (CV - 0.15), q * (CV + 1)); // 大廳：天橋的口
    const comp = new Int16Array(nu * nv).fill(-1), comps = [], q = new Int32Array(nu * nv);
    for (let k = 0; k < nu * nv; k++) if (free[k] && comp[k] < 0) { const id = comps.length, cells = []; let h = 0, t = 0; q[t++] = k; comp[k] = id;
      while (h < t) { const c = q[h++]; cells.push(c); const i = c % nu, j = (c - i) / nu; for (const [di, dj] of D4) { const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= nu || jj >= nv) continue; const n = jj * nu + ii; if (free[n] && comp[n] < 0) { comp[n] = id; q[t++] = n; } } }
      comps.push(cells); }
    return { S, lvl, U0, V0, nu, nv, free, comp, comps, q, prev: new Int32Array(nu * nv), seen: new Uint32Array(nu * nv), stamp: 0, y: lvl === 2 || gang ? YP : YC };
  }
  const zCell = (N, u, v) => { const i = Math.floor((u - N.U0) / ZG), j = Math.floor((v - N.V0) / ZG); return i < 0 || j < 0 || i >= N.nu || j >= N.nv ? -1 : j * N.nu + i; };
  const zU = (N, k) => N.U0 + ((k % N.nu) + 0.5) * ZG, zV = (N, k) => N.V0 + (Math.floor(k / N.nu) + 0.5) * ZG;
  const zOk = (N, u, v) => { const k = zCell(N, u, v); return k >= 0 && N.free[k] === 1; };
  function zNear(N, u, v, id) { // 最近的可以走的格子（id＝只要那一區）
    const k0 = zCell(N, u, v); if (k0 >= 0 && N.free[k0] && (id == null || N.comp[k0] === id)) return k0;
    const i0 = Math.floor((u - N.U0) / ZG), j0 = Math.floor((v - N.V0) / ZG);
    for (let r = 1; r <= 16; r++) { let best = -1, bd = Infinity;
      for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) { if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue; const i = i0 + di, j = j0 + dj; if (i < 0 || j < 0 || i >= N.nu || j >= N.nv) continue;
        const k = j * N.nu + i; if (N.free[k] && (id == null || N.comp[k] === id)) { const d = di * di + dj * dj; if (d < bd) { bd = d; best = k; } } }
      if (best >= 0) return best; }
    return -1;
  }
  function zLos(N, u0, v0, u1, v1) { const n = Math.ceil(Math.hypot(u1 - u0, v1 - v0) / 0.1); for (let t = 1; t < n; t++) if (!zOk(N, u0 + ((u1 - u0) * t) / n, v0 + ((v1 - v0) * t) / n)) return false; return true; }
  function zPath(N, u0, v0, k1) { // (u0, v0) → 格子 k1：拉直過的點 [[u, v] …]；找不到＝null
    const k0 = zNear(N, u0, v0, N.comp[k1]); if (k0 < 0) return null;
    const { nu, nv, free, prev, seen, q } = N, st = ++N.stamp; let h = 0, t = 0, found = k0 === k1; q[t++] = k0; seen[k0] = st; prev[k0] = -1;
    while (h < t && !found) { const c = q[h++], i = c % nu, j = (c - i) / nu;
      for (const [di, dj] of D8) { const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= nu || jj >= nv) continue; const n = jj * nu + ii; if (!free[n] || seen[n] === st) continue;
        if (di && dj && (!free[j * nu + ii] || !free[jj * nu + i])) continue; seen[n] = st; prev[n] = c; if (n === k1) { found = true; break; } q[t++] = n; } }
    if (!found) return null;
    const cells = []; for (let c = k1; c >= 0; c = prev[c]) cells.push(c); cells.reverse();
    const out = []; let cu = u0, cv = v0, i = 0;
    while (i < cells.length - 1) { let j = i + 1; while (j + 1 < cells.length && zLos(N, cu, cv, zU(N, cells[j + 1]), zV(N, cells[j + 1]))) j++; cu = zU(N, cells[j]); cv = zV(N, cells[j]); out.push([cu, cv]); i = j; }
    if (!out.length) out.push([zU(N, k1), zV(N, k1)]);
    return out;
  }
  const zAct = (key) => { for (const t of active) if (t.key === key) return t; return null; };
  const zDoneCk = (key, k) => { const t = zAct(key); if (!t || t.si < 0 || t.open === 0) Z.done.delete(k); };
  const zNavOf = (si, lvl) => Z.navs[si * 2 + lvl - 1];
  function zNew(kind) { // 一隻（還沒做模型；update 裡一格做 3 隻）
    const a = { kind, C: null, free: true, si: -1, lvl: 0, sd: 0, N: null, comp: -1, x: 0, z: 0, y: 0, hd: 0, v: 0, st: 'idle', t: 0, wp: null, wi: 0, bk: 0, blk: 0, spd: ZSPD[kind] * (0.9 + 0.2 * zr()), spot: null, ride: null, tkey: null, tci: 0, fx: 0, fz: 0 };
    Z.list.push(a); return a;
  }
  function zTake() { for (const a of Z.list) if (a.free && a.st === 'gone') return a; return Z.list.length < ZMAX ? zNew(ZKINDS[Math.floor(zr() * 3)]) : null; }
  function zGone(a) { zUnspot(a); a.free = true; a.st = 'gone'; a.ride = null; a.wp = null; a.v = 0; if (a.C) a.C.group.visible = false; }
  function zPut(a, si, lvl, k, sd = 0) { // 放在那一層的格子 k
    const N = zNavOf(si, lvl), [x, z] = N.S.toW(zU(N, k), zV(N, k)); Object.assign(a, { free: false, si, lvl, sd, N, comp: N.comp[k], x, z, fx: x, fz: z, y: N.y, hd: N.S.rot + (zr() - 0.5) * 6, st: 'idle', t: 1 + zr() * 4, wp: null, ride: null });
  }
  function zUnspot(a) { if (a.spot) { a.spot.a = null; a.spot = null; } }
  function zBusy(a, x, z, r) { // 那裡有別隻（或牠要去的地方）、或你
    for (const b of Z.list) if (b !== a && !b.free && b.lvl === a.lvl && b.si === a.si && (Math.hypot(b.x - x, b.z - z) < r || Math.hypot(b.fx - x, b.fz - z) < r)) return true;
    const pp = Z.pp; return !!(pp && Math.abs(pp[2] - a.y) < 1.5 && Math.hypot(pp[0] - x, pp[1] - z) < r + 0.3);
  }
  function zGo(a, u, v, wantK = null) { // 走去 (u, v)（同一區最近的格子）
    const N = a.N, k1 = wantK ?? zNear(N, u, v, a.comp); if (k1 < 0) return false;
    const [u0, v0] = N.S.loc(a.x, a.z), p = zPath(N, u0, v0, k1); if (!p) return false;
    a.wp = p.map(([pu, pv]) => N.S.toW(pu, pv)); a.wi = 0; a.st = 'walk'; a.blk = 0; const e = a.wp[a.wp.length - 1]; a.fx = e[0]; a.fz = e[1]; return true;
  }
  function zPick(a) { // 下一個要去哪裡（一格最多找一次路）
    if (Z.budget <= 0) { a.t = 0.05; return; } Z.budget--;
    const N = a.N, S = N.S;
    if (a.lvl === 2 && zr() < 0.45) { // 去車門旁邊排隊
      const list = Z.spots[a.si * 2 + (a.sd > 0 ? 1 : 0)].filter((s) => !s.a && s.comp === a.comp && !zBusy(a, s.x, s.z, 1.1));
      if (list.length) { const s = list[Math.floor(zr() * list.length)]; if (zGo(a, s.u, s.v, s.k)) { zUnspot(a); a.spot = s; s.a = a; return; } } }
    zUnspot(a);
    const cells = N.comps[a.comp];
    for (let tries = 0; tries < 8; tries++) { const k = cells[Math.floor(zr() * cells.length)], [x, z] = S.toW(zU(N, k), zV(N, k)); if (Math.hypot(x - a.x, z - a.z) < 3 || zBusy(a, x, z, 1.4)) continue; if (zGo(a, 0, 0, k)) return; }
    a.st = 'idle'; a.t = 1 + zr() * 2;
  }
  function zBlocked(a, fx, fz) { // 前面有你、別隻
    const pp = Z.pp; if (pp && Math.abs(pp[2] - a.y) < 1.2 && Math.hypot(pp[0] - fx, pp[1] - fz) < 0.8) return true;
    for (const b of Z.list) if (b !== a && !b.free && b.lvl === a.lvl && b.si === a.si && b.st !== 'ride' && Math.hypot(b.x - fx, b.z - fz) < 0.75 && Math.hypot(b.x - a.x, b.z - a.z) > 0.2) return true;
    return false;
  }
  function zMove(a, dt, check, speed = a.spd) { // 沿著 a.wp 走；走到最後一點回傳 true
    const tg = a.wp[a.wi], dx = tg[0] - a.x, dz = tg[1] - a.z, d = Math.hypot(dx, dz);
    if (d < 0.06) { a.wi++; a.v = speed; return a.wi >= a.wp.length; }
    const dh = wrapA(Math.atan2(-dz, dx) - a.hd), turn = 3.4 * dt; a.hd = wrapA(a.hd + clamp(dh, -turn, turn));
    if (check && zBlocked(a, a.x + Math.cos(a.hd) * 0.75, a.z - Math.sin(a.hd) * 0.75)) { a.v = 0; a.blk += dt; return false; }
    a.blk = 0; const sp = speed * (Math.abs(dh) > 1.0 ? 0.3 : 1), s = Math.min(d, sp * dt); a.x += (dx / d) * s; a.z += (dz / d) * s; a.v = sp; return false;
  }
  function zDoorsOK(S, si, sd) { // 這一邊哪幾個車門前面可以站（樓梯旁邊那兩個不行）
    const N = zNavOf(si, 2); return DOOR_U.filter((du) => zOk(N, du, sd * ZQV));
  }
  function zCarOf(tr, S, du, sd) { const [x, z] = S.toW(du, sd * PV0); for (let i = 0; i < tr.cars.length; i++) { const [lu, lv] = carLoc(tr.cars[i], x, z); if (Math.abs(lu) <= 6.9 && Math.abs(lv) < CAR_W + 0.6) return [i, lu]; } return null; }
  function zRide(a, tr, ci) { // 站進車廂裡（車廂本地的位置記起來）
    if (!tr) { zGone(a); return; } const c = tr.cars[ci], [lu, lv] = carLoc(c, a.x, a.z);
    zUnspot(a); a.ride = { key: tr.key, ci, lu: clamp(lu, -6.4, 6.4), lv: clamp(lv, -0.55, 0.55), lh: wrapA(c.th - a.hd) }; a.st = 'ride'; a.lvl = 3; a.y = YP; a.v = 0; a.wp = null;
  }
  function zDoorD(a, sd) { const [u0, v0] = a.N.S.loc(a.x, a.z); let bd = Infinity; for (const d of zDoorsOK(a.N.S, a.si, sd)) bd = Math.min(bd, Math.hypot(d - u0, sd * ZQV - v0)); return bd; }
  function zBoard(a, tr, delay, maxD = 3.5) { // 走去最近的車門（maxD 公尺內）、走進車廂
    const si = tr.si, sd = tr.dir, S = stations[si], N = a.N, [u0, v0] = S.loc(a.x, a.z);
    let du = null, bd = maxD; for (const d of zDoorsOK(S, si, sd)) { const dd = Math.hypot(d - u0, sd * ZQV - v0); if (dd < bd) { bd = dd; du = d; } }
    if (du == null) return false; const cl = zCarOf(tr, S, du, sd); if (!cl) return false;
    const k1 = zNear(N, du, sd * ZQV, a.comp); if (k1 < 0) return false; const p = zPath(N, u0, v0, k1); if (!p) return false;
    const c = tr.cars[cl[0]], dlu = Math.sign(cl[1]) * DOOR_X;
    a.wp = [...p.map(([pu, pv]) => S.toW(pu, pv)), S.toW(du, sd * (PV0 + 0.2)), carW(c, dlu, CAR_W - 0.35), carW(c, dlu + (zr() - 0.5) * 1.4, (zr() - 0.5) * 0.9)];
    a.bk = a.wp.length - 2; a.wi = 0; a.st = 'board'; a.t = delay; a.tkey = tr.key; a.tci = cl[0]; zUnspot(a); const e = a.wp[a.wp.length - 1]; a.fx = e[0]; a.fz = e[1]; return true;
  }
  function zAlight(a, tr, delay) { // 從最近的（可以站的）車門走出去、站到月台上
    const si = tr.si, sd = tr.dir, S = stations[si], N = zNavOf(si, 2);
    // 文德站第三節的兩個門都在樓梯旁。沿車內走道找全列車最近的可用門。
    const [u] = S.loc(a.x, a.z);
    const doors = zDoorsOK(S, si, sd).sort((a,b) => Math.abs(a-u) - Math.abs(b-u));
    for (const du of doors) {
      const door = zCarOf(tr, S, du, sd);
      if (!door) continue;
      const k = zNear(N, du + (zr() - 0.5) * 1.6, sd * (ZQV + 0.3 + zr() * 1.2));
      if (k < 0) continue;
      const c = tr.cars[door[0]], dlu = Math.sign(door[1]) * DOOR_X;
      const end = S.toW(zU(N, k), zV(N, k));
      a.wp = [carW(c, dlu, 0.2), carW(c, dlu, CAR_W + 0.15), S.toW(du, sd * (PV0 + 0.45)), end];
      // 要跨車廂時加快腳步，在關門前走完。下車後仍用原本的走速。
      const exitSpeed = Math.max(a.spd, (Math.abs(du-u) + 4.5) / 8.5);
      Object.assign(a, { st: 'alight', wi: 0, t: delay, si, sd, N, comp: N.comp[k], tkey: tr.key,
        ride: null, lvl: 2, exitSpeed, fx: end[0], fz: end[1] });
      return;
    }
    zGone(a);
  }
  function zPlaceRider(a, tr, sd) { // 從隧道開出來的車上本來就有的：站在可以下車的車門旁邊
    const si = tr.si, S = stations[si], ok = zDoorsOK(S, si, sd); if (!ok.length) return false;
    const du = ok[Math.floor(zr() * ok.length)], cl = zCarOf(tr, S, du, sd); if (!cl) return false;
    const c = tr.cars[cl[0]], dlu = Math.sign(cl[1]) * DOOR_X, lu = dlu + (zr() - 0.5) * 1.4, lv = (zr() - 0.5) * 0.9, [x, z] = carW(c, lu, lv);
    Object.assign(a, { free: false, si, sd, x, z, y: YP, lvl: 3, st: 'ride', ride: { key: tr.key, ci: cl[0], lu, lv, lh: (zr() - 0.5) * 6 }, wp: null, v: 0 }); a.hd = c.th - a.ride.lh; return true;
  }
  const zCount = (si, sd) => { let n = 0; for (const a of Z.list) if (!a.free && a.lvl === 2 && a.si === si && a.sd === sd && a.st !== 'board') n++; return n; };
  function zArrive(tr) { // 列車到站、門開了：車上的下車、從隧道來的帶幾隻、車門旁邊的上車
    const si = tr.si, sd = tr.dir; let n = 0;
    for (const a of Z.list) if (!a.free && a.st === 'ride' && a.ride.key === tr.key) zAlight(a, tr, 0.2 + 0.7 * n++);
    if (tr.d.stops[0].si === si) { const add = Math.min(2, Math.max(0, 4 - zCount(si, sd))); for (let i = 0; i < add; i++) { const a = zTake(); if (!a || !zPlaceRider(a, tr, sd)) break; zAlight(a, tr, 0.2 + 0.7 * n++); } }
    let left = zCount(si, sd), nb = 0; const p = left > 3 ? 0.85 : 0.55; // 月台上（含剛下車的）至少留 1 隻
    const ok = (a) => !a.free && a.lvl === 2 && a.si === si && a.sd === sd && (a.st === 'idle' || a.st === 'queue' || a.st === 'walk');
    for (const a of Z.list) if (left > 1 && ok(a) && (a.st === 'queue' || zr() < p)) if (zBoard(a, tr, 1.0 + 0.6 * n + zr() * 0.6)) { left--; nb++; } // 在車門旁邊排隊的一定上車
    if (!nb && left > 1) { let best = null, bd = 6; for (const a of Z.list) if (ok(a)) { const d = zDoorD(a, sd); if (d < bd) { bd = d; best = a; } } if (best) zBoard(best, tr, 0.6, 6); } // 沒有人上：離車門最近的那隻上
  }
  function zInit() {
    Z.on = true;
    for (let si = 0; si < stations.length; si++) { const S = stations[si]; Z.navs.push(zNav(S, 1), zNav(S, 2));
      for (const sd of [-1, 1]) { const N = zNavOf(si, 2), sp = []; for (const du of zDoorsOK(S, si, sd)) for (const q of [-1, 1]) { const u = du + q * 1.35, v = sd * ZQV, k = zCell(N, u, v); if (k >= 0 && N.free[k]) { const [x, z] = S.toW(u, v); sp.push({ u, v, k, x, z, comp: N.comp[k], a: null }); } } Z.spots[si * 2 + (sd > 0 ? 1 : 0)] = sp; } }
    for (let si = 0; si < stations.length; si++) {
      const H1 = zNavOf(si, 1), big = H1.comps.map((c, i) => [c.length, i]).filter((c) => c[0] > 400).sort((p, q) => q[0] - p[0]).slice(0, 2);
      for (const [, id] of big) for (let n = 0; n < 2; n++) { const cells = H1.comps[id], a = zNew(ZKINDS[Math.floor(zr() * 3)]); let k = cells[0];
        for (let t = 0; t < 12; t++) { k = cells[Math.floor(zr() * cells.length)]; const [x, z] = H1.S.toW(zU(H1, k), zV(H1, k)); if (!Z.list.some((b) => !b.free && Math.hypot(b.x - x, b.z - z) < 2)) break; }
        zPut(a, si, 1, k); }
      const P2 = zNavOf(si, 2);
      for (const sd of [-1, 1]) { const side = P2.comps.filter((c) => c.length > 200 && Math.sign(zV(P2, c[0])) === sd), tot = side.reduce((s, c) => s + c.length, 0); if (!tot) continue;
        for (let n = 0; n < 3; n++) { const a = zNew(ZKINDS[Math.floor(zr() * 3)]); let k = side[0][0];
          for (let t = 0; t < 12; t++) { let r = zr() * tot, c = side[0]; for (const cc of side) { if (r < cc.length) { c = cc; break; } r -= cc.length; } k = c[Math.floor(zr() * c.length)]; const [x, z] = P2.S.toW(zU(P2, k), zV(P2, k)); if (!Z.list.some((b) => !b.free && Math.hypot(b.x - x, b.z - z) < 2)) break; }
          zPut(a, si, 2, k, sd); } } }
  }
  function zStep(dt) { // 每一格（在內湖附近）：上下車、走路、站著；畫的位置
    if (!Z.on) { if (!mkAni) return; let d = Infinity; for (const S of stations) d = Math.min(d, Math.hypot(S.x - camP[0], S.z - camP[1])); if (d > 400) return; zInit(); }
    Z.budget = 1; dt = Math.min(dt, 0.2);
    for (const tr of active) if (tr.si >= 0 && tr.open > 0.7) { const k = tr.key + '@' + tr.si; if (!Z.done.has(k)) { Z.done.set(k, tr.key); zArrive(tr); } }
    Z.done.forEach(zDoneCk); // 車門關好、開走了＝下次到站再算一次
    let nb = 0;
    for (const a of Z.list) {
      if (a.free) continue;
      if (!a.C && nb < 3) { nb++; a.C = mkAni({ animal: a.kind, age: 'adult' }); a.C.group.name = 'mrt-animal-' + a.kind; group.add(a.C.group); }
      if (a.st === 'ride') { const tr = zAct(a.ride.key); if (!tr) { zGone(a); continue; } const c = tr.cars[a.ride.ci], [x, z] = carW(c, a.ride.lu, a.ride.lv); a.x = x; a.z = z; a.hd = c.th - a.ride.lh; a.y = YP; a.v = 0; }
      else if (a.st === 'board') {
        const tr = zAct(a.tkey); if (!tr || tr.si !== a.si || tr.tau > tr.seg.t1 - 2.4) { if (tr && a.wi >= a.bk) zRide(a, tr, a.tci); else if (!tr && a.wi >= a.bk) zGone(a); else { a.st = 'idle'; a.t = 0.5; a.wp = null; a.v = 0; const k = zNear(a.N, ...a.N.S.loc(a.x, a.z), a.comp); if (k >= 0) { const [x, z] = a.N.S.toW(zU(a.N, k), zV(a.N, k)); a.x = x; a.z = z; } } continue; } // 車門要關了（關門前 2 秒）：還沒走進車門＝回月台
        if (a.t > 0) { a.t -= dt; a.v = 0; continue; }
        if (zMove(a, dt, a.wi < a.bk - 1)) zRide(a, tr, a.tci);
      } else if (a.st === 'alight') { if (a.t > 0) { a.t -= dt; const tr = zAct(a.tkey); if (!tr) { zGone(a); continue; } a.v = 0; continue; } if (zMove(a, dt, false, a.exitSpeed)) { a.st = 'idle'; a.t = 0.8 + zr() * 2; a.wp = null; a.v = 0; } }
      else if (a.st === 'walk') { if (zMove(a, dt, true)) { a.wp = null; a.v = 0; if (a.spot) { a.st = 'queue'; a.t = 10 + zr() * 20; a.hd = a.N.S.rot + (a.sd > 0 ? Math.PI / 2 : -Math.PI / 2); } else { a.st = 'idle'; a.t = 2 + zr() * 6; } } else if (a.blk > 1.6) { a.st = 'idle'; a.t = 0.3 + zr() * 0.6; a.wp = null; a.v = 0; zUnspot(a); a.fx = a.x; a.fz = a.z; } }
      else if (a.st === 'idle' || a.st === 'queue') { a.v = 0; a.t -= dt; if (a.t <= 0) zPick(a); }
    }
    for (const a of Z.list) { if (!a.C) continue; const g = a.C.group;
      const vis = !a.free && Math.hypot(a.x - camP[0], a.z - camP[1]) < 90; g.visible = vis; if (!vis) continue;
      g.position.set(a.x, a.y, a.z); g.rotation.y = a.hd; const o = a.v > 0.02 ? ZWALK : ZIDLE; ZWALK.speed = a.v; a.C.update(dt, o); }
  }
  function zMovers(mv, si, y, key, ci) { // 走路的人撞得到（站著、走著的；上下車那一下不擋）
    if (!Z.on) return;
    for (const a of Z.list) { if (a.free || !a.C || a.st === 'board' || a.st === 'alight') continue;
      if (key != null ? !(a.st === 'ride' && a.ride.key === key && a.ride.ci === ci) : a.si !== si || a.st === 'ride' || Math.abs(a.y - y) > 0.5) continue;
      mv.push({ t: 'circle', x: a.x, z: a.z, r: Math.min(0.42, a.C.radius || 0.35), h: a.y + (a.C.height || 0.8), y0: a.y - 0.3 }); }
  }
  // ---- 走路的人 ----
  const P = {
    group, stations, info: { meshes, tris: Math.round(tris), stations: stations.map((s) => s.nm), hole: { u0: RAMP.u0, u1: RAMP.u1, v0: RAMP.v0, v1: HOLE1 }, // hole：月台地板樓梯、電扶梯的洞（站的座標 u、|v|）
      esc: ESCS.length, escSteps: nSteps, T: CYCLE, H, dwell: DWELL, maxTrains: maxAct, sA, sB, len: sB - sA, dirs: dirs.map((d) => ({ dir: d.dir, phase: d.phase, total: Math.round(d.total * 10) / 10, stops: d.stops.map((s) => Math.round(s.p)), dwells: d.segs.filter((s) => s.k === 'dwell').map((s) => ({ si: s.si, t0: Math.round(s.t0 * 10) / 10, t1: Math.round(s.t1 * 10) / 10 })) })) },
    YT, YP, YC, ride: null, lvl: 0, si: -1, py: 0, movers: [],
    get time() { return time; }, get abs() { return abs; }, get sync() { return sync; }, setTime(t) { time = ((t % CYCLE) + CYCLE) % CYCLE; abs = lap * CYCLE + time; sync = false; prev.clear(); trainsNow(); events.length = 0; }, // setTime：測試用（以後不追時鐘）
    syncNow() { abs = clock() / 1000; lap = Math.floor(abs / CYCLE); time = abs - lap * CYCLE; sync = true; prev.clear(); trainsNow(); events.length = 0; }, // 測試用：回到照時鐘
    animals: () => Z.list.filter((a) => !a.free).map((a) => { const [u, v] = a.si >= 0 ? stations[a.si].loc(a.x, a.z) : [0, 0]; return { k: a.kind, si: a.si, lvl: a.lvl, sd: a.sd, st: a.st, x: +a.x.toFixed(2), z: +a.z.toFixed(2), y: +a.y.toFixed(2), u: +u.toFixed(2), v: +v.toFixed(2), hd: +a.hd.toFixed(2), ride: a.ride ? a.ride.key : null, ci: a.ride ? a.ride.ci : null, spot: !!a.spot, vis: !!(a.C && a.C.group.visible), built: !!a.C }; }), // 第 87 批：捷運站的小動物（測試）
    zoo: Z,
    trains: () => active.map((t) => ({ key: t.key, dir: t.dir, k: t.k, p: Math.round(t.p * 10) / 10, s: Math.round(t.s * 10) / 10, x: t.cars[0].x, z: t.cars[0].z, stop: t.si, si: t.si, open: t.open, v: t.v, tau: Math.round(t.tau * 10) / 10, cars: t.cars.map((c) => ({ x: c.x, z: c.z, th: c.th, ux: c.ux, uz: c.uz })) })),
    at(x, z) { for (let i = 0; i < stations.length; i++) { const [u, v] = stations[i].loc(x, z); if (Math.abs(u) < stations[i].reach && Math.abs(v) < 32) return i; } return -1; },
    loc: (si, x, z) => stations[si].loc(x, z), toW: (si, u, v) => stations[si].toW(u, v),
    cols: (si, lvl) => (si >= 0 && stations[si].cols[lvl]) || [],
    dirLabel,
    heightAt(x, z) { // 候選的高度裡挑最接近上一格的（大廳在月台下面、街在天橋下面：夾層）
      if (P.ride) { const c = P.ride.tr.cars[P.ride.car]; if (inCar(c, x, z, 3.0)) return YP; } // 第 82 批：坐車的時候車廂附近都是車廂的地板（不會掉到街上）
      const si = P.at(x, z); if (si < 0) return null; const S = stations[si], [u, v] = S.loc(x, z), av = Math.abs(v), cand = []; let stair = false;
      const gang=S.nm==='港墘', landing=gang?YP:YC;
      if(gang && P.py>YP-1) {
        const x=Math.abs(u);
        if(x>=9 && x<=17 && av>=6 && av<=9) return YP+GQ_RISE*(x-9)/8;
        if(x>=17 && x<=21.1 && av<=9.1 && P.py>YP+3) return YP+GQ_RISE;
      }
      if (Math.abs(u) <= PL + 0.2 && av >= PV0 - 0.4 && av <= PV1 + 0.3) { if (!gang && u >= RAMP.u0 && u <= RAMP.u1 && av >= RAMP.v0 && av <= HOLE1 && Math.abs(P.py - YC) < Math.abs(P.py)) return YC + ((YP - YC) * (u - RAMP.u0)) / (RAMP.u1 - RAMP.u0); cand.push(YP); }
      if (Math.abs(u) <= PL + 0.2 && av < PV0 - 0.4) { let on = false; for (const tr of active) if (tr.si === si) for (const c of tr.cars) if (inCar(c, x, z, 0.35)) on = true; cand.push(on ? YP : YT); }
      if (!gang && Math.abs(u) <= CU + 0.3 && av <= CV + 0.3) cand.push(YC);
      for (const e of S.ent) { const vlo = Math.min(e.v0, e.v1) - 0.3, vhi = Math.max(e.v0, e.v1) + 0.3, bl = Math.min(e.s * CV, e.v0) - 0.3, bh = Math.max(e.s * CV, e.v0) + 0.3, inB = u >= e.bu0 - 0.3 && u <= e.bu1 + 0.3;
        if (gang ? gqInHall(e,u,v,0.3) : inB && v >= bl && v <= bh) cand.push(landing); // 天橋
        if (v >= vlo && v <= vhi) { if (u >= Math.min(e.u0, e.uS) - 0.3 && u <= Math.max(e.u0, e.uS) + 0.3) cand.push(landing); const f = (u - e.uS) / (e.u1 - e.uS); if (f > 0 && f <= 1.03) { cand.push(Math.max(0, landing * (1 - f))); stair = true; } } } // 平台、樓梯（往 dir 下去）
      if (!cand.length) return null; let best = cand[0]; for (const c of cand) if (Math.abs(c - P.py) < Math.abs(best - P.py)) best = c;
      if (!stair && Math.abs(P.py) < Math.abs(best - P.py)) return null; // 第 94 批（Nick「走到捷運站下方時會突然被傳送到捷運站上裡出不去」）：站的下面也是街（以前只有樓上的高度可以選）
      return best;
    },
    levelOf: (y) => (y == null ? 0 : y > 10 ? 2 : y > 3 ? 1 : 0),
    rideRef(x, z, h) { const R = P.ride; if (!R || !R.tr || !R.tr.cars[R.car]) return null; const c = R.tr.cars[R.car], [lu, lv] = carLoc(c, x, z); return [R.key, R.car, Math.round(lu * 100) / 100, Math.round(lv * 100) / 100, Math.round(wrapA(h - c.th) * 1000) / 1000]; }, // 第 94 批：朋友看得到你坐在哪一節（列車的 key、第幾節、車廂裡的位置、方向）
    placeOn(key, ci, lu, lv, lh) { const tr = active.find((t) => t.key === key), c = tr && tr.cars[ci]; if (!c) return null; const [x, z] = carW(c, lu, lv); return { x, z, y: YP, h: wrapA(c.th + lh) }; }, // 朋友坐的那一班在我這邊的哪裡（沒有＝null）
    leave() { P.ride = null; P.movers.length = 0; },
    getOff(px, pz) { // 按「下車」：車停著、門開著 → 從最近的車門走到月台上（回傳要站的地方）；不行＝null
      const R = P.ride; if (!R) return null; const tr = active.find((t) => t.key === R.key); if (!tr || tr.si < 0 || tr.open < 0.5) return null;
      const S = stations[tr.si], c = tr.cars[R.car], [lu] = carLoc(c, px, pz), dx = Math.abs(lu - DOOR_X) < Math.abs(lu + DOOR_X) ? DOOR_X : -DOOR_X, [u] = S.loc(...carW(c, dx, 0)), sd = tr.dir, [x, z] = S.toW(u, sd * (PV0 + 1.2));
      P.ride = null; P.movers.length = 0; return { x, z, heading: Math.atan2(-(z - pz), x - px), nm: S.nm };
    },
    update(camera, dt) {
      const dd = Math.max(0, Math.min(0.2, +dt || 0)); abs += dd;
      if (sync) { const e = clock() / 1000 - abs; if (!Number.isFinite(e)) { /* 時鐘壞了：照 dt 走 */ } else if (Math.abs(e) > 2.5 && !P.ride && P.lvl < 2) abs += e; else abs += clamp(e * Math.min(1, dd), -0.25 * dd, 0.25 * dd); }
      lap = Math.floor(abs / CYCLE); time = abs - lap * CYCLE; trainsNow();
      if (camera) { camP[0] = camera.position.x; camP[1] = camera.position.z; }
      let near = false, detail = false;
      for (const S of stations) {
        const d = Math.hypot(S.x - camP[0], S.z - camP[1]);
        S.group.visible = d < 1500;
        S.signs.visible = d < 380;
        for (const mesh of S.interior) mesh.visible = d < 180;
        if (d < 180) detail = true;
        if (d < 2600) near = true;
      }
      carIM.visible = glsIM.visible = dorIM.visible = noseIM.visible = csIM.visible = gwIM.visible = near;
      psdIM.visible = stepIM.visible = detail;
      if (near) {
        drawTrains();
        if (detail) {
          drawPsd(); drawSteps();
          if (time - boardT > 1 || time < boardT) { boardT = time; drawBoards(); }
        }
        zStep(dt);
      }
      else if (Z.on) for (const a of Z.list) if (a.C) a.C.group.visible = false;
    },
    // 走路的人在 (px, pz)、腳下 py；回傳這一格要做的事
    step(dt, px, pz, py, walking) {
      const out = { shift: null, esc: false, lvl: 0, si: -1, ride: !!P.ride, toast: null, chime: false, beep: false, action: null, eject: null, cap: null }, evs = events.splice(0); // cap＝鏡頭最高（天花板、罩子）
      P.py = py; if (walking) { ZPP[0] = px; ZPP[1] = pz; ZPP[2] = py; Z.pp = ZPP; } else Z.pp = null; // 第 87 批：小動物看得到你（每格不 new）
      if (!walking && P.ride) { // 第 82 批：坐車的時候停一下（換視角、跳出來的東西⋯）：人還是跟著車走，不會留在半空中、掉到街上
        const R = P.ride, tr = active.find((t) => t.key === R.key);
        if (tr) { const c = tr.cars[R.car], c0 = R.pose, [lu, lv] = carLoc(c0, px, pz), [nx, nz] = carW(c, lu, lv); out.shift = [nx - px, nz - pz, wrapA(c.th - c0.th)]; R.pose = { x: c.x, z: c.z, th: c.th, ux: c.ux, uz: c.uz }; R.tr = tr; out.lvl = 3; out.ride = true; out.si = tr.si; out.cap = YP + 2.0; return out; }
      }
      if (!walking) { P.ride = null; P.movers.length = 0; P.lvl = 0; P.si = -1; P.lastU = null; return out; }
      const mv = P.movers; mv.length = 0;
      if (P.ride) {
        const R = P.ride, tr = active.find((t) => t.key === R.key);
        if (!tr) { P.ride = null; out.toast = '列車開進隧道了'; } else {
          const c = tr.cars[R.car], c0 = R.pose, [lu, lv] = carLoc(c0, px, pz); // 上一格車廂的本地座標 → 這一格的世界座標
          const [nx, nz] = carW(c, lu, lv); out.shift = [nx - px, nz - pz, wrapA(c.th - c0.th)]; R.pose = { x: c.x, z: c.z, th: c.th, ux: c.ux, uz: c.uz };
          R.tr = tr; px = nx; pz = nz;
          let [u2, v2] = carLoc(c, px, pz), cc = c;
          const sw = Math.abs(v2) < 0.6 && Math.abs(u2) > CAR_P / 2 && Math.abs(u2) < 9 ? Math.sign(u2) : 0; // 第 94 批（Nick「搭捷運時要可以走到別的車廂」）：走過兩節中間的通道＝換到那一節
          if (sw && R.car + sw >= 0 && R.car + sw < tr.cars.length) { R.car += sw; cc = tr.cars[R.car]; R.pose = { x: cc.x, z: cc.z, th: cc.th, ux: cc.ux, uz: cc.uz }; [u2, v2] = carLoc(cc, px, pz); }
          for (let i = 0; i < tr.cars.length; i++) carWalls(tr.cars[i], tr.open, mv, i); zMovers(mv, -1, 0, R.key, R.car);
          const gw = (u) => Math.abs(v2) < 0.5 && Math.abs(u) < 7.45 && (u > 0 ? R.car < tr.cars.length - 1 : R.car > 0); // 在通道裡（往那一頭有下一節）
          const last = tr.si >= 0 && tr.d.stops[tr.d.stops.length - 1].si === tr.si;
          if (Math.abs(u2) > 12 || Math.abs(v2) > 5) { P.ride = null; P.movers.length = 0; } // 第 82 批：被搬走了（去這裡⋯）：不是坐車了
          else if (tr.open > 0.5 && (Math.abs(v2) > (R.walkOut ? CAR_W + 1.2 : CAR_W + 0.05) || (Math.abs(u2) > 6.95 && !gw(u2)))) { P.ride = null; if (!R.walkOut) out.toast = `${stations[tr.si].nm}　下車了`; } // 走出車門＝下車（終點站自己走出去的：走到月台上才算）
          else {
            if (tr.open < 0.5 && ((Math.abs(u2) > 6.9 - 0.3 && !gw(u2)) || Math.abs(v2) > CAR_W - 0.3)) { // 第 82 批：車門關著跑到車廂的牆外面（手機一格很久、轉彎）：拉回車廂裡面
              const cu = gw(u2) ? u2 : clamp(u2, -6.6, 6.6), cv = clamp(v2, -(CAR_W - 0.3), CAR_W - 0.3), [qx, qz] = carW(cc, cu, cv); out.shift[0] += qx - px; out.shift[1] += qz - pz; px = qx; pz = qz; }
            if (last && tr.open > 0.9 && tr.tau > tr.seg.t1 - 4.6 && !R.walkOut) { // 第 94 批（Nick「偶爾搭一搭會突然被傳送到下一站」）：終點站，車門要關了：自己走到最近的車門、走出去（以前車門關了一下子搬到月台上）
              const lu0 = clamp(carLoc(cc, px, pz)[0], -6.6, 6.6), dx = Math.abs(lu0 - DOOR_X) < Math.abs(lu0 + DOOR_X) ? DOOR_X : -DOOR_X; R.walkOut = { ci: R.car, dx }; out.toast = '終點站，大家都要下車喔'; }
            if (R.walkOut && tr.open > 0) { // 先走到車門前面（沿著車廂），再往月台走（每秒 3 公尺）
              const W = R.walkOut, wc = tr.cars[W.ci], [wu, wv] = carLoc(wc, px, pz), st = 3 * Math.min(0.2, dt), du = W.dx - wu;
              let tu = wu, tv = wv; if (Math.abs(du) > 0.08) { tu = wu + clamp(du, -st, st); tv = wv + clamp(clamp(wv, -0.6, 0.6) - wv, -st, st); } else tv = wv + st;
              const [qx, qz] = carW(wc, tu, tv); out.shift[0] += qx - px; out.shift[1] += qz - pz; px = qx; pz = qz; }
            if (tr.si >= 0 && tr.si !== R.lastSi && tr.open > 0) { R.lastSi = tr.si; const last = tr.d.stops[tr.d.stops.length - 1].si === tr.si; out.toast = last ? `叮咚！${stations[tr.si].nm}　到了（終點站，請下車）` : `叮咚！${stations[tr.si].nm}　到了`; out.chime = true; }
            if (tr.si >= 0 && tr.open > 0.5) out.action = 'off';
            if (tr.si >= 0 && tr.open === 0 && tr.tau > tr.seg.t0 + 2 && tr.d.stops[tr.d.stops.length - 1].si === tr.si) { // 終點站車門關了還在車上：請他下車（搬到月台上）
              const sd = tr.dir, S = stations[tr.si], [su] = S.loc(px, pz), du = DOOR_U.reduce((a, b) => (Math.abs(b - su) < Math.abs(a - su) ? b : a)), [ex, ez] = S.toW(du, sd * (PV0 + 1.0));
              P.ride = null; out.eject = { x: ex, z: ez, heading: Math.atan2(-(ez - pz), ex - px) }; out.toast = '終點站，請下車'; }
            if (tr.si < 0 && R.lastSi >= 0 && !R.saidNext) { R.saidNext = true; const i = tr.d.stops.findIndex((s) => s.si === R.lastSi), nx2 = tr.d.stops[i + 1]; out.toast = nx2 ? `下一站　${stations[nx2.si].nm}` : `開往 ${BEYOND[tr.dir]}（出了內湖就看不到了）`; }
            if (tr.si >= 0) R.saidNext = false;
          }
        }
        out.lvl = P.ride ? 3 : 2; out.ride = !!P.ride; out.si = tr ? tr.si : P.si; P.lvl = out.lvl; P.si = out.si; out.cap = P.ride ? YP + 2.0 : CEIL2 - 0.15; return out;
      }
      const si = P.at(px, pz), y = P.heightAt(px, pz), gang = si>=0 && stations[si].nm==='港墘';
      const av = gang ? Math.abs(stations[si].loc(px,pz)[1]) : 0;
      const lvl = si < 0 ? 0 : gang && y>3 ? (av>PV1 || y>YP+3 ? 1 : 2) : P.levelOf(y);
      out.lvl = lvl; out.si = si; P.si = si;
      if (si >= 0 && lvl > 0) { const S = stations[si], [u, v] = S.loc(px, pz); // 鏡頭最高：月台的天花板、大廳的天花板、出入口的罩子（樓梯上照腳下的高度）
        let inC = false; if (lvl === 2) for (const tr of active) if (tr.si === si) for (const c of tr.cars) if (inCar(c, px, pz, 0.35)) inC = true;
        out.cap = lvl === 2 ? (inC ? YP + 2.0 : py >= YP - 0.3 ? CEIL2 - 0.15 : null) : Math.abs(u) <= CU + 0.3 && Math.abs(v) <= CV + 0.3 ? CEIL1 - 0.1 : exitCap(S, u, v);
        if(gang && !inC) out.cap = av>PV1 ? Math.min(YP+3.24,exitCap(S,u,v)) : Math.max(CEIL2-0.2,py+2.2);
      } // 車廂裡 2.2 高、出入口的盒子 3.4 高
      if (si >= 0) for (const e of ESCS) if (e.S === stations[si]) { const [u, v] = e.S.loc(px, pz), lo = Math.min(e.ua, e.ub), hi = Math.max(e.ua, e.ub); // 第 80 批：站在電扶梯上＝跟著往上走
        if (u >= lo - 0.1 && u <= hi + 0.1 && Math.abs(v - e.vc) < e.w / 2) { const f = clamp((u - e.ua) / (e.ub - e.ua), 0, 1), y = e.ya + (e.yb - e.ya) * f; if (Math.abs(py - y) < 0.7 && f < 1) { const d = ESC_V * Math.min(0.2, dt) * Math.sign(e.ub - e.ua); out.shift = [e.S.ux * d, e.S.uz * d, 0]; out.esc = true; } } }
      if (si >= 0 && lvl === 2) {
        const S = stations[si], [u, v] = S.loc(px, pz);
        for (const tr of active) if (tr.si === si) for (let i = 0; i < tr.cars.length; i++) carWalls(tr.cars[i], tr.open, mv, i);
        for (const d of S.psd) { const tr = active.find((t) => t.si === si && t.dir === d.sd), open = tr ? tr.open : 0; if (open < 0.95) { const w = PSD_W / 2 - open * 0.95; if (w > 0.02) for (const q of [-1, 1]) { const [x, z] = S.toW(d.u + q * (PSD_W / 2 - w / 2), d.v); mv.push({ t: 'box', x, z, hx: w / 2, hz: 0.06, rot: S.rot, h: YP + 3.3, y0: YP - 0.3 }); } } }
        for (const tr of active) if (Math.abs(tr.s - S.s) < 80 && tr.open === 0 && (tr.si < 0 || tr.tau > tr.seg.t0 + 2)) for (let i = 0; i < 4; i++) { const c = tr.cars[i], [lu, lv] = carLoc(c, px, pz); // 車門關了（或剛開走）人還在車裡＝上車了
          if ((Math.abs(lu) <= 6.9 && Math.abs(lv) <= CAR_W) || (Math.abs(lu) <= 7.25 && Math.abs(lv) <= GW_W + 0.05)) { P.ride = { key: tr.key, tr, car: i, pose: { x: c.x, z: c.z, th: c.th, ux: c.ux, uz: c.uz }, lastSi: si, saidNext: false }; out.ride = true; out.lvl = 3; out.toast = `上車了！${dirLabel(si, tr.dir)}`; P.lvl = 3; return out; }
          if (Math.abs(lu) <= 6.9 && Math.abs(lv) > CAR_W && Math.abs(lv) < PV0 + 0.2) { const sd = Math.sign(lv) || 1, [ex, ez] = S.toW(u, Math.sign(v || sd) * (PV0 + 0.8)); out.eject = { x: ex, z: ez }; } } // 夾在門口：推回月台
        for (const ev of evs) if (ev.k === 'arrive' && ev.si === si) { out.toast = `叮咚！${dirLabel(si, ev.tr.dir)}的列車進站了`; out.chime = true; }
        for (const tr of active) if (tr.si === si && tr.open > 0.9 && tr.tau > tr.seg.t1 - 4.6 && tr.d.stops[tr.d.stops.length - 1].si === si) for (let i = 0; i < 4; i++) { const c = tr.cars[i], [lu, lv] = carLoc(c, px, pz); // 第 94 批：站在開出內湖的車裡、車門要關了：自己走出來（以前車門關了一下子搬到月台上）
          if (Math.abs(lu) <= 7.25 && Math.abs(lv) <= CAR_W) { P.ride = { key: tr.key, tr, car: i, pose: { x: c.x, z: c.z, th: c.th, ux: c.ux, uz: c.uz }, lastSi: si, saidNext: true, walkOut: { ci: i, dx: Math.abs(lu - DOOR_X) < Math.abs(lu + DOOR_X) ? DOOR_X : -DOOR_X } }; out.ride = true; out.lvl = 3; P.lvl = 3; out.toast = `這班車開往${BEYOND[tr.dir]}，出了內湖就看不到了，請下車`; return out; } }
      }
      if (gang && lvl===1) {
        const [u,v]=stations[si].loc(px,pz);
        if(Math.abs(u)<3.6 && P.lastV!=null && (P.lastV-GQ_GATE)*(av-GQ_GATE)<=0 && P.lastV!==av && P.lastV!==GQ_GATE) {
          out.toast='嗶！（免費）'; out.beep=true;
        }
        P.lastV=av;
      } else P.lastV=null;
      if (!gang && si >= 0 && lvl === 1) { const S = stations[si], [u] = S.loc(px, pz); if (P.lastU != null) for (const GU of S.gates) if ((P.lastU - GU) * (u - GU) < 0) { out.toast = '嗶！（免費）'; out.beep = true; } P.lastU = u; } else P.lastU = null; // 走過閘門
      if (si >= 0 && (lvl === 1 || lvl === 2)) zMovers(mv, si, gang ? py : lvl === 2 ? YP : YC); // 第 87 批：小動物擋人
      P.lvl = lvl; return out;
    },
    dispose() { group.removeFromParent(); group.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); for (const m of Object.values(mats)) m.dispose(); },
  };
  function exitCap(S, u, v) { // 第 80 批：出入口斜的屋頂、翼的天花板：鏡頭最高
    for (const e of S.ent) { const vlo = Math.min(e.v0, e.v1) - 0.3, vhi = Math.max(e.v0, e.v1) + 0.3; if (v >= vlo && v <= vhi && u >= Math.min(e.u0, e.u1) - 0.3 && u <= Math.max(e.u0, e.u1) + 0.3) return e.roofAt(u) - 0.35; }
    return (S.nm==='港墘'?YP:YC) + 3.05;
  }
  function carWalls(c, open, mv, ci = -1) { // 一節車廂的牆（走路擋人）：兩邊（車門開著就留口）、兩頭、椅子；第 94 批：中間的兩頭有通道（ci＝第幾節）
    const push = (lu0, lu1, lv, hz) => { const [x, z] = carW(c, (lu0 + lu1) / 2, lv); mv.push({ t: 'box', x, z, hx: (lu1 - lu0) / 2, hz, rot: c.th, h: YP + 2.4, y0: YP - 0.3 }); };
    for (const q of [-1, 1]) { const lv = q * CAR_W, op = q > 0 ? open : 0; // 門只開月台那一邊（行進方向的右手邊）
      push(-6.9, -DOOR_X - DOOR_W / 2, lv, 0.06); push(-DOOR_X + DOOR_W / 2, DOOR_X - DOOR_W / 2, lv, 0.06); push(DOOR_X + DOOR_W / 2, 6.9, lv, 0.06);
      if (op < 0.95) for (const dx of [-DOOR_X, DOOR_X]) { const w = (DOOR_W / 2) * (1 - op); for (const lf of [-1, 1]) push(dx + lf * (DOOR_W / 2) - (lf > 0 ? w : 0), dx + lf * (DOOR_W / 2) + (lf < 0 ? w : 0), lv, 0.05); }
      for (const [x0, x1] of [[-6.6, -4.45], [-2.75, 2.75], [4.45, 6.6]]) push(x0, x1, q * 1.0, 0.2);
    }
    for (const q of [-1, 1]) { const gw = ci >= 0 && (q > 0 ? ci < 3 : ci > 0);
      if (!gw) { const [x, z] = carW(c, q * 6.9, 0); mv.push({ t: 'box', x, z, hx: 0.06, hz: CAR_W, rot: c.th, h: YP + 2.4, y0: YP - 0.3 }); continue; }
      for (const s2 of [-1, 1]) { push(q * 6.9 - 0.06, q * 6.9 + 0.06, s2 * (GW_W + CAR_W) / 2, (CAR_W - GW_W) / 2); push(Math.min(q * 6.8, q * 7.3), Math.max(q * 6.8, q * 7.3), s2 * (GW_W + 0.06), 0.05); } } // 通道（寬 2×GW_W）兩邊的牆
  }
  trainsNow(); drawTrains(); drawPsd(); drawSteps(); drawBoards();
  V.group.add(group);
  P.info.ms = Math.round((typeof performance !== 'undefined' ? performance.now() : Date.now()) - T0);
  P.info.colliders = colliders0.length; P.street = colliders0; // 街上的碰撞（柱子、樓梯的牆；測試看有沒有放到車道上）
  if (V.info) V.info.mrt = P.info;
  V.mrt = P;
  const d0 = V.dispose; V.dispose = function () { P.dispose(); return d0 ? d0.apply(this, arguments) : undefined; };
  return P;
}

return { buildMrt, MRT_TEXT, mrtKeepOut, mrtHits, GQ_SPAN, gqMedianHeight };
})();
