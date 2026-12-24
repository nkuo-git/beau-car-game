// node src/av12-quality-test.mjs （先 build 正式版和試玩頁）
import assert from 'node:assert/strict';
import path from 'node:path';
import { serve, browser } from './lod-serve.mjs';

const srv = await serve(path.join(import.meta.dirname, '../docs'));
const b = await browser();
try {
  const keys = ['aventador','supra','chiron','jesko','sp3','gc8','gtr'];
  for (const [key, trial] of [['aventador',false],...keys.map(k=>[k,true])]) {
    const p = await b.newPage({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    const errors = [];
    p.on('pageerror', e => errors.push(e.message));
    await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
    await p.route('**/index.html', async r => {
      const response = await r.fetch();
      const body = (await response.text()).replaceAll('https://cdn.jsdelivr.net/npm/three@0.186.1/', '/three/');
      await r.fulfill({ response, body });
    });
    await p.route('**/game.js?*', async r => {
      const response = await r.fetch();
      const anchor = 'const RACE = { on: false, frame: raceFrame };';
      // 只測載入與切換零件，避免每次切換同時重畫整間車庫。
      const body = (await response.text()).replace('renderer.setAnimationLoop((now) => {','void ((now) => {').replace(anchor, anchor +
        'window.testCar = () => ({S, GAME, cur, doorRig, trunkVis, trunkSplit, trunkDrop, car: CARS[cur], half: lookCaps(renderer).half});');
      await r.fulfill({ response, body });
    });
    await p.addInitScript(({key, trial}) => {
      window.__roomWatch = false;
      const prefix = trial ? 'beau.try.' : '';
      localStorage.setItem(prefix + 'carid.look', trial ? '2' : '0');
      localStorage.setItem(prefix + 'carid.tune', JSON.stringify({
        v: 2, owned: ['gc8',key], cur: key, money: 450,
        cars: { [key]: { finish: 'matte' } }
      }));
    }, {key,trial});
    await p.goto(srv.url + (trial ? '/try' : '') + '/index.html');
    await p.waitForFunction(() => window.testCar?.().S && document.querySelector('#status').hidden, null, {timeout:180000});
    const results = await p.evaluate(trial => {
      const {S, GAME, cur, car, half} = window.testCar();
      const states = [], kits = [], shape = [];
      const shell = S.body.getObjectByName('paint');
      function measure() {
        const g=shell.geometry, d=g.morphAttributes.position?.[0];
        if (!d) return 0;
        if (!g.morphTargetsRelative || shell.morphTargetInfluences[0] !== 1 ||
            g.morphAttributes.normal[0].count !== d.count || g.attributes.position.count !== d.count) {
          throw Error('車尾變形資料與車身不符');
        }
        let min=0, max=0, shoulder=0;
        for(let i=0;i<d.count;i++) {
          const x=d.getX(i), z=d.getZ(i);
          if (g.attributes.position.getX(i)>-.8 && (x || z)) throw Error('車尾修改影響了前半部');
          min=Math.min(min,x); max=Math.max(max,x); shoulder=Math.max(shoulder,Math.abs(z));
        }
        if (!(shoulder>.015 && max-min>.05 && min>-.16 && max<.2)) throw Error('車身深度異常 '+[min,max,shoulder]);
        return Math.round((max-min)*1000);
      }
      // 曲面深度若取到車身外，零件頂點會被拉回車身中央。
      if (['chiron','jesko','sp3','gc8','gtr'].includes(cur)) {
        S.body.getObjectByName(cur+'-ultra').traverse(o=>{
          if (!o.isMesh || o.material.map) return;
          const pos=o.geometry.attributes.position;
          for(let i=0;i<pos.count;i++) {
            if(!(Math.abs(pos.getX(i))>1.4)) throw Error(cur+' 的車頭或車尾零件超出取樣範圍');
          }
        });
      }
      if (cur === 'supra') {
        for (const k of ['stock','track','bomex']) {
          S.setKit(k);
          kits.push([S.body.getObjectByName('supra-stock').visible, S.body.getObjectByName('supra-bomex').visible]);
        }
      }
      let disposed = 0;
      function record() {
        if (trial) shape.push(measure());
        const group = S.body.getObjectByName(cur === 'aventador' ? 'av12-ultra' : cur + '-ultra');
        const map = S.paint.envMap;
        if (group) map.addEventListener('dispose', () => disposed++);
        let triangles = 0;
        S.car.traverseVisible(o => {
          if (o.isMesh) triangles += (o.geometry.index || o.geometry.attributes.position).count / 3;
        });
        states.push([!!group, !!map, S.spec.wheels.style !== car.spec.wheels.style, triangles, S.paint.userData.finish]);
      }
      record();
      for (const lv of [1,2,0]) {
        document.querySelector('#lookRow [data-l="'+lv+'"]').click();
        record();
      }
      // 已經切開車體時切換畫質，測量的是實際掛在車上的那片網格。
      if (trial && (cur==='gtr' || cur==='supra')) {
        const {doorRig,trunkVis,trunkSplit,trunkDrop}=window.testCar();
        const doors=doorRig(S,cur);
        doors.snap(0,1);
        for(const lv of [2,0]) {
          S.setDetailQuality(lv);
          if(!doors.open(0) || measure()!== (lv?shape[0]:0)) throw Error('車門開啟時車身變形錯誤');
        }
        doors.snap(0,0);
        const trunk=trunkVis(S);
        trunkSplit(trunk,true);
        for(const lv of [2,0]) {
          S.setDetailQuality(lv);
          if(!trunk.cut || measure()!== (lv?shape[0]:0)) throw Error('行李廂開啟時車身變形錯誤');
        }
        trunkDrop();
      }
      return { cur, half, kits, states, disposed, shape, money: GAME.money, count: GAME.owned.size };
    }, trial);
    console.log(results);
    assert.deepEqual(errors, []);
    assert.equal(results.cur,key);
    if (trial) {
      assert.deepEqual(results.shape,[results.shape[0],0,results.shape[0],0]);
      assert.ok(results.shape[0]>50);
      console.log('ok',key,'只有超高畫質重塑車尾和後葉子板');
    }
    if (key === 'supra') {
      assert.deepEqual(results.kits,[[true,false],[false,true],[false,true]]);
      console.log('ok 原廠、賽道、改裝套件有對應的前保桿零件');
    }
    assert.equal(results.half,true);
    assert.equal(results.count,trial ? 25 : 2);
    assert.equal(results.money,trial ? 9999999 : 450);
    console.log('ok', trial ? '試玩存檔' : '正式存檔');
    const [first, high, ultra, normal] = results.states;
    assert.deepEqual(first,trial ? ultra : normal);
    assert.deepEqual(high,normal);
    // 試玩 R34 原本各級都有專用的反射貼圖，降畫質須保留。
    const shared = trial && key === 'gtr';
    assert.deepEqual(normal.slice(0,3),[false,shared,false]);
    assert.deepEqual(ultra.slice(0,3),[true,true,key === 'aventador' || key === 'supra']);
    assert.ok(ultra[3] > normal[3]);
    console.log('ok 超高畫質增加立體零件、保留各車款的輪圈設定');
    assert.equal(results.disposed,shared ? 0 : trial ? 2 : 1);
    assert.ok(results.states.every(s=>s[4]==='matte'));
    console.log('ok 降級釋放貼圖、恢復面數、保留消光漆');
    await p.close();
  }
} finally { await b.close(); srv.close(); }
