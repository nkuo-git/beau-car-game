// node road112-test.mjs  在 Node 產生實際地圖、標線與路燈，並以開車物理橫越分隔島。
import './village-node-stub.mjs';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { buildVillage } from './village.js';
import { buildOffroad } from './offroad.js';
import { buildCircuit } from './circuit.js';
import { buildNeihu, nhRoadStroke } from './neihu.js';
import { buildMrt } from './mrt.js';
import { buildMountain } from './mountain.js';
import { buildHills } from './hills.js';
import { buildViaduct } from './viaduct.js';
import { createDrive } from './drive.js';

const near=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol, a+' vs '+b);
const distance=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
function checkCurve(P,off,min=12) {
  const quads=[];
  nhRoadStroke(P.map(([x,z])=>[x,z,off]),.15,0,0,0,(...q)=>quads.push(q));
  let last, angle;
  for (const [a,b,c,d] of quads) {
    const u=mid(a,d), v=mid(b,c), theta=Math.atan2(v[1]-u[1],v[0]-u[0]);
    if (last) {
      assert.deepEqual(a,last[0]); assert.deepEqual(d,last[1]);
      assert.ok(Math.cos(theta-angle)>Math.cos(.1),'彎道切線突變');
    }
    assert.ok(distance(u,v)>0 && distance(a,d)>=.15-1e-6 && distance(a,d)<.151);
    last=[b,c]; angle=theta;
  }
  assert.ok(quads.length>min);
}
for (const off of [-6.45,0,6.45]) {
  checkCurve([[0,0],[22,0],[22,20],[50,20]],off);
  checkCurve([[0,0],[17,0],[35,-16],[50,-16]],off);
}
const dash=[];
nhRoadStroke([[0,0,0],[2,0,0],[13,0,0],[20,0,0]],.12,4,6,0,(a,b)=>dash.push([a[0],b[0]]));
assert.deepEqual(dash,[[0,2],[2,4],[10,13],[13,14]]);
console.log('內外彎、接縫、虛線相位通過');

const V=buildVillage();
const bends=V.roads.filter(r=>['street','drive','farm'].includes(r.kind) && r.pts.length>2);
assert.ok(bends.length>=5);
for (const {pts} of bends) {
  let angle;
  for (let i=1;i<pts.length;i++) {
    const a=pts[i-1],b=pts[i],theta=Math.atan2(b[1]-a[1],b[0]-a[0]);
    if (i>1) assert.ok(Math.cos(theta-angle)>Math.cos(.1),'村內彎道折角');
    angle=theta;
  }
}
buildOffroad(V);
buildCircuit(V);
const villageCount=V.poles.length;
const N=buildNeihu(V), M=buildMrt(V), S=N.data.gangqian;
buildMountain(V);
// 海面法線貼圖會寫像素，補足現有 Node canvas 替身少的 createImageData。
const makeElement=document.createElement;
document.createElement=tag=>{
  const el=makeElement(tag);
  if (tag==='canvas') {
    const ctx=el.getContext('2d');
    ctx.createImageData=(w,h)=>ctx.getImageData(0,0,w,h);
    el.getContext=()=>ctx;
  }
  return el;
};
buildHills(V);
document.createElement=makeElement;
V.wrapHome();
const VD=buildViaduct(V,{lotCar:j=>j===1 ? {k:'gc8',paint:0xffffff} : null});
const pos=(u,v)=>[S.x+u*S.ux-v*S.uz,S.z+u*S.uz+v*S.ux];
// 用遊戲加寬後的實際路寬，逐條檢查兩側，可包含原本沒劃線的小巷。
for (const r of N.data.roads) {
  const P = r.n.map(i=>[N.data.nodes[2*i],N.data.nodes[2*i+1]]);
  for (const side of [-1,1]) checkCurve(P,side*(r.w/2-.3),0);
}
let paintCount=0;
N.group.traverse(o=>{
  if (!o.name.startsWith('nh-paint:')) return;
  const P=o.geometry.attributes.position.array;
  for (const x of P) assert.ok(Number.isFinite(x));
  paintCount+=P.length/3;
});
assert.ok(paintCount>10000);
console.log(N.data.roads.length,'條內湖道路雙側測試通過，實際標線頂點',paintCount);

// 從場景的實際網格檢查圓柱斷面，不能只看燈的數量。
function rings(root,match,ys) {
  const map=new Map();
  root.traverse(o=>{
    if (!o.isMesh || !match(o.name)) return;
    const P=o.geometry.attributes.position.array;
    for (let k=0;k<P.length;k+=3) {
      const y=Math.round(P[k+1]*100);
      if (!ys.has(y)) continue;
      const key=Math.floor(P[k])+','+Math.floor(P[k+2])+','+y;
      if (!map.has(key)) map.set(key,[]);
      map.get(key).push([P[k],P[k+2]]);
    }
  });
  return (x,z,y,r)=>{
    const angles=new Set();
    for (let i=Math.floor(x-r-.001);i<=Math.floor(x+r+.001);i++)
      for (let j=Math.floor(z-r-.001);j<=Math.floor(z+r+.001);j++)
        for (const [a,b] of map.get(i+','+j+','+Math.round(y*100))||[]) {
          if (Math.abs(Math.hypot(a-x,b-z)-r)<.00025)
            angles.add(Math.round(6*Math.atan2(b-z,a-x)/Math.PI+12)%12);
        }
    assert.equal(angles.size,12,'燈桿圓周 '+[x,z,y,r]);
  };
}
// 快速道路的燈在中間護欄上，頂蓋三角形包含燈桿的中心。
const expressRings=rings(V.group,n=>n==='hwy-main',new Set([1120]));
const expressCenters=new Map();
V.group.traverse(o=>{
  if (!o.isMesh || o.name!=='hwy-main') return;
  const P=o.geometry.attributes.position;
  const index=o.geometry.index;
  for (let i=0;i<(index ? index.count : P.count);i+=3) {
    const a=index ? index.getX(i) : i, b=index ? index.getX(i+1) : i+1, c=index ? index.getX(i+2) : i+2;
    if ([a,b,c].some(j=>Math.abs(P.getY(j)-11.2)>.0001)) continue;
    const x=P.getX(a),z=P.getZ(a);
    if (Math.abs(Math.hypot(P.getX(b)-x,P.getZ(b)-z)-.11)<.0002) expressCenters.set(x+','+z,[x,z]);
  }
});
assert.ok(expressCenters.size>20);
for(const [x,z] of expressCenters.values()) expressRings(x,z,11.2,.11);
const villageRings=rings(V.group,n=>n==='main',new Set([1040,660]));
for (const p of V.poles.slice(0,villageCount)) if (p.lamp) villageRings(p.x,p.z,10.4,.15);
const parkingPoles=V.colliders.filter(c=>c.r===.24 && c.h===6.8);
assert.equal(parkingPoles.length,5);
for (const p of parkingPoles) villageRings(p.x,p.z,6.6,.085);
const nhPoles=V.poles.slice(villageCount);
assert.ok(nhPoles.length>40);
const nhRing=rings(N.group,n=>n.startsWith('nh-wall:'),new Set([790]));
for (const p of nhPoles) {
  nhRing(p.x,p.z,7.9,.09);
  assert.ok(V.colliders.some(c=>c.t==='circle' && c.x===p.x && c.z===p.z && c.r===.14));
}
const rest=VD.cols.filter(c=>c.vd==='rest' && c.r===.22 && c.h-c.y0>=9);
assert.ok(rest.length>=20);
const restRing=rings(VD.group,n=>n==='rest-col',new Set(rest.map(c=>Math.round(c.h*100))));
for (const c of rest) restRing(c.x,c.z,c.h,.13);
const bridge=VD.group.getObjectByName('vd-poles').geometry;
const count=VD.info.lamps-rest.length-6;
assert.ok(count>100);
assert.equal(bridge.index.count/3,count*(12*3+8*2));
// 橋面燈桿頂部的三角扇，檢查半徑、圓周和朝外法線。
const vertices=bridge.attributes.position;
let caps=0;
for (let i=0;i<bridge.index.count;i+=3) {
  const a=bridge.index.getX(i), b=bridge.index.getX(i+1), c=bridge.index.getX(i+2);
  if (vertices.getY(a)!==vertices.getY(b) || vertices.getY(a)!==vertices.getY(c)) continue;
  const dx=vertices.getX(b)-vertices.getX(a), dz=vertices.getZ(b)-vertices.getZ(a);
  const ex=vertices.getX(c)-vertices.getX(a), ez=vertices.getZ(c)-vertices.getZ(a);
  const r=Math.hypot(dx,dz);
  assert.ok(Math.abs(r-.11)<.00025 || Math.abs(r-.10)<.00025);
  near(Math.hypot(ex,ez),r,.00025);
  near((dz*ex-dx*ez)/(r*r),.5,.003);
  caps++;
}
assert.equal(caps,count*12);
const lotRing=rings(VD.group,n=>n==='vd-lot',new Set([900]));
for(let i=count*3;i<(count+6)*3;i+=3) lotRing(V.lampsX[i],V.lampsX[i+2],9,.14);
assert.equal(V.lampsX.length,V.lampsK.length*3);
assert.ok(VD.cols.some(c=>c.vd==='med'),'高架分隔護欄仍擋車');
assert.ok(M.street.some(c=>c.h>=9),'保留站下柱體');
console.log('快速道路',expressCenters.size,'內湖燈桿',nhPoles.length,'高架與交流道',count,'休息站',rest.length,'圓形停車場 6');

for (const [u,v,h] of [[-156,.18,.26],[-74,-2.21,.26],[7,-1.23,.22],[139,-.04,.26]]) {
  near(V.heightAt(...pos(u,v)),h);
  near(V.heightAt(...pos(u,v+4)),0);
  assert.ok(V.terrainAt(...pos(u,v+2)));
}
for (const [x,z] of [[602,1076],[646,1098],[619,1145],[577,1123]]) {
  near(V.heightAt(x,z),.15);
  assert.ok(V.colliders.some(c=>c.x===x && c.z===z && c.h===21),'保留樹幹');
}
near(V.heightAt(613,1110),0);
near(V.heightAt(...pos(-210,1)),0);
near(V.heightAt(...pos(183,.38)),0);
const norm=V.normalAt(...pos(-74,-2.21+1.28));
near(Math.hypot(...norm),1);
assert.ok(norm[1]<.95 && norm[1]>0,'路緣法線');
console.log('地形通過');
const wheels={xf:1.28,xr:-1.24,R:.307,trackF:.7625,trackR:.7575,wF:.225,wR:.225};
const perf={hp:280,kg:1260,awd:1,red:8000,vmax:250,cda:.62};
function drive(u, island, dir=1, offroad=0, speed=1, reverse=false) {
  const scene=new THREE.Scene(), car=new THREE.Group(), body=new THREE.Group();
  const shell=new THREE.Mesh(new THREE.BoxGeometry(4.42,1.1,1.85));
  shell.position.set(.02,.72,0); body.add(shell); car.add(body); scene.add(car);
  const S0={car,body,spec:{wheels},wheels:[]};
  for (const [x,t] of [[wheels.xf,wheels.trackF],[wheels.xr,wheels.trackR]]) for (const side of [-1,1]) {
    const hub=new THREE.Group(), wheel=new THREE.Group();
    hub.position.set(x,wheels.R,side*t); hub.add(wheel); car.add(hub); S0.wheels.push(wheel);
  }
  const world=Object.create(V);
  if (!island) world.heightAt=()=>0;
  const d=createDrive({car:S0,scene,camera:null,perf:{...perf,offroad},world,keyboard:false});
  const [x,z]=pos(u,-1-dir*(reverse?0:8));
  d.teleport({x,z,heading:Math.atan2(-dir*S.ux,-dir*S.uz)+(reverse?Math.PI:0)});
  let peak=0, pitch=0, v=0, t;
  for (let i=0;i<420;i++) {
    d.setInput({throttle:reverse?0:speed,steer:0,brake:reverse?1:0});
    d.update(1/60); t=d.telemetry();
    peak=Math.max(peak,t.y); pitch=Math.max(pitch,Math.abs(t.pitch));
    v=((t.z-S.z)*S.ux-(t.x-S.x)*S.uz+1)*dir;
    if (v>5.5 || t.bumps) break;
  }
  d.dispose();
  return {u,dir,offroad,peak,pitch,v,bumps:t.bumps,speed:t.v};
}
for (const [u,dir,offroad,speed] of [[-70,1,0,1],[8,1,0,1],[124,1,0,1],[-153,1,0,1],[8,-1,1,1],[-70,-1,0,.35]]) {
  const a=drive(u,true,dir,offroad,speed), b=drive(u,false,dir,offroad,speed);
  assert.ok(a.v>5.5 && !a.bumps && b.v>5.5 && !b.bumps,'能從一側跨到另一側');
  assert.ok(a.peak>.1 && a.peak<.42 && a.pitch<.24 && b.peak<.001,'懸吊抬升且不過度彈跳');
  assert.ok(a.speed<b.speed-.25,'跨島比平路慢');
  console.log('橫越',u,dir,offroad?'越野車':'一般車','最高',a.peak.toFixed(3),'m，與平路速差',((b.speed-a.speed)*3.6).toFixed(2),'km/h');
}
const reverse=drive(8,true,1,0,1,true);
assert.ok(reverse.v>5.5 && !reverse.bumps && reverse.speed<0);
console.log('島上可起步倒車');
console.log('road112 ok');
