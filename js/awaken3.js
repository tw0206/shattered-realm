'use strict';
// ================= 技能覺醒・第二版（其餘招式）：艾德溫、凌雲、希芙拉、白綾 =================
// 共用小工具
// 地面上持續一段時間的區域：每 0.5 秒呼叫一次 fn
function awZone(x, z, r, dur, color, fn, spin = 0.6) { const m = auraMesh(color, 0.9); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.17, z); m.scale.setScalar(r * 1.085); let acc = 0;
  addFx(m, dur, (f, k, dt) => { m.rotation.z += dt * spin; acc += dt; if (acc < 0.5) return; acc -= 0.5; fn(k); }); return m; }
// 一把會飛的劍：從 (x0,z0) 往 ang 方向飛 len，貫穿路徑上的敵人（每隻一次）
function awFlySword(x0, z0, ang, len, speed, color, onHit, onEnd) { const s = energySword(color, 1.7), nx = Math.sin(ang), nz = Math.cos(ang), hit = new Set(); s.rotation.y = ang; s.position.set(x0, 1.3, z0);
  addFx(s, len / speed, (f, k) => { const x = x0 + nx * len * k, z = z0 + nz * len * k; s.position.set(x, 1.3, z); for (const e of enemiesInRadius(x, z, 1.5)) if (!hit.has(e)) { hit.add(e); onHit(e); } }, onEnd); }
// 追蹤飛劍：飛向目標，命中後再找附近另一個沒打過的敵人，最多 n 個目標
function awHomeSword(x0, z0, tgt, n, color, onHit, delay = 0) { const s = energySword(color, 1.7), hit = new Set(); let x = x0, z = z0, t = tgt, wait = delay; s.position.set(x, 1.3, z); s.visible = !delay;
  const pick = () => units.filter(e => isFoe(e) && !hit.has(e) && dist2(e.x, e.z, x, z) < 144).sort((p, q) => dist2(p.x, p.z, x, z) - dist2(q.x, q.z, x, z))[0] || null;
  addFx(s, 4, (f, k, dt) => { if (wait > 0) { wait -= dt; if (wait <= 0) s.visible = true; return; }
    if (!t || !t.alive) { t = pick(); if (!t) { f.t = f.dur; return; } }
    const dx = t.x - x, dz = t.z - z, d = Math.hypot(dx, dz) || 1, st = 30 * dt; s.rotation.y = Math.atan2(dx, dz);
    if (d <= st + 0.6) { hit.add(t); onHit(t); if (hit.size >= n) { f.t = f.dur; return; } t = pick(); if (!t) f.t = f.dur; return; }
    x += dx / d * st; z += dz / d * st; s.position.set(x, 1.3, z); }); }
const awPush = (e, x, z, d) => { if (e.boss || !e.alive) return; const dx = e.x - x, dz = e.z - z, l = Math.hypot(dx, dz) || 1; knockback(e, dx / l, dz / l, d); };

// ---------- 艾德溫 ----------
awReg('k_charge', { name: TR('烈焰衝鋒'), dmg: 1.2, d: g => TR`傷害 +20%；衝過的路徑留下一道火牆 5 秒，碰到的敵人每秒灼燒並緩速 30%；衝到盡頭時震波把 4 範圍內的敵人掀飛並暈眩。`,
  cast(h, L, x, z, base) { const a = dirTo(h, x, z, 13), sx = h.x, sz = h.z, ex = sx + a.nx * a.d, ez = sz + a.nz * a.d, dur = a.d / 30 + 0.05; base(h, L, x, z);
    awLater(dur + 0.02, () => { for (const e of enemiesInRadius(ex, ez, 4)) { damage(h, e, 60 + 40 * L, true); stun(e, 0.9); awPush(e, ex, ez, 4); } fxRing(ex, ez, 4, 0xff8030, 0.5); fxBurst(ex, 0.6, ez, 0xff7a20, 18, 9, 0.3); G.shake = Math.max(G.shake, 0.5); sfx('boom2');
      let acc = 0; addFx(new THREE.Group(), 5, (f, k, dt) => { acc += dt; if (acc < 0.25) return; acc -= 0.25;
        for (let i = 0; i <= 5; i++) { const p = i / 5; fxBurst(sx + (ex - sx) * p + rand(-0.5, 0.5), 0.3, sz + (ez - sz) * p + rand(-0.5, 0.5), 0xff7a20, 2, 3, 0.3, 0.6); }
        for (const e of units) if (isFoe(e) && segDist(e.x, e.z, sx, sz, ex, ez) < 1.7 + e.radius) { damage(h, e, (40 + 25 * L) * 0.25, true); addBuff(e, { id: 'awslow', dur: 0.6, ms: -0.3 }); } }); }); } });
awReg('k_flame', { name: TR('煉獄擴散'), dmg: 1.2, d: g => TR`傷害 +20%；光環每秒向外擴大（4.5 → 8.5 範圍），結束時整圈引爆，再造成一次大傷害。`,
  cast(h, L) { const ring = auraMesh(0xff6a1a, 0.85); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.2; ring.scale.setScalar(4.5); let acc = 0, R = 4.5;
    addBuff(h, { id: 'flame', dur: 6, mesh: ring,
      tick(u, dt, b) { R = 4.5 + 4 * Math.min(1, b.t / 5.5); ring.scale.setScalar(R); acc += dt;
        if (Math.random() < dt * 20) { const a = rand(0, 6.28), r = rand(1, R); fxBurst(u.x + Math.cos(a) * r, 0.3, u.z + Math.sin(a) * r, 0xff7a20, 2, 2.5, 0.28, 0.5); }
        if (acc >= 0.5) { acc -= 0.5; for (const e of enemiesInRadius(u.x, u.z, R)) damage(h, e, (22 + 16 * L) * 0.5, true); } },
      end(u) { if (!u.alive) return; for (const e of enemiesInRadius(u.x, u.z, 8.5)) damage(h, e, 70 + 50 * L, true); fxRing(u.x, u.z, 8.5, 0xff5a10, 0.6); fxRing(u.x, u.z, 5, 0xffffff, 0.4); fxBurst(u.x, 0.6, u.z, 0xff7a20, 30, 11, 0.3, 0.8); G.shake = Math.max(G.shake, 0.5); sfx('boom'); } });
    sfx('fire'); } });
awReg('k_iron', { name: TR('荊棘壁壘'), d: g => TR`嘲諷期間，近身攻擊他的敵人會被反彈 ${awPct(0.4 * g)} 攻擊力的傷害；效果結束時把 7 範圍內的敵人震退並暈眩 1.2 秒。`,
  cast(h, L, x, z, base) { base(h, L, x, z); const g = awGrow(h);
    addBuff(h, { id: 'awthorn', dur: 5, start(u) { u.awThorn = 0.4 * g; }, end(u) { u.awThorn = 0; if (!u.alive) return;
      for (const e of enemiesInRadius(u.x, u.z, 7)) { damage(h, e, 50 + 30 * L, true); stun(e, 1.2); awPush(e, u.x, u.z, 4.5); } fxRing(u.x, u.z, 7, 0xffd54a, 0.6); fxBurst(u.x, 0.8, u.z, 0xffd54a, 20, 10, 0.3); G.shake = Math.max(G.shake, 0.4); sfx('boom2'); } }); } });

// ---------- 凌雲 ----------
awReg('s_blink', { name: TR('影分身'), d: g => TR`瞬移時在原地留下一個殘影 4 秒，會自動攻擊附近的敵人（${awPct(0.5 * g)} 攻擊力），消失時爆炸傷害 3.5 範圍。`,
  cast(h, L, x, z, base) { const o = RAW(h), ox = h.x, oz = h.z, g = awGrow(h); base(h, L, x, z);
    const md = heroModel('sword'); md.root.scale.setScalar(1.12); md.model.traverse(q => { if (q.isMesh) q.castShadow = false; });
    const u = makeUnit({ kind: 'summon', team: 'ally', owner: o, name: TR('殘影'), shadowClone: L, mesh: md.root, char: md, parts: md, anim: animChar, x: ox, z: oz, hp: o.maxHp * 0.5, maxHp: o.maxHp * 0.5, dmg: getDmg(o) * 0.5 * g, armor: getArmor(o),
      atkInt: getAtkInt(o), atkRange: 1.8, speed: 6.5, radius: 0.7, height: 2.9, life: 4, offX: 0, offZ: 0, scan: 9, leashR: 30 });
    fxPillar(ox, oz, 0x9fe8ff, 0.8, 5, 0.4); u.cloneCaster = h; } });
awReg('s_orbit', { name: TR('六劍飛射'), dmg: 1.2, d: g => TR`傷害 +20%；飛劍從 3 把變 6 把，每秒自動射出一把飛向 10 範圍內的敵人再飛回來，飛行途中碰到的敵人都會受傷。`,
  cast(h, L) { const g = new THREE.Group(), u0 = RAW(h);
    for (let i = 0; i < 6; i++) { const a = i * 1.047, s = energySword(0x7fdcff, 1.5); s.position.set(Math.cos(a) * 2.7, 1.3, Math.sin(a) * 2.7); s.rotation.y = Math.PI - a; g.add(s); }
    let acc = 0, shot = 0.4;
    addBuff(h, { id: 'orbit', dur: 8, ias: 0.2 + 0.05 * L, mesh: g, spin: 7, tick(u, dt) { acc += dt; shot -= dt;
      if (acc >= 0.5) { acc -= 0.5; for (const e of enemiesInRadius(u.x, u.z, 3.5)) { damage(h, e, 20 + 14 * L, true); fxBurst(e.x, 1, e.z, 0x9fe8ff, 2, 3); } }
      if (shot <= 0) { shot = 1; const t = nearestEnemy(u.x, u.z, 10); if (!t) return; const ang = Math.atan2(t.x - u.x, t.z - u.z), len = Math.max(4, dist(u, t) + 2), hitFn = e => { damage(h, e, 35 + 22 * L, true); fxBurst(e.x, 1, e.z, 0xbff4ff, 4, 4); };
        awFlySword(u.x, u.z, ang, len, 30, 0xbff4ff, hitFn, () => { const ex = u.x + Math.sin(ang) * len, ez = u.z + Math.cos(ang) * len, back = Math.atan2(u0.x - ex, u0.z - ez); awFlySword(ex, ez, back, Math.max(2, Math.hypot(u0.x - ex, u0.z - ez)), 34, 0xbff4ff, hitFn); }); sfx('slash'); } } });
    sfx('buff'); } });
awReg('s_ult', { name: TR('劍陣降臨'), dmg: 1.15, d: g => TR`傷害 +15%；斬擊結束後萬劍從天而降，在原地形成 6 範圍的劍陣 5 秒，裡面的敵人每秒受傷並緩速 40%；劍陣結束時 12 把劍自動追擊 16 範圍內的敵人，每把劍會連續追擊 2 個不同的目標。`,
  cast(h, L, x, z, base) { const u = RAW(h), ox = h.x, oz = h.z; base(h, L, x, z); const act = u.action;
    addFx(new THREE.Group(), 12, (f) => { if (u.action === act && u.alive) return; f.t = f.dur; }, () => { if (!u.alive) return;
      const grp = new THREE.Group(), swords = []; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832, s = energySword(0x9fe8ff, 2.2); s.rotation.x = Math.PI / 2; s.userData.y0 = 9 + i * 0.6; s.position.set(ox + Math.cos(a) * 5, s.userData.y0, oz + Math.sin(a) * 5); grp.add(s); swords.push(s); }
      let landed = false;
      addFx(grp, 5.4, (f, k) => { const p = Math.min(1, k * 5.4 / 0.5); for (const s of swords) s.position.y = 1.2 + (s.userData.y0 - 1.2) * (1 - p) * (1 - p); if (p >= 1 && !landed) { landed = true; fxRing(ox, oz, 6, 0x9fe8ff, 0.6); G.shake = Math.max(G.shake, 0.5); sfx('boom2'); } },
        () => { const foes = enemiesInRadius(ox, oz, 16).sort((p, q) => dist2(p.x, p.z, ox, oz) - dist2(q.x, q.z, ox, oz)); swords.forEach((s, i) => awHomeSword(s.position.x, s.position.z, foes.length ? foes[i % foes.length] : null, 2, 0xbff4ff, e => { damage(h, e, 80 + 60 * L, true); fxBurst(e.x, 1, e.z, 0xbff4ff, 6, 5); fxSlash(e.x, e.z, rand(0, 6), 0xbff4ff, 1.6); }, i * 0.04)); sfx('slash'); });
      awZone(ox, oz, 6, 5.4, 0x7fdcff, () => { for (const e of enemiesInRadius(ox, oz, 6)) { damage(h, e, (50 + 40 * L) * 0.5, true); addBuff(e, { id: 'awslow', dur: 0.7, ms: -0.4 }); } }); }); } });

// ---------- 希芙拉 ----------
awReg('m_star', { name: TR('星塵四散'), d: g => TR`爆炸後分裂成 4 顆小星彈向四周飛散，各自在 5 距離外再爆炸一次（2.8 範圍、60% 傷害）。`,
  cast(h, L, x, z) { shootPoint(h, x, z, 24, 0xc9a0ff, 0.5, () => {
      for (const e of enemiesInRadius(x, z, 3.5)) damage(h, e, 90 + 55 * L, true); fxRing(x, z, 3.5, 0xc9a0ff, 0.5); fxBurst(x, 0.8, z, 0xe0c0ff, 14, 7); sfx('boom2');
      const a0 = rand(0, 1.57); for (let i = 0; i < 4; i++) { const a = a0 + i * 1.5708, px = x + Math.cos(a) * 5, pz = z + Math.sin(a) * 5;
        spawnProj({ src: h, sx: x, sz: z, sy: 1, px, pz, speed: 14, color: 0xe0c0ff, size: 0.32, onArrive: () => { for (const e of enemiesInRadius(px, pz, 2.8)) damage(h, e, (90 + 55 * L) * 0.6, true); fxRing(px, pz, 2.8, 0xc9a0ff, 0.4); fxBurst(px, 0.6, pz, 0xe0c0ff, 8, 5); } }); } }); sfx('shoot'); } });
awReg('m_grav', { name: TR('黑洞'), dmg: 1.4, d: g => TR`傷害 +40%、範圍 5 → 7、吸力加倍，被吸到中心的敵人完全無法行動；結束時坍縮爆炸，對 7 範圍造成大傷害並暈眩 1 秒。`,
  cast(h, L, x, z) { const disk = new THREE.Mesh(DISC_GEO, fxMat(0x5a1cd0, 0.6, SWIRL_TEX)); disk.rotation.x = -Math.PI / 2; disk.position.set(x, 0.18, z); disk.scale.setScalar(7); let acc = 0;
    addFx(disk, 4, (f, k, dt) => { disk.rotation.z += dt * 7; acc += dt; const list = enemiesInRadius(x, z, 7);
      for (const e of list) { const dx = x - e.x, dz = z - e.z, d = Math.hypot(dx, dz); if (!e.boss && d > 0.5) { e.x += dx / d * 6 * dt; e.z += dz / d * 6 * dt; } if (d < 2) stun(e, 0.25); addBuff(e, { id: 'slow', dur: 0.3, ms: -0.5 }); }
      if (acc >= 0.5) { acc -= 0.5; for (const e of list) damage(h, e, (12 + 10 * L) * 0.5, true); } },
      () => { for (const e of enemiesInRadius(x, z, 7)) { damage(h, e, 110 + 70 * L, true); stun(e, 1); } fxRing(x, z, 7, 0xb080ff, 0.6); fxRing(x, z, 3, 0xffffff, 0.4); fxPillar(x, z, 0x9a5cff, 3, 12, 0.6); fxBurst(x, 1, z, 0xb080ff, 30, 12, 0.35, 0.9); G.shake = Math.max(G.shake, 0.7); sfx('boom'); });
    fxRing(x, z, 7, 0x9a5cff, 0.6, 0.2, 1); sfx('buff'); } });
awReg('m_shield', { name: TR('星辰鏡盾'), dmg: 1.2, d: g => TR`護盾量 +20%；護盾存在時，每次被敵人打到都會自動向對方射出一顆星彈反擊；護盾被打破的瞬間爆炸，傷害並震退 5 範圍內的敵人。`,
  cast(h, L, x, z, base) { base(h, L, x, z); const u = RAW(h);
    addBuff(h, { id: 'awmirror', dur: 8, start(v) { v.awMirror = { h, L, cd: 0 }; }, tick(v, dt, b) { v.awMirror.cd -= dt; if (v.shield <= 0 && b.t > 0.2) { b.broke = true; b.t = b.dur; } },
      end(v, b) { v.awMirror = null; if (!b.broke || !v.alive) return; for (const e of enemiesInRadius(v.x, v.z, 5)) { damage(h, e, 90 + 60 * L, true); awPush(e, v.x, v.z, 4.5); } fxRing(v.x, v.z, 5, 0x66ccff, 0.5); fxBurst(v.x, 1.2, v.z, 0x9fe0ff, 22, 9, 0.3); sfx('boom2'); } }); } });

// ---------- 白綾 ----------
awReg('f_fire', { name: TR('業火流轉'), d: g => TR`狐火命中後不會消失，會在 7 範圍內的敵人之間再跳 3 次（每跳 80%），並點燃每個目標 3 秒。`,
  cast(h, L) { const foes = enemiesInRadius(h.x, h.z, 13).sort((a, b) => dist(h, a) - dist(h, b)), n = L >= 3 ? 4 : 3; if (!foes.length) return;
    const hitFn = (e, mul, left, seen) => { seen.add(e); damage(h, e, (60 + 40 * L) * mul, true); fxBurst(e.x, 1, e.z, 0xffa05a, 6, 4); let acc = 0;
      addBuff(e, { id: 'awburn', dur: 3, tick(v, dt) { acc += dt; if (acc >= 0.5) { acc -= 0.5; damage(h, v, (20 + 12 * L) * 0.5, true); fxBurst(v.x, 1.2, v.z, 0xff7a30, 1, 2, 0.18, 0.4); } } });
      if (left <= 0) return; const nx = enemiesInRadius(e.x, e.z, 7).filter(o => !seen.has(o)).sort((p, q) => dist(p, e) - dist(q, e))[0]; if (!nx) return;
      spawnProj({ src: h, sx: e.x, sz: e.z, sy: 1.2, target: nx, speed: 18, shape: 'flame', color: 0xff8a3d, size: 0.34, onHit: v => hitFn(v, mul * 0.8, left - 1, seen) }); };
    for (let i = 0; i < n; i++) { const t = foes[i % foes.length], seen = new Set();
      spawnProj({ src: h, target: t, speed: 16, shape: 'flame', color: 0xff8a3d, size: 0.38, delay: i * 0.12, arc: true, onHit: e => hitFn(e, 1, 3, seen) }); }
    sfx('fire'); } });
awReg('f_heal', { name: TR('結界'), dmg: 1.15, d: g => TR`治療量 +15%；癒陣變成持續 8 秒的結界：友方在裡面每秒回血、並持續解除緩速與暈眩；敵人踏入每秒被灼傷。`,
  cast(h, L, x, z, base) { base(h, L, x, z);
    awZone(x, z, 5, 8, 0x5dff8a, () => { for (const a of alliesInRadius(x, z, 5)) { healUnit(a, SV(h, (24 + 14 * L) * 0.5), true); a.stunT = 0; a.buffs = a.buffs.filter(b => { if (b.ms < 0 && !b.mesh) { endBuff(a, b); return false; } return true; }); }
      for (const e of enemiesInRadius(x, z, 5)) { damage(h, e, (26 + 16 * L) * 0.5, true); fxBurst(e.x, 0.8, e.z, 0x9dffb0, 2, 2.5, 0.18, 0.4); } fxRing(x, z, 5, 0x9dffb0, 0.5, 0.2, 0.85); }); } });
awReg('f_ult', { name: TR('九尾彈幕'), dmg: 1.15, d: g => TR`傷害 +15%；真身期間九條尾巴每 2 秒齊射一輪狐火（共 6 輪），各自追蹤 12 範圍內不同的敵人，每一輪的傷害是上一輪的 80%；結束時 12 範圍內的友方英雄獲得 ${awPct(0.12 * g)} 最大生命的護盾。`,
  cast(h, L, x, z, base) { base(h, L, x, z); const u = RAW(h), g = awGrow(h);
    for (let r = 0; r < 6; r++) awLater(0.4 + r * 2, () => { if (!u.alive || !u.buffs.some(b => b.id === 'kyubi')) return; const foes = enemiesInRadius(u.x, u.z, 12).sort((a, b) => dist(u, a) - dist(u, b)); if (!foes.length) return;
      for (let i = 0; i < 9; i++) { const t = foes[i % foes.length], a = i / 9 * 6.2832;
        spawnProj({ src: h, sx: u.x + Math.cos(a) * 1.6, sz: u.z + Math.sin(a) * 1.6, sy: 2.2, target: t, speed: 17, shape: 'flame', color: i % 2 ? 0xff7ad0 : 0x9fd8ff, size: 0.32, arc: true, onHit: e => { damage(h, e, (70 + 45 * L) * Math.pow(0.8, r), true); fxBurst(e.x, 1, e.z, 0xff8ad8, 5, 4); } }); }
      sfx('fire'); });
    awLater(12.05, () => { for (const a of G.heroes) if (a.alive && dist(a, u) < 12) AWH.shield(a, a.maxHp * 0.12 * g, 6); }); } });

// ---------- 需要掛在全域流程上的部分 ----------
// 星辰鏡盾：被打到就反擊
const _damageAw3 = damage;
damage = function (src, tgt, amt, magic, noLink) {
  const r = _damageAw3(src, tgt, amt, magic, noLink), m = tgt.awMirror;
  if (m && m.cd <= 0 && src) { const s = RAW(src.owner || src); if (s && s.alive && s.team === 'enemy' && tgt.alive) { m.cd = 0.35;
    spawnProj({ src: tgt, target: s, speed: 26, color: 0xc9e8ff, size: 0.3, onHit: e => { _damageAw3(m.h, e, 40 + 26 * m.L, true); fxBurst(e.x, 1, e.z, 0xc9e8ff, 5, 4); } }); } }
  return r;
};
// 凌雲的殘影：消失時爆炸
const _killAw3 = kill; kill = function (u, src) {
  const c = u.alive && u.shadowClone ? u : null; _killAw3(u, src);
  if (c) { const L = c.shadowClone, p = c.cloneCaster; for (const e of enemiesInRadius(c.x, c.z, 3.5)) damage(p, e, 80 + 50 * L, true); fxRing(c.x, c.z, 3.5, 0x9fe8ff, 0.45); fxBurst(c.x, 1, c.z, 0x9fe8ff, 14, 7, 0.28); sfx('boom2'); }
};
