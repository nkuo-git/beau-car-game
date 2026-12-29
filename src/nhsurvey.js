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
