// 寬體套件的資料：從車身 SDF 或旅行車的精細 GLB 量輪拱附近的車身側面（z），寫成 wide.js（WIDE[key]），車庫頁用 parts.js 的 wideKit() 做成加寬的葉子板
// 用法：node make-wide.mjs [key ...]（沒給就全部；gc8、gtr 不在這裡量，是 gc8-bake.mjs <key> 量烘焙的車身）
import fs from 'node:fs';
const CARS = {
  supra: { mod: './body.mjs', opt: { kit: 'bomex' }, xf: 1.2125, xr: -1.3375, RF: 0.325, RR: 0.325, trackF: 0.76, trackR: 0.765, wF: 0.235, wR: 0.265 },
  sp3: { mod: './sp3-body.mjs', xf: 1.21, xr: -1.441, RF: 0.3335, RR: 0.370, trackF: 0.8455, trackR: 0.8155, wF: 0.265, wR: 0.345 },
  jesko: { mod: './jesko-body.mjs', xf: 1.35, xr: -1.35, RF: 0.347, RR: 0.364, trackF: 0.85, trackR: 0.825, wF: 0.265, wR: 0.325 },
  yaris: { mod: './yaris-body.mjs', xf: 1.17, xr: -1.39, RF: 0.319, RR: 0.319, trackF: 0.7675, trackR: 0.7825, wF: 0.225, wR: 0.225 },
  p918: { mod: './p918-body.mjs', xf: 1.3135, xr: -1.4165, RF: 0.347, RR: 0.364, trackF: 0.832, trackR: 0.806, wF: 0.265, wR: 0.325 },
  chiron: { mod: './chiron-body.mjs', xf: 1.37, xr: -1.341, RF: 0.3395, RR: 0.3555, trackF: 0.85, trackR: 0.83, wF: 0.285, wR: 0.355 },
  ae86: { mod: './ae86-body.mjs', xf: 1.3025, xr: -1.0975, RF: 0.289, RR: 0.289, trackF: 0.6775, trackR: 0.6725, wF: 0.185, wR: 0.185 },
  aventador: { mod: './aventador-body.mjs', xf: 1.15, xr: -1.55, RF: 0.3305, RR: 0.3555, trackF: 0.86, trackR: 0.84, wF: 0.255, wR: 0.355 },
  legacy: { wheels: async () => (await import('./legacy-spec.js')).LEGACY_SPEC.wheels, glb: '../docs/try/legacy.glb' },
  altis: { mod: './altis-body.mjs', xf: 1.385, xr: -1.315, RF: 0.316, RR: 0.316, trackF: 0.7655, trackR: 0.772, wF: 0.205, wR: 0.205 },
  senna: { mod: './senna-body.mjs', xf: 1.092, xr: -1.578, RF: 0.327, RR: 0.3485, trackF: 0.84, trackR: 0.815, wF: 0.245, wR: 0.315 },
  huayra: { mod: './huayra-body.mjs', xf: 1.27, xr: -1.525, RF: 0.3305, RR: 0.3545, trackF: 0.84, trackR: 0.82, wF: 0.255, wR: 0.335 },
  laferrari: { mod: './laferrari-body.mjs', xf: 1.265, xr: -1.385, RF: 0.3208, RR: 0.3575, trackF: 0.83, trackR: 0.8, wF: 0.265, wR: 0.345 },
  civic: { mod: './civic-body.mjs', xf: 1.29, xr: -1.41, RF: 0.3275, RR: 0.3275, trackF: 0.8, trackR: 0.7975, wF: 0.245, wR: 0.245 },
  evo: { mod: './evo-body.mjs', xf: 1.3, xr: -1.325, RF: 0.3217, RR: 0.3217, trackF: 0.7575, trackR: 0.7575, wF: 0.235, wR: 0.235 },
  rx7: { mod: './rx7-body.mjs', xf: 1.21, xr: -1.215, RF: 0.316, RR: 0.316, trackF: 0.73, trackR: 0.73, wF: 0.225, wR: 0.225 },
};
function sdfSide(f) {
  // (x, y) 這一點車身最外面的 z（從外面往裡找），找不到回 null
  return (x, y) => {
    let z = 1.2;
    while (z > 0.2 && f(x, y, z) > 0) z -= 0.004;
    if (z <= 0.2) return null;
    let a = z, b = z + 0.004;
    for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (f(x, y, m) > 0) b = m; else a = m; }
    return (a + b) / 2;
  };
}

// 已烘焙的旅行車直接量精細版漆面。只取右側輪拱，略過內襯、底板和鏡殼。
async function bakedSide(file) {
  const THREE = await import('three');
  const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
  const bytes = fs.readFileSync(new URL(file, import.meta.url));
  const { scene } = await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length), '');
  const paint = scene.getObjectByName('paint');
  paint.updateWorldMatrix(true, false);
  // 依 x 分成 2 cm 一列，射線只要檢查該列的三角形。
  const { index, attributes: { position } } = paint.geometry;
  const cols = new Map(), col = x => Math.floor(x / .02);
  const points = Array.from({ length: position.count }, (_, i) =>
    new THREE.Vector3().fromBufferAttribute(position, i).applyMatrix4(paint.matrixWorld));
  for (let i = 0; i < index.count; i += 3) {
    const a = points[index.getX(i)], b = points[index.getX(i + 1)], c = points[index.getX(i + 2)];
    if (Math.max(a.z, b.z, c.z) < .76 || Math.min(a.y, b.y, c.y) > .94) continue;
    const tri = new THREE.Triangle(a, b, c);
    for (let j = col(Math.min(a.x, b.x, c.x)); j <= col(Math.max(a.x, b.x, c.x)); j++) {
      if (!cols.has(j)) cols.set(j, []);
      cols.get(j).push(tri);
    }
  }
  const ray = new THREE.Ray(), hit = new THREE.Vector3();
  const sample = (x, y) => {
    ray.origin.set(x, y, 1.2);
    let z = 0;
    for (const { a, b, c } of cols.get(col(x)) || []) {
      if (ray.intersectTriangle(a, b, c, false, hit)) z = Math.max(z, hit.z);
    }
    return z >= .76 ? z : null;
  };
  // 門縫和保桿接縫處，補量兩旁的鈑金。
  return (x, y) => sample(x, y) ?? sample(x + .004, y) ?? sample(x - .004, y)
    ?? sample(x, y + .004) ?? sample(x, y - .004) ?? null;
}

// 沒有 wide.json 就從現在的 wide.js 接著寫（只重算給的那幾台）
const out = fs.existsSync('wide.json') ? JSON.parse(fs.readFileSync('wide.json', 'utf8')) : fs.existsSync('wide.js') ? JSON.parse(fs.readFileSync('wide.js', 'utf8').match(/export const WIDE = (.*);\s*$/s)[1]) : {};
const keys = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(CARS);
const NK = 9, DR = 0.02; // 每個角度往外量 9 點、間隔 2 公分
for (const key of keys) {
  const C = CARS[key];
  if (!C) { console.log(key, '不在這裡量', key === 'gc8' || key === 'gtr' ? `（${key} 是烘焙的車身：node gc8-bake.mjs ${key} --write）` : ''); continue; }
  const zs = C.glb ? await bakedSide(C.glb) : sdfSide((await import(C.mod)).makeSDF(C.opt || {}));
  const W = C.wheels ? await C.wheels() : C;
  const med = (a) => [...a].sort((p, q) => p - q)[a.length >> 1];
  const mean = (a) => a.reduce((p, q) => p + q, 0) / a.length;
  const win = (v, fn, w) => v.map((_, i) => fn(v.slice(Math.max(0, i - w), i + w + 1)));
  const axle = (x, R, track, w) => {
    const zt = track + w / 2; // 輪胎外側
    const th = [], r0s = [];
    for (let deg = -30; deg <= 210; deg += 6) {
      const t = (deg * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t);
      let r0 = null;
      for (let r = R + 0.005; r < R + 0.3; r += 0.005) {
        const y = R + s * r; if (y < 0.1) break;
        const q = zs(x + c * r, y);
        if (q != null && q > zt - 0.1) { r0 = r; break; }
      }
      if (r0 == null) continue;
      th.push(deg); r0s.push(r0);
    }
    // 輪拱邊緣：先用中位數去掉跳動，再平滑
    const ra = win(win(r0s, med, 2), mean, 2).map((v) => +v.toFixed(4));
    // 葉子板最下面切平：輪拱兩端邊緣最低的高度
    // 避免平滑後量到輪拱內襯。寬體唇邊向內折 16 mm，最低車高再讓出 50 mm。
    if (C.glb) for (let i = 0; i < ra.length; i++) {
      const clearance = 0.05 * Math.max(0, Math.sin(th[i] * Math.PI / 180));
      ra[i] = +Math.max(ra[i], r0s[i], R + 0.022 + clearance).toFixed(4);
    }
    const yCut = +Math.max(0.1, Math.min(...th.map((d, i) => R + Math.sin((d * Math.PI) / 180) * ra[i]))).toFixed(4);
    let raw = th.map((d, i) => {
      const t = (d * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t), row = [];
      for (let k = 0; k < NK; k++) { const r = ra[i] + k * DR; row.push(zs(x + c * r, Math.max(yCut, R + s * r))); }
      return row;
    });
    for (let i = raw.length - 1; i >= 0; i--) if (raw[i][0] == null) { raw.splice(i, 1); th.splice(i, 1); ra.splice(i, 1); }
    // 每一列從輪拱往外量到第一個不在車身上的點為止（kn＝有幾點；超出車身輪廓的點葉子板就停在輪廓上）
    if (C.glb && th.length < 2) throw new Error(key + ' 的漆面沒有足夠的輪拱量測點');
    const kn = raw.map((r) => { const k = r.findIndex((v) => v == null); return k < 0 ? NK : k; });
    // 每一欄沿角度：取鄰近最大（葉子板一定在車身外面）再平均，只用有量到的點
    const z = raw.map((r) => [...r]);
    for (let k = 0; k < NK; k++) {
      const ok = (i) => i >= 0 && i < raw.length && k < kn[i];
      const pick = (i, fn) => { const a = []; for (let j = i - 1; j <= i + 1; j++) if (ok(j)) a.push(fn(j)); return a; };
      const mx = raw.map((r, i) => (ok(i) ? Math.max(...pick(i, (j) => raw[j][k])) : null));
      raw.forEach((r, i) => { if (ok(i)) z[i][k] = mean(pick(i, (j) => mx[j])); });
    }
    z.forEach((r, i) => { for (let k = 0; k < NK; k++) r[k] = k < kn[i] ? +r[k].toFixed(4) : r[kn[i] - 1]; });
    return { x, y: R, th, ra, z, kn, yCut, zt: +zt.toFixed(4) };
  };
  out[key] = { f: axle(W.xf, W.RF ?? W.R, W.trackF, W.wF), r: axle(W.xr, W.RR ?? W.R, W.trackR, W.wR), dr: DR };
  const s = out[key];
  console.log(key, 'front', s.f.th.length, 'angles', s.f.th[0], '..', s.f.th.at(-1), 'cut', s.f.yCut, 'tire', s.f.zt, '| rear', s.r.th.length, s.r.th[0], '..', s.r.th.at(-1), 'cut', s.r.yCut, 'tire', s.r.zt);
}
fs.writeFileSync('wide.json', JSON.stringify(out));
const js = '// 寬體套件的資料（node make-wide.mjs 從車身 SDF 量的；gc8、gtr 是 node gc8-bake.mjs <key> --write 從烘焙的車身量的；不要手改）：每台車前後輪拱，每個角度 th 從輪拱邊緣 ra 往外每 dr 公尺車身側面的 z（低於 yCut 的點切平在 yCut）\n'
  + 'export const WIDE = ' + JSON.stringify(out) + ';\n';
fs.writeFileSync('wide.js', js);
console.log('wide.js', js.length, 'bytes');
