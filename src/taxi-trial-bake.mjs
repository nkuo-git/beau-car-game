// node src/taxi-trial-bake.mjs <原檔 f423b14f1.glb>
// 四門小黃，來源與改作聲明見 docs/try/altis-credits.txt。
// 保留遊戲的輪組、座艙、車頂燈與拉花，車身只輸出幾何及共用的材質名稱。
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {Document, NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {simplifyPrimitive, weldPrimitive} from '@gltf-transform/functions';
import {MeshoptDecoder, MeshoptSimplifier} from 'meshoptimizer';

const bytes=fs.readFileSync(process.argv[2]);
if(createHash('sha256').update(bytes).digest('hex')!=='e42558d6f320b8d478d3dcda3817bca00fb1bad6f2cea5d3826eca1d857440a1')
  throw Error('小黃原檔不符');
await Promise.all([MeshoptDecoder.ready,MeshoptSimplifier.ready]);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
const src=(await io.readBinary(bytes)).getRoot(),asset=src.getAsset();
if(!asset.extras?.license?.startsWith('CC-BY-4.0 ')) throw Error('授權不符');

// 原車頭沿 +Z。以輪胎包圍盒量輪心，對準 ALTIS_SPEC 的公尺座標。
const xf=1.385,xr=-1.315,r=.316;
const front=1.3800*.898,rear=-1.3185*.898,sx=(xf-xr)/(front-rear);
const fit=new T.Matrix4().set(0,0,sx,xf-sx*front, 0,r/(.31965*.898),0,0, -1/.898,0,0,0, 0,0,0,1);

// 按連通零件拆分。原檔把輪蓋、字、格柵和燈具放在同一材質內，
// 也有燈殼被分在車窗裡。只留下車窗、燈具、車殼、門內板和車頂內襯。
function slot(i,{min,max,center:{x,y,z}}) {
  const w=Math.abs(z);
  switch(i) {
    case 0: return min.x>1.8 && w>.29 ? 'chrome' : null; // 全車鍍鉻只取前燈飾條
    case 1: return z<0?'mirrorL':'mirrorR';
    case 4: return min.x<-1.8 && max.y>1.39?'liner':null;
    case 5: return x<-1.7 && y>.8?'clearTail':x<-1.9 && y<.53?'redTail':'dark';
    case 6: return 'amber';
    case 7:
      if(xr-.03<x && x<xr+.03 && max.y<.3 && w<.01) return; // 原後軸
      if(w>.62 && Math.abs(x-(x>0?xf:xr))<.3 && max.y<.56) return; // 輪圈
      if(min.x>2.2 && w<.01 && min.y>.54 && max.y<.69) return; // 舊徽章座
      if(min.x>2.15 && min.y<.3) return 'housing';
      return 'dark';
    case 8: return 'housing';
    case 9: return y>1?'stop':'redTail';
    case 10:
      if((min.x>2.25 && w<.02) || (max.x<-2.22 && min.y>.98)) return;
      return 'paint';
    case 11: return y>.16?'trim':null;
    case 13: return x>0?'daylight':y>1?'stop':'reverse';
    case 14: return min.x>2 && min.y<.3?'metal':null;
    case 15: return 'redTail';
    case 16:
      if(min.x>2.26 && w<.1) return;
      if(x<0 && y<.6) return 'redTail';
      if(x>0 && min.y>.63 && max.x-min.x<.05) return 'projector';
      return 'lens';
    case 17:
      if(min.x>1.6 || max.x<-1.75 && y<1) return 'lens';
      return y>1.08 && w<.15 && max.x<-1.7?'stop':'glass';
  }
}

// 將 UV 接縫兩側同座標的點歸在一起，辨認整塊零件。分群不會合併不同法線。
function components(P,I) {
  const parent=new Uint32Array(P.length), first=new Map();
  for(const [i,v] of P.entries()) {
    const key=v.toArray().map(a=>Math.round(a*1e5)).join(',');
    if(!first.has(key)) first.set(key,i);
    parent[i]=first.get(key);
  }
  function find(i) {
    while(parent[i]!==i) {parent[i]=parent[parent[i]]; i=parent[i];}
    return i;
  }
  for(let i=0;i<I.length;i+=3) {
    const a=find(I[i]);
    parent[find(I[i+1])]=a;
    parent[find(I[i+2])]=a;
  }
  const boxes=new Map();
  P.forEach((v,i)=>{
    const id=find(i);
    if(!boxes.has(id)) boxes.set(id,new T.Box3());
    boxes.get(id).expandByPoint(v);
  });
  for(const box of boxes.values()) box.center=box.getCenter(new T.Vector3());
  return i=>boxes.get(find(i));
}

function collect(root) {
  const groups=new Map();
  function batch(name) {
    if(!groups.has(name)) groups.set(name,{p:[],n:[],f:[]});
    return groups.get(name);
  }
  for(const node of root.listNodes()) {
    const partID=/^BodyPart(\d+)$/.exec(node.getName());
    const i=partID?Number(partID[1]):17; // 具名玻璃節點
    if(!node.getMesh() || [2,3,12].includes(i)) continue;
    const matrix=fit.clone().multiply(new T.Matrix4().fromArray(node.getWorldMatrix()));
    const normal=new T.Matrix3().getNormalMatrix(matrix),flip=matrix.determinant()<0;
    for(const primitive of node.getMesh().listPrimitives()) {
      const pos=primitive.getAttribute('POSITION'),norm=primitive.getAttribute('NORMAL');
      const P=Array.from({length:pos.getCount()},(_,k)=>new T.Vector3().fromArray(pos.getElement(k,[])).applyMatrix4(matrix));
      const I=primitive.getIndices().getArray(), part=components(P,I);
      const seen=new Set(), offsets=new Map(), names=new Map();
      const a=new T.Vector3(),b=new T.Vector3(),v=new T.Vector3();
      for(let j=0;j<I.length;j+=3) {
        const u=I[j], t=I[j+(flip?2:1)], w=I[j+(flip?1:2)], box=part(u);
        if(!names.has(box)) names.set(box,slot(i,box));
        const name=names.get(box);
        if(!name) continue;
        a.subVectors(P[t],P[u]).cross(b.subVectors(P[w],P[u]));
        if(a.lengthSq()<1e-19) continue;
        const id=[u,t,w].sort((a,b)=>a-b).join(',');
        if(seen.has(id)) continue;
        seen.add(id);
        const {p,n,f}=batch(name);
        for(const k of [u,t,w]) {
          if(!offsets.has(k)) {
            offsets.set(k,p.length/3);
            v.fromArray(norm.getElement(k,[])).applyMatrix3(normal);
            if(v.lengthSq()<1e-10) v.copy(a);
            p.push(...P[k]);n.push(...v.normalize());
          }
          f.push(offsets.get(k));
        }
      }
    }
  }
  function add(name,geo) {
    const {p,n,f}=batch(name),offset=p.length/3;
    const {position,normal}=geo.attributes;
    for(let i=0;i<position.count;i++) {
      p.push(position.getX(i),position.getY(i),position.getZ(i));
      n.push(normal.getX(i),normal.getY(i),normal.getZ(i));
    }
    if(geo.index) for(const k of geo.index.array) f.push(k+offset);
    else for(let k=0;k<position.count;k++) f.push(k+offset);
  }
  // 消除行李廂圓形凹槽，依左右鈑金的切線重建曲面及法線。
  const paint=groups.get('paint');
  for(let k=0;k<paint.p.length;k+=3) {
    const x=paint.p[k],y=paint.p[k+1],z=paint.p[k+2];
    if(x> -2.23 || Math.abs(z)>.062 || y<.936 || y>1.016) continue;
    paint.p[k]=-2.242-.104*(y-.978)+.24*z*z;
    new T.Vector3(-1,-.104,.48*z).normalize().toArray(paint.n,k);
  }
  // 水箱罩上緣原本繞過前徽章。讓亮框、保桿、黑色底座一同收平。
  for(const name of ['paint','metal','trim']) {
    const {p}=groups.get(name);
    for(let k=0;k<p.length;k+=3) {
      const x=p[k],y=p[k+1],w=Math.abs(p[k+2]);
      if(x<2.26 || w>.082 || y<.51 || y>.623) continue;
      const lift=.029-.017*T.MathUtils.smoothstep(w,.018,.081);
      p[k+1]+=lift*(1-T.MathUtils.smoothstep(w,.074,.082))*(1-T.MathUtils.smoothstep(y,.568,.621));
    }
  }
  // 以略彎的黑色橫柵接回拆掉車標的開孔，嵌入兩側原有格柵。
  const panel=new T.PlaneGeometry(.226,.114,16,4).rotateY(Math.PI/2);
  const pos=panel.attributes.position;
  for(let i=0;i<pos.count;i++) {
    const z=pos.getZ(i),y=pos.getY(i);
    pos.setXYZ(i,2.275-.29*y-.62*z*z,y+.611,z);
  }
  panel.computeVertexNormals();
  add('dark',panel);
  for(const y of [.604,.635]) {
    const bar=new T.BoxGeometry(.005,.005,.224,1,1,16);
    const p=bar.attributes.position;
    for(let i=0;i<p.count;i++) p.setX(i,p.getX(i)+2.277-.29*(y-.611)-.62*p.getZ(i)**2);
    add('housing',bar.translate(0,y,0));
  }
  // 原底板已包含輪拱。車身降 5 cm 時，輪眉、襯板及側裙端點也要留給輪胎。
  for(const {p} of groups.values()) for(let k=0;k<p.length;k+=3) {
    if(Math.abs(p[k+2])<.55) continue;
    const dx=p[k]-(p[k]>0?xf:xr),dy=p[k+1]-T.MathUtils.clamp(p[k+1],r,r+.05);
    const d=Math.hypot(dx,dy);
    if(d<.23 || d>r+.012) continue;
    const push=(r+.012)/d-1;
    p[k]+=dx*push;
    p[k+1]+=dy*push;
  }
  return groups;
}

const out=path.join(import.meta.dirname,'../docs/try');
const trim={simplify(...args) {args[5]=['Permissive'];return MeshoptSimplifier.simplify(...args);}};
function reduce(prim,name,tier) {
  weldPrimitive(prim);
  const count=prim.getIndices().getCount()/3;
  if(count<150 || tier===2) return;
  const panel=['paint','glass','lens','redTail','trim'].includes(name);
  const grille=name==='housing';
  const ratio=panel?[.38,.78][tier]:grille?[.44,.72][tier]:[.23,.65][tier];
  const error=panel?[.001,.0004][tier]:grille?[.001,.00065][tier]:[.0022,.0014][tier];
  simplifyPrimitive(prim,{simplifier:panel?MeshoptSimplifier:trim,lockBorder:panel,
    ratio:Math.max(90/count,ratio),error});
}
async function write(key,asset,groups,tier) {
  const doc=new Document(),scene=doc.createScene(),buf=doc.createBuffer();
  doc.getRoot().setDefaultScene(scene);
  if(asset.copyright) doc.getRoot().getAsset().copyright=asset.copyright;
  doc.getRoot().getAsset().extras={...asset.extras,modifications:
    'Realigned and remeshed with revised grille, lighting and wheel arches. Removed original wheels, branding and textures. See '+key+'-credits.txt.'};
  let total=0;
  for(const [name,{p,n,f}] of groups) {
    const attr=(type,data)=>doc.createAccessor().setType(type).setArray(data).setBuffer(buf);
    const prim=doc.createPrimitive().setAttribute('POSITION',attr('VEC3',new Float32Array(p)))
      .setAttribute('NORMAL',attr('VEC3',new Float32Array(n)))
      .setIndices(attr('SCALAR',p.length>65535*3?new Uint32Array(f):new Uint16Array(f)));
    reduce(prim,name,tier);
    const count=prim.getIndices().getCount()/3;
    if(!count) throw Error('遺失零件 '+name);
    total+=count;
    scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(prim)));
  }
  const file=key+['-normal','-high',''][tier]+'.glb';
  await io.write(path.join(out,file),doc);
  console.log(file,groups.size,'meshes',total,'triangles');
}

const groups=collect(src);
for(const tier of [2,1,0]) await write('altis',asset,groups,tier);
