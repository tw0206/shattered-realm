'use strict';
// ================= 技能覺醒・第二版：覺醒會改變招式的樣子與玩法 =================
// 每位英雄先做一招（★）。寫法：AW2[技能] = { name, d(說明), dmg(倍率), cast(h, L, x, z, base) }。
// cast 會在「已覺醒這一招」時取代原本的施放；base 是原本（未覺醒）的施放函式。
const awOn = (h, sid) => awSkill(h) === sid;
const awLater = (sec, fn) => addFx(new THREE.Group(), Math.max(0.01, sec), null, fn);
const AW2 = {};

// ---------- 艾德溫 R：聖焰領域 ----------
AW2.k_judge = { name: TR('聖焰領域'), dmg: 1.2, d: g => TR`傷害 +20%；落地處留下一片聖焰 6 秒：敵人在裡面每秒受到灼燒，友方英雄站進去每秒恢復 ${awPct(0.03 * g)} 生命。`,
  cast(h, L, x, z, base) { const a = dirTo(h, x, z, 18), tx = h.x + a.nx * a.d, tz = h.z + a.nz * a.d, dur = 0.55 + a.d * 0.03, g = awGrow(h);
    base(h, L, x, z);
    awLater(dur + 0.05, () => { const m = auraMesh(0xffc040, 0.9); m.rotation.x = -Math.PI / 2; m.position.set(tx, 0.18, tz); m.scale.setScalar(12); let acc = 0;
      addFx(m, 6, (f, k, dt) => { m.rotation.z += dt * 0.6; acc += dt; if (acc < 0.5) return; acc -= 0.5;
        for (const e of enemiesInRadius(tx, tz, 6)) damage(h, e, (50 + 35 * L) * 0.5, true);
        for (const al of G.heroes) if (al.alive && dist2(al.x, al.z, tx, tz) < 36) healUnit(al, al.maxHp * 0.03 * g * 0.5, true);
        fxRing(tx, tz, 6, 0xffb030, 0.45, 0.2, 0.7); fxBurst(tx + rand(-4, 4), 0.3, tz + rand(-4, 4), 0xffa020, 4, 4, 0.2, 0.5); }); }); } };

// ---------- 凌雲 Q：迴風劍氣 ----------
AW2.s_wave = { name: TR('迴風劍氣'), d: g => TR`劍氣飛到盡頭會折返飛回，去程回程各斬一次；飛回手上時，此技能剩餘冷卻減半並返還 50% 魔力。`,
  cast(h, L, x, z, base) { const a = dirTo(h, x, z, 14, true), ex = h.x + a.nx * 14, ez = h.z + a.nz * 14, u = RAW(h), mana = lvOf(SK.s_wave.mana, L);
    base(h, L, x, z);
    awLater(14 / 32, () => { const dx = u.x - ex, dz = u.z - ez, len = Math.max(2, Math.hypot(dx, dz)), b = { nx: dx / len, nz: dz / len, ang: Math.atan2(dx, dz) };
      lineWave({ x: ex, z: ez }, b, len, 2.5, 36, 0xbff4ff, e => { damage(h, e, 70 + 50 * L, true); fxBurst(e.x, 1, e.z, 0xbff4ff, 5, 4); }); sfx('slash');
      awLater(len / 36, () => { if (!u.alive) return; u.cds[0] *= 0.5; u.mp = Math.min(u.maxMp, u.mp + mana * 0.5); fxRing(u.x, u.z, 2, 0x7fdcff, 0.4); fxPillar(u.x, u.z, 0x7fdcff, 0.8, 5, 0.4); }); }); } };

// ---------- 希芙拉 R：天隕 ----------
AW2.m_meteor = { name: TR('天隕'), dmg: 1.1, d: g => TR`傷害 +10%；流星下完後，最後砸下一顆巨大隕石，對 9 範圍造成大量傷害並暈眩 2 秒。`,
  cast(h, L, x, z, base) { base(h, L, x, z);
    awLater(2.9, () => { const m = mk(GEO.sphLow, fxMat(0xffa040, 1), 0, 0, 0, 3.2); m.castShadow = false; const sx = x - 16, sz = z - 12; fxRing(x, z, 9, 0xff5020, 0.9, 0.15, 1);
      addFx(m, 0.9, (f, k) => { m.position.set(sx + (x - sx) * k, 46 * (1 - k), sz + (z - sz) * k); m.rotation.x += 0.2; }, () => {
        for (const e of enemiesInRadius(x, z, 9)) { damage(h, e, 260 + 170 * L, true); stun(e, 2); }
        fxRing(x, z, 9, 0xff8030, 0.8); fxRing(x, z, 5, 0xffffff, 0.5); fxPillar(x, z, 0xffa040, 5, 14, 0.7); fxBurst(x, 1, z, 0xffa040, 40, 14, 0.4, 1); G.shake = 1.2; sfx('boom'); }); }); } };

// ---------- 白綾 E：大妖狐 ----------
AW2.f_summon = { name: TR('大妖狐'), d: g => TR`改成召喚一隻巨大的妖狐（同時只有一隻，存在 75 秒）：生命是式神的 5 倍，每次朝前方扇形持續噴火 3 秒（7.5 範圍），燒到的敵人每秒受到傷害，噴完休息 1.5 秒再噴。專屬武器多出來的式神，會照原樣另外召喚成一般的小式神。`,
  cast(h, L) { const o = RAW(h), k = scMult(h, h.__sk);
    // 專屬武器的「多一隻式神」：照樣多召喚未強化的小式神
    // 小式神也有上限：舊的先收回，同時只會有專武給的那幾隻
    if (h.flags.fox) { for (const u of units.slice()) if (u.alive && u.awPlain && u.owner === o) kill(u, null);
      const plain = new Proxy(o, { get(t, q) { return q === '__sk' ? SK.f_summon : q === '__raw' ? t : q === '__em' ? 1 / awGrow(t) : t[q]; }, set(t, q, v) { t[q] = v; return true; } });
      for (let i = 0; i < h.flags.fox; i++) { makeSummon(plain, L, i); const v = units[units.length - 1]; if (v && v.kind === 'summon') v.awPlain = true; } }
    for (const u of units.slice()) if (u.alive && u.bigfox && u.owner === o) kill(u, null);
    const md = bigFoxModel(); md.root.scale.setScalar(2.3);
    const u = makeUnit({ kind: 'summon', team: 'ally', owner: o, bigfox: true, name: TR('大妖狐'), mesh: md.root, anim: md.anim, x: o.x + 2, z: o.z - 2, hp: (300 + 180 * L) * 5 * k, maxHp: (300 + 180 * L) * 5 * k,
      dmg: (18 + 12 * L) * 2.6 * k, armor: 6 + L, atkInt: 1.3, atkRange: 4.5, speed: 6, radius: 1.4, height: 3.6, life: 75, offX: 0, offZ: 3, scan: 14, leashR: 20 });
    u.br = { on: 0, cd: 0.2, ang: 0, acc: 0, fx: 0 };
    fxPillar(u.x, u.z, 0xffb060, 2.4, 10, 0.8); fxRing(u.x, u.z, 4, 0xffb060, 0.7); sfx('buff'); } };
// 大妖狐的模型：白色靈狐、紅色紋路、三條大尾巴，噴火時張嘴（共用 models.js 的 foxModel）
function bigFoxModel() { return foxModel({ fur: 0xf2ebe0, glow: 0x18121e, mark: 0xe8401a, markGlow: 0x801804, eye: 0xffc030, tails: 3 }); }
// 噴火的火焰粒子：柔邊火團，從嘴巴往前噴，顏色由白黃火芯→橘→紅慢慢暗掉；落地處冒黑煙
const FLAME_TEX = canvasTex(128, 128, (c, w) => { for (let i = 0; i < 9; i++) { const x = w / 2 + (Math.random() - 0.5) * w * 0.32, y = w / 2 + (Math.random() - 0.5) * w * 0.32, r = w * (0.22 + Math.random() * 0.2), g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(0.5, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); } });
const FLAME_COL = [[0, new THREE.Color(0xfff4d0)], [0.18, new THREE.Color(0xffc040)], [0.45, new THREE.Color(0xff6a14)], [0.75, new THREE.Color(0xd02a08)], [1, new THREE.Color(0x400800)]];
function flameCol(k, out) { for (let i = 1; i < FLAME_COL.length; i++) if (k <= FLAME_COL[i][0]) { const [a, ca] = FLAME_COL[i - 1], [b, cb] = FLAME_COL[i]; return out.copy(ca).lerp(cb, (k - a) / (b - a)); } return out.copy(FLAME_COL[FLAME_COL.length - 1][1]); }
function awFlame(x, y, z, vx, vy, vz, size, dur) { if (FX.length > 320) return; const mat = new THREE.SpriteMaterial({ map: FLAME_TEX, color: 0xffffff, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, rotation: rand(0, 6.28) }); mat.userData.fx = true;
  const sp = new THREE.Sprite(mat); sp.position.set(x, y, z); const spin = rand(-3, 3);
  addFx(sp, dur, (f, k, dt) => { sp.position.x += vx * dt; sp.position.z += vz * dt; sp.position.y = Math.max(0.5 + k * 1.2, sp.position.y + (vy + k * 5) * dt);
    const s = size * (0.45 + k * 2.4); sp.scale.set(s, s, 1); flameCol(k, mat.color); mat.opacity = 0.55 * (k < 0.1 ? k * 10 : 1 - Math.pow(k, 1.6)); mat.rotation += spin * dt; }); }
function awSmoke(x, y, z) { if (FX.length > 320) return; const mat = new THREE.SpriteMaterial({ map: FLAME_TEX, color: 0x2a2420, transparent: true, opacity: 0, depthWrite: false, rotation: rand(0, 6.28) }); mat.userData.fx = true;
  const sp = new THREE.Sprite(mat); sp.position.set(x, y, z); const vx = rand(-0.4, 0.4), vz = rand(-0.4, 0.4);
  addFx(sp, 1.4, (f, k, dt) => { sp.position.x += vx * dt; sp.position.z += vz * dt; sp.position.y += 1.6 * dt; const s = 1.2 + k * 2.2; sp.scale.set(s, s, 1); mat.opacity = 0.4 * Math.sin(Math.PI * k); }); }
const BREATH_R = 7.5, BREATH_A = 0.62;
const _summonUpdateAw2 = summonUpdate;
summonUpdate = function (u, dt) {
  const b = u.br; if (!b || !u.alive) return _summonUpdateAw2(u, dt);
  if (b.on > 0) {
    u.life -= dt; if (u.life <= 0) { kill(u, null); return; }
    if (u.stunT > 0) { b.on = 0; b.cd = 1.5; u.moving = false; return; }
    b.on -= dt; u.moving = false;
    if (!isFoe(u.target) || dist(u, u.target) - u.target.radius > BREATH_R + 2) u.target = nearestEnemy(u.x, u.z, BREATH_R + 4);
    if (u.target) { const want = Math.atan2(u.target.x - u.x, u.target.z - u.z); let d = want - b.ang; d = Math.atan2(Math.sin(d), Math.cos(d)); b.ang += d * Math.min(1, dt * 2.5); }
    u.face = u.faceT = b.ang; const nx = Math.sin(b.ang), nz = Math.cos(b.ang), mx = u.x + nx * 2.9, mz = u.z + nz * 2.9, my = 3.2;
    if (!b.glow) { const sp = new THREE.Sprite(glowMat(0xff8a20, 0.8)); sp.scale.set(2.2, 2.2, 1); b.glow = sp;
      addFx(sp, 3.1, (f, k) => { sp.position.set(u.x + Math.sin(b.ang) * 2.7, 3.15, u.z + Math.cos(b.ang) * 2.7); const fl = 2 + Math.sin(G.t * 37) * 0.25 + Math.sin(G.t * 23) * 0.2; sp.scale.set(fl, fl, 1); sp.material.opacity = 0.75 * (k > 0.9 ? (1 - k) * 10 : 1); if (!u.alive || b.on <= 0) f.t = f.dur; }, () => { b.glow = null; }); }
    b.fx += dt; while (b.fx >= 0.025) { b.fx -= 0.025;
      for (let q = 0; q < 2; q++) { const a = b.ang + rand(-BREATH_A, BREATH_A) * (q ? 0.9 : 0.45), sp = rand(10, 14), life = BREATH_R / sp * rand(0.8, 1.05), pitch = rand(0.75, 1);
        awFlame(mx + rand(-0.15, 0.15), my, mz + rand(-0.15, 0.15), Math.sin(a) * sp, -my / life * pitch, Math.cos(a) * sp, rand(0.8, 1.1), life); }
      if (Math.random() < 0.25) { const a = b.ang + rand(-BREATH_A, BREATH_A) * 0.8, r = rand(4, BREATH_R); awSmoke(u.x + Math.sin(a) * r, 0.8, u.z + Math.cos(a) * r); } }
    b.acc += dt; if (b.acc >= 0.25) { b.acc -= 0.25;
      for (const e of units) if (isFoe(e)) { const dx = e.x - u.x, dz = e.z - u.z, d = Math.hypot(dx, dz); if (d > BREATH_R + e.radius + u.radius || d < 0.1) continue; let da = Math.atan2(dx, dz) - b.ang; da = Math.atan2(Math.sin(da), Math.cos(da)); if (Math.abs(da) > BREATH_A + e.radius / Math.max(d, 1)) continue;
        damage(u, e, u.dmg * 0.9 * 0.25, true); if (Math.random() < 0.4) fxBurst(e.x, 1, e.z, 0xff8a30, 3, 4, 0.18, 0.4); } }
    if (b.on <= 0) b.cd = 1.5; return; }
  b.cd -= dt; u.atkCd = Math.max(u.atkCd || 0, 0.3);   // 大妖狐不普攻，只噴火
  // 用「邊緣距離」判斷能不能噴到：大隻的怪（菁英、首領）中心比較遠，用中心距離會一直判定太遠而不噴火
  const edge = e => dist(u, e) - e.radius - u.radius;
  let t = isFoe(u.target) && edge(u.target) <= BREATH_R - 0.8 ? u.target : null;
  if (!t) for (const e of units) if (isFoe(e) && edge(e) <= BREATH_R - 0.8 && (!t || edge(e) < edge(t))) t = e;
  if (b.cd <= 0 && t && u.stunT <= 0) { b.on = 3; b.ang = Math.atan2(t.x - u.x, t.z - u.z); u.target = t; sfx('fire'); return; }
  _summonUpdateAw2(u, dt);
};
// ---------- 布蘭 Q：龍捲風 ----------
AW2.z_spin = { name: TR('龍捲風'), dmg: 1.2, d: g => TR`傷害 +20%、範圍加大（3.8 → 5.5）、旋轉時移動速度大幅提升，並把 9 範圍內的敵人吸過來；結束瞬間把斧頭甩出去繞場一圈。`,
  cast(h, L) { let acc = 0; const R = 5.5, per = () => 20 + 14 * L + getDmg(h) * 0.35;
    addBuff(h, { id: 'spin', dur: 3, noAttack: true, ms: 0.55, mesh: spinBlades(0xffd0a0, R), spin: -15, start(u) { u.loopAnim = '2H_Melee_Attack_Spinning'; },
      end(u) { u.loopAnim = null; if (!u.alive) return; const ax = mk(GEO.box, fxMat(0xffd0a0, 1), 0, 1.4, 0, 0.5, 0.18, 1.9), hit = new Set(); ax.castShadow = false; sfx('dash');
        addFx(ax, 1.1, (f, k) => { const a = k * Math.PI * 2 + u.face, r = 7.5 * Math.sin(Math.min(1, k * 1.15) * Math.PI) + 1.2, x = u.x + Math.sin(a) * r, z = u.z + Math.cos(a) * r; ax.position.set(x, 1.4, z); ax.rotation.y += 0.9;
          for (const e of enemiesInRadius(x, z, 2)) if (!hit.has(e)) { hit.add(e); damage(h, e, per() * 3, false); fxBurst(e.x, 1, e.z, 0xffd0a0, 6, 5); } }); },
      tick(u, dt) { for (const e of enemiesInRadius(u.x, u.z, 9)) if (!e.boss) { const dx = u.x - e.x, dz = u.z - e.z, d = Math.hypot(dx, dz); if (d > 1.6) { const s = Math.min(d - 1.6, 5.5 * dt); e.x += dx / d * s; e.z += dz / d * s; } }
        acc += dt; if (acc < 0.3) return; acc -= 0.3; for (const e of enemiesInRadius(u.x, u.z, R)) damage(h, e, per(), false); fxRing(u.x, u.z, R, 0xffd0a0, 0.3, 0.2, 0.6); sfx('slash'); } }); } };

// ---------- 薇拉 Q：分裂箭 ----------
AW2.r_multi = { name: TR('分裂箭'), d: g => TR`每支箭命中後會分裂成 3 支，射向 8 範圍內的其他敵人（每支 60% 傷害）。`,
  cast(h, L, x, z) { const a = dirTo(h, x, z, 14); h.face = h.faceT = a.ang; const dmg = () => getDmg(h) * (0.9 + 0.15 * L) + 20 * L;
    for (const e of coneEnemies(h, a, 15, 0.55).slice(0, 4 + L)) spawnProj({ src: h, target: e, speed: 42, arrow: true, color: 0xffe8a0, onHit: t => { damage(h, t, dmg(), false); fxBurst(t.x, 1, t.z, 0xffe8a0, 6, 5);
      const next = enemiesInRadius(t.x, t.z, 8).filter(o => o !== t).sort((p, q) => dist(p, t) - dist(q, t)).slice(0, 3);
      for (const o of next) spawnProj({ src: h, sx: t.x, sz: t.z, sy: 1.2, target: o, speed: 36, arrow: true, color: 0xa0ffb0, onHit: v => { damage(h, v, dmg() * 0.6, false); fxBurst(v.x, 1, v.z, 0xa0ffb0, 4, 4); } }); } });
    sfx('shoot'); } };

// ---------- 夜鴉 E：影殺連閃 ----------
AW2.n_stab = { name: TR('影殺連閃'), d: g => TR`化成殘影連續瞬移，一口氣背刺 13 範圍內最多 5 個不同的敵人（第一擊全額，之後每擊 60%），期間不會被攻擊。`,
  cast(h, L) { const u = RAW(h), list = enemiesInRadius(h.x, h.z, 13).sort((a, b) => b.hp - a.hp).slice(0, 5); if (!list.length) return; u.untarget = true;
    list.forEach((t, i) => awLater(0.01 + i * 0.17, () => { if (!u.alive) return; if (t.alive) { fxBurst(u.x, 1, u.z, 0x8060c0, 12, 5); fxPillar(u.x, u.z, 0x8060c0, 0.6, 3.5, 0.35);
        u.x = t.x - Math.sin(t.face) * (t.radius + 0.9); u.z = t.z - Math.cos(t.face) * (t.radius + 0.9); u.face = u.faceT = Math.atan2(t.x - u.x, t.z - u.z); u.swingT = 0.25;
        const d = damage(h, t, (getDmg(h) * (1.6 + 0.3 * L) + (t.maxHp - t.hp) * (0.06 + 0.03 * L) * (t.boss ? 0.3 : 1)) * (i ? 0.6 : 1), false);
        ft(t.x, t.height + 0.6, t.z, Math.round(d) + '!', '#c080ff', 22); fxSlash(t.x, t.z, u.face, 0xc080ff, 2.4); sfx('slash'); }
      if (i === list.length - 1) { u.untarget = false; const last = list.filter(e => e.alive).pop(); if (last) u.order = { type: 'attack', target: last }; } })); } };

// ---------- 無塵 Q：人肉保齡 ----------
AW2.k_kick = { name: TR('人肉保齡'), d: g => TR`被踢飛的敵人會撞倒路徑上的其他敵人（被撞到的受到 60% 傷害並暈眩 1 秒）；撞到人的會反彈回無塵面前，無塵自動再補一記未強化的連環踢。`,
  cast(h, L, x, z, base) { const a = dirTo(h, x, z, 5), u = RAW(h), far = 7 + L, kicked = coneEnemies(h, a, 6, 0.35), set = new Set(kicked), dmg = 50 + 40 * L + getDmg(h) * 0.5; let bounced = 0;
    h.face = h.faceT = a.ang; fxArc(h.x + a.nx * 1.2, h.z + a.nz * 1.2, a.ang, 0xffd070, 3.2); sfx('dash');
    for (const e of kicked) { damage(h, e, dmg, false); fxBurst(e.x, 1, e.z, 0xffd070, 5, 5); if (e.boss || !e.alive) continue;
      const sx = e.x, sz = e.z, hitSet = new Set(); let hitAny = false, back = false, bx = 0, bz = 0, bt = 0;
      addFx(new THREE.Group(), 0.75, (f, k, dt) => { if (!e.alive) return;
        if (!back) { const p = Math.min(1, k / 0.45); e.x = clamp(sx + a.nx * far * p, -MAP + 2, MAP - 2); e.z = clamp(sz + a.nz * far * p, -MAP + 2, MAP - 2); e.stunT = Math.max(e.stunT, 0.3);
          for (const o of enemiesInRadius(e.x, e.z, 1.5)) if (!set.has(o) && !hitSet.has(o)) { hitSet.add(o); hitAny = true; damage(h, o, dmg * 0.6, false); stun(o, 1); fxBurst(o.x, 1, o.z, 0xffe9a8, 8, 6); fxRing(o.x, o.z, 1.6, 0xffd070, 0.3); }
          if (p >= 1) { if (hitAny) { back = true; bx = e.x; bz = e.z; bt = k; bounced++; } } }
        else { const p = Math.min(1, (k - bt) / (1 - bt)), tx = u.x + a.nx * 2.6, tz = u.z + a.nz * 2.6; e.x = bx + (tx - bx) * p; e.z = bz + (tz - bz) * p; e.stunT = Math.max(e.stunT, 0.3); } }); }
    awLater(0.8, () => { if (bounced && u.alive) { u.reqAnim = 'Unarmed_Melee_Attack_Kick'; base(h, L, u.x + a.nx * 4, u.z + a.nz * 4); } }); } };

// ---------- 莫緹絲 W：骷髏巨人 ----------
AW2.c_reap = { name: TR('骷髏巨人'), dmg: 1.2, d: g => TR`骷髏的生命與攻擊 +20%、存在時間 1.5 倍；另外喚起一隻骷髏巨人當前排（同時只有一隻，普攻會橫掃 3.5 範圍）；小骷髏死亡時會自爆，傷害 3 範圍內的敵人。`,
  cast(h, L, x, z, base) { base(h, L, x, z); const o = RAW(h);
    const old = units.find(u => u.alive && u.giant && u.owner === o);
    if (old) { old.hp = old.maxHp; old.life = 112; fxPillar(old.x, old.z, 0x60ffb0, 1.6, 8, 0.6); return; }
    const md = allySkeletonModel(); md.root.scale.setScalar(1.9);
    const u = makeSummonUnit(h, { name: TR('骷髏巨人'), giant: true, mesh: md.root, char: md.char, anim: md.anim, x: h.x + rand(-2, 2), z: h.z - 2.5, hp: SV(h, (350 + 200 * L) * 4), dmg: SV(h, (20 + 13 * L) * 2.2), armor: 8 + L, atkInt: 1.5, atkRange: 2, speed: 5, radius: 1.3, height: 4.2,
      life: 112, flags: { cleave: 0.6, cleaveR: 3.5 }, scan: o.atkRange * 2, leashR: o.atkRange * 2 + 4 });
    fxPillar(u.x, u.z, 0x60ffb0, 2, 10, 0.8); fxRing(u.x, u.z, 3.5, 0x60ffb0, 0.6); } };

// ---------- 瑟蓮 E：彈跳聖錘 ----------
AW2.p_hammer = { name: TR('彈跳聖錘'), d: g => TR`聖錘命中後會在 9 範圍內的敵人之間彈跳 4 次（每次傷害為前一次的 85%），每彈一次都暈眩目標。`,
  cast(h, L) { const t0 = enemiesInRadius(h.x, h.z, 12).sort((a, b) => b.hp - a.hp)[0]; if (!t0) return; const hit = new Set();
    const go = (from, t, n, mul) => spawnProj({ src: h, sx: from.x, sz: from.z, sy: 1.6, target: t, speed: 28, shape: 'hammer', color: 0xffe060, size: 0.45, onHit: e => { hit.add(e);
      damage(h, e, (90 + 70 * L) * mul, true); stun(e, 2 + 0.5 * L); fxRing(e.x, e.z, 2, 0xffe060, 0.4); fxBurst(e.x, 1.5, e.z, 0xffe060, 10, 6); sfx('boom2');
      if (n <= 0) return; const nx = enemiesInRadius(e.x, e.z, 9).filter(o => !hit.has(o)).sort((p, q) => dist(p, e) - dist(q, e))[0]; if (nx) go(e, nx, n - 1, mul * 0.85); } });
    go(h, t0, 4, 1); } };

// ---------- 墨翎 Q：機關砲臺 ----------
AW2.e_turret = { name: TR('機關砲臺'), dmg: 1.2, flags: { turret: 1 }, d: g => TR`可多架 1 座、生命與傷害 +20%；弩臺升級成砲臺，改射會炸 3 範圍的砲彈；場上有 3 座以上時，砲臺之間會連成電網，電擊穿過的敵人。`,
  cast(h, L, x, z, base) { const o = RAW(h), before = new Set(units.filter(u => u.turret && u.owner === o)); base(h, L, x, z);
    for (const u of units) if (u.turret && u.owner === o && !before.has(u)) { u.cannon = true; u.name = TR('機關砲臺'); u.arrow = false; u.proj = 0x2a2a30; u.atkInt = 1.0; u.dmg *= 1.25; const md = cannonModel(); md.root.position.copy(u.mesh.position); md.root.rotation.y = u.mesh.rotation.y; scene.remove(u.mesh); u.mesh = md.root; u.anim = md.anim; scene.add(md.root); md.root.scale.setScalar(1.2); u.netLv = L; u.flags = { cleave: 0.5, cleaveR: 3 }; } } };

// ---------- 玄霄 R：雷雲隨身 ----------
const CLOUDS = [];
function cloudMesh() { const g = new THREE.Group(), m = M(0x5a6480, 0x141c30); for (const [x, y, z, s] of [[0, 0, 0, 1.5], [1.3, -0.1, 0.2, 1.1], [-1.3, 0, -0.1, 1.2], [0.5, 0.5, -0.4, 1.0], [-0.5, 0.45, 0.4, 0.95]]) { const b = mk(GEO.sph, m, x, y, z, s, s * 0.7, s); b.castShadow = false; g.add(b); } return g; }
AW2.t_storm = { name: TR('雷雲隨身'), dmg: 1.5, d: g => TR`天雷傷害 +50%；施放後召喚一朵雷雲跟在身邊，自動劈打 13 範圍內的敵人（也會打正在交戰的野怪）並波及 3 範圍。雷雲無法被攻擊，可攻擊 8 次，天雷當場每劈死一個敵人再 +1 次；雷雲還在時再放一次會直接累加次數。`,
  cast(h, L, x, z, base) { const o = RAW(h), list = units.filter(u => isFoe(u)); base(h, L, x, z);
    let c = CLOUDS.find(c => c.owner === o); if (!c) { c = { owner: o, n: 0, cd: 1.4, mesh: cloudMesh(), x: o.x, z: o.z, L, h }; c.mesh.position.set(o.x, 6.5, o.z); scene.add(c.mesh); CLOUDS.push(c); }
    c.n += 8; c.L = L; c.h = h;
    awLater(1.15, () => { const k = list.filter(e => !e.alive).length; c.n += k; if (o.isPlayer) ft(c.x, 8, c.z, TR`雷雲 ${c.n} 次`, '#fff27a', 18); }); } };

// ---------- 套用：取代說明與施放 ----------
function awReg(sid, a) { const base = SK[sid].cast; AW[sid] = { name: a.name, d: a.d, dmg: a.dmg, cd: a.cd, flags: a.flags, v2: true };
  SK[sid].cast = function (h, L, x, z) { if (awOn(h, sid) && !h.__em) return a.cast(h, L, x, z, base); return base(h, L, x, z); }; }
for (const sid in AW2) awReg(sid, AW2[sid]);

// ---------- 持續運作的部分：雷雲、砲臺電網 ----------
let netAcc = 0;
function awTick(dt) {
  for (let i = CLOUDS.length - 1; i >= 0; i--) { const c = CLOUDS[i], o = c.owner;
    if (c.n <= 0 || !units.includes(o) && !o.alive && !G.heroes.includes(o)) { scene.remove(c.mesh); fxBurst(c.x, 6.5, c.z, 0x9fb0d0, 12, 5); CLOUDS.splice(i, 1); continue; }
    if (o.alive) { c.x += (o.x + 2.2 - c.x) * Math.min(1, dt * 3); c.z += (o.z - 1.2 - c.z) * Math.min(1, dt * 3); }
    c.mesh.position.set(c.x, 6.5 + Math.sin(G.t * 2) * 0.25, c.z); c.cd -= dt; if (c.cd > 0) continue;
    let t = nearestEnemy(c.x, c.z, 13, true);   // 先打兵線的怪；沒有的話打正在交戰中（被惹到）的野怪，單刷野怪時一樣有用，但不會主動去引沒被惹到的營地
    if (!t) { let bd = 13 * 13; for (const u of units) if (u.neutral && isFoe(u) && u.provoked > G.t) { const d = dist2(u.x, u.z, c.x, c.z); if (d < bd) { bd = d; t = u; } } }
    if (!t) { c.cd = 0.3; continue; }
    c.cd = 0.9; c.n--; fxBeam(V3(c.x, 6.2, c.z), V3(t.x, 0.5, t.z), 0xfff27a, 0.3, 0.16); fxRing(t.x, t.z, 3, 0xfff27a, 0.35);
    for (const e of enemiesInRadius(t.x, t.z, 3)) damage(c.h, e, (55 + 40 * c.L) * (e === t ? 1 : 0.6), true); sfx('zap'); }
  netAcc += dt; if (netAcc < 0.5) return; netAcc = 0;
  for (const h of G.heroes) { if (!awOn(h, 'e_turret')) continue; const ts = units.filter(u => u.alive && u.cannon && u.owner === h); if (ts.length < 3) continue; const p = castProxy(h, SK.e_turret), hit = new Set();
    for (let i = 0; i < ts.length; i++) { const a = ts[i], b = ts[(i + 1) % ts.length]; if (a === b || dist(a, b) > 16) continue;
      fxBeam(V3(a.x, 1.4, a.z), V3(b.x, 1.4, b.z), 0x7fd8ff, 0.5, 0.07);
      for (const e of units) if (isFoe(e) && !hit.has(e) && segDist(e.x, e.z, a.x, a.z, b.x, b.z) < 1.2 + e.radius) { hit.add(e); damage(p, e, (16 + 8 * (a.netLv || 1)) * 0.5, true); fxBurst(e.x, 1, e.z, 0x7fd8ff, 3, 3); } } }
}
const _updateAw2 = update; update = function (dt) { _updateAw2(dt); awTick(dt); };
const _resetAw2 = resetWorld; resetWorld = function () { for (const c of CLOUDS) scene.remove(c.mesh); CLOUDS.length = 0; _resetAw2(); };
// 砲彈的爆炸特效
const _attackHitAw2 = attackHit; attackHit = function (u, t) { if (u.cannon) { fxRing(t.x, t.z, 3, 0xff8030, 0.35); fxBurst(t.x, 0.8, t.z, 0xff8030, 8, 6, 0.25); } _attackHitAw2(u, t);
  if (t.awThorn && u.alive && u.team !== t.team) { damage(t, u, getDmg(u) * t.awThorn, true); fxBurst(u.x, 1, u.z, 0xffd54a, 3, 3); } };
// 小骷髏自爆
const _killAw2 = kill; kill = function (u, src) {
  const boom = u.alive && u.kind === 'summon' && u.skel && u.owner && awOn(u.owner, 'c_reap'); _killAw2(u, src);
  if (boom) { const o = u.owner, L = o.skillLv[1] || 1, p = castProxy(o, SK.c_reap); fxRing(u.x, u.z, 3, 0x60ffb0, 0.4); fxBurst(u.x, 1, u.z, 0x60ffb0, 12, 7, 0.25);
    for (const e of enemiesInRadius(u.x, u.z, 3)) damage(p, e, 70 + 45 * L, true); }
};
