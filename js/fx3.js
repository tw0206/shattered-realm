'use strict';
// ================= 第二輪視覺強化：泛光、符文法陣、能量護盾、命中火花 =================
const RUNE_TEX = canvasTex(512, 512, (c, w) => { const m = w / 2; c.translate(m, m); c.strokeStyle = '#fff'; c.shadowColor = '#fff'; c.shadowBlur = 14; c.lineCap = 'round';
  const circ = (r, lw) => { c.lineWidth = lw; c.beginPath(); c.arc(0, 0, r, 0, 6.2832); c.stroke(); };
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 240); g.addColorStop(0, 'rgba(255,255,255,.10)'); g.addColorStop(0.8, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 240, 0, 6.2832); c.fill();
  circ(236, 6); circ(216, 2); circ(150, 3); circ(60, 2);
  c.lineWidth = 3; for (let i = 0; i < 36; i++) { const a = i / 36 * 6.2832, r0 = i % 3 ? 222 : 216; c.beginPath(); c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); c.lineTo(Math.cos(a) * 232, Math.sin(a) * 232); c.stroke(); }
  for (let k = 0; k < 2; k++) { c.beginPath(); for (let i = 0; i <= 3; i++) { const a = i / 3 * 6.2832 + k * Math.PI / 3 - Math.PI / 2; c.lineTo(Math.cos(a) * 150, Math.sin(a) * 150); } c.stroke(); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832; c.save(); c.translate(Math.cos(a) * 184, Math.sin(a) * 184); circ(15, 2.5); c.rotate(a); c.beginPath(); c.moveTo(-8, 0); c.lineTo(8, 0); c.moveTo(0, -8); c.lineTo(0, 8); c.stroke(); c.restore(); } });
// 持續型光環：旋轉的符文法陣（取代原本的硬邊圓環）
function auraMesh(color, op) { const m = new THREE.Mesh(PLANE_GEO, fxMat(color, Math.min(0.5, op * 0.5), RUNE_TEX)); m.userData.spinZ = 0.5; return m; }
function fxRune(x, z, r, color, dur = 0.8) {
  const m = new THREE.Mesh(PLANE_GEO, fxMat(color, 1, RUNE_TEX)); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.14, z);
  addFx(m, dur, (f, k, dt) => { const s = r * (0.55 + 0.45 * Math.min(1, k * 4)); m.scale.set(s, s, s); m.rotation.z += dt * 2.5; m.material.opacity = 0.55 * (k < 0.6 ? 1 : (1 - k) / 0.4); });
}
// 能量護盾：邊緣發光、中間透明，表面有流動的波紋
const SHIELDS = new Set();
function shieldMesh(color) {
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(color) }, t: { value: 0 } },
    vertexShader: 'varying vec3 vN;varying vec3 vV;varying vec3 vP;void main(){vP=position;vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
    fragmentShader: 'uniform vec3 c;uniform float t;varying vec3 vN;varying vec3 vV;varying vec3 vP;void main(){float f=pow(1.-abs(dot(vN,vV)),2.2);float w=.5+.5*sin(vP.y*9.-t*4.+sin(vP.x*6.+t)*1.5);float a=f*.6+w*.05+.02;gl_FragColor=vec4(c*(.6+f*.5),a);}' });
  mat.userData.fx = true; const m = new THREE.Mesh(GEO.sph, mat); SHIELDS.add(m); return m;
}

// ---- 讓特效物件進入「發光圖層」----
const GLOW_LAYER = 1, glowOn = o => o.traverse(c => { if (!c.userData.noGlow && !(c.material && c.material.userData.solid)) c.layers.enable(GLOW_LAYER); });
const _addFx2 = addFx; addFx = function (obj, dur, update, onEnd) { glowOn(obj); return _addFx2(obj, dur, update, onEnd); };
const _addBuff2 = addBuff; addBuff = function (u, b) { if (b.mesh) glowOn(b.mesh); return _addBuff2(u, b); };
const _spawnProj2 = spawnProj; spawnProj = function (o) { _spawnProj2(o); glowOn(PROJ[PROJ.length - 1].m); };
const _enemyModel2 = enemyModel; enemyModel = function (t, c) { const r = _enemyModel2(t, c); r.root.traverse(o => { if (o.material === EYE_MAT) o.layers.enable(GLOW_LAYER); }); return r; };
const _towerModel2 = towerModel; towerModel = function (t) { const r = _towerModel2(t); glowOn(r.head); return r; };
glowOn(coreCrystal); glowOn(coreRing); for (const r of RIFTS) glowOn(r.parent); for (const m of MOTES) glowOn(m.p);

// ---- 施法時腳下出現符文法陣；普攻命中有火花 ----
const _doCast2 = doCast; doCast = function (h, slot, sk, L, x, z) { _doCast2(h, slot, sk, L, x, z); const col = HEROES[h.key].color;
  fxRune(h.x, h.z, sk.ult ? 4 : 2.4, col, sk.ult ? 1.2 : 0.8); if (sk.ult) { fxPillar(h.x, h.z, col, 1.2, 7, 0.5); G.shake = Math.max(G.shake, 0.25); } };
const _attackHit2 = attackHit; attackHit = function (u, t) { _attackHit2(u, t);
  if (t.onScreen === false || FX.length > 200) return; const y = (t.height || 2) * 0.5;
  if (u.kind === 'hero') { if (u.key === 'yanqiu') return;   // 晏秋聲的普攻有自己的命中特效（槍花），不用通用的白色刀光
    fxBurst(t.x, y, t.z, u.proj || 0xffe6b0, 4, 5, 0.13, 0.3); if (!u.proj) fxSlash(t.x, t.z, u.face + rand(-0.6, 0.6), 0xffffff, 1.5); }
  else if (t.kind === 'hero') fxBurst(t.x, y, t.z, 0xff5050, 3, 4, 0.12, 0.25); };

// ---- 流星：火焰拖尾與焦痕 ----
meteor = function (src, x, z, dmg) {
  const m = new THREE.Sprite(glowMat(0xffb060, 1)); m.scale.set(4.5, 4.5, 1); const sx = x - 7, sz = z - 5;
  fxRing(x, z, 3, 0xff5020, 0.55, 0.15, 1);
  addFx(m, 0.55, (f, k) => { m.position.set(sx + (x - sx) * k, 24 * (1 - k), sz + (z - sz) * k);
    const s = new THREE.Sprite(glowMat(k < 0.5 ? 0xff7020 : 0xffa040, 0.7)); s.position.copy(m.position); addFx(s, 0.35, (g, q) => { const v = 3.2 * (1 - q); s.scale.set(v, v, 1); s.material.opacity = 0.7 * (1 - q); }); }, () => {
    for (const e of enemiesInRadius(x, z, 3)) damage(src, e, dmg, true);
    fxRing(x, z, 3.4, 0xff8030, 0.5); fxBurst(x, 0.5, z, 0xffa040, 14, 9, 0.3, 0.7); fxPillar(x, z, 0xff6020, 1.2, 5, 0.35); G.shake = Math.max(G.shake, 0.3); sfx('boom2');
    const sc = new THREE.Mesh(PLANE_GEO, new THREE.MeshBasicMaterial({ map: GLOW_TEX, color: 0x000000, transparent: true, opacity: 0.55, depthWrite: false })); sc.material.userData.fx = true; sc.userData.noGlow = true;
    sc.rotation.x = -Math.PI / 2; sc.position.set(x, 0.06, z); sc.scale.setScalar(3.2); addFx(sc, 4, (g, q) => { sc.material.opacity = 0.55 * (1 - q * q); }); });
};

// ---- 泛光後製：只把發光圖層畫到小張貼圖、模糊後疊回畫面 ----
const BLOOM = (() => {
  const mkRT = () => new THREE.WebGLRenderTarget(Math.max(2, innerWidth >> 2), Math.max(2, innerHeight >> 2), { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat });
  let a = mkRT(), b = mkRT();
  const vs = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const blur = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null }, d: { value: new THREE.Vector2() } }, vertexShader: vs,
    fragmentShader: 'uniform sampler2D t;uniform vec2 d;varying vec2 vUv;void main(){vec3 c=texture2D(t,vUv).rgb*.227;c+=(texture2D(t,vUv+d*1.385).rgb+texture2D(t,vUv-d*1.385).rgb)*.316;c+=(texture2D(t,vUv+d*3.231).rgb+texture2D(t,vUv-d*3.231).rgb)*.070;gl_FragColor=vec4(c,1.);}' });
  const comp = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending, uniforms: { t: { value: null }, k: { value: 0.95 } }, vertexShader: vs,
    fragmentShader: 'uniform sampler2D t;uniform float k;varying vec2 vUv;void main(){gl_FragColor=vec4(texture2D(t,vUv).rgb*k,1.);}' });
  const qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), blur); quad.frustumCulled = false; qs.add(quad);
  const pass = (src, dst, dx, dy) => { quad.material = blur; blur.uniforms.t.value = src.texture; blur.uniforms.d.value.set(dx, dy); renderer.setRenderTarget(dst); renderer.render(qs, qc); };
  addEventListener('resize', () => { a.dispose(); b.dispose(); a = mkRT(); b = mkRT(); });
  return { on: true, k: comp.uniforms.k, render(t) {
    for (const s of SHIELDS) { if (!s.parent) SHIELDS.delete(s); else s.material.uniforms.t.value = t; }
    if (!this.on) return;
    const bg = scene.background; scene.background = null; camera.layers.set(GLOW_LAYER);
    renderer.setRenderTarget(a); renderer.clear(); renderer.render(scene, camera);
    camera.layers.set(0); scene.background = bg;
    pass(a, b, 1 / a.width, 0); pass(b, a, 0, 1 / a.height); pass(a, b, 2.2 / a.width, 0); pass(b, a, 0, 2.2 / a.height);
    renderer.autoClear = false; quad.material = comp; comp.uniforms.t.value = a.texture; renderer.setRenderTarget(null); renderer.render(qs, qc); renderer.autoClear = true;
  } };
})();
