// node src/huayra-trial-bake.mjs pagani_huayra.glb
// 來源、授權及改作說明見 docs/try/huayra-credits.txt。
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
if(createHash('sha256').update(bytes).digest('hex')!=='c5cc5d8595113da2d23fccc88126cb5c33359dc6472fdfcde740462a748ad5b8')
  throw Error('硬頂車原檔不符');
await Promise.all([MeshoptDecoder.ready,MeshoptSimplifier.ready]);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
const src=(await io.readBinary(bytes)).getRoot(),asset=src.getAsset();
if(!asset.extras?.license?.startsWith('CC-BY-4.0 ')) throw Error('授權不符');



// 原車頭朝 -X，按原輪胎中心對齊。透明的第二層車膜、輪組、原廠字樣與靜態駕駛座不匯入。
const sx=2.795/(23.19-11.665);
const fit=new T.Matrix4().set(-sx,0,0,1.27-23.19*sx, 0,.245,0,0, 0,0,-.241,3.295*.241, 0,0,0,1);
function slot(i,{min,max,center:{x,y,z}}) {
  const side=z<0?'L':'R', w=Math.abs(z);
  switch(i){
    case 2:return 'stop';
    case 3:return 'grille';
    case 4:return 'amber';
    case 6:return x< -2 && w<.2 ? 'pipe':'engine';
    case 9:return 'lens';
    case 10:return 'daylight';
    case 12:
      if(min.x>-.39 && max.x<1.07 && max.y>.86) return 'paint'+side;
      if(max.x<-1.85 && min.y>.71) return 'wing';
      return 'paint';
    case 15:if(min.x>1.55) return 'chrome';break;
    case 19:if(max.x<-1.8) return 'chrome';break;
    case 21:
      if(w>.95) return 'paint';
      if(min.x>1.52 && min.y>.5) return 'housing';
      return 'carbon';
    case 23:if(max.y>1.14 && min.y<.15) return 'dark';break;
    case 24:case 25:
      if(max.y>1.12 && w>.39) return 'carbon'+side;
      break;
    case 26:
      if(min.x>-.30 && max.x<.79 && w>.08) return 'glass'+side;
      return 'glass';
    case 28:return w<.1?'redTail':(y<.7?'amber':'smoke');
    case 30:return y<.62?'daylight':'projector';
    case 31:return 'redTail';
    case 32:if(min.y>.4) return 'carbon';break;
    case 33:return 'dark';
    case 34:case 36:if(w>.55) return 'leather'+side;break;
    case 37:return 'metal';
    case 39:if(min.y>.86) return 'mirror'+side;
  }
}
const groups=collectPanels(src,fit,name=>Number(name.split('_')[1]),slot);
for(const {p} of groups.values()) for(let i=0;i<p.length;i+=3) {
  if(Math.abs(p[i+2])<.56) continue;
  const front=p[i]>0, r=front?.3305:.3545, dx=p[i]-(front?1.27:-1.525);
  const dy=p[i+1]-T.MathUtils.clamp(p[i+1],r,r+.05), d=Math.hypot(dx,dy);
  if(d<.24 || d>r+.01) continue;
  const push=(r+.01)/d-1;
  p[i]+=dx*push;p[i+1]+=dy*push;
}
const out=path.join(import.meta.dirname,'../docs/try');
for(const tier of [0,1,2]) {
  const doc=new Document(),scene=doc.createScene(),buf=doc.createBuffer();
  doc.getRoot().setDefaultScene(scene);
  doc.getRoot().getAsset().extras={...asset.extras,modifications:
    'Rescaled and regrouped hardtop panels and lights. Replaced wheels, interior and materials. See huayra-credits.txt.'};
  let total=0;
  for(const [name,{p,n,f}] of groups) {
    if(p.length>65535*3) throw Error('頂點過多 '+name);
    const attr=(type,data)=>doc.createAccessor().setType(type).setArray(data).setBuffer(buf);
    const prim=doc.createPrimitive().setAttribute('POSITION',attr('VEC3',new Float32Array(p)))
      .setAttribute('NORMAL',attr('VEC3',new Float32Array(n)))
      .setIndices(attr('SCALAR',new Uint16Array(f)));
    weldPrimitive(prim);
    if(tier<2 && f.length>600){
      const panel=/^(paint|glass|wing)/.test(name);
      simplifyPrimitive(prim,{simplifier:MeshoptSimplifier,ratio:panel?[.45,.78][tier]:[.20,.51][tier],
        error:panel?[.0018,.00055][tier]:[.005,.002][tier]});
    }
    const count=prim.getIndices().getCount()/3;
    if(!count) throw Error('遺失零件 '+name);
    total+=count;
    const node=doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(prim));
    if(/^(paint|glass|leather|carbon)[LR]$/.test(name)) node.setExtras({doorSide:name.endsWith('L')?-1:1});
    scene.addChild(node);
  }
  const file='huayra'+['-normal','-high',''][tier]+'.glb';
  await io.write(path.join(out,file),doc);
  console.log(file,scene.listChildren().length,'meshes',total,'triangles');
}
