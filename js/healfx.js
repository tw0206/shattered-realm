'use strict';
// ================= 回血特效：只要血量被補回來，身上就泛起淡綠色光芒 =================
// 回血的來源很多（治療技能、吸血、藥水、技能書、升級、世界樹、召喚物被主人治療……），有些走 healUnit、有些是直接加血。
// 所以不去攔每一種來源，改成每 0.2 秒看一次每個英雄和召喚物的血量：比上次多、而且超過自然回復的量，就是被補血了。
//   補得多（一次超過最大生命 1.2%）：身體一團淡綠光＋腳下光環＋往上飄的光點
//   補得少（吸血那種一點一點的）：只有淡淡的光和兩三顆光點，累積到一定量才放一次，免得畫面一直閃
function healFx(u, k, light, col = 0xa8ffb8, col2 = 0xd8ffe0) { const hgt = u.height || 2, r = (u.radius || 0.6) + 0.7, op = light ? 0.3 : 0.55 * k;
  const body = new THREE.Sprite(glowMat(col, op)); addFx(body, light ? 0.5 : 0.7, (f, q) => { body.position.set(u.x, hgt * 0.55, u.z); const s = (hgt * 1.5 + 1) * (0.7 + q * 0.5) * (light ? 0.75 : 1); body.scale.set(s, s * 1.15, 1); body.material.opacity = op * (1 - q) * (q < 0.15 ? q / 0.15 : 1); });
  if (!light) fxRing(u.x, u.z, r + 0.6, col, 0.6);
  const n = light ? 3 : Math.round(3 + 4 * k); for (let i = 0; i < n; i++) { const a = Math.random() * 6.2832, d = r * (0.3 + Math.random() * 0.7), ox = Math.cos(a) * d, oz = Math.sin(a) * d, y0 = 0.3 + Math.random() * hgt * 0.5, sp = new THREE.Sprite(glowMat(col2, 0.9)), sz = 0.22 + Math.random() * 0.16, delay = Math.random() * 0.25;
    addFx(sp, 0.9 + delay, (f, q) => { const t = Math.max(0, f.t - delay); sp.visible = f.t >= delay; sp.position.set(u.x + ox, y0 + t * 2.2, u.z + oz); sp.scale.set(sz, sz * 1.6, 1); sp.material.opacity = 0.9 * Math.max(0, 1 - t / 0.9); }); } }
let _healScanT = 0;
const _updateHealFx = update;
update = function (dt) { _updateHealFx(dt); if (G.state !== 'play' && G.state !== 'demo') return;
  _healScanT -= dt; if (_healScanT > 0) return; const step = 0.2 - _healScanT; _healScanT = 0.2;
  for (const u of units) { if (u.kind !== 'hero' && u.kind !== 'summon') continue;
    const prev = u._hp0, was = u._alive0; u._hp0 = u.hp; u._alive0 = u.alive; if (!u.alive || !was || prev === undefined || !u.mesh) { u.healAcc = 0; continue; }   // 剛出生、剛復活的不算
    const gain = u.hp - prev - (u.hpReg || 0) * step * 1.3; if (gain <= u.maxHp * 0.001) continue;   // 扣掉自然回復
    u.healAcc = (u.healAcc || 0) + gain; const since = G.t - (u.healFxT === undefined ? -9 : u.healFxT);
    const big = gain >= u.maxHp * 0.012, ok = big ? since >= 0.6 : (since >= 0.7 && u.healAcc >= u.maxHp * 0.006);
    if (!ok || FX.length > 210) continue; if (typeof sndIn === 'function' && G.state === 'play' && !sndIn(u.x, u.z, 0.3)) { u.healAcc = 0; continue; }
    healFx(u, clamp(u.healAcc / (u.maxHp * 0.12), 0.45, 1), !big); u.healFxT = G.t; u.healAcc = 0; }
  // 回魔也一樣，顏色換成淡藍（世界樹、藥水、升級……）。魔力變動比血量頻繁，所以門檻高一點、間隔久一點，而且一律用比較淡的版本
  for (const u of G.heroes) { const prev = u._mp0, was = u._aliveM; u._mp0 = u.mp; u._aliveM = u.alive; if (!u.alive || !was || prev === undefined || !u.mesh || !u.maxMp) { u.manaAcc = 0; continue; }
    const gain = u.mp - prev - (u.mpReg || 0) * step * 1.3; if (gain <= u.maxMp * 0.004) continue;
    u.manaAcc = (u.manaAcc || 0) + gain; if (G.t - (u.manaFxT === undefined ? -9 : u.manaFxT) < 0.9 || u.manaAcc < u.maxMp * 0.02 || FX.length > 210) continue;
    if (typeof sndIn === 'function' && G.state === 'play' && !sndIn(u.x, u.z, 0.3)) { u.manaAcc = 0; continue; }
    healFx(u, 0.5, true, 0x9fc8ff, 0xd8e8ff); u.manaFxT = G.t; u.manaAcc = 0; } };
