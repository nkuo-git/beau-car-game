// node src/av12-trial-bake.mjs <解壓後的 scene.gltf>，再跑 node src/trial-lod-bake.mjs av12
// SDC PERFORMANCE，CC BY 4.0，見 docs/try/av12-credits.txt
import {NodeIO,Document} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {Matrix4,Matrix3,Vector3} from 'three';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const file=process.argv[2];
for(const [f,hash] of [[file,'ec5e940c550548d04fb03c4a33631660e23d1aca4c124610abaafa6aa3ee9977'],
  [path.join(path.dirname(file),'scene.bin'),'0bd9972a094b5f1d15d3e0228462f23aaca51ef6cba6222336edf61ab59e1a19']])
  if(createHash('sha256').update(fs.readFileSync(f)).digest('hex')!==hash) throw Error('請用署名檔指定的 glTF');
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS), src=await io.read(file);
const nodes=src.getRoot().listNodes(),doc=new Document(),scene=doc.createScene(),buf=doc.createBuffer();
doc.getRoot().setDefaultScene(scene);
// 還原骨架閉門姿勢。原始兩側骨架角度不同，以完整的一側連同門內飾和鏡座對稱製作。
for(const i of [6,7]) nodes[i].setRotation([0,0,0,1]);
const local=new Matrix4().fromArray(nodes[64].getWorldMatrix()).invert();
const scale=2.7/(14.41-2.63);
const fit=new Matrix4().set(-scale,0,0,1.15+2.63*scale, 0,.235,0,.574, 0,0,-.226,0, 0,0,0,1).multiply(local);
// 保留引擎、管線、前後燈腔和格柵。輪組與駕駛艙使用遊戲可動組件。
const parts={
  paint:[4,65], carbon:[59,66,141],liner:[67,69,110,142],dark:[79,80,81,82],
  stop:[68],smoke:[83,84,85,86,113,114],redTail:[101,115],housing:[103,112,119,121],
  daylight:[104,122],engine:[106,154],chrome:[107,151,153],glass:[109,136,138,156],
  lens:[117,120],reflector:[123],projector:[124],pipe:[140]
};
const door={paint:[9],chrome:[10],carbon:[11,15,18],leather:[12],mirror:[13],glass:[17]};
function bake(name,ids,side=0){
  const positions=[], normals=[], indices=[];
  for(const i of ids){
    const mesh=nodes[i].getMesh(), matrix=fit.clone().multiply(new Matrix4().fromArray(nodes[i].getWorldMatrix()));
    if(side===1)matrix.premultiply(new Matrix4().makeScale(1,1,-1));
    const normal=new Matrix3().getNormalMatrix(matrix),flip=matrix.determinant()<0;
    for(const prim of mesh.listPrimitives()){
      const a=prim.getAttribute('POSITION'),b=prim.getAttribute('NORMAL'),ix=prim.getIndices().getArray();
      const base=positions.length/3, v=new Vector3();
      for(let j=0;j<a.getCount();j++){
        v.fromArray(a.getElement(j,[])).applyMatrix4(matrix).toArray(positions,positions.length);
        v.fromArray(b.getElement(j,[])).applyMatrix3(normal).normalize().toArray(normals,normals.length);
      }
      for(let j=0;j<ix.length;j+=3)indices.push(base+ix[j],base+ix[j+(flip?2:1)],base+ix[j+(flip?1:2)]);
    }
  }
  const attr=(type,data)=>doc.createAccessor().setType(type).setArray(data).setBuffer(buf);
  const Index=positions.length/3>=65535?Uint32Array:Uint16Array;
  const prim=doc.createPrimitive().setAttribute('POSITION',attr('VEC3',new Float32Array(positions)))
    .setAttribute('NORMAL',attr('VEC3',new Float32Array(normals))).setIndices(attr('SCALAR',new Index(indices)));
  const node=doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(prim));
  if(side)node.setExtras({doorSide:side});
  scene.addChild(node);
  console.log(name,indices.length/3);
}
for(const [name,ids] of Object.entries(parts))bake(name,ids);
for(const side of [-1,1])for(const [name,ids] of Object.entries(door))bake(name+(side<0?'L':'R'),ids,side);
doc.getRoot().getAsset().extras={...src.getRoot().getAsset().extras,modifications:'Closed mirrored doors, wheelbase fit, material groups, game wheels and cabin. See av12-credits.txt.'};
await io.write(path.join(import.meta.dirname,'../docs/try/av12.glb'),doc);
