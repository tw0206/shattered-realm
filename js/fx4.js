'use strict';
// ================= 第三輪：技能專屬造型、刀光與衝擊波貼圖、柔和版音效 =================

// ---------- 貼圖 ----------
const SLASH_TEX = canvasTex(256, 256, (c, w) => { c.translate(w / 2, w / 2); c.lineCap = 'round';
  for (let i = 0; i < 70; i++) { const k = i / 70, a = -2.3 + k * 3.5; c.strokeStyle = `rgba(255,255,255,${Math.pow(k, 1.6) * 0.9})`; c.lineWidth = 3 + 30 * k * k; c.beginPath(); c.arc(0, 0, 92, a, a + 0.07); c.stroke(); }
  c.shadowColor = '#fff'; c.shadowBlur = 8;
  for (let i = 0; i < 60; i++) { const k = i / 60, a = -1.6 + k * 2.85; c.strokeStyle = `rgba(255,255,255,${k})`; c.lineWidth = 2 + 4 * k; c.beginPath(); c.arc(0, 0, 110, a, a + 0.06); c.stroke(); }
  for (let s = 0; s < 7; s++) { const r = 70 + s * 6, a0 = -1.9 + Math.random() * 0.8; c.strokeStyle = `rgba(255,255,255,${0.25 + Math.random() * 0.3})`; c.lineWidth = 1.2; c.beginPath(); c.arc(0, 0, r, a0, a0 + 1.4 + Math.random()); c.stroke(); } });
const SHOCK_TEX = canvasTex(256, 256, (c, w) => { const m = w / 2; let g = c.createRadialGradient(m, m, m * 0.3, m, m, m);
  g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.6, 'rgba(255,255,255,.10)'); g.addColorStop(0.87, 'rgba(255,255,255,1)'); g.addColorStop(0.94, 'rgba(255,255,255,.85)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w);
  c.translate(m, m); c.lineCap = 'round';
  for (let i = 0; i < 64; i++) { const a = i / 64 * 6.2832 + Math.random() * 0.06, r0 = m * (0.5 + Math.random() * 0.25), r1 = m * (0.82 + Math.random() * 0.1); c.strokeStyle = `rgba(255,255,255,${0.15 + Math.random() * 0.45})`; c.lineWidth = 1 + Math.random() * 2.5;
    c.beginPath(); c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); c.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); c.stroke(); }
  c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, m * 0.62, 0, 6.2832); c.stroke(); });
const PALM_TEX = canvasTex(128, 128, c => { c.fillStyle = '#fff'; c.shadowColor = '#fff'; c.shadowBlur = 10;
  const rr = (x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.fill(); };
  rr(38, 58, 54, 52, 16); rr(40, 22, 11, 46, 5); rr(53, 14, 11, 52, 5); rr(66, 16, 11, 50, 5); rr(79, 26, 11, 44, 5);
  c.save(); c.translate(34, 80); c.rotate(-0.7); rr(-8, -26, 13, 34, 6); c.restore(); });
const TALISMAN_TEX = canvasTex(64, 128, c => { c.fillStyle = '#ffe680'; c.fillRect(2, 2, 60, 124); c.strokeStyle = '#c0392b'; c.lineWidth = 3; c.strokeRect(6, 6, 52, 116); c.lineWidth = 4; c.lineCap = 'round';
  c.beginPath(); c.moveTo(20, 22); c.lineTo(44, 22); c.moveTo(32, 16); c.lineTo(32, 50); c.moveTo(18, 38); c.lineTo(46, 38); c.moveTo(20, 60); c.lineTo(44, 60); c.lineTo(22, 84); c.lineTo(46, 84); c.moveTo(32, 92); c.lineTo(24, 112); c.moveTo(32, 92); c.lineTo(42, 112); c.stroke(); });

// ---------- 刀光、衝擊波 ----------
fxSlash = function (x, z, ang, color, r = 1.8) {
  const m = new THREE.Mesh(PLANE_GEO, fxMat(color, 1, SLASH_TEX)); m.rotation.x = -Math.PI / 2; m.position.set(x, 1.15, z); const s = r * 1.25; m.scale.set(s, s, s);
  const m2 = new THREE.Mesh(PLANE_GEO, fxMat(0xffffff, 0.9, SLASH_TEX)); m.add(m2); m2.scale.setScalar(0.86); m2.position.z = 0.01;
  addFx(m, 0.26, (f, k) => { m.rotation.z = ang + 1.2 - (1 - (1 - k) * (1 - k)) * 3.0; m.material.opacity = 1 - k * k; m2.material.opacity = 0.9 * (1 - k); const v = s * (0.85 + k * 0.3); m.scale.set(v, v, v); });
};
fxRing = function (x, z, r, color, dur = 0.5, y = 0.2, from = 0.15) {
  const m = new THREE.Mesh(PLANE_GEO, fxMat(color, 0.85, SHOCK_TEX)); m.rotation.x = -Math.PI / 2; m.rotation.z = rand(0, 6.28); m.position.set(x, y + 0.02, z);
  addFx(m, dur, (f, k) => { const e = 1 - (1 - k) * (1 - k), s = r * (from + (1 - from) * e); m.scale.set(s, s, s); m.material.opacity = 0.85 * (1 - k * k); });
  if (r >= 5 && from < 0.9) flash(x, z, color, 2.2, dur * 0.8);
};
// 旋風斬：跟著角色順時針旋轉的兩道刀光（刀鋒朝旋轉方向）
function spinBlades(color, r) {
  const g = new THREE.Group(), s = r / 0.86;
  for (const a of [0, Math.PI]) { const m = new THREE.Mesh(PLANE_GEO, fxMat(color, 0.4, SLASH_TEX)); m.rotation.set(-Math.PI / 2, 0, a); m.scale.setScalar(s); m.position.y = 1.25; g.add(m);
    const w = new THREE.Mesh(PLANE_GEO, fxMat(0xffffff, 0.22, SLASH_TEX)); w.rotation.set(-Math.PI / 2, 0, a); w.scale.setScalar(s * 0.84); w.position.y = 1.3; g.add(w); }
  return g;
}
function fxPalm(x, y, z, color = 0xffd040) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: PALM_TEX, color, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); s.material.userData.fx = true; s.position.set(x, y, z); s.material.rotation = rand(-0.4, 0.4);
  addFx(s, 0.32, (f, k) => { const v = 1.2 + k * 1.6; s.scale.set(v, v, 1); s.material.opacity = 1 - k * k; });
}

// ---------- 專屬造型 ----------
const solid = c => { const m = new THREE.MeshBasicMaterial({ color: c }); m.userData.fx = true; return m; };
function energySword(color, len = 1.6) {   // 劍尖朝 +z
  const g = new THREE.Group(), glow = fxMat(color, 0.85), core = fxMat(0xffffff, 0.95);
  const blade = new THREE.Mesh(GEO.box, glow); blade.scale.set(0.2, 0.05, len); blade.position.z = len / 2; g.add(blade);
  const edge = new THREE.Mesh(GEO.box, core); edge.scale.set(0.07, 0.06, len * 0.96); edge.position.z = len / 2; g.add(edge);
  const tip = new THREE.Mesh(GEO.cone6, glow); tip.scale.set(0.11, 0.3, 0.03); tip.rotation.x = Math.PI / 2; tip.position.z = len + 0.14; g.add(tip);
  const guard = new THREE.Mesh(GEO.box, glow); guard.scale.set(0.5, 0.07, 0.09); g.add(guard);
  const hilt = new THREE.Mesh(GEO.box, glow); hilt.scale.set(0.08, 0.06, 0.34); hilt.position.z = -0.2; g.add(hilt);
  return g;
}
const shp = (c, op = 1) => { const m = new THREE.MeshBasicMaterial({ color: c, transparent: op < 0.9, opacity: op < 0.9 ? op : 1 }); m.userData.fx = true; m.userData.solid = true; return m; };
const SHAPES = {
  arrow(c) { const g = new THREE.Group(), wood = solid(0x8a5a2a), steel = solid(0xe8eef5);
    const sh = new THREE.Mesh(GEO.cyl8, wood); sh.scale.set(0.035, 1.2, 0.035); sh.rotation.x = Math.PI / 2; g.add(sh);
    const hd = new THREE.Mesh(GEO.cone6, steel); hd.scale.set(0.09, 0.26, 0.09); hd.rotation.x = Math.PI / 2; hd.position.z = 0.72; g.add(hd);
    for (const r of [0, Math.PI / 2]) { const f = new THREE.Mesh(GEO.box, solid(c)); f.scale.set(0.2, 0.012, 0.26); f.rotation.z = r; f.position.z = -0.5; g.add(f); }
    return g; },
  // 狐火：火焰化成的小狐狸頭（尖耳、細長吻部、眼睛），後面拖著三條飄動的火尾
  flame(c) { const g = new THREE.Group(), out = shp(0xff4a14, 0.92), mid = shp(0xff9a2a, 0.95), inn = shp(0xffe9a0, 0.97), eye = solid(0x3a0a00), flick = [];
    const hd = new THREE.Mesh(GEO.sphLow, out); hd.scale.set(0.3, 0.26, 0.32); g.add(hd);
    const core = new THREE.Mesh(GEO.sphLow, inn); core.scale.set(0.17, 0.15, 0.2); core.position.z = 0.03; g.add(core);
    const sn = new THREE.Mesh(GEO.cone6, mid); sn.scale.set(0.13, 0.32, 0.1); sn.rotation.x = Math.PI / 2; sn.position.set(0, -0.04, 0.36); g.add(sn);
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(GEO.cone6, out); ear.scale.set(0.1, 0.3, 0.07); ear.position.set(s * 0.16, 0.3, -0.03); ear.rotation.z = -s * 0.32; g.add(ear);
      const ein = new THREE.Mesh(GEO.cone6, inn); ein.scale.set(0.045, 0.17, 0.03); ein.position.set(s * 0.155, 0.27, 0.01); ein.rotation.z = -s * 0.32; g.add(ein);
      const ey = new THREE.Mesh(GEO.box, eye); ey.scale.set(0.08, 0.025, 0.02); ey.position.set(s * 0.11, 0.06, 0.3); ey.rotation.z = s * 0.35; g.add(ey);
      const ck = new THREE.Mesh(GEO.cone6, out); ck.scale.set(0.08, 0.2, 0.06); ck.position.set(s * 0.27, -0.06, 0.02); ck.rotation.z = s * 1.9; g.add(ck); }
    [[0, 0.04, -0.5, 0.2, 0.75, out], [-0.13, 0.12, -0.42, 0.12, 0.55, mid], [0.13, 0.12, -0.42, 0.12, 0.55, mid]].forEach(([x, y, z, r, l, m], i) => {
      const t = new THREE.Mesh(GEO.cone6, m); t.scale.set(r, l, r); t.rotation.x = -Math.PI / 2 + 0.25; t.position.set(x, y, z); t.userData.l = l; t.userData.ph = i * 2.1; g.add(t); flick.push(t); });
    g.userData.flick = flick; g.scale.setScalar(1.15); return g; },
  hammer(c) { const g = new THREE.Group(), gold = shp(c, 0.95), w = solid(0xfff8d0);
    const h = new THREE.Mesh(GEO.box, solid(0x8a6a3a)); h.scale.set(0.09, 0.9, 0.09); g.add(h);
    const hd = new THREE.Mesh(GEO.box, gold); hd.scale.set(0.34, 0.34, 0.66); hd.position.y = 0.5; g.add(hd);
    for (const s of [-1, 1]) { const cap = new THREE.Mesh(GEO.box, w); cap.scale.set(0.4, 0.4, 0.08); cap.position.set(0, 0.5, s * 0.33); g.add(cap); }
    g.userData.spinX = 16; return g; },
  talisman() { const m = new THREE.Mesh(PLANE_GEO, new THREE.MeshBasicMaterial({ map: TALISMAN_TEX, side: THREE.DoubleSide })); m.material.userData.fx = true; m.scale.set(0.2, 0.4, 1); m.rotation.y = Math.PI / 2;
    const g = new THREE.Group(); g.add(m); g.userData.spinZ = 9; return g; },
  star(c) { const g = new THREE.Group(), m = shp(c, 0.95), w = shp(0xffffff, 0.95);
    for (const [sx, sy, sz] of [[0.75, 0.16, 0.16], [0.16, 0.75, 0.16], [0.16, 0.16, 0.75]]) { const o = new THREE.Mesh(GEO.octa, m); o.scale.set(sx, sy, sz); g.add(o); }
    const core = new THREE.Mesh(GEO.octa, w); core.scale.setScalar(0.26); g.add(core); g.userData.spinX = 7; g.userData.spinZ = 5; return g; },
  orb(c) { const g = new THREE.Group(); const core = new THREE.Mesh(GEO.sphLow, shp(0xffffff, 0.95)); core.scale.setScalar(0.13); g.add(core);
    const sh = new THREE.Mesh(GEO.sph, shp(c, 0.5)); sh.scale.setScalar(0.26); g.add(sh);
    for (const r of [0, 1.2]) { const t = new THREE.Mesh(GEO.torus, shp(c, 0.9)); t.scale.setScalar(0.36); t.rotation.set(r, r * 0.7, 0); g.add(t); }
    g.userData.spinX = 6; g.userData.spinZ = 4; return g; },
  shard(c) { const g = new THREE.Group(); const o = new THREE.Mesh(GEO.octa, shp(c, 0.9)); o.scale.set(0.16, 0.16, 0.6); g.add(o); const i = new THREE.Mesh(GEO.octa, shp(0xffffff, 0.9)); i.scale.set(0.07, 0.07, 0.45); g.add(i); g.userData.spinZ = 8; return g; },
  ball() { const g = new THREE.Group(); g.add(new THREE.Mesh(GEO.sph, (() => { const m = new THREE.MeshStandardMaterial({ color: 0x2a2c32, metalness: 0.7, roughness: 0.4 }); m.userData.fx = true; return m; })())); g.children[0].scale.setScalar(0.2);
    const e = new THREE.Mesh(GEO.sphLow, shp(0xff8a30, 0.95)); e.scale.setScalar(0.05); e.position.set(0, 0.18, -0.06); g.add(e); g.userData.spinX = 5; return g; },
  soul(c) { const g = new THREE.Group(), m = shp(c, 0.85); const h = new THREE.Mesh(GEO.sphLow, m); h.scale.setScalar(0.26); g.add(h);
    const t = new THREE.Mesh(GEO.cone6, m); t.scale.set(0.22, 0.8, 0.22); t.rotation.x = -Math.PI / 2; t.position.z = -0.5; g.add(t);
    for (const s of [-1, 1]) { const e = new THREE.Mesh(GEO.sphLow, solid(0x08140c)); e.scale.setScalar(0.06); e.position.set(s * 0.1, 0.05, 0.2); g.add(e); }
    g.userData.wobble = true; return g; },
};
HEROES.mage.projShape = 'orb'; HEROES.fox.projShape = 'flame'; HEROES.necro.projShape = 'soul'; HEROES.taoist.projShape = 'talisman';
const _spawnProj4 = spawnProj;
spawnProj = function (o) {
  _spawnProj4(o); const p = PROJ[PROJ.length - 1], src = o.src;
  let shape = o.shape || (o.arrow ? 'arrow' : null);
  if (!shape && src) { if (o.px !== undefined && src.key === 'mage') shape = 'star'; else if (src.kind === 'hero' && src.def.projShape && !o.delay && o.target && o.color === src.proj) shape = src.def.projShape;
    else if (src.cannon) shape = 'ball';
    else if (src.kind === 'tower') shape = src.type === 'frost' ? 'shard' : src.type === 'arcane' ? 'orb' : null; else if (src.type === 'caster') shape = 'orb'; }
  if (!shape) return;
  const big = o.shape || shape === 'star' ? 1.6 : 1, g = SHAPES[shape](o.color); g.scale.setScalar(big * (shape === 'arrow' && o.size ? 1.5 : 1));
  p.m.material.visible = false; p.m.scale.setScalar(1);
  for (const ch of p.m.children) if (ch.isSprite) { ch.scale.set(1.1 * big, 1.1 * big, 1); ch.material.opacity = 0.35; }
  if (shape === 'arrow' && !o.size) for (const ch of p.m.children.slice()) if (ch.isSprite) p.m.remove(ch);
  p.m.add(g); glowOn(g); p.model = g; p.arrow = true; p.trailS = shape === 'arrow' ? 0.35 : 0.55 * big;
};
const _updateProj4 = updateProj;
updateProj = function (dt) {
  _updateProj4(dt);
  for (const p of PROJ) { const g = p.model; if (!g) continue; const u = g.userData;
    if (u.spinX) g.rotation.x += dt * u.spinX; if (u.spinZ) g.rotation.z += dt * u.spinZ;
    if (u.flick) for (const t of u.flick) { const k = 1 + Math.sin(G.t * 26 + p.t * 7 + t.userData.ph) * 0.22; t.scale.y = t.userData.l * k; t.rotation.y = Math.sin(G.t * 11 + t.userData.ph) * 0.3; }
    if (u.wobble) { const s = 1 + Math.sin(G.t * 30 + p.t * 9) * 0.12; g.scale.x = g.scale.y = (g.scale.z) * s; } }
};
// 劍氣：一把巨大的光劍帶著新月刀光飛出去
lineWave = function (src, a, len, width, speed, color, onHit) {
  const g = new THREE.Group(), sw = energySword(color, 3.4); sw.position.y = 0; g.add(sw);
  const cr = new THREE.Mesh(PLANE_GEO, fxMat(color, 0.9, SLASH_TEX)); cr.rotation.set(-Math.PI / 2, 0, -1.42); cr.scale.setScalar(width * 1.25); cr.position.z = 1.2; g.add(cr);
  const hit = new Set(), sx = src.x, sz = src.z; g.rotation.y = a.ang; g.position.set(sx, 1.1, sz);
  addFx(g, len / speed, (f, k) => { const x = sx + a.nx * len * k, z = sz + a.nz * len * k; g.position.set(x, 1.1, z); if (k > 0.8) g.traverse(c => { if (c.material) c.material.opacity = (1 - k) * 4.5; });
    if (Math.random() < 0.6) fxGlow(x, 1.1, z, color, 2.2, 0.25, 0.5);
    for (const e of enemiesInRadius(x, z, width)) if (!hit.has(e)) { hit.add(e); onHit(e); } });
};
// 流星加上岩石核心
const _meteor4 = meteor;
meteor = function (src, x, z, dmg) { _meteor4(src, x, z, dmg);
  const r = new THREE.Mesh(GEO.dode, solid(0x3a1a0a)); r.scale.setScalar(0.55); const sx = x - 7, sz = z - 5; r.userData.noGlow = true;
  addFx(r, 0.55, (f, k, dt) => { r.position.set(sx + (x - sx) * k, 24 * (1 - k), sz + (z - sz) * k); r.rotation.x += dt * 9; r.rotation.z += dt * 6; }); };

// ================= 音效：改成柔和版（正弦／三角波＋濾過的噪音，並加上總音量壓縮）=================
let SFX_OUT = null, SFX_GAIN = null;
const SFX_VOL = { v: (() => { try { const v = localStorage.getItem('sj_sfxvol'); return v === null ? 1 : +JSON.parse(v); } catch (e) { return 1; } })() };
function setSfxVol(v) { SFX_VOL.v = v; try { localStorage.setItem('sj_sfxvol', v); } catch (e) {} if (SFX_GAIN) SFX_GAIN.gain.value = 0.8 * v; }
function sfxOut() { if (!SFX_OUT) { const comp = AC.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 6; const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200; const g = AC.createGain(); g.gain.value = 0.8 * SFX_VOL.v; SFX_GAIN = g;
    lp.connect(comp); comp.connect(g); g.connect(AC.destination); SFX_OUT = lp; } return SFX_OUT; }
function sTone(type, f0, f1, dur, vol, delay = 0, atk = 0.012) {
  const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + delay; o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + atk); g.gain.exponentialRampToValueAtTime(0.0005, t + dur); o.connect(g); g.connect(sfxOut()); o.start(t); o.stop(t + dur + 0.02);
}
function sNoise(dur, vol, f0, f1, type = 'bandpass', q = 0.8, delay = 0) {
  const s = AC.createBufferSource(), g = AC.createGain(), f = AC.createBiquadFilter(), t = AC.currentTime + delay; s.buffer = noiseBuf; s.loop = true; f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(40, f1 || f0), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0005, t + dur); s.connect(f); f.connect(g); g.connect(sfxOut()); s.start(t, Math.random() * 0.2); s.stop(t + dur + 0.02);
}
const SFX_GAP = { hit: 90, shoot: 90, zap: 130, slash: 100, boom2: 110, coin: 150 };
sfx = function (k) {
  if (!AC || G.speed > 2) return;
  const now = performance.now(); if (now - (sfxLast[k] || 0) < (SFX_GAP[k] || 80)) return; sfxLast[k] = now;
  switch (k) {
    // 選單音效：滑過、點選、選定英雄、返回、開始
    case 'ui_hover': sTone('sine', 1320, 1320, 0.035, 0.014); break;
    case 'ui_click': sTone('triangle', 740, 740, 0.07, 0.04); sTone('sine', 1110, 1110, 0.09, 0.025, 0.02); break;
    case 'ui_pick': sTone('sine', 587, 587, 0.16, 0.05, 0, 0.01); sTone('sine', 880, 880, 0.2, 0.05, 0.07, 0.01); sTone('sine', 1175, 1175, 0.3, 0.035, 0.14, 0.01); break;
    case 'ui_back': sTone('triangle', 620, 420, 0.12, 0.04); break;
    case 'ui_start': sTone('sine', 98, 60, 0.9, 0.2); sNoise(0.7, 0.07, 500, 120, 'lowpass', 0.5); [392, 523, 659, 784, 1046].forEach((f, i) => sTone('triangle', f, f, 0.5, 0.05, 0.05 + i * 0.07, 0.02)); break;
    case 'alarm': for (let i = 0; i < 2; i++) { sTone('triangle', 740, 740, 0.16, 0.11, i * 0.42); sTone('triangle', 494, 494, 0.2, 0.11, i * 0.42 + 0.18); } break;
    case 'hit': sNoise(0.07, 0.10, 500, 220, 'bandpass', 1.2); sTone('sine', 170, 90, 0.07, 0.07); break;
    case 'shoot': sTone('sine', 520, 300, 0.09, 0.045); sNoise(0.05, 0.02, 1500, 800); break;
    case 'slash': sNoise(0.17, 0.08, 2200, 500, 'bandpass', 0.7); break;
    case 'dash': sNoise(0.28, 0.10, 900, 250, 'lowpass', 0.5); break;
    case 'blink': sTone('sine', 480, 980, 0.16, 0.06); sTone('triangle', 720, 1300, 0.14, 0.02, 0.03); break;
    case 'fire': sNoise(0.5, 0.11, 700, 250, 'lowpass', 0.6); break;
    case 'buff': sTone('sine', 392, 392, 0.3, 0.06, 0, 0.04); sTone('sine', 587, 587, 0.34, 0.045, 0.07, 0.04); break;
    case 'heal': sTone('sine', 523, 523, 0.3, 0.06, 0, 0.03); sTone('sine', 659, 659, 0.3, 0.05, 0.1, 0.03); sTone('sine', 784, 784, 0.4, 0.04, 0.2, 0.03); break;
    case 'boom': sTone('sine', 110, 38, 0.6, 0.30); sNoise(0.5, 0.20, 380, 90, 'lowpass', 0.5); break;
    case 'boom2': sTone('sine', 140, 50, 0.3, 0.16); sNoise(0.25, 0.10, 500, 140, 'lowpass', 0.5); break;
    case 'zap': sTone('triangle', 820, 260, 0.11, 0.045); sNoise(0.08, 0.035, 1800, 900, 'bandpass', 1.5); break;
    case 'coin': sTone('sine', 1175, 1175, 0.08, 0.035); sTone('sine', 1568, 1568, 0.14, 0.03, 0.07); break;
    case 'build': sTone('sine', 150, 80, 0.16, 0.14); sNoise(0.12, 0.08, 600, 250, 'lowpass', 0.6); sTone('triangle', 330, 330, 0.1, 0.03, 0.08); break;
    case 'lvl': [523, 659, 784, 1046].forEach((f, i) => sTone('sine', f, f, 0.28, 0.06, i * 0.09, 0.02)); break;
    case 'wave': sTone('triangle', 147, 147, 1.0, 0.09, 0, 0.15); sTone('triangle', 220, 220, 0.9, 0.06, 0.12, 0.15); sTone('sine', 294, 294, 0.8, 0.03, 0.24, 0.15); break;
    case 'boss': sTone('sine', 62, 46, 1.7, 0.22, 0, 0.1); sTone('triangle', 93, 70, 1.5, 0.07, 0, 0.2); sNoise(1.2, 0.08, 220, 80, 'lowpass', 0.5); break;
    case 'err': sTone('sine', 220, 175, 0.12, 0.05); break;
    case 'die': sTone('sine', 330, 98, 0.6, 0.09); sTone('triangle', 247, 82, 0.6, 0.03, 0.04); break;
  }
};

// ================= 特效亮度：全域調暗（加色混合的特效直接把顏色乘上倍率），可由玩家切換 =================
const FX_DIM = { v: (() => { try { const v = +localStorage.getItem('sj_fxdim'); return v >= 0.15 && v <= 1 ? v : 0.4; } catch (e) { return 0.4; } })() };
const _fxMatDim = fxMat; fxMat = function (c, op, map) { const m = _fxMatDim(c, op, map); m.color.multiplyScalar(FX_DIM.v); return m; };
const _glowMatDim = glowMat; glowMat = function (c, op) { const m = _glowMatDim(c, op); m.color.multiplyScalar(FX_DIM.v * 0.85); return m; };
const _flashDim = flash; flash = function (x, z, c, peak, dur, y) { _flashDim(x, z, c, (peak === undefined ? 3 : peak) * FX_DIM.v, dur, y); };
function applyFxDim() { BLOOM.k.value = 0.2 + FX_DIM.v * 0.6; }
function fxDimLabel() { const b = document.getElementById('btnFx'); if (b) b.textContent = TR('✨ 特效 ') + Math.round(FX_DIM.v * 100) + '%'; }
function cycleFxDim() { const steps = [0.25, 0.4, 0.6, 0.8, 1]; FX_DIM.v = steps[(steps.findIndex(s => Math.abs(s - FX_DIM.v) < 0.01) + 1) % steps.length]; try { localStorage.setItem('sj_fxdim', FX_DIM.v); } catch (e) {} applyFxDim(); fxDimLabel(); }
applyFxDim();
// 朝前方推出去的弧形氣勁（連環踢等）：弧面朝 ang 方向
function fxArc(x, z, ang, color, r) {
  const g = new THREE.Group(); g.rotation.y = ang; g.position.set(x, 1.1, z);
  for (const [c, sc, o] of [[color, 1, 0.9], [0xffffff, 0.82, 0.6]]) { const m = new THREE.Mesh(PLANE_GEO, fxMat(c, o, SLASH_TEX)); m.rotation.set(-Math.PI / 2, 0, -1.42); m.scale.setScalar(r * sc); m.userData.o = o; g.add(m); }
  const nx = Math.sin(ang), nz = Math.cos(ang);
  addFx(g, 0.32, (f, k) => { const e = 1 - (1 - k) * (1 - k); g.position.set(x + nx * e * 3.2, 1.1, z + nz * e * 3.2); const s = 0.7 + e * 0.55; g.scale.set(s, s, s); for (const m of g.children) m.material.opacity = m.userData.o * (1 - k * k); });
}

// ================= 九尾天狐：會擺動的九條尾巴、環繞的狐火、飄落的花瓣 =================
function kyubiTails() {
  const g = new THREE.Group(), tails = [], fur = M(0xfffaf4, 0x3a2028), tip = M(0xffd0e8, 0xff5aa8);
  for (let i = 0; i < 9; i++) {
    const yaw = new THREE.Group(); yaw.rotation.y = (i - 4) * 0.36; yaw.position.set(0, 0.12, -0.18);
    const root = new THREE.Group(); root.rotation.x = -0.8 - Math.abs(i - 4) * 0.1; yaw.add(root);
    let parent = root; const segs = [];
    for (let j = 0; j < 7; j++) { const sg = new THREE.Group(); sg.position.y = j ? 0.36 : 0;
      const r = (j < 2 ? 0.15 + j * 0.07 : 0.26 - (j - 2) * 0.03) * (j === 6 ? 0.7 : 1);
      const m = new THREE.Mesh(GEO.sphLow, j >= 4 ? tip : fur); m.scale.set(r, 0.27, r); m.position.y = 0.18; if (j >= 5) m.layers.enable(1); sg.add(m); parent.add(sg); parent = sg; segs.push(sg); }
    tails.push(segs); g.add(yaw);
  }
  g.userData.grow = 0;
  g.userData.update = (t, dt) => { g.userData.grow = Math.min(1, g.userData.grow + dt * 2.2); const k = g.userData.grow, e = 1 - (1 - k) * (1 - k); g.scale.setScalar(0.2 + 0.8 * e);
    tails.forEach((segs, i) => segs.forEach((sg, j) => { sg.rotation.x = (j ? 0.1 : 0) + Math.sin(t * 1.7 + i * 0.7 - j * 0.55) * 0.09; sg.rotation.z = Math.sin(t * 2.1 + i * 1.3 - j * 0.6) * 0.11 * (0.4 + j * 0.2); })); };
  return g;
}
function kyubiAura(scale) {
  const g = new THREE.Group(), flames = [];
  const rune = auraMesh(0xff9ff3, 0.6, 'fox'); rune.rotation.x = -Math.PI / 2; rune.scale.setScalar(scale); rune.position.y = 0.18; rune.userData.spinZ = 0; g.add(rune);
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.2832, f = SHAPES.flame(i % 2 ? 0xff7ad0 : 0x9fd8ff); f.position.set(Math.cos(a) * 2.3, 1.5, Math.sin(a) * 2.3); f.rotation.x = -Math.PI / 2; f.scale.setScalar(0.85); const gl = new THREE.Sprite(glowMat(i % 2 ? 0xff7ad0 : 0x9fd8ff, 0.8)); gl.scale.set(2.2, 2.2, 1); f.add(gl); g.add(f); flames.push(f); }
  g.userData.update = t => flames.forEach((f, i) => { f.position.y = 1.5 + Math.sin(t * 2.4 + i * 0.9) * 0.35; const s = 0.85 + Math.sin(t * 9 + i * 2) * 0.1; f.scale.set(s, s, s * (1 + Math.sin(t * 13 + i) * 0.15)); });
  return g;
}
const PETAL_TEX = canvasTex(64, 64, c => { c.translate(32, 32); const g = c.createRadialGradient(0, 6, 0, 0, 0, 26); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.6, 'rgba(255,190,225,.95)'); g.addColorStop(1, 'rgba(255,150,205,0)'); c.fillStyle = g;
  c.beginPath(); c.moveTo(0, 26); c.bezierCurveTo(-24, 6, -16, -24, 0, -14); c.bezierCurveTo(16, -24, 24, 6, 0, 26); c.fill(); });
function fxPetals(x, z, radius, n) {
  if (FX.length > 240) return;
  for (let i = 0; i < n; i++) { const a = rand(0, 6.2832), r = Math.sqrt(Math.random()) * radius, mat = new THREE.SpriteMaterial({ map: PETAL_TEX, color: 0xffffff, transparent: true, depthWrite: false, rotation: rand(0, 6.28) }); mat.userData.fx = true;
    const s = new THREE.Sprite(mat), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, y0 = rand(2.5, 6), dx = rand(-1.2, 1.2), dz = rand(-0.4, 1.2), sz = rand(0.28, 0.5), sp = rand(-3, 3), ph = rand(0, 6); s.userData.noGlow = true;
    addFx(s, rand(1.6, 2.6), (f, k) => { s.position.set(px + dx * k * 2 + Math.sin(k * 7 + ph) * 0.4, y0 * (1 - k) + 0.2, pz + dz * k * 2); mat.rotation += sp * 0.02; const w = sz * (0.6 + 0.4 * Math.abs(Math.cos(k * 9 + ph))); s.scale.set(w, sz, 1); mat.opacity = k < 0.15 ? k / 0.15 : k > 0.8 ? (1 - k) / 0.2 : 1; }); }
}
