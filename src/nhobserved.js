// 臨街二樓以上。高度以樓層為單位，沿用同一塊牆的幾何和材質。
// 一面牆最多 124 個四邊形。立體線腳從低樓層開始，遠處改用正面色帶。
export function nhObservedWall(F,G,gh,top,bf,seed,style,hex) {
  const L=F.L, m=L/2, n=Math.min(40,bf-1), s=Math.abs(seed|0);
  if (n<1 || L<2 || top<=gh+.2) return;
  const base=gh+.035, dy=(top-base)/n, rgb=parseInt(hex,16);
  const wall=[rgb>>16&255,rgb>>8&255,rgb&255];
  const mix=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t));
  const white=[243,241,228], steel=[170,183,182], dark=[43,53,58];
  const shade=mix(wall,dark,.38), lit=mix(wall,white,.44);
  const glass=[57,83,93], sky=[115,152,161];
  let left=124;
  function panel(x,d,w,lo,hi,c) {
    F.face(x,d,w,base+dy*lo,base+dy*hi,c);
    left--;
  }
  function slab(x,d,w,lo,hi,c) {
    F.box(x,d/2,w,d,base+dy*lo,base+dy*hi,c);
    left-=5;
  }
  // 窗柱跨層共用，水平樓板畫在窗柱前面。
  function frames(x,w,count,depth,c) {
    for (let j=1;j<count;j++) panel(x-w/2+j*w/count,depth,.073,0,n,c);
  }
  const bays=Math.min(18,Math.max(2,Math.round(L/1.85)));
  const side=s%2 ? 1 : -1;
  panel(m,.036,L,0,n,wall);

  if (style==='glass' || style==='office') {
    const office=style==='office', rim=office ? mix(wall,white,.77) : steel;
    const tint=office ? mix(glass,sky,.25) : mix([14,64,78],wall,.27);
    // 玻璃反射分成相鄰的深淺直帶。商辦另有外挑的白色窗台及兩端石材框。
    // 兩端框與屋頂用 15 格，逐層保留兩條橫帶，其餘給直框及玻璃。
    const cols=Math.min(bays,Math.floor((left-15-2*n+1)/2)), step=L/cols;
    for (let i=0;i<cols;i++) {
      const t=(s+i*7+Math.floor(i/3)*11)%13;
      panel((i+.5)*step,.057,step-.045,0,n,mix(tint,sky,t*.025));
    }
    frames(m,L,cols,.076,office ? dark : mix(tint,steel,.45));
    for (const k of [-1,1]) slab(m+k*(m-.105),.26,.21,0,n,rim);
    slab(m,.34,L,n-.095,n,rim);
    for (let i=0;i<n;i++) {
      const spare=left-2*(n-i);
      if (office && spare>=4) slab(m,.36,L,i,i+.235,rim);
      else panel(m,.12,L,i,i+(office ? .235 : .11),office ? rim : dark);
      panel(m,.105,L-.42,i+(office ? .235 : .11),i+(office ? .28 : .135),office ? shade : steel);
      if (left>2*(n-i-1)) {
        const w=step*(1+(i+s)%(cols-1));
        panel(side>0 ? w/2 : L-w/2,.068,w-.08,i+.66,i+.84,mix(tint,sky,.48));
      }
    }
    return;
  }

  if (style==='shop') {
    // 挑高展示窗、暖光層架，旁邊是有立體外框的圖案廣告牆。
    const aw=Math.min(6,L*.37), w=L-aw, x=m-side*aw/2, a=m+side*w/2;
    const ad=s%2 ? [171,59,43] : [28,107,114], gold=[244,179,77];
    const h=Math.min(n,2);
    panel(x,.064,w-.12,.08,n-.08,glass);
    panel(x,.08,w-.16,.13,n-.22,mix(sky,glass,.4));
    for (let i=0;i<h;i++) {
      panel(x,.099,w-.2,i+.14,i+.29,dark);
      panel(x,.099,w-.2,i+.69,i+.72,white);
      for (let j=0;j<Math.min(8,bays);j++) {
        const step=(w-.24)/Math.min(8,bays);
        panel(x-w/2+.12+(j+.5)*step,.115,step*.64,i+.21,i+.36+((s+j*3+i)%5)*.053,
          [lit,gold,ad,white][(s+j+i)%4]);
      }
      slab(x,.33,w,i,i+.085,shade);
    }
    frames(x,w,bays,.15,steel);
    slab(a,.29,aw,0,h,dark);
    panel(a,.31,aw*.92,.045,h-.045,ad);
    // 復古日出海報，分層的太陽和城市剪影。
    for (let j=-3;j<=3;j++) {
      panel(a,.33,aw*.53*Math.sqrt(1-j*j/12.25),h*(.34+j*.075),h*(.415+j*.075),gold);
    }
    for (let j=-3;j<=3;j++) {
      const u=a+j*aw*.122;
      panel(u,.35,aw*.123,.05,h*(.17+((s+j+3)*5%7)*.026),dark);
      panel(u,.37,aw*.055,h*.093,h*.117,white);
    }
    slab(m,.44,L,n-.08,n,lit);
    for (let i=h;i<n;i++) panel(m,.17,L,i,i+.19,wall);
    return;
  }

  if (style==='tile') {
    // 老公寓的鋁窗大小不一，外推鐵窗、百葉冷氣和小瓷磚窗台各戶不同。
    const count=Math.max(1,Math.min(6,Math.round(L/3.5),Math.floor((left-6)/(3*n))));
    const w=L/count;
    if (left>=3*count*n+5) slab(m,.29,L,n-.065,n,lit);
    else panel(m,.29,L,n-.065,n,lit);
    for (let i=0;i<n;i++) for (let j=0;j<count;j++) {
      const k=(s+5*i+j*3+i*j)%7, u=(j+.5)*w, x=u+(k%3-1)*w*.03;
      const f=w*(.66+.055*(k%4)), lo=i+.21+.035*(k%3), hi=i+.82;
      const spare=left-3*((n-i)*count-j);
      panel(x,.066,f+.15,lo-.035,hi+.03,k%2 ? steel : shade);
      panel(x,.087,f,lo,hi,k===2 ? [174,153,124] : k%2 ? glass : [77,102,111]);
      panel(x,.112,.071,lo,hi,lit);
      if (spare>=2) {
        panel(u,.052,w-.03,i+.03,i+.064,shade);
        panel(x,.121,f+.16,lo-.055,lo-.026,lit);
      }
      if (spare>=10 && (k===1 || k===4)) {
        const a=x+side*(f/2-.43);
        slab(a,.43,.8,lo,lo+.19,white);
        for (let t=0;t<3;t++) panel(a,.45,.64,lo+.04+t*.045,lo+.062+t*.045,dark);
      } else if (spare>=8 && k!==2) {
        const c=k%2 ? dark : white;
        for (const t of [-2,-1,1,2]) panel(x+t*f/5,.186,.048,lo,hi,c);
        for (const t of [.24,.72]) panel(x,.2,f,lo+t*(hi-lo),lo+t*(hi-lo)+.018,c);
        if (spare>=13) slab(x,.35,f+.21,hi+.02,hi+.055,lit);
      }
    }
    // 二樓窗下露出的方磚填縫。只加在靠近行人的位置。
    if (left>=5) {
      const c=mix(wall,shade,.5), step=L/Math.ceil(L/.18);
      for (let i=1;i<=3;i++) panel(m,.06,L,i*.044,i*.044+.005,c);
      const joints=Math.min(24,left,Math.floor(L/step)-1);
      for (let j=0;j<joints;j++) panel(m+(j-(joints-1)/2)*step,.062,.016,.012,.17,c);
    }
    return;
  }

  const brick=style==='brick';
  const trim=brick ? mix(wall,[139,61,45],.62) : mix(wall,[239,208,194],.61);
  const rail=brick ? dark : [45,103,83], mint=[163,205,177];
  const w=brick ? L-.44 : Math.min(L-.44,7.6);
  const x=brick ? m : m+side*(L-w-.44)*.23;
  // 陽台後方落地窗與兩側磁磚窗間牆。
  panel(m,.06,L-.24,0,n,trim);
  panel(x,.081,w,0,n,glass);
  frames(x,w,Math.min(9,Math.max(2,Math.round(w/1.6))),.1,steel);
  for (const k of [-1,1]) panel(x+k*(w/2+.08),.14,.16,0,n,lit);
  if (!brick && L-w>2) {
    for (const k of [-1,1]) {
      const edge=x+k*w/2, span=k<0 ? edge : L-edge;
      panel(edge+k*span/2,.083,span*.62,0,n,sky);
    }
  }
  panel(m,.16,L,n-.075,n,lit);
  const per=Math.min(brick ? 4 : 6,Math.floor(left/n));
  for (let i=0;i<n;i++) {
    // 先替後面每層預留欄杆和樓板，額外細節集中在低樓層。
    const spare=left-per*(n-i);
    if (brick) {
      // 整排連續的紅磚矮牆，上緣壓頂與深色鐵扶手。
      if (spare>=4) slab(x,.74,w,i,i+.195,trim);
      else panel(x,.72,w,i,i+.195,trim);
      panel(x,.76,w,i+.195,i+.221,lit);
      if (per>=3) panel(x,.735,w,i+.31,i+.34,rail);
      if (per>=4) panel(x,.115,w,i+.86,i+1,shade);
      if (spare>=9) {
        for (let j=-2;j<=2;j++) panel(x+j*(w-.1)/4,.745,.062,i+.21,i+.32,rail);
      }
      if (spare>=12) for (let j=1;j<=3;j++) panel(x,.755,w,i+j*.045,i+j*.045+.009,shade);
    } else {
      // 立面介面限用平行板。由寬到窄逐層外推，模擬弧形花台的輪廓和淡綠線腳。
      if (spare>=4) slab(x,.44,w,i,i+.18,lit);
      else panel(x,.39,w,i,i+.18,lit);
      if (per>=4 && spare>=17) slab(x,.68,w*.84,i+.012,i+.174,trim);
      else if (per>=4) panel(x,.68,w*.84,i+.012,i+.18,trim);
      if (per>=5) panel(x,.89,w*.58,i+.022,i+.18,lit);
      panel(x,.91,w*.62,i+.15,i+.195,mint);
      if (per>=3) panel(x,.90,w*.68,i+.305,i+.33,rail);
      if (per>=6) panel(x,.94,w*.46,i+.19,i+.255,[76,133,72]);
      if (spare>=8) {
        for (const k of [-1,1]) {
          panel(x+k*w*.325,.69,w*.34,i+.15,i+.195,mint);
          panel(x+k*w*.33,.71,.065,i+.19,i+.315,rail);
        }
      }
      if (spare>=13) slab(x,.86,w*.55,i+.055,i+.146,lit);
      if (spare>=20) {
        for (let j=-1;j<=1;j++) panel(x+j*.13*w,.96,w*.1,i+.21,i+.27+.026*((s+i+j+1)%3),rail);
      }
    }
  }
  if (!brick) {
    // 逐層隔開兩翼的窗帶。
    for (let i=0;i<n && left>0;i++) panel(m,.125,L,i,i+.166,lit);
  }
}

// 瑞光路汽車展間。門框、玻璃和花槽跟著一樓退縮，框頂留在原招牌下方。
export function nhShowroom(F,G,gh,top) {
  const H=Math.min(gh-1.10,top), count=Math.max(1,Math.round(G.L/5)), span=G.L/count;
  if (H<1.9 || span<2.4) return;
  const blue=[133,160,170], white=[242,244,241], silver=[185,197,202], edge=[112,131,140], ink=[29,43,51];
  const width=span-.06, frame=Math.min(.21,width*.052), clear=width-2*frame;
  const h=H-frame, radius=Math.min(.54,clear*.15,h*.24);
  for (let j=0;j<count;j++) {
    const m=(j+.5)*span, half=clear/2;
    const door=Math.min(1.62,clear*.38), entry=m-half+door/2, view=m+door/2;
    const pane=clear-door, split=m-half+door;
    // 落地窗內的天花燈帶、街景反光和低矮展示台。
    G.face(m,.45,clear,.045,h,ink);
    G.face(m,.465,clear-.04,.12,h-.05,[48,78,91]);
    G.face(m,.48,clear-.04,h*.59,h-.06,[84,123,137]);
    G.face(view,.495,pane-.12,h*.74,h*.92,[102,142,153]);
    G.face(view,.51,pane*.72,h*.84,h*.86,white);
    G.face(view,.50,pane-.06,.08,.24,edge);
    // 展示窗後的車頭輪廓，保留入口的視線。
    if (pane>2.1) {
      const w=Math.min(1.95,pane*.82);
      G.face(view,.514,w*.58,.92,1.31,silver);
      G.face(view,.526,w*.69,.91,1.25,ink);
      G.face(view,.54,w,.35,.9,blue);
      G.face(view,.55,w*.89,.84,.99,silver);
      G.face(view,.56,w*.51,.44,.69,ink);
      for (const k of [-1,1]) {
        G.face(view+k*w*.39,.525,w*.16,.24,.43,ink);
        G.face(view+k*w*.35,.57,w*.19,.72,.80,[214,244,248]);
      }
    }
    G.face(split,.59,.07,.055,h,ink);
    G.face(entry,.59,.036,.055,h,silver);
    G.face(entry,.58,door-.06,h*.8,h*.8+.045,blue);
    for (const k of [-1,1]) G.box(entry+k*.078,.61,.032,.065,.78,1.25,white);
    G.face(m,.595,clear,.045,.12,silver);

    // 白銀包板的內外圓角同心，按圓弧切成窄橫片，側柱和頂梁有實際厚度。
    const r=radius+frame, spring=H-r, inset=half-radius, lip=frame*.3;
    for (const k of [-1,1]) {
      const x=m+k*(half+frame/2);
      G.box(x,.335,frame,.67,.025,spring,white);
      G.face(x-k*frame*.35,.684,lip,.025,spring,silver);
    }
    G.box(m,.335,2*inset,.67,h,H,white);
    G.face(m,.684,2*inset,h,h+lip,silver);
    // 在內緣和銀邊的切點分段，使弧線與橫梁相接。
    const cut=i=>i<=8 ? radius*i/8 : radius+lip+(frame-lip)*(i-9)/3;
    for (let i=0;i<12;i++) {
      const a=cut(i), b=cut(i+1), y=(a+b)/2, outer=Math.sqrt(r*r-y*y);
      const inner=Math.sqrt(Math.max(0,radius*radius-y*y));
      const lo=spring+a, hi=spring+b, band=Math.sqrt(Math.max(0,(radius+lip)**2-y*y))-inner;
      for (const k of [-1,1]) {
        G.face(m+k*(inset+(outer+inner)/2),.67,outer-inner,lo,hi,white);
        if (band>0) G.face(m+k*(inset+inner+band/2),.684,band,lo,hi,silver);
      }
    }

    // 矮綠籬只放在展示窗外，雙扇門前保持淨空。
    const bed=pane-.18;
    G.box(view,.55,bed,.28,.025,.21,silver);
    G.box(view,.56,bed-.06,.25,.21,.41,[45,95,63]);
    const bushes=Math.max(3,Math.round(bed/.47)), step=(bed-.08)/bushes;
    for (let i=0;i<bushes;i++) {
      const x=view+(i+.5-bushes/2)*step;
      G.face(x,.698,step-.008,.32,.46+.035*((i+2*j)%3),i%2 ? [75,128,71] : [89,143,76]);
    }
  }
}
