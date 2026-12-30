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
  if (trim.startsWith('rose') || trim==='jadeArch') return nhRose(F,G,gh,top,bf,trim);
  if (trim.startsWith('river')) return nhRiver(F,G,gh,top,bf,trim);
  if (['lattice','timber','laundry','damp','hedgeStep'].includes(trim)) return nhCourtyard(F,G,gh,top,bf,trim);
  const w=G.L,m=w/2, ink=[50,57,59], silver=[185,186,177], tile=[205,198,180];
  if (trim==='workshop' || trim==='lantern') {
    // 環山路舊棚架與文德路入口的燈籠牆。
    const shop=trim==='workshop', rim=shop?[62,117,125]:[101,83,70], rust=[155,81,53];
    G.face(m,.048,w,0,gh,ink);
    G.face(m,.066,w-.23,.12,gh-.65,shop?[46,42,38]:[106,99,82]);
    G.box(m,.165,w-.05,.31,gh-.64,gh-.47,rim);
    for (let j=0;j<12;j++) {
      const y=.17+j*(gh-.88)/12;
      if (!shop) G.face(m,.085,w-.28,y,y+.034,[64,60,54]);
      G.face((j+.5)*w/12,.325,w/20,gh-.62,gh-.49,shop && j%3===1 ? rust : silver);
    }
    if (shop) {
      for(const u of [.12,w-.12]) G.box(u,.11,.14,.19,.04,gh-.64,rim);
      for(let j=0;j<4;j++) {
        const x=.59+w*.183*j,y=.38+.19*(j%3);
        G.box(x,.163,.76,.257,.03,y,[176,132,87]);
        G.face(x,.297,.072,.03,y,[220,186,131]);
      }
    } else {
      for (let j=0;j<4;j++) {
        const x=.53+j*.49;
        G.face(x,.135,.024,1.15,gh-.65,ink);
        for (let i=0;i<3;i++) {
          const y=1.16+.53*i;
          G.box(x,.179,.36,.145,y,y+.411,[182,43,29]);
          G.face(x,.261,.22,y+.01,y+.049,[237,175,80]);
        }
      }
    }
    return;
  }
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
      for (let j=0;j<16;j++) F.face((j+.5)*F.L/16,.534,.036,top-.54,top,ink);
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

// 麗山街、港墘路住宅。一樓跟 G，樓上沿用既有窗格，僅疊加近街特徵。
// 面向牆時 u 由右往左。樓層高度對齊既有住宅窗格，不隨高樓重複增加特寫。
function nhRose(F,G,gh,top,bf,trim) {
  const wing=trim==='roseWing', shade=trim==='roseShade', bay=trim==='roseBay';
  const court=trim==='roseCourt', jade=trim==='jadeArch';
  if (!(wing || shade || bay || court || jade)) return;
  const w=G.L, c=w/2, L=F.L, m=L/2, n=bf-1;
  if (Math.min(w,L)<3.6 || gh<3 || top<gh) return;
  const dy=n>0 ? (top-gh-.035)/n : 0, upper=dy>2.3, base=gh+.035;
  const rose=[183,139,126], blush=[209,169,151], umber=[129,89,79], joint=[154,112,100];
  const cream=[235,223,198], ink=[40,46,46], alloy=[186,197,193], light=[223,229,219];
  const pine=[35,75,63], leaf=[53,104,58], olive=[91,136,67];
  const stone=jade ? [216,188,133] : court ? [147,83,62] : [168,113,91];

  // 磚砌槽、壓頂與兩層深淺葉片。只在有花的左翼加紅色花簇。
  function bed(x,b,flowers) {
    const h=jade ? .47 : court ? .38 : .44, count=Math.max(3,Math.ceil(b/.48));
    const step=(b-.08)/count;
    G.box(x,.385,b-.055,.46,.018,h,stone);
    G.face(x,.627,b-.06,h*.51,h*.51+.016,jade ? cream : [110,73,60]);
    G.box(x,.394,b,.52,h,h+.075,jade ? [238,215,164] : blush);
    G.box(x,.397,b-.073,.37,h+.075,h+(flowers ? .265 : .39),pine);
    for (let j=0;j<count;j++) {
      const u=x+(j-(count-1)/2)*step, t=(j*3+1)%5;
      const y=h+(flowers ? .31 : .45)+t*.028;
      G.face(u,.592,step-.006,h+.104,y, t%2 ? leaf : [61,114,59]);
      G.face(u+.06*step,.604,step*.68,y-.093,y+.034,olive);
      if (flowers) {
        G.face(u-.12*step,.619,step*.43,y-.036,y+.093,[169,37,40]);
        G.face(u+.09*step,.631,step*.28,y+.019,y+.141,[232,62,53]);
      }
    }
  }

  if (jade) {
    // 米白小磚、黑色鐵門。階面往內逐級升高，兩側花台避開梯寬。
    const b=Math.min(2.05,w*.46), h=gh-.99, tile=[228,215,189];
    G.face(c,.031,w,.008,gh,tile);
    for (let j=1;j<13;j++) G.face(c,.043,w,j*.19,j*.19+.011,[203,191,170]);
    for (let j=1;j<Math.ceil(w/.19);j++) G.face(j*w/Math.ceil(w/.19),.051,.011,.12,h,[211,199,177]);
    G.face(c,.079,b+.14,.42,h+.07,ink);
    G.face(c,.094,b-.055,.435,h-.04,[85,96,88]);
    for (let j=-6;j<=6;j++) G.face(c+j*b/13,.136,j===0 ? .065 : .034,.435,h,ink);
    for (const y of [.55,1.31,h-.13]) G.face(c,.149,b,y,y+.057,ink);
    for (let j=0;j<3;j++) {
      const depth=.885-.246*j, width=b+.20-.037*j, y=.015+j*.142;
      G.box(c,(depth+.058)/2,width,depth-.058,y,y+.142,[152+9*j,143+8*j,126+7*j]);
      G.face(c,depth+.01,width-.018,y+.106,y+.14,cream);
    }
    for (const k of [-1,1]) bed(c+k*(w+b+.2)/4,(w-b-.2)/2-.12,false);
    // 半圓棚以水平弦分片，越靠拱頂越窄。下緣留出鐵門門楣。
    for (let j=0;j<8;j++) {
      const t=(j+.5)/8, chord=(b+.34)*Math.sqrt(1-t*t);
      const y=h+.077+j*.105, d=.923-.117*t*t;
      G.box(c,(d+.061)/2,chord,d-.061,y,y+.105,[20+5*j,107+9*j,74+5*j]);
      for (const k of [-1,1]) G.face(c+k*(chord/2-.031),d+.009,.061,y,y+.105,[117,182,127]);
    }
    G.face(c,.942,b+.34,h+.031,h+.08,pine);
    if (upper) {
      // 二樓下緣的紅瓦與起伏瓦壟。
      const y=base+.067*dy, count=Math.ceil(L/.239);
      F.box(m,.338,L-.042,.582,y,y+.226,[138,58,42]);
      F.face(m,.644,L-.068,y+.17,y+.253,[187,82,51]);
      for (let j=0;j<count;j++)
        F.face((j+.5)*L/count,.657,L/count*.46,y+.021,y+.269,[210,105,66]);
    }
    return;
  }

  G.face(c,.029,w,.008,gh,rose);
  if (court) {
    // 玫瑰石框、褐色格柵。挑出的中央雙層陽台保留原窗作為背牆。
    const b=.81*w, h=gh-.39, slats=Math.ceil(b/.163);
    G.face(c,.067,b,.038,h,[62,47,41]);
    for (let j=0;j<slats;j++) {
      const u=c+((j+.5)/slats-.5)*b;
      G.face(u,.113,b/slats*.55,.067,h,[121,76,52]);
      G.face(u-.025,.127,.017,.08,h,[172,120,85]);
    }
    for (const k of [-1,1]) {
      const x=c+k*(b/2+.036*w);
      G.box(x,.162,.071*w,.284,.016,h,rose);
      G.face(x-k*.026*w,.318,.055,.018,h,blush);
      for (let j=1;j<6;j++) G.face(x,.326,.069*w,h*j/6,h*j/6+.016,umber);
    }
    G.box(c,.178,w*.976,.316,h,gh-.012,blush);
    G.face(c,.35,w*.963,h,h+.064,umber);
    bed(c,w-.18,false);
    if (upper) for (let j=0;j<Math.min(n,2);j++) {
      const y=base+(j+.028)*dy, span=L*.725;
      F.box(m,.396,span,.724,y,y+.256,rose);
      F.face(m,.773,span-.02,y+.202,y+.254,blush);
      F.face(m,.677,span-.16,y+.256,y+1.073,[37,65,68]);
      for (let i=-2;i<=2;i++) {
        const x=m+i*(span-.16)/5;
        F.face(x,.696,(span-.16)/5-.044,y+.325,y+1.023,[54,84,86]);
        F.face(x,.71,.047,y+.256,y+1.096,[108,119,111]);
      }
      F.face(m,.739,span-.086,y+1.043,y+1.126,ink);
      // 橫帶中央的淺米色三角飾片。
      for (let i=0;i<5;i++) F.face(m,.792,.66-.125*i,y+.06+.062*i,y+.122+.062*i,cream);
    }
    return;
  }

  // 大片落地玻璃及鋁框，深綠入口與兩翼使用不同玻璃色。
  const cols=bay ? 4 : 6, step=(w-.52)/cols, h=gh-.285;
  G.face(c,.046,w-.42,.024,h,ink);
  for (let j=0;j<cols;j++) {
    const x=.26+(j+.5)*step;
    G.face(x,.073,step-.052,.098,h-.04,bay ? (j%2 ? pine : [28,69,62]) :
      (j%2 ? [75,109,113] : [86,124,130]));
    G.face(x+.305*step,.089,step*.115,.15,h-.068,bay ? [52,99,84] : [117,150,151]);
  }
  for (let j=0;j<=cols;j++) G.face(.26+j*step,.115,.059,.056,h,bay ? [64,99,85] : alloy);
  for (const y of [.06,h-.54,h-.071]) G.face(c,.128,w-.47,y,y+.059,bay ? [90,125,108] : light);
  for (const k of [-1,1]) {
    const x=c+k*(c-.114);
    G.box(x,.123,.214,.208,.014,gh-.019,blush);
    G.face(x+k*.073,.238,.038,.05,gh-.03,joint);
  }
  if (bay) {
    // 青玻璃凸窗。中央深、側翼兩段逐級收回，窄銀框標出折線。
    if (upper) for (let j=0;j<Math.min(3,n);j++) {
      const y=base+(j+.204)*dy, high=base+(j+.817)*dy;
      const b=L*.708;
      F.box(m,.409,b+.105,.756,y-.137,y,blush);
      for (let i=-2;i<=2;i++) {
        const edge=Math.abs(i), depth=.746-.129*edge;
        const width=edge ? b*.133 : b*.468;
        const u=m+Math.sign(i)*b*(.234+(edge-.5)*.133);
        F.box(u,(depth+.049)/2,width-.004,depth-.049,y,high,
          [[65,137,143],[76,155,158],[104,172,174],[66,134,143],[45,102,111]][i+2]);
        F.face(u+.32*width,depth+.012,width*.105,y+.055,high-.044,[134,195,190]);
        F.face(u-width/2+.024,depth+.022,.048,y,high,alloy);
      }
      F.face(m,.782,b*.455,high-.118,high-.065,alloy);
    }
    return;
  }

  // 麗山街兩翼的窄磁磚直柱與窗下冷氣，直柱對齊兩戶間的牆垛。
  if (upper) {
    for (const x of [.152,m,L-.152]) {
      F.box(x,.157,.235,.266,base+.014,top-.283,rose);
      F.face(x-.064,.303,.025,base+.018,top-.288,blush);
      for (let i=1;i<=11;i++) F.face(x,.312,.231,base+i*.179,base+i*.179+.013,joint);
    }
    for (let j=0;j<Math.min(3,n);j++) {
      const u=L*((j%2===0)===wing ? .31 : .69), y=base+(j+.027)*dy;
      F.box(u,.269,.83,.452,y,y+.47,[215,212,193]);
      F.face(u-.104,.504,.513,y+.058,y+.402,[80,90,86]);
      for (let k=1;k<5;k++) F.face(u-.104,.516,.51,y+.058+.064*k,y+.076+.064*k,alloy);
    }
  }
  for (const k of [-1,1]) bed(c+k*.333*w,w*.287,wing);
  if (shade) {
    // 右側長棚的弧形剖面由前緣逐漸退回牆面，縫條沿棚深方向延續。
    for (let j=0;j<6;j++) {
      const t=(j+.5)/6, y=gh-.98+j*.139, d=.148+.791*Math.sqrt(1-t*t);
      G.box(c,(d+.139)/2,w-.21,d-.139,y,y+.139,[30+6*j,143+8*j,69+5*j]);
      for (let i=-2;i<=2;i++) G.face(c+i*w*.187,d+.009,.033,y,y+.139,[106,209,127]);
    }
    G.face(c,.953,w-.19,gh-1.068,gh-.975,[22,109,55]);
  }
}

// 江南街117巷8弄1號。這兩面直接接管上下層，不疊加通用住宅窗格或店面。
// B341-F1 是瑞光路五層紅磚面。F2 的 u=0 接 F1，底層隨騎樓縮短至 2 公尺。
function nhRiver(F,G,gh,top,bf,trim) {
  const curve=trim==='riverCurve';
  if (!curve && trim!=='riverBrick') return;
  const L=F.L, w=G.L, m=L/2, c=w/2, n=bf-1;
  if (n<1 || gh<2.8 || top<=gh || L<3 || w<1.6) return;
  const dy=(top-gh)/n;
  const wine=[114,51,54], claret=[132,65,62], stone=[139,78,69], seam=[75,43,45];
  const ink=[27,48,49], silver=[188,202,199], pearl=[226,233,226], steel=[119,146,147];
  const leaf=[55,100,59], pine=[31,69,48], moss=[91,132,67];

  // 花台依底層的實長分段，收在牆段內。上緣和葉叢分開，避免重合。
  function planter() {
    const width=w-.134, h=curve ? .39 : .43;
    const count=Math.max(3,Math.round(width/.43)), step=(width-.11)/count;
    G.box(c,.402,width-.052,.428,.013,h,curve ? [141,123,107] : [151,74,58]);
    G.face(c,.627,width-.064,h*.49,h*.49+.014,curve ? [100,88,80] : [109,53,45]);
    G.box(c,.42,width,.506,h,h+.077,curve ? [197,183,160] : [186,109,84]);
    G.box(c,.432,width-.09,.362,h+.077,h+.329,pine);
    for (let j=0;j<count;j++) {
      const x=c+(j-(count-1)/2)*step, y=h+.386+((7*j+2)%5)*.026;
      G.face(x,.623,step-.005,h+.085,y,j%3 ? leaf : [63,112,62]);
      G.face(x-.046*step,.637,step*.747,y-.105,y+.041,j%2 ? moss : [76,123,65]);
    }
  }

  if (!curve) {
    // B341-F4。酒紅石板的豎縫跨層對齊，層間保留一列較深色方磚。
    const cols=Math.max(2,Math.round(L/2.57));
    function brick(R,y0,y1,rows) {
      const width=R.L, mid=width/2, step=width/cols, H=(y1-y0)/rows;
      const b=step*.545, dx=step/4, levels=Math.max(2,Math.round(H/dx));
      R.face(mid,.028,width,y0,y1,wine);
      for (let j=0;j<cols;j++) {
        const x=(j+.5)*step;
        R.face(x,.041,step-.022,y0,y1,j%2 ? claret : [124,59,59]);
        for (let k=-1;k<=1;k++) R.face(x+k*dx,.055,.019,y0,y1,seam);
        // 綠玻璃直排連續，銀框跨層。樓板處用石板遮斷玻璃。
        R.face(x,.081,b+.146,y0,y1,silver);
        R.face(x,.097,b,y0,y1,j%2 ? [43,92,80] : [51,104,91]);
        R.face(x+b*.297,.108,b*.128,y0,y1,[81,134,116]);
        R.face(x-.072*b,.121,.046,y0,y1,pearl);
      }
      for (let i=0;i<rows;i++) {
        const y=y0+i*H, lo=y+H*.216, hi=y+H*.835;
        R.face(mid,.138,width,y,lo,stone);
        R.face(mid,.143,width,hi,y+H,claret);
        for (let j=1;j<levels;j++) {
          const a=y+j*H/levels;
          R.face(mid,.064,width,a,a+.014,[96,49,48]);
        }
        for (let j=0;j<cols;j++) {
          const x=(j+.5)*step;
          R.face(x,.155,b+.155,lo,lo+.067,silver);
          R.face(x,.157,b+.155,hi-.055,hi,pearl);
          R.face(x,.132,b,hi-.204*H,hi-.204*H+.042,silver);
        }
      }
      for (let j=0;j<=cols;j++) {
        const x=.097+(width-.194)*j/cols;
        R.box(x,.104,.152,.184,y0,y1-.012,wine);
        R.face(x-.046,.207,.017,y0,y1-.012,[159,87,78]);
      }
    }
    brick(G,.009,gh,1);
    brick(F,gh,top,n);
    F.face(m,.219,L-.019,top-.137,top,stone);
    planter();
    return;
  }

  // B341-F2。現有 facade 只有平行片與盒。沿圓弧等角取窄片，兩端較窄，
  // 以銀白側框封住深度差。各樓玻璃共用同一條曲線，讓水平銀帶連續轉彎。
  const pieces=21, half=m-.041, rise=Math.min(.793,half*.32);
  const radius=(half*half+rise*rise)/(2*rise), angle=Math.asin(half/radius);
  const at=j=>angle*(2*j/pieces-1);
  F.face(m,.023,L-.022,gh,top,ink);
  for (let j=0;j<pieces;j++) {
    const left=m+radius*Math.sin(at(j)), right=m+radius*Math.sin(at(j+1));
    const t=at(j+.5), x=(left+right)/2, width=right-left;
    const d=.078+radius*(Math.cos(t)-Math.cos(angle));
    const a=j/(pieces-1);
    // 鏡面反光隨角度漸變，弧頂和轉折處留兩道不同亮度的青綠反射。
    const shine=Math.round(41*Math.exp(-95*(a-.30)**2)+22*Math.exp(-178*(a-.78)**2));
    const glass=[13+Math.round(shine*.57),63+shine,65+shine];
    F.box(x,(d+.029)/2,width,d-.029,gh+.009,top,silver);
    const gap=j%3===0 ? .034 : .006;
    for (let i=0;i<n;i++) {
      const y=gh+i*dy, lo=y+.146*dy, hi=y+.913*dy;
      F.face(x,d+.012,width-gap,lo,hi,glass);
      F.face(x,d+.022,width-gap,hi-.118*dy,hi,[31+shine,85+shine,87+shine]);
      F.face(x,d+.031,width,lo-.068,lo,steel);
      F.face(x,d+.036,width,hi,hi+.076,pearl);
    }
  }

  // 首層只用退縮後的 G。小型租戶指示牌掛在花台上方，保留無字分格。
  G.face(c,.034,w-.04,.008,gh,ink);
  const panes=Math.max(2,Math.round(w/.66)), step=(w-.16)/panes;
  for (let j=0;j<panes;j++) {
    const x=.08+(j+.5)*step;
    G.face(x,.067,step-.032,.046,gh-.267,j%2 ? [32,88,83] : [26,74,71]);
    G.face(x+.29*step,.078,.102*step,.06,gh-.283,[65,120,109]);
  }
  for (let j=0;j<=panes;j++) G.face(.08+j*step,.092,.045,.028,gh-.22,silver);
  G.box(c,.093,w-.036,.148,gh-.23,gh-.012,pearl);
  const sx=w*.67, b=Math.min(.69,w*.37), y=1.232;
  G.box(sx,.147,b,.102,y,y+.894,steel);
  G.face(sx,.21,b-.049,y+.032,y+.862,ink);
  for (let j=0;j<4;j++) {
    const lo=y+.088+j*.195;
    G.face(sx,.222,b-.099,lo,lo+.155,j===3 ? silver : [202,210,199]);
    G.face(sx+b*.315,.234,.053,lo+.028,lo+.127,[49,96,88]);
  }
  planter();
}

// 一樓用 G，樓上交給 nhObservedWall。面向建築時 u=0 在右，u=w 在左。
function nhCourtyard(F,G,gh,top,bf,trim) {
  if (!['timber','lattice','laundry','hedgeStep','damp'].includes(trim)) return;
  const w=G.L,m=w/2;
  if (w<3.4 || gh<3 || top<gh) return;
  const ink=[41,47,47], steel=[175,183,181], stone=[147,145,135], cream=[223,211,184];
  const glass=[48,63,67], shadow=[79,81,76], rim=[210,210,195];
  if (trim==='timber') {
    // 陽光街92巷24弄6號。兩扇門共用細木條節距，分隔柱正面嵌信箱。
    const h=gh-.61,p=w*.285,post=.34;
    G.face(m,.035,w,0,gh,[165,160,145]);
    function slats(a,b) {
      const n=Math.max(5,Math.round((b-a)/.099)),step=(b-a)/n;
      G.face((a+b)/2,.056,b-a,.025,h,[72,53,35]);
      for (let j=0;j<n;j++) {
        const t=(j*3+Math.floor(j/5))%5;
        G.face(a+(j+.5)*step,.081,step-.015,.086,h-.064,[164+t*7,112+t*6,51+t*4]);
      }
      G.face((a+b)/2,.093,b-a,.04,.089,[100,69,40]);
    }
    slats(.215,p-post/2);
    slats(p+post/2,w-.215);
    for (const x of [.12,p,w-.12]) {
      const b=x===p?post:.205;
      G.box(x,.107,b,.17,.009,h,[136,137,131]);
      G.face(x+.29*b,.204,b*.35,.03,h,[155,156,149]);
      for (let i=1;i<5;i++) G.face(x,.217,b,h*i/5,h*i/5+.017,[97,100,96]);
    }
    G.box(m,.135,w-.025,.22,h,h+.16,stone);
    G.face(m,.255,w-.04,h+.12,h+.16,rim);
    G.box(p,.246,.292,.094,1.05,1.388,steel);
    G.face(p,.304,.236,1.283,1.325,ink);
    G.face(p,.305,.15,1.147,1.206,rim);
    G.box(p-.26,.116,.033,.084,.84,1.31,[78,70,58]);
    return;
  }

  if (trim==='lattice') {
    // 內湖路二段179巷46弄5號。米色框在白牆前，磚列逐層錯開，留出菱形空隙。
    const lo=.82,hi=1.79,pier=.34,span=(w-.4)/3;
    G.face(m,.036,w,0,gh,[234,233,223]);
    G.face(m,.052,w-.14,.65,hi+.09,[81,79,68]);
    G.box(m,.308,w-.028,.45,.012,lo,cream);
    G.face(m,.547,w-.05,.025,.18,[166,151,129]);
    G.box(m,.322,w-.021,.47,hi,hi+.24,cream);
    G.face(m,.571,w-.036,hi+.194,hi+.24,[242,232,204]);
    for (let j=0;j<4;j++) G.box(.2+j*span,.315,pier,.49,lo,hi,[214,199,169]);
    const n=Math.max(1,Math.round((span-pier)/.91)),pitch=(span-pier)/n,dy=(hi-lo)/9;
    for (let j=0;j<3;j++) {
      const a=.2+j*span+pier/2;
      for (let y=0;y<9;y++) {
        const brick=pitch*(.19+.19*Math.abs(y-4)),bottom=lo+y*dy;
        for (let k=0;k<=n;k++) {
          const end=k===0 || k===n,offset=(k===0?1:k===n?-1:0)*brick/4;
          const t=(k+2*y+j)%4;
          G.face(a+pitch*k+offset,.459,end?brick/2:brick,bottom,bottom+dy,
            [148+t*10,61+t*6,45+t*4]);
        }
      }
    }
    return;
  }

  if (trim==='laundry') {
    // 內湖路一段737巷41弄11號。窄巷捲門、鏽鐵花架和棚下衣物，前緣不超過 .31 m。
    const h=gh-.55,x=.68*w,s=.56*w,rust=[124,72,50],rack=.155*w;
    G.face(m,.036,w,0,gh,[164,153,134]);
    G.face(x,.052,s+.13,.012,h,shadow);
    G.face(x,.069,s,.046,h-.08,[173,179,177]);
    for (let i=1;i<=19;i++) {
      const y=.055+(h-.16)*i/20;
      G.face(x,.084,s,y,y+.026,[112,123,124]);
    }
    for (const [t,y,b,dy] of [[.54,.64,.056,.064],[.59,.71,.078,.063],[.612,.56,.018,.15],[.67,.77,.023,.04],[.83,.46,.039,.076]])
      G.face(w*t,.102,w*b,y,y+dy,[158,54,42]);
    const u=.2*w;
    G.face(u,.061,rack*2,.81,h-.14,glass);
    for (let j=-3;j<=3;j++) G.face(u+j*rack/3,.107,.037,.79,h-.1,rust);
    for (const y of [.87,1.54,h-.19]) G.face(u,.12,2*rack+.07,y,y+.05,[144,83,57]);
    G.box(u,.165,2*rack+.09,.218,.72,.81,rust);
    G.face(u,.285,2*rack+.075,1.059,1.106,rust);
    for (let j=-3;j<=3;j++) G.face(u+j*rack/3,.296,.027,.81,1.06,rust);
    G.box(m,.168,w-.04,.277,h,h+.115,[100,104,95]);
    G.face(m,.237,w-.22,h-.24,h-.219,ink);
    // 衣領、肩袖、衣身與衣夾各自成形，兩件下襬錯開。
    for (const red of [true,false]) {
      const a=w*(red?.48:.71),y=h-.24,b=red?.31:.36,low=y-(red?.54:.69);
      const cloth=red?[188,48,42]:[43,93,158];
      G.face(a,.255,b,low,y-.027,cloth);
      G.face(a,.266,b+.225,y-.222,y-.061,cloth);
      G.face(a,.275,.114,y-.104,y-.052,red?[123,32,30]:[33,62,108]);
      G.face(a,.276,b,low+.023,low+.046,red?[218,90,72]:[89,137,182]);
      for (const k of [-1,1]) G.face(a+k*.109,.288,.024,y-.074,y+.03,cream);
    }
    return;
  }

  if (trim==='hedgeStep') {
    // 文德路66巷32弄16號。兩旁深窗和齊高綠籬，入口紅階由外往內升高。
    const door=Math.min(2.26,w*.3),side=(w-door)/2,terra=[149,61,47];
    G.face(m,.036,w,0,gh,[208,193,166]);
    G.face(m,.052,door,.36,gh-.27,ink);
    G.face(m,.067,door-.22,.49,gh-.42,[61,68,65]);
    G.face(m,.083,.047,.48,gh-.42,stone);
    for (const k of [-1,1]) {
      const x=m+k*(door+side)/2,b=side*.83;
      G.face(x,.056,b+.09,.74,gh-.47,shadow);
      G.face(x,.073,b,.79,gh-.54,[33,45,47]);
      for (let j=-1;j<=1;j++) G.face(x+j*b/4,.094,.046,.79,gh-.54,stone);
      G.face(x,.107,b,gh-.99,gh-.94,stone);
      G.box(x,.343,b+.08,.551,.016,.36,[159,145,120]);
      G.box(x,.368,b,.52,.36,1.074,[49,82,44]);
      const n=Math.ceil(b/.36),step=b/n;
      for (let i=0;i<n;i++) {
        const a=x+(i-(n-1)/2)*step,t=(i*3+1)%5;
        G.face(a,.644,step-.006,.425,1.09+.012*t,[60+4*t,100+6*t,49+2*t]);
        G.face(a,.66,step*.96,.982,1.105+.012*t,[96+3*t,135+5*t,63+3*t]);
      }
    }
    for (let i=0;i<3;i++) {
      const front=.945-.27*i,y=.16*(i+1),b=door+.25-.064*i;
      G.box(m,(front+.02+.009*i)/2,b,front-.02-.009*i,.01+.16*i,y+.01,terra);
      G.face(m,front+.011,b,y-.026,y+.01,[194,97,73]);
    }
    return;
  }

  // 文德路22巷9弄。水泥牆正中只留一扇方鐵窗，兩台冷氣都在面向建築的左邊。
  const win=.82,cy=1.73,edge=cy-win/2,iron=[63,69,67];
  G.face(m,.036,w,0,gh,[153,155,149]);
  G.face(m,.052,w,.005,.41,[103,110,104]);
  for (let i=0;i<13;i++) {
    const t=(7*i+2)%9;
    G.face((i+.5)*w/13,.066,w/13,.37,.43+.021*t,[109+t,115+t,109+t]);
  }
  G.face(m,.061,win+.13,edge-.065,edge+win+.065,[185,184,172]);
  G.face(m,.077,win,edge,edge+win,[40,49,49]);
  for (let j=-2;j<=2;j++) G.face(m+j*win/6,.109,.027,edge,edge+win,[117,123,117]);
  G.face(m,.124,win,cy-.018,cy+.018,[119,125,120]);
  G.box(m,.121,win+.17,.206,edge-.11,edge-.052,stone);
  const x=w*.793;
  G.box(x,.308,2.27,.566,2.61,2.702,[123,127,117]);
  G.face(x,.604,2.24,2.594,2.637,iron);
  for (const k of [-1,1]) {
    const a=x+k*.503;
    G.box(a,.232,.86,.372,1.858,2.444,rim);
    G.box(a,.241,.902,.413,1.796,1.858,iron);
    G.face(a+.082,.432,.521,1.932,2.374,iron);
    for (let i=0;i<6;i++) G.face(a+.082,.448,.51,1.96+i*.069,1.985+i*.069,steel);
    G.face(a-.31,.437,.089,2.258,2.341,steel);
  }
}
