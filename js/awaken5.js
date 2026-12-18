'use strict';
// ================= 技能覺醒・第二版（其餘招式）：莫緹絲、瑟蓮、墨翎、玄霄 =================

// ---------- 莫緹絲 ----------
// 亡者之地：在指定位置喚起一具骷髏弓箭手（不占骷髏戰士的上限，自己最多 8 隻；血量只有骷髏戰士的一半，持續時間與 W 相同）
function awRaiseArcher(o, x, z) { o = RAW(o); const L = Math.max(1, o.skillLv[1]), h = castProxy(o, SK.c_reap);
  if (units.filter(u => u.alive && u.owner === o && u.skelArcher).length >= 8) return false;
  const md = allySkeletonArcherModel(); makeSummonUnit(h, { name: TR('骷髏弓箭手'), skelArcher: true, mesh: md.root, char: md.char, anim: md.anim, x, z, hp: SV(h, 350 + 200 * L) * 0.5, dmg: SV(h, 20 + 13 * L), armor: 1 + L, atkInt: 1.4, atkRange: 9, proj: 0xb0ffd0, arrow: true, speed: 5.5, radius: 0.6, height: 2.2,
    life: 75 * (awSkill(o) === 'c_reap' ? 1.5 : 1), scan: o.atkRange * 2, leashR: o.atkRange * 2 + 4, offX: rand(-3, 3), offZ: rand(-1, 1) });
  fxPillar(x, z, 0x60ffb0, 0.9, 5, 0.5); return true; }
awReg('c_link', { name: TR('鎖鏈蔓延'), dmg: 1.2, d: g => TR`傷害 +20%；被鎖住的敵人死亡時會爆炸傷害 3.5 範圍，並把鎖鏈傳給 8 範圍內另一隻還沒被鎖的敵人，一路擴散下去。`,
  cast(h, L, x, z) { const list = enemiesInRadius(x, z, 6).sort((a, b) => dist2(a.x, a.z, x, z) - dist2(b.x, b.z, x, z)).slice(0, 4 + L);
    list.forEach((e, i) => { addBuff(e, { id: 'link', dur: 6, link: list, share: 0.25 + 0.07 * L, spread: { h, L } }); damage(h, e, 40 + 30 * L, true, true);
      const o = list[(i + 1) % list.length]; if (o !== e) fxBeam(V3(e.x, 1.2, e.z), V3(o.x, 1.2, o.z), 0x60ffb0, 0.8, 0.06); });
    fxRing(x, z, 6, 0x60ffb0, 0.5); sfx('zap'); } });
const CURSE_ZONES = [];
awReg('c_curse', { name: TR('亡者之地'), d: g => TR`被詛咒的土地會腐蝕敵人，每秒造成 80＋50×技能等級（4 級約 ${Math.round(280 * g)}）傷害，並讓敵人緩速 45%；在這片土地上死亡的敵人，會站起來變成你的骷髏弓箭手（不占骷髏上限，最多 8 隻；血量是一般骷髏的 50%，持續時間與 W 相同）。`,
  cast(h, L, x, z, base) { base(h, L, x, z); const g = awGrow(h), zn = { x, z, o: RAW(h), until: G.t + 6 }; CURSE_ZONES.push(zn); let acc = 0;
    addFx(new THREE.Group(), 6, (f, k, dt) => { acc += dt; if (acc < 0.5) return; acc -= 0.5; for (const e of enemiesInRadius(x, z, 6)) { damage(h, e, (80 + 50 * L) * g * 0.5, true); addBuff(e, { id: 'awcurse', dur: 0.6, ms: -0.45 }); } fxRing(x, z, 6, 0x9050c0, 0.4, 0.12, 0.9); },
      () => { const i = CURSE_ZONES.indexOf(zn); if (i >= 0) CURSE_ZONES.splice(i, 1); }); } });
awReg('c_harvest', { name: TR('靈魂彈'), dmg: 1.15, d: g => TR`傷害 +15%；抽出的靈魂在頭頂匯聚成一顆巨大的靈魂球，3 秒後砸向 18 範圍內的敵人（有首領就優先砸首領，否則砸生命最高的），抽到的靈魂越多威力越大。`,
  cast(h, L, x, z, base) { const u = RAW(h), n = enemiesInRadius(h.x, h.z, 12).length; base(h, L, x, z); if (!n) return;
    const orb = mk(GEO.sph, fxMat(0xb0ffd8, 0.85), 0, 0, 0, 0.4); orb.castShadow = false;
    addFx(orb, 3, (f, k) => { orb.position.set(u.x, 4.6 + Math.sin(k * 20) * 0.15, u.z); orb.scale.setScalar(0.4 + (0.5 + n * 0.12) * k); }, () => { if (!u.alive) return;
      const foes = enemiesInRadius(u.x, u.z, 18), t = foes.find(e => e.boss) || foes.sort((a, b) => b.hp - a.hp)[0]; if (!t) return;
      spawnProj({ src: h, sy: 4.6, target: t, speed: 26, color: 0xb0ffd8, size: Math.min(1.6, 0.6 + n * 0.08), onHit: e => { for (const o of enemiesInRadius(e.x, e.z, 4.5)) damage(h, o, (120 + 80 * L + n * (30 + 15 * L)) * (o === e ? 1 : 0.6), true);
        fxRing(e.x, e.z, 4.5, 0x60ffb0, 0.6); fxPillar(e.x, e.z, 0xb0ffd8, 2.5, 11, 0.6); fxBurst(e.x, 1.2, e.z, 0xb0ffd8, 26, 10, 0.32); G.shake = Math.max(G.shake, 0.7); sfx('boom'); } }); }); } });

// ---------- 瑟蓮 ----------
awReg('p_light', { name: TR('聖光折射'), d: g => TR`聖光會在友方英雄之間彈跳，最多治療 3 人（每跳一次為前一次的 80%），每跳到一個人就灼燒他身邊的敵人。`,
  cast(h, L) { const u = RAW(h), ts = G.heroes.filter(a => a.alive && dist(a, u) < 16).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp).slice(0, 3); if (!ts.length) ts.push(u); let prev = u;
    ts.forEach((t, i) => awLater(0.01 + i * 0.28, () => { if (!t.alive) return; const mul = Math.pow(0.8, i);
      healUnit(t, SV(h, 160 + 110 * L) * mul); fxPillar(t.x, t.z, 0xfff0a0, 1.3, 9, 0.6); if (t !== prev) { if (typeof fxLightArc === 'function') fxLightArc(V3(prev.x, 2, prev.z), V3(t.x, 2, t.z)); else fxBeam(V3(prev.x, 2, prev.z), V3(t.x, 2, t.z), 0xfff0a0, 0.35, 0.09); } prev = t;
      const e = nearestEnemy(t.x, t.z, 8); if (e) { for (const o of enemiesInRadius(e.x, e.z, 4)) damage(h, o, (80 + 60 * L) * mul, true); fxPillar(e.x, e.z, 0xffe060, 1.5, 9, 0.4); fxRing(e.x, e.z, 4, 0xffe060, 0.4); } }));
    sfx('heal'); } });
awReg('p_shield', { name: TR('聖域'), d: g => TR`除了自己無敵，還在原地展開 6.5 範圍的大型防護罩 5 秒：站在裡面的友方英雄受到的傷害 -60%；防護罩結束時聖光爆發，傷害罩內的敵人。`,
  cast(h, L, x, z, base) { base(h, L, x, z); const cx = h.x, cz = h.z, dome = shieldMesh(0xfff0a0); dome.scale.setScalar(6.5); dome.position.set(cx, 0.5, cz);
    addFx(dome, 5, () => { for (const a of G.heroes) if (a.alive && dist2(a.x, a.z, cx, cz) < 42) addBuff(a, { id: 'awdome', dur: 0.3, taken: 0.4 }); },
      () => { for (const e of enemiesInRadius(cx, cz, 6.5)) damage(h, e, 100 + 70 * L, true); fxRing(cx, cz, 6.5, 0xfff0a0, 0.6); fxPillar(cx, cz, 0xffffff, 3, 12, 0.5); fxBurst(cx, 1, cz, 0xfff0a0, 24, 10, 0.3); sfx('boom2'); });
    fxRing(cx, cz, 6.5, 0xfff0a0, 0.6); } });
awReg('p_revive', { name: TR('天使之翼'), d: g => TR`被復活或治療的英雄長出光翼 8 秒：攻擊速度 +${awPct(0.3 * g)}、移動速度 +25%，期間如果陣亡會立刻原地再復活一次（50% 生命）。另外，只要瑟蓮活著，所有隊友的復活時間 -30%。`,
  cast(h, L, x, z, base) { const u = RAW(h), g = awGrow(h), dead = G.heroes.filter(a => !a.alive); base(h, L, x, z);
    for (const a of G.heroes) if (a.alive && (dead.includes(a) || dist(a, u) < 16)) { const m = auraMesh(0xfff0a0, 0.9); m.rotation.x = -Math.PI / 2; m.position.y = 0.16; m.scale.setScalar(3.4);
      addBuff(a, { id: 'awwings', dur: 8, ias: 0.3 * g, ms: 0.25, mesh: m, wings: true }); fxPillar(a.x, a.z, 0xffffff, 1.2, 10, 0.8); } } });

// ---------- 墨翎 ----------
awReg('e_over', { name: TR('連鎖超載'), d: g => TR`12 範圍內的防禦塔與弩臺超載時，每次攻擊還會連鎖電擊目標附近 2 個敵人（60% 傷害）；超載結束時每座各發射一枚飛彈。範圍外的所有防禦塔也能獲得原本的攻速加成。`,
  cast(h, L) { const u0 = RAW(h);
    for (const u of units) if (u.alive && (u.kind === 'tower' || u.turret)) { const near = dist(u, u0) < 12;
      if (!near) { addBuff(u, { id: 'over', dur: 8, ias: 0.5 + 0.2 * L }); continue; }
      addBuff(u, { id: 'over', dur: 8, ias: 0.5 + 0.2 * L, chain: 2, end(v) { if (!v.alive) return; const t = nearestEnemy(v.x, v.z, 18, true); if (!t) return;
        spawnProj({ src: v, sy: v.height || 3, target: t, speed: 22, color: 0xff7030, size: 0.45, arc: true, onHit: e => { for (const o of enemiesInRadius(e.x, e.z, 3)) damage(h, o, 120 + 60 * L, true); fxRing(e.x, e.z, 3, 0xff7030, 0.4); fxBurst(e.x, 0.8, e.z, 0xff9030, 12, 7, 0.28); sfx('boom2'); } }); } });
      fxPillar(u.x, u.z, 0xffb060, 1.6, (u.height || 2) + 2, 0.7); }
    addBuff(h, { id: 'overSelf', dur: 8, ias: 0.2 }); fxRing(h.x, h.z, 12, 0xffb060, 0.7); sfx('zap'); } });
awReg('e_mine', { name: TR('蜘蛛雷'), dmg: 1.15, d: g => TR`傷害 +15%；地雷長出腳，會主動爬向 9 範圍內的敵人再引爆，爆炸後留下燃燒的地面 3 秒。`,
  cast(h, L, x, z) { for (let i = 0; i < 3; i++) { const an = i * 2.094 + rand(0, 1), g = new THREE.Group(); let mx = x + Math.cos(an) * 1.8, mz = z + Math.sin(an) * 1.8, done = false, acc = 0, ph = rand(0, 6);
      g.add(mk(GEO.cyl8, M(0x3a3a40), 0, 0.32, 0, 0.45, 0.24, 0.45), mk(GEO.sph, M(0xff3020, 0xff2010), 0, 0.5, 0, 0.12)); const legs = [];
      for (let j = 0; j < 6; j++) { const a = j / 6 * 6.28, l = mk(GEO.box, M(0x2a2a30), Math.cos(a) * 0.45, 0.16, Math.sin(a) * 0.45, 0.06, 0.34, 0.06); l.rotation.z = Math.cos(a) * 0.6; l.rotation.x = -Math.sin(a) * 0.6; g.add(l); legs.push(l); }
      g.traverse(o => { if (o.isMesh) o.castShadow = false; }); g.position.set(mx, 0, mz);
      addFx(g, 40, (f, k, dt) => { if (done) return; acc += dt; const t = nearestEnemy(mx, mz, 9);
        if (t) { const dx = t.x - mx, dz = t.z - mz, d = Math.hypot(dx, dz) || 1; if (d > 1.2) { mx += dx / d * 4.2 * dt; mz += dz / d * 4.2 * dt; g.position.set(mx, 0, mz); g.rotation.y = Math.atan2(dx, dz); ph += dt * 18; legs.forEach((l, j) => l.position.y = 0.16 + Math.max(0, Math.sin(ph + j * 1.05)) * 0.1); } }
        if (acc < 0.1) return; acc = 0; if (!enemiesInRadius(mx, mz, 1.5).length) return; done = true; f.t = f.dur;
        for (const e of enemiesInRadius(mx, mz, 3)) damage(h, e, 90 + 60 * L, true); fxRing(mx, mz, 3, 0xff7020, 0.4); fxBurst(mx, 0.5, mz, 0xff9030, 12, 7, 0.28); G.shake = Math.max(G.shake, 0.25); sfx('boom2');
        const fx = mx, fz = mz; awZone(fx, fz, 3, 3, 0xff7020, () => { for (const e of enemiesInRadius(fx, fz, 3)) damage(h, e, (28 + 14 * L) * 0.5, true); fxBurst(fx + rand(-2, 2), 0.3, fz + rand(-2, 2), 0xff7a20, 3, 3, 0.25, 0.5); }); }); }
    sfx('build'); } });
awReg('e_mech', { name: TR('飛彈艙'), dmg: 1.15, d: g => TR`護盾量 +15%；啟動時落地震波（7 範圍傷害並暈眩 1.2 秒）；機甲期間肩上的飛彈艙每 2 秒自動齊射 4 枚追蹤飛彈，各自鎖定 14 範圍內的敵人。`,
  cast(h, L, x, z, base) { base(h, L, x, z); const u = RAW(h); if (u.mech) u.mech.pods.visible = true;
    for (const e of enemiesInRadius(h.x, h.z, 7)) { damage(h, e, 180 + 100 * L, true); stun(e, 1.2); } fxRing(h.x, h.z, 7, 0xffb060, 0.5); fxBurst(h.x, 0.6, h.z, 0xffb060, 20, 10, 0.3); G.shake = Math.max(G.shake, 0.6);
    let cd = 1;
    addBuff(h, { id: 'awpods', dur: 16 + 2 * L, tick(v, dt) { cd -= dt; if (cd > 0) return; cd = 2; const foes = enemiesInRadius(v.x, v.z, 14); if (!foes.length) return;
      for (let i = 0; i < 4; i++) { const t = foes[(Math.random() * foes.length) | 0]; spawnProj({ src: h, sx: v.x + (i % 2 ? 0.7 : -0.7), sz: v.z, sy: 3.2, target: t, speed: 18, color: 0xff7030, size: 0.3, delay: i * 0.1, arc: true, onHit: e => { for (const o of enemiesInRadius(e.x, e.z, 2.2)) damage(h, o, 45 + 28 * L, true); fxRing(e.x, e.z, 2.2, 0xff7030, 0.3); fxBurst(e.x, 0.8, e.z, 0xff9030, 8, 6, 0.25); } }); }
      sfx('shoot'); } }); } });

// ---------- 玄霄 ----------
awReg('t_chain', { name: TR('雷樹'), d: g => TR`閃電每打到一個敵人就分叉成兩道，像樹枝一樣擴散三層（每層傷害為上一層的 85%）；裝備專屬武器時多分叉一層。`,
  cast(h, L) { const first = nearestEnemy(h.x, h.z, 15); if (!first) return; const hit = new Set([first]), layers = 3 + (h.flags.chain ? 1 : 0);
    const zap = (from, e, mul, depth) => { fxBeam(from, V3(e.x, e.height * 0.5, e.z), 0xfff27a, 0.32, 0.1); damage(h, e, (80 + 50 * L) * mul, true); fxBurst(e.x, 1, e.z, 0xfff27a, 3, 4);
      if (depth >= layers) return; const p = V3(e.x, e.height * 0.5, e.z), nx = units.filter(o => isFoe(o) && !hit.has(o) && dist2(o.x, o.z, e.x, e.z) < 64).sort((a, b) => dist(a, e) - dist(b, e)).slice(0, 2);
      for (const o of nx) hit.add(o); nx.forEach(o => awLater(0.09, () => { if (o.alive) zap(p, o, mul * 0.85, depth + 1); })); };
    zap(V3(h.x, 1.6, h.z), first, 1, 0); sfx('zap'); } });
awReg('t_bind', { name: TR('雷鎖'), d: g => TR`被定住的敵人之間會連出雷電鎖鏈，持續到定身結束；其他敵人碰到鎖鏈會受到傷害並被麻痺 0.6 秒。`,
  cast(h, L, x, z, base) { const list = enemiesInRadius(x, z, 6).sort((a, b) => b.hp - a.hp).slice(0, 2 + L); base(h, L, x, z); if (list.length < 2) return;
    const dur = 1.5 + 0.4 * L; let acc = 0.3; const zapped = new Map();
    awLater(0.5, () => addFx(new THREE.Group(), dur, (f, k, dt) => { acc += dt; if (acc < 0.4) return; acc = 0; const live = list.filter(e => e.alive);
      for (let i = 0; i < live.length - 1; i++) { const a = live[i], b = live[i + 1]; fxBeam(V3(a.x, 1.3, a.z), V3(b.x, 1.3, b.z), 0xfff27a, 0.4, 0.08);
        for (const e of units) if (isFoe(e) && !list.includes(e) && segDist(e.x, e.z, a.x, a.z, b.x, b.z) < 1.3 + e.radius && (zapped.get(e) || 0) < G.t) { zapped.set(e, G.t + 1); damage(h, e, 50 + 30 * L, true); stun(e, 0.6); fxBurst(e.x, 1, e.z, 0xfff27a, 5, 5); } }
      for (const e of live) damage(h, e, (30 + 15 * L) * 0.4, true); })); } });
awReg('t_haste', { name: TR('雷行'), d: g => TR`神行期間，友方英雄移動時身後會留下雷電殘跡 2.5 秒，踩到的敵人每秒受到傷害並被麻痺。`,
  cast(h, L, x, z, base) { base(h, L, x, z); const hs = G.heroes.filter(a => a.alive && dist(a, RAW(h)) < 12), pts = []; let acc = 0, tick = 0;
    addFx(new THREE.Group(), 8.5, (f, k, dt) => { acc += dt; tick += dt; const now = k * 8.5;
      if (acc >= 0.2) { acc = 0; if (now < 6) for (const a of hs) if (a.alive) { const last = a._awTrail; if (!last || dist2(a.x, a.z, last.x, last.z) > 0.8) { a._awTrail = { x: a.x, z: a.z }; pts.push({ x: a.x, z: a.z, t: now }); } }
        while (pts.length && now - pts[0].t > 2.5) pts.shift(); for (const p of pts) if (Math.random() < 0.5) fxBurst(p.x, 0.3, p.z, 0xfff27a, 1, 2.5, 0.18, 0.35); }
      if (tick >= 0.5) { tick = 0; const hit = new Set(); for (const p of pts) for (const e of enemiesInRadius(p.x, p.z, 1.6)) if (!hit.has(e)) { hit.add(e); damage(h, e, (40 + 22 * L) * 0.5, true); stun(e, 0.3); } } }); } });

// ---------- 掛在全域流程上的部分 ----------
const _killAw5 = kill; kill = function (u, src) {
  if (!u.alive) return _killAw5(u, src);
  const x = u.x, z = u.z, isE = u.team === 'enemy' && !u.neutral, lk = isE ? u.buffs.find(b => b.id === 'link' && b.spread) : null, wings = u.kind === 'hero' && u.buffs.some(b => b.wings);
  _killAw5(u, src);
  if (lk) { const { h, L } = lk.spread; fxRing(x, z, 3.5, 0x60ffb0, 0.45); fxBurst(x, 1, z, 0x60ffb0, 12, 7, 0.25); for (const e of enemiesInRadius(x, z, 3.5)) damage(h, e, 60 + 40 * L, true, true);
    const nx = enemiesInRadius(x, z, 8).filter(e => !lk.link.includes(e) && !e.buffs.some(b => b.id === 'link')).sort((a, b) => dist2(a.x, a.z, x, z) - dist2(b.x, b.z, x, z))[0];
    if (nx) { lk.link.push(nx); addBuff(nx, { id: 'link', dur: 6, link: lk.link, share: lk.share, spread: lk.spread }); fxBeam(V3(x, 1.2, z), V3(nx.x, 1.2, nx.z), 0x60ffb0, 0.6, 0.07); } }
  if (isE) for (const zn of CURSE_ZONES) if (zn.until > G.t && dist2(x, z, zn.x, zn.z) < 36 && zn.o.alive) { awRaiseArcher(zn.o, x, z); break; }
  if (u.kind === 'hero') {
    if (wings) awLater(0.15, () => { if (u.alive) return; respawn(u, x, z); u.hp = u.maxHp * 0.5; fxPillar(x, z, 0xffffff, 2, 14, 1); fxRing(x, z, 4, 0xfff0a0, 0.7); msg(TR`${u.def.name.split('·')[1]} 在光翼中重生！`, 'sm'); });
    else if (G.heroes.some(p => p !== u && p.alive && awOn(p, 'p_revive'))) u.respawnT *= 0.7;
  }
};
// 連鎖超載：弩臺與防禦塔攻擊時電擊附近的敵人
function awOverChain(u, t) { const b = u.buffs.find(q => q.id === 'over' && q.chain); if (!b || !t) return;
  const nx = enemiesInRadius(t.x, t.z, 6).filter(e => e !== t).sort((p, q) => dist(p, t) - dist(q, t)).slice(0, b.chain);
  for (const e of nx) { fxBeam(V3(t.x, 1.2, t.z), V3(e.x, 1.2, e.z), 0x7fd8ff, 0.2, 0.06); damage(u, e, u.dmg * 0.6, true); } }
const _attackHitAw5 = attackHit; attackHit = function (u, t) { _attackHitAw5(u, t); if (u.turret && u.buffs.length) awOverChain(u, t); };
const _towerUpdateAw5 = towerUpdate; towerUpdate = function (u, dt) { const cd = u.atkCd, t = u.target; _towerUpdateAw5(u, dt); if (u.atkCd > cd && u.buffs.length) awOverChain(u, u.target || t); };
const _resetAw5 = resetWorld; resetWorld = function () { CURSE_ZONES.length = 0; for (const u of units.concat(G.heroes || [])) if (u && u.mech) { scene.remove(u.mech.root); u.mech = null; } _resetAw5(); };
