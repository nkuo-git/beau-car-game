// node src/av12-trial-bake.mjs <01-freekadelka.glb>
// freekadelka, CC BY 4.0。來源與改作清單見 docs/try/av12-credits.txt。
import {NodeIO, Document} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {Matrix4,Matrix3,Vector3} from 'three';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

import {MeshoptDecoder} from 'meshoptimizer';
await MeshoptDecoder.ready;
const bytes=fs.readFileSync(process.argv[2]);
if (createHash('sha256').update(bytes).digest('hex')!=='caba76265a10e225bf25fa900204dd8924c84c59f4683b580afea2bb22585511')
  throw Error('請用署名檔指定的 freekadelka 版本');
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
const source=await io.readBinary(bytes), doc=new Document(), scene=doc.createScene(), buf=doc.createBuffer();
doc.getRoot().setDefaultScene(scene);
// 刪掉靜態輪組、車標、貼紙、駕駛座和螢幕；車內改用遊戲會動的儀表和方向盤。
const slots={
  3:'stop',4:'redTail',5:'housing',19:'paint',20:'paint',30:'glass',31:'daylight',
  32:'redTail',33:'projector',35:'engine',37:'liner',39:'carbon',40:'carbon',
  41:'dark',42:'housing',43:'chrome',44:'reflector',45:'mirror',46:'dark',
  47:'glass',48:'lens',49:'liner',50:'dark'
};
const batches=new Map();
for(const [i,node] of source.getRoot().listNodes().entries()){
  if(!slots[i])continue;
  const src=node.getMesh().listPrimitives()[0], a=src.getAttribute('POSITION'), b=src.getAttribute('NORMAL');
  const ix=src.getIndices().getArray(), mat=new Matrix4().fromArray(node.getWorldMatrix());
  // 來源的前後軸 X=-1.637、1.617，中心 Z=-.021。對齊遊戲輪軸和輪胎接地面。
  const scale=2.7/3.254;
  const fit=new Matrix4().set(-scale,0,0,1.15-scale*1.637, 0,.818,0,-.035, 0,0,-.83,-.01743, 0,0,0,1).multiply(mat);
  const norm=new Matrix3().getNormalMatrix(fit);
  const pos=[], normals=[];
  for(let j=0;j<a.getCount();j++) {
    pos.push(new Vector3().fromArray(a.getElement(j,[])).applyMatrix4(fit));
    const normal=new Vector3().fromArray(b.getElement(j,[])).applyMatrix3(norm).normalize();
    normals.push(normal);
  }
  for(let j=0;j<ix.length;j+=3) {
    const ids=mat.determinant()<0 ? [ix[j],ix[j+2],ix[j+1]] : [ix[j],ix[j+1],ix[j+2]];
    const c=pos[ids[0]].clone().add(pos[ids[1]]).add(pos[ids[2]]).multiplyScalar(1/3);
    // 移除尾廂字樣和座艙內重複的鏡片。將燈腔與發光面分開。
    if(i===43 && c.y>.72) continue;
    let name=slots[i];
    if(i===43 && c.y<.42) name='pipe';
    if(i===45) name=c.z<0?'mirrorL':'mirrorR';
    if(i===31 && c.x<0) name='engine';
    if(i===48 && c.x<0) name='smoke';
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
  modifications:'Wheelbase fit, exterior and engine only, separate lights and mirrors, no badges or textures. See av12-credits.txt.'};
await io.write(path.join(import.meta.dirname,'../docs/try/av12.glb'),doc);
