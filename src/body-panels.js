// 車體座標以公尺為單位。前輪中心、車頂、前保桿、肩線高度取自各車的車身。
import * as THREE from 'three';
import { rimMerge } from './parts.js';
import { DOOR_FIT } from './doors.js';

const BODY_SECTIONS = {
  //           前輪    前緣    車頂   肩線  輪眉外擴  引擎蓋分件線起終點與寬度
  supra:     [1.213, 2.28, 1.27, .759, .027,  .89, 1.938, .661, .494],
  gtr:       [1.29,  2.30, 1.35, .81,  .032,  .91, 2.09, .647, .592],
  gc8:       [1.28,  2.14, 1.40, .796, .027,  .87, 1.92, .695, .611],
  aventador: [1.15,  2.39, 1.14, .657, .031, 1.07, 2.18, .586, .309],
  chiron:    [1.37,  2.26, 1.16, .689, .030, 1.01, 2.04, .506, .231],
  jesko:     [1.35,  2.25, 1.18, .687, .029, 1.01, 2.02, .597, .472],
  sp3:       [1.21,  2.27, 1.14, .681, .033, 1.04, 2.05, .504, .398]
};

// 保留後保桿與燈座的曲面，沿車門向前延伸肩線。所有相接的鈑件、車燈與飾條都使用同一個位移場。
export function bodyProfile(key,rear,stockNose=false) {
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
      out.y=.011*step(roof-.2,roof-.04,y)*band(x,-1.12,-.54,.05,.84)*step(.649,.08,w);
      return out;
    }
    switch(key) {
      case 'supra':
        // 長鼻、圓弧燈窩，橢圓大開口兩側留出飽滿的保桿柱。
        dx=.029*crest(y-.492,.139)-.042*band(y,.184,.25,.416,.486)*step(.52,.38,w)
          -.028*band(w,.514,.61,.781,.844)*band(y,.242,.31,.392,.455)
          -.012*crest(y-.622,.097)*band(w,.302,.426,.711,.828)
          +.017*crest(y-.168,.085)-.048*w*w;
        if(stockNose) {
          // 原廠進氣口上沿在方向燈下方。實際把口沿和裡面的格柵往上拉，保留白色下緣。
          const opening=nose*step(.61,.517,w);
          // 收窄中間風口並抬高下緣，保留圓角和兩側車色的支柱。
          out.y+=opening*(.048*band(y,.13,.207,.344,.54)+.026*band(y,.201,.316,.347,.48));
          out.z-=opening*.128*z*band(y,.155,.205,.344,.475);
          dx=.015*crest(y-.484,.158)-.045*band(y,.188,.232,.291,.324)*step(.54,.421,w)
            -.017*band(w,.55,.605,.767,.821)*band(y,.216,.278,.4,.46)-.049*w*w;
        }
        // 雙輪峰之間是一片緩降的引擎蓋，接近鼻尖才加快下收。
        dy=.021*crest(w,.55)-.018*crest(w-.51+.125*u,.201)+.011*crest(w-.685,.135);
        out.y-=.024*band(x,1.37,1.96,2.06,2.245)*step(.584,.776,y)*step(.54,.19,w);
        // 車門下緣的導風溝逐漸升向後煞車進氣口，輪眉上方以柔和的 S 型接回腰線。
        const aft=step(.78,-.82,x);
        const channel=.252+.079*aft**3;
        out.z+=side*step(.69,.826,w)*(
          band(x,-1.03,-.89,.49,.8)*(.011*crest(y-channel+.049,.054)
            -(.008+.034*aft*aft)*crest(y-channel,.055+.063*aft*aft))
          +band(x,-1.37,-.96,.54,1.12)*(.014*crest(y-.832-.043*aft,.092)
            -.009*crest(y-.635,.136)));
        out.y+=band(x,-1.37,-1.08,-.82,-.36)*.015*crest(w-.745,.165)*band(y,.675,.861,.931,1.062);
        dz=.011*crest(y-.703+.042*x,.169)-.018*crest(y-.409-.05*x,.29)
          -.019*crest(x+.68,.31)*crest(y-.38,.164)+.013*crest(y-.212,.115);
        break;
      case 'gtr':
        // 直線上緣、凹進去的中冷器、兩道短側進氣槽，避免把中央牌照折彎。
        dx=.019*crest(y-.542,.111)*step(.194,.28,w)-.055*band(y,.216,.283,.419,.508)*step(.392,.304,w)
          -.038*band(w,.382,.439,.647,.752)*band(y,.22,.277,.463,.524)
          -.023*band(y,.571,.625,.718,.768)*step(.268,.384,w)
          +.021*crest(y-.176,.081)-.036*w*w;
        dy=.021*step(.529-.145*u,.267-.145*u,w)+.008*crest(w-.455+.179*u,.129)
          -.007*crest(w-.549+.16*u,.162);
        // 腰線和整片門板共用變形資料，切換畫質後可還原原廠頂點。
        if(shell && w>=.81 && Math.abs(x)<.89 && y>=.39 && y<=.62)
          out.z+=side*.007*step(0,.24,.89-Math.abs(x))*Math.exp(-(((y-.50+.018*x)/.032)**2));
        dz=.015*crest(y-.754+.018*x,.079)-.018*band(y,.26,.407,.58,.721)
          +.017*crest(y-.228,.083)-.006*crest(x-.625,.27)*crest(y-.43,.222);
        break;
      case 'gc8':
        // 進氣斗四周的斜肩、窄水箱罩、向前突出的兩塊霧燈蓋。
        dx=-.037*step(.346,.26,w)*band(y,.57,.616,.692,.763)+.022*crest(y-.54,.106)
          +.029*band(w,.272,.39,.549,.644)*crest(y-.366,.153)
          -.052*step(.371,.273,w)*band(y,.213,.285,.432,.514)
          +.019*crest(y-.216,.086)-.058*w*w;
        // 車牌面與格柵內層有不同深度，固定牌照座的平面。
        dx+=(-.018-dx)*step(.239,.177,w)*band(y,.23,.289,.442,.502);
        dy=.022*crest(w,.465)+.006*crest(w-.514+.113*u,.168)-.007*crest(w-.409+.067*u,.157);
        dz=.011*crest(y-.731+.02*x,.119)-.018*crest(y-.402,.255)
          +.009*crest(y-.512+.017*x,.041)+.012*crest(y-.226,.108);
        break;
      case 'aventador':
        // 三角車鼻、斜切的雙側風道與剪刀門下方往後輪抬高的折線。
        dx=.028*step(.475,.047,w)*crest(y-.47,.19)
          -.065*band(w,.304,.481,.731,.884)*band(y,.154,.237,.392-.101*w,.482-.09*w)
          -.032*step(.477,.28,w)*crest(y-.256,.117)+.017*crest(y-.145,.07)-.033*w;
        dy=.021*crest(w,.42)-.015*crest(w-.437+.193*u,.208)+.009*crest(w-.598+.237*u,.128);
        dz=.013*crest(y-.611+.102*x,.126)-.035*crest(y-.418+.138*x,.231)
          -.01*crest(x+.528,.37)*crest(y-.485,.24)+.014*crest(y-.229+.05*x,.127);
        // 側風道的兩片直立金屬葉片保持筆直，折線止於進氣口前緣。
        dz*=step(-.56,-.22,x+.68*(y-.3));
        break;
      case 'chiron':
        // 馬蹄中網向前，兩側的四層前進氣口往內，門板向後收進 C 形弧線。
        dx=.026*step(.296,.18,w)*band(y,.103,.19,.648,.744)
          -.061*band(w,.243,.391,.782,.912)*band(y,.182,.259,.41,.512)
          +step(.178,.332,w)*(.013*crest(y-.485,.127)+.018*crest(y-.171,.084));
        dy=.021*crest(w,.18)-.019*crest(w-.376+.14*u,.27)+.014*crest(w-.627+.096*u,.175);
        dz=.012*crest(y-.659+.036*x,.156)-(.013+.04*step(.43,-.733,x))*crest(y-.482,.291)
          +.016*crest(y-.204,.13);
        break;
      case 'jesko':
        // 兩側突出的小鼻翼包住中央低位導風口。燈帶上方接隆起的輪拱。
        dx=-.058*step(.826,.662,w)*band(y,.146,.205,.322,.472)
          +.025*crest(y-.427-.074*w,.141)+.018*crest(y-.137,.079)
          -.016*crest(y-.567,.124)*step(.725,.866,w);
        dy=-.032*crest(w,.468)+.015*crest(w-.56+.065*u,.163)-.009*crest(w-.674,.133);
        dz=-.045*band(y,.179,.367,.537,.673)*step(.668,-.065,x)
          +.013*crest(y-.652+.064*x,.093)+.022*crest(y-.209,.099);
        break;
      case 'sp3':
        // 低車鼻與高聳輪峰之間的深槽。側面像沙漏，車門下方有一道反折。
        dx=.022*crest(y-.448-.09*w,.112)-.061*band(y,.174,.232,.353,.452)*step(.8,.543,w)
          -.025*crest(y-.36,.166)*step(.55,.76,w)+.016*crest(y-.146,.067);
        dy=-.032*crest(w-.413+.039*u,.27)+.021*crest(w-.721,.194)+.009*crest(w,.26);
        dz=.017*crest(y-.683+.05*x,.154)-.053*crest(y-.414+.111*x,.27)
          +.022*crest(y-.202,.128);
        break;
    }
    // 前輪拱連到引擎蓋，輪心與胎面維持原尺寸。車身中段收腰，側裙下緣再向外翻。
    const shoulder=fender*step(.519,.77,w);
    out.x+=nose*dx*band(y,.09,.132,.712,.824);
    const crown=key==='aventador'?band(y,.678,.819,.876,.994):band(y,.452,.73,.876,.994);
    out.y+=bonnet*dy+.021*shoulder*crown;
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
export function bodyDepthBuffer(geometries,W,H,view,origin=1.1) {
  const end=view==='end', top=view==='top';
  const data=new Float32Array(W*H*(end?2:1));
  const X=(p,i)=>end?p.getX(i):top?p.getY(i):Math.abs(p.getZ(i));
  const Y=(p,i)=>top?p.getZ(i)*200:p.getY(i)*200;
  const Z=(p,i)=>end?p.getZ(i)*200:(p.getX(i)+(top?-.6:origin))*200;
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
  // 原始輪孔比胎面大 6 到 10 公分。由原車輪心、胎半徑和外板半徑取樣補上輪眉。
  const arches={
    aventador:[[1.15,.3305,.46],[-1.55,.3555,.482]],
    chiron:[[1.37,.3395,.421],[-1.341,.3555,.438]],
    sp3:[[1.21,.3335,.408],[-1.441,.37,.444]]
  }[key];
  const origin=arches?2.2:1.1;
  const sideMap=bodyDepthBuffer([shell],arches?875:426,220,'side',origin);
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
      const z=sideMap((x+origin)*200,y*200);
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
    if(arches) for(const [axle,r,outer] of arches) {
      // 取車殼實際輪孔以外的樣本。每隔半個分段量一次，濾掉輪孔多邊形的尖角。
      const arc=t=>(1.13*t-.065)*Math.PI;
      const section=t=>{
        const a=arc(t);
        const x=axle+outer*Math.cos(a),y=r+outer*Math.sin(a);
        return clamp(sideMap((x+origin)*200,y*200),.835,1.065);
      };
      const brow=(t,v)=>{
        const a=arc(t), c=Math.cos(a), s=Math.sin(a);
        const end=Math.max(0,-s)/.203;
        let z=section(t);
        if(key==='aventador') {
          const h=1/144;
          z=(section(t-2*h)+2*section(t-h)+3*z+2*section(t+h)+section(t+2*h))/9;
          // 後輪前方緊鄰進氣口，內緣順著外板圓弧，不取樣風道底部。
          z=Math.max(z,axle<0 ? .93 : .895)+.011*(1-v)*Math.max(0,s);
        }
        const radius=THREE.MathUtils.lerp(r+.044,outer,v+(1-v)*end*end);
        const pt=bend(axle+radius*c,r+radius*s,sign*z);
        pt.z+=sign*(.006+.005*Math.sin(Math.PI*v)-.009*v**5-.013*end**3);
        return pt;
      };
      strip(paint,brow,72,5);
      strip(rubber,(t,v)=>{
        const p=brow(t,0);
        p.z-=sign*v*(key==='aventador'?.132:.069);
        return p;
      },72);
    }
    // 前蓋兩側收邊，外側是一道翻起的烤漆折面，內側為接縫。
    const edge=(t,v)=>{
      const x=start+(tip-start)*t;
      const z=wide+(narrow-wide)*t**(key==='aventador'?1.12:1.55);
      return hood(x,z+.014*v,.0015+.003*Math.sin(Math.PI*v)*Math.sin(Math.PI*t));
    };
    bead(rubber,t=>edge(t,0),.0021,64);
    strip(paint,edge,64,5);
    // 下緣分成進門踏板、向外凸出的側裙和底面，末端往後輪前方上揚。
    const length=key==='aventador'?.685:key==='sp3'?.722:.777;
    const sill=(t,v)=>{
      const x=length*(1-2*t), rise=(coupe?.035:.077)*t**5;
      const y=(coupe?.218:.21)+rise-.045*v;
      const lip=key==='supra' ? .003+.005*v : .008+(coupe?.01:.023)*Math.sin(Math.PI*t)+.01*v;
      return side(x,y,lip);
    };
    strip(coupe?paint:black,sill,60,5);
    strip(black,(t,v)=>{
      const p=sill(t,1);
      p.z-=v*.086*sign;
      p.y+=v*.006;
      return p;
    },60);
    bead(steel,t=>sill(t,.92),.0018);
    if(key==='supra') {
      // 下車門翻邊的陰線沿著進氣口下緣往後揚起。
      bead(rubber,t=>side(.729-1.46*t,.247+.047*t**3,.002),.0024);
    }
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
    } else if(key==='jesko'||key==='sp3') {
      // 車門下的導風面：前段收窄，接近後輪時向上展開。
      const blade=(t,v)=>{
        const x=.604-(key==='jesko'?.807:1.235)*t;
        const y=.277+.032*t+(key==='jesko'?.056:.115)*t**3;
        return side(x,y+(.011+.029*t)*v*(key==='jesko'?1-t**7:1),.003+.011*Math.sin(Math.PI*v)*Math.sin(t*Math.PI));
      };
      strip(paint,blade,48,6);
      bead(black,t=>blade(t,0),.004);
    }
    if(key==='aventador') {
      // 前保桿兩端的車色分岔包住黑色風道。厚度跟著外緣收薄，接回側面的折角。
      const fork=(t,v)=>{
        const z=.435+.38*t+v*(.078-.033*t);
        const y=.384-.192*t+v*(.054-.018*t);
        return front(z,y,.035+.029*Math.sin(Math.PI*t)+.007*v);
      };
      strip(paint,fork,40,4);
      strip(paint,(t,v)=>front(.647+.211*t,.309+.065*t+v*(.048-.026*t),.068-.023*t),32,3);
      strip(black,(t,v)=>{
        const p=fork(t,0);
        p.x-=.06*v;
        p.y-=.011*v;
        return p;
      },40);
    }
    const splitter={
      // 半寬、下緣高度、保桿取樣高度、分流板內側曲線。
      chiron:[.835,.112,.218,z=>2.22-.4*z*z-.57*z**6],
      jesko:[.922,.087,.2,z=>2.286-.245*z*z-.24*z**6],
      aventador:[.822,.107,.215,z=>2.273-.205*z*z-.72*z**6],
      sp3:[.784,.13,.231,z=>2.243-.25*z*z-.49*z**6]
    }[key];
    if(splitter) {
      // 分流板的兩端低於前保桿，用往內收的碳纖維曲面封住輪胎前面的空隙。
      const [width,bottom,top,edgeX]=splitter;
      const skirt=(t,v)=>{
        const z=width*t;
        const p=front(z,top,-.012);
        const x=edgeX(z);
        p.x=THREE.MathUtils.lerp(x,p.x,v)-.018*Math.sin(v*Math.PI);
        p.y=THREE.MathUtils.lerp(bottom,top,v);
        return p;
      };
      strip(black,skirt,64,5);
      strip(black,(t,v)=>{
        const p=skirt(1,t);
        p.x-=.12*v;
        return p;
      },10,3);
    }
    // 各車進氣口的底邊和內壁。SUPRA 的兩種前保桿各自有不同的進氣口。
    if(key!=='supra') {
      const [a,b,y,rise]={
        gtr:[.403,.697,.239,.009],gc8:[0,.298,.265,.015],
        aventador:[.471,.785,.227,.023],chiron:[.364,.817,.231,.013],
        jesko:[.022,.729,.194,.017],sp3:[.011,.606,.205,.039]
      }[key];
      const chin=(t,v)=>front(a+(b-a)*t,y+rise*t*t-.021*v,.005+.021*v);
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
