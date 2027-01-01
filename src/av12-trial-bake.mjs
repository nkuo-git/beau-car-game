// node src/av12-trial-bake.mjs <lamborghini_aventador_with_interior.glb>
// BlackCube, CC BY 4.0。來源與改作清單見 docs/try/av12-credits.txt。
import {NodeIO, Document} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {Matrix4,Matrix3,Vector3} from 'three';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const bytes=fs.readFileSync(process.argv[2]);
if (createHash('sha256').update(bytes).digest('hex')!=='d5f1ce5abce4c0f57fe2a288bd3edc67eee3d5f3b2b7ed32cfc883f3d1f48c4f')
  throw Error('請用署名檔指定的 BlackCube 版本');
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
const source=await io.readBinary(bytes), doc=new Document(), scene=doc.createScene(), buf=doc.createBuffer();
doc.getRoot().setDefaultScene(scene);
// 刪掉靜態輪組、車標、貼紙、駕駛座和螢幕；車內改用遊戲會動的儀表和方向盤。
const slots={
  0:'daylight',1:'carbon',2:'chrome',3:'lens',4:'projector',5:'metal',6:'dark',7:'redTail',8:'amber',9:'glass',
  19:'carbon',20:'paint',21:'metal',22:'dark',23:'liner',24:'liner',25:'pipe',27:'chrome',28:'marker',30:'mirror',35:'engine'
};
// 用固定版本的頂點編號選整片外板，避免三角形跨過顏色邊界。
// 前後輪眉、車頂、引擎蓋和進氣口外框烤同色，保留深色網格、燈殼與下擾流。
function bodyPanels(i, pos, ix) {
  const seeds = i===1 ? [2271,2280,2274,2286,2908,2927] :
    i===19 ? [2373,2909,3079,5060,18042,5247,5259,5777,18348] : [];
  if (!seeds.length) return () => false;
  const first=new Map(), parent=pos.map((p,k)=>{
    const key=p.toArray().join(',');
    if (!first.has(key)) first.set(key,k);
    return first.get(key);
  });
  function find(k) {
    while (parent[k]!==k) { parent[k]=parent[parent[k]]; k=parent[k]; }
    return k;
  }
  for (let j=0;j<ix.length;j+=3) {
    const root=find(ix[j]);
    parent[find(ix[j+1])]=root;
    parent[find(ix[j+2])]=root;
  }
  const panels=new Set(seeds.map(find));
  return k=>panels.has(find(k));
}
const batches=new Map();
for(const [i,node] of source.getRoot().listNodes().entries()){
  if(!slots[i])continue;
  const src=node.getMesh().listPrimitives()[0], a=src.getAttribute('POSITION'), b=src.getAttribute('NORMAL');
  const ix=src.getIndices().getArray(), mat=new Matrix4().fromArray(node.getWorldMatrix());
  // 來源的前後軸位於 1.04265 和 -1.23155，對齊遊戲 2.70 公尺軸距與輪拱。
  const scale=2.7/2.2742;
  const fit=new Matrix4().set(0,0,scale,1.15-scale*1.04265, 0,1.205,0,.006, -1.146,0,0,0, 0,0,0,1).multiply(mat);
  const norm=new Matrix3().getNormalMatrix(fit);
  const pos=[], normals=[];
  for(let j=0;j<a.getCount();j++) {
    pos.push(new Vector3().fromArray(a.getElement(j,[])).applyMatrix4(fit));
    const normal=new Vector3().fromArray(b.getElement(j,[])).applyMatrix3(norm).normalize();
    // 原車標下方是小面片。移除標誌後，把這一塊高光順回保桿中央的折線。
    const {x,y,z}=pos[j];
    if(i===20 && x>2.145 && y>.315 && y<.479 && Math.abs(z)<.21 && normal.x>0 && normal.y>0) {
      normal.lerp(new Vector3(.74,.67,z*.6).normalize(),.87*(1-Math.abs(z)/.21)).normalize();
    }
    normals.push(normal);
  }
  const samePaint=bodyPanels(i,pos,ix);
  for(let j=0;j<ix.length;j+=3) {
    const ids=mat.determinant()<0 ? [ix[j],ix[j+2],ix[j+1]] : [ix[j],ix[j+1],ix[j+2]];
    const c=pos[ids[0]].clone().add(pos[ids[1]]).add(pos[ids[2]]).multiplyScalar(1/3);
    let name=samePaint(ids[0])?'paint':slots[i];
    if(i===30) name=c.z<0?'mirrorL':'mirrorR';
    if(i===19 && c.x < -2.04 && c.y>1.03) name='wing';
    if(i===21 && c.x < -2 && c.y>1) name='wingBolts';
    if(i===22 && c.x < -2.01 && c.y>.965) name='wingEnd';
    if(i===20 && c.x < -2.04 && c.y>.985) name='wingBase';
    if(!batches.has(name)) batches.set(name,{v:new Map(),p:[],n:[],f:[]});
    const {v,p,n,f}=batches.get(name);
    for(const k of ids){
      const key=i+':'+k;
      if(!v.has(key)){
        v.set(key,v.size);
        p.push(...pos[k]);n.push(...normals[k]);
      }
      f.push(v.get(key));
    }
  }
}
for(const [name,{p,n,f}] of batches){
  const attr=(type,data)=>doc.createAccessor().setType(type).setArray(data).setBuffer(buf);
  const mesh=doc.createPrimitive().setAttribute('POSITION',attr('VEC3',new Float32Array(p)))
    .setAttribute('NORMAL',attr('VEC3',new Float32Array(n))).setIndices(attr('SCALAR',new Uint16Array(f)));
  scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(mesh)));
}
doc.getRoot().getAsset().extras={...source.getRoot().getAsset().extras,
  modifications:'Wheelbase fit, exterior and engine only, separate wing and mirror parts, no badges or textures. See av12-credits.txt.'};
await io.write(path.join(import.meta.dirname,'../docs/try/av12.glb'),doc);
