'use strict';
// ================= 第 16 位英雄：三尺秋水·九雨（改版「暴雨怒浪」）=================
// 這個檔案要在 hero15.js 之後、ui.js 之前載入（沿用 hero15.js 的搬動敵人、延遲、覺醒判斷等工具）。
// 設計稿：暴雨怒浪_設計稿.md。核心機制「靈雨之氣」：Q、W、E 命中各疊 1 點，疊滿 3 點引爆。

// ---------- 資料 ----------
HEROES.jiuyu = { name: TR('三尺秋水·九雨'), short: TR('雨'), realm: TR('蒼玄'), role: TR('劍客・近戰'), color: '#6fd0e6',
  desc: TR('風語劍仙凌雲的同門師弟，閉關領悟「靈雨劍法」後出關。三招劍法各替敵人疊上一點靈雨之氣，疊滿三點就引爆、向四周射出劍氣——出招越連貫，傷害越高。'),
  base: { hp: 580, mp: 300, dmg: 35, armor: 2, atkInt: 1.1, range: 1.9, speed: 5.7, hpReg: 1.6, mpReg: 1.0 }, grow: { hp: 62, mp: 22, dmg: 4.2, armor: 0.4 },
  skills: ['jy_storm', 'jy_dash', 'jy_ripple', 'jy_spirit'], build: ['blade', 'gloves', 'boots', 'stormblades', 'axe', 'flameblade', 'godslayer', 'gem', 'bulwark'] };
Object.assign(HERO_ATTR, { jiuyu: { pri: 'agi', str: [17, 1.8], agi: [26, 3.0], int: [15, 1.5] } });
HEROES.jiuyu.attr = HERO_ATTR.jiuyu; HEROES.jiuyu.pri = 'agi'; if (!window.SJ_HIDE_NEW) HERO_KEYS.push('jiuyu');

const JY = { col: 0x8fe6ff, core: 0xeafcff, deep: 0x2a8fc0, q: L => 16 + 6 * L, qn: L => [10, 12, 14, 15][L - 1] || 10, w: L => 40 + 40 * L, e: L => 50 + 50 * L,
  rMul: L => 1 + ([0.4, 0.7, 1][L - 1] || 0), rN: L => L > 0 ? 4 + 2 * L : 4, rainN: 30, rainR: 14, rainW: 3 };
const isJiuyu = u => u.kind === 'hero' && u.key === 'jiuyu';

// ---------- 劍氣：一道細長的水色劍光，沿直線飛出去，穿透 ----------
let _jyTex = null;
function jyTex() { if (_jyTex) return _jyTex;
  const mkc = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; };
  // 劍氣：前端是尖的劍鋒（上方），兩側平直，尾端慢慢淡掉——頭尾明顯不同，看得出是往哪邊飛的「劍」而不是一道光束
  const blade = mkc(48, 192, x => { const path = k => { x.beginPath(); x.moveTo(24, 3); x.lineTo(24 + 15 * k, 58); x.lineTo(24 + 12 * k, 190); x.lineTo(24 - 12 * k, 190); x.lineTo(24 - 15 * k, 58); x.closePath(); };
    const g = x.createLinearGradient(0, 0, 0, 192); g.addColorStop(0, 'rgba(190,240,255,1)'); g.addColorStop(0.3, 'rgba(110,205,255,0.95)'); g.addColorStop(0.7, 'rgba(50,150,230,0.45)'); g.addColorStop(1, 'rgba(30,110,200,0)');
    x.shadowColor = 'rgba(90,200,255,0.9)'; x.shadowBlur = 5; x.fillStyle = g; path(1); x.fill(); x.shadowBlur = 0;
    const w = x.createLinearGradient(0, 0, 0, 192); w.addColorStop(0, 'rgba(255,255,255,1)'); w.addColorStop(0.35, 'rgba(255,255,255,0.95)'); w.addColorStop(0.75, 'rgba(235,252,255,0.35)'); w.addColorStop(1, 'rgba(235,252,255,0)'); x.fillStyle = w; path(0.42); x.fill();
    x.strokeStyle = 'rgba(255,255,255,0.95)'; x.lineWidth = 1.6; x.lineJoin = 'miter'; x.beginPath(); x.moveTo(24 - 15, 58); x.lineTo(24, 3); x.lineTo(24 + 15, 58); x.stroke(); });   // 劍鋒的兩道刃線
  const line = mkc(32, 64, x => { const g = x.createLinearGradient(0, 0, 32, 0); g.addColorStop(0, 'rgba(60,160,235,0)'); g.addColorStop(0.35, 'rgba(120,215,255,0.85)'); g.addColorStop(0.5, 'rgba(255,255,255,1)'); g.addColorStop(0.65, 'rgba(120,215,255,0.85)'); g.addColorStop(1, 'rgba(60,160,235,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 64); });
  return _jyTex = { blade, line }; }
// solid＝true：不疊加發光，劍的形狀才不會糊成一團光
const jyMat = (map, op, solid) => { const m = new THREE.MeshBasicMaterial({ map, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, blending: solid ? THREE.NormalBlending : THREE.AdditiveBlending }); m.userData.fx = true; return m; };
// 從 (sx,sz) 朝角度 ang 飛 len：o.w＝命中半徑、o.size＝劍光大小、o.delay＝延後幾秒出手、o.onHit(e)
function jyQi(sx, sz, ang, len, speed, o) {
  const g = new THREE.Group(), m = new THREE.Mesh(RG_PLANE, jyMat(jyTex().blade, 1, true)), nx = Math.sin(ang), nz = Math.cos(ang), T = len / speed, hit = new Set(), s = o.size || 1, dl = o.delay || 0;
  m.rotation.x = -Math.PI / 2; m.scale.set(0.75 * s, 3.0 * s, 1); m.position.set(0, 0, 1.2 * s); g.add(m); const m2 = new THREE.Mesh(RG_PLANE, m.material); m2.rotation.set(-Math.PI / 2, Math.PI / 2, 0); m2.scale.copy(m.scale); m2.position.copy(m.position); g.add(m2); g.rotation.y = Math.atan2(-nx, -nz); g.position.set(sx, 1.0, sz); g.visible = !dl;   // 劍尖朝 -Z，讓 -Z 對準飛行方向
  addFx(g, dl + T + 0.12, f => { const t = f.t - dl; if (t < 0) return; g.visible = true; const k = Math.min(1, t / T), x = sx + nx * len * k, z = sz + nz * len * k; g.position.set(x, 1.0, z); m.material.opacity = k >= 1 ? Math.max(0, 1 - (t - T) / 0.12) : 1;
    if (k < 1 && o.onHit) for (const e of enemiesInRadius(x, z, o.w || 0.9)) if (!hit.has(e)) { hit.add(e); o.onHit(e); } }); }

// ---------- 靈雨之氣：疊在敵人身上的水珠（頭上轉的小光點），疊滿 3 點引爆 ----------
const JY_M = []; let _jyDot = null;
function jyMarkOf(e) { let m = e.jyM; if (m) return m; m = e.jyM = { n: 0, t: 0, g: new THREE.Group() }; _jyDot = _jyDot || glowMat(JY.col, 1);
  for (let i = 0; i < 3; i++) { const s = new THREE.Sprite(_jyDot); s.scale.set(0.55, 0.55, 1); s.position.set(Math.sin(i * 2.094) * 0.42, 0, Math.cos(i * 2.094) * 0.42); m.g.add(s); } scene.add(m.g); JY_M.push(e); return m; }
function jyMark(hp, e, once) {
  const h = RAW(hp); if (!e.alive || !isFoe(e)) return; if (once) { if (once.has(e)) return; once.add(e); }
  const m = jyMarkOf(e);
  m.n++; m.t = G.t + (h.flags && h.flags.jiuyu ? 12 : 8); sfx('j_drop');
  if (m.n >= 3) { m.n = 0; jyBurst(h, e); } }
// 被引爆的敵人往後一仰、彈起來一下（怪物模型沒有受擊動畫，用傾斜＋小跳做出來）
const JY_FL = [];
function jyFlinch(e) { if (!e.mesh || e.boss) return; if (!JY_FL.includes(e)) JY_FL.push(e); e.jyFl = 0; e.mesh.rotation.order = 'YXZ'; }
function jyFlinchTick(dt) { for (let i = JY_FL.length - 1; i >= 0; i--) { const e = JY_FL[i]; e.jyFl += dt; const k = Math.min(1, e.jyFl / 0.38), w = Math.sin(Math.PI * k);
    if (e.mesh) { e.mesh.rotation.x = -0.5 * w; if (!e.rgM) e.mesh.position.y = 0.45 * w; } if (k >= 1 || !e.alive) { if (e.mesh) { e.mesh.rotation.x = 0; if (!e.rgM) e.mesh.position.y = 0; } JY_FL.splice(i, 1); } } }
function jyTick(dt) {
  for (let i = JY_M.length - 1; i >= 0; i--) { const e = JY_M[i], m = e.jyM;
    if (!m || !e.alive || !m.n || G.t > m.t) { if (m) scene.remove(m.g); e.jyM = null; JY_M.splice(i, 1); continue; }
    m.g.position.set(e.x, (e.height || 2) + 0.75 + (e.mesh ? e.mesh.position.y : 0), e.z); m.g.rotation.y += dt * 3; m.g.children.forEach((s, j) => { s.visible = j < m.n; }); }
  for (const h of G.heroes) if (h.jyRe && G.t >= h.jyRe.t) { h.cds[h.jyRe.slot] = Math.max(h.cds[h.jyRe.slot], h.jyRe.full - (G.t - h.jyRe.t0)); h.jyRe = null; }   // 逆江三折：時間內沒有再衝，開始算原本的冷卻
}
// 引爆：對本體造成大傷害，向四周射出劍氣（R「劍靈靈雨」強化傷害與劍氣數量）
function jyBurst(h, e) {
  const L = slotLv(h, h.def.skills.indexOf('jy_spirit')) || 0, src = castProxy(h, SK.jy_spirit), n = JY.rN(L), aw = rgAw(h, 'jy_spirit'), a0 = Math.random() * 6.28, x = e.x, z = e.z;
  damage(src, e, (150 + getDmg(h)) * JY.rMul(L), false); jyFlinch(e);
  if (G.t - (h.jyBT || -9) > 0.6) { h.jyBT = G.t; h.jyBN = 0; } if (++h.jyBN === 3 && G.t - (h.jyVT || -99) > 14 && typeof VOICE !== 'undefined') { h.jyVT = G.t; VOICE.play(h.key, 'r', 0, !!h.isPlayer); }   // 一口氣引爆三隻以上：偶爾說一句「雨落，劍成。」
  for (let i = 0; i < n; i++) jyQi(x, z, a0 + i / n * Math.PI * 2, 7, 26, { w: 1.0, onHit: o => { if (o === e) return; damage(src, o, getDmg(h) * 0.6, false);
    if (aw && !(o.jyAwT > G.t)) { o.jyAwT = G.t + 2; jyMark(h, o); } } });   // 覺醒「一劍化雨」：劍氣也能疊靈雨之氣（同一隻每 2 秒一次）
  fxRing(x, z, 2.4, JY.col, 0.4); fxBurst(x, 1.2, z, JY.core, 8, 8, 0.18, 0.35); sfx('j_burst'); if (h.isPlayer) G.shake = Math.max(G.shake, 0.25);
  if (G.state !== 'demo' && (h.jyCh || 0) < JY.rainN && (h.jyCh = (h.jyCh || 0) + 1) >= JY.rainN && h.isPlayer && aw) { msg(TR('劍雨蓄滿了！按 R 施放'), 'good'); sfx('lvl'); }   // 每次引爆替「劍雨」蓄 1 點（還沒學 R、還沒覺醒時也照樣累積，只是不顯示），只能存一發；覺醒 R 之後才能放
  if (h.flags && h.flags.jiuyu) { h.mp = Math.min(h.maxMp, h.mp + h.maxMp * 0.04); for (let s = 0; s < 3; s++) h.cds[s] = Math.max(0, h.cds[s] - 0.5); }   // 靈雨劍
}

// ---------- 技能 ----------
Object.assign(SK, {
  jy_storm: { name: TR('暴雨狂濤'), icon: '🌧️', max: 4, mana: [50, 55, 60, 65], cd: [6, 5.5, 5, 4.5], target: 'point', range: 9, clamp: true, aoe: 3, ai: 'line', anim: '1H_Melee_Attack_Stab',
    desc: L => TR`向前方扇形（60 度、距離 9）連續射出 ${JY.qn(L)} 道劍氣，每道穿透並造成 ${JY.q(L)}＋25% 攻擊力的傷害（同一個敵人被第二道以後打中只受 30%）。命中的敵人疊 1 點靈雨之氣。`,
    cast(h, L, x, z) { jyStorm(h, L, x, z); } },
  jy_dash: { name: TR('無帆逆江行'), icon: '⛵', max: 4, mana: 60, cd: [9, 8, 7, 6], target: 'point', range: 9, clamp: true, aoe: 1.9, ai: 'line',
    desc: L => TR`提劍向前突刺 9 距離。衝刺途中無敵，並把敵人的遠程攻擊彈回去打發射者；碰到的敵人受到 ${JY.w(L)}＋80% 攻擊力的傷害、被往左右推開 2.5，並疊 1 點靈雨之氣。`,
    cast(h, L, x, z) { const r = RAW(h), slot = r.def.skills.indexOf('jy_dash');
      if (rgAw(r, 'jy_dash')) { if (r.jyRe && G.t < r.jyRe.t) { r.mp = Math.min(r.maxMp, r.mp + lvOf(SK.jy_dash.mana, L)); r.cds[slot] = Math.max(0.1, r.jyRe.full - (G.t - r.jyRe.t0)); r.jyRe = null; JY.mute = G.t; }   // 覺醒的第二段：不耗魔力，冷卻從第一段算起
        else { r.jyRe = { t: G.t + 3.3, t0: G.t, full: r.cds[slot], slot }; r.cds[slot] = 0.35;
          if (G.state === 'demo') { const bx = r.x, bz = r.z; rgLater(0.8, () => { if (G.state === 'demo' && r.alive && r.jyRe) tryCast(r, slot, bx, bz); }); } } }
      jyDash(h, L, x, z); } },
  jy_ripple: { name: TR('秋水動漣漪'), icon: '💧', max: 4, mana: [70, 75, 80, 85], cd: [10, 9, 8, 7], target: 'point', range: 13, clamp: true, aoe: 4, ai: 'line', anim: '1H_Melee_Attack_Slice_Diagonal',
    desc: L => TR`向前方扇形（50 度、距離 13）射出一道劍氣，一化二、二化四……最後化為三十二道。造成 ${JY.e(L)}＋90% 攻擊力的傷害——離九雨越遠越痛（貼身 60%、最遠 160%）。命中的敵人疊 1 點靈雨之氣。`,
    cast(h, L, x, z) { jyRipple(h, L, x, z); } },
  jy_spirit: { name: TR('劍靈靈雨'), icon: '🗡️', max: 3, ult: true, passive: true, mana: 0, cd: 0, target: 'none', aoe: 0, demoRingAw: 4.6,
    desc: L => TR`【被動】暴雨狂濤、無帆逆江行、秋水動漣漪命中時各替敵人疊 1 點靈雨之氣（持續 8 秒）。疊滿 3 點立刻引爆：對牠造成 150＋100% 攻擊力的傷害，並向四周射出 4 道穿透的劍氣（每道 60% 攻擊力）。<br>學習這招後：引爆傷害 +${Math.round((JY.rMul(L) - 1) * 100)}%，劍氣變成 ${JY.rN(L)} 道。`,
    cast() {} },
});
for (const k of ['jy_storm', 'jy_dash', 'jy_ripple', 'jy_spirit']) SK[k].sc = 'agi';

// Q 暴雨狂濤：一陣劍氣
function jyStorm(hp, L, x, z) {
  const h = RAW(hp), a = dirTo(h, x, z, 9, true), n = JY.qn(L), once = new Set(), cnt = new Map(), waves = rgAw(h, 'jy_storm') ? 2 : 1, T = 0.34; let t = 0, fired = 0; h.face = h.faceT = a.ang; h.reqSpeed = 2;
  const fire = wave => { const ang = a.ang + (Math.random() - 0.5) * Math.PI / 3, off = (Math.random() - 0.5) * 1.2;
    jyQi(h.x + a.nx * 0.8 + a.nz * off, h.z + a.nz * 0.8 - a.nx * off, ang, 9, 36, { w: 0.9, size: 1.25, onHit: e => { const c = cnt.get(e) || 0; cnt.set(e, c + 1);
      damage(hp, e, (JY.q(L) + getDmg(h) * 0.25) * (c ? 0.3 : 1) * (wave && e.jyM && e.jyM.n ? 1.5 : 1), false); if (c < 2) fxBurst(e.x, 1, e.z, JY.core, 2, 4, 0.16, 0.25); if (!c) jyFlinch(e); jyMark(hp, e, once); } }); };
  sfx('j_storm');
  h.action = { cancel() {}, update(dt) { t += dt; h.face = h.faceT = a.ang; const wave = Math.min(waves - 1, Math.floor(t / 0.4)), tw = t - wave * 0.4, want = wave * n + Math.min(n, Math.floor(tw / T * n) + 1);
    if (wave && fired === n) { cnt.clear(); h.reqAnim = '1H_Melee_Attack_Stab'; h.reqSpeed = 2; sfx('j_storm'); }   // 覺醒「驟雨不歇」的第二波
    while (fired < want) { fire(wave); fired++; }
    return t >= (waves - 1) * 0.4 + T + 0.08; } };
}

// W 無帆逆江行：無敵突刺，把碰到的敵人往左右撥開
function jyDash(hp, L, x, z) {
  const h = RAW(hp), a = dirTo(h, x, z, 9, true), sx = h.x, sz = h.z, ex = clamp(sx + a.nx * 9, -MAP + 2, MAP - 2), ez = clamp(sz + a.nz * 9, -MAP + 2, MAP - 2), T = 0.26, once = new Set(), was = h.invuln; let t = 0, acc = 0;
  h.face = h.faceT = a.ang; h.invuln = true; h.jyRef = true; h.reqAnim = '1H_Melee_Attack_Stab'; h.reqSpeed = 1.6; sfx('j_dash');
  const g = new THREE.Group(), tr = new THREE.Mesh(RG_PLANE, jyMat(jyTex().line, 0.9)), wk = new THREE.Mesh(RG_PLANE, rgMat(rgTex().streak, 0.7)); tr.rotation.x = wk.rotation.x = -Math.PI / 2; tr.position.y = 1.0; wk.position.y = 0.2; g.add(wk, tr);
  g.rotation.y = Math.atan2(-a.nx, -a.nz); let dist = 0.01, tx = sx, tz = sz;   // tx,tz：光線的前端。只在衝刺途中跟著人走，衝完就留在原地淡掉
  addFx(g, T + 0.45, f => { const fade = f.t < T ? 1 : Math.max(0, 1 - (f.t - T) / 0.45); g.position.set(tx, 0, tz); tr.scale.set(0.7, dist, 1); tr.position.z = dist / 2; wk.scale.set(2.6, dist, 1); wk.position.z = dist / 2; tr.material.opacity = 0.9 * fade; wk.material.opacity = 0.7 * fade; });
  const end = () => { h.invuln = !!was; h.jyRef = false; };
  h.action = { cancel: end, update(dt) { t += dt; const k = Math.min(1, t / T); h.x = sx + (ex - sx) * k; h.z = sz + (ez - sz) * k; h.face = h.faceT = a.ang; dist = Math.hypot(h.x - sx, h.z - sz) + 0.01; tx = h.x; tz = h.z;
    acc += dt; if (acc > 0.03) { acc = 0; fxBurst(h.x, 0.5, h.z, JY.core, 2, 4, 0.18, 0.3); }
    for (const e of enemiesInRadius(h.x, h.z, 1.9)) { if (once.has(e)) continue; damage(hp, e, JY.w(L) + getDmg(h) * 0.8, false); jyMark(hp, e, once); fxBurst(e.x, 1, e.z, JY.col, 5, 6, 0.2, 0.3);
      const s = (e.x - sx) * a.nz - (e.z - sz) * a.nx >= 0 ? 1 : -1; rgShove(null, e, e.x + a.nz * s * 2.5, e.z - a.nx * s * 2.5, 0.2, 0.4); }
    if (k < 1) return false; end(); h.anchor = { x: h.x, z: h.z }; fxRing(h.x, h.z, 1.8, JY.col, 0.3); return true; } };
}

// E 秋水動漣漪：一道劍氣一路分岔成三十二道；越遠越痛
function jyRipple(hp, L, x, z) {
  const h = RAW(hp), a = dirTo(h, x, z, 13, true), LEN = 13, HALF = 25 * Math.PI / 180, S = 5, T = 0.55, ST = T / (S + 1), once = new Set(), back = rgAw(h, 'jy_ripple') && typeof awHomeSword === 'function', hx = h.x, hz = h.z, TB = T + 0.3, DB = 0.36; h.face = h.faceT = a.ang;
  const pt = (s, i) => { const r = LEN * (s + 1) / (S + 1), th = a.ang + (s ? -HALF + 2 * HALF * (i + 0.5) / (1 << s) : 0); return [hx + Math.sin(th) * r, hz + Math.cos(th) * r]; };
  const g = new THREE.Group(), mats = [], segs = [], headMat = jyMat(jyTex().blade, 1, true);
  for (let s = 0; s <= S; s++) { const m = jyMat(jyTex().line, 0); mats.push(m);
    for (let i = 0; i < (1 << s); i++) { const p0 = s ? pt(s - 1, i >> 1) : [hx, hz], p1 = pt(s, i), dx = p1[0] - p0[0], dz = p1[1] - p0[1], l = Math.hypot(dx, dz), q = new THREE.Mesh(RG_PLANE, m), hd = new THREE.Mesh(RG_PLANE, headMat), rot = Math.atan2(-dx, -dz), w = 0.9 - 0.1 * s;
      q.rotation.set(-Math.PI / 2, 0, rot); hd.rotation.set(-Math.PI / 2, 0, rot); hd.scale.set(0.62 + 0.06 * (S - s), 2.4, 1); q.visible = hd.visible = false; g.add(q, hd); segs.push({ q, hd, s, p0, p1, l, w, nx: dx / l, nz: dz / l, rip: false }); } }
  const inCone = () => coneEnemies({ x: hx, z: hz }, a, LEN, Math.cos(HALF + 0.06)), val = d => (JY.e(L) + getDmg(h) * 0.9) * (0.6 + clamp(d / LEN, 0, 1));
  sfx('j_ripple'); let fired = false;
  addFx(g, T + 0.5, f => { const t = f.t;
    mats.forEach((m, s) => { const t1 = ST * (s + 1), o1 = t < ST * s ? 0 : t < t1 ? 1 : Math.max(0, 1 - (t - t1) / 0.32), tb = 0; m.opacity = o1; });
    headMat.opacity = t < T ? 1 : Math.max(0, 1 - (t - T) / 0.22);
    for (const sg of segs) { const k = clamp((t - ST * sg.s) / ST, 0, 1), ext = sg.s === S && t > T ? (t - T) * 9 : 0, d = sg.l * k;   // 這一段長到哪裡；最後一層到頭後再往前飛一小段
      sg.q.visible = k > 0; sg.q.scale.set(sg.w, Math.max(0.01, d), 1); sg.q.position.set(sg.p0[0] + sg.nx * d / 2, 1.0, sg.p0[1] + sg.nz * d / 2);
      sg.hd.visible = k > 0 && (k < 1 || sg.s === S); sg.hd.position.set(sg.p0[0] + sg.nx * (d + ext - 0.9), 1.03, sg.p0[1] + sg.nz * (d + ext - 0.9));
      if (k > 0 && !sg.rip && sg.s > 0 && sg.s < S) { sg.rip = true; if (!(segs.indexOf(sg) & 1)) fxRing(sg.p0[0], sg.p0[1], 0.9 - 0.1 * sg.s, JY.col, 0.3, 0.9); } }   // 分岔點盪開一圈漣漪
    const front = LEN * Math.min(1, t / T);
    if (t <= T + 0.05) for (const e of inCone()) { const d = Math.hypot(e.x - hx, e.z - hz); if (d > front + e.radius || once.has(e)) continue; damage(hp, e, val(d), false); jyFlinch(e); jyMark(hp, e, once); fxBurst(e.x, 1, e.z, JY.core, 4, 5, 0.18, 0.3); }
    if (back && !fired && t >= T) { fired = true; sfx('j_storm');   // 覺醒「漣漪不息」：32 把劍到盡頭後各自追擊附近的敵人（每把連續追 2 個），每下＝這招最近距離傷害的 10%
      const ex = hx + Math.sin(a.ang) * LEN, ez = hz + Math.cos(a.ang) * LEN, foes = enemiesInRadius(ex, ez, 16).sort((p, q) => dist2(p.x, p.z, ex, ez) - dist2(q.x, q.z, ex, ez)), d10 = val(0) * 0.1; let i = 0;
      for (const sg of segs) if (sg.s === S) { awHomeSword(sg.p1[0], sg.p1[1], foes.length ? foes[i % foes.length] : null, 2, 0xbff4ff, e => { damage(hp, e, d10, false); fxBurst(e.x, 1, e.z, JY.core, 3, 4, 0.14, 0.25); }, 0.05 + i * 0.012); i++; } } });
}

// ---------- 覺醒後的主動招「劍雨」：引爆累積 30 次才能放一次。以施放當下的位置為中心，半徑 14，一秒一波、共三波；總傷害＝秋水動漣漪最遠端的 150% ----------
// 不耗魔力、沒有冷卻、不會疊靈雨之氣、不會讓怪後仰；範圍固定在施放的地方，放出去之後人可以自由走動
function jyRainDmg(h) { const L = Math.max(1, slotLv(h, h.def.skills.indexOf('jy_ripple')) || 0); return (JY.e(L) + getDmg(h) * 0.9) * 1.6 * 1.5; }
function jyRain(hp) {
  const h = RAW(hp), cx = h.x, cz = h.z, R = JY.rainR, W = JY.rainW, PER = 110, FALL = 0.26, TOP = 17, src = castProxy(h, SK.jy_spirit), per = jyRainDmg(h) / W;
  const g = new THREE.Group(), mat = jyMat(jyTex().blade, 1, true), bl = [], done = [];
  for (let w = 0; w < W; w++) for (let i = 0; i < PER; i++) { const r = R * Math.sqrt((i + Math.random()) / PER), th = Math.random() * 6.283, s = 1.5 + Math.random() * 0.8, b = new THREE.Group();
    for (let k = 0; k < 2; k++) { const m = new THREE.Mesh(RG_PLANE, mat); m.rotation.set(0, k * Math.PI / 2, Math.PI); m.scale.set(0.75 * s, 3.2 * s, 1); b.add(m); }
    b.rotation.set((Math.random() - 0.5) * 0.16, 0, (Math.random() - 0.5) * 0.16); b.visible = false; g.add(b); bl.push({ b, x: cx + Math.sin(th) * r, z: cz + Math.cos(th) * r, t0: w + Math.random() * 0.55, y1: 1.15 * s, hit: false, i: bl.length }); }
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.975, 1, 72), jyMat(null, 0.9)); ring.material.color.setHex(JY.col); ring.rotation.x = -Math.PI / 2; ring.scale.setScalar(R); ring.position.set(cx, 0.16, cz); g.add(ring);
  if (typeof VOICE !== 'undefined') { h.jyVT = G.t; VOICE.play(h.key, 'r', 0, !!h.isPlayer); }
  fxRing(cx, cz, R, JY.core, 0.5);
  addFx(g, W + 0.9, f => { const t = f.t; ring.material.opacity = t < W ? 0.55 + 0.35 * Math.sin(t * 9) : Math.max(0, 0.9 * (1 - (t - W) / 0.5));
    for (const o of bl) { const k = (t - o.t0) / FALL; if (k < 0) continue;
      if (k < 1) { o.b.visible = true; o.b.position.set(o.x, TOP + (o.y1 - TOP) * k, o.z); continue; }
      if (!o.hit) { o.hit = true; o.b.position.set(o.x, o.y1, o.z); if (o.i % 2 === 0) fxRing(o.x, o.z, 1.3, JY.col, 0.28); if (o.i % 5 === 0) fxBurst(o.x, 0.4, o.z, JY.core, 4, 6, 0.16, 0.3); }
      const q = (t - o.t0 - FALL) / 0.3; o.b.visible = q < 1; if (q < 1) o.b.scale.set(1, Math.max(0.01, 1 - q * q), 1); }   // 插在地上一下子，然後縮進地裡消失
    for (let w = 0; w < W; w++) { if (!done[w] && t >= w - 0.02) { done[w] = 1; sfx('j_storm'); }
      if (done[w] === 1 && t >= w + 0.42) { done[w] = 2; sfx('j_burst'); fxRing(cx, cz, R, JY.col, 0.45); if (h.isPlayer) G.shake = Math.max(G.shake, 0.45);
        for (const e of enemiesInRadius(cx, cz, R)) damage(src, e, per, false); } } });
}

// R 是被動：按了不會施放。技能展示時改成連續放 Q → E → W，讓人看到疊滿引爆
const _tryCast16 = tryCast;
tryCast = function (h, slot, x, z) { const sid = slotSkill(h, slot);
  if (sid && SK[sid].passive) {
    if (G.state !== 'demo') { if (slotLv(h, slot) <= 0) return TR('尚未學習這個技能'); if (!rgAw(h, sid)) return TR('劍靈靈雨是被動技能，不需要施放');
      if (!h.alive || h.stunT > 0) return TR('現在無法施放'); if ((h.jyCh || 0) < JY.rainN) return TR`劍雨還沒蓄滿（${h.jyCh || 0}/${JY.rainN}）——靠引爆靈雨之氣累積`;
      h.jyCh = 0; jyRain(h); return null; }
    const foes = units.filter(isFoe); h.order = { type: 'hold' };
    for (const e of foes) { e.speed = 0; e.dmg = 0; const m = jyMarkOf(e); m.n = 3; m.t = G.t + 8; }
    rgLater(2, () => { if (G.state !== 'demo' || !h.alive) return; for (const e of foes) if (e.alive && e.jyM) { e.jyM.n = 0; jyBurst(h, e); } });
    if (rgAw(h, sid)) for (const e of foes) e.hp = e.maxHp = Math.max(e.maxHp, 60000);   // 覺醒的展示：怪撐得住引爆，才看得到後面的劍雨打在牠們身上
    if (rgAw(h, sid)) rgLater(3.4, () => { if (G.state === 'demo' && h.alive) jyRain(h); });   // 覺醒：接著示範一次劍雨
    return null; }
  return _tryCast16(h, slot, x, z); };

// ---------- 專屬武器：靈雨劍 ----------
sig('jiuyu', { recipe: 680, name: TR('靈雨劍'), icon: '🗡️', comps: ['stormblades'], stats: { dmg: 44, agi: 48, ias: 0.4 }, flags: { jiuyu: 1 },
  note: TR('【普攻】每第三下普攻替目標疊 1 點靈雨之氣。<br>【靈雨之氣】持續時間 8 秒 → 12 秒。<br>【劍靈靈雨】每次引爆回復 4% 最大魔力，並讓暴雨狂濤、無帆逆江行、秋水動漣漪的冷卻各減少 0.5 秒。') });
Object.assign(SIG_FLAG_SK, { jiuyu: ['jy_spirit', () => TR('引爆時回復 4% 魔力，三招冷卻各 -0.5 秒')] });
const _attackHitJy = attackHit;
attackHit = function (u, t) {
  if (t && t.jyRef && u && u.proj && isFoe(u) && u.alive) { fxBeam(V3(t.x, 1.3, t.z), V3(u.x, (u.height || 2) * 0.5, u.z), JY.col, 0.2, 0.12); fxBurst(t.x, 1.3, t.z, JY.core, 5, 5, 0.18, 0.25); damage(t, u, getDmg(u), false); return; }   // 無帆逆江行：把遠程攻擊彈回去
  _attackHitJy(u, t);
  if (!isJiuyu(u) || !u.flags || !u.flags.jiuyu || !t) return; u.jyN = (u.jyN || 0) + 1; if (u.jyN % 3 === 0) jyMark(u, t); };

// ---------- 外型：和師姐凌雲同一種體型；白衣、紅腰帶，壓低的深色斗笠（有一道被砍裂的縫，縫裡看得到一隻眼睛），細長的劍 ----------
Object.assign(HERO_LOOK, { jiuyu: { base: 'Rogue', skin: 'jiuyu', recolor: { hue: 0, sat: 0.05, lit: 2.7, dark: [0.125, 0, 0.25, 0.25] }, show: [],
  anims: { atk: ['1H_Melee_Attack_Slice_Diagonal', '1H_Melee_Attack_Stab'], cast: '1H_Melee_Attack_Slice_Diagonal' } } });
// 發光效果是另外畫一層疊上去的，不會被一般的物件擋住，所以斗笠後面的光會「透」到斗笠上。這個全黑的錐面只畫在發光那一層，專門用來擋光
const JY_OCC = new THREE.MeshBasicMaterial({ color: 0x000000, side: THREE.DoubleSide });
// 走路、跑步時改成反手握劍（劍尖朝後下方）：正握的話手一擺，劍就會穿過那頂大斗笠
function jySwordGrip(h, dt) { const c = h.char, sw = c.jySword, run = (h.moving || h.loopAnim) && !h.action && !(h.swingT > 0) && !(c.lockT > 0) && h.alive;
  sw.rotation.x += ((run ? Math.PI * 0.92 : 0) - sw.rotation.x) * Math.min(1, dt * 14); sw.position.y = 0.033 + 0.1 * Math.sin(sw.rotation.x); }
// 斗笠的錐面（底在 y=-0.5、尖在 y=0.5，半徑 1）：在角度 at 的地方有一道砍痕，笠緣處寬 gap，往上越來越窄，到高度比例 top 收成一個尖
function jyHatGeo(at, gap, top) { const NA = 36, NV = 10, pos = [], idx = [], TAU = Math.PI * 2;
  for (let j = 0; j <= NV; j++) { const v = j / NV, w = gap * Math.max(0, 1 - v / top), r = 1 - v; for (let i = 0; i <= NA; i++) { const th = at + w / 2 + (TAU - w) * i / NA; pos.push(Math.sin(th) * r, v - 0.5, Math.cos(th) * r); } }
  for (let j = 0; j < NV; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + NA + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
// 這個體型左耳上有一只耳環（和身體是同一張網格）：九雨不戴，複製一份網格，把耳環那兩小塊縮進頭裡
let _jyBody = null;
function jyNoEarring(c) { let sm = null; c.model.traverse(o => { if (o.isSkinnedMesh && !sm) sm = o; }); if (!sm || !sm.geometry.index) return;
  if (!_jyBody) { const g = sm.geometry.clone(), P = g.attributes.position, n = P.count, par = Array.from({ length: n }, (_, i) => i), find = i => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; }, uni = (a, b) => { a = find(a); b = find(b); if (a !== b) par[a] = b; };
    const key = new Map(); for (let i = 0; i < n; i++) { const k = P.getX(i).toFixed(3) + ',' + P.getY(i).toFixed(3) + ',' + P.getZ(i).toFixed(3); if (key.has(k)) uni(i, key.get(k)); else key.set(k, i); }
    const I = g.index.array; for (let i = 0; i < I.length; i += 3) { uni(I[i], I[i + 1]); uni(I[i], I[i + 2]); }
    const comp = new Map(); for (let i = 0; i < n; i++) { const r = find(i); let q = comp.get(r); if (!q) comp.set(r, q = { v: [], ok: true }); q.v.push(i); const x = P.getX(i), y = P.getY(i); if (x < 0.41 || x > 0.58 || y < 1.31 || y > 1.49) q.ok = false; }
    for (const q of comp.values()) if (q.ok && q.v.length < 60) for (const i of q.v) P.setXYZ(i, 0.3, 1.5, 0);   // 整小塊都落在左耳垂那個範圍裡的就是耳環
    P.needsUpdate = true; _jyBody = g; }
  sm.geometry = _jyBody; }
Object.assign(HERO_PARTS, {
  jiuyu(b, c) { if (c && c.model) jyNoEarring(c); const hair = M(0x08090c, 0, { roughness: 0.5 }), straw = M(0x150e08, 0, { roughness: 0.95 }), strawD = M(0x070503, 0, { roughness: 1 }), red = M(0x8a0a0a, 0, { roughness: 0.8 }), steel = M(0xeef8ff, 0x3a90b0, { metalness: 0.8, roughness: 0.2 }), grip = M(0x1a1a20, 0, { roughness: 0.8 }), gold = M(0xd8b050, 0x403008, { metalness: 0.7, roughness: 0.35 });
    straw.side = strawD.side = THREE.DoubleSide;
    b.head.add(mk(GEO.sph, hair, 0, 0.42, -0.4, 0.4, 0.4, 0.14));   // 後腦往後梳攏的地方（薄薄一片，接住下面的長髮）
    // 貼著背直直垂到腰的長髮（遊戲裡換成會飄的那排，見 looks2.js 的 LOOK_HAIR）
    tailTag(b, () => { for (let i = 0; i < 5; i++) { const sx = (i - 2) * 0.1; hairTube(b, hair, t => [sx * (1 - 0.35 * t), 0.5 - 1.2 * t, -0.5 - 0.1 * Math.sin(Math.min(1, t * 1.8) * Math.PI / 2) + 0.05 * t], 0.065, 0.03, 12); } });
    // 斗笠：又大又低，壓到眼睛上方；右前方（頭像拍攝的那一側）被砍出一道裂縫
    const hat = new THREE.Group(), R = 1.22, H = 0.6, AT = -0.38, geo = jyHatGeo(AT, 0.085, 0.5), ringGeo = new THREE.TorusGeometry(1, 0.012, 5, 40); hat.position.set(0, 0.5, 0.02); hat.rotation.x = 0.13;
    hat.add(mk(geo, straw, 0, H / 2, 0, R, H, R), mk(geo, strawD, 0, H / 2 - 0.035, 0, R * 1.02, H, R * 1.02));
    if (typeof GLOW_LAYER !== 'undefined') { const occ = mk(new THREE.ConeGeometry(1, 1, 30, 1, true), JY_OCC, 0, H / 2 - 0.01, 0, R * 0.995, H, R * 0.995); occ.layers.set(GLOW_LAYER); occ.userData.noGlow = true; hat.add(occ); }   // 笠面與內襯
    hat.add(mk(GEO.sphLow, strawD, 0, H + 0.02, 0, 0.07, 0.07, 0.07));
    for (const k of [0.25, 0.44]) { const ring = mk(ringGeo, strawD, 0, H * (1 - k) + 0.012, 0, R * k, R * k, 0.25); ring.rotation.x = Math.PI / 2; hat.add(ring); }   // 編織的環紋（在砍痕上方，不會被切斷）
    b.head.add(hat);
    const eye = mk(GEO.sphLow, M(0xdff6ff, 0x8fe6ff), -0.2, 0.425, 0.447, 0.02, 0.02, 0.01); b.head.add(eye);   // 裂縫底下那隻眼睛裡的一點寒光
    // 紅腰帶：繞腰一圈，左前方打結垂下兩條
    if (b.spine) { const band = mk(GEO.cyl, red, 0, 0.13, 0.0, 0.43, 0.11, 0.385); b.spine.add(band, mk(GEO.sphLow, red, -0.14, 0.13, 0.385, 0.07, 0.06, 0.05));
      for (const [dx, len, rz] of [[-0.18, 0.34, 0.12], [-0.1, 0.44, -0.05]]) { const t = mk(GEO.box, red, dx, 0.11 - len / 2, 0.4, 0.08, len, 0.02); t.rotation.z = rz; b.spine.add(t); } }
    // 細長的劍（自己做的，劍身沒有缺口）：和原本的劍握在同一個位置、同一個方向
    if (b.handslotr) { const sw = new THREE.Group(); sw.position.set(0, 0.033, 0);   // 手上的掛點：劍身沿著 +Y，握柄在掛點原點附近（和原本那把劍一樣）
      sw.add(mk(GEO.cyl8, grip, 0, -0.12, 0, 0.03, 0.36, 0.03), mk(GEO.sphLow, gold, 0, -0.32, 0, 0.045, 0.045, 0.045), mk(GEO.box, gold, 0, 0.1, 0, 0.22, 0.05, 0.04), mk(GEO.box, steel, 0, 0.82, 0, 0.065, 1.4, 0.018), mk(GEO.cone6, steel, 0, 1.61, 0, 0.0325, 0.18, 0.009));
      b.handslotr.add(sw); if (c) c.jySword = sw; } },
});
// ---------- 電腦隊友怎麼用九雨的招 ----------
// 想法：Q、E 先替怪疊靈雨之氣，再用 W 衝過已經有氣的怪把牠們引爆；E 盡量朝遠的怪放（越遠越痛）；血少時不往怪堆裡衝
function jyCone(h, foes, nx, nz, range, cosHalf, far) { let n = 0; for (const e of foes) { const dx = e.x - h.x, dz = e.z - h.z, d = Math.hypot(dx, dz); if (d > range + e.radius) continue; if (d > 1.5 && (dx * nx + dz * nz) / d < cosHalf) continue; n += (far ? 0.6 + Math.min(1, d / range) : 1) * (e.boss ? 3 : e.elite ? 2 : 1); } return n; }
function jyBestCone(h, foes, range, cosHalf, far) { let best = null, bs = 0; for (const e of foes) { const dx = e.x - h.x, dz = e.z - h.z, d = Math.hypot(dx, dz); if (d < 0.5 || d > range) continue; const n = jyCone(h, foes, dx / d, dz / d, range, cosHalf, far); if (n > bs) { bs = n; best = { x: e.x, z: e.z, n }; } } return best; }
function jyAi(h, foes) {
  if (!foes.length) return;
  if (h.jyRe && G.t < h.jyRe.t && h.jyBack && rgCan(h, 1)) { const b = h.jyBack; h.jyBack = null; if (!tryCast(h, 1, b.x, b.z)) return; }   // 覺醒「逆江三折」的第二段：衝回原本的位置
  if ((h.jyCh || 0) >= JY.rainN && !h.isPlayer) { let n = 0; for (const e of foes) if (Math.hypot(e.x - h.x, e.z - h.z) < JY.rainR - 2) n += e.boss ? 4 : e.elite ? 2 : 1; if (n >= 8 && rgAw(h, 'jy_spirit')) tryCast(h, 3, h.x, h.z); }   // 劍雨蓄滿：身邊怪夠多就放
  if (rgCan(h, 0)) { const b = jyBestCone(h, foes, 9, 0.86, false); if (b && (b.n >= 2 || h.mp > h.maxMp * 0.5) && !tryCast(h, 0, b.x, b.z)) return; }
  if (rgCan(h, 2)) { const b = jyBestCone(h, foes, 13, 0.9, true); if (b && b.n >= 1.6 && !tryCast(h, 2, b.x, b.z)) return; }
  if (rgCan(h, 1) && h.hp > h.maxHp * 0.4) { let best = null, bs = 0;   // W：路上有「已經有靈雨之氣」的怪才衝（引爆用），而且越多越好
    for (const e of foes) { const dx = e.x - h.x, dz = e.z - h.z, d = Math.hypot(dx, dz); if (d < 1 || d > 9 || !(e.jyM && e.jyM.n)) continue; const nx = dx / d, nz = dz / d; let n = 0;
      for (const o of foes) { const ox = o.x - h.x, oz = o.z - h.z, al = ox * nx + oz * nz; if (al < 0 || al > 9.5 || Math.abs(ox * nz - oz * nx) > 1.9 + o.radius) continue; n += (o.jyM && o.jyM.n ? o.jyM.n : 0.3); }
      if (n > bs) { bs = n; best = { x: h.x + nx * 9, z: h.z + nz * 9 }; } }
    if (best && bs >= 2) { h.jyBack = { x: h.x, z: h.z }; if (!tryCast(h, 1, best.x, best.z)) return; } }
}
const _aiCast16 = aiCast;
aiCast = function (h, foes) { if (h.key === 'jiuyu') return jyAi(h, foes); return _aiCast16(h, foes); };

// ---------- 掛鉤 ----------
const _update16 = update;
update = function (dt) { _update16(dt); for (const h of G.heroes) if (h.key === 'jiuyu' && h.char && h.char.jySword) jySwordGrip(h, dt); if (JY_M.length || G.heroes.some(h => h.jyRe)) jyTick(dt); if (JY_FL.length) jyFlinchTick(dt); };
const _resetWorld16 = resetWorld;
resetWorld = function () { for (const e of JY_M) if (e.jyM) { scene.remove(e.jyM.g); e.jyM = null; } JY_M.length = 0; JY_FL.length = 0; return _resetWorld16.apply(this, arguments); };
const _kill16 = kill;
kill = function (u, src) { if (u && u.kind === 'hero' && u.key === 'jiuyu') { u.jyRef = false; u.jyRe = null; } return _kill16(u, src); };

