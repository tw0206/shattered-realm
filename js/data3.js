'use strict';
// ================= 三圍屬性：力量 / 敏捷 / 智力 =================
// 每點力量 +20 生命；每點敏捷 +0.3% 移動速度與 +0.5% 攻擊速度；每點智力 +12 魔力；每點「主屬性」+1 攻擊力。
// 英雄的移動速度有上限（SPEED_CAP），每秒普攻次數也有上限（ATK_RATE_CAP）。
// 英雄升級自然成長的敏捷每點另給 +0.15% 攻擊速度；敏捷系英雄的主屬性每點只 +0.7 攻擊力（力量、智力系是 +1）。
// 技能傷害（以及標示了屬性的治療、護盾）會依該技能對應的屬性加成：每點 +0.6%。
const ATTR_K = { hp: 20, mp: 12, ms: 0.003, ias: 0.005, iasNat: 0.0015, dmg: { str: 1, agi: 0.7, int: 1 }, sk: 0.006 }, SPEED_CAP = 8.5, ATK_RATE_CAP = 2.5;
// 近戰英雄的天生優勢：普攻傷害較高、自帶範圍濺射、受到的傷害較低（彌補必須貼身、容易被圍毆的劣勢）
const MELEE = { dmg: 1.3, cleave: 0.55, cleaveR: 3.4, taken: 0.78 };
const LEVEL_CAP = 30, AW_LEVEL = 17;   // 英雄等級上限；技能全滿且到這個等級後可以覺醒一招
const DMGNUM = { on: (() => { try { return localStorage.getItem('sj_dmgnum') !== '0'; } catch (e) { return true; } })() };   // 傷害數字開關（預設開）
const ASSIST_RANGE = 20;   // 這個距離內的英雄即使沒打到最後一下，也能分到 50% 金幣
const ATTR_NAME = { str: TR('力量'), agi: TR('敏捷'), int: TR('智力') }, ATTR_COLOR = { str: '#ff8a70', agi: '#8ff08a', int: '#7fb6ff' };
// [初始值, 每級成長]
const HERO_ATTR = {
  knight: { pri: 'str', str: [25, 3.0], agi: [12, 1.2], int: [14, 1.4] },
  sword: { pri: 'agi', str: [17, 1.8], agi: [26, 3.0], int: [15, 1.5] },
  mage: { pri: 'int', str: [13, 1.4], agi: [14, 1.3], int: [27, 3.2] },
  fox: { pri: 'int', str: [15, 1.6], agi: [17, 1.6], int: [24, 2.9] },
  berserk: { pri: 'str', str: [26, 3.1], agi: [16, 1.6], int: [10, 1.0] },
  ranger: { pri: 'agi', str: [15, 1.6], agi: [25, 3.0], int: [14, 1.4] },
  ninja: { pri: 'agi', str: [16, 1.7], agi: [28, 3.2], int: [12, 1.2] },
  monk: { pri: 'agi', str: [22, 2.4], agi: [23, 2.6], int: [14, 1.4] },
  necro: { pri: 'int', str: [12, 1.3], agi: [13, 1.2], int: [28, 3.3] },
  paladin: { pri: 'str', str: [24, 2.7], agi: [11, 1.1], int: [20, 2.2] },
  engineer: { pri: 'int', str: [14, 1.5], agi: [20, 2.2], int: [24, 2.7] },
  taoist: { pri: 'int', str: [13, 1.4], agi: [15, 1.5], int: [26, 3.1] },
};
for (const k in HERO_ATTR) { HEROES[k].attr = HERO_ATTR[k]; HEROES[k].pri = HERO_ATTR[k].pri; }
// 每個技能吃哪一項屬性（'pri' = 該英雄的主屬性；沒列的技能不受屬性影響）
// 寫成 [主屬性, 副屬性] 的：兩項各算一半（優化規劃第 14 項：原本只吃副屬性、主屬性幾乎用不上的招式，改成主＋副一起算）
const SK_SC = {
  k_charge: 'str', k_flame: ['str', 'int'], k_judge: 'str',
  s_wave: 'agi', s_blink: 'agi', s_orbit: ['agi', 'int'], s_ult: 'agi',
  m_star: 'int', m_grav: 'int', m_shield: 'int', m_meteor: 'int',
  f_fire: 'int', f_heal: 'int', f_summon: 'int', f_ult: 'int',
  z_spin: 'str', z_rage: 'str',
  r_multi: 'agi', r_trap: ['agi', 'int'], r_snipe: 'agi',
  n_poison: ['agi', 'int'], n_stab: 'agi', n_mark: 'agi',
  k_kick: 'agi', k_bell: ['agi', 'str'], k_palm: ['agi', 'str'],
  c_link: 'int', c_reap: 'int', c_harvest: 'int',
  p_light: ['str', 'int'], p_hammer: 'str', p_revive: ['str', 'int'],
  e_turret: 'int', e_mine: ['int', 'agi'], e_mech: ['int', 'str'],
  t_chain: 'int', t_bind: 'int', t_storm: 'int',
  b_thunder: 'pri', b_drain: 'pri',
};
for (const k in SK_SC) SK[k].sc = SK_SC[k];

// ================= 裝備改為帶三圍屬性，有些有加有減 =================
const sgn = v => (v > 0 ? '+' : '') + v;
Object.assign(STAT_TXT, { str: v => TR`力量 ${sgn(v)}`, agi: v => TR`敏捷 ${sgn(v)}`, int: v => TR`智力 ${sgn(v)}`, armor: v => TR`護甲 ${sgn(v)}`, hp: v => TR`生命 ${sgn(v)}`, dmg: v => TR`攻擊力 ${sgn(v)}` });
const setItem = (id, o) => { ITEMS[id] = Object.assign(ITEMS[id] || {}, o); };
// --- 基礎：武器 ---
setItem('blade', { stats: { dmg: 8, agi: 4 } });
setItem('axe', { stats: { dmg: 18, str: 6 } });
setItem('gloves', { stats: { ias: 0.2, agi: 4 } });
setItem('wand', { name: TR('學徒法杖'), icon: '🪄', cat: 'weapon', cost: 300, stats: { dmg: 5, int: 9 } });
setItem('warhammer', { name: TR('蠻力戰錘'), icon: '🔨', cat: 'weapon', cost: 420, stats: { dmg: 14, str: 9, agi: -4 } });
// --- 基礎：防具 ---
setItem('leather', { stats: { armor: 3, agi: 3 } });
setItem('shield', { stats: { armor: 6, str: 4 } });
setItem('gem', { stats: { str: 11 } });
setItem('boots', { stats: { ms: 0.12, agi: 5 } });
setItem('samurai', { name: TR('武士帽'), icon: '👒', cat: 'armor', cost: 330, stats: { armor: 2, str: 7, agi: 4, int: -4 } });
setItem('robe', { name: TR('法師長袍'), icon: '🥻', cat: 'armor', cost: 320, stats: { armor: 1, int: 10, str: -3 } });
setItem('cloak', { name: TR('影舞披風'), icon: '🧥', cat: 'armor', cost: 340, stats: { agi: 11, str: -3, ms: 0.04 } });
// --- 基礎：飾品 ---
setItem('ring', { stats: { hpReg: 4, str: 2 } });
setItem('orb', { stats: { int: 12, mpReg: 1 } });
setItem('cdstone', { stats: { cdr: 0.1, int: 4 } });
setItem('bracer', { name: TR('蠻牛護腕'), icon: '🦬', cat: 'acc', cost: 300, stats: { str: 11, int: -4 } });
setItem('charm', { name: TR('靈貓護符'), icon: '🐈', cat: 'acc', cost: 300, stats: { agi: 9 } });
setItem('glasses', { name: TR('學者眼鏡'), icon: '👓', cat: 'acc', cost: 300, stats: { int: 11, agi: -3 } });
// --- 屬性書（永久） ---
setItem('tome_str', { name: TR('力量之書'), icon: '📕', cat: 'book', cost: 450, tome: { str: 5 }, note: TR('購買後立即永久獲得：力量 +5。不佔物品欄。每買一本任何屬性書，之後的屬性書都會貴 150。') });
setItem('tome_agi', { name: TR('敏捷之書'), icon: '📗', cat: 'book', cost: 450, tome: { agi: 5 }, note: TR('購買後立即永久獲得：敏捷 +5。不佔物品欄。每買一本任何屬性書，之後的屬性書都會貴 150。') });
setItem('tome_int', { name: TR('智慧之書'), icon: '📘', cat: 'book', cost: 450, tome: { int: 5 }, note: TR('購買後立即永久獲得：智力 +5。不佔物品欄。每買一本任何屬性書，之後的屬性書都會貴 150。') });
// --- 合成 ---
setItem('flameblade', { stats: { dmg: 36, str: 12, agi: 4 } });
setItem('bulwark', { stats: { armor: 10, str: 22 } });
setItem('stormblades', { stats: { dmg: 14, ias: 0.45, ms: 0.14, agi: 18 } });
setItem('sagetome', { stats: { int: 30, mpReg: 3, hpReg: 4, cdr: 0.2 } });
setItem('godslayer', { stats: { dmg: 78, ias: 0.6, ms: 0.16, agi: 32, str: 18 } });
setItem('heart', { stats: { armor: 14, str: 62, hpReg: 14 } });
setItem('starcrown', { stats: { int: 68, mpReg: 6, hpReg: 4, cdr: 0.3 } });
// 新的二階合成：有取捨的專精裝
setItem('oniMask', { name: TR('鬼面具'), icon: '👹', cat: 'craft', tier: 2, comps: ['samurai', 'warhammer'], recipe: 300, stats: { dmg: 20, armor: 3, str: 26, agi: 6, int: -10 }, note: TR('力量大幅提升，但智力下降。') });
setItem('shadowGarb', { name: TR('夜行衣'), icon: '🥷', cat: 'craft', tier: 2, comps: ['cloak', 'charm', 'leather'], recipe: 250, stats: { armor: 4, agi: 30, str: -5, ms: 0.08 }, note: TR('敏捷大幅提升，但力量下降。') });
setItem('archRobe', { name: TR('大法師聖袍'), icon: '🧙', cat: 'craft', tier: 2, comps: ['robe', 'glasses', 'wand'], recipe: 300, stats: { dmg: 6, armor: 2, int: 38, str: -5, agi: -4 }, note: TR('智力大幅提升，但力量與敏捷下降。') });

// 電腦隊友的買裝順序（依主屬性）
HEROES.knight.build = ['boots', 'gem', 'shield', 'bulwark', 'ring', 'heart', 'oniMask', 'axe', 'flameblade', 'book_thunder'];
HEROES.berserk.build = ['axe', 'gem', 'boots', 'flameblade', 'oniMask', 'bulwark', 'heart', 'stormblades'];
HEROES.paladin.build = ['gem', 'shield', 'bulwark', 'orb', 'boots', 'heart', 'cdstone', 'ring', 'sagetome'];
HEROES.sword.build = ['blade', 'gloves', 'boots', 'stormblades', 'shadowGarb', 'axe', 'flameblade', 'godslayer', 'bulwark', 'book_drain'];
HEROES.ranger.build = ['blade', 'gloves', 'boots', 'stormblades', 'shadowGarb', 'axe', 'flameblade', 'godslayer', 'bulwark'];
HEROES.ninja.build = ['blade', 'gloves', 'boots', 'stormblades', 'shadowGarb', 'axe', 'flameblade', 'godslayer', 'bulwark'];
HEROES.monk.build = ['gloves', 'gem', 'boots', 'blade', 'stormblades', 'shadowGarb', 'shield', 'bulwark', 'heart'];
for (const k of ['mage', 'necro', 'taoist']) HEROES[k].build = ['orb', 'ring', 'cdstone', 'sagetome', 'boots', 'archRobe', 'starcrown', 'gem', 'bulwark'];
HEROES.mage.build.push('book_blink');
HEROES.fox.build = ['ring', 'boots', 'orb', 'cdstone', 'sagetome', 'archRobe', 'starcrown', 'bulwark', 'book_thunder'];
HEROES.engineer.build = ['orb', 'boots', 'cdstone', 'ring', 'sagetome', 'archRobe', 'starcrown', 'stormblades'];

// 技能加成倍率：h 是「帶著技能資訊的英雄」（見 game.js 的 castProxy）
// scStat：吃一項屬性時是那一項（'str'…），主＋副一起算時是陣列；scStats 一律回傳陣列
function scStat(h, sk) { return sk && sk.sc ? (sk.sc === 'pri' ? h.def.pri : sk.sc) : null; }
function scStats(h, sk) { const st = scStat(h, sk); return !st ? [] : Array.isArray(st) ? st : [st]; }
function scMult(h, sk) { const sts = scStats(h, sk); let m = sts.length && h.attr ? Math.max(0.5, 1 + sts.reduce((a, k) => a + h.attr[k], 0) / sts.length * ATTR_K.sk) : 1;
  if (h.sig && h.sig.up && h.sig.up.dmg && SK[h.sig.up.id] === sk) m *= h.sig.up.dmg;   // 專屬武器強化指定技能
  return m; }
const RAW = u => (u && u.__raw) || u;
const SV = (h, v) => v * scMult(h, h.__sk);   // 治療量、護盾量用
