// 試做頁錢用不完、所有車都能選、按目的地直接移動。一般頁保留存檔和導航。
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import pw, { PW_CHROME } from './pw.mjs';
const dir = import.meta.dirname, three = path.join(dir, '../node_modules/three');
let page = 'garage-free.html';
const srv = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]);
  if (u === '/') {
    const a = 'const RACE = { on: false, frame: raceFrame };';
    let html = fs.readFileSync(path.join(dir, 'art', page), 'utf8').replaceAll('https://cdn.jsdelivr.net/npm/three@0.186.1/', '/three/');
    if (html.split(a).length !== 2) throw new Error('hook anchor');
    html = html.replace(a, `${a} window.__G = () => GAME; window.__wallet = () => document.getElementById('cash').textContent; window.__PERF = PERF;
      window.__trip = () => ({ walker, drv, cur, BIGMAP, tripDest, places: VIL?.places });
      window.__step = (n) => { for (let i = 0; i < n && DRIVE.on; i++) driveStep(1 / 60); };`);
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); res.end(`<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0">${html}</body></html>`); return;
  }
  const f = u.startsWith('/three/') ? path.join(three, u.slice(7)) : path.join(dir, 'art', u);
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : 'text/plain; charset=utf-8' }); res.end(fs.readFileSync(f));
}).listen(0);
const base = `http://127.0.0.1:${srv.address().port}/`;
const b = await pw.chromium.launch({ executablePath: PW_CHROME, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const fails = [], check = (ok, w) => { console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${w}`); if (!ok) fails.push(w); };
for (const [pg, free] of [['garage-free.html', true], ['garage.html', false]]) {
  page = pg;
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }), p = await ctx.newPage(), errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => localStorage.setItem('carid.tune', JSON.stringify({ v: 2, cur: 'gc8', scene: 'room', money: 470, owned: ['gc8'], parts: {}, tyres: {}, wins: {}, cars: {} })));
  await p.goto(base, { timeout: 300000 });
  await p.waitForFunction(() => window.__G && document.getElementById('cash')?.textContent !== 'NT$ 0 萬', null, { timeout: 300000 });
  const r = await p.evaluate(() => { const G = window.__G(), m0 = G.money, w0 = window.__wallet(), top = Math.max(...Object.values(window.__PERF).map((x) => x.price || 0)); G.money -= 400; const m1 = G.money; Object.assign(G, { money: 0 }); return { m0, m1, m2: G.money, w0, top }; });
  console.log(pg, JSON.stringify(r), errs.length ? 'errors: ' + errs.join(' | ') : '');
  if (free) check(r.m0 === 9999999 && r.m1 === 9999999 && r.m2 === 9999999 && r.top <= r.m0 && /億/.test(r.w0) && !errs.length, `trial page: money ${r.w0}, never goes down, can buy the most expensive car (${r.top} 萬)`);
  else check(r.m0 === 470 && r.m1 === 70 && r.m2 === 0 && !errs.length, 'normal build: money from the save (470), spending works');
  const cars = await p.evaluate(() => {
    const buttons = [...document.querySelectorAll('#cars [data-car]')];
    const owned = window.__G().owned;
    const all = buttons.every((button) => owned.has(button.dataset.car) && button.textContent.includes('你的車'));
    const count = owned.size;
    document.getElementById('restart').click();
    document.getElementById('restart').click();
    return { all, count, total: buttons.length, afterReset: window.__G().owned.size };
  });
  const expected = free ? cars.total : 1;
  check(cars.total > 1 && cars.all === free && cars.count === expected && cars.afterReset === expected && !errs.length,
    `${pg}: ${cars.count}/${cars.total} cars available with an existing save, ${cars.afterReset} after reset`);
  await p.waitForFunction(() => document.getElementById('status').hidden, null, { timeout: 300000 });
  if (free && process.env.DCAR) {
    const car = process.env.DCAR;
    await p.evaluate((key) => [...document.querySelectorAll('#cars [data-car]')].find(b => b.dataset.car === key).click(), car);
    await p.waitForFunction((key) => window.__trip().cur === key && document.getElementById('status').hidden, car, { timeout: 300000 });
    check(!errs.length, '試玩車庫直接選車 ' + car);
  }
  await p.evaluate(() => document.getElementById('driveOut').click());
  await p.waitForFunction(() => window.__trip().walker?.mode === 'walk', null, { timeout: 300000 });
  const travel = await p.evaluate(() => {
    const trip = window.__trip, step = window.__step;
    const { walker: w, places, cur } = trip();
    const near = (a, b, margin = 1) => Math.hypot(a.x - b.x, a.z - b.z) < margin;
    const menu = (k) => document.querySelector('#dests [data-d="' + k + '"]').click();
    function map(k) {
      document.querySelector(w.mode === 'walk' ? '.wk-map' : '.dv-map').click();
      const m = trip().BIGMAP;
      if (!m?.isOpen || !m.pick(k)) return false;
      m.el.querySelector('.bm-go').click();
      return !m.isOpen;
    }
    step(30);
    const start = w.telemetry();
    const home = near(start, places.garage.spawn, 10);
    const walkMap = map('neihu');
    step(2);
    const walked = near(w.telemetry(), places.neihu.spawn, 3);
    const route = trip().tripDest;
    menu('garage'); step(30);
    const back = near(w.telemetry(), start, 2);
    if (!w.getIn(w.cars.find(c => c.key === cur))) throw new Error('無法上車');
    for (let i = 0; i < 600 && w.mode !== 'off'; i++) step(1);
    step(5);
    const d = trip().drv, carStart = d.telemetry();
    menu('highway');
    const fast = near(d.telemetry(), places.highway.spawn);
    const highwayRoute = trip().tripDest;
    step(3);
    const driveMap = map('mountain');
    step(3);
    const end = d.telemetry();
    return { home, walkMap, walked, route, back, fast, highwayRoute, driveMap,
      mountain: near(end, places.mountain.spawn, 3), stayed: near(end, carStart), dest: trip().tripDest,
      stopped: Math.abs(end.v) < 0.1, same: cur === trip().cur && trip().drv === d && w.mode === 'off' };
  });
  console.log(pg, travel, errs);
  check(travel.home && travel.walkMap && travel.back && travel.walked === free && travel.route === (free ? null : 'neihu') && !errs.length,
    pg + ' 走路選大地圖的內湖，再從選單回車庫');
  check(travel.fast === free && travel.highwayRoute === (free ? null : 'highway') && travel.driveMap && travel.mountain === free &&
    travel.stayed !== free && travel.dest === (free ? null : 'mountain') && travel.stopped && travel.same && !errs.length,
    pg + ' 開車選快速道路和山頂，試玩直接移動，正常頁只導航');
  await ctx.close();
}
await b.close(); srv.close();
console.log(fails.length ? `FAILED ${fails.length}` : 'ALL OK');
process.exit(fails.length ? 1 : 0);
