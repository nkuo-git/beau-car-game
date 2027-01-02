import { nhFaceRecord, nhFacePart } from './nhfaces.js';
import { nhSurvey } from './nhsurvey.js';
// 用既有路網選面向街道的牆，保留手工街屋、校園和地標。只在建城時用這些索引。
export function nhDistrict(N,D,nx,nz,inPoly,shops) {
  const roads=new Map(), lots=new Map(), walls=new Map(), streets=new Set();
  const stats={observed:0,buildings:0,faces:0,levels:0,shops:0,styles:{}};
  const cell=x=>Math.floor(x/32), key=(i,j)=>i*1024+j;
  function add(grid,entry,x,z,X,Z,m) {
    for (let i=cell(Math.min(x,X)-m);i<=cell(Math.max(x,X)+m);i++)
      for (let j=cell(Math.min(z,Z)-m);j<=cell(Math.max(z,Z)+m);j++) {
        const k=key(i,j);
        if (!grid.has(k)) grid.set(k,[]);
        grid.get(k).push(entry);
      }
  }
  const near=(grid,x,z)=>grid.get(key(cell(x),cell(z))) || [];
  const clamp=(t,len)=>Math.max(0,Math.min(len,t));
  for (const r of N.roads) {
    for (let k=1;k<r.n.length;k++) {
      const a=r.n[k-1], c=r.n[k], x=nx(a), z=nz(a), X=nx(c), Z=nz(c);
      const len=Math.hypot(X-x,Z-z), set=r.w/2+r.sw;
      if (len>.1) add(roads,{r,x,z,u:(X-x)/len,v:(Z-z)/len,len,set},x,z,X,Z,set+9);
    }
  }
  // 用輪廓擋住向內院、鄰棟和背巷的錯誤投影，避免把招牌夾在兩棟樓之間。
  for (const b of N.bld) {
    if (b.mrt) continue;
    const X=b.P.map(p=>p[0]), Z=b.P.map(p=>p[1]);
    add(lots,b,Math.min(...X),Math.min(...Z),Math.max(...X),Math.max(...Z),0);
  }
  function hidden(b,x,z,u,v,depth) {
    for (let d=.43;d<depth;d+=.9) {
      const a=x+v*d,c=z-u*d;
      for (const other of near(lots,a,c)) if (other!==b && inPoly(other.P,a,c)) return true;
    }
    return false;
  }
  for (const b of N.bld) {
    if (b.back || b.mrt || b.lm || b.site || b.ls || b.corner || b.jn || b.fixedRow || b.st===6 || b.st===9) continue;
    const P=b.P, cx=P.reduce((s,p)=>s+p[0],0)/P.length, cz=P.reduce((s,p)=>s+p[1],0)/P.length;
    if ([N.lm?.lishan?.p,N.lm?.nhps?.p,N.lm?.dgq?.toilets].some(p=>p&&inPoly(p,cx,cz))) continue;
    for (let i=0;i<P.length;i++) {
      if (b.fronts?.[i]) continue;
      const a=P[i], c=P[(i+1)%P.length], L=Math.hypot(c[0]-a[0],c[1]-a[1]);
      if (L<3.4) continue;
      const x=(a[0]+c[0])/2,z=(a[1]+c[1])/2,u=(c[0]-a[0])/L,v=(c[1]-a[1])/L;
      let best=Infinity, road;
      for (const s of near(roads,x,z)) {
        const t=clamp((x-s.x)*s.u+(z-s.z)*s.v,s.len);
        const dx=s.x+t*s.u-x,dz=s.z+t*s.v-z,d=Math.hypot(dx,dz);
        if (d-s.set>9 || d>=best || dx*v-dz*u<d*.65 || Math.abs(s.u*u+s.v*v)<.54) continue;
        best=d; road=s.r;
      }
      if (!road || hidden(b,x,z,u,v,Math.max(1,best-road.w/2))) continue;
      const nm=road.nm, name=D.names[nm]?.[0]||'';
      if (D.avenues.includes(name)) continue;
      const style=b.st===10?'industrial':/[巷弄]/.test(name)||!name?'lane':
        /瑞光路|洲子街|堤頂大道|陽光街|瑞湖街/.test(name)?'office':
        /麗山街|文德路|港華街|文湖街/.test(name)?'market':road.cls>=4?'lane':'avenue';
      if (!b.blockFaces) { b.blockFaces=[]; stats.buildings++; }
      const ref=nhFaceRecord(a,c) || nhSurvey(name,x,z,u,v), face={nm,style,ref,fragment:nhFacePart(a,c)};
      if (ref) {
        stats.observed++;
        if (ref.fl) b.observedLevels=ref.fl;
      }
      b.blockFaces[i]=face;
      stats.faces++; stats.styles[style]=(stats.styles[style]||0)+1;
      if (name) streets.add(nm);
      add(walls,{b,face,x:a[0],z:a[1],u,v,L,best},...a,...c,24);
    }
  }
  // 同一棟的待查側牆只延續已知材質，不複製店名、特殊入口或街景核對狀態。
  for (const b of N.bld) {
    const faces=b.blockFaces;
    if (!faces?.some(f=>f && !f.ref && !f.fragment)) continue;
    const refs=faces.filter(f=>f?.ref).map(f=>f.ref);
    const source=refs[0];
    if (!source || refs.some(r=>r.style!==source.style || r.hex!==source.hex)) continue;
    for (const f of faces) if (f && !f.ref && !f.fragment)
      f.finish={style:source.style,hex:source.hex};
  }
  // 依正面投影挑店格。排除隔街、側後方太遠和已有人用的格子。
  function locate(x,z,nm) {
    let result,score=Infinity;
    for (const f of near(walls,x,z)) {
      const {b,face,x:X,z:Z,u,v,L,best}=f;
      if (nm===undefined ? face.fragment || face.ref?.plain : nm!==face.nm) continue;
      const d=(x-X)*v-(z-Z)*u,t=(x-X)*u+(z-Z)*v;
      if (d>best+.35 || d< -23 || t< -10 || t>L+10) continue;
      const inside=inPoly(b.P,x,z);
      const count=Math.max(1,Math.round(L/6)), w=L/count;
      const j=Math.min(count-1,Math.floor(clamp(t,L)/w));
      for (const k of nm===undefined?[j,j-1,j+1]:[j]) {
        if (k<0 || k>=count || (nm===undefined && face.shops?.[k]!=null)) continue;
        const s=Math.hypot((k+.5)*w-t,d*.68)+(inside?0:4);
        if (s>=score) continue;
        if (nm===undefined) {
          const a=X+(k+.5)*w*u,c=Z+(k+.5)*w*v;
          if (Math.hypot(a+.43*v-x,c-.43*u-z)>16 || hidden(b,a,c,u,v,best)) continue;
        }
        score=s; result={b,face,k,count,f};
      }
    }
    return result;
  }
  for (const [nm,x,z,fl] of D.districtLevels) {
    const m=locate(D.at.x+x/10,D.at.z+z/10,nm);
    if (!m) continue;
    if (!m.b.blockLevels) stats.levels++;
    m.b.blockLevels=Math.max(m.b.blockLevels||0,fl);
  }
  shops.forEach(([x,z],id)=>{
    const m=locate(x,z);
    if (!m) return;
    const slots=m.face.shops ||= Array(m.count).fill(null);
    slots[m.k]=id; stats.shops++;
    // 挨著轉角的招牌，沿邊向內縮到不碰鄰棟的位置。
    const {b,f,face,k,count}=m, span=f.L/count;
    const clipped=side=>{
      for (let d=0;d<span*.48;d+=.15) {
        const t=span*(k+.5)+side*(span/2-.08-d);
        if (!hidden(b,f.x+f.u*t,f.z+f.v*t,f.u,f.v,1.1)) return d;
      }
      return span*.48;
    };
    const left=clipped(-1),right=clipped(1);
    if (left || right) (face.insets ||= [])[k]=[left,right];
  });
  return {...stats,streets:streets.size};
}
