// ==== 鬼影車排行榜（ghost.js；連線第 1 步，Nick 2026-10-10「開始做吧」）：build-art.mjs／build-app.mjs 接在 neihu.src.js 後面 ====
// 錄：爬山計時賽（town.src.js hillStep）、賽車場每一圈（circuit.src.js ciTick → ghLapTick）、400 公尺（race.src.js）
//   跑完一趟發 window 事件 'beau-run'：detail ＝ { board: 'hill'|'lap'|'drag', car, t（秒）, g（ghost.js 的包） }
//     t：爬山＝起點門到終點；lap＝一圈；drag＝400 公尺（不含反應時間，跟比完的表一樣）
//   網站（site/online.js）聽這個：比雲端上自己的好才上傳，沒登入先記著；試做頁沒有網站＝沒有人聽
// 播：網站叫 window.beauGame.setGhost(board, { name, car, t, g })（排行榜的「跟第 1 名的鬼影車跑」）→ 下一次跑那一種的時候多一台半透明的車
//   爬山：過起點門就出發；賽車場：每過一次終點線重新跑一圈；400 公尺：綠燈亮就出發（在你的車道，從你的車穿過去）
//   一次只放一台；再選一台、或 clearGhost() 就收掉；不加進任何碰撞（撞不到、警察和路人看不到它）
// 第 99 批（Nick 2026-12-01「做幽靈排行榜」，草稿 https://claude.ai/artifact/CjJeyMyuXNaDsSTGGnmMEZ 1～5）：排行榜點誰都可以跟他的鬼影車跑（也可以自己）、朋友
//   setGhost 多收 self（自己的＝寫「自己」）、peers（朋友最好的秒數 [{ name, t }]：跑完說朋友裡第幾名）
//   跑完：爬山＝小卡片（ghCard：比他快／慢幾秒、朋友裡第幾名、👻 再跑一次、🏆 看排行榜＝window.beauNetUI.board）；賽車場每一圈＝一句 toast；400 公尺＝比完的表下面那一行（race.src.js）
//   朋友：存檔 GAME.friends {uid: 名字}；網站用 friends()／isFriend()／setFriend()（改了發 'beau-friends'）
const GH = { arm: null, obj: null, job: 0, play: null, out: [0, 0, 0], hill: ghostRecorder(3), lap: ghostRecorder(3), drag: ghostRecorder(1), lapAt: undefined, lapN: 0, last: null, runs: 0 };
const GH_C = { hill: 3, lap: 3, drag: 1 };
const ghFmt = (board, t) => (board === 'drag' ? t.toFixed(2) : `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`);
const ghH = (x, z) => (VIL && VIL.heightAt ? VIL.heightAt(x, z) : 0);
// 跑完一趟（rec 錄好了）
function ghRun(board, t) {
  const g = GH[board].pack();
  if (!g || g.n < 2 || !(t > 1)) return;
  const detail = { board, car: cur, t: Math.round(t * 1000) / 1000, g };
  GH.last = detail; GH.runs++;
  try { window.dispatchEvent(new CustomEvent('beau-run', { detail })); } catch { /* 沒有人聽就算了 */ }
}
// 鬼影車：選好就先載（比賽開始馬上看得到）；沒有這台的輕量車（試做頁沒打包 Yaris）就換一台
function ghPrep() {
  const A = GH.arm; if (!A) return;
  const job = ++GH.job, keys = Object.keys(LOD_CARS);
  const k = LOD_CARS[A.car] ? A.car : LOD_CARS.gc8 ? 'gc8' : keys[0];
  if (!k) return;
  LOD_CARS[k].load().then((sc) => {
    if (job !== GH.job || GH.arm !== A) return;
    GH.obj = ghostCar(sc, k, { label: `👻 ${A.name} ${ghFmt(A.board, A.t)}` });
    GH.obj.car.visible = false;
  }, (e) => console.warn('鬼影車沒載好', e));
}
function ghDrop() { GH.job++; ghHide(); if (GH.obj) { GH.obj.dispose(); GH.obj = null; } }
// 開始跑（t0：那一種比賽的時間從哪裡算）；車子還沒載好也先開始算，好了就出現
function ghShow(board, scene, t0 = 0) {
  if (!GH.arm || GH.arm.board !== board) return false;
  GH.play = { board, scene, t: 0, t0, dist: 0, px: null, pz: null };
  return true;
}
function ghHide() { GH.play = null; if (GH.obj) GH.obj.car.visible = false; }
// 開車的世界（爬山、賽車場）：t 秒的位置，貼著地面、跟著坡度抬頭；回傳 false＝播完了
function ghPose(t) {
  const P = GH.play, A = GH.arm, O = GH.obj;
  if (!P || !A) return false;
  const more = ghostAt(A.G, t, GH.out);
  if (!O) return more;
  if (O.car.parent !== P.scene) P.scene.add(O.car);
  O.car.visible = true;
  const x = GH.out[0], z = GH.out[1], h = GH.out[2], fx = Math.cos(h) * 1.3, fz = -Math.sin(h) * 1.3;
  const y = ghH(x, z), pitch = Math.atan2(ghH(x + fx, z + fz) - ghH(x - fx, z - fz), 2.6);
  O.place(x, y, z, h, pitch);
  if (P.px != null) { P.dist += Math.hypot(x - P.px, z - P.pz); O.roll(P.dist); }
  P.px = x; P.pz = z;
  return more;
}
// ---- 爬山（hillStep 叫）----
function ghHillStart(t) { GH.hill.reset(); GH.hill.add(0, t.x, t.z, t.heading); ghShow('hill', TR.scene); }
function ghHillRec(t) { GH.hill.add(HILL.t, t.x, t.z, t.heading); }
function ghHillEnd(t, tt) { GH.hill.end(HILL.t, t.x, t.z, t.heading); ghRun('hill', tt); } // 到了：鬼影車自己跑完才收
function ghHillStop() { if (GH.play && GH.play.board === 'hill') ghHide(); }
function ghHillTick(dt) { // 每一格（hillStep 後面）
  const P = GH.play; if (!P || P.board !== 'hill') return;
  P.t = HILL.on ? HILL.t : P.t + dt; // 跑的時候跟計時器一樣；你到了以後鬼影車自己跑完
  if (!ghPose(P.t) && P.t > GH.arm.G.dur + 1.5) ghHide();
}
// 跑完：比鬼影車（他）快還是慢（第 99 批起寫名字；自己的鬼影車＝「自己」）
function ghDiff(board, t) { // → { who, win, tie, txt：'快 0.83 秒'｜'慢 2.05 秒'｜'一樣快' }；沒有這一種的鬼影車＝null
  const A = GH.arm; if (!A || A.board !== board) return null;
  const d = t - A.t, tie = Math.abs(d) < 0.005;
  return { who: A.self ? '自己' : A.name, win: !tie && d < 0, tie, txt: tie ? '一樣快' : `${d < 0 ? '快' : '慢'} ${Math.abs(d).toFixed(2)} 秒` };
}
function ghVs(board, t) { const D = ghDiff(board, t); return !D ? '' : D.tie ? `　跟${D.who}一樣快！` : `　比${D.who}${D.txt}${D.win ? '！' : ''}`; } // toast 後面加的那一句
// 這一趟在朋友裡第幾名（網站給的 peers＝朋友在這一種最好的秒數；沒有朋友＝0，不寫）
function ghRank(board, t) { const A = GH.arm; if (!A || A.board !== board || !A.peers.length) return 0; let n = 1; for (const p of A.peers) if (p.t < t - 0.0005) n++; return n; }
// ---- 第 99 批：爬山跑完的小卡片（Nick 2026-12-01 草稿第 5 張）：時間、比他快還是慢、朋友裡第幾名、👻 再跑一次、🏆 看排行榜；開走就收起來 ----
const GHC = { el: null, on: false, age: 0, stopped: false, parts: null };
function ghCard(o) { // o：{ t（秒）, rec（新紀錄）}
  if (!GHC.el) {
    const st = document.createElement('style');
    st.textContent = '.gh-res{position:absolute;top:140px;left:50%;transform:translateX(-50%);z-index:6;width:min(272px,calc(100% - 120px));box-sizing:border-box;padding:9px 11px 10px;border-radius:14px;background:rgba(22,23,27,0.92);border:1px solid rgba(255,255,255,0.12);box-shadow:0 6px 20px rgba(0,0,0,0.4);color:#F2F3F5;font-family:"Noto Sans TC","PingFang TC",sans-serif;line-height:1.4;pointer-events:auto;-webkit-user-select:none;user-select:none}'
      + '.gh-res[hidden]{display:none}.gh-r1{display:flex;align-items:baseline;justify-content:space-between;gap:8px;font-size:13px;font-weight:800}.gh-r1 b{font:700 21px/1 "Barlow Condensed","Arial Narrow",sans-serif;font-variant-numeric:tabular-nums}'
      + '.gh-ln{font-size:13px;font-weight:600;color:#D6D8DC}.gh-ln em{font-style:normal;font-weight:800;color:#FF9A66}.gh-ln em.w{color:#5FE08A}.gh-ln[hidden]{display:none}'
      + '.gh-bt{display:flex;gap:7px;margin-top:7px}.gh-bt button{flex:1 1 0;min-width:0;min-height:34px;padding:0 4px;border:1px solid rgba(255,255,255,0.2);border-radius:9px;background:#26282d;color:#F2F3F5;font:700 13px "Noto Sans TC","PingFang TC",sans-serif;cursor:pointer}'
      + '.gh-bt button.go{background:#FF6A1F;border-color:#FF6A1F;color:#0E0F12}.gh-bt button[hidden]{display:none}body:not(.driving) .gh-res{display:none}';
    document.head.appendChild(st);
    const el = document.createElement('div'); el.className = 'gh-res'; el.setAttribute('role', 'status'); el.hidden = true;
    const r1 = document.createElement('div'), tl = document.createElement('span'), tm = document.createElement('b'); r1.className = 'gh-r1'; r1.append(tl, tm);
    const vs = document.createElement('div'), rk = document.createElement('div'); vs.className = rk.className = 'gh-ln';
    const bt = document.createElement('div'), again = document.createElement('button'), board = document.createElement('button'); bt.className = 'gh-bt';
    again.type = board.type = 'button'; again.className = 'go'; again.textContent = '👻 再跑一次'; board.textContent = '🏆 看排行榜';
    again.addEventListener('click', (e) => { e.stopPropagation(); ghRetry(); });
    board.addEventListener('click', (e) => { e.stopPropagation(); const U = window.beauNetUI; if (U && U.board) U.board('hill', Object.keys(GAME.friends).length ? 'friends' : 'all'); });
    for (const b of [again, board]) for (const ev of ['pointerdown', 'touchstart']) b.addEventListener(ev, (e) => e.stopPropagation(), { passive: true }); // 不要讓開車的按鈕收到
    bt.append(again, board); el.append(r1, vs, rk, bt); stage.appendChild(el);
    GHC.el = el; GHC.parts = { tl, tm, vs, rk, board };
  }
  const P = GHC.parts, D = ghDiff('hill', o.t), n = ghRank('hill', o.t);
  P.tl.textContent = o.rec ? '🏁 到山頂了！新紀錄！' : '🏁 到山頂了！';
  P.tm.textContent = ghFmt('hill', o.t);
  P.vs.replaceChildren();
  if (D) { const em = document.createElement('em'); em.textContent = D.tie ? '一樣快！' : D.txt + (D.win ? '！' : ''); if (D.win || D.tie) em.className = 'w'; P.vs.append(D.tie ? `👻 跟${D.who}` : `👻 比${D.who}`, em); }
  P.vs.hidden = !D;
  P.rk.textContent = n ? `🏆 你在朋友裡是第 ${n} 名` : ''; P.rk.hidden = !n;
  P.board.hidden = !(window.beauNetUI && window.beauNetUI.board);
  GHC.el.hidden = false; GHC.on = true; GHC.age = 0; GHC.stopped = false;
}
function ghCardHide() { GHC.on = false; if (GHC.el) GHC.el.hidden = true; }
function ghCardStep(dt, t) { // 每一格（開車的時候，t＝drv.telemetry()）：停過以後再開走、一直沒停 10 秒、下車、又開始比＝收起來
  if (!GHC.on) return;
  GHC.age += dt;
  const v = t ? Math.abs(t.v) : 99;
  if (v < 1) GHC.stopped = true;
  if (!t || HILL.on || ciRace || (walker && walker.mode === 'walk') || (GHC.stopped && v > 4) || (!GHC.stopped && GHC.age > 10)) ghCardHide();
}
// 👻 再跑一次：搬到起點門前面（車頭往上），鬼影車還是同一台；被警察追的時候不行（不然可以用來逃走）
function ghRetry() {
  const M = VIL?.mountain; if (!M || !drv || !DRIVE.on) return;
  if (police && police.state === 'wanted' && police.wanted > 0) { drv.toast('警察在追你：先甩掉警察才能再跑', 2200); return; }
  ghCardHide(); ghHillStop();
  const p = M.road.at(Math.max(1, M.trial.s0 - 24));
  drv.teleport({ x: p.x, z: p.z, heading: Math.atan2(-p.tz, p.tx) });
  HILL.prev = -1; HILL.doneT = 0; hillHud(false);
  drv.toast(GH.arm && GH.arm.board === 'hill' ? `回到起點前面了！往上開過起點門，👻 ${GH.arm.self ? '自己' : GH.arm.name}一起出發` : '回到起點前面了！往上開過起點門就開始', 2600);
}
// ---- 賽車場（ciTick 叫，比賽 update 之後）：每過一次終點線＝一圈錄好了、鬼影車重新跑一圈 ----
function ghLapTick() {
  const R = ciRace;
  if (!R) { if (GH.lapAt !== undefined) { GH.lapAt = undefined; if (GH.play && GH.play.board === 'lap') ghHide(); } return; }
  const me = R.me, t = R.time;
  if (me.lap0 !== GH.lapAt) {
    const tl = drv.telemetry();
    if (GH.lapAt != null && me.laps.length > GH.lapN) {
      const lt = me.laps[me.laps.length - 1];
      GH.lap.end(t - GH.lapAt, tl.x, tl.z, tl.heading); ghRun('lap', lt);
      if (GH.arm && GH.arm.board === 'lap' && drv) { const n = ghRank('lap', lt); drv.toast(`這一圈 ${ghFmt('lap', lt)}${ghVs('lap', lt)}${n ? `　朋友裡第 ${n} 名` : ''}`, 2600); } // 第 99 批：每一圈比他快還是慢
    }
    GH.lapAt = me.lap0 ?? null; GH.lapN = me.laps.length;
    if (me.lap0 != null && me.fin == null) { GH.lap.reset(); GH.lap.add(0, tl.x, tl.z, tl.heading); ghShow('lap', TR.scene, me.lap0); }
  } else if (me.lap0 != null && me.fin == null) { const tl = drv.telemetry(); GH.lap.add(t - me.lap0, tl.x, tl.z, tl.heading); }
  const P = GH.play;
  if (P && P.board === 'lap' && !ghPose(t - P.t0) && t - P.t0 > GH.arm.G.dur + 1.5) ghHide();
}
// ---- 400 公尺（race.src.js 叫）：x＝車頭離起跑線幾公尺，鬼影車在你的車道 ----
function ghDragStart(R) { R.ghDone = false; GH.drag.reset(); ghShow('drag', TR.scene); ghDragPose(0); }
function ghDragFrame(R) {
  if (R.green != null && R.phase === 'run' && !R.ghDone) { if (R.me.fin != null) { GH.drag.end(R.t - R.green, R.me.x); R.ghDone = true; } else GH.drag.add(R.t - R.green, R.me.x); }
  if (GH.play && GH.play.board === 'drag') ghDragPose(R.green == null ? 0 : R.t - R.green);
}
function ghDragPose(tt) {
  const P = GH.play, A = GH.arm, O = GH.obj;
  if (!P || !A || !O) return;
  if (O.car.parent !== P.scene) P.scene.add(O.car);
  O.car.visible = true;
  ghostAt(A.G, tt, GH.out);
  O.place(GH.out[0] - O.nose, 0, LANE, 0); O.roll(GH.out[0]);
}
function ghDragEnd(R, et) { if (!R.ghDone && R.me.fin != null) GH.drag.end(Math.max(R.me.fin, R.t - R.green), R.me.x); R.ghDone = true; ghRun('drag', et); }
// ---- 網站叫的（site/online.js）----
window.beauGame = {
  cars() { const o = {}; for (const k of Object.keys(CARS)) o[k] = CARS[k].btn[0]; return o; },
  get cur() { return cur; },
  setGhost(board, run) {
    if (!GH_C[board] || !run) return false;
    const G = ghostUnpack(run.g);
    if (!G || G.c !== GH_C[board]) return false;
    ghDrop();
    const peers = (Array.isArray(run.peers) ? run.peers : []).filter((q) => q && +q.t > 1 && +q.t < 3600).slice(0, 60).map((q) => ({ name: String(q.name || '').slice(0, 12), t: +q.t })); // 第 99 批：朋友最好的秒數（算朋友裡第幾名）
    GH.arm = { board, name: String(run.name || '').slice(0, 12), car: String(run.car || ''), t: +run.t > 0 ? +run.t : G.dur, G, self: run.self === true, peers };
    ghPrep();
    if (DRIVE.on && drv) { setDest(board === 'hill' ? 'mountain' : board === 'lap' ? 'circuit' : 'track'); drv.toast('鬼影車準備好了！照著路線開過去', 2600); }
    return true;
  },
  clearGhost() { ghDrop(); GH.arm = null; ghCardHide(); },
  // 第 99 批：朋友（排行榜「朋友」那一頁、線上的人 ☆／★）：存在存檔 GAME.friends {uid: 名字}；對方不用答應、不會收到通知
  friends() { return { ...GAME.friends }; },
  isFriend(uid) { return !!GAME.friends[uid]; },
  setFriend(uid, name) { // name：加朋友／換名字；null 或 ''：拿掉
    if (typeof uid !== 'string' || !FRIEND_ID.test(uid)) return false;
    const n = typeof name === 'string' ? name.trim().slice(0, 12) : '';
    if (n) { if (GAME.friends[uid] === n) return true; if (!GAME.friends[uid] && Object.keys(GAME.friends).length >= FRIEND_MAX) return false; GAME.friends[uid] = n; }
    else if (GAME.friends[uid]) delete GAME.friends[uid];
    else return true;
    save();
    try { window.dispatchEvent(new Event('beau-friends')); } catch { /* 沒有人聽就算了 */ }
    return true;
  },
  get ghost() { const A = GH.arm; return A ? { board: A.board, name: A.name, car: A.car, t: A.t, ready: !!GH.obj, showing: !!GH.play, self: A.self, peers: A.peers.length } : null; },
};
