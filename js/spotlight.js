'use strict';
// ================= 人生如戲：整場隨機的聚光燈（優化規劃第 28 項，《雪落槍鳴》）=================
// 原本是檢場人（第 5 波首領）的一招；現在改成人生如戲整場都有的狀態，檢場人換成新招「暗轉」（drama_boss.js）。
// 場上有怪物在打的時候，每隔一段時間，聚光燈會隨機挑一位英雄（包含你自己）：
//   先預告 2 秒（頭上的光錐一閃一閃、跳出提示），然後正式照 12 秒：
//   1. 受到的傷害變痛（×1.3）
//   2. 附近的敵人（不含野怪）都優先打他，而且不能被挑釁轉走
//   3. 這段時間他拿到的金幣、經驗加倍（波次清除的獎勵不算）
// 照到電腦隊友時照常打；血量掉到 SPOT.aiHp 以下才退到最近的防禦塔（沒有塔就退回萬界之心）旁邊再打。被照的人倒下，聚光燈就熄掉。
// 數字都在 SPOT。這支要在 drama.js、events29.js 之後載入。
const SPOT = { first: 20, every: [30, 45], warn: 2, dur: 12, taken: 1.3, range: 12, gold: 2, xp: 2, towerR: 4, aiHp: 0.45 };
const SP = { cur: null, next: 0 };
const spotOn = h => !!SP.cur && SP.cur.h === h && SP.cur.lit;
function spotCone(op) { const c = new THREE.Mesh(new THREE.ConeGeometry(1.7, 9, 20, 1, true), fxMat(0xfff0b0, op)); c.position.y = 4.5; c.material.side = THREE.DoubleSide; return c; }
function spotStart() {
  const hs = G.heroes.filter(h => h.alive && !h.ghost); if (!hs.length) return;
  const h = hs[(Math.random() * hs.length) | 0], me = h.isPlayer, nm = heroName(h.key);
  SP.cur = { h, lit: false, end: G.t + SPOT.warn + SPOT.dur };
  const cone = spotCone(0.1);
  addBuff(h, { id: 'spotwarn', dur: SPOT.warn, mesh: cone, tick(u, dt, b) { cone.material.opacity = 0.06 + 0.14 * (Math.sin(b.t * 18) > 0 ? 1 : 0); },
    end(u) { if (SP.cur && SP.cur.h === u && u.alive) spotLight(u); } });
  ft(h.x, h.height + 1.8, h.z, TR('聚光燈！'), '#fff0b0', 22);
  msg(me ? TR('💡 聚光燈要打在你身上了！附近的敵人會衝著你來') : TR`💡 聚光燈要打在${nm}身上了`, me ? 'bad' : 'sm'); sfx(me ? 'alarm' : 'buff');
}
function spotLight(h) {
  SP.cur.lit = true; SP.cur.end = G.t + SPOT.dur; h.spotTo = null;
  const cone = spotCone(0.24), ring = new THREE.Mesh(DISC_GEO, fxMat(0xfff0b0, 0.18)); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.12; ring.scale.setScalar(2.2); cone.add(ring); ring.position.y = -4.4;
  addBuff(h, { id: 'spotlit', dur: SPOT.dur, taken: SPOT.taken, mesh: cone, tick(u, dt, b) { cone.material.opacity = 0.2 + 0.05 * Math.sin(b.t * 4); }, end(u) { if (SP.cur && SP.cur.h === u) spotEnd(); } });
  fxPillar(h.x, h.z, 0xfff0b0, 1.8, 10, 0.6);
  msg(h.isPlayer ? TR('💡 聚光燈打在你身上：受到的傷害變痛、敵人優先打你，金幣與經驗加倍！') : TR`💡 聚光燈打在${heroName(h.key)}身上`, h.isPlayer ? 'bad' : 'sm');
}
function spotEnd() { SP.cur = null; SP.next = G.t + rand(SPOT.every[0], SPOT.every[1]); }
function spotClear() { if (SP.cur) { const h = SP.cur.h, b = h.buffs.find(x => x.id === 'spotwarn' || x.id === 'spotlit'); SP.cur = null; if (b) { b.end = null; b.t = b.dur; } } SP.next = G.t + SPOT.first; }

const _updateSP = update;
update = function (dt) {
  const r = _updateSP.apply(this, arguments);
  if (G.state !== 'play') return r;
  if (!isDrama()) { if (SP.cur) spotClear(); return r; }
  if (SP.cur) { if (!SP.cur.h.alive) spotEnd(); }
  else if (G.t >= SP.next) { if (waveFighting()) spotStart(); else SP.next = G.t + 3; }
  return r;
};
const _startGameSP = startGame;
startGame = function () { SP.cur = null; const r = _startGameSP.apply(this, arguments); SP.next = G.t + SPOT.first; return r; };

// 敵人優先打被照到的人（不含野怪），挑釁也轉不走
const _creepUpdateSP = creepUpdate;
creepUpdate = function (u, dt) {
  const c = SP.cur;
  if (c && c.lit && !u.neutral && !u.rift && u.stunT <= 0 && c.h.alive && !c.h.untarget && dist2(u.x, u.z, c.h.x, c.h.z) < SPOT.range * SPOT.range) { u.target = c.h; u.tauntT = 0; }
  return _creepUpdateSP.apply(this, arguments);
};
// 金幣、經驗加倍：擊殺結算時多給被照的人一份（波次清除的獎勵扣掉不算）
let SP_KILL = false;
const _killSP = kill;
kill = function (u, src) {
  const c = SP.cur, h = c && c.lit && u.alive && u.team === 'enemy' ? c.h : null;
  if (!h) return _killSP.apply(this, arguments);
  const g0 = h.isPlayer ? G.gold : h.gold, cl = G.cleared; SP_KILL = true;
  try { _killSP.apply(this, arguments); } finally { SP_KILL = false; }
  let got = (h.isPlayer ? G.gold : h.gold) - g0;
  if (G.cleared !== cl) { const bonus = 80 + 20 * u.w; got -= h.isPlayer ? bonus : Math.round(bonus * (G.diff.ai || 1)); }
  if (got > 0) { const add = Math.round(got * (SPOT.gold - 1)); if (h.isPlayer) { G.gold += add; ft(u.x, u.height + 1.2, u.z, '💡+' + add, '#fff0b0', 13); } else h.gold += add; }
};
const _gainXpSP = gainXp;
gainXp = function (h, amt) { if (SP_KILL && spotOn(h)) amt *= SPOT.xp; return _gainXpSP.call(this, h, amt); };

// 照到電腦隊友：先退到最近的防禦塔後面（40 距離內沒有塔，就往萬界之心的方向退 10 步）；退的位置在聚光燈亮起時算一次
function spotRetreat(h) {
  let best = null, bd = 40 * 40; for (const t of towers) if (t.alive) { const d = dist2(t.x, t.z, h.x, h.z); if (d < bd) { bd = d; best = t; } }
  const dx = CORE_POS.x - (best || h).x, dz = CORE_POS.z - (best || h).z, l = Math.hypot(dx, dz) || 1;
  return best ? { x: best.x + dx / l * 2.5, z: best.z + dz / l * 2.5, R: SPOT.towerR } : { x: h.x + dx / l * Math.min(10, l), z: h.z + dz / l * Math.min(10, l), R: 2 };
}
const _aiHeroSP = aiHero;
aiHero = function (h, dt) {
  const r = _aiHeroSP.apply(this, arguments);
  if (h.isPlayer || !h.alive || !spotOn(h) || h.action || h.channel) return r;
  // 以前一被照到就往塔邊跑，等於整段聚光燈都不打；現在血量還夠就留在原地打，撐不住了才退（退了就退到底）
  if (!h.spotTo && h.hp > h.maxHp * SPOT.aiHp) return r;
  if (!h.spotTo) h.spotTo = spotRetreat(h);
  const { x, z, R } = h.spotTo;
  if (dist2(h.x, h.z, x, z) > R * R) h.order = { type: 'move', x, z };
  return r;
};
