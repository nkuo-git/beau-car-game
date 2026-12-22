// 試玩頁 R34。輪框跟著原有的換框、轉向和煞車系統，車身零件共用車身座標（公尺）。
import * as THREE from 'three';
import { rimCyl, rimLathe, rimMerge } from './parts.js';

function r34Forged(rim, width, mats) {
  const z = width / 2;
  const spokes = [], hardware = [], wells = [];
  // 五對分岔輻條。從內凹的輪心向輪唇拱起，兩側切出倒角。
  for (let i = 0; i < 5; i++) {
    const angle = i * Math.PI * 2 / 5;
    for (const side of [-1, 1]) {
      const shape = new THREE.Shape();
      shape.moveTo(.05, -.004);
      shape.lineTo(.09, .001);
      shape.bezierCurveTo(.145, .014, .185, .038, rim, .041);
      shape.lineTo(rim, .065);
      shape.bezierCurveTo(.18, .054, .12, .027, .056, .022);
      shape.closePath();
      const spoke = new THREE.ExtrudeGeometry(shape, {
        depth: .016, bevelSize: .0025, bevelThickness: .003, bevelSegments: 4, curveSegments: 16
      });
      if (side < 0) spoke.rotateX(Math.PI).translate(0, 0, .016);
      const p = spoke.attributes.position;
      for (let k = 0; k < p.count; k++) {
        const t = THREE.MathUtils.clamp((p.getX(k) - .05) / (rim - .05), 0, 1);
        p.setZ(k, p.getZ(k) + z - .052 + .03 * Math.sin(t * 2.1));
      }
      spoke.computeVertexNormals();
      spokes.push(spoke.rotateZ(angle));
    }
    const x = .055 * Math.cos(angle), y = .055 * Math.sin(angle);
    wells.push(rimCyl(.012, .014, .005, 32, z - .029, x, y));
    hardware.push(rimCyl(.008, .009, .011, 6, z - .023, x, y));
  }
  spokes.push(rimCyl(.074, .084, .024, 80, z - .042));
  hardware.push(rimLathe([[rim - .009, z - .01], [rim - .006, z], [rim, z + .002], [rim + .004, z]], 160));
  wells.push(rimCyl(.031, .034, .009, 64, z - .026));
  hardware.push(new THREE.TorusGeometry(.028, .0018, 8, 64).translate(0, 0, z - .021));
  const group = new THREE.Group();
  for (const [pieces, material] of [[spokes, mats.chrome], [hardware, mats.alu], [wells, mats.black]]) {
    group.add(new THREE.Mesh(rimMerge(pieces), material));
  }
  return group;
}
r34Forged.own = true;

// 全景反射貼圖。天空、背光立面、成排窗戶和暖色燈箱在曲面上形成不同寬度的亮帶。
export function r34Panorama() {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  const sky = ctx.createLinearGradient(0, 0, 0, 1024);
  for (const [height, color] of [[0,'#5278a9'],[.34,'#bcdcfb'],[.49,'#ffe7bd'],[.505,'#504e52'],[.63,'#303440'],[1,'#171c24']]) {
    sky.addColorStop(height, color);
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 2048, 1024);
  for (let i = 0; i < 16; i++) {
    if (i % 5 === 2) continue;
    const left = i * 128, top = 262 + (i * 73 % 160);
    ctx.fillStyle = i % 3 ? '#273547' : '#646575';
    ctx.fillRect(left, top, 126, 514 - top);
    for (let y = top + 6; y < 493; y += 23) {
      for (let x = left + 5; x < left + 116; x += 20) {
        ctx.fillStyle = (x + y) % 13 < 2 ? '#ffc37b' : (i % 2 ? '#62798d' : '#192536');
        ctx.fillRect(x, y, 16, 17);
      }
    }
    ctx.fillStyle = i % 2 ? '#fff1ce' : '#d8ebff';
    ctx.fillRect(left, 474, 124, 6);
  }
  for (const [x,y,w,h] of [[16,204,490,24],[730,160,416,35],[1270,274,300,14],[1730,106,215,64]]) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x,y,w,h);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.mapping = THREE.EquirectangularReflectionMapping;
  return map;
}

export function r34DetailSpec(spec) {
  return { ...spec, wheels: { ...spec.wheels, style: r34Forged } };
}

export function detailR34(car) {
  const { body, paint, glass, mats } = car;
  const weave = document.createElement('canvas');
  weave.width = weave.height = 128;
  const ctx = weave.getContext('2d');
  for (let i=0;i<16;i++) for (let j=0;j<16;j++) {
    const x = i*8, y = j*8;
    const warp = (i+j)%4 < 2;
    const fibre = ctx.createLinearGradient(x,y,x+(warp?8:0),y+(warp?0:8));
    fibre.addColorStop(0,'#47494c');
    fibre.addColorStop(.45,warp?'#e4e6ea':'#999ca3');
    fibre.addColorStop(1,'#57585b');
    ctx.fillStyle = fibre;
    ctx.fillRect(x,y,8,8);
  }
  const carbon = new THREE.CanvasTexture(weave);
  carbon.wrapS = carbon.wrapT = THREE.RepeatWrapping;
  carbon.repeat.set(10,10);
  carbon.anisotropy = 8;
  mats.carbon.map = carbon;
  const map = r34Panorama();
  for (const mat of [paint, glass, mats.chrome, mats.alu, mats.rotor]) mat.envMap = map;
  mats.chrome.envMapIntensity = 3.6;
  mats.chrome.clearcoat = .62;
  mats.chrome.clearcoatRoughness = .16;
  mats.rotor.envMapIntensity = 2.25;
  paint.envMapIntensity = 1.6;

  paint.clearcoatNormalMap = paint.normalMap;
  paint.clearcoatNormalScale.set(.45, .45);
  const finish = car.setFinish;
  car.setFinish = (kind = 'stock') => {
    finish(kind);
    if (kind === 'stock') {
      paint.metalness = .58;
      paint.roughness = .215;
      paint.clearcoatRoughness = .055;
    }
  };
  car.setFinish();
  glass.color.setHex(0x112535);
  glass.ior = 1.48;
  const lens = body.getObjectByName('bk:body:lens');
  lens.material.roughness = .105;
  lens.material.envMapIntensity = .45;
  glass.envMapIntensity = 1.6;
  glass.clearcoat = .45;
  glass.clearcoatRoughness = .04;
  mats.barrelIn.color.setHex(0x33383e);
  mats.caliper.clearcoat = 1;
  const satin = new THREE.MeshStandardMaterial({color:0x96a2aa, metalness:.62, roughness:.35, envMapIntensity:1.5, envMap:map});
  const black = new THREE.MeshStandardMaterial({color:0x101219, metalness:.45, roughness:.34});
  const steel = [], trim = [], polished = [];
  // 前唇背板沿保桿下緣收角，分流板以兩根斜撐連到保桿。
  const apron = new THREE.Shape();
  apron.moveTo(2.09, -.795);
  apron.quadraticCurveTo(2.29, -.795, 2.293, -.62);
  apron.quadraticCurveTo(2.32, 0, 2.293, .62);
  apron.quadraticCurveTo(2.29, .795, 2.09, .795);
  apron.closePath();
  const apronGeo = new THREE.ExtrudeGeometry(apron, {
    depth: .059, bevelThickness: .005, bevelSize: .004, bevelSegments: 3, curveSegments: 24
  });
  body.add(new THREE.Mesh(apronGeo.rotateX(Math.PI/2).translate(0,.21,0),mats.carbon));
  r34Panels(body, trim, steel, polished);
  r34Lamps(body);
  r34Contact(car);
  // 前保桿開口內的中冷器。配合原車頭半徑 6 公尺的弧度。
  const nose = z => 2.305 - z * z / 12;
  for (let i = 0; i < 16; i++) {
    steel.push(new THREE.BoxGeometry(.008,.005,.69).translate(2.273,.268 + i * .015,0));
  }
  for (let i = -5; i <= 5; i++) {
    trim.push(new THREE.BoxGeometry(.006,.233,.003).translate(2.279,.382,i * .063));
  }
  for (const side of [-1,1]) {
    for (let i = 0; i < 3; i++) {
      const vane = new THREE.BoxGeometry(.037,.008,.265);
      vane.rotateZ(-.18).rotateY(side * .096);
      trim.push(vane.translate(nose(.57) - .014,.305 + .035 * i,side * .57));
    }
    polished.push(new THREE.CylinderGeometry(.004,.004,.095,12)
      .rotateZ(.49).translate(2.317,.19,side*.39));
    // 前唇鉚釘、下緣碳纖維分流板。
    for (const z of [.09,.31,.48,.66]) {
      polished.push(rimCyl(.006,.006,.005,8,0).rotateY(Math.PI/2).translate(nose(z) + .002,.244,side*z));
    }
    const fin = new THREE.Shape();
    fin.moveTo(-.87,.157); fin.lineTo(.814,.157); fin.lineTo(.86,.199);
    fin.lineTo(.704,.17); fin.lineTo(-.65,.17); fin.lineTo(-.87,.218); fin.closePath();
    const sill = new THREE.ExtrudeGeometry(fin,{depth:.064, bevelSize:.003, bevelThickness:.003, bevelSegments:3});
    body.add(new THREE.Mesh(sill.translate(0,0,side*.864 - .032), mats.carbon));
    // 後保桿下方的擴散器導片。
    for (const z of [.12,.29,.58]) {
      trim.push(new THREE.BoxGeometry(.31,.073,.012).rotateZ(-.16).translate(-2.128,.203,side*z));
    }
    // 尾燈外緣的金屬細圈沿著凸透鏡表面排列。
    for (const [z,y,r] of [[.636,.795,.101],[.442,.779,.079]]) {
      const x = -2.27 + z*z/14;
      polished.push(new THREE.TorusGeometry(r+.004,.0018,8,96).rotateY(Math.PI/2).rotateY(-side*z/7).translate(x-.003,y,side*z));
    }
  }
  for (const [pieces,material] of [[steel,satin],[trim,black],[polished,mats.alu]]) {
    body.add(new THREE.Mesh(rimMerge(pieces),material));
  }
}

// 由原本的燈罩向內量，讓光圈跟著左右兩側的燈殼後掠。
function r34Lamps(body) {
  const lens = body.getObjectByName('bk:body:lens');
  const ray = new THREE.Raycaster();
  const halo = document.createElement('canvas');
  halo.width = halo.height = 128;
  const ctx = halo.getContext('2d');
  const gradient = ctx.createRadialGradient(64,64,0,64,64,64);
  gradient.addColorStop(0,'#fffceb');
  gradient.addColorStop(.15,'#ffd79eb0');
  gradient.addColorStop(.45,'#ffad5444');
  gradient.addColorStop(1,'#ff9e4000');
  ctx.fillStyle = gradient;
  ctx.fillRect(0,0,128,128);
  const glow = new THREE.SpriteMaterial({map:new THREE.CanvasTexture(halo),
    transparent:true,blending:THREE.AdditiveBlending,depthWrite:false});
  const projector = new THREE.MeshBasicMaterial({color:new THREE.Color(6,4.6,2.8)});
  const white = new THREE.MeshBasicMaterial({color: new THREE.Color(4,3.1,1.9)});
  const alloy = new THREE.MeshStandardMaterial({color:0x777f88,metalness:.85,roughness:.24});
  const rings = [], clips = [];
  const point = new THREE.Vector3();
  const down = new THREE.Vector3(-1,0,0);
  for (const side of [-1,1]) {
    for (const [z,y,r] of [[.745,.677,.034],[.47,.674,.039]]) {
      ray.set(point.set(3,y,side*z),down);
      const hit = ray.intersectObject(lens,false)[0];
      if (!hit) continue;
      const x = hit.point.x - .01;
      if (z > .7) {
        const bulb = new THREE.SphereGeometry(.021,32,16);
        bulb.scale(.4,1,1).translate(x+.001,y,side*z);
        body.add(new THREE.Mesh(bulb,projector));
        const flare = new THREE.Sprite(glow);
        flare.position.set(x+.026,y,side*z);
        flare.scale.set(.37,.24,1);
        flare.renderOrder = 3;
        body.add(flare);
      }
      const yaw = Math.PI/2 - side * z / 6;
      const ring = new THREE.TorusGeometry(r,.0022,10,80,Math.PI*1.68);
      rings.push(ring.rotateZ(.66*Math.PI).rotateY(yaw).translate(x,y,side*z));
      clips.push(new THREE.TorusGeometry(r+.004,.002,8,72).rotateY(yaw).translate(x-.001,y,side*z));
      for (let i=0;i<12;i++) {
        const angle = i*Math.PI/6;
        clips.push(new THREE.BoxGeometry(.003,.006,.005).translate(r+.004,0,0)
          .rotateZ(angle).rotateY(yaw).translate(x,y,side*z));
      }
    }
  }
  if (rings.length) body.add(new THREE.Mesh(rimMerge(rings),white),new THREE.Mesh(rimMerge(clips),alloy));
}

export function r34Contact(car) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.scale(200,200);
  ctx.translate(2.56,1.28);
  function patch(x,z,width,depth,opacity) {
    ctx.save();
    ctx.translate(x,z);
    ctx.scale(width,depth);
    const shade = ctx.createRadialGradient(0,0,0,0,0,1);
    shade.addColorStop(0,'rgba(0,0,0,'+opacity+')');
    shade.addColorStop(.48,'rgba(0,0,0,'+opacity*.75+')');
    shade.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle = shade;
    ctx.fillRect(-1,-1,2,2);
    ctx.restore();
  }
  for (const x of [-1.18,0,1.18]) patch(x,0,1.37,1.12,.84);
  for (const wheel of car.wheels) {
    const {x,z} = wheel.parent.position;
    patch(x,z,.41,.25,.85);
    patch(x,z,.18,.17,1);
  }
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(5.12,2.56),
    new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(canvas),transparent:true,depthWrite:false}));
  shadow.rotation.x = -Math.PI/2;
  shadow.position.y = .005;
  car.car.add(shadow);
}

// 在既有鈑件上收出腰線。只改這台車的頂點，避免換車時重複疊加。
function r34Panels(body, trim, steel, polished) {
  const panel = body.getObjectByName('paint');
  panel.geometry = panel.geometry.clone();
  const {position:p, normal:n} = panel.geometry.attributes;
  const normal = new THREE.Vector3();
  for (let i=0; i<p.count; i++) {
    const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
    if (Math.abs(z)<.81 || Math.abs(x)>.89 || y<.39 || y>.62) continue;
    const dy = y - (.50 - .018*x);
    const swell = .007 * THREE.MathUtils.smoothstep(.89-Math.abs(x),0,.24)
      * Math.exp(-((dy/.032)**2));
    p.setZ(i,z+Math.sign(z)*swell);
    normal.fromBufferAttribute(n,i);
    normal.y += Math.abs(normal.z)*2*dy*swell/(.032**2);
    normal.normalize();
    n.setXYZ(i,normal.x,normal.y,normal.z);
  }

  // 風口下寬上窄，沿著輪拱前方彎曲的保桿做出內壁和凸緣。
  for (const side of [-1,1]) {
    const duct = new THREE.Shape();
    duct.moveTo(-.075,-.112);
    duct.lineTo(.051,-.112);
    duct.quadraticCurveTo(.078,-.112,.073,-.075);
    duct.lineTo(.027,.087);
    duct.quadraticCurveTo(.02,.11,-.009,.11);
    duct.lineTo(-.069,.11);
    duct.quadraticCurveTo(-.084,.11,-.084,.087);
    duct.lineTo(-.09,-.093);
    duct.quadraticCurveTo(-.09,-.112,-.075,-.112);
    const edge = duct.getPoints(10);
    function corner(u,v,h) {
      const x=1.927+u, y=.414+v;
      const z=.885-.15*(x-1.88)-.24*(x-1.88)**2-.46*(y-.464)**2;
      return new THREE.Vector3(x,y,side*(z+h));
    }
    const face = new THREE.ShapeGeometry(duct,10);
    const pos=face.attributes.position;
    for (let i=0;i<pos.count;i++) {
      const v=corner(pos.getX(i),pos.getY(i),.014);
      pos.setXYZ(i,v.x,v.y,v.z);
    }
    if (side<0) {
      const idx=face.index.array;
      for (let i=0;i<idx.length;i+=3) [idx[i],idx[i+1]]=[idx[i+1],idx[i]];
    }
    face.computeVertexNormals();
    trim.push(face);
    const lip = new THREE.CatmullRomCurve3(edge.slice(0,-1).map(v=>corner(v.x,v.y,.013)),true);
    trim.push(new THREE.TubeGeometry(lip,96,.009,8,true));
    for (let i=0;i<5;i++) {
      const y=-.081+i*.036;
      const path = new THREE.LineCurve3(corner(-.082,y,.018),corner(.053-i*.011,y,.018));
      trim.push(new THREE.TubeGeometry(path,6,.0035,6));
    }

    // 保桿角燈的黑色密封框、導風口和直紋反光片。
    const yaw=-side*.095;
    function insert(list,z,y,w,h,d,offset) {
      list.push(new THREE.BoxGeometry(d,h,w).rotateY(yaw)
        .translate(2.305-z*z/12+offset,y,side*z));
    }
    insert(trim,.569,.484,.161,.083,.008,.005);
    insert(steel,.607,.484,.069,.059,.006,.011);
    for (let i=0;i<13;i++) insert(polished,.577+i*.005,.484,.002,.052,.003,.015);
    for (let i=0;i<3;i++) insert(trim,.531,.464+i*.02,.066,.005,.015,.013);
    insert(steel,.568,.484,.004,.074,.006,.012);
  }
  // 遊戲車牌和螺絲，保留中冷器下半部。
  const canvas=document.createElement('canvas');
  canvas.width=768; canvas.height=224;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#edece3'; ctx.fillRect(0,0,768,224);
  ctx.strokeStyle='#25343b'; ctx.lineWidth=6; ctx.strokeRect(9,9,750,206);
  ctx.fillStyle='#162e3a'; ctx.font='bold 144px sans-serif'; ctx.textAlign='center';
  ctx.fillText('BEAU 34',384,168,640);
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.anisotropy=8;
  const plate=new THREE.Mesh(new THREE.PlaneGeometry(.378,.11),new THREE.MeshStandardMaterial({map:texture}));
  plate.rotation.y=Math.PI/2;
  plate.position.set(2.33,.467,0);
  body.add(plate);
  trim.push(new THREE.BoxGeometry(.03,.122,.392).translate(2.314,.467,0));
  for (const z of [-.174,.174]) polished.push(new THREE.CylinderGeometry(.005,.005,.005,6)
    .rotateZ(Math.PI/2).translate(2.332,.467,z));
}
