'use strict';
// ================= 電腦隊友依局勢挑塔（優化規劃第 19 項，《雪落槍鳴》）=================
// 原本電腦隊友只照「箭 → 霜晶 → 奧術 → 雷鳴」的固定順序蓋，最高 5 級、不選專精。改成每次蓋塔前看局勢打分數：
//   接下來三波的怪：疾影獸多 → 霜晶、箭塔；甲殼魔多（護甲高）→ 奧術、雷鳴（魔法傷害）；怪很多 → 奧術、雷鳴（範圍）；
//   虛空術士（會打塔）多 → 出兵塔擋在前面；首領快來了 → 霜晶、箭塔
//   附近已經有的塔：同一種越多分數越低（霜晶的緩速不會疊，扣更多）；附近塔夠多、又有「回春藍圖」→ 回春塔
//   自己是遠程英雄、附近還沒有出兵塔 → 出兵塔（幫忙頂在前面）
// 第 18 波起最高升到 7 級，6 級時也依局勢選專精。數字都在 AIT 裡，太強或太弱改這裡就好。
// 這支要在 towertree.js、towergear.js 之後載入。
const AIT = { near: 14, rnd: 0.6, lateWave: 18, lateLv: 7, base: { arrow: 1, arcane: 1, frost: 1, thunder: 1, barracks: 0.7, heal: 0 } };

// 接下來三波（不含現在這波已經出完的）各種怪的比例
function aitOutlook() {
  const sum = { crawler: 0, runner: 0, brute: 0, caster: 0 }; let n = 0, boss = false;
  for (let w = G.wave + 1; w <= G.wave + 3; w++) { const wc = waveComp(w); if (wc.boss) boss = true;
    for (const k in wc.c) { sum[k] = (sum[k] || 0) + wc.c[k]; n += wc.c[k]; } }
  const r = k => (n ? (sum[k] || 0) / n : 0);
  return { runner: r('runner'), brute: r('brute'), caster: r('caster'), crowd: n / 3, boss };
}
function aitPick(h, sp) {
  const O = aitOutlook(), near = towers.filter(t => t.alive && dist2(t.x, t.z, sp[0], sp[1]) < AIT.near * AIT.near), cnt = {};
  for (const t of near) cnt[t.type] = (cnt[t.type] || 0) + 1;
  const ranged = (h.def.base.range || 2) > 4, sc = Object.assign({}, AIT.base);
  sc.frost += O.runner * 2.5 + (O.boss ? 1 : 0);
  sc.arrow += O.runner * 1 + (O.boss ? 0.6 : 0);
  sc.arcane += O.brute * 1.8 + Math.max(0, O.crowd - 10) * 0.08;
  sc.thunder += O.brute * 1.8 + Math.max(0, O.crowd - 10) * 0.08;
  sc.barracks += O.caster * 2.5 + (ranged && !cnt.barracks ? 0.9 : 0);
  if (twHas('tw_heal') && near.length >= 3 && !cnt.heal) sc.heal = 2.6;
  for (const k in cnt) if (sc[k] !== undefined) sc[k] -= cnt[k] * (k === 'frost' || k === 'heal' ? 2.2 : 1.1);
  let best = null, bs = -1e9;
  for (const k of TW_TYPES) { if (!TOWERS[k] || twTypeOk(k)) continue; const s = sc[k] + Math.random() * AIT.rnd; if (s > bs) { bs = s; best = k; } }
  return best || 'arrow';
}
// 6 級選專精
function aitSpec(u) {
  const O = aitOutlook(), ty = u.type, owner = G.heroes.find(a => a.key === u.by), ranged = owner && (owner.def.base.range || 2) > 4;
  const near = towers.filter(t => t.alive && t !== u && dist2(t.x, t.z, u.x, u.z) < AIT.near * AIT.near).length;
  if (ty === 'arrow') return O.boss ? 'a' : 'b';
  if (ty === 'arcane') return O.brute > 0.3 ? 'b' : 'a';
  if (ty === 'frost') return O.boss || O.runner > 0.3 ? 'a' : 'b';
  if (ty === 'thunder') return O.crowd > 14 ? 'a' : 'b';
  if (ty === 'barracks') return ranged ? 'a' : 'b';
  if (ty === 'heal') return near >= 4 ? 'b' : 'a';
  return 'a';
}
// 換掉 game.js 的 aiTower：哪裡蓋、什麼時候蓋、蓋幾座都跟原本一樣，只有「蓋哪一種」和「升到幾級」改了
aiTower = function (h) {
  if (!AI_TOWER.on || h.isPlayer || G.t < (h.twT || 0)) return; h.twT = G.t + 3;
  let cap = 0; for (const c of AI_TOWER.cap) if (G.wave >= c[0]) cap = c[1];
  const mine = towers.filter(t => t.alive && t.by === h.key), pay = fn => { const g = G.gold; G.gold = h.gold; try { return fn(); } finally { h.gold = G.gold; G.gold = g; } };
  if (mine.length < cap) {
    const sp = AI_TOWER.where === 'guard' ? aiTowerSpot(h) : (aiTowerHome(h.roam ? towers.filter(t => t.alive && t.by).length % 3 : h.lane) || aiTowerHome(1)); if (!sp) return;
    // 同一個地點想好的塔種先記著，錢不夠就等存到為止（不會每 3 秒換一次主意）
    if (!h.twPlan || h.twPlan.n !== mine.length || twTypeOk(h.twPlan.type)) h.twPlan = { n: mine.length, type: aitPick(h, sp) };
    const type = h.twPlan.type, cost = TOWERS.base.cost + Math.round(TOWERS[type].cost * TT.typeK); if (h.gold < cost + AI_TOWER.keep) return;
    if (pay(() => placeTower(type, sp[0], sp[1]))) { const u = towers[towers.length - 1]; u.by = h.key; u.invested = 0; h.twPlan = null; } return; }
  const maxLv = G.wave >= AIT.lateWave ? AIT.lateLv : AI_TOWER.maxLv;
  let best = null, bc = 1e9; for (const t of mine) { if (t.level >= maxLv) continue; const c = t.level + 1 === 6 ? twCostOf(t) : upCost(t); if (c < bc) { bc = c; best = t; } }
  if (best && bc <= h.gold * AI_TOWER.up) { const inv = best.invested; pay(() => upgradeTower(best, best.level + 1 === 6 ? aitSpec(best) : undefined)); best.invested = inv; }
};
