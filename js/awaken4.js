'use strict';
// ================= 技能覺醒・第二版（其餘招式）：布蘭、薇拉、夜鴉、無塵 =================

// ---------- 布蘭 ----------
awReg('z_blood', { name: TR('越戰越勇'), d: g => TR`嗜血期間，生命越低攻擊越快（最多再 +${awPct(1.0 * g)}）；12 範圍內每有一個敵人死亡，持續時間延長 1 秒（最多 +6 秒）並恢復 4% 生命。`,
  cast(h, L, x, z, base) { base(h, L, x, z); const g = awGrow(h); let ext = 0;
    addBuff(h, { id: 'awblood', dur: 8, ias: 0, tick(u, dt, b) { b.ias = (1 - u.hp / u.maxHp) * g; },
      onEnemyDeath(u, e, b) { if (ext >= 6 || dist(u, e) > 12) return; ext++; b.dur += 1; const bl = u.buffs.find(q => q.id === 'blood'); if (bl) bl.dur += 1; healUnit(u, u.maxHp * 0.04, true); fxBurst(u.x, 1.5, u.z, 0xff2030, 5, 4); } }); } });
awReg('z_cry', { name: TR('三重戰吼'), d: g => TR`吼聲化成三圈向外擴散的衝擊波（5 / 8 / 11 範圍），每一圈都造成傷害、擊退敵人，並再疊一層破甲。`,
  cast(h, L, x, z, base) { base(h, L, x, z); const u = RAW(h);
    [5, 8, 11].forEach((r, i) => awLater(0.05 + i * 0.4, () => { if (!u.alive) return;
      for (const e of enemiesInRadius(u.x, u.z, r)) { damage(h, e, 30 + 20 * L, false); addBuff(e, { id: 'awsunder' + i, dur: 6, armor: -(1 + L) }); awPush(e, u.x, u.z, 2.5); }
      fxRing(u.x, u.z, r, 0xff7030, 0.5); fxRing(u.x, u.z, r * 0.8, 0xffd060, 0.4); G.shake = Math.max(G.shake, 0.3); sfx('boom2'); })); } });
awReg('z_rage', { name: TR('巨人化'), d: g => TR`狂怒期間體型變得巨大，普攻變成 4.5 範圍的大橫掃；結束時把這段期間承受傷害的 50% 化成一次大爆炸（7 範圍）。`,
  cast(h, L, x, z, base) { base(h, L, x, z);
    addBuff(h, { id: 'awgiant', dur: 5 + L, splash: 4.5, acc: 0, start(u) { u.mesh.scale.setScalar(1.95); },
      end(u, b) { u.mesh.scale.setScalar(1.12); if (!u.alive) return; const dmg = Math.min(u.maxHp * 2.5, b.acc * 0.5) + 60 + 40 * L;
        for (const e of enemiesInRadius(u.x, u.z, 7)) damage(h, e, dmg, true); fxRing(u.x, u.z, 7, 0xff3010, 0.6); fxPillar(u.x, u.z, 0xff5020, 3, 12, 0.6); fxBurst(u.x, 1, u.z, 0xff5020, 30, 12, 0.35, 0.9); G.shake = Math.max(G.shake, 0.8); sfx('boom'); } }); } });

// ---------- 薇拉 ----------
awReg('r_trap', { name: TR('鎖鏈陷阱'), dmg: 1.2, d: g => TR`傷害 +20%；陷阱觸發時射出鎖鏈，把 5.5 範圍內的敵人全部拉到陷阱中心綁在一起，並留下一片毒刺地帶 4 秒持續傷害。`,
  cast(h, L, x, z) { const g = new THREE.Group(); const r = mk(GEO.torus, M(0x8a8f98, 0, { metalness: 0.8, roughness: 0.3 }), 0, 0.12, 0, 0.8); r.rotation.x = Math.PI / 2; g.add(r);
    for (let i = 0; i < 8; i++) { const an = i / 8 * 6.28; g.add(mk(GEO.cone6, M(0xc8ccd4), Math.cos(an) * 0.8, 0.3, Math.sin(an) * 0.8, 0.07, 0.35, 0.07)); }
    g.position.set(x, 0, z);
    groundObj(g, 45, () => { if (!enemiesInRadius(x, z, 1.6).length) return false;
      for (const e of enemiesInRadius(x, z, 5.5)) { fxBeam(V3(x, 0.6, z), V3(e.x, 1, e.z), 0xd0d8e0, 0.35, 0.06); if (!e.boss) { const a = rand(0, 6.28), d = rand(0.3, 1.6); e.x = x + Math.cos(a) * d; e.z = z + Math.sin(a) * d; }
        damage(h, e, 60 + 40 * L, false); stun(e, 1.5 + 0.5 * L); }
      fxRing(x, z, 5.5, 0xd0d8e0, 0.5); fxBurst(x, 0.5, z, 0xd0d8e0, 14, 7); sfx('hit');
      awZone(x, z, 3.2, 4, 0x9dff6a, () => { for (const e of enemiesInRadius(x, z, 3.2)) { damage(h, e, (30 + 20 * L) * 0.5, true); fxBurst(e.x, 0.6, e.z, 0x9dff6a, 2, 2.5, 0.16, 0.4); } });
      return true; });
    sfx('build'); } });
awReg('r_eye', { name: TR('貫穿射擊'), d: g => TR`鷹眼期間，普攻變成貫穿一直線的穿透箭（後方敵人 60% 傷害）；每第三箭是爆裂箭，在目標身上爆炸傷害 3 範圍。`,
  cast(h, L, x, z, base) { base(h, L, x, z); let n = 0;
    addBuff(h, { id: 'aweye', dur: 10, onHit(u, t) { const dx = t.x - u.x, dz = t.z - u.z, l = Math.hypot(dx, dz) || 1, ex = t.x + dx / l * 12, ez = t.z + dz / l * 12, ad = getDmg(u);
        fxBeam(V3(t.x, 1.2, t.z), V3(ex, 1.2, ez), 0xbfffb0, 0.18, 0.05);
        for (const e of units) if (isFoe(e) && e !== t && segDist(e.x, e.z, t.x, t.z, ex, ez) < 1.2 + e.radius) { damage(h, e, ad * 0.6, false); fxBurst(e.x, 1, e.z, 0xbfffb0, 3, 3); }
        if (++n % 3 === 0) { for (const e of enemiesInRadius(t.x, t.z, 3)) damage(h, e, ad * 0.8 + 40 + 20 * L, false); fxRing(t.x, t.z, 3, 0xff9040, 0.35); fxBurst(t.x, 1, t.z, 0xff9040, 12, 7, 0.25); sfx('boom2'); } } }); } });
awReg('r_snipe', { name: TR('追魂箭'), d: g => TR`箭會貫穿整條線上的敵人（50% 傷害）。若擊殺目標，箭會轉向飛往下一個生命最高的敵人；若沒有擊殺，0.5 秒後在同一個目標身上再引發一次（每次為前一次的 60%）。兩者合計最多追加 3 次。`,
  cast(h, L) { const u = RAW(h), t0 = enemiesInRadius(h.x, h.z, 24).sort((a, b) => b.hp - a.hp)[0]; if (!t0) return; let k = 1.2, first = true; h.face = h.faceT = Math.atan2(t0.x - h.x, t0.z - h.z);
    const base = () => 300 + 350 * L + getDmg(h) * 2.5;
    const strike = (t, mul, left, fx, fz) => { if (!t.alive) return;
      const dx = t.x - fx, dz = t.z - fz, l = Math.hypot(dx, dz) || 1, ex = t.x + dx / l * 14, ez = t.z + dz / l * 14;
      for (const e of units) if (isFoe(e) && e !== t && segDist(e.x, e.z, fx, fz, ex, ez) < 1.2 + e.radius) damage(h, e, base() * mul * 0.5, false);
      fxBeam(V3(fx, 1.3, fz), V3(ex, 1.3, ez), 0xff6040, 0.25, 0.07);
      damage(h, t, base() * mul, false); fxBurst(t.x, 1.2, t.z, 0xff6040, 16, 9, 0.28); fxRing(t.x, t.z, 3, 0xff6040, 0.4); G.shake = Math.max(G.shake, 0.4); sfx('boom2');
      if (!t.alive) { if (first) u.cds[3] *= 0.5; first = false; if (left <= 0) return; const nx = enemiesInRadius(t.x, t.z, 24).sort((a, b) => b.hp - a.hp)[0]; if (!nx) return;
        spawnProj({ src: h, sx: t.x, sz: t.z, sy: 1.3, target: nx, speed: 70, arrow: true, color: 0xff6040, size: 0.3, onHit: e => strike(e, mul, left - 1, t.x, t.z) }); }
      else { first = false; if (left > 0) awLater(0.5, () => { if (t.alive) { fxPillar(t.x, t.z, 0xff6040, 0.7, 6, 0.3); strike(t, mul * 0.6, left - 1, t.x - dx / l * 2, t.z - dz / l * 2); } }); } };
    h.action = { update(dt) { k -= dt; h.moving = false; if (!t0.alive) return true; h.faceT = Math.atan2(t0.x - h.x, t0.z - h.z); if (Math.random() < 0.4) fxBeam(V3(h.x, 1.4, h.z), V3(t0.x, t0.height * 0.5, t0.z), 0xff3030, 0.1, 0.03); if (k > 0) return false;
      h.reqAnim = '2H_Ranged_Shoot'; const sx = h.x, sz = h.z; spawnProj({ src: h, target: t0, speed: 80, arrow: true, color: 0xff6040, size: 0.3, onHit: e => strike(e, 1, 3, sx, sz) }); return true; } }; } });

// ---------- 夜鴉 ----------
function awPoison(h, L, t, st) { let acc = 0;
  addBuff(t, { id: 'poison', dur: 5, ms: -0.2, stacks: st, plague: { h, L }, tick(e, dt) { acc += dt; if (acc >= 0.5) { acc -= 0.5; damage(h, e, (20 + 14 * L) * st * 0.5, true); fxBurst(e.x, 1.2, e.z, 0x70ff40, 1, 2, 0.16, 0.4); } } }); }
awReg('n_poison', { name: TR('瘟疫'), dmg: 1.2, d: g => TR`毒傷 +20%；中毒的敵人死亡時毒霧爆開，把毒（連同層數）傳染給 4.5 範圍內的所有敵人。`,
  cast(h, L) { let n = 4 + L;
    addBuff(h, { id: 'venom', dur: 12, onHit(u, t, b) { if (!t.alive) return; const old = t.buffs.find(q => q.id === 'poison'); awPoison(h, L, t, Math.min(5, (old ? old.stacks : 0) + 1)); if (--n <= 0) b.t = b.dur; } });
    fxRing(h.x, h.z, 2, 0x70ff40, 0.5); sfx('buff'); } });
awReg('n_smoke', { name: TR('影遁'), d: g => TR`煙霧範圍加大（5 → 7.5）；自己待在煙霧裡時會隱身，敵人無法把他當成目標；每次丟出煙霧後，第一下普攻必定造成 3 倍暴擊；煙霧帶毒，裡面的敵人每秒受到 ${Math.round(70 * g)} 傷害。`,
  cast(h, L, x, z) { const u = RAW(h), g = awGrow(h), dur = 4 + L * 0.5, R = 7.5; let acc = 0, hid = false; u.critNext = Math.max(u.critNext || 0, 3);
    const grp = new THREE.Group(), mat = fxMat(0x9090a8, 0.35), pm = fxMat(0x70c050, 0.22); mat.blending = THREE.NormalBlending; pm.blending = THREE.NormalBlending;
    for (let i = 0; i < 20; i++) { const a = rand(0, 6.28), r = Math.sqrt(Math.random()) * (R - 1.6), m = new THREE.Mesh(GEO.sphLow, i % 5 ? mat : pm); m.position.set(Math.cos(a) * r, rand(0.6, 2), Math.sin(a) * r); m.scale.setScalar(rand(1.4, 2.3)); grp.add(m); }
    grp.position.set(x, 0, z);
    addFx(grp, dur, (f, k, dt) => { grp.rotation.y += dt * 0.35; const op = k > 0.85 ? (1 - k) / 0.15 : 1; mat.opacity = 0.35 * op; pm.opacity = 0.22 * op;
        for (const e of enemiesInRadius(x, z, R)) addBuff(e, { id: 'blind', dur: 0.4, blind: true, ms: -0.3 });
        const inside = u.alive && dist2(u.x, u.z, x, z) < R * R; if (inside) addBuff(u, { id: 'smokeIas', dur: 0.4, ias: 0.4 });
        if (inside && !u.action) { u.untarget = true; hid = true; } else if (hid) { u.untarget = false; hid = false; }
        acc += dt; if (acc < 0.5) return; acc -= 0.5; for (const e of enemiesInRadius(x, z, R)) damage(h, e, 70 * g * 0.5, true); fxRing(x, z, R, 0x80e060, 0.4, 0.12, 0.9); },
      () => { if (hid) u.untarget = false; });
    fxRing(x, z, R, 0xb0b0c8, 0.5); sfx('boom2'); } });
awReg('n_mark', { name: TR('死兆蔓延'), d: g => TR`被死兆引爆殺死的敵人，會把死兆傳給 6 範圍內另外兩個敵人，1.5 秒後再引爆，最多連鎖三層。`,
  cast(h, L) { const apply = (e, depth) => { const m = mk(GEO.octa, fxMat(0xc040ff, 0.9), 0, (e.height + 1) / e.mesh.scale.y, 0, 0.25 / e.mesh.scale.y); m.castShadow = false;
      addBuff(e, { id: 'mark', dur: depth ? 1.5 : 3.5, taken: 1.25, acc: 0, mesh: m, spin: 4, end(u, b) { if (!u.alive) return; fxPillar(u.x, u.z, 0xc040ff, 0.8, 6, 0.4); const ux = u.x, uz = u.z;
        damage(h, u, b.acc * (0.25 + 0.1 * L) + 80 + 60 * L, true);
        if (!u.alive && depth < 3) { const nx = enemiesInRadius(ux, uz, 6).filter(o => !o.buffs.some(q => q.id === 'mark')).sort((p, q) => dist2(p.x, p.z, ux, uz) - dist2(q.x, q.z, ux, uz)).slice(0, 2);
          for (const o of nx) { fxBeam(V3(ux, 1.5, uz), V3(o.x, 1.5, o.z), 0xc040ff, 0.3, 0.07); apply(o, depth + 1); } } } }); };
    for (const e of enemiesInRadius(h.x, h.z, 10)) apply(e, 0);
    fxRing(h.x, h.z, 10, 0xc040ff, 0.7); sfx('boss'); } });

// ---------- 無塵 ----------
awReg('k_bell', { name: TR('震天鐘'), d: g => TR`一口大鐘罩住自己：每擋下一擊鐘聲就震盪一次，傷害 4 範圍內的敵人並短暫暈眩；格擋次數用完、鐘破的瞬間引發 7 範圍的大震波。`,
  cast(h, L) { const m = new THREE.Mesh(GEO.tube, fxMat(0xffd040, 0.38)); m.scale.set(1.9, 3.6, 1.9); m.position.y = 1.8;
    addBuff(h, { id: 'bell', dur: 6, block: 3 + L + (h.flags.bell || 0), mesh: m,
      onBlock(u, src) { if (src && src.alive && src.team === 'enemy') damage(h, src, 30 + 25 * L, true);
        for (const e of enemiesInRadius(u.x, u.z, 4)) { damage(h, e, 25 + 15 * L, true); stun(e, 0.3); } fxRing(u.x, u.z, 4, 0xffd040, 0.35); fxRing(u.x, u.z, 2, 0xffffff, 0.25); sfx('hit'); },
      end(u, b) { if (b.block > 0 || !u.alive) return; for (const e of enemiesInRadius(u.x, u.z, 7)) { damage(h, e, 80 + 50 * L, true); stun(e, 1); awPush(e, u.x, u.z, 4); }
        fxRing(u.x, u.z, 7, 0xffd040, 0.6); fxPillar(u.x, u.z, 0xffd040, 2.5, 10, 0.5); fxBurst(u.x, 1.2, u.z, 0xffe9a8, 24, 10, 0.3); G.shake = Math.max(G.shake, 0.6); sfx('boom'); } }); sfx('buff'); } });
awReg('k_breath', { name: TR('氣場'), d: g => TR`調息後身邊展開 6 範圍的氣場 5 秒：範圍內的友方每秒恢復 ${awPct(0.03 * g)} 生命，並持續解除暈眩與緩速。`,
  cast(h, L, x, z, base) { base(h, L, x, z); const g = awGrow(h), m = auraMesh(0x9dffb0, 0.8); m.rotation.x = -Math.PI / 2; m.position.y = 0.16; m.scale.setScalar(12 / 1.12); let acc = 0;
    addBuff(h, { id: 'awbreath', dur: 5, mesh: m, tick(u, dt) { acc += dt; if (acc < 0.5) return; acc -= 0.5;
      for (const a of alliesInRadius(u.x, u.z, 6)) { healUnit(a, a.maxHp * 0.03 * g * 0.5, true); a.stunT = 0; for (const b of a.buffs) if (b.ms < 0 && !b.mesh) b.t = b.dur; } fxRing(u.x, u.z, 6, 0x9dffb0, 0.45, 0.2, 0.85); } }); } });
// 萬佛朝宗的地面法陣：外圈六字真言、中圈蓮花瓣、中心八輻法輪（畫一次存成材質重複使用）
let LOTUS_TEX = null;
function lotusTex() { if (LOTUS_TEX) return LOTUS_TEX; const S = 1024, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), C = S / 2;
  x.strokeStyle = x.fillStyle = '#fff'; x.lineCap = 'round';
  const ring = (r, w) => { x.lineWidth = w; x.beginPath(); x.arc(C, C, r, 0, 6.2832); x.stroke(); };
  ring(500, 10); ring(470, 4); ring(372, 6); ring(352, 3);
  x.font = 'bold 66px "DFKai-SB","標楷體","KaiTi",serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; const mantra = TR('唵嘛呢叭咪吽'), n = 18;
  for (let i = 0; i < n; i++) { const a = i / n * 6.2832; x.save(); x.translate(C + Math.sin(a) * 418, C - Math.cos(a) * 418); x.rotate(a); x.fillText(mantra[i % 6], 0, 0); x.restore(); }
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832; x.save(); x.translate(C, C); x.rotate(a); x.lineWidth = 5; x.beginPath(); x.moveTo(0, -150); x.quadraticCurveTo(62, -250, 0, -345); x.quadraticCurveTo(-62, -250, 0, -150); x.stroke();
    x.lineWidth = 3; x.beginPath(); x.moveTo(0, -175); x.lineTo(0, -310); x.stroke(); x.restore(); }
  ring(150, 7); ring(128, 3);
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832; x.lineWidth = 9; x.beginPath(); x.moveTo(C + Math.sin(a) * 34, C - Math.cos(a) * 34); x.lineTo(C + Math.sin(a) * 124, C - Math.cos(a) * 124); x.stroke();
    x.beginPath(); x.arc(C + Math.sin(a) * 140, C - Math.cos(a) * 140, 9, 0, 6.2832); x.fill(); }
  ring(34, 8); x.beginPath(); x.arc(C, C, 14, 0, 6.2832); x.fill();
  LOTUS_TEX = new THREE.CanvasTexture(c); return LOTUS_TEX; }
function lotusArray(x, z, r, dur, onEnd) { const g = new THREE.Group(), m1 = new THREE.Mesh(PLANE_GEO, fxMat(0xffd04a, 0, lotusTex())), m2 = new THREE.Mesh(PLANE_GEO, fxMat(0xfff0b0, 0, lotusTex()));
  m1.rotation.x = m2.rotation.x = -Math.PI / 2; m1.position.y = 0.16; m2.position.y = 0.18; m1.scale.setScalar(r); m2.scale.setScalar(r * 0.45); g.add(m1, m2); g.position.set(x, 0, z);
  const glow = new THREE.Mesh(DISC_GEO, fxMat(0xffc040, 0)); glow.rotation.x = -Math.PI / 2; glow.position.y = 0.14; glow.scale.setScalar(r); g.add(glow);
  addFx(g, dur, (f, k, dt) => { const t = k * dur, a = Math.min(1, t / 0.35); m1.rotation.z += dt * 0.35; m2.rotation.z -= dt * 0.8; m1.material.opacity = 0.85 * a; m2.material.opacity = 0.7 * a; glow.material.opacity = (0.12 + Math.sin(t * 6) * 0.04) * a;
    const p = 1 + Math.sin(t * 4) * 0.015; m1.scale.setScalar(r * p); }, onEnd);
  return g; }
awReg('k_palm', { name: TR('萬佛朝宗'), dmg: 1.2, d: g => TR`傷害 +20%；出掌範圍從前方扇形變成 360 度（8 範圍）；發動期間無法移動，但受到的傷害 -50%；最後一記從天而降的巨掌拍地，把 11.25 範圍內的敵人震飛並暈眩 1.5 秒。`,
  cast(h, L, x, z) { const a = dirTo(h, x, z, 7); let t = 0, acc = 0; h.face = h.faceT = a.ang; addBuff(h, { id: 'awpalm', dur: 3.6, taken: 0.5 });
    const ax = h.x, az = h.z; lotusArray(ax, az, 8, 3.55, () => { const g = new THREE.Group(), m = new THREE.Mesh(PLANE_GEO, fxMat(0xffe070, 0.9, lotusTex())); m.rotation.x = -Math.PI / 2; m.position.y = 0.17; g.add(m); g.position.set(ax, 0, az);
      addFx(g, 0.8, (f, k) => { m.scale.setScalar(8 + 3.25 * Math.min(1, k * 3)); m.material.opacity = 0.95 * (1 - k); m.rotation.z += 0.02; }); });
    const slam = () => { h.loopAnim = null; if (!h.alive) return; for (const e of enemiesInRadius(h.x, h.z, 11.25)) { damage(h, e, 150 + 100 * L, true); stun(e, 1.5); awPush(e, h.x, h.z, 5); }
      for (let i = 0; i < 8; i++) fxPalm(h.x + rand(-5, 5), rand(1, 3), h.z + rand(-5, 5)); fxRing(h.x, h.z, 11.25, 0xffd040, 0.7); fxRing(h.x, h.z, 5, 0xffffff, 0.45); fxPillar(h.x, h.z, 0xffd040, 4, 14, 0.6); fxBurst(h.x, 1, h.z, 0xffe9a8, 36, 13, 0.35, 0.9); G.shake = Math.max(G.shake, 1); sfx('boom'); };
    h.action = { update(dt) { t += dt; acc += dt; h.moving = false; h.loopAnim = 'Unarmed_Melee_Attack_Punch_A'; h.faceT += dt * 4;
      if (acc >= 0.2) { acc -= 0.2; for (const e of enemiesInRadius(h.x, h.z, 8)) { damage(h, e, 28 + 22 * L + getDmg(h) * 0.25, true); awPush(e, h.x, h.z, 0.4); }
        for (let i = 0; i < 3; i++) { const an = rand(0, 6.28), r = rand(2, 7.5), px = h.x + Math.cos(an) * r, pz = h.z + Math.sin(an) * r; fxPalm(px, rand(1, 2.4), pz); fxBurst(px, 1.4, pz, 0xffd040, 3, 4, 0.22, 0.3); } sfx('hit'); }
      if (t < 3.5) return false; slam(); return true; }, cancel() { h.loopAnim = null; } };
    fxPillar(h.x, h.z, 0xffd040, 1.5, 8, 0.6); } });

// 夜鴉「瘟疫」：中毒的敵人死亡時把毒傳出去
const _killAw4 = kill; kill = function (u, src) {
  const p = u.alive && u.team === 'enemy' ? u.buffs.find(b => b.id === 'poison' && b.plague) : null, x = u.x, z = u.z; _killAw4(u, src);
  if (p) { fxRing(x, z, 4.5, 0x70ff40, 0.5); fxBurst(x, 1, z, 0x70ff40, 14, 6, 0.25);
    for (const e of enemiesInRadius(x, z, 4.5)) { const old = e.buffs.find(q => q.id === 'poison'); awPoison(p.plague.h, p.plague.L, e, Math.max(p.stacks, old ? old.stacks : 0)); } }
};
