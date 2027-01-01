// node src/trial-lod-bake.mjs。先產生各車超高畫質車身，保留署名與每個可動部件。
import { NodeIO } from '@gltf-transform/core';
import { simplifyPrimitive, weldPrimitive } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import path from 'node:path';

await MeshoptSimplifier.ready;
const dir = path.join(import.meta.dirname,'../docs/try');
const io = new NodeIO();
// AV12 的引擎與尾燈有很多法線接縫。只在小零件上允許跨接縫合併，車殼保護開口。
const trim = { simplify: (...args) => {
  args[5]=['Permissive'];
  return MeshoptSimplifier.simplify(...args);
} };
for (const id of ['supra-a80','av12','gc8','gtr','yaris','ae86','chiron','jesko','sp3','laferrari','huayra','p918','senna']) {
  if(process.argv.length>2 && !process.argv.slice(2).includes(id)) continue;
  for (const tier of ['high','normal']) {
    const normal = tier==='normal';
    const doc=await io.read(path.join(dir,id+'.glb'));
    let total=0;
    for (const mesh of doc.getRoot().listMeshes()) {
      const part=mesh.getName();
      // 這幾台車的黑邊及窗框和門外板相距很近。保護接縫，避免低畫質內層穿過漆面。
      const compact=['gc8','gtr','yaris','ae86','chiron','jesko','sp3','laferrari','huayra','p918','senna'].includes(id);
      const panel=(id==='ae86' && (part.startsWith('pop') || part==='lower')) || compact && ['dark','paint','glass','wing','wingEnd','lens','redTail'].includes(part);
      const shell=id==='sp3' || (id==='huayra' && part==='dark') ? ['paint','glass'].includes(part) : panel || ['paint','carbon','glass'].includes(part);
      for (const prim of mesh.listPrimitives()) {
        weldPrimitive(prim);
        const count=prim.getIndices().getCount()/3;
        // GC8 原本的外板只有八千多個三角形，保留引擎蓋開孔，避免黑色內層穿出。
        const intact = id==='gc8' && ['paint','wing','glass'].includes(part);
        if (count>128 && !intact) {
          // AV12 車門的幾塊大面若再合併，寬體會把門板拉到輪眉外側，整扇門的反光就變黑。
          const compactShell = normal && !(id==='av12' && part==='paint');
          const ratio = panel ? (normal ? .38 : .78)
            : shell ? (compactShell ? .19 : .75) : (normal ? .09 : .62);
          const error = panel ? (normal ? .001 : .0004)
            : shell ? (compactShell ? .003 : .0006) : (normal ? .016 : .002);
          simplifyPrimitive(prim,{simplifier:!shell && id!=='supra-a80' ? trim : MeshoptSimplifier,ratio:Math.max(64/count,ratio),
            lockBorder:shell && id!=='sp3', error});
        }
        const left=prim.getIndices().getCount()/3;
        if (!left) throw Error('零件遺失 '+part);
        total+=left;
        if (count>3500) console.log(part,count,left);
      }
    }
    console.log(id,tier,total);
    await io.write(path.join(dir,id+'-'+tier+'.glb'),doc);
  }
}
