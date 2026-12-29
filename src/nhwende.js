// 文德路 212 號一帶。F 是外牆，G 是騎樓內的店面，各自只占一格。
export function nhWende(F,G,gh,top,bf,name) {
  const mart=name==='全佳便利店', electric=name==='燦崑電器';
  const coffee=name==='星巴客咖啡', burger=name==='摩絲漢堡';
  if (!(mart || electric || coffee || burger) || Math.min(F.L,G.L)<2 || gh<3) return;

  const m=F.L/2, w=F.L-.06, g=G.L/2, lintel=gh-1.08;
  const black=[19,23,25], white=[236,236,222], blue=[30,89,164], red=[193,47,39];
  const silver=[178,187,190], gold=[248,187,28], bronze=[172,119,68];
  // 一樓僅加門楣和收邊。原招牌在 F 的 gh-1.04 到 gh-.08，留空不重畫。
  const frame=coffee ? black : mart ? white : electric ? silver : [208,172,160];
  G.box(g,.51,G.L-.09,.12,lintel-.24,lintel,frame);
  G.face(g,.59,G.L-.26,lintel-.19,lintel-.14,coffee ? bronze : white);
  if (mart) {
    F.face(m,.47,w,gh-.06,Math.min(top,gh+.055),[19,146,93]);
    F.face(m,.47,w,lintel-.11,lintel,blue);
    G.face(g,.59,G.L-.09,lintel-.09,lintel,blue);
  } else if (coffee) {
    for (const side of [-1,1]) {
      G.box(g+side*(g-.14),.54,.22,.16,.1,lintel-.25,black);
      G.face(g+side*(g-.21),.64,.03,.15,lintel-.28,[79,71,59]);
    }
    F.face(m,.48,w,lintel-.15,lintel,black);
  } else if (burger) {
    // 小方招吊在外緣，底部保留行人淨高。
    const size=Math.min(.62,lintel-2.26);
    if (size>.24) {
      const x=w*.18+.03;
      for (const side of [-1,1]) F.face(x+side*size*.29,.52,.036,lintel-.13,lintel,black);
      F.box(x,.59,size,.16,lintel-.12-size,lintel-.12,red);
      F.face(x,.69,size*.72,lintel-.12-size*.83,lintel-.12-size*.76,white);
    }
  } else {
    // 水餃館另有自己的門面，家電行的裝飾只延伸到本格邊緣。
    F.face(m,.47,w,lintel-.13,lintel,silver);
    G.face(g,.61,G.L*.64,lintel-.09,lintel-.03,blue);
  }

  if (bf<2) return;
  const base=gh+.07, h=(top-gh)/(bf-1)-.14;
  if (h<2) return;
  // 二樓按實際層高等比例分配。背板在既有陽台與欄杆外側。
  const y=t=>base+h*t;
  const panel=(x,d,width,lo,hi,color)=>F.face(x,d,width,y(lo),y(hi),color);
  F.box(m,.48,w,.06,base,y(1),mart ? [193,164,136] : electric ? silver : coffee ? black : [218,183,174]);

  if (mart) {
    const joint=[153,126,102];
    for (let i=1;i<8;i++) panel(.03+w*i/8,.53,.023,0,1,joint);
    for (const t of [.13,.29,.89]) panel(m,.55,w,t,t+.009,joint);
    panel(m,.57,w*.94,.37,.85,black);
    panel(m,.59,w*.92,.68,.83,[44,56,64]);
    for (let i=-2;i<=2;i++) panel(m+i*w*.155,.61,.052,.37,.85,[103,97,87]);
    // 藍白家電橫幅，配兩台不同高度的家電剪影。
    panel(m,.58,w*.86,.045,.32,white);
    panel(m+w*.16,.60,w*.54,.045,.32,blue);
    for (const side of [-1,1]) {
      const x=m-w*(.27+side*.067);
      panel(x,.62,w*.105,.076,side>0 ? .286 : .235,silver);
      panel(x,.64,w*.079,.17,.189,blue);
    }
    panel(m+w*.16,.63,w*.42,.117,.14,[118,191,220]);
  } else if (electric) {
    // 用三段深色孔洞拼出銀色菱格，中央被黃板遮住的地方不做孔。
    const pitch=w/10, hole=[78,89,96];
    for (let row=0;row<5;row++) for (let i=0;i<10;i++) {
      const x=.03+(i+.5)*pitch, t=.28+row*.155;
      if (Math.abs(x-m)<w*.26 && row>0 && row<4) continue;
      panel(x,.54,pitch*.68,t-.025,t+.025,hole);
      for (const s of [-1,1]) panel(x,.54,pitch*.34,t+s*.044-.019,t+s*.044+.019,hole);
    }
    // 分片往中央拱起，兩端收短，留出下方的三色橫幅。
    const step=Math.min(w*.62,h*.99)/9;
    panel(m,.57,step*9,.28,.875,[226,155,23]);
    for (let i=-4;i<=4;i++) {
      const bend=i*i/16, d=.76-.15*bend, inset=Math.abs(i)===4 ? .044 : 0;
      const x=m+i*step;
      panel(x,d,step,.235+inset,.92-inset,gold);
      panel(x,d+.016,step,.235+inset,.27+inset,[204,131,21]);
    }
    panel(m,.58,w*.82,.028,.19,white);
    panel(m+w*.235,.61,w*.35,.028,.19,blue);
    panel(m-w*.31,.61,w*.2,.028,.19,red);
  } else if (coffee) {
    for (const side of [-1,1]) F.box(m+side*(w/2-.12),.625,.24,.25,base+.01,y(1)-.01,black);
    const slat=w-.5;
    for (let i=0;i<14;i++) {
      const t=.027+i*.068;
      panel(m,.58,slat,t,t+.051,bronze);
      panel(m,.61,slat,t+.04,t+.051,[220,170,107]);
    }
    for (const i of [-1,0,1]) panel(m+i*slat*.25,.65,.052,.02,.98,[108,72,46]);
  } else {
    // 淡粉石材商場，大燈箱只用色塊拼出漢堡，不放商標或字樣。
    const joint=[169,137,129];
    for (let i=1;i<6;i++) panel(.03+w*i/6,.53,.025,0,1,joint);
    for (const t of [.15,.5,.85]) panel(m,.55,w,t,t+.009,joint);
    F.box(m,.615,w*.82,.15,y(.13),y(.87),black);
    const bun=Math.min(w*.35,1.5);
    panel(m,.72,bun*.76,.645,.704,gold);
    panel(m,.72,bun,.54,.645,gold);
    panel(m,.72,bun*1.06,.49,.54,[107,148,62]);
    panel(m,.72,bun,.39,.49,[144,66,40]);
    panel(m,.72,bun*.94,.31,.39,[226,149,46]);
  }
}

// 文德路 76～82 號。米色花崗岩基座的二樓，窗下留給原本的店招。
export function nhArcWindow(F,gh,top,bf) {
  if (bf<2 || F.L<3) return;
  const base=gh+.02, h=(top-gh)/(bf-1)-.04;
  if (h<2) return;
  const count=Math.max(1,Math.round(F.L/6)), w=F.L/count;
  const granite=[195,176,148], stone=[228,211,179], joint=[151,131,106];
  const white=[245,243,231], glass=[63,94,91], iron=[31,34,33], light=[255,233,177];
  const y=t=>base+t*h, spring=y(.54), rise=h*.31, radius=w*.284;
  // 整面石牆在原有陽台欄杆前方，窗框、拱頂與燈具再逐層外推。
  F.box(F.L/2,.38,F.L-.02,.15,base,y(1),granite);
  for (const t of [.12,.33,.54,.75,.96]) F.face(F.L/2,.466,F.L-.02,y(t),y(t+.008),joint);
  for (let i=0;i<count;i++) {
    const m=(i+.5)*w;
    F.face(m,.48,w*.72,y(.09),spring,stone);
    F.face(m,.493,2*radius+.14,y(.115),spring,white);
    F.face(m,.506,2*radius,y(.14),spring,glass);

    // 三層同心半橢圓。等角度切橫帶，靠拱頂的帶子較薄，讓石拱收圓。
    function arch(r,height,depth,color) {
      const slices=10, step=Math.PI/(2*slices);
      for (let j=0;j<slices;j++) {
        const a=j*step;
        F.face(m,depth,2*r*Math.cos(a+step/2),spring+height*Math.sin(a),
          spring+height*Math.sin(a+step),color);
      }
    }
    arch(w*.36,h*.41,.48,stone);
    arch(radius+.07,rise+.07,.493,white);
    arch(radius,rise,.506,glass);

    // 直框的長度跟著拱線，橫框在上半窗縮短。
    for (let j=-2;j<=2;j++) {
      const t=j/3;
      F.face(m+radius*t,.519,.052,y(.14),spring+rise*Math.sqrt(1-t*t),white);
    }
    for (const t of [.27,.405,.54,.69]) {
      const v=Math.max(0,(y(t)-spring)/rise);
      F.face(m,.531,2*radius*Math.sqrt(1-v*v),y(t)-.027,y(t)+.027,white);
    }
    F.box(m,.5,w*.75,.086,y(.065),y(.114),stone);
    F.face(m,.519,w*.052,y(.892),y(.968),granite);

    for (const s of [-1,1]) {
      const x=m+s*w*.414, lamp=x-s*w*.034;
      F.box(x,.48,w*.09,.064,y(.07),y(.91),stone);
      for (const t of [.035,.89]) F.box(x,.501,w*.115,.082,y(t),y(t+.055),granite);
      F.face(lamp,.526,.046,y(.17),y(.84),light);
      // 黑鐵壁燈的燈罩、暖色玻璃與上下壓條。
      const u=x+s*w*.01, size=Math.min(.23,w*.054);
      F.box(u,.522,size,.046,y(.42),y(.61),iron);
      F.face(u,.55,size*.63,y(.45),y(.58),light);
      F.face(u,.55,size*1.2,y(.605),y(.625),iron);
      F.face(u,.55,size*1.12,y(.405),y(.425),iron);
    }
  }
}
