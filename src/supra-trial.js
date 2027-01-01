// 試玩版專用。兩個車身的署名與改作說明見 supra-credits.txt、av12-credits.txt。
// 切回原車時，同一份存檔、座椅、方向盤、輪組和改裝設定繼續使用。
function mountTrialBody(car, root, av, level) {
  const ultra = level === 2;
  const {body, paint, mats, tex, cabin, wings, glass, setKit, setFinish} = car;
  const aero = av && body.getObjectByName('av12-aero');
  const old = body.children.filter(o => o.userData.av12Trim || ['av12-aero','av12-mirror','paint','inside','glass','a80-mirror','a80-exhaust'].includes(o.name) || o.name.startsWith('nose-'));
  const stock = wings.stock.children.slice();
  // 車庫白牆容易蓋掉車色。三檔共用同一套光色，低兩檔縮小貼圖，不另畫接地陰影。
  const map = carPanorama([256,512,2048][level]), shadow = ultra ? carContact(car) : null;
  const own = new Set();
  function metal(color, metalness, roughness, light) {
    const m = new THREE.MeshStandardMaterial({color,metalness,roughness,envMap:map,side:THREE.DoubleSide});
    own.add(m);
    if (light) bakedNight(m,light);
    return m;
  }
  const red=metal(0xf50912,.23,.15,[1.6,.012,.006]), amber=metal(0xff8012,.29,.19);
  const silver=metal(0xc5cbd1,.82,.18), black=metal(0x0d1014,.15,.56);
  const lens=metal(0x9aaab6,.22,.055);
  Object.assign(lens,{transparent:true,depthWrite:false,forceSinglePass:true});
  lens.opacity=.085;
  const Glass=ultra ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
  const windowMat=bakedClear(new Glass({color:0x12232a,metalness:.08,roughness:.055,
    transparent:true,opacity:glass.opacity,depthWrite:false,side:THREE.DoubleSide,envMap:map,envMapIntensity:1.4}));
  own.add(windowMat);
  const materials={
    paint, wing:paint, mirrorL:mats.mirrorGlass, mirrorR:mats.mirrorGlass,
    housing:metal(0x1f242b,.38,.22), reflector:metal(0xd8dde3,.85,.13,[1.3,1.24,1.06]),
    bulb:metal(0xe6edff,.4,.1,[3.2,3.08,2.8]), trim:black, liner:black,
    glass:windowMat, lens, reverse:silver, clearTail:silver, stop:red, redTail:red,
    signalR:amber, signalL:amber, amberTail:amber
  };
  if(av) {
    const carbon=metal(0x191d25,.48,.28);
    Object.assign(materials,{
      carbon, wing:carbon, wingEnd:carbon, wingBase:paint, wingBolts:silver,
      chrome:silver, metal:metal(0x89919a,.72,.22), dark:black, amber, marker:amber,
      daylight:metal(0xe3f4ff,.18,.23,[4,4.2,4.55]),
      projector:metal(0x718ca9,.42,.08,[2.8,3,3.4]),
      engine:metal(0x313338,.58,.31), pipe:metal(0x514742,.85,.23)
    });
  }
  root.name=(av?'av12':'supra')+['-normal','-high','-ultra'][level];
  car.trialRoot=root;
  root.traverse(o=>{
    if(!o.isMesh) return;
    o.material=materials[o.name];
    if(o.material.transparent) o.renderOrder=2;
    if(o.material===mats.mirrorGlass) {
      o.geometry.computeBoundingBox();
      o.geometry.boundingBox.getCenter(o.position);
      o.geometry.translate(-o.position.x,-o.position.y,-o.position.z);
    }
  });
  const backing=metal(0x17191d,.04,.86);
  backing.side=THREE.BackSide;
  const inside=new THREE.Mesh(root.getObjectByName('paint').geometry,backing);
  inside.name='inside';
  root.add(inside);
  body.remove(...old);
  const wing=root.getObjectByName('wing');
  const up=av && wings.up.children.slice();
  if(av) {
    for(const name of ['wingBase','wingEnd','wingBolts']) wing.add(root.getObjectByName(name));
    wings.up.remove(...up).add(wing);
    // 收起時壓低支架，保留碳纖維翼面。
    const low=wing.clone();
    low.scale.y=.956;
    wings.stock.remove(...stock).add(low);
  } else wings.stock.remove(...stock).add(wing);
  body.add(root);
  if(av) body.userData.doorSection=[[-.55,.257],[.765,.257],[.765,.743],[.62,.918],[.265,1.054],[-.347,1.054]];
  else body.userData.doorEdge=-.73;
  car.glass=windowMat;
  const maskKeys=['tSide','tFront','tTop','tRear','uUnderY','uWell','uWellR'];
  const saved=maskKeys.map(k=>tex.U[k].value);
  for(const k of ['uWell','uWellR']) tex.U[k].value=tex.U[k].value.clone();
  bakedMasks(tex);
  const env = [paint,mats.chrome,mats.alu,mats.rotor].map((m,i)=>{
    const state=[m,m.envMap,m.envMapIntensity];
    m.envMap=map; m.envMapIntensity=[av ? 1.26 : 1.22,2.2,1.6,1.38][i]; m.needsUpdate=true;
    return state;
  });
  // 深海藍在新車殼上容易接近黑色。只調整顯示色，存檔和其他自選色維持原值。
  if (av) {
    car.trialPaint = color => color === '#1f3fae' ? '#205dcc' : color;
    paint.color.set(car.trialPaint('#'+paint.color.getHexString()));
  }
  car.setFinish=k=>{
    setFinish(k);
    if(paint.userData.finish==='stock') Object.assign(paint,{roughness:av ? .39 : .218,metalness:av ? .12 : .37,clearcoatRoughness:av ? .23 : .042});
  };
  car.setFinish(paint.userData.finish);

  const cabinScale=cabin.scale.clone();
  const groups=new Map();
  function add(mat,g,parent=root) {
    if(!groups.has(parent)) groups.set(parent,new Map());
    const batch=groups.get(parent);
    if(!batch.has(mat)) batch.set(mat,[]);
    batch.get(mat).push(g);
  }
  const box=(x,y,z,l,h,w)=>new THREE.BoxGeometry(l,h,w).translate(x,y,z);
  const restore=av ? fitTrialAV12({level,car,root,materials,metal,add,box,aero}) :
    fitTrialSupra({level,car,root,materials,metal,add,box});
  for(const [parent,batch] of groups) for(const [mat,geos] of batch) {
    const mesh=new THREE.Mesh(rimMerge(geos),mat);
    if(mat===mats.avAcc) mesh.onBeforeRender=mat.userData.update;
    parent.add(mesh);
  }
  const restoreArches = fitTrialArches(car, root, av);
  return look=>{
    restoreArches?.();
    delete car.trialRoot;
    look?.forgetCarPart(wing);
    if (shadow) {
      look?.forgetCarPart(shadow);
      shadow.removeFromParent(); shadow.geometry.dispose(); shadow.material.map.dispose(); shadow.material.dispose();
    }
    if(av) {
      if (paint.color.getHexString()==='205dcc') paint.color.set('#1f3fae');
      delete car.trialPaint;
      look?.forgetCarPart(wings.stock.children[0]);
      wings.stock.clear(); wings.up.remove(wing).add(...up);
    } else wing.removeFromParent();
    wing.traverse(o=>o.geometry?.dispose());
    root.removeFromParent();
    root.traverse(o=>o.geometry?.dispose());
    for(const m of own) {m.map?.dispose(); m.dispose();}
    for(const [m,envMap,envMapIntensity] of env) {Object.assign(m,{envMap,envMapIntensity}); m.needsUpdate=true;}
    map.dispose();
    body.add(...old); wings.stock.add(...stock);
    restore?.();
    cabin.scale.copy(cabinScale);
    delete body.userData.doorSection;
    delete body.userData.doorEdge;
    glass.opacity=windowMat.opacity;
    Object.assign(car,{glass,setKit,setFinish});
    setFinish(paint.userData.finish);
    maskKeys.forEach((k,i)=>tex.U[k].value=saved[i]);
    if(!av) tex.setNose(tex.nose);
  };
}

// 先把門和行李廂接回完整車殼，變形後再按原本的角度重切。
function reshapeCarShell(car, change) {
  const run = () => car._doorRig ? car._doorRig.reshape(change) : change();
  if (car._lidCut) reshapeTrunk(car, run);
  else run();
}

// 舊寬體的鉚釘板按舊車殼量製。試玩車身直接把輪口、內襯和保桿一起向外拉，
// 共用頂點的漆面與內側只動一次。輪距、外八與底盤燈仍交給原本的 setWide。
function fitTrialArches(car, root, av) {
  const kit = car.body.getObjectByName('wide'), setWide = car.setWide;
  if (!kit) return;
  kit.removeFromParent();
  const W = car.spec.wheels;
  const offset = (x, y, z) => {
    const front = x > 0;
    const dx = x - (front ? W.xf : W.xr), dy = y - ((front ? W.RF : W.RR) ?? W.R);
    const r = Math.sqrt(dx*dx + dy*dy);
    const lip = av ? (front ? .365 : .425) : .39;
    const flank = THREE.MathUtils.smoothstep(Math.abs(z), av ? .69 : .61, av ? .91 : .825);
    const push = (front ? WIDE_PUSH.f : WIDE_PUSH.r) + (av ? .036 : .009);
    return Math.sign(z) * push * flank * (1 - THREE.MathUtils.smoothstep(r, lip, lip + .23));
  };
  const saved = new Map();
  function widen(mesh) {
    if (!mesh.isMesh || saved.has(mesh.geometry)) return;
    const g = mesh.geometry, {position:p, normal:n} = g.attributes;
    const back = [], normal = new THREE.Vector3(), h = .0005;
    for (let i=0; i<p.count; i++) {
      const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
      if (Math.abs(z)<.61 || Math.abs(x)<.49 || y>.99) continue;
      const dz = offset(x,y,z);
      if (!dz) continue;
      const a=n.getX(i), b=n.getY(i), c=n.getZ(i);
      back.push(i,z,a,b,c);
      p.setZ(i,z+dz);
      // 用變形的逆轉置修正法線，保留模型原本的折線和烤漆反光。
      const sx=(offset(x+h,y,z)-offset(x-h,y,z))/(2*h);
      const sy=(offset(x,y+h,z)-offset(x,y-h,z))/(2*h);
      const sz=1+(offset(x,y,z+h)-offset(x,y,z-h))/(2*h);
      normal.set(a*sz-c*sx, b*sz-c*sy, c).normalize();
      n.setXYZ(i,normal.x,normal.y,normal.z);
    }
    if (back.length) saved.set(g,new Float32Array(back));
  }
  function shape(on) {
    if (on) root.traverse(widen);
    for (const [g, back] of saved) {
      const {position:p, normal:n} = g.attributes;
      if (!on) for (let j=0; j<back.length; j+=5) {
        p.setZ(back[j],back[j+1]);
        n.setXYZ(back[j],back[j+2],back[j+3],back[j+4]);
      }
      p.needsUpdate = n.needsUpdate = true;
      g.computeBoundingBox();
      g.computeBoundingSphere();
    }
    if (!on) saved.clear();
  }
  if (kit.visible) shape(true);
  car.setWide = on => {
    if (kit.visible === on) return;
    setWide(on);
    reshapeCarShell(car, () => shape(on));
  };
  return () => { car.setWide = setWide; car.body.add(kit); };
}

function fitTrialSupra({level,car,root,materials,metal,add,box}) {
  const {cabin,paint,tex,setKit}=car;
  const {trim:black,reverse:silver,redTail:red,amberTail:amber}=materials;
  const sport=new THREE.Group();
  sport.name='supra-bomex';
  root.add(sport);
  const syncKit=()=>{
    sport.visible=car.noses.bomex.visible;
    tex.U.tFront.value=tex.U.tSide.value;
  };
  car.setKit=k=>{ setKit(k); syncKit(); };
  syncKit();

  // 鋁製散熱器、進氣百葉、頭燈投射環與四連尾燈飾圈，按材質合併。
  const segments=[12,22,44][level];
  function ring(m,x,y,z,r,t,angle) {
    add(m,new THREE.TorusGeometry(r,t,level===2?7:4,segments).rotateY(angle).translate(x,y,z));
  }
  const graphite=metal(0x424954,.65,.31), ruby=metal(0x97000b,.29,.2,[.6,.004,.002]);
  const scarlet=metal(0xff243a,.15,.24,[1.8,.022,.007]);
  const projector=metal(0x49596c,.58,.095,[2.2,2.14,2.02]);
  add(black,box(2.073,.357,0,.034,.184,.874));
  for(let i=-7;i<=7;i++) add(graphite,box(2.096,.364+i*.0105,0,.016,.0034,.84));
  for(let i=-3;i<=3;i++) add(black,box(2.108,.368,i*.116,.018,.174,.009));
  for(const s of [-1,1]) {
    for(const [x,y,z,r] of [[1.965,.622,.42,.055],[1.944,.62,.539,.039],[1.872,.613,.636,.032]]) {
      ring(silver,x,y,s*z,r,.004,Math.PI/2);
      if (level===2) ring(graphite,x-.005,y,s*z,r*.88,.003,Math.PI/2);
      add(projector,new THREE.SphereGeometry(r*.75,level===2?28:segments,level===2?16:6).scale(.48,1,1).translate(x-.012,y,s*z));
    }
    for(const [x,z,tilt,face,edge] of [[-2.18,.25,.12,silver,graphite],[-2.165,.357,.17,red,scarlet],
        [-2.143,.466,.24,red,scarlet],[-2.115,.569,.31,amber,ruby]]) {
      const angle=-Math.PI/2+s*tilt;
      ring(graphite,x,.814,s*z,.045,.003,angle);
      if (level) ring(edge,x-.003,.814,s*z,.037,.003,angle);
      if (level===2) ring(edge,x-.009,.814,s*z,.024,.0015,angle);
      add(face,new THREE.SphereGeometry(.037,level===2?32:segments,level===2?16:6).scale(1,1,.28).rotateY(angle).translate(x,.814,s*z));
    }
    // 按新車殼的下緣取截面。側裙上緣嵌入門檻，前唇繞過保桿兩角接到輪口。
    const skirt = [-.936,-.87,-.78,-.65,-.45,0,.4,.56,.65,.72,.777].map(x => {
      const z=.86+.014*Math.pow(x/.94,6);
      return [[x,.218,s*(z-.06)],[x,.218,s*(z-.01)],[x,.15,s*(z+.023)],
        [x,.14,s*(z+.032)],[x,.118,s*(z+.031)],[x,.116,s*(z-.06)]];
    });
    add(paint,rimLoft(skirt),sport);
    const rail=new THREE.CatmullRomCurve3([[2.211,0],[2.202,.25],[2.169,.425],[2.116,.56],
      [2.017,.665],[1.853,.746],[1.73,.791],[1.62,.82]].map(([x,z])=>new THREE.Vector3(x,0,s*z)));
    const lip=rail.getPoints(40).map((p,i) => {
      const t=rail.getTangent(i/40);
      const at=(d,y)=>[p.x+s*t.z*d,y,p.z-s*t.x*d];
      return [at(-.065,.22), at(-.005,.22), at(.004,.173), at(.037,.152),
        at(.039,.131), at(.028,.12), at(-.065,.12)];
    });
    add(paint,rimLoft(lip),sport);
    for(let i=0;i<3;i++) add(graphite,box(2.049,.319+i*.024,s*.602,.044,.009,.126),sport);
  }
  // 後牌照、座艙的金屬門檻與副駕扶手邊條。保留原本會動的指針與方向盤。
  // 後座後面的行李廂隔板、兩側音響和尾管捲邊。
  add(black,box(-1.58,.861,0,.64,.04,1.18));
  add(black,box(-1.89,.722,0,.034,.354,1.28));
  for(const s of [-1,1]) {
    add(graphite,new THREE.CylinderGeometry(.102,.107,.012,40).translate(-1.51,.885,s*.397));
    if (level===2) for(let j=-5;j<=5;j++) add(black,box(-1.51+j*.015,.893,s*.397,.01,.004,2*Math.sqrt(.009-(j*.015)**2)));
  }
  add(silver,new THREE.CylinderGeometry(.059,.061,.084,56,1,true).rotateZ(Math.PI/2).translate(-2.205,.279,-.521));
  ring(silver,-2.247,.279,-.521,.0585,.0035,-Math.PI/2);
  ring(graphite,-2.245,.279,-.521,.053,.0025,-Math.PI/2);
  add(black,new THREE.CircleGeometry(.052,48).rotateY(-Math.PI/2).translate(-2.215,.279,-.521));
  const plaque=document.createElement('canvas'); plaque.width=512; plaque.height=160;
  const ctx=plaque.getContext('2d');
  ctx.fillStyle='#0b0d11'; ctx.fillRect(0,0,512,160);
  ctx.strokeStyle='#858995'; ctx.lineWidth=6; ctx.strokeRect(6,6,500,148);
  ctx.fillStyle='#ececef'; ctx.font='bold 91px sans-serif'; ctx.textAlign='center'; ctx.fillText('BEAU 80',256,113);
  const plate=metal(0xffffff,.2,.4); plate.map=new THREE.CanvasTexture(plaque); plate.map.colorSpace=THREE.SRGBColorSpace;
  const plateMesh=new THREE.Mesh(new THREE.PlaneGeometry(.408,.128),plate);
  plateMesh.rotation.y=-Math.PI/2; plateMesh.position.set(-2.246,.594,0); root.add(plateMesh);
  const gloss=cabin.getObjectByName('cabin-gloss').geometry;
  gloss.setDrawRange(0,cabin.userData.beforeCage);
  cabin.scale.set(.971,.968,.956);
  add(black,box(.69,.55,0,.045,.56,1.44));
  add(black,box(-.14,.235,0,1.7,.052,1.51));
  for(const s of [-1,1]) {
    add(silver,box(-.088,.274,s*.748,1.14,.008,.048));
    add(graphite,box(-.056,.676,s*.73,.619,.013,.021));
  }

  // 新前擋上緣位於 x=-.046，舊座艙頂棚到 x=.205。保留後端，前緣收進車頂黑邊。
  const [start,end]=cabin.userData.overhead, saved=[];
  // 深色頂棚，光線從前擋照進車內時也不會形成灰白一條。
  const tint=cabin.getObjectByName('cabin-trim').geometry.attributes.color;
  const before=tint.array.slice(3*start.trim,3*end.trim);
  const textile=new THREE.Color(0x222530);
  for(let i=start.trim;i<end.trim;i++) tint.setXYZ(i,textile.r,textile.g,textile.b);
  tint.needsUpdate=true;
  saved.push(()=>{tint.array.set(before,3*start.trim);tint.needsUpdate=true;});
  for(const key of ['trim','gloss','face','mirror']) {
    const obj=cabin.getObjectByName('cabin-'+key);
    if(!obj) continue;
    const geo=obj.geometry, p=geo.attributes.position;
    const a=start[key]??0, b=end[key]??p.count;
    const xyz=p.array.slice(3*a,3*b);
    saved.push(()=>{p.array.set(xyz,3*a); p.needsUpdate=true;geo.computeBoundingBox();geo.computeBoundingSphere();});
    for(let i=a;i<b;i++) {
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
      if(key==='trim') {
        p.setXYZ(i, x-.322*Math.min(1,Math.max(0,(x+.695)/.89)),y-.009,z*.935);
      } else p.setXYZ(i,x-.18,y-.05,z);
    }
    p.needsUpdate=true;geo.computeBoundingBox();geo.computeBoundingSphere();
  }
  return ()=>{gloss.setDrawRange(0,Infinity);for(const undo of saved)undo();};
}

// 車身不同部位用同一張斜紋布，紋路固定在板件上，轉動車門時不漂移。
function trialCarbon(mat) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=128;
  const ctx=canvas.getContext('2d'), pixels=ctx.createImageData(128,128);
  for(let y=0;y<128;y++) for(let x=0;x<128;x++){
    const u=x/8,v=y/8, over=(Math.floor(u)+Math.floor(v))%4<2;
    const t=over?u:v;
    const k=(over?156:102)+58*Math.sin(Math.PI*(t%1))+13*Math.cos(6*Math.PI*t);
    pixels.data.set([k,k+3,k+7,255],4*(128*y+x));
  }
  ctx.putImageData(pixels,0,0);
  mat.color.set(0x363941);
  mat.map=new THREE.CanvasTexture(canvas);
  mat.map.wrapS=mat.map.wrapT=THREE.RepeatWrapping;
  mat.map.anisotropy=4;
  mat.map.colorSpace=THREE.SRGBColorSpace;
  mat.onBeforeCompile=sh=>{
    sh.vertexShader=sh.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
      vMapUv=vec2(position.x+position.y,position.z-position.y)*11.0;`);
  };
}

function fitTrialAV12({level,car,root,materials,metal,add,box,aero}) {
  const {dark,chrome,carbon,daylight}=materials;
  if (level===2) trialCarbon(carbon);
  // 只收窄門板，不移動方向盤、指針、座椅和第一人稱鏡頭。
  car.cabin.scale.set(.975,.97,.99);
  const panels=[];
  for(const slot of ['trim','metal','face']) {
    const part=car.cabin.getObjectByName('cabin-'+slot);
    const base=part.geometry;
    panels.push([part,base]);
    const g=part.geometry=base.clone(), p=g.attributes.position;
    for(let i=0;i<p.count;i++) {
      const z=p.getZ(i);
      if(Math.abs(z)>.54) p.setZ(i,Math.sign(z)*(.54+Math.min(.184,(Math.abs(z)-.54)*.44)));
    }
    g.computeBoundingBox();g.computeBoundingSphere();
  }
  const sport=new THREE.Group(); sport.name='av12-track'; root.add(sport);
  const kit=car.setKit;
  car.setKit=k=>{kit(k);sport.visible=aero.visible;};
  sport.visible=aero.visible;
  add(dark,box(-.11,.17,0,1.92,.066,1.59));
  add(dark,box(.80,.438,0,.044,.535,1.5));
  const satin=metal(0x646970,.72,.31);
  const steel=metal(0x8a807a,.81,.24);
  const strip=(s,pts,r,m,parent=root)=>{
    const path=new THREE.CatmullRomCurve3(pts.map(([x,y,z])=>new THREE.Vector3(x,y,s*z)));
    add(m,new THREE.TubeGeometry(path,pts.length*(level===2?5:2),r,level===2?8:5,false),parent);
  };
  for(const s of [-1,1]){
    add(chrome,box(.089,.265,s*.81,1.06,.009,.052));
    // 每一條燈帶跟著斜面收進燈罩，保留原有的七個小透鏡。
    strip(s,[[1.972,.49,.613],[1.927,.512,.646],[1.873,.535,.701],[1.759,.596,.768]],.006,daylight);
    strip(s,[[1.927,.512,.646],[1.89,.543,.641],[1.823,.596,.604]],.005,daylight);
    // 側進氣口後方的散熱鰭片及對稱雙出排氣尾管。
    if (level) for(let j=0;j<8;j++) add(satin,box(1.954,.177+.016*j,s*.59,.013,.003,.17));
    const lip=new THREE.TorusGeometry(.054,.004,level===2?8:4,level===2?44:18).rotateY(-Math.PI/2).rotateZ(-.34);
    add(steel,lip.translate(-2.466,.627,s*.278));
    add(dark,new THREE.CircleGeometry(.051,44).rotateY(-Math.PI/2).rotateZ(-.34).translate(-2.449,.623,s*.278));
    strip(s,[[-1.066,.133,.98],[-.57,.13,.986],[.36,.131,.978],[.744,.145,.963]],.004,car.mats.avAcc);
    // 賽道版分流板沿新前保桿向後收，翼片不超過車身兩側。
    strip(s,[[2.36,.098,0],[2.284,.097,.246],[2.17,.096,.46],[2.076,.098,.668],[1.9,.102,.829],[1.663,.117,.912]],.023,carbon,sport);
    strip(s,[[2.12,.16,.68],[2.035,.195,.79],[1.917,.241,.855]],.013,carbon,sport);
    strip(s,[[-1.147,.122,.921],[-.962,.101,.958],[.617,.101,.938],[.76,.126,.901]],.023,carbon,sport);
  }
  return ()=>{for(const [part,base] of panels){part.geometry.dispose();part.geometry=base;}};
}
