'use strict';
let UID = 1, CORE = null;
const PROJ = [], DYING = [];

// ================= 單位 =================
function makeUnit(o) {
  const u = Object.assign({ id: UID++, alive: true, x: 0, z: 0, face: 0, faceT: 0, hp: 100, maxHp: 100, mp: 0, maxMp: 0, hpReg: 0, mpReg: 0, armor: 0, dmg: 10,
    atkInt: 1.5, atkRange: 1.5, speed: 4, radius: 0.8, height: 2.4, atkCd: 0, swingT: 0, target: null, order: null, buffs: [], stunT: 0, shield: 0,
    magicRes: 0, walkPh: Math.random() * 6, moving: false, nextScan: 0, ias: 0, ms: 0 }, o);
  u.mesh.position.set(u.x, 0, u.z); scene.add(u.mesh); units.push(u); createBar(u);
  return u;
}
const buffSum = (u, k) => { let s = 0; for (const b of u.buffs) if (b[k]) s += b[k]; return s; };
const getArmor = u => u.armor + buffSum(u, 'armor');
const getDmg = u => u.dmg + buffSum(u, 'dmg');
const getAtkInt = u => { const v = u.atkInt / Math.max(0.3, 1 + u.ias + buffSum(u, 'ias')); return u.kind === 'hero' ? Math.max(1 / ATK_RATE_CAP, v) : v; };
const getSpeed = u => { const v = u.speed * Math.max(0.25, 1 + u.ms + buffSum(u, 'ms')); return u.kind === 'hero' ? Math.min(SPEED_CAP, v) : v; };
function addBuff(u, b) {
  if (!u.alive) return;
  const i = u.buffs.findIndex(x => x.id === b.id);
  if (i >= 0) { const old = u.buffs[i]; if (!old.mesh && !b.mesh && !b.start) { old.t = 0; old.dur = b.dur; Object.assign(old, b, { t: 0 }); return; } endBuff(u, old); u.buffs.splice(i, 1); }
  b.t = 0; u.buffs.push(b);
  if (b.mesh) u.mesh.add(b.mesh);
  if (b.start) b.start(u);
}
function endBuff(u, b) { if (b.end) b.end(u, b); if (b.mesh) { u.mesh.remove(b.mesh); disposeObj(b.mesh); } }
function stun(u, t) { if (u.kind === 'tower' || u.kind === 'core' || u.invuln) return; u.stunT = Math.max(u.stunT, u.boss ? t * 0.4 : u.elite ? t * 0.65 : t); }
function healUnit(u, amt, quiet) {
  if (!u.alive) return; const real = Math.min(u.maxHp - u.hp, amt); u.hp += real;
  if (!quiet && real > 5 && u.isPlayer) ft(u.x, u.height, u.z, '+' + Math.round(real), '#7dff8a', 15);
}
// MIRROR_FX：冥潭淵鏡的倒影正在出招（見 mirror.js）。這期間「敵人」指的是我方的英雄、召喚物與防禦塔，這樣倒影才能直接放出英雄本尊的招式
let MIRROR_FX = false;
const isFoe = u => !!u && u.alive && !u.untarget && (MIRROR_FX ? u.team === 'ally' && u.kind !== 'core' : u.team === 'enemy');
function enemiesInRadius(x, z, r) { const out = []; for (const u of units) if (isFoe(u)) { const rr = r + u.radius; if (dist2(u.x, u.z, x, z) < rr * rr) out.push(u); } return out; }
function alliesInRadius(x, z, r) { const out = []; if (MIRROR_FX) { for (const u of units) if (u.alive && u.team === 'enemy' && !u.neutral && dist2(u.x, u.z, x, z) < r * r) out.push(u); return out; } for (const u of units) if (u.alive && u.team === 'ally' && (u.kind === 'hero' || u.kind === 'summon') && dist2(u.x, u.z, x, z) < r * r) out.push(u); return out; }
function nearestEnemy(x, z, r, noNeutral) { let best = null, bd = r * r; for (const u of units) if (isFoe(u) && !(noNeutral && u.neutral)) { const d = dist2(u.x, u.z, x, z); if (d < bd) { bd = d; best = u; } } return best; }
function nearestAlly(x, z, r, noTower) { let best = null, bd = 1e9; for (const u of units) if (u.alive && u.team === 'ally' && !u.untarget && !(noTower && u.kind === 'tower')) { const d = Math.hypot(u.x - x, u.z - z) - u.radius; if (d < r && d < bd) { bd = d; best = u; } } return best; }
function dirTo(h, x, z, max, full) { const dx = x - h.x, dz = z - h.z, l = Math.hypot(dx, dz) || 1; return { nx: dx / l, nz: dz / l, d: full ? max : Math.min(l, max), ang: Math.atan2(dx, dz) }; }

// ================= 傷害 =================
const buffMul = (u, k) => { let m = 1; for (const b of u.buffs) if (b[k]) m *= b[k]; return m; };
function coneEnemies(h, a, range, dot) { const out = []; for (const e of units) if (isFoe(e)) { const dx = e.x - h.x, dz = e.z - h.z, d = Math.hypot(dx, dz); if (d < range + e.radius && (d < 1.5 || (dx * a.nx + dz * a.nz) / d > dot)) out.push(e); }
  return out.sort((p, q) => dist(h, p) - dist(h, q)); }
function knockback(e, nx, nz, d) { if (e.boss || !e.alive || e.kind === 'tower' || e.kind === 'core') return; e.x = clamp(e.x + nx * d, -MAP + 2, MAP - 2); e.z = clamp(e.z + nz * d, -MAP + 2, MAP - 2); }
// 放在地上的陷阱/地雷：check() 回傳 true 表示已觸發
function groundObj(obj, life, check) { let done = false, acc = 0; obj.traverse(o => { if (o.isMesh) o.castShadow = false; });
  addFx(obj, life, (f, k, dt) => { acc += dt; if (done || acc < 0.15) return; acc = 0; if (check()) { done = true; f.t = f.dur; } }); }
function damage(src, tgt, amt, magic, noLink) {
  if (!tgt.alive || tgt.invuln) return 0;
  let bySkill = false;
  if (src && src.__sk) { amt *= scMult(src, src.__sk); src = src.__raw; bySkill = true; }   // 技能傷害依對應屬性加成
  if (src && src.buffs && src.buffs.length) amt *= buffMul(src, 'dmgMul');
  if (tgt.kind === 'hero' && !tgt.proj) amt *= MELEE.taken;
  if (tgt.buffs.length) {
    amt *= buffMul(tgt, 'taken');
    const bl = src && src.team !== tgt.team && tgt.buffs.find(b => b.block > 0);
    if (bl) { bl.block--; if (bl.onBlock) bl.onBlock(tgt, src); if (bl.block <= 0) bl.t = bl.dur; ft(tgt.x, tgt.height, tgt.z, TR('格擋'), '#ffd040', 15); return 0; }
  }
  if (magic) { amt *= 1 - tgt.magicRes; if (src && src.kind === 'hero') amt *= 1 + (src.amp || 0); }
  else { const a = getArmor(tgt); amt *= a >= 0 ? 1 - 0.06 * a / (1 + 0.06 * a) : 2 - Math.pow(0.94, -a); }
  if (tgt.shield > 0) { const ab = Math.min(tgt.shield, amt); tgt.shield -= ab; amt -= ab; }
  tgt.hp -= amt; tgt.hitT = 0.12;
  if (tgt.neutral && src) provokeCamp(tgt, src);
  if (tgt.buffs.length) {
    for (const b of tgt.buffs) if (b.acc !== undefined) b.acc += amt;
    if (tgt.hp <= 0 && tgt.buffs.some(b => b.undying)) tgt.hp = 1;
    if (!noLink) { const lk = tgt.buffs.find(b => b.link); if (lk) for (const o of lk.link) if (o !== tgt && o.alive) damage(src, o, amt * lk.share, true, true); }
  }
  const own = RAW(src && (src.owner || src));
  if (own && own.kind === 'hero' && tgt.team === 'enemy') own.dmgDone = (own.dmgDone || 0) + amt;
  // 傷害數字：自己受傷＝紅；自己的技能＝金；自己的普攻＝白；自己的召喚物＝淡藍（字較小）
  if (amt >= 1 && DMGNUM.on) {
    if (tgt.isPlayer) ft(tgt.x, tgt.height, tgt.z, Math.round(amt) + '', '#ff6a5a', 14);
    else if (own && own.isPlayer) { const pet = src !== own; ft(tgt.x, tgt.height, tgt.z, Math.round(amt) + '', pet ? '#9fdcff' : bySkill ? '#ffe9a8' : magic ? '#ffd0f0' : '#ffffff', pet ? 12 : bySkill ? 15 : 14); }
  }
  if (tgt.kind === 'core' && src && src.team === 'enemy') { G.coreHitT = G.t; if (G.t - (G.coreWarn || -9) > 5) { G.coreWarn = G.t; msg(TR('⚠ 萬界之心正遭受攻擊！'), 'bad'); sfx('alarm'); if (typeof coreVoice === 'function') coreVoice(); } }
  if (tgt.hp <= 0) kill(tgt, src);
  return amt;
}
function kill(u, src) {
  if (!u.alive) return;
  u.alive = false; u.hp = 0; removeBar(u);
  for (const b of u.buffs) endBuff(u, b); u.buffs = [];
  if (u.action && u.action.cancel) u.action.cancel(); u.action = null; u.channel = null;
  if (u.team === 'enemy') {
    G.kills++;
    if (!u.noCount && --G.waveLeft[u.w] === 0) { const bonus = 80 + 20 * u.w; G.cleared++; G.gold += bonus; for (const h of G.heroes) if (!h.isPlayer) h.gold += Math.round(bonus * (G.diff.ai || 1)); msg(TR`第 ${u.w} 波清除！ +${bonus} 金幣`, 'sm'); sfx('coin'); }
    const own = RAW(src && (src.owner || src)), gold = Math.round(u.bounty);
    const killer = own && own.kind === 'hero' ? own : G.player, share = Math.round(gold * 0.4);
    if (own && own.kind === 'hero') own.kills = (own.kills || 0) + 1; else if (own && own.kind === 'tower') G.towerKills = (G.towerKills || 0) + 1;
    // 金幣分配：打到最後一下的英雄拿全額；在附近（ASSIST_RANGE 內）參戰的英雄拿 50%；離得遠的隊友拿 40%
    const assist = Math.round(gold * 0.5);
    for (const h of G.heroes) { const amt = h === killer ? gold : (h.alive && dist(h, u) < ASSIST_RANGE ? assist : share); if (h.isPlayer) G.gold += amt; else h.gold += Math.round(amt * (G.diff.ai || 1)); }
    if (gold && killer.isPlayer) ft(u.x, u.height + 0.5, u.z, '+' + gold, '#ffd23e', 14);
    else if (assist && G.player && G.player.alive && dist(G.player, u) < ASSIST_RANGE) ft(u.x, u.height + 0.5, u.z, '+' + assist, '#d8c070', 12);
    // 經驗：26 距離內的英雄平分（兩人以上總量 +25%）。遊走隊友另外算，不會分走原本守路的人的份
    const near = G.heroes.filter(h => h.alive && dist(h, u) < 26), nCore = near.filter(h => !h.roam).length, xpOf = n => u.xp / n * (n > 1 ? 1.25 : 1);
    for (const h of near) gainXp(h, xpOf(h.roam || !nCore ? near.length : nCore) * (h.isPlayer ? 1 : (G.diff.ai || 1)));
    fxBurst(u.x, 1, u.z, 0xb040ff, u.boss ? 30 : 6, u.boss ? 10 : 4, u.boss ? 0.4 : 0.2);
    if (u.boss) { SND.p = null; msg(TR`首領「${u.name}」被擊敗了！`); G.shake = 1; sfx('boom'); if (typeof bossLine === 'function' && u.type === 'boss') bossLine(u.w, 'out', u.name); }
    onEnemyKilled(u);
    for (const h of G.heroes) if (h.alive) for (const b of h.buffs) if (b.onEnemyDeath) b.onEnemyDeath(h, u, b);
    DYING.push({ mesh: u.mesh, t: 0, char: u.char });
  } else if (u.kind === 'hero') {
    u.respawnT = 6 + Math.min(u.level, LEVEL_CAP) * 1.6; u.mesh.visible = false; u.target = null; u.order = null; u.mesh.position.y = 0; u.untarget = false; u.invuln = false;
    fxPillar(u.x, u.z, 0xff4040, 1.5, 8, 0.8); sfx('die');
    msg(TR`${u.def.name} 陣亡了（${Math.ceil(u.respawnT)} 秒後復活）`, 'sm bad');
  } else if (u.kind === 'tower') {
    towers.splice(towers.indexOf(u), 1); fxBurst(u.x, 2, u.z, 0xaaaaaa, 16, 7, 0.3); sfx('boom2'); DYING.push({ mesh: u.mesh, t: 0 });
    if (G.sel === u) G.sel = null;
  } else if (u.kind === 'core') { gameOver(false); }
  else { fxBurst(u.x, 1, u.z, 0x9fe0ff, 8, 4); if (u.char) DYING.push({ mesh: u.mesh, t: 0, char: u.char }); else scene.remove(u.mesh); }
}
function gainXp(h, amt) {
  const cap = levelCap(); if (h.level >= cap) return; h.xp += amt;
  while (h.level < cap && h.xp >= xpNeed(h.level)) {
    h.xp -= xpNeed(h.level); h.level++; if (h.level <= LEVEL_CAP) h.skillPts++; recalc(h);   // 無限模式多出來的等級只加能力（與覺醒招式的加成），不再給技能點
 h.hp = Math.min(h.maxHp, h.hp + h.maxHp * 0.25); h.mp = Math.min(h.maxMp, h.mp + h.maxMp * 0.25);
    fxPillar(h.x, h.z, 0xffe680, 1.4, 9, 0.9); fxRing(h.x, h.z, 3, 0xffe680, 0.7);
    if (h.isPlayer) { ft(h.x, h.height + 1, h.z, TR('升級！Lv ') + h.level, '#ffe680', 20); sfx('lvl'); }
  }
}

// ================= 英雄 =================
function makeHero(key, isPlayer, lane) {
  const def = HEROES[key], p = heroModel(key); p.root.scale.setScalar(1.12);
  const h = makeUnit({ kind: 'hero', team: 'ally', key, def, isPlayer, mesh: p.root, parts: p, char: p, anim: animChar, arrow: !!def.arrow, height: 2.9, level: 1, xp: 0, skillLv: [0, 0, 0, 0], skillPts: 1,
    cds: [0, 0, 0, 0, 0], cdMax: [1, 1, 1, 1, 1], inv: [{ id: 'potion', n: 2 }, { id: 'tp', n: 1 }, null, null, null, null], tome: {}, book: null, gold: 350, buildIdx: 0,
    x: CORE_POS.x + (lane - 1.5) * 4, z: CORE_POS.z - 14, radius: 0.7, atkInt: def.base.atkInt, atkRange: def.base.range, speed: def.base.speed,
    proj: def.proj || 0, lane, aiT: Math.random() * 0.3, respawnT: 0, flags: {}, amp: 0, cdr: 0 });
  h.hp = h.maxHp = 1; h.mp = h.maxMp = 1; recalc(h); h.hp = h.maxHp; h.mp = h.maxMp;
  h.anchor = { x: h.x, z: h.z };
  const gp = PATHS[Math.min(2, Math.floor(lane))][3]; h.guard = { x: gp[0], z: gp[1] + 3 };
  const ring = new THREE.Mesh(RING_GEO, new THREE.MeshBasicMaterial({ color: isPlayer ? 0xffd23e : 0x4adf6a, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.08; ring.scale.setScalar(1.1); h.mesh.add(ring);
  G.heroes.push(h); return h;
}
function recalc(h) {
  const b = h.def.base, g = h.def.grow, L = h.level - 1, A = h.def.attr;
  const s = { hp: b.hp + g.hp * L, mp: b.mp + g.mp * L, dmg: b.dmg + g.dmg * L, armor: b.armor + g.armor * L, hpReg: b.hpReg + 0.18 * L, mpReg: b.mpReg * 1.8 + 0.22 * L, ias: 0.015 * L, ms: 0, cdr: 0, amp: 0, str: 0, agi: 0, int: 0 };
  for (const k in h.tome) s[k] = (s[k] || 0) + h.tome[k];
  h.flags = {}; h.sig = null;
  for (const it of h.inv) if (it) { const d = ITEMS[it.id]; if (d.hero) h.sig = d; if (d.stats) for (const k in d.stats) s[k] = (s[k] || 0) + d.stats[k]; if (d.flags) for (const k in d.flags) h.flags[k] = Math.max(h.flags[k] || 0, d.flags[k]); }
  // 三圍：英雄本身的數值已含在基礎能力裡，裝備與屬性書「額外」給的點數再換算成生命、魔力、移速、攻擊力
  h.attr = {}; h.attrBonus = { str: s.str, agi: s.agi, int: s.int };
  for (const k of ['str', 'agi', 'int']) h.attr[k] = Math.round((A[k][0] + A[k][1] * L + s[k]) * 10) / 10;
  s.hp = Math.max(120, s.hp + s.str * ATTR_K.hp); s.mp = Math.max(60, s.mp + s.int * ATTR_K.mp); s.ms += s.agi * ATTR_K.ms; s.ias += s.agi * ATTR_K.ias + (A.agi[0] + A.agi[1] * L) * ATTR_K.iasNat; s.dmg = Math.max(5, s.dmg + s[h.def.pri] * ATTR_K.dmg[h.def.pri]);
  const hr = h.hp / h.maxHp, mr = h.mp / h.maxMp;
  h.maxHp = s.hp; h.hp = hr * s.hp; h.maxMp = s.mp; h.mp = mr * s.mp;
  h.dmg = s.dmg; h.armor = s.armor; h.hpReg = s.hpReg; h.mpReg = s.mpReg; h.ias = s.ias; h.ms = s.ms; h.cdr = Math.min(0.4, s.cdr); h.amp = s.amp; h.magicRes = Math.min(0.6, s.mres || 0);
}
function respawn(h, x, z) {
  if (h.alive) return;
  h.alive = true; h.hp = h.maxHp; h.mp = h.maxMp; h.x = x === undefined ? CORE_POS.x + rand(-4, 4) : x; h.z = z === undefined ? CORE_POS.z - 13 : z; h.loopAnim = null; h.mesh.scale.setScalar(1.12); h.mesh.visible = true; h.stunT = 0; h.retreat = false;
  h.anchor = { x: h.x, z: h.z }; units.push(h); createBar(h); fxPillar(h.x, h.z, 0x7ffbe0, 1.5, 10, 0.9);
  if (h.isPlayer) msg(TR('你復活了'), 'sm');
}
const bookLv = h => SK[h.book] && SK[h.book].abyss ? Math.max(1, h.abLv || 1) : Math.min(4, 1 + Math.floor((h.level - 1) / 5));   // 冥淵之書的等級是用碎片升的，不跟英雄等級走
const slotSkill = (h, slot) => slot < 4 ? h.def.skills[slot] : h.book;
const slotLv = (h, slot) => slot < 4 ? h.skillLv[slot] : (h.book ? bookLv(h) : 0);
function canLearn(h, slot) {
  if (h.skillPts <= 0 || slot > 3) return false; const l = h.skillLv[slot];
  return slot === 3 ? l < 3 && h.level >= 6 + l * 5 : l < 4 && h.level >= l * 2 + 1;
}
function learn(h, slot) { if (!canLearn(h, slot)) return false; h.skillLv[slot]++; h.skillPts--; if (h.isPlayer) sfx('buff'); return true; }
// 回傳 null 表示成功，否則為失敗原因
function tryCast(h, slot, x, z) {
  const sid = slotSkill(h, slot); if (!sid || !h.alive) return TR('沒有這個技能');
  const sk = SK[sid], L = slotLv(h, slot);
  if (L <= 0) return TR('尚未學習這個技能');
  if (h.cds[slot] > 0) return TR('技能冷卻中');
  if (h.mp < lvOf(sk.mana, L)) return TR('魔力不足');
  if (h.action || h.stunT > 0 || h.channel) return TR('現在無法施放');
  if (sk.needEnemy && !enemiesInRadius(h.x, h.z, sk.aoe).length) { if (h.isPlayer) { fxRing(h.x, h.z, sk.aoe, 0xff5060, 0.6, 0.2, 0.92); fxRing(h.x, h.z, sk.aoe, 0xff5060, 0.9, 0.2, 0.98); }   // 放不出來時把有效範圍畫出來，讓玩家知道要靠多近
    return TR`${sk.name}：${sk.aoe} 範圍內沒有敵人（紅圈是有效範圍）`; }
  if (sk.target === 'none') { doCast(h, slot, sk, L, h.x, h.z); return null; }
  if (sk.clamp || dist2(h.x, h.z, x, z) <= sk.range * sk.range) { h.faceT = h.face = Math.atan2(x - h.x, z - h.z); doCast(h, slot, sk, L, x, z); if (h.order && h.order.type === 'cast') h.order = null; }
  else h.order = { type: 'cast', slot, x, z };
  return null;
}
function doCast(h, slot, sk, L, x, z) {
  h.mp -= lvOf(sk.mana, L); h.cds[slot] = h.cdMax[slot] = lvOf(sk.cd, L) * (1 - h.cdr) * (h.sig && h.sig.up && SK[h.sig.up.id] === sk && h.sig.up.cd || 1); h.reqAnim = sk.anim || h.char.A.cast;
  sk.cast(castProxy(h, sk), L, x, z);
}
// 技能程式拿到的是這個代理：讀寫都直通真正的英雄，只多了 __sk（技能）與 __raw（本尊）兩個欄位，
// 這樣技能之後造成的每一筆傷害（包含延遲、持續傷害）都知道要吃哪一項屬性。
function castProxy(h, sk) { return new Proxy(h, { get(t, k) { return k === '__sk' ? sk : k === '__raw' ? t : t[k]; }, set(t, k, v) { t[k] = v; return true; } }); }

// ================= 技能用的投射物 / 輔助 =================
function spawnProj(o) {
  const m = new THREE.Mesh(o.arrow ? GEO.box : GEO.sphLow, fxMat(o.color, 1)); const s = o.size || 0.25;
  if (o.arrow) m.scale.set(0.08, 0.08, 1.1); else m.scale.setScalar(s);
  const src = o.src; m.position.set(o.sx !== undefined ? o.sx : src.x, o.sy || (src.height || 2) * 0.65, o.sz !== undefined ? o.sz : src.z); m.visible = !o.delay;
  scene.add(m); PROJ.push(Object.assign({ m, delay: 0, speed: 20, t: 0 }, o));
}
function shootPoint(src, x, z, speed, color, size, onArrive) { spawnProj({ src, px: x, pz: z, speed, color, size, onArrive }); }
function updateProj(dt) {
  for (let i = PROJ.length - 1; i >= 0; i--) {
    const p = PROJ[i], m = p.m; SND.p = m.position;
    if (p.delay > 0) { p.delay -= dt; if (p.delay <= 0) { m.visible = true; m.position.set(p.src.x, 1.6, p.src.z); } continue; }
    let tx, ty, tz;
    if (p.target) { if (!p.target.alive) { scene.remove(m); m.material.dispose(); PROJ.splice(i, 1); continue; } tx = p.target.x; ty = p.target.height * 0.5; tz = p.target.z; }
    else { tx = p.px; ty = 0.4; tz = p.pz; }
    const dx = tx - m.position.x, dy = ty - m.position.y, dz = tz - m.position.z, d = Math.hypot(dx, dy, dz), step = p.speed * dt;
    p.t += dt;
    if (d <= step + 0.4) { scene.remove(m); m.material.dispose(); PROJ.splice(i, 1); if (p.target) p.onHit(p.target); else p.onArrive(); continue; }
    m.position.x += dx / d * step; m.position.y += dy / d * step + (p.arc && p.t < 0.3 ? 6 * dt : 0); m.position.z += dz / d * step;
    if (p.arrow) m.lookAt(tx, ty, tz);
  }
  SND.p = null;
}
function lineWave(src, a, len, width, speed, color, onHit) {
  const m = new THREE.Mesh(ARC_GEO, fxMat(color, 0.95)); m.rotation.set(-Math.PI / 2, 0, -a.ang - Math.PI / 2 + Math.PI / 2); m.scale.setScalar(width);
  const hit = new Set(), sx = src.x, sz = src.z; m.position.set(sx, 1, sz); m.rotation.z = a.ang + Math.PI;
  addFx(m, len / speed, (f, k) => { const x = sx + a.nx * len * k, z = sz + a.nz * len * k; m.position.set(x, 1, z); m.material.opacity = k > 0.8 ? (1 - k) * 5 : 0.95;
    for (const e of enemiesInRadius(x, z, width)) if (!hit.has(e)) { hit.add(e); onHit(e); } });
}
function meteor(src, x, z, dmg) {
  const m = mk(GEO.sphLow, fxMat(0xffa040, 1), 0, 0, 0, 0.7); m.castShadow = false; const sx = x - 7, sz = z - 5;
  fxRing(x, z, 3, 0xff5020, 0.55, 0.15, 1);
  addFx(m, 0.55, (f, k) => { m.position.set(sx + (x - sx) * k, 24 * (1 - k), sz + (z - sz) * k); }, () => {
    for (const e of enemiesInRadius(x, z, 3)) damage(src, e, dmg, true);
    fxRing(x, z, 3, 0xff8030, 0.5); fxBurst(x, 0.5, z, 0xffa040, 10, 7, 0.28); G.shake = Math.max(G.shake, 0.3); sfx('boom2'); });
}
function makeSummonUnit(h, o) { h = RAW(h); const u = makeUnit(Object.assign({ kind: 'summon', team: 'ally', owner: h, offX: rand(-2, 2), offZ: rand(1, 3) }, o)); u.maxHp = u.hp; return u; }
function makeSummon(h, L, i) { const k = scMult(h, h.__sk); h = RAW(h);
  const md = spiritFoxModel(), a = rand(0, 6.28);
  const u = makeUnit({ kind: 'summon', team: 'ally', owner: h, name: TR('靈狐式神'), mesh: md.root, anim: md.anim, x: h.x + Math.cos(a) * 2, z: h.z + Math.sin(a) * 2, hp: (300 + 180 * L) * k, maxHp: (300 + 180 * L) * k,
    dmg: (18 + 12 * L) * k, armor: 2 + L, atkInt: 1.0, atkRange: 1.0, speed: 6.5, radius: 0.6, height: 1.6, life: 30, offX: i * 2 - 2, offZ: 2 });
  fxPillar(u.x, u.z, 0x9fe0ff, 0.8, 5, 0.5);
}

// ================= 移動 / 普攻 =================
function moveTo(u, x, z, dt, stop) {
  const dx = x - u.x, dz = z - u.z, d = Math.hypot(dx, dz);
  if (d <= stop + 0.05) { u.moving = false; return true; }
  const s = Math.min(d, getSpeed(u) * dt); u.x += dx / d * s; u.z += dz / d * s; u.moving = true; u.faceT = Math.atan2(dx, dz); return false;
}
function attackStep(u, dt) {
  const t = u.target, d = dist(u, t) - t.radius - u.radius, noAtk = u.buffs.length && u.buffs.some(b => b.noAttack);
  if (d > (noAtk ? 0.5 : u.atkRange + (u.buffs.length ? buffSum(u, 'range') : 0))) { if (u.turret) { u.target = null; return; } if (u.order && u.order.type === 'hold') { u.moving = false; return; } moveTo(u, t.x, t.z, dt, 0); return; }
  if (noAtk) { u.moving = false; return; }
  u.moving = false; u.faceT = Math.atan2(t.x - u.x, t.z - u.z);
  if (u.atkCd <= 0) { u.atkCd = getAtkInt(u); u.swingT = 0.3;
    if (u.proj) { spawnProj({ src: u, target: t, speed: u.arrow ? 40 : 24, arrow: u.arrow, color: u.proj, size: 0.22, onHit: e => attackHit(u, e) }); if (u.flags && u.flags.multi) multiShot(u, t); if (u.isPlayer) sfx('shoot'); }
    else attackHit(u, t); }
}
function attackHit(u, t) {
  if (u.buffs.length && u.buffs.some(b => b.blind)) { ft(u.x, u.height, u.z, TR('落空'), '#bbb', 13); return; }
  const melee = u.kind === 'hero' && !u.proj; let dmg = getDmg(u) * rand(0.92, 1.08) * (melee ? MELEE.dmg : 1), crit = false;
  if (u.critNext) { dmg *= u.critNext; u.critNext = 0; crit = true; }
  else if (u.buffs.length) { const cc = buffSum(u, 'crit'); if (cc && Math.random() < cc) { dmg *= 2; crit = true; } }
  const spl = u.buffs.length ? buffSum(u, 'splash') : 0;
  if (spl) { for (const e of enemiesInRadius(t.x, t.z, spl)) if (e !== t) damage(u, e, dmg * 0.7, false); fxRing(t.x, t.z, spl, 0xff9030, 0.3); fxBurst(t.x, 1, t.z, 0xff9030, 6, 5); }
  const f = u.flags;
  if (f) {
    const cl = Math.max(melee ? MELEE.cleave : 0, f.cleave || 0), cr = Math.max(melee ? MELEE.cleaveR : 0, f.cleave ? f.cleaveR || 3 : 0);   // 近戰天生濺射；有濺射裝備時取較高者
    if (cl) { for (const e of enemiesInRadius(t.x, t.z, cr)) if (e !== t) damage(u, e, dmg * cl, false); if (f.cleave) fxSlash(t.x, t.z, u.face, 0xffe0a0, cr * 0.87); }
    if (f.proc && Math.random() < 0.25) { for (const e of enemiesInRadius(t.x, t.z, 2.5)) damage(u, e, f.proc, true); fxBurst(t.x, 1, t.z, 0xff7020, 10, 6, 0.25); fxRing(t.x, t.z, 2.5, 0xff7020, 0.35); }
  }
  const done = damage(u, t, dmg, false);
  if (u.buffs.length) { const ls = buffSum(u, 'ls'); if (ls) healUnit(u, done * ls, true); for (const b of u.buffs.slice()) if (b.onHit) b.onHit(u, t, b); }
  if (crit) { if (DMGNUM.on && (u.owner || u).isPlayer) ft(t.x, t.height + 0.6, t.z, Math.round(done) + '!', '#ff5040', 22); fxSlash(t.x, t.z, rand(0, 6), 0xff6050, 2); }
  if (t.flags && t.flags.reflect && !u.proj && u.alive) damage(t, u, dmg * t.flags.reflect, true);
  if (u.isPlayer || t.isPlayer) sfx('hit');
}

// ================= 物品 =================
function costToBuild(h, id, reserved) {
  const it = ITEMS[id]; if (!it.comps) return it.tome ? (G.endless ? Math.min(ENDLESS_TOME, it.cost + 150 * (h.tomeN || 0)) : it.cost + 150 * (h.tomeN || 0)) : it.cost;   // 屬性書越買越貴（無限模式有價格上限，才有辦法一直買下去）
  let c = it.recipe || 0;
  if (it.mats && !h.isPlayer) for (const m in it.mats) c += 350 * it.mats[m];   // 電腦隊友不打野，改用金幣折抵素材
  for (const cid of it.comps) { const s = h.inv.findIndex((v, i) => v && v.id === cid && !reserved.has(i)); if (s >= 0) reserved.add(s); else c += costToBuild(h, cid, reserved); }
  return c;
}
const NOINV = { inv: [] };
const fullCost = id => costToBuild(NOINV, id, new Set());
const nearShop = h => !h.alive || dist2(h.x, h.z, CORE_POS.x, CORE_POS.z) < 21 * 21;
function buyItem(h, id) {
  const it = ITEMS[id], reserved = new Set(), cost = costToBuild(h, id, reserved);
  if (it.hero && it.hero !== h.key) return TR`這是${HEROES[it.hero].name.split('·')[1]}的專屬武器`;
  if (it.mats && h.isPlayer) for (const m in it.mats) if ((G.mats[m] || 0) < it.mats[m]) return TR`素材不足：${MATS[m].name}（${G.mats[m] || 0}/${it.mats[m]}），來源：${MATS[m].from}`;
  if ((h.isPlayer ? G.gold : h.gold) < cost) return TR('金幣不足');
  const pay = () => { if (h.isPlayer) { G.gold -= cost; if (it.mats) for (const m in it.mats) G.mats[m] -= it.mats[m]; } else h.gold -= cost; };
  if (it.tome) { for (const k in it.tome) h.tome[k] = (h.tome[k] || 0) + it.tome[k]; pay(); h.tomeN = (h.tomeN || 0) + 1; recalc(h); return null; }
  if (it.book) { if (h.book === it.book) return TR('已經學會這個技能'); h.book = it.book; h.cds[4] = 0; pay(); return null; }
  if (it.stack) { const s = h.inv.find(v => v && v.id === id); if (s) { s.n++; pay(); return null; } }
  if (!h.inv.some((v, i) => !v || reserved.has(i))) return TR('物品欄已滿');
  reserved.forEach(i => h.inv[i] = null);
  h.inv[h.inv.findIndex(v => !v)] = { id, n: 1 }; pay(); recalc(h);
  if (it.comps && h.alive) { fxPillar(h.x, h.z, 0xffd23e, 1.2, 7, 0.7); if (h.isPlayer) msg(TR`合成完成：${it.name}`, 'sm'); }
  return null;
}
function sellItem(h, slot) { const s = h.inv[slot]; if (!s) return; G.gold += Math.round(fullCost(s.id) * 0.5 * (s.n || 1)); h.inv[slot] = null; recalc(h); sfx('coin'); }
function useItem(h, slot) {
  const s = h.inv[slot]; if (!s || !h.alive) return; const it = ITEMS[s.id]; if (!it.use) return;
  if (it.use === 'potion') { if (h.hp >= h.maxHp) return; healUnit(h, 450); fxPillar(h.x, h.z, 0x7dff8a, 1, 5, 0.5); sfx('heal'); }
  else if (it.use === 'mpotion') { if (h.mp >= h.maxMp) return; h.mp = Math.min(h.maxMp, h.mp + 250); fxPillar(h.x, h.z, 0x6aa8ff, 1, 5, 0.5); sfx('heal'); }
  else if (it.use === 'tp') { if (h.channel || h.action) return; h.channel = h.tpCh = { t: 2, tp: true }; h.order = null; h.target = null; sfx('buff'); return; }   // 卷軸等傳送成功才扣，被打斷就不消耗（見 heroUpdate）
  if (--s.n <= 0) h.inv[slot] = null;
}

// ================= 電腦隊友 AI =================
function aiLearn(h) { if (learn(h, 3)) return true; const o = [0, 1, 2].sort((a, b) => h.skillLv[a] - h.skillLv[b]); for (const s of o) if (learn(h, s)) return true; return false; }
function aiNextItem(h) { return h.def.build[h.buildIdx] || 'tome_' + h.def.pri; }
function aiShop(h) {
  for (let n = 0; n < 12; n++) { const id = aiNextItem(h); if (buyItem(h, id) === TR('金幣不足')) break; h.buildIdx++; }
  const pot = h.inv.find(v => v && v.id === 'potion'); if ((!pot || pot.n < 2) && h.gold >= 400) buyItem(h, 'potion');
  if (!h.inv.some(v => v && v.id === 'tp') && h.gold >= 300) buyItem(h, 'tp');
}
function aiUse(h, id) { const s = h.inv.findIndex(v => v && v.id === id); if (s >= 0) { useItem(h, s); return true; } return false; }
// 電腦隊友的保命設定（要調整改這裡）。原本一律打到剩 25% 血才撤退，結果常常一個人在自己那條路上單挑首領被打死；
// 死到剩三個人時怪就湧到萬界之心。現在：身邊有首領時提早撤退、提早喝藥；落單對上還很健康的首領時，先邊打邊退到隊友那邊再一起打。
const AI_SAFE = { retreat: 0.25, retreatBoss: 0.42, potion: 0.5, potionBoss: 0.65, solo: true, soloHp: 0.55, soloAlly: 16, soloCore: 46, soloTo: 'ally', coreK: 0 };   // coreK：萬界之心附近每幾隻怪才派一個人回防；0＝全員回防。模擬試過 2 和 3，各路是穩了但萬界之心掉得更快、輸得更多，所以維持 0
// ---------- 電腦隊友蓋塔 ----------
// 隊友會用自己的錢蓋塔、有餘錢再升級。where 決定蓋在哪：
//   'home'＝自己那條路上、退守到萬界之心前的最後一段（離萬界之心 17～44）。回家買東西時順便蓋。
//   'guard'＝自己站崗的那個點旁邊。人在崗位上、附近沒怪的空檔才蓋。
// 模擬的結果（地獄／冥潭淵鏡各打到第 17 波）：蓋在崗位旁邊的塔在前線，隊友一倒或一撤退就被怪拆掉，蓋 4～11 座最後只剩 0～2 座，錢等於白花，輸的局還變多；
// 蓋在家門前的塔幾乎都活著（每局幫忙殺 90～100 隻），所以預設用 'home'。
// cap＝第幾波起每人最多幾座；keep＝蓋完至少要留多少錢（不要為了蓋塔耽誤買裝備）；up＝升級費不超過身上金幣的幾成才升。
// 隊友蓋的塔玩家可以照常升級；賣掉時只退玩家自己投進去的部分（隊友出的錢不會變成玩家的）。
const AI_TOWER = { on: true, where: 'home', cap: [[2, 1], [7, 2], [13, 3]], keep: 200, up: 0.2, maxLv: 3, order: ['arrow', 'frost', 'arcane', 'thunder'] };
function aiTowerHome(lane) {   // 沿著那條路從萬界之心往外找：路的兩側、離路 6 左右、附近沒有別的塔
  const P = PATHS[Math.min(2, Math.max(0, Math.round(lane)))];
  for (let i = P.length - 1; i > 1; i--) { const a = P[i], b = P[i - 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[0] - a[0]) / len, nz = (b[1] - a[1]) / len;
    for (let d = 3; d < len; d += 4.5) for (const side of [1, -1]) for (const off of [6, 7.5]) { const x = a[0] + nx * d - nz * off * side, z = a[1] + nz * d + nx * off * side, dc = Math.hypot(x - CORE_POS.x, z - CORE_POS.z);
        if (dc < 17 || dc > 44 || !canBuild(x, z)) continue; if (towers.some(t => t.alive && dist2(t.x, t.z, x, z) < 6 * 6)) continue; return [x, z]; } }
  return null;
}
function aiTowerSpot(h) {   // 蓋在這位隊友自己防守的那個點旁邊：離路近（打得到路上的怪）、偏向萬界之心那一側（人站前面、塔在後面掩護），附近不能已經有塔
  const g = h.guard0 || h.guard; if (!g) return null; let best = null, bs = 1e9;
  const tc = Math.atan2(CORE_POS.x - g.x, CORE_POS.z - g.z);
  for (const r of [6, 8, 10, 12]) for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, x = g.x + Math.sin(a) * r, z = g.z + Math.cos(a) * r;
      if (!canBuild(x, z)) continue; const pd = pathDist(x, z); if (pd > 9) continue; if (towers.some(t => t.alive && dist2(t.x, t.z, x, z) < 6 * 6)) continue;
      let da = Math.abs(a - tc); if (da > Math.PI) da = Math.PI * 2 - da; const sc = r + pd * 0.6 + da * 2.2; if (sc < bs) { bs = sc; best = [x, z]; } }
  return best;
}
function aiTower(h) {
  if (!AI_TOWER.on || h.isPlayer || G.t < (h.twT || 0)) return; h.twT = G.t + 3;
  let cap = 0; for (const c of AI_TOWER.cap) if (G.wave >= c[0]) cap = c[1];
  const mine = towers.filter(t => t.alive && t.by === h.key), pay = fn => { const g = G.gold; G.gold = h.gold; try { return fn(); } finally { h.gold = G.gold; G.gold = g; } };
  if (mine.length < cap) { const type = AI_TOWER.order[mine.length % AI_TOWER.order.length], cost = TOWERS[type].cost; if (h.gold < cost + AI_TOWER.keep) return;
    const sp = AI_TOWER.where === 'guard' ? aiTowerSpot(h) : (aiTowerHome(h.roam ? towers.filter(t => t.alive && t.by).length % 3 : h.lane) || aiTowerHome(1)); if (!sp) return;
    if (pay(() => placeTower(type, sp[0], sp[1]))) { const u = towers[towers.length - 1]; u.by = h.key; u.invested = 0; } return; }
  let best = null; for (const t of mine) if (t.level < AI_TOWER.maxLv && (!best || upCost(t) < upCost(best))) best = t;
  if (best && upCost(best) <= h.gold * AI_TOWER.up) { const inv = best.invested; pay(() => upgradeTower(best)); best.invested = inv; }
}
function aiHero(h, dt) {
  if ((h.aiT -= dt) > 0) return; h.aiT = 0.2;
  while (h.skillPts > 0 && aiLearn(h));
  const atBase = dist2(h.x, h.z, CORE_POS.x, CORE_POS.z) < 17 * 17;
  if (atBase) { aiShop(h); if (AI_TOWER.where !== 'guard') aiTower(h); }
  const coreThreat = nearestEnemy(CORE_POS.x, CORE_POS.z, 24, true);
  if (h.retreat) {
    if ((h.hp >= h.maxHp * 0.9 && h.mp >= h.maxMp * 0.6 && atBase) || (coreThreat && h.hp > h.maxHp * 0.5)) h.retreat = false;
    else { h.order = atBase ? { type: 'hold' } : { type: 'move', x: CORE_POS.x + (h.lane - 1.5) * 3, z: CORE_POS.z - 13 }; return; }
  }
  let bossNear = null; for (const u of units) if (u.alive && u.boss && !u.neutral && dist2(u.x, u.z, h.x, h.z) < 14 * 14) { bossNear = u; break; }
  if (h.hp < h.maxHp * (bossNear ? AI_SAFE.potionBoss : AI_SAFE.potion)) aiUse(h, 'potion');
  if (h.hp < h.maxHp * (bossNear ? AI_SAFE.retreatBoss : AI_SAFE.retreat) && !coreThreat) { h.retreat = true; if (!atBase) aiUse(h, 'tp'); return; }
  // 落單對上首領：首領還很健康、附近沒有隊友、離萬界之心也還遠 → 往最近的隊友（沒有就往家裡）退，不要一個人硬拚
  if (AI_SAFE.solo && bossNear && !coreThreat && bossNear.hp > bossNear.maxHp * AI_SAFE.soloHp && dist2(bossNear.x, bossNear.z, CORE_POS.x, CORE_POS.z) > AI_SAFE.soloCore * AI_SAFE.soloCore) {
    let ally = null, ad = 1e9; for (const o of G.heroes) if (o !== h && o.alive) { const d = dist2(o.x, o.z, h.x, h.z); if (d < ad) { ad = d; ally = o; } }
    if (ad > AI_SAFE.soloAlly * AI_SAFE.soloAlly) { const toAlly = AI_SAFE.soloTo === 'ally' && ally && ad < 70 * 70, tx = toAlly ? ally.x : CORE_POS.x + (h.lane - 1.5) * 3, tz = toAlly ? ally.z : CORE_POS.z - 16;
      h.order = { type: 'move', x: tx, z: tz }; h.target = null; h.soloT = G.t; return; } }
  const quiet = !G.spawnQ.length && !anyWaveFoe();
  if (!atBase && !coreThreat && costToBuild(h, aiNextItem(h), new Set()) <= h.gold && (quiet ? G.waveTimer > 14 : (G.t > (h.shopT || 0) && (h.gold > 1200 || h.inv.some(v => v && v.id === 'tp')) && (!enemiesInRadius(h.x, h.z, 14).length || h.gold >= costToBuild(h, aiNextItem(h), new Set()) + 1500)))) {   // 錢存太多（比下一件還多 1500）就算身邊有怪也回去買，不要一直抱著錢打
    h.retreat = true; h.shopT = G.t + 45; h.hp = Math.min(h.hp, h.maxHp * 0.89); aiUse(h, 'tp'); return; }
  // 有怪摸到萬界之心附近時，不是全隊都丟下自己的路跑回去（那樣各路會一起崩）：只派離得最近的幾個人，怪越多派越多，有首領就多派兩個
  let respond = !!coreThreat;
  if (coreThreat && AI_SAFE.coreK) { const th = enemiesInRadius(CORE_POS.x, CORE_POS.z, 26), need = Math.ceil(th.length / AI_SAFE.coreK) + (th.some(e => e.boss) ? 2 : 0), d0 = dist2(h.x, h.z, CORE_POS.x, CORE_POS.z);
    let nearer = 0; for (const o of G.heroes) if (o !== h && o.alive && !o.isPlayer && !o.retreat && dist2(o.x, o.z, CORE_POS.x, CORE_POS.z) < d0) nearer++; respond = nearer < need; }
  const c = respond ? CORE_POS : h.guard;
  const mine = e => !e.neutral || (h.hunt && e.camp === h.hunt);   // 遊走隊友正在打的營地也算目標
  let foes = enemiesInRadius(c.x, c.z, respond ? 26 : 22).filter(mine);
  if (!foes.length) foes = enemiesInRadius(h.x, h.z, 12).filter(mine);
  // 萬界之心正在挨打：離得最近的幾位隊友放下手邊的怪，先回去打「正在打萬界之心的那幾隻」（不然會只顧著跟家門口的大軍纏鬥）。
  // 要幾個人回去看情況：攻擊者越多、萬界之心越殘血，回去的人越多；剩不到四分之一時全員回防。離太遠的有傳送卷軸就直接傳回去
  if (coreThreat && CORE && G.t - (G.coreHitT === undefined ? -9 : G.coreHitT) < 4) {
    const hit = enemiesInRadius(CORE_POS.x, CORE_POS.z, CORE.radius + 5).filter(e => !e.neutral);
    if (hit.length) { const hpK = CORE.hp / CORE.maxHp, need = hpK < 0.25 ? 99 : Math.ceil(hit.length / 2) + (hpK < 0.5 ? 2 : hpK < 0.75 ? 1 : 0), d0 = dist2(h.x, h.z, CORE_POS.x, CORE_POS.z);
      let nearer = 0; for (const o of G.heroes) if (o !== h && o.alive && !o.isPlayer && dist2(o.x, o.z, CORE_POS.x, CORE_POS.z) < d0) nearer++;
      if (nearer < need) { foes = hit; h.coreDef = G.t; if (d0 > 42 * 42 && !h.channel && aiUse(h, 'tp')) return; } } }
  h.assist = false;
  // 支援首領：自己這一路已經沒有敵人（場上、待出生的都沒有），而且首領已經推進到離自己崗位 45 以內，才過去幫忙
  if (!foes.length) { const boss = units.find(u => u.alive && u.boss && !u.neutral);
    if (boss && dist2(boss.x, boss.z, h.guard.x, h.guard.z) < 45 * 45 && !units.some(u => u.alive && u.team === 'enemy' && !u.neutral && !u.boss && u.lane === h.lane) && !G.spawnQ.some(q => q.lane === h.lane)) {
      foes = enemiesInRadius(boss.x, boss.z, 14).filter(e => !e.neutral); h.assist = true; } }
  if (!foes.length) { const far = dist2(h.x, h.z, h.guard.x, h.guard.z) > 9; h.order = far ? { type: 'move', x: h.guard.x, z: h.guard.z } : null; h.anchor = h.guard; if (!far && !h.roam && AI_TOWER.where === 'guard') aiTower(h); return; }
  aiCast(h, foes);
  if (h.action || (h.order && h.order.type === 'cast')) return;
  let best = null, bd = 1e9; for (const e of foes) { const d = dist(h, e); if (d < bd) { bd = d; best = e; } }
  const cur = h.order && h.order.type === 'attack' && h.order.target.alive ? h.order.target : null;
  if (!cur || (cur !== best && bd < dist(h, cur) - 3)) h.order = { type: 'attack', target: best };
}
function aiCast(h, foes) {
  for (const slot of [3, 0, 1, 2, 4]) {
    const sid = slotSkill(h, slot); if (!sid) continue; const sk = SK[sid], L = slotLv(h, slot);
    if (L <= 0 || h.cds[slot] > 0 || h.mp < lvOf(sk.mana, L)) continue;
    const big = foes.some(e => e.boss), need = sk.ult ? (big ? 1 : sk.opener ? 3 : 5) : 2, cnt = r => foes.filter(e => dist(h, e) < r + e.radius).length;
    let at = null;
    switch (sk.ai) {
      case 'aoe': { let bs = 0; for (const e of foes) { if (dist(h, e) > sk.range + 3) continue; let s = e.boss ? 3 : 0; for (const o of foes) if (dist(e, o) < sk.aoe) s++; if (s > bs) { bs = s; at = e; } } if (bs < need + (big ? 2 : 0)) at = null; break; }
      case 'line': { const e = foes.find(e => dist(h, e) < sk.range); if (e && cnt(sk.range) >= 1) at = e; break; }
      case 'self': if (cnt(sk.aoe) >= need) at = h; break;
      case 'self1': if (cnt(sk.aoe) >= 1) at = h; break;
      case 'drain': if (cnt(sk.aoe) >= 2 && h.hp < h.maxHp * 0.7) at = h; break;
      case 'escape': if (h.hp < h.maxHp * 0.4 && cnt(6) >= 1) { const dx = CORE_POS.x - h.x, dz = CORE_POS.z - h.z, l = Math.hypot(dx, dz) || 1; at = { x: h.x + dx / l * (sk.range - 1), z: h.z + dz / l * (sk.range - 1) }; } break;   // 閃現：殘血又被貼身時，往世界樹的方向閃開
      case 'buff': if (cnt(7) >= 2 || (big && cnt(7))) at = h; break;
      case 'shield': if (cnt(9) >= 1 && h.hp < h.maxHp * 0.85) at = h; break;
      case 'summon': if (cnt(14) >= 1) at = h; break;
      case 'heal': { const a = G.heroes.find(a => a.alive && a.hp < a.maxHp * 0.6 && dist(h, a) < sk.range + 4); if (a) at = a; break; }
      case 'lowhp': if (h.hp < h.maxHp * 0.45 && cnt(10) >= 1) at = h; break;
      case 'lowhp60': if (h.hp < h.maxHp * 0.6) at = h; break;
      case 'healany': if (G.heroes.some(a => a.alive && a.hp < a.maxHp * 0.65 && dist(h, a) < 16) || cnt(8) >= 3) at = h; break;
      case 'revive': if (G.heroes.some(a => !a.alive && a.respawnT > 6) || G.heroes.filter(a => a.alive && a.hp < a.maxHp * 0.4 && dist(h, a) < 16).length >= 2) at = h; break;
      case 'tower': if (cnt(16) >= 2 && units.some(u => u.alive && (u.kind === 'tower' || u.turret) && dist(u, h) < 12)) at = h; break;
      case 'snipe': if (foes.some(e => dist(h, e) < 24 && (e.boss || e.hp > 250 + 250 * L))) at = h; break;
      case 'global': if (big || units.filter(u => isFoe(u) && !u.neutral).length >= 14) at = h; break;
      case 'blink': { const e = foes.find(e => { const d = dist(h, e); return d > 4 && d < sk.range; }); if (e && h.hp > h.maxHp * 0.5) at = e; break; }
    }
    if (at && !tryCast(h, slot, at.x, at.z)) return;
  }
}

// ================= 單位更新 =================
// 回城卷軸：傳送成功才扣一張；被暈、被魅惑、被驚嚇或倒下就算打斷，卷軸留著
function tpUse(h) { h.tpCh = null; const i = h.inv.findIndex(v => v && v.id === 'tp'); if (i >= 0 && --h.inv[i].n <= 0) h.inv[i] = null; }
function tpBreak(h) { h.tpCh = null; if (h.isPlayer && h.alive && G.state === 'play') msg(TR('傳送被打斷了（回城卷軸沒有消耗）'), 'sm bad'); }
function heroUpdate(h, dt) {
  const cr = dt * (1 + (h.buffs.length ? buffSum(h, 'cdRate') : 0)); for (let i = 0; i < 5; i++) if (h.cds[i] > 0) h.cds[i] -= cr;
  if (h.channel) { h.channel.t -= dt; h.moving = false; if (Math.random() < dt * 12) fxRing(h.x, h.z, 1.6, 0x7fd0ff, 0.5, 0.2, 1);
    if (h.stunT > 0) { if (h.channel.tp) tpBreak(h); h.channel = null; }
    else if (h.channel.t <= 0) { if (h.channel.tp) tpUse(h); h.channel = null; fxPillar(h.x, h.z, 0x7fd0ff, 1.5, 10, 0.6); h.x = CORE_POS.x + rand(-4, 4); h.z = CORE_POS.z - 13; h.anchor = { x: h.x, z: h.z }; fxPillar(h.x, h.z, 0x7fd0ff, 1.5, 10, 0.6); sfx('blink'); if (h.isPlayer) { CAM.x = h.x; CAM.z = h.z; } }
    return; }
  if (h.action) { if (h.action.update(dt)) { h.action = null; h.anchor = { x: h.x, z: h.z }; } return; }
  if (h.stunT > 0) { h.moving = false; return; }
  if (!h.isPlayer) aiHero(h, dt);
  const o = h.order; h.moving = false;
  if (o) {
    if (o.type === 'move') { h.target = null; if (moveTo(h, o.x, o.z, dt, 0.3)) { h.order = null; h.anchor = { x: h.x, z: h.z }; } return; }
    if (o.type === 'attack') { if (!isFoe(o.target)) { h.order = null; h.anchor = { x: h.x, z: h.z }; } else { h.target = o.target; attackStep(h, dt); return; } }
    else if (o.type === 'amove') { const e = nearestEnemy(h.x, h.z, h.proj ? 12 : 9); if (e) { h.target = e; attackStep(h, dt); return; } if (moveTo(h, o.x, o.z, dt, 0.4)) { h.order = null; h.anchor = { x: h.x, z: h.z }; } return; }
    else if (o.type === 'cast') { const sk = SK[slotSkill(h, o.slot)]; if (dist2(h.x, h.z, o.x, o.z) > sk.range * sk.range) { moveTo(h, o.x, o.z, dt, 0); return; } h.order = null; h.anchor = { x: h.x, z: h.z }; tryCast(h, o.slot, o.x, o.z); return; }
    else if (o.type === 'hold') { if (!isFoe(h.target)) h.target = nearestEnemy(h.x, h.z, h.atkRange + 2.5); if (h.target) attackStep(h, dt); return; }
  }
  // 閒置：自動迎敵
  if (h.target && (!isFoe(h.target) || dist2(h.target.x, h.target.z, h.anchor.x, h.anchor.z) > 15 * 15)) h.target = null;
  if (!h.target && G.t > h.nextScan) { h.nextScan = G.t + 0.25; h.target = nearestEnemy(h.x, h.z, h.proj ? 12 : 9); if (h.target && dist2(h.target.x, h.target.z, h.anchor.x, h.anchor.z) > 15 * 15) h.target = null; }
  if (h.target) attackStep(h, dt); else if (dist2(h.x, h.z, h.anchor.x, h.anchor.z) > 1) moveTo(h, h.anchor.x, h.anchor.z, dt, 0.3);
}
function creepUpdate(u, dt) {
  if (u.stunT > 0) { u.moving = false; return; }
  if (u.neutral) return campCreepUpdate(u, dt);
  if (u.boss) bossAbility(u, dt);
  if (u.tauntT > 0) { u.tauntT -= dt; if (u.tauntBy && u.tauntBy.alive) u.target = u.tauntBy; }
  const t = u.target;
  if (t && (!t.alive || t.untarget || (t.kind !== 'core' && dist(u, t) > u.leash))) u.target = null;
  if (!u.target && G.t > u.nextScan) { u.nextScan = G.t + 0.3 + Math.random() * 0.15; u.target = nearestAlly(u.x, u.z, u.aggro, !u.siege); }
  if (u.target) { attackStep(u, dt); return; }
  if (u.wp < u.path.length) { const p = u.path[u.wp]; if (moveTo(u, p[0] + u.jx, p[1] + u.jz, dt, 1.5)) u.wp++; }
  else if (CORE) u.target = CORE;
}
function bossAbility(u, dt) {
  u.slamT -= dt;
  if (u.slamT <= 0 && nearestAlly(u.x, u.z, 5)) { u.slamT = 7; u.swingT = 0.3;
    for (const a of units) if (a.alive && a.team === 'ally' && a.kind !== 'core' && dist(a, u) < 6.5 + a.radius) { damage(u, a, u.dmg * 1.4, true); stun(a, 0.8); }
    fxRing(u.x, u.z, 6.5, 0xff3060, 0.6); fxBurst(u.x, 0.5, u.z, 0xff3060, 20, 9, 0.3); G.shake = Math.max(G.shake, 0.6); sfx('boom'); }
  if (u.bd.summon) { u.sumT -= dt; if (u.sumT <= 0) { u.sumT = 12; for (let i = 0; i < 4; i++) { const e = spawnEnemy(i % 2 ? 'runner' : 'crawler', u.lane, G.wave); e.x = u.x + rand(-3, 3); e.z = u.z + rand(-3, 3); e.wp = u.wp; e.noCount = true; e.bounty = 0; e.xp *= 0.3; fxPillar(e.x, e.z, 0xa040ff, 0.8, 5, 0.5); } } }
  if (u.bd.nova) { u.novaT -= dt; if (u.novaT <= 0) { u.novaT = 9; const tg = nearestAlly(u.x, u.z, 16); if (tg && tg.kind !== 'core') { const x = tg.x, z = tg.z; fxRing(x, z, 4, 0xff40a0, 1.2, 0.2, 1);
    addFx(new THREE.Group(), 1.2, null, () => { for (const a of units) if (a.alive && a.team === 'ally' && a.kind !== 'core' && dist2(a.x, a.z, x, z) < 16 + a.radius) damage(u, a, u.dmg * 2, true); fxPillar(x, z, 0xff40a0, 4, 10, 0.5); fxBurst(x, 0.5, z, 0xff40a0, 14, 8, 0.3); sfx('boom2'); }); } } }
}
function summonUpdate(u, dt) {
  u.life -= dt; if (u.life <= 0) { kill(u, null); return; }
  if (u.stunT > 0) { u.moving = false; return; }
  const o = u.owner;
  if (u.turret) { if (!isFoe(u.target) || dist(u, u.target) > u.atkRange + u.target.radius + u.radius) u.target = nearestEnemy(u.x, u.z, u.atkRange); if (u.target) attackStep(u, dt); return; }
  // 召喚物找敵人的範圍一定比主人的攻擊範圍遠：主人在遠處普攻時，召喚物也會衝過去打
  const reach = Math.max(u.scan || 11, (o.atkRange || 0) + 5), leash = Math.max(u.leashR || 18, reach + 4);
  if (u.target && (!isFoe(u.target) || dist(u.target, o) > leash)) u.target = null;
  if (!u.target && G.t > u.nextScan) { u.nextScan = G.t + 0.3;
    const ot = o.alive ? (o.order && o.order.type === 'attack' && o.order.target) || o.target : null;   // 優先幫主人打他正在打的目標
    u.target = ot && isFoe(ot) && dist(ot, o) <= leash ? ot : nearestEnemy(u.x, u.z, reach) || nearestEnemy(o.x, o.z, reach);
    if (u.target && dist(u.target, o) > leash) u.target = null; }
  if (u.target) { u.fol = false; attackStep(u, dt); return; }
  // 跟著主人走：離太遠才起步，起步後一路走到主人身邊的定位點；主人還在走就配合他的速度一直走（不會走一步停一步地抖）
  if (!o.alive) { u.fol = false; u.moving = false; return; }
  if (dist(u, o) > 4.5) u.fol = true;
  if (!u.fol) { u.moving = false; return; }
  const tx = o.x + u.offX, tz = o.z + u.offZ, d = Math.hypot(tx - u.x, tz - u.z);
  if (d < 0.3 && !o.moving) { u.fol = false; u.moving = false; return; }
  if (moveTo(u, tx, tz, dt, -0.03) && !o.moving) u.fol = false;
}
function towerUpdate(u, dt) {
  if (u.buildT > 0) { u.buildT -= dt; u.mesh.position.y = -Math.max(0, u.buildT) * 4; return; }
  if (u.hp < u.maxHp) u.hp = Math.min(u.maxHp, u.hp + 4 * u.level * dt);
  if (u.target && (!isFoe(u.target) || dist(u, u.target) > u.range + u.target.radius)) u.target = null;
  if (!u.target && G.t > u.nextScan) { u.nextScan = G.t + 0.2; u.target = nearestEnemy(u.x, u.z, u.range, true); }
  if (u.type === 'arcane' || u.type === 'frost') u.head.rotation.y += dt;
  if (!u.target) return;
  if (u.type === 'arrow') u.head.rotation.y = Math.atan2(u.target.x - u.x, u.target.z - u.z);
  if (u.atkCd > 0) return;
  u.atkCd = getAtkInt(u); const d = u.td, t = u.target, mg = !!d.magic;
  if (u.type === 'thunder') {
    const hit = [t]; let prev = V3(u.x, 5.9, u.z), cur = t, dmg = u.dmg;
    for (let i = 0; i < d.chain + u.level; i++) {
      fxBeam(prev, V3(cur.x, cur.height * 0.5, cur.z), 0xfff27a, 0.22); damage(u, cur, dmg, true); dmg *= 0.85; prev = V3(cur.x, cur.height * 0.5, cur.z);
      let nx = null, bd = 49; for (const e of units) if (isFoe(e) && !hit.includes(e)) { const dd = dist2(e.x, e.z, cur.x, cur.z); if (dd < bd) { bd = dd; nx = e; } }
      if (!nx) break; hit.push(nx); cur = nx;
    }
    sfx('zap'); return;
  }
  spawnProj({ src: u, sy: 5, target: t, speed: u.type === 'arrow' ? 40 : 20, arrow: u.type === 'arrow', color: u.type === 'arrow' ? 0xffe8b0 : u.type === 'arcane' ? 0xc080ff : 0x90e8ff, size: u.type === 'arcane' ? 0.4 : 0.25,
    onHit: e => {
      damage(u, e, u.dmg, mg);
      if (d.splash) { for (const o of enemiesInRadius(e.x, e.z, d.splash)) if (o !== e) damage(u, o, u.dmg * 0.6, mg); fxRing(e.x, e.z, d.splash, 0xc080ff, 0.35); }
      if (d.slow) addBuff(e, { id: 'frost', dur: 2, ms: -(e.boss ? d.slow * 0.5 : d.slow) });
    } });
}
function updateUnit(u, dt) {
  if (u.atkCd > 0) u.atkCd -= dt; if (u.swingT > 0) u.swingT -= dt; if (u.stunT > 0) u.stunT -= dt; if (u.hitT > 0) u.hitT -= dt;
  if (u.hpReg && u.hp < u.maxHp) u.hp = Math.min(u.maxHp, u.hp + u.hpReg * dt);
  if (u.mpReg && u.mp < u.maxMp) u.mp = Math.min(u.maxMp, u.mp + u.mpReg * dt);
  for (let i = u.buffs.length - 1; i >= 0; i--) { const b = u.buffs[i]; b.t += dt; if (b.tick) b.tick(u, dt, b); if (b.spin) b.mesh.rotation.y += dt * b.spin; else if (b.mesh && b.mesh.userData.spinZ) b.mesh.rotation.z += dt * b.mesh.userData.spinZ;
    if (!u.alive) return; if (b.t >= b.dur) { u.buffs.splice(i, 1); endBuff(u, b); if (!u.alive) return; } }
  if (u.kind === 'hero') heroUpdate(u, dt); else if (u.kind === 'creep') creepUpdate(u, dt); else if (u.kind === 'summon') summonUpdate(u, dt); else if (u.kind === 'tower') towerUpdate(u, dt);
}
// 召喚物和怪物互擠時：召喚物在走動就自己讓開（不會把怪物推著走）；站定在打的時候兩邊都不推（見 separation）
const pushWeight = u => u.fixed || u.action ? 1e9 : u.kind === 'hero' || u.boss ? 40 : u.kind === 'summon' ? 0.002 : 1;
const noPush = (a, b) => (a.kind === 'summon' && !a.moving && b.team === 'enemy') || (b.kind === 'summon' && !b.moving && a.team === 'enemy');
// 推擠：原本每一隻跟場上每一隻都比一次（300 隻怪＝每格四萬多次，手機後段大 LAG 的主因）。
// 改成把地圖切成 4×4 的格子，每隻只跟自己和周圍 8 格裡的比；半徑超過 2 的大傢伙（萬界之心、首領…）很少，照舊跟全部比。
// 兩隻要碰到才會推（距離 < 兩者半徑相加 ≤ 4），所以一定落在相鄰的格子裡，推擠結果跟原本一樣。
const SEP = { C: 4, cells: new Map(), used: [], big: [], nb: [1024, 1, 1025, 1023] };
function sepPair(a, b) {
  if (b.ghost || (a.fixed && b.fixed)) return;
  const m = a.radius + b.radius, dx = b.x - a.x, dz = b.z - a.z; if (Math.abs(dx) > m || Math.abs(dz) > m || noPush(a, b)) return;
  const d2 = dx * dx + dz * dz; if (d2 >= m * m) return;
  // 依「份量」分配誰被推開：英雄和首領很重，小怪擠不動他們，只會自己被擠到旁邊
  const wa = pushWeight(a), wb = pushWeight(b), d = Math.sqrt(d2) || 0.01, ov = m - d, nx = dx / d, nz = dz / d;
  const sa = wa >= 1e8 ? 0 : wb >= 1e8 ? 1 : wb / (wa + wb), sb = wb >= 1e8 ? 0 : wa >= 1e8 ? 1 : wa / (wa + wb);
  if (sa) { a.x -= nx * ov * sa; a.z -= nz * ov * sa; } if (sb) { b.x += nx * ov * sb; b.z += nz * ov * sb; }
}
function separation() {
  const n = units.length, C = SEP.C, cells = SEP.cells, big = SEP.big; big.length = 0;
  for (const l of SEP.used) l.length = 0; SEP.used.length = 0;
  for (let i = 0; i < n; i++) { const u = units[i]; if (!u.alive || u.ghost) continue;
    if (u.radius > C / 2) { big.push(u); continue; }
    const k = (Math.floor(u.x / C) + 512) * 1024 + Math.floor(u.z / C) + 512; let l = cells.get(k); if (!l) { l = []; l.k = k; cells.set(k, l); } if (!l.length) SEP.used.push(l); l.push(u); }
  // 每一格：格子裡兩兩比一次，再跟「右、下、右下、左下」四格比（另外四格會由那幾格回頭比到），每一對只比一次
  for (const l of SEP.used) { const L = l.length;
    for (let i = 0; i < L; i++) for (let j = i + 1; j < L; j++) sepPair(l[i], l[j]);
    for (const o of SEP.nb) { const m = cells.get(l.k + o); if (!m || !m.length) continue; for (const a of l) for (const b of m) sepPair(a, b); } }
  for (let i = 0; i < big.length; i++) { const a = big[i];
    for (const b of units) if (b !== a && b.alive && !b.ghost && (b.radius <= C / 2 || big.indexOf(b) > i)) sepPair(a, b); }
  for (const u of units) if (!u.fixed) { u.x = clamp(u.x, -MAP + 2, MAP - 2); u.z = clamp(u.z, -MAP + 2, MAP - 2); }
}
function syncMeshes(dt) {
  for (const u of units) { if (u.fixed) { if (u.anim) u.anim(u, dt); continue; }
    u.mesh.position.x = u.x; u.mesh.position.z = u.z; u.face = lerpAngle(u.face, u.faceT, Math.min(1, dt * 14)); u.mesh.rotation.y = u.face;
    if (u.anim) u.anim(u, dt); }
  for (let i = DYING.length - 1; i >= 0; i--) { const d = DYING[i];
    if (d.char) { if (!d.t) d.char.play(d.char.A.die, true, 1.5, 0.05); d.char.mixer.update(dt); d.t += dt; if (d.t > 1.3) d.mesh.position.y -= dt * 2; if (d.t > 2.1) { scene.remove(d.mesh); d.char.free(); DYING.splice(i, 1); } continue; }
    d.t += dt; d.mesh.position.y -= dt * 2.2; d.mesh.rotation.x += dt * 1.2; if (d.t > 1.1) { scene.remove(d.mesh); DYING.splice(i, 1); } }
}

// ================= 敵人與波次 =================
function spawnEnemy(type, lane, w) {
  const d = ENEMIES[type], path = PATHS[lane], boss = type === 'boss'; let bd = boss ? BOSSES[w] || (w > 30 ? endlessBoss(w) : BOSSES[5]) : null;
  if (type === 'elite') bd = null;
  const hm = (1 + 0.16 * (w - 1) + 0.012 * (w - 1) * (w - 1)) * (1.12 + 0.02 * (w - 1)) * G.diff.hp * (w > 30 ? Math.pow(1.06, w - 30) : 1), dm = (1 + 0.09 * (w - 1)) * G.diff.dmg * (w > 30 ? Math.pow(1.03, w - 30) : 1);   // 無限模式：30 波之後額外加速成長
  const md = enemyModel(type, bd && bd.col), sc = d.scale * (bd && bd.final ? 1.35 : 1); md.root.scale.setScalar(sc);
  const u = makeUnit({ kind: 'creep', team: 'enemy', type, name: bd ? bd.name : d.name, boss, bd, mesh: md.root, char: md.char, anim: md.anim, x: path[0][0] + rand(-2, 2), z: path[0][1] + rand(-2, 2), faceT: 0,
    hp: d.hp * hm * (bd && bd.final ? 1.6 : 1), dmg: d.dmg * dm, armor: d.armor + Math.floor(w / 6), speed: d.speed * (bd && bd.fast ? 1.3 : 1), atkInt: d.atkInt, atkRange: d.range, radius: d.radius * (bd && bd.final ? 1.3 : 1), height: d.height * (bd && bd.final ? 1.35 : 1),
    magicRes: d.magicRes || 0, proj: d.proj || 0, bounty: d.bounty * 1.6 * (1 + 0.06 * w) * G.diff.gold, xp: d.xp * 1.8 * (1 + 0.08 * w), path, lane, wp: 1, jx: rand(-2.2, 2.2), jz: rand(-2.2, 2.2),
    siege: boss, w, elite: type === 'elite', aggro: boss || type === 'elite' ? 9 : type === 'caster' ? 9 : 6.5, leash: 12, slamT: 4, sumT: 8, novaT: 6 });
  u.maxHp = u.hp; return u;
}
// ---------- 無限模式的節奏（要調難度改這幾個數字）----------
const ENDLESS_GAP = 0.7;    // 出怪間隔最後會縮到原本的幾成
const ENDLESS_RAMP = 6;     // 花幾波慢慢加壓到滿：第 31 波的間隔、怪量都還接近第 30 波，之後一波一波往上加（原本是一進無限模式就整個跳上去，隊伍從第 31 波起就清不完）
const ENDLESS_MOBS = 0.75;  // 無限模式第一波的小怪數量是正常的幾成（之後跟著加壓慢慢回到十成）
const ENDLESS_CORE = [2, 0.16];   // 萬界之心在無限模式的血量上限：進無限模式時變成原本的 2 倍，之後每波再加 0.16 倍（原本固定 6000，後期小怪湧到旁邊幾秒就打爆）
const ENDLESS_LEVEL = 60;    // 無限模式的英雄等級上限（一般模式是 LEVEL_CAP＝30）。30 波就封頂的話，之後只有怪在變強
const ENDLESS_TOME = 2000;   // 無限模式屬性書的價格上限
const levelCap = () => (G.endless ? ENDLESS_LEVEL : LEVEL_CAP);
const endlessK = w => Math.min(1, Math.max(0, (w - 30) / ENDLESS_RAMP));
function coreEndless(w) { if (!CORE || !CORE.alive) return; if (!CORE.hp0) CORE.hp0 = 6000; const want = Math.round(CORE.hp0 * (ENDLESS_CORE[0] + ENDLESS_CORE[1] * Math.max(0, w - 31))); if (want > CORE.maxHp) { CORE.hp += want - CORE.maxHp; CORE.maxHp = want; } }
function startWave(w) {
  if (w > 1) saveGame(w);   // 每一波開始前自動存檔
  G.wave = w; const wc = waveComp(w), list = [], mk = G.endless ? ENDLESS_MOBS + (1 - ENDLESS_MOBS) * endlessK(w) : 1;
  if (G.endless) coreEndless(w);
  for (let lane = 0; lane < 3; lane++) { const arr = []; for (const k in wc.c) for (let i = 0, n = Math.max(wc.c[k] ? 1 : 0, Math.round(wc.c[k] * mk)); i < n; i++) arr.push(k);
    arr.sort(() => Math.random() - 0.5).forEach((type, i) => list.push({ t: i * 0.62 + lane * 0.2, lane: wc.boss && G.diff.mirror && mirrorCfg('gather') ? 1 : lane, type })); }   // 冥潭淵鏡的首領波：設定成「集中中路」時三條路的怪全部走中路
  if (wc.boss && G.diff.mirror && mirrorCfg('gather')) list.push({ t: 4, lane: 1, type: 'boss' });
  else if (wc.boss && G.diff.mirror) list.push({ t: 4, lane: 1, type: 'boss' }, { t: 4.6, lane: 0, type: 'boss' }, { t: 5.2, lane: 2, type: 'boss' });   // 冥潭淵鏡：三條路各一位英雄倒影（中路是主首領）
  else if (wc.boss) list.push({ t: 4, lane: 1, type: 'boss' }, { t: 5, lane: 0, type: 'elite' }, { t: 5, lane: 2, type: 'elite' });
  G.spawnQ.push(...list.map(e => ({ t: e.t, lane: e.lane, type: e.type, w })));
  G.waveTimer = w === 30 && !G.endless ? 0 : (w % 5 === 0 ? 50 : 40) * (G.endless ? 1 - (1 - ENDLESS_GAP) * endlessK(w) : 1); G.waveLeft[w] = list.length;
  if (wc.boss) { msg(TR`第 ${w} 波 — 首領「${wc.boss.name}」來襲！`, 'bad'); sfx('boss'); if (typeof bossLine === 'function') bossLine(w, 'in', wc.boss.name); } else { msg(TR`第 ${w} 波來襲`); sfx('wave'); }
}
function updateWaves(dt) {
  // 冥潭淵鏡的首領波（每 5 波；其他難度不適用）：這一波的怪沒有全部打倒之前，下一波不會來——倒數照走，但數到 0 就停住等；清完之後至少留 8 秒喘口氣
  // 無限模式：這一波打完才開始倒數，倒數中都維持 gap 秒（見 endless2.js）
  if (G.endless && typeof endlessHold === 'function' && ENDLESS2.wait) { if (endlessHold()) { G.endlessWait = true; G.waveTimer = ENDLESS2.gap; } else { G.endlessWait = false; G.waveTimer -= dt; if (G.waveTimer <= 0) startWave(G.wave + 1); } }
  else if (G.wave < 30 || G.endless) {
    if (bossWaveHold()) { G.waveTimer = Math.max(0, G.waveTimer - dt); G.bossHold = true; }
    else { if (G.bossHold) { G.bossHold = false; G.waveTimer = Math.max(G.waveTimer, 8); } G.waveTimer -= dt; if (G.waveTimer <= 0) startWave(G.wave + 1); } }
  for (let i = G.spawnQ.length - 1; i >= 0; i--) { const s = G.spawnQ[i]; s.t -= dt; if (s.t <= 0) { const u = spawnEnemy(s.type, s.lane, s.w); if (G.endless && typeof endlessBulk === 'function') endlessBulk(u, s.w); G.spawnQ.splice(i, 1); } }
  if (G.wave >= 30 && !G.endless && !G.spawnQ.length && !anyWaveFoe()) gameOver(true);
}
const mirrorCfg = k => typeof MIRROR_CFG !== 'undefined' && MIRROR_CFG[k];   // 冥潭淵鏡的可調設定（在 mirror.js 最上面）
const bossWaveHold = () => !!(G.diff && G.diff.mirror) && !!mirrorCfg('hold') && G.wave > 0 && G.wave % 5 === 0 && ((G.waveLeft[G.wave] || 0) > 0 || G.spawnQ.some(q => q.w === G.wave));
function callNextWave() { if (G.state !== 'play' || G.wave >= 30) return; if (G.endless) { msg(TR('無限模式不能提前召喚'), 'sm bad'); return; }
  if (bossWaveHold()) { msg(TR('首領波要先把這一波的敵人全部打倒，才能召喚下一波'), 'sm bad'); return; }
  const b = Math.floor(Math.max(0, G.waveTimer)) * 2; G.gold += b; if (b) msg(TR`提前召喚獎勵 +${b} 金幣`, 'sm'); startWave(G.wave + 1); }

// ================= 建塔 =================
function canBuild(x, z) {
  if (Math.abs(x) > MAP - 6 || Math.abs(z) > MAP - 6) return false;
  if (dist2(x, z, CORE_POS.x, CORE_POS.z) < 15 * 15 || pathDist(x, z) < 4.6) return false;
  for (const p of PATHS) if (dist2(x, z, p[0][0], p[0][1]) < 14 * 14) return false;
  for (const t of towers) if (dist2(x, z, t.x, t.z) < 3.9 * 3.9) return false;
  for (const b of BLOCKS) if (dist2(x, z, b.x, b.z) < (b.r + 1.6) * (b.r + 1.6)) return false;
  return true;
}
function towerStats(u) { const d = u.td; u.dmg = d.dmg * TOWER_MULT[u.level - 1]; u.range = d.range + (u.level - 1); const r = u.hp / u.maxHp; u.maxHp = 500 + 400 * u.level; u.hp = u.maxHp * r; u.armor = 4 + u.level; }
function placeTower(type, x, z) {
  const d = TOWERS[type]; if (G.gold < d.cost) { msg(TR('金幣不足'), 'sm bad'); sfx('err'); return false; }
  if (!canBuild(x, z)) { msg(TR('這裡不能建造'), 'sm bad'); sfx('err'); return false; }
  G.gold -= d.cost; const md = towerModel(type);
  const u = makeUnit({ kind: 'tower', team: 'ally', type, td: d, name: d.name, mesh: md.root, head: md.head, x, z, fixed: true, radius: 1.8, height: 6.5, level: 1, atkInt: d.int, invested: d.cost, buildT: 1.2, hp: 1, maxHp: 1 });
  towerStats(u); u.hp = u.maxHp; u.mesh.position.y = -4.8; towers.push(u); sfx('build'); fxRing(x, z, 2.5, 0xffe0a0, 0.6);
  return true;
}
let upCost = u => Math.round(u.td.cost * TOWER_UP[u.level - 1]);   // towertree.js 會換成分歧表的價格
function upgradeTower(u) {
  if (!u || !u.alive || u.level >= 4) return; const c = upCost(u); if (G.gold < c) { msg(TR('金幣不足'), 'sm bad'); sfx('err'); return; }
  G.gold -= c; u.invested += c; u.level++; towerStats(u); u.hp = u.maxHp; towerLevelRings(u); fxPillar(u.x, u.z, 0xffd23e, 2, 9, 0.6); sfx('build');
}
// 出售要按兩次才會真的賣：第一次只是「準備出售」（3 秒內有效），避免手滑把塔賣掉
function sellAsk(u) { if (!u || !u.alive) return false; const now = performance.now(); if (G.sellArm === u && now - (G.sellArmT || 0) < 3000) { G.sellArm = null; sellTower(u); return true; }
  G.sellArm = u; G.sellArmT = now; msg(TR('再按一次「出售」才會賣掉這座塔'), 'sm'); return false; }
const sellArmed = u => G.sellArm === u && performance.now() - (G.sellArmT || 0) < 3000;
function sellTower(u) { if (!u || !u.alive) return; G.gold += Math.round(u.invested * 0.6); u.alive = false; removeBar(u); towers.splice(towers.indexOf(u), 1); scene.remove(u.mesh); G.sel = null; sfx('coin'); }

// ================= 主更新 =================
function update(dt) {
  G.t += dt;
  updateWaves(dt);
  for (const u of units) if (u.alive) { SND.p = u; updateUnit(u, dt); } SND.p = null;
  separation();
  updateProj(dt); updateFx(dt);
  for (const h of G.heroes) {
    if (!h.alive) { h.respawnT -= dt; for (let i = 0; i < 5; i++) if (h.cds[i] > 0) h.cds[i] -= dt;   // 陣亡等復活的期間，技能冷卻照樣倒數
      if (h.respawnT <= 0 && G.state === 'play') respawn(h); }
  }
  updateCamps(dt);
  for (const u of units) if (u.alive && (u.kind === 'hero' || u.kind === 'summon') && dist2(u.x, u.z, CORE_POS.x, CORE_POS.z) < 324) { u.hp = Math.min(u.maxHp, u.hp + u.maxHp * 0.05 * dt); if (u.maxMp) u.mp = Math.min(u.maxMp, u.mp + u.maxMp * 0.05 * dt); }
  units = units.filter(u => u.alive);
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 2.5);
}
// 清空場上所有東西（技能展示與正式開局之間使用）
function resetWorld() {
  for (const u of new Set(units.concat(G.heroes))) { removeBar(u); for (const b of u.buffs || []) if (b.mesh) { u.mesh.remove(b.mesh); disposeObj(b.mesh); } if (u.mesh !== coreMesh) scene.remove(u.mesh); if (u.char) u.char.free(); }
  units = []; towers.length = 0; G.heroes = []; G.player = null; G.sel = null; CORE = null;
  for (const p of PROJ) scene.remove(p.m); PROJ.length = 0;
  for (const f of FX) { scene.remove(f.obj); disposeObj(f.obj); } FX.length = 0;
  for (const d of DYING) { scene.remove(d.mesh); if (d.char) d.char.free(); } DYING.length = 0;
  for (const f of FTS) f.el.remove(); FTS.length = 0;
  for (const c of CAMPS) { c.units = []; c.alive = false; c.timer = 1e9; }
  G.spawnQ = []; G.waveLeft = {}; G.mats = {}; G.kills = 0; G.cleared = 0; G.t = 0; G.shake = 0; G.mode = 'hero'; G.targeting = null; G.buildType = null; G.coreWarn = -9;
}
function startGame(heroKey, diffKey, allies) {
  resetWorld(); resetView();
  G.diff = DIFF[diffKey]; G.diffKey = diffKey; G.endless = false; G.clearedMain = false; G.towerKills = 0; G.won = false; G.state = 'play'; G.gold = 450; G.wave = 0; G.cleared = 0; G.waveTimer = 30;
  scene.add(coreMesh);
  if (!G.decorDone) { upgradeDecor(); G.decorDone = true; }
  CORE = { id: UID++, kind: 'core', team: 'ally', alive: true, name: TR('萬界之心'), x: CORE_POS.x, z: CORE_POS.z, hp: 6000, maxHp: 6000, armor: 6, magicRes: 0.2, radius: 4.2, height: 14, fixed: true, mesh: coreMesh, buffs: [], shield: 0, stunT: 0, atkCd: 0, swingT: 0 };
  units.push(CORE);
  const others = (allies || []).slice(), need = 3 + (G.diff.extra || 0);
  while (others.length < need) { const c = HERO_KEYS.filter(k => k !== heroKey && !others.includes(k)); others.push(c[(Math.random() * c.length) | 0]); }
  G.player = makeHero(heroKey, true, 1.5); G.player.z -= 3; G.player.anchor = { x: G.player.x, z: G.player.z };
  const homes = G.diff.extra === 1 ? [Math.random() < 0.5 ? 0 : 2] : [0, 2];   // 遊走隊友常駐的路：困難隨機左或右路，地獄左右各一
  others.forEach((k, i) => { const home = homes[i - 3], h = makeHero(k, false, i < 3 ? i : home === 0 ? 0.6 : 2.4); if (i >= 3) { h.roam = true; h.roamHome = home; h.z -= 4; h.anchor = { x: h.x, z: h.z }; } });   // 第 4、5 位是遊走隊友
  G.coreHitT = -9; G.coreStage = 0;
  initCamps();
  G.sel = G.player; CAM.x = G.player.x; CAM.z = G.player.z;
  msg(TR('守護萬界之心，撐過 30 波！')); if (G.diff.extra) setTimeout(() => msg(TR`${G.diff.name}難度：多 ${G.diff.extra} 位遊走隊友，常駐${G.diff.extra === 1 ? TR('左路或右路') : TR('左右兩路')}，有機會就去打野`, 'sm'), 3200); setTimeout(() => msg(typeof MOB !== 'undefined' && MOB.on ? TR('點技能鍵上的「＋」學技能 ・ 🏗️ 蓋塔 ・ 上方「商店」買裝備') : TR('B 建塔 ・ G 商店 ・ 先點技能右下角的「＋」學技能'), 'sm'), 1500);
}
function gameOver(win) {
  if (G.state !== 'play') return; G.state = 'over'; G.won = win;
  $('overP').innerHTML = `<h2 style="color:${win ? '#7ffbe0' : '#ff6a5a'}">${win ? TR('守望成功') : TR('萬界之心殞落')}</h2>
   <p>${win ? TR('三十夜過去，世界樹綻放出光之花，破碎的天空開始癒合。<br>兩界的英雄們，辛苦了。') : TR('虛蝕吞沒了最後的世界樹……碎界陷入永夜。')}</p>
   <p>難度：${G.diff.name}　撐到第 ${G.wave} 波　擊殺 ${G.kills}　英雄等級 ${G.player.level}</p>
   <button class="gbtn" onclick="location.reload()" style="font-size:18px;padding:8px 30px">再來一局</button>`;
  $('overM').classList.add('on'); sfx(win ? 'lvl' : 'die');
}
