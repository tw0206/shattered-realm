'use strict';
// ================= 諾艾爾的專屬武器「主控十字」：多操控一具弓手木偶 =================
// 裝備主控十字時，諾艾爾的右手橫桿多拉一具弓手木偶（跟蘭斯一樣打不死、打不到）：
//   一般：跟在諾艾爾另一側，射諾艾爾正在打的目標（沒有就射附近最近的敵人）。
//   Q 直衝：蘭斯衝出去時，弓手朝蘭斯的終點射一發爆裂箭。
//   R 萬縷：吊著敵人的期間，弓手對吊起來的範圍持續放箭雨。
// 射箭動作沿用薇拉調好的拉弓姿勢（looks2.js 的 lkBowPose：持弓手伸直、弓直立、弦往後拉），箭等動作拉到放弦那一格才射出去。
const NB = {
  name: TR('蘿蘋'),              // 弓手木偶的名字（取自羅賓漢）
  range: 12, int: 1.5, mul: 0.55,  // 射程、多久射一箭（乘諾艾爾的攻擊間隔）、每箭幾成攻擊力
  release: 0.34,                   // 射箭動作進行到幾成時放弦（拉弓的變形在 0.3 拉滿、0.38 放完）
  boomR: 3, boomMul: 1.0,          // Q 爆裂箭：爆炸範圍、傷害（Q 本身的傷害＋幾成攻擊力）
  rainGap: 0.45, rainN: 6, rainR: 1.5, rainMul: 0.35,   // R 箭雨：多久一輪、一輪幾支、每支波及範圍、每支幾成攻擊力
};
const nbOn = h => !!(h && h.alive && h.flags && h.flags.noel);
const nbOk = h => h.npB && h.npB.alive && units.includes(h.npB);

// ---------- 外型：跟蘭斯同一套木偶（木頭圓頭、Q 版臉），換成遊俠的身體，戴一頂插羽毛的綠色尖帽 ----------
function nbModel() {
  const c = makeChar({ base: 'Ranger', skin: 'npArcher', recolor: { all: true, sat: 0, lit: 1.05 }, mul: 0xd09a62, noIK: true, show: [], hold: { l: ['Ranger_Bow', 'bow_withString'] }, shadow: true,
    anims: { atk: ['2H_Ranged_Shoot'], cast: '2H_Ranged_Shoot' }, atkSpeed: 1.0 }), b = c.bones;
  const wood = npWoodMat(), green = M(0x2e6a32, 0x081a0a, { roughness: 0.6 }), gold = M(0xc8961e, 0x302000, { metalness: 0.7, roughness: 0.3 }), white = M(0xf4f0e0);
  for (const n of ['upperarml', 'upperarmr', 'lowerarml', 'lowerarmr', 'upperlegl', 'upperlegr', 'lowerlegl', 'lowerlegr']) if (b[n]) b[n].add(mk(GEO.sphLow, wood, 0, 0, 0, 0.12, 0.12, 0.12));   // 木球關節
  if (b.head) { const hd = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), new THREE.MeshStandardMaterial({ map: npFaceTexK('robin'), roughness: 0.6 })); hd.position.set(0, 0.5, 0.02); hd.scale.set(0.6, 0.64, 0.6); hd.castShadow = true; b.head.add(hd);
    const hat = mk(GEO.cone, green, 0, 1.3, -0.12, 0.5, 0.95, 0.5); hat.rotation.x = -0.4; b.head.add(hat);   // 綠色尖帽（羅賓漢那種，帽尖往後倒）
    b.head.add(mk(GEO.cyl, green, 0, 0.9, 0.02, 0.64, 0.05, 0.64));   // 帽緣：一片薄薄的圓
    const f = mk(GEO.cone6, white, 0.36, 1.18, -0.2, 0.05, 0.45, 0.02); f.rotation.set(-0.6, 0, -0.5); b.head.add(f);   // 帽子上的白羽毛
    b.head.add(mk(GEO.torus, gold, 0, 1.42, -0.32, 0.08, 0.08, 0.25)); }   // 綁線的金環
  const bow = b.handslotl && b.handslotl.children.find(o => o.isMesh && o.morphTargetInfluences);
  if (bow) { bow.scale.setScalar(0.85); bow.material = bow.material.clone(); bow.material.morphTargets = true; bow.material.morphNormals = true; c.bow = bow; }   // 弓弦會跟著動作拉開、放掉（跟薇拉同一套）
  c.root.scale.setScalar(1.0);
  return c;
}
// 動作：一般動作照播；射箭時套上薇拉的拉弓姿勢，並在放弦那一格把箭射出去
function nbAnim(u, dt) { animChar(u, dt); const c = u.char; if (!c || !c.bow) return;
  const k = c.locked === 'atk' && c.lockT > 0 && c.cur ? c.cur.time / c.cur.getClip().duration : null;
  if (k !== null && typeof lkBowPose === 'function') lkBowPose(c, u.face, k); else c.bow.quaternion.set(0, 0, 0, 1);
  if (u.nbShot && ((k !== null && k >= NB.release) || G.t - u.nbShot.at > 0.9)) { const s = u.nbShot; u.nbShot = null; nbRelease(u, s); } }

function nbSpawn(h) {
  const c = nbModel(), a = h.face - 2.4;
  const u = makeSummonUnit(h, { name: NB.name, npArcher: true, mesh: c.root, char: c, anim: nbAnim, x: h.x + Math.sin(a) * 2, z: h.z + Math.cos(a) * 2, hp: 1e9, dmg: 1, armor: 99, atkInt: 1, atkRange: NB.range,
    speed: NP.speed * 0.8, radius: 0.55, height: 2.6, life: 1e12, scan: 0, leashR: 99, offX: -1.6, offZ: -1.4 });
  u.untarget = true; u.invuln = true; h.npB = u; npStars(u.x, 1.4, u.z, 10, NP_GOLD, 2.5, 0.7); npChips(u.x, u.z, 5, 2); return u;
}
function nbRemove(h) { const u = h.npB; h.npB = null; if (!u) return; u.alive = false; const i = units.indexOf(u); if (i >= 0) units.splice(i, 1); if (u.mesh) scene.remove(u.mesh); if (h.npLnB) h.npLnB.visible = false; }

// 拉弓：轉向目標、播射箭動作，箭等放弦那一格才出去
function nbDraw(u, s) { const tx = s.t ? s.t.x : s.x, tz = s.t ? s.t.z : s.z; u.face = u.faceT = Math.atan2(tx - u.x, tz - u.z); u.moving = false; u.swingT = 0.3; u.atkPick = 0; s.at = G.t; u.nbShot = s; }
function nbBowPos(u) { const b = u.char && u.char.bones && u.char.bones.handslotl, v = new THREE.Vector3(); if (b) b.getWorldPosition(v); else v.set(u.x, 1.6, u.z); return v; }
function nbRelease(u, s) { const h = u.owner; if (!h) return; const p = nbBowPos(u); sfx('n_bow');
  if (s.kind === 'shot') { if (!s.t || !s.t.alive) return; spawnProj({ src: u, target: s.t, speed: 36, arrow: true, color: 0xfff0c0, sx: p.x, sy: p.y, sz: p.z, onHit: e => { damage(h, e, getDmg(h) * NB.mul, false); npStars(e.x, 1.3, e.z, 2, NP_GOLD, 2, 0.3, 0.25); } }); }
  else if (s.kind === 'boom') spawnProj({ src: u, px: s.x, pz: s.z, speed: 30, arrow: true, color: 0xff9040, size: 0.3, sx: p.x, sy: p.y, sz: p.z, onArrive: () => nbBoom(h, s.x, s.z, s.L) });
  else if (s.kind === 'rain') nbRain(h, u, s.S, p); }

// Q：爆裂箭落在蘭斯衝到的終點
function nbBoom(h, x, z, L) { sfx('n_boom'); G.shake = Math.max(G.shake, 0.3);
  fxRing(x, z, NB.boomR, 0xff9040, 0.4); fxBurst(x, 0.8, z, 0xffa040, 16, 7, 0.24, 0.5); fxBurst(x, 0.6, z, 0xffe080, 8, 5, 0.18, 0.4); npChips(x, z, 8, 5); npStars(x, 1, z, 8, NP_GOLD, 4, 0.5);
  for (const e of enemiesInRadius(x, z, NB.boomR)) damage(h, e, NP.q(L) + getDmg(h) * NB.boomMul, false); }

// R：往天上射一支，過一下好幾支從天上落進吊起來的範圍
function nbRain(h, u, S, p) {
  if (FX.length < 225) { const up = new THREE.Mesh(GEO.box, fxMat(0xfff0c0, 1)); up.scale.set(0.06, 0.06, 0.9); const sx = p.x, sy = p.y, sz = p.z;
    addFx(up, 0.3, (f, k) => { up.position.set(sx, sy + k * 9, sz); up.rotation.set(-Math.PI / 2, 0, 0); up.material.opacity = 1 - k * 0.5; }); }
  const live = S.list.filter(e => e.alive); if (!live.length) return;
  for (let i = 0; i < NB.rainN; i++) rgLater(0.3 + i * 0.07, () => { const e = live[(Math.random() * live.length) | 0], x = (e.alive ? e.x : S.cx) + (Math.random() - 0.5) * 1.6, z = (e.alive ? e.z : S.cz) + (Math.random() - 0.5) * 1.6;
    if (FX.length < 228) { const a = new THREE.Mesh(GEO.box, fxMat(0xfff0c0, 1)); a.scale.set(0.1, 0.1, 1.4); addFx(a, 0.18, (f, k) => { a.position.set(x, 9 * (1 - k) + 0.4, z); a.rotation.set(Math.PI / 2, 0, 0); }, () => { if (FX.length < 220) fxBurst(x, 0.4, z, 0xfff0c0, 3, 3, 0.1, 0.25); }); }
    rgLater(0.18, () => { for (const f of enemiesInRadius(x, z, NB.rainR)) damage(h, f, getDmg(h) * NB.rainMul, false); }); });
}

// ---------- 一般行為 ----------
function nbUpdate(u, dt) {
  const h = u.owner; if (!h || !h.alive) { u.moving = false; return; }
  const tx = h.x + Math.sin(h.face - 2.4) * 1.9, tz = h.z + Math.cos(h.face - 2.4) * 1.9, d = Math.hypot(tx - u.x, tz - u.z);
  if (d > 30) { u.x = tx; u.z = tz; u.nbShot = null; }   // 主人傳送走了：跟過去
  if (u.nbShot) { u.moving = false; return; }   // 拉弓中：站定，不轉、不走
  // R 萬縷吊著敵人的時候：箭雨優先
  const S = NP_HANG.find(s => s.h === h && s.t < s.T); if (S) { S.nbT = (S.nbT || 0) - dt; if (S.nbT <= 0) { S.nbT = NB.rainGap; nbDraw(u, { kind: 'rain', S, x: S.cx, z: S.cz }); return; } }
  if (d > 6) { moveTo(u, tx, tz, dt, 0.3); return; }   // 離自己的位置太遠：先走回去，不邊走邊射
  let t = h.target && isFoe(h.target) && h.target.alive ? h.target : h.np && h.np.npCmd && isFoe(h.np.npCmd) ? h.np.npCmd : null;
  if (!t || dist(t, u) > NB.range) t = nearestEnemy(u.x, u.z, NB.range, true);
  if (t) { u.faceT = Math.atan2(t.x - u.x, t.z - u.z); if (u.atkCd <= 0) { u.atkCd = getAtkInt(h) * NB.int; nbDraw(u, { kind: 'shot', t }); } u.moving = false; return; }
  npFollow(u, h, -1, dt);   // 跟隨的走法跟蘭斯同一套（hero20.js 的 npFollow），站在左後方
}
const _summonUpdate20b = summonUpdate;
summonUpdate = function (u, dt) { if (u.npArcher) return nbUpdate(u, dt); return _summonUpdate20b(u, dt); };
const _kill20b = kill;
kill = function (u, src) { if (u && u.npArcher && u.alive && u.owner && u.owner.alive && G.state === 'play' && nbOn(u.owner)) return; return _kill20b(u, src); };   // 弓手也打不死

// Q：蘭斯衝出去的同時，弓手朝終點射爆裂箭（覺醒「連環衝」時射第一段的終點）
const _npRush20b = npRush;
npRush = function (hp, L, x, z) { _npRush20b(hp, L, x, z); const h = RAW(hp), q = h.np && h.np.npA; if (!nbOn(h) || !nbOk(h) || !q || q.kind !== 'rush') return; const u = h.npB; u.nbShot = null; nbDraw(u, { kind: 'boom', x: q.ex, z: q.ez, L }); };

// ---------- 絲線：右手橫桿再拉三條到弓手的頭、雙手 ----------
function nbLines(h) { const u = h.npB;
  if (!h.npLnB) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(3 * NP_SEG * 2 * 3), 3)); h.npLnB = new THREE.LineSegments(g, NP_LINE_MAT); h.npLnB.frustumCulled = false; scene.add(h.npLnB); }
  const show = nbOk(h) && h.alive && h.mesh && h.mesh.visible && u.mesh && u.mesh.visible; h.npLnB.visible = !!show; if (!show) return;
  const P = h.npLnB.geometry.attributes.position.array, rb = h.char && h.char.npBar, A = new THREE.Vector3(); if (rb) rb.getWorldPosition(A); else A.set(h.x, 3, h.z); const sag = 0.3 + Math.min(1, dist(u, h) * 0.06);
  let o = 0; ['head', 'handslotl', 'handslotr'].forEach(n => { const bn = u.char && u.char.bones[n], v = new THREE.Vector3(); if (bn) { bn.getWorldPosition(v); if (n === 'head') v.y += 1.0; } else v.set(u.x, 2, u.z); let qx = A.x, qy = A.y, qz = A.z;
    for (let j = 1; j <= NP_SEG; j++) { const t = j / NP_SEG, x = A.x + (v.x - A.x) * t, y = Math.max(0.2, A.y + (v.y - A.y) * t - sag * Math.sin(Math.PI * t)), z = A.z + (v.z - A.z) * t; P[o++] = qx; P[o++] = qy; P[o++] = qz; P[o++] = x; P[o++] = y; P[o++] = z; qx = x; qy = y; qz = z; } });
  h.npLnB.geometry.attributes.position.needsUpdate = true; }

// ---------- 每一格：裝上主控十字就叫出弓手，卸下就收走 ----------
const _update20b = update;
update = function (dt) { _update20b(dt);
  for (const h of G.heroes) { if (!isNoel(h)) continue; if (nbOn(h)) { if (!nbOk(h)) nbSpawn(h); } else if (h.npB) nbRemove(h); } };
const _sync20b = syncMeshes;
syncMeshes = function (dt) { _sync20b(dt);
  for (const h of G.heroes) if (isNoel(h)) { if (h.npB && h.npB.mesh) { const u = h.npB; u.npPh = (u.npPh || 0) + dt; u.mesh.position.y = 0.12 + Math.sin(u.npPh * 2.9 + 1) * 0.06; u.mesh.rotation.z = Math.sin(u.npPh * 2.1 + 1) * 0.05; }   // 被線吊著：輕輕上下晃
    if (h.npB || h.npLnB) nbLines(h); } };
const _resetWorld20b = resetWorld;
resetWorld = function () { for (const h of G.heroes) { if (h.npLnB) { scene.remove(h.npLnB); h.npLnB.geometry.dispose(); h.npLnB = null; } h.npB = null; } return _resetWorld20b.apply(this, arguments); };

// ---------- 音效 ----------
const _sfx20b = sfx;
sfx = function (k) { if (k !== 'n_bow' && k !== 'n_boom') return _sfx20b(k);
  if (!AC || G.speed > 2 || !sndHere()) return; const now = performance.now(); if (now - (sfxLast[k] || 0) < 70) return; sfxLast[k] = now;
  if (k === 'n_bow') { sTone('triangle', 330, 300, 0.12, 0.05); sNoise(0.08, 0.035, 2600, 1800, 'bandpass', 2); }   // 弓弦「嘣」
  else { sTone('sine', 140, 60, 0.4, 0.13); sNoise(0.35, 0.08, 900, 300, 'lowpass', 0.8); sTone('sine', 1000, 900, 0.05, 0.05, 0.05); } };   // 爆裂箭：轟＋木頭叩
