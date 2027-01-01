// node utility-trial-bake.mjs 原檔資料夾 輸出資料夾 [road mtb k2 p8 z2 jp4]
// 只讀指定的六個原檔。來源、原作者及改作細節另見各車的 -credits.txt。
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {Document,NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {weldPrimitive,simplifyPrimitive} from '@gltf-transform/functions';
import {MeshoptDecoder,MeshoptSimplifier} from 'meshoptimizer';
import draco from 'draco3dgltf';
import {CylinderGeometry,TorusGeometry,BoxGeometry,Matrix4,Matrix3,Vector3,Raycaster,BufferGeometry,Float32BufferAttribute,Mesh,MeshBasicMaterial,DoubleSide} from 'three';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const hashes={
  jp4:'3303a55c839a226b1dc64e62ca1f24ac78ed471556bedfeacb8f44bd5780cc18',
  z2:'1687ed6831eabd1c6b46a0116030591adbd2e2e912b7a40adad854b8642ceb81',
  road:'8de6a412321261cc8e83ee1e227dc06c595c91809d9d83f4bb4a061d1d78da01',
  mtb:'c28dc4cd583f2396ee82b47f2762e403d3dc807a81d04925d95f9ac694654cd4',
  k2:'0f70478e347b1bf19410e45ade6f0b1037041df5417b7bc8da4d9739bdb5f6ce',
  p8:'26d81a32256fb0c0430d9ba25c6262fc97f98e7327c4c67b3464ceaed49c027d'
};
const [src='.',dest='out',...only]=process.argv.slice(2);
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
  return {transform,slot:()=>parent+'_'+part};
}
// 依相連面找出獨立的車標，避免在鈑件上切孔。
function pieces(p,ix){
 const parent=Int32Array.from(p,(_,i)=>i);
 function root(i){while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}return i}
 const pos=new Map();
 p.forEach((v,i)=>{const key=v.map(x=>Math.round(x*1e5)).join();if(pos.has(key))parent[i]=pos.get(key);else pos.set(key,i)});
 for(let i=0;i<ix.length;i+=3){const a=root(ix[i]);parent[root(ix[i+1])]=a;parent[root(ix[i+2])]=a}
 const parts=new Map();
 p.forEach(([x,y,z],i)=>{
  const j=root(i);if(!parts.has(j))parts.set(j,[x,y,z,x,y,z,0]);
  const v=parts.get(j);
  v[0]=Math.min(x,v[0]);v[1]=Math.min(y,v[1]);v[2]=Math.min(z,v[2]);
  v[3]=Math.max(x,v[3]);v[4]=Math.max(y,v[4]);v[5]=Math.max(z,v[5]);v[6]++;
 });
 return {parts,get:i=>parts.get(root(i))};
}

// 原始車頭 +Z，轉成遊戲 +X。將車門、輪口、車尾與輪距各自對齊，保留原遊戲後照鏡。
function k2(i) {
  if([10,11,12,13,45,46,47,102,108,134,135].includes(i)||range(i,40,43)||range(i,109,126))return;
  return {
    transform:(a,b,c)=>[c-.07+.14*smooth((c-1.2)/.6)-.08*smooth((-c-1.12)/.47),b+.115,-a*1.077],
    slot(x,y,z,[l,b,u,r,t,v]){
      const w=Math.abs(z);
      // 整組鍍鉻字、前徽框、輪圈、尾門備胎與駕駛艙均不用。
      if(range(i,3,9))return;
      if(i===69&&t<.49&&l>1.38)return;
      if(l>.3&&r<.63&&b>1.05&&(u>.63||v<-.63))return;
      if(r< -1.64&&b>.68)return;
      if(range(i,48,58)||i===61){if(x<1.55)return;return 'dark'}
      if(i===2||i===130||i===133||i===145)return 'redTail';
      if(range(i,14,17))return x<0?'metal':'reflector';
      if(range(i,62,75))return 'paint';
      if(i===127||i===128||i===129||i===132)return 'bulb';
      if(i===131)return 'chrome';
      if(i===136||i===137)return 'amber';
      if(range(i,138,144))return y>1.04&&x> -1.54?'glass':'lens';
      if(t<.62&&(u>.51||v<-.51)&&l>.85&&r<1.44)return;
      if((u>.51||v<-.51)&&t<.65&&r<-.71&&l> -1.4)return;
      if(y<.65&&w<.52&&x<1.46&&x> -1.37)return;
      if(x< -1.58&&y>.69&&w<.34)return;
      return 'dark';
    }
  };
}
function p8(i) {
  // 捨棄駕駛艙、原車輪組、貼紙、螢幕及側鏡。內門板由遊戲車艙提供。
  if(![0,1,2,4,5,6,7,9,13,21,28,29,30,32,33,40,46,47,48,49,50,51,52,53,54,
    57,74,75,76,78,88,89,105,106,111,112,113,114,115,116,119,120].includes(i))return;
  return {
    transform:(a,b,c)=>[c+.018+.067*(1-smooth(Math.abs(c-.09)/.95))-.066*smooth((c-1.85)/.8),
      b+.073-.15*smooth((-c-.87)/.21)*smooth((b-.91)/.36),-a*1.024],
    slot(x,y,z,[l,b,u,r,t,v]){
      const w=Math.abs(z);
      if(i===0)return r< -2.2?'metal':null;
      if(i===1){
        if(t<.52&&((l>1.45&&r<1.95)||(l> -1.7&&r< -1.18)))return;
        if(l>2.5&&u>-.14&&v<.14)return;
        if(r< -2.5&&u>-.7&&v<.7&&b>1.07)return;
        if(r< -2.55&&b>1&&u>-.25&&v<.25)return 'dark';
        return x>2&&y>.9&&w>.47?'reflector':'chrome';
      }
      if(i===2){
        if(l< -2.53&&u>-.7&&v<.7)return;
        if(r< -1.95||l>2.09)return 'metal';
        if(b>.72||t<.72)return;
        return 'dark';
      }
      if(i===4)return x<0?'lens':y>.98&&w>.76?'amber':'lens';
      if([7,21,47,53,75].includes(i))return 'glass';
      if(i===9)return 'bulb';
      if(i===13||i===52){
        if(l>.85&&b>1.03)return;
        return 'metal';
      }
      if(i===33||i===74)return 'metal';
      if(i===119||i===120)return 'redTail';
      if(i===105)return b>.91&&l>2.52?null:'dark';
      if(i===106){
        if(r<-.9&&l> -2.5&&t<1.275&&u>-.826&&v<.826)return 'dark';
        if(x>2.23&&y<.615)return 'dark';
        return 'paint';
      }
      if([29,49,50,89].includes(i))return 'paint';
      if(range(i,28,88)&&l>.7&&b>1.20&&(u>.76||v<-.76))return;
      if(i===6&&l>2.54&&u>-.12&&v<.12)return;
      return 'dark';
    }
  };
}

const jp4Credit={
  title:'Jeep Wrangler 3D Model',author:'Suyog modak (https://sketchfab.com/Suyogmodak)',
  source:'https://sketchfab.com/3d-models/jeep-wrangler-3d-model-531f120594d946be8cd9d87b5095f856',
  license:'CC-BY-4.0 (https://creativecommons.org/licenses/by/4.0/)',
  adaptation:'Open Roads: Bay Area (MilpitasAfterHours), via Objaverse 1.0. Normalized dimensions, reassigned materials, split wheels and compressed.',
  attribution:'https://api.github.com/repos/dbronnikov/open-roads-bay-area/git/blobs/83085ca5d4a47c52813802d09f0ad5d090e3f012'
};
const sources={
  jp4:['dbronnikov/open-roads-bay-area','f055b810900e3bf230afbb3c06c6b6c63ba5f1cd','public/models/cars/jeep_wrangler_jk/exterior.glb'],
  z2:['Safwatsohail/premium-bike-rental-website','ec7f44f04db1bb8182d2f1dad7c478341e6d656a','quad_yamaha_raptor_atv.glb'],
  road:['East-Peak/golden-gate-velo','7d63dcc5d4ab2a968b26a4b4958856dfab3a4728','game/bike/assets/road_bike.glb'],
  mtb:['eggyplanet/ImprovedCity','82b2afd1d5f3f0f9a4f1651cdb490675425ab685','selfridingbike/user/mountain_bike.glb'],
  k2:['PatrickRuan/Jimny3D','e59ac61d626769bdc14f860e5e663507a986d164','public/models/jimny.glb'],
  p8:['JayroldSoriano/garahe-models','d33e10788de4232cc7f3086ce7324b783db65632','v3/hilux.glb']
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
// 用三條無字橫柵取代皮卡水箱罩中央的橢圓凹座。
function grille(batches){
  for(let i=0;i<4;i++){
    const g=new BoxGeometry(i?.025:.06,i?.018:.132,.805);
    g.translate(i?2.555:2.516,i?1.011+.042*(i-1):1.06,0);
    const b=batches.get('dark'),offset=b.p.length/3;
    b.p.push(...g.attributes.position.array);b.n.push(...g.attributes.normal.array);
    b.ix.push(...Array.from(g.index.array,k=>k+offset));
  }
}
function appendGeometry(batches,name,g){
  if(!batches.has(name))batches.set(name,{p:[],n:[],ix:[]});
  const b=batches.get(name),off=b.p.length/3;
  for(const x of g.attributes.position.array)b.p.push(x);
  for(const x of g.attributes.normal.array)b.n.push(x);
  for(let i=0;i<(g.index?.count??g.attributes.position.count);i++)b.ix.push(off+(g.index?g.index.getX(i):i));
}

// JK 的低面數鈑件會蓋住 J4 的窗框與側開尾門。只取獨立的燈具、門把和加油口。
// 原車頭為 -Z，原始左右位置約偏離中線 0.9 mm。依 J4 的遮罩和凹槽定位。
function jp4(i){
  if(i>5)return;
  return {
    slot(x,y,z,[l,b,u,r,t,v]){
      const w=Math.abs(z);
      if(i===0&&r< -1.65&&b>.95&&w<.61)return 'chrome';
      if(i===1)return 'redTail';
      if(i===2){
        if(l>.31&&r<.56&&b>1.14&&w>.81)return 'dark'; // 左右門把
        if(l>1.60&&t<1.19&&w>.81)return 'dark'; // 油箱蓋
        if(l< -1.72&&b>.98&&w>.41&&w<.59)return 'reflector';
      }
      if(i===3&&r< -1.91&&b>.58&&w>.78)return 'lens';
      if(i===4)return 'amber';
      if(i===5)return 'lens';
    },
    transform(x,y,z){
      const a=x-.00087,s=Math.sign(a),w=Math.abs(a);
      if(i===1)return [-2.095-(z-1.87),1.007+(y-1.064)*.77,s*(.75+(w-.745)*1.08)];
      if(i===2&&z>1)return [-1.52-(z-1.686)*.83,1.08+(y-1.099)*.83,s*(.857+(w-.818)*1.3)];
      if(i===2&&z>0)return [-.17-(z-.437)*.80,1.12+(y-1.177)*.78,s*(.854+(w-.818)*1.19)];
      if(i===3)return [2.132-(z+1.918)*.53,.60+(y-.642)*.88,s*(.765+(w-.853)*.79)];
      if(i===4)return [1.971-(z+1.63)*.23,.80+(y-.847)*.56,s*(.505+(w-.525)*.65)];
      return [1.954-(z+1.665)*.79,.985+(y-1.055)*1.04,s*(.505+(w-.496)*1.04)];
    }
  };
}

function jp4Trim(batches){
  const add=(name,g)=>appendGeometry(batches,name,g);
  const box=(name,x,y,z,l,h,w,r)=>add(name,new RoundedBoxGeometry(l,h,w,2,r).translate(x,y,z));
  function ring(name,x,y,z,r,t){
    add(name,new TorusGeometry(r,t,10,56).rotateY(Math.PI/2).translate(x,y,z));
  }
  function disc(name,x,y,z,r,d){
    add(name,new CylinderGeometry(r,r,d,48).rotateZ(Math.PI/2).translate(x,y,z));
  }
  // 保留 J4 自設的三橫條。條面使用遊戲原漆，下層是黑色散熱片。
  box('dark',1.971,.935,0,.04,.378,.704,.019);
  for(let i=-16;i<=16;i++)box('metal',1.992,.935,i*.020,.009,.336,.003,.001);
  for(const y of [.839,.939,1.039])box('paint',2.001,y,0,.032,.039,.662,.011);
  for(const side of [-1,1]){
    const z=side*.505;
    disc('dark',1.964,.985,z,.13,.037);
    ring('dark',1.986,.985,z,.119,.012);
    ring('chrome',1.992,.985,z,.107,.005);
    ring('bulb',1.997,.985,z,.086,.005);
    disc('dark',1.989,.985,z,.059,.024);
    ring('chrome',2.002,.985,z,.05,.005);
    disc('reflector',2.003,.985,z,.044,.009);
    disc('bulb',2.01,.985,z,.027,.006);
    disc('dark',1.979,.80,z,.046,.035);
    ring('metal',1.998,.80,z,.039,.004);
    const fog=side*.765;
    disc('dark',2.13,.60,fog,.069,.025);
    ring('metal',2.144,.60,fog,.055,.005);
    disc('reflector',2.144,.60,fog,.045,.006);
    // 尾燈和倒車燈落在同一個側開尾門切面內，備胎仍在原支架上。
    const rear=side*.75;
    box('dark',-2.058,.961,rear,.069,.302,.188,.021);
    box('redTail',-2.089,1.007,rear,.011,.182,.161,.005);
    box('metal',-2.094,.868,rear,.016,.066,.153,.007);
    for(let j=-2;j<=2;j++)box('redTail',-2.102,1.007+j*.031,rear,.009,.014,.142,.004);
    for(const y of [.905,1.11])box('dark',-2.101,y,rear,.014,.012,.174,.005);
    // 門把凹座與加油口底座。
    box('dark',-.17,1.12,side*.859,.205,.064,.014,.006);
    add('metal',new CylinderGeometry(.071,.071,.009,48).rotateX(Math.PI/2).translate(-1.52,1.08,side*.863));
  }
}

// Raptor 是一張連著輪子和手把的掃描式網格。將朝上的車殼投影到 XZ 平面，
// 以原面重心座標內插高度，排除引擎、輪組及龍頭，再按 Z2 的輪距展開左右葉子板。
function quadShell(node,primitive,batches){
  const world=new Matrix4().makeRotationY(Math.PI/2).multiply(new Matrix4().fromArray(node.getWorldMatrix()));
  const pos=primitive.getAttribute('POSITION'),ix=primitive.getIndices().getArray();
  const points=Array.from({length:pos.getCount()},(_,i)=>new Vector3().fromArray(pos.getElement(i,[])).applyMatrix4(world));
  const scan=new Float32Array(1001*251);
  for(let i=0;i<ix.length;i+=3){
    const a=points[ix[i]],b=points[ix[i+1]],c=points[ix[i+2]];
    const dx=b.x-a.x,dz=b.z-a.z,ex=c.x-a.x,ez=c.z-a.z,D=dx*ez-ex*dz;
    if(Math.abs(D)<1e-9||Math.max(a.y,b.y,c.y)<.04)continue;
    for(let u=Math.ceil(Math.min(a.x,b.x,c.x)*500);u<=Math.max(a.x,b.x,c.x)*500;u++){
      for(let v=Math.max(0,Math.ceil(Math.min(a.z,b.z,c.z)*500));v<=Math.min(250,Math.max(a.z,b.z,c.z)*500);v++){
        const x=u/500-a.x,z=v/500-a.z,s=(x*ez-z*ex)/D,t=(z*dx-x*dz)/D;
        if(s<0||t<0||s+t>1)continue;
        const y=a.y+s*(b.y-a.y)+t*(c.y-a.y),j=(u+500)*251+v;
        if(y<.367&&y>.04)scan[j]=Math.max(scan[j],y);
      }
    }
  }
  function height(x,z){
    const u=Math.round(500*x)+500,v=Math.round(500*Math.abs(z));
    let sum=0,n=0;
    for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
      const y=scan[(u+i)*251+Math.abs(v+j)];
      if(y){sum+=y;n++}
    }
    if(!n)throw Error('車殼取樣超界 '+x+' '+z);
    return sum/n;
  }
  const add=(name,g)=>appendGeometry(batches,name,g);
  function box(name,x,y,z,l,h,w,r,rx=0,rz=0){
    add(name,new RoundedBoxGeometry(l,h,w,3,r).rotateX(rx).rotateZ(rz).translate(x,y,z));
  }
  function patch(name,N,M,fn,flip=false){
    const p=[],faces=[];
    for(let i=0;i<=N;i++)for(let j=0;j<=M;j++){
      const k=p.length/3;
      p.push(...fn(i/N,j/M));
      if(i&&j){
        const l=k-M-1;
        if(flip)faces.push(l-1,k-1,k,k,l,l-1);
        else faces.push(l-1,l,k,k,k-1,l-1);
      }
    }
    const g=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(p,3)).setIndex(faces);
    g.computeVertexNormals();add(name,g);
  }
  // 讓上蓋沿外緣下折，再做內襯。轉折處獨立法線，側面保留號碼貼紙的平面。
  function cover(N,M,fn,flip,depth){
    patch('paint',N,M,fn,flip);
    function lower(u,v){
      const [x,y,z]=fn(u,v);
      return [x,y-depth(u,v),z*.986];
    }
    patch('dark',N,M,lower,!flip);
    for(const edge of [0,1]){
      const side=(u,t)=>fn(u,edge).map((x,i)=>x*(1-t)+lower(u,edge)[i]*t);
      patch('paint',N,3,side,flip===!!edge);
      patch('paint',M,2,(v,t)=>fn(edge,v).map((x,i)=>x*(1-t)+lower(edge,v)[i]*t),flip!==!!edge);
    }
  }
  for(const sign of [-1,1])for(const side of [-1,1]){
    const front=sign>0;
    const surface=(u,v)=>{
      const f=front?.347+.153*u:-.425-.423*u;
      const w=front?.195+(.134-.064*u)*v:.18+.09*u*u+(.114+.048*Math.sin(Math.PI*u))*v;
      const y=height(f,w);
      const x=(front?.235:.255)+u*(front?.768:.76)-.05*v*v*smooth((u-.73)/.27);
      const width=.575+.026*Math.sin(Math.PI*u)-.052*smooth((u-.77)/.23);
      const z=.115+(width-.115)*v;
      const rise=smooth(u/.35),tip=smooth((u-.61)/.39);
      const top=front?.557+y*.94+.055*u-.042*tip:.611+y*.79-.067*tip;
      // 留出原本 Z2 與 88 的側面貼花範圍。
      const label=smooth((v-.66)/.34)*smooth((x-.397)/.09)*smooth((.90-x)/.095);
      const raw=.487*(1-rise)+rise*(top+.023*Math.sin(v*Math.PI)-.006*v);
      const h=raw+(.842-raw)*label;
      const lip=.031+.075*rise*(1-.59*tip);
      const arch=.32+Math.sqrt(Math.max(0,.383**2-(x-(front?.62:.64))**2));
      return [sign*x,Math.max(h,arch+lip+.004),side*z];
    };
    cover(62,28,surface,sign*side<0,(u,v)=>.031+.075*smooth(u/.35)*(1-.59*smooth((u-.61)/.39)));
  }
  // 原車尖鼻連到手把下方。加寬中段與側蓋，包住四驅車架，座墊仍用遊戲的長座墊。
  cover(72,38,(u,v)=>{
    const s=v*2-1,q=Math.abs(s),x=.074+u*.962-.123*q*q*u*u;
    const h=height(.14+.614*u,s*(.087-.052*smooth((u-.72)/.28)));
    const z=s*(.147+.072*Math.sin(Math.PI*u)-.08*u**4);
    return [x,Math.min(.91,.555+h+.012*Math.sin(Math.PI*u))-.028*q**2,z];
  },false,(u,v)=>.122+.073*Math.sin(Math.PI*u));
  box('paint',-.14,.697,0,.91,.242,.357,.063);
  box('dark',-.055,.533,0,.715,.188,.346,.04);
  box('dark',-.676,.654,0,.643,.258,.367,.058);
  box('paint',-.688,.756,0,.625,.115,.395,.046);
  box('dark',.663,.596,0,.608,.236,.373,.048);
  // 斜燈、護圈、兩段日行燈和網罩。前保桿和絞盤由原本套件切換。
  for(const side of [-1,1]){
    const angle=-side*.19;
    box('dark',.966,.665,side*.307,.082,.117,.255,.035,angle);
    box('metal',1.008,.666,side*.307,.023,.083,.226,.011,angle);
    box('dark',1.016,.666,side*.307,.017,.071,.211,.008,angle);
    box('bulb',1.026,.683,side*.309,.012,.015,.193,.005,angle);
    for(const d of [-1,0,1])box('reflector',1.026,.653+.011*d,side*(.31+.056*d),.016,.026,.046,.007,angle);
    box('amber',1.007,.69,side*.439,.018,.041,.026,.007,angle);
    box('dark',.899,.602,side*.219,.19,.158,.116,.027);
    box('metal',.867,.509,side*.148,.222,.046,.037,.013,0,.49);
    box('dark',-.908,.695,side*.187,.16,.167,.116,.03);
    // 前後架的八個支腳按曲面高度分別設支座。
    for(const [x,y,z] of [[.625,.858,.36],[.925,.782,.36],[-.91,.814,.414],[-.45,.749,.414]]){
      box('dark',x,y-.006,side*z,.052,.034,.047,.008);
      box('metal',x,y+.011,side*z,.029,.006,.029,.003);
    }
    // 內側補強。

    for(const direction of [-1,1]){
      const x=direction>0?.693:-.685;
      box('dark',x,.788,side*.194,.445,.037,.103,.014);
      for(const d of [-1,1])box('metal',x+d*.142,.808,side*.194,.032,.008,.032,.004);
    }
  }
  box('dark',.972,.572,0,.075,.183,.395,.029);
  for(let i=-6;i<=6;i++)box('metal',1.012,.565,i*.026,.011,.09,.005,.002);
  for(let i=-2;i<=2;i++)box('dark',1.02,.567+i*.023,0,.017,.012,.348,.005);
  box('dark',-.995,.729,0,.037,.081,.354,.018);
  box('redTail',-1.018,.734,0,.014,.036,.308,.007);
  for(let i=-6;i<=6;i++)box('redTail',-1.026,.734,i*.022,.007,.024,.012,.003);
}

async function bake(key){
  const bytes=fs.readFileSync(path.join(src,key+'.glb'));
  if(createHash('sha256').update(bytes).digest('hex')!==hashes[key])throw Error('原檔不符 '+key);
  const source=await io.readBinary(bytes),batches=new Map(),isBike=key==='road'||key==='mtb';
  let i=-1;
  for(const node of source.getRoot().listNodes())for(const p of node.getMesh()?.listPrimitives()||[]){
    ++i;
    if(key==='z2'){quadShell(node,p,batches);continue;}
    const spec=isBike?bike(key,i):key==='k2'?k2(i):key==='jp4'?jp4(i):p8(i);
    if(!spec)continue;
    const wm=new Matrix4().fromArray(node.getWorldMatrix()),nm=new Matrix3().getNormalMatrix(wm);
    const {transform,slot}=spec, pos=p.getAttribute('POSITION'),nor=p.getAttribute('NORMAL');
    const verts=Array.from({length:pos.getCount()},(_,j)=>new Vector3().fromArray(pos.getElement(j,[])).applyMatrix4(wm));
    const ix=p.getIndices().getArray(),groups=isBike?null:pieces(verts.map(v=>[v.z,v.y,-v.x]),ix);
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
    const local=new Map(),c=new Vector3();
    for(let j=0;j<ix.length;j+=3){
      const a=ix[j],d=ix[j+1],f=ix[j+2];
      c.copy(verts[a]).add(verts[d]).add(verts[f]).multiplyScalar(1/3);
      const name=slot(c.z,c.y,-c.x,groups?.get(a));
      if(!name)continue;
      if(!batches.has(name))batches.set(name,{p:[],n:[],ix:[]});
      const b=batches.get(name);
      if(!local.has(name))local.set(name,new Map());
      const map=local.get(name);
      for(const k of wm.determinant()<0?[a,f,d]:[a,d,f]){
        if(!map.has(k))map.set(k,vertex(k,b));
        b.ix.push(map.get(k));
      }
    }
  }
  if(isBike)stripe(key,batches);
  if(key==='p8')grille(batches);
  if(key==='jp4')jp4Trim(batches);
  const extras=key==='jp4'?jp4Credit:key==='road'?roadCredit:source.getRoot().getAsset().extras;
  const [repo,sha,file]=sources[key];
  const url='https://api.github.com/repos/'+repo+'/git/blobs/'+sha;
  const modifications=key==='jp4'?'Extracted and refitted lights, door handles and fuel caps. Added bezels, grille and lamp internals for the original two-door J4. Three detail levels.':
    key==='z2'?'Resampled the nose and fenders, widened and reshaped them around the game chassis, added panels, lights and rack supports. Removed original textures, wheels and running gear. Three mesh detail levels.':isBike?'Realigned rider contacts, split moving parts, replaced pedals and accessories, removed textures, remeshed for three detail levels.':
    'Aligned wheel wells, removed badges, textures, wheels, mirrors and cabin, separated lights, remeshed for three detail levels.';
  const lines=[extras.title,extras.author,extras.source,extras.license,'https://creativecommons.org/licenses/by/4.0/'];
  if(key==='jp4')lines.push(extras.adaptation,'public/licenses/cars-attribution.md (jeep-wrangler-jk)',extras.attribution);
  if(key==='road')lines.push(extras.adaptation,'https://github.com/East-Peak/golden-gate-velo/blob/HEAD/LICENSES.md');
  lines.push(repo+' / '+file,url,'SHA-256 '+hashes[key],modifications,'No endorsement by the artist or manufacturer.',
    key==='jp4'?'取用燈具、門把、加油口並重調尺寸，新增燈座、燈芯與三橫條水箱罩。保留遊戲兩門 J4 車殼、側開尾門和配件，製作三檔畫質。':
    key==='z2'?'重取車頭和葉子板曲面，配合遊戲原有輪組、座椅、四驅底盤和置物架加寬，另做側蓋、燈具與支座，移除原貼圖並製作三檔畫質。':
    isBike?'重新對齊騎姿，拆出轉向、輪組與曲柄，沿用遊戲踏板和配件，移除貼圖、重新配色並製作三檔畫質。':
      '移除車標與貼圖，對齊輪拱，拆分燈具，沿用遊戲輪組、車艙、後照鏡和改裝件，製作三檔畫質。');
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
      const count=mesh.getIndices().getCount()/3,panel=name.endsWith('paint')||name==='glass',chain=key==='mtb'&&name==='frame_chain';
      const ratio=(chain?[.04,.25,.54]:panel?[.48,.83,1]:[.20,.70,1])[level];
      if(count>160&&ratio<1){
        const simplifier=panel?MeshoptSimplifier:{simplify(...args){args[5]=['Permissive'];return MeshoptSimplifier.simplify(...args)}};
        simplifyPrimitive(mesh,{simplifier,ratio:Math.max(96/count,ratio),error:panel?[.0012,.00045,0][level]:[.003,.0008,.00025][level]});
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
