// 網站的精細車身。車身的署名與改作說明見各車的 -credits.txt。
// 切回原車時，同一份存檔、座椅、方向盤、輪組和改裝設定繼續使用。
function trialHyper(key) { return ['chiron','jesko','sp3','laferrari','p918','senna','huayra'].includes(key); }
function trialSport(key) { return ['civic','rx7','evo','altis'].includes(key); }
function mountTrialBody(car, root, key, level) {
  const av = key==='aventador', supra = key==='supra';
  const ultra = level === 2;
  const {body, paint, mats, tex, cabin, wings, glass, setKit, setFinish} = car;
  const aero = av && body.getObjectByName('av12-aero');
  const old = body.children.filter(o => o.userData.originalTrim || o.userData.av12Trim || o.name.startsWith('bk:') || ['mirrorGlass','yaris-mirror','yaris-pipe','ae86-mirror'].includes(o.name) || ['av12-aero','av12-mirror','paint','inside','glass','a80-mirror','a80-exhaust'].includes(o.name) || o.name.startsWith('nose-'));
  const factory = wings[key==='gc8' ? 'sti' : 'stock'];
  const stock = factory?.children.slice();
  // 車庫白牆容易蓋掉車色。三檔共用同一套光色，低兩檔縮小貼圖，不另畫接地陰影。
  const map = carPanorama([256,1024,2048][level]), shadow = ultra ? carContact(car) : null;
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
  if(!supra) {
    const carbon=metal(0x191d25,.48,.28);
    Object.assign(materials,{
      carbon, wingEnd:carbon, smoke:metal(0x360a10,.32,.14),
      chrome:silver, metal:metal(0x89919a,.72,.22), dark:black, amber, marker:amber,
      daylight:metal(0xe3f4ff,.18,.23,[4,4.2,4.55]),
      projector:metal(0x718ca9,.42,.08,[2.8,3,3.4]),
      engine:metal(0x313338,.58,.31), pipe:metal(0x514742,.85,.23)
    });
  }
  const hyper=trialHyper(key);
  if(hyper) materials.grille=metal(0x121418,.38,.46);
  if(key==='ae86' || key==='rx7') Object.assign(materials,{lower:paint,popCover:paint,popGlass:lens,popFrame:black});
  if(key==='huayra' || av) {
    const leather=metal(0x854122,.04,.5);
    for(const side of ['L','R']) Object.assign(materials,{
      ['chrome'+side]:silver,['glass'+side]:windowMat,['paint'+side]:paint,['carbon'+side]:materials.carbon,['leather'+side]:leather
    });
  }
  root.name=(av?'av12':key)+['-normal','-high','-ultra'][level];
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
  const originalSide=paint.side;
  if(key==='sp3' || av && root.getObjectByName('paintL')) {
    // 開放的導流槽兩側都是漆面，使用同一張雙面網格。
    paint.side=THREE.DoubleSide;
    paint.needsUpdate=true;
    inside.visible=false;
  }
  root.add(inside);
  body.remove(...old);
  const wing=av ? AVENTADOR_wing(paint,mats,true) : root.getObjectByName('wing');
  const up=av && wings.up.children.slice();
  if(av) {
    // 原廠活動翼與車尾齊平，升起時連同支架移動。
    wing.name='wing';
    wing.children[1].name='wingEdge';
    wing.position.y=-.053;
    wings.up.remove(...up).add(wing);
    const low=AVENTADOR_wing(paint,mats,false);
    low.name='wing';
    low.position.y=-.058;
    factory.remove(...stock).add(low);
  } else if (wing) {
    const blade=root.getObjectByName('wingEnd');
    if (blade) wing.add(blade);
    if(key==='legacy') wing.add(root.getObjectByName('stop'));
    factory.remove(...stock).add(wing);
  }
  body.add(root);
  if(av) body.userData.doorSection=[[-.55,.257],[.765,.257],[.765,.743],[.62,.918],[.265,1.054],[-.347,1.054]];
  else body.userData.doorEdge={supra:-.73,gtr:-.58,gc8:-.49,yaris:-.48,ae86:-.562}[key];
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
  car.setFinish=k=>{
    setFinish(k);
    if(paint.userData.finish==='stock') Object.assign(paint,{roughness:av ? .242 : .218,metalness:av ? .23 : .37,clearcoatRoughness:av ? .065 : .042});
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
    supra ? fitTrialSupra({level,car,root,materials,metal,add,box}) :
    key==='ae86' ? fitTrial86({level,car,root,materials,metal,add,box}) :
    key==='legacy' ? fitTrialWagon(root,metal,add,materials) :
    trialSport(key) ? fitTrialSport({key,level,car,root,materials}) :
    hyper ? fitTrialHyper({key,level,car,root,materials,metal,add,box}) :
    fitTrialCompact({key,level,car,root,materials,metal,add,box});
  for(const [parent,batch] of groups) for(const [mat,geos] of batch) {
    const mesh=new THREE.Mesh(rimMerge(geos),mat);
    if(mat===mats.avAcc) mesh.onBeforeRender=mat.userData.update;
    parent.add(mesh);
  }
  const restoreArches = fitTrialArches(car, root, av);
  return look=>{
    restoreArches?.();
    delete car.trialRoot;
    if(paint.side!==originalSide) {paint.side=originalSide;paint.needsUpdate=true;}
    if (wing) look?.forgetCarPart(wing);
    if (shadow) {
      look?.forgetCarPart(shadow);
      shadow.removeFromParent(); shadow.geometry.dispose(); shadow.material.map.dispose(); shadow.material.dispose();
    }
    if(av) {
      factory.children[0].traverse(o=>o.geometry?.dispose());
      look?.forgetCarPart(factory.children[0]);
      factory.clear(); wings.up.remove(wing).add(...up);
    } else wing?.removeFromParent();
    wing?.traverse(o=>o.geometry?.dispose());
    root.removeFromParent();
    root.traverse(o=>o.geometry?.dispose());
    for(const m of own) {m.map?.dispose(); m.dispose();}
    for(const [m,envMap,envMapIntensity] of env) {Object.assign(m,{envMap,envMapIntensity}); m.needsUpdate=true;}
    map.dispose();
    body.add(...old); if(wing) factory.add(...stock);
    restore?.();
    cabin.scale.copy(cabinScale);
    delete body.userData.doorSection;
    delete body.userData.doorEdge;
    glass.opacity=windowMat.opacity;
    Object.assign(car,{glass,setKit,setFinish});
    setFinish(paint.userData.finish);
    maskKeys.forEach((k,i)=>tex.U[k].value=saved[i]);
    if(supra || key==='yaris') tex.setNose(tex.nose);
  };
}

// 先把門和行李廂接回完整車殼，變形後再按原本的角度重切。
function reshapeCarShell(car, change) {
  const run = () => car._doorRig ? car._doorRig.reshape(change) : change();
  if (car._lidCut) reshapeTrunk(car, run);
  else run();
}

// 舊寬體的鉚釘板按舊車殼量製。新車身直接把輪口、內襯和保桿一起向外拉，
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

// 收窄內門板，避開側進氣口，方向盤、指針與座椅保留原位。
function trialDoorTrim(car,limit) {
  const panels=[];
  for(const slot of ['trim','metal','face']) {
    const part=car.cabin.getObjectByName('cabin-'+slot);
    const base=part.geometry;
    panels.push([part,base]);
    const g=part.geometry=base.clone(), p=g.attributes.position;
    for(let i=0;i<p.count;i++) {
      const z=p.getZ(i);
      if(Math.abs(z)>.54) p.setZ(i,Math.sign(z)*(.54+Math.min(limit,(Math.abs(z)-.54)*.44)));
    }
    g.computeBoundingBox();g.computeBoundingSphere();
  }
  return ()=>{for(const [part,base] of panels){part.geometry.dispose();part.geometry=base;}};
}

function fitTrialAV12({level,car,root,materials,metal,add,box,aero}) {
  const {dark,chrome,carbon,daylight}=materials;
  if (level) trialCarbon(carbon);
  // 只收窄門板，不移動方向盤、指針、座椅和第一人稱鏡頭。
  car.cabin.scale.set(.975,.97,.99);
  const restorePanels=trialDoorTrim(car,.184);
  const sport=new THREE.Group(); sport.name='av12-track'; root.add(sport);
  const kit=car.setKit;
  car.setKit=k=>{kit(k);sport.visible=aero.visible;};
  sport.visible=aero.visible;
  add(dark,box(-.11,.17,0,1.92,.066,1.59));
  add(dark,box(.80,.438,0,.044,.535,1.5));
  if(root.getObjectByName('paintL')) {
    trialPlate(root,metal,'BEAU 12',-2.356,.637,.395,.109,-.18);
    // 引擎蓋原本留有廠徽凹槽，沿著斜面嵌入遊戲自己的盾牌。
    const badge=new THREE.Shape();
    badge.moveTo(-.039,.036);badge.lineTo(0,.041);badge.lineTo(.039,.036);
    badge.lineTo(.034,-.009);badge.lineTo(0,-.046);badge.lineTo(-.034,-.009);badge.closePath();
    for(const [size,mat,dx] of [[1,chrome,0],[.84,dark,.002]]){
      add(mat,new THREE.ExtrudeGeometry(badge,{depth:.003,bevelEnabled:false})
        .scale(size,size,1).rotateY(Math.PI/2).rotateZ(1.01).translate(2.18+dx,.505+dx,0));
    }
    for(const s of [-1,1]){
      add(carbon,box(-.14,.137,s*.941,1.85,.039,.087),sport);
      add(carbon,box(1.97,.134,s*.39,.137,.035,.779).rotateY(s*.119),sport);
    }
    return restorePanels;
  }
  const satin=metal(0x646970,.72,.31);
  const steel=metal(0x8a807a,.81,.24);
  const strip=(s,pts,r,m,parent=root)=>{
    const path=new THREE.CatmullRomCurve3(pts.map(([x,y,z])=>new THREE.Vector3(x,y,s*z)));
    add(m,new THREE.TubeGeometry(path,pts.length*(level?5:2),r,level?8:5,false),parent);
  };
  trialPlate(root,metal,'BEAU 12',-2.36,.637,.432,.126,-.2);
  // 小盾牌蓋住原車標的凹孔。
  const shield=new THREE.Shape();
  shield.moveTo(-.034,.038);shield.lineTo(0,.043);shield.lineTo(.034,.038);
  shield.lineTo(.029,-.007);shield.lineTo(0,-.045);shield.lineTo(-.029,-.007);shield.closePath();
  add(dark,new THREE.ExtrudeGeometry(shield,{depth:.003,bevelSize:.002,bevelThickness:.002,bevelSegments:2})
    .rotateY(Math.PI/2).rotateZ(.87).translate(2.18,.509,0));
  const tail=metal(0xff2430,.12,.19,[2,.016,.012]);
  tail.emissive.setHex(0xca090f);
  for(const s of [-1,1]){
    add(chrome,box(.089,.265,s*.81,1.06,.009,.052));
    // 三組箭形尾燈沿著尾角斜面轉向。
    const point=(z,y)=>[-2.4+.57*(z-.46)-.16*(y-.77),y,z];
    for(const z of [.52,.634,.748]) {
      const y=.789-(z-.52)*.083;
      const join=point(z,y);
      strip(s,[point(z-.091,y),join],.008,tail);
      for(const side of [-1,1]) strip(s,[join,point(z+.044,y+side*.032)],.007,tail);
    }
    // LP700 的 Y 形燈眉、下進氣鰭片和中央四出尾管。
    strip(s,[[1.974,.554,.621],[1.909,.585,.668],[1.815,.625,.751],[1.691,.664,.811]],.005,daylight);
    strip(s,[[1.909,.585,.668],[1.871,.604,.631],[1.834,.625,.594]],.005,daylight);
    if (level) for(let j=0;j<8;j++) add(satin,box(1.921,.194+.019*j,s*.636,.013,.003,.22));
    for (const z of [.047,.137]) {
      const lip=new THREE.TorusGeometry(.041,.004,level?8:4,level?36:16).rotateY(-Math.PI/2);
      add(steel,lip.translate(-2.422,.342,s*z));
      add(dark,new THREE.CircleGeometry(.04,24).rotateY(-Math.PI/2).translate(-2.417,.342,s*z));
    }
    strip(s,[[-1.14,.147,.965],[-.57,.146,.959],[.36,.148,.953],[.744,.151,.936]],.004,car.mats.avAcc);
    strip(s,[[2.249,.13,0],[2.196,.131,.246],[2.101,.132,.46],[2.036,.135,.668],[1.89,.137,.829],[1.663,.154,.916]],.022,carbon,sport);
    strip(s,[[2.105,.18,.68],[2.033,.214,.79],[1.917,.241,.855]],.013,carbon,sport);
    strip(s,[[-1.147,.136,.921],[-.962,.121,.958],[.617,.121,.938],[.76,.132,.901]],.023,carbon,sport);
  }
  return restorePanels;
}

function fitTrialWagon(root,metal,add,materials) {
  trialPlate(root,metal,'BEAU 25',-2.284,.804,.492,.106,-.18);
  trialPlate(root,metal,'BEAU 25',2.405,.487,.492,.106);
  const enamel=metal(0x102e62,.25,.105);
  add(enamel,new THREE.SphereGeometry(1,36,16).scale(.012,.038,.076).rotateZ(.36).translate(2.364,.703,0));
  // 消音管出口的內壁和管底，從左後方看得到深度。
  const bore=new THREE.CylinderGeometry(.038,.038,.078,28,1,true).rotateZ(Math.PI/2);
  add(materials.dark,bore.translate(-2.272,.348,-.551));
  add(materials.dark,new THREE.CircleGeometry(.039,28).rotateY(-Math.PI/2).translate(-2.234,.348,-.551));
}

function trialPlate(root,metal,label,x,y,width,height,angle=0) {
  const plate=document.createElement('canvas');
  plate.width=384; plate.height=112;
  const ctx=plate.getContext('2d');
  ctx.fillStyle='#0e1014';ctx.fillRect(0,0,384,112);
  ctx.strokeStyle='#949797';ctx.lineWidth=6;ctx.strokeRect(5,5,374,102);
  ctx.fillStyle='#ededeb';ctx.font='bold 70px sans-serif';ctx.textAlign='center';ctx.fillText(label,192,82);
  const tag=metal(0xffffff,.12,.44);
  tag.map=new THREE.CanvasTexture(plate);tag.map.colorSpace=THREE.SRGBColorSpace;
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(width,height),tag);
  mesh.geometry.rotateY(Math.sign(x)*Math.PI/2).rotateZ(angle).translate(x,y,0);
  root.add(mesh);
}

// 車輪、套件及車內繼續使用遊戲的可動零件。
function fitTrialCompact({key,level,car,root,materials,metal,add,box}) {
  const {dark,carbon,chrome}=materials;
  if(level) trialCarbon(carbon);
  car.cabin.scale.set(.97,.963,.954);
  add(dark,box(-.08,.209,0,1.96,.035,1.42));
  const gc=key==='gc8', gr=key==='yaris';
  if(gc) {
    trialPlate(root,metal,'BEAU 8',-2.152,.452,.324,.149);
    add(dark,box(-2.135,.452,0,.03,.16,.335));
    add(dark,box(2.009,.36,0,.025,.204,.75));
    const fog=metal(0xe1e7e8,.36,.17,[1.9,1.83,1.68]);
    for(const side of [-1,1]){
      // 燈框順著前保桿兩端的弧度。靠內的一側比外側多突出約三公分。
      const z=side*.506;
      add(dark,new THREE.CylinderGeometry(.084,.088,.098,28).rotateZ(-Math.PI/2).rotateY(-side*.18).translate(2.043,.34,z));
      add(chrome,new THREE.TorusGeometry(.074,.006,5,28).rotateY(Math.PI/2-side*.18).translate(2.097,.34,z+side*.009));
      add(fog,new THREE.CircleGeometry(.07,28).rotateY(Math.PI/2-side*.18).translate(2.096,.34,z+side*.009));
    }
    add(dark,box(2.047,.631,0,.024,.105,.612));
    if(level) for(let j=0;j<6;j++) add(chrome,box(2.062,.587+j*.016,0,.004,.002,.598));
  }
  if (!gc && !gr) {
    trialPlate(root,metal,'BEAU 34',-2.31,.489,.317,.145);
    add(dark,box(-2.28,.49,0,.056,.155,.332));
  }
  if (gr) {
    trialPlate(root,metal,'BEAU GR',-1.878,.765,.355,.151,-.205);
    for(const s of [-1,1]){
      add(chrome,new THREE.CylinderGeometry(.056,.056,.176,level?36:16,1,true).rotateZ(Math.PI/2).translate(-1.9,.242,s*.538));
      add(chrome,new THREE.TorusGeometry(.054,.006,level?8:4,level?40:18).rotateY(Math.PI/2).translate(-1.99,.242,s*.538));
      add(dark,new THREE.CircleGeometry(.053,24).rotateY(-Math.PI/2).translate(-1.984,.242,s*.538));
    }
  }
}

// AE86 的左右燈蓋、燈框、玻璃及反光杯以同一根橫軸掀起。
// 沿用出門時開燈、熄火的控制器，換畫質時保留開度。
// FD 的燈蓋以收起位置烘焙，86 以掀開位置烘焙。兩車都沿用晝夜及手動開燈進度。
function trialPopups(car,root,materials,rx) {
  const lamp=car.body.getObjectByName('popup'), pop=lamp.userData.pop;
  const pivot=new THREE.Group();
  pivot.name=rx?'rx7-lamps':'trueno-lamps';
  pivot.position.set(rx?1.53:1.86,rx ? .71 : .717,0);
  root.add(pivot);
  for(const name of ['popCover','popFrame','popGlass','reflector']) {
    const part=root.getObjectByName(name);
    part.position.copy(pivot.position).negate();
    pivot.add(part);
  }
  const visible=lamp.material.visible, set=pop.set, step=pop.step;
  lamp.material.visible=false;
  const sync=()=>{
    const t=pop.t*pop.t*(3-2*pop.t);
    pivot.rotation.z=rx ? .61*t : -.975*(1-t);
    materials.reflector.emissive.setRGB(1,.92,.74).multiplyScalar(pop.glow*.79);
  };
  pop.set=(...args)=>{set(...args);sync();};
  pop.step=dt=>{const changed=step(dt);if(changed)sync();return changed;};
  sync();
  return {pivot,restore(){lamp.material.visible=visible;Object.assign(pop,{set,step});}};
}

function fitTrialSport({key,level,car,root,materials}) {
  if(level) trialCarbon(materials.carbon);
  if(key==='rx7') car.body.userData.doorEdge=-.58;
  car.cabin.scale.set(.971,key==='rx7' ? .934 : .97,.945);
  if(key==='altis') {
    // 車頂燈仍由小黃套件控制，底座落在新車頂弧面上。
    const sign=car.body.getObjectByName('taxi-sign'), base=sign.position.y;
    const ray=new THREE.Raycaster(new THREE.Vector3(-.2,2,0),new THREE.Vector3(0,-1,0));
    const [roof]=ray.intersectObjects([root.getObjectByName('paint'),root.getObjectByName('glass')]);
    if(roof) sign.position.y=roof.point.y-1.372;
    return ()=>{sign.position.y=base;};
  }
  if(key==='rx7') return trialPopups(car,root,materials,true).restore;
}

function fitTrial86({level,car,root,materials,metal,add,box}) {
  const {dark,chrome}=materials;
  for(const x of [1.3025,-1.0975]) for(const side of [-1,1]) {
    // 內輪拱蓋住輪胎上方的小縫，底部留出路面間隙。
    add(dark,new THREE.CircleGeometry(.34,26,0,Math.PI).translate(x,.289,side*.55));
  }
  car.cabin.scale.set(.98,.918,.938);
  const {pivot,restore}=trialPopups(car,root,materials,false);
  add(dark,box(.04,.203,0,1.93,.035,1.38));
  const gold=metal(0xffc429,.18,.19,[2.1,1.52,.18]);
  const flute=metal(0xf8ae16,.52,.29,[1.82,1.17,.1]);
  // 保桿內的黃霧燈，向外依次是圓角燈座、金屬圈與直紋燈罩。
  function fog(w,h,r,d,x,z) {
    const sh=new THREE.Shape();
    sh.moveTo(-w+r,-h); sh.lineTo(w-r,-h); sh.quadraticCurveTo(w,-h,w,-h+r);
    sh.lineTo(w,h-r); sh.quadraticCurveTo(w,h,w-r,h); sh.lineTo(-w+r,h);
    sh.quadraticCurveTo(-w,h,-w,h-r); sh.lineTo(-w,-h+r); sh.quadraticCurveTo(-w,-h,-w+r,-h);
    return new THREE.ExtrudeGeometry(sh,{depth:d,curveSegments:level?4:2,bevelSize:.002,bevelThickness:.002,bevelSegments:1})
      .rotateY(Math.PI/2).translate(x-d,.326,z);
  }
  for(const s of [-1,1]) {
    const z=s*.37;
    add(dark,fog(.098,.06,.016,.095,2.128,z));
    add(chrome,fog(.087,.05,.013,.006,2.133,z));
    add(gold,fog(.081,.045,.009,.004,2.137,z));
    if(level) {
      for(let j=-5;j<=5;j++) add(flute,box(2.14,.326,z+j*.013,.003,.084,.004));
      for(let j=0;j<3;j++) add(chrome,box(2.072,.59+.009*j,s*.18,.004,.002,.327));
    }
    if(level===2) for(let j=-8;j<=8;j++) {
      const ridge=box(.193,-.03,s*.516+j*.0105,.003,.116,.0015);
      add(chrome,ridge,pivot);
    }
  }
  const plate=metal(0xf5f3e8,.03,.55);
  add(dark,box(2.111,.326,0,.08,.168,.339));
  add(plate,box(2.155,.326,0,.009,.153,.327));
  const ink=metal(0x153932,.12,.46);
  // 遊戲自訂車號 86-86。
  const digitsGeo=[];
  const digits=[.1,.043,-.043,-.1];
  for(const [i,z] of digits.entries()) {
    for(const y of [.274,.309,.344]) digitsGeo.push(box(2.161,y,z,.004,.007,.037));
    for(const y of [.29,.327]) for(const s of [-1,1])
      if(i%2===0 || s===1 || y<.31) digitsGeo.push(box(2.161,y,z+s*.018,.004,.03,.007));
  }
  digitsGeo.push(box(2.161,.309,0,.004,.007,.021));
  for(const s of [-1,1]) add(chrome,box(2.161,.383,s*.11,.004,.01,.01));
  for(const g of digitsGeo) add(ink,g);
  const rear=new THREE.Group();
  rear.rotation.y=Math.PI;
  rear.position.set(.16,.342,0);
  root.add(rear);
  add(plate,box(2.155,.326,0,.009,.153,.327),rear);
  for(const g of digitsGeo) add(ink,g.clone(),rear);
  const spoiler=car.wings.stock, old=spoiler.position.clone();
  spoiler.position.set(.074,-.097,0);
  return ()=>{spoiler.position.copy(old);restore();};
}

// 深色八輻圈。四顆輪螺帽在輻條之間，輪唇比中心高三公分。
function trial86Wheel(rim,w,mats) {
  const z=w/2, r=rim-.011, spokes=[], bolts=[];
  const lip=points=>new THREE.LatheGeometry(points.map(([radius,depth])=>new THREE.Vector2(radius,z-depth)),56).rotateX(Math.PI/2);
  spokes.push(lip([[rim-.001,.007],[r,.01],[r-.005,.03],[r-.011,.036],[r-.012,.051]]),
    lip([[.066,.057],[.066,.039],[.06,.034],[.03,.034],[.026,.027],[0,.027]]));
  for(let j=0;j<8;j++) {
    const a=j*Math.PI/4;
    const spoke=new THREE.LatheGeometry([[.024,.051],[.022,.074],[.018,.123],[.017,r-.017],[.022,r-.006]]
      .map(([radius,y])=>new THREE.Vector2(radius,y)),12);
    const v=spoke.attributes.position;
    for(let i=0;i<v.count;i++) {
      const t=(v.getY(i)-.051)/(r-.057);
      v.setZ(i,z-.047+.01*t+.01*Math.sin(t*Math.PI)+.64*v.getZ(i));
    }
    spoke.computeVertexNormals();
    spokes.push(spoke.rotateZ(a));
    if(j%2===0) {
      const q=a+Math.PI/8;
      bolts.push(new THREE.CylinderGeometry(.008,.009,.014,6).rotateX(Math.PI/2)
        .translate(.048*Math.cos(q),.048*Math.sin(q),z-.031));
    }
  }
  const group=new THREE.Group();
  group.add(new THREE.Mesh(rimMerge(spokes),mats.chrome),new THREE.Mesh(rimMerge(bolts),mats.alu));
  return group;
}
trial86Wheel.own=true;

// 新車殼按原廠輪心套入，保留遊戲駕駛艙、升降翼與改裝件。
function fitTrialHyper({key,level,car,root,materials,metal,add,box}) {
  const {dark,carbon}=materials;
  if(level) trialCarbon(carbon);
  const {body,wings,cabin}=car;
  const chiron=key==='chiron', jesko=key==='jesko';
  cabin.scale.set(.94,chiron ? .956 : .92,.91);
  add(dark,box(0,.165,0,1.98,.045,1.44));
  body.userData.doorEdge=chiron ? -.283 : jesko ? -.392 : -.36;
  const offsets=[];
  function shift(o,x,y,z=0) {
    const p=o.position.clone();
    o.position.set(x,y,z);
    offsets.push(()=>o.position.copy(p));
  }
  if(chiron) {
    // 收起狀態已在原車後蓋上，不再疊一片高於後蓋的翼面。
    const blade=wings.stock.children[0];
    blade.visible=false;
    offsets.push(()=>blade.visible=true);
    shift(wings.high,.065,-.152);
    trialPlate(root,metal,'BEAU 16',-2.105,.408,.312,.116);
  } else if(jesko) {
    trialPlate(root,metal,'BEAU K',-2.224,.359,.301,.113);
  } else if(key==='huayra') {
    trialPlate(root,metal,'BEAU HY',-2.303,.404,.331,.106);
    // 照原車天窗中央脊梁轉動，左右各自帶起整扇門和皮革內板。
    body.userData.gullHinge=[1.155,.054];
    offsets.push(()=>delete body.userData.gullHinge);
    const {chrome,redTail,grille}=materials;
    for(const s of [-1,1]){
      // 細鏡腳落在前葉子板上，內側方向燈與外側兩只紅燈各有不同的燈座。
      const stem=new THREE.CatmullRomCurve3([[1.205,.746,.84],[1.204,.824,.878],[1.167,.896,.961]]
        .map(([x,y,z])=>new THREE.Vector3(x,y,z*s)));
      add(carbon,new THREE.TubeGeometry(stem,8,.013,8,false));
      for(const [x,y,z] of [[-2.016,.793,.819],[-2.106,.782,.703],[-2.074,.677,.827]]){
        const m=y<.7?materials.amber:redTail;
        add(m,new THREE.SphereGeometry(.026,level?24:12,10).scale(.39,1,1).translate(x,y,s*z));
        if(level) add(chrome,new THREE.TorusGeometry(.027,.0018,5,28).rotateY(-Math.PI/2).translate(x,y,s*z));
      }
      // 四支尾管分上下兩排，順著後蓋的斜度錯開。
      for(const [x,y] of [[-2.192,.707],[-2.212,.624]]){
        const z=.043*s;
        add(dark,new THREE.CircleGeometry(.034,28).rotateY(-Math.PI/2).translate(x,y,z));
        add(chrome,new THREE.TorusGeometry(.034,.0035,6,32).rotateY(-Math.PI/2).rotateZ(-.19).translate(x-.002,y,z));
      }
    }
    if(level){
      const canvas=document.createElement('canvas');
      canvas.width=112;canvas.height=64;
      const ctx=canvas.getContext('2d');
      ctx.fillStyle='#090b0e';ctx.fillRect(0,0,112,64);
      ctx.lineWidth=4;ctx.strokeStyle='#42464b';
      for(const [u,v] of [[0,0],[112,0],[56,32],[0,64],[112,64]]){
        ctx.beginPath();
        for(let i=0;i<6;i++) ctx.lineTo(u+37.33*Math.cos(i*Math.PI/3),v+36.95*Math.sin(i*Math.PI/3));
        ctx.closePath();ctx.stroke();
      }
      grille.color.setHex(0xffffff);
      grille.map=new THREE.CanvasTexture(canvas);
      grille.map.wrapS=grille.map.wrapT=THREE.RepeatWrapping;
      grille.map.colorSpace=THREE.SRGBColorSpace;
      grille.onBeforeCompile=sh=>{
        sh.vertexShader=sh.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
          vMapUv=vec2(position.z+position.x*.41,position.y)*vec2(24.,42.);`);
      };
    }
  } else {
    body.userData.doorEdge={laferrari:-.52,p918:-.46,senna:-.55}[key];
    // 原車收起的活動翼和引擎蓋連在一起，升起時沿用遊戲可動支架。
    if(key==='laferrari'){
      offsets.push(trialDoorTrim(car,.13));
      // 圓燈內的反光碗在燈罩前緣，獨立紅光環沿外圈安裝。
      for(const side of [-1,1]) {
        const y=side>0?.721:.724;
        const ring=new THREE.TorusGeometry(.059,.008,level?8:5,level?44:24);
        add(materials.redTail,ring.rotateY(Math.PI/2).translate(-2.04,y,.762*side));
      }
      for(const blade of wings.stock.children){
        const visible=blade.visible;
        blade.visible=false;
        offsets.push(()=>blade.visible=visible);
      }
    }
  }
  return ()=>offsets.forEach(undo=>undo());
}
