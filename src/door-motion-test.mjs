// node src/door-motion-test.mjs [docs/try]  不需建站、瀏覽器或網路。
// 傳入現有的模型目錄會再跑一般、高、超高三檔 GLB。
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { buildCabin } from './cabin.js';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { doorRig, doorProbe, DOOR_FIT } from './doors.js';

const kinds = {
  scissor: ['aventador'], gull: ['huayra'], dihedral: ['jesko'],
  butterfly: ['sp3', 'laferrari', 'senna'],
  conv: ['legacy','supra','gtr','rx7','gc8','yaris','ae86','p918','chiron','civic','altis','evo','p8','k2','jp4']
};
const four = ['legacy','altis','civic','evo','p8'];
function shell() {
  const car = new T.Group(), body = new T.Group();
  car.add(body);
  car.position.set(13, 1, -14);
  car.rotation.y = 1.4;
  body.position.y = -.04;
  body.rotation.z = -.03;
  return { car, body };
}
function worldPoint(D, t, x, y, z) {
  const g = new T.Group();
  g.position.set(...D.pivot);
  D.at(t, g);
  g.updateMatrix();
  return new T.Vector3(x, y, z * D.side).sub(new T.Vector3(...D.pivot)).applyMatrix4(g.matrix);
}
function motion(key, kind) {
  const P = doorProbe({}, key);
  assert.equal(P.kind, kind, key);
  assert.equal(P.doors.length, four.includes(key) ? 4 : 2, key);
  for (const D of P.doors.filter(d => d.side === 1)) {
    const other = P.doors.find(d => d.row === D.row && d.side === -1);
    const { xr, yw, yb } = D.m;
    const latch = [xr, yw, D.zOut], bottom = [xr, yb, D.zOut];
    let last = new T.Vector3(...latch);
    for (let i = 0; i <= 60; i++) {
      const t = i / 60, a = worldPoint(D, t, ...latch);
      const b = worldPoint(other, t, ...latch); b.z *= -1;
      assert.ok(a.distanceTo(b) < 1e-8, key + ' 左右鏡射');
      assert.ok(a.distanceTo(last) < .08, key + ' 動作連續');
      if (!i) assert.ok(a.distanceTo(last) < 1e-8, key + ' 關門歸位');
      assert.ok(Math.abs(a.distanceTo(worldPoint(D, t, ...bottom)) - (yw - yb)) < 1e-8, key + ' 剛性');
      if (kind === 'scissor' || kind === 'conv') assert.ok(a.z >= last.z - 1e-8, key + ' 門尾不能往內收');
      if (kind === 'scissor') assert.ok(a.y >= last.y - 1e-8, key + ' 持續向上');
      if (kind === 'gull') assert.ok(Math.abs(a.x - xr) < 1e-8, key + ' 鷗翼沿車長轉');
      last = a;
    }
    const dz = last.z - D.zOut, dy = last.y - yw;
    if (kind === 'conv') assert.ok(dz > .55 && Math.abs(dy) < .06, key + ' 側開');
    if (kind === 'scissor') assert.ok(dz > .1 && dz < .35 && dy > .9, '剪刀門');
    if (kind === 'butterfly') assert.ok(dz > .45 && dy > .25, key + ' 蝴蝶門');
    if (kind === 'gull') assert.ok(dy > .6 && worldPoint(D, .6, ...bottom).z > D.zOut + .25, '鷗翼');
    if (kind === 'dihedral') {
      const first = worldPoint(D, .14, ...latch);
      assert.ok(first.z > D.zOut + .03 && Math.abs(first.y - yw) < 1e-8, '先離開門檻');
      assert.ok(dz > .24 && dy > .85, '再前翻上升');
    }
  }
}
function controls(key) {
  const S = shell(), F = DOOR_FIT[key];
  const panel = new T.BoxGeometry(3, 1.55, 2 * F.zOut).translate(0, .93, 0);
  const skin = new T.Mesh(panel);
  S.body.add(skin);
  const r = doorRig(S, key);
  r.set(0, 1);
  for (let i = 0; i < 18; i++) r.step(1 / 60);
  const middle = r.doors[0].g.matrix.clone();
  r.set(0, 0); r.step(.12); r.set(0, 1); r.step(.15);
  assert.ok(r.doors[0].g.matrix.elements.every((a,i) => Math.abs(a - middle.elements[i]) < 1e-8), key + ' 中途反向');
  r.snap(0, 0);
  r.doors.forEach((_, i) => r.set(i, 1));
  for (let i = 0; i < 37; i++) r.step(1 / 60);
  assert.ok(r.doors.every(d => d.t === 1 && d.lids.length), key + ' 全開');
  r.reshape(() => assert.equal(skin.geometry, panel));
  assert.ok(r.doors.every(d => d.t === 1 && d.lids.length), key + ' 換畫質保留開度');
  r.doors.forEach((_, i) => r.slam(i));
  r.step(.19);
  assert.ok(!r.any && r.doors.every(d => !d.on && d.lids.length === 0), key + ' 甩門');
  assert.equal(skin.geometry, panel);
  r.nudge(0, .45); r.step(0);
  assert.equal(r.open(0), .45);
  r.dispose();
  assert.equal(skin.geometry, panel);
  assert.equal(S.body.getObjectByName('door-rig'), undefined);
}

for (const [kind, list] of Object.entries(kinds)) for (const key of list) {
  motion(key, kind);
  controls(key);
}
console.log('21 款、52 扇門動作與控制通過');

// 只看索引真正用到的頂點。車門和車身可能共用同一份頂點資料。
function extents(meshes, side, local = false) {
  const box = new T.Box3(), v = new T.Vector3();
  for (const mesh of meshes) {
    const g = mesh.geometry;
    for (const i of g.index.array) {
      v.fromBufferAttribute(g.attributes.position, i);
      if (!local) v.applyMatrix4(mesh.matrixWorld);
      v.z *= side;
      box.expandByPoint(v);
    }
  }
  return box;
}
const ref = { // 車門鈑金兩端、側窗後緣／前緣／上緣、鏡殼最外緣
  aventador: [-.556,.772, -.385,.578,1.062, 1.131],
  supra: [-.786,.562, -.727,.308,1.214, .979],
  gtr: [-.657,.702, -.546,.407,1.265, .970],
};
const edges = { supra:-.73, gtr:-.58, gc8:-.49, yaris:-.48, ae86:-.562, rx7:-.58, chiron:-.283,
  jesko:-.392, sp3:-.36, laferrari:-.52, p918:-.46, senna:-.55 };
function direction(d, before, label) {
  const after = extents(d.lids, d.D.side), up = after.max.y - before.max.y, out = after.max.z - before.max.z;
  // 既有 cardoor-test 的方向門檻。
  const ok = {
    conv: out > .5 && up < .1, scissor: up > .35 && out < .45, gull: up > .05 && out > .1,
    dihedral: up > .2 && out > .1, butterfly: up > .15 && out > .15
  };
  assert.ok(ok[d.D.kind], label + ' 開門位移 ' + [up, out].join(','));
}
function panelTest(d, key, label) {
  const [rear, front, wr, wf, wt, mirror] = ref[key];
  const mesh = name => d.lids.filter(o => o.name === 'door-' + name);
  for (const slot of ['trim','metal','face']) {
    assert.ok(mesh('cabin-' + slot).length, label + ' 內門板、把手、喇叭 ' + slot);
  }
  const speaker = mesh('cabin-face')[0].geometry;
  assert.equal(speaker.index.count, 6, label + ' 完整喇叭，不切出風口');
  const glass = extents(mesh('glass'), d.D.side, true);
  const paint = extents(mesh('paint'), d.D.side, true);
  function near(x, want, tolerance = .012) {
    assert.ok(Math.abs(x - want) < tolerance, label + ' ' + x + ' 應接近 ' + want);
  }
  near(glass.min.x, wr); near(glass.max.x, wf); near(glass.max.y, wt);
  assert.ok(glass.min.z > .52, label + ' 不帶走前擋');
  near(paint.min.x, rear); near(paint.max.x, front, key === 'gtr' ? .035 : .012); near(paint.max.z, mirror);
  if (key !== 'gtr') {
    assert.equal(mesh(d.D.side < 0 ? 'mirrorL' : 'mirrorR').length, 1, label + ' 後視鏡');
  }
}
// supra-trial.js 由遊戲直接拼接，載入原本的內裝縮窄函式。
const { trialDoorTrim } = runInNewContext(readFileSync(new URL('./supra-trial.js', import.meta.url), 'utf8')
  + '\n({trialDoorTrim})');
const cabinScale = { aventador:[.975,.97,.99], supra:[.971,.968,.956], gtr:[.97,.963,.954] };
async function modelTest(dir, key, suffix) {
  const file = ({ aventador:'av12', supra:'supra-a80' }[key] || key) + suffix + '.glb';
  const buf = readFileSync(join(dir, file));
  const { scene } = await new GLTFLoader().parseAsync(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '');
  const car = new T.Group(), body = new T.Group(), S = { car, body };
  car.add(body);
  // 在開門途中由原車換成另一車身，包含樞紐和門縫的切換。
  const r = doorRig(S, key), base = new Map();
  scene.traverse(o => { if (o.isMesh) base.set(o, o.geometry); });
  r.nudge(0, .4); r.step(0);
  r.reshape(() => {
    S.trialRoot = scene;
    body.add(scene);
    if (cabinScale[key]) {
      S.cabin = buildCabin(key);
      S.cabin.scale.set(...cabinScale[key]);
      if (key === 'aventador') trialDoorTrim(S, .184);
      if (key === 'supra') S.cabin.getObjectByName('cabin-gloss').geometry.setDrawRange(0, S.cabin.userData.beforeCage);
      body.add(S.cabin);
    }
    if (key === 'aventador') body.userData.doorSection = [[-.55,.257],[.765,.257],[.765,.743],[.62,.918],[.265,1.054],[-.347,1.054]];
    else body.userData.doorEdge = edges[key];
  });
  assert.ok(r.open(0) === .4 && r.doors[0].lids.length, file + ' 換車身');
  r.snap(0, 0);
  r.doors.forEach((_, i) => r.set(i, 1));
  car.updateMatrixWorld(true);
  const split = key==='aventador' && scene.getObjectByName('paintL');
  const closed = r.doors.map(d => extents(d.lids, d.D.side));
  r.step(.6); car.updateMatrixWorld(true);
  for (const [i,d] of r.doors.entries()) {
    const label = file + ' #' + i;
    assert.ok(d.lids.length > 0, label);
    direction(d, closed[i], label);
    if (ref[key] && !split) panelTest(d, key, label);
    const side = split ? (d.D.side < 0 ? 'L' : 'R') : '';
    if (split) for(const part of ['paint','mirror','glass','carbon','leather','chrome']) {
      const ob=scene.getObjectByName(part+side), lid=d.lids.find(o=>o.name==='door-'+part+side);
      assert.equal(lid.geometry.index.count,base.get(ob).index.count,label+' 完整門組 '+part);
      assert.equal(ob.geometry.index.count,0,label+' 門組沒有重複 '+part);
    }
    const glass = extents(d.lids.filter(o => o.name === 'door-glass'+side), d.D.side, true);
    assert.ok(glass.min.z > .46 && glass.max.y - glass.min.y > .18, label + ' 側窗高度及內緣');
    assert.ok(glass.max.x - glass.min.x > .58, label + ' 側窗寬度');
    if (key === 'senna') assert.ok(glass.min.y < .35, label + ' 透明下門板');
    if (four.includes(key)) {
      const limit = { legacy:-.227, civic:-.38, evo:-.293, altis:-.20 }[key];
      if (d.D.row) assert.ok(glass.max.x < limit, label + ' 後座車窗');
      else assert.ok(glass.min.x > limit - (key === 'altis' ? .05 : 0), label + ' 前座車窗');
    }
  }
  if (!split) for (const name of ref[key] ? ['glass', 'paint'] : ['glass']) {
    const ob = scene.getObjectByName(name);
    const groups = r.doors.map(d => d.lids.find(o => o.name === 'door-' + name).geometry);
    // 所有門和車身的索引總數不變，共用原始頂點，不切破玻璃。
    const count = groups.reduce((sum, g) => sum + g.index.count, ob.geometry.index.count);
    assert.equal(count, base.get(ob).index.count, file + ' ' + name);
    for (const g of groups) assert.ok(g.attributes.position === base.get(ob).attributes.position, file + ' 頂點共用');
  }
  if (four.includes(key)) {
    // 單獨留右後門打開，其他三扇的玻璃要回到車上。
    const ob = scene.getObjectByName('glass'), d = r.doors[3];
    const pane = () => d.lids.find(o => o.name === 'door-glass').geometry.index.count;
    const count = pane();
    for (const i of [0,1,2]) r.snap(i, 0);
    assert.equal(pane(), count);
    assert.equal(ob.geometry.index.count + count, base.get(ob).index.count);
  }
  if (ref[key] && !split) {
    r.snap(0, 0);
    panelTest(r.doors[1], key, file + ' 單獨開右門');
  }
  r.doors.forEach((_,i) => r.set(i, 0));
  r.step(.5);
  for (const [ob, geo] of base) assert.equal(ob.geometry, geo, file + ' 關門復原 ' + ob.name);
  r.dispose();
}
// src 內的原車也要能動。這裡只讀取幾何，不解碼貼圖。
async function originalTest(key) {
  const file = 'body-' + (key === 'supra' ? '' : key + '-') + 'q.glb';
  const buf = readFileSync(new URL(file, import.meta.url));
  const loader = new GLTFLoader();
  loader.register(parser => ({
    name: 'geometryOnly',
    beforeRoot() { if (parser.json.materials) parser.json.materials = parser.json.materials.map(() => ({})); }
  }));
  const { scene } = await loader.parseAsync(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '');
  const car = new T.Group(), body = new T.Group();
  car.add(body); body.add(scene);
  const meshes = new Map();
  scene.traverse(o => { if (o.isMesh) meshes.set(o, o.geometry); });
  const r = doorRig({ car, body }, key);
  // 每一排都先單獨試開，避免前門連帶後門的問題被全開狀態掩蓋。
  for (const [i,d] of r.doors.entries()) {
    if (d.D.side !== 1) continue;
    r.set(i, 1);
    car.updateMatrixWorld(true);
    const before = extents(d.lids, d.D.side);
    assert.ok(!before.isEmpty(), file);
    if (key === 'gtr') assert.ok(before.min.x < -.6 && before.max.x < .78, 'R34 含門把、排除葉子板側燈');
    if (key === 'supra') assert.ok(before.min.x < -.50 && before.max.x < .80, 'Supra 原車門縫');
    r.step(.6);
    car.updateMatrixWorld(true);
    direction(d, before, file);
    r.snap(i, 0);
    for (const [o,g] of meshes) assert.equal(o.geometry, g, file + ' 關門復原');
  }
  r.dispose();
}
for (const key of Object.values(kinds).flat()) await originalTest(key);
console.log('21 款原車 GLB 通過');
if (process.argv[2]) {
  for (const key of Object.keys(edges).concat(['legacy','aventador','civic','evo','altis'])) {
    for (const suffix of ['-normal','-high','']) await modelTest(process.argv[2], key, suffix);
    console.log(key, '三檔 GLB 通過');
  }
}
