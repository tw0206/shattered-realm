'use strict';
// ================= 補血範圍的法陣（優化規劃第 17 項，《雪落槍鳴》）=================
// 世界樹（萬界之心）底下：金綠色的大法陣，大小剛好是補血回魔的範圍（18 距離，game.js 的 update 裡 324＝18²）。
//   外圈雙環＋刻度與符文，中圈一圈藤蔓葉子，中間是六芒星與生命之樹的結；兩層反向慢慢轉。
//   範圍內有英雄或召喚物正在回血回魔時，法陣會亮一點。
// 回春塔底下：粉綠色的花葉小法陣，大小跟著塔的範圍（升級會變大）；花瓣一圈、五瓣花心、葉子環繞，每次補血時亮一下。
// 法陣的圖是用程式畫的（canvas），不用外部圖檔。數字在 CIRC。這支要在 towergear.js、fx3.js 之後載入。
const CIRC = { coreR: 18, coreOp: 0.34, coreLit: 0.55, healOp: 0.4, spin: 0.06, y: 0.09 };
// ---------- 世界樹的金綠大陣 ----------
const CORE_CIRC_TEX = canvasTex(1024, 1024, (c, w) => {
  const m = w / 2; c.translate(m, m); c.lineCap = 'round'; c.lineJoin = 'round';
  const gold = '#ffc23a', green = '#3fe08a', circ = (r, lw, col) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.arc(0, 0, r, 0, 6.2832); c.stroke(); };
  c.shadowBlur = 18;
  // 底光：中間淡、邊緣亮一圈
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 500); g.addColorStop(0, 'rgba(120,255,190,.10)'); g.addColorStop(0.75, 'rgba(120,255,190,.06)'); g.addColorStop(0.95, 'rgba(255,224,138,.20)'); g.addColorStop(1, 'rgba(255,224,138,0)');
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, 500, 0, 6.2832); c.fill();
  c.shadowColor = gold; circ(496, 8, gold); circ(472, 3, gold); circ(300, 4, gold);
  // 外圈刻度與小符文
  c.strokeStyle = gold; c.lineWidth = 3;
  for (let i = 0; i < 72; i++) { const a = i / 72 * 6.2832, r0 = i % 6 ? 478 : 462; c.beginPath(); c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); c.lineTo(Math.cos(a) * 490, Math.sin(a) * 490); c.stroke(); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832 + 0.26; c.save(); c.translate(Math.cos(a) * 436, Math.sin(a) * 436); c.rotate(a + Math.PI / 2); c.lineWidth = 3;
    c.beginPath(); c.moveTo(0, -14); c.lineTo(0, 14); c.moveTo(-9, -6); c.lineTo(0, 2); c.lineTo(9, -6); c.moveTo(-7, 10); c.lineTo(7, 10); c.stroke(); c.restore(); }
  // 中圈：一圈藤蔓（波浪線）與葉子
  c.shadowColor = green; c.strokeStyle = green; c.lineWidth = 4; c.beginPath();
  for (let i = 0; i <= 360; i++) { const a = i / 360 * 6.2832, r = 380 + Math.sin(a * 18) * 16; i ? c.lineTo(Math.cos(a) * r, Math.sin(a) * r) : c.moveTo(Math.cos(a) * r, Math.sin(a) * r); } c.stroke();
  c.fillStyle = 'rgba(63,224,138,.6)';
  for (let i = 0; i < 18; i++) { const a = (i + 0.25) / 18 * 6.2832, r = 380 + 16; c.save(); c.translate(Math.cos(a) * r, Math.sin(a) * r); c.rotate(a + (i % 2 ? 0.9 : -0.9));
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(14, -18, 0, -38); c.quadraticCurveTo(-14, -18, 0, 0); c.fill(); c.stroke(); c.restore(); }
  // 內圈：六芒星＋六個小圓
  c.shadowColor = gold; c.strokeStyle = gold; c.lineWidth = 4;
  for (let k = 0; k < 2; k++) { c.beginPath(); for (let i = 0; i <= 3; i++) { const a = i / 3 * 6.2832 + k * Math.PI / 3 - Math.PI / 2; c.lineTo(Math.cos(a) * 300, Math.sin(a) * 300); } c.stroke(); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832 - Math.PI / 2; c.save(); c.translate(Math.cos(a) * 300, Math.sin(a) * 300); circ(22, 3, gold); c.restore(); }
  // 中心：生命之樹的結（三個交疊的圓）＋一圈綠光
  c.shadowColor = green; circ(150, 3, green);
  for (let i = 0; i < 3; i++) { const a = i / 3 * 6.2832 - Math.PI / 2; c.save(); c.translate(Math.cos(a) * 52, Math.sin(a) * 52); circ(70, 4, green); c.restore(); }
  circ(26, 5, gold);
});
// 第二層：細的內環，反方向轉
const CORE_CIRC_TEX2 = canvasTex(512, 512, (c, w) => {
  const m = w / 2; c.translate(m, m); c.strokeStyle = '#bfffd8'; c.shadowColor = '#7ff0b0'; c.shadowBlur = 10; c.lineWidth = 2;
  c.beginPath(); c.arc(0, 0, 200, 0, 6.2832); c.stroke(); c.setLineDash([10, 14]); c.beginPath(); c.arc(0, 0, 186, 0, 6.2832); c.stroke(); c.setLineDash([]);
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832; c.beginPath(); c.arc(Math.cos(a) * 200, Math.sin(a) * 200, 6, 0, 6.2832); c.fillStyle = '#ffe08a'; c.fill(); }
});
// ---------- 回春塔的花葉小陣 ----------
const HEAL_CIRC_TEX = canvasTex(512, 512, (c, w) => {
  const m = w / 2; c.translate(m, m); c.lineCap = 'round';
  const pink = '#ff7fbf', leaf = '#4fe070', circ = (r, lw, col) => { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); c.arc(0, 0, r, 0, 6.2832); c.stroke(); };
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 250); g.addColorStop(0, 'rgba(255,190,220,.12)'); g.addColorStop(0.85, 'rgba(140,240,160,.08)'); g.addColorStop(1, 'rgba(140,240,160,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 250, 0, 6.2832); c.fill();
  c.shadowBlur = 12; c.shadowColor = leaf; circ(246, 5, leaf); circ(232, 2, leaf);
  // 外圈一圈葉子
  c.fillStyle = 'rgba(79,224,112,.55)'; c.strokeStyle = leaf; c.lineWidth = 2.5;
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832; c.save(); c.translate(Math.cos(a) * 214, Math.sin(a) * 214); c.rotate(a + 0.6);
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(9, -12, 0, -26); c.quadraticCurveTo(-9, -12, 0, 0); c.fill(); c.stroke(); c.restore(); }
  // 中圈：八片花瓣
  c.shadowColor = pink; c.strokeStyle = pink; c.fillStyle = 'rgba(255,127,191,.32)'; c.lineWidth = 3;
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832; c.save(); c.rotate(a);
    c.beginPath(); c.moveTo(0, -60); c.bezierCurveTo(52, -100, 40, -170, 0, -186); c.bezierCurveTo(-40, -170, -52, -100, 0, -60); c.fill(); c.stroke(); c.restore(); }
  circ(60, 3, pink);
  // 花心：五瓣小花
  c.fillStyle = 'rgba(255,230,160,.6)'; c.strokeStyle = '#ffe6a0'; c.shadowColor = '#ffe6a0';
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.2832 - Math.PI / 2; c.beginPath(); c.arc(Math.cos(a) * 26, Math.sin(a) * 26, 17, 0, 6.2832); c.fill(); c.stroke(); }
  c.beginPath(); c.arc(0, 0, 10, 0, 6.2832); c.fillStyle = '#fff4c0'; c.fill();
});
const CIRC_GEO = new THREE.PlaneGeometry(2, 2);
function circMesh(tex, op) { const m = new THREE.Mesh(CIRC_GEO, fxMat(0xffffff, op, tex)); m.rotation.x = -Math.PI / 2; m.renderOrder = -1; m.userData.noGlow = true; return m; }

// 世界樹：掛在 coreMesh 底下，跟著世界樹一起出現／消失
const CORE_CIRC = circMesh(CORE_CIRC_TEX, CIRC.coreOp), CORE_CIRC2 = circMesh(CORE_CIRC_TEX2, CIRC.coreOp);
CORE_CIRC.scale.setScalar(CIRC.coreR); CORE_CIRC.position.y = CIRC.y; CORE_CIRC2.scale.setScalar(CIRC.coreR * 0.42); CORE_CIRC2.position.y = CIRC.y + 0.01;
coreMesh.add(CORE_CIRC); coreMesh.add(CORE_CIRC2);
// 回春塔：每座塔一個（放在場景上，不掛在塔上，蓋塔時塔身從地底升起不會帶著法陣跑）
const HEAL_CIRCS = new Map();
function circUpdate(dt) {
  const t = G.t;
  CORE_CIRC.rotation.z += dt * CIRC.spin; CORE_CIRC2.rotation.z -= dt * CIRC.spin * 2.5;
  // 有人在範圍內回血回魔 → 亮一點
  const r2 = CIRC.coreR * CIRC.coreR, busy = units.some(u => u.alive && (u.kind === 'hero' || u.kind === 'summon') && dist2(u.x, u.z, CORE_POS.x, CORE_POS.z) < r2 && (u.hp < u.maxHp || (u.maxMp && u.mp < u.maxMp)));
  const want = (busy ? CIRC.coreLit : CIRC.coreOp) * (0.9 + 0.1 * Math.sin(t * 1.6)), mat = CORE_CIRC.material; mat.opacity += (want - mat.opacity) * Math.min(1, dt * 3); CORE_CIRC2.material.opacity = mat.opacity * 0.9;
  for (const u of towers) if (u.alive && u.td && u.td.heal && !HEAL_CIRCS.has(u)) { const m = circMesh(HEAL_CIRC_TEX, 0); m.position.set(u.x, CIRC.y + 0.02, u.z); scene.add(m); HEAL_CIRCS.set(u, { m, hl: u.hlT, glow: 0, grow: 0 }); }
  for (const [u, c] of HEAL_CIRCS) {
    // 塔被拆、被賣，或開新局清場（towers 直接清空）都要收掉
    if (!u.alive || !towers.includes(u)) { scene.remove(c.m); c.m.material.dispose(); HEAL_CIRCS.delete(u); continue; }
    // 蓋好的那一秒慢慢展開；之後跟著塔的範圍
    c.grow = Math.min(1, c.grow + dt / 0.8); c.m.scale.setScalar(u.range * (0.3 + 0.7 * c.grow)); c.m.rotation.z -= dt * CIRC.spin * 1.6;
    // 補血的那一下（hlT 被重設成 TW.healGap）亮一下
    if (u.hlT > (c.hl || 0) + 0.01) c.glow = 1; c.hl = u.hlT; c.glow = Math.max(0, c.glow - dt * 1.5);
    c.m.material.opacity = (CIRC.healOp + 0.3 * c.glow) * c.grow;
  }
}
const _syncMeshesC17 = syncMeshes;
syncMeshes = function (dt) { _syncMeshesC17.apply(this, arguments); if (G.state === 'play' || G.state === 'over') circUpdate(dt); };

// ---------- 春風光環（春風法杖、霜魄聖杯、春暉神杖）：玩家英雄腳下淡淡的綠色法陣，忽隱忽現 ----------
// 大小剛好是光環範圍（gear18.js 的 G18.auraR），讓玩家看得出隊友要站多近才補得到血。只畫玩家自己的，電腦隊友的不畫（畫面會太亂）。
const SPRING_CIRC_TEX = canvasTex(512, 512, (c, w) => {
  const m = w / 2; c.translate(m, m); c.lineCap = 'round';
  const leaf = '#6ff0a0', circ = (r, lw) => { c.strokeStyle = leaf; c.lineWidth = lw; c.beginPath(); c.arc(0, 0, r, 0, 6.2832); c.stroke(); };
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 250); g.addColorStop(0, 'rgba(140,255,190,0)'); g.addColorStop(0.8, 'rgba(140,255,190,.06)'); g.addColorStop(1, 'rgba(140,255,190,.16)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 250, 0, 6.2832); c.fill();
  c.shadowBlur = 12; c.shadowColor = leaf; circ(246, 5); circ(232, 2);
  // 外圈：一圈小葉子
  c.fillStyle = 'rgba(111,240,160,.5)'; c.strokeStyle = leaf; c.lineWidth = 2;
  for (let i = 0; i < 24; i++) { const a = i / 24 * 6.2832; c.save(); c.translate(Math.cos(a) * 218, Math.sin(a) * 218); c.rotate(a + 0.6);
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(7, -9, 0, -20); c.quadraticCurveTo(-7, -9, 0, 0); c.fill(); c.stroke(); c.restore(); }
});
const SPRING = { op: 0.32, lo: 0.08, period: 2.6, m: null };
function springUpdate(dt) {
  const h = G.player, on = G.state === 'play' && h && h.alive && h.x18 && h.x18.aura;
  if (on && (!SPRING.m || SPRING.m.parent !== scene)) { if (!SPRING.m) SPRING.m = circMesh(SPRING_CIRC_TEX, 0); scene.add(SPRING.m); }
  if (!SPRING.m) return;
  SPRING.m.visible = !!on; if (!on) return;
  // 忽隱忽現：在 lo～op 之間慢慢呼吸
  const k = 0.5 + 0.5 * Math.sin(G.t * 6.2832 / SPRING.period);
  SPRING.m.material.opacity = SPRING.lo + (SPRING.op - SPRING.lo) * k;
  SPRING.m.scale.setScalar(G18.auraR); SPRING.m.position.set(h.x, CIRC.y + 0.03, h.z); SPRING.m.rotation.z += dt * CIRC.spin * 2;
}
{ const _sm = syncMeshes; syncMeshes = function (dt) { _sm.apply(this, arguments); springUpdate(dt); }; }
