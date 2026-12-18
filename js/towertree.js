'use strict';
// ================= 防禦塔分歧表（改版「芳華引墨」）=================
// 設計稿：芳華引墨_設計稿.md 第三節。蓋的時候一律是「基礎塔」，之後沿著分歧表升級，最高 10 級：
//   1 級 基礎塔 → 2 級 選類型（箭／奧術／霜晶／雷鳴／出兵／回春）→ 3～5 級變強 → 6 級 選專精（每種二選一）→ 7～10 級變強
// 每座塔可以指定「目標」（u.goal = { type, spec }）：升級時自動沿著那條路走，不會每到分歧就停下來問。
// 出兵塔：會產兵，兵沒有時間限制、只守在塔附近；一座塔的兵有數量上限，隨等級增加。
const TT = { max: 10, typeK: 0.6, up: { 3: 0.45, 4: 0.7, 5: 1.0, 6: 1.5, 7: 1.8, 8: 2.3, 9: 3.0, 10: 4.0 }, mult: [0, 1, 1, 1.6, 2.4, 3.5, 5, 6.8, 9, 12, 16],
  barCap: 4, solGap: 8, solN: L => (L >= 9 ? 5 : L >= 6 ? 4 : L >= 4 ? 3 : 2), solHp: 180, tauntR: 5, tauntGap: 3 };
TOWERS.base = { name: TR('基礎塔'), icon: '🗼', key: 'Q', cost: 80, dmg: 14, int: 0.9, range: 13, note: TR('最基本的防禦塔，會射箭。升到 2 級時選擇要變成哪一種塔。') };
TOWERS.barracks = { name: TR('出兵塔'), icon: '🏕️', key: 'D', cost: 150, dmg: 14, int: 1, range: 8, barracks: true, note: TR('不會攻擊，會派出士兵守在塔的周圍。士兵倒下後過一段時間會補上；塔的等級越高，士兵越多、越強。') };
TOWER_ENV.base = 'building_tower_A_blue'; TOWER_ENV.barracks = 'building_tower_catapult_blue';
const TW_TYPES = ['arrow', 'arcane', 'frost', 'thunder', 'barracks', 'heal'];
const TW_SPEC = {
  arrow: { a: { name: TR('連弩塔'), icon: '🏹', col: 0xffd23e, note: TR('攻擊速度加倍，專門對付單一目標。') }, b: { name: TR('爆破塔'), icon: '💥', col: 0xff6030, note: TR('射得比較慢，但每一箭傷害 +80%，命中時爆炸波及周圍 3.2 範圍。') } },
  arcane: { a: { name: TR('星爆塔'), icon: '🌟', col: 0xc080ff, note: TR('濺射範圍從 3 擴大到 5，濺射傷害提高。') }, b: { name: TR('蝕魔塔'), icon: '🕳️', col: 0x8040c0, note: TR('被打中的敵人 4 秒內受到的所有傷害 +18%。') } },
  frost: { a: { name: TR('冰封塔'), icon: '🧊', col: 0x90e8ff, note: TR('每次攻擊有 22% 機率把敵人凍住 1.2 秒。') }, b: { name: TR('寒域塔'), icon: '🌨️', col: 0x60a0ff, note: TR('不再射擊，改成持續讓周圍所有敵人緩速 55% 並受到傷害（範圍略小）。') } },
  thunder: { a: { name: TR('連鎖雷塔'), icon: '⚡', col: 0xfff27a, note: TR('閃電多跳 4 個敵人，每跳一次的傷害衰減變少。') }, b: { name: TR('天雷塔'), icon: '🌩️', col: 0xffa020, note: TR('不再連鎖，改成一道落雷：傷害是原本的 3.2 倍，優先打首領與精英。') } },
  barracks: { a: { name: TR('盾衛營'), icon: '🛡️', col: 0xc0c8d8, note: TR('士兵改成盾衛：生命 +80%、護甲 +6，會吸引附近敵人來打自己。') }, b: { name: TR('弓手營'), icon: '🎯', col: 0x70c060, note: TR('士兵改成弓手：站在遠處射箭，傷害 +30%，但生命較低。') } },
  heal: { a: { name: TR('聖泉塔'), icon: '⛲', col: 0x70ff9a, note: TR('恢復量 +60%。') }, b: { name: TR('鼓舞塔'), icon: '📯', col: 0xffe14a, note: TR('恢復量減少，但範圍內其他防禦塔的攻擊速度 +20%。') } },
};
const twSpec = u => (u.spec && TW_SPEC[u.type] ? TW_SPEC[u.type][u.spec] : null);
const twName = (type, spec) => (spec && TW_SPEC[type] ? TW_SPEC[type][spec].name : TOWERS[type].name);
const twIcon = (type, spec) => (spec && TW_SPEC[type] ? TW_SPEC[type][spec].icon : TOWERS[type].icon);
const twGoalName = g => (g && g.type ? twName(g.type, g.spec) : TR('未指定'));
function twTypeOk(type) { if (G.twLoad) return null;
  if (type === 'heal' && !twHas('tw_heal')) return TR('要先合成塔防裝備「回春藍圖」才能選回春塔');
  if (type === 'barracks' && towers.filter(t => t.alive && t.type === 'barracks').length >= TT.barCap) return TR`出兵塔全場最多 ${TT.barCap} 座`;
  return null; }
// 下一級需要玩家做選擇嗎：'type'＝選類型、'spec'＝選專精、null＝直接升
function twNeed(u) { const n = u.level + 1, g = u.goal; if (n === 2) return g && g.type ? null : 'type'; if (n === 6) return g && g.spec && g.type === u.type ? null : 'spec'; return null; }
const twCostOf = (u, type) => (u.level + 1 === 2 ? Math.round(TOWERS[type || 'arrow'].cost * TT.typeK) : Math.round(TOWERS[u.type].cost * TT.up[u.level + 1]));
upCost = u => (u.level >= TT.max ? 0 : u.level + 1 === 2 ? (u.goal && u.goal.type ? twCostOf(u, u.goal.type) : NaN) : twCostOf(u));
AI_TOWER.maxLv = 5;   // 電腦隊友：蓋的時候直接指定類型，最多升到 5 級（不選專精）

// ---------- 數值 ----------
towerStats = function (u) { const d = TOWERS[u.type], L = u.level, m = TT.mult[L], s = u.spec, ty = u.type; u.td = d;
  u.dmg = d.dmg * m * (ty === 'arrow' && s === 'b' ? 1.8 : ty === 'thunder' && s === 'b' ? 3.2 : ty === 'heal' && s === 'a' ? 1.6 : ty === 'heal' && s === 'b' ? 0.6 : 1);
  u.range = Math.round((d.range + Math.floor((L - 1) / 3)) * (ty === 'frost' && s === 'b' ? 0.8 : 1));
  u.atkInt = d.int * (ty === 'arrow' && s === 'a' ? 0.5 : ty === 'arrow' && s === 'b' ? 1.6 : 1) / (twHas('tw_focus') && !d.heal && !d.barracks ? 1 + TW.ias : 1);
  const r = u.hp / u.maxHp; u.maxHp = (500 + 200 * L) * (twHas('tw_repair') ? TW.hpMul : 1); u.hp = u.maxHp * r; u.armor = 4 + Math.floor(L / 2);
  u.name = twName(ty, s); if (u.sol) for (const q of u.sol) if (q.alive) twSolStats(u, q); };

// ---------- 外觀：換類型時整座換掉；選了專精在塔頂多一顆發光的寶石與光環；10 級再加一圈尖刺 ----------
const _towerModelTT = towerModel;
function twModel(u) { const md = _towerModelTT(u.type), sp = twSpec(u);
  if (u.type === 'base') md.root.scale.setScalar(0.82);
  if (u.type === 'barracks') { const red = M(0xb02a2a, 0x200404), pole = M(0x6a4a2a); for (const s of [-1, 1]) { md.head.add(mk(GEO.cyl8, pole, s * 0.9, 0.7, 0, 0.05, 1.6, 0.05)); const f = mk(GEO.box, red, s * 0.9 + 0.32, 1.2, 0, 0.6, 0.42, 0.03); md.head.add(f); } }
  if (sp) { const gem = mk(GEO.octa, M(sp.col, sp.col), 0, 1.9, 0, 0.3, 0.5, 0.3); gem.castShadow = false; const ring = mk(GEO.torus, M(sp.col, sp.col), 0, 1.5, 0, 0.62); ring.rotation.x = Math.PI / 2; ring.castShadow = false; md.head.add(gem, ring);
    if (u.level >= TT.max) for (let i = 0; i < 6; i++) { const a = i * 1.0472; md.head.add(mk(GEO.cone6, M(0xffe9a0, 0xc09020), Math.cos(a) * 0.95, 1.55, Math.sin(a) * 0.95, 0.1, 0.5, 0.1)); } }
  return md; }
function twRemodel(u) { const y = u.mesh.position.y, md = twModel(u); scene.remove(u.mesh);
  u.mesh = md.root; u.head = md.head; u.rings = null; u.mesh.position.set(u.x, y, u.z); scene.add(u.mesh); towerLevelRings(u); }
towerLevelRings = function (u) { if (u.rings) u.mesh.remove(u.rings); u.rings = new THREE.Group(); const n = u.level - 1, sp = twSpec(u), k = 1 / (u.mesh.scale.x || 1);
  for (let i = 0; i < n; i++) { const hi = i >= 5, s = mk(GEO.octa, hi && sp ? M(sp.col, sp.col) : M(0xffd23e, 0xb07800), 0, 0, 0, hi ? 0.3 : 0.24, hi ? 0.46 : 0.36, hi ? 0.3 : 0.24), g = new THREE.Group(); g.add(s); s.position.set(1.9 * k, (hi ? 1.9 : 1.2) * k, 0); g.rotation.y = (hi ? i - 5 : i) * 6.283 / (hi ? Math.max(1, n - 5) : Math.min(n, 5)); u.rings.add(g); }
  u.mesh.add(u.rings); };

// ---------- 蓋塔與升級 ----------
placeTower = function (type, x, z) { const typed = type && type !== 'base' && TOWERS[type] ? type : null, base = TOWERS.base;
  if (G.gold < base.cost + (typed ? Math.round(TOWERS[typed].cost * TT.typeK) : 0)) { msg(TR('金幣不足'), 'sm bad'); sfx('err'); return false; }
  if (typed) { const no = twTypeOk(typed); if (no) { msg(no, 'sm bad'); sfx('err'); return false; } }
  if (!canBuild(x, z)) { msg(TR('這裡不能建造'), 'sm bad'); sfx('err'); return false; }
  G.gold -= base.cost; const u = makeUnit({ kind: 'tower', team: 'ally', type: 'base', td: base, name: base.name, mesh: new THREE.Group(), head: null, x, z, fixed: true, radius: 1.8, height: 6.5, level: 1, atkInt: base.int, invested: base.cost, buildT: 1.2, hp: 1, maxHp: 1, spec: null, goal: null });
  towerStats(u); u.hp = u.maxHp; twRemodel(u); u.mesh.position.y = -4.8; towers.push(u); sfx('build'); fxRing(x, z, 2.5, 0xffe0a0, 0.6);
  if (G.twLoad) { const r = G.twLoad.list[G.twLoad.i++] || {}; u.goal = { type: r.type && r.type !== 'base' ? r.type : null, spec: r.spec || 'a' }; }
  else if (G.mode === 'build' && G.twGoal && G.twGoal.type) u.goal = { type: G.twGoal.type, spec: G.twGoal.spec || null };
  if (typed) { const g = u.goal; u.goal = { type: typed, spec: g && g.spec || null }; twUp(u, null, true); if (!G.twLoad) u.goal = null; }
  return true; };
function twUp(u, pick, quiet) { if (!u || !u.alive || u.level >= TT.max) return false; const n = u.level + 1; let type = u.type, spec = u.spec;
  if (n === 2) { type = pick || (u.goal && u.goal.type); if (!type || !TOWERS[type]) return false; const no = twTypeOk(type); if (no) { err(no); return false; } }
  if (n === 6) { spec = pick || (u.goal && u.goal.type === u.type && u.goal.spec) || (G.twLoad ? 'a' : null); if (!spec || !TW_SPEC[type][spec]) return false; }
  const c = n === 2 ? twCostOf(u, type) : twCostOf(u); if (G.gold < c) { msg(TR('金幣不足'), 'sm bad'); sfx('err'); return false; }
  G.gold -= c; u.invested += c; u.level = n; const swap = type !== u.type || spec !== u.spec || n === TT.max; u.type = type; u.spec = spec;
  if (u.goal && (u.goal.type !== type || (spec && u.goal.spec && u.goal.spec !== spec))) u.goal = null;
  if (type === 'barracks' && !u.sol) { u.sol = []; u.solT = 0.6; u.solMade = 0; }
  towerStats(u); u.hp = u.maxHp; if (swap) twRemodel(u); else towerLevelRings(u);
  if (!quiet) { fxPillar(u.x, u.z, n === 2 || n === 6 ? 0x9fe0ff : 0xffd23e, 2, 9, 0.6); sfx('build'); }
  return true; }
upgradeTower = function (u, pick) { return twUp(u, pick); };
const _sellTowerTT = sellTower;
sellTower = function (u) { if (u && u.sol) for (const q of u.sol.slice()) if (q.alive) kill(q, null); return _sellTowerTT(u); };
const _killTT = kill;
kill = function (u, src) { if (u && u.kind === 'tower' && u.sol) { const l = u.sol.slice(); u.sol = []; for (const q of l) if (q.alive) _killTT(q, null); } return _killTT(u, src); };

// ---------- 士兵 ----------
function twSoldierModel(kind) {
  const root = new THREE.Group(), cloth = M(kind === 'b' ? 0x3f7a3a : 0x2f5fb0), skin = M(0xe8b890), steel = M(0xb8c0cc, 0, { metalness: 0.7, roughness: 0.35 }), wood = M(0x6a4a2a), gold = M(0xd8b040, 0x302000, { metalness: 0.6, roughness: 0.4 }), legs = [];
  const body = new THREE.Group(); root.add(body);
  body.add(mk(GEO.cyl8, cloth, 0, 0.95, 0, 0.32, 0.7, 0.26), mk(GEO.sph, skin, 0, 1.55, 0, 0.27), mk(GEO.sph, kind === 'b' ? cloth : steel, 0, 1.66, -0.02, 0.29, 0.22, 0.29));
  if (kind !== 'b') body.add(mk(GEO.cone6, gold, 0, 1.92, 0, 0.07, 0.2, 0.07));
  for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(s * 0.14, 0.6, 0); g.add(mk(GEO.box, M(0x3a3028), 0, -0.3, 0, 0.16, 0.6, 0.18)); root.add(g); legs.push(g); }
  const arm = new THREE.Group(); arm.position.set(0.36, 1.2, 0); body.add(arm); arm.add(mk(GEO.box, cloth, 0, -0.18, 0, 0.13, 0.42, 0.13));
  if (kind === 'b') { const bow = mk(GEO.torus, wood, 0, -0.35, 0.22, 0.34); bow.scale.set(0.34, 0.34, 0.1); bow.rotation.y = Math.PI / 2; arm.add(bow); }
  else if (kind === 'a') { arm.add(mk(GEO.box, steel, 0, -0.42, 0.34, 0.06, 0.08, 0.7)); const sh = mk(GEO.box, steel, -0.72, 1.0, 0.24, 0.1, 0.72, 0.56); body.add(sh, mk(GEO.box, gold, -0.78, 1.0, 0.24, 0.04, 0.3, 0.22)); }
  else { arm.add(mk(GEO.cyl8, wood, 0, -0.38, 0.5, 0.03, 1.5, 0.03).rotateX(Math.PI / 2), mk(GEO.cone6, steel, 0, -0.38, 1.32, 0.07, 0.24, 0.07).rotateX(Math.PI / 2)); }
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { root, anim(u, dt) { if (u.moving) u.walkPh += dt * 11; const w = u.moving ? Math.sin(u.walkPh) * 0.6 : 0; legs[0].rotation.x = w; legs[1].rotation.x = -w; body.position.y = u.moving ? Math.abs(Math.sin(u.walkPh)) * 0.05 : 0;
    arm.rotation.x = u.swingT > 0 ? -1.5 * Math.sin(u.swingT / 0.3 * Math.PI) : w * 0.4; } }; }
function twSolStats(u, q) { const m = TT.mult[u.level], s = u.spec, r = q.maxHp ? q.hp / q.maxHp : 1;
  q.maxHp = TT.solHp * m * (s === 'a' ? 1.8 : s === 'b' ? 0.7 : 1); q.hp = q.maxHp * r; q.dmg = u.td.dmg * m * (s === 'b' ? 1.3 : 1); q.armor = 2 + Math.floor(u.level / 2) + (s === 'a' ? 6 : 0); q.hpReg = 2 + u.level; }
function twSolSpawn(u) { const kind = u.spec || 'n', md = twSoldierModel(kind), i = u.solMade++, a = i * 2.4, bow = kind === 'b';
  const q = makeSummonUnit(u, { name: kind === 'a' ? TR('盾衛') : bow ? TR('弓手') : TR('士兵'), twSol: kind, mesh: md.root, anim: md.anim, x: u.x + Math.cos(a) * 2.8, z: u.z + Math.sin(a) * 2.8, hp: 1, dmg: 1, armor: 0, atkInt: bow ? 1.3 : 1.1, atkRange: bow ? 8 : 1.4,
    speed: 5.6, radius: 0.6, height: 2.3, life: 1e9, scan: u.range, leashR: u.range + 3, offX: Math.cos(a) * 3, offZ: Math.sin(a) * 3 });
  if (bow) { q.proj = 0xffe8b0; q.arrow = true; } q.maxHp = 0; twSolStats(u, q); q.hp = q.maxHp; u.sol.push(q); if (FX.length < 150) fxPillar(q.x, q.z, 0x9fc8ff, 0.7, 5, 0.4); }
function twBarracks(u, dt) { const ov = u.buffs.length ? buffSum(u, 'ias') : 0;   // 塔吃到的攻速加成（機關超載、鼓舞塔）轉給士兵
  for (let i = u.sol.length - 1; i >= 0; i--) { const q = u.sol[i]; if (!q.alive) { u.sol.splice(i, 1); continue; } if (q.twSol !== (u.spec || 'n')) { kill(q, null); u.sol.splice(i, 1); u.solMade = Math.min(u.solMade, 0); u.solT = Math.min(u.solT, 0.4); continue; }   // 選了專精：舊的兵退場，換新的上來
    if (q.hp < q.maxHp && !q.target) q.hp = Math.min(q.maxHp, q.hp + q.maxHp * 0.03 * dt); if (ov > 0) addBuff(q, { id: 'twover', dur: 0.5, ias: ov });
    if (u.spec === 'a' && G.t >= (q.tauntT || 0)) { q.tauntT = G.t + TT.tauntGap; for (const e of enemiesInRadius(q.x, q.z, TT.tauntR)) if (!e.boss && e.kind === 'creep') e.target = q; } }
  const cap = TT.solN(u.level); if (u.sol.length >= cap) return; u.solT -= dt; if (u.solT > 0) return;
  twSolSpawn(u); u.solT = u.solMade < cap ? 1.0 : TT.solGap; }

// ---------- 每一格 ----------
function twFire(u, t) { const d = u.td, ty = u.type, s = u.spec, mg = !!d.magic;
  if (ty === 'thunder') { sfx('zap');
    if (s === 'b') { fxBeam(V3(t.x, 16, t.z), V3(t.x, 0.3, t.z), 0xfff27a, 0.3); fxBeam(V3(u.x, 5.9, u.z), V3(t.x, t.height * 0.5, t.z), 0xffa020, 0.25); if (FX.length < 150) fxRing(t.x, t.z, 2, 0xffe060, 0.35); damage(u, t, u.dmg, true); return; }
    const hit = [t], fall = s === 'a' ? 0.92 : 0.85; let prev = V3(u.x, 5.9, u.z), cur = t, dmg = u.dmg;
    for (let i = 0; i < d.chain + Math.floor(u.level / 3) + (s === 'a' ? 4 : 0); i++) { fxBeam(prev, V3(cur.x, cur.height * 0.5, cur.z), 0xfff27a, 0.22); damage(u, cur, dmg, true); dmg *= fall; prev = V3(cur.x, cur.height * 0.5, cur.z);
      let nx = null, bd = 49; for (const e of units) if (isFoe(e) && !hit.includes(e)) { const dd = dist2(e.x, e.z, cur.x, cur.z); if (dd < bd) { bd = dd; nx = e; } }
      if (!nx) break; hit.push(nx); cur = nx; }
    return; }
  const arrow = ty === 'arrow' || ty === 'base', boom = ty === 'arrow' && s === 'b';
  spawnProj({ src: u, sy: 5, target: t, speed: arrow ? (boom ? 28 : 40) : 20, arrow, color: boom ? 0xff8040 : arrow ? 0xffe8b0 : ty === 'arcane' ? 0xc080ff : 0x90e8ff, size: boom ? 0.34 : ty === 'arcane' ? 0.4 : 0.25,
    onHit: e => { damage(u, e, u.dmg, mg);
      if (boom) { for (const o of enemiesInRadius(e.x, e.z, 3.2)) if (o !== e) damage(u, o, u.dmg * 0.7, false); if (FX.length < 160) { fxRing(e.x, e.z, 3.2, 0xff8040, 0.35); fxBurst(e.x, 1, e.z, 0xff8040, 8, 6, 0.25); } }
      if (ty === 'arcane') { const R = s === 'a' ? 5 : d.splash, k = s === 'a' ? 0.8 : 0.6; for (const o of enemiesInRadius(e.x, e.z, R)) { if (o !== e) damage(u, o, u.dmg * k, mg); if (s === 'b') addBuff(o, { id: 'twvuln', dur: 4, taken: 1.18 }); } if (s === 'b') addBuff(e, { id: 'twvuln', dur: 4, taken: 1.18 }); if (FX.length < 160) fxRing(e.x, e.z, R, s === 'b' ? 0x8040c0 : 0xc080ff, 0.35); }
      if (ty === 'frost') { addBuff(e, { id: 'frost', dur: 2, ms: -(e.boss ? d.slow * 0.5 : d.slow) }); if (s === 'a' && Math.random() < 0.22) { stun(e, 1.2); if (FX.length < 160) fxBurst(e.x, 1, e.z, 0x90e8ff, 8, 5, 0.25); } } } }); }
towerUpdate = function (u, dt) {
  if (u.buildT > 0) { u.buildT -= dt; u.mesh.position.y = -Math.max(0, u.buildT) * 4; return; }
  if (u.hp < u.maxHp) u.hp = Math.min(u.maxHp, u.hp + ((2 + 2 * u.level) + (twHas('tw_repair') ? u.maxHp * TW.repair : 0)) * dt);
  const ty = u.type, s = u.spec;
  if (ty === 'barracks') return twBarracks(u, dt);
  if (ty === 'heal') { u.head.rotation.y += dt * 1.5; u.hlT = (u.hlT || 0) - dt; if (u.hlT > 0) return; u.hlT = TW.healGap; const r2 = u.range * u.range; let n = 0;
    for (const a of units) { if (!a.alive || a.team !== 'ally' || a === u || a.kind === 'core' || dist2(a.x, a.z, u.x, u.z) > r2) continue;
      if (s === 'b' && a.kind === 'tower') addBuff(a, { id: 'twinsp', dur: TW.healGap * 1.6, ias: 0.2 });
      if (a.hp >= a.maxHp || G.t < (a.twHealT || 0)) continue; a.twHealT = G.t + TW.healGap * 0.9; healUnit(a, u.dmg * TW.healGap * (1 + (u.buffs.length ? buffSum(u, 'ias') : 0)), true); if (FX.length < 150 && n++ < 6) fxRing(a.x, a.z, a.radius + 0.9, 0x70ff9a, 0.45, 0.25, 0.4); }
    if (n && FX.length < 150) fxRing(u.x, u.z, 2.6, 0x70ff9a, 0.5, 0.3, 0.3); return; }
  if (ty === 'frost' && s === 'b') { u.head.rotation.y += dt * 2; u.auT = (u.auT || 0) - dt; if (u.auT > 0) return; u.auT = 0.5; const es = enemiesInRadius(u.x, u.z, u.range);
    for (const e of es) { addBuff(e, { id: 'frost', dur: 0.9, ms: -(e.boss ? 0.275 : 0.55) }); damage(u, e, u.dmg * 0.3 * (1 + (u.buffs.length ? buffSum(u, 'ias') : 0)), true); }
    if (es.length && FX.length < 150 && (u.auN = (u.auN || 0) + 1) % 2 === 0) fxRing(u.x, u.z, u.range, 0x90c8ff, 0.6, 0.2, 0.2); return; }
  if (u.target && (!isFoe(u.target) || dist(u, u.target) > u.range + u.target.radius)) u.target = null;
  if (!u.target && G.t > u.nextScan) { u.nextScan = G.t + 0.2; u.target = nearestEnemy(u.x, u.z, u.range, true);
    if (ty === 'thunder' && s === 'b') { let best = null, bs = -1; for (const e of enemiesInRadius(u.x, u.z, u.range)) { const sc = (e.boss ? 3e6 : e.elite ? 1e6 : 0) + e.hp; if (sc > bs) { bs = sc; best = e; } } if (best) u.target = best; } }
  if (ty === 'arcane' || ty === 'frost') u.head.rotation.y += dt;
  if (!u.target) return;
  if (ty === 'arrow' || ty === 'base') u.head.rotation.y = Math.atan2(u.target.x - u.x, u.target.z - u.z);
  if (u.atkCd > 0) return;
  u.atkCd = getAtkInt(u); twFire(u, u.target); };

// ---------- 一鍵升級：要先選分歧、又沒有指定目標的塔會跳過 ----------
twUpPlan = function () { let gold = G.gold, cost = 0, need = 0; const list = [], all = towers.filter(t => t.alive && !t.by && t.level < TT.max && !(t.buildT > 0) && (twNeed(t) ? (need++, false) : true)).sort((a, b) => upCost(a) - upCost(b));
  for (const t of all) { const c = upCost(t); if (c > gold) break; if (t.level + 1 === 2 && twTypeOk(t.goal.type)) continue; gold -= c; cost += c; list.push(t); }
  return { list, cost, all: all.length, full: all.reduce((s, t) => s + upCost(t), 0), need }; };
twUpAll = function () { const p = twUpPlan(); if (!p.all) return err(p.need ? TR`還有 ${p.need} 座塔要先選分歧（或在分歧表指定目標）` : TR('所有防禦塔都已經升到最高級了')); if (!p.list.length) return err(TR('金幣不足'));
  const sel = G.sel; let n = 0; for (const t of p.list) if (twUp(t, null, true)) { n++; if (FX.length < 150) fxPillar(t.x, t.z, 0xffd23e, 2, 9, 0.6); } G.sel = sel; sfx('build');
  msg((n < p.all ? TR`升級了 ${n} 座塔（花費 ${p.cost}），還有 ${p.all - n} 座金幣不夠` : TR`${n} 座塔全部升了一級（花費 ${p.cost}）`) + (p.need ? TR`；另外 ${p.need} 座要先選分歧` : ''), 'sm'); };

// ---------- 分歧表 ----------
const TWT = { ctx: null, sel: null };   // ctx：要替哪一座塔選目標（null＝之後新蓋的塔）；sel：畫面上點選的節點
(function () {
  const st = document.createElement('style');
  st.textContent = `#twP{width:min(880px,96vw);max-height:92vh;overflow:auto;padding:14px 18px}
#twP .hd{display:flex;align-items:center;gap:10px}#twP .hd h2{flex:1;margin:0}#twP .sub{font-size:13px;color:#c9b98a;margin:4px 0 10px}
#twP .tree{display:grid;grid-template-columns:auto auto 1fr auto 1fr 1fr;gap:6px 6px;align-items:stretch}
#twP .ar{align-self:center;color:#6a5630;font-size:18px}#twP .ar.path{color:#6f6}#twP .nd.path{border-color:#6f6;background:linear-gradient(#27503a,#122a1c)}#twP .act .st{flex:1;align-self:center;font-size:14px;color:#cfeedd}
#twP .nd{font:inherit;text-align:left;color:#f3e2b3;background:linear-gradient(#3a2e1c,#1e160a);border:2px solid #6a5630;border-radius:7px;padding:6px 9px;cursor:pointer;line-height:1.3;min-height:46px}
#twP .nd i{font-style:normal;font-size:20px;margin-right:6px}#twP .nd small{display:block;font-size:11px;color:#b9a777}
#twP .nd.sel{border-color:#7fd0ff;box-shadow:0 0 8px #49f inset}#twP .nd{position:relative}#twP .nd.sel::after{content:'🎯';position:absolute;right:6px;top:50%;transform:translateY(-50%)}#twP .nd.cur::before{content:'📍';margin-right:2px}#twP .nd.no{filter:grayscale(1) brightness(.6)}
#twP .nd.base{grid-row:2/8;display:flex;flex-direction:column;justify-content:center;text-align:center;min-width:92px}
#twP .lvh{font-size:13px;color:#ffe9a0;text-align:center;font-weight:700}
#twP .det{margin-top:10px;padding:9px 12px;background:rgba(0,0,0,.35);border:1px solid #5a4a28;border-radius:6px;font-size:13px;line-height:1.6;min-height:74px}
#twP .act{margin-top:10px;display:flex;gap:10px;flex-wrap:wrap}
body.mobile #twP{padding:6px 10px;width:1060px}body.mobile #twP .bd{display:flex;gap:10px;align-items:stretch}body.mobile #twP .tree{flex:2.3}body.mobile #twP .det{flex:1;margin-top:18px}body.mobile #twP .sub{display:none}body.mobile #twP .hd h2{font-size:16px}
body.mobile #twP .tree{gap:4px 8px}body.mobile #twP .nd{padding:2px 8px;min-height:35px;font-size:15px}body.mobile #twP .nd i{font-size:19px;margin-right:5px}body.mobile #twP .nd small{display:inline;margin-left:6px}
body.mobile #twP .nd.base small{display:block;margin:0}body.mobile #twP .det{font-size:13px;min-height:0;margin-top:6px;padding:5px 9px;line-height:1.45}
body.mobile #twP .act{position:sticky;bottom:-6px;margin-top:6px;padding:5px 0;background:#17120a}`;
  document.head.appendChild(st);
  const m = document.createElement('div'); m.className = 'modal'; m.id = 'twM'; m.innerHTML = '<div class="panel" id="twP"></div>'; document.body.appendChild(m);
  m.addEventListener('mousedown', e => { if (e.target === m) twTree(false); });
  $('twP').addEventListener('click', e => { const nd = e.target.closest('.nd'), b = e.target.closest('[data-a]');
    if (nd && nd.dataset.t) { const q = TWT.sel = { type: nd.dataset.t, spec: nd.dataset.s || null }; if (!twGoalNo(TWT.ctx, q)) { const g = { type: q.type, spec: q.spec }; if (TWT.ctx) TWT.ctx.goal = g; else G.twGoal = g; sfx('coin'); } else sfx('err'); twTreeRender(); return; }
    if (!b) return; const a = b.dataset.a;
    if (a === 'x') return twTree(false);
    if (a === 'clear') { if (TWT.ctx) TWT.ctx.goal = null; else G.twGoal = null; TWT.sel = null; return twTreeRender(); } });
  addEventListener('keydown', e => { if (e.code === 'Escape' && m.classList.contains('on')) { e.stopImmediatePropagation(); twTree(false); } }, true);
})();
// 這座塔能不能把這個節點設成目標（回傳不能的原因；可以就回傳 null）
function twGoalNo(t, s) { if (!s || !s.type) return TR('先在表上點一種塔');
  if (t && t.type !== 'base' && t.type !== s.type) return TR`這座塔已經是${TOWERS[t.type].name}，不能改走別的類型`;
  if (t && t.spec && s.spec !== t.spec) return TR('這座塔已經選好專精了');
  if (s.type === 'heal' && !twHas('tw_heal')) return TR('要先合成塔防裝備「回春藍圖」才能選回春塔');
  return null; }
function twTree(on, tower) { const m = $('twM'); if (on === false) { m.classList.remove('on'); return; } TWT.ctx = tower && tower.alive ? tower : null;
  const g = TWT.ctx ? (TWT.ctx.goal || (TWT.ctx.type !== 'base' ? { type: TWT.ctx.type, spec: TWT.ctx.spec } : null)) : G.twGoal; TWT.sel = g && g.type ? { type: g.type, spec: g.spec || null } : null; m.classList.add('on'); twTreeRender(); }
function twPathCost(type, spec) { let c = TOWERS.base.cost + Math.round(TOWERS[type].cost * TT.typeK); for (let n = 3; n <= (spec ? TT.max : 5); n++) c += Math.round(TOWERS[type].cost * TT.up[n]); return c; }
function twTreeRender() { const t = TWT.ctx, goal = t ? t.goal : G.twGoal, s = TWT.sel, on = (ty, sp) => goal && goal.type === ty && (sp ? goal.spec === sp : true),
    cls = (ty, sp) => { let c = 'nd'; if (on(ty, sp)) c += ' path'; if (s && s.type === ty && (s.spec || null) === (sp || null)) c += ' sel';
      if (t && t.type === ty && (sp ? t.spec === sp : true)) c += ' cur'; if (twGoalNo(t, { type: ty, spec: sp })) c += ' no'; return c; };
  let h = TR`<div class="hd"><h2>🌳 防禦塔分歧表</h2><button class="gbtn gold" data-a="x">完成</button></div>`;
  h += `<div class="sub">${t ? TR`<b>點一下你想要的塔</b>，這座 ${t.name}（${t.level} 級）之後升級就會自動往那裡升。` : TR('<b>點一下你想要的塔</b>，之後新蓋的塔升級時就會自動往那裡升。')}</div>`;
  h += TR`<div class="bd"><div class="tree"><div class="lvh">① 先蓋</div><div></div><div class="lvh">② 升到 2 級變成</div><div></div><div class="lvh" style="grid-column:5/7">③ 升到 6 級再選一種專精</div>`;
  h += `<div class="nd base${goal && goal.type ? ' path' : ''}${t && t.type === 'base' ? ' cur' : ''}"><i>${TOWERS.base.icon}</i>${TOWERS.base.name}<small>💰 ${TOWERS.base.cost}</small></div>`;
  for (const ty of TW_TYPES) { const d = TOWERS[ty]; h += `<div class="ar${on(ty) ? ' path' : ''}">➜</div><button class="${cls(ty, null)}" data-t="${ty}"><i>${d.icon}</i>${d.name}${ty === 'heal' && !twHas('tw_heal') ? ' 🔒' : ''}<small>💰 ${Math.round(d.cost * TT.typeK)}</small></button><div class="ar${goal && goal.type === ty && goal.spec ? ' path' : ''}">➜</div>`;
    for (const sp of ['a', 'b']) { const q = TW_SPEC[ty][sp]; h += `<button class="${cls(ty, sp)}" data-t="${ty}" data-s="${sp}"><i>${q.icon}</i>${q.name}<small>💰 ${Math.round(d.cost * TT.up[6])}</small></button>`; } }
  h += '</div><div class="det">';
  if (s && s.type) { const d = TOWERS[s.type], q = s.spec ? TW_SPEC[s.type][s.spec] : null, no = twGoalNo(t, s);
    h += TR`<b style="font-size:15px">${twIcon(s.type, s.spec)} ${twName(s.type, s.spec)}</b>　<span class="g">從頭蓋到${s.spec ? TR('10 級') : TR('5 級')}一共 💰 ${twPathCost(s.type, s.spec)}</span><br>${d.note}${q ? '<br><span style="color:#9fd">' + TR('專精：') + q.note + '</span>' : ''}`;
    if (d.barracks) h += '<br>' + TR`士兵數量：2～3 級 2 名、4～5 級 3 名、6～8 級 4 名、9～10 級 5 名。全場最多 ${TT.barCap} 座出兵塔。`;
    if (no) h += `<br><span class="c-r">⚠ ${no}</span>`; }
  else h += TR('<span class="c-d">還沒選。點任何一種塔，會顯示它的說明和總花費，同時把它設成目標。</span>');
  h += `</div></div><div class="act"><span class="st">${goal && goal.type ? TR`✅ 目標：<b>${twGoalName(goal)}</b>（亮綠色的那條路）` : TR('目前沒有目標：每次升到分歧的地方，會停下來讓你自己選。')}</span>${goal && goal.type ? TR('<button class="gbtn" data-a="clear">取消目標</button>') : ''}</div>`;
  $('twP').innerHTML = h; }

// ---------- 指令列（電腦）----------
const twUpTip = t => { const n = t.level + 1, a = Object.assign({}, t, { level: n, buffs: [] }); const d = TOWERS[t.type];
  return TR`<h4>升級到 ${n} 級 <span class="c-d">[U]</span></h4><span class="g">💰 ${upCost(t)}</span><br>${d.barracks ? TR`士兵 ${TT.solN(t.level)} → ${TT.solN(n)} 名，素質提高` : TR`${d.heal ? TR('每秒恢復') : TR('攻擊')} ${Math.round(t.dmg)} → ${Math.round(t.dmg / TT.mult[t.level] * TT.mult[n])}`}${n === 6 ? TR`<br><span style="color:#9fd">這一級會變成：${twName(t.type, t.goal && t.goal.spec)}</span>` : ''}`; };
const _cmdDefsTT = cmdDefs;
cmdDefs = function () { const a = _cmdDefsTT(), h = G.player; if (!h) return a;
  if (G.mode === 'build') { const d = TOWERS.base; for (let i = 0; i < 11; i++) a[i] = null;
    a[0] = { key: 'Q', icon: d.icon, mn: d.cost, off: G.gold < d.cost, act: true, fn: () => { G.buildType = 'base'; }, tip: TR`<h4>${d.name} <span class="c-d">[Q]</span></h4><span class="g">💰 ${d.cost}</span><br>${d.note}<br><span class="c-d">點地面就蓋，可以連續蓋，按右鍵或 Esc 結束。只能蓋在英雄附近（青色圓圈內）。道路上發亮的一段＝打得到的範圍。</span>` };
    a[1] = { key: 'T', icon: G.twGoal && G.twGoal.type ? twIcon(G.twGoal.type, G.twGoal.spec) : '🌳', fn: () => twTree(true, null), tip: TR`<h4>分歧表 <span class="c-d">[T]</span></h4>看所有的塔怎麼升級，並指定新蓋的塔要朝哪一種升。<br>目前的目標：<b>${twGoalName(G.twGoal)}</b>` };
    a[8] = twUpBtn(); return a; }
  const t = G.sel;
  if (t && t.kind === 'tower' && t.alive) { const need = t.level < TT.max ? twNeed(t) : null, esc = a[11]; for (let i = 0; i < 12; i++) a[i] = null; a[11] = esc;
    const sell = { key: 'X', icon: sellArmed(t) ? '❗' : '💰', fn: () => sellAsk(t), tip: TR`<h4>出售 <span class="c-d">[X]</span></h4>退還 ${Math.round(t.invested * 0.6)} 金幣<br><span class="c-d">要按兩次才會賣出</span>` };
    const tree = { key: 'T', icon: '🌳', fn: () => twTree(true, t), tip: TR`<h4>分歧表 <span class="c-d">[T]</span></h4>替這座塔指定目標，之後升級自動沿著那條路走。<br>目前的目標：<b>${twGoalName(t.goal)}</b>` };
    if (need === 'type') { TW_TYPES.forEach((ty, i) => { const d = TOWERS[ty], c = twCostOf(t, ty), no = twTypeOk(ty), key = 'QWERDF'[i];
        a[i] = { key, icon: d.icon, mn: c, off: G.gold < c || !!no, fn: () => twUp(t, ty), tip: TR`<h4>變成${d.name} <span class="c-d">[${key}]</span></h4><span class="g">💰 ${c}</span><br>${d.note}${no ? `<br><span class="c-r">⚠ ${no}</span>` : ''}` }; });
      a[8] = twUpBtn(); a[9] = sell; a[10] = tree; return a; }
    if (need === 'spec') { ['a', 'b'].forEach((sp, i) => { const q = TW_SPEC[t.type][sp], c = twCostOf(t), key = 'QW'[i];
        a[i] = { key, icon: q.icon, mn: c, off: G.gold < c, fn: () => twUp(t, sp), tip: TR`<h4>專精：${q.name} <span class="c-d">[${key}]</span></h4><span class="g">💰 ${c}</span><br>${q.note}<br><span class="c-d">二選一，選了就不能改。</span>` }; });
      a[8] = twUpBtn(); a[9] = sell; a[10] = tree; return a; }
    a[0] = t.level < TT.max ? { key: 'U', icon: '⬆️', mn: upCost(t), off: G.gold < upCost(t), fn: () => twUp(t), tip: twUpTip(t) } : { key: 'U', icon: '⭐', off: true, fn: () => {}, tip: TR('<h4>已升到最高級</h4>') };
    a[1] = sell; a[2] = twUpBtn(); a[3] = tree; return a; }
  return a; };

// ---------- 手機的建造列 ----------
function twBarHtml() { const t = G.sel, up = twUpPlan(), upBtn = up.all ? TR`<button data-k="upall" class="${up.list.length ? '' : 'off'}"><i>⏫</i>全部升一級<br>💰${up.list.length < up.all ? up.cost : up.full}</button>` : '';
  if (G.mode === 'build') { const d = TOWERS.base; return `<button data-k="base" class="act${G.gold < d.cost ? ' off' : ''}"><i>${d.icon}</i>${d.name}<br>💰${d.cost}</button>` + TR`<button data-k="tree"><i>${G.twGoal && G.twGoal.type ? twIcon(G.twGoal.type, G.twGoal.spec) : '🌳'}</i>分歧表<br>${G.twGoal && G.twGoal.type ? twGoalName(G.twGoal) : TR('選目標')}</button>` + upBtn + TR`<button data-k="x" class="x">✕<br>結束</button><span class="hint">${TR('點地面就蓋（青色圓圈內），可以連續蓋。路上發亮的一段＝打得到的範圍')}</span>`; }
  if (!(t && t.kind === 'tower' && t.alive)) return '';
  const need = t.level < TT.max ? twNeed(t) : null; let b = '';
  if (need === 'type') b = TW_TYPES.map(ty => { const d = TOWERS[ty], c = twCostOf(t, ty); return `<button data-k="t:${ty}" class="tw${G.gold < c || twTypeOk(ty) ? ' off' : ''}"><i>${d.icon}</i>${d.name}<br>💰${c}</button>`; }).join('') + TR`<span class="hint">這座塔要變成哪一種？按「分歧表」可以看每一種的說明</span>`;
  else if (need === 'spec') b = ['a', 'b'].map(sp => { const q = TW_SPEC[t.type][sp], c = twCostOf(t); return `<button data-k="s:${sp}" class="${G.gold < c ? 'off' : ''}"><i>${q.icon}</i>${q.name}<br>💰${c}</button>`; }).join('') + TR`<span class="hint">選專精（二選一，選了不能改）。按「分歧表」看說明</span>`;
  else b = t.level < TT.max ? TR`<button data-k="up" class="${G.gold < upCost(t) ? 'off' : ''}"><i>⬆️</i>升到 ${t.level + 1} 級<br>💰${upCost(t)}</button>` : TR`<button data-k="max" class="off"><i>⭐</i>已升到<br>最高級</button>`;
  return b + (need === 'type' ? '' : upBtn) + TR`<button data-k="tree"><i>🌳</i>分歧表<br>${t.goal && t.goal.type ? TR('已有目標') : TR('選目標')}</button>` + (sellArmed(t) ? TR`<button data-k="sell" class="act"><i>❗</i>再按一次<br>確認出售</button>` : TR`<button data-k="sell"><i>💰</i>出售<br>+${Math.round(t.invested * 0.6)}</button>`) + TR`<button data-k="x" class="x">✕<br>關閉</button>`; }
function twBarKey(k) { const t = G.sel, tw = t && t.kind === 'tower' && t.alive ? t : null;
  if (k === 'x') { cancelModes(); G.sel = G.player; }
  else if (k === 'base') G.buildType = 'base';
  else if (k === 'tree') twTree(true, G.mode === 'build' ? null : tw);
  else if (k === 'upall') twUpAll();
  else if (k === 'up') { if (tw) twUp(tw); }
  else if (k === 'sell') { if (tw && sellAsk(tw)) G.sel = G.player; }
  else if (k && k[1] === ':') { if (tw) twUp(tw, k.slice(2)); } }

// ---------- 防禦塔資訊 ----------
unitInfoHtml = function (u) { if (!u || u.kind !== 'tower') return _unitInfoHtmlTG(u);
  const d = u.td, sp = twSpec(u), hpb = `<div class="bar2"><i style="width:${u.hp / u.maxHp * 100}%;background:#2e9e3e"></i><span>${Math.ceil(u.hp)} / ${Math.round(u.maxHp)}</span></div>`, gear = (G.tgear || []).filter(id => id && id !== 'tw_heal').map(id => ITEMS[id].icon + ITEMS[id].name).join('　');
  const main = d.barracks ? TR`⚔ 士兵 ${u.sol ? u.sol.filter(q => q.alive).length : 0}/${TT.solN(u.level)} 名（攻擊 ${Math.round(d.dmg * TT.mult[u.level] * (u.spec === 'b' ? 1.3 : 1))}）` : d.heal ? TR`💚 每秒恢復 ${Math.round(u.dmg)}` : TR`⚔ 攻擊 ${Math.round(u.dmg)}`;
  return TR`<div class="port" style="background:#5a6a7a">${twIcon(u.type, u.spec)}</div><div class="col"><h3>${u.name} <span style="font-size:13px;color:#9fd">${u.level} / ${TT.max} 級</span></h3>${hpb}
    <div class="stats"><span>${main}</span><span>🎯 ${d.barracks ? TR('守備範圍') : TR('射程')} ${u.range}</span>${d.heal || d.barracks || (u.type === 'frost' && u.spec === 'b') ? '' : TR`<span>⏱ 間隔 ${+u.atkInt.toFixed(2)} 秒</span>`}<span>🛡 護甲 ${u.armor}</span></div><div class="stats">${sp ? sp.note : d.note}${u.level < TT.max ? TR`<br><span style="color:#ffe9a0">目標：${twGoalName(u.goal)}</span>` : ''}${gear ? TR`<br><span style="color:#9fd">塔防裝備生效中：${gear}</span>` : ''}</div></div>`; };

// ---------- 開局、存檔、讀檔 ----------
const _resetWorldTT = resetWorld;
resetWorld = function () { _resetWorldTT(); G.twGoal = null; };
const _saveGameTT = saveGame;
saveGame = function (nextWave) { _saveGameTT(nextWave); if (G.state !== 'play' || !CORE) return; const s = LS.get('sj_save'); if (!s || !s.towers) return;
  s.tw2 = true; s.twGoal = G.twGoal || null; s.towers.forEach((r, i) => { const t = towers[i]; if (t) { r.spec = t.spec || null; r.goal = t.goal || null; } }); LS.set('sj_save', s); };
const _loadGameTT = loadGame;
loadGame = function () { const s = LS.get('sj_save'), list = (s && s.towers) || []; G.twLoad = { list, i: 0 }; let ok;
  try { ok = _loadGameTT(); } finally { G.twLoad = null; }
  if (!ok) return ok; G.twGoal = (s && s.twGoal) || null;
  towers.forEach((t, i) => { const r = list[i] || {}; t.goal = s && s.tw2 ? r.goal || null : null; t.hp = t.maxHp; });   // 舊版存檔的塔沒有目標，等級照舊（最高 4 級，還沒選專精）
  return ok; };
