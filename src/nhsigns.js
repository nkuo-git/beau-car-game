// 小路牌沿路緣掛，兩面都有字。只補缺的路名，同名的多段路共用一面。
export function nhLaneSigns(N,D,SA,bigSigns,nx,nz,roadAtH,underBridge,plate,boxG,bank,TB,inBox) {
  const names=D.names.map(n=>n[0]), covered=new Set(bigSigns.map(s=>s[4]));
  for (const s of N.signs) if (SA.uv['n'+s.n]) covered.add(names[s.n]);
  const segments=new Map();
  for (const r of N.roads) {
    if (r.nm<0 || covered.has(names[r.nm]) || !SA.uv['n'+r.nm]) continue;
    if (!segments.has(r.nm)) segments.set(r.nm,[]);
    for (let k=1;k<r.n.length;k++) {
      const a=r.n[k-1], b=r.n[k], x=nx(a), z=nz(a), dx=nx(b)-x, dz=nz(b)-z;
      const L=Math.hypot(dx,dz);
      if (L>.1) segments.get(r.nm).push({x,z,L,ux:dx/L,uz:dz/L,r});
    }
  }

  // 只查附近的建物。用外牆輪廓（含騎樓）檢查牌面和柱子，斜巷不靠外接矩形判斷。
  const grid=new Map(), cell=x=>Math.floor(x/24), key=(i,j)=>i*65536+j;
  if (segments.size) for (const b of N.bld) {
    if (b.mrt || !b.P) continue;
    let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
    for (const point of b.P) {
      const x=point[0], z=point[1];
      x0=Math.min(x0,x); z0=Math.min(z0,z); x1=Math.max(x1,x); z1=Math.max(z1,z);
    }
    for (let i=cell(x0-2);i<=cell(x1+2);i++) for (let j=cell(z0-2);j<=cell(z1+2);j++) {
      const k=key(i,j);
      if (!grid.has(k)) grid.set(k,[]);
      grid.get(k).push(b.P);
    }
  }
  function nearWall(P,x,z,pad) {
    let inside=false;
    for (let i=0,j=P.length-1;i<P.length;j=i++) {
      const [ax,az]=P[j], [bx,bz]=P[i], dx=bx-ax, dz=bz-az;
      if ((az>z)!==(bz>z) && x<ax+(z-az)*dx/dz) inside=!inside;
      const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz || 1)));
      if ((x-ax-t*dx)**2+(z-az-t*dz)**2<pad*pad) return true;
    }
    return inside;
  }

  const posts=N.signs.map(s=>s.p);
  function place(idx,list) {
    // 先試長直段靠路口處，再換邊、往巷內移。窄巷縮短牌面，仍保留路緣淨空。
    list.sort((a,b)=>b.L-a.L);
    for (const mode of [0,1,2]) for (const {x,z,L,ux,uz,r} of list) {
      const end=Math.min(9,L*.25), w=mode===0 ? 2.04 : 1.38;
      // 短巷沿高架橋下通過時，用低矮的指路牌。仍避開車道和建物。
      const stops= [end,L-end,L*.5,L*.12,L*.88,L*.36,L*.64];
      const gaps=mode===2 ? [.57,.9,1.2,1.5] : [mode===0 ? Math.min(1.1,Math.max(.55,r.sw*.48)) : .32];
      for (const u of stops) for (const gap of gaps) for (const side of [1,-1]) {
        const v=(r.w/2+gap)*side, cx=x+ux*u-uz*v, cz=z+uz*u+ux*v;
        if (!inBox(cx,cz,w/2+.4)) continue;
        const walls=grid.get(key(cell(cx),cell(cz)));
        let ok=true;
        for (const i of [0,-3,3,-2,2,-1,1]) {
          const px=cx+ux*i*w/6, pz=cz+uz*i*w/6, hit=roadAtH(px,pz);
          if (!hit || hit.d<hit.r.w/2+.25 || (i%3===0 && N.mrtIn?.(px,pz) && !(mode===2 && underBridge(px,pz))) ||
              walls?.some(P=>nearWall(P,px,pz,w>2 ? .56 : .29))) { ok=false; break; }
        }
        if (!ok || posts.some(p=>(cx-p[0])**2+(cz-p[1])**2<9)) continue;
        for (const p of N.trees) if ((cx-p[0])**2+(cz-p[1])**2<4) { ok=false; break; }
        if (!ok) continue;
        const px=cx-ux*w/2, pz=cz-uz*w/2;
        const y=mode===2 ? 1.48 : 3.32;
        boxG(bank('wall',px,pz,TB),px,pz,.055,.055,0,0,y+.18,[150,156,160],20);
        plate(cx,y,cz,ux,uz,w,w*.21,SA.uv['n'+idx]);
        posts.push([px,pz]);
        return true;
      }
    }
    return false;
  }

  let added=0;
  for (const [idx,list] of segments) if (!covered.has(names[idx]) && place(idx,list)) {
    covered.add(names[idx]);
    added++;
  }
  const missing=names.filter(name=>!covered.has(name));
  return {named:names.length-missing.length,added,missing};
}
