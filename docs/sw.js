// 大便龍的改車遊戲 — Service Worker（build-site.mjs 從 src/site/sw.src.js 產生，不要直接改 docs/sw.js）
// 跟萬能軟體的 sw.js 同一個做法：殼先存起來（離線也打得開），新版先在旁邊待命，畫面上按了「更新」才接手（不自己更新）

const V = "59"; // 跟 index.html 裡 game.css／game.js 後面的 ?v= 一樣：換版就換網址，任何一層快取都不會給到舊檔
const CACHE = "beaucar-v" + V;
// 車身檔（tune/<車>.glb?h=<雜湊>）：網址帶內容的雜湊，車身沒改網址就不變 → 放在另一個不會隨版號清掉的快取，換版不用重新下載（每台 1–2 MB）
const GLB_CACHE = "beaucar-glb";
const GLB = ["./tune/supra-lod.glb?h=1ff75170", "./tune/gtr-lod.glb?h=bd87f882", "./tune/gc8-lod.glb?h=f63e2346", "./tune/yaris-lod.glb?h=d9db9130", "./tune/p918-lod.glb?h=0ee9057b", "./tune/sp3-lod.glb?h=312b720a", "./tune/jesko-lod.glb?h=f98af4da", "./tune/monster-lod.glb?h=91f92e5f", "./tune/rx7-lod.glb?h=bb2bb64f", "./tune/chiron-lod.glb?h=e0d0c2bc", "./tune/ae86-lod.glb?h=3fb036ca", "./tune/aventador-lod.glb?h=22667281", "./tune/altis-lod.glb?h=9d7d94e7", "./tune/legacy-lod.glb?h=5a4ce239", "./tune/senna-lod.glb?h=cfb7020b", "./tune/huayra-lod.glb?h=3de6ad69", "./tune/laferrari-lod.glb?h=fd056f38", "./tune/civic-lod.glb?h=2063796a", "./tune/evo-lod.glb?h=ac2423ab", "./tune/jp4-lod.glb?h=2ea13b09", "./tune/k2-lod.glb?h=e1dc3fed", "./tune/p8-lod.glb?h=fbf23d55", "./tune/z2-lod.glb?h=71d51db4", "./tune/n4-lod.glb?h=426a9fa9", "./tune/mtb-lod.glb?h=78b1bf56", "./tune/road-lod.glb?h=f37efbdd", "./tune/supra.glb?h=f69628b4", "./tune/gtr.glb?h=f1c34dae", "./tune/sp3.glb?h=dc0369f5", "./tune/jesko.glb?h=218ad737", "./tune/yaris.glb?h=97cc1c84", "./tune/gc8.glb?h=fbea3fa4", "./tune/p918.glb?h=67c1216a", "./tune/rx7.glb?h=535a2751", "./tune/chiron.glb?h=0c62b69e", "./tune/ae86.glb?h=7ccb4369", "./tune/aventador.glb?h=50bb85e2", "./tune/legacy.glb?h=86b0d2a1", "./tune/altis.glb?h=a816088d", "./tune/senna.glb?h=f84c622e", "./tune/huayra.glb?h=7774bcb4", "./tune/laferrari.glb?h=d2a6c99f", "./tune/civic.glb?h=73ebb7bb", "./tune/evo.glb?h=3559e5a0", "./tune/monster.glb?h=d023a5e6", "./tune/jp4.glb?h=c56d9d6a", "./tune/k2.glb?h=47659174", "./tune/p8.glb?h=b055377e", "./tune/z2.glb?h=880b690d", "./tune/n4.glb?h=828ae1ca", "./tune/mtb.glb?h=b6f041d2", "./tune/road.glb?h=364a2a18", "./bodies/supra-a80.glb?h=fcec234d5790", "./bodies/supra-a80-high.glb?h=b20718eaac7a", "./bodies/supra-a80-normal.glb?h=36314df754e1", "./bodies/av12.glb?h=2bc971eb7363", "./bodies/av12-high.glb?h=e9f100026a8a", "./bodies/av12-normal.glb?h=c2e64c622bec", "./bodies/gc8.glb?h=c066c200227f", "./bodies/gc8-high.glb?h=72c6b9520524", "./bodies/gc8-normal.glb?h=8152e4904f91", "./bodies/gtr.glb?h=57124fd1cb3e", "./bodies/gtr-high.glb?h=19c843a50c99", "./bodies/gtr-normal.glb?h=24375b020c9c", "./bodies/yaris.glb?h=54568c00c555", "./bodies/yaris-high.glb?h=fe2e9b2eb036", "./bodies/yaris-normal.glb?h=80dc505668bc", "./bodies/ae86.glb?h=5729a83bafbd", "./bodies/ae86-high.glb?h=486ae45da98a", "./bodies/ae86-normal.glb?h=20317b0a3b13", "./bodies/chiron.glb?h=f8ae2ee20ebb", "./bodies/chiron-high.glb?h=355a70cf655a", "./bodies/chiron-normal.glb?h=9fd1e4a8cca6", "./bodies/jesko.glb?h=f9359645df85", "./bodies/jesko-high.glb?h=b8eed72ae384", "./bodies/jesko-normal.glb?h=66c131d6778e", "./bodies/sp3.glb?h=c1559cf5f570", "./bodies/sp3-high.glb?h=4a5e2d4a5f87", "./bodies/sp3-normal.glb?h=59bdd96cc0fa", "./bodies/laferrari.glb?h=bf7169d057da", "./bodies/laferrari-high.glb?h=9a97fd9870b7", "./bodies/laferrari-normal.glb?h=c6995b85132f", "./bodies/p918.glb?h=807f9b2ace0a", "./bodies/p918-high.glb?h=42705b4aaddf", "./bodies/p918-normal.glb?h=cd0181fb609c", "./bodies/senna.glb?h=e86abb5b402f", "./bodies/senna-high.glb?h=c93635866213", "./bodies/senna-normal.glb?h=18e90c188594", "./bodies/civic.glb?h=2463ab0d2e50", "./bodies/civic-high.glb?h=ea61a204cec2", "./bodies/civic-normal.glb?h=bacf73349b6f", "./bodies/rx7.glb?h=7d12b2decd1a", "./bodies/rx7-high.glb?h=463362b58bb5", "./bodies/rx7-normal.glb?h=2a2c4054a3eb", "./bodies/evo.glb?h=878dfce62bdc", "./bodies/evo-high.glb?h=c488849ff4e7", "./bodies/evo-normal.glb?h=9e55f0b9680c", "./bodies/road.glb?h=4e734422b052", "./bodies/road-high.glb?h=5eb1931f825b", "./bodies/road-normal.glb?h=695410bdc6d1", "./bodies/mtb.glb?h=25b0bb216e0e", "./bodies/mtb-high.glb?h=b651b0611f04", "./bodies/mtb-normal.glb?h=b8aefecf83eb", "./bodies/altis.glb?h=0ecd0bc1742d", "./bodies/altis-high.glb?h=f3a0b434041a", "./bodies/altis-normal.glb?h=707f54acf323", "./bodies/legacy.glb?h=a2851c563a2c", "./bodies/legacy-high.glb?h=56efe7cd4eba", "./bodies/legacy-normal.glb?h=79425dd1265c", "./bodies/huayra.glb?h=4301580ff432", "./bodies/huayra-high.glb?h=bdd5c670c92f", "./bodies/huayra-normal.glb?h=163b7294d6b6"];

const SHELL = [
  "./",
  "./index.html",
  "./game.css?v=" + V,
  "./game.js?v=" + V,
  "./manifest.webmanifest",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      // 一個檔失敗不讓整個安裝失敗；cache: "reload" 繞過瀏覽器自己的 HTTP 快取
      .then((cache) => Promise.allSettled(SHELL.map((url) => cache.add(new Request(url, { cache: "reload" })))))
    // 不 skipWaiting：等畫面上的「更新」被按了才接手
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  const keep = new Set(GLB.map((u) => new URL(u, self.registration.scope).href));
  event.waitUntil(
    caches.keys()
      // 只清自己的舊版（同一個網域上還有萬能軟體的快取，不能動）
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("beaucar-v") && k !== CACHE).map((k) => caches.delete(k))))
      // 車身檔：現在用不到的（舊的雜湊）才刪
      .then(() => caches.open(GLB_CACHE))
      .then((c) => c.keys().then((reqs) => Promise.all(reqs.filter((r) => !keep.has(r.url)).map((r) => c.delete(r)))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // 查 App 有沒有新版（GitHub API）、登入和雲端存檔（Firebase：*.googleapis.com、*.firebaseapp.com）一律走網路
  if (url.hostname === "api.github.com" || /(^|\.)googleapis\.com$|(^|\.)firebaseapp\.com$/.test(url.hostname)) return;

  // 導覽：先連網，失敗才用快取的殼（離線時至少開得起來）；只管遊戲首頁（試玩頁 try/ 這種別的頁不要存成首頁）
  if (req.mode === "navigate") {
    const home = new URL("./", self.registration.scope).pathname;
    if (url.pathname !== home && url.pathname !== home + "index.html") return;
    event.respondWith(
      fetch(req, { cache: "no-store" })
        .then((res) => {
          if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put("./index.html", copy)); }
          return res;
        })
        .catch(() => caches.match("./index.html").then((r) => r || Response.error()))
    );
    return;
  }

  // 車身檔：有就直接用（網址帶雜湊，內容不會變）
  if (url.origin === self.location.origin && /\/(?:tune|bodies)\/[^/]+\.glb$/.test(url.pathname) && url.searchParams.has("h")) {
    event.respondWith(
      caches.open(GLB_CACHE).then((c) => c.match(req).then((hit) => hit || fetch(req).then((res) => {
        if (res.ok) c.put(req, res.clone());
        return res;
      })))
    );
    return;
  }

  // 其他（CSS / JS / 圖示 / 字型 / CDN 上的 three.js）：先用快取，同時在背景更新
  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          if (res && (res.ok || res.type === "opaque")) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
