'use strict';
// ================= 視覺強化：柔光粒子、光暈、閃光、氛圍（覆蓋 world.js / game.js 的基本版特效）=================
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
renderer.domElement.style.filter = 'saturate(1.22) contrast(1.06)';
sun.intensity = 1.25; sun.color.set(0xffdfb0);
const rimLight = new THREE.DirectionalLight(0x7fa8ff, 0.4); rimLight.position.set(30, 40, -60); scene.add(rimLight);
(function () { const v = document.createElement('div'); v.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:3;background:radial-gradient(ellipse at 50% 45%,rgba(0,0,0,0) 55%,rgba(8,4,20,.55) 100%)'; document.body.appendChild(v); })();

function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return new THREE.CanvasTexture(c); }
const GLOW_TEX = canvasTex(128, 128, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(255,255,255,.85)'); g.addColorStop(0.45, 'rgba(255,255,255,.25)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); });
const RING_TEX = canvasTex(256, 256, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, w * 0.28, w / 2, w / 2, w / 2);
  g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.55, 'rgba(255,255,255,.12)'); g.addColorStop(0.86, 'rgba(255,255,255,1)'); g.addColorStop(0.93, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); });
const DISC_TEX = canvasTex(128, 128, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(0.7, 'rgba(255,255,255,.8)'); g.addColorStop(0.92, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); });
const PILLAR_TEX = canvasTex(64, 256, (c, w, h) => { const g = c.createLinearGradient(0, h, 0, 0);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  c.globalCompositeOperation = 'destination-in'; for (let i = 0; i < 9; i++) { c.fillStyle = `rgba(255,255,255,${rand(0.45, 1)})`; c.fillRect(i * w / 9, 0, w / 9 + 1, h); } });
const PLANE_GEO = new THREE.PlaneGeometry(2, 2);
function glowMat(color, op = 1) { const m = new THREE.SpriteMaterial({ map: GLOW_TEX, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false }); m.userData.fx = true; return m; }

// ---- 閃光用的點光源池（數量固定，避免重新編譯著色器）----
const FLASH = []; for (let i = 0; i < 4; i++) { const l = new THREE.PointLight(0xffffff, 0, 22, 2); l.userData = { t: 0, dur: 1, peak: 0 }; scene.add(l); FLASH.push(l); }
function flash(x, z, color, peak = 3, dur = 0.35, y = 2.5) {
  peak *= 0.45;
  let l = FLASH[0]; for (const f of FLASH) if (f.intensity < l.intensity) l = f;
  if (l.intensity > peak) return; l.position.set(x, y, z); l.color.set(color); l.userData.t = 0; l.userData.dur = dur; l.userData.peak = peak; l.intensity = peak;
}
function updateFlash(dt) { for (const l of FLASH) if (l.intensity > 0) { const d = l.userData; d.t += dt; l.intensity = Math.max(0, d.peak * (1 - d.t / d.dur)); } }

function fxGlow(x, y, z, color, size, dur = 0.3, op = 0.9) {
  op *= 0.55;
  const s = new THREE.Sprite(glowMat(color, op)); s.position.set(x, y, z);
  addFx(s, dur, (f, k) => { const v = size * (0.5 + k * 0.8); s.scale.set(v, v, 1); s.material.opacity = op * (1 - k * k); });
}
fxRing = function (x, z, r, color, dur = 0.5, y = 0.2, from = 0.15) {
  const m = new THREE.Mesh(PLANE_GEO, fxMat(color, 0.8, RING_TEX)); m.rotation.x = -Math.PI / 2; m.position.set(x, y + 0.02, z);
  addFx(m, dur, (f, k) => { const e = 1 - (1 - k) * (1 - k), s = r * (from + (1 - from) * e); m.scale.set(s, s, s); m.material.opacity = 0.8 * (1 - k * k); });
  if (r >= 5 && from < 0.9) flash(x, z, color, 2.2, dur * 0.8);
};
fxDisc = function (x, z, r, color, dur = 0.5, op = 0.5) {
  const m = new THREE.Mesh(PLANE_GEO, fxMat(color, op, DISC_TEX)); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.15, z); m.scale.setScalar(r);
  addFx(m, dur, (f, k) => { m.material.opacity = op * (1 - k); });
};
fxBurst = function (x, y, z, color, n = 10, spd = 6, size = 0.2, dur = 0.6) {
  if (FX.length > 280) return;
  const g = new THREE.Group(), mat = glowMat(color), sz = size * 3.4;
  for (let i = 0; i < n; i++) { const s = new THREE.Sprite(mat); s.scale.set(sz, sz, 1);
    s.userData.v = V3(rand(-1, 1), rand(0.1, 1.3), rand(-1, 1)).normalize().multiplyScalar(spd * rand(0.35, 1)); g.add(s); }
  g.position.set(x, y, z);
  addFx(g, dur, (f, k, dt) => { for (const s of g.children) { s.position.addScaledVector(s.userData.v, dt); s.userData.v.y -= 8 * dt; s.userData.v.multiplyScalar(1 - 1.5 * dt); const v = sz * (1 - k * 0.8); s.scale.set(v, v, 1); } mat.opacity = 1 - k * k; });
  if (n >= 6) fxGlow(x, y, z, color, size * 14 + n * 0.12, 0.22, 0.8);
  if (n >= 14) flash(x, z, color, 3, 0.35);
};
fxPillar = function (x, z, color, r, h, dur = 0.5) {
  const m = new THREE.Mesh(GEO.tube, fxMat(color, 0.7, PILLAR_TEX)); m.position.set(x, h / 2, z); m.scale.set(r, h, r);
  addFx(m, dur, (f, k) => { m.material.opacity = 0.7 * (1 - k); const s = r * (1 + k * 0.25); m.scale.set(s, h * (1 + k * 0.2), s); m.position.y = h * (1 + k * 0.2) / 2; m.rotation.y += 0.05; });
  fxGlow(x, 0.6, z, color, r * 4, dur, 0.7); fxDisc(x, z, r * 1.5, color, dur, 0.3); flash(x, z, color, 2.5, dur);
};
const _fxBeam = fxBeam;
fxBeam = function (a, b, color, dur = 0.25, w = 0.09) {
  _fxBeam(a, b, 0xffffff, dur, w * 0.45); _fxBeam(a, b, color, dur, w * 1.6);
  fxGlow(b.x, b.y, b.z, color, 2.2 + w * 8, dur + 0.05); if (w >= 0.1) flash(b.x, b.z, color, 2, dur + 0.1, b.y + 1);
};
const _fxSlash = fxSlash;
fxSlash = function (x, z, ang, color, r = 1.8) { _fxSlash(x, z, ang, color, r); _fxSlash(x, z, ang + 0.25, 0xffffff, r * 0.82); fxGlow(x, 1.1, z, color, r * 1.6, 0.2, 0.5); };

// ---- 投射物：加上光暈與拖尾 ----
const _spawnProj = spawnProj;
spawnProj = function (o) {
  _spawnProj(o); const p = PROJ[PROJ.length - 1];
  if (!o.arrow) { const s = new THREE.Sprite(glowMat(o.color, 0.9)); s.scale.set(5, 5, 1); p.m.add(s); }
  p.trailC = o.color; p.trailS = o.arrow ? 0.45 : (o.size || 0.25) * 3.2;
};
const _updateProj = updateProj;
updateProj = function (dt) {
  _updateProj(dt);
  if (FX.length > 220) return;
  for (const p of PROJ) if (p.m.visible) { const s = new THREE.Sprite(glowMat(p.trailC, 0.55)), z = p.trailS; s.position.copy(p.m.position);
    addFx(s, 0.22, (f, k) => { const v = z * (1 - k * 0.7); s.scale.set(v, v, 1); s.material.opacity = 0.55 * (1 - k); }); }
};

// ---- 氛圍：世界樹的光點、裂隙的餘燼、光暈 ----
const MOTES = [];
function makeMotes(n, cx, cz, rad, hMax, color, size) {
  const pos = new Float32Array(n * 3), seed = [];
  for (let i = 0; i < n; i++) { const a = rand(0, 6.28), r = Math.sqrt(Math.random()) * rad; pos[i * 3] = cx + Math.cos(a) * r; pos[i * 3 + 1] = rand(0.5, hMax); pos[i * 3 + 2] = cz + Math.sin(a) * r; seed.push(rand(0, 6.28)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ map: GLOW_TEX, color, size, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true }));
  p.frustumCulled = false; scene.add(p); MOTES.push({ p, pos, seed, hMax });
}
makeMotes(140, CORE_POS.x, CORE_POS.z, 26, 16, 0x8fffe0, 0.9);
for (const pt of PATHS) makeMotes(60, pt[0][0], pt[0][1], 14, 12, 0xc060ff, 1.0);
makeMotes(160, 0, 0, 85, 7, 0xfff0b0, 0.45);
function updateAmbient(dt, t) {
  for (const m of MOTES) { const a = m.pos; for (let i = 0; i < m.seed.length; i++) { a[i * 3 + 1] += dt * (0.35 + 0.3 * Math.sin(m.seed[i])); a[i * 3] += Math.sin(t * 0.6 + m.seed[i]) * dt * 0.4; if (a[i * 3 + 1] > m.hMax) a[i * 3 + 1] = 0.3; }
    m.p.geometry.attributes.position.needsUpdate = true; }
  updateFlash(dt);
}
(function halos() {
  const halo = (x, y, z, color, s, op) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW_TEX, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false })); sp.position.set(x, y, z); sp.scale.set(s, s, 1); scene.add(sp); return sp; };
  halo(CORE_POS.x, 13, CORE_POS.z, 0x6ff5d8, 22, 0.16); halo(CORE_POS.x, 19.5, CORE_POS.z, 0xffe080, 6, 0.45);
  for (const p of PATHS) halo(p[0][0], 6, p[0][1] - 3, 0xa040ff, 22, 0.3);
})();
