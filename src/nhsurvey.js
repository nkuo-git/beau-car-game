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
  // 這幾段一樓貼著巷道或行人轉角。只縮門前護欄、花台等的深度，保留樓上陽台的挑出量。
  if (/^[a-f]92F/.test(trim)) {
    const scale={
      e92F339x3:.22,e92F339x4:.21,e92F2988x0:.2,e92F2987x0:.25,
      a92F355x1:.29,a92F3242x0:.33,a92F3243x0:.45,a92F3244x0:.55,
      a92F3245x0:.5,a92F3246x0:.4,a92F3247x0:.8,a92F3248x0:.83,
      a92F3249x0:.5,a92F3251x0:.58,c92F1771x0:.3,d92F346x15:.35,
      c92F1764x0:.5,c92F1767x0:.44,c92F1770x0:.55,c92F1776x0:.4,
      a92F1463x3:.21,a92F4435x0:.4,c92F1773x0:.43,
      d92F1474x3:.31,d92F1486x0:.32,d92F1487x0:.4,
      d92F1488x0:.42,d92F1489x0:.42,d92F1490x0:.35
    }[trim];
    if (scale) {
      const wall=G;
      G={...wall,
        face(u,v,w,lo,hi,col) { wall.face(u,v*scale,w,lo,hi,col); },
        box(u,v,w,d,lo,hi,col) { wall.box(u,v*scale,w,d*scale,lo,hi,col); }
      };
    }
  }
  if (/^[ade]92F/.test(trim)) return nhLaneC91(F,G,gh,top,bf,trim);
  if (trim.startsWith('b92F')) return nhLaneB91(F,G,gh,top,bf,trim);
  if (trim.startsWith('c92F')) return nhLaneC92(F,G,gh,top,bf,trim);
  if (trim.startsWith('f92F')) return nhLaneF92(F,G,gh,top,bf,trim);
  if (trim.startsWith('a91F')) return nhLaneA91(F,G,gh,top,bf,trim);
  if (trim.startsWith('b91F')) return nhLaneB91(F,G,gh,top,bf,trim);
  if (trim.startsWith('c91F')) return nhLaneC91(F,G,gh,top,bf,trim);
  if (trim.startsWith('a88')) return nhLaneA88(F,G,gh,top,bf,trim);
  if (trim.startsWith('b88')) return nhLaneB88(F,G,gh,top,bf,trim);
  if (trim.startsWith('c88')) return nhLaneC88(F,G,gh,top,bf,trim);
  if (trim.startsWith('d88')) return nhLaneD88(F,G,gh,top,bf,trim);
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

// 由 nhLaneFront 分派。自畫樓上及首層，固定店格如有需要由外層另接。
// 從街上看，沿牆 u 從右到左。F 是樓上，G 是實際首層退縮線。
function nhLaneA88(F,G,gh,top,bf,trim) {
  const L=F.L,w=G.L,m=L/2,c=w/2,n=bf-1,dy=n>0?(top-gh)/n:0;
  if(!trim?.startsWith('a88')||Math.min(w,L)<2||gh<2.6||top<gh) return;
  const white=[235,235,226],steel=[166,174,172],silver=[210,215,210],ink=[39,45,45],dark=[60,68,68],glass=[73,103,110];
  const red=[175,49,42],pale=[215,214,206],brick=[152,109,89],mint=[137,183,149],jade=[67,110,90];
  function skin(col,low=col) {
    if(n>0) F.face(m,.019,L,gh,top,col);
    G.face(c,.018,w,.012,gh,low);
  }
  function floors(draw) {
    for(let i=0;i<n;i++)draw(gh+i*dy,i);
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
  // 逐戶配置，色、樓上窗型、底層、框、玻璃與配件。
  const spec=(nhLaneA88.rows??={
    a88F4550x0:'ccc7b8 cage vineGate 625d53 4b5051 vine,plants,visor',
    a88F1638x3:'d7cebb stall none bbb6a4 635f57 green',
    a88F1833x0:'cec6b0 bay none e1e4d9 77786a ac,visor,stair',
    a88F687x2:'a75d50 mixed none 584a43 584940 double',
    a88F1820x2:'cdcabd cage lattice c2ccc1 475957 hood,double,visor,fu,fan',
    a88F1830x0:'e1e1d9 mixed roll 709881 505955 hood,plants,whiteBand',
    a88F944x2:'c5c0b3 triple dark 363a3d 303338 green,red,plants',
    a88F2869x1:'c5c2b6 mixed roll a5a397 474f4c hood,teal,plants,visor',
    a88F1848x3:'ccc8ba salon none 908f84 505656 double',
    a88F1846x3:'c8c6b9 cage none ccc5af 424744 double,fan,marketStripe',
    a88F1863x1:'e2dfd4 twin lattice 877561 72796b double,firstAC,hedge,green',
    a88F1633x3:'c8c7be mixed none b8ae99 5b6354 ac,hood,visor,firstAC',
    a88F1634x3:'d5cfc1 cage none 887a67 625f57 hood,horiz',
    a88F1814x0:'e0dccf mixed none b58360 6d6253 visor,spots',
    a88F1635x1:'d7cdb9 cage none c5c7c6 656467 ac4,visor',
    a88F1807x3:'e6e3da cage silver a1b6b0 48645d fan,hood,ac,black',
    a88F4546x0:'c7b897 tower silver cdbda8 64676a plants,visor',
    a88F1810x0:'c9c8ba cage lattice acc4a2 444b48 hood,yellow',
    a88F1827x0:'c9bca2 cage none 564b45 605c51 firstBay,rail',
    a88F1821x0:'d1c6ac bay roll 756e60 766f64 plants,hood,darkrim,visor',
    a88F1819x0:'b39b80 tower silver 736959 514b47 red',
    a88F1817x0:'d9d8d0 mixed lattice cccfc9 626664 firstBay,green',
    a88F1818x0:'c3b696 bay silver 474444 737267 hood,plants,ac,rust,red',
    a88F1816x0:'ddded6 slim dark e9e9de 768480 -',
    a88F3158x1:'c9b89e mixed none 877058 575252 ac,visor',
    a88F3485x0:'ad9b87 tower glass 8c927c 485451 green,ac',
    a88F3481x3:'b46155 triple none c4c2af 60544f ac,visor,whiteBand',
    a88F646x1:'c5bba0 market none a7afa3 4a5858 -',
    a88F646x2:'d2c8ac cage none cfd4c8 69716a hood,ac,green',
    a88F1815x1:'c5c3b8 mixed silver d0cbb7 515554 firstBay,rust,plants,rail',
    a88F1831x0:'d7d1c3 cage none 91a398 41484f brickLow,hood,plants,upperOnly,firstAC',
    a88F1813x0:'d6cfb9 mixed none b78a68 5c5951 visor,spots',
    a88F1825x0:'c9b89c band none 424348 636671 ac',
    a88F1824x0:'a68561 tower crimson 514335 463f38 visor',
    a88F1809x0:'c1ac83 tower silver 715658 4c504c ac,visor',
    a88F1815x0:'e0dfd8 blind small 8b826a 544d41 -',
    a88F1811x0:'d3d1bf cage none 605d58 565757 visor,ac,rail',
    a88F4541x0:'a98864 tower silver 624f47 414145 green,red',
    a88F3489x0:'d8c8ad slim none b7bda9 62675d green',
    a88F3490x0:'d7c6b1 cage none e1e4e1 685e52 hood,plants,upperOnly,fan',
    a88F664x1:'d0c3ac avenue aisle 56575a 667072 -',
    a88F665x3:'c4cbd2 slim deli c9d1bf 747e85 archTop',
    a88F2435x0:'999995 blue none 51545b 8498a0 stone,hedge',
    a88F1149x0:'a98068 bay pillars e2e4e0 788b82 -',
    a88F4561x0:'b9b6ac cage roll d4d4d1 616765 firstBay,whiteRoll',
    a88F4593x0:'d5cbb9 cage glass 815947 42423f plants,visor,leftRed',
    a88F3118x0:'d4ccba cage roll d8d7cd 4e4d46 redRoof,plants,upperOnly,leftEntry,ac',
    a88F2550x0:'c7ad88 slim dark 75624d 56565b ac,hedge',
    a88F2411x0:'d0c1a4 bal garage 474847 656563 horiz,hedge',
    a88F1115x0:'e0d9cb cage counter a29373 5b5446 visor,leftRed,stair',
    a88F1116x0:'e7dece cage none 8c836c 5e5a4d hat',
    a88F1317x0:'d6bd96 bay silver dad9c8 87877d visor,red,stairRight',
    a88F2296x0:'d7d2c2 bal dark 493834 605e6a curve,frame',
    a88F2328x0:'a4614b twin roll e8e4d5 758b8a pairHat,whiteBand,whiteRoll,ironEntry',
    a88F2319x0:'908d88 band none 302d29 816f54 horiz,visor',
    a88F2321x0:'d6d7ce twin roll 595854 404041 leftAC,visor,rightWhite',
    a88F2339x0:'565c64 slot dark 353c46 292736 ribs',
    a88F2326x2:'757d87 prism roll 566474 3d4b61 whiteRoll',
    a88F2342x0:'c1aaa1 bay roll e5e1d5 8f9994 rail,frame',
    a88F2312x0:'d6bfad twin gold e9e4da 625858 curve,hedge,brickLow',
    a88F3065x0:'c48d61 mixed silver c7b490 5a524b flip,fan,green,red,plants',
    a88F4618x0:'c3926b cage mesh cbd0c0 656660 ac4,firstBay,visor',
    a88F3079x0:'c08960 cage mesh e4deca 675750 fan,plants,visor',
    a88F3063x0:'c5865c mixed glass bcb7aa 5a5142 stair,ac,visor,firstBay',
    a88F3072x0:'bd885c cage mesh c5b8a4 584d43 double,fan,visor,whiteRight',
    a88F3075x0:'c28662 cage silver 9d5246 57483e fan,green,teal,plants',
    a88F3127x0:'dcd8c9 split garage b8bfab 535651 red,visor,terraCore',
    a88F4598x0:'d2cbbe split silver d1c9b5 4e4b44 red,rust,brownCore',
    a88F4632x0:'d6d3c4 cage roll 949184 52524f hood,green,rightSteel,ac',
    a88F3110x0:'e4dfcf cage redBrick d4d3c9 777871 plants,upperOnly,visor,fan,ac,stairRight,whiteStair',
    a88F3115x0:'c9c4b9 cage roll 615858 526059 plants,upperOnly,double,ironEntry,whiteRoll,black,sash',
    a88F3108x0:'d2cdb8 cage leftGlass c6caca 6d787f visor,net,stair,ochre',
    a88F1348x0:'e3d7c6 cage none d8dfd1 686353 stair,hood,fan,openFirst',
    a88F1921x0:'cabca2 vent sea 866f5b 504d49 visor',
    a88F418x1:'d2cbbc twin none b5afa5 63615e archTop,grille',
    a88F1303x1:'ded4bf mixed silver d2cebc 717378 firstBay,red,visor',
    a88F4594x0:'e2dacb bay silver 514f48 626267 oct,red,redRoof,darkrim',
    a88F2403x0:'caba9c bal roll 46423a 635f52 horiz,whiteRoll',
    a88F2402x0:'bd9992 mixed lattice 655f59 5a6167 flip,arch,ac,sky',
    a88F2420x0:'e0dfcf mixed steps 9d9f8c 586251 flip,hood,fan,black',
    a88F2406x0:'b8a585 triple fence 423a37 605451 glassBlue',
    a88F2405x0:'c6b796 twin fence 473831 594e4b brownGate',
    a88F2408x0:'cbbda4 triple slats 443a31 615450 leftBlack',
    a88F2407x0:'bfad92 triple slats 51433c 544c4b frame',
    a88F4384x2:'b4ad9e cage back b9b2a4 696661 rust',
    a88F1703x0:'cdbfae blocks bronze a4907f 778189 ledge',
    a88F4575x0:'d3c3a7 open silver 4a403b 71685c green,leftAC,stairRight',
    a88F4629x0:'e0d8c0 bay glass e5dfd2 9d9b8c green,whiteBand',
    a88F2457x0:'e3dfd5 mixed roll 827362 4c4e4d flip,stairRight,whiteStair,leftPane',
    a88F2475x0:'b2886c twin garden 9e9d87 6e6958 double,pairHat',
    a88F2471x0:'c19a82 mixed garden 835e47 575858 flip,ac,hot,hat',
    a88F2452x0:'c9c1ad cage glass b7a989 545960 fan,laundry,stair',
    a88F2464x0:'deded9 mixed silver 797d73 515552 arch,red,stair,hat',
    a88F3027x0:'d9caba cage lattice d9cfb5 5d574b fan,plants,visor,red,ac',
    a88F3013x0:'c09b6a slim none 83654c 453e36 frontFlower',
    a88F3018x0:'d9d2c0 mixed lattice b08a68 565953 flip,fan,hat,red,visor,wallAC',
    a88F2335x0:'c9ccca vent roll 746f67 5d6164 ac4,visor',
    a88F3017x0:'d9d2bf mixed silver b19574 57524c stair,hat,red,visor',
    a88F2333x0:'a55c46 redHouse fret 8a8678 454541 -',
    a88F4590x0:'cfd1cf mixed roll e4dfd4 61818a firstBay,cream,potted',
  })[trim];
  if(!spec)return;
  const [base,up,low,rim,tint,extras]=spec.split(' '),options=extras.split(','),has=k=>options.includes(k);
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
  floors((y,i)=>{
    const z=y+dy*.24,h=dy*.61,stair=has('stair'),x=stair?L*(has('arch')?.62:.38):m,b=L*(stair?.65:.86);
    if(stair){
      const t=has("arch")?L*.133:L*.867;
      F.face(t,.045,L*.235,y,y+dy,has('ochre')?[154,123,94]:has('arch')?steel:white);
      lite(F,t,L*.134,z,dy*.342,1,1,.062,dark);
    }
    if(has('stairRight')){F.face(L*.197,.341,L*.36,y,y+dy,has('whiteStair')?white:[90,77,72]);lite(F,L*.197,L*.17,z,h*.62,1,1,.357,white);}
    if(has('pairHat'))for(const j of [-1,1])F.box(x+j*.245*b,.255,b*.409,.368,z+h+.085,z+h+.173,white);
    if(has('leftAC'))cooler(F,L*.854,.68,y+.077);
    if(has('whiteRight')){F.face(L*.117,.344,L*.234,y,y+dy,white);lite(F,L*.117,L*.128,z,h*.55,1,1,.359,steel);}
    if(has('ledge'))F.face(m,.31,L*.988,y+.07,y+.18,[92,91,86]);
    if(has('terra'))F.face(L*.67,.044,L*.39,y,y+dy,[162,115,87]);
    if(has('tileBand')&&i===0)F.box(L*.248,.21,L*.33,.31,y+.198,y+.46,[134,91,78]);
    if(up==='blocks')lite(F,L*.255,L*.135,y+.23,dy*.818,4,8,.082);else
    if(up==='redHouse'){
      F.face(m,.045,L,y,y+dy*.116,pale);
      for(const k of [.025,.352,.678,.975]) F.face(L*k,.053,L*.046,y,y+dy,pale);
      for(const k of [.18,.508,.829]){
        const q=L*.142;
        F.box(L*k,.148,q+.13,.224,z+h,z+h+.125,pale);
        if(k>.7)F.box(L*k,.096,q+.081,.134,z-.088,z+h,steel);
        lite(F,L*k,q,z,h,k>.7?2:5,k>.7?1:6,k>.7?.176:.086);
      }
      for(const k of [.639,.747])cooler(F,L*k,L*.099,y+dy*.592);
    }else if(up==='vent'){
      if(i%2===0)lite(F,L*(i?.304:.781),L*.147,z,h*.399,3,1,.089);
    }else if(has('openFirst')&&!i){
      lite(F,x,b,z,h,4,1,.082,soot);
      F.box(x,.161,b,.241,y+.01,y+dy*.367,wall);
      cooler(F,L*.46,.77,y+dy*.43);
    }else
    if(up==='split'){
      F.face(m,.048,L*.29,y,y+dy,has('terraCore')?[157,74,53]:[106,83,67]);
      lite(F,m,L*.205,z,h*.55,2,1,.079,dark);
      for(const j of [-1,1]){
        const X=m+j*.326*L;
        lite(F,X,L*.32,z,h,6,4,.106);
        F.box(X,.198,L*.341,.285,z+h+.009,z+h+.112,j>0&&has('terraCore')?mint:steel);
        if(!i&&has('brownCore'))cooler(F,X,.777,y+.06);
      }
    }else
    if(up==='slot'){
      lite(F,L*.57,L*.435,z,dy*.339,2,1,.078);
      for(let j=1;j<=5;j++)F.face(L*(.05+.035*j),.073,.044,y,y+dy,dark);
      F.box(L*.57,.168,L*.449,.275,y+.02,z+.032,wall);
    }else if(up==='prism'){
      lite(F,L*.205,L*.131,z,h*.625,1,1);
      for(let j=0;j<2;j++)for(let k=-4;k<=4;k++){
        const q=L*.03,x=L*(.493+j*.284)+k*q,t=.49-.099*Math.abs(k);
        F.face(x,.089,q*.999,y,y+dy,[89,100,115]);
        F.face(x,.096,q*.999,y+dy*t,y+dy*(1-t),k<0?[57,70,93]:[128,144,163]);
        F.face(x,.109,q*.996,y,y+dy*t,k<0?[105,117,135]:[53,65,85]);
      }
    }else
    if(up==='avenue'){for(let j=-2;j<=2;j++){const X=m+L*j*.177;F.face(X,.043,L*.097,y,y+dy,j%2?[160,125,115]:wall);lite(F,X,L*.078,z,h,4,4,.126);if(!i&&j%2)cooler(F,X,.747,y+.064);}}
    else if(up==='blind'){F.face(m,.05,L,y+.21,y+.35,white);if(!i)cooler(F,L*.823,.72,y+.44);}
    else if(up==='tower'){F.face(m,.041,L*.43,y,y+dy,[173,114,97]);lite(F,m,L*.402,z,h*.69,3,3,.082);}
    else if(up==='triple'){
      for(let j=-1;j<=1;j++){
        const a=L*(.5+j*.311);
        F.box(a,.132,L*.262,.19,y+.01,y+dy-.019,j===1?white:wall);
        lite(F,a,L*.204,z,h*.86,3,1,.236);
      }
    }else if(up==='salon'){
      for(const j of [-1,1]){
        const a=L*(j===1?.802:.276),q=L*(j===1?.315:.504);
        lite(F,a,q,z,h,9,j===1?2:5,.114,j===1?white:edge);
        F.box(a,.183,q,.286,z+h+.01,z+h+.125,j===1?mint:[128,163,189]);
      }
    }else if(up==='stall'){
      lite(F,L*.61,L*.681,z,h,i?5:10,i?1:6,.092);
      lite(F,L*.136,L*.158,z,h*.72,5,3,.119);
      if(i){
        F.box(L*.61,.14,L*.689,.201,z-.18,z-.063,steel);
        for(let j=-4;j<5;j++)F.face(L*(.61+.074*j),.276,.035,z-.062,z+.68,edge);
        F.face(L*.61,.293,L*.682,z+.68,z+.744,edge);
        if(i===1)flowers(F,L*.76,L*.23,z-.054,.27);
      }
    }else if(up==='slim'||up==='twin'){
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
      const dir=has('flip')?-1:1,a=mixed?x+dir*b*.174:x,q=mixed?b*.59:b;
      if(mixed)lite(F,x-dir*b*.348,b*.245,z+.14,has('hat')?h*.36:h*.663,2,2,.083,steel);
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
    if(i===0&&has('ac4')){
      F.face(m,.052,L*.879,y+.67,y+dy*.68,white);
      for(let j=-1.5;j<2;j++)cooler(F,m+L*j*.205,Math.min(.82,L*.193),y+.072);
    }
    if(i===0&&has('vine')){
      for(let j=-6;j<=6;j++){
        const length=.65+1.04*Math.cos(.44*j)**2+.058*j;
        F.face(x+b*.075*j,.332,b*.074,z+h-length,z+h,j%2?gum:[58,89,53]);
      }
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
  if(has('wallAC')){cooler(G,w*.62,.77,H*.699);cooler(G,w*.378,.693,H*.592);}
  if(has('frontFlower')){G.face(c,.061,w,.03,H*.86,steel);G.face(c,.108,w,H*.83,H*.903,soot);lite(G,w*.75,w*.359,H*.452,H*.334,9,1,.12,dark,ink);for(const j of [-1,0,1])flowers(G,w*(.5+j*.292),w*.25,H*.902,.15);}
  if(has('leftPane'))lite(G,w*.743,w*.363,.028,H*.956,2,1,.145,white,soot);
  if(low==='fret'){
    G.face(c,.042,w,.014,gh,wall);
    lite(G,w*.486,w*.14,H*.473,H*.724,4,5,.082);
    G.face(w*.175,.094,w*.141,.05,H*1.184,[101,62,45]);
    G.face(w*.574,.234,w*.851,.019,H*.51,wall);
    for(let j=1;j<8;j++)G.face(w*.574,.25,w*.851,H*.062*j,H*.062*j+.018,shade);
    G.face(w*.574,.237,w*.851,H*.51,H*.66,ink);
    for(let j=0;j<18;j++)G.face(w*(.174+.046*j),.251,w*.018,H*.51,H*.66,wall);
    for(const k of [.49,.66])G.box(w*.574,.219,w*.851,.115,H*k,H*k+.083,steel);
    lite(G,w*.074,w*.14,.029,H,6,2,.182,steel,soot);
    G.face(w*.141,.245,.057,H*.349,H*.727,red);
  }
  if(has('potted')){
    for(const j of [-1,1])cooler(F,m+.396*j,.733,gh+.04);
    flowers(F,L*.51,L*.375,gh+.591,.296);
  }
  if(low==='garden'){
    G.face(c,.061,w,.035,H,has('hot')?[153,193,178]:[170,165,153]);
    lite(G,c,w*.31,.024,H*.699,2,1,.105,steel,has('hot')?[30,121,59]:silver);
    lite(G,c,w*.951,H*.681,H*.314,23,1,.083,has('hot')?edge:ink,soot);
    if(has('hot'))for(const s of [-1,1])G.face(c+s*w*.078,.19,.143,H*.447,H*.513,red);
    for(const s of [-1,1]){
      flowers(G,c+s*w*.283,w*.165,.037,.348);
      if(has('hot')&&s<0)for(let j=-3;j<=3;j++){
        const x=w*(.163+j*.035),a=.22+.25*(3-Math.abs(j));
        G.face(x,.26,w*.034,.41,1.92+a,gum);
        G.face(x,.28,w*.033,1.415+a*.5,2.023+a,[190,44+j*3,83]);
      }
    }
  }
  if(has('laundry')){
    canopy(c,w*.911,gh*.782,[34,83,114],steel);
    lite(G,w*.861,w*.212,.027,H,2,2,.139,steel,dark);
    G.face(w*.418,.205,w*.526,H*.751,H*.774,steel);
    for(let j=-2;j<=2;j++)G.face(w*(.42+j*.092),.24,.085*w,H*(.32+j*.029),H*.755,j%2?white:[179,128,130]);
  }
  if(low==='bronze'){
    G.face(c,.062,w,.027,gh-.012,[130,95,74]);
    G.face(w*.616,.076,w*.47,.035,H,[169,139,106]);
    for(let j=1;j<13;j++)G.face(w*.616,.091,w*.47,H*j/13,H*j/13+.023,[109,81,67]);
    lite(G,w*.244,w*.141,.5,H-.5,3,8,.085,edge,pane);
  }else if(low==='back'){
    lite(G,c,w*.952,H*.719,H*.316,13,1,.095,steel,soot);
    lite(G,w*.666,w*.33,.029,H*.694,6,2,.095,silver,dark);
    lite(G,w*.201,w*.271,H*.273,H*.292,5,2,.095,steel,dark);
  }
  if(low==='sea'){
    lite(G,w*.844,w*.158,.044,H*.942,1,2,.09,edge,[78,89,97]);
    lite(G,w*.601,w*.257,.72,H*.653,7,2,.088,[47,90,118],[125,145,149]);
    G.face(w*.224,.077,w*.407,.022,H,[46,117,152]);
    for(let j=1;j<16;j++)G.face(w*.224,.103,w*.407,j*H/16,j*H/16+.035,[31,82,106]);
    G.face(w*.224,.14,.055,.027,H,[92,144,168]);
  }
  if(has('grille'))for(const s of [-1,1])lite(G,c+s*w*.224,w*.251,H*.294,H*.573,4,6,.083,steel,dark);
  if(has('net')&&n)F.face(L*.165,.297,L*.24,gh+dy*.24,gh+dy*.834,[63,133,163]);
  if(has('sash'))G.face(w*.319,.139,w*.493,H*.316,H*.443,dark);
  if(low==='redBrick'){
    G.face(c,.051,w,.021,H,[150,92,80]);
    for(let j=1;j<=14;j++)G.face(c,.067,w,H*j/15,H*j/15+.014,[189,136,111]);
    for(const j of [-1,1])lite(G,c+j*w*.336,w*.241,H*.51,H*.36,5,3,.088,dark,soot);
    lite(G,c,w*.312,.025,H*.829,6,3,.09,silver,dark);
    G.face(w*.44,.139,.13,H*.41,H*.611,red);
  }else if(low==='leftGlass'){
    G.face(c,.061,w,.023,H,[109,106,102]);
    lite(G,w*.312,w*.519,H*.339,H*.54,7,3,.074,ink,soot);
    lite(G,w*.764,w*.239,.029,H*.9,3,5,.091,silver,ink);
    flowers(G,w*.319,w*.342,H*.279,.16);
  }
  if(up==='market'){
    const count=10;
    floors((y,i)=>{
      const h=dy*.57,q=L/count;
      for(let j=0;j<count;j++){
        const x=q*(j+.5),b=q*(j%3===1?.72:.86),color=i===0&&j>2?silver:edge;
        F.face(x,.093,b,y+.59,y+.59+h,pane);
        for(let k=-3;k<=3;k++)F.face(x+k*b*.16,.119,.04,y+.59,y+.59+h,color);
        for(let k=0;k<=3;k++)F.face(x,.128,b,y+.59+k*h/3,y+.64+k*h/3,color);
        F.face(x,.171,b+.07,y+.66+h,y+.76+h,i===0?mint:silver);
        if(!i&&j%3===1)cooler(F,x,.73,y+.035);
      }
    });
    for(let j=0;j<count;j++){
      const q=w/count,x=q*(j+.5);
      G.face(x,.065,q*.94,.033,H,j===7?[92,73,53]:[43,63,76]);
      if(j===7)lite(G,x,q*.73,.05,H*.916,4,1,.09,soot,[152,114,76]);
      else for(let k=1;k<8;k++)G.face(x,.082,q*.935,k*H/8,k*H/8+.04,dark);
      G.box(x+q*.459,.176,.31,.256,.027,gh*.788,j<2?[164,152,129]:[115,77,57]);
      canopy(x,q*.982,gh*.79,j===8?[73,122,178]:j===7?steel:j===5?[79,159,77]:jade,dark);
    }
    return;
  }
  if(has('marketStripe')){
    canopy(w*.723,w*.439,gh*.672,white,dark);
    for(let j=-2;j<=2;j++)G.face(w*(.723+j*.088),.608,w*.04,gh*.672,gh*.672+.16,[48,77,150]);
  }
  if(has('hedge')){
    G.box(c,.267,w*.83,.321,.04,.264,brick);
    G.box(c,.272,w*.815,.317,.267,.711,gum);
  }
  if(has('spots'))for(let j=-2;j<=2;j++)G.face(c+w*j*.118,.326,.103,gh*.789-.085,gh*.789,ink);
  if(low==='deli'){G.face(c,.05,w*.955,.03,H,[205,190,166]);for(let j=0;j<2;j++){G.face(w*(.4+j*.27),.081,w*.113,H*.58,H*.78,j?jade:[196,159,80]);G.box(w*(.4+j*.27),.32,w*.195,.46,.7,.795,[153,108,74]);}canopy(c,w*.962,gh*.812,[184,117,73],steel);}
  if(low==='aisle'){for(let j=0;j<2;j++){const X=w*(.265+j*.47);G.face(X,.067,w*.437,.045,H,j?shade:soot);canopy(X,w*.466,gh*.791,j?jade:pale,dark);if(!j)for(let i=1;i<11;i++)G.face(X,.084,w*.436,i*H/11,i*H/11+.025,dark);else G.box(X,.207,w*.301,.281,.025,.91,brick);}}
  if(low==='vineGate'){
    G.face(c,.04,w,.03,H,[93,54,47]);
    for(let j=1;j<14;j++)G.face(c,.049,w,H*j/14,H*j/14+.017,[189,161,143]);
    lite(G,w*.705,w*.489,.046,H*.91,6,1,.08,steel,soot);
    lite(G,w*.224,w*.259,.038,H*.88,1,1,.084,silver,ink);
    G.face(w*.404,.151,w*.088,.18,H,[37,34,34]);
    for(let i=1;i<=5;i++)G.face(w*.404,.164,w*.046,H*i/6,H*i/6+.112,[201,164,99]);
  }else if(low==='brickDoor'){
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
    G.face(c,.057,w*.852,.022,H,has('cream')?[189,177,155]:has('teal')?[46,106,107]:has('whiteRoll')?white:low==='silver'||low==='roll'?steel:soot);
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
  if(has('leftEntry')){G.face(w*.808,.117,w*.366,.012,H,brick);lite(G,w*.803,w*.27,.024,H*.95,2,1,.144,dark,steel);}
  if(low==='counter'){lite(G,w*.375,w*.634,.05,H,3,1,.08,dark,soot);G.box(w*.42,.218,w*.451,.336,.026,1.06,[55,104,104]);for(let i=1;i<6;i++)G.face(w*.42,.397,w*.444,i*.171,i*.171+.011,steel);G.box(w*.42,.24,w*.46,.37,1.06,1.128,white);}
  if(has('ironEntry')){G.face(w*.803,.153,w*.385,.019,H+.08,dark);lite(G,w*.8,w*.289,.027,H*.92,4,3,.184,[91,72,46],ink);}
  if(has('rightWhite'))lite(G,w*.168,w*.234,.028,H*.94,2,2,.156,steel,white);
  if(has('ribs'))for(const j of [-1,1])for(let k=1;k<9;k++)G.face(c+j*w*(.17+.016*k),.124,.034,.036,H,ink);
  if(has('rightSteel'))lite(G,w*.16,w*.242,.034,H*.944,2,6,.151,steel,dark);
  if(up==='split'){lite(G,c,w*.322,.024,H,2,1,.213,dark,steel);G.face(c-w*.076,.268,.118,H*.52,H*.788,red);if(has('terraCore'))lite(G,w*.792,w*.172,.035,H*.962,2,3,.221,dark,soot);}
  if(has('leftRed'))lite(G,w*.817,w*.234,.038,H*.91,5,1,.136,[168,61,53],[114,29,26]);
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
  if(has('plants')&&!has('upperOnly'))flowers(G,w*.71,w*.39,.027,.351);
}

// b88 上層 F、一樓 G。鏡頭左側對應較大的 u。只在末尾分派經文字配對的牆面。
function nhLaneB88(F,G,gh,top,bf,trim) {
  if (!trim.startsWith('b88') || Math.min(F.L,G.L)<2.5 || gh<2.5 || top<gh) return;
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
  function pots(R,y,x) {
    for(const k of [-1,0,1]) {
      const u=x+.092*k;
      panel(R,u,.077,y,y+.21,.25,0x95533b);
      panel(R,u,.089,y+.21,y+.42+.05*k,.262,k===1?0x607d33:0x316a40);
    }
  }
  function street(col,type,opt) {
    const colors={w:ivory,s:silver,k:coal,g:jade,b:0x556a83,r:0xa85343,t:0xb5a07e,y:0xc4a667,u:0x743742};
    const frame=colors[type[1]],style=type[0],side=opt.match(/S(.)/),belt=opt.match(/H(.)/);
    // 梯帶和腰帶的色碼只屬於 S、H，避免褐色 t 被當成彩色捲門。
    opt=opt.replace(/[SH][wskgbrtyu]/g,'');
    const x=side ? .58 : .5,b=side ? .67 : .77;
    if(opt==='yard'){
      // b435 樹冠後的上層沒有證據，只做白磚院牆、灰框深門與門楣。
      panel(G,.5,.998,.03,gh*.61,.055,ivory);
      for(let j=1;j<10;j++)panel(G,.5,.998,gh*.06*j,gh*.06*j+.018,.069,silver);
      panel(G,.37,.35,.02,gh*.747,.081,0x97918b);
      panel(G,.37,.26,.02,gh*.681,.095,0x655f5b);
      panel(G,.37,.43,gh*.734,gh*.77,.109,0xb7aea5);
      panel(G,.43,.027,.95,1.17,.118,silver);
      return;
    }
    if(opt==="6"){
      panel(G,.5,.996,.04,gh*.68,.037,col);gate(.36,.46,0x28282b,"solid",gh*.73);
      panel(G,.81,.23,1.25,1.57,.078,ivory);panel(G,.81,.206,1.30,1.52,.091,coal);return;
    }
    if(opt==="5"){
      panel(G,.5,.998,.02,gh*.76,.052,col);
      for(let j=1;j<8;j++){
        panel(G,.5,.99,gh*.09*j,gh*.09*j+.018,.071,0x939491);
        for(let i=0;i<3;i++)panel(G,.13+.3*i+.12*(j%2),.005,gh*.09*j+.018,gh*.09*(j+1),.072,0x94938f);
      }
      panel(G,.26,.081,.97,1.28,.081,coal);
      for(let j=0;j<14;j++)panel(G,.037+.071*j,.011,gh*.76,gh*.95,.097,coal);
      shade(.42,.82,0x375343,gh-.04);return;
    }
    if(opt==='1'||opt==='2'){
      const crates=opt==='2';
      panel(G,.5,.99,.03,gh-.11,.068,0x393534);
      shade(.5,.985,crates?0xa5433e:jade);
      for(const x of [.04,.52,.96]){
        panel(G,x,.033,.02,gh-.13,.143,0x888177);
        panel(F,x,.009,gh,gh+dy*.9,.112,coal);
      }
      for(let i=0;i<3;i++)panel(F,.5,.957,gh+dy*.39*i,gh+dy*.39*i+.06,.128,coal);
      if(crates){
        panel(F,.28,.442,gh+.08,gh+dy*.82,.156,0xd3acad);
        panel(F,.72,.433,gh+.08,gh+dy*.82,.156,0xc88248);
        for(let i=0;i<6;i++)for(let j=0;j<1+i%3;j++){
          const x=.16+i*.135,y=.07+j*.298;
          panel(G,x,.13,y,y+.266,.226,[0x438155,0xe1a83b,0x325990][(i+j)%3]);
          panel(G,x,.11,y+.1,y+.148,.242,coal);
        }
      }
      return;
    }
    if(opt.includes('8')){
      gate(.661,.196,silver,'door');
      gate(.856,.177,0x37403f);
      for(const x of [.127,.293,.459]){
        panel(G,x,.158,.06,2.33,.124,0xe9b72c);
        panel(G,x,.142,.69,2.15,.14,glass);
        for(let j=0;j<3;j++)panel(G,x-.045+j*.045,.042,.72,.95+j*.044,.162,[0xef9384,ivory,0x909ecb][j]);
        panel(G,x,.069,.2,.42,.153,coal);
      }
    }
    if(opt.includes('3')||opt.includes('4')){
      const ice=opt.includes('4');
      panel(G,.5,.986,.02,gh-.35,.064,ice?0x655d43:coal);
      if(ice){
        panel(G,.5,.92,gh-.95,gh-.38,.161,0xfff5c7);
        for(let i=0;i<6;i++)panel(G,.194+i*.124,.075,gh-1.04,gh-.57,.179,i%2?0xbb4b30:0x39698d);
      }
      for(const x of [.26,.74]){
        panel(G,x,.386,.13,.92,.148,ice?0xc49a68:x>.5?0x99718b:0x688839);
        panel(G,x,.405,.92,1.01,.172,ivory);
        if(ice){
          for(const u of [x-.1,x+.1]){
            panel(G,u,.025,.04,.55,.213,coal);
            panel(G,u,.105,.5,.6,.227,0xb83e27);
          }
        }else for(let i=0;i<4;i++)panel(G,x-.14+i*.091,.082,1.02,1.25+(i%2)*.1,.174,[ivory,0xad4d3e,jade,0xbc9551][i]);
      }
    }
    wall(col,opt.includes('q')?null:col);
    if(side) panel(F,.092,.156,gh,top,.034,colors[side[1]]);
    levels((y,j)=>{
      if(belt) panel(F,.5,.995,y+.04,y+.3,.042,colors[belt[1]]);
      if(style==='A'){
        for (const t of [.17,.83])win(y,t,.19,frame,glass,'cage');
        for (const t of [.425,.575])win(y,t,.094,frame,glass,'',.33,.63);
        return;
      }
      if(style==='I'){
        win(y,.48,.48,frame,glass,j===2?'cage':'',.3,.8);
        for(const t of [.48,.86]){
          if(t>.5)win(y,t,.128,silver,glass,'',.36,.74);
          const a=t>.5?.15:.51;
          panel(F,t,a,y+.12*dy,y+.29*dy,.155,0xbd9195);
          panel(F,t,a,y+.81*dy,y+.845*dy,.172,j%3===0?0x599195:0x759b85);
        }
        win(y,.105,.084,silver,coal,'',.39,.59);
        return;
      }
      // 171巷9弄的外凸弧面用三段不同深度，保留中央白欄。
      if(style==='F'||style==='G'){
        const open=style==='F'?j%3!==2:j%3===1;
        const c=opt.includes('r')?.39:.55;
        if(opt.includes('r'))panel(F,.924,.147,y,y+dy,.037,0x894744);
        win(y,c,.637,frame,open?coal:glass,'',.1,.91);
        for(let i=-1;i<=1;i++){
          const x=c+i*.19,v=i?.108:.156;
          panel(F,x,.19,y+.026*dy,y+.187*dy,v,col);
          if(open){
            for(const t of [-.06,0,.06])panel(F,x+t,.008,y+.187*dy,y+.445*dy,v+.01,ivory);
            panel(F,x,.19,y+.445*dy,y+.46*dy,v+.016,ivory);
          }else{
            panel(F,x,.189,y+.187*dy,y+.86*dy,v+.012,frame);
            panel(F,x,.171,y+.214*dy,y+.839*dy,v+.023,i?glass:0x61818a);
          }
        }
        if(opt.includes('y'))panel(F,c,.69,y+.913*dy,y+.94*dy,.217,0x719e83);
        return;
      }
      if(style==='H'){
        for(const x of [.11,.88])win(y,x,.127,frame,glass,'',.25,.76);
        win(y,.49,.43,frame,0x5687a1,j===2?'bay':'');
        return;
      }
      if(style==='Q'){
        win(y,.85,.119,frame,glass,'',.15,.9);
        panel(F,.85,.16,y+.15*dy,y+.15*dy+.06,.084,silver);
        return;
      }
      if(style==='Z'){
        for(const t of [.28,.55,.82])panel(F,t,.003,y,y+dy,.043,0x8d827a);
        panel(F,.5,.999,y+.05,y+.076,.054,0x837970);
        return;
      }
      if(style==='Y'){
        win(y,x,b,j===2?frame:silver,glass,j===2?'bay':'cage');
        if(j>2)panel(F,x,b+.04,y+.835*dy,y+.87*dy,.182,0x79ae86);
        return;
      }
      if(style==='O'){
        if(j===bf)win(y,.5,.86,ivory,glass,'',.35,.87);
        else {
          for(const t of [.21,.8])win(y,t,.166,frame,glass,'cage',.3,.71);
          win(y,.52,.087,frame,coal,'',.38,.57);
          for(let i=1;i<15;i++)panel(F,i/15,.007,y,y+dy,.039,0x818683);
          panel(F,.21,.2,y+.716*dy,y+.747*dy,.14,jade);
        }
        return;
      }
      if(style==='K'){
        for(const t of [.288,.712]){
          win(y,t,.29,frame,glass,'cage',.32,.72);
          for(const h of [.48,.59])panel(F,t,.29,y+h*dy,y+h*dy+.037,.139,frame);
        }
        return;
      }
      if(style==='W'){
        for(const t of [.285,.715]){
          win(y,t,.362,frame,coal,'',.14,.75);
          panel(F,t,.363,y+.42*dy,y+.44*dy,.105,frame);
        }
        panel(F,.5,.97,y+.03,y+.24*dy,.135,col);
        for(let i=-3;i<=3;i++){
          const v=.89-.021*i*i;
          panel(F,.5+.135*i,.134,y+v*dy,y+dy,.145,col);
        }
        return;
      }
      if(style==='E'){
        win(y,.8,.173,frame,coal,'',.41,.63);
        return;
      }
      if(style==='V'){
        for(const t of [.18,.48])win(y,t,.166,frame,coal,'cage',.35,.78);
        win(y,.72,.11,frame,coal,'cage',.58,.8);
        return;
      }
      if(style==='U'){
        win(y,.17,.1,silver,glass,'cage',.45,.64);
        win(y,.56,.19,frame,glass,'cage',.32,.69);
        win(y,.82,.24,frame,j%2?jade:glass,j%2?'bay':'cage',.3,.7);
        return;
      }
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
    if(opt.includes('X')) {
      levels((y,j)=>{if(j===2)win(y,.78,.18,ivory,glass,'cage');});
      panel(F,.5,.997,gh+.11,gh+.24,.104,0x826152);
    }
    if(opt.includes('M')){
      gate(.31,.24,silver);
      panel(G,.5,.99,gh-.94,gh-.1,.151,ivory);
      [0xda802b,0x19765e,0xb32a2c].forEach((c,i)=>panel(G,.5,.99,gh-.28-i*.26,gh-.15-i*.26,.167,c));
    }
    if(opt.includes('Z')){
      for(let i=0;i<5;i++)gate(.12+.19*i,.18,0x9c5635);
      for(let i=0;i<10;i++)panel(G,.065+i*.095,.043,gh-.64,gh-.42,.33,ivory);
    }
    if(opt.includes('T')){
      for(const x of [.28,.72])gate(x,.423,0x285260);
      if(!opt.includes('V'))for(let j=0;j<5;j++)panel(G,.3+j*.1,.075,1.64+.08*(j%2),2.09,.117,[0x983937,ivory,jade,0xb47326,0x61588a][j]);
    }
    if(opt.includes('V')){
      if(!opt.includes('T')) {
        panel(G,.5,.97,.02,gh-.4,.04,coal);
        for(let i=0;i<4;i++)panel(G,.16+i*.22,.065,gh-.99,gh-.63,.136,0xd56842);
      }
      for(const t of opt.includes('T')?[.22]:[.24,.71]){
        panel(G,t,.265,.1,1.7,.161,silver);
        panel(G,t,.25,.69,1.44,.177,glass);
        panel(G,t,.26,1.45,1.68,.19,0xd7b157);
        panel(G,t,.24,.97,1,.204,ivory);
      }
    }
    if(opt.includes('Q')){
      gate(.21,.32,silver);
      panel(G,.655,.54,.035,gh*.76,.083,0x79533c);
      for(let i=1;i<9;i++)panel(G,.655,.54,gh*.08*i,gh*.08*i+.029,.093,0x422f27);
    }
    if(opt.includes('F')){
      gate(.29,.46,0x91887a);
      gate(.73,.39,0x756151,'door');
    }
    if(opt.includes('D')){gate(.268,.446,0x69594e);gate(.738,.446,0x69594e);}
    if(opt.includes('J')){
      gate(.5,.83,coal,'solid');
      for(let i=0;i<11;i++)panel(G,.115+i*.077,.009,.035,gh*.69,.112,silver);
    }
    if(opt.includes('P')){
      panel(G,.5,.99,.02,gh*.78,.066,0xe4dbbf);
      for(let i=1;i<=3;i++)panel(G,i/4,.008,.02,gh*.78,.082,0x8a8270);
    }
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
    if(opt.includes('k')&&type==='Kw')ac(gh+.86,.5);
    if(opt.includes('w')){
      for(let j=-5;j<=5;j++){
        const t=.5+.068*j,y=gh*(.812-j*j*.0052);
        panel(G,t,.066,y-.1,y,.143,0xc79e58);
      }
    }
    if(opt.includes('u')&&(type==='Dw'||type==='Kw')&&opt.includes('9')){
      for(const t of [.26,.74]){
        panel(G,t,.214,.68,2.05,.126,ivory);
        panel(G,t,.19,.77,1.96,.139,glass);
        for(let i=-2;i<=2;i++)panel(G,t+.033*i,.005,.78,1.95,.155,silver);
        shade(t,.243,ivory,2.19);
      }
    }
    if(opt.includes('g')){
      const paint=opt.includes('k')?coal:0xbe9c96;
      panel(G,.5,.995,.04,gh*.8,.053,0x564943);
      for(let j=1;j<14;j++)panel(G,j/14,.026,.03,gh*.49,.085,paint);
      panel(G,.5,.996,gh*.49,gh*.52,.093,paint);
      shade(.5,.98,paint,gh*.88);
    }
    if(opt.includes('z')&&style==='N'){
      panel(F,.5,.975,top-.18,top,.06,0x457456);
      panel(F,.5,.65,top-dy*.8,top-dy*.22,.056,ivory);
      panel(F,.5,.53,top-dy*.77,top-dy*.28,.08,glass);
    }
    if(opt.includes('n')){
      for(let i=1;i<23;i++)panel(G,i/23,.009,.02,gh*.63,.061,0x887d72);
      panel(G,.5,.998,gh*.63,gh*.63+.061,.079,ivory);
    }
    if(opt.includes('b')){
      panel(G,.5,.998,.01,gh*.66,.083,0x9b9992);
      for(let i=1;i<9;i++)panel(G,.5,.997,i*gh*.073,i*gh*.073+.025,.094,0x626566);
      panel(G,.5,.998,gh*.66,gh*.68,.126,coal);
      panel(G,.7,.33,.02,gh*.64,.117,0x42312a);
      panel(G,.7,.009,.02,gh*.64,.136,coal);
    }
    if(opt.includes('9')&&type!=='Dw'&&type!=='Kw'){
      for(const t of [.18,.48]){
        panel(G,t,.16,1.63,2.24,.07,coal);
        for(let i=0;i<3;i++)panel(G,t,.16,1.71+i*.19,1.75+i*.19,.11,silver);
      }
    }
    if(opt.includes('7')){
      gate(.39,.19,coal,'solid');
      for(const x of [.25,.53]){
        panel(G,x,.042,2.06,2.38,.084,coal);
        panel(G,x,.032,2.12,2.32,.097,ivory);
      }
      for(const x of [.13,.76]){
        panel(G,x,.19,.91,2.28,.051,ivory);
        panel(G,x,.17,1,2.18,.062,glass);
        panel(G,x,.17,1.9,1.95,.076,ivory);
      }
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
        panel(G,t,.227,.095,2.14,.144,t<.4&&type==="Cb"?0xd38e9a:0xe9ad2d);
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
    case 'b88F560x1': return street(0xd3c6a8,'Ct','Sumaulp');
    case 'b88F557x12': return street(0x9f9c96,'Dk','HsJ');
    case 'b88F562x1': return street(0xd0c6ad,'As','aQW');
    case 'b88F1557x0': return street(0xd8c1bf,'Iw','aujpFG');
    case 'b88F4530x0': return street(0xd6bcb9,'Bw','aoW');
    case 'b88F1559x0': return street(0xd8c4be,'Cs','ajoK');
    case 'b88F1601x0': return street(0xa76954,'Pw','Rl');
    case 'b88F1603x0': return street(0xaa6c56,'Dw','Re');
    case 'b88F1561x0': return street(0xd6bfba,'Is','aujpdW');
    case 'b88F1605x0': return street(0xb47153,'Nw','X');
    case 'b88F1563x0': return street(0xcec6b2,'As','o');
    case 'b88F1607x0': return street(0xb1b1aa,'Xs','Sgal');
    case 'b88F1566x0': return street(0xd6c4b5,'Ck','adW');
    case 'b88F1564x0': return street(0xcfbea7,'Rw','jmoK');
    case 'b88F1568x0': return street(0xc4ac92,'Rs','amDK');
    case 'b88F1570x0': return street(0xb7a58e,'Bs','Staud');
    case 'b88F1571x0': return street(0xb4a5a1,'Pw','auP');
    case 'b88F1610x0': return street(0xd9d2b6,'Rs','aujq');
    case 'b88F1611x0': return street(0xd1c9bd,'Rw','Sujq');
    case 'b88F1645x3': return street(0xb6aba7,'Pw','auM');
    case 'b88F2875x2': return street(0xded9ca,'Lw','Htaqu');
    case 'b88F1577x0': return street(0xd5d0c2,'Cs','mau8W');
    case 'b88F1578x0': return street(0xd9d1bd,'Rw','ajpT');
    case 'b88F1579x0': return street(0xcbc4b7,'Pw','ajD');
    case 'b88F1616x0': return street(0xd9d5c9,'Cw','aujmF');
    case 'b88F1618x0': return street(0xd7cfc0,'Cw','ajq');
    case 'b88F1580x0': return street(0xc6bead,'Ls','amq');
    case 'b88F3328x1': return street(0xd0c8b7,'Cw','SudK');
    case 'b88F1581x0': return street(0xcec7b6,'Rw','ajq');
    case 'b88F1622x0': return street(0xdcd9c9,'Cs','ajV');
    case 'b88F1583x0': return street(0xcdc5b1,'Cb','HtcW');
    case 'b88F3493x1': return street(0xbcb3a5,'Ds','HwUZ');
    case 'b88F1589x0': return street(0xdcd8ca,'Cw','mq');
    case 'b88F1624x0': return street(0xd9d7ca,'Rs','ajq');
    case 'b88F1626x0': return street(0xdcd8c8,'Rw','SuaujTV');
    case 'b88F1615x0': return street(0xc9bfae,'Rw','Sujx');
    case 'b88F1621x0': return street(0xdeddd4,'Lg','azq');
    case 'b88F4519x0': return street(0xcac6bd,'Cb','aq');
    case 'b88F3175x3': return street(0xb9b5a7,'At','auq');
    case 'b88F1627x0': return street(0xdcdaca,'Cw','Suauq');
    case 'b88F1597x0': return street(0xa39e91,'Ns','1');
    case 'b88F1598x0': return street(0xa99183,'Ns','2');
    case 'b88F1630x0': return street(0xdbc8b3,'Lw','au3G');
    case 'b88F1862x1': return street(0xdcdcd3,'Rs','VG');
    case 'b88F1632x0': return street(0xd5c6a4,'Rk','aVhG');
    case 'b88F1633x0': return street(0xcfc2a8,'Mk','MV');
    case 'b88F1635x0': return street(0xab7260,'As','StjV');
    case 'b88F1638x0': return street(0xa46655,'At','Stah4');
    case 'b88F3481x0': return street(0xd6c6ac,'Tw','Hraq');
    case 'b88F687x1': return street(0xa55749,'Tk','aq');
    case 'b88F686x1': return street(0xab625e,'Cs','auq');
    case 'b88F1599x0': return street(0xbcbeb8,'Ns','5');
    case 'b88F2817x0': return street(0xd3c4ad,'Ns','q');
    case 'b88F2720x3': return street(0xbcc0c1,'Ns','Hkl');
    case 'b88F3799x3': return street(0xd0d0c7,'Dw','azdW');
    case 'b88F2676x0': return street(0xd6d2c7,'Pk','adG');
    case 'b88F3795x2': return street(0xb88274,'Bw','azl');
    case 'b88F3794x2': return street(0xb58574,'Dw','aul');
    case 'b88F3792x3': return street(0x989792,'Nk','6');
    case 'b88F3762x2': return street(0x46454a,'Xk','Hsd');
    case 'b88F3764x2': return street(0xbebfba,'Tw','HkoW');
    case 'b88F3786x2': return street(0xc49f8c,'Dw','aul');
    case 'b88F3784x2': return street(0xd9b980,'Pk','Htl');
    case 'b88F3859x2': return street(0xb8b3a6,'Dk','Hkl');
    case 'b88F1806x2': return street(0xaca79d,'Rs','l');
    case 'b88F1805x2': return street(0xd4cdbc,'Bw','Htazu');
    case 'b88F1933x0': return street(0xd8c8b1,'Cs','aW7');
    case 'b88F1934x0': return street(0xd3c4ae,'Cw','auW');
    case 'b88F3745x2': return street(0xd9d7cf,'Tw','HkK');
    case 'b88F2710x2': return street(0xaaa99e,'Cs','ajG');
    case 'b88F4692x0': return street(0xc9bc9f,'Rk','Ht');
    case 'b88F4118x3': return street(0x928577,'Vs','9');
    case 'b88F2733x0': return street(0xdbdad0,'Bw','zK');
    case 'b88F4555x0': return street(0x919298,'Uy','apl');
    case 'b88F1781x2': return street(0xc7c9b9,'Rs','Go');
    case 'b88F1782x2': return street(0xd8d0b3,'Cw','mGd');
    case 'b88F2688x0': return street(0xc9bfa7,'Yt','e');
    case 'b88F2689x0': return street(0xc4b8a2,'Bw','Ht');
    case 'b88F2700x0': return street(0xc4c0ad,'Cw','jWx');
    case 'b88F2701x0': return street(0xc9b99c,'Rs','jd');
    case 'b88F1905x0': return street(0xd6cec0,'Bk','o');
    case 'b88F2663x0': return street(0xcbc7bd,'Bw','Hs');
    case 'b88F2698x3': return street(0xbdb9ae,'Ns','a');
    case 'b88F3726x0': return street(0xdadad1,'Dt','Hwl');
    case 'b88F3724x0': return street(0x697580,'Dw','Hrl');
    case 'b88F3754x0': return street(0xc7c9c5,'Cw','Hso');
    case 'b88F3752x0': return street(0x967965,'Pk','Htl');
    case 'b88F3756x0': return street(0xdcdace,'Ms','Go');
    case 'b88F3757x0': return street(0xd6d4c9,'Dk','Sro');
    case 'b88F4406x0': return street(0xae7360,'Dt','zrl');
    case 'b88F3870x0': return street(0xa56c5c,'Bt','Hro');
    case 'b88F3871x0': return street(0x938880,'Lk','l');
    case 'b88F4132x3': return street(0xc9c3b0,'Rs','aW');
    case 'b88F3648x0': return street(0xc1b3a9,'Vk','aKd');
    case 'b88F2743x0': return street(0xc0bfbb,'Ns','Hsau9');
    case 'b88F3735x2': return street(0xb67460,'Dt','Ht');
    case 'b88F4689x0': return street(0xbf9e92,'Bt','Hko');
    case 'b88F3739x2': return street(0xd4d5d3,'Hw','Hsb');
    case 'b88F2898x1': return street(0x615b60,'Qk','HslW');
    case 'b88F2880x0': return street(0x99938c,'Ct','Hs');
    case 'b88F4547x0': return street(0x9b928b,'Rs','Su');
    case 'b88F524x0': return street(0xb5a6a0,'Mw','Rl');
    case 'b88F528x0': return street(0xc6c5bd,'Pk','Hsl');
    case 'b88F3964x0': return street(0xa89c94,'Zs','n');
    case 'b88F3765x0': return street(0xaea99c,'Cy','Hkmd');
    case 'b88F3763x0': return street(0xd4d2c9,'Ms','SrGo');
    case 'b88F3890x0': return street(0xb1aba0,'Ts','Kd');
    case 'b88F847x0': return street(0xd1bda0,'Lk','StJK');
    case 'b88F1643x1': return street(0x79453e,'Tw','a');
    case 'b88F3779x0': return street(0xaeafa8,'Pk','l');
    case 'b88F4027x2': return street(0xd3d0bc,'Lg','Hsl');
    case 'b88F3817x0': return street(0xddd9ca,'Dk','aurl');
    case 'b88F3816x0': return street(0xc9a595,'Mt','l');
    case 'b88F3879x0': return street(0xc7b8a6,'Lk','Hso');
    case 'b88F3733x0': return street(0xbcbfbb,'Pw','Gl');
    case 'b88F3731x0': return street(0xd8d3bb,'Bk','Hbl');
    case 'b88F3747x0': return street(0xb6a696,'Pk','Hke');
    case 'b88F3770x2': return street(0xe1dfd4,'Ps','zoW');
    case 'b88F3725x2': return street(0xa75746,'Cw','ml');
    case 'b88F2764x0': return street(0xb87970,'Fw','ra');
    case 'b88F2765x0': return street(0xb68079,'Gs','ag');
    case 'b88F2766x0': return street(0xba8075,'Fw','jg');
    case 'b88F2767x0': return street(0xb27064,'Gw','a');
    case 'b88F2768x0': return street(0x95564f,'Ct','jgk');
    case 'b88F2770x0': return street(0xb77970,'Gw','g');
    case 'b88F2779x0': return street(0x8f493f,'Cw','a');
    case 'b88F2780x0': return street(0x934e45,'Fs','agk');
    case 'b88F2782x0': return street(0x92524e,'Gw','Hs');
    case 'b88F2757x0': return street(0xac6056,'Rs','arl');
    case 'b88F2759x0': return street(0xa65d51,'Rs','StWd');
    case 'b88F2751x0': return street(0x9b574b,'Cw','a');
    case 'b88F2752x0': return street(0x9a5b51,'Rs','auGp');
    case 'b88F2788x0': return street(0xaa6c60,'Gs','auypd');
    case 'b88F2789x0': return street(0xc5c4be,'Fw','aulW');
    case 'b88F2791x0': return street(0xa1645c,'Gw','y');
    case 'b88F2793x0': return street(0xb4766d,'Gw','ya');
    case 'b88F2795x0': return street(0xd5d5d0,'Fw','yGJ');
    case 'b88F2823x0': return street(0xd4d3cd,'Es','-');
    case 'b88F4724x0': return street(0xa55b46,'Ew','o');
    case 'b88F2686x0': return street(0xc4c2b7,'Yw','ap');
    case 'b88F2912x0': return street(0x918f89,'Pk','SkfHsl');
    case 'b88F4551x0': return street(0xccc9c3,'Wk','auJw');
    case 'b88F4531x0': return street(0xcac5bd,'Wk','aurl');
    case 'b88F2810x0': return street(0xa25748,'Dw','au9');
    case 'b88F2787x2': return street(0xa76760,'Gw','ao');
    case 'b88F2772x0': return street(0xb78274,'Fw','jlB');
    case 'b88F2786x0': return street(0xa36860,'Gs','ae');
    case 'b88F2753x0': return street(0xd2bd9e,'Cw','aK');
    case 'b88F1805x0': return street(0xc7bfae,'Cs','mep');
    case 'b88F3338x0': return street(0xc7c3b8,'Kw','ajRe');
    case 'b88F4400x0': return street(0xdddad3,'Pk','StHt');
    case 'b88F2778x0': return street(0x934637,'Kw','uk9');
    case 'b88F2799x0': return street(0x989797,'Yw','aW');
    case 'b88F2715x0': return street(0x686466,'Ds','Hto');
    case 'b88F3510x0': return street(0xd6d2bd,'Ms','ad');
    case 'b88F2718x0': return street(0xb8b7b0,'Rs','aG');
    case 'b88F2655x0': return street(0xcec8ae,'Bs','Swad');
    case 'b88F2654x0': return street(0xd1c6ac,'Ct','Gd');
    case 'b88F3501x0': return street(0xbbb6a1,'Cs','HgaujD');
    case 'b88F3329x3': return street(0x94999a,'Os','9');
    case 'b88F4398x0': return street(0xd3d5ce,'Ps','zl');
    case 'b88F3993x0': return street(0xac9f89,'Dk','Hta');
    case 'b88F4423x0': return street(0x55545b,'Pk','Hw');
    case 'b88F2824x0': return street(0xdbd7cd,'Ns','z');
    case 'b88F4684x0': return street(0xaaa698,'Ck','W');
    case 'b88F2756x0': return street(0x9e5c51,'Mw','-');
    case 'b88F3781x0': return street(0xcbc6ba,'Ns','yard');
    case 'b88F2717x0': return street(0xb2b2b0,'Ns','Hs');
    default:return;
  }
}

// 由 nhLaneFront 分派 c88，整面自行畫，略過 nhObservedWall。
// F 是樓上的外緣，G 是底層的實際牆線。面向牆時 u=0 在畫面右側。
function nhLaneC88(F,G,gh,top,bf,trim) {
  if (!trim?.startsWith('c88') || gh<2.5 || top<gh || Math.min(F.L,G.L)<2) return;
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
  function rack(x,w,i=0,col=green) {
    if(i>=n)return;
    const y=gh+(i+.21)*dy;
    strip(F,x*L,w*L,y,brown,.183,.104);
    for(let j=0;j<5;j++)post(F,(x+w*(j-2)*.18)*L,w*L*.115,y+.095,y+.301+.099*(j%2),col,.195);
  }
  function lowerAC(x,y) {
    G.box(W*x,.162,.843,.259,y,y+.639,pale);
    post(G,W*x+.08,.498,y+.084,y+.557,slate,.306);
    for(let j=0;j<4;j++)strip(G,W*x+.08,.465,y+.138+j*.102,steel,.323,.018);
  }
  function canvas(col,edge=red) {
    hood(col);post(G,C,W-.113,gh-.554,gh-.307,col,.368);
    for(let j=0;j<9;j++)strip(G,C+(W-.114)*(j-4)/9,(W-.114)/9,gh-.574+.053*(j%2),edge,.379,.052);
  }
  function pipe(x,col=slate){post(G,W*x,.065,.02,gh,col,.089)}
  function under(x,w,col=steel,tint=ink){pane(G,x*W,w*W,1.47,gh-.45,.044,col,tint,3);grille(G,x*W,w*W,1.48,gh-.46,.098,col,10)}
  function arches(w=.86,x=.5,i=0,col=silver,count=5){if(i>=n)return;for(let j=0;j<count;j++)arc(F,(x+w*((j+.5)/count-.5))*L,L*w/count*.85,gh+dy*(i+.72),.244,col,.184)}
  function shades(col=green){floors((y,i,h)=>strip(F,M,L-.055,y+h*.828,col,.157,.113))}
  function fruit(x=.5,w=.746){post(G,W*x,W*w,.06,.694,slate,.146);strip(G,W*x,W*w,.702,silver,.164,.101);for(let j=0;j<9;j++){const u=W*(x+(j-4)*w/9);post(G,u,W*w*.102,.812,.964+j%3*.05,[gold,green,[202,92,34],red][j%4],.171)}}
  function dry(x,w,y=1.91) {strip(G,x*W,w*W,y,steel,.209,.041);for(let i=0;i<7;i++)post(G,W*(x+(i-3)*w/7),W*w*.122,y-.746+.107*(i%3),y-.037,[blue,red,pale,ink,white,slate,gold][i],.216)}
  switch(trim) {
    case 'c88GreenEdge': { // 巷口灰白牆左上銀籠冷氣與黑橫纜、綠色紅滾邊棚及綠巷牌
      skin([195,197,195]);
      grille(F,L*.839,L*.259,gh+.15,gh+dy*.85,.149,silver,5);air(.836);strip(F,M,L-.05,gh+.75,ink,.098,.051);strip(F,M,L-.05,gh+.871,ink,.098,.028);canvas([68,147,78],[168,88,97]);post(G,W*.813,.843,.86,1.31,green,.075);pipe(.946);
      break;
    }
    case 'c88PotRails': { // 白磚長鐵窗花盆架、右紅磚窄窗，灰石矮牆上直欄左側外機
      skin([224,219,207]);
      upper(silver,ink,silver,.794,.576);rack(.58,.708);rack(.604,.657,1);post(F,L*.078,L*.123,gh,top,[110,74,65],.033);upper(white,slate,null,.105,.078);under(.53,.852,slate);post(G,C,W-.06,.02,1.46,[171,164,153],.046);ribs(G,C,W-.12,.04,1.45,slate,.057,7);lowerAC(.866,1.31);hood(slate);
      break;
    }
    case 'c88MarketSide': { // 灰水泥山牆兩列小鐵窗簷、白補漆黑塗痕及右緣雙外機
      skin([163,158,147]);
      floors((y,i,h)=>{for(let x of [.176,.425]){pane(F,x*L,1.11,y+h*.31,y+h*.623,.061,slate,ink);grille(F,x*L,1.15,y+h*.294,y+h*.648,.175,steel,5);strip(F,x*L,1.292,y+h*.65,slate,.21,.078)}strip(F,M,L-.035,y+.07,slate,.053,.036)});post(G,.242*W,.462*W,.05,2.316,silver,.047);strip(G,C,W-.06,.06,slate,.075,.352);strip(G,.25*W,W*.411,2.272,pale,.075,.057);ribs(G,W*.298,1.23,.636,1.759,ink,.086,6);arc(G,.24*W,.92,1.16,.55,ink);lowerAC(.067,.712);lowerAC(.067,1.563);
      break;
    }
    case 'c88VentCoil': { // 右側乳白磚淺綠折籠白直欄，底層灰捲門黑通風孔與米色矮牆
      skin([224,221,204]);
      floors((y,i,h)=>row(i,y,h,.367*L,L*.65,i?steel:pale,slate,i?silver:[190,206,180]));coil(.684,.591,[136,132,120]);
      for(let i=0;i<3;i++)for(let j=0;j<5;j++)strip(G,(.469+.094*j)*W,.22,gh-.64-i*.146,ink,.083,.05);under(.186,.329,slate);pipe(.374,silver);hood(steel);
      break;
    }
    case 'c88SilverMail': { // 磚柱多格信箱與紅聯銀門、上褐磚窄窗和灰色凸籠、纜線旁紅直招
      skin([201,185,168]);
      upper(silver,slate,silver,.51,.287);upper(steel,ink,null,.172,.753);post(F,.747*L,.23*L,gh,top,brown,.028);post(F,.673*L,.449,gh+.339,gh+dy,red,.204);hood(steel);slot(.57,.51,silver,steel);post(G,.539*W,.204,.943,1.83,red,.107);for(let j=0;j<4;j++)post(G,.876*W,.51,.54+j*.431,.921+j*.431,slate,.128);strip(F,M,L-.04,gh+.239,ink,.071,.046);
      break;
    }
    case 'c88ClothStall': { // 米磚窗籠右掛白布、上銀籠冷氣，灰棚下開口餐攤鋼台紅箱黃貼
      skin([209,200,175]);
      mesh(silver,.93*L);post(F,.28*L,.437*L,gh+.21*dy,gh+.76*dy,white,.195);air(.17,1);slot(.5,.938,slate,ink);hood(silver);post(G,W*.657,W*.446,.04,1.07,steel,.138);post(G,W*.676,W*.327,1.08,1.63,gold,.147);post(G,W*.285,.764,.427,.962,red,.158);
      break;
    }
    case 'c88CornerMed': { // 紅磚白框窗上方米白橫招藍色直板、下青底白字藥局橘飾條與外機
      skin([177,113,89]);
      pairs(white,glass);strip(F,M,L-.104,gh+dy*.639,pale,.113,dy*.184);strip(F,M,L-.104,gh+dy*.841,blue,.117,dy*.15);strip(G,C,W-.129,gh-1.179,[221,113,73],.38,.124);lowerAC(.06,1.17);
      break;
    }
    case 'c88RollBar': { // 白磚長凸窗花台、左下冷氣與潤餅刈包白底橫招下薄荷綠布棚
      skin([196,196,186]);
      upper(white,glass,null,.84);rack(.514,.75,1);air(.846);strip(F,M,L-.063,gh+.156,ink,.127,.048);awning(C,W-.135,[103,167,142],gh-1.091);strip(G,C,W-.15,gh-1.371,[131,175,153],.374,.156);
      break;
    }
    case 'c88PanelWest': { // 灰銀無窗塔身左段豎格板、水平管線及灰磚圍牆鋼欄
      skin([171,174,173]);
      ribs(F,M,L,gh,top,slate,.048,6);floors((y,i,h)=>{strip(F,M,L-.04,y+.013,slate,.058,.036);strip(F,M,L-.04,y+h*.51,slate,.058,.038)});post(G,C,W-.03,.03,1.075,slate,.071);for(let j=0;j<3;j++)strip(G,C,W-.035,1.11+j*.215,steel,.097,.048);post(G,.261*W,.33,.06,1.86,slate,.115);strip(G,C,W-.04,gh-.368,steel,.067,.053);
      break;
    }
    case 'c88PanelEast': { // 灰銀無窗塔身右段窄直板與下方設備、綠網及圍欄
      skin([166,170,169]);
      ribs(F,M,L,gh,top,slate,.055,5);floors((y,i,h)=>strip(F,M,L-.05,y+.021,slate,.058,.042));post(G,C,W-.032,.05,1.08,slate,.081);post(G,.593*W,.668*W,1.08,2.07,[70,89,81],.074);ribs(G,.593*W,.658*W,1.09,2.07,ink,.088,9);for(let j=0;j<3;j++)strip(G,C,W-.052,1.11+j*.215,steel,.097,.048);post(G,.178*W,.314,.04,1.87,slate,.11);strip(G,C,W-.039,gh-.368,steel,.071,.053);
      break;
    }
    case 'c88WhiteClinic': { // 白磚二樓白框折窗上層褐拱鐵窗、37號診所白底黑字招牌下左半閉右閉銀門
      skin([203,201,191]);
      floors((y,i,h)=>row(i,y,h,M,.856*L,i?brown:white,glass,i?brown:null));if(n>1)for(let j=0;j<4;j++)arc(F,L*(.18+.211*j),.193*L,gh+dy*1.67,.37,brown,.189);hood(steel);slot(.746,.46,brown,ink);shutter(.746*W,.46*W,steel,.621,gh-1.08,.33);shutter(.252*W,.457*W,steel,.05,gh-1.08,.33);
      break;
    }
    case 'c88ParkingBrick': { // 停車場旁橘磚灰雙腰線、粗灰框小方窗、底層橫窗和磚牆鋼欄
      skin([181,117,84]);
      floors((y,i,h)=>{strip(F,M,L-.04,y+.09,steel,.053,.26);strip(F,M,L-.04,y+.18,slate,.077,.058);pane(F,M,.432*L,y+.245*h,y+.81*h,.106,steel,glass)});pane(G,C,.544*W,1.85,gh-.333,.065,steel,glass);post(G,C,W-.05,.02,1.06,slate,.085);for(let j=0;j<3;j++)strip(G,C,W-.05,1.13+j*.19,silver,.13,.054);post(G,.153*W,.35,.05,1.751,slate,.169);
      break;
    }
    case 'c88JewelTofu': { // 白磚方籠窗與冷氣、紅招金帶鑽金店和右側巷角不鏽鋼豆腐攤
      skin([212,207,193]);
      upper(steel,ink,brown,.21,.335);upper(steel,ink,slate,.223,.685);air(.378,1);strip(G,C,W-.14,gh-1.169,gold,.38,.115);post(G,W*.126,W*.211,.15,.91,steel,.344);post(G,W*.126,W*.211,1.74,2.07,white,.342);strip(G,W*.126,W*.179,1.853,red,.35,.051);
      break;
    }
    case 'c88MarketRoof': { // 市場單層灰波浪鐵棚、紅燈籠鋼檯與黃牌刀削麵
      skin([150,146,138]);
      post(G,C,W-.07,.03,gh-.21,ink,.027);awning(C,W-.037,silver,gh-.054);ribs(G,C,W-.112,gh-.19,gh-.02,slate,.372,28);post(G,.859*W,.47,1.77,2.287,red,.345);strip(G,.859*W,.328,1.739,gold,.352,.062);post(G,.69*W,.151*W,.06,.895,steel,.352);post(G,.69*W,.157*W,.875,.942,silver,.359);
      break;
    }
    case 'c88CrossShed': { // 市場入口左上藍色大型看板、灰綠浪棚和水泥柱間深色走道右掛燈籠
      skin([144,134,120]);
      if(n){post(F,.679*L,.609*L,gh,gh+dy*.89,[94,132,166],.051);strip(F,.679*L,.606*L,gh+.312*dy,[132,159,184],.065,.224)}post(G,C,W-.05,.02,gh-.12,ink,.033);for(let x of [.093,.373,.592,.846])post(G,x*W,.376,.02,gh-.21,steel,.108);hood([93,107,92]);ribs(G,C,W-.115,gh-.406,gh-.28,slate,.37,23);post(G,W*.218,.314,1.93,2.44,red,.172);
      break;
    }
    case 'c88SunClass': { // 白灰格磚青腰折窗冷氣、右窄窗柱與綠底文理補習班紅榜綠窗
      skin([198,200,198]);
      upper(white,glass,null,.53,.66);upper(steel,ink,steel,.232,.193);floors((y,i,h)=>strip(F,.666*L,.51*L,y+h*.106,[73,109,126],.09,h*.117));air(.59);post(G,C,W*.85,.11,1.012,[59,132,46],.325);for(let j=0;j<3;j++){post(G,W*(.564+j*.136),W*.12,1.096,2.008,red,.327);for(let k=0;k<5;k++)strip(G,W*(.564+j*.136),W*.083,1.202+.147*k,pale,.341,.066)}
      break;
    }
    case 'c88DawnCafe': { // 白底朝陽早午餐雙銀捲門中柱門牌22號與紅波簷、灰藍牆二樓整排鐵網上花架
      skin([166,167,162]);
      floors((y,i,h)=>row(i,y,h,M,L*.917,steel,glass,i?null:slate));rack(.71,.46,1);coil(.26,.458,silver);coil(.743,.458,silver);post(G,C,.172,.05,gh-1.127,pale,.129);post(G,C,.156,1.386,1.475,green,.149);awning(C,W-.07,red,gh-1.068);ribs(G,C,W-.128,gh-1.19,gh-1.07,brown,.37,22);
      break;
    }
    case 'c88RoseDrug': { // 雙酒紅捲門右側銀門紅簷、綠弧籠灰凸窗及藥房暗紅直招
      skin([198,187,167]);
      floors((y,i,h)=>row(i,y,h,M,L*.948,steel,glass,i===1?null:i?slate:green));for(let j=0;j<6;j++)arc(F,L*(.109+j*.156),L*.136,gh+dy*.737,.28,green,.193);post(F,.058*L,.478,gh+dy*.656,gh+dy*1.455,[144,79,76],.248);coil(.771,.354,[99,41,53]);coil(.391,.354,[99,41,53]);slot(.109,.172,steel,slate);post(G,.081*W,.118,1.185,1.709,red,.146);hood(red);strip(F,M,L-.05,gh+.16,ink,.123,.044);
      break;
    }
    case 'c88RedMarket': { // 米白磚三開格窗綠平簷與銀鐵籠、超商紅底白字招左鋼攤
      skin([214,208,188]);
      floors((y,i,h)=>{row(i,y,h,M,.879*L,white,glass,i?null:silver);strip(F,M,L-.044,y+h*.84,[78,132,117],.138,.119)});rack(.538,.649,1);air(.899);post(G,.717*W,.46*W,.09,.883,steel,.338);post(G,.717*W,.46*W,1.62,1.958,pale,.335);strip(G,.717*W,.413*W,1.728,red,.351,.056);
      break;
    }
    case 'c88JungleLeft': { // 巷角老灰牆銀色長窗籠橫纜、白招延伸木桌盆栽開口
      skin([198,192,172]);
      mesh(silver,L*.714);strip(F,M,L-.052,gh+.154,ink,.186,.049);slot(.414,.59,brown);post(G,.859*W,.179*W,.08,gh-.136,slate);strip(G,.452*W,W*.314,.738,brown,.132,.094);plants(.186,.643);strip(G,.403*W,.732*W,gh-1.023,white,.229,.891);
      break;
    }
    case 'c88JungleLeaf': { // 白磚三分格窗銀籠雙外機綠棚、南洋餐館白招木格門與綠植
      skin([210,206,193]);
      floors((y,i,h)=>row(i,y,h,M,L*.839,white,glass,i?null:silver));shades([89,147,123]);air(.257,1);air(.763,1);slot(.5,.912,brown,ink,.09,6);strip(G,C,W*.911,1.35,brown,.114,.095);plants(.123,.863);
      break;
    }
    case 'c88LimeHouse': { // 青綠棚銀拱鐵窗花台、亮綠布棚下紅貼玻璃門與成排盆栽
      skin([200,198,174]);
      mesh(silver,L*.886);arches(.872,.5,0,green);rack(.383,.496,1);strip(F,M,L*.923,gh+.83*dy,green,.208,.118);slot(.5,.929,steel,ink,.05,4);canvas([96,178,71],pale);plants(.107,.2,.689,.794,.916);post(G,W*.362,.121,1.029,1.851,red,.153);
      break;
    }
    case 'c88HexWall': { // 灰六角磚牆白框橫窗右深門金飾、綠簷鐵籠盆栽與上銀拱
      skin([198,191,173]);
      mesh(steel,L*.89);arches(.884,.5,1);rack(.775,.293);strip(F,M,L*.929,gh+.84*dy,green,.19,.13);post(G,C,W-.04,.078,gh-.213,[159,154,148],.039);for(let i=0;i<3;i++)for(let j=0;j<8;j++)post(G,(.349+.077*j+.03*(i%2))*W,.071*W,.137+.338*i,.447+.338*i,(i+j)%2?pale:steel,.068);under(.625,.664,white);slot(.16,.204,ink,brown);arc(G,W*.16,.463,1.116,.262,gold,.139);hood(silver);
      break;
    }
    case 'c88RedStair': { // 中央暗磚樓梯窄窗兩邊綠拱銀籠、紅門雙信箱及右側圓招左銀捲門
      skin([196,191,173]);
      for(let x of [.241,.759]){upper(silver,glass,silver,.351,x);arches(.341,x,1,white);strip(F,x*L,L*.355,gh+dy*1.846,green,.188,.11)}post(F,M,L*.102,gh,top,brown,.033);upper(steel,ink,null,.079,.5);slot(.5,.14,red);slot(.254,.277,brown);coil(.717,.241);slot(.909,.139,steel);for(let x of [.416,.581])for(let j=0;j<3;j++)post(G,W*x,.241,.681+.327*j,.943+.327*j,slate,.148);hood(slate);for(let j=-4;j<=4;j++){let h=.476*Math.sqrt(1-(j/4.53)**2);post(F,.324*L+j*.106,.106,gh+.662-h,gh+.662+h,red,.292)}rack(.776,.26);
      break;
    }
    case 'c88CrateWall': { // 灰側壁水平接線、左小方鐵窗與低冷氣鏽紅小雨簷，右外機
      skin([171,177,182]);
      floors((y,i,h)=>{strip(F,M,L-.043,y+.18,slate,.059,.038);pane(F,.759*L,.847,y+.24*h,y+.56*h,.074,steel,ink);grille(F,.759*L,.847,y+.24*h,y+.56*h,.106,slate,4)});strip(G,C,W-.081,.53,steel,.071,.066);pane(G,.762*W,.853,1.451,2.382,.069,slate,ink);grille(G,.762*W,.847,1.451,2.382,.112,steel,5);lowerAC(.211,1.568);lowerAC(.529,1.386);awning(.529*W,1.17,brown,2.206);hood([161,177,161]);
      break;
    }
    case 'c88RedDouble': { // 暗紅磚樓梯窗兩側花籠、下深紅雙扇門紅聯信箱與落水管
      skin([210,207,194]);
      post(F,M,L*.168,gh,top,brown,.031);upper(white,ink,null,.127);for(let x of [.208,.794]){upper(steel,glass,steel,.358,x);rack(x,.309,1)}slot(.561,.406,[93,42,40],[121,40,43]);for(let x of [.536,.619])post(G,x*W,.132,1.292,2.071,red,.126);under(.183,.302,slate);pipe(.324,silver);hood(silver);
      break;
    }
    case 'c88BallCart': { // 菱網窗白磚綠浪簷及銀捲門、右肉圓臭豆腐鋼攤灰排風管
      skin([200,193,179]);
      upper(silver,glass,silver);coil(.568,.79,slate);canvas([62,142,105]);post(G,.299*W,.461*W,.03,.913,steel,.187);strip(G,.298*W,.47*W,.925,silver,.223,.072);post(G,.481*W,.18,.971,1.552,slate,.221);strip(G,.558*W,.86,1.489,slate,.234,.161);
      break;
    }
    case 'c88GapWall': { // 窄巷灰側壁深淺雨痕、黑線小白管和低處沿牆明管
      skin([153,148,137]);
      floors((y,i,h)=>{strip(F,M,L-.05,y+.123,slate,.055,.049);strip(F,M,L-.05,y+.495,slate,.059,.022);post(F,.272*L,.111,y+.62,y+h-.13,[137,132,118],.065)});strip(G,C,W-.12,.574,steel,.097,.065);post(G,.55*W,.065,gh-.63,gh-.051,pale,.098);post(G,.864*W,.124,.03,gh,[136,130,117],.077);
      break;
    }
    case 'c88VentFlowers': { // 兩層鐵窗密盆花雙外機下亮銀通風捲門與側邊紅聯銀門
      skin([212,207,192]);
      mesh(silver,L*.832);rack(.471,.71);rack(.33,.386,1);air(.64,1);air(.789,1);coil(.604,.733);for(let i=0;i<3;i++)for(let j=0;j<6;j++)strip(G,W*(.289+j*.114),.159,gh-.66-i*.157,ink,.109,.048);slot(.124,.171,slate,steel);post(G,.124*W,.163,1.06,1.863,red,.123);hood(silver);
      break;
    }
    case 'c88DryingRail': { // 深磚直窗帶與菱形鐵網紅紙、雙銀門信箱綠浪棚掛紅紫衣
      skin([211,207,195]);
      upper(silver,slate,silver,.592,.329);post(F,.721*L,.14*L,gh,top,[91,72,73],.037);upper(silver,ink,null,.115,.721);upper(steel,glass,steel,.143,.901);post(F,.309*L,.26,gh+dy*.441,gh+dy*.587,red,.175);slot(.591,.529,silver,steel);coil(.153,.251,slate);canvas(green);for(let j=0;j<3;j++)post(G,W*(.186+.059*j),.216,gh-1.442+j*.132,gh-.591,[brown,[104,63,96],red][j],.235);
      break;
    }
    case 'c88FoldDown': { // 白磚折籠綠拱連窗外機及光亮銀大捲門右上冷氣
      skin([214,213,205]);
      mesh(white,L*.852);arches(.83,.5,0,white);air(.653);coil(.471,.792);slot(.919,.125,slate,steel);lowerAC(.141,gh-1.121);hood(slate);
      break;
    }
    case 'c88FiveVent': { // 米小磚金色花籠白框長凸窗、左小銀門橫窗與亮銀通風捲門
      skin([215,207,187]);
      floors((y,i,h)=>row(i,y,h,M,L*.81,i?white:pale,i?steel:glass,i===1?null:brown));air(.335,1);rack(.658,.241);coil(.393,.689,silver);slot(.853,.204,silver,steel);for(let j=0;j<4;j++)strip(G,.851*W,.19*W,gh-1.11+j*.143,ink,.094,.036);for(let j=0;j<6;j++)for(let i=0;i<3;i++)strip(G,(.131+.101*j)*W,.178,gh-.64-i*.169,ink,.124,.059);hood(slate);
      break;
    }
    case 'c88ArchSide': { // 米灰拱花鐵窗上小凸鐵籠、紅色浪板簷下灰矮牆長橫欄與盆樹
      skin([192,183,167]);
      floors((y,i,h)=>{if(i){for(const x of [.234,.543,.83])row(i,y,h,x*L,L*.179,brown,glass,brown)}else{row(i,y,h,.603*L,L*.554,pale,glass,pale);row(i,y,h,.129*L,L*.167,steel,glass,steel)}});arches(.546,.601,0,pale,4);pane(G,C,W-.132,1.154,gh-.424,.066,steel,ink,5);for(let j=0;j<6;j++)strip(G,C,W-.132,1.217+j*.281,steel,.139,.038);hood(red);plants(.781,.892);
      break;
    }
    case 'c88BedSign': { // 灰白磚長凸窗鐵籠花盆、寢具店粉白直橫招薄荷綠遮陽棚
      skin([191,189,178]);
      floors((y,i,h)=>row(i,y,h,M,.861*L,silver,glass,i?steel:null));rack(.562,.539,1);post(F,L*.909,.462,gh+.151,gh+dy*.871,[210,185,187],.256);awning(C,W-.071,[99,172,151],gh-1.07);
      break;
    }
    case 'c88NoodleYellow': { // 長凸窗外花台與綠籠窗、紅字黃招炒米粉布條右盆栽
      skin([209,205,196]);
      upper(white,glass);rack(.539,.672,1);grille(F,.263*L,.344*L,gh+.259,gh+dy*.609,.186,green,6);strip(G,.597*W,W*.639,gh-1.414,red,.335,.304);plants(.116,.21);
      break;
    }
    case 'c88ClinicArch': { // 兩診所間白磚深拱入口黑框玻璃、上層外凸陽台白欄垂布與紅花
      skin([218,216,206]);
      floors((y,i,h)=>{row(i,y,h,M,L*.854,steel,ink);strip(F,M,L*.904,y+.124*h,white,.166,h*.292);strip(F,M,L*.904,y+.239*h,steel,.182,.036)});rack(.187,.203,1);post(F,.721*L,.186*L,gh+dy*1.337,gh+dy*1.648,pale,.206);slot(.611,.453,ink,glass);arc(G,.611*W,.498*W,gh-.66,.527,pale,.212);post(G,.127*W,.209*W,.073,gh-.699,steel,.145);
      break;
    }
    case 'c88TowerEnd': { // 停車場橘磚左端、灰雙腰線粗框方窗，下橫窗矮石欄與紅牌
      skin([180,120,85]);
      floors((y,i,h)=>{strip(F,M,L-.04,y+.073,silver,.059,.306);strip(F,M,L-.04,y+.194,slate,.078,.053);pane(F,.392*L,L*.394,y+h*.254,y+h*.816,.096,steel,glass);strip(F,.392*L,L*.39,y+h*.641,steel,.145,.066)});pane(G,.392*W,.498*W,1.88,gh-.47,.068,steel,glass);post(G,C,W-.081,.03,.901,slate,.083);for(let i=0;i<3;i++)strip(G,C,W-.116,.979+.208*i,steel,.142,.053);post(G,.795*W,.294,.02,1.696,slate,.173);post(G,.816*W,.291*W,.586,1.364,red,.197);pipe(.702);
      break;
    }
    case 'c88TeaGap': { // 單層紅色白字飲料店木直條包框、開口取茶檯與橘布條
      skin([147,92,58]);
      ribs(G,C,W-.131,.084,gh-.496,brown,.075,32);slot(.466,.664,ink,ink,.126,1);post(G,.557*W,.461*W,.05,.992,[132,83,54],.174);ribs(G,.557*W,.45*W,.1,.957,brown,.198,12);strip(G,.557*W,.493*W,.979,ink,.223,.081);strip(G,.519*W,.561*W,gh-1.406,[190,105,72],.271,.325);
      break;
    }
    case 'c88MarketEnd': { // 單層市場白牌紅字波板簷、暗色開口不鏽鋼攤與側邊綠帆布
      skin([135,127,111]);
      post(G,C,W-.06,.03,gh-.13,ink,.054);hood(slate);post(G,.475*W,.842*W,gh-.981,gh-.391,pale,.139);for(let j=0;j<8;j++)post(G,(.114+.096*j)*W,.058*W,gh-.866,gh-.523,red,.152);post(G,W*.733,W*.38,.048,1.032,steel,.202);post(G,W*.733,W*.398,.997,1.081,silver,.223);post(G,.062*W,.108*W,.243,gh-.48,green,.167);
      break;
    }
    case 'c88GrainGate': { // 藍腰折窗灰磚、紅褐石框大門和信箱，左側藍棚雜糧行紅直招
      skin([187,193,193]);
      upper(steel,glass,null,.723);floors((y,i,h)=>strip(F,M,L*.733,y+h*.115,[46,78,101],.079,h*.116));post(G,C,W-.043,.02,gh,[120,85,71],.039);slot(.484,.446,steel,ink);for(let j=0;j<6;j++)post(G,W*.716,.407,.601+j*.229,.798+j*.229,steel,.112);awning(W*.805,W*.339,blue);post(F,L*.824,.51,gh+.134,gh+dy*.971,red,.236);for(let i=0;i<5;i++)strip(F,L*.824,.222,gh+.418+.377*i,white,.252,.192);
      break;
    }
    case 'c88DeptEnd': { // 百貨綠弧簷末端網架、銀門磚帶拱窗與旁側金色長籠冷氣
      skin([215,209,199]);
      post(F,.491*L,.171*L,gh,top,[107,79,69],.033);upper(silver,ink,steel,.157,.49);upper(pale,glass,pale,.334,.213);upper(ink,glass,null,.329,.789);air(.157);slot(.411,.436,slate,brown);slot(.791,.276,green,ink);grille(G,W*.791,W*.251,.181,1.938,.154,white,6);awning(W*.778,W*.432,[99,141,125]);strip(G,W*.795,W*.396,gh-.911,[39,68,146],.189,.51);strip(G,W*.795,W*.396,gh-1.147,red,.186,.232);
      break;
    }
    case 'c88CurtainBay': { // 白灰格磚藍腰折窗、二樓通長網罩，下深棕玻璃窗簾門和灰弧簷
      skin([185,188,193]);
      floors((y,i,h)=>{row(i,y,h,M,L*.91,steel,i?slate:glass,i?null:brown);if(i)strip(F,M,L*.87,y+h*.109,[61,89,112],.079,.297)});slot(.5,.914,brown,[49,44,45],.056,6);ribs(G,C,W*.851,.596,gh-.482,[64,56,56],.108,19);hood(slate);arc(G,C,W*.904,gh-.432,.336,steel,.37);post(G,.147*W,.197,1.726,1.948,red,.123);
      break;
    }
    case 'c88RedHealth': { // 白磚長鐵窗綠簷藍白條布，健康屋白框玻璃紅招牌與左側紅門
      skin([193,185,167]);
      mesh(silver,L*.896);strip(F,M,L*.92,gh+dy*.836,green,.181,.083);post(F,.283*L,.318*L,gh+dy*.21,gh+dy*.8,[133,158,173],.211);for(let j=0;j<6;j++)strip(F,.283*L,.318*L,gh+dy*(.256+j*.091),pale,.225,.039);slot(.41,.714,white);slot(.879,.152,red,[94,36,37]);plants(.67);post(F,.078*L,.557,gh+.06,gh+dy*.851,red,.212);
      break;
    }
    case 'c88FruitWest': { // 三層長鐵窗銀籠與左藍布、花台冷氣，下亮綠大布棚紙箱生鮮攤
      skin([193,191,175]);
      mesh(silver,L*.888);rack(.302,.32,1);post(F,.81*L,.195*L,gh+dy*1.213,gh+dy*1.784,[119,145,164],.188);air(.377,1);slot(.5,.976,slate);canvas([100,174,124],green);fruit();post(G,.804*W,.209*W,.081,1.171,[184,137,83],.216);
      break;
    }
    case 'c88FruitEast': { // 左綠棚果攤末端與長籠、右黃磚梯間暗紅窄帶與信箱紅鐵門雙外機
      skin([193,178,145]);
      upper(steel,ink,steel,.518,.714);post(F,.294*L,.112*L,gh,top,brown,.038);upper(slate,ink,null,.092,.294);air(.338);air(.203);slot(.295,.352,red,[103,41,42]);slot(.738,.425,ink);awning(.73*W,.478*W,[89,155,129]);fruit(.737,.409);for(let i=0;i<3;i++)post(G,W*.435,.288,1.108+i*.257,1.287+i*.257,steel,.107);
      break;
    }
    case 'c88FruitThai': { // 左雲泰餐館紫招橘柱綠窗簷、右水果鋪橘色招牌與白簷果檯，灰磚連排長窗
      skin([179,174,161]);
      upper(steel,glass,null,.528,.298);upper(white,ink,silver,.362,.79);floors((y,i,h)=>strip(F,.79*L,L*.388,y+h*.838,[91,154,134],.193,.121));air(.404,2);slot(.337,.605,ink,ink,.052,4);fruit(.233,.319);fruit(.52,.181);slot(.822,.276,brown,glass);post(G,.675*W,.32,.054,gh-1.041,[171,112,66],.208);strip(G,.42*W,.469*W,gh-1.019,[213,161,101],.257,.935);awning(W*.349,W*.62,pale,gh-1.101);
      break;
    }
    case 'c88CopperSteps': { // 白磚梯間橘框小窗與銀籠、底層雙銀門紅貼紙信箱和右側白衣
      skin([216,212,199]);
      floors((y,i,h)=>{pane(F,.576*L,.192*L,y+.177*h,y+.713*h,.088,[166,97,68],ink,1);row(i,y,h,.238*L,.387*L,silver,glass,silver);row(i,y,h,.83*L,.243*L,silver,glass,silver)});slot(.609,.407,steel,slate);slot(.218,.327,brown);hood(steel);for(let j=0;j<3;j++)post(G,(.48+.102*j)*W,.181,1.071,1.893,red,.158);post(G,W*.241,.533,1.209,2.117,white,.192);
      break;
    }
    case 'c88WireStair': { // 暗褐磚直帶黑框方窗與綠小棚，白磚短牆和銀門上纜線、右鐵籠花台
      skin([198,188,171]);
      post(F,M,L*.237,gh,top,[103,83,77],.037);upper(slate,glass,null,.173);upper(steel,glass,steel,.311,.193);upper(silver,glass,silver,.313,.814);rack(.175,.238);strip(F,M,.224*L,gh+dy*.813,green,.152,.101);strip(F,M,L-.139,gh+.216,ink,.073,.056);post(G,C,W-.07,.02,gh-.309,pale,.03);slot(.593,.289,steel,steel);under(.225,.37,white);hood(steel);plants(.811);
      break;
    }
    case 'c88VentSix': { // 通風孔銀捲門與灰白格磚鐵欄銀門、上綠色拱鐵窗雙外機
      skin([197,186,165]);
      mesh(silver,L*.923);arches(.88,.5,0,green);strip(F,M,L*.938,gh+dy*.83,green,.191,.113);air(.366);air(.566);coil(.766,.385);for(let j=0;j<4;j++)for(let i=0;i<4;i++)strip(G,W*(.621+.091*j),.221,gh-.62-i*.152,ink,.171,.061);under(.299,.452,slate);slot(.213,.226,silver,steel);post(G,.254*W,.143,1.142,1.624,red,.112);hood(steel);
      break;
    }
    case 'c88BrickSix': { // 小窗暗紅磚帶與外機黑線、紅門兩側信箱與旁側網籠
      skin([205,196,174]);
      post(F,M,.236*L,gh,top,[100,70,64],.03);upper(silver,ink,steel,.184);upper(steel,glass,steel,.271,.174);upper(white,glass,silver,.286,.813);air(.435);strip(F,M,.911*L,gh+.12,ink,.08,.041);slot(.493,.362,red,[109,35,31]);for(let x of [.362,.637])post(G,x*W,.119,1.057,1.963,gold,.121);for(let j=0;j<3;j++)post(G,.283*W,.286,.825+.248*j,1.026+.248*j,steel,.105);hood(slate);
      break;
    }
    case 'c88FourAC': { // 白磚轉角長鐵籠第二排拱欄，左四台外機雙層架中霧窗黑石腰右紅棚
      skin([210,205,189]);
      mesh(silver,L*.889);arches(.885,.502,1,white,6);rack(.778,.269);slot(.5,.942,ink,glass,.091,6);post(G,.5*W,.34*W,1.076,2.421,steel,.138);post(G,.5*W,.34*W,.05,1.012,ink,.125);for(let x of [.741,.841])for(let y of [.39,1.339])lowerAC(x,y);for(let j=0;j<3;j++)strip(G,.791*W,.213*W,.269+j*.943,silver,.344,.063);post(G,.178*W,.312*W,gh-.991,gh-.098,[126,52,61],.213);
      break;
    }
    case 'c88Seven': { // 白磚金色鐵花窗上綠拱籠雙外機、便利店色帶招左綠直牌
      skin([220,214,200]);
      mesh(pale,L*.83);arches(.799,.495,1,green);air(.29,1);air(.682,1);post(F,.813*L,.491,gh+.088,gh+dy*1.37,[28,108,76],.339);strip(G,C,W*.954,gh-1.139,green,.346,.092);
      break;
    }
    case 'c88WoodBento': { // 白磚百葉鐵窗長凸窗、白底紅字便當招和右白直牌，褐銀捲門雙紅紙
      skin([217,211,197]);
      floors((y,i,h)=>row(i,y,h,M,.845*L,i?steel:pale,slate,i===1?null:silver));post(F,L*.087,.553,gh+.062,gh+dy*1.292,white,.224);for(let j=0;j<4;j++)post(F,L*.087,.262,gh+.27+j*.644,gh+.665+j*.644,j===1?brown:red,.233);shutter(.471*W,.788*W,[119,104,91],.05,gh-1.088);for(let x of [.293,.492])post(G,x*W,.171,1.068,1.693,red,.156);
      break;
    }
    case 'c88Roast': { // 青綠腰白框凸窗與兩台外機，紅石柱黑裙玻璃窗灰簷、紅底白字桶仔雞
      skin([189,195,193]);
      upper(white,slate,null,.859);floors((y,i,h)=>strip(F,M,L*.839,y+h*.122,[124,163,161],.08,h*.134));air(.329);air(.57);post(G,C,W-.031,.031,gh,[116,71,55],.031);slot(.5,.856,ink,[55,52,50],.038,5);post(G,.568*W,.677*W,.057,1.162,[42,35,33],.091);awning(C,.984*W,slate,gh-1.11);
      break;
    }
    case 'c88SchoolPier': { // 白格磚雙列窄鐵窗小綠簷、補習班綠窗下裙接紅褐柱與黑框窗
      skin([194,194,188]);
      upper(white,ink,silver,.301,.31);upper(white,glass,steel,.301,.69);for(let x of [.31,.69])strip(F,x*L,L*.317,gh+dy*.827,green,.184,.071);slot(.5,.94,ink,ink,.044,5);post(G,.691*W,.52*W,.16,1.112,[98,155,71],.093);post(G,.382*W,.102*W,.023,gh-.321,[127,76,63],.119);hood(slate);arc(G,C,.92*W,gh-.472,.389,steel,.377);
      break;
    }
    case 'c88MailBay': { // 米框霧色凸窗、褐框與外機頂網籠，便當店旁銀門信箱深捲門盆栽
      skin([207,201,187]);
      floors((y,i,h)=>row(i,y,h,M,L*.894,i?brown:pale,i?slate:steel,i===2?silver:null));air(.274,1);air(.574,1);slot(.728,.349,steel,slate);for(let j=0;j<5;j++)post(G,.532*W,.251,.654+j*.293,.892+j*.293,silver,.119);coil(.273,.398,[81,73,68]);hood(steel);plants(.431,.119);
      break;
    }
    case 'c88Meatball': { // 左弧角橘白廣告與肉圓褪紅招綠棚藍捲門中柱、右紅白簷餐檯藍凳，上長銀欄雙外機
      skin([214,206,188]);
      post(F,L*.858,.271*L,gh,top,white,.042);post(F,L*.858,.269*L,gh+dy*1.947,top-.127,[220,152,76],.085);for(let j=0;j<3;j++)strip(F,L*.854,.242*L,gh+dy*(2.132+.174*j),j===1?blue:red,.099,.116);pane(F,L*.383,.119*L,gh+.54*dy,gh+.669*dy,.051);row(0,gh,dy,L*.629,L*.141,steel,glass,steel);row(1,gh+dy,dy,L*.39,L*.576,steel,ink,steel);air(.191,1);air(.502,1);for(let x of [.218,.617])pane(F,x*L,.122*L,gh+dy*2.23,gh+dy*2.829,.059,pale,slate);shutter(W*.738,W*.499,[35,72,88],.054,gh-1.116);post(G,.734*W,.333,.049,gh-1.142,slate,.181);post(G,.734*W,.31,1.282,1.962,pale,.192);awning(W*.745,W*.499,[92,115,97],gh-1.104);slot(.24,.451,steel,ink);awning(W*.24,W*.468,pale);for(let j=0;j<8;j++)post(G,W*(.04+j*.057),W*.028,gh-.572,gh-.401,[170,101,90],.365);post(G,.214*W,.296*W,.073,.849,steel,.144);for(let x of [.126,.342,.413])post(G,x*W,.411,.022,.413,blue,.163);
      break;
    }
    case 'c88SilverEntry': { // 左柱綠盆及銀雙扇、右深褐捲門紅貼與黑褐磚柱信箱，淡米凸窗鏽簷上褐框與銀網
      skin([207,202,191]);
      floors((y,i,h)=>row(i,y,h,M,L*.913,i===1?brown:pale,steel,i===2?steel:null));air(.693,1);strip(F,M,.938*L,gh+dy*.812,[132,87,59],.155,.062);post(G,C,W-.029,.045,gh,[72,60,57],.031);slot(.645,.307,silver,steel);coil(.253,.438,[83,70,60]);post(G,.117*W,.142,1.088,1.599,red,.126);for(let j=0;j<4;j++)post(G,.841*W,.263,.777+j*.268,.988+j*.268,steel,.157);post(G,.958*W,.051*W,.04,gh-.29,slate,.112);plants(.919);hood(steel);
      break;
    }
    case 'c88SoupTray': { // 米框灰凸窗雙機與窄縫，褐鐵門前麵線攤金屬架橘盆、橙字直招
      skin([199,190,176]);
      floors((y,i,h)=>row(i,y,h,.618*L,L*.701,i?brown:pale,steel,i===2?steel:null));air(.422,1);air(.751,1);post(F,.13*L,.198*L,gh,top,slate,.056);post(F,.229*L,.172*L,gh+.139,gh+dy*1.48,pale,.216);for(let j=0;j<7;j++)strip(F,.229*L,.082*L,gh+.366+j*.489,[197,122,44],.229,.266);shutter(.623*W,.716*W,[78,64,52],.057,gh-1.116);slot(.147,.176,steel,slate);post(G,.274*W,.283*W,.084,.809,steel,.174);post(G,.274*W,.196*W,.815,1.186,[218,103,42],.197);for(let x of [.487,.699])post(G,x*W,.046,.051,1.643,brown,.184);for(let i=0;i<4;i++)strip(G,.593*W,.213*W,.251+i*.411,steel,.198,.066);
      break;
    }
    case 'c88GreenCrate': { // 橘磚小窗銀籠綠簷與灰折窗冷氣，蔬果店薄荷棚下疊紅籃與攤檯
      skin([188,179,166]);
      post(F,L*.775,L*.441,gh,top,[165,107,77],.037);upper(steel,ink,silver,.234,.693);upper(steel,glass,null,.48,.27);air(.374,1);strip(F,.693*L,.258*L,gh+.83*dy,green,.186,.138);slot(.5,.957,ink);strip(G,C,W-.039,gh-.945,[199,226,203],.095,.894);awning(C,W-.047,[119,189,155],gh-1.012);fruit(.379,.657);for(let j=0;j<5;j++)post(G,W*.848,W*.174,.043+j*.337,.339+j*.337,j===2?green:red,.174);
      break;
    }
    case 'c88VentRoll': { // 巷口11號銀色通風捲門右內嵌小門、綠簷下灰邊，上金籠與雙外機花盆
      skin([197,190,172]);
      floors((y,i,h)=>row(i,y,h,M,L*.906,slate,ink,i?slate:[193,167,115]));air(.148);air(.853);rack(.346,.358);shutter(.596*W,.678*W);shutter(.154*W,.176*W,steel,.049,gh-.65);for(let j=0;j<8;j++)strip(G,(.174+.099*j)*W,.138,gh-.552-j%2*.067,ink,.095,.042);hood([137,160,118]);strip(G,C,.94*W,gh-.391,steel,.389,.091);
      break;
    }
    case 'c88MailFour': { // 巷邊7號紅褐磚金色鐵花、纜線鏽簷，銀門四信箱與左藍捲門
      skin([193,185,168]);
      post(F,.292*L,L*.48,gh,top,[126,84,68],.035);upper(pale,slate,null,.376,.762);upper(gold,ink,gold,.422,.296);for(let j=0;j<3;j++)strip(F,L*.347,.641*L,gh+.126+j*.241,ink,.185,.029);coil(.782,.381,[68,95,117]);slot(.31,.49,steel,slate);for(let j=0;j<4;j++)post(G,W*.431,.329,.667+.367*j,.821+.367*j,pale,.129);hood(brown);pipe(.063);
      break;
    }
    case 'c88English': { // 米石大門框直壁燈、鮮綠招外語班玻璃門貼紅榜，平頂橫欄
      skin([206,193,168]);
      slot(.478,.841,slate,glass,.043,5);for(let i=0;i<3;i++)post(G,W*(.321+i*.121),.112*W,1.071,1.846,red,.134);for(let i=0;i<3;i++)post(G,W*(.321+i*.121),.089*W,1.132,1.797,white,.148);post(G,.053*W,.194,1.497,2.183,white,.177);strip(G,C,W-.069,gh-.061,slate,.161,.051);
      break;
    }
    case 'c88RustedRoof': { // 灰白凸牆鏽斑簷、短白鐵窗和排氣孔，下橫欄窗堆白板與外露水管
      skin([195,196,188]);
      floors((y,i,h)=>row(i,y,h,M,L*(i?.868:.448),silver,slate,silver));strip(F,M,L*.943,gh+dy*.833,brown,.19,.129);for(let x of [.236,.395,.719])strip(F,x*L,.121*L,gh+dy*.834,pale,.2,.091);post(F,L*.837,.184,gh+.56*dy,gh+.62*dy,slate,.193);sash(.529,.801,slate);for(let j=0;j<4;j++)post(G,(.343+j*.103)*W,.087*W,.4,1.716+(j%3)*.232,white,.139);hood(silver);pipe(.109);strip(G,C,W-.061,gh-.272,pale,.378,.062);
      break;
    }
    case 'c88RoundPink': { // 車道旁粉磚弧形陽台冷氣和白霧窗，下矮牆黑欄綠籬
      skin([219,200,198]);
      floors((y,i,h)=>{row(i,y,h,M,.728*L,pale,i?slate:silver);strip(F,M,L*.805,y+h*.131,[191,161,159],.159,h*.235);strip(F,M,L*.809,y+h*.373,ink,.174,.06);arc(F,M,L*.809,y+h*.743,.337,[174,153,147],.173)});air(.76,1);slot(.5,.789,steel,slate);hedge(.5,.958,1.913);grille(G,C,W*.947,.353,1.187,.186,ink,14);
      break;
    }
    case 'c88Diecast': { // 米色石框壁燈、黑底模型車招與橫百葉，下黑框玻璃窗灰簾和成疊紙箱
      skin([206,193,168]);
      slot(.5,.818,ink,[51,55,56],.046,5);ribs(G,W*.733,W*.277,.124,1.87,steel,.094);for(let j=0;j<5;j++)strip(G,C,.818*W,1.93+.119*j,brown,.106,.068);for(let x of [.37,.47])for(let j=0;j<3;j++)post(G,x*W,.094*W,.067+.357*j,.406+.357*j,j===2?[187,153,101]:[211,182,136],.127);post(G,W*.052,.166,1.505,2.175,white,.172);strip(G,C,W-.069,gh-.061,slate,.161,.051);
      break;
    }
    case 'c88BrownKitchen': { // 灰藍鋁窗銀籠，暗褐小館招與半開棕捲門、橫排餐點菜單
      skin([189,185,180]);
      floors((y,i,h)=>row(i,y,h,M,.864*L,slate,glass,i<2?steel:null));slot(.5,.903,brown,[52,42,39]);shutter(C,.882*W,[66,43,37],1.397,gh-1.061,.102);strip(G,C,.849*W,1.044,pale,.126,.345);for(let i=0;i<6;i++)post(G,(.151+i*.135)*W,.114*W,1.122,1.32,i%2?gold:red,.137);
      break;
    }
    case 'c88SpiceRoll': { // 紅色滷味牌與深綠捲門、紅白布簷，白磚綠簷拱鐵窗外機及右側褐磚帶
      skin([212,208,200]);
      post(F,L*.097,.182*L,gh,top,[121,96,88],.032);upper(silver,glass,silver,.725,.583);arches(.726,.583,0,pale);strip(F,.583*L,.784*L,gh+dy*.825,[132,164,137],.201,.119);air(.584,1);air(.851,1);shutter(W*.573,.751*W,[35,56,60],.041,gh-1.08);awning(.53*W,.672*W,red,gh-1.063);strip(G,.53*W,.652*W,gh-1.306,pale,.379,.153);post(G,.137*W,.189,.072,gh-1.037,red,.128);
      break;
    }
    case 'c88PinkStair': { // 粉紅梯間窄橫窗、拱形長鐵窗雙外機，綠簷下紅紙與銀捲門盆樹
      skin([187,167,151]);
      post(F,.817*L,.338*L,gh,top,[179,126,116],.032);floors((y,i,h)=>pane(F,.817*L,.284*L,y+.436*h,y+.671*h,.058,brown,ink));upper(silver,ink,silver,.587,.33);arches(.552,.33);air(.241);air(.466);slot(.807,.272,pale,slate);coil(.349,.539);hood([136,162,138]);plants(.183,.314,.472);post(G,.704*W,.133,1.073,1.668,red,.151);
      break;
    }
    case 'c88CornerWire': { // 綠簷長鐵籠及外牆水平管線，底層黑窗晾衣、紅紙窄門盆栽
      skin([188,180,164]);
      mesh(steel,L*.891);strip(F,M,L*.92,gh+dy*.822,[124,155,116],.199,.079);strip(F,M,L-.073,gh+.201,silver,.074,.087);under(.651,.614,ink);sash(.236,.199,brown);post(G,.235*W,.167,1.495,1.941,red,.155);dry(.625,.412,1.386);plants(.115,.339);hood(steel);
      break;
    }
    case 'c88BlueClothes': { // 綠棚紅邊、暗紅門前晾藍紅衣褲，銀長籠與褐鐵窗窄外機
      skin([177,173,163]);
      upper(steel,ink,silver,.652,.637);upper(brown,slate,brown,.219,.159);air(.477,1);strip(F,.633*L,.674*L,gh+.829*dy,green,.193,.089);post(F,.567*L,.224,gh+.42*dy,gh+.53*dy,red,.211);sash(.478,.807,slate);post(G,.818*W,.112*W,.097,2.157,[102,43,37],.118);dry(.528,.691,2.043);canvas([166,199,169],red);plants(.116);
      break;
    }
    case 'c88CornerPillar': { // 米磚半高牆與褐腰帶、橫窗及紅磚門柱，銀色長窗籠左外機、上層綠簷
      skin([197,179,152]);
      upper(silver,slate,pale,.876);air(.842);shades([160,182,139]);slot(.585,.754,brown,ink,1.363,5);strip(G,.584*W,.76*W,1.218,[108,51,42],.128,.14);sash(.099,.146,slate);post(G,.19*W,.116,.02,gh-.25,[127,58,48],.167);hood(steel);
      break;
    }
    case 'c88EnglishGate': { // 外語班另一入口、米石柱與玻璃雙扇門、綠楣及側邊窄黑捲門
      skin([206,193,168]);
      slot(.356,.574,ink,glass,.043,4);post(G,.356*W,.581*W,gh-1.061,gh-.33,[52,120,52],.134);post(G,.515*W,.089*W,.207,1.763,red,.104);coil(.834,.227,ink);strip(G,C,W-.069,gh-.061,slate,.161,.051);post(G,.679*W,.169,1.429,2.173,white,.177);
      break;
    }
    case 'c88WingPane': { // 白磚銀籠與褐磚梯間窄橫窗，下左銀門暗紅簷、右銜接隔壁麵店深磚半牆玻璃窗
      skin([183,172,161]);
      post(F,.263*L,.465*L,gh,top,[138,108,103],.032);upper(slate,ink,null,.404,.268);upper(silver,slate,silver,.439,.739);air(.685);sash(.742,.43,steel);awning(.742*W,.468*W,red);slot(.266,.417,brown,glass,1.171);post(G,.266*W,.43*W,.044,1.163,[92,56,47],.092);strip(G,.266*W,.43*W,gh-.886,[183,48,49],.123,.646);
      break;
    }
    case 'c88NoodleBrick': { // 巷左1號紅底白字麵店，白拱花欄盆栽與暗格柵，深磚窗台和右側開口
      skin([224,218,207]);
      upper(white,slate,pale,.887);arches(.886,.5,0,white,6);rack(.57,.623);if(n>1)for(let j=0;j<8;j++)strip(F,M,.899*L,gh+dy*(1.24+j*.066),slate,.187,.056);slot(.5,.911,brown,ink);post(G,.737*W,.424*W,.052,1.152,[94,58,46],.112);for(let j=0;j<6;j++)strip(G,.737*W,.419*W,.157+j*.167,[145,113,96],.14,.022);post(G,.071*W,.106,.389,1.814,red,.146);awning(C,W-.074,silver,gh-1.071);plants(.125);
      break;
    }
    case 'c88JadePane': { // 白灰磚長窗轉折外推綠玻璃、黑立管與銀簷，深框玻璃門前盆樹
      skin([191,191,188]);
      floors((y,i,h)=>{row(i,y,h,M,.877*L,silver,[64,106,98]);post(F,.247*L,.274*L,y+.205*h,y+.795*h,[91,140,129],.096);strip(F,.247*L,.277*L,y+.501*h,slate,.119,.057)});post(F,.064*L,.113,gh,top,ink,.152);slot(.5,.87,slate,glass,.059,5);hood(steel);hedge(.625,.612,1.154);plants(.124,.253,.833);
      break;
    }
    case 'c88RoseEntry': { // 粉磚弧形陽台左端外機、右側深窗帶，綠籬間灰欄門前雙階與柱燈
      skin([215,194,192]);
      floors((y,i,h)=>{row(i,y,h,.585*L,.699*L,pale,slate);pane(F,.109*L,.137*L,y+.036*h,y+.976*h,.073,ink,glass,1);strip(F,.588*L,.739*L,y+h*.136,[187,155,151],.168,.243*h);arc(F,.588*L,.726*L,y+h*.762,.288,[178,149,142],.185)});air(.826);air(.826,1);air(.826,2);sash(.531,.348,slate);hedge(.179,.315,1.877);hedge(.831,.287,1.522);post(G,.337*W,.212,.041,1.411,pale,.184);post(G,.337*W,.171,1.415,1.638,white,.193);for(let j=0;j<2;j++)strip(G,.528*W,.365*W,.036+j*.114,steel,.197-j*.031,.101);
      break;
    }
  }
}

// 737 巷市場在地籍輪廓上連成一條長邊。由北往南分成十三開間，對正固定店格。
// u 從街景右側量起，樓上、退縮的一樓分別使用自己的長度。
function nhLaneD88(F,G,gh,top,bf,trim) {
  const ash=[152,156,151], steel=[184,191,189], white=[229,228,217], ink=[39,44,47];
  const glass=[64,88,94], pale=[187,207,207], moss=[69,111,82], jade=[59,117,103];
  const cream=[209,196,171], tile=[175,127,111], red=[176,48,43], wood=[124,80,54], gold=[231,173,59];
  const n=bf-1,dy=n?(top-gh)/n:0,m=F.L/2,c=G.L/2;
  const bay=(f,k,count)=>({L:f.L/count,
    face:(x,...rest)=>f.face(x+f.L*k/count,...rest),
    box:(x,...rest)=>f.box(x+f.L*k/count,...rest)});
  function glassRow(f,x,w,y,t,v,num,tint=glass,frame=steel) {
    f.face(x,v,w,y,t,frame);
    const a=w/num;
    for(let i=0;i<num;i++) {
      const u=x+(i+.5-num/2)*a;
      f.face(u,v+.012,a-.05,y+.051,t-.051,tint);
      f.face(u,v+.021,a-.09,t-.18,t-.095,pale);
    }
  }
  function cooler(f,x,y,v=.14) {
    f.box(x,v,.78,.24,y,y+.52,white);
    f.face(x+.07,v+.133,.46,y+.055,y+.46,[89,92,88]);
    for(let j=0;j<4;j++) f.face(x+.07,v+.144,.46,y+.116+j*.08,y+.14+j*.08,ash);
    f.face(x-.28,v+.134,.1,y+.34,y+.396,glass);
  }
  function cage(f,x,w,y,t,cover,metal,arched=false) {
    glassRow(f,x,w-.11,y,t,.066,Math.ceil(w/1.16));
    f.box(x,.218,w,.413,y-.082,y,metal);
    f.box(x,.265,w+.04,.478,t,t+.072,cover);
    for(const s of [-1,1]) f.box(x+s*(w/2-.023),.22,.046,.41,y,t,metal);
    const k=Math.ceil(w/.237);
    for(let j=1;j<k;j++) f.face(x+w*(j/k-.5),.428,.026,y,t,metal);
    for(const h of [y+.24,t-.27]) f.face(x,.437,w,h,h+.037,metal);
    if(arched) {
      const step=w/Math.max(1,Math.round(w/.95));
      for(let z=step*.5;z<w;z+=step) {
        f.face(x-w/2+z,.448,step*.65,t-.13,t-.087,metal);
        for(const s of [-1,1]) f.face(x-w/2+z+s*step*.36,.453,.046,t-.24,t-.13,metal);
      }
    }
  }
  function shutter(f,x,w,y,t,paint) {
    f.face(x,.082,w,y,t,paint);
    for(let h=y+.08;h<t-.04;h+=.122) f.face(x,.099,w,h,h+.012,ink);
  }
  function pots(f,x,y,v) {
    for(let j=-1;j<=1;j++) {
      const u=x+j*.31;
      f.box(u,v,.228,.21,y,y+.22,j?tile:cream);
      f.box(u,v,.26,.24,y+.22,y+.43+(j+1)*.086,j?moss:jade);
    }
  }
  function counter(g,x,w,accent,food,canopy) {
    // 櫃體下留出腳輪，兩根立柱支撐攤頂燈箱。
    for(const s of [-1,1]) {
      const u=x+s*(w/2-.079);
      g.box(u,.53,.124,.105,.03,.17,ink);
      if(canopy) g.box(u,.55,.043,.043,1.02,1.94,steel);
    }
    g.box(x,.44,w,.55,.16,.94,steel);
    g.face(x,.733,w-.084,.235,.856,accent);
    g.box(x,.454,w+.05,.628,.94,1.025,white);
    if(canopy) {
      g.box(x,.455,w+.11,.655,1.94,2.31,accent);
      g.face(x,.796,w-.04,1.981,2.267,white);
      for(let j=-2;j<=2;j++) g.face(x+j*w*.175,.81,w*.13,2.025,2.206,j===0?accent:tile);
    }
    const step=w/5;
    for(let k=-2;k<=2;k++) {
      const u=x+k*step;
      g.box(u,.458,step-.04,.43,1.025,1.093,ash);
      g.box(u,.458,step-.09,.33,1.093,1.22+(k%2)*.042,food[k+2]);
    }
  }
  if(trim==='d88Market') {
    F.face(m,.018,F.L,gh,top,cream);
    G.face(c,.024,G.L,0,gh,[61,57,53]);
    for(let j=0;j<13;j++) {
      const f=bay(F,j,13),g=bay(G,j,13),u=f.L/2,w=g.L/2;
      const color=[red,gold,red,[196,119,133],pale,white,wood,red,steel,red,gold,wood,gold][j];
      const hood=[2,3,4,8,11,12].includes(j)?jade:ash;
      const rail=[1,3,4,6,8,10,12].includes(j)?white:steel;
      for(const s of [-1,1]) {
        f.face(u+s*f.L*.207,.032,f.L*.323,gh,top,tile);
        g.box(w+s*(w-.105),.102,.2,.176,0,gh,j===12?gold:[126,77,62]);
      }
      f.box(.083,.079,.134,.123,gh,top,ash);
      for(let r=0;r<n;r++) {
        const y=gh+r*dy, t=y+dy-.365;
        const long=j===5 || j===12 || (j===11 && r>0) || (r===1 && [0,1,2,9].includes(j));
        if(j===5 && !r) {
          f.face(u,.04,f.L-.5,y,t,[137,161,172]);
          glassRow(f,u,f.L-.72,y+.12,t-.11,.058,5,glass,cream);
          f.box(u,.365,f.L-.22,.70,y,y+.13,ash);
          f.box(u,.69,f.L-.24,.052,y+1.10,y+1.16,steel);
          for(let k=-12;k<=12;k++) f.face(u+k*.224,.721,.031,y+.13,y+1.10,steel);
          pots(f,u+1.85,y+.13,.52);
          for(let k=0;k<4;k++) f.face(u-1.85+k*.32,.55,.28,y+.41,y+1.32,k%2?tile:pale);
        } else if(long) {
          cage(f,u,f.L-.44,y+.61,t,hood,rail,true);
          if(!r || j===9) pots(f,u-.93,y+.62,.24);
        } else {
          for(const s of [-1,1]) {
            const x=u+s*f.L*.207;
            if(j===2 && !r) {
              f.box(x,.219,1.82,.39,y+.59,t,ash);
              glassRow(f,x,1.75,y+.612,t-.027,.434,3,[77,103,101]);
            } else if((j===11 && !r)||(j===10 && r===1)){
              glassRow(f,x,1.56,y+.91,t,.07,2);
              f.box(x,.195,1.8,.35,t,t+.064,ash);
            } else cage(f,x,1.78,y+.76,t,hood,rail,!r && [0,6,8].includes(j));
          }
          if(!r && [2,4,6,8].includes(j)) {
            cooler(f,u,y+.24);
            if(j!==4) cooler(f,u,y+.84);
          } else if(r && (r+j)%3===0) cooler(f,u-1.23,y+.106);
        }
      }
      // 跨戶外線與接縫、鐵皮短簷，攤車外緣仍在騎樓內側。
      f.face(u,.192,f.L,gh+.133,gh+.17,ink);
      f.face(u,.198,f.L,gh+.24,gh+.279,ink);
      g.box(w,.415,g.L-.04,.796,gh-1.224,gh-1.104,j===12?gold:ash);
      if(j===7) {
        glassRow(g,w,g.L-.54,.046,gh-1.25,.062,4,cream,ink);
        for(const s of [-1,1]) {
          const x=w+s*.826;
          g.box(x,.49,1.59,.637,.08,.88,red);
          g.box(x,.505,1.64,.664,.88,.96,steel);
          for(let k=0;k<6;k++){
            const a=x+(k-2.5)*.25;
            g.box(a,.5,.203,.31,.96,1.03,[pale,moss,white,tile,white,gold][k]);
            for(let r=0;r<5;r++) g.face(a,.134,.175,1.11+r*.236,1.308+r*.236,[red,white,glass,gold,jade][(k+r)%5]);
          }
        }
      } else if(j===4 || j===5) {
        glassRow(g,w,g.L-.54,.042,gh-1.27,.053,5,j===4?[123,160,168]:glass);
        if(j===5) for(let k=0;k<8;k++) g.box(w-1.83+k*.302,.334,.262,.42,.12,1.46+(k%3)*.166,[tile,white,moss,pale][k%4]);
        else {
          g.face(w-.93,.11,.65,.99,2.05,white);
          g.face(w-.93,.124,.47,1.68,1.83,jade);
          g.box(w+1.37,.32,1.46,.48,.04,1.19,white);
        }
      } else {
        if([6,9,10,11].includes(j)) shutter(g,w,g.L-.54,j===9?.72:.028,gh-1.25,j===10?ash:[35,77,80]);
        else glassRow(g,w,g.L-.54,.05,gh-1.26,.064,4,j===12?wood:glass);
        const food=j===0?[moss,cream,jade,white,gold]:j===3?[tile,pale,white,tile,white]:[wood,gold,tile,cream,wood];
        if(j===12) {
          g.box(w,.398,3.12,.59,.055,1.18,ash);
          for(let k=-1;k<=1;k++) g.box(w+k*.825,.39,.62,.45,1.18,1.47,steel);
          for(let k=-3;k<=3;k++) g.face(w+k*.52,.174,.48,1.82,2.22,k%2?gold:white);
        } else {
          counter(g,w+(j%2?.96:-.96),2.18,color,food,true);
          if(j<=2||j===6||j===10) counter(g,w+(j%2?-1.4:1.4),1.85,j===1?red:wood,food,false);
          else pots(g,w+(j%2?-1.65:1.65),.09,.47);
        }
      }
    }
    return;
  }
  if(trim==='d88Church') {
    F.face(m,.02,F.L,gh,top,white);
    G.face(c,.02,G.L,0,gh,white);
    for(let i=0;i<n;i++) {
      const y=gh+i*dy;
      F.box(m*1.255,.16,F.L*.67,.28,y+.42,y+dy-.42,ink);
      glassRow(F,m*1.255,F.L*.65,y+.56,y+dy-.57,.337,6,[53,71,78],ink);
    }
    glassRow(F,m*.21,F.L*.193,gh+.05,top-.1,.062,3,glass,ink);
    F.box(m*.637,.18,.144,.15,gh+.63,gh+3.61,red);
    F.box(m*.637,.19,1.47,.15,gh+2.52,gh+2.69,red);
    glassRow(G,c,G.L-.59,.07,gh-.34,.056,8,[98,43,49],ink);
    glassRow(G,c*.38,G.L*.28,.07,gh-.41,.096,3,glass,ink);
    G.box(c*1.238,.223,G.L*.62,.369,gh-.91,gh-.27,[193,109,118]);
    return;
  }
  const cafe=trim==='d88Coffee',side=trim==='d88Side',rack=trim==='d88Rack';
  const yard=trim==='d88Yard',stall=trim==='d88Stall',iron=trim==='d88Iron';
  if(cafe||side||rack||yard||stall||iron) {
    F.face(m,.015,F.L,gh,top,stall||iron?white:cafe?[209,187,172]:yard?[174,170,160]:cream);
    G.face(c,.018,G.L,0,gh,stall?ash:ink);
    if(stall) {
      for(let i=1;i<=4;i++) F.face(i*F.L/5,.043,.043,gh,top,ash);
      F.box(m,.092,F.L,.153,gh+.17,gh+.37,ash);
      G.box(c,.471,G.L-.08,.9,gh-.72,gh-.56,jade);
      G.face(c,.94,G.L-.08,gh-.9,gh-.71,[79,125,167]);
      for(let j=-2;j<=2;j++) G.box(c+j*.656,.46,.635,.58,.067,.68+(j%2)*.14,j%2?cream:wood);
      return;
    }
    for(let r=0;r<n;r++) {
      const y=gh+dy*r;
      if(cafe) {
        F.box(m*.49,.204,F.L*.422,.37,y+.49,y+dy-.19,white);
        glassRow(F,m*.49,F.L*.39,y+.77,y+dy-.33,.398,6);
        cage(F,m*1.453,F.L*.44,y+.636,y+dy-.32,ash,steel,true);
        if(!r) pots(F,m*1.62,y+.64,.24);
      } else if(side) {
        for(const s of [-1,1]) cage(F,m+s*m*.49,m*.731,y+.72,y+dy-.38,jade,steel,true);
        cooler(F,m,y+.31);
      } else {
        cage(F,m,F.L-.61,y+.754,y+dy-.39,rack||yard?jade:ash,iron?steel:white,rack);
        cooler(F,m-.63,y+.107);
        if(yard) cooler(F,m+.29,y+.107);
        if(!r && (yard||iron)) for(let j=0;j<4;j++) F.face(m-1.16+j*.506,.286,.367,y+1.26,y+1.97,j%2?white:pale);
      }
    }
    if(cafe) {
      glassRow(G,c*.493,G.L*.452,.08,gh-.23,.077,6);
      G.box(c*1.5,.511,c-.123,.97,gh-1.35,gh-1.16,[33,78,55]);
      for(let j=0;j<6;j++) G.box(c+.47+j*(c-.94)/5,.708,.033,.048,.04,.84,ink);
      G.box(c*1.5,.71,c-.255,.054,.841,.895,ink);
      pots(G,c*1.3,.06,.843);
      G.box(c*1.822,.746,.84,.234,1.09,2.017,ink);
      for(let j=-2;j<=2;j++) G.face(c*1.822,.88,.94-Math.abs(j)*.13,1.59+j*.155,1.74+j*.155,cream);
    } else if(side) {
      F.box(.171,.156,.083,.121,gh,top,ash);
      G.box(c,.518,G.L-.11,.939,gh-.71,gh-.56,jade);
      G.face(c,.996,G.L-.12,gh-.89,gh-.694,cream);
      glassRow(G,c,G.L-.4,.13,gh-1.05,.06,6);
      G.face(c*1.57,.124,.29,.95,1.41,red);
      G.box(c*1.22,.285,1.34,.49,.066,.911,gold);
      for(let j=0;j<2;j++) G.box(c*1.544+.476*j,.509,.31,.31,.053,.451,[202,95,43]);
      cooler(G,c*.31,1.93,.237);
    } else if(rack) {
      G.box(c,.461,G.L-.12,.839,gh-.63,gh-.48,jade);
      for(let k=0;k<3;k++) G.box(c,.19+.211*k,1.76,.205,.012,.37-k*.11,white);
      glassRow(G,c,G.L-.4,.373,gh-.83,.046,4);
      for(const s of [-1,1]) {
        const x=c+s*1.61;
        G.box(x,.44,1.31,.064,1.67,1.734,steel);
        for(let j=-2;j<=2;j++) G.box(x+j*.24,.44,.211,.31,.51+j*.047,1.67,[jade,white,tile,cream,red][j+2]);
      }
    } else {
      glassRow(G,c,G.L-.33,.07,gh-.45,.062,4);
      for(let k=-7;k<=7;k++) G.face(c+(c-.24)*k/7,.127,.047,.09,gh-.5,steel);
      G.box(c,.289,G.L-.14,.529,gh-.4,gh-.24,iron?tile:ash);
    }
    return;
  }
  if(trim==='d88East'||trim==='d88Fan'||trim==='d88Kind'||trim==='d88Noodles') {
    const fan=trim==='d88Fan',school=trim==='d88Kind',east=trim==='d88East',noodle=trim==='d88Noodles';
    F.face(m,.016,F.L,gh,top,[212,209,199]);
    G.face(c,.014,G.L,0,gh,fan||school?[188,184,170]:ink);
    for(let r=0;r<n;r++) {
      const y=gh+r*dy;
      F.face(m,.102,F.L,y+.33,y+.383,ink);
      if(east) {
        for(let j=0;j<3;j++) cage(F,m*(.56+j*.563),1.48,y+.58,y+dy-.612,r?ash:white,white,!r);
        if(!r) cooler(F,m*1.42,y+.023);
      } else if(school) {
        glassRow(F,m*1.23,.674,y+1.08,y+dy-.82,.061,1,glass,ash);
        cage(F,m*.885,1.688,y+.584,y+dy-.66,ash,steel);
        F.box(m*.885,.291,1.94,.55,y+dy-.62,y+dy-.51,ash);
        if(!r) cooler(F,m*.885,y+.012);
      } else if(fan) {
        cage(F,m*.671,1.28,y+.584,y+dy-.74,ash,steel,true);
        glassRow(F,m*1.529,.62,y+1.05,y+dy-.65,.064,1);
      } else {
        pots(F,m*1.891,y+.228,.345);
        for(let j=0;j<4;j++) {
          const x=m*(.241+j*.405);
          cage(F,x,j===1?.82:1.28,y+.744,y+dy-.79,r?jade:ash,steel);
        }
        cage(F,m*1.852,1.22,y+.864,y+dy-.32,jade,steel);
      }
    }
    if(east) {
      G.face(c,.051,G.L,.01,gh,[141,72,54]);
      shutter(G,c*.589,G.L*.472,.038,gh-.67,[142,137,123]);
      glassRow(G,c*1.478,G.L*.344,.055,gh-.68,.064,6);
      G.box(c,.351,G.L-.08,.658,gh-.651,gh-.415,[132,121,100]);
      G.box(c*.142,.482,G.L*.14,.881,gh-.793,gh-.664,jade);
      G.face(c*.256,.15,.421,.16,gh-.68,red);
    } else if(noodle) {
      G.box(c,.45,G.L-.1,.872,gh-1.26,gh-1.09,[82,88,87]);
      glassRow(G,c*.691,G.L*.35,.041,gh-1.33,.066,5,glass,cream);
      G.box(c*.329,.167,.128,.234,.018,gh-1.27,ash);
      G.box(c*.922,.384,1.28,.61,.81,1.011,steel);
      G.face(c*.922,.706,.934,.873,.973,ash);
      G.box(c*.922,.188,.049,.047,1.012,1.36,steel);
    } else {
      glassRow(G,c*(fan?.573:.88),1.32,.81,2.163,.064,3);
      const x=fan?c*1.43:c*1.472;
      G.box(x,.148,.086,.104,.042,gh,ash);
      cooler(G,x,gh-.839,.261);
      cooler(G,c*(fan?1.02:.88),gh-.767,.282);
      if(school) G.face(c*.194,.184,1.75,gh-1.09,gh-.131,[191,157,163]);
    }
    return;
  }
  if(trim==='d88Burger'||trim==='d88Piano') {
    const breakfast=trim==='d88Burger',k=breakfast?.552:1.464;
    F.face(m,.019,F.L,gh,top,cream);
    G.face(c,.026,G.L,0,gh,ink);
    for(let r=0;r<n;r++) {
      const y=gh+r*dy;
      if(!r) {
        const v=breakfast?.45:.143;
        F.box(m*k,v/2,m*.893,v-.02,y+.635,y+dy-.491,breakfast?white:ash);
        glassRow(F,m*k,m*.857,y+.772,y+dy-.61,v+.02,5,glass,breakfast?white:ash);
      } else {
        cage(F,m*k,m*.904,y+.595,y+dy-.477,jade,breakfast?steel:white,!breakfast);
        if(!breakfast) pots(F,m*k+.62,y+.64,.258);
      }
      cage(F,m*(2-k),m*.766,y+.721,y+dy-.482,ash,steel);
      cooler(F,m*(2-k),y+.119);
    }
    if(breakfast) {
      shutter(G,c*1.485,c*.86,.025,gh-.67,[110,107,98]);
      G.face(c*1.144,.116,.45,.21,gh-.862,red);
    } else {
      glassRow(G,c*1.479,c*.89,.04,gh-1.13,.055,5,glass,[102,65,66]);
      shutter(G,c*1.135,c*.337,.022,gh-1.14,[40,72,70]);
      G.face(c*1.821,.118,.812,.051,gh-1.122,[121,42,46]);
      for(let i=0;i<8;i++) G.face(c*1.461+i*.254,.118,.21,1.32,1.67,white);
      shutter(G,c*.465,c*.817,.041,gh-.661,[75,74,66]);
    }
    return;
  }
  if(trim==='d88Vent'||trim==='d88Rust') {
    const vent=trim==='d88Vent';
    F.face(m,.017,F.L,gh,top,vent?[204,200,191]:cream);
    G.face(c,.018,G.L,0,gh,ink);
    for(let i=0;i<n;i++) {
      const y=gh+i*dy;
      cage(F,m*1.514,m*.739,y+.608,y+dy-.423,vent?ash:jade,vent?ink:steel);
      if(vent && !i) {
        F.box(m*.852,.133,m*.404,.206,y+.565,y+dy-.393,white);
        for(let j=0;j<13;j++) F.face(m*.852,.254,m*.373,y+.64+j*.155,y+.715+j*.155,ash);
      } else glassRow(F,m*.852,m*.265,y+.918,y+dy-.804,.061,2);
      glassRow(F,m*.394,m*.472,y+.702,y+dy-.409,.076,3,glass,ink);
      cooler(F,m*.817,y+.017);
    }
    if(vent) {
      shutter(G,c*.582,c*.987,.08,gh-.539,steel);
      for(let j=0;j<5;j++) for(let i=0;i<12;i++) G.face(c*(.156+i*.075),.112,.116,gh-1.39+j*.151,gh-1.343+j*.151,ink);
      glassRow(G,c*1.522,c*.882,1.37,gh-.613,.077,6);
      G.face(c*1.522,.062,c*.882,.043,1.37,ash);
      pots(G,c*1.46,.06,.445);
    } else {
      cage(G,c*1.372,c*1.124,.23,gh-.638,ash,steel,true);
      shutter(G,c*.396,c*.706,.051,gh-.649,[128,104,81]);
      G.box(c*.396,.259,c*.749,.477,gh-.644,gh-.402,[98,119,100]);
    }
    return;
  }
  if(trim.startsWith('d88Lot')) {
    const north=trim==='d88LotNorth', gate=trim==='d88LotGate';
    const d=G.depth, L=G.L, iron=[51,49,48], brick=[136,62,49], grey=[90,89,82];
    const solid=(x,z,w,depth,h,tint)=>{
      G.box(x,z,w,depth,.036,h,tint);
      G.solid(x,z,w,depth,h);
    };
    if(trim==='d88LotShed') {
      solid(c,c,L,L,2.01,ash);
      G.box(c,c,L,L,2.01,2.94,[109,126,86]);
      for(let j=1;j<24;j++) G.face(L*j/24,L+.016,.024,2.02,2.93,moss);
      G.box(c,c+.1,L,L+.2,2.94,3.05,wood);
      for(let j=0;j<5;j++) G.face(c+.49,L+.022,1.92,.75+j*.18,.91+j*.18,steel);
      pots(G,.56,.04,L+.16);
      return;
    }
    if(trim.startsWith('d88LotSite')) {
      // 19 弄 4 至 14 號，前排鐵網、局部擋板，施工架往後退至同一條線。
      const v=d-.16, pole=trim.endsWith('Pole'), tree=trim.endsWith('Tree');
      G.solid(c,v,L,.082,1.63);
      for(const y of [.2,.96,1.57]) G.box(c,v,L,.04,y,y+.037,wood);
      for(let i=0;i<3;i++) G.box(.05+(L-.1)*i/2,v,.057,.057,.042,1.77,i===1?ash:iron);
      for(let i=0;i<16;i++) {
        const x=i*L/16;
        for(const s of [0,1]) G.panel([[x+s*.29,v+.025,.12],[x+s*.29+.016,v+.025,.12],
          [x+(1-s)*.29+.016,v+.025,1.59],[x+(1-s)*.29,v+.025,1.59]],grey);
      }
      if(tree||pole) {
        const x=tree?c+.54:c-.62;
        if(tree) solid(c,v-.17,L,.074,.59,[135,151,113]);
        if(pole) {
          solid(.73,d-1.14,.22,.22,3.58,grey);
          for(let j=0;j<4;j++) G.face(.73,d-1.012,.22,.18+j*.38,.37+j*.38,cream);
        }
        solid(x,2,.23,.26,2.64,wood);
        for(let j=-2;j<=2;j++) G.box(x+j*.61,2+j*.13,1.03,1.26,1.47+Math.abs(j)*.1,3.57-.15*j*j,j%2?moss:[52,89,47]);
        return;
      }
      const screen=trim.endsWith('Screen')||trim.endsWith('East');
      solid(c,d-1.63,L,.12,screen?2.09:1.12,screen?steel:ash);
      if(screen) {
        for(let j=1;j<29;j++) G.face(j*L/29,d-1.551,.023,.04,2.07,ash);
        G.box(c,d-1.51,.077,.066,.038,2.14,grey);
        G.box(c,d-1.51,.106,.089,2.14,2.23,red);
      }
      if(!n) return;
      const lift=trim.endsWith('Lift'), z=d-5.93;
      solid(c,z/2,L,z,gh,ink);
      for(const s of [-1,1]) G.box(c+s*(c-.17),z+.15,.34,.3,.039,gh,ash);
      if(lift) {
        G.box(c,z+.42,2.34,.75,.038,2.94,red);
        for(let j=1;j<13;j++) G.face(c,z+.812,1.68,.31+j*.17,.36+j*.17,brick);
      }
      F.box(c,z/2,L,z,gh,top,[48,66,85]);
      for(let j=0;j<n;j++) {
        const y=gh+j*dy;
        F.face(c,z+.02,L,y,y+dy-.08,j<3?[48,111,181]:[56,83,114]);
        F.box(c,z+.067,L,.07,y,y+.058,grey);
        if(lift) {
          F.face(c,z+.114,2.4,y,y+dy,ink);
          F.box(c,z+.29,1.73,.3,y+.06,y+dy-.1,brick);
          F.face(c,z+.45,1.51,y+.24,y+2.71,[69,44,39]);
          F.face(c,z+.464,.072,y+.09,y+2.85,red);
        } else if(j<3) for(let k=0;k<6;k++) for(let r=0;r<3;r++)
          F.face((k+.5)*L/6,z+.042,.132,y+.43+r*1.03,y+.59+r*1.03,[26,71,116]);
      }
      for(let k=0;k<5;k++) F.box(.04+(L-.08)*k/4,z+.171,.049,.04,gh,top,ash);
      for(const y of [gh+.19,gh+dy*2]) {
        F.box(c,z+.78,L,1.48,y,y+.055,grey);
        F.box(c,z+1.49,L,.059,y+.49,y+.54,steel);
        for(let k=1;k<5;k++) F.box(k*L/5,z+1.49,.038,.038,y+.055,y+.49,ash);
      }
      return;
    }
    if(trim==='d88LotPass') {
      for(const s of [-1,1]) {
        const x=c+s*(c-.65);
        solid(x,d/2,1.3,d,2.82,s===1?cream:steel);
        G.box(x,d/2,1.3,d,2.82,3.18,grey);
        for(let i=1;i<6;i++) G.face(x-.65+i*.215,d+.016,.025,.04,2.78,ash);
      }
      G.box(c,d-1.87,L-2.51,3.62,2.71,2.79,steel);
      for(let i=0;i<5;i++) G.box(c,d-.14-i*.83,L-2.54,.067,2.64,2.71,iron);
      return;
    }
    if(trim==='d88LotRamp') {
      const z=d-1.78;
      solid(.095,z,.19,.52,3.25,brick);
      solid(L-.095,z,.19,.28,3.25,iron);
      G.box(c,z,L,.41,2.83,3.25,gold);
      G.face(c,z+.22,L-.08,2.89,3.18,ink);
      // 黃色限高框上保留停車識別和兩個方向箭頭。
      G.face(c,z+.239,.34,2.904,3.166,[37,90,161]);
      G.face(c+.066,z+.255,.043,2.924,3.147,white);
      G.face(c,z+.256,.143,3.106,3.147,white);
      G.face(c-.066,z+.255,.043,3.023,3.122,white);
      G.face(c,z+.256,.143,3.006,3.047,white);
      for(const s of [-1,1]) {
        const x=c+s*L*.25;
        G.face(x,z+.249,.042,2.935,3.143,gold);
        for(let i=0;i<4;i++) G.face(x,z+.258,.21-i*.05,3.022+s*i*.027,3.049+s*i*.027,gold);
      }
      solid(c,z-1.12,.32,4.43,.174,cream);
      for(let j=0;j<2;j++) {
        const v=z+.43-j*2.71;
        solid(c,v,.291,.314,1.07,gold);
        G.face(c,v+.172,.253,.69,.94,ink);
        G.box(c,v,.106,.107,1.07,1.45,iron);
        G.box(c,v,.203,.203,1.45,1.63,j?red:jade);
      }
      return;
    }
    if(trim==='d88LotYard') {
      solid(c,d-.28,L,.27,.69,grey);
      for(let j=0;j<5;j++) G.box(.07+j*(L-.14)/4,d-.28,.055,.055,.69,1.75,iron);
      for(let j=0;j<6;j++) G.box(c,d-.222,L,.041,.77+.18*j,.815+.18*j,ink);
      solid(.86,d-1.63,1.29,.8,1.37,moss);
      G.box(.86,d-1.63,1.38,.85,1.37,1.51,jade);
      for(const s of [-1,1]) solid(c+s*(c-.16),3.78,.082,.08,2.61,ash);
      G.box(c,2,L,3.94,2.61,2.73,steel);
      pots(G,L-.65,.052,d-.92);
      return;
    }
    if(trim==='d88LotGuard') {
      // 麗山街 105 巷。深磚門柱間留出人行入口，警衛亭前有突出的大棚。
      const v=d-1.07;
      solid(1.09,v-1,1.98,1.91,2.11,cream);
      glassRow(G,1.09,1.75,.79,1.71,v,3);
      G.box(1.09,v-.81,2.16,2.2,2.11,2.21,grey);
      cooler(G,.72,.11,v+.14);
      G.box(.72,v+.18,.87,.51,.72,.77,moss);
      for(const u of [.12,2.18,3.59,L-.12]) solid(u,v+.64,.236,.251,1.78,grey);
      for(let j=0;j<8;j++) G.box(4.05+(j-3.5)*.104,v+.61,.042,.044,.043,1.69,ink);
      G.solid(4.05,v+.61,.9,.054,1.69);
      for(const u of [.17,2.26]) G.box(u,v+.55,.071,.08,1.65,2.58,steel);
      G.box(1.26,v-.76,2.49,3.04,2.58,2.68,iron);
      return;
    }
    if(trim==='d88LotFold') {
      // 104 和 110 號之間的鐵花門，中央三個圓盤各有八道放射鐵件。
      const v=d-.48;
      for(const s of [-1,1]) solid(c+s*(c-.12),v,.22,.32,2.33,tile);
      G.solid(c,v,L-.35,.105,2.08);
      for(const h of [.12,.38,1.82,2.03]) G.box(c,v,L-.374,.068,h,h+.052,ink);
      for(let j=0;j<=6;j++) G.box(.23+j*(L-.46)/6,v,.048,.077,.14,2.11,ink);
      const w=(L-.46)/3;
      for(let j=-1;j<=1;j++) {
        const x=c+j*w;
        for(let i=0;i<8;i++) {
          const a=i*Math.PI/4,dx=Math.sin(a)*w*.49,dy=Math.cos(a)*.71;
          const scale=.023/Math.hypot(dx,dy), nx=dy*scale, ny=-dx*scale;
          G.panel([[x-nx,v+.052,1.08-ny],[x+nx,v+.052,1.08+ny],
            [x+dx+nx,v+.052,1.08+dy+ny],[x+dx-nx,v+.052,1.08+dy-ny]],ink);
        }
        for(let i=-3;i<=3;i++) G.face(x,v+.064,.445-.034*i*i,1.04+i*.065,1.105+i*.065,ink);
      }
      for(let i=0;i<7;i++) G.box(c,i+.82,L-.21,.98,.039,.052,cream);
      solid(c,.251,L-.15,.35,2.09,ash);
      return;
    }
    if(trim==='d88LotPalm') {
      // 灰磚花台與綠頂管理亭。右側留出車道深度，巷底以鐵網收口。
      const x=L-1.23;
      solid(x,d-1.87,2.34,3.51,.82,grey);
      for(let i=0;i<6;i++) G.face(x,d-.104,2.31,.12*i+.103,.12*i+.12,ash);
      for(let i=0;i<3;i++) G.box(x+(i-1)*.704,d-.693,.684,.933,.82,1.26+.131*i,moss);
      G.box(x,d-1.24,.119,.156,.82,3.14,wood);
      for(const s of [-1,1]) for(const h of [2.25,2.75,3.19])
        G.panel([[x,d-1.23,h-.26],[x+s*.91,d-1.19,h+.12],[x+s*.69,d-1.27,h+.31],[x,d-1.23,h-.09]],moss);
      solid(x,d-4.43,1.956,1.75,1.03,cream);
      G.box(x,d-4.43,1.905,1.66,1.03,2.53,glass);
      glassRow(G,x,1.88,1.06,2.48,d-3.585,3);
      G.box(x,d-4.43,2.266,2.051,2.53,2.72,jade);
      G.solid(c,.267,L,.34,2);
      for(let i=0;i<=18;i++) G.box(.04+i*(L-.08)/18,.28,.046,.079,.04,2.08,jade);
      for(let i=0;i<6;i++) G.box(c,.281,L,.063,.29+i*.344,.32+i*.344,jade);
      return;
    }
    function wall(a,b) {
      solid((a+b)/2,d-.17,b-a,.31,.786,[69,67,60]);
      G.box((a+b)/2,d-.17,b-a,.332,.786,.825,[119,115,99]);
      G.face((a+b)/2,d-.007,b-a,.041,.13,[71,77,53]);
    }
    if(gate) {
      wall(0,c-2.52); wall(c+2.52,L);
      for(const s of [-1,1]) solid(c+s*2.52,d-.207,.12,.224,2.86,brick);
      G.box(c,d-.209,5.19,.237,2.23,2.86,[87,70,62]);
      G.box(c,d-.317,5.48,.619,2.86,2.94,iron);
      for(let i=0;i<5;i++) G.face(c,d-.078,5.02,2.277+i*.107,2.302+i*.107,iron);
      G.face(c+2.516,d-.08,.103,.93,1.54,white);
    } else wall(0,L);
    if(north) {
      G.box(.9,d-.153,.078,.079,.826,2.91,steel);
      G.box(.9,d-.114,.57,.119,2.18,2.939,white);
      G.face(.9,d-.04,.37,2.468,2.875,[39,86,155]);
      G.face(.934,d-.023,.048,2.498,2.83,white);
      G.face(.873,d-.018,.132,2.792,2.831,white);
      G.face(.873,d-.016,.132,2.672,2.717,white);
      G.face(.82,d-.021,.044,2.687,2.798,white);
    }
    // 黃線與不同朝向的停放車輛。中段保留兩個空車格。
    const spaces=Math.round(L/2.83);
    for(let j=0;j<=spaces;j++) {
      if(gate&&j===2) continue;
      G.box(.042+j*(L-.084)/spaces,d-3.15,.075,5.17,.039,.054,[203,169,96]);
    }
    solid(c,.14,L,.265,1.15,grey);
    if(!north&&!gate) return;
    for(let i=0;i<spaces;i++) {
      if(gate && i!==0 && i!==spaces-1) continue;
      const x=(i+.5)*L/spaces, z=d-3.22, paint=[ash,[66,76,91],white,[119,120,124]][i%4];
      G.solid(x,z,1.86,4.44,1.47);
      G.box(x,z,1.86,4.42,.235,.91,paint);
      for(const s of [-1,1]) {
        for(const t of [-1,1]) G.box(x+s*.856,z+t*1.45,.235,.58,.048,.523,ink);
        G.box(x+s*.66,z+2.228,.42,.061,.64,.816,i%2?white:red);
        G.panel([[x-.88,z+s*1.82,.91],[x+.88,z+s*1.82,.91],[x+.79,z+s*1.074,1.39],[x-.79,z+s*1.074,1.39]],ink);
        G.panel([[x+s*.88,z-1.82,.91],[x+s*.88,z+1.82,.91],[x+s*.79,z+1.074,1.39],[x+s*.79,z-1.074,1.39]],glass);
      }
      G.box(x,z,1.66,2.22,1.39,1.474,paint);
      G.face(x,z+2.235,.452,.39,.57,white);
    }
    return;
  }
  if(trim==='d88Pink') {
    F.face(m,.018,F.L,gh,top,[204,174,167]);
    F.box(m*.833,.244,m*.755,.452,gh+.414,top-.643,[211,196,177]);
    glassRow(F,m*.833,m*.727,gh+1.05,top-.771,.483,3,glass,white);
    cage(F,m*1.605,m*.551,gh+.95,top-.722,ash,steel);
    G.face(c,.023,G.L,0,gh,tile);
    glassRow(G,c,G.L-.51,.184,gh-.33,.074,6);
    G.box(c,.33,G.L-.03,.595,gh-.407,gh-.28,[119,144,116]);
    G.box(c,.555,G.L,.174,.021,1.85,[172,106,85]);
    for(let k=0;k<5;k++) G.face(G.L*(k+.5)/5,.662,G.L*.151,1.364,1.727,cream);
    for(let k=1;k<12;k++) G.face(c,.673,G.L,k*.146,k*.146+.016,wood);
    return;
  }
  if(trim==='d88Tin'||trim==='d88TinDoor') {
    const door=trim==='d88TinDoor';
    F.face(m,.02,F.L,gh,top,door?[178,159,140]:[156,142,131]);
    for(let r=0;r<n;r++) {
      const y=gh+dy*r;
      if(door) {
        for(const [pos,w] of [[.41,.68],[1.25,.31],[1.685,.26]]) cage(F,m*pos,m*w,y+.844,y+dy-.62,jade,steel);
      } else {
        if(r===1) cage(F,m*.581,m*1.04,y+.59,y+dy-.4,jade,steel);
        else {
          cage(F,m*.29,m*.41,y+.82,y+dy-.349,jade,steel);
          cage(F,m*.958,m*.273,y+.995,y+dy-.46,ash,steel);
        }
        F.face(m*1.564,.045,m*.783,y,y+dy,ash);
        F.box(m*1.53,.16,.106,.176,y,y+dy,steel);
      }
      if(!r) {
        cooler(F,m*.394,y+.147);
        cooler(F,m*(door?1.185:.963),y+.117);
        F.face(m,.124,F.L,y+.079,y+.109,ink);
      }
    }
    G.face(c,.047,G.L,0,gh,[151,112,76]);
    for(let x=.071;x<G.L;x+=.123) G.face(x,.059,.026,.039,gh,wood);
    G.box(c,.29,G.L,.531,gh-.522,gh-.41,door?[124,62,55]:moss);
    if(door) {
      G.face(c*.857,.076,.921,.026,2.43,wood);
      G.face(c*.857,.09,.69,1.692,2.22,gold);
      G.face(c*.857,.107,.47,1.765,2.138,ash);
      G.face(c*.857,.09,.843,.031,.408,moss);
    } else {
      G.face(c*.767,.083,1.892,.084,1.558,white);
      glassRow(G,c*.523,1.136,.921,2.34,.092,3,jade,moss);
      for(const x of [.551,.623]) G.box(c*x,.156,.297,.137,2.653,2.948,ink);
    }
    return;
  }
  const flats=trim==='d88Flats', half=trim==='d88Half', strip=trim==='d88Strip', blue=trim==='d88Blue', vegan=trim==='d88Vegan';
  if(flats||half||strip||blue||vegan) {
    F.face(m,.017,F.L,gh,top,flats?white:strip?ash:cream);
    G.face(c,.023,G.L,0,gh,flats||half?cream:ink);
    for(let r=0;r<n;r++) {
      const y=gh+r*dy,t=y+dy-.42;
      if(flats) {
        glassRow(F,m,m*.981,y+.61,t,.057,3,glass,white);
        F.box(m,.221,m*1.028,.398,y+.414,y+.637,white);
        for(const s of [-1,1]) {
          const x=m*(1+s*.715);
          glassRow(F,x,.749,y+1.24,t-.127,.088,1);
          F.box(x,.149,.911,.272,t-.102,t-.035,ash);
          if(!r) cooler(F,x,y+.513);
        }
      } else if(vegan) {
        cage(F,m*1.502,m*.87,y+.768,t,r%2?jade:cream,r===1?steel:white,!r);
        if(!r) pots(F,m*1.568,y+.77,.242);
        if(r===2) {
          F.box(m*.452,.189,m*.678,.322,y+.681,t,ash);
          glassRow(F,m*.452,m*.653,y+.802,t-.124,.361,5,glass,white);
        } else cage(F,m*.452,m*.665,y+.726,t,r===3?jade:ink,ash);
        F.face(m*.992,.052,m*.149,y,y+dy,[115,101,89]);
      } else {
        const count=strip?4:1;
        for(let j=0;j<count;j++) {
          const f=bay(F,j,count),x=f.L*.5;
          if(half&&r===1 || strip&&!r) {
            f.box(x,.213,f.L-.11,.396,y+.644,t,steel);
            glassRow(f,x,f.L-.204,y+.735,t-.072,.424,strip?5:3,glass,strip?ink:white);
          } else cage(f,x,f.L-.241,y+.613,t,blue?[148,161,91]:ash,steel,half);
          if(!r && (blue||strip)) cooler(f,x-.53,y+.062);
        }
      }
    }
    if(vegan) {
      for(let i=0;i<2;i++) shutter(G,c*(1.23+i*.477),c*.452,.031,gh-1.096,[44,80,119]);
      glassRow(G,c*.503,c*.935,.038,gh-1.119,.071,5);
      for(let j=0;j<4;j++) {
        G.box(c*.426,.288,c*.72,.476,.052+j*.477,.128+j*.477,ash);
        for(let i=0;i<9;i++) G.box(c*(.12+i*.078),.284,.358,.37,.131+j*.477,.442+j*.477,[red,steel,white,glass][(i+j)%4]);
      }
    } else if(strip) {
      glassRow(G,c,G.L-.25,.048,gh-.673,.079,16);
      for(let j=1;j<5;j++) G.box(G.L*j/5,.29,.157,.394,.022,gh-.51,[81,113,138]);
      G.box(c,.324,G.L-.08,.571,gh-.514,gh-.381,ash);
    } else {
      glassRow(G,c,G.L-.254,flats?1.26:.087,gh-.655,.094,4,glass,half?steel:cream);
      G.box(c,.328,G.L-.041,.59,gh-.62,gh-.423,blue?[66,123,152]:half?jade:ash);
      if(blue) F.face(m*.734,.477,1.03,gh+1.026,gh+1.947,[184,137,131]);
      if(half) for(let j=0;j<15;j++) G.face(G.L*(j+.5)/15,.139,.038,.16,gh-.71,steel);
    }
    return;
  }
  if(trim.startsWith('d88Court')) {
    const yellow=trim.endsWith('Gold'), bend=trim.endsWith('Bend');
    const brown=[123,85,69], width=F.L*(bend?.52:.68), x=m*(bend?.7:1.21);
    if(!bend) F.face(m*.19,.034,m*.37,gh,top,brown);
    for(let j=0;j<n;j++) {
      const y=gh+j*dy;
      cage(F,x,width,y+.49,y+dy-.36,yellow?cream:jade,yellow&&!j?gold:ink,true);
      if(!j) {
        if(yellow) {
          for(let k=0;k<4;k++) F.face(x-.75+.48*k,.462,.386,y+.72,y+1.76+(k%2)*.33,k===2?red:white);
          pots(F,x+.97,y+.53,.384);
        } else cooler(F,x+width*.235,y+.71,.61);
      }
      if(!bend) glassRow(F,m*.19,m*.28,y+.66,y+1.97,.074,2);
    }
    G.face(c,.031,G.L,.025,gh,yellow?brown:cream);
    const door=c*(yellow?1:.385);
    if(!bend) {
      glassRow(G,door,1.6,.06,2.52,.09,2,yellow?glass:ash);
      for(const s of [-1,1]) G.face(door+s*.86,.133,.087,.94,2.21,red);
    }
    const u=c*(bend?1:1.38),w=G.L*(bend?.94:.55);
    if(!yellow) {
      G.box(u,.328,w,.47,.023,.88,[156,78,57]);
      G.box(u,.341,w,.5,.88,.97,cream);
      for(let k=0;k<17;k++) G.face(u+(k-8)*w/17,.58,.032,.97,1.88,ink);
      G.box(u,.561,w,.065,1.88,1.96,wood);
    }
    if(yellow||bend) pots(G,c*1.59,yellow?.036:.97,.332);
    G.box(c,.295,G.L-.09,.556,gh-.6,gh-.48,yellow?white:jade);
    return;
  }
  // 麗山街各開間。成排的橫鐵窗另加橫桿，遮陽棚對準各層機架。
  const rust=[131,93,77], graphite=[85,83,81];
  if(trim==='d88Cable') {
    for(const x of [F.L-.15,F.L-.23]) {
      F.box(x,.049,.05,.073,gh,top,ash);
      G.box(x,.049,.05,.073,0,gh,ash);
    }
    for(const y of [gh+.03,gh+dy+.51,gh+dy+.66]) {
      for(let i=0;i<12;i++) {
        const a=F.L/12,t=y+.0019*i*(11-i)*(y===gh+.03?1:5);
        F.face(a*(i+.5),.112,a,t,t+.039,y<gh+1?ash:ink);
      }
    }
    cage(F,.73,1.36,gh+.96,gh+dy-.36,graphite,ink,true);
    G.box(.72,.25,.126,.127,.04,1.83,wood);
    for(let k=-1;k<2;k++) G.box(.72+k*.27,.22+.11*(1-k*k),.36,.34,1.28,2.45-k*k*.48,moss);
    return;
  }
  if(trim==='d88Stone') {
    for(let j=0;j<n;j++) {
      const y=gh+j*dy;
      F.box(m,.12,F.L-.19,.18,y+.18,y+dy-.15,ink);
      for(let i=0;i<40;i++) F.face(.17+(F.L-.34)*i/39,.23,.045,y+.18,y+dy-.15,graphite);
      F.box(m,.189,.19,.35,y,y+dy,cream);
    }
    const w=G.L*.55;
    shutter(G,w*.5,w-.12,.04,gh-.98,graphite);
    for(let i=0;i<10;i++) for(let k=0;k<5;k++)
      G.face(w+(G.L-w)*(k+.5)/5,.151,(G.L-w)/5-.016,.027+i*.261,.274+i*.261,(k+2*i)%4?ash:rust);
    G.box(w,.146,.2,.27,.05,gh,graphite);
    G.box(w*.52,.18,w*1.04,.326,gh-.87,gh-.75,steel);
    return;
  }
  if(trim==='d88Ribbon'||trim==='d88Salon'||trim==='d88Oak') {
    const salon=trim==='d88Salon', oak=trim==='d88Oak';
    for(let j=0;j<n;j++) {
      const y=gh+j*dy;
      if(salon) {
        glassRow(F,m*1.45,m*.57,y+.67,y+2.16,.066,2,[125,129,119],cream);
        F.box(m*.57,.18,m*.77,.341,y+.48,y+2.51,ink);
        glassRow(F,m*.57,m*.75,y+.56,y+2.4,.37,3,glass,ink);
        if(j===0) cooler(F,m*.87,y+.28,.51);
      } else if(oak) {
        cage(F,m*1.58,m*.61,y+.62,y+dy-.37,ash,steel);
        glassRow(F,m*.67,m*.88,y+.19,y+dy-.5,.08,4);
        F.box(m*.67,.248,m*1.17,.47,y,y+.19,ash);
        F.box(m*.67,.48,m*1.17,.068,y+.2,y+.97,steel);
        if(!j) { cooler(F,m*1.29,y+.3,.58); pots(F,m*.76,y+.95,.46); }
      } else {
        glassRow(F,m,F.L-.38,y+.86,y+2.21,.074,6,j%2?glass:ash,white);
        F.box(m,.122,F.L-.22,.207,y+.78,y+.86,cream);
      }
    }
    if(oak) {
      G.box(c,.276,G.L,.38,.03,1.95,steel);
      for(let i=0;i<4;i++) for(let j=0;j<9;j++)
        G.face((i+.5)*G.L/4,.48,G.L/4-.1,.19+j*.193,.364+j*.193,[70,56,51]);
    } else if(salon) {
      G.box(c,.406,G.L-.07,.77,gh-1.15,gh-1.03,moss);
      pots(G,c*1.73,.04,.39);
    } else {
      shutter(G,c,G.L-.58,.038,gh-.44,graphite);
      for(const s of [-1,1]) G.box(c+s*(c-.124),.126,.236,.21,.03,gh,cream);
    }
    return;
  }
  if(trim==='d88Arc') {
    for(let i=0;i<n;i++) {
      const y=gh+i*dy;
      for(const x of [.22,m*.77,m*1.42]) F.face(x,.04,.12,y,y+dy,rust);
      glassRow(F,m*1.68,F.L*.26,y+.58,y+dy-.32,.079,3,pale,white);
      glassRow(F,m*1.09,1.12,y+1.02,y+dy-.52,.08,1,glass,white);
      for(let k=0;k<4;k++) F.face(m*1.09,.111,1.06,y+1.25+k*.31,y+1.285+k*.31,white);
      for(const x of [m*.49,m*1.09]) F.box(x,.28,1.29,.52,y+dy-.42,y+dy-.37,moss);
    }
    glassRow(G,c*1.1,1.81,.04,2.39,.059,2,ash);
    G.face(c*1.1,.085,.12,1.21,1.75,red);
    for(let i=0;i<5;i++) {
      const y=2.458+.064*i;
      G.box(c*1.1,.706-i*.136,2.52,.15,y,y+.072,i%2?jade:moss);
    }
    cage(G,c*.42,1.08,.84,2.26,steel,graphite,true);
    return;
  }
  const clothes=trim==='d88Clothes', blueGate=trim==='d88Grille', wash=trim==='d88Laundry';
  const scooter=trim==='d88Scoot';
  const x=clothes?m*.84:blueGate?m*1.28:m, w=clothes?m*1.51:blueGate?m*1.06:F.L-.38;
  for(let i=0;i<n;i++) {
    const y=gh+i*dy,low=y+.69,high=y+dy-.33;
    if(clothes||blueGate) {
      const u=clothes?m*1.8:m*.46;
      F.face(u,.025,m*.35,y,y+dy,clothes?rust:cream);
      glassRow(F,u,m*.31,y+1.01,y+1.93,.054,2);
    }
    cage(F,x,w,low,high,clothes&&!i?ash:wash?steel:jade,i%2?steel:cream,!wash);
    if(i||wash) for(let j=1;j<8;j++) F.face(x,.455,w-.07,low+j*.229,low+j*.229+.022,steel);
    if(wash) F.face(m,.089,1.01,y,y+.42,jade);
    else if(!i||i===1) {
      if(scooter||blueGate) pots(F,x+.4,low,.49);
      if(!clothes||i) cooler(F,x-w*.31,y+.095,.376);
      if(!scooter&&!blueGate&&(!clothes||i)) cooler(F,x+w*.29,y+.095,.376);
    }
  }
  if(wash||scooter) {
    G.box(c,.39,G.L-.05,.76,gh-.074,gh-.023,scooter?graphite:ash);
    if(wash) G.face(c*1.61,.12,G.L*.218,.18,gh-1.14,[68,123,171]);
    return;
  }
  if(blueGate) shutter(G,c,G.L-.22,.032,gh-.44,[66,110,137]);
  else {
    G.face(c,.062,G.L-.03,.02,gh,clothes?cream:wood);
    glassRow(G,c*.98,1.35,.042,2.51,.084,2,clothes?ash:ink);
    for(let k=0;k<2;k++) {
      const u=c*1.34+.83*k;
      G.box(u,.35,.66,.54,.04,1.03,k?ash:steel);
      G.face(u,.634,.46,.267,.826,glass);
      cooler(G,u,1.16,.36);
    }
    if(clothes) {
      G.box(c*.58,.61,c*.93,.044,2.39,2.45,ink);
      for(let j=0;j<6;j++) G.face(.36+j*.418,.648,.364,1.36+j%3*.18,2.39,[white,ink,pale,red,ink,glass][j]);
    } else {
      for(let j=0;j<3;j++) G.box(c*.28,.311,.81,.54,.049+j*.4,.42+j*.4,[steel,glass,jade][j]);
    }
  }
  G.box(c,.362,G.L-.06,.697,gh-.39,gh-.284,blueGate?moss:ash);
}

// 江南街71巷。由 nhLaneFront 分派，僅處理逐戶核對過的 trim。
function nhLaneA91(F,G,gh,top,bf,trim) {
  if(!trim?.startsWith('a91F') || Math.min(F.L,G.L)<1 || gh<2 || top<gh) return;
  const ink=0x303639, shadow=0x21292d, zinc=0xa4aaa8, silver=0xd3d6d1, ivory=0xeeeade;
  const glass=0x516b74, pine=0x396353, clay=0xa95738, wood=0x996644;
  const rgb=c=>[c>>16&255,c>>8&255,c&255], dy=(top-gh)/Math.max(1,bf-1);
  // l、r 為看向店家時從左至右的比例。分格後 x、w 用公尺，v 為最外緣。
  // 樓高以首層 3.6、樓上 3.2 為基準。店格只畫淨高 2.5，固定牌及一般門面另接。
  let R,W,U,Y,S;
  function level(k,l=0,r=1,store=false) {
    R=k===1?G:F; W=R.L*(r-l); U=R.L*(1-l);
    Y=k===1?0:gh+(k-2)*dy;
    S=k===1?(store?(gh-1.12)/2.5:gh/3.6):dy/3.2;
  }
  function p(x,w,b,t,c,v=.018,d=0) {
    if(d) R.box(U-x,v-d/2,w,d,Y+b*S,Y+t*S,rgb(c));
    else R.face(U-x,v,w,Y+b*S,Y+t*S,rgb(c));
  }
  function skin(c,base=c) {
    if(bf>1) F.face(F.L/2,.012,F.L,gh,top,rgb(c));
    G.face(G.L/2,.012,G.L,.008,gh,rgb(base));
  }
  // 外牆小口磚的橫縫與錯縫，局部使用，避免整面鋪滿幾何。
  function joints(x,w,b,t,c,h=.21,v=.024) {
    for(let i=1;b+i*h<t-.012;i++) {
      const y=b+i*h;
      p(x,w,y,y+.011,c,v);
      for(let j=.3+(i%2)*.31;j<w-.03;j+=.62) p(x-w/2+j,.012,y-h+.011,y,c,v);
    }
  }
  function pipe(x,b,t,c=zinc,v=.128) {
    p(x,.088,b,t,c,v,.082);
    p(x-.021,.015,b,t,silver,v+.007);
    for(let y=b+.32;y<t-.06;y+=1.54) p(x,.124,y,y+.044,ink,v+.019,.113);
  }
  // 深窗斗、明暗相間的玻璃、氣窗、鋁滑軌與把手。v 可單獨設定凸窗深度。
  function pane(x,w,b,t,n=3,c=silver,g=glass,v=.11,door=false) {
    const a=x-w/2, step=(w-.09)/n, h=t-b, cut=t-.22*h;
    p(x,w,b,t,c,v,v-.029);
    for(let j=0;j<n;j++) {
      const u=a+.045+(j+.5)*step, span=step-.038;
      p(u,span,b+.065,t-.06,g,v+.009);
      p(u,span,cut+.033,t-.06,0x799098,v+.017);
      p(u-step*.36,.027,b+.12,cut-.055,0x88999b,v+.019);
      if(door) {
        p(u,span,b+.063,b+.18,c,v+.024);
        p(u+(j%2?-.31:.31)*step,.036,b+.36*h,b+.54*h,ivory,v+.082,.054);
      }
    }
    p(x,w-.072,cut,cut+.033,c,v+.028);
    p(x,w-.016,b,b+.05,c,v+.06,.056);
  }
  // 窗籠的框有側深；細桿用正面，弧花用不同高的放射桿與短弧段。
  function cage(x,w,b,t,kind='bars',c=silver,v=.42) {
    const a=x-w/2,h=t-b,n=Math.max(3,Math.ceil(w/.18));
    for(const s of [-1,1]) p(x+s*(w-.048)/2,.048,b,t,c,v,v-.045);
    for(const y of [b,t-.05]) p(x,w-.098,y,y+.05,c,v+.006,v-.04);
    if(kind==='horizontal') {
      const rows=Math.ceil(h/.15);
      for(let i=1;i<rows;i++) p(x,w-.068,b+i*h/rows-.014,b+i*h/rows+.014,c,v+.017);
      for(let i=1;i<w/.95;i++) p(a+w*i/Math.ceil(w/.95),.03,b+.04,t-.04,c,v+.026);
      return;
    }
    if(kind==='diamond') {
      const nx=Math.ceil(w/.39),ny=Math.ceil(h/.4);
      for(let i=0;i<nx;i++) for(let j=0;j<ny;j++) for(let k=0;k<6;k++) {
        const dx=(w-.096)/nx,dh=(h-.1)/ny/6, y=b+.05+(j*6+k)*dh;
        for(const s of [-1,1]) p(a+.048+(i+.5+s*(3-Math.abs(k-2.5))/6)*dx,dx/6,y,y+dh,c,v+.017);
      }
      return;
    }
    for(let i=1;i<n;i++) {
      const u=a+w*i/n, y=t-.055-(kind==='arch'?.32*h*(2*i/n-1)**2:0);
      p(u,.026,b+.044,y,c,v+.015);
      if(kind==='arch') p(u,w/n,y-.035,y,c,v+.024);
    }
    p(x,w-.06,b+.23*h,b+.23*h+.034,c,v+.034);
  }
  function balcony(x,w,c,rail='bars',metal=silver) {
    p(x,w,0,.154,c,.724,.702);
    p(x,w-.035,.04,.082,ink,.731);
    if(rail) cage(x,w-.064,.159,1.09,rail,metal,.68);
  }
  function hood(x,w,t,c,edge=c,v=.69) {
    for(let i=0;i<3;i++) p(x,w,t-.054*i-.07,t-.054*i,c,.032+(i+1)*(v-.032)/3,(v-.032)/3-.001);
    p(x,w-.012,t-.29,t-.112,edge,v+.02,.025);
    for(const s of [-1,1]) p(x+s*w*.398,.042,t-.36,t-.18,zinc,v-.06,v-.125);
  }
  function ac(x,b,v=.49,c=0xdcdad0) {
    for(const s of [-1,1]) p(x+s*.317,.046,b,b+.052,zinc,v+.015,v-.021);
    p(x,.842,b+.055,b+.594,c,v,.33);
    for(let i=-3;i<=3;i++) {
      const y=b+.292+.061*i;
      p(x-.103,.116*Math.sqrt(15-i*i),y,y+.052,ink,v+.01);
    }
    p(x-.103,.098,b+.271,b+.367,zinc,v+.019);
    p(x+.3,.129,b+.39,b+.455,0x476578,v+.012);
    for(let i=0;i<4;i++) p(x+.3,.11,b+.143+i*.043,b+.16+i*.043,zinc,v+.012);
  }
  function pot(x,b,s=1,v=.54,c=clay) {
    p(x,.28*s,b,b+.224*s,c,v,.24*s);
    p(x,.324*s,b+.225*s,b+.269*s,0xb87852,v+.021,.277*s);
    for(let i=-2;i<=2;i++) {
      const h=.62-.116*Math.abs(i)+(i===1?.123:0);
      p(x+i*.054*s,.064*s,b+.27*s,b+h*s,0x3f6431,v-.04+i*.006);
      p(x+i*.086*s,.102*s,b+(h-.133)*s,b+(h+.061)*s,[0x679140,0x456c37,0x83a74e,0x547b3b,0x799847][i+2],v+.036+i*.008);
    }
  }
  function shutter(x,w,b,t,c=zinc) {
    p(x,w,b,t,ink,.094,.067);
    p(x,w-.11,b+.05,t-.10,c,.106);
    for(let y=b+.11;y<t-.111;y+=.121) p(x,w-.12,y,y+.015,0x687071,.115);
    p(x,w-.032,t-.113,t,c,.21,.11);
    p(x,.195,b+.14,b+.185,ink,.127);
  }
  // 玻璃櫃只佔指定範圍。層架前唇、瓶蓋、托盤與外框分層，避讓既有店格。
  function display(x,w,b,kind,c=wood,v=.64) {
    p(x,w,b,b+.71,c,v,.33);
    p(x,w-.035,b+.04,b+.13,shadow,v+.007);
    p(x,w+.024,b+.714,b+.784,ivory,v+.034,.394);
    p(x,w-.02,b+.79,b+1.54,0x354748,v-.18,.04);
    for(const s of [-1,1]) p(x+s*(w-.054)/2,.045,b+.79,b+1.54,zinc,v+.008,.181);
    for(let j=0;j<2;j++) {
      const y=b+.814+j*.358,n=Math.max(2,Math.floor((w-.14)/(kind==='tray'?.32:.17))),d=(w-.15)/n;
      p(x,w-.104,y,y+.036,silver,v+.014,.162);
      for(let i=0;i<n;i++) {
        const u=x+(i-(n-1)/2)*d,col=[0xcd863b,0xe8c98a,0x9e482e,0x799747][(i+j)%4];
        if(kind==='tray') {
          p(u,d*.91,y+.043,y+.128,ivory,v-.028,.12);
          p(u,d*.73,y+.13,y+.205,col,v-.052);
        } else {
          p(u,d*.72,y+.043,y+.241,col,v-.042);
          p(u,d*.74,y+.096,y+.16,ivory,v-.03);
          p(u,d*.42,y+.241,y+.283,ink,v-.036);
        }
      }
    }
    p(x,w,b+1.545,b+1.603,zinc,v+.025,.258);
  }
  // 轉角以分段退縮的側面收邊。
  function curve(x,w,b,t,c,v) {
    p(x,w-.48,b,t,c,v,v-.028);
    for(const s of [-1,1]) for(let i=0;i<4;i++)
      p(x+s*(w/2-.21+.06*i),.0598,b,t,c,v-.016*(i+1)**2,v-.016*(i+1)**2-.028);
  }
  function suits(x,w) {
    p(x,w,2.05,2.083,silver,.448,.04);
    for(let i=0;i<5;i++) {
      const u=x+w*(i-2)/5,c=[0x353c43,0x626472,0x202535,0x7e7c77,0x414457][i];
      p(u,.031,1.93,2.06,zinc,.468);
      p(u,.43,1.46,1.927,c,.51,.108);
      p(u,.319,1.06+i%2*.09,1.92,c,.526,.084);
      for(const s of [-1,1]) p(u+s*.127,.063,1.19,1.75,shadow,.537);
      p(u,.107,1.725,1.918,ivory,.545);
      p(u,.045,1.639,1.863,ink,.553);
    }
  }
  function chair(x) {
    for(const s of [-1,1]) p(x+s*.19,.054,.014,.425,ivory,.742,.34);
    p(x,.48,.427,.479,ivory,.76,.433);
    for(let i=-2;i<=2;i++) p(x+i*.095,.065,.48,.84,ivory,.407,.058);
    p(x,.48,.843,.922,ivory,.412,.067);
  }
  function bloom(x,b,s,v,c) {
    pot(x,b,s,v,0x925e49);
    for(let j=-1;j<=1;j++) {
      const y=b+s*(.56-.09*Math.abs(j));
      p(x+j*.114*s,.135*s,y,y+.118*s,c,v+.084+j*.004);
      p(x+j*.114*s,.052*s,y+.035*s,y+.079*s,0xf3cd64,v+.095+j*.004);
    }
  }
  // 高低錯開的花束，花心與花瓣依束號變化。
  function bouquet(x,b,s,v,n) {
    pot(x,b,s,v,[0x9d6960,0xc6b698,0x86555b,0xdcd3c4][n%4]);
    for(let i=0;i<3+n%3;i++) {
      const a=(i*2.4+n),u=x+Math.cos(a)*.154*s,y=b+s*(.573+.108*Math.sin(a));
      const r=s*(.054+.009*((n+i)%3)),z=v+.069+i*.011;
      const c=[0xfff4ef,0xb38aca,0xe3c9ed,0xfdfbf5,0x955d9e][(i+n*3)%5];
      p(u,.017,b+.316*s,y,0x507236,v+.054+i*.002);
      p(u,2*r,y-r*.58,y+r*.58,c,z);
      p(u,1.15*r,y-r,y+r,c,z+.003);
      p(u,.68*r,y-.34*r,y+.34*r,i%2?0xf1bf62:0xda997e,z+.006);
    }
  }
  function stripes(x,w,b,t,c,v,step=.16) {
    const n=Math.max(1,Math.floor(w/step));
    for(let i=0;i<n;i++) p(x+w*((i+.5)/n-.5),.026,b,t,c,v);
  }
  function crates(x,w,rows) {
    for(let i=0;i<=rows;i++) p(x,w,.035+i*.6,.079+i*.6,zinc,.62,.52);
    for(const s of [-1,1]) p(x+s*(w/2-.045),.036,.012,.16+rows*.6,ink,.636,.035);
    const n=Math.max(1,Math.floor(w/.65)),d=(w-.18)/n;
    for(let i=0;i<rows;i++) for(let j=0;j<n;j++) {
      const y=.082+.6*i,u=x+d*(j+.5-n/2),t=y+.33+.093*((i+2*j)%3);
      p(u,d-.039,y,t,[0xb48a58,0xc9a979,0x937451][(i+j)%3],.568,.418);
      p(u,.071,y,t,0xe1c28a,.58);p(u+d*.22,.114,y+.125,y+.202,ivory,.579);
    }
  }
  function couplet(x,b,t) {
    p(x,.13,b,t,0xa42a21,.196);
    for(let i=0;i<6;i++) p(x,.058,b+(i+.18)*(t-b)/6,b+(i+.68)*(t-b)/6,0xe4b95b,.205);
  }
  function rust(x,w,b,t,v,n=17) {
    for(let i=0;i<n;i++) {
      const y=b+(t-b)*((i*13%19)/20);
      p(x+w*((i*7%23)/25-.44),.04+w*.01*(i%4),y,Math.min(t,y+.042+i%5*.03),i%3?0x965643:0x653e32,v+i*.00021);
    }
  }
  function tin(x,w,b,t,c,dark) {
    p(x,w,b,t,c,.017);
    stripes(x,w-.04,b,t,dark,.026,.149);
    for(let i=.14;i<w;i+=.604) p(x-w/2+i,.012,b,t,0xc7cbb9,.037);
  }
  function oldRoof(t,c,edge) {
    hood(W/2,W-.043,t,c,edge,.782);
    stripes(W/2,W-.085,t-.308,t-.123,0x717065,.815,.137);
    rust(W/2,W-.18,t-.287,t-.148,.823);
  }
  function palm(x,b,h) {
    p(x,.108,b,b+h,0x765439,.594,.096);
    for(const s of [-1,1]) for(let i=0;i<7;i++) {
      const u=x+s*(i+.5)*.121,y=b+h-.014*i*i;
      p(u,.12,y-.16,y+.04,s>0?0x527545:0x405f36,.63);
      p(u,.08,y-.301,y-.101,0x688447,.638);
      p(x+s*(i+.5)*.071,.071,b+h+.046*i,b+h+.046*i+.142,0x67833f,.645);
    }
  }
  function steelDoor(x,w,c) {
    p(x,w,.012,2.823,ink,.122,.091);
    for(const s of [-1,1]) {
      const u=x+s*w*.244;
      p(u,w*.476,.047,2.784,c,.134);
      p(u,w*.418,.16,.82,zinc,.143);
      p(u,w*.417,.887,2.514,0x687479,.146);
      stripes(u,w*.399,.904,2.494,c,.159,.119);
      p(x+s*.067,.032,1.013,1.318,ivory,.217,.064);
    }
  }
  switch(trim) {
    case 'a91F1453x0':
      skin(0x92705f);level(1);
      tin(W/2,W,.015,3.598,0x997568,0x684638);
      oldRoof(3.56,0x865741,0x794c3d);
      shutter(W/2,W*.875,.016,2.979,0x42817f);
      for(let j=0;j<5;j++)for(let i=0;i<33;i++)
        p(W*(.102+.0247*i),.067,1.703+j*.242,1.748+j*.242,0x19383c,.132);
      rust(W/2,W*.843,.07,2.65,.14,31);
      for(const s of [-1,1]) {
        const x=W*(.5+s*.459);
        p(x,.145,.02,3.159,0x8e3629,.151,.114);rust(x,.129,.08,3.04,.173,8);
      }
      return;
    case 'a91F1455x0':
      skin(0xa7b9a1);level(1);oldRoof(3.419,0xadbf99,0x8daa85);
      p(W/2,W-.13,.012,3.092,0x30322a,.032);
      for(const x of [.126,W-.126]) p(x,.086,.013,3.141,0x6e584a,.748,.077);
      crates(W*.3,W*.42,3);
      for(let j=0;j<4;j++) {
        const w=W*(.303-j*.024),x=W*(.735+j%2*.031),y=.02+j*.335;
        p(x,w,y,y+.329,j%2?0x687974:0x936f48,.655-j*.035,.396);
        p(x,w-.04,y+.248,y+.279,zinc,.666-j*.035);
      }
      return;
    case 'a91F1441x0':
      skin(0xe5d9d6,0xb6afa7);
      for(let k=2;k<=4;k++) {
        level(k);p(W/2,W,.034,.254,0xc58f92,.14,.107);
        for(let i=0;i<12;i++)p(W/2,W,.335+.231*i,.346+.231*i,0xdbcac8,.021);
        for(let j=0;j<3;j++) {
          level(k,j/3,(j+1)/3);
          const x=W/2;
          if(k===2) {
            pane(x,W*.423,.836,2.345,2);
            cage(x,W*.484,.73,1.65,'horizontal',zinc,.356);
            hood(x,W*.529,2.728,0x969d97,silver,.525);
          } else if(k===3) pane(x,2.146,.427,2.607,3,ivory,glass,.446);
          else pane(x,1.55,.915,2.43,2,ivory,0x6d8183,.283);
        }
      }
      level(1);
      for(let j=0;j<3;j++) pane(W*(j+.5)/3,W*.268,.794,2.85,4,zinc,0x72787a);
      p(W/2,W-.09,.012,.622,0x99948d,.65,.615);
      cage(W/2,W-.16,.624,1.88,'bars',pine,.622);
      for(let i=0;i<9;i++)p(W/2,W-.192,.72+.129*i,.735+.129*i,0x305e48,.659);
      for(const u of [.11,.484,.826])palm(W*u,.661,2.13-u*.413);
      for(let i=0;i<16;i++)pot(W*(.052+i*.059),.634,1+i%3*.25,.512);
      return;
    case 'a91F4441x0':
      // 左側低棚 2.32m，右側鋁窗與藍門 3.08m。共用樓體，低棚上方不設窗。
      skin(0x747e7e,0xa8cdcd);
      level(1,0,.43);oldRoof(3.196,0x8b6553,0x99b995);
      for(const u of [.256,.731]) {
        pane(W*u,W*.373,.945,2.516,2,zinc,shadow);
        cage(W*u,W*.41,.856,2.598,'bars',0x566969,.311);
      }
      ac(W*.618,.172,.551);pot(W*.224,.017,1.194,.73);
      for(let i=0;i<13;i++) {
        const x=.119+.034*Math.sin(i*1.249);
        p(x,.122,.323+i*.181,.48+i*.181,i%3?0x527741:0x729b4d,.515);
        p(x+.108,.121,.363+i*.181,.479+i*.181,0x385e38,.528);
      }
      level(1,.43);tin(W/2,W,.012,3.6,0x838d8c,0x667175);
      shutter(W/2,W-.49,.02,2.948,0x346b9b);
      couplet(.14,.637,2.548);couplet(W-.14,.637,2.548);
      oldRoof(3.421,0x907260,0x705348);
      level(2,.43);tin(W/2,W,0,3.2,0x979e9f,0x747c7e);
      pane(W/2,W*.783,.61,2.403,3,silver,0x556365,.136);
      oldRoof(3.14,0x815c4c,0x947161);
      return;
    case 'a91F1459x0':
      skin(0x619992,0x8c4d3e);level(2);
      tin(W/2,W,0,3.2,0x619992,0x416c6c);
      for(const u of [.26,.732])pane(W*u,W*.357,.832,2.59,2,silver,0x425b5f);
      level(1);shutter(W/2,W-.49,.017,3.187,0x466e90);
      for(let i=0;i<5;i++)p(W/2,W-.64,.062+i*.12,.121+i*.12,0x90453c,.126);
      rust(W/2,W-.721,.119,2.967,.144,33);
      return;
    case 'a91F1460x0':
      // 5m 內收納左長籠與右鐵皮屋，右側兩小窗同屬一戶。
      skin(0x8e9389,0x808685);
      level(2,0,.465);
      pane(W/2,W-.297,.336,2.607,3,ink,shadow);
      balcony(W/2,W-.069,0x737b74,false);
      cage(W/2,W-.123,.187,2.629,'diamond',zinc,.65);
      for(let j=0;j<4;j++) pot(W*(.158+j*.218),.162,1.16-j%2*.26,.571);
      level(1,0,.465);
      shutter(W/2,W-.429,.024,2.892,0x42474a);rust(W/2,W-.513,.1,2.586,.149);
      couplet(.119,.569,2.47);couplet(W-.119,.569,2.47);oldRoof(3.364,0x578375,0x516d62);
      level(2,.465);tin(W/2,W,0,3.2,0x66978d,0x436e69);
      for(let i=0;i<11;i++) p((i+.5)*W/11,.074,.04,.18+(i*7%11)*.068,0x284e69,.048);
      for(const x of [.262,.743]) {
        pane(x*W,W*.379,.843,2.146,2,zinc,0x334446);
        cage(x*W,W*.4,.788,2.205,'bars',0x59686a,.302);
      }
      ac(.536,2.365,.548,ivory);
      level(1,.465);tin(W/2,W,.007,3.6,0x66978d,0x426e6c);
      steelDoor(W*.51,W*.805,silver);
      return;
    case 'a91F1447x0':
      skin(0xc1c6c2,0x52584e);
      // 退縮處以暗門、兩側厚牆及前緣樹叢分出深度，中央留通道。
      level(1);
      p(W/2,W-.27,.015,2.98,0x222927,.022);
      pane(W*.526,W*.337,.056,2.61,2,ink,0x18231e,.074,true);
      hood(W/2,W-.16,3.207,0x53645b,0x394c45,.838);
      for(const side of [-1,1]) {
        p(W*.5+side*(W*.5-.144),.185,.012,2.899,0x686e65,.63,.594);
        for(let i=0;i<6;i++) {
          const x=W*(.5+side*(.182+i*.053)),h=.85+((i*3+side+1)%5)*.263;
          p(x,.063,.013,h,0x68523e,.472);
          for(let j=0;j<4;j++) {
            const y=h*(.24+.169*j);
            p(x+(j%2-.5)*.096,.369-j*.039,y,y+.44,
              [0x294b34,0x416340,0x557840,0x789349][j],.606+i*.019+j*.043);
          }
        }
      }
      level(2);pane(W*.409,W*.745,.569,2.592,5,zinc,0x344440);
      cage(W*.409,W*.768,.488,2.663,'horizontal',pine,.411);
      stripes(W*.409,W*.741,.555,2.587,0x42705b,.454,.084);
      ac(W-.625,.688,.554,ivory);
      level(3);pane(W/2,W-.57,.704,2.584,5,zinc);
      cage(W/2,W-.39,.467,2.708,'bars',zinc,.528);
      rust(W/2,W-.44,.471,.519,.549,22);rust(W/2,W-.44,2.658,2.704,.55,15);
      level(4);pane(W/2,W-.508,.634,2.522,5,ivory);
      cage(W/2,W-.401,.58,2.608,'horizontal',ivory,.322);
      stripes(W/2,W-.529,.645,2.535,0xe3e3db,.366,.078);
      level(5);tin(W/2,W,0,3.2,0x81919e,0x546875);
      for(const u of [.306,.707]) pane(W*u,W*.183,1.034,2.11,2,silver,0x3d505a);
      p(W/2,W-.05,3.054,3.172,0x5b6e7e,.317,.273);
      return;
    case 'a91F1449x0':
      skin(0xd7d7d1,0xbabbb6);
      // 右端保留短折面，梯帶連到一樓，隔壁的店不延伸到這面。
      for(let k=1;k<=5;k++) {
        level(k);const t=k===1?3.6:3.2;
        p(W*.154,W*.308,0,t,0x826651,.054);
        joints(W*.154,W*.308,.044,t-.03,0x654d3c,.316,.064);
        for(let j=0;j<2;j++) pane(W*.154,W*.137,.412+j*1.334,1.379+j*1.334,1,ivory,0x4d5352,.15);
        if(k===1) steelDoor(W*.65,W*.593,0x939b9c);
        else {
          p(W*.654,W*.692,.275,.329,0xa64339,.074);
          pane(W*.591,W*.483,.706,2.672,3,ivory,0x64747a,.345);
          pane(W*.897,W*.122,.706,2.672,1,ivory,0x46565f,.196);
          p(W*.654,W*.634,.574,.687,silver,.432,.373);
        }
      }
      return;
    case 'a91F1451x0':
      skin(0xcdc6b7,0xb9b3aa);
      level(2);pane(W/2,W-.518,.75,2.556,4,ink,0x263333);
      p(W*.43,W*.632,.466,.592,zinc,.526,.484);
      cage(W*.43,W*.614,.608,1.217,'bars',ink,.506);
      for(let i=0;i<5;i++)pot(W*(.199+i*.116),.611,.79+.165*(i%2),.45);
      level(3);p(W/2,W-.432,.183,2.769,0x374241,.048);
      balcony(W/2,W-.147,0xbabdb9,'horizontal');
      level(4);pane(W/2,W-.399,.64,2.471,4);
      cage(W/2,W-.198,.358,2.672,'bars',silver,.53);hood(W/2,W-.085,3.046,pine);
      level(5);pane(W/2,W-.649,.802,2.532,4,zinc);
      // 花藝店全寬 4.6m。右側棕牌在主招之下，未辨識的文字不畫。
      level(1,0,.743,true);
      pane(W/2,W-.091,.042,2.46,3,ivory,0x394744,.139);
      for(let j=0;j<2;j++) {
        const y=.216+j*.814;
        p(W*.349,W*.631,y,y+.059,ivory,.54,.368);
        for(let i=0;i<4;i++) bouquet(W*([.113,.26,.414,.583][i]+j*.009),y+.063,
          [.79,.997,.72,.91,1.04,.77,.943,.825][i+j*4],.479+.016*(i%2),i+j*4);
      }
      p(W*.765,.042,.858,1.382,silver,.245,.068);
      level(1,.743,1,true);
      p(W/2,W-.057,.035,2.441,0x413732,.072);
      p(W/2,W-.089,1.853,2.387,0x714630,.252,.164);
      p(W/2,W-.143,1.888,2.349,0x885d3c,.264);
      p(W/2,W-.11,.053,.791,0x963b34,.616,.511);
      p(W/2,W-.071,.801,.867,0xc06048,.651,.554);
      for(let i=0;i<2;i++) bouquet(W*(.264+i*.456),.87,1.067-i*.293,.556,8+i);
      return;
    case 'a91F1452x3':
      // 14.2 米側面。三跨各自退進，深灰肋柱前後錯位，跨層連續。
      skin(0xc8ccca,0x747b7a);
      for(let k=1;k<=bf;k++) {
        level(k);
        const h=k===1?3.6:3.2;
        for(const u of [.014,.339,.657,.986]) for(const s of [-1,1]) {
          const x=W*u+s*.085;
          p(x,.113,0,h,0x343c42,s<0?.822:.767,.692);
          p(x-.033,.02,0,h,0x656c70,s<0?.829:.774);
        }
        if(k===1) {
          pane(W*.498,W*.269,.034,3.272,4,0x343a3e,0x222a2e,.202,true);
          for(const u of [.174,.819]) {
            const x=W*u;
            p(x,W*.249,.015,.484,0x51595a,.69,.645);
            p(x,W*.253,.488,.551,0x9a9f99,.721,.669);
            for(let i=0;i<7;i++) pot(x+(i-3)*.463,.556,.86+((i*3)%5)*.184,.621,i%2?0x685a47:0x48564b);
          }
          continue;
        }
        const d=[.674,.737,.611][k%3];
        for(let j=0;j<3;j++) {
          level(k,[.027,.352,.67][j],[.326,.644,.973][j]);
          const x=W/2,v=j===0?d:j===1?.428:.69-(d-.61)*.6;
          p(x,W-.024,.006,.228,0xe1e3df,v,v-.034);
          p(x,W-.047,.019,.074,0xa4acab,v+.007);
          pane(x,W-.189,.248,3.042,3+(k+j)%2,j===1?0x1e2327:0x444c51,
            j===1?0x22292f:k%2?0x465760:0x526469,j===1?.235:.141);
          if(j===1) continue;
          const t=1.181+.042*((j+k)%3);
          if(j===0) {
            p(x,W-.131,.245,t,k%2?0x38464f:0x48565c,v-.043,.053);
            for(let i=1;i<4;i++)p(x+(i-2)*W*.238,.032,.246,t,0x27333c,v-.031);
          } else {
            for(let i=0;i<3;i++) {
              const u=x+(i-1)*W*.314;
              for(let r=0;r<4;r++)p(u,W*.301,.401+r*.193,.43+r*.193,0x879596,v-.041);
            }
            for(const i of [-1.5,-.5,.5,1.5])p(x+i*W*.314,.042,.242,t,ink,v-.024,.046);
          }
          p(x,W-.082,t+.005,t+.063,0x333b3f,v-.009,.074);
          if(k===bf)p(x,W-.026,3.067,3.192,ivory,v-.012,v-.057);
        }
      }
      return;
    case 'a91F1452x0':
      skin(0xe2e3df,0xb4b9bb);
      // 10.8m 分兩格，街景左側為 slot 1。主牌文字與藍圈由外層繪製。
      level(1,0,.5,true);
      pane(W/2,W-.179,.035,2.471,4,0x537164,0x182222,.181,true);
      p(W*.211,W*.271,.738,1.836,0x555e54,.255,.061);
      for(let j=0;j<2;j++) {
        const x=W*(.15+.122*j);
        p(x,W*.111,.799,1.781,0xf2e8cd,.265);
        p(x,W*.099,1.606,1.719,j?0xb96332:0x365747,.273);
        for(let i=0;i<5;i++) {
          const y=1.448-.136*i;
          p(x-W*.031,.084,y,y+.08,[0xe6a149,0x91a864,0xb65e3b][i%3],.278);
          p(x+W*.013,W*.049,y+.024,y+.056,0x624d35,.278);
        }
      }
      p(W*.834,.726,.058,1.24,wood,.615,.096);
      p(W*.834,.641,.188,1.18,0x213430,.627);
      for(let i=0;i<6;i++) p(W*.834,.444-i%2*.145,1.02-i*.137,1.052-i*.137,i?ivory:0xe7b350,.637);
      p(W/2,W-.129,2.314,2.485,0xf7a527,.411,.354);
      stripes(W/2,W-.183,2.326,2.481,0xcf7818,.423,.072);
      level(1,.5);pane(W*.209,W*.37,.04,3.339,2,ink,0x303b42,.215,true);
      pane(W*.721,W*.382,.189,3.355,3,ink,0x353e43,.294);
      for(const u of [.418,.492]) p(W*u,.192,.01,3.6,0x171f23,.733,.697);
      for(let k=2;k<=bf;k++) {
        level(k);
        p(W*.86,W*.268,0,3.2,0x333d42,.284);
        pane(W*.854,W*.194,.225,2.965,3,ink,0x353e43,.3);
        for(const u of [.709,.746])p(W*u,.192,0,3.2,0x171f23,.733,.697);
        for(const u of [.767,.972])p(W*u,.119,0,3.2,ink,.553,.515);
        const x=W*(k%2?.348:.385);
        pane(x,W*.585,.167,2.948,5,ink,0x38454d,.231);
        p(x,W*.614,.01,.158,0x879095,.707,.673);
        p(x,W*.606,.166,1.118,k%2?0x445157:0x2f393f,.695,.048);
        stripes(x,W*.582,.183,1.149,0x192429,.704,.113);
        p(x,W*.613,1.122,1.173,ink,.722,.08);
      }
      return;
    case 'a91F1436x0':
      skin(0xc5a265,0x827f74);
      for(let k=2;k<=5;k++) {
        level(k); joints(W/2,W-.04,.24,3.18,0xb5945a,.24);
        p(W/2,W,0,.23,0x888884,.085,.052);
      }
      level(2); pane(W*.5,W*.8,.67,2.6,4);
      p(W/2,W*.87,.49,.83,0xaba497,.54,.49);
      p(W/2,W*.89,.832,.893,ivory,.58,.55);
      for(let i=0;i<5;i++) pot(W*(.16+i*.166),.895,.74+i%3*.13,.51);
      level(3); pane(W/2,W*.88,.57,2.72,5,ivory,glass,.44);
      level(4); pane(W/2,W*.78,.29,2.59,3);
      curve(W/2,W-.08,.02,.91,0xc8ae78,.708);
      curve(W/2,W-.064,.917,1.01,zinc,.737);
      level(5); cage(W/2,W-.32,.25,1.17,'bars',ink,.53);
      for(const x of [.06,.94]) p(W*x,.056,1.17,2.79,ink,.521,.044);
      hood(W/2,W-.08,3.03,pine,0x2b4c40,.66);
      level(1,0,.64); pane(W/2,W-.12,.159,2.78,3,ink,0x403c34,.126,true);
      for(const x of [.21,.77]) {
        p(W*x,.025,2.36,2.74,ink,.189);
        p(W*x,.31,2.27,2.37,0xffd387,.242,.136);
        p(W*x,.19,2.233,2.267,0xffefc3,.226,.093);
      }
      p(W/2,W-.05,.01,.15,wood,.72,.68);
      for(let j=0;j<3;j++) p(W/2,W-.064,.151,.172,j%2?0x996b48:0xb88258,.71-j*.21,.204);
      level(1,.64); shutter(W/2,W-.08,.02,2.73,0x515558);
      level(1); hood(W/2,W-.05,3.17,0x939598,0x686d6e,.79);
      return;
    case 'a91F1440x0':
      skin(0xc27d53,0x99968d);
      for(let k=2;k<=5;k++) {
        level(k); curve(W/2,W-.06,0,.37,0x545758,.49);
        for(let i=1;i<3;i++) p(i*W/3,.19,.38,3.2,0xb16b47,.119,.085);
        for(let j=0;j<3;j++) {
          level(k,j/3,(j+1)/3);
          const x=W/2;
          if(k===2) {
            p(x,W-.046,.38,.502,0x93928a,.879,.841);
            hood(x,W-.024,2.95,j===2?ivory:pine,j===2?silver:0x284d42,.863);
            for(const s of [-1,1]) p(x+s*(W/2-.2),.057,.51,2.707,zinc,.739,.051);
            const c=x+(j===0?.477:j===2?-.477:0),w=W-(j===1?.84:1.65);
            pane(c,w,.774,2.47,j===1?5:4,j===2?silver:zinc,j===1?0x43565c:0x526568,.131);
            cage(c,w+.103,.681,2.538,j===1?'horizontal':'bars',j===2?silver:0x798681,.342);
            if(j!==1) ac(j===0?.78:W-.78,1.534,.549);
            const pots=[[.088,.191,.292,.485,.72,.835,.909],[.112,.204,.431,.597,.689,.877],[.099,.188,.272,.377,.563,.791,.901]][j];
            pots.forEach((u,i)=>pot(W*u,.506,.64+((3*i+2*j)%7)*.117,.72+.021*(i%3),[clay,0x77695d,0xb78256,0x9b5137][(i+j)%4]));
          } else if(k===3) {
            pane(x,W-.46,.48,2.79,5,zinc,0x5e787d,.232);
            if(j!==1) cage(x,W-.373,.442,2.84,'horizontal',silver,.551);
          } else if(k===4) {
            pane(x-.362,W-1.37,.52,2.63,4);
            cage(x-.359,W-1.303,.442,1.42,'bars',silver,.455);
            hood(x,W-.22,2.95,0xe3b84c,0xc59439,.686);
            ac(W-.65,.48);
          } else {
            for(let i=0;i<2;i++) pane(W*(.29+i*.42),W*.192,1.24,2.31,2);
            hood(x,W-.03,3.179,zinc,0x6e7270,.522);
          }
        }
      }
      level(1,0,1/3); pane(W/2,W-.64,.06,2.94,2,ivory,0xc1cccb,.133,true);
      for(const s of [-1,1]) {
        const x=W/2+s*(W/2-.193);
        p(x,.14,.61,2.47,0xa32c25,.158);
        for(let j=0;j<6;j++) p(x,.061,.78+j*.266,.899+j*.266,0xd9a74a,.167);
      }
      level(1,1/3,2/3,true);
      pane(W/2,W-.139,.04,2.459,5,silver,0x344751,.117,true);
      suits(W*.335,2.49); ac(W-.59,1.76,.591);
      chair(W-.72);
      level(1,2/3); pane(W/2,W-.257,.055,2.98,5,silver,0x29618a,.116,true);
      for(let i=0;i<10;i++) {
        const y=.7+.22*Math.sin(.8*i);
        p(W*(.086+i*.092),W*.088,y,y+.286,0x84bfd0,.191);
      }
      return;
    case 'a91F1443x0':
      skin(0x467fa6,0x154546);
      for(let k=1;k<=bf;k++) {
        level(k);
        const h=k===1?3.6:3.2,n=9;
        if(k===1) {
          p(W/2,W,2.36,h,0xdddeda,.121);
          for(let j=0;j<13;j++) {
            const x=W*(j+.5)/13,y=.63+(j%4)*.116;
            p(x,.052,.173,y+.47,ivory,.167);
            for(let i=0;i<5;i++) p(x,.933-i*.148,y+i*.157,y+i*.157+.155,ivory,.174);
          }
          for(const u of [.054,.388,.721,.944]) {
            p(W*u,.19,2.31,2.415,ink,.503,.261);
            p(W*u,.127,2.42,2.607,0xde2922,.477,.115);
            p(W*u,.057,2.483,2.57,0xff9379,.486);
          }
        } else {
          for(let j=0;j<n;j++) {
            const x=W*(j+.5)/n,w=W/n;
            p(x,w-.022,.015,h-.012,[0x41769b,0x3d75a1,0x548ab0][(j+k)%3],.136);
            stripes(x,w-.034,.03,h-.03,0x588ba9,.146,.24);
            for(let i=0;i<2;i++) {
              const u=x+w*(i-.5)*.547,y=.61+((j*3+k*4+i)%7)*.258;
              for(let q=-2;q<=2;q++)p(u,.372-q*q*.047,y+q*.075,y+q*.075+.074,0x2f5877,.162);
            }
          }
          p(W/2,W-.051,.066,.195,0x767c7e,.685,.49);
          p(W/2,W-.072,.09,.15,ivory,.692);
          for(const y of [1.067,2.19]) p(W/2,W-.088,y,y+.046,silver,.548,.04);
        }
        for(let j=0;j<=n;j++) {
          const x=.06+(W-.12)*j/n;
          p(x,.061,0,h,ivory,.612,.054);
          p(x,.022,0,h,0x9da3a5,.617);
          p(x,.088,2.139,2.231,zinc,.629,.133);
        }
      }
      return;
    case 'a91F1461x0':
      skin(0xb1c5a8);
      for(let j=0;j<2;j++) for(let k=1;k<=2;k++) {
        level(k,j*.5,(j+1)*.5);
        tin(W/2,W,0,k===1?3.6:3.2,j?0xd8c8a4:0xb1c5a8,j?0xb4a27a:0x8b9e86);
        if(k===2 && !j) {
          pane(W*.411,W*.665,.647,2.446,4,ivory,0x546d70);
          cage(W*.411,W*.709,.562,2.541,'horizontal',ivory,.337);
          ac(W*.856,.713);
          hood(W/2,W-.052,3.111,0x739c85,0x508168,.734);
          stripes(W/2,W-.093,2.83,2.999,0x91b9a4,.767,.353);
        } else if(k===2) {
          pane(W*.49,W*.352,.973,2.199,2);
          cage(W*.49,W*.372,.903,2.26,'bars',zinc,.239);
        } else if(j) {
          steelDoor(W/2,W*.798,0x858987);
          oldRoof(3.289,0x9f9e91,0x8f8674);
        } else {
          steelDoor(W/2,W*.843,silver);
          for(let i=0;i<8;i++) {
            const t=i*Math.PI/16,y=2.931+.421*Math.cos(t);
            const v=.061+.726*Math.sin(t+Math.PI/16);
            p(W/2,W-.032,y-.102,y,i%2?0x407b55:0x548962,v,v-.061-.726*Math.sin(t)-.001);
          }
          p(W/2,W-.045,2.767,2.932,0x346446,.801,.03);
        }
      }
      return;
    case 'a91F4491x0':
      skin(0xadc2ab,0x99978f);level(2);
      tin(W/2,W,0,3.2,0xadc2ab,0x8da48f);
      for(const u of [.275,.725])pane(W*u,W*.398,.842,2.47,2,silver,0x536364);
      cage(W/2,W-.298,.389,1.081,'bars',silver,.333);
      level(1);
      for(let j=0;j<74;j++) {
        const x=.073+(W-.146)*((j*37)%79)/79,y=.082+(j*47%73)*.046;
        p(x,.048,y,y+.037,j%3?0x878982:0xb5b2a6,.023);
      }
      pane(W*.511,W*.354,1.406,2.476,2,zinc,shadow);
      for(let i=0;i<5;i++) bloom(W*(.135+i*.182),.014,.96+.227*(i%3),.536,0xc63f40);
      return;
    // A91_CASES
    default: return;
  }
}

// 江南街71巷。plans 只放已配對的牆，樓層自 1 起，沒有資料的樓層只留牆底。
// 每層由左至右列 [畫面中心比例, 面寬比例, 構件, 選項]。朝街面看，左側 u 較大。
function nhLaneB91(F,G,gh,top,bf,trim) {
  if(!/^(?:b91|[bcf]92)F\d+x\d+$/.test(trim)||Math.min(F.L,G.L)<2||top<gh||gh<2.7) return;
  const ivory=0xe4e4da, steel=0xaeb8b8, iron=0x41494c, ink=0x232a2e, wood=0x925739;
  const glass=0x405866, red=0xb03529, jade=0x437a67, warm=0xffdfa2, sides=[-1,1];
  const plans=nhLaneB91.plans??=makePlans(), plan=plans[trim];
  if(!plan) return;
  function makePlans() {
    const cream=0xd6c8ac, mint=0x97bcb2, rust=0x9d6443, white=0xe7e8e2;
    const band=(lo,hi,color)=>[.5,1,'band',{lo,hi,color}];
    const roof=(color,lo,style)=>[.5,.99,'roof',{color,lo,style}];
    const tree=(x,w,lo,hi,palm=false)=>[x,w,'tree',{lo,hi,palm}];
    const awn=(x,w,color,lo)=>[x,w,'awning',{color,lo}];
    const ac=(x,w,lo)=>[x,w,'ac',{lo}];
    const cage=(x,w,o)=>[x,w,'cage',o];
    const row=(kind,o)=>[.485,.61,kind,o];
    const side=[.074,.10,'window',{lo:1.16,hi:2.37,n:1,frame:steel}];
    const right=cage(.906,.144,{lo:.98,hi:2.34,n:1,ac:1});
    // b20r 的窄面與旁側小氣窗。正對綠棚為原有 2981，這裡不再畫綠棚。
    const slim=(kind,o)=>[[.425,.393,kind,o],[.768,.126,'window',{n:1,ac:1,lo:1.128,hi:2.19}]];
    // 2979 左段兩戶，最右一列保留外機小窗，與 2980 分開。
    const twins=(a,b)=>[[.204,.355,...a],[.593,.362,...b],cage(.866,.096,{lo:1.03,hi:2.369,n:2,ac:1})];
    const arch=(plants,dry)=>['balcony',{lo:.25,n:6,frame:white,pattern:'arch',plants,dry}];
    const dark=['cage',{n:6,frame:iron,pane:0x283942,pattern:'horizontal'}];
    const gable=(x,c)=>[band(.025,.192,c),cage(x,.106,{hood:jade,n:2})];
    return {
      ...nhLaneB92Plans(),...nhLaneC92Plans(),...nhLaneF92Plans(),
      // b13 為 2022 年 4 月。布條只留紅底金邊，不畫不確定的字。
      b91F4507x0:{wall:0xe5e5de,lines:.198,
        1:[[.5,.87,'door',{frame:iron,pane:0x242d30,n:4,hi:2.67}],[.5,.92,'cloth',{lo:2.78,hi:3.36}]],
        2:[cage(.284,.254,{lo:1.004,hi:2.063,n:1}),cage(.719,.254,{lo:1.004,hi:2.063,n:1}),
          [.5,.959,'rack',{count:4,lo:.226}],ac(.205,.218,2.292),roof(white,2.96,'slab')]},
      b91F3325x2:{wall:0xc0beb3,low:0x8a8981,
        1:[[.5,.917,'gate',{pattern:'diamond',pane:0x202425,frame:iron,n:4,hi:2.98}]],
        2:[cage(.26,.327,{hood:0xbb9146,frame:iron}),cage(.736,.327,{hood:0xac8443,frame:iron}),roof(steel,2.965,'wave')]},
      b91F1462x0:{wall:0xd6c8ac,lines:.277,
        1:[[.477,.877,'gate',{n:4,hi:2.54}],awn(.5,.981,steel,2.63),[.297,.379,'laundry'],
          [.753,.226,'boxes'],[.903,.144,'pots',{count:2,bloom:0xd9535e}]],
        2:[ac(.226,.174,1.329),[.504,.285,'window',{lo:1.037,hi:2.155,n:2}],ac(.78,.174,1.327),roof(cream,2.92,'wave')]},
      b91F1463x0:{wall:0x88705f,low:0x322e28,
        1:[[.383,.733,'planks'],[.172,.304,'band',{color:ivory,lo:.11,hi:1.39,v:.169}],
          [.555,.367,'band',{color:ivory,lo:.11,hi:1.39,v:.169}],[.868,.228,'stairs'],
          awn(.512,.453,ink,2.094),[.382,.742,'roof',{color:0xad4f37,lo:2.435,style:'tile'}]]},
      // b15 只畫側牆，轉角另一面的乾洗店直招不在本面。
      b91F1446x0:{wall:0xe4ded0,lines:.159,
        1:[band(3.31,3.565,0x894b37),[.112,.202,'sheet',{color:0xa54f42,hi:3.24}],
          cage(.586,.247,{lo:1.027,hi:2.054,hood:jade}),ac(.829,.16,1.071),[.588,.763,'fence',{color:jade,hi:.912}]],
        2:[band(2.772,2.924,0x955640),[.528,.34,'window',{lo:.604,hi:2.496,n:1,frame:iron,pane:0x222d30}]]},
      // b16 遮蔽處維持素牆，不把鄰棟正面套用到山牆。
      b91F2976x0:{wall:0xd4c6a9,lines:.218,
        1:[[.214,.333,'door',{frame:ivory,pane:steel}],awn(.21,.368,steel,2.552),tree(.689,.572,.12,3.55)],
        2:[[.14,.173,'window',{lo:1.061,hi:2.118,hood:steel,n:1}]]},
      b91F2977x0:{wall:0xd6c9b0,lines:.213,
        1:[[.665,.595,'fence',{hi:2.08}],ac(.738,.147,2.186),ac(.9,.147,2.186),
          awn(.714,.55,white,2.842),tree(.119,.218,.12,3.53),tree(.292,.122,.08,2.92),
          [.184,.356,'hedge'],[.25,.48,'foliage',{lo:.36,hi:3.56}]],
        2:[[.247,.484,'foliage',{lo:0,hi:2.97}],[.61,.23,'foliage',{lo:0,hi:1.44}]]},
      b91F2978x0:{wall:0xd6c8ac,
        1:[[.476,.573,'gate',{hi:2.49}],awn(.5,.97,0x858985,2.587),tree(.098,.165,.11,2.523),
          [.879,.21,'pots',{count:3,bloom:red}]],
        2:[side,row('cage',{pattern:'horizontal',hood:mint}),right],
        3:[side,row('balcony',{lo:.25,pattern:'diamond'}),right],
        4:[side,row('cage',{pattern:'arch'}),right],
        5:[side,row('bay',{frame:white,hood:jade}),right],
        6:[side,row('balcony',{lo:.23,frame:white,pattern:'arch'}),right],
        7:[side,row('window',{n:5,hood:steel,pane:0x6b888a}),right]},
      b91F2971x0:{inset:.024,wall:0xe0e3e2,lines:.224,
        1:[[.235,.122,'cabinet'],[.63,.52,'hedge'],tree(.093,.133,.11,2.73),tree(.817,.147,.73,2.882)],
        upper:gable(.93,0xbac2c5)},
      // b17r 左側公寓，接續 2978 長棚與整排陽台。
      b91F2979x0:{inset:.009,wall:0xd3c4a4,lines:.22,
        1:[[.102,.17,'gate',{hi:2.49,frame:iron}],[.276,.153,'door',{hi:2.49,n:3}],
          [.415,.102,'gate',{hi:2.49}],awn(.25,.486,0x8d918e,2.619),
          [.635,.31,'hedge'],[.887,.173,'fence',{hi:1.729,color:iron}]],
        2:twins(['cage',{n:6,hood:mint,pattern:'horizontal',plants:4}],dark),
        3:twins(arch(5,true),arch(3,false)),
        4:twins(dark,['cage',{n:6,pattern:'arch',dry:true}]),
        5:twins(['bay',{n:6,frame:white,hood:jade}],['balcony',{lo:.26,n:5,frame:iron,plants:4}]),
        6:twins(arch(2,false),arch(0,true)),
        7:twins(['window',{n:7,hood:steel,pane:0x657c80}],['window',{n:6,hood:steel,curtain:3}])},
      b91F2980x0:{wall:0xd8c9ac,lines:.219,
        1:[[.524,.884,'fence',{color:0x393e40,hi:1.648,front:true}],[.653,.608,'hedge'],
          [.214,.252,'tree',{lo:.106,hi:2.672,bloom:0xc8615c}]],
        2:slim('cage',{n:2,lo:.931,hi:2.334,frame:steel}),
        3:slim('cage',{n:3,frame:rust,ac:1}),
        4:slim('bay',{n:3,frame:white,edge:ivory}),
        5:slim('balcony',{n:2,lo:.283,frame:white,short:true}),
        6:slim('balcony',{n:2,lo:.249,frame:ink}),
        7:slim('window',{n:5,lo:.697,frame:white})},
      b91F2972x0:{wall:0x99a7ad,lines:.237,
        1:[[.411,.749,'hedge',{brick:true}],tree(.245,.145,.83,2.92),tree(.659,.164,.83,3.04),[.864,.10,'lamp']],
        upper:gable(.069,0x7e8a8f)},
      b91F2982x0:{inset:.022,wall:0xd8c8a9,
        1:[[.412,.5,'roll',{color:0x494c49,hi:2.461}],
          [.758,.171,'door',{n:1,frame:ivory,pane:0x475153,hi:2.461}],
          [.451,.831,'port',{color:0x858b88,vine:true}],
          [.131,.173,'pots',{z:.302,count:3,leaves:[0x7c4030,0xa24c3b,0x8a3e31]}],
          tree(.931,.119,.105,3.417,true)],
        2:[[.5,.854,'balcony',{lo:.345,pattern:'arch',base:0xd5aa53,frame:ivory}]],
        3:[[.5,.854,'balcony',{lo:.345,pattern:'arch',base:0xd5aa53,frame:ivory}]],
        4:[[.5,.857,'fold',{frame:white}]],
        5:[[.5,.846,'balcony',{lo:.302,plants:6,frame:0x88614a}]],
        6:[cage(.5,.823,{ac:1})],7:[[.5,.832,'window',{pane:0x345978,n:5}]]},
      b91F4497x0:{wall:0xd4c5a4,
        1:[[.5,.496,'gate',{hi:2.587}],tree(.136,.226,.11,2.464,true),tree(.865,.212,.11,2.716,true)],
        2:[cage(.5,.78,{frame:jade})],3:[cage(.5,.78,{frame:jade})],4:[cage(.5,.78,{frame:jade})],
        5:[[.5,.793,'window',{frame:ink,ac:1}]],6:[[.5,.789,'bay',{frame:white}]],7:[[.5,.789,'bay',{frame:white}]]}
    };
  }
  const rgb=c=>[c>>16,(c>>8)&255,c&255];
  const shade=(c,t)=>rgb(c).reduce((v,k)=>v*256+Math.min(255,Math.round(k*t)),0);
  const repeat=(n,w,draw)=>{for(let i=0;i<n;i++) draw(w*((i+.5)/n-.5),i,w/n);};
  const dy=bf>1?(top-gh)/(bf-1):0;
  for(let level=1;level<=bf;level++) {
    const ground=level===1,R=ground?G:F, L=R.L, h=ground?gh:dy;
    const base=ground?0:gh+dy*(level-2);
    if(h<2.4) continue;
    const wall=plan.colors?.[level]??(ground?plan.low:null)??plan.wall;
    // 三處原始地籍的左端與鄰棟重疊 5–22 mm，只縮短貼面和磚縫。
    function face(u,z,w,y,t,c) {
      const cut=Math.max(0,u+w/2-L+(plan.inset||0));
      R.face(u-cut/2,z,w-cut,base+y,base+t,rgb(c));
    }
    const box=(u,z,w,d,y,t,c)=>R.box(u,z,w,d,base+y,base+t,rgb(c));
    face(L/2,.015,L,ground?.012:0,h,wall);
    if(plan.lines) for(let a=plan.lines;a<h-.03;a+=plan.lines)
      face(L/2,.021,L,a,a+.009,shade(wall,.9));
    const parts=plan[level]??(ground?[]:plan.upper??[]);
    for(const [at,span,kind,o={}] of parts) {
      const x=L*(1-at), w=L*span, frame=o.frame??plan.frame??steel;
      const pane=o.pane??plan.pane??glass, c=o.color??frame;
      const lo=o.lo??(ground?.06:.81), hi=o.hi??(ground?gh-1.16:h-.42);
      // 橫拉鋁窗、氣窗、單片紗窗。縱框藏在相鄰玻璃間。
      function windowRow(y,t,z,b,n) {
        face(x,z,b,y,t,frame);
        repeat(n,b-.048,(dx,i,a)=>{
          const q=x+dx, tint=o.frost?0xa9bdbb:shade(pane,i%2?.89:1);
          face(q,z+.009,a-.036,y+.047,t-.045,tint);
          if(t-y>.91) {
            face(q,z+.016,a-.04,t-.327,t-.298,frame);
            face(q,z+.015,a-.047,t-.289,t-.063,shade(tint,1.24));
          }
          if(o.curtain&&i===o.curtain-1) {
            face(q,z+.019,a-.052,y+.067,t-.34,o.curtainColor??0xddd4bf);
            repeat(5,a-.094,u=>face(q+u,z+.026,.013,y+.082,t-.349,0xb4ad9b));
          }
        });
      }
      function pots(y,z,count) {
        repeat(count,Math.min(w-.05,count*.283),(a,i)=>{
          const q=x+a;
          box(q,z,.153,.135,y,y+.138,i%2?0xd3cab0:0x975235);
          box(q,z,.177,.159,y+.138,y+.17,0xad7653);
          for(const s of [-1,0,1]) {
            const p=q+s*.049;
            box(p,z+s*.029,.081,.077,y+.17,y+.285+.039*((i+s+3)%3),(o.leaves??[0x406541,0x799253,0x507844])[s+1]);
          }
          if(o.bloom) face(q,z+.076,.058,y+.276,y+.331,o.bloom);
        });
      }
      function cooler(q,b,y) {
        box(q,.15,b,.244,y,y+.482,0xdad9ca);
        const center=q+b*.104;
        face(center,.28,b*.578,y+.051,y+.431,iron);
        // 以有層次的短橫柵做圓形風扇口，右側留檢修蓋及銘板。
        for(let i=-4;i<=4;i++) {
          const a=y+.229+i*.04;
          face(center,.289,b*(.538-.011*i*i),a,a+.018,steel);
        }
        face(q-b*.327,.279,b*.163,y+.08,y+.413,0xbfc3b9);
        face(q-b*.327,.29,b*.125,y+.327,y+.379,0x496679);
        for(const s of sides) box(q+s*b*.342,.156,.045,.279,y-.046,y,iron);
      }
      function bars(y,t,z,pattern) {
        if(pattern==='horizontal') {
          repeat(14,t-y-.07,a=>face(x,z,w-.033,(y+t)/2+a,(y+t)/2+a+.022,frame));
          repeat(4,w-.15,a=>face(x+a,z+.009,.028,y,t,frame));
          return;
        }
        const n=Math.max(3,Math.ceil(w/(pattern==='arch'?.38:.18)));
        repeat(n,w-.06,(a,i,b)=>{
          face(x+a,z,.019,y,t,frame);
          if(pattern==='arch'&&i<n-1) {
            for(let j=1;j<6;j++) {
              const Y=t-.197+.115*Math.sin(Math.PI*j/6);
              face(x+a+j*b/6,z+.008,b/6-.002,Y-.029,Y+.021,frame);
            }
          }
          if(pattern==='diamond') {
            for(let j=-2;j<=2;j++) {
              const Y=(y+t)/2+j*.074;
              for(const s of sides) face(x+a+s*b*(.36-.13*Math.abs(j)),z+.009,.028,Y-.037,Y+.037,frame);
            }
          }
        });
        for(const Y of [y+.14,t-.23]) face(x,z+.017,w-.042,Y,Y+.029,frame);
      }
      if(kind==='roof') {
        if(o.style==='tile') {
          const d=(h-lo-.01)/6;
          for(let i=0;i<6;i++) {
            const v=.344-i*.052, y=lo+i*d;
            box(x,v/2+.012,w,v,y,y+d,shade(c,1-.027*i));
            repeat(Math.ceil(w/.205),w,(a,j,b)=>face(x+a,v+.021,b*.34,y,y+d-.017,shade(c,1.14)));
          }
        } else {
          box(x,.197,w,.355,lo,h-.006,c);
          if(o.style==='wave') repeat(Math.ceil(w/.153),w,(a,j,b)=>face(x+a,.387,b*.46,lo-.031,h-.008,shade(c,.69)));
          else face(x,.381,w,lo,lo+.043,shade(c,.82));
        }
      } else if(kind==='cloth') {
        face(x,.121,w,lo,hi,red);
        for(const y of [lo+.031,hi-.051]) face(x,.132,w-.03,y,y+.021,0xd3a349);
        for(const s of sides) box(x+s*(w/2-.013),.105,.023,.044,lo,hi,wood);
      } else if(kind==='rack') {
        repeat(o.count,w,a=>cooler(x+a,w/o.count-.076,lo));
        box(x,.17,w,.317,lo-.113,lo-.052,steel);
        for(const s of sides) box(x+s*(w/2-.012),.291,.024,.051,lo-.052,lo+.538,steel);
      } else if(kind==='stairs') {
        // 水泥階梯往右上方走，只做牆內側的階面，不更動地坪碰撞。
        const n=6;
        repeat(n,w,(a,i,b)=>{
          const y=.107+.176*(n-i);
          box(x+a,.173,b-.004,.299,.033,y,0x999994);
          box(x+a,.194,b-.004,.329,y,y+.031,0xd0cec5);
          face(x+a,.332,b-.006,y-.057,y-.033,0x6e706b);
        });
      } else if(kind==='planks'||kind==='sheet') {
        const paint=kind==='sheet'?c:wood;
        repeat(Math.ceil(w/(kind==='sheet'?.109:.193)),w,(a,i,b)=>{
          face(x+a,.064,b-.007,lo,hi,shade(paint,[1,.91,1.05,.98][i%4]));
          if(kind==='sheet') face(x+a,.079,b*.256,lo,hi,shade(c,.76));
        });
        if(kind==='planks') for(const s of sides) {
          const q=x+s*w*.109;
          face(q,.175,.095,1.397,2.04,red);
          repeat(4,.476,a=>face(q,.184,.043,1.701+a,1.742+a,warm));
        }
      } else if(kind==='laundry') {
        box(x,.303,w,.031,1.96,1.991,steel);
        repeat(4,w-.034,(a,i,b)=>{
          const q=x+a, fabric=[0x648496,0xa38779,0xcdc8b6,0x414c5a][i];
          face(q,.327,.018,1.813,1.98,steel);
          face(q,.348,b*.64,1.15+i%2*.12,1.83,fabric);
          face(q,.339,b*.93,1.567,1.793,fabric);
          face(q,.357,b*.18,1.779,1.83,shade(fabric,.51));
        });
      } else if(kind==='boxes') {
        for(let i=0;i<3;i++) {
          const q=x+w*(i===2?.05:i?.245:-.245),y=i===2?.482:.095;
          box(q,.302,w*.471,.166,y,y+.387,i===1?0xa1845d:0xbb9d6a);
          face(q,.393,.059,y,y+.387,0xd5bb8d);
        }
      } else if(kind==='fence') {
        const z=o.front?.364:.319;
        repeat(Math.ceil(w/.13),w-.064,a=>face(x+a,z-.004,.029,.147,hi,c));
        for(const y of [.166,hi-.058]) box(x,z,w,.05,y,y+.048,c);
        for(const s of sides) box(x+s*(w/2-.027),z,.054,.069,.024,hi+.026,c);
      } else if(kind==='cabinet') {
        box(x,.152,w,.252,.107,1.562,steel);
        repeat(3,w-.033,(a,i,b)=>{
          face(x+a,.293,b-.022,.169,1.501,0xc0c8c7);
          for(let j=0;j<6;j++) face(x+a,.303,b*.729,1.146+j*.048,1.166+j*.048,iron);
          box(x+a-b*.315,.323,.026,.054,.72,.858,iron);
        });
      } else if(kind==='hedge') {
        if(o.brick) {
          box(x,.17,w,.293,.032,.405,0x954733);
          box(x,.175,w,.325,.405,.458,0xb17862);
          for(let j=1;j<=3;j++) face(x,.326,w,.04+j*.09,.048+j*.09,0xad7768);
        }
        repeat(Math.ceil(w/.39),w,(a,i,b)=>{
          const y=(o.brick?.91:.713)+.027*Math.sin(i*3.66);
          box(x+a,.186,b-.004,.281,o.brick?.458:.122,y,[0x44663a,0x476638,0x375c36][i%3]);
          face(x+a,.334,b*.91,y-.083,y+.022,0x698842);
        });
      } else if(kind==='foliage') {
        // 樹冠分層錯開，後方樹遮處留素牆。
        repeat(11,w,(a,i,b)=>{
          const q=x+a,r=(hi-lo)*Math.sqrt(1-(a*1.92/w)**2);
          const y=lo+(hi-lo-r)*.33;
          face(q,.351,b*.997,y,y+r*.94,0x305436);
          for(let j=0;j<5;j++) {
            const l=y+r*(.18*j+.038*Math.sin(i*3+j)+.04);
            face(q+b*.09*Math.cos(i+j),.358+j*.008,b*.81,l,l+r*.195,
              [0x456935,0x628444,0x35592f,0x75924e,0x4c763e][(i*3+j)%5]);
          }
        });
      } else if(kind==='tree') {
        const trunk=hi-(hi-lo)*(o.palm?.27:.39);
        if(o.palm) {
          box(x,.143,w*.42,.233,lo,lo+.317,0x855038);
          box(x,.143,w*.468,.259,lo+.317,lo+.374,0xb17c61);
        }
        box(x,.156,.092,.132,lo+(o.palm?.317:0),trunk+(o.palm?.19:.029),0x6a533c);
        repeat(o.palm?11:9,w,(a,i,b)=>{
          const t=2*a/w,p=Math.sqrt(1-t*t),r=(hi-trunk)/2;
          const y=o.palm?trunk+r*(.45-1.28*Math.abs(t)):trunk-r*.72;
          const hh=o.palm?r*(.24+p):r*1.88*p;
          box(x+a,.211+(i%3)*.011,b*.998,.196,y+(o.palm?0:r-hh/2),y+(o.palm?hh:r+hh/2),
            [0x426439,0x365638,0x728842,0x557641][(i+level)%4]);
          if(o.bloom&&i%2) {
            const Y=y+r+.147*Math.sin(i*4.41);
            face(x+a,.347,.082,Y,Y+.069,o.bloom);
            face(x+a,.356,.029,Y+.021,Y+.046,warm);
          }
        });
      } else if(kind==='lamp') {
        box(x,.19,.092,.113,.06,h-.107,0x858b87);
        box(x-.112,.204,.31,.11,h-.176,h-.089,steel);
        box(x-.214,.225,.217,.16,h-.203,h-.176,ivory);
        // 禁停牌的紅圈與藍底，不加路名或門牌。
        repeat(13,.467,(a,i,d)=>{
          const r=Math.sqrt(.0546-a*a);
          face(x,.284,r*2,2.125+a-d/2,2.125+a+d/2,red);
          if(i>1&&i<11) {
            face(x,.298,2*Math.sqrt(.033-a*a),2.125+a-d/2,2.125+a+d/2,0x214e89);
            face(x+a,.309,.049,2.125+a-d/2,2.125+a+d/2,red);
          }
        });
      } else if(kind==='port') {
        face(x,.051,w,.09,2.467,ink);
        for(const s of sides) box(x+s*(w*.5-.047),.165,.094,.181,.082,2.518,c);
        box(x,.217,w,.36,2.474,2.608,c);
        if(o.vine) repeat(Math.ceil(w/.134),w-.1,(a,i,b)=>{
          const y=1.87+.3*Math.sin(i*2.07);
          face(x+a,.363,b*.217,y,2.478,0x58704c);
          for(let j=0;j<3;j++) face(x+a+(.5-j%2)*.044,.376,b*.51,y+.079*j,y+.063+.079*j,j===0?0x6b805c:0x405b43);
        });
      } else if(kind==='fold') {
        repeat(6,w,(a,i,b)=>{
          const v=[.137,.204,.243,.243,.204,.137][i];
          box(x+a,v/2+.014,b-.003,v,lo,hi,frame);
          face(x+a,v+.025,b-.063,lo+.071,hi-.071,shade(pane,i%2?1.14:.95));
          face(x+a,v+.033,b-.041,hi-.371,hi-.34,frame);
        });
      } else if(kind==='band') face(x,o.v??.026,w,o.lo??0,o.hi??h,c);
      else if(kind==='pier') box(x,.061,w,.08,o.lo??0,o.hi??h,c);
      else if(kind==='ac') cooler(x,Math.min(.84,w),o.lo??.146);
      else if(kind==='pots') pots(o.lo??.11,o.z??.163,o.count??Math.max(1,Math.floor(w/.28)));
      else if(kind==='awning') {
        const y=o.lo??gh-1.35;
        box(x,.195,w,.35,y,y+.093,c);
        face(x,.38,w-.014,y-.061,y+.064,o.edge??c);
        if(o.stripe) repeat(Math.ceil(w/.29),w-.031,(a,i,b)=>{
          if(i%2) face(x+a,.389,b-.013,y-.058,y+.061,o.stripe);
        });
        if(o.light) box(x,.26,w*.78,.055,y-.034,y,warm);
      } else if(kind==='roll') {
        face(x,.053,w,lo,hi,iron);
        repeat(Math.ceil((hi-lo)/.123),hi-lo-.08,(a,i,b)=>{
          const y=(lo+hi)/2+a;
          face(x,.074,w-.121,y-b/2+.006,y+b/2-.004,c);
          face(x,.081,w-.126,y+b/2-.024,y+b/2-.009,shade(c,.78));
        });
        for(const s of sides) box(x+s*(w/2-.029),.087,.058,.118,lo,hi,steel);
        box(x,.128,w-.12,.163,hi-.112,hi,frame);
      } else if(kind==='door'||kind==='gate') {
        box(x,.076,w,.109,lo,hi,frame);
        const n=o.n??2;
        repeat(n,w-.113,(a,i,b)=>{
          const q=x+a;
          face(q,.139,b-.028,lo+.035,hi-.067,o.wood?wood:pane);
          face(q,.149,b-.039,lo+.034,lo+.224,frame);
          if(o.wood) for(const y of [lo+.324,lo+1.22]) face(q,.157,b-.108,y,y+.69,0x744931);
          const u=q+(i%2?-1:1)*(b*.5-.096);
          box(u,.183,.033,.074,lo+.795,lo+1.201,o.wood?0xb28d57:ivory);
        });
        if(kind==='gate') bars(lo+.22,hi-.069,.233,o.pattern);
        if(o.fu) for(const s of sides) {
          const q=x+s*(w/2-.035);
          face(q,.171,.056,lo+.613,hi-.187,red);
          repeat(5,.716,a=>face(q,.178,.026,lo+1.213+a,lo+1.25+a,warm));
        }
      } else if(kind==='display') {
        // 自繪陳列搭配 shut。普通固定店格交給 nhStoreBay，不覆蓋 gh−1.04 以上的招牌。
        windowRow(lo,hi,.048,w,o.n??4);
        box(x,.148,w-.065,.247,lo,.796,c);
        box(x,.162,w-.035,.277,.796,.848,steel);
        const n=Math.max(2,Math.floor((w-.17)/.247));
        for(let r=0;r<2;r++) {
          const y=.848+r*.478;
          if(r) box(x,.163,w-.072,.217,y-.043,y,frame);
          repeat(n,w-.164,(a,i,b)=>{
            const q=x+a, color=o.goods[(r*n+i)%o.goods.length];
            const t=y+.222+.035*((i+r)%3);
            box(q,.179,b*.69,.128,y,t,color);
            face(q,.251,b*.54,y+.039,t-.058,ivory);
            face(q,.26,b*.32,y+.088,y+.116,color);
            if(o.caps) box(q,.179,b*.38,.084,t,t+.044,shade(color,.67));
          });
        }
        for(const s of sides) box(x+s*(w/2-.044),.166,.037,.21,.848,hi-.054,frame);
        box(x,.173,w,.29,hi-.054,hi,frame);
        box(x,.254,w-.165,.069,hi-.078,hi-.054,warm);
      } else {
        const bay=kind==='bay', cage=kind==='cage', bal=kind==='balcony';
        const shelf=cage||bal, n=o.n??Math.max(1,Math.ceil(w/.89));
        if(bay) box(x,.119,w,.201,lo-.08,hi+(o.hood?0:.068),o.edge??wall);
        windowRow(lo,hi,bay?.228:.051,w-(bay?.086:.039),n);
        if(shelf) {
          const railTop=lo+(o.short?.638:.917);
          box(x,.195,w,.343,lo-(o.base?.187:.083),lo,o.base??frame);
          for(const s of sides) box(x+s*(w/2-.016),.186,.032,.304,lo,bal?railTop:hi,frame);
          if(o.plants) pots(lo,.193,o.plants);
          if(o.dry) {
            const y=hi-.37;
            box(x,.189,w-.08,.034,y,y+.029,steel);
            repeat(4,2.16,(a,i)=>{
              const q=x+a, col=[0xbac7cf,0x445876,0xc29481,ivory][i];
              face(q,.199,.024,y-.139,y,ivory);
              face(q,.218,.333,y-.79+.047*i,y-.11,col);
              face(q,.226,.49,y-.394,y-.138,col);
              face(q,.232,.105,y-.193,y-.111,shade(col,.67));
            });
          }
          if(o.rail) face(x,.348,w-.025,lo,lo+.624,o.rail);
          else bars(lo,bal?railTop:hi,.347,o.pattern);
          if(bal) box(x,.343,w,.062,railTop,railTop+.061,frame);
        }
        if(o.hood||cage) {
          box(x,.201,w,.367,hi,hi+.062,o.hood??frame);
          face(x,.397,w-.009,hi-.025,hi+.044,o.hood??frame);
        }
        if(o.ac) repeat(o.ac,Math.min(w,o.ac*.873),a=>cooler(x+a,Math.min(.768,w/o.ac-.056),lo-.625));
      }
    }
  }
}

// 江南街 71 巷南段。配置由街上看從左到右，u 由大到小。
// ground 與 floors[樓層] 各列為 [面寬權重,型式,細節]，upper 是同棟共用層。
function nhLaneC91(F,G,gh,top,bf,trim) {
  const spec=(nhLaneC91.rows??={
    ...nhLaneA92Plans(),...nhLaneD92Plans(),...nhLaneE92Plans(),
    // 71巷岔路，同一街景點兩個朝向。側牆不加假窗，冷氣籠單獨收在右緣。
    c91F2973x0:{
      wall:0xd7c7a3,base:0xaf9f83,ground:[[1,'screen']],
      upper:[[74,'plain'],[26,'acRack']]
    },
    c91F2983x0:{
      wall:0xd5c49e,rim:0xe3e3dd,glass:0x59686b,ground:[[1,'moss']],
      floors:{
        2:landing([48,'window',{grill:'diamond',iron:0xc7cbca,n:6}]),
        3:landing([48,'bay',{n:7,v:.315,span:.961}]),
        4:landing([48,'balcony',{half:true}]),
        5:landing([48,'window',{n:6,pot:.43,flowers:true}]),
        6:landing([19,'bay',{n:3,v:.232}],[10,'machine'],[19,'bay',{n:3,v:.232}]),
        7:landing([48,'window',{grill:'horizontal',n:6,iron:0xd8dad6}])
      }
    },
    c91F2984x0:{
      wall:0xdad3bd,base:0xb8b09e,ground:[[74,'plain',{brick:true}],[26,'gate',{rim:0x595e55}]],
      upper:[[1,'plain',{brick:true}]],floors:{
        2:[[16,'bay',{n:2,ac:[.48],sill:.39,head:.685}],[84,'plain']],
        4:[[1,'plain',{patch:[[.46,.16,.235,.58,0xc4bda8],[.58,.74,.121,.19,0xe3decc]]}]],
        7:[[1,'plain',{cap:true}]]
      }
    },
    // c26s 僅採樹後米磚、紅白磚座和可見段右緣的小燈，避開 c27 的前景設施。
    c91F328x10:{
      wall:0xd5c297,ground:[[1,'plain',{brick:true}]],upper:[[1,'plain',{brick:true}]]
    },
    c91F1775x1:{wall:0xd9d2bf,ground:[[1,'mapWall']],upper:[[1,'plain',{brick:true}]]},
    c91F4436x1:{
      wall:0xd2bd98,base:0xa69579,rim:0xc2c1b9,
      ground:[[1,'window',{grill:'fan',hood:0x4c7857,arch:true,span:.72,head:.696}]],
      floors:{
        2:[[1,'window',{grill:'diamond',pot:.285,ac:[.773]}]],
        3:[[1,'window',{grill:'fan',iron:0x997257,pot:.627,flowers:true}]],
        4:[[1,'window',{grill:'fan',iron:0xa17b62,pot:.412,flowers:true}]],
        5:[[1,'bay',{rim:0xe8e6dd,n:5}]],
        6:[[1,'window',{grill:'grid',hood:0x3a7973}]],
        7:[[1,'window',{hood:0x3e4941,arch:true,head:.776}]]
      }
    },
    // c31 面向同棟兩開間。右戶以較新的觀察為準，c29 補足右緣。
    c91F338x9:{
      wall:0xcebd9c,band:0xb79b61,ground:[[1,'entry',{hood:0x38716b}]],
      floors:stack([
        ['window',{grill:'grid',iron:0xc1c5bf,ac:[.28],n:10}],
        ['bay',{rim:0xeeeae0,v:.328,n:12}],
        ['window',{grill:'fan',iron:0x8a5942}],
        ['window',{grill:'grid',stored:true}],
        ['balcony',{dry:true}],
        ['window',{glass:0x25333b,n:12,frame:true,head:.744}]
      ])
    },
    c91F338x7:{
      wall:0xcebd9c,band:0xb79b61,ground:[[1,'entry',{hood:0x39786c,pot:true}]],
      floors:stack([
        ['window',{grill:'horizontal',iron:0x383e3b,ac:[.36]}],
        ['bay',{grill:'grid',n:6,rim:0xe8e5dc,iron:0xe4e5dc,hood:0x407858}],
        ['window',{grill:'fan',pot:.598,stored:true}],
        ['window',{rim:0xc9cdc9,n:8}],
        ['window',{grill:'grid',hood:0x337d79}],
        ['balcony',{glass:0x242d2e,rim:0x545450}]
      ])
    },
    c91F1763x3:{
      wall:0xd6c49b,ground:[[46,'boards'],[18,'stair',{grill:'grid',ac:[.49]}],[36,'plain']],
      upper:[[1,'plain']],floors:{
        3:[[1,'plain',{patch:[[.38,.46,.113,.26,0xb0ab99],[.452,.18,.117,.28,0xc2baa4]]}]],
        5:[[1,'plain',{patch:[[.646,.235,.142,.546,0xbcb6a3]]}]],
        7:[[1,'plain',{cap:true,wire:true}]]
      }
    },
    c91F332x14:{
      wall:0xd6c290,ground:[[1,'awning']],
      floors:{
        2:wings(2,['window',{grill:'fan',iron:0xf0eee0}],['window',{rim:0xc8cecf,blinds:true}]),
        3:wings(3,['window',{grill:'grid',iron:0x28513d}],['window',{grill:'grid'}]),
        4:wings(4,['window',{grill:'horizontal',iron:0x555d5d,rim:0xbfc3be}],['balcony',{dry:true,pot:.29}]),
        5:wings(5,['balcony',{wall:0xedeadc,archway:true}],['window',{grill:'fan',iron:0x292f31}]),
        6:wings(6,['window',{grill:'horizontal',rim:0xcbd0ce,n:8}],['window',{grill:'grid',stored:true}]),
        7:wings(7,['bay',{n:9,rim:0xf0eee9,span:.951,v:.349}],['balcony',{hood:0x333636}])
      }
    },
    c91F2985x0:{
      wall:0xc6a060,ground:[[1,'plain',{hood:0x848885,pot:.38,head:.72}]],
      floors:stack([
        ['window',{grill:'vertical',iron:0xe2e3dd}],
        ['window',{rim:0xf4efe2,ac:[.75]}],
        ['window',{grill:'grid'}],
        ['window',{grill:'diamond'}],
        ['balcony',{dry:true,rim:0x302f2b}],
        ['window',{hood:0x356b45}]
      ],[19,'stair',{span:.33,n:2,sill:.138,head:.911,rim:0xcabb92,glass:0xabb8af}])
    },
    c91F2974x0:{
      wall:0xdac6a0,ground:[[1,'gate',{rim:0x594235,arch:true,hood:0x334f41,head:.733}]],
      floors:stack([
        ['window',{iron:0x363736,grill:'grid',ac:[.57],hood:0x407053}],
        ['bay',{span:.694,rim:0xeeeeeb,n:3}],
        ['window',{grill:'grid'}],
        ['window',{grill:'grid',ac:[.28]}],
        ['window',{grill:'horizontal'}],
        ['window',{grill:'grid',iron:0x44413a}]
      ],null,[21,'machine',{bars:true}])
    },
    c91F2986x0:{
      wall:0xd4c5a7,ground:[[54,'hedge',{roof:0x727966}],[46,'window',{pipe:'left',pale:true,span:.146,sill:.227,head:.415,n:2,rim:0x32493a,glass:0x243631,grill:'vertical',iron:0x31503b}]],
      upper:court(false),floors:{7:court(true)}
    },
    c91F2975x0:{
      wall:0x849599,ground:[[1,'hedge',{stone:true}]],upper:[[1,'tower',{unknown:true}]],
      floors:stack([
        ['tower',{rim:0xefece3}],['tower',{rim:0x938c7c,old:true}],
        ['tower',{grill:'grid'}],['tower',{hood:0x503c34}],
        ['tower',{grill:'horizontal',hood:0xc9cac0}],['tower',{glass:0x476875}],
        ['tower',{hood:0x426b4c}]
      ])
    },
    c91F4459x0:{
      wall:0xd3bd8e,ground:[[1,'garden']],
      floors:stack([
        ['window',{hood:0x457457,grill:'grid',ac:[.25],pot:.66}],
        ['bay',{rim:0xf0ede4,n:5}],
        ['balcony',{half:true,rim:0x303633,smallAC:true}],
        ['window',{grill:'diamond',iron:0x8c5945,archedMesh:true}],
        ['balcony',{dry:true,grill:'grid'}],
        ['window',{grill:'horizontal',iron:0xc8cfcf}]
      ],[23,'acRack',{bare:true}])
    }
  })[trim];
  if(!spec || !(F.L>1 && G.L>1 && gh>=2.6 && top>=gh)) return;
  function stack(rows,left,right) {
    return Object.fromEntries(rows.map(([kind,o],j)=>[j+2,[left,[100-(left?.[0]||0)-(right?.[0]||0),kind,o],right].filter(Boolean)]));
  }
  function court(roof) {
    return [[33,'window',{grill:'grid',iron:0xd2d6ce,span:.757,hood:roof?0x406745:null}],
      [21,'stair',{span:.42,sill:.407,head:.692,hood:roof?0x416847:null}],
      [46,'plain',{pipe:'left',pale:true}]];
  }
  function wings(k,left,right) {
    const side=[5,'stair',{grill:'grid',span:.6,n:2}];
    const stairs=(pipe,t)=>[6,'stair',{pipe,grill:'grid',n:2,sill:.349,head:t,ac:[.5]}];
    return [[21,'wing',{patches:k===3,reverse:false}],side,[18,...left],
      stairs('right',k%2?.71:.799),stairs('left',k%2?.765:.663),
      [18,...right],side,[21,'wing',{patches:k===5,reverse:true}]];
  }
  function landing(...bays) {
    return [[17,'stair',{pipe:'left',grill:'grid',ac:[.49],sill:.342,n:2}],...bays,[35,'plain']];
  }
  const rgb=n=>[n>>16&255,n>>8&255,n&255];
  const shade=(a,t)=>a.map(v=>Math.min(255,Math.round(v*t)));
  const steel=rgb(0xa0a7a5), silver=rgb(0xd4d7d2), ink=rgb(0x252b2f), grey=rgb(0x555955);
  const white=rgb(0xeee9de), red=rgb(0xab3833), brass=rgb(0xbd9a61), wood=rgb(0x915c41);
  const jade=rgb(0x416b53), leaf=rgb(0x77974e);
  const dy=(top-gh)/Math.max(1,bf-1);
  function glazing(R,x,v,w,a,b,rim,glass,n,door=false) {
    const h=b-a, pitch=w/n, cross=a+h*(door? .82:.731);
    R.face(x,v,w,a,b,rim);
    for(let i=0;i<n;i++) {
      const u=x+pitch*(i+.5-n/2);
      R.face(u,v+.009,pitch-.047,a+.052,b-.044,shade(glass,[.83,1.06,.91,1][i%4]));
      R.face(u,v+.014,pitch-.058,cross+.01,b-.061,shade(glass,1.27));
      if(i%2===0) R.face(u+pitch*.261,v+.018,pitch*.127,a+.078,cross-.036,shade(glass,1.18));
      if(i>0 && i%2) R.face(u-pitch/2+.042,v+.031,.016,a+.05,cross,rim);
    }
    R.face(x,v+.025,w-.021,cross-.021,cross+.018,rim);
    R.box(x,v+.038,w+.035,.091,a-.031,a+.014,shade(rim,.89));
    if(door) for(const s of [-1,1])
      R.box(x+s*.067,v+.067,.024,.057,a+h*.321,a+h*.565,silver);
  }

  // 外機有支架、圓形散熱網、護桿、管線和檢修側蓋。
  function ac(R,x,v,y,w,old=false) {
    const h=w*.68,u=x+w*.113;
    R.box(x,v+.158,w,.301,y,y+h,rgb(old?0xafa48d:0xd2d1c4));
    for(const s of [-1,1]) R.box(x+s*w*.36,v+.169,.052,.331,y-.048,y+.006,grey);
    for(let i=-4;i<=4;i++) {
      const t=y+h*(.5+i*.094), l=w*.584*Math.sqrt(1-(i/4.8)**2);
      R.face(u,v+.318,l,t-h*.046,t+h*.046,grey);
      R.face(u,v+.332,l,t,t+.013,steel);
    }
    for(const s of [-1,1]) R.face(u+s*w*.123,v+.346,.015,y+h*.113,y+h*.888,silver);
    R.face(x-w*.229,v+.314,.014,y+.018,y+h-.024,steel);
    R.face(x-w*.36,v+.321,w*.141,y+h*.7,y+h*.804,rgb(0x43767f));
    R.box(x-w*.533,v+.081,.035,.124,y-.034,y+h*.43,silver);
    R.box(x-w*.503,v+.089,w*.08,.081,y+h*.38,y+h*.456,silver);
  }

  function planter(R,x,v,y,w,bloom) {
    R.box(x,v,w,.193,y,y+.165,wood);
    R.box(x,v+.003,w+.036,.228,y+.161,y+.203,rgb(0xb37b55));
    const n=Math.min(13,Math.ceil(w/.111));
    for(let i=0;i<n;i++) {
      const u=x+w*((i+.5)/n-.5), t=y+.272+.127*((i*7)%5)/4;
      R.face(u,v+.043,w*.986/n,y+.188,t,i%2?jade:leaf);
      R.face(u,v+.092,w*.6/n,y+.178,t-.042,i%3?leaf:jade);
      if(bloom && i%3===1) R.face(u,v+.104,.059,t-.025,t+.028,red);
    }
  }

  // 扇花用弧段的弦高，菱網以交錯折線近似。水平、直欄與花格各用不同深度。
  function cage(R,x,v,w,a,b,rim,kind) {
    const h=b-a, n=Math.min(32,Math.max(4,Math.round(w/(kind==='horizontal'? .64:.19))));
    R.box(x,v-.101,w+.064,.263,a-.061,a,rim);
    R.box(x,v-.095,w+.058,.248,b,b+.063,shade(rim,.83));
    for(const s of [-1,1]) R.box(x+s*w*.5,v-.089,.033,.231,a-.007,b+.012,rim);
    for(let i=1;i<n;i++) R.face(x+w*(i/n-.5),v+.01,.024,a,b,rim);
    const bars=kind==='horizontal'?11:kind==='vertical'?1:4;
    for(let i=1;i<=bars;i++) {
      const t=a+h*i/(bars+1);
      R.face(x,v+.025,w,t-.012,t+.012,rim);
    }
    if(kind==='fan') {
      const count=Math.max(1,Math.round(w/.87)), step=w/count;
      for(let i=0;i<count;i++) for(let j=-4;j<=4;j++) {
        const t=b-.37+.307*Math.sqrt(1-(j/4.4)**2);
        R.face(x+step*(i+.5-count/2+j*.109),v+.036,step*.107,t-.036,t,rim);
      }
    }
    if(kind==='diamond') {
      const count=Math.min(12,Math.ceil(w/.47)), step=w/count;
      for(let i=0;i<count;i++) for(let j=0;j<12;j++) {
        const t=a+j*h/12, k=Math.abs((j%6)-2.5)/6;
        for(const s of [-1,1])
          R.face(x+step*(i+.5-count/2+s*k),v+.041,step*.163,t,t+h*.079,rim);
      }
    }
  }

  function canopy(R,x,w,y,col,curve) {
    if(!curve) {
      R.box(x,.326,w,.593,y,y+.105,col);
      R.face(x,.632,w-.012,y+.008,y+.048,shade(col,.73));
      for(const s of [-1,1]) R.box(x+s*w*.427,.214,.035,.371,y-.166,y+.003,steel);
      return;
    }
    for(let j=0;j<8;j++) {
      const t=y+.122-.235*(j/7)**2;
      R.box(x,.089+.08*j,w-.003*j,.079,t,t+.071,col);
      for(const s of [-1,1]) R.face(x+s*w*.421,.132+.08*j,.034,t-.013,t+.076,steel);
    }
  }

  // 外層另畫固定店門和招牌。補件只用淨高內的空間，展示位置另依該店門向指定。
  function display(x,w,h,o) {
    if(o.hood) canopy(G,x,w-.065,h-.148,rgb(o.hood),false);
    if(!o.goods) return;
    const shelf=Math.min(w*.42,1.77),u=x+w*(o.at?? .185);
    const light=rgb(0xffe1a2);
    G.box(u,.483,shelf,.24,h*.257,h*.305,wood);
    G.box(u,.499,shelf+.043,.265,h*.305,h*.334,steel);
    for(const s of [-1,1]) G.box(u+s*shelf*.463,.448,.033,.044,h*.332,h*.789,grey);
    G.box(u,.478,shelf+.034,.212,h*.782,h*.815,ink);
    G.face(u,.593,shelf*.95,h*.781,h*.801,light);
    const bottles=o.goods==='bottles', n=bottles?6:3, b=shelf/n;
    for(let i=0;i<n;i++) {
      const t=u+b*(i+.5-n/2),z=h*.334,c=[red,jade,brass,wood,white,grey][i];
      if(bottles) {
        const end=z+.196+(i%3)*.043;
        G.box(t,.512,b*.5,.121,z,end,c);
        G.face(t,.582,b*.48,z+.048,z+.152,white);
        G.box(t,.513,b*.26,.08,end-.003,end+.063,c);
        G.face(t,.558,b*.298,end+.054,end+.079,ink);
      } else {
        G.box(t,.516,b*.865,.171,z,z+.072,white);
        G.face(t,.605,b*.707,z+.054,z+.087,grey);
        for(let j=-1;j<=1;j++)
          G.box(t+j*b*.203,.512,b*.19,.12,z+.068,z+.127+.022*(j+1),[brass,wood,leaf][j+1]);
      }
    }
  }

  // 鐵皮棚由後向前下降。鏽色壓邊與長短不一的青苔沿浪板前緣排列。
  function tin(x,w,h,screen) {
    const roof=rgb(screen?0x9c4336:0x758275), z=h*.759;
    const n=Math.ceil(w/.183);
    for(let j=0;j<7;j++) {
      const a=z-.038*j;
      G.box(x,.092+j*.109,w-.098-j*.004,.108,a,a+.071,shade(roof,1-j*.023));
    }
    G.face(x,.806,w-.103,z-.262,z-.188,shade(roof,.659));
    for(let j=0;j<n;j++) {
      const u=x+w*((j+.5)/n-.5);
      const m=.028+.093*(.5+.5*Math.cos(j*4.319));
      G.face(u,.812,.049,z-.218-m,z-.174,screen?rgb(0xb86651):j%3?rgb(0x556446):leaf);
    }
    if(screen) {
      G.face(x,.062,w-.05,.023,h*.174,rgb(0x847e6e));
      for(let j=0;j<29;j++) {
        const u=x+w*((j+.5)/29-.5), a=h*(.05+.087*Math.sin(j*1.42)**2);
        G.face(u,.069,w*.028,.031,a,j%3?rgb(0x696758):rgb(0x767566));
      }
      G.face(x,.413,w-.16,h*.165,z-.084,ink);
      for(let j=1;j<n;j++) G.face(x+(w-.16)*(j/n-.5),.424,.019,h*.166,z-.086,grey);
      for(let j=0;j<12;j++) {
        const a=h*(.175+.043*j);
        G.face(x,.433,w-.16,a,a+.013,grey);
      }
      for(const s of [-1,1]) G.box(x+s*(w/2-.113),.429,.045,.066,h*.162,z-.083,ink);
    } else {
      for(const r of [-2,-1,0,1]) planter(G,x+w*(r*.091+.035),.426,.056,Math.min(.691,w*.082),r%2===0);
    }
  }

  // 牆角照明、電纜與小線圈，線高隨首層淨高調整。
  function cable(R,x,w,y,loops) {
    const n=17;
    for(let j=0;j<n;j++) {
      const t=y-.104*Math.sin(Math.PI*j/(n-1));
      R.face(x+w*((j+.5)/n-.5),.173,w/n,t,t+.027,ink);
    }
    if(loops) for(const side of [-1,1]) {
      const t=x+side*w*.422;
      R.box(t,.167,.266,.253,y-.185,y-.085,grey);
      R.face(t,.303,.231,y-.181,y-.134,rgb(0xf8e5bf));
      for(let i=0;i<16;i++) {
        const u=t-side*.299+.114*Math.cos(i*Math.PI/8),a=y-.149+.118*Math.sin(i*Math.PI/8);
        R.face(u,.232,.036,a,a+.037,ink);
      }
    }
  }
  function mapWall(x,w,h) {
    const u=x+w*.32, a=h*.299, b=h*.618;
    G.box(u,.085,1.31,.114,a,b,white);
    G.face(u,.151,1.227,a+.06,b-.06,rgb(0x869990));
    for(let j=0;j<3;j++) for(let k=0;k<2;k++) {
      const t=a+.09+k*(b-a)*.419;
      G.face(u+(j-1)*.391,.162,.335,t,t+(b-a)*.35,(j+k)%2?steel:jade);
    }
    G.box(u+.846,.223,.075,.082,.023,h*.865,grey);
    G.box(u+.714,.237,.343,.219,h*.829,h*.874,steel);
    G.face(u+.714,.352,.257,h*.834,h*.852,white);
    G.face(x,.043,.423,h*.443,h*.565,white);
    for(let k=0;k<3;k++) G.face(x,.053,.376,h*(.46+k*.034),h*(.481+k*.034),red);
    for(const j of [-1,1]) ac(G,x-w*.193+j*.514,.097,h*.677,.832);
    const r=x-w*.386;
    G.box(r,.227,w*.201,.407,.023,h*.252,rgb(0x9b5943));
    for(let j=1;j<7;j++) G.face(r,.444,w*.2,h*j*.035,h*j*.035+.014,rgb(0xc3967a));
    canopy(G,r,w*.204,h*.627,rgb(0x6b7e86),false);
    for(const j of [-2,0,1]) G.face(r+w*j*.035,.644,.16,h*.627,h*.627+.071,wood);
  }
  // 巷邊植栽。深色葉叢疊上嫩葉，枝條從盆緣長出。
  function foliage(u,b,h,v) {
    const n=Math.ceil(b/.105);
    for(let j=0;j<n;j++) {
      const t=u+b*((j+.5)/n-.5),k=b/n,z=.22+h*(.57+.43*Math.cos(j*2.73)**2);
      G.face(t,v,k,.183,z,rgb(j%3?0x28583d:0x416d39));
      G.face(t+k*.104,v+.012,k*.67,.21,z-.073,j%2?leaf:jade);
      G.face(t-k*.163,v+.019,k*.51,z-.105,z-.013,rgb(j%2?0x92ad52:0x518647));
    }
  }
  // 332 右翼貼近行人路線，首層收平。外機留在右端路線較寬的位置。
  function awning(x,w,h) {
    const y=h*.824;
    for(const s of [-1,1]) {
      const u=x+w*.395*s;
      if(s>0) G.box(u,.037,w*.21-.034,.026,.018,h-.012,rgb(spec.wall));
      const shallow={face:(a,v,...q)=>G.face(a,.052+v*.21,...q),
        box:(a,v,b,d,...q)=>G.box(a,.052+v*.21,b,d*.21,...q)};
      for(const j of [-1,1])ac(shallow,u+j*.574,0,.226,.827);
    }
    for(let j=0;j<7;j++) {
      const t=y-.036*j;
      G.box(x,.097+j*.12,w-.04-.003*j,.119,t,t+.073,shade(steel,1-.049*j));
    }
    const count=Math.round(w/.208);
    for(let i=0;i<count;i++)
      G.face(x+w*((i+.5)/count-.5),.869,.061,y-.236,y-.151,steel);
    const tones=[rgb(0xd47b38),rgb(0x356842),rgb(0x865139),rgb(0x568345)];
    for(let j=0;j<8;j++) {
      const u=x+w*(3.5-j)/8,b=w/8;
      if(j===3||j===4) {
        unit(G,u,b,0,h,'gate',{head:.711,rim:0x4a524c},true);
        for(const s of [-1,1]) planter(G,u+s*b*.37,.139,.031,b*.207,false);
      } else {
        // 兩端留出外機和轉角，橫條隨布摺逐階向下、向外展開。
        if(j>0&&j<7) {
          G.face(u,.064,b-.068,.018,y-.192,rgb(0x272d2a));
          for(let k=-9;k<=9;k++) G.face(u+k*b*.049,.075,.028,.034,y-.204,grey);
          for(const k of [-1,1])G.face(u+k*.087,.089,.034,.84,1.19,steel);
        }
        const rows=[9,8,7,0,0,6,5,4][j],step=Math.min(.139,(y-.218-(j>=5?2.12:1.19))/rows);
        for(let i=0;i<rows;i++) {
          const z=y-.208-i*step,v=.125+i*.011;
          const col=j===6?rgb(0x76536d):j===7?jade:tones[(i+j)%4];
          G.box(u,v,b-.026,.018,z-step,z,shade(col,i%2?.945:1));
          G.face(u,v+.013,b-.034,z-step,z-step+.014,shade(col,.68));
        }
        G.box(u,.136,b-.012,.084,y-.226,y-.176,j===7?jade:grey);
      }
    }
    for(const j of [0,1,2,3,4]) {
      const u=w*(.641+j*.026),b=w*.023;
      planter(G,u,.201,.03,b,false);
      foliage(u,b,[.43,.86,.57,.99,.68][j],.247);
    }
  }
  function entry(x,w,h,o) {
    // 338 左戶的左端貼著轉角走道。欄門縮至步道內側，踏階以窄淺石鼻收邊。
    const l=o.pot?w-.053:w*.723, n=Math.ceil(l/.156);
    G.face(l/2+.024,.034,l-.038,.016,h*.753,ink);
    for(let j=0;j<n;j++) {
      const u=l*((j+.5)/n);
      if(Math.abs(u-x)>1) G.face(u,.046,.043,.052,h*.747,grey);
    }
    for(let j=0;j<3;j++) G.box(x,.152-.044*j,2.19-.027*j,.043,.012,.12+.114*j,steel);
    glazing(G,x,.061,1.93,.36,h*.739,silver,ink,2,true);
    for(let j=0;j<5;j++) G.face(x,.103,1.88,.48+.16*j,.506+.16*j,steel);
    if(o.pot) for(let j=0;j<3;j++) {
      const t=x-1.363-.647*j;
      planter(G,t,.143,.034,.589,false);
      foliage(t,.543,[.39,.78,.51][j],.176);
    }
    canopy(G,x,w-.079,h*.813,rgb(o.hood),true);
  }
  function garden(x,w,h) {
    const b=w*.319;
    for(const s of [-1,1]) {
      const u=x+s*w*.332;
      G.box(u,.209,b,.355,.018,h*.263,rgb(0x877e72));
      for(let j=0;j<3;j++) for(let i=0;i<4;i++) {
        const t=.025+j*h*.084;
        G.face(u+b*(i-1.5)/4,.399,b*.24,t,t+h*.079,shade(rgb(0xa29580),.84+.05*((i+3*j)%5)));
      }
      for(let i=-5;i<=5;i++) G.box(u+i*b*.089,.199,.048,.05,h*.262,h*.612,wood);
      G.box(u,.207,b,.083,h*.611,h*.634,wood);
      planter(G,u,.481,.037,b*.787,true);
    }
    unit(G,x,w*.339,0,h,'gate',{head:.693,rim:0x898f8b},true);
    canopy(G,x,w-.064,h*.762,silver,false);
  }
  // 灰藍弧面用不等深的窄玻璃片銜接。上端未辨識者只保留雙窗和柱框。
  function tower(R,x,w,y,h,o) {
    const col=rgb(0x718991), rim=rgb(o.rim??0x343c41), glass=rgb(o.glass??0x384950);
    const a=y+.26*h,b=y+.804*h;
    R.box(x,.09,w-.026,.139,y+.01,y+.221*h,steel);
    R.face(x,.169,w-.055,y+.057*h,y+.113*h,white);
    R.box(x,.112,w-.038,.148,b+.038,y+h-.018,steel);
    for(const j of [-.46,-.21,.147,.468]) R.box(x+j*w,.154,w*.057,.183,y+.007,y+h-.005,col);
    for(let j=-3;j<=3;j++) {
      const v=.21+.176*Math.sqrt(1-(j/3.29)**2),u=x+w*(.31+j*.034);
      R.box(u,v/2+.015,w*.0339,v-.017,a-.035,b+.033,silver);
      R.face(u,v+.018,w*.031,a,b,shade(rgb(0x346c78),1-j*.067));
      R.face(u,v+.027,w*.031,a+h*.389,b-.009,shade(rgb(0x609092),1-j*.052));
    }
    for(const j of [-.335,-.031]) {
      const u=x+w*j;
      glazing(R,u,.101,w*.182,a,b,rim,glass,2);
      if(o.grill)cage(R,u,.424,w*.189,a+.044,b-.048,silver,o.grill);
    }
    if(!o.unknown) for(const j of [.339,.558]) ac(R,x-w*.184,.135,y+h*j,Math.min(.572,w*.104),o.old);
    if(o.hood)canopy(R,x-.15*w,w*.652,b+.173,rgb(o.hood),false);
  }
  function unit(R,x,w,y,h,kind,o,ground) {
    const wall=rgb(o.wall??spec.wall), rim=rgb(o.rim??spec.rim??0xb7b7a9);
    const glass=rgb(o.glass??spec.glass??0x41555d), trimColor=rgb(o.band??spec.band??0x867c6e);
    const H=ground?gh-1.11:h;
    if(kind==='entry')return entry(x,w,h,o);
    if(kind==='awning')return awning(x,w,h);
    if(kind==='garden')return garden(x,w,h);
    if(kind==='tower')return tower(R,x,w,y,h,o);
    if(kind==='hedge') {
      const n=Math.ceil(w/1.12);
      R.box(x,.225,w-.086,.388,.024,.329,o.stone?steel:wood);
      for(let j=0;j<n;j++) planter(R,x+(w-.12)*((j+.5)/n-.5),.334,.331,(w-.12)/n-.045,false);
      if(o.roof) canopy(R,x,w-.06,h*.741,rgb(o.roof),false);
      return;
    }
    if(kind==='wing') {
      R.box(x,.353,w-.034,.642,y+.009,y+h-.012,wall);
      if(o.patches) for(const j of [-1,1]) {
        const a=y+h*(j===1?.063:.483);
        R.face(x+w*.106*j*(o.reverse?1:-1),.684,w*(j===1?.298:.146),a,a+h*.398,white);
      }
      return;
    }
    if(kind==='mapWall') return mapWall(x,w,h);
    if(kind==='boards') {
      for(let j=0;j<4;j++) for(let i=0;i<6;i++) {
        const b=w/6,a=h*(.021+.181*j);
        R.face(x+b*(i-2.5),.083,b-.016,a,a+h*.176,((i+j)%3?[155,118,68]:[205,167,84]));
      }
      canopy(R,x,w-.04,h*.753,wood,false);
      return;
    }
    if(o.patch) for(const [u,a,b,t,c] of o.patch)
      R.face(x+w*(.5-u),.041,w*b,y+h*a,y+h*(a+t),rgb(c));
    if(o.cap) R.box(x,.137,w-.032,.213,y+h-.159,y+h-.048,steel);
    if(o.wire) cable(R,x,w-.042,y+h-.274,false);
    if(o.stored) for(let i=0;i<3;i++) {
      const t=x+w*(.15-i*.068);
      R.box(t,.227,w*.066,.193,y+h*.271+.067,y+h*.271+.344+i*.078,[wood,steel,brass][i]);
    }
    if(kind==='screen'||kind==='moss') return tin(x,w,h,kind==='screen');
    if(kind==='acRack'||kind==='machine') {
      const b=Math.min(.813,w*.675),z=y+h*.32;
      ac(R,x,.073,z,b);
      if(o.bars) for(let i=-3;i<=3;i++)
        R.face(x+i*w*.121,.058,.03,y+.013,y+h-.014,steel);
      if(kind==='acRack') {
        const green=o.bare?steel:rgb(0x47795d),span=w*.864,head=z+.78;
        cage(R,x,.512,span,z-.067,head,green,'horizontal');
        R.box(x,.314,span+.093,.589,head+.041,head+.144,green);
        R.face(x,.618,span+.058,head+.052,head+.086,shade(green,1.34));
      }
      return;
    }
    if(kind==='shop') {display(x,w,H,o);return;}
    const door=kind==='door', gate=kind==='gate', stair=kind==='stair', open=kind==='balcony';
    const d=o.v??(kind==='bay'? .269:.069), span=w*(o.span??(stair? .49:.881));
    const lo=y+h*(o.sill??(door? .035:open? .135:o.ac? .324:stair? .365:.271));
    const hi=y+h*(o.head??(stair? .716:.832));
    if(o.wall!=null || o.brick) R.face(x,.027,w-.012,y+.009,y+h-.011,wall);
    if(o.brick) {
      const n=Math.min(22,Math.floor(h/.145));
      for(let j=1;j<n;j++) {
        const z=y+h*j/n;
        R.face(x,.034,w-.018,z,z+.012,shade(wall,.807));
      }
    }
    if((o.band||spec.band)&&!ground&&!open) R.box(x,.072,w-.028,.098,y+.028,y+h*.102,trimColor);
    if(o.pipe) {
      const t=x+w*(o.pipe==='left'? .459:-.459);
      R.box(t,.185,.084,.099,y+.004,y+h-.003,o.pale?white:steel);
      for(const u of [.226,.819]) R.box(t,.19,.113,.131,y+h*u,y+h*u+.041,grey);
    }
    if(kind==='shutter') {
      const b=w*.913, bottom=y+h*(o.lift?? .014);
      R.face(x,.058,w*.932,y+.022,hi,ink);
      R.face(x,.083,b,bottom,hi,rim);
      const n=Math.min(24,Math.floor((hi-bottom)/.11));
      for(let j=1;j<n;j++) {
        const a=bottom+(hi-bottom)*j/n;
        R.face(x,.092,b-.011,a,a+.019,shade(rim,.631));
      }
      R.box(x,.106,b+.042,.105,hi-.006,hi+.134,trimColor);
      for(const s of [-1,1]) R.face(x+s*b*.491,.136,.049,y+.013,hi,grey);
    } else if(gate) {
      R.face(x,.058,w*.902,y+.017,hi,ink);
      const n=Math.ceil(w/.133);
      for(let j=0;j<n;j++) R.face(x+w*.884*((j+.5)/n-.5),.089,w*.47/n,y+.046,hi-.03,rim);
      for(let j=1;j<4;j++) R.face(x,.103,w*.9,y+h*j*.197,y+h*j*.197+.055,steel);
      R.box(x,.122,.062,.055,y+.025,hi,grey);
      R.face(x+.072,.158,.042,y+h*.303,y+h*.402,brass);
    } else if(kind!=='plain') {
      if(d>.09) R.box(x,(d+.034)/2,span+.089,d-.03,lo-.075,hi+.067,wall);
      glazing(R,x,d,span,lo,hi,rim,glass,o.n??Math.max(2,Math.min(12,Math.round(span/.824))),door);
      if(o.grill) cage(R,x,d+.298,span+.013,lo+.047,hi-.039,rgb(o.iron??0xb6b9b4),o.grill);
      if(o.blinds) for(let i=0;i<13;i++) {
        const t=lo+.052+i*(hi-lo-.114)/13;
        R.face(x+span*.273,d+.091,span*.422,t,t+.052,white);
      }
      if(o.frame) {
        for(let i=-5;i<=5;i++)R.box(x+w*i*.085,.224,.034,.395,hi+.031,y+h-.037,grey);
        R.box(x,.424,w*.872,.049,y+h-.101,y+h-.053,steel);
      }
      if(o.archway||o.archedMesh) {
        const col=o.archway?wall:rgb(o.iron),v=o.archway?.615:.437;
        for(let j=-14;j<=14;j++) {
          const z=hi-.431+.492*Math.sqrt(1-(j/14.5)**2);
          R.face(x+j*span/29,v,span/29,z,o.archway?y+h-.014:z+.072,col);
        }
      }
      if(o.panel) R.face(x,d+.042,span-.061,lo+.032,lo+(hi-lo)*.294,trimColor);
      if(door&&o.red) for(const s of [-1,1])
        R.face(x+s*span*.424,d+.067,.088,y+h*.328,y+h*.58,red);
    }
    if(open) {
      const front=o.front?? .594;
      R.box(x,front/2+.016,w-.042,front,y+.018,y+h*.094,trimColor);
      for(const s of [-1,1]) R.box(x+s*(w/2-.082),front/2+.012,.113,front-.018,y+h*.091,y+h-.033,wall);
      const rail=y+h*.415;
      R.box(x,front-.031,w-.143,.099,y+h*.078,y+h*.222,wall);
      R.box(x,front,w-.14,.068,rail,rail+.057,rim);
      const count=Math.min(41,Math.ceil((w-.2)/.148));
      if(o.blue) R.face(x,front-.012,w-.2,y+h*.216,rail,glass);
      for(let j=1;j<count;j++) if(!o.blue||j%4===0)
        R.face(x+(w-.163)*(j/count-.5),front+.021,.032,y+h*.208,rail+.008,rim);
      if(o.half) {
        const t=x+w*.207,b=w*.411;
        cage(R,t,front-.064,b,rail+.076,hi-.029,steel,'grid');
        R.box(x,front-.128,w-.182,.31,hi+.068,hi+.143,steel);
      }
      if(o.smallAC)ac(R,x-w*.281,.287,rail+.083,.546);
      if(o.dry) {
        R.box(x,front-.164,w-.128,.032,y+h*.752,y+h*.765,steel);
        for(let j=-1;j<=1;j++) {
          const u=x+w*.207*j, a=y+h*(.477+.05*j);
          R.face(u,front-.135,w*.155,a,y+h*.759,[steel,red,white][j+1]);
          R.face(u,front-.128,w*.151,a+.075,a+.093,grey);
        }
      }
    }
    if(o.hood) canopy(R,x,w-.092,hi+.155,rgb(o.hood),o.arch);
    for(const t of o.ac||[]) {
      const b=Math.min(.814,w*.354,h*.274);
      ac(R,x+w*(.5-t),.079,y+.108,b);
    }
    if(o.pot!=null) {
      const b=Math.min(w*.337,1.094),v=open? .471:o.grill?d+.17:.286;
      const t=x+w*(.5-o.pot), z=ground? .034:open?y+h*.223:o.grill?lo+.05:lo-.017;
      if(!ground&&!open&&!o.grill) R.box(t,.194,b+.044,.343,z-.082,z+.004,trimColor);
      if(open)R.box(t,.478,b+.042,.249,z-.046,z+.003,steel);
      planter(R,t,v,z,b,o.flowers);
    }
  }

  function smallLamp(u) {
    G.box(u,.107,.257,.148,gh*.68,gh*.73,grey);
    G.face(u,.188,.215,gh*.686,gh*.716,rgb(0xefe6ca));
    G.box(u,.137,.284,.172,gh*.726,gh*.741,steel);
  }
  if(trim==='c91F328x10') {
    const w=G.L*.564,x=G.L*.646;
    G.box(x,.211,w,.351,.018,.478,rgb(0xcabaad));
    for(let j=0;j<4;j++) {
      const n=Math.ceil(w/.32)+j%2, pitch=w/n;
      for(let i=0;i<n;i++) {
        const u=x+pitch*(i+.5-n/2),y=.026+j*.112;
        G.face(u,.394,pitch-.014,y,y+.098,j===3||!(i%6)?white:rgb((i+j)%3?0xa75542:0x91493e));
      }
    }
    G.box(x,.214,w+.032,.388,.469,.527,white);
    const n=Math.ceil(w/.18);
    for(let j=0;j<n;j++) {
      const u=x+w*((j+.5)/n-.5),a=.91+.46*Math.sin(j*.212)**2+.084*Math.cos(j*2.5);
      G.face(u,.196,w/n,.518,a,j%2?jade:rgb(0x37523c));
      G.face(u,.276,w*.988/n,.526,a-.144,j%3?rgb(0x56703e):leaf);
      G.face(u,.319,w*.736/n,.533,a-.257,j%4?jade:leaf);
    }
    smallLamp(G.L*.337);
  }
  if(trim==='c91F4436x1') {
    const w=G.L*.86;
    for(let i=0;i<25;i++) {
      const u=G.L/2+w*((i+.5)/25-.5),h=.54+.176*Math.sin(i*1.36)**2;
      G.face(u,.396,w/25,.025,h,jade);
      G.face(u,.448,w*.038,.036,h-.063,i%3?leaf:rgb(0x4a6a38));
    }
  }
  if(trim==='c91F2986x0')smallLamp(G.L*.376);
  if(spec.fittings)spec.fittings(G,gh);
  if(trim==='c91F2984x0') cable(G,G.L/2,G.L-.043,gh-.192,true);
  for(let level=1;level<=bf;level++) {
    const ground=level===1, R=ground?G:F, y=ground?0:gh+(level-2)*dy, h=ground?gh:dy;
    const bays=ground?spec.ground:spec.floors?.[level]??spec.upper;
    if(!bays||h<1) continue;
    R.face(R.L/2,.017,R.L,y+(ground? .012:0),y+h,rgb(ground?spec.base??spec.wall:spec.wall));
    const total=bays.reduce((n,b)=>n+b[0],0);
    let left=R.L;
    for(const [weight,kind,opts={}] of bays) {
      const width=R.L*weight/total;
      unit(R,left-width/2,width,y,h,kind,opts,ground);
      left-=width;
    }
  }
}

// 江南街71巷65弄。由 nhLaneC91.rows 展開；每層依街上看過去的左右順序配置。
function nhLaneA92Plans() {
  const white=0xe8e8df,iron=0x343c40,green=0x45775f,gold=0xb79a60,yellow=0xe3bd60;
  const blank=[1,'plain'],win=(o={},w=1)=>[w,'window',o],pane=(grill,colour,o={},w=1)=>win({grill,iron:colour,...o},w);
  const silver=(o,w)=>pane('horizontal',0xc5c9c7,o,w), arch=(o,w)=>pane('fan',white,o,w);
  const dark=(o,w)=>pane('grid',iron,{glass:0x344347,...o},w);
  const old=(o,w)=>pane('horizontal',0x785a4c,{rim:0x887467,...o},w);
  const balcony=(o,w=1)=>[w,'balcony',o];
  // 特殊首層配件。x 從畫面左緣量起，深度為外緣。店格主牌預留 gh-1.04 以上。
  function fit(draw) {
    return (G,gh)=>{
      const L=G.L;
      function p(x,w,b,t,c,v,d=0) {
        const col=[c>>16&255,c>>8&255,c&255];
        if(d) G.box(L-x,v-d/2,w,d,b,t,col);
        else G.face(L-x,v,w,b,t,col);
      }
      draw(p,L,gh);
    };
  }
  function shrubs(p,x,w,h,v,red=false) {
    const n=Math.ceil(w/.155);
    for(let i=0;i<n;i++) {
      const u=x+w*((i+.5)/n-.5),y=h*(.56+.41*Math.sin(3.92*i+.71)**2);
      p(u,w/n,.04,y,red?0x773f35:0x33543b,v);
      p(u,w/n*.92,y*.51,y+.081,red?0xaa523f:0x567849,v+.018);
      if(i%2) p(u,.076,y*.8,y+.135,red?0xbe7454:0x84a055,v+.036);
    }
  }
  function ribs(p,x,w,y,t,v,c) {
    const n=Math.ceil(w/.124);
    for(let i=0;i<n;i++)p(x+w*((i+.5)/n-.5),.021,y,t,c,v);
  }
  function dry(p,L,h) {
    p(L/2,L,.01,.626,0x878883,.031);
    ribs(p,L*.25,L*.49,.631,h-.46,.034,0xc9c1ac);
    // 右側捲門邊的小藍白直招，主招店名交由固定店格貼圖。
    p(L-.19,.272,.892,2.427,0x244d88,.522,.379);
    p(L-.19,.207,.943,2.39,white,.533);
    for(let i=0;i<4;i++) p(L-.19,.125,1.047+i*.332,1.217+i*.332,0x29588c,.541);
    p(L*.25,L*.5,h-.374,h-.311,green,.236,.196);
  }
  function ruin(p,L,h) {
    // 舊磚灰泥逐塊缺角，牆脊沿山牆中線抬高。
    for(let i=0;i<35;i++) {
      const x=L*(i+.5)/35,t=h-.113-.865*Math.abs(i-17)/17-.064*(i%3);
      p(x,L/35,.014,t,[0xa09682,0x988e7d,0x9c9487,0x948a79][i%4],.064);
      p(x,L/35,t-.114,t,0x72695d,.113);
      for(let j=0;j<3;j++) {
        const b=.2+((i*11+j*17)%21)*.104;
        p(x,L*.022,b,b+.096,0x867d71,.076);
      }
    }
    for(const [u,y,n] of [[.151,.62,6],[.692,1.342,4],[.34,2.321,3]]) {
      for(let i=0;i<n;i++)for(let j=0;j<n-i;j++) {
        const x=L*u+.288*j+(i%2)*.135,b=y+i*.133;
        p(x,.274,b,b+.118,[0x985339,0xb66949,0x8c4b3d][(i+j)%3],.098);
      }
    }
    for(const [b,w,t] of [[2.352,1.147,2.843],[1.546,.273,1.813]]) {
      p(L*.5,w+.138,b-.061,t+.068,0xb5a995,.161,.088);
      p(L*.5,w,b,t,0x36322e,.174);
      p(L*.5,w-.061,b+.073,t,0x1f2424,.183);
    }
    for(let i=0;i<6;i++)p(.163+(L-.326)*i/5,.084,.012,1.014,0x849338,.742,.089);
    for(const b of [.463,.911]){
      p(L*.5,L-.17,b,b+.079,0xb7bc47,.812,.069);
      p(L*.5,L-.192,b+.049,b+.07,0xd6d775,.818);
    }
  }
  function trellis(p,L) {
    for(const u of [.077,.924])p(L*u,.053,.019,2.942,0x605642,.552,.051);
    p(L*.5,L*.944,2.814,2.897,0x456239,.583,.48);
    for(let i=0;i<27;i++) {
      const x=L*(.063+.033*i),y=2.788-.331*Math.sin(i*1.45)**2;
      p(x,L*.032,y,2.963,i%2?0x415f37:0x709455,.603);
      p(x,.072,y-.119,y+.107,0x527944,.622);
    }
  }
  function court(p,L) {
    // 左側草傘逐圈收頂，碎石地、竹桌、垂布都在主牌下。
    const x=L*.283;
    p(x,L*.546,.009,.048,0x968b76,.944,.919);
    for(let i=0;i<39;i++) {
      const u=L*(.028+.51*((i*17)%41)/41),v=.227+.108*(i%7);
      p(u,.052+i%3*.019,.052,.081+i%4*.011,[0xc4b8a4,0x796d5d,0xa09891][i%3],v,.053);
    }
    p(x,.076,.084,2.473,0x886135,.535,.078);
    for(let i=0;i<9;i++) {
      const w=L*(.475-.048*i),b=1.842+i*.066,v=.941-.044*i;
      p(x,w,b,b+.065,[0x997040,0xb18c4d,0xc8a565][i%3],v,.872-.087*i);
      const n=Math.ceil(w/.093);
      for(let j=0;j<n;j++) {
        const y=b-.023-((i*5+j*3)%7)*(i?.006:.019);
        p(x+w*((j+.5)/n-.5),w*.843/n,y,b+.049,[0xd7bc7b,0xb68d53,0xe1bf7b,0x987344][(j+2*i)%4],v+.012);
      }
    }
    for(const s of [-1,1])p(x+s*.54,.058,.079,.63,0xa27743,.797,.283);
    for(let j=0;j<7;j++)p(x,1.37,.631,.697,j%2?0xcea965:0xbc904d,.904-.071*j,.067);
    for(let j=0;j<3;j++) {
      const u=x-.407+j*.388;
      p(u,.185,.701,.803,white,.829,.149);
      p(u,.219,.804,.83,0xf3dfb8,.842,.175);
    }
    const u=L*.587;
    p(u,.031,.086,2.344,iron,.39,.036);
    p(u+.192,.425,2.252,2.291,iron,.416,.046);
    p(u+.19,.338,.735,2.251,0xfff7e5,.445);
    for(const y of [.757,2.179])p(u+.19,.327,y,y+.044,0x83263d,.458);
    // 布旗「荳花店」用三組九列短筆畫，橫向相鄰色塊合併。
    const glyphs=[[68,511,68,254,130,254,68,40,511],
      [68,511,68,72,74,204,328,73,71],[16,255,136,191,136,190,162,162,318]];
    glyphs.forEach((rows,k)=>rows.forEach((mask,j)=>{
      for(let i=0;i<9;) {
        if(!(mask&(256>>i))){i++;continue;}
        const a=i++;
        while(i<9 && mask&(256>>i))i++;
        const t=2.112-k*.449-j*.034;
        p(u+.19+((a+i)/2-4.5)*.031,(i-a)*.031,t-.034,t,0x84253d,.467);
      }
    }));
    p(L*.819,L*.326,2.244,2.371,white,.609,.557);
  }
  function shop(p,L,h) {
    const w=L/3;
    // 中央門框與右側玻璃便利店，外格三道橘綠紅腰帶延伸至樓梯旁。
    for(let i=0;i<3;i++)p(L*.795,L*.401,2.245+i*.088,2.329+i*.088,[0xc64133,0x288258,0xe88530][i],.332);
    for(let j=0;j<2;j++) {
      const x=L*(.139+.151*j);
      for(const s of [-1,1])p(x+s*.637,.066,.033,.707,0x545453,.721,.184);
      p(x,1.589,.713,.795,0xb39771,.793,.575);
      for(const s of [-1,1])p(x+s*.932,.36,.04,.464,0x884036,.705,.301);
    }
    p(w*.595,w*1.093,2.473,3.101,0xa53230,.32,.054);
    for(let j=0;j<2;j++)p(w*.595,w*1.069,2.51+j*.519,2.534+j*.519,0xeec786,.331);
    for(let j=0;j<2;j++)for(let k=0;k<3;k++){
      const u=L*(.621+.303*j),b=.321+.405*k;
      p(u,1.422,b,b+.057,white,.308,.154);
      for(let i=0;i<7;i++) p(u+(i-3)*.189,.154,b+.062,b+.271+(i%2)*.064,
        [0xcca954,0x8da34c,0xebe4d1,0xbe6441][(i+k+j)%4],.289);
    }
  }
  function bike(p,L) {
    shrubs(p,L*.189,L*.312,.921,.544);
    const x=L*.708;
    for(const s of [-1,1])for(let j=-3;j<=3;j++) {
      const y=.257+j*.062;
      p(x+.506*s,.125*Math.sqrt(14-j*j),y-.031,y+.031,0x262a2b,.665);
      if(Math.abs(j)<2)p(x+.506*s,.188,y-.031,y+.031,0x929593,.679);
    }
    p(x,.971,.351,.443,iron,.727,.219);
    p(x-.383,.491,.416,.748,0x585e65,.79,.31);
    p(x-.317,.602,.74,.842,0x242628,.813,.287);
    p(x+.453,.229,.428,.972,0x525b60,.776,.236);
    p(x+.452,.297,.977,1.103,iron,.733,.166);
    p(x+.538,.097,.995,1.07,white,.763);
  }
  const wing=[19,'stair',{grill:'vertical',iron:0x9a9d99,span:.675,ac:[.5],n:1}];
  const corner=(a,b)=>[a,b,wing];
  const sides=(middle,k)=>[[20,'wing',{patches:k===4}],[60,...middle.slice(1)],[20,'wing',{reverse:true,patches:k===3}]];
  const gable=i=>Array.from({length:12},(_,j)=>{
    const x=(j+.5)/12;
    return [x,.957-.073*Math.abs(i+x-1.5),.083,.025,green];
  });
  const steps=(left,right)=>[[43,...left.slice(1)],[14,'window',{rim:gold,glass:0x566268,sill:.051,head:.97,span:.811,n:3}],[43,...right.slice(1)]];
  return {
    a92F1446x1:{wall:0xe4ded0,band:0x955640,rim:0x755344,
      ground:[[26,'plain'],[14,'door',{rim:0x436986,glass:0x254875,n:1}],[11,'plain'],
        [45,'shutter',{rim:0x234673,head:.634}],[4,'plain']],
      floors:{2:[win({n:3,sill:.312,head:.704,patch:gable(0)}),win({n:3,hood:green,head:.7,patch:gable(1)}),win({n:3,hood:green,head:.702,patch:gable(2)})]},
      fittings:fit(dry)},
    // a2 與 a3 僅能確認端部黑格，樹後留原本同棟米色牆。
    a92F2976x1:{wall:0xd4c6a9,ground:[blank],upper:[blank],
      floors:{2:[dark({sill:.34,n:3},31),[69,'plain']],3:[dark({n:3},31),[69,'plain']]},
      fittings:fit((p,L)=>shrubs(p,L*.237,L*.443,2.94,.537))},
    a92F3251x0:{wall:0xd6c7a4,ground:[[19,'plain'],[61,'door',{glass:0x242d29,rim:iron,head:.72}],[20,'plain']],
      fittings:fit(trellis),floors:{
        2:corner(balcony({dry:true,rim:white},41),dark({n:2},40)),
        3:corner(arch({n:4},44),dark({n:2},37)),
        4:corner([38,'plain'],silver({pot:.51,flowers:true,hood:yellow},43)),
        5:corner([38,'plain'],pane('grid',white,{hood:yellow},43)),
        6:corner([38,'plain'],balcony({pot:.52},43)),
        7:corner(silver({hood:green,arch:true,v:.14},41),silver({hood:green,v:.19},40))}},
    a92F1463x3:{wall:0x88705f,ground:[blank],fittings:fit(ruin)},
    a92F3249x0:{wall:0xd6c7a4,base:0x9c604c,
      ground:[silver({brick:true,rim:white},56),[32,'door',{glass:0x282a27,rim:iron}],[12,'plain',{brick:true}]],
      fittings:fit((p,L)=>shrubs(p,L*.268,L*.468,1.27,.651,true)),
      floors:{
        2:[pane('vertical',white,{ac:[.25],n:4},72),wing],
        3:[arch({n:4},72),wing],
        4:[silver({hood:green},72),wing],
        5:[pane('grid',white,{ac:[.73]},72),wing],
        6:[silver({v:.177},35),silver({v:.251},37),wing],
        7:[silver({hood:0x74a694,arch:true},72),wing]}},
    a92F3248x0:{wall:0xd5c6aa,ground:[[21,'plain'],silver({hood:green,n:4,head:.7},58),[21,'plain']],
      floors:{2:sides(pane('vertical',iron),2),3:sides(win({ac:[.213,.707],n:3}),3),
        4:sides(win({rim:0x888984,glass:0x626a69}),4),
        5:[[20,'wing'],arch({n:2},32),pane('grid',green,{n:2},28),[20,'wing',{reverse:true}]],
        6:sides(pane('grid',white,{glass:0x426884,hood:yellow}),6),
        7:sides(old({n:4}),7)}},
    // a62 左側寬鐵窗，右側為院落窄翼，與 3248 同為七層。
    a92F3247x0:{wall:0xd5c6aa,base:0xb3a998,
      ground:[[45,'plain',{brick:true}],[55,'hedge',{roof:0x868e8d,stone:true}]],
      fittings:fit((p,L)=>shrubs(p,L*.228,L*.391,1.08,.443)),
      floors:{
        2:[silver({n:3,ac:[.22,.75],sill:.357},57),pane('grid',0x929994,{span:.64,n:2,sill:.43,head:.742},43)],
        3:[silver({n:3},57),pane('vertical',0x919793,{span:.639,n:2,sill:.413,head:.72},43)],
        4:[silver({n:3},57),[43,'bay',{v:.219,grill:'grid',span:.72,n:2}]],
        5:[silver({n:3},57),arch({hood:yellow,n:2,span:.746},43)],
        6:[silver({n:3},57),dark({hood:yellow,n:2,span:.721},43)],
        7:[silver({n:3},57),win({hood:green,n:2,span:.687},43)]}},
    a92F4435x0:{wall:0xd5c6aa,base:0xe5e3dc,
      ground:[[26,'hedge',{stone:true}],[74,'plain',{brick:true}]],
      fittings:fit((p,L)=>{
        const x=L*.624,w=L*.594;
        p(x,w,.016,2.671,0x323937,.055);
        p(x,w+.135,2.675,2.829,white,.266,.216);
        for(const s of [-1,1])p(x+s*(w/2+.029),.057,.022,2.67,0xc8c7bb,.169,.117);
        p(x,w-.021,.024,.081,0x797972,.388,.334);
      }),
      floors:{
        2:[[53,'plain'],[47,'machine']],
        3:[[53,'plain'],pane('grid',0x757e7e,{span:.576,n:1,sill:.381,head:.695},47)],
        4:[[53,'plain'],silver({iron:white,span:.679,n:2},47)],
        5:[[53,'plain'],win({span:.643,n:2,hood:yellow,head:.736},47)],
        6:[[53,'plain'],win({span:.643,n:2,hood:yellow,head:.772},47)],
        7:[[53,'plain'],win({span:.643,n:2,hood:green},47)]}},
    // a64 只延續攤後的開放面，草傘和店招保留在 3246，不重畫。
    a92F3245x0:{wall:0xd6c8a4,base:0x3a403e,
      ground:[[13,'plain',{wall:0xcbbd9c}],[76,'plain'],[11,'plain',{wall:0xcbbd9c}]],
      fittings:fit((p,L)=>{
        p(L/2,L*.762,.012,.087,0x878378,.502,.466);
        for(const [u,s,c] of [[.19,.8,0x924f3c],[.293,1.16,0xaa7851],[.719,1.24,0x84513c],[.814,.72,0xb07257]]) {
          p(u*L,.302*s,.089,.09+.291*s,c,.637,.234*s);
          p(u*L,.36*s,.092+.291*s,.157+.291*s,0xbd936d,.656,.302*s);
          for(let i=-2;i<=2;i++) {
            const y=.161+.291*s;
            p(u*L+i*.071*s,.079*s,y,y+(.664-.146*Math.abs(i))*s,i%2?0x5e833f:0x3a5b35,.569+i*.018);
          }
        }
      }),upper:[blank],floors:{
        2:[pane('grid',0xb0b4ad,{n:5})],
        3:[win({glass:0x436b59,rim:0x84968c,n:5})],
        4:[win({glass:0x26363c,rim:iron,n:5})]}},
    // 已核 3246 的更新，保留既有米黃牆色，不重複計數。
    a92F3246x0:{wall:0xd6c8a4,base:0x484840,
      ground:[[64,'plain'],[36,'plain',{wall:0xe2ded2,brick:true}]],fittings:fit(court),
      floors:{2:[[4,'plain'],silver({n:5},6)],
        3:[win({glass:0x486d5e}),old({ac:[.72]})],
        4:[blank,silver({glass:0x3c5f4d,iron:white})],
        5:[pane('grid',white,{hood:yellow})],6:[pane('diamond',iron,{rim:iron})],7:[win({rim:0xc3c7c6,n:6})]}},
    a92F3244x0:{wall:0xd6c8aa,base:0x4f5553,ground:[[27,'hedge'],[51,'plain'],[22,'hedge']],
      floors:{2:[[1,'bay',{rim:white,grill:'grid',iron:white}]],3:[silver({hood:yellow,span:.682,head:.723})]},
      upper:[blank],fittings:fit((p,L)=>shrubs(p,L*.127,L*.217,2.631,.558))},
    a92F3243x0:{wall:0xd5c7ac,base:0x55544e,
      ground:[[18,'hedge'],[56,'plain'],[26,'hedge']],upper:[blank],
      fittings:fit((p,L)=>{
        const x=L*.457,w=L*.659;
        p(x,w,.008,2.561,0x303733,.053);
        for(const s of [-1,1])p(x+s*w*.464,.066,.018,2.631,0x8a918e,.67,.075);
        for(let j=0;j<5;j++)p(x,w+.066,2.72-j*.048,2.793-j*.048,0x737d77,.226+j*.151,.147);
        p(x,w+.077,2.417,2.552,0x535c57,.861,.048);
        shrubs(p,L*.864,L*.238,2.145,.571);
      }),floors:{
        5:[balcony({pot:.646,rim:0xb1aaa0})],
        6:[[39,'plain'],dark({n:2,span:.568,sill:.359,head:.728},61)],
        7:[[1,'bay',{rim:white,v:.317,n:5,span:.801}]]}},
    a92F3242x0:{wall:0xd5c7ac,base:0x855645,
      ground:[[19,'plain',{brick:true}],[35,'door',{rim:iron,glass:0x282b28,hood:0x86ab99,head:.71}],silver({brick:true},46)],
      fittings:fit(bike),floors:{
        2:[[53,'bay',{rim:white,ac:[.714]}],[47,'plain']],3:[old({n:4})],
        4:[balcony({rim:0xa6a8a2})],5:[blank,balcony({pot:.547})],
        6:[silver({}),win({glass:0x233039})],7:[dark({ac:[.312]}),win({glass:0x7f9faa})]}},
    a92F355x1:{wall:0xd8dad6,rim:white,
      ground:[win({sill:.054,head:.676,glass:0x484641,brick:true},43),
        [14,'door',{rim:gold,hood:gold,arch:true,head:.736}],[43,'door',{glass:0x35474d,n:6,head:.593}]],
      fittings:fit(shop),floors:{
        2:steps(win({blinds:true,brick:true}),old({n:8})),
        3:steps(pane('fan',0x855948,{brick:true}),win({hood:0x344147,head:.69})),
        4:steps(blank,arch({glass:0x426858,n:8})),
        5:steps(blank,[1,'bay',{rim:white,n:7}])}}
  };
}

// 75 弄。共用 nhLaneB91 的 makePlans，x 由街上所見的左側起算。
// 除註明推估的延伸段外，樹遮處無法辨認的窗型不補。
function nhLaneB92Plans() {
  const white=0xe7e9e2,silver=0xbac2c2,green=0x487860,mint=0x96b8a5;
  const iron=0x333d41,gray=0x7e898b,ink=0x24323b,blue=0x3d627b;
  const part=(x,w,k,o)=>[x,w,k,o],panel=(x,w,lo,hi,color,v)=>part(x,w,'band',{lo,hi,color,v});
  const aw=(x,w,color,lo=2.63)=>part(x,w,'awning',{color,lo});
  const hedge=(x,w)=>part(x,w,'hedge',{brick:true});
  const crown=(x,w,lo=0,hi=3.12)=>part(x,w,'foliage',{lo,hi});
  const gate=(x,w,frame,o)=>part(x,w,'gate',{frame,pane:ink,hi:2.49,...o});
  const cage=(x,w,frame,o)=>part(x,w,'cage',{frame,...o});
  const horiz=(x,w,c,o)=>cage(x,w,c,{pattern:'horizontal',...o});
  const bay=(x,w,frame,o)=>part(x,w,'bay',{frame,...o});
  const rail=(x,w,frame,o)=>part(x,w,'balcony',{frame,lo:.28,...o});
  const win=(x,w,frame,o)=>part(x,w,'window',{frame,...o});
  const strip=(x,w,n,fn)=>Array.from({length:n},(_,j)=>fn(x+w*((j+.5)/n-.5),w/n,j));
  // 以窄直片組成入口圓弧，短分段做浪板與斜簷。
  const arch=(x,w,y,c,r)=>strip(x,w,19,(u,b,i)=>aw(u,b*.999,c,y+r*Math.sqrt(1-((i-9)/9.5)**2)));
  const slope=(x,w,y,c)=>Array.from({length:4},(_,j)=>panel(x,w,y+j*.087,y+(j+1)*.087,j%2?c:green,.383-j*.074));
  const rib=(x,w,y,c)=>[aw(x,w,c,y),...strip(x,w,24,(u,b)=>panel(u,b*.35,y-.054,y+.056,gray,.388))];
  const slit=win(.257,.068,silver,{n:1,lo:1.074,hi:2.21});
  const bar=(x,w,y,hi,z,c,n)=>strip(x,w,n,(u,b)=>panel(u,b*.36,y,hi,c,z));
  const grille=(x,w,y,c)=>Array.from({length:9},(_,j)=>panel(x,w,y+j*.124,y+j*.124+.044,c,.319));
  // 長樓中間是窄方窗實牆，兩側分戶。邊戶延伸依中段推估。
  const long=fn=>[...[[.119,.196],[.332,.19],[.654,.19],[.866,.196]].map(([x,w],j)=>fn(x,w,j)),
    panel(.492,.079,.004,3.144,0xe7e5da,.03),win(.492,.031,white,{lo:1.03,hi:2.19,n:1})];
  // b88 雙併窗帶，右方米色素牆留小窗。b14 補右端到凹院。
  const court=(pair,end,ac=0)=>[pair(.149,.213,0),pair(.404,.219,1),
    win(.629,.051,gray,{n:2,lo:1.04,hi:2.231,ac}),end];
  // b66 窄翼外機連前網與上下支架，籠內不加假窗。
  const unit=(x,y,c)=>[
    part(x,.169,'ac',{lo:y}),...bar(x,.203,y-.049,y+.539,.328,c,8),
    ...[y-.095,y+.527].map(lo=>part(x,.23,'awning',{lo,color:c})),
    panel(x,.224,y+.136,y+.157,c,.343)];
  const blade=cage(.911,.103,blue,{pane:0x425f73,n:2,lo:1.03,hi:2.39});
  const dark={pane:ink,n:5};
  return {
    b92F2984x3:{wall:0xdad3bd,lines:.219,
      1:[gate(.563,.392,gray,{pattern:'horizontal',n:4}),part(.815,.188,'laundry'),...rib(.633,.682,2.61,silver)],
      2:[slit,horiz(.639,.581,gray,{dry:true,ac:1,pane:0x68818b})],
      3:[slit,cage(.638,.583,0x9d493c,{hood:green})],
      4:[slit,cage(.643,.599,white,{hood:green,n:7})],
      5:[slit,cage(.63,.562,iron,{pattern:'arch',pane:ink})],
      6:[slit,bay(.649,.596,white,{ac:1,edge:silver})],
      7:[slit,cage(.645,.591,iron,dark)]},
    b92F4440x1:{wall:0xc0ac89,lines:.21,
      1:[gate(.776,.293,iron),horiz(.324,.465,gray,{lo:1.21,hi:2.43,ac:1}),
        aw(.49,.927,green),hedge(.135,.21),part(.375,.217,'tree',{lo:.09,hi:3.59})],
      2:[horiz(.516,.786,silver),crown(.349,.634,.03,3.151)],
      3:[crown(.445,.855)],4:[crown(.46,.886)],5:[crown(.397,.735,0,2.854)],
      6:[cage(.521,.775,gray,{ac:1})],7:[cage(.527,.79,iron,dark)]},
    b92F328x11:{wall:0xd5c297,lines:.223,
      1:[part(.112,.179,'port',{color:gray}),gate(.325,.185,silver,{n:5}),hedge(.321,.207),
        panel(.492,.079,.022,3.587,0xe7e5da,.03),win(.491,.034,white,{lo:1.31,hi:2.38,n:1}),gate(.605,.118,gray,{n:4}),hedge(.698,.101),
        part(.853,.194,'port',{color:gray}),...rib(.314,.235,2.645,silver),...rib(.65,.211,2.611,gray)],
      2:long((x,w,j)=>horiz(x,w,white,{ac:j===1||j===2?1:0,n:8})),
      3:long((x,w,j)=>j%2?cage(x,w,silver,{pattern:'diamond',n:8}):bay(x,w,silver,{n:8})),
      4:long((x,w,j)=>rail(x,w,white,{plants:4+j%2,bloom:0xc84e43})),
      5:long((x,w)=>cage(x,w,white,{pattern:'diamond',n:7})),
      6:long((x,w)=>cage(x,w,white,{hood:mint,n:8})),
      7:[panel(.492,.079,.004,2.68,0xe7e5da,.03),win(.492,.031,white,{lo:1.03,hi:2.19,n:1}),
        [.5,.99,'roof',{color:iron,lo:2.69,style:'tile'}]]},
    // b88、b14、b15 聯集尚缺距左端 90.5–92.5%（約 45 公分），右戶棚簷和窗欄依兩側延續。
    b92F327x28:{wall:0xd7cbb3,lines:.216,
      1:[part(.158,.207,'port',{color:gray}),gate(.397,.208,gray,{n:4}),
        part(.396,.118,'laundry'),aw(.283,.505,green,2.728),
        part(.642,.185,'roll',{color:silver}),part(.785,.084,'stairs'),
        gate(.902,.114,silver),part(.912,.096,'laundry'),aw(.763,.435,0x708b7e,2.684)],
      2:court((x,w)=>horiz(x,w,silver,{n:6}),cage(.832,.238,green)),
      3:court((x,w,j)=>j?bay(x,w,silver,{n:6,edge:white}):cage(x,w,iron,dark),
        bay(.839,.237,silver,{ac:1,n:6}),1),
      4:court((x,w)=>horiz(x,w,silver,{hood:green,n:6}),win(.832,.246,gray,{hood:green})),
      5:court((x,w)=>cage(x,w,iron,{pattern:'diamond',n:5}),cage(.841,.234,iron,{pattern:'arch'})),
      6:court((x,w)=>bay(x,w,silver,{edge:white,n:6}),cage(.835,.237,white,{base:silver,n:6})),
      7:court((x,w)=>cage(x,w,gray,{n:5}),cage(.841,.235,iron,dark))},
    // b66 正面左窄翼、右米色素牆；綠棚金門在另一個朝向的院底。
    b92F3301x0:{wall:0xd7cbb3,lines:.216,
      1:[aw(.202,.318,green,2.495)],
      2:[cage(.201,.241,iron,{n:2,lo:.836,hi:2.423,pane:ink})],
      3:[bay(.208,.264,white,{n:3,edge:white,frost:true,lo:.749,hi:2.534})],
      4:unit(.196,1.018,gray),5:unit(.201,1.107,silver),6:unit(.207,1.033,gray),
      7:[horiz(.202,.237,iron,{n:2,lo:1.238,hi:2.251}),
        ...bar(.202,.224,1.26,2.222,.372,iron,7)]},
    b92F4446x0:{wall:0xd9ccb2,lines:.22},
    // b16 端牆右後僅辨認白凸窗和綠棚，無法確認院底的金門在這一面。
    b92F327x22:{wall:0xd7cbb3,lines:.216,1:[aw(.599,.628,green)],
      upper:[bay(.592,.58,white,{n:5})]},
    // 兩個獨立地籍間約 1.84 公尺，棚簷與植栽均收在各自牆內。
    b92F4475x0:{wall:0xd6c9ae,lines:.222,
      1:[gate(.628,.584,gray,{fu:true}),aw(.609,.732,gray),part(.148,.249,'tree',{lo:.087,hi:3.58})],
      2:[crown(.404,.758)],3:[crown(.548,.859)],4:[crown(.455,.819)],
      5:[crown(.395,.707,0,2.52)]},
    b92F4479x0:{wall:0xd7cbb1,lines:.224,
      1:[hedge(.497,.861),aw(.488,.921,gray)],
      2:[cage(.498,.839,silver,{pattern:'arch'})],
      3:[cage(.497,.854,silver,{pattern:'diamond'}),panel(.361,.54,.817,1.497,0x9a9a89,.382)],
      4:[rail(.499,.873,silver,{n:3})],
      5:[cage(.514,.811,white,{pattern:'diamond'})],
      6:[cage(.5,.874,white,{hood:green,ac:2}),...strip(.5,.85,6,(x,w,j)=>panel(x,w*.984,.811,.896,white,j%2?.376:.391))],
      7:[horiz(.508,.855,white,{n:5}),...bar(.508,.831,.826,2.665,.373,white,12)]},
    b92F4437x0:{wall:0xdcd2bc,lines:.22,
      1:[hedge(.191,.33),gate(.657,.557,silver),part(.145,.214,'tree',{lo:.087,hi:3.58})],
      2:[horiz(.51,.819,silver),crown(.172,.3)],3:[cage(.51,.826,gray),crown(.219,.401)],
      4:[bay(.506,.843,white,{frost:true}),crown(.208,.366,0,2.74)],
      5:[win(.484,.794,gray)],6:[rail(.507,.851,silver)],7:[cage(.504,.819,iron,dark)]},
    b92F4464x0:{wall:0xdcd2bc,lines:.22,
      1:[gate(.352,.574,silver,{pattern:'arch',hi:2.212}),...arch(.353,.577,2.21,silver,.355),hedge(.813,.298)],
      2:[horiz(.476,.831,silver,{n:3})],3:[cage(.493,.826,silver,{n:4})],
      4:[bay(.492,.842,white,{frost:true,edge:gray})],5:[win(.504,.806,gray,{n:3})],
      6:[rail(.481,.839,silver,{n:4})],7:[cage(.51,.838,iron,{pane:ink,n:4})]},
    // b67 右方長陽台投到 F3，F0 僅採左翼單列窗與棚下花籬。
    b92F3299x0:{wall:0xd8cdb5,lines:.214,
      1:[aw(.514,.869,iron,2.668),part(.506,.848,'hedge'),
        part(.491,.649,'pots',{lo:.728,z:.199,count:9,bloom:0xb94f58})],
      2:[horiz(.504,.664,green,{ac:1,n:4,lo:.922,hi:2.557}),
        ...bar(.504,.636,.931,2.54,.373,green,13)],
      3:[win(.504,.632,white,{n:4,lo:.901,hi:2.584})],
      4:[cage(.508,.673,gray,{ac:1,n:4,lo:.886,hi:2.539})],
      5:[cage(.494,.659,silver,{ac:1,n:4,lo:.923,hi:2.581})],
      6:[cage(.5,.675,gray,{ac:1,n:4,lo:.912,hi:2.549})],
      7:[bay(.508,.692,silver,{n:5,lo:.82,hi:2.573,edge:0xc1b9ab})]},
    b92F326x3:{wall:0xd8cdb5,lines:.214,
      1:[hedge(.182,.297),gate(.519,.287,gray,{fu:true}),hedge(.816,.245),
        aw(.178,.325,green),...slope(.537,.372,2.598,0x528571)],
      2:[bay(.513,.482,white,{n:5}),...grille(.519,.449,1.181,white),blade],
      3:[cage(.523,.514,white,{hood:green,plants:7,bloom:0xb85054}),blade],
      4:[cage(.496,.474,iron,{ac:1,dry:true,pane:ink}),blade],
      5:[cage(.519,.49,iron,{ac:1,plants:6}),blade],
      6:[cage(.5,.502,gray,{n:7}),...bar(.5,.473,.83,2.622,.372,gray,27),blade],
      7:[horiz(.51,.489,silver,{n:7,ac:1}),...bar(.51,.47,.839,2.645,.377,silver,22),blade]},
    // b20 僅二樓以下清楚。高處只補樹冠，樹後不另畫窗。
    b92F3302x0:{wall:0xdcd2bc,lines:.217,
      1:[gate(.461,.485,0x879e95,{n:3}),aw(.564,.814,white),part(.497,.343,'laundry'),hedge(.838,.242)],
      2:[cage(.515,.783,white,{n:5}),crown(.129,.225,1.546,3.106)],
      3:[crown(.438,.84)],4:[crown(.518,.92)],5:[crown(.57,.84)],6:[crown(.647,.678,0,2.831)]},
    b92F3303x0:{wall:0xdcd2bc,lines:.217,
      1:[hedge(.18,.306),gate(.604,.493,white,{wood:true,fu:true,pattern:'arch'}),
        ...arch(.607,.554,2.546,green,.583),hedge(.926,.129)],
      2:[horiz(.474,.827,iron,{pane:ink,n:5}),crown(.903,.165,1.389,3.104)],
      3:[crown(.583,.79)],4:[crown(.51,.905)],5:[crown(.455,.823)],6:[crown(.34,.6,0,2.838)]},
    // 右端牆不開窗，綠罩和小籠在轉角另一側。
    b92F326x1:{wall:0xd8cdb5,lines:.19,
      1:[panel(.501,.984,2.794,2.812,iron,.042)],
      2:[panel(.926,.019,.18,3.139,0xb9ad96,.031)],
      3:[panel(.926,.021,.015,1.037,0xbbae96,.031)],
      5:[panel(.5,.993,1.924,1.943,iron,.049)],
      7:strip(.412,.699,17,(x,w,i)=>panel(x,w*.435,2.501+.39*Math.sin(i*2.3),3.124,0xc5b9a3,.036))},
  };
}

// 只裁掉與 1767 地籍重疊的低 u 端貼片，窗及支架不動。其餘兩戶使用原有 inset。
function nhLaneC92(F,G,gh,top,bf,trim) {
  if(trim==='c92F1772x0'){
    const x=G.L*.409;
    // 20 號門牌與門檻黑白方磚。格面只在門框前，無碰撞體。
    G.box(x,.109,.321,.062,1.595,1.804,[40,93,69]);
    for(const [offset,lines] of [[.071,['111','001','111','100','111']],[-.071,['111','101','101','101','111']]])
      lines.forEach((line,i)=>[...line].forEach((bit,j)=>{
        const a=1.759-i*.031;
        if(bit==='1')G.face(x+offset+(.031-j*.031),.15,.031,a,a+.031,[241,242,223]);
      }));
    for(let i=0;i<12;i++)for(let j=0;j<2;j++){
      G.box(G.L*.646+(i-5.5)*.169,.095+j*.168,.167,.166,.022,.056,
        (i+j)%2?[219,214,195]:[56,57,55]);
    }
  }
  if(trim!=='c92F1768x0')return nhLaneB91(F,G,gh,top,bf,trim);
  const crop=R=>({...R,face(u,v,w,lo,hi,c) {
    const cut=Math.max(0,.078-u+w/2);
    if(w>cut)R.face(u+cut/2,v,w-cut,lo,hi,c);
  }});
  return nhLaneB91(crop(F),crop(G),gh,top,bf,trim);
}
// 93弄。展開至 nhLaneB91 的 plans；座標從面街所見的左側起算。
// 同一個院落分到兩個地籍面時，靠共同邊的兩段接成院底，外緣留窄翼。
function nhLaneC92Plans() {
  const cream=0xdacdae,white=0xe7e8e1,silver=0xb3bcbd,gray=0x858b88,old=0x907b64;
  const dark=0x303737,ink=0x242d30,green=0x416e55,teal=0x448182,mint=0x93b8ab;
  const panel=(x,w,lo,hi,color,v=.028)=>[x,w,'band',{lo,hi,color,v}];
  const part=(kind,x,w,frame,o)=>[x,w,kind,{frame,...o}];
  const win=(...a)=>part('window',...a), bay=(...a)=>part('bay',...a), cage=(...a)=>part('cage',...a);
  const arch=(x,w,f,o)=>cage(x,w,f,{pattern:'arch',...o});
  const diamond=(x,w,f,o)=>cage(x,w,f,{pattern:'diamond',...o});
  const horiz=(x,w,f,o)=>cage(x,w,f,{pattern:'horizontal',...o});
  const rail=(x,w,f,o)=>part('balcony',x,w,f,{lo:.28,...o});
  const gate=(x,w,f,o)=>part('gate',x,w,f,{hi:2.49,pane:ink,...o});
  const ac=(x,w,lo)=>[x,w,'ac',{lo}], pots=(x,w,count,bloom)=>[x,w,'pots',{count,bloom,lo:.035}];
  const hood=(x,w,color,lo=2.63)=>[x,w,'awning',{color,lo}];
  const hedge=(x,w)=>[x,w,'hedge',{brick:true}];
  const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
  const curve=(x,w,c)=>seq(15,i=>hood(x+w*(i-7)/15,w/15-.0003,c,2.61+.38*Math.sqrt(1-((i-7)/7.5)**2)));
  const rib=(x,w,c)=>[hood(x,w,c),...seq(20,i=>panel(x+w*(i-9.5)/20,w*.018,2.58,2.69,gray,.391))];
  const flowers={plants:5,bloom:0xae4142,pattern:'arch'};
  const small={lo:1.026,hi:2.173,n:2};
  const right=.785;
  const wing=(x,t)=>cage(x,.224,t,{n:2,lo:.951,hi:2.316});
  const redBrick=(x,w)=>[panel(x,w,.025,.82,0x974d3b,.031),
    ...seq(7,i=>panel(x,w,.092+i*.104,.102+i*.104,0xcd9b83,.039))];
  const fence=(x,w,hi,c,n)=>[...seq(n,i=>panel(x+w*((i+.5)/n-.5),w*.24/n,.065,hi,c,.115)),
    ...[.164,hi-.099].map(y=>panel(x,w,y,y+.047,c,.129))];
  const port=(x,w,c,vine=false)=>[panel(x,w,.066,2.543,ink,.044),
    ...[-1,1].map(s=>panel(x+s*w*.478,w*.036,.05,2.55,c,.112)),
    ...(vine?[hood(x,w,c,2.56),...seq(12,i=>panel(x+w*(i-5.5)/12,w*.049,1.77+.36*Math.sin(2*i),2.55,i%2?0x70874d:green,.326))]:[])];
  const yellow=[.52,.91,'sheet',{lo:.033,hi:1.23,color:0xb49758}];
  const narrow=(x,w)=>win(x,w,gray,{n:1,lo:1.118,hi:2.07});
  // c24 可辨識雙併輪廓，窄翼外的欄色、間距依同排推估。
  const twins=(side)=>[rail(.185,.264,silver,{n:2}),rail(.489,.268,silver,{n:2}),side];
  const court=(leftSide)=>{
    const u=leftSide?.177:.821,v=leftSide?.654:.344,w=leftSide?.594:.573,f=leftSide?old:teal;
    return {wall:cream,lines:.193,
      1:[...port(u,.297,green,true),gate(v,w,silver,{pattern:'arch',n:4})],
      2:[cage(u,.217,f,{hood:green,n:2}),win(v,w,white)],
      3:[wing(u,dark),win(v,w,green,{ac:leftSide?2:1})],
      4:[horiz(u,.22,f),leftSide?bay(v,w,0x9b9b90):ac(v,.159,1.014)],
      5:[diamond(u,.241,f,{ac:1,n:2}),...(leftSide?[arch(v,w,silver)]:[])],
      6:[bay(u,.233,teal,{n:2}),leftSide?win(v,w,silver,{ac:2}):win(v,w,white)],
      7:[wing(u,f),cage(v,w,leftSide?white:dark)]};
  };
  return {
    // c22 巷口的轉向補看；右端小窗接舊 1763-3。左片牆保留素面。
    c92F1763x0:{inset:.014,wall:0xd6c49b,lines:.178,1:[yellow,hedge(.342,.604)],
      upper:[narrow(.836,.196)]},
    c92F1764x0:{wall:0xe2d9c2,lines:.177,1:[hedge(.49,.934)]},
    c92F1775x0:{wall:0xd9d2bf,lines:.18,
      1:[...redBrick(.5,.979),...fence(.5,.918,2.51,green,32),hood(.5,.956,green)],
      2:[arch(.5,.943,white,{n:6})],
      3:[win(.5,.922,gray,{n:7,pane:0x213034,ac:3})],
      4:[cage(.292,.473,silver),cage(.746,.372,dark)],
      5:[rail(.5,.918,silver,{rail:green,base:green})],
      6:[win(.5,.927,white,{ac:1,n:6})],7:[cage(.5,.891,ink)]},
    c92F1765x0:{wall:cream,lines:.172,
      1:[hood(.788,.364,gray,2.331),...fence(.778,.358,1.14,0x655d4d,12)],
      2:twins(arch(.814,.221,silver,small)),3:twins(narrow(.813,.184)),
      4:twins(cage(.82,.206,gray,small)),5:twins(ac(.812,.15,1.03))},
    // c25 畫面左旁另有已核 4460，不把車棚複製到那面。
    c92F1766x0:{wall:0xded6c6,lines:.171,
      1:[...port(.256,.458,silver),...rib(.258,.481,silver),
        panel(.744,.452,.029,2.68,ink),[.741,.415,'laundry']],
      2:[arch(.5,.871,silver,{ac:2,plants:5,bloom:0xbc5261})],
      3:[rail(.5,.89,silver,flowers)],
      4:[cage(.261,.408,white),cage(.735,.411,white)],
      5:[diamond(.259,.411,dark),bay(.741,.423,white)],
      6:[cage(.261,.43,teal),win(.748,.429,white),panel(.748,.434,.083,.784,green)],
      7:[win(.5,.904,white,{n:7,pane:0x7e989e})]},
    c92F1768x0:court(true), c92F1767x0:court(false),
    c92F1770x0:{wall:0xd9c9ae,lines:.188,
      1:[part('door',.305,.445,0x3b5a80,{pane:0x355f8a,hi:2.428}),...port(.76,.405,green,true),hedge(.754,.365)],
      2:[cage(.49,.831,gray,{ac:1})],3:[bay(.502,.804,white)],
      4:[diamond(.256,.399,gray),bay(.735,.427,silver)],
      5:[diamond(.5,.834,dark)],6:[cage(.506,.797,ink,{hood:dark})],
      7:[hood(.5,.913,teal,2.73)]},
    c92F1769x0:{inset:.047,wall:0xd9c9ae,lines:.188,
      1:[hedge(.766,.372)],2:[horiz(right,.216,silver,small)],3:[wing(right,green)],
      4:[hood(right,.312,old,2.424)],5:[wing(right,dark)],6:[diamond(right,.217,gray,small)],
      7:[wing(right,green)]},
    // c28 中段。c23 右轉補左端，右門與花台分開，六七樓只留磚底。
    c92F328x5:{wall:0xd5c297,lines:.178,
      1:[gate(.311,.111,dark,{n:4}),[.418,.064,'rack',{lo:1.613,count:2}],
        pots(.42,.064,7),...redBrick(.602,.179),...curve(.602,.184,green),
        gate(.561,.071,gray),gate(.643,.071,gray)],
      2:[horiz(.313,.195,white,{n:8}),horiz(.573,.242,white,{n:10})],
      3:[diamond(.246,.112,ink),bay(.381,.12,silver),cage(.523,.112,green),cage(.646,.111,white)],
      4:[hood(.317,.232,green,2.67),bay(.599,.184,white,{n:9})],
      5:[diamond(.302,.188,gray),diamond(.554,.172,dark)]},
    c92F1776x0:{wall:0xdacdb3,lines:.196,
      1:[arch(.571,.239,gray,{...small,hood:green})],
      upper:[win(.571,.195,silver,{n:1,lo:1.029,hi:2.08})]},
    // c81 從原站轉至102度，銀門是20號，右邊另為已核1771。
    c92F1771x0:{wall:0xd6cfbf,lines:.183,
      1:[panel(.5,.992,.02,2.665,0x86614e,.029),part('door',.348,.371,silver,{hi:2.43,n:2}),
        ...[.132,.563].map(x=>panel(x,.04,.24,2.344,0xac342b,.172)),gate(.764,.314,dark),hood(.5,.934,gray)],
      2:[diamond(.263,.394,silver),horiz(.722,.418,silver,{ac:1})],
      3:[bay(.264,.397,gray),win(.723,.416,white,{n:3})],
      4:[diamond(.265,.405,gray,{hood:green}),bay(.723,.422,green)],
      5:[arch(.264,.406,white,{ac:2}),cage(.725,.414,dark,{dry:true})],
      6:[horiz(.264,.409,silver,{hood:green}),diamond(.726,.404,gray)],
      7:[win(.265,.406,silver,{n:3}),hood(.723,.438,teal,2.65)]},
    c92F1772x0:{inset:.052,wall:0xdcd1b9,lines:.186,
      1:[part('door',.354,.412,silver,{hi:2.469,n:2,lo:.071})],
      2:[diamond(.345,.545,gray),narrow(.792,.143)],
      3:[win(.343,.552,silver,{hood:green,n:4}),narrow(.79,.129)],
      4:[diamond(.343,.554,gray,{hood:green}),narrow(.794,.137)],
      5:[arch(.345,.548,white),narrow(.797,.143)],
      6:[horiz(.343,.546,green),narrow(.792,.138)]},
    c92F1773x0:{wall:0xd9caaa,lines:.195,
      1:[...seq(13,j=>panel(.436,.718,.062+j*.142,.193+j*.142,j%3?0x936249:0x714633,.057)),
        hood(.436,.768,gray,2.052),[.228,.367,'foliage',{lo:.118,hi:1.847}],pots(.281,.32,4)],
      2:[ac(.163,.157,.847),cage(.523,.491,gray)],
      3:[panel(.427,.632,.452,2.494,0xbda889,.032),bay(.396,.276,0xd1bd97,{n:2,lo:1.123,hi:2.197,pane:ink})],
      4:[cage(.393,.585,green,{hood:green})],5:[cage(.399,.588,white)],
      6:[cage(.417,.634,silver,{n:3})],7:[cage(.398,.588,ink)]},
    // c29 右邊為長棟西端；c32 正對中段，兩角度的配置不重複。
    c92F329x5:{wall:0xdcd2bc,lines:.197,
      1:[gate(.067,.097,0x51392f),win(.155,.061,white,{lo:1.068,hi:2.46}),
        ...port(.336,.164,green),...rib(.337,.178,green),
        ...port(.517,.151,silver),...rib(.517,.163,white),
        gate(.703,.129,dark,{fu:true,n:4})],
      2:[cage(.119,.162,white,{ac:3}),...seq(3,i=>cage(.326+i*.182,.158,ink,{plants:4,bloom:0xc9455b,ac:1}))],
      3:[rail(.117,.155,silver,flowers),cage(.329,.175,0x41648c),
        cage(.518,.158,silver),win(.708,.165,silver,{curtain:3,n:5,curtainColor:0xc2b1a1})],
      4:[horiz(.379,.245,silver),hood(.664,.209,green,2.635)],
      5:[arch(.39,.259,dark),arch(.665,.239,mint,{pane:0x607b79,hood:white})],
      6:[rail(.326,.163,white,flowers),diamond(.519,.158,ink),cage(.705,.157,white)],
      7:[win(.368,.221,white,{n:8}),diamond(.647,.249,dark)]},
    // c33 轉左才是 93 弄正面；不改陽光街 202 巷的 F3。
    c92F1774x0:{wall:0xdacbb1,lines:.169,
      1:[pots(.242,.351,5,0xc3465a),pots(.532,.192,3,0xe29d50)],
      2:[cage(.768,.218,green,{ac:1,n:2,lo:1.06,hi:2.182})],
      3:[panel(.263,.191,.377,1.215,0xb6b2a6),win(.768,.238,0xe6d193,small)],
      4:[panel(.397,.129,1.251,2.399,0xbab6a9),wing(.768,ink)],
      5:[wing(.768,white)],6:[hood(.767,.349,0x557f78,2.369)],7:[wing(.768,old)]}
  };
}

// 江南街71巷16弄。展開至 nhLaneC91.rows，權重及細部位置皆按畫面左到右。
function nhLaneD92Plans() {
  const silver=0xbfc6c5,white=0xe8e8de,black=0x303436,green=0x42735c,gold=0xb68d51;
  const brown=0x835544,red=0x9c4237,brick=0x974d3c,stone=0xbba28c;
  const plain=(w=1,o)=>[w,'plain',{brick:true,...o}];
  const win=(w,o)=>[w,'window',o],bay=(w,rim,o)=>[w,'bay',{rim,...o}];
  const grill=(w,grill,iron,o)=>win(w,{grill,iron,...o});
  const fan=(w,c,o)=>grill(w,'fan',c,o),mesh=(w,c,o)=>grill(w,'diamond',c,o);
  const door=(w,rim,glass,o)=>[w,'door',{rim,glass,n:2,head:.735,...o}];
  const levels=(...rows)=>Object.fromEntries(rows.map((r,j)=>[j+2,r]));
  // 限於一樓立面。不開碰撞、不在院落加招牌。p 用公尺，v 為外緣。
  const fit=draw=>(G,gh)=>{
    const L=G.L;
    function p(x,w,a,b,c,v,d=0){
      const rgb=[c>>16&255,c>>8&255,c&255];
      if(d)G.box(L-x,v-d/2,w,d,a,b,rgb);
      else G.face(L-x,v,w,a,b,rgb);
    }
    draw(p,L,gh);
  };
  // 地籍交界：344 左緣退 17.7 公分，1488 右緣退 6.5 公分，避開既有鄰棟。
  function brickWall(p,L,y,margin=0){
    L-=2*margin;
    const draw=p;
    p=(x,...r)=>draw(x+margin,...r);
    p(L/2,L-.06,.026,y,brick,.37,.314);
    p(L/2,L-.024,y,y+.095,0x95918a,.415,.356);
    for(let j=1;j<y/.16;j++)p(L/2,L-.087,j*.16,j*.16+.009,0xb67964,.38);
  }
  function garden(p,L){
    brickWall(p,L,.762,.065);
    for(let j=0;j<21;j++){
      const x=L*(j+.5)/21,y=1.24+.139*Math.sin(j*1.79);
      p(x,L/22,.856,y,[0x547040,0x364f32,0x728146][j%3],.291,.195);
      p(x,L/27,y-.127,y+.042,0x6a8545,.305);
    }
  }
  // 左高右低的紅褐簷小窗，窗外鐵件分樓層設定。
  function pair(grill,iron,short=false){
    const light=(w,small)=>win(w,{grill,iron,rim:0x735047,n:2,hood:0x8d4734,
      sill:small?.469:short?.406:.285,head:small?.721:.818,span:small?.61:.79});
    return [[1.4,'plain'],plain(16.6),light(12,false),plain(4),light(11,true),plain(55,{patch:[
      [.29,.214,.172,.094,0x814333],[.671,.682,.183,.122,0x904f40],[.56,.529,.108,.051,0x733e31]]})];
  }
  // 深棕兩道石帶、連拱及兩翼狹窗。未拍到頂樓，不另加屋頂裝飾。
  function arches(upper=false){
    const trim={brick:true,band:0x5d4238,patch:[[.5,.877,.997,.047,0x795647]]};
    const edge=win(16,{...trim,n:2,span:.52,sill:.181,head:.851});
    if(upper){
      const slim=win(22,{...trim,n:3,rim:black,iron:black,archway:true,sill:.206,head:.853});
      return [edge,slim,slim,slim,edge];
    }
    const arch=[22,'balcony',{...trim,n:3,front:.412,rim:black,iron:black,archway:true,
      grill:'fan',span:.773,head:.853,band:0x593e34}];
    return [edge,arch,arch,arch,edge];
  }
  function lamps(p,L){
    for(let i=0;i<45;i++){
      const u=(i+.5)/45,x=u*L,v=.324+.151*Math.sin(Math.PI*u);
      p(x,L/45-.002,.033,.723,0x604538,v,.267);
      p(x,L/45-.001,.723,.807,0x987664,v+.025,.222);
      p(x,.036,.807,1.921,black,v+.012);
      p(x,L/45,1.886,1.947,0x372d2a,v+.027);
    }
    for(const u of [.062,.35,.651,.939]){
      const x=u*L;
      p(x,.375,.025,2.087,0x785341,.527,.447);
      p(x,.457,2.087,2.184,0xb19376,.542,.43);
      p(x,.211,2.184,2.488,0xffdfa0,.468,.175);
      p(x,.302,2.488,2.575,black,.51,.261);
    }
    for(let i=0;i<70;i++){
      const x=L*(i+.5)/70,y=.319+.19*Math.sin(i*1.3)**2;
      p(x,.154,.042,y,i%2?0x537340:0x688345,.569);
      if(i%3===1)p(x,.078,y-.043,y+.038,0xd46c69,.578);
    }
  }
  // d82 左段無窗防水牆，橫縫與窄翼分界。窄窗均在轉角米色磚面內。
  const waterproof=[64,'plain',{wall:0xe6e5df,patch:[.044,.362,.68,.974].map(y=>[.5,y,.994,.007,0xb3b5b2])}];
  const narrow=(grill,iron,ac=false)=>[waterproof,win(36,{brick:true,n:2,span:.646,
    rim:iron,iron,grill,sill:ac?.349:.278,head:.782,ac:ac?[.5]:null})];
  const wing=o=>[o,win(22,{n:1,span:.564,sill:.354,head:.666})];
  // 主鏡畫面只覆蓋牆長約 30%～70%，三戶辨識特徵集中在這段。
  const row=(left,mid,right)=>[plain(5),bay(20,black,{n:7}),plain(5),
    left,plain(1),mid,plain(1),right,
    plain(5),win(20,{rim:silver,n:7}),plain(5)];
  const dark=bay(11,black,{glass:0x324048,n:4,hood:green});
  return {
    d92F1490x0:{wall:0x995b48,band:stone,ground:[plain()],fittings:fit(garden),
      upper:[plain(21),win(35,{brick:true,span:.74,n:2,sill:.341,head:.682,rim:0x705048}),plain(44)]},
    d92F1489x0:{wall:0x98968e,ground:[grill(1,'vertical',silver,{sill:.422,head:.806})],fittings:fit(garden),
      upper:[plain(15),grill(69,'grid',silver,{n:4,glass:0x455258}),plain(16)]},
    d92F1488x0:{wall:0x934b3b,ground:[plain(64),win(36,{glass:0x435d57})],fittings:fit(garden),
      upper:[plain(64),fan(36,gold,{n:3,glass:0x405c53,rim:green,span:.847,sill:.057,head:.951,band:stone}),[1.25,'plain']]},
    d92F344x3:{wall:0x85483a,ground:[[1.4,'plain'],plain(10.6),mesh(76,0x995e39,{glass:0x3d2a1f,rim:brown,sill:.329,head:.786}),plain(12)],
      fittings:fit((p,L)=>{
        brickWall(p,L,1.152,.177);
        p(L/2,L*.837,2.85,3.057,0x343130,.561,.535);
        for(let j=0;j<41;j++)p(L*(.1+j*.02),.144,2.872,3.101,0x474445,.59);
      }),
      floors:levels(pair('vertical',0x524541),pair('grid',0x564b48),pair('diamond',silver),
        pair('horizontal',white,true),pair('vertical',silver),pair()),upper:[[1.4,'plain'],plain(98.6)]},
    d92F1474x3:{wall:0xc6ab8e,rim:0x4f5948,glass:0x36665d,ground:[plain()],fittings:fit(lamps),
      floors:levels(arches(),arches(),arches(),arches(),arches()),upper:arches(true)},
    d92F1487x0:{wall:0xcec3af,band:brown,ground:[plain(7,{wall:brick}),
      door(47,red,0x962620,{panel:true}),door(39,silver,0x35383b,{red:true,grill:'vertical',iron:silver,hood:red}),plain(7,{wall:brick})],
      floors:levels(wing(grill(78,'horizontal',0x885437)),wing(bay(78,black)),
        wing([78,'balcony',{rim:gold,pot:.42,flowers:true}]),wing(mesh(78,silver)))},
    // 35 公尺長連棟。右端另由 d38 檢查，左側延伸採同戶色材。
    d92F345x3:{wall:0xd8cdb8,band:0x935846,ground:[
      plain(6),grill(19,'grid',0x61676a,{n:7}),plain(5),door(7,0x727875,0x4b5253,{pot:.175,flowers:true,span:.544}),
      [2.5,'machine'],[2.5,'machine'],[7.5,'shutter',{rim:silver}],[7.5,'shutter',{rim:silver}],
      plain(1),door(12,0x6a473b,0x703d2a,{n:4,hood:green,arch:true}),plain(5),grill(20,'horizontal',silver,{hood:green}),plain(5)],
      floors:levels(row(dark,fan(15,white,{ac:[.512]}),grill(12,'grid',green,{hood:green,pot:.289,ac:[.41,.66]})),
        row(dark,fan(15,0xd8b659),fan(12,white,{pot:.535,flowers:true})),
        row(dark,bay(15,silver,{n:6}),grill(12,'horizontal',silver)),
        row(dark,fan(15,black),grill(12,'grid',green,{hood:green,pot:.501,flowers:true})))},
    // 車道只畫入口陰影、坡道收邊及排水格，不更動地面和通行條件。
    d92F1486x0:{wall:0xc2a88a,band:0x93735c,ground:[[19,'machine'],[19,'machine'],plain(62)],
      upper:[win(51,{n:4,glass:0x35778b,sill:.264,head:.874,band:0x9e826e}),plain(49)],
      fittings:fit((p,L)=>{
        for(let j=0;j<17;j++)p(L*(.012+j*.022),.023,.09,1.964,green,.472);
        for(let j=0;j<12;j++)p(L*.19,L*.362,.182+j*.155,.197+j*.155,0x22654e,.483);
        p(.501,.613,.16,1.104,0x989e92,.54,.051);
        for(let j=0;j<5;j++)p(.501,.385,.706+j*.043,.719+j*.043,0x404c49,.551);
        p(L*.691,L*.576,.023,2.794,0x212628,.082);
        for(let i=0;i<9;i++){
          const t=i/9,x=L*(.691-.016*t),w=L*(.566-.119*t);
          p(x,w,.032+i*.068,.1+i*.068,i%2?0x5e6060:0x535857,.283-.019*i);
        }
        for(let j=0;j<20;j++)p(L*(.431+j*.027),.069,.04,.094,black,.295);
      })},
    // d82 補拍轉角；左牆橫縫止於門側，右鄰 1483 的紅磚銀門不重做。
    d92F1484x0:{wall:0xd6cab3,
      ground:[waterproof,door(36,0x674332,0x865137,{brick:true,span:.718,panel:true,band:0x68432e})],
      floors:levels(narrow('grid',green,true),narrow('vertical',0x454d4e),narrow('grid',silver,true))},
    // d41 左門屬 B1483-F0，已由 c87WineGate 處理。本面只做灰磚雙黑門。
    d92F346x15:{wall:0xd6cab3,base:0x8b8882,band:0x77513e,
      ground:[plain(18),door(32,black,0x1b2325,{panel:true}),door(32,black,0x1b2325,{panel:true}),plain(18)],
      fittings:fit((p,L)=>{
        for(const x of [.095*L,.905*L]){
          p(x,.907,.676,1.993,0x535756,.212,.151);
          for(let i=0;i<2;i++)for(let j=0;j<5;j++){
            const q=x+(i-.5)*.425,y=.707+j*.254;
            p(q,.413,y,y+.235,0xb4b5ae,.223);
            p(q,.251,y+.142,y+.169,0x343638,.234);
            p(q+.115,.052,y+.041,y+.078,0x655039,.238);
          }
        }
      }),
      floors:levels([grill(1,'horizontal',black,{n:7})],[fan(1,white,{n:8})],
        [mesh(1,black,{n:6})],[bay(1,silver,{n:8,glass:0x5b6a6f})])},
  };
}

// 江南街71巷16弄。展開至 nhLaneC91.rows。各排從畫面左到右，未辨樓層只留底牆。
function nhLaneE92Plans() {
  const white=0xecebe2,steel=0xc5c9c6,ink=0x292f31,teal=0x407968,pine=0x326454,
    purple=0x786078,cream=0xddd1bc,brown=0x77513e,red=0x9f463c,milk=0xd6cab3;
  const blank=[1,'plain'],wall=(w=1,c)=>[w,'plain',{wall:c,brick:true}];
  const W=(o={},w=1)=>[w,'window',o],B=(o={},w=1)=>[w,'bay',o];
  const bar=(grill,iron,o={},w)=>W({grill,iron,...o},w);
  const H=(o,w)=>bar('horizontal',steel,o,w),D=(o,w)=>bar('diamond',ink,o,w);
  const arch=(o,w)=>bar('fan',white,{rim:white,...o},w),dark=(o,w)=>bar('grid',ink,{rim:ink,glass:0x343c40,...o},w);
  const rail=(o,w=1)=>[w,'balcony',o];
  const door=(w,hood,o={})=>[w,'door',{head:.727,rim:steel,n:2,hood,...o}];
  const pair=(a,b)=>[a,b],vents=(w=1)=>[w,'stair',{n:1,sill:.39,head:.69,span:.55}];
  // 補件用公尺，左端為起點，v 為臨街外緣。首層高度以 3.6m 為準。
  function fit(fn) {
    return (G,gh)=>{
      const p=(x,w,b,t,c,v,d=0)=>{
        const col=[c>>16&255,c>>8&255,c&255],s=gh/3.6;
        if(d)G.box(G.L-x,v-d/2,w,d,s*b,s*t,col);
        else G.face(G.L-x,v,w,s*b,s*t,col);
      };
      fn(p,G.L);
    };
  }
  function planter(p,x,w,h,c) {
    p(x,w,.021,.456,c,.633,.547);
    p(x,w+.034,.46,.54,0xb0ada4,.666,.608);
    const n=Math.ceil(w/.173);
    for(let i=0;i<n;i++) {
      const u=x+w*((i+.5)/n-.5),y=.565+h*(.64+.351*Math.sin(i*1.753)**2);
      p(u,w/n,.542,y,i%2?0x345c35:0x4e7041,.593);
      p(u,w/n*.79,y-.23,y+.05,0x6a8a45,.61);
    }
  }
  function fence(p,x,w,b,t,color) {
    const n=Math.ceil(w/.148);
    for(let i=0;i<n;i++)p(x+w*((i+.5)/n-.5),.049,b,t,color[i%color.length],.754);
    for(const y of [b+.055,t-.108])p(x,w,y,y+.055,steel,.798,.078);
  }
  function corner(p,L) {
    // d89 正視。左白壁與紅廣告板不填未辨文字，右白磚、三色欄及樹叢。
    const x=L*.686,w=L*.593;
    planter(p,x,w,1.986,0xd6c7b2);
    for(let i=0;i<5;i++) {
      const t=.025+i*.132;
      p(x,w+.055,t,t+.127,white,.698);
      for(let j=0;j<8;j++)p(x+w*((j+(i%2?.63:.21))/8-.5),.012,t,t+.126,0xb6b7b3,.704);
    }
    for(const u of [.385,.978])p(u*L,.142,.019,1.545,white,.712,.277);
    fence(p,x,w-.029,.681,1.528,[0xcd473a,0xefbd4c,0x376fac]);
    const u=L*.176;
    p(u,L*.267,1.019,2.282,0x7b7471,.144,.102);
    p(u,L*.252,1.061,2.242,0xac3331,.158);
    for(const y of [1.126,2.16])p(u,L*.223,y,y+.021,0xedd7b2,.169);
  }
  function brickArch(p,L) {
    // d90 左銀門上方的紅磚拱眉與白灰縫。右側保留格柵。
    const x=L*.257,w=L*.366;
    for(const sign of [-1,1])for(let j=0;j<17;j++){
      const t=.022+j*.143;
      p(x+sign*(w/2+.108),.204,t,t+.134,j%3?0x9b4939:0xb05a43,.227,.167);
    }
    for(let j=-14;j<=14;j++){
      const y=2.321+.573*Math.sqrt(1-(j/14.51)**2);
      p(x+j*w/28,w/28-.006,y,y+.229,j%3?0x9d4939:0xb45e44,.235,.172);
      p(x+j*w/28,w/28-.006,y+.233,y+.266,cream,.241);
    }
  }
  function school(p,L) {
    // 主牌在左起第二格，y=2.56~3.52，整排青色弧棚留在牌下。
    const colors=[0x328478,0x46988b,0x61a599];
    for(let i=0;i<8;i++) {
      const top=2.501-.294*(i/7)**2;
      p(L/2,L-.131,top-.081,top,colors[i%3],.152+.106*i,.105);
    }
    p(L/2,L-.151,2.028,2.145,0x2c7067,.918,.042);
    for(let j=0;j<14;j++)p(L*(j+.5)/14,.044,2.035,2.135,steel,.927);
    const tomato=0xdd5e43,gold=0xf3bf42,blue=0x408fac,leaf=0x68a557;
    // 彩繪壓在捲門外，保留右格馬達、導槽與中央玻璃門。
    function disc(x,y,r,c,v) {
      for(let i=-4;i<=4;i++)p(x,2*r*Math.sqrt(1-(i/4.6)**2),y+r*(i-.5)/4.5,y+r*(i+.5)/4.5,c,v);
    }
    for(const s of [-1,1]) {
      const X=t=>L*(.5+s*t);
      p(X(.299),L*.371,.181,.317,leaf,.166);
      for(const j of [0,1]) {
        const x=X(.152+.055*j),b=.31,r=.37+.083*j;
        p(x,r*.81,b,b+.547,0xf6e3bf,.177);
        for(let i=0;i<6;i++)p(x,r*(2-i*i*.049),b+.47+i*.07,b+.538+i*.07,j?tomato:0xe99a39,.189);
        for(const d of [-1,1])disc(x+r*.371*d,b+.602,.054,white,.201);
      }
      // 方車廂、煙囪、車輪和窗格。
      for(let j=0;j<3;j++) {
        const x=X(.317+j*.061);
        p(x,1.076,.449,.964,[blue,gold,tomato][j],.196);
        p(x,.952,.972,1.348,j===2?blue:0x89bd83,.207);
        for(const d of [-1,1]) {
          p(x+d*.211,.305,1.033,1.292,white,.22);
          disc(x+d*.324,.44,.169,ink,.224);disc(x+d*.324,.44,.075,gold,.231);
        }
        p(x,1.103,1.356,1.443,tomato,.235);
        if(j===2)p(x+.362*s,.172,1.449,1.782,blue,.239);
      }
      const x=X(.251);
      for(const d of [-1,1])p(x+d*.227,.11,.306,.762,brown,.188);
      p(x,.753,.675,1.066,gold,.197);p(x-.24*s,.227,.96,1.685,gold,.202);
      p(x-.267*s,.456,1.614,1.871,gold,.212);
      for(const d of [-1,1])p(x-.236*s+d*.087,.042,1.834,1.974,brown,.218);
      disc(x-.34*s,1.772,.033,ink,.228);
      for(let j=0;j<4;j++)p(x-.311+j*.166,.111,.77+j%2*.125,.858+j%2*.125,brown,.224);
    }
  }
  const sash=(k,i)=>W({rim:brown,blinds:true,glass:k===5?0x353c40:0x5d6869,
    n:5,sill:.328,head:.794,ac:k===5?(i===4?[.746]:[]):i!==2?[i<2?.299:.701]:[]});
  const schoolRow=k=>Array.from({length:5},(_,i)=>sash(k,i));
  function octagon(k) {
    const bay=side=>[B({rim:cream,v:.185,n:1,span:.825},7),
      B({rim:cream,v:.356,n:4,span:.972,ac:k===4&&!side?[.264]:[],grill:k===5&&side?'grid':null,iron:white},24),
      B({rim:cream,v:.185,n:1,span:.825},7)];
    return [wall(4),...bay(false),vents(6),vents(6),...bay(true),wall(4)];
  }
  function brickFence(p,L) {
    for(let i=0;i<3;i++) {
      const x=L*(i+.5)/3,w=L/3-.236;
      planter(p,x,w,.594,i===1?0x7e817e:0xa25443);
      for(let j=0;j<3;j++)p(x,w,.119+j*.119,.132+j*.119,0xc2aea0,.646);
    }
    for(let i=1;i<=2;i++)p(L*i/3,.188,.018,1.176,0x888a84,.702,.396);
  }
  function parking(p,L) {
    fence(p,L/2,L-.115,.036,2.379,[ink]);
    for(let i=0;i<12;i++)p(L/2,L-.117,.24+i*.163,.26+i*.163,0x727c79,.769);
    const x=L*.311;
    p(x,1.283,1.05,2.401,0xe2bb38,.84,.055);
    p(x,1.167,1.109,2.342,0x222923,.849);
    p(x-.235,.145,1.271,2.192,0xf4ca3d,.86);
    for(const b of [1.673,2.048])p(x+.048,.468,b,b+.144,0xf4ca3d,.866);
    p(x+.281,.142,1.738,2.133,0xf4ca3d,.87);
  }
  // 339-3 由畫面左端起算，以公尺切段。每段依序是首層、二至五樓。
  function longRow(k) {
    let last=0;
    function to(end,...levels) {
      const w=end-last;
      last=end;
      return [w,...(levels[k-1]||blank).slice(1)];
    }
    const entry=(c,o)=>door(1,c,o);
    const tray=(o={})=>rail({pot:.457,flowers:true,rim:white,...o});
    const black=()=>H({iron:ink,rim:ink,n:7});
    const column=end=>to(end,...Array(5).fill(wall(1,0x985d50)));
    const stair=end=>to(end,...Array(5).fill([1,'stair',{pipe:'right',span:.54,rim:brown,n:2}]));
    const alu=()=>W({rim:steel,glass:0x677b80,n:5,brick:true,wall:white});
    const greenH=()=>H({iron:pine,glass:0x476b60,n:6});
    const greenArch=()=>arch({iron:teal,rim:teal,glass:0x4d6666});
    return [
      // d80 公園角。只用正面看得到的 0–6.46 米，側面沿用 d56。
      to(6.46,wall(1,white),D({wall:white,brick:true}),B({rim:0x8e9596,v:.31,n:4}),alu(),alu()),
      to(11.37,entry(0x747b7c,{grill:'grid',iron:white}),black(),H({hood:0xdfb85b}),H({iron:0x86675b}),dark()),
      // d79 中心 19.15 米。銀門金欄、黃棚藍窗及右白挑台。
      to(15.58,entry(pine,{arch:true,pot:.19}),tray(),black(),arch(),H({rim:steel})),
      to(22.72,entry(null,{rim:steel,wall:white,brick:true,grill:'vertical',iron:0xc79c49}),
        H({hood:0xe1b942,glass:0x3d6388}),tray({pot:.57}),rail({rim:ink,band:ink,glass:0x293337}),wall(1,white)),
      to(27.37,wall(1,white),rail({rim:white,band:white,hood:white,arch:true,front:.72}),
        rail({rim:white,band:white,pot:.43,front:.672}),rail({rim:ink}),wall(1,white)),
      // d47 左右轉看紀錄補足兩段空隙，遮蔽處的開間比例推估。
      column(28.61),
      to(34.87,H({hood:pine,pot:.21}),black(),H({hood:0xe0b652,iron:brown}),H({iron:brown}),dark()),
      to(39.54,entry(0x939794),D({ac:[.726]}),H({hood:teal}),rail({blue:true}),dark()),
      to(45.92,[1,'shutter',{hood:purple,head:.698}],arch({pot:.352}),D({hood:teal}),H({iron:white}),dark()),
      stair(47.34),
      to(52.64,entry(pine,{arch:true,grill:'fan',iron:ink,brick:true}),D({ac:[.22]}),dark({hood:teal}),H({glass:pine,iron:white}),dark()),
      // d78 中央 60.06 米。雙列信箱在紅門旁。
      to(58.11,entry(steel,{panel:true}),bar('grid',white),greenArch(),greenArch(),greenH()),
      to(62.01,entry(null,{rim:red,glass:0x883132,panel:true,n:2}),vents(),vents(),vents(),vents()),
      to(68.91,[1,'shutter',{rim:steel,head:.762}],tray({pot:.36}),bar('grid',0xd3a342),dark(),greenH()),
      column(70.15),
      // d77 中心 79.85 米左藍棚、右銀門紅聯。
      to(73.1,entry(red),arch({pot:.42,flowers:true}),H({ac:[.18,.5,.82]}),arch({hood:teal}),H()),
      to(79.85,entry(0x366798,{rim:ink}),greenH(),D({n:6}),H({iron:steel}),blank),
      to(87.94,entry(null,{rim:steel,red:true}),bar('vertical',white,{glass:0x467359}),tray(),arch({n:7}),tray({pot:.677})),
      stair(89.36),
      to(92.74,entry(0x8b8d88),dark({hood:pine}),H({hood:pine}),arch({hood:teal}),H()),
      to(96.31656,entry(pine,{rim:0x787e7d}),H(),dark({hood:pine}),dark(),dark({n:4}))
    ];
  }
  function longGround(p,L) {
    const m=L/96.31656;
    planter(p,3.233*m,6.19*m,1.137,white);
    // 銀門兩側金色欄杆。
    for(const s of [-1,1]){
      const x=(19.15+s*2.33)*m;
      fence(p,x,1.51*m,.021,1.101,[0xbd9747]);
      p(x,1.56*m,1.109,1.16,0xd1ac57,.816,.05);
    }
    const u=58.51*m;
    p(u,.578,.739,1.744,0x4c5051,.298,.175);
    for(let i=0;i<2;i++)for(let j=0;j<4;j++){
      const x=u+(i-.5)*.271,y=.765+.24*j;
      p(x,.258,y,y+.225,steel,.311);
      p(x,.162,y+.143,y+.166,ink,.32);
      p(x-.069,.071,y+.052,y+.093,white,.321);
    }
  }
  const frames=(k)=>[wall(3),H({iron:ink},24),wall(3),k===2?B({glass:0x416e68,n:7},36):
    arch({pot:k===3?.344:.646,flowers:true,n:6},36),wall(4),k===2?arch({flowers:true,pot:.619},27):
    k===3?D({n:6},27):B({n:5,v:.277},27),wall(3)];
  const spine=wall(9,0x76525a);
  const narrow=a=>[[83,...a.slice(1)],spine,vents(8)];
  const cornerRow=a=>[[81,...a.slice(1)],[19,'stair',{n:2,wire:true,pipe:'right',span:.49}]];
  const ledge=(z,n)=>B({v:z,span:.909,n,rim:white});
  function arcRow(k) {
    const side={archway:true,head:.785,n:3,hood:k===2?pine:undefined};
    return [arch({...side,iron:white},28),rail({pot:.531,flowers:true},38),
      ...[.115,.246,.376,.246,.115].map((z,i)=>[6,...ledge(z,i===2?2:1).slice(1)])];
  }
  const ventsRow=reverse=>Array.from({length:4},(_,i)=>W({ac:[(i+reverse)%2?.721:.286],hood:0x969b99,span:.688,head:.727}));
  return {
    e92F2988x0:{wall:0xdacbb3,base:0xe1d7c5,rim:brown,
      ground:[wall(36,white),wall(64,0xdcc8ad)],fittings:fit(corner),
      floors:{
        2:[wall(38,white),W({span:.521,blinds:true,n:2,sill:.368,head:.753},62)],
        3:[wall(38,white),W({span:.436,n:2,sill:.36,head:.714},62)],
        4:[wall(38,white),[62,'plain']],
        5:[wall(38,white),W({span:.428,glass:0x252b2b,n:2,sill:.371,head:.722},62)]}},
    e92F339x9:{wall:0xc2ced0,base:0xa2b3b4,ground:[H({ac:[.24],sill:.318}),H({ac:[.71],sill:.324})],
      fittings:fit(brickFence),floors:{2:octagon(2),3:octagon(3),4:octagon(4),5:octagon(5)}},
    e92F339x1:{wall:0xd1c8b8,base:0xa5614c,ground:[door(61,white,{red:true,arch:true,brick:true}),H({},32),spine],
      floors:{2:narrow(W({hood:0x92bca9,rim:steel})),3:narrow(B({grill:'fan',iron:ink,v:.238})),
        4:narrow(D({glass:0x446e57})),5:narrow(dark())}},
    e92F346x14:{wall:milk,band:brown,ground:[door(13,null,{rim:ink,glass:0x202224}),door(13,null,{rim:ink,glass:0x242727}),
        wall(4),door(17,null,{red:true,pot:.18,brick:true}),door(17,null,{red:true,pot:.77}),wall(5,white),
        [25,'gate',{rim:red,wall:white,brick:true}],wall(6,white)],
      floors:{2:frames(2),3:frames(3),4:frames(4),5:[blank]}},
    e92F669x5:{wall:0xe0c6b9,base:0xe1cfb0,rim:brown,
      ground:[[40,'shutter',{head:.554,rim:0xaddee2}],door(20,null,{head:.561,glass:0x476974,n:4,rim:steel}),
        [40,'shutter',{head:.554,rim:0xafdee3}]],fittings:fit(school),
      floors:{2:schoolRow(2),3:schoolRow(3),4:schoolRow(4),5:schoolRow(5)}},
    e92F339x3:{wall:0xd8c9ae,ground:longRow(1),fittings:fit(longGround),floors:{2:longRow(2),3:longRow(3),4:longRow(4),5:longRow(5)}},
    e92F2987x0:{wall:0x839d8a,base:0x404c47,ground:[blank],upper:[wall()],fittings:fit(parking)},
    e92F346x10:{wall:milk,band:brown,base:0xe7e3da,fittings:fit(brickArch),
      ground:[wall(7,red),door(37,null,{red:true,head:.647,archedMesh:true,iron:steel}),wall(6,red),
        [44,'gate',{rim:steel}],wall(6,red)],
      floors:{
        2:[D({hood:pine,glass:0x4d7668,ac:[.159,.799],n:9},68),rail({pot:.471,flowers:true,rim:white,band:white,front:.71},32)],
        3:[H({rim:brown,iron:0x805f4d,hood:0xd8d3be,ac:[.263],n:7},68),
          rail({rim:white,band:white,pot:.619,flowers:true,front:.678},32)],
        4:[bar('grid',white,{n:12,rim:white,span:.949})],
        5:[W({n:6,rim:0x9b9fa1}),W({n:5,rim:0xa6a9a9})]}},
    e92F347x1:{wall:0xe2e0d7,ground:[door(28,null,{rim:pine,glass:0x224034,n:4}),
        [43,'shutter',{rim:steel,hood:ink,head:.732}],door(29,null,{rim:0x54392d,glass:0x493128,panel:true,n:4})],
      floors:{2:arcRow(2),3:arcRow(3),4:ventsRow(0),5:ventsRow(1)}},
    e92F339x4:{wall:0xe1dfd8,
      ground:[wall(27),door(39,0x929896,{arch:true,grill:'diamond',iron:steel,n:5}),wall(19),[15,'stair',{wire:true,pipe:'right'}]],
      fittings:fit((p,L)=>{planter(p,L*.144,L*.252,.731,0x404342);planter(p,L*.755,L*.154,.542,0x353a3b);}),
      floors:{2:cornerRow(arch({pot:.438,flowers:true,n:10})),3:cornerRow(B({rim:steel,n:10})),
        4:cornerRow(rail({pot:.653,n:8})),5:[blank]}}
  };
}

// 16弄。共用 nhLaneB91 的逐層零件。沿街看由左至右，B340-F6 店格由13遞減到0。
function nhLaneF92Plans(){
  const pink=0xd7a295,gold=0xb59956,green=0x467859,jade=0x335e52,teal=0x50968b;
  const black=0x292d32,white=0xe7e8e0,steel=0xb2b9b9,red=0xb34339,gray=0x838683;
  const part=(k,x,w,frame,o)=>[x,w,k,{frame,...o}];
  const win=(...a)=>part('window',...a),bay=(...a)=>part('bay',...a),cage=(...a)=>part('cage',...a);
  const arch=(x,w,f,o)=>cage(x,w,f,{pattern:'arch',...o});
  const dia=(x,w,f,o)=>cage(x,w,f,{pattern:'diamond',...o});
  const horiz=(x,w,f,o)=>cage(x,w,f,{pattern:'horizontal',...o});
  const open=(x,w,f,o)=>part('balcony',x,w,f,{lo:.27,...o});
  const band=(x,w,lo,hi,color,v=.031)=>[x,w,'band',{lo,hi,color,v}];
  const aw=(x,w,color,lo=2.63)=>[x,w,'awning',{lo,color}];
  const door=(x,w,f,o)=>part('door',x,w,f,{hi:2.453,...o});
  const pots=(x,w,count)=>[x,w,'pots',{lo:.035,count,bloom:0xb33650}];
  const boxes=(x,w)=>[x,w,'boxes'];
  const flower={plants:5,bloom:0xc14152};
  const mail={wall:pink,lines:.183,
    1:[door(.5,.455,steel),aw(.504,.586,gray,2.559)],
    2:[cage(.5,.489,gold)],3:[arch(.501,.54,white,flower)],
    4:[open(.51,.523,steel,{lo:.698,ac:1})],5:[win(.5,.628,steel)]};
  const site={wall:0x92918a};
  // 每格面寬為全長的十四分之一，兩邊框柱之間另留縫。
  const at=(j,q=.5)=>(13-j+q)/14, w=f=>f/14;
  const unit=(j,kind,c,o)=>kind(at(j),w(.844),c,o);
  const strip=(ids,fn)=>ids.flatMap(j=>fn(j,at(j)));
  const west=[12,11],snack=[10,9],center=[8,7,6],east=[5,4],shops=[3,2,1];
  const long={wall:0xe4dfd1,lines:.167,
    1:[door(at(12),w(.35),steel),aw(at(11),w(.924),green),pots(at(11,.724),w(.412),6),
      door(at(11,.358),w(.458),black),boxes(at(11,.552),w(.259)),boxes(at(7),w(.531)),
      [at(1,.669),w(.575),'roll',{color:steel,lo:.056,hi:2.421}]],
    2:[[at(13),w(.363),'rack',{lo:.895,count:2}],
      ...strip(west,(j,x)=>[arch(x,w(.879),j===12?green:white,flower)]),
      dia(at(10),w(.861),steel),arch(at(9),w(.814),black),
      ...strip(center,(j,x)=>[arch(x,w(.861),white,{...flower,ac:2})]),
      unit(5,arch,white),unit(4,cage,red),...shops.map(j=>unit(j,dia,steel)),unit(0,cage,green)],
    3:[cage(at(13,.3),w(.243),steel),cage(at(13,.704),w(.26),steel),
      ...strip(west,(j,x)=>[arch(x,w(.837),j===12?white:green,flower)]),
      ...snack.map(j=>unit(j,arch,steel)),...center.map(j=>unit(j,arch,white,{hood:green})),
      ...strip(east,(j,x)=>[bay(x,w(.78),white,{lo:1.044}),[x,w(.616),'pots',{lo:.56,z:.216,count:6,bloom:0xb3334b}]]),
      ...shops.map(j=>unit(j,arch,steel)),unit(0,cage,white)],
    4:[unit(13,horiz,white),unit(12,dia,white),unit(11,bay,steel),
      ...snack.map(j=>unit(j,win,white)),...center.map(j=>unit(j,open,white,{dry:true,hood:green})),
      unit(5,arch,gray),unit(4,dia,black),...shops.map(j=>unit(j,horiz,j===2?white:green)),unit(0,dia,black)],
    5:[band(at(13),w(.982),.05,.613,gray),... [.293,.698].map(q=>win(at(13,q),w(.209),steel,{n:1,lo:1.08,hi:2.131})),
      unit(12,dia,white),unit(11,bay,steel),...snack.map(j=>unit(j,open,steel)),
      ...center.map(j=>unit(j,win,steel,{pane:j===7?0x1e262d:0x3d4e53})),
      ...east.map(j=>unit(j,cage,black,{hood:green})),...shops.map(j=>unit(j,cage,white)),unit(0,win,steel,{hood:green})]};
  for(let level=1;level<=5;level++){
    for(let j=0;j<13;j++)long[level].push(band(at(j,0),w(.038),.024,level===1?2.49:3.02,green,.047));
    if(level>1)long[level].push(band(at(12,.963),w(.174),.039,3.014,pink,.029));
  }
  const vent={wall:0x758773,lines:.143,
    1:[band(.251,.498,.019,3.54,0xe2d8bf),door(.258,.387,black,{n:4}),door(.742,.181,steel),aw(.751,.386,green)],
    2:[cage(.249,.425,green),cage(.676,.191,black,{ac:1}),cage(.864,.144,green,{...flower,plants:3,ac:1})],
    3:[cage(.247,.419,white),bay(.752,.352,white,{ac:2})],
    4:[dia(.247,.423,black)],5:[win(.251,.431,steel,{hood:green})]};
  return {
    // d83 左側三段灰捲門，右側是 1465 的半開藍門。
    f92F1464x0:{wall:pink,lines:.185,
      1:[.18,.503,.828].map((x,i)=>[x,.306,'roll',{lo:.071,hi:2.526,color:[0x888d8d,0x959894,0x858b8c][i]}]),
      upper:[win(.521,.196,white,{n:2,lo:.736,hi:2.338}),aw(.521,.269,white,2.424)]},
    f92F1465x0:{inset:.024,wall:pink,lines:.185,
      1:[band(.5,.807,.026,2.76,black),[.5,.796,'roll',{lo:1.416,hi:2.831,color:0x386298}],
        pots(.254,.219,4),boxes(.599,.283)],
      2:[dia(.274,.381,gray),cage(.739,.406,gold)],
      3:[open(.272,.397,steel,{...flower,hood:0xd8aa4f}),arch(.735,.402,white)],
      4:[arch(.271,.399,white,{hood:teal}),open(.738,.387,steel,{ac:1,lo:.692})],
      5:[cage(.279,.395,steel,{n:3}),win(.731,.391,steel,{n:3})]},
    f92F4466x0:{wall:pink,lines:.182,
      1:[band(.467,.823,.025,2.591,black),door(.273,.327,0x887346),aw(.5,.957,gray)],
      2:[cage(.475,.826,gold)],3:[arch(.479,.828,steel,flower)],
      4:[open(.468,.814,white,{rail:pink,lo:.666,ac:1})],
      5:[win(.475,.831,steel,{n:4})]},
    f92F1466x0:mail,
    f92F1468x0:{wall:pink,lines:.179,
      1:[aw(.499,.958,red),door(.197,.247,steel),band(.652,.584,.014,2.545,black),boxes(.6,.423)],
      2:[dia(.5,.879,gold,flower)],3:[arch(.499,.891,black,{ac:2})],
      4:[bay(.493,.819,white)],5:[cage(.489,.861,steel,{hood:green})]},
    f92F1470x0:site,f92F1471x0:site,f92F1472x0:site,f92F1473x0:site,
    f92F340x1:{wall:0x758773,lines:.136,
      1:[band(.5,.991,.024,3.559,jade),part('gate',.438,.67,steel,{hi:2.461}),aw(.778,.347,green)],
      2:[cage(.368,.551,green,{ac:1}),win(.812,.156,white,{n:1,hood:green})],
      3:[win(.368,.573,steel,{n:4}),bay(.811,.216,white,{n:2})]},
    f92F340x5:vent,f92F340x6:long,
    f92F2989x0:{wall:0xa6a39a,
      1:[[.245,.454,'sheet',{color:0x813d37,hi:3.565}],win(.288,.15,black,{lo:1.14,hi:2.245,n:1}),
        [.797,.214,'cabinet'],aw(.372,.703,0x8c433c,2.51)],
      2:[[.635,.682,'sheet',{color:0xd6bd8c,hi:2.935}],win(.557,.278,black,{n:2,lo:.825,hi:2.115})]},
    f92F1446x2:{wall:0xe4ded0,low:0x898b88,
      1:[[.289,.523,'hedge',{brick:false}],aw(.302,.534,0xc4b599,2.064)],
      2:[band(.5,.995,.04,3.01,0x9c9c93),win(.638,.304,black,{pane:0x212831,ac:1,n:2})]}
  };
}

// 只有行業特徵與工地細部另畫。店名交由遊戲招牌，未知名稱的櫥窗沒有招牌。
function nhLaneF92(F,G,gh,top,bf,trim){
  // 1473 的地籍角跨入 1472 右端 11.23 公分，連同工架按剩餘長度排版。
  if(trim==='f92F1472x0'){
    const dx=.12, fit=R=>({L:R.L-dx,face:(x,...p)=>R.face(x+dx,...p),box:(x,...p)=>R.box(x+dx,...p)});
    F=fit(F); G=fit(G);
  }
  // 綠磚短翼的右緣接凹角。裁掉被原地籍包住的貼面。
  const crop=R=>trim!=='f92F340x5'?R:{...R,face(x,v,w,l,h,c){
    const cut=Math.max(0,.027-x+w/2);
    if(w>cut)R.face(x+cut/2,v,w-cut,l,h,c);
  }};
  nhLaneB91(crop(F),crop(G),gh,top,bf,trim);
  const C=n=>[n>>16&255,n>>8&255,n&255], steel=0xafb7b8,wood=0x935d3e,ink=0x222c31,white=0xe9e8de;
  const W=G.L, H=(top-gh)/Math.max(1,bf-1);
  const face=(x,v,w,y,b,c)=>G.face(x,v,w,y,b,C(c));
  const box=(x,v,w,d,y,b,c)=>G.box(x,v,w,d,y,b,C(c));
  const duo=[-1,1];
  function post(x,w,hi){
    face(x,.083,w,.03,hi,0xb65d3e);
    for(let y=.11;y<hi-.06;y+=.107)face(x,.092,w-.005,y,y+.011,0xd69474);
  }
  function table(x,w){
    box(x,.235,w,.291,.748,.806,wood);
    for(const s of duo)box(x+s*w*.39,.215,.073,.155,.025,.747,0x593e30);
  }
  // 臨街鋼窗、取餐窗、陳列架。依槽位決定門向，保留上方燈箱空間。
  function store(j,frame,accent,kind){
    const w=W/14,x=w*(j+.5),top=gh-1.12, side=j===1?1:-1;
    const span=j===1?.298:.91,mid=j===1?x+w*.29:x;
    face(mid,.063,w*span,.036,top,frame);
    const pane=(w*span-.09)/(j===1?2:6);
    for(let i=0;i<(j===1?2:6);i++){
      const u=mid+w*span/2-.045-pane*(i+.5);
      face(u,.075,pane-.044,.095,top-.052,i%2?0x354650:0x28383e);
      face(u,.083,pane-.051,top-.391,top-.069,0x617278);
      face(u,.095,pane-.031,top-.425,top-.389,frame);
      if(i===1||i===2)face(u-pane*.32,.104,.022,.167,top-.459,0x657880);
    }
    for(const s of duo)face(mid+s*w*span*.492,.111,.093,.052,top,j===13?white:frame);
    face(mid,.123,w*span-.08,top-.071,top-.022,accent);
    if(j===1)return;
    const door=x+side*w*.294;
    face(door,.116,1.162,.04,2.227,frame);
    face(door,.126,1.016,.127,2.151,0x415460);
    for(const s of duo)box(door+s*.073,.158,.026,.044,.801,1.39,steel);
    if(kind==='table'){table(x+w*.16,1.839);return;}
    if(kind==='stock'){
      for(let i=-2;i<=2;i++)for(let l=0;l<3;l++){
        const u=x+w*.1+i*.512,y=.166+l*.526;
        box(u,.179,.497,.146,y,y+.501,i%2?0xb68b61:0x9c7655);
        face(u,.26,.071,y+.027,y+.49,0xdbc4a1);
        face(u+.117,.267,.137,y+.266,y+.409,white);
      }
      return;
    }
    const u=x+.119*w, counter=w*.512;
    box(u,.169,counter,.161,.062,.853,kind==='nails'?0x63515d:frame);
    box(u,.214,counter+.075,.274,.854,.926,accent);
    face(u,.261,counter-.071,.118,.762,kind==='take'?white:wood);
    for(const s of duo)face(u+s*(counter*.5-.035),.286,.048,.932,2.028,steel);
    box(u,.199,counter+.049,.177,2.022,2.081,frame);
    if(kind==='take')face(u,.292,counter-.077,1.913,2.035,white);
    const n=kind==='nails'?13:kind==='tea'?8:4;
    for(let i=0;i<n;i++){
      const q=u+counter*.84*((i+.5)/n-.5);
      if(kind==='nails'||kind==='tea'){
        const h=kind==='tea'?1.206:1.061,b=kind==='tea'?.163:.086;
        box(q,.226,b,.091,.928,h,kind==='tea'?(i%2?0xd8b581:0x8f5c3f):[0xb5585e,0xdcafb0,0x9b7c9c][i%3]);
        face(q,.284,b+.011,h-.02,h+.052,kind==='tea'?white:ink);
      }else{
        box(q,.221,.478,.165,.933,1.001,steel);
        face(q,.311,.436,1.002,1.064,[0xbc7645,0x789455,0xc29459,0xdbc28f][i]);
      }
    }
  }
  if(trim==='f92F340x6'){
    store(13,ink,white,'table');
    for(const s of duo)post(W*(12.5+s*.194)/14,.174,2.539);
    store(10,white,0x8a9091,'take');store(9,0xdac39e,white,'take');
    store(8,0xceb88d,0xe3cfb2,'table');
    face(W*7.5/14,.06,W*.061,.04,2.519,ink);
    store(6,0x6b3930,0xb22b23,'table');store(5,ink,white,'nails');
    store(4,0x275886,wood,'table');store(3,0xe6542a,white,'stock');
    store(2,0x15355c,0xc3a15c,'tea');store(1,0x663b7f,white,'door');
    store(0,0x972722,0xf0c34a,'table');
  }
  if(trim==='f92F340x5'){
    table(W*.212,1.583);
    face(W*.249,.169,W*.449,2.52,3.223,0xb32925);
    for(const y of [2.54,3.145])face(W*.249,.18,W*.441,y,y+.051,0xf4c541);
    box(W*.453,.248,.115,.412,1.977,3.309,0xe5b537);
    const u=W*.554;
    box(u,.149,.277,.174,.72,gh-.016,steel);
    box(u,.187,.792,.318,1.937,2.249,0x878f8c);
    for(let j=0;j<5;j++)face(u,.356,.693,1.969+j*.051,1.986+j*.051,ink);
    for(let l=1;l<bf;l++){
      const y=gh+(l-1)*H;
      F.box(u,.149,.277,.174,y+.005,y+H-.015,C(steel));
      for(const t of [.337,.791]) F.box(u,.157,.309,.186,y+t*H,y+t*H+.04,C(0x777f80));
    }
  }
  if(trim==='f92F1465x0')for(const s of duo)post(W*(.5+.451*s),W*.083,2.894);
  if(trim==='f92F1466x0')for(let j=0;j<5;j++){
    const y=.971+j*.154;
    box(W*.79,.128,.377,.127,y,y+.143,steel);
    face(W*.79,.207,.266,y+.071,y+.101,ink);
  }
  if(trim==='f92F2989x0'){
    for(let j=0;j<9;j++)face(W*(.063+j*.051),.086,W*.048,.12,2.37,j%2?wood:0x77523d);
    face(W*.285,.098,.607,1.239,2.168,ink);
  }
  if(/^f92F147[0-3]x0$/.test(trim)){
    const green=trim==='f92F1471x0'||trim==='f92F1470x0';
    for(let i=0;i<27;i++){
      const u=W*(i+.5)/27,t=green&&i>13;
      face(u,.092,W*.996/27,.026,t?3.285:2.091,t?0x225241:white);
      face(u,.107,W*.323/27,.031,t?3.269:2.079,t?0x396d56:steel);
    }
    face(W/2,.041,W-.07,.11,gh-.285,ink);
    for(const i of [.046,.521,.95])box(W*i,.063,.196,.083,.034,gh-.106,0x959589);
    if(green)for(const i of [.083,.917])box(W*i,.159,.111,.079,2.161,2.285,0xea6827);
    for(let l=2;l<=bf;l++){
      const y=gh+(l-2)*H;
      F.face(W*.5,.039,W-.082,y+.025,y+H-.211,C(l===2?ink:l%2?0x237ac0:0x2370b1));
      for(const i of [.05,.5,.95])F.box(W*i,.116,l===2?.224:.055,.165,y+.011,y+H-.009,C(l===2?0x948f86:steel));
      F.box(W/2,.196,W-.049,.339,y+H-.222,y+H-.054,C(0x8f9390));
      if(l<3)continue;
      for(let k=0;k<14;k++)F.face(W*(k+.5)/14,.052,.017,y+.025,y+H-.236,C(0x408bba));
      // 工層牌用短橫直條，依實際模型層數排列，白底藍字。
      if(trim==='f92F1470x0'||trim==='f92F1472x0'){
        const u=W*(trim==='f92F1470x0'?.346:.66),t=y+1.235;
        F.box(u,.147,.53,.071,t,t+.685,C(white));
        const strokes=['abgcd','bcfg','afgcd'][l-3];
        for(const [letter,dx,dy,b,h] of [
          ['a',0,.548,.274,.049],['g',0,.312,.274,.05],['d',0,.079,.274,.049],
          ['b',-.11,.365,.052,.18],['c',-.11,.131,.052,.178],['f',.11,.365,.052,.18]]){
          if(strokes?.includes(letter))F.face(u+dx,.195,b,t+dy,t+dy+h,C(0x185590));
        }
      }
      for(const k of [.174,.338,.668,.833])for(const z of [.174,.528,.814]){
        const u=W*k,b=y+z*H;
        for(let j=-1;j<=1;j++)F.face(u,.069,j?.051:.087,b+j*.025,b+j*.025+.024,C(ink));
      }
    }
  }
}
