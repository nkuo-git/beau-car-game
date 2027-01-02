// node src/nhverify.mjs [--csv 路徑]。只讀遊戲資料，街景連結供人工開啟。
import './village-node-stub.mjs';
import { buildNeihu } from './neihu.js';
import { NEIHU_DATA as D } from './neihu-data.js';
import { NH_FACE_COUNT, NH_PART_COUNT } from './nhfaces.js';
import { NH_EXTRA_SHOPS } from './nhstores.js';
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

const { values: { csv } } = parseArgs({ options: { csv: { type: 'string' } } });
if (csv !== undefined && !csv.trim()) throw new Error('請在 --csv 後指定檔案路徑');
const world = { colliders: [], places: {}, roads: [] };
const { data: N, info } = buildNeihu(world);
const stats = info.district.blocks;
const [x0,z0,x1,z1] = N.box;
const inside = (x,z) => x>=x0 && x<=x1 && z>=z0 && z<=z1;
const round = v => Math.round(v*10)/10;

// 沿用 neihu.js 的建築碰撞群組與樓高。街角、公園、湖邊等可能覆寫原始樓層。
let fragments=0;
const heights = new Map();
for (const c of world.colliders) {
  if (c.t==='box' && c.g>=1e6) heights.set(c.g-1e6,c.h);
}
function floors(b,bi) {
  const h = heights.get(bi);
  if (h==null) return b.observedLevels || b.blockLevels || b.levels || b.f;
  const ground = b.e.includes(2) ? 4.2 : 3.6;
  return 1+Math.round((h-ground)/3.2);
}

const segments = new Map();
for (const r of N.roads) {
  if (!segments.has(r.nm)) segments.set(r.nm,[]);
  const list = segments.get(r.nm);
  for (let j=1;j<r.n.length;j++) {
    const a=r.n[j-1]*2, b=r.n[j]*2, x=N.nodes[a], z=N.nodes[a+1];
    const dx=N.nodes[b]-x, dz=N.nodes[b+1]-z, len=Math.hypot(dx,dz);
    if (len>.1) list.push({x,z,u:dx/len,v:dz/len,len,r});
  }
}

// 先依核對圖，用一位小數的端點、同名路中線和朝外法線找街景。
// 路口、加寬路或邊界若無解，依 nhDistrict 原始配對條件重算並標明。
function camera(nm,a,b,exact=false) {
  const [x,z,X,Z] = exact ? [...a,...b] : [...a,...b].map(round);
  const mx=(x+X)/2, mz=(z+Z)/2, len=Math.hypot(X-x,Z-z);
  const u=(X-x)/len, v=(Z-z)/len;
  let best=Infinity, result;
  for (const s of segments.get(nm) || []) {
    if (Math.abs(s.u*u+s.v*v)<.54) continue;
    const pad=exact ? 0 : Math.min(.25,s.len*.1);
    const t=Math.max(pad,Math.min(s.len-pad,(mx-s.x)*s.u+(mz-s.z)*s.v));
    const cx=s.x+t*s.u, cz=s.z+t*s.v, dx=mx-cx, dz=mz-cz;
    const d=Math.hypot(dx,dz), front=dz*u-dx*v;
    if (!inside(cx,cz)) continue;
    if (d<.1 || front<.65*d || d>s.r.w/2+(exact ? s.r.sw+9 : 12)) continue;
    const score=exact ? d : d+2*(d-front);
    if (score>=best) continue;
    best=score;
    const heading=Math.round(Math.atan2(dx,-dz)*180/Math.PI+360)%360;
    const lat=(D.center.lat-(cz-N.AZ)/110540).toFixed(7);
    const lon=(D.center.lon+(cx-N.AX)/(111320*Math.cos(D.center.lat*Math.PI/180))).toFixed(7);
    const url=`https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${lat},${lon}&heading=${heading}&pitch=13&fov=100&hl=zh-TW`;
    result={ url, source: exact ? '原始路段' : '路中線' };
  }
  return result;
}

const rows=[], streets=new Map(), shops=new Set(), styles={};
const surveyStyles=new Set(['tile','balcony','shop','office','glass','brick']);
const surveyed={93:new Set(),94:new Set(),95:new Set(),96:new Set(),97:new Set(),103:new Set(),106:new Set(),110:new Set(),115:new Set(),119:new Set()};
let individual=0, checked=0, pending=0, full=0, partial=0, none=0, withLevels=0;
let north=0, ganghua=0, exact=0, missing=0;
for (const [bi,b] of N.bld.entries()) {
  if (!b.blockFaces) continue;
  const fl=floors(b,bi);
  assert(Number.isInteger(fl) && fl>0, `建築 ${bi} 樓層異常`);
  if (b.blockLevels) withLevels++;
  let done=0, total=0;
  for (const [i,f] of b.blockFaces.entries()) {
    if (!f) continue;
    const id=`${bi}/${i}`, a=b.P[i], c=b.P[(i+1)%b.P.length];
    assert(!b.fronts?.[i], `${id} 與手工立面重複`);
    assert(a && c && [...a,...c].every(Number.isFinite) && Math.hypot(c[0]-a[0],c[1]-a[1])>0, `${id} 座標異常`);
    const name=f.nm===-1 ? '' : D.names[f.nm]?.[0];
    assert(typeof name==='string' && segments.has(f.nm), `${id} 路名編號異常`);
    const ids=(f.shops || []).filter(k=>k!=null);
    for (const k of ids) {
      assert(Number.isInteger(k) && NH_EXTRA_SHOPS[k] && !shops.has(k), `${id} 店面 ${k} 重複或不存在`);
      shops.add(k);
    }
    total++;
    styles[f.style]=(styles[f.style] || 0)+1;
    if (!streets.has(name)) streets.set(name,{checked:0,pending:0});
    const street=streets.get(name), ref=f.ref;
    if (f.finish) {
      assert(!ref && !f.fragment && b.blockFaces.some(side=>side?.ref?.style===f.finish.style &&
        side.ref.hex===f.finish.hex), id+' 側牆須對應同棟已核材質，保持待核');
    }
    if (f.fragment) {
      assert(!ref && !ids.length, `${id} 局部紀錄與已核牆或店面重疊`);
      fragments++;
    }
    let view;
    if (ref) {
      assert(!ref.plain || !ids.length, `${id} 非店面牆上有店招`);
      assert(surveyStyles.has(ref.style) && /^[\da-f]{6}$/i.test(ref.hex), `${id} 街景樣式或色碼異常`);
      assert(Number.isInteger(ref.fl) && ref.fl>=0, `${id} 街景樓層異常`);
      const edition=/^[abc](93|94|95|96|97|103|106|110|115|119)F/.exec(ref.trim);
      if (edition) {
        const batch=surveyed[edition[1]];
        assert(ref.individual && ref.custom && ref.trim.slice(edition[0].length)===bi+'x'+i, id+' 逐層外牆位置不符');
        assert(!batch.has(ref.trim), id+' 逐層外牆重複');
        assert(!ref.fl || ref.fl===fl, id+' 街景與遊戲樓層不符');
        batch.add(ref.trim);
      }
      if (ref.individual) individual++;
      checked++; done++; street.checked++;
    } else {
      pending++; street.pending++;
      if ((a[1]+c[1])/2<780) {
        north++;
        if (name==='港華街') ganghua++;
      }
      view=camera(f.nm,a,c) || camera(f.nm,a,c,true);
      if (!view) missing++;
      else if (view.source==='原始路段') exact++;
    }
    rows.push([bi,i,ref?'已核':'待核',name,...a.map(round),...c.map(round),fl,
      ref?.style || f.style,ref?.hex || '',ref?.fl ?? '',ids.length,view?.source || '',view?.url || '']);
  }
  assert(total>0, `建築 ${bi} 沒有立面`);
  if (!done) none++;
  else if (done===total) full++;
  else partial++;
}

// 只核對江南街 71 巷本線，支弄仍分開計算。
const lane71=streets.get('江南街71巷');
assert(lane71?.checked>=55 && lane71.pending===0,'江南街 71 巷立面缺漏');
const laneShops=rows.filter(r=>r[3]==='江南街71巷' && r[12]>0).map(r=>r[0]);
for (const bi of [1440,1450,1451,1452]) assert(laneShops.includes(bi), '江南街 71 巷店面缺漏 '+bi);

// 75 弄還有一面被遮蔽，保留待核。額外確認同一面牆上的店格都有對應到原位置。
for (const [alley,count] of [[16,38],[65,15],[75,16],[93,17]]) {
  const road='江南街71巷'+alley+'弄';
  assert(streets.get(road)?.checked>=count,road+'立面缺漏');
}
for (const [bi,i,count] of [[340,6,9],[355,1,1],[669,5,1],[1446,1,1],[3246,0,1]]) {
  const row=rows.find(r=>r[0]===bi && r[1]===i);
  assert(row?.[12]>=count,'江南街 71 巷支弄店面缺漏 '+bi+'/'+i);
}

assert.equal(surveyed[93].size,678,'試玩 93 逐層外牆缺漏');
assert.equal(surveyed[94].size,300,'試玩 94 逐層外牆缺漏');
assert.equal(surveyed[95].size,300,'試玩 95 逐層外牆缺漏');
assert.equal(surveyed[96].size,300,'試玩 96 逐層外牆缺漏');
assert.equal(surveyed[97].size,400,'試玩 97 逐層外牆缺漏');
assert.equal(surveyed[103].size,400,'試玩 103 逐層外牆缺漏');
assert.equal(surveyed[106].size,500,'試玩 106 逐層外牆缺漏');
assert.equal(NH_PART_COUNT,4,'文德路與港墘路局部立面');
assert.equal(surveyed[110].size,186,'試玩 111 逐層外牆缺漏');
assert.equal(surveyed[115].size,16,'試玩 116 逐層外牆缺漏');
assert.equal(surveyed[119].size,2,'試玩 120 逐層外牆缺漏');
assert.equal(fragments,NH_PART_COUNT,'局部紀錄未對應到唯一的待核牆面');
assert.equal(individual,NH_FACE_COUNT,'逐面紀錄未對應到唯一的遊戲牆面');
assert(rows.length>0 && checked+pending===rows.length);
assert.equal(rows.length,stats.faces,'立面數');
assert.equal(checked,stats.observed,'街景立面數');
assert.equal(full+partial+none,stats.buildings,'建築數');
assert.equal(withLevels,stats.levels,'門牌樓層配對數');
assert.equal(streets.size-Number(streets.has('')),stats.streets,'具名街道數');
assert.deepEqual(styles,stats.styles,'街區樣式分布');
assert.equal(shops.size,stats.shops,'店面數');
assert.equal(shops.size,stats.drawn,'實際繪製店面數');
console.log(`街區立面 ${rows.length} 面，已核 ${checked}（${(100*checked/rows.length).toFixed(2)}%），待核 ${pending}`);
console.log(`建築 ${stats.buildings} 棟，全核 ${full}，部分已核 ${partial}，全待核 ${none}`);
console.log(`具名街道 ${stats.streets} 條，無名路待核 ${streets.get('')?.pending || 0} 面，配對樓層 ${withLevels} 棟，店面 ${shops.size} 間`);
console.log(`北側（牆心 z<780）待核 ${north} 面，其中港華街 ${ganghua} 面`);
console.log(`待核街景連結 ${pending-missing} 筆，含原始路段 ${exact}，無取景點 ${missing}。未連線確認街景。`);
if (csv) {
  const header=['建築索引','牆面索引','狀態','街名','起x','起z','迄x','迄z','遊戲樓層','樣式','牆色','觀察樓層','店面數','取景位置','待查街景網址'];
  const escape=value=>/["\r\n,]/.test(value) ? '"'+String(value).replaceAll('"','""')+'"' : value;
  const text=[header,...rows].map(row=>row.map(escape).join(',')).join('\r\n');
  writeFileSync(csv,'\uFEFF'+text+'\r\n');
  console.log(`已匯出 ${rows.length} 面至 ${csv}`);
}

const continued=N.bld.filter(b=>b.blockFaces?.some(f=>f?.finish));
console.log('同棟延續材質（仍待核）',continued.length,'棟',continued.reduce((n,b)=>n+b.blockFaces.filter(f=>f?.finish).length,0),'面');
