// ---- 連線第 1 步：鬼影車排行榜（Nick 2026-10-10「開始做吧」；草稿 https://claude.ai/artifact/6BtzWH7D5uWYMCra2e7DJo 第 1、2、7、8 張，Nick 和爸媽都說好）----
// src/site/online.js，build-site.mjs 接在 cloud.js 後面（用 cloud.js 的 window.beauCloud：同一個 Firebase、同一個登入）
// 右上角「👥 連線」→ 沒登入：要先登入 → 第一次：取一個名字（別人只看得到這個；不能有髒話、email、電話）→ 連線選單（大家的世界、🏆 排行榜、🚗 參觀車庫）
// 世界、找人比賽、參觀車庫在 site/world.js：用 window.beauNetUI 加自己的畫面（add）、打開（show）；排行榜上點別人的名字 → window.beauRoom.visit
// 排行榜：400 公尺／賽車場一圈／爬山 × 大家／同一台車（現在開的這台），前 20 名，你那一行框起來（不在前 20 名也列出你第幾名）
//   「👻 跟第 1 名的鬼影車跑」→ 下載那一趟 → window.beauGame.setGhost（ghost.src.js）→ 下一次跑那一種的時候多一台半透明的車
// 上傳：遊戲每跑完一趟發 'beau-run'（{ board, car, t, g }）→ 先記在這支手機（beau.lbq：每一種每台車最好的那趟）→ 登入、有名字了就傳：
//   比雲端上自己的好才寫（lb/<板>-<車> 和 lb/<板> 兩份；規則也擋：只能寫自己的、只能變快）
// Firestore（規則要 Nick 貼到 Firebase 主控台，見 notes/online.md）：
//   players/{uid} ＝ { name, t }；lb/{板}/runs/{uid} ＝ { name, car, t, at }；lb/{板}/ghosts/{uid} ＝ { name, car, t, hz, c, n, s, d }
//   板 ＝ drag|lap|hill（大家：每個人最好的一趟，不管哪台車）或 drag-gc8…（同一台車）
// 測試：cloud.js 的 window.__beauCloudBackend（假的雲端）也要有 nameGet／namePut／lbTop／lbRank／lbGet／lbPut／lbName／ghostGet；window.__beauNet 看狀態
// 第 99 批（Nick 2026-12-01「做幽靈排行榜」，草稿 https://claude.ai/artifact/CjJeyMyuXNaDsSTGGnmMEZ 1～5，「做完就上線」）：
//   大家／朋友／同一台車：朋友＝自己按 ⭐ 加的、一起比過賽的（world.js）；存在遊戲的存檔（window.beauGame.friends()，雲端存檔一起帶）；對方不用答應、不會收到通知
//   朋友那一頁＝每個朋友（和你）在 lb/<板> 的那一筆（lbGet，最多 60 個），照秒數排；規則不用改（排行榜本來就是登入的人都看得到）
//   點一個人＝選他（👻 在他的秒數前面）：下面「👻 跟X的鬼影車跑」（點自己＝跟自己的）；點別人多一排「⭐ 加朋友／★ 朋友」「🚗 看他的車庫」
//   setGhost 多給 self、peers（朋友最好的秒數：跑完說朋友裡第幾名）；window.beauNetUI.board(板, 'friends'|'all'|'car')＝遊戲裡「🏆 看排行榜」
{
  const BOARDS = ['drag', 'lap', 'hill'], QK = 'beau.lbq', TOP = 20, FR_MAX = 60, FR_SEEN = 'beau.frSeen';
  const TAB_NAME = { drag: '400 公尺', lap: '賽車場一圈', hill: '爬山' };
  const $n = (id) => document.getElementById(id);
  const lsGet = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
  const lsSet = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch { /* 不給存就算了 */ } };
  const lsJson = (k) => { try { const v = JSON.parse(lsGet(k) || 'null'); return v && typeof v === 'object' ? v : {}; } catch { return {}; } };
  const fmt = (b, t) => (b === 'drag' ? t.toFixed(2) : `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`);
  const carName = (k) => { try { return (window.beauGame && window.beauGame.cars()[k]) || String(k).toUpperCase(); } catch { return String(k).toUpperCase(); } };
  const curCar = () => { try { return (window.beauGame && window.beauGame.cur) || 'gc8'; } catch { return 'gc8'; } };
  const C = () => window.beauCloud;
  const G = () => window.beauGame;
  const friends = () => { try { return (G() && G().friends && G().friends()) || {}; } catch { return {}; } };
  const isFr = (u) => { try { return !!(G() && G().isFriend && G().isFriend(u)); } catch { return false; } };
  const okRow = (r) => !!r && typeof r.name === 'string' && typeof r.t === 'number';
  const uid = () => (C() && C().user ? C().user.uid : null);

  // ---- 名字：2–10 個字；不能有髒話、email、網址、電話 ----
  const BAD = ['幹', '操你', '操他', '靠北', '靠杯', '靠腰', '雞掰', '機掰', '雞巴', '白癡', '白痴', '智障', '王八', '去死', '媽的', '他媽', '你媽', '賤', '婊', '屁眼', '肏', '屌',
    'fuck', 'fuk', 'shit', 'bitch', 'dick', 'cunt', 'sex', 'porn', 'nigg', 'damn', 'penis', 'vagina', 'asshole', 'bastard', 'wtf', 'stfu'];
  function nameErr(s) {
    const t = s.trim().replace(/\s+/g, ' ');
    if ([...t].length < 2) return '名字至少要 2 個字。';
    if ([...t].length > 10) return '名字最多 10 個字。';
    if (/@|https?:|www\.|\.(com|net|org|tw)\b/i.test(t)) return '名字裡不要放 email 或網址。';
    if (/\d{6,}/.test(t.replace(/[\s-]/g, ''))) return '名字裡不要放電話號碼。';
    if (!/^[\p{L}\p{N} _\-·.]+$/u.test(t)) return '名字只能用字、數字、空格。';
    const norm = t.toLowerCase().replace(/[\s_\-·.0-9]/g, '');
    if (BAD.some((w) => norm.includes(w))) return '名字裡不能有髒話，換一個吧。';
    return '';
  }

  // ---- 狀態 ----
  let view = null, name = null, nameFor = null, busy = false, tab = 'drag', filt = 'all', rows = [], mine = null, boardKey = '', boardErr = '', boardBusy = false, ghostMsg = '', flushing = false;
  let sel = null, selTap = false, frCache = {}; // 第 99 批：點的那一個人（null＝第一行）、點過了（多一排按鈕）；朋友的成績（板 → { at, rows }）
  const best = {}; // 這次打開以後知道的：雲端上自己的秒數（板 → 秒，null＝沒有）
  const S = (window.__beauNet = { get view() { return view; }, get name() { return name; }, get rows() { return rows; }, get mine() { return mine; }, get queue() { return lsJson(QK); }, get sel() { return selRow()?.uid || null; }, get filt() { return filt; }, uploads: 0, fetches: 0 });

  // ---- 畫面 ----
  const chip = $n('netChip'), dlg = $n('netDlg'), titleEl = $n('netTitle');
  const SECS = { in: $n('nwIn'), name: $n('nwName'), menu: $n('nwMenu'), board: $n('nwBoard') };
  const EXTRA = {}; // world.js 加的畫面：key → { title, paint }
  function paint() {
    if (!chip || !dlg) return;
    chip.hidden = false;
    dlg.hidden = !view;
    if (!view) return;
    for (const [k, el] of Object.entries(SECS)) el.hidden = k !== view;
    titleEl.textContent = EXTRA[view] ? (typeof EXTRA[view].title === 'function' ? EXTRA[view].title() : EXTRA[view].title) : view === 'in' ? '連線' : view === 'name' ? '取一個名字' : view === 'menu' ? '連線' : '🏆 排行榜';
    if (view === 'menu') $n('nwMyName').textContent = name || '';
    if (view === 'board') paintBoard();
    for (const [k, x] of Object.entries(EXTRA)) if (k === view || k === 'menu') x.paint?.();
  }
  const selRow = () => (sel && (rows.find((r) => r.uid === sel) || (mine && mine.uid === sel ? mine : null))) || rows[0] || null;
  function paintBoard() {
    for (const b of $n('nwTabs').children) b.setAttribute('aria-selected', String(b.dataset.b === tab));
    for (const b of $n('nwFilt').children) b.setAttribute('aria-selected', String(b.dataset.f === filt));
    $n('nwFiltCar').replaceChildren('同一台車', Object.assign(document.createElement('small'), { textContent: `（${carName(curCar())}）` }));
    const nb = $n('nwFrNew'); if (nb) nb.hidden = lsGet(FR_SEEN) === '1';
    const list = $n('nwList'), mineEl = $n('nwMine'), me = uid(), cur = selRow();
    list.replaceChildren(); mineEl.replaceChildren();
    const row = (n, r, to = list) => {
      const li = document.createElement('li'), a = document.createElement('span'), w = document.createElement('span'), t = document.createElement('span');
      a.className = 'n'; w.className = 'w'; t.className = 't';
      a.textContent = String(n);
      if (r.uid !== me && isFr(r.uid)) w.append(Object.assign(document.createElement('i'), { className: 'star', textContent: '★ ' }));
      w.append(`${r.name}${r.uid === me ? '（你）' : ''} · ${carName(r.car)}`);
      t.textContent = (cur && cur.uid === r.uid ? '👻 ' : '') + fmt(tab, r.t);
      if (r.uid === me) li.classList.add('me');
      if (cur && cur.uid === r.uid) li.classList.add('sel');
      li.classList.add('tap'); li.title = r.uid === me ? '跟自己的鬼影車跑' : `選${r.name}`;
      li.addEventListener('click', () => { if (sel === r.uid && selTap) return; sel = r.uid; selTap = true; ghostMsg = ''; paintBoard(); }); // 點一個人：下面的按鈕換成他
      li.append(a, w, t); to.append(li);
      if (selTap && cur && cur.uid === r.uid && r.uid !== me) li.append(actsRow(r)); // 草稿第 2 張：那一行下面多一排按鈕（同一個框）
    };
    rows.forEach((r, i) => row(i + 1, r));
    const below = !!mine && !rows.some((r) => r.uid === me); // 不在前 20 名：你那一行放在捲的那一塊下面（一直看得到）
    mineEl.hidden = !below;
    if (below) { const g = document.createElement('li'); g.className = 'gap'; g.textContent = '⋮'; mineEl.append(g); row(mine.rank, mine, mineEl); }
    const empty = $n('nwEmpty'), nFr = Object.keys(friends()).length, onlyMe = filt === 'friends' && rows.length === 1 && rows[0].uid === me;
    empty.hidden = !(boardErr || (!boardBusy && (!rows.length || onlyMe)));
    empty.textContent = boardErr || (filt === 'friends' ? (nFr ? `你的朋友還沒有人跑過${TAB_NAME[tab]}。` : '還沒有朋友。在「大家」點一個人按「⭐ 加朋友」，或在「線上的人」按「☆ 加朋友」。')
      : filt === 'car' ? `還沒有人開 ${carName(curCar())} 跑過。你跑一趟就是第 1 名！` : '還沒有人跑過。你跑一趟就是第 1 名！');
    if (boardBusy && !rows.length) { empty.hidden = false; empty.textContent = '讀取中⋯'; }
    const gb = $n('nwGhost');
    gb.disabled = !cur || busy || !G();
    gb.textContent = !cur ? '👻 跟鬼影車跑' : cur.uid === me ? '👻 跟自己的鬼影車跑' : `👻 跟${cur.name}的鬼影車跑`;
    const gm = $n('nwGhostMsg'); gm.hidden = !ghostMsg; gm.textContent = ghostMsg;
    $n('nwPickNote').hidden = !(filt === 'friends' && rows.length > 1); // 草稿第 1 張：朋友那一頁（點一個人，下面的按鈕就換成他）
    $n('nwBoardNote').textContent = filt === 'friends' ? '朋友＝你按 ⭐ 加的人，還有跟你一起比過賽的人。朋友名單只有你看得到，他也不會收到通知。'
      : '點誰都可以跟他的鬼影車跑，也可以點自己，跟自己最快的那一趟比。點別人還可以 ⭐ 加朋友、🚗 看他的車庫。';
  }
  function actsRow(r) { // 點了別人：⭐ 加朋友（★ 朋友＝再按一次拿掉）、🚗 看他的車庫
    const li = document.createElement('div'), on = isFr(r.uid), fb = document.createElement('button');
    li.className = 'acts';
    fb.type = 'button'; fb.className = on ? 'fr on' : 'fr'; fb.textContent = on ? '★ 朋友' : '⭐ 加朋友'; fb.setAttribute('aria-pressed', String(on));
    fb.title = on ? `${r.name}是朋友（再按一次拿掉）` : `加${r.name}當朋友`;
    fb.addEventListener('click', (e) => { e.stopPropagation(); toggleFriend(r); });
    li.append(fb);
    if (window.beauRoom) { const vb = document.createElement('button'); vb.type = 'button'; vb.textContent = '🚗 看他的車庫'; vb.title = `看${r.name}的車庫`; vb.addEventListener('click', (e) => { e.stopPropagation(); window.beauRoom.visit(r.uid, r.name); }); li.append(vb); }
    return li;
  }
  function toggleFriend(r) {
    const on = isFr(r.uid), ok = !!(G() && G().setFriend && G().setFriend(r.uid, on ? null : r.name));
    if (!ok) { ghostMsg = '朋友太多了（最多 200 個），先拿掉一些。'; paint(); return; }
    ghostMsg = on ? `${r.name}不是朋友了。` : `${r.name}變成朋友了！在「朋友」那一頁看得到他。`;
    if (on && filt === 'friends') { rows = rows.filter((x) => x.uid !== r.uid); sel = null; selTap = false; }
    paint();
  }
  const close = () => { view = null; paint(); };
  async function open() {
    if (!C()) return;
    ghostMsg = '';
    if (!uid()) { view = 'in'; $n('nwInErr').hidden = true; paint(); return; }
    view = 'menu'; paint();
    await ensureName();
    if (!name && view === 'menu') { view = 'name'; paint(); $n('nwNameIn').value = ''; }
  }
  async function ensureName() {
    const u = uid(); if (!u) return null;
    if (nameFor === u && name) return name;
    const cached = lsGet('beau.name.' + u);
    if (cached) { name = cached; nameFor = u; paint(); return name; }
    try { const be = await C().backend(); const n = await be.nameGet(u); if (n && uid() === u) { name = n; nameFor = u; lsSet('beau.name.' + u, n); paint(); } } catch { /* 沒有網路：之後再問 */ }
    return name;
  }
  async function saveName() {
    const inp = $n('nwNameIn'), errEl = $n('nwNameErr'), v = inp.value.trim().replace(/\s+/g, ' '), e = nameErr(v), u = uid();
    errEl.hidden = !e; errEl.textContent = e;
    if (e || !u || busy) return;
    busy = true; $n('nwNameOk').disabled = true;
    try {
      const be = await C().backend();
      await be.namePut(u, v);
      const old = name;
      name = v; nameFor = u; lsSet('beau.name.' + u, v);
      if (old && old !== v) for (const [b, t] of Object.entries(best)) if (t != null) be.lbName(b, u, v).catch(() => {}); // 改名字：排行榜上的也換
      view = 'menu'; paint();
      flush();
    } catch { errEl.hidden = false; errEl.textContent = '存不進去，有網路再試一次。'; }
    finally { busy = false; $n('nwNameOk').disabled = false; }
  }

  // ---- 排行榜 ----
  async function frFetch(be, key, withMe) { // 第 99 批：朋友（withMe＝和你）在這個板最好的那一筆，照秒數排
    const u = uid(), fr = friends(), ids = Object.keys(fr).filter((x) => x !== u).slice(0, FR_MAX);
    if (withMe && u) ids.unshift(u);
    const got = await Promise.all(ids.map((id) => be.lbGet(key, id).then((d) => (okRow(d) ? { ...d, uid: id } : null), () => undefined)));
    if (got.length && got.every((x) => x === undefined)) throw new Error('朋友的成績讀不到'); // 全部都錯＝雲端壞了
    if (withMe && u && got[0] !== undefined) best[key] = got[0] ? got[0].t : null;
    const rs = got.filter(Boolean).sort((a, b) => a.t - b.t);
    for (const r of rs) if (r.uid !== u && fr[r.uid] && fr[r.uid] !== r.name) G()?.setFriend?.(r.uid, r.name); // 朋友改名字了：記新的
    frCache[key] = { at: Date.now(), rows: rs.filter((r) => r.uid !== u) };
    return rs;
  }
  async function friendTimes(be, b) { // 跑完說「朋友裡第幾名」：朋友（不算你）在這一種（不管哪台車）最好的秒數
    if (!Object.keys(friends()).length) return [];
    const c = frCache[b];
    const rs = c && Date.now() - c.at < 60000 ? c.rows : await frFetch(be, b, false).catch(() => []);
    return rs.filter((r) => r.uid !== uid() && isFr(r.uid)).map((r) => ({ name: r.name, t: r.t }));
  }
  async function loadBoard() {
    const u = uid(); if (!u) return;
    const key = filt === 'car' ? `${tab}-${curCar()}` : tab, bk = `${filt}:${key}`;
    boardKey = bk; boardBusy = true; boardErr = ''; rows = []; mine = null; paint();
    try {
      const be = await C().backend();
      if (filt === 'friends') {
        const rs = await frFetch(be, key, true); S.fetches++;
        if (boardKey !== bk) return;
        rows = rs;
      } else {
        const top = await be.lbTop(key, TOP); S.fetches++;
        if (boardKey !== bk) return;
        rows = top.filter(okRow);
        if (!rows.some((r) => r.uid === u)) {
          const d = await be.lbGet(key, u);
          best[key] = d ? d.t : null;
          if (d && boardKey === bk) mine = { ...d, uid: u, rank: await be.lbRank(key, d.t) };
        } else best[key] = rows.find((r) => r.uid === u).t;
      }
    } catch (e) { if (boardKey === bk) boardErr = '排行榜現在打不開，等一下再試。'; console.warn('排行榜', e); }
    if (boardKey === bk) {
      boardBusy = false;
      if (sel && !rows.some((r) => r.uid === sel) && !(mine && mine.uid === sel)) { sel = null; selTap = false; }
      paint();
    }
  }
  async function raceGhost() {
    const r = selRow(), key = filt === 'car' ? `${tab}-${curCar()}` : tab, b = tab; if (!r || busy) return;
    busy = true; ghostMsg = '鬼影車下載中⋯'; paint();
    try {
      const be = await C().backend();
      const [g, peers] = await Promise.all([be.ghostGet(key, r.uid), friendTimes(be, b)]);
      const self = r.uid === uid(), who = self ? '你自己' : r.name;
      const ok = g && G() && G().setGhost(b, { name: r.name, car: r.car, t: r.t, g, self, peers });
      ghostMsg = ok ? (b === 'hill' ? `${who}的鬼影車準備好了！開到山腳的起點門，往上開過去就一起出發。`
        : b === 'lap' ? `${who}的鬼影車準備好了！去賽車場比賽，每一圈鬼影車都會跟你一起跑。`
        : `${who}的鬼影車準備好了！去 400 公尺直線加速，綠燈一亮就一起出發。`) : '這一趟的鬼影車壞掉了，換一個試試看。';
    } catch { ghostMsg = '下載不了，有網路再試一次。'; }
    busy = false; paint();
  }
  function showBoard(b, f) { // 打開排行榜（連線選單的「🏆 排行榜」、遊戲裡的「🏆 看排行榜」）
    if (BOARDS.includes(b)) tab = b;
    if (['all', 'friends', 'car'].includes(f)) filt = f;
    if (filt === 'friends') lsSet(FR_SEEN, '1');
    view = 'board'; ghostMsg = ''; sel = null; selTap = false; paint(); loadBoard();
  }

  // ---- 上傳：每一種每台車最好的一趟先記在這支手機，登入、有名字才傳 ----
  function okRun(r) {
    return r && BOARDS.includes(r.board) && /^[a-z0-9]{1,10}$/.test(r.car || '') && typeof r.t === 'number' && r.t > 1 && r.t < 900
      && r.g && typeof r.g.d === 'string' && r.g.d.length < 200000 && Number.isInteger(r.g.n) && Array.isArray(r.g.s);
  }
  function onRun(e) {
    const r = e && e.detail; if (!okRun(r)) return;
    const q = lsJson(QK), k = `${r.board}-${r.car}`;
    if (q[k] && q[k].t <= r.t) return;
    q[k] = { board: r.board, car: r.car, t: r.t, g: r.g };
    lsSet(QK, JSON.stringify(q));
    flush();
  }
  async function flush() {
    const u = uid(); if (!u || flushing) return;
    const q = lsJson(QK); if (!Object.keys(q).length) return;
    if (!(await ensureName())) return; // 還沒取名字：先記著（取好名字再傳）
    flushing = true;
    try {
      const be = await C().backend();
      for (const [k, r] of Object.entries(q)) {
        if (uid() !== u) break;
        if (okRun(r)) for (const key of [`${r.board}-${r.car}`, r.board]) {
          if (best[key] === undefined) { const d = await be.lbGet(key, u); best[key] = d ? d.t : null; }
          if (best[key] != null && best[key] <= r.t) continue;
          await be.lbPut(key, u, { name, car: r.car, t: r.t }, { name, car: r.car, t: r.t, hz: r.g.hz, c: r.g.c, n: r.g.n, s: r.g.s, d: r.g.d });
          best[key] = r.t; S.uploads++;
        }
        const now = lsJson(QK); if (now[k] && now[k].t === r.t) { delete now[k]; lsSet(QK, JSON.stringify(now)); }
      }
    } catch (e) { console.warn('排行榜上傳', e); } // 沒有網路：留著，下次再傳
    flushing = false;
    if (view === 'board') loadBoard();
  }

  // world.js 用的：同一個對話框、同一個名字
  window.beauNetUI = {
    add(key, el, o = {}) { SECS[key] = el; EXTRA[key] = o; },
    show(v) { view = v; paint(); },
    close,
    paint,
    get view() { return view; },
    get name() { return name; },
    ensureName,
    askName() { view = 'name'; $n('nwNameIn').value = ''; $n('nwNameErr').hidden = true; paint(); },
    board(b, f) { if (!C() || !chip || !dlg) return false; if (!uid()) { open(); return true; } showBoard(b, f); return true; }, // 第 99 批：遊戲裡「🏆 看排行榜」
  };
  if (chip && dlg) {
    chip.addEventListener('click', open);
    $n('netX').addEventListener('click', close);
    dlg.addEventListener('click', (e) => { if (e.target === dlg) close(); });
    $n('nwLogin').addEventListener('click', async () => {
      const el = $n('nwInErr'); el.hidden = true;
      const err = C() ? await C().login() : '連不到雲端。';
      if (uid()) open(); else if (err) { el.hidden = false; el.textContent = err; }
    });
    $n('nwNameOk').addEventListener('click', saveName);
    $n('nwNameIn').addEventListener('keydown', (e) => { if (e.key === 'Enter') saveName(); });
    $n('nwBoardBtn').addEventListener('click', () => showBoard());
    $n('nwRename').addEventListener('click', () => { view = 'name'; $n('nwNameIn').value = name || ''; $n('nwNameErr').hidden = true; paint(); });
    for (const b of $n('nwTabs').children) b.addEventListener('click', () => { if (tab === b.dataset.b) return; tab = b.dataset.b; ghostMsg = ''; sel = null; selTap = false; loadBoard(); });
    for (const b of $n('nwFilt').children) b.addEventListener('click', () => { if (filt === b.dataset.f) return; filt = b.dataset.f; ghostMsg = ''; sel = null; selTap = false; if (filt === 'friends') lsSet(FR_SEEN, '1'); loadBoard(); });
    window.addEventListener('beau-friends', () => { frCache = {}; if (view === 'board') paint(); }); // 加了、拿掉朋友（這裡或線上的人）：★ 跟著換
    $n('nwGhost').addEventListener('click', raceGhost);
    window.addEventListener('beau-run', onRun);
    window.addEventListener('beau-user', () => { if (!uid()) { name = null; nameFor = null; if (view && view !== 'in') close(); } else { if (view === 'in') open(); flush(); } });
    window.addEventListener('online', flush);
    paint();
  }
}
