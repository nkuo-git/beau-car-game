// 車站、地標、工地等會取代原有房屋。保留 bld 編號及輪廓，
// 但別把沒有蓋出來的舊騎樓當作行人通道。只在生成完碰撞後執行一次。
export function nhPass(N, colliders, GB) {
  const replaced = new Map();
  N.bld.forEach((b, i) => {
    if (b.core && (b.mrt || b.lm || b.site)) replaced.set(GB + i, b);
  });
  // 若仍有該棟的牆或柱，保留其完整資料。車站本身的碰撞也不動。
  for (const c of colliders) replaced.delete(c.g);
  for (const b of replaced.values()) {
    b.core = null;
    b.e = b.e.map(edge => edge === 2 ? 0 : edge);
  }
  return replaced.size;
}

// 達人高中校牌原在校舍內。朝內湖路二段移到牆外，碰撞盒與校舍留 20 公分。
// 在畫底座、牌面和建立碰撞盒之前共用同一個位置。
export function nhSchoolSign(s) {
  if (s.t !== 'school' || s.nm !== '臺北市私立達人高級中學') return;
  s.p[0] = 1711.193;
  s.p[1] = 902.117;
}
