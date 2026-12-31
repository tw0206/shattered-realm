'use strict';
// ================= 人生如戲的場景：一整座戲台 =================
// 只在「人生如戲」換上：地面變成深紅漆的木頭舞台地板（一條條木板）、三條路變成鋪了紅毯的走道（金邊）、
// 地圖四周圍上大紅布幕與金流蘇、路邊掛紅燈籠、幾根朱紅戲台柱、頭頂幾道緩緩掃動的聚光燈；燈光偏暗偏暖。
// 做法跟 mirror_scene.js（冥潭淵鏡的潭底）一樣：每一格檢查該不該套用，切換時記下原本的設定、離開時還原。
const STAGE = { on: false, tex: null, group: null, spots: [], saved: null };

// ---------- 地面：深紅漆木板＋紅毯走道 ----------
function stageGroundTex() {
  if (STAGE.tex) return STAGE.tex;
  const W = tcv.width, cv = document.createElement('canvas'); cv.width = cv.height = W; const c = cv.getContext('2d'), W2 = v => (v + MAP) / (MAP * 2) * W;
  c.fillStyle = '#4a3418'; c.fillRect(0, 0, W, W);
  // 木板：橫向一條條，每條顏色略有深淺、接縫錯開
  const ph = W / 90; for (let y = 0, row = 0; y < W; y += ph, row++) { const off = (row % 3) * W / 7;
    for (let x = -off; x < W; x += W / 3.5) { const k = 0.82 + Math.random() * 0.3; c.fillStyle = `rgb(${124 * k | 0},${88 * k | 0},${50 * k | 0})`; c.fillRect(x + 1, y + 1, W / 3.5 - 2, ph - 2);
      c.fillStyle = 'rgba(40,24,8,.45)'; c.fillRect(x, y, 2, ph); }
    c.fillStyle = 'rgba(40,24,8,.5)'; c.fillRect(0, y, W, 1.5); }
  // 木紋與漆面反光
  for (let i = 0; i < 2600; i++) { const x = Math.random() * W, y = Math.random() * W; c.fillStyle = `rgba(${Math.random() < 0.5 ? '255,226,170' : '60,36,12'},${0.03 + Math.random() * 0.05})`; c.fillRect(x, y, 6 + Math.random() * 30, 1 + Math.random()); }
  // 紅毯走道：外圈金邊、裡面深紅，中間一道細金線
  c.lineJoin = c.lineCap = 'round';
  const road = (w, col) => { c.lineWidth = w * W / 1024; c.strokeStyle = col; for (const p of PATHS) { c.beginPath(); p.forEach((q, i) => i ? c.lineTo(W2(q[0]), W2(q[1])) : c.moveTo(W2(q[0]), W2(q[1]))); c.lineTo(W2(CORE_POS.x), W2(CORE_POS.z)); c.stroke(); } };
  road(48, 'rgba(0,0,0,.4)'); road(42, '#9a7222'); road(37, '#4a0608'); road(33, '#640a0e'); road(2.2, 'rgba(230,180,90,.45)');
  // 中央廣場：一圈金色的戲台圓
  const px = W2(CORE_POS.x), pz = W2(CORE_POS.z);
  c.strokeStyle = 'rgba(232,184,80,.9)'; c.lineWidth = 6; c.beginPath(); c.arc(px, pz, 66, 0, 7); c.stroke(); c.lineWidth = 2; c.beginPath(); c.arc(px, pz, 76, 0, 7); c.stroke();
  // 怪物出口：從後台照出來的暗紅光
  for (const p of PATHS) { const x = W2(p[0][0]), y = W2(p[0][1]), rg = c.createRadialGradient(x, y, 5, x, y, 120); rg.addColorStop(0, 'rgba(255,140,60,.55)'); rg.addColorStop(0.5, 'rgba(160,30,10,.3)'); rg.addColorStop(1, 'rgba(60,8,4,0)'); c.fillStyle = rg; c.beginPath(); c.arc(x, y, 120, 0, 7); c.fill(); }
  const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return STAGE.tex = t;
}

// 樹、石頭的貼圖：去色後染成暖色，像戲台上用木頭、布做的道具佈景
const STAGE_ENV = new Map();
function stageEnvTex(t0) { if (STAGE_ENV.has(t0)) return STAGE_ENV.get(t0); const img = t0.image; if (!img || !img.width) return t0;
  const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height; const c = cv.getContext('2d'); c.drawImage(img, 0, 0);
  c.globalCompositeOperation = 'saturation'; c.fillStyle = '#808080'; c.fillRect(0, 0, cv.width, cv.height);
  c.globalCompositeOperation = 'multiply'; c.fillStyle = '#d8b080'; c.fillRect(0, 0, cv.width, cv.height); c.globalCompositeOperation = 'source-over';
  const t = new THREE.CanvasTexture(cv); t.encoding = t0.encoding; t.flipY = t0.flipY; t.wrapS = t0.wrapS; t.wrapT = t0.wrapT; STAGE_ENV.set(t0, t); return t; }

// ---------- 立體的佈置：四周的布幕、燈籠、戲台柱、聚光燈 ----------
function stageProps() {
  if (STAGE.group) return STAGE.group;
  const g = new THREE.Group();
  const curtTex = canvasTex(256, 256, (c, w, h) => { for (let x = 0; x < w; x += 16) { const gr = c.createLinearGradient(x, 0, x + 16, 0); gr.addColorStop(0, '#4a0608'); gr.addColorStop(0.45, '#b0181c'); gr.addColorStop(0.7, '#8a1014'); gr.addColorStop(1, '#3a0406'); c.fillStyle = gr; c.fillRect(x, 0, 16, h); }
    const v = c.createLinearGradient(0, 0, 0, h); v.addColorStop(0, 'rgba(0,0,0,.35)'); v.addColorStop(0.2, 'rgba(0,0,0,0)'); v.addColorStop(0.85, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.5)'); c.fillStyle = v; c.fillRect(0, 0, w, h); });
  curtTex.wrapS = THREE.RepeatWrapping;
  const curtMat = new THREE.MeshStandardMaterial({ map: curtTex, roughness: 0.85, side: THREE.DoubleSide }), gold = M(0xd8a83a, 0x3a2400, { metalness: 0.7, roughness: 0.3 }), red = M(0x6a0a0e, 0x140102, { roughness: 0.55 }), wood = M(0x3a1a0c, 0, { roughness: 0.7 });
  // 四周的布幕：比地圖再外面一點，高 26；上緣一條金色橫桿、垂著流蘇
  const E = MAP + 3, H = 26;
  for (const [x, z, ry, len] of [[0, -E, 0, E * 2], [0, E, Math.PI, E * 2], [-E, 0, Math.PI / 2, E * 2], [E, 0, -Math.PI / 2, E * 2]]) {
    const mat = curtMat.clone(); mat.map = curtTex.clone(); mat.map.repeat.set(len / 7, 1); mat.map.needsUpdate = true;
    const cu = new THREE.Mesh(new THREE.PlaneGeometry(len, H, 1, 1), mat); cu.position.set(x, H / 2 - 0.5, z); cu.rotation.y = ry; g.add(cu);
    const bar = mk(GEO.box, gold, x, H - 0.3, z, Math.abs(Math.sin(ry)) > 0.5 ? 0.6 : len, 0.6, Math.abs(Math.sin(ry)) > 0.5 ? len : 0.6); g.add(bar);
    for (let i = 0; i < len / 4; i++) { const k = -len / 2 + 2 + i * 4, fx = Math.abs(Math.sin(ry)) > 0.5 ? x : x + k, fz = Math.abs(Math.sin(ry)) > 0.5 ? z + k : z;
      g.add(mk(GEO.cone6, gold, fx, H - 1.6, fz, 0.35, 1.6, 0.35)); } }
  // 戲台柱：中央廣場四角各一根朱紅柱、金色柱頭
  for (const [dx, dz] of [[-17, -17], [17, -17], [-17, 17], [17, 17]]) { const x = CORE_POS.x + dx, z = CORE_POS.z + dz * 0.6;
    if (pathDist(x, z) < 4) continue; g.add(mk(GEO.cyl8, red, x, 6, z, 0.9, 12, 0.9), mk(GEO.cyl8, gold, x, 12.2, z, 1.25, 0.6, 1.25), mk(GEO.cyl8, wood, x, 0.3, z, 1.3, 0.6, 1.3)); }
  // 紅燈籠：沿著三條路的兩側，每隔一段一盞（木桿＋燈籠＋金穗），會發一點暖光
  const lantern = M(0xa8121a, 0x8a1208, { roughness: 0.5 }); let n = 0;
  for (const p of PATHS) for (let i = 1; i < p.length; i++) { const [x0, z0] = p[i - 1], [x1, z1] = p[i], L = Math.hypot(x1 - x0, z1 - z0), nx = -(z1 - z0) / L, nz = (x1 - x0) / L;
    for (let d = 6; d < L; d += 22) { if (n > 46) break; const k = d / L, side = (n % 2 ? 1 : -1) * 6.5, x = x0 + (x1 - x0) * k + nx * side, z = z0 + (z1 - z0) * k + nz * side;
      if (pathDist(x, z) < 4 || Math.hypot(x - CORE_POS.x, z - CORE_POS.z) < 20) continue;
      const lg = new THREE.Group(); lg.position.set(x, 0, z); lg.add(mk(GEO.cyl8, wood, 0, 2.6, 0, 0.12, 5.2, 0.12), mk(GEO.box, wood, 0.7 * Math.sign(side), 5.1, 0, 1.5, 0.12, 0.12));
      const lb = mk(GEO.sph, lantern, 1.3 * Math.sign(side), 4.3, 0, 0.55, 0.7, 0.55); lb.castShadow = false; lg.add(lb, mk(GEO.cyl8, gold, 1.3 * Math.sign(side), 4.95, 0, 0.32, 0.12, 0.32), mk(GEO.cyl8, gold, 1.3 * Math.sign(side), 3.62, 0, 0.32, 0.12, 0.32), mk(GEO.cone6, gold, 1.3 * Math.sign(side), 3.25, 0, 0.12, 0.6, 0.12));
      if (typeof glowMat === 'function') { const gl = new THREE.Sprite(glowMat(0xff3818, 0.5)); gl.position.set(1.3 * Math.sign(side), 4.3, 0); gl.scale.set(4, 4, 1); lg.add(gl); }
      g.add(lg); n++; } }
  // 聚光燈：從高處斜照下來的淡金色光錐，緩緩掃過路面
  for (let i = 0; i < 4; i++) { const cone = new THREE.Mesh(new THREE.ConeGeometry(7, 34, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd090, transparent: true, opacity: 0.045, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    const piv = new THREE.Group(); piv.position.set(CORE_POS.x + (i - 1.5) * 26, 34, CORE_POS.z - 40 - (i % 2) * 24); cone.position.y = -17; piv.add(cone); g.add(piv); STAGE.spots.push({ piv, ph: i * 1.7, sp: 0.18 + i * 0.04 }); }
  g.visible = false; scene.add(g); return STAGE.group = g;
}

// ---------- 套用／還原 ----------
function stageScene(on) {
  on = !!on; if (on === STAGE.on) return; STAGE.on = on;
  const hemi = scene.children.find(o => o.isHemisphereLight);
  if (!STAGE.saved) STAGE.saved = { bg: scene.background.getHex(), fog: scene.fog.color.getHex(), near: scene.fog.near, far: scene.fog.far, map: ground.material.map, outer: outer.material.color.getHex(),
    hs: hemi && hemi.color.getHex(), hg: hemi && hemi.groundColor.getHex(), hi: hemi && hemi.intensity, sc: sun.color.getHex(), si: sun.intensity, env: Object.values(_envMats).map(m => [m, m.color.getHex()]),
    rifts: RIFTS.map(d => ({ d, c: d.material.color.getHex(), light: d.parent.children.find(o => o.isPointLight) })) };
  const S = STAGE.saved;
  scene.background.setHex(on ? 0x0c0805 : S.bg); scene.fog.color.setHex(on ? 0x140c06 : S.fog); scene.fog.near = on ? 80 : S.near; scene.fog.far = on ? 220 : S.far;
  ground.material.map = on ? stageGroundTex() : S.map; ground.material.needsUpdate = true; outer.material.color.setHex(on ? 0x0a0304 : S.outer);
  if (hemi) { hemi.color.setHex(on ? 0xffe4c0 : S.hs); hemi.groundColor.setHex(on ? 0x281808 : S.hg); hemi.intensity = on ? 0.52 : S.hi; }
  sun.color.setHex(on ? 0xffd4a0 : S.sc); sun.intensity = on ? 0.62 : S.si;
  // 樹、石頭：染成偏暗的暖色，像戲台上的道具佈景
  for (const m of Object.values(_envMats)) if (!S.env.some(e => e[0] === m)) S.env.push([m, m.color.getHex()]);
  // 貼圖本身是綠的，乘顏色改不掉：換成「去色後上暖色」的一份貼圖
  for (const [m, c0] of S.env) { if (m.drMap0 === undefined) m.drMap0 = m.map; m.color.setHex(c0); m.map = on && m.drMap0 ? stageEnvTex(m.drMap0) : m.drMap0; m.needsUpdate = true; }
  for (const o of DECOR.old || []) if (o.material && o.material.color) { if (o.drC0 === undefined) o.drC0 = o.material.color.getHex(); o.material.color.setHex(on ? 0x5a2a1a : o.drC0); }
  for (const r of S.rifts) { r.d.material.color.setHex(on ? 0xff9040 : r.c); if (r.light) r.light.color.setHex(on ? 0xff7030 : 0xa040ff); }
  stageProps().visible = on;
  if (typeof miniBg !== 'undefined') { const mc = miniBg.getContext('2d');
    if (!STAGE.mini0) { STAGE.mini0 = document.createElement('canvas'); STAGE.mini0.width = miniBg.width; STAGE.mini0.height = miniBg.height; STAGE.mini0.getContext('2d').drawImage(miniBg, 0, 0); }
    mc.clearRect(0, 0, miniBg.width, miniBg.height); mc.drawImage(on ? stageGroundTex().image : STAGE.mini0, 0, 0, miniBg.width, miniBg.height); }
  for (const mo of MOTES) { if (mo.c0d === undefined) mo.c0d = mo.p.material.color.getHex(); mo.p.material.color.setHex(on ? 0xffc070 : mo.c0d); }
}
const _updateAmbientStage = updateAmbient;
updateAmbient = function (dt, t) {
  const want = !!(G.diff && G.diff.drama) && (G.state === 'play' || G.state === 'over');
  if (want !== STAGE.on) { try { stageScene(want); } catch (e) { console.error(e); STAGE.on = want; } }
  _updateAmbientStage(dt, t);
  if (STAGE.on) for (const s of STAGE.spots) { s.piv.rotation.z = Math.sin(t * s.sp + s.ph) * 0.45; s.piv.rotation.x = Math.cos(t * s.sp * 0.7 + s.ph) * 0.3; }
};
