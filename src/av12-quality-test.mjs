// node src/av12-quality-test.mjs （先 build 正式版和試玩頁）
import assert from 'node:assert/strict';
import path from 'node:path';
import { serve, browser } from './lod-serve.mjs';

const srv = await serve(path.join(import.meta.dirname, '../docs'));
const b = await browser();
try {
  const keys = ['gtr','gc8','supra','chiron','jesko','sp3','aventador'];
  // 正式與試玩頁都逐車驗證。另測原車身回退，避免只覆蓋連線正常的情況。
  const bodies=[...keys,'yaris','ae86'];
  const cases=bodies.flatMap(k=>[[k,false,true,false],[k,true,true,false]]);
  for (const k of keys) cases.push([k,false,true,true]);
  cases.push(['aventador',false,false,true],['aventador',false,false,false]);
  for (const [key, trial, startUltra, fallback] of cases) {
    if (process.argv.includes('--release-bodies') && (trial || fallback)) continue;
    if (process.argv.includes('--trial-hyper') && !(trial && ['chiron','jesko','sp3'].includes(key))) continue;
    if (process.argv.includes('--trial-bodies') && !(trial && bodies.includes(key))) continue;
    if (process.argv.includes('--trial-ae86') && !(trial && key==='ae86')) continue;
    if (process.argv.includes('--trial-yaris') && !(trial && key==='yaris')) continue;
    if (process.argv.includes('--trial-supra') && !(trial && key==='supra')) continue;
    const p = await b.newPage({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    const errors = [];
    const files = [];
    p.on('request',req=>{
      const u=new URL(req.url());
      if(u.pathname.startsWith('/bodies/'))files.push(u);
    });
    p.on('pageerror', e => errors.push(e.message));
    await p.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => r.abort());
    await p.route('**/index.html', async r => {
      const response = await r.fetch();
      const body = (await response.text()).replaceAll('https://cdn.jsdelivr.net/npm/three@0.186.1/', '/three/');
      await r.fulfill({ response, body });
    });
    await p.route('**/game.js?*', async r => {
      const response = await r.fetch();
      const anchor = 'const RACE = { on: false, frame: raceFrame };';
      // 只測載入與切換零件，避免每次切換同時重畫整間車庫。
      const body = (await response.text()).replace('renderer.setAnimationLoop((now) => {','void ((now) => {').replace(anchor, anchor +
        'window.testCar = () => ({S, GAME, cur, doorRig, trunkVis, trunkSplit, trunkDrop, apply, sides: typeof bodyDepthBuffer==="undefined"?null:bodyDepthBuffer, car: CARS[cur], half: lookCaps(renderer).half});');
      await r.fulfill({ response, body: fallback ? body.replace('const WEB_BODIES = true;', 'const WEB_BODIES = false;') : body });
    });
    await p.addInitScript(({key, trial, startUltra, fallback}) => {
      window.__roomWatch = false;
      const prefix = trial ? 'beau.try.' : '';
      localStorage.setItem(prefix + 'carid.look', startUltra ? '2' : '0');
      localStorage.setItem(prefix + 'carid.tune', JSON.stringify({
        v: 2, owned: [key==='gc8'?'yaris':'gc8',key], cur: key, money: 450,
        cars: { [key]: { finish: 'matte', ...(!fallback ? {wide:'on'} : {}),
          ...(!startUltra ? {paint:'#1f3fae'} : {}) } }
      }));
    }, {key, trial, startUltra, fallback});
    await p.goto(srv.url + (trial ? '/try' : '') + '/index.html', {timeout:180000});
    await p.waitForFunction(() => window.testCar?.().S && document.querySelector('#status').hidden, null, {timeout:180000});
    if (!fallback && !startUltra) {
      const data=await p.evaluate(()=>{
        const {S, GAME}=window.testCar();
        return [S.trialRoot?.name,S.paint.color.getHexString(),GAME.money,GAME.owned.size];
      });
      assert.deepEqual(data,['av12-normal','1f3fae',450,2]);
      assert.deepEqual(files.map(u=>u.pathname),['/bodies/av12-normal.glb']);
      assert.deepEqual(errors,[]);
      console.log('ok 普通畫質只載入普通車身，保留正式版舊存檔的藍漆、金錢和車輛');
      await p.close();
      continue;
    }
    if (!fallback) {
      const result = await p.evaluate(async () => {
        const {S, GAME, cur, doorRig, trunkVis, trunkSplit, trunkDrop} = window.testCar();
        const av=cur==='aventador', id=av?'av12':cur, wing=av?'up':cur==='yaris'?'gr':cur==='ae86'?'stock':cur==='chiron'?'high':'gt';
        const original=cur==='gc8'?'sti':cur==='sp3'?'gt':'stock', factory=S.wings[original];
        const root = () => S.body.getObjectByName(id+'-ultra');
        const check = (ok,msg) => { if (!ok) throw Error(msg); };
        let shell=root();
        check(shell?.getObjectByName('redTail')?.material.userData.lamp && shell.getObjectByName(av?'daylight':'reflector'), '缺少新車身或燈具');
        check(shell.getObjectByName('paint').material===S.paint && !S.body.getObjectByName('nose-stock'), '車身重疊或車漆不同');
        check(document.querySelector('#carSub a')?.href.endsWith(id+'-credits.txt'), '車身沒有署名');
        S.setWing(original);
        check(factory.visible && (['yaris','ae86','sp3','jesko','chiron'].includes(cur) ? factory.children.length>0 : factory.children[0].name==='wing'),'原廠尾翼');
        S.setWing('none');
        check(!factory.visible && !S.wings[wing].visible,'卸下尾翼');
        S.setWing(wing);
        check((original===wing || !factory.visible) && S.wings[wing].visible,'改裝尾翼');
        if(av) {
          const {apply} = window.testCar();
          check(!S.tex.U.uLiv.value && S.paint.color.getHexString()==='c8141e','預設原廠紅');
          apply(S,'paint','#f4f5f6');
          check(S.paint.color.getHexString()==='f4f5f6','保留另選的白色');
          apply(S,'paint','#1f3fae');
          check(S.paint.color.getHexString()==='1f3fae','選回素色藍');
          check(S.wings.up.getObjectByName('wingEdge') && S.wings.up.getObjectByName('wing').position.y>factory.children[0].position.y && !S.body.getObjectByName('av12-strakes'),'活動尾翼與底盤');
          for (const k of ['stock','track']) {
            S.setKit(k);
            check(shell.getObjectByName('av12-track').visible===(k==='track'),'分流板沒有跟著套件切換');
          }
        } else if (cur==='supra') {
          const trim=S.cabin.getObjectByName('cabin-trim').geometry.attributes.position;
          const [a,b]=S.cabin.userData.overhead;
          for(let i=a.trim;i<b.trim;i++) check(trim.getX(i)<-.075,'內襯穿過前擋上緣');
        }
        if(cur==='supra') for(const k of ['stock','track','bomex']) {
          S.setKit(k);
          check(shell.getObjectByName('supra-bomex').visible===(k!=='stock'),'套件 '+k);
        }
        // 從存檔以寬體進入，四個輪口都要跟著輪距加寬，不能再掛舊版輪拱。
        if (['gtr','gc8','yaris','ae86'].includes(cur)) {
          check(!S.body.children.some(o=>o.name.startsWith('bk:') || ['yaris-mirror','yaris-pipe'].includes(o.name)), '舊車身重疊');
          check(shell.getObjectByName('glass')?.material===S.glass,'車窗材質未套用');
          for (const k of ['stock','track','stock']) S.setKit(k);
        }
        if (['chiron','jesko','sp3'].includes(cur)) {
          check(!S.body.children.some(o=>o.userData.originalTrim),'原車空力件重疊');
          for (const k of ['stock','track','stock']) {
            S.setKit(k);
            check(S.body.getObjectByName('hyper-track').visible===(k==='track'),'賽道套件');
          }
          check(shell.getObjectByName('glass').material===S.glass,'玻璃材質');
        }
        if (cur==='ae86') {
          const pop=S.body.getObjectByName('popup').userData.pop;
          const pivot=()=>S.trialRoot.getObjectByName('trueno-lamps');
          pop.set(false,0);
          check(pivot().rotation.z<-.7 && !S.body.getObjectByName('ae86-mirror'),'跳燈收起及後照鏡');
          pop.set(true,.3);pop.step(.15);
          const angle=pivot().rotation.z;
          check(angle>-.7 && angle<0,'跳燈半開');
          await S.setDetailQuality(1);
          check(pivot().rotation.z===angle,'換畫質維持跳燈');
          pop.step(.15);
          check(pivot().rotation.z===0,'跳燈升起');
          pop.set(false,0);
          await S.setDetailQuality(2);
          check(pivot().rotation.z<-.7,'跳燈關閉');
          shell=root();
        }
        const panels = shell.getObjectByName('paint').geometry;
        const {position:p, normal:n} = panels.attributes;
        const shape = () => Array.from({length:p.count}, (_,i) => p.getZ(i));
        const wide = shape(), track = S.wheels.map(w => w.parent.position.z);
        check(!S.body.getObjectByName('wide') && shell.getObjectByName('inside').geometry===panels, '寬體與內襯沒有共用車殼');
        S.setWide(false);
        const plainZ = shape(), normalZ = plainZ.map((_,i) => n.getZ(i));
        S.wheels.forEach((w,j) => {
          const h = w.parent.position, s = Math.sign(h.z), push = s*(track[j]-h.z);
          check(push>.045 && plainZ.some((z,i) => s*z>.8 && s*(wide[i]-z)>=push-.002 &&
            Math.hypot(p.getX(i)-h.x,p.getY(i)-h.y)<.46), '輪口沒有跟輪胎一起加寬 '+j);
        });
        S.setWide(true);
        S.setWide(false);
        check(plainZ.every((z,i) => z===p.getZ(i) && normalZ[i]===n.getZ(i)), '還原原廠車殼和法線');
        S.setWide(true);
        check(wide.every((z,i) => z===p.getZ(i)), '重複套寬體時變形累加');
        let freed=false;
        shell.getObjectByName('paint').geometry.addEventListener('dispose',()=>{freed=true;});
        const atLevel=lv=>S.trialRoot?.name===id+['-normal','-high','-ultra'][lv];
        const count=()=>{
          let n=0;
          S.trialRoot.traverse(o=>{if(o.isMesh)n+=(o.geometry.index||o.geometry.attributes.position).count/3;});
          return n;
        };
        const big=count();
        await S.setDetailQuality(1);
        const mid=count();
        check(freed && atLevel(1) && mid>big*.5 && mid<big && S.glass.envMap?.image.width===1024 && S.paint.envMap===S.glass.envMap, '高畫質未使用精簡車身');
        const pending=S.setDetailQuality(2);
        await S.setDetailQuality(0);
        await pending;
        check(atLevel(0) && count()<mid && S.glass.envMap?.image.width===256 && S.paint.envMap===S.glass.envMap,'切回普通後仍有高畫質車身或反射');
        for (const lv of [1,0]) {
          await S.setDetailQuality(lv);
          const mesh=S.trialRoot.getObjectByName('paint').geometry.attributes.position;
          const edge=Array.from({length:mesh.count},(_,i)=>mesh.getZ(i));
          S.setWide(false);
          for (const w of S.wheels) {
            const h=w.parent.position;
            check(edge.some((z,i)=>Math.sign(h.z)*(z-mesh.getZ(i))>.04 &&
              Math.hypot(mesh.getX(i)-h.x,mesh.getY(i)-h.y)<.46),'精簡輪拱脫離輪口');
          }
          S.setWide(true);
          check(!S.body.getObjectByName('wide') && edge.every((z,i)=>z===mesh.getZ(i)), '精簡寬體還原');
        }
        const doors=doorRig(S,cur);
        doors.snap(0,1);
        for (const lv of [2,1,0]) {
          await S.setDetailQuality(lv);
          S.setWide(false); S.setWide(true);
          if (av) check(S.body.getObjectByName('door-mirrorL') && S.body.getObjectByName('door-glassL'),'剪刀門的鏡片與側窗');
          check(doors.open(0) && atLevel(lv) && S.body.getObjectByName(av?'door-paintL':'door-paint'), '換車身時車門沒有切開');
        }
        doors.snap(0,0);
        const trunk=trunkVis(S);
        trunkSplit(trunk,true);
        for (const lv of [2,1,0]) {
          await S.setDetailQuality(lv);
          S.setWide(false); S.setWide(true);
          check(trunk.cut && atLevel(lv),'行李廂開啟時切換畫質');
        }
        trunkDrop();
        S.dropTrial();
        check(!S.trialRoot && S.body.getObjectByName('wide')?.visible && S.cabin.scale.y===1 && S.wings[wing].visible && S.paint.userData.finish==='matte','還原座艙、寬體與改裝');
        if (av) check(S.paint.color.getHexString()==='1f3fae','舊車身使用原色');
        return [cur,GAME.money,GAME.owned.size];
      });
      assert.deepEqual(errors, []);
      assert.deepEqual(result,trial ? [key,9999999,26] : [key,450,2]);
      if (!trial) {
        const id=key==='aventador'?'av12':key==='supra'?'supra-a80':key;
        assert.deepEqual(new Set(files.map(u=>u.pathname)),new Set(['','-high','-normal'].map(s=>'/bodies/'+id+s+'.glb')));
        assert.ok(files.every(u=>/^[a-f0-9]{12}$/.test(u.searchParams.get('h'))));
      } else assert.equal(files.length,0);
      console.log('ok',trial?'試玩':'正式',key,'新車身、燈具、套件、尾翼和署名');
      console.log('ok 切換三種畫質、取消載入、還原改裝和存檔');
      console.log('ok 開車門和行李廂時切換車身');
      console.log('ok 高與普通畫質各自精簡車身和反射');
      console.log('ok 寬體存檔、四輪輪拱、輪距、還原和切換畫質');
      await p.close();
      continue;
    }
    const results = await p.evaluate(startUltra => {
      const {S, GAME, cur, car, half} = window.testCar();
      const states = [], kits = [], shape = [];
      const shell = S.body.getObjectByName('paint');
      function measure() {
        const g=shell.geometry, d=g.morphAttributes.position?.[0];
        const lining=S.cabin.getObjectByName('cabin-trim');
        if (!d) {
          if(lining.geometry.morphAttributes.position) throw Error('降畫質後內門板沒有還原');
          return 0;
        }
        if(!lining.geometry.morphAttributes.position || lining.morphTargetInfluences[0]!==1)
          throw Error('車身與內門板沒有一起收腰');
        if (!g.morphTargetsRelative || shell.morphTargetInfluences[0] !== 1 ||
            g.morphAttributes.normal[0].count !== d.count || g.attributes.position.count !== d.count) {
          throw Error('車身變形資料與頂點數不符');
        }
        let min=0, max=0, shoulder=0, front=0, arch=0, waist=0, hood=0, roof=0;
        for(let i=0;i<d.count;i++) {
          const x=d.getX(i), y=Math.abs(d.getY(i)), z=Math.abs(d.getZ(i));
          const px=g.attributes.position.getX(i), py=g.attributes.position.getY(i);
          if(!(Math.abs(x)<.2 && y<.09 && z<.135)) throw Error('不正常的車身位移');
          if(px<-.81) {
            min=Math.min(min,x); max=Math.max(max,x); shoulder=Math.max(shoulder,z);
          }
          if(px>1.6) front=Math.max(front,Math.abs(x));
          if(px>.9 && py>.48) arch=Math.max(arch,z);
          if(px>.96 && px<1.51 && py>.56) hood=Math.max(hood,y);
          if(Math.abs(px)<.55 && py>.29) waist=Math.max(waist,z);
          if(Math.abs(px)<.55 && py>1) roof=Math.max(roof,y);
        }
        // SUPRA 的車鼻是兩片獨立可換的網格，兩套都必須接上葉子板。
        if(cur==='supra') {
          front=Infinity;
          for(const k of ['stock','bomex']) {
            const f=S.noses[k].geometry.morphAttributes.position[0];
            let peak=0;
            for(let i=0;i<f.count;i++) peak=Math.max(peak,Math.abs(f.getX(i)));
            front=Math.min(front,peak);
            if(k==='stock') {
              let rise=0;
              for(let i=0;i<f.count;i++) rise=Math.max(rise,f.getY(i));
              if(rise<.07) throw Error('原廠進氣口沒有向上延伸');
              // 方向燈下方的風道和外框必須貼住同一個保桿，不能穿入漆面。
              const original=S.noses.stock.geometry.attributes.position.clone();
              for(let j=0;j<original.array.length;j++) original.array[j]+=f.array[j];
              const nose=window.testCar().sides([{attributes:{position:original},index:S.noses.stock.geometry.index}],228,214,'end');
              let slots=0;
              for(const m of S.body.getObjectByName('supra-stock').children) {
                const g=m.geometry, p=g.attributes.position, d=g.morphAttributes.position[0];
                for(let j=0;j<p.count;j++) {
                  const y=p.getY(j)+d.getY(j),z=Math.abs(p.getZ(j)+d.getZ(j));
                  if(y>.37 || z<.635 || z>.712) continue;
                  const gap=p.getX(j)+d.getX(j)-nose(z*200,y*200);
                  if(!(gap>-.004 && gap<.024)) throw Error('前保桿風道沒有貼合 '+gap);
                  slots++;
                }
              }
              if(!slots) throw Error('沒有量到前保桿風道');
            }
          }
        }
        if(!(front>.035 && arch>.025 && hood>.018 && waist>.016 && roof>.007))
          throw Error('車頭、輪拱、引擎蓋、車側或車頂沒有成形 '+[front,arch,hood,waist,roof]);
        if (!(shoulder>.015 && max-min>.05 && min>-.16 && max<.2)) throw Error('車身深度異常 '+[min,max,shoulder]);
        return Math.round((max-min)*1000);
      }
      // 曲面深度若取到車身外，零件頂點會被拉回車身中央。
      if (startUltra) {
        // 在實際的車庫模型上比較內外兩層，包含面積很大的內飾三角形中間。
        const sides=window.testCar().sides;
        const project=meshes=>sides(meshes.map(mesh=>{
          const g=mesh.geometry, p=g.attributes.position.clone(), delta=g.morphAttributes.position?.[0];
          if(delta) for(let i=0;i<p.array.length;i++) p.array[i]+=delta.array[i];
          return {attributes:{position:p},index:g.index};
        }),426,220,'side');
        // 連同印在儀表材質上的喇叭網、金屬門把和開關一起檢查。
        const skin=project([shell]), lining=project(S.cabin.children.filter(o=>o.isMesh));
        let samples=0;
        for(let i=160;i<=300;i+=4) for(let j=60;j<=122;j+=4) {
          const outside=skin(i,j), inside=lining(i,j);
          if(outside>.68 && inside>.55) {
            if(inside>=outside) throw Error(cur+' 內門板穿出車殼 '+[i,j,inside,outside]);
            samples++;
          }
        }
        if(samples<10) throw Error(cur+' 沒有量到門板');
        let panels=0;
        S.body.traverse(o=>{
          if (o.name!=='body-panels') return;
          const p=o.geometry.attributes.position;
          panels++;
          for(let i=0;i<p.count;i+=3) {
            for(let j=i;j<i+3;j++) {
              const k=i+(j-i+1)%3;
              const edge=Math.hypot(p.getX(j)-p.getX(k),p.getY(j)-p.getY(k),p.getZ(j)-p.getZ(k));
              if(!(edge<.17 && Math.abs(p.getZ(j))<1.18)) throw Error(cur+' 的鈑件拉伸異常 '+edge);
            }
          }
        });
        if(!panels) throw Error('找不到側裙和引擎蓋收邊');
      }
      if (['chiron','jesko','sp3','gc8','gtr'].includes(cur)) {
        S.body.getObjectByName(cur+'-ultra').traverse(o=>{
          if (!o.isMesh || o.material.map || o.name==='body-panels') return;
          const pos=o.geometry.attributes.position;
          for(let i=0;i<pos.count;i++) {
            if(!(Math.abs(pos.getX(i))>1.4)) throw Error(cur+' 的車頭或車尾零件超出取樣範圍');
          }
        });
      }
      if (cur === 'supra') {
        for (const k of ['stock','track','bomex']) {
          S.setKit(k);
          if(startUltra && S.tex.U.uSupraVents.value!==(k==='stock'?0:1))
            throw Error('原廠引擎蓋和改裝排熱口沒有跟著套件切換');
          kits.push([S.body.getObjectByName('supra-stock').visible, S.body.getObjectByName('supra-bomex').visible]);
        }
      }
      let disposed = 0;
      function record() {
        if (startUltra) {
          shape.push(measure());
          const detailed=!!shape.at(-1);
          if(cur==='supra' && !!S.tex.U.uSupraVents!==detailed)
            throw Error('排熱口的遮罩沒有隨畫質切換');
          if(cur==='supra' && S.body.getObjectByName('a80-mirror')) {
            const mounts=S.body.children.filter(o=>o.name==='a80-mirror');
            if(mounts.length!==2 || mounts.some(m=>m.children.length!==(detailed?4:3)))
              throw Error('後照鏡沒有隨畫質切換');
            const wing=S.wings.stock.children[0].geometry;
            wing.computeBoundingBox();
            if((wing.boundingBox.max.y>1.17)!==detailed) throw Error('原廠尾翼拱度未還原');
            for(const mount of mounts) {
              const mirror=mount.children.find(m=>m.material===S.mats.mirrorGlass);
              if(!mirror) throw Error('缺少後照鏡鏡片');
              if(detailed && mirror.geometry.attributes.normal.getX(1)>-.85)
                throw Error('鏡面沒有朝後');
            }
          }
          if(cur==='sp3' && (!!S.paint.defines.SP3_LOUVRES!==detailed ||
            !!S.mats.sp3Fin.defines.SP3_LOUVRES!==detailed))
            throw Error('車尾散熱槽的消光沒有隨畫質切換');
          if(cur==='aventador' && (S.tex.U.uWell.value.z!==(detailed ? .897 : 1) ||
            S.tex.U.uWellR.value.z!==(detailed ? .927 : 1))) throw Error('輪拱內側遮罩沒有還原');
          if(cur==='aventador' && S.body.getObjectByName('av12-strakes').scale.z!==(detailed ? .934 : 1))
            throw Error('側風道葉片沒有隨畫質切換');
        }
        const group = S.body.getObjectByName(cur === 'aventador' ? 'av12-ultra' : cur + '-ultra');
        if (cur === 'gtr') {
          const trim=S.body.getObjectByName('r34-trim');
          if (!!trim!==!!group || !!S.mats.carbon.map!==!!group || !!S.paint.clearcoatNormalMap!==!!group)
            throw Error('R34 頭燈、碳纖維和車漆貼圖沒有隨畫質切換');
          if (trim && trim.children.filter(o=>o.isSprite).length!==2)
            throw Error('R34 頭燈缺件');
        }
        const map = S.paint.envMap;
        if (group) map.addEventListener('dispose', () => disposed++);
        let triangles = 0;
        S.car.traverseVisible(o => {
          if (o.isMesh) triangles += (o.geometry.index || o.geometry.attributes.position).count / 3;
        });
        states.push([!!group, !!map, S.spec.wheels.style !== car.spec.wheels.style, triangles, S.paint.userData.finish]);
      }
      record();
      for (const lv of [1,2,0]) {
        document.querySelector('#lookRow [data-l="'+lv+'"]').click();
        record();
      }
      // 已經切開車體時切換畫質，測量的是實際掛在車上的那片網格。
      if (startUltra && ['gtr','gc8','supra'].includes(cur)) {
        const {doorRig,trunkVis,trunkSplit,trunkDrop}=window.testCar();
        const doors=doorRig(S,cur);
        doors.snap(0,1);
        for(const lv of [2,0]) {
          S.setDetailQuality(lv);
          // 把手要掛在正在轉動的門板上，不能留在後葉子板。
          let handle=false;
          S.body.traverse(o=>{
            if(o.name!=='door-body-panels') return;
            const g=o.geometry, p=g.attributes.position;
            for(const i of g.index.array) if(p.getX(i)<-.27 && p.getY(i)>.746) handle=true;
          });
          if(handle!==(lv===2)) throw Error('門把沒有跟著車門和畫質切換');
          if(!doors.open(0) || measure()!== (lv?shape[0]:0)) throw Error('車門開啟時車身變形錯誤');
        }
        doors.snap(0,0);
        const trunk=trunkVis(S);
        trunkSplit(trunk,true);
        for(const lv of [2,0]) {
          S.setDetailQuality(lv);
          if(!trunk.cut || measure()!== (lv?shape[0]:0)) throw Error('行李廂開啟時車身變形錯誤');
        }
        trunkDrop();
      }
      return { cur, half, kits, states, disposed, shape, money: GAME.money, count: GAME.owned.size };
    }, startUltra);
    console.log(results);
    assert.deepEqual(errors, []);
    assert.equal(results.cur,key);
    if (startUltra) {
      assert.deepEqual(results.shape,[results.shape[0],0,results.shape[0],0]);
      assert.ok(results.shape[0]>50);
      console.log('ok',key,'只有超高畫質重塑車尾和後葉子板');
      console.log('ok',key,'車頭、輪拱、引擎蓋、腰線、車頂和側裙成形');
      console.log('ok',key,'車門中段的內飾收在外殼內');
    }
    if (key === 'supra') {
      assert.deepEqual(results.kits,[[true,false],[false,true],[false,true]]);
      console.log('ok 原廠、賽道、改裝套件有對應的前保桿零件');
    }
    assert.equal(results.half,true);
    assert.equal(results.count,trial ? 26 : 2);
    assert.equal(results.money,trial ? 9999999 : 450);
    console.log('ok', trial ? '試玩存檔' : '正式存檔');
    const [first, high, ultra, normal] = results.states;
    assert.deepEqual(first,startUltra ? ultra : normal);
    assert.deepEqual(high,normal);
    assert.deepEqual(normal.slice(0,3),[false,false,false]);
    assert.deepEqual(ultra.slice(0,3),[true,true,['aventador','supra','gtr'].includes(key)]);
    assert.ok(ultra[3] > normal[3]);
    console.log('ok 超高畫質增加立體零件、保留各車款的輪圈設定');
    assert.equal(results.disposed,startUltra ? 2 : 1);
    assert.ok(results.states.every(s=>s[4]==='matte'));
    console.log('ok 降級釋放貼圖、恢復面數、保留消光漆');
    await p.close();
  }
} finally { await b.close(); srv.close(); }
