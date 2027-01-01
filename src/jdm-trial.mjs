// node src/jdm-trial.mjs <原始 GLB 目錄> [civic|rx7|evo]
// 原檔用下列 Git blob 的前七碼命名。完整來源與改作聲明見 docs/try/*-credits.txt。
// 遊戲中 +X 車頭、+Z 右方，長度單位公尺。用兩軸輪心換算，不用含尾翼、鏡子的整車外框。
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {Document, NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {simplifyPrimitive, weldPrimitive} from '@gltf-transform/functions';
import {MeshoptDecoder, MeshoptSimplifier} from 'meshoptimizer';

const wheelbase=(front,rear,a,b)=>(front-rear)/(a-b);
const fk=wheelbase(1.29,-1.41,3.9467,5.7989);
const fd=wheelbase(1.21,-1.215,1.2094,-1.207);
const ix=wheelbase(1.3,-1.325,1.2868,-1.2811);
const mirror=z=>z<0?'mirrorL':'mirrorR';
const cars={
  civic:{
    file:'71c2502', hash:'a06e1fea9c115086c8398a9be19c88a19a977b8b68f1b6a2e65bc8d1a39ec8ae',
    fit:new T.Matrix4().makeScale(fk,1.46,-1.45).setPosition(1.29-3.9467*fk,.721,0),
    axles:[1.29,-1.41,.3275,.56], details:civicDetails,
    // 省略輪組、前後廠徽、型號字、牌照；雙管改成遊戲的中央三管。
    parts:{4:'paint',5:'paint',6:'paint',7:'glass',8:'dark',9:'dark',10:'dark',11:'projector',
      12:'projector',13:'redTail',14:'trim',15:'housing',50:'dark',52:'dark',59:'dark'},
    slot(i,b,name) {
      const {x,y,z}=b.center, w=Math.abs(z);
      if(i<=6) {
        if(b.max.x<-1.8 && b.max.y<.4) return 'carbon';
        if(b.min.y>1.35 && b.max.x< -1) return 'carbon';
        if(w>.84 && b.min.y>.8 && b.max.y<.95) return 'housing';
      }
      if(i===7 && w>.8) return mirror(z);
      if(i>=8 && i<=10) {
        if(b.min.y>1.07 && b.max.x<-1.7) return 'wingEnd';
        if(b.min.y>1.05 && b.max.x<-1.79) return 'wing';
        if(b.max.y<.4 && w>.7) return 'carbon';
        if(x>1.8 && y<.44 && w>.61 && b.min.y>.33) return 'housing';
      }
      if(i===11) {
        if(x<0) return w<.2?'stop':'clearTail';
        if(y>.9) return 'daylight';
        if(x<1.7) return 'amber';
      }
      if(i===14) return w>.6?'redTail':y<.4?'trim':null;
      return name;
    }
  },
  rx7:{
    file:'df0c2fe', hash:'55592291649aaab4f42acd42fea053b53b310d0aeebce0f306becb3ea8ed37cd',
    fit:new T.Matrix4().makeScale(fd,1,1).setPosition(1.21-1.2094*fd,0,0),
    axles:[1.21,-1.215,.316,.548], details:rxDetails,
    parts:{0:'paint',1:'glass',2:'dark',3:'chrome',4:'redTail',5:'liner',11:'metal'},
    slot(i,b,name) {
      const {x,y,z}=b.center, w=Math.abs(z);
      if(i===0) {
        if(b.max.x<-1.6 && b.min.y>.8) return 'wing';
        if(b.min.x>1.5 && b.min.y>.58) return 'popCover';
        if(b.max.y<.28) return 'carbon';
      }
      if(i===1 && (x>1.7 || b.max.x<-1.8)) return 'lens';
      if(i===2 && (x>1.7 || b.max.x<-1.8)) return 'housing';
      if(i===3) {
        if(w>.81 && y>.8) return mirror(z);
        if(b.max.y<.4) return b.max.z-b.min.z<.25?'pipe':'engine';
      }
      if(i===4) {
        if(x>0) return w>.63?'amber':'daylight';
        if(y<.55) return w>.73?'amber':'reverse';
        if(w<.15) return 'stop';
      }
      // 座椅、方向盤、輪組由遊戲提供，留下側進氣槽和中冷器框。
      if(i===5 && x<.64) return;
      return name;
    }
  },
  evo:{
    file:'3e07cd7', hash:'526627d1ec7eff0315274f025600d7c6df18a18f6891c0615ef78987723466e1',
    fit:new T.Matrix4().set(0,0,ix,1.3-1.2868*ix, 0,1,0,0, -1.027,0,0,0, 0,0,0,1),
    axles:[1.3,-1.325,.3217,.55], details:evoDetails,
    // 原車標 132、140 不匯出。保留門內板、雨刷、後擱板及車頂內襯。
    parts:{17:'liner',19:'dark',
      21:'redTail',23:'reverse',25:'redTail',27:'amber',29:'housing',31:'dark',33:'chrome',35:'housing',
      37:'redTail',39:'reverse',41:'redTail',43:'amber',45:'housing',47:'dark',49:'chrome',51:'housing',
      53:'housing',55:'amber',57:'daylight',59:'chrome',61:'dark',63:'housing',65:'reflector',67:'bulb',
      69:'bulb',71:'projector',73:'bulb',75:'reflector',77:'housing',79:'amber',81:'daylight',83:'chrome',
      85:'dark',87:'housing',89:'reflector',91:'bulb',93:'bulb',95:'projector',97:'bulb',99:'reflector',
      113:'paint',115:'mirrorL',117:'glass',119:'dark',121:'glass',125:'glass',127:'paint',128:'dark',
      130:'paint',131:'wingEnd',134:'paint',135:'pipe',136:'dark',138:'dark',142:'glass',144:'glass',
      146:'dark',152:'liner',162:'liner',166:'liner',176:'liner',188:'dark',189:'paint',191:'paint',
      192:'dark',194:'dark',196:'dark',198:'dark',200:'paint',202:'mirrorR',204:'lens',
      212:'dark',215:'liner',266:'paint',267:'dark',269:'paint',270:'dark'},
    slot(i,b,name) {
      if(i===125 && (b.min.y<.94 || b.center.x<0 && b.min.y<1.051)) return;
      if(i===127 && b.min.x>1.5 && b.max.y<.88) return 'dark';
      if(i===130 && b.min.y>1) return 'wing';
      if(i===134 && b.max.x< -2 && b.max.y<.46) return 'carbon';
      if(i===134 && b.min.x>.85 && b.max.x<.96) return 'amber';
      if(i===138 && b.max.y<.46 && b.min.x>2) return 'metal';
      if(i===215 && b.min.y<1 && b.max.y<1.2) return;
      if(i===215 && b.min.x>.35 && b.max.x<.48) return;
      return name;
    }
  }
};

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

function collect(root,model) {
  const groups=new Map();
  function batch(name) {
    if(!groups.has(name)) groups.set(name,{p:[],n:[],f:[]});
    return groups.get(name);
  }
  for(const [i,node] of root.listNodes().entries()) {
    if(!model.parts[i]) continue;
    const matrix=model.fit.clone().multiply(new T.Matrix4().fromArray(node.getWorldMatrix()));
    const normal=new T.Matrix3().getNormalMatrix(matrix),flip=matrix.determinant()<0;
    for(const primitive of node.getMesh().listPrimitives()) {
      const pos=primitive.getAttribute('POSITION'),norm=primitive.getAttribute('NORMAL');
      const P=Array.from({length:pos.getCount()},(_,k)=>new T.Vector3().fromArray(pos.getElement(k,[])).applyMatrix4(matrix));
      const I=primitive.getIndices().getArray(), part=components(P,I);
      const seen=new Set(), offsets=new Map(), names=new Map();
      const a=new T.Vector3(),b=new T.Vector3(),v=new T.Vector3();
      for(let j=0;j<I.length;j+=3) {
        const u=I[j], t=I[j+(flip?2:1)], w=I[j+(flip?1:2)], box=part(u);
        if(!names.has(box)) names.set(box,model.slot(i,box,model.parts[i]));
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
  underbody(add,...model.axles);
  model.details(add,groups);
  return groups;
}

const box=(x,y,z,l,h,w)=>new T.BoxGeometry(l,h,w).translate(x,y,z);
const disc=(x,y,z,r,side=1)=>new T.CircleGeometry(r,32).rotateY(side*Math.PI/2).translate(x,y,z);
const rim=(x,y,z,r,t)=>new T.TorusGeometry(r,t,6,32).rotateY(Math.PI/2).translate(x,y,z);

// 內輪拱靠內側封口，中央保留懸吊、轉向及寬體的空間。
function underbody(add,xf,xr,r,z) {
  add('liner',box((xf+xr)/2,.239,0,xf-xr-.76,.045,1.46));
  add('liner',box(0,.253,0,3.63,.037,1.08));
  for(const x of [xf,xr]) for(const s of [-1,1]) {
    add('liner',new T.CircleGeometry(r+.078,32,-.24,Math.PI+.48).translate(x,r,s*z));
    add('liner',new T.CylinderGeometry(r+.067,r+.067,.206,36,1,true,-.24,Math.PI+.48)
      .rotateX(Math.PI/2).rotateZ(Math.PI/2).translate(x,r,s*(z+.10)));
  }
}

// 在原燈殼上取樣。飾條依外殼曲率繞過車角，與外板留 2 mm 間隙。
function lampSurface({p,f}) {
  return (y,z)=>{
    let best=-Infinity;
    for(let j=0;j<f.length;j+=3) {
      const a=f[j]*3,b=f[j+1]*3,c=f[j+2]*3;
      const u=p[a+1]-p[c+1],v=p[a+2]-p[c+2],s=p[b+1]-p[c+1],t=p[b+2]-p[c+2];
      const d=u*t-v*s;
      if(Math.abs(d)<1e-12) continue;
      const A=((y-p[c+1])*t-(z-p[c+2])*s)/d,B=((z-p[c+2])*u-(y-p[c+1])*v)/d;
      if(A>=0 && B>=0 && A+B<=1) best=Math.max(best,A*p[a]+B*p[b]+(1-A-B)*p[c]);
    }
    return best+.002;
  };
}

// 移除尾門徽章後沿原開孔的邊線封面。左右車殼由不同精度的頂點組成，
// 略過中線上的接縫，不讓它變成新的三角形。
function closeHatch({p,n,f}) {
  const hole=k=>p[k*3]<-2.18 && p[k*3+1]>.905 && p[k*3+1]<.98 && Math.abs(p[k*3+2])<.047;
  const edges=new Map();
  for(let i=0;i<f.length;i+=3) for(let j=0;j<3;j++) {
    const a=f[i+j],b=f[i+(j+1)%3];
    if(!hole(a) || !hole(b)) continue;
    if(Math.abs(p[a*3+2])+Math.abs(p[b*3+2])<.001) continue;
    const key=a<b?a+':'+b:b+':'+a;
    if(edges.has(key)) edges.delete(key);
    else edges.set(key,[a,b]);
  }
  const center=p.length/3;
  p.push(-2.207,.943,0);
  n.push(...new T.Vector3(-1,.32,0).normalize());
  for(const [a,b] of edges.values()) f.push(b,a,center);
}

// 車高調到最低時輪心在車身座標中向上 5 cm。只推開靠近輪胎的內襯和後輪眉，
// 保留原本的車身折線及輪拱外側寬度。
function clearTyres({p},[xf,xr,r],rearOnly=false) {
  for(let k=0;k<p.length;k+=3) {
    const x=p[k],y=p[k+1],z=Math.abs(p[k+2]);
    if(z<.60 || y<r || (rearOnly && x>0)) continue;
    const dx=x-(x>0?xf:xr),dy=y-r-.05,d=Math.hypot(dx,dy);
    if(d<.26 || d>r+.011) continue;
    const lift=(r+.011-d)*(1-T.MathUtils.smoothstep(z,.895,.93));
    p[k]+=dx*lift/d;
    p[k+1]+=dy*lift/d;
  }
}

function civicDetails(add,groups) {
  clearTyres(groups.get('dark'),cars.civic.axles);
  closeHatch(groups.get('paint'));
  // 車鼻中心的徽章孔改為連續黑格柵。前唇與側裙的底邊對準賽道套件。
  add('dark',box(2.154,.628,0,.034,.105,.144));
  for(const {p} of groups.values()) for(let k=0;k<p.length;k+=3) {
    if(Math.abs(p[k+2])<.00015) p[k+2]=0;
    if(p[k]>-1.15 && p[k+1]<.34) p[k+1]-=.041*(1-T.MathUtils.smoothstep(p[k+1],.207,.34));
  }
  const sample=lampSurface(groups.get('housing'));
  // 低處的圓霧燈保留原來的座。上方大燈在原檔只是一片單色面，補上分段的燈珠。
  for(const s of [-1,1]) {
    function strip(slot,z0,z1,y0,y1,h) {
      const points=[],idx=[];
      for(let i=0;i<=12;i++) {
        const t=i/12,z=s*T.MathUtils.lerp(z0,z1,t),y=T.MathUtils.lerp(y0,y1,t);
        for(const a of [y-h/2,y+h/2]) {
          const x=sample(a,z);
          if(!Number.isFinite(x) || x<1.55) throw Error('燈條超出外框 '+[a,z]);
          points.push(x,a,z);
        }
        const k=2*i;
        if(i) idx.push(k-2,k-1,k,k-1,k+1,k);
      }
      if(s<0) idx.reverse();
      const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(points,3)).setIndex(idx);
      g.computeVertexNormals();
      add(slot,g);
    }
    strip('daylight',.487,.64,.631,.65,.009);
    strip('daylight',.64,.777,.65,.702,.009);
    for(let k=0;k<6;k++) {
      const z=.492+k*.036,y=.659+k*.008;
      strip('projector',z,z+.031,y,y+.006,.032);
      strip('reflector',z,z+.031,y+.019,y+.025,.004);
    }
    strip('amber',.715,.781,.718,.741,.014);
  }
  for(const z of [-.106,0,.106]) {
    const r=z?.048:.039;
    add('pipe',new T.CylinderGeometry(r,r,.225,36,1,true).rotateZ(Math.PI/2).translate(-2.25,.3,z));
    add('chrome',rim(-2.362,.3,z,r,.0036));
    add('dark',disc(-2.326,.3,z,r,-1));
  }
}

function rxDetails(add) {
  for(let i=0;i<12;i++) add('housing',box(1.918,.26+i*.013,0,.006,.004,.583));
  for(const z of [.475,.569]) {
    add('chrome',rim(-2.121,.259,z,.042,.0028));
    add('dark',disc(-2.094,.259,z,.04,-1));
  }
  // 燈蓋沿用原曲面。先在掀起狀態建立燈座、反光杯及透鏡，再一起收回原位。
  const close=new T.Matrix4().makeTranslation(1.53,.71,0)
    .multiply(new T.Matrix4().makeRotationZ(-.61)).multiply(new T.Matrix4().makeTranslation(-1.53,-.71,0));
  const moving=(name,geo)=>add(name,geo.applyMatrix4(close));
  for(const s of [-1,1]) {
    const z=.604*s;
    add('dark',box(1.682,.515,z,.26,.025,.291));
    const frame=box(1.675,.689,z,.188,.144,.2);
    const p=frame.attributes.position;
    for(let i=0;i<p.count;i++) if(p.getY(i)>.7) {
      p.setY(i,.718+.244*(p.getX(i)-1.581)-.088*(Math.abs(p.getZ(i))-.604));
    }
    frame.computeVertexNormals();
    moving('popFrame',frame);
    for(const dz of [-.045,.045]) {
      moving('popFrame',rim(1.771,.706,z+dz,.042,.005));
      moving('reflector',new T.SphereGeometry(.04,24,14).scale(.39,1,1).translate(1.774,.706,z+dz));
      moving('popGlass',new T.SphereGeometry(.043,24,14).scale(.4,1,1).translate(1.776,.706,z+dz));
    }
  }
}

function evoDetails(add,groups) {
  for(const name of ['paint','dark']) clearTyres(groups.get(name),cars.evo.axles,true);
  // 中冷器水平散熱片、煞車風道、深色燈碗、排氣尾管亮邊。
  for(let i=0;i<11;i++) add('housing',box(2.091,.313+i*.0128,0,.008,.0045,.516));
  for(const s of [-1,1]) {
    add('dark',new T.CircleGeometry(1,32).scale(.048,.024,1).rotateY(Math.PI/2).translate(2.092,.334,s*.364));
    for(const [x,y,z,r] of [[-2.056,.823,.609,.055],[-2.04,.816,.721,.047],[-2.083,.765,.523,.035]]) {
      add('housing',rim(x-.001,y,s*z,r,.005));
      add('chrome',rim(x-.004,y,s*z,r*.72,.0016));
    }
  }
  add('chrome',rim(-2.219,.321,.51,.058,.003));
  add('dark',disc(-2.20,.321,.51,.055,-1));
}

await Promise.all([MeshoptDecoder.ready,MeshoptSimplifier.ready]);
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
const out=path.join(import.meta.dirname,'../docs/try');
const trim={simplify(...args) {args[5]=['Permissive'];return MeshoptSimplifier.simplify(...args);}};
function reduce(prim,name,tier) {
  weldPrimitive(prim);
  const count=prim.getIndices().getCount()/3;
  const panel=['paint','wing','wingEnd','glass','lens','redTail','trim','popCover'].includes(name);
  const dense=count>10000 && ['housing','projector'].includes(name);
  if(count<160 || tier===2 && !dense) return;
  const ratio=dense ? [.04,.09,.17][tier] : panel ? [.38,.78][tier] : [.12,.62][tier];
  const error=dense ? [.003,.0015,.0007][tier] : panel ? [.001,.0004][tier] : [.012,.0016][tier];
  simplifyPrimitive(prim,{simplifier:panel?MeshoptSimplifier:trim,lockBorder:panel,
    ratio:Math.max(80/count,ratio),error});
}

async function write(key,asset,groups,tier) {
  const doc=new Document(),scene=doc.createScene(),buf=doc.createBuffer();
  doc.getRoot().setDefaultScene(scene);
  if(asset.copyright) doc.getRoot().getAsset().copyright=asset.copyright;
  doc.getRoot().getAsset().extras={...asset.extras,modifications:
    'Realigned and remeshed with new lighting and underbody. Removed original wheels, branding and textures. See '+key+'-credits.txt.'};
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

for(const [key,model] of Object.entries(cars)) {
  if(process.argv[3] && process.argv[3]!==key) continue;
  const bytes=fs.readFileSync(path.join(process.argv[2],model.file+'.glb'));
  if(createHash('sha256').update(bytes).digest('hex')!==model.hash) throw Error('原檔不符 '+key);
  const src=(await io.readBinary(bytes)).getRoot();
  const asset=src.getAsset();
  if(!asset.extras?.license?.startsWith('CC-BY-4.0 ')) throw Error('授權不符 '+key);
  const groups=collect(src,model);
  for(const tier of [2,1,0]) await write(key,asset,groups,tier);
}
