// 車窗、反射罩、燈組都是獨立網格。只在車漆上投影拉花。
import { canvas, poly, layers, BOX } from './masks.js';
export const LEGACY_LOOK = (() => {
  const solid = (g, pts) => { poly(g, pts); g.fill(); };
  const blank = () => layers({...BOX.front,w:4},[null,null,null,null]);
  const side=blank, rear=blank, top=blank, front=blank;
  function livery(sd, style) {
    const { c, g } = canvas(BOX.side);
    if (style === 'alpine') {
      g.fillStyle = '#182837';
      solid(g, [[-.945,.524],[-.57,.337],[1.01,.316],[1.016,.248],[-.944,.248]]);
      g.fillStyle = '#bdcdd8';
      solid(g, [[-.92,.463],[-.787,.386],[-.715,.415],[-.442,.296],[-.93,.296]]);
      g.fillStyle = '#ffb02e';
      solid(g, [[-.927,.27],[1.023,.27],[1.023,.281],[-.927,.287]]);
    }
    return c;
  }
  return {
    side, rear, top, fronts: { base: front }, nose: () => 'base',
    livery, frontLivery: () => canvas(BOX.front).c, livDefault: 0,
    U: { uXr: -1.325, uXf: 1.425, uFx: [1.72,1.836], uRx: [-1.84,-1.97],
      uWell: [.337,.385,.88], uWellR: [.337,.385,.88], uGlassY: .906 },
  };
})();
