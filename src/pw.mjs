// 測試共用：載入 Playwright、找 Chromium（Claude 雲端、Codex、自己的電腦都能跑）
//   Claude 雲端的機器：用已經裝好的 /opt/node22/.../playwright 和 /opt/pw-browsers/chromium（跟以前一樣，不要跑 playwright install）
//   其他地方：用 repo 的 devDependency（npm ci），Chromium 先跑一次 `npx playwright install chromium`
//   要用別的 Chromium：設環境變數 PW_CHROMIUM=<執行檔路徑>
// 用法：import pw, { PW_CHROME } from './pw.mjs'; pw.chromium.launch({ executablePath: PW_CHROME, … })
import fs from 'node:fs';

const OPT_PW = '/opt/node22/lib/node_modules/playwright/index.js';
const OPT_CHROME = '/opt/pw-browsers/chromium';

const mod = fs.existsSync(OPT_PW) ? await import(OPT_PW) : await import('playwright');
export default mod.default ?? mod;

// undefined ＝ 用 Playwright 自己下載的 Chromium
export const PW_CHROME = process.env.PW_CHROMIUM || (fs.existsSync(OPT_CHROME) ? OPT_CHROME : undefined);
