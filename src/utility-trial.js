// 試玩頁的兩台腳踏車、沙灘車、兩門越野車、三門小越野車及四門皮卡。原檔與改作說明在各車的 -credits.txt。
function utilityTrial(key) {
  return ['road','mtb','k2','p8','z2','jp4'].includes(key);
}

// 只標記玩家車上會被替換的網格。載入失敗、卸下或切畫質期間，原車仍能照常使用。
function prepareUtilityTrial(spec,original,key) {
  // Z2 只更換原先的車殼，讓原廠保桿、越野套件與騎士繼續由 Z2_SPEC 控制。
  // J4 加裝外部零件，保留整套原車網格、黑色硬頂和門片。
  if(!utilityTrial(key)||key==='z2'||key==='jp4')return;
  spec.build=(body,paint,mats)=>{
    const first=body.children.length;
    const kit=original.build(body,paint,mats);
    const bike=body.userData.bike;
    const mark=o=>{o.userData.utilityStock=true;};
    if(bike){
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
    } else {
      const extra=body.children.slice(first);
      for(const [i,o] of extra.entries()){
        if(o.name==='trail')continue;
        // K2 的硬殼備胎、備胎架、原底盤和銀色護板。P8 的方輪弧、拖勾、底盤與備胎。
        if(key==='k2'&&(o.name==='spare'||extra[i-1]?.name==='spare'))continue;
        if(key==='p8'&&(i===0||o.material===mats.rubber))continue;
        if(o.isMesh){
          const g=o.geometry;
          g.computeBoundingBox();
          const size=g.boundingBox.getSize(new THREE.Vector3());
          if(size.x>3&&size.y<.39&&o.material.color.getHex()!==0x1b1c1e)continue;
          if(key==='p8'&&o.material.color.getHex()===0xc8141e){o.userData.utilityPart='hooks';continue;}
        }
        mark(o);
      }
    }
    return kit;
  };
}

function mountUtilityBody(car,root,key,level) {
  const {body,paint,mats,tex,glass}=car,bike=body.userData.bike;
  const overlay=key==='jp4';
  const old=[],moved=[],restore=[],own=new Set();
  const map=carPanorama([256,1024,2048][level]);
  const shadow=!bike && key!=='z2' && level===2 ? carContact(car):null;
  function material(color,metalness,roughness,light) {
    const m=new THREE.MeshStandardMaterial({color,roughness,metalness,side:THREE.DoubleSide,envMap:map});
    if(light)bakedNight(m,light);
    own.add(m);
    return m;
  }
  const slots={
    paint,dark:material(0x1c2026,.24,.46),metal:material(0x9ea6af,.78,.26)
  };
  if(bike){
    Object.assign(slots,{stripe:material(0xf3f4f6,.1,.38),rubber:mats.rubber,saddle:mats.seat,disc:mats.disc,
      rim:key==='road'?material(0x272d38,.48,.34):mats.alu,chain:material(0x696d72,.75,.36)});
  }else{
    if(!overlay){
      const Glass=level===2?THREE.MeshPhysicalMaterial:THREE.MeshStandardMaterial;
      const clear=bakedClear(new Glass({color:0x192b36,metalness:.08,roughness:.06,opacity:glass.opacity,
        side:THREE.DoubleSide,transparent:true,depthWrite:false,envMap:map,envMapIntensity:1.3}));
      own.add(clear);
      car.glass=slots.glass=clear;
      restore.push(()=>{glass.opacity=clear.opacity;car.glass=glass;});
    }
    const lens=bakedClear(material(0x98b6ce,.18,.065));
    Object.assign(lens,{transparent:true,depthWrite:false,opacity:.12,forceSinglePass:true});
    Object.assign(slots,{lens,chrome:material(0xc1c8d0,.84,.18),
      redTail:material(0xcd1017,.27,.18,[1.42,.014,.009]),amber:material(0xff8312,.21,.2),
      bulb:material(0xf6faff,.22,.16,[3.6,3.5,3.45]),reflector:material(0xc5ccd4,.76,.22,[1.42,1.4,1.34])});
    if(key==='k2'){
      body.userData.doorSection=[[-.596,.51],[.54,.51],[.54,1.23],[.31,1.68],[-.596,1.68]];
      restore.push(()=>{delete body.userData.doorSection;});
    }
  }
  // 保留遊戲的材質物件，換漆、金屬漆和拉花選項會即時生效。
  const saved=overlay?[]:['tSide','tFront','tTop','tRear','uUnderY','uWell','uWellR'].map(k=>[tex.U[k],tex.U[k].value]);
  if(!overlay){
    for(const k of ['uWell','uWellR'])tex.U[k].value=tex.U[k].value.clone();
    bakedMasks(tex);
  }
  const original=[paint,mats.chrome,mats.alu,mats.rotor].map(m=>[m,m.envMap,m.envMapIntensity,m.side]);
  for(const [m] of original){
    m.envMap=map;m.envMapIntensity=m===paint?1.12:1.6;
    if(m===paint&&!overlay)m.side=THREE.DoubleSide;
    m.needsUpdate=true;
  }
  if(!overlay)body.traverse(o=>{
    if(o.userData.utilityStock||o.parent===body&&['paint','inside','glass'].includes(o.name)){
      old.push([o.parent,o,o.parent.children.indexOf(o)]);
    }
  });
  for(const [,o] of old)o.removeFromParent();
  root.name=key+['-normal','-high','-ultra'][level];
  car.trialRoot=root;
  body.add(root);
  const parents=bike&&{bars:bike.bars,crank:bike.crank,wheelR:bike.wheels[0],wheelF:bike.wheels[1]};
  for(const o of root.children.slice()){
    const [group,name]=bike?o.name.split('_'):['',o.name];
    o.material=slots[name];
    if(o.material.transparent)o.renderOrder=2;
    if(bike){
      // 直接沿用原轉軸和腳踏。切換畫質時把手與車輪可能仍在轉動。
      const parent=parents[group];
      if(parent){
        if(group!=='bars')o.position.copy(parent.position).negate();
        parent.add(o);
        moved.push(o);
      }
    }else if(name==='paint'&&key!=='z2'){
      // 對齊各車原先的投影座標，模型仍以公尺顯示。
      const s=key==='p8'?.90:.92,y0=overlay?.44:.4;
      o.geometry.translate(0,-y0,0).scale(s,s,s);
      o.position.y=y0;o.scale.setScalar(1/s);
    }
  }
  // 對齊保留的配件。後貨架的下端仍鎖在輪軸，平台移到輪胎上緣以上。
  function offset(o,x,y,z=0){
    const pos=o.position.clone();
    o.position.add(new THREE.Vector3(x,y,z));
    restore.push(()=>o.position.copy(pos));
  }
  if(bike){
    const road=key==='road';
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
  }else if(key==='z2'){
    // 前架避開手把罩和尖鼻，後架跨過長座墊。支腳落在葉子板最高點下方。
    const rack=car.wings.rack.children[0],before=rack.geometry,g=before.clone(),p=g.attributes.position;
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),front=x>0,deck=front?.845:.855;
      const foot=front?(x<.68?.857:.781):(x<-.68?.813:.748);
      if(front)p.setX(i,.625+(x-.50)*(.30/.36));
      p.setY(i,y<deck-.017?foot:y+(front?.075:.081));
    }
    g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
    rack.geometry=g;
    restore.push(()=>{rack.geometry=before;g.dispose();});
  }else if(key==='p8'){
    for(const o of body.children)if(o.userData.utilityPart==='hooks')offset(o,-.036,.077);
  }
  return look=>{
    for(const o of moved){look?.forgetCarPart(o);root.add(o);}
    root.removeFromParent();
    root.traverse(o=>o.geometry?.dispose());
    if(shadow){
      look?.forgetCarPart(shadow);shadow.removeFromParent();
      shadow.geometry.dispose();shadow.material.map.dispose();shadow.material.dispose();
    }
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
