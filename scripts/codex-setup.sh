#!/usr/bin/env bash
# Codex Cloud 環境的 install script（GitHub Actions 的「測試」也用這個）：
# 裝 npm 套件、測試要的 Chromium 和它需要的系統套件。
# 下載 Chromium 要連 cdn.playwright.dev、playwright.download.prss.microsoft.com。
set -euo pipefail
cd "$(dirname "$0")/.."
npm ci --no-audit --no-fund
npx playwright install --with-deps chromium
