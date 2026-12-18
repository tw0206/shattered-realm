'use strict';
// ================= 地圖東南角的海灘（改版「暴雨怒浪」）=================
// 拉格納被暗流沖上岸的地方：沙灘、一直延伸到天邊的海、來回的浪，還有一艘擱淺的長船殘骸。
// 純場景：不出怪、不影響路線。這個檔案要在 hero15.js 之後載入（船身用 rgLoft 做）。
// 海岸線是一條斜線：x + z = BEACH.S1 以外是海，BEACH.S0 以外是沙（world.js 的樹、邊界山岩、models.js 的山都會避開這一角）。
const BEACH = { S0: 140, S1: 162, group: new THREE.Group(), t: 0, parts: [] };
(function () {
  // ---- 地面貼圖：東南角從草地漸變成沙，靠海的地方是顏色比較深的濕沙 ----
  const c = tcv.getContext('2d'), P = (x, z) => [W2C(x), W2C(z)], g = c.createLinearGradient(W2C(65), W2C(65), W2C(90), W2C(90));
  g.addColorStop(0, 'rgba(214,194,146,0)'); g.addColorStop(0.2, 'rgba(214,194,146,1)'); g.addColorStop(0.5, 'rgba(206,186,140,1)'); g.addColorStop(0.64, 'rgba(160,142,108,1)'); g.addColorStop(1, 'rgba(120,112,96,1)');
  c.save(); c.beginPath(); c.moveTo(...P(90, 36)); c.lineTo(...P(90, 90)); c.lineTo(...P(36, 90)); c.closePath(); c.clip(); c.fillStyle = g; c.fillRect(W2C(30), W2C(30), TEX, TEX);
  for (let i = 0; i < 900; i++) { const x = 40 + Math.random() * 50, z = 40 + Math.random() * 50; if (x + z < 142) continue; c.fillStyle = Math.random() < 0.5 ? 'rgba(255,245,215,.25)' : 'rgba(120,100,70,.22)'; c.fillRect(W2C(x), W2C(z), 1 + Math.random() * 2.5, 1 + Math.random() * 2.5); }
  c.restore(); groundTex.needsUpdate = true;

  // ---- 海與沙灘：整組轉 45 度，組內 u＝沿著海岸、v＝往海的方向（離地圖中心的距離）----
  const G0 = BEACH.group, K = Math.SQRT1_2, V0 = BEACH.S0 * K, V1 = BEACH.S1 * K; G0.rotation.y = Math.PI / 4; G0.userData.beach = true;
  const flat = (w, d, mat, v, y) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat); m.rotation.x = -Math.PI / 2; m.position.set(0, y, v); m.receiveShadow = true; G0.add(m); return m; };
  const basic = (col, op) => new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: op, depthWrite: false });
  flat(900, 520, new THREE.MeshStandardMaterial({ color: 0x031a30, roughness: 0.4, metalness: 0.2 }), V1 + 260, 0.05);          // 海
  flat(900, V1 - 90, new THREE.MeshStandardMaterial({ color: 0x9c8658, roughness: 1 }), (V1 + 90) / 2, -0.04);                                       // 地圖外的沙灘（地圖內的沙畫在地面貼圖上）
  flat(900, 6, new THREE.MeshStandardMaterial({ color: 0x5e5038, roughness: 0.8 }), V1 - 3, -0.03);
  flat(300, 80, new THREE.MeshStandardMaterial({ color: 0x2c5212, roughness: 1 }), 59, -0.07);                                                  // 靠海的濕沙
  const surge = flat(900, 12, basic(0x0a3556, 0.55), V1, 0.07), edge = flat(900, 0.7, basic(0xcfe6f2, 0.7), V1, 0.09);                                // 一陣一陣沖上沙灘的浪與浪頭的白沫
  const foam = [0, 1, 2].map(i => flat(900, 0.5 + i * 0.15, basic(0x9fc4d8, 0.3), V1 + 4 + i * 6, 0.08));                                           // 外海的幾道白浪
  BEACH.parts = { surge, edge, foam, V1 };

  // ---- 擱淺的長船：只剩船頭這一截，斜插在沙裡 ----
  const W = new THREE.Group(), wood = M(0x6b4a2a, 0, { roughness: 0.9 }), dark = M(0x3a2717, 0, { roughness: 0.95 }), iron = M(0x6f7780, 0, { metalness: 0.7, roughness: 0.45 }), cloth = M(0xd8cfb8, 0, { roughness: 1 });
  const hullMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide });
  const hull = new THREE.Mesh(rgLoft([[-2.2, 1.75, 0.12, 1.25, 0.6, 2.4], [0.5, 1.8, 0.12, 1.3, 0.6, 2.4], [3, 1.45, 0.12, 1.1, 0.75, 2.2], [4.9, 0.75, 0.1, 0.7, 1.1, 2], [6, 0.16, 0.08, 0.3, 1.6, 2]],
    (c, x, y, z, v) => { v > 0.5 ? c.setHex(0x2e1f12) : c.setHex(Math.floor((v + 1) * 4.5) % 2 ? 0x6b4a2a : 0x55391f); }, 18), hullMat); W.add(hull);
  const curve = new THREE.CatmullRomCurve3([[0, 1.45, 5.7], [0, 2.7, 6.6], [0, 4.0, 6.8], [0, 5.0, 6.2], [0, 5.3, 5.4]].map(p => new THREE.Vector3(...p)));
  W.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.2, 8, false), dark));                                                                     // 高高翹起的船首
  W.add(mk(GEO.box, dark, 0, 5.3, 5.0, 0.42, 0.46, 0.9), mk(GEO.box, dark, 0, 5.16, 4.4, 0.3, 0.26, 0.5));                                           // 龍頭
  for (const s of [-1, 1]) { const h = mk(GEO.cone6, cloth, s * 0.2, 5.75, 5.2, 0.08, 0.5, 0.08); h.rotation.z = -s * 0.4; W.add(h, mk(GEO.sphLow, M(0xffd24a, 0x805010), s * 0.22, 5.38, 4.75, 0.06, 0.06, 0.06)); }
  [[0.2, 0xb02a1e], [1.5, 0xe8e0c8], [2.8, 0x2a5a8a], [3.9, 0xb02a1e]].forEach(([z, col], i) => { const x = 1.8 - Math.max(0, z - 1) * 0.16, s = mk(GEO.cyl, M(col, 0, { roughness: 0.8 }), x, 0.85, z, 0.55, 0.08, 0.55); s.rotation.z = Math.PI / 2; s.rotation.y = -0.12;
    W.add(s, mk(GEO.sphLow, iron, x + 0.06, 0.85, z, 0.14, 0.14, 0.14)); });                                                                         // 掛在船舷的盾
  for (const z of [-1.2, 0.6, 2.4]) W.add(mk(GEO.box, wood, 0, 0.78, z, 2.9 - Math.max(0, z) * 0.35, 0.1, 0.42));
  for (const s of [-1, 1]) { const r = mk(GEO.box, wood, s * 1.62, 0.86, 0.6, 0.14, 0.26, 5.6); r.rotation.y = -s * 0.07; W.add(r); }
  const mast = mk(GEO.cyl8, wood, 1.2, 1.9, 1.0, 0.16, 4.4, 0.16); mast.rotation.z = -1.05; W.add(mast);                                             // 折斷倒下的桅杆
  const sc = document.createElement('canvas'); sc.width = 64; sc.height = 64; const sx = sc.getContext('2d'); for (let i = 0; i < 8; i++) { sx.fillStyle = i % 2 ? '#a3261c' : '#ddd3ba'; sx.fillRect(i * 8, 0, 8, 64); }
  const sail = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.6, 6, 4), new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(sc), roughness: 1, side: THREE.DoubleSide }));
  { const p = sail.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.28 * Math.sin(p.getX(i) * 2.2) + 0.18 * Math.sin(p.getY(i) * 3)); sail.geometry.computeVertexNormals(); }
  sail.position.set(3.3, 0.75, 1.3); sail.rotation.set(-1.25, 0.3, 0.2); W.add(sail);                                                                // 垂在地上的破帆
  W.position.set(-14, 0.5, V1 - 3.6); W.rotation.set(-0.1, Math.PI / 2 + 0.3, 0.22); W.scale.setScalar(1.2); G0.add(W);
  // 散落在沙灘上的東西：木板、木桶、斷槳
  const R = (a, b) => a + Math.random() * (b - a), put = (m, u, v, y) => { m.position.set(u, y, v); G0.add(m); return m; };
  for (let i = 0; i < 7; i++) { const b = put(mk(GEO.box, i % 2 ? wood : dark, 0, 0, 0, R(1.2, 2.2), 0.08, 0.3), R(-9, 9), V1 - R(1, 9), 0.06); b.rotation.set(R(-0.1, 0.1), R(0, 3.1), R(-0.1, 0.1)); }
  const barrel = (u, v, lie) => { const g = new THREE.Group(); g.add(mk(GEO.cyl, wood, 0, 0, 0, 0.45, 0.95, 0.45)); for (const y of [-0.3, 0.3]) { const h = mk(GEO.torus, iron, 0, y, 0, 0.46, 0.46, 0.6); h.rotation.x = Math.PI / 2; g.add(h); }
    if (lie) g.rotation.set(Math.PI / 2, 0, R(0, 3)); put(g, u, v, lie ? 0.42 : 0.46); };
  barrel(-4.5, V1 - 6.5, false); barrel(-5.6, V1 - 5.6, true); barrel(1.5, V1 - 1.4, true);
  const oar = new THREE.Group(); oar.add(mk(GEO.cyl8, wood, 0, 1.3, 0, 0.06, 2.6, 0.06), mk(GEO.box, wood, 0, 2.8, 0, 0.34, 0.9, 0.05)); oar.rotation.set(0.35, 0.8, 0.3); put(oar, 4.2, V1 - 5.5, 0);
  G0.traverse(o => { if (o.isMesh) o.castShadow = o.material === wood || o.material === dark || o.material === hullMat; });
  scene.add(G0);
  BLOCKS.push({ x: K * (-10 + V1 - 3.6), z: K * (10 + V1 - 3.6), r: 8 });   // 船的殘骸附近不能蓋塔
})();
// 浪：一陣一陣沖上來再退回去
const _updateAmbientBeach = updateAmbient;
updateAmbient = function (dt, t) { _updateAmbientBeach(dt, t); const p = BEACH.parts; if (!p.surge) return; BEACH.t += dt;
  const k = 0.5 + 0.5 * Math.sin(BEACH.t * 0.9), reach = 0.6 + 3.6 * k; p.surge.position.z = p.V1 + 6 - reach; p.edge.position.z = p.V1 - reach; p.edge.material.opacity = 0.35 + 0.5 * k; p.surge.material.opacity = 0.35 + 0.2 * k;
  p.foam.forEach((m, i) => { m.position.z = p.V1 + 4 + i * 6 - ((BEACH.t * 1.4 + i * 2) % 6); m.material.opacity = 0.12 + 0.3 * Math.abs(Math.sin(BEACH.t * 0.6 + i)); }); };
// 小地圖：東南角畫上海（小地圖的底圖是 ui.js 載入時從地面貼圖複製的，那時還沒有海）
addEventListener('load', () => { if (typeof miniBg === 'undefined') return; const c = miniBg.getContext('2d'), P = v => (v + MAP) / (2 * MAP) * miniBg.width, a = BEACH.S1 - MAP;
  c.fillStyle = '#1d5f8f'; c.beginPath(); c.moveTo(P(MAP), P(a)); c.lineTo(P(MAP), P(MAP)); c.lineTo(P(a), P(MAP)); c.closePath(); c.fill(); c.strokeStyle = 'rgba(235,248,255,.8)'; c.lineWidth = 1; c.beginPath(); c.moveTo(P(MAP), P(a)); c.lineTo(P(a), P(MAP)); c.stroke(); });
