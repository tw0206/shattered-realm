'use strict';
// ================= 三套新裝備流派（優化規劃第 18 項第一步，《雪落槍鳴》）=================
// 2026-10-30 每套再加一件「合成・神器」（無影斬月、萬靈天書、春暉神杖），跟舊流派一樣有神器與素材裝備兩條路。
// 每套三件：商店直接買的基礎件 → 合成件 → 用新素材「霜魄」（雪原巨怪營地必掉）做的素材裝備。
//   暴擊：鷹眼匕首 → 斷魂刃 → 霜魄斬鐵　　（普攻機率暴擊；原本只有增益效果才會暴擊，裝備完全沒有）
//   召喚：引魂鈴 → 萬靈法幡 → 霜魄號角　　（召喚物的生命、攻擊力、存在時間）
//   治療輔助：慈光玉墜 → 春風法杖 → 霜魄聖杯（替隊友治療的量＋春風光環）
// 新數值放在每件裝備的 x 裡（不放 stats：stats 只認得原本那幾種）；同一種數值，身上幾件就加幾件（光環取最高）：
//   crit＝暴擊率、critDmg＝暴擊傷害多加的倍數（基本 2 倍）、critChill＝暴擊時讓目標緩速
//   sum＝召喚物生命與攻擊力、sumLife＝召喚物存在時間、sumChill＝召喚物普攻緩速
//   heal＝替隊友治療的量、aura＝春風光環的攻擊速度、auraRegen＝春風光環每秒回復最大生命的比例
// 這支要在 armor2.js、meta.js 之後、icons.js 之前載入。
const G18 = { critCap: 0.75, auraR: 7, tick: 0.5, t: 0 };
const g18P = v => v && Math.round(v * PRICE_MULT / 10) * 10;
const g18 = (id, o) => { ITEMS[id] = Object.assign({}, o, o.cost ? { cost: g18P(o.cost) } : {}, o.recipe ? { recipe: g18P(o.recipe) } : {}); };
// ---------- 暴擊 ----------
g18('hawkdagger', { name: TR('鷹眼匕首'), icon: '🔪', cat: 'weapon', cost: 320, stats: { dmg: 6, agi: 5 }, x: { crit: 0.1 }, note: TR('普攻有 10% 機率暴擊（造成 2 倍傷害）。') });
g18('reaper', { name: TR('斷魂刃'), icon: '🗡️', cat: 'craft', tier: 2, comps: ['hawkdagger', 'gloves'], recipe: 300, stats: { dmg: 22, agi: 16, ias: 0.2 }, x: { crit: 0.2, critDmg: 0.5 }, note: TR('普攻有 20% 機率暴擊，暴擊造成 2.5 倍傷害。') });
g18('frostedge', { name: TR('霜魄斬鐵'), icon: '⚔️', cat: 'mat', tier: 3, comps: ['reaper'], mats: { frostsoul: 2, fang: 2 }, recipe: 450, stats: { dmg: 48, agi: 30, ias: 0.25 }, x: { crit: 0.3, critDmg: 1, critChill: 0.3 }, note: TR('普攻有 30% 機率暴擊，暴擊造成 3 倍傷害，並讓目標緩速 30%，持續 1.5 秒。') });
// ---------- 召喚 ----------
g18('soulbell', { name: TR('引魂鈴'), icon: '🔔', cat: 'acc', cost: 320, stats: { int: 6, mpReg: 1 }, x: { sum: 0.15 }, note: TR('你的召喚物生命與攻擊力 +15%。') });
g18('banner', { name: TR('萬靈法幡'), icon: '🎏', cat: 'craft', tier: 2, comps: ['soulbell', 'orb'], recipe: 300, stats: { int: 20, mpReg: 2 }, x: { sum: 0.35, sumLife: 0.25 }, note: TR('你的召喚物生命與攻擊力 +35%，存在時間 +25%。') });
g18('frosthorn', { name: TR('霜魄號角'), icon: '📯', cat: 'mat', tier: 3, comps: ['banner'], mats: { frostsoul: 2, bark: 2 }, recipe: 450, stats: { int: 40, hpReg: 6, mpReg: 3 }, x: { sum: 0.6, sumLife: 0.4, sumChill: 0.25 }, note: TR('你的召喚物生命與攻擊力 +60%，存在時間 +40%；召喚物的普攻讓敵人緩速 25%。') });
// ---------- 治療輔助 ----------
g18('mercyjade', { name: TR('慈光玉墜'), icon: '💠', cat: 'acc', cost: 320, stats: { int: 5, hpReg: 2 }, x: { heal: 0.12 }, note: TR('替隊友（和萬界之心）治療的量 +12%。') });
g18('springstaff', { name: TR('春風法杖'), icon: '🌿', cat: 'craft', tier: 2, comps: ['mercyjade', 'ring'], recipe: 300, stats: { int: 18, hpReg: 5, mpReg: 1 }, x: { heal: 0.25, aura: 0.12 }, note: TR('替隊友治療的量 +25%。<br>春風光環：7 範圍內的友方英雄（包含自己）攻擊速度 +12%。') });
g18('frostchalice', { name: TR('霜魄聖杯'), icon: '🏆', cat: 'mat', tier: 3, comps: ['springstaff'], mats: { frostsoul: 2, crystal: 2 }, recipe: 450, stats: { int: 40, hpReg: 10, mpReg: 3 }, x: { heal: 0.45, aura: 0.2, auraRegen: 0.01 }, note: TR('替隊友治療的量 +45%。<br>春風光環：7 範圍內的友方英雄（包含自己）攻擊速度 +20%，每秒回復 1% 最大生命。') });

// ---------- 三套流派的神器（2026-10-30）：二階新裝備＋一件舊的二階合成，只花金幣、不用素材；價格跟弒神者同一級 ----------
g18('moonsever', { name: TR('無影斬月'), icon: '🌙', cat: 'craft', tier: 3, comps: ['reaper', 'stormblades'], recipe: 1200, stats: { dmg: 80, agi: 40, ias: 0.5, ms: 0.15 }, x: { crit: 0.4, critDmg: 1.5 }, note: TR('普攻有 40% 機率暴擊，暴擊造成 3.5 倍傷害。') });
g18('soulcodex', { name: TR('萬靈天書'), icon: '📜', cat: 'craft', tier: 3, comps: ['banner', 'sagetome'], recipe: 1100, stats: { int: 60, mp: 400, cdr: 0.2 }, x: { sum: 0.9, sumLife: 0.6 }, note: TR('你的召喚物生命與攻擊力 +90%，存在時間 +60%。') });
g18('springgrace', { name: TR('春暉神杖'), icon: '🌸', cat: 'craft', tier: 3, comps: ['springstaff', 'bulwark'], recipe: 1000, stats: { int: 50, hp: 800, armor: 8, hpReg: 12 }, x: { heal: 0.7, aura: 0.3, auraRegen: 0.02 }, note: TR('替隊友（和萬界之心）治療的量 +70%。<br>春風光環：7 範圍內的友方英雄（包含自己）攻擊速度 +30%，每秒回復 2% 最大生命。') });
// ---------- 把身上裝備的 x 加總到 h.x18 ----------
const _recalcG18 = recalc;
recalc = function (h) { const r = _recalcG18.apply(this, arguments); const x = {};
  for (const it of h.inv) { const d = it && ITEMS[it.id]; if (!d || !d.x) continue; for (const k in d.x) x[k] = k === 'aura' || k === 'auraRegen' ? Math.max(x[k] || 0, d.x[k]) : (x[k] || 0) + d.x[k]; }
  h.x18 = x; return r; };
// ---------- 暴擊：在普攻結算前擲骰，用原本的 critNext（巴雷特換彈後必暴擊那一套）----------
const _attackHitG18 = attackHit;
attackHit = function (u, t) {
  const x = u.kind === 'hero' && u.x18, my = !!(x && x.crit && !u.critNext && Math.random() < Math.min(G18.critCap, x.crit));
  if (my) u.critNext = 2 + (x.critDmg || 0);
  const r = _attackHitG18.apply(this, arguments);
  if (my) { if (u.critNext) u.critNext = 0; else if (x.critChill && t.alive && t.team === 'enemy') addBuff(t, { id: 'x18crit', dur: 1.5, ms: -(t.boss ? x.critChill * 0.5 : x.critChill) }); }
  // 召喚物的普攻緩速
  if (u.kind === 'summon' && t.alive && t.team === 'enemy') { const o = RAW(u.owner), c = o && o.x18 && o.x18.sumChill; if (c) addBuff(t, { id: 'x18sum', dur: 1.5, ms: -(t.boss ? c * 0.5 : c) }); }
  return r;
};
// ---------- 召喚物變強 ----------
// 很多招式是先建出召喚物、之後才設定生命／攻擊／存在時間，所以等它第一次更新時（數值都定好了）才加成
const _summonUpdateG18 = summonUpdate;
summonUpdate = function (u, dt) {
  if (!u.g18done) { u.g18done = true; const own = RAW(u.owner), x = own && own.kind === 'hero' && own.x18;
    if (x && x.sum) { u.maxHp *= 1 + x.sum; u.hp = Math.min(u.maxHp, u.hp * (1 + x.sum)); u.dmg *= 1 + x.sum; }
    if (x && x.sumLife && u.life > 0 && u.life < 1e6) u.life *= 1 + x.sumLife; }
  return _summonUpdateG18.apply(this, arguments);
};
// ---------- 替隊友治療的量 ----------
const _healUnitG18 = healUnit;
healUnit = function (u, amt, quiet) {
  const by = typeof stHero === 'function' && u && u.team === 'ally' ? stHero() : null;
  if (by && by !== u && by.x18 && by.x18.heal && amt > 0) amt *= 1 + by.x18.heal;
  return _healUnitG18.call(this, u, amt, quiet);
};
// ---------- 春風光環 ----------
const _updateG18 = update;
update = function (dt) {
  const r = _updateG18.apply(this, arguments);
  if (G.state === 'play' && G.heroes && (G18.t -= dt) <= 0) { G18.t = G18.tick;
    for (const h of G.heroes) { const x = h.x18; if (!h.alive || !x || !x.aura) continue;
      for (const a of G.heroes) { if (!a.alive || dist2(a.x, a.z, h.x, h.z) > G18.auraR * G18.auraR) continue;
        const cur = a.buffs.find(b => b.id === 'x18aura'); if (!cur || cur.ias <= x.aura) addBuff(a, { id: 'x18aura', dur: G18.tick + 0.2, ias: x.aura });
        // 光環回血算在帶光環的人頭上（戰況的「支援」）
        if (x.auraRegen && a.hp < a.maxHp) { const prev = RUNE_CUR; RUNE_CUR = h.key; try { healUnit(a, a.maxHp * x.auraRegen * G18.tick, true); } finally { RUNE_CUR = prev; } } } } }
  return r;
};
// ---------- 電腦隊友配裝：對得上流派的英雄才會優先挑 ----------
const G18_SUMMON = new Set(['fox', 'necro', 'engineer', 'duqu', 'noel']), G18_HEAL = new Set(['paladin', 'fox']);   // 希芙拉給的是護盾，治療量加成用不到
const _itemScoreG18 = itemScore;
itemScore = function (h, it) { let v = _itemScoreG18.apply(this, arguments); const x = it.x; if (!x) return v;
  if (x.crit) v += h.def.pri === 'int' ? -20 : 25 * (x.crit / 0.1);
  if (x.sum) v += G18_SUMMON.has(h.key) ? 30 * (x.sum / 0.15) : -30;
  if (x.heal) v += G18_HEAL.has(h.key) ? 80 * (x.heal / 0.12) : -30;
  return Math.max(1, v); };
