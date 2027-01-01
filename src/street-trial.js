// N4 車殼和消音筒。沿用原本的轉向組、輪子、四合一頭段、後箱及運動套件。
function prepareStreetTrial(spec,original,key) {
  if(key!=='n4') return;
  const build=original.build;
  spec.build=(body,paint,mats)=>{
    const existing=new Set(body.children);
    const kit=build(body,paint,mats);
    // motoBuild 在安裝車架前會移除舊座艙。因此依幾何和位置辨識，不依賴子物件順序。
    for(const o of body.children) {
      if(existing.has(o) || !o.isMesh) continue;
      const g=o.geometry;
      if(o.name==='seat') {o.userData.streetStock=true;continue;}
      if(g.type!=='CylinderGeometry' && g.type!=='PlaneGeometry') continue;
      g.computeBoundingBox();
      const c=g.boundingBox.getCenter(new THREE.Vector3()).add(o.position);
      const cap=g.type==='CylinderGeometry' && c.distanceTo(new THREE.Vector3(.20,.985,0))<.01;
      const silencer=g.type==='CylinderGeometry' && c.x<-.55 && c.y>.44 && c.z>.17;
      const tail=g.type==='PlaneGeometry' && c.x<-.78 && c.y>.8;
      if(cap || silencer || tail) o.userData.streetStock=true;
    }
    return kit;
  };
}

function mountStreetBody(car,root,key,level) {
  if(key!=='n4') return;
  const {body,paint}=car;
  const map=carPanorama([256,1024,2048][level]);
  const own=[];
  function surface(color,metalness,roughness) {
    const m=new THREE.MeshStandardMaterial({color,metalness,roughness,envMap:map,side:THREE.DoubleSide});
    own.push(m);
    return m;
  }
  const slots={paint,seat:surface(0x18191e,.02,.68),dark:surface(0x161a20,.26,.42),
    alloy:surface(0xb6bbc2,.84,.27),graphite:surface(0x383e48,.64,.31),
    redTail:surface(0xed0b1a,.17,.18),amber:surface(0xff8619,.18,.25)};
  bakedNight(slots.redTail,[1.6,.015,.007]);
  if(level===2) trialCarbon(slots.graphite);
  // 油箱與尾殼使用原漆和 N4 專用拉花，不改貼圖或輪拱參數。
  const saved=[paint.envMap,paint.envMapIntensity,paint.side];
  paint.envMap=map;
  paint.envMapIntensity=1.12;
  paint.side=THREE.DoubleSide;
  paint.needsUpdate=true;
  const old=[];
  body.children.forEach((o,i)=>{
    if(o.userData.streetStock || ['paint','inside','glass'].includes(o.name)) old.push([o,i]);
  });
  for(const [o] of old) o.removeFromParent();
  root.name=key+['-normal','-high','-ultra'][level];
  root.traverse(o=>{if(o.isMesh) o.material=slots[o.name];});
  car.trialRoot=root;
  body.add(root);
  return ()=>{
    root.removeFromParent();
    root.traverse(o=>o.geometry?.dispose());
    for(const m of own) {m.map?.dispose();m.dispose();}
    map.dispose();
    [paint.envMap,paint.envMapIntensity,paint.side]=saved;
    paint.needsUpdate=true;
    for(const [o,i] of old) {
      body.add(o);
      body.children.splice(i,0,body.children.pop());
    }
    delete car.trialRoot;
  };
}
