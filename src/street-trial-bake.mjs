// node src/street-trial-bake.mjs <原始 streetfighter-motorcycle.glb>
// 來源與改作說明見 docs/try/n4-credits.txt。只讀指定模型，不使用貼圖及原車架。
import {Document,NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {weldPrimitive} from '@gltf-transform/functions';
import * as T from 'three';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';

const data=fs.readFileSync(process.argv[2]);
if(createHash('sha256').update(data).digest('hex')!=='e965faa581ee693cd8bee8439aa3d81aaefd74f6d8d236a1d65a4b3fdda67b67')
  throw Error('N4 原始檔不符');
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
const source=(await io.readBinary(data)).getRoot(),asset=source.getAsset();
if(!asset.extras?.license?.startsWith('CC-BY-4.0 ')) throw Error('原檔授權不符');
const position=i=>source.listNodes()[i].getMesh().listPrimitives()[0].getAttribute('POSITION');
const smooth=T.MathUtils.smoothstep, mix=T.MathUtils.lerp;
const V=(...xyz)=>new T.Vector3(...xyz);

// 原檔的側面輪廓向兩邊直線拉伸。取其中一側的轉角，去掉 UV 接縫的重複點。
// u 從車尾往車頭，v 從下往上。用本地座標排除原車的側傾和偏航。
function profile(i) {
  const a=position(i),points=new Map();
  for(let k=0;k<a.getCount();k++) {
    const [x,y,z]=a.getElement(k,[]);
    if(z>0) points.set(x+','+y,[.5-x,.5+y]);
  }
  return [...points.values()];
}
const tank=profile(198),tail=profile(74),panel=profile(90);
function sample(p,ids) {
  const curve=new T.CatmullRomCurve3(ids.map(i=>V(...p[i],0)));
  const pts=curve.getPoints(180);
  return u=>{
    let i=1;
    while(i<pts.length-1 && pts[i].x<u) i++;
    const a=pts[i-1],b=pts[i];
    return mix(a.y,b.y,T.MathUtils.clamp((u-a.x)/(b.x-a.x),0,1));
  };
}
const tankTop=sample(tank,[8,5,6,3,4,1,2]),tankBase=sample(tank,[7,10,9,0,2]);
const tailTop=sample(tail,[4,5,3,1,2]),tailBase=sample(tail,[4,6,8,7,0]);
const signPow=(v,p)=>Math.sign(v)*Math.pow(Math.abs(v),p);

// 截面繞 X 軸。端點收成一點並共用頂點，中心段由膝蓋、車架及後箱的寬度控制。
function loft(rows,cols,section) {
  const vertices=[],faces=[];
  for(let i=0;i<=rows;i++) {
    const u=(1-Math.cos(i*Math.PI/rows))*.5;
    const [x,base,top,w,p]=section(u);
    const end=i===0||i===rows;
    for(let j=0;j<(end?1:cols);j++) {
      const a=j*Math.PI*2/cols;
      vertices.push(x,(base+top)/2+(end?0:(top-base)*.5*signPow(Math.cos(a),p)),end?0:w*signPow(Math.sin(a),p));
    }
  }
  for(let i=1;i<rows;i++) for(let j=0;j<cols;j++) {
    const a=1+(i-1)*cols+j,b=1+(i-1)*cols+(j+1)%cols;
    if(i===1) faces.push(0,b,a);
    if(i===rows-1) faces.push(a,b,vertices.length/3-1);
    else faces.push(a,b,a+cols,b,b+cols,a+cols);
  }
  const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(vertices,3)).setIndex(faces);
  g.computeVertexNormals();
  return g;
}

function build(level) {
  const pieces=new Map(),steps=[22,42,64][level],sides=[16,28,44][level];
  const add=(name,g)=>{
    if(!pieces.has(name)) pieces.set(name,[]);
    pieces.get(name).push(g);
  };
  const box=(x,y,z,l,h,w)=>new T.BoxGeometry(l,h,w).translate(x,y,z);
  const tube=(pts,r,n=steps)=>new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(q=>V(...q))),n,r,level===2?10:6);
  const cylinder=(x,y,z,r,h,n=sides)=>new T.CylinderGeometry(r,r,h,n).translate(x,y,z);

  // 油箱最高點在加油孔附近。後下方收窄，避開膝蓋，前方止於轉向軸之前。
  const tankSection=u=>{
    const x=-.073+.455*u+.046*Math.sin(Math.PI*u);
    const t=.733+.25*tankTop(u),b=.733+.20*tankBase(u);
    const e=Math.pow(Math.max(0,Math.sin(Math.PI*u)),.235);
    const crown=.5*(b+t);
    return [x,mix(crown,b,e),mix(crown,t,e),(.151+.047*smooth(u,.04,.52))*e,.72];
  };
  add('paint',loft(steps,sides,tankSection));
  const [capX,,capY]=tankSection(.4);
  add('dark',cylinder(capX,capY-.005,0,.052,.016));
  add('alloy',cylinder(capX,capY+.003,0,.047,.006));
  add('graphite',cylinder(capX,capY+.006,0,.031,.004));
  add('alloy',box(capX-.005,capY+.009,0,.026,.002,.013));
  if(level) for(let i=0;i<6;i++) {
    const a=i*Math.PI/3;
    add('dark',cylinder(capX+.039*Math.cos(a),capY+.006, .039*Math.sin(a),.0026,.002,6));
  }

  // 原檔的兩段座墊改成尾殼及可坐的軟墊。後座上緣低於原後箱的架子。
  add('paint',loft(steps,sides,u=>{
    const x=-.859+.855*u,fade=smooth(u,.35,.57);
    const top=.707+.185*tailTop(u)-.026*fade;
    const bottom=Math.min(top-.055,.689+.083*tailBase(u)+.034*(1-fade));
    const end=Math.pow(Math.max(0,Math.sin(Math.PI*u)),.14);
    return [x,bottom,top,(.098+.06*smooth(u,.04,.63))*end,.55];
  }));
  const saddle=u=>{
    const x=-.493+.464*u,edge=Math.pow(Math.sin(u*Math.PI),.135);
    const top=.81+.046*smooth(-x,.337,.485)+.03*smooth(x,-.2,-.035);
    return [x,.766,top,(.131+.026*smooth(u,.09,.65))*edge,.56];
  };
  add('seat',loft(steps,sides,saddle));
  add('seat',loft(steps,sides,u=>[-.812+.292*u,.861,.905+.008*Math.sin(Math.PI*u),
    .093*Math.pow(Math.sin(Math.PI*u),.19),.58]));
  // 雙條導光尾燈，保留原後牌架。
  add('dark',box(-.851,.837,0,.024,.052,.135));
  for(const y of [.828,.846]) add('redTail',box(-.865,y,0,.009,.009,.116));
  add('dark',box(-.766,.792,0,.032,.042,.133));
  for(const s of [-1,1]) {
    add('dark',box(-.766,.783,s*.107,.025,.019,.131));
    add('amber',box(-.777,.783,s*.167,.013,.016,.046));
    if(level) {
      const seam=[];
      for(let j=0;j<=20;j++) {
        const u=.12+.76*j/20;
        const [x,b,t,w,p]=saddle(u);
        seam.push([x,mix(b,t,.5+.5*Math.pow(.68,p)),s*w*Math.pow(.734,p)]);
      }
      add('graphite',tube(seam,.0016));
    }
  }

  // 水箱兩側的外罩沿用 90 號件的折角。先製作底板再包上烤漆外片。
  function shroud(s,inner) {
    const shape=new T.Shape();
    for(const [j,k] of [3,4,1,2,0,5,6].entries()) {
      const [u,v]=panel[k];
      const x=.098+.294*u,y=.635+.136*v;
      if(j===0) shape.moveTo(x,y); else shape.lineTo(x,y);
    }
    shape.closePath();
    const g=new T.ExtrudeGeometry(shape,{depth:inner?.031:.014,bevelThickness:.004,bevelSize:inner?.012:.005,bevelSegments:level+1});
    g.translate(0,0,inner?.152:.187);
    if(s<0) {
      g.scale(1,1,-1);
      const index=[];
      for(let i=0;i<g.attributes.position.count;i+=3) index.push(i,i+2,i+1);
      g.setIndex(index);
    }
    add(inner?'graphite':'paint',g);
  }
  for(const s of [-1,1]) {
    // 連到雙翼樑與水箱。車架原本的斜撐也要接回尾殼底面。
    add('dark',box(.263,.717,.145*s,.22,.074,.047));
    add('graphite',tube([[-.5,.70,s*.1],[-.466,.735,s*.1],[-.403,.757,s*.108]],.012,10));
    add('graphite',tube([[-.2,.58,s*.12],[-.182,.652,s*.111],[-.144,.704,s*.1]],.011,10));
    shroud(s,true);shroud(s,false);
    for(let i=0;i<3;i++) {
      const fin=new T.BoxGeometry(.014,.065,.007).rotateZ(-.38);
      add('dark',fin.translate(.224+i*.032,.704,s*.206));
    }
    if(level) for(const x of [.155,.342]) {
      add('alloy',new T.CylinderGeometry(.006,.006,.005,8).rotateX(Math.PI/2).translate(x,.694,s*.206));
    }
  }

  // 只接四合一管的最後一段。用原檔消音筒的局部軸、截面及頂點，套回右側接頭。
  const a=V(-.40,.42,.19),d=V(-.39,.135,.026),axis=d.clone().normalize();
  const q=new T.Quaternion().setFromUnitVectors(V(0,1,0),axis);
  const along=(g,t)=>g.applyQuaternion(q).translate(...a.clone().addScaledVector(d,t));
  const can=source.listNodes()[80].getMesh().listPrimitives()[0];
  const P=position(80),N=can.getAttribute('NORMAL'),p=[],n=[];
  const y0=P.getMin([])[1],scale=d.length()/(P.getMax([])[1]-y0);
  for(let i=0;i<P.getCount();i++) {
    const [x,y,z]=P.getElement(i,[]);
    p.push(x*.00090,(y-y0)*scale,z*.00081);
    n.push(...V(...N.getElement(i,[])).divide(V(.00090,scale,.00081)).normalize());
  }
  const shell=new T.BufferGeometry().setIndex(Array.from(can.getIndices().getArray()))
    .setAttribute('position',new T.Float32BufferAttribute(p,3)).setAttribute('normal',new T.Float32BufferAttribute(n,3));
  add('alloy',along(shell,0));
  for(const t of [.025,.92]) add('graphite',along(new T.CylinderGeometry(.057,.057,.024,sides).scale(1,1,.91),t));
  add('graphite',along(new T.CylinderGeometry(.039,.055,.047,sides),1.055));
  add('alloy',along(new T.CylinderGeometry(.031,.031,.026,sides),1.13));
  add('dark',along(new T.CircleGeometry(.027,sides).rotateX(-Math.PI/2),1.163));
  add('graphite',tube([[-.636,.796,.066],[-.648,.725,.124],[-.656,.632,.163],[-.68,.555,.211]],.009));
  add('graphite',along(new T.CylinderGeometry(.058,.058,.02,sides).scale(1,1,.92),.72));
  return pieces;
}

for(const level of [2,1,0]) {
  const doc=new Document(),scene=doc.createScene(),buf=doc.createBuffer();
  doc.getRoot().setDefaultScene(scene);
  doc.getRoot().getAsset().extras={...asset.extras,modifications:'Reshaped tank, cowl, side covers and exhaust for N4. See n4-credits.txt.'};
  const attr=(type,array)=>doc.createAccessor().setType(type).setArray(array).setBuffer(buf);
  let total=0;
  for(const [name,pieces] of build(level)) {
    const p=[],n=[],indices=[];
    for(const g of pieces) {
      const offset=p.length/3;
      p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array);
      if(g.index) for(const k of g.index.array) indices.push(offset+k);
      else for(let i=0;i<g.attributes.position.count;i++) indices.push(offset+i);
    }
    const prim=doc.createPrimitive().setAttribute('POSITION',attr('VEC3',new Float32Array(p)))
      .setAttribute('NORMAL',attr('VEC3',new Float32Array(n)))
      .setIndices(attr('SCALAR',new Uint16Array(indices)));
    weldPrimitive(prim);
    total+=prim.getIndices().getCount()/3;
    scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(prim)));
  }
  const file='n4'+['-normal','-high',''][level]+'.glb';
  await io.write(path.join(import.meta.dirname,'../docs/try',file),doc);
  console.log(file,total);
}
