// node src/supra-trial-bake.mjs <toyota-a80-supra.glb>
// Martin Trafas, Toyota Supra MK IV (1994), CC BY 4.0. 來源、署名見 docs/try/supra-credits.txt。
import { NodeIO, Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const bytes = fs.readFileSync(process.argv[2]);
if (createHash('sha256').update(bytes).digest('hex') !== 'b5e491a42b392755102c4ef221a6cbc5cc11885ca46093190a0c555e3dbaa755') throw Error('需要署名檔指定的高精度版');
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
const original = await io.readBinary(bytes);
const doc = new Document(), scene = doc.createScene(), buf = doc.createBuffer();
doc.getRoot().setDefaultScene(scene);
const slots = ['paint', null, 'stop', 'reflector', 'reverse', 'signalR', 'signalL', 'glass', 'bulb', 'mirror', 'housing', 'lens', 'trim', 'liner'];
// 原作的本體和尾翼共用車漆。沿共用頂點拆零件，車標、輪組、靜態車內剪影不打包。
for (const [i,slot] of slots.entries()) {
  if (!slot) continue;
  const src = original.getRoot().listMeshes()[i].listPrimitives()[0];
  const pos = src.getAttribute('POSITION').getArray(), normal = src.getAttribute('NORMAL').getArray();
  const indices = src.getIndices().getArray(), n = pos.length / 3;
  const parent = Uint32Array.from({length:n},(_,j)=>j);
  function find(j) {
    while (j !== parent[j]) { parent[j] = parent[parent[j]]; j = parent[j]; }
    return j;
  }
  const same = new Map();
  for(let j=0;j<n;j++){
    const key = pos.subarray(j*3,j*3+3).join();
    if(same.has(key)) parent[j]=same.get(key);
    else same.set(key,j);
  }
  for(let j=0;j<indices.length;j+=3) {
    const a=find(indices[j]);
    parent[find(indices[j+1])] = a;
    parent[find(indices[j+2])] = a;
  }
  const maxX = new Float32Array(n).fill(-Infinity), maxY = new Float32Array(n).fill(-Infinity);
  for(let j=0;j<n;j++) {
    const k=find(j);
    maxX[k]=Math.max(maxX[k],-pos[3*j+1]);
    maxY[k]=Math.max(maxY[k],pos[3*j+2]);
  }
  const groups = new Map();
  for(let j=0;j<indices.length;j+=3) {
    const k=find(indices[j]);
    if(slot==='liner' && maxY[k]>.7) continue;
    let key = slot;
    if (slot==='paint' && maxX[k]<-1.6 && maxY[k]>1.1) key='wing';
    if (slot==='mirror') key=pos[indices[j]*3]>0 ? 'mirrorL' : 'mirrorR';
    // 每側四顆尾燈透鏡，從內往外為倒車、雙紅燈、方向燈。
    if (slot==='lens' && maxX[k]<-2 && maxY[k]<.84) {
      const z=Math.abs(pos[indices[j]*3]);
      key=z<.31 ? 'clearTail' : z<.52 ? 'redTail' : 'amberTail';
    }
    if(!groups.has(key)) groups.set(key,{ids:new Map(),xyz:[],norm:[],faces:[]});
    const {ids,xyz,norm,faces}=groups.get(key);
    for(const v of indices.subarray(j,j+3)) {
      if(!ids.has(v)) {
        ids.set(v,ids.size);
        // 前後輪心 1.281、-1.259 對準遊戲的 1.2125、-1.3375。保留原廠前後懸。
        const x=-pos[3*v+1], y=pos[3*v+2], z=-pos[3*v];
        const a=x>1.61 ? 1.11 : x< -1.59 ? .90 : 2.55/2.54;
        const dx=x>1.61 ? 1.61 : x< -1.59 ? -1.59 : x;
        xyz.push((dx-1.281)*2.55/2.54+1.2125+(x-dx)*a,y*1.045-.014,z);
        const nx=-normal[3*v+1]/a,ny=normal[3*v+2]/1.045,nz=-normal[3*v],s=1/Math.hypot(nx,ny,nz);
        norm.push(nx*s,ny*s,nz*s);
      }
      faces.push(ids.get(v));
    }
  }
  for(const [key,{ids,xyz,norm,faces}] of groups) {
    const attr=(type,array)=>doc.createAccessor().setType(type).setArray(array).setBuffer(buf);
    const ix=ids.size>65535 ? Uint32Array : Uint16Array;
    const p=doc.createPrimitive().setAttribute('POSITION',attr('VEC3',new Float32Array(xyz)))
      .setAttribute('NORMAL',attr('VEC3',new Float32Array(norm))).setIndices(attr('SCALAR',new ix(faces)));
    scene.addChild(doc.createNode(key).setMesh(doc.createMesh(key).addPrimitive(p)));
  }
}
doc.getRoot().getAsset().extras = {
  ...original.getRoot().getAsset().extras,
  modifications:'Via aiden-jang/portfolio (meshopt). Body only, axes and wheel fit adjusted, stock wing separated, new materials. See supra-credits.txt.'
};
const output=path.join(import.meta.dirname,'../docs/try/supra-a80.glb');
await io.write(output,doc);
