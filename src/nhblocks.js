// 內湖沿街立面。F 是樓上外牆，G 跟著一樓退縮。保留原有門窗貼圖和招牌高度。
export function nhBlockWall(F,G,gh,top,bf,seed,style,arc,hex) {
  const office=style==='office', factory=style==='industrial', market=style==='market';
  const avenue=style==='avenue', s=Math.abs(Math.trunc(seed));
  const metal=[63,75,78], ivory=[236,231,212], silver=[186,197,197];
  const tile=s%3===0 ? [194,152,122] : s%3===1 ? [156,178,164] : [211,198,173];
  const trim=hex ? hex.match(/../g).map(v=>parseInt(v,16)) : office ? silver : factory ? metal : avenue ? ivory : tile;
  const accent=market ? (s%2 ? [185,64,48] : [24,132,120])
    : factory ? (s%2 ? [40,105,136] : [172,83,51])
    : (s%2 ? [58,112,120] : [106,83,71]);

  // 門柱只貼在店面分界。騎樓的遮雨棚縮回店內側，留出通道。
  const w=G.L, h=Math.min(2.64,gh-1.06,top-.06);
  if (w>=2 && h>1) {
    const n=Math.min(5,Math.max(1,Math.round(w/6)));
    for (let i=0;i<=n;i++) {
      const x=.11+(w-.22)*i/n;
      G.face(x,.045,.22,.03,h,trim);
      if (factory) G.face(x,.064,.22,.18,.64,[231,167,58]);
    }
    if (market) {
      const d=arc ? .16 : .30, stripes=Math.min(7,Math.ceil(w/1.4));
      G.box(w/2,d/2,w-.08,d,h-.23,h,accent);
      for (let i=0;i<stripes;i++) G.face((i+.5)*w/stripes,d+.016,w/stripes*.45,h-.23,h,ivory);
    } else {
      G.face(w/2,.072,w,h-.16,h,metal);
      G.face(w/2,.088,w-.34,h-.12,h-.06,arc ? [255,231,176] : trim);
    }
  }

  const L=F.L, m=L/2, floors=bf-1;
  if (L<2 || floors<1) return;
  const dy=(top-gh)/floors;
  if (dy<2) return;
  const base=gh+.06;
  if (office || factory) {
    // 科技園區的玻璃窗帶、廠房的高窗。直框跨過整面，樓再高也限制橫帶數。
    const glass=factory ? [87,111,116] : s%2 ? [57,96,116] : [58,106,108];
    const cols=Math.min(factory ? 7 : 9,Math.max(2,Math.round(L/(factory ? 4 : 2.3))));
    const rows=Math.min(floors,factory ? 9 : 14);
    for (let i=0;i<rows;i++) {
      const y=gh+Math.floor(i*floors/rows)*dy;
      const lo=y+dy*(factory ? .52 : .22), hi=y+dy*.85;
      F.face(m,.035,L-.08,lo,hi,glass);
      F.face(m,.055,L-.08,hi-dy*.085,hi,factory ? silver : [105,150,162]);
    }
    for (let i=0;i<=cols;i++) F.face(.09+(L-.18)*i/cols,.08,.16,base,top,trim);
    F.face(m,.1,L,top-.19,top,factory ? accent : metal);
    F.face(m,.1,L,base,base+.16,factory ? accent : silver);
    if (factory) {
      const x=s%3===0 ? L-.7 : .7;
      F.box(x,.12,1.12,.24,gh+.28,gh+1.28,silver);
      for (let i=0;i<4;i++) F.face(x,.26,.92,gh+.4+i*.2,gh+.5+i*.2,metal);
    }
    return;
  }

  // 一格貼圖約六公尺。讓磁磚腰帶、陽台和冷氣對準住戶，寬牆也只挑一戶做立體細節。
  const bays=Math.max(1,Math.round(L/6)), span=L/bays;
  const u=(Math.floor(s/3)%bays+.5)*span, side=s%2 ? 1 : -1;
  const rows=Math.min(8,floors), piers=Math.min(bays,4);
  for (let i=0;i<rows;i++) {
    const y=base+Math.floor(i*floors/rows)*dy;
    F.face(m,.035,L-.04,y,y+(avenue ? .32 : .16),trim);
  }
  F.face(m,.055,L,top-.2,top,accent);
  for (let i=0;i<=piers;i++) {
    const x=.12+(L-.24)*Math.round(i*bays/piers)/bays;
    F.face(x,.065,.21,base,top,trim);
  }

  const bw=Math.min(span-.48,avenue ? 5.6 : 3.9);
  const y=base+(floors>1 && s%3===0 ? dy : 0), d=avenue ? .55 : .41;
  const balcony=!market || s%3!==0;
  if (balcony) {
    F.box(u,d/2,bw,d,y,y+.48,market ? accent : trim);
    F.face(u,d+.02,bw,y+.43,y+.51,ivory);
    F.face(u,d,bw,y+.92,y+1,metal);
    if (avenue) F.face(u,d-.025,bw,y+.5,y+.92,[95,141,148]);
    for (let i=-1;i<=1;i++) F.face(u+i*(bw/2-.05),d+.012,.065,y+.5,y+.93,metal);
  }

  if (!balcony || (!market && !avenue) || L>=18 && s%2===0) {
    const x=u+side*(span/2-.7), lo=y+Math.min(1.28,dy-.76);
    F.box(x,.15,.93,.3,lo,lo+.6,ivory);
    F.face(x,.32,.75,lo+.08,lo+.52,metal);
    for (let i=-1;i<=1;i++) F.face(x+i*.2,.34,.045,lo+.08,lo+.52,silver);
  }
}
