'use strict';
// ================= 第 24 位英雄：寒劍仙子·梅巧兒（改版《天興四俠》）=================
// 設計稿：下一版_天興四俠_設計稿.md 第二節。這支在 hero23.js 之後載入。
// 核心：遠程飛劍。E 切換兩種姿態——寒鋒（射程遠、每劍疊凍傷，凍住時炸冰爆）／游龍（跑得快、普攻變兩柄會追蹤又會穿透的飛劍）。
// 凍傷用的是遊戲共用的那套（js/frost.js，寒月也在用），兩人一起上場會互相幫忙把怪凍住。
// R 萬劍天興：劍陣裡一直落飛劍；她站在陣裡時技能冷卻加快、而且隱形（怪不會鎖定她，普攻會現形 1 秒）。

// ---------- 資料 ----------
HEROES.meiqiaoer = { name: TR('寒劍仙子·梅巧兒'), short: TR('巧'), realm: TR('蒼玄'), role: TR('劍仙・遠程'), color: '#6fd6e8',
  desc: TR('天興門裡劍法領悟最高的弟子，巾幗不讓鬚眉，劍路變化多端。御使冰晶飛劍，E 在兩種姿態間切換：寒鋒一劍一劍把怪凍住，游龍的飛劍會自己追著怪跑。'),
  base: { hp: 540, mp: 300, dmg: 32, armor: 1.5, atkInt: 1.2, range: 7.5, speed: 5.4, hpReg: 1.5, mpReg: 1.2 }, grow: { hp: 58, mp: 26, dmg: 4.1, armor: 0.35 }, proj: 0x9fefff, projShape: 'mqsword',
  skills: ['mq_strike', 'mq_flip', 'mq_shift', 'mq_array'], build: ['blade', 'gloves', 'boots', 'stormblades', 'gem', 'flameblade', 'godslayer', 'bulwark', 'book_blink'] };
Object.assign(HERO_ATTR, { meiqiaoer: { pri: 'agi', str: [17, 1.8], agi: [25, 2.9], int: [18, 1.8] } });
HEROES.meiqiaoer.attr = HERO_ATTR.meiqiaoer; HEROES.meiqiaoer.pri = 'agi'; HERO_KEYS.push('meiqiaoer');

// 要調整強度改這裡
const MQ = {
  qLen: 12, qW: 1.4, q: L => 90 + 70 * L, qMul: 0.7, qSlow: 0.2, qSlowT: 2, qOrbN: 6, qAwOrbN: 10, qOrbT: 8, qOrbGap: 0.5, qOrbR: 11, qOrbMul: 0.45,   // Q 擊：長、寬、傷害（＋70% 攻擊力）、緩速；碎成幾柄、環繞幾秒、幾秒射一柄、射多遠、每柄攻擊力幾成
  wBack: 5, wT: 3, wAwT: 5, wFreeze: 1.5, wTaunt: 8, wTouch: 0.9, wShots: 3, wAwShots: 5, wAwBoomR: 3,   // W 化：翻多遠、分身幾秒、凍幾秒、吸引範圍、碰到的距離、幾連射；覺醒
  eCd: 2, eRange: L => 1 + 0.5 * L, eMs: L => 0.05 + 0.05 * L, eBurstR: 2.5, eBurst: L => 80 + 50 * L, eBurstMul: 0.8, eDragonMul: 0.75, ePierce: 2, eDragonR: 6, eAwN: 8, eAwMul: 0.5, eAwGap: 4,   // E 變
  rRange: 6.5, rR: 9, rT: 6, rAwT: 8, rRate: 12, r: L => 50 + 35 * L, rMul: 0.35, rCdr: 0.5, rMs: 0.2, rReveal: 1, rAwBoom: L => 150 + 100 * L,   // R 萬劍天興；覺醒收劍爆炸
  sigCrit: 0.3, sigFreeze: 2,                                                                                // 專屬武器：打凍傷／緩速的怪暴擊率、鳳凰凍幾秒
};
// 長髮的設定（looks2.js 的 LOOK_HAIR 格式）。顏色：底模頭髮是貼圖染的（貼圖上約 94,52,30 的暖褐色），材質色碼要換成線性的值（0x1d0903）才會一樣
// hv＝頭的碰撞橢圓，貼著底模頭髮的大小設，頭髮才不會被推離頭；back、bodyR＝頭髮離背、離身體中心多遠（她的腰帶比較寬）
const MQ_HAIR_D = [[0, 0.5, -0.44, 1.2, 0.28, 0.12, 0.12, 0.05], [-0.18, 0.42, -0.42, 0.95, 0.14, 0.05, 0.09, 0.04], [0.18, 0.42, -0.42, 0.95, 0.14, 0.05, 0.09, 0.04]]
  .map(([x, y, z, len, w0, w1, t0, t1]) => ({ col: 0x1d0903, mat: { roughness: 0.75 }, at: [x, y, z], len, w0, w1, t0, t1, arc: 0.04, hv: [0.45, -0.02, 0.5, 0.55, 0.5], back: 0.36, bodyR: 0.48 }));
const isMq = u => !!u && u.kind === 'hero' && u.key === 'meiqiaoer';
const MQ_ICE = 0x8fe8ff, MQ_CORE = 0xe8fbff, MQ_DEEP = 0x2aa8d8, MQ_HAIR = 0x1d0903;
const MQ_SK = ['mq_strike', 'mq_flip', 'mq_shift', 'mq_array'];

// ---------- 共用：冰晶飛劍的樣子（劍尖朝 +z）----------
// 劍的零件（劍身沿著 +Y，握柄在原點附近）：手上那把和所有飛出去的飛劍都用這一套，外型才一致
function mqBladeParts() { const blue = M(0x7ccfee, 0x0a2a3a, { roughness: 0.6 }), silver = M(0xe4ecf4, 0x303840, { metalness: 0.85, roughness: 0.2 }), gem = M(0x5ae0ff, 0x1a90c0, { metalness: 0.3, roughness: 0.1 }),
    ice = M(0x8fe8ff, 0x2a9ad0, { roughness: 0.15 }), blade = M(0x6fdcff, 0x2aa8e0, { roughness: 0.1, metalness: 0.2, transparent: true, opacity: 0.85 }), sw = new THREE.Group();
  sw.add(mk(GEO.cyl8, blue, 0, -0.12, 0, 0.03, 0.36, 0.03), mk(GEO.sphLow, silver, 0, -0.32, 0, 0.045, 0.045, 0.045), mk(GEO.octa, silver, 0, 0.1, 0, 0.17, 0.06, 0.05), mk(GEO.octa, gem, 0, 0.1, 0.04, 0.045, 0.055, 0.03),
    mk(GEO.box, blade, 0, 0.82, 0, 0.07, 1.4, 0.02), mk(GEO.cone6, blade, 0, 1.61, 0, 0.035, 0.18, 0.01), mk(GEO.box, ice, 0, 0.82, 0.011, 0.016, 1.38, 0.004));
  sw.traverse(o => { o.castShadow = false; }); return sw; }
// 飛出去的飛劍：跟手上那把一模一樣，只是轉成劍尖朝 +z、縮放到 len 長；外面一層淡淡的冰藍光暈，遠遠也看得到
function mqSword(len) { const g = new THREE.Group(), b = mqBladeParts(), k = len / 2.05; b.rotation.x = Math.PI / 2; b.position.z = 0.37 * k; b.scale.setScalar(k); g.add(b);
  const glow = new THREE.Sprite(glowMat(MQ_ICE, 0.35)); glow.scale.set(len * 0.7, len * 0.7, 1); glow.position.z = len * 0.5; g.add(glow);
  return g; }
SHAPES.mqsword = () => { const g = mqSword(1.1); g.position.z = -0.55; const w = new THREE.Group(); w.add(g); return w; };

// 凍住（不經過凍傷點數，直接凍）：W 的分身、專屬武器的鳳凰用；首領只凍 4 成時間
function mqFreeze(u, t) {
  if (!u || !u.alive || u.team !== 'enemy' || u.invuln || u.kind === 'tower' || u.kind === 'core') return false;
  const tt = u.boss ? t * 0.4 : t; u.frozenT = Math.max(u.frozenT || 0, tt); u.frostN = 0; u.frostT = G.t; FROST.list.add(u);
  stun(u, u.boss ? tt / 0.4 : u.elite ? tt / 0.65 : tt); addBuff(u, { id: 'frozen', dur: tt, noAttack: true }); frostSlow(u);
  if (u.action) { if (u.action.cancel) u.action.cancel(); u.action = null; } u.swingT = 0;
  if (u.onScreen !== false && FX.length < 220) fxBurst(u.x, (u.height || 2) * 0.6, u.z, MQ_CORE, 8, 4, 0.16, 0.4);
  return true; }
// 一柄飛劍從 (x0,y0,z0) 飛向某個敵人，打到就呼叫 onHit
function mqFly(x0, y0, z0, t, speed, onHit) { const g = mqSword(0.9); g.position.set(x0, y0, z0); let done = false;
  addFx(g, 3, (f, k, dt) => { if (done) return; if (!t.alive) { done = true; g.visible = false; f.t = f.dur; return; }
    const tx = t.x, ty = (t.height || 2) * 0.55, tz = t.z, dx = tx - g.position.x, dy = ty - g.position.y, dz = tz - g.position.z, d = Math.hypot(dx, dy, dz), s = speed * (dt || 0.016);
    if (d <= s + 0.3) { done = true; g.visible = false; f.t = f.dur; onHit(t); return; }
    g.position.x += dx / d * s; g.position.y += dy / d * s; g.position.z += dz / d * s; g.lookAt(tx, ty, tz); }); }

// ---------- Q 玄穹訣・擊：冰晶巨劍直線穿透，最遠處碎成小飛劍繞身 ----------
function mqStrike(hp, L, x, z) { const h = RAW(hp), aw = rgAw(h, 'mq_strike'), a = dirTo(h, x, z, MQ.qLen, true), x0 = h.x, z0 = h.z, hit = new Set();
  h.face = h.faceT = a.ang;
  const g = new THREE.Group(), sw = mqSword(3.2); g.add(sw); g.position.set(x0, 1.2, z0); g.rotation.y = a.ang;
  const glow = new THREE.Mesh(PLANE_GEO, fxMat(MQ_ICE, 0.5, GLOW_TEX)); glow.scale.set(2.2, 4.5, 1); glow.rotation.x = -Math.PI / 2; glow.position.set(0, -0.3, 1.6); g.add(glow);
  const spd = 34; let sp = 0;
  addFx(g, MQ.qLen / spd, (f, k, dt) => { const d = MQ.qLen * k, cx = x0 + a.nx * d, cz = z0 + a.nz * d; g.position.set(cx, 1.2, cz);
    sp -= dt || 0.016; if (sp <= 0 && FX.length < 210) { sp = 0.04; fxBurst(cx, 1.1, cz, MQ_CORE, 2, 2, 0.1, 0.3); }
    for (const e of enemiesInRadius(cx, cz, MQ.qW)) if (!hit.has(e)) { hit.add(e);
      damage(hp, e, MQ.q(L) + MQ.qMul * getDmg(h), true); addBuff(e, { id: 'mqSlow', dur: MQ.qSlowT, ms: -MQ.qSlow }); frost(e, aw ? 2 : 1, h);
      if (FX.length < 215) fxBurst(e.x, 1.1, e.z, MQ_ICE, 5, 4, 0.12, 0.3); } },
    () => { const ex = x0 + a.nx * MQ.qLen, ez = z0 + a.nz * MQ.qLen; fxBurst(ex, 1.2, ez, MQ_CORE, 14, 6, 0.16, 0.45); fxRing(ex, ez, 1.6, MQ_ICE, 0.35); sfx('mq_shatter');
      if (G.heroes.includes(h) && h.alive) mqOrbAdd(h, hp, aw ? MQ.qAwOrbN : MQ.qOrbN, ex, ez); });
  sfx('mq_strike'); }
// 環繞的小飛劍：從碎裂的地方飛回她身邊，繞著她轉；每 0.5 秒射出一柄
function mqOrbAdd(h, hp, n, fx, fz) { if (!h.mqOrb) h.mqOrb = []; h.mqOrbSrc = hp; h.mqOrbT = MQ.qOrbT; h.mqOrbCd = Math.min(h.mqOrbCd || 0.3, 0.3);
  for (let i = 0; i < n; i++) { if (h.mqOrb.length >= 12) break; const m = mqSword(1.0); m.position.set(fx, 1.2, fz); scene.add(m); h.mqOrb.push({ m, a: rand(0, 6.283), back: 0 }); } }
function mqOrbClear(h) { if (!h.mqOrb) return; for (const o of h.mqOrb) { scene.remove(o.m); disposeObj(o.m); } h.mqOrb.length = 0; }
function mqOrbUpdate(h, dt) { const L = h.mqOrb; if (!L || !L.length) return;
  if (!h.alive || (h.mqOrbT -= dt) <= 0) { for (const o of L) if (FX.length < 215) fxBurst(o.m.position.x, 1.2, o.m.position.z, MQ_CORE, 3, 3, 0.1, 0.3); mqOrbClear(h); return; }
  if ((h.mqOrbCd -= dt) > 0) return; const t = nearestEnemy(h.x, h.z, MQ.qOrbR, true); if (!t) return;
  h.mqOrbCd = MQ.qOrbGap; const o = L.shift(), p = o.m.position, src = h.mqOrbSrc || h; scene.remove(o.m); disposeObj(o.m);
  mqFly(p.x, p.y, p.z, t, 28, e => { damage(src, e, MQ.qOrbMul * getDmg(h), true); frost(e, 1, h); if (FX.length < 215) fxBurst(e.x, 1.1, e.z, MQ_ICE, 4, 3, 0.1, 0.25); });
  sfx('mq_fly'); }
function mqOrbSync(h, dt) { const L = h.mqOrb; if (!L || !L.length) return; const n = L.length;
  L.forEach((o, i) => { o.a += dt * 2.4; const an = o.a * 0 + G.t * 2.4 + i / n * 6.283, r = 1.25, tx = h.x + Math.cos(an) * r, tz = h.z + Math.sin(an) * r, ty = 1.4 + Math.sin(G.t * 3 + i) * 0.12, p = o.m.position;
    const k = Math.min(1, dt * 8); p.x += (tx - p.x) * k; p.y += (ty - p.y) * k; p.z += (tz - p.z) * k;
    o.m.rotation.set(0, -an, 0); }); }   // 劍尖順著繞圈的方向

// ---------- W 玄穹訣・化：翻騰位移，原地留下冰霜分身；下一發普攻三連射 ----------
const MQ_CLONES = [];
function mqFlip(hp, L, x, z) { const h = RAW(hp), aw = rgAw(h, 'mq_flip'), a = dirTo(h, x, z, MQ.wBack), x0 = h.x, z0 = h.z;
  const x1 = clamp(x0 + a.nx * a.d, -MAP + 2, MAP - 2), z1 = clamp(z0 + a.nz * a.d, -MAP + 2, MAP - 2);
  mqClone(h, x0, z0, aw, L);
  for (let i = 1; i <= 4; i++) { const k = i / 5; fxBurst(x0 + (x1 - x0) * k, 1 + Math.sin(k * Math.PI) * 1.2, z0 + (z1 - z0) * k, MQ_CORE, 3, 2, 0.1, 0.3); }
  h.x = x1; h.z = z1; if (h.mesh) h.mesh.position.set(x1, 0, z1); h.order = null; h.target = null; h.face = h.faceT = Math.atan2(x0 - x1, z0 - z1);
  h.mqFlipT = 0.35; h.mqShots = aw ? MQ.wAwShots : MQ.wShots; h.mqShotMul = MQ.wShotMul(L);
  sfx('mq_flip'); }
// 分身：用她自己的模型做一個半透明的冰藍色身影；吸引附近的怪，碰到的怪凍住（同一個分身每隻只凍一次）
// 7.03：分身持續、凍住時間、翻騰後連射每柄的傷害跟著技能等級成長
Object.assign(MQ, { wUpT: L => 0.5 * (Math.max(1, L || 1) - 1), wFrzL: L => MQ.wFreeze + 0.2 * (Math.max(1, L || 1) - 1), wShotMul: L => 1 + 0.1 * (Math.max(1, L || 1) - 1) });
function mqClone(h, x, z, aw, L) { const c = heroModel('meiqiaoer');
  c.root.traverse(o => { if (!o.isMesh) return; const m = o.material.clone(); m.transparent = true; m.opacity = 0.55; m.depthWrite = false; if (m.color) m.color.lerp(new THREE.Color(MQ_ICE), 0.65); if (m.emissive) m.emissive.setHex(0x1a5a7a); o.material = m; });
  c.root.rotation.y = h.face;
  const u = makeUnit({ kind: 'summon', team: 'ally', owner: h, name: TR('冰霜分身'), mesh: c.root, anim: (u, dt) => { if (c.mixer) c.mixer.update(dt); }, x, z, face: h.face, faceT: h.face,
    hp: 99999, maxHp: 99999, invuln: true, turret: true, atkRange: 0, dmg: 0, speed: 0, radius: 0.7, height: 2.2, life: (aw ? MQ.wAwT : MQ.wT) + MQ.wUpT(L), mqClone: { got: new Set(), aw, tick: 0, frz: MQ.wFrzL(L) } });
  fxPillar(x, z, MQ_ICE, 0.9, 4, 0.5); fxRing(x, z, 1.4, MQ_ICE, 0.4); fxRing(x, z, MQ.wTaunt, MQ_ICE, 0.7); MQ_CLONES.push(u); return u; }
function mqCloneUpdate(dt) { for (let i = MQ_CLONES.length - 1; i >= 0; i--) { const u = MQ_CLONES[i], q = u.mqClone;
  if (!u.alive) { MQ_CLONES.splice(i, 1); continue; }
  // 覺醒：分身快消失時炸開，把附近的怪凍住
  if (q.aw && !q.boom && u.life <= dt * 1.5) { q.boom = true; for (const e of enemiesInRadius(u.x, u.z, MQ.wAwBoomR)) mqFreeze(e, q.frz || MQ.wFreeze); fxBurst(u.x, 1.2, u.z, MQ_CORE, 18, 7, 0.2, 0.5); fxRing(u.x, u.z, MQ.wAwBoomR, MQ_ICE, 0.5); sfx('mq_shatter'); }
  if ((q.tick -= dt) <= 0) { q.tick = 0.4; for (const e of enemiesInRadius(u.x, u.z, MQ.wTaunt)) if (!e.boss) { if (e.tauntBy !== u && FX.length < 210) fxBeam(V3(u.x, 1.4, u.z), V3(e.x, 1.2, e.z), MQ_ICE, 0.25, 0.05); e.tauntBy = u; e.tauntT = 0.6; e.target = u; } }
  // 吸引的範圍：每秒從分身往外擴一圈冰藍的波紋，看得出怪是被這裡吸過來的
  if ((q.ring = (q.ring || 0) - dt) <= 0) { q.ring = 1; fxRing(u.x, u.z, MQ.wTaunt, MQ_ICE, 0.6); }
  for (const e of enemiesInRadius(u.x, u.z, u.radius + MQ.wTouch)) if (!q.got.has(e)) { q.got.add(e); mqFreeze(e, q.frz || MQ.wFreeze); } } }

// ---------- E 玄穹訣・變：兩種飛劍姿態 ----------
// 7.03 改版（方案 A）：
// 劍意：剛切換後 MQ.eSwT 秒內，新姿態加強（寒鋒：冰爆範圍 ×MQ.eSwBurst；游龍：飛劍穿透不限隻數）
// 覺醒「陰陽劍匣」：切換後舊姿態留在劍匣裡 MQ.eAwKeep 秒，這段時間兩種姿態同時生效
// 升級：3 級起寒鋒每下疊 2 點凍傷、游龍每次射 3 柄
Object.assign(MQ, { eSwT: 4, eSwBurst: 1.5, eAwKeep: 6, eUpLv: 3 });
const mqBoth = h => !!h && h.mqKeep > G.t;
const mqHas = (h, st) => !!h && (h.mqStance === st || mqBoth(h));
const mqIntent = (h, st) => !!h && h.mqStance === st && G.t - (h.mqSwT === undefined ? -99 : h.mqSwT) < MQ.eSwT;
function mqShift(hp, L) { const h = RAW(hp), aw = rgAw(h, 'mq_shift');
  h.mqStance = h.mqStance === 'dragon' ? 'frost' : 'dragon'; h.mqSwT = G.t;
  const col = h.mqStance === 'dragon' ? 0x7affd8 : MQ_ICE; fxRing(h.x, h.z, 1.8, col, 0.4); fxBurst(h.x, 1.2, h.z, col, 10, 5, 0.14, 0.4);
  if (h.isPlayer) ft(h.x, h.height + 1, h.z, h.mqStance === 'dragon' ? TR('游龍姿態') : TR('寒鋒姿態'), h.mqStance === 'dragon' ? '#7affd8' : '#9fefff', 17);
  // 覺醒：舊姿態留在劍匣裡，兩種姿態一起生效；身邊冒出冰藍＋青綠兩色的劍光提示
  if (aw) { h.mqKeep = G.t + MQ.eAwKeep; fxRing(h.x, h.z, 2.6, 0x7affd8, 0.5); fxRing(h.x, h.z, 2.2, MQ_ICE, 0.5); fxPillar(h.x, h.z, 0x7affd8, 0.8, 4, 0.45);
    if (h.isPlayer) ft(h.x, h.height + 1.5, h.z, TR('陰陽劍匣・雙姿態'), '#c8fff0', 15); }
  sfx('mq_shift'); }
const mqELv = h => (h.skillLv && h.skillLv[2]) || 0;
// 游龍姿態的普攻：一柄會追蹤、穿透 2 隻的飛劍（每打中一隻就轉去找最近、還沒打過的那隻）
function mqHoming(u, t, ang) { const g = mqSword(0.9), hit = new Set(); let cur = t, left = mqIntent(u, 'dragon') ? 99 : MQ.ePierce, off = ang;
  g.position.set(u.x + Math.sin(u.face + off) * 0.6, 1.5, u.z + Math.cos(u.face + off) * 0.6); let wob = 0.25;
  addFx(g, 4, (f, k, dt) => { dt = dt || 0.016; if (!cur || !cur.alive) { cur = mqNext(g.position, hit); if (!cur) { g.visible = false; f.t = f.dur; return; } }
    const tx = cur.x, ty = (cur.height || 2) * 0.55, tz = cur.z, p = g.position, dx = tx - p.x, dy = ty - p.y, dz = tz - p.z, d = Math.hypot(dx, dy, dz), s = 24 * dt;
    if (d <= s + 0.35) { hit.add(cur); mqHit(u, cur, MQ.eDragonMul); if (left-- <= 0) { g.visible = false; f.t = f.dur; return; } cur = mqNext(p, hit); if (!cur) { g.visible = false; f.t = f.dur; } return; }
    // 剛射出時往兩邊彎一點，兩柄才分得開；劍尖永遠朝著這一格實際飛的方向
    wob = Math.max(0, wob - dt); const side = wob * Math.sign(off || 1) * 1.8, vx = dx / d - dz / d * side, vz = dz / d + dx / d * side, vy = dy / d, vl = Math.hypot(vx, vy, vz);
    p.x += vx / vl * s; p.y += vy / vl * s; p.z += vz / vl * s; g.lookAt(p.x + vx, p.y + vy, p.z + vz); }); }
function mqNext(p, hit) { let best = null, bd = MQ.eDragonR * MQ.eDragonR; for (const e of units) if (isFoe(e) && !hit.has(e)) { const q = dist2(e.x, e.z, p.x, p.z); if (q < bd) { bd = q; best = e; } } return best; }
// 打一下普攻，但傷害只算 mul 成（游龍的每柄 60%）
function mqHit(u, t, mul) { const b = { id: 'mqMul', dmg: -(1 - mul) * getDmg(u) }; u.buffs.push(b); try { attackHit(u, t); } finally { const i = u.buffs.indexOf(b); if (i >= 0) u.buffs.splice(i, 1); } }

// 普攻：手上的劍揮下去，揮到底的那一刻才發出劍氣。兩種揮法輪流；[動作, 動作裡揮到底的秒數]（動作會依攻速加快，發出的時間跟著縮短）
const MQ_SWING = [['1H_Melee_Attack_Slice_Diagonal', 0.43], ['1H_Melee_Attack_Chop', 0.6]];
// 普攻射出去的那一刻：游龍換成兩柄追蹤飛劍；W 之後的那一發變成三（五）連射
const _spawnProj24 = spawnProj;
spawnProj = function (o) {
  const u = o && o.src;
  if (!isMq(u) || !o.target || !o.onHit || o.mqOwn || o.color !== u.proj) return _spawnProj24(o);
  u.atkPick = u.mqPick = ((u.mqPick || 0) + 1) % MQ_SWING.length;
  const dl = MQ_SWING[u.mqPick][1] / Math.max((u.char && u.char.atkSpeed) || 1.5, 1 / Math.max(0.3, getAtkInt(u)));
  const n = u.mqShots || 1; u.mqShots = 0; const tg = [o.target], sm = n > 1 ? (u.mqShotMul || 1) : 1;
  // 連射的每一柄傷害照 W 等級加成（打中那一刻臨時加攻擊力）
  if (sm > 1) { const f0 = o.onHit; o = Object.assign({}, o, { onHit(...a) { const b = { id: 'mqShotMul', dmg: (sm - 1) * getDmg(u) }; u.buffs.push(b); try { return f0.apply(this, a); } finally { const i = u.buffs.indexOf(b); if (i >= 0) u.buffs.splice(i, 1); } } }); }
  if (n > 1) { const near = units.filter(e => isFoe(e) && e !== o.target && dist(e, u) < u.atkRange + 3).sort((a, b) => dist2(a.x, a.z, o.target.x, o.target.z) - dist2(b.x, b.z, o.target.x, o.target.z));
    for (let i = 1; i < n; i++) tg.push(near[i - 1] || o.target); if (u.isPlayer) sfx('mq_fly'); }
  tg.forEach((t, i) => { const off = (i - (n - 1) / 2) * 0.35;
    if (mqHas(u, 'dragon') && mqELv(u) > 0) rgLater(dl, () => { if (u.alive) { if (mqELv(u) >= MQ.eUpLv) { mqHoming(u, t, off - 0.6); mqHoming(u, t, off); mqHoming(u, t, off + 0.6); } else { mqHoming(u, t, off - 0.5); mqHoming(u, t, off + 0.5); } } });
    else rgLater(dl, () => { if (u.alive && t.alive) _spawnProj24(Object.assign({}, o, { target: t, mqOwn: true, sx: u.x + Math.sin(u.face + Math.PI / 2) * off, sz: u.z + Math.cos(u.face + Math.PI / 2) * off })); }); });
};

// ---------- R 玄穹訣・萬劍天興：劍陣 ----------
function mqArray(hp, L, x, z) { const h = RAW(hp), aw = rgAw(h, 'mq_array'), a = dirTo(h, x, z, MQ.rRange), cx = h.x + a.nx * a.d, cz = h.z + a.nz * a.d, R = MQ.rR, T = aw ? MQ.rAwT : MQ.rT;
  const g = new THREE.Group(); g.position.set(cx, 0, cz);
  const disk = new THREE.Mesh(new THREE.PlaneGeometry(R * 2.3, R * 2.3), fxMat(0x3ab8e0, 0.45, XW_SEA_TEX)); disk.material.blending = THREE.NormalBlending; disk.rotation.x = -Math.PI / 2; disk.position.y = 0.05; g.add(disk);
  const seal = new THREE.Mesh(PLANE_GEO, fxMat(0x40c8f0, 0.85, runeTex('meiqiaoer'))); seal.material.blending = THREE.NormalBlending; seal.rotation.x = -Math.PI / 2; seal.position.y = 0.1; g.add(seal);
  let acc = 0; const A = h.mqArr = { x: cx, z: cz, R, end: G.t + T, g, aw, moved: false, fly: null };
  // 覺醒「劍陣挪移」：劍陣期間可以再按一次 R（不耗魔力），整個劍陣飛回巧兒身邊。這段時間 R 的冷卻先歸零，飛完或劍陣結束才把剩下的冷卻算回去
  const si = h.def && h.def.skills ? h.def.skills.indexOf('mq_array') : -1;
  if (aw && si >= 0 && h.cds) { A.cd = { si, max: h.cdMax[si] || 0, t0: G.t }; h.cds[si] = 0; }
  addFx(g, T, (f, k, dt) => { dt = dt || 0.016; const op = k < 0.06 ? k / 0.06 : k > 0.92 ? (1 - k) / 0.08 : 1; disk.material.opacity = 0.45 * op; seal.material.opacity = 0.85 * op;
    const s = R * (0.6 + 0.4 * Math.min(1, k * 12)); seal.scale.set(s, s, s); seal.rotation.z += dt * 0.5;
    if (A.fly) { const F = A.fly; F.t += dt; const q = Math.min(1, F.t / F.dur), e = q * q * (3 - 2 * q); A.x = F.x0 + (h.x - F.x0) * e; A.z = F.z0 + (h.z - F.z0) * e; g.position.set(A.x, 0, A.z); if (q >= 1) A.fly = null; }
    acc += dt * MQ.rRate; while (acc >= 1) { acc -= 1; mqRain(hp, h, L, A.x, A.z, R); } },
    () => { if (h.mqArr === A) h.mqArr = null; mqArrCdBack(h, A);
      if (h.flags && h.flags.meiqiaoer && G.heroes.includes(h)) mqPhoenix(h); });
  fxPillar(h.x, h.z, MQ_ICE, 1.2, 8, 0.6); sfx('mq_array'); }
// 劍陣挪移：把冷卻算回去（扣掉已經過的時間）
function mqArrCdBack(h, A) { const c = A.cd; if (!c) return; A.cd = null; if (!h.cds) return; h.cdMax[c.si] = c.max; h.cds[c.si] = Math.max(0, c.max - (G.t - c.t0)); }
const mqCanMove = h => { const A = h && h.mqArr; return !!(A && A.aw && !A.moved && G.t < A.end - 0.3); };
// 整個劍陣飛回巧兒身邊：法陣滑過去，同時一群飛劍從舊位置呼嘯飛向她
function mqArrMove(h) { const A = h.mqArr; A.moved = true; A.fly = { x0: A.x, z0: A.z, t: 0, dur: 0.45 }; mqArrCdBack(h, A);
  const x0 = A.x, z0 = A.z, N = FX.length < 190 ? 14 : 6;
  for (let i = 0; i < N; i++) { const g = mqSword(1.1), ox = rand(-A.R, A.R) * 0.6, oz = rand(-A.R, A.R) * 0.6, y0 = rand(2.5, 5), dl = i * 0.02;
    addFx(g, 0.45 + dl, (f, k) => { const q = Math.max(0, (f.t - dl) / 0.45), x = x0 + ox + (h.x - x0 - ox) * q, z = z0 + oz + (h.z - z0 - oz) * q, y = y0 + Math.sin(q * Math.PI) * 2;
      g.position.set(x, y, z); g.lookAt(h.x, 1.5, h.z); g.visible = q < 1; }); }
  fxBeam(V3(x0, 2, z0), V3(h.x, 2, h.z), MQ_ICE, 0.45, 0.25); fxRing(h.x, h.z, A.R, MQ_ICE, 0.5); fxPillar(h.x, h.z, MQ_ICE, 1.2, 8, 0.5);
  if (h.isPlayer) ft(h.x, h.height + 1.5, h.z, TR('劍陣挪移'), '#9fefff', 17); sfx('mq_array'); }
// 再按一次 R：不看冷卻、不耗魔力、不用選位置
{ const _tc = tryCast;
  tryCast = function (h, slot, x, z) { const r = RAW(h); if (isMq(r) && slotSkill(r, slot) === 'mq_array' && mqCanMove(r)) { mqArrMove(r); return null; } return _tc.apply(this, arguments); }; }
// 落下一柄飛劍：優先打陣裡的敵人，沒有就隨便落在陣裡
function mqRain(hp, h, L, cx, cz, R) { if (FX.length > 225) return; const list = enemiesInRadius(cx, cz, R); let x, z;
  if (list.length) { const e = list[(Math.random() * list.length) | 0]; x = e.x + rand(-0.4, 0.4); z = e.z + rand(-0.4, 0.4); } else { const an = rand(0, 6.283), d = Math.sqrt(Math.random()) * R; x = cx + Math.cos(an) * d; z = cz + Math.sin(an) * d; }
  const g = mqSword(1.3); g.rotation.x = Math.PI / 2; const y0 = 9;
  addFx(g, 0.22, (f, k) => { g.position.set(x, y0 * (1 - k) + 0.4, z); }, () => {
    if (FX.length < 215) fxBurst(x, 0.4, z, MQ_CORE, 4, 3, 0.1, 0.25);
    const e = nearestEnemy(x, z, 1.3); if (e) { damage(hp, e, MQ.r(L) + MQ.rMul * getDmg(h), true); frost(e, 1, h); } }); }
// 專屬武器：劍陣結束時，一隻寒冰鳳凰從巧兒身上浮出、挺身展翅，再往上盤旋一圈，最後停在她正上方高舉雙翅用力一振，把全場剩下的敵人凍住
// 鳳凰的樣子（照巧兒參考圖）：鷹勾嘴、細長的 S 形脖子、頭後一排往後揚的冠羽；翅膀分兩節，每根羽毛分開、白色根部漸變到冰藍尖端；
// 尾巴是七條會飄的長尾羽，末端一顆水滴形的藍色尾眼。頭朝 +z、翅膀往 ±x、背朝 +y
const MQ_PH_W = 0xeefaff, MQ_PH_I = 0x8fdcff, MQ_PH_C = 0x2fb4f0, MQ_PH_D = 0x1268c8;
// 下面的色碼都是畫面上看到的顏色（sRGB），材質要先轉成線性值，不然藍色會被沖成一片白
const mqLin = c => new THREE.Color(c).convertSRGBToLinear();
// 一片羽毛（或一段尾羽）：沿 +y 長 len，半寬由 prof(u) 決定，尾端往 x 彎 bend；中間一條羽軸微微隆起、比兩邊亮；顏色從根部 c0 漸變到尾端 c1
function mqBladeGeo(len, prof, bend, c0, c1, n = 6) {
  const P = [], C = [], I = [], a = new THREE.Color(c0).convertSRGBToLinear(), b = new THREE.Color(c1).convertSRGBToLinear(), c = new THREE.Color(), w = new THREE.Color(0xffffff);
  for (let i = 0; i <= n; i++) { const u = i / n, y = u * len, x = bend * len * u * u, hw = prof(u), uc = Math.pow(u, 0.6); c.copy(a).lerp(b, uc);
    P.push(x - hw, y, 0, x, y, hw * 0.3, x + hw, y, 0); C.push(c.r, c.g, c.b); c.lerp(w, 0.35); C.push(c.r, c.g, c.b); c.copy(a).lerp(b, uc); C.push(c.r, c.g, c.b);
    if (i) { const k = (i - 1) * 3; I.push(k, k + 1, k + 3, k + 1, k + 4, k + 3, k + 1, k + 2, k + 4, k + 2, k + 5, k + 4); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.userData.fx = true; return g; }
function mqPhoenixModel() {
  const g = new THREE.Group(), fm = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.94, side: THREE.DoubleSide }), bm = new THREE.MeshBasicMaterial({ color: mqLin(0xc4ecfc), transparent: true, opacity: 0.94 }),
    dm = new THREE.MeshBasicMaterial({ color: mqLin(MQ_PH_D), transparent: true, opacity: 0.94 }), km = new THREE.MeshBasicMaterial({ color: mqLin(0x2f7fc0), transparent: true, opacity: 0.94 });
  for (const m of [fm, bm, dm, km]) { m.userData.fx = true; m.toneMapped = false; }
  // 放一根羽毛：根部在 (x,y,z)，先平放朝後（-z），yaw 往外轉、tilt 讓尖端往上翹
  const feather = (par, x, y, z, len, w, yaw, tilt, c0, c1, bend = 0) => { const m = new THREE.Mesh(mqBladeGeo(len, u => w * Math.sin(Math.PI * (0.12 + 0.88 * u)) * (1 - u * 0.3), bend, c0, c1), fm);
    m.position.set(x, y, z); m.rotation.set(-Math.PI / 2 + tilt, yaw, 0, 'YXZ'); par.add(m); return m; };
  // 身體與胸前一層層的鱗狀羽毛
  g.add(mk(GEO.sphLow, bm, 0, 0, 0, 0.4, 0.42, 0.95));
  for (let r = 0; r < 3; r++) for (let j = -2; j <= 2; j++) { if (r === 2 && Math.abs(j) === 2) continue; const f = feather(g, j * 0.13, 0.3 - r * 0.2, 0.92 - r * 0.22, 0.5, 0.13, 0, -(1.05 + r * 0.15), MQ_PH_W, MQ_PH_I); f.rotation.z = j * 0.15; }
  // S 形的長脖子，脖子後面一排往後披的頸羽
  const NECK = [[0.26, 0.25, 0.85], [0.21, 0.55, 1.12], [0.17, 0.85, 1.22], [0.15, 1.05, 1.28]];
  for (const [r, y, z] of NECK) g.add(mk(GEO.sphLow, bm, 0, y, z, r, r * 1.1, r));
  for (let i = 0; i < 5; i++) feather(g, (i - 2) * 0.07, 0.65 + i * 0.1, 1.05 + i * 0.03, 0.75, 0.13, (i - 2) * 0.25, 0.35, MQ_PH_W, MQ_PH_C);
  // 頭：鷹勾嘴、銳利的眉骨、發亮的藍眼睛，頭後五根往後上揚、會飄的冠羽
  const head = new THREE.Group(); head.position.set(0, 1.22, 1.42); head.scale.setScalar(1.3); g.add(head);
  head.add(mk(GEO.sphLow, bm, 0, 0, 0, 0.19, 0.19, 0.3)); head.add(mk(GEO.sphLow, bm, 0, 0.05, 0.12, 0.15, 0.13, 0.2));
  // 鷹勾嘴：上喙粗、往前往下彎，尖端一個往下勾的嘴尖；下喙短
  const beak = mk(GEO.cone6, km, 0, 0.0, 0.4, 0.09, 0.36, 0.1); beak.rotation.x = Math.PI / 2 + 0.38; head.add(beak);
  const hook = mk(GEO.cone6, km, 0, -0.11, 0.55, 0.045, 0.13, 0.05); hook.rotation.x = Math.PI - 0.5; head.add(hook);
  const jaw = mk(GEO.cone6, km, 0, -0.09, 0.3, 0.05, 0.18, 0.05); jaw.rotation.x = Math.PI / 2 + 0.15; head.add(jaw);
  // 細長上挑的眼睛，上面一道往前壓低的眉骨，看起來比較銳利
  for (const s of [-1, 1]) { const ey = mk(GEO.sphLow, dm, s * 0.155, 0.05, 0.16, 0.03, 0.028, 0.08); ey.rotation.set(-0.25, s * 0.35, 0); head.add(ey);
    const brow = mk(GEO.sphLow, km, s * 0.13, 0.1, 0.16, 0.06, 0.03, 0.16); brow.rotation.set(0.4, s * 0.3, -s * 0.3); head.add(brow);
    const eg = new THREE.Sprite(glowMat(MQ_PH_C, 0.8)); eg.scale.set(0.14, 0.14, 1); eg.position.set(s * 0.17, 0.05, 0.17); head.add(eg); }
  const crest = [];
  for (let i = 0; i < 5; i++) { const k = i - 2, f = feather(head, k * 0.05, 0.12, -0.05, 1.5 - Math.abs(k) * 0.25, 0.11, k * 0.25, 0.42 - Math.abs(k) * 0.08, MQ_PH_W, MQ_PH_C, 0.1); crest.push(f); }
  for (const s of [-1, 1]) feather(head, s * 0.15, -0.05, -0.05, 0.55, 0.09, s * 0.5, 0.15, MQ_PH_W, MQ_PH_I);
  // 翅膀：內翼（肩到腕）一排覆羽＋一排次級飛羽，外翼（腕到翼尖）八根往外扇開的長初級飛羽；前緣一根白色的翼骨
  const wings = [];
  for (const s of [-1, 1]) { const inner = new THREE.Group(); inner.position.set(s * 0.38, 0.25, 0.35); g.add(inner);
    inner.add(mk(GEO.sphLow, bm, s * 0.9, 0, 0, 0.95, 0.09, 0.12));
    for (let i = 0; i < 7; i++) feather(inner, s * (0.15 + i * 0.26), -0.03, 0, 1.45 + i * 0.05, 0.27, -s * (0.05 + i * 0.04), 0.05, MQ_PH_I, MQ_PH_C);
    for (let i = 0; i < 6; i++) feather(inner, s * (0.15 + i * 0.3), 0.04, 0.05, 0.75, 0.17, -s * 0.1, 0.05, MQ_PH_W, MQ_PH_I);
    const outer = new THREE.Group(); outer.position.set(s * 1.85, 0, 0); inner.add(outer);
    const bone2 = mk(GEO.sphLow, bm, s * 0.6, 0, 0.05, 0.65, 0.07, 0.09); bone2.rotation.y = s * 0.15; outer.add(bone2);
    for (let i = 0; i < 8; i++) { const u = i / 7; feather(outer, s * (0.05 + u * 1.15), -0.02, 0.05 - u * 0.12, 1.9 + u * 1.2, 0.29 - u * 0.05, -s * (0.35 + u * 1.15), 0.08 + u * 0.1, MQ_PH_I, i % 2 ? MQ_PH_C : MQ_PH_D, s * 0.06); }
    for (let i = 0; i < 5; i++) feather(outer, s * (0.05 + i * 0.25), 0.04, 0.08, 0.7, 0.15, -s * (0.3 + i * 0.15), 0.05, MQ_PH_W, MQ_PH_I);
    wings.push({ s, inner, outer }); }
  // 尾巴：七條長尾羽，每條是一串關節（之後一節一節擺動，像緞帶一樣飄），末端一顆水滴形尾眼；根部蓋一層短尾羽
  const tail = new THREE.Group(); tail.position.set(0, 0.05, -0.85); g.add(tail); const streams = [], cW = new THREE.Color(MQ_PH_W), cD = new THREE.Color(MQ_PH_D);
  for (let i = 0; i < 7; i++) { const k = i - 3, n = 7 - Math.min(2, Math.abs(k)), segL = 0.7, root = new THREE.Group(); root.rotation.set(0.12 - Math.abs(k) * 0.03, k * 0.16, 0); tail.add(root);
    let par = root; const joints = [];
    for (let j = 0; j < n; j++) { const jt = new THREE.Group(); if (j) jt.position.z = -segL; par.add(jt); joints.push(jt);
      const w0 = 0.16 - j * 0.012, w1 = 0.16 - (j + 1) * 0.012, c0 = cW.clone().lerp(cD, j / n).getHex(), c1 = cW.clone().lerp(cD, (j + 1) / n).getHex();
      const m = new THREE.Mesh(mqBladeGeo(segL * 1.04, u => w0 + (w1 - w0) * u, 0, c0, c1, 2), fm); m.rotation.x = -Math.PI / 2; jt.add(m); par = jt; }
    const eye = new THREE.Group(); eye.position.z = -segL - 0.25; par.add(eye);
    eye.add(mk(GEO.sphLow, dm, 0, 0, 0, 0.2, 0.06, 0.32)); eye.add(mk(GEO.sphLow, bm, 0, 0.03, 0.04, 0.09, 0.04, 0.15));
    const eg = new THREE.Sprite(glowMat(MQ_PH_C, 0.7)); eg.scale.set(0.8, 0.8, 1); eye.add(eg);
    streams.push({ k, joints }); }
  for (let i = 0; i < 6; i++) feather(tail, (i - 2.5) * 0.1, 0.08, 0.35, 1.1, 0.16, (i - 2.5) * 0.18, 0.1, MQ_PH_W, MQ_PH_I);
  const glow = new THREE.Sprite(glowMat(MQ_ICE, 0.3)); glow.scale.set(5, 5, 1); g.add(glow);
  return { g, wings, tail, streams, crest, glow, mats: [fm, bm, dm, km] };
}
// 翅膀張開的程度 open（0＝收起貼著身體、1＝全開），flap＝拍動的角度（正的往上舉）
// 收翅：內翼往後收、外翼再往內折回來貼著內翼；拍動時外翼比內翼慢半拍、擺得更大
function mqWingPose(P, open, flap, flap2) { for (const w of P.wings) { w.inner.rotation.y = w.s * (1 - open) * 1.2; w.inner.rotation.z = w.s * (flap * 0.55 + (1 - open) * 0.2); w.outer.rotation.y = w.s * (1 - open) * 2.6; w.outer.rotation.z = w.s * (flap2 === undefined ? flap : flap2) * 0.6; } }
// 尾羽與冠羽像緞帶一樣一節一節往後傳的波浪；外側的尾羽往外捲
function mqPhoenixFlow(P, t) {
  for (const s of P.streams) s.joints.forEach((jt, j) => { if (!j) return; jt.rotation.y = Math.sin(t * 3.2 - j * 0.7 + s.k) * 0.16 + s.k * 0.05; jt.rotation.x = Math.sin(t * 2.6 - j * 0.6 + s.k * 0.5) * 0.1; });
  P.crest.forEach((f, i) => { f.rotation.z = Math.sin(t * 4 - i) * 0.12; }); }
function mqPhoenix(h) {
  const P = mqPhoenixModel(), g = P.g, x0 = h.x, z0 = h.z, S = 1.1;
  // 不投影：羽毛是薄片，投影會變成地上幾個奇怪的點點
  g.traverse(o => { o.castShadow = false; o.receiveShadow = false; });
  g.position.set(x0, 1, z0); g.scale.setScalar(0.01); mqWingPose(P, 0, 0); mqPhoenixFlow(P, 0);
  fxPillar(x0, z0, MQ_ICE, 1.2, 10, 0.6); fxBurst(x0, 1.4, z0, MQ_CORE, 20, 6, 0.2, 0.5); fxRing(x0, z0, 2.5, MQ_ICE, 0.5);
  // 時間軸：0~0.6 從巧兒身上展翅飛出；0~3.0 一路繞著巧兒往上盤旋（地圖的正上方，圈越繞越大、越飛越高），頭一直朝飛行方向；
  //        3.0~3.8 收尾：順著盤旋的方向往前一衝、再往上一拉，斜斜地往天上爬升；3.8~4.3 衝到頂、速度慢下來，雙翅高舉；
  //        4.3~4.55 雙翅用力往下一振（4.4 秒凍結全場）；4.55~4.9 展翅定格、全身發光；4.9~5.4 碎成冰羽散落
  // 整段完全照鳳凰自己的飛行路線轉身，不管鏡頭在哪：盤旋時往圈內側微微傾斜；拉起來時只是「抬頭」，身體跟著前一格的姿勢轉，不會突然翻面
  const T = 5.4, ease = u => u * u * (3 - 2 * u), cl = u => Math.max(0, Math.min(1, u)), W = 2.4, a0 = rand(0, 6.283), TS = 3.0, TD = 0.8, TR = TS + TD;
  const spiral = t => { const r = 0.8 + 5.2 * ease(cl(t / 1.6)), a = a0 + W * t, y = 1.2 + 7.6 * (1 - Math.pow(1 - cl(t / 3.4), 1.6));
    return new THREE.Vector3(x0 + Math.cos(a) * r, y, z0 + Math.sin(a) * r); };
  // 拉起那段用一條三次曲線：起點接著盤旋的速度，終點在前方稍高處、方向變成斜斜往上（約 55 度；直直往上的話從上方的鏡頭看會縮成一團）
  const B0 = spiral(TS), v0 = spiral(TS + 0.01).sub(B0).multiplyScalar(100), hd = new THREE.Vector3(v0.x, 0, v0.z).normalize();
  const B1 = B0.clone().addScaledVector(v0, TD / 3), B3 = B0.clone().addScaledVector(hd, 4.5).add(new THREE.Vector3(0, 2.4, 0)), B2 = B3.clone().addScaledVector(hd, -1.3).add(new THREE.Vector3(0, -1.8, 0)), BE = B3.clone().sub(B2).normalize();
  const bez = u => { const v = 1 - u; return B0.clone().multiplyScalar(v * v * v).addScaledVector(B1, 3 * v * v * u).addScaledVector(B2, 3 * v * u * u).addScaledVector(B3, u * u * u); };
  // 衝到頂之後順著同一個方向越飛越慢（約 8 → 0），最後幾乎停在空中
  const pos = t => t < TS ? spiral(t) : t < TR ? bez((t - TS) / TD) : B3.clone().addScaledVector(BE, 8.4 * 0.22 * (1 - Math.exp(-(t - TR) / 0.22)));
  const m4 = new THREE.Matrix4(), eye = new THREE.Vector3(), up = new THREE.Vector3(), head = new THREE.Vector3(), dir = new THREE.Vector3(), rot = new THREE.Quaternion();
  let froze = false, shat = false, spark = 0, ph = 0, amp = 0.5, el = 0, fl = 0, fl2 = 0; const q = new THREE.Quaternion();
  addFx(g, T, (f, k, dt) => { dt = dt || 0.016; el += dt; const t = Math.min(T, el), p = pos(t), n = pos(t + 0.03); g.position.copy(p);
    if (t < TS) {
      // 盤旋：頭朝飛行方向、背朝天、往圈內側傾 0.25
      const ix = x0 - p.x, iz = z0 - p.z, il = Math.hypot(ix, iz) || 1;
      eye.copy(p); up.set(ix / il * 0.25, 1, iz / il * 0.25).normalize(); m4.lookAt(n, eye, up); q.setFromRotationMatrix(m4);
    } else {
      // 拉起、爬升：把目前的頭轉到新的飛行方向，用最小的轉動（身體其他部分跟著一起轉），所以只會看到牠抬頭往上；速度慢到快停時就維持姿勢
      dir.copy(n).sub(p); if (dir.lengthSq() > 1e-6) { head.set(0, 0, 1).applyQuaternion(q); rot.setFromUnitVectors(head, dir.normalize()); q.premultiply(rot); }
    }
    if (t < 0.05) g.quaternion.copy(q); else g.quaternion.slerp(q, 1 - Math.exp(-dt * 8));
    const grow = ease(cl(t / 0.6)), big = 1 + 0.3 * ease(cl((t - TR) / 0.5)); g.scale.setScalar(S * Math.max(0.01, grow) * big);
    // 拍翅：剛飛出時翅膀一邊展開一邊往上舉、再用力往下一拍；盤旋時相位一直累加（往上爬用力拍、後段半滑翔）；拉起時用力拍兩下往上衝；
    //       衝到頂時雙翅慢慢高舉，接著用力往下一振，最後微微上揚定格。數值都平滑追過去，不會跳格
    const open = ease(cl((t - 0.05) / 0.45)); let wf, wf2;
    if (t < 0.75) { wf = t < 0.45 ? 1.1 * ease(cl(t / 0.45)) : 1.1 - 1.5 * ease(cl((t - 0.45) / 0.3)); wf2 = wf * 1.1; ph = 0; }
    else if (t < TR) { const wantAmp = t < 2.2 ? 0.7 : t < TS ? 0.4 : 0.8, fq = t < 2.2 || t >= TS ? 9 : 6.5; amp += (wantAmp - amp) * Math.min(1, dt * 3); ph += dt * fq; wf = Math.sin(ph - 1.2) * amp; wf2 = Math.sin(ph - 2.1) * amp * 1.2; }
    else if (t < 4.3) { wf = 1.25 * ease(cl((t - TR) / 0.4)); wf2 = wf * 1.15; }
    else if (t < 4.55) { wf = 1.25 - 1.85 * ease(cl((t - 4.3) / 0.25)); wf2 = wf * 1.1; }
    else { wf = -0.6 + 0.9 * ease(cl((t - 4.55) / 0.3)); wf2 = wf * 1.2; }
    const kk = 1 - Math.exp(-dt * 14); fl += (wf - fl) * kk; fl2 += (wf2 - fl2) * kk; mqWingPose(P, open, fl, fl2);
    mqPhoenixFlow(P, el); P.tail.rotation.x = -0.15 + Math.sin(el * 3) * 0.06;
    P.glow.material.opacity = 0.3 + 0.7 * ease(cl((t - 4.3) / 0.25)) * (1 - cl((t - 4.9) / 0.4));
    // 飛過的地方灑下冰晶
    spark -= dt; if (spark <= 0 && FX.length < 205) { spark = 0.04; fxBurst(p.x + rand(-0.8, 0.8), p.y, p.z + rand(-0.8, 0.8), Math.random() < 0.5 ? MQ_CORE : MQ_ICE, 2, 2, 0.14, 0.7); }
    if (!froze && t >= 4.4) { froze = true; mqPhoenixFreeze(h, [p.x, p.y, p.z]); }
    // 定格之後整隻碎成冰羽：身體和兩邊翅膀各爆一團往下飄的冰晶，身上的羽毛同時淡掉
    if (!shat && t >= 4.9) { shat = true; const w = new THREE.Vector3();
      for (const wg of P.wings) for (const part of [wg.inner, wg.outer]) { part.getWorldPosition(w); fxBurst(w.x, w.y, w.z, MQ_CORE, 14, 5, 0.18, 1.0); fxBurst(w.x, w.y, w.z, MQ_ICE, 10, 3, 0.24, 1.2); }
      fxBurst(p.x, p.y, p.z, MQ_CORE, 24, 7, 0.22, 1.0); fxRing(x0, z0, 8, MQ_ICE, 0.8); sfx('mq_shatter'); }
    if (t > 4.9) { const fade = Math.max(0, 1 - (t - 4.9) / 0.5); for (const m of P.mats) m.opacity = 0.94 * fade; g.traverse(o => { if (o.isSprite) o.material.opacity = Math.min(o.material.opacity, fade); }); } },
    () => { fxBurst(g.position.x, g.position.y, g.position.z, MQ_CORE, 20, 6, 0.2, 0.8); });
  sfx('mq_phoenix'); }
// 最高處一振：全場凍結。畫面上一道冰藍的閃光、從鳳凰下方往外擴散的冰環，每隻被凍住的敵人身上一陣冰晶
function mqPhoenixFreeze(h, p) {
  fxBurst(p[0], p[1], p[2], MQ_CORE, 40, 12, 0.28, 0.7); fxRing(p[0], p[2], 4, MQ_ICE, 0.5); fxRing(h.x, h.z, 14, MQ_ICE, 0.9); fxRing(h.x, h.z, 24, MQ_CORE, 1.2);
  for (const e of units.filter(u => isFoe(u) && !u.neutral)) { mqFreeze(e, MQ.sigFreeze); if (e.onScreen !== false && FX.length < 215) fxPillar(e.x, e.z, MQ_ICE, 0.7, 4, 0.5); }
  flash(p[0], p[2], MQ_ICE, 6, 0.6, p[1]); G.shake = Math.max(G.shake, 0.6); sfx('mq_shatter');
  if (h.isPlayer) msg(TR('寒冰鳳凰：全場凍結！'), 'sm'); }

// ---------- 技能 ----------
Object.assign(SK, {
  mq_strike: { name: TR('玄穹訣・擊'), icon: '🗡️', max: 4, mana: [80, 85, 90, 95], cd: [11, 10, 9, 8], target: 'point', range: MQ.qLen, clamp: true, aoe: MQ.qW, ai: 'line', anim: 'Spellcast_Shoot',
    desc: L => TR`朝指定方向高速射出一柄冰晶巨劍（長 ${MQ.qLen}），路上所有敵人受到 ${MQ.q(L)}＋70% 攻擊力的冰霜傷害、緩速 ${Math.round(MQ.qSlow * 100)}%（${MQ.qSlowT} 秒），並疊 1 點凍傷。<br>巨劍飛到最遠處碎成 ${MQ.qOrbN} 柄小飛劍，環繞在身邊 ${MQ.qOrbT} 秒：每 ${MQ.qOrbGap} 秒自動射向附近（${MQ.qOrbR} 範圍）的一個敵人，造成攻擊力 ${Math.round(MQ.qOrbMul * 100)}% 的傷害並疊 1 點凍傷。`,
    cast(h, L, x, z) { mqStrike(h, L, x, z); } },
  mq_flip: { name: TR('玄穹訣・化'), icon: '🌀', max: 4, mana: 70, cd: [16, 15, 14, 13], target: 'point', range: MQ.wBack, clamp: true, aoe: 1, ai: 'escape', anim: 'Jump_Full_Short',
    desc: L => TR`化作冰晶殘影往指定方向翻騰（最遠 ${MQ.wBack}），原地留下一個冰霜分身 ${MQ.wT + MQ.wUpT(L)} 秒：分身會吸引附近的敵人，碰到分身的敵人凍住 ${MQ.wFrzL(L).toFixed(1)} 秒（首領較短）。<br>翻騰後，下一次普攻變成「三連射」，三柄飛劍各自造成普攻 ${Math.round(MQ.wShotMul(L) * 100)}% 的傷害。`,
    cast(h, L, x, z) { mqFlip(h, L, x, z); } },
  mq_shift: { name: TR('玄穹訣・變'), icon: '❄️', max: 4, mana: 0, cd: MQ.eCd, target: 'none', aoe: 1, ai: 'self', anim: 'Spellcast_Raise',
    desc: L => TR`切換飛劍姿態（開局是寒鋒姿態）：<br>【寒鋒】射程 +${MQ.eRange(L)}；每次普攻疊 ${L >= MQ.eUpLv ? 2 : 1} 點凍傷（${MQ.eUpLv} 級起 2 點），敵人因此被凍住時炸出冰爆（${MQ.eBurstR} 範圍，${MQ.eBurst(L)}＋${Math.round(MQ.eBurstMul * 100)}% 攻擊力的傷害）。<br>【游龍】移動速度 +${Math.round(MQ.eMs(L) * 100)}%；普攻變成 ${L >= MQ.eUpLv ? 3 : 2} 柄（${MQ.eUpLv} 級起 3 柄）會追蹤、可以穿透 ${MQ.ePierce} 隻敵人的飛劍，每柄造成攻擊力 ${Math.round(MQ.eDragonMul * 100)}% 的傷害。<br>【劍意】剛切換後 ${MQ.eSwT} 秒內，新姿態加強：寒鋒的冰爆範圍 ×${MQ.eSwBurst}；游龍的飛劍穿透不限隻數。`,
    cast(h, L) { mqShift(h, L); } },
  mq_array: { name: TR('玄穹訣・萬劍天興'), icon: '⚔️', max: 3, ult: true, mana: [200, 250, 300], cd: [90, 80, 70], target: 'point', range: MQ.rRange, clamp: true, aoe: MQ.rR, ai: 'aoe', anim: 'Spellcast_Summon',
    desc: L => TR`凌空御劍，在指定地點降下劍陣（${MQ.rR} 範圍）${MQ.rT} 秒：每秒落下 ${MQ.rRate} 柄冰霜飛劍，每柄造成 ${MQ.r(L)}＋${Math.round(MQ.rMul * 100)}% 攻擊力的傷害並疊 1 點凍傷。<br>站在劍陣裡時：技能冷卻加快 ${Math.round(MQ.rCdr * 100)}%、移動速度 +${Math.round(MQ.rMs * 100)}%，並且隱形（怪不會鎖定你）；普攻會現形 ${MQ.rReveal} 秒。`,
    cast(h, L, x, z) { mqArray(h, L, x, z); } },
});
for (const k of MQ_SK) SK[k].sc = 'agi';
addEventListener('DOMContentLoaded', () => { if (typeof SK_IND !== 'undefined') Object.assign(SK_IND, {
  mq_strike: { t: 'line', len: MQ.qLen, w: MQ.qW }, mq_flip: { t: 'line', len: MQ.wBack, w: 1 }, mq_shift: { t: 'self', r: 1.5 }, mq_array: { t: 'circle', r: MQ.rR } });
  if (typeof LOOK_NOPOUCH !== 'undefined') LOOK_NOPOUCH.meiqiaoer = 1;
  // 長髮：三綹（中間一綹最長、兩側各一綹短一點），髮根藏在底模頭髮裡面，會飄；兩側那兩綹在下面 update 裡另外算
  if (typeof LOOK_HAIR !== 'undefined') LOOK_HAIR.meiqiaoer = MQ_HAIR_D[0]; });

// ---------- 普攻：寒鋒疊凍傷＋冰爆；專屬武器打凍傷／緩速的怪暴擊率 +30%；劍陣裡普攻會現形 ----------
// 這支比 gear18.js 早載入：gear18 的暴擊骰子先擲，才輪到這裡
const _attackHit24 = attackHit;
attackHit = function (u, t) {
  const raw = u && RAW(u);
  if (!t || !isMq(raw)) return _attackHit24(u, t);
  if (raw.mqHid || raw.mqInArr) raw.mqReveal = G.t + MQ.rReveal;
  if (raw.flags && raw.flags.meiqiaoer && !u.critNext && (frozen(t) || frostOn(t) || (t.buffs.length && buffSum(t, 'ms') < 0)) && Math.random() < MQ.sigCrit) u.critNext = 2 + (raw.x18 && raw.x18.critDmg || 0);
  const r = _attackHit24(u, t), L = mqELv(raw);
  if (L > 0 && mqHas(raw, 'frost') && t.alive && frost(t, L >= MQ.eUpLv ? 2 : 1, raw)) { const BR = MQ.eBurstR * (mqIntent(raw, 'frost') ? MQ.eSwBurst : 1);
    for (const e of enemiesInRadius(t.x, t.z, BR)) damage(raw, e, MQ.eBurst(L) + MQ.eBurstMul * getDmg(raw), true);
    fxRing(t.x, t.z, BR, MQ_ICE, 0.4); fxBurst(t.x, 1, t.z, MQ_CORE, 14, 6, 0.18, 0.45); sfx('mq_shatter'); }
  return r;
};

// ---------- 每一格 ----------
const _update24 = update;
update = function (dt) { _update24(dt);
  for (const h of G.heroes) if (isMq(h)) {
    if (!h.mqStance) h.mqStance = 'frost';
    const L = mqELv(h); if (L > 0) addBuff(h, { id: 'mqStance', dur: 0.3, range: mqHas(h, 'frost') ? MQ.eRange(L) : 0, ms: mqHas(h, 'dragon') ? MQ.eMs(L) : 0 });
    mqOrbUpdate(h, dt);
    // 劍陣裡：冷卻加快、加速、隱形（普攻現形 1 秒）
    const A = h.mqArr, inA = !!(A && h.alive && G.t < A.end && dist2(h.x, h.z, A.x, A.z) < A.R * A.R); h.mqInArr = inA;
    if (inA) { for (let i = 0; i < 4; i++) if (h.cds[i] > 0) h.cds[i] = Math.max(0, h.cds[i] - dt * MQ.rCdr); addBuff(h, { id: 'mqArrMs', dur: 0.3, ms: MQ.rMs }); }
    const hide = inA && !(h.mqReveal > G.t) && !h.action;
    // 劍陣裡不主動攻擊（免得自己現形）：只有玩家點怪下攻擊指令才打
    if (inA && !(h.order && h.order.type === 'attack')) { h.target = null; h.nextScan = G.t + 0.3; }
    if (typeof lkHairSlot === 'function' && h.char && h.char.bones) { lkHairSlot(h, dt, MQ_HAIR_D[1], 'mqHairL'); lkHairSlot(h, dt, MQ_HAIR_D[2], 'mqHairR'); }
    if (hide && !h.mqHid) { h.untarget = true; h.mqHid = true; for (const e of units) if (e.target === h) e.target = null; }
    else if (!hide && h.mqHid) { h.untarget = false; h.mqHid = false; } }
  mqCloneUpdate(dt); };
const _sync24 = syncMeshes;
syncMeshes = function (dt) { _sync24(dt);
  for (const h of G.heroes) if (isMq(h)) { mqOrbSync(h, dt); mqStealthLook(h); } };
// 隱形的樣子：整個人變半透明（第一次用時把她身上的材質複製一份，才不會影響到別人）
function mqStealthLook(h) { const want = h.mqHid ? 0.3 : 1; if (h.mqOp === want || !h.mesh) return; h.mqOp = want;
  h.mesh.traverse(o => { if (!o.isMesh || !o.material || o.userData.mqNoFade) return; if (!o.userData.mqOwn) { o.material = o.material.clone(); o.userData.mqOwn = true; o.userData.mqTr = o.material.transparent; o.userData.mqOp0 = o.material.opacity; }
    o.material.transparent = want < 1 || o.userData.mqTr; o.material.opacity = want < 1 ? o.userData.mqOp0 * want : o.userData.mqOp0; o.material.needsUpdate = true; });
  for (const c of [h.lkHair, h.mqHairL, h.mqHairR]) if (c && c.m) { const m = c.m.material; m.transparent = want < 1; m.opacity = want; m.needsUpdate = true; } }
const _resetWorld24 = resetWorld;
resetWorld = function () { for (const h of G.heroes) if (isMq(h)) { mqOrbClear(h); if (typeof lkHairSlotFree === 'function') { lkHairSlotFree(h, 'mqHairL'); lkHairSlotFree(h, 'mqHairR'); } h.mqArr = null; if (h.mqHid) { h.untarget = false; h.mqHid = false; } h.mqShots = 0; } MQ_CLONES.length = 0; return _resetWorld24.apply(this, arguments); };

// ---------- 專屬武器：晶冰玉鳳劍 ----------
sig('meiqiaoer', { recipe: 700, name: TR('晶冰玉鳳劍'), icon: '🦢', comps: ['stormblades'], stats: { dmg: 40, agi: 45, ias: 0.25 }, flags: { meiqiaoer: 1 },
  note: TR`【普攻】打被凍住、身上有凍傷或被緩速的敵人時，暴擊率 +${Math.round(MQ.sigCrit * 100)}%。<br>【萬劍天興】劍陣結束時，召喚一隻寒冰鳳凰盤旋上天、展翅一振，把所有剩下的敵人凍住 ${MQ.sigFreeze} 秒（首領較短）。` });
Object.assign(SIG_FLAG_SK, { meiqiaoer: ['mq_array', () => TR('打凍傷、緩速的怪暴擊率 +30%；劍陣結束召喚寒冰鳳凰全場凍結')] });

// ---------- 音效（合成的）----------
const _sfx24 = sfx;
sfx = function (k) {
  if (!/^mq_/.test(k)) return _sfx24(k);
  if (typeof SFX_VOL !== 'undefined' && SFX_VOL.v <= 0) return;
  try { switch (k) {
    case 'mq_strike': sNoise(0.25, 0.08, 4000, 1500, 'bandpass', 0.7); sTone('sine', 1800, 900, 0.25, 0.03); break;   // 巨劍破空
    case 'mq_shatter': sNoise(0.3, 0.1, 6000, 2500, 'highpass', 0.5); sTone('triangle', 2400, 1600, 0.2, 0.025); break;   // 冰碎
    case 'mq_fly': sNoise(0.1, 0.05, 5000, 2000, 'bandpass', 0.6); break;
    case 'mq_flip': sNoise(0.2, 0.06, 2500, 800, 'bandpass', 0.8); sTone('sine', 900, 1500, 0.15, 0.02); break;
    case 'mq_shift': sTone('sine', 1300, 2000, 0.18, 0.03); sTone('sine', 2000, 2600, 0.15, 0.02); break;   // 叮一聲
    case 'mq_array': sTone('sine', 600, 1200, 0.6, 0.05); sNoise(0.6, 0.06, 5000, 2000, 'highpass', 1.0); break;
    case 'mq_phoenix': sTone('sawtooth', 1400, 700, 0.6, 0.04); sNoise(0.8, 0.08, 3000, 1000, 'bandpass', 0.8); break;   // 鳳鳴
  } } catch (e) {}
};

// ---------- 電腦隊友怎麼用梅巧兒的招 ----------
// 想法：怪多切游龍、單體或首領切寒鋒；Q 掃一排怪；被貼身就 W 翻開留分身；R 放在怪最多的地方並走進陣裡
function mqAi(h, foes) {
  if (!foes.length) return;
  const cnt = (x, z, r) => { let n = 0; for (const e of foes) if (Math.hypot(e.x - x, e.z - z) < r + e.radius) n += e.boss ? 4 : e.elite ? 2 : 1; return n; };
  if (rgCan(h, 2)) { const near = foes.filter(e => Math.hypot(e.x - h.x, e.z - h.z) < 9), boss = near.some(e => e.boss), want = !boss && near.length >= 6 ? 'dragon' : 'frost'; if (want !== h.mqStance && !tryCast(h, 2, h.x, h.z)) return; }
  if (rgCan(h, 3)) { let best = null, bn = 0; for (const e of foes) { if (Math.hypot(e.x - h.x, e.z - h.z) > MQ.rRange) continue; const n = cnt(e.x, e.z, MQ.rR); if (n > bn) { bn = n; best = e; } }
    if (best && (bn >= 8 || (best.boss && bn >= 4)) && !tryCast(h, 3, best.x, best.z)) { h.order = { type: 'move', x: best.x, z: best.z }; return; } }
  if (rgCan(h, 1)) { const close = foes.filter(e => !e.boss && Math.hypot(e.x - h.x, e.z - h.z) < 2 + e.radius); if (close.length || h.hp < h.maxHp * 0.4) { let ax = 0, az = 0; for (const e of foes) if (Math.hypot(e.x - h.x, e.z - h.z) < 6) { ax += e.x - h.x; az += e.z - h.z; } const l = Math.hypot(ax, az) || 1; if (!tryCast(h, 1, h.x - ax / l * MQ.wBack, h.z - az / l * MQ.wBack)) return; } }
  if (rgCan(h, 0)) { const b = jyBestCone(h, foes, MQ.qLen, 0.97, false); if (b && (b.n >= 3 || foes.some(e => e.elite && Math.hypot(e.x - h.x, e.z - h.z) < MQ.qLen)) && !tryCast(h, 0, b.x, b.z)) return; }
}
const _aiCast24 = aiCast;
aiCast = function (h, foes) { if (h.key === 'meiqiaoer') return mqAi(h, foes); return _aiCast24(h, foes); };

// ---------- 外型：白色衣裙帶一點冰藍、淺藍交領與寬腰帶、寬袖；深褐長髮半披，頭頂水晶小冠、右側雪花髮簪、水晶耳墜；冰晶藍的劍 ----------
Object.assign(HERO_LOOK, { meiqiaoer: { base: 'Rogue', skin: 'meiqiaoer', recolor: { hue: 0, sat: 0.05, lit: 2.7, paint: [[0.125, 0, 0.25, 0.25, 100, 55, 32], [0.625, 0.5, 0.75, 0.75, 200, 228, 244], [0.375, 0.5, 0.5, 0.75, 150, 210, 236], [0.75, 0, 0.875, 0.25, 120, 200, 236], [0.875, 0.375, 1, 0.5, 236, 244, 250], [0.625, 0, 0.75, 0.25, 236, 244, 250], [0.375, 0, 0.5, 0.25, 226, 240, 250], [0, 0.25, 0.25, 0.5, 222, 238, 250]] }, show: [],
  anims: { atk: MQ_SWING.map(a => a[0]), cast: 'Spellcast_Shoot' } } });
Object.assign(HERO_PARTS, {
  meiqiaoer(b, c) { if (c && c.model && typeof jyNoEarring === 'function') jyNoEarring(c);
    const hair = M(MQ_HAIR, 0, { roughness: 0.75 }), blue = M(0x7ccfee, 0x0a2a3a, { roughness: 0.6 }), blueD = M(0x3a9ccc, 0x06182a, { roughness: 0.6 }), white = M(0xf2f8fc, 0x101418, { roughness: 0.7 }),
      silver = M(0xe4ecf4, 0x303840, { metalness: 0.85, roughness: 0.2 }), gem = M(0x5ae0ff, 0x1a90c0, { metalness: 0.3, roughness: 0.1 }), ice = M(0x8fe8ff, 0x2a9ad0, { roughness: 0.15 });
    blue.side = white.side = THREE.DoubleSide;
    if (b.head) {
      // 頭頂、瀏海用底模本身的頭髮（貼圖染成深褐色），不另外疊一層，免得兩層互相穿插
      // 垂到背後的長髮（遊戲裡換成會飄的那排，見 looks2.js 的 LOOK_HAIR）；頭像拍的是這個靜態的，所以往右肩撥一點，正面看得到
      tailTag(b, () => MQ_HAIR_D.forEach((d, i) => { const [x, y, z] = d.at; hairTube(b, hair, t => { const k = Math.sin(Math.min(1, t * 1.6) * Math.PI / 2); return [x * (1 - 0.2 * t) - 0.32 * k, y - d.len * t, z - 0.1 * k]; }, d.w0 * 0.5, d.w1 * 0.5, 14); }));
      // 頭頂的水晶小冠：銀色底座，中間一顆大的藍水晶、兩旁兩顆小的
      const cr = new THREE.Group(); cr.position.set(0, 0.87, 0.08); cr.rotation.x = -0.3;
      const base = mk(GEO.torus, silver, 0, 0, 0, 0.17, 0.17, 0.35); base.rotation.x = Math.PI / 2; cr.add(base);
      cr.add(mk(GEO.octa, gem, 0, 0.14, 0.12, 0.07, 0.14, 0.05));
      for (const s of [-1, 1]) { cr.add(mk(GEO.octa, gem, s * 0.12, 0.07, 0.05, 0.035, 0.07, 0.03)); const tw = mk(GEO.cone6, silver, s * 0.07, 0.12, 0.02, 0.02, 0.14, 0.02); tw.rotation.z = -s * 0.4; cr.add(tw); }
      b.head.add(cr);
      // 右邊的雪花髮簪：六根銀枝，中間一顆藍水晶
      const sf = new THREE.Group(); sf.position.set(-0.46, 0.78, 0.02); sf.rotation.y = -Math.PI / 2 + 0.3;
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, br = mk(GEO.box, silver, Math.sin(a) * 0.08, Math.cos(a) * 0.08, 0, 0.022, 0.16, 0.012); br.rotation.z = -a; sf.add(br); }
      sf.add(mk(GEO.octa, gem, 0, 0, 0.015, 0.04, 0.04, 0.03)); b.head.add(sf);
      // 水晶耳墜
      for (const s of [-1, 1]) b.head.add(mk(GEO.octa, gem, s * 0.46, 0.22, 0.04, 0.025, 0.06, 0.025));
    }
    // 淺藍交領：左右兩片在胸前交叉成 V 字，領口一圈白邊
    if (b.chest) { for (const s of [-1, 1]) { const p = mk(GEO.box, blue, s * 0.09, 0.22, 0.33, 0.09, 0.38, 0.03); p.rotation.set(-0.15, 0, -s * 0.42); b.chest.add(p); const e = mk(GEO.box, white, s * 0.05, 0.22, 0.345, 0.02, 0.38, 0.02); e.rotation.set(-0.15, 0, -s * 0.42); b.chest.add(e); } }
    // 淺藍寬腰帶（跟原本腰帶差不多大）：正面一塊銀飾、中間藍寶石，下面垂兩條
    if (b.spine) { b.spine.add(mk(GEO.cyl, blue, 0, 0.13, 0, 0.44, 0.15, 0.4), mk(GEO.cyl, blueD, 0, 0.13, 0, 0.445, 0.02, 0.405));
      b.spine.add(mk(GEO.box, silver, 0.02, 0.13, 0.4, 0.16, 0.1, 0.02), mk(GEO.octa, gem, 0.02, 0.13, 0.42, 0.045, 0.055, 0.03));
      for (const [dx, len, rz] of [[-0.05, 0.4, 0.05], [0.06, 0.32, -0.06]]) { const t = mk(GEO.box, blue, dx, 0.06 - len / 2, 0.41, 0.06, len, 0.015); t.rotation.z = rz; b.spine.add(t); } }
    // 白色長裙：從腰往下張開，裙襬一圈淺藍
    const hips = b.hips || b.spine; if (hips) { const fl = new THREE.CylinderGeometry(0.62, 1, 1, 20, 1, true); hips.add(mk(fl, white, 0, -0.18, 0, 0.56, 0.42, 0.54));
      const hem = mk(GEO.torus, blue, 0, -0.39, 0, 0.56, 0.54, 0.6); hem.rotation.x = Math.PI / 2; hips.add(hem); }
    // 寬袖：前臂套一個往下張開的白色袖筒，袖口一圈淺藍
    for (const s of ['l', 'r']) { const fa = b['lowerarm' + s]; if (!fa) continue; const sl = mk(new THREE.CylinderGeometry(1, 0.55, 1, 12, 1, true), white, 0, 0.22, 0, 0.2, 0.36, 0.2); fa.add(sl);
      const cuff = mk(GEO.torus, blue, 0, 0.4, 0, 0.2, 0.2, 0.9); cuff.rotation.x = Math.PI / 2; fa.add(cuff); }
    // 冰晶藍的劍：淺藍纏柄、銀色護手、護手中間一顆藍寶石，劍身半透明的冰藍
    if (b.handslotr) { const sw = mqBladeParts(); sw.position.set(0, 0.033, 0); sw.traverse(o => { o.castShadow = true; }); b.handslotr.add(sw); } },
});
