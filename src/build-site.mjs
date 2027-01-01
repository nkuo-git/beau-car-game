// 獨立的改車遊戲網站（GitHub Pages：https://nkuo-git.github.io/beau-car-game/ ，APK 也是開這個網址）：產生 docs/
// node build-site.mjs <內容版號> [輸出資料夾，預設 ../docs]
// node build-site.mjs <版號> --try  → 試玩頁 ../docs/try/（還沒上線的東西先放這裡真的試：標題寫「試玩」、不裝 Service Worker；正式的網站、App 都不變）
//   內容版號：每次要上線就 +1（不能比 docs/version.json 的小）；標題旁的版本號是 0.<APK 版號>.<內容版號>
// 做法：先用 build-app.mjs（萬能軟體的「改車」頁）在暫存資料夾產生 tune.js／tune.css／tune/*.glb（同一份打包清單，不用改兩個地方），再：
//   game.js  ＝ tune.js 去掉萬能軟體才有的尾巴（版本號、汽車分頁）＋ site/site.js（版本號、有新版本那一條、搬進度）
//   game.css ＝ tune.css ＋ site/site.css
//   index.html ＝ site/index.src.html 放進 garage.src.html 裡 <!--__GARAGE__--> 框起來的畫面
//   sw.js ＝ site/sw.src.js（版號、車身檔清單）；manifest、icons 照抄；tune/*.glb 照抄（舊的刪掉）
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
const dir = import.meta.dirname;
const args = process.argv.slice(2), TRY = args.includes('--try'), [V, outArg] = args.filter((a) => a !== '--try');
if (!/^\d+$/.test(V || '')) throw new Error('用法：node build-site.mjs <內容版號> [輸出資料夾]');
const out = path.resolve(outArg || path.join(dir, TRY ? '../docs/try' : '../docs'));
const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8');
const verFile = path.join(out, 'version.json');
const prev = fs.existsSync(verFile) ? JSON.parse(fs.readFileSync(verFile, 'utf8')).build : 0;
if (+V < prev) throw new Error(`內容版號 ${V} 比上一版 ${prev} 小`);

// 1. 萬能軟體的改車頁（暫存）
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'beau-site-'));
execFileSync(process.execPath, [path.join(dir, 'build-app.mjs'), tmp, V, ...(TRY ? ['--try'] : [])], { stdio: ['ignore', 'ignore', 'inherit'] });

// 2. game.js
let js = fs.readFileSync(path.join(tmp, 'tune.js'), 'utf8');
const TAIL = '\n// ---- App 的改車頁才有的 ----';
if (js.split(TAIL).length !== 2) throw new Error('tune.js 找不到萬能軟體的尾巴（build-app.mjs 改過了？）');
js = js.slice(0, js.indexOf(TAIL));
const HEAD = /^\/\/ 大便龍的萬能軟體 — 改車.*\n\/\/ 這個檔是產生出來的.*\n/;
if (!HEAD.test(js)) throw new Error('tune.js 開頭的說明不一樣了（build-app.mjs 改過了？）');
js = js.replace(HEAD, '// 大便龍的改車遊戲（3D 車庫＋開車出門的小村莊、賽車場、越野車場、內湖）\n// 這個檔是產生出來的，不要直接改：原始碼在 beau-car-game 的 src/（node src/build-site.mjs <版號>）\n');
const site = read('site/site.js').replace('__V__', V).replace('__TRY__', String(TRY));
if (TRY) {
  const freeFlag = 'const TRIAL_FREE = false;';
  const accountFeatures = '  // ---- 有新版本的那一條';
  if (js.split(freeFlag).length !== 2 || site.split(accountFeatures).length !== 2) {
    throw new Error('試玩頁找不到金錢或網站功能的打包位置');
  }
  // 試玩和正式網站同網域。遊戲模組的所有存檔和設定都放在獨立的鍵。
  const trialStorage = `const localStorage = {
  getItem: (key) => window.localStorage.getItem('beau.try.' + key),
  setItem: (key, value) => window.localStorage.setItem('beau.try.' + key, value),
};
`;

  js = trialStorage + js.replace(freeFlag, 'const TRIAL_FREE = true;');
  // 試玩只顯示版號。帳號、連線、搬進度和更新功能留在正式網站。
  js += '\n' + site.slice(0, site.indexOf(accountFeatures)) + '}\n';
} else {
  js += '\n' + site;
  js += '\n' + read('site/cloud.js'); // 登入＋雲端存檔
  js += '\n' + read('site/online.js'); // 鬼影車排行榜
  js += '\n' + read('site/world.js'); // 大家的世界和參觀車庫
}

// 3. game.css
let css = fs.readFileSync(path.join(tmp, 'tune.css'), 'utf8');
css = css.replace(/^\/\* 大便龍的萬能軟體 — 改車頁.*\*\/\n/, '/* 大便龍的改車遊戲（產生出來的，原始碼在 src/：app/*.css＋garage.css＋site/site.css） */\n') + read('site/site.css');

// 4. index.html（畫面跟萬能軟體的改車頁一樣是 garage.src.html 裡那一段）
const src = read('garage.src.html'), a = '<!--__GARAGE__-->', b = '<!--__/GARAGE__-->';
const i = src.indexOf(a), j = src.indexOf(b, i);
if (i < 0 || j < 0) throw new Error('garage.src.html 找不到 ' + a);
const markup = src.slice(i + a.length, j).replace(/^\n+|\s+$/g, '');
let html = read('site/index.src.html').replace('<!--__GARAGE__-->', () => markup.split('\n').map((l) => '  ' + l).join('\n')).replaceAll('__V__', V);
if (TRY) html = html.replace('<title>大便龍的改車遊戲</title>', '<title>大便龍的改車遊戲（試玩）</title>').replace('<meta name="theme-color"', '<meta name="robots" content="noindex">\n<meta name="theme-color"');

// 5. 寫出去
fs.mkdirSync(path.join(out, 'tune'), { recursive: true });
fs.mkdirSync(path.join(out, 'icons'), { recursive: true });
const glbs = fs.readdirSync(path.join(tmp, 'tune')).filter((f) => f.endsWith('.glb')).sort();
for (const f of fs.readdirSync(path.join(out, 'tune'))) if (!glbs.includes(f)) fs.rmSync(path.join(out, 'tune', f)); // 不用的車身檔刪掉
for (const f of glbs) fs.copyFileSync(path.join(tmp, 'tune', f), path.join(out, 'tune', f));
const glbUrls = [...js.matchAll(/'(tune\/[a-z0-9-]+\.glb\?h=[0-9a-f]{8})'/g)].map((m) => './' + m[1]);
if (glbUrls.length !== glbs.length) throw new Error(`game.js 裡的車身檔網址 ${glbUrls.length} 個，檔案 ${glbs.length} 個`);
// 試玩與正式網站使用分開的車身檔，未發佈的模型不會取代正式網站的快取。
const folder = TRY ? 'try' : 'bodies', target = TRY ? out : path.join(out, folder);
fs.mkdirSync(target, {recursive:true});
const bodyFiles = {};
for (const id of ['supra-a80','av12','gc8','gtr','yaris','ae86','chiron','jesko','sp3',...(TRY ? ['laferrari','huayra','p918','senna','civic','rx7','evo','road','mtb','k2','p8','z2','n4','altis','jp4'] : [])]) {
  for (const asset of [id+'.glb',id+'-high.glb',id+'-normal.glb',(id==='supra-a80'?'supra':id)+'-credits.txt']) {
    const source = path.join(dir, '../docs', folder, asset);
    fs.accessSync(source);
    if (source !== path.join(target,asset)) fs.copyFileSync(source,path.join(target,asset));
    if (!TRY && asset.endsWith('.glb')) {
      const hash = createHash('sha256').update(fs.readFileSync(source)).digest('hex').slice(0,12);
      bodyFiles[asset] = 'bodies/'+asset+'?h='+hash;
      glbUrls.push('./'+bodyFiles[asset]);
    }
  }
}
js = js.replace('const WEB_BODIES = false;', 'const WEB_BODIES = true;');
if (!TRY) js = js.replace('const BODY_FILES = null;', 'const BODY_FILES = '+JSON.stringify(bodyFiles)+';');
if (TRY) { // 試玩頁：正式網站已經有一樣的車身檔就用它的（../tune/），不要在 docs/ 裡多放一份
  const main = path.join(dir, '../docs/tune');
  for (const f of glbs) {
    const m = path.join(main, f), t = path.join(out, 'tune', f);
    if (fs.existsSync(m) && fs.readFileSync(m).equals(fs.readFileSync(t))) { js = js.replaceAll(`'tune/${f}?h=`, `'../tune/${f}?h=`); fs.rmSync(t); }
  }
  if (!fs.readdirSync(path.join(out, 'tune')).length) fs.rmSync(path.join(out, 'tune'), { recursive: true });
}
fs.writeFileSync(path.join(out, 'game.js'), js);
fs.writeFileSync(path.join(out, 'game.css'), css);
fs.writeFileSync(path.join(out, 'index.html'), html);
if (!TRY) fs.writeFileSync(path.join(out, 'sw.js'), read('site/sw.src.js').replace('"__V__"', JSON.stringify(V)).replace('/*__GLB__*/', glbUrls.map((u) => JSON.stringify(u)).join(', ')));
fs.copyFileSync(path.join(dir, 'site/manifest.webmanifest'), path.join(out, 'manifest.webmanifest'));
for (const f of fs.readdirSync(path.join(dir, 'site/icons'))) fs.copyFileSync(path.join(dir, 'site/icons', f), path.join(out, 'icons', f));
fs.writeFileSync(path.join(out, '.nojekyll'), '');
fs.writeFileSync(verFile, JSON.stringify({ build: +V }) + '\n');
fs.rmSync(tmp, { recursive: true, force: true });
const kb = (f) => (fs.statSync(path.join(out, f)).size / 1e3).toFixed(0) + ' KB';
console.log(`docs 內容 ${V}：index.html ${kb('index.html')}、game.js ${kb('game.js')}、game.css ${kb('game.css')}、車身檔 ${glbs.length} 個 →`, out);
