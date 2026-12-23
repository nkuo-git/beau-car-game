// AV12 超高畫質。以公尺為單位，沿著原車的折線配置燈座、網格和導流片。
import * as THREE from 'three';
import { rimCyl, rimMerge } from './parts.js';
import { carPanorama, carContact } from './car-detail.js';

export function detailAV12(car) {
  const {paint, glass, mats} = car;
  const body = new THREE.Group();
  body.name = 'av12-ultra';
  car.body.add(body);
  const map = carPanorama();
  const shadow = carContact(car);
  const originals = [paint,glass,mats.chrome,mats.alu,mats.rotor].map(m=>[m,m.envMap,m.envMapIntensity]);
  const glassColor = glass.color.clone();
  const caliperCoat = mats.caliper.clearcoat;
  const {clearcoat,clearcoatRoughness,roughness} = mats.carbon;
  for (const m of [paint,glass,mats.chrome,mats.alu,mats.rotor]) m.envMap = map;
  paint.envMapIntensity = 1.45;
  glass.envMapIntensity = 1.25;
  glass.color.setHex(0x162533);
  mats.chrome.envMapIntensity = 3.2;
  mats.rotor.envMapIntensity = 2;
  mats.caliper.clearcoat = 1;
  mats.carbon.clearcoat = .28;
  mats.carbon.clearcoatRoughness = .38;
  mats.carbon.roughness = .48;
  const finish = car.setFinish;
  car.setFinish = (kind='stock') => {
    finish(kind);
    if (kind === 'stock') {
      paint.metalness = .55;
      paint.roughness = .205;
      paint.clearcoatRoughness = .05;
    }
  };
  car.setFinish(paint.userData.finish);

  const dark=[], alloy=[], mesh=[], led=[], red=[], lens=[];
  const vec = (x,y,z) => new THREE.Vector3(x,y,z);
  // 斷面取自車身模型，沿著 z 插值。車尾燈在外側往前繞過後葉子板。
  function section(z,start,xs) {
    const t = THREE.MathUtils.clamp((Math.abs(z)-start)/.05,0,xs.length-1);
    const i = Math.min(Math.floor(t),xs.length-2);
    return THREE.MathUtils.lerp(xs[i],xs[i+1],t-i);
  }
  const front = (z,y,h) => vec(section(z,.45,[2.285,2.269,2.25,2.228,2.199,2.164,2.12,2.065,1.997,1.915])+h,y,z);
  function rear(z,y,h) {
    const low=section(z,.35,[-2.294,-2.294,-2.292,-2.29,-2.285,-2.271,-2.25,-2.216,-2.17,-2.11]);
    const high=section(z,.35,[-2.31,-2.31,-2.308,-2.307,-2.306,-2.302,-2.294,-2.273,-2.232,-2.16]);
    return vec(THREE.MathUtils.lerp(low,high,THREE.MathUtils.smoothstep(y,.45,.66))-h,y,z);
  }
  function tail(z,y,h) {
    const mid = section(z,.3,[-2.387,-2.386,-2.385,-2.384,-2.382,-2.379,-2.372,-2.358,-2.333,-2.291,-2.227,-2.131,-2.002]);
    const slope = section(z,.5,[.25,.32,.4,.48,.58,.66,.88,1.2,1.65]);
    return vec(mid+(y-.84)*slope-h,y,z);
  }
  // 依實際曲面分段，避免長燈條或導流片陷進鈑件。
  function line(group,path,r,steps=16) {
    const pts = Array.from({length:steps+1},(_,i)=>path(i/steps));
    group.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),steps,r,8));
  }
  function strip(group,lower,upper,n=24) {
    const geo = new THREE.PlaneGeometry(1,1,n,1);
    const p = geo.attributes.position;
    for(let i=0;i<=n;i++) {
      const a=lower(i/n), b=upper(i/n);
      p.setXYZ(i,a.x,a.y,a.z);
      p.setXYZ(i+n+1,b.x,b.y,b.z);
    }
    geo.computeVertexNormals();
    group.push(geo);
  }
  // 每個六角孔有立體金屬邊，前後各兩片。
  function honeycomb(surface,side,z0,y0,cols,rows) {
    const radius=.021;
    for(let j=0;j<rows;j++) for(let i=0;i<cols;i++) {
      const z=z0+(i+.5*(j%2))*radius*Math.sqrt(3), y=y0+j*radius*1.5;
      const ring=new THREE.TorusGeometry(radius,.00155,4,6);
      ring.rotateZ(Math.PI/6);
      const pos=ring.attributes.position;
      for(let k=0;k<pos.count;k++) {
        const v=surface(side*(z+pos.getX(k)),y+pos.getY(k),.019+pos.getZ(k));
        pos.setXYZ(k,v.x,v.y,v.z);
      }
      ring.computeVertexNormals();
      mesh.push(ring);
    }
  }

  // 從原始車殼以 13 × 5 條射線量得的燈罩深度，避免每次選車重新測量。
  const depth=[
    [2.1294,2.1358,2.1233,2.1001,2.0675,2.0309,1.9946,1.9582,1.9219,1.8858,1.8492,1.8127,1.7763],
    [2.1136,2.1096,2.0941,2.0713,2.0405,2.0049,1.9673,1.9309,1.8957,1.8616,1.8281,1.7958,1.7631],
    [2.0972,2.0787,2.0587,2.0352,2.0057,1.9743,1.9393,1.9034,1.8693,1.8377,1.8074,1.7784,1.7506],
    [2.0808,2.0462,2.0145,1.9861,1.9602,1.932,1.9053,1.8751,1.8432,1.8136,1.7865,1.7614,1.7414],
    [2.0641,2.0134,1.9654,1.9243,1.8925,1.8721,1.8581,1.8378,1.8156,1.7887,1.7653,1.7458,1.7349]
  ];
  // 前格柵沿車鼻向兩側後掠。
  for(let i=0;i<4;i++) {
    const y=.225+i*.053;
    line(mesh,t=>{
      const z=(t-.5)*.84;
      return vec(2.37-.36*z*z,y,z);
    },.006,32);
  }
  // 後車牌與固定螺絲。
  const plate=document.createElement('canvas');
  plate.width=768; plate.height=224;
  const ctx=plate.getContext('2d');
  ctx.fillStyle='#111419'; ctx.fillRect(0,0,768,224);
  ctx.strokeStyle='#969da3'; ctx.lineWidth=6; ctx.strokeRect(9,9,750,206);
  ctx.fillStyle='#f5f4ea'; ctx.font='bold 140px sans-serif'; ctx.textAlign='center';
  ctx.fillText('BEAU 12',384,165,640);
  const tex=new THREE.CanvasTexture(plate);
  tex.colorSpace=THREE.SRGBColorSpace;
  tex.anisotropy=8;
  const tag=new THREE.Mesh(new THREE.PlaneGeometry(.48,.14),new THREE.MeshStandardMaterial({map:tex}));
  tag.rotation.y=-Math.PI/2;
  tag.position.set(-2.333,.611,0);
  body.add(tag);
  dark.push(new THREE.BoxGeometry(.034,.15,.49).translate(-2.314,.611,0));
  for(const s of [-1,1]) {
    alloy.push(new THREE.CylinderGeometry(.006,.006,.005,6).rotateZ(Math.PI/2).translate(-2.335,.61,s*.216));
    // 車頭燈殼、鍍鉻框、分叉日行燈與透鏡。
    const head = (t,u,h) => {
      const z=.555+.31*t;
      const y=.588+.052*t+u*(.019+.058*Math.sin(Math.PI*t)+.023*t);
      const i=Math.min(11,Math.floor(t*12)), j=Math.min(3,Math.floor(u*4));
      const row=k=>THREE.MathUtils.lerp(depth[k][i],depth[k][i+1],t*12-i);
      const x=THREE.MathUtils.lerp(row(j),row(j+1),u*4-j);
      return vec(x+h-.019,y,s*z);
    };
    for(let k=0;k<10;k++) strip(dark,t=>head(t,k/10,.026),t=>head(t,(k+1)/10,.026));
    for(const u of [0,1]) line(alloy,t=>head(t,u,.032),.003);
    for(const t of [0,1]) line(dark,u=>head(t,u,.028),.006);
    line(led,t=>head(.035+.90*t,.71,.042),.006);
    line(led,t=>head(.54-.18*t,.71-.56*t,.042),.005);
    line(led,t=>head(.54+.23*t,.71-.54*t,.042),.005);
    const center=head(.45,.36,.051);
    for(const [r,w,group] of [[.033,.004,alloy],[.024,.002,led]]) {
      group.push(new THREE.TorusGeometry(r,w,8,48).rotateY(Math.PI/2-s*.48).translate(...center.toArray()));
    }
    lens.push(new THREE.SphereGeometry(.024,24,16).scale(.65,1,1).translate(...center.toArray()));
    // 透鏡內側的散熱環，外側日行燈下方的分段反光片。
    for(let j=0;j<8;j++) {
      const a=.58+j*.043;
      strip(mesh,t=>head(a+.028*t,.21,.035),t=>head(a+.028*t,.41,.035),4);
    }
    line(led,t=>head(.61+.31*t,.49,.038),.0035,12);
    for(const [r,h] of [[.017,.005],[.01,.009]]) {
      alloy.push(new THREE.TorusGeometry(r,.0018,6,32).rotateY(Math.PI/2-s*.48)
        .translate(center.x+h,center.y,center.z+s*h*.48));
    }
    // 前保桿兩側的斜刀和車尾散熱網。
    honeycomb(front,s,.485,.26,10,5);
    honeycomb(rear,s,.4,.496,9,7);
    strip(dark,t=>front(s*(.45+.4*t),.393-.186*t,.041),t=>front(s*(.45+.4*t),.434-.188*t,.041));
    line(alloy,t=>front(s*(.45+.4*t),.434-.188*t,.042),.003);
    line(dark,t=>front(s*(.64+.21*t),.337+.06*t,.045),.015);
    strip(dark,t=>tail(s*(.32+.55*t),.794+.006*t,.016),t=>tail(s*(.32+.55*t),.89,.016));
    for(const z of [.43,.6,.77]) {
      for(const sign of [-1,1]) line(red,t=>tail(s*(z-.073*t),.842+sign*.030*t,.032),.007);
      line(red,t=>tail(s*(z+.079*t),.842,.032),.007);
    }
    line(alloy,t=>tail(s*(.34+.51*t),.888,.023),.0025);
    // 尾燈的獨立燈腔和燈條下的排熱槽。
    for(const z of [.51,.68]) line(mesh,t=>tail(s*(z+.025*t),.802+.079*t,.024),.0028);
    for(let j=0;j<3;j++) {
      const y=.733+.016*j;
      strip(mesh,t=>rear(s*(.39+.32*t),y,.013),t=>rear(s*(.39+.32*t),y+.006,.029));
    }
    for(let j=0;j<9;j++) {
      const z=.37+j*.047;
      line(alloy,t=>tail(s*(z+.018*t),.803,.027),.0016,3);
    }
    // 中央格柵直柵與前分流器下緣。
    for(let j=0;j<7;j++) {
      const z=.031+j*.058;
      line(mesh,t=>vec(2.366-.36*z*z,.199+.18*t,s*z),.003,4);
    }
  }
  // 側面進氣口的後壁在 0.84 公尺，兩片導流板伸到 0.965 公尺。
  for (const s of [-1,1]) {
    for (let j=0;j<15;j++) {
      const y=.314+j*.035;
      const left=Math.max(-1.035,-1.046+.62*Math.max(0,y-.60));
      const right=-.45-(y-.31)*.70;
      for(let x=left+.02*(j%2);x<right;x+=.04) {
        mesh.push(new THREE.TorusGeometry(.023,.00165,4,6)
          .rotateZ(Math.PI/6).translate(x,y,s*.849));
      }
    }
    for(const [xb,xt,yt] of [[-.55,-.915,.82],[-.70,-.995,.705]]) {
      const edge=t=>vec(xb+(xt-xb)*t,.30+(yt-.30)*t,s*.967);
      line(dark,edge,.013);
      line(mesh,t=>edge(t).add(vec(.007,0,s*.009)),.0035);
      for(const t of [.065,.94]) {
        const p=edge(t);
        alloy.push(rimCyl(.004,.004,.004,8,p.z+s*.012,p.x,p.y));
      }
    }
    // 兩側下緣的折角裙板和後輪前的小翼片。
    const sill = new THREE.Shape();
    sill.moveTo(-1.116,.124);
    sill.lineTo(.757,.124);
    sill.lineTo(.67,.16);
    sill.lineTo(-.72,.165);
    sill.lineTo(-1.10,.246);
    sill.closePath();
    dark.push(new THREE.ExtrudeGeometry(sill,{depth:.049,bevelSize:.003,bevelThickness:.003,bevelSegments:3})
      .translate(0,0,s*.944-.0245));
    line(mesh,t=>vec(.67-1.39*t,.16+.005*t,s*.972),.003);
    // 車尾：擴散器沿著底板由低往高，兩側有縱向導片與紅色反光條。
    for(const z of [.29,.43,.67]) {
      const shape=new THREE.Shape();
      shape.moveTo(-1.98,.136); shape.lineTo(-2.417,.323);
      shape.lineTo(-2.439,.197); shape.lineTo(-2.32,.153);
      shape.closePath();
      dark.push(new THREE.ExtrudeGeometry(shape,{depth:.014,bevelThickness:.002,bevelSize:.003,bevelSegments:2})
        .translate(0,0,s*z-.007));
    }
    dark.push(new THREE.BoxGeometry(.184,.056,.436).translate(-2.319,.353,s*.544));
    line(dark,t=>vec(-2.411,.356,s*(.39+.24*t)),.014);
    line(red,t=>vec(-2.426,.357,s*(.41+.21*t)),.006);
    // 前下巴沿著車鼻延伸，與原廠黃線錯開。
    const lip=(t,h)=>vec(2.409-.16*t*t-.305*t**5,h,s*.867*t);
    strip(dark,t=>lip(t,.116),t=>lip(t,.148));
    strip(mesh,t=>lip(t,.149),t=>lip(t,.149).add(vec(-.14,0,0)));
    line(dark,t=>lip(t,.148),.005);
    for(const t of [.16,.52,.82]) {
      const p=lip(t,.132);
      alloy.push(new THREE.CylinderGeometry(.004,.004,.006,8).rotateZ(Math.PI/2).translate(p.x,p.y,p.z));
    }
  }
  // 引擎蓋的三層煙燻百葉，兩側收低，後緣翹起。
  for (let i=0;i<3;i++) {
    const blade=(t,u)=>{
      const z=(2*t-1)*(.39+.035*u);
      return vec(-.86-.2*i-.17*u,1.09-.025*i-.012*u-.055*z*z,z);
    };
    strip(lens,t=>blade(t,0),t=>blade(t,1));
    line(dark,t=>blade(t,1),.009);
    for(const t of [0,1]) line(dark,u=>blade(t,u),.007);
  }
  for(const z of [-.115,0,.115]) {
    alloy.push(new THREE.TorusGeometry(.034,.0035,10,48).rotateY(Math.PI/2).translate(-2.351,.315,z));
    for(const r of [.027,.031]) alloy.push(new THREE.TorusGeometry(r,.0017,6,40).rotateY(Math.PI/2).translate(-2.354,.315,z));
    dark.push(new THREE.CircleGeometry(.031,48).rotateY(-Math.PI/2).translate(-2.348,.315,z));
  }
  const metal=(color,roughness,metalness)=>new THREE.MeshStandardMaterial({
    color,roughness,metalness,envMap:map,envMapIntensity:1.5,side:THREE.DoubleSide
  });
  for(const [pieces,material] of [
    [dark,metal(0x090b10,.34,.4)], [alloy,metal(0x939ba6,.24,.82)],
    [mesh,metal(0x646b74,.42,.64)], [lens,metal(0x192634,.095,.66)],
    [led,new THREE.MeshBasicMaterial({color:new THREE.Color(3.2,3.8,4.6)})],
    [red,new THREE.MeshBasicMaterial({color:new THREE.Color(1.28,.001,.006)})]
  ]) body.add(new THREE.Mesh(rimMerge(pieces),material));

  // 只釋放這次建立的材質和貼圖，保留玩家選的烤漆、輪框顏色及車況。
  for (const [m] of originals) m.needsUpdate = true;
  return () => {
    for (const [m,env,intensity] of originals) {
      m.envMap=env;
      m.envMapIntensity=intensity;
      m.needsUpdate=true;
    }
    glass.color.copy(glassColor);
    mats.caliper.clearcoat=caliperCoat;
    Object.assign(mats.carbon,{clearcoat,clearcoatRoughness,roughness});
    car.setFinish=finish;
    finish(paint.userData.finish);
    for (const root of [body,shadow]) {
      root.removeFromParent();
      root.traverse(o=>{
        if (!o.isMesh) return;
        o.geometry.dispose();
        o.material.map?.dispose();
        o.material.dispose();
      });
    }
    map.dispose();
  };
}

// 五組 Y 字鍛造框。黑色本體可以改色，切削亮面、輪唇與中心鎖獨立保留。
function av12Rim(rim, width, mats) {
  const z = width/2, spokes=[], polished=[], black=[];
  const end = rim-.008;
  // 依半徑收出輪心的深度，背面避開碟盤及卡鉗。
  function arm(outline, angle, inset, depth, bevel) {
    const profile = new THREE.Shape(outline.map(([r,w]) => new THREE.Vector2(r*Math.cos(w),r*Math.sin(w))));
    const part = new THREE.ExtrudeGeometry(profile,{
      depth, bevelThickness:bevel, bevelSize:bevel, bevelSegments:2
    });
    const p=part.attributes.position;
    for(let i=0;i<p.count;i++) {
      const r=Math.hypot(p.getX(i),p.getY(i));
      const lift=.028*THREE.MathUtils.smoothstep(r,.06,rim-.04);
      p.setZ(i,p.getZ(i)+z-.053+inset+lift);
    }
    part.computeVertexNormals();
    return part.rotateZ(angle);
  }
  for(let k=0;k<5;k++) {
    const angle=k*Math.PI*.4+Math.PI/2;
    for(const side of [-1,1]) {
      const branch=[[.054,-.025],[.127,.009],[end,.218],[end,.35],
        [.171,.237],[.115,.165],[.06,.327]];
      const edge=[[.074,.195],[.115,.08],[.17,.153],[end,.27],[end,.33],
        [.17,.213],[.115,.15],[.074,.25]];
      const mirror=pts=>pts.map(([r,w])=>[r,w*side]);
      spokes.push(arm(mirror(branch),angle,0,.016,.002));
      polished.push(arm(mirror(edge),angle,.018,.001,.0003));
    }
    const a=angle+Math.PI/5, x=.052*Math.cos(a), y=.052*Math.sin(a);
    black.push(rimCyl(.012,.013,.006,20,z-.03,x,y));
    polished.push(rimCyl(.008,.009,.01,6,z-.027,x,y));
    black.push(rimCyl(.004,.004,.002,6,z-.021,x,y));
  }
  spokes.push(rimCyl(.068,.08,.023,64,z-.044));
  black.push(rimCyl(.037,.04,.01,48,z-.028));
  polished.push(new THREE.TorusGeometry(.034,.002,8,64).translate(0,0,z-.022),
    rimCyl(.022,.027,.011,12,z-.018),
    new THREE.TorusGeometry(rim-.005,.002,8,96).translate(0,0,z-.006));
  black.push(rimCyl(.015,.015,.002,12,z-.012));
  const group=new THREE.Group();
  for(const [parts,mat] of [[spokes,mats.chrome],[polished,mats.alu],[black,mats.black]]) {
    group.add(new THREE.Mesh(rimMerge(parts),mat));
  }
  return group;
}
av12Rim.own=true;

export function av12DetailSpec(spec) {
  return {...spec,wheels:{...spec.wheels,style:av12Rim}};
}
