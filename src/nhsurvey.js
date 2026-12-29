// Google 地圖街景目視筆記。公尺座標對應遊戲外牆，照片與圖磚均未放入遊戲。
// 街道、立面中心、沿街半徑、外觀、牆色、樓層（0 沿用原值）、局部裝飾。
// 樓高被遮擋時參考 OSM，半徑只沿同側街面套用。
const NH_SURVEY=[
  // 文德路 212 號商場及住宅、對面公寓
  ['文德路',1336,1227,11,'balcony','d7bbae',13,'burger'],
  ['文德路',1362,1227,11,'shop','c2b6a1',2,'mall'],
  ['文德路',1322,1188,26,'tile','cec8bc',5],
  ['文德路',1365,1187,17,'tile','dedcd0',5],
  // 76–82 號連續石拱窗，66 巷轉角。36 號是挑高玻璃底商。
  ['文德路',1101,1230,35,'balcony','cbb89e',0,'arch'],
  ['文德路66巷',1067,1239,12,'balcony','c7b596',0,'arch'],
  ['文德路',1150,1232,13,'balcony','d0b6a3',0,'arch'],
  ['文德路',951,1232,10,'tile','c8c0af',0],
  // 麗山街 362、109 號，港華街 36 號、麗山國小附近
  ['麗山街',197,848,19,'tile','d6cfc0',5,'band'],
  ['麗山街',878,810,21,'tile','afa597',4],
  ['港華街',462,712,24,'tile','d8ceb8',5,'grill'],
  ['港華街',189,624,27,'balcony','685044',13,'tower'],
  // 內科。洲子街 50、67 號，瑞光路 306、291、190 號
  ['洲子街',245,1146,25,'glass','ccd0cb',7,'cafe'],
  ['洲子街',202,1103,24,'office','b8aa9d',0],
  ['瑞光路',342,1427,26,'glass','dde2df',0,'bank'],
  ['瑞光路',565,1536,18,'brick','896e60',5],
  ['瑞光路',594,1557,19,'tile','cecbbf',5],
  ['瑞光路',684,1646,25,'shop','d2d5d4',0,'cars'],
  // 環山路二段 61、123 號，三段 28 號
  ['環山路二段',333,483,35,'tile','b7afa2',4,'grill'],
  ['環山路二段',578,593,9,'brick','684541',5,'grill'],
  ['環山路二段',562,586,9,'tile','beb6a4',5],
  ['環山路三段',916,514,22,'tile','a9a498',5,'band']
];

export function nhSurvey(name,x,z,u,v) {
  for (const [street,X,Z,r,style,hex,fl,trim] of NH_SURVEY) {
    if (street!==name || Math.abs((X-x)*v-(Z-z)*u)>6 || Math.abs((X-x)*u+(Z-z)*v)>r) continue;
    return {style,hex,fl,trim};
  }
}

// 近看辨識特徵，跟隨各段立面的寬度和朝向。
export function nhTrim(F,G,gh,top,bf,trim) {
  const w=F.L,m=w/2,stone=[215,211,199],dark=[47,51,52],metal=[165,170,164];
  const dy=(top-gh)/Math.max(1,bf-1);
  // 文德路 78 號對街。每戶一面，住宅基座只取二樓，三樓起接原陽台。
  if (trim==='stone' || trim==='stoneTower') {
    if (bf<2 || w<1 || dy<1) return;
    const hi=Math.min(top,gh+dy), brow=hi-.24*dy, sill=gh+.05*dy;
    const pearl=[230,226,215], white=[248,246,238], frame=[32,49,52];
    if (trim==='stone' && gh>1.4) {
      // 白色招牌底板介於既有深色背板 (.41) 和店名貼圖 (.43) 之間。
      F.box(m,.215,w-.02,.41,gh-1.09,gh,white);
      for (const u of [.1,w-.1]) {
        F.box(u,.27,.18,.52,.02,gh-1.09,pearl);
        F.face(u,.545,.18,.02,.22,metal);
      }
    }
    // 窄框青玻璃，分片的深淺和橫向反光帶共用一組窗櫺。
    const panes=Math.min(16,Math.max(2,Math.round((w-.30)/.59))), span=(w-.30)/panes;
    F.face(m,.055,w,gh,hi,stone);
    F.face(m,.09,w-.22,sill,brow,frame);
    for (let j=0;j<panes;j++) {
      const u=.15+(j+.5)*span;
      F.face(u,.115,span-.048,sill+.045,brow-.055,j%3===1 ? [71,135,135] : [53,115,119]);
    }
    F.face(m,.132,w-.30,sill+.38*dy,sill+.49*dy,[105,161,157]);
    for (let j=1;j<panes;j++) F.face(.15+j*span,.155,.048,sill,brow,frame);
    F.box(m,.145,w-.02,.29,gh,sill,pearl);
    // 寬女兒牆的石材分縫、壓頂與底部陰影。每戶左緣設一支凸出銀燈。
    F.box(m,.19,w-.02,.38,brow,hi,pearl);
    F.face(m,.395,w-.02,brow,brow+.045,[153,151,143]);
    F.face(m,.395,.022,brow+.045,hi-.08,[196,193,184]);
    F.face(m,.405,w-.02,hi-.08,hi,white);
    F.box(.078,.295,.102,.53,gh,hi-.11,[177,188,190]);
    F.face(.078,.575,.054,gh+.055,hi-.16,[255,255,245]);
    return;
  }
  // 連排紅色遮棚，留出店招下緣。
  if (trim==='awning') {
    const y=gh-1.11;
    if (w<2 || y<2.4) return;
    const bays=Math.min(7,Math.max(1,Math.round(w/3.6))), span=w/bays;
    for (let j=0;j<bays;j++) {
      const u=(j+.5)*span;
      F.box(u,.49,span-.045,.98,y-.11,y,[159,54,47]);
      F.face(u,.995,span-.045,y-.155,y-.11,[203,187,143]);
    }
    return;
  }
  if (trim==='grid' || trim==='fins') {
    if (w<2 || bf<2 || dy<.5) return;
    const base=gh+.035, step=(top-base)/(bf-1);
    if (trim==='grid') {
      // 玻璃在原有廣告牆和外挑樓板後方，整排共用窗框。
      const cols=Math.min(16,Math.max(2,Math.round((w-.44)/(step*.5))));
      const span=(w-.44)/cols, rows=Math.min(24,2*(bf-1)), hi=Math.min(top,base+rows*step/2);
      for (let j=0;j<cols;j++) {
        const u=.22+j*span;
        F.face(u+span/2,.175,span,base,hi,j%3===1 ? [91,139,151] : [62,105,121]);
        F.face(u,.195,.065,base,hi,metal);
      }
      F.face(w-.22,.195,.065,base,hi,metal);
      for (let j=1;j<rows;j++) {
        const y=base+step*j/2;
        F.face(m,.215,w-.38,y-.04,y+.04,stone);
      }
    } else {
      const fins=Math.min(10,Math.max(2,Math.round(w/1.25)));
      for (let j=0;j<fins;j++) {
        const u=(j+.5)*w/fins;
        F.box(u,.305,.115,.55,base,top-.1*step,[126,138,139]);
        F.face(u,.595,.105,base,top-.1*step,stone);
      }
    }
    return;
  }
  if (trim==='grill' || trim==='band') {
    const bays=Math.max(1,Math.min(5,Math.round(w/5))), span=w/bays;
    for (let i=0;i<bays;i++) {
      const t=(i+.5)*span;
      for (let j=0;j<Math.min(bf-1,4);j++) {
        const y=gh+j*dy;
        if (trim==='band') F.face(t,.28,span*.66,y+.08,y+.48,[134,77,62]);
        else {
          F.box(t,.23,span*.81,.46,y+.66,y+.73,metal);
          F.face(t,.47,span*.81,y+2.35,y+2.42,metal);
          for(let k=-4;k<=4;k++) F.face(t+k*span*.1,.49,.035,y+.7,y+2.4,stone);
        }
      }
    }
    G.box(G.L/2,.43,G.L,.86,gh-1.23,gh-1.13,[153,151,133]);
  }
  if (trim==='tower') {
    for(let j=0;j<bf-1;j++) F.face(m,.73,w*.44,gh+j*dy+.24,gh+j*dy+1.05,[42,115,118]);
    for(const s of [-1,1]) F.box(m+w*.25*s,.37,.36,.74,gh,top,[79,60,50]);
  }
  if (trim==='bank' || trim==='cafe') {
    const half=w*(trim==='cafe' ? .12 : .22);
    for (const s of [-1,1]) F.box(m+s*half,.33,.62,.66,.05,top,stone);
    if (trim==='cafe') {
      F.face(m,.4,half*2-.35,gh+.06,top-.2,[89,158,162]);
      for(let j=1;j<=2*(bf-1);j++) F.face(m,.435,half*2-.35,gh+j*.5*dy-.07,gh+j*.5*dy,metal);
      for(let j=-1;j<=1;j++) F.face(m+j*half*.5,.44,.055,gh,top,dark);
    }
  }
}

// 道路旁也會看見無窗山牆、社區矮牆或小廟。這類牆不套店面招牌。
export function nhSpecialFace(F,G,gh,top,trim,hex) {
  const w=G.L,m=w/2,steel=[155,166,168],ink=[57,61,62],pale=[204,196,179];
  if (trim==='blank') {
    const rgb=parseInt(hex,16), wall=[rgb>>16,(rgb>>8)&255,rgb&255];
    for (const [frame,lo,hi] of [[F,gh,top],[G,0,gh]]) {
      if (hi<=lo) continue;
      const mid=frame.L/2;
      frame.face(mid,.05,frame.L,lo,hi,lo ? wall : wall.map(c=>Math.round(c*.74)));
      frame.box(mid,.1,.072,.09,lo,hi,ink);
      for (let y=lo+.9;y<hi-.12;y+=3) {
        frame.face(mid,.065,frame.L,y,y+.038,steel);
        frame.face(mid,.16,.28,y,y+.066,ink);
      }
    }
  } else if (trim==='fence') {
    G.face(m,.11,w,0,gh,pale);
    G.box(m,.13,w,.25,0,1.45,[187,172,146]);
    G.box(m,.15,w,.30,1.45,1.62,ink);
    for (let j=1;j<=9;j++) G.face(m,.26,w,j*.15,j*.15+.015,[109,100,83]);
  } else if (trim==='shrine' || trim==='tin') {
    const red=[175,41,26], gold=[232,191,84], shrine=trim==='shrine';
    G.face(m,.07,w,0,gh,ink);
    if (shrine) {
      G.face(m,.08,w*.86,.04,gh-.76,[41,35,30]);
      G.face(m,.09,w*.39,.29,1.04,[101,48,34]);
      G.box(m,.16,w*.44,.18,.97,1.1,gold);
      for (const s of [-1,1]) {
        G.box(m+w*.39*s,.13,.18,.24,0,gh-.52,red);
        const x=m+w*.31*s;
        G.box(x,.15,.32,.25,gh-1.25,gh-.82,red);
        for (const y of [gh-1.29,gh-.83]) G.face(x,.3,.23,y,y+.067,gold);
        G.face(x,.29,.045,gh-1.5,gh-1.27,gold);
      }
      G.box(m,.15,w-.1,.25,gh-.61,gh-.1,[140,52,28]);
      G.face(m,.29,w-.24,gh-.55,gh-.15,gold);
    } else {
      G.face(m,.08,w,0,1.1,pale);
      for (let j=0;j<9;j++) {
        const x=(j+.5)*w/9;
        G.face(x,.095,w/9-.04,1.1,gh-.17,j%3===1?[83,90,88]:steel);
        G.face(x,.11,w/9,2.27,2.34,ink);
      }
    }
    G.box(m,.14,w,.28,gh-.1,gh+.035,shrine?[178,78,43]:steel);
    F.box(F.L/2,.25,F.L,.52,top-.10,top+.04,ink);
    F.face(F.L/2,.52,F.L,top-.055,top+.04,steel);
  }
}
