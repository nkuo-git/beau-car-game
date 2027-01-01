// 試玩頁的公路車和越野腳踏車。來源和改作說明見各車的 -credits.txt。
function utilityTrial(key) {
  return key==='road'||key==='mtb';
}

// 只標記玩家車上會被替換的網格。載入失敗、卸下或切畫質期間，原車仍能照常使用。
function prepareUtilityTrial(spec,original,key) {
  if(!utilityTrial(key))return;
  spec.build=(body,paint,mats)=>{
    const kit=original.build(body,paint,mats);
    const bike=body.userData.bike;
    const mark=o=>{o.userData.utilityStock=true;};
    for(const o of bike.group.children){
      // 保留水壺、後反光片、側柱。白色下管貼紙改貼在新管面。
      if(!o.isMesh||o===bike.kick)continue;
      const g=o.geometry;
      if(g.type==='CylinderGeometry'&&g.parameters.radiusTop===.034)o.userData.utilityPart='bottle';
      else if(g.type==='BoxGeometry'&&g.parameters.width===.012)o.userData.utilityPart='reflector';
      else mark(o);
    }
    for(const o of bike.bars.children){
      // 保留鈴鐺、車燈和燈罩。
      if(o.isMesh && !['SphereGeometry','CylinderGeometry','CircleGeometry'].includes(o.geometry.type))mark(o);
    }
    for(const o of bike.crank.children)if(o.isMesh)mark(o);
    for(const wheel of bike.wheels)for(const o of wheel.children)mark(o);
    return kit;
  };
}

function mountUtilityBody(car,root,key,level) {
  if(!utilityTrial(key))return ()=>{};
  const {body,paint,mats,tex}=car,bike=body.userData.bike;
  const road=key==='road';
  const old=[],moved=[],restore=[],own=new Set();
  const map=carPanorama([256,1024,2048][level]);
  function material(color,metalness,roughness) {
    const m=new THREE.MeshStandardMaterial({color,roughness,metalness,side:THREE.DoubleSide,envMap:map});
    own.add(m);
    return m;
  }
  const slots={
    paint,dark:material(0x1c2026,.24,.46),metal:material(0x9ea6af,.78,.26),
    stripe:material(0xf3f4f6,.1,.38),rubber:mats.rubber,saddle:mats.seat,disc:mats.disc,
    rim:road?material(0x272d38,.48,.34):mats.alu,chain:material(0x696d72,.75,.36)
  };
  // 保留遊戲的材質物件，換漆、金屬漆和拉花選項會即時生效。
  const saved=['tSide','tFront','tTop','tRear','uUnderY','uWell','uWellR'].map(k=>[tex.U[k],tex.U[k].value]);
  for(const k of ['uWell','uWellR'])tex.U[k].value=tex.U[k].value.clone();
  bakedMasks(tex);
  const original=[paint,mats.chrome,mats.alu,mats.rotor].map(m=>[m,m.envMap,m.envMapIntensity,m.side]);
  for(const [m] of original){
    m.envMap=map;m.envMapIntensity=m===paint?1.12:1.6;
    if(m===paint)m.side=THREE.DoubleSide;
    m.needsUpdate=true;
  }
  body.traverse(o=>{
    if(o.userData.utilityStock||o.parent===body&&['paint','inside','glass'].includes(o.name)){
      old.push([o.parent,o,o.parent.children.indexOf(o)]);
    }
  });
  for(const [,o] of old)o.removeFromParent();
  root.name=key+['-normal','-high','-ultra'][level];
  car.trialRoot=root;
  body.add(root);
  const parents={bars:bike.bars,crank:bike.crank,wheelR:bike.wheels[0],wheelF:bike.wheels[1]};
  for(const o of root.children.slice()){
    const [group,name]=o.name.split('_');
    o.material=slots[name];
    // 直接沿用原轉軸和腳踏。切換畫質時把手與車輪可能仍在轉動。
    const parent=parents[group];
    if(parent){
      if(group!=='bars')o.position.copy(parent.position).negate();
      parent.add(o);
      moved.push(o);
    }
  }
  // 對齊保留的配件。後貨架的下端仍鎖在輪軸，平台移到輪胎上緣以上。
  function offset(o,x,y,z=0){
    const pos=o.position.clone();
    o.position.add(new THREE.Vector3(x,y,z));
    restore.push(()=>o.position.copy(pos));
  }
  for(const o of bike.group.children){
    if(o.userData.utilityPart==='reflector')offset(o,road?.044:.018,road?.009:.004);
    if(o.userData.utilityPart==='bottle'){
      offset(o,road?-.010:-.034,road?.018:.056);
      // 下管和水壺之間加一支固定座，握住瓶底。
      o.geometry.computeBoundingBox();
      const center=o.geometry.boundingBox.getCenter(new THREE.Vector3()).add(o.position);
      const a=road?.702:.556;
      const cage=new THREE.Mesh(new THREE.BoxGeometry(.157,.037,.026),slots.dark);
      cage.rotation.z=a;
      cage.position.copy(center);
      cage.position.x+=Math.sin(a)*.044;
      cage.position.y-=Math.cos(a)*.044;
      root.add(cage);
    }
  }
  const rack=car.wings.rack,deck=road?.456:.545,raise=road?.246:.224;
  const bars=rack.children[0],before=bars.geometry,g=before.clone(),p=g.attributes.position;
  const axle=road?.336:.365;
  for(let i=0;i<p.count;i++){
    const y=p.getY(i),t=Math.min(1,Math.max(0,(y-axle-.015)/(deck-axle-.022)));
    p.setY(i,y+t*raise);
  }
  g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
  bars.geometry=g;
  restore.push(()=>{bars.geometry=before;g.dispose();});
  offset(rack.children[1],0,raise);
  return look=>{
    for(const o of moved){look?.forgetCarPart(o);root.add(o);}
    root.removeFromParent();
    root.traverse(o=>o.geometry?.dispose());
    for(const m of own)m.dispose();
    for(const [m,envMap,envMapIntensity,side] of original){
      Object.assign(m,{envMap,envMapIntensity,side});m.needsUpdate=true;
    }
    map.dispose();
    for(const [u,value] of saved)u.value=value;
    for(const undo of restore)undo();
    for(const [parent,o,i] of old){
      parent.add(o);
      parent.children.splice(i,0,parent.children.pop());
    }
    delete car.trialRoot;
  };
}
