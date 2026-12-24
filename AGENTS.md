# 大便龍的改車遊戲 — 給 Codex 的說明（每次開工先讀）

這個專案**只用 Codex Cloud 維護**（2026-12-22 起；不用 Claude、不用誰的電腦）：每個改動都開 PR 到 GitHub，家長在 GitHub 上合併（下面「怎麼交出改動」）。比較長的資料放在 `notes/`，要用的時候再讀：
- `notes/status.md`：每一版做了什麼、還沒做的、已知問題（很長，用搜尋）
- `notes/tests.md`：每個測試測什麼、main 上應該幾個 ok
- `notes/versions.md`：試做頁每一版是什麼

## 這是什麼
- 一個 3D 改車開放世界遊戲（three.js 0.186.1，沒有框架），玩家是 Nick，在 Android 手機上玩。
- 家＝圓形玻璃塔車庫（內容 16 起；以前是白色大理石車庫）：換車色、輪框、套件、寬體、尾翼、引擎零件、輪胎；1 樓大廳＋電梯，2–4 樓＋地下室 B1、B2 停 37 台（內容 18 起：外面一圈繞圈斜坡開上 2–4 樓，地下室只能坐電梯）；下車走路、自訂角色；開車出門到小村莊（台灣小鎮）。22 台車（內容 28 起多 J4 吉普車、內容 30 起多 K2 小越野車、內容 31 起多 P8 皮卡、內容 32 起多 Z2 沙灘車、試做頁 v74 起多 N4 街車（騎的摩托車）、試做頁 v79 起多兩台腳踏車（越野腳踏車、一般腳踏車））＋怪獸卡車。
- 地點：阿輝改車廠（零件、修車、馬力機）、阿財車行（買車）、大便龍賽車場（繞圈賽、AI 對手）、400 公尺直線加速、快速道路、越野車場（粉紅怪獸卡車、越野車行、泥巴賽）、越野車車庫、內湖（OpenStreetMap 1:1，七個真的地標；試做頁 v90 起港墘站、文德站是三層的真的車站，文湖線的列車每 90 秒一班、走進去就可以搭）、山（之字形山路、山頂涼亭、爬山計時賽）、其他的山都開得上去＋兩個隧道＋地圖最外面一圈沙灘和海（內容 19 起）、圓環高架橋（快速道路一圈裡面南邊：1.5 圈爬到 24 公尺、跨過快速道路一路開到內湖最東南那條巷子下來，約 5 公里）＋高架中間下面的超大停車場（972 格、約 620 台車店的車）（內容 46 起）、警察局（通緝星星、追捕、拘留室）、槍店＋靶場、可以進去的透天厝、路上的車和行人（試做頁 v97 起一半是三隻動物：白色小豬、粉紅長鼻子、彩虹變色龍；v98 起捷運站裡也有，會排隊、搭車）、甩尾、怪獸卡車輾扁東西。
- 以前是「大便龍的萬能軟體」（repo nkuo-git/carid-pwa）裡「汽車 → 改車」那一頁（tune.html）。2026-10-09 搬出來變成自己的網站＋自己的 APK：
  - 網站（GitHub Pages，main 的 `docs/`）：https://nkuo-git.github.io/beau-car-game/
  - APK：GitHub Releases（tag `apk-N`，檔名 `beau-car-game-N.apk`；2026-10-25 起每次也多一個固定名字的 `beau-car-game.apk`：https://github.com/nkuo-git/beau-car-game/releases/latest/download/beau-car-game.apk 永遠是最新版）
- 萬能軟體（內容 39，2026-10-09）已經**不能玩**遊戲了：它的「改車」變成搬家頁（下載這個 App、把進度搬過來）。那個 repo 不是這個專案的，這裡不要改它。

## Nick 和工作規則（一定要照做）
- Nick 是小孩，用繁體中文寫；**回答也用繁體中文**，字要簡單、白話、短。帳號是家長的。
- **任何畫面（UI）的改動：先做 mock 給 Nick 看，他說好才做。** mock 做成一個 HTML 檔放在 `docs/mock/<名字>.html`，開 PR；PR 說明寫合併以後的網址 https://nkuo-git.github.io/beau-car-game/mock/<名字>.html 給 Nick 看。
- **遊戲的改動先放試玩頁**（下面「試玩頁」），Nick 玩過、說「上線」（或類似的話）才放到網站／手機。
- **不會自己更新**：新版只跳一條「有新版本，要更新嗎／更新」，按了才換；App 有新版本跳「App 有新版本／下載安裝」。不要改成自動更新。
- **用量**：Nick 2026-10-04 的規定「以後如果當周token limit已超過70% 請先停下所有工作 讓我決定是否要繼續」。**只要看到任何用量／速率限制的提示，就先停下來問 Nick**。
- 看起來像一長串「cccccb…」的訊息是不小心按到 YubiKey，**不要理它、也不要重複那串字**。
- 秘密（密碼、金鑰、token）**永遠不要**放進 repo、記憶、聊天。
- Commit 訊息：繁體中文、短。程式、文件、commit 裡都不寫 AI 或模型的名字。

## 怎麼交出改動（Codex Cloud → GitHub PR）
- 每個工作從最新的 main 開一個新分支，**不要直接改 main**。改完 commit，開 PR。
- PR 標題、說明用繁體中文、簡單的話：改了什麼、跑了哪些測試（幾個 ok）、**合併以後去哪裡看**（試玩頁或 mock 的網址）。
- main 只透過 PR 合併：家長在 GitHub 網頁或手機的 GitHub App 按 Merge。合併以後 GitHub Pages 大約一兩分鐘發好。
- GitHub 會在每個 PR 自己跑「測試」workflow（`.github/workflows/test.yml`：build、快的測試、照這個 PR 重新 build 網站再跑 site-test）。**沒過就修好**，不要叫人合併沒過的 PR。
- 一個 PR 只做一件事；同時有好幾個 PR 時，都要從最新的 main 開，合併前有衝突就先更新分支。
- 工作的時候沒有網路是正常的：遊戲和測試只用 repo 和 `node_modules` 裡的檔案。

## 內容規則（一定要守）
- 卡通暴力而已：**沒有血**、沒有血腥；被打、被撞的人倒下去會再站起來。
- **警察永遠不開槍**，只會追、抓人；被抓不會沒收槍和子彈。
- **小孩永遠不會被打到**（揍、車、槍都不會）。
- **人永遠不會被輾過、壓扁**。Nick 2026-10-09 問「人可以輾」，回答是不行：大車開過來，人會跳開（npc.js `dive()`，喊「哇！」），被壓扁的只有東西和車。
- **不能有真的品牌名字、logo、車標字、警察徽章**；店名、招牌都用自己編的。（車庫頁的車名以前寫真的車款名字（「Subaru Impreza WRX STI」「豐田 GR」⋯）、GC8／GT-R／SUPRA 車身上有真的牌子的字；第 87 批（Nick 2026-11-11「做1. 2」）都換成自己編的（「GC8 雙門拉力」、車身寫 BEAU）。短的代號 SUPRA、GT-R、YARIS、JESKO、918、SP3 和引擎的名字、「玩命關頭」還留著：第 88 批（2026-11-12）換成 SU6、R34⋯放上試做頁以後，Nick「我講錯了 名字不要改 用本來的」→ 改回來了，**不要再換這些名字**。）
- **所有參考真實店家的店面都用諧音店名。** 保留原店名的讀音和辨識度，只改少數字。原本賣的商品、餐點或提供的服務都要保留，招牌、菜單和陳列也要跟著對上。遇到看不清的招牌，先保留能確認的部分，不要隨機換成另一家店或不同的行業。
- 內湖畫面上的「地圖資料 © OpenStreetMap 貢獻者」**一定要留著**（ODbL）。
- **不能用** Google 街景、Google 3D tiles 的圖。Nick 給的參考照片只能拿來看著做模型，**照片本身永遠不能放進遊戲**。

## Repo 結構
```
src/                 遊戲原始碼（平的一層，腳本都用自己的資料夾找檔案）
  garage.src.html    車庫頁（畫面＋主程式；<!--__GARAGE__--> 框起來的是畫面）、garage.css
  town.src.js race.src.js circuit.src.js neihu.src.js   接在頁面 module 裡的程式（出門、比賽、賽車場、內湖）
  *.js               模組（village street police npc walk drive terrain offroad circuit neihu nhstreet mountain hills orbay crush police-ai guns gunshop character lookpanel tower apt interiors folks popup cabin damage carlod ghost look …；room.js、ringgar.js 是舊的，沒有打包）
  viaduct.js         圓環高架橋＋超大停車場（第 91 批）：路線 `VD_PATH`、停車場的格子 `VD_LOT`、快速道路內圈的口 `VD_GAP`、`buildViaduct`（IIFE，接在 hills.js 前面）；只有玩家開得上去（town.src.js `VDV`／`vdStep`／`vdLotStep`）
  mrt.js             捷運站（第 78 批）：港墘、文德三層的車站、文湖線的列車、搭車（IIFE，接在 neihu.js 前面）；第 87 批起站裡也有三隻動物（`opt.makeAnimal`，排隊、上車、坐到下一站下車）
  bigmap.js          大地圖（點小地圖打開：拖、放大、點地方「去這裡」）；town.src.js 的 mapStep 接小地圖（比賽：看整個賽道、對手號碼點）
  ghost.src.js       鬼影車排行榜：錄爬山／賽車場一圈／400 公尺、發 'beau-run'、window.beauGame.setGhost（誰的鬼影都可以，自己的也可以）；第 99 批起朋友名單 window.beauGame.friends／isFriend／setFriend（存檔 `friends`、發 'beau-friends'）、爬山跑完的小卡片（比他快／慢幾秒、朋友裡第幾名、再跑一次、看排行榜）（接在 neihu.src.js 後面）
  net.src.js         一起開車／一起比賽／參觀車庫的遊戲那一邊：朋友的車和人、名字牌、表情、地圖上的點、一起比賽、參觀車庫畫面（window.beauGame.net／visit；接在 ghost.src.js 後面）
  seat.src.js        每個位子都可以坐（第 57 批）：選位子的畫面、坐自己的車的別的位子（PAX）、坐朋友的車（HOP）、開車的人坐在駕駛座（MYSIT）、朋友坐在車上；接在 net.src.js 後面
  animals.js         三隻動物（第 86 批）：小豬、粉紅、變色龍（程式做的 SkinnedMesh、跟 character.js 一樣的 API）；路上的人一半換成牠們（npc.js `makeAnimal`／`animalShare`）；animal-view.html 做圖頁
  mart.src.js        超商買東西＋後車廂（第 81 批）：貨架「拿」、籃子、櫃台結帳（萬拆成元）、沒付錢走出去＝1★、打開後車廂放進去（存檔 trunk）；接在 seat.src.js 後面
  pet.src.js         寵物（第 95 批；第 97 批起好幾隻一起出門：`PETS`、`petsOut()`、每隻自己的軌跡和沙灘車）：買（`petBuy`）、跟著你（軌跡）、幫你打（`petHit`／`petCrime`／「🐾上」）、騎沙灘車跟在車後面、大廳、車庫頁、🚓 抓／不抓（`#copTog`）；接在 mart.src.js 後面
  petshop.js         大便龍寵物店的裡面（第 95 批）：`buildPetShopInterior`、三個展示台（模組，接在 police.js 後面）
  *-look.js *-spec.js 每台車的外觀／規格；body-*-q.glb（車庫用）、body-*-lod.glb（輕量車）＝車身檔
  build-art.mjs      試做頁 → src/art/garage.html（＋car-*.txt）；make-free.mjs → src/art/garage-free.html（錢用不完）
  build-site.mjs     網站 → docs/（用 build-app.mjs 的打包，再加 site/ 的東西）
  build-app.mjs      萬能軟體的改車頁（tune.html／tune.js／tune.css／tune/*.glb）；只有萬能軟體要更新遊戲時才用
  site/              網站才有的：index.src.html、site.js（版本號、更新條、搬進度）、cloud.js（登入、雲端存檔）、online.js（連線：名字、排行榜：大家／朋友／同一台車、點誰都可以跟他的鬼影車跑、⭐ 加朋友）、world.js（大家的世界：進入、線上的人、位置、找人比賽、封鎖、參觀車庫、讚；Realtime Database）、site.css、sw.src.js、manifest、icons、make-icons.py
  app/               萬能軟體改車頁的外框（build-app.mjs 用）
  data/neihu3.osm.gz 內湖的 OSM 原始資料（neihu-conv.mjs 讀，產生 neihu-data.js）
  pw.mjs             測試共用：載入 Playwright、找 Chromium（見「安裝」）；新的測試都從這裡 import
  test-*.mjs …       測試（下面）；test-fixtures/trunk-0.8.35/ ＝ drift-test 比對用的舊 drive.js
  body.mjs *-body.mjs make*.mjs monster-*.mjs lod-*  車身產生器（SDF → glb；這次搬家沒有重跑驗證過）
  bike-spec.js make-bike.mjs bike-view.html  兩台腳踏車（第 67 批）：整台都是零件（車架、輪子、把手、曲柄⋯），車身 glb 只是五通裡的 1 公分小方塊；bike-view.html 做圖頁
  gc8-model.js gc8-bake.mjs gc8-ao.js  GC8 的高細節車身（只在烘焙的時候用；gc8-ao.js＝烘焙時算車子自己的暗影，第 54 批）→ body-gc8-q.glb（第 49 批；`node gc8-bake.mjs [--rebake] [--write]`，輕量車再 `node make-lod.mjs gc8`）
  gtr-model.js       GT-R（R34）的高細節車身（第 71 批，一樣只在烘焙的時候用）：`node gc8-bake.mjs gtr [--rebake] [--write]` → body-gtr-q.glb（gc8-bake.mjs 第一個參數是哪一台，沒寫＝gc8），輕量車再 `node make-lod.mjs gtr --rebake`；第 73 批起剖面每一段固定幾格（`NB`：線才會尖）、每一點尖多少（`kinksAt`）、車尾那一層（`shelfDX`）
  CARS-CONTRACT.md   做新車的規則
docs/                網站（產生出來的，有 commit：GitHub Pages 從 main 的 /docs 發佈）
android/             APK 的殼（WebView）；.github/workflows/android.yml 編 APK、發 Release
.github/workflows/test.yml  每個 PR 自己跑的測試
scripts/codex-setup.sh      Codex Cloud 環境的 install script（npm ci＋Chromium）；test.yml 也用
notes/               每一塊的工作記錄（英文，舊的；檔名對到 src/）；status.md、tests.md、versions.md 是從說明搬出去的（繁體中文）
```

## 安裝
- **Codex Cloud 的環境**：install script 填 `bash scripts/codex-setup.sh`（`npm ci`＋`npx playwright install --with-deps chromium`）。下載 Chromium 要連 `cdn.playwright.dev`、`playwright.download.prss.microsoft.com`：環境的網路設定擋住的話，加到允許的網域。
- 要自己裝：Node 20.11 以上（建議 22；腳本用 `import.meta.dirname` 找自己的資料夾），在 repo 最上層 `npm ci`（three、playwright、@gltf-transform、meshoptimizer），再 `npx playwright install --with-deps chromium`。
- 要用別的 Chromium：設環境變數 `PW_CHROMIUM=<執行檔路徑>`（`src/pw.mjs`）。

## Build
- 試做頁：`cd src && node build-art.mjs --yaris && node make-free.mjs` → `src/art/garage.html`、`garage-free.html`、`car-*.txt`（`src/art/` 不進 git）。
- 網站：`node src/build-site.mjs <內容版號>` → `docs/`（版號不能比 `docs/version.json` 小；每次上線 +1）。
- 新的模組要加到 build-art.mjs **和** build-app.mjs 兩個打包清單（同樣的順序）；build-site.mjs 用 build-app.mjs 的清單，不用改。
- 存檔：新的要存的東西加在 garage.src.html 的 `save()`，讀檔的時候要修好（舊存檔一定要讀得進來）。

## 版本號
- 標題旁：`0.<APK 版號>.<內容版號>`。APK 版號＝「編 APK」workflow 的 run number（Release `apk-N`），網頁版（不在 App 裡）是 0。內容版號＝`docs/version.json`。
- 內容 1 ＝ 跟萬能軟體 0.9.37／內容 38 一樣的遊戲（main 第一次）。
- 試玩頁用比正式版和上次試玩版都大的內容版號。以前在 Claude 的試做頁有自己的版本（最後是 v113＝內容 51），紀錄在 `notes/versions.md`；`notes/status.md` 裡的「試做頁 vN」「artifact」都是那時候的。

## 試玩頁（Nick 先玩，說「上線」才放到正式的）
- **每次更新試玩版都要發到線上**。Nick 已要求試玩版通過測試就直接合併該次試玩 PR，不用再問或等家長按合併。這是上面家長合併規則的例外，只限當次試玩版。若 Nick 指定先不發布，就照他的指示。
- 等 GitHub Pages 部署成功，核對線上 /try/version.json 和 /try/ 載入的 game.js 版號，再回報版號和帶新版號的連結（例如 https://nkuo-git.github.io/beau-car-game/try/?v=57）。若無法直接連線，核對部署成功的提交與其中的試玩版號，說清楚哪些已確認。正式網站與 App 仍須等 Nick 說「上線」。
- `node src/build-site.mjs <下一個試玩版號> --try` → `docs/try/`。把改到的 `src/` 和 `docs/try/` 放進同一個 PR；PR 說明寫「合併以後用手機瀏覽器打開 https://nkuo-git.github.io/beau-car-game/try/ 玩」。
- 標題寫「試玩」、不裝 Service Worker；正式網站（`docs/` 其他的檔）和 App 都不變。
- **錢用不完**（畫面顯示 NT$ 1000 億），試玩進度和設定用獨立的瀏覽器存檔。試玩頁沒有雲端登入、連線和搬進度，正式帳號的進度維持原樣。
- 做之前：build、跑會碰到的測試。PR 說明裡跟 Nick 說改了什麼（簡單的話）。

## 上線（Nick 說「上線」以後）
1. 確定要上線的試玩頁 PR 已經合併進 main；從最新的 main 開新分支。
2. `node src/build-site.mjs <上一版+1>`，跑測試（全部，或至少 test-b1、test-app-b1、site-test 和改到的那幾個）。
3. commit `src/` 和 `docs/`，開 PR（標題「上線：內容 N」）。家長合併以後 GitHub Pages 發佈；手機的 App 下次打開會跳「有新版本，要更新嗎」。
4. 改到 `android/` 才會編新的 APK（合併到 main 以後 workflow 才跑；workflow 只看 android/** 和 workflow 檔）。
5. 在 `notes/status.md` 記下這一版（接在最後一個版本那段後面、「還沒做」前面），一起放進 PR。

## 測試（`cd src`；很重：一次只跑一個，跑完才跑下一個，不要背景同時跑兩個瀏覽器測試）
- `./run-tests.sh [名字…]` 會一個一個跑，記錄在 `out/logs/`；全部大約 50 分鐘。單獨跑：`node <名字>.mjs <輸出路徑>`。
- GitHub 在每個 PR 自己跑一部分（`test.yml`）；其他的在 Codex Cloud 的工作裡跑。
- **每個測試測什麼、怎麼跑、main 上應該幾個 ok：看 `notes/tests.md`**。改到哪一塊就跑那一塊的測試；上線前至少跑 test-b1、test-app-b1、site-test 和改到的。
- 新的測試要瀏覽器：`import pw, { PW_CHROME } from './pw.mjs'`，再 `pw.chromium.launch({ executablePath: PW_CHROME, … })`。**不要寫死**瀏覽器的路徑；腳本找自己的資料夾用 `import.meta.dirname`（不要用 `new URL(import.meta.url).pathname`）。
- test-app-b1／b4 給萬能軟體的 repo（有 tune.html）也可以跑，就是測萬能軟體的改車頁。
- **不可以為了變綠燈把測試改鬆**；找出原因修好。新加或改的測試要真的有在測東西。
- 已知偶爾會不穩：world-test 第 7 段 challenge 的 🏁 按鈕「Element is not visible」（名單重畫中；重跑會過，內容 39 上線時一次）；world-test 9e（坐朋友的車）偶爾 B 那邊 A 的位置太舊（`hopWhy` stale）或「選位子」沒出現（重跑會過，內容 35 上線時兩次）；test-b3 第 3 段找不到走路中的小孩（重跑會過；第 6 段的 `X.kid` 現在也會叫坐下中的小孩站起來）；world-test 爬山一起比「before the start the car stays put」偶爾會因為 A 那邊載入卡 2 秒而油門踩到出發以後（重跑會過）；機器人開車偶爾撞到人，測試會把星星清掉並記下次數（不算錯）；viaduct-test 第 9a 段（路上剛好沒有跑車）、第 10e～10g 段（國道警察停的位置、第二台警車）偶爾不過，重跑會過（第 95 批兩次，v106 那版也跑過一次都過）；mrt-test 第 2 段閘門偶爾被大廳的小動物擋住（第 95 批連兩次，重跑過）；test-app-b1（和 test-b1）第 10 段「back on the garage page … saved on the phone as park.tower」偶爾不過：`save()` 300 毫秒以後才寫 localStorage，軟體畫圖太慢的時候按「直接回車庫」等 1.5 秒還是舊的格子（內容 49 一次，重跑過）；world-test 9e「選位子」出現了又馬上不見（內容 49 連兩次、內容 50 也連兩次）：其實不是不見，是**下一格才出來**：walker.update 在 seatsStep 前面跑，`setAction2` 的字下一格才放上按鈕，藏著的按鈕還留著上次的字，測試只看字和 `seat.act2` 就早一格按＝「Element is not visible」；內容 50 起等按鈕真的出來（`act2On`：沒藏、字對、`walker.action2` 對）再按。test-b1／test-app-b1 第 6 段走進房子：門口前面 1 公尺剛好站著一隻路過的變色龍（r 0.45），機器人直直走過去，兩個一起往旁邊讓、被擠到牆邊進不去（內容 50 網站版連三次；遊戲沒壞，人會繞過去）→ 內容 50 起挑門口前面沒有人、小動物的門，走過去以前也先等門口沒人（`H.doorBusy`，最多 10 秒；`N.MOV` 只有你旁邊 4 公尺的人，不能拿來看門口）。

## 效能（手機）
- 每個新東西都要看 draw calls 和三角形（`renderer.info`），報告幾個地方的數字。現在開車的畫面大約 150–320 calls、1.0–1.3M 三角形（自己的車就約 100 calls、0.9M）。
- 同材質的幾何合併、重複的用 InstancedMesh、遠的藏起來（分塊、距離剔除）。
- **每一幀不 new 東西**（向量、陣列都重用），粒子、胎痕、碎片都先配好（pool）；很重的工作分好幾幀做（time-slice）。
- 每幀的 JS 要小：模組的 update 平均都在 0.01–0.3 ms。
- 畫質（試做頁 v47，look-test 的 `perf`，電腦模擬 960×576）：順 快速道路 260 calls／1.33M；最真實 快速道路 518／2.27M、村子 540／2.68M、山頂 558／2.78M、內湖 475／2.30M、隧道 469／1.95M、圓塔大廳 603；漂亮 比最真實少約 20 calls（快速道路 499／2.35M）。多出來的大多是影子（影子那一遍再畫一次會投影子的東西）。後照鏡 94 calls。第一次選最真實約 1.6 秒（貼圖 0.9 秒、樹 0.3 秒，在「畫面準備中⋯」裡做）。開車時 look 的 JS 平均 0.23 ms。

## 存檔，和從萬能軟體搬進度
遊戲存在 localStorage（這幾個 key，名字保留萬能軟體的 `carid.` 開頭）：

| key | 內容 |
|---|---|
| `carid.tune` | 存檔 JSON（garage.src.html `save()`）：`{v:2, cur, scene, money, owned[], parts{}, tyres{}, wins{}, park{}, dmg{}, look{}, guns{}, best{hill{<車>:秒}}, cars{<車>:{外觀}}, yuan, trunk{<車>:[東西]}, pets[], pet, petsOut[], friends{<uid>:名字}}`（第 99 批：`friends`＝幽靈排行榜的朋友（自己按 ⭐ 的、一起比過賽的；最多 200 個、名字最多 12 個字；沒有朋友就不寫）；第 95 批：`pets`＝買了的寵物 pig／pinky／cham、`pet`＝帶出門的那隻；第 97 批：`petsOut`＝帶出門的全部（照順序），`pet` 還是寫 `petsOut[0]` 給舊版讀，舊存檔沒有 petsOut＝[pet]；第 81 批：`yuan`＝超商找的零錢 0–9999 元、`trunk`＝每台車後車廂裡的東西，最多 40 樣） |
| `carid.tune.full` | 全螢幕 `'on'`／`'off'` |
| `carid.sound` | 引擎聲 `'on'`／`'off'` |
| `carid.roomq` | 車庫畫質 `'high'`／`'low'` |
| `carid.btnsize` | 全螢幕按鈕大小 `'s'`／`'m'`／`'l'`（內容 8 起；搬家不帶） |
| `carid.tilt` | 方向盤 `'btn'`（按鈕）／`'tilt'`（轉手機；內容 16 起；搬家不帶） |
| `carid.cops` | 警察 `'off'`（不抓：揍、撞、開槍都不會被通緝）／`'on'`（第 95 批；每支手機自己記；搬家不帶） |
| `carid.gauge` | 畫面下面的儀表 `'game'`（遊戲的：圓的轉速表）／`'car'`（原車的：那台車真的儀表；第 98 批 v112；每支手機自己記；搬家不帶） |
| `carid.gear` | 變速箱 `'at'`（自排）／`'mt'`（手排；試做頁 v80／內容 36 起；搬家不帶；第 96 批起自排車（PERF 沒有 `mt`）也照這個值，手排的時候不會熄火；腳踏車永遠是自排） |
| `carid.music` | 背景音樂 `'off'`／`'s'`／`'m'`／`'l'`（關小中大，內容 23 起；舊的 `'on'`＝中；內容 22 起；搬家不帶） |
| `carid.theme`、`carid.accent` | 萬能軟體設定裡的亮暗、主色（網站的 head 會照它；這裡沒有設定頁） |

**搬家格式（萬能軟體那邊的「搬家」要照這個做）**：
- `base64url( UTF-8 的 JSON )`，`=` 可有可無：`{"v":1,"from":"carid-pwa","keys":{"carid.tune":"<localStorage 裡原封不動的字串>", "carid.sound":"off", …}}`
- 只認上面 6 個 key（其他的不管）；`carid.tune` 一定要有，而且要是有 `v`（數字）的 JSON 物件；每個值是字串、最多 512 KB。
- 送法：Android 的連結 `beaucargame://import?save=<base64url>`（新 App 的殼收到 → 網頁 `window.beauImport(save)`）；測試／瀏覽器：`https://nkuo-git.github.io/beau-car-game/#import=<base64url>`。
- 網頁先問「要把萬能軟體裡的進度搬過來嗎？（會蓋掉這裡的進度）」搬過來／不要。搬過來：這 6 個 key 先清掉，再寫進搬來的，重新載入。資料壞掉：「搬家的資料看不懂，沒有搬。」什麼都不改。
- 萬能軟體那邊的「搬家」頁 2026-10-09 已經上線（內容 39）：照上面的格式送 `beaucargame://import?save=…`（App 裡）或 `#import=`（瀏覽器）。沒裝新 App 時在萬能 App 裡按會出現 WebView 的錯誤頁（按返回就好）。
- 注意：一般瀏覽器裡，`nkuo-git.github.io/carid-pwa` 和 `/beau-car-game` 是同一個網域，localStorage 是共用的（兩邊看到同一份存檔）；兩個 APK 各自分開。萬能軟體的 sw.js 換版時會刪掉同網域上不是它自己的快取（改車遊戲的離線快取會被清掉，重新下載而已，不會壞）。

## App（APK）
- `android/`：WebView 殼，package `com.nkuo.beaucargame`，名字「大便龍的改車遊戲」（桌面上「改車遊戲」），開 START_URL＝網站。直的、橫的都可以。
- 網頁那邊叫 `window.BeauCarApp`：`setFullscreen(on)`、`ready()`、`googleSignIn()`（apk-4 起；結果回 `window.beauGoogleSignIn(idToken, 錯誤)`）。User-Agent 帶 `BeauCarApp/<版號>`。返回鍵先問網頁 `window.caridExitFullscreen()`（關自訂角色、離開這一趟的全螢幕），網頁回 false 才離開。
- App 更新（apk-7 起）：網頁按「下載安裝」叫 `BeauCarApp.installApk(url)`（只收這個 repo 的 Release `.apk`），App 自己下載到 cache、檢查是同一個 package 而且版號比較大，再跳 Android 的「安裝」（第一次要打開「允許安裝應用程式」）；進度回 `window.beauApkProgress(百分比, 'dl'|'install'|'perm'|'denied'|'fail')`（site.js）。舊 App 沒有 `installApk` 就照舊開 GitHub。Android 一定要按一次「安裝」，不能安靜裝。
- 搬家連結 `beaucargame://import?save=…` → `window.beauImport(save)`。
- workflow 只有在 main 才發 Release；在別的分支手動跑（workflow_dispatch）只是試編（apk-3 就是這樣用掉的號碼）。
- 簽章：workflow 第一次跑用 repo secret **`BEAU_KEY_PASS`** 產生 `android/keystore/beaucargame.jks` 並 commit（之後都用同一把，新版才能直接蓋過去裝）。沒有那個 secret：用臨時的 debug 簽章，Release 發成「預先發行」（遊戲裡的「App 有新版本」不會指到它），裝正式版前要先移除（存檔會不見）。
- Actions secrets 和 Pages 設定不要自己動：這兩個要 Nick（或家長）在 GitHub 網頁上設。
- 圖示：萬能軟體的橘色車＋右下角格子旗徽章（蓋掉保桿上的貼紙字），深色底（`src/site/make-icons.py`）。

## 現在的狀態
- 最新：**內容 51（2026-12-01 上線）＝試做頁 v113**（幽靈排行榜的朋友）。2026-12-22 起改成只用 Codex Cloud 維護。
- 每一版做了什麼、怎麼做的、還沒做的、已知問題、價錢：**`notes/status.md`**（很長，用搜尋找你要改的那一塊；**改一個東西之前先找它在那裡的紀錄**）。舊的在上面、新的在下面：做完一批，接在最後一個版本那段後面、「還沒做」前面。

## 筆記（notes/）
以前每一塊的工作記錄（英文）：pets（寵物、🚓 抓／不抓，第 95 批）、mart（超商買東西、後車廂，第 81 批）、mrt（捷運站、搭捷運，第 78 批）、dyno（馬力機，第 77 批）、walk（走路）、npc（車流行人）、houses（房子）、city-garage（村子、車庫、升降機）、crash（撞爛，現在關掉）、char（角色）、fullscreen、police、guns、park（越野車場）、monster（怪獸卡車）、int（警察＋槍接進遊戲、第 3 批整合）、circuit（賽車場）、drift（甩尾）、neihu（內湖 v1）、land（內湖地標、路牌）、orbay（越野車車庫）、crush（輾扁）、mountain（山）、hills（其他的山、隧道、海邊；試做頁 v46）、look（畫質：最真實／漂亮／順；試做頁 v47；日夜、燈、大燈）、music（背景音樂；試做頁 v50）、online（鬼影排行榜）、room（房間、一起開車、一起比賽、參觀車庫；內容 11 起換成 world）、world（大家的世界、找人比賽、車庫街）、bigmap（大地圖、撞前車）、tower（圓形玻璃塔車庫、電梯、6 個家；內容 16）、cars（10 台新車、駕駛座、跳燈、轉手機開車；內容 16）、fixes（已知問題 5–12 的修法：越野車車庫、輾扁長回來、電線、內湖車流行人、橫拿手機的按鈕）。裡面的 `old-scratch/…` 路徑是舊暫存資料夾，不在 repo。
- 從說明搬出去的：`status.md`（現在的狀態）、`tests.md`（每個測試）、`versions.md`（試做頁每一版）。
