// 車體座標以公尺為單位。前輪中心、車頂、前保桿、肩線高度取自各車的車身。
import * as THREE from 'three';
import { rimMerge } from './parts.js';
import { DOOR_FIT } from './doors.js';

const BODY_SECTIONS = {
  //           前輪    前緣    車頂   肩線  輪眉外擴  引擎蓋分件線起終點與寬度
  supra:     [1.213, 2.28, 1.27, .759, .042,  .89, 2.01, .673, .538],
  gtr:       [1.29,  2.30, 1.35, .81,  .046,  .91, 2.09, .647, .592],
  gc8:       [1.28,  2.14, 1.40, .796, .038,  .87, 1.92, .695, .611],
  aventador: [1.15,  2.39, 1.14, .657, .051, 1.07, 2.18, .586, .309],
  chiron:    [1.37,  2.26, 1.16, .689, .043, 1.01, 2.04, .506, .231],
  jesko:     [1.35,  2.25, 1.18, .687, .038, 1.01, 2.02, .597, .472],
  sp3:       [1.21,  2.27, 1.14, .681, .044, 1.04, 2.05, .504, .398]
};

// 保留後保桿與燈座的曲面，沿車門向前延伸肩線。所有相接的鈑件、車燈與飾條都使用同一個位移場。
export function bodyProfile(key,rear) {
  const [axle,end,roof,belt,flare]=BODY_SECTIONS[key];
  const step=(a,b,x)=>{
    const t=Math.max(0,Math.min(1,(x-a)/(b-a)));
    return t*t*(3-2*t);
  };
  const band=(t,a,b,c,d)=>step(a,b,t)*step(d,c,t);
  const crest=(t,w)=>step(w,0,Math.abs(t));
  return (x,y,z,shell,out)=>{
    if(x<-.81) rear(x,y,z,shell,out); else out.set(0,0,0);
    if(x< -1.37 || y<.09) return out;
    const w=Math.abs(z), side=Math.sign(z);
    const nose=step(end-.51,end-.115,x);
    const bonnet=band(x,.69,1.13,end-.46,end-.113)*step(.48,.686,y);
    const fender=band(x,axle-.72,axle-.21,axle+.24,end-.16);
    const flank=band(x,-1.37,-.79,.661,axle-.14);
    const rocker=step(.645,.832,w)*band(y,.11,.178,belt+.026,belt+.144);
    const u=step(.65,2.22,x);
    let dx=0,dy=0,dz=0;
    if(y>roof-.2) {
      // 車頂中央微拱，玻璃跟著走，車窗下緣和後視鏡安裝點保持原位。
      out.y=.017*step(roof-.2,roof-.04,y)*band(x,-1.12,-.54,.05,.84)*step(.649,.08,w);
      return out;
    }
    switch(key) {
      case 'supra':
        // 長鼻、圓弧燈窩，橢圓大開口兩側留出飽滿的保桿柱。
        dx=.052*crest(y-.492,.116)-.053*band(y,.184,.25,.416,.486)*step(.52,.38,w)
          -.04*band(w,.514,.61,.781,.844)*band(y,.242,.31,.392,.455)
          -.024*crest(y-.622,.097)*band(w,.302,.426,.711,.828)
          +.046*crest(y-.168,.074)-.077*w*w;
        dy=.036*crest(w,.49)+.012*crest(w-.465+.133*u,.067)-.026*crest(w-.541+.113*u,.136);
        dz=.024*crest(y-.703+.042*x,.134)-.045*crest(y-.409-.05*x,.242)
          -.045*crest(x+.667,.314)*crest(y-.38,.182)+.031*crest(y-.212,.086);
        break;
      case 'gtr':
        // 直線上緣、凹進去的中冷器、兩道短側進氣槽，避免把中央牌照折彎。
        dx=.037*crest(y-.542,.088)*step(.194,.28,w)-.072*band(y,.216,.283,.419,.508)*step(.392,.304,w)
          -.054*band(w,.382,.439,.647,.752)*band(y,.22,.277,.463,.524)
          -.041*band(y,.571,.625,.718,.768)*step(.268,.384,w)
          +.039*crest(y-.176,.081)-.058*w*w;
        dy=.027*step(.437-.145*u,.309-.145*u,w)+.018*crest(w-.455+.179*u,.073)
          -.018*crest(w-.543+.16*u,.111);
        dz=.024*crest(y-.754+.029*x,.075)-.031*band(y,.273,.401,.59,.721)
          +.035*crest(y-.228,.073)-.021*crest(x-.625,.251)*crest(y-.43,.195);
        break;
      case 'gc8':
        // 進氣斗四周的斜肩、窄水箱罩、向前突出的兩塊霧燈蓋。
        dx=-.037*step(.346,.26,w)*band(y,.57,.616,.692,.763)+.035*crest(y-.54,.083)
          +.045*band(w,.272,.39,.549,.644)*crest(y-.366,.153)
          -.062*step(.371,.273,w)*band(y,.213,.285,.432,.514)
          +.041*crest(y-.216,.067)-.073*w*w;
        // 車牌面與格柵內層有不同深度，固定牌照座的平面。
        dx+=(-.018-dx)*step(.239,.177,w)*band(y,.23,.289,.442,.502);
        dy=.024*crest(w,.399)+.013*crest(w-.514+.113*u,.144)-.012*crest(w-.409+.067*u,.15);
        dz=.019*crest(y-.731+.031*x,.078)-.027*crest(y-.423,.229)
          +.012*crest(y-.512+.017*x,.048)+.026*crest(y-.226,.074);
        break;
      case 'aventador':
        // 三角車鼻、斜切的雙側風道與剪刀門下方往後輪抬高的折線。
        dx=.042*step(.475,.047,w)*crest(y-.47,.19)
          -.104*band(w,.304,.481,.731,.884)*band(y,.154,.237,.392-.101*w,.482-.09*w)
          -.043*step(.477,.28,w)*crest(y-.256,.117)+.043*crest(y-.145,.07)-.041*w;
        dy=.022*crest(w,.154)-.039*crest(w-.437+.193*u,.164)+.026*crest(w-.598+.237*u,.087);
        dz=.027*crest(y-.594+.118*x,.081)-.076*crest(y-.418+.138*x,.186)
          -.033*crest(x+.528,.341)*crest(y-.485,.206)+.041*crest(y-.229+.05*x,.074);
        // 側風道的兩片直立金屬葉片保持筆直，折線止於進氣口前緣。
        dz*=step(-.56,-.22,x+.68*(y-.3));
        break;
      case 'chiron':
        // 馬蹄中網向前，兩側的四層前進氣口往內，門板向後收進 C 形弧線。
        dx=.026*step(.296,.18,w)*band(y,.103,.19,.648,.744)
          -.087*band(w,.243,.391,.782,.912)*band(y,.182,.259,.41,.512)
          +step(.178,.332,w)*(.029*crest(y-.483,.083)-.02*crest(y-.566,.082)+.04*crest(y-.171,.068));
        dy=.029*crest(w,.103)-.038*crest(w-.376+.14*u,.18)+.021*crest(w-.627+.096*u,.117);
        dz=.026*crest(y-.659+.036*x,.104)-(.042+.053*step(.43,-.733,x))*crest(y-.482,.242)
          +.033*crest(y-.204,.095);
        break;
      case 'jesko':
        // 兩側突出的小鼻翼包住中央低位導風口。燈帶上方接隆起的輪拱。
        dx=-.084*step(.826,.662,w)*band(y,.146,.205,.322,.472)
          +.043*crest(y-.427-.074*w,.113)+.047*crest(y-.137,.071)
          -.035*crest(y-.567,.124)*step(.725,.866,w);
        dy=-.052*crest(w,.473)+.029*crest(w-.56+.065*u,.092)-.018*crest(w-.674,.076);
        dz=-.076*band(y,.179,.367,.537,.673)*step(.668,-.065,x)
          +.022*crest(y-.652+.064*x,.059)+.043*crest(y-.209,.076);
        break;
      case 'sp3':
        // 低車鼻與高聳輪峰之間的深槽。側面像沙漏，車門下方有一道反折。
        dx=.039*crest(y-.448-.09*w,.088)-.093*band(y,.174,.232,.353,.452)*step(.8,.543,w)
          -.046*crest(y-.36,.166)*step(.55,.76,w)+.034*crest(y-.146,.067);
        dy=-.051*crest(w-.413+.039*u,.246)+.029*crest(w-.721,.152)+.013*crest(w,.2);
        dz=.029*crest(y-.683+.05*x,.108)-.093*crest(y-.414+.111*x,.242)
          +.032*crest(y-.202,.092);
        break;
    }
    // 前輪拱連到引擎蓋，輪心與胎面維持原尺寸。車身中段收腰，側裙下緣再向外翻。
    const shoulder=fender*step(.519,.77,w);
    out.x+=nose*dx*band(y,.09,.132,.712,.824);
    const crown=key==='aventador'?band(y,.678,.819,.876,.994):band(y,.452,.73,.876,.994);
    out.y+=bonnet*dy+.034*shoulder*crown;
    out.z+=side*(flank*rocker*dz+flare*shoulder*band(y,.166,.477,.748,.974));
    return out;
  };
}

// 內門板的三角形比車殼大，不能只照各頂點的高度內縮。沿車長每 5 公分
// 找出整片門板需要的最大退讓量，讓扶手、喇叭和門板一起退到外殼內側。
export function cabinProfile(offset,key) {
  const belt=BODY_SECTIONS[key][3];
  const inset=new Float32Array(49), tmp=new THREE.Vector3();
  for(let i=0;i<inset.length;i++) {
    const x=i*.05-1.35;
    for(let j=0;j<=24;j++) {
      offset(x,.18+j*.022,.865,true,tmp);
      inset[i]=Math.max(inset[i],-tmp.z);
    }
  }
  const smooth=THREE.MathUtils.smoothstep;
  return (x,y,z,shell,out)=>{
    out.set(0,0,0);
    const w=Math.abs(z);
    if(w<=.55 || x<=-1.35 || x>=1.05 || y>=belt+.098 || y<=.12) return out;
    const u=(x+1.35)*20, i=Math.min(inset.length-2,Math.floor(u));
    const amount=THREE.MathUtils.lerp(inset[i],inset[i+1],u-i);
    const depth=(amount*1.08+.008*smooth(amount,0,.019))*smooth(w,.55,.79);
    out.z=-Math.sign(z)*depth*smooth(y,.12,.238)*(1-smooth(y,belt-.057,belt+.098));
    return out;
  };
}

// 朝車頭、車側及引擎蓋投影，逐三角形取最外層。車身左右對稱，側面與上方只存半邊。
export function bodyDepthBuffer(geometries,W,H,view) {
  const end=view==='end', top=view==='top';
  const data=new Float32Array(W*H*(end?2:1));
  const X=(p,i)=>end?p.getX(i):top?p.getY(i):Math.abs(p.getZ(i));
  const Y=(p,i)=>top?p.getZ(i)*200:p.getY(i)*200;
  const Z=(p,i)=>end?p.getZ(i)*200:(p.getX(i)+(top?-.6:1.1))*200;
  for(const geometry of geometries) {
    const p=geometry.attributes.position, I=geometry.index?.array;
    for(let i=0;i<(I?.length ?? p.count);i+=3) {
      const a=I?I[i]:i, b=I?I[i+1]:i+1, c=I?I[i+2]:i+2;
      const x=X(p,a), dx=X(p,b)-x, ex=X(p,c)-x;
      if(end ? Math.abs(x)<1.36 : x<.42) continue;
      const z=Z(p,a), y=Y(p,a), zb=Z(p,b), yb=Y(p,b), zc=Z(p,c), yc=Y(p,c);
      const dz=zb-z, dy=yb-y, ez=zc-z, ey=yc-y, det=dz*ey-ez*dy;
      if (Math.abs(det)<1e-7) continue;
      const z0=Math.max(0,Math.ceil(Math.min(z,zb,zc))),z1=Math.min(W-1,Math.max(z,zb,zc));
      const y0=Math.max(0,Math.ceil(Math.min(y,yb,yc))),y1=Math.min(H-1,Math.max(y,yb,yc));
      for(let j=y0;j<=y1;j++) for(let k=z0;k<=z1;k++) {
        const u=((k-z)*ey-(j-y)*ez)/det, v=((j-y)*dz-(k-z)*dy)/det;
        if(u<-.00001||v<-.00001||u+v>1.00001) continue;
        const idx=(x<0?W*H:0)+j*W+k;
        data[idx]=Math.max(data[idx],Math.abs(x+u*dx+v*ex));
      }
    }
  }
  return (u,v,back=false)=>{
    const j=Math.floor(v),k=Math.floor(u);
    const i=(back?W*H:0)+j*W+k;
    const a=THREE.MathUtils.lerp(data[i],data[i+1],u-k);
    const b=THREE.MathUtils.lerp(data[i+W],data[i+W+1],u-k);
    return THREE.MathUtils.lerp(a,b,v-j);
  };
}

// 鈑件接縫、翻邊和門把先在原廠車身取樣，再套用同樣的彎曲，避免直線穿過曲面。
export function bodyTrim(car,key,root,offset,shell) {
  const [start,tip,wide,narrow]=BODY_SECTIONS[key].slice(5);
  const coupe=['supra','gtr','gc8'].includes(key);
  const sideMap=bodyDepthBuffer([shell],426,220,'side');
  const hoodMap=bodyDepthBuffer(key==='supra'?[shell,car.noses.stock.geometry]:[shell],351,200,'top');
  const frontMap=key==='supra'||key==='gtr'?null:bodyDepthBuffer([shell],228,214,'end');
  const V=(x,y,z)=>new THREE.Vector3(x,y,z);
  const clamp=THREE.MathUtils.clamp;
  const paint=[],black=[],steel=[],rubber=[];
  function strip(parts,fn,n=40,m=2) {
    const g=new THREE.PlaneGeometry(1,1,n,m), p=g.attributes.position;
    for(let i=0;i<=n;i++) for(let j=0;j<=m;j++) {
      const a=fn(i/n,j/m);
      p.setXYZ(j*(n+1)+i,a.x,a.y,a.z);
    }
    g.computeVertexNormals();
    parts.push(g);
  }
  function bead(parts,fn,r=.003,n=44) {
    const path=new THREE.CatmullRomCurve3(Array.from({length:n+1},(_,i)=>fn(i/n)));
    parts.push(new THREE.TubeGeometry(path,n,r,6));
  }
  function bend(x,y,z) {
    return offset(x,y,z,true,V()).add(V(x,y,z));
  }
  const D=DOOR_FIT[key];
  // 依鈑件上的門縫延長開門的切口，讓立體門把隨門板一起轉。
  if(coupe) car.body.userData.doorEdge={supra:-.455,gtr:-.598,gc8:-.493}[key];
  for(const sign of [-1,1]) {
    const side=(x,y,d)=>{
      const z=sideMap((x+1.1)*200,y*200);
      const p=bend(x,y,sign*clamp(z,D.zOut-.093,D.zOut+.082));
      p.z+=sign*d;
      return p;
    };
    const hood=(x,z,d)=>{
      const y=hoodMap((x-.6)*200,z*200);
      const p=bend(x,y,sign*z);
      p.y+=d;
      return p;
    };
    const front=(z,y,d)=>{
      // R34 的原廠風口是空的，用兩側同高的外框弧度跨過開口。
      const x=key==='gtr'?2.315-z*z/12:frontMap(Math.max(.005,z)*200,y*200);
      const p=bend(x,y,sign*z);
      p.x+=d;
      return p;
    };
    // 前蓋兩側收邊，外側是一道翻起的烤漆折面，內側為接縫。
    const edge=(t,v)=>{
      const x=start+(tip-start)*t;
      const z=wide+(narrow-wide)*t**(key==='aventador'?1.12:1.55);
      return hood(x,z+.023*v,.003+.006*Math.sin(Math.PI*v)*Math.sin(Math.PI*t));
    };
    bead(rubber,t=>edge(t,0),.0033,64);
    strip(paint,edge,64,5);
    // 下緣分成進門踏板、向外凸出的側裙和底面，末端往後輪前方上揚。
    const length=key==='aventador'?.685:key==='sp3'?.722:.777;
    const sill=(t,v)=>{
      const x=length*(1-2*t), rise=(coupe?.035:.077)*t**5;
      const y=(coupe?.218:.21)+rise-.045*v;
      const lip=.011+(coupe?.022:.043)*Math.sin(Math.PI*t)+.016*v;
      return side(x,y,lip);
    };
    strip(coupe?paint:black,sill,60,5);
    strip(black,(t,v)=>{
      const p=sill(t,1);
      p.z-=v*.086*sign;
      p.y+=v*.006;
      return p;
    },60);
    bead(steel,t=>sill(t,.92),.003);
    if(coupe) {
      // 覆蓋原本平面的把手凹槽。把手的上半部拱起，下方留出手指的空間。
      const [x,y,w,h]=key==='gtr'?[-.395,.809,.104,.026]:
        key==='gc8'?[-.35,.812,.093,.032]:[-.318,.886,.068,.021];
      const handle=(t,v,d)=>{
        const a=t*2*Math.PI,c=Math.cos(a),s=Math.sin(a),r=v*(c**6+s**6)**(-1/6);
        return side(x+w*r*c,y+h*r*s,d);
      };
      strip(black,(t,v)=>handle(t,v,.004),36,3);
      bead(rubber,t=>handle(t,1,.006),.004,36);
      strip(paint,(t,v)=>side(x+w*(1-2*t)*.935,y+h*(.8-.89*v),.006+.014*Math.sin(Math.PI*t)*Math.sin(2.34*v)),28,6);
      bead(steel,t=>side(x+w*(.79-1.58*t),y+h*.458,.009+.01*Math.sin(t*Math.PI)),.0018,20);
    } else {
      // 車門下的導風面：前段收窄，接近後輪時向上展開。
      const blade=(t,v)=>{
        const x=.604-(key==='jesko'?.807:key==='aventador'?1.062:1.235)*t;
        const y=.277+.032*t+(key==='jesko'?.056:key==='aventador'?.18:.115)*t**3;
        return side(x,y+(.016+.048*t)*v*(key==='jesko'?1-t**7:1),.003+.022*Math.sin(Math.PI*v)*Math.sin(t*Math.PI));
      };
      strip(paint,blade,48,6);
      bead(black,t=>blade(t,0),.004);
    }
    // 各車進氣口的底邊和內壁。SUPRA 的兩種前保桿各自有不同的進氣口。
    if(key!=='supra') {
      const [a,b,y,rise]={
        gtr:[.403,.697,.239,.009],gc8:[0,.298,.265,.015],
        aventador:[.471,.785,.227,.023],chiron:[.364,.817,.231,.013],
        jesko:[.022,.729,.194,.017],sp3:[.011,.606,.205,.039]
      }[key];
      const chin=(t,v)=>front(a+(b-a)*t,y+rise*t*t-.028*v,.005+.036*v);
      strip(black,chin,48,4);
      bead(coupe?paint:steel,t=>chin(t,1),.004);
    }
  }
  // 同材質的曲面一次繪製，並隨車身換色。
  for(const [pieces,color,metalness,roughness] of [[paint,0xffffff,.38,.23],[black,0x0d1218,.38,.36],
    [steel,0x606974,.8,.3],[rubber,0x11131a,.04,.74]]) {
    const material=new THREE.MeshStandardMaterial({color,metalness,roughness,side:THREE.DoubleSide,envMap:car.paint.envMap});
    if(pieces===paint) material.color=car.paint.color;
    const mesh=new THREE.Mesh(rimMerge(pieces),material);
    mesh.name='body-panels';
    root.add(mesh);
  }
}
