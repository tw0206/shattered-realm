'use strict';
// ================= 第 13、14 位英雄：火之勇者·伊格尼斯、人劍合一·獨缺敗 =================
// 這個檔案要在 ui.js 之前載入（選角畫面會在 ui.js 載入時依 HERO_KEYS 建立名冊）。覺醒在 awaken6.js。

// ---------- 資料 ----------
HEROES.ignis = { name: TR('火之勇者·伊格尼斯'), short: TR('伊'), realm: TR('艾爾蘭'), role: TR('鬥士・近戰'), color: '#e2531b',
  desc: TR('傳承火之意志的勇者，面對魔王仍不退縮。三種火焰姿態可以同時開啟，魔力養得起多少，他就有多強。'),
  base: { hp: 680, mp: 260, dmg: 36, armor: 2.5, atkInt: 1.4, range: 2.0, speed: 5.3, hpReg: 1.9, mpReg: 1.0 }, grow: { hp: 78, mp: 20, dmg: 3.9, armor: 0.4 },
  skills: ['i_fire', 'i_flame', 'i_blaze', 'i_ult'], build: ['axe', 'ring', 'boots', 'flameblade', 'orb', 'bulwark', 'godslayer', 'heart'] };
HEROES.duqu = { name: TR('人劍合一·獨缺敗'), short: TR('獨'), realm: TR('蒼玄'), role: TR('御劍・遠程'), color: '#4f9dc4',
  desc: TR('一生只求一敗的劍客。自己不出手，身邊的飛劍會替他穿梭殺敵（每次穿刺 60% 攻擊力，路徑上的敵人全部命中）；飛劍越多，他越強。'),
  base: { hp: 600, mp: 300, dmg: 30, armor: 2, atkInt: 1.5, range: 11, speed: 5.1, hpReg: 1.7, mpReg: 1.2 }, grow: { hp: 70, mp: 26, dmg: 3.4, armor: 0.35 }, proj: 0x9fe8ff,
  skills: ['d_qi', 'd_blood', 'd_forest', 'd_ult'], build: ['axe', 'boots', 'gem', 'flameblade', 'gloves', 'bulwark', 'godslayer', 'heart'] };
Object.assign(HERO_ATTR, { ignis: { pri: 'str', str: [25, 3.0], agi: [15, 1.5], int: [14, 1.4] }, duqu: { pri: 'str', str: [24, 2.9], agi: [14, 1.4], int: [17, 1.7] } });
for (const k of ['ignis', 'duqu']) { HEROES[k].attr = HERO_ATTR[k]; HEROES[k].pri = 'str'; if (!window.SJ_HIDE_NEW) HERO_KEYS.push(k); }   // SJ_HIDE_NEW：先行發布版不開放這兩位（index.html 最上面的開關）

// drain：三個姿態開啟時每秒消耗的魔力，隨該招的技能等級提高（1～4 級）。三招滿級全開＝每秒 38。
// 2026-10-31 平衡：火的引爆、燚的劍氣與爆炸加強（原本燚完全不吃攻擊力，打王是全部英雄倒數）
const IG = { hopT: 0.16, drain: [L => [4, 6, 9, 12][Math.max(1, L) - 1], L => [4, 6, 9, 12][Math.max(1, L) - 1], L => [5, 8, 11, 14][Math.max(1, L) - 1]], range: L => 6.5 + 1.5 * L, boom: L => 20 + 15 * L, boomMul: 0.2, ult: L => 70 + 50 * L, ultMul: 0.5, ultBoom: L => 150 + 150 * L, ultBoomMul: 1.5, bN: L => [2, 3, 3, 4][L - 1], bP: L => 0.4 + 0.05 * L, col: [0xe0200a, 0xff8a1e, 0xffd23e] };   // 三個姿態的代表色：深紅、亮橘、金黃
const DQ = { qN: L => [1, 1, 2, 2][L - 1], qT: L => [8, 10, 10, 12][L - 1], wN: L => [1, 1, 2, 2][L - 1], wCap: L => [0.4, 0.5, 0.6, 0.7][L - 1], base: 0.6, eR: L => [5, 5.5, 6, 7][L - 1], eS: L => [0.3, 0.35, 0.4, 0.5][L - 1], eB: L => 0.1 + 0.05 * L, rT: L => 5 + L, rP: L => 0.07 + 0.02 * L };
const stanceSkill = (i, name, icon, desc) => ({ name, icon, max: 4, mana: 0, cd: 1, target: 'none', stance: i, desc, cast(h) { const r = RAW(h); r.st = r.st || [false, false, false]; r.st[i] = !r.st[i]; sfx(r.st[i] ? 'fire' : 'buff'); fxRing(r.x, r.z, 2.2, IG.col[i], 0.4); if (r.st[i]) fxPillar(r.x, r.z, IG.col[i], 1, 6, 0.4); } });
Object.assign(SK, {
  i_fire: stanceSkill(0, TR('火'), '🔥', L => TR`【姿態・可與其他姿態同時開啟】開啟後，普攻命中時引爆，對 4 範圍內所有敵人追加 ${IG.boom(L)}＋${Math.round(IG.boomMul * 100)}% 攻擊力的火焰傷害。開啟期間每秒消耗 ${IG.drain[0](L)} 魔力（技能等級越高消耗越多），魔力用完會自動關閉。再按一次關閉。`),
  i_flame: stanceSkill(1, TR('炎'), '☄️', L => TR`【姿態・可與其他姿態同時開啟】開啟後，普攻改為射出火焰劍氣，射程 ${IG.range(L)}。遠程時保有近戰的傷害加成，但失去近戰的減傷與濺射。開啟期間每秒消耗 ${IG.drain[1](L)} 魔力。`),
  i_blaze: stanceSkill(2, TR('焱'), '🎇', L => TR`【姿態・可與其他姿態同時開啟】開啟後，普攻命中後會彈跳到附近 ${IG.bN(L)} 名敵人，每跳造成 ${Math.round(IG.bP(L) * 100)}% 傷害（同時開著「火」時，每一跳也會對被彈到的那一隻追加一半的引爆傷害）。開啟期間每秒消耗 ${IG.drain[2](L)} 魔力。`),
  i_ult: { name: TR('燚'), icon: '🌋', max: 3, ult: true, mana: [150, 200, 250], cd: [90, 80, 70], target: 'point', range: 12, aoe: 6, ai: 'aoe',
    desc: L => TR`以指定地點為中心，依序閃身到周圍五個位置，每次朝中心放出一道長 22 的火焰劍氣（${IG.ult(L)}＋${Math.round(IG.ultMul * 100)}% 攻擊力的傷害，每一道比前一道強 15%、也更寬），最後閃到中心引爆，對 6 範圍造成 ${IG.ultBoom(L)}＋${Math.round(IG.ultBoomMul * 100)}% 攻擊力的傷害。施放期間無法操作，仍會受傷。`,
    cast(h, L, x, z) { ignisUlt(h, L, x, z); } },
  d_qi: { name: TR('以氣凝劍'), icon: '🗡️', max: 4, mana: [70, 80, 90, 100], cd: 18, target: 'none', aoe: 14, ai: 'summon',
    desc: L => TR`額外凝出 ${DQ.qN(L)} 把飛劍（每次穿刺 35% 攻擊力），持續 ${DQ.qT(L)} 秒。`,
    cast(h, L) { const r = RAW(h), n = DQ.qN(L), T = DQ.qT(L) * (r.flags.duquQ ? 1.5 : 1); for (let i = 0; i < n; i++) swordAdd(r, 'q', T, 0.35, { L }); fxRing(r.x, r.z, 3, 0x9fe8ff, 0.5); fxPillar(r.x, r.z, 0x9fe8ff, 1, 7, 0.4); sfx('buff'); } },
  d_blood: { name: TR('以血凝劍'), icon: '🩸', max: 4, mana: [70, 80, 90, 100], cd: 14, target: 'none', aoe: 12, ai: 'self1', needEnemy: true,
    desc: L => TR`自動鎖定 12 範圍內最大生命最高的敵人當作祭品，凝出 ${DQ.wN(L)} 把血劍，持續 8 秒。血劍每次穿刺的傷害＝祭品最大生命的 5%（最低 20% 攻擊力，最高 ${Math.round(DQ.wCap(L) * 100)}% 攻擊力），對路徑上所有敵人都有效。`,
    cast(h, L) { const r = RAW(h), t = enemiesInRadius(r.x, r.z, 12).sort((a, b) => b.maxHp - a.maxHp)[0]; if (!t) return;
      const mul = clamp(t.maxHp * 0.05 / Math.max(1, getDmg(r)), 0.2, DQ.wCap(L)); for (let i = 0; i < DQ.wN(L); i++) swordAdd(r, 'w', 8, mul, { L, prey: t });
      fxBeam(V3(t.x, t.height, t.z), V3(r.x, 2, r.z), 0xff3050, 0.5, 0.14); fxRing(t.x, t.z, t.radius + 1.5, 0xff3050, 0.6); fxBurst(t.x, 1.5, t.z, 0xff3050, 14, 6, 0.26, 0.5); sfx('zap'); } },
  d_forest: { name: TR('以劍成林'), icon: '🎋', max: 4, mana: [80, 90, 100, 110], cd: 16, target: 'point', range: 12, aoe: 6, ai: 'aoe',
    desc: L => TR`在指定地點展開 ${DQ.eR(L)} 範圍的劍陣 6 秒：範圍內敵人緩速 ${Math.round(DQ.eS(L) * 100)}%，飛劍在裡面飛得更快、傷害 +${Math.round(DQ.eB(L) * 100)}%。`,
    cast(h, L, x, z) { swordZone(h, L, x, z); } },
  d_ult: { name: TR('以人化劍'), icon: '⚔️', max: 3, ult: true, mana: [180, 230, 280], cd: [100, 90, 80], target: 'none', aoe: 13, ai: 'self', needEnemy: true,
    desc: L => TR`全身化為 10 把飛劍自動攻擊 ${DQ.rT(L)} 秒（每把每次穿刺 ${Math.round(DQ.rP(L) * 100)}% 攻擊力）。期間不會受到任何傷害、敵人也無法鎖定你，仍然可以移動劍群。`,
    cast(h, L) { swordUlt(h, L); } },
});
for (const k of ['i_fire', 'i_ult', 'd_forest', 'd_ult']) SK[k].sc = 'str';

// 專屬武器（配方價格已含 balance.js 的 1.35 倍）
sig('ignis', { name: TR('旋轉烈焰劍'), icon: '🔥', comps: ['flameblade'], recipe: 680, stats: { dmg: 56, str: 46 }, flags: { ignis: 1 },
  note: TR('【魔力改吃力量】每點額外力量 +12 魔力上限，每點力量 +0.01 魔力回復／秒。<br>【普攻】每第四下揮出一圈旋轉火焰，對 4.5 範圍造成 60% 傷害。<br>【燚】劍氣從 5 道增為 10 道，而且每一道都是最大寬度（十道劍氣的總傷害是原本五道的 150%，仍逐道遞增）。') });
sig('duqu', { name: TR('歸墟劍匣'), icon: '🗃️', comps: ['flameblade'], recipe: 680, stats: { dmg: 36, str: 40, ias: 0.2 }, flags: { duqu: 1, duquQ: 1 },
  note: TR('【普攻】常駐飛劍從 1 把變 2 把。<br>【以氣凝劍】持續時間 +50%。<br>【以人化劍】飛劍從 10 把增為 14 把。') });
Object.assign(SIG_FLAG_SK, { ignis: ['i_ult', () => TR('劍氣增為 10 道，每道都是最大寬度')], duquQ: ['d_qi', () => TR('持續時間 +50%')], duqu: ['d_ult', () => TR('飛劍增為 14 把')] });

// ---------- 外型 ----------
Object.assign(HERO_LOOK, {
  ignis: { base: 'Knight_M', skin: 'ignis', recolor: { hue: 0, gray: 2, graySat: 0.82, lit: 0.62 }, show: ['Knight_Cape'], hold: { r: ['Knight', '2H_Sword'] }, holdMul: 0xff9a40, holdEmissive: 0xff5a10,
    anims: { idle: '2H_Melee_Idle', atk: ['IG_Chop', '2H_Melee_Attack_Slice'], cast: 'Cheer' } },
  duqu: { base: 'Mage_M', skin: 'duqu', recolor: { hue: -60, sat: 0.22, lit: 1.3, paint: [[0.62, 0.02, 0.73, 0.22, 122, 82, 46]] }, show: [], anims: { atk: ['Spellcast_Shoot'], cast: 'Spellcast_Raise' } },
});
// 一束平滑、越往下越細的頭髮：f(t) 回傳 [x,y,z]，r0→r1 是粗細
// 標記 f() 裡加到頭上的東西是「會被換成會飄的頭髮」的那一段（looks2.js 的 LOOK_HAIR；選角、商店的預覽還是看得到這段）
function tailTag(b, f) { const n = b.head.children.length; f(); for (const o of b.head.children.slice(n)) o.userData.lkTail = true; }
function hairTube(b, mat, f, r0, r1, seg = 22) { const pts = []; for (let i = 0; i <= seg; i++) { const p = f(i / seg); pts.push(new THREE.Vector3(p[0], p[1], p[2])); }
  const curve = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(curve, seg, 1, 7, false), pos = g.attributes.position, P = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) { const t = Math.floor(i / 8) / seg, r = (r0 + (r1 - r0) * t) * (t < 0.08 ? 0.5 + t * 6 : 1); curve.getPointAt(Math.min(1, t), P); pos.setXYZ(i, P.x + (pos.getX(i) - P.x) * r, P.y + (pos.getY(i) - P.y) * r, P.z + (pos.getZ(i) - P.z) * r); }
  g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.castShadow = true; b.head.add(m); const e = pts[seg]; b.head.add(mk(GEO.sphLow, mat, e.x, e.y, e.z, r1)); }
// 獨缺敗：把法師模型腰帶上掛的藥水瓶和小皮包拿掉（只影響他自己用的那份模型資料）
let _dqGeo = null;
function dqTrimBelt(b) { let r = b.head; while (r.parent) r = r.parent; let sm = null; r.traverse(o => { if (o.isSkinnedMesh && !sm) sm = o; }); if (!sm || !sm.geometry.index) return;
  if (!_dqGeo) { const g = sm.geometry.clone(), P = g.attributes.position, U = g.attributes.uv, ix = g.index.array, keep = [];
    const beltV = v => Math.abs(v - 0.0525) < 0.004 || Math.abs(v - 0.098) < 0.004 || Math.abs(v - 0.146) < 0.004 || Math.abs(v - 0.191) < 0.004;   // 腰帶本體用的那幾格顏色
    const junk = i => { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), u = U.getX(i), v = U.getY(i); if (y < 0.5 || y > 1.1 || z < 0.18) return false;
      if (x > 0.1 && ((u > 0.27 && u < 0.31 && v > 0.45) || (u < 0.1 && v > 0.5))) return true;   // 右腰的藥水瓶
      if (x > -0.01 && u > 0.4 && u < 0.45 && ((v > 0.16 && v < 0.23) || (v > 0.05 && v < 0.105))) return true;   // 藥水瓶的掛帶
      if (x < -0.25 && y > 0.62 && y < 0.71 && z > 0.24 && u > 0.385 && u < 0.475 && v < 0.21) return true;   // 小皮包的扣子
      return x < -0.15 && y < 0.78 && z > 0.22 && u > 0.63 && u < 0.72 && v < 0.23 && !beltV(v); };   // 左腰的小皮包
    const inL = i => P.getX(i) < -0.15 && P.getY(i) > 0.5 && P.getY(i) < 0.78 && P.getZ(i) > 0.22;   // 小皮包所在的那一小塊：三個點都在裡面、而且有任何一點屬於皮包，就整片拿掉
    for (let i = 0; i < ix.length; i += 3) { const a = ix[i], b2 = ix[i + 1], c = ix[i + 2], n = junk(a) + junk(b2) + junk(c);
      if (n === 3 || (n > 0 && inL(a) && inL(b2) && inL(c))) continue; keep.push(a, b2, c); }
    g.setIndex(keep); _dqGeo = g; }
  sm.geometry = _dqGeo;
  const bone = b.hips || b.spine || b.chest; if (!bone) return; r.updateMatrixWorld(true);   // 皮包後面的腰帶原本是空的，補一小段木色腰帶
  const patch = mk(GEO.box, M(0x452006, 0, { roughness: 1 }), -0.265, 0.688, 0.285, 0.2, 0.115, 0.04); patch.rotation.y = -0.42; r.add(patch); patch.updateMatrixWorld(true); bone.attach(patch); }
Object.assign(HERO_PARTS, {
  // 伊格尼斯：紅髮往後梳，後腦一束螺旋大捲的高馬尾，金色頭帶與髮環
  ignis(b) { const hair = M(0x6e0705, 0, { roughness: 0.6 }), hi = M(0x800c06, 0, { roughness: 0.6 }), gold = M(0xffd24a, 0x805010, { metalness: 0.7, roughness: 0.3 });
    b.head.add(mk(GEO.sph, hair, 0, 0.82, -0.04, 0.54, 0.41, 0.55), mk(GEO.sph, hair, 0, 0.5, -0.14, 0.55, 0.5, 0.46));
    const band = mk(GEO.torus, gold, 0, 0.74, 0, 0.5, 0.5, 0.7); band.rotation.x = Math.PI / 2 - 0.12; b.head.add(band);
    for (const s of [-1, 1]) { const f = mk(GEO.sph, hair, s * 0.22, 0.9, 0.28, 0.3, 0.15, 0.24); f.rotation.z = -s * 0.3; b.head.add(f); }   // 瀏海
    const tie = mk(GEO.torus, gold, 0, 1.0, -0.44, 0.17, 0.17, 0.6); tie.rotation.x = 0.9; b.head.add(tie);
    tailTag(b, () => { for (let j = 0; j < 3; j++) hairTube(b, j === 1 ? hi : hair, t => { const k = t * 13 + j * 2.1, sp = 0.05 + 0.13 * t; return [Math.cos(k) * sp, 1.0 + 0.22 * Math.sin(Math.min(1, t * 3) * Math.PI / 2) - 1.75 * t, -0.48 - 0.36 * Math.min(1, t * 2.5) + Math.sin(k) * sp]; }, 0.15, 0.06, 36); }); },
  // 獨缺敗：銀色髮冠束起又長又直的高馬尾，兩鬢各一縷貼著臉頰的髮絲，背後斜背一把劍
  duqu(b) { const hair = M(0x08080b, 0, { roughness: 0.5 }), silver = M(0xd8e0ea, 0x303840, { metalness: 0.8, roughness: 0.25 }), wrap = M(0x2a3a4a), blade = M(0xbfe8ff, 0x3a8ab0, { metalness: 0.6, roughness: 0.3 });
    dqTrimBelt(b);
    b.head.add(mk(GEO.sph, hair, 0, 0.3, -0.36, 0.42, 0.42, 0.3));
    const cr = mk(GEO.taper, silver, 0, 1.08, -0.2, 0.11, 0.2, 0.11); cr.rotation.x = -0.35; b.head.add(cr); const pin = mk(GEO.cyl8, silver, 0, 1.08, -0.2, 0.018, 0.56, 0.018); pin.rotation.z = Math.PI / 2; b.head.add(pin);
    tailTag(b, () => hairTube(b, hair, t => [0, 1.1 + 0.22 * Math.sin(Math.min(1, t * 3) * Math.PI / 2) - 1.95 * t, -0.3 - 0.44 * Math.sin(Math.min(1, t * 2) * Math.PI / 2) + 0.1 * t * t], 0.17, 0.06, 26));
    for (const s of [-1, 1]) hairTube(b, hair, t => [s * (0.39 + 0.06 * Math.sin(t * Math.PI * 0.6)), 0.7 - 0.5 * t, 0.37 + 0.02 * t], 0.04, 0.012, 12);
    // 背後的劍：劍柄在右肩上方、劍尖朝下（整組轉半圈，劍身末端加一個劍尖）
    const g = new THREE.Group(); g.position.set(0, 0.22, -0.42); g.rotation.z = 0.6 + Math.PI; g.add(mk(GEO.box, blade, 0, 0.1, 0, 0.13, 1.25, 0.04), mk(GEO.cone6, blade, 0, 0.83, 0, 0.066, 0.22, 0.02), mk(GEO.box, silver, 0, -0.56, 0, 0.36, 0.06, 0.07), mk(GEO.cyl8, wrap, 0, -0.76, 0, 0.045, 0.34, 0.045), mk(GEO.sphLow, silver, 0, -0.95, 0, 0.06)); b.chest.add(g); },
});

// ================= 伊格尼斯 =================
const isIgnis = u => u.kind === 'hero' && u.key === 'ignis';
const igOn = (h, i) => !!(h.st && h.st[i]) && h.skillLv[i] > 0;
// 放一段傷害，期間暫時乘上倍率（用在「遠程仍保有近戰傷害加成」這類情況）
function withDmgMul(h, mul, fn) { if (mul === 1) return fn(); const b = { id: '_tmp', t: 0, dur: 9, dmgMul: mul }; h.buffs.push(b); try { return fn(); } finally { const i = h.buffs.indexOf(b); if (i >= 0) h.buffs.splice(i, 1); } }
function igBoom(h, t, half) { const L = h.skillLv[0], amt = (IG.boom(L) + getDmg(h) * IG.boomMul) * (half ? 0.5 : 1), src = castProxy(h, SK.i_fire);
  if (half) { damage(src, t, amt, true); fxBurst(t.x, 1, t.z, 0xff9030, 5, 6, 0.26, 0.3); return; }   // 彈跳的引爆只打被彈到的那一隻
  for (const e of enemiesInRadius(t.x, t.z, 4)) damage(src, e, amt, true);
  fxRing(t.x, t.z, 4, 0xff5a14, 0.35); fxBurst(t.x, 1, t.z, 0xff9030, half ? 6 : 12, 8, 0.3, 0.4); if (typeof igAwBoom === 'function') igAwBoom(h, t, L); }
const _attackHitIg = attackHit;
attackHit = function (u, t) {
  if (!isIgnis(u)) return _attackHitIg(u, t);
  if (IG_DEFER === u) { u.igQ.push({ t: igDelay(u), tg: t }); return; }   // 近戰：等劍揮下去那一刻才算命中
  igHit(u, t);
};
function igHit(u, t) { withDmgMul(u, u.proj ? MELEE.dmg : 1, () => _attackHitIg(u, t)); igExtra(u, t); }
// 出手的那一刻先記下來，等動作揮到位（約 0.27 秒，攻速越快越短）才真的打中／射出劍氣
let IG_DEFER = null;
const igDelay = u => 0.4 / Math.max(1.5, 1 / Math.max(0.3, getAtkInt(u)));
const _spawnProjIg = spawnProj;
spawnProj = function (o) { if (IG_DEFER && o.src === IG_DEFER) { IG_DEFER.igQ.push({ t: igDelay(IG_DEFER), proj: o }); return; } return _spawnProjIg(o); };
function igExtra(u, t) {
  if (igOn(u, 0)) igBoom(u, t, false);
  // 焱：一跳接一跳（A→B 落地、受傷後，才從 B 跳往 C），下一隻在落地那一刻才挑；三昧真火的火線也在落地時拉
  if (igOn(u, 2)) { const L = u.skillLv[2], aw = typeof awOn === 'function' && awOn(u, 'i_blaze'), n = IG.bN(L) + (aw ? 3 : 0), pct = aw ? 1 : IG.bP(L), hit = [t], tok = u.igSmTok || null;
    const hop = (cur, i) => { if (i >= n || !u.alive) return; let nx = null, bd = 49; for (const e of units) if (isFoe(e) && !hit.includes(e)) { const d = dist2(e.x, e.z, cur.x, cur.z); if (d < bd) { bd = d; nx = e; } } if (!nx) return;
      hit.push(nx); const a = V3(cur.x, (cur.height || 2) * 0.5, cur.z), p = V3(nx.x, (nx.height || 2) * 0.5, nx.z); if (typeof fxFlameHop === 'function') fxFlameHop(a, p); else fxBeam(a, p, 0xffb040, 0.22, 0.12);
      rgLater(IG.hopT, () => { if (typeof igHopHook === 'function') igHopHook(u, tok, a, p); if (nx.alive) { damage(u, nx, getDmg(u) * MELEE.dmg * pct, false); if (igOn(u, 0)) igBoom(u, nx, true); } hop(nx, i + 1); }); };
    hop(t, 0); }
  if (u.flags.ignis) { u.igN = (u.igN || 0) + 1; if (u.igN % 4 === 0) { const c = u.proj ? t : u; for (const e of enemiesInRadius(c.x, c.z, 4.5)) damage(u, e, getDmg(u) * 0.6, false);
      fxRing(c.x, c.z, 4.5, 0xffa030, 0.45); fxRing(c.x, c.z, 3, 0xffe080, 0.3); fxSlash(c.x, c.z, u.face, 0xff7020, 4); sfx('slash'); } }
  if (typeof igAwPierce === 'function' && u.proj) igAwPierce(u, t);
}
// ---- 姿態開著時的辨識：身邊飄著「火／炎／焱」的字、劍上有對應的效果；法陣只在開啟的那一下閃一次 ----
const IG_GLYPH = [TR('火'), TR('炎'), TR('焱')]; let _igGlyph = null;
function igGlyphTex(i) { if (!_igGlyph) _igGlyph = IG_GLYPH.map((ch, k) => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), col = '#' + IG.col[k].toString(16).padStart(6, '0');
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = 'bold 92px "DFKai-SB","標楷體","KaiTi","Microsoft JhengHei",serif';
    x.shadowColor = col; x.shadowBlur = 18; x.fillStyle = col; for (let n = 0; n < 3; n++) x.fillText(ch, 64, 68);   // 疊幾次讓光暈厚一點
    x.shadowBlur = 0; x.lineWidth = 5; x.strokeStyle = 'rgba(40,6,0,.9)'; x.strokeText(ch, 64, 68); x.fillStyle = '#fff6e0'; x.fillText(ch, 64, 68);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; }); return _igGlyph[i]; }
function igStanceFx(h, st, dt) {
  if (!h.igFx) { const sp = k => new THREE.SpriteMaterial({ map: k, transparent: true, depthWrite: false, toneMapped: false }), F = h.igFx = { t: 0, prev: [false, false, false], glyph: [], sword: null };
    for (let i = 0; i < 3; i++) { const g = new THREE.Sprite(sp(igGlyphTex(i))); g.material.opacity = 0.5; g.scale.set(0.95, 0.95, 1); g.visible = false; h.mesh.add(g); F.glyph.push(g); }
    // 劍上的效果掛在右手握著的劍上（劍身沿著手的 +Y 方向）
    const slot = h.char && h.char.bones && h.char.bones.handslotr, blade = slot && slot.children.filter(o => o.isMesh && o.visible).pop();
    if (blade) { blade.material = blade.material.clone(); F.mat = blade.material; F.em0 = F.mat.emissive.getHex(); F.emI0 = F.mat.emissiveIntensity;
      const G3 = new THREE.Group(); slot.add(G3);
      F.q = [0.55, 1.0, 1.45].map(y => { const s = new THREE.Sprite(glowMat(IG.col[0], 0.8)); s.position.set(0, y, 0); s.scale.set(0.7, 0.9, 1); G3.add(s); return s; });   // Q：劍身燒成紅色、沿著劍身三團火
      // W：劍尖往外延伸出一截橘色的劍氣（像劍變長了），呼應「普攻變成射出劍氣」
      F.w = new THREE.Group(); F.wm = fxMat(IG.col[1], 0.8); const qi = new THREE.Mesh(GEO.cone6, F.wm); qi.scale.set(0.17, 1.25, 0.06); qi.position.y = 2.3; F.w.add(qi);
      const qi2 = new THREE.Mesh(GEO.cone6, fxMat(0xfff0c0, 0.9)); qi2.scale.set(0.07, 0.95, 0.03); qi2.position.y = 2.15; F.w.add(qi2); const wg = new THREE.Sprite(glowMat(IG.col[1], 0.7)); wg.position.y = 1.75; wg.scale.set(0.8, 0.8, 1); F.w.add(wg); G3.add(F.w);
      F.e = [0, 1, 2].map(() => { const s = new THREE.Sprite(glowMat(IG.col[2], 1)); s.scale.set(0.22, 0.22, 1); G3.add(s); return s; }); } }                       // E：三顆金色火星繞著劍身跳
  const F = h.igFx; F.t += dt; const on = [0, 1, 2].filter(i => st[i]);
  for (let i = 0; i < 3; i++) { if (st[i] && !F.prev[i]) fxRune(h.x, h.z, 3.4 + i * 0.9, IG.col[i], 0.75, 'ignis'); F.prev[i] = st[i];   // 法陣只在開啟的那一下出現
    const g = F.glyph[i], k = on.indexOf(i); g.visible = k >= 0; if (k >= 0) { const a = F.t * 1.6 + k * (6.2832 / on.length); g.position.set(Math.cos(a) * 1.55, 2.5 + Math.sin(F.t * 3 + i * 2) * 0.12, Math.sin(a) * 1.55); } }
  if (F.mat) { F.mat.emissive.setHex(st[0] ? 0xff2008 : F.em0); F.mat.emissiveIntensity = st[0] ? 1.6 + Math.sin(F.t * 9) * 0.3 : F.emI0;
    F.q.forEach((s, j) => { s.visible = st[0]; if (st[0]) { const f = 0.75 + Math.sin(F.t * 13 + j * 2.1) * 0.2; s.scale.set(0.6 * f, 0.9 * f, 1); } });
    F.w.visible = st[1]; if (st[1]) { F.wm.opacity = 0.65 + Math.sin(F.t * 8) * 0.2; F.w.scale.y = 1 + Math.sin(F.t * 8) * 0.06; }
    F.e.forEach((s, j) => { s.visible = st[2]; if (st[2]) { const a = F.t * 9 + j * 2.094; s.position.set(Math.cos(a) * 0.3, 0.5 + ((F.t * 1.3 + j * 0.37) % 1) * 1.2, Math.sin(a) * 0.3); } }); } }
// 姿態的持續效果：耗魔、遠程切換、腳下的火圈、電腦隊友自己開關
function ignisTick(h, dt) {
  if (h.igQ && h.igQ.length) { if (!h.alive) h.igQ.length = 0; for (const q of h.igQ) q.t -= dt;
    while (h.igQ.length && h.igQ[0].t <= 0) { const q = h.igQ.shift(), tg = q.proj ? q.proj.target : q.tg; if (!tg || !tg.alive) continue;
      if (q.proj) { _spawnProjIg(q.proj); igProjLook(h, tg); } else igHit(h, tg); } }
  const st = h.st || (h.st = [false, false, false]); let use = 0;
  for (let i = 0; i < 3; i++) { if (st[i] && h.skillLv[i] <= 0) st[i] = false; if (st[i]) use += IG.drain[i](h.skillLv[i]); }
  if (use) { h.mp -= use * dt; if (h.mp <= 0) { h.mp = 0; st[0] = st[1] = st[2] = false; if (h.isPlayer) msg(TR('魔力耗盡，姿態全部關閉'), 'sm bad'); } }
  const ranged = st[1]; h.proj = ranged ? 0xff8a30 : 0; h.atkRange = ranged ? IG.range(h.skillLv[1]) + (typeof awOn === 'function' && awOn(h, 'i_flame') ? 3 : 0) : h.def.base.range;
  igStanceFx(h, st, dt);
  if (!h.isPlayer && G.state === 'play') { h.igAi = (h.igAi || 0) - dt; if (h.igAi <= 0) { h.igAi = 0.6;
      const near = enemiesInRadius(h.x, h.z, 13).length, ok = h.mp > h.maxMp * 0.25;
      st[0] = near > 0 && ok && h.skillLv[0] > 0; st[2] = near > 1 && ok && h.mp > h.maxMp * 0.4 && h.skillLv[2] > 0; st[1] = near > 0 && ok && h.skillLv[1] > 0 && h.hp < h.maxHp * 0.45; } }
}
// 直劈的動作前搖太長（0.86 秒才劈下去），剪掉前面一段，讓兩種攻擊動作都在 0.4 秒左右劈到
Object.defineProperty(CLIPS, 'IG_Chop', { configurable: true, get() { const c = THREE.AnimationUtils.subclip(CLIPS['2H_Melee_Attack_Chop'], 'IG_Chop', 14, 49, 30); Object.defineProperty(CLIPS, 'IG_Chop', { value: c }); return c; } });
// 火焰劍氣的貼圖：邊緣柔和的彎月、拖在後面的火痕、一團光暈（都是畫出來的，沒有外部檔案）
const IG_PLANE = new THREE.PlaneGeometry(1, 1);
let _igTex = null;
function igTex() { if (_igTex) return _igTex;
  const mkc = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; };   // 標成 sRGB，顏色才會照畫的樣子出來（不然橘紅會被提亮成黃色）
  const cres = mkc(256, 128, x => { const path = () => { x.beginPath(); x.arc(128, 150, 122, Math.PI + 0.3, 2 * Math.PI - 0.3); x.arc(128, 215, 150, 2 * Math.PI - 0.68, Math.PI + 0.68, true); x.closePath(); };
    x.shadowColor = 'rgba(215,30,5,1)'; x.shadowBlur = 24; x.fillStyle = 'rgba(235,60,12,0.95)'; path(); x.fill();
    x.shadowColor = 'rgba(255,110,20,1)'; x.shadowBlur = 12; x.fillStyle = 'rgba(255,125,25,0.95)'; path(); x.fill();
    x.shadowColor = 'rgba(255,200,80,1)'; x.shadowBlur = 8; x.strokeStyle = 'rgba(255,225,130,0.95)'; x.lineWidth = 5; x.lineCap = 'round'; x.beginPath(); x.arc(128, 150, 116, Math.PI + 0.5, 2 * Math.PI - 0.5); x.stroke(); });
  const streak = mkc(64, 256, x => { const g = x.createLinearGradient(0, 0, 64, 0); g.addColorStop(0, 'rgba(210,30,5,0)'); g.addColorStop(0.5, 'rgba(255,130,30,1)'); g.addColorStop(1, 'rgba(210,30,5,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 256);
    x.globalCompositeOperation = 'destination-in'; const a = x.createLinearGradient(0, 0, 0, 256); a.addColorStop(0, 'rgba(0,0,0,0.9)'); a.addColorStop(0.35, 'rgba(0,0,0,0.45)'); a.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = a; x.fillRect(0, 0, 64, 256); });
  const glow = mkc(128, 128, x => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,225,130,1)'); g.addColorStop(0.25, 'rgba(255,135,30,0.9)'); g.addColorStop(0.6, 'rgba(225,50,10,0.45)'); g.addColorStop(1, 'rgba(190,20,5,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
  return _igTex = { cres, streak, glow }; }
// 火焰用一般混色，不用發光疊加：疊加在亮的草地上會整片變成黃白色，看起來不像火
const igMat = (map, op) => { const m = new THREE.MeshBasicMaterial({ map, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }); m.userData.fx = true; return m; };
// 一團會膨脹淡出的火光
function igPuff(x, y, z, s, dur, col, op = 1) { const mat = new THREE.SpriteMaterial({ map: igTex().glow, transparent: true, depthWrite: false, toneMapped: false }); mat.userData.fx = true;
  const sp = new THREE.Sprite(mat); sp.position.set(x, y, z); addFx(sp, dur, (f, k) => { const q = s * (0.4 + 0.8 * k); sp.scale.set(q, q, 1); mat.opacity = op * (1 - k * k); }); }
// 彎月形的火焰劍氣（平貼地面的一片，凸的那一面朝前），後面拖一道火痕
function igCrescent(w, col) { const g = new THREE.Group(), c1 = new THREE.Mesh(IG_PLANE, igMat(igTex().cres, 1)); c1.rotation.x = -Math.PI / 2; c1.scale.set(w * 2.3, w * 2.0, 1); c1.position.set(0, 1, w * 0.5); g.add(c1); return g; }
function igWave(sx, sz, d, len, w, speed, col, onHit) { const g = igCrescent(w, col), tr = new THREE.Mesh(IG_PLANE, igMat(igTex().streak, 0.7)), hit = new Set(), T = len / speed;
  tr.rotation.x = -Math.PI / 2; tr.position.y = 0.3; g.add(tr); g.rotation.y = Math.atan2(-d.nx, -d.nz);
  addFx(g, T + 0.25, f => { const kk = Math.min(1, f.t / T), x = sx + d.nx * len * kk, z = sz + d.nz * len * kk, L = Math.min(len * kk, 12) + 0.01, fade = kk >= 1 ? Math.max(0, 1 - (f.t - T) / 0.25) : 1;
    g.position.set(x, 0, z); tr.scale.set(w * 1.5, L, 1); tr.position.z = L / 2; g.children[0].material.opacity = fade; tr.material.opacity = 0.7 * fade;
    if (kk < 1) for (const e of enemiesInRadius(x, z, w)) if (!hit.has(e)) { hit.add(e); onHit(e); } }); }
// 「炎」的遠程普攻：把剛射出去的那顆光球換成小一號的彎月劍氣
function igProjLook(h, tg) { const p = PROJ[PROJ.length - 1]; if (!p || p.src !== h) return; p.m.material.visible = false; const g = igCrescent(1.1, 0xffd0a0), s = 1 / p.m.scale.x; g.scale.setScalar(s); g.position.y = -1 * s; g.rotation.y = Math.atan2(-(tg.x - h.x), -(tg.z - h.z)); p.m.add(g); }
// 大招：照星形的順序（上、左下、右、左、右下）閃到五個位置各放一道劍氣，最後回到中心引爆
function ignisUlt(hp, L, x, z) {
  const h = RAW(hp), sigOn = !!h.flags.ignis, aw = typeof awOn === 'function' && awOn(h, 'i_ult'), N = sigOn ? 10 : 5, R = 9, base = IG.ult(L) + getDmg(h) * IG.ultMul, ang0 = [90, 234, 18, 162, 306];
  x = clamp(x, -MAP + 11, MAP - 11); z = clamp(z, -MAP + 11, MAP - 11);
  const pts = []; for (let i = 0; i < N; i++) { const a = (ang0[i % 5] + (i >= 5 ? 36 : 0)) * Math.PI / 180; pts.push([x + Math.cos(a) * R, z - Math.sin(a) * R]); }
  fxRing(x, z, R, 0xff5a14, 0.8, 0.2, 1); fxRing(x, z, 6, 0xffb040, 0.6, 0.2, 1);
  let i = 0, t = 0.15; const step = sigOn ? 0.26 : 0.4;
  h.action = { cancel() {}, update(dt) { t -= dt; if (t > 0) return false;
    if (i < N) { const [px, pz] = pts[i], k = i / Math.max(1, N - 1), mult = sigOn ? 0.75 * (1 + 0.6 * i / 9) : 1 + 0.15 * i, w = sigOn ? 4.5 : 2.5 + 2 * k;
      igPuff(h.x, 1.2, h.z, 4, 0.3, 0xff7a30); h.x = px; h.z = pz; h.face = h.faceT = Math.atan2(x - px, z - pz); h.reqAnim = h.char.A.atk[i % 2]; h.reqSpeed = 2.2;
      const d = dirTo(h, x, z, 22, true); igPuff(px, 1.4, pz, 5, 0.35, 0xffa040);
      igWave(px, pz, d, 22, w, 70, i % 2 ? 0xffb040 : 0xff6a1c, e => { damage(hp, e, base * mult, true); igPuff(e.x, 1.2, e.z, 3, 0.3, 0xffa040); });
      if (typeof igAwWall === 'function' && aw) igAwWall(h, L, px, pz, d);
      G.shake = Math.max(G.shake, 0.25); sfx('slash'); sfx('fire'); i++; t = step; return false; }
    igPuff(h.x, 1.2, h.z, 4, 0.3, 0xff7a30); h.x = x; h.z = z; const r = aw ? 9 : 6;
    for (const e of enemiesInRadius(x, z, r)) { damage(hp, e, IG.ultBoom(L) + getDmg(h) * IG.ultBoomMul, true); if (aw) stun(e, 1.5); }
    const eo = aw ? 0.62 : 1;   // 覺醒後爆炸範圍變大，蓋住的畫面多，透明一點
    igPuff(x, 1.5, z, r * 3.2, 0.8, 0xff6a20, eo); igPuff(x, 3, z, r * 2, 0.6, 0xffe090, eo); for (let j = 0; j < 6; j++) igPuff(x + Math.cos(j * 1.05) * r * 0.55, 1.2, z + Math.sin(j * 1.05) * r * 0.55, r * 1.2, 0.55 + j * 0.04, 0xff8a30, eo); fxRing(x, z, r, 0xff5a14, 0.7); fxRing(x, z, r * 0.6, 0xffe080, 0.5); fxBurst(x, 1, z, 0xffb040, 50, 16, 0.42, 0.8); G.shake = Math.max(G.shake, 0.9); sfx('boom'); sfx('boom2');
    h.anchor = { x, z }; return true; } };
}
// 專屬武器：魔力改吃力量
const _recalcIg = recalc;
recalc = function (h) { _recalcIg(h); if (h.key === 'ignis' && h.flags.ignis) { const r = h.maxMp > 0 ? h.mp / h.maxMp : 1; h.maxMp += h.attrBonus.str * 12; h.mp = r * h.maxMp; h.mpReg += h.attr.str * 0.01; } };

// ================= 獨缺敗：飛劍 =================
// 每把飛劍：位置、朝向、速度；像巡弋飛彈一樣朝目標轉向、穿過去、再繞回來。穿過誰就打誰（同一個敵人有短暫的命中間隔）。
// 劍的形狀：有劍尖的劍身＋細一點的劍柄（護手另外用一個小方塊橫在 z=-0.62），不然只有一根長條加護手會像十字架
const SW_GEO = (() => { const sh = new THREE.Shape(); [[0, 0.98], [0.07, 0.72], [0.095, 0.5], [0.085, -0.58], [0.035, -0.58], [0.035, -0.9], [0.06, -0.96], [-0.06, -0.96], [-0.035, -0.9], [-0.035, -0.58], [-0.085, -0.58], [-0.095, 0.5], [-0.07, 0.72]].forEach((q, i) => i ? sh.lineTo(q[0], q[1]) : sh.moveTo(q[0], q[1]));
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false }); g.rotateX(Math.PI / 2); g.translate(0, 0.025, 0); return g; })(), SW_COL = { base: [0xcff4ff, 0x4fb8e0], q: [0xe8fbff, 0x7fd0ff], w: [0xff6070, 0xd01030], r: [0xffffff, 0x9fd8ff] };
function swordAdd(h, type, life, mul, o) {
  const c = SW_COL[type], g = new THREE.Group(), m = new THREE.Mesh(SW_GEO, M(c[0], c[1])); m.castShadow = false; g.add(m, mk(GEO.box, M(c[0], c[1]), 0, 0, -0.62, 0.42, 0.06, 0.08));
  const gl = new THREE.Sprite(glowMat(c[1], 0.8)); gl.scale.set(1.5, 1.5, 1); g.add(gl); if (type !== 'r' && typeof glowOn === 'function') glowOn(g);   // 大招的劍又大又多，不加泛光，不然整片過亮
  if (type === 'r') { g.scale.setScalar(1.9); gl.scale.set(1.3, 1.3, 1); gl.material.opacity = 0.45; }   // 以人化劍的劍比較大、比較亮，本人消失時畫面才不會空
  const a = rand(0, 6.28); g.position.set(h.x + Math.cos(a) * 1.5, 2.2, h.z + Math.sin(a) * 1.5); scene.add(g);
  const s = Object.assign({ type, life, mul, g, gl, x: g.position.x, z: g.position.z, ang: a, hitT: new Map(), orb: rand(0, 6.28), prey: null, L: 1 }, o || {});
  (h.swords = h.swords || []).push(s); return s;
}
function swordDel(h, s) { scene.remove(s.g); s.gl.material.dispose(); const i = h.swords.indexOf(s); if (i >= 0) h.swords.splice(i, 1); }
function swordsClear(h, type) { if (!h.swords) return; for (const s of h.swords.slice()) if (!type || s.type === type) swordDel(h, s); }
function swordZone(hp, L, x, z) { const h = RAW(hp), r = DQ.eR(L), m = auraMesh(0x7fd0ff, 1); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.17, z); m.scale.setScalar(r * 1.085);   // 底圖的圓畫在 0.92 的位置，乘 1.085 剛好等於作用半徑 r
  const zone = h.swZone = { x, z, r, bonus: DQ.eB(L), t: 6, L }; let acc = 0, acc2 = 0;
  if (typeof awOn === 'function' && awOn(h, 'd_forest')) { let bd = 1e9; for (const e of units) if (isFoe(e)) { const d = dist2(e.x, e.z, x, z), lim = 2.5 + e.radius; if (d < lim * lim && d < bd) { bd = d; zone.focus = e; } }   // 覺醒：點在敵人身上，那一隻就是所有飛劍的頭號目標
    if (zone.focus) { const fc = zone.focus; ft(fc.x, fc.height + 1, fc.z, TR('劍指'), '#ff7080', 16); fxRing(fc.x, fc.z, fc.radius + 2, 0xff5060, 0.5);
      // 被鎖定的那一隻頭上懸著一把劍尖朝下的紅劍
      const mat = new THREE.MeshBasicMaterial({ color: 0xe01020, transparent: true, opacity: 0.95, depthWrite: false }); mat.userData.fx = true;
      const sg = new THREE.Group(), tilt = new THREE.Group(), guard = new THREE.Mesh(GEO.box, mat); guard.position.set(0, 0, -0.62); guard.scale.set(0.42, 0.06, 0.08); tilt.add(new THREE.Mesh(SW_GEO, mat), guard); tilt.rotation.x = Math.PI / 2; tilt.scale.setScalar(1.1);
      const gl = new THREE.Sprite(glowMat(0xff2030, 0.7)); gl.scale.set(1.6, 1.6, 1); sg.add(tilt, gl);
      addFx(sg, 6, (f, k) => { sg.visible = fc.alive; sg.position.set(fc.x, fc.height + 1.25 + Math.sin(f.t * 4) * 0.15, fc.z); sg.rotation.y = f.t * 2.5; mat.opacity = k > 0.9 ? (1 - k) * 9.5 : 0.95; }); } }
  fxRing(x, z, r, 0x9fe8ff, 0.6); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28; fxPillar(x + Math.cos(a) * r * 0.85, z + Math.sin(a) * r * 0.85, 0x9fe8ff, 0.3, 7, 0.6); } sfx('buff');
  addFx(m, 6, (f, k, dt) => { m.rotation.z += dt * 0.5; m.material.opacity = 0.45 * (k > 0.85 ? (1 - k) / 0.15 : 1); zone.t = 6 * (1 - k); acc += dt; acc2 += dt;
    if (acc >= 0.3) { acc = 0; const fc = zone.focus; if (fc && fc.alive) fxRing(fc.x, fc.z, fc.radius + 1.2, 0xff5060, 0.3, 0.25, 0.7); for (const e of enemiesInRadius(x, z, r)) addBuff(e, { id: 'swforest', dur: 0.5, ms: -(e.boss ? DQ.eS(L) * 0.5 : DQ.eS(L)) }); }
    if (acc2 >= 1 && typeof dqAwRain === 'function') { acc2 = 0; dqAwRain(hp, h, zone); } }, () => { if (h.swZone === zone) h.swZone = null; }); }
function swordUlt(hp, L) { const h = RAW(hp), n = h.flags.duqu ? 14 : 10;
  addBuff(h, { id: 'duqu_r', dur: DQ.rT(L), start(u) { u.invuln = true; u.untarget = true; u.char.model.visible = false; for (let i = 0; i < n; i++) swordAdd(u, 'r', 99, DQ.rP(L), { L });
      // 本體的位置：腳下一圈劍陣，上方懸著一把半透明的巨劍慢慢轉，讓玩家知道自己在哪裡
      const fx = new THREE.Group(), ring = auraMesh(0x9fe8ff, 0.55, 'duqu'); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.16; ring.scale.setScalar(7); fx.add(ring);
      const gm = new THREE.MeshBasicMaterial({ color: 0xa8d4e6, transparent: true, opacity: 0.4, depthWrite: false }), big = new THREE.Group(), bl = new THREE.Mesh(SW_GEO, gm), gd = new THREE.Mesh(GEO.box, gm); gd.position.set(0, 0, -0.62); gd.scale.set(0.42, 0.06, 0.08); big.add(bl, gd); big.rotation.x = Math.PI / 2; big.scale.setScalar(3.4);
      const spin = new THREE.Group(); spin.position.y = 4.2; spin.add(big); const hg = new THREE.Sprite(glowMat(0x9fe8ff, 0.16)); hg.scale.set(4, 7, 1); spin.add(hg); fx.add(spin); spin.userData.spin = 2.2; u.mesh.add(fx); u.rFx = fx; u.rSpin = spin; fxPillar(u.x, u.z, 0x9fe8ff, 2, 14, 0.6); fxBurst(u.x, 2, u.z, 0xdff6ff, 30, 12, 0.3, 0.6); sfx('blink'); },
    end(u) { u.invuln = false; u.untarget = false; u.char.model.visible = true; if (u.rFx) { u.mesh.remove(u.rFx); if (typeof disposeObj === 'function') disposeObj(u.rFx); u.rFx = u.rSpin = null; } if (typeof dqAwFinal === 'function') dqAwFinal(hp, u, L); swordsClear(u, 'r'); fxPillar(u.x, u.z, 0x9fe8ff, 1.5, 10, 0.5); sfx('blink'); } }); }
function swordHit(h, s, e) {
  const z = h.swZone, inZ = z && dist2(e.x, e.z, z.x, z.z) < z.r * z.r, mul = s.mul * (inZ ? 1 + z.bonus : 1);
  let done; if (s.type === 'w') done = damage(h, e, getDmg(h) * mul * rand(0.95, 1.05), false); else { const hp0 = e.hp; withDmgMul(h, mul, () => _attackHitIg(h, e)); done = Math.max(0, hp0 - Math.max(0, e.hp)); }
  if (s.type === 'w' && typeof dqAwBlood === 'function') dqAwBlood(h, s, done);
  fxBurst(e.x, e.height * 0.5, e.z, SW_COL[s.type][1], 4, 5, 0.2, 0.25);
  h.swStack = Math.min(10, (h.swStack || 0) + 1); h.swStackT = 3;
}
function swordsUpdate(h, dt) {
  if (!h.alive) { swordsClear(h); return; }
  if (h.rSpin) h.rSpin.rotation.y += dt * 2.2;
  const want = 1 + (h.flags.duqu ? 1 : 0), ultOn = h.buffs.some(b => b.id === 'duqu_r'); let have = 0; h.swords = h.swords || [];
  for (const s of h.swords) if (s.type === 'base') have++;
  while (have < want) { swordAdd(h, 'base', 1e9, DQ.base); have++; } if (have > want) { const s = h.swords.find(s => s.type === 'base'); swordDel(h, s); }
  if (h.swStackT > 0) { h.swStackT -= dt; if (h.swStackT <= 0) h.swStack = 0; }
  const spdMul = clamp(1.5 / getAtkInt(h), 0.7, 1.8) * (1 + 0.03 * (h.swStack || 0)), z = h.swZone;   // 攻速越快飛劍越快；劍意每層再 +3%
  // 目標：英雄正在打的那一隻優先，不然就找英雄附近最近的敵人
  const focus = z && z.focus && z.focus.alive && dist(h, z.focus) < 22 ? z.focus : null;
  let main = focus || (h.swT && h.swT.alive && isFoe(h.swT) && dist(h, h.swT) < 16 ? h.swT : null); h.swT = null;
  const pool = main && !ultOn ? null : enemiesInRadius(h.x, h.z, 13);
  h.swords.forEach((s, idx) => {
    if (s.type !== 'base') { s.life -= dt; if (s.life <= 0 || (s.type === 'r' && !ultOn)) { if (s.type === 'q' && typeof dqAwBurst === 'function') dqAwBurst(h, s); swordDel(h, s); return; } }
    if (s.type === 'r' && FX.length < 200 && (s.trT = (s.trT || 0) - dt) <= 0) { s.trT = 0.06; const tp = new THREE.Sprite(glowMat(0x9fe8ff, 0.28)); tp.position.copy(s.g.position); addFx(tp, 0.24, (f, k) => { const q = 1.1 * (1 - k * 0.6); tp.scale.set(q, q, 1); tp.material.opacity = 0.28 * (1 - k); }); }   // 劍後面拖一道光
    let tgt = main; if (!tgt && pool && pool.length) tgt = pool[(idx * 3 + ((G.t * 0.7) | 0)) % pool.length]; if (ultOn && !focus && pool && pool.length) tgt = pool[(idx + ((G.t * 1.3) | 0)) % pool.length];
    let tx, tz; if (tgt) { tx = tgt.x; tz = tgt.z; } else { s.orb += dt * 2.2; const r = 1.8 + (idx % 3) * 0.5; tx = h.x + Math.cos(s.orb + idx * 2.1) * r; tz = h.z + Math.sin(s.orb + idx * 2.1) * r; }
    const inZ = z && dist2(s.x, s.z, z.x, z.z) < z.r * z.r, far = dist2(s.x, s.z, h.x, h.z) > 17 * 17; if (far) { tx = h.x; tz = h.z; }
    const spd = (tgt || far ? 17 : 7) * spdMul * (inZ ? 1.25 : 1), want = Math.atan2(tx - s.x, tz - s.z); let da = want - s.ang; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
    const dd = Math.hypot(tx - s.x, tz - s.z), turn = (tgt ? (dd < 3 ? 2.2 : 7.5) : 5) * dt * Math.max(1, spdMul * 0.8);   // 快碰到目標時轉得慢，才會整把穿過去再繞回來
    s.ang += clamp(da, -turn, turn); s.x += Math.sin(s.ang) * spd * dt; s.z += Math.cos(s.ang) * spd * dt;
    s.g.position.set(s.x, 1.7 + Math.sin(G.t * 3 + idx) * 0.25, s.z); s.g.rotation.y = s.ang;
    if (tgt || pool) { const gap = 0.9 / spdMul; for (const e of units) if (isFoe(e) && dist2(e.x, e.z, s.x, s.z) < (1.0 + e.radius) * (1.0 + e.radius)) { const last = s.hitT.get(e.id); if (last !== undefined && G.t - last < gap) continue; s.hitT.set(e.id, G.t); swordHit(h, s, e); } }
    if (s.type === 'w' && s.prey && !s.prey.alive && !s.preyDead) { s.preyDead = true; if (typeof dqAwPrey === 'function') dqAwPrey(h, s); }
    if (s.hitT.size > 60) s.hitT.clear();
  });
}
// 他自己不出手：走位跟一般遠程一樣（走到射程內就站定），但不會射東西，只是把目標交給飛劍
const _attackStepDq = attackStep;
attackStep = function (u, dt) {
  if (u.kind !== 'hero' || u.key !== 'duqu') return _attackStepDq(u, dt);
  const t = u.target, d = dist(u, t) - t.radius - u.radius;
  if (d > u.atkRange) { if (u.order && u.order.type === 'hold') { u.moving = false; return; } moveTo(u, t.x, t.z, dt, 0); return; }
  u.moving = false; u.faceT = Math.atan2(t.x - u.x, t.z - u.z); u.swT = t;
};

const _attackStepIg = attackStep;
attackStep = function (u, dt) { if (!isIgnis(u)) return _attackStepIg(u, dt); u.igQ = u.igQ || []; IG_DEFER = u; try { return _attackStepIg(u, dt); } finally { IG_DEFER = null; } };

// ---------- 共用的掛鉤 ----------
const _heroUpdate13 = heroUpdate;
heroUpdate = function (h, dt) { if (h.key === 'ignis') ignisTick(h, dt); return _heroUpdate13(h, dt); };
const _update13 = update;
update = function (dt) { _update13(dt); for (const h of G.heroes) if (h.key === 'duqu') swordsUpdate(h, dt); };
const _resetWorld13 = resetWorld;
resetWorld = function () { for (const h of G.heroes) { if (h.swords) swordsClear(h); h.swZone = null; } return _resetWorld13.apply(this, arguments); };
const _kill13 = kill;
kill = function (u, src) { const was = u.alive; _kill13(u, src); if (was && u.kind === 'hero') { if (u.key === 'ignis' && u.st) u.st = [false, false, false]; if (u.key === 'duqu') { u.invuln = false; u.untarget = false; if (u.char) u.char.model.visible = true; } } };
