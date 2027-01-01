// node utility-trial-bake.mjs 原檔資料夾 輸出資料夾 [road mtb]
// 未指定車種時烘焙兩台腳踏車。來源和改作說明見各車的 -credits.txt。
import {Document,NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {weldPrimitive,simplifyPrimitive} from '@gltf-transform/functions';
import {MeshoptDecoder,MeshoptSimplifier} from 'meshoptimizer';
import draco from 'draco3dgltf';
import {Matrix4,Matrix3,Vector3,Raycaster,BufferGeometry,Float32BufferAttribute,Mesh,MeshBasicMaterial,DoubleSide} from 'three';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const hashes={
  road:'8de6a412321261cc8e83ee1e227dc06c595c91809d9d83f4bb4a061d1d78da01',
  mtb:'c28dc4cd583f2396ee82b47f2762e403d3dc807a81d04925d95f9ac694654cd4'
};
const [src='.',dest='out',...only]=process.argv.slice(2);
for(const key of only)if(!Object.hasOwn(hashes,key))throw Error('不支援的腳踏車 '+key);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.decoder':MeshoptDecoder,'draco3d.decoder':await draco.createDecoderModule()
});
await Promise.all([MeshoptDecoder.ready,MeshoptSimplifier.ready]);
fs.mkdirSync(dest,{recursive:true});
const smooth=t=>(t=Math.max(0,Math.min(1,t)),t*t*(3-2*t));
const range=(i,l,h)=>i>=l&&i<=h;

// 車架的小幅修正以輪軸、五通、座椅、頭管、把手為基準。輪子獨立等比縮放，轉起來才不會跳動。
function fit(x,y,z,anchors) {
  let a=0,b=0,sum=0;
  for(const [u,v,X,Y] of anchors) {
    const w=1/(((x-u)**2+(y-v)**2)**2+1e-10);
    a+=w*(X-u); b+=w*(Y-v); sum+=w;
  }
  return [x+a/sum,y+b/sum,z];
}
const roadAnchors=[[-.4925,.335,-.5,.336],[.4925,.335,.5,.336],[-.0885,.265,-.1,.27],
  [-.2973,.9722,-.29,.968],[.3406,.6793,.385,.68],[.2934,.8379,.345,.84],[.5035,.9097,.53,.87]];
const mtbAnchors=[[-.638,-.222,-.565,.365],[.633,-.222,.6,.365],[-.10865,-.277,-.13,.33],
  [-.35,.51,-.315,.985],[.385,.35,.395,.755],[.346,.525,.335,.882],[.435,.216,.44,.635]];
function bike(key,i) {
  const road=key==='road';
  let parent='frame',part;
  if(road){
    // 使用原遊戲水平腳踏、兩側反光片。把原檔向下的右曲柄轉向正前。
    if(i<4)return;
    if(i<6)parent='crank';
    if(range(i,12,15))parent='wheelF';
    if(range(i,16,20))parent='bars';
    if(i>=21)parent='wheelR';
    part=['','','','','dark','metal','dark','chain','paint','metal','dark','saddle',
      'dark','metal','rim','rubber','dark','paint','rubber','metal','dark','dark','metal','metal','rim','rubber'][i];
  } else {
    // 後煞車／變速長線橫跨固定、活動兩組，不把它們凍結在空中。前煞車線隨把手轉。
    if([34,35,36,37,41,42,44].includes(i))return;
    if([1,2,4,5,12,13,16,30,38].includes(i)||range(i,20,27))parent='bars';
    if([14,19,32,33].includes(i))parent='wheelF';
    if([15,17,18,31,53].includes(i))parent='wheelR';
    if([40,43].includes(i))parent='crank';
    part=[0,3].includes(i)?'paint':i===6?'saddle':[17,32].includes(i)?'rim':
      [19,20,21,31].includes(i)?'rubber':[14,53].includes(i)?'disc':
      range(i,48,50)?'chain':[2,9,15,23,29,40,46,51].includes(i)?'metal':'dark';
  }
  const wheel=parent==='wheelF'||parent==='wheelR',front=parent==='wheelF';
  function transform(a,b,c){
    if(road) {
      const x=-c,y=b,z=a;
      if(wheel)return [(x-(front?.4925:-.4925))*.336/.335+(front?.5:-.5),y*.336/.335,z];
      if(parent==='crank')return [-.1-(y-.265)*.172/.1725,.27+(x+.0885)*.172/.1725,z];
      const v=fit(x,y,z,roadAnchors);
      if(parent==='bars')v[2]*=1+.05*smooth((Math.abs(z)-.105)/.09);
      return v;
    }
    if(wheel){
      const tire=i===19||i===31, X=front?.6:-.565;
      const x0=front?(tire?.63215:.6303):-.63795, y0=tire?(front?-.22045:-.22325):-.2231;
      return [X+(a-x0)*.89,.365+(b-y0)*.89,(c-(tire?.004:0))*.90];
    }
    if(parent==='crank'){
      // 右曲柄原向後。轉半圈後齒盤與鏈條仍在右側。
      const x=a+.10865, y=b+.277, s=i===43?.89-.09*smooth((Math.abs(x)-.1)/.104):.89;
      return [-.13-x*s,.33-y*s,c*.90];
    }
    return fit(a,b,c*(parent==='bars'&&b>.45?.95:.90),mtbAnchors);
  }
  return {transform,name:parent+'_'+part};
}

const sources={
  road:['East-Peak/golden-gate-velo','7d63dcc5d4ab2a968b26a4b4958856dfab3a4728','game/bike/assets/road_bike.glb'],
  mtb:['eggyplanet/ImprovedCity','82b2afd1d5f3f0f9a4f1651cdb490675425ab685','selfridingbike/user/mountain_bike.glb']
};
const roadCredit={
  title:'Road Bike',author:'vinish.dev (https://vinish.dev/free-3d-models/)',
  source:'https://vinish-models.pages.dev/bicycles/road-bike.glb',license:'CC-BY-4.0 (https://creativecommons.org/licenses/by/4.0/)',
  adaptation:'Golden Gate Velo, East Peak Advisors, LLC. Resized, split, simplified and recolored. Rebuilt cockpit, chainrings and front derailleur cage.'
};
// 下管白條貼在各車真正的管面上，不用在手機上做射線測試。
function stripe(key,batches){
  const road=key==='road',frame=batches.get('frame_paint');
  const geom=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(frame.p,3)).setIndex(frame.ix);
  const tmp=new Mesh(geom,new MeshBasicMaterial({side:DoubleSide})),ray=new Raycaster();
  const start=road?[-.1,.27]:[-.13,.33],end=road?[.385,.68]:[.397,.734];
  const angle=Math.atan2(end[1]-start[1],end[0]-start[0]),p=[],n=[],ix=[];
  for(const side of [-1,1])for(let j=0;j<=12;j++){
    const t=.28+.034*j,base=p.length/3;
    function at(offset){
      ray.set(new Vector3(start[0]+(end[0]-start[0])*t-offset*Math.sin(angle),
        start[1]+(end[1]-start[1])*t+offset*Math.cos(angle),side*.09),new Vector3(0,0,-side));
      return ray.intersectObject(tmp,false)[0];
    }
    // 用管子的上下緣找中心，避開彎曲的下管與五通。
    let lo=.08,hi=-.08;
    for(let j=-18;j<=18;j++){
      const s=j*.003;
      if(at(s)){lo=Math.min(lo,s);hi=Math.max(hi,s);}
    }
    for(const offset of [-.006,.006]){
      const hit=at((lo+hi)/2+offset);
      if(!hit)throw Error('下管白條超出 '+key+' '+j);
      p.push(hit.point.x,hit.point.y,hit.point.z+side*.0013);
      n.push(...hit.face.normal);
    }
    if(j){
      const face=[base-2,base-1,base,base,base-1,base+1];
      ix.push(...(side===1?face.reverse():face));
    }
  }
  batches.set('frame_stripe',{p,n,ix});
}

async function bake(key){
  const bytes=fs.readFileSync(path.join(src,key+'.glb'));
  if(createHash('sha256').update(bytes).digest('hex')!==hashes[key])throw Error('原檔不符 '+key);
  const source=await io.readBinary(bytes),batches=new Map();
  let i=-1;
  for(const node of source.getRoot().listNodes())for(const p of node.getMesh()?.listPrimitives()||[]){
    const spec=bike(key,++i);
    if(!spec)continue;
    const wm=new Matrix4().fromArray(node.getWorldMatrix()),nm=new Matrix3().getNormalMatrix(wm);
    const {transform,name}=spec, pos=p.getAttribute('POSITION'),nor=p.getAttribute('NORMAL');
    const verts=Array.from({length:pos.getCount()},(_,j)=>new Vector3().fromArray(pos.getElement(j,[])).applyMatrix4(wm));
    const ix=p.getIndices().getArray(),flip=wm.determinant()<0;
    if(!batches.has(name))batches.set(name,{p:[],n:[],ix:[]});
    const batch=batches.get(name),map=new Map();
    // 用局部導數轉法線，包含曲柄轉向與各錨點之間的平滑位移。
    const mat=new Matrix3(),n=new Vector3(),v0=new Vector3(),dx=new Vector3(),dy=new Vector3(),dz=new Vector3();
    function vertex(j,b){
      const {x,y,z}=verts[j],e=.00001;
      v0.fromArray(transform(x,y,z));
      dx.fromArray(transform(x+e,y,z)).sub(v0);dy.fromArray(transform(x,y+e,z)).sub(v0);dz.fromArray(transform(x,y,z+e)).sub(v0);
      mat.set(dx.x,dy.x,dz.x,dx.y,dy.y,dz.y,dx.z,dy.z,dz.z).invert().transpose();
      n.fromArray(nor.getElement(j,[])).applyMatrix3(nm).applyMatrix3(mat).normalize();
      if(!n.lengthSq())n.set(0,1,0);
      b.p.push(...v0);b.n.push(...n);
      return b.p.length/3-1;
    }
    for(let j=0;j<ix.length;j+=3){
      const a=ix[j],d=ix[j+1],f=ix[j+2];
      for(const k of flip?[a,f,d]:[a,d,f]){
        if(!map.has(k))map.set(k,vertex(k,batch));
        batch.ix.push(map.get(k));
      }
    }
  }
  stripe(key,batches);
  const extras=key==='road'?roadCredit:source.getRoot().getAsset().extras;
  const [repo,sha,file]=sources[key];
  const url='https://api.github.com/repos/'+repo+'/git/blobs/'+sha;
  const modifications='Realigned rider contacts, split moving parts, replaced pedals and accessories, removed textures, remeshed for three detail levels.';
  const lines=[extras.title,extras.author,extras.source,extras.license,'https://creativecommons.org/licenses/by/4.0/'];
  if(key==='road')lines.push(extras.adaptation,'https://github.com/East-Peak/golden-gate-velo/blob/HEAD/LICENSES.md');
  lines.push(repo+' / '+file,url,'SHA-256 '+hashes[key],modifications,'No endorsement by the artist or manufacturer.',
    '重新對齊騎姿，拆出轉向、輪組與曲柄，沿用遊戲踏板和配件，移除貼圖、重新配色並製作三檔畫質。');
  fs.writeFileSync(path.join(dest,key+'-credits.txt'),lines.join('\n')+'\n');
  for(const [level,suffix] of ['-normal','-high',''].entries()){
    const doc=new Document(),scene=doc.createScene(),buf=doc.createBuffer();
    doc.getRoot().setDefaultScene(scene);
    doc.getRoot().getAsset().extras={...extras,modifications,originalBlob:url};
    let total=0;
    for(const [name,b] of batches){
      const attr=(type,data)=>doc.createAccessor().setType(type).setArray(data).setBuffer(buf);
      const mesh=doc.createPrimitive().setAttribute('POSITION',attr('VEC3',new Float32Array(b.p)))
        .setAttribute('NORMAL',attr('VEC3',new Float32Array(b.n))).setIndices(attr('SCALAR',b.p.length/3>65535?new Uint32Array(b.ix):new Uint16Array(b.ix)));
      weldPrimitive(mesh);
      const count=mesh.getIndices().getCount()/3,painted=name.endsWith('paint'),chain=key==='mtb'&&name==='frame_chain';
      const ratio=(chain?[.04,.25,.54]:painted?[.48,.83,1]:[.20,.70,1])[level];
      if(count>160&&ratio<1){
        const simplifier=painted?MeshoptSimplifier:{simplify(...args){args[5]=['Permissive'];return MeshoptSimplifier.simplify(...args)}};
        simplifyPrimitive(mesh,{simplifier,ratio:Math.max(96/count,ratio),error:painted?[.0012,.00045,0][level]:[.003,.0008,.00025][level]});
      }
      const left=mesh.getIndices().getCount()/3;
      if(!left)throw Error('缺零件 '+name);
      total+=left;
      scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(mesh)));
    }
    const file=key+suffix+'.glb';
    await io.write(path.join(dest,file),doc);
    console.log(file,batches.size,total,fs.statSync(path.join(dest,file)).size);
  }
}
for(const key of only.length?only:Object.keys(hashes))await bake(key);
