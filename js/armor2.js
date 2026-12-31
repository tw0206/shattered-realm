'use strict';
// ================= 有特殊效果的防具 =================
// 原本防具的特殊效果只有「反彈」一種，這裡補上：緩速攻擊者、定時護盾、低血減傷、守護光環、冰凍新星、浴火重生。
// 都放在商店的「防具」分頁：前四件可以直接買，後面六件用前面的防具合成。
// flags：chill＝近戰打你的敵人緩速（比例）；barrier＋barrierPct＝定時護盾（固定值＋最大生命比例）；laststand＝低血時的減傷比例；
//        guard＝光環給的護甲；nova＝冰凍新星的間隔秒數；phoenix＝浴火重生的冷卻秒數
const ARMOR2 = { barrierCd: 12, lowHp: 0.35, guardR: 7, novaR: 3.5, t: 0 };
// 這個檔在 balance.js 之後才載入，價格要自己乘上裝備漲價倍率（PRICE_MULT），才會和其他裝備一致
const arP = v => v && Math.round(v * PRICE_MULT / 10) * 10;
const ar = (id, o) => { ITEMS[id] = Object.assign({ cat: 'armor' }, o.comps ? { tier: 2 } : {}, o, o.cost ? { cost: arP(o.cost) } : {}, o.recipe ? { recipe: arP(o.recipe) } : {}); };
ar('thornvest', { name: TR('荊棘背心'), icon: '🌵', cost: 360, stats: { armor: 3, str: 3 }, flags: { reflect: 0.12 }, note: TR('受到近戰攻擊時反彈 12% 傷害。') });
ar('frostplate', { name: TR('寒鐵護甲'), icon: '🧊', cost: 400, stats: { armor: 4, str: 3 }, flags: { chill: 0.2 }, note: TR('近戰攻擊你的敵人，移動與攻擊速度 -20%，持續 2 秒。') });
ar('wardstone', { name: TR('守護符石'), icon: '🔰', cost: 380, stats: { str: 5, hpReg: 2 }, flags: { barrier: 100 }, note: TR('每 12 秒獲得一層護盾，可吸收 100 點傷害。') });
ar('spellcloak', { name: TR('抗魔斗篷'), icon: '🧥', cost: 360, stats: { armor: 1, int: 4, mres: 0.15 } });
ar('frostmail', { name: TR('寒霜戰甲'), icon: '❄️', comps: ['frostplate', 'shield'], recipe: 300, stats: { armor: 12, str: 12 }, flags: { chill: 0.35 }, note: TR('近戰攻擊你的敵人，移動與攻擊速度 -35%，持續 2 秒。') });
ar('laststand', { name: TR('不屈戰甲'), icon: '🦾', comps: ['gem', 'leather', 'ring'], recipe: 300, stats: { armor: 6, str: 18, agi: 3, hpReg: 6 }, flags: { laststand: 0.3 }, note: TR('生命低於 35% 時：受到的傷害 -30%，並每秒回復 2% 最大生命。') });
ar('aegis', { name: TR('聖光護符'), icon: '✨', comps: ['wardstone', 'ring'], recipe: 300, stats: { armor: 3, str: 12, hpReg: 8 }, flags: { barrier: 150, barrierPct: 0.06 }, note: TR('每 12 秒獲得一層護盾，可吸收 150 ＋ 6% 最大生命的傷害。') });
ar('guardplate', { name: TR('守護者胸甲'), icon: '🛡️', comps: ['shield', 'leather'], recipe: 350, stats: { armor: 10, str: 10, agi: 3 }, flags: { guard: 5 }, note: TR('守護光環：7 範圍內的友方英雄（包含自己）護甲 +5。') });
ar('glacier', { name: TR('冰魄玄甲'), icon: '🏔️', tier: 3, comps: ['frostmail', 'thornvest'], recipe: 700, stats: { armor: 20, str: 24 }, flags: { chill: 0.4, reflect: 0.3, nova: 8 }, note: TR('近戰攻擊你的敵人緩速 40%，並反彈 30% 傷害。<br>每 8 秒放出冰凍新星，冰凍 3.5 範圍內的敵人 1 秒。') });
ar('phoenix', { name: TR('不死鳥羽衣'), icon: '🪶', tier: 3, comps: ['laststand', 'aegis'], recipe: 800, stats: { armor: 12, str: 36, agi: 3, hpReg: 14 }, flags: { laststand: 0.3, barrier: 150, barrierPct: 0.06, phoenix: 150 },
  note: TR('浴火重生：受到致命傷害時不會陣亡，回復 40% 生命並無敵 2 秒（每 150 秒一次）。<br>保有不屈戰甲與聖光護符的效果。') });

// 物品欄上顯示浴火重生的冷卻
ITEMS.phoenix.cdMax = ITEMS.phoenix.flags.phoenix; ITEMS.phoenix.cdLeft = h => h.phoenixT === undefined ? 0 : Math.max(0, ITEMS.phoenix.cdMax - (G.t - h.phoenixT));
// 緩速攻擊者
const _attackHitAr = attackHit;
attackHit = function (u, t) { _attackHitAr(u, t);
  const c = t.flags && t.flags.chill; if (c && !u.proj && u.alive && u.team !== t.team) { const k = u.boss ? c * 0.5 : c; addBuff(u, { id: 'chill', dur: 2, ms: -k, ias: -k }); } };
// 低血減傷
const _damageAr = damage;
damage = function (src, tgt, amt, magic, noLink) { const f = tgt.flags; if (f && f.laststand && tgt.kind === 'hero' && tgt.hp < tgt.maxHp * ARMOR2.lowHp) amt *= 1 - f.laststand; return _damageAr(src, tgt, amt, magic, noLink); };
// 浴火重生
const _killAr = kill;
kill = function (u, src) { const f = u.flags;
  if (u.alive && u.kind === 'hero' && f && f.phoenix && G.t - (u.phoenixT === undefined ? -999 : u.phoenixT) >= f.phoenix) { u.phoenixT = G.t; u.hp = u.maxHp * 0.4;
    addBuff(u, { id: 'phoenix', dur: 2, start: v => { v.invuln = true; }, end: v => { v.invuln = false; } });
    fxRing(u.x, u.z, 4.5, 0xffa030, 0.6); fxBurst(u.x, 1.4, u.z, 0xffc040, 22, 8, 0.3); sfx('buff'); ft(u.x, u.height + 0.8, u.z, TR('浴火重生'), '#ffc040', 18);
    if (u.isPlayer) msg(TR('🪶 浴火重生！（') + f.phoenix + TR(' 秒後才能再次觸發）'), 'sm'); return; }
  _killAr(u, src); };
// 定時護盾、低血回復、守護光環、冰凍新星：每 0.25 秒處理一次
const _updateAr = update;
update = function (dt) { _updateAr(dt); if (G.state !== 'play') return; ARMOR2.t -= dt; if (ARMOR2.t > 0) return; const step = 0.25 - ARMOR2.t; ARMOR2.t = 0.25;
  for (const h of G.heroes) { const f = h.flags; if (!h.alive || !f) continue;
    if (f.barrier && !h.buffs.some(b => b.id === 'itemBarrier')) { const amt = f.barrier + h.maxHp * (f.barrierPct || 0);
      addBuff(h, { id: 'itemBarrier', dur: ARMOR2.barrierCd, start: v => { v.shield += amt; }, end: v => { v.shield = Math.max(0, v.shield - amt); } }); if (h.onScreen !== false) fxRing(h.x, h.z, h.radius + 1.2, 0xffe9a0, 0.4); }
    if (f.laststand && h.hp < h.maxHp * ARMOR2.lowHp) healUnit(h, h.maxHp * 0.02 * step, true);
    if (f.guard) for (const a of G.heroes) if (a.alive && dist(a, h) < ARMOR2.guardR) addBuff(a, { id: 'guardAura', dur: 0.6, armor: f.guard });
    if (f.nova) { h.novaT = (h.novaT === undefined ? f.nova : h.novaT) - step;
      if (h.novaT <= 0) { const es = enemiesInRadius(h.x, h.z, ARMOR2.novaR); if (es.length) { h.novaT = f.nova; for (const e of es) { stun(e, 1); addBuff(e, { id: 'chill', dur: 2, ms: -0.4, ias: -0.4 }); }
          fxRing(h.x, h.z, ARMOR2.novaR, 0x9fe0ff, 0.5); fxBurst(h.x, 1, h.z, 0xbfeaff, 14, 6, 0.25); } } } } };
