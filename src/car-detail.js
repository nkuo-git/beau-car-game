import * as THREE from 'three';

// 全景反射貼圖。天空、背光立面、成排窗戶和暖色燈箱在曲面上形成不同寬度的亮帶。
export function carPanorama(width = 2048) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = width / 2;
  const ctx = canvas.getContext('2d');
  ctx.scale(width / 2048, width / 2048);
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

export function carContact(car) {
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
  return shadow;
}
