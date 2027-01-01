// 江南街近景。沿用街屋原始分戶和招牌資料，只在超高畫質建立近景這一層。
// 局部座標 u 沿門面由右往左，v 往街道。空車格同步停用碰撞，原本的車位負責輾壓和復原。
import * as THREE from 'three';
export function jiangnanDetail(parent, rows, mats, font, colliders=[], upperTiles=[]) {
  const group = new THREE.Group();
  group.name = 'jn-ultra';
  const night = {value:0};
  const materials = {
    base:new THREE.MeshStandardMaterial({roughness:.78}),
    stone:new THREE.MeshStandardMaterial({roughness:.63}),
    metal:new THREE.MeshStandardMaterial({roughness:.33,metalness:.64}),
    glass:new THREE.MeshStandardMaterial({roughness:.12,metalness:.32}),
    glow:new THREE.MeshStandardMaterial({roughness:.44,emissive:0xffcf8c,emissiveIntensity:1.2})
  };
  const batches = new Map(), textures = [];
  const up = new THREE.Vector3(0,1,0);
  const colorOf = c => Array.isArray(c) ? new THREE.Color().setRGB(c[0]/255,c[1]/255,c[2]/255,THREE.SRGBColorSpace) : new THREE.Color(c);
  function add(type,make,mat,p,q,s,c) {
    const key = mat+'-'+type;
    if (!batches.has(key)) batches.set(key,{geo:make(),mat,items:[]});
    batches.get(key).items.push([new THREE.Matrix4().compose(p,q,s),colorOf(c)]);
  }

  // 同張大圖收納店頭及雙面側招，替換近看會糊掉的小字。避免每店一個材質。
  const canvas = document.createElement('canvas');
  canvas.width=4096; canvas.height=2048;
  const ctx=canvas.getContext('2d'), signs=[], panes=[], fronts=[];
  const uv=(x,y)=>[x/canvas.width,1-y/canvas.height];
  let plaque=0,bladeNo=0;
  function paint(shop,side) {
    const [,kind,name,bg,fg,blade]=shop;
    const i=side?bladeNo++:plaque++;
    const [x,y,w,h]=side?[i*192+4,1604,184,436]:[i%5*816+4,Math.floor(i/5)*200+4,808,192];
    const clinic=side && blade.includes('診'), tea=kind==='tea';
    const chicken=name.includes('海南'), pot=name.includes('鍋貼'), bento=name.includes('豐和');
    const colors=[[/紅茶商行/,'112a47','f5ce80'],[/牙醫/,side?'624252':'bd9056',side?'fff5db':'f3d393'],
      [/酸菜魚/,'132c55','ffffff'],[/^雞肉飯$/,'801d22','ffffff'],[/吐司堡/,'c76629','fff8df'],[/福州/,'46243f','fffef6'],[/燒臘/,'ffefce','bb2a20'],[/得甄/,'09499e','ffffff'],
      [/藍舍/,'153e94','ffffff'],[/港味/,'ab191c','fffdf0'],[/小霖/,'108657','ffffff'],
      [/米咖/,'fffdf5','67412d'],[/大腹/,'103a32','f3ce80'],[/飯糰|多睡/,'fffefa','191918'],
      [/早餐/,'f4a0af','662536'],[/春禾/,'14284c','f8d991']].find(t=>t[0].test(name));
    const base=colors?'#'+colors[1]:clinic?'#22476d':chicken?'#eb9416':pot?'#ffe030':bento||name.includes('鮮喝到')?'#fffdf6':'#'+bg;
    const ink=colors?'#'+colors[2]:clinic?'#ffdd91':pot||bento?'#211b16':'#'+fg;
    const red='#af2923', ivory='#fff5d3', gold='#eab254';
    const classic='"Noto Serif TC","Songti TC",serif';
    const rect=(a,b,W,H,color)=>{ctx.fillStyle=color;ctx.fillRect(a,b,W,H);};
    function oval(a,b,r,s,color,t=0) {
      ctx.beginPath();ctx.ellipse(a,b,r,s,t,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
    }
    function text(str,a,b,size,max,color=ink,type=font,weight=900) {
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=weight+' '+size+'px '+type;
      ctx.fillStyle=color;ctx.fillText(str,a,b,max);
    }
    function seal(a,b,str) {
      rect(a-22,b-39,44,78,red);
      text(str[0],a,b-18,31,36,ivory,classic);text(str[1],a,b+17,31,36,ivory,classic);
    }
    // 以餐點輪廓、茶枝和印章辨識店別，不用真商標。
    function sprig(a,b,c) {
      ctx.save();ctx.translate(a,b);ctx.rotate(-.42);
      rect(-2,-28,4,75,c);
      for(const s of [-1,1]) oval(18*s,7*s,24,9,c,-s*.72);
      oval(0,-31,9,20,c);ctx.restore();
    }
    function bowl(a,b,c) {
      oval(a,b,63,28,c);rect(a-66,b-37,132,36,base);rect(a-23,b+25,46,5,c);
      rect(a-65,b-9,130,6,c);
      for(const s of [-1,0,1]) {
        ctx.beginPath();ctx.moveTo(a+25*s,b-16);
        ctx.bezierCurveTo(a+25*s+17,b-32,a+25*s-19,b-39,a+25*s+4,b-57);
        ctx.strokeStyle=c;ctx.lineWidth=5;ctx.stroke();
      }
    }
    ctx.save();ctx.translate(x,y);
    rect(-3,-3,w+6,h+6,base);
    ctx.beginPath();ctx.rect(0,0,w,h);ctx.clip();
    function outlined(str,a,b,n,max) {
      ctx.font='900 '+n+'px '+font;ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.lineJoin='round';ctx.lineWidth=n*.119;ctx.strokeStyle='#15120e';
      ctx.strokeText(str,a,b,max);ctx.fillStyle='#fff';ctx.fillText(str,a,b,max);
    }
    if(chicken) {
      for(let j=6;j<w;j+=18) rect(j,0,3,h,'#261608');
      if(side) [...blade].forEach((v,k)=>outlined(v,92,(k+.5)*h/blade.length,96,152));
      else {
        rect(12,10,172,172,'#171513');
        oval(98,96,76,76,gold);oval(98,96,70,70,'#171513');
        for(let j=0;j<3;j++) oval(55+j*10,94-j*5,8,31,gold,-.55+j*.39);
        oval(99,110,43,29,gold);oval(127,81,16,30,gold,.23);
        for(let j=0;j<3;j++) oval(115+11*j,52-j%2*6,7,10,gold);
        oval(132,73,4,4,'#171513');oval(146,77,11,4,gold);oval(93,105,21,10,'#171513',.42);
        outlined(name,494,95,137,553);
      }
    } else if(pot) {
      ctx.lineWidth=13;ctx.strokeStyle=red;ctx.strokeRect(7,7,w-14,h-14);
      if(side) [...blade].forEach((v,k)=>text(v,92,(k+.5)*h/blade.length,134,149));
      else {
        text(name,404,74,118,745);rect(0,138,w,54,red);
        text('手 工 鍋 貼    ・    水 餃    ・    酸 辣 湯',404,163,33,688,'#fff');
      }
    } else if(bento) {
      if(side) [...blade].forEach((v,k)=>text(v,92,(k+.5)*h/blade.length,98,155,red,classic));
      else {
        text(name,290,95,146,518,ink,classic);
        text('現 做 餐 盒',674,65,42,191,red);text('內 用 外 帶',674,125,42,191,red);
      }
    } else if(name.includes('鮮喝到')) {
      if(side) [...blade].forEach((v,k)=>text(v,92,(k+.5)*h/blade.length,110,151,'#986f27',classic,600));
      else {
        text(name,404,74,106,690,'#996d24',classic,600);
        text('台 灣 茶  ・  原 葉 現 泡',404,155,28,486,'#1d2021');
      }
    } else if(side) {
      const simple=clinic || kind==='clinic' || blade.length>3;
      if(!simple && tea) sprig(92,65,ink);
      else if(!simple) bowl(92,82,ink);
      const offset=simple?18:124, dy=(h-offset-22)/blade.length;
      rect(6,9,5,h-18,ink);rect(w-11,9,5,h-18,ink);
      [...blade].forEach((s,j)=>text(s,92,offset+dy*(j+.5),Math.min(137,dy*.9),148,ink,tea&&!clinic?classic:font));
    } else if(name==='吐司堡') {
      // 沖孔以同一張圖集的明暗孔緣表現，避免逐孔增加模型。
      for(let j=0;j<13;j++) for(let a=9+j%2*7;a<w;a+=15) {
        oval(a,10+j*14,3.3,3.3,'#ec994e');oval(a,9+j*14,3.2,3.2,'#713215');
      }
      text(name,405,100,135,546,'#602c1c');text(name,401,94,135,546);
    } else if(name==='雞肉飯') {
      text(name,404,94,141,585,ink,classic);
    } else if(name.includes('得甄')) {
      const words=name.split(/ +/);
      text(words[0],165,94,127,258,ink,classic);text(words[1]||'烏龍茶',645,94,105,284,ink,classic);
      text('OOLONG',395,74,35,172);text('T E A',395,118,33,146);
    } else if(name.includes('藍舍')) {
      text('BLUE TEA',283,96,86,450,ink,font,600);text(name,656,96,101,223);
    } else if(name.includes('老萊')) {
      ctx.strokeStyle=ink;ctx.lineWidth=5;ctx.strokeRect(11,9,786,174);
      sprig(102,89,ink);text(name,453,82,113,582,ink,classic);
      text('紅 茶   /   冬 瓜 茶',452,154,28,476);
    } else if(name.includes('港味')) {
      for(const a of [65,743]) for(let j=0;j<5;j++) {
        const t=j*1.257;oval(a+24*Math.sin(t),95+24*Math.cos(t),12,23,ink,-t);
      }
      text(name,404,94,113,563,ink,classic);
    } else if(name.includes('小霖')) {
      for(const [r,color] of [[130,'#fff'],[116,'#174b95'],[78,'#fff'],[61,base]]) oval(4,2,r*2,r,color);
      text(name,469,103,114,536);
    } else if(name.includes('大腹')) {
      for(const i of [9,17]) {ctx.strokeStyle=ink;ctx.lineWidth=i===9?6:2;ctx.strokeRect(i,i,w-2*i,h-2*i);}
      text(name,404,96,118,694,ink,classic);
    } else if(name.includes('早餐')) {
      oval(105,96,79,79,ink);oval(105,96,72,72,ivory);
      oval(105,99,44,39,'#ffd451');oval(89,95,4,6,ink);oval(121,95,4,6,ink);
      oval(105,116,13,7,ink);oval(105,112,14,7,'#ffd451');text(name,487,97,124,555);
    } else if(/福州|燒臘|米咖|飯糰|多睡|春禾/.test(name)) {
      text(name,404,96,137,name.includes('燒臘')?508:699,ink,/多睡|春禾/.test(name)?font:classic);
    } else if (tea) {
      if(/熟成|紅茶商行/.test(name)) {
        // 老茶行的細金線與茶葉圓章。
        for(const b of [13,174]) rect(21,b,766,3,ink);
        oval(109,95,69,69,ink);oval(109,95,63,63,base);sprig(109,98,ink);
        text(name,486,79,99,572,ink,classic);text('T A I W A N     B L A C K    T E A',487,148,24,474);
      } else if(/珉茶|上羽林|珍煮/.test(name)) {
        for(let j=0;j<6;j++) oval(52+j*16,124-j*10,13,13,ink);
        text(name,424,92,134,508,ink,classic);seal(724,90,'茶坊');
      } else {
        const light=/台灣茶|多睡/.test(name);
        rect(0,0,147,192,ink);sprig(73,94,base);
        text(name,472,76,105,577,ink,font,700);
        text(light?'原 葉 ・ 現 泡':'T E A    S T U D I O',472,153,29,472);
      }
    } else if (/便當|盒餐|早餐|刈包/.test(name)) {
      for(let j=0;j<16;j++) rect(j*51,0,25,15,ink);
      rect(0,143,w,49,ink);text(name,404,77,111,681,ink,classic);
      text(/早餐|刈包/.test(name)?'元 氣 早 點  ・  現 做':'每 日 現 做  ・  外 帶 餐 盒',404,165,27,602,base);
    } else if(kind==='cart'||/魚|湯/.test(name)) {
      bowl(101,106,ink);text(name,469,95,124,546,ink,classic);
      for(const b of [16,168]) rect(180,b,563,5,ink);
    } else if (/燒臘|港味|韓饗/.test(name)||kind==='wood') {
      for(let j=0;j<34;j++) rect(24*j,0,2,192,'#391c1326');
      for(const a of [41,766]) for(const b of [42,150]) oval(a,b,7,7,gold);
      text(name,405,101,134,630,'#180c0660',classic);text(name,401,95,134,630,ink,classic);
    } else {
      if(kind==='mart') for(const b of [4,160]) {rect(0,b,w,17,ink);rect(0,b+18,w,8,'#cf4278');}
      if(kind==='print') ['#00a4bf','#c92069','#f4ce19','#141319'].forEach((c,j)=>rect(44+j*25,40,23,112,c));
      const tag=({salon:'H A I R    S T U D I O',clinic:'D E N T A L    C L I N I C'})[kind];
      text(name,kind==='print'?464:404,tag?74:95,kind==='mart'?108:123,kind==='print'?584:691,ink,font,tag?600:900);
      if(tag) text(tag,404,155,25,530);
    }
    const shade=ctx.createLinearGradient(0,0,0,h);
    for(const [p,col] of [[0,'#160d0a60'],[.13,'#fff2'],[.52,'#fff0'],[.96,'#140e0b25'],[1,'#fff3']]) shade.addColorStop(p,col);
    rect(0,0,w,h,shade);ctx.restore();
    return [uv(x,y+h),uv(x+w,y+h),uv(x+w,y),uv(x,y)];
  }

  // 江南街兩側，2025 年 5 月街景。店頭的出牆深度、下緣、上緣各自量，
  // 不更動樓版和通行線。窗貼和布條用手繪字，機車擋住的品項只寫大類。
  const shopFit={
    韓饗:[1.52,2.75,3.53],珉茶:[2.02,2.68,3.66],炭烤:[1.91,2.84,3.51],得甄:[2.06,2.68,3.82],
    萊樂:[1.84,3.14,3.85],可布:[2.15,2.67,3.78],八芳:[1.69,2.82,3.92],海南:[1.86,2.72,3.65],
    豐和:[1.57,2.62,3.51],鮮喝:[2.08,2.81,3.99],藍舍:[1.88,2.76,3.63],港味:[1.69,2.73,3.76],早點:[1.56,2.85,3.63],
    上羽:[1.99,2.67,3.97],老萊:[1.76,2.84,3.81],小霖:[1.54,2.72,3.64],米咖:[1.91,2.8,3.94],
    大腹:[2.03,2.67,3.88],沖繩:[1.7,2.75,3.62],一沐:[2.06,2.72,3.8],小辣:[1.59,2.86,3.58],
    春禾:[1.81,2.84,3.75],多睡:[2.21,2.72,3.53],小楠:[1.81,2.86,3.48],
    約好:[1.98,2.63,3.51],通花:[1.58,2.56,3.36],瑞光:[1.7,2.95,3.61],老灶:[1.94,2.52,3.38],
    珍煮:[1.78,2.69,3.72],麥緹:[2.04,2.57,3.66],喜漁:[1.71,2.54,3.46],
    晶典:[1.57,2.87,3.67],涼麵:[1.93,2.77,3.55],吐司:[1.75,2.82,3.63],溫雞:[1.68,2.76,3.51]
  };
  const banners=document.createElement('canvas'), prints=[];
  banners.width=2048;banners.height=1024;
  const lettering=banners.getContext('2d');
  function shopDetail({u,w,name,kind,bg,box,rod,ball,front,main,windowPane}) {
    const [d,low,high]=shopFit[name.slice(0,2)]||[1.64,2.83,3.87];
    const charcoal=0x26262b,steel=0x9faaa6,cream=0xede4d3,wood=0x895634,brass=0xb5854a;
    const color=parseInt(bg,16),side=[-1,1];
    const beam=(x,v,b,t,l,h,c=charcoal)=>box(x,v,b,t,l,h,c,'metal');
    const post=(x,v,t,l,h,c)=>beam(x,v,t,t,l,h,c);
    const table=(x,v,b,t,h,c)=>{
      box(x,v,b,t,h-.054,h,c);
      for(const q of side) for(const r of side) post(x+q*(b/2-.058),v+r*(t/2-.054),.036,.131,h-.054,charcoal);
    };
    function board(x,v,b,y,h,label,base,ink,cloth=false) {
      const n=prints.length, a=(n%4)*512, t=Math.floor(n/4)*128;
      if(t>=1024) throw Error('江南店頭字牌超出圖集');
      const c=lettering;
      c.fillStyle=base;c.fillRect(a,t,512,128);
      c.strokeStyle=ink;c.lineWidth=2;c.strokeRect(a+8,t+7,496,114);
      c.font='bold 72px '+font;c.textAlign='center';c.textBaseline='middle';c.fillStyle=ink;
      c.fillText(label,a+256,t+65,478);
      if(cloth) {
        for(let i=0;i<10;i++) {
          c.fillStyle=i%2?'#fff1':'#0001';c.fillRect(a+i*51,t,44,128);
        }
        beam(x,v,b+.09,.029,y+h,y+h+.028);
        for(const q of side) post(x+q*(b/2-.043),v-.024,.015,y+h,low+.012,charcoal);
      }
      const l=(a+3)/2048,r=(a+509)/2048,top=1-(t+3)/1024,bottom=1-(t+125)/1024;
      const quad=front(x,v,b,y,y+h);
      if(cloth) quad[0].y+=.055;
      prints.push([quad,[[l,bottom],[r,bottom],[r,top],[l,top]]]);
    }
    function awning(span,reach,y,c) {
      const steps=9;
      for(let i=0;i<steps;i++) {
        const v=d+(i+.5)*reach/steps,h=y-.19*i/steps;
        box(u,v,span,reach/steps+.009,h,h+.029,c);
      }
      box(u,d+reach,span,.039,y-.36,y-.16,c);
      for(const q of side){
        const x=u+q*(span/2-.036);
        rod(x,d, y-.51,x,d+reach,y-.2,.017,steel,'metal');
      }
    }
    function door(x,v,b,c) {
      windowPane(x,v,b,.25,2.49);
      for(const q of [-1,0,1]) beam(x+q*b/2,v+.026,.043,.06,.185,2.537,c);
      for(const y of [.182,2.49]) beam(x,v+.026,b,.062,y,y+.055,c);
      for(const q of side) post(x+q*.061,v+.094,.018,1.05,1.47,brass);
    }
    function bundle(x,v,t,h) {
      for(let j=0;j<4;j++){
        box(x,v,t,.32,h+j*.109,h+.101+j*.109,0x222527);
        box(x,v+.164,t*.11,.012,h+j*.109,h+.101+j*.109,0xcbcf43);
      }
      for(const q of side)rod(x+q*.1,v,h+.437,x,v,h+.558,.014,0xbacc47);
    }
    function unit(x,v,b) {
      box(x,v,b,.39,.182,.182+b*.67,0xd7d3c0);
      for(const q of side) beam(x+q*b*.36,v,.07,.4,.125,.18);
      rod(x-b*.085,v+.198,.18+b*.335,x-b*.085,v+.224,.18+b*.335,b*.28,0x555758,'metal',b*.28,18);
      for(let j=-3;j<=3;j++)beam(x-b*.085,v+.23,b*.58,.015,.18+b*(.33+.075*j),.193+b*(.33+.075*j),steel);
    }
    // 燈箱背框、斜拉筋和底面。較矮的店頭露出上方的脊線與管線。
    const width=w-.078;
    const inset=/多睡|可布/.test(name) ? .052 : .016;
    const wall=name.startsWith('瑞光')?0xcba66b:color;
    // 舊遠景字面在 v=1.39。近景用背牆遮住，只留下這戶自己的尺寸。
    box(u,1.445,w-.008,.033,2.859,3.987,0x77736a);
    box(u,d-.113,width,.212,low,high,wall);
    signs.push([front(u,d+.006,width-2*inset,low+.033,high-.034),main]);
    beam(u,d/2,width,d-.018,low-.084,low-.006,0x39362e);
    for(const y of [low,high-.031]) beam(u,d,width,.031,y,y+.031,steel);
    for(const q of side){
      const a=u+q*(width/2-.016);
      beam(a,d,.031,.034,low,high);
      for(const y of [low+.06,high-.06]) ball(a,d+.022,y,.011,.008,.011,steel,'metal');
      const t=u+q*w*.349;
      beam(t,(d+.026)/2,.047,d-.026,high-.066,high+.007);
      if(high>3.59)rod(t,.127,4.42,t,d-.092,high,.018,charcoal,'metal');
      if(kind!=='shutter') {
        box(t,d-.152,.22,.1,low-.11,low-.086,0xffefd1,'glow');
      }
    }
    if(kind==='shutter') return;
    if(name.includes('鍋貼')){
      board(u,d+.036,w*.78,2.213,.5,'現煎鍋貼　熱湯　外帶','#b63d32','#fff6de',true);
      table(u-w*.384,1.942,.53,.324,.978,0x98352d);
      for(let j=0;j<5;j++) box(u-w*.384,1.95,.42,.265,.978+j*.039,1.014+j*.039,cream);
    } else if(name.includes('海南')){
      const x=u+w*.41;
      beam(x,.415,.256,.44,.14,2.69,0x195634);
      for(const y of [.23,2.4])beam(x,.651,.253,.044,y,y+.022,brass);
      table(u+w*.267,1.918,w*.34,.376,.543,wood);
      for(let i=-1;i<=1;i++) post(x+i*.056,.664,.029,.64,2.21,0x29704b);
      for(let i=-1;i<=1;i++) {
        const t=u+w*.228+i*.244;
        rod(t,.52,2.56,t,.52,2.616,.063,0xffc377,'glow');
      }
    } else if(name.includes('豐和')){
      for(let j=0;j<3;j++) {
        const y=.192+j*.57,x=u-w*.347;
        beam(x,1.995,.996,.347,y-.045,y,charcoal);
        for(let i=-1;i<=1;i++) bundle(x+.322*i,1.991,.294,y);
      }
      for(const s of side)post(u-w*.347+s*.491,1.984,.031,.137,1.869,0x453a31);
      for(const q of [-1,0,1]) {
        const x=u+w*q*.316;
        rod(x,d+.16,low+.986,x,d+.36,low+1.291,.017,charcoal,'metal');
        beam(x,d+.371,.175,.158,low+1.266,low+1.42);
        box(x,d+.371,.154,.124,low+1.248,low+1.265,cream,'glow');
      }
      board(u-.08,1.203,1.13,.753,.218,'便當取餐','#663420','#fff5c6');
    } else if(name.includes('鮮喝到')||name.includes('藍舍')) {
      const blue=name.includes('藍舍');
      board(u+.056,d+.05,w*.78,2.053,.528,blue?'燕麥奶茶　新品上市':'熟成金萱　原茶現泡',blue?'#546891':'#a6723c','#fffae5',true);
      if(blue) {
        for(const s of side)box(u+s*(w/2-.17),.71,.245,1.42,.143,2.744,0x132f69);
        box(u,.687,w*.66,.118,.16,1.022,0xbec4c2);
        box(u,.737,w*.65,.153,1.018,1.095,0x654233);
        for(let j=0;j<5;j++)box(u+(j-2)*.24,.63,.206,.24,1.11,1.21+.07*(j%3),[0xddbe87,0xebf1de,0x254985][j%3]);
      } else {
        door(u+.269*w,1.13,.337*w,0x335b59);
        for(let i=-1;i<=1;i++)box(u-.17*w+i*.252,1.095,.228,.105,.243,1.021,0xd6d4c6);
      }
    } else if(name.includes('可布')){
      const a=u-.366*w;
      for(let i=-1;i<=1;i++)for(let j=0;j<8;j++)
        beam(a+i*.113,.684,.054,.096,1.4+j*.121,1.469+j*.121,wood);
      for(let i=0;i<4;i++) {
        const t=u-.11*w+(i-1.5)*w*.15;
        box(t,1.095,.147*w,.1,.145,1.037,0x925834);
        box(t,1.152,.132*w,.02,.212,.896,0x66381f);
        box(t,1.168,.123*w,.019,.244,.868,0xa37043);
        ball(t,1.201,.794,.024,.021,.024,brass,'metal');
      }
    } else if(name.includes('瑞光')){
      for(const t of [-.44,.064,.438]) {
        const x=u+t*w;
        box(x,.62,w*.096,.24,.164,2.89,0xe5decc);
        for(let i=1;i<5;i++)beam(x,.748,w*.096,.012,i*.534,i*.534+.012,0x787674);
      }
      door(u+.25*w,.586,.29*w,0x472c22);
      board(u-w*.167,.69,w*.418,2.271,.336,'牙齒保健　定期檢查','#1a231d','#f2df8c');
      box(u,.944,w*.832,.863,.13,.195,0x514a47);
      box(u+.25*w,1.022,w*.244,.49,.197,.212,0x853c31);
    } else if(name.includes('約好')){
      for(const q of [-1,0,1]){
        const t=u+q*.437*w;
        box(t,.844,.242,1.576,.146,2.6,cream);
        box(t,.866,.33,1.606,.134,.347,0xb69c81);
        box(t,.866,.33,1.606,2.345,2.569,cream);
      }
      for(const q of side)beam(u+q*w*.425,1.656,.028,.051,.421,2.355,brass);
    } else if(name.includes('老灶')||name.includes('通花')||name.includes('涼麵')) {
      awning(w-.115,.619,low-.036,name.includes('涼')?0xb19a65:0x325d53);
      if(name.includes('老灶')) board(u,d+.316,w*.86,1.882,.313,'牛肉麵　牛肉湯　乾拌麵','#dfb66e','#613022');
      else if(name.includes('通花')) unit(u-w*.365,1.21,.502);
    } else if(name.includes('大腹')||name.includes('飯糰')){
      const rice=name.includes('飯糰');
      board(u,d+.049,w*.805,2.019,.52,rice?'外送　手作飯糰':'雞湯粥　現點現煮',rice?'#fff0ba':'#ffefcf','#c23c2f',true);
      if(!rice) unit(u-.152,1.954,.816);
      else {
        const x=u+w*.335;
        rod(x-.076,1.84,3.12,x+.076,1.84,3.12,.543,0xf7f4e7,'base',.543,32);
        rod(x-.103,1.84,3.12,x+.103,1.84,3.12,.287,0x242729,'metal',.287,24);
      }
    } else if(name.includes('米咖')){
      door(u,.981,w*.77,0x935e3b);
      unit(u+w*.371,1.582,.57);
    } else if(name.includes('小霖')){
      door(u,.481,w*.748,0x1e312e);
      for(let i=0;i<3;i++)box(u,.727,w*.51,.05,.252+.225*i,.276+.225*i,0x455bff,'glass');
      board(u-.168,d+.04,w*.79,2.024,.597,'剪髮　燙髮　造型','#cf7a74','#ffefe4',true);
    } else if(name.includes('老萊')||name.includes('得甄')||name.includes('一沐')){
      const blue=name.includes('得甄');
      board(u,d+.061,w*.85,2.061,.478,blue?'原葉冷泡　烏龍茶':name.includes('一沐')?'鮮奶茶　好茶':'招牌紅茶　冬瓜茶',blue?'#e8e7db':name.includes('一沐')?'#69806a':'#9ac4d6',blue?'#93561c':'#fff6da',true);
    } else if(name.includes('小辣')){
      for(let j=0;j<2;j++)for(let i=0;i<3+j;i++) {
        const x=u+.15*w+.381*j,y=.136+i*.174;
        box(x,1.81,.371,.42,y,y+.163,j?0x9a1c23:0x254381);
        for(let k=-1;k<=1;k++)beam(x+k*.094,2.027,.065,.013,y+.052,y+.128,0x262a3a);
      }
    } else if(name.includes('多睡')||name.includes('珉茶')){
      for(const s of side)box(u+s*(w*.5-.232),.886,.365,1.759,.138,low-.09,color===0xcfb073?0xb04e32:cream);
      for(let j=-2;j<=2;j++)box(u+w*.123*j,1.047,.12*w,.022,.175,1.021,j%2?0xb48250:0xc39262);
    } else if(kind==='mart'){
      for(const [i,c] of [0xef829e,0xffffec,0x225693].entries())
        box(u,d+.041,w-.16,.06,3.17+.064*i,3.23+.064*i,c);
      door(u-.302*w,.846,1.768,steel);
      board(u-.302*w,.912,1.688,2.444,.398,'冷飲　鮮食　咖啡','#34415e','#f6ecdf');
    } else if(name.includes('港味')||name.includes('喜漁')||name.includes('溫雞')){
      const fish=name.includes('喜漁');
      door(u+.184*w,1.096,w*.39,0x693a29);
      board(u+.172*w,1.166,w*.337,1.584,.412,fish?'酸菜魚':name.includes('港味')?'港式燒臘':'雞肉便當','#882926','#ffda9b');
    }
  }

  // 對街銀灰色大樓，橫帶和退縮平台按原本樓板對齊。
  // 維也納臨街面。u=0 在街上看過去的右邊，靠便利店的左兩列有方花鐵窗。
  // 按街景的開間和窗型重畫，沿用原棟層高；陰影內、樹後的細部取近似。
  function vienna({L,f,box:block,rod,ball,rand,point,rotation},pane) {
    const center=L/2, top=4+(f-1)*3.2, sides=[-1,1];
    const tile=0xe2c5a4, warm=0xd3b48e, ivory=0xefdec7, ledge=0x8d8072;
    const bronze=0x736450, silver=0x9b9e94, iron=0x453e39, dark=0x393735;
    const box=(u,v,w,d,lo,hi,c,mat,turn)=>block(u,v,w,d,lo,hi,c,
      mat??(c===tile || c===warm || c===ivory ? 'stone' : 'base'),turn);
    const metal=(x,v,w,d,a,b,c=bronze)=>box(x,v,w,d,a,b,c,'metal');
    const wire=(x,y,X,Y,v,r=.014,c=bronze)=>rod(x,v,y,X,v,Y,r,c,'metal',r,6);
    // 對稱的扇形欄杆。正門銅花也用相同曲線，改成三層長葉。
    function fan(x,v,w,y,h,count,color) {
      for(const s of sides) for(let j=0;j<count;j++){
        const a=x+s*w*.48,b=y+h*(1-j/(count+.25));
        wire(x,y,x+s*w*.21,b-(b-y)*.22,v,.013,color);
        wire(x+s*w*.21,b-(b-y)*.22,a,b,v,.013,color);
      }
      metal(x,v,w,.022,y+h,y+h+.026,color);
      for(const s of sides)metal(x+s*w*.49,v,.027,.028,y,y+h,color);
    }
    function fret(x,v,w,y,col) {
      for(const s of sides) {
        const u=x+s*w*.25;
        for(const r of [1,.703,.383]){
          const a=w*.225*r,b=.834*r;
          for(const t of sides) {
            metal(u+t*a,v,.043,.045,y-b,y+b,col);
            metal(u,v,a*2+.042,.04,y+t*b-.023,y+t*b+.023,col);
          }
        }
        for(const t of sides)wire(u,y,u+t*w*.217,y+.805*t*s,v+.021,.018,col);
      }
      for(const t of sides)metal(x,v-.032,w,.049,y+.405*t-.021,y+.405*t+.021,col);
    }
    // 四列突出的方窗，夾五組較窄的窗和內凹陽台。精確落在同一組樓板上。
    const widths=[.87,1.3,.86,1.3,1,1,1.3,.95,.95,1.3,1,1];
    const pitch=L/widths.reduce((a,b)=>a+b,0);
    let u=0;
    for(const [j,ratio] of widths.entries()) {
      const w=ratio*pitch,x=u+w/2;
      u+=w;
      const bay=[1,3,6,9].includes(j), cage=j===6||j===9;
      const balcony=j===7||j===2||j===0;
      const d=bay?1.384:balcony ? .146:.407;
      const width=w-(bay ? .746:.51);
      for(let i=1;i<f;i++){
        const y=4+(i-1)*3.2;
        const rim=bay?tile:warm,low=y+(balcony ? .28:.746),high=y+2.756;
        const projection=bay?d+.326:.835;
        const ribbon=i===2||i===4||i===7||i===8;
        box(x,.032,w-.012,.052,y,y+3.2,dark);
        for(const s of sides)box(x+s*(width+w)/4,d/2+.039,(w-width)/2-.006,d+.075,y,y+3.2,rim);
        box(x,d/2+.036,width+.012,d+.06,y,low,rim);
        box(x,d/2+.036,width+.012,d+.06,high,y+3.2,rim);
        const curtained=(i*17+j*23)%11;
        box(x,d,width,.047,low,high,balcony?0x34312c:cage?0x474445:curtained<3?0xc1bcae:0x87a8a5);
        if(!cage && !balcony && curtained>1) {
          const b=width*(.12+curtained*.039);
          for(const s of sides)box(x+s*(width-b)/2,d+.029,b,.01,low,high,
            curtained>6?0x9dbcb9:0xb0aaa0);
        }
        pane(x,d+.051,width,low,high);
        metal(x,d+.079,.038,.041,low,high,silver);
        metal(x,d+.078,width,.048,high-.432,high-.39,silver);
        if(bay) {
          box(x,projection*.5,w+.048,projection,y+.045,y+.306,ledge);
          rod(x-w/2-.034,projection,y+.201,x+w/2+.034,projection,y+.201,.166,0x9d9385);
          box(x,projection-.014,w,.06,y+.335,y+.364,ivory);
          if(cage) {
            fret(x,projection-.13,width,low+1.01,i===1?0x735442:i%4===3?0xaaa398:0x625e59);
            if((j===6&&i%4!==2)||(j===9&&i%3===0)) {
              // 懸空機架緊貼凸窗側牆，外機朝向陽台。
              const a=x+w/2+.197;
              box(a,1.04,.355,.727,low+.04,low+.64,0xc0bfaf);
              for(let k=0;k<6;k++)metal(a,1.41,.277,.021,low+.12+.078*k,low+.151+.078*k,0x87877f);
              for(const q of sides)metal(a,1.042+q*.276,.441,.04,low-.011,low+.041,silver);
            }
          }
        } else {
          box(x,.434,w-.009,.868,y,y+.236,0xaa9883);
          if(ribbon) {
            box(x,.452,w-.006,.909,y+.215,y+.401,ledge);
            box(x,.486,w-.012,.975,y+.401,y+.463,dark);
          }
          fan(x,.788,width,balcony?y+.316:low,.671,3,i%4===2?silver:0x686455);
          if(balcony && ((i+j)%5===0||i===1)) {
            box(x,.65,width*.76,.228,y+.313,y+.644,0x675348);
            for(let k=-2;k<=2;k++)ball(x+k*width*.143,.621,y+.755+rand()*.172,.212,.206,.233,0x4c682d);
          }
        }
      }
      // 屋頂女兒牆、線腳、格柵和兩段加高的屋突。
      const cap=bay?top+.946:top+.691;
      box(x,.224,w-.01,bay?2.562:1.296,top,cap,tile);
      if(!bay)for(let i=0;i<6;i++)box(x+(i-2.5)*w/6,.885,.123,.042,top+.115,cap-.144,0x594f44);
      box(x,.27,w+.081,bay?2.818:1.455,cap-.112,cap+.077,ledge);
      if(bay) {
        for(const h of [.154,.493])metal(x,1.516,w-.106,.039,cap+h,cap+h+.047);
        for(const t of sides)metal(x+t*(w/2-.064),1.516,.046,.04,cap+.023,cap+.532);
      }
      if(j===1||j===8){
        box(x,-1.76,w+1.525,3.21,top,top+2.52,tile);
        box(x,-.135,w+.405,.06,top+.76,top+2.02,0x789190,'glass');
        box(x,-1.76,w+1.79,3.468,top+2.52,top+2.702,ledge);
      }
    }
    // 石材拱廊。中間銅框玻璃門，兩側較暗的落地窗各有一排扇葉。
    const granite=0x84776d, border=0xafa295, deep=0x4c4744, brass=0xb09a67;
    const pier=(x,v,w)=>{
      box(x,v,w,.725,.107,3.449,granite);
      for(const h of [.386,.631,2.503,2.691,3.327]) {
        box(x,v,w+.054,.776,h,h+.029,deep);
        box(x,v,w+.115,.849,h+.03,h+.107,border);
      }
    };
    for(let i=-2;i<=2;i++){
      const x=center+i*5.47;
      box(x,.08,5.48,.146,.113,3.614,0x212622);
      for(let n=-2;n<=2;n++) {
        const a=x+n*1.024;
        const door=!i&&Math.abs(n)<=1;
        box(a,.167,.989,.023,.196,2.996,door?0x332e25:0x203033,'glass');
        if(door) {
          for(const s of sides)metal(a+s*.472,.235,.071,.084,.186,2.633,brass);
          metal(a,.248,.954,.069,.173,.282,brass);
        }
        if(Math.abs(i)<2)fan(a,.307,.916,.589,1.675,4,brass);
        metal(a-.511,.203,.034,.059,.188,3.053,bronze);
        pane(a,.217,.981,.233,3.063);
        if(n%2===0)ball(a,.224,2.255,.049,.023,.108,0xf9d798,'glow');
      }
      metal(x,.23,5.23,.067,2.58,2.657,brass);
      box(x,.535,5.49,1.061,3.083,4.242,granite);
      for(let r=-9;r<=9;r++){
        const floor=3.073-.397*(r/9.5)**2;
        box(x+r*.286,.522,.285,1.072,floor,3.11,border);
        box(x+r*.286,.528,.284,1.095,floor-.047,floor,deep);
      }
      for(let r=-2;r<=2;r++)box(x+r*1.096,1.068,1.085,.021,3.101,4.205,border);
      if(i===-2)pier(x-2.735,.712,.667);
      pier(x+2.735,.712,.667);
      rod(x-2.738,1.042,4.138,x+2.738,1.042,4.138,.177,granite);
      // 連續玻璃雨遮下緣
      for(let z=-2;z<=2;z++) {
        const t=x+z*1.09;
        box(t,1.173,1.075,1.803,5.833,5.894,0x44605f,'glass');
        metal(t-.546,1.175,.034,1.83,5.774,5.852,iron);
        rod(t-.546,1.934,5.827,t-.546,.277,6.279,.019,iron,'metal');
      }
    }
    for(const s of sides) {
      const x=center+s*2.735;
      box(x,1.178,.251,.181,1.305,2.254,0xffebbc,'glow');
      for(const k of [-1,0,1]) {
        metal(x+k*.133,1.282,.024,.051,1.29,2.284,iron);
        metal(x,1.272,.331,.094,1.287+.478*k+.478,1.336+.478*k+.478,iron);
      }
      metal(center+s*.518,.369,.052,.076,.942,1.663,brass);
    }
    // 平伸的玻璃門篷，有半圓形前緣和金屬骨架。
    for(let i=-2;i<=2;i++) {
      box(center+i*1.46,2.336,1.44,3.752,3.497,3.607,0x6a827c,'glass');
      for(const s of sides)metal(center+i*1.46+s*.707,2.333,.075,3.782,3.374,3.601,deep);
    }
    box(center,4.201,7.57,.361,3.493,3.917,0x7c837d);
    for(const h of [3.532,3.827])rod(center-3.796,4.29,h,center+3.796,4.29,h,.142,silver,'metal');
    for(const s of sides) {
      const t=center+s*8.115;
      box(t,1.826,9.81,1.392,.107,.448,granite);
      box(t,1.826,9.99,1.466,.441,.537,border);
      for(let k=-6;k<=6;k++) {
        const x=t+k*.724;
        ball(x,1.715,.812,.589,.45,.384+rand()*.13,k%3?0x4a622f:0x6d283a);
        ball(x,2.209,.594,.461,.255,.235,k%4?0x364d28:0x6f833d);
        if(k%3===1)for(let l=0;l<6;l++)ball(x+rand()*.453,1.993,.943+rand()*.512,.113,.056,.152,0x9e3955);
        if(k%4===0)metal(x,2.52,.326,.083,.224,.337,deep);
      }
      const x=center+10.163*s;
      // 石欄朝街道折回；左翼止於便利店側牆。
      const h=s>0?2.966:3.639;
      box(x,1.17+h/2,.539,h,3.16,4.183,granite);
      pier(x,1+h,.68);
      for(const d of [1.312,h+.998]) {
        rod(x,d,4.14,x,d,4.54,.068,iron,'metal');
        ball(x,d,4.559,.197,.197,.136,0xffefd6,'glow');
        ball(x,d,4.647,.232,.232,.077,iron,'metal');
      }
    }
    // 以同心橢圓鋪出車道和花台，前端止於現有停車帶內側。
    function oval(w,d,y,h,c) {
      add(w>6?'jn-court':'jn-bed',()=>w>6?new THREE.CylinderGeometry(1,1,1,40,1,false,Math.PI/2,Math.PI):new THREE.CylinderGeometry(1,1,1,48),'base',point(center,w>6?6.987:5.47,y+h/2),
        rotation(),new THREE.Vector3(w,h,d),c);
    }
    oval(8.416,3.856,.113,.027,0x9a8e7a);
    oval(8.271,3.728,.136,.018,0xcca878);
    oval(8.131,3.612,.144,.017,0x8d8a84);
    oval(3.868,1.534,.153,.043,0xb6aba0);
    oval(3.704,1.384,.182,.352,granite);
    oval(3.757,1.429,.531,.081,border);
    oval(3.529,1.258,.597,.036,0x394929);
    for(let i=0;i<165;i++) {
      const a=i*2.39996,r=Math.sqrt((i+.2)/165),x=center+3.378*r*Math.cos(a),v=5.47+1.122*r*Math.sin(a);
      ball(x,v,.647,.249,.157,.104+rand()*.084,i%2?0x687a37:0x557136);
      ball(x,v,.752+rand()*.118,.064,.066,.054,[0xdc5037,0xda8370,0xe2ae45,0xf9d3bc][i%4]);
    }
  }

  function tower({L,f,box,ball}) {
    const n=Math.round(L/3.6),span=L/n;
    const pale=0xaab1b4,shadow=0x515966;
    const rail=(x,v,w,d,a,b,c)=>box(x,v,w,d,a,b,c,'metal');
    const signs=[[1,3,4,9],[2,3,6,10],[1,4,7]];
    for(let j=0;j<n;j++){
      const x=(j+.5)*span, w=span-.83, inset=j%3===1;
      const d=inset ? .12 : .74,edge=d+.147;
      const frame=0x71777c;
      if(!inset)box(x-span/2+.049,d-.045,.081,.12,4,4+(f-1)*3.2,pale);
      for(let i=1;i<f;i++){
        const y=4+(i-1)*3.2;
        const ledge=edge;
        const sill=i<3?0x7c858b:0x94969a;
        box(x,ledge/2,span-.032,ledge,y+.786,y+1.04,sill);
        box(x,ledge+.012,span-.037,.041,y+.798,y+.827,shadow);
        box(x,d/2,span-.043,d+.22,y+2.962,y+3.16,pale);
        if(j===3||j===4){
          box(x,edge-.019,span-.008,.123,y+1.051,y+(i===3?1.41:2.889),0x878d91);
          if(i!==3)box(x,edge+.046,span-.021,.021,y+2.754,y+2.794,shadow);
        } else {
          const blind=[.544,1.122,.164,.043,.857][(j+i*3)%5];
          box(x,edge-.043,w,.033,y+2.876-blind,y+2.876,i===2?0x96947f:0x818887);
          for(const q of [-1,1])rail(x+q*w*.21,edge-.018,.033,.026,y+1.065,y+2.919,shadow);
        }
        if(signs[j%3].includes(i)&&j!==3&&j!==4){
          const t=x+(j%2?1:-1)*w*.318;
          box(t,edge+.213,.698,.442,y+1.073,y+1.487,0xc8c5b9);
          for(let r=-2;r<=2;r++)rail(t,edge+.439,.59,.018,y+1.276+r*.058,y+1.314+r*.058,shadow);
          for(const q of [-1,1])rail(t+q*.297,edge+.222,.027,.469,y+1.04,y+1.083,frame);
        }
      }
    }
    // 地下車道是外觀景深，沿用大樓的實牆碰撞，不延伸到道路。
    const x=L*.475, w=6.17;
    box(x,.29,w,.148,.12,3.184,0x11131b);
    for(let j=0;j<4;j++){
      const v=.401+j*.646, h=2.53+j*.207,b=w+.556*j;
      for(const q of [-1,1])box(x+q*b/2,v,.34,.664,.122,h,j===3?pale:shadow);
      box(x,v,b+.411,.677,h,h+.355,j===3?0x999893:shadow);
      box(x,v,b,.673,h-.14,h-.005,0x383d43);
      for(const q of [-1,1])box(x+q*1.94,v,.564,.099,h-.168,h-.141,0xf8ead1,'glow');
    }
    for(const q of [-1,1]){
      box(x+.092*q,1.7,.054,2.91,.124,.131,0xe9bb39);
      const t=x+q*3.17;
      for(let j=0;j<6;j++)rail(t,1.275,.105,.11,.141+.175*j,.316+.175*j,j%2?0x23252a:0xeab934);
    }
    for(let j=-6;j<=6;j++)ball(x+j*.531,2.244,3.75,.401,.45,.398,j%2?0x465e2c:0x687b3e);
  }

  function frontage({L,shops,style,f,row,box,rod,ball,rand}) {
    if(!shops.length) return;
    const unit=L/shops.reduce((n,s)=>n+s[0],0), metal='metal', black=0x252423, brass=0xbb8944;
    let edge=0;
    for(const [weight,kind,name='',bg,fg,blade] of shops) {
      const w=weight*unit,u=edge+w/2,x=u-w*.11,cw=w*(kind==='cart' ? .58 : .63);
      edge+=w;
      if(row===12 && kind==='wood' && !name) {
        // 無字的寬門頭只加銅色沖孔面，不替它補店名。
        box(u,1.935,w-.18,.055,2.46,2.766,0xc2672c,metal);
        for(let j=0;j<3;j++) for(let i=0;i<40;i++) {
          const a=u+(i-19.75+.5*(j%2))*(w-.34)/40;
          box(a,1.968,.046,.014,2.494+j*.091,2.536+j*.091,0x67381f);
        }
      }
      if(kind==='door' && (row===5||row===9||row===6)) {
        // 公寓門縮在店頭之間。兩排信箱、百葉和有弧度的滴水瓦。
        const span=w-.218;
        box(u,.283,span,.135,.176,2.64,0x645f56,metal);
        for(const q of [-1,1]) {
          const t=u+q*span*.237;
          box(t,.358,span*.453,.041,.236,2.148,0x99968b,metal);
          if(q===1)for(let j=0;j<5;j++)for(const s of [-1,1]) {
            const a=t+span*s*.103,y=.574+j*.264;
            box(a,.391,span*.198,.025,y,y+.191,0x555454,metal);
            box(a,.409,span*.157,.021,y+.084,y+.125,0xd3c9a9);
            box(a,.421,span*.139,.016,y+.142,y+.164,0x1d2522);
          }
          else box(t,.393,.03,.071,.923,1.496,0xdeb881,metal);
        }
        for(let i=0;i<7;i++)box(u,.369,span-.08,.049,2.199+i*.061,2.218+i*.061,0x262722,metal);
        for(let j=-5;j<=5;j++) {
          const t=u+j*w/11;
          rod(t,1.39,2.921,t,.15,3.493,.071,j%3?0xa74730:0x843328);
          ball(t,1.404,2.92,.069,.046,.072,0x86351c);
        }
        continue;
      }
      if(!name) {
        if(row===10 && kind==='cart') {
          box(u,2.306,w-.22,.046,2.537,2.746,0x164736);
          // 側貼只加黃底外框，保留原先的點餐文字。
          for(const q of [-1,1]) {
            box(u+.31*w+q*.113*w,.195,.039,.032,1.42,2.51,0xffca31);
            box(u+.31*w,.197,.224*w,.027,1.945+q*.525,1.984+q*.525,0xffca31);
          }
        }
        continue;
      }
      // 門柱包在原有兩支細柱外側。避開側貼、餐檯和入口前的立牌。
      function jamb(color) {
        for(const s of [-1,1]) {
          const a=u+s*(w/2-.135);
          box(a,.496,.143,.095,.135,2.8,color,metal);
          box(a,.51,.151,.104,.128,.323,0x565149,metal);
        }
      }
      if(name.includes('紅茶商行')) {
        jamb(0xefe5cd);
        box(u,.49,w-.2,.164,2.531,2.664,0xefe5cd);
        // 奶白飾框圍住下半牆，黃銅細條與深藍凹板錯層。
        const pitch=(cw-.128)/4;
        for(let i=-1.5;i<=1.5;i++) {
          const a=x+i*pitch;
          box(a,1.049,pitch-.036,.063,.27,1.0,0xf4e8cf);
          box(a,1.084,pitch-.102,.016,.309,.961,brass,metal);
          box(a,1.094,pitch-.131,.009,.328,.942,0x18354e);
        }
      } else if(kind==='clinic') {
        // 既有十字在正中，白框門對齊右側展示櫃以外的那片玻璃。
        const a=u+.25*(w-.31), width=(w-.31)*.455;
        for(const q of [-1,0,1]) box(a+q*width/2,.17,.052,.108,.161,2.697,0xfffdf0,metal);
        for(const y of [.163,2.643]) box(a,.183,width,.114,y,y+.051,0xf6f5ec,metal);
        for(const q of [-1,1]) box(a+q*.086,.239,.024,.038,1.253,1.659,brass,metal);
      } else if(name.includes('福州')) {
        box(x,1.694,cw-.09,.05,.264,.956,0x1f589b,metal);
        for(const h of [.323,.835]) box(x,1.723,cw-.13,.019,h,h+.057,0xfdf7df);
      } else if(name.includes('燒臘')) {
        // 店內右側的藍色平板車和封箱膠帶。
        const a=u-w*.34;
        for(const q of [-1,1]) {
          rod(a+q*.33,1.183,.208,a+q*.33,1.252,.208,.082,black);
          rod(a+q*.33,1.223,.208,a+q*.33,1.223,.31,.02,black);
        }
        box(a,1.245,.992,.493,.289,.365,0x2461ac,metal);
        for(const [du,h,d] of [[-.226,.365,.384],[.234,.365,.312],[-.19,.749,.32]]) {
          box(a+du,1.244,.438,.411,h,h+d,0xbe8c58);
          box(a+du,1.244,.067,.419,h+.012,h+d+.006,0xe3be84);
        }
      } else if(name.includes('藍舍')) {
        box(u,.399,w*.67,.486,.145,1.03,0x194399);
        box(u,.395,w*.69,.55,1.03,1.11,0xfff8e6);
        for(let j=-2;j<=2;j++){
          const t=u+j*.212;
          rod(t,.471,1.11,t,.471,1.31,.063,0xfefbf1);
          rod(t,.471,1.31,t,.471,1.33,.069,0x204998);
          rod(t,.471,1.33,t+.018,.471,1.434,.007,black);
        }
      } else if(name.includes('大腹')) {
        const a=u-w*.298;
        box(a,1.578,.045,.618,3.946,4.016,brass,metal);
        for(const q of [-1,1]) rod(a,1.823+q*.189,3.94,a,1.823+q*.189,4.166,.018,brass,metal);
        rod(a-.071,1.823,4.418,a+.071,1.823,4.418,.362,brass,metal,.362,24);
        rod(a-.079,1.823,4.418,a+.079,1.823,4.418,.323,0x0d3b2b,'base',.323,24);
        for(const q of [-1,1]) {
          box(a+q*.084,1.823,.014,.36,4.391,4.414,brass);
          for(let j=0;j<4;j++) box(a+q*.084,1.823,.014,.31-j*.057,4.351-j*.033,4.383-j*.033,brass);
          for(let j=-1;j<=1;j++) box(a+q*.084,1.823+j*.085,.014,.022,4.463,4.575,brass);
        }
      } else if(name.includes('海南')) {
        jamb(0x246344);
        // 沿用兩張矮凳作支座，木板只鋪右段，不穿過菜單。
        for(let j=-1;j<=1;j++) box(x-.091,1.49+j*.117,1.43,.107,.55,.596,j?0xa46231:0xbf8247);
        for(const s of [-1,1]) box(x-.091+s*.607,1.49,.068,.305,.144,.55,0x714021);
        for(let j=0;j<10;j++) box(x+cw*(j-4.5)*.097,1.012,.027,.028,.27,1.005,0x49361e);
        for(const f of [-.42,-.18,.09,.43])
          box(u+w*f,.152,.043,.08,.52,2.45,0x392924);
      } else if(name.includes('鍋貼')) {
        // 熱煎台下方的不鏽鋼抽屜、把手與透氣格。
        for(const s of [-1,1]) {
          const t=x+s*cw*.24;
          box(t,1.683,cw*.465,.034,.268,.967,0x878e8d,metal);
          box(t,1.723,.322,.051,.835,.876,black,metal);
          for(let j=0;j<5;j++) box(t,1.706,cw*.34,.016,.35+j*.066,.38+j*.066,0x394347);
        }
        box(u,1.34,w-.19,.067,2.661,2.794,0xc22821);
      } else if(name.includes('豐和')) {
        jamb(0xf6c029);
        const t=x-.392*cw;
        box(t,.93,.342,.226,1.13,1.229,black);
        box(t,.91,.086,.074,1.226,1.414,black);
        box(t,.912,.334,.066,1.336,1.531,black);
        box(t,.951,.283,.017,1.365,1.503,0x374e4e,'glass');
        // 靠柱的取餐架和已裝袋的便當。
        const rack=u-w*.357;
        box(rack,1.62,.842,.45,.16,.84,0x845637);
        box(rack,1.62,.875,.49,.84,.89,0xc59666);
        for(const j of [-1,0,1]) {
          const a=rack+j*.269,h=j===0?1.26:1.16;
          box(a,1.63,.245,.303,.89,h,0x262628);
          for(const d of [-1,1])rod(a+.085*d,1.63,h,a,1.63,h+.125,.014,0xbad156);
        }
        // 若上游尚未補側招，先保留白底紅框的燈箱與兩支托架。
        if(!blade) {
          const a=u+.418*w;
          for(const y of [4.13,5.49]) box(a,1.165,.055,1.85,y,y+.064,black,metal);
          box(a,1.79,.128,.904,3.945,5.732,0xa83225,metal);
          box(a,1.79,.139,.826,3.993,5.68,0xfff7e7);
          // 與原側招共用圖集、雙面各自正讀。
          if(typeof signs!=='undefined' && typeof rows!=='undefined') {
            const [p,q]=rows[row],dx=(q[0]-p[0])/L,dz=(q[1]-p[1])/L;
            const tile=paint([weight,kind,name,bg,fg,name],true);
            for(const s of [-1,1]) {
              const t=a+s*.077;
              signs.push([[[1,0],[-1,0],[-1,1],[1,1]].map(([j,k])=>{
                const v=1.79-j*s*.4;
                return new THREE.Vector3(p[0]+dx*t+dz*v,4+1.67*k,p[1]+dz*t-dx*v);
              }),tile]);
            }
          }
        }
      } else if(name.includes('鮮喝到')) {
        jamb(0x285d4a);
        // 自動門只做上軌、感應器和綠色玻璃框，留出櫃檯後方的菜單。
        box(u,.506,w-.31,.163,2.508,2.644,0x326448,metal);
        box(u,.612,.214,.066,2.513,2.584,black,'glass');
        for(const s of [-1,1]) box(u+s*w*.427,.418,.046,.061,.167,2.553,0x326448,metal);
        for(let j=-3;j<=3;j++) {
          const a=u+j*w*.12;
          box(a,1.334,w*.116,.024,2.474+.013*(j%2),2.739,0xe6d2a9);
          box(a,1.35,w*.115,.011,2.512,2.53,0x9b803e);
        }
      } else if(kind==='wood'||kind==='meal'||kind==='cart') {
        if(name.includes('魷魚羹')) {
          box(u,2.308,w-.15,.066,2.526,2.771,0x206440);
          box(u,2.347,w-.158,.017,2.552,2.576,0xf2e2b7);
        }
        if(name.includes('米咖')) {
          for(const s of [-1,1]) box(u+w*(.34+s*.098),.325,.074,.092,.135,2.558,0x82502f);
          box(u+w*.34,.325,w*.212,.092,2.556,2.633,0x82502f);
        }
        const v=kind==='cart'?1.35:.68;
        // 台式餐檯的筷桶和一束長短不齊的竹筷。
        const t=x+.402*cw;
        rod(t,v+.218,1.13,t,v+.218,1.268,.055,kind==='cart'?0xa2a39e:0x8a3921,metal);
        for(let j=-2;j<=2;j++) rod(t+.013*j,v+.218,1.258,t+.025*j,v+.232,1.41+.014*(j%3),.007,0xdca56b);
      } else if(kind==='tea') {
        // 拼木格柵外的黃銅收邊。
        for(const y of [.293,.941]) box(x,1.043,cw-.148,.028,y,y+.026,brass,metal);
      } else if(kind==='print') {
        [0x16abbd,0xd83d70,0xf0bb18,black].forEach((c,j)=>box(u+(j-1.5)*w*.235,1.346,w*.232,.061,2.767,2.844,c));
      }
    }
  }
  function sheet(data,material,name) {
    const g=new THREE.BufferGeometry(), pos=[],tex=[],idx=[];
    for(const [corners,uvs] of data) {
      const j=pos.length/3;
      for(const p of corners) pos.push(...p.toArray());
      for(const t of uvs) tex.push(...t);
      idx.push(j,j+1,j+2,j,j+2,j+3);
    }
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(tex,2));g.setIndex(idx);g.computeVertexNormals();
    const mesh=new THREE.Mesh(g,material);mesh.name=name;group.add(mesh);return mesh;
  }
  // 店內照明的間接光與櫃腳遮光，按實際櫃檯和騎樓的位置畫到地圖上。
  const spill=document.createElement('canvas');spill.width=1536;spill.height=1024;
  const pen=spill.getContext('2d');pen.fillStyle='#000';pen.fillRect(0,0,1536,1024);
  pen.scale(6,6);pen.translate(-464,-1320);
  function spot(p,angle,rx,rz,rgb) {
    pen.save();pen.translate(p.x,p.z);pen.rotate(angle);pen.scale(rx,rz);
    const g=pen.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,'rgba('+rgb+',.94)');g.addColorStop(.45,'rgba('+rgb+',.55)');g.addColorStop(1,'rgba('+rgb+',0)');
    pen.globalCompositeOperation='lighter';pen.fillStyle=g;pen.fillRect(-1,-1,2,2);pen.restore();
  }

  rows.forEach(([a,b,depth,f,style,shops],row)=>{
    const dx=b[0]-a[0], dz=b[1]-a[1], L=Math.hypot(dx,dz), ux=dx/L, uz=dz/L;
    const angle=Math.atan2(uz,ux);
    const point=(u,v,y)=>new THREE.Vector3(a[0]+ux*u+uz*v,y,a[1]+uz*u-ux*v);
    const rotation=(turn=0)=>new THREE.Quaternion().setFromAxisAngle(up,turn-angle);
    const box=(u,v,w,d,lo,hi,c,m='base',turn=0)=>add('box',()=>new THREE.BoxGeometry(),m,point(u,v,(lo+hi)/2),
      rotation(turn),new THREE.Vector3(w,hi-lo,d),c);
    const ball=(u,v,y,ru,rv,ry,c,m='base')=>add('ball',()=>new THREE.SphereGeometry(1,8,4),m,point(u,v,y),
      rotation(),new THREE.Vector3(ru,ry,rv),c);
    function rod(u,v,y,U,V,Y,r,c,m='base',r2=r,n=8) {
      const p=point(u,v,y), dir=point(U,V,Y).sub(p), h=dir.length();
      if(h<.0001||r<=0) return;
      const shape=r2/r;
      add('rod'+n+':'+shape,()=>new THREE.CylinderGeometry(shape,1,1,n),m,p.addScaledVector(dir,.5),
        new THREE.Quaternion().setFromUnitVectors(up,dir.normalize()),new THREE.Vector3(r,h,r),c);
    }
    let seed=31415+row*1709;
    const helpers={L,shops,style,f,row,box,rod,ball,rand:()=>((seed=Math.imul(16807,seed)>>>0)/4294967296)};


    const front=(u,v,w,lo,hi)=>[point(u+w/2,v,lo),point(u-w/2,v,lo),point(u-w/2,v,hi),point(u+w/2,v,hi)];
    const windowPane=(u,v,w,lo,hi)=>panes.push([front(u,v,w,lo,hi),[[0,0],[1,0],[1,1],[0,1]]]);
    const palace=!shops.length && style==='stone';
    if(palace) vienna({...helpers,point,rotation},windowPane);
    else if(!shops.length) tower(helpers);
    else upper({...helpers,windowPane});
    stall(helpers);frontage(helpers);paving(helpers);
    fronts.push({mid:point(L/2,.12,2),n:new THREE.Vector3(uz,0,-ux),L});
    if(palace) return;
    const count=Math.max(1,Math.round(L/(shops.length?5.1:3.6))), span=L/count;
    if(!shops.length) for(let j=0;j<count;j++) for(let i=1;i<f;i++) {
      const stair=j%3===1, y=4+(i-1)*3.2;
      const d=stair?.12:.74;
      windowPane((j+.5)*span,d+.062,span-.87,y+1.1,y+2.86);
    }
    if(row===5) {
      // 店前的停車標誌與黑黃警示帶。
      for(const u of [L*.305,L*.786]) {
        rod(u,2.57,.11,u,2.57,3.26,.036,0x626567,'metal');
        for(let j=0;j<8;j++)rod(u,2.57,.12+.148*j,u,2.57,.268+.148*j,.039,j%2?0xe2a725:0x292624);
        box(u,2.57,.38,.036,2.32,3.265,0xe5e3d8);
        box(u,2.594,.329,.018,2.9,3.225,0x174289);
        for(const [x,y,w,h] of [[-.051,2.96,.033,.208],[.006,3.137,.115,.03],[.064,3.047,.03,.105],[.006,3.033,.115,.031]])
          box(u-x,2.608,w,.009,y,y+h,0xffffff);
        for(let i=0;i<5;i++)box(u,2.594,.28-.021*(i%3),.019,2.4+i*.09,2.423+i*.09,i===3?0xb25143:0x49515a);
      }
    }
    if(!shops.length) { windowPane(L/2,.08,L-.35,.25,3.44);return; }
    const unit=L/shops.reduce((s,r)=>s+r[0],0);
    let edge=0;
    for(const shop of shops) {
      const [weight,kind,name,,,blade]=shop,w=weight*unit,u=edge+w/2;
      edge+=w;
      if(name?.includes('海南')) windowPane(u,.114,w-.35,1.13,2.38);
      if(kind==='door'||kind==='plain'||kind==='clinic'||kind==='salon'||kind==='print'||kind==='mart')
        windowPane(u,.112,w-.36,.24,2.65);
      if(kind!=='door'&&kind!=='shutter'&&name) {
        spot(point(u,.65,0),angle,w*.84,4.4,'215,0,0');
        spot(point(u,.15,0),angle,w*.74,1.95,'0,185,0');
        if(['meal','cart','tea','wood'].includes(kind))
          spot(point(u-.11*w,kind==='cart'?1.35:.68,0),angle,w*.49,.83,'0,230,0');
        for(const side of [-1,1]) {
          const place=point(u+side*w*.165,kind==='cart'?1.35:.67,0);
          spot(place,angle,.84,.88,kind==='tea'?'0,0,135':'0,0,255');
        }
      }
      if(!name) continue;
      const main=paint(shop,false);
      shopDetail({u,w,name,kind,bg:shop[3],box,rod,ball,front,main,windowPane});
      if(blade) {
        const side=paint(shop,true), t=u+w*.39;
        box(t,1.81,.14,1,3.79,6.57,0x2c2d32,'metal');
        for(const s of [-1,1]) {
          const X=t+s*.077;
          signs.push([[[1,0],[-1,0],[-1,1],[1,1]].map(([j,h])=>point(X,1.81-j*s*.475,3.815+2.73*h)),side]);
        }
      }
    }
  });
  // 依同側相鄰車位的中心決定白線，不跨過巷口和斑馬線。
  function parkingLines() {
    const previous=[null,null];
    for(const c of bikes) {
      const side=c.rot<0?1:0;
      const a=previous[side];
      previous[side]=c;
      if(!a)continue;
      const dx=c.x-a.x,dz=c.z-a.z,L=Math.hypot(dx,dz);
      if(L<.7||L>1.02)continue;
      const u=dx/L,v=dz/L,s=side?1:-1;
      const yaw=new THREE.Quaternion().setFromAxisAngle(up,-Math.atan2(v,u));
      function stripe(d,w,h,color) {
        const p=new THREE.Vector3(a.x+dx/2-s*v*d,.056,a.z+dz/2+s*u*d);
        add('box',()=>new THREE.BoxGeometry(),'base',p,yaw,new THREE.Vector3(w,.005,h),color);
      }
      stripe(-.12,.062,1.62,0xbdbdb3);
      stripe(-.94,L+.008,.076,0xbdbdb3);
      if(c.x>591&&c.x<621) stripe(-1.025,L+.008,.05,0x416a8e);
    }
  }
  const bikes=colliders.filter(c=>c.im?.name.startsWith('nh-scooter-jn-')).sort((a,b)=>a.x-b.x);
  parkingLines();
  for(const [key,{geo,items,mat}] of batches) {
    const mesh=new THREE.InstancedMesh(geo,materials[mat],items.length);
    mesh.name='jn-'+key;
    items.forEach(([mx,c],i)=>{mesh.setMatrixAt(i,mx);mesh.setColorAt(i,c);});
    mesh.computeBoundingSphere();group.add(mesh);
  }
  const atlas=new THREE.CanvasTexture(canvas);
  atlas.colorSpace=THREE.SRGBColorSpace;atlas.anisotropy=8;
  const field=new THREE.CanvasTexture(spill);field.flipY=false;
  textures.push(atlas,field);
  materials.sign=new THREE.MeshStandardMaterial({map:atlas,emissiveMap:atlas,emissive:0xffffff,emissiveIntensity:.25,roughness:.45});
  sheet(signs,materials.sign,'jn-shopfronts');
  const paper=new THREE.CanvasTexture(banners);
  paper.colorSpace=THREE.SRGBColorSpace;paper.anisotropy=8;
  textures.push(paper);
  materials.print=new THREE.MeshStandardMaterial({map:paper,roughness:.87,emissiveMap:paper,emissive:0x34312d});
  sheet(prints,materials.print,'jn-cloth');

  // 取視線前方最靠近的一排作為垂直鏡面。只讓同方向、靠近這個平面的窗戶取樣。
  // 斜截面沿用 look.js 雨天路面的做法。反射時收起整批玻璃，避免讀寫同張圖。
  const mirror = new THREE.PerspectiveCamera(), project=new THREE.Matrix4();
  const plane=new THREE.Plane(), clip=new THREE.Vector4(), corner=new THREE.Vector4();
  const forward=new THREE.Vector3(), target=new THREE.Vector3(), delta=new THREE.Vector3();
  const surface=new THREE.Vector4(), strength={value:0};
  const rt=new THREE.WebGLRenderTarget(640,384,{type:THREE.HalfFloatType});
  materials.window=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,
    uniforms:{reflection:{value:rt.texture},project:{value:project},surface:{value:surface},night,strength},
    vertexShader:`
      varying vec3 P,N;
      varying vec2 pane;
      varying float lamp;
      void main(){
        P=position; N=normal; pane=uv;
        // 同一片玻璃的四個角共用一個亮燈狀態。
        lamp=step(.63,fract(floor(float(gl_VertexID)/4.)*.618034))*step(4.,P.y);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(P,1.);
      }`,
    fragmentShader:`
      uniform sampler2D reflection;
      uniform mat4 project;
      uniform vec4 surface;
      uniform float night,strength;
      varying vec3 P,N;
      varying vec2 pane;
      varying float lamp;
      void main(){
        vec3 V=normalize(cameraPosition-P);
        float rim=pow(1.-clamp(dot(V,N),0.,1.),3.);
        float dist=length(cameraPosition-P);
        vec4 q=project*vec4(P,1.);
        vec2 uv=.5+.5*q.xy/max(q.w,.0001);
        vec2 edge=min(uv,1.-uv);
        float k=strength*smoothstep(.97,.999,dot(N,surface.xyz))
          *(1.-smoothstep(1.3,3.3,abs(dot(surface,vec4(P,1.)))))
          *smoothstep(.0,.07,min(edge.x,edge.y));
        vec3 sky=mix(vec3(.034,.074,.098),vec3(.38,.56,.68),smoothstep(-.13,.75,-V.y))*(1.-.95*night);
        vec3 reflected=texture2D(reflection,uv).rgb;
        if(any(isnan(reflected)) || any(isinf(reflected))) reflected=sky;
        vec3 c=mix(sky,min(reflected,vec3(4.))*vec3(.69,.84,.9),k);
        // 玻璃內層的摺簾，在反射較弱處透出細紋。
        float curtain=smoothstep(.19,.32,abs(pane.x-.5)+.05*sin(pane.y*4.));
        float fold=.74+.26*cos(pane.x*86.+1.6*sin(pane.y*4.));
        c=mix(c,vec3(.25,.21,.154)*fold,curtain*(.24+.2*lamp)*(1.-rim)*(1.-night));
        vec2 e=min(pane,1.-pane);
        c+=lamp*night*vec3(.64,.36,.14)*smoothstep(.04,.5,pane.y);
        c*=.69+.31*smoothstep(.0,.055,min(e.x,e.y));
        gl_FragColor=vec4(c, (.26+.33*rim+.16*k)*(1.-smoothstep(70.,106.,dist)));
      }`
  });
  const windows=sheet(panes,materials.window,'jn-glass');
  function reflect(cam,scene,renderer,render) {
    if(!group.visible) return;
    cam.getWorldDirection(forward);
    strength.value=0;
    let front,score=39;
    for(const face of fronts) {
      delta.subVectors(face.mid,cam.position);
      const d=-delta.dot(face.n);
      if(d<.28||d>32||forward.dot(face.n)>.32) continue;
      const along=Math.max(0,Math.abs(delta.x*face.n.z-delta.z*face.n.x)-face.L*.5);
      const cost=d+along*1.6+Math.max(0,-delta.dot(forward))*.75+forward.dot(face.n)*5;
      if(cost<score) {front=face;score=cost;}
    }
    if(!front) return;
    const {mid,n}=front;
    plane.setFromNormalAndCoplanarPoint(n,mid);
    surface.set(n.x,n.y,n.z,plane.constant);
    mirror.position.copy(cam.position).addScaledVector(n,-2*plane.distanceToPoint(cam.position));
    mirror.up.copy(up).applyQuaternion(cam.quaternion).reflect(n);
    mirror.lookAt(target.copy(forward).reflect(n).add(mirror.position));
    mirror.far=cam.far;mirror.projectionMatrix.copy(cam.projectionMatrix);mirror.updateMatrixWorld();
    const pm=mirror.projectionMatrix;
    project.multiplyMatrices(pm,mirror.matrixWorldInverse);
    plane.constant-=.11;
    plane.applyMatrix4(mirror.matrixWorldInverse);
    clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
    corner.set(Math.sign(clip.x),Math.sign(clip.y),1,1).applyMatrix4(cam.projectionMatrixInverse);
    if(clip.dot(corner)<.001) return;
    clip.multiplyScalar(2/clip.dot(corner));
    const e=pm.elements;e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1;e[14]=clip.w;
    mirror.projectionMatrixInverse.copy(pm).invert();
    const prev=renderer.getRenderTarget(), shadow=renderer.shadowMap.needsUpdate;
    windows.visible=false;
    try {
      renderer.shadowMap.needsUpdate=false;
      renderer.setRenderTarget(rt);renderer.clear();render(scene,mirror);
      strength.value=1;
    } finally {
      renderer.setRenderTarget(prev);renderer.shadowMap.needsUpdate=shadow;
      windows.visible=true;
    }
  }

  // 按江南街中心線量距離，材質在巷口漸淡，不改到共用貼圖的其他街道。
  const path=[[472.1,1485],[521.3,1447.7],[551.9,1431.8],[580.1,1415.4],[624.6,1386.9],[726.7,1290.9],[807.6,1204.2]];
  const region=`
    uniform sampler2D jnSpill;
    uniform float jnNight;
    float jnSeg(vec2 p,vec2 a,vec2 b){
      vec2 v=b-a;
      return length(p-a-v*clamp(dot(p-a,v)/dot(v,v),0.,1.));
    }
    float jnDistance(vec2 p){
      float d=1.e6;
      ${path.slice(1).map(([x,z],i)=>`d=min(d,jnSeg(p,vec2(${path[i].join(',')}),vec2(${x},${z})));`).join('\n')}
      return d;
    }`;
  const asphalt=`
    float chips=bnoise(vBW*58.);
    float scrub=bnoise(vec3(p*.91,7.))*.55+bnoise(vec3(p*4.5,2.))*.45;
    float tyre=min(abs(d-1.32),abs(d-2.99));
    float tracks=1.-smoothstep(.07,.43,tyre+.21*(scrub-.5));
    float edge=smoothstep(3.6,5.25,d);
    float grain=1.+(chips-.5)*.49+(scrub-.5)*.47;
    // 磨亮的輪跡，路緣積塵，修補柏油時留下的深色接縫。
    float seam=abs(d-3.87-.052*bnoise(vBW*3.));
    float tar=(1.-smoothstep(.016,.047,seam))*smoothstep(.32,.6,bnoise(vBW*.17));
    albedo*=grain*mix(vec3(.89,.86,.84),vec3(.76,.65,.5),edge);
    albedo*=1.-.29*tracks-.68*tar;
    albedo+=vec3(.08,.064,.046)*edge*smoothstep(.58,.78,scrub);
    gloss=mix(.805,.48,tracks*.77+tar*.78);
    gloss-=.11*(chips-.5);`;
  const cladding=`
    vec3 n=bN();
    float side=1.-smoothstep(.1,.6,abs(n.y));
    // 用固定街向定位溝縫，避免在遠處放大微小法線誤差。
    vec2 grid=vec2(dot(p-vec2(605.,1400.),vec2(.83205,-.55470)),vBW.y);
    // 小口磚、勾縫與沿樓板流下的水痕。以螢幕導數做遠處抗鋸齒。
    vec2 tile=grid*vec2(4.8,10.);
    vec2 edge=abs(fract(tile+.5)-.5);
    vec2 footprint=max(fwidth(tile),vec2(.001));
    vec2 joint=(1.-smoothstep(vec2(.0),vec2(.027,.051)+footprint*.55,edge))
      *(1.-smoothstep(vec2(.1),vec2(.67),footprint));
    float grout=max(joint.x,joint.y);
    float cell=bhash(vec3(floor(tile),4.));
    float drips=bnoise(vec3(grid*vec2(13.,.47),12.))*.46+bnoise(vec3(grid*vec2(2.9,.23),6.))*.54;
    float decay=fract((vBW.y-.88)/3.2);
    float brick=side*smoothstep(3.97,4.18,vBW.y)*smoothstep(.17,.51,max(albedo.r,albedo.g));
    albedo*=1.-brick*(.18+.29*grout+.12*(cell-.5)+.38*pow(decay,3.)*smoothstep(.39,.76,drips));
    albedo*=mix(.68,1.,smoothstep(.12,.67,vBW.y));
    // 原來的牆用線性頂點色，降低亮部漫反射，保留釉面反光。
    albedo*=mix(vec3(1.),.57+.43*albedo,side*.83);
    gloss-=.34*brick*(1.-grout);
    float blue=step(albedo.r*1.23,albedo.b)*(1.-smoothstep(.18,.32,albedo.r))*side;
    gloss=mix(gloss,.22,blue);
    albedo*=1.-blue*.48;
`;

  function patch(sh,m) {
    const road=m===mats.road, paint=m===mats.paint, wall=m===mats.wall;
    const floor=m===mats.ground||m===mats.walk;
    if(!road&&!paint&&!wall&&!floor&&m!==materials.base&&m!==materials.stone&&m!==materials.metal&&m!==materials.glass) return;
    sh.uniforms.jnSpill={value:field};
    sh.uniforms.jnNight=night;
    // 大樓淺色石板的拼縫較大，白天補上街道的暖色反射。
    const detail=road?asphalt:m===materials.stone?`
      vec2 slab=vec2(dot(p,vec2(.83205,-.55470))/.86,(vBW.y-4.)*2.5);
      vec2 dx=max(fwidth(slab),vec2(.001));
      vec2 line=(1.-smoothstep(vec2(0.),vec2(.006,.01)+dx*.45,abs(fract(slab+.5)-.5)))
        *(1.-smoothstep(vec2(.085),vec2(.63),dx));
      albedo*=1.-.23*max(line.x,line.y)+.05*(bhash(vec3(floor(slab),2.))-.5);
      lit+=(1.-jnNight)*albedo*vec3(.145,.091,.05);
    `:m===materials.base?'if(vBW.y>4.){'+cladding+'}':wall?cladding:paint?`
      float chip=smoothstep(.54,.75,.52*bnoise(vBW*8.)+.48*bnoise(vBW*26.));
      albedo=mix(albedo,vec3(.048,.044,.04),.76*chip);
      gloss=.65+.22*chip;`:'';
    sh.fragmentShader=region+'\n'+sh.fragmentShader.replace('#include <metalnessmap_fragment>',`
      #include <metalnessmap_fragment>
      {
        vec2 p=vBW.xz;
        float d=jnDistance(p);
        float amount=(1.-smoothstep(12.,19.,d))*(1.-smoothstep(58.,110.,vBD));
        vec2 lightUV=(p-vec2(464.,1320.))/vec2(256.,170.6667);
        vec3 glowMap=texture2D(jnSpill,clamp(lightUV,0.,1.)).rgb;
        vec3 albedo=diffuseColor.rgb,lit=vec3(0.);
        float gloss=roughnessFactor;
        ${detail}
        float foot=1.-smoothstep(.16,.41,vBW.y);
        albedo*=1.-.58*glowMap.g*foot;
        float pool=glowMap.r*(1.-smoothstep(2.6,3.25,vBW.y));
        lit+=pool*(.58+.24*jnNight)*vec3(1.,.75,.48)*(albedo+.018)*(1.-foot*glowMap.g*.56);
        float task=glowMap.b*(1.-smoothstep(.21,.91,abs(vBW.y-1.08)));
        lit+=task*mix(vec3(1.,.94,.84),vec3(1.,.65,.34),glowMap.b)
          *(albedo+.039)*(.47+.8*max(0.,bN().y));
        // 陽光經柏油與對面牆反射，騎樓底下仍看得到暖色調。
        float bounce=(1.-jnNight)*(1.-smoothstep(3.2,9.,vBW.y));
        lit+=bounce*albedo*vec3(.146,.112,.074)*smoothstep(1.5,5.5,d);
        totalEmissiveRadiance+=lit*amount;
        diffuseColor.rgb=mix(diffuseColor.rgb,albedo,amount);
        roughnessFactor=mix(roughnessFactor,clamp(gloss,.11,1.),amount*(1.-wWet));
      }`);
  }
  function variant(m) {
    return m===materials.stone?'stone':m===materials.base?'upper':m===mats.wall?'tile':m===mats.road?'asphalt':m===mats.paint?'stripe':
      m===mats.ground||m===mats.walk||m===materials.metal||m===materials.glass?'pool':'';
  }
  // 依同一條街道中心線逐漸切換曝光。以場景的深度分出遠景，保留近處暗部細節。
  function cameraPass(cam,pp,time) {
    if(!cam.isPerspectiveCamera) return;
    const {x,z}=cam.position;
    let d=Infinity;
    for(let i=1;i<path.length;i++) {
      const [a,b]=path[i-1], dx=path[i][0]-a,dz=path[i][1]-b;
      const t=THREE.MathUtils.clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz),0,1);
      d=Math.min(d,Math.hypot(x-a-t*dx,z-b-t*dz));
    }
    const blend=1-THREE.MathUtils.smoothstep(d,10,18);
    if(!blend) return;
    if(!materials.film) {
      const base=pp.q.material;
      materials.film=new THREE.RawShaderMaterial({
        uniforms:{...base.uniforms,depthTex:{value:null},params:{value:new THREE.Vector4()},pixel:{value:new THREE.Vector2()}},
        vertexShader:base.vertexShader,depthTest:false,depthWrite:false,
        fragmentShader:base.fragmentShader.replace('varying vec2 vUv;',`
          varying vec2 vUv;
          uniform sampler2D depthTex;
          uniform vec4 params;
          uniform vec2 pixel;
          vec3 develop(vec3 raw) {
            float d=texture2D(depthTex,vUv).x;
            float depth=params.x/(1.-d*(1.-params.x/params.y));
            float day=params.z;
            // 小範圍採樣，消掉斜邊和金屬反光的孤立亮點，保留筆畫和輪廓。
            vec2 h=pixel*.72;
            vec3 a=texture2D(tDiffuse,vUv+h.xy).rgb;
            vec3 b=texture2D(tDiffuse,vUv-h.xy).rgb;
            vec3 c=texture2D(tDiffuse,vUv+vec2(h.x,-h.y)).rgb;
            vec3 e=texture2D(tDiffuse,vUv+vec2(-h.x,h.y)).rgb;
            vec3 avg=(a+b+c+e)*.25;
            vec3 src=mix(raw,avg,.22);
            src=min(src,avg*2.7+.13);
            // 陰天、背光面用天空和對面牆反射的色溫補光。高光平緩過渡。
            float lum=dot(src,vec3(.2126,.7152,.0722));
            float dark=1./(1.+2.6*lum);
            vec3 target=src*mix(vec3(.84,.98,1.16),vec3(1.14,1.05,.97),day);
            target*=1.+dark*mix(.28,1.06,day);
            vec3 rgb=ACESFilmicToneMapping(target);
            float y=dot(rgb,vec3(.2126,.7152,.0722));
            rgb=mix(vec3(y),rgb,.89);
            float air=1.-exp(-min(155.,max(depth-5.,0.))*.0027);
            vec3 mist=mix(vec3(.026,.043,.073),vec3(.61,.70,.79),day);
            return mix(ACESFilmicToneMapping(raw),mix(rgb,mist,air),params.w);
          }`).replace('c.rgb = ACESFilmicToneMapping(c.rgb);','c.rgb = develop(c.rgb);')
      });
    }
    const u=materials.film.uniforms;
    u.depthTex.value=pp.a.depthTexture;
    u.params.value.set(cam.near,cam.far,time.day,blend);
    u.pixel.value.set(1/pp.w,1/pp.h);
    return materials.film;
  }
  // 車頭 +X、地面 Y=0。0 通勤、1 復古、2 外送、3 運動、4 電動、5 小綿羊。
  // 4 霧藍電動、6 淺綠電動、7 橘色電動、8 白色運動、9 混色通勤。
  function bikeGeometry(style, close) {
    const id = [0,1,2,3,4,5,4,4,3,0][style] ?? 0, classic=id===1, cargo=id===2, sport=id===3, ev=id===4, mini=id===5;
    // 指定色避開舊漆色碼、紅黃燈和金屬的篩選。第 9 款才用車位混色。
    const black=[6,7,10];
    const paint=[black,[191,176,158],black,[8,10,15],[45,74,95],[177,166,136],
      [87,143,90],[129,43,6],[198,198,189],[9,15,24]][style] || black;
    const tire=[4,5,6], dark=[12,14,19], leather=classic||mini?[51,26,15]:[9,10,12];
    const rim=[106,116,128], chrome=[188,202,218], visor=[24,43,59], pearl=[210,214,205];
    const tail=[237,6,4], lens=[254,244,200], amber=[248,77,4], sides=[-1,1];
    const pos=[], color=[], index=[], N=close?12:6;
    function vertex(x,y,z,c) {
      pos.push(x,y,z); color.push(...c);
      return pos.length/3-1;
    }
    // 每圈沿右手方向，首尾反向封口。切面半徑不縮到零，避免退化面。
    function join(start,n,rows) {
      const end=start+n*(rows-1);
      for(let i=1;i<n-1;i++) index.push(start,start+i+1,start+i,end,end+i,end+i+1);
      for(let j=start;j<end;j+=n) for(let i=0;i<n;i++) {
        const a=j+i, b=j+(i+1)%n;
        index.push(a,b,a+n,b,b+n,a+n);
      }
    }
    // 高度、縱向中心、前後半徑、橫向半徑。p 越小，折角越方。
    function shell(c,rings,p=1,n=N) {
      const start=pos.length/3;
      const curve=t=>Math.sign(t)*Math.pow(Math.abs(t)<1e-8?0:Math.abs(t),p);
      for(const [y,x,r,w] of rings) for(let j=0;j<n;j++) {
        const a=j*2*Math.PI/n;
        vertex(x+r*curve(Math.cos(a)),y,-w*curve(Math.sin(a)),c);
      }
      join(start,n,rings.length);
    }
    function box(x,y,z,l,h,w,c) {
      const start=pos.length/3;
      for(const s of sides) for(const [a,b] of [[1,1],[1,-1],[-1,-1],[-1,1]])
        vertex(x+a*l/2,y+s*h/2,z+b*w/2,c);
      join(start,4,2);
    }
    function tube(a,b,r,c,n=close?6:4,r2=r) {
      const axis=new THREE.Vector3().subVectors(new THREE.Vector3(...b),new THREE.Vector3(...a)).normalize();
      const u=new THREE.Vector3(0,Math.abs(axis.y)<.9?1:0,Math.abs(axis.y)<.9?0:1).cross(axis).normalize();
      const v=axis.clone().cross(u), start=pos.length/3;
      for(const pt of [a,b]) for(let i=0;i<n;i++) {
        const t=i*2*Math.PI/n, d=pt===a?r:r2;
        const off=u.clone().multiplyScalar(Math.cos(t)*d).addScaledVector(v,Math.sin(t)*d);
        vertex(pt[0]+off.x,pt[1]+off.y,pt[2]+off.z,c);
      }
      join(start,n,2);
    }
    const lamp=(x,y,z,r,c)=>tube([x-.026,y,z],[x,y,z],r,c,N,r*.94);
    // 保留兩輪接地點。近看輪圈內側有碟盤、輪輻與前叉。
    for(const x of [-.575,.586]) {
      const wheel=(r,w,c,n)=>tube([x,.222,-w],[x,.222,w],r,c,n);
      wheel(.222,.056,tire,close?20:8);
      wheel(.151,.061,sport?[120,67,20]:rim,close?16:8);
      if(close) {
        wheel(.128,.064,ev?rim:dark,16);
        wheel(.055,.094,chrome,10);
        for(const s of sides) for(let j=0;j<(ev?0:5);j++) {
          const t=j*Math.PI*.4;
          tube([x,.222,.07*s],[x+.14*Math.cos(t),.222+.14*Math.sin(t),.07*s],.012,rim,4);
        }
        if(x>0) tube([x,.222,.072],[x,.222,.082],.091,chrome,12);
      }
    }
    const height=[.69,.695,.677,.709,.677,.669][id], bar=[.985,1.01,.975,.958,1.015,.949][id];
    for(const s of sides) {
      tube([.586,.222,.083*s],[.463,.646,.102*s],.025,chrome);
      tube([-.575,.222,s*.08],[-.38,.52,s*.14],.027,dark);
      if(close) tube([.586,.222,.083*s],[.539,.399,.09*s],.033,rim);
    }
    // 踏板、後輪傳動蓋及排氣管，電動版改成電池包。
    shell(dark,[[.186,.033,.35,.124],[.244,.02,.406,.18],[.301,.02,.388,.177]],.58);
    box(-.384,.235,-.124,.515,.132,.11,dark);
    if(ev) box(-.015,.306,0,.515,.142,.325,paint);
    else {
      tube([-.772,.24,.154],[-.253,.219,.154],.067,sport?dark:rim,close?9:5,.045);
      if(close) tube([-.791,.24,.154],[-.769,.24,.154],.033,tire);
    }
    const round=classic||mini, shape=round?1:sport?.78:.57;
    const rears=[
      [[.294,-.21,.185,.118],[.476,-.36,.358,.193],[.603,-.394,.39,.22],[height,-.37,.358,.187]],
      [[.282,-.21,.194,.132],[.448,-.342,.34,.224],[.555,-.383,.401,.253],[.641,-.401,.366,.221],[height,-.375,.31,.166]],
      [[.306,-.205,.175,.139],[.492,-.36,.38,.205],[height,-.387,.36,.201]],
      [[.314,-.19,.181,.107],[.493,-.309,.303,.163],[.63,-.415,.36,.214],[height,-.398,.385,.18],[.775,-.619,.183,.128]],
      [[.284,-.194,.195,.125],[.458,-.33,.32,.154],[.549,-.345,.365,.188],[height,-.34,.353,.169]],
      [[.274,-.206,.163,.114],[.462,-.316,.298,.185],[.573,-.354,.372,.203],[height,-.354,.303,.152]]
    ];
    shell(paint,rears[id],shape);
    const nose=mini?.393:classic?.444:sport?.523:ev?.407:.458;
    shell(paint,[[.236,.305,.095,.128],[.49,nose-.018,.113,round?.205:.188],
      [sport?.676:.744,nose,sport?.156:ev?.077:.119,mini?.173:sport?.225:.209],
      [bar-.094,.448,ev?.062:.087,classic?.161:.121],[bar-.019,.437,.059,.084]],shape);
    shell(paint,[[.411,.587,.209,.084],[.468,.587,.17,.092],[.505,.58,.066,.056]],round?1:.68,close?10:6);
    const sx=cargo?-.202:mini||ev?-.333:-.374, len=cargo?.192:mini||ev?.299:.353;
    shell(leather,[[height-.016,sx,len*.95,.169],[height+.027,sx,len,.197],[height+.087,sx,len*.92,.17],
      [height+.103,sx,len*.81,.14]],round?.89:.58);
    if(sport) shell(dark,[[.761,-.569,.182,.152],[.839,-.571,.164,.157],[.863,-.58,.119,.115]],.66);
    if(cargo) {
      box(-.604,.724,0,.409,.099,.361,dark);
      shell([21,86,68],[[.77,-.595,.197,.207],[1.152,-.595,.213,.229]],.31,8);
      box(-.596,1.17,0,.444,.055,.47,dark);
      box(-.805,.969,0,.019,.066,.399,pearl);
      if(close) for(const s of sides) box(-.599,.961,s*.223,.348,.055,.016,pearl);
    }
    // 車燈依車型分成圓燈、雙眼、橫向燈條與傳統整流罩。
    tube([.428,bar,-.294],[.428,bar,.294],.022,dark);
    if(round) {
      tube([.377,bar,0],[.565,bar,0],.064,paint,N,classic?.108:.088);
      lamp(.583,bar,0,classic?.113:.09,chrome);
      lamp(.599,bar,0,classic?.098:.075,lens);
    } else if(ev) {
      box(.45,bar,0,.129,.11,.291,dark);
      box(.52,bar,0,.023,.044,.244,lens);
    } else {
      shell(paint,[[bar-.061,.443,.112,.166],[bar+.016,.443,.129,.195],[bar+.088,.426,.072,.127]],.72);
      if(sport) {
        for(const s of sides) {
          tube([.568,.687,s*.088],[.641,.709,s*.088],.061,dark,8);
          lamp(.664,.709,s*.088,.052,lens);
        }
        shell(visor,[[.817,.482,.047,.158],[1.09,.397,.027,.103],[1.158,.369,.014,.079]],.57);
      } else box(.565,bar,0,.066,.087,.199,lens);
    }
    const tx=mini||ev?-.709:sport?-.785:classic?-.762:-.761, ty=sport?.697:mini?.571:.587;
    if(ev) {
      tube([-.746,ty,0],[-.666,ty,0],.089,dark,N);
      tube([-.757,ty,0],[-.745,ty,0],.078,tail,N);
      if(close) tube([-.759,ty,0],[-.756,ty,0],.047,[73,4,3],12);
    } else if(classic) tube([-.814,.568,0],[-.743,.568,0],.069,tail,N);
    else if(sport) for(const s of sides) box(tx,ty,s*.083,.054,.055,.124,tail);
    else box(tx,ty,0,.052,.088,.247,tail);
    box(tx+.021,.461,0,.04,sport?.397:ev?.17:.239,.164,dark);
    box(tx-.009,.427,0,.028,.107,.186,pearl);
    // 半罩帽的面罩朝車頭。小綿羊加前置菜籃。
    if(id===0||mini) {
      const y=height+.098, x=mini?-.391:-.527;
      shell(mini?[191,56,28]:pearl,[[y,x,.124,.118],[y+.114,x,.158,.143],
        [y+.209,x,.119,.115],[y+.247,x,.053,.062]],1,N);
      box(x+.119,y+.116,0,.084,.103,.221,visor);
      if(close) for(const s of sides) tube([x+.046,y+.119,s*.117],[x+.046,y+.119,s*.147],.023,rim);
    }
    if(mini) {
      box(.507,.588,0,.148,.052,.145,dark);
      box(.632,.569,0,.221,.026,.32,dark);
      if(close) {
        for(const s of sides) {
          box(.632,.762,.16*s,.228,.018,.014,dark);
          box(.632+s*.108,.762,0,.014,.018,.325,dark);
          for(let j=-3;j<=3;j++) box(.632+s*.108,.666,.048*j,.011,.189,.011,dark);
          for(let j=-2;j<=2;j++) box(.632+j*.052,.666,s*.16,.011,.189,.011,dark);
        }
      } else box(.632,.663,0,.216,.189,.321,dark);
    }
    if(close) {
      for(const s of sides) {
        const my=bar+(sport?.155:classic?.264:.222), mx=sport?.489:.349;
        tube([.428,bar,s*.161],[mx,my,s*.246],.01,chrome,5);
        tube([mx-.022,my,s*.246],[mx+.018,my,s*.246],.056,dark,8,.042);
        tube([mx-.03,my,s*.246],[mx-.021,my,s*.246],.046,[116,154,183],8);
        tube([.428,bar,s*.195],[.428,bar,s*.299],.029,tire);
        tube([.466,bar,s*.173],[.471,bar-.041,s*.276],.008,chrome,5);
        const blink=ev?.12:.143;
        box(tx+.048,ty,s*blink,.081,.042,.051,dark);
        box(tx+.003,ty,s*blink,.026,.048,.046,amber);
        box(nose+.06,.718,s*.147,.079,.069,.033,amber);
        if(!cargo&&!sport&&!ev) tube([-.452,height-.02,s*.178],[-.709,height+.048,s*.145],.013,chrome);
        for(let k=1;k<=3;k++) box(.104,.305,s*k*.042,.302,.009,.012,tire);
      }
      tube([-.113,.233,.083],[-.218,.022,.208],.014,dark);
      box(-.218,.019,.208,.076,.019,.039,dark);
      box(.367,bar+.028,0,.075,.049,.148,visor);
      box(tx-.025,.44,0,.007,.01,.151,[74,84,88]);
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new THREE.Uint8BufferAttribute(color,3,true));
    g.setIndex(index);
    g.computeBoundingBox();
    g.computeBoundingSphere();
    return g;
  }
  function motorcycles() {
    const mat = new THREE.MeshStandardMaterial({vertexColors:true, flatShading:true});
    materials.moto=mat;
    mat.name = 'jn-scooter-enamel';
    mat.customProgramCacheKey = () => 'jn-moto-89a';
    mat.onBeforeCompile = sh => {
      const decl = 'varying vec3 vJnFinish;\n';
      // 車殼頂點有一圈明暗漸層，依四種原漆的線性色比例辨認，避開燈具及黑塑膠。
      sh.vertexShader = decl + `
        bool jnEnamel(vec3 c, vec3 refColor) {
          float k = clamp(dot(c,refColor)/dot(refColor,refColor),.75,1.);
          return length(c-refColor*k)<.94;
        }
      ` + sh.vertexShader.replace('#include <color_vertex>', `
        #include <color_vertex>
        {
          vec3 c = color.rgb*255.;
          vec2 p = instanceMatrix[3].xz;
          float pick = fract(dot(p,vec2(.31657,.73213)));
          float tone = fract(dot(p,vec2(.71747,-.49113)));
          vJnFinish = vec3(.79,.025,.0);
          if(position.y>.31 && (jnEnamel(c,vec3(9.,15.,24.)) ||
             jnEnamel(c,vec3(222.,202.,157.)) || jnEnamel(c,vec3(59.,79.,91.)) ||
             jnEnamel(c,vec3(96.,5.,9.)))) {
            vec3 paint = pick<.18 ? vec3(.032,.043,.057) :
                         pick<.34 ? vec3(.68,.66,.59) :
                         pick<.49 ? vec3(.25,.31,.35) :
                         pick<.63 ? vec3(.034,.102,.212) :
                         pick<.76 ? vec3(.39,.029,.024) :
                         pick<.86 ? vec3(.039,.16,.145) :
                         pick<.94 ? vec3(.37,.25,.17) : vec3(.136,.072,.131);
            vColor.rgb = mix(paint,color.rgb,.17)*(.81+.31*tone);
            vJnFinish = vec3(.245+.15*tone,.32,.026);
          } else if(position.x<0. && position.y>.66 && position.y<.84 && c.g<30. && c.b<17.) {
            vColor.rgb *= .58+.29*tone;
            vJnFinish = vec3(.94,0.,0.);
          } else if(c.r>130. && c.g<105. && c.b<36.) {
            vColor.rgb *= vec3(.88,.62,.47);
            vJnFinish = vec3(.19,.18,.115);
          } else if(position.x>.49 && c.r>180. && c.g>c.b+20.) {
            vJnFinish = vec3(.15,.36,.084);
          } else if(c.b>95. && c.r<c.b) {
            vJnFinish = position.y>1.15 ? vec3(.11,.84,.015) : vec3(.27,.73,.013);
          }
        }`);
      // look.js 會在此後替換同名 include。先展開原色，略過地面法線與水窪，
      // 保留 common、project_vertex、opaque_fragment 給環境與曝光處理。
      sh.fragmentShader = decl + sh.fragmentShader
        .replace('#include <color_fragment>', THREE.ShaderChunk.color_fragment)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vJnFinish.x;')
        .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vJnFinish.y;')
        .replace('#include <normal_fragment_maps>', '')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vJnFinish.z;');
    };
    // 原車位保留給物理和怪獸卡車，近景照每個車位另選車型。
    // 順序沿街，負數是車頭向路，null 是空格。另給整排少量前後差和斜度。
    const plans=[
      [3,0,-8,null,5,0,9,2,4,-1,null,3,0,1,9,8],
      [9,-3,4,null,0,3,8,-5,2,0,1,null,9,6,3,0],
      [0,8,3,4,0,null,-9,2,9,0,6,5,-3,null,7,0]
    ];
    const groups=new Map(), vacant=[], originals=new Map();
    const mix=(x,z)=>{const t=Math.sin(x*2.71+z*23.16)*7143.18;return t-Math.floor(t);};
    // 101 號附近有小電車、外送箱、空格和反向停的車；轉角茶行前大半車頭朝外。
    const chicken=[8,3,null,-1,7,0,6,9,null,2,4,0,-3,5,0,9];
    const last=[null,null];
    for(const c of bikes) {
      const side=c.rot<0?1:0;
      const prev=last[side];
      const j=prev&&Math.hypot(c.x-prev.x,c.z-prev.z)<1.02 ? prev.j+1 : 0;
      last[side]={x:c.x,z:c.z,j};
      const key=Math.max(0,Math.floor((c.x-495)/48));
      const plan=side&&c.x>=591&&c.x<604?chicken:plans[(key+side)%plans.length];
      const model=plan[j%plan.length];
      originals.set(c.im,c.im.layers.mask);
      if(model===null){vacant.push([c,c.off]);continue;}
      const type=Math.abs(model);
      if(!groups.has(type))groups.set(type,[]);
      const r=mix(c.x,c.z),s=mix(c.z,c.x);
      const reverse=model<0||(!side&&c.x>611&&c.x<621);
      const angle=(reverse?Math.PI:0)+(s-.5)*.24+(plan[(j+1)%plan.length]===null?-.17:0);
      const shift=new THREE.Matrix4().makeTranslation(.32*r-.105,.043,(s-.5)*.118)
        .multiply(new THREE.Matrix4().makeRotationY(angle))
        .multiply(new THREE.Matrix4().makeRotationX((r-.63)*.128));
      groups.get(type).push({c,shift,version:-1});
    }
    const fleets=[];
    for(const [type,slots] of groups) {
      const close=bikeGeometry(type,true), far=bikeGeometry(type,false);
      const mesh=new THREE.InstancedMesh(close,mat,slots.length);
      mesh.name='jn-bike-'+type;
      group.add(mesh);
      fleets.push({mesh,slots,close,far});
    }
    // 逐批同步原有矩陣的縮放和復原，避免切換畫質把已輾過的車又畫回來。
    const temp=new THREE.Matrix4();
    let active=false;
    function update(on,cam) {
      if(active!==on) {
        active=on;
        for(const [m,mask] of originals) m.layers.mask=on?0:mask;
        for(const [c,off] of vacant) {
          if(on)c.off=true;
          else if(off===undefined)delete c.off;
          else c.off=off;
        }
      }
      if(!on)return;
      for(const {mesh,slots,close,far} of fleets) {
        let dirty=false,near=Infinity;
        for(let i=0;i<slots.length;i++) {
          const slot=slots[i], {c}=slot;
          near=Math.min(near,(c.x-cam.position.x)**2+(c.z-cam.position.z)**2);
          if(slot.version===c.im.instanceMatrix.version)continue;
          slot.version=c.im.instanceMatrix.version;
          c.im.getMatrixAt(c.ti,temp);
          mesh.setMatrixAt(i,temp.multiply(slot.shift));
          dirty=true;
        }
        if(dirty) {mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();}
        mesh.geometry=near<65*65?close:far;
      }
    }
    return {update,dispose(){
      update(false);
      for(const {mesh,close,far} of fleets) (mesh.geometry===close?far:close).dispose();
    }};
  }
  function menus() {
    // 一戶一格，左段給櫃檯後牆，右段給店內側貼。與路邊立牌分開。
    const atlas=document.createElement('canvas'), faces=[];
    atlas.width=4096; atlas.height=2048;
    const c=atlas.getContext('2d'), paper='#fff1ce', ink='#30231e', gold='#ffc75f';
    const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    function label(s,x,y,n,w,color) {
      c.font='900 '+n+'px '+font;c.textAlign='center';c.textBaseline='middle';
      c.fillStyle=color;c.fillText(s,x,y,w);
    }
    function dab(x,y,w,h,color,a=0) {
      c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,a,0,Math.PI*2);c.fill();
    }
    // 試玩用菜色，沿用各店商品類別。
    const dishes=[
      [/海南/,'海南雞飯 油蔥雞腿 雞油飯 燙青菜 雞湯'],[/燒臘|港味/,'脆皮燒鴨 叉燒飯 油雞腿 雙拼飯 燒肉'],
      [/福州/,'福州乾麵 魚丸湯 肉燕湯 麻醬麵 滷蛋'],[/鍋貼/,'招牌鍋貼 韭菜鍋貼 水餃 酸辣湯 豆漿'],
      [/便當|盒餐/,'滷排骨飯 雞腿飯 三杯雞 鱈魚飯 時蔬'],[/雞湯/,'香菇雞湯 雞肉粥 雞湯麵 皮蛋粥 小菜'],
      [/魷魚/,'魷魚羹 羹米粉 魷魚麵 羹飯 油豆腐'],[/牛肉/,'紅燒牛肉麵 牛腱麵 清燉麵 牛肉湯 小菜'],
      [/酸菜/,'酸菜魚 水煮魚 金湯魚 白飯 涼拌菜'],[/涼麵/,'芝麻涼麵 雞絲涼麵 辣味涼麵 味噌湯 貢丸湯'],
      [/飯糰/,'午餐肉飯糰 鮪魚飯糰 玉子燒 海苔飯糰 紅茶'],[/吐司|早餐/,'火腿蛋吐司 鮪魚吐司 豬排堡 蛋餅 豆漿'],
      [/雞肉飯/,'雞肉飯 雞片飯 雞腿飯 滷蛋 筍絲'],[/湯屋/,'排骨湯 雞湯 瓜仔肉飯 香菇湯 青菜'],
      [/萊樂/,'鮮食便當 三角飯糰 茶葉蛋 咖啡 飲料'],[/烏龍/,'清香烏龍 焙茶烏龍 烏龍鮮奶 春茶 青茶'],
      [/熟成/,'熟成紅茶 乳香紅茶 熟成檸檬 白玉紅茶 春茶'],[/鮮奶|珍煮/,'珍珠鮮奶茶 黑糖鮮奶 紅茶拿鐵 烏龍奶茶 青茶'],
      [/紅茶/,'招牌紅茶 鮮奶紅茶 檸檬紅茶 冬瓜茶 仙草茶']
    ];
    let index=0,seed=891;
    const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    function dish(x,y,item) {
      c.save();c.translate(x,y);
      dab(1,31,62,9,'#09050399');
      if (/茶|鮮奶|咖啡|拿鐵|豆漿/.test(item)) {
        const milk=/奶|拿鐵|豆漿|乳/.test(item);
        rect(-27,-31,54,61,milk?'#d49c60':/青|綠|春/.test(item)?'#929739':'#a54a13');
        rect(-27,-31,9,60,'#fff4');rect(16,-30,11,60,'#43140955');
        for(let j=0;j<12;j++) dab(rnd()*42-21,-23+rnd()*16,6,5,'#ffe4ae66',rnd());
        if (/珍珠|黑糖|白玉/.test(item)) for(let j=0;j<15;j++) dab(rnd()*44-22,24-rnd()*10,4,4,ink);
        dab(0,-31,29,5,paper);rect(-11,-6,22,18,'#73271d');label('茶',0,3,14,18,paper);
        dab(33,17,18,6,'#719045',-.65);
      } else {
        const soup=/湯|麵|羹|粥|魚/.test(item), bun=/吐司|蛋餅|堡|飯糰/.test(item);
        dab(0,6,69,35,'#baa086');dab(0,1,70,35,'#fffaf0');
        dab(0,1,62,30,soup?'#a74c1c':'#eccd97');
        for(let i=0;i<88;i++) {
          const t=rnd()*6.28,r=Math.sqrt(rnd());
          dab(56*r*Math.cos(t),26*r*Math.sin(t),2+rnd()*5,1.6,soup?'#ffcd6888':'#fffbe5bc',t);
        }
        for(let i=0;i<7;i++) dab(24+rnd()*25,rnd()*26-14,11,6,i%2?'#60852a':'#344f24',rnd()*2);
        const light=/雞|魚|鍋貼|餃|蛋|丸|飯糰/.test(item);
        for(let i=0;i<5;i++) {
          const a=i*17-42,b=Math.sin(i)*4;
          dab(a,b,13,22,'#6e2b11',.37);dab(a,b-3,11,20,light?'#f7ce8d':'#bd5522',.37);
          dab(a-3,b-6,5,14,light?'#fff1ce':'#ee9455',.37);
        }
        if (bun) {
          rect(-46,-16,90,35,'#b6652b');rect(-42,-13,82,26,paper);
          rect(-42,-4,82,7,/飯糰/.test(item)?'#263c32':'#bd5522');rect(-42,3,82,5,gold);
        }
        for(let i=0;i<26;i++) dab(rnd()*72-40,rnd()*29-16,2.7,1.6,['#618a2e','#b83013',paper][i%3],rnd()*3);
      }
      c.restore();
    }
    for(const [a,b,,,,shops] of rows) {
      if (!shops.length) continue;
      const dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz),unit=L/shops.reduce((s,t)=>s+t[0],0);
      const point=(u,v,h)=>new THREE.Vector3(a[0]+(dx*u+dz*v)/L,h,a[1]+(dz*u-dx*v)/L);
      let edge=0;
      for(const [weight,kind,name='',bg,fg] of shops) {
        const w=weight*unit,u=edge+w/2;edge+=w;
        if(!['meal','cart','wood','tea','mart'].includes(kind)) continue;
        const x=index%4*1024,y=Math.floor(index++/4)*256;
        const tea=kind==='tea', accent=tea?'#174c44':'#982e1e';
        const items=(dishes.find(([re])=>re.test(name))?.[1] || (tea?'高山青茶 台灣紅茶 茉香綠茶 鮮奶茶 檸檬茶':'')).split(' ');
        c.save();c.translate(x,y);
        rect(0,0,768,256,'#271c18');
        if(/海南/.test(name)) {
          // 隔著深色木窗看向內用座位。
          rect(0,0,768,256,'#262a20');
          rect(224,43,451,131,'#775137');
          for(let i=0;i<36;i++) rect(226+i*12.4,43,2,131,'#513425');
          for(const x of [289,394,499]) {
            rect(x,64,69,88,ink);rect(x+4,68,61,80,'#ceab78');
            dab(x+34,113,21,16,'#9a5626');dab(x+46,98,7,10,'#5a643f');
            dab(x+25,23,35,12,'#ffc86a20');dab(x+25,23,15,3,paper);
          }
          rect(588,44,68,124,'#19251e');
          [...'海南雞飯'].forEach((v,i)=>label(v,622,61+29*i,24,36,gold));
          for(const x of [207,426,603]) {
            rect(x,175,148,10,'#b5844b');rect(x+69,185,10,70,ink);
            for(const a of [x+7,x+96]) {
              rect(a,158,46,11,ink);
              for(const dx of [0,20,40])rect(a+dx,159,6,91,ink);
            }
          }
        } else if(/豐和|盒餐|鍋貼|餃/.test(name)) {
          const gyoza=/鍋貼|餃/.test(name);
          rect(0,0,768,256,gyoza?'#68716d':'#b7ac96');
          for(let i=0;i<16;i++)rect(i*48,0,2,256,'#38393955');
          for(let i=0;i<8;i++)rect(0,i*32,768,2,'#38393955');
          const hood=gyoza?245:488;
          rect(hood,0,262,94,'#444b47');
          for(let i=0;i<10;i++) rect(hood+6,6+i*8,250,4,'#878b83');
          rect(hood-8,86,278,15,'#b7b9b2');
          if(gyoza) {
            rect(0,0,768,42,'#942922');
            label(items.join('  '),473,21,23,537,paper);
          } else {
            rect(531,146,171,87,'#62625f');rect(542,152,107,81,'#a3a3a0');
            dab(616,145,88,13,'#cdc8b8');rect(601,124,31,12,ink);
          }
          const start=gyoza?508:210;
          rect(start,194,248,13,'#47443a');
          for(let j=0;j<3;j++) for(let k=0;k<9-j*2;k++) {
            const x=start+11+j*79,y=181-k*11;
            if(gyoza) dab(x+31,y+4,32,9,k%2?'#ccc7b5':'#f6f1df');
            else {rect(x,y,67,9,paper);rect(x,y,67,2,'#ad6342');}
          }
        } else {
          // 畫面左邊留給側貼，三張招貼在檯燈下，最下層是瓶罐和碗碟。
          for(let j=0;j<3;j++) {
            const X=190+j*188,s=items[j];
            rect(X,12,182,123,j===1?accent:'#493531');
            if (!s) { for(let k=0;k<6;k++) dab(X+91,116-k*13,64,9,k%2?paper:"#c6b59e"); }
            else {dish(X+91,53,s);rect(X,97,182,38,paper);label(s,X+91,115,29,169,ink);}
          }
          for(let j=0;j<20;j++) {
            const X=j*37+16,H=32+rnd()*32;
            rect(X,211-H,27,H,[accent,'#906135','#575b35','#b3814b'][j%4]);
            rect(X-1,208-H,29,6,gold);rect(X+5,217-H,16,21,paper);rect(X+2,214-H,3,H-6,'#fff4');
          }
          rect(0,211,768,9,'#987157');rect(0,220,768,3,'#ffe4ae');
        }
        rect(768,0,256,256,paper);rect(772,4,248,248,accent);rect(779,11,234,234,paper);
        rect(779,11,234,47,bg?'#'+bg:ink);
        label(name||'現場供應',896,34,32,218,fg?'#'+fg:paper);
        if(name) items.forEach((s,i)=>{
          const h=77+i*36;
          label(s,896,h,29,204,i===0?accent:ink);rect(792,h+17,208,1,'#aa9065');
        });
        else for(let j=0;j<3;j++) label(['歡迎光臨','現場點餐','內用・外帶'][j],896,96+j*52,31,206,ink);
        c.restore();
        function quad(mid,v,width,lo,hi,left,right) {
          const uv=(i,j)=>[(x+i)/4096,1-(y+j)/2048],l=mid+width/2,r=mid-width/2;
          faces.push([[point(l,v,lo),point(r,v,lo),point(r,v,hi),point(l,v,hi)],
            [uv(left,251),uv(right,251),uv(right,5),uv(left,5)]]);
        }
        quad(u,kind==='wood' ? .103 : .076,w-.35,.49,kind==='mart'?2.53:2.37,5,763);
        quad(u+w*.31,.196,w*.22,1.45,2.48,773,1019);
      }
    }
    if(!faces.length) return;
    const map=new THREE.CanvasTexture(atlas);
    map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;textures.push(map);
    materials.menu=new THREE.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.46,roughness:.66});
    sheet(faces,materials.menu,'jn-menu-prints');
  }
  menus();
  const parking=motorcycles();
  parent.add(group);
  return {
    group,patch,variant,reflect,cameraPass,materials,
    update(cam,k) {
      const {x,z}=cam.position;
      group.visible=x>360&&x<820&&z>1210&&z<1600&&Math.abs(z-1400+.68*(x-605))<156;
      for(const [g,count] of upperTiles) g.setDrawRange(0,group.visible?count:Infinity);
      parking.update(group.visible,cam);
      night.value=k;
      materials.glow.emissiveIntensity=1.7+3.2*k;
    },
    dispose(){
      for(const [g] of upperTiles) g.setDrawRange(0,Infinity);
      parking.dispose();
      group.removeFromParent();
      group.traverse(o=>{if(o.isInstancedMesh)o.dispose();o.geometry?.dispose();});
      for(const m of Object.values(materials))m.dispose();
      for(const t of textures)t.dispose();
      rt.dispose();
    }
  };

  function upper({L,shops,style,f,row,box,rod,ball,rand,windowPane}) {
    if (!shops.length || f<2) return;
    // 以店格重量定分戶線，u 由右到左。只覆蓋二樓起的底牆。
    const top=4+(f-1)*3.2;
    const steel = 0x9da8a7, dark = 0x404a4e, cream = 0xe2dfd1;
    const metal = (x,v,w,d,a,b,c=steel)=>box(x,v,w,d,a,b,c,'metal');
    const tube = (x,v,y,X,V,Y,r,c)=>rod(x,v,y,X,V,Y,r,c,'metal',r,6);
    const edges = [0];

    const sum = shops.reduce((n,s)=>n+s[0],0);
    for (const [weight] of shops) {
      const width = L*weight/sum;
      edges.push(edges[edges.length-1]+width);
    }

    // 兩端範圍外的舊屋維持原樣。一樓也用同一條亂數序列，保留原來的起點。
    const outer=row===0||row===13;
    const steps={1:9,2:45,5:136,6:61,7:19,9:19,10:44,11:24,12:15};
    for(let n=steps[row]; n>0; n--) rand();

    // 新機殼連同三角托架固定在窗下，風圈、葉輪和護網沿用舊細節。
    function condenser(x,d,y,anchor=d) {
      const a=x-.1, h=y+1.425, p=d+.49;
      box(x,d+.239,.884,.444,h-.325,h+.325,0xd6d7cb);
      for (const s of [-1,1]) metal(x+s*.32,d+.227-(d-anchor)/2,.055,.466+(d-anchor),h-.37,h-.321,dark);
      for (let i=0;i<4;i++) metal(x+.31,d+.465,.146,.017,h-.208+i*.067,h-.184+i*.067,dark);
      const disc=(v,len,r,c,n)=>rod(a,p+v,h,a,p+v+len,h,r,c,'metal',r,n);
      disc(-.039,.056,.287,steel,16);
      disc(.014,.012,.258,0x222e32,16);
      const phase=outer ? rand()*Math.PI*2 : .36;
      for (let j=0;j<3;j++) {
        const t=phase+j*Math.PI*2/3;
        rod(a,p+.037,h,a+.172*Math.cos(t),p+.037,h+.172*Math.sin(t),
            .027,0x617076,'metal',.066,5);
      }
      disc(.028,.074,.063,0xa1adab,8);
      for (let i=-3;i<=3;i++) {
        const z=i*.072, w=2*Math.sqrt(.27*.27-z*z);
        metal(a,p+.112,w,.016,h+z-.008,h+z+.008,0xb4bcba);
      }
      for (const s of [-1,1]) {
        metal(a+s*.117,p+.128,.015,.017,h-.245,h+.245);
        for (const z of [-.24,.24]) metal(a+s*.117,p+.068,.024,.128,h+z-.012,h+z+.012);
        const q=x+s*.32;
        tube(q,anchor+.013,y+.752,q,d+.443,y+1.065,.022,dark);
      }
      metal(x+.308,p-.011,.122,.044,y+1.598,y+1.647,row%2 ? 0x387b87 : 0x647581);
      tube(x+.421,d+.282,y+1.28,x+.516,d+.288,y+1.167,.033,cream);
      tube(x+.516,d+.288,y+1.167,x+.516,anchor+.012,y+.844,.033,cream);
    }

    // 沿樓梯窗旁的實牆走管，每層有接頭和管夾，低端轉入樓板。
    function riser(x,d) {
      const v=d+.094;
      tube(x,v,4.26,x,v,top-.177,.052,0xb6b5a8);
      tube(x,d,4.14,x,v,4.26,.052,0xb6b5a8);
      tube(x,v,top-.177,x,d,top-.07,.052,0xb6b5a8);
      for (let y=4.62;y<top;y+=3.2) {
        metal(x,d+.048,.166,.11,y-.043,y+.043,dark);
        tube(x,v,y-.057,x,v,y+.057,.068,steel);
        tube(x,v,y+.19,x,v,y+.28,.063,cream);
      }
    }

    // 長盆另加花台，補垂藤。鐵窗的淺架放獨立小陶盆。
    function garden(x,v,y,potted,size=1,lean=0) {
      if (potted) {
        rod(x,v,y,x,v,y+.208,.092,0xa65335,'base',.128,8);
        rod(x,v,y+.177,x,v,y+.224,.139,0xcc7950,'base',.139,8);
        y+=.217;
      }
      if(outer) size=.85+rand()*.36;
      for (let i=0;i<(outer?6:4);i++) {
        const t=i*2.4+row+lean, r=(.105+i*.025)*size;
        const a=x+Math.sin(t)*r, b=v+Math.cos(t)*r*(potted ? .38 : .7);
        const h=y+(.44-i*.049)*size;
        rod(x,v,y-.014,a,b,h,.049,i%2 ? 0x548042 : 0x346839,'base',.009,5);
        if (i<(outer?3:2)) ball(a,b,h-.045,.086,.068,.115,[0x89a94d,0x487b39,0x699947][i]);
      }
      if (!potted&&(outer||lean<0)) {
        const length=outer ? 1 : size, dx=.12+lean*.078;
        tube(x,v,y+.048,x+.09,v+.293,y+.045,.014,0x42582b);
        tube(x+.09,v+.293,y+.045,x+dx,v+.342,y-.41*length,.012,0x42582b);
        for (let i=0;i<(outer?5:3);i++) ball(x+(i%2 ? .063 : .143)+lean*i*.019,v+.322,y+.018-(outer ? .096 : .175)*i*length,
          .089,.069,.103,i%2 ? 0x4d7c32 : 0x799d42);
      }
    }

    if(outer) return ends();

    // 江南街沿街立面。樓上分界可跨過店面，整數為店格邊界，小數為格內比例。
    // 從街上看由右往左，樓層從二樓往上。前後深度及受遮擋的部位為估計。
    const bronze=0x50463d, ink=0x303438, jade=0x3c816b, white=0xe6e7dc;
    const sand=0xc49e7d, grey=0x8d8b85, blue=0xa9bec1;
    const tileWhite=0xd2ccc0, pink=0xb98779, ochre=0xc2aa8e;
    const glass={墨:0x20282e,深:0x162128,青:0x354a49,松:0x233f39,灰:0x48565b,
      霧:0x7c8380,褐:0x544d43,藍:0x344959,簾:0x353f44,翠:0x80ae9e,碧:0x94b9ac,紗:0xadb4ae};
    // 各跨依序為終點、牆磚、窗框、構造、各層。窗扇按色分隔，斜線分開兩個窗洞。
    const plans={
      1:[
        [.41,0xa3a39f,steel,'灰牆','高窗 墨 右機','高窗 青','高窗 墨'],
        [.74,0xd8d8ce,ink,'白塔','折窗 霧灰霧','長窗 墨灰','折窗 霧霧紗'],
        [1,0xdcdcd2,steel,'白塔','排窗 褐灰褐','短窗 霧灰','短窗 灰墨']
      ],
      2:[
        [1,pink,steel,'右磚','橫籠 松青灰 右機 藍簷','直柵 霧紗青 右機','格籠 墨灰青 藍簷 管','菱網 深墨 右機 黑簷'],
        [2,0xd0c9b7,ink,'內廊','黑欄 深灰墨深','黑欄 灰灰霧灰 封','架欄 深墨深 綠簷','格籠 墨松松青 綠簷'],
        [3,0xc7bdad,bronze,'內廊','黑欄 墨深褐灰','架欄 墨深褐 黑簷','架欄 深松墨 密植 淺棚','格籠 墨深灰 黑簷'],
        [4,0xb07c6f,steel,'左磚','短欄 松灰 左機 綠簷','直柵 褐灰青 左機 黑簷','白籠 灰青灰 綠簷','菱網 深灰 左機 黑簷']
      ],
      5:[
        [.57,0xd2ccc2,steel,'邊牆','排窗 墨霧灰 樹','小窗 灰墨','小窗 墨霧','小窗 墨灰 綠頂'],
        [2,sand,ink,'曲牆','排窗 墨灰青灰墨霧灰墨 黑框 左機','短欄 霧灰墨灰霧褐灰 橘簷 雙盆','封窗 紗霧霧紗灰霧紗 白框 右機','開廊 墨松青 拱棚 盆栽 扇頂'],
        [3,0xb99b7c,steel,'梯帶','小窗 墨灰','小窗 灰墨','小窗 青墨','小窗 霧灰'],
        [4.41,0xc6a585,steel,'曲牆','菱網 褐墨灰深灰墨 黑簷','短欄 灰灰霧灰紗灰 米簷 右機','橫籠 深墨灰墨青墨 白框 右機','開廊 墨灰青 淺棚 盆栽 扇頂'],
        [5.35,0xc6b8a8,steel,'樓心','雙氣窗 灰墨','雙氣窗 青灰','雙氣窗 灰青','雙氣窗 墨灰 小棚'],
        [7,0xbf9778,white,'曲牆','扇籠 灰深青墨灰褐墨 黑簷','菱網 墨灰墨深青墨 雙機 黑簷','菱網 墨松青深 密植','短欄 墨霧灰 綠拱'],
        [8,0xb7987e,steel,'梯帶','小窗 墨青','小窗 墨灰','小窗 霧灰','小窗 褐墨'],
        [9.59,0xc4a385,white,'曲牆','排窗 松青霧青松灰 開扇','白籠 青松灰墨青霧 綠簷','短欄 紗霧灰紗青霧 綠簷 雙盆 左機','短欄 灰墨青 綠棚'],
        [10,0xcbac8e,steel,'邊牆','排窗 青灰 左機','小窗 灰墨','小窗 霧墨','小窗 墨灰']
      ],
      6:[
        [.36,0xc5a27f,steel,'邊牆','菱網 灰青','小窗 褐灰','小窗 灰墨','小窗 深青'],
        [1.92,0xbe997a,steel,'曲牆','菱網 深墨灰褐青墨 黑簷','架欄 深墨青深 右機 雙盆','開廊 深褐墨 雙機 雙盆','短欄 灰霧墨霧 植被 灰頂'],
        [3.68,0xb89370,bronze,'曲牆','菱網 青松霧灰青墨 綠簷 偏植','架欄 青翠翠墨青 綠架 兩端機','封窗 霧灰霧紗霧霧 銅框 兩端機','短欄 深青灰 米簷'],
        [4.18,0xc5a584,steel,'邊牆','短窗 霧墨','小窗 青墨','小窗 灰墨','小窗 墨青'],
        [5.98,0xc7a482,steel,'曲牆','扇籠 灰墨青深墨灰 褐簷','開廊 翠墨深褐 左機','菱網 墨青深灰 盆栽 右機','開廊 灰墨深 黑架'],
        [7,0xb89d82,grey,'梯帶','小窗 深灰','小窗 深墨','小窗 青灰','小窗 深青'],
        [9,0xbe9875,white,'曲牆','排窗 霧灰紗霧灰霧 雙邊機','架欄 墨灰深灰墨青 綠簷 左機','開廊 深青墨 植被','直籠 灰墨青灰墨紗 白框'],
        [10,0xc39a78,ink,'轉柱','短窗 灰墨 右機','短窗 灰霧 黑欄 黑簷','菱網 墨灰 綠簷','直籠 墨霧 白框'],
        [11,0xc29473,ink,'轉角','橫籠 灰褐灰','折窗 墨霧 黑欄 黑簷','折窗 青灰 白網 綠簷','折窗 紗霧霧 灰頂']
      ],
      7:[
        [1.12,0xc6beb3,ink,'白帶','直籠 深墨灰青 銅框','排窗 墨灰霧霧','菱網 深墨青灰 密植 黑簷','直籠 灰墨青 褐簷'],
        [1.58,0xa6927b,bronze,'窄梯','小梯 灰墨 雙機','小梯 青灰','小梯 墨灰','小梯 深墨'],
        [3,0xc9c5bc,steel,'白帶','排窗 紗紗霧灰霧紗紗','封窗 霧灰霧紗青','橫籠 青墨松灰青 綠簷','直籠 深墨灰青']
      ],
      9:[
        [.38,ochre,steel,'石柱','綠橫 灰墨','短窗 霧青','短窗 灰灰','直柵 墨灰 褐簷'],
        [1,0xc4ac8e,steel,'砂磚','綠橫 墨松青灰 盆栽','排窗 霧灰霧墨 淺棚','封窗 灰霧青霧','排窗 紗霧霧紗'],
        [2,0xb9a184,steel,'砂梯','小梯 深墨','小梯 灰青','小梯 墨灰','小梯 灰霧'],
        [2.7,0xbba188,ink,'砂磚','診窗 松青松青 右機','菱網 墨青灰 黑簷','封窗 藍灰霧灰 黑框','直籠 青灰墨 白框'],
        [3.07,ochre,steel,'石柱','診窗 碧翠','長窗 碧碧','拱窗 青霧 短架','白籠 墨灰'],
        [3.56,0xc2aa90,white,'折柱','診窗 翠碧碧 開扇','短窗 霧灰 右機','短欄 墨灰 黑簷','直籠 灰青'],
        [4,0xc2a88c,white,'折柱','診窗 碧翠碧 開扇','短窗 霧青','扇籠 深墨 黑簷','直籠 墨灰'],
        [5,blue,ink,'右弧','弧籠 霧青/灰墨 白框','弧窗 灰墨/深灰','弧窗 霧灰/灰青 左架','雙窗 霧灰/墨灰 淺棚']
      ],
      10:[
        [1,0xa8a5ae,steel,'方廊','橫籠 灰青松墨青 密植 淺棚','開廊 深灰墨','封窗 紗霧霧灰 右架','排窗 灰青霧 米頂'],
        [1.33,0xbebeb9,bronze,'方梯','折窗 青霧青','折窗 墨灰墨','折窗 霧灰霧','折窗 紗灰紗'],
        [2.14,0xa8a5ad,cream,'方廊','封窗 霧灰紗霧灰 左機','開廊 深墨青 植被','架欄 墨灰深 黑框 米簷','短欄 灰墨青 米頂'],
        [3,blue,ink,'左弧','雙窗 墨灰/灰墨 左機','弧窗 墨灰/深灰','弧欄 霧墨/青灰 米簷','雙窗 青霧/墨灰']
      ],
      11:[
        [1,0xcac3b7,white,'紅嵌','排窗 深灰霧青簾灰霧褐 白框','菱網 墨灰青深 兩端機 盆栽','排窗 灰霧青紗霧青霧','排窗 深墨褐灰墨深 黑框 小棚'],
        [2,0x855250,steel,'紅梯','小梯 墨青','小梯 灰墨','小梯 墨灰','小梯 青灰'],
        [3,0xb8ae9f,steel,'紅嵌','橫籠 墨灰深青','綠橫 松青深灰 盆栽','封窗 灰霧灰青 綠簷','直籠 深墨灰 黑簷'],
        [4,0xc8c7bd,dark,'白磚','直柵 墨灰 右機','花籠 墨青 右機 綠簷','菱網 灰墨 綠簷 白框','短窗 霧灰'],
        [5,0xc9c7bc,dark,'白磚','直柵 墨灰','花籠 青灰 綠簷','菱網 青墨 綠簷 白框','直籠 深灰 右機']
      ],
      12:[
        [1,0xcdc6b9,bronze,'紅嵌','扇籠 深墨灰墨灰 淺棚','排窗 墨灰褐灰墨青 黑框 盆栽','菱網 深墨灰 黑簷','菱網 墨青深 雙機 灰頂'],
        [2,0xd0cdc2,steel,'白磚','扇籠 青灰墨 淺棚','短窗 墨灰 黑框','直籠 灰霧 右機','封窗 霧紗灰'],
        [3,0xd1cec4,0x737c65,'斜角','直籠 青霧灰紗 左機 雙機 褐簷','直籠 霧墨灰青 褐簷','橫籠 灰紗灰霧 淺棚','橫籠 墨霧灰青 淺棚']
      ]
    };
    function windowSet(x,d,w,lo,hi,c,panels,trans=.76) {
      const pitch=w/panels.length, rail=lo+(hi-lo)*trans;
      box(x,d+.013,w,.04,lo,hi,0x172022);
      for(let j=0;j<panels.length;j++) {
        const u=x-w/2+pitch*(j+.5), kind=panels[j];
        box(u,d+.036,pitch-.02,.016,lo+.024,hi-.02,glass[kind],'glass');
        if(kind==='簾') {
          const hem=lo+(hi-lo)*.32;
          box(u,d+.048,pitch-.038,.016,hem,hi-.035,0xaba593);
          metal(u,d+.055,pitch-.047,.012,hem-.03,hem,cream);
        }
        if(kind==='霧') box(u,d+.049,pitch-.034,.013,rail,hi-.029,0x809090,'glass');
      }
      windowPane(x,d+.065,w-.046,lo+.028,hi-.031);
      for(const h of [lo,rail,hi]) metal(x,d+.084,w+.035,.054,h-.024,h+.024,c);
      for(let j=0;j<=panels.length;j++) {
        const t=x+(j-panels.length*.5)*pitch, slide=j%2&&j<panels.length;
        metal(t,d+.098,slide ? .031 : .055,.048,lo-.02,hi+.024,c);
        if(slide) metal(t+.041,d+.111,.019,.026,lo,rail,steel);
      }
      metal(x,d+.093,w+.108,.192,lo-.078,lo-.026,steel);
    }

    // 在水平或斜切的兩端之間放一支方管，弧線、轉角都用同一對端點。
    function chord(x,v,X,V,depth,lo,hi,c,m='metal') {
      box((x+X)/2,(v+V)/2,Math.hypot(X-x,V-v)+.003,depth,lo,hi,c,m,Math.atan2(V-v,X-x));
    }
    function awning(x,w,d,y,c,reach=.48) {
      const v=d+reach;
      box(x,d+reach*.5,w,reach,y,y+.055,c);
      metal(x,v,w+.018,.045,y-.062,y+.034,c);
      for(const s of [-1,1]) {
        const u=x+s*(w/2-.16);
        tube(u,d+.016,y-.235,u,v-.04,y-.015,.018,steel);
      }
    }

    // 斜網在窗框內裁齊，避免兩端懸空。
    function net(x,w,v,a,b,c) {
      const slope=.735, h=b-a, pitch=.255;
      for(let j=-Math.floor(h*slope/pitch);j<w/pitch;j++) {
        const lo=Math.max(0,-j*pitch/slope), hi=Math.min(h,(w-j*pitch)/slope);
        if(hi-lo<.04) continue;
        for(const s of [-1,1]) tube(x+s*(j*pitch+lo*slope-w/2),v+s*.01,a+lo,
          x+s*(j*pitch+hi*slope-w/2),v+s*.01,a+hi,.009,c);
      }
    }
    function grille(x,w,d,v,y,kind,c) {
      const a=y+1.12,b=y+2.846;
      const horizontal=['橫籠','綠橫','扇籠'].includes(kind);
      const fan=kind==='花籠', diamond=kind==='菱網';
      const depth=v-d;
      for(const h of [a,b]) metal(x,d+depth/2,w+.092,depth+.071,h-.03,h+.03,c);
      for(const s of [-1,1]) {
        const u=x+s*w/2;
        metal(u,v,.042,.053,a,b,c);
        metal(u,d+depth*.58,.024,.025,a,b,c);
        for(const h of [a+.31,b-.28]) metal(u,d+depth/2,.025,depth,h,h+.025,c);
      }
      if(diamond) net(x,w,v,a,b,c);
      else {
        const bars=Math.ceil(w/(kind==='扇籠' ? (row===12 ? 1.28 : .88) : horizontal ? .69 : .2));
        for(let j=1;j<bars;j++)
          metal(x+(j/bars-.5)*w,v,j%4===0 ? .034 : .021,.028,a,b,c);
        const rails=kind==='扇籠' ? [.1,.288,.477,.666,.86,1.03,1.18] : horizontal ? [.12,.27,.42,.57,.72,.87,1.02,1.17,1.32,1.47,1.62] :
          [.15,.34,.75,1.17,1.48];
        for(const h of rails) metal(x,v+.017,w,.022,a+h,a+h+.023,c);
        if(fan) for(let j=0;j<bars-1;j+=2) {
          const u=x+((j+1)/bars-.5)*w;
          for(const s of [-1,1]) tube(u+s*w/bars,v+.023,a+1.49,u,v+.023,b-.01,.012,c);
        }
      }
      if(kind==='綠橫') awning(x,w+.14,d,b+.057,jade,depth+.103);
    }
    // 梯間並排的小窗和窗台下的水漬。
    function stairs(x,d,y,panels) {
      for(const s of [-1,1]) {
        const u=x+s*.356,lo=y+1.235,hi=y+1.834;
        box(u,d+.017,.58,.048,lo,hi,glass[panels[s>0?1:0]],'glass');
        windowPane(u,d+.056,.532,lo+.022,hi-.022);
        for(const j of [-1,1]) metal(u+j*.285,d+.073,.04,.053,lo,hi,steel);
        for(const h of [lo,hi]) metal(u,d+.061,.616,.087,h-.022,h+.022,steel);
        metal(u,d+.087,.652,.182,lo-.056,lo-.023,grey);
        // 窗下水痕沿著磚縫往下。
        for(const [dx,width,h] of [[-.215,.075,.46],[-.126,.036,.73],[.063,.087,.29],[.209,.05,.58]])
          box(u+dx*s,d+.003,width,.011,lo-h,lo-.055,0xb0aea1);
      }
    }

    // 轉角玻璃的斜邊接回柱子。中段保留反光，兩翼另外做斜框。
    function bevel(x,w,d,v,y,panels,tile) {
      const mid=w-1.46, lo=y+.986, hi=y+2.736;
      box(x,(v+d)/2,mid,v-d,lo-.12,hi+.135,tile);
      windowSet(x,v,mid,lo,hi,steel,panels,.77);
      for(const s of [-1,1]) {
        const a=x+s*mid/2,b=x+s*(w/2-.178);
        const near=v+.04, far=d+.112;
        chord(a,near,b,far,.044,lo,hi,glass[s>0?panels.at(-1):panels[0]],'glass');
        for(const z of [lo,lo+.77*(hi-lo),hi])
          chord(a,near+.03,b,far+.03,.061,z-.026,z+.026,steel);
        metal(b,far,.074,.106,lo,hi,steel);
        metal(a,near+.026,.054,.113,lo,hi,steel);
        for(const z of [lo-.142,hi+.048]) {
          chord(a,near+.047,b,far+.047,.139,z,z+.108,tile,'base');
          for(let j=0;j<5;j++) {
            const t=(j+.5)/5,p=near+(far-near)*t;
            box(a+(b-a)*t,(p+d)/2,Math.abs(b-a)/5+.002,p-d,z+.005,z+.103,tile);
          }
        }
      }
    }

    // 米黃磚的圓角矮牆。中段七個穿透的長孔，兩側圓弧轉回側柱。
    function parapet(x,w,v,y,c) {
      const radius=Math.min(.541,w*.1), width=w-2*radius;
      for(const [a,b] of [[.24,.352],[.813,.958]]) box(x,v-.075,width,.144,y+a,y+b,c);
      for(let j=-2.5;j<3;j++) box(x+j*.253,v-.075,.139,.144,y+.352,y+.813,c);
      for(const s of [-1,1]) {
        box(x+s*(width+1.658)/4,v-.075,width/2-.829,.144,y+.352,y+.813,c);
        const center=x+s*width/2;
        for(let j=0;j<5;j++) {
          const angle=j*Math.PI/10, next=angle+Math.PI/10;
          const a=center+s*radius*Math.sin(angle), b=center+s*radius*Math.sin(next);
          const p=v-.075-radius*(1-Math.cos(angle)),q=v-.075-radius*(1-Math.cos(next));
          chord(a,p,b,q,.147,y+.238,y+.958,c,'base');
          chord(a,p,b,q,.156,y+.959,y+1.006,grey);
        }
        const reach=v-.05-radius;
        box(center+s*radius,reach/2,.145,reach,y+.242,y+.959,c);
        metal(center+s*radius,reach/2,.157,reach,y+.96,y+1.005,grey);
      }
      metal(x,v-.076,width,.165,y+.959,y+1.006,grey);
      for(const h of [.413,.526,.639,.752]) for(const s of [-1,1])
        box(x+s*(width+1.658)/4,v-.002,width/2-.829,.009,y+h,y+h+.009,0x9e815e);
    }

    // 弧形小陽台有厚實的磁磚胸牆。只在有包籠的樓層加整圈鐵條。
    function roundBay(x,w,d,y,panels,tile,side,kind,shelf) {
      const [a,b]=panels.split('/'), center=x+side*w*.218,r=w*.18;
      const u=x-side*w*.224, width=w*.36;
      const covered=kind==='弧籠', rail=kind==='弧欄', back=d+.095;
      windowSet(center,d,r*1.85,y+.69,y+2.68,ink,a);
      windowSet(u,d,width-.163,y+1.086,y+2.598,dark,b);
      for(const s of [-1,1]) box(u+s*width/2,d+.098,.128,.227,y+.856,y+2.758,tile);
      for(const h of [.856,2.637]) box(u,d+.105,width+.14,.242,y+h,y+h+.121,tile);
      box(u,d+.006,width-.025,.022,y+.346,y+.586,0x495858);
      if(covered||shelf) grille(u,width-.082,d,d+(covered ? .224:.489),y,'橫籠',steel);
      const color=covered?white:ink;
      const pt=j=>[center-r*Math.cos(j*Math.PI/14),back+.838*Math.sin(j*Math.PI/14)];
      for(let j=0;j<=14;j++) {
        const [p,v]=pt(j);
        if(covered||rail) metal(p,v,.032,.033,y+1.055,y+(rail?1.67:2.777),color);
        if(!j) continue;
        const [P,V]=pt(j-1);
        const depth=(V+v)/2-d;
        box((P+p)/2,d+depth/2,p-P+.001,depth,y+.314,y+.428,tile);
        chord(P,V,p,v,.114,y+.314,y+1.069,tile,'base');
        chord(P,V,p,v,.127,y+1.07,y+1.125,0x8c9998);
        if(covered||rail) for(const z of (covered?[1.22,1.46,1.7,1.94,2.18,2.42,2.66,2.751]:[1.34,1.638]))
          chord(P,V,p,v,.032,y+z,y+z+.031,color);
      }
      if(covered||rail) awning(center,2*r+.202,d,y+2.79,0xd8d4b3,1.068);
    }
    // 外推鐵架的托臂、洗石子檯面及低欄。扇花的放射桿從上橫檔展開。
    function rack(x,w,d,v,y,c,height=.46) {
      const reach=v-d;
      metal(x,d+reach/2,w+.054,reach+.035,y-.067,y,c);
      const n=Math.ceil(w/.82);
      for(let j=0;j<=n;j++) {
        const u=x+w*(j/n-.5);
        tube(u,d+.014,y-.314,u,v-.044,y-.035,.02,dark);
        metal(u,v,.03,.03,y,y+height,c);
      }
      for(const s of [-1,1]) metal(x+s*w/2,d+reach/2,.033,reach,y+height-.035,y+height,c);
      for(const h of [.45,1]) metal(x,v,w,.037,y+h*height-.03,y+h*height,c);
    }
    function fanlight(x,w,d,y,c) {
      const v=d+.366, n=Math.max(2,Math.round(w/(row===12?1.28:.88))),pitch=w/n;
      grille(x,w,d,v,y,'扇籠',c);
      for(let j=0;j<n;j++) {
        const u=x+(j+.5-n/2)*pitch;
        if(row===12) for(let k=0;k<8;k++) {
          const t=k*Math.PI/8,T=t+Math.PI/8;
          tube(u+.485*pitch*Math.cos(t),v+.037,y+2.306+.505*Math.sin(t),
               u+.485*pitch*Math.cos(T),v+.037,y+2.306+.505*Math.sin(T),.016,c);
        }
        for(let k=-2;k<=2;k++) {
          const t=k*Math.PI/6;
          tube(u,v+.034,y+2.305,u+pitch*.481*Math.sin(t),v+.034,y+2.305+.497*Math.cos(t),.012,c);
        }
      }
    }
    // 轉折鐵窗兩段錯開，短邊接回去。下層深色直條、上層淺色橫格。
    function cornerGrille(x,w,d,y,high) {
      const a=y+1.123, b=y+2.812;
      const c=high?0xb8b69c:0x626853, roof=high?0xc3c0ab:0x5a4e43;
      const left=x+w/2, right=x-w/2, step=x+w*.109;
      const v=d+(high ? .722:.846), back=v-(high ? .194:.383);
      const outline=[[right,d],[right,back],[step,back],[step,v],[left,v-.175],[left,d]];
      for(let k=1;k<outline.length;k++) {
        const [u,p]=outline[k-1],[U,P]=outline[k];
        const n=Math.ceil(Math.hypot(U-u,P-p)/(high ? .527:.155));
        for(let j=0;j<n;j++) metal(u+(U-u)*j/n,p+(P-p)*j/n,j ? .024:.045,.039,a,b,c);
        for(let j=0;j<=(high?10:4);j++) {
          const h=a+(b-a)*j/(high?10:4);
          chord(u,p,U,P,.038,h-.018,h+.018,c);
        }
        chord(u,p+.037,U,P+.037,.105,b,b+.114,roof);
      }
      for(const [u,U,h] of [[right,step,back],[step,left,v-.093]]) {
        for(const z of [a,b+.069]) metal((u+U)/2,(h+d)/2,U-u,h-d,z-.029,z+.026,z===a?c:roof);
        for(const t of [u+.091,U-.091]) tube(t,d,y+.817,t,h-.04,a-.03,.023,c);
      }
    }
    function planter(x,w,v,y,dense) {
      const n=dense?Math.min(9,Math.ceil(w/.511)):Math.min(5,Math.ceil(w/.988));
      box(x,v,w,.284,y-.165,y,0x785742);
      metal(x,v+.145,w+.012,.034,y-.067,y-.028,bronze);
      const stems=dense ? [[1.08,-.7],[1.67,.3],[1.35,-1],[1.83,.8],[1.15,-.3],[1.49,.6],[1.19,-.3],[1.71,.55],[1.29,-1]] :
        [[.68,-.5],[.9,.6],[.65,.2],[.89,-.7],[.74,.9]];
      for(let j=0;j<n;j++) {
        const [size,lean]=stems[j];
        garden(x+((j+.5)/n-.5)*w,v,y,!dense||j===1||j===3,size,lean);
      }
    }
    // 棚架輪廓依實景分成黑色方格架、綠色拱棚、淺色板、浪板。
    function canopy(x,w,d,v,y,kind) {
      const arch=kind==='拱棚'||kind==='綠拱', grid=kind==='黑架';
      const tint=kind==='綠棚'||kind==='綠拱'?0x639885:kind==='灰頂'?0x74776f:grid?0x374041:0xc6c4aa;
      const n=arch?12:Math.max(4,Math.ceil(w/.83)),p=v+.324,h=p-d;
      const at=t=>y+(arch ? .336*(1-t*t):0);
      // 棚柱落在窗邊的三角撐上，拱形屋面兩端另收邊。
      for(const sign of [-1,1]) {
        const u=x+sign*(w/2-.046);
        metal(u,v,.047,.048,y-1.99,at(1-1/n)+.037,steel);
        metal(u,(v+d)/2,.054,v-d+.052,y-2.028,y-1.97,steel);
        tube(u,d,y-2.374,u,v,y-2.016,.021,dark);
      }
      for(let j=0;j<n;j++) {
        const t=(j+.5)*2/n-1,u=x+t*w/2,z=at(t);
        box(u,d+h/2,w/n-.004,h,z,z+.048,grid?0xb3b7af:tint,grid?'glass':'base');
        const last=j?at(t-2/n):z;
        metal(u-w/(2*n),d+h/2,grid ? .085:.036,h+.029,Math.min(z,last)-.069,Math.max(z,last)+.052,grid?ink:steel);
        metal(u,p,w/n+.002,.048,z-.086,z+.054,grid?ink:grey);
      }
      metal(x+w/2,d+h/2,.044,h+.023,y-.065,at(1-1/n)+.07,steel);
      if(grid) for(const t of [.04,.34,.66,.95]) metal(x,d+t*h,w,.084,y-.093,y-.012,ink);
    }
    function cable(x,X,v,y,Y,sag) {
      const h=t=>y+(Y-y)*t-sag*4*t*(1-t);
      for(const [u,z] of [[x,y],[X,Y]]) {
        tube(u,.124,z+.081,u,v,z,.019,ink);
        metal(u,v,.056,.049,z-.032,z+.032,steel);
      }
      for(let j=0;j<7;j++) tube(x+(X-x)*j/7,v,h(j/7),x+(X-x)*(j+1)/7,v,h((j+1)/7),.017,ink);
    }

    function floor(x,w,tile,frame,wall,profile,i,info) {
      const [kind,panels,...parts]=info.split(' '), has=p=>parts.includes(p);
      const y=4+i*3.2, street=row===5||row===6;
      const narrow=['小窗','小梯','雙氣窗','高窗'].includes(kind);
      const red=profile==='紅嵌', inset=profile==='左磚'||profile==='右磚';
      const vent=profile==='曲牆'&&i>0, gallery=profile==='方廊';
      const open=kind==='開廊'||kind==='架欄'||kind==='黑欄'&&!has('封');
      const sill=vent?1.037:gallery?1.01:open ? .945:.64;
      const bar=street?0x928d83:gallery?0x93929d:red?0x694545:row===9?0xa19e92:tile;
      const color=has('白框')?white:has('銅框')?bronze:has('黑框')?ink:frame;
      const long=kind==='排窗'||kind==='封窗'||kind==='診窗';
      const boxed=kind==='折窗', canopyTop=parts.find(t=>['拱棚','綠拱','灰頂','米頂','綠棚','黑架','小棚'].includes(t));
      const d=narrow||open||boxed ? wall : vent ? .674 : kind==='診窗' ? .49 :
        long ? (i ? .637 : .476) : gallery ? .48 : profile==='內廊' ? .594 : wall+.068;
      const v=vent||open||gallery?sill:d+.043;
      if(d>wall) box(x,(d+wall)/2,w-.021,d-wall+.003,y+.033,y+3.182,tile);
      if(street||row===9||red||profile==='白帶'||gallery) {
        const h=street ? .438:red||profile==='白帶' ? .083:.173;
        const edge=vent ? .542:v;
        box(x,edge/2,w-.011,edge,y+.022,y+h,bar);
      }
      if(narrow) {
        if(kind==='雙氣窗') stairs(x,d,y,panels);
        else {
          const ladder=kind==='小梯',high=kind==='高窗';
          const span=Math.min(w-.29,ladder?1.267:high ? .527:.904);
          const a=x+(high?w*.12:0), lo=y+(ladder?1.241:high?2.05:1.464);
          const hi=lo+(ladder ? .91:high ? .518:.657);
          windowSet(a,d,span,lo,hi,color,panels,.825);
          if(profile==='紅梯'||profile==='梯帶'||profile==='砂梯'&&!i)
            for(let k=1;k<6;k++) metal(x,d+.147,span+.05,.029,lo+(hi-lo)*k/6,lo+(hi-lo)*k/6+.022,steel);
          if(profile==='窄梯') awning(a,span+.13,d,hi+.074,grey,.21);
        }
        if(canopyTop) canopy(x,w-.137,d,.79,y+3.393,canopyTop);
        if(has('雙機')) for(const s of [-1,1]) condenser(x+s*.501,d,y-.65);
        if(has('右機')) condenser(x-.43,d,y-.668);
        return;
      }
      if(kind.startsWith('弧')) {
        roundBay(x,w,d,y,panels,tile,profile==='左弧'?1:-1,kind,has('左架'));
        return;
      }
      const width=inset?w*.456:kind==='短窗'?w*.598:kind==='長窗'||kind==='拱窗'?w*.562:
        profile==='白磚'?w*.568:profile==='斜角'?w*.751:w-(long ? .342:open ? .536:.449);
      const a=x+(profile==='左磚'?-.125:profile==='右磚' ? .13:profile==='斜角'?-.065:0)*w;
      const ac=has('右機')||has('左機')||has('兩端機')||has('雙邊機')||has('雙機');
      const bottom=open ? .332:kind==='診窗' ? .976:kind==='長窗' ? .524:ac&&!inset?1.199:vent?1.077:.956;
      const lo=y+bottom,hi=y+(kind==='短窗'?2.449:kind==='拱窗'?2.522:long?2.768:2.696);
      if(inset) {
        // 紅磚翼牆的白框與從下方切進的矩形白磚。
        for(const sign of [-1,1]) box(x+sign*(w/2-.197),d+.026,.369,.093,y+.013,y+3.188,tileWhite);
        box(x,d+.034,w-.094,.104,y+2.787,y+3.193,tileWhite);
        box(x,d+.031,w*.634,.094,y+.014,y+.743,tileWhite);
        box(x,d+.024,w-.461,.079,y+.019,y+.216,tileWhite);
      }
      if(profile==='石柱'||profile==='折柱') {
        // 砂色窗柱凸出牆面，灰邊沿著斜角回折。
        const lip=profile==='折柱' ? .254:.154;
        for(const s of [-1,1]) {
          const u=x+s*(w/2-.071);
          box(u,d+lip/2,.124,lip+.043,y+.022,y+3.192,0xb0a699);
          chord(u,d+lip,u-s*.13,d+.018,.078,y+.021,y+3.191,tile,'base');
          box(u,d+lip/2,.132,lip+.073,y+.015,y+.183,0x938c81);
        }
      }
      if(row===11&&profile==='白磚') {
        const edge=x-w/2+.06;
        chord(edge,d+.268,edge+.241,d+.016,.111,y+.011,y+3.192,tile,'base');
        box(edge,d+.084,.106,.374,y+.013,y+3.19,0xb9b9ae);
      }
      if(profile==='方梯') {
        for(const s of [-1,1]) box(x+s*(w/2-.097),.274,.18,.528,y+.012,y+3.19,0x85848a);
      }
      if(profile==='白帶'||red) {
        box(x,v-.007,w-.055,.034,y+.19,y+.257,0x774d49);
        if(red) box(x-w*.208,v-.01,w*.452,.039,y+.354,y+.804,0x844e4a);
      }
      if(open||vent||gallery) {
        const reach=vent ? .688:v-.054;
        box(x,(reach+.012)/2,w-.032,reach,y+3.024,y+3.192,bar);
        box(x,reach*.5,w-.04,reach,y+2.966,y+3.024,0x595448);
        if(open) {
          box(x,wall+.001,w-.12,.014,y+.271,y+3.031,0x574f45);
          for(const s of [-1,1]) box(x+s*(w/2-.089),reach*.5,.141,reach,y+.238,y+3.083,tile);
        }
        if(vent) {
          box(x,.71,1.777,.028,y+.346,y+.822,open?0x212224:0x554a41);
          parapet(x,w-.186,v,y,tile);
        }
        else {
          box(x,v*.5,w-.056,v,y+.048,y+.259,bar);
          box(x,v-.084,w-.11,.167,y+.25,y+(gallery?1.067:.614),gallery?0x9696a1:tile);
        }
      }
      if(boxed) {
        const depth=profile==='方梯' ? .58:.841;
        bevel(x,w,wall,depth,y,panels,tile);
        if(has('白網')) grille(x,w-1.427,depth,depth+.332,y,'菱網',white);
        if(has('黑欄')) rack(x,w-1.42,depth,depth+.263,y+1.033,ink,.28);
        if(has('綠簷')||has('黑簷')) awning(x,w-.207,wall,y+2.913,has('綠簷')?jade:ink,1.18);
        if(canopyTop) canopy(x,w-.083,wall,1.01,y+3.369,canopyTop);
        return;
      }
      if(kind==='雙窗') {
        const [first,last]=panels.split('/');
        windowSet(x-w*.236,d,w*.342,lo,hi,color,first);
        windowSet(x+w*.24,d,w*.338,lo+.252,hi,steel,last);
      } else windowSet(a,d,width,lo,hi,color,panels,long ? .816:.758);
      if(kind==='診窗'&&has('開扇')) {
        const z=d+.112;
        box(a,d+.045,width,.045,y+.269,y+.846,0x364747);
        for(const h of [.282,.476,.662,.814]) metal(a,z,width,.04,y+h,y+h+.033,color);
        const n=Math.ceil(width/.184);
        for(let j=0;j<=n;j++) metal(a+(j/n-.5)*width,z,.024,.045,y+.281,y+.85,color);
      }
      if(kind==='拱窗') {
        for(let j=0;j<10;j++) {
          const t=j*Math.PI/10,u=t+Math.PI/10;
          tube(a+width*.5*Math.cos(t),d+.107,hi+.342*Math.sin(t),a+width*.5*Math.cos(u),d+.107,hi+.342*Math.sin(u),.036,ink);
        }
      }
      if(has('開扇')) {
        const panel=width/panels.length;
        for(const sign of [-1,1]) {
          const t=a+sign*(width*.5-panel),X=t+sign*panel*.52;
          chord(t,d+.12,X,d+.57,.046,lo+.052,hi-.045,0x748d88,'glass');
          for(const z of [lo+.046,hi-.045]) chord(t,d+.123,X,d+.57,.056,z-.032,z+.032,color);
          metal(X,d+.57,.061,.054,lo+.04,hi-.03,color);
        }
      }
      const cageV=d+.416;
      const cage=['格籠','菱網','橫籠','白籠','花籠','直籠','綠橫','扇籠'].includes(kind);
      if(profile==='斜角') cornerGrille(a,width,d,y,kind==='橫籠');
      else if(kind==='扇籠') fanlight(a,width+.032,d,y,row===12?0xd6caa7:white);
      else if(cage) {
        const wire=kind==='白籠'?white:kind==='菱網'?(has('白框')?white:bronze):kind==='綠橫'?steel:color;
        grille(a,width+.029,d,cageV,y,kind,wire);
        const n=Math.ceil(width/1.462);
        for(let j=0;j<=n;j++) {
          const t=a+(j/n-.5)*width;
          tube(t,d+.013,y+.812,t,cageV-.018,y+1.105,.018,wire);
        }
      }
      if(kind==='直柵') {
        const n=Math.ceil(width/.179);
        for(let j=1;j<n;j++) metal(a+width*(j/n-.5),d+.153,.023,.037,lo,hi,steel);
        for(const h of [lo+.23,hi-.22]) metal(a,d+.151,width,.031,h,h+.024,steel);
      }
      if(kind==='黑欄'||has('黑欄')) {
        const count=Math.ceil(width/.169);
        for(let j=0;j<=count;j++) metal(a+width*(j/count-.5),v-.056,.037,.057,y+.492,y+1.121,ink);
        for(const z of [.51,1.084]) metal(a,v-.056,width+.029,.074,y+z,y+z+.061,ink);
      }
      if(kind==='架欄'||kind==='短欄'||has('短架')||has('右架')||has('扇頂')) {
        const tip=has('右架')?a-width*.327:a, reach=Math.max(v+.305,d+.435);
        rack(tip,has('右架')?width*.32:width+.044,d,reach,y+1.079,color,kind==='架欄' ? .734:.447);
        if(has('扇頂')) for(let j=-3;j<=3;j++) {
          const t=j*Math.PI/7.5;
          tube(a,reach,y+1.14,a+Math.sin(t)*width*.279,reach,y+1.19+.637*Math.cos(t),.019,white);
        }
      }
      if(has('扇頂')||has('盆栽')||has('植被')||has('密植')||has('偏植')||has('雙盆')||has('樹')) {
        const dense=has('密植')||has('植被')||has('偏植');
        const t=has('偏植')?a-width*.234:a;
        const len=width*(has('偏植') ? .45:has('雙盆') ? .335:.864);
        const face=cage?cageV-.127:open||vent?v-.132:d+.165;
        const level=y+(cage?1.316:open||vent?1.232:bottom>1.15?1.342:1.226);
        if(!cage&&!(kind==='短欄'||kind==='架欄'||has('扇頂'))) {
          if(open||vent) metal(t,(d+v)/2,len+.025,v-d+.045,level-.232,level-.164,steel);
          else rack(t,len+.056,d,d+.369,level-.163,steel);
        }
        planter(t,len,face,level,dense);
        if(has('樹')) garden(a+.12,face,level,false,2.24,-.8);
      }
      const shades={黑簷:0x403b34,米簷:0xd5bc90,橘簷:0xaf6033,淺棚:0xbac4ad,綠簷:jade,褐簷:0x694f42,藍簷:0x357b94,綠架:0x428d79};
      const cover=parts.find(p=>shades[p]);
      if(cover&&profile!=='斜角') {
        const reach=has('綠架')?v+.365-d:open?1.112:cage ? .623:.504;
        awning(a,width+.202,d,y+2.934,shades[cover],reach);
        if(has('綠架')) for(let j=0;j<=5;j++) {
          const t=a+width*(j/5-.5);
          metal(t,d+reach/2,.04,reach,y+2.876,y+2.934,jade);
          metal(t,d+reach-.06,.038,.047,y+1.075,y+2.917,jade);
        }
      }
      if(canopyTop) canopy(x,w-.088,wall,Math.max(.924,v),y+3.241,canopyTop);
      if(ac) {
        const offset=inset?w*.314:width/2-.572;
        for(const s of [-1,1]) {
          if(has('左機')&&s<0&&!has('雙機')||has('右機')&&s>0) continue;
          const t=has('雙機')&&has('左機')?a-width*.27+s*.529:has('雙機')?a+s*.537:x+s*offset;
          const face=vent||gallery?v-.04:d+.009;
          condenser(t,face,y+(inset?1.021:-.67),vent ? .517:d);
        }
        if(has('雙機')&&has('左機')) condenser(a+width*.33,d,y-.664);
      }
      if(has('管')) {
        tube(x-w*.32,d+.082,y+1.367,x-w*.307,d+.084,y+2.409,.031,cream);
        tube(x-w*.307,d+.084,y+2.409,x-w*.17,d+.079,y+2.638,.031,cream);
      }
    }

    const at=t=>t===shops.length?L:edges[Math.floor(t)]+(t%1)*(edges[Math.ceil(t)]-edges[Math.floor(t)]);
    let start=0;
    for(const [end,tile,frame,profile,...levels] of plans[row]) {
      const finish=at(end), x=(start+finish)/2,w=finish-start-.023;
      const wall=profile==='灰牆' ? .062 : profile==='方梯' ? .266 : profile==='折柱' ? .413 :
        row===11&&profile==='白磚' ? (end===4 ? .34 : .225) : .152;
      box(x,wall/2,w,wall,4.015,top-.006,tile);
      if(['紅梯','砂梯','轉柱'].includes(profile)) riser(start+.112,wall);
      levels.forEach((info,i)=>floor(x,w,tile,frame,wall,profile,i,info));
      start=finish;
    }
    // 沿著照片可見的線槽接到梯窗，避開一樓招牌。
    if(row===11) {
      cable(at(.91),at(1.88),.43,9.49,6.23,.53);
      cable(at(2.04),at(4.94),.81,8.38,8.54,.33);
      cable(at(3.08),at(4.93),.69,5.33,6.12,.456);
    }
    if(row===6) cable(at(9.11),at(10.83),.99,16.06,16.22,.54);
    if(row===5) cable(at(3.11),at(7.79),.912,4.612,4.497,.286);
    if(row===12) cable(at(1.03),at(2.95),.856,8.164,8.57,.311);

    // 只保留原有街段兩端的構件與分戶。
    function ends() {
      // 衣桿兩頭嵌進側柱。布巾留在欄杆後、原窗前，錯開外機。
      function laundry(u,d,w,y) {
        const v=d-.224;
        tube(u-w/2-.028,v,y+2.51,u+w/2+.028,v,y+2.51,.021,steel);
        const colors=[0x9caebd,0x9c5051,0xeee5cf,0x42687a,0xc19059];
        for (let i=0;i<3;i++) {
          const x=u+(i-1)*.463, z=y+1.62+rand()*.37;
          const tint=colors[(row+i+Math.floor(rand()*3))%colors.length];
          box(x,v+.025,.378,.029,z,y+2.535,tint);
          box(x,v-.009,.375,.043,y+2.323,y+2.531,tint);
          box(x,v+.043,.376,.011,z+.045,z+.071,cream);
          metal(x-.121,v+.026,.026,.063,y+2.466,y+2.563,0xb89c71);
        }
      }

      // 每個窗洞一張反光片，分扇的深淺、紗窗、窗簾在反光片後，立框在前。
      function sash(x,d,w,lo,hi,frame,k) {
        const n=Math.max(2,Math.round(w/.85)), step=w/n, h=hi-lo;
        const trans=lo+h*(k%2 ? .73 : .79);
        box(x,d+.012,w,.038,lo,hi,0x192125);
        for (let j=0;j<n;j++) {
          const a=x-w/2+step*(j+.5);
          const c=[0x354951,0x24353f,0x435858,0x252f35,0x425362][(k+j)%5];
          box(a,d+.034,step-.024,.016,lo+.03,hi-.03,c,'glass');
          if ((j+k)%5===1) {
            const shade=(k%3 ? 0xa9a593 : 0x7b8584);
            box(a,d+.047,step-.041,.014,lo+h*(.24+.5*rand()),hi-.042,shade);
          }
        }
        windowPane(x,d+.065,w-.047,lo+.034,hi-.035);
        for (const y of [lo,hi,trans]) metal(x,d+.087,w+.032,.049,y-.022,y+.022,frame);
        for (let j=0;j<=n;j++) {
          const t=x+(j-n/2)*step;
          metal(t,d+.103,j%2 ? .03 : .052,.058,lo-.021,hi+.021,frame);
          if (j%2 && j<n && w>2.6) metal(t+.042,d+.126,.023,.026,lo,trans,steel);
        }
        metal(x,d+.089,w+.136,.203,lo-.082,lo-.024,steel);
      }

      // 外推防盜窗的側框和頂蓋包到窗洞；弧形花紋只留在靠街的低樓層。
      function cage(x,d,w,y,frame,fan) {
        const v=d+.411, a=y+1.106, b=y+2.887, n=Math.ceil(w/.214);
        metal(x,d+.21,w+.095,.451,a-.055,a,frame);
        box(x,d+.223,w+.123,.48,b,b+.065,fan ? 0x52786a : 0x858680);
        for (const s of [-1,1]) {
          const t=x+s*w/2;
          metal(t,d+.235,.033,.377,a-.016,b+.01,frame);
          metal(t,d+.289,.022,.025,a-.009,b+.009,steel);
        }
        for (let j=1;j<n;j++) metal(x+(j/n-.5)*w,v,.021,.025,a-.01,b+.01,frame);
        for (const z of [.103,.306,.673,1.082,1.395,1.71])
          metal(x,v+.018,w+.024,.024,a+z,a+z+.026,frame);
        if (fan) for (let j=0;j<n-1;j+=2) {
          const t=x+((j+1)/n-.5)*w, r=w/n;
          for (const s of [-1,1])
            tube(t+s*r,v+.034,a+1.416,t,v+.034,b-.082,.012,steel);
        }
      }

      const palette=[0x989894,0xbabbb2,0x878984], rim=0x988f80;
      function mesh(x,w,v,y,c) {
        for(const s of [-1,1]) for(let r=-7;r<w/.204;r++) {
          const l=Math.max(0,-r*.204/.74), h=Math.min(1.84,(w-r*.204)/.74);
          if(h>l+.035) tube(x+s*(r*.204+.74*l-w/2),v+s*.012,y+l,
            x+s*(r*.204+.74*h-w/2),v+s*.012,y+h,.009,c);
        }
      }

      function home(start,width,type,j) {
        const x=start+width/2, w=width-.024, stair=type==='梯';
        const tile=stair ? 0xc6b9a3 : palette[(row+j)%3];
        const face=stair ? .272 : .119;
        const frame=[0x484846,0x979c98,0x4a3933,0xc2c5be][(j+row)%4];
        const span=w-(stair ? .68 : .44);
        box(x,(face+.01)/2,w,face-.01,4.008,top-.008,tile);
        if (stair) riser(start+.16,face);
        for (let i=0;i<f-1;i++) {
          const y=4+i*3.2, k=(row*7+j*11+i*3)%17;
          const open=type==='廊' && k%4!==0;
          const bay=type==='廊'&&!open;
          const d=bay ? .85 : face;
          const depth=open ? .95+.065*(j%3) : d;
          const ac=!stair&&!open&&k%5<2;
          const lo=y+(stair ? .96 : open ? .28 : ac ? 1.218 : .998);
          const hi=y+(stair ? 2.295 : 2.723);
          if (d>face) box(x,(face+d)/2,w-.026,d-face+.008,y+.02,y+3.175,tile);
          box(x,(depth+.048)/2,w-.014,depth+.02,y+.021,y+.252,stair ? tile : rim);
          metal(x,depth+.049,w-.019,.047,y+.061,y+.106,dark);
          box(x,(depth+.066)/2,w-.035,depth+.04,y+2.991,y+3.184,tile);
          if (type==='雙' && span>2.47) {
            const small=span*.286, wide=span-small-.217;
            sash(x+(span-small)/2,d,small,lo+.193,hi,frame,k);
            sash(x-(span-wide)/2,d,wide,lo,hi,frame,k+1);
          } else sash(x,d,span,lo,hi,frame,k);
          if (stair) {
            box(x,d+.041,span,.055,y+2.426,y+2.814,dark);
            for (let a=0;a<4;a++) metal(x,d+.085,span+.012,.073,y+2.45+a*.09,y+2.488+a*.09,steel);
            continue;
          }
          if (open) {
            for (const s of [-1,1])
              box(x+s*(w/2-.1),(depth+.08)/2,.18,depth-.035,y+.242,y+3.012,tile);
            const b=w-.34;
            box(x,depth-.044,b,.143,y+.212,y+.693,tile);
            metal(x,depth+.008,b,.069,y+1.091,y+1.153,frame);
            const bars=Math.ceil(b/.172);
            for (let a=1;a<bars;a++) metal(x+(a/bars-.5)*b,depth,.029,.034,y+.677,y+1.113,frame);
            if (k%3===0) laundry(x,depth,b,y);
            else if (k%3===1) {
              box(x,depth-.191,b*.74,.38,y+.282,y+.745,0x995b44);
              garden(x,depth-.168,y+.745,false);
            }
            if (k%2) box(x,.55,.665,.13,y+2.95,y+2.995,0xffdda0,k===5?'glow':'base');
          } else {
            metal(x,d+.21,span+.133,.449,hi+.077,hi+.144,k%2?0x38594b:steel);
            if (ac) {
              const a=x+(k%2?1:-1)*(span/2-.615);
              condenser(a,d,y-.645);
            }
          }
        }
      }
      // 共用樓梯，電線在每根固定點間略為下垂。
      if (row===0) {
        const center=L*shops[0][0]/sum, split=center-.884;
        home(split,1.768,'梯',2);
        for (const s of [-1,1]) {
          const width=(s<0?split:L-split-1.768)/2;
          for(let j=0;j<2;j++) {
            const x=center+s*(.884+(j+.5)*width), W=width-.38;
            box(x,.083,width-.019,.15,4.008,top-.01,0xc5c4ba);
            for(let i=0;i<f-1;i++) {
              const y=4+i*3.2;
              box(x,.483,width-.035,.922,y+.022,y+.283,0xa7aaa4);
              box(x,.475,width-.04,.904,y+2.969,y+3.18,0xb2b1ac);
              for(const t of [-1,1]) box(x+t*(width/2-.099),.468,.143,.872,y+.271,y+3.001,0xc5c5b9);
              sash(x,.175,W-.081,y+.663,y+2.73,steel,i+j);
              if(!i && s>0) mesh(x,W,1.019,y+1.006,cream);
              if(!i && s<0) {
                for(let k=0;k<8;k++) {
                  const u=x+W*((k+.5)/8-.5), a=(k%2?1:-1)*.31;
                  for(let b=0;b<8;b++)
                    box(u,1.071,W/8*1.048,.026,y+1.012+b*.244,y+1.041+b*.244,0x497c62,'metal',a);
                  metal(u,1.071,.024,.033,y+1.01,y+2.775,0x447159);
                }
              } else if (i===1&&s<0) cage(x,.575,W,y,steel,false);
              else if(i===1) laundry(x,.945,W,y);
              metal(x,.961,W+.056,.169,y+.956,y+1.024,steel);
              for(let a=-6;a<=6;a++) metal(x+a*W/13,.935,.03,.038,y+.26,y+.984,steel);
            }
          }
        }
        for(let k=0;k<3;k++) {
          const Y=t=>6.78+k*.077-.45*Math.sin(t*Math.PI)+.139*Math.sin(t*7+k);
          for(let j=0;j<16;j++) tube(.07+(L-.14)*j/16,1.35,Y(j/16),.07+(L-.14)*(j+1)/16,1.35,Y((j+1)/16),.014,0x24282a);
        }
        return;
      }

      let edge=0;
      shops.forEach(([weight],i)=>{
        const w=L*weight/sum;
        if (w>6.62) {
          const split=w*.55;
          home(edge,split,'廊',i*2);
          home(edge+split,w-split,'雙',i*2+1);
        } else home(edge,w,'雙',i*2);
        edge+=w;
      });
    }
  }
  function stall({L,shops,style,f,row,box,rod,ball,rand}) {
    if (!shops.length) return;
    const ink=0x302829, brass=0xc08b45, oak=0x98562e, steel=0xc5c8c3, milk=0xffefd3, warm=0xffd584;
    const red=0xb73421, leaf=0x699043, yolk=0xffb933, roast=0x963d1b, rice=0xfff4db, sea=0x173b35;
    const metal='metal', glow='glow', glass='glass', sides=[-1,1];
    const tin=(x,v,y,h,r,c,m='base',end=r)=>rod(x,v,y,x,v,y+h,r,c,m,end,10);
    const line=(x,v,w,y,c=warm)=>box(x,v,w,.046,y,y+.022,c,glow);
    const set=(n,step,fn)=>{for(let i=0;i<n;i++) fn((i-(n-1)/2)*step,i);};
    function bottle(x,v,y,c,h=.23,cap=ink) {
      tin(x,v,y,h*.69,.046,c,glass);
      tin(x,v,y+h*.69,h*.19,.046,c,glass,.024);
      tin(x,v,y+h*.88,h*.12,.026,cap);
      tin(x,v,y+h*.21,h*.29,.0475,milk);
    }
    function lamp(x,v,top,paper,c) {
      const base=top-.19-rand()*.1;
      tin(x,v,base,top-base,.011,ink,metal);
      tin(x,v,base-.035,.035,.045,brass,metal);
      if(paper) {
        ball(x,v,base-.165,.114,.114,.16,c,glow);
        for(const dy of [.037,.30]) tin(x,v,base-dy-.016,.022,.068,ink);
        tin(x,v,base-.389,.077,.018,red);
      } else {
        tin(x,v,base-.146,.114,.142,c,metal,.052);
        tin(x,v,base-.158,.012,.142,brass,metal);
        ball(x,v,base-.155,.068,.068,.065,warm,glow);
      }
    }
    const scale=L/shops.reduce((s,t)=>s+t[0],0);
    let edge=0;
    for(const [weight,kind,name='',bg,fg] of shops) {
      const w=weight*scale,u=edge+w/2;
      edge+=w;
      const cart=kind==='cart',tea=kind==='tea',wood=kind==='wood',mart=kind==='mart',meal=kind==='meal';
      const theme=bg?parseInt(bg,16):oak, accent=fg?parseInt(fg,16):milk;
      const food=cart||tea||wood||meal||mart;
      // 各自對準木簷、綠棚和招牌下的黑色底板，避開原有三盞工作燈。
      if(kind==='door'||(!name&&!food)) continue;
      const deep=cart&&style!=='orange', lip=wood?1.9:deep?2.27:1.287;
      const top=wood?2.66:deep?2.73:food?2.8:2.855;
      if(!food) box(u,.673,w-.35,1.34,2.81,top,ink,metal);
      const count=Math.max(4,Math.round((w-.4)/.47)), pitch=(w-.4)/count;
      if(food&&!mart) set(count,pitch,(a,i)=>{
        const y=top-(wood?.25:cart?.176:tea?.125:.205)+(i%2)*.012;
        box(u+a,lip,pitch-.013,.039,y,top,cart&&i%2?milk:theme);
        box(u+a,lip+.022,pitch-.019,.009,y+.021,y+.04,cart?red:accent);
      });
      const z=deep?1.94:wood?1.55:food?.427:.92;
      if(mart||kind==='clinic'||kind==='print') line(u,z,w*.82,top-.022,0xfff1cb);
      else if(kind!=='shutter') {
        const paper=kind==='steps'||/燒臘|港味|牛肉|酸菜|湯屋/.test(name);
        set(Math.max(2,Math.floor(w/1.55)),1.29,a=>lamp(u+a,z,top,paper,paper?0xff8b46:theme));
      } else {
        box(u,.72,w*.62,.135,2.72,2.81,ink);
        line(u,.72,w*.59,2.698);
        continue;
      }
      // 玻璃門側的展示格，維持入口淨空。無明確業種只做壁燈。
      if(!food) {
        const x=u-.23*w, width=.32*w;
        if(kind==='salon'||kind==='clinic') {
          const dental=kind==='clinic';
          box(x,.126,width,.067,1.28,2.38,dental?0x90cbd0:brass,metal);
          box(x,.166,width-.064,.024,1.32,2.34,0x48636a,glass);
          for(const s of sides) set(5,.208,a=>ball(x+s*(width/2-.049),.189,1.83+a,.028,.025,.028,milk,glow));
          set(Math.floor(width/.148),.132,(a,i)=>{
            if(dental) box(x+a,.386,.101,.164,1.18,1.37+i%3*.042,[milk,0x77acb9,0x99cfae][i%3]);
            else bottle(x+a,.41,1.18,[theme,brass,sea,accent][i%4],.2+rand()*.15,brass);
          });
        } else if(kind==='print') {
          box(x,.36,width*.82,.45,1.18,1.54,ink);
          box(x,.36,width*.86,.47,1.54,1.605,milk);
          box(x,.602,width*.56,.14,1.26,1.285,steel);
          box(x,.619,width*.46,.156,1.285,1.317,rice);
          set(4,.17,(a,i)=>tin(x+a,.37,1.605,.17+.065*i,.071,[0x159ece,0xd74275,yolk,ink][i]));
        } else if(/配件/.test(name)) {
          box(x,.111,width,.1,.69,2.41,ink);
          set(8,.204,(a,i)=>set(5,.302,(b,j)=>{
            const y=1.359+b, c=[red,milk,leaf,0x7a9dcc,brass][(i+j*2)%5];
            box(x+a,.19,.147,.057,y,y+.237,c);
            box(x+a+.038,.224,.043,.018,y+.161,y+.216,ink,glass);
          }));
        } else if(kind==='steps') {
          box(x,.29,1.64,.39,.53,1.06,oak);
          box(x,.29,1.7,.42,1.06,1.105,brass,metal);
          set(5,.31,(a,i)=>{
            tin(x+a,.29,1.105,.108,.082,ink,'base',.137);
            ball(x+a,.29,1.21,.113,.113,.053,[red,leaf,rice,roast,yolk][i]);
          });
        }
        continue;
      }
      // 依主程式櫃體定位。保留左側菜單與進出空間，陳列不往人行道加深。
      const x=u-.11*w, cw=w*(mart?.22:cart?.58:.63), v=cart?1.35:.68;
      const rail=cw-.12;
      box(x,v+.334,rail,.029,.205,.25,ink,metal);
      box(x,v+.349,rail,.056,1.012,1.04,brass,metal);
      if(tea) {
        // 茶葉罐、拉桿茶桶、堆疊紙杯和吸管。避開原本的收銀機及四杯樣品。
        const dark=/熟成|紅茶|珍煮/.test(name), color=dark?0x803821:/奶茶/.test(name)?0xdca876:0x878635;
        const n=Math.floor((cw-.30)/.221);
        box(x,.18,cw-.22,.319,1.863,1.909,oak);
        line(x,.304,cw-.2,1.841);
        set(n,.221,(a,i)=>{
          tin(x+a,.207,1.909,.254,.085,i%3?theme:color,metal);
          tin(x+a,.207,2.163,.025,.089,brass,metal);
          box(x+a,.294,.071,.012,1.971,2.111,accent);
        });
        for(const s of sides) {
          const t=x+s*.24;
          tin(t,.462,1.13,.525,.145,steel,metal);
          tin(t,.462,1.655,.039,.158,ink,metal);
          tin(t,.462,1.428,.142,.147,theme);
          rod(t,.59,1.25,t,.626,1.25,.023,brass,metal);
          box(t,.619,.028,.024,1.25,1.32,s===1?red:ink);
        }
        set(3,.163,(a,i)=>{
          const t=x+cw*.303+a;
          tin(t,.884,1.13,.188+i*.061,.05,i===1?theme:milk,'base',.069);
          for(let j=0;j<4;j++) tin(t,.884,1.28+i*.061+j*.012,.006,.07,accent);
        });
        tin(x-.28,.874,1.13,.153,.078,brass,metal);
        set(5,.022,(a,i)=>rod(x-.28+a,.874,1.271,x-.28+a*1.8,.891,1.39+rand()*.06,.009,i%2?red:milk));
        continue;
      }
      if(cart||mart) {
        line(x,v+.283,rail,1.778);
        set(3,cw*.29,(a,i)=>set(3,.13,(b,j)=>{
          const dumpling=/鍋貼/.test(name), c=dumpling?0xffd394:mart?[leaf,yolk,red][i]:[roast,leaf,milk][j];
          ball(x+a+b,v,1.318,.055,.123,.049,c);
          if(dumpling) set(3,.055,d=>box(x+a+b,v+d,.081,.016,1.354,1.374,oak));
        }));
        if(mart) {
          for(let j=0;j<2;j++) {
            const y=1.9+j*.33;
            if(j) box(x,v,rail,.44,y-.044,y,steel,metal);
            set(14,.137,(a,i)=>bottle(x+a,v+.097,y,[theme,red,leaf,0x3d9ec8,yolk][(i+j)%5],.263,red));
          }
          for(const s of sides) box(x+s*(rail/2-.03),v,.044,.44,1.9,2.59,ink);
          box(x,v,rail,.44,2.59,2.637,steel,metal);
          line(x,v+.19,rail-.12,2.568);
          continue;
        }
        set(4,.13,(a,i)=>bottle(x-cw*.292+a,v+.061,1.9,[roast,red,ink,yolk][i],.224,i%2?red:milk));
        for(let j=0;j<5;j++) tin(x+cw*.287,v,1.9+j*.052,.083,.091,milk,'base',.157);
      }
      // 燒臘檔掛鴨與叉燒，兩側立柱直接坐在檯面。
      if(/燒臘|港味/.test(name)) {
        const span=cw-.2;
        for(const s of sides) tin(x+s*span/2,.855,1.13,.97,.024,steel,metal);
        rod(x-span/2,.855,2.1,x+span/2,.855,2.1,.029,brass,metal);
        set(Math.floor(span/.42),.39,(a,j)=>{
          const t=x+a;
          tin(t,.855,1.955,.145,.009,steel,metal);
          if(j%3===1) {
            for(const s of sides) ball(t+s*.056,.855,1.778,.052,.061,.205,roast);
          } else {
            ball(t,.855,1.811,.123,.092,.179,0xbd5422);
            for(const s of sides) ball(t+s*.084,.861,1.679,.048,.057,.091,roast);
          }
        });
      }
      // 料理樣品沿用原本三盤的中心，餐車的湯鍋和碗盤擺在上層。
      if(wood&&name.includes('吐司')) {
        // 吐司盤後的牛皮紙袋與三色醬瓶。
        set(3,.115,(a,i)=>bottle(x+a,.421,1.13,[red,yolk,roast][i],.193+.031*i,milk));
        for(const s of sides) box(x+s*cw*.29,.433,.218,.102,1.13,1.31,0xcd9e61);
      }
      const soup=/羹|湯|牛肉|酸菜/.test(name), cold=/涼麵/.test(name);
      set(cart?1:3,cw*.28,(a,i)=>{
        const t=x+a, y=cart?1.9:1.28;
        if(wood||/早餐/.test(name)) {
          if(/飯糰/.test(name)) {
            ball(t,v,y+.076,.155,.112,.105,rice);
            box(t,v,.107,.237,y,y+.16,sea);
          } else [oak,rice,leaf,yolk,roast,0xdf9b48].forEach((c,j)=>box(t,v,.31,.228,y+.027*j,y+.027*(j+1),c,'base',.09*i));
        } else if(/便當|盒餐/.test(name)) {
          box(t,v,.401,.28,y,y+.047,milk);
          box(t-.077,v,.201,.254,y+.047,y+.072,rice);
          set(3,.083,(b,j)=>box(t+.104,v+b,.154,.074,y+.047,y+.089,[leaf,yolk,roast][j]));
          set(3,.05,b=>box(t-.077+b,v,.039,.186,y+.072,y+.097,i===2?0xdb8435:roast,'base',-.14));
        } else if(soup||cart) {
          tin(t,v,y,.135,.115,cart?steel:ink,metal,.17);
          tin(t,v,y+.134,.012,.155,cold?0xe6bc79:soup?0xae5423:0xe2a541);
          set(5,.049,(b,j)=>ball(t+b,v+.042*Math.sin(j*3.76),y+.155,.026,.038,.027,j%2?leaf:/牛肉/.test(name)?roast:milk));
          if(/麵/.test(name)) set(6,.026,(b,j)=>rod(t-.096,v+b,y+.164,t+.09,v+b+.012,y+.17,.01,cold?rice:yolk));
          if(/魷魚/.test(name)) set(4,.05,b=>box(t+b,v+.047,.035,.074,y+.15,y+.186,0xeac3b1,'base',.22));
          for(const s of sides) rod(t+s*.01,v-.08,y+.145,t+s*.014+.09,v+.07,y+.319,.009,oak);
        } else {
          ball(t-.084,v,y+.029,.078,.102,.049,rice);
          set(5,.038,(b,j)=>box(t+.055,v+b,.164,.034,y,y+.052+rand()*.024,i===1?leaf:/海南|雞肉/.test(name)?0xefbc7e:roast,'base',.12));
          ball(t+.076,v,y+.078,.044,.045,.031,i===1?red:leaf);
        }
      });
    }
  }

  function paving({L, shops, style, f, row, box, rod, ball, rand}) {
    // u 從街上看由右向左，v 往街道。原有騎樓地磚和縫線最高 0.109 公尺。
    const office = !shops.length, metal = 'metal', iron = 0x424641, rust = 0x884e30;
    const cool = style === 'silver' || style === 'grey';
    const stone = cool ? [148,153,151] : [165,154,136];
    const tint = (rgb, scale) => rgb.map(c => Math.round(c * scale));
    const jitter = (rgb, base) => tint(rgb, base + (rand()-.5)*.105);
    const end = office ? 1.70 : 1.78; // 辦公樓花台前緣在 1.73
    const total = shops.reduce((s, t) => s+t[0], 0);
    const bays = office ? [[1,'lobby']] : shops;

    // 低一層的黑色槽底透過鑄鐵肋條露出，兩端留把手孔，邊框做鏽斑和積泥。
    function drain(x, v, width) {
      const a = width/2, bars = Math.round(width/.061);
      const stain = 0x786651;
      for (let j=0;j<5;j++) {
        const size=.048+rand()*.103;
        box(x+(j-2)*.112,v-.14-size/2,.037+rand()*.041,size,.121,.13,stain,'base',rand()*.22-.11);
      }
      box(x,v,width+.076,.306,.117,.137,0x665e51);
      box(x,v,width+.037,.269,.133,.142,iron,metal);
      box(x,v,width-.015,.213,.138,.146,0x1d211f);
      for (let j=1; j<bars; j++) {
        const t = x-a+j*width/bars;
        box(t,v,.026,.219,.143,.155,rand()<.16 ? 0x715440 : 0x60635b,metal);
      }
      box(x,v,width-.007,.022,.147,.158,0x535750,metal);
      for (const j of [-1,1]) {
        box(x+j*width*.326,v,.116,.052,.153,.161,0x67655a,metal);
        box(x+j*width*.326,v,.084,.029,.16,.165,0x252a26);
      }
      for (const s of [-1,1]) {
        box(x,v+s*.117,width+.03,.025,.141,.159,0x757668,metal);
        box(x+s*(a+.002),v,.021,.206,.14,.156,0x5b554a,metal);
        const p = x+s*(a-.055);
        box(p,v+s*.113,.074,.027,.157,.162,rust);
        box(p,v+s*.113,.024,.024,.16,.169,0x343632,metal);
        box(x+s*width*.22,v-s*.138,.055+rand()*.12,.021,.136,.144,0x544637,'base',s*.08);
      }
    }

    // 固定在原柱前，排水管帶束環、轉折和落水口；電箱用獨立的細管和彎頭接地。
    function post(x, cabinet, cart) {
      const paint = row%3 === 0 ? 0x858e86 : 0xb2ada0;
      const pipe = rand()<.45 ? 0x929b94 : 0xc2bca9;
      const tube = (a,b,y,c,d,z,r,col) => rod(a,b,y,c,d,z,r,col,metal,r,8);
      tube(x,.609,.354,x,.609,2.51,.048,pipe);
      tube(x,.609,2.51,x,.505,2.634,.048,pipe);
      tube(x,.609,.354,x,.736,.24,.048,pipe);
      tube(x,.736,.24,x,.736,.178,.049,pipe);
      for (const y of [.354,2.51]) ball(x,.609,y,.052,.052,.052,pipe,metal);
      for (const y of [.49,1.08,2.33]) {
        box(x,.55,.115,.062,y-.035,y+.035,iron,metal);
        tube(x,.609,y-.025,x,.609,y+.025,.061,y<.5 ? 0x876044 : 0x74776e);
      }
      if (!cart) {
        // 管口下的方形落水孔，不超出柱寬。
        box(x,.739,.148,.18,.121,.132,0x786a55);
        box(x,.739,.131,.154,.129,.137,0x2d302b);
        for (let i=-2;i<=2;i++) box(x+i*.026,.739,.013,.151,.135,.144,iron,metal);
      }
      if (!cabinet) return;
      const m=x+.247, h=1.24+rand()*.21;
      box(x+.113,.566,.329,.066,h+.12,h+.46,iron,metal);
      tube(m,.595,.115,m,.595,h+.02,.021,0x555953);
      tube(m+.057,.595,.115,m+.057,.595,h+.02,.014,0x746d60);
      for (const y of [.32,.97]) box(m+.025,.597,.112,.059,y,y+.029,paint,metal);
      box(m+.029,.595,.141,.102,.118,.184,iron,metal);
      box(m,.653,.317,.166,h,h+.59,0x555950,metal);
      box(m,.737,.291,.026,h+.016,h+.574,paint,metal);
      box(m,.674,.351,.24,h+.584,h+.612,0x696f68,metal);
      box(m,.786,.35,.022,h+.549,h+.588,paint,metal);
      box(m,.755,.191,.021,h+.342,h+.467,0x353c39,metal);
      box(m,.769,.157,.014,h+.36,h+.45,0x526663,'glass');
      box(m-.079,.755,.073,.018,h+.207,h+.286,0xd7ad59);
      box(m+.117,.758,.022,.041,h+.204,h+.304,iron,metal);
      for (let j=0; j<4; j++) box(m,.754,.18,.012,h+.058+j*.03,h+.072+j*.03,iron);
      for (const s of [-1,1]) {
        box(m+s*.118,.751,.015,.008,h+.39-rand()*.12,h+.527,rust);
        box(m+s*.118,.759,.022,.015,h+.52,h+.542,0x76786b,metal);
      }
    }

    // 道路側的檢修蓋，交錯止滑紋、凹把手和四枚鉚釘。
    function hatch(x) {
      box(x,1.214,.598,.315,.118,.134,0x797569);
      box(x,1.214,.56,.29,.132,.14,0x2f3434);
      box(x,1.214,.538,.266,.138,.147,0x565d5a,metal);
      for (const s of [-1,1]) {
        box(x+s*.213,1.214,.038,.112,.145,.152,0x2c302d);
        for (const t of [-1,1])
          box(x+s*.235,1.214+t*.098,.023,.023,.146,.155,0xaaa893,metal);
      }
      for (let i=-2;i<=2;i++) for (let j=-1;j<=1;j++)
        box(x+i*.071,1.214+j*.074,.049,.017,.144,.153,0x74786d,metal,(i+j)%2 ? .71 : -.71);
    }

    // 外緣石板留伸縮縫。大廳導向條在入口改成點狀警示磚，店門只鋪局部警示磚。
    function border(start, width, kind) {
      const n = Math.max(3,Math.round(width/(office ? .43 : .53)));
      const w=width/n, v=(1.393+end)/2, d=end-1.393;
      for (let k=0; k<n; k++) {
        const x=start+(k+.5)*w, delta=Math.abs(x-start-width/2);
        const alert = delta<.52 && ['door','clinic','mart','lobby'].includes(kind);
        const guide = office && !alert;
        const color = alert || guide ? [201,164,84] : stone;
        box(x,v,w-.012,d-.012,.114,.129,jitter(color,1.01));
        if (alert) {
          for (let j=-2;j<=2;j++) for (let r=-1;r<=1;r++)
            box(x+j*w*.174,v+r*d*.26,.047,.051,.127,.14,0xe2bf6c);
        } else if (guide) {
          for (let r=-1;r<=1;r++) box(x,v+r*.082,w-.064,.04,.126,.141,0xd9b765);
        } else {
          box(x,v+d*.34,w-.036,.021,.127,.133,0x827f74);
        }
      }
    }

    let start=0;
    for (let i=0; i<bays.length; i++) {
      const [weight,kind] = bays[i];
      // 便利店旁的 107 巷與紅磚排屋末端的斜巷切過轉角，最後一戶往內收邊。
      const inset = i===bays.length-1 ? (row===11 ? .44 : row===4 ? .28 : 0) : 0;
      const width = office ? L : L*weight/total-inset;
      const x=start+width/2, span=width-.018;
      if (kind==='steps') {
        // 階梯已有三段踏面，沿最上兩段收邊，不蓋過左側花台。
        for (const [v,y] of [[1.32,.53],[1.72,.39]]) {
          const n=Math.round((width-.58)/.46), pitch=(width-.58)/n;
          for (let j=0;j<n;j++)
            box(x+(j+.5-n/2)*pitch,v-.17,pitch-.009,.326,y-.005,y+.012,jitter(stone,.87));
          for (const t of [.043,.092])
            box(x,v-t,width-.61,.023,y+.009,y+.018,0x474941,metal);
        }
        start+=width;
        continue;
      }

      // 依店面比例分磚。深色砂漿承托錯縫磚、窄鑲帶與外側石板。
      const warm = ['meal','wood','cart'].includes(kind);
      const tile = warm ? [167,127,100] : kind==='door' ? [118,123,117] :
        kind==='tea' ? [185,174,149] : office ? [164,164,157] : stone;
      const edge = warm ? 0x734c40 : cool ? 0x566261 : 0x746856;
      box(x,(.04+end)/2,span,end-.04,.103,.116,office ? 0x656867 : 0x60594f);
      const n=Math.max(4,Math.round(span/(office ? .68 : warm ? .308 : .384)));
      const w=span/n;
      for (let r=0; r<3; r++) {
        const stagger = r===1 && (warm || office);
        for (let j=0; j<n+(stagger?1:0); j++) {
          const first=j-(stagger ? .5 : 0);
          const left=Math.max(0,first), last=Math.min(n,first+1);
          const u=x-span/2+(left+last)*w/2;
          box(u,.203+r*.316,(last-left)*w-.009,.307,.112,.124,jitter(tile,.83+r*.065));
        }
      }
      box(x,1.019,span-.01,.052,.113,.128,edge);
      box(x,1.056,span-.01,.013,.114,.127,0xc6baa4);
      const slabs=Math.ceil(span/.71);
      for (let j=0; j<slabs; j++)
        box(x+((j+.5)/slabs-.5)*span,1.228,span/slabs-.011,.311,.111,.126,jitter(stone,.927));
      border(start+.009,span,kind);
      if (office) {
        for (const s of [-1,1]) {
          drain(x+s*2.78,1.228,.91);
          hatch(x+s*L*.306);
        }
        for (let k=1;k<6;k++) box(x, .22+k*.127,4.18,.039,.122,.132,iron,metal);
      } else {
        const cart=kind==='cart', wet=cart || kind==='tea' || warm;
        if (wet || kind==='shutter' || kind==='mart') {
          drain(start+.447,cart ? .852 : 1.228,.734);
        } else {
          box(x,.28,Math.min(width-.42,2.31),.182,.119,.135,edge,metal);
          for (const v of [.227,.282,.337])
            box(x,v,Math.min(width-.47,2.26),.018,.131,.14,0xbab8a9,metal);
        }
        if (f>1 && (i+row)%3!==1 && kind!=='door')
          post(start+.08,(i+row)%3===0,cart);
        if (['plain','salon','shutter','print'].includes(kind)) hatch(x+width*.18);
      }
      start+=width;
    }
  }
}
