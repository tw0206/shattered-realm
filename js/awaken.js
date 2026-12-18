'use strict';
// ================= 技能覺醒 =================
// 四個技能全部升滿後，下一次升級可以從四招裡選一招「覺醒」（只能選一招）。
// 覺醒的技能會多出新的特性；之後每升一級，覺醒技能的效果再 +4%。英雄等級上限為 LEVEL_CAP。
const AW_GROW = 0.04;
const awSkill = h => (h.awaken === null || h.awaken === undefined) ? null : h.def.skills[h.awaken];
const awGrow = h => 1 + AW_GROW * Math.max(0, h.level - (h.awakenLv || h.level));
const allMaxed = h => [0, 1, 2, 3].every(i => h.skillLv[i] >= SK[h.def.skills[i]].max);
const canAwaken = h => awSkill(h) === null && h.level >= AW_LEVEL && allMaxed(h);
const awPct = v => Math.round(v * 100) + '%';

// ---- 覺醒附加效果用的小工具（h 是帶著技能資訊的英雄代理，造成的傷害會吃屬性與覺醒加成）----
const AWH = {
  stun(x, z, r, t) { for (const e of enemiesInRadius(x, z, r)) stun(e, t); fxRing(x, z, r, 0xffe680, 0.45); },
  slow(x, z, r, p, t) { for (const e of enemiesInRadius(x, z, r)) addBuff(e, { id: 'awslow', dur: t, ms: -p }); },
  vuln(x, z, r, p, t) { for (const e of enemiesInRadius(x, z, r)) addBuff(e, { id: 'awvuln', dur: t, taken: 1 + p }); fxRing(x, z, r, 0xff60a0, 0.45); },
  shield(u, amt, dur = 6) { u = RAW(u); if (!u.alive) return; addBuff(u, { id: 'awshield', dur, start: v => { v.shield += amt; }, end: v => { v.shield = Math.max(0, v.shield - amt); } }); fxRing(u.x, u.z, 1.6, 0x9fe0ff, 0.5); },
  heroes(h, r) { const s = RAW(h); return G.heroes.filter(a => a.alive && (r >= 900 || dist(a, s) <= r)); },
  heal(h, r, p) { for (const a of AWH.heroes(h, r)) { healUnit(a, a.maxHp * p); fxPillar(a.x, a.z, 0x7dff8a, 0.9, 5, 0.5); } },
  buff(u, id, dur, o) { addBuff(RAW(u), Object.assign({ id: 'aw_' + id, dur }, o)); },
  buffAll(h, r, id, dur, o) { for (const a of AWH.heroes(h, r)) AWH.buff(a, id, dur, o); },
  blast(h, x, z, r, dmg, delay, color = 0xffd070, st = 0) { addFx(new THREE.Group(), Math.max(0.01, delay), null, () => { for (const e of enemiesInRadius(x, z, r)) { damage(h, e, dmg, true); if (st) stun(e, st); } fxRing(x, z, r, color, 0.5); fxBurst(x, 0.6, z, color, 12, 7, 0.3); sfx('boom2'); }); },
  burn(h, x, z, r, dps, dur, color = 0xff7030) { let acc = 0; addFx(new THREE.Group(), dur, (f, k, dt) => { acc += dt; if (acc < 0.5) return; acc -= 0.5; for (const e of enemiesInRadius(x, z, r)) damage(h, e, dps * 0.5, true); fxRing(x, z, r, color, 0.35, 0.12, 1); }); },
  cdr(h, sec, except) { const u = RAW(h); for (let i = 0; i < 4; i++) if (i !== except) u.cds[i] = Math.max(0, u.cds[i] - sec); },
};

// name：覺醒名稱；d(g)：說明（g = 目前的成長倍率）；dmg：效果倍率；cd：冷卻倍率；echo：{delay, mult} 再放一次；flags：數量類加成；on：施放時的附加效果
const AW = {
  // --- 艾德溫 ---
  k_charge: { name: TR('破陣衝鋒'), dmg: 1.4, d: g => TR`傷害 +40%；衝鋒時獲得 ${awPct(0.15 * g)} 最大生命的護盾，持續 6 秒。`, on: (h, x, z, g) => AWH.shield(h, h.maxHp * 0.15 * g) },
  k_flame: { name: TR('煉獄光環'), dmg: 1.5, d: g => TR`傷害 +50%；點燃的瞬間，5.5 範圍內的敵人 6 秒內受到的所有傷害 +${awPct(0.15 * g)}。`, on: (h, x, z, g) => AWH.vuln(h.x, h.z, 5.5, 0.15 * g, 6) },
  k_iron: { name: TR('不動如山'), cd: 0.75, d: g => TR`冷卻 -25%；施放時獲得 ${awPct(0.2 * g)} 最大生命的護盾，並立即恢復 ${awPct(0.1 * g)} 生命。`, on: (h, x, z, g) => { AWH.shield(h, h.maxHp * 0.2 * g); healUnit(RAW(h), h.maxHp * 0.1 * g); } },
  k_judge: { name: TR('天罰'), dmg: 1.35, d: g => TR`傷害 +35%；落地 1.2 秒後引發餘震，再對 6 範圍造成 320 傷害並暈眩 1 秒。`, on: (h, x, z) => AWH.blast(h, x, z, 6, 320, 2.0, 0xffb040, 1) },
  // --- 凌雲 ---
  s_wave: { name: TR('雙燕劍氣'), echo: { delay: 0.35, mult: 0.6 }, d: g => TR`揮出劍氣後，緊接著再揮出第二道（${awPct(0.6 * g)} 傷害）。` },
  s_blink: { name: TR('殘影'), cd: 0.7, d: g => TR`冷卻 -30%；落點留下殘影，0.6 秒後爆炸，對 3.5 範圍造成 260 傷害。`, on: (h, x, z) => AWH.blast(h, x, z, 3.5, 260, 0.6, 0x9fe8ff) },
  s_orbit: { name: TR('御劍成陣'), dmg: 1.5, d: g => TR`傷害 +50%；持續期間移動速度 +${awPct(0.25 * g)}。`, on: (h, x, z, g) => AWH.buff(h, 'orbit', 8, { ms: 0.25 * g }) },
  s_ult: { name: TR('無盡劍域'), dmg: 1.3, d: g => TR`傷害 +30%；施放後，其他三個技能的冷卻立即完成。`, on: h => AWH.cdr(h, 999, 3) },
  // --- 希芙拉 ---
  m_star: { name: TR('雙星'), echo: { delay: 0.3, mult: 0.6 }, d: g => TR`射出光彈後，緊接著再射出第二發（${awPct(0.6 * g)} 傷害）。` },
  m_grav: { name: TR('黑洞'), dmg: 1.6, d: g => TR`傷害 +60%；重力井結束時坍縮爆炸，對 5 範圍造成 420 傷害並暈眩 1 秒。`, on: (h, x, z) => AWH.blast(h, x, z, 5, 420, 4, 0xb080ff, 1) },
  m_shield: { name: TR('星辰庇護'), dmg: 1.5, d: g => TR`護盾量 +50%；12 範圍內的友方英雄也各獲得 ${awPct(0.1 * g)} 最大生命的護盾。`, on: (h, x, z, g) => { for (const a of AWH.heroes(h, 12)) if (a !== RAW(h)) AWH.shield(a, a.maxHp * 0.1 * g, 8); } },
  m_meteor: { name: TR('星落如雨'), dmg: 1.15, flags: { meteor: 6 }, d: g => TR`傷害 +15%，並多降下 6 顆流星。` },
  // --- 白綾 ---
  f_fire: { name: TR('業火'), echo: { delay: 0.4, mult: 0.6 }, d: g => TR`放出狐火後，緊接著再放出一輪（${awPct(0.6 * g)} 傷害）。` },
  f_heal: { name: TR('淨化癒陣'), dmg: 1.4, d: g => TR`治療量 +40%；癒陣範圍內的友方英雄 5 秒內護甲 +${Math.round(8 * g)}。`, on: (h, x, z, g) => { for (const a of G.heroes) if (a.alive && dist2(a.x, a.z, x, z) < 36) AWH.buff(a, 'heal', 5, { armor: 8 * g }); } },
  f_summon: { name: TR('百鬼夜行'), dmg: 1.25, flags: { fox: 2 }, d: g => TR`式神的生命與攻擊 +25%，並多召喚 2 隻。` },
  f_ult: { name: TR('天狐降世'), dmg: 1.4, d: g => TR`傷害 +40%；現身的瞬間立刻治療 14 範圍內的友方英雄 ${awPct(0.2 * g)} 最大生命。`, on: (h, x, z, g) => AWH.heal(h, 14, 0.2 * g) },
  // --- 布蘭 ---
  z_spin: { name: TR('颶風斬'), dmg: 1.35, d: g => TR`傷害 +35%；旋轉期間移動速度 +${awPct(0.3 * g)}。`, on: (h, x, z, g) => AWH.buff(h, 'spin', 3, { ms: 0.3 * g }) },
  z_blood: { name: TR('血怒'), cd: 0.75, d: g => TR`冷卻 -25%；施放時立即恢復 ${awPct(0.15 * g)} 生命，嗜血期間攻擊力 +${Math.round(35 * g)}。`, on: (h, x, z, g) => { healUnit(RAW(h), h.maxHp * 0.15 * g); AWH.buff(h, 'blood', 8, { dmg: 35 * g }); } },
  z_cry: { name: TR('震懾戰吼'), d: g => TR`怒吼會暈眩 7 範圍內的敵人 1.2 秒，並使其 6 秒內受到的所有傷害 +${awPct(0.12 * g)}。`, on: (h, x, z, g) => { AWH.stun(h.x, h.z, 7, 1.2); AWH.vuln(h.x, h.z, 7, 0.12 * g, 6); } },
  z_rage: { name: TR('不死戰神'), cd: 0.85, d: g => TR`冷卻 -15%；狂怒期間攻擊速度 +${awPct(0.5 * g)}、移動速度 +${awPct(0.25 * g)}。`, on: (h, x, z, g) => AWH.buff(h, 'rage', 8, { ias: 0.5 * g, ms: 0.25 * g }) },
  // --- 薇拉 ---
  r_multi: { name: TR('箭雨'), echo: { delay: 0.3, mult: 0.55 }, d: g => TR`射出後緊接著再射出一輪（${awPct(0.55 * g)} 傷害）。` },
  r_trap: { name: TR('連環夾'), dmg: 1.5, d: g => TR`傷害 +50%；每次會在目標兩側多放 2 個陷阱。`, on: (h, x, z, g, L, sk) => { sk.cast(h, L, x + 3.2, z); sk.cast(h, L, x - 3.2, z); } },
  r_eye: { name: TR('神射'), cd: 0.8, d: g => TR`冷卻 -20%；專注期間攻擊力 +${Math.round(45 * g)}，並立刻重置「散射」的冷卻。`, on: (h, x, z, g) => { AWH.buff(h, 'eye', 10, { dmg: 45 * g }); RAW(h).cds[0] = 0; } },
  r_snipe: { name: TR('穿雲箭'), dmg: 1.2, echo: { delay: 1.5, mult: 0.5 }, d: g => TR`傷害 +20%；射出後會再瞄準、追加第二箭（${awPct(0.5 * g)} 傷害）。` },
  // --- 夜鴉 ---
  n_poison: { name: TR('劇毒'), dmg: 1.6, d: g => TR`毒傷害 +60%；淬毒後 6 秒內攻擊速度 +${awPct(0.3 * g)}。`, on: (h, x, z, g) => AWH.buff(h, 'poison', 6, { ias: 0.3 * g }) },
  n_smoke: { name: TR('毒霧'), d: g => TR`煙霧帶毒，範圍內的敵人每秒受到 ${Math.round(70 * g)} 傷害。`, on: (h, x, z, g) => AWH.burn(h, x, z, 5, 70 * g, 6, 0x80e060) },
  n_stab: { name: TR('連刺'), echo: { delay: 0.45, mult: 0.6 }, d: g => TR`背刺後立刻再背刺一次目前生命最高的敵人（${awPct(0.6 * g)} 傷害）。` },
  n_mark: { name: TR('死神降臨'), dmg: 1.3, d: g => TR`傷害 +30%；刻上死兆的瞬間，10 範圍內的敵人被定身 1.5 秒。`, on: h => AWH.stun(h.x, h.z, 10, 1.5) },
  // --- 無塵 ---
  k_kick: { name: TR('旋風腿'), echo: { delay: 0.35, mult: 0.6 }, d: g => TR`踢出後緊接著再踢一次（${awPct(0.6 * g)} 傷害）。` },
  k_bell: { name: TR('金剛不壞'), flags: { bell: 4 }, d: g => TR`可多格擋 4 次；施放時立即恢復 ${awPct(0.12 * g)} 生命。`, on: (h, x, z, g) => healUnit(RAW(h), h.maxHp * 0.12 * g) },
  k_breath: { name: TR('洗髓'), cd: 0.7, d: g => TR`冷卻 -30%；另外 5 秒內移動速度 +${awPct(0.3 * g)}、護甲 +${Math.round(10 * g)}。`, on: (h, x, z, g) => AWH.buff(h, 'breath', 5, { ms: 0.3 * g, armor: 10 * g }) },
  k_palm: { name: TR('萬佛朝宗'), dmg: 1.4, d: g => TR`傷害 +40%；出掌期間自己受到的傷害 -40%。`, on: h => AWH.buff(h, 'palm', 3.6, { taken: 0.6 }) },
  // --- 莫緹絲 ---
  c_link: { name: TR('縛魂鎖鏈'), dmg: 1.5, d: g => TR`傷害 +50%；被鎖住的敵人緩速 ${awPct(Math.min(0.6, 0.35 * g))}，持續 6 秒。`, on: (h, x, z, g) => AWH.slow(x, z, 6, Math.min(0.6, 0.35 * g), 6) },
  c_reap: { name: TR('亡靈大軍'), dmg: 1.3, flags: { skel: 3 }, d: g => TR`骷髏的生命與攻擊 +30%，同時存在的上限 +3，存在時間延長為 1.5 倍。` },
  c_curse: { name: TR('凋零之地'), d: g => TR`被詛咒的土地會腐蝕敵人，每秒造成 ${Math.round(85 * g)} 傷害。`, on: (h, x, z, g) => AWH.burn(h, x, z, 6, 85 * g, 6, 0x9050c0) },
  c_harvest: { name: TR('噬魂'), dmg: 1.3, d: g => TR`傷害 +30%；施放後獲得 ${awPct(0.25 * g)} 最大生命的護盾，其他技能冷卻減少 5 秒。`, on: (h, x, z, g) => { AWH.shield(h, h.maxHp * 0.25 * g, 8); AWH.cdr(h, 5, 3); } },
  // --- 瑟蓮 ---
  p_light: { name: TR('聖光普照'), echo: { delay: 0.5, mult: 0.6 }, d: g => TR`施放後緊接著再放一次（${awPct(0.6 * g)} 效果），治療當下生命比例最低的友方。` },
  p_shield: { name: TR('神聖庇護'), cd: 0.85, d: g => TR`冷卻 -15%；12 範圍內的友方英雄各獲得 ${awPct(0.15 * g)} 最大生命的護盾，自己恢復 ${awPct(0.15 * g)} 生命。`, on: (h, x, z, g) => { for (const a of AWH.heroes(h, 12)) if (a !== RAW(h)) AWH.shield(a, a.maxHp * 0.15 * g, 6); healUnit(RAW(h), h.maxHp * 0.15 * g); } },
  p_hammer: { name: TR('連鎖制裁'), echo: { delay: 0.4, mult: 0.7 }, d: g => TR`擲出聖錘後再擲出第二把（${awPct(0.7 * g)} 傷害），同樣會暈眩目標。` },
  p_revive: { name: TR('神恩'), cd: 0.75, d: g => TR`冷卻 -25%；施放時全場友方英雄 8 秒內攻擊速度 +${awPct(0.4 * g)}、護甲 +${Math.round(8 * g)}。`, on: (h, x, z, g) => AWH.buffAll(h, 999, 'grace', 8, { ias: 0.4 * g, armor: 8 * g }) },
  // --- 墨翎 ---
  e_turret: { name: TR('精工弩臺'), dmg: 1.4, flags: { turret: 1 }, d: g => TR`弩臺的生命與傷害 +40%，並可多架 1 座。` },
  e_over: { name: TR('極限超載'), cd: 0.8, d: g => TR`冷卻 -20%；12 範圍內的友方英雄 8 秒內攻擊速度也 +${awPct(0.3 * g)}。`, on: (h, x, z, g) => AWH.buffAll(h, 12, 'over', 8, { ias: 0.3 * g }) },
  e_mine: { name: TR('地雷陣'), echo: { delay: 0.3, mult: 1 }, d: g => TR`一次撒下兩倍數量的地雷。` },
  e_mech: { name: TR('泰坦機甲'), dmg: 1.3, d: g => TR`護盾量 +30%；啟動時釋放震波，對 7 範圍造成 300 傷害並暈眩 1.5 秒。`, on: h => AWH.blast(h, h.x, h.z, 7, 300, 0.25, 0xffb060, 1.5) },
  // --- 玄霄 ---
  t_chain: { name: TR('連環雷'), dmg: 1.2, flags: { chain: 4 }, d: g => TR`傷害 +20%，並多彈跳 4 次。` },
  t_bind: { name: TR('天羅雷網'), d: g => TR`符咒落地後化為雷網 4 秒，每秒對 6 範圍內的敵人造成 ${Math.round(95 * g)} 傷害。`, on: (h, x, z, g) => AWH.burn(h, x, z, 6, 95 * g, 4, 0xfff27a) },
  t_haste: { name: TR('神速符'), cd: 0.75, d: g => TR`冷卻 -25%；友方英雄另外獲得攻擊速度 +${awPct(0.35 * g)}，持續 6 秒。`, on: (h, x, z, g) => AWH.buffAll(h, 12, 'haste', 6, { ias: 0.35 * g }) },
  t_storm: { name: TR('九天神雷'), echo: { delay: 1.2, mult: 0.5 }, d: g => TR`天雷落下 1.2 秒後，再劈下第二輪（${awPct(0.5 * g)} 傷害）。` },
};
const awText = (h, sid, g) => { const a = AW[sid]; return a ? TR`【覺醒：${a.name}】${a.d(g || 1)}` : ''; };

// ---- 覺醒 ----
function awaken(h, slot) {
  if (!canAwaken(h) || slot > 3) return false;
  h.awaken = slot; h.awakenLv = h.level; h.skillPts = 0; recalc(h);
  const a = AW[h.def.skills[slot]]; fxPillar(h.x, h.z, 0xffd23e, 2.2, 12, 1.2); fxRing(h.x, h.z, 5, 0xffd23e, 0.9); fxBurst(h.x, 1.5, h.z, 0xffe680, 24, 9, 0.35);
  if (h.isPlayer) { msg(TR`技能覺醒：${a.name}！`); sfx('lvl'); } else msg(TR`${h.def.name.split('·')[1]} 的技能覺醒：${a.name}`, 'sm');
  return true;
}
// 數量類的覺醒加成併進 flags
const _recalcAw = recalc;
recalc = function (h) { _recalcAw(h); const a = AW[awSkill(h)]; if (a && a.flags) for (const k in a.flags) h.flags[k] = (h.flags[k] || 0) + a.flags[k]; };
// 效果倍率：覺醒技能的倍率 × 成長；「再放一次」的那一發另外乘上它的比例
const _scMultAw = scMult;
scMult = function (h, sk) { let m = _scMultAw(h, sk); const sid = awSkill(h); if (sid && SK[sid] === sk) m *= (AW[sid].dmg || 1) * awGrow(h); if (h.__em) m *= h.__em; return m; };
const _doCastAw = doCast;
doCast = function (h, slot, sk, L, x, z) {
  _doCastAw(h, slot, sk, L, x, z);
  const u = RAW(h); if (slot > 3 || u.awaken !== slot) return;
  const a = AW[u.def.skills[slot]], g = awGrow(u); if (!a) return;
  if (a.cd) u.cds[slot] = u.cdMax[slot] = u.cdMax[slot] * a.cd;
  if (a.on) a.on(castProxy(u, sk), x, z, g, L, sk);
  if (a.echo) addFx(new THREE.Group(), a.echo.delay, null, () => { if (!u.alive) return;
    const p = new Proxy(u, { get(t, k) { return k === '__sk' ? sk : k === '__raw' ? t : k === '__em' ? a.echo.mult : t[k]; }, set(t, k, v) { t[k] = v; return true; } });
    if (sk.target === 'none' && sk.aoe && !enemiesInRadius(u.x, u.z, sk.aoe).length && sk.needEnemy !== false && AW[u.def.skills[slot]].dmg !== 0 && !/^(p_light)$/.test(u.def.skills[slot])) return;   // 附近已經沒有敵人就不補第二發
    try { sk.cast(p, L, sk.target === 'none' ? u.x : x, sk.target === 'none' ? u.z : z); } catch (e) {} });
};
// 升級：等級上限、提示覺醒、電腦隊友自動選一招覺醒（大招機率較高）
const _gainXpAw = gainXp;
gainXp = function (h, amt) {
  const l0 = h.level; _gainXpAw(h, amt); if (h.level === l0) return;
  if (awSkill(h) !== null) { h.skillPts = 0; return; }
  if (!canAwaken(h)) return;
  if (!h.isPlayer) awaken(h, Math.random() < 0.4 ? 3 : (Math.random() * 3) | 0);
};

// ---- 介面：技能格、提示、快捷鍵 ----
const _skillTipAw = skillTip;
skillTip = function (h, slot) {
  let s = _skillTipAw(h, slot); if (slot > 3) return s; const sid = h.def.skills[slot], a = AW[sid]; if (!a) return s;
  if (h.awaken === slot) s += TR`<br><span style="color:#ffd23e">${awText(h, sid, awGrow(h))}<br>覺醒成長：效果 +${Math.round((awGrow(h) - 1) * 100)}%（之後每升一級再 +${AW_GROW * 100}%）</span>`;
  else if (awSkill(h) === null) s += `<br><span style="color:${canAwaken(h) ? '#ffd23e' : '#b0a070'}">${awText(h, sid, 1)}${canAwaken(h) ? TR('<br>▶ 現在可以覺醒（只能選一招）：點「覺」或按 Ctrl+') + 'QWER'[slot] : TR('<br><span class="c-d">四個技能全滿、英雄到 ${AW_LEVEL} 級後，可選一招覺醒。</span>').replace('${AW_LEVEL}', AW_LEVEL)}</span>`;
  return s;
};
const _cmdDefsAw = cmdDefs;
cmdDefs = function () {
  const a = _cmdDefsAw(), h = G.player; if (!h || G.mode === 'build' || (G.sel && G.sel.kind === 'tower' && G.sel.alive)) return a;
  for (let i = 0; i < 4; i++) { const c = a[i]; if (!c) continue;
    if (h.awaken === i) { c.lv = TR('覺醒'); c.aw = true; }
    else if (canAwaken(h)) { c.plus = true; c.plusTxt = TR('覺'); c.plusFn = () => awaken(h, i); } }
  return a;
};
const _renderCmdAw = renderCmd;
renderCmd = function () {
  _renderCmdAw(); const box = $('cmd'), P = G.player;
  if (P && canAwaken(P) && !P.awPrompt) { P.awPrompt = true; msg(TR('所有技能已滿級！選一招「覺醒」'), ''); msg(TR('點技能圖示上的「覺」，或按 Ctrl+Q/W/E/R（只能選一招）'), 'sm'); }
  CMD.forEach((c, i) => { const el = box.children[i]; if (!el) return; el.classList.toggle('aw', !!(c && c.aw)); const p = el.querySelector('.plus'); if (p && c && c.plusTxt && p.textContent !== c.plusTxt) { p.textContent = c.plusTxt; p.classList.add('awp'); } });
};
addEventListener('keydown', e => {   // Ctrl+QWER：技能都滿了就改成覺醒
  if (G.state !== 'play' || e.repeat || !e.ctrlKey || !e.code.startsWith('Key')) return; const i = 'QWER'.indexOf(e.code.slice(3)); if (i < 0) return;
  const h = G.player; if (h && canAwaken(h)) { e.stopImmediatePropagation(); e.preventDefault(); awaken(h, i); }
}, true);
