'use strict';
// ================= 伊格尼斯、獨缺敗的技能覺醒＋技能列顯示（主要程式在 hero13.js）=================
const _same = (h, L, x, z, base) => base(h, L, x, z);   // 覺醒的效果寫在 hero13.js 的掛鉤裡，施放流程不變
const awG = h => (typeof awGrow === 'function' ? awGrow(h) : 1);

// ---------- 伊格尼斯 ----------
awReg('i_fire', { name: TR('燎原'), d: g => TR`引爆後在原地留下燃燒 3 秒的地面（3 範圍），每 0.5 秒對站在上面的敵人造成 ${Math.round(16 * g)}＋6% 攻擊力的火焰傷害。`, cast: _same });
awReg('i_flame', { name: TR('炎龍劍氣'), d: g => TR`劍氣貫穿目標，對目標後方 6 距離一直線上的敵人造成 ${Math.round(70 * g)}% 傷害；射程再 +3。`, cast: _same });
awReg('i_blaze', { name: TR('連鎖引爆'), d: () => TR`彈跳次數 +3，而且每一跳都是 100% 傷害，不再遞減。`, cast: _same });
awReg('i_ult', { name: TR('日輪'), d: g => TR`每道劍氣都會留下一道燃燒 4 秒的火牆（每 0.5 秒 ${Math.round(35 * g)} 傷害）；最後的爆炸範圍 +50%，並暈眩 1.5 秒。`, cast: _same });
let _igBurnT = 0;
function igAwBoom(h, t) { if (!awOn(h, 'i_fire') || G.t - _igBurnT < 0.45) return; _igBurnT = G.t; const x = t.x, z = t.z, g = awG(h), src = castProxy(h, SK.i_fire);
  awZone(x, z, 3, 3, 0xff5a14, () => { for (const e of enemiesInRadius(x, z, 3)) damage(src, e, 16 * g + getDmg(h) * 0.06, true); fxBurst(x + rand(-2, 2), 0.3, z + rand(-2, 2), 0xff8020, 3, 4, 0.28, 0.5); }, 1.4); }
function igAwPierce(h, t) { if (!awOn(h, 'i_flame')) return; const d = dirTo(h, t.x, t.z, 1, true), g = awG(h);
  for (const e of units) { if (!isFoe(e) || e === t) continue; const rx = e.x - t.x, rz = e.z - t.z, along = rx * d.nx + rz * d.nz; if (along < 0 || along > 6) continue; if (Math.abs(rx * d.nz - rz * d.nx) < 1.4 + e.radius) damage(h, e, getDmg(h) * MELEE.dmg * 0.7 * g, false); }
  fxBeam(V3(t.x, 1.2, t.z), V3(t.x + d.nx * 6, 1.2, t.z + d.nz * 6), 0xff8a30, 0.25, 0.3); }
function igAwWall(h, L, px, pz, d) { const g = awG(h), src = castProxy(h, SK.i_ult), ex = px + d.nx * 22, ez = pz + d.nz * 22; let acc = 0;
  const m = new THREE.Group(), pl = new THREE.Mesh(IG_PLANE, igMat(igTex().glow, 0.75)); pl.rotation.x = -Math.PI / 2; pl.scale.set(3.4, 24, 1); m.add(pl); m.position.set((px + ex) / 2, 0.35, (pz + ez) / 2); m.rotation.y = Math.atan2(-d.nx, -d.nz);   // 地上一道柔邊的火痕
  addFx(m, 4, (f, k, dt) => { pl.material.opacity = 0.75 * (1 - k * 0.7); acc += dt; if (acc < 0.5) return; acc -= 0.5;
    for (const e of units) { if (!isFoe(e)) continue; const rx = e.x - px, rz = e.z - pz, along = rx * d.nx + rz * d.nz; if (along < 0 || along > 22) continue; if (Math.abs(rx * d.nz - rz * d.nx) < 1.2 + e.radius) damage(src, e, 35 * g, true); }
    for (let i = 0; i < 3; i++) { const k2 = Math.random() * 22; fxBurst(px + d.nx * k2, 0.5, pz + d.nz * k2, 0xff8020, 3, 4, 0.3, 0.5); } }); }

// ---------- 獨缺敗 ----------
awReg('d_qi', { name: TR('劍氣不絕'), d: g => TR`持續時間結束時，每把氣劍會射向最近的敵人並爆炸，對 3.5 範圍造成 ${Math.round(120 * g)}＋60% 攻擊力的傷害。`, cast: _same });
awReg('d_blood', { name: TR('血祭'), d: g => TR`血劍造成的傷害有 ${Math.round(15 * g)}% 會回復自己的生命；祭品死亡時，血劍多留 4 秒。`, cast: _same });
awReg('d_forest', { name: TR('劍雨'), d: g => TR`劍陣內每秒落下劍雨，對範圍內所有敵人造成 ${Math.round(45 * g)}＋25% 攻擊力的傷害。施放時如果點在敵人身上，劍陣持續期間那個敵人會成為所有飛劍的第一優先目標。`, cast: _same });
awReg('d_ult', { name: TR('萬劍歸一'), d: g => TR`結束時所有飛劍合成一把巨劍斬下，對 7 範圍造成 ${Math.round(500 * g)} 傷害並暈眩 1.5 秒。`, cast: _same });
function dqAwBurst(h, s) { if (!awOn(h, 'd_qi')) return; const e = nearestEnemy(s.x, s.z, 14); if (!e) return; const g = awG(h);
  fxBeam(V3(s.x, 1.7, s.z), V3(e.x, 1, e.z), 0x9fe8ff, 0.3, 0.2); for (const o of enemiesInRadius(e.x, e.z, 3.5)) damage(h, o, 120 * g + getDmg(h) * 0.6, true);
  fxRing(e.x, e.z, 3.5, 0x9fe8ff, 0.4); fxBurst(e.x, 1, e.z, 0xdff6ff, 14, 9, 0.28, 0.4); sfx('boom2'); }
function dqAwBlood(h, s, done) { if (awOn(h, 'd_blood') && done > 0) healUnit(h, done * 0.15 * awG(h), true); }
function dqAwPrey(h, s) { if (awOn(h, 'd_blood')) s.life += 4; }
// 劍雨的一把落劍：從空中直直插下來，插在地上停一下再淡掉（透明度 75%，避免畫面太花）
function dqRainSword(x, z, delay) { const mat = new THREE.MeshBasicMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.75, depthWrite: false }); mat.userData.fx = true;
  const g = new THREE.Group(), m = new THREE.Mesh(SW_GEO, mat); g.add(m, new THREE.Mesh(GEO.box, mat)); g.children[1].position.set(0, 0, -0.62); g.children[1].scale.set(0.42, 0.06, 0.08);
  g.rotation.x = Math.PI / 2; g.rotation.z = rand(0, 6.28); g.scale.setScalar(1.7); const T = 0.26, D = delay + T + 0.4;
  addFx(g, D, f => { const t = f.t - delay; g.visible = t >= 0; g.position.set(x, t < T ? 11 - 9.8 * Math.max(0, t) / T : 1.2, z); mat.opacity = t < T + 0.1 ? 0.75 : 0.75 * Math.max(0, 1 - (t - T - 0.1) / 0.3); }); }
function dqAwRain(hp, h, zone) { if (!awOn(h, 'd_forest')) return; const g = awG(h); let n = 0;
  for (const e of enemiesInRadius(zone.x, zone.z, zone.r)) { damage(hp, e, 45 * g + getDmg(h) * 0.25, true); if (n++ < 10) dqRainSword(e.x + rand(-0.3, 0.3), e.z + rand(-0.3, 0.3), 0); }
  for (let i = 0; i < 7; i++) { const a = rand(0, 6.28), r = zone.r * Math.sqrt(Math.random()) * 0.95; dqRainSword(zone.x + Math.cos(a) * r, zone.z + Math.sin(a) * r, rand(0, 0.45)); } sfx('slash'); }
function dqAwFinal(hp, h, L) { if (!awOn(h, 'd_ult')) return; const g = awG(h), e = nearestEnemy(h.x, h.z, 14), x = e ? e.x : h.x, z = e ? e.z : h.z;
  for (const o of enemiesInRadius(x, z, 7)) { damage(hp, o, 500 * g, true); stun(o, 1.5); }
  fxBeam(V3(x, 26, z), V3(x, 0.2, z), 0xdff6ff, 0.5, 0.9); fxPillar(x, z, 0x9fe8ff, 5, 22, 0.7); fxRing(x, z, 7, 0x9fe8ff, 0.7); fxRing(x, z, 4, 0xffffff, 0.5); fxBurst(x, 1, z, 0xdff6ff, 46, 15, 0.4, 0.8); G.shake = Math.max(G.shake, 0.9); sfx('boom'); }

// ---------- 技能列：姿態開著的時候亮起來，並顯示每秒耗魔；獨缺敗的資訊欄顯示飛劍數與劍意層數 ----------
const _cmdDefs13 = cmdDefs;
cmdDefs = function () { const a = _cmdDefs13(), h = G.player; if (!h || G.mode === 'build' || (G.sel && G.sel.kind === 'tower' && G.sel.alive)) return a;
  if (h.key === 'ignis') for (let i = 0; i < 3; i++) if (a[i]) { a[i].act = !!(h.st && h.st[i]); a[i].mn = IG.drain[i](h.skillLv[i]) + TR('/秒'); a[i].off = h.skillLv[i] <= 0 || !h.alive; }
  return a; };
const _unitInfo13 = unitInfoHtml;
unitInfoHtml = function (u) { let s = _unitInfo13(u); if (u.kind === 'hero' && u.key === 'duqu' && u.swords) s = s.replace(/<\/div><\/div>$/, TR`<span style="color:#9fe8ff">🗡 飛劍 ${u.swords.length} 把・劍意 ${u.swStack || 0}/10</span></div></div>`); return s; };
// 技能示範：以氣凝劍的覺醒要等持續時間結束才爆炸，示範拉長到看得到
if (typeof DEMO_DUR !== 'undefined') DEMO_DUR.duqu_0 = [3, 11.5];
