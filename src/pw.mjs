// 測試共用：載入 Playwright、找 Chromium
//   Playwright：repo 的 devDependency（npm ci）；Chromium：`npx playwright install --with-deps chromium`（scripts/codex-setup.sh 會做）
//   要用別的 Chromium：設環境變數 PW_CHROMIUM=<執行檔路徑>
// 用法：import pw, { PW_CHROME } from './pw.mjs'; pw.chromium.launch({ executablePath: PW_CHROME, … })
const mod = await import('playwright');
export default mod.default ?? mod;

// undefined ＝ 用 Playwright 自己下載的 Chromium
export const PW_CHROME = process.env.PW_CHROMIUM || undefined;
