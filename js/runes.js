'use strict';
// ================= 每位英雄自己的法陣圖樣 =================
// 原本所有法陣共用同一張圖（fx3.js 的 RUNE_TEX），只有換顏色。這裡替每位英雄和首領各畫一張，
// 施法時依「是誰放的」挑圖；找不到是誰放的（延遲出現的效果）就用顏色最接近的那位英雄的圖。
const RUNE_DRAW = (() => {
  const T = 6.2832;
  const kit = c => {
    const K = {
      circ(r, lw, dash) { c.lineWidth = lw; if (dash) c.setLineDash(dash); c.beginPath(); c.arc(0, 0, r, 0, T); c.stroke(); if (dash) c.setLineDash([]); },
      path(pts, lw, close = true, fill = false) { c.lineWidth = lw; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); if (close) c.closePath(); if (fill) c.fill(); c.stroke(); },
      poly(n, r, rot, lw) { const p = []; for (let i = 0; i < n; i++) { const a = i / n * T + rot; p.push([Math.cos(a) * r, Math.sin(a) * r]); } K.path(p, lw); },
      star(n, step, r, rot, lw) { const p = []; for (let i = 0; i < n; i++) { const a = (i * step % n) / n * T + rot; p.push([Math.cos(a) * r, Math.sin(a) * r]); } K.path(p, lw); },
      ticks(n, r0, r1, lw, rot = 0) { c.lineWidth = lw; for (let i = 0; i < n; i++) { const a = i / n * T + rot; c.beginPath(); c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); c.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); c.stroke(); } },
      // 繞一圈放 n 個小圖：fn 裡的 +x 是朝外的方向，原點在圓心
      around(n, fn, rot = 0) { for (let i = 0; i < n; i++) { c.save(); c.rotate(i / n * T + rot); fn(i); c.restore(); } },
      dot(x, y, r) { c.beginPath(); c.arc(x, y, r, 0, T); c.fill(); },
    };
    return K;
  };
  const D = {
    // 騎士：城垛外環、兩個正方形疊成的八角星、中央十字
    knight(c, K) { K.circ(236, 6); K.circ(216, 2); K.around(24, i => { if (i % 2) K.path([[216, -14], [228, -14], [228, 14], [216, 14]], 3, false); });
      K.poly(4, 200, 0, 3); K.poly(4, 200, T / 8, 3); K.circ(140, 2);
      K.around(4, () => K.path([[18, -12], [96, -12], [128, -30], [128, 30], [96, 12], [18, 12]], 4, false)); K.circ(24, 4); K.around(4, () => K.dot(172, 0, 8), T / 8); },
    // 凌雲：八把劍刃向外放射，外圈雲紋短弧
    sword(c, K) { K.circ(236, 5); K.circ(206, 2); K.around(8, () => K.path([[64, 0], [100, 11], [200, 0], [100, -11]], 3));
      K.around(8, () => { K.dot(150, 0, 6); c.lineWidth = 3; c.beginPath(); c.arc(221, 0, 13, 1.6, 4.7); c.stroke(); }, T / 16); K.circ(60, 3); K.circ(40, 1.5); K.poly(8, 118, T / 16, 1.5); },
    // 艾莉絲：六角雪花
    mage(c, K) { K.poly(6, 236, 0, 5); K.poly(6, 212, T / 12, 2); K.around(6, () => { c.lineWidth = 4; c.beginPath(); c.moveTo(0, 0); c.lineTo(196, 0); c.stroke();
        for (const r of [84, 124, 160]) { const l = 44 - (r - 84) * 0.25; K.path([[r + l * 0.7, -l], [r, 0], [r + l * 0.7, l]], 3, false); } K.path([[196, 0], [208, -8], [220, 0], [208, 8]], 2.5); });
      K.poly(6, 46, T / 12, 3); K.around(6, () => K.dot(140, 0, 5), T / 12); },
    // 白綾：九枚勾玉繞成一圈，中央五瓣櫻花
    fox(c, K) { K.circ(236, 5); K.circ(226, 1.5); K.around(9, () => { c.lineWidth = 3.5; c.beginPath(); c.arc(170, 0, 20, 0, T); c.stroke(); c.beginPath(); c.moveTo(170, -20); c.quadraticCurveTo(214, -20, 204, 26); c.quadraticCurveTo(196, 2, 170, 20); c.stroke(); K.dot(170, 0, 5); });
      K.circ(118, 2); K.around(5, () => { c.lineWidth = 3; c.beginPath(); c.moveTo(14, 0); c.quadraticCurveTo(56, -40, 92, -10); c.lineTo(80, 0); c.lineTo(92, 10); c.quadraticCurveTo(56, 40, 14, 0); c.stroke(); }, -T / 4); K.circ(12, 3); },
    // 格羅姆：鋸齒外環、向內的獠牙、三道爪痕
    berserk(c, K) { const p = []; for (let i = 0; i < 40; i++) { const a = i / 40 * T, r = i % 2 ? 210 : 238; p.push([Math.cos(a) * r, Math.sin(a) * r]); } K.path(p, 4); K.circ(196, 3, [26, 12]);
      K.around(6, () => K.path([[186, -22], [118, 0], [186, 22]], 4, false)); c.lineCap = 'round';
      for (const o of [-46, 0, 46]) { c.lineWidth = o ? 7 : 10; c.beginPath(); c.moveTo(-96 + Math.abs(o) * 0.4, o - 44); c.quadraticCurveTo(10, o - 10, 96 - Math.abs(o) * 0.4, o + 48); c.stroke(); } },
    // 薇拉：羅盤與準星
    ranger(c, K) { K.circ(236, 4); K.circ(204, 2, [10, 10]); K.ticks(72, 222, 234, 2); K.ticks(8, 212, 236, 5);
      K.around(4, () => K.path([[0, 0], [44, -28], [192, 0], [44, 28]], 3)); K.around(4, () => K.path([[0, 0], [30, -18], [112, 0], [30, 18]], 2.5), T / 8);
      K.circ(72, 3, [84, 29]); K.around(4, () => K.path([[222, -14], [240, 0], [222, 14]], 3.5, false), T / 8); K.dot(0, 0, 7); },
    // 影：四刃手裏劍、虛線外環、八枚苦無
    ninja(c, K) { K.circ(236, 4, [34, 14]); K.circ(196, 2); K.around(4, () => { c.lineWidth = 4; c.beginPath(); c.moveTo(30, 0); c.quadraticCurveTo(60, -70, 176, -34); c.quadraticCurveTo(110, -10, 0, 30); c.stroke(); });
      K.circ(30, 4); K.circ(12, 2); K.around(8, () => K.path([[204, 0], [216, -7], [234, 0], [216, 7]], 2.5), T / 16); K.around(4, () => K.dot(120, 0, 6), T / 8); },
    // 無塵：法輪，八根輪輻、蓮瓣
    monk(c, K) { K.circ(236, 6); K.circ(204, 3); K.around(8, () => { c.lineWidth = 5; c.beginPath(); c.moveTo(52, 0); c.lineTo(200, 0); c.stroke(); c.lineWidth = 3; c.beginPath(); c.arc(220, 0, 14, 0, T); c.stroke(); });
      K.around(8, () => { c.lineWidth = 3; c.beginPath(); c.moveTo(56, 0); c.quadraticCurveTo(100, -34, 136, 0); c.quadraticCurveTo(100, 34, 56, 0); c.stroke(); }, T / 16); K.circ(52, 4); K.circ(24, 3); K.around(8, () => K.dot(170, 0, 5), T / 16); },
    // 莫緹絲：倒五芒星、五枚弦月、中央一隻眼
    necro(c, K) { K.circ(236, 5); K.circ(222, 1.5); K.star(5, 2, 218, T / 4, 3.5); K.circ(128, 2);
      K.around(5, () => { c.lineWidth = 3; c.beginPath(); c.arc(176, 0, 18, 0.9, T - 0.9); c.stroke(); c.beginPath(); c.arc(186, 0, 15, 2.2, T - 2.2, true); c.stroke(); }, -T / 4);
      c.lineWidth = 3.5; c.beginPath(); c.moveTo(-60, 0); c.quadraticCurveTo(0, -46, 60, 0); c.quadraticCurveTo(0, 46, -60, 0); c.stroke(); K.circ(20, 3); K.dot(0, 0, 8); },
    // 瑟拉：太陽光芒與十字
    paladin(c, K) { K.circ(238, 2); K.circ(150, 4); K.circ(132, 1.5); K.around(12, i => { const r = i % 2 ? 204 : 236; K.path([[158, -20], [r, 0], [158, 20]], 3.5); });
      c.lineWidth = 3.5; for (const s of [[-18, -104, 36, 208], [-104, -18, 208, 36]]) c.strokeRect(s[0], s[1], s[2], s[3]); K.circ(34, 3); K.around(4, () => K.dot(86, 0, 6), T / 8); },
    // 齒輪匠：大小兩個齒輪、六顆螺帽
    engineer(c, K) { const gear = (n, r0, r1, lw) => { const p = []; for (let i = 0; i < n; i++) { const a = i / n * T, w = T / n / 4; for (const [da, r] of [[-w * 1.5, r0], [-w, r1], [w, r1], [w * 1.5, r0]]) p.push([Math.cos(a + da) * r, Math.sin(a + da) * r]); } K.path(p, lw); };
      gear(16, 212, 238, 4); K.circ(196, 2); gear(8, 96, 122, 3.5); K.circ(70, 2); K.around(6, () => { c.save(); c.translate(160, 0); K.poly(6, 18, 0, 3); K.circ(7, 2); c.restore(); }, T / 12);
      K.ticks(4, 30, 64, 3); K.ticks(4, 128, 190, 2, T / 8); K.circ(20, 3); },
    // 雲樞：八卦與太極
    taoist(c, K) { K.poly(8, 238, T / 16, 5); K.poly(8, 206, T / 16, 2); const G = [7, 3, 5, 1, 0, 4, 2, 6];   // 每一卦三爻，1＝實線、0＝斷線
      K.around(8, i => { c.lineWidth = 6; for (let j = 0; j < 3; j++) { const x = 150 + j * 17, solid = G[i] >> j & 1; c.beginPath(); if (solid) { c.moveTo(x, -30); c.lineTo(x, 30); } else { c.moveTo(x, -30); c.lineTo(x, -7); c.moveTo(x, 7); c.lineTo(x, 30); } c.stroke(); } });
      K.circ(92, 3.5); c.lineWidth = 3.5; c.beginPath(); c.arc(0, -46, 46, -T / 4, T / 4); c.arc(0, 46, 46, -T / 4, T / 4, true); c.stroke(); K.dot(0, -46, 10); c.lineWidth = 3; c.beginPath(); c.arc(0, 46, 10, 0, T); c.stroke(); },
    // 伊格尼斯：火舌外環、五角星（就是大招的走位）
    ignis(c, K) { K.circ(200, 5); K.around(12, i => { const r = i % 2 ? 222 : 240; c.lineWidth = 3.5; c.beginPath(); c.moveTo(202, -24); c.quadraticCurveTo(214, -4, r, 6); c.quadraticCurveTo(216, 12, 202, 26); c.stroke(); });
      K.star(5, 2, 188, -T / 4, 4); K.circ(72, 2.5); K.around(5, () => K.dot(188, 0, 9), -T / 4);
      c.lineWidth = 3.5; c.beginPath(); c.moveTo(0, -46); c.quadraticCurveTo(38, -6, 22, 26); c.quadraticCurveTo(0, 48, -22, 26); c.quadraticCurveTo(-38, -6, 0, -46); c.stroke(); c.beginPath(); c.moveTo(0, -8); c.quadraticCurveTo(14, 12, 0, 28); c.quadraticCurveTo(-14, 12, 0, -8); c.stroke(); },
    // 獨缺敗：六把劍尖朝內的劍
    duqu(c, K) { K.circ(238, 3); K.circ(228, 1.5); K.poly(6, 130, T / 12, 1.5);
      K.around(6, () => { K.path([[66, 0], [92, -9], [176, -9], [176, 9], [92, 9]], 3); K.path([[176, -24], [186, -24], [186, 24], [176, 24]], 3); K.path([[186, -5], [212, -5], [212, 5], [186, 5]], 2.5); c.lineWidth = 3; c.beginPath(); c.arc(218, 0, 7, 0, T); c.stroke(); });
      K.circ(52, 3.5); K.circ(34, 1.5); K.around(6, () => K.dot(200, 0, 5), T / 12); },
    // 拉格納：浪頭外環、交叉的雙面斧、中央漩渦
    ragnar(c, K) { K.circ(206, 5); K.around(14, () => { c.lineWidth = 3.5; c.beginPath(); c.moveTo(206, -26); c.quadraticCurveTo(236, -22, 238, 2); c.quadraticCurveTo(236, 18, 222, 14); c.quadraticCurveTo(214, 8, 220, 0); c.stroke(); });
      K.circ(186, 1.5, [4, 12]); for (const rot of [-T / 8, -T * 3 / 8]) { c.save(); c.rotate(rot); c.lineWidth = 5; c.beginPath(); c.moveTo(-150, 0); c.lineTo(172, 0); c.stroke(); K.dot(-150, 0, 7);   // 兩把交叉的雙面斧：斧柄＋上下兩片彎月形的斧刃
        for (const s of [-1, 1]) { c.lineWidth = 3.5; c.beginPath(); c.moveTo(104, s * 6); c.lineTo(94, s * 62); c.quadraticCurveTo(142, s * 78, 172, s * 40); c.quadraticCurveTo(140, s * 34, 132, s * 6); c.closePath(); c.stroke(); } c.restore(); }
      c.lineWidth = 3.5; c.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * T * 1.6, r = 8 + i * 0.75; i ? c.lineTo(Math.cos(a) * r, Math.sin(a) * r) : c.moveTo(Math.cos(a) * r, Math.sin(a) * r); } c.stroke(); K.circ(62, 3); K.around(4, () => K.dot(0, 128, 6)); },
    // 九雨：一圈圈盪開的漣漪、八顆朝內落下的雨滴、中央三把劍
    jiuyu(c, K) { K.circ(238, 3); K.circ(214, 2, [22, 10]); K.circ(150, 2.5); K.circ(128, 1.5, [8, 10]);
      K.around(8, () => { c.lineWidth = 3; c.beginPath(); c.moveTo(160, 0); c.quadraticCurveTo(182, -18, 200, 0); c.quadraticCurveTo(182, 18, 160, 0); c.stroke(); c.beginPath(); c.moveTo(200, 0); c.lineTo(226, 0); c.stroke(); K.dot(184, 0, 4); });
      K.around(3, () => { K.path([[30, 0], [44, -8], [112, -5], [124, 0], [112, 5], [44, 8]], 3); K.path([[26, -16], [34, -16], [34, 16], [26, 16]], 2.5); }, -T / 4); K.circ(18, 3); K.around(8, () => K.dot(138, 0, 3.5), T / 16); },
    // 蘿賽塔：帶刺的藤蔓外環、五片葉子、中央一朵層層疊疊的薔薇
    rosetta(c, K) { K.circ(214, 4); K.circ(232, 1.5, [30, 14]); K.around(20, i => K.path(i % 2 ? [[214, -9], [236, 0], [214, 9]] : [[214, -9], [194, 0], [214, 9]], 2.5, false));
      K.around(5, () => { c.lineWidth = 3; c.beginPath(); c.moveTo(132, 0); c.quadraticCurveTo(160, -30, 190, 0); c.quadraticCurveTo(160, 30, 132, 0); c.stroke(); c.lineWidth = 1.5; c.beginPath(); c.moveTo(136, 0); c.lineTo(186, 0); c.stroke(); }, T / 10);
      for (const [n, r0, r1, w, rot] of [[5, 62, 126, 44, -T / 4], [5, 34, 86, 32, -T / 4 + T / 10], [3, 12, 50, 22, 0]]) K.around(n, () => { c.lineWidth = 3.2; c.beginPath(); c.moveTo(r0, -w * 0.5); c.quadraticCurveTo(r1 + 12, -w, r1, 0); c.quadraticCurveTo(r1 + 12, w, r0, w * 0.5); c.stroke(); }, rot);
      K.circ(10, 3); K.around(5, () => K.dot(166, 0, 4.5), -T / 4); },
    // 蘇硯：一筆畫成的圓、九宮格、四角各一方印，中央一點（點睛）
    suyan(c, K) { c.lineWidth = 9; c.beginPath(); c.arc(0, 0, 226, 0.5, 6.0); c.stroke(); c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 226, 6.0, 6.5); c.stroke(); K.circ(200, 1.5, [3, 9]);
      K.poly(4, 178, T / 8, 3.5); c.lineWidth = 2.5; for (const o of [-42, 42]) { c.beginPath(); c.moveTo(o, -126); c.lineTo(o, 126); c.stroke(); c.beginPath(); c.moveTo(-126, o); c.lineTo(126, o); c.stroke(); }
      K.around(4, () => { c.save(); c.translate(84, 84); K.poly(4, 20, T / 8, 2.5); K.dot(0, 0, 4); c.restore(); }); K.around(4, () => K.path([[150, -10], [172, 0], [150, 10]], 3, false));
      K.circ(26, 3); K.dot(0, 0, 11); K.around(8, () => K.dot(190, 0, 3.5), T / 16); },
    // 晏秋聲：祥雲外環、八張小臉譜繞一圈、交叉的兩桿花槍（槍頭紅纓）、中央一張大臉譜
    yanqiu(c, K) { K.circ(214, 4); K.circ(238, 1.5);
      K.around(10, () => { c.save(); c.translate(226, 0); c.lineWidth = 2.8;   // 祥雲：沿著圓周左右兩個往內捲的漩渦，中間連成一道弧
        for (const sd of [-1, 1]) { c.beginPath(); for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI * 1.7, r = 9 - i * 0.28; const px = Math.cos(a + Math.PI) * r * 0.8, py = sd * (14 + Math.sin(a + Math.PI) * r); i ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke(); }
        c.beginPath(); c.moveTo(-7, -14); c.quadraticCurveTo(-14, 0, -7, 14); c.stroke(); c.restore(); });
      K.around(8, () => { c.save(); c.translate(172, 0); c.rotate(T / 4); c.lineWidth = 3; c.beginPath(); c.moveTo(-18, -16); c.quadraticCurveTo(-22, 14, 0, 22); c.quadraticCurveTo(22, 14, 18, -16); c.quadraticCurveTo(0, -24, -18, -16); c.stroke();
        c.lineWidth = 2.5; for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(sx * 4, -4); c.quadraticCurveTo(sx * 10, -12, sx * 15, -6); c.stroke(); } c.restore(); }, T / 16);   // 小臉譜：臉形＋兩道上挑的眼
      // 槍花：八枚柳葉形槍頭朝外綻開，像一朵花；每枚槍頭底下一束往兩側飄的紅纓
      K.circ(78, 2, [6, 10]);
      K.around(8, () => { K.path([[104, 0], [124, -12], [168, 0], [124, 12]], 3.2); c.lineWidth = 1.8; c.beginPath(); c.moveTo(110, 0); c.lineTo(160, 0); c.stroke();   // 柳葉槍頭（落在兩張小臉譜之間）
        c.lineWidth = 2.6; c.beginPath(); c.moveTo(104, 0); c.quadraticCurveTo(92, -12, 84, -4); c.quadraticCurveTo(90, 0, 84, 4); c.quadraticCurveTo(92, 12, 104, 0); c.stroke(); K.dot(104, 0, 3.5); });   // 紅纓：一小撮
      c.lineWidth = 4; c.beginPath(); c.moveTo(-50, -40); c.quadraticCurveTo(-58, 34, 0, 62); c.quadraticCurveTo(58, 34, 50, -40); c.quadraticCurveTo(0, -60, -50, -40); c.stroke();   // 中央大臉譜
      c.lineWidth = 3; for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(sx * 8, -6); c.quadraticCurveTo(sx * 24, -28, sx * 40, -14); c.quadraticCurveTo(sx * 26, -8, sx * 8, -6); c.stroke(); }
      c.beginPath(); c.moveTo(0, -46); c.lineTo(0, -16); c.stroke(); c.beginPath(); c.moveTo(-14, 34); c.quadraticCurveTo(0, 42, 14, 34); c.stroke(); },
    // 諾艾爾：外圈舞台布幕的垂幔、一圈小星星（微光）、中央木十字操縱桿，四端垂下絲線到一圈小圓環
    noel(c, K) { K.circ(236, 2); K.around(16, () => { c.lineWidth = 3.5; c.beginPath(); c.arc(210, 0, 26, Math.PI * 0.62, Math.PI * 1.38, true); c.stroke(); K.dot(236, 0, 4); }, T / 32);   // 垂幔：一段一段往內彎的弧
      K.circ(184, 2); K.around(8, i => { const r = i % 2 ? 7 : 11; c.save(); c.translate(160, 0); K.star(5, 2, r * 1.8, -T / 4, 2.5); c.restore(); }, T / 16);
      K.around(12, i => { c.lineWidth = 1.8; c.beginPath(); c.moveTo(i % 3 ? 46 : 92, 0); c.quadraticCurveTo(110, i % 2 ? 14 : -14, 132, 0); c.stroke(); c.lineWidth = 2.5; c.beginPath(); c.arc(138, 0, 6, 0, T); c.stroke(); });   // 絲線垂到小圓環
      c.lineWidth = 9; c.beginPath(); c.moveTo(0, -96); c.lineTo(0, 96); c.moveTo(-92, -30); c.lineTo(92, -30); c.stroke();   // 木十字
      c.lineWidth = 3; for (const [x, y] of [[0, -96], [0, 96], [-92, -30], [92, -30]]) { c.beginPath(); c.arc(x, y, 12, 0, T); c.stroke(); } K.circ(40, 2.5, [5, 7]); K.dot(0, -30, 7); },
    // 寒月：外圈一圈小雪花、內圈六角冰晶的格紋，中央一彎月牙托著一朵六瓣雪花
    hanyue(c, K) { K.circ(236, 3); K.circ(220, 1.5, [3, 9]);
      K.around(12, i => { c.save(); c.translate(198, 0); c.lineWidth = 2.5; for (let j = 0; j < 3; j++) { c.rotate(Math.PI / 3); c.beginPath(); c.moveTo(-11, 0); c.lineTo(11, 0); c.stroke(); } c.restore(); });
      K.circ(176, 2.5); K.poly(6, 168, 0, 2.5); K.poly(6, 168, T / 12, 1.5);
      K.around(6, () => { c.lineWidth = 3; c.beginPath(); c.moveTo(40, 0); c.lineTo(150, 0); c.stroke(); for (const [x, l] of [[78, 18], [112, 22]]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + l, -l * 0.8); c.moveTo(x, 0); c.lineTo(x + l, l * 0.8); c.stroke(); } K.dot(150, 0, 5); });
      c.lineWidth = 5; c.beginPath(); c.arc(0, 0, 62, Math.PI * 0.18, Math.PI * 1.82); c.arc(-26, 0, 52, Math.PI * 1.7, Math.PI * 0.3, true); c.closePath(); c.stroke();   // 月牙
      K.around(6, () => { c.lineWidth = 2.5; c.beginPath(); c.moveTo(0, 0); c.lineTo(24, 0); c.stroke(); }); K.dot(0, 0, 5); },
    // 巴雷特：外圈齒輪、一圈鉚釘、轉輪彈巢的六個彈孔（裡面各一顆彈頭）、中央瞄準鏡的十字準星
    barrett(c, K) { K.circ(214, 4); K.around(24, () => K.path([[212, -13], [234, -10], [234, 10], [212, 13]], 3, false)); K.around(48, () => K.dot(198, 0, 3));
      K.circ(184, 2, [10, 6]); K.circ(150, 3);
      K.around(6, () => { c.lineWidth = 4; c.beginPath(); c.arc(104, 0, 34, 0, T); c.stroke(); K.path([[84, -10], [112, -10], [126, 0], [112, 10], [84, 10]], 2.5); c.lineWidth = 2; c.beginPath(); c.moveTo(84, -10); c.lineTo(84, 10); c.stroke(); });
      K.around(6, () => K.dot(148, 0, 6), T / 12); K.circ(56, 3); K.circ(30, 1.5, [4, 4]);
      K.ticks(4, 14, 66, 3.5); K.ticks(12, 50, 60, 2, T / 24); K.dot(0, 0, 5); },
    // 刑無私：外圈九道雷紋、八卦方位的短線，內圈「令」字令牌的方框，中央一道劈下來的閃電
    xingwusi(c, K) { K.circ(232, 3); K.circ(216, 1.5, [6, 8]);
      K.around(9, () => K.path([[150, -10], [178, 8], [170, -4], [204, 12]], 3, false));
      K.circ(140, 2.5); K.poly(8, 132, T / 16, 2); K.around(8, () => { c.lineWidth = 4; c.beginPath(); c.moveTo(96, -14); c.lineTo(96, 14); c.moveTo(110, -14); c.lineTo(110, 14); c.stroke(); }, T / 16);
      K.path([[-46, -70], [46, -70], [46, 70], [-46, 70]], 3); K.path([[-36, -60], [36, -60], [36, 60], [-36, 60]], 1.5);
      K.path([[14, -54], [-16, 0], [8, 0], [-12, 54], [26, -6], [2, -6], [20, -54]], 3, true); K.dot(0, 0, 4); },
    // 梅巧兒：外圈十二柄朝外的小飛劍、一圈雪花點，內圈六角冰晶，中央一隻展翅的鳳凰剪影（簡化成兩翼加長尾）
    meiqiaoer(c, K) { K.circ(236, 3); K.circ(222, 1.5, [4, 8]);
      K.around(12, () => { K.path([[160, -5], [208, -3], [220, 0], [208, 3], [160, 5]], 2.5); c.lineWidth = 3; c.beginPath(); c.moveTo(158, -12); c.lineTo(158, 12); c.stroke(); K.dot(150, 0, 3.5); });
      K.circ(140, 2.5); K.poly(6, 130, 0, 2); K.poly(6, 130, T / 12, 1.2);
      K.around(6, () => { c.lineWidth = 2.5; c.beginPath(); c.moveTo(88, 0); c.lineTo(118, 0); c.moveTo(102, 0); c.lineTo(112, -8); c.moveTo(102, 0); c.lineTo(112, 8); c.stroke(); }, T / 12);
      c.lineWidth = 3.5; c.beginPath(); c.moveTo(0, -30); c.quadraticCurveTo(-40, -50, -82, -34); c.quadraticCurveTo(-56, -24, -50, -6); c.quadraticCurveTo(-30, -14, 0, 0); c.quadraticCurveTo(30, -14, 50, -6); c.quadraticCurveTo(56, -24, 82, -34); c.quadraticCurveTo(40, -50, 0, -30); c.stroke();   // 兩翼
      c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-18, 40, -8, 76); c.moveTo(0, 0); c.lineTo(0, 82); c.moveTo(0, 0); c.quadraticCurveTo(18, 40, 8, 76); c.stroke();   // 長尾
      K.dot(0, -38, 7); c.beginPath(); c.moveTo(0, -44); c.lineTo(0, -60); c.stroke(); },
    // 柳風：外圈四色四氣的四個圓（火、水、聖、魔四方位）、一圈八卦短線，內圈太極，中央一把展開的紙扇
    liufeng(c, K) { K.circ(236, 3); K.circ(220, 1.5, [6, 6]);
      K.around(4, () => { c.lineWidth = 3; c.beginPath(); c.arc(178, 0, 26, 0, T); c.stroke(); c.beginPath(); c.arc(178, 0, 14, 0, T); c.stroke(); });
      K.around(8, () => { c.lineWidth = 3; c.beginPath(); c.moveTo(132, -16); c.lineTo(132, 16); c.moveTo(144, -16); c.lineTo(144, -3); c.moveTo(144, 3); c.lineTo(144, 16); c.stroke(); }, T / 8);
      K.circ(118, 2.5); c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 96, 0, T); c.stroke();
      c.beginPath(); c.arc(0, -48, 48, -Math.PI / 2, Math.PI / 2); c.arc(0, 48, 48, -Math.PI / 2, Math.PI / 2, true); c.stroke(); K.dot(0, -48, 10); K.dot(0, 48, 10);
      c.lineWidth = 2; for (let i = 0; i <= 8; i++) { const a = -Math.PI * 0.9 + i / 8 * Math.PI * 0.8; c.beginPath(); c.moveTo(Math.cos(a) * 20, Math.sin(a) * 20 + 150); c.lineTo(Math.cos(a) * 60, Math.sin(a) * 60 + 150); c.stroke(); } },
    // 傅軒：外圈八柄朝內的小劍（八種劍氣），一圈雲紋點，內圈九個圓點（九龍），中央一條盤成 S 形的龍
    fuxuan(c, K) { K.circ(236, 3); K.circ(222, 1.5, [10, 6]);
      K.around(8, () => { K.path([[208, -6], [160, -4], [140, 0], [160, 4], [208, 6]], 2.5); c.lineWidth = 3; c.beginPath(); c.moveTo(210, -14); c.lineTo(210, 14); c.stroke(); K.dot(220, 0, 4); });
      K.circ(128, 2.5); K.around(9, () => K.dot(108, 0, 7)); K.circ(90, 2);
      c.lineWidth = 6; c.beginPath(); c.moveTo(-44, -62); c.bezierCurveTo(40, -70, 50, -10, 0, 0); c.bezierCurveTo(-50, 10, -40, 70, 44, 62); c.stroke();
      c.lineWidth = 3; for (let i = 0; i < 6; i++) { const t = -50 + i * 20; c.beginPath(); c.moveTo(t * 0.4, t); c.lineTo(t * 0.4 + 12, t - 8); c.stroke(); }
      K.dot(-44, -62, 9); c.beginPath(); c.moveTo(-52, -68); c.lineTo(-66, -84); c.moveTo(-40, -70); c.lineTo(-36, -90); c.stroke(); },
    // 首領：荊棘外環、七芒星、中央豎瞳
    boss(c, K) { K.circ(204, 5); K.around(16, i => { c.lineWidth = 3.5; c.beginPath(); c.moveTo(204, -20); c.quadraticCurveTo(222, -14, i % 2 ? 240 : 228, 10); c.quadraticCurveTo(214, 4, 204, 20); c.stroke(); });
      K.star(7, 3, 198, -T / 4, 3.5); K.circ(96, 3); K.around(7, () => K.dot(150, 0, 6), -T / 4 + T / 14);
      c.lineWidth = 4; c.beginPath(); c.moveTo(0, -70); c.quadraticCurveTo(46, 0, 0, 70); c.quadraticCurveTo(-46, 0, 0, -70); c.stroke(); c.beginPath(); c.moveTo(0, -44); c.quadraticCurveTo(12, 0, 0, 44); c.quadraticCurveTo(-12, 0, 0, -44); c.fill(); },
  };
  return (kind, c, w) => { const m = w / 2; c.translate(m, m); c.strokeStyle = c.fillStyle = '#fff'; c.shadowColor = '#fff'; c.shadowBlur = 12; c.lineCap = 'round'; c.lineJoin = 'round';
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 240); g.addColorStop(0, 'rgba(255,255,255,.10)'); g.addColorStop(0.8, 'rgba(255,255,255,.20)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 240, 0, T); c.fill(); c.fillStyle = '#fff';
    D[kind](c, kit(c)); };
})();
const RUNE_KINDS = ['knight', 'sword', 'mage', 'fox', 'berserk', 'ranger', 'ninja', 'monk', 'necro', 'paladin', 'engineer', 'taoist', 'ignis', 'duqu', 'ragnar', 'jiuyu', 'rosetta', 'suyan', 'yanqiu', 'noel', 'hanyue', 'barrett', 'xingwusi', 'meiqiaoer', 'liufeng', 'fuxuan', 'boss'], _runeTex = {};
let RUNE_CUR = null;   // 現在正在施法的是誰（doCast 期間才有值）
function runeTex(kind) { if (!RUNE_KINDS.includes(kind)) return RUNE_TEX; return _runeTex[kind] || (_runeTex[kind] = canvasTex(512, 512, (c, w) => RUNE_DRAW(kind, c, w))); }
// 沒指定是誰的法陣：先看現在是誰在施法，再不然用顏色最接近的英雄
function runeKind(color, kind) { if (kind) return kind; if (RUNE_CUR) return RUNE_CUR;
  const a = new THREE.Color(color); let best = null, bd = 0.09; for (const k of HERO_KEYS) { const b = new THREE.Color(HEROES[k].color), d = (a.r - b.r) ** 2 + (a.g - b.g) ** 2 + (a.b - b.b) ** 2; if (d < bd) { bd = d; best = k; } } return best; }
auraMesh = function (color, op, kind) { const m = new THREE.Mesh(PLANE_GEO, fxMat(color, Math.min(0.5, op * 0.5), runeTex(runeKind(color, kind)))); m.userData.spinZ = 0.5; return m; };
fxRune = function (x, z, r, color, dur = 0.8, kind) {
  const m = new THREE.Mesh(PLANE_GEO, fxMat(color, 1, runeTex(runeKind(color, kind)))); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.14, z);
  addFx(m, dur, (f, k, dt) => { const s = r * (0.55 + 0.45 * Math.min(1, k * 4)); m.scale.set(s, s, s); m.rotation.z += dt * 2.5; m.material.opacity = 0.55 * (k < 0.6 ? 1 : (1 - k) / 0.4); });
};
const _doCastRune = doCast;
doCast = function (h, slot, sk, L, x, z) { const prev = RUNE_CUR; RUNE_CUR = h && h.key; try { return _doCastRune(h, slot, sk, L, x, z); } finally { RUNE_CUR = prev; } };
// 很多效果是「放招之後過一下才出現」的（延遲、飛行道具落地、持續動作中途）。把「是誰放的」一路帶過去，法陣才不會變回通用圖樣。
const runeWith = (k, fn) => function () { const prev = RUNE_CUR; RUNE_CUR = k; try { return fn.apply(this, arguments); } finally { RUNE_CUR = prev; } };
const _addFxRune = addFx;
addFx = function (obj, dur, update, onEnd) { const k = RUNE_CUR; if (!k) return _addFxRune(obj, dur, update, onEnd); return _addFxRune(obj, dur, update && runeWith(k, update), onEnd && runeWith(k, onEnd)); };
const _spawnProjRune = spawnProj;
spawnProj = function (o) { const k = RUNE_CUR || (o.src && o.src.kind === 'hero' && o.src.key); if (k) { if (o.onHit) o.onHit = runeWith(k, o.onHit); if (o.onArrive) o.onArrive = runeWith(k, o.onArrive); } return _spawnProjRune(o); };
const _heroUpdateRune = heroUpdate;
heroUpdate = function (h, dt) { const prev = RUNE_CUR; RUNE_CUR = h.key; try { return _heroUpdateRune(h, dt); } finally { RUNE_CUR = prev; } };
