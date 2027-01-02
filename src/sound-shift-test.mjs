// node src/sound-shift-test.mjs。直接跑遊戲的逐缸合成及傳動事件，全程只在記憶體取樣。
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createEngineAudio as synth } from './sound.js';
import './village-node-stub.mjs';
import * as THREE from 'three';
import { createDrive } from './drive.js';

let passed = 0;
function ok(test, name) { assert.ok(test, name); console.log('ok', ++passed, name); }
const keys = ['aventador', 'supra'], rate = 48000;
const voice = (key, parts = [], sr = rate) => synth.core(synth.profile(key, parts), sr, 71);
function run(v, sec, rpm, throttle, sr = rate) {
  const out = new Float32Array(Math.round(sec * sr));
  v.set(rpm, throttle, 31, 1, 1);
  v.render(out, out.length);
  assert.ok(out.every(Number.isFinite));
  return out;
}
const db = a => 10 * Math.log10(a.reduce((sum, x) => sum + x*x, 0) / a.length + 1e-15);
// 從合成結果量實際週期，避免只核對設定值。窗長 0.2 秒，解析度 5 Hz。
function line(a, hz) {
  let x = 0, y = 0;
  for (let i = 0; i < a.length; i++) {
    const w = 2 * Math.PI * hz * i / rate;
    x += a[i] * Math.cos(w); y += a[i] * Math.sin(w);
  }
  return 10 * Math.log10(2 * (x*x + y*y) / a.length ** 2 + 1e-15);
}
for (const [key, rpm, hz] of [['aventador', 8200, 820], ['supra', 3000, 150], ['supra', 6000, 300]]) {
  const v = voice(key), r = rpm / synth.cars[key].red;
  run(v, 0.8, r, 1);
  const a = run(v, 0.2, r, 1);
  const order = line(a, hz);
  ok(order > db(a) - 10 && order > Math.max(line(a, hz-25), line(a, hz+25)) + 10,
    key + ' ' + rpm + ' rpm 點火頻率 ' + hz + ' Hz，佔總能量 ' + (order-db(a)).toFixed(1) + ' dB');
}
const stock = voice('supra'), single = voice('supra', ['turbo']);
run(stock, 1.1, 0.45, 1); run(single, 1.1, 0.45, 1);
const low = stock.info();
ok(low.spool > 0.8 && low.spool2 > 0.12 && low.join < 0.02 && low.boost > single.info().boost + 0.38,
  '直六中低轉一號機已增壓，二號機預轉，改大單渦輪則較晚增壓');
run(stock, 0.9, 0.88, 1); run(single, 0.9, 0.88, 1);
ok(stock.info().join > 0.92 && stock.info().boost > 0.87 && single.info().spool2 === 0 &&
  single.info().join === 0 && single.info().boost > 0.6, '大腳高轉雙機接通，改裝單渦輪沒有第二顆的聲音');
const light = voice('supra');
run(light, 1, 0.92, 0.2);
ok(light.info().join === 0, '高轉輕油門不強制第二顆接通');
const mod = synth.profile('supra', ['turbo', 'filter']);
ok(mod.turbo.n === 1 && mod.turbo.whistle > synth.profile('supra', ['turbo']).turbo.whistle &&
  synth.profile('supra', []).turbo.n === 2 && !synth.profile('aventador', []).turbo &&
  synth.profile('aventador', ['turbo']).turbo.n === 2, '兩車引擎零件分離，未修改共用車種設定');
ok(['jp4','p8','gtr','gc8','sp3','unknown'].every(k => !synth.profile(k, []).gearSound), '其他車不套這兩台的換檔設定');

for (const key of keys) {
  const v = voice(key);
  const ref = db(run(v, 1.3, 0.94, 1).subarray(-9600));
  v.shift();
  const up = [];
  for (let ms=0; ms<300; ms+=5) {
    const a = run(v, 0.005, 0.68, ms < 180 ? 0 : 1);
    up.push({ ...v.info(), db: db(a) });
  }
  const cut = up.findIndex(o => !o.cut)*5 + 5;
  ok(key === 'aventador' ? cut >= 50 && cut <= 65 : cut >= 110 && cut <= 125,
    key + ' 高負載升檔斷油約 ' + cut + ' ms');
  const valley = Math.min(...up.slice(0, 10).map(s => s.db));
  ok(ref - valley > 7 && up.at(-1).db > valley + 5 && Math.abs(up.at(-1).rpm - 0.68) < 0.002,
    key + ' 升檔音量先降再回來，轉速落到新檔');
  ok(up.some(o => o.relief) === (key === 'supra'), key + ' 升檔洩壓符合原車增壓配置');
  const quiet = voice(key);
  run(quiet, 0.3, 0.18, 0.22); quiet.shift(); run(quiet, 0.03, 0.17, 0);
  ok(!quiet.info().relief && !quiet.info().pops, key + ' 低轉輕踩不平白洩壓或放炮');
  const coast = db(run(v, 1.4, 0.41, 0).subarray(-9600));
  v.blip();
  const down = [];
  for (let ms=0; ms<500; ms+=10) {
    const a = run(v, 0.01, 0.64, 0);
    down.push({ ...v.info(), db: db(a) });
  }
  ok(down.every(s => !s.cut && !s.relief) && down[0].rpm < 0.47 && down[24].rpm > 0.62 &&
    Math.abs(down.at(-1).rpm - 0.64) < 0.001, key + ' 降檔滑升不斷油，不重播升檔洩壓');
  const hot = Math.max(...down.slice(3,18).map(s => s.db));
  ok(hot > coast + 4 && down.at(-1).matched === 0 && down.at(-1).throttle < 0.01 &&
    down.at(-1).db < hot - 3, key + ' 煞車降檔有補油聲，比滑行高 ' + (hot-coast).toFixed(1) + ' dB，接著回落');
  v.shift(); run(v, 0.013, 0.53, 0); v.blip(); run(v, 0.025, 0.65, 0); v.blip();
  run(v, 0.08, 0.76, 0);
  ok(!v.info().cut && v.info().matched > 0.6 && !v.info().pops, key + ' 快速反向換檔和連降清除舊斷油及放炮佇列');
}

// 分離同轉速、同亂數下的傳動震動。關掉低頻震動後，波形差應集中在接合當下。
for (const key of keys) {
  const P = synth.profile(key, []), a = synth.core(P, rate, 19);
  P.gearSound = {...P.gearSound, thump:0};
  const b = synth.core(P, rate, 19);
  for (const v of [a,b]) { run(v, 0.48, 0.94, 1); v.shift(); }
  const x = run(a, 0.24, 0.62, 0), y = run(b, 0.24, 0.62, 0);
  const diff = x.map((t,i)=>t-y[i]);
  const start = diff.findIndex(z => Math.abs(z) > 1e-5) / rate;
  const ref = P.cut - P.gearSound.faster;
  ok(Math.abs(start-ref) < 0.002 && db(diff.subarray(0,rate*0.04)) < -90 &&
    db(diff.subarray(Math.round(start*rate), Math.round((start+0.025)*rate))) > -48,
    key+' 傳動低鳴在接合時出現，非全程混入');
}
// 保持相同亂數，只移除洩壓聲，檢查接合前的短促氣流確實有輸出。
function relief(parts) {
  const P = synth.profile('supra', parts);
  const a = synth.core(P, rate, 87), b = synth.core({...P,mix:{bov:0}}, rate, 87);
  for (const v of [a,b]) { run(v, 1.45, 0.9, 1); v.shift(); }
  const x = run(a, 0.34, 0.62, 0), y = run(b, 0.34, 0.62, 0);
  const delta = x.map((v,i)=>v-y[i]);
  return [db(delta.subarray(0,4800)), db(delta.subarray(-4800))];
}
const [stockHead,stockTail] = relief([]), [bigHead,bigTail] = relief(['turbo']);
ok(stockHead > -48 && stockTail < stockHead-12 && bigHead > stockHead+3 && bigTail > stockTail+6,
  '雙渦輪回流短，單顆大渦輪洩壓更強、更久');

// 讓 drive.js 真正跑自排及手排，對照只關閉音效事件時的速度、檔位、轉速。
function rig(key, enabled) {
  const scene = new THREE.Scene(), car = new THREE.Group(), body = new THREE.Group();
  const shell = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.2, 1.8));
  shell.position.y = 0.72; body.add(shell); car.add(body); scene.add(car);
  const wheels = [];
  for (const x of [1.25, -1.25]) for (const z of [-0.75, 0.75]) {
    const hub = new THREE.Group(), w = new THREE.Group();
    hub.position.set(x, 0.33, z); hub.add(w); car.add(hub); wheels.push(w);
  }
  const S = { car, body, wheels, spec: { wheels: { xf:1.25, xr:-1.25, R:0.33, trackF:0.75, trackR:0.75 } } };
  const perf = key === 'aventador' ? { hp:740, kg:1575, awd:1, red:8500, vmax:345, ng:7, cda:0.68 } :
    { hp:550, kg:1520, awd:0, drive:0.7, red:7200, vmax:300, ng:6, cda:0.62 };
  const up = [], down = [];
  const d = createDrive({ car:S, scene, perf, camera:null, keyboard:false, revMatchAudio:enabled,
    world:{surfaceAt:()=>0, colliders:[], places:{}}, onShift:g=>up.push(g), onBlip:g=>down.push(g) });
  d.teleport({x:0,z:0,heading:0});
  function frames(n, input) {
    for (let i=0; i<n; i++) { d.setInput(input); d.update(1/60); }
    const { v, gear, rpm } = d.telemetry();
    return [v, gear, rpm];
  }
  return {d, up, down, frames};
}
for (const key of keys) {
  const a = rig(key, true), b = rig(key, false);
  for (const [n, input] of [[540, {throttle:1}], [540, {brake:0.7}]]) {
    assert.deepEqual(a.frames(n, input), b.frames(n, input));
  }
  ok(a.up.length >= 2 && a.down.length > 0 && a.down.length === a.up.length && !b.down.length,
    key + ' 自排加速、煞停逐檔發事件，車速和轉速不變，升 ' + a.up + ' 降 ' + a.down);
  const { d, frames, up, down } = rig(key, true);
  d.setGearbox('mt', {noStall:true});
  const clutch = {clutch:1};
  frames(4, clutch); d.shift(1); frames(4, clutch); frames(160, { throttle:1 });
  frames(5, clutch); d.shift(1); frames(45, clutch); frames(70, { throttle:1 });
  ok(up.join() === '2' && !down.length, key + ' 手排慢升檔放開離合器不誤播降檔');
  frames(6, clutch); d.shift(-1); frames(8, clutch);
  assert.equal(down.length, 0);
  frames(40, {});
  ok(down.join() === '1', key + ' 手排降檔接合時只補一次油');
}

// 使用遊戲實際送進 AudioWorklet 的字串。缺少外層變數、參數順序錯或漏送事件都會失敗。
const source = readFileSync(new URL('./sound.js', import.meta.url), 'utf8');
const build = new Function(source.slice(source.indexOf('function SND_core'), source.indexOf('function SND_load(')) +
  '\nreturn SND_worklet();');
const code = build();
for (const sr of [44100, 48000]) {
  let Processor;
  new Function('AudioWorkletProcessor', 'sampleRate', 'registerProcessor', code)(class {}, sr, (_, proc) => { Processor = proc; });
  for (const key of keys) {
    const P = synth.profile(key, ['exhaust','intake','ecu','turbo']);
    const proc = new Processor({processorOptions:{P, seed:731}});
    const ref = synth.core(P, sr, 731);
    const params = Object.fromEntries(Processor.parameterDescriptors.map(p => [p.name, [p.defaultValue]]));
    const a = new Float32Array(128), b = new Float32Array(128);
    let peak = 0;
    for (let j=0; j<550; j++) {
      const r = j < 200 ? 0.93 : j < 350 ? 0.46 : 0.79, pedal = j < 200 || j > 465 ? 1 : 0;
      params.rpm[0]=r; params.throttle[0]=pedal;
      ref.set(r, pedal, -1, 1, 1);
      if (j===200) { params.shift[0]++; ref.shift(); }
      if (j===350) { params.blip[0]++; ref.blip(); }
      assert.equal(proc.process([],[[a]],params), true);
      ref.render(b,b.length);
      assert.deepEqual(a,b);
      for (const x of a) peak=Math.max(peak,Math.abs(x));
    }
    ok(peak>0.1 && peak<1, key+' '+sr+' Hz 改裝車 Worklet 逐樣本相符，混音前峰值 '+peak.toFixed(3));
    const fallback=synth.core({...P,smooth:0.035},sr,43);
    run(fallback,0.25,0.88,1,sr); fallback.shift(); run(fallback,0.2,0.55,0,sr);
    fallback.blip(); const wave=run(fallback,0.34,0.86,0,sr);
    fallback.set(0,0,0,1,0);
    const tail=new Float32Array(8192);
    fallback.render(tail,tail.length);
    ok(db(wave)>-38 && fallback.dead() && db(tail.subarray(-1000)) < -70,
      key+' '+sr+' Hz 備援合成路徑正常，釋放後淡出');
  }
}
console.log('通過',passed,'項');
