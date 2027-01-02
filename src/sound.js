// ---- 引擎聲音：七台車各自的引擎聲，用 Web Audio 即時合成（沒有錄音檔）----
//
// 【API】
//   const audio = createEngineAudio({ volume: 0.9, muted: false });
//     建好也不會出聲：AudioContext 要等 resume() 才建（瀏覽器規定要有使用者手勢）
//   audio.resume()        在點擊／觸控的處理函式裡、任何 await 之前叫（例如「開始比賽」按鈕）：建立或喚醒 AudioContext、
//                         載入合成器。可以叫很多次，回傳 Promise<boolean>（true＝有聲音）
//   audio.setMuted(bool)  靜音；audio.muted 讀現在的狀態；audio.setVolume(0–1) 總音量；audio.mode：'worklet'｜'script'｜'off'
//   const v = audio.voice(key, { gain: 1, pan: 0, parts: [] })
//                         一台車一個聲音。key：gc8 yaris supra gtr p918 sp3 jesko（未列車型沿用舊的預設直六）
//                         parts：裝了哪些引擎零件（車庫的 partsOf(key)）：exhaust、intake／filter、turbo、ecu、cams、
//                         header（GC8 等長頭段）、sc（SP3 機械增壓）、motorF／motorR／battery（918）會改變聲音
//                         同時最多兩個（你＋對手），第三個會把最舊的收掉；resume() 之前建也可以（有聲音以後才開始響）
//   v.set({ rpm, throttle, speed, limit })   每一幀叫（沒變的不用管，只送有變的）
//       rpm      轉速÷紅線 0–1.05（怠速約 0.1–0.14）
//       throttle 油門 0–1（放掉＝引擎煞車：渦輪車洩壓、會放炮的車啪啪響）
//       speed    車速 m/s（可省略；918 前輪電動馬達的聲音跟車速走）
//       limit    斷油轉速÷紅線（預設 1；起跑線上兩段式起步控制給 0.6，轉速頂在那裡「啪啪啪」）
//   v.shift()             升檔那一下：斷油、洩壓閥（渦輪車）、GT-R 的渦輪回流「嘟嘟嘟」、放炮、雙離合的「啵」
//   v.blip()              降檔補油，AV12 和 SUPRA 的自排也會送這個事件。轉速滑上去，不斷油。
//   v.setGain(0–1)  v.setPan(−1–1)  v.dispose()（0.1 秒淡出）  v.alive
//   audio.crash({ strength, glass, pan })   撞車的聲音（damage.js 撞的時候叫）：strength 0–1（多大力：0.1 輕輕擦到、1 高速撞牆），
//                         glass 0–1（有沒有玻璃、燈碎掉：叮叮噹噹）、pan −1–1；金屬擠壓＋悶響、玻璃是合成的（resume() 之後在背景先算好，4 種大小＋玻璃）
//   audio.hiss(level)     水箱漏水的嘶嘶聲（0＝關、1 最大；車況很差的時候 damage.js 叫）
//   audio.skid(level, pitch, dirt)   第 3 批（甩尾）：輪胎叫（drive.js 照甩多少叫：level 0＝淡掉、1 最大；pitch 0–1 高一點低一點；dirt＝泥土、草地：沙沙聲）
//                         雜訊 → 兩個很窄的帶通「吱——」＋一點點顫動；只有一組節點，有變才送（drive.js 一秒最多 20 次）；跟引擎聲同一條總輸出（音量、靜音一樣）
//   audio.dispose()       全部收掉
//   audio.context、audio.input   第 2 批：AudioContext、總輸出的入口（別的聲音接到這裡就跟著音量、靜音；resume() 以前是 null）
//   const h = audio.lift({ gain: 1, max: 20 })   第 2 批：車庫升降機的馬達聲。「喀」開鎖 → 低低的電動馬達嗡嗡聲（一直響到 stop）
//                         h.stop(when)：「喀」落鎖、馬達聲淡掉（when＝AudioContext 的時間，不給＝現在）；h.alive；max 秒還沒 stop 就自己停
//                         跟引擎聲走同一條總輸出（音量、靜音一樣）；不算在「同時最多兩個」裡面
//   沒有聲音可用（舊瀏覽器、被擋、沒權限）時每個函式照樣能叫，只是不出聲；不會丟錯誤。
//
// 【接到賽道（race.src.js）】
//   最上面建一次：const engineAudio = createEngineAudio(); let snd = null;
//   startRace() 的第一行（點擊裡、await 之前）：engineAudio.resume();
//   startRace() 設好 race.me、race.opp 之後：
//     snd?.me.dispose(); snd?.op.dispose();
//     snd = { me: engineAudio.voice(race.me.key, { parts: partsOf(race.me.key) }),
//             op: engineAudio.voice(race.opp.key, { gain: 0.55, pan: -0.25 }) };
//   raceFrame() 裡 stepRacer 算完之後：
//     const feed = (v, c) => v.set({ rpm: c.rpm, speed: c.v, limit: c.go == null ? 0.6 : 1,                   // 起步控制
//       throttle: c.go == null ? (R.phase === 'stage' || R.phase === 'run' ? 1 : 0) : c.fin != null || c.shiftT > 0 ? 0 : 1 });
//     if (snd) { feed(snd.me, me); if (op) feed(snd.op, op); }
//   換檔：shift(c) 回傳不是 null 才是真的換了 → pressGo 裡 if (q) snd?.me.shift()；對手那行改成 if (shift(op)) snd?.op.shift()
//   exitRace()：snd?.me.dispose(); snd?.op.dispose(); snd = null;
//   靜音按鈕：engineAudio.setMuted(!engineAudio.muted)
//   打包：build-app.mjs、build-art.mjs 的檔案清單加上 'sound.js'（只有 export const／export function，其他名字都是 SND_ 開頭）
//
// 【怎麼做的】每一缸照點火順序、在正確的曲軸角度噴一個排氣脈衝（水平對臥四缸不等長頭段兩邊慢一點、聲音不一樣，
// 所以會「咕嚕咕嚕」；直三、直六、平面曲軸 V8、V12 各自的間隔），每次燃燒大小有一點隨機，
// 再經過頭段、排氣管（固定長度的管子＝固定的共鳴，轉速掃過去音色會變）、消音器、管口；
// 加上進氣聲、燃燒的沙沙聲、渦輪（增壓跟著油門和轉速慢慢建立，有遲滯）的哨音和進氣聲、洩壓閥、放炮、918 的馬達聲。
// 合成器在 AudioWorklet 裡跑（用 Blob 網址載入）；不能用的話改用 ScriptProcessor 跑同一份程式。
// 總輸出經過高通、壓縮器、軟削波，不會爆音。

// ---- 合成器本體：一台車一個（這個函式整個被轉成字串放進 AudioWorklet，裡面不能用到外面的東西）----
function SND_core(P, sr, seed) {
  const TAU = 6.283185307179586, K = 32, dtc = K / sr, isr = 1 / sr, OUT = 0.25;
  let rs = seed >>> 0 || 0x2545f491;
  const nz = () => { rs ^= rs << 13; rs ^= rs >>> 17; rs ^= rs << 5; return (rs | 0) * 4.656612873077393e-10; }; // −1..1（控制率用）
  const rnd = () => 0.5 + 0.5 * nz();
  const gs = () => nz() + nz() + nz(); // 約常態，標準差 1
  const cl = (x, a, b) => (x < a ? a : x > b ? b : x);
  const kc = (tau) => 1 - Math.exp(-dtc / tau); // 控制率（每 32 個取樣）的平滑係數
  const op = (hz) => 1 - Math.exp((-TAU * Math.min(hz, sr * 0.45)) / sr); // 一階低通係數
  // 二階濾波器：t＝0 低通、1 高通、2 帶通、3 峰值
  function sbq(o, t, f, q, db) {
    const w = (TAU * Math.min(f, sr * 0.45)) / sr, cs = Math.cos(w), al = Math.sin(w) / (2 * q);
    let b0, b1, b2, a0 = 1 + al, a2 = 1 - al;
    const a1 = -2 * cs;
    if (t === 0) { b1 = 1 - cs; b0 = b2 = b1 / 2; }
    else if (t === 1) { b1 = -1 - cs; b0 = b2 = -b1 / 2; }
    else if (t === 2) { b0 = al; b1 = 0; b2 = -al; }
    else { const A = Math.pow(10, db / 40); b0 = 1 + al * A; b1 = a1; b2 = 1 - al * A; a0 = 1 + al / A; a2 = 1 - al / A; }
    o.b0 = b0 / a0; o.b1 = b1 / a0; o.b2 = b2 / a0; o.a1 = a1 / a0; o.a2 = a2 / a0;
    return o;
  }
  const bq = (t, f, q, db) => sbq({ b0: 1, b1: 0, b2: 0, a1: 0, a2: 0, z1: 0, z2: 0 }, t, f, q, db);
  // 管子：延遲 ms、回授（開口端反射是負的）、回授裡的低通（管壁吸掉高頻）
  const cb = (g) => { const D = Math.max(2, Math.round((g.ms * sr) / 1000)); return { b: new Float32Array(D), i: 0, D, fb: g.fb, c: op(g.lp), s: 0 }; };
  const dly = (ms) => ({ b: new Float32Array(Math.max(1, Math.round((ms * sr) / 1000))), i: 0 });

  // ---- 每一缸（照點火順序）----
  const N = P.fire.length, W = P.width, iW = 1 / W;
  const fire = new Float64Array(N), st = new Float64Array(N), amp = new Float64Array(N), rr = new Float64Array(N);
  const rI = new Float64Array(N), dI = new Float64Array(N), sh = new Float64Array(N), ca = new Float64Array(N);
  const bank = new Uint8Array(N), on = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    bank[i] = P.bank[i] ? 1 : 0; fire[i] = P.fire[i] + (bank[i] ? P.uel || 0 : 0); st[i] = fire[i];
    ca[i] = (P.cylAmp && P.cylAmp[i]) || 1; rr[i] = 0.3; rI[i] = 1 / 0.3; dI[i] = 1 / 0.7;
  }
  // ---- 排氣：頭段（一邊或兩邊）→ 集合 → 排氣管兩段 → 渦輪 → 消音器 → 管口 ----
  const G = P.grp, H0 = cb(G[0]), H1 = G[1] ? cb(G[1]) : null, D1 = G[1] && G[1].pre > 0 ? dly(G[1].pre) : null;
  const g0 = G[0].gain, uHi = P.uelHi ?? P.uel ?? 0, g1Lo = G[1] ? G[1].gain : 0, g1Hi = G[1] ? G[1].gainHi ?? G[1].gain : 0;
  let g1 = g1Lo;
  const P1 = cb(P.pipe[0]), P2 = P.pipe[1] ? cb(P.pipe[1]) : null;
  const mLP = bq(0, P.lp, 0.75), eq = (P.eq || []).map((e) => bq(3, e[0], e[1], e[2]));
  const Q0 = eq[0] || null, Q1 = eq[1] || null, Q2 = eq[2] || null;
  const hpC = op(P.hp), rHP = bq(1, P.raspHz, 0.7), drive = P.drive, exh = P.exh;
  const fhC = op(220), flC = op(P.flowLP); // 排氣流動噪音：高通＋低通
  // 進氣
  const I = P.intake, iBP1 = bq(2, I.f, I.q), iBP2 = bq(2, I.f2, I.q2), ihC = op(2500), iPh = N / 720, iTone = I.tone, iMix = I.mix2;
  // 渦輪、洩壓閥、回流（flutter）
  const T = P.turbo, tw = !!(T && T.n > 1), bvHiss = T ? T.hiss : 0;
  const sequential = T && T.sequential;
  let spool2 = 0, join = 0;
  const wBP = bq(2, 3000, 5), whBP = bq(2, 1200, 0.7), bvBP = bq(2, 2500, 1.2), flBP = bq(2, 1100, 1.3), flLP = bq(0, 500, 0.8);
  // 放炮、馬達、機械增壓
  const PP = P.pops, pHP = bq(1, 1500, 0.7), M = P.motor, SC = P.sc;
  const MX = P.mix || {}, mxE = MX.exh ?? 1, mxI = MX.intake ?? 1, mxT = MX.turbo ?? 1, mxB = MX.bov ?? 1, mxM = MX.motor ?? 1, mxP = MX.pops ?? 1;
  const crackL = PP.crack * mxP;

  // ---- 每個取樣都會改的狀態放在 Float64Array：閉包裡的小數每寫一次就要配置記憶體（V8），慢十倍 ----
  const Z = new Float64Array(32), NB = new Float32Array(K * 8);
  const PH = 0, DP = 1, IP = 2, RH = 3, CX = 4, CY = 5, DX = 6, DY = 7, TD = 8, IH = 9, BS = 10, WC = 11, WS = 12, WC2 = 13, WS2 = 14;
  const MC = 15, MS = 16, RC = 17, RS = 18, SCC = 19, SCS = 20, PE = 21, BT = 22, BE = 23, FP = 24, FE = 25, FL = 26, FH = 27, TZ = 28;
  Z[WC] = Z[WC2] = Z[MC] = Z[RC] = Z[SCC] = 1; Z[DP] = (6 * P.idle * P.red) / sr;
  let rq = (seed ^ 0x5bd1e995) | 0 || 1;
  // ---- 控制率的狀態 ----
  let tR = P.idle, tT = 0, tS = -1, tL = 1, tG = 1, dead = false, t = 0, ctlN = 0;
  let r1 = P.idle, r2 = P.idle, rn = P.idle, thr = 0, spd = 0, gE = 0, wn = 0, aw = 0, ddph = 0, ld = 0, fuelCut = false, cutT = 0, limOn = false, limP = 0;
  let aF = 0, aM = 0, aO = 0, vr = 0, rF = 0.3, sF = 0.3, jit = 0, raspA = 0, flowA = 0, iA = 0, hsA = 0, gI = 1;
  let sp = 0, bst = 0, wA = 0, wNz = 0, whA = 0, tdC = 1, wcw = 1, wsw = 0, wcw2 = 1, wsw2 = 0;
  let bvA = 0, bvK = 0, bvAt = -9, flA = 0, flT = 0, flK = 0, flInc = 0, pK = 0;
  let popSeq = 0, popRate = 0, thrPk = 0, liftArm = false, pqN = 0, ovr = 0; // ovr：第 79 批 放油門的聲浪（0–1）
  const pq = new Float64Array(3 * 12); // 排好的放炮：[幾秒後, 大小, 長度]
  let mcw = 1, msw = 0, mA = 0, mrcw = 1, mrsw = 0, mrA = 0, sccw = 1, scsw = 0, scA = 0;
  const sm = P.smooth || 0.01, kR = kc(sm), kTu = kc(0.025), kTd = kc(0.04), kSp = kc(0.06), kG = kc(0.012), kWn = kc(0.3), kAw = kc(0.15), kOvU = kc(0.18), kOvD = kc(0.05); // 第 79 批：放油門的聲浪 0.18 秒起來（先讓油門那一下掉下去）、踩油門 0.05 秒收掉
  const kBu = kc(0.12), kBd = kc(0.045);
  const box = P.gearSound;
  const kRg = kc(box ? box.glide : 0.04); let glT = 0;
  // 由原本的逐缸壓力脈衝激發進氣共鳴。音高跟曲軸走，管長決定哪些泛音會冒出來。
  const mouth = box && bq(2, box.mouth, 1.8);
  const caseLow = box && bq(2, box.knock, 2.1), caseHigh = box && bq(2, box.click, 1.5);
  let upAge = 1, downAge = 1, strength = 0, bite = 0, matched = 0, valve = 0;
  const kValve = kc(0.045);
  const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
  // 第 97 批（Nick 2026-11-17「AV12 低轉速時聲浪要低沉越高轉越高亢越大聲」）：P.tone＝跟著轉速變的音色、音量（AV12 和 SUPRA）：
  //   一階低通分成低（×bass）、高（×treb）兩半再加回來：低轉低通 f[0]、低的多、高的少（低沉）→ 高轉 f[1]、高的多（高亢）；
  //   lev＝[[轉速, dB]…] 照轉速補的音量（量出來的：排氣管的共鳴讓某些轉速比較小聲，補成越高轉越大聲）
  const TN = P.tone || null; let tnC = 0, tnB = 1, tnK = 1, tnG = 1;
  function tnLev(r) { const L = TN.lev; if (!L || !L.length) return 0; if (r <= L[0][0]) return L[0][1]; for (let i = 1; i < L.length; i++) if (r <= L[i][0]) { const a = L[i - 1], b = L[i]; return a[1] + (b[1] - a[1]) * (r - a[0]) / (b[0] - a[0]); } return L[L.length - 1][1]; }

  function qpop(dt, lvl, dur) {
    if (pqN >= 12) return;
    pq[pqN * 3] = dt; pq[pqN * 3 + 1] = lvl; pq[pqN * 3 + 2] = dur; pqN++;
  }
  function pop(lvl, dur) { // 碰：一小段雜訊灌進排氣管，讓管子的共鳴決定聲音
    const a = lvl * 2 * (0.5 + 0.5 * Math.min(rn, 1));
    if (a > Z[PE]) { Z[PE] = a; pK = Math.exp(-isr / dur); }
  }
  function blow(b) { // 放油門：洩壓閥（大氣式「噗嘶」、回流式「呼」）或渦輪回流「嘟嘟嘟」
    if (!T || b < 0.06 || t - bvAt < 0.3) return;
    bvAt = t;
    if (T.bov === 'flutter') { flA = 1; Z[FE] = b * T.bovLvl; flT = 0; Z[FP] = 0; flK = Math.exp(-isr / T.bovDur); flInc = 20 * isr; }
    else { bvA = b * T.bovLvl; Z[BT] = 0; Z[BE] = 0; bvK = Math.exp(-isr / T.bovDur); sbq(bvBP, 2, T.bovF[0], T.bovQ); }
  }
  function doShift() {
    cutT = P.cut;
    if (box) {
      // 升檔先卸載。快換的單離合在高負載下縮短斷油，直六手排留較長的空檔。
      strength = (0.23 + 0.77 * thr) * cl(rn * 1.25, 0.15, 1);
      cutT -= box.faster * strength;
      bite = cutT;
      upAge = 0; downAge = 1; glT = matched = 0;
      liftArm = false; popSeq = pqN = 0;
      blow(bst);
      if (strength > 0.48 && rnd() < PP.shift * strength)
        qpop(0.012, PP.lvl * strength * 0.62, 0.0036);
      return;
    }
    blow(bst);
    if (PP.shift > 0 && rn > 0.45 && rnd() < PP.shift) {
      let n = 1 + ((rnd() * 2.2 * PP.shift) | 0);
      while (n-- > 0) qpop(0.008 + rnd() * (P.cut + 0.05), PP.lvl * (0.6 + 0.5 * rnd()), 0.0025);
    }
    if (P.dct && rn > 0.4) qpop(0.006, PP.burp, 0.009); // 雙離合升檔的「啵」
  }
  // 第 97 批（Nick 2026-11-17「降檔聲稍微不要那麼頓挫」）：手排降檔接上那一下：以前用 doShift（斷油一段＝聲音斷掉、洩壓、放炮一串）；
  //   現在不斷油、不洩壓，轉速滑上去（glT），補完油才零星一兩聲小小的「啵」
  function doBlip() {
    glT = box ? box.attack + box.release : 0.18;
    if (box) {
      // 快速連降時換掉前一次的尾音，不堆疊補油或延遲放炮。
      downAge = 0; upAge = 1; cutT = popSeq = pqN = 0; liftArm = false;
      return;
    }
    if (PP.shift > 0 && rnd() < 0.6 * PP.shift) {
      let n = 1 + ((rnd() * 1.2 * PP.shift) | 0);
      while (n-- > 0) qpop(0.22 + rnd() * 0.3, PP.lvl * (0.3 + 0.25 * rnd()), 0.002);
    }
  }
  // 一缸開始排氣：這次有沒有燒、燒多大
  function ev(i) {
    let f = !(cutT > 0 || fuelCut);
    if (f && limOn && rnd() < limP) {
      f = false;
      if (PP.als > 0 && rnd() < PP.als * 0.3) qpop(0.004 + 0.012 * rnd(), PP.lvl * 0.7 * (0.5 + 0.5 * rnd()), 0.0025);
    }
    if (f) { amp[i] = aF * ca[i] * (1 + vr * gs()); rr[i] = rF; sh[i] = sF; }
    else if (fuelCut && cutT <= 0 && aO > aM) { amp[i] = aO * ca[i] * (1 + 0.35 * gs()); rr[i] = 0.3; sh[i] = 0.35; } // 第 79 批：斷油的時候排氣管還是「轟轟」（放油門的聲浪）
    else {
      amp[i] = aM * ca[i] * (1 + 0.2 * gs()); rr[i] = 0.4; sh[i] = 0;
      if (!box && cutT > 0 && PP.shift > 0 && rnd() < 0.1 * PP.shift) qpop(0.003 + 0.01 * rnd(), PP.lvl * 0.45 * (0.5 + rnd()), 0.002);
    }
    if (amp[i] < 0) amp[i] = 0;
    rI[i] = 1 / rr[i]; dI[i] = 1 / (1 - rr[i]);
  }
  // 控制率（每 32 個取樣）：平滑、負載、渦輪、放炮、濾波器
  function ctl() {
    t += dtc;
    gE += (tG - gE) * kG;
    if (tG < 0.5 && gE < 1e-4) dead = true;
    const kr = glT > 0 ? kRg : kR; if (glT > 0) glT -= dtc;
    let pedal = tT, target = tR;
    if (box) {
      if (upAge < 1) upAge += dtc;
      if (downAge < 1) downAge += dtc;
      // 降檔時以平滑包絡開節氣門。補油略超過接合轉速再落回，實際檔位和車速仍由遊戲決定。
      const pulse = glT > 0 ? ease(downAge / box.attack) * (1 - ease((downAge - box.attack) / box.release)) : 0;
      matched = pulse * cl(0.26 + tR, 0.3, 1);
      pedal = Math.max(pedal, matched);
      target += Math.min(Math.max(0, 1 - tR), matched * box.flare);
      if (cutT > 0) pedal = 0;
    }
    r1 += (target - r1) * kr; r2 += (r1 - r2) * kr;
    thr += (pedal - thr) * (pedal > thr ? kTu : kTd);
    if (tS >= 0) spd += (tS - spd) * kSp;
    const idl = cl((0.26 - r2) * 10, 0, 1); // 1＝怠速附近
    wn += (1.7 * nz() - wn) * kWn;
    aw += (1.7 * nz() - aw) * kAw;
    rn = r2 * (1 + P.wob * idl * (0.6 * Math.sin(TAU * 0.83 * t) + 0.4 * wn)); // 怠速會游動一點
    ddph = ((6 * rn * P.red) / sr - Z[DP]) / K; // 每個取樣走幾度曲軸
    ld = Math.max(thr, 0.3 * cl((0.24 - rn) * 10, 0, 1)); // 怠速也要一點油
    if (uHi !== (P.uel || 0) || g1Hi !== g1Lo) { // 不等長頭段：怠速「咕嚕」最明顯，高轉重負載兩邊比較接近
      const k = cl((rn - 0.18) * 2, 0, 1) * (0.4 + 0.6 * ld), u = (P.uel || 0) + (uHi - (P.uel || 0)) * k;
      g1 = g1Lo + (g1Hi - g1Lo) * k;
      for (let i = 0; i < N; i++) if (bank[i]) fire[i] = P.fire[i] + u;
    }
    fuelCut = pedal < 0.04 && thr < 0.08 && rn > 0.22; // 引擎煞車：斷油
    if (cutT > 0) cutT -= dtc;
    limOn = tT > 0.5 && rn >= tL - 0.004;
    limP = 0.15 + 0.75 * cl((rn - tL + 0.004) * 50, 0, 1);
    // 第 79 批（Nick「油門放開後的聲浪要大一點」）：放油門（引擎煞車、斷油）排氣還是很大聲，轉速越高越大（以前跟著負載掉到 0.18，比怠速還小聲）
    const ovT = pedal < 0.15 && !(box && cutT > 0) ? P.over * (0.7 + 0.3 * cl((rn - 0.2) / 0.55, 0, 1)) * cl((rn - 0.14) * 12, 0, 1) : 0;
    ovr += (ovT - ovr) * (ovT > ovr ? kOvU : kOvD);
    const ldA = Math.max(ld, ovr);
    const aR = 0.28 + 0.72 * Math.min(rn, 1.05);
    aF = aR * (0.18 + 0.82 * Math.pow(ldA, 0.7)) * (1 + P.wander * aw); aM = aR * 0.09; aO = aR * (0.09 + (0.36 + 0.34 * (1 - cl((rn - 0.2) / 0.5, 0, 1))) * Math.pow(ovr, 0.8)); // 低轉的時候脈衝比較疏，每一下大一點（不然比怠速還小聲）
    const shp = Math.max(ld, 0.6 * idl, 0.55 * ovr); // 怠速的排氣脈衝也滿尖的（汽缸裡還有壓力），聽得到「噗噗」
    rF = 0.32 + (P.rise - 0.32) * shp; sF = 0.1 + (P.decay - 0.1) * shp;
    gI = 1 + (P.idleGain - 1) * idl;
    if (TN) { const u = cl((rn - TN.r[0]) / (TN.r[1] - TN.r[0]), 0, 1), w = u * u * (3 - 2 * u);
      tnC = op(TN.f[0] * Math.pow(TN.f[1] / TN.f[0], w)); tnB = TN.bass[0] + (TN.bass[1] - TN.bass[0]) * w; tnK = TN.treb[0] + (TN.treb[1] - TN.treb[0]) * w;
      tnK *= 0.42 + 0.58 * thr; // 排氣閥跟著平滑過的油門開，收油後高音先退
      tnG = Math.pow(10, tnLev(rn) / 20);
    }
    vr = P.vari * (1 + 1.2 * idl); jit = P.jit * (1 + idl);
    raspA = P.rasp * (0.2 + 0.8 * ldA) * (fuelCut ? 0.6 : 1);
    flowA = P.flow * (0.12 + 0.88 * ldA) * (0.15 + 0.85 * Math.min(rn, 1)) * (fuelCut ? 0.75 : 1);
    iA = I.lvl * (0.12 + 0.88 * thr) * (0.25 + 0.75 * rn) * (fuelCut ? 0.6 : 1);
    hsA = I.hiss * (0.1 + 0.9 * thr) * rn;
    if (box) {
      valve += (ease((rn - box.open) / 0.3) * thr - valve) * kValve;
      iA *= (0.68 + 0.32 * valve + 0.45 * matched);
    }
    // 放油門
    thrPk = Math.max(thrPk - dtc * 2.5, tT);
    if (box && (upAge < bite || downAge < box.attack + box.release)) liftArm = false;
    else if (tT > 0.5) liftArm = true;
    else if (liftArm && tT < 0.15) {
      liftArm = false;
      if (thrPk > 0.45) { blow(bst); if (PP.lift > 0 && rn > 0.4) { popSeq = PP.dur; popRate = PP.rate * PP.lift; } }
    }
    if (fuelCut && (!box || cutT <= 0) && P.burble > 0 && rn > 0.35 && rnd() < P.burble * (rn - 0.3) * dtc) pop(PP.lvl * (0.18 + 0.3 * rnd()), 0.001 + 0.002 * rnd()); // 第 79 批：放油門排氣管裡「啵啵」的小爆（聲浪）
    if (popSeq > 0) {
      popSeq -= dtc;
      if (tT < 0.15 && rn > 0.3 && rnd() < popRate * dtc * Math.min(1, (2 * popSeq) / PP.dur)) pop(PP.lvl * (0.35 + 0.75 * rnd()), 0.0015 + 0.003 * rnd());
    }
    for (let q = 0; q < pqN;) {
      if ((pq[q * 3] -= dtc) <= 0) {
        pop(pq[q * 3 + 1], pq[q * 3 + 2]); pqN--;
        pq[q * 3] = pq[pqN * 3]; pq[q * 3 + 1] = pq[pqN * 3 + 1]; pq[q * 3 + 2] = pq[pqN * 3 + 2];
      } else q++;
    }
    // 渦輪：增壓跟著油門、轉速慢慢上來（遲滯），放油門慢慢轉慢；哨音高低跟著渦輪轉速（增壓×流量）
    if (T) {
      const u = cl((rn - T.on[0]) / (T.on[1] - T.on[0]), 0, 1), tg = tT > 0.1 && !(box && cutT > 0) ? u * u * (3 - 2 * u) * (0.2 + 0.8 * thr) : 0.03 * rn;
      sp += (tg - sp) * (tg > sp ? dtc / T.up : dtc / T.down);
      // 2JZ-GTE 的二號機先由排氣預轉，再隨一號機壓力、負載和轉速漸進接通。
      if (sequential) {
        const pre = ease((rn - 0.36) / 0.23) * ease((sp - 0.2) / 0.5) * thr;
        spool2 += (pre - spool2) * dtc / (pre > spool2 ? 0.19 : 0.6);
        const open = ease((rn - 0.48) / 0.14) * ease((spool2 - 0.21) / 0.46) * ease((thr - 0.29) / 0.38);
        join += (open - join) * dtc / (open > join ? 0.084 : 0.047);
      }
      const pb = thr > 0.3 && !(box && cutT > 0) ? sp * (sequential ? 0.68 + 0.32 * join : 1) : 0;
      bst += (pb - bst) * (pb > bst ? kBu : kBd);
      const fw = T.w[0] + (T.w[1] - T.w[0]) * sp * (0.45 + 0.55 * Math.min(rn, 1)), w = (TAU * fw) / sr;
      wcw = Math.cos(w); wsw = Math.sin(w);
      let m = 1.5 - 0.5 * (Z[WC] * Z[WC] + Z[WS] * Z[WS]); Z[WC] *= m; Z[WS] *= m;
      if (tw) {
        const w2 = w * (sequential ? 0.61 + 0.402 * spool2 : 1.0065);
        wcw2 = Math.cos(w2); wsw2 = Math.sin(w2);
        m = 1.5 - 0.5 * (Z[WC2] * Z[WC2] + Z[WS2] * Z[WS2]); Z[WC2] *= m; Z[WS2] *= m;
      }
      const lv = sp * Math.sqrt(sp) * (0.25 + 0.75 * thr) * T.whistle;
      wA = 0.16 * lv; wNz = 1.1 * lv;
      sbq(wBP, 2, fw, 6);
      whA = T.whoosh * 0.9 * sp * (0.15 + 0.85 * thr) * (0.3 + 0.7 * rn);
      if (sequential) { wNz *= 0.65 + 0.35 * join; whA *= 0.58 + 0.42 * join; }
      sbq(whBP, 2, 600 + 1700 * sp, 0.7);
      tdC = op(9000 * (1 - T.damp * (0.3 + 0.7 * bst)));
      if (bvA > 0) sbq(bvBP, 2, T.bovF[1] + (T.bovF[0] - T.bovF[1]) * Math.exp(-Z[BT] / 0.12), T.bovQ);
      if (flA > 0) { flT += dtc; flInc = (9 + 11 * Math.exp(-flT / 0.25)) * isr; }
    }
    if (M) { // 918：前馬達跟車速、後馬達（接在引擎上）跟轉速
      const v = tS >= 0 ? spd : 0, w = (TAU * (M.f0 + M.k * v)) / sr, w2 = (TAU * rn * P.red * M.order) / 60 / sr;
      mcw = Math.cos(w); msw = Math.sin(w);
      let m = 1.5 - 0.5 * (Z[MC] * Z[MC] + Z[MS] * Z[MS]); Z[MC] *= m; Z[MS] *= m;
      mA = M.lvl * cl(v / 3, 0, 1) * (thr > 0.1 ? 0.35 + 0.65 * thr : 0.3);
      mrcw = Math.cos(w2); mrsw = Math.sin(w2);
      m = 1.5 - 0.5 * (Z[RC] * Z[RC] + Z[RS] * Z[RS]); Z[RC] *= m; Z[RS] *= m;
      mrA = M.lvlR * thr * cl(rn * 3, 0, 1);
    }
    if (SC) { // 機械增壓器的齒輪聲
      const w = (TAU * rn * P.red * SC.order) / 60 / sr;
      sccw = Math.cos(w); scsw = Math.sin(w);
      const m = 1.5 - 0.5 * (Z[SCC] * Z[SCC] + Z[SCS] * Z[SCS]); Z[SCC] *= m; Z[SCS] *= m;
      scA = SC.lvl * rn * (0.3 + 0.7 * thr);
    }
  }

  // ---- 一段一段算（每段最多 32 個取樣）：每一級是一個緊湊的迴圈，狀態放區域變數，不在每個取樣呼叫函式 ----
  const A0 = new Float64Array(K), A1 = new Float64Array(K), E0 = new Float64Array(K), E1 = new Float64Array(K), PS = new Float64Array(K);
  const DPS = new Float64Array(K), C = new Float64Array(K), Y = new Float64Array(K), U = new Float64Array(K), V = new Float64Array(K);
  function bqb(o, x, y, m) { // 二階濾波器，一整段
    const b0 = o.b0, b1 = o.b1, b2 = o.b2, a1 = o.a1, a2 = o.a2;
    let z1 = o.z1, z2 = o.z2;
    for (let j = 0; j < m; j++) { const v = x[j], w = b0 * v + z1; z1 = b1 * v - a1 * w + z2; z2 = b2 * v - a2 * w; y[j] = w; }
    o.z1 = z1; o.z2 = z2;
  }
  function cbb(o, x, m) { // 管子（梳狀），一整段，就地
    const b = o.b, D = o.D, fb = o.fb, c = o.c;
    let i = o.i, s = o.s;
    for (let j = 0; j < m; j++) { s += c * (b[i] - s); const v = x[j] + fb * s; b[i] = v; x[j] = v; if (++i >= D) i = 0; }
    o.i = i; o.s = s;
  }
  function dlb(o, x, m) { // 純延遲，就地
    const b = o.b, D = b.length;
    let i = o.i;
    for (let j = 0; j < m; j++) { const v = b[i]; b[i] = x[j]; x[j] = v; if (++i >= D) i = 0; }
    o.i = i;
  }
  const clr = (o) => { o.z1 = o.z2 = 0; };
  function render(out, n) {
    let s = 0;
    while (s < n) {
      if (ctlN <= 0) { ctl(); ctlN = K; }
      const m = Math.min(ctlN, n - s);
      // 雜訊（xorshift），這一段先算好
      let q = rq;
      for (let j = 0, e = m * 8; j < e; j++) { q ^= q << 13; q ^= q >>> 17; q ^= q << 5; NB[j] = q * 4.656612873077393e-10; }
      rq = q;
      // 1. 排氣脈衝：每一缸在自己的點火角度開始，寬度照曲軸角度（轉越快越短）
      {
        let ph = Z[PH], dp = Z[DP];
        const dd = ddph, jt = jit;
        for (let j = 0; j < m; j++) {
          dp += dd; ph += dp; if (ph >= 720) ph -= 720;
          let a0 = 0, a1 = 0, e0 = 0, e1 = 0;
          for (let i = 0; i < N; i++) {
            let a = ph - st[i]; if (a < 0) a += 720;
            if (a < W) {
              if (on[i] === 0) { if (a > 45) continue; on[i] = 1; ev(i); }
              const x = a * iW, r = rr[i];
              let y;
              if (x < r) { const u = x * rI[i]; y = u * u * (3 - 2 * u); }
              else { const d = 1 - (x - r) * dI[i], d2 = d * d; y = d2 * (1 - sh[i] + sh[i] * d2); }
              const v = amp[i] * y;
              if (bank[i] === 0) { a0 += v; e0 += v * y; } else { a1 += v; e1 += v * y; }
            } else if (on[i] === 1) { on[i] = 0; st[i] = fire[i] + jt * NB[j * 8 + 7]; }
          }
          A0[j] = a0; A1[j] = a1; E0[j] = e0; E1[j] = e1; PS[j] = a0 + a1; DPS[j] = dp;
        }
        Z[PH] = ph; Z[DP] = dp;
      }
      // 2. 燃燒的沙沙聲（高通雜訊，跟著脈衝）
      for (let j = 0; j < m; j++) U[j] = NB[j * 8];
      bqb(rHP, U, U, m);
      { const ra = raspA; for (let j = 0; j < m; j++) { const r = U[j] * ra; A0[j] += r * E0[j]; A1[j] += r * E1[j]; } }
      // 3. 頭段
      cbb(H0, A0, m);
      if (H1) { if (D1) dlb(D1, A1, m); cbb(H1, A1, m); }
      // 4. 集合：兩邊加起來＋排氣流動的噪音＋放炮，去直流
      let pop1 = false;
      {
        let fh = Z[FH], fl = Z[FL], pe = Z[PE], cx = Z[CX], cy = Z[CY];
        const fa = flowA, pk = pK;
        for (let j = 0; j < m; j++) {
          let c = A0[j] * g0 + A1[j] * g1;
          const fx = NB[j * 8 + 1] * (0.25 + PS[j]) * fa;
          fh += fhC * (fx - fh); fl += flC * (fx - fh - fl); c += fl;
          if (pe > 1e-5) { const x = pe * (0.55 * NB[j * 8 + 2] + 0.45); pe *= pk; c += x * mxP; V[j] = x; pop1 = true; } else V[j] = 0;
          cy = c - cx + 0.997 * cy; cx = c; C[j] = cy;
        }
        Z[FH] = fh; Z[FL] = fl; Z[PE] = pe; Z[CX] = cx; Z[CY] = cy;
      }
      if (pop1) { bqb(pHP, V, V, m); for (let j = 0; j < m; j++) Y[j] = V[j] * crackL; }
      else { clr(pHP); for (let j = 0; j < m; j++) Y[j] = 0; }
      // 5. 排氣管、渦輪、消音器、共鳴、管口（高通）、失真
      cbb(P1, C, m); if (P2) cbb(P2, C, m);
      if (T) { let td = Z[TD]; const k = tdC; for (let j = 0; j < m; j++) { td += k * (C[j] - td); C[j] = td; } Z[TD] = td; }
      bqb(mLP, C, C, m);
      if (Q0) bqb(Q0, C, C, m);
      if (Q1) bqb(Q1, C, C, m);
      if (Q2) bqb(Q2, C, C, m);
      {
        let rh = Z[RH];
        for (let j = 0; j < m; j++) {
          const c = C[j]; rh += hpC * (c - rh);
          let x = (c - rh) * drive;
          x = x < -3 ? -1 : x > 3 ? 1 : (x * (27 + x * x)) / (27 + 9 * x * x);
          Y[j] += x * exh * mxE;
        }
        Z[RH] = rh;
      }
      if (box) {
        const g = box.ring * (0.13 + 0.87 * valve + 0.45 * matched) * mxI;
        for (let j = 0; j < m; j++) U[j] = E0[j] + E1[j];
        bqb(mouth, U, U, m);
        for (let j = 0; j < m; j++) Y[j] += U[j] * g;
      }
      // 6. 進氣：跟著每一缸吸氣起伏的雜訊＋一點點音調；嘶嘶聲
      {
        let ip = Z[IP];
        const ia = iA;
        for (let j = 0; j < m; j++) {
          ip += DPS[j] * iPh; if (ip >= 1) ip -= 1;
          const e = 4 * ip * (1 - ip), e2 = e * e, n2 = NB[j * 8 + 3];
          U[j] = n2 * (0.3 + 0.7 * e2) + iTone * (e - 0.667); V[j] = n2 * e2;
        }
        Z[IP] = ip;
        if (ia > 1e-5) {
          bqb(iBP1, U, U, m); bqb(iBP2, V, V, m);
          for (let j = 0; j < m; j++) Y[j] += (U[j] + iMix * V[j]) * ia * mxI;
        }
        if (hsA > 1e-5) {
          let ih = Z[IH];
          const ha = hsA;
          for (let j = 0; j < m; j++) { const n3 = NB[j * 8 + 4]; ih += ihC * (n3 - ih); Y[j] += (n3 - ih) * ha * mxI; }
          Z[IH] = ih;
        }
      }
      // 7. 渦輪：哨音（兩顆的話差一點點頻率）、進氣的呼呼聲、洩壓閥、回流
      if (T) {
        let wc = Z[WC], ws = Z[WS], wc2 = Z[WC2], ws2 = Z[WS2];
        const a = wcw, b = wsw, a2 = wcw2, b2 = wsw2, wa = wA * mxT;
        for (let j = 0; j < m; j++) {
          let x = wc * a - ws * b; ws = ws * a + wc * b; wc = x;
          let wv = ws;
          if (tw) {
            x = wc2 * a2 - ws2 * b2; ws2 = ws2 * a2 + wc2 * b2; wc2 = x;
            wv = sequential ? (0.74 - 0.16 * join) * ws + (0.14 * spool2 + 0.32 * join) * ws2 : 0.6 * (ws + 0.8 * ws2);
          }
          Y[j] += wv * wa;
          U[j] = NB[j * 8 + 5]; V[j] = NB[j * 8 + 6];
        }
        Z[WC] = wc; Z[WS] = ws; Z[WC2] = wc2; Z[WS2] = ws2;
        bqb(wBP, U, U, m); bqb(whBP, V, V, m);
        { const wz = wNz * mxT, wh = whA * mxT; for (let j = 0; j < m; j++) Y[j] += U[j] * wz + V[j] * wh; }
        if (bvA > 0) {
          for (let j = 0; j < m; j++) U[j] = NB[j * 8 + 7];
          bqb(bvBP, U, U, m);
          let bt = Z[BT], be = Z[BE], bs = Z[BS];
          const ba = bvA * mxB, k = bvK;
          for (let j = 0; j < m; j++) {
            bt += isr;
            if (bt < 0.005) be = ba * bt * 200; else be *= k;
            const n4 = NB[j * 8 + 7]; bs += 0.3 * (n4 - bs);
            Y[j] += (U[j] + bvHiss * (n4 - bs)) * be;
          }
          Z[BT] = bt; Z[BE] = be; Z[BS] = bs;
          if (bt > 0.005 && be < 1e-4) { bvA = 0; clr(bvBP); }
        }
        if (flA > 0) {
          for (let j = 0; j < m; j++) U[j] = NB[j * 8 + 4];
          bqb(flBP, U, V, m); bqb(flLP, U, U, m);
          let fp = Z[FP], fe = Z[FE];
          const inc = flInc, k = flK;
          for (let j = 0; j < m; j++) {
            fp += inc; if (fp >= 1) fp -= 1;
            let e = 0;
            if (fp < 0.06) e = fp / 0.06; else if (fp < 0.5) { e = 1 - (fp - 0.06) / 0.44; e *= e; }
            fe *= k;
            Y[j] += (V[j] + 0.9 * U[j]) * e * fe * mxB * 5;
          }
          Z[FP] = fp; Z[FE] = fe;
          if (fe < 1e-4) { flA = 0; clr(flBP); clr(flLP); }
        }
      }
      // 8. 918 的馬達、機械增壓
      if (mA > 1e-5) {
        let c = Z[MC], d = Z[MS];
        const a = mcw, b = msw, h2 = M.h2 * 2, h3 = M.h3, g = mA * mxM;
        for (let j = 0; j < m; j++) { const x = c * a - d * b; d = d * a + c * b; c = x; Y[j] += (d + h2 * d * c + h3 * d * (3 - 4 * d * d)) * g; }
        Z[MC] = c; Z[MS] = d;
      }
      if (mrA > 1e-5) {
        let c = Z[RC], d = Z[RS];
        const a = mrcw, b = mrsw, g = mrA * mxM;
        for (let j = 0; j < m; j++) { const x = c * a - d * b; d = d * a + c * b; c = x; Y[j] += d * g; }
        Z[RC] = c; Z[RS] = d;
      }
      if (scA > 1e-5) {
        let c = Z[SCC], d = Z[SCS];
        const a = sccw, b = scsw, g = scA * mxM;
        for (let j = 0; j < m; j++) { const x = c * a - d * b; d = d * a + c * b; c = x; Y[j] += (d + 0.6 * d * c) * g; }
        Z[SCC] = c; Z[SCS] = d;
      }
      // 換檔機構短促的金屬聲與傳動接合的低頻震動。激發同一副殼體的兩個共振，
      // 只在事件附近運算。控制時間依取樣數推進，不依畫面更新率。
      if (box && (upAge < bite + 0.24 || downAge < 0.32)) {
        const up = upAge < downAge;
        const age = Math.max(0, (up ? upAge : downAge) - ctlN * isr);
        const level = up ? strength : 0.17 + 0.33 * rn;
        for (let j = 0; j < m; j++) {
          const now = age + j * isr, hit = now - (up ? bite : box.attack + 0.047);
          const click = Math.max(0, 1 - now / 0.017);
          const body = hit < 0 ? 0 : Math.max(0, 1 - hit / 0.034);
          U[j] = body * body * (0.6 + 0.4 * NB[8 * j + 6]);
          V[j] = NB[8 * j + 3] * (click * click + 0.46 * body * body);
        }
        bqb(caseLow, U, U, m); bqb(caseHigh, V, V, m);
        for (let j = 0; j < m; j++) Y[j] += level * (box.thump * U[j] + 0.32 * V[j]);
      }
      // 9. 音量、去直流、輸出
      if (TN) { // 第 97 批：跟著轉速的音色、音量
        let z = Z[TZ]; const c = tnC, kb = tnB * tnG, kt = tnK * tnG;
        for (let j = 0; j < m; j++) { const x = Y[j]; z += c * (x - z); Y[j] = kb * z + kt * (x - z); }
        Z[TZ] = z;
      }
      {
        let dx = Z[DX], dy = Z[DY];
        const g = gE * gI * P.gain * OUT;
        for (let j = 0; j < m; j++) { const y = Y[j] * g; dy = y - dx + 0.9985 * dy; dx = y; out[s + j] = dy; }
        Z[DX] = dx; Z[DY] = dy;
      }
      s += m; ctlN -= m;
    }
  }
  return {
    set(r, th, s, l, g) {
      if (r === r && r != null) {
        tR = cl(r, 0, 1.2);
        // 遊戲怠速 0.13 換成各車的怠速，到 0.2 就跟轉速表一致。
        if (TN && tR > P.idle && tR < 0.2) tR = P.idle + (0.2 - P.idle) * Math.max(0, tR - 0.13) / 0.07;
      }
      if (th === th && th != null) tT = cl(th, 0, 1);
      if (s === s && s != null) tS = s < 0 ? -1 : Math.min(s, 150);
      if (l === l && l != null) tL = cl(l || 1, 0.2, 1.2);
      if (g === g && g != null) tG = g > 0.5 ? 1 : 0;
    },
    shift: doShift,
    blip: doBlip,
    render,
    dead: () => dead,
    info: () => ({ rpm: rn, throttle: thr, load: ld, over: ovr, spool: sp, boost: bst, cut: cutT > 0, pops: pqN,
      spool2, join, matched, relief: bvA > 0 || flA > 0 }),
  };
}

// ---- 七台車 ----
// fire：點火角度（720 度一個循環，照點火順序）；bank：那一缸排到哪一邊的頭段；uel：不等長頭段那一邊晚幾度
// width：排氣脈衝多寬（曲軸角度）；rise／decay：全油門時脈衝多尖；vari：每次燃燒大小的隨機；jit：時間的隨機（度）
// grp：頭段（ms＝來回的延遲、fb＝反射、lp＝管壁吸掉的高頻、gain、pre＝多繞的管子晚到幾 ms）；pipe：排氣管兩段
// lp／eq／hp：消音器低通、共鳴峰 [Hz, Q, dB]、管口高通；drive：失真（顆粒感）；rasp：燃燒沙沙聲
// turbo：on＝增壓從幾轉開始到幾轉滿（轉速÷紅線）、up／down＝渦輪轉起來／轉慢的秒數、w＝哨音頻率範圍、bov＝洩壓閥種類
// pops：lift＝放油門放炮、shift＝換檔放炮、als＝撞斷油的時候放炮（起步控制「啪啪啪」）、burp＝雙離合升檔的「啵」
// gearSound：faster 是重踩時縮短的斷油時間，glide、attack、release 都以秒計。flare 是補油額外轉速比。
// knock、click 是傳動接合低鳴和機械聲的中心頻率，mouth 是進氣共鳴頻率（Hz）。皆為聽感調音參數。
// gain：音量校正（七台車用 K 加權響度對齊，見 sound-analyze.mjs）
const SND_BASE = {
  idle: 0.12, width: 120, rise: 0.08, decay: 0.8, vari: 0.05, jit: 0.8, wob: 0.012, uel: 0, cylAmp: null,
  rasp: 0.3, raspHz: 2500, flow: 0.45, flowLP: 3500, wander: 0.05, drive: 1.4, exh: 1, gain: 1, idleGain: 1, hp: 110, lp: 4000, eq: [], cut: 0.1, dct: false, smooth: 0.01,
  intake: { lvl: 0.1, f: 450, q: 1.5, f2: 1500, q2: 2, mix2: 0.5, tone: 0.3, hiss: 0.04 },
  pops: { lift: 0, shift: 0, lvl: 0.8, rate: 10, dur: 1.0, als: 0, crack: 0.25, burp: 0.6 },
  turbo: null, motor: null, sc: null,
  over: 0.5, burble: 6, // 第 79 批：放油門的聲浪（負載的下限 0–1）、斷油的時候每秒幾個小爆（照轉速）
};
const SND_I6 = [0, 120, 240, 360, 480, 600], SND_V8 = [0, 90, 180, 270, 360, 450, 540, 630];
// 保留其他車原先的預設音色，J4 和 P8 不繼承 SUPRA 的渦輪及換檔設定。
const SND_fallback = {
  name: '2JZ 直列六缸單顆大渦輪', red: 7200, idle: 0.12, gain: 0.92, idleGain: 1.75,
  fire: SND_I6, bank: [0, 1, 0, 1, 0, 1], cylAmp: [1, 0.99, 1, 0.985, 0.995, 1],
  width: 135, rise: 0.1, decay: 0.7, vari: 0.045, jit: 0.7, wob: 0.01,
  grp: [{ ms: 2.0, fb: -0.4, lp: 3500, gain: 1 }, { ms: 2.15, fb: -0.4, lp: 3300, gain: 0.96 }],
  pipe: [{ ms: 13.2, fb: -0.42, lp: 1600 }, { ms: 8.3, fb: -0.3, lp: 2200 }],
  lp: 2400, eq: [[120, 1, 5], [480, 1.3, 3], [1400, 2, 1.5]], hp: 80, drive: 1.3, rasp: 0.18, raspHz: 2000,
  intake: { lvl: 0.08 },
  turbo: { n: 1, on: [0.45, 0.78], up: 0.85, down: 1.8, w: [1400, 4200], whistle: 0.9, whoosh: 0.55, damp: 0.3, bov: 'atmo', bovLvl: 1.3, bovDur: 0.2, bovF: [2600, 1300], bovQ: 1.1, hiss: 0.6 },
  pops: { lift: 0.2, shift: 0.1, lvl: 0.6, rate: 5 },
  cut: 0.14,
};
const SND_CARS = {
  gc8: {
    name: 'EJ20 水平對臥四缸渦輪', red: 8000, idle: 0.11, gain: 0.94, idleGain: 2.7,
    fire: [0, 180, 360, 540], bank: [0, 0, 1, 1], cylAmp: [1, 0.96, 1.02, 0.97], uel: 14, uelHi: 5,
    width: 165, rise: 0.09, decay: 0.75, vari: 0.07, jit: 1.2, wob: 0.016,
    grp: [{ ms: 1.3, fb: -0.45, lp: 4200, gain: 1, pre: 0 }, { ms: 2.5, fb: -0.5, lp: 2800, gain: 0.78, gainHi: 0.94, pre: 0.45 }],
    pipe: [{ ms: 10.2, fb: -0.35, lp: 2200 }, { ms: 6.0, fb: -0.25, lp: 3000 }],
    lp: 3000, eq: [[160, 1.1, 4], [640, 1.4, 3], [1700, 2, 2]], hp: 100, drive: 1.6, rasp: 0.28, raspHz: 2200,
    intake: { lvl: 0.1, f: 420, q: 1.6, f2: 1300 },
    turbo: { n: 1, on: [0.33, 0.6], up: 0.45, down: 1.2, w: [2100, 5600], whistle: 0.35, whoosh: 0.4, damp: 0.35, bov: 'atmo', bovLvl: 0.9, bovDur: 0.13, bovF: [3400, 1900], bovQ: 1.3, hiss: 0.5 },
    pops: { lift: 0.6, shift: 0.5, lvl: 0.9, rate: 9, dur: 0.9, als: 0.6, crack: 0.3 },
    cut: 0.12,
  },
  yaris: {
    name: 'G16E 1.6 直列三缸渦輪', red: 7000, idle: 0.13, gain: 1.26, idleGain: 3.05,
    fire: [0, 240, 480], bank: [0, 0, 0], cylAmp: [1, 0.93, 0.97],
    width: 175, rise: 0.08, decay: 0.8, vari: 0.07, jit: 1.2, wob: 0.015,
    grp: [{ ms: 1.1, fb: -0.42, lp: 4000, gain: 1 }],
    pipe: [{ ms: 11.4, fb: -0.35, lp: 2200 }, { ms: 7.1, fb: -0.28, lp: 3000 }],
    lp: 3400, eq: [[230, 1.2, 3], [900, 1.5, 3.5], [2300, 2, 2]], hp: 110, drive: 1.7, rasp: 0.32, raspHz: 2400,
    intake: { lvl: 0.1, f: 480, q: 1.5, f2: 1500 },
    turbo: { n: 1, on: [0.28, 0.5], up: 0.35, down: 1.0, w: [2600, 6800], whistle: 0.25, whoosh: 0.45, damp: 0.3, bov: 'recirc', bovLvl: 0.45, bovDur: 0.12, bovF: [1900, 1100], bovQ: 0.9, hiss: 0.2 },
    pops: { lift: 0.55, shift: 0.35, lvl: 0.7, rate: 16, dur: 0.9, crack: 0.35 },
    cut: 0.12,
  },
  supra: {
    ...SND_fallback,
    name: '2JZ 直列六缸雙渦輪', gain: 0.96, idleGain: 1.78,
    width: 114, rise: 0.097, decay: 0.75,
    grp: [{ ms: 1.89, fb: -0.25, lp: 3800, gain: 1 }, { ms: 2.17, fb: -0.28, lp: 3400, gain: 0.94 }],
    pipe: [{ ms: 12.4, fb: -0.24, lp: 1750 }, { ms: 9.45, fb: -0.185, lp: 2150 }],
    gearSound: { faster: 0.025, glide: 0.041, attack: 0.078, release: 0.23, flare: 0.021,
      knock: 102, click: 870, thump: 0.81, open: 0.28, mouth: 940, ring: 0.55 },
    burble: 1.4, over: 0.59, flow: 0.29, flowLP: 2700,
    lp: 3150, eq: [[145, 0.86, 4.6], [410, 1.3, 2.4], [1250, 1.6, 2.1]], hp: 80, drive: 1.38, rasp: 0.16, raspHz: 2000,
    intake: { lvl: 0.145, f: 480, q: 1.4, f2: 1250, mix2: 0.56, tone: 0.59 },
    turbo: { n: 2, sequential: true, on: [0.2, 0.48], up: 0.26, down: 0.81, w: [1150, 3560], whistle: 0.29, whoosh: 0.49, damp: 0.42, bov: 'recirc', bovLvl: 0.77, bovDur: 0.102, bovF: [1800, 770], bovQ: 1.27, hiss: 0.16 },
    // 低轉厚實，中段抑制兩段排氣管重合的共鳴，增壓後進氣聲逐漸清楚。
    tone: { r: [0.35, 0.85], f: [450, 1350], bass: [1.05, 1], treb: [0.75, 1.23],
      lev: [[0.13, 0], [0.3, 1.2], [0.38, -0.35], [0.5, -0.3], [0.55, -0.9],
        [0.64, 0.65], [0.7, -0.45], [0.76, -2], [0.8, -1.2], [0.89, 1.2], [0.96, -0.4]] },
  },
  gtr: {
    name: 'RB26 直列六缸雙渦輪', red: 8000, idle: 0.12, gain: 0.98, idleGain: 2.1,
    fire: SND_I6, bank: [0, 1, 0, 1, 0, 1], cylAmp: [1, 0.985, 1, 0.99, 0.99, 1],
    width: 118, rise: 0.07, decay: 0.85, vari: 0.05, jit: 0.7, wob: 0.01,
    grp: [{ ms: 1.6, fb: -0.42, lp: 4500, gain: 1 }, { ms: 1.75, fb: -0.42, lp: 4300, gain: 0.9 }],
    pipe: [{ ms: 11.0, fb: -0.33, lp: 2600 }, { ms: 5.4, fb: -0.25, lp: 3500 }],
    lp: 4200, eq: [[260, 1.2, 2], [1500, 1.6, 4], [3200, 2, 2]], hp: 110, drive: 1.5, rasp: 0.35, raspHz: 2800,
    intake: { lvl: 0.09 },
    turbo: { n: 2, on: [0.36, 0.62], up: 0.5, down: 1.3, w: [2300, 6200], whistle: 0.4, whoosh: 0.4, damp: 0.3, bov: 'flutter', bovLvl: 1.0, bovDur: 0.3, hiss: 0.3 },
    pops: { lift: 0.25, shift: 0.2, lvl: 0.6, rate: 7 },
    cut: 0.12,
  },
  p918: {
    name: '4.6 V8 平面曲軸＋兩顆電動馬達', red: 9150, idle: 0.11, gain: 1.17, idleGain: 1.16,
    fire: SND_V8, bank: [0, 1, 0, 1, 0, 1, 0, 1],
    width: 92, rise: 0.06, decay: 0.9, vari: 0.04, jit: 0.5, wob: 0.008,
    grp: [{ ms: 1.7, fb: -0.45, lp: 5500, gain: 1 }, { ms: 1.82, fb: -0.45, lp: 5300, gain: 0.93 }],
    pipe: [{ ms: 3.4, fb: -0.3, lp: 5000 }, { ms: 2.3, fb: -0.25, lp: 6000 }],
    lp: 7500, eq: [[700, 1.2, 2], [1900, 1.5, 4], [4200, 2, 3]], hp: 140, drive: 1.4, rasp: 0.5, raspHz: 3000,
    intake: { lvl: 0.35, f: 520, q: 1.4, f2: 2100, mix2: 0.6, tone: 0.4, hiss: 0.12 },
    motor: { f0: 40, k: 55, lvl: 0.12, h2: 0.35, h3: 0.15, order: 12, lvlR: 0.05 },
    pops: { lift: 0.35, shift: 0.3, lvl: 0.6, rate: 20, dur: 0.8, crack: 0.35, burp: 0.55 },
    cut: 0.06, dct: true,
  },
  sp3: {
    name: '6.5 V12 自然進氣', red: 9500, idle: 0.1, gain: 1.08, idleGain: 1.43,
    fire: [0, 62.5, 120, 182.5, 240, 302.5, 360, 422.5, 480, 542.5, 600, 662.5], bank: [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1],
    width: 86, rise: 0.07, decay: 0.85, vari: 0.035, jit: 0.4, wob: 0.006,
    grp: [{ ms: 2.3, fb: -0.4, lp: 6000, gain: 1 }, { ms: 2.42, fb: -0.4, lp: 5800, gain: 0.95 }],
    pipe: [{ ms: 8.8, fb: -0.3, lp: 4000 }, { ms: 4.7, fb: -0.22, lp: 5000 }],
    lp: 8000, eq: [[850, 1.2, 2], [2400, 1.4, 5], [5200, 2, 2]], hp: 150, drive: 1.3, rasp: 0.3, raspHz: 3500,
    intake: { lvl: 0.45, f: 600, q: 1.3, f2: 2400, mix2: 0.6, tone: 0.5, hiss: 0.15 },
    pops: { lift: 0.4, shift: 0.3, lvl: 0.55, rate: 24, dur: 0.9, crack: 0.4, burp: 0.5 },
    cut: 0.05, dct: true,
  },
  jesko: {
    name: '5.0 V8 平面曲軸雙渦輪', red: 8500, idle: 0.11, gain: 0.99, idleGain: 1,
    fire: SND_V8, bank: [0, 1, 0, 1, 0, 1, 0, 1],
    width: 98, rise: 0.06, decay: 0.9, vari: 0.05, jit: 0.6, wob: 0.01,
    grp: [{ ms: 2.0, fb: -0.45, lp: 4500, gain: 1 }, { ms: 2.15, fb: -0.45, lp: 4300, gain: 0.88 }],
    pipe: [{ ms: 8.2, fb: -0.35, lp: 2500 }, { ms: 5.0, fb: -0.28, lp: 3200 }],
    lp: 4800, eq: [[200, 1.1, 3], [1100, 1.4, 4], [2600, 1.8, 3]], hp: 100, drive: 1.8, rasp: 0.55, raspHz: 2400,
    intake: { lvl: 0.12 },
    turbo: { n: 2, on: [0.35, 0.6], up: 0.55, down: 1.5, w: [1800, 5200], whistle: 0.35, whoosh: 0.8, damp: 0.35, bov: 'recirc', bovLvl: 1.0, bovDur: 0.16, bovF: [1800, 900], bovQ: 0.8, hiss: 0.35 },
    pops: { lift: 0.5, shift: 0.8, lvl: 1.1, rate: 8, dur: 0.8, als: 0.3, crack: 0.3, burp: 0.9 },
    cut: 0.06, dct: true,
  },
};
// 2026-10-17 新的 10 台車：從上面七台改出來的（音量沒有用 sound-analyze.mjs 重新對齊，耳朵聽過再調）
const SND_I4 = [0, 180, 360, 540], SND_V12 = [0, 60, 120, 180, 240, 300, 360, 420, 480, 540, 600, 660];
Object.assign(SND_CARS, {
  rx7: { ...SND_CARS.gc8, name: '13B 雙轉子雙渦輪', red: 8000, fire: SND_I4, bank: [0, 0, 0, 0], cylAmp: [1, 0.98, 1, 0.98], uel: 0, uelHi: 0, width: 95, rasp: 0.5, raspHz: 2600, drive: 1.9,
    turbo: { ...SND_CARS.gc8.turbo, n: 2, bov: 'atmo', bovLvl: 1.0 }, pops: { ...SND_CARS.gc8.pops, lift: 0.8, lvl: 1.0, rate: 14 } },
  ae86: { ...SND_CARS.yaris, name: '4A-GE 1.6 直列四缸', red: 7600, fire: SND_I4, bank: [0, 0, 0, 0], cylAmp: [1, 0.96, 1, 0.97], turbo: null, gain: 1.1,
    intake: { ...SND_CARS.yaris.intake, lvl: 0.3, tone: 0.45, hiss: 0.1 }, pops: { ...SND_CARS.yaris.pops, lift: 0.3, shift: 0.15 } },
  civic: { ...SND_CARS.yaris, name: 'K20C 2.0 直列四缸渦輪', red: 7000, fire: SND_I4, bank: [0, 0, 0, 0], cylAmp: [1, 0.97, 1, 0.98], gain: 1.1 },
  evo: { ...SND_CARS.gc8, name: '4G63 2.0 直列四缸渦輪', red: 7000, bank: [0, 0, 0, 0], uel: 0, uelHi: 0, width: 140,
    turbo: { ...SND_CARS.gc8.turbo, bov: 'flutter', bovLvl: 1.0, bovDur: 0.3 } },
  legacy: { ...SND_CARS.gc8, name: '2.5 水平對臥四缸自然進氣', red: 6200, idle: 0.115, turbo: null,
    gain: 0.88, drive: 1.22, rasp: 0.13, uel: 3, uelHi: 1, width: 178, lp: 2450,
    grp: [{ ms: 1.6, fb: -0.42, lp: 3500, gain: 1, pre: 0 }, { ms: 1.85, fb: -0.42, lp: 3370, gain: 0.96, pre: 0.12 }],
    eq: [[130, 1, 3], [430, 1.4, 2], [1450, 1.5, -1]], pops: { ...SND_CARS.gc8.pops, lift: 0, shift: 0, als: 0 } },
  altis: { ...SND_CARS.yaris, name: '1.8 直列四缸油電', red: 5200, fire: SND_I4, bank: [0, 0, 0, 0], cylAmp: [1, 0.97, 1, 0.98], turbo: null, gain: 0.9, drive: 1.2, rasp: 0.15,
    pops: { ...SND_CARS.yaris.pops, lift: 0, shift: 0 }, motor: { ...SND_CARS.p918.motor, lvl: 0.06, lvlR: 0 } },
  chiron: { ...SND_CARS.jesko, name: '8.0 W16 四渦輪', red: 6700, fire: Array.from({ length: 16 }, (_, i) => i * 45), bank: Array.from({ length: 16 }, (_, i) => i % 2), width: 70,
    turbo: { ...SND_CARS.jesko.turbo, n: 4, whoosh: 1.0, whistle: 0.25 }, pops: { ...SND_CARS.jesko.pops, lift: 0.2, shift: 0.3, lvl: 0.7 } },
  // AV12 兩排各六缸，每 60 度點火。怠速約 900 轉，主音 90 Hz，兩排的音量差讓半頻和倍頻都聽得到。
  // 高轉加強單排六缸的聲音，約 8100 轉時同時有 405 和 810 Hz，收油時短促回火。
  aventador: { ...SND_CARS.sp3, name: '6.5 V12 自然進氣', red: 8500, idle: 0.106, gain: 1, idleGain: 1.6,
    fire: SND_V12, bank: [0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1], cylAmp: [1.22, 1, 0.78, 0.98, 1.24, 1.02, 0.77, 1, 1.23, 0.99, 0.79, 1.01],
    width: 78, rise: 0.055, decay: 0.82, vari: 0.05, jit: 0.55, wob: 0.014,
    grp: [{ ms: 1.84, fb: -0.31, lp: 6100, gain: 1 }, { ms: 2.03, fb: -0.32, lp: 5800, gain: 0.57, gainHi: 0.28 }],
    pipe: [{ ms: 5.55, fb: -0.24, lp: 5000 }, { ms: 2.7, fb: -0.21, lp: 5650 }],
    lp: 7600, eq: [[402, 3, 7], [1260, 6, 7], [3050, 1.3, 9.5]], hp: 62, drive: 1.87, rasp: 0.45, raspHz: 3000, flow: 0.32,
    intake: { lvl: 0.46, f: 790, q: 1.6, f2: 2150, mix2: 0.52, tone: 0.85, hiss: 0.09 },
    pops: { lift: 0.62, shift: 0.55, lvl: 0.82, rate: 11, dur: 0.54, als: 0, crack: 0.4, burp: 0.6 },
    over: 0.78, burble: 4, dct: false, cut: 0.15,
    gearSound: { faster: 0.095, glide: 0.029, attack: 0.052, release: 0.17, flare: 0.038,
      knock: 142, click: 1320, thump: 1.15, open: 0.41, mouth: 2480, ring: 0.64 },
    // 依全油門每 2.5% 轉速量出的音量補償，避免掃過排氣管共鳴時忽大忽小。
    tone: { r: [0.3, 0.79], f: [390, 1550], bass: [1.45, 1], treb: [0.37, 2.64], lev: [
      [0.125, -0.4], [0.15, -1.1], [0.175, -1.7], [0.2, 0], [0.225, 0.4], [0.25, 0.8], [0.275, 0.5],
      [0.3, -0.3], [0.325, -0.2], [0.35, 0.8], [0.375, 1.8], [0.4, 2.3], [0.425, 2.4], [0.45, 1.4],
      [0.475, 0], [0.5, -1], [0.525, -1.6], [0.55, -0.9], [0.575, -0.6], [0.6, -0.4], [0.625, -0.6],
      [0.65, -0.6], [0.675, -0.6], [0.7, -1.2], [0.725, -1.3], [0.75, -2], [0.775, -2.5], [0.8, -2.5],
      [0.825, -1.7], [0.85, 1], [0.875, 0], [0.9, 0.8], [0.925, -0.5], [0.95, -0.5], [0.975, -0.1],
      [1, -0.5]] } },
  senna: { ...SND_CARS.jesko, name: '4.0 V8 平面曲軸雙渦輪', red: 8250 },
  laferrari: { ...SND_CARS.sp3, name: '6.3 V12＋電動馬達', red: 9250, motor: SND_CARS.p918.motor },
  huayra: { ...SND_CARS.sp3, name: '6.0 V12 雙渦輪', red: 6000, fire: SND_V12, lp: 5000, turbo: { ...SND_CARS.jesko.turbo, whoosh: 0.9, bov: 'atmo', bovLvl: 1.1 } },
  // 第 48 批：吉普車：60 度 V6 自然進氣（每 120 度點火一次，比直六粗一點、低一點）；換了 6.4 V8（零件 swap）就變成十字曲軸 V8 的咕嚕聲
  jp4: { ...SND_fallback, name: '3.6 V6 自然進氣', red: 6600, gain: 1.0, fire: [0, 120, 240, 360, 480, 600], bank: [0, 1, 0, 1, 0, 1], cylAmp: [1, 0.98, 1.01, 0.97, 1, 0.99],
    width: 140, vari: 0.05, jit: 0.8, turbo: null, lp: 2200, eq: [[110, 1, 5], [420, 1.3, 3], [1200, 2, 1.5]], drive: 1.35, rasp: 0.22, raspHz: 1800,
    intake: { lvl: 0.18, f: 380, q: 1.4, f2: 1200 }, pops: { ...SND_fallback.pops, lift: 0.15, shift: 0.1, lvl: 0.4 },
    swap: { name: '6.4 V8 自然進氣（換過）', fire: [0, 90, 180, 270, 360, 450, 540, 630], bank: [0, 1, 1, 0, 1, 0, 0, 1], cylAmp: [1, 0.97, 1.02, 0.98, 1, 0.96, 1.03, 0.99],
      width: 130, lp: 2000, gain: 1.05, rasp: 0.3, raspHz: 1600 } },
  // 第 51 批：小越野車：1.5 直列四缸自然進氣（小小的、嗡嗡的，不兇；轉不高、沒有 4A-GE 那麼尖）；加了機械增壓（零件 sc）會多增壓器的嗚嗚聲
  k2: { ...SND_CARS.yaris, name: '1.5 直列四缸自然進氣', red: 6200, fire: SND_I4, bank: [0, 0, 0, 0], cylAmp: [1, 0.96, 1, 0.97], turbo: null, gain: 0.95, drive: 1.3, rasp: 0.2, raspHz: 2100, lp: 2800,
    intake: { ...SND_CARS.yaris.intake, lvl: 0.22, tone: 0.4, hiss: 0.08 }, pops: { ...SND_CARS.yaris.pops, lift: 0.12, shift: 0.08, lvl: 0.4 } },
});
// 第 53 批：皮卡：5.0 V8 自然進氣（十字曲軸的咕嚕聲，跟吉普車換過的 6.4 V8 同一種，小一點、轉得高一點；吉普車那一筆要先有，所以另外接）；加了機械增壓（零件 sc）會多增壓器的嗚嗚聲
SND_CARS.p8 = { ...SND_CARS.jp4, name: '5.0 V8 自然進氣', red: 6000, swap: null, fire: [0, 90, 180, 270, 360, 450, 540, 630], bank: [0, 1, 1, 0, 1, 0, 0, 1],
  cylAmp: [1, 0.97, 1.02, 0.98, 1, 0.96, 1.03, 0.99], width: 130, lp: 2200, gain: 1.05, rasp: 0.28, raspHz: 1700 };
// 第 56 批：沙灘車：686 cc 單缸四行程（兩圈點火一次：「噗噗噗」的大單缸，脈衝寬、間隔大；轉得高、聲音乾一點；一缸比較小聲，gain 大一點）
SND_CARS.z2 = { ...SND_CARS.yaris, name: '686 cc 單缸自然進氣', red: 8500, idle: 0.16, fire: [0], bank: [0], cylAmp: [1], turbo: null, gain: 1.3, idleGain: 3.4,
  width: 210, rise: 0.06, decay: 0.85, vari: 0.09, jit: 1.6, wob: 0.022, drive: 1.6, rasp: 0.34, raspHz: 1900, lp: 2600, eq: [[120, 1, 4], [520, 1.4, 3], [1600, 2, 1.5]],
  intake: { ...SND_CARS.yaris.intake, lvl: 0.24, f: 520, tone: 0.45, hiss: 0.1 }, pops: { ...SND_CARS.yaris.pops, lift: 0.3, shift: 0.2, lvl: 0.5, rate: 9 } };
// 第 62 批：街車：948 cc 直列四缸（180 度曲軸、平均點火）：轉得很高（紅線 11000）、尖尖的、進氣聲大；一缸小，整體 gain 大一點
SND_CARS.n4 = { ...SND_CARS.yaris, name: '948 cc 直列四缸自然進氣', red: 11000, idle: 0.11, fire: SND_I4, bank: [0, 0, 0, 0], cylAmp: [1, 0.97, 1, 0.98], turbo: null, gain: 1.2, idleGain: 2.6,
  width: 110, vari: 0.04, jit: 0.6, drive: 1.5, rasp: 0.42, raspHz: 3200, lp: 4200, eq: [[180, 1, 2], [900, 1.4, 3], [2600, 2, 2.5]],
  intake: { ...SND_CARS.yaris.intake, lvl: 0.34, f: 700, tone: 0.55, hiss: 0.14 }, pops: { ...SND_CARS.yaris.pops, lift: 0.35, shift: 0.25, lvl: 0.55, rate: 12 } };
// 第 67 批：腳踏車沒有引擎：整個聲音關掉（gain 0；車庫頁的催油門、比賽、出門都靜音）
SND_CARS.mtb = { ...SND_CARS.yaris, name: '沒有引擎（用腳踩）', gain: 0, idleGain: 0, turbo: null, pops: { ...SND_CARS.yaris.pops, lift: 0, shift: 0, lvl: 0 }, intake: { ...SND_CARS.yaris.intake, lvl: 0 } };
SND_CARS.road = SND_CARS.mtb;
// 車庫的引擎零件會改變聲音
function SND_profile(key, parts) {
  const B = SND_CARS[key] || SND_fallback;
  const P = JSON.parse(JSON.stringify({ ...SND_BASE, ...B, intake: { ...SND_BASE.intake, ...B.intake }, pops: { ...SND_BASE.pops, ...B.pops } }));
  const has = (id) => Array.isArray(parts) && parts.includes(id);
  if (has('swap') && B.swap) Object.assign(P, JSON.parse(JSON.stringify(B.swap))); // 第 48 批：換引擎（吉普車換 6.4 V8）先換底，下面的零件再照著改
  if (has('exhaust')) { P.lp *= 1.3; P.gain *= 1.19; P.rasp *= 1.25; P.drive *= 1.1; P.pops.lift += 0.2; } // 大口徑排氣：大聲、亮
  if (has('intake') || has('filter')) { P.intake.lvl *= 1.6; P.intake.hiss *= 1.5; if (P.turbo) { P.turbo.whoosh *= 1.3; P.turbo.whistle *= 1.15; } }
  if (has('ecu')) { P.pops.lift += 0.3; P.pops.shift += 0.3; P.pops.als += 0.3; } // 調過的電腦：放炮
  if (has('cams')) { P.vari *= 1.4; P.wob *= 2; P.rasp *= 1.1; } // 高角度凸輪軸：怠速抖
  if (has('header') && P.uel) { P.uel = 0; P.uelHi = 0; P.grp[1] = { ...P.grp[0] }; P.cylAmp = null; } // 等長頭段：咕嚕聲變順
  if (has('turbo')) {
    if (key === 'supra') {
      // 車庫零件把原本兩顆換成單顆，進氣、空濾的調整保留。
      P.name = '2JZ 直列六缸單顆大渦輪';
      Object.assign(P.turbo, { n: 1, sequential: false, on: [0.39, 0.72], up: 0.54, down: 1.14,
        w: [940, 3010], whistle: P.turbo.whistle * 1.84, whoosh: P.turbo.whoosh * 1.38,
        damp: 0.32, bov: 'atmo', bovLvl: 1.34, bovDur: 0.177, bovF: [2910, 1160], bovQ: 1.08, hiss: 0.49 });
    } else if (P.turbo) { // 大渦輪：哨音低一點、大聲、比較晚才來
      const T = P.turbo;
      T.w = T.w.map((f) => f * 0.82); T.whistle *= 1.35; T.whoosh *= 1.3; T.up *= 1.35; T.on = T.on.map((x) => Math.min(0.9, x + 0.05)); T.bovLvl *= 1.25; T.bovDur *= 1.2;
    } else P.turbo = { n: 2, on: [0.4, 0.66], up: 0.6, down: 1.4, w: [2000, 5600], whistle: 0.5, whoosh: 0.55, damp: 0.3, bov: 'atmo', bovLvl: 0.8, bovDur: 0.14, bovF: [3000, 1600], bovQ: 1.2, hiss: 0.4 };
  }
  if (has('sc')) P.sc = { order: 16, lvl: 0.12 }; // SP3 加機械增壓
  if (P.motor) P.motor.lvl *= 1 + 0.25 * ['motorF', 'motorR', 'battery'].filter(has).length;
  return P;
}

// ---- AudioWorklet（用 Blob 網址載入；同一個 AudioContext 只載一次，名字帶雜湊，不同版本不會打架）----
const SND_PARAMS = [['rpm', 0.12, 0, 1.2], ['throttle', 0, 0, 1], ['speed', -1, -1, 200], ['limit', 1, 0.2, 1.2], ['shift', 0, 0, 1e9], ['gate', 1, 0, 1], ['blip', 0, 0, 1e9]]; // blip：第 97 批 降檔補油
let SND_src = null, SND_name = '';
function SND_worklet() {
  if (SND_src) return SND_src;
  const desc = SND_PARAMS.map(([name, defaultValue, minValue, maxValue]) => ({ name, defaultValue, minValue, maxValue, automationRate: 'k-rate' }));
  const body = `const SND_core = ${SND_core.toString()};
class SND_Proc extends AudioWorkletProcessor {
  static get parameterDescriptors() { return ${JSON.stringify(desc)}; }
  constructor(o) { super(); const q = (o && o.processorOptions) || {}; this.c = SND_core(q.P, sampleRate, q.seed); this.n = 0; this.b = 0; }
  process(inputs, outputs, p) {
    const c = this.c, o = outputs[0];
    try {
      c.set(p.rpm[0], p.throttle[0], p.speed[0], p.limit[0], p.gate[0]);
      const s = p.shift[0]; if (s !== this.n) { this.n = s; c.shift(); }
      const b = p.blip ? p.blip[0] : 0; if (b !== this.b) { this.b = b; c.blip(); }
      if (o && o[0]) { c.render(o[0], o[0].length); for (let k = 1; k < o.length; k++) o[k].set(o[0]); }
    } catch (e) { return false; }
    return !c.dead();
  }
}`;
  let h = 5381;
  for (let i = 0; i < body.length; i++) h = ((h * 33) ^ body.charCodeAt(i)) >>> 0;
  SND_name = 'carid-engine-' + h.toString(36);
  SND_src = `${body}\ntry { registerProcessor('${SND_name}', SND_Proc); } catch (e) { /* 已經登記過 */ }\n`;
  return SND_src;
}
function SND_load(ctx) {
  const src = SND_worklet(), k = Symbol.for('carid.engine.' + SND_name);
  if (!ctx[k]) {
    ctx[k] = new Promise((res, rej) => {
      let url = null;
      const to = setTimeout(() => rej(new Error('worklet timeout')), 5000);
      const done = (e) => { clearTimeout(to); try { if (url) URL.revokeObjectURL(url); } catch { /* 算了 */ } if (e) rej(e); else res(); };
      try {
        url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
        ctx.audioWorklet.addModule(url).then(() => done(), (e) => done(e || new Error('addModule')));
      } catch (e) { done(e); }
    });
  }
  return ctx[k];
}
// 軟削波：|x|≤0.8 完全不動，再上去慢慢壓到 0.98（前面先 ×0.5，所以 ±2 都還是軟的）
function SND_curve() {
  const n = 4096, c = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const v = ((i / (n - 1)) * 2 - 1) * 2, a = Math.abs(v);
    c[i] = Math.sign(v) * (a <= 0.8 ? a : 0.8 + 0.18 * Math.tanh((a - 0.8) / 0.18));
  }
  return c;
}

// ---- 給頁面用的 ----
// ---- 撞車聲：悶響（低頻、音高往下掉）＋金屬擠壓（雜訊＋一串喀啦喀啦，經過幾個金屬共振）＋玻璃（很多短短的高音叮＋碎裂的沙沙聲）----
// 回傳 Float32Array（單聲道、峰值 0.9 以內）；seed 固定就一樣；parts：1＝悶響＋金屬、2＝玻璃、3＝全部
// 全部用遞迴（衰減乘上去、共振器兩個乘法），一秒的聲音算幾毫秒
function SND_crash(sr, strength, glass, seed, parts = 3) {
  const k = Math.max(0.05, Math.min(1, strength)), gl = parts & 2 ? Math.max(0, Math.min(1, glass)) : 0, metal = !!(parts & 1);
  const len = Math.floor(sr * ((metal ? 0.45 + 0.9 * k : 0.2) + 0.35 * gl)), out = new Float32Array(len);
  let rs = seed >>> 0 || 0x9e3779b9;
  const rnd = () => { rs ^= rs << 13; rs ^= rs >>> 17; rs ^= rs << 5; return (rs >>> 0) / 4294967296; };
  const TAU = 6.283185307179586;
  if (metal) {
    // 悶響：55–90 Hz，音高往下掉
    const f0 = 55 + 35 * (1 - k) + 10 * rnd(), td = 0.12 + 0.13 * k, n0 = Math.min(len, Math.floor(sr * 0.7)), dk = Math.exp(-1 / (sr * td)), dp = Math.exp(-1 / (sr * 0.03)), amp = 0.55 + 0.45 * k;
    let ph = 0, env = 1, pe = 0.8;
    for (let i = 0; i < n0; i++) { ph += (TAU * f0 * (1 + pe)) / sr; pe *= dp; out[i] += Math.sin(ph) * env * amp * Math.min(1, i / (sr * 0.002)); env *= dk; }
    // 金屬：激發（開頭一陣雜訊＋越來越稀的喀啦）→ 幾個共振（二階帶通）＋一點直接的雜訊
    const ex = new Float32Array(len), T = 0.12 + 0.35 * k, n1 = Math.min(len, Math.floor(sr * 0.012));
    for (let i = 0; i < n1; i++) ex[i] += (rnd() * 2 - 1) * (1 - i / n1);
    for (let t = 0.004; t < T; t += 0.004 + 0.03 * rnd() * (t / T + 0.2)) {
      const i0 = Math.floor(t * sr), a = (0.3 + 0.7 * rnd()) * (1 - t / T), n = Math.floor(sr * (0.0008 + 0.002 * rnd()));
      for (let j = 0; j < n && i0 + j < len; j++) ex[i0 + j] += (rnd() * 2 - 1) * a * (1 - j / n);
    }
    const modes = 4 + Math.round(3 * k), mix = new Float32Array(len);
    for (let m = 0; m < modes; m++) {
      const f = 180 * Math.pow(2, 4.2 * rnd()), q = 8 + 20 * rnd(), w = (TAU * f) / sr, al = Math.sin(w) / (2 * q), cs = Math.cos(w), a0 = 1 + al;
      const b0 = al / a0, b2 = -al / a0, a1 = (-2 * cs) / a0, a2 = (1 - al) / a0, g = ((0.5 + rnd()) / modes) * 6;
      let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
      for (let i = 0; i < len; i++) { const x = ex[i], y = b0 * x + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; mix[i] += y * g; }
    }
    let lp = 0;
    const mk = 0.35 + 0.65 * k;
    for (let i = 0; i < len; i++) { lp += 0.35 * (ex[i] - lp); out[i] += (mix[i] + lp * 0.5) * mk; }
  }
  // 玻璃：碎裂的沙沙（高通雜訊）＋一顆一顆的叮（2.5–7.5 kHz，15–80 ms 就沒了；有的是掉在地上的）
  if (gl > 0) {
    let hp = 0, pv = 0;
    const ns = Math.min(len, Math.floor(sr * (0.05 + 0.1 * gl)));
    for (let i = 0; i < ns; i++) { const x = rnd() * 2 - 1; hp = 0.7 * (hp + x - pv); pv = x; out[i] += hp * 0.5 * gl * (1 - i / ns); }
    const pings = Math.round(20 + 50 * gl);
    for (let p = 0; p < pings; p++) {
      const t0 = 0.01 + Math.pow(rnd(), 1.6) * (0.25 + 0.5 * gl), i0 = Math.floor(t0 * sr), f = 2500 + 5000 * rnd(), dcy = 0.015 + 0.065 * rnd(), a = (0.05 + 0.16 * rnd()) * gl, n = Math.floor(sr * dcy * 4);
      const r = Math.exp(-1 / (sr * dcy)), w = (TAU * f) / sr, c2 = 2 * r * Math.cos(w), r2 = r * r; // 衰減的共振器：y[n]＝2r·cos(w)·y[n−1]−r²·y[n−2]
      let y1 = a * r * Math.sin(w), y2 = 0;
      if (i0 + 1 < len) out[i0 + 1] += y1;
      for (let j = 2; j < n && i0 + j < len; j++) { const y = c2 * y1 - r2 * y2; y2 = y1; y1 = y; out[i0 + j] += y; }
    }
  }
  let pk = 0;
  for (let i = 0; i < len; i++) { const v = out[i] < 0 ? -out[i] : out[i]; if (v > pk) pk = v; }
  const g = pk > 0 ? (0.9 * (metal ? 0.45 + 0.55 * k : 0.7)) / pk : 0, fade = Math.floor(sr * 0.03);
  for (let i = 0; i < len; i++) out[i] *= g * (i > len - fade ? (len - i) / fade : 1);
  return out;
}

export const ENGINE_CARS = Object.fromEntries(Object.entries(SND_CARS).map(([k, c]) => [k, { name: c.name, red: c.red, cyl: c.fire.length, idle: c.idle, turbo: !!c.turbo }]));

export function createEngineAudio(opt = {}) {
  const num = (x, d) => (typeof x === 'number' && isFinite(x) ? x : d);
  const S = { ctx: null, rec: null, inp: null, nodes: [], mode: 'off', vol: num(opt.volume, 0.9), muted: !!opt.muted, voices: [], ready: null, gone: false, warned: false, idleT: 0 };
  const maxV = Math.max(1, num(opt.maxVoices, 2));
  const warn = (e) => { if (!S.warned) { S.warned = true; try { console.warn('[engine audio]', (e && e.message) || e); } catch { /* 算了 */ } } };
  const REC = Symbol.for('carid.engineAudio.shared');

  function ensureCtx() {
    if (S.ctx || S.gone) return S.ctx;
    let ctx = opt.context || null;
    if (!ctx) {
      // 同一頁載入好幾次（或好幾個 createEngineAudio）也只用一個 AudioContext；rec.n＝全部還在響的聲音數
      const g = globalThis, rec = g[REC] || (g[REC] = { ctx: null, hid: false, n: 0 });
      if (typeof rec.n !== 'number') rec.n = 0;
      S.rec = rec;
      if (rec.ctx && rec.ctx.state !== 'closed') ctx = rec.ctx;
      else {
        const AC = g.AudioContext || g.webkitAudioContext;
        if (!AC) return null;
        const mob = (() => { try { return /Android|iPhone|iPad|iPod|Mobile|BeauCarApp/i.test(String(g.navigator && g.navigator.userAgent || '')); } catch { return false; } })(); // 第 41 批：手機用大一點的聲音緩衝（太小的話手機忙的時候聲音會斷斷續續、破破的）
        try { ctx = new AC({ latencyHint: mob ? 'balanced' : 'interactive' }); } catch { ctx = new AC(); }
        rec.ctx = ctx; rec.n = 0;
        // 切到背景就暫停，回來再繼續（手機省電，也不會在背景一直響）
        try {
          document.addEventListener('visibilitychange', () => {
            try {
              if (document.hidden) { if (rec.ctx.state === 'running') { rec.hid = true; rec.ctx.suspend(); } }
              else if (rec.hid) { rec.hid = false; rec.ctx.resume(); }
            } catch { /* 算了 */ }
          });
        } catch { /* 沒有 document */ }
      }
    }
    // 總輸出：音量／靜音 → 高通 → 壓縮器 → 軟削波
    const inp = ctx.createGain(), hp = ctx.createBiquadFilter(), comp = ctx.createDynamicsCompressor(), pre = ctx.createGain(), ws = ctx.createWaveShaper();
    inp.gain.value = S.muted ? 0 : S.vol;
    hp.type = 'highpass'; hp.frequency.value = 28; hp.Q.value = 0.6;
    comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 8; comp.attack.value = 0.003; comp.release.value = 0.2;
    pre.gain.value = 0.5; ws.curve = SND_curve(); ws.oversample = 'none';
    inp.connect(hp); hp.connect(comp); comp.connect(pre); pre.connect(ws); ws.connect(opt.output || ctx.destination);
    // 第 41 批（Nick「音樂很破」）：背景音樂自己一條：不跟引擎一起進壓縮器、軟削波（以前引擎大聲的時候音樂被壓、被削，聽起來破），只有一個很輕的限幅；音量、靜音跟總輸出一樣
    const mus = ctx.createGain(), mlim = ctx.createDynamicsCompressor();
    mus.gain.value = S.muted ? 0 : S.vol; mlim.threshold.value = -4; mlim.knee.value = 4; mlim.ratio.value = 12; mlim.attack.value = 0.005; mlim.release.value = 0.25;
    mus.connect(mlim); mlim.connect(opt.output || ctx.destination);
    S.ctx = ctx; S.inp = inp; S.mus = mus; S.nodes = [inp, hp, comp, pre, ws, mus, mlim];
    if (S.rec) for (const v of S.voices) if (!v.live) { v.live = true; S.rec.n++; } // resume() 之前就建好的聲音
    return ctx;
  }
  async function init() {
    const ctx = S.ctx;
    let mode = 'off';
    if (opt.worklet !== false && ctx.audioWorklet && typeof AudioWorkletNode === 'function') {
      try { await SND_load(ctx); mode = 'worklet'; } catch (e) { warn(e); }
    }
    if (mode === 'off' && opt.script !== false && typeof ctx.createScriptProcessor === 'function') mode = 'script';
    S.mode = mode;
    for (const v of S.voices) if (!v.src) build(v);
    return mode !== 'off';
  }
  function build(v) {
    if (S.gone || v.dead || v.src || !S.ctx) return;
    const ctx = S.ctx;
    try {
      let src = null;
      const seed = (Math.random() * 4294967296) >>> 0;
      if (S.mode === 'worklet') {
        try {
          src = new AudioWorkletNode(ctx, SND_name, { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [1], processorOptions: { P: v.P, seed } });
          v.prm = {};
          for (const [n] of SND_PARAMS) v.prm[n] = src.parameters.get(n);
          src.onprocessorerror = () => warn('processor error');
        } catch (e) { warn(e); src = null; v.prm = null; if (opt.script !== false && typeof ctx.createScriptProcessor === 'function') S.mode = 'script'; }
      }
      if (!src && S.mode === 'script') {
        const core = SND_core({ ...v.P, smooth: 0.035 }, ctx.sampleRate, seed);
        src = ctx.createScriptProcessor(4096, 1, 1);
        src.onaudioprocess = (e) => {
          const b = e.outputBuffer, d = b.getChannelData(0);
          try { core.render(d, d.length); } catch { d.fill(0); }
          for (let k = 1; k < b.numberOfChannels; k++) b.getChannelData(k).set(d);
        };
        v.core = core;
      }
      if (!src) return;
      v.src = src; v.g = ctx.createGain(); v.g.gain.value = v.gain;
      try { v.pn = ctx.createStereoPanner(); v.pn.pan.value = v.pan; } catch { v.pn = null; }
      src.connect(v.g);
      if (v.pn) { v.g.connect(v.pn); v.pn.connect(S.inp); } else v.g.connect(S.inp);
      v.sent = {}; push(v);
    } catch (e) { warn(e); }
  }
  // 把最新的狀態送給合成器
  function push(v) {
    const s = v.st;
    if (v.prm) {
      for (const n of ['rpm', 'throttle', 'speed', 'limit']) if (v.sent[n] !== s[n]) { v.sent[n] = s[n]; v.prm[n].value = s[n]; }
    } else if (v.core) v.core.set(s.rpm, s.throttle, s.speed, s.limit, 1);
  }
  // 收掉一個聲音：先淡出（合成器自己 0.1 秒內收到 0），再拔線
  function kill(v) {
    if (v.dead) return;
    v.dead = true;
    S.voices = S.voices.filter((x) => x !== v);
    if (S.rec && v.live) { v.live = false; S.rec.n = Math.max(0, S.rec.n - 1); }
    try {
      if (v.prm) v.prm.gate.value = 0; else if (v.core) v.core.set(NaN, NaN, NaN, NaN, 0);
      const src = v.src, nodes = [v.src, v.g, v.pn].filter(Boolean);
      const off = () => { try { if (v.core && src) src.onaudioprocess = null; } catch { /* 算了 */ } nodes.forEach((n) => { try { n.disconnect(); } catch { /* 算了 */ } }); };
      if (!src) off(); else setTimeout(off, v.core ? 450 : 200); // ScriptProcessor 有兩格（約 0.2 秒）的延遲
    } catch (e) { warn(e); }
    idleCheck();
  }
  // 沒有聲音在用就讓 AudioContext 睡覺（共用的那個才管；同一頁別的 createEngineAudio 還在響就不睡）
  function idleCheck() {
    clearTimeout(S.idleT);
    const rec = S.rec;
    if (opt.context || !S.ctx || !rec || rec.n > 0) return;
    S.idleT = setTimeout(() => { try { if (rec.n <= 0 && rec.ctx === S.ctx && S.ctx.state === 'running') S.ctx.suspend(); } catch { /* 算了 */ } }, 2500);
  }
  function wake() {
    try { if (!opt.context && S.ctx && S.ctx.state === 'suspended' && !(typeof document !== 'undefined' && document.hidden)) S.ctx.resume().catch(() => {}); } catch { /* 算了 */ }
  }
  function resume() {
    try {
      if (S.gone) return Promise.resolve(false);
      const ctx = ensureCtx();
      if (!ctx) return Promise.resolve(false);
      crashPrerender(); // 撞車聲先在背景算好
      let r = Promise.resolve();
      const offline = typeof OfflineAudioContext === 'function' && ctx instanceof OfflineAudioContext;
      if (!offline && ctx.state !== 'running') {
        try { // iOS：在手勢裡放一小段靜音才解鎖
          const b = ctx.createBuffer(1, 1, ctx.sampleRate), s = ctx.createBufferSource();
          s.buffer = b; s.connect(ctx.destination); s.start(0);
        } catch { /* 算了 */ }
        try { r = ctx.resume() || r; } catch (e) { warn(e); }
      }
      if (!S.ready) S.ready = init().catch((e) => { warn(e); return false; });
      return Promise.all([Promise.resolve(r).catch(() => {}), S.ready]).then(([, ok]) => !!ok && (offline || ctx.state === 'running'), () => false);
    } catch (e) { warn(e); return Promise.resolve(false); }
  }
  function voice(key, o = {}) {
    let P;
    try { P = SND_profile(key, o && o.parts); } catch (e) { warn(e); P = SND_profile('supra', []); }
    const v = { key, P, gain: num(o && o.gain, 1), pan: num(o && o.pan, 0), st: null, src: null, g: null, pn: null, prm: null, core: null, dead: false, live: false, sh: 0, bl: 0 };
    v.st = { rpm: v.P.idle, throttle: 0, speed: -1, limit: 1 };
    const api = {
      key,
      set(s) {
        try {
          if (v.dead || !s) return;
          const st = v.st;
          if (typeof s.rpm === 'number' && isFinite(s.rpm)) st.rpm = Math.max(0, Math.min(1.2, s.rpm));
          if (typeof s.throttle === 'number' && isFinite(s.throttle)) st.throttle = Math.max(0, Math.min(1, s.throttle));
          if (typeof s.speed === 'number' && isFinite(s.speed)) st.speed = Math.max(-1, Math.min(200, s.speed));
          if (typeof s.limit === 'number' && isFinite(s.limit)) st.limit = Math.max(0.2, Math.min(1.2, s.limit));
          if (v.src) push(v);
        } catch (e) { warn(e); }
      },
      shift() {
        try {
          if (v.dead) return;
          v.sh++;
          if (v.prm) v.prm.shift.value = v.sh; else if (v.core) v.core.shift();
        } catch (e) { warn(e); }
      },
      blip() { // 第 97 批：手排降檔接上那一下（不斷油、轉速滑上去）
        try {
          if (v.dead) return;
          v.bl++;
          if (v.prm && v.prm.blip) v.prm.blip.value = v.bl; else if (v.core) v.core.blip(); else if (v.prm) v.prm.shift.value = ++v.sh;
        } catch (e) { warn(e); }
      },
      setGain(g) {
        try {
          v.gain = Math.max(0, num(g, v.gain));
          if (v.g) { const t = S.ctx.currentTime; v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(v.gain, t, 0.03); }
        } catch (e) { warn(e); }
      },
      setPan(p) {
        try {
          v.pan = Math.max(-1, Math.min(1, num(p, v.pan)));
          if (v.pn) { const t = S.ctx.currentTime; v.pn.pan.cancelScheduledValues(t); v.pn.pan.setTargetAtTime(v.pan, t, 0.03); }
        } catch (e) { warn(e); }
      },
      dispose() { kill(v); },
      get alive() { return !v.dead; }, get gain() { return v.gain; }, // 第 89 批：gain（點火的時候 0，發動了 1；測試看）
    };
    try {
      if (S.gone) { v.dead = true; return api; }
      while (S.voices.length >= maxV) kill(S.voices[0]); // 同時最多兩個
      S.voices.push(v);
      if (S.rec) { v.live = true; S.rec.n++; }
      clearTimeout(S.idleT);
      if (S.mode === 'worklet' || S.mode === 'script') { build(v); wake(); }
    } catch (e) { warn(e); }
    return api;
  }
  // ---- 升降機的馬達（第 2 批）：開鎖／落鎖「喀」（低頻的碰＋金屬的咔＋一點點共鳴）、馬達（鋸齒波低通＋低八度＋小小的電機哨音＋液壓的沙沙聲，11 Hz 的脈動）----
  function noiseBuf(ctx) {
    if (S.noise && S.noise.sampleRate === ctx.sampleRate) return S.noise;
    const n = Math.round(ctx.sampleRate), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    let r = 0x9e3779b9; for (let i = 0; i < n; i++) { r ^= r << 13; r ^= r >>> 17; r ^= r << 5; d[i] = (r | 0) * 4.656612873077393e-10; }
    return (S.noise = b);
  }
  function clunk(ctx, dst, t, lvl, keep) {
    const env = (g, a, T) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(a, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + T); };
    const o = ctx.createOscillator(), og = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(125, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.14);
    env(og, 0.95 * lvl, 0.24); o.connect(og); og.connect(dst); o.start(t); o.stop(t + 0.26);
    const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), ng = ctx.createGain(); n.buffer = noiseBuf(ctx); f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 1.2;
    env(ng, 0.8 * lvl, 0.07); n.connect(f); f.connect(ng); ng.connect(dst); n.start(t, 0.1 + 0.6 * Math.random()); n.stop(t + 0.09);
    keep.push(o, og, n, f, ng);
    for (const [hz, a] of [[690, 0.07], [1170, 0.045]]) { const r = ctx.createOscillator(), rg = ctx.createGain(); r.frequency.value = hz; env(rg, a * lvl, 0.32); r.connect(rg); rg.connect(dst); r.start(t); r.stop(t + 0.34); keep.push(r, rg); }
  }
  function lift(o = {}) {
    const h = { alive: false, stop() {} };
    try {
      if (S.gone) return h;
      const ctx = ensureCtx(); if (!ctx) return h;
      wake(); clearTimeout(S.idleT);
      const t0 = Math.max(ctx.currentTime, num(o.at, 0)) + 0.01, keep = [];
      const out = ctx.createGain(); out.gain.value = Math.max(0, num(o.gain, 1)); out.connect(S.inp); keep.push(out);
      const hum = ctx.createGain(), rip = ctx.createGain(); hum.gain.setValueAtTime(0, t0); hum.gain.setValueAtTime(0, t0 + 0.5); hum.gain.linearRampToValueAtTime(1, t0 + 0.9);
      rip.gain.value = 0.88; rip.connect(hum); hum.connect(out); keep.push(hum, rip);
      const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 11; lg.gain.value = 0.12; lfo.connect(lg); lg.connect(rip.gain); keep.push(lfo, lg); // 馬達的脈動
      const saw = ctx.createOscillator(), lp = ctx.createBiquadFilter(), sg = ctx.createGain(); saw.type = 'sawtooth'; lp.type = 'lowpass'; lp.frequency.value = 480; lp.Q.value = 0.9; sg.gain.value = 0.2;
      saw.frequency.setValueAtTime(58, t0); saw.frequency.setValueAtTime(58, t0 + 0.5); saw.frequency.linearRampToValueAtTime(98, t0 + 1.15);
      saw.connect(lp); lp.connect(sg); sg.connect(rip); keep.push(saw, lp, sg);
      const sub = ctx.createOscillator(), bg = ctx.createGain(); sub.frequency.setValueAtTime(29, t0); sub.frequency.setValueAtTime(29, t0 + 0.5); sub.frequency.linearRampToValueAtTime(49, t0 + 1.15); bg.gain.value = 0.24;
      sub.connect(bg); bg.connect(rip); keep.push(sub, bg);
      const wh = ctx.createOscillator(), wg = ctx.createGain(); wh.frequency.setValueAtTime(360, t0); wh.frequency.setValueAtTime(360, t0 + 0.5); wh.frequency.linearRampToValueAtTime(590, t0 + 1.25); wg.gain.value = 0.018;
      wh.connect(wg); wg.connect(rip); keep.push(wh, wg);
      const ns = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), nsg = ctx.createGain(); ns.buffer = noiseBuf(ctx); ns.loop = true; bp.type = 'bandpass'; bp.frequency.value = 820; bp.Q.value = 0.7; nsg.gain.value = 0.05;
      ns.connect(bp); bp.connect(nsg); nsg.connect(rip); keep.push(ns, bp, nsg);
      for (const x of [lfo, saw, sub, wh, ns]) x.start(t0);
      clunk(ctx, out, t0, 1, keep); clunk(ctx, out, t0 + 0.52, 0.4, keep); // 開鎖、框開始動
      if (S.rec) S.rec.n++;
      let done = false;
      const T = setTimeout(() => h.stop(), Math.max(1, num(o.max, 20)) * 1000);
      h.alive = true;
      h.stop = (when) => {
        try {
          if (done) return; done = true; h.alive = false; clearTimeout(T);
          const t1 = Math.max(ctx.currentTime, num(when, 0)) + 0.01;
          for (const [p, v] of [[hum.gain, 0], [saw.frequency, 50], [sub.frequency, 25], [wh.frequency, 300]]) {
            if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t1); else { p.cancelScheduledValues(t1); p.setValueAtTime(p.value, t1); }
            p.linearRampToValueAtTime(v, t1 + 0.32);
          }
          clunk(ctx, out, t1 + 0.3, 0.9, keep); // 落鎖
          for (const x of [lfo, saw, sub, wh, ns]) x.stop(t1 + 0.7);
          setTimeout(() => {
            for (const x of keep) try { x.disconnect(); } catch { /* 算了 */ }
            if (S.rec) { S.rec.n = Math.max(0, S.rec.n - 1); idleCheck(); }
          }, Math.max(0, (t1 + 0.8 - ctx.currentTime) * 1000) + 100);
        } catch (e) { warn(e); }
      };
    } catch (e) { warn(e); }
    return h;
  }
  // ---- 第 89 批（Nick「車子發動要有點火」）：點火：鑰匙「喀」→ 起動馬達的電磁開關「喀噠」→ 起動馬達轉（鋸齒波低通＋齒輪的嘰聲），
  // 每壓縮一缸就「嗯」一下（馬達被頂住：慢一點、大聲一點、低低的一下）；引擎發動了（stop()）馬達很快停掉，接著是引擎聲（town.src.js 把 voice 的音量打開）。
  // starter({ key, dur, gain })：dur 秒後自己停（沒叫 stop 的話）；key 照引擎幾缸算壓縮的快慢（單缸的慢慢「嗯—嗯」、V8 很密）
  function starter(o = {}) {
    const h = { alive: false, stop() {} };
    try {
      if (S.gone) return h;
      const ctx = ensureCtx(); if (!ctx) return h;
      wake(); clearTimeout(S.idleT);
      const hi = o.key === 'aventador', sf = hi ? 1.26 : 1, wk = hi ? 0.82 : 1; // AV12 的起動齒輪約 900～1350 Hz，V12 壓縮很密
      let ncyl = 4; try { const P = SND_profile(o.key || 'supra', []); ncyl = Array.isArray(P.fire) && P.fire.length ? P.fire.length : 4; } catch { /* 照 4 缸 */ }
      const dur = Math.max(0.3, Math.min(2, num(o.dur, 0.85))), t0 = ctx.currentTime + 0.01, tm = t0 + 0.09, keep = [];
      const out = ctx.createGain(); out.gain.value = 0.4 * Math.max(0, num(o.gain, 1)); out.connect(S.inp); keep.push(out); // 0.4：轉的時候比怠速大約 10 dB（量過：1.0 的時候大 18 dB，太吵）
      // 鑰匙「喀」（短短的高頻）＋電磁開關「喀噠」
      { const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); n.buffer = noiseBuf(ctx); f.type = 'bandpass'; f.frequency.value = 3200; f.Q.value = 2;
        g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.22, t0 + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.03);
        n.connect(f); f.connect(g); g.connect(out); n.start(t0, 0.3); n.stop(t0 + 0.04); keep.push(n, f, g); }
      clunk(ctx, out, tm - 0.02, 0.32, keep);
      // 起動馬達：轉起來（0.1 秒）、每次壓縮慢一下
      const mot = ctx.createGain(), mod = ctx.createGain(); mot.gain.setValueAtTime(0, tm); mot.gain.linearRampToValueAtTime(1, tm + 0.08); mod.gain.value = 0.6; mod.connect(mot); mot.connect(out); keep.push(mot, mod);
      const saw = ctx.createOscillator(), lp = ctx.createBiquadFilter(), sg = ctx.createGain(); saw.type = 'sawtooth'; lp.type = 'lowpass'; lp.frequency.value = 1000; lp.Q.value = 0.8; sg.gain.value = 0.26;
      saw.connect(lp); lp.connect(sg); sg.connect(mod); keep.push(saw, lp, sg);
      const wh = ctx.createOscillator(), wf = ctx.createBiquadFilter(), wg = ctx.createGain(); wh.type = 'square'; wf.type = 'bandpass'; wf.frequency.value = 1500 * wk; wf.Q.value = 3; wg.gain.value = hi ? 0.055 : 0.035; // 齒輪的嘰聲
      wh.connect(wf); wf.connect(wg); wg.connect(mod); keep.push(wh, wf, wg);
      const ns = ctx.createBufferSource(), nb = ctx.createBiquadFilter(), ng = ctx.createGain(); ns.buffer = noiseBuf(ctx); ns.loop = true; nb.type = 'bandpass'; nb.frequency.value = 700; nb.Q.value = 0.8; ng.gain.value = 0.05;
      ns.connect(nb); nb.connect(ng); ng.connect(mod); keep.push(ns, nb, ng);
      const thump = ctx.createOscillator(), tg = ctx.createGain(); thump.type = 'sine'; thump.frequency.value = 52; tg.gain.value = 0; thump.connect(tg); tg.connect(out); keep.push(thump, tg); // 每次壓縮低低的「嗯」
      saw.frequency.setValueAtTime(70 * sf, tm); wh.frequency.setValueAtTime(1100 * wk, tm); saw.frequency.linearRampToValueAtTime(118 * sf, tm + 0.1); wh.frequency.linearRampToValueAtTime(1650 * wk, tm + 0.1);
      // 曲軸約 200→250 rpm：一秒壓縮 rpm/60 × 缸數/2 次（AV12 約 20～26，其他最多 16）
      const fc = (k) => Math.max(3.5, Math.min(hi ? 26 : 16, ((200 + 60 * k) / 60) * (ncyl / 2)));
      const end = t0 + dur;
      for (let t = tm + 0.12, k = 0; t < end - 0.02; k++) {
        const T = 1 / fc((t - tm) / dur), tp = t + T * 0.3;
        mod.gain.setValueAtTime(0.55, t); mod.gain.linearRampToValueAtTime(1, tp); mod.gain.linearRampToValueAtTime(0.55, t + T);
        saw.frequency.setValueAtTime((118 + 14 * k / 8) * sf, t); saw.frequency.linearRampToValueAtTime((100 + 14 * k / 8) * sf, tp); saw.frequency.linearRampToValueAtTime((118 + 14 * k / 8) * sf, t + T);
        tg.gain.setValueAtTime(0, t); tg.gain.linearRampToValueAtTime(0.2, tp); tg.gain.linearRampToValueAtTime(0, t + T * 0.85);
        t += T;
      }
      for (const x of [saw, wh, ns, thump]) x.start(tm);
      if (S.rec) S.rec.n++;
      let done = false;
      h.alive = true;
      h.stop = () => {
        try {
          if (done) return; done = true; h.alive = false; clearTimeout(TT);
          const t1 = Math.max(ctx.currentTime, tm) + 0.005;
          for (const p of [mot.gain, saw.frequency, wh.frequency, tg.gain]) { if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t1); else { p.cancelScheduledValues(t1); p.setValueAtTime(p.value, t1); } }
          mot.gain.linearRampToValueAtTime(0, t1 + 0.07); tg.gain.linearRampToValueAtTime(0, t1 + 0.03); saw.frequency.linearRampToValueAtTime(160, t1 + 0.07); wh.frequency.linearRampToValueAtTime(2100, t1 + 0.07); // 引擎接手：馬達被甩開一下就停
          for (const x of [saw, wh, ns, thump]) x.stop(t1 + 0.12);
          setTimeout(() => {
            for (const x of keep) try { x.disconnect(); } catch { /* 算了 */ }
            if (S.rec) { S.rec.n = Math.max(0, S.rec.n - 1); idleCheck(); }
          }, Math.max(0, (t1 + 0.2 - ctx.currentTime) * 1000) + 100);
        } catch (e) { warn(e); }
      };
      const TT = setTimeout(() => h.stop(), (dur + 0.05) * 1000);
    } catch (e) { warn(e); }
    return h;
  }
  // ---- 第 31 批：環境聲（出門就有，下車走路也有）：風（低通雜訊，一陣一陣）、白天的鳥叫（兩三聲的啾啾）、晚上的蟲叫（4.3 kHz 一秒 28 下）、路上最近 3 台車的引擎（鋸齒波低通＋低八度，照距離變小、照左右分邊）----
  // set({ wind, birds, crickets, cars: [{ d, pan, v }] })：每 0.1 秒叫一次就好；數字都用 setTargetAtTime 慢慢到（不會卡卡的）
  const AMB_V = { n: 3, car: 0.26, carD: 15, wind: 0.045, birds: 0.022, cric: 0.011, bird0: 5, bird1: 14, rain: 0.08, rainHp: 500, rainLp: 7000, rainLpIn: 1600 }; // 第 38 批（Nick「鳥叫聲太多了」）：鳥 0.035 → 0.022，每 5–14 秒才叫一聲（以前 1.6–4 秒）
  function ambient() {
    const h = { alive: false, last: null, set() {}, dispose() {} };
    try {
      if (S.gone) return h;
      const ctx = ensureCtx(); if (!ctx) return h;
      wake(); clearTimeout(S.idleT);
      const t0 = ctx.currentTime + 0.01, keep = [], tgt = (p, v, T = 0.25) => p.setTargetAtTime(v, ctx.currentTime, T);
      const out = ctx.createGain(); out.gain.setValueAtTime(0, t0); out.gain.setTargetAtTime(1, t0, 0.8); out.connect(S.inp); keep.push(out);
      // 風
      const ns = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), wg = ctx.createGain(), wl = ctx.createGain(); ns.buffer = noiseBuf(ctx); ns.loop = true; lp.type = 'lowpass'; lp.frequency.value = 380; lp.Q.value = 0.4;
      wg.gain.value = 1; wl.gain.value = 0; ns.connect(lp); lp.connect(wg); wg.connect(wl); wl.connect(out); keep.push(ns, lp, wg, wl);
      const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.13; lg.gain.value = 0.45; lfo.connect(lg); lg.connect(wg.gain); keep.push(lfo, lg); // 一陣一陣（0.55–1.45）
      // 雨（第 47 批）：雜訊去掉低的、高的＝沙沙聲；坐在車裡（打在車頂）低通多一點、悶悶的；從雜訊的別的地方開始放（跟風不一樣）
      const rs = ctx.createBufferSource(), rh = ctx.createBiquadFilter(), rlp = ctx.createBiquadFilter(), rl = ctx.createGain(); rs.buffer = ns.buffer; rs.loop = true; rs.playbackRate.value = 0.87; rh.type = 'highpass'; rh.frequency.value = AMB_V.rainHp; rh.Q.value = 0.5;
      rlp.type = 'lowpass'; rlp.frequency.value = AMB_V.rainLp; rlp.Q.value = 0.5; rl.gain.value = 0; rs.connect(rh); rh.connect(rlp); rlp.connect(rl); rl.connect(out); keep.push(rs, rh, rlp, rl);
      // 蟲（晚上）
      const cr = ctx.createOscillator(), cg = ctx.createGain(), ct = ctx.createOscillator(), ctg = ctx.createGain(), cl = ctx.createGain();
      cr.type = 'sine'; cr.frequency.value = 4300; ct.type = 'square'; ct.frequency.value = 28; cg.gain.value = 0.5; ctg.gain.value = 0.5; cl.gain.value = 0;
      ct.connect(ctg); ctg.connect(cg.gain); cr.connect(cg); cg.connect(cl); cl.connect(out); keep.push(cr, cg, ct, ctg, cl); // 音量 0.5 ± 0.5 ＝ 嗶、嗶、嗶
      // 車
      const cars = [];
      for (let i = 0; i < AMB_V.n; i++) {
        const o = ctx.createOscillator(), o2 = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(); let pn = null;
        o.type = 'sawtooth'; o.frequency.value = 70; o2.type = 'triangle'; o2.frequency.value = 35; f.type = 'lowpass'; f.frequency.value = 320; f.Q.value = 0.7; g.gain.value = 0;
        o.connect(f); o2.connect(f); f.connect(g);
        try { pn = ctx.createStereoPanner(); g.connect(pn); pn.connect(out); } catch { g.connect(out); }
        keep.push(o, o2, f, g); if (pn) keep.push(pn);
        cars.push({ o, o2, g, pn });
      }
      for (const x of [ns, lfo, cr, ct]) x.start(t0); rs.start(t0, (ns.buffer.duration || 2) * 0.5); for (const c of cars) { c.o.start(t0); c.o2.start(t0); }
      // 鳥：每 5–14 秒叫一聲（白天才叫；頁面藏起來不叫）；第 38 批：以前 1.6–4 秒，太多了
      let birds = 0, bT = 0, done = false;
      const chirp = () => {
        if (done) return;
        bT = setTimeout(chirp, (AMB_V.bird0 + Math.random() * (AMB_V.bird1 - AMB_V.bird0)) * 1000);
        if (birds < 0.05 || (typeof document !== 'undefined' && document.hidden)) return;
        const t = ctx.currentTime + 0.02, n = 1 + Math.floor(Math.random() * 2.5), f0 = 2400 + Math.random() * 900, pan = Math.random() * 1.4 - 0.7;
        const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; let pn = null; try { pn = ctx.createStereoPanner(); pn.pan.value = pan; } catch { /* 算了 */ }
        g.gain.setValueAtTime(0.0001, t);
        for (let i = 0; i < n; i++) { const a = t + i * 0.16; o.frequency.setValueAtTime(f0, a); o.frequency.exponentialRampToValueAtTime(f0 * 1.35, a + 0.05); o.frequency.exponentialRampToValueAtTime(f0 * 0.95, a + 0.11);
          g.gain.exponentialRampToValueAtTime(AMB_V.birds * birds, a + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, a + 0.12); }
        o.connect(g); if (pn) { g.connect(pn); pn.connect(out); } else g.connect(out); o.start(t); o.stop(t + n * 0.16 + 0.05);
        o.onended = () => { try { o.disconnect(); g.disconnect(); pn?.disconnect(); } catch { /* 算了 */ } };
      };
      bT = setTimeout(chirp, 3000);
      if (S.rec) S.rec.n++;
      h.alive = true;
      h.set = (o = {}) => {
        if (done) return; h.last = o; wake();
        tgt(wl.gain, AMB_V.wind * Math.max(0, Math.min(1.5, num(o.wind, 1))), 0.6);
        tgt(cl.gain, AMB_V.cric * Math.max(0, Math.min(1, num(o.crickets, 0))), 0.8);
        tgt(rl.gain, AMB_V.rain * Math.max(0, Math.min(1, num(o.rain, 0))), 1.2); tgt(rlp.frequency, o.rainIn ? AMB_V.rainLpIn : AMB_V.rainLp, 0.3); // 第 47 批：雨聲
        birds = Math.max(0, Math.min(1, num(o.birds, 0)));
        const L = Array.isArray(o.cars) ? o.cars : [];
        for (let i = 0; i < cars.length; i++) {
          const c = cars[i], s = L[i], d = s ? num(s.d, 1e9) : 1e9, v = s ? Math.abs(num(s.v, 0)) : 0;
          const gain = d > 80 ? 0 : AMB_V.car / (1 + (d / AMB_V.carD) * (d / AMB_V.carD)) * (0.55 + Math.min(1, v / 18) * 0.45);
          tgt(c.g.gain, gain, 0.2);
          if (gain > 0) { const hz = 48 + Math.min(42, v) * 3.1; tgt(c.o.frequency, hz, 0.3); tgt(c.o2.frequency, hz / 2, 0.3); if (c.pn) tgt(c.pn.pan, Math.max(-1, Math.min(1, num(s.pan, 0))), 0.25); }
        }
      };
      h.dispose = () => {
        try {
          if (done) return; done = true; h.alive = false; clearTimeout(bT);
          const t1 = ctx.currentTime; out.gain.cancelScheduledValues(t1); out.gain.setTargetAtTime(0, t1, 0.12);
          setTimeout(() => {
            for (const x of [ns, lfo, cr, ct, rs]) try { x.stop(); } catch { /* 算了 */ }
            for (const c of cars) { try { c.o.stop(); c.o2.stop(); } catch { /* 算了 */ } }
            for (const x of keep) try { x.disconnect(); } catch { /* 算了 */ }
            if (S.rec) { S.rec.n = Math.max(0, S.rec.n - 1); idleCheck(); }
          }, 600);
        } catch (e) { warn(e); }
      };
    } catch (e) { warn(e); }
    return h;
  }
  // ---- 第 34 批：背景音樂（Nick 2026-10-24「可以有點背景音樂嗎?」）：程式自己彈的，沒有用任何音樂檔（沒有版權問題）
  //   出門就放（開車、走路），跟引擎聲同一條總輸出（靜音、音量一起）；頁面藏起來就先不排音符；set({ level })：房子裡面小聲一點
  //   第 36 批（Nick 2026-10-25「音樂可以改成輕快一點 有賽車感的嗎 開車跟走路音樂換一下」）：兩首，set({ style }) 在下一小節換
  //   走路 'walk'（原本那首）：92 BPM、C 大調，8 小節一段的和弦（C G Am F C G F G）：墊底的和弦（三角波過低通，慢慢進慢慢出）、貝斯（正弦，1、3 拍）、
  //     五聲音階的小旋律（正弦＋三角波的撥弦，每 16 小節換一段，照種子亂數走：每次聽到的不太一樣）、很輕的踩鈸（高通雜訊，反拍）
  //   開車 'drive'（賽車感）：128 BPM、A 小調（Am F C G ／ Am F G G）：大鼓每拍（正弦從 160 掉到 42 Hz）、小鼓 2、4 拍（雜訊過帶通＋一點 190 Hz）、
  //     踩鈸每半拍（反拍重）、貝斯鋸齒波過低通跑八分音符（第 4、8 個半拍跳高八度）、和弦鋸齒波切分短音（2、4 拍的後半拍）、
  //     十六分音符的琶音（方波過低通：和弦音上上下下＋小調五聲音階的過門，每 8 小節換一段）
  const MUS = { vol: 0.085, look: 0.45,
    walk: { bpm: 92, pad: 0.055, bass: 0.1, pluck: 0.075, hat: 0.02 },
    drive: { bpm: 128, kick: 0.2, snare: 0.08, hat: 0.024, bass: 0.12, stab: 0.038, arp: 0.048 } }; // 開車那首的音大多很短，數字大一點才跟走路那首差不多大聲（量過 RMS）
  const MUS_CH = [[60, 64, 67], [59, 62, 67], [57, 60, 64], [57, 60, 65], [60, 64, 67], [59, 62, 67], [57, 60, 65], [59, 62, 67]], MUS_ROOT = [36, 43, 45, 41, 36, 43, 41, 43], MUS_PENT = [60, 62, 64, 67, 69, 72, 74, 76, 79, 81];
  const DRV_CH = [[57, 60, 64], [53, 57, 60], [60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60], [55, 59, 62], [55, 59, 62]], DRV_ROOT = [33, 29, 36, 31, 33, 29, 31, 31], DRV_PENT = [57, 60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84];
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  function music(style0) {
    const h = { alive: false, set() {}, dispose() {}, get bar() { return bar; } };
    let bar = 0, sb = 0, cur = style0 === 'drive' ? 'drive' : 'walk', want = cur; // bar：總共排了幾小節；sb：這首從頭數（換首歸 0，從和弦的第 1 小節開始）
    try {
      if (S.gone) return h;
      const ctx = ensureCtx(); if (!ctx) return h;
      wake(); clearTimeout(S.idleT);
      const t0 = ctx.currentTime + 0.05, keep = [];
      const out = ctx.createGain(); out.gain.setValueAtTime(0, t0); out.gain.setTargetAtTime(MUS.vol, t0, 1.2); out.connect(S.mus || S.inp); keep.push(out);
      const lp = (f, q, dest = out) => { const x = ctx.createBiquadFilter(); x.type = 'lowpass'; x.frequency.value = f; x.Q.value = q; x.connect(dest); keep.push(x); return x; };
      const padLp = lp(900, 0.3), plLp = lp(2600, 0.2);
      const hatHp = ctx.createBiquadFilter(); hatHp.type = 'highpass'; hatHp.frequency.value = 6500; hatHp.connect(out); keep.push(hatHp);
      const bassLp = lp(460, 3), stabLp = lp(1500, 0.6), arpLp = lp(2400, 0.4);
      const snBp = ctx.createBiquadFilter(); snBp.type = 'bandpass'; snBp.frequency.value = 1900; snBp.Q.value = 0.7; snBp.connect(out); keep.push(snBp);
      let rng = 1, seed = 7; const rnd = () => { rng = (rng * 1664525 + 1013904223) >>> 0; return rng / 4294967296; };
      const drop = (n, g) => { n.onended = () => { try { n.disconnect(); g.disconnect(); } catch { /* 算了 */ } }; };
      let mel = null; // 走路：這 16 小節的旋律：每小節 8 個半拍 [音（MIDI）或 null]
      const makeMel = () => { rng = seed * 2654435761 >>> 0; seed++; mel = []; let i = 3;
        for (let b = 0; b < 16; b++) { const row = [], ch = MUS_CH[b % 8]; for (let k = 0; k < 8; k++) {
          const rest = k % 2 ? rnd() < 0.55 : rnd() < 0.2; if (rest) { row.push(null); continue; }
          i += rnd() < 0.5 ? -1 : 1; if (rnd() < 0.25) i += rnd() < 0.5 ? -1 : 1; i = Math.max(1, Math.min(MUS_PENT.length - 2, i)); let n = MUS_PENT[i];
          if (k === 0 || k === 4) { let best = n, bd = 99; for (const c of ch) for (const o of [0, 12]) { const d = Math.abs(c + o - n); if (d < bd) { bd = d; best = c + o; } } n = best; i = Math.max(0, MUS_PENT.indexOf(n)); if (i < 0) i = 3; } // 重拍落在和弦音上
          row.push(n); } mel.push(row); } };
      let arp = null, dseed = 3; // 開車：這 8 小節的琶音：每小節 16 個十六分音符 [音或 null]
      const makeArp = () => { rng = dseed * 2246822519 >>> 0; dseed++; arp = [];
        for (let b = 0; b < 8; b++) { const ch = DRV_CH[b], tones = [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[0] + 24], up = rnd() < 0.6, row = []; let j = up ? 0 : 3;
          for (let k = 0; k < 16; k++) {
            if (k % 4 === 3 && rnd() < 0.35) { row.push(null); continue; } // 偶爾空一格（有呼吸）
            if (k % 4 === 2 && rnd() < 0.3) { const p = DRV_PENT[Math.max(0, Math.min(DRV_PENT.length - 1, DRV_PENT.indexOf(tones[j]) + (rnd() < 0.5 ? -1 : 1)))]; row.push(p > 0 ? p : tones[j]); continue; } // 過門：五聲音階隔壁的音
            row.push(tones[j]); j = up ? (j + 1) % 4 : (j + 3) % 4; if (k === 7 && rnd() < 0.5) j = up ? 3 : 0; }
          arp.push(row); } };
      makeMel(); makeArp();
      const tone = (type, f, t, a, dur, dest, g0, rel) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(g0, t + a); g.gain.setTargetAtTime(0.0001, t + dur, rel); o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + rel * 6); drop(o, g); };
      const hat = (t, g0, T = 0.045) => { const n = ctx.createBufferSource(), g = ctx.createGain(); n.buffer = noiseBuf(ctx); g.gain.setValueAtTime(g0, t); g.gain.exponentialRampToValueAtTime(0.0001, t + T); n.connect(g); g.connect(hatHp); n.start(t); n.stop(t + T + 0.02); drop(n, g); };
      const kick = (t, g0) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.09); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(g0, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3); o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.32); drop(o, g); };
      const snare = (t, g0) => { const n = ctx.createBufferSource(), g = ctx.createGain(); n.buffer = noiseBuf(ctx); g.gain.setValueAtTime(g0, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14); n.connect(g); g.connect(snBp); n.start(t); n.stop(t + 0.16); drop(n, g); tone('sine', 190, t, 0.002, 0.03, out, g0 * 0.8, 0.03); };
      const walkBar = (b, t) => {
        const beat = 60 / MUS.walk.bpm, W = MUS.walk, ch = MUS_CH[b % 8], root = MUS_ROOT[b % 8], L = 4 * beat;
        for (const m of ch) tone('triangle', hz(m), t, 0.35, L - 0.1, padLp, W.pad, 0.25); // 墊底
        for (const k of [0, 2]) tone('sine', hz(root), t + k * beat, 0.01, beat * 0.9, out, W.bass, 0.08); // 貝斯
        if (b % 16 === 0 && b > 0) makeMel();
        const row = mel[b % 16]; for (let k = 0; k < 8; k++) { const m = row[k]; if (m == null) continue; const tt = t + k * beat * 0.5; tone('sine', hz(m), tt, 0.008, 0.05, plLp, W.pluck, 0.11); tone('triangle', hz(m) * 2, tt, 0.008, 0.03, plLp, W.pluck * 0.18, 0.05); } // 撥弦
        for (let k = 0; k < 4; k++) hat(t + (k + 0.5) * beat, W.hat); // 踩鈸（反拍）
        return L;
      };
      const driveBar = (b, t) => {
        const beat = 60 / MUS.drive.bpm, D = MUS.drive, i = b % 8, ch = DRV_CH[i], root = DRV_ROOT[i], L = 4 * beat, e = beat / 2, s = beat / 4;
        for (let k = 0; k < 4; k++) kick(t + k * beat, D.kick); // 大鼓每拍
        snare(t + beat, D.snare); snare(t + 3 * beat, D.snare); if (i === 7) snare(t + 3.5 * beat, D.snare * 0.6); // 小鼓 2、4 拍（第 8 小節多一下過門）
        for (let k = 0; k < 8; k++) hat(t + k * e, k % 2 ? D.hat : D.hat * 0.5, k % 2 ? 0.06 : 0.03); // 踩鈸每半拍，反拍重
        for (let k = 0; k < 8; k++) { const m = root + (k === 3 || k === 7 ? 12 : 0); tone('sawtooth', hz(m), t + k * e, 0.004, e * 0.55, bassLp, D.bass, 0.03); } // 貝斯八分音符
        for (const k of [1.5, 3.5]) for (const m of ch) { tone('sawtooth', hz(m), t + k * beat, 0.004, e * 0.6, stabLp, D.stab, 0.04); tone('sawtooth', hz(m) * 1.004, t + k * beat, 0.004, e * 0.6, stabLp, D.stab * 0.6, 0.04); } // 和弦切分
        if (i === 0 && b > 0) makeArp();
        const row = arp[i]; for (let k = 0; k < 16; k++) { const m = row[k]; if (m == null) continue; tone('square', hz(m), t + k * s, 0.003, s * 0.5, arpLp, D.arp * (k % 4 ? 0.8 : 1), 0.03); } // 琶音
        return L;
      };
      let next = t0 + 0.2, done = false, level = 1;
      const tick = () => { if (done) return; const now = ctx.currentTime; if (typeof document !== 'undefined' && document.hidden) { next = Math.max(next, now + 0.2); return; } if (next < now - 0.5) next = now + 0.1;
        while (next < now + 0.6) { if (want !== cur) { cur = want; sb = 0; } next += cur === 'drive' ? driveBar(sb, next) : walkBar(sb, next); bar++; sb++; } };
      const iv = setInterval(tick, 150); tick();
      if (S.rec) S.rec.n++;
      h.alive = true;
      h.set = (o = {}) => { if (done) return; const v = Math.max(0, Math.min(3, num(o.level, 1))); if (v !== level) { level = v; out.gain.setTargetAtTime(MUS.vol * v, ctx.currentTime, 0.5); } if (o.style === 'drive' || o.style === 'walk') want = o.style; };
      Object.defineProperty(h, 'level', { get: () => level }); // 0＝關（開關）、0.35 房子裡、1 外面
      Object.defineProperty(h, 'style', { get: () => cur }); // 'walk'／'drive'（正在放的；換了在下一小節生效）
      h.dispose = () => {
        try {
          if (done) return; done = true; h.alive = false; clearInterval(iv);
          const t1 = ctx.currentTime; out.gain.cancelScheduledValues(t1); out.gain.setTargetAtTime(0, t1, 0.25);
          setTimeout(() => { for (const x of keep) try { x.disconnect(); } catch { /* 算了 */ } if (S.rec) { S.rec.n = Math.max(0, S.rec.n - 1); idleCheck(); } }, 1500);
        } catch (e) { warn(e); }
      };
    } catch (e) { warn(e); }
    return h;
  }
  // 撞車聲：金屬（4 種大小）＋玻璃（一種，音量看碎了多少）各算一次存起來（全部不到 1 MB）；同時最多 4 個
  //   第一次 resume() 之後在背景慢慢先算好（每 60 ms 算一個），撞的那一下就不用算
  const crashBuf = new Map(), crashes = [];
  const CRASH_KEYS = ['m0', 'm1', 'm2', 'm3', 'g'];
  function crashBuffer(key) {
    let buf = crashBuf.get(key);
    if (!buf && S.ctx) {
      const ctx = S.ctx, lv = +key[1] || 0;
      const d = key === 'g' ? SND_crash(ctx.sampleRate, 0.5, 1, 4321, 2) : SND_crash(ctx.sampleRate, (lv + 0.6) / 4, 0, 1234 + lv * 97, 1);
      buf = ctx.createBuffer(1, d.length, ctx.sampleRate); buf.getChannelData(0).set(d); crashBuf.set(key, buf);
    }
    return buf;
  }
  let crashPre = 0;
  function crashPrerender() { // 背景先算
    if (crashPre || S.gone) return;
    crashPre = 1;
    const next = (i) => { if (S.gone || i >= CRASH_KEYS.length) return; try { crashBuffer(CRASH_KEYS[i]); } catch (e) { warn(e); return; } setTimeout(() => next(i + 1), 60); };
    setTimeout(() => next(0), 400);
  }
  function crashPlay(buf, gain, pan, rate) {
    const ctx = S.ctx, src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = buf; src.playbackRate.value = rate; g.gain.value = gain;
    src.connect(g);
    let pn = null;
    try { pn = ctx.createStereoPanner(); pn.pan.value = pan; g.connect(pn); pn.connect(S.inp); } catch { g.connect(S.inp); }
    if (S.rec) S.rec.n++;
    src.onended = () => { const i = crashes.indexOf(src); if (i >= 0) crashes.splice(i, 1); try { src.disconnect(); g.disconnect(); if (pn) pn.disconnect(); } catch { /* 算了 */ } if (S.rec) { S.rec.n = Math.max(0, S.rec.n - 1); idleCheck(); } };
    while (crashes.length >= 4) { const c = crashes.shift(); try { c.stop(); } catch { /* 算了 */ } }
    crashes.push(src); src.start();
  }
  function crash(o = {}) {
    try {
      if (S.gone || !S.ctx || !S.inp) return;
      const k = Math.max(0, Math.min(1, num(o.strength, 0.5))), gl = Math.max(0, Math.min(1, num(o.glass, 0))), lv = Math.min(3, Math.floor(k * 4)), pan = Math.max(-1, Math.min(1, num(o.pan, 0)));
      wake();
      crashPlay(crashBuffer('m' + lv), 0.35 + 0.65 * k, pan, 0.93 + Math.random() * 0.14);
      if (gl > 0.05) crashPlay(crashBuffer('g'), 0.3 + 0.6 * gl, pan, 0.9 + Math.random() * 0.2);
    } catch (e) { warn(e); }
  }
  // 嘶嘶聲（一直循環的雜訊 → 帶通 2.8 kHz → 高通）；level 0 就淡出、1 秒後拔掉
  const hs = { src: null, g: null, off: 0, live: false };
  function hiss(level) {
    try {
      if (S.gone || !S.ctx || !S.inp) return;
      const ctx = S.ctx, lv = Math.max(0, Math.min(1, num(level, 0))), t = ctx.currentTime;
      clearTimeout(hs.off);
      if (lv <= 0) {
        if (hs.g) { hs.g.gain.setTargetAtTime(0, t, 0.15); hs.off = setTimeout(() => { try { hs.src.stop(); hs.src.disconnect(); hs.g.disconnect(); } catch { /* 算了 */ } hs.src = hs.g = null; if (hs.live && S.rec) { hs.live = false; S.rec.n = Math.max(0, S.rec.n - 1); idleCheck(); } }, 1000); }
        return;
      }
      if (!hs.src) {
        const n = ctx.sampleRate * 2, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
        let r = 0x1234567;
        for (let i = 0; i < n; i++) { r ^= r << 13; r ^= r >>> 17; r ^= r << 5; d[i] = ((r >>> 0) / 4294967296) * 2 - 1; }
        const src = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), hp = ctx.createBiquadFilter(), g = ctx.createGain();
        src.buffer = b; src.loop = true; bp.type = 'bandpass'; bp.frequency.value = 2800; bp.Q.value = 0.8; hp.type = 'highpass'; hp.frequency.value = 900; g.gain.value = 0;
        src.connect(bp); bp.connect(hp); hp.connect(g); g.connect(S.inp); src.start();
        hs.src = src; hs.g = g;
        if (S.rec && !hs.live) { hs.live = true; S.rec.n++; }
        wake();
      }
      hs.g.gain.setTargetAtTime(lv * 0.22, t, 0.2);
    } catch (e) { warn(e); }
  }
  // ---- 第 3 批（甩尾）：輪胎叫（雜訊 → 兩個很窄的帶通＋半個音高的鋸齒波（9 Hz 顫一顫：FM＋音量）；泥土：低通的沙沙）；level 0 就淡出、1 秒後拔掉 ----
  const sk = { n: null, off: 0, live: false };
  function skid(level, pitch, dirt) {
    try {
      if (S.gone || !S.ctx || !S.inp) return;
      const ctx = S.ctx, lv = Math.max(0, Math.min(1, num(level, 0))), p = Math.max(0, Math.min(1, num(pitch, 0.5))), t = ctx.currentTime;
      clearTimeout(sk.off);
      if (lv <= 0) {
        if (sk.n) {
          const N = sk.n; N.g.gain.setTargetAtTime(0, t, 0.08);
          sk.off = setTimeout(() => { try { for (const x of N.src) x.stop(); for (const x of N.all) x.disconnect(); } catch { /* 算了 */ } if (sk.n === N) sk.n = null; if (sk.live && S.rec) { sk.live = false; S.rec.n = Math.max(0, S.rec.n - 1); idleCheck(); } }, 1000);
        }
        return;
      }
      if (!sk.n) {
        const src = ctx.createBufferSource(), b1 = ctx.createBiquadFilter(), b2 = ctx.createBiquadFilter(), g1 = ctx.createGain(), g2 = ctx.createGain(), sq = ctx.createGain(), trem = ctx.createGain(), g = ctx.createGain();
        const osc = ctx.createOscillator(), ob = ctx.createBiquadFilter(), og = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain(), tl = ctx.createGain(), dl = ctx.createBiquadFilter(), dg = ctx.createGain();
        src.buffer = noiseBuf(ctx); src.loop = true; b1.type = b2.type = ob.type = 'bandpass'; b1.Q.value = 18; b2.Q.value = 12; ob.Q.value = 4; g1.gain.value = 3; g2.gain.value = 1.5; og.gain.value = 0.035;
        osc.type = 'sawtooth'; lfo.frequency.value = 9; lg.gain.value = 22; tl.gain.value = 0.15; trem.gain.value = 0.85; dl.type = 'lowpass'; dl.frequency.value = 700; dg.gain.value = 0; g.gain.value = 0;
        lfo.connect(lg); lg.connect(osc.frequency); lfo.connect(tl); tl.connect(trem.gain);
        src.connect(b1); src.connect(b2); b1.connect(g1); b2.connect(g2); g1.connect(sq); g2.connect(sq); osc.connect(ob); ob.connect(og); og.connect(sq);
        sq.connect(trem); trem.connect(g); src.connect(dl); dl.connect(dg); dg.connect(g); g.connect(S.inp);
        src.start(); osc.start(); lfo.start();
        sk.n = { g, b1, b2, osc, ob, sq, dg, src: [src, osc, lfo], all: [src, b1, b2, g1, g2, osc, ob, og, lfo, lg, tl, trem, dl, dg, sq, g] };
        if (S.rec && !sk.live) { sk.live = true; S.rec.n++; }
        wake();
      }
      const N = sk.n, f = 950 + 450 * p;
      N.b1.frequency.setTargetAtTime(f, t, 0.05); N.b2.frequency.setTargetAtTime(f * 1.87, t, 0.05); N.osc.frequency.setTargetAtTime(f * 0.5, t, 0.05); N.ob.frequency.setTargetAtTime(f, t, 0.05);
      N.sq.gain.setTargetAtTime(dirt ? 0.15 : 1, t, 0.1); N.dg.gain.setTargetAtTime(dirt ? 0.5 : 0, t, 0.1);
      N.g.gain.setTargetAtTime(0.32 * lv * (0.4 + 0.6 * lv), t, 0.04);
    } catch (e) { warn(e); }
  }
  function setMuted(m) {
    try {
      S.muted = !!m;
      if (S.inp) { const t = S.ctx.currentTime; for (const g of [S.inp.gain, S.mus.gain]) { g.cancelScheduledValues(t); g.setTargetAtTime(S.muted ? 0 : S.vol, t, 0.04); } }
      if (!S.muted) wake();
    } catch (e) { warn(e); }
  }
  function setVolume(x) {
    try {
      S.vol = Math.max(0, Math.min(1, num(x, S.vol)));
      if (S.inp && !S.muted) { const t = S.ctx.currentTime; for (const g of [S.inp.gain, S.mus.gain]) { g.cancelScheduledValues(t); g.setTargetAtTime(S.vol, t, 0.04); } }
    } catch (e) { warn(e); }
  }
  function dispose() {
    try {
      if (S.gone) return;
      for (const v of [...S.voices]) kill(v);
      hiss(0); skid(0); for (const c of crashes.splice(0)) { try { c.stop(); } catch { /* 算了 */ } }
      S.gone = true;
      const nodes = S.nodes;
      S.nodes = [];
      setTimeout(() => { for (const n of nodes) try { n.disconnect(); } catch { /* 算了 */ } }, 500); // 等聲音淡出
    } catch (e) { warn(e); }
  }
  return {
    resume, voice, lift, starter, crash, hiss, skid, ambient, music, setMuted, setVolume, dispose, // skid：第 3 批；ambient：第 31 批（環境聲）；music：第 34 批（背景音樂）；starter：第 89 批（點火）
    get muted() { return S.muted; },
    get volume() { return S.vol; },
    get mode() { return S.mode; }, // 'worklet'｜'script'｜'off'
    get context() { return S.ctx; },
    get input() { return S.inp; }, // 第 2 批：總輸出的入口（路上的車按喇叭接這裡：音量、靜音跟引擎聲一樣）；resume() 以前是 null
  };
}
// 測試用（離線渲染、分析）
createEngineAudio.core = SND_core;
createEngineAudio.profile = SND_profile;
createEngineAudio.cars = SND_CARS;
createEngineAudio.crashSynth = SND_crash;
