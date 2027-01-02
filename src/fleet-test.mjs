// node src/fleet-test.mjs [車名…]。先 build 試玩頁，FLEET_SHOTS 指定選用的車庫截圖目錄。
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {serve} from './lod-serve.mjs';
import pw, {PW_CHROME} from './pw.mjs';

const keys=process.argv.slice(2);
if(!keys.length) keys.push('huayra','legacy','laferrari','road','mtb','p918','senna','civic','altis','rx7','evo');
const srv=await serve(path.join(import.meta.dirname,'../docs'));
const browser=await pw.chromium.launch({executablePath:PW_CHROME,args:[
  '--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'
]});
try {
  const page=await browser.newPage({viewport:{width:410,height:896},serviceWorkers:'block'});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('console',m=>{if(m.type()==='error' || m.text().includes('車身載入失敗')) console.warn(m.text());});
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());
  await page.route('**/index.html',async r=>{
    const response=await r.fetch();
    const body=(await response.text()).replace(/<link [^>]*fonts.g[^>]+>/g,'')
      .replaceAll('https://cdn.jsdelivr.net/npm/three@0.186.1/','/three/');
    await r.fulfill({response,body});
  });
  await page.route('**/game.js?*',async r=>{
    const response=await r.fetch(), anchor='const RACE = { on: false, frame: raceFrame };';
    const body=(await response.text()).replace('renderer.setAnimationLoop((now) => {','void ((now) => {')
      .replace(anchor,anchor+`
        window.fleet=()=>({S,cur,GAME,CARS,PERF,cabinSeats,doorProbe,doorRig,trunkVis,trunkSplit,trunkDrop,
          switchCar:async k=>{await showCar(k);liftAnim?.cancel();},
          hatch:()=>{const old=tripS;try{tripS=S;return trunkVis(S);}finally{tripS=old;}},
          shot:(a,d,h,tx,ty)=>{
            for(const [k,car] of Object.entries(built))car.car.visible=k===cur;
            controls.autoRotate=false;renderer.setPixelRatio(1);renderer.setSize(800,560,false);
            const fov=camera.fov;
            if(Math.abs(a-Math.PI/2)<.001)camera.fov=47;
            camera.aspect=800/560;camera.updateProjectionMatrix();
            controls.target.set(tx,ty,0);
            camera.position.set(tx+Math.cos(a)*d,h,-Math.sin(a)*d);
            controls.update();renderer.render(scene,camera);camera.fov=fov;
            return [renderer.info.render.calls,renderer.info.render.triangles,renderer.domElement.toDataURL()];
          }
        });`);
    await r.fulfill({response,body});
  });
  await page.addInitScript(key=>{
    window.__roomWatch=false;
    localStorage.setItem('beau.try.carid.look','0');
    localStorage.setItem('beau.try.carid.tune',JSON.stringify({v:2,owned:['gc8',key],cur:key,cars:{}}));
  },keys[0]);
  await page.goto(srv.url+'/try/index.html',{timeout:240000});
  await page.waitForFunction(()=>window.fleet?.().S && document.querySelector('#status').hidden,null,{timeout:240000});
  for(const key of keys) {
    console.log('測試',key);
    await page.evaluate(async k=>{
      if(window.fleet().cur!==k) await window.fleet().switchCar(k);
      const {S,cur,GAME,CARS,PERF}=window.fleet();
      if(!S || cur!==k || !GAME.owned.has(k) || GAME.owned.size!==Object.keys(CARS).length) throw Error('試玩車庫');
      const id=k==='aventador'?'av12':k;
      if(!document.querySelector('#carSub a')?.href.endsWith(id+'-credits.txt')) throw Error('署名');
      for(const lv of [0,1,2]) {
        await S.setDetailQuality(lv);
        if(S.trialRoot?.name!==id+['-normal','-high','-ultra'][lv]) throw Error('車身精度 '+lv);
        if(S.paint.envMap?.image.width!==[256,1024,2048][lv]) throw Error('反射貼圖 '+lv);
        if(k==='huayra'||k==='aventador') {
          const d=window.fleet().doorRig(S,k);
          for(const [i,s] of ['L','R'].entries()) {
            d.snap(i,1);
            if(!d.open(i) || !S.body.getObjectByName('door-paint'+s) || !S.body.getObjectByName('door-glass'+s)) throw Error('可動車門 '+s);
            d.snap(i,0);
          }
        }
        if(k==='legacy') {
          // 每扇窗要整片跟著自己的門走，不可把玻璃切成兩半。
          const f=window.fleet(), glass=S.trialRoot.getObjectByName('glass').geometry;
          const cuts=f.doorProbe(S,k).doors.map(d=>d.inR);
          cuts.push(f.hatch().P.inR);
          const pos=glass.attributes.position, idx=glass.index.array;
          for(const inDoor of cuts) {
            const mask=Uint8Array.from({length:pos.count},(_,i)=>+inDoor(pos.getX(i),pos.getY(i),pos.getZ(i)));
            if(!mask.includes(1)) throw Error('沒有車窗 '+lv);
            for(let i=0;i<idx.length;i+=3) {
              const count=mask[idx[i]]+mask[idx[i+1]]+mask[idx[i+2]];
              if(count===1 || count===2) throw Error('切到玻璃 '+lv);
            }
          }
          f.trunkDrop();
        }
      }
      if(k==='legacy') {
        const {cabinSeats,doorRig,hatch,trunkSplit,trunkDrop}=window.fleet();
        if(cabinSeats(k).length!==5 || PERF[k].price!==125 || PERF[k].hp!==173 || !PERF[k].awd) throw Error('旅行車座位、售價或動力');
        const d=doorRig(S,k);
        for(const i of [0,1,2,3]) {
          d.snap(i,1);
          if(!d.open(i) || !S.body.getObjectByName('door-paint')) throw Error('門板 '+i);
          d.snap(i,0);
        }
        if(!S.wings.stock.getObjectByName('stop')) throw Error('尾翼煞車燈');
        const t=hatch();
        trunkSplit(t,true);
        if(t.P.kind!=='hatch' || !t.cut || !t.lids.length) throw Error('尾門');
        trunkDrop();
      }
      if(k==='altis') {
        const sign=S.body.getObjectByName('taxi-sign');
        for(const kit of ['stock','track','taxi']) {
          S.setKit(kit);
          if(sign.visible!==(kit==='taxi')) throw Error('計程車頂燈');
        }
      }
      if(k==='rx7') {
        const lamp=S.body.getObjectByName('popup').userData.pop, pivot=S.trialRoot.getObjectByName('rx7-lamps');
        for(const on of [true,false]) {
          lamp.set(on);lamp.step(1);
          if(Math.abs(pivot.rotation.z-(on ? .61 : 0))>.001) throw Error('跳燈');
        }
      }
      if(['road','mtb'].includes(k)) {
        const bike=S.body.userData.bike;
        if(!bike.wheels.every(w=>w.children.some(o=>o.name.startsWith('wheel'))) || !bike.crank.children.some(o=>o.name.startsWith('crank'))) throw Error('輪組或大盤');
      }
    },key);
    if(process.env.FLEET_SHOTS) {
      const out=process.env.FLEET_SHOTS;
      fs.mkdirSync(out,{recursive:true});
      const bike=['road','mtb'].includes(key), d=bike ? 3.3 : 7.15;
      const views=[['front',38,d,bike?1.14:1.65,.11],['rear',144,d,bike?1.14:1.66,-.16]];
      if(key==='huayra'||key==='aventador')views.push(['side',90,4.87,1.15,0],['doors',41,8.02,1.87,0]);
      if(key==='legacy')views.push(['nose',8,3.9,1.04,1.68]);
      if(key==='legacy')views.push(['side',90,4.87,1.15,0],['hatch',145,7.95,1.63,-.37],['doors',57,7.85,1.68,0]);
      if(key==='rx7')views.push(['open',28,6.5,1.59,.21]);
      for(const [name,a,dist,h,x] of views) {
        const [calls,tris,data]=await page.evaluate(({args,open})=>{
          const f=window.fleet();
          if(open==='hatch'){
            const t=f.hatch();f.trunkSplit(t,true);t.hinge.rotation[t.P.axis]=t.P.ang;t.cav.visible=true;
          }
          if(open==='doors'){
            f.trunkDrop();
            const d=f.doorRig(f.S,f.cur);
            for(const i of d.doors.keys()) d.snap(i,1);
          }
          if(open==='open'){const p=f.S.body.getObjectByName('popup').userData.pop;p.set(true);p.step(1);}
          return f.shot(...args);
        },{args:[a*Math.PI/180,dist,h,x,bike ? .56 : name==='hatch'||name==='doors'&&key==='huayra'?1.04:.72],open:name});
        console.log(name,calls,tris);
        fs.writeFileSync(path.join(out,key+'-'+name+'.png'),Buffer.from(data.split(',')[1],'base64'));
      }
    }
    assert.deepEqual(errors,[]);
    console.log('ok',key);
  }
} finally {await browser.close();srv.close();}
