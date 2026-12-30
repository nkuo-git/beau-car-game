// 江南街試玩。沿用街屋原始分戶和招牌資料，只在超高畫質建立近景這一層。
// 局部座標 u 沿門面由右往左，v 往街道。空車格同步停用碰撞，原本的車位負責輾壓和復原。
import * as THREE from 'three';
export function jiangnanDetail(parent, rows, mats, font, colliders=[], upperTiles=[]) {
  const group = new THREE.Group();
  group.name = 'jn-ultra';
  const night = {value:0};
  const materials = {
    base:new THREE.MeshStandardMaterial({roughness:.78}),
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
    const colors=[[/紅茶商行/,'112a47','f5ce80'],[/牙醫/,side?'694631':'535450',side?'fff5db':'f3d393'],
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
      text('BLUE ROOM',283,96,86,450,ink,font,600);text(name,656,96,101,223);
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
    upper({...helpers,windowPane});
    stall(helpers);frontage(helpers);paving(helpers);
    fronts.push({mid:point(L/2,.12,2),n:new THREE.Vector3(uz,0,-ux),L});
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
      signs.push([front(u,1.409,w-.12,2.918,3.902),main]);
      // 壓條、鉚釘及側招背板
      for(const s of [-1,1]) {
        box(u+s*(w/2-.047),1.414,.039,.046,2.9,3.916,0x65615a,'metal');
        for(const y of [3.01,3.8]) ball(u+s*(w/2-.047),1.443,y,.016,.009,.016,0xd4d9d2,'metal');
      }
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
    if(!road&&!paint&&!wall&&!floor&&m!==materials.base&&m!==materials.metal&&m!==materials.glass) return;
    sh.uniforms.jnSpill={value:field};
    sh.uniforms.jnNight=night;
    const detail=road?asphalt:m===materials.base?'if(vBW.y>4.){'+cladding+'}':wall?cladding:paint?`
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
    return m===materials.base?'upper':m===mats.wall?'tile':m===mats.road?'asphalt':m===mats.paint?'stripe':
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
    const rim = style==='red' ? 0x965647 : style==='orange' ? 0xb1785b : 0x988f80;
    const metal = (x,v,w,d,a,b,c=steel)=>box(x,v,w,d,a,b,c,'metal');
    const tube = (x,v,y,X,V,Y,r,c)=>rod(x,v,y,X,V,Y,r,c,'metal',r,6);
    const blades = [];
    let edge = 0;
    const sum = shops.reduce((n,s)=>n+s[0],0);
    for (const [weight,,,,,blade] of shops) {
      const width = L*weight/sum;
      if (blade) blades.push(edge+width*.89);
      edge += width;
    }
    const clear = (x,r,y)=>y>6.55 || blades.every(b=>Math.abs(b-x)>r+.06);

    // 新機殼連同三角托架固定在窗下，風圈、葉輪和護網沿用舊細節。
    function condenser(x,d,y) {
      const a=x-.1, h=y+1.425, p=d+.49;
      box(x,d+.239,.884,.444,h-.325,h+.325,0xd6d7cb);
      for (const s of [-1,1]) metal(x+s*.32,d+.227,.055,.466,h-.37,h-.321,dark);
      for (let i=0;i<4;i++) metal(x+.31,d+.465,.146,.017,h-.208+i*.067,h-.184+i*.067,dark);
      const disc=(v,len,r,c,n)=>rod(a,p+v,h,a,p+v+len,h,r,c,'metal',r,n);
      disc(-.039,.056,.287,steel,16);
      disc(.014,.012,.258,0x222e32,16);
      const phase=rand()*Math.PI*2;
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
        tube(q,d+.013,y+.752,q,d+.443,y+1.065,.022,dark);
      }
      metal(x+.308,p-.011,.122,.044,y+1.598,y+1.647,row%2 ? 0x387b87 : 0x647581);
      tube(x+.421,d+.282,y+1.28,x+.516,d+.288,y+1.167,.033,cream);
      tube(x+.516,d+.288,y+1.167,x+.516,d+.012,y+.844,.033,cream);
    }

    // 沿樓梯窗旁的實牆走管，每層有接頭和管夾；低端轉入樓板。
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
    function garden(x,v,y,potted) {
      if (potted) {
        rod(x,v,y,x,v,y+.208,.092,0xa65335,'base',.128,8);
        rod(x,v,y+.177,x,v,y+.224,.139,0xcc7950,'base',.139,8);
        y+=.217;
      }
      const size=.85+rand()*.36;
      for (let i=0;i<6;i++) {
        const t=i*2.4+row, r=(.105+i*.025)*size;
        const a=x+Math.sin(t)*r, b=v+Math.cos(t)*r*(potted ? .38 : .7);
        const h=y+(.44-i*.049)*size;
        rod(x,v,y-.014,a,b,h,.049,i%2 ? 0x548042 : 0x346839,'base',.009,5);
        if (i<3) ball(a,b,h-.045,.086,.068,.115,[0x89a94d,0x487b39,0x699947][i]);
      }
      if (!potted) {
        tube(x,v,y+.048,x+.09,v+.293,y+.045,.014,0x42582b);
        tube(x+.09,v+.293,y+.045,x+.12,v+.342,y-.41,.012,0x42582b);
        for (let i=0;i<5;i++) ball(x+(i%2 ? .063 : .143),v+.322,y+.018-.096*i,
          .089,.069,.103,i%2 ? 0x4d7c32 : 0x799d42);
      }
    }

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
    function sash(x,d,w,lo,hi,frame,k,glazing) {
      const n=Math.max(2,Math.round(w/.85)), step=w/n, h=hi-lo;
      const trans=lo+h*(k%2 ? .73 : .79);
      box(x,d+.012,w,.038,lo,hi,0x192125);
      for (let j=0;j<n;j++) {
        const a=x-w/2+step*(j+.5);
        const c=(glazing||[0x354951,0x24353f,0x435858,0x252f35,0x425362])[(k+j)%5];
        box(a,d+.034,step-.024,.016,lo+.03,hi-.03,c,'glass');
        if (!glazing && (j+k)%5===1) {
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

    // 種類按店格由右到左。廊為深陽台，籠為外推鐵窗，凸為封窗，
    // 雙為大小並窗，梯為樓梯間，帶為深色橫向排窗。寬店另分左右兩跨。
    const plans={
      0:'廊籠', 1:'凸', 2:'籠雙帶廊', 5:'凸籠梯帶廊雙凸梯籠廊',
      6:'帶雙廊籠凸籠梯雙廊凸帶', 7:'雙籠凸', 9:'帶梯籠帶雙',
      10:'帶廊籠', 11:'籠梯雙廊凸', 12:'廊雙籠', 13:'雙廊'
    };
    const palettes={
      white:[0xd7d4c4,0xbfb9ab,0xd9d7cd], red:[0xb57561,0xd0bb9e,0x995d4e],
      orange:[0xb66847,0xc88056,0xb97556], grey:[0x989894,0xbabbb2,0x878984],
      sand:[0xcbac83,0xb69c7c,0xddd1b8]
    };
    const palette=palettes[style]||palettes.white;
    // 江南街 101 號，2025 年 5 月。豐和上方的梯窗與兩旁各層加裝的外推窗。
    function mesh(x,w,v,y,c) {
      for(const s of [-1,1]) for(let r=-7;r<w/.204;r++) {
        const l=Math.max(0,-r*.204/.74), h=Math.min(1.84,(w-r*.204)/.74);
        if(h>l+.035) tube(x+s*(r*.204+.74*l-w/2),v+s*.012,y+l,
          x+s*(r*.204+.74*h-w/2),v+s*.012,y+h,.009,c);
      }
    }

    function oldBlock(x,w,stairs,j) {
      const dumpling=j===1, blue=j===6;
      const brick=0xb49768, grey=0x86847a, W=w-.36, d=.84+(j%3)*.045;
      box(x,.077,w,.143,4.01,top-.01,stairs?0xcac9bc:brick);
      for (let i=0;i<f-1;i++) {
        const y=4+i*3.2;
        if (stairs) {
          for (const s of [-1,1]) {
            const u=x+s*.353;
            box(u,.164,.574,.046,y+1.241,y+1.819,0x455352,'glass');
            windowPane(u,.194,.525,y+1.264,y+1.795);
            for (const a of [-1,1]) {
              metal(u+a*.278,.202,.039,.054,y+1.236,y+1.83,steel);
              metal(u,.213,.603,.066,y+1.512+a*.28,y+1.553+a*.28,steel);
            }
            for(let r=0;r<5;r++)
              box(u-.236+r*.118,.152,.037+rand()*.071,.012,y+.38+rand()*.74,y+1.23,0xaaa99c);
          }
          continue;
        }
        const roof=i===f-2, gardenFloor=dumpling&&i===1 || blue&&i===2;
        const z=roof||gardenFloor ? .16 : d-.25, h=y+.99+.04*((i+j)%3);
        box(x,(d+.032)/2,w-.053,d-.006,y+.012,y+.264,grey);
        // 外側短牆上下收邊，五個通風口可從斜角看見內緣。
        const half=w/2-.205;
        box(x,d-.085,w-.41,.146,y+.238,y+.335,brick);
        box(x,d-.085,w-.41,.146,y+.82,y+.941,brick);
        for (const s of [-1,1])
          box(x+s*(half+.387)/2,d-.085,half-.387,.143,y+.3355,y+.8195,brick);
        for (let r=0;r<4;r++)
          box(x+(r-1.5)*.174,d-.085,.096,.143,y+.3355,y+.8195,brick);
        for (const s of [-1,1]) {
          box(x+s*(w/2-.132),d*.435,.223,d*.807,y+.205,y+.935,brick);
          box(x+s*(w/2-.13),.37,.18,.547,y+.92,y+3.174,brick);
          for(let r=0;r<4;r++) {
            const t=(r+.5)/4;
            box(x+s*(w/2-.219+t*.209),d-.043-.16*(1-Math.sqrt(1-t*t)),.052,.076,y+.259,y+.937,brick);
          }
        }

        metal(x,d-.006,w-.26,.095,y+.93,y+.979,grey);
        if(!roof&&!gardenFloor) box(x,(z+.1)/2,W+.05,z-.07,y+.902,y+3.15,brick);
        sash(x,z,W-.094,blue&&i===1 ? y+1.24 : h,y+2.735,dumpling&&i<2?0x282726:i===1||dumpling?cream:steel,i+j);
        if (gardenFloor) {
          box(x,d-.228,W-.06,.38,y+.887,y+1.084,0x855838);
          const n=blue?6:2;
          for(let r=0;r<n;r++) garden(x+W*((r+.5)/n-.5)*.88,d-.203,y+1.084,!blue);
          continue;
        }
        if ((blue||dumpling)&&roof) {
          for(const s of [-1,1]) metal(x+s*(W/2-.07),d,.05,.042,y+.97,y+2.884);
          for(let r=-5;r<=5;r++) {
            const t=y+3.108-(blue?.054:.012*r*r);
            box(x+r*W/11,.689,W/11-.004,1.126,t,t+.059,blue?0x326658:0xafb7a9);
            metal(x+r*W/11,1.244,W/11-.002,.038,t-.075,t+.005,steel);
          }
          if(blue) metal(x,d,W,.049,y+2.849,y+3.07);
          continue;
        }
        if (dumpling) continue;
        if (blue) {
          if (!i) cage(x,z,W,y,cream,true);
          else {
            mesh(x,W,d+.082,y+1.042,steel);
            for(const s of [-1,1]) condenser(x+s*.518,d+.102,y-.637);
            for(const t of [1.035,2.886]) metal(x,d-.081,W,.38,y+t,y+t+.042);
          }
          continue;
        }
        if (roof) {
          box(x,d-.235,W,.399,y+.864,y+1.08,0x805f46);
          for(let r=-1;r<=1;r++) garden(x+r*W*.308,d-.222,y+1.08,false);
          for(const s of [-1,1]) metal(x+s*(W/2-.08),d,.052,.056,y+.97,y+3.1);
          for(let r=0;r<7;r++) {
            const a=x+W*(r-3)/7;
            box(a,.64,W/7-.009,1.05,y+3.044,y+3.092,0xb0bba9,'glass');
            metal(a-W/14,.64,.027,1.07,y+3.028,y+3.111);
          }
          metal(x,1.15,W+.06,.066,y+2.989,y+3.049);
        } else if(i===1) {
          for(let r=0;r<5;r++) box(x,d-.242+.131*r,W+.116-.003*r,.145,y+2.89-r*.04,y+2.952-r*.04,0xe0c382);
        } else {
          const v=d+.074, a=y+1.016, b=y+2.855;
          for (const t of [a,b]) metal(x,d-.071,W+.122,.371,t-.034,t+.034);
          for(const s of [-1,1]) metal(x+s*W/2,v,.046,.064,a,b);
          if (!i) {
            mesh(x,W,v,a,steel);
          } else {
            for(let r=1;r<14;r++) metal(x,v,W,.025,a+r*.13,a+r*.13+.025,steel);
            for(const r of [-1,0,1]) metal(x+r*W*.28,v+.027,.03,.035,a,b,steel);
          }
        }
      }
    }

    // 米灰磚街屋的白鐵扇花。橫框與直桿固定到兩端托架上。
    function sunburst(x,w,d,y) {
      const v=d+.336, base=y+1.147, n=Math.max(2,Math.round(w/1.12));
      const pitch=w/n, c=0xe4e3d9;
      for(const h of [base,y+2.699]) metal(x,d+.191,w+.054,.352,h-.032,h+.032,c);
      for(let i=0;i<=n;i++) metal(x-w/2+i*pitch,v,.029,.041,base-.012,y+2.709,c);
      for(const h of [base+.164,base+.876,y+2.514]) metal(x,v+.021,w,.031,h,h+.027,c);
      for(let i=0;i<n;i++) {
        const u=x-w/2+(i+.5)*pitch;
        for(let b=-2;b<=2;b++) {
          const t=u+b*pitch*.167;
          tube(u,v+.038,base+.177,t,v+.038,base+.89,.012,c);
          metal(t,v,.018,.019,base+.875,y+2.525,c);
        }
      }
    }

    function home(start,width,type,j) {
      const x=start+width/2, w=width-.024, stair=type==='梯';
      const slot=j/2, corner=row===6&&slot===10, porridge=row===6&&slot===4;
      const oolong=row===2&&slot===3, arc=row===10&&slot===0;
      const wine=row===11||row===12, tea=row===9&&slot===0, dental=row===9&&slot===3;
      const tile=wine?0xc6c0af:row===9?0xd0bda0:oolong?0x893f35:arc?0xb1c1ca:row===6?0xb79768:stair ? 0xc6b9a3 : palette[(row+j)%3];
      const face=stair ? .272 : type==='凸' ? .57 : type==='帶' ? .26 : .119;
      const frame=[0x484846,0x979c98,0x4a3933,0xc2c5be][(j+row)%4];
      const span=w-(stair ? .68 : type==='帶' ? .29 : .44);
      box(x,(face+.01)/2,w,face-.01,4.008,top-.008,tile);
      if (stair) riser(start+.16,face);
      for (let i=0;i<f-1;i++) {
        const y=4+i*3.2, k=(row*7+j*11+i*3)%17;
        const open=corner ? !i : type==='廊' && k%4!==0 && !(wine&&!i);
        const bay=type==='廊'&&!open || type==='凸';
        const d=open ? face : type==='廊' ? .85 : bay ? face+(k%3)*.092 : face;
        const depth=open ? .95+.065*(j%3) : d;
        const ac=oolong || (!stair&&!open&&!arc&&!corner&&k%5<2&&!(row===6&&slot===8&&!i));
        const lo=y+(stair ? .96 : open ? .28 : ac ? 1.218 : type==='帶' ? .81 : .998);
        const hi=y+(stair ? 2.295 : type==='帶' ? 2.813 : 2.723);
        if (d>face) box(x,(face+d)/2,w-.026,d-face+.008,y+.02,y+3.175,tile);
        box(x,(depth+.048)/2,w-.014,depth+.02,y+.021,y+.252,wine?0x793d43:row===6||row===9?0x87857e:stair ? tile : rim);
        metal(x,depth+.049,w-.019,.047,y+.061,y+.106,dark);
        box(x,(depth+.066)/2,w-.035,depth+.04,y+2.991,y+3.184,tile);
        if (wine) {
          box(x,depth+.064,w-.045,.043,y+.277,y+.321,0x803f48);
          if (!i && !stair) {
            sash(x,d,span,y+.814,y+2.756,cream,k);
            sunburst(x,span,d,y);
            continue;
          }
        }
        if (row===9) {
          // 灰色收框，窗下細長磚橫縫與交錯的短縫。
          for(const s of [-1,1]) box(x+s*(w/2-.058),d+.021,.087,.089,y+.246,y+3.028,0x858684);
          for(let r=0;r<4;r++) {
            const t=y+.379+r*.105;
            box(x,d+.009,w-.236,.024,t,t+.009,0xb5a68f);
            if(r===1||r===2) for(let u=.35+.244*(r%2);u<w-.19;u+=.488)
              box(x-w/2+u,d+.009,.009,.026,t-.092,t+.002,0xb5a68f);
          }
          if (dental && !i) {
            sash(x,d,w-.31,y+.794,y+2.853,0xf3f2e9,k,[0x88b49e,0x91bdad,0x7ca699,0x85b6a8,0x94b7a4]);
            continue;
          }
          if (tea) {
            sash(x,d,span,y+.924,y+2.777,0x3e6859,k,[0x354f45,0x344844,0x425a52,0x394d46,0x49635a]);
            cage(x,d,span+.036,y,0x3e6853,false);
            box(x,d+.222,span+.156,.501,y+2.943,y+2.981,0x386750);
            continue;
          }
        }
        if (corner && i) {
          const mid=span-.91;
          sash(x,.78,mid,lo,hi,steel,k);
          for (const s of [-1,1]) {
            const t=x+s*(mid/2+.226);
            box(t,.58,.728,.052,lo,hi,0x435864,'glass',-s*.888);
            for (const a of [lo,hi,hi-.46]) box(t,.59,.736,.074,a-.024,a+.024,steel,'metal',-s*.888);
            metal(x+s*span/2,.313,.047,.088,lo,hi);
          }
          for (const a of [lo-.09,hi+.04]) box(x,.552,mid+.056,.621,a,a+.084,tile);
          continue;
        }
        if (arc) {
          const t=x-span*.242;
          sash(x+span*.246,.14,span*.379,lo,hi,dark,k);
          sash(t,.147,span*.43,lo,hi,cream,k);
          for(const s of [-1,1])box(x+span*(.246+s*.206),.331,.134,.492,lo-.115,hi+.151,tile);
          for(const a of [lo-.138,hi+.05])box(x+span*.246,.342,span*.431,.50,a,a+.098,tile);
          for(let r=-8;r<=8;r++) {
            const a=r*Math.PI/18, X=t+span*.208*Math.sin(a), V=.353+.78*Math.cos(a);
            metal(X,V,.031,.028,y+.414,y+2.846,cream);
            const length=Math.hypot(span*.208*Math.cos(a),.78*Math.sin(a))*.179;
            for(const b of [.42,.81,1.14,1.89,2.79])box(X,V,length,.061,y+b,y+b+.047,cream,'metal',-a);
            box(t+r*span*.024,.205+.391*Math.sqrt(1-r*r/81),span*.0239,.317+.782*Math.sqrt(1-r*r/81),y+.232,y+.455,tile);
          }
          continue;
        }
        if (row===6 && slot===8 && !i) {
          sash(x,d,w-.266,y+.781,y+2.873,0x747a77,k);
          continue;
        }
        if (porridge && i===2) {
          sash(x,d,span,lo,hi,steel,k);
          mesh(x,span,d+.31,y+.994,steel);
          for(let r=-3;r<=3;r++) metal(x+span*r/6,d+.31,.046,.591,y+2.84,y+2.916,0x242825);
          for(let r=0;r<=3;r++) metal(x,d+.08+r*.171,span+.08,.044,y+2.82,y+2.867,0x232527);
          continue;
        }
        if (oolong) {
          for(const s of [-1,1]) box(x+s*(w/2-.094),.211,.169,.258,y+.017,y+3.178,cream);
          for(const a of [.196,2.895]) box(x,.216,w-.084,.319,y+a,y+a+.223,cream);
        }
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
          if (oolong || type==='籠' || (bay && k%4===1)) {
            cage(x,d,span+.042,y,oolong?steel:frame,i<2 && k%2);
            if (!ac && k%3===1) garden(x-span*.24,d+.257,y+1.106,true);
          } else if (bay || type==='雙') {
            metal(x,d+.21,span+.133,.449,hi+.077,hi+.144,row===6||k%2?0x38594b:steel);
          }
          if (ac) {
            const a=x+(oolong?-1:k%2?1:-1)*(span/2-.615);
            if (clear(a,.567,y)) condenser(a,d,y-.645);
          }
        }
      }
    }
    // 福州乾麵與燒臘間的共用樓梯，電線在每根固定點間略為下垂。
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
    edge=0;
    shops.forEach(([weight,kind],i)=>{
      const w=L*weight/sum, type=kind==='door' ? '梯' : plans[row]?.[i]||'凸';
      if (row===5 && [1,3,4,5,6].includes(i)) oldBlock(edge+w/2,w-.024,i===4,i);
      else if (w>6.62) {
        const split=w*(i%2 ? .55 : .46);
        home(edge,split,type,i*2);
        home(edge+split,w-split,type==='廊'?'雙':'廊',i*2+1);
      } else home(edge,w,type,i*2);
      edge+=w;
    });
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
