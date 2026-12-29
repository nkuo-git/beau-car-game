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

// 瑞光路 258 巷。從西南端往東北看，入口兩側是挑高玻璃，中央深藍帶跨層連續。
// 窗格共用跨層立框與橫帶，不為每扇窗單獨建立物件。
export function nhPlaza(F,gh,top,bf) {
  const L=F.L, pane=L/48, floor=(top-gh)/(bf-1);
  const ink=[38,53,65], sill=[119,140,151], silver=[191,203,209], stone=[181,184,180];
  const lintel=gh+floor*2, door=9*pane;
  F.face(L/2,.04,L,0,top,ink);
  // 高處反射天空，街面反射對街的暗部。門廊留在玻璃面後方。
  for (let j=0;j<48;j++) {
    const u=(j+.5)*pane, core=j>=18 && j<25, gate=j>=5 && j<13;
    const tint=(j*7%11)-5;
    const lower=core ? [38,56,86] : [51+tint,75+tint,84+tint];
    const upper=core ? [69,92,126] : [131+tint,160+tint,173+tint];
    F.face(u,.085,pane-.04,gate ? lintel : .62,gh+3*floor,lower);
    F.face(u,.085,pane-.04,gh+3*floor,top-.28,upper);
    if (j>0) {
      const y=j>5 && j<13 ? lintel : .4;
      if (j<18 || j>=25 && j%3===0) F.box(j*pane,.16,.08,.26,y,top-.11,sill);
      F.face(j*pane,.31,.043,y,top-.11,silver);
    }
  }
  for (let k=0;k<bf-1;k++) {
    const y=gh+k*floor;
    const band=(a,b)=>{
      F.face((a+b)/2,.105,b-a,y-.13,y+.08,ink);
      F.face((a+b)/2,.12,b-a,y+.08,y+.14,sill);
    };
    if (k<2) {band(0,5*pane);band(13*pane,L);}
    else band(0,L);
    F.face(21.5*pane,.17,7*pane,y+floor*.48,y+floor*.54,ink);
  }
  F.box(L/2,.13,L,.26,0,.62,[105,87,77]);
  F.box(L/2,.16,L,.32,top-.28,top,silver);
  // 挑高門廊、成對包柱、雙扇玻璃門與門把。
  F.face(door,.28,8*pane,0,lintel,ink);
  F.box(door,.25,8*pane,.5,lintel-.35,lintel,stone);
  // 窗框從門楣上方接到第三層。兩側窗與玻璃門留出深淺差。
  const bay=6.8*pane/6;
  for (let j=0;j<6;j++) {
    const u=door+(j-2.5)*bay, b=j%3*6;
    if (j!==2 && j!==3) F.face(u,.32,bay-.05,.12,2.82,[43+b,60+b,64+b]);
    F.face(u,.32,bay-.05,3.58,gh+floor,[56+b,77+b,87+b]);
    F.face(u,.32,bay-.05,gh+floor+.12,lintel-.45,[86+b,111+b,123+b]);
    if (j) F.face(u-bay/2,.36,.063,3.58,lintel-.45,sill);
  }
  F.face(door,.37,6*bay,gh+floor,gh+floor+.12,silver);
  F.face(door,.38,6*bay,3.58,3.72,ink);
  F.face(door,.39,6*bay,lintel-.56,lintel-.35,ink);
  for (const side of [-1,1]) {
    const u=door+side*3.66*pane;
    F.box(u,.25,.72,.5,0,lintel-.35,stone);
    F.face(u-side*.21,.52,.19,.03,lintel-.35,silver);
    F.face(door+side*.88,.35,1.68,.04,2.76,[86,112,119]);
    F.face(door+side*.88,.36,1.68,.12,.33,ink);
    F.face(door+side*.88,.36,1.68,2.47,2.76,[66,93,103]);
    F.face(door+side*2*bay,.36,.06,.12,2.82,sill);
    F.box(door+side*.16,.42,.047,.1,.82,1.64,silver);
    F.face(door+side*1.77,.38,.1,0,2.85,silver);
  }
  F.box(door,.27,7*pane,.54,2.82,3.58,stone);
  F.box(door,.31,5.8,.62,0,.12,sill);
}

// 局部可見的兩處。車道只畫入口陰影、通風格柵和柵欄，不改動可行駛範圍。
export function nhPartialFace(F,G,gh,top,part) {
  const concrete=[169,171,167], rim=[209,214,208], steel=[72,80,82];
  if (part==='claw') {
    // 港華街第 48 組。一樓內縮牆前放兩對機台，中央留走道，沒有招牌。
    const yellow=[249,193,32], dark=[40,49,56], cyan=[95,174,187], white=[235,243,229];
    const w=G.L, step=Math.min(.94,(w-1.3)/4), body=step-.045;
    if (body<.6) return;
    G.face(w/2,.095,w-.09,.02,gh-.04,dark);
    G.face(w/2,.11,1.17,.08,2.21,[56,76,88]);
    G.face(w/2,.13,1.24,2.21,2.30,white);
    for (let j=0;j<4;j++) {
      const u=w/2+(j<2 ? -1 : 1)*(.65+(.5+j%2)*step);
      // 黃色機殼、藍玻璃、上滑軌與夾爪。
      G.box(u,.405,body,.57,.055,2.17,yellow);
      G.face(u,.705,body-.09,.82,1.94,dark);
      G.face(u,.718,body-.155,.87,1.89,cyan);
      G.face(u,.724,body-.22,1.81,1.855,white);
      const arm=u+(j%2 ? -.115 : .09);
      G.face(arm,.74,.029,1.52,1.81,steel);
      G.face(arm,.75,.148,1.48,1.55,dark);
      for (const k of [-1,1]) {
        G.face(arm+k*.084,.76,.036,1.355,1.51,dark);
        G.face(arm+k*.062,.77,.066,1.33,1.37,white);
      }
      // 櫥窗內兩個有耳朵的玩偶，下面是搖桿、紅按鈕和取物口。
      for (let k=0;k<2;k++) {
        const p=u+(k-.5)*body*.36, tone=[[242,146,155],white,[142,202,136]][(j+k)%3];
        G.face(p,.74,.226,.89,1.12,tone);
        for (const side of [-1,1]) {
          G.face(p+side*.075,.75,.058,1.12,1.18,tone);
          G.face(p+side*.045,.76,.026,1.013,1.045,dark);
        }
      }
      G.box(u,.724,body-.04,.15,.69,.79,steel);
      G.box(u-.17,.754,.067,.057,.79,.90,dark);
      G.box(u+.17,.761,.106,.068,.79,.84,[214,58,45]);
      G.face(u,.71,body*.6,.18,.5,dark);
      G.face(u,.73,body*.51,.39,.46,steel);
      G.face(u,.71,body*.8,2.005,2.09,white);
    }
    return;
  }
  if (part==='ramp') {
    const u=G.L-4.8, m=u-.75, x=F.L-4.8;
    G.face(u,.06,9.6,0,gh,concrete);
    G.face(m,.09,5.8,0,gh-.22,[22,27,32]);
    // 開口越往內越暗，兩側與頂部的窄條模擬凹入的混凝土側壁和摺板。
    for (let j=0;j<6;j++) {
      const v=.22-j*.018, gray=86-j*13, w=5.8-j*.25;
      const tone=[gray,gray+5,gray+8], y=gh-1.01-j*.07;
      G.face(m,v,w,y-.066,y,tone);
      for (const dir of [-1,1]) G.face(m+dir*(w-.12)/2,v,.12,0,y-.07,tone);
    }
    G.face(m,.1,4.3,0,gh-1.43,[10,13,18]);
    G.box(u,.2,9.6,.4,gh-.23,gh,[137,141,139]);
    for (const side of [-1,1]) {
      G.box(m+side*3.08,.14,.38,.28,0,gh-.23,[120,125,125]);
      G.face(m+side*2.92,.3,.07,0,gh-.24,concrete);
    }
    for (let j=0;j<6;j++) {
      const y=gh-.87+j*.1;
      G.face(m,.17,5.78,y,y+.05,steel);
    }
    G.box(m,.22,5.8,.44,gh-1.01,gh-.88,concrete);
    G.face(m,.45,5.78,gh-1.02,gh-.97,steel);
    G.box(m+2.46,.26,.26,.38,.01,1.04,[227,128,46]);
    G.box(m,.36,4.96,.12,.86,.98,rim);
    for (let i=-4;i<=4;i++) G.face(m+i*.53,.43,.24,.86,.98,[186,52,39]);
    G.box(m+3.1,.35,.3,.21,1.55,2.13,[26,32,32]);
    G.face(m+3.1,.47,.14,1.9,2.04,[220,54,37]);
    G.face(m+3.1,.47,.14,1.65,1.79,[34,91,71]);
    const end=Math.min(top,gh+6.4);
    F.face(x,.05,9.6,gh,end,concrete);
    for (let y=gh;y+3.18<=end;y+=3.2) {
      for (let i=1;i<8;i++) F.face(x,.06,9.6,y+i*.4-.02,y+i*.4,[148,153,152]);
      for (const dx of [-3,0,3]) {
        F.face(x+dx,.08,2.68,y+.66,y+2.87,rim);
        F.face(x+dx,.1,2.49,y+.75,y+2.77,[69,100,97]);
        F.face(x+dx,.13,.07,y+.75,y+2.77,rim);
        F.box(x+dx,.14,2.74,.28,y+.57,y+.69,rim);
      }
    }
  } else if (part==='yard') {
    // 文德路90巷北側。樹後的灰色柱列、高窗及路旁矮牆。
    const L=F.L, w=G.L;
    F.face(L/2,.05,L,gh,top,concrete);
    F.face(L/2,.08,L,top-2.75,top-.57,[54,64,67]);
    for (let i=1;i<36;i++) F.face(L*i/36,.11,.075,top-2.75,top-.57,steel);
    for (let i=0;i<=4;i++) F.box(.2+(L-.4)*i/4,.17,.4,.34,gh,top-.31,[147,149,145]);
    F.box(L/2,.27,L,.54,top-.31,top,rim);
    G.face(w/2,.06,w,0,gh,[130,136,131]);
    G.box(w/2,.105,w,.21,0,1.18,[77,84,82]);
    for (let j=1;j<=4;j++) G.face(w/2,.22,w,.24*j,.24*j+.025,[113,120,116]);
    G.box(w/2,.125,w,.25,1.18,1.28,concrete);
    for (let i=0;i<12;i++) G.box((i+.5)*w/12,.15,w/12,.27,1.28,1.84+.06*(i%3),[57+i%4*3,84+i%3*5,51]);
  }
}

// 住宅的一樓依街景分成藤牆、院門和捲門。窗框沿用樓上同棟材質。
export function nhLaneFront(F,G,gh,top,bf,trim) {
  const w=G.L,m=w/2, ink=[50,57,59], silver=[185,186,177], tile=[205,198,180];
  if (trim==='ivy' || trim==='garden' || trim==='stair') {
    const ivy=trim==='ivy', stair=trim==='stair';
    G.face(m,.045,w,0,gh,ink);
    for (let i=0;i<4;i++) G.face((i+.5)*w/4,.06,w/4-.06,.2,gh-.32,[64,80,86]);
    G.box(m,.12,w,.24,.01,ivy?.65:1.17,stair?[115,115,103]:tile);
    for (let j=0;j<15;j++) G.face((j+.5)*w/15,.26,.034,.61,2.15,stair?[54,87,121]:ink);
    for (const y of [1.22,2.04]) G.face(m,.27,w,y,y+.053,ink);
    const count=Math.max(5,Math.ceil(w/.51));
    for (let j=0;j<count;j++) {
      const k=j*5%7;
      G.box((j+.5)*w/count,.17,w/count-.01,.23,ivy?.5:1.15,(ivy?2.41:1.46)+.05*k,[51+2*k,76+3*k,48+k]);
    }
    if (stair) {
      const x=F.L*.8;
      F.face(x,.49,F.L*.27,gh,top-.15,[52,88,110]);
      F.face(x,.5,.052,gh,top-.15,silver);
      for (let j=1;j<bf-1;j++) {
        const y=gh+j*(top-gh)/(bf-1);
        F.face(x,.51,F.L*.27,y,y+.09,silver);
      }
      G.box(m,.18,w,.36,gh-.4,gh-.29,[60,119,106]);
    } else if (ivy) {
      F.face(F.L/2,.51,F.L,top-.52,top-.47,ink);
      for (let j=0;j<16;j++) F.face((j+.5)*F.L/16,.52,.036,top-.54,top,ink);
    }
    return;
  }
  if (trim==='soup') {
    F.face(F.L/2,.13,F.L,gh,top,[195,178,148]);
    return;
  }
  if (trim==='slate' || trim==='blueGate') {
    const blue=trim==='blueGate', brick=blue?[145,62,43]:[67,65,62];
    G.face(m,.06,w,0,gh,brick);
    G.face(m,.12,w-.65,0,gh-.94,blue?[28,81,112]:[118,115,112]);
    for (let i=1;i<=15;i++) {
      const y=i*(gh-.95)/16;
      G.face(m,.14,w-.65,y,y+.035,ink);
    }
    for (const k of [-1,1]) G.box(m+k*(m-.16),.14,.32,.28,0,gh,brick);
    if (blue) {
      // 梁端各讓 12 毫米，背面前移 1 公分，正面仍在 .34。
      G.box(m,.175,w-.024,.33,gh-.95,gh-.83,tile);
      G.face(m,.19,w,gh-1.22,gh-1.14,brick);
    } else {
      G.face(m,.18,w-.7,gh-.9,gh-.24,[45,61,82]);
      for (let i=1;i<=4;i++) G.face(m,.21,w-.7,gh-.21+i*.04,gh-.19+i*.04,ink);
    }
    return;
  }
  if (!['gate','garageGate','redBase','eave','tiles'].includes(trim)) return;
  const gate=trim==='gate', red=trim==='redBase';
  const wall=gate?[171,120,88]:red?[116,71,60]:trim==='garageGate'?[136,138,139]:[150,137,114];
  G.face(m,.06,w,0,gh,wall);
  const h=gh-.87, x=w*.64;
  for (let j=1;j<13;j++) G.face(m,.07,w,j*gh/13,j*gh/13+.019,ink);
  G.face(x,.09,w*.64,0,h,ink);
  G.face(x,.1,w*.61,.04,h-.1,gate?[91,67,43]:[172,173,162]);
  if (gate) {
    for (let j=1;j<11;j++) G.face(x+(j-5.5)*w*.055,.12,.038,.09,h-.11,[183,143,75]);
  } else {
    for (let j=1;j<15;j++) G.face(x,.12,w*.61,h*j/15,h*j/15+.024,[107,115,115]);
  }
  G.face(w*.16,.13,w*.23,.01,h,ink);
  G.face(w*.16,.15,w*.19,.17,h-.13,gate?[70,53,34]:[70,94,99]);
  G.box(w*.21,.18,.044,.05,.82,1.18,silver);
  G.box(m,.15,w,.3,h+.16,h+.25,gate?ink:[81,105,104]);
  if (trim==='eave' || trim==='tiles') {
    const n=Math.ceil(w/.31), terra=[144,69,53];
    G.face(m,.31,w,h+.1,h+.32,terra);
    for (let j=0;j<n;j++) G.box((j+.5)*w/n,.27,w/n*.45,.15,h+.1,h+.34,[177,95,72]);
    if (trim==='tiles') for (let j=1;j<bf-1;j++) {
      const y=gh+(top-gh)*j/(bf-1)+.13;
      F.face(F.L*.58,.52,F.L*.66,y,y+.28,terra);
    }
  }
}

// 洲子街 73 號。面向建築由左到右為 651、650、649，u 從每段右端向左。
// 三面共用樓層和梁高。入口靠柱列、拱下暗邊與玻璃的深度差形成退縮感。
export function nhZhou(F,G,gh,top,bf,trim) {
  const left=trim==='zhouLeft', mid=trim==='zhouMid';
  if (!left && !mid && trim!=='zhouRight') return;
  const L=F.L,w=G.L,m=L/2,c=w/2;
  if (Math.min(L,w)<3.6 || gh<3.1 || bf<4 || top<=gh+(bf-1)*2.4) return;
  const dy=(top-gh)/(bf-1), beam=gh+dy*2;
  const ink=[28,34,37], granite=[54,59,61], edge=[84,91,94], deep=[19,27,30];
  const silver=[195,206,207], pewter=[140,157,161], limestone=[183,175,157];
  const brown=[111,82,66], bronze=[148,113,89];
  const n=left?8:mid?4:5, pane=L/n;
  // 窄銀色直框貫穿整排。玻璃以整條色塊和淡色反光做出層次，樓層之間共用梁。
  F.face(m,.025,L,gh,top,ink);
  for (let j=0;j<n;j++) {
    const u=(j+.5)*pane, t=(j*7+(left?3:mid?1:4))%13;
    F.face(u,.06,pane-.035,beam,top-.23,[132+t,177+t,181+t]);
    F.face(u-.32*pane,.073,.13*pane,beam,top-.23,[164+t,201+t,202+t]);
  }
  for (let j=0;j<=n;j++) {
    const u=j===0 ? .022 : j===n ? L-.022 : j*pane;
    F.face(u,.095,.044,beam,top-.23,silver);
  }
  for (let j=2;j<bf-1;j++) {
    const y=gh+dy*j;
    F.face(m,.115,L,y,y+.43,granite);
    F.face(m,.126,L,y+.43,y+.48,pewter);
    F.face(m,.105,L,y+dy-.39,y+dy-.26,[88,128,137]);
    F.face(m,.102,L,y+dy*.6,y+dy*.6+.045,silver);
  }
  F.box(m,.135,L,.23,top-.23,top,granite);
  F.face(m,.265,L,top-.08,top,silver);

  // 柱腳和壓頂分層。柱身外側只用細線表示石材磨邊與分縫。
  const pier=(u,b,cap)=>{
    // 左翼一樓讓出整段招牌的深度，柱與分縫都留在 .41 的背板前緣之內。
    const lip=left ? .35 : .47;
    G.box(u,(lip+.02)/2,b,lip-.02,.52,gh,granite);
    G.face(u-b*.37,lip+.01,.048,.52,gh,edge);
    G.box(u,.285,b+.085,.53,.035,.44,brown);
    G.box(u,.31,b+.11,.56,.44,.52,bronze);
    const x=u*L/w;
    F.box(x,.245,b,.45,gh,cap,granite);
    F.face(x-b*.37,.48,.048,gh,cap,edge);
    for (let y=1.42;y<cap-.12;y+=1.42) {
      const upper=y>=gh;
      (upper?F:G).face(upper?x:u,upper ? .49 : lip+.02,b-.02,y,y+.025,ink);
    }
  };
  G.face(c,.025,w,0,gh,deep);
  if (mid) {
    // 中央挑高大廳。門片後退，柱間的門楣逐格沿拋物線微微上拱。
    const jamb=.55, opening=L-2*jamb, spring=beam-.39*dy, rise=.17*dy;
    for (const side of [-1,1]) pier(c+side*(c-.305),.49,spring);
    const span=(w-1.1)/4;
    for (let j=0;j<4;j++) {
      const u=.55+(j+.5)*span;
      G.face(u,.055,span-.055,.09,gh-.26,j===1||j===2?[28,43,48]:[37,54,59]);
      G.face(u,.072,span-.055,1.02,1.09,pewter);
      if (j>0) G.face(u-span/2,.09,.045,.09,gh-.26,edge);
      F.face(.55+(j+.5)*opening/4,.052,opening/4-.05,gh,spring,[41+j*3,61+j*3,66+j*3]);
    }
    for (const side of [-1,1]) G.box(c+side*.135,.15,.036,.075,.82,1.69,silver);
    G.box(c,.117,w-1.12,.16,gh-.26,gh,ink);
    F.face(m,.044,opening,spring,spring+rise,[38,55,61]);
    F.face(m,.088,opening,gh+.95*dy,gh+.95*dy+.1,pewter);
    const step=L/23;
    for (let j=0;j<23;j++) {
      const u=(j+.5)*step, r=Math.min(1,Math.abs(u-m)*2/opening);
      const y=spring+rise*(1-r*r);
      F.face(u,.32,step,y,beam,granite);
      F.face(u,.35,step,y,y+.08,pewter);
      F.face(u,.18,step,y-.14,y,ink);
    }
    // 石板頂面沿進深交替黑白，保留兩側柱腳。僅繪製，不增加碰撞。
    for (let j=0;j<7;j++) G.box(c,.135+.11*j,w-1.27,.109,.016,.065,j%2?ink:[213,213,202]);
    return;
  }

  // 兩翼挑高玻璃與深色腰梁，廚具招牌由外部掛在左側。
  for (let j=0;j<n;j++) {
    const u=(j+.5)*pane,t=(j*3%7)*2;
    F.face(u,.056,pane-.052,gh,beam-.42,[62+t,93+t,99+t]);
    G.face((j+.5)*w/n,.054,w/n-.048,.14,gh-.1,[40+t,63+t,69+t]);
  }
  for (let j=1;j<n;j++) {
    F.face(j*pane,.082,.04,gh,beam-.42,pewter);
    G.face(j*w/n,.158,.04,.14,gh-.1,pewter);
  }
  F.face(m,.115,L,gh+dy-.26,gh+dy+.14,granite);
  F.face(m,.122,L,beam-.42,beam,granite);
  G.face(c,.17,w,gh-.12,gh,granite);
  G.face(c,.13,w,.02,.14,edge);
  // 翼端大柱。左牆柱列錯開展示櫃，讓廚具玻璃店面保留一整格。
  const outer=left ? w-.45 : .45;
  pier(outer,.7,beam);
  if (left) {
    const center=w*.53, unit=w*.104;
    // 暖白吊櫃、木紋地櫃、金屬抽油煙機和石英檯面，從玻璃後透出。
    G.face(center,.068,unit*5,.28,2.43,[162,150,129]);
    for (let j=-2;j<=2;j++) {
      const x=center+j*unit;
      G.face(x,.083,unit-.025,.28,1.01,j%2?[144,104,70]:[156,116,80]);
      G.face(x,.1,unit*.44,.88,.915,ink);
      if (j) G.face(x,.088,unit-.022,1.66,2.42,[215,207,187]);
    }
    G.face(center,.1,unit*.45,1.83,2.43,silver);
    G.face(center,.112,unit*.96,1.7,1.86,edge);
    G.face(center,.118,unit*5.1,1,1.09,limestone);
    G.face(center,.123,unit*.89,1.095,1.145,ink);
  }
  // 靠入口端留玻璃門與拉把。花台沿兩翼延伸，深度小於柱腳。
  const door=left?w/n:w-w/n;
  G.face(door,.178,w/n*1.66,.14,2.49,[51,76,81]);
  G.face(door,.197,.044,.14,2.49,silver);
  for (const side of [-1,1]) G.box(door+side*.13,.235,.033,.05,.82,1.52,silver);
  const end=w/n*2+.12, width=w-.9-end, center=left ? end+width/2 : .9+width/2;
  G.box(center,.218,width,.37,.035,.395,brown);
  G.box(center,.235,width+.05,.405,.395,.47,bronze);
  const count=left?12:6;
  for (let j=0;j<count;j++) {
    const x=center-width/2+(j+.5)*width/count, t=(j*5%7);
    G.box(x,.228,width/count-.008,.315,.47,.79+.024*t,[46+t*3,83+t*3,53+t]);
  }
}
