// 臨街二樓以上。高度以樓層為單位，沿用同一塊牆的幾何和材質。
// 一面牆最多 124 個四邊形。立體線腳從低樓層開始，遠處改用正面色帶。
export function nhObservedWall(F,G,gh,top,bf,seed,style,hex,detail='',capStart=0) {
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

  if (style==='tile' && detail==='crown') {
    // 文德路 174 號對街。兩列暗窗跨層共用，三段往外收窄，側面留出折角。
    const tile=mix(wall,[243,243,238],.8), eave=[200,195,181], joint=[193,195,190];
    const pane=[41,54,61], panes=[[72,88,94],[56,70,76],pane], cap=[60,62,62], core=L*.154;
    panel(m,.036,L,0,n,tile);
    for (const k of [-1,1]) {
      const x=m+k*L*.255;
      for (let j=0;j<3;j++) {
        const back=.018+j*.16, front=.25+j*.21;
        F.box(x,(back+front)/2,L*(.32-.044*j),front-back,
          base+dy*.12,top-dy*(.09+.012*j),panes[j]);
        left-=5;
      }
      for (const t of [-1,1]) panel(x+t*L*.039,.685,.056,.14,n-.13,steel);
    }

    // 梯間從二樓連到屋頂以上，背面退入牆內，避免與女兒牆重疊。
    const rise=Math.min(1.95,dy*.63), spring=top+rise*.54, r=Math.min(core*.22,rise*.25);
    F.box(m,.38,core,1.04,base,top+rise,tile);
    F.box(m,.38,core*1.13,1.2,top+rise,top+rise+.17,cap);
    left-=10;
    for (const k of [-1,1]) panel(m+k*core*.435,.915,.055,0,n,eave);
    F.face(m,.918,2*r,top+rise*.16,spring,pane);
    for (let j=0;j<5;j++) {
      const a=j*Math.PI/10, b=(j+1)*Math.PI/10;
      F.face(m,.918,2*r*Math.cos((a+b)/2),spring+r*Math.sin(a),spring+r*Math.sin(b),pane);
    }
    F.face(m,.934,.046,top+rise*.16,spring+r,steel);
    left-=7;

    // 留足每層檐板，再交錯安裝冷氣。高樓先省略上層的厚度和磚縫。
    for (let i=0;i<Math.min(3,n) && left>=n+8;i++) {
      const x=m+(i%2 ? -side : side)*L*.4575, w=Math.min(.84,L*.073);
      const lo=i+.25+.08*((i+s)%3);
      slab(x,.45,w,lo,lo+.17,white);
      for (const t of [.045,.096]) panel(x,.465,w*.79,lo+t,lo+t+.028,dark);
    }
    for (let i=0;i<=n;i++) {
      const lo=Math.max(0,i-.16), hi=Math.min(n,i+.19);
      if (left>=n-i+5) slab(m,.76,L-.035,lo,hi,eave);
      else panel(m,.76,L-.035,lo,hi,eave);
    }
    for (let i=0;i<n && left>0;i++) panel(m,.924,core*.48,i+.41,i+.72,pane);
    if (left>=4) for (const k of [-1,1]) for (const t of [1,2])
      panel(m+k*(m-t*L*.085/3),.05,.016,0,n,joint);
    for (let i=0;i<n && left>=4;i++) for (let j=1;j<=4;j++) {
      const y=i+.19+j*.13;
      panel(m,.063,L,y,y+.005,joint);
    }
    return;
  }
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
    // 側框各退 12 毫米，頂端接到壓頂下緣，正面仍在 .26。背面錯開樓板。
    for (const k of [-1,1]) {
      F.box(m+k*(m-.111),.136,.198,.248,base,base+dy*(n-.095),rim);
      left-=5;
    }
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

  if (style==='tile' && detail==='bay') {
    // 文德路 32 號一帶。鋁窗和分戶磚條跨層共用，窗間牆蓋住玻璃的上下緣。
    const count=Math.min(5,Math.max(1,Math.round(L/4))), w=L/count, f=w*.71;
    const brown=[91,58,46], green=[42,119,91], strip=Math.min(.42,w*.14);
    for (let j=0;j<count;j++) {
      const x=(j+.5)*w;
      panel(x,.06,f+.13,0,n,steel);
      panel(x,.078,f,0,n,(s+j)%2 ? glass : [78,100,108]);
      frames(x,f,3,.095,steel);
    }
    for (let i=0;i<=n;i++) panel(m,.115,L,Math.max(0,i-.18),Math.min(n,i+.23),wall);
    for (let j=0;j<=count;j++) {
      const x=j===0 ? strip/2 : j===count ? L-strip/2 : j*w;
      panel(x,.132,strip,0,n,brown);
      panel(x+.26*strip,.146,.025,0,n,[132,93,69]);
    }

    // 冷氣避開窗籠底座，左右及安裝高度錯開。每台七面，至少留一座完整窗籠。
    for (let i=0;i<Math.min(n,4) && left>=33;i++) {
      const j=(s+i+1)%count, dir=i%2 ? -side : side;
      const x=(j+.5)*w+dir*(f/2-.44), lo=i+.024+(count>1 && i%2 ? .095 : 0);
      slab(x,.445,.8,lo,lo+.164,white);
      for (const y of [.045,.098]) panel(x,.46,.63,lo+y,lo+y+.028,dark);
    }
    // 上棚、底托與兩支外角柱都是實體，鐵條間仍可見後方玻璃。每座 26 面。
    for (let i=0;i<Math.min(n,3) && left>=26;i++) {
      const x=((s+i)%count+.5)*w, lo=i+.23, hi=i+.82;
      slab(x,.53,f+.18,lo-.035,lo,steel);
      slab(x,i===2 ? .54 : .72,f+.22,hi,hi+.044,i===2 ? steel : green);
      for (const k of [-1,1]) {
        F.box(x+k*(f/2+.026),.466,.052,.08,base+dy*lo,base+dy*hi,steel);
        left-=5;
      }
      for (const k of [-3,-1,1,3]) panel(x+k*f/8,.486,.042,lo,hi,white);
      for (const y of [.37,.68]) panel(x,.504,f+.04,i+y,i+y+.019,white);
    }
    return;
  }

  // 只在有街景記錄的住宅加細節。先扣掉必畫的窗和樓板，再決定突出物的厚度。
  const awning=detail==='green' || detail==='stripe' ? [42,119,91] : detail==='blue' ? [53,109,158] :
    detail==='red' ? [169,66,52] : null;
  const cage=detail==='cage' || detail==='stripe', aluminum=detail==='dark';
  function windowDetail(x,w,lo,hi,balcony,budget) {
    if (detail==='stripe' && budget>=7) {
      // 陽光街 92 巷的綠色採光罩下方有一整排白色窗籠。
      panel(x,.52,w,hi,hi+.055,awning);
      panel(x,.46,w,lo,lo+.024,white);
      panel(x,.46,w,lo+(hi-lo)*.52,lo+(hi-lo)*.52+.018,steel);
      const bars=Math.min(8,budget-3);
      for (let j=0;j<bars;j++) panel(x+(j/(bars-1)-.5)*(w-.08),.45,.042,lo,hi,white);
    } else if (awning && budget>0) {
      const depth=balcony ? .96 : .64;
      if (budget<5) panel(x,depth,w,hi,hi+.055,awning);
      else {
        slab(x,depth,w,hi,hi+.055,awning);
        if (budget>=6) panel(x,depth+.014,w,hi,hi+.018,mix(awning,dark,.45));
        if (budget>=8) for (const k of [-1,1])
          panel(x+k*w*.42,depth-.06,.052,hi-.085,hi,steel);
      }
    } else if (cage && budget>=2) {
      // 鐵窗在玻璃外，陽台鐵窗從扶手接到上樑。
      const d=balcony ? .88 : .32, bars=Math.min(14,Math.ceil(w/.32),budget-2);
      for (let j=0;j<bars;j++) panel(x+((j+.5)/bars-.5)*w,d,.043,lo,hi,white);
      panel(x,d+.015,w,lo,lo+.025,white);
      panel(x,d+.015,w,hi-.025,hi,white);
      if (budget>=bars+7) slab(x,d+.035,w,hi,hi+.028,steel);
    } else if (aluminum && budget>0) {
      const y=hi-(hi-lo)*.29;
      panel(x,.13,w,y,y+.024,dark);
      if (budget>=3) for (const k of [-1,1])
        panel(x+k*(w/2-.035),.149,.07,lo,hi,dark);
    }
  }

  if (style==='tile') {
    // 老公寓的鋁窗大小不一，外推鐵窗、百葉冷氣和小瓷磚窗台各戶不同。
    const count=Math.max(1,Math.min(6,Math.round(L/3.5),Math.floor((left-6)/(3*n))));
    const w=L/count;
    if (left>=3*count*n+5) slab(m+capStart/2,.29,L-capStart,n-.065,n,lit);
    else panel(m,.29,L,n-.065,n,lit);
    for (let i=0;i<n;i++) for (let j=0;j<count;j++) {
      const k=(s+5*i+j*3+i*j)%7, u=(j+.5)*w, x=u+(k%3-1)*w*.03;
      const f=w*(.66+.055*(k%4)), lo=i+.21+.035*(k%3), hi=i+.82;
      let spare=left-3*((n-i)*count-j);
      panel(x,.066,f+.15,lo-.035,hi+.03,aluminum ? dark : k%2 ? steel : shade);
      panel(x,.087,f,lo,hi,k===2 ? [174,153,124] : k%2 ? glass : [77,102,111]);
      panel(x,.112,.071,lo,hi,aluminum ? dark : cage ? white : lit);
      if (awning || cage || aluminum) {
        windowDetail(x,awning ? f+.21 : f,lo,hi+.02,false,spare);
        spare=left-3*((n-i)*count-j-1);
      }
      if (spare>=2) {
        panel(u,.052,w-.03,i+.03,i+.064,shade);
        panel(x,.121,f+.16,lo-.055,lo-.026,lit);
      }
      if (!cage && spare>=10 && (k===1 || k===4)) {
        const a=x+side*(f/2-.43);
        slab(a,.43,.8,lo,lo+.19,white);
        for (let t=0;t<3;t++) panel(a,.45,.64,lo+.04+t*.045,lo+.062+t*.045,dark);
      } else if (!cage && !aluminum && spare>=8 && k!==2) {
        const c=k%2 ? dark : white;
        for (const t of [-2,-1,1,2]) panel(x+t*f/5,.186,.048,lo,hi,c);
        for (const t of [.24,.72]) panel(x,.2,f,lo+t*(hi-lo),lo+t*(hi-lo)+.018,c);
        if (!awning && spare>=13) slab(x,.35,f+.21,hi+.02,hi+.055,lit);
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
  const balcony=style==='balcony';
  const trim=brick ? mix(wall,[139,61,45],.62) : mix(wall,[239,208,194],.61);
  const rail=brick ? dark : [45,103,83], mint=[163,205,177];
  const w=brick ? L-.44 : Math.min(L-.44,7.6);
  const x=brick ? m : m+side*(L-w-.44)*.23;
  // 陽台後方落地窗與兩側磁磚窗間牆。
  panel(m,.06,L-.24,0,n,trim);
  panel(x,.081,w,0,n,glass);
  frames(x,w,Math.min(9,Math.max(2,Math.round(w/1.6))),.1,balcony && aluminum ? dark : steel);
  for (const k of [-1,1]) panel(x+k*(w/2+.08),.14,.16,0,n,lit);
  if (!brick && L-w>2) {
    for (const k of [-1,1]) {
      const edge=x+k*w/2, span=k<0 ? edge : L-edge;
      panel(edge+k*span/2,.083,span*.62,0,n,sky);
    }
  }
  panel(m,.16,L,n-.075,n,lit);
  if (balcony && (awning || cage || aluminum)) {
    // 跨層窗柱已畫好。每層至少留兩面給樓板和花台，先做靠街的兩層。
    for (let i=0;i<Math.min(2,n);i++)
      windowDetail(x,w,i+.33,i+.855,true,left-2*n);
  }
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

// 住宅一樓只用退縮後的 G。由呼叫端選住宅牆，detail 延續樓上的棚色和窗框。
export function nhHomeFront(G,gh,seed,detail) {
  const L=G.L, s=Math.abs(seed|0);
  if (L<1 || gh<2.3) return;
  const ink=[44,54,57], steel=[164,173,172], pale=[219,222,214], glass=[58,82,87];
  const bay=detail==='bay', cage=detail==='cage', dark=detail==='dark';
  const frame=bay ? [95,69,56] : dark ? [47,54,59] : [102,114,115];
  const hood=detail==='green' || bay ? [43,116,88] : detail==='blue' ? [53,103,151] :
    cage ? steel : dark ? ink : [93,122,119];
  const wall=bay ? [217,202,180] : s%3 ? [208,205,194] : [193,202,194];
  // 蓋住原牆貼圖和店招底色，兩端留縫。最外緣是門頂雨棚的滴水邊。
  G.box(L/2,.056,L-.018,.09,.008,gh-.018,wall);
  G.face(L/2,.113,L-.03,.015,.37,frame);
  const pos=u=>s%2 ? L-u : u;
  const h=Math.min(2.36,gh-.24), edge=.105;
  const win=L>=1.85 ? Math.min(.91,L*.22) : 0;
  const door=Math.min(1.19,L-2*edge,Math.max(.88,L*.26));
  const entry=edge+(win ? win+.13 : 0), x=pos(entry+door/2);
  const start=entry+door+.16, width=L-edge-start;

  // 多扇捲門共用水平折紋，門軌壓在折紋前面。
  if (width>=.84) {
    const mid=pos(start+width/2), n=Math.min(6,Math.ceil(width/3.8));
    const high=Math.min(gh-.25,h+.28);
    G.face(mid,.126,width,.022,high,ink);
    G.face(mid,.138,width-.12,.064,high-.12,s%3 ? [143,149,149] : [156,159,154]);
    if (detail==='stripe') {
      G.face(mid,.142,width-.12,.064,high-.12,[32,78,67]);
      G.face(mid,.146,width-.12,high*.37,high*.78,[147,43,47]);
    }
    for (let j=1;j<=12;j++) {
      const y=.06+(high-.2)*j/13;
      G.face(mid,.151,width-.13,y,y+.024,[99,108,110]);
    }
    G.face(mid,.164,width-.1,.065,.132,steel);
    for (let j=1;j<n;j++) G.face(pos(start+width*j/n),.176,.105,.025,high,frame);
  }

  // 鋼門上半為磨砂窄玻璃，下半有壓花板，門把靠門縫。
  G.face(x,.128,door,.018,h,frame);
  G.face(x,.141,door-.106,.058,h-.066,dark ? [86,95,98] : steel);
  G.face(x,.153,door-.24,.17,.79,frame);
  G.face(x,.166,door-.30,.21,.75,dark ? ink : steel);
  G.face(x,.156,door-.26,.94,h-.22,glass);
  for (const k of [-1,1]) G.face(x+k*door*.12,.169,.032,.94,h-.22,pale);
  G.face(pos(entry+door-.102),.193,.044,.83,1.17,ink);
  const canopy=door+.16;
  G.box(x,.185,canopy,.198,h+.056,h+.146,hood);
  G.face(x,.296,canopy,h+.052,h+.082,ink);

  if (!win) return;
  // 窗下壁掛花台，門前和地面保持淨空。
  const a=pos(edge+win/2), bars=cage || bay ? 4 : 2;
  G.face(a,.127,win,.71,h,frame);
  G.face(a,.142,win-.1,.77,h-.07,glass);
  for (let i=1;i<=bars;i++)
    G.face(a+(win-.1)*(i/(bars+1)-.5),.174,.027,.77,h-.07,cage ? pale : frame);
  G.face(a,.186,win-.04,h-.46,h-.419,cage ? pale : steel);
  G.box(a,.161,win,.143,.45,.69,bay ? frame : [150,129,110]);
  G.face(a,.248,win,.635,.695,pale);
  for (let j=0;j<4;j++) G.face(a+(j-1.5)*win*.23,.211,win*.222,.69,
    .82+((s+j*3)%5)*.036,j%2 ? [72,118,71] : [49,91,62]);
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
