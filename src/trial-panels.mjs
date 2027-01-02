import * as T from 'three';

// 將 UV 接縫兩側同座標的點歸在一起，辨認整塊零件。分群不會合併不同法線。
function components(P,I) {
  const parent=new Uint32Array(P.length), first=new Map();
  for(const [i,v] of P.entries()) {
    const key=v.toArray().map(a=>Math.round(a*1e5)).join(',');
    if(!first.has(key)) first.set(key,i);
    parent[i]=first.get(key);
  }
  function find(i) {
    while(parent[i]!==i) {parent[i]=parent[parent[i]]; i=parent[i];}
    return i;
  }
  for(let i=0;i<I.length;i+=3) {
    const a=find(I[i]);
    parent[find(I[i+1])]=a;
    parent[find(I[i+2])]=a;
  }
  const boxes=new Map();
  P.forEach((v,i)=>{
    const id=find(i);
    if(!boxes.has(id)) boxes.set(id,new T.Box3());
    boxes.get(id).expandByPoint(v);
  });
  for(const box of boxes.values()) box.center=box.getCenter(new T.Vector3());
  return i=>boxes.get(find(i));
}

export function collectPanels(root,fit,partIndex,slot) {
  const groups=new Map();
  function batch(name) {
    if(!groups.has(name)) groups.set(name,{p:[],n:[],f:[]});
    return groups.get(name);
  }
  for(const node of root.listNodes()) {
    if(!node.getMesh()) continue;
    const i=partIndex(node.getName());
    if(i==null) continue;
    const matrix=fit.clone().multiply(new T.Matrix4().fromArray(node.getWorldMatrix()));
    const normal=new T.Matrix3().getNormalMatrix(matrix),flip=matrix.determinant()<0;
    for(const primitive of node.getMesh().listPrimitives()) {
      const pos=primitive.getAttribute('POSITION'),norm=primitive.getAttribute('NORMAL');
      const P=Array.from({length:pos.getCount()},(_,k)=>new T.Vector3().fromArray(pos.getElement(k,[])).applyMatrix4(matrix));
      const I=primitive.getIndices().getArray(), part=components(P,I);
      const seen=new Set(), offsets=new Map(), names=new Map();
      const a=new T.Vector3(),b=new T.Vector3(),v=new T.Vector3();
      for(let j=0;j<I.length;j+=3) {
        const u=I[j], t=I[j+(flip?2:1)], w=I[j+(flip?1:2)], box=part(u);
        if(!names.has(box)) names.set(box,slot(i,box));
        const name=names.get(box);
        if(!name) continue;
        a.subVectors(P[t],P[u]).cross(b.subVectors(P[w],P[u]));
        if(a.lengthSq()<1e-19) continue;
        const id=[u,t,w].sort((a,b)=>a-b).join(',');
        if(seen.has(id)) continue;
        seen.add(id);
        const {p,n,f}=batch(name);
        for(const k of [u,t,w]) {
          if(!offsets.has(k)) {
            offsets.set(k,p.length/3);
            v.fromArray(norm.getElement(k,[])).applyMatrix3(normal);
            if(v.lengthSq()<1e-10) v.copy(a);
            p.push(...P[k]);n.push(...v.normalize());
          }
          f.push(offsets.get(k));
        }
      }
    }
  }
  return groups;
}
