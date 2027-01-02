// node src/legacy-trial-bake.mjs 2010_subaru_legacy_wagon_and_sedan.glb
// 原檔與改作授權見 docs/try/legacy-credits.txt。只取五門版，未使用旁邊的房車。
import {collectPanels} from './trial-panels.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {Document, NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {simplifyPrimitive, weldPrimitive} from '@gltf-transform/functions';
import {MeshoptDecoder, MeshoptSimplifier} from 'meshoptimizer';

const bytes=fs.readFileSync(process.argv[2]);
if(createHash('sha256').update(bytes).digest('hex')!=='5618bc9ad9ce9c04a5efe0984feef0c7f0733dcba06c5ad8627c75f9002a0abf')
  throw Error('旅行車原檔不符');
await Promise.all([MeshoptDecoder.ready,MeshoptSimplifier.ready]);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
const src=(await io.readBinary(bytes)).getRoot(),asset=src.getAsset();
if(!asset.extras?.license?.startsWith('CC-BY-4.0 ')) throw Error('授權不符');


// 原檔右邊的旅行車中心在 X=143.08 cm，車頭朝 +Z。以兩軸中心對齊遊戲的輪心。
// 車輪、煞車、座椅與儀表台用遊戲的可動部件，移除車標、原車牌與尾門文字。
const xf=1.425,xr=-1.325,r=.3284,scale=(xf-xr)/(175.22-34.46+169.02-34.46);
const fit=new T.Matrix4().set(0,0,scale,xf-scale*140.76, 0,.01,0,0, -.01,0,0,1.4308, 0,0,0,1);
function wagon(name) {
  const id=Number(name.split('_')[1]);
  if((id>=4 && id<=12) || id===21 || id===22) return id;
}
function slot(id,{min,max,center:{x,y,z}}) {
  const w=Math.abs(z);
  switch(id) {
    case 4: case 5:
      if(max.x<-1.64 && min.y>1.34) return 'wing';
      return 'paint';
    case 6: return 'dark';
    case 7: return 'glass';
    case 8: case 9: case 10:
      // 拆除早期款的 V 形橫翼和中央托座，保留外框。
      if(id===9 && min.x>2.21 && min.y>.64 && max.y<.75 && w<.01) return;
      if(max.x< -2.17 && min.y>.80 && max.y<.87) return;
      if(w<.09 && (min.x>2.23 && min.y>.64 && max.y<.73 || max.x< -2.20 && min.y>.95)) return;
      if(min.x>1.72 && w>.38 && max.y<.91) return 'reflector';
      if(x< -1.77 && y>1.4) return 'stop';
      if(max.x< -1.75 && y>.38 && y<1.06 && w>.39) return 'clearTail';
      return 'chrome';
    case 11:
      if(w>.70) return 'liner';
      return;
    case 12:
      if(y>1.4) return 'stop';
      if(min.x>1.7 && max.x-min.x<.04) return y>.78?'amber':'projector';
      if(w>.97) return 'amber';
      return 'lens';
    case 21: return z<0?'mirrorL':'mirrorR';
    case 22: return y>1.4?'stop':'redTail';
  }
}

const groups=collectPanels(src,fit,wagon,slot);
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
// 依 2013 年旅行車正面與車燈近照重畫。上層短黑槽與下層網格之間是向中央回折的鍍鉻翼。
// 開口周圍仍沿用原車鈑金，依引擎蓋的前傾與兩側曲率調整銀條深度。
function grille(groups) {
  function append(key,geo) {
    const {p,n,f}=groups.get(key), offset=p.length/3;
    p.push(...geo.attributes.position.array);
    n.push(...geo.attributes.normal.array);
    for(const i of geo.index.array) f.push(i+offset);
  }
  const depth=(y,z)=>2.358-.406*(y-.69)-.389*z*z;
  // 每段剖面都有前緣折線、上斜面與背面。橫翼末端接回外框。
  for(const side of [-1,1]) {
    const rows=[[.062,.667,.722],[.078,.668,.731],[.116,.669,.732],[.122,.669,.712],[.168,.671,.712],
      [.218,.674,.713],[.27,.678,.716],[.325,.682,.719],[.368,.685,.723],[.387,.688,.724]];
    const points=[],indices=[];
    for(const [z,b,t] of rows) {
      const k=points.length/3, a=t-b;
      for(const [u,d] of [[0,-.018],[0,-.003],[.08,.002],[.46,.006],[.92,.002],[1,-.002],[1,-.023],[0,-.018]]) {
        const y=b+u*a;
        points.push(depth(y,z)+d,y,z*side);
      }
      if(k) for(let j=k;j<k+7;j++) indices.push(j-8,j-7,j,j,j-7,j+1);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(points,3));
    g.setIndex(side<0?indices:indices.reverse());
    g.computeVertexNormals();
    append('chrome',g);
  }
  // 中間的深色橢圓和凸起金屬邊，不用實車商標。
  append('dark',new T.SphereGeometry(1,36,16).scale(.019,.044,.086).rotateZ(.36).translate(2.353,.699,0));
  append('chrome',new T.TorusGeometry(1,.069,10,52).scale(.082,.042,.054)
    .rotateY(Math.PI/2).rotateZ(.36).translate(2.366,.704,0));
}
grille(groups);
const out=path.join(import.meta.dirname,'../docs/try');
const trim={simplify(...args) {args[5]=['Permissive'];return MeshoptSimplifier.simplify(...args);}};

// 輪眉、門縫、窗框保留較高密度。共用骨架與遠景用最小一檔。
function reduce(prim,name,tier) {
  weldPrimitive(prim);
  // 超高畫質只合併相同頂點，不簡化已對位的旅行車車身。
  if (tier === 3) return;
  const count=prim.getIndices().getCount()/3;
  if(count<120) return;
  const panel=['paint','glass','wing'].includes(name);
  const ratio=panel ? [.063,.135,.28][tier] : [.032,.071,.16][tier];
  const error=panel ? [.004,.002,.0009][tier] : [.008,.004,.002][tier];
  simplifyPrimitive(prim,{simplifier:trim,ratio:Math.max(70/count,ratio),error});
}
const slots={
  paint:['paint',0xffffff],wing:['paint',0xffffff],dark:['trim',0x111417],
  glass:['glass',0x212329],chrome:['bright',0xced3d9],clearTail:['bright',0xe0e2e8],
  liner:['dark',0x202125],reflector:['reflector',0xdadfe5],projector:['bulb',0xabb9ca],
  amber:['amber',0xff7515],mirrorL:['mirror',0xffffff],
  mirrorR:['mirror',0xffffff],stop:['tail',0xda0a15],redTail:['tail',0xb70913]
};
async function write(key,asset,groups,tier) {
  const doc=new Document(),scene=doc.createScene(),buf=doc.createBuffer();
  doc.getRoot().setDefaultScene(scene);
  if(asset.copyright) doc.getRoot().getAsset().copyright=asset.copyright;
  doc.getRoot().getAsset().extras={...asset.extras,modifications:
    'Wagon only. '+(tier===3?'Realigned panels (simplified only in lower tiers)':'Realigned and simplified panels')+', lights and wheel arches. Restyled grille. Removed stock wheels, cabin parts, plates and badges. See '+key+'-credits.txt.'};
  let total=0;
  for(const [name,{p,n,f}] of groups) {
    if(!tier && name==='lens') continue;
    const attr=(type,data)=>doc.createAccessor().setType(type).setArray(data).setBuffer(buf);
    const prim=doc.createPrimitive().setAttribute('POSITION',attr('VEC3',new Float32Array(p)))
      .setAttribute('NORMAL',attr('VEC3',new Float32Array(n)))
      .setIndices(attr('SCALAR',p.length>65535*3?new Uint32Array(f):new Uint16Array(f)));
    reduce(prim,name,tier);
    const count=prim.getIndices().getCount()/3;
    if(!count) throw Error('遺失零件 '+name);
    total+=count;
    const node=doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(prim));
    if(!tier) {
      const [slot,color]=slots[name],rgb=new T.Color(color);
      node.setExtras({slot,part:name==='wing'||name==='stop'?'wing':'body'});
      prim.setMaterial(doc.createMaterial(name).setBaseColorFactor([...rgb,1]).setDoubleSided(true));
    }
    scene.addChild(node);
  }
  const file=tier ? key+['-normal','-high',''][tier-1]+'.glb' : 'body-legacy-q.glb';
  await io.write(path.join(tier?out:import.meta.dirname,file),doc);
  console.log(file,scene.listChildren().length,'meshes',total,'triangles');
}

for(const tier of [0,3,2,1]) await write('legacy',asset,groups,tier);
