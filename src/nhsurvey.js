// Google 地圖街景目視筆記。公尺座標對應遊戲外牆，照片與圖磚均未放入遊戲。
// 街道、立面中心、沿街半徑、外觀、牆色、樓層（0 沿用原值）、局部裝飾。
// 樓高被遮擋時參考 OSM，半徑只沿同側街面套用。
const NH_SURVEY=[
  // 早期按街段記錄的外牆重查。優先配對牆心，沿街容差 25 公分。
  ['環山路二段',562.0,586.1,.25,'tile','beb6a4',5,'l86Coffee'],
  ['麗山街',196.0,857.15,.25,'tile','d6cfc0',5,'l86Appliance'],
  ['麗山街',197.0,851.1,.25,'tile','d6cfc0',5,'l86Display'],
  ['麗山街',197.9,845.65,.25,'tile','d6cfc0',5,'l86Thai'],
  ['麗山街',198.8,840.75,.25,'tile','d6cfc0',5,'l86Shutter'],
  ['麗山街',199.7,835.8,.25,'tile','d6cfc0',5,'l86Fashion'],
  ['麗山街',200.4,831.05,.25,'tile','d6cfc0',5,'l86Rack'],
  ['麗山街',869.3,807.7,.25,'tile','afa597',4,'l86Back'],
  ['瑞光路',552.65,1524.5,.25,'brick','896e60',5,'l86Tea'],
  ['洲子街',203.0,1102.9,.25,'office','b8aa9d',0,'l86Lobby'],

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
    if (trim?.startsWith('l86')) return {style,hex,fl,trim,custom:true,reserve:true};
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
  if (trim.startsWith('a87')) return nhLaneA87(F,G,gh,top,bf,trim);
  if (trim.startsWith('b87')) return nhLaneB87(F,G,gh,top,bf,trim);
  if (trim.startsWith('c87')) return nhLaneC87(F,G,gh,top,bf,trim);
  if (trim.startsWith('d87')) return nhLaneD87(F,G,gh,top,bf,trim);
  if (trim==='l86Tea' || trim==='l86Back' || trim==='l86Lobby') return nhRevisit(F,G,gh,top,bf,trim);
  if (trim.startsWith('l86')) return nhLegacy(F,G,gh,top,bf,trim);
  if (trim.startsWith('a86')) return nhLaneA86(F,G,gh,top,bf,trim);
  if (trim.startsWith('b86')) return nhLaneB86(F,G,gh,top,bf,trim);
  if (trim.startsWith('c86')) return nhLaneC86(F,G,gh,top,bf,trim);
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

function nhLaneA86(F,G,gh,top,bf,trim) {
  const L=F.L,w=G.L,m=L/2,c=w/2,n=bf-1;
  if (!trim.startsWith('a86') || Math.min(w,L)<2 || gh<2.75 || top<gh) return;
  const dy=n>0?(top-gh)/n:0;
  const ink=[34,41,44], dark=[47,54,55], grey=[114,120,118], steel=[167,177,174], silver=[209,217,213];
  const cream=[225,220,204], white=[238,238,228], blue=[61,96,103], mint=[124,169,164], jade=[40,90,76];
  const red=[174,37,31], umber=[110,69,50], leaf=[66,109,57], pine=[39,71,44], lime=[103,141,67];
  const base=(col)=>G.face(c,.021,w,.009,gh,col);
  const upper=(col)=>{if(n>0)F.face(m,.022,L,gh,top,col)};
  const floors=(draw)=>{for(let i=0;i<n;i++)draw(gh+i*dy,i)};
  function pane(R,x,b,y,h,d,col=blue,rim=silver,count=2) {
    R.face(x,d,b,y,y+h,rim);
    R.face(x,d+.011,b-.108,y+.065,y+h-.062,col);
    for(let k=1;k<count;k++)R.face(x+b*(k/count-.5),d+.023,.042,y+.056,y+h-.058,rim);
    R.face(x+b*.28,d+.032,b*.091,y+.081,y+h-.08,col===ink?dark:mint);
  }
  function grille(R,x,b,y,h,d,count,col) {
    for(let k=0;k<count;k++)R.face(x+b*((k+.5)/count-.5),d,.029,y,y+h,col);
    for(const t of [.09,.84])R.face(x,d+.012,b,y+h*t,y+h*t+.044,col);
  }
  function ac(R,x,y,d) {
    R.box(x,d+.14,1.05,.28,y,y+.623,[205,201,181]);
    R.face(x+.12,d+.294,.543,y+.06,y+.562,grey);
    for(let j=0;j<6;j++)R.face(x+.12,d+.306,.53,y+.086+j*.077,y+.111+j*.077,silver);
    R.face(x-.36,d+.299,.132,y+.401,y+.535,blue);
  }
  function green(R,x,b,y,h,d,count) {
    R.face(x,d,b,y,y+h*.82,pine);
    for(let j=0;j<count;j++){
      const u=x+b*((j+.5)/count-.5),t=h*(.73+(j*3%7)*.045);
      R.face(u,d+.014,b/count-.004,y+.03,y+t,j%3?leaf:pine);
      R.face(u+.036*b/count,d+.026,.73*b/count,y+t-h*.18,y+t+.026,j%2?lime:leaf);
    }
  }
  function shutter(x,b,h,d,col) {
    G.face(x,d,b,.022,h,col);
    for(let j=1;j<15;j++)G.face(x,d+.014,b-.025,h*j/15,h*j/15+.024,col===ink?dark:grey);
    G.face(x,d+.029,b,.021,.087,steel);
  }
  function awning(x,b,y,d,col) {
    G.box(x,(d+.039)/2,b,d-.039,y,y+.134,col);
    G.face(x,d+.012,b-.021,y+.015,y+.045,grey);
  }
  // 洲子街73號，接續相鄰石柱和梁高。貨車後方只留中性底面。
  if(trim==='a86Granite') {
    const rock=[54,59,61], beam=gh+Math.min(n,2)*dy;
    base(ink); upper(ink);
    if(beam>gh)F.face(m,.046,L-.13,gh,beam,[52,79,84]);
    if(top>beam){
      for(let j=0;j<5;j++){
        const x=(j+.5)*L/5;
        F.face(x,.064,L/5-.043,beam,top-.21,[124+j*3,168+j*3,172+j*3]);
        F.face(x+.067*L,.081,L*.022,beam,top-.21,[163,201,203]);
      }
      for(let j=1;j<5;j++)F.face(j*L/5,.095,.046,beam,top-.21,silver);
      floors((y,i)=>{
        if(i<2)return;
        F.face(m,.113,L,y,y+.43,rock);
        F.face(m,.125,L,y+.43,y+.48,steel);
        F.face(m,.118,L,y+dy*.78,y+dy*.78+.058,rock);
      });
      F.face(m,.134,L,top-.21,top,rock);
    }
    for(const a of [.056,.944]) {
      G.box(w*a,.201,.41,.364,.012,gh,rock);
      if(beam>gh)F.box(L*a,.202,.41,.364,gh,beam,rock);
    }
    G.face(c,.058,w-.73,gh-.63,gh-.062,[68,98,104]);
    G.face(c,.074,w-.71,gh-.66,gh-.605,steel);
    return;
  }
  if(trim==='a86Pink') {
    const rose=[196,151,139], shadow=[153,107,102];
    upper(rose); base(rose);
    F.face(.305*L,.057,.478*L,gh,top,shadow);
    for(let j=0;j<6;j++)F.face(L*(.59+.072*j),.037,.016,gh,top,shadow);
    floors((y,j)=>{
      F.face(m,.049,L,y+.23,y+.262,shadow);
      // 凸窗以窄側片包住外推的主窗，冷氣集中在能看清的下層。
      F.box(.305*L,.207,.463*L,.344,y+.45,y+dy-.31,rose);
      pane(F,.305*L,.431*L,y+.61,dy-1.069,.397,[65,111,106],silver,3);
      pane(F,.757*L,.175*L,y+.92,dy-1.53,.073,blue,cream);
      if(j<3)ac(F,.757*L,y+.19,.092);
    });
    pane(G,c,w*.67,.06,gh-.59,.069,[111,151,131],silver,5);
    for(const y of [.54,1.98,2.38])G.face(c,.121,w*.66,y,y+.046,silver);
    awning(c,w*.74,gh-.47,.625,white);
    for(const a of [.126,.874]){
      G.box(w*a,.344,.494,.438,.018,.401,umber);
      green(G,w*a,.61,.402,.72,.494,4);
    }
    return;
  }
  // 同棟兩翼共用頂層藍玻璃、上下弦與桁架節距。以錯開的小片表現斜撐。
  if(trim==='a86TrussLeft' || trim==='a86TrussMain') {
    const left=trim==='a86TrussLeft', stone=[133,134,133], chalk=[221,221,215], cap=top-dy;
    upper(chalk);base(stone);
    const count=left?6:13,step=L/count;
    for(let j=0;j<count;j++){
      const x=(j+.5)*step, tower=left?j>=2:j<2, b=tower?.355*step:j%3===1?.384*step:.762*step;
      if(n>1){
        if(tower)F.face(x,.042,step-.051,gh,cap,stone);
        F.face(x,.061,b+.115,gh,cap,grey);
        F.face(x,.078,b,gh,cap,tower?ink:[64,90,103]);
        F.face(x+.277*b,.089,.094*b,gh,cap,tower?[61,86,94]:[112,144,150]);
      }
    }
    for(let i=0;i<n-1;i++){
      const y=gh+i*dy, x=left?step:L/2+step, b=left?2*step:L-2*step;
      F.face(x,.103,b,y,y+.79,chalk);
      F.face(x,.106,b,y+dy-.51,y+dy,chalk);
      F.face(m,.121,L,y+.758,y+.813,steel);
    }
    if(n>0){
      F.box(m,.245,L-.113,.421,cap+.022,top,[63,114,143]);
      for(const y of [cap+.088,top-.202])F.face(m,.492,L-.119,y,y+.14,silver);
      const k=left?3:6,b=(L-.24)/k;
      for(let j=0;j<k;j++){
        const x=.12+(j+.5)*b;
        F.face(x,.466,b*.095,cap+.22,top-.214,[115,165,187]);
        F.face(x,.483,.056,cap+.227,top-.21,steel);
        for(let s=0;s<14;s++){
          const i=Math.min(s,13-s), y=cap+.219+i*(dy-.434)/7;
          F.face(x+b*((s+.5)/14-.5),.51,b/14,y,y+(dy-.434)/7+.044,silver);
        }
      }
    }
    pane(G,c,w-.82,.107,gh-.863,.073,ink,grey,count+1);
    awning(c,w-.09,gh-.69,.857,stone);
    if(left){
      const x=c-.19*w;
      G.box(x,.395,2.08,.536,.028,1.88,white);
      G.face(x,.68,2.02,1.571,1.834,[82,172,90]);
      for(let j=0;j<6;j++)for(let i=0;i<4;i++){
        const u=x+(j-2.5)*.319,y=.145+.351*i;
        G.face(u,.683,.276,y,y+.3,[49,103,72]);
        G.face(u,.696,.197,y+.164,y+.249,[129,207,86]);
      }
    }else{
      G.box(c,.296,5.425,.32,.082,gh-.717,dark);
      pane(G,c,5.11,.091,gh-.915,.47,ink,steel,4);
      for(const t of [-1,1])G.face(c+t*.13,.523,.061,.78,1.57,silver);
    }
    return;
  }
  if(trim==='a86Cable' || trim==='a86Brown'){
    const old=trim==='a86Cable', paint=old?[206,203,192]:[136,107,85];
    base(paint); upper(paint);
    floors((y,i)=>{
      const x=L*(old?.35:.734);
      F.face(m,.038,L,y+.121,y+.209,old?[184,181,170]:umber);
      pane(F,x,L*.195,y+.96,1.26,.068,dark,steel,2);
      if(!old)grille(F,x,L*.229,y+.836,1.51,.179,8,grey);
      for(let j=0;j<2;j++){
        const t=y+.42+j*.138;
        for(let k=0;k<5;k++) {
          const a=t+Math.abs(k-2)*.053;
          F.face((k+.5)*L/5,.118,L/5,a,a+.054,dark);
        }
      }
    });
    F.face(.109*L,.139,.057,gh,top,grey);
    if(old){
      G.face(.335*w,.054,w*.357,.02,gh-.284,ink);
      for(const a of [.143,.53])G.box(w*a,.267,.311,.462,.018,gh-.103,dark);
      for(const y of [2.79,2.96,3.022])G.face(c,.084,w-.043,y,y+.029,ink);
      if(n>0)for(const a of [.615,.789])ac(F,L*a,gh+.761,.142);
    }else{
      G.face(.75*w,.053,w*.26,.148,gh-.48,grey);
      grille(G,.75*w,w*.274,.22,gh-.78,.128,11,steel);
      G.box(c,.253,w-.179,.432,.015,.42,umber);
      green(G,c,w-.214,.422,1.104,.432,Math.ceil(w/.34));
    }
    return;
  }
  // 港墘路82巷。左戶樓上沒有可辨識細節，沿用遊戲分層，不另加店名。
  if(trim==='a86Rack'){
    base([189,185,174]);
    shutter(.594*w,.75*w,gh-.362,.078,steel);
    for(const a of [.073,.324])G.box(a*w,.291,.069,.303,.032,2.06,grey);
    for(let i=0;i<3;i++){
      const y=.14+i*.665;
      G.box(.198*w,.314,w*.29,.448,y,y+.073,umber);
      for(let j=0;j<3;j++){
        const x=(.111+.088*j)*w;
        G.face(x,.504,.37,y+.077,y+.296,j%2?cream:[155,87,58]);
        green(G,x,.434,y+.30,.25,.513,3);
      }
    }
    return;
  }
  if(trim==='a86Beef' || trim==='a86Moto'){
    const beef=trim==='a86Beef';
    upper(beef?[224,220,210]:[184,193,174]);
    floors((y,i)=>{
      pane(F,m,L*.805,y+.48,dy-.924,.074,[66,91,91],steel,4);
      if(beef){
        F.box(m,.236,L-.194,.38,y+.052,y+.83,white);
        F.face(m,.437,L-.177,y+.773,y+.845,cream);
        F.box(m,.278,L-.089,.492,y+dy-.249,y+dy-.091,umber);
        F.face(m,.535,L-.109,y+dy-.24,y+dy-.197,[150,97,70]);
      }else{
        const b=L*.856;
        F.box(m,.153,b,.245,y+.252,y+.364,jade);
        grille(F,m,b,y+.355,dy-.726,.262,16,jade);
        F.face(m,.285,b,y+1.56,y+1.614,jade);
        for(const a of [-1,1])F.face(m+a*b*.493,.297,.062,y+.276,y+dy-.282,jade);
      }
    });
    // 保留外層招牌與機車陳列。黑捲門位於原餐食台外，簷下六盞紅燈籠。
    if(beef){
      shutter(c,w-.12,gh-1.057,.452,ink);
      const gold=[244,169,68];
      for(let i=0;i<6;i++){
        const x=w*(i+.5)/6,y=gh-1.703;
        G.face(x,.526,.035,y+.431,y+.662,dark);
        G.box(x,.558,.312,.192,y+.074,y+.451,red);
        G.face(x,.667,.409,y+.135,y+.384,[211,43,30]);
        G.face(x+.092,.678,.038,y+.152,y+.374,[244,96,56]);
        for(const t of [.038,.449])G.face(x,.681,.204,y+t,y+t+.049,gold);
        G.face(x,.657,.034,y-.071,y+.047,red);
      }
    }else{
      G.face(c,.421,w-.124,gh-.184,gh-.094,white);
      G.face(c,.419,w-.124,gh-1.028,gh-.965,white);
    }
    return;
  }
  if(trim==='a86Aqua' || trim==='a86Bars'){
    const aqua=trim==='a86Aqua', wall=aqua?[150,133,120]:[145,106,79];
    upper(wall);base(wall);
    floors(y=>{
      if(aqua){
        pane(F,.727*L,.407*L,y+.26,dy-.648,.057,blue,steel,2);
        F.box(.734*L,.261,L*.467,.466,y+.062,y+.714,wall);
        grille(F,.734*L,L*.467,y+.715,.51,.467,9,silver);
        F.box(.277*L,.233,L*.445,.391,y+.071,y+dy-.094,grey);
        pane(F,.277*L,L*.433,y+.243,dy-.542,.444,[73,134,136],silver,3);
        F.face(.277*L,.485,L*.432,y+1.027,y+1.081,silver);
      }else{
        // 窗面留後，石框往前，兩邊立柱與橫梁分段相接。
        for(const a of [.29,.71]){
          const x=a*L,b=L*.35;
          pane(F,x,b-.18,y+.49,dy-.98,.039,ink,grey);
          for(const k of [-1,1])F.box(x+k*(b-.145)/2,.191,.145,.307,y+.355,y+dy-.337,silver);
          for(const h of [y+.201,y+dy-.337])F.box(x,.225,b,.341,h,h+.154,silver);
        }
      }
    });
    if(aqua){
      G.face(c,.061,w-.32,.31,gh-.297,[108,100,92]);
      for(const a of [.06,.94])G.box(w*a,.133,.228,.196,.012,gh,wall);
    }else{
      G.face(.612*w,.058,.627*w,.037,gh-.19,grey);
      grille(G,.612*w,.633*w,.037,gh-.21,.164,27,ink);
      G.box(.158*w,.214,w*.275,.387,.016,.846,silver);
      grille(G,.158*w,.275*w,.848,1.128,.328,12,ink);
    }
    return;
  }
  if(trim==='a86Round'){
    const wine=[133,62,56], clay=[163,88,72];
    upper(wine);base(wine);
    floors(y=>{
      for(let i=1;i<=9;i++)F.face(m,.037,L,y+i*dy/10,y+i*dy/10+.015,clay);
      // 同心圓以等高窄片組成，銀框包住深色圓玻璃。
      const xc=L*.425,yc=y+.534*dy;
      for(let i=-8;i<=8;i++){
        const z=i*.079,b=2*Math.sqrt(.68*.68-z*z);
        F.face(xc,.064,b,yc+z-.0395,yc+z+.0395,silver);
        if(Math.abs(i)<8)F.face(xc,.079,2*Math.sqrt(.592*.592-z*z),yc+z-.0395,yc+z+.0395,blue);
      }
      F.face(xc,.089,.041,yc-.58,yc+.58,steel);
    });
    G.face(.425*w,.063,w*.55,.017,gh-.286,dark);
    for(const k of [-1,1]){
      const x=(.425+k*.132)*w;
      shutter(x,.25*w,gh-.407,.102,steel);
      G.face(x-k*w*.086,.153,.063,.753,1.475,white);
    }
    return;
  }
  if(trim==='a86Silver'){
    upper([181,177,166]);base(grey);
    floors((y,i)=>{
      pane(F,m,L-.661,y+.443,dy-.837,.064,blue,steel,5);
      for(let j=0;j<5;j++){
        const b=(L-.494)/5,x=m+(j-2)*b,d=j%2?.267:.347;
        grille(F,x,b,y+.287,dy-.609,d,6,silver);
        F.face(x,d+.024,b,y+1.322,y+1.373,steel);
        F.box(x,d/2+.019,b-.026,d-.038,y+.127,y+.275,steel);
      }
      if(i<2)ac(F,L*(i?.736:.283),y+.423,.382);
    });
    pane(G,c,w-.49,.194,gh-.489,.073,[56,76,78],silver,5);
    for(let j=0;j<3;j++)G.face(c,.137,w-.524,.619+j*.684,.657+j*.684,steel);
    for(const a of [.248,.684]){
      G.face(w*a,.159,.263,1.149,1.831,red);
      G.face(w*a,.172,.173,1.572,1.621,cream);
    }
    return;
  }
  if(trim==='a86Vine' || trim==='a86Ochre'){
    const vine=trim==='a86Vine',tile=vine?[190,184,173]:[179,139,89];
    upper(tile);base(tile);
    floors((y,i)=>{
      if(vine){
        pane(F,m,L-.614,y+.42,dy-.706,.052,[75,93,88],steel,8);
        F.box(m,.228,L-.205,.393,y+.104,y+.511,cream);
        grille(F,m,L-.254,y+.507,1.017,.41,23,white);
        if(i<2){
          green(F,m,L-.348,y+.42,.624,.441,15);
          for(let j=0;j<6;j++){
            const x=L*(j+.47)/6;
            F.face(x,.48,.169,y+.028,y+.693,leaf);
            F.face(x+.073,.495,.155,y+.137,y+.38,lime);
          }
        }
      }else{
        for(let j=1;j<=6;j++)F.face(m,.035,L,y+dy*j/7,y+dy*j/7+.019,[154,115,73]);
        F.face(m,.051,L,y+.178,y+.644,[136,93,60]);
        F.face(m,.063,L,y+.584,y+.636,cream);
        for(let j=0;j<4;j++)pane(F,L*(j+.5)/4,1.29,y+1.14,1.17,.08,dark,steel);
        if(i<3)ac(F,L*(i%2?.376:.629),y+.394,.097);
      }
    });
    if(vine){
      const b=w*.366;
      pane(G,c,b,.04,gh-.702,.062,grey,silver,4);
      grille(G,c,b-.157,.115,gh-.861,.115,21,steel);
      for(const k of [-1,1]){
        const x=c+k*(b/2+.114);
        G.face(x,.14,.161,.31,gh-.822,red);
        for(let j=0;j<6;j++)G.face(x,.151,.082,.591+j*.333,.693+j*.333,[211,155,70]);
        G.box(c+k*w*.351,.275,w*.232,.414,.021,.459,[135,102,80]);
        green(G,c+k*w*.351,w*.235,.46,.81,.451,9);
      }
      awning(c,w-.09,gh-.516,.71,grey);
      for(let i=0;i<23;i++)G.face(w*(i+.5)/23,.739,.045,gh-.5,gh-.399,steel);
    }else{
      for(let j=1;j<12;j++)G.face(c,.038,w,gh*j/12,gh*j/12+.013,[147,101,65]);
      G.face(c,.057,w,.11,.45,umber);
    }
    return;
  }
  // 麗山街轉角。左為外帶小窗和圓牌，右為綠磚梯間。招牌不加店名。
  if(trim==='a86Takeout'){
    const pale=[223,213,182], greenTile=[83,124,102];
    base(pale);upper(pale);
    G.face(w*.213,.04,w*.426,.012,gh,greenTile);
    F.face(L*.213,.04,L*.426,gh,top,greenTile);
    for(let i=0;i<8;i++){
      const x=w*(i+.5)*.426/8;
      G.face(x,.052,.015,.018,gh,[132,159,139]);
      F.face(L*(i+.5)*.426/8,.052,.015,gh,top,[132,159,139]);
    }
    floors((y,i)=>{
      for(let j=1;j<5;j++)F.face(.213*L,.064,.426*L,y+dy*j/5,y+dy*j/5+.016,[58,98,79]);
      if(i===0)ac(F,L*.238,y+.436,.094);
    });
    const door=.204*w;
    pane(G,door,1.632,.04,2.743,.082,ink,steel);
    grille(G,door,1.557,.145,2.509,.147,12,steel);
    for(let i=0;i<3;i++){
      const y=.873+.291*i;
      G.box(.352*w,.176,.554,.218,y,y+.261,silver);
      G.face(.352*w,.3,.39,y+.162,y+.193,ink);
    }
    pane(G,.711*w,w*.482,.937,1.461,.057,[57,63,58],cream,3);
    G.box(.711*w,.292,w*.51,.514,.861,.967,umber);
    awning(.711*w,.56*w,gh-.401,.737,silver);
    const u=.837*w;
    for(let j=-7;j<=7;j++){
      const y=2.729+j*.054,b=2*Math.sqrt(.409**2-(j*.054)**2);
      G.face(u,.418,b,y-.027,y+.027,j<0?jade:[231,125,39]);
    }
    const rust=[136,78,51];
    grille(G,.609*w,w*.276,.036,.711,.544,14,rust);
    G.box(.609*w,.374,w*.285,.442,.704,.778,rust);
    green(G,.609*w,w*.271,.779,.335,.547,8);
    return;
  }
  if(trim==='a86Stone'){
    const pale=[229,227,217],joint=[191,189,177],stone=[151,143,125];
    upper(pale);base(pale);
    for(let j=1;j<12;j++){
      F.face(j*L/12,.034,.013,gh,top,joint);
      G.face(j*w/12,.034,.013,.013,gh,joint);
    }
    floors(y=>{
      for(let i=1;i<9;i++)F.face(m,.046,L,y+dy*i/9,y+dy*i/9+.013,joint);
      pane(F,m,L*.758,y+.566,dy-1.034,.065,[54,76,81],ink,3);
      F.face(m,.104,L*.74,y+dy-.987,y+dy-.909,ink);
    });
    const x=w*.258;
    pane(G,x,w*.36,.057,2.76,.091,ink,dark);
    for(const a of [.047,.469])G.box(a*w,.211,.278,.369,.021,2.849,stone);
    G.box(x,.242,.485*w,.421,2.853,3.113,stone);
    pane(G,w*.741,.408*w,.54,2.129,.08,blue,ink,3);
    // 淡青反光和細骨架表現玻璃雨簷，無需獨立透明材質。
    G.box(c,.384,w-.104,.712,3.144,3.232,[155,193,195]);
    for(let j=0;j<6;j++)G.face(w*(j+.5)/6,.754,.052,3.098,3.241,steel);
    G.box(w*.749,.314,w*.444,.491,.019,.347,stone);
    green(G,w*.749,w*.435,.35,.947,.542,9);
    return;
  }
  // 成對外推窗。兩側窄窗退一步，深色瓦口與橫向窗台連成三段。
  if(trim==='a86Twin' || trim==='a86Pair'){
    const twin=trim==='a86Twin',brick=[160,91,66],tile=[192,182,165],stone=[155,145,124];
    upper(twin?brick:tile);base(twin?brick:tile);
    floors((y,i)=>{
      if(twin)for(let j=1;j<13;j++)F.face(m,.036,L,y+j*dy/13,y+j*dy/13+.017,[130,70,52]);
      for(const a of [.264,.736]){
        const x=L*a,b=Math.min(L*.395,4.81);
        if(i>0){
          if(twin)pane(F,x,b*.78,y+.743,dy-1.263,.069,dark,cream);
          continue;
        }
        const sill=y+.526,high=y+dy-.552;
        for(const k of [-1,0,1]){
          const u=x+k*.382*b,depth=k?.286:.493,width=b*(k?.226:.531);
          F.box(u,(depth+.052)/2,width,depth-.052,sill,high,twin?cream:tile);
          pane(F,u,width-.028,sill+.13,high-sill-.227,depth+.017,blue,silver,k?1:2);
        }
        F.box(x,.314,b+.146,.526,high+.006,high+.157,[134,53,37]);
        for(let j=0;j<11;j++)F.face(x+b*(j-5)/11,.59,.07,high+.033,high+.176,[197,84,53]);
        F.face(x,.538,b+.073,sill-.082,sill+.048,stone);
      }
    });
    if(twin){
      const x=w*.27;
      G.face(x,.069,.342*w,.03,2.487,ink);
      for(const k of [-1,1])G.box(x+k*.208*w,.241,.318,.421,.022,2.513,stone);
      G.box(x,.281,.49*w,.487,2.518,2.831,[181,169,148]);
      G.box(.746*w,.297,.457*w,.534,.029,1.513,[99,94,84]);
      const rocks=[[154,138,116],[176,169,146],[137,126,108],[124,118,97]];
      for(let j=0;j<5;j++){
        const count=4+j%3,b=w*.447/count;
        for(let k=0;k<count;k++){
          const u=.746*w+(k-(count-1)/2)*b,h=.066+j*.279;
          G.face(u,.579,b-.024,h,h+.257,rocks[(k+3*j)%4]);
          G.face(u,.592,b-.102,h+.218,h+.252,[192,181,156]);
        }
      }
    }else{
      const b=w*.243;
      pane(G,c,b,.034,gh-.323,.067,dark,silver,5);
      grille(G,c,b-.091,.12,gh-.516,.13,9,steel);
      for(let j=1;j<=6;j++)G.face(c,.163,b-.129,j*.464,j*.464+.05,silver);
    }
    return;
  }
  // 便當店。原 food 店格保留左側入口，紅玻璃櫃在原餐檯外側。
  if(trim==='a86Bento'){
    const rust=[137,79,52],gold=[231,179,71], yellow=[245,191,49];
    upper([184,177,166]);
    floors((y,i)=>{
      for(const a of [.274,.726]){
        const x=L*a,b=.401*L;
        pane(F,x,b-.092,y+.453,dy-.901,.067,dark,steel,3);
        F.box(x,.215,b,.368,y+.231,y+.372,rust);
        F.box(x,.208,b-.017,.347,y+dy-.432,y+dy-.341,[112,67,49]);
        grille(F,x,b,y+.376,dy-.811,.37,11,rust);
        F.face(x,.394,b,y+1.44,y+1.506,[174,104,65]);
      }
    });
    for(const y of [gh-1.036,gh-.16])G.face(c,.421,w-.107,y,y+.044,gold);
    // 小塊黑白地磚頂面在地面上方，保留人行道外緣。
    G.box(c,.449,w-.109,.861,.011,.034,ink);
    const step=(w-.127)/14;
    for(let j=0;j<3;j++)for(let i=j%2;i<14;i+=2){
      G.box(c+(i-6.5)*step,.162+.287*j,step-.009,.28,.035,.044,cream);
    }
    const x=w*.341,b=w*.525;
    G.box(x,.501,b,.124,.047,.912,red);
    G.face(x,.578,b-.135,.145,.738,[138,34,28]);
    G.face(x,.59,b-.068,.912,1.504,[75,97,99]);
    G.face(x,.605,b-.094,1.06,1.148,[118,147,146]);
    G.face(x,.609,b-.071,1.476,1.547,red);
    for(let j=0;j<4;j++)G.face(x+b*(j-1.5)*.315,.621,.063,.886,1.514,red);
    for(const a of [.727,.864]){
      const u=w*a;
      G.box(u,.611,.424,.387,.463,.528,yellow);
      for(const k of [-1,1])G.box(u+k*.142,.614,.079,.268,.047,.461,yellow);
    }
    return;
  }
  if(trim==='a86Mail' || trim==='a86Green'){
    const mail=trim==='a86Mail', stone=mail?[164,129,102]:[228,226,216],joint=mail?umber:[187,187,176];
    upper(stone);base(stone);
    for(let j=1;j<12;j++)G.face(w*j/12,.036,.013,.02,gh,joint);
    for(let j=1;j<10;j++)G.face(c,.048,w,gh*j/10,gh*j/10+.016,joint);
    floors((y,i)=>{
      for(let j=1;j<=7;j++)F.face(m,.035,L,y+j*dy/8,y+j*dy/8+.017,joint);
      if(mail){
        for(let j=0;j<8;j++){
          const x=L*((j*7+i*3)%11+.5)/11,lo=y+.039+j*dy/8;
          F.face(x,.047,L/11-.019,lo,lo+dy/8-.065,j%2?[171,116,79]:[137,97,75]);
        }
      }else{
        for(let j=1;j<=12;j++)F.face(j*L/13,.049,.014, y,y+dy,joint);
      }
    });
    const x=w*(mail?.63:.5),b=w*(mail?.45:.64);
    pane(G,x,b,.032,gh-.439,.092,mail?steel:[173,186,181],mail?grey:white,4);
    if(mail){
      for(let j=0;j<4;j++){
        const y=.72+.245*j;
        G.face(.931*w,.107,.499,y,y+.211,silver);
        G.face(.931*w,.121,.36,y+.128,y+.157,dark);
      }
      for(let i=0;i<3;i++)ac(G,w*.216,.107+i*.759,.118);
    }else{
      grille(G,x,b-.1,.156,gh-.786,.14,10,white);
      for(let j=0;j<6;j++)G.face(x,.179,b-.13,.424+j*.407,.465+j*.407,white);
      awning(c,w-.107,gh-.598,.812,[38,132,75]);
      for(let j=0;j<15;j++)G.face(w*(j+.5)/15,.836,.183,gh-.701,gh-.49,[51,149,87]);
    }
    return;
  }
}

function nhLaneB86(F,G,gh,top,bf,trim) {
  if (!trim.startsWith('b86') || Math.min(F.L,G.L)<3 || gh<2.7 || top<gh) return;
  const L=F.L,m=L/2,w=G.L,c=w/2,n=bf-1,dy=n>0?(top-gh)/n:0;
  const white=[238,238,229], steel=[170,179,178], slate=[113,123,122], dark=[46,53,54];
  const pane=[65,93,104], blue=[78,119,151], jade=[38,108,79], brick=[147,71,53], shadow=[38,43,44];
  const base=col=>G.face(c,.027,w,.012,gh,col);
  const upper=col=>{if(n>0) F.face(m,.031,L,gh,top,col);};
  function glass(R,x,b,lo,hi,v,col=pane,frame=white) {
    R.face(x,v,b,lo,hi,frame);
    R.face(x,v+.012,b-.112,lo+.06,hi-.06,col);
    R.face(x,v+.023,.042,lo+.05,hi-.05,frame);
  }
  function air(x,y) {
    F.box(x,.124,.73,.21,y,y+.46,white);
    F.face(x,.24,.51,y+.063,y+.395,slate);
    for(let j=0;j<3;j++) F.face(x,.25,.52,y+.123+.098*j,y+.152+.098*j,steel);
  }
  function steps(x,b,count,rise,color) {
    for(let j=0;j<count;j++) {
      const h=.02+rise*j/count,d=.075+.24*(1-j/count);
      G.box(x,d/2+.012,b,d,h,h+rise/count,color);
      G.face(x,d+.021,b-.02,h+rise/count-.021,h+rise/count,[212,152,119]);
    }
  }
  if(trim==='b86Roast') {
    // 左格有既存燒臘店，右格才畫側門。
    upper([228,226,217]);
    for(let i=0;i<n;i++) {
      const y=gh+i*dy;
      F.face(m,.043,L-.06,y+.035,y+.084,[200,201,192]);
      glass(F,L*.78,.76,y+.34*dy,y+.8*dy,.061,pane,steel);
    }
    for(let j=1;j<5 && n>0;j++) F.face(m,.049,L-.065,gh+.18*j,gh+.18*j+.012,[213,212,204]);
    const x=w*.25,b=w*.47;
    G.face(x,.038,b,0,gh,brick);
    glass(G,x,b*.71,.41,gh-.63,.065,pane,white);
    for(const s of [-1,1]) G.box(x+s*b*.412,.09,.24,.156,.012,gh,white);
    G.box(x,.164,b,.306,gh-.56,gh-.39,jade);
    G.face(x,.33,b,gh-.53,gh-.49,[107,163,129]);
    steps(x,b*.7,3,.424,brick);
    return;
  }
  if(trim==='b86Steps') {
    upper([227,225,217]);
    for(let i=0;i<n;i++) {
      const y=gh+i*dy;
      for(const x of [L*.26,L*.74]) {
        F.box(x,.155,L*.311,.277,y+.18*dy,y+.81*dy,steel);
        glass(F,x,L*.298,y+.21*dy,y+.79*dy,.31,blue);
        F.face(x,.347,L*.3,y+.66*dy,y+.66*dy+.041,white);
      }
      if(i<2)air(L*.48,y+.88);
    }
    // 一樓退縮後，右端沿外牆偏出約 0.107 m，底牆與垂藤都留出退距。
    G.face(c+.085,.027,w-.17,.012,gh,[122,123,112]);
    G.face(w*.59,.041,w*.775,.06,gh-.18,shadow);
    G.face(w*.59,.056,w*.62,1.44,gh-.37,[68,71,64]);
    steps(w*.59,w*.74,9,1.43,brick);
    for(const x of [.205,.975])G.face(w*x,.088,.18,0,gh,[199,190,170]);
    // 只延伸至本面右端，旁邊轉折不另立牆。
    G.box(w*.106,.123,w*.162,.194,.018,1.91,[137,132,122]);
    for(let j=1;j<5;j++) G.face(w*.106,.23,w*.161,j*.37,j*.37+.022,[99,99,92]);
    for(let j=0;j<8;j++) {
      const x=w*(.037+j*.0195),y=1.19+(j*3%5)*.13;
      G.face(x,.25,w*.019,y,2.06-.045*(j%3),j%2?jade:[93,127,62]);
      G.face(x,.26,.107,y+.105,y+.21,[211,107,140]);
    }
    return;
  }
  if(trim==='b86Tower') {
    // 窄轉角面，共用直窗帶和柱，避免逐樓堆窗盒。
    upper([214,216,216]);
    if(n>0) {
      for(const x of [.28*L,.72*L]) {
        F.face(x,.05,.227*L,gh,top-.36,slate);
        F.face(x,.062,.17*L,gh,top-.43,pane);
        F.face(x,.074,.048,gh,top-.43,white);
      }
      for(let j=0;j<n;j++)F.face(m,.085,L-.14,gh+j*dy,gh+(j+.32)*dy,[206,209,206]);
      for(const x of [.166,L-.166])F.box(x,.102,.263,.157,gh,top-.24,white);
      F.box(m,.131,L-.066,.214,top-.24,top,white);
    }
    base([221,218,204]);
    G.face(c,.054,w-.14,.73,1.91,[59,69,56]);
    for(const x of [.19,c,w-.19])G.box(x,.14,.286,.24,.02,2.03,[215,208,187]);
    for(let i=0;i<6;i++) {
      const y=.73+i*.196;
      G.face(c,.083,w-.27,y,y+.047,[127,58,43]);
      for(let j=0;j<7;j++)G.face(w*(.096+j*.126+.049*(i%2)),.092,.121,y+.047,y+.196,[147,72,54]);
    }
    G.face(c,.118,w-.04,1.906,2.03,white);
    // 棕櫚藏於矮牆後，只露出樹梢。
    const x=w*.33;
    G.face(x,.072,.112,2.03,2.76,[124,96,67]);
    for(const side of [-1,1]) for(let j=0;j<5;j++) {
      const y=2.73+.069*j-.026*j*j;
      G.face(x+side*(.074+j*.148),.095,.148,y,y+.127,[66,108,65]);
      G.face(x+side*(.046+j*.092),.112,.092,2.76+j*.078,2.91+j*.078,[94,131,66]);
    }
    return;
  }
  if(trim==='b86Fan') {
    upper([212,212,206]);
    // 店種陳列。臘肉掛架在右側玻璃後、原零售架上方，左側留門。
    const rack=w*.36;
    G.face(rack,.104,w*.47,1.37,1.886,[66,46,37]);
    G.face(rack,.132,w*.49,1.864,1.903,[199,157,78]);
    for(let j=0;j<6;j++) {
      const x=rack+w*(j-2.5)*.073,y=1.412+(j*3%5)*.026;
      G.face(x,.144,.025,1.78,1.875,steel);
      G.face(x,.157,.194,y,1.795,j%2?[141,63,40]:[167,78,38]);
      G.face(x-.038,.17,.043,y+.021,1.774,[226,175,120]);
      G.face(x,.181,.18,1.71,1.751,[244,209,156]);
    }
    // 垂直百葉與右側三折窗，兩翼比中窗淺。
    if(n>0) F.face(L*.814,.054,L*.196,gh+.08,top-.19,slate);
    for(let i=0;i<n;i++) {
      const y=gh+i*dy,lo=y+.21*dy,hi=y+.81*dy;
      for(let j=0;j<3;j++) {
        const x=L*(.16+j*.192),v=j===1?.326:.197;
        F.box(x,v/2+.02,L*.191,v,lo-.076,hi+.08,steel);
        glass(F,x,L*.184,lo,hi,v+.035,pane,white);
      }
      F.face(L*.814,.077,L*.165,lo,hi,dark);
      for(let j=0;j<4;j++)F.face(L*.814,.09,L*.167,lo+.13+j*.153,lo+.186+j*.153,steel);
      if(i<2) air(L*.814,lo+.834);
    }
    if(n>0) {
      const x=.352*L,y=gh+.295*dy;
      F.face(x,.397,1.85,y,y+.035,white);
      for(let j=0;j<7;j++) {
        const t=(j+.5)/7,dx=.91*Math.sqrt(1-t*t);
        for(const sign of [-1,1]) {
          F.face(x+sign*dx,.407,.063+j*.012,y+j*.13,y+(j+1)*.13,white);
          F.face(x+sign*.54*t,.418,j ? .102 : .074,y+j*.106,y+(j+1)*.106,white);
        }
      }
      F.face(x,.431,.041,y,y+.91,white);
    }
    return;
  }
  if(trim==='b86Beef') {
    upper([217,218,209]);
    for(let i=0;i<n;i++) {
      const y=gh+i*dy,lo=y+.22*dy,hi=y+.82*dy;
      glass(F,m,L-.44,lo,hi,.069,pane,steel);
      for(let j=1;j<10;j++) F.face(.15+(L-.3)*j/10,.193,.03,lo,hi,white);
      for(const t of [.04,.48,.95]) F.face(m,.206,L-.27,lo+t*(hi-lo),lo+t*(hi-lo)+.037,white);
      if(i===0) F.box(m,.19,L-.13,.341,hi+.01,hi+.114,jade);
    }
    // 留中央給正式橫招，只包兩端黃黑邊。木桌與冰箱位於既有餐食櫃前。
    for(const x of [.143,L-.143]) {
      F.face(x,.449,.194,gh-1.004,gh-.124,[244,188,44]);
      F.face(x,.461,.047,gh-1.004,gh-.124,[47,42,32]);
    }
    const x=w*.33;
    G.box(x,.338,.595,.27,.03,1.77,white);
    G.face(x,.483,.566,1.266,1.303,slate);
    G.face(x+.2,.495,.045,.891,1.209,steel);
    for(const t of [.038,.101,.164]) G.face(x,.488,.465,.065+t,.087+t,slate);
    G.box(w*.594,.433,w*.271,.113,.78,.866,[156,96,53]);
    for(const t of [.49,.697]) G.face(w*t,.476,.057,.03,.78,[92,58,38]);
    return;
  }
  if(trim==='b86Terrace') {
    upper([231,229,218]);
    for(let i=0;i<n;i++) {
      const y=gh+i*dy;
      F.face(m,.056,L-.04,y+.015,y+.108,steel);
      for(const t of [.19,.51,.83]) {
        const x=t*L;
        glass(F,x,L*.21,y+.19*dy,y+.827*dy,.078,pane,steel);
        if(t===.19)for(let j=-3;j<=3;j++)F.face(x+j*.026*L,.154,.039,y+.19*dy,y+.827*dy,slate);
      }
      if(i<3)air(L*(i%2 ? .365 : .661),y+.88);
    }
    // 在臨文德路的左端用九段相接的欄杆和花槽表現弧度。
    if(n>0)for(let j=0;j<9;j++) {
      const x=L*(.665+(j+.5)*.036),d=.15+.247*Math.sin((j+.5)*Math.PI/9);
      F.box(x,d/2+.023,L*.0359,d,gh+.016,gh+.348,white);
      F.face(x,d+.04,L*.036,gh+.348,gh+.45+.04*(j%3),jade);
      F.face(x,d+.053,.047,gh+.35,gh+1.16,dark);
      for(const y of [.53,1.12])F.face(x,d+.067,L*.036,gh+y,gh+y+.045,dark);
    }
    // 既有便利店在左半格。右邊為退進騎樓內的設備區。
    const x=w*.252;
    G.face(x,.034,w*.488,.02,gh,[206,205,194]);
    G.face(x,.063,3.54,.06,2.77,shadow);
    for(let i=0;i<3;i++) {
      const y=.135+.86*i;
      G.face(x,.078,3.34,y,y+.78,white);
      for(const s of [-1,1])G.face(x+s*.83,.088,1.16,y+.072,y+.692,slate);
      G.face(x,.169,3.68,y+.78,y+.853,steel);
    }
    for(let j=-9;j<=9;j++)G.face(x+j*.198,.158,.025,.07,2.76,steel);
    for(let j=0;j<6;j++)G.face(x,.181,3.66,.27+.426*j,.302+.426*j,steel);
    for(const s of [-1,1])G.box(x+s*1.88,.127,.094,.209,.035,2.81,slate);
    return;
  }
  if(trim==='b86Duct') {
    upper([200,200,192]);
    base([178,179,171]);
    const door=w*.792,x=w*.586,hi=gh-.418;
    G.face(x,.053,door,.038,hi,[43,115,120]);
    for(let j=0;j<17;j++) {
      const y=.08+j*(hi-.15)/17;
      G.face(x,.066,door-.04,y,y+.03,[78,142,141]);
    }
    G.box(x,.083,.266,.113,.018,hi,[47,79,82]);
    for(const t of [-.086,0,.086])G.face(x+t,.155,.019,.07,hi,steel);
    G.face(x,.177,.342,1.367,1.839,[188,38,26]);
    const gold=[245,196,86];
    for(const [dx,u,y,v] of [[-.06,.126,1.766,.022],[-.06,.107,1.625,.091],[-.06,.14,1.449,.142],[.09,.05,1.738,.032],[.09,.073,1.658,.029],[.1,.02,1.478,.18]])G.face(x+dx,.19,u,y,y+v,gold);
    G.face(w*.088,.052,w*.168,.02,gh,[198,112,65]);
    G.box(w*.085,.121,.278,.205,.036,gh,steel);
    G.face(w*.099,.234,.056,.04,gh,white);
    for(let j=0;j<3;j++)G.face(w*.085,.247,.31,.56+1.14*j,.615+1.14*j,slate);
    G.box(x,.151,door,.277,hi,hi+.123,slate);
    for(let i=0;i<12;i++) {
      const a=x-door/2+(i+.5)*door/12;
      G.face(a,.307,door/12-.011,hi-.038*(i%4),hi+.103,i%5===0?[141,90,63]:steel);
    }
    return;
  }
  if(trim==='b86Capsule') {
    // 全佳原店在F0，F1不重造店名。黑柱、玻璃與轉角色帶延續至側面。
    upper([211,197,176]);
    if(n>0) {
      for(const t of [.18,.5,.82])glass(F,t*L,L*.284,gh+.41,top-.59,.066,pane,steel);
      for(let i=0;i<n;i++) {
        const y=gh+i*dy;
        F.face(m,.109,L-.09,y+.72*dy,y+dy,[211,197,176]);
        if(i<2) F.box(m,.139,L-.078,.22,y+.015,y+.225,white);
        else F.face(m,.249,L-.078,y+.015,y+.225,white);
        F.face(m,.158,L-.105,y+.225,y+.86,[229,223,207]);
        F.face(m,.263,L-.076,y+.86,y+.958,white);
      }
      for(const t of [.59,.66])air(L*t,gh+1);
      for(let j=0;j<8;j++)F.face(L*.625+(j-3.5)*.23,.279,.026,gh+.95,gh+1.57,steel);
      for(const t of [.94,1.55])F.face(L*.625,.292,1.83,gh+t,gh+t+.036,white);
    }
    base([45,51,53]);
    const h=gh-.84;
    for(let i=0;i<4;i++) {
      const x=w*(i+.5)/4;
      glass(G,x,w*.25-.29,.168,h-.07,.049,[69,95,102],dark);
      G.face(x,.081,w*.25-.42,h-.43,h-.315,[225,233,223]);
    }
    G.box(c,.103,w-.06,.154,h,gh-.07,white);
    G.face(c,.192,w-.064,h+.443,gh-.09,[46,137,92]);
    G.face(c,.194,w-.064,h+.02,h+.187,[45,100,158]);
    // 五台機器各有透明罩、彩球、投幣器與下方取物口。
    const pink=[225,116,150];
    for(let j=0;j<5;j++) {
      const x=.564+j*.553;
      G.box(x,.162,.524,.194,.055,1.395,pink);
      G.face(x,.27,.437,.67,1.314,[185,207,213]);
      for(let i=0;i<3;i++) {
        const y=.7+.117*((i+j)%2);
        G.face(x+(i-1)*.134,.282,.115,y,y+.122,[white,[246,179,64],[104,142,175]][(j+i)%3]);
      }
      G.face(x-.121,.297,.042,.897,1.257,white);
      G.face(x,.276,.173,.424,.589,steel);
      G.face(x,.286,.085,.506,.539,dark);
      G.face(x,.278,.281,.133,.33,shadow);
    }
    G.box(3.93,.179,.762,.275,.053,.657,[45,91,151]);
    G.face(3.93,.331,.782,.6,.676,[86,135,176]);
    return;
  }
  if(trim==='b86Drain') {
    upper([225,224,216]);
    if(n>0) {
      F.face(L*.816,.064,L*.229,gh+.29,top-.21,slate);
      for(let i=0;i<n;i++) {
        const y=gh+i*dy;
        glass(F,L*.816,L*.196,y+.48,y+.78*dy,.083,pane,steel);
        F.face(m,.046,L-.07,y+.028,y+.087,[192,195,183]);
        for(let j=0;j<3;j++) F.face(L*.816,.132,L*.206,y+.69+.534*j,y+.714+.534*j,steel);
        if(i<3)air(.593*L,y+.68);
        for(let j=0;j<4;j++) {
          const x=L*(.072+j*.063),b=(j*7+i*3)%5;
          F.face(x,.056,.082+.052*b,y+.12,y+.38+b*.286,[181+b*5,188+b*5,163+b*7]);
        }
      }
      for(let j=-4;j<=4;j++)F.face(L*.816+j*.021*L,.142,.032,gh+.31,top-.225,steel);
      for(const dx of [-.202,0,.14])F.box(.47*L+dx,.093,dx===0 ? .113 : .077,.109,gh,top-.105,steel);
      for(let i=0;i<n;i++)F.face(.47*L,.159,.586,gh+i*dy+.28,gh+i*dy+.332,slate);
    }
    base([175,193,170]);
    for(let j=0;j<21;j++)G.face((j+.5)*w/21,.05,.047,.08,gh-.13,[133,158,138]);
    G.box(c,.092,w-.025,.124,gh-.161,gh-.046,[106,144,126]);
    for(let j=0;j<17;j++) {
      const x=w*(.029+j*.029),y=1.08+((j*5)%9)*.17;
      G.face(x,.082,w*.028,.06,y,j%2?[66,112,71]:[101,132,72]);
      G.face(x,.098,w*.018,y-.32,y+.072,[91,143,70]);
    }
    G.face(w*.67,.121,.468,1.3,1.84,[225,196,98]);
    G.face(w*.67,.134,.365,1.54,1.589,dark);
    G.face(w*.67,.14,.049,1.62,1.774,dark);
    return;
  }
}

function nhLaneC86(F,G,gh,top,bf,trim) {
  if (!trim.startsWith('c86') || top<gh || gh<3 || Math.min(F.L,G.L)<3.4) return;
  const L=F.L,M=L/2,W=G.L,C=W/2,n=bf-1,dy=n>0?(top-gh)/n:0;
  const white=[237,236,226], iron=[162,175,175], ink=[38,48,52], glass=[64,89,97];
  const jade=[40,107,75], sand=[205,193,171], cream=[224,218,202], slate=[108,121,126];
  const lower=col=>G.face(C,.018,W-.018,.015,gh,col);
  const upper=col=>{if(n>0)F.face(M,.026,L-.018,gh,top,col)};
  function pane(R,x,s,a,b,d,col=glass,edge=white) {
    R.face(x,d,s,a,b,edge);
    R.face(x,d+.017,s-.14,a+.075,b-.075,col);
    R.face(x,d+.029,.055,a+.06,b-.06,edge);
  }
  function ac(x,a) {
    F.box(x,.148,.71,.25,a,a+.48,cream);
    F.face(x,.287,.53,a+.07,a+.41,slate);
    for(let j=1;j<=3;j++) F.face(x,.301,.54,a+.06+j*.085,a+.08+j*.085,iron);
  }
  function shutter(x,s,a,b,col) {
    G.face(x,.051,s,a,b,col);
    for(let j=1;j<13;j++) {
      const y=a+j*(b-a)/13;
      G.face(x,.065,s-.02,y,y+.023,ink);
    }
  }
  // 由右往左排。窗籠縱條僅細畫低層。
  function bars(x,s,a,b,d,col,count) {
    for(let j=0;j<count;j++) F.face(x+s*((j+.5)/count-.5),d,.043,a,b,col);
    for(const y of [a,b-.055]) F.face(x,d+.013,s,y,y+.055,col);
  }
  if(trim==='c86GreenGate') {
    const red=[160,73,54], brick=[160,94,71];
    upper(brick); lower(brick);
    for(let i=0;i<n;i++) {
      const a=gh+i*dy;
      F.face(M,.048,L-.05,a+.02,a+.095,[210,162,132]);
      for(const x of [L*.26,L*.75]) {
        pane(F,x,4.18,a+.65,a+2.55,.078,glass,jade);
        bars(x,4.13,a+.66,a+2.53,.203,jade,i<2?9:4);
        F.face(x-2.39,.067,.49,a+.76,a+1.35,ink);
        F.face(x-2.39,.086,.41,a+.81,a+1.30,iron);
      }
    }
    for(let j=0;j<4;j++) shutter((j+.5)*W/4,W/4-.12,.055,gh-.64,j%2?red:jade);
    G.box(C,.22,W-.14,.408,gh-.62,gh-.46,jade);
    G.face(C,.435,W-.16,gh-.62,gh-.56,[96,153,110]);
    for(let j=1;j<4;j++) G.face(j*W/4,.088,.115,.04,gh-.64,slate);
    return;
  }
  if(trim==='c86Bamboo') {
    // 右半木桌，左半留給既有店格系統。只把觀察到的兩層畫成木質店面。
    const wood=[92,62,44], reed=[189,152,99], beam=[57,40,33];
    upper([136,115,101]); lower(wood);
    for(let i=1;i<n;i++) {
      const a=gh+i*dy;
      F.face(M,.048,L-.08,a+.06,a+.15,sand);
      for(let j=0;j<3;j++) pane(F,L*(j+.5)/3,3.15,a+.81,a+2.47,.08,glass,beam);
    }
    if(n>0) {
      F.face(M,.054,L-.04,gh,gh+dy,wood);
      for(let j=1;j<14;j++) F.face(M,.066,L-.07,gh+j*dy/14,gh+j*dy/14+.027,beam);
      for(const x of [L*.27,L*.74]) {
        pane(F,x,L*.42,gh+.41,gh+2.67,.09,ink,beam);
        F.face(x,.13,L*.405,gh+1.25,gh+2.59,reed);
        for(let j=0;j<9;j++) F.face(x,.142,L*.404,gh+1.29+j*.145,gh+1.315+j*.145,[132,99,63]);
        for(const side of [-1,1]) F.face(x+side*2.12,.158,.036,gh+1.25,gh+2.59,beam);
      }
      F.box(M,.205,L-.18,.39,gh+dy-.325,gh+dy-.14,slate);
      for(let j=0;j<24;j++) F.face(L*(j+.5)/24,.415,.098,gh+dy-.33,gh+dy-.155,iron);
    }
    const x=W*.249;
    for(let j=1;j<=14;j++) G.face(x,.038,W*.493,j*.234,j*.234+.022,beam);
    pane(G,x,W*.403,.38,gh-.64,.062,glass,beam);
    for(const side of [-1,1]) G.face(x+side*1.49,.105,.078,.42,gh-.65,wood);
    G.box(x,.235,4.87,.41,.867,.952,[159,102,64]);
    for(const k of [-1,1]) G.face(x+1.96*k,.304,.154,.04,.875,beam);
    G.face(.38,.107,.50,.46,gh-.33,beam);
    for(let j=0;j<5;j++) {
      const y=.85+j*.418;
      G.face(.38,.124,.228,y,y+.05,white);
      G.face(.38+(j%2?.052:-.04),.134,.054,y-.07,y+.135,white);
    }
    return;
  }
  if(trim==='c86Rice') {
    // 左側山牆留白。肉羹店文字在轉角 F0，這面只做側招色塊。
    upper([217,209,190]); lower(cream);
    for(let i=0;i<n;i++) {
      const a=gh+i*dy;
      F.face(M,.044,L-.08,a+.01,a+.077,sand);
      if(i<3) {
        F.box(3.26,.128,1.26,.23,a+.58,a+2.56,cream);
        pane(F,3.26,1.13,a+.68,a+2.46,.255);
      }
      pane(F,1.27,2.25,a+.51,a+2.54,.09);
      bars(1.27,2.24,a+.54,a+2.51,.33,iron,i<3?8:4);
      F.box(1.27,.177,2.34,.34,a+.41,a+.56,white);
      if(i===1||i===3) ac(4.52,a+.56);
    }
    shutter(W*.74,W*.46,.04,gh-.59,[61,106,148]);
    G.box(W*.315,.216,W*.605,.38,gh-.54,gh-.395,slate);
    G.face(W-.35,.145,.46,1.2,gh-.08,[241,195,56]);
    for(let j=0;j<4;j++) G.face(W-.35,.158,.242,1.4+j*.49,1.63+j*.49,[174,50,37]);
    return;
  }
  if(trim==='c86Arc') {
    // F 寬15m，G 的右端因騎樓縮短3.2m。左半保留酥餅店格。
    upper([185,172,152]); lower(white);
    for(let i=0;i<n;i++) {
      const a=gh+i*dy;
      F.face(M,.052,L-.06,a+.08,a+.171,sand);
      for(let j=0;j<3;j++) {
        const x=L*(j+.5)/3;
        if(i<2 && j===1-i) {
          for(let t=-3;t<=3;t++) {
            const u=x+t*.48,d=.214+.205*Math.cos(t*.465);
            F.face(u,d,.49,a+.54,a+2.48,[66+3*t,91+3*t,98+3*t]);
            F.face(u,d+.013,.049,a+.54,a+2.48,cream);
            for(const y of [a+.48,a+2.45]) F.face(u,d+.024,.492,y,y+.119,white);
          }
        } else if(i<2 && j<2) {
          F.box(x,.172,3.51,.305,a+.42,a+2.55,cream);
          pane(F,x,3.29,a+.55,a+2.41,.34);
        } else pane(F,x,3.12,a+.66,a+2.4,.08,glass,cream);
      }
      if(i<4) ac(i%2?9.74:4.83,a+.53);
    }
    const x=W*.25;
    G.box(x,.206,W*.474,.371,gh-.85,gh-.706,slate);
    G.face(x,.102,W*.441,gh-1.85,gh-.876,jade);
    G.face(x,.117,W*.421,gh-1.76,gh-.97,white);
    for(let j=-3;j<=3;j++) G.face(x+j*.605,.131,.407,gh-1.53,gh-1.28,jade);
    return;
  }
  if(trim==='c86Mart') {
    upper([155,170,176]); lower(iron);
    for(let i=0;i<n;i++) {
      const a=gh+i*dy;
      pane(F,M,L-.49,a+.71,a+2.46,.09,i===1?[139,190,203]:glass);
      F.face(M,.053,L-.08,a+.03,a+.134,white);
      if(i===0) { ac(1.24,a+.1); ac(3.89,a+.1); continue; }
      bars(1.32,2.12,a+.73,a+2.43,.192,iron,5);
      if(i===1) F.box(3.74,.155,2.31,.273,a+.39,a+.65,[170,209,219]);
      else for(let j=0;j<8;j++) {
        const d=.25+.119*Math.sin(j*.826);
        F.face(2.53+j*.344,d,.352,a+.4,a+1.08,white);
        F.face(2.53+j*.344,d+.012,.352,a+1.08,a+1.16,iron);
      }
    }
    // 商店格已經提供玻璃門及店招。細帶位於招牌下方。
    [[222,126,40],jade,[183,57,52]].forEach((col,j)=>{
      const y=gh-1.165-.088*j;
      G.face(C,.194,W-.22,y,y+.077,col);
    });
    return;
  }
  if(trim==='c86Gallery'||trim==='c86Office') {
    const hall=trim==='c86Gallery',green=[67,123,113],clad=[225,227,222],gold=[184,147,78];
    upper(clad); lower([42,48,49]);
    for(let i=0;i<n;i++) {
      const a=gh+i*dy;
      F.face(M,.062,L-.065,a+.62,a+2.49,green);
      F.face(M,.088,L-.072,a+.57,a+.68,slate);
      F.face(M,.091,L-.072,a+2.44,a+2.54,iron);
      F.face(M,.046,L-.055,a+.1,a+.144,iron);
    }
    for(let j=1;j<9;j++) F.face(j*L/9,.109,.065,gh,top,clad);
    if(hall) {
      F.face(L-1.81,.134,2.68,gh,top,[74,144,137]);
      for(const j of [-1,0,1]) F.face(L-1.81+j*1.33,.154,.092,gh,top,iron);
      for(let i=1;i<n;i++) F.face(L-1.81,.171,2.65,gh+i*dy,gh+i*dy+.077,iron);
      G.box(W-2.5,.222,4.55,.405,gh-.68,gh-.558,[159,199,197]);
      G.face(W-2.5,.435,4.59,gh-.684,gh-.62,white);
    }
    const door=hall?W*.214:W*.812;
    G.face(C,.036,W-.19,.22,gh-.42,[33,42,45]);
    for(let j=0;j<5;j++) pane(G,(j+.5)*W/5,W/5-.163,.34,gh-.56,.058,green,ink);
    if(hall) pane(G,door,3.48,.055,gh-.25,.146,[38,66,65],gold);
    for(const k of [-1,1]) {
      const x=door+k*2.077;
      G.box(x,.203,.421,.333,.03,gh,cream);
      G.face(x,.383,.29,.035,gh,white);
      G.face(x+.034,.396,.112,.035,gh,[252,251,248]);
    }
    if(!hall) {
      // 折線不鏽鋼。逐段錯開亮面和背光面，收在黑色基座內。
      const x=W-1.37;
      G.box(x,.193,2.22,.36,.015,.211,ink);
      for(let j=0;j<18;j++) {
        const a=.21+j*.131, u=x+.65-Math.abs((j%12)-6)*.21;
        G.face(u,.386,.39,a,a+.131,iron);
        G.face(u+.127,.402,.105,a,a+.131,j%12<6?white:slate);
      }
    }
    return;
  }
  if(trim==='c86Stone'||trim==='c86Market'||trim==='c86MarketEnd') {
    const stair=trim==='c86Stone', end=trim==='c86MarketEnd';
    const stone=stair?[207,203,189]:[203,202,193];
    upper(stone); lower(stone);
    for(let i=0;i<n;i++) {
      const a=gh+i*dy;
      F.face(M,.056,L-.64,a+.16,a+dy-.21,ink);
      F.face(M,.071,L-.98,a+.69,a+dy-.47,glass);
      F.face(M,.089,.07,a+.71,a+dy-.46,iron);
      F.face(M,.164,L-.61,a+.15,a+.86,stone);
      F.face(M,.174,L-.63,a+.86,a+.948,white);
      if(stair) for(const side of [-1,1]) ac(M+side*1.31,a+1.12);
    }
    for(const k of [-1,1]) F.box(M+k*(M-.19),.108,.29,.192,gh,top,white);
    if(stair||end) {
      if(stair) {
        G.face(C,.055,W-1,.265,gh-.431,[32,37,37]);
        for(let i=0;i<11;i++) G.face(.78+(W-1.56)*i/10,.074,.063,.4,gh-.46,slate);
        for(let j=0;j<3;j++) G.box(C,.236-.061*j,W-1.22,.391-.122*j,.02+j*.129,.149+j*.129,iron);
      } else {
        pane(G,C,W-1.14,.18,gh-1.13,.067,glass,ink);
        // 左鄰 B3319 的橘招延續到這一跨，不再加第二個店名。
        G.box(C,.20,W-.13,.385,gh-1.04,gh-.08,[226,115,36]);
        G.face(C,.408,W-.17,gh-.208,gh-.151,white);
        G.face(C,.411,W-.17,gh-.985,gh-.937,white);
      }
      for(const k of [-1,1]) {
        const x=C+k*(C-.32), h=stair?gh:gh-1.06;
        G.face(x,.094,.53,.024,h,sand);
        for(let i=0;i<5;i++) {
          const y=.18+i*(h-.35)/5;
          for(let j=-2;j<=2;j++) {
            const a=y+.083*(2-Math.abs(j));
            G.face(x+.099*j,.111,.097,a,a+.089,cream);
          }
        }
      }
    } else {
      for(const x of [.52,W-.52]) {
        G.box(x,.22,.8,.372,.015,.27,slate);
        G.box(x,.221,.85,.387,.27,.59,[53,107,54]);
        G.face(x,.428,.813,.51,.585,[87,132,72]);
      }
    }
    return;
  }
  if (trim!=='c86BlueMail') return;
  // 文德路22巷27弄，B4477-F0 的 3.6 公尺短面。轉角另一面的招牌保持原狀。
  const w=G.L;
  if (w<3.4 || gh<3 || top<gh) return;
  const metal=[169,177,179], rim=[208,214,209], dark=[51,62,68], blue=[55,105,146];
  const rust=[132,74,46], umber=[85,56,43], wall=[178,175,167];
  const split=1.27, left=w-.095, width=left-split, center=(split+left)/2;
  const lintel=gh-.75, bar=lintel-.42;
  G.face(w/2,.023,w-.02,.01,gh,wall);
  // 藍色捲片、下緣的金屬壓條、兩側導槽。
  G.face(center,.042,width,.025,bar,dark);
  G.face(center,.06,width-.12,.075,bar-.045,blue);
  const pitch=(bar-.145)/16;
  for (let i=1;i<16;i++) {
    const y=.08+i*pitch;
    G.face(center,.074,width-.12,y,y+.016,[87,140,179]);
  }
  for (const u of [split+.037,left-.037]) G.face(u,.088,.074,.028,bar,metal);
  G.face(center,.093,width-.084,.03,.099,[90,108,117]);
  // 橫向氣窗和直鐵條，鏽蝕顏色沿薄簷下緣分段。
  G.face(center,.048,width,bar,lintel,dark);
  for (let i=1;i<11;i++) G.face(split+i*width/11,.078,.034,bar+.025,lintel-.02,metal);
  for (const y of [bar,lintel-.048]) G.face(center,.09,width,y,y+.048,metal);
  G.box(w/2,.175,w-.1,.31,lintel,lintel+.105,umber);
  G.face(w/2,.342,w-.10,lintel+.02,lintel+.107,rust);
  for(const [t,len] of [[.17,.11],[.39,.20],[.83,.07]])
    G.face(w*t,.351,w*len,lintel+.015,lintel+.056,[177,99,56]);
  // 銀灰門和右側窄信箱架。保留門扇的通行寬度。
  const door=.835, dw=.79;
  G.face(door,.046,dw,.02,lintel,dark);
  G.face(door,.064,dw-.076,.062,bar,metal);
  G.face(door,.082,dw-.15,.16,bar-.105,[139,151,156]);
  G.face(door+.236,.106,.041,.83,1.22,rim);
  for (let j=-2;j<=2;j++) G.face(door+.127*j,.085,.032,bar,lintel-.04,metal);
  G.face(door,.098,dw,bar,bar+.05,rim);
  const mailCount=Math.min(5,Math.max(2,bf)), x=.247;
  G.box(x,.086,.319,.114,.71,.75+mailCount*.194,dark);
  for (let i=0;i<mailCount;i++) {
    const y=.734+.194*i;
    G.face(x,.155,.291,y,y+.174,i%2?metal:rim);
    G.face(x,.165,.213,y+.106,y+.13,dark);
  }
}

function nhLegacy(F,G,gh,top,bf,trim) {
  const L=F.L,w=G.L,m=L/2,c=w/2,n=bf-1;
  if (Math.min(L,w)<4 || gh<3 || n<1 || top-gh<2.6*n) return;
  const dy=(top-gh)/n;
  const ivory=[233,230,214],chalk=[219,217,206],silver=[187,196,191],steel=[140,154,154];
  const charcoal=[47,55,56],ink=[30,36,39],blue=[51,78,89],sky=[107,148,158],teal=[49,93,87];
  const red=[171,53,42],clay=[156,72,52],brown=[109,62,44],green=[33,113,76],jade=[63,110,79];
  const orange=[223,112,45],lemon=[231,184,85],rust=[140,65,49],indigo=[40,86,155];
  const upper=color=>F.face(m,.023,L,gh,top,color);
  const base=color=>G.face(c,.021,w,.012,gh,color);
  function windowRow(R,x,b,lo,hi,d,color,frame,k) {
    R.face(x,d,b,lo,hi,frame);
    R.face(x,d+.013,b-.131,lo+.08,hi-.078,color);
    R.face(x,d+.024,b-.143,hi-.398,hi-.09,color===blue?sky:[85,115,118]);
    for(let j=1;j<k;j++)R.face(x+b*(j/k-.5),d+.038,.056,lo+.062,hi-.066,frame);
    R.face(x,d+.05,b-.071,hi-.445,hi-.39,frame);
  }
  function rail(x,b,y,h,d,k,color) {
    for(let j=0;j<k;j++)F.face(x+b*((j+.5)/k-.5),d,.033,y,y+h,color);
    for(const f of [.05,.85])F.face(x,d+.013,b,y+h*f,y+h*f+.054,color);
  }
  function pot(x,b,y) {
    G.box(x,.39,b,.435,y,y+.312,[144,83,56]);
    G.face(x,.62,b+.055,y+.258,y+.322,[186,119,76]);
    for(let j=-2;j<=2;j++){
      const a=x+j*b*.201,t=y+.68+(2-Math.abs(j))*.123;
      G.face(a,.505,b*.2,y+.32,t,j%2?jade:[43,81,52]);
      G.face(a+.042,.521,b*.153,t-.121,t+.061,[97,141,65]);
    }
  }

  if (trim==='l86Coffee') {
    // B789。騎樓背牆用 G，綠簷沿著街側 F，中央保留走道和舊柱。
    upper(ivory);base(chalk);
    const x=L*.71,b=L*.519;
    F.face(L*.213,.037,.426*L,gh,top,[161,161,154]);
    for(let i=0;i<n;i++){
      const y=gh+i*dy;
      for(let j=1;j<=5;j++)F.face(.213*L,.048,.426*L,y+dy*j/6,y+dy*j/6+.017,steel);
      for(const q of [.094,.281])windowRow(F,L*q,L*.111,y+.705,y+dy-.412,.069,blue,charcoal,2);
      const u=.222*L;
      F.box(u,.199,.895,.324,y+.291,y+.846,chalk);
      F.face(u,.374,.583,y+.341,y+.788,steel);
      for(let j=0;j<4;j++)F.face(u,.388,.547,y+.38+.096*j,y+.407+.096*j,ivory);
      windowRow(F,x,b-.254,y+.331,y+dy-.285,.081,blue,steel,5);
      rail(x,b-.188,y+.622,dy-1.119,.214,i<2?16:9,silver);
      F.box(x,.217,b,.349,y+.085,y+.432,clay);
      // 兩跨磚拱的弧邊沿同一楕圓取樣，保留拱下玻璃與鐵欄。
      for(const a of [-.247,.247]){
        const mid=x+a*b, step=b*.465/11;
        for(let j=-5;j<=5;j++){
          const h=y+.413+.472*Math.sqrt(1-(j/5.15)**2);
          F.face(mid+j*step,.414,step,h-.107,h+.093,clay);
          if(i===0)F.face(mid+j*step,.428,step,h+.043,h+.084,[203,123,90]);
        }
      }
      for(const a of [-.478,0,.478])F.face(x+a*b,.409,.122,y+.379,y+.698,clay);
    }
    G.face(c,.051,w-.161,.135,gh-.413,ivory);
    G.face(c,.068,w-.211,.229,1.033,orange);
    G.face(.227*w,.062,.422*w,1.033,gh-.487,orange);
    // 無字橘白圖案，杯把在杯身後。
    G.face(.159*w,.083,.617,1.629,2.265,ivory);
    G.face(.159*w,.094,.405,1.738,2.15,orange);
    G.face(.227*w,.108,1.14,1.374,2.377,ivory);
    G.face(.227*w,.125,.985,2.186,2.315,brown);
    G.face(.227*w,.139,1.473,1.288,1.373,ivory);
    F.box(m,.354,L-.162,.669,gh-.52,gh-.286,green);
    F.face(m,.706,L-.19,gh-.495,gh-.447,[113,174,124]);
    return;
  }
  const appliance=trim==='l86Appliance';
  if (appliance || trim==='l86Display') {
    upper([224,220,210]);base(chalk);
    for(let j=1;j<12;j++)F.face(L*j/12,.036,.014,gh,top,[188,182,169]);
    for(let i=0;i<n;i++){
      const y=gh+i*dy;
      for(let j=1;j<6;j++)F.face(m,.048,L,y+dy*j/6,y+dy*j/6+.018,[192,186,173]);
      F.face(m,.064,L,y+.137,y+.267,[176,81,67]);
      F.box(m,.171,L*.837,.266,y+.596,y+dy-.321,silver);
      windowRow(F,m,L*.81,y+.736,y+dy-.403,.321,blue,ivory,5);
      F.face(m,.385,L*.794,y+.812,y+1.132,teal);
      // 扇形欄杆，下端合攏，上端沿圓弧展開。
      F.face(m,.406,.841*L,y+.429,y+.51,charcoal);
      for(let k=-1;k<=1;k++){
        const x=m+k*.271*L,b=L*.25;
        for(let j=-4;j<=4;j++){
          const a=j/4,h=.339+.391*Math.sqrt(1-a*a);
          F.face(x+a*b*.47,.422,b*.114,y+.51+h-.094,y+.51+h+.025,steel);
          if(i<2&&j%2===0){
            for(let s=0;s<4;s++){
              const z=y+.506+s*h/4;
              F.face(x+a*b*.47*(.21+.222*s),.439,.063+.047*Math.abs(a),z,z+h/4,charcoal);
            }
          }
        }
      }
    }
    if(!appliance){
      const high=gh-.363;
      windowRow(G,c,w-.217,.091,high,.064,blue,silver,5);
      G.box(c,.167,w-.32,.244,.043,.238,steel);
      for(const f of [.287,.682]){
        const x=w*f;
        G.box(x,.268,w*.313,.282,.241,.487,ivory);
        G.face(x,.312,w*.247,.492,1.453,charcoal);
        G.face(x,.326,w*.231,.561,1.385,[86,123,141]);
        G.face(x+.344,.341,.095,.586,1.346,[124,164,172]);
      }
      G.face(c,.155,w-.369,high-.217,high-.136,ivory);
    }
    return;
  }
  // 泰式餐館保留店格，隔壁灰捲門不掛招牌。
  const restaurant=trim==='l86Thai';
  if(restaurant || trim==='l86Shutter'){
    upper(chalk);base([182,177,157]);
    for(let i=0;i<n;i++){
      const y=gh+i*dy;
      windowRow(F,m,L-.126,y+.795,y+dy-.297,.061,blue,ink,5);
      F.face(m,.125,L-.067,y+.712,y+.808,charcoal);
      F.face(m,.139,L-.054,y+dy-.309,y+dy-.242,ink);
      if(restaurant){
        F.face(m,.136,L-.066,y+.073,y+.691,clay);
        for(let j=1;j<4;j++)F.face(m,.148,L-.082,y+.073+.152*j,y+.086+.152*j,brown);
        for(let j=0;j<10;j++){
          const u=L*(j+.5)/10;
          F.face(u,.16,.019,y+.09,y+.227,brown);
          F.face(u+.104,.16,.019,y+.238,y+.382,brown);
        }
      }
    }
    if(restaurant){
      // 原店格在 G 前面，門框不覆蓋玻璃和招牌。
      for(const a of [.015,.985])G.box(w*a,.13,.106,.189,.037,gh-1.076,ink);
      G.face(c,.131,w-.179,gh-1.182,gh-1.123,ink);
    }else{
      G.face(c,.051,w-.204,.048,gh-.388,[142,145,142]);
      for(let j=1;j<23;j++){
        const y=.053+(gh-.492)*j/23;
        G.face(c,.067,w-.285,y,y+.024,[104,108,106]);
        G.face(c,.081,w-.285,y+.027,y+.042,silver);
      }
      for(const a of [.034,.966])G.box(w*a,.095,.105,.126,.021,gh-.301,charcoal);
      G.box(c,.158,w-.081,.238,gh-.423,gh-.114,steel);
      G.face(c,.095,w-.313,.039,.129,ink);
    }
    return;
  }
  const fashion=trim==='l86Fashion';
  if(fashion || trim==='l86Rack'){
    upper([198,185,159]);base([159,151,133]);
    for(let i=0;i<n;i++){
      const y=gh+i*dy;
      windowRow(F,m,L-.545,y+.498,y+dy-.463,.063,teal,green,4);
      rail(m,L-.43,y+.394,dy-.776,.171,14,jade);
      F.box(m,.207,L-.341,.33,y+dy-.449,y+dy-.312,rust);
      if(i<2){
        const x=L*(fashion?.678:.33),b=L*.385,h=y+dy-.55;
        F.face(x,.211,b,h-1.38,h,[162,127,77]);
        for(let j=0;j<13;j++)F.face(x,.225,b,h-1.32+j*.1,h-1.28+j*.1,[201,168,107]);
        for(const k of [-1,1])F.face(x+b*k*.317,.24,.029,h-1.38,h,brown);
      }
    }
    if(!fashion){
      // 左緣只露黃色邊帶，保留原來的空間，沒有文字或新店格。
      G.face(c,.055,w-.316,.031,gh-.39,charcoal);
      rail(m,L-.306,gh+.077,.274,.149,11,green);
      for(let j=0;j<9;j++)G.face(.252+(w-.504)*j/8,.089,.041,.078,gh-.441,jade);
      G.box(c,.313,w-.176,.563,gh-.46,gh-.301,rust);
      G.face(w*.874,.201,w*.18,gh-1.21,gh-.517,lemon);
      for(let j=0;j<4;j++)pot(w*(.136+j*.151),.448,.021);
    }
  }
}

// 麗山街背牆、瑞光路轉角、洲子街商辦。上層沿柱距分割，底層保留固定店格。
function nhRevisit(F,G,gh,top,bf,trim) {
  const L=F.L,m=L/2,w=G.L,c=w/2,n=bf-1,dy=n>0?(top-gh)/n:0;
  const steel=[166,176,178], dark=[38,47,49],glass=[61,122,120],stone=[217,213,201];
  if (trim==='l86Back') {
    const grey=[149,145,145],chalk=[192,193,189];
    G.face(c,.025,w-.01,0,gh,chalk);
    F.face(m,.03,L-.01,gh,top,grey);
    for (let i=0;i<bf;i++) {
      const R=i?F:G,b=i?L:w,y=i?gh+(i-1)*dy:0;
      const a=b*.61;
      R.face(a,.061,.57,y+.9,y+1.99,dark);
      for (let j=-2;j<=2;j++) R.face(a+j*.11,.08,.026,y+.9,y+1.99,steel);
      R.face(a,.09,.59,y+1.47,y+1.5,steel);
      R.box(.19,.078,.092,.14,y,y+(i?dy:gh),stone);
      R.face(b/2,.159,b-.02,y+2.39,y+2.42,dark);
    }
    for (const y of [.43,1.32]) {
      const x=w*.32;
      G.box(x,.2,.91,.34,y,y+.65,stone);
      G.face(x+.08,.38,.51,y+.084,y+.56,grey);
      for(let j=0;j<6;j++)G.face(x+.08,.397,.52,y+.099+j*.08,y+.127+j*.08,steel);
    }
    return;
  }
  const tea=trim==='l86Tea', brown=[106,78,72], jade=[30,86,56];
  F.face(m,.035,L-.02,gh,top,tea?brown:[187,171,155]);
  const cols=tea?5:13, span=L/cols;
  for (let i=0;i<n;i++) {
    const y=gh+i*dy;
    if(!tea && i>=2) {
      F.face(m,.06,L-.03,y+.09,y+dy-.08,[83,142,153]);
      F.face(m,.089,L-.03,y+dy*.67,y+dy*.72,steel);
    } else {
      for(let j=0;j<cols;j++) {
        if(!tea && !i && (j===6||j===7)) continue;
        const x=span*(j+.5),b=span*.62;
        F.face(x,.068,b,y+.52,y+dy-.47,glass);
        F.face(x,.078,b,y+dy*.67,y+dy*.71,steel);
      }
    }
    F.face(m,.09,L-.025,y+.076,y+.113,steel);
  }
  for(let i=1;i<cols;i++) F.face(i*span,.099,.056,gh,top,steel);
  if (tea) {
    // 銜接江南街側邊的弧形青玻璃窗。
    const b=L*.177,x=L-b/2;
    for(let i=0;i<n;i++) {
      const y=gh+i*dy;
      F.box(x-.01,.136,b-.047,.241,y+.048,y+.57,stone);
      F.face(x-.01,.178,b-.04,y+.57,y+dy-.044,[60,138,141]);
      for(let k=-1;k<2;k++) F.face(x+k*b*.32,.201,.038,y+.57,y+dy-.044,steel);
    }
    G.face(c,.027,w-.03,.019,gh,jade);
    for(const x of [w/6,5*w/6]) {
      G.face(x,.044,w*.29,.24,gh-1.16,dark);
      for(let j=-1;j<=1;j++)G.face(x+j*w*.089,.059,.055,.24,gh-1.16,jade);
      G.box(x,.216,w*.31,.407,.01,.15,[119,117,112]);
    }
    F.face(m,.107,L-.04,gh-1.035,gh-.08,jade);
  } else {
    // 兩層高石框、吊索雨篷和台階。右邊留給超商和健康食品店。
    const x=w*.554,b=w*.23,h=gh+dy*.87;
    G.face(x,.06,b,.07,gh,dark);
    F.face(L*.554,.14,L*.23,gh,h,brown);
    F.face(L*.554,.16,L*.185,gh,h-.45,dark);
    for (const s of [-1,1]) {
      G.box(x+s*b*.456,.155,b*.088,.263,.02,gh,brown);
      F.box(L*(.554+s*.083),.526,.034,.036,gh+.094,h-.35,steel);
    }
    F.box(L*.554,.46,L*.201,.89,gh+.019,gh+.174,steel);
    for(let k=-2;k<=2;k++) G.face(x+k*b*.154,.124,.05,.34,gh,steel);
    for(let j=0;j<4;j++) G.box(x,.137+j*.204,b*.83,.2,.01,.499-j*.121,[158,151,143]);
  }
}

// 由 nhLaneFront 分派。自畫樓上及首層，固定店格如有需要由外層另接。
// 從街上看，沿牆 u 從右到左。F 是樓上，G 是實際首層退縮線。
function nhLaneA87(F,G,gh,top,bf,trim) {
  const L=F.L,w=G.L,m=L/2,c=w/2,n=bf-1,dy=n>0?(top-gh)/n:0;
  if(!trim?.startsWith('a87')||Math.min(w,L)<2||gh<2.6||top<gh) return;
  const white=[235,235,226],steel=[166,174,172],silver=[210,215,210],ink=[39,45,45],dark=[60,68,68],glass=[73,103,110];
  const pale=[215,214,206],brick=[152,109,89],mint=[137,183,149],jade=[67,110,90];
  function skin(col,low=col) {
    if(n>0) F.face(m,.019,L,gh,top,col);
    G.face(c,.018,w,.012,gh,low);
  }
  function floors(draw) {
    for(let i=0;i<n;i++)draw(gh+i*dy,i);
  }
  function windowGrid(R,x,b,y,h,d,rim,bars,count=5,rows=2) {
    R.face(x,d,b,y,y+h,rim);
    R.face(x,d+.012,b-.105,y+.069,y+h-.064,glass);
    R.face(x+b*.217,d+.022,b*.294,y+.088,y+h-.082,[94,127,131]);
    if(!bars)return;
    for(let j=0;j<=count;j++)R.face(x+(j/count-.5)*(b-.042),d+.044,.036,y,y+h,bars);
    for(let j=0;j<=rows;j++){
      const z=y+.009+j*(h-.059)/rows;
      R.face(x,d+.058,b,z,z+.042,bars);
    }
  }
  function cooler(R,x,b,y) {
    R.box(x,.155,b,.231,y,y+.518,[209,207,192]);
    R.face(x+b*.095,.286,b*.664,y+.058,y+.461,[105,112,109]);
    for(let j=0;j<4;j++)R.face(x+b*.095,.297,b*.64,y+.098+j*.09,y+.124+j*.09,steel);
    R.face(x-b*.359,.288,b*.125,y+.301,y+.395,glass);
  }
  function canopy(x,b,y,col,edge) {
    G.box(x,.308,b,.552,y,y+.11,col);
    G.face(x,.599,b-.014,y+.008,y+.057,edge);
    for(const s of [-1,1])G.face(x+s*b*.416,.19,.045,y-.228,y,edge);
  }
  if(trim==='a87PaleGrid') {
    skin(pale,[177,182,172]);
    floors((y,i)=>{
      const h=dy*.632,b=L*.844;
      F.face(m,.033,L-.038,y+.025,y+.105,[185,187,177]);
      windowGrid(F,m,b,y+dy*.218,h,.074,silver,white,i===0?10:8,4);
      F.box(m,.128,b+.09,.17,y+dy*.218-.089,y+dy*.218-.013,white);
      for(const s of [-1,1])F.face(m+s*b*.244,.151,.054,y+dy*.218,y+dy*.85,white);
    });
    const b=w*.625;
    G.face(c,.052,b+.154,.019,gh*.738,silver);
    G.face(c,.065,b,.041,gh*.723,ink);
    G.face(c,.077,b*.902,.09,gh*.679,dark);
    G.face(c,.095,.046,.078,gh*.687,steel);
    G.face(c-b*.045,.106,.035,gh*.263,gh*.376,silver);
    canopy(c,w*.945,gh*.742,mint,jade);
    G.face(c,.603,w*.92,gh*.742+.072,gh*.742+.088,[188,211,182]);
    return;
  }
  if(trim==='a87SideAC') {
    skin(brick,[139,103,86]);
    floors((y,i)=>{
      for(let j=1;j<=5;j++)F.face(m,.028,L-.01,y+j*dy/6,y+j*dy/6+.014,[177,136,113]);
      const x=L*.495,b=L*.266;
      windowGrid(F,x,b,y+dy*.348,dy*.401,.064,steel,white,5,2);
      F.face(x,.136,b+.045,y+dy*.325,y+dy*.348,white);
      if(!i)for(const t of [.19,.8])cooler(F,L*t,Math.min(.87,L*.228),y+dy*.242);
    });
    for(let j=1;j<6;j++)G.face(c,.025,w-.02,gh*j/6,gh*j/6+.015,[164,123,101]);
    G.face(w*.221,.043,w*.395,.018,gh*.558,[91,91,86]);
    canopy(w*.221,w*.427,gh*.558,[151,152,146],dark);
    return;
  }
  const sand=[216,204,179],rose=[224,194,185],coffee=[108,77,60],oxide=[165,83,61],rust=[134,76,55];
  const teal=[58,125,126],red=[185,46,35],sage=[96,132,96],pine=[49,88,54];
  function lintel(x,b,y,col) {
    canopy(x,b,y,col,ink);
    for(let i=0;i<12;i++)G.face(x+b*((i+.5)/12-.5),.612,b*.059,y+.025,y+.101,col===oxide?rust:dark);
  }
  function gate(x,b,H,col,seam=false) {
    G.face(x,.071,b,.035,H,steel);
    G.face(x,.088,b-.134,.068,H-.091,col);
    if(seam)G.face(x,.103,.039,.055,H-.057,steel);
  }
  function planter(x,b,r) {
    G.box(x,.19,b*.7,.26,.02,.32,coffee);
    G.face(x,.339,b*.78,.257,.324,oxide);
    G.face(x,.25,.049,.311,r*.8,coffee);
    G.face(x,.277,b*.7,r*.48,r-.086,pine);
    G.face(x,.304,b,r*.53,r*.856,sage);
    G.face(x-.037,.319,b*.547,r*.77,r,pine);
  }
  function bay(x,b,y,h,col,rim,bar) {
    F.box(x,.146,b,.222,y,y+h,rim);
    F.face(x,.273,b-.115,y+.074,y+h-.079,col);
    for(const k of [-1,0,1])F.face(x+k*b*.297,.288,.037,y+.072,y+h-.077,rim);
    if(bar)F.face(x,.302,b-.064,y+h*.47,y+h*.47+.055,rim);
  }
  // 以窄片依弧高分段，近處保留欄杆輪廓。
  function arch(R,x,b,y,h,d,col,rim,bars=9) {
    const step=b/bars;
    for(let j=0;j<bars;j++){
      const u=x+(j-(bars-1)/2)*step;
      const topY=y+h*(.697+.303*Math.sqrt(1-((2*j+1)/bars-1)**2));
      R.face(u,d,step,y,topY,col);
      R.face(u,d+.013,step,topY-.072,topY,rim);
      if(j%2===0)R.face(u,d+.027,.034,y,topY-.036,rim);
    }
    R.face(x,d+.041,b,y+.146*h,y+.146*h+.046,rim);
  }
  if(trim==='a87BlackFrame'||trim==='a87Weave') {
    const black=trim==='a87BlackFrame';
    skin(black?[57,62,66]:[87,68,60],black?dark:[219,214,199]);
    floors((y,i)=>{
      const x=black?m:L*(i%2?.592:.408),b=L*(black?.81:.608);
      const edge=black?white:coffee;
      F.face(x,.048,b-.17,y+.157,y+dy-.211,ink);
      F.face(x,.064,b*.86,y+.261,y+dy-.31,glass);
      for(const s of [-1,1])F.face(x+s*b*.184,.083,.072,y+.183,y+dy-.175,dark);
      if(i<4)F.box(x,.212,b,.353,y+.03,y+.232,edge);
      else F.face(x,.389,b,y+.03,y+.232,edge);
      if(black){
        for(const s of [-1,1])F.face(x+s*(b/2-.083),.413,.16,y+.167,y+dy-.066,white);
        F.face(x,.415,b,y+dy-.164,y+dy-.038,white);
        F.face(x,.42,b-.337,y+.25,y+.929,dark);
      }else{
        const count=i<3?13:9;
        for(let j=0;j<count;j++)F.face(x+b*((j+.5)/count-.5),.401,.052,y+.205,y+1.032,ink);
        F.face(x,.418,b,y+1.016,y+1.081,ink);
      }
    });
    if(!black){
      for(let j=0;j<14;j++)G.face(w*(.18+.057*j),.071,.051,.078,gh-.19,ink);
      for(const s of [.041,.115]){
        G.face(w*s,.097,w*.06,.027,gh-.11,coffee);
        for(let j=0;j<6;j++)G.face(w*s,.118,w*.039,gh*(.042+.15*j),gh*(.136+.15*j),dark);
      }
    }
    return;
  }
  if(trim==='a87StairTile'||trim==='a87GreenBay'||trim==='a87TwinAC'){
    const stair=trim==='a87StairTile',pair=trim==='a87TwinAC';
    skin(stair?[197,194,185]:pair?[217,200,161]:[198,199,188]);
    floors((y,i)=>{
      if(stair){
        bay(L*.643,L*.596,y+dy*.2,dy*.59,glass,silver,true);
        F.face(L*.166,.052,L*.192,y,y+dy,[146,149,147]);
        F.face(L*.166,.073,L*.131,y+.302,y+dy-.19,dark);
        F.face(L*.166,.089,L*.134,y+dy*.48,y+dy*.48+.058,steel);
      }else if(pair){
        windowGrid(F,m,L*.866,y+dy*.23,dy*.623,.091,silver,white,9,3);
        if(i===0)for(const q of [.238,.762]) cooler(F,L*q,.847,y+.064);
      }else bay(m,L*.8,y+dy*.207,dy*.623,teal,jade,true);
    });
    if(stair){
      gate(c,w*.568,gh*.695,silver,true);
      for(let j=0;j<9;j++)G.face(w*(.258+j*.06),.128,.025,.17,gh*.661,steel);
      lintel(c,w*.749,gh*.711,oxide);
    }else if(!pair){
      gate(c,w*.8,gh*.809,ink);
      for(const q of [.075,.925])G.face(w*q,.13,.103,.516,gh*.728,red);
    }
    return;
  }
  if(trim==='a87GreyShed'){
    skin([166,166,160],[147,148,142]);
    canopy(c,w*.91,gh*.553,steel,dark);
    for(let j=0;j<14;j++)G.face(w*(.081+.064*j),.61,.031,gh*.553,gh*.553+.104,silver);
    for(const q of [.072,.928])G.face(w*q,.521,.049,.035,gh*.553,dark);
    return;
  }
  if(trim==='a87RustMesh'||trim==='a87AmberMesh'){
    const amber=trim==='a87AmberMesh';
    skin(amber?[198,191,173]:[153,154,149],amber?white:[149,141,127]);
    floors((y,i)=>{
      const b=L*.826,h=dy*.597,z=y+dy*.241;
      F.face(m,.051,b,z,z+h,amber?[198,119,64]:glass);
      const N=i?12:20,dx=b/N;
      for(let j=0;j<N;j++){
        const f=(j+.5)/N,depth=.216+.158*(1-Math.abs(2*f-1));
        const x=m+b*(f-.5);
        const t=[.12,.28,.44,.28][j%4];
        F.face(x,depth,dx,z+.03,z+.109,dark);
        F.face(x,depth,dx,z+h-.087,z+h-.02,steel);
        for(const a of (j%2?[t]:[t,.56-t]))F.face(x,depth+.01,dx,z+a*h,z+a*h+.055,dark);
        if(j%2===0)F.face(x,depth+.019,.032,z+.059,z+h-.036,steel);
      }
      F.face(m,.388,b,z+h*.59,z+h*.59+.051,dark);
    });
    if(amber)windowGrid(G,c,w*.787,gh*.198,gh*.55,.074,ink,ink,11,3);
    else{
      G.face(c,.061,w*.874,.042,gh*.769,[132,92,70]);
      for(let i=1;i<16;i++){
        const y=gh*.765*i/16;
        G.face(c,.079,w*.848,y,y+.034,i%3?rust:steel);
      }
    }
    return;
  }
  if(trim==='a87BrownPost'){
    skin([214,201,173]);
    floors(y=>{
      windowGrid(F,m,L*.775,y+dy*.327,dy*.384,.068,steel,null);
      F.face(m,.112,L*.837,y+dy*.302,y+dy*.302+.055,coffee);
    });
    for(const q of [.081,.919]){
      G.box(w*q,.149,.309,.226,.027,gh,coffee);
      for(let j=1;j<12;j++)G.face(w*q,.275,.308,gh*j/12,gh*j/12+.017,rust);
    }
    gate(c,w*.686,gh*.778,dark,true);
    for(let i=1;i<8;i++)G.face(c+w*(i-4)*.076,.136,.032,.121,gh*.741,steel);
    return;
  }
  if(['a87ArchTrees','a87PinkArc','a87WhiteFan','a87StoneArch'].includes(trim)){
    const pots=trim==='a87ArchTrees',pink=trim==='a87PinkArc',fan=trim==='a87WhiteFan',stone=trim==='a87StoneArch';
    skin(pots?[205,207,202]:pink?rose:fan?[201,201,196]:[227,199,189],pink?oxide:stone?white:steel);
    floors((y,i)=>{
      const x=L*(pink?.358:pots?.589:fan?.617:.5),b=L*(stone?.66:fan?.595:.612);
      const z=y+dy*.219,h=dy*.624;
      if(fan)F.box(x,.134,b+.17,.193,z-.086,z+h+.045,steel);
      arch(F,x,b,z,h,fan?.246:.096,fan?dark:glass,pink?ink:white,i===0?11:7);
      if(pink)windowGrid(F,L*.845,L*.139,y+.266,dy-.521,.054,white,null);
      if(pots){
        windowGrid(F,L*.138,L*.142,z+.283,h*.706,.061,ink,steel,3,1);
        if(!i)for(const s of [-1,1])cooler(F,x+s*.227*b,.847,y+.045);
      }
      if(fan){
        for(let j=-3;j<=3;j+=i<2?1:2)for(let r=0;r<3;r++){
          const a=z+h*(.06+.204*r);
          F.face(x+j*b*(.044+.035*r),.304,.038,a,a+.203*h,white);
        }
        if(!i)for(const a of [.142,.386])cooler(F,L*.159,.784,y+dy*a);
      }
      if(stone)F.box(m,.161,L*.861,.236,y+.042,y+.197,dark);
    });
    if(pots){
      gate(c,w*.406,gh*.703,ink);
      for(const q of [.112,.229,.846])planter(w*q,.524,q>.8?1.19:1.41);
    }
    if(pink){
      for(let j=1;j<11;j++)G.face(c,.031,w-.02,gh*j/11,gh*j/11+.018,rust);
      for(const q of [.131,.297,.71,.854])planter(w*q,.534,q>.8?1.02:1.31);
    }
    if(fan){
      gate(c,w*.637,gh*.766,ink,true);
      for(let j=-4;j<=4;j++)G.face(c,.131,.056*(5-Math.abs(j)),gh*.394+.035*j,gh*.394+.035*(j+1),red);
    }
    if(stone){
      gate(c,w*.473,gh*.694,dark);
      lintel(c,w*.692,gh*.718,dark);
    }
    return;
  }
  if(trim==='a87Bottle'){
    skin([165,91,73]);
    floors((y,i)=>{
      F.face(m,.057,L*.816,y+.098,y+dy-.175,teal);
      for(const q of [.32,.68])F.face(L*q,.079,.037,y+.108,y+dy-.19,silver);
      const half=i===0?5:3,step=L*.91/(2*half+1);
      for(let j=-half;j<=half;j++){
        const x=m+j*step,d=.238+.337*Math.sqrt(1-(j/(half+.55))**2);
        F.face(x,d,step,y+.028,y+.234,oxide);
        F.face(x,d+.01,step,y+.956,y+1.044,white);
        F.face(x,d+.019,.046,y+.23,y+.961,white);
        F.face(x,d+.029,.105,y+.371,y+.627,white);
        F.face(x,d+.039,.083,y+.629,y+.701,white);
      }
    });
    windowGrid(G,c,w*.799,.062,gh*.831,.073,silver,null);
    return;
  }
  if(trim==='a87OldWhite'){
    skin([216,214,200],[166,164,155]);
    floors((y,i)=>{
      F.face(m,.04,L-.017,y+.055,y+.163,silver);
      for(const q of [.252,.748]){
        const b=L*.453,x=L*q,z=y+dy*.206,h=dy*.611;
        if(i<3)bay(x,b,z,h,glass,white,true);
        else {
          F.face(x,.244,b,z,z+h,white);
          F.face(x,.26,b-.143,z+.077,z+h-.079,glass);
          for(const k of [-1,0,1])F.face(x+k*b*.25,.281,.047,z+.063,z+h-.064,white);
          F.face(x,.298,b-.066,z+h*.492,z+h*.492+.046,silver);
        }
        if(i<3)for(const a of [-.394,-.15,.15,.394])F.face(x+a*b,.319,.046,z+.042,z+h-.04,silver);
      }
    });
    // 可辨橘色牌面，未辨文字。
    G.face(c,.116,w*.732,gh*.712,gh*.891,[208,107,43]);
    return;
  }
  // 逐戶配置，色、樓上窗型、底層、框、玻璃與配件。
  const spec=(nhLaneA87.rows??={
    a87F1523x0:'e1daca blue pillars eae5d9 668495 frame',
    a87F1249x0:'bc8e65 mixed lattice c6ac80 526368 ac,visor,red',
    a87F1248x0:'b88c6c cage dark 454949 546065 plants,stair,green,hood',
    a87F4572x0:'babbbb cage silver e8e8df 546165 arch,stair,red,rail',
    a87F2463x2:'c7c8c5 bay wood f0eee6 789795 double,black,red',
    a87F3036x0:'d8d7d3 mixed small 625e56 404849 ac,visor',
    a87F3037x0:'dad9d3 cage blue b4ac8e 515654 green,ac,hood',
    a87F2538x0:'936a51 mixed lattice ccc3a9 544d49 hat,black,plants',
    a87F2237x0:'92594e mixed glass 884c40 544d47 plants,hat',
    a87F2295x0:'dbd6c9 bal dark 362e29 56616c frame',
    a87F2293x0:'e4dccf bay roll 5e3a34 5d6878 darkrim,hat,whiteRoll',
    a87F3025x0:'d5d2c6 mixed silver b5b09b 575854 ac,plants,hood,terra',
    a87F2309x0:'b6a29c bal none 504f49 65656a frame,ledge',
    a87F2311x0:'b59c97 bal dark e1dcd1 8c9290 tileBand,ledge,plants',
    a87F3029x0:'e1ded0 cage silver b9b8af 696558 stair,hood,terra,ac',
    a87F3083x0:'bf8859 cage wood f2efe7 899685 stair,visor,ac,red,firstBay',
    a87F3311x0:'904f40 bay lattice bca899 5b5352 planter,red',
    a87F3312x0:'84483a mixed dark b3967e 564e4b planter,plants,stair',
    a87F2460x0:'d2d2ca mixed glass e6e6da 636968 rail,arch,firstAC',
    a87F3356x0:'c8b79d cage lattice 8f9182 565751 green,plants,ac,yellow',
    a87F2468x0:'e4dece bal roll 775e4e 788889 horiz,visor',
    a87F2469x0:'decdb7 bay roll cabda7 6c8589 whiteRoll,hat',
    a87F2495x0:'c8bea7 cage glass c9c2ad 615f5b redRoof,ac,purple',
    a87F2493x0:'c0b39c cage silver c5bca7 514942 plants,redRoof,stair',
    a87F3011x0:'c49b6b slim glass 876941 524737 archTop,red,black',
    a87F3012x0:'d8b687 slim none a3805e 63584c archTop,plants,stone',
    a87F2287x0:'d6d6cc twin silver f1eee4 46434a tileBand,roof',
    a87F2285x0:'bcbdb9 band dark 363334 49606b roofGreen',
    a87F2410x0:'c7b798 open slats 483c35 534d4d frame',
    a87F2409x0:'c8bb9e bay slats 55463a 62595a darkrim,frame',
    a87F2417x0:'c9c0af mixed silver 928272 60524b stair,visor,red',
    a87F2416x0:'c7baae cage mesh 8a8172 473838 visor,ac,plants,fan',
    a87F2513x0:'bdc4c5 mixed roll e5e6dd 556672 rail,double,hood,visor,fu',
    a87F2651x0:'d1c6b8 cage silver 824e47 585653 stair,red,visor',
    a87F2650x0:'dcdad0 cage lattice ebeae3 8b9588 ac,green,plants,red',
    a87F2396x0:'a29589 mixed none 433c37 4f4c48 double,frame',
    a87F2397x0:'b8aca1 bay dark 453f3e 636573 coral,darkrim,plants',
    a87F1336x0:'d8cdbb bay whitegate e5ead9 88a29d green,plants,ac',
    a87F1308x1:'cbb99b cage none b8ac9d 63574f stair,plants,redSign',
    a87F3406x0:'bfbeb4 band silver 333639 5b7191 green,ledge,red',
    a87F3405x0:'c9c9c2 cage crimson e3e2d9 777272 stair,green,ac',
    a87F1288x0:'d9d5c9 cage none f7f7ef 534e49 rail',
    a87F1286x0:'ccc9bc cage none 514b46 695c55 ac,hood,stair',
    a87F2533x0:'85583e cage mesh d2c6a8 685443 hat,ac,plants',
    a87F2532x0:'906146 mixed mesh d7cbae 5e534d hat,ac,plants',
    a87F1281x0:'d2cfc1 cage silver 759083 8aafb0 ac,visor,red,plants',
    a87F1279x0:'817e7b bay dark e3e2d9 8d9f9e frame,lavender',
    a87F2243x0:'a48681 bay gold 876c62 86a6b2 double,green,hat',
    a87F2391x0:'817973 blue dark c36e56 475d76 four,ac',
    a87F4583x0:'d4cec4 cage dark 85786a 534d49 terra,firstAC',
    a87F3022x0:'d3cebf bay lattice eeece0 88887e terra,double,red',
    a87F3392x0:'c2bcb0 band silver 453b36 4a565f black,double,red',
    a87F3391x0:'c9b7a0 cage glass 625649 57534a plants,green,red',
    a87F2428x0:'d5cec0 cage none a29b8d 6f7060 coral,plants',
    a87F602x2:'b9ae98 cage dark 46413d 595254 double,visor',
    a87F1887x0:'585857 slim dark 3c3d3b 544d42 frame,ledge',
    a87F3467x0:'c6bbae mixed glass e2e2da 71726a hood,double,red,visor',
    a87F3091x0:'c8c4b6 band silver 4d3930 728d81 visor,red,round',
    a87F3074x1:'cdc6b4 cage crimson ece9df 554e43 plants,greenBars,visor',
    a87F2345x0:'d1d0c8 bay dark 807b73 4e504f darkrim,frame',
    a87F2347x0:'99978b bal wood 726f67 514c45 plants,black',
    a87F3396x0:'d5ccb6 cage lattice b1a68e 585144 ac,rust,plants,brickLow',
    a87F3397x0:'d3c8b3 cage silver e3ded4 696254 stair,red,rust,brickLow',
    a87F2317x0:'9d9e99 open roll 373634 725944 louvers,black,whiteRoll',
    a87F1132x0:'c7c9c6 plain garage d7d7d1 443e39 metal',
    a87F2423x0:'d3c6b2 mixed glass e6e2d9 584f46 black,fan,clad',
    a87F2424x0:'deddd2 bay whitegate e5e5da 81b5bd double,plants',
    a87F2479x0:'926346 bay silver efeadb 8ea5aa plants,red,brickLow,visor',
    a87F3474x0:'c7a795 bal none b9babc 567768 horiz,frame',
    a87F3475x0:'9d9787 band silver 474849 464c4e red,arch,plants,blackTop',
    a87F3122x0:'bdb8a8 cage roll 898c77 655d52 double,hood,rust,plants',
    a87F2305x0:'b1a291 slim none d8cebc 645e53 frame,ledge',
    a87F2303x0:'d9ccb7 bal roll e4e1d4 555559 curve,whiteRoll',
    a87F3400x0:'817f78 bay dark 45464a 6f797e darkrim,horiz,frame',
    a87F3399x0:'726e68 blue pillars 4c5050 708b99 frame,horiz',
    a87F2521x0:'825738 mixed lattice b6aa90 55575a hat,ac,sky',
    a87F4615x0:'c47e61 mixed whitegate e1ddd5 695651 hood,plants,green',
    a87F1885x1:'b66c50 bay roll 454341 4e545d darkrim,teal,ac',
    a87F4601x0:'b8afa1 cage glass 4a4741 555f5c plants,stripe',
    a87F2571x0:'ccc8bb bay roll ddd9cb 5a9891 rail,plants',
    a87F3016x0:'d6d1b9 bay silver e6eae2 697974 arch,plants,fu',
    a87F2413x0:'cfc7b6 cage mesh 9a8e74 605750 double,red,plants',
    a87F3351x0:'d3cec1 cage dark a1a092 595752 hood,double,plants',
    a87F3350x0:'d5cdc1 cage buff 9b947c 615750 visor,terra,plants',
    a87F2315x0:'b37d78 twin none e4dcd1 576477 roof,whiteBand,ac,plants',
    a87F3461x0:'c9c7bf cage none a4aa98 565652 ac,hood',
    a87F3463x0:'d4d2c7 mixed none 7d7b70 666560 ac,hat,roundSign',
    a87F3124x0:'b4a594 tower silver 554d48 575451 -',
    a87F3125x0:'e0ddd1 cage brickDoor cbc9b7 766f61 hood,double,rust',
    a87F3071x2:'bcc0c8 pipe none d8d9dc 454747 -',
    a87F4646x0:'cabdb1 ashlar none 554f4c 78a7aa -',
    a87F4640x0:'bcb4a8 prism none 393b40 6094a5 -',
    a87F4638x0:'bfb49d bal dark 838887 4e4b45 stair,horiz,plants,ac,visor',
  })[trim];
  if(!spec)return;
  const [base,up,low,rim,tint,extras]=spec.split(' '),has=k=>extras.split(',').includes(k);
  const rgb=h=>[0,2,4].map(j=>parseInt(h.slice(j,j+2),16)),wall=rgb(base),edge=rgb(rim),pane=rgb(tint);
  const soot=[45,43,40],gum=[83,123,70],shade=wall.map(v=>Math.round(v*.77));
  skin(wall,low==='wood'?[86,88,90]:shade);
  function lite(R,x,b,y,h,V,H,d=.075,frame=edge,col=pane){
    R.face(x,d,b,y,y+h,frame);
    R.face(x,d+.012,b-.09,y+.059,y+h-.053,col);
    R.face(x+b*.21,d+.017,b*.255,y+.072,y+h-.078,col.map(v=>Math.min(v+22,255)));
    for(let j=1;j<V;j++)R.face(x+(j/V-.5)*b,d+.03,.035,y,y+h,frame);
    for(let j=1;j<H;j++)R.face(x,d+.039,b,y+h*j/H-.018,y+h*j/H+.018,frame);
  }
  function flowers(R,x,b,y,d){
    R.box(x,d,b,.13,y,y+.12,[143,94,73]);
    for(let j=0;j<5;j++){
      R.face(x+(j-2)*b*.189,d+.086,b*.18,y+.116,y+.29+.075*(j%2),j%2?gum:[97,143,84]);
      if(j%2)R.face(x+(j-2)*b*.189,d+.093,.09,y+.211,y+.295,[210,72,90]);
    }
  }
  // 629 巷的梯塔與相鄰紅磚入口。窄窗面向街道，鐵籠只延伸到梯塔外側。
  if(up==='tower'){
    floors(y=>{
      F.box(L*.344,.122,L*.598,.182,y,y+dy,wall);
      lite(F,L*.344,L*.196,y+.26*dy,.49*dy,2,1,.225,edge);
      for(const s of [-1,1])F.face(L*(.344+s*.124),.254,.062,y,y+dy,dark);
      lite(F,L*.818,L*.314,y+.245*dy,.54*dy,6,4,.109,steel);
      F.box(L*.818,.18,.328*L,.265,y+.786*dy,y+.824*dy,mint);
    });
    G.face(.35*w,.056,.602*w,.015,gh,wall);
    lite(G,.326*w,.428*w,.035,.736*gh,2,1,.074,silver,steel);
    G.face(.215*w,.139,.157,gh*.375,gh*.614,red);
    for(let i=0;i<3;i++)G.face(.602*w,.14,w*.083,.87+i*.24,1.05+i*.24,steel);
    lite(G,w*.823,w*.32,.042,gh*.678,5,2,.07,dark,ink);
    canopy(.353*w,.658*w,gh*.793,[160,168,154],dark);
    return;
  }
  // 港墘路防火巷左邊的灰側牆，裸管、通風窗、冷氣。
  if(up==='pipe'){
    for(const u of [.104,.201,.267])G.face(w*u,.134,.064,.03,gh,white);
    G.face(w*.389,.145,w*.579,gh*.68,gh*.68+.061,white);
    lite(G,w*.787,w*.176,.512*gh,.125*gh,5,1,.065,steel,ink);
    cooler(G,w*.788,.874,.671*gh);
    floors(y=>{
      for(const u of [.104,.201])F.face(L*u,.136,.064,y,y+dy,white);
      F.face(m,.148,L-.04,y+.384,y+.423,steel);
    });
    return;
  }
  // 洲子街石材分格，方窗上窄氣窗，深色門廊兩側矮綠籬。
  if(up==='ashlar'){
    floors(y=>{
      F.face(m,.059,L,y+.061,y+.102,shade);
      F.face(m,.064,.025,y,y+dy,shade);
      for(const x of [.25,.75]){
        lite(F,x*L,.327*L,y+dy*.226,dy*.502,2,1,.081,edge);
        F.face(x*L,.125,.329*L,y+dy*.732,y+dy*.849,steel);
        F.face(x*L,.131,.309*L,y+dy*.752,y+dy*.84,dark);
      }
    });
    lite(G,c,w*.981,.035,gh*.982,6,3,.078,steel,[52,80,72]);
    G.box(c,.212,w*.649,.183,.033,gh-.07,[59,61,65]);
    lite(G,c,w*.504,.061,gh*.734,2,2,.326,ink,[32,53,48]);
    G.face(c,.345,w*.225,.848*gh,.869*gh,[184,149,91]);
    for(const u of [.086,.914]){
      G.box(w*u,.17,w*.074,.21,.043,gh,silver);
      G.box(w*u,.39,.164*w,.29,.021,.423,brick);
      G.box(w*u,.391,.16*w,.258,.424,.746,gum);
    }
    for(let i=0;i<3;i++)G.box(c,.53-i*.084,w*.514,.08,.02,.083+i*.067,steel);
    return;
  }
  if(up==='prism'){
    floors(y=>{
      const z=y+.163*dy;
      F.box(L*.679,.232,.559*L,.391,y+.043,z,shade);
      for(const i of [-1,0,1]){
        const q=i?.097:.329;
        lite(F,L*(.679+i*.218),q*L,z,.716*dy,1,2,i?.252:.376,edge,pane);
      }
      lite(F,L*.193,L*.314,z+.097,.524*dy,3,1,.057,steel);
      F.face(.679*L,.414,.559*L,z+.719*dy,z+.79*dy,shade);
    });
    lite(G,.711*w,w*.407,.02,gh*.679,9,2,.077,ink,soot);
    lite(G,.391*w,w*.207,.03,gh*.704,2,1,.072,silver,steel);
    G.face(w*.144,.123,w*.244,.029,gh*.631,steel);
    for(let i=1;i<9;i++)G.face(w*.144,.144,w*.243,.065*gh*i,.065*gh*i+.024,dark);
    canopy(.675*w,w*.563,.725*gh,[171,162,152],steel);
    flowers(G,.52*w,w*.191,.031,.325);
    return;
  }
  floors((y,i)=>{
    const z=y+dy*.24,h=dy*.61,stair=has('stair'),x=stair?L*(has('arch')?.62:.38):m,b=L*(stair?.65:.86);
    if(stair){
      const t=has("arch")?L*.133:L*.867;
      F.face(t,.045,L*.235,y,y+dy,has('arch')?steel:white);
      lite(F,t,L*.134,z,dy*.342,1,1,.062,dark);
    }
    if(has('ledge'))F.face(m,.31,L*.988,y+.07,y+.18,[92,91,86]);
    if(has('terra'))F.face(L*.67,.044,L*.39,y,y+dy,[162,115,87]);
    if(has('tileBand')&&i===0)F.box(L*.248,.21,L*.33,.31,y+.198,y+.46,[134,91,78]);
    if(up==='slim'||up==='twin'){
      for(const j of [-1,1]){
        const a=x+j*.245*b,q=b*(up==='slim'?.229:.344);
        F.box(a,.133,q,.195,z-.147,z+h+.08,wall);
        lite(F,a,q*.91,z,h,up==='slim'?2:3,1,.24);
        if(i===n-1&&has('archTop'))for(let k=-3;k<=3;k++){
          const H=z+h+.078-.028*k*k;
          F.face(a+k*q*.136,.298,q*.135,H-.074,H,shade);
        }
      }
    }else if(up==='plain')F.face(m,.06,L-.04,y+.026,y+.114,shade);
    else if(up==='blue'||up==='band'||up==='bal'){
      lite(F,x,b,y+dy*.13,dy*.796,up==='band'?6:3,2,.06);
      F.box(x,.137,b+.042,.203,y+.018,y+dy*.144,wall);
      if(up!=='band'){
        F.face(x,.251,b,y+dy*.144,y+dy*.402,has('tileBand')?[160,87,65]:up==='blue'?pane:soot);
        F.face(x,.261,b,y+dy*.402,y+dy*.43,edge);
        for(let j=1;j<=(up==='blue'?3:8);j++)F.face(x+b*(j/(up==='blue'?4:9)-.5),.267,.036,y+dy*.14,y+dy*.421,edge);
      }
    }else{
      const mixed=up==='mixed',bay=(has('firstBay')&&!i)||has('planter')||up==='bay'||(mixed&&i===1),cage=!bay&&up!=='open';
      const a=mixed?x+b*.174:x,q=mixed?b*.59:b;
      if(mixed)lite(F,x-b*.348,b*.245,z+.14,has('hat')?h*.36:h*.663,2,2,.083,steel);
      F.box(a,.102,q,.131,z-.064,z+h+.037,bay?edge:shade);
      lite(F,a,q-.036,z,h,cage?Math.min(10,Math.ceil(q/.45)+1):4,cage?5:2,.179,has('darkrim')?edge:bay?silver:edge);
      if(has('hat')||has('hood'))F.box(a,.168,q+.061,.272,z+h+.042,z+h+.182,has('hat')?edge:mint);
      if(!i&&has('fan'))for(let j=-2;j<=2;j++){
        const X=a+j*q*.19;
        for(let k=0;k<8;k++){
          const A=k*Math.PI/4;
          F.face(X+q*.054*Math.cos(A),.253,.062,z+h*(.63+.147*Math.sin(A)),z+h*(.7+.147*Math.sin(A)),silver);
        }
      }
      if(has('planter')){F.box(a,.184,q,.261,z-.283,z-.066,wall);if(i%2===0)flowers(F,a,q*.72,z-.064,.302);}
      if(has('plants')&&i===0)flowers(F,a,q*.77,z+.082,.326);
      if(has('rail'))for(let j=-4;j<=4;j++)F.face(a+q*j/10,.266,.068,z-.47,z-.077,white);
    }
    if(has('purple')&&i===1)for(let j=0;j<6;j++)F.face(x,.243,b,z+j*h/6,z+j*h/6+.04,[72,55,77]);
    if(has('horiz'))for(let j=1;j<=3;j++)F.face(x,.285,b,y+dy*(.15+.066*j),y+dy*(.15+.066*j)+.045,edge);
    if(i===n-1&&(has('roof')||has('roofGreen')))F.box(m,.226,L*.978,.36,y+dy*.877,y+dy*.99,has('roof')?[151,70,55]:jade);
    if(has('round')){F.face(L*.135,.28,L*.262,y,y+dy,wall);for(let j=-5;j<=5;j++){const t=Math.min(.5,L*.092),a=t*Math.sqrt(1-j*j/31),u=L*.135+j*t*.18;F.face(u,.29,t*.179,z+h/2-a,z+h/2+a,steel);F.face(u,.30,t*.179,z+h/2-a*.82,z+h/2+a*.82,pane);}if(!i)for(const q of [0,1])cooler(F,L*.135,.65,y+.05+.55*q);}
    if(has('louvers'))for(let j=0;j<8;j++)F.face(m,.247,L*.75,z+h*j/8,z+h*j/8+.091,[154,126,85]);
    if(has('whiteBand'))F.face(m,.241,L,.02+y,y+.28,white);
    if(has('metal'))for(let j=0;j<9;j++)F.face(L*(j+.5)/9,.113,.043,y+.12,y+dy-.02,pale);
    if(has('blackTop')&&i===n-1)F.box(m,.225,L*.975,.374,y+dy*.914,y+dy*.997,ink);
    if(has('curve'))for(let j=-4;j<=4;j++){const V=.465-.008*j*j;F.box(m+j*b*.105,V-.05,b*.104,.092,y+.083,y+.31*dy,white);F.face(m+j*b*.105,V+.006,.039,y+.31*dy,y+.46*dy,silver);F.face(m+j*b*.105,V+.012,b*.104,y+.46*dy,y+.46*dy+.046,silver);}
    if(has('sky')&&i===n-1)F.face(m,.026,L,y,y+dy,[121,145,165]);
    if(has('coral'))F.face(L*.9,.269,L*.174,y,y+dy,[198,120,98]);
    if(has('frame'))for(const s of [-1,1])F.box(m+s*.465*L,.132,L*.058,.185,y,y+dy,edge);
    if(i===0||i===2){
      if(has('ac'))cooler(F,L*.212,Math.min(.79,L*.29),y+.071);
      if(has('double'))for(const j of [-1,1])cooler(F,x+j*.46,.805,y+.071);
    }
  });
  const H=gh*.76;
  if(low==='brickDoor'){
    G.face(c,.031,w,.028,H,brick);
    for(let i=1;i<12;i++)G.face(c,.049,w,i*H/12,i*H/12+.022,[192,170,152]);
    lite(G,w*.561,w*.648,.041,H*.892,3,1,.063,[176,162,135],[75,69,61]);
    G.face(w*.561,.114,w*.643,.051,H*.416,[182,169,147]);
    G.face(w*.094,.121,.305,H*.69,H*.69+.171,mint);
  }else if(low==='pillars'){
    G.face(c,.055,w*.96,.03,H,[103,81,66]);
    for(let j=0;j<13;j++)G.face(c+w*(j-6)*.069,.085,.041,.05,H,ink);
    for(const j of [-1,0,1])G.box(c+j*w*.423,.188,w*.12,.298,.025,gh-.02,wall);
  }else if(low==='lattice'||low==='small'){
    const small=low==='small';
    lite(G,w*.632,w*.55,gh*.235,gh*.402,7,4,.07,small?dark:silver,ink);
    lite(G,w*.202,w*.23,.025,small?H*.65:H,2,2,.081,dark,soot);
    if(small)cooler(G,.76*w,Math.min(.86,w*.31),gh*.235-.569);
  }else if(low==='blue'){
    G.face(c,.068,.955*w,.31,H,[135,177,207]);
    for(let j=-7;j<=7;j++)G.face(c+w*j*.063,.104,.043,.31,H,[42,80,140]);
    for(let j=1;j<4;j++)G.face(c,.12,w*.96,H*j/4,H*j/4+.052,[46,80,143]);
    G.face(c,.134,w*.96,H-.07,H,red);
  }else if(low==='wood'||low==='dark'||low==='silver'||low==='roll'){
    G.face(c,.057,w*.852,.022,H,has('teal')?[46,106,107]:has('whiteRoll')?white:low==='silver'||low==='roll'?steel:soot);
    if(low==='roll')for(let j=1;j<12;j++)G.face(c,.092,w*.847,H*j/12,H*j/12+.025,dark);
    else for(let j=-5;j<=5;j++)G.face(c+w*j*.069,.087,low==='wood'?.096:.04,.029,H,low==='wood'?[123,71,46]:low==='silver'?silver:ink);
  }else if(low==='glass')lite(G,c,w*.91,.025,H,5,2,.076,edge,pane);
  if(low==='whitegate'||low==='crimson'){ const col=low==='whitegate'?white:[128,47,42];lite(G,c,w*.86,.028,H,12,3,.091,col,low==='whitegate'?jade:[98,40,39]);}
  if(has('lavender')||has('redSign'))G.face(c,.123,w*.864,gh*.711,gh*.932,has('lavender')?[209,189,205]:[160,55,48]);
  if(low==='gold'){lite(G,c,w*.54,.033,H,5,4,.1,[172,146,88],ink);for(let j=-5;j<=5;j++){const z=H-.27+.48*Math.sqrt(1-j*j/25);G.face(c+j*w*.049,.174,w*.048,z,z+.088,[196,170,108]);}}
  if(has('four'))for(const j of [-1.5,-.5,.5,1.5])G.face(c+j*w*.123,.155,w*.046,.58,gh*.918,[189,105,78]);
  if(has('greenBars'))for(let j=-7;j<=7;j++)G.face(c+j*w*.061,.205,.049,.05,H,jade);
  if(has('brickLow'))G.face(c,.033,w,.037,H,[142,65,47]);
  if(has('rust'))canopy(c,w*.948,gh*.812,[122,100,73],dark);
  if(low==='garage'){G.face(c,.05,w*.99,.018,H,ink);for(const s of [-1,1])G.box(c+s*w*.441,.16,w*.077,.235,.025,H,white);G.face(c,.187,w*.98,H,H+.07,red);}
  if(has('clad'))for(let j=0;j<12;j++)G.face(w*.198,.162,w*.343,.04+j*H/12,(j+.94)*H/12,[109,78,62]);
  if(has('stripe')){canopy(c,w*.94,gh*.79,white,ink);for(let j=-3;j<=3;j++)G.face(c+j*w*.138,.602,w*.067,gh*.79,gh*.79+.11,ink);}
  if(low==='buff'){G.face(c,.08,w*.66,.016,H,[64,44,45]);lite(G,c,w*.49,.017,H*.867,5,2,.096,[177,151,116],[205,179,137]);}
  if(has('roundSign')){G.face(c,.125,w*.869,gh*.674,gh*.886,white);G.face(c,.145,w*.864,gh*.68,gh*.707,red);}
  if(low==='mesh')lite(G,c,w*.926,.048,H,15,10,.078,steel,soot);
  if(has('fu'))G.face(c,.105,.29,H+.02,H+.31,red);
  if(has('stone'))for(let j=0;j<9;j++)G.face(c,.05,w-.02,.034+j*gh*.076,.029+(j+1)*gh*.076,j%3===1?brick:steel);
  if(low==='slats'){
    G.face(c,.056,w*.946,.04,H,soot);
    for(let j=0;j<9;j++)G.face(c,.078,w*.942,.051+j*H/9,H*(j+.85)/9,[112,96,81]);
    for(let j=-2;j<=2;j++)G.face(c+j*w*.19,.096,.063,.032,H,steel);
  }
  if(has('redRoof'))canopy(c,w*.952,gh*.803,[152,69,62],brick);
  if(has('yellow'))G.face(c,.176,w*.78,.154,gh*.216,[231,188,58]);
  if(has('firstAC'))for(const s of [-1,1])cooler(G,c+.47*s,.82,.06);
  if(has('red'))for(const s of [-1,1])G.face(c+s*w*.292,.145,.124,gh*.33,gh*.553,red);
  if(has('black')||has('green')||has('visor'))canopy(c,w*.942,gh*.789,has('green')?jade:has('black')?ink:steel,dark);
  if(has('arch'))for(let j=-4;j<=4;j++){
    const t=gh*.779+.28-.016*j*j;
    G.box(c+w*j*.097,.3,w*.096,.52,t,t+.077,mint);
    G.face(c+w*j*.097,.571,w*.096,t,t+.036,jade);
  }
  if(has('plants')&&trim!=='a87F2571x0')flowers(G,w*.71,w*.39,.027,.351);
}

// b87 上層 F、一樓 G。鏡頭左側對應較大的 u。只在末尾分派經文字配對的牆面。
function nhLaneB87(F,G,gh,top,bf,trim) {
  if (!trim.startsWith('b87') || Math.min(F.L,G.L)<2.5 || gh<2.5 || top<gh) return;
  const L=F.L,w=G.L,n=bf-1,dy=n>0?(top-gh)/n:0;
  const rgb=x=>[x>>16,(x>>8)&255,x&255];
  const ivory=0xe8e7dc, silver=0xa5afae, coal=0x393f40, glass=0x45606a, jade=0x3c7867;
  // x 是由鏡頭左緣算起的比例，b 是牆寬比例。高度、外推量用公尺。
  function panel(R,x,b,lo,hi,v,color) {
    const width=R.L*b;
    R.face((1-x)*R.L,v,width,lo,hi,rgb(color));
  }
  function wall(color,base=color) {
    if(n>0) panel(F,.5,1,gh,top,.026,color);
    if(base!==null) panel(G,.5,1,.01,gh,.027,base);
  }
  function levels(draw,first=2,last=bf) {
    for(let j=first;j<=Math.min(last,bf);j++) draw(gh+(j-2)*dy,j);
  }
  function win(y,x,b,frame=ivory,pane=glass,kind='',low=.25,high=.83) {
    const u=(1-x)*L,a=b*L,lo=y+dy*low,hi=y+dy*high;
    const bay=kind==='bay', cage=kind==='cage';
    const d=bay ? .177 : .049;
    if(bay) F.box(u,.101,a,.152,lo,hi,rgb(frame));
    else F.face(u,d,a,lo,hi,rgb(frame));
    F.face(u,d+.012,a-.15,lo+.08,hi-.08,rgb(pane));
    if(cage) {
      const count=Math.min(6,Math.ceil(a/.56));
      for(let j=1;j<count;j++) F.face(u+a*(j/count-.5),.116,.035,lo+.035,hi-.035,rgb(frame));
      F.face(u,.128,a,lo+.32*(hi-lo),lo+.32*(hi-lo)+.048,rgb(frame));
    } else if(a>1.18) F.face(u,d+.024,.054,lo+.065,hi-.065,rgb(frame));
  }
  function ac(y,x) {
    const u=(1-x)*L;
    F.face(u,.224,.72,y,y+.46,rgb(ivory));
    F.face(u,.236,.49,y+.065,y+.395,rgb(0x788481));
    F.face(u,.247,.49,y+.205,y+.24,rgb(silver));
  }
  function gate(x,b,col,kind='roll',height=gh*.72) {
    const u=(1-x)*w,a=w*b;
    G.face(u,.046,a,.015,height+.08,rgb(coal));
    G.face(u,.058,a-.15,.023,height,rgb(col));
    if(kind==='roll'){
      for(let i=1;i<=5;i++) G.face(u,.071,a-.17,height*i/6,height*i/6+.03,rgb(silver));
    } else if(kind==='door') {
      G.face(u,.073,a-.29,height*.31,height-.14,rgb(glass));
      G.face(u,.086,.058,.04,height,rgb(ivory));
    }
  }
  function shade(x,b,col,y=gh-.22) {
    G.box((1-x)*w,.164,b*w,.294,y-.11,y,rgb(col));
    panel(G,x,b,y-.125,y-.083,.324,ivory);
  }
  // 以錯落深度的欄杆和腰帶畫弧，單面板避免整座陽台實心擠出。
  function roundRail(y,frame) {
    for(let j=-2;j<=2;j++) {
      const x=.5+.161*j,v=.278-.027*j*j;
      panel(F,x,.161,y+.12,y+.33,v,frame);
      panel(F,x,.161,y+1.12,y+1.20,v+.005,frame);
      panel(F,x,.009,y+.33,y+1.12,v+.014,frame);
    }
  }
  // 87 連棟共用構件，分戶各自指定窗型、色帶與入口。
  function pots(R,y,x) {
    for(const k of [-1,0,1]) {
      const u=x+.092*k;
      panel(R,u,.077,y,y+.21,.25,0x95533b);
      panel(R,u,.089,y+.21,y+.42+.05*k,.262,k===1?0x607d33:0x316a40);
    }
  }
  // 737 巷 b19 三戶，色板只用立面幾何，不占店格或字圖。
  function front19(kind) {
    const salon=kind==='salon', slippers=kind==='slippers';
    const fascia=salon?0x202124:slippers?0x18815b:0xe4cc45;
    const accent=salon?0xef893a:slippers?ivory:0x498347;
    const y=gh-1.02, door=salon ? .245 : .755, rack=1-door;
    panel(G,.5,.96,.02,y,.048,salon?0x262226:coal);
    panel(G,door,.314,.07,y-.1,.066,silver);
    panel(G,door,.29,.14,y-.18,.079,glass);
    panel(G,door,.011,.14,y-.18,.092,coal);
    for(const i of [-1,1]) panel(G,door+i*.019,.008,.88,1.27,.108,ivory);
    panel(G,rack,.49,.22,y-.16,.064,salon?0x443632:0x34494c);
    panel(G,rack,.46,y-.29,y-.22,.09,0xffedd0);
    panel(G,.5,.974,y,gh-.075,.132,fascia);
    panel(G,.5,.974,y+.045,y+(slippers ? .34 : .17),.148,accent);
    if(salon){
      // 暖色直鏡、座椅與細瓶。
      for(const i of [-1,1]){
        const x=rack+i*.112;
        panel(G,x,.174,.81,2.08,.091,0xb78a62);
        panel(G,x,.15,.88,2.01,.103,0x95afb0);
        panel(G,x,.029,.12,.59,.136,silver);
        panel(G,x,.142,.52,.94,.158,0x211e20);
        panel(G,x,.142,.53,.61,.171,0x996449);
        panel(G,x+.079,.021,.96,1.21,.123,accent);
      }
    } else {
      // 左戶業種未明，僅排中性色盒。右戶以成雙鞋底和鞋帶呈現拖鞋。
      const tones=slippers?[0xd2e3de,0xd59675,0x80aebe]:[0xd2b787,ivory,0xa6b59b];
      for(let j=0;j<3;j++){
        const h=.4+j*(y-.98)/3;
        panel(G,rack,.468,h-.064,h,.102,silver);
        for(let i=-1;i<=1;i++){
          const x=rack+i*.145, tone=tones[(j+i+1)%3];
          if(slippers){
            for(const k of [-1,1]){
              panel(G,x+k*.028,.043,h,h+.288,.121,tone);
              panel(G,x+k*.028,.047,h+.15,h+.228,.139,accent);
            }
          } else panel(G,x,.113,h,h+.19+.055*(i+1),.12,tone);
        }
      }
    }
  }
  function street(col,type,opt) {
    const colors={w:ivory,s:silver,k:coal,g:jade,b:0x556a83,r:0xa85343,t:0xb5a07e,y:0xc4a667,u:0x743742};
    const frame=colors[type[1]],style=type[0],side=opt.match(/S(.)/),belt=opt.match(/H(.)/);
    // 梯帶和腰帶的色碼只屬於 S、H，避免褐色 t 被當成彩色捲門。
    opt=opt.replace(/[SH][wskgbrtyu]/g,'');
    const x=side ? .58 : .5,b=side ? .67 : .77;
    wall(col,opt.includes('q')?null:col);
    if(opt.includes("V")){
      for(let j=0;j<5;j++)panel(F,.8+j*.035,.009,gh,top,.092,ivory);
      panel(G,.5,.985,.04,.35,.113,coal);panel(G,.5,.98,.35,1.63,.125,0x364e29);
    }
    if(opt.includes('Z')){
      for(const t of [.325,.638,.947])for(let i=-2;i<=2;i++)panel(F,t+.011*i,.006,gh,top,.203,0x33373c);
      levels(y=>{
        for(let i=0;i<3;i++)panel(F,.055+i*.089,.086,y+.13,y+dy-.25,i===1?.208:.19,i===1?0x739ea9:0x53767e);
        for(const t of [.48,.796])win(y,t,.24,coal,0x373c41,'',.37,.81);
      });
      panel(G,.5,.978,.04,1.6,.138,0x766d61);
      for(let i=0;i<5;i++){
        panel(G,.106+.197*i,.031,.04,2.37,.158,0x8d8a80);
        panel(G,.106+.197*i,.012,1.72,2.15,.173,ivory);
        if(i<4)panel(G,.204+.197*i,.154,1.62,2.08,.117,0x3f5b30);
      }
      return;
    }
    if(side) panel(F,.092,.156,gh,top,.034,colors[side[1]]);
    levels((y,j)=>{
      if(belt) panel(F,.5,.995,y+.04,y+.3,.042,colors[belt[1]]);
      if(style==='N')return;
      if(opt.includes('f'))for(let i=0;i<7;i++)panel(F,.092,.15,y+.15+i*.36,y+.23+i*.36,.098,0x554844);
      if(style==='J')for(const t of [.18,.5,.82])win(y,t,.155,frame,glass,'',.35,.64);
      else if(style==='M')win(y,x,.29,frame,glass,'',.37,.72);
      else if(style==='T'||style==='D'){
        for(const t of [-1,1])win(y,x+t*b*.26,b*.44,frame,glass,style==='T'?'bay':'');
      } else if(style==='L'){
        win(y,x,b,frame,coal,'',.12,.86);
        panel(F,x,b+.04,y+.13,y+.76,.142,col);
        panel(F,x,b+.06,y+.79,y+.88,.158,frame);
      } else if(style==='X'){
        win(y,x,b*.96,frame,glass,'',.24,.78);
        win(y,x,b*.75,frame,glass,'bay',.21,.81);
        panel(F,x,b*.8,y+.2*dy,y+.24*dy,.229,frame);
      } else {
        win(y,x,b,frame,opt.includes('z')?jade:glass,style==='B'?'bay':'CR'.includes(style)?'cage':'');
        if(style==='R')for(let t=1;t<=3;t++)panel(F,x,b,y+dy*(.32+t*.11),y+dy*(.32+t*.11)+.04,.143,frame);
      }
      if(opt.includes('m')&&j===2) for(let i=-3;i<=3;i++)for(let t=-2;t<=2;t++){
        const r=3-Math.abs(t);
        panel(F,x+i*.082,.009*r,y+1.35+t*.09,y+1.44+t*.09,.219,frame);
      }
    });
    if(opt.includes('a')) ac(gh+.22,.73);
    if(opt.includes('u')&&opt.includes('a')) ac(gh+.22,.42);
    if(opt.includes('j')) pots(F,gh+.23,.29);
    if(opt.includes('p')) pots(G,.09,.29);
    const mode=opt.match(/[odeliqvctxOE]/)?.[0];
    if(mode==='o'||mode==='d')gate(.5,.78,frame,mode==='d'?'door':'roll');
    if(mode==='e'){
      gate(.68,.38,0x73614a,'door');
      panel(G,.263,.34,.85,2.18,.055,glass);
      for(const t of [.473,.887])panel(G,t,.024,.68,2.42,.109,0xb03121);
    }
    if(mode==='l') {
      panel(G,.5,.976,.02,1.37,.084,opt.includes('r')?0xa96553:ivory);
      panel(G,.5,.99,1.37,1.46,.097,silver);
    }
    if(mode==='i')for(let i=0;i<4;i++){
      const t=.2+i*.2;
      panel(G,t,.19,.03,2.49,.065,0x262b28);
      for(let j=0;j<3;j++)panel(G,t,.142,.58+j*.53,.62+j*.53,.077,0x816e53);
      panel(G,t,.01,.44,2.28,.09,0x9a8867);
    }
    if(mode==='O')gate(.5,.88,0xd06b29);
    if(mode==='E'){gate(.248,.39,0x255a6a);gate(.697,.38,0x796351,'door');panel(G,.483,.028,.85,2,.096,0xaa3932);}
    if(mode==='t'){
      gate(.5,.94,0x294565);
      panel(G,.5,.89,.26,1.22,.08,0xb83d37);
      panel(G,.5,.89,1.23,1.5,.08,0xab7e3d);
    }
    if(mode==='x'){
      gate(.758,.37,0xa92328,'solid');
      for(const t of [.736,.78])panel(G,t,.014,.24,2.1,.086,0xd4a64a);
      panel(G,.29,.52,.85,2.27,.078,glass);
      for(let j=1;j<=5;j++)panel(G,.29,.52,.8+.23*j,.84+.23*j,.083,ivory);
    }
    if(mode==='c') {
      panel(G,.5,.94,.02,2.39,.049,coal);
      panel(G,.5,.99,.02,.09,.195,0xb6654e);
      for(const t of [.19,.47,.75]){
        panel(G,t,.227,.095,2.14,.144,0xe9ad2d);
        panel(G,t,.195,.61,1.96,.155,0x36545b);
        panel(G,t,.18,1.26,1.31,.166,ivory);
        for(const j of [-1,0,1])panel(G,t+.056*j,.049,.66,.89+.08*j,.188,j===0?0xdc7161:0xf3deb4);
        panel(G,t,.11,.19,.36,.177,coal);
      }
    }
    if(mode==='v'){
      panel(G,.5,1,.03,gh-.33,.048,coal);
      shade(.5,.99,0x706a65);
      for(let j=0;j<8;j++)panel(G,.3+j%2*.006,.15,.04+j*.24,.25+j*.24,.138,ivory);
    }
    if(opt.includes('h'))for(const t of [.2,.5,.8])panel(G,t,.09,gh-1.19,gh-1.11,.196,0xfff6c8);
    const awn=opt.match(/[RGBWYKU]/);
    if(awn) shade(.5,.958,({G:0x46756b,B:0x92604a,R:0xaa3932,W:ivory,Y:0xe3b336,K:coal,U:0x426b96})[awn[0]],mode==='q'?gh-1.14:gh-.5);
  }
  switch(trim) {
    case 'b87Slat':
      wall(0xd5d6cf,0xb4b6af);
      levels(y=>{
        win(y,.5,.82,silver,0x526266,'',.32,.76);
        for(const x of [.23,.77]) panel(F,x,.006,y+.32*dy,y+.76*dy,.084,ivory);
      });
      panel(G,.5,.97,.1,2.05,.081,0x493d32);
      for(let j=0;j<22;j++) panel(G,.038+j*.044,.037,.16,2.03,.103,j%3?0x946642:0x805637);
      panel(G,.5,.99,2.04,2.13,.119,0x685141);
      return;
    case 'b87TileLip':
      wall(0xdeded5,0xcccbc4);
      levels(y=>win(y,.5,.71,0xf7f6ec,0x556269,'',.21,.76));
      panel(G,.5,.69,.87,2.69,.048,ivory);
      panel(G,.5,.65,.97,2.59,.061,glass);
      panel(G,.5,.014,.94,2.62,.072,ivory);
      panel(F,.5,1,top-.63,top,.089,0x6a7176);
      F.box(L/2,.134,.986*L,.24,top-.69,top-.54,rgb(ivory));
      for(let j=0;j<13;j++) panel(F,(j+.5)/13,.048,top-.71,top-.5,.267,0xf6f4e8);
      return;
    case 'b87RedBand':
      wall(0xa7624e);
      levels(y=>{
        panel(F,.5,1,y+.055,y+.32,.042,ivory);
        win(y,.5,.104,0xddd6c9,0x474e4f,'',.29,.8);
      });
      gate(.52,.35,0x969b9b);
      panel(G,.5,1,gh-.34,gh-.05,.113,ivory);
      return;
    case 'b87GoldArc': {
      // 高樹後的樓層保留原有牆材，只處理街邊白磚與門。
      const gold=0xbb9348;
      panel(G,.5,.988,.02,2.54,.084,0xe2e0d4);
      for(let j=1;j<6;j++) panel(G,.5,.985,j*.416,j*.416+.024,.096,0xbab9ad);
      panel(G,.5,.994,2.53,2.64,.105,ivory);
      for(let j=-7;j<=7;j++){
        const x=.5+j*.026,h=2.38+.67*Math.sqrt(1-(j/7.55)**2);
        panel(G,x,.026,.026,h,.13,0x483e32);
        panel(G,x,.004,.06,h,.147,gold);
        panel(G,x,.026,h-.1,h,.161,0xe0ba6b);
      }
      for(const x of [.29,.71]) panel(G,x,.031,.02,2.79,.185,ivory);
      panel(G,.5,.39,.41,.55,.17,gold);
      return;
    }
    case 'b87Bean':
      wall(0xdddcd5,null);
      levels(y=>{
        win(y,.5,.817,0xd3d3cb,0x475e67,'',.21,.8);
        for(const x of [.29,.71]) panel(F,x,.008,y+.21*dy,y+.8*dy,.084,0xacaeaa);
      });
      // 店格自帶櫃檯與杯子，白棚低於招牌下緣。
      shade(.5,.94,0xf6f5ee,gh-1.11);
      G.box(w/2,.206,.958*w,.4,.012,.095,rgb(0xa24f3c));
      for(let j=0;j<16;j++) panel(G,.05+j*.06,.054,.024,.09,.414,0xc87759);
      return;
    case 'b87SilverArc':
    case 'b87PotArc': {
      const pots=trim==='b87PotArc';
      wall(pots?0xb97865:0xc48b78);
      levels((y,j)=>{
        win(y,.5,.76,ivory,0x495456,pots?'':'cage',.15,.86);
        roundRail(y,pots?0xb7b2a5:ivory);
        if(pots&&j===2){
          ac(y+1.37,.74);
          for(let i=-2;i<=2;i++) panel(F,.74+i*.033,.006,y+1.31,y+1.9,.261,silver);
          for(const x of [.29,.44]){
            panel(F,x,.112,y+1.15,y+1.37,.319,0xa75a3b);
            panel(F,x,.134,y+1.37,y+1.56,.33,0x47733c);
            panel(F,x+.022,.071,y+1.56,y+1.68,.335,0x729443);
          }
        }
      });
      if(!pots) {
        shade(.5,.95,0xb6c0c3,gh-.5);
        for(let j=0;j<9;j++) panel(G,.08+j*.105,.059,gh-.63,gh-.46,.338,ivory);
      } else {
        panel(G,.5,.97,.05,1.77,.091,0xd2ba9e);
        for(let i=0;i<9;i++) for(let j=0;j<2;j++)
          panel(G,.10+i*.1,.063,.83+j*.41,1.09+j*.41,.105,0x544b3c);
        panel(G,.5,.99,1.77,1.86,.124,0xe2c9ac);
      }
      return;
    }
    case 'b87F1796x0': return street(0xe4dfd1,'Pk','SrdR');
    case 'b87F4536x0': return street(0xe0dfd2,'Rs','HgeB');
    case 'b87F1674x0': return street(0x9f5644,'Rs','lBr');
    case 'b87F1675x0': return street(0xc3c5c1,'Xw','-');
    case 'b87F1676x0': return street(0xd6d6cd,'Dw','-');
    case 'b87F2130x0': return street(0xb6a18b,'Ps','Ht');
    case 'b87F2131x0': return street(0xa35e4d,'Nw','i');
    case 'b87F2132x0': return street(0xe7e3d5,'Cg','Hu');
    case 'b87F1803x0': return street(0xded3b7,'Ry','eB');
    case 'b87F1804x0': return street(0xdeded3,'Tw','lm');
    case 'b87F1579x2': return street(0xb4b3a8,'Rw','Hba');
    case 'b87F3329x2': return street(0x935d53,'Cw','dGz');
    case 'b87F3342x0': return street(0xe2dfd4,'Rw','HrlrWa');
    case 'b87F2085x0': return street(0xb56346,'Cg','SroGma');
    case 'b87F2877x0': return street(0xd6c5ae,'Dw','Suv');
    case 'b87F2876x0': return street(0x87919b,'Cs','-');
    case 'b87F1637x0': return street(0xc8b28e,'Dt','Srqh');
    case 'b87F4521x0': return street(0xc2ad8c,'Cs','Srqa');
    case 'b87F2930x1': return street(0x36373a,'Ls','lp');
    case 'b87F1587x0': street(0xd0cbbc,'Tw','-'); return front19('shelves');
    case 'b87F1585x0': street(0xe2decd,'Cw','a'); return front19('salon');
    case 'b87F4559x0': street(0xc6c6bb,'Db','ma'); return front19('slippers');
    case 'b87F1646x0': return street(0xa3927d,'Bt','cj');
    case 'b87F1801x0': return street(0xbfb9ad,'Rs','eG');
    case 'b87F1799x0': return street(0xded7c4,'Cs','SrdG');
    case 'b87F1798x0': return street(0xd5cfc1,'Rs','lGp');
    case 'b87F1619x0': return street(0xbfbbae,'Rw','SrqGj');
    case 'b87F1620x0': return street(0xdddcd1,'Xw','m');
    case 'b87F4088x1': return street(0xbcb7ad,'Lk','Sr');
    case 'b87F2743x2': return street(0xc3c1b6,'Rs','eGa');
    case 'b87F2917x3': return street(0xb4b4b6,'Rs','a');
    case 'b87F2918x0': return street(0xb38d79,'Lk','Skfp');
    case 'b87F2919x0': return street(0xb38d79,'Lk','Skfp');
    case 'b87F2893x2': return street(0xd3d0c7,'Lk','ai');
    case 'b87F1623x0': return street(0xd5d1c8,'Ct','Hga');
    case 'b87F4556x0': return street(0xc9c3ab,'Ms','tG');
    case 'b87F2699x0': return street(0xc3bfb1,'Rw','xWajp');
    case 'b87F1300x0': return street(0xd8c8ac,'Tw','Sbaop');
    case 'b87F4529x0': return street(0xd5cdb8,'Cw','djh');
    case 'b87F1936x0': return street(0xcecec1,'Cw','dGap');
    case 'b87F2729x0': return street(0xb6aa91,'Ck','Hgdjm');
    case 'b87F2728x0': return street(0xdcd5bd,'Cw','StHgdjp');
    case 'b87F1612x0': return street(0xe3e0d9,'Tw','dz');
    case 'b87F1613x0': return street(0xdddfd6,'Rw','HgO');
    case 'b87F1595x0': return street(0xdbd7cc,'Ct','Htadh');
    case 'b87F1593x0': return street(0xddd8cb,'Cs','qa');
    case 'b87F1591x0': return street(0xd8d6cd,'Tw','q');
    case 'b87F2697x0': return street(0xc1c2b9,'Rs','dKam');
    case 'b87F2698x0': return street(0xe7dfcf,'Bw','SteG');
    case 'b87F1792x0': return street(0xdeded3,'Ct','maE');
    case 'b87F4538x0': return street(0xe1e1d8,'Rw','dHgj');
    case 'b87F3486x0': return street(0xcfc3ad,'Cs','Hgao');
    case 'b87F3487x0': return street(0xcfc3ad,'Cg','ad');
    case 'b87F3488x0': return street(0xaeb9ca,'Cw','SrdWpm');
    case 'b87F3200x0': return street(0xb76d4d,'Ds','Hsl');
    case 'b87F2736x0': return street(0xe1e3da,'Tw','eGp');
    case 'b87F2735x0': return street(0xdfdcd2,'Bw','Swzdp');
    case 'b87F1808x0': return street(0xa49c90,'Ns','oK');
    case 'b87F1807x0': return street(0xe7e5db,'Jk','al');
    case 'b87F2710x0': return street(0xdddcd6,'Cs','aujp');
    case 'b87F2681x0': return street(0xd9d3bf,'Cw','ejp');
    case 'b87F2680x0': return street(0xccc9bb,'Ck','auGdm');
    case 'b87F1856x0': return street(0xd1cabb,'Rs','lj');
    case 'b87F1854x0': return street(0xd0c7b8,'Rs','ojK');
    case 'b87F2703x0': return street(0x929699,'Ns','-');
    case 'b87F2705x0': return street(0x777b80,'Ns','Hsp');
    case 'b87F1866x0': return street(0xd4ccb5,'Cg','aue');
    case 'b87F1867x0': return street(0xd2bc8e,'Mk','SudB');
    case 'b87F4539x0': return street(0xdbd6ce,'Pk','Hrauq');
    case 'b87F1823x2': return street(0xc9b696,'Dk','StHr');
    case 'b87F1832x0': return street(0xc1b8a5,'Bs','oaG');
    case 'b87F1828x2': return street(0xd3d2cc,'Rw','jpdW');
    case 'b87F3180x0': return street(0xd7d6cc,'Lk','aquj');
    case 'b87F3179x0': return street(0x969490,'Ms','a');
    case 'b87F2731x0': return street(0xa5acaf,'Ns','Hs');
    case 'b87F2868x0': return street(0xd9d9d2,'Pk','HwaqG');
    case 'b87F2828x0': return street(0xddded6,'Cw','Hgjdp');
    case 'b87F2829x0': return street(0xddded6,'Lk','jlp');
    case 'b87F2725x0': return street(0xdee0da,'Pk','adG');
    case 'b87F2724x0': return street(0xe1dfd5,'Bw','Htd');
    case 'b87F4138x2': return street(0xccc8bb,'Xs','Hgjq');
    case 'b87F4421x0': return street(0xd1d0c4,'Cw','SboGm');
    case 'b87F3493x0': return street(0xcbc5b8,'Ms','oW');
    case 'b87F3494x0': return street(0xded9cd,'Cs','dm');
    case 'b87F2692x0': return street(0xc9c3b5,'Rt','dpW');
    case 'b87F2693x0': return street(0xdeddd4,'Bw','SwHgKdp');
    case 'b87F2711x0': return street(0xd0cbbe,'Bw','audG');
    case 'b87F2713x0': return street(0x9d8976,'Ls','Skfdp');
    case 'b87F1860x0': return street(0x959498,'Ns','Hsau');
    case 'b87F1859x0': return street(0xb1b1a6,'Rs','oK');
    case 'b87F1575x0': return street(0xccc7bd,'Cw','ma');
    case 'b87F1573x0': return street(0xdbd2bd,'Cw','Hgqha');
    case 'b87F3340x0': return street(0xbcb9a9,'Rg','pdR');
    case 'b87F3503x0': return street(0xbdb9af,'Cs','Hgaue');
    case 'b87F3504x0': return street(0xcecabf,'Cb','Hgzoj');
    case 'b87F2830x0': return street(0xe2e1d8,'Cw','Hgalp');
    case 'b87F2831x0': return street(0xe3e1d9,'Xw','jlp');
    case 'b87F2832x0': return street(0xdfded5,'Lk','Swjdp');
    case 'b87F1812x0': return street(0xddcdb1,'Ct','mW');
    case 'b87F3339x0': return street(0xdbdbd4,'Rw','HgeWp');
    case 'b87F1851x0': return street(0xdcd7bc,'Cw','HgjeW');
    case 'b87F3193x0': return street(0xd4d1c6,'Ct','Swjq');
    case 'b87F1822x0': return street(0xcbbca0,'Cw','HrjW');
    case 'b87F3186x0': return street(0xd9d8d1,'Tw','oW');
    case 'b87F3184x0': return street(0xdddcd5,'Lw','jq');
    case 'b87F2668x0': return street(0xcec6b0,'Ck','dG');
    case 'b87F2659x0': return street(0xcfc9b6,'Rw','eGau');
    case 'b87F2658x0': return street(0xbbb6a5,'Rs','HgK');
    case 'b87F1869x0': return street(0xd3d0bf,'Bw','ao');
    case 'b87F3177x0': return street(0xd5d2c7,'Cs','Hgq');
    case 'b87F3176x0': return street(0xd9d4c6,'Ct','Hgaq');
    case 'b87F2809x0': return street(0xbf897e,'Lw','Skja');
    case 'b87F3332x0': return street(0xd4d4cc,'Bw','zjpa');
    case 'b87F3331x0': return street(0xdcd9ce,'Cs','aueWp');
    case 'b87F2818x0': return street(0xe2e2dc,'Lk','jlp');
    case 'b87F2819x0': return street(0xe0e0d9,'Xw','Swal');
    case 'b87F2820x0': return street(0xe2e0d8,'Xw','Hgla');
    case 'b87F4727x0': return street(0xd6d6ce,'Ds','aG');
    case 'b87F2847x0': return street(0xb6bcc0,'Xs','HbdU');
    case 'b87F2853x0': return street(0xb8b5a8,'Rs','q');
    case 'b87F2852x0': return street(0xc1b590,'Ms','SuxauW');
    case 'b87F2662x0': return street(0xd7d4c0,'Bw','aud');
    case 'b87F2660x0': return street(0xcbc5b1,'Ck','admp');
    case 'b87F2695x0': return street(0xd4cfbe,'Rs','SwdKp');
    case 'b87F2675x1': return street(0xd7d3c2,'Tw','zdB');
    case 'b87F663x3': return street(0x656f76,'Dk','V');
    case 'b87F2740x0': return street(0xd9d3c7,'Bw','d');
    case 'b87F2739x0': return street(0xe2decf,'Cw','eG');
    case 'b87F4548x0': return street(0xd9d5c6,'Cw','ao');
    case 'b87F3492x0': return street(0xbbb2a9,'Cw','Sux');
    case 'b87F3491x0': return street(0xc5bdb1,'Rs','Hg');
    case 'b87F1582x3': return street(0xd9d5cf,'Cs','Srjmau');
    case 'b87F3335x0': return street(0xe3dfd6,'Cg','Hujl');
    case 'b87F2876x2': return street(0x9fa2a3,'Rs','a');
    case 'b87F4525x0': return street(0xdfded7,'Tw','zeW');
    case 'b87F3343x0': return street(0xd8d7ce,'Ct','pW');
    case 'b87F546x2': return street(0x938c81,'Lk','Z');
    case 'b87F2133x0': return street(0xc6c1b5,'Ns','-');
    case 'b87F2134x0': return street(0xd5ccba,'Ck','HrmaU');
    default:return;
  }
}

// 由 nhLaneFront 分派 c87，整面自行畫，略過 nhObservedWall。
// F 是樓上的外緣，G 是底層的實際牆線。面向牆時 u=0 在畫面右側。
function nhLaneC87(F,G,gh,top,bf,trim) {
  if (!trim?.startsWith('c87') || gh<2.5 || top<gh || Math.min(F.L,G.L)<2) return;
  const L=F.L,W=G.L,M=L/2,C=W/2,n=Math.max(0,bf-1),dy=n?(top-gh)/n:0;
  const ink=[42,48,49],glass=[66,89,94],steel=[155,166,167],silver=[196,203,201];
  const pale=[224,220,205],white=[238,236,226],slate=[97,108,110];
  function skin(col,base=col) {
    G.face(C,.018,W-.02,.01,gh,base);
    if(n && dy>0) F.face(M,.019,L-.02,gh,top,col);
  }
  function floors(draw) {
    if (dy>0) for(let i=0;i<n;i++) draw(gh+i*dy,i,dy);
  }
  // 比例位置由各戶指定，窗籠及冷氣的近看構件只放在有記錄的窗格。
  function pane(R,x,w,a,b,d,rim=white,tint=glass,cols=2) {
    R.face(x,d,w,a,b,rim);
    R.face(x,d+.012,w-.12,a+.07,b-.07,tint);
    for(let j=1;j<cols;j++) R.face(x+w*(j/cols-.5),d+.024,.044,a+.06,b-.06,rim);
  }
  function grille(R,x,w,a,b,d,col=steel,count=6) {
    for(let j=0;j<count;j++) R.face(x+(w-.05)*(j/(count-1)-.5),d,.036,a,b,col);
    for(const y of [a,(a+b)/2,b-.045]) R.face(x,d+.011,w,y,y+.045,col);
  }
  function ac(x,a,w=.74) {
    F.box(x,.143,w,.221,a,a+.47,pale);
    F.face(x+.09*w,.265,w*.68,a+.06,a+.41,slate);
    for(let j=0;j<3;j++) F.face(x+.09*w,.276,w*.66,a+.12+j*.09,a+.141+j*.09,steel);
  }
  function shutter(x,w,col=steel,a=.04,b=gh-.45,d=.054) {
    G.face(x,d,w,a,b,col);
    for(let j=1;j<=8;j++) {
      const y=a+(b-a)*j/9;
      G.face(x,d+.012,w-.025,y,y+.022,slate);
    }
  }
  function awning(x,w,col,y=gh-.28) {
    G.box(x,.188,w,.328,y-.12,y,col);
    G.face(x,.365,w,y-.12,y-.084,ink);
  }
  const red=[155,69,52],green=[44,116,84],blue=[57,105,151],brown=[104,76,59],gold=[205,164,86];
  function strip(R,x,w,y,col,d=.076,h=.09) { R.face(x,d,w,y,y+h,col); }
  function post(R,x,w,a,b,col,d=.081){R.face(x,d,w,a,b,col)}
  function bars(x=C,w=W*.82,col=silver,y=gh-.37) {
    pane(G,x,w,.06,y,.042,col,ink);
    grille(G,x,w-.07,.1,y-.04,.092,col,Math.min(14,Math.ceil(w*2.6)));
  }
  function pot(x,y=.03,w=.43,d=.148) {
    G.face(x,d,w*.74,y,y+.28,red);
    G.face(x,d+.011,w,y+.28,y+.54,green);
    G.face(x-w*.09,d+.024,w*.54,y+.39,y+.68,[100,142,72]);
  }
  function ribs(R,x,w,a,b,col,d=.048,num=12) {
    for(let i=0;i<num;i++) R.face(x+((i+.5)/num-.5)*w,d,.032,a,b,col);
  }
  function row(i,y,h,x=M,w=L*.7,rim=white,tint=glass,cage=null) {
    pane(F,x,w,y+.22*h,y+.78*h,.053,rim,tint,i<4?3:2);
    if(cage && i<4) {
      grille(F,x,w,y+.2*h,y+.8*h,.157,cage,i<2?8:5);
      strip(F,x,w+.04,y+.19*h,cage,.173,.065);
    }
  }
  function arc(R,x,w,y,rise,col,d=.17) {
    for(let j=-4;j<=4;j++) {
      const y1=y+rise*Math.sqrt(1-(j/4.5)**2);
      R.face(x+j*w/9,d,w/9,y1-.09,y1+.025,col);
    }
  }
  function mesh(col=steel,w=L*.81,tint=glass) {
    floors((y,i,h)=>row(i,y,h,M,w,col,tint,col));
  }
  function pairs(col=white,tint=glass) {
    floors((y,i,h)=>{
      for(const x of [.29*L,.71*L])pane(F,x,L*.29,y+h*.31,y+h*.76,.059,col,tint,i<4?2:1);
    });
  }
  function slot(x,w,rim=steel,tint=ink,y=.08,cols=2) {
    pane(G,W*x,w*W,y,gh-.45,.048,rim,tint,cols);
  }
  function upper(rim=white,tint=glass,cage=null,w=.79,x=.5) {
    floors((y,i,h)=>row(i,y,h,L*x,L*w,rim,tint,cage));
  }
  function hood(col=steel) { awning(C,W-.09,col); }
  function hedge(x=.5,w=.92,h=1.18) {
    post(G,x*W,w*W,.05,.42,slate,.127);
    post(G,x*W,w*W,.42,h,[53,96,57],.13);
    for(let i=0;i<6;i++)post(G,(x-w/2+w*(i+.5)/6)*W,w*W*.14,h-.22,h+.08*(i%3),[78,122,65],.15);
  }
  function plants(...xs){for(const x of xs)pot(x*W)}
  function coil(x=.5,w=.89,col=steel){shutter(x*W,w*W,col)}
  function air(x=.5,i=0){if(n>i)ac(x*L,gh+i*dy+.12)}
  function sash(x,w,cl=steel){bars(x*W,w*W,cl)}
  switch(trim) {
    case 'c87GridPort': { // 米黃牆左小窗籠與方格鐵窗、綠色車棚
      skin([216,199,163]);
      mesh(silver);
      awning(C,W-.1,green);
      floors((y,i,h)=>{if(i===0)grille(F,.85*L,.21*L,y+.6,y+2.1,.2,silver,4)});
      G.face(C,.041,.84*W,.04,gh-.55,ink);
      break;
    }
    case 'c87GreenRun': { // 綠色橫窗、紅簷和窗旁冷氣
      skin([182,185,162]);
      floors((y,i,h)=>{row(i,y,h,L*.56,L*.69,green,[62,103,90]);if(i<2)ac(.115*L,y+.73)});
      awning(C,W-.08,red);
      pane(G,C,.86*W,.3,gh-.55,.05,green);
      break;
    }
    case 'c87SheetTeal': { // 淺黃浪板、藍布鐵棚與深青捲門
      skin([219,203,153]);
      ribs(F,M,L-.08,gh,top,[183,165,118]);
      shutter(C,W-.18,[31,76,80]);
      awning(C,W-.1,blue);
      strip(G,C,W-.13,gh-.53,blue,.37,.1);
      break;
    }
    case 'c87CementGate': { // 灰水泥牆與灰色鐵門
      skin([166,163,154]);
      bars(C,.76*W,slate);
      G.face(C,.119,.74*W,.11,gh*.52,steel);
      strip(G,C,.77*W,gh*.52,slate,.131);
      break;
    }
    case 'c87Chicken': { // 紅磚長窗籠、雞排茶飲米色招牌與紫圓燈箱
      skin([168,102,83]);
      mesh(ink);
      for(let i=-4;i<=4;i++){const w=.54*Math.sqrt(1-(i/4.5)**2);G.face(.43,.395,w,2.12+i*.06,2.18+i*.06,[112,65,135]);}
      break;
    }
    case 'c87Goods': { // 灰樓與黃藍生活百貨店招
      skin([172,169,159]);
      pairs(steel);
      strip(G,C,W-.08,gh-1.22,blue,.364,.15);
      break;
    }
    case 'c87SymPair': { // 米褐內院對稱小窗與冷氣、白棚拱籠
      skin([196,174,144]);
      pairs();
      ac(M,gh+.56);
      awning(C,W*.87,white);
      grille(G,W*.68,W*.41,.25,gh-.9,.11,silver);
      arc(G,W*.68,W*.41,gh-.92,.38,white);
      break;
    }
    case 'c87BlueTin': { // 水藍平房、鏽紅鐵棚銀格門與盆栽
      skin([141,196,203]);
      bars(C,W*.72,silver);
      awning(C,W-.075,red);
      ribs(G,C,W-.18,gh-.43,gh-.28,brown,.371);
      pot(.41);
      pot(W-.36);
      break;
    }
    case 'c87TV': { // 棕綠石材、黑石門洞與金色挑簷的電視台入口
      skin([117,104,88]);
      floors((y,i,h)=>{row(i,y,h,L*.5,L*.73,brown,[55,88,80]);strip(F,M,L-.09,y+.15,[74,90,76])});
      G.face(C,.028,W-.06,.03,gh,ink);
      for(const x of [.07*W,.93*W])post(G,x,.105*W,.03,gh,ink,.23);
      awning(C,W-.15,gold,gh-.1);
      break;
    }
    case 'c87TVBend': { // 轉角銀框與弧形綠玻璃橫帶
      skin([142,170,165]);
      floors((y,i,h)=>{for(let j=-2;j<=2;j++){const d=.14-.024*j*j;F.face(M+j*(L-.05)/5,d,(L-.05)/5,y+.12*h,y+.88*h,[63,110,101]);F.face(M+j*(L-.05)/5,d+.012,.057,y+.12*h,y+.88*h,silver)}strip(F,M,L-.04,y+.02,silver,.18,.115)});
      pane(G,C,W*.95,.08,gh-.12,.05,silver,[64,100,95],5);
      break;
    }
    case 'c87Mailbox': { // 白底紅磚柱、褐小棚退縮銀門與信箱
      skin([225,222,211]);
      for(const x of [.08*L,.92*L])post(F,x,.14*L,gh,top,red);
      pairs(steel);
      G.face(C,.042,W*.7,.02,gh-.22,ink);
      pane(G,C,W*.46,.08,gh-.57,.057,steel,silver);
      awning(C,W*.65,brown);
      for(let j=0;j<4;j++)strip(G,.14*W,.51,1+j*.2,steel,.102,.173);
      break;
    }
    case 'c87BrickPost': { // 網窗白磚牆與紅磚邊柱
      skin([228,224,211]);
      mesh(steel,L*.67);
      post(F,.1*L,.16*L,gh,top,red);
      post(G,.1*W,.16*W,.02,gh,red);
      pane(G,W*.57,W*.57,1.05,gh-.52,.065,white);
      grille(G,W*.57,W*.57,1.05,gh-.52,.12,slate);
      break;
    }
    case 'c87RedPlank': { // 後巷低矮紅鐵皮與木板牆
      skin([169,105,84]);
      G.face(C,.047,W-.08,.1,gh-.37,brown);
      ribs(G,C,W-.1,.11,gh-.38,[146,109,74],.062);
      awning(C,W-.11,red);
      F.face(M,.028,L-.04,gh,top,slate);
      break;
    }
    case 'c87YellowTin': { // 後巷兩層黃色浪板
      skin([211,188,117]);
      ribs(G,C,W-.09,.08,gh-.1,[164,144,92]);
      strip(G,C,W-.13,gh-.15,brown);
      ribs(F,M,L-.08,gh,gh+dy,[158,139,85]);
      F.face(M,.028,L-.04,gh+dy,top,slate);
      break;
    }
    case 'c87CourtPipe': { // 米色內院雙排小窗、冷氣與垂直管線
      skin([218,206,169]);
      pairs();
      post(F,M,.075,gh,top,steel,.103);
      floors((y,i,h)=>{if(i<3)ac(M+.43,y+.45)});
      post(G,C,.075,.06,gh,steel,.103);
      break;
    }
    case 'c87WhiteIron': { // 白橫鐵窗與底層灰柵門
      skin([220,220,211]);
      mesh(white);
      bars(C,W*.85,slate);
      break;
    }
    case 'c87Trellis': { // 橙灰磚凸鐵格花陽台與綠棚
      skin([181,121,86]);
      mesh(steel);
      floors((y,i,h)=>{strip(F,M,L-.07,y+.02,slate,.18,.33);for(const x of [.33*L,.56*L,.68*L])F.face(x,.186,.41,y+.36,y+.6,green)});
      awning(C,W-.14,green);
      break;
    }
    case 'c87GreyPort': { // 白格磚灰橫帶鐵窗綠棚、左車庫右深灰捲門
      skin([222,222,214]);
      mesh(silver);
      floors((y,i,h)=>strip(F,M,L-.07,y+.05,slate,.18,.23));
      G.face(.745*W,.04,.462*W,.06,gh-.43,ink);
      shutter(W*.25,W*.46,[72,78,80]);
      awning(C,W-.12,green);
      break;
    }
    case 'c87Repair': { // 米磚褐格、冷氣凸窗籠與灰浪板、綠簷波浪棚下棕色修鞋牌
      skin([205,192,171]);
      floors((y,i,h)=>{if(i===n-1)ribs(F,M,L-.08,y,y+h,steel);row(i,y,h,M,L*.4,slate,glass,ink);strip(F,M,L-.04,y+h*.8,brown);if(i<2)ac(.17*L,y+.83)});
      awning(C,W-.12,green);
      pane(G,C,W*.85,.1,gh-1.05,.067,ink);
      strip(G,C,W*.72,gh-1,brown,.103,.61);
      for(let j=0;j<12;j++)strip(G,W*(j+.5)/12,W*.072,gh-.59-.033*(j%2),pale,.376,.137);
      break;
    }
    case 'c87Flags': { // 米灰大白鐵窗籠、盆栽冷氣與彩旗鐵棚下銀捲門
      skin([180,169,154]);
      mesh(white);
      ac(L*.9,gh+.6);
      strip(F,M,L*.76,gh+dy+.57,green,.19,.19);
      shutter(C,W-.13,silver);
      awning(C,W-.09,steel);
      for(let j=0;j<7;j++)strip(G,W*(.23+j*.09),W*.081,gh-.78,[blue,white,red,green,gold][j%5],.176,.3);
      pot(W-.43);
      break;
    }
    case 'c87TwinMail': { // 褐磚梯間白框窗與小簷、雙門信箱紅階、左褐捲門
      skin([211,196,169]);
      post(F,L*.27,L*.52,gh,top,[101,88,81],.031);
      floors((y,i,h)=>{pane(F,L*.27,L*.21,y+h*.22,y+h*.75,.055);strip(F,L*.27,L*.26,y+h*.75,pale,.12);row(i,y,h,.76*L,.43*L,steel,glass,green)});
      shutter(.76*W,.43*W,brown);
      pane(G,.22*W,.32*W,.19,gh-.59,.05,slate,[106,94,84]);
      for(let i=0;i<4;i++)strip(G,.45*W,.1*W,.75+i*.32,steel,.093,.25);
      strip(G,.27*W,.52*W,.01,red,.122,.18);
      awning(.27*W,.52*W,[148,172,123]);
      break;
    }
    case 'c87Dent': { // 林牙醫白綠直招、藍灰捲門兩側盆栽、米磚雙褐帶鏽窗籠
      skin([209,191,172]);
      mesh(brown,.9*L,ink);
      for(let y of [.07,.24])strip(F,M,L-.06,gh+y,brown);
      shutter(C,W*.88,[78,93,98],.28,gh-1.04,.205);
      pot(.12*W,.03,.43,.28);
      pot(.84*W,.03,.43,.28);
      for(let i=0;i<3;i++)strip(G,C,W*.46,.01+i*.09,steel,.14-i*.02,.075);
      post(G,.26,.4,1.32,gh-.38,white,.24);
      for(let i=0;i<3;i++) strip(G,.26,.23,1.46+i*.36,green,.253,.24);
      break;
    }
    case 'c87PorchOak': { // 紅褐磚白直欄長陽台、黑玻璃窄門與木色捲門台階
      skin([173,126,112]);
      mesh(white,.93*L,ink);
      strip(F,M,L*.88,gh+.22,white,.058,.47);
      pane(G,W*.7,W*.44,.26,gh-.4,.055,brown,ink,3);
      shutter(W*.23,W*.39,[181,148,113],.26);
      strip(G,C,W-.09,.04,slate,.09,.21);
      awning(C,W-.07,slate);
      break;
    }
    case 'c87FanMail': { // 左綠棚白扇形窗、右褐梯間方窗紅棚不鏽鋼門春聯信箱
      skin([199,180,155]);
      post(F,L*.18,L*.35,gh,top,[132,92,81],.032);
      floors((y,i,h)=>{row(i,y,h,.68*L,.56*L,silver,ink,white);pane(F,.18*L,.2*L,y+.33*h,y+.72*h,.052);if(!i)arc(F,.68*L,L*.25,y+.58*h,.29,white)});
      post(G,C,W-.1,.02,gh,red,.03);
      for(let x of [.21,.74])pane(G,x*W,W*.35,.08,gh-.42,.05,slate,steel);
      awning(.21*W,.4*W,red);
      post(G,.33*W,.19,1.35,2.09,red,.101);
      for(let i=0;i<3;i++)strip(G,W*.21,.38,.88+i*.28,ink,.102);
      break;
    }
    case 'c87JadeGrill': { // 米灰小磚薄綠簷大小鐵窗、左欄窗外機、右銀門下綠格
      skin([204,197,178]);
      floors((y,i,h)=>{row(i,y,h,.24*L,.43*L,steel,ink,silver);row(i,y,h,.69*L,.2*L,steel,ink,silver);if(!i)ac(L*.54,y+h*.62)});
      bars(W*.23,W*.4);
      bars(W*.7,W*.23,slate);
      post(G,W*.23,W*.38,.18,1.29,[43,81,70],.12);
      grille(G,W*.23,W*.38,.18,1.29,.13,steel);
      awning(C,W-.09,[151,173,149]);
      post(G,W*.46,.12,.83,2.44,red,.151);
      G.box(W*.58,.14,.8,.2,1.91,2.46,pale);
      G.face(W*.6,.26,.41,2,2.39,slate);
      break;
    }
    case 'c87GardenPair': { // 兩跨封陽台左灰網右白框、側列小窗、暗梯口銀門綠籬
      skin([214,207,191]);
      floors((y,i,h)=>{row(i,y,h,.69*L,.38*L,steel,glass,i<2?steel:null);row(i,y,h,.34*L,.29*L,white,glass,i===0?silver:null);pane(F,L*.1,.12*L,y+h*.36,y+h*.72,.048,slate);if(!i)ac(.31*L,y+.06)});
      pane(G,.65*W,.26*W,.12,gh-.42,.049,slate,steel);
      post(G,.435*W,.14*W,.01,gh-.47,ink);
      bars(W*.2,W*.28);
      post(G,.07*W,.13*W,.07,1.31,green,.141);
      awning(C,W-.1,slate);
      break;
    }
    case 'c87AmberFrame': { // 粉橘外牆淺綠直帶黃框深窗、左側藍色遮棚
      skin([211,151,133]);
      post(F,L*.34,L*.65,gh,top,[225,203,97],.034);
      post(F,L*.72,L*.11,gh,top,[143,184,133],.036);
      floors((y,i,h)=>pane(F,L*.34,L*.5,y+.23*h,y+.75*h,.046,[65,101,115],ink));
      awning(.74*W,.48*W,[34,62,156]);
      post(G,.34*W,.59*W,.02,gh-.07,ink);
      break;
    }
    case 'c87SideLine': { // 白水泥側牆橫分縫、小鐵窗與灰直管
      skin([203,201,194]);
      floors((y,i,h)=>{strip(F,M,L-.05,y+.04,steel,.031,.045);row(i,y,h,L*.78,.14*L,slate,ink,slate)});
      post(F,L*.32,.11,gh,top,steel,.085);
      post(G,W*.32,.11,.03,gh,steel,.085);
      post(G,C,W-.1,.04,1.2,slate,.042);
      break;
    }
    case 'c87BronzeRail': { // 白磚咖線黃鏽欄杆、左暗門右橫鐵窗與盆花
      skin([224,221,206]);
      mesh([170,143,99],.79*L,ink);
      floors(y=>strip(F,M,L-.1,y+.25,brown));
      pane(G,.74*W,.29*W,.01,gh-.39,.05,pale,ink);
      pane(G,.28*W,.5*W,1.51,gh-.38,.052);
      grille(G,.28*W,.5*W,1.51,gh-.38,.09,steel);
      pot(W*.53);
      pot(W*.41);
      awning(C,W-.08,[136,175,149]);
      break;
    }
    case 'c87BronzeReturn': { // 紅磚凹帶白牆褐線、連續鏽金籠長簷橫鐵窗
      skin([218,217,206]);
      post(F,L*.74,L*.38,gh,top,[116,65,54],.039);
      mesh([174,148,103],L*.89,ink);
      floors(y=>strip(F,L*.3,L*.46,y+.25,brown));
      pane(G,C,.93*W,1.51,gh-.38,.052);
      grille(G,C,.93*W,1.51,gh-.38,.09,steel,9);
      strip(G,C,W-.06,1.14,brown);
      awning(C,W-.08,[136,175,149]);
      break;
    }
    case 'c87AmberCourt': { // 粉米磚藍綠玻璃陽台、弧形門棚矮牆
      skin([200,169,150]);
      floors((y,i,h)=>{for(let x of [.3,.72]){pane(F,x*L,L*.32,y+.12*h,y+.78*h,.05);post(F,x*L,L*.32,y+.1*h,y+.36*h,[94,147,155],.117);strip(F,x*L,L*.32,y+.36*h,ink,.13)}});
      bars(.66*W,.29*W,brown);
      arc(G,.66*W,.35*W,gh-.65,.34,pale);
      post(G,.25*W,.47*W,.04,1.49,[179,151,129]);
      break;
    }
    case 'c87FourUnits': { // 藍灰舊牆橫排四冷氣、下水泥灰小鐵窗與短簷
      skin([163,176,197]);
      mesh(brown,.5*L);
      for(let i=0;i<4;i++)ac((.17+.22*i)*L,gh+.08);
      post(G,C,W-.07,.02,gh,slate,.031);
      pane(G,.39*W,W*.42,1.18,1.98,.044);
      grille(G,.39*W,W*.42,1.18,1.98,.094,brown);
      awning(.39*W,W*.49,steel,2.11);
      break;
    }
    case 'c87RoseGarage': { // 粉磚白框凸窗旁小冷氣與銀灰簷褐捲門
      skin([204,167,175]);
      floors((y,i,h)=>{row(i,y,h,L*.58,.57*L,white);strip(F,.58*L,.57*L,y+.14*h,white,.095,.22);if(i<2)ac(.14*L,y+.35)});
      shutter(C,W*.89,[117,106,94]);
      awning(C,W-.08,steel);
      break;
    }
    case 'c87WalnutPair': { // 粉磚大白窗盒、左木橫條雙門花鐵欄與綠籬
      skin([211,172,182]);
      floors((y,i,h)=>{row(i,y,h,L*.34,L*.54,white,[135,168,166]);row(i,y,h,L*.81,.28*L,white,glass,i?silver:null)});
      pane(G,W*.72,.45*W,.12,gh-.4,.046,brown,ink);
      for(let i=0;i<9;i++)strip(G,.72*W,.42*W,.21+i*.26,[127,99,77],.094,.195);
      grille(G,W*.25,W*.43,1.17,gh-.4,.096,brown);
      post(G,W*.25,.43*W,.55,1.29,green,.138);
      pot(W*.45);
      break;
    }
    case 'c87NookMail': { // 白磚梯間橫窗、銀門左列信箱與左側白網窗
      skin([214,206,191]);
      floors((y,i,h)=>{pane(F,.36*L,.57*L,y+.35*h,y+.7*h,.046);row(i,y,h,.84*L,.23*L,steel,glass,steel)});
      pane(G,.36*W,.57*W,.15,gh-.35,.05,slate,steel);
      for(let j=0;j<4;j++)strip(G,W*.56,.49,.59+j*.31,ink,.092);
      awning(C,W-.09,steel);
      break;
    }
    case 'c87Herbal': { // 祐康中醫白底綠字、銀捲門、鏽色窗籠花架與垂葉
      skin([209,191,159]);
      mesh(brown,.9*L,ink);
      shutter(C,.92*W,steel,.06,gh-1.04,.205);
      post(F,L*.65,L*.24,gh+.39,gh+.9,green,.199);
      post(G,.28,.43,1.5,2.45,green,.26);
      break;
    }
    case 'c87RustSilver': { // 白磚黑框連窗小冷氣、鏽紅雨棚下銀捲與窄門
      skin([214,209,194]);
      floors((y,i,h)=>{row(i,y,h,L*.45,L*.55,ink,slate,!i?slate:null);pane(F,L*.87,L*.17,y+.32*h,y+.76*h,.047);if(i<3)ac(.76*L,y+.18)});
      shutter(.61*W,.74*W,steel);
      pane(G,.12*W,.18*W,.04,gh-.36,.044,slate,steel,1);
      post(G,.12*W,.18,1.7,2.11,red);
      awning(C,W-.08,red);
      break;
    }
    case 'c87RedPair': { // 紅雙門白柵綠棚植栽與右側梯間信箱
      skin([210,196,162]);
      upper(white,glass,white,.63,.65);
      upper(pale,slate,null,.15,.16);
      sash(.65,.61,white);
      slot(.16,.25,steel,slate);
      post(G,W*.64,.31*W,.09,2.42,[132,40,52],.117);
      for(let i=0;i<4;i++)strip(G,.24*W,.33,.71+i*.3,pale,.112);
      hood([117,162,136]);
      plants(.36);
      break;
    }
    case 'c87DoorLeaf': { // 米色橫鐵籠綠棚黑門與兩側白格柵窗
      skin([206,190,159]);
      mesh(silver);
      hood(pale);
      slot(.52,.24,ink,ink);
      post(G,.55*W,.09,.31,2.29,gold,.108);
      for(let x of [.2,.82])grille(G,W*x,.3*W,1.2,gh-.41,.112,white);
      plants(.3,.75);
      break;
    }
    case 'c87SquareScreen': { // 米磚黑網連窗黃腰線，銀格門春聯與綠簷
      skin([214,205,185]);
      mesh(ink);
      strip(F,M,.92*L,gh+.11,gold,.072,.28);
      slot(.67,.54,ink,slate,1.1,4);
      sash(.23,.24);
      strip(G,.23*W,W*.25,gh-.49,red,.124,.14);
      hood([92,132,118]);
      break;
    }
    case 'c87OchreFence': { // 綠罩窗籠及外機、雙銀門與短黃柵
      skin([191,174,144]);
      mesh(steel);
      air(.17);
      air(.31,1);
      sash(.78,.33);
      slot(.33,.47,ink,glass,1.38);
      ribs(G,.35*W,W*.51,.07,.65,gold,.143,13);
      hood(slate);
      break;
    }
    case 'c87BeefTerrace': { // 白棚植栽陽台、牛肉麵白底黑招及半開深捲門
      skin([197,158,126]);
      mesh(white);
      strip(F,M,.87*L,gh+.25,green,.198,.28);
      strip(F,M,.9*L,gh+1.94,white,.2,.13);
      shutter(.72*W,.47*W,ink,1.24,gh-1.04,.368);
      break;
    }
    case 'c87Ebony': { // 黑簷黑框落地門暖燈木階、白凸窗灰腰帶
      skin([171,136,109]);
      upper(white,[149,158,157]);
      floors(y=>strip(F,M,L-.06,y+.06,slate,.086,.31));
      slot(.5,.88,ink,[57,55,49],.18,4);
      hood(ink);
      strip(G,C,.93*W,.04,brown,.13,.14);
      for(let x of [.12,.86])post(G,x*W,.16,2.02,2.36,gold,.135);
      break;
    }
    case 'c87Tricolor': { // 橘磚左列方窗右青框百葉、下玻璃門藍紅黃三段色板
      skin([199,141,114]);
      floors((y,i,h)=>{pane(F,.7*L,.17*L,y+.36*h,y+.7*h,.044,brown,glass,1);pane(F,.24*L,.34*L,y+.28*h,y+.74*h,.053,ink,glass);strip(F,L*.24,L*.34,y+.19*h,[64,108,107],.086,.21)});
      slot(.71,.5,steel,slate,.15,4);
      slot(.22,.37,ink,glass,.15);
      for(let i=0;i<3;i++)strip(G,.49*W,.13*W,.15+i*(gh-.62)/3,[gold,red,blue][i],.109,(gh-.62)/3);
      strip(G,C,.92*W,.02,red,.155,.12);
      break;
    }
    case 'c87OchreShade': { // 灰水泥側牆雙外機、短黃簷與牆上電箱
      skin([153,148,142]);
      air(.35);
      air(.69);
      hood(gold);
      post(G,.25*W,.67,1.26,1.98,steel);
      strip(G,.25*W,.6,1.39,slate,.1);
      post(G,.35*W,.068,.03,1.24,slate);
      break;
    }
    case 'c87WaveGarden': { // 白磚弧陽台深欄、銀灰門柱球燈與綠籬
      skin([226,215,200]);
      floors((y,i,h)=>{pane(F,.36*L,.61*L,y+.24*h,y+.82*h,.043);pane(F,.83*L,.17*L,y+.31*h,y+.73*h,.055);for(let j=-1;j<=1;j++){let x=(.36+.2*j)*L;post(F,x,.2*L,y+.12*h,y+.34*h,pale,.19-.07*Math.abs(j));strip(F,x,.2*L,y+.35*h,ink,.207-.07*Math.abs(j))}});
      sash(.81,.29);
      hedge(.34,.6,1.62);
      post(G,.64*W,.23,.04,1.95,slate,.134);
      post(G,.64*W,.28,1.95,2.24,pale,.14);
      break;
    }
    case 'c87Seventeen': { // 橘紅磚白框窗、十七號黑柵綠弧頂信箱與石柱
      skin([180,114,85]);
      upper(white,glass,null,.54);
      sash(.49,.71,ink);
      arc(G,C,.93*W,gh-.66,.54,[142,170,111]);
      post(G,.38*W,.51,1.1,1.59,steel,.164);
      for(let x of [.09,.9]){post(G,x*W,.32,.02,2.11,slate,.12);post(G,x*W,.29,2.12,2.41,pale,.14)} plants(.09,.21);
      break;
    }
    case 'c87Nineteen': { // 十九號白框凸窗綠棚咖門、石柱白球燈與左花牆
      skin([169,109,86]);
      pairs();
      strip(F,L*.25,L*.41,gh+.4,white);
      sash(.32,.51,brown);
      arc(G,.33*W,.59*W,gh-.68,.56,[145,174,112]);
      hedge(.8,.34,1.46);
      post(G,.6*W,.31,.01,2,slate,.125);
      post(G,.6*W,.27,2.01,2.31,white,.146);
      post(G,.4*W,.53,1.16,1.57,steel,.157);
      plants(.7,.87);
      break;
    }
    case 'c87StoneLobby': { // 灰白石材與銀灰玻璃帷幕、中央金屬挑棚下台階大門
      skin([211,209,203]);
      floors((y,i,h)=>{strip(F,M,L-.05,y+.06,steel,.044);if(i>2)post(F,M,L-.15,y+.18,y+.88*h,[170,186,192],.045)});
      slot(.43,.65,slate,glass,.33,5);
      hood(slate);
      for(let j=0;j<3;j++)strip(G,W*.43,.67*W,.02+j*.1,steel,.139-j*.02,.075);
      post(G,.87*W,W*.13,.02,gh-.04,pale,.093);
      break;
    }
    case 'c87StrawCourt': { // 米黃銀籠窗綠籬、左白簷與豆花攤茅草頂布旗
      skin([214,200,164]);
      upper(white,glass,silver,.68,.6);
      upper(steel,slate,null,.13,.13);
      air(.32);
      sash(.37,.4);
      hedge(.35,.22,.83);
      hood(white);
      for(let i=0;i<5;i++)strip(G,.77*W,W*(.39-i*.065),1.95+i*.105,[192,158+i*5,106],.2,.105);
      post(G,.77*W,.86,.67,1.94,pale,.171);
      strip(G,.77*W,.46,1.48,[128,73,80],.194,.24);
      break;
    }
    case 'c87SmallPair': { // 白牆下雙小黑窗上銀網大籠、綠簷白直欄
      skin([199,195,187]);
      floors((y,i,h)=>{if(!i){for(let x of [.29,.69])pane(F,L*x,L*.22,y+.34*h,y+.71*h,.041,ink)}else row(i,y,h,M,.86*L,steel,ink,silver)});
      sash(.51,.82,white);
      hood([126,157,135]);
      break;
    }
    case 'c87Tarpaulin': { // 灰牆銀網窗上綠鐵籠、褐欄花盆藍白條布
      skin([164,157,144]);
      upper(pale,slate,steel,.65,.6);
      air(.16);
      sash(.5,.9,brown);
      hood(steel);
      post(G,C,.94*W,.03,1.45,blue,.168);
      ribs(G,.72*W,.46*W,.03,1.45,pale,.18,9);
      for(let i=0;i<7;i++)strip(G,.26*W,.46*W,.12+i*.19,pale,.182,.049);
      for(let x of [.2,.52,.78])pot(x*W,1.36);
      break;
    }
    case 'c87Flora': { // 左側花藝資材白招、扇形鐵籠下三冷氣與成排紙箱
      skin([200,181,154]);
      mesh(white);
      for(let x of [.15,.34,.53])air(x);
      arc(F,.6*L,.28*L,gh+1.58,.35,white,.19);
      for(let i=0;i<3;i++)post(G,(.25+i*.21)*W,.17*W,.05,1.68-i*.28,[166,137,102],.199);
      break;
    }
    case 'c87WineGate': { // 淺綠籠扇窗、深紅磚框銀雙門與右藤架
      skin([214,202,179]);
      mesh(silver);
      arc(F,M,L*.54,gh+1.52,.38,pale,.2);
      post(G,.56*W,.64*W,.03,2.41,[86,40,37],.038);
      slot(.56,.51,slate,steel);
      hedge(.14,.23,1.42);
      hood(steel);
      air(.89);
      break;
    }
    case 'c87CornerBrunch': { // 米灰高樓左綠底早午餐店，右錯層凸窗冷氣與黃直招
      skin([203,195,184]);
      floors((y,i,h)=>{row(i,y,h,.81*L,L*.31,steel);const x=(i%2?.29:.48)*L;pane(F,x,.18*L,y+h*.27,y+h*.77,.044);strip(F,x,.19*L,y+h*.19,pale,.137,.22)});
      air(.62);
      air(.6,1);
      post(G,.2*W,.45,1.4,gh-.19,gold,.185);
      break;
    }
    case 'c87WhitePort': { // 左側單列小窗與綠籬、右米黃窗籠外機白柱車棚
      skin([222,214,198]);
      upper(steel,ink,null,.15,.59);
      upper(silver,glass,steel,.32,.2);
      air(.28);
      hedge(.64,.59,1.43);
      awning(.19*W,.36*W,steel);
      post(G,.33*W,.11,.02,gh-.32,white,.12);
      slot(.16,.21,slate,ink,1.34);
      break;
    }
    case 'c87StoneWing': { // 灰石實牆分縫與車道左門框、上層黑欄木色格柵
      skin([167,165,163]);
      upper(slate,ink,steel,.83);
      strip(G,C,.97*W,1.13,slate);
      post(G,.16*W,.29*W,.02,gh-.35,slate);
      ribs(F,.22*L,.4*L,gh+.37,gh+1.91,[173,119,77],.189,8);
      break;
    }
    case 'c87OakDrive': { // 灰石車庫深開口上銅棕直格與銀欄
      skin([179,177,175]);
      upper(steel,ink,silver,.89);
      ribs(F,M,.87*L,gh+.37,gh+1.91,[184,128,83],.191,12);
      post(G,C,.92*W,.02,gh-.32,slate);
      post(G,C,.81*W,.03,gh-.55,ink,.098);
      strip(G,C,.55*W,gh-.73,gold,.113,.14);
      break;
    }
    case 'c87StonePlanter': { // 灰石方洞花槽、白灰橫梁細欄與門旁灌木
      skin([181,177,173]);
      upper(steel,ink,silver,.76);
      strip(F,M,L*.69,gh+.49,green,.172,.24);
      strip(G,C,.97*W,1.13,slate);
      hedge(.31,.49,1.31);
      break;
    }
    case 'c87Soap': { // 白底紅字手工皂店、雙銀捲門與灰磚小鐵窗
      skin([196,184,177]);
      upper(steel,glass,slate,.34,.27);
      upper(white,glass,null,.32,.71);
      coil(.25,.46);
      coil(.75,.46);
      break;
    }
    case 'c87Burger': { // 轉角早餐店黑招橘邊、白磚深框凸窗與窗下冷氣
      skin([203,189,185]);
      upper(ink,slate);
      air(.42);
      strip(G,C,W*.87,gh-1.12,[210,104,57],.33,.09);
      strip(G,C,.91*W,.02,slate,.203,.17);
      break;
    }
    case 'c87BurgerWing': { // 轉角早餐店右側小窗籠與白捲門黑橘簷
      skin([203,189,185]);
      upper(steel,slate,steel,.38);
      air(.76,1);
      coil(.57,.74,white);
      post(G,C,W-.08,gh-1.04,gh-.08,ink,.103);
      strip(G,C,.93*W,gh-1.12,[210,104,57],.131,.09);
      break;
    }
    case 'c87RubyLeaves': { // 米黃牆白拱籠與右側暗網、紅捲門前紅葉綠籬
      skin([208,191,153]);
      upper(white,glass,white,.41,.74);
      upper(slate,ink,ink,.39,.29);
      arc(F,.72*L,.24*L,gh+1.69,.37,white,.18);
      coil(.72,.27,red);
      slot(.43,.21);
      hedge(.41,.65,1.04);
      for(let i=0;i<6;i++)post(G,(.15+.1*i)*W,.29,.81,1.3+i%3*.11,[133,57,63],.167);
      break;
    }
    case 'c87BlindSilver': { // 白磚銀框連窗、銀灰捲門深紅磚簷
      skin([212,205,192]);
      upper(silver,slate,null,.91);
      coil(.49,.9,[130,126,119]);
      hood(red);
      break;
    }
    case 'c87BronzeStair': { // 咖色梯間方窗與冷氣、鋼門信箱旁米布篷
      skin([185,164,160]);
      upper(brown,slate,brown,.34,.74);
      upper(silver,glass,null,.39,.27);
      air(.72);
      post(G,C,.98*W,.04,gh,red,.033);
      slot(.71,.48,slate,steel);
      coil(.22,.37,slate);
      awning(.22*W,.42*W,pale);
      for(let i=0;i<3;i++)strip(G,W*.86,.39,.72+i*.31,ink,.109);
      post(G,.45*W,.31,1.27,1.74,green,.111);
      break;
    }
    case 'c87JadeVent': { // 白磚綠罩籠冷氣與銀扇形門、左綠磚排煙管
      skin([117,135,115]);
      post(F,.42*L,.5*L,gh,top,pale,.033);
      upper(green,ink,green,.51,.4);
      air(.57);
      slot(.33,.34,steel,slate);
      arc(G,.33*W,.32*W,1.94,.29,silver);
      sash(.62,.2);
      hood(green);
      post(G,.86*W,.15*W,.5,2.04,steel,.141);
      strip(G,.85*W,.26*W,2.04,slate,.145,.35);
      break;
    }
    case 'c87Kitchen': { // 右戶廚具店黑底白字、米磚白網窗與上層花盆架
      skin([206,190,167]);
      upper(silver,glass,silver,.48,.29);
      upper(white,glass,white,.21,.74);
      strip(F,.43*L,.65*L,gh+dy+.41,green,.182,.23);
      strip(F,.38*L,.33*L,gh+dy+.64,red,.187,.12);
      strip(G,C,W-.09,.02,brown,.173,.16);
      break;
    }
    case 'c87ClothesLine': { // 米黃牆長短窗籠與雙冷氣、長棚下藍白晾衣
      skin([214,199,167]);
      upper(white,glass,steel,.3,.29);
      upper(steel,glass,steel,.17,.7);
      air(.53);
      air(.69);
      hood([134,158,133]);
      slot(.34,.37,slate);
      for(let i=0;i<4;i++)post(G,W*(.6+.09*i),W*.071,1.77-i%2*.2,2.44,[blue,white,slate,ink][i],.18);
      break;
    }
    case 'c87Mint': { // 粉磚白鐵窗晾衣雙外機、米鏽浪板小窗與薄荷色門
      skin([195,136,120]);
      mesh(white);
      air(.59);
      air(.81);
      for(let i=0;i<3;i++)post(F,(.32+i*.105)*L,.34,gh+.83,gh+1.73,[silver,white,blue][i],.119);
      coil(.65,.65,[180,159,128]);
      slot(.18,.27,slate,[128,183,169]);
      grille(G,.68*W,.56,1.32,1.92,.125,ink,4);
      hood(pale);
      break;
    }
    case 'c87OldMint': { // 粉方磚兩排小鐵窗、下舊白牌淺綠泛潮牆與冷氣
      skin([202,144,128]);
      upper(brown,slate,brown,.24,.27);
      upper(steel,slate,steel,.27,.76);
      post(G,C,W-.04,.01,gh-.53,[157,182,162],.029);
      strip(G,C,W-.07,.03,[106,136,119],.058,.55);
      strip(G,C,W*.93,gh-.77,pale,.109,.61);
      G.box(.8*W,.172,.85,.21,1.68,2.28,steel);
      G.face(.8*W,.29,.45,1.76,2.19,slate);
      break;
    }
    case 'c87FernArch': { // 紅磚白框小窗雙外機與白拱蕨盆、右白凸窗綠罩黑玻璃雙門圓牌
      skin([165,86,70]);
      post(F,.204*L,.406*L,gh,top,pale,.03);
      upper(white,slate,steel,.19,.62);
      air(.6);
      air(.77);
      upper(white,glass,null,.37,.201);
      floors((y,i,h)=>{if(i){grille(F,.201*L,.37*L,y+h*.2,y+h*.77,.123,steel);strip(F,.2*L,.38*L,y+h*.8,[125,174,158],.14,.15)}});
      slot(.2,.357,ink,[37,32,38]);
      slot(.719,.52,white,ink);
      for(let x of [.515,.704,.893]){arc(G,x*W,.184*W,gh-.94,.41,white);pot(x*W,.48,.69)} hood(ink);
      for(let i=-2;i<=2;i++)strip(G,.076*W,.51-i*i*.061,2.18+i*.091,white,.149,.091);
      break;
    }
    case 'c87DullRoof': { // 灰樓白籠綠框外機、褐門灰浪板低簷與暗格窗
      skin([168,167,158]);
      upper(steel,slate,silver,.9);
      strip(F,M,.87*L,gh+.79*dy,green,.21,.14);
      air(.74);
      slot(.42,.31,brown,brown);
      pane(G,.8*W,.27*W,1.51,2.1,.064,slate,ink);
      hood(slate);
      plants(.13,.24);
      break;
    }
    case 'c87CloudGrid': { // 白磚長短鐵籠盆栽、藍白方磚鋼門扇拱與橫格窗
      skin([214,212,202]);
      upper(white,ink,silver,.65,.64);
      upper(pale,slate,null,.19,.16);
      air(.43);
      for(let x of [.46,.59,.71,.8])strip(F,x*L,.37,gh+.56,green,.193,.31);
      post(G,C,.99*W,.02,1.4,[157,179,198],.04);
      slot(.828,.24,steel,slate);
      arc(G,.828*W,.22*W,gh-.79,.26,steel);
      pane(G,.37*W,.61*W,1.43,gh-.52,.051,silver,glass);
      grille(G,.37*W,.6*W,1.45,gh-.53,.101,steel,10);
      hood(white);
      break;
    }
    case 'c87DentalStair': { // 牙醫右側褐磚梯間小窗與鋼門信箱、左段白磚綠罩銀籠
      skin([129,110,110]);
      post(F,.763*L,.468*L,gh,top,pale,.032);
      upper(steel,ink,silver,.415,.76);
      strip(F,.76*L,.44*L,gh+1.8*dy,[83,142,130],.19,.15);
      upper(brown,ink,null,.24,.267);
      slot(.256,.431,steel,[131,126,119]);
      for(let i=0;i<4;i++)strip(G,.385*W,.37,.65+.29*i,ink,.102,.1);
      slot(.755,.455,brown,slate);
      awning(.736*W,.49*W,pale);
      plants(.28);
      break;
    }
    case 'c87RustShed': { // 白灰牆長窗籠晾衣與外機、鏽紅浪板矮棚下白牆淡灰長窗
      skin([201,199,190]);
      mesh(steel,.89*L);
      air(.38);
      for(let i=0;i<3;i++)post(F,(.6+.092*i)*L,.26,gh+.92,gh+1.7,[silver,blue,white][i],.113);
      post(G,C,W-.04,.09,gh-.28,white,.032);
      pane(G,C,.91*W,1.17,gh-.67,.055,pale,steel,1);
      hood([132,76,53]);
      ribs(G,C,.96*W,gh-.38,gh-.28,pale,.371,15);
      break;
    }
    case 'c87RustShedEast': { // 灰帶小鐵窗雙外機白凸窗、鏽棚灰玻璃下牆磚漬
      skin([204,203,196]);
      post(F,.76*L,.41*L,gh,top,steel,.032);
      upper(brown,glass,steel,.25,.779);
      upper(white,glass,null,.32,.337);
      air(.65);
      air(.85);
      post(G,C,W-.04,.08,gh-.28,white,.032);
      pane(G,C,.94*W,1.16,gh-.65,.052,pale,[180,177,185],1);
      strip(G,C,.98*W,.06,[175,143,107],.062,.88);
      ribs(G,C,W-.12,.09,1.12,slate,.079,16);
      hood([136,72,49]);
      for(let x of [.17,.27,.79])post(G,W*x,.07,gh-.77,gh-.39,red,.112);
      break;
    }
    case 'c87Bulletin': { // 米黃磚兩列小網窗冷氣架、底層深小窗與綠罩雙格布告欄
      skin([190,178,155]);
      upper(steel,ink,steel,.31,.73);
      upper(pale,glass,steel,.295,.261);
      air(.811,2);
      air(.608,2);
      pane(G,.749*W,.29*W,1.42,2.61,.057,slate,ink);
      pane(G,.287*W,.37*W,1.24,2.51,.094,steel,[165,190,185]);
      awning(W*.29,W*.412,[86,136,127],2.74);
      for(let x of [.13,.435])post(G,x*W,.052,.02,1.23,steel,.11);
      break;
    }
    case 'c87GreenLetter': { // 米褐磚右戶窄窗掛冷氣、二樓簾窗下綠罩玻璃入口及磚柱綠信箱
      skin([196,180,156]);
      floors((y,i,h)=>{pane(F,M,L*(i?.56:.8),y+h*.27,y+h*.78,.052,steel,i?[100,137,132]:[174,194,199]);if(!i)ribs(F,M,.74*L,y+h*.3,y+h*.76,white,.083,11)});
      air(.723,1);
      slot(.52,.65,green,glass);
      hood([71,136,105]);
      post(G,.14*W,.42,.01,1.59,[165,143,108],.127);
      post(G,.14*W,.36,.48,1.09,green,.146);
      strip(G,.14*W,.24,.94,gold,.172,.09);
      break;
    }
    case 'c87BlindEave': { // 米色小磚無窗牆、灰頂與橫纜、右下鏽紅斜棚菱網
      skin([207,199,179]);
      strip(F,M,L-.04,top-.83,slate,.042,.8);
      strip(F,M,L-.04,gh+dy*.56,ink,.047,.036);
      strip(G,C,W-.03,.02,[145,133,111],.043,.13);
      sash(.12,.212,red);
      awning(.124*W,.24*W,red,gh-.15);
      break;
    }
    case 'c87GoldPanel': { // 米褐方磚交錯凸窗外機、黃直招與米棚玻璃門前修剪灌木
      skin([198,189,176]);
      floors((y,i,h)=>{const u=i%2?.66:.35;
      pane(F,L*u,.45*L,y+.31*h,y+.76*h,.092,slate,glass);strip(F,L*u,.46*L,y+.145*h,pale,.137,.16*h);
      pane(F,L*(1-u),.15*L,y+.33*h,y+.73*h,.051,steel,slate)});
      air(.85);
      slot(.52,.71,slate,ink,.08,4);
      awning(.51*W,.75*W,[174,149,103]);
      post(G,.126*W,.36,1.95,gh-.08,[230,193,73],.184);
      hedge(.838,.273,.81);
      break;
    }
    case 'c87MartReturn': { // 轉角便利店側面綠白藍招帶玻璃窗、上樓錯列窗台與成排冷氣
      skin([201,191,180]);
      floors((y,i,h)=>{const x=(i%2?.39:.56)*L;pane(F,x,L*.61,y+h*.32,y+h*.78,.06,steel,slate);strip(F,x,L*.64,y+.13*h,pale,.135,.19*h)});
      slot(.608,.726,steel,glass,.09,4);
      post(G,.61*W,.76*W,gh-1.01,gh-.18,white,.172);
      strip(G,.61*W,.76*W,gh-.4,green,.184,.219);
      strip(G,.61*W,.76*W,gh-1.02,blue,.184,.095);
      post(G,.118*W,.207*W,.1,gh,ink,.029);
      for(let i=0;i<4;i++){post(G,.115*W,.17*W,.84+i*.652,1.43+i*.652,steel,.112);post(G,.115*W,.117*W,.93+i*.652,1.34+i*.652,slate,.125)} hedge(.175,.306,.74);
      break;
    }
    case 'c87BlindAlley': { // 米白小磚側牆雙橫線、下緣潮痕與右側綠路牌、左側舊浪板
      skin([212,202,186]);
      strip(F,M,L-.04,gh+dy*.57,ink,.059,.037);
      strip(G,C,W-.02,2.17,slate,.062,.028);
      strip(G,C,W-.05,.03,[132,129,105],.05,.14);
      post(G,.081*W,.69,1.54,1.91,green,.073);
      for(let i=0;i<2;i++)strip(G,.081*W,.49,1.62+i*.13,pale,.081,.037);
      post(G,.916*W,.15*W,.36,2.53,[157,141,113],.068);
      ribs(G,.916*W,.15*W,.37,2.53,slate,.079,7);
      break;
    }
    case 'c87BlueEntry': { // 米褐磚綠簷長窗籠、晾衣盆栽、中央深色入口藍牌及右側紅棚
      skin([185,169,143]);
      floors((y,i,h)=>{for(const x of [.219,.783]){row(i,y,h,x*L,L*.39,steel,glass,i<3?silver:0);strip(F,x*L,.405*L,y+h*.81,i%2?green:pale,.21,.078)}pane(F,M,.135*L,y+h*.24,y+h*.7,.041,slate,ink)});
      sash(.785,.39);
      awning(.781*W,.41*W,green);
      slot(.5,.176,slate,ink);
      post(G,C,.353,gh-.67,gh-.34,[34,72,145],.143);
      sash(.219,.39,brown);
      awning(.22*W,.41*W,[181,95,79]);
      for(let j=0;j<4;j++)post(G,W*(.76+j*.049),.19,.17,1.09,[white,ink,red,steel][j],.197);
      plants(.395);
      break;
    }
    case 'c87SmallAwning': { // 米灰牆雙列小窗與深色窗籠、白框凸窗和冷氣、綠弧罩下黑欄矮牆
      skin([181,170,148]);
      floors((y,i,h)=>{const x=.29*L;row(i,y,h,x,.36*L,i===1?white:slate,glass,i===1?null:ink);pane(F,.713*L,L*.216,y+h*.44,y+h*.72,.058,slate,ink);strip(F,.713*L,.26*L,y+h*.73,slate,.143,.085)});
      air(.292,2);
      air(.72);
      post(G,C,W-.06,.04,.66,steel,.059);
      pane(G,C,W-.17,.66,gh-.5,.049,slate,ink);
      ribs(G,C,W-.18,.67,gh-.51,brown,.094,16);
      hood([50,77,73]);
      break;
    }
    case 'c87CableEnd': { // 停車格前米白細磚山牆右段素面、橫纜與近地明管及苔痕
      skin([205,198,175]);
      strip(G,C,W-.03,.09,[128,126,91],.062,.125);
      strip(G,C,W-.03,.69,slate,.083,.034);
      strip(G,C,W-.04,gh-.3,ink,.092,.04);
      strip(G,C,W-.04,gh-.38,brown,.094,.024);
      post(G,.032*W,.045,.69,gh-.32,slate,.108);
      break;
    }
    case 'c87BrownCivic': { // 二層褐磚寬頂簷窄直窗雙冷氣與長花台、下方白圍牆銀門
      skin([160,130,104]);
      floors((y,i,h)=>{post(F,M,L*.93,y+.07*h,y+.72*h,[99,75,57],.038);for(let j=0;j<8;j++)pane(F,(.094+j*.116)*L,L*.056,y+.12*h,y+.697*h,.064,brown,ink);
      F.box(M,.118,L-.06,.19,y+h*.72,y+h,[160,131,107]);
      F.box(M,.181,L*.91,.28,y,y+.125*h,[173,145,116]);
      for(let x of [.224,.357,.782])post(F,x*L,L*.105,y+.123*h,y+.214*h,[87,115,61],.145)});
      air(.277);
      air(.769);
      for(let x of [.18,.33,.485,.71,.846]){pane(G,x*W,W*.078,1.33,gh-.42,.045,brown,ink);
      grille(G,x*W,W*.078,1.38,gh-.45,.12,slate,4)} post(G,C,W-.06,.02,1.99,[218,216,203],.179);
      post(G,W*.877,W*.18,.02,1.94,steel,.201);
      break;
    }
    case 'c87HangingPots': { // 米白磚折窗紅細腰線、灰色二樓白框簾窗冷氣、棚下吊盆開口與右網門綠信箱
      skin([224,217,202]);
      floors((y,i,h)=>{if(!i)post(F,M,L-.03,y,y+h,[165,163,165],.032);for(let x of [.225,.722]){row(i,y,h,x*L,(x<.5?.385:.465)*L,!i?white:ink,!i?silver:glass,i===2?steel:null);if(!i)ribs(F,x*L,.352*L,y+h*.25,y+h*.75,pale,.096,8)} if(i)strip(F,M,L-.05,y+.891*h,[145,86,74],.083,.056)});
      air(.503);
      air(.512,1);
      slot(.662,.64,slate,ink,.04,1);
      sash(.167,.286);
      post(G,.242*W,.33,1,1.42,green,.19);
      hood(steel);
      for(let j=0;j<4;j++){let x=(.595+j*.101)*W;post(G,x,.018,gh-.84,gh-.26,ink,.242);post(G,x,.203,gh-.95,gh-.78,white,.254);post(G,x,.254,gh-.78,gh-.64,green,.257)} plants(.922,.807,.114);
      break;
    }
    case 'c87SkyCurtain': { // 長面藍反光帷幕細分格、底部退黑帶狹橫孔與雙層綠籬
      skin([129,154,186]);
      floors((y,i,h)=>{post(F,M,L-.08,y+.019,y+h-.019,i<2?[52,63,73]:i%2?[121,148,177]:[127,154,182],.041);strip(F,M,L-.06,y+h*.73,slate,.059,.042);if(i<2){post(F,M,L*.863,y+h*.218,y+h*.634,ink,.071);ribs(F,M,L*.862,y+h*.218,y+h*.634,slate,.084,9)}});ribs(F,M,L,gh,top,[69,86,102],.097,17);
      post(G,C,W-.03,.02,gh,[48,54,61],.033);post(G,C,.896*W,gh-1.11,gh-.391,[24,30,41],.062);hedge(.454,.887,1.763);post(G,.457*W,.882*W,.14,.727,[64,100,46],.178);slot(.95,.08,steel,[136,177,178]);
      break;
    }
    case 'c87SteelCore': { // 灰藍石板窄塔牆豎縫與樓層接縫、底部左側深門前綠籬
      skin([114,127,144]);
      floors((y,i,h)=>{strip(F,M,L-.02,y,[82,94,109],.049,.028);strip(F,M,L-.02,y+h*.5,[93,103,119],.049,.021)});
      for(let x of [.25,.5,.75]){post(F,x*L,.025,gh,top,[84,93,108],.065);post(G,x*W,.025,.02,gh,slate,.059)} slot(.839,.173,slate,ink,.05,1);hedge(.569,.841,1.719);post(G,.56*W,.863*W,.11,.69,[65,99,51],.185);
      break;
    }
    case 'c87RedLoop': { // 白小磚配紅磚折框與銀籠冷氣、底層雙藍灰簷銀門信箱和綠橫欄
      skin([209,207,202]);
      floors((y,i,h)=>{strip(F,.691*L,.285*L,y+h*.104,red,.042,.057*h);post(F,.811*L,L*.044,y+h*.161,y+h*.822,red,.042);post(F,.729*L,L*.115,y+h*.548,y+h*.822,red,.042);pane(F,.603*L,L*.153,y+h*.426,y+h*.788,.056,slate,ink);
      grille(F,.603*L,L*.151,y+h*.433,y+h*.78,.152,slate,4);row(i,y,h,.252*L,L*.483,slate,ink,i?slate:pale)});
      air(.609);air(.219,1);
      post(G,.783*W,.087*W,.02,gh,red,.059);slot(.616,.185,steel,slate);grille(G,.616*W,.157*W,1.33,gh-.49,.149,steel,6);for(let j=0;j<4;j++)post(G,.739*W,.22,.74+.37*j,.986+.37*j,slate,.125);slot(.396,.145,steel,ink);pane(G,.172*W,.287*W,1.19,gh-.45,.079,slate,[110,156,136]);for(let j=0;j<4;j++)strip(G,.172*W,.289*W,1.26+j*.264,steel,.123,.045);awning(.673*W,W*.355,[117,144,153]);awning(.247*W,W*.46,[117,144,153]);post(G,.96*W,.054,.02,gh,slate,.098);
      plants(.159);
      break;
    }
    case 'c87GemCorner': { // 轉角紅磚小方窗與外機、鏽綠浪板棚下玉峰珠寶銀樓紅招黃帶金飾櫥窗
      skin([177,109,88]);
      floors((y,i,h)=>{const x=L*.662;pane(F,x,L*.387,y+h*.314,y+h*.716,.066,steel,i?glass:silver);if(i===1)grille(F,x,L*.386,y+h*.31,y+h*.726,.141,ink,5);if(i===0)ribs(F,x,L*.344,y+h*.342,y+h*.694,pale,.11,11)});
      air(.55);
      air(.651,2);
      air(.651,3);
      F.box(M,.193,L-.08,.309,gh+.018,gh+.377,[156,155,134]);ribs(F,M,L-.12,gh+.021,gh+.373,[122,120,101],.354,18);strip(F,M,L-.06,gh+.36,brown,.371,.072);strip(G,C,W-.157,gh-1.191,[225,182,64],.383,.145);
      break;
    }
    case 'c87RustFold': { // 米褐磚白窗籠黑框窗花台雙冷氣、鏽紅浪棚下灰磚銀門小鐵窗
      skin([179,165,142]);
      floors((y,i,h)=>{row(i,y,h,M,L*.907,i?ink:white,i?slate:ink,i===1?null:i?brown:white);if(i===1){strip(F,.757*L,.383*L,y+.164*h,brown,.152,.17);for(let j=0;j<4;j++)post(F,(.608+j*.092)*L,.19,y+.166*h+.17,y+.166*h+.45,green,.189)}});air(.183,1);air(.4,1);
      post(G,C,W-.04,.03,gh,[184,181,169],.031);for(let j=1;j<16;j++)strip(G,C,W-.052,j*gh/16,slate,.037,.015);slot(.236,.263,steel,slate);grille(G,W*.236,.219*W,1.27,gh-.51,.119,steel,7);pane(G,W*.563,.23*W,1.34,gh-.42,.071,slate,ink);grille(G,W*.563,.226*W,1.36,gh-.45,.118,steel,6);sash(.852,.241,slate);hood([156,78,53]);ribs(G,C,W-.101,gh-.399,gh-.281,brown,.38,19);plants(.414,.914);
      break;
    }
  }
}

// 洲子街與瑞光路一帶。牆上的位置從街景左緣量起，F 是樓上，G 在騎樓內。
function nhLaneD87(F,G,gh,top,bf,trim) {
  const steel=[181,188,190], ink=[43,51,55], stone=[128,128,135], ivory=[217,216,207];
  const leaf=[69,107,45], blue=[68,99,122], jade=[77,125,125], silver=[193,200,200];
  const band=(f,a,b,y,t,v,col)=>f.face(f.L*(1-(a+b)/2),v,f.L*(b-a),y,t,col);
  const lip=(f,a,b,y,t,v,d,col)=>f.box(f.L*(1-(a+b)/2),v,f.L*(b-a),d,y,t,col);
  function panes(f,a,b,y,t,v,col,count,frame=steel){
    const dx=(b-a)/count;
    band(f,a,b,y,t,v,frame);
    for(let j=0;j<count;j++) band(f,a+(j+.035)*dx,a+(j+.965)*dx,y+.051,t-.051,v+.012,col);
  }
  function floors(fn) {
    const h=(top-gh)/(bf-1);
    for(let i=0;i<bf-1;i++) fn(gh+i*h,h,i);
  }
  function lobby(col,n) {
    band(G,0,1,0,gh,.022,col);
    panes(G,.045,.955,.11,gh-.28,.055,jade,n,ink);
    lip(G,.015,.985,gh-.26,gh-.14,.28,.46,col);
  }
  function hedge(a,b) {
    lip(G,a,b,.02,.37,.22,.39,stone);
    lip(G,a+.012,b-.012,.37,.77,.225,.32,leaf);
  }
  if(trim==='d87Pier'||trim==='d87Side'||trim==='d87Bistro'){
    const side=trim==='d87Side', shop=trim==='d87Bistro';
    const grey=shop?[110,109,111]:[93,103,109], n=side?6:shop?5:2;
    band(G,0,1,0,gh,.025,grey);
    panes(G,.05,.95,.33,gh-.46,.052,ink,n,stone);
    if(shop){
      panes(G,.56,.86,.04,gh-.52,.09,[66,46,38],4,[123,69,42]);
      lip(G,.53,.89,gh-.52,gh-.28,.31,.51,[107,54,45]);
      hedge(.89,.99);
    }
    if(!side&&!shop) for(const x of [.02,.77]) lip(G,x,x+.21,0,gh,.238,.36,grey);
    floors((y,h,i)=>{
      band(F,0,1,y,y+h,.026,grey);
      band(F,0,1,y+.48*h,y+.48*h+.024,.046,ink);
      if(!side&&!shop) panes(F,.11,.89,y+.02,y+h-.02,.057,[43,61,73],2,ink);
      else for(let j=0;j<n;j++){
        const x=(j+.5)/n, dx=(side?.155:.323)/n;
        band(F,x-dx,x+dx,y+.18*h,y+.85*h,.064,ink);
        if(shop){
          if(i===2) for(let k=0;k<4;k++) band(F,x-dx,x+dx,y+(.25+.14*k)*h,y+(.26+.14*k)*h,.09,steel);
          else panes(F,x-dx,x+dx,y+.24*h,y+.71*h,.088,[80,81,76],2,steel);
          lip(F,x-dx,x+dx,y+.11*h,y+.18*h,.084,.12,stone);
        }
      }
    });
    return;
  }
  if(trim==='d87Arc'||trim==='d87Crab'||trim==='d87Mirror'){
    const sandstone=[181,157,129], arc=trim==='d87Arc', crab=trim==='d87Crab';
    if(arc){
      band(G,0,1,0,gh,.04,sandstone);
      for(let j=1;j<5;j++) band(G,0,1,gh*j/5,gh*j/5+.025,.06,stone);
      hedge(.01,.99);
    }else if(!crab){
      panes(G,0,1,.1,gh-.06,.04,[75,97,88],5,steel);
      band(G,.04,.96,2.32,2.4,.083,steel);
      hedge(.08,.75);
    }
    floors((y,h,i)=>{
      if(arc&&i===0){
        band(F,0,1,y,y+h,.03,sandstone);
        panes(F,.13,.87,y+h*.26,y+h*.75,.05,[49,61,75],2,stone);
        lip(F,0,1,y+.81*h,y+.86*h,.12,.17,sandstone);
      }else if(crab){
        band(F,0,1,y,y+h,.035,i===0?[96,65,55]:[184,171,159]);
        panes(F,.23,1,y+h*.2,y+h*.86,.064,[53,95,91],i?2:3,ink);
        if(!i) lip(F,0,1,y+h*.89,y+h,.134,.19,stone);
      }else{
        panes(F,arc?0:.16,1,y,y+h,.04,arc?[42,66,96]:[122,147,164],arc?3:4,ink);
        if(arc) for(const k of [.18,.4]) lip(F,0,1,y+k*h,y+k*h+.08,.12,.17,steel);
        else{
          band(F,0,.16,y,y+h,.06,stone);
          band(F,.16,1,y,y+.23*h,.061,stone);
          lip(F,0,.16,y+.12*h,y+.21*h,.21,.34,steel);
        }
      }
    });
    return;
  }
  if(trim==='d87Tech'||trim==='d87Gym'){
    const gym=trim==='d87Gym';
    panes(G,0,1,0,gh,.02,[46,67,81],gym?15:9,steel);
    band(G,.005,.93,gh-.99,gh-.93,.055,steel);
    band(G,.005,.93,.09,.17,.058,stone);
    if(gym){
      // 健身房兩側玻璃能看見器材。深灰扶手、紅色坐墊、吧台與落地窗立柱。
      for(const a of [.045,.178,.312,.445,.848]){
        lip(G,a,a+.006,.06,gh-.09,.094,.13,steel);
        band(G,a+.018,a+.09,.22,.31,.073,ink);
        band(G,a+.039,a+.046,.31,.82,.078,ink);
        band(G,a+.024,a+.063,.82,.92,.081,[152,45,38]);
        band(G,a+.075,a+.083,.31,1.32,.083,ink);
        band(G,a+.064,a+.092,1.32,1.39,.089,steel);
      }
      band(G,.014,.534,gh-.86,gh-.18,.104,[103,29,34]);
      band(G,.147,.362,gh-.86,gh-.18,.125,ink);
      for(const a of [.023,.185,.404]){
        band(G,a,a+.092,gh-.66,gh-.59,.137,silver);
        band(G,a+.013,a+.078,gh-.49,gh-.445,.137,silver);
      }
      lip(G,.935,1,0,gh,.19,.29,ink);
      for(let i=0;i<6;i++) band(G,.8,.93,gh-.89+i*.14,gh-.84+i*.14,.12,steel);
    }else{
      for(const x of [.05,.35,.62,.92]) lip(G,x,x+.03,0,gh,.23,.36,steel);
      hedge(.03,.32);
      hedge(.64,.95);
    }
    floors((y,h,i)=>{
      if(gym){
        const n=16;
        for(let j=0;j<n;j++){
          const x=j/n;
          band(F,x,x+1/n,y,y+h,.034,j%2?[50,65,82]:[96,115,137]);
          band(F,x,x+.007,y,y+h,.067,ink);
        }
        band(F,0,1,y,y+.055,.087,ink);
        band(F,0,1,y+.58*h,y+.58*h+.036,.087,ink);
      }else{
        panes(F,0,1,y,y+h,.035,i?jade:blue,18,steel);
        for(const k of [.18,.36]) band(F,0,1,y+k*h,y+k*h+.077,.077,ink);
        for(const x of [0,.84]) lip(F,x,x+.16,y+.06,y+.2,.32,.53,steel);
      }
    });
    if(gym) for(let j=1;j<16;j+=2) lip(F,j/16-.004,j/16+.004,gh,top,.128,.18,ink);
    return;
  }
  if(trim==='d87Turquoise'){
    const aqua=[74,151,143];
    panes(G,0,1,.4,gh-.56,.025,ink,10,steel);
    for(let j=0;j<9;j++) band(G,.01,.99,.54+j*.25,.56+j*.25,.08,ivory);
    hedge(.03,.92);
    lip(G,.01,.99,gh-.58,gh-.18,.29,.49,aqua);
    floors((y,h,i)=>{
      band(F,0,1,y,y+h,.029,steel);
      for(const x of [.06,.335,.555]){
        lip(F,x,x+.18,y+h*.17,y+h*.84,.17,.28,ivory);
        panes(F,x+.008,x+.172,y+h*.21,y+h*.81,.32,[79,90,91],3,i%2?ivory:ink);
      }
      if(i%3===2){
        for(let j=0;j<6;j++) band(F,.3,.78,y+h*(.18+j*.117),y+h*(.19+j*.117),.384,steel);
        lip(F,.3,.78,y+h*.85,y+h*.89,.25,.45,stone);
      }else lip(F,.485,.54,y+.03*h,y+.18*h,.22,.33,ivory);
    });
    return;
  }
  if(['d87Fins','d87Edge','d87Wing','d87Frame'].includes(trim)){
    const edge=trim==='d87Edge', n=edge?3:10;
    panes(G,0,1,.08,gh,.034,[47,72,82],n,ink);
    if(edge) hedge(.47,.96);
    if(trim==='d87Wing'){
      lip(F,0,.15,gh,top,.16,.23,ivory);
      lip(G,.02,.9,.02,.46,.23,.39,ink);
      lip(G,.05,.87,.46,.82,.22,.33,leaf);
    }
    if(trim==='d87Frame'){
      const end=gh+2*(top-gh)/(bf-1);
      for(const x of [.01,.91]){
        lip(G,x,x+.08,0,gh-1.06,.25,.46,ivory);
        lip(G,x,x+.08,gh-1.06,gh,.18,.30,ivory);
        lip(F,x,x+.08,gh,end,.25,.46,ivory);
      }
      lip(F,.01,.99,end,end+.35,.25,.46,ivory);
    }
    floors((y,h,i)=>{
      panes(F,0,1,y,y+h,.033,i===0?[63,85,90]:edge?[110,134,143]:[134,158,176],n,edge?steel:ink);
      for(const r of [.2,.68]) band(F,0,1,y+h*r,y+h*r+.042,.069,edge?steel:ink);
      if(trim==='d87Fins') for(let j=0;j<3;j++){
        const x=(j*3+1+Math.floor(i/3)%2)/10;
        lip(F,x-.005,x+.005,y,y+h,.12,.15,silver);
      }
    });
    if(edge){
      lip(F,.82,1,gh,top,.15,.21,ivory);
      lip(G,.08,.16,.04,gh,.14,.18,ivory);
    }
    return;
  }
  if(trim==='d87Bank'){
    const rock=[166,143,129];
    band(G,0,1,0,gh,.026,rock);
    panes(G,.205,.795,.48,gh-.3,.05,jade,2,ink);
    for(const y of [1.34,2.17]) band(G,.21,.79,y,y+.07,.094,ink);
    lip(G,0,1,.02,.31,.12,.18,rock);
    floors((y,h,i)=>{
      band(F,0,1,y,y+h,.026,rock);
      const a=i?.066:.205;
      panes(F,a,1-a,y+.09*h,y+h*.68,.05,i?[67,116,119]:jade,i?3:2,ink);
      if(i===0){
        lip(F,.15,.85,y+h*.7,y+h*.76,.124,.16,stone);
        lip(F,.43,.57,y+h*.7,y+h*.87,.17,.23,rock);
        lip(F,0,1,y+h*.9,y+h,.19,.33,rock);
      }
    });
    return;
  }
  if(trim==='d87Boxes'){
    band(G,0,1,0,gh,.024,ink);
    lip(G,0,1,gh-.52,gh-.31,.28,.48,steel);
    hedge(.01,.42);
    floors((y,h,i)=>{
      band(F,0,1,y,y+h,.022,[175,161,141]);
      for(const j of [0,1]){
        const x=.016+j*.5, grille=(i+j)%2===0;
        lip(F,x,x+.47,y+.23*h,y+.88*h,.16,.26,grille?stone:ivory);
        panes(F,x+.012,x+.458,y+.26*h,y+.86*h,.306,ink,4,grille?stone:ivory);
        if(grille){
          for(let k=0;k<5;k++) band(F,x,x+.47,y+(.27+k*.114)*h,y+(.287+k*.114)*h,.35,steel);
          lip(F,x,x+.47,y+h*.88,y+h*.92,.24,.41,[78,130,109]);
        }
      }
      if(i%3!==2) lip(F,.31,.45,y+.04*h,y+.218*h,.215,.36,ivory);
    });
    return;
  }
  if(trim==='d87Guard'||trim==='d87White'){
    const booth=trim==='d87Guard';
    band(G,0,1,0,gh,.02,booth?steel:ivory);
    panes(G,booth?.22:.11,booth?.72:.96,booth?.13:.87,gh-.72,.044,booth?[62,60,50]:[100,111,106],booth?3:5,stone);
    lip(G,0,1,gh-.59,gh-.07,.27,.43,booth?silver:ivory);
    band(G,0,1,gh-.67,gh-.60,.064,stone);
    hedge(.04,.94);
    return;
  }
  if(trim==='d87Yellow'||trim==='d87Blue'||trim==='d87Strip'){
    const grey=trim==='d87Yellow', stripe=trim==='d87Strip', columns=grey?5:stripe?6:3;
    lobby(grey||stripe?stone:ink,grey?9:stripe?10:3);
    floors((y,h,i)=>{
      band(F,0,1,y,y+h,.02,grey?stone:stripe?steel:ink);
      if(grey){
        panes(F,.015,.985,y+.10*h,y+.84*h,.055,i%3?jade:[75,112,110],5,ink);
        // 玻璃上半截較亮，壓低窗下緣，石柱接縫對齊腰板。
        band(F,.018,.982,y+.095*h,y+.28*h,.082,[37,71,71]);
        band(F,.018,.982,y+.73*h,y+.82*h,.083,[53,86,86]);
        for(let j=0;j<5;j++){
          const x=.024+j*.19;
          band(F,x+.091,x+.097,y+.1*h,y+.84*h,.09,ink);
          band(F,x+.018,x+.036,y+.1*h,y+.84*h,.096,[73,102,102]);
        }
        for(let j=0;j<=5;j++){
          const x=.024+j*.19;
          lip(F,x-.018,x+.018,y,y+h,.142,.15,stone);
          band(F,x-.018,x+.018,y+.91*h,y+.91*h+.023,.223,[78,83,89]);
        }
      }else{
        const wide=stripe&&i>0;
        panes(F,wide?.425:0,1,y+.04,y+h-.08,.061,wide||i===0?jade:blue,columns,ink);
        band(F,0,1,y+.68*h,y+.7*h,.082,ink);
        if(wide) panes(F,.041,.38,y+.26*h,y+h-.1,.092,jade,3,stone);
      }
    });
    if(grey){
      band(G,.049,.951,.12,gh-.28,.079,[46,76,76]);
      for(let j=0;j<=10;j++) band(G,.05+j*.089,.058+j*.089,.09,gh-.24,.116,ink);
      band(G,.05,.95,.84,.91,.118,steel);
      band(G,.05,.95,gh-.82,gh-.72,.122,ink);
      panes(G,.411,.585,.03,gh-.72,.136,[30,56,62],2,steel);
      for(const x of [.482,.508]) lip(G,x,x+.004,.91,1.55,.22,.072,ivory);
      for(const a of [.102,.832]){
        lip(G,a,a+.042,.03,gh*.65,.32,.43,[211,153,45]);
        band(G,a,a+.042,.03,.16,.548,ink);
        band(G,a+.004,a+.038,gh*.49,gh*.58,.546,[94,75,44]);
        band(G,a+.006,a+.036,.44,.53,.547,ivory);
      }
      lip(G,.03,.97,gh-.45,gh-.3,.39,.7,[89,98,104]);
      for(let j=0;j<6;j++) lip(G,.073+j*.169,.077+j*.169,gh-.30,gh,.34,.57,silver);
    }else if(stripe){
      lip(G,.53,.92,gh-.86,gh-.48,.31,.48,[162,51,49]);
      for(let j=0;j<11;j++) band(G,.54+j*.035,.555+j*.035,gh-.85,gh-.49,.558,ivory);
      hedge(.08,.19);
    }else{
      for(const x of [0,.88]) lip(G,x,x+.12,0,gh-.31,.19,.26,ink);
    }
    return;
  }
  const pink=trim==='d87Pink',salmon=[189,141,132],mint=[159,185,157];
  band(G,0,1,0,gh,.02,pink?salmon:steel);
  panes(G,.04,.96,.47,gh-.46,.05,ink,pink?4:8,ivory);
  if(!pink) lip(G,.025,.975,gh-.42,gh-.18,.23,.38,mint);
  hedge(.02,.72);
  if(pink){
    for(let i=0;i<16;i++) band(G,.02+i*.061,.027+i*.061,.21,1.34,.44,[16,24,26]);
    for(const y of [.28,1.22]) band(G,.01,.993,y,y+.046,.454,ink);
    band(G,.04,.96,gh-.93,gh-.86,.086,ivory);
    band(G,.798,.815,.71,1.36,.098,silver);
  }
  floors((y,h,i)=>{
    band(F,0,1,y,y+h,.023,pink&&i===0?salmon:ivory);
    if(pink){
      const seam=i?[176,179,172]:[151,115,106];
      for(let k=1;k<=11;k++) band(F,0,1,y+h*k/12,y+h*k/12+.015,.027,seam);
      for(let k=1;k<14;k++) band(F,k/14,k/14+.002,y,y+h,.031,seam);
    }
    if(pink&&i===0){
      panes(F,.06,.94,y+.25*h,y+.78*h,.06,ink,3,stone);
      band(F,.06,.94,y+.64*h,y+.66*h,.08,steel);
      lip(F,.048,.952,y+.211*h,y+.25*h,.134,.18,stone);
    }
    else for(const x of [.055,.535]){
      lip(F,x,x+.41,y+.155*h,y+.824*h,.15,.24,stone);
      panes(F,x+.02,x+.39,y+.17*h,y+.81*h,.276,pink?jade:ink,3,pink?ink:silver);
      if(pink){
        band(F,x+.01,x+.4,y+.65*h,y+.678*h,.302,ink);
        band(F,x+.01,x+.4,y+.175*h,y+.206*h,.302,ink);
      }else for(let j=0;j<6;j++) band(F,x+.015,x+.395,y+(.21+j*.1)*h,y+(.219+j*.1)*h,.306,ivory);
    }
  });
}
