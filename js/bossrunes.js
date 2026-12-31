'use strict';
// ================= 首領專屬魔法陣（7.02 優化 #9，2026-11-06）=================
// 原本：六隻一般首領共用同一張「首領」法陣（runes.js 的 boss），人生如戲的戲班首領、冥潭淵鏡的倒影腳下只是一圈發光圓環。
// 現在：每隻首領各畫一張自己的法陣，直接取代原本的圓環（不會疊兩層）；倒影用本尊英雄的法陣圖樣、染成倒影的冷藍色。
// 圖都是程式畫的（canvas 512×512，中心為原點、最外圈半徑約 240），只畫一次、存起來重複使用。
const BOSS_RUNE_DRAW = (() => {
  const T = 6.2832;
  const kit = c => {
    const K = {
      circ(r, lw, dash) { c.lineWidth = lw; if (dash) c.setLineDash(dash); c.beginPath(); c.arc(0, 0, r, 0, T); c.stroke(); if (dash) c.setLineDash([]); },
      path(pts, lw, close = true, fill = false) { c.lineWidth = lw; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); if (close) c.closePath(); if (fill) c.fill(); c.stroke(); },
      poly(n, r, rot, lw) { const p = []; for (let i = 0; i < n; i++) { const a = i / n * T + rot; p.push([Math.cos(a) * r, Math.sin(a) * r]); } K.path(p, lw); },
      star(n, step, r, rot, lw) { const p = []; for (let i = 0; i < n; i++) { const a = (i * step % n) / n * T + rot; p.push([Math.cos(a) * r, Math.sin(a) * r]); } K.path(p, lw); },
      ticks(n, r0, r1, lw, rot = 0) { c.lineWidth = lw; for (let i = 0; i < n; i++) { const a = i / n * T + rot; c.beginPath(); c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); c.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); c.stroke(); } },
      // 繞一圈放 n 個小圖：fn 裡的 +x 是朝外的方向
      around(n, fn, rot = 0) { for (let i = 0; i < n; i++) { c.save(); c.rotate(i / n * T + rot); fn(i); c.restore(); } },
      dot(x, y, r) { c.beginPath(); c.arc(x, y, r, 0, T); c.fill(); },
      arc(r, a0, a1, lw) { c.lineWidth = lw; c.beginPath(); c.arc(0, 0, r, a0, a1); c.stroke(); },
      word(t, size, y = 0) { c.save(); c.font = `900 ${size}px "DFKai-SB","標楷體","KaiTi",serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, 0, y); c.restore(); },
    };
    return K;
  };
  const D = {
    // 腐化巨像：厚重石環斷成八塊、石磚外圈、裂痕從中心往外爬
    b5(c, K) { K.around(8, () => K.arc(226, -0.33, 0.33, 14)); K.circ(204, 2.5);
      K.around(16, () => K.path([[176, -16], [196, -18], [196, 18], [176, 16]], 3), T / 32); K.poly(6, 160, 0, 4); K.circ(70, 5); K.poly(4, 46, T / 8, 3);
      K.around(5, i => K.path([[72, 0], [104, 10 - i * 4], [128, -6], [158, 8]], 3, false), 0.4); },
    // 虛空織魂者：一張蜘蛛網（輻射絲＋螺旋絲），網上掛著幾團魂火
    b10(c, K) { K.circ(236, 3); K.circ(224, 1.5, [6, 8]); K.ticks(12, 30, 224, 2);
      c.lineWidth = 2; for (let r = 46; r < 222; r += 26) { c.beginPath(); for (let i = 0; i <= 12; i++) { const a = i / 12 * T; i ? c.quadraticCurveTo(Math.cos(a - T / 24) * (r - 8), Math.sin(a - T / 24) * (r - 8), Math.cos(a) * r, Math.sin(a) * r) : c.moveTo(r, 0); } c.stroke(); }
      K.around(6, i => { K.dot(i % 2 ? 150 : 190, 0, 9); c.lineWidth = 2; c.beginPath(); c.moveTo(i % 2 ? 150 : 190, -9); c.quadraticCurveTo((i % 2 ? 150 : 190) + 6, -22, (i % 2 ? 150 : 190) - 2, -32); c.stroke(); }, T / 24); K.circ(26, 4); },
    // 深淵獵主：外圈一彎彎血月、四道交叉的爪痕、中間獵人的十字準星
    b15(c, K) { K.circ(236, 4); K.around(12, () => { c.lineWidth = 3; c.beginPath(); c.arc(212, 0, 16, 1.2, 5.1); c.stroke(); });
      K.circ(186, 2); K.around(4, () => { for (const o of [-22, 0, 22]) { c.lineWidth = 5; c.beginPath(); c.moveTo(60, o - 10); c.quadraticCurveTo(120, o + 14, 176, o - 4); c.stroke(); } }, T / 8);
      K.circ(54, 3); K.circ(22, 2); K.ticks(4, 28, 84, 3); },
    // 燼滅魔將：外圈一圈往外竄的火舌、五芒星、中央一顆燃燒的太陽
    b20(c, K) { K.circ(200, 4); K.around(20, i => { const h = i % 2 ? 34 : 24; c.lineWidth = 3; c.beginPath(); c.moveTo(200, -12); c.quadraticCurveTo(206 + h * 0.4, -4, 200 + h, 4); c.quadraticCurveTo(212, 2, 200, 12); c.stroke(); });
      K.star(5, 2, 190, -T / 4, 4); K.circ(84, 3); K.around(12, () => K.path([[44, -8], [72, 0], [44, 8]], 2.5)); K.circ(40, 4); K.dot(0, 0, 14); },
    // 碎星巨獸：星座圖——外圈刻度、八芒星、星星連成線，四散的小星點
    b25(c, K) { K.circ(236, 3); K.ticks(72, 222, 236, 1.5); K.ticks(8, 208, 236, 3);
      K.star(8, 3, 200, 0, 2.5); K.circ(128, 1.5, [4, 6]);
      const pts = [[-120, -40], [-70, -90], [-10, -60], [40, -110], [100, -70], [80, 10], [130, 60], [40, 90], [-30, 70], [-90, 40]];
      K.path(pts, 2, true); for (const [x, y] of pts) K.dot(x, y, 7);
      K.around(5, () => { c.save(); c.translate(170, 0); c.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * T, r = i % 2 ? 4 : 14; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); c.restore(); }, 0.3); },
    // 虛蝕之主·終焉：荊棘王冠外環、兩圈反向的符文刻度（一張圖畫出原本兩層法陣的感覺）、倒三角、中央深淵之眼
    b30(c, K) { K.circ(236, 6); K.around(24, i => { c.lineWidth = 3; c.beginPath(); c.moveTo(236, -8); c.lineTo(i % 2 ? 252 : 246, 0); c.lineTo(236, 8); c.stroke(); });
      K.circ(214, 2); K.around(36, i => { c.lineWidth = 2.5; c.beginPath(); c.moveTo(200, -5); c.lineTo(212, i % 3 ? 0 : -6); c.lineTo(200, 5); c.stroke(); });
      K.circ(196, 2); K.star(6, 1, 186, 0, 2); K.star(3, 1, 186, T / 4, 4); K.star(3, 1, 186, -T / 4, 2); K.circ(120, 3, [12, 8]); K.around(8, () => K.dot(140, 0, 6), T / 16);
      c.lineWidth = 5; c.beginPath(); c.moveTo(-92, 0); c.quadraticCurveTo(0, -66, 92, 0); c.quadraticCurveTo(0, 66, -92, 0); c.stroke(); K.circ(30, 4); K.dot(0, 0, 14); K.ticks(12, 40, 54, 2); },
    // 檢場人：舞台——外圈布幕的垂褶、方正的舞台地板、中央一盞聚光燈
    d5(c, K) { K.circ(236, 4); K.around(18, () => { c.lineWidth = 3; c.beginPath(); c.arc(222, 0, 18, Math.PI * 0.5, Math.PI * 1.5); c.stroke(); });
      K.circ(200, 2); K.poly(4, 180, T / 8, 4); c.lineWidth = 2; for (let x = -96; x <= 96; x += 32) { c.beginPath(); c.moveTo(x, -127); c.lineTo(x, 127); c.stroke(); }
      K.circ(56, 4); K.ticks(12, 62, 90, 3); K.dot(0, 0, 18); },
    // 丑角・笑面：菱格外圈、一張大大的笑臉面具、外面散著小鈴鐺
    d10(c, K) { K.circ(236, 4); K.around(20, i => K.path([[210, 0], [222, -16], [234, 0], [222, 16]], 2.5, true, i % 2 === 0)); K.circ(206, 2);
      K.around(6, () => { c.lineWidth = 2.5; c.beginPath(); c.arc(170, 0, 12, 0, T); c.stroke(); K.dot(178, 0, 4); }, T / 12);
      K.circ(130, 3); c.lineWidth = 6; c.beginPath(); c.arc(0, 10, 76, 0.25, Math.PI - 0.25); c.stroke();
      for (const s of [-1, 1]) { c.lineWidth = 5; c.beginPath(); c.arc(s * 42, -34, 18, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); K.path([[s * 70, -60], [s * 54, -86], [s * 38, -60]], 3); } },
    // 花旦・水袖：外圈一圈牡丹花瓣、兩條水袖從中心捲成雙螺旋、點點落花
    d15(c, K) { K.circ(236, 3); K.around(12, () => { c.lineWidth = 3; c.beginPath(); c.moveTo(200, -20); c.quadraticCurveTo(250, 0, 200, 20); c.quadraticCurveTo(214, 0, 200, -20); c.stroke(); });
      K.circ(196, 2, [8, 6]);
      for (const s of [0, Math.PI]) { c.lineWidth = 9; c.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40, a = s + t * 4.2, r = 20 + t * 160; i ? c.lineTo(Math.cos(a) * r, Math.sin(a) * r) : c.moveTo(Math.cos(a) * r, Math.sin(a) * r); } c.stroke();
        c.lineWidth = 2; c.beginPath(); for (let i = 0; i <= 40; i++) { const t = i / 40, a = s + t * 4.2 + 0.18, r = 20 + t * 160; i ? c.lineTo(Math.cos(a) * r, Math.sin(a) * r) : c.moveTo(Math.cos(a) * r, Math.sin(a) * r); } c.stroke(); }
      for (let i = 0; i < 5; i++) { const a = i / 5 * T; K.dot(Math.cos(a) * 9, Math.sin(a) * 9, 7); } K.around(10, () => K.dot(140, 0, 4), 0.3); },
    // 霸王・黑臉（中央的「霸」用字碼寫，才不會被當成要翻譯的字串）：粗重戰環、八面三角戰旗、兩桿交叉的長槍、中央一個「霸」字
    d20(c, K) { K.circ(236, 8); K.circ(218, 3); K.around(8, () => K.path([[218, -4], [176, -4], [176, 26], [196, 12]], 3, true));
      K.circ(166, 2); for (const a of [T / 8, -T / 8]) { c.save(); c.rotate(a); c.lineWidth = 6; c.beginPath(); c.moveTo(-150, 0); c.lineTo(150, 0); c.stroke(); K.path([[150, -14], [182, 0], [150, 14]], 3, true, true); K.path([[-150, -10], [-166, 0], [-150, 10]], 3); c.restore(); }
      K.circ(70, 4); K.word(String.fromCharCode(0x9738), 92, 4); },
    // 皮影大將：外圈窗花剪紙格紋、皮影操縱桿、中央一面剪紙盾牌
    d25(c, K) { K.circ(236, 4); K.circ(204, 4); K.around(24, i => { c.lineWidth = 2.5; c.beginPath(); c.moveTo(204, -14); c.lineTo(236, 14); c.moveTo(204, 14); c.lineTo(236, -14); c.stroke(); });
      K.poly(8, 186, T / 16, 3); K.poly(8, 150, 0, 2); K.around(8, () => { c.lineWidth = 3; c.beginPath(); c.moveTo(96, 0); c.lineTo(176, 0); c.stroke(); K.dot(176, 0, 6); c.beginPath(); c.arc(136, 0, 10, 0, T); c.stroke(); });
      K.path([[0, -80], [64, -50], [56, 30], [0, 84], [-56, 30], [-64, -50]], 5); K.path([[0, -50], [34, -30], [30, 18], [0, 50], [-30, 18], [-34, -30]], 2.5); K.dot(0, 0, 10); },
    // 提線魔偶：中央十字操偶木架，絲線從木架拉到外圈每一個掛點
    d30(c, K) { K.circ(236, 3); K.circ(220, 1.5); K.around(12, () => { K.dot(220, 0, 8); c.lineWidth = 1.5; c.beginPath(); c.moveTo(220, 0); c.lineTo(60, 0); c.stroke(); }, T / 24);
      K.circ(150, 2, [3, 7]); c.lineWidth = 12; c.beginPath(); c.moveTo(-90, 0); c.lineTo(90, 0); c.moveTo(0, -90); c.lineTo(0, 90); c.stroke();
      c.lineWidth = 3; for (const [x, y] of [[-90, 0], [90, 0], [0, -90], [0, 90]]) { c.beginPath(); c.arc(x, y, 12, 0, T); c.stroke(); } K.circ(36, 4); K.dot(0, 0, 10); },
  };
  return (kind, c, w) => { const m = w / 2; c.translate(m, m); c.strokeStyle = c.fillStyle = '#fff'; c.shadowColor = '#fff'; c.shadowBlur = 12; c.lineCap = 'round'; c.lineJoin = 'round';
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 240); g.addColorStop(0, 'rgba(255,255,255,.08)'); g.addColorStop(0.8, 'rgba(255,255,255,.18)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 240, 0, T); c.fill(); c.fillStyle = '#fff';
    D[kind](c, kit(c)); };
})();
const BOSS_RUNE_KINDS = ['b5', 'b10', 'b15', 'b20', 'b25', 'b30', 'd5', 'd10', 'd15', 'd20', 'd25', 'd30'], _bossRuneTex = {};
// 首領的法陣圖：一般首領照波數（b5～b30）、戲班首領照編號（d5～d30）、倒影照本尊英雄；其他（無限模式的通用首領）用 runes.js 原本的首領圖
function bossRuneTex(kind) {
  if (BOSS_RUNE_KINDS.includes(kind)) return _bossRuneTex[kind] || (_bossRuneTex[kind] = canvasTex(512, 512, (c, w) => BOSS_RUNE_DRAW(kind, c, w)));
  return runeTex(kind || 'boss');
}
// 首領光環（bossfx.js）用哪張圖：戲班首領照自己的編號（牠們也走一般首領的光環，只是換圖），其他照波數
function bossRuneKind(u, d) { if (u.bd && typeof DRB_COL !== 'undefined' && DRB_COL[u.bd.col]) return DRB_COL[u.bd.col].id; return d.rune; }
// 掛在模型根節點上的腳下法陣（取代原本的發光圓環）：r＝模型自己座標裡的半徑；轉動在下面的 creepUpdate 裡做
function bossRuneOn(root, kind, color, r, op = 0.55) {
  const m = new THREE.Mesh(PLANE_GEO, fxMat(color, op, bossRuneTex(kind))); m.material.userData.own = true;
  m.rotation.x = -Math.PI / 2; m.position.y = 0.12; m.scale.setScalar(r); m.castShadow = false; m.renderOrder = 1; root.add(m); root.userData.bossRune = m; return m;
}
const _creepUpdateBR = creepUpdate;
creepUpdate = function (u, dt) { const r = u.mesh && u.mesh.userData.bossRune; if (r && u.alive) r.rotation.z += dt * 0.45; _creepUpdateBR(u, dt); };
