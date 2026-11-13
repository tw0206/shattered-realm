'use strict';
// ================= 第 17 位英雄：荊棘芳華·蘿賽塔（改版「芳華引墨」）=================
// 這個檔案要在 hero16.js 之後、ui.js 之前載入（沿用 hero15.js 的搬動敵人、延遲、覺醒判斷等工具）。
// 設計稿：芳華引墨_設計稿.md。核心機制：
//   環舞＝普攻時自動繞著目標走；舞韻＝一直在移動就越疊越高（攻速、跑速）；
//   舞步＝每一招出手的瞬間有一小段無敵，用它閃掉首領的招叫「踏花」，有獎勵。

// ---------- 資料 ----------
HEROES.rosetta = { name: TR('荊棘芳華·蘿賽塔'), short: TR('蘿'), realm: TR('艾爾蘭'), role: TR('舞者・近戰'), color: '#e0527a',
  desc: TR('艾爾蘭王都歌劇院的首席舞者。裂隙打開的那一晚，演出停在最後一幕之前；她把舞衣上的緞帶換成帶刺的長鞭，要把那場沒跳完的舞跳完。普攻時會繞著敵人起舞，每第三下是打到身邊所有敵人的迴旋鞭；一直移動就越跳越快，每一招出手的瞬間都能閃過攻擊。'),
  base: { hp: 600, mp: 290, dmg: 33, armor: 2, atkInt: 1.15, range: 4.2, speed: 5.8, hpReg: 1.6, mpReg: 1.0 }, grow: { hp: 64, mp: 22, dmg: 4.0, armor: 0.4 },
  skills: ['rs_rose', 'rs_iris', 'rs_poppy', 'rs_finale'], build: ['blade', 'gloves', 'boots', 'stormblades', 'axe', 'flameblade', 'godslayer', 'gem', 'bulwark'] };
Object.assign(HERO_ATTR, { rosetta: { pri: 'agi', str: [17, 1.8], agi: [26, 3.0], int: [15, 1.5] } });
HEROES.rosetta.attr = HERO_ATTR.rosetta; HEROES.rosetta.pri = 'agi'; HERO_KEYS.push('rosetta');

// 要調整強度改這裡
const RS = { rose: 0xe8244e, iris: 0x7d6bff, poppy: 0xff7a3a, gold: 0xffd24a, vine: 0x2f8a4a, petal: 0xffa8c0, white: 0xfff4f8,
  orbit: 0.6, back: 0.8,  // 環舞時的移動速度＝跑速的幾成；被貼近時每秒最多往外退多少
  spinN: 3, spinMul: 0.6,     // 每第幾下普攻是迴旋鞭（打到身邊一整圈）；迴旋鞭的傷害是平常的幾成
  arcDeg: 50, arcMul: 0.55,   // 普攻的鞭子掃過目標左右各幾度；掃到的其他敵人受到幾成傷害
  cap: 10, capSig: 14, ias: 0.03, ms: 0.015, gain: 1, still: 1.5, decay: 2,   // 舞韻：上限、每層攻速／跑速、每秒幾層、停多久開始掉、每秒掉幾層
  stepGain: 3, stepHeal: 0.04, stepGap: 0.8,    // 踏花：舞韻 +3、回復 4% 生命、兩次踏花至少隔幾秒
  threat: 0.08,          // 不是首領打的，但一下超過最大生命的這個比例，也算可以「踏花」的攻擊
  qLen: 8, qW: 1.3, qSide: 1.8, q: L => 45 + 40 * L, qBleed: L => 6 + 6 * L, bleedT: 4, bleedUp: 1.2,
  wLen: 7, wW: 1.6, w: L => 30 + 35 * L,
  eR: 5.5, e: L => 50 + 45 * L, tranceT: 3, slow: 0.4, miss: 0.3,
  rR: 8, rDur: L => 5 + L, r: L => 100 + 120 * L, rTick: L => 15 + 15 * L, rPull: L => 30 + 30 * L, rEnd: L => 120 + 120 * L };
const isRosetta = u => !!u && u.kind === 'hero' && u.key === 'rosetta';
const rsCap = h => (h.flags && h.flags.rosetta ? RS.capSig : RS.cap);

// ---------- 特效用的貼圖與零件 ----------
let _rsTex = null; const _rsFlower = {};
function rsTex() { if (_rsTex) return _rsTex;
  const mkc = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; };
  // 鞭子：中間一條藤，兩側交錯長出暗紅色的刺（直向＝從握把到鞭梢）
  const whip = mkc(32, 256, x => { x.fillStyle = 'rgba(28,92,48,1)'; x.fillRect(11, 0, 10, 256); x.fillStyle = 'rgba(96,190,110,1)'; x.fillRect(14, 0, 4, 256);
    x.fillStyle = 'rgba(150,22,40,1)'; for (let i = 0; i < 16; i++) { const y = 8 + i * 16, s = i & 1 ? 1 : -1; x.beginPath(); x.moveTo(16 + s * 5, y - 5); x.lineTo(16 + s * 15, y); x.lineTo(16 + s * 5, y + 5); x.closePath(); x.fill(); } });
  // 一道拖尾：橫向中間亮、兩邊淡；直向前亮後淡。顏色靠材質去染
  const streak = mkc(32, 128, x => { const g = x.createLinearGradient(0, 0, 32, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 128);
    x.globalCompositeOperation = 'destination-in'; const a = x.createLinearGradient(0, 0, 0, 128); a.addColorStop(0, 'rgba(0,0,0,1)'); a.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = a; x.fillRect(0, 0, 32, 128); });
  return _rsTex = { whip, streak }; }
// 一朵五瓣的花（從正上方看）
function rsFlowerTex(col) { if (_rsFlower[col]) return _rsFlower[col];
  const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'), C = new THREE.Color(col), rgb = k => `rgba(${Math.round(Math.min(1, C.r * k) * 255)},${Math.round(Math.min(1, C.g * k) * 255)},${Math.round(Math.min(1, C.b * k) * 255)},1)`;
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283, px = 48 + Math.sin(a) * 22, py = 48 - Math.cos(a) * 22, g = x.createRadialGradient(48, 48, 4, px, py, 26); g.addColorStop(0, rgb(0.62)); g.addColorStop(0.55, rgb(1)); g.addColorStop(1, rgb(1.35));
    x.fillStyle = g; x.beginPath(); x.ellipse(px, py, 17, 23, a, 0, 6.283); x.fill(); x.strokeStyle = rgb(0.55); x.lineWidth = 1.2; x.stroke(); }
  x.fillStyle = '#ffd860'; x.beginPath(); x.arc(48, 48, 8, 0, 6.283); x.fill(); x.fillStyle = '#b8801c'; for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; x.beginPath(); x.arc(48 + Math.sin(a) * 4.5, 48 + Math.cos(a) * 4.5, 1.3, 0, 6.283); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return _rsFlower[col] = t; }
const rsMat = (map, op, col, add) => { const m = new THREE.MeshBasicMaterial({ map, color: col === undefined ? 0xffffff : col, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending }); m.userData.fx = true; return m; };
const rsSprite = (col, size) => { const m = new THREE.SpriteMaterial({ map: rsFlowerTex(col), transparent: true, depthWrite: false, toneMapped: false }); m.userData.fx = true; const s = new THREE.Sprite(m); s.scale.set(size, size, 1); return s; };
// 地上開出一朵花：由小長大，最後淡掉
function rsBloom(x, z, col, size, dur) { const m = new THREE.Mesh(RG_PLANE, rsMat(rsFlowerTex(col), 1)), r0 = Math.random() * 6.283; m.rotation.set(-Math.PI / 2, 0, r0); m.position.set(x, 0.14 + Math.random() * 0.04, z);
  addFx(m, dur || 1.2, (f, k) => { const s = size * (1 - Math.pow(1 - Math.min(1, k * 3.2), 3)); m.scale.set(s, s, 1); m.rotation.z = r0 + k * 0.5; m.material.opacity = k < 0.65 ? 1 : Math.max(0, 1 - (k - 0.65) / 0.35); }); }
const rsPetals = (x, y, z, col, n) => { fxBurst(x, y, z, col, n, 4.5, 0.14, 0.55); fxBurst(x, y, z, RS.white, Math.max(1, n >> 1), 3, 0.1, 0.45); };
// 一條會彎的帶子（鞭子、彩帶都用它）：n 段，每一格重新給中心線上的點
const RS_N = 16;
function rsStrip(n, mat) { const g = new THREE.BufferGeometry(), U = new Float32Array((n + 1) * 4), I = [];
  for (let i = 0; i <= n; i++) { U[i * 4] = 0; U[i * 4 + 1] = i / n; U[i * 4 + 2] = 1; U[i * 4 + 3] = i / n; if (i < n) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((n + 1) * 6), 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(I); g.userData = { fx: true, n };
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; return m; }
function rsStripSet(m, pts, wf) { const P = m.geometry.attributes.position.array, n = m.geometry.userData.n;
  let ux = 1, uz = 0;   // 帶子的寬要往哪邊攤開：照它在地面上的走向取垂直方向；整條垂直往下時沒有走向，就沿用上一節的
  for (let i = 0; i <= n; i++) { const p = pts[i], q = pts[Math.min(n, i + 1)], o = pts[Math.max(0, i - 1)], dx = q[0] - o[0], dz = q[2] - o[2], l = Math.hypot(dx, dz), w = wf(i / n); if (l > 0.02) { ux = dz / l; uz = -dx / l; } else if (pts.side) { ux = pts.side[0]; uz = pts.side[1]; } const px = ux * w, pz = uz * w;
    P[i * 6] = p[0] + px; P[i * 6 + 1] = p[1]; P[i * 6 + 2] = p[2] + pz; P[i * 6 + 3] = p[0] - px; P[i * 6 + 4] = p[1]; P[i * 6 + 5] = p[2] - pz; }
  m.geometry.attributes.position.needsUpdate = true; }
const rsWhipW = s => 0.24 * (1 - 0.5 * s), RS_RING = new THREE.RingGeometry(0.965, 1, 72);
// 手現在在哪裡（鞭子、手上的緞帶都從這裡出去）
const _rsV = new THREE.Vector3();
function rsHand(h, left) { const b = h.char && h.char.bones && h.char.bones[left ? 'handslotl' : 'handslotr'];
  if (b && h.mesh && h.mesh.visible) { b.updateWorldMatrix(true, false); _rsV.setFromMatrixPosition(b.matrixWorld); if (Math.abs(_rsV.x - h.x) < 3 && Math.abs(_rsV.z - h.z) < 3 && _rsV.y > 0.2) return [_rsV.x, _rsV.y, _rsV.z]; }
  const k = left ? -1 : 1; return [h.x - Math.cos(h.face) * 0.5 * k, 1.1, h.z + Math.sin(h.face) * 0.5 * k]; }
// 鞭身上離握把 s（0～1）的那一點：原本是以人為中心算的，把握把那一端拉到手上，越往鞭梢影響越小
const rsFromHand = (h, B, s, p) => { const k = (1 - s) * (1 - s); p[0] += (B[0] - h.x) * k; p[1] += (B[1] - p[1]) * k; p[2] += (B[2] - h.z) * k; return p; };
// 一朵花從天上轉著飄下來
function rsFall(x, z, col, size, h0, dur) { if (FX.length > 230) return; const sp = rsSprite(col, size), ph = Math.random() * 6.283;
  addFx(sp, dur, (f, k) => { sp.position.set(x + Math.sin(ph + k * 5) * 0.45, h0 * (1 - k) + 0.3, z + Math.cos(ph + k * 4) * 0.45); sp.material.rotation = ph + k * 5; sp.material.opacity = k < 0.8 ? 1 : (1 - k) / 0.2; }); }
// 原地轉圈（只轉模型，不影響她實際面對的方向）：turns 圈、dur 秒
function rsTwirl(h, turns, dur, dir) { if (!G.heroes.includes(h)) return; h.rsSpin = { t: 0, dur, turns, dir: dir || h.rsDir || 1 }; }
// 普攻的一鞭：鞭梢從目標的一側掃到另一側（half＝左右各掃幾弧度），鞭身跟在後面彎成一道弧
function rsLash(h, ang, half, len, dur, dir, big) {
  const g = new THREE.Group(), m = rsStrip(RS_N, rsMat(rsTex().whip, 1)), tr = rsStrip(RS_N, rsMat(rsTex().streak, 0.5, big ? RS.gold : RS.petal, false)), tip = rsSprite(RS.rose, big ? 1.0 : 0.75), pts = [], pt2 = []; g.add(tr, m, tip);
  addFx(g, dur + 0.14, f => { const k = Math.min(1, f.t / dur), fade = f.t < dur ? 1 : Math.max(0, 1 - (f.t - dur) / 0.14), ext = Math.min(1, f.t / (dur * 0.3)), B = rsHand(h);
    for (let i = 0; i <= RS_N; i++) { const s = i / RS_N, kk = clamp(k * 1.25 - 0.25 * (1 - s), 0, 1), th = ang + dir * half * (2 * kk - 1), r = len * ext * s; pts[i] = rsFromHand(h, B, s, [h.x + Math.sin(th) * r, 1.5 - 0.65 * s + 0.3 * Math.sin(s * Math.PI), h.z + Math.cos(th) * r]);
      const k2 = clamp(kk - 0.3 * s, 0, 1), th2 = ang + dir * half * (2 * k2 - 1); pt2[i] = rsFromHand(h, B, s, [h.x + Math.sin(th2) * r, 1.5 - 0.65 * s + 0.3 * Math.sin(s * Math.PI) - 0.05, h.z + Math.cos(th2) * r]); }
    rsStripSet(m, pts, rsWhipW); rsStripSet(tr, pt2, s => 0.5 * s * (big ? 1.5 : 1)); tip.position.set(pts[RS_N][0], pts[RS_N][1], pts[RS_N][2]); m.material.opacity = fade; tr.material.opacity = 0.5 * fade * (1 - k * 0.5); tip.material.opacity = fade; }); }
// 迴旋鞭：鞭子繞著她甩一整圈（turns 圈），後面拖一道光
function rsWhirl(h, R, dur, turns, dir, col, a0) {
  const g = new THREE.Group(), m = rsStrip(RS_N, rsMat(rsTex().whip, 1)), tr = rsStrip(RS_N, rsMat(rsTex().streak, 0.6, col, false)), tip = rsSprite(col, 1.0), ring = new THREE.Mesh(RS_RING, rsMat(null, 0.8, col, false)), pts = [], pt2 = []; ring.rotation.x = -Math.PI / 2; g.add(ring, tr, m, tip);
  addFx(g, dur + 0.2, f => { const t = f.t, k = Math.min(1, t / dur), fade = t < dur ? 1 : Math.max(0, 1 - (t - dur) / 0.2), th = a0 + dir * Math.PI * 2 * turns * k, ext = Math.min(1, t / Math.min(0.14, dur * 0.4)), B = rsHand(h);
    for (let i = 0; i <= RS_N; i++) { const s = i / RS_N, r = R * ext * s; pts[i] = rsFromHand(h, B, s, [h.x + Math.sin(th - dir * 0.9 * s) * r, 1.4 - 0.6 * s, h.z + Math.cos(th - dir * 0.9 * s) * r]); pt2[i] = [h.x + Math.sin(th - dir * (0.9 * s + 0.34)) * r, 1.36 - 0.6 * s, h.z + Math.cos(th - dir * (0.9 * s + 0.34)) * r]; }   // 光緊貼在鞭子後面（原本落後太多，看起來像另一條東西）
    rsStripSet(m, pts, rsWhipW); rsStripSet(tr, pt2, s => 0.9 * s); tip.position.set(pts[RS_N][0], pts[RS_N][1], pts[RS_N][2]); m.material.opacity = tip.material.opacity = fade; tr.material.opacity = 0.6 * fade;
    ring.position.set(h.x, 0.2, h.z); ring.scale.setScalar(R * ext); ring.material.opacity = 0.8 * fade; }); }

// ---------- 舞步：出招瞬間的一小段無敵 ----------
const RS_WARN = [];   // 首領的地面預警圈（什麼時候落下）：判斷「踏花」、電腦隊友閃招用
function rsStep(h, slot, dur) { if (!G.heroes.includes(h)) return;   // 冥淵之書的分身不算
  h.rsInv = G.t + dur; h.invuln = true; h.rsSlot = slot; h.rsFrom = { x: h.x, z: h.z, t: G.t }; }
// 踏花：用舞步閃掉了首領的招
function rsReward(h) {
  if (!h.alive || G.t - (h.rsRwT === undefined ? -9 : h.rsRwT) < RS.stepGap) return; h.rsRwT = G.t;
  const slot = h.rsSlot, st = rsStageOf(h); h.rsN = Math.min(rsCap(h) * (st ? 2 : 1), (h.rsN || 0) + RS.stepGain);
  if (slot === 1) { h.cds[1] = 0; if (rgAw(h, 'rs_iris')) { h.rsWch = 1; if (h.rsPath && G.t - h.rsPath.t < 1.2) rsFlowerPath(h, h.rsPath); } }   // 穿花步：冷卻直接重置；覺醒「花落無聲」再留下一道花徑
  else if (slot >= 0 && slot < 4) h.cds[slot] *= 0.5;
  if (h.flags && h.flags.rosetta) for (let i = 0; i < 4; i++) h.cds[i] = Math.max(0, h.cds[i] - 1);   // 未竟之舞
  healUnit(h, h.maxHp * RS.stepHeal, true);
  { const col = [RS.rose, RS.iris, RS.poppy][Math.max(0, slot) % 3]; rsBloom(h.x, h.z, col, 4.2, 1.6); rsBloom(h.x, h.z, RS.gold, 2.2, 1.2); rsPetals(h.x, 1, h.z, RS.petal, 12); fxRing(h.x, h.z, 3.4, RS.gold, 0.45); fxRing(h.x, h.z, 2.2, col, 0.6); fxPillar(h.x, h.z, RS.gold, 1.1, 8, 0.45);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; rsFall(h.x + Math.sin(a) * 2, h.z + Math.cos(a) * 2, i & 1 ? col : RS.white, 0.55, 4 + (i % 3), 0.9 + (i % 3) * 0.15); } } sfx('o_bloom');
  if (h.isPlayer || sndIn(h.x, h.z, 0)) ft(h.x, h.height + 0.8, h.z, TR('踏花！'), '#ffd0e0', 20);
}
if (typeof B !== 'undefined' && B.warn) { const _warn17 = B.warn;
  B.warn = function (x, z, r, dur, col, fn) { const w = { x, z, r, t: G.t + dur }; RS_WARN.push(w);
    return _warn17.call(this, x, z, r, dur, col, function () { const i = RS_WARN.indexOf(w); if (i >= 0) RS_WARN.splice(i, 1); rsWarnLand(x, z, r); if (fn) return fn.apply(this, arguments); }); }; }
// 預警圈落下的那一刻：0.6 秒內用舞步從圈裡跳到圈外＝踏花（人還在圈裡但正在無敵的，由下面的 damage 掛鉤處理）
function rsWarnLand(x, z, r) { for (const h of G.heroes) { if (!isRosetta(h) || !h.alive || !h.rsFrom || G.t - h.rsFrom.t > 0.95) continue; const rr = (r + h.radius) * (r + h.radius);
    if (dist2(h.rsFrom.x, h.rsFrom.z, x, z) < rr && dist2(h.x, h.z, x, z) >= rr) rsReward(h); } }
const _damage17 = damage;
damage = function (src, tgt, amt, magic, noLink) {
  if (tgt && tgt.rsInv && tgt.alive && src) { const o = RAW(src.owner || src); if (o && o.team !== tgt.team && (o.boss || amt >= tgt.maxHp * RS.threat)) rsReward(tgt); }
  if (tgt && tgt.rsSleep > G.t && !RS.quiet && amt > 0) { tgt.stunT = Math.max(0, tgt.stunT - (tgt.rsSleep - G.t)); tgt.rsSleep = 0; }   // 沉眠：挨打就醒（流血不算）
  if (!RS.quiet && tgt && tgt.buffs && tgt.buffs.length) { const r = RAW(src); if (isRosetta(r) && tgt.buffs.some(b => b.id === 'rsbleed')) amt *= RS.bleedUp; }   // 她打流血中的敵人更痛
  return _damage17(src, tgt, amt, magic, noLink); };

// ---------- 流血、恍惚 ----------
function rsBleed(hp, e, L) { const h = RAW(hp); if (!e.alive || !isFoe(e)) return;
  addBuff(e, { id: 'rsbleed', dur: RS.bleedT, tk: 0, src: hp, rsH: h, rsL: L, per: RS.qBleed(L) + getDmg(h) * 0.12,
    tick(v, dt, b) { b.tk += dt; if (b.tk < 0.5) return; b.tk -= 0.5; RS.quiet = true; try { damage(b.src, v, b.per * 0.5, false); } finally { RS.quiet = false; } if (v.alive && FX.length < 200) fxBurst(v.x, 1, v.z, RS.rose, 2, 2, 0.11, 0.3); } }); }
function rsSleep(v) { if (!v.alive) return; const d = v.boss ? 0.6 : v.elite ? 1.0 : 1.5; v.stunT = Math.max(v.stunT, d); v.rsSleep = G.t + d; ft(v.x, v.height + 0.4, v.z, 'Zzz', '#d8c8ff', 15); fxRing(v.x, v.z, 1.4, RS.iris, 0.5); }
function rsTrance(h, e) { const aw = rgAw(h, 'rs_poppy');
  addBuff(e, { id: 'rstrance', dur: RS.tranceT, ms: -(e.boss ? RS.slow * 0.5 : RS.slow), rsMiss: e.boss ? RS.miss * 0.5 : RS.miss,
    end(v) { if (aw && v.alive && v.buffs.some(b => b.id === 'rsbleed')) rsSleep(v); } }); }   // 覺醒「沉眠」

// ---------- 技能 ----------
Object.assign(SK, {
  rs_rose: { name: TR('薔薇・荊棘鞭'), icon: '🌹', max: 4, mana: [40, 45, 50, 55], cd: [5, 4.5, 4, 3.5], target: 'point', range: RS.qLen, clamp: true, aoe: 1.3, ai: 'line', anim: 'Throw',
    desc: L => TR`朝指定方向抽出一鞭（距離 ${RS.qLen}、穿透），造成 ${RS.q(L)}＋90% 攻擊力的傷害，並讓敵人流血 ${RS.bleedT} 秒（每秒 ${RS.qBleed(L)}＋12% 攻擊力）。蘿賽塔打流血中的敵人，傷害 +${Math.round((RS.bleedUp - 1) * 100)}%。<br>【舞步】出鞭時往側邊滑一步，瞬間無敵。`,
    cast(h, L, x, z) { rsRose(h, L, x, z); } },
  rs_iris: { name: TR('鳶尾・穿花步'), icon: '🪻', max: 4, mana: 50, cd: [10, 9, 8, 7], target: 'point', range: RS.wLen, clamp: true, aoe: RS.wW, ai: 'escape',
    desc: L => TR`朝指定方向閃身 ${RS.wLen} 距離，途中無敵，路上的敵人受到 ${RS.w(L)}＋70% 攻擊力的傷害。<br>【踏花】用這一招閃掉首領的招，冷卻直接重置。`,
    cast(h, L, x, z) { rsIris(h, L, x, z); } },
  rs_poppy: { name: TR('罌粟・迷夢迴旋'), icon: '🌺', max: 4, mana: [70, 75, 80, 85], cd: [11, 10, 9, 8], target: 'none', aoe: RS.eR, ai: 'self', anim: '2H_Melee_Attack_Spinning', demoRing: 4,
    desc: L => TR`旋轉揮鞭，掃過周圍 ${RS.eR} 範圍，造成 ${RS.e(L)}＋80% 攻擊力的傷害，並讓敵人「恍惚」${RS.tranceT} 秒：緩速 ${Math.round(RS.slow * 100)}%，攻擊有 ${Math.round(RS.miss * 100)}% 落空（對首領效果減半）。旋轉時可以照常移動。<br>【舞步】起手的瞬間無敵。`,
    cast(h, L) { rsPoppy(h, L); } },
  rs_finale: { name: TR('謝幕・萬紫千紅'), icon: '🎀', max: 3, ult: true, mana: [150, 200, 250], cd: [90, 80, 70], target: 'none', aoe: RS.rR, ai: 'self', anim: 'Cheer', demoRing: 5.5,
    desc: L => TR`把鞭子甩成一圈彩帶，圍出半徑 ${RS.rR} 的「舞臺」，持續 ${RS.rDur(L)} 秒。展開時對舞臺上的敵人造成 ${RS.r(L)}＋100% 攻擊力的傷害，之後每秒落花造成 ${RS.rTick(L)}＋25% 攻擊力的傷害。想走出舞臺的小怪會被鞭子抽回來（${RS.rPull(L)}＋40% 攻擊力；首領不受限）。<br>蘿賽塔站在舞臺上時，舞韻不會掉，上限加倍。`,
    cast(h, L) { rsFinale(h, L); } },
});
for (const k of ['rs_rose', 'rs_iris', 'rs_poppy', 'rs_finale']) SK[k].sc = 'agi';

// Q 薔薇・荊棘鞭：一鞭直直抽出去再收回來；人往側邊滑一步
function rsRose(hp, L, x, z) {
  const h = RAW(hp), a = dirTo(h, x, z, RS.qLen, true), sx = h.x, sz = h.z, once = new Set(), s = h.rsDir || 1, LEN = RS.qLen, T = 0.13, HOLD = 0.12, BACK = 0.2;
  h.face = h.faceT = a.ang; rsStep(h, 0, 0.3); rsTwirl(h, 1, 0.3, s); h.rsSl = { vx: a.nz * s * RS.qSide / 0.2, vz: -a.nx * s * RS.qSide / 0.2, t: 0.2 }; if (!h.order) h.anchor = { x: h.x + a.nz * s * RS.qSide, z: h.z - a.nx * s * RS.qSide }; sfx('o_whip');
  const g = new THREE.Group(), m = rsStrip(RS_N, rsMat(rsTex().whip, 1)), tr = new THREE.Mesh(RG_PLANE, rsMat(rsTex().streak, 0.55, RS.rose, false)), tip = rsSprite(RS.rose, 1.3), pts = []; tr.rotation.x = -Math.PI / 2; g.add(tr, m, tip);
  for (let d = 1.4; d < LEN + 0.1; d += 1.3) { const px = sx + a.nx * d + a.nz * rand(-0.7, 0.7), pz = sz + a.nz * d - a.nx * rand(-0.7, 0.7); rgLater(0.05 + d / LEN * T, () => { rsBloom(px, pz, RS.rose, 1.7, 1.0); if (FX.length < 200) fxBurst(px, 0.4, pz, RS.vine, 3, 3, 0.1, 0.4); }); }   // 鞭子抽過的地方一路開出薔薇
  rgLater(T, () => { const ex = sx + a.nx * LEN, ez = sz + a.nz * LEN; fxSlash(ex, ez, a.ang, RS.rose, 2.4); fxRing(ex, ez, 2.2, RS.rose, 0.4); rsPetals(ex, 1, ez, RS.rose, 10); for (let i = 0; i < 4; i++) rsFall(ex + rand(-1.5, 1.5), ez + rand(-1.5, 1.5), RS.rose, 0.5, 3.5, 0.8 + i * 0.1); });
  addFx(g, T + HOLD + BACK, f => { const t = f.t, ext = t < T ? t / T : t < T + HOLD ? 1 : Math.max(0, 1 - (t - T - HOLD) / BACK), ex = sx + a.nx * LEN * ext, ez = sz + a.nz * LEN * ext, B = rsHand(h), hx = B[0], hz = B[2];
    for (let i = 0; i <= RS_N; i++) { const q = i / RS_N, wob = 0.5 * Math.sin(q * 9.4 + t * 34) * q * (1 - q) * 4 * (1 - ext * 0.75); pts[i] = [hx + (ex - hx) * q + a.nz * wob, B[1] + (0.95 - B[1]) * q, hz + (ez - hz) * q - a.nx * wob]; }
    rsStripSet(m, pts, q => 0.27 * (1 - 0.45 * q)); tip.position.set(ex, 1.0, ez); tip.material.opacity = m.material.opacity = t < T + HOLD ? 1 : ext;
    const l = Math.max(0.01, LEN * ext); tr.scale.set(RS.qW * 1.6, l, 1); tr.rotation.z = Math.atan2(-a.nx, -a.nz); tr.position.set(sx + a.nx * l / 2, 0.5, sz + a.nz * l / 2); tr.material.opacity = t < T ? 0.55 : 0.55 * Math.max(0, 1 - (t - T) / 0.25);
    if (t > T + 0.04) return;
    for (const e of enemiesInRadius(sx + a.nx * LEN / 2, sz + a.nz * LEN / 2, LEN / 2 + 1)) { if (once.has(e)) continue; const dx = e.x - sx, dz = e.z - sz, al = dx * a.nx + dz * a.nz; if (al < -0.6 || al > LEN * ext + e.radius || Math.abs(dx * a.nz - dz * a.nx) > RS.qW + e.radius) continue;
      once.add(e); damage(hp, e, RS.q(L) + getDmg(h) * 0.9, false); rsBleed(hp, e, L); rsPetals(e.x, 1.1, e.z, RS.rose, 6); rsBloom(e.x, e.z, RS.rose, 2, 0.8); } });
}

// W 鳶尾・穿花步：無敵閃身
function rsIris(hp, L, x, z) {
  const h = RAW(hp), a = dirTo(h, x, z, RS.wLen, true), sx = h.x, sz = h.z, ex = clamp(sx + a.nx * RS.wLen, -MAP + 2, MAP - 2), ez = clamp(sz + a.nz * RS.wLen, -MAP + 2, MAP - 2), T = 0.24, once = new Set(); let t = 0, acc = 0;
  if (rgAw(h, 'rs_iris')) { const slot = h.def.skills.indexOf('rs_iris'); if (h.rsWch > 0) { h.rsWch = 0; h.rsWre = h.cds[slot]; h.cds[slot] = 0.35; } }   // 覺醒「花落無聲」：存著的那一次先用掉，馬上可以再閃
  h.face = h.faceT = a.ang; rsStep(h, 1, T + 0.1); h.rsPath = { sx, sz, ex, ez, t: G.t, L, src: hp }; h.reqAnim = 'Jump_Full_Short'; h.reqSpeed = 2.4; sfx('o_step'); rsTwirl(h, 2, T + 0.12); fxRing(sx, sz, 2.2, RS.iris, 0.4); rsBloom(sx, sz, RS.iris, 1.8, 0.9); let bl = 0;
  const tr = new THREE.Mesh(RG_PLANE, rsMat(rsTex().streak, 0.8, RS.iris, false)); tr.rotation.x = -Math.PI / 2; tr.rotation.z = Math.atan2(-a.nx, -a.nz); let dist = 0.01, tx = sx, tz = sz;
  addFx(tr, T + 0.4, f => { const fade = f.t < T ? 1 : Math.max(0, 1 - (f.t - T) / 0.4); tr.scale.set(1.5, dist, 1); tr.position.set(tx - a.nx * dist / 2, 0.9, tz - a.nz * dist / 2); tr.material.opacity = 0.8 * fade; });
  h.action = { cancel() {}, update(dt) { t += dt; const k = Math.min(1, t / T); h.x = sx + (ex - sx) * k; h.z = sz + (ez - sz) * k; h.face = h.faceT = a.ang; dist = Math.hypot(h.x - sx, h.z - sz) + 0.01; tx = h.x; tz = h.z;
    acc += dt; if (acc > 0.035) { acc = 0; fxBurst(h.x, 0.8, h.z, RS.iris, 2, 3, 0.13, 0.35); }
    if (dist > bl + 1.3) { bl = dist; rsBloom(h.x + rand(-0.5, 0.5), h.z + rand(-0.5, 0.5), (bl * 10 | 0) & 1 ? RS.iris : RS.white, 1.6, 1.1); rsFall(h.x + rand(-1, 1), h.z + rand(-1, 1), RS.iris, 0.45, 3, 0.8); }   // 閃過的路上一路開出鳶尾
    for (const e of enemiesInRadius(h.x, h.z, RS.wW)) { if (once.has(e)) continue; once.add(e); damage(hp, e, RS.w(L) + getDmg(h) * 0.7, false); rsPetals(e.x, 1.1, e.z, RS.iris, 4); }
    if (k < 1) return false; h.anchor = { x: h.x, z: h.z }; rsBloom(h.x, h.z, RS.iris, 2.8, 1.1); fxRing(h.x, h.z, 2.6, RS.iris, 0.4); rsPetals(h.x, 1, h.z, RS.iris, 10); return true; } };
}
// 覺醒「花落無聲」：踏花成功時，剛才閃過的那條路開滿花 3 秒，踩上去的敵人緩速並受傷
function rsFlowerPath(h, p) { const dx = p.ex - p.sx, dz = p.ez - p.sz, len = Math.hypot(dx, dz) || 1, nx = dx / len, nz = dz / len, per = (RS.w(p.L) + getDmg(h) * 0.7) * 0.2; let acc = 0;
  for (let d = 0.5; d < len; d += 1.1) rsBloom(p.sx + nx * d + rand(-0.5, 0.5), p.sz + nz * d + rand(-0.5, 0.5), d % 2.2 < 1.1 ? RS.iris : RS.white, 1.7, 3);
  addFx(new THREE.Group(), 3, (f, k, dt) => { acc += dt || 0; if (acc < 0.5) return; acc -= 0.5;
    for (const e of enemiesInRadius(p.sx + dx / 2, p.sz + dz / 2, len / 2 + 1.5)) { const ex = e.x - p.sx, ez = e.z - p.sz, al = ex * nx + ez * nz; if (al < -1 || al > len + 1 || Math.abs(ex * nz - ez * nx) > 1.5 + e.radius) continue; damage(p.src, e, per, false); addBuff(e, { id: 'rspath', dur: 0.7, ms: -0.4 }); } }); }

// E 罌粟・迷夢迴旋：邊走邊轉兩圈
function rsPoppy(hp, L) {
  const h = RAW(hp), once = new Set(), T = 0.7, R = RS.eR, dir = h.rsDir || 1, a0 = h.face; rsStep(h, 2, 0.3); rsTwirl(h, 2, T, dir); h.reqSpeed = 1.5; sfx('o_spin');
  rsWhirl(h, R, T, 2, dir, RS.poppy, a0);
  const mist = new THREE.Mesh(DISC_GEO, rsMat(null, 0.14, RS.iris, false)); mist.rotation.x = -Math.PI / 2;
  for (let i = 0; i < 10; i++) { const a = a0 + dir * i / 10 * 6.283; rgLater(0.08 + i * 0.045, () => { const x = h.x + Math.sin(a) * R * 0.82, z = h.z + Math.cos(a) * R * 0.82; rsBloom(x, z, i & 1 ? RS.poppy : RS.white, 1.9, 1.2); rsFall(x, z, RS.poppy, 0.5, 3.5, 0.9); }); }   // 鞭梢掃過的地方開出一圈罌粟
  rgLater(T * 0.5, () => { fxRing(h.x, h.z, R, RS.poppy, 0.5); fxRing(h.x, h.z, R * 0.6, RS.white, 0.6); });
  addFx(mist, T + 0.5, f => { const t = f.t, fade = t < T ? Math.min(1, t / 0.15) : Math.max(0, 1 - (t - T) / 0.5); mist.position.set(h.x, 0.17, h.z); mist.scale.setScalar(R * Math.min(1, t / 0.14)); mist.material.opacity = 0.14 * fade;
    if (t < 0.12 || t > T) return;
    for (const e of enemiesInRadius(h.x, h.z, R)) { if (once.has(e)) continue; once.add(e); damage(hp, e, RS.e(L) + getDmg(h) * 0.8, false); rsTrance(h, e); rsPetals(e.x, 1.1, e.z, RS.poppy, 5); rsBloom(e.x, e.z, RS.poppy, 1.6, 0.8); } });
}

// R 謝幕・萬紫千紅：彩帶圍出舞臺
const RS_STAGES = [], RS_BAND = new THREE.CylinderGeometry(1, 1, 1, 56, 1, true), RS_BANDCOL = [0xe8244e, 0x7d6bff, 0xff7a3a, 0xffd24a, 0xfff4f8];
const rsStageOf = h => RS_STAGES.find(s => s.h === h && dist2(h.x, h.z, s.x, s.z) <= s.R * s.R);
function rsFinale(hp, L) {
  const dh = RAW(hp), h = dh.abClone && dh.owner ? dh.owner : dh, R = RS.rR, s = { h, dh, src: hp, L, x: dh.x, z: dh.z, R, t: 0, dur: RS.rDur(L), acc: 0, pt: 0, fl: 0, kills: 0, ext: 0, aw: rgAw(dh, 'rs_finale'), g: new THREE.Group(), bands: [] };
  rsStep(dh, 3, 0.4); sfx('o_stage'); rsTwirl(dh, 3, 0.9);
  const floor = new THREE.Mesh(DISC_GEO, rsMat(null, 0.13, RS.petal, false)), edge = new THREE.Mesh(RS_RING, rsMat(null, 0.9, RS.gold, false)); floor.rotation.x = edge.rotation.x = -Math.PI / 2; floor.position.y = 0.13; edge.position.y = 0.16; floor.scale.setScalar(R); edge.scale.setScalar(R); s.floor = floor; s.edge = edge; s.g.add(floor, edge);
  RS_BANDCOL.forEach((col, i) => { const b = new THREE.Mesh(RS_BAND, rsMat(null, 0.8, col, false)); b.position.y = 0.55 + i * 0.42; s.bands.push(b); s.g.add(b); });
  s.g.position.set(s.x, 0, s.z); scene.add(s.g); RS_STAGES.push(s);
  for (const e of enemiesInRadius(s.x, s.z, R)) { damage(hp, e, RS.r(L) + getDmg(dh), false); rsPetals(e.x, 1.2, e.z, RS_BANDCOL[(Math.random() * 4) | 0], 5); }
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, r = R * (0.35 + 0.5 * Math.random()); rsBloom(s.x + Math.sin(a) * r, s.z + Math.cos(a) * r, RS_BANDCOL[i % 4], 2.6, 1.6); }
  fxRing(s.x, s.z, R, RS.gold, 0.6); fxPillar(s.x, s.z, RS.gold, 2.4, 14, 0.7); if (h.isPlayer) G.shake = Math.max(G.shake, 0.3);
  for (let k = 1; k <= 2; k++) rgLater(k * 0.18, () => fxRing(s.x, s.z, R, RS_BANDCOL[k], 0.6));
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; rgLater(0.1 + i * 0.03, () => { const x = s.x + Math.sin(a) * R * 0.9, z = s.z + Math.cos(a) * R * 0.9; rsBloom(x, z, RS_BANDCOL[i % 4], 2.0, 1.5); fxPillar(x, z, RS_BANDCOL[i % 4], 0.35, 6, 0.4); }); }   // 舞臺邊緣一圈花依序綻放
}
function rsStageEnd(s, quiet) { const i = RS_STAGES.indexOf(s); if (i >= 0) RS_STAGES.splice(i, 1); scene.remove(s.g); disposeObj(s.g); if (quiet || !s.h.alive) return;
  fxRing(s.x, s.z, s.R, RS.petal, 0.6, 0.2, 1); for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; rsFall(s.x + Math.sin(a) * s.R * 0.7, s.z + Math.cos(a) * s.R * 0.7, RS_BANDCOL[k % 5], 0.6, 5, 1.1); }   // 落幕
  if (s.aw) { sfx('o_whip'); fxRing(s.x, s.z, s.R, RS.gold, 0.5, 0.2, 1);   // 覺醒「安可」：彩帶收攏，把剩下的敵人抽向中央
    for (const e of enemiesInRadius(s.x, s.z, s.R + 1)) { rgShove(null, e, s.x + rand(-1.2, 1.2), s.z + rand(-1.2, 1.2), 0.32, 0.8); damage(s.src, e, RS.rEnd(s.L) + getDmg(s.dh), false); rsPetals(e.x, 1.2, e.z, RS_BANDCOL[(Math.random() * 4) | 0], 5); }
    rsBloom(s.x, s.z, RS.rose, 6, 1.4); if (s.h.isPlayer) G.shake = Math.max(G.shake, 0.4); } }
function rsStageTick(dt) {
  for (let i = RS_STAGES.length - 1; i >= 0; i--) { const s = RS_STAGES[i], h = s.h, L = s.L; s.t += dt;
    if (s.t >= s.dur || !G.heroes.includes(h)) { rsStageEnd(s, !G.heroes.includes(h)); continue; }
    const fade = Math.min(1, s.t / 0.35, (s.dur - s.t) / 0.5), grow = 1 - Math.pow(1 - Math.min(1, s.t / 0.35), 3);
    s.bands.forEach((b, j) => { const w = Math.sin(s.t * 3 + j * 1.3); b.scale.set(s.R * grow * (1 + 0.012 * w), 0.3, s.R * grow * (1 + 0.012 * w)); b.rotation.set(0.035 * Math.sin(s.t * 2.1 + j), s.t * (j & 1 ? -0.5 : 0.5), 0.035 * Math.cos(s.t * 1.7 + j * 2)); b.position.y = 0.55 + j * 0.42 + 0.08 * w; b.material.opacity = 0.8 * fade; });
    s.floor.material.opacity = 0.13 * fade; s.edge.material.opacity = (0.75 + 0.2 * Math.sin(s.t * 6)) * fade;
    s.fl += dt; if (s.fl >= 0.11) { s.fl = 0; const a = Math.random() * 6.283, r = s.R * Math.sqrt(Math.random()); rsFall(s.x + Math.sin(a) * r, s.z + Math.cos(a) * r, RS_BANDCOL[(Math.random() * 5) | 0], 0.5 + Math.random() * 0.3, 7, 1.5); }   // 滿場落花
    s.sp = (s.sp || 0) + dt; if (s.sp >= 0.7) { s.sp = 0; const a = Math.random() * 6.283, col = RS_BANDCOL[(Math.random() * 4) | 0], x = s.x + Math.sin(a) * s.R, z = s.z + Math.cos(a) * s.R, r2 = s.R * (0.2 + 0.6 * Math.random()), b2 = Math.random() * 6.283;
      if (FX.length < 220) { fxBurst(x, 2.6, z, col, 10, 6, 0.14, 0.7); fxBurst(x, 2.6, z, RS.white, 5, 4, 0.1, 0.5); fxPillar(s.x + Math.sin(b2) * r2, s.z + Math.cos(b2) * r2, col, 0.5, 11, 0.5); rsBloom(s.x + Math.sin(b2) * r2, s.z + Math.cos(b2) * r2, col, 2.2, 1.2); } }   // 彩帶上炸開的禮花、打下來的聚光燈
    s.acc += dt; if (s.acc >= 0.1) { s.acc = 0;   // 想走出去的小怪：抽回來
      for (const e of units) { if (!e.alive || e.team !== 'enemy' || e.boss || e.kind !== 'creep' || e.untarget) continue; const d = Math.hypot(e.x - s.x, e.z - s.z);
        if (d < s.R - 1.2) { e.rsStg = s; continue; } if (e.rsStg !== s || d > s.R + 3) continue; if (d < s.R - 0.5 || e.rgM || G.t < (e.rsPullT || 0)) continue;
        e.rsPullT = G.t + 0.8; const k = s.R * 0.5 / Math.max(0.1, d); rgShove(null, e, s.x + (e.x - s.x) * k, s.z + (e.z - s.z) * k, 0.28, 0.5); damage(s.src, e, RS.rPull(L) + getDmg(s.dh) * 0.4, false);
        { const B = rsHand(h); fxBeam(V3(B[0], B[1], B[2]), V3(e.x, 1, e.z), RS.vine, 0.22, 0.07); } rsPetals(e.x, 1.1, e.z, RS_BANDCOL[(Math.random() * 4) | 0], 3); sfx('o_whip'); } }
    s.pt += dt; if (s.pt >= 1) { s.pt -= 1; for (const e of enemiesInRadius(s.x, s.z, s.R)) damage(s.src, e, RS.rTick(L) + getDmg(s.dh) * 0.25, false); } }
}

// ---------- 普攻：鞭子掃過一道弧，弧上的敵人都會挨到 ----------
const _attackHit17 = attackHit;
attackHit = function (u, t) {
  if (u && u.buffs && u.buffs.length && !isRosetta(u)) { const b = u.buffs.find(q => q.rsMiss); if (b && Math.random() < b.rsMiss) { ft(u.x, u.height, u.z, TR('落空'), '#bbb', 13); return; } }   // 恍惚：攻擊有機會落空
  if (!isRosetta(u) || !t) return _attackHit17(u, t);
  const big = !!u.rsSweep; u.rsSweep = false; if (big) addBuff(u, { id: 'rssweep', dur: 0.05, dmgMul: 1.4 });   // 未竟之舞：橫掃
  const ang = Math.atan2(t.x - u.x, t.z - u.z), half = (big ? RS.arcDeg * 1.7 : RS.arcDeg) * Math.PI / 180, reach = u.atkRange + u.radius + (big ? 1.5 : 0), cosH = Math.cos(half), a = { nx: Math.sin(ang), nz: Math.cos(ang) };
  u.rsFlip = -(u.rsFlip || 1); u.rsHitN = (u.rsHitN || 0) + 1; if (u.isPlayer || sndIn(u.x, u.z, 0)) sfx('o_whip');
  if (u.rsHitN % RS.spinN === 0) {   // 每第三下：迴旋鞭，轉一圈打到身邊所有敵人，傷害比較低
    const R = reach + 0.6, col = big ? RS.gold : RS.petal, cl = MELEE.cleave; rsTwirl(u, 2, 0.42, u.rsFlip); rsWhirl(u, R, 0.34, 1, u.rsFlip, col, ang);
    addBuff(u, { id: 'rsspin', dur: 0.05, dmgMul: RS.spinMul }); MELEE.cleave = 0; try { _attackHit17(u, t); } finally { MELEE.cleave = cl; }   // 這一下不算近戰濺射，改成整圈都打到
    const dmg = getDmg(u) * MELEE.dmg; for (const e of enemiesInRadius(u.x, u.z, R)) if (e !== t) { damage(u, e, dmg, false); if (FX.length < 200) rsPetals(e.x, 1.1, e.z, col, 2); }
    fxRing(u.x, u.z, R, col, 0.35); if (FX.length < 200) for (let i = 0; i < 4; i++) { const q = ang + i * 1.571; rsBloom(u.x + Math.sin(q) * R * 0.7, u.z + Math.cos(q) * R * 0.7, i & 1 ? RS.rose : RS.petal, 1.4, 0.7); }
    return; }
  rsTwirl(u, 1, 0.3, u.rsFlip); rsLash(u, ang, half, Math.min(reach + t.radius, Math.hypot(t.x - u.x, t.z - u.z) + 0.6), 0.2, u.rsFlip, big);
  _attackHit17(u, t); if (FX.length < 200) rsPetals(t.x, 1.1, t.z, RS.petal, 3);
  const dmg = getDmg(u) * MELEE.dmg * RS.arcMul;
  for (const e of coneEnemies(u, a, reach, cosH)) { if (e === t || dist2(e.x, e.z, t.x, t.z) < MELEE.cleaveR * MELEE.cleaveR) continue; damage(u, e, dmg, false); }   // 目標旁邊的已經吃到近戰濺射，這裡補上弧線上離得遠的
  if (big) fxSlash(u.x, u.z, ang, RS.gold, reach * 0.8);
};

// ---------- 環舞：打人的時候不站著，沿著鞭子的距離繞著目標走 ----------
const _attackStep17 = attackStep;
attackStep = function (u, dt) {
  _attackStep17(u, dt);
  if (!isRosetta(u) || (u.order && u.order.type === 'hold')) return; const t = u.target; if (!t || !t.alive || u.stunT > 0) return;
  let dx = u.x - t.x, dz = u.z - t.z, d = Math.hypot(dx, dz) || 0.01; if (d - t.radius - u.radius > u.atkRange + 0.05) return;   // 還沒走進鞭子的距離
  if (u.buffs.length && u.buffs.some(b => b.noAttack)) return;
  const want = t.radius + u.radius + u.atkRange * 0.82, dir = u.rsDir || (u.rsDir = 1), sp = getSpeed(u) * RS.orbit * dt, da = dir * sp / Math.max(d, 1.5), ang = Math.atan2(dx, dz) + da, nd = d + clamp((want - d) * Math.min(1, dt * 3), -sp, RS.back * dt);   // 往外退得很慢：不然近戰的怪永遠追不上她，等於白白風箏
  const nx = t.x + Math.sin(ang) * nd, nz = t.z + Math.cos(ang) * nd, cx = clamp(nx, -MAP + 2.5, MAP - 2.5), cz = clamp(nz, -MAP + 2.5, MAP - 2.5);
  if (cx !== nx || cz !== nz) u.rsDir = -dir;   // 撞到地圖邊緣：反過來繞
  u.x = cx; u.z = cz; u.faceT = Math.atan2(t.x - u.x, t.z - u.z); u.moving = !(u.char && u.char.lockT > 0.08);   // 揮鞭的那一下不切成跑步動作，像滑步
  u.rsArc = (u.rsArc || 0) + Math.abs(da); if (u.rsArc >= Math.PI) { u.rsArc = 0; if (u.flags && u.flags.rosetta) u.rsSweep = true; }
};

// ---------- 每一格：舞韻、舞步結束、滑步、旋轉、腳邊的花瓣、電腦隊友閃招 ----------
let _rsPetMat = null;
function rsTick(h, dt) {
  // 邊走邊揮鞭：下了移動指令也不會中斷攻擊——走過的路上，鞭子搆得到的敵人照打（一邊跳舞一邊攻擊）
  if (h.alive && h.order && h.order.type === 'move' && !h.action && !h.channel && !(h.stunT > 0) && h.atkCd <= 0 && !(h.buffs.length && h.buffs.some(q => q.noAttack))) {
    const rng = h.atkRange + (h.buffs.length ? buffSum(h, 'range') : 0) + h.radius; let t = h.rsMvT;
    if (!isFoe(t) || dist(h, t) > rng + t.radius) t = h.rsMvT = nearestEnemy(h.x, h.z, rng + 0.6);
    if (t && dist(h, t) <= rng + t.radius) { h.atkCd = getAtkInt(h); h.swingT = 0.3; attackHit(h, t); } }
  if (h.rsInv && G.t >= h.rsInv) { h.rsInv = 0; h.invuln = h.buffs.some(b => b.id === 'divine' || b.id === 'phoenix' || b.id === 'duqu_r'); }
  if (h.rsSl) { const q = h.rsSl, s = Math.min(dt, q.t); h.x = clamp(h.x + q.vx * s, -MAP + 2, MAP - 2); h.z = clamp(h.z + q.vz * s, -MAP + 2, MAP - 2); q.t -= dt; if (q.t <= 0) { h.rsSl = null; if (!h.order) h.anchor = { x: h.x, z: h.z }; } }
  if (h.rsSpin) { const q = h.rsSpin; q.t += dt; if (q.t >= q.dur) { h.rsSpin = null; h.rsSpinA = 0; } else { const k = q.t / q.dur; h.rsSpinA = q.dir * Math.PI * 2 * q.turns * k * k * (3 - 2 * k); } }
  if (rgAw(h, 'rs_iris')) { if (h.rsWch === undefined) h.rsWch = 1; if (h.rsWch < 1) { h.rsWre = (h.rsWre === undefined ? 8 : h.rsWre) - dt; if (h.rsWre <= 0) h.rsWch = 1; } }
  // 舞韻
  const px = h.rsPx === undefined ? h.x : h.rsPx, pz = h.rsPz === undefined ? h.z : h.rsPz, mv = Math.hypot(h.x - px, h.z - pz); h.rsPx = h.x; h.rsPz = h.z;
  const st = rsStageOf(h), cap = rsCap(h) * (st ? 2 : 1), moving = mv > 1.2 * dt && mv < 4 && h.stunT <= 0; h.rsN = h.rsN || 0;
  if (moving) { h.rsStill = 0; h.rsAcc = (h.rsAcc || 0) + dt * RS.gain; while (h.rsAcc >= 1) { h.rsAcc -= 1; if (h.rsN < cap) h.rsN++; } }
  else { h.rsStill = (h.rsStill || 0) + dt; if (h.rsStill > RS.still && !st) { h.rsDec = (h.rsDec || 0) + dt * RS.decay; while (h.rsDec >= 1) { h.rsDec -= 1; if (h.rsN > 0) h.rsN--; } } }
  if (h.rsN > cap) { h.rsOver = (h.rsOver || 0) + dt * RS.decay; while (h.rsOver >= 1) { h.rsOver -= 1; h.rsN--; } }   // 離開舞臺：多出來的慢慢掉
  let b = h.buffs.find(q => q.id === 'rsdance'); if (!b) { b = { id: 'rsdance', dur: 1e9, ias: 0, ms: 0 }; addBuff(h, b); b = h.buffs.find(q => q.id === 'rsdance'); }
  if (b) { b.ias = h.rsN * RS.ias; b.ms = h.rsN * RS.ms; }
  // 腳邊的花瓣：幾層就有幾片
  if (h.mesh && !h.rsPet) { _rsPetMat = _rsPetMat || [glowMat(RS.petal, 0.95), glowMat(RS.gold, 0.95)]; h.rsPet = new THREE.Group(); for (let i = 0; i < RS.capSig * 2; i++) { const sp = new THREE.Sprite(_rsPetMat[i < RS.capSig ? 0 : 1]); sp.scale.set(0.3, 0.3, 1); h.rsPet.add(sp); } h.mesh.add(h.rsPet); }
  if (h.rsPet) { h.rsPh = (h.rsPh || 0) + dt * (1.5 + h.rsN * 0.25); h.rsPet.rotation.y = -h.face; h.rsPet.children.forEach((sp, i) => { sp.visible = i < h.rsN; if (!sp.visible) return; const a = h.rsPh + i * 2.399, r = 0.75 + 0.12 * (i % 3); sp.position.set(Math.sin(a) * r, 0.25 + 0.5 * ((i * 0.37 + h.rsPh * 0.2) % 1), Math.cos(a) * r); }); }
  // 電腦隊友：首領的預警圈快落下時，人還在圈裡就用舞步閃
  if (!h.isPlayer && !h.action && !h.channel && h.stunT <= 0 && RS_WARN.length) for (const w of RS_WARN) { const left = w.t - G.t; if (left > 0.3 || left < 0.02 || dist2(h.x, h.z, w.x, w.z) >= (w.r + h.radius) * (w.r + h.radius)) continue;
    if (rgCan(h, 1)) { let dx = h.x - w.x, dz = h.z - w.z, l = Math.hypot(dx, dz); if (l < 0.5) { dx = CORE_POS.x - h.x; dz = CORE_POS.z - h.z; l = Math.hypot(dx, dz) || 1; } tryCast(h, 1, h.x + dx / l * RS.wLen, h.z + dz / l * RS.wLen); }
    else if (left < 0.2 && rgCan(h, 2)) tryCast(h, 2, h.x, h.z);
    else if (left < 0.2 && rgCan(h, 0)) { const e = nearestEnemy(h.x, h.z, RS.qLen) || w; tryCast(h, 0, e.x, e.z); }
    break; }
}

// ---------- 專屬武器：未竟之舞 ----------
sig('rosetta', { recipe: 680, name: TR('未竟之舞'), icon: '🎀', comps: ['stormblades'], stats: { dmg: 42, agi: 48, ias: 0.35 }, flags: { rosetta: 1 },
  note: TR('【普攻】環舞時每繞滿半圈，下一鞭變成橫掃（範圍加大、傷害 +40%）。<br>【舞韻】上限 10 層 → 14 層。<br>【踏花】成功時，所有招式的冷卻額外減少 1 秒。') });
Object.assign(SIG_FLAG_SK, { rosetta: ['rs_finale', () => TR('舞韻上限 14 層；踏花時所有冷卻 -1 秒')] });

// 腰帶：貼著腰身的一圈（上窄下寬一點點），上下各一道細邊，正中可以放一顆寶石。原本做得太大、太高，像套了一個桶子
const RS_WAIST = new THREE.CylinderGeometry(0.93, 1, 1, 22, 1, true);
function rsWaist(hips, mat, trim, gem, k) { const s = k || 1, rx = 0.425 * s, rz = 0.395 * s, Y = 0.3; mat.side = THREE.DoubleSide; hips.add(mk(RS_WAIST, mat, 0, Y, 0, rx, 0.24, rz));   // 高度對準底模原本那條皮帶，把它蓋住
  for (const [y, q] of [[Y - 0.115, 1.0], [Y + 0.115, 0.935]]) { const t = mk(GEO.torus, trim, 0, y, 0, rx * q + 0.003, rz * q + 0.003, 0.2); t.rotation.x = Math.PI / 2; hips.add(t); }
  if (gem) hips.add(mk(GEO.octa, gem, 0, Y, rz + 0.005, 0.05, 0.065, 0.025)); }
// ---------- 外型：酒紅舞衣、盤髮上一朵薔薇、層疊的舞裙、手腕拖著緞帶；腰上掛一圈藤鞭 ----------
Object.assign(HERO_LOOK, { rosetta: { base: 'Mage', skin: 'rosetta', recolor: { hue: 112, sat: 1.7, lit: 0.9, paint: [[0.125, 0, 0.25, 0.1875, 315, 250, 140]] }, show: [],   // paint：底模的黑髮（和眉毛）染成金髮
  anims: { atk: ['1H_Melee_Attack_Slice_Diagonal', 'Throw'], cast: 'Throw' }, atkSpeed: 1.7 } });
Object.assign(HERO_PARTS, {
  // 顏色寫得比看到的深：畫面輸出時會再提亮一次
  rosetta(b) { const hair = M(0xab661e, 0, { roughness: 0.55 }), wine = M(0x3c0410, 0, { roughness: 0.6 }), dark = M(0x1c0208, 0, { roughness: 0.7 }), gold = M(0xc8961e, 0x302000, { metalness: 0.75, roughness: 0.25 }), rose = M(0x920618, 0x1c0206, { roughness: 0.5 }), roseD = M(0x52040e, 0, { roughness: 0.6 }), leaf = M(0x145a26, 0, { roughness: 0.7 }), thorn = M(0x4a0a14, 0, { roughness: 0.7 }), rib = M(0xd8506e, 0x280a14, { roughness: 0.45 }), pale = M(0xf0b8c8, 0x30141c, { roughness: 0.5 }), gem = M(0xff2a50, 0xa00820, { roughness: 0.15, metalness: 0.3 });
    wine.side = dark.side = rib.side = pale.side = THREE.DoubleSide;
    const bloom = (g, r, n) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283, q = mk(GEO.sphLow, i & 1 ? rose : roseD, Math.sin(a) * r, 0, Math.cos(a) * r, r * 0.95, r * 0.5, r * 0.95); q.rotation.set(Math.cos(a) * 0.5, 0, -Math.sin(a) * 0.5); g.add(q); } g.add(mk(GEO.sphLow, rose, 0, r * 0.4, 0, r * 0.8, r * 0.65, r * 0.8), mk(GEO.sphLow, roseD, 0, r * 0.75, 0, r * 0.45, r * 0.45, r * 0.45)); return g; };
    // ----- 頭：髮髻束金環、額前一頂鑲紅寶石的金冠、髮髻旁一朵大薔薇加兩朵花苞，兩條長緞帶從髮髻垂到背後 -----
    b.head.add(mk(GEO.sph, hair, 0, 1.02, -0.2, 0.27, 0.2, 0.27)); const ringH = mk(GEO.torus, gold, 0, 0.95, -0.2, 0.25, 0.25, 0.5); ringH.rotation.x = Math.PI / 2; b.head.add(ringH);
    for (let i = -3; i <= 3; i++) { const a = i * 0.24, hgt = i === 0 ? 0.2 : 0.14 - Math.abs(i) * 0.02; b.head.add(mk(GEO.cone6, gold, Math.sin(a) * 0.5, 0.84 + hgt / 2, Math.cos(a) * 0.5 - 0.02, 0.045, hgt, 0.03), mk(GEO.sphLow, gold, Math.sin(a) * 0.5, 0.83, Math.cos(a) * 0.5 - 0.02, 0.05, 0.035, 0.035)); }
    b.head.add(mk(GEO.octa, gem, 0, 0.9, 0.5, 0.05, 0.065, 0.03));
    const fl = bloom(new THREE.Group(), 0.15, 6); fl.position.set(0.3, 1.0, 0.06); fl.rotation.set(0.25, 0, -0.45); for (const s of [-1, 1]) { const lf = mk(GEO.sphLow, leaf, s * 0.22, -0.03, -0.1, 0.12, 0.02, 0.07); lf.rotation.y = s * 0.6; fl.add(lf); } b.head.add(fl);
    for (const [x, y, z] of [[0.46, 0.8, -0.12], [0.12, 1.12, -0.42]]) { const bud = bloom(new THREE.Group(), 0.07, 5); bud.position.set(x, y, z); bud.rotation.set(-0.3, 0, -0.9); b.head.add(bud); }
    if (typeof glowMat === 'function') { const gl = new THREE.Sprite(glowMat(0xff5a80, 0.35)); gl.scale.setScalar(0.9); gl.position.set(0.3, 1.05, 0.06); b.head.add(gl); }
    for (const s of [-1, 1]) hairTube(b, s > 0 ? rib : pale, t => [s * (0.1 + 0.16 * t), 0.92 - 1.35 * t, -0.42 - 0.22 * Math.sin(t * 2.2)], 0.05, 0.028, 10);
    b.head.add(mk(GEO.sph, rib, 0.14, 0.9, -0.44, 0.13, 0.08, 0.05), mk(GEO.sph, rib, -0.14, 0.9, -0.44, 0.13, 0.08, 0.05), mk(GEO.sphLow, gold, 0, 0.9, -0.45, 0.045, 0.045, 0.045));   // 髮髻後面的蝴蝶結
    // 頸鍊：金環＋紅寶石
    const neck = mk(GEO.torus, gold, 0, 0.03, 0.02, 0.27, 0.27, 0.6); neck.rotation.x = Math.PI / 2; b.head.add(neck, mk(GEO.octa, gem, 0, -0.02, 0.29, 0.045, 0.06, 0.03));
    // ----- 上身：肩上兩層花瓣袖、胸口一朵薔薇胸針 -----
    for (const s of ['l', 'r']) { const arm = b['upperarm' + s]; if (!arm) continue; arm.add(mk(GEO.sph, pale, 0, 0.04, 0, 0.26, 0.09, 0.26), mk(GEO.sph, rib, 0, 0.09, 0, 0.2, 0.08, 0.2), mk(GEO.sphLow, gold, 0, 0.14, 0, 0.06, 0.04, 0.06)); }
    if (b.chest) { const br = bloom(new THREE.Group(), 0.065, 5); br.position.set(0.14, 0.24, 0.3); br.rotation.x = Math.PI / 2; b.chest.add(br); }
    // ----- 裙子：像一朵倒過來的薔薇——裡面兩層張開的短裙，外面罩八片花瓣，下襬一圈金珠；背後一個大蝴蝶結 -----
    const hips = b.hips || b.spine; if (hips) { const flare = new THREE.CylinderGeometry(0.5, 1, 1, 24, 1, true);
      hips.add(mk(flare, dark, 0, -0.12, 0, 0.66, 0.4, 0.66), mk(flare, wine, 0, -0.1, 0, 0.6, 0.34, 0.6), mk(flare, wine, 0, -0.04, 0, 0.56, 0.24, 0.56));
      const petA = M(0x3a030c, 0, { roughness: 0.55 }), petB = M(0x22020a, 0, { roughness: 0.6 });
      for (let i = 0; i < 8; i++) { const pv = new THREE.Group(); pv.rotation.y = (i + 0.5) / 8 * 6.283; const pt = mk(GEO.sph, i & 1 ? petA : petB, 0, -0.08, 0.42, 0.2, 0.045, 0.3); pt.rotation.x = 0.75; pv.add(pt); hips.add(pv); }
      for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; hips.add(mk(GEO.sphLow, gold, Math.sin(a) * 0.66, -0.32, Math.cos(a) * 0.66, 0.035, 0.035, 0.035)); }
      rsWaist(hips, wine, gold, gem, 1.04);   // 束腰：把底模的皮帶和腰包蓋住
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) hips.add(mk(GEO.sphLow, gold, s * 0.12, 0.23 + i * 0.07, 0.415, 0.018, 0.018, 0.012));
      const bow = new THREE.Group(); bow.position.set(0, 0.14, -0.4); for (const s of [-1, 1]) { const w = mk(GEO.sph, rib, s * 0.24, 0.03, 0, 0.24, 0.15, 0.07); w.rotation.z = s * 0.35; bow.add(w); } bow.add(mk(GEO.sphLow, gold, 0, 0, 0.02, 0.07, 0.07, 0.07)); hips.add(bow);
      // 腰側掛著捲起來的藤鞭
      const coil = new THREE.Group(); coil.position.set(-0.47, -0.05, 0.06); coil.rotation.set(0, 0, 0.2); for (let i = 0; i < 3; i++) { const t = mk(GEO.torus, leaf, 0, 0, (i - 1) * 0.04, 0.16, 0.16, 0.6); t.rotation.y = Math.PI / 2; coil.add(t); } hips.add(coil); }
    // ----- 手：金手環；右手的鞭柄，柄尾一朵薔薇（真正揮出去的鞭子是另外畫的）-----
    for (const slot of [b.handslotl, b.handslotr]) if (slot) { const br = mk(GEO.torus, gold, 0, 0.12, 0, 0.1, 0.1, 0.9); br.rotation.x = Math.PI / 2; slot.add(br); }
    if (b.handslotr) { const w = new THREE.Group(); w.add(mk(GEO.cyl8, thorn, 0, 0.04, 0, 0.035, 0.34, 0.035), mk(GEO.cyl8, gold, 0, 0.2, 0, 0.042, 0.03, 0.042), mk(GEO.cyl8, gold, 0, -0.1, 0, 0.042, 0.03, 0.042)); const e = bloom(new THREE.Group(), 0.055, 5); e.position.y = -0.16; e.rotation.x = Math.PI; w.add(e); b.handslotr.add(w); } },
});
// 腰後拖著的兩條長緞帶：跟著她走過的路飄，停下來就垂在身後（畫在場景裡，不是掛在模型上）
const RS_RIBN = 12, RS_RIBDEF = [   // 掛在哪、顏色、每一節多長、多寬
  { at: 'waist', side: -1, col: 0xe0607e, seg: 0.24, w: 0.13, long: 3 }, { at: 'waist', side: 1, col: 0xe8c050, seg: 0.24, w: 0.13, long: 3 },   // long：可以比「垂到地上」長幾倍（多出來的站著時拖在身後的地上）
  { at: 'hand', left: true, col: 0xf0a0b8, seg: 0.19, w: 0.1, long: 2.6 }, { at: 'hand', left: false, col: 0xe0607e, seg: 0.19, w: 0.1, long: 2.6 }];
// 布帶掛在哪：手上的掛在手的骨頭；其他的照高度掛在頭、胸或腰的骨頭上，所以身體前傾、後仰、跳起來、轉圈時，布帶的根部都黏在身上（不是停在半空）
const _rsQ = new THREE.Quaternion(), _rsS = new THREE.Vector3(), _rsP = new THREE.Vector3();
function rsAnchor(h, r, bx, bz, side) { const d = r.d; if (d.at === 'hand') return rsHand(h, d.left);
  if (d.at === 'tassel') { const o = h.char && h.char.lkTassel; if (!o || !h.mesh.visible) return rsHand(h, false); o.updateWorldMatrix(true, false); _rsP.setFromMatrixPosition(o.matrixWorld); return Math.abs(_rsP.x - h.x) < 4 && Math.abs(_rsP.z - h.z) < 4 ? [_rsP.x, _rsP.y, _rsP.z] : rsHand(h, false); }   // 劍穗：掛在劍首上
  const off = d.off === undefined ? 0.16 : d.off, bk = d.back || 0.32, y = d.y || 1.2, name = y >= 1.7 ? (off <= 0.12 ? 'head' : 'chest') : 'hips', b = h.char && h.char.bones && h.char.bones[name], jump = h.mesh.position.y || 0;
  if (b && h.mesh.visible) { b.updateWorldMatrix(true, false); b.matrixWorld.decompose(_rsP, _rsQ, _rsS);
    if (Math.abs(_rsP.x - h.x) < 3 && Math.abs(_rsP.z - h.z) < 3) { if (r.dy === undefined) r.dy = clamp(y - (_rsP.y - jump), -1.2, 1.2);   // 第一次：記下「這條布帶比那根骨頭高多少」
      _rsS.set(side * off, r.dy, -bk).applyQuaternion(_rsQ); return [_rsP.x + _rsS.x, _rsP.y + _rsS.y, _rsP.z + _rsS.z]; } }
  return [h.x + bx * bk + bz * side * off, y + jump, h.z + bz * bk - bx * side * off]; }
// 每一條布帶是一串點：第一點釘在身上，後面的點受重力往下垂、被前一點拖著走，長度固定（不會被拉長）。跑得越快越飄得起來
function rsRibbons(h, dt, defs) {
  if (!h.rsRib) h.rsRib = (defs || RS_RIBDEF).map(d => { const m = rsStrip(RS_RIBN, rsMat(null, 0.95, d.col, false)); scene.add(m); return { m, p: [], d }; });
  const show = h.alive && h.mesh.visible && !(h.char && h.char.model && h.char.model.visible === false), bx = -Math.sin(h.face), bz = -Math.cos(h.face);
  const spd = h.rsRibX === undefined || dt <= 0 ? 0 : Math.hypot(h.x - h.rsRibX, h.z - h.rsRibZ) / dt, lift = Math.min(1, spd / 4.5) * (h.rsSpinA ? 1 : 1), fall = 7 * (1 - 0.9 * Math.max(lift, h.rsSpinA ? 0.7 : 0)); h.rsRibX = h.x; h.rsRibZ = h.z;
  h.rsRib.forEach((r, j) => { r.m.visible = show; if (!show) { r.p.length = 0; return; } const d = r.d, P = r.p, side = d.at === 'hand' ? (d.left ? -1 : 1) : d.side || 0, A = rsAnchor(h, r, bx, bz, side), ox = A[0], oy = A[1], oz = A[2];
    const hang = Math.max(0.5, (d.at === 'hand' ? 1.1 : d.y || 1.2) - 0.15), seg = d.seg * clamp(hang * (d.long || 1.3) / (RS_RIBN * d.seg), 0.4, 1);   // 總長不超過「垂到地上」的 1.3 倍：站著垂下來和跑起來飄著，看起來一樣長
    if (!P.length || Math.hypot(P[0][0] - ox, P[0][2] - oz) > 6) for (let i = 0; i <= RS_RIBN; i++) P[i] = [ox + bx * 0.03 * i, Math.max(0.14, oy - seg * i), oz + bz * 0.03 * i];
    P[0][0] = ox; P[0][1] = oy; P[0][2] = oz;
    for (let i = 1; i <= RS_RIBN; i++) { const q = P[i], o = P[i - 1], k = i / RS_RIBN; q[1] -= fall * dt; q[1] += 0.5 * k * Math.sin(G.t * 6 + i * 0.7 + j * 2) * dt;
      if (lift < 0.3) { q[0] += (bx * 0.5 + bz * side * 0.25) * dt * k; q[2] += (bz * 0.5 - bx * side * 0.25) * dt * k; }   // 站著：稍微往身後、往外飄一點，不要貼著穿進身體
      if (q[1] < 0.14) q[1] = 0.14;
      if (q[1] < 2.3 + (h.mesh.position.y || 0)) { const cx = q[0] - h.x, cz = q[2] - h.z, cr = Math.hypot(cx, cz), R0 = 0.46; if (cr < R0) { if (cr < 0.02) { q[0] = h.x + bx * R0; q[2] = h.z + bz * R0; } else { q[0] = h.x + cx / cr * R0; q[2] = h.z + cz / cr * R0; } } }   // 身體是一根柱子：布帶的點跑進去就推出來，不會穿過身體
      const dx = q[0] - o[0], dy = q[1] - o[1], dz = q[2] - o[2], l = Math.hypot(dx, dy, dz); if (l > seg) { q[0] = o[0] + dx / l * seg; q[1] = o[1] + dy / l * seg; q[2] = o[2] + dz / l * seg; } }
    P.side = [bz, -bx]; rsStripSet(r.m, P, k => d.w * (1 + (d.flare === undefined ? -0.4 : d.flare) * k)); });
}
function rsRibbonsFree(h) { if (!h.rsRib) return; for (const r of h.rsRib) { scene.remove(r.m); disposeObj(r.m); } h.rsRib = null; }

// ---------- 音效（合成的）----------
const RS_SND_GAP = { o_whip: 90, o_bloom: 200 };
const _sfx17 = sfx;
sfx = function (k) {
  if (k[0] !== 'o' || k[1] !== '_') return _sfx17(k);
  if (!AC || G.speed > 2 || !sndHere()) return;
  const now = performance.now(); if (now - (sfxLast[k] || 0) < (RS_SND_GAP[k] || 80)) return; sfxLast[k] = now;
  switch (k) {
    case 'o_whip': sNoise(0.13, 0.03, 900, 3200, 'bandpass', 0.9); sNoise(0.05, 0.085, 5600, 2600, 'bandpass', 1.4, 0.1); sTone('triangle', 2100, 700, 0.05, 0.02, 0.1); break;   // 咻——啪
    case 'o_step': sNoise(0.22, 0.045, 1400, 4200, 'bandpass', 0.7); sTone('sine', 880, 1320, 0.16, 0.025, 0.02); break;   // 輕輕一躍
    case 'o_spin': for (let i = 0; i < 3; i++) sNoise(0.2, 0.04, 1100 + i * 300, 3400, 'bandpass', 0.8, i * 0.2); sNoise(0.05, 0.07, 5200, 2400, 'bandpass', 1.3, 0.62); break;   // 轉兩圈的破空聲
    case 'o_bloom': sTone('sine', 1047, 1047, 0.2, 0.05); sTone('sine', 1319, 1319, 0.22, 0.045, 0.07); sTone('sine', 1568, 1568, 0.3, 0.04, 0.14); break;   // 踏花：三聲往上的鈴音
    case 'o_stage': for (let i = 0; i < 5; i++) sTone('sine', [523, 659, 784, 1047, 1319][i], [523, 659, 784, 1047, 1319][i], 0.35, 0.04, i * 0.07); sNoise(0.6, 0.04, 800, 3600, 'bandpass', 0.6); break;   // 開幕
  }
};

// ---------- 電腦隊友怎麼用蘿賽塔的招 ----------
// W 留著閃招（見 rsTick）；Q 冷卻短，有怪就抽；身邊怪多就轉 E；怪夠多或有首領就開舞臺
function rsAi(h, foes) {
  if (!foes.length) return; const cnt = r => { let n = 0; for (const e of foes) if (Math.hypot(e.x - h.x, e.z - h.z) < r + e.radius) n += e.boss ? 4 : e.elite ? 2 : 1; return n; };
  if (rgCan(h, 3) && cnt(RS.rR - 1.5) >= 6 && !tryCast(h, 3, h.x, h.z)) return;
  if (rgCan(h, 2) && cnt(RS.eR - 0.5) >= 2 && !tryCast(h, 2, h.x, h.z)) return;
  if (rgCan(h, 0)) { const b = jyBestCone(h, foes, RS.qLen, 0.97, false); if (b && (b.n >= 2 || h.mp > h.maxMp * 0.45) && !tryCast(h, 0, b.x, b.z)) return; }
  if (rgCan(h, 1) && h.hp < h.maxHp * 0.35 && cnt(6) >= 2) { const dx = CORE_POS.x - h.x, dz = CORE_POS.z - h.z, l = Math.hypot(dx, dz) || 1; tryCast(h, 1, h.x + dx / l * RS.wLen, h.z + dz / l * RS.wLen); }   // 殘血被圍：往家的方向閃
}
const _aiCast17 = aiCast;
aiCast = function (h, foes) { if (h.key === 'rosetta') return rsAi(h, foes); return _aiCast17(h, foes); };

// ---------- 掛鉤 ----------
const _sync17 = syncMeshes;
syncMeshes = function (dt) { _sync17(dt); for (const h of G.heroes) if (h.rsSpinA && h.alive && h.mesh) h.mesh.rotation.y = h.face + h.rsSpinA; };
const _update17 = update;
update = function (dt) { _update17(dt); for (const h of G.heroes) if (h.key === 'rosetta') { if (h.alive) rsTick(h, dt); rsRibbons(h, dt); } if (RS_STAGES.length) rsStageTick(dt);
  for (let i = RS_WARN.length - 1; i >= 0; i--) if (G.t > RS_WARN[i].t + 0.5) RS_WARN.splice(i, 1); };
const _resetWorld17 = resetWorld;
resetWorld = function () { for (const s of RS_STAGES.slice()) rsStageEnd(s, true); for (const h of G.heroes) rsRibbonsFree(h); RS_WARN.length = 0; return _resetWorld17.apply(this, arguments); };
const _kill17 = kill;
kill = function (u, src) {
  if (!u || !u.alive) return _kill17(u, src);
  const bl = u.team === 'enemy' && u.buffs ? u.buffs.find(b => b.id === 'rsbleed') : null, x = u.x, z = u.z, r = _kill17(u, src);
  if (u.team === 'enemy') {
    if (bl && rgAw(bl.rsH, 'rs_rose')) { const near = enemiesInRadius(x, z, 6).filter(e => e !== u).sort((p, q) => (p.buffs.some(b => b.id === 'rsbleed') ? 1 : 0) - (q.buffs.some(b => b.id === 'rsbleed') ? 1 : 0) || dist2(p.x, p.z, x, z) - dist2(q.x, q.z, x, z)).slice(0, 2);   // 覺醒「滿園荊棘」：蔓延到附近 2 隻
      for (const e of near) { rsBleed(bl.src, e, bl.rsL); fxBeam(V3(x, 1, z), V3(e.x, 1, e.z), RS.vine, 0.3, 0.06); rsPetals(e.x, 1.1, e.z, RS.rose, 3); } }
    for (const s of RS_STAGES) if (s.aw && s.ext < 4 && dist2(x, z, s.x, s.z) <= s.R * s.R) { s.ext += 0.5; s.dur += 0.5; s.kills++; }   // 覺醒「安可」
  } else if (isRosetta(u)) { u.rsInv = 0; u.rsSl = null; u.rsSpin = null; u.rsSpinA = 0; u.rsN = 0; u.rsSweep = false; }
  return r; };
