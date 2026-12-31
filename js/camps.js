'use strict';
// ================= 野怪營地、素材、專屬武器、素材裝備 =================
const MATS = {
  fang: { name: TR('狼牙'), icon: '🦷', from: TR('野狼營地') },
  bark: { name: TR('古樹精華'), icon: '🪵', from: TR('樹精營地') },
  crystal: { name: TR('魔晶石'), icon: '💠', from: TR('晶岩魔像營地') },
  scale: { name: TR('龍鱗'), icon: '🐲', from: TR('炎龍巢穴') },
  core: { name: TR('虛蝕核心'), icon: '🟣', from: TR('每 5 波的首領') },
};
// 野怪：打死後過一段時間整個營地會重生；強度隨目前波數提高
const CAMP_TYPES = {
  wolf: { name: TR('野狼'), label: TR('野狼營地'), n: 3, hp: 230, dmg: 15, armor: 1, speed: 5.4, atkInt: 1.0, range: 1.0, radius: 0.75, height: 2.0, bounty: 9, xp: 30, drop: 'fang', dropP: 0.45, respawn: 50, color: '#b9b0a0' },
  treant: { name: TR('古樹精'), label: TR('樹精營地'), n: 1, hp: 1100, dmg: 34, armor: 5, speed: 2.6, atkInt: 1.7, range: 1.6, radius: 1.4, height: 6.2, bounty: 40, xp: 150, drop: 'bark', dropP: 1, respawn: 80, color: '#5fae54' },
  golem: { name: TR('晶岩魔像'), label: TR('晶岩魔像營地'), n: 1, hp: 1500, dmg: 42, armor: 9, speed: 2.4, atkInt: 1.9, range: 1.7, radius: 1.5, height: 4.6, bounty: 55, xp: 190, drop: 'crystal', dropP: 1, respawn: 80, magicRes: 0.3, color: '#7fd0ff' },
  dragon: { name: TR('炎龍'), label: TR('炎龍巢穴'), n: 1, hp: 5200, dmg: 85, armor: 8, speed: 3.2, atkInt: 1.6, range: 2.4, radius: 2.6, height: 6.6, bounty: 260, xp: 700, drop: 'scale', dropP: 1, respawn: 150, magicRes: 0.25, dragon: true, color: '#ff6a3a' },
};
const CAMPS = CAMP_POS.map((p, i) => ({ id: i, x: p[0], z: p[1], type: p[2], units: [], timer: 0, alive: false }));

// ---------- 野怪模型（程式生成）----------
// 共用的小工具：兩點之間接一節由粗到細的肢體、發光的光暈、「這一下攻擊剛出手」的判斷、從地面竄出來又縮回去的尖刺
function campSeg(a, b, r, mat) { const m = new THREE.Mesh(GEO.taper, mat), A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A); m.position.copy(A).add(B).multiplyScalar(0.5); m.scale.set(r, d.length() * 1.08, r); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m; }
function campSpr(par, col, op, x, y, z, sc) { if (typeof glowMat !== 'function') return null; const q = new THREE.Sprite(glowMat(col, op)); q.position.set(x, y, z); q.scale.set(sc, sc, 1); par.add(q); return q; }
function campHit(u) { const h = u.swingT > 0 && !(u._sw > 0) && u.target && u.x !== undefined; u._sw = u.swingT; return h; }
function campSpikes(x, z, n, r, col, h, glowing) {
  if (FX.length > 220) return; const g = new THREE.Group(), mat = glowing ? fxMat(col, 0.95) : M(col), a0 = Math.random() * 6.28; g.position.set(x, 0, z);
  for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.2832, d = r * (0.25 + Math.random() * 0.75), c = mk(GEO.cone6, mat, Math.sin(a) * d, 0, Math.cos(a) * d, 0.2 + Math.random() * 0.12, 0.01, 0.2 + Math.random() * 0.12); c.userData.h = h * (0.55 + Math.random() * 0.6); c.rotation.set(Math.cos(a) * 0.35, 0, -Math.sin(a) * 0.35); g.add(c); }
  addFx(g, 0.62, (f, k) => { const e = k < 0.2 ? k / 0.2 : 1 - (k - 0.2) / 0.8; for (const c of g.children) { c.scale.y = Math.max(0.01, c.userData.h * e); c.position.y = c.userData.h * e * 0.45; } if (glowing) mat.opacity = 0.95 * Math.min(1, e * 1.6); });
}
function wolfModel() {
  // 野狼：壓低身子的大灰狼——厚實的前胸、頸背一排豎起的鬃毛、會張開的嘴與獠牙、發亮的黃眼
  const root = new THREE.Group(), body = new THREE.Group(), fur = M(0x15181d), light = M(0x383c44), mane = M(0x06070a), bone = M(0xd8d0bc), eye = M(0xffd23e, 0xffa000), legs = [];
  root.add(body); body.scale.setScalar(1.3);
  body.add(mk(GEO.sph, fur, 0, 0.92, 0.32, 0.36, 0.38, 0.5), mk(GEO.sph, fur, 0, 0.86, -0.3, 0.28, 0.3, 0.5), mk(GEO.sph, light, 0, 0.74, 0.25, 0.26, 0.24, 0.45), mk(GEO.sph, fur, 0, 0.9, -0.62, 0.27, 0.29, 0.3));
  for (let i = 0; i < 6; i++) { const sp = mk(GEO.cone6, mane, 0, 1.3 - i * 0.035, 0.6 - i * 0.2, 0.09, 0.34 - i * 0.03, 0.12); sp.rotation.x = -0.6; body.add(sp); }
  const neck = new THREE.Group(); neck.position.set(0, 1.0, 0.68); body.add(neck); neck.add(campSeg([0, 0, 0], [0, 0.16, 0.34], 0.27, fur), mk(GEO.sph, mane, 0, 0.12, 0.05, 0.3, 0.3, 0.26));
  const head = new THREE.Group(); head.position.set(0, 0.2, 0.42); neck.add(head);
  const snout = mk(GEO.taper, fur, 0, -0.04, 0.4, 0.14, 0.42, 0.12); snout.rotation.x = Math.PI / 2;
  head.add(mk(GEO.sph, fur, 0, 0, 0.05, 0.24, 0.22, 0.26), snout, mk(GEO.sph, mane, 0, 0.0, 0.62, 0.06, 0.05, 0.05), mk(GEO.sph, eye, -0.13, 0.08, 0.22, 0.045, 0.03, 0.05), mk(GEO.sph, eye, 0.13, 0.08, 0.22, 0.045, 0.03, 0.05));
  for (const sx of [-1, 1]) { const ear = mk(GEO.cone6, mane, sx * 0.15, 0.27, -0.06, 0.08, 0.26, 0.06); ear.rotation.set(-0.25, 0, sx * -0.25); const fang = mk(GEO.cone6, bone, sx * 0.07, -0.16, 0.5, 0.025, 0.13, 0.025); fang.rotation.x = Math.PI; head.add(ear, fang); campSpr(head, 0xffc030, 0.8, sx * 0.13, 0.08, 0.26, 0.26); }
  const jaw = new THREE.Group(); jaw.position.set(0, -0.1, 0.12); head.add(jaw); jaw.add(mk(GEO.box, mane, 0, -0.03, 0.25, 0.16, 0.06, 0.42), mk(GEO.cone6, bone, -0.06, 0.04, 0.4, 0.02, 0.09, 0.02), mk(GEO.cone6, bone, 0.06, 0.04, 0.4, 0.02, 0.09, 0.02));
  const tail = []; let tp = body; for (let i = 0; i < 4; i++) { const g = new THREE.Group(); g.position.set(0, i ? 0 : 1.0, i ? -0.22 : -0.85); g.add(mk(GEO.sph, i > 1 ? mane : fur, 0, 0, -0.12, 0.13 - i * 0.015, 0.13 - i * 0.015, 0.2)); tp.add(g); tp = g; tail.push(g); }
  for (const sz of [1, -1]) for (const sx of [-1, 1]) { const g = new THREE.Group(), hind = sz < 0; g.position.set(sx * 0.2, hind ? 0.78 : 0.82, hind ? -0.55 : 0.42);
    const J = hind ? [[0, 0, 0], [0, -0.3, 0.12], [0, -0.56, -0.12], [0, -0.78, -0.04]] : [[0, 0, 0], [0, -0.34, -0.06], [0, -0.62, 0.04], [0, -0.8, 0.06]];
    g.add(campSeg(J[0], J[1], hind ? 0.15 : 0.12, fur), campSeg(J[1], J[2], 0.085, fur), campSeg(J[2], J[3], 0.06, mane), mk(GEO.sph, mane, 0, J[3][1] - 0.02, J[3][2] + 0.06, 0.08, 0.05, 0.11)); body.add(g); legs.push(g); }
  return { root, anim(u, dt) { if (u.moving) u.walkPh += dt * 14; const ph = u.walkPh || 0, run = u.moving ? 1 : 0, bite = u.swingT > 0 ? Math.sin((1 - u.swingT / 0.3) * Math.PI) : 0, t = G.t * 2 + u.id;
    legs.forEach((l, i) => { l.rotation.x = run * Math.sin(ph + (i < 2 ? 0 : 2.6) + (i % 2) * 0.5) * 0.75 - (i < 2 ? bite * 0.6 : -bite * 0.3); });
    // 撲咬往前衝多遠要看離目標多近：鼻尖（離身體中心約 2.25）最多只碰到目標的身體表面，貼得太近時身體還會往後縮，頭才不會穿進英雄身體裡
    let rest = 0, lunge = 0.75; { const tg = u.target; if (tg && tg.alive) { const gap = Math.hypot(tg.x - u.x, tg.z - u.z) - (tg.radius || 0.7) * 0.6 - 2.25; lunge = clamp(gap, -1.1, 0.75); rest = clamp(gap - 0.3, -1.1, 0); } }
    body.position.set(0, run * Math.abs(Math.sin(ph)) * 0.1 + bite * 0.22, rest + bite * (lunge - rest)); body.rotation.x = run * Math.sin(ph) * 0.06 - bite * 0.22;
    neck.rotation.x = (u.target ? 0.1 : -0.12) + Math.sin(t) * 0.04 - bite * 0.2; jaw.rotation.x = (u.target ? 0.18 : 0.04) + bite * 0.7;
    tail.forEach((g, i) => { g.rotation.y = Math.sin(t * (u.target ? 3 : 1.4) + i * 0.7) * 0.2; g.rotation.x = i ? 0.1 : (u.moving ? 0.15 : -0.5); });
    if (campHit(u)) { const tg = u.target, ang = Math.atan2(tg.x - u.x, tg.z - u.z); fxSlash(tg.x, tg.z, ang + 0.5, 0xe8f2ff, 1.3); fxSlash(tg.x, tg.z, ang - 0.5, 0xe8f2ff, 1.3); fxBurst(tg.x, 1, tg.z, 0xff5040, 4, 4, 0.1, 0.3); } } };
}
function treantModel() {
  // 古樹精：扭曲的老樹幹、抓地的樹根當腳、兩條有手肘的粗枝手臂、樹洞裡發綠光的眼睛，樹冠周圍有螢光飄動
  const root = new THREE.Group(), body = new THREE.Group(), bark = M(0x1f1308), dark = M(0x0c0703), leaf = M(0x0e3a12), leaf2 = M(0x1d4c16), moss = M(0x26380f), eye = M(0xb8ff60, 0x80ff20), arms = [], crown = new THREE.Group(), motes = [];
  root.add(body); body.scale.setScalar(1.15);
  const TP = [[0, 0.3, 0], [0.12, 1.3, 0.05], [-0.08, 2.3, -0.05], [0.05, 3.2, 0.05]]; for (let k = 0; k < 3; k++) body.add(campSeg(TP[k], TP[k + 1], 0.85 - k * 0.14, bark), mk(GEO.sph, bark, TP[k + 1][0], TP[k + 1][1], TP[k + 1][2], 0.62 - k * 0.1));
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832 + 0.3, r = 1.25 + (i % 2) * 0.35; body.add(campSeg([Math.sin(a) * 0.45, 0.7, Math.cos(a) * 0.45], [Math.sin(a) * r, 0.05, Math.cos(a) * r], 0.3, i % 2 ? dark : bark)); }
  body.add(mk(GEO.sph, dark, -0.3, 2.35, 0.55, 0.19, 0.24, 0.12), mk(GEO.sph, dark, 0.3, 2.35, 0.55, 0.19, 0.24, 0.12), mk(GEO.sph, eye, -0.3, 2.33, 0.62, 0.08, 0.1, 0.06), mk(GEO.sph, eye, 0.3, 2.33, 0.62, 0.08, 0.1, 0.06), mk(GEO.sph, dark, 0, 1.75, 0.62, 0.34, 0.2, 0.14),
    mk(GEO.sph, moss, 0.5, 1.4, 0.35, 0.3, 0.4, 0.2), mk(GEO.sph, moss, -0.45, 2.9, -0.3, 0.35, 0.3, 0.3), mk(GEO.cone6, dark, 0.55, 3.3, -0.2, 0.12, 0.9, 0.12), mk(GEO.cone6, dark, -0.6, 3.1, 0.2, 0.1, 0.7, 0.1));
  for (let k = 0; k < 3; k++) { const th = mk(GEO.cone6, bark, (k - 1) * 0.16, 1.64, 0.7, 0.05, 0.16, 0.05); th.rotation.x = Math.PI; body.add(th); }
  for (const sx of [-1, 1]) campSpr(body, 0x9cff40, 0.85, sx * 0.3, 2.33, 0.72, 0.6);
  crown.position.set(0, 3.6, 0); body.add(crown);
  for (const [x, y, z, r, m] of [[0, 0.7, 0, 1.55, leaf], [1.0, 0.25, 0.3, 1.0, leaf2], [-1.05, 0.35, -0.2, 1.1, leaf], [0.2, 0.3, -1.0, 0.95, leaf2], [-0.3, 0.2, 1.0, 0.9, leaf], [0.5, 1.5, -0.2, 0.8, leaf2], [-0.6, 1.35, 0.3, 0.75, leaf]]) crown.add(mk(GEO.dode, m, x, y, z, r));
  for (let i = 0; i < 5; i++) { const q = campSpr(root, 0xaaff60, 0.8, 0, 0, 0, 0.28); if (q) motes.push(q); }
  for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(s * 0.7, 2.75, 0.05);
    g.add(campSeg([0, 0, 0], [s * 0.75, -0.75, 0.15], 0.32, bark), mk(GEO.sph, bark, s * 0.75, -0.75, 0.15, 0.28), campSeg([s * 0.75, -0.75, 0.15], [s * 0.95, -1.9, 0.55], 0.26, bark), mk(GEO.sph, dark, s * 0.95, -1.95, 0.55, 0.34), mk(GEO.dode, leaf2, s * 0.6, -0.3, -0.15, 0.4));
    for (let k = -1; k <= 1; k++) { const f = mk(GEO.cone6, dark, s * 0.95 + k * 0.16, -2.35, 0.6 - Math.abs(k) * 0.05, 0.07, 0.55, 0.07); f.rotation.set(Math.PI, 0, k * 0.25); g.add(f); } body.add(g); arms.push(g); }
  return { root, anim(u, dt) { const t = G.t * 1.5 + u.id, sw = u.swingT > 0 ? Math.sin((1 - u.swingT / 0.3) * Math.PI) : 0; if (u.moving) u.walkPh += dt * 5; const wk = u.moving ? Math.sin(u.walkPh) : 0;
    body.rotation.z = Math.sin(t) * 0.035 + wk * 0.07; body.rotation.x = sw * 0.22; body.position.y = Math.abs(wk) * 0.12;
    arms.forEach((a, i) => { a.rotation.x = sw > 0 ? -2.3 * sw + 0.5 * sw * sw : Math.sin(t + i * 2) * 0.14 + (i ? -wk : wk) * 0.3; a.rotation.z = (i ? 1 : -1) * (0.05 + Math.sin(t * 0.7 + i) * 0.04); });
    crown.rotation.y = Math.sin(t * 0.6) * 0.08; crown.rotation.z = Math.sin(t * 1.3) * 0.04 - wk * 0.05; crown.scale.setScalar(1 + Math.sin(t * 2) * 0.015 + sw * 0.05);
    motes.forEach((q, i) => { const a = t * 0.5 + i * 1.257, r = 2.0 + Math.sin(t * 0.8 + i) * 0.5; q.position.set(Math.sin(a) * r, 4.2 + Math.sin(t * 1.1 + i * 2) * 1.1, Math.cos(a) * r); q.material.opacity = 0.45 + Math.sin(t * 3 + i * 1.7) * 0.35; });
    if (campHit(u)) { const tg = u.target; u._slam = { x: tg.x, z: tg.z, t: G.t + 0.13 }; }
    if (u._slam && G.t >= u._slam.t) { const q = u._slam; u._slam = null; campSpikes(q.x, q.z, 6, 1.5, 0x1f1308, 1.7, false); fxRing(q.x, q.z, 2.6, 0x7fd050, 0.45); fxBurst(q.x, 1, q.z, 0x6fcf40, 10, 6, 0.16, 0.6); if (typeof flash === 'function') flash(q.x, q.z, 0x80ff40, 1.6, 0.25); } } };
}
function golemModel() {
  // 晶岩魔像：寬肩窄腰的岩石巨人，胸口嵌著一顆會搏動的晶核，肩背長出水晶簇，巨大的前臂拖在身側
  const root = new THREE.Group(), body = new THREE.Group(), rock = M(0x23262c), dark = M(0x101216), lite = M(0x363b45), cry = M(0x58c8ff, 0x0c5a96), arms = [], legs = [], shards = [];
  root.add(body); body.scale.setScalar(1.18);
  body.add(mk(GEO.dode, rock, 0, 2.25, 0, 1.3, 1.05, 0.95), mk(GEO.dode, dark, 0, 1.35, 0, 0.8, 0.6, 0.65), mk(GEO.dode, lite, 0, 2.5, 0.35, 0.95, 0.7, 0.6), mk(GEO.dode, dark, 0, 3.15, 0.15, 0.48, 0.42, 0.45), mk(GEO.box, dark, 0, 3.3, 0.3, 0.7, 0.14, 0.4),
    mk(GEO.box, cry, 0, 3.14, 0.56, 0.42, 0.07, 0.06));
  const core = mk(GEO.octa, cry, 0, 2.3, 0.92, 0.36, 0.5, 0.2); body.add(core); const coreGlow = campSpr(body, 0x60d0ff, 0.7, 0, 2.3, 1.05, 2.4); campSpr(body, 0x9fe8ff, 0.5, 0, 3.14, 0.66, 0.7);
  for (const [x, y, z, r, h, rx, rz] of [[0.75, 3.3, -0.35, 0.2, 1.1, -0.35, -0.45], [1.05, 3.05, -0.1, 0.15, 0.75, -0.2, -0.8], [-0.8, 3.3, -0.3, 0.22, 1.25, -0.3, 0.4], [-1.1, 3.0, -0.05, 0.14, 0.7, -0.1, 0.85], [0.1, 3.2, -0.75, 0.2, 1.0, -0.8, 0.1], [-0.35, 2.7, -0.9, 0.16, 0.8, -1.1, 0.2], [0.4, 2.6, -0.9, 0.14, 0.7, -1.2, -0.2]]) { const c = mk(GEO.cone6, cry, x, y, z, r, h, r); c.rotation.set(rx, 0, rz); body.add(c); }
  for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(s * 1.3, 2.75, 0); g.add(mk(GEO.dode, rock, s * 0.15, 0.05, 0, 0.72, 0.62, 0.68), mk(GEO.dode, dark, s * 0.3, -0.75, 0.05, 0.42, 0.55, 0.42), mk(GEO.dode, lite, s * 0.4, -1.75, 0.2, 0.7, 0.85, 0.68), mk(GEO.dode, dark, s * 0.4, -2.45, 0.3, 0.52, 0.4, 0.55));
    for (let k = -1; k <= 1; k++) { const c = mk(GEO.cone6, cry, s * 0.4 + k * 0.26, -2.5, 0.75, 0.11, 0.42, 0.11); c.rotation.x = 1.45; g.add(c); } body.add(g); arms.push(g);
    const l = new THREE.Group(); l.position.set(s * 0.5, 1.15, 0); l.add(mk(GEO.dode, rock, 0, -0.35, 0, 0.42, 0.5, 0.42), mk(GEO.dode, dark, 0, -0.9, 0.08, 0.5, 0.32, 0.6)); body.add(l); legs.push(l); }
  for (let i = 0; i < 4; i++) { const c = mk(GEO.octa, cry, 0, 0, 0, 0.13, 0.26, 0.13); root.add(c); shards.push(c); }
  const ground = typeof GLOW_TEX !== 'undefined' ? new THREE.Mesh(new THREE.PlaneGeometry(1, 1), fxMat(0x40b8ff, 0.2, GLOW_TEX)) : null; if (ground) { ground.rotation.x = -Math.PI / 2; ground.position.y = 0.1; ground.scale.set(6, 6, 1); root.add(ground); }
  if (typeof glowOn === 'function') body.traverse(o => { if (o.isMesh && o.material === cry) glowOn(o); });
  return { root, anim(u, dt) { if (u.moving) u.walkPh += dt * 5.5; const wk = u.moving ? Math.sin(u.walkPh) : 0, sw = u.swingT > 0 ? Math.sin((1 - u.swingT / 0.3) * Math.PI) : 0, t = G.t * 2 + u.id, pulse = 0.6 + Math.sin(t * (u.target ? 2.5 : 1)) * 0.25 + sw * 0.5;
    arms.forEach((a, i) => { a.rotation.x = sw > 0 ? -2.2 * sw : (i ? -wk : wk) * 0.35; a.rotation.z = (i ? 1 : -1) * 0.06; }); legs.forEach((l, i) => l.rotation.x = (i ? wk : -wk) * 0.45);
    body.position.y = Math.abs(wk) * 0.14; body.rotation.z = wk * 0.05; body.rotation.x = sw * 0.25; core.rotation.y = t * 0.8; core.scale.set(0.36 + pulse * 0.06, 0.5 + pulse * 0.08, 0.2);
    if (coreGlow) { coreGlow.material.opacity = pulse * 0.42; coreGlow.scale.setScalar(1.5 + pulse * 0.9); } if (ground) ground.material.opacity = pulse * 0.26;
    shards.forEach((c, i) => { const a = t * 0.6 + i * 1.571; c.position.set(Math.sin(a) * 2.3, 3.4 + Math.sin(t + i * 1.3) * 0.5, Math.cos(a) * 2.3); c.rotation.set(t + i, t * 1.3, 0); });
    if (u.moving && u.x !== undefined) { const st = Math.floor((u.walkPh || 0) / Math.PI); if (u._st !== undefined && st !== u._st && FX.length < 200) fxRing(u.x, u.z, 1.8, 0x4a4438, 0.35, 0.15, 0.4); u._st = st; }
    if (campHit(u)) { const tg = u.target; u._slam = { x: tg.x, z: tg.z, t: G.t + 0.13 }; }
    if (u._slam && G.t >= u._slam.t) { const q = u._slam; u._slam = null; campSpikes(q.x, q.z, 7, 1.6, 0x7fdcff, 1.9, true); fxRing(q.x, q.z, 3, 0x7fdcff, 0.45); fxBurst(q.x, 0.6, q.z, 0xbff4ff, 10, 7, 0.14, 0.5); if (typeof flash === 'function') flash(q.x, q.z, 0x60c8ff, 2.4, 0.3); if (G.player && dist(u, G.player) < 12) G.shake = Math.max(G.shake, 0.2); } } };
}
function dragonModel() {
  // 炎龍：振翅懸在半空的大型飛龍——長頸、後掠的雙角、背脊一排尖刺、有翼膜的大翅膀、胸腹透出火光
  const root = new THREE.Group(), body = new THREE.Group(), red = M(0x4a0c08, 0x120200), dark = M(0x160505), bone = M(0xa89878), glow = M(0xff7a10, 0xff4800), mem = M(0x1e0505, 0x0c0100), eye = M(0xfff080, 0xffc000);
  mem.side = THREE.DoubleSide; root.add(body); body.scale.setScalar(1.3);
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.06; shadow.scale.set(2.6, 3.4, 1); root.add(shadow);
  // 軀幹
  body.add(mk(GEO.sph, red, 0, 2.2, 0.3, 1.15, 1.05, 1.5), mk(GEO.sph, red, 0, 2.05, -1.0, 0.9, 0.85, 1.3), mk(GEO.sph, glow, 0, 1.72, 0.45, 0.8, 0.62, 1.15), mk(GEO.sph, glow, 0, 1.7, -0.8, 0.6, 0.5, 0.9));
  // 頸（三節）與頭
  // 頸：沿著一條往前上方伸出去的 S 形曲線，用一節節由粗到細的圓柱接起來（接縫補一顆球，看起來是一整條），頭朝前、微微低頭
  const neckG = new THREE.Group(); neckG.position.set(0, 2.6, 1.2); body.add(neckG);
  const seg = (a, b, r, mat) => { const m = new THREE.Mesh(GEO.taper, mat), A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A); m.position.copy(A).add(B).multiplyScalar(0.5); m.scale.set(r, d.length() * 1.08, r); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m; };
  const NP = [[0, 0, 0], [0, 0.5, 0.6], [0, 1.05, 1.05], [0, 1.55, 1.6], [0, 1.85, 2.25], [0, 1.9, 2.9]];
  for (let k = 0; k < NP.length - 1; k++) { const r = 0.62 - k * 0.06; neckG.add(seg(NP[k], NP[k + 1], r, red), mk(GEO.sph, red, NP[k + 1][0], NP[k + 1][1], NP[k + 1][2], r * 0.8));
    const mx = (NP[k][1] + NP[k + 1][1]) / 2, mz = (NP[k][2] + NP[k + 1][2]) / 2, dy = NP[k + 1][1] - NP[k][1], dz = NP[k + 1][2] - NP[k][2], l = Math.hypot(dy, dz);
    const sp = mk(GEO.cone6, dark, 0, mx + dz / l * r * 1.1, mz - dy / l * r * 1.1, 0.09, 0.5, 0.09); sp.rotation.x = -Math.atan2(dy, dz) + Math.PI / 2 - 0.5; neckG.add(sp); }
  const head = new THREE.Group(); head.position.set(0, 1.9, 2.95); head.scale.setScalar(1.3); neckG.add(head);
  const jaw = new THREE.Group(); jaw.position.set(0, -0.12, 0.1); head.add(jaw);
  const snout = mk(GEO.taper, red, 0, 0.08, 1.1, 0.36, 1.0, 0.26); snout.rotation.x = Math.PI / 2;   // 吻部：從頭骨往前收窄
  head.add(mk(GEO.box, red, 0, 0.12, 0.25, 0.78, 0.5, 0.9), snout, mk(GEO.box, red, 0, 0.3, 1.5, 0.3, 0.12, 0.2), mk(GEO.box, dark, 0, 0.4, 0.1, 0.5, 0.14, 0.7), mk(GEO.sph, eye, -0.36, 0.22, 0.5, 0.1, 0.07, 0.14), mk(GEO.sph, eye, 0.36, 0.22, 0.5, 0.1, 0.07, 0.14));
  for (const sx of [-1, 1]) { const hn = mk(GEO.cone6, bone, sx * 0.3, 0.75, -0.75, 0.13, 1.5, 0.13); hn.rotation.set(-1.05, 0, sx * -0.28); const h2 = mk(GEO.cone6, bone, sx * 0.48, 0.2, -0.45, 0.08, 0.7, 0.08); h2.rotation.set(-1.3, 0, sx * -0.7); head.add(hn, h2);
    for (let k = 0; k < 3; k++) { const t = mk(GEO.cone6, bone, sx * 0.2, -0.2, 0.75 + k * 0.32, 0.05, 0.24, 0.05); t.rotation.x = Math.PI; head.add(t); } }
  jaw.add(mk(GEO.box, dark, 0, -0.14, 0.45, 0.6, 0.16, 1.2), mk(GEO.sph, glow, 0, -0.03, 0.5, 0.22, 0.05, 0.5));
  for (const sx of [-1, 1]) for (let k = 0; k < 2; k++) jaw.add(mk(GEO.cone6, bone, sx * 0.2, 0.02, 0.6 + k * 0.4, 0.05, 0.2, 0.05));
  // 背脊尖刺
  for (let i = 0; i < 6; i++) { const sp = mk(GEO.cone6, dark, 0, 3.25 - Math.abs(i - 1.5) * 0.12, 1.0 - i * 0.55, 0.13, 0.75 - i * 0.05, 0.13); sp.rotation.x = -0.35; body.add(sp); }
  // 尾巴（七節，尾端是箭頭）
  const tail = []; let tp = body; for (let i = 0; i < 7; i++) { const sg = new THREE.Group(); sg.position.set(0, i ? 0 : 2.0, i ? -0.7 : -1.9); const r = 0.55 - i * 0.065; sg.add(mk(GEO.sph, red, 0, 0, -0.35, r, r, 0.62), mk(GEO.cone6, dark, 0, r + 0.12, -0.35, 0.07, 0.36, 0.07)); tp.add(sg); tp = sg; tail.push(sg); }
  const tip = mk(GEO.octa, bone, 0, 0, -0.9, 0.42, 0.1, 0.6); tp.add(tip);
  // 翅膀：上臂 → 前臂 → 三根指骨，中間拉翼膜
  const wings = [], fore = [];
  const memGeo = sgn => { const P = [[0, 0, 0.5], [2.3, 0.5, 0.75], [5.6, 0.1, 0.4], [4.9, -0.1, -1.5], [3.3, -0.15, -2.5], [1.5, -0.1, -1.9], [0, 0, -1.2]], v = []; for (let k = 1; k < P.length - 1; k++) for (const q of [P[0], P[k], P[k + 1]]) v.push(q[0] * sgn, q[1], q[2]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g; };
  const boneTo = (a, b, r, sgn) => { const m = new THREE.Mesh(GEO.taper, red), A = new THREE.Vector3(a[0] * sgn, a[1], a[2]), B = new THREE.Vector3(b[0] * sgn, b[1], b[2]), d = B.clone().sub(A); m.position.copy(A).add(B).multiplyScalar(0.5); m.scale.set(r, d.length(), r); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m; };
  for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(s * 0.75, 3.0, 0.5); g.add(new THREE.Mesh(memGeo(s), mem), boneTo([0, 0, 0.5], [2.3, 0.5, 0.75], 0.2, s), boneTo([2.3, 0.5, 0.75], [5.6, 0.1, 0.4], 0.14, s), boneTo([2.3, 0.5, 0.75], [4.9, -0.1, -1.5], 0.1, s), boneTo([2.3, 0.5, 0.75], [3.3, -0.15, -2.5], 0.1, s), boneTo([2.3, 0.5, 0.75], [1.5, -0.1, -1.9], 0.09, s));
    const claw = mk(GEO.cone6, bone, s * 2.3, 0.85, 0.85, 0.08, 0.5, 0.08); g.add(claw); body.add(g); wings.push(g); }
  // 四肢（收在身下）與爪子
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const leg = new THREE.Group(), hind = sz < 0, k = hind ? 1 : 0.78, o = sx * 0.22 * k; leg.position.set(sx * (hind ? 0.8 : 0.85), hind ? 1.75 : 1.7, hind ? -1.25 : 0.95);
    // 後腿：大腿往前下、小腿往後折、腳掌往前（像猛禽收腿）；前肢小一號、手肘往後
    const J = hind ? [[0, 0, 0], [o, -0.8, 0.6], [o, -1.4, -0.2], [o, -1.72, 0.3]] : [[0, 0, 0], [o, -0.62, -0.38], [o, -1.12, 0.2], [o, -1.34, 0.6]], R = [0.4 * k, 0.24 * k, 0.17 * k];
    for (let q = 0; q < 3; q++) leg.add(seg(J[q], J[q + 1], R[q], q ? dark : red), mk(GEO.sph, q ? dark : red, J[q + 1][0], J[q + 1][1], J[q + 1][2], R[q] * 0.72));
    leg.add(mk(GEO.sph, red, 0, 0, 0, 0.42 * k, 0.5 * k, 0.5 * k));
    for (let c = -1; c <= 1; c++) { const cl = mk(GEO.cone6, bone, J[3][0] + c * 0.13 * k, J[3][1] - 0.1, J[3][2] + 0.2 * k, 0.055 * k, 0.38 * k, 0.055 * k); cl.rotation.set(2.0, 0, -c * 0.25); leg.add(cl); }
    body.add(leg); fore.push(leg); }
  // 光：胸腹的火光暈、眼睛與嘴裡的光、身下映在地上的火光（平常慢慢呼吸，開打後變亮變快）
  const hasGlow = typeof glowMat === 'function', spr = (par, col, op, x, y, z, sc) => { if (!hasGlow) return null; const q = new THREE.Sprite(glowMat(col, op)); q.position.set(x, y, z); q.scale.set(sc, sc, 1); par.add(q); return q; };
  const chest = spr(body, 0xff6a10, 0.5, 0, 1.75, 0.2, 5.2), throat = spr(neckG, 0xff8a20, 0.35, 0, 0.9, 1.0, 2.6), maw = spr(jaw, 0xffb040, 0.5, 0, 0.05, 0.7, 1.5);
  spr(head, 0xffd060, 0.9, -0.4, 0.24, 0.55, 0.55); spr(head, 0xffd060, 0.9, 0.4, 0.24, 0.55, 0.55);
  let ground = null; if (hasGlow) { ground = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), fxMat(0xff5a10, 0.3, GLOW_TEX)); ground.rotation.x = -Math.PI / 2; ground.position.y = 0.1; ground.scale.set(9, 9, 1); root.add(ground); }
  if (typeof glowOn === 'function') body.traverse(o => { if (o.isMesh && (o.material === glow || o.material === eye)) glowOn(o); });
  const mouthW = new THREE.Vector3();
  const mouth = () => { (maw || head).getWorldPosition(mouthW); return mouthW; };
  return { root, mouth, anim(u, dt) { u._mouth = mouth; const fast = u.moving || u.target, t = G.t * (fast ? 5.5 : 3.2) + u.id, f = Math.sin(t);
    const breath = (u.breathFx || 0) > G.t ? 1 : 0, heat = (fast ? 0.75 : 0.4) + Math.sin(G.t * (fast ? 7 : 2.2) + u.id) * 0.15 + breath * 0.6;
    if (chest) { chest.material.opacity = heat * 0.7; throat.material.opacity = heat * 0.5 + breath * 0.4; ground.material.opacity = heat * 0.38; ground.scale.setScalar(8 + heat * 3); }
    if (u.x !== undefined && u.alive !== false) {
      // 每拍一下翅膀，地面揚起一圈塵
      const beat = Math.floor((t + 1.57) / 6.2832); if (u._beat !== undefined && beat !== u._beat && FX.length < 200) fxRing(u.x, u.z, 4.2, 0x4a3c2c, 0.5, 0.15, 0.45); u._beat = beat;
      // 開打後嘴邊不時飄出火星
      if (fast && G.t > (u._emb || 0)) { u._emb = G.t + 0.35; const mp = mouth(); fxBurst(mp.x, mp.y, mp.z, 0xff9a30, 3, 2.2, 0.13, 0.55); }
      // 普通攻擊（咬）：目標身上一道火爪痕＋火花＋一閃
      if (u.swingT > 0 && !(u._sw > 0) && !breath && u.target) { const tg = u.target, ang = Math.atan2(tg.x - u.x, tg.z - u.z); fxSlash(tg.x, tg.z, ang + 0.6, 0xff7a20, 2.6); fxSlash(tg.x, tg.z, ang - 0.6, 0xffc040, 2.0); fxBurst(tg.x, 1.2, tg.z, 0xffb040, 8, 7, 0.2, 0.4); if (typeof flash === 'function') flash(tg.x, tg.z, 0xff7020, 2.2, 0.25); }
      u._sw = u.swingT; }
    wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (0.12 + f * 0.5); w.rotation.y = (i ? 1 : -1) * Math.cos(t) * 0.12; });
    // 目標靠得太近時（走到牠肚子底下），身體往後退開，讓頭和爪子保持在目標前方，不會整隻罩在英雄頭上
    { const tg = u.target, want = tg && tg.alive && u.x !== undefined ? clamp(Math.hypot(tg.x - u.x, tg.z - u.z) - 6.4, -3.4, 0) : 0; u._pz = (u._pz || 0) + (want - (u._pz || 0)) * Math.min(1, (dt || 0.016) * 4); body.position.z = u._pz; shadow.position.z = u._pz; }
    body.position.y = 1.5 + Math.cos(t) * 0.22; body.rotation.x = -0.12 + Math.sin(t * 0.5) * 0.03; shadow.scale.set(2.6 - Math.cos(t) * 0.15, 3.4 - Math.cos(t) * 0.2, 1);
    const bite = breath ? 1 : u.swingT > 0 ? Math.sin((1 - u.swingT / 0.3) * Math.PI) : 0; if (maw) maw.material.opacity = 0.3 + bite * 0.7; if (maw) maw.scale.setScalar(1.5 + bite * 1.6);
    neckG.rotation.x = bite * 0.45 + Math.sin(t * 0.4) * 0.04; neckG.rotation.y = Math.sin(t * 0.3) * 0.08; head.rotation.x = 0.3 - bite * 0.2 + Math.sin(t * 0.4 + 1) * 0.04; jaw.rotation.x = 0.1 + bite * 0.6 + (fast ? 0.1 : 0);
    tail.forEach((sg, i) => { sg.rotation.y = Math.sin(t * 0.55 + i * 0.6) * 0.16; sg.rotation.x = i ? -0.05 + Math.sin(t * 0.5 + i * 0.5) * 0.05 : -0.25; });
    fore.forEach((l, i) => { l.rotation.x = 0.1 + Math.sin(t * 0.5 + i) * 0.08 - (i % 2 ? 0 : bite * 0.5); }); } };
}
const CAMP_MODEL = { wolf: wolfModel, treant: treantModel, golem: golemModel, dragon: dragonModel };

// ---------- 營地管理 ----------
function campMarkers() {   // 營地地標：一圈石頭與一面旗
  for (const c of CAMPS) { if (c.marker) continue; const g = new THREE.Group(), r = c.type === 'dragon' ? 7 : 5;
    for (let i = 0; i < 7; i++) { const a = i / 7 * 6.2832 + 0.4; const s = envModel(['rock_single_A', 'rock_single_B', 'rock_single_C'][i % 3], rand(0.9, 1.6)); s.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); s.rotation.y = rand(0, 6); g.add(s); }
    const ring = new THREE.Mesh(RING_GEO, new THREE.MeshBasicMaterial({ color: new THREE.Color(CAMP_TYPES[c.type].color), transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.07; ring.scale.setScalar(r - 0.6); g.add(ring);
    g.position.set(c.x, 0, c.z); scene.add(g); c.marker = g; BLOCKS.push({ x: c.x, z: c.z, r: r + 1 }); }
}
function spawnCamp(c) {
  const d = CAMP_TYPES[c.type], w = Math.max(1, G.wave), hm = (1 + 0.11 * (w - 1)) * G.diff.hp, dm = (1 + 0.06 * (w - 1)) * G.diff.dmg;
  c.units = [];
  for (let i = 0; i < d.n; i++) { const a = i / d.n * 6.2832, off = d.n > 1 ? 1.8 : 0, md = CAMP_MODEL[c.type]();
    const u = makeUnit({ kind: 'creep', team: 'enemy', neutral: true, noCount: true, camp: c, type: c.type, name: d.name, mesh: md.root, anim: md.anim, x: c.x + Math.cos(a) * off, z: c.z + Math.sin(a) * off,
      hp: d.hp * hm, dmg: d.dmg * dm, armor: d.armor + Math.floor(w / 8), speed: d.speed, atkInt: d.atkInt, atkRange: d.range, radius: d.radius, height: d.height, magicRes: d.magicRes || 0,
      bounty: d.bounty * (1 + 0.05 * w) * G.diff.gold, xp: d.xp * (1 + 0.07 * w), drop: d.drop, dropP: d.dropP, dragon: !!d.dragon, boss: false, elite: !!d.dragon, w: 0, wp: 0, path: [], jx: 0, jz: 0, aggro: 6, leash: 99, breathT: 4, provoked: 0, faceT: Math.PI * 0.5 });
    u.maxHp = u.hp; u.hx = u.x; u.hz = u.z; c.units.push(u); fxPillar(u.x, u.z, 0xffe0a0, d.radius, 4, 0.5); }
  c.alive = true;
}
function initCamps() { campMarkers(); for (const c of CAMPS) { c.units = []; c.alive = false; c.timer = 8 + c.id * 2; } }
function updateCamps(dt) {
  for (const c of CAMPS) {
    if (c.alive) { if (!c.units.some(u => u.alive)) { c.alive = false; c.timer = CAMP_TYPES[c.type].respawn; } continue; }
    c.timer -= dt; if (c.timer <= 0) spawnCamp(c);
  }
}
// 炎龍吐息的預警：前方 9 距離、左右各約 53 度的扇形，從龍腳下往外填滿；結束時才真的噴火並結算傷害
function dragonWarn(u, ang, dur) {
  const R = 9, HALF = 0.927, x = u.x, z = u.z, nx = Math.sin(ang), nz = Math.cos(ang);
  const mk2 = (col, op) => { const m = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide }); m.userData.fx = true; return m; };
  const g = new THREE.Group(), geo = new THREE.CircleGeometry(R, 24, Math.PI / 2 - HALF, HALF * 2), edge = new THREE.Mesh(geo, mk2(0x8a1408, 0.16)), fill = new THREE.Mesh(geo, mk2(0xb02010, 0.3)); geo.userData.fx = true;
  for (const m of [edge, fill]) { m.rotation.set(-Math.PI / 2, 0, ang - Math.PI); m.position.set(x, m === edge ? 0.13 : 0.15, z); g.add(m); }
  if (typeof dangerAdd === 'function') for (let d = 3; d <= R; d += 3) for (let a = -HALF * 0.6; a <= HALF * 0.61; a += HALF * 0.6) dangerAdd(x + Math.sin(ang + a) * d, z + Math.cos(ang + a) * d, Math.max(1.8, d * 0.42 + 0.8), dur);   // 讓電腦隊友知道要閃
  u.faceT = ang; sfx('boss');
  addFx(g, dur, (f, k) => { fill.scale.setScalar(Math.max(0.05, k)); fill.material.opacity = 0.2 + 0.25 * k; edge.material.opacity = 0.14 + 0.08 * Math.sin(f.t * 16); }, () => {
    if (!u.alive) return; u.swingT = 0.3;
    for (const v of units) if (v.alive && v.team === 'ally' && v.kind !== 'core') { const dx = v.x - x, dz = v.z - z, d = Math.hypot(dx, dz); if (d < R && (d < 1.5 || (dx * nx + dz * nz) / d > 0.6)) damage(u, v, u.dmg * 1.8, true); }
    dragonBreath(u, ang); sfx('fire'); });
}
// 炎龍吐息的畫面：從嘴裡噴出一片扇形火焰（範圍與實際傷害一致：前方 9 距離、左右各約 53 度），地上留下一片焦痕
function dragonBreath(u, ang) {
  u.breathFx = G.t + 0.75; const nx = Math.sin(ang), nz = Math.cos(ang), mp = u._mouth ? u._mouth().clone() : new THREE.Vector3(u.x + nx * 3, 4, u.z + nz * 3), R = 9, HALF = 0.927;
  const g = new THREE.Group(), puffs = [], cols = [0xffe070, 0xffa030, 0xff6018, 0xd03010];
  for (let i = 0; i < 52; i++) { const th = ang + (Math.random() - 0.5) * 2 * HALF * 0.92, d = R * (0.55 + Math.random() * 0.5), sp = new THREE.Sprite(glowMat(cols[i % 4], 0)); sp.visible = false; g.add(sp);
    puffs.push({ sp, t0: Math.random() * 0.4, life: 0.42 + Math.random() * 0.25, tx: u.x + Math.sin(th) * d, tz: u.z + Math.cos(th) * d, ty: 0.7 + Math.random() * 1.2, s: 2.4 + Math.random() * 2.6 }); }
  const fan = new THREE.Mesh(new THREE.CircleGeometry(R, 24, Math.PI / 2 - HALF, HALF * 2), fxMat(0xff5a10, 0)), core = new THREE.Mesh(new THREE.CircleGeometry(R * 0.8, 20, Math.PI / 2 - HALF * 0.55, HALF * 1.1), fxMat(0xffc040, 0));
  for (const m of [fan, core]) { m.rotation.set(-Math.PI / 2, 0, ang - Math.PI); m.position.set(u.x, m === fan ? 0.14 : 0.17, u.z); g.add(m); }
  const scorch = new THREE.Mesh(fan.geometry, new THREE.MeshBasicMaterial({ color: 0x140804, transparent: true, opacity: 0, depthWrite: false })); scorch.material.userData.fx = true; scorch.rotation.copy(fan.rotation); scorch.position.set(u.x, 0.11, u.z); g.add(scorch);
  if (typeof flash === 'function') flash(u.x + nx * 4, u.z + nz * 4, 0xff7020, 5, 0.7, 3); if (G.player && dist(u, G.player) < 16) G.shake = Math.max(G.shake, 0.4);
  addFx(g, 2.6, f => { const t = f.t;
    for (const p of puffs) { const k = (t - p.t0) / p.life; if (k < 0 || k > 1) { p.sp.visible = false; continue; } const e = 1 - (1 - k) * (1 - k); p.sp.visible = true; p.sp.position.set(mp.x + (p.tx - mp.x) * e, mp.y + (p.ty - mp.y) * e, mp.z + (p.tz - mp.z) * e); const sc = p.s * (0.35 + 1.1 * k); p.sp.scale.set(sc, sc, 1); p.sp.material.opacity = k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85; }
    const grow = Math.min(1, t / 0.3); fan.scale.setScalar(grow); core.scale.setScalar(grow); fan.material.opacity = t < 0.75 ? 0.26 : Math.max(0, 0.26 * (1 - (t - 0.75) / 0.4)); core.material.opacity = t < 0.6 ? 0.3 * (0.7 + 0.3 * Math.sin(t * 40)) : Math.max(0, 0.3 * (1 - (t - 0.6) / 0.3));
    scorch.scale.setScalar(grow); scorch.material.opacity = t < 0.3 ? 0 : t < 1.4 ? 0.45 : Math.max(0, 0.45 * (1 - (t - 1.4) / 1.2));
    if (t < 0.7 && Math.random() < 0.5 && FX.length < 220) { const th = ang + (Math.random() - 0.5) * 2 * HALF * 0.9, d = R * Math.random() * grow; fxBurst(u.x + Math.sin(th) * d, 0.4, u.z + Math.cos(th) * d, 0xff8020, 3, 4, 0.16, 0.45); } });
}
// 野怪的行為：平常待在營地；有人靠近或被打才反擊；追太遠就回營並快速回血
function campCreepUpdate(u, dt) {
  const c = u.camp, t = u.target;
  const mad = u.provoked > G.t, leash = mad ? 26 : 17;   // 剛被打：追得比較遠
  if (t && (!t.alive || t.untarget || dist2(t.x, t.z, c.x, c.z) > leash * leash)) u.target = null;
  if (!u.target && G.t > u.nextScan) { u.nextScan = G.t + 0.4; const a = nearestAlly(u.x, u.z, u.provoked > G.t ? 15 : 5.5, true); if (a && (a.kind === 'hero' || a.kind === 'summon')) u.target = a; }
  if (u.target) {
    // 炎龍吐息：先在地上亮出扇形預警（1.5 秒，慢慢填滿；第 21 項從 0.9 秒拉長），時間到才噴火、才算傷害——看得到、躲得掉
    if (u.dragon) { u.breathT -= dt; if (u.breathT <= 0 && dist(u, u.target) < 8) { u.breathT = 6.9; const ang = Math.atan2(u.target.x - u.x, u.target.z - u.z); dragonWarn(u, ang, 1.5); } }
    attackStep(u, dt); return;
  }
  // 剛被打過（8 秒內）但暫時找不到人打——例如對方變成無法選取、或在射程外放風箏：留在原地等，不回血也不走回去，免得前面打的全部白費
  if (mad) { u.moving = false; return; }
  if (dist2(u.x, u.z, u.hx, u.hz) > 1) moveTo(u, u.hx, u.hz, dt, 0.5); else u.moving = false;
  if (u.hp < u.maxHp) u.hp = Math.min(u.maxHp, u.hp + u.maxHp * 0.1 * dt);
}
function provokeCamp(u, src) {
  const own = RAW(src && (src.owner || src)); if (!own || own.team !== 'ally' || own.kind === 'tower') return;
  for (const m of u.camp.units) if (m.alive) { m.provoked = G.t + 8; if (!m.target && own.alive) m.target = RAW(src.kind === 'summon' ? src : own); }
}
function giveMat(id, n, x, z) {
  G.mats[id] = (G.mats[id] || 0) + n; const m = MATS[id];
  if (x !== undefined) ft(x, 2.5, z, `${m.icon} ${m.name} +${n}`, '#ffe9a8', 17);
  msg(TR`獲得素材：${m.icon} ${m.name} ×${n}`, 'sm'); sfx('coin');
}
// 擊殺掉落：野怪掉對應素材；首領必掉虛蝕核心；菁英怪掉一個隨機素材
function onEnemyKilled(u) {
  if (G.state !== 'play') return;
  if (u.neutral) { if (u.drop && Math.random() < u.dropP) giveMat(u.drop, 1, u.x, u.z); }
  else if (u.boss && !(G.diff && G.diff.mirror && u.mirror && u.lane !== 1)) giveMat('core', 1, u.x, u.z);   // 冥潭淵鏡一波有三隻倒影：只有中路的主倒影掉核心
  else if (u.boss) giveMat(['fang', 'bark', 'crystal'][(Math.random() * 3) | 0], 1, u.x, u.z);           // 左右兩路的倒影和菁英怪一樣，掉一個隨機素材
  else if (u.elite) giveMat(['fang', 'bark', 'crystal'][(Math.random() * 3) | 0], 1, u.x, u.z);
}
const anyWaveFoe = () => units.some(u => u.alive && u.team === 'enemy' && !u.neutral);

// ================= 素材裝備（所有英雄都能做）=================
const mi = (id, o) => { ITEMS[id] = Object.assign({ cat: 'mat', tier: 2 }, o); };
mi('fangNecklace', { name: TR('狼牙項鍊'), icon: '📿', comps: ['charm'], mats: { fang: 3 }, recipe: 150, stats: { agi: 17, ias: 0.15 }, flags: { ls: 0.08 }, note: TR('普攻吸取造成傷害的 8% 作為生命。') });
mi('hunterCloak', { name: TR('獵王披風'), icon: '🦊', comps: ['cloak'], mats: { fang: 2, bark: 2 }, recipe: 200, stats: { agi: 24, str: 6, armor: 3, ms: 0.1 } });
mi('barkArmor', { name: TR('古樹鎧甲'), icon: '🌳', comps: ['leather', 'gem'], mats: { bark: 3 }, recipe: 200, stats: { armor: 8, str: 20, hpReg: 8 } });
mi('crystalOrb', { name: TR('魔晶法球'), icon: '🔮', comps: ['orb'], mats: { crystal: 3 }, recipe: 200, stats: { int: 26, mpReg: 3 }, flags: { magicHit: 30 }, note: TR('普攻額外造成 30 點魔法傷害。') });
mi('golemHeart', { name: TR('魔像之心'), icon: '🫀', comps: ['shield'], mats: { crystal: 2, bark: 2 }, recipe: 250, stats: { armor: 10, str: 14, int: 14, mres: 0.2 }, note: TR('受到的魔法傷害 -20%。') });
mi('dragonMail', { name: TR('龍鱗甲'), icon: '🛡️', tier: 3, comps: ['bulwark'], mats: { scale: 2 }, recipe: 500, stats: { armor: 18, str: 38, hpReg: 8, mres: 0.25 }, flags: { reflect: 0.35 }, note: TR('受到的魔法傷害 -25%；反彈 35% 近戰傷害。') });
mi('dragonFang', { name: TR('龍牙戰刃'), icon: '🗡️', tier: 3, comps: ['flameblade'], mats: { scale: 2, fang: 2 }, recipe: 500, stats: { dmg: 64, str: 18, agi: 14 }, flags: { proc: 170, ls: 0.1 }, note: TR('普攻吸血 10%；25% 機率引爆烈焰造成 170 傷害。') });
mi('voidCrown', { name: TR('虛蝕王冠'), icon: '👑', tier: 3, comps: ['sagetome'], mats: { core: 2, crystal: 2 }, recipe: 500, stats: { int: 54, str: 12, agi: 12, mpReg: 5, hpReg: 4, cdr: 0.28 } });
Object.assign(STAT_TXT, { mres: v => TR`魔法抗性 +${Math.round(v * 100)}%` });

// ================= 專屬武器（只有該英雄能合成）=================
// flags：改變普攻的方式；up：強化某一個技能（dmg = 效果倍率、cd = 冷卻倍率）
const SIG_MAT = { str: 'bark', agi: 'fang', int: 'crystal' };
const sig = (hero, o) => { const pri = HEROES[hero].pri; ITEMS['sig_' + hero] = Object.assign({ cat: 'sig', tier: 3, hero, recipe: 500, mats: { scale: 1, core: 1, [SIG_MAT[pri]]: 3 } }, o); HEROES[hero].build.push('sig_' + hero); };
sig('knight', { name: TR('烈陽聖劍'), icon: '🌞', comps: ['flameblade'], stats: { dmg: 56, str: 42, armor: 6 }, flags: { cleave: 0.6, cleaveR: 3.8 }, up: { id: 'k_flame', dmg: 1.6 }, note: TR('【普攻】變成大範圍橫掃，對 3.8 範圍內其他敵人造成 60% 傷害。<br>【烈焰光環】傷害 +60%。') });
sig('sword', { name: TR('青冥劍'), icon: '🗡️', comps: ['stormblades'], stats: { dmg: 42, agi: 48, ias: 0.5, ms: 0.14 }, flags: { wave3: 0.9 }, up: { id: 's_wave', dmg: 1.5, cd: 0.75 }, note: TR('【普攻】每第三下揮出一道貫穿的劍氣（90% 攻擊力）。<br>【流雲劍氣】傷害 +50%、冷卻 -25%。') });
sig('mage', { name: TR('星辰法杖'), icon: '🌟', comps: ['sagetome'], stats: { int: 64, mpReg: 4, hpReg: 4, cdr: 0.2 }, flags: { bounce: 3, meteor: 6 }, up: { id: 'm_meteor', cd: 0.8 }, note: TR('【普攻】命中後彈跳到另外 3 名敵人（每次 70%）。<br>【流星雨】多降下 6 顆流星、冷卻 -20%。') });
sig('fox', { name: TR('九尾鈴杖'), icon: '🔔', comps: ['sagetome'], stats: { int: 58, mpReg: 4, hpReg: 6, cdr: 0.2 }, flags: { multi: 3, fox: 1 }, up: { id: 'f_fire', dmg: 1.4 }, note: TR('【普攻】同時射向 3 名敵人（額外目標 60%）。<br>【狐火】傷害 +40%；【式神召喚】多一隻式神。') });
sig('berserk', { name: TR('裂地巨斧'), icon: '🪓', comps: ['flameblade'], stats: { dmg: 62, str: 44 }, flags: { cleave: 0.7, cleaveR: 3.5, ls: 0.14 }, up: { id: 'z_spin', dmg: 1.5 }, note: TR('【普攻】範圍濺射 70%，並吸取 14% 傷害作為生命。<br>【旋風斬】傷害 +50%。') });
sig('ranger', { name: TR('逐風神弩'), icon: '🏹', comps: ['stormblades'], stats: { dmg: 44, agi: 48, ias: 0.5, ms: 0.14 }, flags: { pierce: 0.6 }, up: { id: 'r_snipe', dmg: 1.2, cd: 0.6 }, note: TR('【普攻】箭矢貫穿，對目標後方一直線的敵人造成 60% 傷害。<br>【狙殺】傷害 +20%、冷卻 -40%。') });
sig('ninja', { name: TR('影牙雙刃'), icon: '⚔️', comps: ['stormblades'], stats: { dmg: 40, agi: 50, ias: 0.55, ms: 0.16 }, flags: { double: 0.6, ls: 0.1 }, up: { id: 'n_stab', dmg: 1.3, cd: 0.6 }, note: TR('【普攻】每一下追加第二擊（60%），並吸血 10%。<br>【背刺】傷害 +30%、冷卻 -40%。') });
sig('monk', { name: TR('金剛念珠'), icon: '📿', comps: ['stormblades'], stats: { dmg: 32, agi: 40, str: 22, ias: 0.5, ms: 0.14 }, flags: { quake: 0.5, bell: 3 }, up: { id: 'k_palm', dmg: 1.4 }, note: TR('【普攻】命中時震出氣勁，對周圍 2.6 範圍造成 50% 傷害。<br>【金鐘罩】多格擋 3 次；【千手如來】傷害 +40%。') });
sig('necro', { name: TR('亡語魔典'), icon: '📕', comps: ['sagetome'], stats: { int: 62, mpReg: 4, hpReg: 4, cdr: 0.2 }, flags: { bounce: 2, ls: 0.15, skel: 2 }, up: { id: 'c_harvest', cd: 0.8 }, note: TR('【普攻】彈跳 2 次並吸血 15%。<br>【亡者收割】骷髏上限 +2；【靈魂收割】冷卻 -20%。') });
sig('paladin', { name: TR('誓約聖劍'), icon: '✝️', comps: ['bulwark'], stats: { dmg: 32, armor: 14, str: 42, int: 22 }, flags: { healHit: 30, cleave: 0.4, reflect: 0.2 }, up: { id: 'p_light', dmg: 1.5, cd: 0.8 }, note: TR('【普攻】範圍濺射 40%，每一下治療附近生命最低的友方英雄。<br>【聖光術】效果 +50%、冷卻 -20%。') });
sig('engineer', { name: TR('機關連弩'), icon: '🎯', comps: ['sagetome'], stats: { dmg: 22, int: 54, agi: 16, mpReg: 4, hpReg: 4, cdr: 0.2 }, flags: { multi: 3, turret: 1 }, up: { id: 'e_turret', dmg: 1.5 }, note: TR('【普攻】三連發，同時射向 3 名敵人（額外目標 60%）。<br>【機關弩臺】可多架一座，生命與傷害 +50%。') });
sig('taoist', { name: TR('五雷桃木劍'), icon: '⚡', comps: ['sagetome'], stats: { int: 64, mpReg: 4, hpReg: 4, cdr: 0.2 }, flags: { bounce: 3, chain: 3 }, up: { id: 't_chain', dmg: 1.3 }, note: TR('【普攻】化為連鎖閃電，彈跳 3 次（每次 70%）。<br>【掌心雷】多彈跳 3 次、傷害 +30%。') });

// 專屬武器會影響哪些技能、怎麼影響：一律從武器資料推導，介面上的標記與說明都用這一份，避免說明和實際不一致
const SIG_FLAG_SK = { meteor: ['m_meteor', v => TR`多降下 ${v} 顆流星`], fox: ['f_summon', v => TR`多召喚 ${v} 隻式神`], bell: ['k_bell', v => TR`多格擋 ${v} 次`], skel: ['c_reap', v => TR`骷髏上限 +${v}`], turret: ['e_turret', v => TR`可多架 ${v} 座`], chain: ['t_chain', v => TR`多彈跳 ${v} 次`] };
function sigSkillNotes(heroKey) {
  const it = ITEMS['sig_' + heroKey], out = {}; if (!it) return out;
  const add = (id, t) => { (out[id] = out[id] || []).push(t); };
  if (it.up) { if (it.up.dmg) add(it.up.id, TR`效果 +${Math.round((it.up.dmg - 1) * 100)}%`); if (it.up.cd) add(it.up.id, TR`冷卻 -${Math.round((1 - it.up.cd) * 100)}%`); }
  for (const k in it.flags || {}) if (SIG_FLAG_SK[k]) add(SIG_FLAG_SK[k][0], SIG_FLAG_SK[k][1](it.flags[k]));
  return out;
}

// ================= 專屬武器 / 素材裝的普攻效果 =================
function multiShot(u, t) {   // 多重射擊：額外射向附近的其他敵人
  const n = u.flags.multi - 1; let k = 0;
  for (const e of units) { if (k >= n) break; if (!isFoe(e) || e === t || dist(u, e) > u.atkRange + 3) continue; k++;
    spawnProj({ src: u, target: e, speed: u.arrow ? 40 : 24, arrow: u.arrow, color: u.proj, size: 0.2, onHit: v => { damage(u, v, getDmg(u) * 0.6, false); fxBurst(v.x, 1, v.z, u.proj, 3, 3, 0.14, 0.3); } }); }
}
const _attackHitSig = attackHit;
attackHit = function (u, t) {
  const hp0 = t.hp; _attackHitSig(u, t);
  const f = u.flags; if (!f || u.kind !== 'hero') return;
  const dmg = getDmg(u), done = Math.max(0, hp0 - Math.max(0, t.hp));
  if (f.ls && done > 0) healUnit(u, done * f.ls, true);
  if (f.magicHit && t.alive) damage(u, t, f.magicHit, true);
  if (f.quake) { for (const e of enemiesInRadius(t.x, t.z, 2.6)) if (e !== t) damage(u, e, dmg * f.quake, true); fxRing(t.x, t.z, 2.6, 0xffd070, 0.3); }
  if (f.bounce) { let cur = t, d = dmg * 0.7; const hit = [t];
    for (let i = 0; i < f.bounce; i++) { let nx = null, bd = 49; for (const e of units) if (isFoe(e) && !hit.includes(e)) { const dd = dist2(e.x, e.z, cur.x, cur.z); if (dd < bd) { bd = dd; nx = e; } }
      if (!nx) break; if (typeof bounceFx === 'function') bounceFx(u, cur, nx); else fxBeam(V3(cur.x, cur.height * 0.5, cur.z), V3(nx.x, nx.height * 0.5, nx.z), u.proj || 0xfff27a, 0.2, 0.07); damage(u, nx, d, false); hit.push(nx); cur = nx; d *= 0.85; } }
  if (f.pierce) { const dx = t.x - u.x, dz = t.z - u.z, l = Math.hypot(dx, dz) || 1, nx = dx / l, nz = dz / l; let any = false;
    for (const e of units) if (isFoe(e) && e !== t) { const ex = e.x - t.x, ez = e.z - t.z, along = ex * nx + ez * nz; if (along > 0 && along < 8 && Math.abs(ex * nz - ez * nx) < 1.5 + e.radius) { damage(u, e, dmg * f.pierce, false); any = true; } }
    if (any) fxBeam(V3(t.x, 1.2, t.z), V3(t.x + nx * 8, 1.2, t.z + nz * 8), 0xffe8a0, 0.18, 0.05); }
  if (f.double && !u._dbl && t.alive) addFx(new THREE.Group(), 0.16, null, () => { if (t.alive && u.alive) { damage(u, t, dmg * f.double, false); if (f.ls) healUnit(u, dmg * f.double * f.ls, true); fxSlash(t.x, t.z, u.face + 1.5, 0xc080ff, 1.6); } });
  if (f.wave3) { u.atkN = (u.atkN || 0) + 1; if (u.atkN % 3 === 0) { const a = dirTo(u, t.x, t.z, 10, true); lineWave(u, a, 10, 2, 30, 0x7fdcff, e => { if (e !== t) damage(u, e, dmg * f.wave3, true); }); } }
  if (f.healHit) { const a = G.heroes.filter(v => v.alive && v.hp < v.maxHp && dist(v, u) < 10).sort((p, q) => p.hp / p.maxHp - q.hp / q.maxHp)[0]; if (a) { healUnit(a, f.healHit + dmg * 0.25, true); fxBurst(a.x, 1.5, a.z, 0xfff0a0, 3, 3, 0.16, 0.4); } }
};
