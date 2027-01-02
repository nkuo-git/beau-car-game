// 把 3D 車庫＋賽道放進 App（carid-pwa 的「改車」頁）：產生 tune.html、tune.css、tune.js、tune/<車>.glb
// node build-app.mjs <repo 資料夾> <內容版號>（版號跟 app.js 的 WEB_BUILD 一樣）
// 跟 build-art.mjs 用同一份原始碼：garage.src.html 裡 <!--__GARAGE__--> 框起來的畫面、module 程式、garage.css、race.src.js、town.src.js
// 輕量車（carlod.js）：body-<key>-lod.glb → tune/<key>-lod.glb；carlod.js 裡的 'car-<key>-lod.txt' 換成 'tune/<key>-lod.glb?h=<雜湊>'，大小填進 {/*__LOD_SIZES__*/}
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const dir = import.meta.dirname;
const [repo, V] = process.argv.slice(2);
const trial = process.argv.includes('--try');
if (!repo || !/^\d+$/.test(V || '')) throw new Error('用法：node build-app.mjs <repo 資料夾> <內容版號>');
// 車：[key, 車身 glb, 車庫試做頁用的檔名（會換成 tune/<key>.glb）, 內嵌的 js]
const CARS = [
  ['supra', 'body-q.glb', 'car-glb.txt', []],
  ['gtr', 'body-gtr-q.glb', 'car-gtr.txt', ['r34-detail.js']],
  ['sp3', 'body-sp3-q.glb', 'car-sp3.txt', ['sp3-look.js', 'sp3-spec.js']],
  ['jesko', 'body-jesko-q.glb', 'car-jesko.txt', ['jesko-look.js', 'jesko-spec.js']],
  ['yaris', 'body-yaris-q.glb', 'car-yaris.txt', ['yaris-look.js', 'yaris-spec.js']],
  ['gc8', 'body-gc8-q.glb', 'car-gc8.txt', ['gc8-look.js', 'gc8-spec.js']],
  ['p918', 'body-p918-q.glb', 'car-p918.txt', ['p918-look.js', 'p918-spec.js']],
  // 2026-10-17 新的 10 台車（照 Wikimedia 照片做的，車名是自己編的）
  ['rx7', 'body-rx7-q.glb', 'car-rx7.txt', ['rx7-look.js', 'rx7-spec.js']],
  ['chiron', 'body-chiron-q.glb', 'car-chiron.txt', ['chiron-look.js', 'chiron-spec.js']],
  ['ae86', 'body-ae86-q.glb', 'car-ae86.txt', ['ae86-look.js', 'ae86-spec.js']],
  ['aventador', 'body-aventador-q.glb', 'car-aventador.txt', ['aventador-look.js', 'aventador-spec.js', 'car-detail.js', 'av12-detail.js']],
  ...(trial ? [['legacy', 'body-legacy-q.glb', 'car-legacy.txt', ['legacy-look.js', 'legacy-spec.js']]] : []),
  ['altis', 'body-altis-q.glb', 'car-altis.txt', ['altis-look.js', 'altis-spec.js']],
  ['senna', 'body-senna-q.glb', 'car-senna.txt', ['senna-look.js', 'senna-spec.js']],
  ['huayra', 'body-huayra-q.glb', 'car-huayra.txt', ['huayra-look.js', 'huayra-spec.js']],
  ['laferrari', 'body-laferrari-q.glb', 'car-laferrari.txt', ['laferrari-look.js', 'laferrari-spec.js']],
  ['civic', 'body-civic-q.glb', 'car-civic.txt', ['civic-look.js', 'civic-spec.js']],
  ['evo', 'body-evo-q.glb', 'car-evo.txt', ['evo-look.js', 'evo-spec.js']],
  ['monster', 'body-monster-q.glb', 'car-monster.txt', ['monster-look.js', 'monster-spec.js']], // 第 4 批：越野車（越野車場的越野車行賣的）；輕量車 body-monster-lod.glb（monster-lod.mjs）
  ['jp4', 'body-jp4-q.glb', 'car-jp4.txt', ['jp4-look.js', 'jp4-spec.js']], // 第 48 批：J4 吉普車（越野車行賣的）；輕量車 body-jp4-lod.glb（make-lod.mjs）
  ['k2', 'body-k2-q.glb', 'car-k2.txt', ['k2-look.js', 'k2-spec.js']], // 第 51 批：K2 小越野車（越野車行賣的）；輕量車 body-k2-lod.glb（make-lod.mjs）
  ['p8', 'body-p8-q.glb', 'car-p8.txt', ['p8-look.js', 'p8-spec.js']], // 第 53 批：P8 皮卡（越野車行賣的）；輕量車 body-p8-lod.glb（make-lod.mjs）
  ['z2', 'body-z2-q.glb', 'car-z2.txt', ['z2-look.js', 'z2-spec.js']], // 第 56 批：Z2 沙灘車（越野車行賣的；騎的）；輕量車 body-z2-lod.glb（make-lod.mjs）
  ['n4', 'body-n4-q.glb', 'car-n4.txt', ['n4-look.js', 'moto-spec.js', 'n4-spec.js']], // 第 62 批：N4 街車（阿財車行賣的；騎的）；輕量車 body-n4-lod.glb（make-lod.mjs）
  ['mtb', 'body-mtb-q.glb', 'car-mtb.txt', ['bike-spec.js']], // 第 67 批：腳踏車（阿財車行賣的；騎的）：整台在 bike-spec.js，車身檔只是看不到的小方塊（make-bike.mjs）；輕量車 body-mtb-lod.glb（make-lod.mjs）
  ['road', 'body-road-q.glb', 'car-road.txt', []], // 第 67 批：一般腳踏車（跟上面同一個 bike-spec.js）
];
const NOLOD = []; // 沒有輕量車的車（不停車位、不擺阿財車行）；怪獸卡車現在有了（body-monster-lod.glb）
const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8');
const strip = (f) => read(f).split('\n').filter((l) => !/^import /.test(l)).join('\n').replace(/^export (const|function) /gm, '$1 ');
let code = ['masks.js', 'gtr-look.js', 'parts.js', 'supra.js', 'supra-detail.js', 'supra-trial.js', 'utility-trial.js', 'sport-detail.js', 'rear-shape.js', 'body-panels.js', 'popup.js', 'cabin.js', 'doors.js', 'wings.js', 'wide.js', 'tower.js', 'apt.js', 'sound.js', 'street.js', 'police.js', 'petshop.js', 'farcars.js', 'vdrest.js', 'vdsign.js', 'vdtraffic.js', 'vdcrowd.js', 'viaduct.js', 'hills.js', 'village.js', 'interiors.js', 'folks.js', 'terrain.js', 'drive.js', 'offroad.js', 'circuit.js', 'neihu-data.js', 'nhstreet.js', 'nhfronts.js', 'nhstores.js', 'nhblocks.js', 'nhfaces.js', 'nhslope.js', 'nhsurvey.js', 'nhobserved.js', 'nhwende.js', 'nhpass.js', 'nhdistrict.js', 'nhsigns.js', 'mrt.js', 'jiangnan.js', 'neihu.js', 'mountain.js', 'orbay.js', 'damage.js', 'walk.js', 'bigmap.js', 'character.js', 'animals.js', 'lookpanel.js', ...CARS.flatMap((c) => c[3]), 'carlod.js', 'ghost.js', 'npc.js', 'crush.js', 'police-ai.js', 'guns.js', 'gunshop.js', 'look.js'].map((f) => `// ---- ${f} ----\n${strip(f)}`).join('\n');
const src = read('garage.src.html');
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); if (i < 0 || j < 0) throw new Error('找不到 ' + a); return src.slice(i + a.length, j); };

// tune/<key>.glb：直接放 glb（不用像 artifact 那樣轉成 base64 文字）
fs.mkdirSync(path.join(repo, 'tune'), { recursive: true });
// 網址後面接車身檔的雜湊（不是內容版號）：車身沒改就不用重新下載（每台 1–2 MB，手機流量）
const sizes = {}, hashes = {}, lodSizes = {};
for (const [key, glb] of CARS) {
  // gc8-bake.mjs gtr --trial 另存試作車身。上線後沒有獨立檔案就與正式版共用。
  const preview = path.join(dir, '../docs/try/tune/gtr.glb');
  const modelFile = trial && key === 'gtr' && fs.existsSync(preview) ? preview : path.join(dir, glb);
  const b = fs.readFileSync(modelFile); fs.writeFileSync(path.join(repo, 'tune', key + '.glb'), b);
  sizes[key] = b.length; hashes[key] = crypto.createHash('sha1').update(b).digest('hex').slice(0, 8);
  if (NOLOD.includes(key)) continue; // 第 4 批：越野車沒有輕量車
  // 輕量車：tune/<key>-lod.glb（一台 200～250 KB），網址一樣接雜湊
  const l = fs.readFileSync(path.join(dir, `body-${key}-lod.glb`)); fs.writeFileSync(path.join(repo, 'tune', key + '-lod.glb'), l);
  lodSizes[key] = l.length;
  const name = `'car-${key}-lod.txt'`;
  if (code.split(name).length !== 2) throw new Error('carlod.js 的 ' + name + ' 要剛好一個');
  code = code.replace(name, `'tune/${key}-lod.glb?h=${crypto.createHash('sha1').update(l).digest('hex').slice(0, 8)}'`);
}
if (code.split('{/*__LOD_SIZES__*/}').length !== 2) throw new Error('carlod.js 的 {/*__LOD_SIZES__*/} 要剛好一個');
code = code.replace('{/*__LOD_SIZES__*/}', JSON.stringify(lodSizes));

// tune.js
let js = cut('<script type="module">', '</script>')
  .replace('/*__YARIS__*/', "yaris: { file: 'car-yaris.txt', size: SIZES.yaris, spec: YARIS_SPEC, btn: ['YARIS', '小鋼砲 · 白'], ...YARIS_GARAGE },");
for (const [key, , txt] of CARS) { if (!js.includes(`'${txt}'`)) throw new Error('找不到 ' + txt); js = js.replace(`'${txt}'`, `'tune/${key}.glb?h=${hashes[key]}'`); }
js = js.replace('/*__INLINE__*/', () => code).replace('__SIZES__', JSON.stringify(sizes))
  .replace('/*__RACE__*/', () => `// ---- race.src.js ----\n${read('race.src.js')}`)
  .replace('/*__TOWN__*/', () => `// ---- town.src.js ----\n${read('town.src.js')}\n// ---- circuit.src.js ----\n${read('circuit.src.js')}\n// ---- neihu.src.js ----\n${read('neihu.src.js')}\n// ---- ghost.src.js ----\n${read('ghost.src.js')}\n// ---- net.src.js ----\n${read('net.src.js')}\n// ---- seat.src.js ----\n${read('seat.src.js')}\n// ---- mart.src.js ----\n${read('mart.src.js')}\n// ---- pet.src.js ----\n${read('pet.src.js')}\n// ---- cardoor.src.js ----\n${read('cardoor.src.js')}`);
js = `// 大便龍的萬能軟體 — 改車（3D 車庫＋開車出門的小村莊＋400 公尺直線加速）
// 這個檔是產生出來的，不要直接改：原始碼和指令在專案檔案 tune-game/supra3d/（build-app.mjs）
${js.trim()}

// ---- App 的改車頁才有的 ----
// 標題旁的版本號：0.外殼.內容，跟汽車、麥塊那兩頁一樣
(function paintVersion() {
  const el = document.getElementById('brandVer'), web = new URL(import.meta.url).searchParams.get('v');
  if (!el || !web) return;
  const app = /CaridApp\\/(\\d+)/.exec(navigator.userAgent || '');
  el.textContent = '0.' + (app ? app[1] : 0) + '.' + web;
})();
// 記住汽車裡最後看的是改車：從麥塊按「汽車」回來會回到這頁
try { sessionStorage.setItem('carid.tab', 'tune'); } catch { /* 不給用就算了 */ }
// 已經在改車頁再點底部的「汽車」：捲回最上面
document.getElementById('carTab').addEventListener('click', (e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
`;
fs.writeFileSync(path.join(repo, 'tune.js'), js);

// tune.css：App 的顏色和外框（從 styles.css 抄的：顏色、標題列、四個功能的切換、底部分頁）＋車庫的元件
const css = ['s1.css', 's2.css', 's3.css'].map((f) => fs.readFileSync(path.join(dir, 'app', f), 'utf8')).join('\n')
  + fs.readFileSync(path.join(dir, 'app', 'tune-vars.css'), 'utf8') + read('garage.css');
fs.writeFileSync(path.join(repo, 'tune.css'), `/* 大便龍的萬能軟體 — 改車頁（產生出來的，原始碼在 tune-game/supra3d：app/*.css＋garage.css） */\n${css}`);

// tune.html
const markup = cut('<!--__GARAGE__-->', '<!--__/GARAGE__-->').replace(/^\n+|\s+$/g, '');
const html = fs.readFileSync(path.join(dir, 'app', 'tune.src.html'), 'utf8').replace('<!--__GARAGE__-->', () => markup.split('\n').map((l) => '  ' + l).join('\n')).replaceAll('__V__', V);
fs.writeFileSync(path.join(repo, 'tune.html'), html);
console.log('tune.html', html.length, 'tune.js', js.length, 'tune.css', css.length, 'glb', Object.entries(sizes).map(([k, n]) => `${k} ${(n / 1e6).toFixed(2)}MB (${lodSizes[k] ? `lod ${(lodSizes[k] / 1e3).toFixed(0)}KB` : '沒有輕量車'})`).join(', '));
