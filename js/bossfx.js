'use strict';
// ================= 首領的專屬特效：每隻首領身上帶著不同的光環、環繞物與粒子，增加壓迫感 =================
// 掛在首領模型上的東西（環繞物、地面法陣）跟著首領走；粒子、光柱則是每隔一小段時間在腳邊放出來。
// 首領不在畫面內時不放粒子（省效能）。
const BOSS_FX = {
  // 腐化巨像：碎石繞身、每一步揚起塵土
  b5: { col: 0xd8a850, orbit: { n: 5, r: 3.4, y: 2.6, geo: 'dode', size: 0.8, mat: [0x7a6648, 0x2a1c08], spd: 0.9, bob: 0.5 }, aura: 5.5,
    tick(u, f) { if (f.every(0.55)) { fxRing(u.x, u.z, 4.2, 0xb89860, 0.5, 0.15, 0.5); fxBurst(u.x + rand(-1.5, 1.5), 0.3, u.z + rand(-1.5, 1.5), 0x9a8460, 10, 5, 0.42, 0.8); } } },
  // 虛空織魂者：魂火繞身、身後拖著紫色殘絲，偶爾有絲線連到地面
  b10: { col: 0xa060ff, orbit: { n: 6, r: 3.0, y: 3.4, glow: 2.6, spd: -1.6, bob: 1.2 }, aura: 6,
    tick(u, f) { if (f.every(0.12)) fxBurst(u.x + rand(-1.2, 1.2), rand(1, 5), u.z + rand(-1.2, 1.2), 0xb080ff, 3, 1.8, 0.36, 1.1);
      if (f.every(0.7)) { const a = rand(0, 6.28), r = rand(3, 6); fxBeam(V3(u.x, u.height * 0.7, u.z), V3(u.x + Math.cos(a) * r, 0.1, u.z + Math.sin(a) * r), 0xc090ff, 0.35, 0.05); } } },
  // 深淵獵主：兩道血色刀光繞身急轉、腳下拖出紅色殘影
  b15: { col: 0xff3050, orbit: { n: 2, r: 3.0, y: 2.4, geo: 'blade', mat: [0xff5060, 0xff2040], spd: 5.5, bob: 0 }, aura: 5,
    tick(u, f) { if (f.every(0.16)) fxRing(u.x, u.z, 2.6, 0xff3050, 0.35, 0.12, 0.7); if (f.every(0.3)) fxBurst(u.x, 1.2, u.z, 0xff4060, 6, 8, 0.3, 0.45); } },
  // 燼滅魔將：腳下火圈、餘燼不斷往上飄，偶爾噴出火柱
  b20: { col: 0xff7a20, orbit: { n: 4, r: 3.2, y: 1.6, glow: 3.0, spd: 2.2, bob: 0.8, col2: 0xffb040 }, aura: 6.5,
    tick(u, f) { if (f.every(0.07)) fxBurst(u.x + rand(-2.4, 2.4), rand(0.2, 1.5), u.z + rand(-2.4, 2.4), Math.random() < 0.5 ? 0xff7a20 : 0xffc040, 3, 3.2, 0.4, 1.1);
      if (f.every(0.9)) { const a = rand(0, 6.28), r = rand(2.5, 5); fxPillar(u.x + Math.cos(a) * r, u.z + Math.sin(a) * r, 0xff6a10, 0.7, 6, 0.5); } } },
  // 碎星巨獸：星辰碎片在外圈環繞、不時有星光從天而降
  b25: { col: 0x60b0ff, orbit: { n: 7, r: 4.4, y: 4.2, geo: 'octa', size: 0.6, mat: [0xdff0ff, 0x60b0ff], spd: 0.7, bob: 1.6 }, aura: 7,
    tick(u, f) { if (f.every(0.45)) { const a = rand(0, 6.28), r = rand(2, 7); fxPillar(u.x + Math.cos(a) * r, u.z + Math.sin(a) * r, 0x9fd0ff, 0.35, 14, 0.45); }
      if (f.every(0.2)) fxBurst(u.x + rand(-3, 3), rand(3, 8), u.z + rand(-3, 3), 0xdff0ff, 2, 1.2, 0.34, 1.0); } },
  // 虛蝕之主·終焉：雙層暗紫法陣、黑紫雷電劈向四周、週期性的衝擊波
  b30: { col: 0xc040ff, orbit: { n: 8, r: 4.8, y: 3.0, glow: 3.0, spd: -1.0, bob: 2.2, col2: 0xff4090 }, aura: 9,
    tick(u, f) { if (f.every(0.28)) { const a = rand(0, 6.28), r = rand(4, 9); fxBeam(V3(u.x + rand(-1, 1), u.height + 3, u.z + rand(-1, 1)), V3(u.x + Math.cos(a) * r, 0.1, u.z + Math.sin(a) * r), Math.random() < 0.5 ? 0xd070ff : 0xff60c0, 0.22, 0.12); }
      if (f.every(1.6)) { fxRing(u.x, u.z, 10, 0xb040ff, 0.9, 0.2, 0.2); fxRing(u.x, u.z, 6, 0xff50a0, 0.7, 0.25, 0.2); }
      if (f.every(0.1)) fxBurst(u.x + rand(-3, 3), rand(0.5, 6), u.z + rand(-3, 3), 0x9030d0, 3, 2.4, 0.44, 1.2); } },
};
// 無限模式的四種首領：依顏色套用一組通用的特效
const BOSS_FX_ENDLESS = { 0x402060: 0xc060ff, 0x602020: 0xff5030, 0x204060: 0x50a0ff, 0x505010: 0xe0d040 };
function bossFxDef(u) {
  if (u.w <= 30 && BOSS_FX['b' + u.w]) return Object.assign({ rune: 'b' + u.w }, BOSS_FX['b' + u.w]);
  const c = (u.bd && BOSS_FX_ENDLESS[u.bd.col]) || 0xc060ff;
  return { col: c, orbit: { n: 6, r: 3.8, y: 3, glow: 2.6, spd: 1.4, bob: 1.4 }, aura: 7,
    tick(u, f) { if (f.every(0.14)) fxBurst(u.x + rand(-2.5, 2.5), rand(0.5, 5), u.z + rand(-2.5, 2.5), c, 3, 2.4, 0.4, 1.1); if (f.every(1.4)) fxRing(u.x, u.z, 8, c, 0.8, 0.2, 0.2); } };
}
// 首領腳下法陣的大小：法陣半徑＝aura × 這個倍數（原本是 2 倍，半徑 11～23，蓋住大半個畫面；7.02 改成 0.6 倍，約首領身體的 1.5 倍）
const BOSS_AURA_K = 0.6;
const BLADE_GEO = new THREE.TorusGeometry(1, 0.09, 6, 20, Math.PI * 0.6);
function attachBossFx(u) {
  const d = bossFxDef(u), k = u.final || (u.bd && u.bd.final) ? 1.3 : 1, g = new THREE.Group(), o = d.orbit, items = [];
  g.scale.setScalar(1 / (u.mesh.scale.x || 1)); u.mesh.add(g);   // 模型本身有縮放，這個群組把它抵銷掉，裡面就可以用遊戲的實際尺寸
  const mkAura = (r, spin) => { const m = auraMesh(d.col, 1, 'boss'); if (typeof bossRuneTex === 'function') m.material.map = bossRuneTex(bossRuneKind(u, d)); m.rotation.x = -Math.PI / 2; m.position.y = 0.14; m.scale.setScalar(r * BOSS_AURA_K * k); m.userData.spin = spin; m.castShadow = false; g.add(m); return m; };
  const auras = [mkAura(d.aura, 0.5)]; if (d.aura2) auras.push(mkAura(d.aura2, -0.9));
  const halo = new THREE.Sprite(glowMat(d.col, 0.5)); halo.scale.set(11 * k, 13 * k, 1); halo.position.y = u.height * 0.5; g.add(halo);   // 身後一大團代表色的光暈
  const beam = new THREE.Mesh(GEO.tube, fxMat(d.col, 0.22)); beam.scale.set(2.6 * k, 16, 2.6 * k); beam.position.y = 8; g.add(beam); if (typeof glowOn === 'function') glowOn(beam);   // 腳下往上的光柱
  for (let i = 0; i < o.n; i++) { let m;
    if (o.glow) { m = new THREE.Sprite(glowMat(i % 2 && o.col2 ? o.col2 : d.col, 0.95)); m.scale.setScalar(o.glow); }
    else if (o.geo === 'blade') { m = new THREE.Mesh(BLADE_GEO, M(o.mat[0], o.mat[1])); m.scale.setScalar(2.4); m.rotation.x = Math.PI / 2; }
    else { m = new THREE.Mesh(GEO[o.geo], M(o.mat[0], o.mat[1])); m.scale.setScalar(o.size * (0.75 + (i % 3) * 0.2)); }
    m.castShadow = false; if (typeof glowOn === 'function' && (o.glow || o.geo !== 'dode')) glowOn(m); g.add(m); items.push(m); }
  const f = { t: 0, dt: 0, every(p) { return Math.floor(this.t / p) !== Math.floor((this.t - this.dt) / p); } };
  u.bossFx = dt => { f.t += dt; f.dt = dt;
    for (const a of auras) a.rotation.z += dt * a.userData.spin; halo.material.opacity = 0.42 + 0.14 * Math.sin(f.t * 3); beam.rotation.y += dt * 0.8; beam.material.opacity = 0.16 + 0.08 * Math.sin(f.t * 2.3);
    items.forEach((m, i) => { const a = f.t * o.spd + i / o.n * Math.PI * 2, r = o.r * k * (1 + 0.08 * Math.sin(f.t * 2 + i));
      m.position.set(Math.cos(a) * r, (o.y + Math.sin(f.t * 1.7 + i * 1.3) * o.bob * 0.5) * k, Math.sin(a) * r);
      if (o.geo === 'blade') m.rotation.z = -a + Math.PI / 2; else if (!o.glow) { m.rotation.x += dt * 1.5; m.rotation.y += dt * 1.1; } });
    if (u.onScreen !== false && FX.length < 260) d.tick(u, f); };
  // 登場瞬間：一圈衝擊波加光柱
  fxRing(u.x, u.z, 12 * k, d.col, 1.0, 0.2, 0.1); fxPillar(u.x, u.z, d.col, 3 * k, 18, 0.9); fxBurst(u.x, 2, u.z, d.col, 40, 14, 0.3, 0.9);
}
const _spawnEnemyBF = spawnEnemy;
spawnEnemy = function (type, lane, w) { const u = _spawnEnemyBF(type, lane, w); if (type === 'boss') { try { attachBossFx(u); } catch (e) { console.error(e); } } return u; };
const _creepUpdateBF = creepUpdate;
creepUpdate = function (u, dt) { if (u.bossFx) u.bossFx(dt); _creepUpdateBF(u, dt); };
// ---- 首領死後的清理：光暈、光柱、法陣與染色用的材質是每隻首領自己專屬的，模型移出場景後要釋放掉（形狀與貼圖是共用的，不能動）----
function bossFree(mesh) { if (!mesh || mesh.userData.bossFreed) return; mesh.userData.bossFreed = true; mesh.traverse(o => { for (const m of [].concat(o.material || [])) if (m && m.userData && (m.userData.fx || m.userData.own)) m.dispose(); }); }   // material 也可能是一組（例如檢場人的佈景板：正面畫、其他面木頭）
const _killBF = kill;
kill = function (u, src) { const was = u.alive; _killBF(u, src); if (was && u.boss && u.bossFx) { const mesh = u.mesh; u.bossFx = null; addFx(new THREE.Group(), 2.4, null, () => bossFree(mesh)); } };   // 倒地動畫約 2.1 秒，播完再釋放
const _resetWorldBF = resetWorld;
resetWorld = function () { for (const u of units) if (u.boss) bossFree(u.mesh); return _resetWorldBF.apply(this, arguments); };
