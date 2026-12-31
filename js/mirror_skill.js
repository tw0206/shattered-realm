'use strict';
// ================= 倒影放的是英雄本尊的招式 =================
// 原本倒影的招式是另外做的「預警圈＋光柱」，看不出是哪一位的招。這裡改成：倒影出招時，由一個看不見的「施法替身」（就是那位英雄本人，只是隱形）
// 站在倒影的位置把本尊的招式原封不動放出來，所以動作、範圍、特效都跟玩家用的一模一樣，只有三件事不同：
//   1. 打的是我方（英雄、召喚物、防禦塔）——出招期間 MIRROR_FX 旗標立起，isFoe() 的敵我判定會反過來（見 game.js）。
//   2. 特效全部染成暗紅色（mirTint）。
//   3. 出手前先照那一招實際的形狀畫出暗紅色預警（直線、扇形、落點圓），時間到才真的放。
// 傷害不照英雄的公式算（那是打怪用的數字），而是換算成「首領攻擊力的幾倍」：MIRROR_SK 裡每一招的 mul＝站著不動吃滿整招，大約等於首領攻擊力的幾倍。
// 這個檔案要在 mirror.js 之後載入。

// 每位倒影一小招、一大招。id＝本尊的招式；mul＝威力（首領攻擊力的倍數）；cd 冷卻、first 第一次出手前等幾秒、rng 目標在多遠以內才放、warn 預警秒數（沒寫＝小招 0.85、大招 1.3）
// 第一格寫 null＝那位英雄沒有適合的小招（例如焰的三個姿態），沿用 mirror.js 裡原本的那一招。
const MIRROR_SK = {
  knight: [{ id: 'k_charge', mul: 1.3, cd: 8, first: 4, rng: 12 }, { id: 'k_judge', mul: 2.2, cd: 17, first: 10, rng: 16 }],
  sword: [{ id: 's_wave', mul: 1.2, cd: 6, first: 3, rng: 13 }, { id: 's_ult', mul: 2.4, cd: 19, first: 11, rng: 10, warn: 1.0 }],
  mage: [{ id: 'm_star', mul: 1.3, cd: 6, first: 3, rng: 13 }, { id: 'm_meteor', mul: 3.0, cd: 19, first: 11, rng: 15 }],
  fox: [{ id: 'f_fire', mul: 1.2, cd: 7, first: 3, rng: 12 }, { id: 'f_ult', mul: 3.0, cd: 22, first: 11, rng: 9, warn: 1.0 }],
  berserk: [{ id: 'z_spin', mul: 2.0, cd: 9, first: 4, rng: 5, warn: 0.7 }, { id: 'z_rage', mul: 1, cd: 22, first: 12, rng: 8, warn: 0.6,
    on(u) { addBuff(u, { id: 'mir_rage', dur: 6, undying: true, dmgMul: 1.4, end(v) { if (v.alive) { healUnit(v, v.maxHp * 0.05, true); fxRing(v.x, v.z, 4, MIRROR_SKILL, 0.5); } } }); } }],   // 不滅狂怒：6 秒打不死、傷害 +40%，結束時回一點血
  ranger: [{ id: 'r_multi', mul: 1.2, cd: 6, first: 3, rng: 13 }, { id: 'r_snipe', mul: 2.2, cd: 17, first: 10, rng: 20, warn: 0.5 }],
  ninja: [{ id: 'n_stab', mul: 1.3, cd: 8, first: 4, rng: 12, warn: 0.6 }, { id: 'n_mark', mul: 2.0, cd: 18, first: 10, rng: 9, warn: 1.0 }],
  monk: [{ id: 'k_kick', mul: 1.2, cd: 7, first: 3, rng: 5.5, warn: 0.7 }, { id: 'k_palm', mul: 3.2, cd: 18, first: 10, rng: 8, warn: 1.0 }],
  necro: [{ id: 'c_link', mul: 1.0, cd: 9, first: 4, rng: 11 }, { id: 'c_harvest', mul: 2.0, cd: 18, first: 10, rng: 11, warn: 1.0 }],
  paladin: [{ id: 'p_hammer', mul: 1.3, cd: 8, first: 4, rng: 11, warn: 0.6 }, { id: 'p_shield', mul: 1, cd: 20, first: 12, rng: 10, warn: 0.5,
    on(u) { addBuff(u, { id: 'mir_holy', dur: 3, start(v) { v.invuln = true; }, end(v) { v.invuln = false; } }); } }],   // 聖盾術：3 秒無敵
  engineer: [{ id: 'e_mine', mul: 1.5, cd: 9, first: 4, rng: 9 }, { id: 'e_turret', mul: 1, cd: 20, first: 9, rng: 10, warn: 0.8 }],
  taoist: [{ id: 't_chain', mul: 1.2, cd: 7, first: 3, rng: 11, warn: 0.6 }, { id: 't_storm', mul: 1.1, cd: 20, first: 12, rng: 30, warn: 1.5, shape: { t: 'lock', r: 2.4 } }],
  ignis: [null, { id: 'i_ult', mul: 3.0, cd: 19, first: 11, rng: 11, warn: 1.0 }],
  duqu: [{ id: 'd_qi', mul: 1.4, cd: 10, first: 4, rng: 11, warn: 0.6 }, { id: 'd_ult', mul: 2.6, cd: 20, first: 11, rng: 12, warn: 0.8,
    on(u) { addBuff(u, { id: 'mir_swords', dur: 6, taken: 0.5 }); } }],   // 以人化劍：6 秒劍群環繞。7.02（#5）原本這 6 秒完全無敵又鎖不到（三成時間打不到，前期打不死），改成受到的傷害減半、照樣打得到
  ragnar: [{ id: 'rg_wave', mul: 1.3, cd: 7, first: 3, rng: 8 }, { id: 'rg_whale', mul: 2.4, cd: 19, first: 11, rng: 13, warn: 0.6 }],
  jiuyu: [{ id: 'jy_storm', mul: 1.4, cd: 7, first: 3, rng: 8 }, { id: 'jy_ripple', mul: 2.2, cd: 17, first: 10, rng: 12 }],
};
// 每一招「站著不動吃滿」的原始傷害量（替身固定 100 攻擊力、三圍 0），依招式等級 1～4。用 test/mirror_calib.js 量出來的，換招或改招之後要重量。
const MSK = { clones: [], probe: null, turretHit: 0.22, T: {
  k_charge: [105,150,195,240], k_judge: [300,450,600,600], s_wave: [120,170,220,270], s_ult: [1980,3840,6300,6300], m_star: [145,200,255,310],
  m_meteor: [900,1150,1400,1650], f_fire: [300,420,720,880], f_ult: [840,1200,1560,1560], z_spin: [690,830,970,1110], r_multi: [125,160,195,230],
  r_snipe: [900,1250,1600,1600], n_stab: [190,220,250,280], n_mark: [140,200,260,260], k_kick: [140,180,220,260], k_palm: [1275,1649,2023,2023],
  c_link: [70,100,130,160], c_harvest: [780,1080,1380,1380], p_hammer: [160,230,300,370], e_mine: [450,630,810,990], t_chain: [130,180,230,280],
  t_storm: [300,450,600,600], i_ult: [800,1150,1500,1500], d_qi: [2000,2600,3300,4000], d_ult: [3500,4800,6000,6000], rg_wave: [170,220,270,320],
  rg_whale: [800,1100,1400,1400], jy_storm: [140,200,250,300], jy_ripple: [172,218,263,309] } };

// ---------- 出招期間的旗標要跟著「之後才發生的事」走：替身自己的更新、掛在別人身上的狀態、飛行物 ----------
const _updateUnitMS = updateUnit;
updateUnit = function (u, dt) { if (!u.mirrorOf && !u.mirSide) return _updateUnitMS(u, dt); const o = MIRROR_FX; MIRROR_FX = true; try { return _updateUnitMS(u, dt); } finally { MIRROR_FX = o; } };
const mirWrap = fn => function () { const o = MIRROR_FX; MIRROR_FX = true; try { return fn.apply(this, arguments); } finally { MIRROR_FX = o; } };
const _addBuffMS = addBuff;
addBuff = function (u, b) { if (MIRROR_FX && b && !b.mirW) { b.mirW = true; for (const k of ['tick', 'start', 'end', 'onBlock', 'onEnemyDeath']) if (typeof b[k] === 'function') b[k] = mirWrap(b[k]); if (b.mesh) mirTint(b.mesh); } return _addBuffMS(u, b); };
const _spawnProjMS = spawnProj;
spawnProj = function (o) { if (MIRROR_FX && o) { if (o.onHit) o.onHit = mirWrap(o.onHit); if (o.onArrive) o.onArrive = mirWrap(o.onArrive); } return _spawnProjMS(o); };
const _aiHeroMS = aiHero;
aiHero = function (h, dt) { if (h.ghost) return; return _aiHeroMS(h, dt); };
if (typeof VOICE !== 'undefined') { const _vpMS = VOICE.play; VOICE.play = function () { if (MIRROR_FX) return false; return _vpMS.apply(this, arguments); }; }   // 替身出招不喊本尊的台詞（倒影有自己壓低音調的版本）

// ---------- 傷害換算：替身（或它叫出來的東西）打出的每一下，都改算在倒影頭上，數字換成首領攻擊力的倍數 ----------
const mirCaster = src => { const r = src && (src.__raw || src); return !r ? null : r.mirrorOf ? r : r.owner && r.owner.mirrorOf ? r.owner : null; };
const _damageMS = damage;
damage = function (src, tgt, amt, magic, noLink) {
  const c = mirCaster(src); if (!c) return _damageMS(src, tgt, amt, magic, noLink);
  const u = c.mirrorOf, r = src.__raw || src;
  if (MSK.probe) { if (tgt === MSK.probe.tgt) { MSK.probe.sum += amt; MSK.probe.n++; } return amt; }
  if (r !== c) amt = u.dmg * MSK.turretHit;   // 替身叫出來的東西（弩臺）：每一下固定是首領攻擊力的一小部分
  else amt *= c.mirK || 1;
  if (tgt.kind === 'hero') amt = Math.min(amt, tgt.maxHp * 0.6);   // 一下最多打掉六成血，不會被比例傷害的招式一招秒殺
  return _damageMS(u.alive ? u : null, tgt, amt, magic, noLink);
};
// 替身叫出來的東西站在敵方：會被我方打，打倒沒有金幣經驗，也不算進這一波的怪物數
const _makeSummonUnitMS = makeSummonUnit;
makeSummonUnit = function (h, o) { const u = _makeSummonUnitMS(h, o), r = h && (h.__raw || h);
  if (r && r.mirrorOf) { const b = r.mirrorOf; Object.assign(u, { team: 'enemy', mirSide: true, bounty: 0, xp: 0, noCount: true, w: b.w, lane: b.lane, life: Math.min(u.life || 30, 30) }); u.hp = u.maxHp = Math.max(u.maxHp, b.maxHp * 0.03); mirTint(u.mesh); }
  return u; };

// ---------- 染色：替身放出來的特效一律暗紅 ----------
// 一般的特效材質在 mirror.js 的 fxMat 就換掉了；這裡處理其他來源（發光貼圖、水花、劍光那些有貼圖的材質）：貼圖另外做一張紅色版，顏色換成暗紅，並改成不疊加發光。
const MIR_TEX = new Map();
function mirTex(t) {
  if (MIR_TEX.has(t)) return MIR_TEX.get(t); let r = t;
  try { const im = t.image; if (im && im.width && im.width <= 1024) { const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; const g = cv.getContext('2d'); g.drawImage(im, 0, 0);
    const d = g.getImageData(0, 0, cv.width, cv.height), a = d.data;
    for (let i = 0; i < a.length; i += 4) { const l = Math.max(a[i], a[i + 1], a[i + 2]); a[i] = l; a[i + 1] = l * 0.1; a[i + 2] = l * 0.13; a[i + 3] = a[i + 3] * Math.min(1, l / 150); }   // 亮度當成紅色，暗的地方變透明（原本是靠疊加發光讓黑色看不見）
    g.putImageData(d, 0, 0); r = new THREE.CanvasTexture(cv); r.wrapS = t.wrapS; r.wrapT = t.wrapT; r.repeat.copy(t.repeat); r.offset.copy(t.offset); r.center.copy(t.center); r.rotation = t.rotation; r.magFilter = t.magFilter; r.minFilter = t.minFilter; r.encoding = t.encoding; r.flipY = t.flipY; r.mirSrc = t; } }
  catch (e) { r = t; }   // 直接雙擊開檔時，從圖檔來的貼圖讀不到像素：就只換顏色
  MIR_TEX.set(t, r); return r;
}
function mirTint(obj) {
  if (!obj || !obj.traverse) return;
  obj.traverse(o => {
    if (o.isLight) { o.color.setHex(0xff2414); return; }
    let m = o.material; if (!m || Array.isArray(m) || !m.color || o.isSkinnedMesh || m.userData.mir) return;
    if (!m.userData.fx || m.userData.plain) { m = o.material = m.clone(); m.userData.fx = true; m.userData.plain = false; }   // 共用的材質（或我方也用過的同一份，例如巨鯨的皮）不能直接改，複製一份
    else m.userData.mirOrig = { color: m.color.getHex(), map: m.map, blending: m.blending, opacity: m.opacity, emissive: m.emissive ? m.emissive.getHex() : null };
    m.userData.mir = true; const c = m.color, lum = c.r * 0.3 + c.g * 0.59 + c.b * 0.11;
    if (m.map) { m.map = mirTex(m.map); const k = 0.16 + 0.34 * Math.min(1, lum * 1.4); c.setRGB(k, k * 0.5, k * 0.5); }
    else c.setHex(lum > 0.6 ? 0x7a0810 : lum > 0.25 ? 0x4a040a : 0x220206);
    if (m.emissive) m.emissive.setHex(0x1a0204);
    if (m.blending === THREE.AdditiveBlending) { m.blending = THREE.NormalBlending; m.opacity = Math.min(1, m.opacity * 1.4); }
    m.needsUpdate = true;
  });
}
// 最後一道保險：倒影出招期間，任何被掛到場景上的東西（飛行物上的星星、狐火的火苗、掛在別的特效底下的零件）都染一次
const _objAddMS = THREE.Object3D.prototype.add;
// 反過來也要顧：有倒影的對局裡，我方放出來的特效先做記號（plain）；如果拿到的是被倒影染紅過的同一份材質，就還原
const mirPlain = obj => { obj.traverse(o => { const m = o.material; if (!m || Array.isArray(m) || !m.userData) return; m.userData.plain = true;
  const g = m.userData.mirOrig; if (m.userData.mir && g) { m.color.setHex(g.color); m.map = g.map; m.blending = g.blending; m.opacity = g.opacity; if (m.emissive && g.emissive !== null) m.emissive.setHex(g.emissive); m.userData.mir = false; m.userData.mirOrig = null; m.needsUpdate = true; } }); };
THREE.Object3D.prototype.add = function (o) { if (o && o.isObject3D && arguments.length === 1) { try { if (MIRROR_FX) mirTint(o); else if (o.userData && o.userData.fxRoot !== false && typeof G !== 'undefined' && G.diff && (G.diff.mirror || G.mutWave) && !o.isSkinnedMesh && !o.isBone) mirPlain(o); } catch (e) {} } return _objAddMS.apply(this, arguments); };
// 巨鯨的模型只建一次、之後都用複製的：第一次如果剛好是倒影在放，原型不能被染紅（不然之後我方的巨鯨也是紅的）
if (typeof rgWhaleModel === 'function') { const _rgWhaleModelMS = rgWhaleModel; rgWhaleModel = function () { const f = MIRROR_FX; MIRROR_FX = false; try { return _rgWhaleModelMS(); } finally { MIRROR_FX = f; } }; }
const _addFxMS = addFx;
addFx = function (obj, dur, update, onEnd) {
  if (!MIRROR_FX) return _addFxMS(obj, dur, update, onEnd);
  mirTint(obj); let n = obj.children ? obj.children.length : 0;
  return _addFxMS(obj, dur, update && function () { const r = update.apply(this, arguments); if (obj.children && obj.children.length !== n) { n = obj.children.length; mirTint(obj); } return r; }, onEnd);   // 特效中途長出新零件（拖尾、碎片）時再染一次
};

// ---------- 施法替身 ----------
const mirLv = u => clamp(1 + Math.floor(((u.w || 1) - 1) / 8), 1, 4);   // 招式等級跟著波數走：第 9 波起 2 級、17 波起 3 級、25 波起 4 級
function mirClone(u, e, i) {
  const list = u.mirC || (u.mirC = []); if (list[i] && list[i].alive) return list[i];
  const _hm = heroModel, _fx = MIRROR_FX; let c; heroModel = k => mirrorModel(k).char; MIRROR_FX = false;   // 建替身的模型時先放下旗標，不然模型零件也會被染紅
  try { c = makeHero(u.mirror, false, 1); } finally { heroModel = _hm; MIRROR_FX = _fx; }
  const gi = G.heroes.indexOf(c); if (gi >= 0) G.heroes.splice(gi, 1);
  removeBar(c); for (const o of c.mesh.children) o.visible = false;   // 替身本人看不見；之後掛到它身上的特效（火環、飛劍）看得見
  const slot = c.def.skills.indexOf(e.id), sk = SK[e.id];
  Object.assign(c, { mirrorOf: u, ghost: true, atkCd: 9, mirSlot: slot, radius: 0.01, x: u.x, z: u.z, invuln: true, untarget: true, speed: 0, atkRange: 0, order: { type: 'hold' }, aiT: 1e9 });
  c.skillLv = [0, 0, 0, 0]; c.mirL = Math.min(mirLv(u), sk.max || 4); c.skillLv[slot] = c.mirL; recalc(c);
  c.attr = { str: 0, agi: 0, int: 0 }; c.dmg = 100; c.amp = 0; c.cdr = 0; c.hpReg = 0; c.maxMp = c.mp = 1e6; c.maxHp = c.hp = 1e6; c.speed = 0; c.atkRange = 0;
  c.mesh.position.set(c.x, 0, c.z); c.anchor = { x: c.x, z: c.z }; c._sx = c.x; c._sz = c.z;
  list[i] = c; MSK.clones.push(c); return c;
}
function mirDrop(c) { if (c.mirGone) return; c.mirGone = true; c.alive = false; if (c.swords && typeof swordsClear === 'function') swordsClear(c); for (const b of c.buffs.slice()) { try { endBuff(c, b); } catch (er) {} } c.buffs.length = 0;
  if (c.action && c.action.cancel) { try { c.action.cancel(); } catch (er) {} } c.action = null; scene.remove(c.mesh); removeBar(c); if (c.char && c.char.free) c.char.free(); }
const mirClip = (c, u, clip) => { if (!clip || !u.char) return null; const A = c.char.A; for (const k in A) if (A[k] === clip) return Array.isArray(u.char.A[k]) ? null : u.char.A[k] || null; return null; };
// 真正出手：替身移到倒影腳下，把招放出來
function mirFire(u, e, i, x, z, ang) {
  const o = MIRROR_FX; MIRROR_FX = true;
  try { const c = mirClone(u, e, i); if (!c || c.mirSlot < 0) return;
    if (c.action) { if (c.action.cancel) c.action.cancel(); c.action = null; } c.channel = null; c.stunT = 0;
    c.x = c._sx = u.x; c.z = c._sz = u.z; c.mesh.position.set(u.x, 0, u.z); c.face = c.faceT = ang; c.cds = [0, 0, 0, 0, 0]; c.mp = 1e6; c.invuln = c.untarget = true; c.mirSwT = G.t + 0.6;
    const T = (MSK.T[e.id] || [])[c.mirL - 1] || 300; c.mirK = u.dmg * e.mul / T;
    const r = tryCast(c, c.mirSlot, x, z); if (r) { c.mirFail = r; return r; }
    const a = mirClip(c, u, c.reqAnim); if (a) { u.reqAnim = a; u.reqSpeed = c.reqSpeed; }
    if (e.on) e.on(u, c);
  } catch (er) { console.error('mirFire', e.id, er); } finally { MIRROR_FX = o; }
}
// 每一格：替身跟著倒影走；替身自己衝刺、閃現的時候反過來，倒影跟著替身動（這樣倒影放盾擊衝鋒就真的會衝出去）
function mirTick() {
  for (let n = MSK.clones.length - 1; n >= 0; n--) { const c = MSK.clones[n], u = c.mirrorOf;
    if (!c.alive || (G.state !== 'play' && G.state !== 'demo')) { mirDrop(c); MSK.clones.splice(n, 1); continue; }
    if (!u.alive) { if (!c.dieT) c.dieT = G.t + 8; if (G.t > c.dieT) { mirDrop(c); MSK.clones.splice(n, 1); } continue; }   // 倒影倒下後，還在場上的招式讓它演完
    const busy = !!(c.action || c.channel), moved = busy || Math.hypot(c.x - c._sx, c.z - c._sz) > 0.05;
    if (moved) { u.x = c.x; u.z = c.z; u.faceT = c.faceT; if (busy) u.face = c.face; u.mesh.position.y = c.mesh.position.y; c.mirLift = true; u.mirPin = null; if (busy) { u.moving = false; u.atkCd = Math.max(u.atkCd, 0.3); } }
    else { c.x = u.x; c.z = u.z; c.face = c.faceT = u.face; c.anchor = { x: c.x, z: c.z }; if (c.mirLift) { c.mirLift = false; u.mesh.position.y = 0; c.mesh.position.y = 0; } }
    const la = busy ? mirClip(c, u, c.loopAnim) : null; if (la || c.mirLoop) { u.loopAnim = la; c.mirLoop = !!la; }
    if (c.char && c.char.model) c.char.model.visible = false; c._sx = c.x; c._sz = c.z; c.invuln = c.untarget = true; c.target = null; c.atkCd = 9; c.moving = false; c.mp = 1e6; c.hp = c.maxHp; c.stunT = 0; if (!busy) c.order = { type: 'hold' }; }
  // 預警期間倒影站定、面向出招方向
  for (const u of units) if (u.mirPin) { const P = u.mirPin; if (!u.alive || G.t >= P.t) u.mirPin = null; else { u.x = P.x; u.z = P.z; u.faceT = P.a; u.moving = false; u.atkCd = Math.max(u.atkCd, 0.25); } }
  // 有些招會把敵人拉過去、推開：防禦塔不能被搬走
  if (MSK.clones.length) for (const t of towers) { if (t.mirX === undefined) { t.mirX = t.x; t.mirZ = t.z; } else { t.x = t.mirX; t.z = t.mirZ; } }
}
const _updateMS = update;
update = function (dt) { _updateMS(dt);
  if (MSK.clones.length && typeof swordsUpdate === 'function') { const o = MIRROR_FX; MIRROR_FX = true; try { for (const c of MSK.clones) if (c.alive && c.key === 'duqu') { if (G.t < (c.mirSwT || 0) || c.buffs.some(b => b.id === 'duqu_r') || (c.swords || []).some(s => s.type !== 'base')) swordsUpdate(c, dt); else if (c.swords && c.swords.length) swordsClear(c); } } finally { MIRROR_FX = o; } }   // 獨缺敗的飛劍是另外更新的（只跑隊伍裡的英雄），替身的要自己帶
  if (MSK.clones.length || G.diff && (G.diff.mirror || G.mutWave)) mirTick(); };
const _resetWorldMS = resetWorld;
resetWorld = function () { MSK.clones.length = 0; return _resetWorldMS.apply(this, arguments); };

// ---------- 預警：照那一招實際的形狀畫 ----------
function mirShape(e, c) {
  const sk = SK[e.id], sp = typeof SK_IND !== 'undefined' && SK_IND[e.id], V = (v, d) => (typeof v === 'function' ? v(c, c.mirL) : v) || d || 0;
  if (e.shape) return e.shape;
  if (sp) return sp.t === 'line' ? { t: 'line', len: V(sp.len), w: V(sp.w), to: sp.to } : sp.t === 'cone' ? { t: 'cone', len: V(sp.len), half: V(sp.deg) * Math.PI / 180 } : sp.t === 'self' ? { t: 'self', r: Math.max(V(sp.r), V(sp.outer)) } : { t: 'circle', r: Math.max(V(sp.r, sk.aoe), V(sp.outer)) };
  if (sk.target === 'point') return { t: 'circle', r: sk.aoe || 3 };
  return { t: 'auto', r: Math.min(sk.aoe || 6, 13) };   // 自動鎖定的招（狐火、背刺、天雷劫）：沒有可以躲的落點，只在倒影腳下亮一圈提醒
}
function mirEntry(e, i) {
  const sk = SK[e.id]; if (!sk) return null;
  return { cd: e.cd, first: e.first, need: u => MB.tgt(u, e.rng), cast(u) {
    const t = MB.tgt(u, e.rng); if (!t) return; const c = mirClone(u, e, i), sp = mirShape(e, c), dur = e.warn || (i ? 1.3 : 0.85), col = MIRROR_SKILL;
    const ang = MB.ang(u, t), d = Math.min(dist(u, t), (sk.range || 99) * 0.95), x = u.x + Math.sin(ang) * d, z = u.z + Math.cos(ang) * d, ux = u.x, uz = u.z;
    if (i) { B.say(u, sk.name, '#ff4030'); if (u.mid) mirrorVoice(u.mirror, 'qwer'[c.mirSlot] || 'r'); fxRing(ux, uz, 5, col, 0.6); fxPillar(ux, uz, col, 1.6, 10, 0.6); } else B.say(u, sk.name, '#ff6a5a');
    u.mirPin = { x: ux, z: uz, a: ang, t: G.t + dur }; u.faceT = ang;
    const go = () => { if (u.alive) mirFire(u, e, i, x, z, ang); };
    if (sp.t === 'line') MB.line(u, ux, uz, ang, sp.to ? Math.min(sp.len, d + 1.5) : sp.len, sp.w, dur, col, go);
    else if (sp.t === 'cone') MB.cone(u, ang, sp.len, sp.half, dur, col, go);
    else if (sp.t === 'circle') B.warn(x, z, sp.r, dur, col, go);
    else if (sp.t === 'self') B.warn(ux, uz, sp.r, dur, col, go);
    // lock＝鎖定（玄霄的天雷劫）：每位英雄腳下先畫一個預警圈，時間到還站在圈裡才會被劈（以前是全地圖直接劈、躲不掉）
    else if (sp.t === 'lock') { for (const h of G.heroes) { if (!h.alive || dist(h, u) > e.rng) continue; const hx = h.x, hz = h.z, rr = sp.r + (h.radius || 0.5) * 0.5;
      B.warn(hx, hz, sp.r, dur, col, () => { if (!u.alive) return; fxBeam(V3(hx + rand(-1, 1), 26, hz + rand(-1, 1)), V3(hx, 0.5, hz), col, 0.35, 0.16); fxRing(hx, hz, sp.r, col, 0.35); sfx('zap');
        if (h.alive && dist2(h.x, h.z, hx, hz) < rr * rr) { damage(u, h, Math.min(u.dmg * e.mul, h.maxHp * 0.6), true); stun(h, 0.6); } }); } G.shake = Math.max(G.shake, 0.3); }
    else { fxRing(ux, uz, sp.r, col, dur, 0.2, 0.9); fxRing(ux, uz, 3, col, dur, 0.2, 1); B.later(dur, go); }
  } };
}
const _bossAbilityMS = bossAbility;
bossAbility = function (u, dt) {
  if (u.mirror && !u.kit && MIRROR_SK[u.mirror]) { const old = (typeof MIRROR_KITS !== 'undefined' && MIRROR_KITS[u.mirror]) || [];
    const k = MIRROR_SK[u.mirror].map((e, i) => (e && mirEntry(e, i)) || old[i]).filter(Boolean); if (k.length) { u.kit = k.map(a => ({ a, t: a.first })); u.gcd = 2.5; } }
  if (u.mirPin || (u.mirC && u.mirC.some(c => c && c.alive && (c.action || c.channel)))) return;   // 正在預警或正在放招：先不排下一招
  return _bossAbilityMS(u, dt);
};
