// node src/trial-lod-bake.mjs。先產生兩個超高畫質車身，保留署名與每個可動部件。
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
for (const id of ['supra-a80','av12']) {
  for (const tier of ['high','normal']) {
    const normal = tier==='normal';
    const doc=await io.read(path.join(dir,id+'.glb'));
    let total=0;
    for (const mesh of doc.getRoot().listMeshes()) {
      const part=mesh.getName();
      const shell=part==='paint' || part==='carbon' || part==='glass';
      for (const prim of mesh.listPrimitives()) {
        weldPrimitive(prim);
        const count=prim.getIndices().getCount()/3;
        if (count>128) {
          // AV12 車門的幾塊大面若再合併，寬體會把門板拉到輪眉外側，整扇門的反光就變黑。
          const compactShell = normal && !(id==='av12' && part==='paint');
          const ratio = shell ? (compactShell ? .19 : .43) : (normal ? .09 : .28);
          simplifyPrimitive(prim,{simplifier:!shell && id==='av12' ? trim : MeshoptSimplifier,ratio:Math.max(64/count,ratio),
            lockBorder:shell, error:shell ? (compactShell ? .003 : .001) : (normal ? .016 : .005)});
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
