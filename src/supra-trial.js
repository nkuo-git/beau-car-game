// 試玩版專用。車身由 supra-trial-bake.mjs 製作，署名與授權見 supra-credits.txt。
// 切回原車時，同一份存檔、座椅、方向盤、輪組和改裝設定繼續使用。
function mountTrialSupra(car, root) {
  const {body, paint, mats, tex, cabin, wings, glass, setKit, setFinish} = car;
  const old = body.children.filter(o => ['paint','inside','glass','a80-mirror','a80-exhaust'].includes(o.name) || o.name.startsWith('nose-'));
  const stock = wings.stock.children.slice();
  const map = carPanorama(), shadow = carContact(car);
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
  const windowMat=bakedClear(new THREE.MeshPhysicalMaterial({color:0x12232a,metalness:.08,roughness:.055,
    transparent:true,opacity:glass.opacity,depthWrite:false,side:THREE.DoubleSide,envMap:map,envMapIntensity:1.4}));
  own.add(windowMat);
  const materials={
    paint, wing:paint, mirrorL:mats.mirrorGlass, mirrorR:mats.mirrorGlass,
    housing:metal(0x1f242b,.38,.22), reflector:metal(0xd8dde3,.85,.13,[1.3,1.24,1.06]),
    bulb:metal(0xe6edff,.4,.1,[3.2,3.08,2.8]), trim:black, liner:black,
    glass:windowMat, lens, reverse:silver, clearTail:silver, stop:red, redTail:red,
    signalR:amber, signalL:amber, amberTail:amber
  };
  root.name='supra-ultra';
  const wing=root.getObjectByName('wing');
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
  wings.stock.remove(...stock).add(wing);
  body.add(root);
  body.userData.doorEdge=-.73;
  car.glass=windowMat;
  const maskKeys=['tSide','tTop','tRear','uUnderY','uWell','uWellR'];
  const saved=maskKeys.map(k=>tex.U[k].value);
  for(const k of ['uWell','uWellR']) tex.U[k].value=tex.U[k].value.clone();
  bakedMasks(tex);
  const env = [paint,mats.chrome,mats.alu,mats.rotor].map((m,i)=>{
    const state=[m,m.envMap,m.envMapIntensity];
    m.envMap=map; m.envMapIntensity=[1.22,2.2,1.6,1.38][i]; m.needsUpdate=true;
    return state;
  });
  car.setFinish=k=>{
    setFinish(k);
    if(paint.userData.finish==='stock') Object.assign(paint,{roughness:.218,metalness:.37,clearcoatRoughness:.042});
  };
  car.setFinish(paint.userData.finish);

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
  const groups=new Map();
  function add(mat,g,parent=root) {
    if(!groups.has(parent)) groups.set(parent,new Map());
    const batch=groups.get(parent);
    if(!batch.has(mat)) batch.set(mat,[]);
    batch.get(mat).push(g);
  }
  const box=(x,y,z,l,h,w)=>new THREE.BoxGeometry(l,h,w).translate(x,y,z);
  function ring(m,x,y,z,r,t,angle) {
    add(m,new THREE.TorusGeometry(r,t,7,44).rotateY(angle).translate(x,y,z));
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
      ring(graphite,x-.005,y,s*z,r*.88,.003,Math.PI/2);
      add(projector,new THREE.SphereGeometry(r*.75,28,16).scale(.48,1,1).translate(x-.012,y,s*z));
    }
    for(const [x,z,tilt,face,edge] of [[-2.18,.25,.12,silver,graphite],[-2.165,.357,.17,red,scarlet],
        [-2.143,.466,.24,red,scarlet],[-2.115,.569,.31,amber,ruby]]) {
      const angle=-Math.PI/2+s*tilt;
      ring(graphite,x,.814,s*z,.045,.003,angle);
      ring(edge,x-.003,.814,s*z,.037,.003,angle);
      ring(edge,x-.009,.814,s*z,.024,.0015,angle);
      add(face,new THREE.SphereGeometry(.037,32,16).scale(1,1,.28).rotateY(angle).translate(x,.814,s*z));
    }
    // 改裝下巴與側裙，原廠保桿不疊舊車頭。
    add(paint,box(-.082,.133,s*.85,1.62,.054,.066),sport);
    const rail=new THREE.CatmullRomCurve3([[2.25,.163,0],[2.235,.159,s*.38],[2.148,.15,s*.631],[1.986,.148,s*.77],[1.653,.155,s*.822]].map(v=>new THREE.Vector3(...v)));
    add(paint,new THREE.TubeGeometry(rail,38,.038,10,false),sport);
    for(let i=0;i<3;i++) add(graphite,box(2.049,.319+i*.024,s*.602,.044,.009,.126),sport);
  }
  // 後牌照、座艙的金屬門檻與副駕扶手邊條。保留原本會動的指針與方向盤。
  const plaque=document.createElement('canvas'); plaque.width=512; plaque.height=160;
  const ctx=plaque.getContext('2d');
  ctx.fillStyle='#0b0d11'; ctx.fillRect(0,0,512,160);
  ctx.strokeStyle='#858995'; ctx.lineWidth=6; ctx.strokeRect(6,6,500,148);
  ctx.fillStyle='#ececef'; ctx.font='bold 91px sans-serif'; ctx.textAlign='center'; ctx.fillText('BEAU 80',256,113);
  const plate=metal(0xffffff,.2,.4); plate.map=new THREE.CanvasTexture(plaque); plate.map.colorSpace=THREE.SRGBColorSpace;
  const plateMesh=new THREE.Mesh(new THREE.PlaneGeometry(.408,.128),plate);
  plateMesh.rotation.y=-Math.PI/2; plateMesh.position.set(-2.246,.594,0); root.add(plateMesh);
  const cabinScale=cabin.scale.clone();
  const gloss=cabin.getObjectByName('cabin-gloss').geometry;
  gloss.setDrawRange(0,cabin.userData.beforeCage);
  cabin.scale.set(.971,.968,.956);
  add(black,box(.69,.55,0,.045,.56,1.44));
  add(black,box(-.14,.235,0,1.7,.052,1.51));
  for(const s of [-1,1]) {
    add(silver,box(-.088,.274,s*.748,1.14,.008,.048));
    add(graphite,box(-.056,.676,s*.73,.619,.013,.021));
  }
  for(const [parent,batch] of groups) for(const [mat,geos] of batch) parent.add(new THREE.Mesh(rimMerge(geos),mat));
  return look=>{
    look?.forgetCarPart(shadow);
    look?.forgetCarPart(wing);
    shadow.removeFromParent(); shadow.geometry.dispose(); shadow.material.map.dispose(); shadow.material.dispose();
    wing.removeFromParent(); wing.geometry.dispose();
    root.removeFromParent();
    root.traverse(o=>o.geometry?.dispose());
    for(const m of own) {m.map?.dispose(); m.dispose();}
    for(const [m,envMap,envMapIntensity] of env) {Object.assign(m,{envMap,envMapIntensity}); m.needsUpdate=true;}
    map.dispose();
    body.add(...old); wings.stock.add(...stock);
    gloss.setDrawRange(0,Infinity);
    cabin.scale.copy(cabinScale);
    delete body.userData.doorEdge;
    glass.opacity=windowMat.opacity;
    Object.assign(car,{glass,setKit,setFinish});
    setFinish(paint.userData.finish);
    maskKeys.forEach((k,i)=>tex.U[k].value=saved[i]);
    tex.setNose(tex.nose);
  };
}
