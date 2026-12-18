'use strict';
// ================= 冥潭淵鏡的場景：深夜的潭底＋破碎的鏡子碎片 =================
// 只在「冥潭淵鏡」難度換上這一套：地面變成深藍黑的濕地（上面有鏡面裂痕與碎片的反光）、天空與霧壓暗、冷色月光、
// 樹石染成深青色、地上插著與半空飄著鏡子碎片、怪物出口的裂縫改成暗紅色。其他難度維持原本的樣子。
// 另外：普通／困難／地獄的首領波有 10% 機率「變異」——那一波的首領換成一位英雄的倒影（其他規則照原難度）。
// 這個檔案要在 mirror.js 之後載入。

const ABYSS = { on: false, tex: null, group: null, shards: [], saved: null };

// ---------- 地面貼圖：拿原本的地面去色、壓成深藍，再畫上鏡面裂痕、碎片反光與出口的暗紅光 ----------
function abyssGroundTex() {
  if (ABYSS.tex) return ABYSS.tex;
  const W = tcv.width, cv = document.createElement('canvas'); cv.width = cv.height = W; const c = cv.getContext('2d'), W2 = v => (v + MAP) / (MAP * 2) * W;
  c.drawImage(tcv, 0, 0);
  c.globalCompositeOperation = 'saturation'; c.fillStyle = '#808080'; c.fillRect(0, 0, W, W);        // 去色
  c.globalCompositeOperation = 'multiply'; c.fillStyle = '#20405e'; c.fillRect(0, 0, W, W);          // 壓成深藍
  c.globalCompositeOperation = 'multiply'; c.fillStyle = '#8898a8'; c.fillRect(0, 0, W, W);
  c.globalCompositeOperation = 'source-over';
  // 潭水的暗斑與微光
  for (let i = 0; i < 900; i++) { const x = Math.random() * W, y = Math.random() * W, r = 10 + Math.random() * 46; c.fillStyle = `rgba(${6 + Math.random() * 10 | 0},${18 + Math.random() * 20 | 0},${34 + Math.random() * 30 | 0},${0.05 + Math.random() * 0.1})`; c.beginPath(); c.ellipse(x, y, r, r * (0.4 + Math.random() * 0.5), Math.random() * 3.14, 0, 7); c.fill(); }
  // 道路：壓暗之後幾乎看不見，重新描一次——深色的濕石板路，兩側一道冷光的邊，認得出三條路往哪走
  c.lineJoin = c.lineCap = 'round';
  const road = (w, col) => { c.lineWidth = w * W / 1024; c.strokeStyle = col; for (const p of PATHS) { c.beginPath(); p.forEach((q, i) => i ? c.lineTo(W2(q[0]), W2(q[1])) : c.moveTo(W2(q[0]), W2(q[1]))); c.lineTo(W2(CORE_POS.x), W2(CORE_POS.z)); c.stroke(); } };
  road(46, 'rgba(110,190,235,.30)'); road(40, '#0c1826'); road(36, '#27405a'); road(22, '#30506e');
  for (let i = 0; i < 2200; i++) { const x = rand(-MAP, MAP), z = rand(-MAP, MAP); if (pathDist(x, z) < 3.2) { c.fillStyle = `rgba(${rand(90, 170) | 0},${rand(150, 210) | 0},${rand(190, 240) | 0},.22)`; c.fillRect(W2(x), W2(z), rand(2, 5), rand(2, 5)); } }
  // 鏡面裂痕：從幾個落點放射出去的細亮線
  c.lineCap = 'round';
  for (let k = 0; k < 26; k++) { const cx = Math.random() * W, cy = Math.random() * W, n = 5 + (Math.random() * 5 | 0);
    for (let i = 0; i < n; i++) { let a = Math.random() * 6.283, x = cx, y = cy; c.beginPath(); c.moveTo(x, y); const seg = 3 + (Math.random() * 4 | 0);
      for (let s = 0; s < seg; s++) { a += (Math.random() - 0.5) * 0.7; const l = 14 + Math.random() * 46; x += Math.cos(a) * l; y += Math.sin(a) * l; c.lineTo(x, y); }
      c.strokeStyle = `rgba(150,220,255,${0.10 + Math.random() * 0.16})`; c.lineWidth = 0.8 + Math.random() * 1.6; c.stroke(); } }
  // 碎片的反光：一片片不規則的多邊形
  for (let k = 0; k < 420; k++) { const x = Math.random() * W, y = Math.random() * W, r = 4 + Math.random() * 16, n = 3 + (Math.random() * 3 | 0), a0 = Math.random() * 6.283;
    c.beginPath(); for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283 + (Math.random() - 0.5) * 0.6, rr = r * (0.5 + Math.random() * 0.7); i ? c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } c.closePath();
    const g = c.createLinearGradient(x - r, y - r, x + r, y + r); g.addColorStop(0, `rgba(190,235,255,${0.10 + Math.random() * 0.2})`); g.addColorStop(1, 'rgba(40,90,140,0.04)'); c.fillStyle = g; c.fill();
    c.strokeStyle = 'rgba(190,235,255,0.22)'; c.lineWidth = 0.7; c.stroke(); }
  // 怪物出口：暗紅的光暈（蓋掉原本的紫色）
  for (const p of PATHS) { const x = W2(p[0][0]), y = W2(p[0][1]), rg = c.createRadialGradient(x, y, 5, x, y, 130); rg.addColorStop(0, 'rgba(170,20,30,.8)'); rg.addColorStop(0.5, 'rgba(90,8,16,.4)'); rg.addColorStop(1, 'rgba(40,4,8,0)'); c.fillStyle = rg; c.beginPath(); c.arc(x, y, 130, 0, 7); c.fill(); }
  // 世界樹廣場的光圈留著（冷光）
  const px = W2(CORE_POS.x), pz = W2(CORE_POS.z); c.strokeStyle = 'rgba(120,235,255,.75)'; c.lineWidth = 4; c.beginPath(); c.arc(px, pz, 64, 0, 7); c.stroke();
  const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return ABYSS.tex = t;
}

// ---------- 立體的鏡子碎片：插在地上的大碎片＋半空緩緩轉動的小碎片 ----------
function abyssShards() {
  if (ABYSS.group) return ABYSS.group;
  const g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: 0x9fd8ff, metalness: 0.95, roughness: 0.12, emissive: 0x0a2a40, side: THREE.DoubleSide }), edge = new THREE.MeshBasicMaterial({ color: 0xbfeeff, transparent: true, opacity: 0.55, side: THREE.DoubleSide });
  const shard = (w, h) => { const n = 4 + (Math.random() * 3 | 0), pts = []; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + (Math.random() - 0.5) * 0.7, r = 0.5 + Math.random() * 0.5; pts.push(new THREE.Vector2(Math.cos(a) * r * w, Math.sin(a) * r * h)); } return new THREE.ShapeGeometry(new THREE.Shape(pts)); };
  let made = 0;
  for (let i = 0; i < 400 && made < 46; i++) { const x = rand(-MAP + 8, MAP - 8), z = rand(-MAP + 8, MAP - 8);
    if (pathDist(x, z) < 6 || Math.hypot(x - CORE_POS.x, z - CORE_POS.z) < 22 || (x > 0 && z > 0 && x + z > 130)) continue;
    const big = made < 26, h = big ? rand(2.5, 6.5) : rand(0.8, 1.8), w = h * rand(0.35, 0.6), m = new THREE.Mesh(shard(w, h), mat), e = new THREE.Mesh(m.geometry, edge); e.scale.setScalar(1.04); e.position.z = -0.02; m.add(e);
    if (big) { m.position.set(x, h * 0.55, z); m.rotation.set(rand(-0.35, 0.35), rand(0, 6.28), rand(-0.5, 0.5)); m.castShadow = true; }
    else { m.position.set(x, rand(3, 9), z); m.rotation.set(rand(0, 6.28), rand(0, 6.28), rand(0, 6.28)); ABYSS.shards.push({ m, y: m.position.y, s: rand(0.2, 0.6), ph: rand(0, 6.28) }); }
    g.add(m); made++; }
  g.visible = false; scene.add(g); return ABYSS.group = g;
}

// ---------- 套用／還原 ----------
function abyssScene(on) {
  on = !!on; if (on === ABYSS.on) return; ABYSS.on = on;
  const hemi = scene.children.find(o => o.isHemisphereLight);
  if (!ABYSS.saved) ABYSS.saved = { bg: scene.background.getHex(), fog: scene.fog.color.getHex(), near: scene.fog.near, far: scene.fog.far, map: ground.material.map, outer: outer.material.color.getHex(),
    hs: hemi && hemi.color.getHex(), hg: hemi && hemi.groundColor.getHex(), hi: hemi && hemi.intensity, sc: sun.color.getHex(), si: sun.intensity, env: Object.values(_envMats).map(m => [m, m.color.getHex()]),
    rifts: RIFTS.map(d => ({ d, c: d.material.color.getHex(), ring: d.parent.children[1], rm: d.parent.children[1].material, light: d.parent.children.find(o => o.isPointLight) })) };
  const S = ABYSS.saved;
  scene.background.setHex(on ? 0x03070d : S.bg); scene.fog.color.setHex(on ? 0x050d18 : S.fog); scene.fog.near = on ? 70 : S.near; scene.fog.far = on ? 190 : S.far;
  ground.material.map = on ? abyssGroundTex() : S.map; ground.material.needsUpdate = true; outer.material.color.setHex(on ? 0x04080e : S.outer);
  if (hemi) { hemi.color.setHex(on ? 0x7fb0e0 : S.hs); hemi.groundColor.setHex(on ? 0x0a1826 : S.hg); hemi.intensity = on ? 0.62 : S.hi; }
  sun.color.setHex(on ? 0xa8d0ff : S.sc); sun.intensity = on ? 0.6 : S.si;
  // 樹、石頭等場景物件：整體染成深青色（新載入的材質也補進來）
  for (const m of Object.values(_envMats)) if (!S.env.some(e => e[0] === m)) S.env.push([m, m.color.getHex()]);
  for (const [m, c0] of S.env) { m.color.setHex(c0); if (on) m.color.multiply(new THREE.Color(0x4f7f9f)); }
  // 怪物出口的裂縫：暗紅色
  const red = M(0x8a0c14, 0x8a0c14);
  for (const r of S.rifts) { r.d.material.color.setHex(on ? 0xff2a30 : r.c); if (r.ring && r.ring.isMesh) r.ring.material = on ? red : r.rm; if (r.light) r.light.color.setHex(on ? 0xff2020 : 0xa040ff); }
  abyssShards().visible = on;
  // 小地圖的底圖也跟著換（第一次切換時先把原本的底圖存起來，切回來時還原）
  if (typeof miniBg !== 'undefined') { const mc = miniBg.getContext('2d');
    if (!ABYSS.mini0) { ABYSS.mini0 = document.createElement('canvas'); ABYSS.mini0.width = miniBg.width; ABYSS.mini0.height = miniBg.height; ABYSS.mini0.getContext('2d').drawImage(miniBg, 0, 0); }
    mc.clearRect(0, 0, miniBg.width, miniBg.height); mc.drawImage(on ? abyssGroundTex().image : ABYSS.mini0, 0, 0, miniBg.width, miniBg.height);
    if (on) { mc.fillStyle = 'rgba(120,190,240,.10)'; mc.fillRect(0, 0, miniBg.width, miniBg.height); } }   // 縮小後太暗，整體提亮一點才看得出路
  for (const mo of MOTES) { if (mo.c0 === undefined) mo.c0 = mo.p.material.color.getHex(); mo.p.material.color.setHex(on ? 0x8fd8ff : mo.c0); }
}
// 每一格檢查一次現在該不該是潭底場景（開新局、讀檔、回主選單、看技能展示都會自動切換），不用去攔每一個進出遊戲的入口
const _updateAmbientAbyss = updateAmbient;
updateAmbient = function (dt, t) {
  const want = !!(G.diff && G.diff.mirror) && (G.state === 'play' || G.state === 'over');
  if (want !== ABYSS.on) { try { abyssScene(want); } catch (e) { console.error(e); ABYSS.on = want; } }
  _updateAmbientAbyss(dt, t);
  if (ABYSS.on) for (const s of ABYSS.shards) { s.m.rotation.y += dt * s.s; s.m.rotation.x += dt * s.s * 0.4; s.m.position.y = s.y + Math.sin(t * 0.6 + s.ph) * 0.5; }
};

// ---------- 首領波變異：普通／困難／地獄的第 5、10、15、20、25 波，各有 10% 機率由英雄的倒影取代原本的首領 ----------
const MIRROR_MUT = 0.1;
const _startWaveMut = startWave;
startWave = function (w) {
  if (G.diff && !G.diff.mirror && !G.diff.drama && !G.endless && w % 5 === 0 && w < 30 && Math.random() < MIRROR_MUT) { G.mutWave = w; msg(TR('來自冥潭淵鏡的氣息，讓裂縫發生變異……'), 'bad'); }
  return _startWaveMut(w);
};
