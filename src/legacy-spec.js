// BRM 2.5i 五門旅行車，左駕。車身尺寸 4.79 × 1.78 × 1.535 公尺，225/50 R17。
import * as THREE from 'three';
import { aeroKit, rimMerge, rimCyl, rimLathe } from './parts.js';
import { LEGACY_LOOK } from './legacy-look.js';

// 17 吋鋁圈：每一對輻條共用輪轂一端，往輪唇分開，背面留給卡鉗。
function LEGACY_rim(rim, w, mats) {
  const z = w / 2, bright = [], dark = [];
  bright.push(rimLathe([[.084,z-.056],[.086,z-.046],[.081,z-.035],[.069,z-.032],
    [.045,z-.031],[.036,z-.027],[.029,z-.027],[.029,z-.038],[0,z-.038]], 50));
  bright.push(rimLathe([[rim-.012,z-.038],[rim-.009,z-.014],[rim-.011,z-.009],[rim-.017,z-.013],[rim-.019,z-.025]], 80));
  dark.push(rimCyl(.028,.028,.012,32,z-.032));
  for (let i = 0; i < 5; i++) {
    const a = i * 2 * Math.PI / 5 + Math.PI / 2;
    for (const s of [-1,1]) {
      const path = new THREE.Shape();
      path.moveTo(.065,s*.001);
      path.lineTo(.09,s*.004);
      path.quadraticCurveTo(.155,s*.027,rim-.012,s*.029);
      path.lineTo(rim-.01,s*.059);
      path.quadraticCurveTo(.154,s*.043,.077,s*.032);
      path.lineTo(.066,s*.022);
      path.closePath();
      const b = new THREE.ExtrudeGeometry(path, { depth:.012, bevelEnabled:true, bevelThickness:.004, bevelSize:.003, bevelSegments:2, curveSegments:5 });
      // 由中心的凹面逐漸拱起
      const p = b.attributes.position;
      for (let k = 0; k < p.count; k++) {
        const t = (p.getX(k)-.065)/(rim-.065);
        p.setZ(k,p.getZ(k)+z-.047+.027*Math.sin(t*1.75)-.002*t);
      }
      b.computeVertexNormals();
      bright.push(b.rotateZ(a));
    }
    const x = .054*Math.cos(a+Math.PI/5), y = .054*Math.sin(a+Math.PI/5);
    dark.push(rimCyl(.012,.011,.005,16,z-.032,x,y));
    bright.push(rimCyl(.0075,.008,.014,6,z-.026,x,y));
  }
  const g = new THREE.Group();
  g.add(new THREE.Mesh(rimMerge(bright),mats.chrome), new THREE.Mesh(rimMerge(dark),mats.black));
  return g;
}
LEGACY_rim.own = true;

const LEGACY_box = (x,y,z,l,h,w) => new THREE.BoxGeometry(l,h,w).translate(x,y,z);
const LEGACY_oval = (x,y,z,l,h,w) => new THREE.SphereGeometry(1,20,10).scale(l,h,w).translate(x,y,z);
function LEGACY_group(...pairs) {
  const g = new THREE.Group();
  for (const [m, list] of pairs) g.add(new THREE.Mesh(rimMerge(list),m));
  return g;
}

function LEGACY_spoiler(mats) {
  const tip = -2.124, lift = .042;
  const b = new THREE.BoxGeometry(1,1,1,5,1,24), p = b.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = .5-p.getX(i), z = p.getZ(i)*1.145, u = (z/.5725)**2;
    p.setXYZ(i, -1.692 + (tip+1.692)*t + .062*u, 1.478 + .008*Math.sin(t*Math.PI) + (lift-.018)*t
      - .048*u + p.getY(i)*(.046-.021*t), z*(1-.04*t));
  }
  b.computeVertexNormals();
  const stop = new THREE.MeshStandardMaterial({color:0x9e0711,roughness:.22,metalness:.22});
  return LEGACY_group([mats.carbon,[b]],
    [mats.black,[LEGACY_box(tip+.011,1.453+lift,0,.029,.023,.36)]],
    [stop,[LEGACY_box(tip-.004,1.455+lift,0,.009,.014,.333)]]);
}

const LEGACY_AERO = {
  front: [[2.384,0],[2.37,.3],[2.314,.53],[2.228,.7],[2.092,.802],[1.924,.867]], back:1.858, y:.179,
  canard: { S:[2.105,.8], t:[-.84,.542], ys:[.324,.259] },
  skirt: { y:.166, x0:-.926, x1:1.024, z0:.78, z1:.898 },
  diff: { x0:-1.74, x1:-2.041, x2:-2.323, y0:.18, y1:.208, y2:.274, w:.615, fin0:-1.869 },
};

export const LEGACY_SPEC = {
  look: LEGACY_LOOK, paint: '#d6dce1', metal: .34, seat: 0x343638,
  wheels: { xf:1.425, xr:-1.325, R:.3284, rim:.2159, trackF:.765, trackR:.77, wF:.225, wR:.225, style:LEGACY_rim },
  wings: {
    stock: 'baked',
    sport: (p,m) => LEGACY_spoiler(m),
  },
  wing: 'stock',
  interior: { dx:.12, cage:false, wheelZ:-.37, dashX:.73, dashY:.934, bench:{ x:-.96, n:3, shelf:false, shelfX:-1.6, shelfY:.706 } },
  build(body,paint,mats) {
    const aero = aeroKit(mats,LEGACY_AERO);
    body.add(aero);
    // 車庫簡易座艙額外加後排頭枕、中央扶手、行李廂地板與方向盤輪轂。
    // 遊戲換上完整座艙時，這些會跟著簡易座艙一起卸下。
    const seats = [-.439,0,.439].map(z => LEGACY_oval(-1.318,1.046,z,.065,.092,.112));
    body.getObjectByName('interior')?.add(LEGACY_group([mats.seat,seats],
      [mats.black,[LEGACY_box(-1.828,.694,0,.845,.048,1.196),LEGACY_box(-.082,.52,0,.454,.102,.187),
        LEGACY_oval(.379,.861,-.37,.053,.073,.087),LEGACY_box(.378,.866,-.37,.032,.04,.335)]]));
    return (kit) => { aero.visible = kit === 'track'; };
  },
  kit: 'stock',
};

// 供離線檢視的前後三分之四角度及側面。
export const LEGACY_CAMS = {
  front34: { a:39, d:6.45, h:1.61, tx:.18, ty:.761, fov:26, rl:0 },
  rear34: { a:143, d:6.38, h:1.53, tx:-.21, ty:.758, fov:26, rl:0 },
  side: { a:90, d:8.3, h:.955, tx:0, ty:.763, fov:21, rl:0 },
};

export const LEGACY_GARAGE = {
  name:'LEGACY', sub:'2013 · 2.5i 自然進氣 · 五門五座',
  paints:[['#d6dce1','冰銀'],['#ecece6','珍珠白'],['#545b65','鐵灰'],['#141619','曜石黑'],
    ['#253e5b','深海藍'],['#66869c','霧藍'],['#882534','酒紅'],['#51594e','森林綠']],
  opts:{
    wing:[['stock','原廠車頂尾翼'],['sport','碳纖維長尾翼'],['none','不要']],
    kit:[['stock','原廠'],['track','賽道']],
    height:[['0','原廠'],['-0.03','降低'],['-0.05','貼地']],
    livery:[['none','不要'],['alpine','山稜線']],
  },
  state:{ paint:'#d6dce1', rim:'chrome', caliper:'#81878b', wing:'stock', kit:'stock', height:'0', livery:'none', tint:'light' },
};
