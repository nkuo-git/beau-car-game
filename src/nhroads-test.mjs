// node src/nhroads-test.mjs — 直接比對本機 OSM 和遊戲資料，不執行轉換程式。
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { NEIHU_DATA as D } from './neihu-data.js';

const read = file => readFileSync(join(import.meta.dirname, file));
const xml = gunzipSync(read('data/neihu3.osm.gz')).toString();
const attrs = s => Object.fromEntries([...s.matchAll(/([\w:]+)="([^"]*)"/g)].map(m => [m[1], m[2]]));
const { minlat, minlon, maxlat, maxlon } = attrs(xml.match(/<bounds\b[^>]*>/)[0]);
const project = (lat, lon) => [
  (lon - D.center.lon) * (Math.cos(D.center.lat * Math.PI / 180) * 111320),
  (D.center.lat - lat) * 110540,
];
const box = [...project(maxlat, minlon), ...project(minlat, maxlon)];
assert.deepEqual(D.box, box.map(v => Math.round(v * 10)), '遊戲邊界與 OSM bounds 不符');
const nodes = new Map();
for (const [, tag] of xml.matchAll(/<node\b([^>]*)>/g)) {
  const { id, lat, lon } = attrs(tag);
  nodes.set(id, project(lat, lon));
}

// 逐軸求線段落在原始 bounds 的區間，包含兩端都在外面、但中間穿過的路。
// 不算遊戲為了畫面多留的 8 公尺，也不因邊界有欄杆就少算。
function clip(a, b) {
  let lo = 0, hi = 1;
  for (let k = 0; k < 2; k++) {
    const d = b[k] - a[k];
    if (!d) {
      if (a[k] < box[k] || a[k] > box[k + 2]) return;
      continue;
    }
    const t = (box[k] - a[k]) / d, u = (box[k + 2] - a[k]) / d;
    lo = Math.max(lo, Math.min(t, u));
    hi = Math.min(hi, Math.max(t, u));
  }
  if (lo >= hi) return;
  const at = t => a.map((v, k) => v + t * (b[k] - v));
  return [at(lo), at(hi)];
}

// 只用真正有路段的路名。編號、點數、寬度若壞掉，先指出是哪一條。
const streets = new Map();
assert.ok(D.nodes.length % 2 === 0 && D.nodes.every(Number.isFinite));
for (const [i, [ni, width, , , , , ids]] of D.roads.entries()) {
  const name = D.names[ni]?.[0];
  assert.ok(ni === -1 || (Number.isInteger(ni) && name), `roads[${i}] 路名編號 ${ni}`);
  assert.ok(Number.isFinite(width) && width > 0 && ids.length >= 2, `roads[${i}] 路寬或點數`);
  const pts = ids.map(j => {
    assert.ok(Number.isInteger(j) && j >= 0 && j < D.nodes.length / 2, `roads[${i}] 點編號 ${j}`);
    return [D.nodes[2 * j] / 10, D.nodes[2 * j + 1] / 10];
  });
  if (!streets.has(name)) streets.set(name, []);
  for (let j = 1; j < pts.length; j++) {
    const [x, z] = pts[j - 1], dx = pts[j][0] - x, dz = pts[j][1] - z;
    const len2 = dx * dx + dz * dz;
    assert.ok(len2 > 0, `roads[${i}] 第 ${j} 段長度為零`);
    streets.get(name).push({ x, z, dx, dz, len2 });
  }
}

// NH_BIG 是遊戲中的區域變數。從實際宣告取編號，容許重新排序。
// 同名路可能有很多段，還得真的共用交流道下來的兩個路口。
const literal = read('neihu.js').toString().match(/\bNH_BIG\s*=\s*(\[\s*\[[\s\S]*?\]\s*,?\s*\])/);
assert.ok(literal, '讀不到 neihu.js 的 NH_BIG');
const big = JSON.parse(literal[1].replaceAll("'", '"').replace(/,\s*\]/g, ']'));
const junctions = new Map();
for (const [i, name] of big) {
  assert.ok(Number.isInteger(i) && D.roads[i], `NH_BIG 的 ${name} 編號 ${i} 越界`);
  assert.equal(D.names[D.roads[i][0]]?.[0], name, `NH_BIG 的 roads[${i}] 路名變了`);
  junctions.set(name, D.roads[i][6]);
}
for (const name of ['成功路二段456巷', '文德路208巷']) {
  assert.ok(junctions.get(name)?.some(j => junctions.get('陽光街')?.includes(j)), `NH_BIG 的 ${name} 沒接到陽光街`);
}
console.log('ok NH_BIG', big.map(([i, name]) => `${i}=${name}`).join('、'));

// 路線簡化最多偏 0.6 m，每軸四捨五入到公寸再偏 0.05 m。
// 每段含兩端，最多隔一公寸比一次同名中心線，容許拆段、合段和反向。
const tolerance = 0.6 + Math.hypot(0.05, 0.05);
function covered(lines, [x, z], [u, v], length) {
  if (!lines) return false;
  const n = Math.ceil(length * 10);
  for (let i = 0; i <= n; i++) {
    const px = x + (u - x) * i / n, pz = z + (v - z) * i / n;
    const hit = lines.some(({ x, z, dx, dz, len2 }) => {
      const t = Math.max(0, Math.min(1, ((px - x) * dx + (pz - z) * dz) / len2));
      return (px - x - t * dx) ** 2 + (pz - z - t * dz) ** 2 <= tolerance ** 2;
    });
    if (!hit) return false;
  }
  return true;
}

// 用 OSM 的洗車場和加油站輪廓辨認設施內的服務車道，避免靠路名或編號排除。
function inside([x, z], polygon) {
  let result = false;
  for (let i = 1; i < polygon.length; i++) {
    const [ax, az] = polygon[i - 1], [bx, bz] = polygon[i];
    if ((az > z) !== (bz > z) && x < ax + (z - az) * (bx - ax) / (bz - az)) result = !result;
  }
  return result;
}
const facilities = [], highways = [];
// layer 只是相對高低，不能因此漏掉文德路。隧道、國道匝道另列實測。
// 巷、弄也可能是 service，不能用長度或道路等級把它們濾掉。
function category(t, segments) {
  if (t.area === 'yes' || !/^(?:(?:motorway|trunk|primary|secondary|tertiary)(?:_link)?|residential|unclassified|living_street|service|road)$/.test(t.highway)) return '非汽車街道';
  const access = t.motorcar ?? t.motor_vehicle ?? t.vehicle ?? t.access;
  if (['private', 'no', 'customers', 'delivery'].includes(access)) return '限行或私人';
  if (t.highway === 'service') {
    if (['parking_aisle', 'drive-through'].includes(t.service)) return '設施內車道';
    if (segments.some(([[x, z], [u, v]]) =>
      facilities.some(p => inside([(x + u) / 2, (z + v) / 2], p)))) return '設施內車道';
  }
  if (t.highway.startsWith('motorway')) return '國道及匝道';
  if (t.tunnel && t.tunnel !== 'no') return '隧道';
  return '公共街道';
}

for (const [, tag, body] of xml.matchAll(/<way\b([^>]*)>([\s\S]*?)<\/way>/g)) {
  const t = {};
  for (const [, s] of body.matchAll(/<tag\b([^>]*)>/g)) {
    const { k, v } = attrs(s);
    t[k] = v;
  }
  const facility=['car_wash','fuel'].includes(t.amenity);
  if (!t.highway && !facility) continue;
  const { id } = attrs(tag);
  const points = [...body.matchAll(/<nd\b[^>]*\bref="(\d+)"/g)].map(([, ref]) => {
    assert.ok(nodes.has(ref), `way ${id} 缺 OSM 點 ${ref}`);
    return nodes.get(ref);
  });
  if (facility && points[0] === points.at(-1)) facilities.push(points);
  if (t.highway) highways.push({ id, t, points });
}

const groups = new Map(), missing = [], lanes = new Set();
let outside = 0, unnamed = 0, unnamedPublic = 0, unnamedLength=0;
for (const { id, t, points } of highways) {
  const segments = [];
  for (let j = 1; j < points.length; j++) {
    const segment = clip(points[j - 1], points[j]);
    if (segment) segments.push(segment);
  }
  if (!segments.length) { outside++; continue; }
  const kind = category(t, segments);
  if (!t.name) {
    unnamed++;
    // 不把住戶車道和設施內車道算成公共巷道。
    if (kind === '公共街道' && t.service!=='driveway') {
      unnamedPublic++;
      for (const [a,b] of segments) {
        const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
        unnamedLength+=length;
        if (!covered(streets.get(undefined),a,b,length)) missing.push('無名巷道 way '+id+' 缺少路段 '+a+' → '+b);
      }
    }
    continue;
  }
  if (!groups.has(kind)) groups.set(kind, { names: new Set(), gaps: new Set(), ways: 0, full: 0, total: 0, hit: 0, metres: 0 });
  const g = groups.get(kind);
  g.names.add(t.name);
  g.ways++;
  if (kind === '公共街道' && /[巷弄]/.test(t.name)) lanes.add(t.name);
  let gaps = 0, gapLength = 0;
  for (const [a, b] of segments) {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    g.total++;
    g.metres += length;
    if (covered(streets.get(t.name), a, b, length)) g.hit++;
    else { gaps++; gapLength += length; }
  }
  if (!gaps) g.full++;
  else {
    g.gaps.add(t.name);
    if (kind === '公共街道') missing.push(`${t.name} way ${id} 未完整覆蓋 ${gaps}/${segments.length} 段（這些段共 ${gapLength.toFixed(1)} m）`);
  }
}

console.log(`OSM bounds ${minlat}–${maxlat}, ${minlon}–${maxlon}。範圍外 highway ${outside} 筆，範圍內未命名 ${unnamed} 筆（核對公共巷道 ${unnamedPublic} 筆）。`);
for (const [kind, g] of groups) {
  const extra = kind === '公共街道' ? `完整巷弄 ${[...lanes].filter(n => !g.gaps.has(n)).length}/${lanes.size}` : `另列，${[...g.names].join('、')}`;
  console.log(`${kind}（${extra}）完整路名 ${g.names.size - g.gaps.size}/${g.names.size}，way ${g.full}/${g.ways}，路段 ${g.hit}/${g.total}，來源 ${(g.metres / 1000).toFixed(3)} km`);
}
assert.ok(unnamedPublic>0 && unnamedLength>0, '未讀到無名巷道');
assert.ok(lanes.size > 0, '未讀到公共巷弄');
assert.equal(missing.length, 0, missing.join('\n'));
console.log('ok 無名公共巷道 '+unnamedPublic+' 筆，共 '+(unnamedLength/1000).toFixed(3)+' km');
console.log('ok 範圍內有名的公共地面街道與巷弄均有同名路段覆蓋');
