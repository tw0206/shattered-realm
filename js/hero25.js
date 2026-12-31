'use strict';
// ================= 第 25 位英雄：恆風聖羽·柳風（改版《天興四俠》）=================
// 設計稿：下一版_天興四俠_設計稿.md 第三節。這支在 hero24.js 之後載入。
// 核心：詠唱型大範圍法師。Q、W、R 要先站著詠唱（被暈、自己移動就取消，不扣魔力、不進冷卻），E 是被動，縮短詠唱。
// 火之標記、冰之標記是他自己的一套（不跟凍傷互通）：同一隻敵人身上兩個都有就「冰火爆」，炸傷牠和周圍的敵人，兩個標記一起清掉。

// ---------- 資料 ----------
HEROES.liufeng = { name: TR('恆風聖羽·柳風'), short: TR('風'), realm: TR('蒼玄'), role: TR('法師・遠程'), color: '#5fd3b0',
  desc: TR('水、火、聖、魔四氣集於一身的少年，為了調和體內互相衝突的四氣，拜入天興門修習〈太和清興訣〉。每一招都要先詠唱，放出來卻是一大片：火球留下火海、冰球射出冰矛，火之標記與冰之標記碰在一起就會爆炸。'),
  base: { hp: 416, mp: 380, dmg: 26, armor: 1.2, atkInt: 1.5, range: 7.5, speed: 5.2, hpReg: 1.3, mpReg: 1.6 }, grow: { hp: 54, mp: 36, dmg: 2.6, armor: 0.3 }, proj: 0xa8f4dc, projShape: 'lfwind',
  skills: ['lf_fire', 'lf_ice', 'lf_calm', 'lf_palm'], build: ['orb', 'ring', 'cdstone', 'sagetome', 'boots', 'starcrown', 'gem', 'bulwark', 'book_blink'] };
Object.assign(HERO_ATTR, { liufeng: { pri: 'int', str: [15, 1.5], agi: [14, 1.3], int: [28, 3.3] } });
HEROES.liufeng.attr = HERO_ATTR.liufeng; HEROES.liufeng.pri = 'int'; HERO_KEYS.push('liufeng');

// 要調整強度改這裡（傷害都另外加攻擊力的幾成，見 qMul 這類）
const LF = {
  chant: { lf_fire: 1, lf_ice: 1, lf_palm: 2 },                                                       // 詠唱幾秒
  qLen: 26, qW: 2.2, qSpd: 17, q: L => 110 + 85 * L, qMul: 0.5, qBoomR: 9, qBoom: L => 80 + 60 * L, qSeaT: 4, qSea: L => 20 + 15 * L, qSeaW: 10.5, qAwSeaT: 7, qAwBoomR: 12,   // Q 火球：長、寬、速度、穿透傷害、爆炸、火海（每秒）
  wNovaR: 15, wNova: L => 60 + 40 * L, wSlow: 0.3, wSlowT: 2, wLen: 24, wT: 4, wGap: 0.25, wN: 6, wAwN: 10, wSpear: L => 35 + 25 * L, wMul: 0.2, wSpearLen: 13.5, wSpearSpd: 20, wEndN: 24, wAwSlow: 0.25,   // W 冰：寒氣、冰球、冰矛
  eCut: L => 0.1 + 0.1 * L, eAwCut: 0.1,                                                       // E 太和清興訣：詠唱縮短幾成（詠唱完回魔已拿掉：火力強，魔力要靠專屬武器撐）
  rLen: 18, rW: 4.5, rSpd: 16, rGap: 0.5, rRe: 0.25, rSize: 1.5, r: L => 200 + 150 * L, rMul: 0.8, rBoomR: 13.5, rBoom: L => 250 + 150 * L, rOrbLen: 8, rOrbR: 3, rOrbW: 2.7, rOrbPierce: 0.5, rOrb: L => 150 + 100 * L, rPush: 3, rWeak: 0.3, rWeakT: 5, rIceSlow: 0.4, rAwR: 18,   // R 怒流四源掌
  markT: 6, boomR: 3.5, boom: lv => 120 + 18 * lv, boomMul: 0.8, boomGap: 1,                          // 火、冰標記；冰火爆（英雄等級）
  boomSeaR: 2.5, boomSeaT: 3, boomFrost: 1, boomChainN: 3, boomChainR: 7, boomChainMul: 0.5,           // 冰火爆的覺醒追加：Q 覺醒留火海、W 覺醒疊凍傷、E 覺醒連鎖（只打單體）
  sigP: 0.5, sigRegen: 2, sigMark: 2,                                                                // 專屬武器：普攻掛標記的機率、魔力 0 時回魔多幾倍、標記時間倍數
};
const isLf = u => !!u && u.kind === 'hero' && u.key === 'liufeng';
const LF_FIRE = 0xff7a2e, LF_FIRE2 = 0xffc060, LF_ICE = 0x7fd6ff, LF_ICE2 = 0xe6f8ff, LF_HOLY = 0xfad68a, LF_DARK = 0x7a2ec8, LF_WIND = 0x5fd3b0;
const LF_SK = ['lf_fire', 'lf_ice', 'lf_calm', 'lf_palm'];
const lfELv = h => (h.skillLv && h.skillLv[2]) || 0;

// ---------- 普攻：一把打開的紙扇平平地旋轉飛出去，外圈兩道風 ----------
// 有專屬武器時，這一扇要掛火標就是橘紅、掛冰標就是冰藍（LF_SHOT 由下面的 spawnProj 先決定好）
let LF_SHOT = null;
const LF_SHOT_COL = { fire: [LF_FIRE, 0xff3a08], ice: [LF_ICE, 0x1a80ff] };
// 每種顏色的扇子只做一次，之後複製（共用材質，不會每一扇都多一份）
const LF_FAN_PROJ = {};
function lfFanProj(kind) { if (!LF_FAN_PROJ[kind]) { const f = lfFan(1);
    // 火、冰的扇面用不受光的純色（受光的會被亮光洗成米白），一眼看得出顏色
    if (kind !== 'wind') f.children[0].material = new THREE.MeshBasicMaterial({ color: kind === 'fire' ? 0xff5a1a : 0x3a98ff, side: THREE.DoubleSide });
    f.traverse(o => { o.userData.noGlow = true; o.castShadow = false; }); LF_FAN_PROJ[kind] = f; }
  return LF_FAN_PROJ[kind].clone(); }
SHAPES.lfwind = () => { const col = (LF_SHOT_COL[LF_SHOT] || [LF_WIND])[0], g = new THREE.Group(), spin = new THREE.Group();
  const fan = lfFanProj(LF_SHOT || 'wind'); fan.rotation.x = -Math.PI / 2; fan.scale.setScalar(1.4); spin.add(fan);
  for (let i = 0; i < 2; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(1.05 + i * 0.18, 1.2 + i * 0.18, 20, 1, i * Math.PI, 2.4), fxMat(col, 0.75)); m.geometry.userData.fx = true; m.rotation.x = -Math.PI / 2; if (i) m.material.blending = THREE.NormalBlending; spin.add(m); }
  g.add(spin); const gl = new THREE.Sprite(glowMat(col, 0.35)); gl.scale.set(1.8, 1.8, 1); g.add(gl);
  // 投射物會一直朝目標轉，所以扇子的自轉（繞上下軸平平地轉）在畫之前自己設
  spin.children[1].onBeforeRender = () => { spin.rotation.y = G.t * 14; };
  return g; };

// ---------- 火之標記、冰之標記、冰火爆 ----------
// 頭上一個小火焰／小冰晶（程式畫的圖，之後可以換 Gemini 的圖）
const LF_FIRE_TEX = canvasTex(64, 64, (c, w) => { c.translate(w / 2, w / 2 + 6); c.shadowColor = '#ff7a2e'; c.shadowBlur = 10;
  const g = c.createLinearGradient(0, -26, 0, 20); g.addColorStop(0, '#fff2b0'); g.addColorStop(0.5, '#ff9a3a'); g.addColorStop(1, '#e8401a'); c.fillStyle = g;
  c.beginPath(); c.moveTo(0, -28); c.bezierCurveTo(14, -12, 20, 0, 16, 10); c.bezierCurveTo(12, 20, -12, 20, -16, 10); c.bezierCurveTo(-20, 0, -10, -6, -4, -14); c.bezierCurveTo(-2, -6, 4, -6, 0, -28); c.fill();
  c.fillStyle = '#fff6d0'; c.beginPath(); c.ellipse(0, 8, 6, 9, 0, 0, 7); c.fill(); });
const LF_ICE_TEX = canvasTex(64, 64, (c, w) => { c.translate(w / 2, w / 2); c.shadowColor = '#7fd6ff'; c.shadowBlur = 10;
  const g = c.createLinearGradient(0, -26, 0, 26); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#5ab8ee'); c.fillStyle = g; c.strokeStyle = '#e6f8ff'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(0, -27); c.lineTo(12, -6); c.lineTo(8, 22); c.lineTo(0, 27); c.lineTo(-8, 22); c.lineTo(-12, -6); c.closePath(); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(0, -27); c.lineTo(0, 27); c.moveTo(-12, -6); c.lineTo(12, -6); c.stroke(); });
const LF_FIRE_SP = new THREE.SpriteMaterial({ map: LF_FIRE_TEX, transparent: true, depthTest: false }), LF_ICE_SP = new THREE.SpriteMaterial({ map: LF_ICE_TEX, transparent: true, depthTest: false });
const LF_MARKED = new Set();
const lfFireOn = u => !!(u && u.alive && u.lfFire > G.t), lfIceOn = u => !!(u && u.alive && u.lfIce > G.t);
// 掛標記（kind＝'fire' 或 'ice'）；回傳 true＝這一下引發了冰火爆
function lfMark(u, kind, h) {
  if (!u || !u.alive || u.team !== 'enemy' || u.invuln || u.kind === 'tower' || u.kind === 'core') return false;
  const raw = RAW(h), T = LF.markT * (raw && raw.flags && raw.flags.liufeng ? LF.sigMark : 1);
  if (kind === 'fire') u.lfFire = G.t + T; else u.lfIce = G.t + T;
  u.lfSrc = raw; LF_MARKED.add(u);
  if (lfFireOn(u) && lfIceOn(u) && !(u.lfBoomT > G.t)) { lfBoom(u, raw); return true; }
  return false; }
// 冰火爆：牠和周圍的敵人受到傷害，牠身上的兩個標記一起清掉
function lfBoom(u, h) { u.lfBoomT = G.t + LF.boomGap; u.lfFire = 0; u.lfIce = 0; const x = u.x, z = u.z;
  const dmg = LF.boom(h ? h.level || 1 : 1) + LF.boomMul * (h ? getDmg(h) : 0), awW = h && rgAw(h, 'lf_ice'), hit = enemiesInRadius(x, z, LF.boomR);
  for (const e of hit) { damage(h || u, e, dmg, true); if (awW && typeof frost === 'function') frost(e, LF.boomFrost, h); }
  // Q 覺醒：原地留一小片火海（打在怪堆裡會一片疊一片）
  if (h && rgAw(h, 'lf_fire')) lfSea(h, Math.max(1, h.skillLv[0] || 1), x, z, null, null, LF.boomSeaR, LF.boomSeaT);
  // E 覺醒：往附近的敵人一隻接一隻連鎖過去，每一跳只打那一隻、傷害一半
  if (h && rgAw(h, 'lf_calm')) { const got = new Set(hit); let px = x, pz = z;
    for (let i = 0; i < LF.boomChainN; i++) { let t = null, bd = LF.boomChainR * LF.boomChainR; for (const e of enemiesInRadius(px, pz, LF.boomChainR)) { if (got.has(e)) continue; const d = dist2(e.x, e.z, px, pz); if (d < bd) { bd = d; t = e; } }
      if (!t) break; got.add(t); const ax = px, az = pz; rgLater(0.08 * (i + 1), () => { if (!t.alive) return; fxBeam(V3(ax, 1.3, az), V3(t.x, 1.2, t.z), i % 2 ? LF_ICE : LF_FIRE, 0.25, 0.12); damage(h, t, dmg * LF.boomChainMul, true); if (awW && typeof frost === 'function') frost(t, LF.boomFrost, h); if (FX.length < 225) fxBurst(t.x, 1.1, t.z, i % 2 ? LF_ICE2 : LF_FIRE2, 5, 4, 0.14, 0.3); });
      px = t.x; pz = t.z; } }
  if (u.onScreen !== false && FX.length < 230) { fxRing(x, z, LF.boomR, LF_FIRE, 0.45); fxRing(x, z, LF.boomR * 0.8, LF_ICE, 0.5, 0.25); fxBurst(x, 1.1, z, LF_FIRE2, 14, 8, 0.22, 0.45); fxBurst(x, 1.1, z, LF_ICE2, 14, 8, 0.2, 0.45);
    lfWave(x, z, LF.boomR * 1.1, lfWaveTex('fire'), 0.55); rgLater(0.08, () => lfWave(x, z, LF.boomR * 0.85, lfWaveTex('ice'), 0.5)); fxPillar(x, z, LF_FIRE2, LF.boomR * 0.35, 5, 0.35); G.shake = Math.max(G.shake, 0.15); }
  sfx('lf_boom'); }
// 頭上的標記圖：火在左、冰在右；兩個都沒了就收掉
function lfMarkSync() { for (const u of LF_MARKED) { const f = lfFireOn(u), i = lfIceOn(u);
  if (!f && !i) { for (const k of ['lfFs', 'lfIs']) if (u[k]) { scene.remove(u[k]); u[k] = null; } LF_MARKED.delete(u); continue; }
  const y = (u.height || 2) + 0.75 + (u.frostN > 0 || u.frozenT > 0 ? 0.5 : 0);
  for (const [k, on, mat, dx] of [['lfFs', f, LF_FIRE_SP, f && i ? -0.32 : 0], ['lfIs', i, LF_ICE_SP, f && i ? 0.32 : 0]]) {
    if (on && !u[k]) { u[k] = new THREE.Sprite(mat); u[k].scale.set(0.55, 0.55, 1); u[k].renderOrder = 5; scene.add(u[k]); }
    else if (!on && u[k]) { scene.remove(u[k]); u[k] = null; }
    if (u[k]) { const b = 1 + Math.sin(G.t * 6 + dx * 4) * 0.06; u[k].scale.set(0.55 * b, 0.55 * b, 1); u[k].position.set(u.x + dx * Math.cos(CAM.yaw || 0), y, u.z - dx * Math.sin(CAM.yaw || 0)); } } } }
function lfMarkClear() { for (const u of LF_MARKED) for (const k of ['lfFs', 'lfIs']) if (u[k]) { scene.remove(u[k]); u[k] = null; } LF_MARKED.clear(); }

// ---------- 詠唱 ----------
// 按下 Q／W／R 時不扣魔力、不進冷卻，先站著詠唱；詠唱完才真的施放（扣魔力、進冷卻）。
// 被暈、魅惑、驚嚇、倒下就打斷；玩家自己按移動、攻擊也算取消（E 覺醒後可以邊走邊唸，移動不會取消）。
const LF_BREAK = new Set(['drcharm', 'fear']);
const lfChantT = (h, sid) => LF.chant[sid] * Math.max(0.2, 1 - (lfELv(h) ? LF.eCut(lfELv(h)) : 0) - (rgAw(h, 'lf_calm') ? LF.eAwCut : 0));
// 頭上的詠唱進度條：底是暗色、前面是四色漸層，永遠面向鏡頭
const LF_BAR_TEX = canvasTex(128, 8, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#ff7a2e'); g.addColorStop(0.35, '#7fd6ff'); g.addColorStop(0.7, '#fad68a'); g.addColorStop(1, '#8a40d8'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
// 詠唱時身邊繞的光球：R 四氣合一是四顆；Q、W 各是三種氣勁的組合（Q 火＋聖＋魔「毀神滅魔」、W 冰＋聖＋魔「凍日凝月」）
const LF_CHANT_ORBS = { lf_fire: [LF_FIRE, LF_HOLY, LF_DARK], lf_ice: [LF_ICE, LF_HOLY, LF_DARK], lf_palm: [LF_FIRE, LF_ICE, LF_HOLY, LF_DARK] };
function lfChantStart(h, slot, sk, L, x, z) { const sid = slotSkill(h, slot), T = lfChantT(h, sid), cols = LF_CHANT_ORBS[sid] || LF_CHANT_ORBS.lf_palm;
  const g = new THREE.Group(), bg = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.16), new THREE.MeshBasicMaterial({ color: 0x0c1418, transparent: true, opacity: 0.75, depthTest: false })),
    fill = new THREE.Mesh(new THREE.PlaneGeometry(1.52, 0.1), new THREE.MeshBasicMaterial({ map: LF_BAR_TEX, transparent: true, depthTest: false }));
  bg.material.userData.fx = fill.material.userData.fx = bg.geometry.userData.fx = fill.geometry.userData.fx = true; bg.renderOrder = 6; fill.renderOrder = 7; fill.position.z = 0.001; g.add(bg, fill);
  const orbs = cols.map(c => { const s = new THREE.Sprite(glowMat(c, 0.95)); g.add(s); return s; });
  h.lfCh = { slot, sk, L, x, z, t: T, T, g, fill, orbs, cols, ang: 0 }; h.order = null; h.target = null; h.anchor = { x: h.x, z: h.z }; h.moving = false; h.loopAnim = 'Spellcast_Long'; h.reqAnim = 'Spellcast_Raise';
  scene.add(g); lfChantSync(h, 0); sfx('lf_chant'); }
function lfChantEnd(h) { const c = h.lfCh; if (!c) return; h.lfCh = null; h.loopAnim = null; if (!h.order) h.anchor = { x: h.x, z: h.z }; scene.remove(c.g); disposeObj(c.g); }
function lfChantSync(h, dt) { const c = h.lfCh; if (!c) return; const k = 1 - Math.max(0, c.t) / c.T, y = (h.height || 2.4) + 1.1;
  c.g.position.set(h.x, 0, h.z); const bq = camera.quaternion;
  for (const m of [c.g.children[0], c.fill]) { m.position.set(0, y, m === c.fill ? 0.001 : 0); m.quaternion.copy(bq); }
  c.fill.scale.x = Math.max(0.001, k); c.fill.position.x = 0; c.fill.translateX(-0.76 * (1 - k));
  c.ang += dt * (3 + k * 9); const r = 1.6 - k * 0.7, n = c.orbs.length;
  c.orbs.forEach((s, i) => { const a = c.ang + i * Math.PI * 2 / n; s.position.set(Math.cos(a) * r, 0.6 + k * 1.3 + Math.sin(c.ang * 2 + i) * 0.1, Math.sin(a) * r); s.scale.setScalar(0.8 + k * 0.6); }); }
// 每一格：倒數、檢查打斷；唸完就施放
function lfChantStep(h, dt) { const c = h.lfCh; if (!c) return false;
  if (!h.alive || h.stunT > 0 || (h.buffs.length && h.buffs.some(b => LF_BREAK.has(b.id))) || G.state === 'over') { lfChantEnd(h); if (h.isPlayer && h.alive) msg(TR('詠唱被打斷了（不扣魔力、不進冷卻）'), 'sm bad'); return false; }
  const aw = rgAw(h, 'lf_calm');
  // 開始詠唱時已清掉舊指令；之後玩家再下移動、攻擊指令才取消詠唱（覺醒後可以邊走邊唸）。電腦詠唱時不會再下指令，只看玩家
  if (!aw && h.isPlayer && h.order && h.order.type !== 'hold') { lfChantEnd(h); if (h.isPlayer) msg(TR('取消詠唱'), 'sm'); return false; }
  c.t -= dt; if (Math.random() < dt * 12 && FX.length < 220) { const a = Math.random() * 6.283, d = Math.random() * 1.6, cs = c.cols; fxBurst(h.x + Math.cos(a) * d, 0.3, h.z + Math.sin(a) * d, cs[(Math.random() * cs.length) | 0], 2, 2.5, 0.12, 0.5); }
  if (c.t > 0) return !aw;
  lfChantEnd(h);
  const sk = c.sk, L = c.L, slot = c.slot;
  if (h.mp < lvOf(sk.mana, L)) { if (h.isPlayer) msg(TR('魔力不足'), 'sm bad'); return false; }
  h.lfGo = true; try { h.faceT = h.face = Math.atan2(c.x - h.x, c.z - h.z); doCast(h, slot, sk, L, c.x, c.z); } finally { h.lfGo = false; }
  return false; }
{ const _dc = doCast;
  doCast = function (h, slot, sk, L, x, z) {
    const sid = slotSkill(h, slot);
    if (isLf(h) && LF.chant[sid] && !h.lfGo && G.heroes.includes(h)) { h.order = null; h.target = null; lfChantStart(h, slot, sk, L, x, z); return; }
    return _dc.apply(this, arguments); }; }
{ const _tc = tryCast;
  tryCast = function (h, slot, x, z) {
    if (h && h.lfCh) return TR('詠唱中');
    const sid = slotSkill(h, slot);
    if (isLf(RAW(h)) && sid === 'lf_calm') {
      // E 是被動；技能展示時改成連放 Q（看得出詠唱變快）
      if (G.state === 'demo') { const f = units.filter(isFoe).sort((a, b) => dist(h, a) - dist(h, b))[0]; if (f && h.skillLv[0] > 0) { h.cds[0] = 0; return _tc(h, 0, f.x, f.z); } return null; }
      return slotLv(h, slot) <= 0 ? TR('尚未學習這個技能') : TR`${SK[sid].name}是被動技能，不需要施放`; }
    return _tc.apply(this, arguments); }; }
{ const _hu = heroUpdate;
  heroUpdate = function (h, dt) {
    if (h.lfCh && lfChantStep(h, dt)) { const cr = dt * (1 + (h.buffs.length ? buffSum(h, 'cdRate') : 0)); for (let i = 0; i < 5; i++) if (h.cds[i] > 0) h.cds[i] -= cr; h.moving = false; h.target = null; return; }
    return _hu.apply(this, arguments); }; }

// ---------- 共用：地上的火海 ----------
// 一段火海（從 (x0,z0) 到 (x1,z1)、寬 w）或一圈火海（x1 為 null、半徑 w）；每 0.5 秒燒一次
const LF_SEAS = [];
// 火海貼地的一點火光：中間亮黃、往外橘紅、邊緣透明（圓的，不會有方邊）
// （火海比光球早定義，所以這裡先放一個一樣的讀圖小工具）
const lfGemEarly = (k, fb) => { if (typeof LF_GEM === 'undefined' || !LF_GEM[k]) return fb; const t = new THREE.TextureLoader().load(LF_GEM[k]); t.encoding = THREE.sRGBEncoding; return t; };
const LF_FIRE_PATCH = canvasTex(64, 64, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(255,220,140,1)'); g.addColorStop(0.45, 'rgba(255,120,40,.8)'); g.addColorStop(1, 'rgba(200,40,10,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); });
// 柔和的一團光霧（火苗、拖尾、爆炸都用它，顏色用材質上）：幾團圓光疊成不規則的形狀
const LF_PUFF_TEX = canvasTex(64, 64, (c, w) => { const blob = (x, y, r, a) => { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
  blob(32, 32, 30, 0.85); for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3; blob(32 + Math.cos(a) * 11, 32 + Math.sin(a) * 11, 17, 0.45); } });
// 一段火海（從 (x0,z0) 到 (x1,z1)、半寬 w）或一圈火海（x1 為 null、半徑 w）；每 0.5 秒燒一次。
// 地上鋪一點一點的圓形火光（約 50% 透明），位置、大小、顏色都隨機，才不會排成一條條的線。
// rev＝火球飛完這段要幾秒：每一點在火球經過時從路中間冒出來，再往兩邊擴散，所以火球後面是「人」字形一路張開
const LF_FIRE_PATCH_GEM = lfGemEarly('fire_patch', LF_FIRE_PATCH), LF_SEA_COLS = LF_FIRE_PATCH_GEM === LF_FIRE_PATCH ? [0xffc050, 0xff9a28, 0xff7a18, 0xf05a10, 0xd83a08, 0xb82a06] : [0xffffff, 0xffe8c8, 0xffd0a0, 0xffb888, 0xff9c70, 0xe88060];
function lfSea(hp, L, x0, z0, x1, z1, w, T, rev) { rev = rev || 0; const g = new THREE.Group(), seg = x1 === null, len = seg ? 0 : Math.hypot(x1 - x0, z1 - z0), pats = [];
  const ux = seg ? 0 : (x1 - x0) / len, uz = seg ? 0 : (z1 - z0) / len;
  const add = (d, side, at, s) => { const i = pats.length, m = new THREE.Mesh(PLANE_GEO, fxMat(LF_SEA_COLS[(Math.random() * LF_SEA_COLS.length) | 0], 0.5, LF_FIRE_PATCH_GEM)); if (Math.random() < 0.5) m.material.blending = THREE.NormalBlending;
    m.rotation.x = -Math.PI / 2; m.rotation.z = rand(0, 6.28); m.scale.setScalar(s); g.add(m); pats.push({ m, ph: rand(0, 6.28), s, at, d, side, op: rand(0.7, 1), y: 0.08 + (i % 50) * 0.001 }); };
  if (seg) { const n = Math.min(60, Math.ceil(w * w * 1.2) + 4); for (let i = 0; i < n; i++) { const an = rand(0, 6.283), r = Math.sqrt(Math.random()) * w * 0.85; add(Math.cos(an) * r, Math.sin(an) * r, 0, rand(0.9, 2.1) * Math.min(1, w / 2)); } }
  else { const n = Math.min(300, Math.ceil(len * w * 0.85) + 6);
    // 越靠中間越密、越大；兩邊稀一點、小一點，邊緣自然散開
    for (let i = 0; i < n; i++) { const k = Math.random(), e = Math.random() * 2 - 1, side = Math.sign(e) * Math.pow(Math.abs(e), 0.9) * w * 0.95;
      add(k * len + rand(-0.8, 0.8), side, rev * k, rand(1.3, 2.6) * (1 - Math.abs(side) / w * 0.25)); } }
  const sea = { hp, L, x0, z0, x1, z1, w, tick: 0, t0: G.t, rev }; LF_SEAS.push(sea);
  addFx(g, T + rev, (f, k, dt) => { const t = f.t, D = T + rev;
    for (const p of pats) { const age = t - p.at, op = age < 0 ? 0 : Math.min(1, age / 0.15) * Math.max(0, Math.min(1, (D - t) / 0.8)); p.m.visible = op > 0; if (!p.m.visible) continue;
      // 從路中間往兩邊擴散（0.7 秒張到最開，前面快、後面慢）
      const sp = seg ? 1 : 1 - Math.pow(1 - Math.min(1, age / 0.7), 2), sd = p.side * sp;
      if (seg) p.m.position.set(x0 + p.d * (0.3 + 0.7 * Math.min(1, age / 0.3)), p.y, z0 + p.side * (0.3 + 0.7 * Math.min(1, age / 0.3)));
      else p.m.position.set(x0 + ux * p.d - uz * sd, p.y, z0 + uz * p.d + ux * sd);
      p.m.material.opacity = 0.5 * p.op * op * (0.75 + 0.25 * Math.sin(G.t * 9 + p.ph)); p.m.scale.setScalar(p.s * Math.min(1, 0.4 + Math.max(0, age) / 0.25) * (0.92 + 0.08 * Math.sin(G.t * 7 + p.ph))); }
    if (Math.random() < (dt || 0.016) * (seg ? 8 : len * 2) && FX.length < 200) { const q = pats[(Math.random() * pats.length) | 0]; if (!q.m.visible) return; const p = q.m.position; fxBurst(p.x, 0.3, p.z, LF_FIRE2, 2, 2.5, 0.12, 0.5); } },
    () => { const i = LF_SEAS.indexOf(sea); if (i >= 0) LF_SEAS.splice(i, 1); });
  return sea; }
function lfSeaUpdate(dt) { for (const s of LF_SEAS) { if ((s.tick -= dt) > 0) continue; s.tick = 0.5; const h = RAW(s.hp), per = LF.qSea(s.L) * 0.5;
  if (s.x1 === null) { for (const e of enemiesInRadius(s.x0, s.z0, s.w)) damage(s.hp, e, per, true); continue; }
  const kk = s.rev ? Math.min(1, (G.t - s.t0) / s.rev) : 1, dx = (s.x1 - s.x0) * kk, dz = (s.z1 - s.z0) * kk, l2 = dx * dx + dz * dz || 1;
  for (const e of units) if (isFoe(e)) { const k = clamp(((e.x - s.x0) * dx + (e.z - s.z0) * dz) / l2, 0, 1), px = s.x0 + dx * k, pz = s.z0 + dz * k, rr = s.w + e.radius; if (dist2(e.x, e.z, px, pz) < rr * rr) damage(s.hp, e, per, true); } } }

// 一顆發光的球（R 的火、冰、聖、魔四顆小球）：從中心往外發光的圓（白芯 → 淺色 → 本色 → 深色，邊緣柔柔淡出），不畫固定方向的反光，外面一圈同色光暈
const LF_BALL_TEX = {};
function lfBallTex(col) { if (LF_BALL_TEX[col]) return LF_BALL_TEX[col]; const k = (LF_ORBS.find(o => o[1] === col) || ['fire'])[0], [a, b, c] = LF_WAVE_PAL[k];
  const t = canvasTex(128, 128, (cx, w) => { const m = w / 2, g = cx.createRadialGradient(m, m, 0, m, m, m - 2);
    g.addColorStop(0, `rgba(${a},1)`); g.addColorStop(0.3, `rgba(${b},1)`); g.addColorStop(0.62, `rgba(${c},.85)`); g.addColorStop(0.82, `rgba(${c},.35)`); g.addColorStop(1, `rgba(${c},0)`); cx.fillStyle = g; cx.fillRect(0, 0, w, w); });
  t.encoding = THREE.sRGBEncoding; return LF_BALL_TEX[col] = t; }
const LF_ORB_GEM = {};
function lfOrbGem(k) { if (k in LF_ORB_GEM) return LF_ORB_GEM[k]; const t = k === 'fire' ? LF_FIREBALL_GEM : k === 'ice' ? LF_ICEBALL_GEM : lfGem(k + 'ball', null);
  return LF_ORB_GEM[k] = (t && t !== LF_FIREBALL_TEX && t !== LF_ICEBALL_TEX) ? t : null; }
function lfBall(col, core, r) { const g = new THREE.Group(); lfSpr(g, GLOW_TEX, r * 2.4, 0.3, THREE.AdditiveBlending, col);
  const gk = (LF_ORBS.find(o => o[1] === col) || ['fire'])[0], gt = lfOrbGem(gk);
  // 有 Gemini 的圖：整顆用圖、慢慢轉；不疊程式畫的亮光
  if (gt) { const b = lfSpr(g, gt, r * 1.9, 1, THREE.NormalBlending), ph = Math.random() * 6.28; b.material.toneMapped = false; b.userData.noGlow = true; b.renderOrder = 2;
    b.onBeforeRender = () => { const t = G.t + ph, s = 1 + Math.sin(t * 9) * 0.04; b.material.rotation = t * (gk === 'fire' ? 2.5 : 0.8); b.scale.set(r * 1.9 * s, r * 1.9 * s, 1); };
    g.userData.sh = b; return g; }
  // 球本身一般畫法、不加泛光、不套電影色調，漸層才不會被洗白
  const b = lfSpr(g, lfBallTex(col), r * 1.6, 1, THREE.NormalBlending); b.material.toneMapped = false; b.userData.noGlow = true; b.renderOrder = 2;
  // 球裡兩團不規則的亮光反方向轉、忽大忽小，看起來是一團在流動的氣，而不是一張固定的圖
  const k = (LF_ORBS.find(o => o[1] === col) || ['fire'])[0], lc = new THREE.Color(`rgb(${LF_WAVE_PAL[k][0]})`), ph = Math.random() * 6.28;
  const sw = [0, 1].map(i => { const p = lfSpr(g, LF_PUFF_TEX, r * (1 - i * 0.25), i ? 0.9 : 0.6, THREE.NormalBlending, i ? 0xffffff : lc.getHex()); p.userData.noGlow = true; p.renderOrder = 3; return p; });
  b.onBeforeRender = () => { const t = G.t * 1 + ph, s = 1 + Math.sin(t * 9) * 0.05; b.scale.set(r * 1.6 * s, r * 1.6 * s, 1);
    sw.forEach((p, i) => { const q = r * (i ? 0.45 : 0.85) * (1 + Math.sin(t * (6 + i * 3) + i) * 0.18); p.material.rotation = (i ? -1 : 1) * t * (4 + i * 2); p.scale.set(q * 1.15, q * 0.85, 1); p.position.set(Math.cos(t * 5 + i * 3) * r * 0.2, Math.sin(t * 5 + i * 3) * r * 0.2, 0.05); }); };
  g.userData.sh = b; return g; }

// 拖尾：一團團柔和的光霧，生出來後慢慢變大、變色、變淡、往上飄；放在 root 底下，跟著特效一起清掉
const LF_TC = new THREE.Color();
const LF_TRAIL_FIRE = [0xffb040, 0xff6a10, 0xc82808, 0x3a1410];
function lfTrail(root) { const L = [];
  return { add(x, y, z, cols, s, life, normal) { const m = new THREE.SpriteMaterial({ map: LF_PUFF_TEX, color: cols[0], transparent: true, depthWrite: false, blending: normal ? THREE.NormalBlending : THREE.AdditiveBlending }); m.userData.fx = true; m.rotation = Math.random() * 6.28;
      const sp = new THREE.Sprite(m); sp.position.set(x, y, z); sp.scale.set(s, s, 1); root.add(sp); L.push({ sp, t: 0, life, s, cols, vy: rand(0.5, 1.5) }); },
    step(dt) { for (let i = L.length - 1; i >= 0; i--) { const p = L[i], m = p.sp.material; p.t += dt; const k = p.t / p.life;
      if (k >= 1) { root.remove(p.sp); m.dispose(); L.splice(i, 1); continue; }
      const c = p.cols, q = k * (c.length - 1), j = Math.min(c.length - 2, q | 0); m.color.setHex(c[j]).lerp(LF_TC.setHex(c[j + 1]), Math.min(1, q - j));
      m.opacity = (1 - k) * Math.min(1, k / 0.1) * 0.9; m.rotation += dt; const s = p.s * (1 + k * 0.8); p.sp.scale.set(s, s, 1); p.sp.position.y += p.vy * dt; } } }; }

// 火球的圖：白熱的芯往外變黃、橘、紅，外圈一圈不規則的火舌（轉起來像在翻滾）
const LF_FIREBALL_TEX = canvasTex(128, 128, (c, w) => { const m = w / 2;
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + Math.sin(i * 7.3) * 0.2, d = 30 + (i * 37 % 11), r = 14 + (i * 53 % 9), x = m + Math.cos(a) * d, y = m + Math.sin(a) * d, g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,110,20,.85)'); g.addColorStop(0.6, 'rgba(210,40,8,.45)'); g.addColorStop(1, 'rgba(160,20,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  const g = c.createRadialGradient(m, m, 0, m, m, 44); g.addColorStop(0, '#fff0b8'); g.addColorStop(0.14, '#ffc850'); g.addColorStop(0.4, '#ff7a14'); g.addColorStop(0.7, '#e03a08'); g.addColorStop(0.88, 'rgba(170,24,0,.9)'); g.addColorStop(1, 'rgba(200,40,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(m, m, 44, 0, 7); c.fill(); });
// 冰球的圖：中間偏左上白亮，往外漸層到冰藍、深藍，邊緣柔柔地淡出透明（沒有硬邊，才不會像貼紙）
const LF_ICEBALL_TEX = canvasTex(128, 128, (c, w) => { const m = w / 2, R = 62;
  const g = c.createRadialGradient(m - 10, m - 12, 2, m, m, R); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.2, 'rgba(216,246,255,1)'); g.addColorStop(0.45, 'rgba(111,202,255,.95)'); g.addColorStop(0.68, 'rgba(36,118,232,.85)'); g.addColorStop(0.85, 'rgba(20,70,190,.45)'); g.addColorStop(1, 'rgba(10,40,140,0)');
  c.fillStyle = g; c.fillRect(0, 0, w, w); });
// Gemini 畫的特效貼圖（js/lf_tex.js 內嵌成 data URI，雙擊 index.html 也讀得到）；沒有就用上面程式畫的
const lfGem = lfGemEarly;
const LF_FIREBALL_GEM = lfGem('fireball', LF_FIREBALL_TEX), LF_ICEBALL_GEM = lfGem('iceball', LF_ICEBALL_TEX);
// 彩色光球圖：標成 sRGB、不套電影色調，顏色才不會被沖淡（跟其他英雄的畫布貼圖一樣）
for (const t of [LF_FIREBALL_TEX, LF_ICEBALL_TEX]) t.encoding = THREE.sRGBEncoding;
const LF_TRUE_COL = new Set([LF_FIREBALL_TEX, LF_ICEBALL_TEX, LF_FIREBALL_GEM, LF_ICEBALL_GEM]);
// 貼地飛的球：不跟地面比深度，球的下半部才不會被地面切掉
const lfLow = g => { g.traverse(o => { if (o.material) o.material.depthTest = false; }); return g; };
const lfSpr = (g, tex, s, op, blend, col) => { const m = new THREE.SpriteMaterial({ map: tex, color: col === undefined ? 0xffffff : col, transparent: true, opacity: op, depthWrite: false, blending: blend }); m.userData.fx = true; if (LF_TRUE_COL.has(tex)) m.toneMapped = false; const p = new THREE.Sprite(m); p.scale.set(s, s, 1); g.add(p); return p; };
// Q 的大火球：外圈光暈、兩層火焰圖反方向轉（一層一般畫法保住橘紅、一層疊亮）、白熱的芯
function lfFireBall(r) { const g = new THREE.Group(); lfSpr(g, GLOW_TEX, r * 3.2, 0.3, THREE.AdditiveBlending, 0xff4a08);
  const a = lfSpr(g, LF_FIREBALL_GEM, r * 2.3, 1, THREE.NormalBlending), b = lfSpr(g, LF_FIREBALL_GEM, r * 1.9, 0.6, THREE.NormalBlending); a.userData.noGlow = true; g.userData = { a, b, r }; return g; }
function lfFireTick(g) { const u = g.userData, t = G.t, s = 1 + Math.sin(t * 17) * 0.05; u.a.material.rotation = t * 2.2; u.b.material.rotation = -t * 3.1; u.a.scale.set(u.r * 2.3 * s, u.r * 2.3 * s, 1); u.b.scale.set(u.r * 1.9 / s, u.r * 1.9 / s, 1); }
// W 的大冰球：漸層很強的冰球圖＋外圈冰藍光暈，冰晶繞著球轉
function lfIceBall(r) { const g = new THREE.Group(); lfSpr(g, GLOW_TEX, r * 3, 0.3, THREE.AdditiveBlending, 0x3a98ff);
  const gem = LF_ICEBALL_GEM !== LF_ICEBALL_TEX, ball = lfSpr(g, LF_ICEBALL_GEM, r * (gem ? 2.1 : 1.9), gem ? 1 : 0.92, THREE.NormalBlending), bits = [], mist = []; ball.userData.noGlow = true; ball.userData.sz = gem ? 2.1 : 1.9;
  // 沒有 Gemini 圖時：球裡幾團寒霧慢慢繞著轉，看起來像一團在流動的寒氣
  if (!gem) for (let i = 0; i < 6; i++) { const m = lfSpr(g, LF_PUFF_TEX, r * 0.9, 0.3, THREE.NormalBlending, i % 2 ? 0xd0f0ff : 0x5ab8f8); m.userData.ph = i / 6 * 6.283; m.userData.noGlow = true; m.renderOrder = 3; mist.push(m); }
  for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(GEO.octa, fxMat(i % 2 ? 0x8fdcff : 0x1a6ad8, 0.9)); if (i % 2) m.material.blending = THREE.NormalBlending; m.userData.ph = i / 9 * 6.283; g.add(m); bits.push(m); }
  g.userData = { ball, bits, mist, r }; return g; }
function lfIceTick(g) { const u = g.userData, r = u.r, t = G.t, s = 1 + Math.sin(t * 5) * 0.03; u.ball.scale.set(r * u.ball.userData.sz * s, r * u.ball.userData.sz * s, 1); u.ball.material.rotation = t * 0.5;
  for (const m of u.mist) { const a = m.userData.ph + t * 1.8, rr = r * 0.32; m.position.set(Math.cos(a) * rr, Math.sin(a) * rr, 0.1); m.material.rotation = t + m.userData.ph; }
  for (const m of u.bits) { const a = m.userData.ph, aa = a + t * 2.6, rr = r * 0.88; m.position.set(Math.cos(aa) * rr, Math.sin(aa) * rr, Math.sin(t * 3 + a) * r * 0.15); m.rotation.set(t * 2 + a, t * 3, 0); m.scale.set(r * 0.09, r * 0.2, r * 0.09); } }

// ---------- Q 神魔掌・毀神滅魔人間煉獄：巨大火球穿透一切，身後拖著火海，最遠處爆炸 ----------
function lfFire(hp, L, x, z) { const h = RAW(hp), aw = rgAw(h, 'lf_fire'), a = dirTo(h, x, z, LF.qLen, true), x0 = h.x + a.nx * 0.8, z0 = h.z + a.nz * 0.8, hit = new Set(), w = LF.qW * (aw ? 1.3 : 1);
  // 火球和拖尾都放在 root 底下：火球飛完、爆炸後，拖尾還要燒一下才散
  const root = new THREE.Group(), ball = lfLow(lfFireBall(2.6)), tr = lfTrail(root), fly = LF.qLen / LF.qSpd; root.add(ball); ball.position.set(x0, 1.2, z0); let sp = 0, boom = false;
  addFx(root, fly + 0.6, (f, k, dt) => { dt = dt || 0.016; const t = f.t, d = LF.qLen * Math.min(1, t / fly), cx = x0 + a.nx * d, cz = z0 + a.nz * d;
    ball.position.set(cx, 1.2, cz); ball.visible = t < fly; lfFireTick(ball); tr.step(dt);
    if (t < fly) { if ((sp -= dt) <= 0) { sp = 0.016; for (let i = 0; i < 3; i++) tr.add(cx - a.nx * rand(0.8, 2.2) + rand(-0.6, 0.6), 1.7 + rand(-0.6, 0.6), cz - a.nz * rand(0.8, 1.8) + rand(-0.6, 0.6), LF_TRAIL_FIRE, rand(2.6, 3.8), rand(0.4, 0.6), i > 0); }
      for (const e of enemiesInRadius(cx, cz, w)) if (!hit.has(e)) { hit.add(e); damage(hp, e, LF.q(L) + LF.qMul * getDmg(h), true); lfMark(e, 'fire', h); }
      return; }
    if (boom) return; boom = true; const ex = x0 + a.nx * LF.qLen, ez = z0 + a.nz * LF.qLen, R = aw ? LF.qAwBoomR : LF.qBoomR;
    for (const e of enemiesInRadius(ex, ez, R)) { damage(hp, e, LF.qBoom(L) + LF.qMul * getDmg(h), true); lfMark(e, 'fire', h); }
    // 爆炸：一大團火霧往外翻滾，加一圈衝擊環和火星
    for (let i = 0; i < 22; i++) { const an = rand(0, 6.283), dd = Math.sqrt(Math.random()) * R * 0.7; tr.add(ex + Math.cos(an) * dd, rand(0.6, 2.4), ez + Math.sin(an) * dd, LF_TRAIL_FIRE, rand(2.6, 4.4), rand(0.4, 0.6), i % 2 === 1); }
    fxRing(ex, ez, R, LF_FIRE, 0.5); fxBurst(ex, 1.5, ez, LF_FIRE2, 26, 12, 0.35, 0.6); G.shake = Math.max(G.shake, 0.45); sfx('lf_fireboom');
    if (aw) lfSea(hp, L, ex, ez, null, null, R * 0.8, LF.qAwSeaT); });
  // 火海：火球飛過的整條路
  lfSea(hp, L, x0, z0, x0 + a.nx * LF.qLen, z0 + a.nz * LF.qLen, LF.qSeaW * (aw ? 1.3 : 1), aw ? LF.qAwSeaT : LF.qSeaT, LF.qLen / LF.qSpd);
  sfx('lf_fire'); }

// 冰矛：一根錐子，尖端白亮、往後漸層成冰藍、尾巴深藍（每個頂點各自上色，所有冰矛共用一份）
const LF_SPEAR_GEO = (() => { const g = GEO.cone6.clone(), P = g.attributes.position, C = [], c0 = new THREE.Color(0x1a50c8), c1 = new THREE.Color(0x7fd6ff), c2 = new THREE.Color(0xffffff), c = new THREE.Color();
  for (let i = 0; i < P.count; i++) { const k = P.getY(i) + 0.5; if (k < 0.55) c.copy(c0).lerp(c1, k / 0.55); else c.copy(c1).lerp(c2, (k - 0.55) / 0.45); C.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g; })();
const LF_SPEAR_MAT = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false });

// ---------- W 神魔掌・凍日凝月天地無聲：先爆一圈寒氣，再推出一顆很慢的冰球，球心一直往四周射冰矛 ----------
function lfIce(hp, L, x, z) { const h = RAW(hp), aw = rgAw(h, 'lf_ice'), a = dirTo(h, x, z, LF.wLen, true), x0 = h.x, z0 = h.z, N = aw ? LF.wAwN : LF.wN;
  for (const e of enemiesInRadius(x0, z0, LF.wNovaR)) { damage(hp, e, LF.wNova(L) + LF.wMul * getDmg(h), true); addBuff(e, { id: 'lfSlow', dur: LF.wSlowT, ms: -LF.wSlow }); }
  fxRing(x0, z0, LF.wNovaR, LF_ICE, 0.55); fxRing(x0, z0, LF.wNovaR * 0.7, LF_ICE2, 0.45, 0.3); fxRing(x0, z0, LF.wNovaR * 0.4, 0x1a6ad8, 0.4, 0.2); fxBurst(x0, 1, z0, LF_ICE2, 28, 12, 0.22, 0.55);
  // 冰球和冰矛都放在 root 底下：整組一起移除，冰矛不會因為特效被清掉而留在場上
  const root = new THREE.Group(), ball = lfIceBall(2.6), list = [], tr = lfTrail(root); ball.rotation.y = a.ang; root.add(ball); let gap = 0.05, rot = 0, mt = 0;
  lfLow(ball); ball.position.set(x0 + a.nx, 1.2, z0 + a.nz);
  // 冰矛：從球心往外直直飛，打到第一隻敵人就碎（不追蹤、不穿透）
  const shoot = (bx, bz, n, off) => { for (let i = 0; i < n; i++) { if (list.length > 90) return; const an = off + i / n * 6.283, m = new THREE.Mesh(LF_SPEAR_GEO, LF_SPEAR_MAT); m.scale.set(0.13, 1.3, 0.13); m.rotation.set(Math.PI / 2, 0, 0);
    const p = new THREE.Group(); p.add(m); p.rotation.y = an; p.position.set(bx, 0.9, bz); root.add(p); list.push({ p, x: bx, z: bz, nx: Math.sin(an), nz: Math.cos(an), d: 0 }); } };
  const step = dt => { for (let i = list.length - 1; i >= 0; i--) { const s = list[i]; s.d += dt * LF.wSpearSpd; const x = s.x + s.nx * s.d, z = s.z + s.nz * s.d; s.p.position.set(x, 0.9, z);
    const e = s.d < LF.wSpearLen ? nearestEnemy(x, z, 0.7) : null;
    if (e) { damage(hp, e, LF.wSpear(L) + LF.wMul * getDmg(h), true); lfMark(e, 'ice', h); if (aw) addBuff(e, { id: 'lfSlow2', dur: 1.5, ms: -LF.wAwSlow }); if (FX.length < 215) fxBurst(x, 1.1, z, LF_ICE2, 3, 3, 0.1, 0.25); }
    if (e || s.d >= LF.wSpearLen) { root.remove(s.p); disposeObj(s.p); list.splice(i, 1); } } };
  addFx(root, LF.wT + LF.wSpearLen / LF.wSpearSpd + 0.1, (f, k, dt) => { dt = dt || 0.016; const t = f.t, kk = Math.min(1, t / LF.wT), d = LF.wLen * kk, bx = x0 + a.nx * (1 + d), bz = z0 + a.nz * (1 + d);
    ball.position.set(bx, 1.2, bz); lfIceTick(ball); ball.visible = t < LF.wT + 0.05; tr.step(dt);
    if (t < LF.wT && (mt -= dt) <= 0) { mt = 0.05; tr.add(bx - a.nx * 1.6 + rand(-0.9, 0.9), 1.7 + rand(-0.8, 0.8), bz - a.nz * 1.6 + rand(-0.9, 0.9), [0x9fe0ff, 0x4fa8f0, 0x1a50b0], rand(1.6, 2.4), 0.6, true); }
    if (t < LF.wT && (gap -= dt) <= 0) { gap = LF.wGap; rot += 0.45; shoot(bx, bz, N, rot); sfx('lf_spear'); }
    if (t >= LF.wT && !f.end) { f.end = true; shoot(bx, bz, LF.wEndN, rot); fxRing(bx, bz, 2.5, LF_ICE, 0.4); fxBurst(bx, 1.3, bz, LF_ICE2, 16, 7, 0.2, 0.5); sfx('lf_iceend'); }
    step(dt); },
    () => { list.length = 0; });
  sfx('lf_ice'); }

// ---------- R 神魔掌・怒流四源掌：一掌穿透、爆炸，再往前後左右射出火、冰、聖、魔四顆球 ----------
// R 的四色大光球：火、冰、聖、魔四色在球裡交融，中間白亮，邊緣暗一點有立體感，外圈一圈亮邊
const LF_ORB4_TEX = canvasTex(256, 256, (c, w) => { const m = w / 2, R = 112;
  c.save(); c.beginPath(); c.arc(m, m, R, 0, 7); c.clip();
  c.filter = 'blur(14px)'; const cg = c.createConicGradient(0, m, m);
  [['#ff6a1a', 0], ['#ffb040', 0.12], ['#3aa8ff', 0.25], ['#9ae0ff', 0.37], ['#fad68a', 0.5], ['#fff4d8', 0.62], ['#7a2ec8', 0.75], ['#b070f0', 0.87], ['#ff6a1a', 1]].forEach(([col, t]) => cg.addColorStop(t, col));
  c.fillStyle = cg; c.fillRect(-20, -20, w + 40, w + 40); c.filter = 'none';
  let g = c.createRadialGradient(m, m, 0, m, m, R); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.22, 'rgba(255,255,255,.7)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w);
  g = c.createRadialGradient(m, m, R * 0.6, m, m, R); g.addColorStop(0, 'rgba(10,0,30,0)'); g.addColorStop(1, 'rgba(10,0,30,.45)'); c.fillStyle = g; c.fillRect(0, 0, w, w); c.restore();
  c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 3; c.beginPath(); c.arc(m, m, R - 2, 0, 7); c.stroke(); });
LF_ORB4_TEX.encoding = THREE.sRGBEncoding; LF_TRUE_COL.add(LF_ORB4_TEX);
// R 爆炸的震波：火、冰、聖、魔四色漸層的一圈光環，中間透明、外緣淡出，整體半透明
const LF_WAVE_TEX = canvasTex(256, 256, (c, w) => { const m = w / 2; c.filter = 'blur(6px)'; const cg = c.createConicGradient(0, m, m);
  [['#ff6a1a', 0], ['#3aa8ff', 0.25], ['#fad68a', 0.5], ['#7a2ec8', 0.75], ['#ff6a1a', 1]].forEach(([col, t]) => cg.addColorStop(t, col)); c.fillStyle = cg; c.fillRect(-20, -20, w + 40, w + 40); c.filter = 'none';
  c.globalCompositeOperation = 'destination-in'; const g = c.createRadialGradient(m, m, 0, m, m, m);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.45, 'rgba(0,0,0,.12)'); g.addColorStop(0.8, 'rgba(0,0,0,1)'); g.addColorStop(0.9, 'rgba(0,0,0,.75)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); c.globalCompositeOperation = 'source-over'; });
LF_WAVE_TEX.encoding = THREE.sRGBEncoding;
// 震波貼地往外擴散，一邊慢慢轉、一邊變淡（一般畫法、不加泛光，四色才不會被洗白）
// R 四顆小球的震波：各自的顏色，內圈淡亮、往外變深，最外緣淡出（每種顏色只畫一次）
const LF_WAVE1 = {}, LF_WAVE_PAL = { fire: ['255,224,160', '255,138,42', '216,58,8'], ice: ['230,248,255', '111,196,255', '26,90,216'], holy: ['255,244,216', '250,214,138', '216,160,64'], dark: ['200,144,255', '122,46,200', '74,20,120'] };
function lfWaveTex(kind) { if (LF_WAVE1[kind]) return LF_WAVE1[kind]; const [a, b, c] = LF_WAVE_PAL[kind];
  const t = canvasTex(128, 128, (cx, w) => { const m = w / 2, g = cx.createRadialGradient(m, m, 0, m, m, m);
    g.addColorStop(0, `rgba(${a},0)`); g.addColorStop(0.4, `rgba(${a},.12)`); g.addColorStop(0.62, `rgba(${a},.7)`); g.addColorStop(0.78, `rgba(${b},1)`); g.addColorStop(0.9, `rgba(${c},.85)`); g.addColorStop(1, `rgba(${c},0)`); cx.fillStyle = g; cx.fillRect(0, 0, w, w); });
  t.encoding = THREE.sRGBEncoding; return LF_WAVE1[kind] = t; }
function lfWave(x, z, R, tex, op) { op = op || 0.5; const m = new THREE.Mesh(PLANE_GEO, fxMat(0xffffff, op, tex || LF_WAVE_TEX)); m.material.blending = THREE.NormalBlending; m.material.toneMapped = false; m.userData.noGlow = true; m.rotation.x = -Math.PI / 2; m.position.set(x, 0.15, z);
  addFx(m, 0.65, (f, k) => { const e = 1 - Math.pow(1 - k, 3); m.scale.setScalar(Math.max(0.01, R * e)); m.rotation.z = k * 1.5; m.material.opacity = op * (1 - k * k); }); }
const LF_ORBS = [['fire', LF_FIRE, LF_FIRE2], ['ice', LF_ICE, LF_ICE2], ['holy', LF_HOLY, 0xfff4d8], ['dark', LF_DARK, 0xc890ff]];
// 四顆小球的圖一開始就先讀好（等到要用才讀，第一次放 R 時會有一瞬間看不到）
for (const [k] of LF_ORBS) lfOrbGem(k);
// quiet＝不畫自己顏色的震波（覺醒的大爆炸改用四色震波）
function lfOrbHit(hp, h, L, kind, x, z, R, quiet) {
  for (const e of enemiesInRadius(x, z, R)) { damage(hp, e, LF.rOrb(L) + 0.4 * getDmg(h), true);
    if (kind === 'fire') lfMark(e, 'fire', h);
    else if (kind === 'ice') { lfMark(e, 'ice', h); addBuff(e, { id: 'lfSlowR', dur: 2, ms: -LF.rIceSlow }); }
    else if (kind === 'holy') { const l = Math.hypot(e.x - x, e.z - z) || 1; knockback(e, (e.x - x) / l, (e.z - z) / l, LF.rPush); }
    else addBuff(e, { id: 'lfWeak', dur: LF.rWeakT, dmgMul: 1 - LF.rWeak }); }
  const c = LF_ORBS.find(o => o[0] === kind); if (!quiet) lfWave(x, z, R, lfWaveTex(kind), 0.68); fxBurst(x, 1, z, c[2], 12, 7, 0.22, 0.45);
  if (kind === 'fire') lfSea(hp, L, x, z, null, null, R * 0.7, 3); }
// 四顆球穿透路上的敵人：傷害打折、效果照樣套用（不留火海、不爆震波）
function lfOrbPierce(hp, h, L, kind, e, nx, nz) { damage(hp, e, (LF.rOrb(L) + 0.4 * getDmg(h)) * LF.rOrbPierce, true);
  if (kind === 'fire') lfMark(e, 'fire', h); else if (kind === 'ice') { lfMark(e, 'ice', h); addBuff(e, { id: 'lfSlowR', dur: 2, ms: -LF.rIceSlow }); }
  else if (kind === 'holy') knockback(e, nx, nz, LF.rPush * 0.5); else addBuff(e, { id: 'lfWeak', dur: LF.rWeakT, dmgMul: 1 - LF.rWeak });
  if (FX.length < 220) fxBurst(e.x, 1.2, e.z, (LF_ORBS.find(o => o[0] === kind) || LF_ORBS[0])[2], 5, 4, 0.14, 0.3); }
function lfPalm(hp, L, x, z) { const h = RAW(hp), aw = rgAw(h, 'lf_palm'), a = dirTo(h, x, z, LF.rLen, true), x0 = h.x + a.nx * 0.6, z0 = h.z + a.nz * 0.6, hit = new Map();
  // 掌氣：一顆四色交融的大光球（永遠面向鏡頭），兩層反方向轉，四色一直流動
  const g = new THREE.Group(), fly = LF.rLen / LF.rSpd;
  // 兩層都用一般畫法（疊亮的話四色會被泛光洗成一顆白球）
  lfSpr(g, GLOW_TEX, 10.5, 0.12, THREE.AdditiveBlending, 0xc8a0ff).renderOrder = 1;
  const b1 = lfSpr(g, LF_ORB4_TEX, 6.9, 1, THREE.NormalBlending), b2 = lfSpr(g, LF_ORB4_TEX, 6.6, 0.45, THREE.NormalBlending); b1.renderOrder = 2; b2.renderOrder = 3;
  // 球本身不加泛光（特效預設都會加），四色才不會被洗白
  b1.userData.noGlow = b2.userData.noGlow = true;
  lfLow(g); g.position.set(x0, 1.9, z0);
  // 後面拖的四色光霧、光點（另外一組特效，球打完後還會飄一下才散）
  const root = new THREE.Group(), tr = lfTrail(root), rx = a.nz, rz = -a.nx; let sp = 0, dsp = 0;
  // 能量尾巴：底下一層彩色（一般畫法，顏色才不會被泛光洗白），上面疊一層翻過來的、再一層細細的白亮芯
  // 使用者先拿掉看看（LF_TAIL_ON 改回 true 就恢復）
  const tail = LF_TAIL_ON ? [lfTailMesh(0.95, THREE.NormalBlending), lfTailMesh(0.5, THREE.NormalBlending), lfTailMesh(0.55, THREE.AdditiveBlending)] : null;
  if (tail) { const [tA, tB, tC] = tail; tA.userData.noGlow = tB.userData.noGlow = true; tA.renderOrder = 1; tB.renderOrder = 1; tC.renderOrder = 1; root.add(tA, tB, tC); }
  // 地上的煙塵：球底下的地面被風壓開，煙塵往兩側翻滾散開
  const dust = [];
  const dustAdd = (x, z, side) => { const m = new THREE.SpriteMaterial({ map: LF_DUST_TEX, color: LF_DUST_COLS[(Math.random() * 4) | 0], transparent: true, depthWrite: false, opacity: 0 }); m.userData.fx = true; m.rotation = Math.random() * 6.28;
    const s = new THREE.Sprite(m); s.userData.noGlow = true; s.position.set(x, 0.6, z); root.add(s); const v = rand(5, 9);
    dust.push({ s, t: 0, life: rand(0.9, 1.4), s0: rand(2.6, 4), vx: rx * side * v - a.nx * rand(0, 2), vz: rz * side * v - a.nz * rand(0, 2), vy: rand(0.4, 1.4), vr: rand(-1.5, 1.5) }); };
  addFx(root, fly + 1.2, (f, k, dt) => { dt = dt || 0.016; tr.step(dt);
    for (let i = dust.length - 1; i >= 0; i--) { const d = dust[i], m = d.s.material; d.t += dt; const q = d.t / d.life;
      if (q >= 1) { root.remove(d.s); m.dispose(); dust.splice(i, 1); continue; }
      const sl = Math.max(0, 1 - q * 1.6); d.s.position.x += d.vx * sl * dt; d.s.position.z += d.vz * sl * dt; d.s.position.y += d.vy * dt; m.rotation += d.vr * dt;
      m.opacity = 0.85 * Math.min(1, q / 0.1) * (1 - q * q); const sc = d.s0 * (1 + q * 1.6); d.s.scale.set(sc, sc, 1); }
    // 尾巴跟著球：飛越遠拖越長（最長 15），球打出去後 0.25 秒內縮掉淡掉
    if (tail) { const [tA, tB, tC] = tail, p = g.position, gs = g.scale.x, tv = Math.hypot(p.x - x0, p.z - z0), fade = f.t < fly ? 1 : Math.max(0, 1 - (f.t - fly) / 0.25), len = Math.max(0.5, Math.min(15, tv * 1.1 + 2)) * (0.4 + 0.6 * fade), w = 6.9 * gs * 0.72 * (0.6 + 0.4 * fade);
      for (const t of tail) t.visible = fade > 0;
      if (fade > 0) { const wob = 1 + Math.sin(f.t * 23) * 0.06;
        lfTailPose(tA, p.x, p.y, p.z, a.nx, a.nz, len, w * wob); lfTailPose(tB, p.x, p.y, p.z, a.nx, a.nz, len * 0.92, -w * 0.9 / wob); lfTailPose(tC, p.x, p.y, p.z, a.nx, a.nz, len * 0.85, w * 0.32);
        tA.material.opacity = 0.95 * fade; tB.material.opacity = (0.35 + 0.2 * Math.sin(f.t * 17)) * fade; tC.material.opacity = 0.55 * fade; } }
    if (f.t < fly && (dsp -= dt) <= 0 && FX.length < 220) { dsp = 0.022; const p = g.position; for (const side of [-1, 1]) dustAdd(p.x - a.nx * rand(0, 2) + rx * side * rand(0.3, 1.2), p.z - a.nz * rand(0, 2) + rz * side * rand(0.3, 1.2), side); }
    if (f.t >= fly || (sp -= dt) > 0) return; sp = 0.02; const p = g.position, o = LF_ORBS[(Math.random() * 4) | 0], o2 = LF_ORBS[(Math.random() * 4) | 0];
    tr.add(p.x - a.nx * 2.4 + rand(-1.3, 1.3), p.y + rand(-1.3, 1.3), p.z - a.nz * 2.4 + rand(-1.3, 1.3), [o[2], o[1], o[1]], rand(3.3, 4.8), 0.5, Math.random() < 0.6);
    tr.add(p.x + rand(-2.2, 2.2), p.y + rand(-1.6, 1.6), p.z + rand(-2.2, 2.2), [o2[2], o2[1]], rand(0.6, 1), 0.4); });
  addFx(g, fly, (f, k, dt) => { const d = LF.rLen * k, cx = x0 + a.nx * d, cz = z0 + a.nz * d; g.position.set(cx, 1.9, cz); g.scale.setScalar(Math.max(0.05, Math.min(1, f.t / 0.12)) * (1.1 + k * 0.5) * LF.rSize);
    b1.material.rotation = f.t * 3; b2.material.rotation = -f.t * 4.5;
    // 掌氣走得慢：每 rGap 秒打一次，體型大的敵人會連吃好幾下（第二下起只有 rRe 的傷害）
    for (const e of enemiesInRadius(cx, cz, LF.rW)) { const t0 = hit.get(e); if (t0 !== undefined && G.t - t0 < LF.rGap) continue; hit.set(e, G.t); damage(hp, e, (LF.r(L) + LF.rMul * getDmg(h)) * (t0 === undefined ? 1 : LF.rRe), true); } },
    () => { const ex = x0 + a.nx * LF.rLen, ez = z0 + a.nz * LF.rLen;
      for (const e of enemiesInRadius(ex, ez, LF.rBoomR)) damage(hp, e, LF.rBoom(L) + LF.rMul * getDmg(h), true);
      fxPillar(ex, ez, LF_WIND, LF.rBoomR * 0.6, 12, 0.5); lfWave(ex, ez, LF.rBoomR); fxBurst(ex, 1.5, ez, 0xffffff, 22, 10, 0.3, 0.6); G.shake = Math.max(G.shake, 0.6); sfx('lf_palmboom');
      // 四顆球：以掌打出去的方向為準，往前、右、後、左射出；碰到第一隻敵人或飛到最遠就爆炸
      const back = [];
      LF_ORBS.forEach(([kind, col, core], i) => { const an = a.ang + i * Math.PI / 2, nx = Math.sin(an), nz = Math.cos(an), b = lfBall(col, core, 2.8 * LF.rSize), ph = new Set(); let px = ex, pz = ez;
        // 四顆球貼著地面飛（不跟地面比深度，所以不會被切掉）
        lfLow(b); b.position.set(ex, 1.4, ez);
        // 一路穿透：路上每隻敵人吃一次（傷害 rOrbPierce 倍、效果照樣套用），飛到最遠才爆炸
        addFx(b, LF.rOrbLen / 14, (f, k) => { px = ex + nx * LF.rOrbLen * k; pz = ez + nz * LF.rOrbLen * k; b.position.set(px, 1.4, pz);
          for (const e of enemiesInRadius(px, pz, LF.rOrbW)) if (!ph.has(e)) { ph.add(e); lfOrbPierce(hp, h, L, kind, e, nx, nz); } },
          () => { lfOrbHit(hp, h, L, kind, px, pz, LF.rOrbR); sfx('lf_orb'); back.push([kind, px, pz]);
            // 覺醒「四源歸一」：四顆都炸完後一起飛回中心，再炸一次大的（四種效果一起套用）
            if (aw && back.length === 4) rgLater(0.25, () => { for (const [k2, bx, bz] of back) { const r = lfBall(LF_ORBS.find(o => o[0] === k2)[1], 0xffffff, 1.4 * LF.rSize); lfLow(r); r.position.set(bx, 1.4, bz);
              addFx(r, 0.45, (f2, q) => { r.position.set(bx + (ex - bx) * q, 1.4 + Math.sin(q * Math.PI) * 2, bz + (ez - bz) * q); }); }
              rgLater(0.47, () => { for (const [k2] of LF_ORBS) lfOrbHit(hp, h, L, k2, ex, ez, LF.rAwR, true); lfWave(ex, ez, LF.rAwR); rgLater(0.15, () => lfWave(ex, ez, LF.rAwR * 0.7)); G.shake = Math.max(G.shake, 0.7); sfx('lf_palmboom'); }); }); }); }); });
  lfPalmLaunch(h.x, h.z, x0, z0); sfx('lf_palm'); }
// R 光球後面的能量尾巴（像氣功波）：左邊是尾端、右邊接著球；越靠球越粗越亮，中間白、外圈淡藍紫，
// 上面幾道火、冰、聖、魔四色的細長氣流彎彎曲曲地往後拖
const LF_TAIL_TEX = canvasTex(512, 128, (c, W, H) => { const m = H / 2, hw = x => m * (0.16 + 0.84 * Math.pow(x / W, 0.65));
  for (let x = 0; x < W; x += 2) { const t = x / W, a = Math.pow(t, 1.2), w = hw(x), g = c.createLinearGradient(0, m - w, 0, m + w);
    g.addColorStop(0, 'rgba(130,110,255,0)'); g.addColorStop(0.22, `rgba(150,180,255,${0.45 * a})`); g.addColorStop(0.42, `rgba(225,240,255,${0.85 * a})`); g.addColorStop(0.5, `rgba(255,255,255,${a})`);
    g.addColorStop(0.58, `rgba(225,240,255,${0.85 * a})`); g.addColorStop(0.78, `rgba(150,180,255,${0.45 * a})`); g.addColorStop(1, 'rgba(130,110,255,0)'); c.fillStyle = g; c.fillRect(x, m - w, 2, w * 2); }
  const cols = ['255,120,40', '90,180,255', '255,220,120', '170,90,255'];
  for (let i = 0; i < 14; i++) { const col = cols[i % 4], x0 = W * (0.05 + Math.random() * 0.35), ph = Math.random() * 6.28, f = 0.012 + Math.random() * 0.02, off = (Math.random() * 2 - 1) * 0.85;
    const g = c.createLinearGradient(x0, 0, W, 0); g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(0.6, `rgba(${col},.75)`); g.addColorStop(1, `rgba(${col},.9)`);
    c.strokeStyle = g; c.lineWidth = 1.5 + Math.random() * 2.5; c.beginPath();
    for (let x = x0; x <= W; x += 4) { const w = hw(x), y = m + (off * 0.7 + Math.sin(x * f + ph) * 0.25) * w; if (x === x0) c.moveTo(x, y); else c.lineTo(x, y); } c.stroke(); } });
LF_TAIL_TEX.encoding = THREE.sRGBEncoding;
// 地上的煙塵：一團不規則的灰黃煙霧
const LF_DUST_TEX = canvasTex(64, 64, (c, w) => { for (let i = 0; i < 7; i++) { const x = w / 2 + rand(-12, 12), y = w / 2 + rand(-12, 12), r = rand(10, 20), g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } });
const LF_TAIL_ON = false;
const LF_DUST_COLS = [0xd8c8a8, 0xc0ac88, 0xe8e0d0, 0xa89878];
// R 的尾巴：一片沿著飛行方向的長條，繞著那條線轉到面向鏡頭（像氣功波一樣永遠看得到整條）
const _lfTailM = new THREE.Matrix4(), _lfTailN = new THREE.Vector3(), _lfTailB = new THREE.Vector3(), _lfTailD = new THREE.Vector3();
function lfTailMesh(op, blend, col) { const m = new THREE.MeshBasicMaterial({ map: LF_TAIL_TEX, color: col || 0xffffff, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, blending: blend });
  m.userData.fx = true; m.toneMapped = false; return new THREE.Mesh(PLANE_GEO, m); }
function lfTailPose(t, hx, hy, hz, nx, nz, len, w) { const cx = hx - nx * len / 2, cz = hz - nz * len / 2;
  _lfTailD.set(nx, 0, nz); _lfTailN.set(camera.position.x - cx, camera.position.y - hy, camera.position.z - cz); _lfTailN.addScaledVector(_lfTailD, -_lfTailN.dot(_lfTailD)).normalize(); _lfTailB.crossVectors(_lfTailN, _lfTailD);
  _lfTailM.makeBasis(_lfTailD, _lfTailB, _lfTailN); t.quaternion.setFromRotationMatrix(_lfTailM); t.position.set(cx, hy, cz); t.scale.set(len / 2, w / 2, 1); }
// R 出手：Q、W 一出招就有大火球、腳下爆寒氣，R 出手時也要有一下「四氣一起爆出去」的感覺
function lfPalmLaunch(hx, hz, x0, z0) {
  lfWave(hx, hz, 7, LF_WAVE_TEX, 0.65); rgLater(0.12, () => lfWave(hx, hz, 4.5, LF_WAVE_TEX, 0.5));
  fxRing(hx, hz, 7.5, 0xffffff, 0.45); fxPillar(hx, hz, 0xfff4d8, 1.6, 9, 0.45);
  for (const [, col, core] of LF_ORBS) { fxBurst(x0, 1.8, z0, col, 10, 11, 0.3, 0.55); fxBurst(hx, 0.5, hz, core, 5, 8, 0.22, 0.5); }
  // 手前一團強光：一下子亮起來、往外撐開再淡掉
  const fl = new THREE.Group(), sp = lfSpr(fl, GLOW_TEX, 10, 0.9, THREE.AdditiveBlending, 0xfff0e0); fl.position.set(x0, 1.9, z0);
  addFx(fl, 0.35, (f, k) => { sp.material.opacity = 0.9 * (1 - k); sp.scale.set(10 * (0.6 + 0.9 * k), 10 * (0.6 + 0.9 * k), 1); });
  G.shake = Math.max(G.shake, 0.5); }

// ---------- 技能 ----------
const lfNote = () => TR`<br><span class="c-d">【詠唱】Q、W 要先詠唱 ${LF.chant.lf_fire} 秒、R 要 ${LF.chant.lf_palm} 秒才放得出來（E 可以縮短）；詠唱中不能移動。被暈、被打斷或自己移動就取消，不扣魔力、不進冷卻。<br>【冰火爆】敵人身上同時有火之標記和冰之標記（各持續 ${LF.markT} 秒）就爆炸：牠和周圍（${LF.boomR} 範圍）的敵人受到 ${LF.boom(1)}＋每級 ${LF.boom(2) - LF.boom(1)}＋${Math.round(LF.boomMul * 100)}% 攻擊力的傷害，兩個標記一起清掉（同一隻 ${LF.boomGap} 秒最多一次）。</span>`;
Object.assign(SK, {
  lf_fire: { name: TR('神魔掌・人間煉獄'), icon: '🔥', max: 4, mana: [140, 200, 260, 320], cd: [10, 9.5, 9, 8.5], target: 'point', range: LF.qLen, clamp: true, aoe: LF.qW, ai: 'line', anim: 'Spellcast_Shoot',
    desc: L => TR`詠唱後，朝指定方向發出一顆巨大火球（長 ${LF.qLen}），穿透所有敵人：每個碰到的敵人受到 ${LF.q(L)}＋${Math.round(LF.qMul * 100)}% 攻擊力的火焰傷害，並掛上火之標記。<br>火球飛過的路上留下火海 ${LF.qSeaT} 秒（敵人每秒受到 ${LF.qSea(L)} 傷害）；飛到最遠處爆炸（${LF.qBoomR} 範圍），再造成 ${LF.qBoom(L)}＋${Math.round(LF.qMul * 100)}% 攻擊力的傷害並掛火之標記。` + lfNote(),
    cast(h, L, x, z) { lfFire(h, L, x, z); } },
  lf_ice: { name: TR('神魔掌・天地無聲'), icon: '🧊', max: 4, mana: [160, 225, 290, 355], cd: [14, 13, 12, 11], target: 'point', range: LF.wLen, clamp: true, aoe: 1.6, ai: 'line', anim: 'Spellcast_Shoot',
    desc: L => TR`詠唱後，先從自己身上爆出一圈寒氣（${LF.wNovaR} 範圍）：造成 ${LF.wNova(L)}＋${Math.round(LF.wMul * 100)}% 攻擊力的傷害、緩速 ${Math.round(LF.wSlow * 100)}%（${LF.wSlowT} 秒）。<br>再朝指定方向推出一顆很慢的冰球（${LF.wT} 秒前進 ${LF.wLen}）：冰球本身不傷人，球心每 ${LF.wGap} 秒往四周射出 ${LF.wN} 支冰矛（長 ${LF.wSpearLen}，不追蹤、不穿透），每支造成 ${LF.wSpear(L)}＋${Math.round(LF.wMul * 100)}% 攻擊力的傷害並掛上冰之標記；走到盡頭再一口氣射出 ${LF.wEndN} 支。` + lfNote(),
    cast(h, L, x, z) { lfIce(h, L, x, z); } },
  lf_calm: { name: TR('太和清興訣'), icon: '☯️', max: 4, passive: true, mana: 0, cd: 0, target: 'none', aoe: 0,
    desc: L => TR`【被動】天興門的獨門內功，調和體內四氣：詠唱時間縮短 ${Math.round(LF.eCut(L) * 100)}%。` + lfNote() },
  lf_palm: { name: TR('神魔掌・怒流四源掌'), icon: '🖐️', max: 3, ult: true, mana: [300, 400, 500], cd: [100, 90, 80], target: 'point', range: LF.rLen, clamp: true, aoe: LF.rW, ai: 'line', anim: 'Spellcast_Shoot',
    desc: L => TR`詠唱後，四氣融合成一掌往前打出：掌氣慢慢往前推、穿透敵人（長 ${LF.rLen}）：碰到的敵人受到 ${LF.r(L)}＋${Math.round(LF.rMul * 100)}% 攻擊力的傷害，還在掌氣裡的話每 ${LF.rGap} 秒再打一次（第二下起 ${Math.round(LF.rRe * 100)}%，體型越大吃越多下）；走到盡頭爆炸（${LF.rBoomR} 範圍），造成 ${LF.rBoom(L)}＋${Math.round(LF.rMul * 100)}% 攻擊力的傷害。<br>再從爆炸點往前、後、左、右射出四顆球（最遠 ${LF.rOrbLen}）：一路穿透，路上的敵人受到 ${Math.round(LF.rOrbPierce * 100)}% 傷害並套用效果，飛到最遠才爆炸（${LF.rOrbR} 範圍，${LF.rOrb(L)}＋40% 攻擊力的傷害）：<br>【火球】掛火之標記並留下火海；【冰球】掛冰之標記、緩速 ${Math.round(LF.rIceSlow * 100)}%；【聖球】把敵人往外擊退 ${LF.rPush}；【魔球】敵人虛弱 ${LF.rWeakT} 秒，造成的傷害 -${Math.round(LF.rWeak * 100)}%。` + lfNote(),
    cast(h, L, x, z) { lfPalm(h, L, x, z); } },
});
for (const k of LF_SK) SK[k].sc = 'int';
addEventListener('DOMContentLoaded', () => { if (typeof SK_IND !== 'undefined') Object.assign(SK_IND, {
  lf_fire: { t: 'line', len: LF.qLen, w: LF.qW }, lf_ice: { t: 'line', len: LF.wLen, w: 1.6 }, lf_palm: { t: 'line', len: LF.rLen + LF.rOrbLen, w: LF.rW } });
  if (typeof LOOK_NOPOUCH !== 'undefined') LOOK_NOPOUCH.liufeng = 1;
  // 底模後頸有一顆髮包（跟頭是同一塊網格）：複製一份只給柳風用，把後腦下半往後凸的點壓回頭的弧度
  const _hm = heroModel; let geo = null;
  heroModel = function (key) { const c = _hm.apply(this, arguments); if (key !== 'liufeng' || !c || !c.model) return c;
    try { let sm = null; c.model.traverse(o => { if (o.isSkinnedMesh && !sm) sm = o; });
      if (sm) { if (!geo) { geo = sm.geometry.clone(); const P = geo.attributes.position;
          // 只動「頭」那一塊（最高點超過 2 的那一塊相連的網格），身體背後不動
          const n = P.count, par = Array.from({ length: n }, (_, i) => i), find = i => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; }, uni = (a, b) => { a = find(a); b = find(b); if (a !== b) par[a] = b; };
          const key = new Map(); for (let i = 0; i < n; i++) { const k = P.getX(i).toFixed(3) + ',' + P.getY(i).toFixed(3) + ',' + P.getZ(i).toFixed(3); if (key.has(k)) uni(i, key.get(k)); else key.set(k, i); }
          const I = geo.index.array; for (let i = 0; i < I.length; i += 3) { uni(I[i], I[i + 1]); uni(I[i], I[i + 2]); }
          const top = new Map(); for (let i = 0; i < n; i++) { const r = find(i); top.set(r, Math.max(top.get(r) || -9, P.getY(i))); }
          for (let i = 0; i < n; i++) { const y = P.getY(i), z = P.getZ(i); if (y < 1.0 || y > 1.6 || z > -0.3 || top.get(find(i)) < 2) continue; const lim = y >= 1.5 ? -0.5 : y <= 1.1 ? -0.3 : -0.3 - (y - 1.1) / 0.4 * 0.2; if (z < lim) P.setZ(i, lim); }
          P.needsUpdate = true; geo.computeVertexNormals(); }
        sm.geometry = geo; } } catch (e) { console.error('liufeng nape', e); }
    return c; };
  // 披在背後的長髮：一片寬寬的、會飄（跟梅巧兒同一套）；髮根藏在束髻下面
  if (typeof LOOK_HAIR !== 'undefined') LOOK_HAIR.liufeng = LF_HAIR_D; });
const LF_HAIR_D = { col: 0x0a0806, mat: { roughness: 0.6 }, at: [0, 0.62, -0.42], len: 1.35, w0: 0.34, w1: 0.2, t0: 0.12, t1: 0.06, arc: 0.06, hv: [0.45, 0, 0.5, 0.55, 0.5], back: 0.34, bodyR: 0.45 };

// ---------- 普攻：專屬武器各一半機率掛火、冰標記 ----------
// 遠程普攻在射出時就決定好這一掌是火還是冰（掌氣的顏色跟著變），打中時照那個掛標記
// 普攻的扇風要等施法動作把手推到最前面才放出去（動作開始後約 0.17 秒），從右手的位置飛出去
const LF_ATK_REL = 0.17, _lfHand = new THREE.Vector3();
const _spawnProj25 = spawnProj;
spawnProj = function (o) { const s = o && o.src;
  if (!isLf(s) || !o.target || o.shape || o.delay || o.color !== s.proj) return _spawnProj25.apply(this, arguments);
  if (!o.lfRel) { o.lfRel = true; rgLater(LF_ATK_REL, () => { if (!s.alive || !o.target.alive) return;
      const hb = s.char && s.char.bones && (s.char.bones.handslotr || s.char.bones.handr);
      if (hb) { hb.getWorldPosition(_lfHand); o.sx = _lfHand.x + Math.sin(s.face) * 0.3; o.sy = Math.max(_lfHand.y, (s.height || 2) * 0.5); o.sz = _lfHand.z + Math.cos(s.face) * 0.3; }
      spawnProj(o); }); return; }
  const kind = s.flags && s.flags.liufeng ? (Math.random() < LF.sigP ? 'fire' : 'ice') : null, hit = o.onHit;
  if (hit) o.onHit = e => { s.lfShot = kind; try { return hit(e); } finally { s.lfShot = undefined; } };
  LF_SHOT = kind; try { return _spawnProj25.apply(this, arguments); } finally { LF_SHOT = null; } };
const _attackHit25 = attackHit;
attackHit = function (u, t) {
  const raw = u && RAW(u), r = _attackHit25(u, t);
  if (t && t.alive && isLf(raw) && raw.flags && raw.flags.liufeng) { const kind = raw.lfShot !== undefined ? raw.lfShot : (Math.random() < LF.sigP ? 'fire' : 'ice'); if (kind) lfMark(t, kind, raw); }
  return r; };

// ---------- 每一格 ----------
const _update25 = update;
update = function (dt) { _update25(dt); lfSeaUpdate(dt);
  for (const h of G.heroes) if (isLf(h) && h.alive && h.flags && h.flags.liufeng && h.maxMp > 0) {
    // 專屬武器：魔力越少回得越快（0% 時多回 2 倍）
    const miss = 1 - h.mp / h.maxMp; if (miss > 0) h.mp = Math.min(h.maxMp, h.mp + (h.mpReg || 0) * LF.sigRegen * miss * dt); } };
const _sync25 = syncMeshes;
syncMeshes = function (dt) { _sync25(dt); lfMarkSync(); for (const h of G.heroes) if (h.lfCh) lfChantSync(h, dt); };
const _resetWorld25 = resetWorld;
resetWorld = function () { for (const h of G.heroes) if (h.lfCh) lfChantEnd(h); lfMarkClear(); LF_SEAS.length = 0; return _resetWorld25.apply(this, arguments); };

// ---------- 專屬武器：神光麒麟扇 ----------
sig('liufeng', { recipe: 700, name: TR('神光麒麟扇'), icon: '🪭', comps: ['sagetome'], stats: { int: 45, mp: 400, mpReg: 3 }, flags: { liufeng: 1 },
  note: TR`【普攻】各有 ${Math.round(LF.sigP * 100)}% 機率掛上火之標記或冰之標記。<br>【回魔】剩下的魔力越少回得越快（魔力見底時回魔速度 ×${1 + LF.sigRegen}）。<br>【標記】火之標記、冰之標記的持續時間 ×${LF.sigMark}。` });
Object.assign(SIG_FLAG_SK, { liufeng: ['lf_calm', () => TR('普攻掛火、冰標記；魔力越少回越快；標記時間加倍')] });

// ---------- 音效（合成的）----------
const _sfx25 = sfx;
sfx = function (k) {
  if (!/^lf_/.test(k)) return _sfx25(k);
  if (typeof SFX_VOL !== 'undefined' && SFX_VOL.v <= 0) return;
  try { switch (k) {
    case 'lf_chant': sTone('sine', 300, 600, 0.5, 0.03); sTone('sine', 450, 900, 0.5, 0.02); break;   // 詠唱：一聲往上揚的嗡鳴
    case 'lf_fire': sNoise(0.5, 0.12, 900, 300, 'lowpass', 0.9); sTone('sawtooth', 160, 90, 0.4, 0.03); break;   // 火球呼嘯
    case 'lf_fireboom': sNoise(0.6, 0.18, 1400, 120, 'lowpass', 0.7); sTone('square', 90, 40, 0.4, 0.05, 0.02); break;
    case 'lf_ice': sNoise(0.4, 0.08, 5000, 2000, 'highpass', 0.8); sTone('triangle', 1600, 800, 0.4, 0.025); break;
    case 'lf_spear': sNoise(0.06, 0.03, 6000, 3000, 'highpass', 0.5); break;
    case 'lf_iceend': sNoise(0.3, 0.1, 6000, 2500, 'highpass', 0.5); sTone('triangle', 2400, 1600, 0.2, 0.025); break;
    case 'lf_boom': sNoise(0.25, 0.1, 3000, 400, 'bandpass', 0.6); sTone('sine', 1200, 300, 0.2, 0.03); break;   // 冰火爆：嗤的一聲加上碎裂
    case 'lf_palm': sNoise(0.6, 0.12, 1500, 300, 'bandpass', 1.0); sTone('sine', 220, 440, 0.5, 0.04); sTone('sine', 90, 38, 0.7, 0.1, 0.02); break;
    case 'lf_palmboom': sNoise(1.0, 0.25, 1200, 60, 'lowpass', 0.6); sTone('sine', 80, 35, 1.0, 0.12, 0.05); break;
    case 'lf_orb': sTone('sine', 700, 350, 0.25, 0.03); sNoise(0.2, 0.06, 2500, 800, 'bandpass', 0.6); break;
  } } catch (e) {}
};

// ---------- 電腦隊友怎麼用柳風的招 ----------
// 想法：詠唱只會被控場打斷、挨打不會，所以怪貼身照樣唸；只有血少又被貼身才先往世界樹退。Q 掃一排怪、W 推向怪多的地方（兩招交疊會一直炸），R 等怪夠多或有首領才放
function lfAi(h, foes) {
  if (!foes.length || h.lfCh) return;
  const close = foes.some(e => !e.boss && !e.proj && Math.hypot(e.x - h.x, e.z - h.z) < 2.2 + e.radius);
  if (close && h.hp < h.maxHp * 0.4) { const dx = CORE_POS.x - h.x, dz = CORE_POS.z - h.z, l = Math.hypot(dx, dz) || 1; h.order = { type: 'move', x: h.x + dx / l * 5, z: h.z + dz / l * 5 }; h.target = null; return; }
  // 被貼身時先放 W：自己身上爆一圈寒氣緩速
  if (close && rgCan(h, 1)) { const b = jyBestCone(h, foes, LF.wLen, 0.8, false); if (b && !tryCast(h, 1, b.x, b.z)) return; }
  const cnt = (x, z, r) => { let n = 0; for (const e of foes) if (Math.hypot(e.x - x, e.z - z) < r + e.radius) n += e.boss ? 4 : e.elite ? 2 : 1; return n; };
  if (rgCan(h, 3)) { const b = jyBestCone(h, foes, LF.rLen + 2, 0.5, false); if (b) { const an = Math.atan2(b.x - h.x, b.z - h.z), ex = h.x + Math.sin(an) * LF.rLen, ez = h.z + Math.cos(an) * LF.rLen, n = cnt(ex, ez, 6) + b.n;
    if ((n >= 8 || foes.some(e => e.boss && Math.hypot(e.x - h.x, e.z - h.z) < LF.rLen)) && !tryCast(h, 3, b.x, b.z)) return; } }
  if (rgCan(h, 0)) { const b = jyBestCone(h, foes, LF.qLen, 0.97, false); if (b && (b.n >= 3 || foes.some(e => (e.elite || e.boss) && Math.hypot(e.x - h.x, e.z - h.z) < LF.qLen)) && !tryCast(h, 0, b.x, b.z)) return; }
  if (rgCan(h, 1)) { const b = jyBestCone(h, foes, LF.wLen, 0.8, false); if (b && b.n >= 4 && !tryCast(h, 1, b.x, b.z)) return; }
}
const _aiCast25 = aiCast;
aiCast = function (h, foes) { if (h.key === 'liufeng') return lfAi(h, foes); return _aiCast25(h, foes); };

// ---------- 外型：青綠道袍、白色紙扇（扇面金色花枝）、背上斜背一把青色劍鞘的劍；黑色長髮，頭頂束髻、其餘披在背後 ----------
Object.assign(HERO_LOOK, { liufeng: { base: 'Mage_M', skin: 'liufeng', recolor: { hue: -95, sat: 1.1, lit: 1.0 }, show: [],
  anims: { atk: ['Spellcast_Shoot'], cast: 'Spellcast_Shoot' } } });
// 紙扇：半圓的扇面（白紙、金色花枝），竹骨從扇柄張開
// 眉心太極印的圖：黑白太極，外面一圈細金邊
const LF_TAIJI_TEX = canvasTex(64, 64, (c, w) => { const r = w / 2 - 3; c.translate(w / 2, w / 2);
  c.fillStyle = '#d8b048'; c.beginPath(); c.arc(0, 0, r + 3, 0, 7); c.fill();
  c.fillStyle = '#f8f6f0'; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
  c.fillStyle = '#141414'; c.beginPath(); c.arc(0, 0, r, -Math.PI / 2, Math.PI / 2); c.arc(0, r / 2, r / 2, Math.PI / 2, -Math.PI / 2, true); c.arc(0, -r / 2, r / 2, Math.PI / 2, -Math.PI / 2); c.fill();
  c.beginPath(); c.arc(0, -r / 2, r / 7, 0, 7); c.fill(); c.fillStyle = '#f8f6f0'; c.beginPath(); c.arc(0, r / 2, r / 7, 0, 7); c.fill(); });
// 太極印在頭骨上的位置：高、往前、大小、往後仰的角度（貼著額頭的弧度）
const LF_TAIJI_AT = [0.47, 0.475, 0.045, -0.15];
function lfFan(open) { const g = new THREE.Group(), paper = M(0xf4efe0, 0x14120c, { roughness: 0.85 }), bamboo = M(0xc8a878, 0x1a1208, { roughness: 0.6 }), gold = M(0xe0b040, 0x402a00, { metalness: 0.6, roughness: 0.35 });
  paper.side = THREE.DoubleSide; const A = open * Math.PI * 0.85, a0 = Math.PI / 2 - A / 2;
  const leaf = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.62, 18, 1, a0, A), paper); g.add(leaf);
  for (let i = 0; i <= 10; i++) { const a = a0 + A * i / 10, r = mk(GEO.box, bamboo, Math.cos(a) * 0.32, Math.sin(a) * 0.32, 0.004, 0.012, 0.64, 0.01); r.rotation.z = a - Math.PI / 2; g.add(r); }
  // 金色花枝：幾朵小花點在扇面上
  for (let i = 0; i < 9; i++) { const a = a0 + A * (0.2 + 0.6 * ((i * 37) % 9) / 9), r = 0.32 + 0.24 * ((i * 53) % 7) / 7; g.add(mk(GEO.sphLow, gold, Math.cos(a) * r, Math.sin(a) * r, 0.012, 0.03, 0.03, 0.01)); }
  const br = mk(GEO.box, M(0x6a4a2a, 0, { roughness: 0.8 }), Math.cos(a0 + A * 0.55) * 0.38, Math.sin(a0 + A * 0.55) * 0.38, 0.01, 0.012, 0.3, 0.005); br.rotation.z = a0 + A * 0.55 - Math.PI / 2 + 0.5; g.add(br);
  g.add(mk(GEO.cyl8, bamboo, 0, 0.02, 0.004, 0.03, 0.06, 0.03));
  return g; }
Object.assign(HERO_PARTS, {
  liufeng(b, c) { if (c && c.model && typeof jyNoEarring === 'function') jyNoEarring(c);
    const hair = M(0x0a0806, 0, { roughness: 0.6 }), teal = M(0x0c5a4c, 0x02100c, { roughness: 0.7 }), tealD = M(0x053028, 0x010806, { roughness: 0.7 }), white = M(0xeef6f2, 0x101414, { roughness: 0.7 }),
      gold = M(0xd8b048, 0x3a2800, { metalness: 0.7, roughness: 0.3 }), jade = M(0x7fe0c8, 0x1a6a58, { roughness: 0.2 }), leather = M(0x6a4a2a, 0, { roughness: 0.8 });
    teal.side = tealD.side = white.side = THREE.DoubleSide;
    if (b.head) {
      // 頭頂束髻：一團黑髮，套著一頂大的金色髮冠，一根青玉髮簪橫穿過去（頭像一眼就認得出來，不會跟凌雲、杜曲撞）
      b.head.add(mk(GEO.sph, hair, 0, 0.98, -0.08, 0.24, 0.22, 0.24));
      b.head.add(mk(GEO.cyl8, gold, 0, 0.98, -0.08, 0.2, 0.2, 0.2), mk(GEO.cyl8, gold, 0, 1.09, -0.08, 0.13, 0.06, 0.13), mk(GEO.octa, jade, 0, 0.99, 0.13, 0.05, 0.07, 0.03));
      const pin = mk(GEO.cyl8, jade, 0, 1.02, -0.08, 0.025, 0.75, 0.025); pin.rotation.z = Math.PI / 2; b.head.add(pin);
      for (const s of [-1, 1]) b.head.add(mk(GEO.sphLow, gold, s * 0.38, 1.02, -0.08, 0.04, 0.04, 0.04));
      // 眉心一個小小的太極印
      const tj = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ map: LF_TAIJI_TEX, transparent: true })); tj.position.set(0, LF_TAIJI_AT[0], LF_TAIJI_AT[1]); tj.scale.setScalar(LF_TAIJI_AT[2]); tj.rotation.x = LF_TAIJI_AT[3]; b.head.add(tj);
      // 兩側從耳前垂到胸口的長鬢髮
      for (const s of [-1, 1]) hairTube(b, hair, t => [s * (0.42 - 0.08 * t), 0.66 - 1.0 * t, 0.2 + 0.05 * t], 0.08, 0.04, 10);
      // 頭像、立繪用的靜態長髮：披在背後，往左肩撥一點（遊戲裡換成會飄的那片）
      tailTag(b, () => hairTube(b, hair, t => { const k = Math.sin(Math.min(1, t * 1.6) * Math.PI / 2); return [0.3 * k, 0.62 - 1.3 * t, -0.42 - 0.1 * k]; }, 0.3, 0.16, 16));
      // 青玉耳墜
      for (const s of [-1, 1]) b.head.add(mk(GEO.octa, jade, s * 0.46, 0.2, 0.04, 0.025, 0.07, 0.025)); }
    // 胸前：青綠交領，白色內襯
    if (b.chest) for (const s of [-1, 1]) { const p = mk(GEO.box, teal, s * 0.12, 0.2, 0.33, 0.14, 0.6, 0.05), e = mk(GEO.box, white, s * 0.06, 0.2, 0.345, 0.03, 0.6, 0.05); p.rotation.z = e.rotation.z = s * 0.42; p.rotation.x = e.rotation.x = -0.12; b.chest.add(p, e); }
    // 寬腰帶：青綠底、金色紋飾，中間一塊青玉
    if (b.spine) { b.spine.add(mk(GEO.cyl, tealD, 0, 0.13, 0, 0.44, 0.16, 0.4)); b.spine.add(mk(GEO.box, gold, 0, 0.13, 0.4, 0.18, 0.1, 0.02), mk(GEO.octa, jade, 0, 0.13, 0.42, 0.05, 0.05, 0.03)); }
    // 長袍下襬：從腰往下張開
    const hips = b.hips || b.spine; if (hips) { const fl = new THREE.CylinderGeometry(0.6, 0.95, 1, 20, 1, true); hips.add(mk(fl, teal, 0, -0.2, 0, 0.56, 0.46, 0.54));
      const hem = mk(GEO.torus, white, 0, -0.43, 0, 0.53, 0.51, 0.5); hem.rotation.x = Math.PI / 2; hips.add(hem); }
    // 寬袖
    for (const s of ['l', 'r']) { const fa = b['lowerarm' + s]; if (!fa) continue; fa.add(mk(new THREE.CylinderGeometry(1, 0.55, 1, 12, 1, true), teal, 0, 0.22, 0, 0.21, 0.38, 0.21));
      const cuff = mk(GEO.torus, white, 0, 0.41, 0, 0.21, 0.21, 0.9); cuff.rotation.x = Math.PI / 2; fa.add(cuff); }
    // 右手的紙扇
    if (b.handslotr) { const f = lfFan(1); f.position.set(0, 0.05, 0.02); f.rotation.set(0, 0, 0); f.scale.setScalar(1.1); f.traverse(o => { o.castShadow = true; }); b.handslotr.add(f); } },
});
