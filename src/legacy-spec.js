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

// 立體零件跟車身共用顏色，避免再把車門縫、車窗遮罩投到門把與鏡殼上。
function LEGACY_finish(paint) {
  const m = paint.clone();
  m.color = paint.color;
  return m;
}
const LEGACY_box = (x,y,z,l,h,w) => new THREE.BoxGeometry(l,h,w).translate(x,y,z);
const LEGACY_oval = (x,y,z,l,h,w) => new THREE.SphereGeometry(1,20,10).scale(l,h,w).translate(x,y,z);
function LEGACY_tube(pts, r, steps = 16) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  return new THREE.TubeGeometry(c, steps, r, 8);
}
function LEGACY_group(...pairs) {
  const g = new THREE.Group();
  for (const [m, list] of pairs) g.add(new THREE.Mesh(rimMerge(list),m));
  return g;
}

// 後照鏡下方黑色底座、方向燈、內凹鏡框。鏡面朝車尾略轉向駕駛。
function LEGACY_mirror(paint,mats,s) {
  const trim = [
    LEGACY_oval(.665,.975,.801,.078,.055,.034),
    LEGACY_tube([[.686,.96,.785],[.663,.965,.849],[.642,.984,.912]],.026,8),
    LEGACY_oval(.627,1.009,.938,.078,.044,.106),
    LEGACY_oval(.582,1.032,.941,.03,.063,.111),
  ];
  const cover = LEGACY_oval(.639,1.044,.939,.078,.06,.111);
  const signal = LEGACY_tube([[.712,1.03,.921],[.702,1.029,.987],[.674,1.029,1.034],[.636,1.032,1.049]],.006);
  const pane = LEGACY_oval(0,0,0,.01,.051,.096).rotateY(-.085).translate(.554,1.033,.942);
  const group = LEGACY_group([LEGACY_finish(paint),[cover]], [mats.black,trim], [mats.alu,[signal]], [mats.mirrorGlass,[pane]]);
  group.scale.z = s;
  return group;
}

// 尾門上方的擾流板，沿車頂弧度往兩邊下彎，中央留第三煞車燈。
function LEGACY_spoiler(paint,mats,long) {
  const tip = long ? -2.219 : -2.132, lift = long ? .042 : 0;
  const b = new THREE.BoxGeometry(1,1,1,5,1,24), p = b.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = .5-p.getX(i), z = p.getZ(i)*1.145, u = (z/.5725)**2;
    p.setXYZ(i, -1.895 + (tip+1.895)*t + .062*u, 1.478 + .008*Math.sin(t*Math.PI) + (lift-.018)*t
      - .048*u + p.getY(i)*(.046-.021*t), z*(1-.04*t));
  }
  b.computeVertexNormals();
  const stop = new THREE.MeshStandardMaterial({color:0x9e0711,roughness:.22,metalness:.22});
  return LEGACY_group([long ? mats.carbon : LEGACY_finish(paint),[b]],
    [mats.black,[LEGACY_box(tip+.011,1.453+lift,0,.029,.023,.36)]],
    [stop,[LEGACY_box(tip-.004,1.455+lift,0,.009,.014,.333)]]);
}

function LEGACY_details(paint,mats) {
  const c = [], black = [], silver = [], gloss = [];
  // 水箱罩六角外框。橫柵隨保桿弧度向外側往後退。
  const surround = [[2.304,.744,0],[2.291,.742,.22],[2.263,.738,.374],[2.27,.717,.398],
    [2.297,.657,.438],[2.317,.595,.398],[2.35,.524,.348],[2.367,.518,.24],[2.38,.518,0]];
  const bar = (x,y,w,h,d,k) => {
    // 用分段長方體做弧形橫柵，保留平整的反光面。
    const g = new THREE.BoxGeometry(d,h,2*w,1,1,20), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i)-k*p.getZ(i)**2);
    g.computeVertexNormals();
    return g.translate(x,y,0);
  };
  for (const [y,w,x] of [[.56,.377,2.34],[.605,.407,2.332],[.652,.431,2.319],[.697,.416,2.305]]) {
    gloss.push(bar(x-.023,y,w,.031,.061,.237));
    silver.push(bar(x+.009,y+.006,w,.012,.009,.237));
  }
  for (const y of [.265,.301,.337,.373]) black.push(bar(2.319,y,.493-.36*(y-.32),.012,.047,.188));
  for (let j = -4; j <= 4; j++) black.push(LEGACY_box(2.303-.17*(j*.1)**2,.318,j*.1,.045,.158,.01));
  // 前後車牌都留白，沒有商標和字樣。
  black.push(LEGACY_box(2.39,.451,0,.019,.161,.336), LEGACY_box(-2.258,.739,0,.016,.157,.33));
  silver.push(bar(-2.313,.873,.391,.024,.023,-.11));
  gloss.push(LEGACY_box(-2.293,.839,0,.046,.019,.146));
  // 後雨刷與轉軸。弧線跟著後窗往兩側內收。
  black.push(LEGACY_oval(-2.304,.996,0,.034,.03,.03),
    LEGACY_tube([[-2.309,.994,0],[-2.292,1.023,.11],[-2.265,1.065,.291]],.012,9),
    LEGACY_tube([[-2.278,1.053,.103],[-2.262,1.068,.311],[-2.215,1.081,.532]],.007,12));
  for (const s of [-1,1]) {
    const side = (pts) => pts.map(([x,y,z])=>[x,y,s*z]);
    silver.push(LEGACY_tube(side(surround),.012,32));
    // 霧燈外環向兩側傾斜，下緣的銀色飾條包住黑色底座。
    silver.push(new THREE.TorusGeometry(.055,.006,8,40).rotateY(Math.PI/2-s*.51).translate(2.206,.338,s*.663),
      LEGACY_tube(side([[2.285,.423,.554],[2.298,.322,.554],[2.273,.258,.594],[2.182,.253,.719]]),.008));
    black.push(new THREE.TorusGeometry(.063,.01,8,36).rotateY(Math.PI/2-s*.51).translate(2.197,.338,s*.663));
    // 側窗下緣鍍鉻條與四支門把
    silver.push(LEGACY_tube(side([[.735,.941,.8],[.34,.94,.812],[-.17,.955,.815],[-.75,.978,.813],
      [-1.35,1.008,.807],[-1.82,1.038,.785],[-1.947,1.052,.773]]),.006,32));
    for (const [x,y] of [[-.022,.846],[-.922,.884]]) {
      c.push(LEGACY_tube(side([[x-.087,y,.854],[x-.064,y,.874],[x,y+.003,.882],[x+.061,y,.875],[x+.086,y,.854]]),.014,14));
      silver.push(LEGACY_tube(side([[x-.07,y+.005,.884],[x,y+.008,.895],[x+.061,y+.006,.887]]),.0035,10));
    }
    // 行李架沿著車頂縱向裝，前後腳座與鋁合金橫截面分開。
    const rail = side([[-1.836,1.456,.537],[-1.727,1.503,.541],[-1.5,1.526,.544],[-.91,1.545,.545],
      [-.42,1.547,.544],[-.139,1.529,.539],[.086,1.451,.531]]);
    black.push(LEGACY_tube(rail,.023,32));
    silver.push(LEGACY_tube(rail.map(([x,y,z])=>[x,y+.008,z+s*.008]),.017,32));
    for (const [x,y,l] of [[-1.724,1.48,.148],[-.845,1.513,.082],[-.053,1.486,.158]]) {
      black.push(LEGACY_oval(x,y,.539*s,l,.033,.034));
    }
    // 保桿上的感應器
    for (const [x,z] of [[-2.391,.268],[-2.339,.64]]) black.push(LEGACY_oval(x,.481,z*s,.005,.011,.011));
  }
  // 右後葉子板加油口；單邊尾管有暗色內壁。
  // 圓蓋隨鈑金內縮，靠肩線的上緣要比下緣往內。
  const fuel = new THREE.TorusGeometry(.074,.0026,6,48), fp = fuel.attributes.position;
  for (let i = 0; i < fp.count; i++) {
    const y = fp.getY(i);
    fp.setZ(i,fp.getZ(i)+.86+.006*Math.exp(-(((y-.018)/.023)**2))-.008*Math.max(0,y/.074)**3);
  }
  fuel.computeVertexNormals();
  black.push(fuel.translate(-1.578,.85,0));
  silver.push(new THREE.CylinderGeometry(.046,.043,.225,32,1,true).rotateZ(Math.PI/2).translate(-2.218,.242,-.519),
    new THREE.TorusGeometry(.044,.003,8,36).rotateY(Math.PI/2).translate(-2.331,.242,-.519));
  black.push(new THREE.CircleGeometry(.043,32).rotateY(-Math.PI/2).translate(-2.319,.242,-.519));
  return LEGACY_group([LEGACY_finish(paint),c], [mats.black,black], [mats.alu,silver], [mats.gloss,gloss]);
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
  mirror: LEGACY_mirror,
  wings: {
    stock: (p,m) => LEGACY_spoiler(p,m,false),
    sport: (p,m) => LEGACY_spoiler(p,m,true),
  },
  wing: 'stock',
  interior: { dx:.12, cage:false, wheelZ:-.37, dashX:.73, dashY:.934, bench:{ x:-.96, n:3, shelf:false, shelfX:-1.6, shelfY:.706 } },
  build(body,paint,mats) {
    body.add(LEGACY_details(paint,mats));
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
  name:'BRM 旅行車', sub:'2013 · 2.5i 自然進氣 · 五門五座',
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
