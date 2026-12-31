'use strict';
// ================= 經濟與怪物數量調整 =================
// 裝備變貴：避免太早滿裝後只剩蓋塔可花錢。消耗品與技能書不變。
const PRICE_MULT = 1.35;
for (const id in ITEMS) { const it = ITEMS[id]; if (it.use || it.book) continue;
  if (it.cost) it.cost = Math.round(it.cost * PRICE_MULT / 10) * 10; if (it.recipe) it.recipe = Math.round(it.recipe * PRICE_MULT / 10) * 10; }

// 怪物變多：每波數量提高，難度越高再多一些；每隻的金幣與經驗等比例降低，所以整波的總收入和原本差不多。
const COUNT_MULT = 1.3, COUNT_CAP = 40, MOB_HP = 0.88;   // 數量 +30%，每隻生命略降，整波的總血量約 +14%
DIFF.normal.count = 1; DIFF.hard.count = 1.15; DIFF.hell.count = 1.3;
const countMult = () => COUNT_MULT * ((G.diff && G.diff.count) || 1);
const _waveComp3 = waveComp, CAP_K = {};
waveComp = function (w) {
  const r = _waveComp3(w), c = r.c, m = countMult(); let n = 0;
  for (const k in c) { c[k] = c[k] > 0 ? Math.max(1, Math.round(c[k] * m)) : 0; n += c[k]; }
  CAP_K[w] = n > COUNT_CAP ? COUNT_CAP / n : 1;   // 被上限砍掉多少，每隻的金幣與經驗就少除多少，整波總收入才不會變少
  if (n > COUNT_CAP) for (const k in c) c[k] = Math.floor(c[k] * COUNT_CAP / n);
  return r;
};
const _spawnEnemy3 = spawnEnemy;
spawnEnemy = function (type, lane, w) { const u = _spawnEnemy3(type, lane, w); if (!u.boss && !u.elite) { const m = countMult() * (CAP_K[w] || 1); u.bounty /= m; u.xp /= m; u.hp = u.maxHp = u.maxHp * MOB_HP; } return u; };

// 建塔距離：只能蓋在英雄附近，不能隔著半張地圖遠端蓋塔
const BUILD_RANGE = 16;
const buildInRange = (x, z) => { const h = G.player; return !!h && dist2(x, z, h.alive ? h.x : CORE_POS.x, h.alive ? h.z : CORE_POS.z) <= BUILD_RANGE * BUILD_RANGE; };
