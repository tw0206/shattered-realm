'use strict';
// ================= 基礎工具 =================
const $ = id => document.getElementById(id);
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const dist2 = (ax, az, bx, bz) => { const dx = ax - bx, dz = az - bz; return dx * dx + dz * dz; };
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
function segDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
  let t = l2 ? ((px - ax) * dx + (pz - az) * dz) / l2 : 0; t = clamp(t, 0, 1);
  return Math.hypot(px - ax - dx * t, pz - az - dz * t);
}
function lerpAngle(a, b, k) { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + d * k; }

// ================= 全域狀態 =================
const G = { state: 'menu', t: 0, gold: 0, wave: 0, waveTimer: 0, spawnQ: [], speed: 1, paused: false, sel: null, mode: 'hero',
  buildType: null, targeting: null, diff: null, player: null, heroes: [], shake: 0, kills: 0, cleared: 0, waveLeft: {}, mats: {} };
let units = [];
const towers = [];
const MAP = 90;
const CORE_POS = { x: 0, z: 62 };
const SHOP_POS = { x: 13, z: 67 };
const PATHS = [
  [[-66, -74], [-62, -40], [-40, -18], [-44, 12], [-24, 34], [-8, 50], [0, 55]],
  [[0, -80], [0, -52], [16, -28], [-12, -4], [10, 22], [0, 40], [0, 55]],
  [[66, -74], [62, -40], [40, -18], [44, 12], [24, 34], [8, 50], [0, 55]],
];
// 野怪營地：[x, z, 種類]。兩個狼窩在東西兩側，樹精與魔像在基地兩翼，炎龍與另一個魔像在北方深處
const CAMP_POS = [[-73, 4, 'wolf'], [73, 4, 'wolf'], [-62, 58, 'treant'], [62, 58, 'golem'], [-32, -60, 'dragon'], [32, -60, 'golem'], [26, -2, 'treant'], [-20, -30, 'yeti']];   // 倒數第二個是後來加的第二個樹精營地（中路與右路之間）；最後一個是《雪落槍鳴》的雪原巨怪營地（中路與左路之間再往上，離兩條路都約 24 格，中路的召喚物才不會跑去打它，yeti18.js）
function pathDist(x, z) {
  let m = 1e9;
  for (const p of PATHS) for (let i = 0; i < p.length - 1; i++) m = Math.min(m, segDist(x, z, p[i][0], p[i][1], p[i + 1][0], p[i + 1][1]));
  return m;
}

// ================= 渲染器 =================
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputEncoding = THREE.sRGBEncoding;
$('game').appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x151a2e);
scene.fog = new THREE.Fog(0x151a2e, 80, 210);
const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.5, 500);
scene.add(new THREE.HemisphereLight(0xc8d8ff, 0x4a3a28, 0.5));
const sun = new THREE.DirectionalLight(0xffe6c0, 0.85);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
const sc = sun.shadow.camera; sc.left = -60; sc.right = 60; sc.top = 60; sc.bottom = -60; sc.near = 1; sc.far = 220;
sun.shadow.bias = -0.0006;
scene.add(sun, sun.target);
const CAM = { x: 0, z: 46, zoom: 0.72 };

// ================= 材質 / 幾何 =================
const MC = {};
function M(c, e, opt) {
  const k = c + '_' + (e || 0) + (opt ? JSON.stringify(opt) : '');
  if (!MC[k]) MC[k] = new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.7, metalness: 0.1, emissive: e || 0 }, opt || {}));
  return MC[k];
}
const GEO = {
  box: new THREE.BoxGeometry(1, 1, 1),
  sph: new THREE.SphereGeometry(1, 16, 12),
  sphLow: new THREE.SphereGeometry(1, 8, 6),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 12),
  cyl8: new THREE.CylinderGeometry(1, 1, 1, 8),
  taper: new THREE.CylinderGeometry(0.75, 1, 1, 8),
  cone: new THREE.ConeGeometry(1, 1, 12),
  cone6: new THREE.ConeGeometry(1, 1, 6),
  octa: new THREE.OctahedronGeometry(1),
  dode: new THREE.DodecahedronGeometry(1),
  torus: new THREE.TorusGeometry(1, 0.08, 8, 32),
  tube: new THREE.CylinderGeometry(1, 1, 1, 24, 1, true),
};
const RING_GEO = new THREE.RingGeometry(0.86, 1, 48);
const DISC_GEO = new THREE.CircleGeometry(1, 40);
const ARC_GEO = new THREE.RingGeometry(0.62, 1, 24, 1, 0, Math.PI);
function mk(geo, mat, x = 0, y = 0, z = 0, sx, sy, sz) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true;
  if (sx !== undefined) m.scale.set(sx, sy === undefined ? sx : sy, sz === undefined ? sx : sz);
  return m;
}

// ================= 地形 =================
const TEX = 1024, tcv = document.createElement('canvas'); tcv.width = tcv.height = TEX;
const W2C = v => (v + MAP) / (2 * MAP) * TEX;
(function paintTerrain() {
  const c = tcv.getContext('2d');
  const g = c.createLinearGradient(0, 0, TEX, 0);
  g.addColorStop(0, '#3d7260'); g.addColorStop(0.5, '#4d7d42'); g.addColorStop(1, '#7c8440');
  c.fillStyle = g; c.fillRect(0, 0, TEX, TEX);
  for (let i = 0; i < 5000; i++) {
    const x = Math.random() * TEX, y = Math.random() * TEX, r = rand(3, 16);
    c.fillStyle = `rgba(${rand(20, 110) | 0},${rand(70, 150) | 0},${rand(30, 80) | 0},${rand(0.05, 0.16)})`;
    c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  }
  // 北方虛蝕侵蝕
  const ng = c.createLinearGradient(0, 0, 0, TEX * 0.45);
  ng.addColorStop(0, 'rgba(48,20,66,.92)'); ng.addColorStop(1, 'rgba(48,20,66,0)');
  c.fillStyle = ng; c.fillRect(0, 0, TEX, TEX * 0.45);
  for (const p of PATHS) {
    const rg = c.createRadialGradient(W2C(p[0][0]), W2C(p[0][1]), 5, W2C(p[0][0]), W2C(p[0][1]), 120);
    rg.addColorStop(0, 'rgba(150,50,210,.75)'); rg.addColorStop(1, 'rgba(60,20,90,0)');
    c.fillStyle = rg; c.beginPath(); c.arc(W2C(p[0][0]), W2C(p[0][1]), 120, 0, 7); c.fill();
  }
  // 道路
  c.lineJoin = c.lineCap = 'round';
  const stroke = (w, col) => { c.lineWidth = w; c.strokeStyle = col;
    for (const p of PATHS) { c.beginPath(); p.forEach((q, i) => i ? c.lineTo(W2C(q[0]), W2C(q[1])) : c.moveTo(W2C(q[0]), W2C(q[1]))); c.lineTo(W2C(CORE_POS.x), W2C(CORE_POS.z)); c.stroke(); } };
  stroke(46, 'rgba(60,45,30,.55)'); stroke(38, '#8a6f4c'); stroke(26, '#9c8260');
  for (let i = 0; i < 2500; i++) {
    const x = rand(-MAP, MAP), z = rand(-MAP, MAP);
    if (pathDist(x, z) < 3.2) { c.fillStyle = `rgba(${rand(60, 190) | 0},${rand(50, 150) | 0},${rand(40, 100) | 0},.35)`; c.fillRect(W2C(x), W2C(z), rand(2, 5), rand(2, 5)); }
  }
  // 聖樹廣場
  const px = W2C(CORE_POS.x), pz = W2C(CORE_POS.z);
  c.fillStyle = '#8c897f'; c.beginPath(); c.arc(px, pz, 82, 0, 7); c.fill();
  c.strokeStyle = '#5f5c54'; c.lineWidth = 3;
  for (let r = 20; r <= 80; r += 20) { c.beginPath(); c.arc(px, pz, r, 0, 7); c.stroke(); }
  for (let a = 0; a < 12; a++) { c.beginPath(); c.moveTo(px, pz); c.lineTo(px + Math.cos(a * Math.PI / 6) * 80, pz + Math.sin(a * Math.PI / 6) * 80); c.stroke(); }
  c.strokeStyle = 'rgba(110,245,216,.8)'; c.lineWidth = 4; c.beginPath(); c.arc(px, pz, 64, 0, 7); c.stroke();
})();
const groundTex = new THREE.CanvasTexture(tcv); groundTex.encoding = THREE.sRGBEncoding; groundTex.anisotropy = 8;
const ground = new THREE.Mesh(new THREE.PlaneGeometry(MAP * 2, MAP * 2), new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.95 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
const outer = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshStandardMaterial({ color: 0x18142a, roughness: 1 }));
outer.rotation.x = -Math.PI / 2; outer.position.y = -0.1; scene.add(outer);

// ================= 裝飾 =================
const BLOCKS = [], DECOR = { pts: [], old: [], shop: null }; // BLOCKS: 會擋住建塔的裝飾物 {x,z,r}
(function decor() {
  // 邊界山岩
  const rockMat = M(0x3a3550), n = 70;
  const rocks = new THREE.InstancedMesh(GEO.dode, rockMat, n); const d = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, r = MAP * 1.32 + rand(-4, 10);
    const x = clamp(Math.cos(a) * r, -MAP - 10, MAP + 10), z = clamp(Math.sin(a) * r, -MAP - 10, MAP + 10);
    d.position.set(x, rand(0, 3), z); d.scale.set(rand(7, 13), rand(8, 20), rand(7, 13)); if (x > 0 && z > 0 && x + z > 146) d.scale.set(0, 0, 0); d.rotation.set(rand(0, 3), rand(0, 3), rand(0, 3)); d.updateMatrix();
    rocks.setMatrixAt(i, d.matrix);
  }
  scene.add(rocks); DECOR.old.push(rocks);
  // 樹：西半邊蒼玄(櫻/松)，東半邊艾爾蘭(橡樹)
  const pts = [];
  for (let i = 0; i < 900 && pts.length < 190; i++) {
    const x = rand(-MAP + 3, MAP - 3), z = rand(-MAP + 3, MAP - 3);
    if (pathDist(x, z) < 8 || dist2(x, z, CORE_POS.x, CORE_POS.z) < 24 * 24 || z < -62 || (x > 0 && z > 0 && x + z > 134) || CAMP_POS.some(c => dist2(x, z, c[0], c[1]) < 121)) continue;
    const mid = Math.abs(x) < 56 && z > -55 && z < 80;
    if (mid && Math.random() < 0.82) continue;
    if (pts.some(p => dist2(p.x, p.z, x, z) < 16)) continue;
    pts.push({ x, z, s: rand(0.8, 1.35), east: x < rand(-12, 12) });
  }
  const trunks = new THREE.InstancedMesh(GEO.cyl8, M(0x4d3524), pts.length);
  const sakura = new THREE.InstancedMesh(GEO.dode, M(0xf3a6c4, 0x30101c), pts.length * 2);
  const oak = new THREE.InstancedMesh(GEO.dode, M(0x4f8f3a), pts.length * 2);
  const pine = new THREE.InstancedMesh(GEO.cone6, M(0x24624d), pts.length * 2);
  trunks.castShadow = sakura.castShadow = oak.castShadow = pine.castShadow = true;
  let ns = 0, no = 0, np = 0;
  pts.forEach((p, i) => {
    d.rotation.set(0, rand(0, 6), 0);
    d.position.set(p.x, 1.5 * p.s, p.z); d.scale.set(0.35 * p.s, 3 * p.s, 0.35 * p.s); d.updateMatrix(); trunks.setMatrixAt(i, d.matrix);
    if (p.east && i % 3 === 0) {
      for (let k = 0; k < 2; k++) { d.position.set(p.x, (3.2 + k * 1.6) * p.s, p.z); d.scale.set((1.9 - k * 0.6) * p.s, 2.6 * p.s, (1.9 - k * 0.6) * p.s); d.updateMatrix(); pine.setMatrixAt(np++, d.matrix); }
    } else {
      const im = p.east ? sakura : oak;
      for (let k = 0; k < 2; k++) {
        d.position.set(p.x + (k ? rand(-1, 1) : 0), (3.6 + k * 1.1) * p.s, p.z + (k ? rand(-1, 1) : 0)); d.scale.setScalar((2.1 - k * 0.7) * p.s); d.updateMatrix();
        if (p.east) sakura.setMatrixAt(ns++, d.matrix); else oak.setMatrixAt(no++, d.matrix);
      }
    }
    BLOCKS.push({ x: p.x, z: p.z, r: 2.4 });
  });
  sakura.count = ns; oak.count = no; pine.count = np;
  scene.add(trunks, sakura, oak, pine); DECOR.old.push(trunks, sakura, oak, pine); DECOR.pts = pts;
  // 石燈籠（蒼玄）與斷柱（艾爾蘭）
  const lantern = (x, z) => { const g = new THREE.Group();
    g.add(mk(GEO.cyl8, M(0x8d8a84), 0, 0.2, 0, 0.6, 0.4, 0.6), mk(GEO.cyl8, M(0x8d8a84), 0, 1, 0, 0.22, 1.4, 0.22), mk(GEO.box, M(0xffd98a, 0xffb040), 0, 1.95, 0, 0.6, 0.5, 0.6), mk(GEO.cone6, M(0x55525c), 0, 2.5, 0, 0.75, 0.55, 0.75));
    g.position.set(x, 0, z); scene.add(g); BLOCKS.push({ x, z, r: 1.6 }); };
  const pillar = (x, z, h) => { const g = new THREE.Group();
    g.add(mk(GEO.box, M(0xd9d4c6), 0, 0.25, 0, 1.5, 0.5, 1.5), mk(GEO.cyl, M(0xe6e1d3), 0, h / 2 + 0.5, 0, 0.5, h, 0.5));
    if (h > 3) g.add(mk(GEO.box, M(0xd9d4c6), 0, h + 0.7, 0, 1.3, 0.4, 1.3));
    g.position.set(x, 0, z); g.rotation.y = rand(0, 1); scene.add(g); BLOCKS.push({ x, z, r: 1.8 }); };
  [[-30, 44], [-52, 26], [-50, -8], [-70, -30], [-16, 58], [-34, 66]].forEach(p => lantern(p[0], p[1]));
  [[30, 44, 4.5], [52, 26, 2], [50, -8, 4], [70, -30, 2.5], [16, 58, 4.5], [34, 66, 3]].forEach(p => pillar(p[0], p[1], p[2]));
})();

// 虛蝕裂隙
const RIFTS = [];
(function () {
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; const c = cv.getContext('2d');
  c.translate(128, 128);
  for (let a = 0; a < 5; a++) { c.rotate(Math.PI * 2 / 5); c.strokeStyle = 'rgba(210,140,255,.85)'; c.lineWidth = 12; c.beginPath();
    for (let t = 0; t < 60; t++) { const r = t * 2, an = t * 0.09; t ? c.lineTo(Math.cos(an) * r, Math.sin(an) * r) : c.moveTo(0, 0); } c.stroke(); }
  window.SWIRL_TEX = new THREE.CanvasTexture(cv);
  for (const p of PATHS) {
    const g = new THREE.Group();
    const disc = new THREE.Mesh(DISC_GEO, new THREE.MeshBasicMaterial({ map: SWIRL_TEX, color: 0xc070ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    disc.scale.setScalar(5.5); disc.position.y = 6;
    const ring = mk(GEO.torus, M(0x7a2fd0, 0x7a2fd0), 0, 6, 0, 5.6);
    g.add(disc, ring, mk(GEO.dode, M(0x2a1a3a), -5.5, 1.5, 0, 2.5, 4, 2.5), mk(GEO.dode, M(0x2a1a3a), 5.5, 1.5, 0, 2.5, 4, 2.5));
    const l = new THREE.PointLight(0xa040ff, 1.6, 40); l.position.y = 6; g.add(l);
    g.position.set(p[0][0], 0, p[0][1] - 3); scene.add(g); RIFTS.push(disc);
  }
})();

// 萬界之心（世界樹）與商店
const coreMesh = new THREE.Group(), TREE_MATS = []; let coreCrystal, coreRing, treeOp = 1;
// 鏡頭看著世界樹附近時，樹淡成半透明的光影（看得到樹後面的敵人）；鏡頭離開就恢復
function treeFade(dt) {
  const near = G.state === 'play' && Math.hypot(CAM.x - CORE_POS.x, CAM.z - 6 - CORE_POS.z) < 26, to = near ? 0.2 : 1; if (Math.abs(treeOp - to) < 0.004 && treeOp === TREE_MATS._last) return;
  treeOp += (to - treeOp) * Math.min(1, dt * 5); if (Math.abs(treeOp - to) < 0.004) treeOp = to; TREE_MATS._last = treeOp;
  for (const m of TREE_MATS) { m.opacity = treeOp; m.depthWrite = treeOp > 0.98; m.emissiveIntensity = 0.35 + treeOp * 0.65; }   // 淡出時連自發光一起調暗，不然整片樹冠會在鏡頭前變成一團白霧
}
(function () {
  const bark = M(0x6a4a30);
  coreMesh.add(mk(GEO.taper, bark, 0, 4.5, 0, 1.9, 9, 1.9));
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const r = mk(GEO.taper, bark, Math.cos(a) * 2.6, 0.7, Math.sin(a) * 2.6, 0.9, 3.4, 0.9); r.rotation.z = Math.cos(a) * 1.0; r.rotation.x = -Math.sin(a) * 1.0; coreMesh.add(r); }
  const leaf = [M(0x3fd8b0, 0x0f5a48), M(0x7ff0c8, 0x1a6a50), M(0xffe08a, 0x6a4a10)];
  [[0, 12.5, 0, 3.4], [2.5, 11.2, 0.6, 2.1], [-2.4, 11.4, -1, 2.3], [0.6, 11, 2.3, 2], [-0.6, 11.4, -2.4, 2.1], [0, 15, 0, 2]].forEach((p, i) => coreMesh.add(mk(GEO.dode, leaf[i % 3], p[0], p[1], p[2], p[3])));
  coreCrystal = mk(GEO.octa, M(0xfff2b0, 0xffd040), 0, 19.5, 0, 0.9, 1.5, 0.9); coreMesh.add(coreCrystal);
  coreRing = mk(GEO.torus, M(0x6ff5d8, 0x6ff5d8), 0, 0.4, 0, 6); coreRing.rotation.x = Math.PI / 2; coreMesh.add(coreRing);
  const l = new THREE.PointLight(0x7ffbe0, 1.5, 55); l.position.y = 8; coreMesh.add(l);
  coreMesh.position.set(CORE_POS.x, 0, CORE_POS.z);
  // 世界樹很高，回防時會擋住後面一大片。樹幹與樹冠用自己專屬的材質，鏡頭靠近時淡成半透明（見 treeFade）
  coreMesh.traverse(o => { if (o.isMesh && o !== coreCrystal && o !== coreRing) { o.material = o.material.clone(); o.material.transparent = true; TREE_MATS.push(o.material); } });
  // 商店
  const s = new THREE.Group();
  s.add(mk(GEO.box, M(0x7a5a36), 0, 1, 0, 4.6, 2, 3), mk(GEO.cone6, M(0xb03a2e), 0, 3.3, 0, 4, 2.6, 4), mk(GEO.box, M(0xd9b060), -1.2, 2.2, 1.6, 0.9, 0.7, 0.7), mk(GEO.box, M(0x3a7ad0, 0x10305a), 0.2, 2.2, 1.6, 0.6, 0.6, 0.6), mk(GEO.sph, M(0xffd23e, 0xa07010), 1.3, 2.3, 1.6, 0.35));
  s.position.set(SHOP_POS.x, 0, SHOP_POS.z); s.rotation.y = -0.5; scene.add(s); DECOR.shop = s;
  BLOCKS.push({ x: SHOP_POS.x, z: SHOP_POS.z, r: 5 });
})();

// ================= 特效 =================
const FX = [];
function fxMat(color, op = 1, map) {
  const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, map: map || null });
  m.userData.fx = true; return m;
}
function disposeObj(o) { o.traverse(c => { if (c.material && c.material.userData.fx) c.material.dispose(); if (c.geometry && c.geometry.userData.fx) c.geometry.dispose(); }); }
function addFx(obj, dur, update, onEnd) {
  const f = { obj, t: 0, dur, update, onEnd, snd: SND.p ? { x: SND.p.x, z: SND.p.z } : null }; scene.add(obj); FX.push(f);
  if (update) update(f, 0, 0);   // 建立當下先擺到正確位置，否則會在地圖原點 (0,0,0) 閃一格
  return obj;
}
function updateFx(dt) {
  for (let i = FX.length - 1; i >= 0; i--) {
    const f = FX[i]; f.t += dt; const k = Math.min(1, f.t / f.dur), op = f.obj.position;
    SND.p = op.x || op.z ? op : f.snd;   // 特效有自己的位置就用它，沒有（純計時用）就用當初放出它的人的位置
    if (f.update) f.update(f, k, dt);
    if (f.t >= f.dur) { scene.remove(f.obj); disposeObj(f.obj); FX.splice(i, 1); if (f.onEnd) f.onEnd(); }
  }
  SND.p = null;
}
function fxRing(x, z, r, color, dur = 0.5, y = 0.2, from = 0.15) {
  const m = new THREE.Mesh(RING_GEO, fxMat(color)); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z);
  addFx(m, dur, (f, k) => { const s = r * (from + (1 - from) * k); m.scale.set(s, s, s); m.material.opacity = 1 - k; });
}
function fxDisc(x, z, r, color, dur = 0.5, op = 0.5) {
  const m = new THREE.Mesh(DISC_GEO, fxMat(color, op)); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.15, z); m.scale.setScalar(r);
  addFx(m, dur, (f, k) => { m.material.opacity = op * (1 - k); });
}
function fxBurst(x, y, z, color, n = 10, spd = 6, size = 0.2, dur = 0.6) {
  if (FX.length > 260) return;
  const g = new THREE.Group(), mat = fxMat(color);
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(GEO.sphLow, mat); m.scale.setScalar(size);
    m.userData.v = V3(rand(-1, 1), rand(0.2, 1.3), rand(-1, 1)).normalize().multiplyScalar(spd * rand(0.4, 1)); g.add(m); }
  g.position.set(x, y, z);
  addFx(g, dur, (f, k, dt) => { for (const m of g.children) { m.position.addScaledVector(m.userData.v, dt); m.userData.v.y -= 9 * dt; m.scale.setScalar(size * (1 - k) + 0.001); } mat.opacity = 1 - k * k; });
}
function fxPillar(x, z, color, r, h, dur = 0.5) {
  const m = new THREE.Mesh(GEO.tube, fxMat(color, 0.8)); m.position.set(x, h / 2, z); m.scale.set(r, h, r);
  addFx(m, dur, (f, k) => { m.material.opacity = 0.8 * (1 - k); m.scale.set(r * (1 - k * 0.5), h, r * (1 - k * 0.5)); });
}
const UPV = V3(0, 1, 0);
function fxBeam(a, b, color, dur = 0.25, w = 0.09) {
  const g = new THREE.Group(), mat = fxMat(color), n = 6; let p = a.clone();
  for (let i = 1; i <= n; i++) {
    const q = a.clone().lerp(b, i / n); if (i < n) q.add(V3(rand(-0.5, 0.5), rand(-0.5, 0.5), rand(-0.5, 0.5)));
    const d = q.clone().sub(p), len = d.length(); const m = new THREE.Mesh(GEO.cyl8, mat);
    m.position.copy(p).addScaledVector(d, 0.5); m.scale.set(w, len, w); m.quaternion.setFromUnitVectors(UPV, d.normalize()); g.add(m); p = q;
  }
  addFx(g, dur, (f, k) => { mat.opacity = 1 - k; });
}
function fxSlash(x, z, ang, color, r = 1.8) {
  const m = new THREE.Mesh(ARC_GEO, fxMat(color)); m.rotation.set(-Math.PI / 2, 0, ang); m.position.set(x, 1.1, z);
  addFx(m, 0.28, (f, k) => { const s = r * (0.6 + k * 0.6); m.scale.set(s, s, s); m.rotation.z = ang + k * 2; m.material.opacity = 1 - k; });
}

// ================= 畫面上的血條與飄字 =================
const overlay = $('overlay'), FTS = [], PV = V3();
function createBar(u) {
  const el = document.createElement('div');
  const w = u.kind === 'core' ? 0 : u.boss ? 110 : u.kind === 'hero' ? 62 : u.kind === 'tower' ? 40 : 34;
  if (!w) return;
  el.className = 'hb ' + (u.team === 'enemy' ? 'en' : 'al') + (u.kind === 'hero' ? ' hero' : '') + (u.isPlayer ? ' me' : '');
  el.style.width = w + 'px';
  el.innerHTML = '<i></i>' + (u.kind === 'hero' ? '<u><s></s></u><b></b>' : u.boss ? '<b>' + u.name + '</b>' : '');
  overlay.appendChild(el); u.bar = el; u.barW = w; u.barFill = el.firstChild;
  if (u.kind === 'hero') { u.barMp = el.querySelector('s'); u.barName = el.querySelector('b'); }
}
function removeBar(u) { if (u.bar) { u.bar.remove(); u.bar = null; } }
function ft(x, y, z, text, color = '#fff', size = 16) {
  if (FTS.length > 70) { FTS[0].el.remove(); FTS.shift(); }
  const el = document.createElement('div'); el.className = 'ft'; el.textContent = text; el.style.color = color; el.style.fontSize = size + 'px';
  overlay.appendChild(el); FTS.push({ el, x: x + rand(-0.4, 0.4), y, z, t: 0 });
}
function project(x, y, z) {
  PV.set(x, y, z).project(camera);
  return PV.z > 1 ? null : { x: (PV.x + 1) / 2 * innerWidth, y: (1 - PV.y) / 2 * innerHeight };
}
function updateOverlay(dt) {
  for (const u of units) {
    const c = project(u.x, u.height * 0.5 + (u.mesh.position.y || 0), u.z);
    if (c) { u.sx = c.x; u.sy = c.y; } else u.sx = -999;
    u.onScreen = !!c && c.x > -120 && c.x < innerWidth + 120 && c.y > -160 && c.y < innerHeight + 80;
    if (!u.bar) continue;
    if (u.kind === 'creep' && !u.boss && !u.elite && u.hp >= u.maxHp) { if (u.bar.style.display !== 'none') u.bar.style.display = 'none'; continue; }   // 滿血的小怪不顯示血條
    const p = project(u.x, u.height + 0.6 + (u.kind === 'tower' ? 0 : u.mesh.position.y), u.z);
    if (!p || p.x < -60 || p.x > innerWidth + 60 || p.y < 30 || p.y > innerHeight - 190 || (u.kind === 'tower' && u.hp >= u.maxHp && G.sel !== u)) { u.bar.style.display = 'none'; continue; }
    u.bar.style.display = '';
    u.bar.style.transform = `translate3d(${(p.x - u.barW / 2) | 0}px,${p.y | 0}px,0)`;
    u.barFill.style.width = clamp(u.hp / u.maxHp * 100, 0, 100) + '%';
    if (u.barMp) { u.barMp.style.width = clamp(u.mp / u.maxMp * 100, 0, 100) + '%'; u.barName.textContent = 'Lv' + u.level + ' ' + u.def.name.split('·')[1]; }
  }
  for (let i = FTS.length - 1; i >= 0; i--) {
    const f = FTS[i]; f.t += dt; f.y += dt * 2.2;
    const p = project(f.x, f.y, f.z);
    if (f.t > 1 || !p) { f.el.remove(); FTS.splice(i, 1); continue; }
    f.el.style.transform = `translate3d(${p.x | 0}px,${p.y | 0}px,0) translateX(-50%)`; f.el.style.opacity = 1 - f.t * f.t;
  }
}
function msg(text, cls = '') {
  const el = document.createElement('div'); el.className = 'msg ' + cls; el.textContent = text; $('msgs').appendChild(el);
  setTimeout(() => el.remove(), 4000);
  while ($('msgs').children.length > 4) $('msgs').firstChild.remove();
}

// ================= 音效 =================
let AC = null, noiseBuf = null; const sfxLast = {};
function initAudio() {
  if (AC) return;
  try { AC = new (window.AudioContext || window.webkitAudioContext)();
    noiseBuf = AC.createBuffer(1, AC.sampleRate * 0.6, AC.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch (e) { AC = null; }
}
function tone(type, f0, f1, dur, vol, delay = 0) {
  const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + delay;
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + dur);
}
function noise(dur, vol, freq) {
  const s = AC.createBufferSource(), g = AC.createGain(), f = AC.createBiquadFilter(), t = AC.currentTime;
  s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f); f.connect(g); g.connect(AC.destination); s.start(t); s.stop(t + dur);
}
// ---- 聲音與畫面震動只對「畫面內」發生的事有反應 ----
// SND.p = 目前正在處理的那個單位／投射物／特效的位置（null 代表玩家自己的操作或系統事件，一律有聲音）。
// 各個更新迴圈在處理每個東西之前會先把 SND.p 設好，sfx() 與 G.shake 再依這個位置判斷要不要理它。
const SND = { p: null, v: new THREE.Vector3(), ALWAYS: { alarm: 1, boss: 1, wave: 1, err: 1, ui_hover: 1, ui_click: 1, ui_pick: 1, ui_back: 1, ui_start: 1 } };
function sndIn(x, z, m = 0.06) { SND.v.set(x, 1, z).project(camera); return SND.v.z < 1 && Math.abs(SND.v.x) < 1 + m && SND.v.y > -1 - m && SND.v.y < 1 + m * 2; }
function sndHere() { const p = SND.p; return !p || G.state !== 'play' || sndIn(p.x, p.z); }
Object.defineProperty(G, 'shake', { get() { return this._shake || 0; }, set(v) { if (v > (this._shake || 0) && !sndHere()) return; this._shake = v; } });   // 畫面外的爆炸不震動（衰減照常）
function sfx(k) {
  if (!AC || G.speed > 2) return;
  if (!SND.ALWAYS[k] && !sndHere()) return;
  const now = performance.now(); if (now - (sfxLast[k] || 0) < 70) return; sfxLast[k] = now;
  switch (k) {
    case 'hit': noise(0.07, 0.10, 1400); break;
    case 'shoot': tone('triangle', 700, 300, 0.08, 0.05); break;
    case 'slash': noise(0.14, 0.14, 5000); tone('sawtooth', 900, 300, 0.12, 0.04); break;
    case 'dash': noise(0.25, 0.14, 1800); break;
    case 'blink': tone('sine', 400, 1600, 0.16, 0.10); break;
    case 'fire': noise(0.5, 0.16, 900); break;
    case 'buff': tone('sine', 330, 660, 0.3, 0.10); tone('sine', 495, 990, 0.3, 0.07, 0.08); break;
    case 'heal': tone('sine', 520, 780, 0.35, 0.10); tone('sine', 780, 1040, 0.3, 0.07, 0.12); break;
    case 'boom': noise(0.55, 0.4, 500); tone('sine', 120, 35, 0.5, 0.3); break;
    case 'boom2': noise(0.3, 0.2, 800); tone('sine', 160, 50, 0.25, 0.15); break;
    case 'zap': tone('sawtooth', 1400, 200, 0.12, 0.06); noise(0.08, 0.08, 6000); break;
    case 'coin': tone('square', 1200, 1200, 0.06, 0.04); tone('square', 1700, 1700, 0.1, 0.04, 0.06); break;
    case 'build': noise(0.18, 0.18, 700); tone('square', 200, 120, 0.15, 0.06); break;
    case 'lvl': [523, 659, 784, 1046].forEach((f, i) => tone('triangle', f, f, 0.22, 0.09, i * 0.09)); break;
    case 'wave': tone('sawtooth', 110, 165, 0.9, 0.12); tone('sawtooth', 165, 220, 0.9, 0.08, 0.15); break;
    case 'boss': tone('sawtooth', 70, 50, 1.6, 0.2); noise(1.2, 0.2, 300); break;
    case 'err': tone('square', 160, 120, 0.12, 0.05); break;
    case 'die': tone('sawtooth', 300, 60, 0.6, 0.12); break;
  }
}
