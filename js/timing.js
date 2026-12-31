'use strict';
// ================= 近戰英雄：武器揮到的那一刻才算命中 =================
// 原本是「一出手就扣血」，傷害數字比揮劍動作早出現。這裡量出每個攻擊動作「手揮得最快的時間點」當作命中時刻，
// 出手時先記下來，等動作揮到位才真的結算（攻速越快等待越短）。伊格尼斯、獨缺敗有自己的處理（hero13.js），不走這裡。
const HIT_AT = {};   // 動作名稱 → 命中時刻（秒，動作本身的時間）
function hitTimes(h) { const list = h.char && h.char.A && h.char.A.atk; if (!list || list.every(n => HIT_AT[n] !== undefined)) return;
  let c = null; try { c = heroModel(h.key); } catch (e) {} if (!c) { for (const n of list) if (HIT_AT[n] === undefined) HIT_AT[n] = 0.3; return; }
  const P = new THREE.Vector3(), slots = ['handslotr', 'handslotl'].map(n => c.bones[n]).filter(Boolean);
  for (const n of list) { if (HIT_AT[n] !== undefined) continue; const clip = CLIPS[n]; if (!clip || !slots.length) { HIT_AT[n] = 0.3; continue; }
    const a = c.mixer.clipAction(clip); a.reset().play(); let best = 0, bt = 0.3; const prev = slots.map(() => null), N = 36, end = clip.duration * 0.8;   // 只看前八成，收招的動作不算
    for (let i = 0; i <= N; i++) { c.mixer.setTime(end * i / N); c.root.updateMatrixWorld(true);
      slots.forEach((s, j) => { P.set(0, 1.2, 0).applyMatrix4(s.matrixWorld); if (prev[j]) { const v = P.distanceTo(prev[j]); if (v > best) { best = v; bt = end * i / N; } } prev[j] = (prev[j] || new THREE.Vector3()).copy(P); }); }
    a.stop(); HIT_AT[n] = bt; }
  if (c.free) c.free(); }
let HIT_DEFER = null;
const meleeHero = u => u.kind === 'hero' && !u.proj && u.key !== 'ignis' && u.key !== 'duqu' && u.char && u.char.A && u.char.A.atk;
const _attackStepT = attackStep;
attackStep = function (u, dt) { if (!meleeHero(u)) return _attackStepT(u, dt);
  hitTimes(u); HIT_DEFER = u; try { return _attackStepT(u, dt); } finally { HIT_DEFER = null; } };
const _attackHitT = attackHit;
attackHit = function (u, t) { if (HIT_DEFER !== u) return _attackHitT(u, t);
  const list = u.char.A.atk, pick = (Math.random() * list.length) | 0, spd = Math.max(u.char.atkSpeed || 1.5, 1 / Math.max(0.3, getAtkInt(u)));
  u.atkPick = pick;   // 讓播放動作的地方選同一個動作（assets.js）
  (u.hitQ || (u.hitQ = [])).push({ t: Math.min(0.6, getAtkInt(u) * 0.8, (HIT_AT[list[pick]] || 0.3) / spd), tg: t }); };
const _heroUpdateT = heroUpdate;
heroUpdate = function (h, dt) { const q = h.hitQ;
  if (q && q.length) { if (!h.alive) q.length = 0; for (const e of q) e.t -= dt; while (q.length && q[0].t <= 0) { const e = q.shift(); if (e.tg && e.tg.alive) _attackHitT(h, e.tg); } }
  return _heroUpdateT(h, dt); };
