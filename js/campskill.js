'use strict';
// ================= 野怪的招式與出招預警（優化規劃第 21 項，《雪落槍鳴》）=================
// 原本只有炎龍會吐息（預警已在 camps.js 從 0.9 秒拉長到 1.5 秒），其他野怪只會普攻。現在每種野怪都有一招，
// 出招前一律先在地上亮出預警圈（外框＋慢慢填滿），頭上冒出招式名稱；預警期間野怪站著不動，時間到才算傷害——看得到、躲得掉。
//   野狼「飛撲」：在目標腳下亮圈，時間到撲過去，圈內受傷並緩速
//   古樹精「盤根纏繞」：在目標腳下亮圈，時間到地底竄出樹根，圈內受傷並被纏住（幾乎不能移動）
//   晶岩魔像「晶岩震擊」：在自己周圍亮一大圈，時間到重擊地面，圈內受傷並暈眩
// 預警期間把野怪打暈，這一招就取消。電腦隊友看得到這些預警圈，會試著走出去（mirror.js 的閃避）。
// 數字都在 CSK 裡。這支要在 camps.js、bossai.js 之後、yeti18.js 之前載入（放在 towergear.js 後面）。
const CSK = {
  wolf: { name: TR('飛撲'), col: 0xd8c8a0, cd: 10, first: 2.5, warn: 0.9, minD: 2.5, maxD: 8, r: 2.2, mul: 1.6, slow: 0.35, slowT: 1.5 },
  treant: { name: TR('盤根纏繞'), col: 0x6fd060, cd: 10, first: 3, warn: 1.3, minD: 0, maxD: 10, r: 3.4, mul: 1.3, root: 1.3 },
  golem: { name: TR('晶岩震擊'), col: 0x7fd0ff, cd: 11, first: 3.5, warn: 1.3, minD: 0, maxD: 4.5, r: 5, mul: 1.6, stunT: 0.8, self: true },
};
function campSkill(u, k) {
  const t = u.target, self = !!k.self, x = self ? u.x : t.x, z = self ? u.z : t.z;
  u.castT = G.t + k.warn; u.moving = false; u.faceT = Math.atan2(t.x - u.x, t.z - u.z);
  B.say(u, k.name, '#' + k.col.toString(16).padStart(6, '0'));
  B.warn(x, z, k.r, k.warn, k.col, () => {
    if (!u.alive || u.stunT > 0 || G.state !== 'play') return;
    if (u.type === 'wolf') {
      // 撲過去：0.25 秒內跳到圈的中心，落地才算傷害
      const sx = u.x, sz = u.z; u.castT = G.t + 0.3;
      addFx(new THREE.Group(), 0.25, (f, q) => { if (!u.alive) return; u.x = sx + (x - sx) * q; u.z = sz + (z - sz) * q; if (u.mesh) u.mesh.position.y = Math.sin(q * Math.PI) * 1.6; }, () => {
        if (!u.alive) return; u.x = x; u.z = z; if (u.mesh) u.mesh.position.y = 0; u.swingT = 0.3;
        B.hit(u, x, z, k.r, k.mul, a => addBuff(a, { id: 'cs_pounce', dur: k.slowT, ms: -k.slow }));
        fxBurst(x, 0.4, z, 0xd8c8a0, 12, 6, 0.22, 0.5); fxRing(x, z, k.r, k.col, 0.4, 0.2, 0.3); sfx('hit'); });
    } else if (u.type === 'treant') {
      u.swingT = 0.3; campSpikes(x, z, 9, k.r, 0x6a4a2a, 1.8, false); campSpikes(x, z, 5, k.r * 0.7, 0x6fd060, 1.2, true);
      B.hit(u, x, z, k.r, k.mul, a => { if (a.kind !== 'tower') addBuff(a, { id: 'cs_root', dur: k.root, ms: -0.85 }); });
      fxRing(x, z, k.r, k.col, 0.5, 0.2, 0.4); sfx('boom2');
    } else {
      u.swingT = 0.3; campSpikes(x, z, 10, k.r, 0x7fd0ff, 1.6, true);
      B.hit(u, x, z, k.r, k.mul, a => stun(a, k.stunT));
      fxRing(x, z, k.r, k.col, 0.5, 0.2, 0.3); fxBurst(x, 0.5, z, 0xbfe8ff, 16, 8, 0.25, 0.6); sfx('boom2');
      if (G.player && dist(u, G.player) < 16) G.shake = Math.max(G.shake, 0.35);
    }
  });
}
const _campCreepUpdateCS = campCreepUpdate;
campCreepUpdate = function (u, dt) {
  // 預警期間站著不動、不普攻
  if (u.castT > G.t) { u.moving = false; return; }
  const k = CSK[u.type], t = u.target;
  if (k && t && t.alive && !t.untarget && u.stunT <= 0) {
    // 剛開打：同一營的幾隻錯開出招時間
    if (u.skT == null) u.skT = G.t + k.first + Math.max(0, u.camp.units.indexOf(u)) * k.cd / 3;
    const d = dist(u, t);
    if (G.t >= u.skT && d >= k.minD && d <= k.maxD) { u.skT = G.t + k.cd; campSkill(u, k); return; }
  } else if (!t) u.skT = null;
  return _campCreepUpdateCS.apply(this, arguments);
};
