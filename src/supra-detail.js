// A80 超高畫質。車身座標 x 往前、y 往上、z 往右，單位公尺。
import * as THREE from 'three';
import { rimCyl, rimMerge } from './parts.js';
import { carPanorama, carContact } from './car-detail.js';
import { sportDepth, sculptBody } from './rear-shape.js';
import { bodyDepthBuffer } from './body-panels.js';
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

// 原廠尾翼為拱形一體翼。用原件的翼型斷面，從柱腳向上漸張、越過圓角後朝中央拱起。
function supraHardware(car) {
  const wing=car.wings.stock.children[0], base=wing.geometry;
  const geo=wing.geometry=base.clone(), p=geo.attributes.position;
  for(let i=0;i<p.count;i++) {
    const x=p.getX(i), y=p.getY(i), z=p.getZ(i);
    const t=THREE.MathUtils.smoothstep(y,.881,1.124);
    p.setXYZ(i,x+t*((x+2.02)*.24-.022),y+t*(.017+.031*(1-(z/.66)**2)),
      z*(1+.048*t)+Math.sign(z)*.015*Math.sin(Math.PI*t));
  }
  geo.computeVertexNormals();
  const mirrors=[];
  for(const mount of car.body.children.filter(o=>o.name==='a80-mirror')) {
    const sign=Math.sign(mount.position.z);
    const old=mount.children.slice();
    mount.remove(...old);
    mirrors.push({mount,old});
    // 從迎風面到後緣沿車長放樣，鏡片比黑色膠邊內縮，鏡殼內側接到傾斜的底座。
    function loft(mat,rings,stem=false) {
      const n=40, g=new THREE.PlaneGeometry(1,1,n,rings.length-1), pos=g.attributes.position;
      const squircle=a=>Math.sign(a)*Math.abs(a)**.58;
      rings.forEach(([d,u,h,w,r],j)=>{
        for(let i=0;i<=n;i++) {
          const a=i*2*Math.PI/n, q=w*squircle(Math.cos(a)), v=r*squircle(Math.sin(a));
          const x=stem?u+q:d-.21*q, z=stem?d:u+q;
          pos.setXYZ(j*(n+1)+i,x/1.3,(h+v+.057*q)/1.3,sign*z/1.3);
        }
      });
      if(sign>0) {
        const ix=g.index.array;
        for(let i=0;i<ix.length;i+=3) [ix[i],ix[i+1]]=[ix[i+1],ix[i]];
      }
      g.computeVertexNormals();
      mount.add(new THREE.Mesh(g,mat));
    }
    loft(car.paint,[[.095,.14,.022,0,0],[.088,.142,.023,.042,.021],
      [.061,.151,.024,.077,.041],[.015,.158,.027,.095,.051],
      [-.036,.159,.028,.098,.052],[-.061,.159,.028,.095,.05],
      [-.065,.159,.028,.091,.047]]);
    loft(car.mats.black,[[-.064,.159,.028,.092,.048],[-.069,.159,.028,.089,.045],
      [-.069,.159,.028,.084,.04],[-.06,.159,.028,.083,.039]]);
    loft(car.mats.mirrorGlass,[[-.064,.159,.028,.084,.041],[-.065,.159,.028,.059,.028],[-.066,.159,.028,0,0]]);
    loft(car.paint,[[-.016,.012,-.045,.067,.027],[.039,.008,-.04,.053,.023],
      [.079,.007,-.021,.042,.02],[.106,.008,.004,.048,.023]],true);
  }
  return ()=>{
    wing.geometry=base;
    geo.dispose();
    for(const {mount,old} of mirrors) {
      for(const o of mount.children) o.geometry.dispose();
      mount.clear().add(...old);
    }
  };
}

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
  const vents=car.tex.U.uSupraVents={value:0};
  function syncKit() {
    sport.visible = car.noses.bomex.visible;
    stock.visible = !sport.visible;
    vents.value = sport.visible ? 1 : 0;
  }
  car.setKit = k => { kit(k); syncKit(); };
  syncKit();
  const map = carPanorama(), shadow = carContact(car);
  const saved = [paint,glass,mats.chrome,mats.alu,mats.rotor].map((m,i)=>{
    const state = [m,m.envMap,m.envMapIntensity];
    m.envMap = map;
    m.envMapIntensity = [1.38,2.05,2.6,2,1.6][i];
    m.needsUpdate = true;
    return state;
  });
  const glassColor=glass.color.clone();
  glass.color.setHex(0x14242a);
  glass.defines.A80_GLASS=1;
  paint.defines.SUPRA_OPTICS = 1;
  car.setFinish = (k='stock') => {
    finish(k);
    if (k === 'stock') Object.assign(paint,{roughness:.245,metalness:.39,clearcoatRoughness:.047});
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
  const red=material(0xd30910,.19,.144,'1.55,0.015,0.005'), ruby=material(0x750507,.32,.18,'0.46,0.005,0.002');
  const amber=material(0xff7309,.24,.27), white=material(0xe2e5e8,.35,.23);
  const lens=material(0x394756,.68,.083,'2.6,2.48,2.2'), reflector=material(0xd3d8df,.72,.16,'1.3,1.25,1.12');
  const clear=material(0x8496a5,.15,.038);
  Object.assign(clear,{transparent:true,opacity:.145,depthWrite:false,forceSinglePass:true});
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
  const sideDepth=bodyDepthBuffer([body.getObjectByName('paint').geometry,car.noses.stock.geometry],622,220,'side');
  const backX=sportDepth(body.getObjectByName('paint').geometry);
  const noseX=sportDepth(car.noses.bomex.geometry);
  const stockX=sportDepth(car.noses.stock.geometry);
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
  // 原廠風口內，水平葉片前緣吃光，立柱退在後面。預留上下內壁厚度。
  for(const y of [.235,.267,.299]) {
    surface(black,(t,v)=>vec(2.205-.032*v-.037*(2*t-1)**2,y+.007*v,.921*t-.4605),48,3,stock);
    bead(bezel,t=>vec(2.205-.037*(2*t-1)**2,y,.921*t-.4605),.0035,stock);
  }
  for(const z of [-.34,-.12,.12,.34])
    add(black,new THREE.BoxGeometry(.024,.11,.007).translate(2.186-.13*z*z,.262,z),stock);
  bead(black,t=>vec(stockX(1,Math.max(.005,Math.abs(1.548*t-.774)),.532)+.002,.532,1.548*t-.774),.0022,stock,96);
  // 改裝前下巴向前延伸，進氣口下面一條折邊連到兩側。
  const lip=(t,v)=>{
    const z=.835*(2*t-1);
    return nose(z,.154+.029*v,.038-.035*v);
  };
  surface(black,lip,96,5,sport);
  bead(bezel,t=>lip(t,0),.007,sport,72);
  bead(black,t=>nose(1.55*t-.775,.544,.002),.003,sport,72);
  for (const s of [-1,1]) {
    const front=(z,y,d)=>vec(.001*supraSection(supraHead.map(row=>supraSection(row,(z-.3)*20)),(y-.56)*50)+d,y,s*z);
    housing(front,[[.327,.581],[.361,.654],[.421,.699],[.586,.713],[.706,.704],[.76,.672],
      [.771,.618],[.748,.567],[.684,.551],[.476,.552],[.362,.557]],.546,.63,true,steel);
    // 內側大反光碗、中間魚眼、外側小燈。銀圈內再嵌黑色遮光環。
    for (const [z,y,r,h] of [[.43,.623,.082,.058],[.582,.63,.068,.054],[.704,.62,.046,.042]]) {
      const ring=(m,...profile)=>lathe(m,front,z,y,r,h,profile);
      ring(bezel,[1,.009],[.98,.017],[.9,.025],[.85,.025]);
      ring(silver,[.92,.024],[.88,.028],[.82,.025]);
      ring(black,[.83,.025],[.76,.018],[.001,.012]);
      ring(reflector,[.76,.019],[.68,.023],[.57,.018],[.41,.016],[.18,.022],[0,.023]);
      if (z>.5) ring(lens,[.61,.021],[.57,.027],[.41,.032],[.22,.035],[0,.036]);
      else ring(lens,[.26,.023],[.19,.03],[0,.032]);
      ring(silver,[.72,.022],[.685,.024]);
      // 下半圈反射碗有切面，上緣保留遮光罩。
      for(let j=0;j<14;j++) surface(j%2?steel:silver,(t,v)=>{
        const a=Math.PI*(1+(j+t)/14), f=.79+.18*v;
        return front(z+r*f*Math.cos(a),y+h*f*Math.sin(a),.021+.006*v+.003*Math.sin(t*Math.PI));
      },2,2);
      // 鏡片上緣反光與反射碗的放射刻紋。
      surface(white,(t,v)=>{
        const a=.69+1.34*t, f=.43+.043*v;
        return front(z+r*f*Math.cos(a),y+h*f*Math.sin(a),.035);
      },14,1);
      if (z<.5) {
        for (let j=0;j<32;j++) surface(steel,(t,v)=>{
          const a=(j+t*.46)*tau/32, f=.32+.32*v;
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
      ring(silver,[1,.019],[.97,.023],[.946,.02]);
      ring(rim,[.946,.02],[.916,.024],[.88,.02]);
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
    const side=(x,y,d)=>vec(x,y,s*(sideDepth((x+1.1)*200,y*200)+d));
    housing(side,[[-.915,.482],[-.857,.48],[-.787,.442],[-.756,.369],[-.776,.292],
      [-.854,.274],[-.913,.326],[-.932,.403]],-.843,.379);
    for(let i=0;i<4;i++) {
      const y=.323+i*.036;
      surface(steel,(t,v)=>side(-.886+t*(i===3 ? .087 : .106),y+v*.006,.012+v*.003),5,1);
    }
    // 只有改裝套件才有梯形排熱口和斜葉片，原廠前蓋連續光滑。
    const hood=(x,z,d)=>vec(x,.823-.231*(x-1.6)-.024*Math.min(1,z/.53)+d,s*z);
    for (const [x,z,w] of [[1.664,.082,.24],[1.638,.409,.165]]) {
      for(let j=0;j<4;j++) {
        surface(black,(t,v)=>hood(x+.026*j+.017*v-.025*t,z+t*w,.005+.007*v),8,1,sport);
        surface(steel,(t,v)=>hood(x+.026*j+.017-.025*t+.003*v,z+t*w,.012-.005*v),8,1,sport);
      }
    }
    // 方向燈沿著保桿轉角。兩個車頭下緣的曲率不同。
    const corner=(z,y,d)=>vec(.001*supraSection([2204,2176,2140,2091,2019,1908],(z-.6)*20)+d,y,s*z);
    housing(corner,[[.687,.476],[.703,.508],[.755,.506],[.77,.477],[.759,.448],[.697,.447]],.728,.477,false,amber,sport);
    for (let i=0;i<9;i++) surface(white,(t,v)=>corner(.703+.006*i+.0016*v,.457+.04*t,.011),4,1,sport);
    const bumper=(z,y,d)=>vec(stockX(1,z,y)+d+.002,y,s*z);
    housing(bumper,[[.587,.427],[.602,.468],[.723,.465],[.74,.43],[.731,.394],[.603,.39]],.664,.43,false,amber,stock);
    housing(bumper,[[.59,.365],[.605,.38],[.737,.379],[.721,.304],[.702,.267],[.629,.249],[.609,.276]],.663,.322,false,black,stock);
    // 透明轉向燈罩內的稜鏡、兩側琥珀色燈泡與葉子板側標。
    for(let j=0;j<21;j++) {
      const z=.604+.006*j;
      surface(j<7 || j>14 ? silver : amber,(t,v)=>bumper(z+.0055*v,.402+.052*t,.015+.003*v),6,2,stock);
    }
    const marker=side;
    housing(marker,[[1.645,.499],[1.667,.516],[1.759,.513],[1.773,.493],
      [1.751,.477],[1.661,.48]],1.71,.495,false,amber);
    for(let j=0;j<12;j++) {
      surface(amber,(t,v)=>marker(1.665+.008*j+.004*v,.486+.018*t,.012+.003*v),3,1);
    }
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
    // 改裝下導流板。原廠保桿下緣連續收圓。
    surface(black,(t,v)=>back(s*(.06+.453*t),.254+.046*v,.012+.019*v),26,3,sport);
    for (const z of [.17,.34]) add(bezel,new THREE.BoxGeometry(.14,.064,.014).rotateZ(.16).translate(-2.199,.242,s*z),sport);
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
  for (const [parent,batch] of batches) for(const [m,parts] of batch) {
    const mesh=new THREE.Mesh(rimMerge(parts),m);
    if (m===clear) mesh.renderOrder=2;
    parent.add(mesh);
  }
  const undoHardware=supraHardware(car);
  const undoBody=sculptBody(car,'supra');
  return look=>{
    undoBody();
    undoHardware();
    look?.forgetCarPart(shadow);
    delete car.tex.U.uSupraVents;
    delete glass.defines.A80_GLASS;
    glass.color.copy(glassColor);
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
    // 原廠五輻輪心向內收，靠輪唇的轉角向兩側展開。
    const arm=new THREE.Shape();
    arm.moveTo(.047,-.046);
    arm.bezierCurveTo(.101,-.04,.12,-.028,rim-.074,-.033);
    arm.quadraticCurveTo(rim-.033,-.036,rim-.021,-.077);
    arm.lineTo(rim-.017,.077);
    arm.quadraticCurveTo(rim-.033,.036,rim-.074,.033);
    arm.bezierCurveTo(.12,.028,.101,.04,.047,.046);
    arm.closePath();
    const g=new THREE.ExtrudeGeometry(arm,{depth:.016,bevelSize:.006,bevelThickness:.006,bevelSegments:4,curveSegments:12});
    const p=g.attributes.position;
    for(let j=0;j<p.count;j++) {
      const f=(p.getX(j)-.05)/(rim-.05);
      p.setZ(j,z-.055+.021*Math.sin(f*2.1)-2.4*p.getY(j)**2+p.getZ(j));
    }
    g.computeVertexNormals();
    face.push(g.rotateZ(a));
    const x=.052*Math.cos(a+Math.PI/5), y=.052*Math.sin(a+Math.PI/5);
    dark.push(rimCyl(.012,.014,.005,16,z-.031,x,y));
    lip.push(rimCyl(.008,.009,.012,6,z-.028,x,y));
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
