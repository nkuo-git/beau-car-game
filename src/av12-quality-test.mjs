// node src/av12-quality-test.mjs （先 build 正式版和試玩頁）
import assert from 'node:assert/strict';
import path from 'node:path';
import { serve, browser } from './lod-serve.mjs';

const srv = await serve(path.join(import.meta.dirname, '../docs'));
const b = await browser();
try {
  for (const trial of [false, true]) {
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
      const body = (await response.text()).replace(anchor, anchor +
        'window.testAV = () => ({S, GAME, cur, car: CARS.aventador, half: lookCaps(renderer).half});');
      await r.fulfill({ response, body });
    });
    await p.addInitScript(trial => {
      window.__roomWatch = false;
      const prefix = trial ? 'beau.try.' : '';
      localStorage.setItem(prefix + 'carid.look', trial ? '2' : '0');
      localStorage.setItem(prefix + 'carid.tune', JSON.stringify({
        v: 2, owned: ['gc8','aventador'], cur: 'aventador', money: 450,
        cars: { aventador: { finish: 'matte' } }
      }));
    }, trial);
    await p.goto(srv.url + (trial ? '/try' : '') + '/index.html');
    await p.waitForFunction(() => window.testAV?.().S && document.querySelector('#status').hidden, null, {timeout:180000});
    const results = await p.evaluate(() => {
      const {S, GAME, cur, car, half} = window.testAV();
      const states = [];
      let disposed = 0;
      function record() {
        const group = S.body.getObjectByName('av12-ultra');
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
      return { cur, half, states, disposed, money: GAME.money, count: GAME.owned.size };
    });
    console.log(results);
    assert.deepEqual(errors, []);
    assert.equal(results.cur,'aventador');
    assert.equal(results.half,true);
    assert.equal(results.count,trial ? 25 : 2);
    assert.equal(results.money,trial ? 9999999 : 450);
    console.log('ok', trial ? '試玩存檔' : '正式存檔');
    const [first, high, ultra, normal] = results.states;
    assert.deepEqual(first,trial ? ultra : normal);
    assert.deepEqual(high,normal);
    assert.deepEqual(normal.slice(0,3),[false,false,false]);
    assert.deepEqual(ultra.slice(0,3),[true,true,true]);
    assert.ok(ultra[3] > normal[3]);
    console.log('ok 只有超高增加立體零件、反射與鍛造框');
    assert.equal(results.disposed,trial ? 2 : 1);
    assert.ok(results.states.every(s=>s[4]==='matte'));
    console.log('ok 降級釋放貼圖、恢復面數、保留消光漆');
    await p.close();
  }
} finally { await b.close(); srv.close(); }
