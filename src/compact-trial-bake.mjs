// node src/compact-trial-bake.mjs <含各車原始 GLB 的資料夾>，再跑 trial-lod-bake.mjs。
// 車源、署名與改作紀錄見 docs/try/{gc8,gtr,yaris,ae86}-credits.txt。
import {NodeIO,Document} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {MeshoptDecoder} from 'meshoptimizer';
import {Matrix4,Matrix3,Vector3} from 'three';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

// 用相連的三角形分出跳燈，保留燈罩與葉子板相接處的完整邊線。
function lampParts(vertices,indices) {
  const ids=vertices.map((_,i)=>i);
  function root(i) {
    while(ids[i]!==i) { ids[i]=ids[ids[i]]; i=ids[i]; }
    return i;
  }
  for(let i=0;i<indices.length;i+=3) {
    const a=root(indices[i]);
    ids[root(indices[i+1])]=a;
    ids[root(indices[i+2])]=a;
  }
  const fixed=new Set();
  vertices.forEach(({x,z,y},i)=>{
    if(x<1.854 || Math.abs(z)>.671 || Math.abs(z)<.37 || y<.54) fixed.add(root(i));
  });
  return i=>!fixed.has(root(i));
}

const models={
  ae86:{
    file:'AE86',hash:'537a8a6a83f78cddc681704365e2bcb9e18d96246bcd46985983f7b3fd61f0ef',
    scale:1,x:.105,y:-.01,z:0,forwardX:true,
    parts:{0:'chrome',1:'popGlass',2:'paint',3:'dark',9:'amber',10:'clearTail',11:'stop',
      12:'redTail',13:'dark',14:'mirrorL',15:'lower',16:'glass'},
    slot(i,c,name,moving) {
      if(i===0 && c.x>1.8 && c.y>.59) return 'reflector';
      if(i===2 && moving) return 'popCover';
      if(i===3 && moving) return 'popFrame';
      if(i===14 && c.z>0) return 'mirrorR';
      return name;
    }
  },
  gc8:{
    file:'GC8', hash:'a0747cf6100c09643502ede83e25bf18fe80fa4959e609b45dfc981d9c588407',
    // 原檔有兩層相同的車殼。只取外漆，玻璃和燈罩也只留一層。
    scale:1, x:.024, y:.018, z:.002,
    parts:{9:'dark',11:'pipe',13:'clearTail',14:'clearTail',15:'clearTail',16:'lens',17:'amber',18:'amber',
      19:'amber',20:'amber',21:'lens',22:'redTail',23:'redTail',24:'lens',25:'glass',36:'glass',38:'metal',
      43:'stop',44:'dark',53:'liner',57:'dark',58:'dark',60:'paint',64:'metal',67:'dark',72:'metal',
      73:'reflector',76:'liner',77:'liner',78:'engine',79:'housing',80:'dark',84:'liner'},
    slot(i,c,name) {
      // 玻璃黑邊和行李廂內層共用深色材質。後蓋與外漆重疊，會在渲染時閃爍。
      if (i===58 && c.x< -1.48 && Math.abs(c.z)<.655 && c.y>.59) return null;
      if (i===60 && c.x < -1.78 && c.y>1.011) return 'wing';
      if (i===73 && c.x<0) return 'redTail';
      if (i===24 && Math.abs(c.z)<.333) return 'dark';
      return name;
    }
  },
  gtr:{
    file:'R34-Blue', hash:'00837739748244afeeacdf487a5eea08e0086f1aa72961f4a7f5473481fa1288',
    scale:1, x:-.044, y:.023, z:0,
    parts:{6:'dark',8:'metal',10:'engine',18:'liner',20:'dark',22:'dark',24:'dark',26:'reflector',
      30:'paint',32:'glass',34:'lens',35:'trim',36:'redTail',37:'amber',41:'dark',43:'dark',
      45:'carbon',47:'paint',49:'wingEnd',51:'wingEnd',53:'wing'},
    slot(i,c,name) {
      if (i===34 && c.y>.93 && Math.abs(c.x)<1.74) return 'glass';
      if (i===26 && c.x<0 && c.y>.735) return 'redTail';
      return name;
    }
  },
  yaris:{
    file:'GR-Yaris-2021', hash:'adcf30e22200ab9a11a863f24798ea17bcf43f607a0f2fa9a9b2fab9ef7f3d0a',
    // 原檔公分單位、車頭朝另一側。保留輪拱與外板，移除靜態輪組、重複發光面及車內零件。
    scale:-100, x:0, y:0, z:0,
    parts:{67:'liner',70:'carbon',73:'dark',79:'dark',82:'dark',94:'dark',97:'dark',110:'reflector',
      116:'paint',122:'carbon',125:'dark',128:'dark',134:'lens',136:'glass',138:'redTail'},
    slot(i,c,name) {
      if (i===110 && c.x<0 && c.y>.785) return 'redTail';
      return name;
    }
  }
};
await MeshoptDecoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
for(const [key,model] of Object.entries(models)){
  if(process.argv[3] && key!==process.argv[3]) continue;
  const bytes=fs.readFileSync(path.join(process.argv[2],model.file+'.glb'));
  if(createHash('sha256').update(bytes).digest('hex')!==model.hash) throw Error('車身檔不符 '+model.file);
  const source=await io.readBinary(bytes), doc=new Document(), scene=doc.createScene(), buf=doc.createBuffer();
  doc.getRoot().setDefaultScene(scene);
  const {scale:s,x,y,z}=model;
  const batches=new Map();
  for(const [i,node] of source.getRoot().listNodes().entries()){
    if(!model.parts[i]) continue;
    for(const [piece,prim] of node.getMesh().listPrimitives().entries()) {
      const pos=prim.getAttribute('POSITION'), norm=prim.getAttribute('NORMAL');
      const fit=(model.forwardX ? new Matrix4().makeTranslation(x,y,z) : new Matrix4().set(0,0,-s,x, 0,Math.abs(s),0,y, s,0,0,z, 0,0,0,1))
        .multiply(new Matrix4().fromArray(node.getWorldMatrix()));
      const normal=new Matrix3().getNormalMatrix(fit), flip=fit.determinant()<0;
      const P=Array.from({length:pos.getCount()},(_,j)=>new Vector3().fromArray(pos.getElement(j,[])).applyMatrix4(fit));
      const ix=prim.getIndices().getArray(), c=new Vector3();
      const moving=key==='ae86' && (i===2 || i===3) ? lampParts(P,ix) : null;
      for(let j=0;j<ix.length;j+=3) {
        const ids=[ix[j],ix[j+(flip?2:1)],ix[j+(flip?1:2)]];
        c.copy(P[ids[0]]).add(P[ids[1]]).add(P[ids[2]]).multiplyScalar(1/3);
        const name=model.slot(i,c,model.parts[i],moving?.(ids[0]));
        if(!name) continue;
        if(!batches.has(name)) batches.set(name,{v:new Map(),p:[],n:[],f:[]});
        const {v,p,n,f}=batches.get(name);
        for(const k of ids) {
          const id=i+':'+piece+':'+k;
          if(!v.has(id)) {
            v.set(id,v.size);
            p.push(...P[k]);n.push(...new Vector3().fromArray(norm.getElement(k,[])).applyMatrix3(normal).normalize());
          }
          f.push(v.get(id));
        }
      }
    }
  }
  for(const [name,{p,n,f}] of batches){
    const attr=(type,data)=>doc.createAccessor().setType(type).setArray(data).setBuffer(buf);
    const mesh=doc.createPrimitive().setAttribute('POSITION',attr('VEC3',new Float32Array(p)))
      .setAttribute('NORMAL',attr('VEC3',new Float32Array(n))).setIndices(attr('SCALAR',p.length/3>65535?new Uint32Array(f):new Uint16Array(f)));
    scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(mesh)));
  }
  doc.getRoot().getAsset().extras={...source.getRoot().getAsset().extras,
    modifications:'Realigned, exterior remeshed by material, replaced wheels, cabin, badges and lighting. See '+key+'-credits.txt.'};
  await io.write(path.join(import.meta.dirname,'../docs/try',key+'.glb'),doc);
}
