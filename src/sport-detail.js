// 依實車模型取樣車頭與車尾的深度。只在開啟超高畫質時建立，曲面配件做好就放掉。
import * as THREE from 'three';
import { rimMerge } from './parts.js';
import { nightU } from './masks.js';
import { carPanorama, carContact } from './car-detail.js';

export function sportDepth(geometry) {
  // 5 mm 網格，只取右半部（車身對稱）。用三角形內插，避免大燈轉角浮空。
  const W=228, H=214, data=new Float32Array(W*H*2);
  const p=geometry.attributes.position, I=geometry.index?.array;
  for(let i=0;i<(I?.length ?? p.count);i+=3) {
    const a=I?I[i]:i, b=I?I[i+1]:i+1, c=I?I[i+2]:i+2;
    const x=p.getX(a), dx=p.getX(b)-x, ex=p.getX(c)-x;
    if(Math.abs(x)<1.36) continue;
    const z=p.getZ(a)*200, y=p.getY(a)*200, zb=p.getZ(b)*200, yb=p.getY(b)*200, zc=p.getZ(c)*200, yc=p.getY(c)*200;
    const dz=zb-z, dy=yb-y, ez=zc-z, ey=yc-y, det=dz*ey-ez*dy;
    if (Math.abs(det)<1e-7) continue;
    const z0=Math.max(0,Math.ceil(Math.min(z,zb,zc))),z1=Math.min(W-1,Math.max(z,zb,zc));
    const y0=Math.max(0,Math.ceil(Math.min(y,yb,yc))),y1=Math.min(H-1,Math.max(y,yb,yc));
    for(let j=y0;j<=y1;j++) for(let k=z0;k<=z1;k++) {
      const u=((k-z)*ey-(j-y)*ez)/det, v=((j-y)*dz-(k-z)*dy)/det;
      if(u<-.00001||v<-.00001||u+v>1.00001) continue;
      const idx=(x<0?W*H:0)+j*W+k;
      data[idx]=Math.max(data[idx],Math.abs(x+u*dx+v*ex));
    }
  }
  return (end,z,y)=>{
    const u=Math.abs(z)*200, v=y*200, j=Math.floor(v),k=Math.floor(u);
    const i=(end<0?W*H:0)+j*W+k;
    const a=THREE.MathUtils.lerp(data[i],data[i+1],u-k);
    const b=THREE.MathUtils.lerp(data[i+W],data[i+W+1],u-k);
    return end*THREE.MathUtils.lerp(a,b,v-j);
  };
}

// 零件依材質合併。只在玩家車庫和自己駕駛的車上使用。
export function sportDetail(car,key) {
  const {paint,glass,mats,body}=car;
  const group=new THREE.Group();
  group.name=key+'-ultra';
  body.add(group);
  const map=paint.envMap || carPanorama(), saved=[];
  const own=!paint.envMap;
  const shadow=own?carContact(car):null;
  const finish=car.setFinish;
  if(own) {
    for(const [m,intensity] of [[paint,1.28],[glass,1.42],[mats.alu,1.9],[mats.chrome,3],[mats.rotor,1.7]]) {
      saved.push([m,m.envMap,m.envMapIntensity]);
      m.envMap=map; m.envMapIntensity=intensity; m.needsUpdate=true;
    }
    car.setFinish=(kind='stock')=>{
      finish(kind);
      if(kind==='stock') Object.assign(paint,{roughness:.215,clearcoatRoughness:.055,metalness:.38});
    };
    car.setFinish(paint.userData.finish);
  }
  const batches=new Map();
  function mat(color,metalness,roughness,glow) {
    const m=new THREE.MeshStandardMaterial({color,metalness,roughness,side:THREE.DoubleSide,envMap:map});
    if(glow) {
      m.onBeforeCompile=sh=>{
        sh.uniforms.uNight=nightU(paint);
        sh.fragmentShader='uniform float uNight;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uNight * vec3('+glow+');');
      };
      m.customProgramCacheKey=()=>'sport'+glow;
    }
    return m;
  }
  const dark=mat(0x090b0e,.09,.66), satin=mat(0x343a42,.52,.32), chrome=mat(0xc0c7d0,.84,.18);
  const led=mat(0xe6f4ff,.2,.19,'2.7,2.85,3.0'), red=mat(0xe91520,.25,.23,'1.68,0.016,0.009');
  const glassBlue=mat(0x28384c,.52,.105,'1.13,1.25,1.43'), ruby=mat(0x70040d,.31,.2,'0.41,0.01,0.003');
  const V=(x,y,z)=>new THREE.Vector3(x,y,z);
  const add=(m,g)=>{
    if(!batches.has(m)) batches.set(m,[]);
    batches.get(m).push(g);
  };
  const box=(m,x,y,z,l,h,w)=>add(m,new THREE.BoxGeometry(l,h,w).translate(x,y,z));
  const line=(m,path,r,n=16)=>{
    const points=Array.from({length:n+1},(_,i)=>path(i/n));
    add(m,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),n,r,6));
  };
  function panel(m,fn,n=16,k=2) {
    const g=new THREE.PlaneGeometry(1,1,n,k), pos=g.attributes.position;
    for(let j=0;j<=k;j++) for(let i=0;i<=n;i++) {
      const p=fn(i/n,j/k);
      pos.setXYZ(j*(n+1)+i,p.x,p.y,p.z);
    }
    g.computeVertexNormals();
    add(m,g);
  }
  const tau=2*Math.PI;
  // 隨車頭曲率收邊，燈芯和外緣以實際毫米錯開。
  function projector(at,z,y,rz,ry) {
    for(const [m,a,b,d,h] of [[dark,1,0,.01,.009],[chrome,.91,.79,.014,.021],
      [satin,.79,.6,.021,.014],[glassBlue,.6,.28,.014,.025],[led,.28,0,.025,.027]]) {
      panel(m,(u,v)=>at(z+rz*(a+(b-a)*v)*Math.cos(u*tau),y+ry*(a+(b-a)*v)*Math.sin(u*tau),d+(h-d)*v),24,2);
    }
  }
  function mesh(at,z,y,n,k,r) {
    // 錯列六角網，兩條共用邊只畫一次。
    for(let j=0;j<k;j++) for(let i=0;i<n;i++) {
      const u=z+(i+.5*(j%2))*1.732*r, v=y+j*1.5*r;
      panel(satin,(t,h)=>{
        const a=(t+.5)*Math.PI/3, rad=r-h*.0025;
        return at(u+Math.cos(a)*rad,v+Math.sin(a)*rad,.012+h*.002);
      },6,1);
    }
  }
  function label(text,x,y,w,h) {
    const c=document.createElement('canvas'); c.width=512;c.height=160;
    const g=c.getContext('2d');
    g.fillStyle='#14191e';g.fillRect(0,0,512,160);
    g.strokeStyle='#88919b';g.lineWidth=6;g.strokeRect(6,6,500,148);
    g.fillStyle='#eceff0';g.font='bold 96px sans-serif';g.textAlign='center';g.fillText(text,256,114,422);
    const m=mat(0xffffff,.1,.44);
    m.map=new THREE.CanvasTexture(c); m.map.colorSpace=THREE.SRGBColorSpace;
    const plate=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m);
    plate.rotation.y=-Math.PI/2; plate.position.set(x,y,0); group.add(plate);
    box(dark,x+.018,y,0,.033,h+.018,w+.022);
    for(const s of [-1,1]) box(chrome,x-.003,y,s*w*.462,.006,.009,.009);
  }
  const depth=sportDepth(body.getObjectByName('paint').geometry);
  const surface=(s,e)=>(z,y,d)=>V(depth(e,z,y)+e*d,y,s*z);
  const nose=surface(1,1),tail=surface(1,-1);
  if(key==='chiron') {
    // 馬蹄拱門的截面由上往下收窄，下緣另有一道霧銀飾條。
    for(const s of [-1,1]) {
      const front=surface(s,1);
      line(chrome,t=>front(.165*Math.cos(t*Math.PI/2),.47+.199*Math.sin(t*Math.PI/2),.009),.009,28);
      line(chrome,t=>front(.165-.016*t,.47-.27*t,.009),.009);
      line(chrome,t=>front(.149*t,.2,.012),.009);
      for(let j=0;j<4;j++) {
        const z=.657+.063*j,y=.624-j*.004;
        panel(dark,(t,v)=>front(z+(t-.5)*.064,y+(v-.5)*.066,.008),6,4);
        projector(front,z,y,.029,.025);
        line(led,t=>front(z+(t-.5)*.052,y+.026,.018),.0037,6);
      }
      for(let j=0;j<3;j++) {
        const y=.288+j*.04;
        panel(satin,(t,v)=>front(.397+.438*t,y+.009*v,.009+.013*v),32);
        line(chrome,t=>front(.397+.438*t,y+.009,.022),.0023,24);
      }
      line(chrome,t=>front(.37+.475*t,.249+.008*Math.cos(t*6),.014),.0048,28);
    }
    for(let j=0;j<10;j++) {
      const y=.239+.04*j, w=y<.47?.126:.129*Math.sqrt(1-((y-.47)/.192)**2);
      line(satin,t=>nose((2*t-1)*w,y,.01),.0038,16);
    }
    // 尾燈槽有凹陷，橫跨槽口的燈條依上緣取樣，保留平滑弧度。
    const bar=(z,v,d)=>V(depth(-1,z,.64)-d,.545+.036*(z/.8)**2+v,z);
    panel(dark,(t,v)=>bar(1.66*t-.83,-.059+.145*v,.009),96,4);
    for(const [m,y,r] of [[chrome,-.021,.003],[ruby,0,.014],[red,.005,.008]]) {
      line(m,t=>bar(1.64*t-.82,y,.023),r,88);
    }
    mesh((z,y,d)=>bar(z,y,d),-.72,.034,42,2,.02);
    label('BEAU 16',-2.247,.406,.505,.144);
  }
  if(key==='jesko') {
    for(const s of [-1,1]) {
      const front=surface(s,1),rear=surface(s,-1);
      // 斜置的淚滴燈，沿葉子板向上延伸。
      const eye=(t,v,d)=>front(.81+.093*t+(.022+.023*Math.sin(Math.PI*t))*v,.515+t*.181-v*.009,d);
      panel(dark,(t,v)=>eye(t,2*v-1,.009),28,6);
      for(const v of [-1,1]) line(led,t=>eye(t,v,.013),.0044,26);
      for(const t of [.21,.48,.75]) projector(front,.81+.093*t,.515+t*.181,.024,.022);
      for(let j=0;j<3;j++) {
        const y=.162+.041*j;
        panel(satin,(t,v)=>front(.08+.74*t,y+.024*t+.009*v,.012+.02*v),34);
      }
      for(let j=0;j<4;j++) line(satin,t=>front(.873+j*.011,.293+.17*t,.009),.0036);
      const strip=(t,v)=>rear(.51+.401*t,.729+.067*t**1.4+.021*v,.018);
      panel(ruby,(t,v)=>strip(t,2*v-1),36,5);
      for(const v of [-.7,.7]) line(red,t=>strip(t,v),.005,32);
      for(let j=0;j<14;j++) line(red,t=>strip((j+.5)/14,1.36*t-.68),.0028,3);
      mesh(rear,.216,.475,11,5,.024);
    }
    label('BEAU 9',-2.255,.49,.344,.103);
  }
  if(key==='sp3') {
    // 藏在眼皮下的燈具、橫向導流葉片和中央網格。
    for(const s of [-1,1]) {
      const front=surface(s,1);
      for(const z of [.901,.944]) projector(front,z,.602,.021,.031);
      line(led,t=>front(.876+.084*t,.622+.022*Math.sin(t*Math.PI),.018),.005,18);
      line(led,t=>front(.739+.199*t,.502-.024*Math.sin(t*2.5),.012),.005,22);
      for(let j=0;j<5;j++) {
        const y=.262+j*.036;
        panel(satin,(t,v)=>front(.74+t*.216,y+.029*t+.008*v,.011+.014*v),24);
      }
      for(let j=0;j<7;j++) {
        const z=.683+.019*j,y=.652+.019*j;
        line(satin,t=>front(z+.03*t,y-.022*t,.014),.004,5);
      }
      for(let j=0;j<3;j++) box(satin,-2.291,.657,s*(.128+j*.046),.006,.051,.005);
      for(let j=0;j<5;j++) box(led,-2.284,.646,s*(.356+j*.025),.012,.028,.012);
    }
    mesh(nose,-.57,.207,30,6,.022);
    // 上層尾燈的光導和橫鰭下方擴散器的縱肋。
    line(red,t=>tail(1.34*t-.67,.908,.022),.007,68);
    for(let j=-4;j<=4;j++) {
      const z=.14*j;
      panel(satin,(t,v)=>tail(z+v*.014,.33+.177*t,.018+.009*v),10);
    }
  }
  if(key==='gc8') {
    const rearDepth=sportDepth(body.getObjectByName('bk:body:tail').geometry);
    const pink=mat(0xe95d83,.28,.24);
    for (const side of [-1,1]) {
      // 尾燈的紅白分層與反光柵格沿原本的燈罩繞向車側。
      const rear=(z,y,d)=>V(rearDepth(-1,z,y)-d,y,side*z);
      for(let i=0;i<3;i++) line(i===1?red:ruby,t=>rear(.461+.258*t,.724+i*.028,.006),.004,26);
      for(let i=0;i<20;i++) line(chrome,t=>rear(.466+i*.012,.653+t*.036,.004),.0013,4);
      // 拉力霧燈蓋的固定扣和底部進風槽。
      for(const z of [.406,.548]) for(const y of [.331,.426]) {
        const p=surface(side,1)(z,y,.005);
        add(chrome,new THREE.CylinderGeometry(.005,.005,.009,8).rotateZ(Math.PI/2).translate(p.x,p.y,p.z));
      }
      for(let j=0;j<3;j++) line(satin,t=>surface(side,1)(.408+.138*t,.348+.013*j,.006),.003,14);
      // 加深水箱開口，兩邊各有橫向鰭片。
      for(let j=0;j<7;j++) box(satin,2.139,.324+.018*j,side*.247,.012,.006,.125);
    }
    // 橢圓色塊與金屬鑲邊，無品牌圖樣。
    add(pink,new THREE.SphereGeometry(.03,20,12).scale(.37,.91,1.35).translate(2.074,.664,0));
    add(chrome,new THREE.TorusGeometry(.03,.003,6,36).rotateY(Math.PI/2).scale(1,.93,1.35).translate(2.075,.664,0));
    for(const s of [-1,1]) line(satin,t=>V(2.066-.065*t*t,.718,s*.29*t),.005);
    for(let j=0;j<3;j++) {
      const r=.047+j*.002;
      add(j===1?satin:chrome,new THREE.TorusGeometry(r,.003,8,48).rotateY(Math.PI/2).translate(-2.2-j*.008,.255,-.4));
    }
    // 加長下巴，沿原保桿斜收。
    panel(dark,(t,v)=>{const z=(t-.5)*1.4;return V(2.18-.3*z*z-.13*v,.201+.034*v,z);},48);
    line(satin,t=>{const z=(t-.5)*1.4;return V(2.18-.3*z*z,.201,z);},.009,48);
  }
  if(key==='gtr') {
    for(const s of [-1,1]) {
      // 四顆尾燈各自有一圈發光導光柱和內側透鏡分隔。
      for(const [z,y,r] of [[.636,.795,.101],[.442,.779,.079]]) {
        const at=(t,f,h)=>{
          const u=z+r*f*Math.cos(t*tau);
          return V(-2.27+u*u/14-h,y+r*f*Math.sin(t*tau),s*u);
        };
        line(ruby,t=>at(t,.87,.009),.006,48);
        line(red,t=>at(t,.74,.011),.0045,48);
        for(let j=0;j<24;j++) panel(red,(u,v)=>at((j+.57*u)/24,.58+.109*v,.012),3,1);
      }
      // 導風口的水平百葉與外側固定片。
      for(let j=0;j<4;j++) {
        const y=.295+j*.029;
        line(satin,t=>{const z=.45+.239*t;return V(2.315-z*z/12,y,s*z);},.004);
      }
      for(let j=0;j<3;j++) box(chrome,2.286,.304+j*.056,s*.363,.018,.008,.012);
      const side=surface(s,-1);
      line(satin,t=>side(.46+.274*t,.32+.04*t,.01),.009);
      line(red,t=>side(.482+.174*t,.325+.024*t,.019),.004);
    }
    const burn=mat(0x494897,.72,.23);
    for(const [i,m] of [satin,burn,chrome].entries()) {
      add(m,new THREE.TorusGeometry(.05,.004,8,48).rotateY(Math.PI/2).scale(1,.92,1.6).translate(-2.318-i*.01,.215,-.437));
    }
  }
  for (const [m,g] of batches) group.add(new THREE.Mesh(rimMerge(g),m));
  return look=>{
    if(shadow) look?.forgetCarPart(shadow);
    for (const obj of [group,shadow]) if(obj) {
      obj.removeFromParent();
      obj.traverse(o=>{
        if(!o.isMesh) return;
        o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose();
      });
    }
    for(const [m,envMap,envMapIntensity] of saved) {
      Object.assign(m,{envMap,envMapIntensity}); m.needsUpdate=true;
    }
    if(own) {
      car.setFinish=finish; finish(paint.userData.finish);
      map.dispose();
    }
  };
}
