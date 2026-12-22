# 大便龍的改車遊戲 — 給 Claude 的說明

共用的說明（工作規則、內容規則、結構、build、測試、上線）都在 AGENTS.md，Codex 也讀同一份：

@AGENTS.md

## 只有 Claude 才有的
### 試做頁（artifact，錢用不完）
- https://claude.ai/artifact/29pHoiqGVBs34ERLnJ9T8s（Nick 的；新的專案第一次發佈前要先用 Artifact 的 `read` 讀它，才能更新同一個網址）。
- 發佈：`garage-free.html`（`TRIAL_FREE = true`：試做頁什麼都免費）當頁面，加上全部的 `src/art/car-*.txt`（現在 50 個）（檔名不變，跟頁面放在同一層）。網站／手機永遠用正常的錢（`TRIAL_FREE = false`，不要改 garage.src.html 裡的值）。
- 發佈前：build、跑會碰到的測試。發佈後跟 Nick 說改了什麼（簡單的話）。
- 要連網路才能試的東西（登入、連線）：artifact 連不到 Firebase，放試玩頁 `docs/try/`（AGENTS.md「試做頁」）。

### 其他
- UI 的 mock 也可以放設計畫布 https://claude.ai/artifact/DEgxSAezMVGGMp9CuZjQev（或做一個新的 mock artifact）。
- Commit 最後兩行是這個 session 的系統提示給的 `Co-Authored-By: …` 和 `Claude-Session: …`（照抄，不要自己編）。除了那一行，程式、文件、commit 裡都不寫模型的名字。
- Claude 雲端的機器已經裝好 Playwright 和 Chromium，**不要跑 `playwright install`**。
- 這個機器的 GitHub 代理不給碰 Actions secrets 和 Pages 設定（403）：這兩個要 Nick（或家長）在 GitHub 網頁上設。
