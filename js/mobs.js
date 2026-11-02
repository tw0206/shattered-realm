'use strict';
// ================= 更多種類的怪物（各有不同的特性）=================
Object.assign(ENEMIES, {
  vwolf: { name: TR('裂顎獸'), hp: 100, dmg: 13, armor: 1, speed: 5.2, atkInt: 0.9, range: 1.0, radius: 0.65, bounty: 7, xp: 24, scale: 1, height: 2.2, note: TR('成群高速衝鋒，攻擊力高。') },
  shield: { name: TR('獸人盾衛'), hp: 220, dmg: 16, armor: 10, speed: 2.4, atkInt: 1.5, range: 1.2, radius: 1.0, bounty: 11, xp: 40, scale: 1, height: 3.2, note: TR('護甲極高，物理攻擊效果差，用魔法打比較快。') },
  bomber: { name: TR('自爆刺球'), hp: 80, dmg: 8, armor: 0, speed: 4.8, atkInt: 1.0, range: 1.0, radius: 0.6, bounty: 7, xp: 22, scale: 1, height: 1.7, boom: 4, note: TR('死亡時爆炸，傷害附近的英雄與防禦塔，最好在遠處解決。') },
  healer: { name: TR('蕈王祭司'), hp: 170, dmg: 12, armor: 0, speed: 2.9, atkInt: 1.8, range: 7, radius: 0.8, bounty: 12, xp: 40, scale: 1, height: 3.0, proj: 0x60ff90, magicRes: 0.3, heal: true, note: TR('每隔幾秒治療附近受傷的怪物，建議優先擊殺。') },
  splitter: { name: TR('增殖異形'), hp: 260, dmg: 20, armor: 2, speed: 2.6, atkInt: 1.5, range: 1.2, radius: 1.1, bounty: 10, xp: 40, scale: 1, height: 3.0, split: 2, note: TR('死亡時分裂成兩隻小異形。') },
  spawnling: { name: TR('小異形'), hp: 80, dmg: 10, armor: 0, speed: 3.6, atkInt: 1.1, range: 1.0, radius: 0.6, bounty: 2, xp: 9, scale: 1, height: 1.5 },
  golem: { name: TR('攻城魔像'), hp: 600, dmg: 36, armor: 6, speed: 2.1, atkInt: 1.9, range: 1.7, radius: 1.4, bounty: 30, xp: 110, scale: 1, height: 4.0, magicRes: 0.3, siege: true, note: TR('血厚、會主動拆防禦塔。') },
  ghost: { name: TR('虛蝕幽魂'), hp: 110, dmg: 14, armor: 5, speed: 3.7, atkInt: 1.3, range: 1.2, radius: 0.7, bounty: 9, xp: 30, scale: 1, height: 2.6, rush: true, note: TR('無視英雄與防禦塔，直接飄向萬界之心。') },
});

// ---------- 怪物模型（Quaternius Ultimate Monsters, CC0）----------
const MON = {};
// 每種怪用哪個模型、哪些動作；h = 模型高度
const MON_LOOK = {
  vwolf: { m: 'Dino', run: 'Run', atk: ['Punch', 'Weapon'], atkSpeed: 1.8 },
  shield: { m: 'Orc', run: 'Walk', atk: ['Weapon', 'Punch'] },
  bomber: { m: 'SpikyBlob', run: 'Walk', atk: ['Bite_Front'], runSpeed: 2 },
  healer: { m: 'MushroomKing', run: 'Walk', atk: ['Weapon'] },
  splitter: { m: 'Alien', run: 'Walk', atk: ['Bite_Front'] },
  spawnling: { m: 'Alien', run: 'Walk', atk: ['Bite_Front'], runSpeed: 1.6 },
  golem: { m: 'Goleling', idle: 'Flying_Idle', run: 'Fast_Flying', atk: ['Headbutt', 'Punch'] },
  ghost: { m: 'Ghost', idle: 'Flying_Idle', run: 'Fast_Flying', atk: ['Headbutt'] },
};
// 無限模式的首領：依顏色對應不同的模型
const MON_BOSS = { 0x402060: { m: 'Demon', run: 'Walk', atk: ['Weapon', 'Punch'] }, 0x602020: { m: 'Dragon', idle: 'Flying_Idle', run: 'Fast_Flying', atk: ['Headbutt', 'Punch'] },
  0x204060: { m: 'BlueDemon', run: 'Walk', atk: ['Weapon', 'Punch'] }, 0x505010: { m: 'Yeti', run: 'Walk', atk: ['Punch', 'Weapon'] } };
// 主線的首領原本六隻都是同一個骷髏模型、只有顏色不同，看起來像同一隻。前五隻各換一種怪物模型並染色，腳下光環的顏色也各自不同；
// 最終首領「虛蝕之主」保留骷髏王的樣子。（用 BOSSES 裡的 col 當鑰匙）
Object.assign(MON_BOSS, {
  0x5a4a3a: { m: 'Yeti', run: 'Walk', atk: ['Punch', 'Weapon'], tint: 0xb8a078, ring: 0xd8a850 },                                   // 腐化巨像：土石色的巨人
  0x3a2a6a: { m: 'Ghost', idle: 'Flying_Idle', run: 'Fast_Flying', atk: ['Headbutt'], tint: 0xc4a4ff, ring: 0xa060ff },              // 虛空織魂者：幽魂
  0x6a2a3a: { m: 'Dino', run: 'Run', atk: ['Punch', 'Weapon'], tint: 0xff8a8a, ring: 0xff3050, atkSpeed: 1.6 },                     // 深淵獵主：掠食獸
  0x7a3a1a: { m: 'Demon', run: 'Walk', atk: ['Weapon', 'Punch'], tint: 0xffb070, ring: 0xff7a20 },                                  // 燼滅魔將：炎魔
  0x2a4a6a: { m: 'Goleling', idle: 'Flying_Idle', run: 'Fast_Flying', atk: ['Headbutt', 'Punch'], tint: 0x9cc4ff, ring: 0x60b0ff },   // 碎星巨獸：戴冠的飛獸
});
function loadMonsters() {
  if (typeof MON_B64 === 'undefined') return Promise.resolve();
  const loader = new THREE.GLTFLoader(), jobs = [];
  for (const k in MON_B64) jobs.push(new Promise((res, rej) => loader.parse(b64buf(MON_B64[k]), '', res, rej)).then(g => {
    const clips = {}; for (const c of g.animations) clips[c.name] = c;
    g.scene.updateMatrixWorld(true); let lo = 1e9, hi = -1e9; const v = new THREE.Vector3();   // 用骨頭的位置估計模型高度
    g.scene.traverse(o => { if (o.isBone) { o.getWorldPosition(v); lo = Math.min(lo, v.y); hi = Math.max(hi, v.y); } if (o.isMesh) { o.frustumCulled = false; o.castShadow = false; if (o.material.metalness !== undefined) { o.material.metalness = 0; o.material.roughness = 0.8; } } });
    if (k === 'Demon') demonTrident(g.scene, clips);
    mergeSkinned(g.scene, null, true);   // 整隻怪合成一塊、顏色烤進頂點色
    MON[k] = { scene: g.scene, clips, h: Math.max(0.01, hi - Math.min(0, lo)) * 1.12 };
  }));
  return Promise.all(jobs);
}
const _loadAssets2 = loadAssets; loadAssets = function () { return loadMonsters().then(_loadAssets2); };
// 惡魔首領的三叉戟：原始動作裡，「拿著走」和「揮下去」兩種時候手腕差了快半圈，戟固定黏在手上的話，
// 不是走路時戟頭朝下戳到腳，就是攻擊時戟頭朝後、看起來像空手打人。所以把戟從身體拆出來，變成掛在左手上、可以自己轉的零件：
// 平常豎著拿（戟頭朝上），播放揮擊動作時轉成戟頭朝前，握的位置也改到靠近戟尾三成的地方。
function demonTrident(scene, clips) { const parts = []; scene.traverse(o => { if (o.isSkinnedMesh) parts.push(o); }); const q = parts.find(p => p.name === 'Trident'); if (!q || !clips.Idle) return;
  const j = q.geometry.attributes.skinIndex.getX(0), bone = q.skeleton.bones[j], geo = q.geometry.clone(); geo.deleteAttribute('skinIndex'); geo.deleteAttribute('skinWeight'); geo.applyMatrix4(q.skeleton.boneInverses[j]);   // 換成以手骨為原點的座標
  const P = geo.attributes.position, pts = []; for (let i = 0; i < P.count; i++) pts.push(new THREE.Vector3(P.getX(i), P.getY(i), P.getZ(i)));
  const c = new THREE.Vector3(); pts.forEach(p => c.add(p)); c.multiplyScalar(1 / pts.length); let far = pts[0], fd = 0; for (const p of pts) { const d = p.distanceToSquared(c); if (d > fd) { fd = d; far = p; } }
  const a = far.clone().sub(c).normalize(); let lo = 1e9, hi = -1e9; const proj = pts.map(p => { const t = p.clone().sub(c).dot(a); lo = Math.min(lo, t); hi = Math.max(hi, t); return t; });
  let wLo = 0, wHi = 0, s = new THREE.Vector3(), sd = 0; pts.forEach((p, i) => { const r = p.clone().sub(c).addScaledVector(a, -proj[i]), off = r.lengthSq(); if (proj[i] < lo + (hi - lo) * 0.25) wLo = Math.max(wLo, off); if (proj[i] > hi - (hi - lo) * 0.25) wHi = Math.max(wHi, off); if (off > sd) { sd = off; s.copy(r); } });
  if (wLo > wHi) { a.negate(); const t0 = lo; lo = -hi; hi = -t0; }   // 比較寬的那一端是戟頭，a 從戟尾指向戟頭
  s.normalize(); const n = new THREE.Vector3().crossVectors(a, s).normalize(), grip = c.clone().addScaledVector(a, lo + (hi - lo) * 0.3);
  // 待機姿勢下希望戟豎著（略往前傾）、叉齒左右張開：換算成手骨座標裡的旋轉
  const mx = new THREE.AnimationMixer(scene), act = mx.clipAction(clips.Idle); act.play(); mx.setTime(0.3); scene.updateMatrixWorld(true); const hq = new THREE.Quaternion(); bone.getWorldQuaternion(hq).invert(); act.stop(); mx.uncacheRoot(scene);
  const d = new THREE.Vector3(0.12, 0.93, 0.34).normalize(), sx = new THREE.Vector3(1, 0, 0); sx.addScaledVector(d, -sx.dot(d)).normalize(); const dl = d.applyQuaternion(hq), sl = sx.applyQuaternion(hq), nl = new THREE.Vector3().crossVectors(dl, sl).normalize();
  const carry = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(dl, sl, nl).multiply(new THREE.Matrix4().makeBasis(a, s, n).invert()));
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: q.material.color.clone(), metalness: 0, roughness: 0.8 })); mesh.position.copy(grip).negate(); mesh.frustumCulled = false; mesh.castShadow = false; mesh.name = 'TridentMesh';
  const pivot = new THREE.Group(); pivot.name = 'TridentPivot'; pivot.add(mesh); pivot.quaternion.copy(carry); pivot.userData.carry = carry.toArray(); pivot.userData.up = hq.clone().invert().multiply(carry).toArray(); bone.add(pivot); q.parent.remove(q); }   // up＝「豎著拿」在模型座標裡的朝向
const _QA = new THREE.Quaternion(), _QB = new THREE.Quaternion(), _QC = new THREE.Quaternion();
// 戟現在該朝哪：揮擊中＝模型原本的握法（戟頭朝前）；其他時候不管手怎麼擺，都維持豎著拿（走路時手會前後甩，跟著甩就會戳到腳）
function tridentPose(piv, model, atk, k) { if (atk) _QA.set(0, 0, 0, 1); else { piv.parent.getWorldQuaternion(_QB).invert(); model.getWorldQuaternion(_QC); _QA.copy(_QB).multiply(_QC).multiply(_QB.fromArray(piv.userData.up)); }
  if (k >= 1) piv.quaternion.copy(_QA); else piv.quaternion.slerp(_QA, k); }
function tridentTick(c, piv, dt) { tridentPose(piv, c.model, !!(c.cur && c.lockT > 0 && c.cur.getClip().name === 'Weapon'), Math.min(1, dt * 16)); }
function monModel(look, height) {
  const src = MON[look.m], root = new THREE.Group(), m = THREE.SkeletonUtils.clone(src.scene); m.scale.multiplyScalar(height / src.h); root.add(m);
  const b = new THREE.Mesh(DISC_GEO, BLOB_MAT); b.rotation.x = -Math.PI / 2; b.position.y = 0.04; b.scale.setScalar(height * 0.3); root.add(b);
  let skel = null; m.traverse(o => { if (o.isSkinnedMesh && !skel) skel = o.skeleton; });
  const mixer = new THREE.AnimationMixer(m), acts = {}, A = { idle: look.idle || 'Idle', run: look.run, atk: look.atk, die: 'Death' };
  const c = { root, model: m, mixer, A, cur: null, lockT: 0, swingPrev: false, atkSpeed: look.atkSpeed || 1.4, runSpeed: look.runSpeed || 1,
    free() { if (this.freed) return; this.freed = true; mixer.stopAllAction(); mixer.uncacheRoot(m); m.traverse(o => { if (o.isSkinnedMesh) o.skeleton.dispose(); }); },
    play(name, once, speed, fade) {
      const clip = src.clips[name]; if (!clip) return; const a = acts[name] || (acts[name] = mixer.clipAction(clip)); if (this.cur === a && !once) return;
      a.reset(); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = !!once; a.timeScale = (speed || 1) * (name === A.run ? this.runSpeed : 1); a.fadeIn(fade === undefined ? 0.12 : fade).play();
      if (this.cur && this.cur !== a) this.cur.fadeOut(fade === undefined ? 0.12 : fade); this.cur = a;
      this.lockT = once ? clip.duration / (speed || 1) * 0.85 : 0;
    } };
  c.play(A.idle); mixer.update(0);
  const piv = m.getObjectByName('TridentPivot');
  return { root, char: c, anim: piv ? (u, dt) => { animChar(u, dt); tridentTick(c, piv, dt); } : animChar };
}
const _enemyModel3 = enemyModel;
enemyModel = function (type, col) {
  const d = ENEMIES[type];
  if (MON_LOOK[type] && MON[MON_LOOK[type].m]) return monModel(MON_LOOK[type], d.height * 0.9 / d.scale);
  if (type === 'boss' && MON_BOSS[col] && MON[MON_BOSS[col].m]) { const L = MON_BOSS[col], r = monModel(L, d.height * 0.95 / d.scale), rc = L.ring || 0xff3060;
    if (L.tint) { const tc = new THREE.Color(L.tint); r.root.traverse(o => { if (o.isSkinnedMesh) { o.material = o.material.clone(); o.material.userData.own = true; o.material.color.multiply(tc); } }); }
    const ar = mk(GEO.torus, M(rc, rc), 0, 0.12, 0, 1.3); ar.rotation.x = Math.PI / 2; ar.castShadow = false; r.root.add(ar);
    const ar2 = mk(GEO.torus, M(rc, rc), 0, 0.12, 0, 1.75, 1.75, 0.5); ar2.rotation.x = Math.PI / 2; ar2.castShadow = false; r.root.add(ar2); return r; }
  return _enemyModel3(MON_LOOK[type] ? 'crawler' : type, col);
};

// 每一波的組成：在原本的基礎上，依波數固定換入新怪（固定規則，所以「下一波預告」會是準的）
const _waveComp2 = waveComp;
waveComp = function (w) {
  const r = _waveComp2(w), c = r.c; let n = 0; for (const k in c) n += c[k];
  const take = (k, m) => { for (const from of ['crawler', 'brute', 'runner']) { const t = Math.min(m, c[from] || 0); if (t > 0) { c[from] -= t; c[k] = (c[k] || 0) + t; m -= t; } } };
  if (w >= 5 && w % 2 === 1) take('vwolf', Math.ceil(n * 0.25));
  if (w >= 7 && w % 3 === 1) take('shield', Math.ceil(n * 0.15));
  if (w >= 8 && w % 4 === 0) take('bomber', Math.ceil(n * 0.25));
  if (w >= 9 && w % 3 !== 1) take('healer', w >= 20 ? 2 : 1);
  if (w >= 11 && w % 4 === 2) take('splitter', Math.ceil(n * 0.15));
  if (w >= 13 && w % 4 === 3) take('golem', w >= 25 ? 2 : 1);
  if (w >= 10 && w % 3 === 0 && w % 5 !== 0) take('ghost', Math.ceil(n * 0.15));
  return r;
};
const _spawnEnemy2 = spawnEnemy;
spawnEnemy = function (type, lane, w) { const u = _spawnEnemy2(type, lane, w), d = ENEMIES[type]; if (d.siege && type !== 'caster') { u.siege = true; u.aggro = 9; } if (d.heal) u.healT = 3; if (d.rush) u.aggro = -99; return u; };

// 祭司的治療
const _creepUpdate2 = creepUpdate;
creepUpdate = function (u, dt) {
  if (u.healT !== undefined && u.stunT <= 0 && (u.healT -= dt) <= 0) { u.healT = 3.5; let best = null, br = 0.9;
    for (const e of units) if (e.alive && e.team === 'enemy' && !e.neutral && e !== u && e.hp / e.maxHp < br && dist2(e.x, e.z, u.x, u.z) < 100) { br = e.hp / e.maxHp; best = e; }
    if (best) { const amt = Math.min(best.maxHp * (best.boss ? 0.015 : 0.07), u.maxHp * 2.5); best.hp = Math.min(best.maxHp, best.hp + amt);
      fxBeam(V3(u.x, u.height, u.z), V3(best.x, best.height * 0.6, best.z), 0x60ff90, 0.3); fxPillar(best.x, best.z, 0x60ff90, 0.8, 4, 0.4); ft(best.x, best.height, best.z, '+' + Math.round(amt), '#7dff8a', 13); } }
  _creepUpdate2(u, dt);
};
// 死亡時的效果：自爆、分裂
const _onEnemyKilled2 = onEnemyKilled;
onEnemyKilled = function (u) {
  _onEnemyKilled2(u); const d = ENEMIES[u.type]; if (!d || u.neutral) return;
  if (d.boom) { fxRing(u.x, u.z, 3.5, 0xff5020, 0.4); fxBurst(u.x, 1, u.z, 0xff7020, 14, 8, 0.3); sfx('boom2');
    for (const a of units.slice()) if (a.alive && a.team === 'ally' && a.kind !== 'core' && dist2(a.x, a.z, u.x, u.z) < (3.5 + a.radius) * (3.5 + a.radius)) damage(u, a, u.dmg * d.boom * (a.kind === 'tower' ? 0.5 : 1), true); }
  if (d.split) for (let i = 0; i < d.split; i++) { const e = spawnEnemy('spawnling', u.lane, u.w); e.x = u.x + rand(-1.2, 1.2); e.z = u.z + rand(-1.2, 1.2); e.wp = u.wp; e.noCount = true; fxPillar(e.x, e.z, 0xa040ff, 0.6, 4, 0.4); }
};
