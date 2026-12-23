// A80 超高畫質。車身座標 x 往前、y 往上、z 往右，單位公尺。
import * as THREE from 'three';
import { rimCyl, rimMerge } from './parts.js';
import { carPanorama, carContact } from './car-detail.js';
import { sportDepth } from './sport-detail.js';
import { nightU } from './masks.js';

// 由 body-q 的剖面量得。燈罩同時繞過葉子板、向上接引擎蓋，兩個方向都要連續。
function supraSection(a,t) {
  const i = THREE.MathUtils.clamp(Math.floor(t),0,a.length-2);
  const f = THREE.MathUtils.clamp(t-i,0,1), p = a[i], q = a[i+1];
  const u = (q-(a[i-1] ?? (2*p-q)))/2, v = ((a[i+2] ?? (2*q-p))-p)/2;
  return p + f*(u + f*(3*(q-p)-2*u-v + f*(2*(p-q)+u+v)));
}
const supraHead = [
  [2216,2216,2215,2213,2204,2194,2175,2152,2117,2071,2004,1894],
  [2207,2206,2205,2201,2193,2182,2165,2141,2109,2063,1997,1887],
  [2195,2194,2192,2188,2180,2168,2152,2129,2098,2053,1987,1876],
  [2177,2176,2174,2169,2162,2150,2133,2112,2083,2038,1972,1857],
  [2149,2148,2146,2142,2134,2122,2107,2088,2062,2019,1951,1832],
  [2106,2104,2101,2095,2088,2079,2068,2056,2036,1992,1922,1794],
  [2055,2050,2043,2036,2032,2026,2019,2014,2001,1955,1885,1744],
  [2001,1992,1981,1975,1972,1969,1964,1963,1951,1905,1835,1676],
  [1942,1933,1922,1915,1912,1910,1905,1904,1891,1842,1773,1589]
];

export function detailSupra(car) {
  const {paint,glass,mats,body} = car;
  const root = new THREE.Group(), sport = new THREE.Group();
  root.name = 'supra-ultra';
  sport.name = 'supra-bomex';
  const stock = new THREE.Group(), wingBolts = new THREE.Group();
  stock.name = 'supra-stock';
  root.add(sport,stock,wingBolts);
  body.add(root);
  const kit = car.setKit, finish = car.setFinish, wing = car.setWing;
  wingBolts.visible = car.wings.gt.visible;
  car.setWing = k => { wing(k); wingBolts.visible = car.wings.gt.visible; };
  function syncKit() {
    sport.visible = car.noses.bomex.visible;
    stock.visible = !sport.visible;
  }
  car.setKit = k => { kit(k); syncKit(); };
  syncKit();
  const map = carPanorama(), shadow = carContact(car);
  const saved = [paint,glass,mats.chrome,mats.alu,mats.rotor].map((m,i)=>{
    const state = [m,m.envMap,m.envMapIntensity];
    m.envMap = map;
    m.envMapIntensity = [1.15,1.26,2.6,2,1.6][i];
    m.needsUpdate = true;
    return state;
  });
  paint.defines.SUPRA_OPTICS = 1;
  car.setFinish = (k='stock') => {
    finish(k);
    if (k === 'stock') Object.assign(paint,{roughness:.22,metalness:.31,clearcoatRoughness:.085});
  };
  car.setFinish(paint.userData.finish);

  // 依材質合併成批，每顆燈的稜紋不會多出一批繪製。
  const batches = new Map();
  function material(color,metalness,roughness,glow) {
    const m = new THREE.MeshStandardMaterial({color,metalness,roughness,side:THREE.DoubleSide,envMap:map});
    if (glow) {
      m.userData.lamp = true;
      m.onBeforeCompile = sh => {
        sh.uniforms.uNight = nightU(paint);
        sh.fragmentShader = 'uniform float uNight;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uNight * vec3('+glow+');');
      };
      m.customProgramCacheKey = ()=>'supra-'+glow;
    }
    return m;
  }
  const black=material(0x07090c,.14,.6), bezel=material(0x272c34,.56,.28);
  const silver=material(0xd5d7d9,.79,.23), steel=material(0x737b84,.68,.33);
  const red=material(0xc50a12,.24,.21,'1.55,0.015,0.005'), ruby=material(0x6a030a,.3,.3,'0.46,0.005,0.002');
  const amber=material(0xff7309,.24,.27), white=material(0xe2e5e8,.35,.23);
  const lens=material(0x43546c,.5,.14,'2.6,2.48,2.2'), reflector=material(0xd3d8df,.72,.16,'1.3,1.25,1.12');
  const clear=material(0x263647,.06,.06);
  Object.assign(clear,{transparent:true,opacity:.14,depthWrite:false,forceSinglePass:true});
  function add(m,geo,parent=root) {
    if (!batches.has(parent)) batches.set(parent,new Map());
    const batch = batches.get(parent);
    if (!batch.has(m)) batch.set(m,[]);
    batch.get(m).push(geo);
  }
  const vec = (x,y,z)=>new THREE.Vector3(x,y,z);
  const tau=2*Math.PI;
  function surface(m,point,n,k,parent) {
    const g = new THREE.PlaneGeometry(1,1,n,k), pos=g.attributes.position;
    for (let j=0;j<=k;j++) for (let i=0;i<=n;i++) {
      const p=point(i/n,j/k);
      pos.setXYZ(j*(n+1)+i,p.x,p.y,p.z);
    }
    g.computeVertexNormals();
    add(m,g,parent);
  }
  // 旋轉截面，每一圈的高度都從相同的鈑件曲面起算。
  function lathe(m,at,x,y,rx,ry,profile,n=32) {
    surface(m,(t,v)=>{
      const [r,d]=profile[Math.round(v*(profile.length-1))];
      return at(x+rx*r*Math.cos(t*tau),y+ry*r*Math.sin(t*tau),d);
    },n,profile.length-1);
  }
  function housing(at,points,x,y,cover=false,base=black,parent=root) {
    const curve = new THREE.CatmullRomCurve3(points.map(([a,b])=>vec(a,b,0)),true);
    const outline = curve.getPoints(64);
    function section(m,profile) {
      surface(m,(u,v)=>{
        const p=outline[Math.round(64*u)], [f,h]=profile[Math.round(v*(profile.length-1))];
        return at(x+(p.x-x)*f,y+(p.y-y)*f,h);
      },64,profile.length-1,parent);
    }
    section(base,[[1,-.003],[1,.008],[.975,.012],[.95,.009],[.8,.008],[.6,.008],[.4,.008],[.2,.008],[0,.008]]);
    section(bezel,[[.966,.012],[.945,.016],[.917,.012]]);
    if (cover) section(clear,[[.963,.016],[.88,.032],[.73,.042],[.55,.046],[.3,.048],[0,.049]]);
  }
  const backX=sportDepth(body.getObjectByName('paint').geometry);
  const noseX=sportDepth(car.noses.bomex.geometry);
  const back=(z,y,d)=>vec(backX(-1,Math.max(.005,Math.abs(z)),y)-d,y,z);
  const nose=(z,y,d)=>vec(noseX(1,Math.max(.005,Math.abs(z)),y)+d,y,z);
  function bead(m,fn,r,parent=root,n=36) {
    const path=new THREE.CatmullRomCurve3(Array.from({length:n+1},(_,i)=>fn(i/n)));
    add(m,new THREE.TubeGeometry(path,n,r,6),parent);
  }
  // 行李廂與保桿接縫、第三煞車燈，保留兩側尾燈中間的鈑件。
  bead(black,t=>back(1.57*t-.785,.662+.012*(2*t-1)**2,.002),.0035,root,78);
  surface(bezel,(t,v)=>back(.343*t-.1715,.859+v*.022,.006),36,3);
  bead(red,t=>back(.298*t-.149,.87,.012),.006);
  bead(black,t=>back(.35*t-.175,.715-.007*Math.sin(Math.PI*t),.002),.004);
  // 前下巴向前延伸，進氣口下面一條折邊連到兩側。
  const lip=(t,v)=>{
    const z=.835*(2*t-1);
    return nose(z,.154+.029*v,.038-.035*v);
  };
  surface(black,lip,96,5,sport);
  bead(bezel,t=>lip(t,0),.007,sport,72);
  bead(black,t=>nose(1.55*t-.775,.544,.002),.003,sport,72);
  for (const s of [-1,1]) {
    const front=(z,y,d)=>vec(.001*supraSection(supraHead.map(row=>supraSection(row,(z-.3)*20)),(y-.56)*50)+d,y,s*z);
    housing(front,[[.342,.588],[.38,.64],[.446,.681],[.602,.693],[.735,.69],[.789,.668],
      [.8,.624],[.775,.585],[.717,.568],[.52,.561],[.39,.565]],.568,.633,true);
    // 內側大反光碗、中間魚眼、外側小燈。銀圈內再嵌黑色遮光環。
    for (const [z,y,r,h] of [[.446,.619,.078,.046],[.6,.625,.067,.044],[.732,.623,.039,.033]]) {
      const ring=(m,...profile)=>lathe(m,front,z,y,r,h,profile);
      ring(steel,[1,.009],[.98,.017],[.9,.025],[.85,.025]);
      ring(silver,[.92,.024],[.88,.028],[.82,.025]);
      ring(black,[.83,.025],[.76,.018],[.001,.012]);
      ring(reflector,[.76,.019],[.68,.023],[.57,.018],[.41,.016],[.18,.022],[0,.023]);
      if (z>.5) ring(lens,[.61,.021],[.57,.027],[.41,.032],[.22,.035],[0,.036]);
      else ring(lens,[.26,.023],[.19,.03],[0,.032]);
      ring(white,[.72,.022],[.69,.024]);
      // 鏡片上緣反光與反射碗的放射刻紋。
      surface(white,(t,v)=>{
        const a=.69+1.34*t, f=.43+.043*v;
        return front(z+r*f*Math.cos(a),y+h*f*Math.sin(a),.035);
      },14,1);
      if (z<.5) {
        for (let j=0;j<18;j++) surface(steel,(t,v)=>{
          const a=(j+t*.38)*tau/18, f=.32+.32*v;
          return front(z+r*f*Math.cos(a),y+h*f*Math.sin(a),.024);
        },1,2);
      }
    }
    const rear=(z,y,d)=>{
      const x = supraSection([2190,2191,2195,2201,2207,2212,2214,2215,2214,2210,2204,2194,2178,2150,2104],z*20-2);
      const h=y-.78;
      return vec(-.001*x+.62*h+(h<0?2.5:5.5)*h*h-.72*d,y,s*z);
    };
    housing(rear,[[.16,.765],[.18,.823],[.234,.848],[.447,.851],[.669,.84],[.745,.81],
      [.763,.762],[.73,.71],[.64,.692],[.34,.692],[.209,.698]],.455,.77,true);
    for (const [i,z] of [.245,.39,.534,.672].entries()) {
      const ring=(m,...profile)=>lathe(m,rear,z,.77,i===3 ? .057 : .063,.058,profile);
      const color=[white,red,red,amber][i], rim=[steel,ruby,ruby,amber][i];
      ring(bezel,[1.09,.008],[1.06,.018],[.99,.02]);
      ring(silver,[1,.019],[.95,.023],[.9,.02]);
      ring(rim,[.92,.02],[.87,.026],[.001,.023]);
      ring(color,[.83,.025],[.81,.03],[.73,.03],[.68,.028],[.64,.033],[.5,.034],[.47,.031],[.4,.035],[0,.037]);
      ring(rim,[.35,.036],[.32,.037]);
      for(let j=0;j<28;j++) surface(rim,(t,v)=>{
        const a=(j+.29*t)*tau/28, f=.45+.32*v;
        return rear(z+.058*f*Math.cos(a),.77+.056*f*Math.sin(a),.036-.004*v);
      },2,2);
      surface(white,(t,v)=>{
        const a=.76+1.82*t, f=.79+.033*v;
        return rear(z+.059*f*Math.cos(a),.77+.056*f*Math.sin(a),.038);
      },20,1);
    }
    // 後輪前的進氣口往下收尖，外緣順著側裙抬起。
    const side=(x,y,d)=>vec(x,y,s*(.902-.09*(x+.8)+.15*(y-.44)-.47*(y-.44)**2+d));
    housing(side,[[-.925,.49],[-.855,.489],[-.766,.442],[-.732,.369],[-.756,.297],
      [-.85,.278],[-.902,.31],[-.928,.397]],-.83,.39);
    for(let i=0;i<4;i++) {
      const y=.323+i*.036;
      surface(steel,(t,v)=>side(-.886+t*(i===3 ? .087 : .106),y+v*.006,.012+v*.003),5,1);
    }
    // 引擎蓋排熱口，依開口的梯形做斜葉片。
    const hood=(x,z,d)=>vec(x,.823-.231*(x-1.6)-.024*Math.min(1,z/.53)+d,s*z);
    for (const [x,z,w] of [[1.664,.082,.24],[1.638,.409,.165]]) {
      for(let j=0;j<4;j++) {
        surface(black,(t,v)=>hood(x+.026*j+.017*v-.025*t,z+t*w,.005+.007*v),8,1);
        surface(steel,(t,v)=>hood(x+.026*j+.017-.025*t+.003*v,z+t*w,.012-.005*v),8,1);
      }
    }
    // 方向燈沿著保桿轉角。兩個車頭下緣的曲率不同。
    const corner=(z,y,d)=>vec(.001*supraSection([2204,2176,2140,2091,2019,1908],(z-.6)*20)+d,y,s*z);
    housing(corner,[[.687,.476],[.703,.508],[.755,.506],[.77,.477],[.759,.448],[.697,.447]],.728,.477,false,amber,sport);
    for (let i=0;i<9;i++) surface(white,(t,v)=>corner(.703+.006*i+.0016*v,.457+.04*t,.011),4,1,sport);
    const bumper=(z,y,d)=>vec(.001*supraSection([2190,2164,2129,2081,2014,1910],(z-.6)*20)+d,y,s*z);
    housing(bumper,[[.587,.427],[.602,.468],[.723,.465],[.74,.43],[.731,.394],[.603,.39]],.664,.43,false,amber,stock);
    housing(bumper,[[.59,.365],[.605,.38],[.737,.379],[.723,.325],[.623,.308]],.665,.35,false,black,stock);
    const fog=(z,y,d)=>vec(2.212-(z-.6)*.49-.063*(y-.345)+d,y,s*z);
    for (const [m,a,b,h] of [[black,.056,0,.012],[silver,.046,.04,.018],[reflector,.04,0,.019],[lens,.028,0,.022]]) {
      surface(m,(t,v)=>fog(.6+(a+(b-a)*v)*Math.cos(t*tau),.345+(a+(b-a)*v)*Math.sin(t*tau),h+.004*v),32,1,sport);
    }
    // 橘色轉向燈下方的直立導風孔、橫向紋路與霧燈反光罩。
    const duct=(z,y,d)=>nose(s*z,y,d);
    housing(duct,[[.700,.433],[.755,.43],[.766,.385],[.751,.313],[.705,.318],[.692,.367]],.728,.37,false,black,sport);
    for(let j=0;j<4;j++) bead(steel,t=>duct(.71+t*.117,.335+.023*j,.012),.003,sport,12);
    for(let i=0;i<12;i++) surface(silver,(t,v)=>{
      const a=tau*(i+.53*t)/12, r=.021+.018*v;
      return fog(.6+r*Math.cos(a),.345+r*Math.sin(a),.028-.005*v);
    },3,1,sport);
    // 牌照凹槽兩側倒角和固定扣。
    surface(bezel,(t,v)=>vec(-2.199-.069*v,.451+.17*t,s*(.209+.049*v)),4,3);
    // 後保桿下緣的暗色導流板。
    surface(black,(t,v)=>back(s*(.06+.453*t),.254+.046*v,.012+.019*v),26,3);
    for (const z of [.17,.34]) add(bezel,new THREE.BoxGeometry(.14,.064,.014).rotateZ(.16).translate(-2.199,.242,s*z));
    // GT 翼端板固定螺栓隨尾翼切換。
    for(const x of [-1.82,-1.68]) {
      add(silver,rimCyl(.009,.009,.008,8,s*.882,x,1.285),wingBolts);
    }
  }
  // 右後葉子板的油箱蓋縫。
  const cap = new THREE.CatmullRomCurve3([[-1.97,.748],[-1.947,.774],[-1.812,.774],[-1.79,.753],
    [-1.79,.638],[-1.81,.615],[-1.945,.615],[-1.97,.639]].map(([x,y])=>
    vec(x,y,.89+.15*(x+1.88)-.25*(y-.7)-1.08*(y-.7)**2)),true);
  add(bezel,new THREE.TubeGeometry(cap,48,.0028,6,true));
  const box=(m,x,y,z,w,h,d,parent)=>add(m,new THREE.BoxGeometry(w,h,d).translate(x,y,z),parent);
  // 中冷器位於真正的開口後方，原廠套件保留橫柵。
  box(black,2.165,.337,0,.008,.163,.975,sport);
  for(let i=0;i<13;i++) box(steel,2.175,.264+i*.012,0,.013,.005,.934,sport);
  for (const sign of [-1,1]) box(silver,2.177,.339,sign*.464,.018,.14,.016,sport);
  // 單出尾管，捲邊和內壁分開。
  const pipe=(m,r,h,x)=>add(m,new THREE.CylinderGeometry(r,r,h,40,1,true).rotateZ(Math.PI/2).translate(x,.266,-.572));
  pipe(steel,.067,.15,-2.25);
  pipe(black,.058,.056,-2.298);
  add(silver,new THREE.TorusGeometry(.062,.005,8,48).rotateY(Math.PI/2).translate(-2.326,.266,-.572));
  add(black,new THREE.CircleGeometry(.059,40).rotateY(-Math.PI/2).translate(-2.294,.266,-.572));
  // 後牌框和牌照燈。車牌是虛構的遊戲編號。
  box(bezel,-2.191,.538,0,.024,.192,.445);
  box(black,-2.204,.539,0,.008,.167,.419);
  const plate=document.createElement('canvas');
  plate.width=512; plate.height=208;
  const ctx=plate.getContext('2d');
  ctx.fillStyle='#151920';ctx.fillRect(0,0,512,208);
  ctx.strokeStyle='#959ba0';ctx.lineWidth=6;ctx.strokeRect(6,6,500,196);
  ctx.fillStyle='#fff8eb';ctx.font='bold 98px sans-serif';ctx.textAlign='center';
  ctx.fillText('BEAU 80',256,141);
  const plateMat=material(0xffffff,.15,.38);
  plateMat.map=new THREE.CanvasTexture(plate);
  plateMat.map.colorSpace=THREE.SRGBColorSpace;
  const tag=new THREE.Mesh(new THREE.PlaneGeometry(.353,.143),plateMat);
  tag.position.set(-2.211,.538,0);
  tag.rotation.y=-Math.PI/2;
  root.add(tag);
  for(const s of [-1,1]) {
    box(steel,-2.211,.611,s*.105,.012,.007,.044);
    box(white,-2.218,.607,s*.105,.005,.005,.035);
  }
  for (const [parent,batch] of batches) for(const [m,parts] of batch) {
    const mesh=new THREE.Mesh(rimMerge(parts),m);
    if (m===clear) mesh.renderOrder=2;
    parent.add(mesh);
  }
  return look=>{
    look?.forgetCarPart(shadow);
    delete paint.defines.SUPRA_OPTICS;
    for (const [m,envMap,envMapIntensity] of saved) {
      Object.assign(m,{envMap,envMapIntensity});
      m.needsUpdate=true;
    }
    car.setKit=kit;
    car.setWing=wing;
    car.setFinish=finish;
    finish(paint.userData.finish);
    const materials=new Set();
    for(const group of [root,shadow]) {
      group.removeFromParent();
      group.traverse(o=>{
        if (!o.isMesh) return;
        o.geometry.dispose();
        materials.add(o.material);
      });
    }
    for(const m of materials) { m.map?.dispose(); m.dispose(); }
    map.dispose();
  };
}

// 五輻深唇輪圈，輪心略凹，切削輪唇與螺帽獨立保留金屬色。
export function supraRim(rim,width,mats) {
  const z=width/2, face=[],lip=[],dark=[];
  for(let i=0;i<5;i++) {
    const a=i*.4*Math.PI;
    const outline=[[.046,-.038],[.106,-.029],[.19,-.027],[rim-.012,-.041],
      [rim-.012,.041],[.19,.027],[.106,.029],[.046,.038]];
    const shape=new THREE.Shape(outline.map(([x,y])=>new THREE.Vector2(x,y)));
    const g=new THREE.ExtrudeGeometry(shape,{depth:.018,bevelSize:.004,bevelThickness:.005,bevelSegments:3});
    const p=g.attributes.position;
    for(let j=0;j<p.count;j++) {
      const f=(p.getX(j)-.05)/(rim-.05);
      p.setZ(j,z-.056+.012*f+p.getZ(j));
    }
    g.computeVertexNormals();
    face.push(g.rotateZ(a));
    const x=.052*Math.cos(a+Math.PI/5), y=.052*Math.sin(a+Math.PI/5);
    dark.push(rimCyl(.012,.014,.005,16,z-.031,x,y));
    lip.push(rimCyl(.008,.009,.012,6,z-.028,x,y));
    for(let j=0;j<5;j++) {
      const b=a+j*2*Math.PI/25,r=rim-.016;
      lip.push(rimCyl(.004,.004,.005,6,z-.011,r*Math.cos(b),r*Math.sin(b)));
    }
  }
  face.push(rimCyl(.075,.088,.025,48,z-.046),rimCyl(.028,.03,.012,32,z-.027));
  dark.push(rimCyl(.022,.024,.006,32,z-.019),new THREE.TorusGeometry(rim-.016,.006,8,64).translate(0,0,z-.018));
  lip.push(new THREE.TorusGeometry(rim-.006,.006,10,80).translate(0,0,z-.009),
    new THREE.TorusGeometry(.03,.003,8,32).translate(0,0,z-.024));
  const group=new THREE.Group();
  for(const [parts,m] of [[face,mats.chrome],[lip,mats.alu],[dark,mats.black]]) group.add(new THREE.Mesh(rimMerge(parts),m));
  return group;
}
supraRim.own=true;
