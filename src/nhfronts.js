// 沿街位置依 neihu3.osm，名稱用諧音。不同路段分開配對，避免路口的店跑到隔壁街。
// 同一位置已有手工店排的部分留給 neihu.js。
export const NH_STORES = [
  [[696,1313,'春霖機車'],[701,1309,'誠食日料'],[706,1304,'甲尚燒餅'],[713,1297,'世林蔬果'],
   [718,1293,'鍋博仕臭臭鍋'],[722,1289,'雙壺中醫'],[725,1284,'金池棠文具'],[729,1274,'良甜刀削麵'],
   [740,1287,'津湖蔬果'],[741,1319,'凱璿酒店'],[758,1268,'栩家牛肉麵'],[767,1261,'冠暉眼鏡'],
   [771,1258,'沙師傅湯包'],[781,1248,'強季大腸包小腸'],[809,1215,'八食五度咖啡']],
  [[765,716,'食初米'],[769,727,'七宜便利店'],[765,739,'金正點鐵板燒'],[768,786,'里山早餐'],
   [741,797,'耐途奈汽修'],[738,812,'全佳便利店'],[767,825,'繡羽素食'],[740,831,'三瑪臭臭鍋'],
   [757,890,'蝦批取貨'],[728,911,'丼饌屋'],[695,966,'歐凱便利店'],
   [684,986,'珍品越南小吃'],[683,1036,'愛美動物醫院'],
   [564,1224,'維盛牙醫'],[560,1233,'悅式豬肚鍋'],[556,1242,'錦合中醫'],[552,1247,'露意莎咖啡'],
   [547,1257,'松望豬腳'],[533,1279,'嘟比漢堡'],[522,1299,'苔灣彩券'],[477,1374,'雞湯賞'],
   [476,1376,'初悅河粉'],[473,1381,'粥董燒肉飯'],[463,1399,'阿靜姑麻油雞'],[460,1405,'霸黃餛飩'],
   [449,1427,'泉國素食'],[445,1433,'東夜豬腳飯'],[444,1445,'屈成氏藥妝'],
   [425,1491,'土蒂銀行'],[358,1508,'兆風銀行'],[411,1526,'圓大銀行'],[336,1605,'本添汽車']],
  [[26,867,'老開紅茶'],[32,868,'桔子工坊茶飲'],[39,870,'卡瑪咖啡'],[49,875,'康時美藥妝'],
   [56,878,'黃家斑水煎包'],[87,886,'粥胖子水餃'],[100,930,'慢食生活'],[109,933,'盛立特賣場'],
   [160,910,'七宜便利店'],[167,961,'第壹銀行'],[186,915,'瑞星銀行'],
   [692,1176,'中樺電信'],[720,1132,'永峰銀行'],[736,1139,'華太銀行'],[743,1143,'全佳便利店'],
   [747,1191,'早安美之城'],[750,1150,'壹流眼鏡'],[754,1193,'寶導眼鏡'],[761,1197,'松烏丼飯'],
   [764,1158,'逸美食品'],[769,1158,'麥當樂漢堡'],[867,1228,'光揚機車']],
  [[853,1186,'包清天蔬菜包'],[883,1175,'煙醫師診所'],[899,1167,'張圓涼麵'],[905,1166,'瑞林早餐'],
   [911,1183,'元企漢堡王'],[913,1162,'微孝紅豆餅'],[1190,1062,'紅平果百貨'],[1223,1070,'番茄小火鍋'],
   [1508,951,'向園咖啡']]
];

// 地圖缺外框的街屋。沿正面由左至右排列，空格是沒有讀到店名的門面。
// 街道、牆面兩端、深度、樓層、騎樓退縮、店排。依遊戲道路寬度調整深度。
export const NH_ROWS = [
  [0,[493.7,1454.7],[471,1469],8,4,2.6,[null,'伍桐號茶飲','七宜便利店','三萬佳餐盒']],
  [0,[489,1480],[498.8,1474.2],7,4,2.5,[null,null]],
  [1,[711,933],[701,951],4,4,1.9,[null,null,'立萊豆漿']],
  [1,[650,1027],[638,1044],6,5,2.6,['炙真麵食','三合烤物','苔記手勁麵']],
  [2,[122,894],[98,885],4,5,2,['萊樂萌','甘蔗瑪瑪',null,'嘉頂珠寶']],
  [3,[1736,873],[1725,875.75],10,3,0,['串久留居酒屋']],
  [3,[1752,869],[1736,873],12,7,2.7,['巴士蛋餅坊','群宜房屋','綻顏髮工坊']]
];
export const NH_SIGNS=[...new Set([...NH_STORES.flat().map(s=>s[2]),...NH_ROWS.flatMap(row=>row[6]).filter(Boolean)])];

export function nhFronts(N,D,nx,nz,inPoly) {
  const segments=[], faces=[], stats=D.avenues.map(name=>({name,buildings:0,bays:0,stores:0,levels:0}));
  for (const r of N.roads) {
    const street=D.avenues.indexOf(D.names[r.nm]?.[0]);
    if (street<0) continue;
    for (let j=1;j<r.n.length;j++) {
      const x=nx(r.n[j-1]), z=nz(r.n[j-1]), dx=nx(r.n[j])-x, dz=nz(r.n[j])-z;
      const len=Math.hypot(dx,dz);
      if (len>.1) segments.push({street,x,z,u:dx/len,v:dz/len,len,set:r.w/2+r.sw});
    }
  }
  // 只挑面向車道的外牆，並以退縮前的上層輪廓量距離，轉角可同時有兩面。
  for (const b of N.bld) {
    if (b.mrt || b.back || b.lm || b.site || b.ls || b.corner || b.jn || [6,9].includes(b.st)) continue;
    if (b.fixedRow) {
      stats[b.fronts[0].street].buildings++;
      continue;
    }
    const P=b.P;
    for (let i=0;i<P.length;i++) {
      const a=P[i], c=P[(i+1)%P.length], L=Math.hypot(c[0]-a[0],c[1]-a[1]);
      if (L<3.4) continue;
      const x=(a[0]+c[0])/2, z=(a[1]+c[1])/2, u=(c[0]-a[0])/L, v=(c[1]-a[1])/L;
      let nearest=Infinity, road;
      for (const s of segments) {
        if (Math.abs(s.x-x)>s.len+44 || Math.abs(s.z-z)>s.len+44) continue;
        const t=Math.max(0,Math.min(s.len,(x-s.x)*s.u+(z-s.z)*s.v));
        const dx=s.x+t*s.u-x, dz=s.z+t*s.v-z, d=Math.hypot(dx,dz);
        if (d-s.set>15 || d>=nearest || dx*v-dz*u<d*.6 || Math.abs(s.u*u+s.v*v)<.53) continue;
        nearest=d; road=s;
      }
      if (!road) continue;
      const street=road.street;
      const n=Math.max(1,Math.round(L/(street===0?5.3:6)));
      const face={street,slots:Array(n).fill(null)};
      if (!b.fronts) b.fronts=[];
      if (!b.fronts.some(f=>f.street===street)) stats[street].buildings++;
      b.fronts[i]=face;
      faces.push({b,face,x,z,L,u,v,nearest});
    }
  }
  // 不把店牌貼在另一棟樓後面。只對最近的候選位置檢查門前七公尺。
  const lots=N.bld.filter(b=>!b.mrt).map(b=>{
    const xs=b.P.map(p=>p[0]), zs=b.P.map(p=>p[1]);
    return {b,x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)};
  });
  function blocked(b,x,z,u,v) {
    return lots.some(l=>{
      if (l.b===b || x<l.x0-7 || x>l.x1+7 || z<l.z0-7 || z>l.z1+7) return false;
      for (let d=1;d<=7;d+=1.5) if (inPoly(l.b.P,x+v*d,z-u*d)) return true;
      return false;
    });
  }
  // 道路在遊戲裡加寬過，容許門牌落在騎樓前；避開對向車道與背後第二排。
  function match(street,x,z,shop) {
    let score=Infinity, best;
    for (const {b,face:f,x:cx,z:cz,L,u,v,nearest} of faces) {
      if (f.street!==street) continue;
      const along=(x-cx)*u+(z-cz)*v, out=(x-cx)*v-(z-cz)*u;
      if (Math.abs(along)>L/2+9 || out>=nearest || out < -25) continue;
      const inside=inPoly(b.P,x,z);
      const w=L/f.slots.length;
      for (let j=0;j<f.slots.length;j++) {
        if (shop && f.slots[j]) continue;
        const diff=Math.abs(along+L/2-(j+.5)*w);
        if (diff>10) continue;
        const cost=diff+Math.abs(out)*.6+(inside?0:3);
        if (cost>=score) continue;
        const t=(j+.5)*w-L/2;
        if (shop && blocked(b,cx+t*u,cz+t*v,u,v)) continue;
        score=cost; best={b,f,j};
      }
    }
    return best;
  }
  for (const [street,dx,dz,f] of D.fronts) {
    if (!f) continue;
    const hit=match(street,D.at.x+dx/10,D.at.z+dz/10,false);
    if (hit) hit.b.levels=Math.max(f,hit.b.levels||0);
  }
  NH_STORES.forEach((rows,street)=>{
    for (const [x,z,name] of rows) {
      const hit=match(street,x,z,true);
      if (hit) hit.f.slots[hit.j]=name;
    }
  });
  for (const b of N.bld) if (b.levels) stats[b.fronts.find(Boolean).street].levels++;
  return stats;
}
