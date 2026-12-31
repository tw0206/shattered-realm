'use strict';
// ================= 第 18 位英雄：引墨成陣·蘇硯（改版「芳華引墨」）=================
// 這個檔案要在 hero17.js 之後、ui.js 之前載入（沿用 hero15.js、hero17.js 的搬動敵人、延遲、覺醒判斷、帶子等工具）。
// 設計稿：芳華引墨_設計稿.md。核心機制：
//   本人不會攻擊；身邊跟著護衛霍征（玩家不能指揮）。
//   三個陣不能放在地上，要掛在一個「陣眼」上（敵人、隊友、霍征、防禦塔），陣跟著陣眼走。
//   大招讓霍征化成墨龍。

// ---------- 資料 ----------
HEROES.suyan = { name: TR('引墨成陣·蘇硯'), short: TR('硯'), realm: TR('蒼玄'), role: TR('陣師・控場'), color: '#5a6a7a',
  desc: TR('聖儒閣當代掌門，千古一遇的陣法奇才——江湖傳言他一揮手就能佈下數個陣。體質留不住真氣，所以無法習武，陣也必須借一個「陣眼」才立得住。本人不會攻擊，由護衛霍征替他執劍。'),
  base: { hp: 520, mp: 420, dmg: 20, armor: 1, atkInt: 1.6, range: 8, speed: 5.2, hpReg: 1.4, mpReg: 1.7 }, grow: { hp: 54, mp: 40, dmg: 2, armor: 0.3 }, proj: 0x202028,
  skills: ['sy_trap', 'sy_slash', 'sy_chaos', 'sy_dragon'], build: ['orb', 'ring', 'cdstone', 'sagetome', 'boots', 'starcrown', 'gem', 'bulwark', 'book_blink'] };
Object.assign(HERO_ATTR, { suyan: { pri: 'int', str: [13, 1.4], agi: [14, 1.3], int: [27, 3.2] } });
HEROES.suyan.attr = HERO_ATTR.suyan; HEROES.suyan.pri = 'int'; HERO_KEYS.push('suyan');

// 要調整強度改這裡
const SY = { ink: 0x0c0c12, red: 0xc8281e, silver: 0xdfe6ee, paper: 0xf2efe6,
  R: 7.5, range: 14, snap: 5, dur: L => 6 + L, max: 2, maxSig: 3,   // 陣的半徑、施放距離、游標附近多遠內的單位可以當陣眼、持續幾秒、同時幾個陣
  burst: L => 60 + 50 * L,                 // 潰陣（陣眼是敵人、陣眼死掉時）的傷害
  shield: L => 100 + 80 * L, towerIas: 0.5, // 陣眼是隊友／霍征：護盾；陣眼是防禦塔：攻速
  slow: 0.35, rootGap: 2.5, rootGapAw: 1.6, rootT: 0.8, root: L => 15 + 15 * L,
  slash: L => 22 + 18 * L, guardIas: 0.4, slashAw: 0.06, slashAwMax: 10,
  weak: 0.75, taken: 1.2, cfGap: 1.5, cf: 0.2, cfAw: 0.35, cfT: 3,
  guardHp: (L, g, n) => 520 + 85 * L + 160 * g + 6 * n, guardDmg: (L, g, n) => 26 + 4 * L + 9 * g + 0.35 * n, guardArmor: (L, g, n) => 3 + 0.4 * L + 0.5 * g + 0.02 * n, respawn: 12,   // n＝蘇硯的智慧；respawn＝霍征倒下後幾秒回來
  drDur: L => 6 + 2 * L, drAw: 4, drMul: 1.6, drGap: 2.4, dr: L => 60 + 60 * L,
  tauntR: 7, tauntT: 3, tauntCd: 12, tauntArmor: L => 6 + 0.3 * L };   // 霍征第一優先打「正在打蘇硯的人」：有敵人把蘇硯當目標時，丟下手上的對象先去打牠（同時有好幾隻就打離自己最近的那隻）
// 7.03：混亂機率跟著技能等級成長（20% → 32%）
SY.cfL = L => SY.cf + 0.04 * (Math.max(1, L || 1) - 1);
function syProtect(h, g) { if (G.t < (g.syPrT || 0) || !g.alive || !h.alive) return; g.syPrT = G.t + 0.25;
  const cur = g.target; if (cur && cur.alive && cur.target === h && isFoe(cur)) return;   // 手上這隻本來就在打蘇硯：繼續打
  let best = null, bd = 1e9; for (const e of units) { if (!e.alive || e.team !== 'enemy' || e.untarget || e.target !== h || dist2(e.x, e.z, h.x, h.z) > 17 * 17) continue; const d = dist2(e.x, e.z, g.x, g.z); if (d < bd) { bd = d; best = e; } }
  if (best) { g.target = best; g.nextScan = G.t + 0.5; } }
// 霍征的嘲諷：範圍、持續、冷卻、嘲諷期間多多少護甲
const SY_KIND = { sy_trap: 'trap', sy_slash: 'slash', sy_chaos: 'chaos' }, SY_CHAR = { trap: TR('困'), slash: TR('伐'), chaos: TR('混') };
const isSuyan = u => !!u && u.kind === 'hero' && u.key === 'suyan';
const syMax = h => (h.flags && h.flags.suyan ? SY.maxSig : SY.max);

// ---------- 貼圖：毛筆畫的圓、浮在陣眼頭上的字 ----------
const _syTex = {};
function syRingTex(col) { const k = 'r' + col; if (_syTex[k]) return _syTex[k]; const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), C = '#' + new THREE.Color(col).getHexString();
  x.translate(256, 256); x.strokeStyle = x.fillStyle = C; x.lineCap = 'round';
  for (let i = 0; i < 150; i++) { const a = i / 150 * 5.9 + 0.2, w = 5 + 20 * Math.sin(Math.min(1, i / 150 * 1.25) * Math.PI) * (0.75 + 0.25 * Math.sin(i * 0.7)); x.globalAlpha = 0.5 + 0.5 * Math.sin(i / 150 * Math.PI); x.lineWidth = w; x.beginPath(); x.arc(0, 0, 222 + 3 * Math.sin(i * 0.31), a, a + 0.07); x.stroke(); }   // 一筆畫成的圓：起筆重、收筆飛白
  x.globalAlpha = 0.5; for (let i = 0; i < 40; i++) { const a = Math.random() * 6.283, r = 200 + Math.random() * 46; x.beginPath(); x.arc(Math.cos(a) * r, Math.sin(a) * r, 1 + Math.random() * 3.5, 0, 6.283); x.fill(); }   // 濺出去的墨點
  x.globalAlpha = 0.55; x.lineWidth = 2.5; x.beginPath(); x.arc(0, 0, 180, 0, 6.283); x.stroke(); x.globalAlpha = 0.4; x.lineWidth = 1.5; x.setLineDash([14, 10]); x.beginPath(); x.arc(0, 0, 150, 0, 6.283); x.stroke(); x.setLineDash([]);
  x.globalAlpha = 0.35; x.lineWidth = 2; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; x.beginPath(); x.moveTo(Math.cos(a) * 152, Math.sin(a) * 152); x.lineTo(Math.cos(a) * 178, Math.sin(a) * 178); x.stroke(); }
  x.globalAlpha = 0.07; x.beginPath(); x.arc(0, 0, 215, 0, 6.283); x.fill();
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return _syTex[k] = t; }
function syCharTex(ch, col, glow) { const k = 'c' + ch + col; if (_syTex[k]) return _syTex[k]; const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '900 200px "DFKai-SB","BiauKai","KaiTi","STKaiti","Noto Serif TC","Noto Serif CJK TC","PMingLiU",serif';
  x.shadowColor = glow; x.shadowBlur = 22; x.fillStyle = glow; x.fillText(ch, 128, 136); x.fillText(ch, 128, 136); x.shadowBlur = 0; x.fillStyle = col; x.fillText(ch, 128, 136);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return _syTex[k] = t; }
const SY_LOOK = { trap: { ring: 0x0c0c12, ch: '#0a0a10', glow: 'rgba(255,255,255,0.9)', fx: 0x7888a0 }, slash: { ring: 0x10141c, ch: '#0a0a10', glow: 'rgba(200,225,255,1)', fx: 0xdfe6ee }, chaos: { ring: 0x9a1810, ch: '#c8281e', glow: 'rgba(255,235,215,0.95)', fx: 0xc8281e } };
// 墨點：往四周濺開的小黑球（特效用的發光材質畫不出黑色，另外做）
function syInk(x, y, z, n, spd, size, dur, col) { if (FX.length > 230) return; const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: col === undefined ? SY.ink : col, transparent: true, opacity: 0.95, depthWrite: false }); mat.userData.fx = true;
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(GEO.sphLow, mat); m.userData.v = V3(rand(-1, 1), rand(0.2, 1.2), rand(-1, 1)).normalize().multiplyScalar((spd || 4) * rand(0.4, 1)); g.add(m); }
  g.position.set(x, y, z); addFx(g, dur || 0.6, (f, k, dt) => { for (const m of g.children) { m.position.addScaledVector(m.userData.v, dt); m.userData.v.y -= 9 * dt; m.scale.setScalar((size || 0.16) * (1 - k) + 0.001); } mat.opacity = 0.95 * (1 - k * k); }); }
// 地上一灘墨（或一圈墨）
function syBlot(x, z, r, dur, col, op) { const m = new THREE.Mesh(RG_PLANE, rsMat(syRingTex(col === undefined ? SY.ink : col), op || 0.9)); m.rotation.set(-Math.PI / 2, 0, Math.random() * 6.283); m.position.set(x, 0.15, z);
  addFx(m, dur, (f, k) => { const s = r * 2.2 * (0.5 + 0.5 * Math.min(1, k * 5)); m.scale.set(s, s, 1); m.material.opacity = (op || 0.9) * (k < 0.6 ? 1 : (1 - k) / 0.4); }); }
// 一筆乾刷出去的墨跡（吐墨留在地上的那一道）：中間濃、兩側飛白、盡頭散開
function syBrushTex() { if (_syTex.brush) return _syTex.brush; const c = document.createElement('canvas'); c.width = 256; c.height = 1024; const x = c.getContext('2d'), INK = '#07070b', rnd = Math.random;
  x.fillStyle = x.strokeStyle = INK; x.lineCap = 'round';
  // 筆身：起筆圓而重，往前越刷越窄，邊緣不整齊
  x.globalAlpha = 0.95; x.beginPath(); const L = [], Rr = [], p1 = rnd() * 6, p2 = rnd() * 6; for (let i = 0; i <= 40; i++) { const k = i / 40, y = 100 + k * 620, w = 84 * (1 - 0.6 * Math.pow(k, 1.5)); L.push([128 - w * (1 + 0.07 * Math.sin(k * 8 + p1)), y]); Rr.push([128 + w * (1 + 0.07 * Math.sin(k * 7 + p2)), y]); }   // 邊緣是緩緩起伏的，不是鋸齒
  x.moveTo(128, 24); x.bezierCurveTo(60, 24, L[0][0] - 4, 50, L[0][0], L[0][1]); for (const q of L) x.lineTo(q[0], q[1]); for (let i = Rr.length - 1; i >= 0; i--) x.lineTo(Rr[i][0], Rr[i][1]); x.bezierCurveTo(Rr[0][0] + 4, 50, 196, 24, 128, 24); x.fill();
  // 筆毛：一根一根長短不一地甩出去，越外側越短越細——收筆是散開的，不是一刀切齊
  for (let i = 0; i < 150; i++) { const off = (rnd() + rnd() + rnd() - 1.5) / 1.5, px = 128 + off * 96, k = 1 - Math.abs(off), y0 = 60 + rnd() * 200, y1 = Math.min(1000, 520 + 470 * Math.pow(rnd(), 0.6) * (0.45 + 0.55 * k)), w = 1 + rnd() * 6 * (0.3 + 0.7 * k); x.globalAlpha = 0.5 + 0.5 * rnd(); x.lineWidth = w; x.beginPath(); x.moveTo(px, y0); x.quadraticCurveTo(px + (rnd() - 0.5) * 14, (y0 + y1) / 2, px + off * 22 + (rnd() - 0.5) * 10, y1); x.stroke();
    if (rnd() < 0.35) { x.lineWidth = Math.max(0.6, w * 0.4); x.beginPath(); x.moveTo(px + off * 22, y1 - 20); x.lineTo(px + off * 30 + (rnd() - 0.5) * 8, Math.min(1016, y1 + 20 + rnd() * 50)); x.stroke(); } }
  // 飛白：筆身後半段被乾筆刮出來的細縫
  x.globalCompositeOperation = 'destination-out'; x.globalAlpha = 1; for (let i = 0; i < 46; i++) { const px = 128 + (rnd() - 0.5) * 130, y0 = 300 + rnd() * 380, len = 80 + rnd() * 300; x.lineWidth = 0.8 + rnd() * 2.6; x.beginPath(); x.moveTo(px, y0); x.lineTo(px + (rnd() - 0.5) * 8, y0 + len); x.stroke(); } x.globalCompositeOperation = 'source-over';
  // 濺出去的墨點：起筆旁邊幾顆大的，收筆前面一片小的
  for (let i = 0; i < 60; i++) { const far = i > 14, px = far ? 128 + (rnd() - 0.5) * 200 : 128 + (rnd() < 0.5 ? -1 : 1) * (96 + rnd() * 26), py = far ? 760 + rnd() * 250 : 40 + rnd() * 260, r = far ? 0.8 + rnd() * 3.2 : 1.5 + rnd() * 5.5; x.globalAlpha = 0.6 + 0.4 * rnd(); x.beginPath(); x.ellipse(px, py, r, r * (1 + rnd() * 1.4), 0, 0, 6.283); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return _syTex.brush = t; }
// 一團墨霧（吐出來的墨）
function syPuffTex() { if (_syTex.puff) return _syTex.puff; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, 'rgba(6,6,10,1)'); g.addColorStop(0.55, 'rgba(10,10,16,0.85)'); g.addColorStop(1, 'rgba(14,14,22,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); return _syTex.puff = t; }
// 吐墨：一股墨從龍嘴噴出去，越遠越寬、越來越低，打在地上濺開。mouth()＝現在龍嘴在哪
function syBreathFx(mouth, a, LEN, dur) { const N = 70, g = new THREE.Group(), mat = new THREE.SpriteMaterial({ map: syPuffTex(), transparent: true, depthWrite: false, toneMapped: false }), P = []; mat.userData.fx = true;
  for (let i = 0; i < N; i++) { const sp = new THREE.Sprite(mat.clone()); sp.material.userData.fx = true; sp.visible = false; g.add(sp); P.push({ sp, t: -1 }); } let next = 0, em = 0;
  addFx(g, dur + 0.8, (f, k, dt) => { dt = dt || 0;
    if (f.t < dur) { em += dt * 70; while (em >= 1) { em -= 1; const q = P[next++ % N], m = mouth(), sprd = (Math.random() - 0.5) * 0.34, sp = 15 + Math.random() * 7, cs = Math.cos(sprd), sn = Math.sin(sprd); q.t = 0; q.T = LEN / sp; q.x = m[0]; q.y = m[1]; q.z = m[2]; q.y0 = m[1]; q.vx = (a.nx * cs + a.nz * sn) * sp; q.vz = (a.nz * cs - a.nx * sn) * sp; q.s = 0.5 + Math.random() * 0.5; } }
    for (const q of P) { if (q.t < 0) continue; q.t += dt; const kk = q.t / q.T; if (kk >= 1.25) { q.t = -1; q.sp.visible = false; continue; } const kf = Math.min(1, kk);
      q.x += q.vx * dt * (kk < 1 ? 1 : 0.15); q.z += q.vz * dt * (kk < 1 ? 1 : 0.15); q.y = q.y0 + (0.45 - q.y0) * kf * kf; const sc = q.s * (0.7 + 2.6 * kf) * (kk > 1 ? 1 + (kk - 1) * 3 : 1);
      q.sp.visible = true; q.sp.position.set(q.x, q.y, q.z); q.sp.scale.set(sc, sc, 1); q.sp.material.opacity = kk < 1 ? 0.95 : Math.max(0, 1 - (kk - 1) / 0.25) * 0.9; } }); }
// 一道墨刃
function sySlashFx(x, z, ang, len, col) { const m = new THREE.Mesh(RG_PLANE, rsMat(rsTex().streak, 0.95, col === undefined ? SY.ink : col, false)); m.rotation.set(-Math.PI / 2, 0, ang); m.position.set(x, 1.0, z);
  addFx(m, 0.26, (f, k) => { m.scale.set(0.5 * (1 - k * 0.6), len * (0.4 + 0.6 * Math.min(1, k * 3)), 1); m.material.opacity = 0.95 * (1 - k); }); }

// ---------- 陣眼 ----------
// 誰可以當陣眼：敵人、我方英雄、召喚物（含霍征）、防禦塔。萬界之心不行
const syCanAnchor = u => !!u && u.alive && !u.untarget && u.kind !== 'core' && !u.abClone && (u.team === 'enemy' || u.kind === 'hero' || u.kind === 'summon' || u.kind === 'tower');
function syAnchor(h, x, z) { let best = null, bd = SY.snap * SY.snap; for (const u of units) { if (!syCanAnchor(u)) continue; const d = dist2(u.x, u.z, x, z) - (u === h ? -4 : 0); if (d < bd) { bd = d; best = u; } } return best; }
const _tryCast18 = tryCast;
tryCast = function (h, slot, x, z) { const sid = slotSkill(h, slot);
  if (!sid || !SY_KIND[sid] || !h.alive) return _tryCast18(h, slot, x, z);
  const a = h.syPick && syCanAnchor(h.syPick) ? h.syPick : syAnchor(h, x, z); h.syPick = null;
  if (!a) return TR('這附近沒有可以當陣眼的單位（敵人、隊友、霍征或防禦塔）');
  h.syA = a; return _tryCast18(h, slot, a.x, a.z); };

// ---------- 陣 ----------
const SY_F = [];
function syForm(hp, L, kind, slot, free) {   // free：不算在名額裡（覺醒「龍脈」掛在龍身上的那一個）
  const h = RAW(hp), a = h.syA && syCanAnchor(h.syA) ? h.syA : syAnchor(h, h.x, h.z); h.syA = null; if (!a) return;
  if (!free) { for (const f of SY_F.slice()) if (f.h === h && f.kind === kind && !f.free) syEnd(f, 'swap');   // 同一種陣不能重複：舊的收掉
    const mine = SY_F.filter(f => f.h === h && !f.free); while (mine.length >= syMax(h)) syEnd(mine.shift(), 'swap'); }   // 超過上限：最舊的收掉
  const look = SY_LOOK[kind], enemy = a.team === 'enemy', aw = rgAw(h, slot === 0 ? 'sy_trap' : slot === 1 ? 'sy_slash' : 'sy_chaos');
  const f = { h, src: hp, L, kind, slot, a, enemy, aw, free: !!free, x: a.x, z: a.z, t: 0, dur: SY.dur(L), acc: 0, t2: 0, t3: 0, g: new THREE.Group() };
  const ring = new THREE.Mesh(RG_PLANE, rsMat(syRingTex(look.ring), 0)), ch = new THREE.Sprite(new THREE.SpriteMaterial({ map: syCharTex(SY_CHAR[kind], look.ch, look.glow), transparent: true, depthWrite: false, toneMapped: false })); ch.material.userData.fx = true;
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.15; ring.scale.set(SY.R * 2.25, SY.R * 2.25, 1); ch.scale.set(2.4, 2.4, 1); f.ring = ring; f.ch = ch; f.g.add(ring, ch); f.g.position.set(a.x, 0, a.z); scene.add(f.g); SY_F.push(f);
  if (!enemy) { if (a.kind === 'tower') ft(a.x, a.height + 0.5, a.z, TR('陣眼：攻速提升'), '#dfe6ee', 14); else { a.shield = Math.max(a.shield || 0, SV(hp, SY.shield(L))); f.sh = true; fxRing(a.x, a.z, 1.8, SY.silver, 0.5); } }   // 陣眼是自己人：給一層護盾；是塔：攻速
  if (f.aw && kind === 'trap' && enemy) { f.pin = a.speed; a.speed = 0; }   // 覺醒「畫地為牢」：陣眼那隻敵人動彈不得（首領只有一半時間）
  syBlot(a.x, a.z, SY.R * 0.5, 0.5, look.ring); syInk(a.x, 1.2, a.z, 12, 6, 0.2, 0.6, look.ring); sfx('y_ink');
  return f;
}
function syUnpin(f) { if (f.pin !== undefined) { if (f.a.alive) f.a.speed = f.pin; f.pin = undefined; } }
// why：'time' 時間到、'dead' 陣眼死了、'swap' 被新的陣擠掉、'quiet' 清場
function syEnd(f, why) { const i = SY_F.indexOf(f); if (i < 0) return; SY_F.splice(i, 1); scene.remove(f.g); disposeObj(f.g); syUnpin(f); if (why === 'quiet') return;
  const h = f.h, sigOn = h.flags && h.flags.suyan, look = SY_LOOK[f.kind];
  if ((why === 'dead' && f.enemy) || sigOn) {   // 潰陣：原地爆開一次（春秋筆：任何陣消失都會爆）
    for (const e of enemiesInRadius(f.x, f.z, SY.R)) damage(f.src, e, SY.burst(f.L), true);
    syBlot(f.x, f.z, SY.R, 0.7, look.ring); syInk(f.x, 1, f.z, 22, 9, 0.24, 0.7, look.ring); fxRing(f.x, f.z, SY.R, look.fx, 0.5); sfx('y_burst'); if (h.isPlayer) G.shake = Math.max(G.shake, 0.3); if (sndIn(f.x, f.z, 0)) ft(f.x, 2.6, f.z, TR('潰陣'), '#e8e4d8', 18); }
  else if (why === 'dead') { if (h.cds[f.slot] > 0) h.cds[f.slot] *= 0.5; if (h.isPlayer) msg(TR('陣眼倒下了，陣跟著散去（冷卻退還一半）'), 'sm'); }   // 陣眼是自己人：退還一半冷卻
  else syInk(f.x, 0.6, f.z, 8, 4, 0.16, 0.5, look.ring); }
// 混亂：轉頭打身邊的同伴
const SY_CF = [];
// 混亂：被混亂的怪不再往前走，改去追打別的怪——先找附近「沒被混亂」的，一個都沒有才和其他被混亂的互打。
// 清醒的怪被牠打了會反過來優先打牠（首領不理會），所以不會出現「混亂的怪追著別的怪一直跑、對方卻不還手」的畫面。牠打同伴的傷害算在蘇硯頭上（打死了金幣照拿）。
function syConfuse(f, e) { if (e.syCf || !e.alive) return; e.syCf = { t: SY.cfT, scan: 0, tg: null, h: f.h, mul: f.aw ? 2 : 1 }; e.target = null; SY_CF.push(e); ft(e.x, e.height + 0.4, e.z, TR('混'), '#ff7a66', 17); syInk(e.x, e.height, e.z, 5, 3, 0.14, 0.4, SY.red); }
function syConfuseTick(dt) { for (let i = SY_CF.length - 1; i >= 0; i--) { const e = SY_CF[i], c = e.syCf; if (!c || !e.alive) { if (e) e.syCf = null; SY_CF.splice(i, 1); continue; }
    c.t -= dt; if (c.t <= 0) { e.syCf = null; e.target = null; SY_CF.splice(i, 1); } } }
function syCfPick(e) { let o = null, bd = 9 * 9, o2 = null, bd2 = 9 * 9;
  for (const q of units) { if (q === e || !q.alive || q.team !== 'enemy' || q.untarget || q.neutral) continue; const d = dist2(q.x, q.z, e.x, e.z); if (q.syCf) { if (d < bd2) { bd2 = d; o2 = q; } } else if (d < bd) { bd = d; o = q; } }
  return o || o2; }
function syCfAct(e, dt) { const c = e.syCf; c.scan -= dt;
  if (c.scan <= 0 || !c.tg || !c.tg.alive) { c.scan = 0.4; c.tg = syCfPick(e); }
  const o = c.tg; if (!o) { e.moving = false; return; }
  if (!o.syCf && !o.boss) o.syRet = e;   // 被打的那一隻記下「是誰在打我」，下一格開始反擊
  const d = dist(e, o) - e.radius - o.radius, rng = Math.max(1, e.atkRange || 1);
  if (d > rng) { moveTo(e, o.x, o.z, dt, 0); return; }
  e.moving = false; e.faceT = Math.atan2(o.x - e.x, o.z - e.z); if (e.atkCd > 0) return;
  e.atkCd = getAtkInt(e); e.swingT = 0.3; damage(c.h, o, e.dmg * c.mul, false); if (FX.length < 200) { fxSlash(o.x, o.z, e.faceT, SY.red, 1.4); syInk(o.x, 1, o.z, 3, 3, 0.13, 0.35, SY.red); } }
const _creepUpdate18 = creepUpdate;
creepUpdate = function (u, dt) {
  if (u.team === 'enemy' && !u.neutral && u.stunT <= 0) {
    if (u.syCf) return syCfAct(u, dt);
    const r = u.syRet; if (r) { if (r.alive && r.syCf && !u.boss && dist2(r.x, r.z, u.x, u.z) < 11 * 11) { u.target = r; attackStep(u, dt); return; } u.syRet = null; if (u.target === r) u.target = null; } }
  return _creepUpdate18(u, dt); };
function syFormTick(dt) {
  for (let i = SY_F.length - 1; i >= 0; i--) { const f = SY_F[i], h = f.h, a = f.a, L = f.L, look = SY_LOOK[f.kind]; f.t += dt;
    if (!a.alive) { syEnd(f, 'dead'); continue; } if (f.t >= f.dur) { syEnd(f, 'time'); continue; }
    f.x = a.x; f.z = a.z; f.g.position.set(a.x, 0, a.z); const fade = Math.min(1, f.t / 0.3, (f.dur - f.t) / 0.5); f.ring.material.opacity = 0.92 * fade; f.ring.rotation.z += dt * (f.kind === 'chaos' ? -0.9 : 0.35);
    f.ch.position.y = (a.height || 2.5) + 1.5 + 0.15 * Math.sin(f.t * 3); f.ch.material.opacity = fade; f.ch.material.rotation = f.kind === 'chaos' ? 0.25 * Math.sin(f.t * 5) : 0;
    if (f.pin !== undefined && a.boss && f.t > f.dur / 2) syUnpin(f);
    f.acc += dt; if (f.acc < 0.25) continue; f.acc -= 0.25; const es = enemiesInRadius(f.x, f.z, SY.R);
    if (!f.enemy && a.kind === 'tower') addBuff(a, { id: 'sytower', dur: 0.5, ias: SY.towerIas });
    if (f.kind === 'trap') { for (const e of es) addBuff(e, { id: 'sytrap', dur: 0.5, ms: -Math.min(0.9, SY.slow * (e === a ? 2 : 1) * (e.boss ? 0.5 : 1)) });
      f.t2 += 0.25; if (f.t2 >= (f.aw ? SY.rootGapAw : SY.rootGap)) { f.t2 = 0; sfx('y_seal');   // 每隔幾秒定住一下
        for (const e of es) { stun(e, SY.rootT * (e === a ? 2 : 1)); damage(f.src, e, SY.root(L), true); if (FX.length < 200) { syInk(e.x, 0.4, e.z, 4, 2.5, 0.14, 0.4); for (let k = 0; k < 3; k++) sySlashFx(e.x + Math.sin(k * 2.094) * 0.7, e.z + Math.cos(k * 2.094) * 0.7, k * 2.094, 2.4); } } syBlot(f.x, f.z, SY.R * 0.8, 0.45, look.ring, 0.5); } }
    else if (f.kind === 'slash') { f.t2 += 0.25; const g = h.syG; if (g && g.alive && dist2(g.x, g.z, f.x, f.z) < SY.R * SY.R) addBuff(g, f.aw ? { id: 'syslashg', dur: 0.6, ias: SY.guardIas, splash: 2.6 } : { id: 'syslashg', dur: 0.6, ias: SY.guardIas });   // 霍征站在陣裡：攻速提高（覺醒：每一下濺出墨刃）
      if (f.t2 >= 0.5) { f.t2 = 0; const k = f.aw ? 1 + SY.slashAw * Math.min(SY.slashAwMax, es.length) : 1; if (es.length) sfx('y_cut');
        for (const e of es) { damage(f.src, e, SY.slash(L) * 0.5 * k * (e === a ? 2 : 1), true); if (FX.length < 200) sySlashFx(e.x + rand(-0.4, 0.4), e.z + rand(-0.4, 0.4), Math.random() * 6.283, 3 + Math.random() * 1.5, Math.random() < 0.3 ? SY.silver : SY.ink); } } }
    else { for (const e of es) addBuff(e, { id: 'sychaos', dur: 0.5, dmgMul: e === a ? SY.weak * SY.weak : SY.weak, taken: e === a ? SY.taken * SY.taken : SY.taken });
      f.t2 += 0.25; if (f.t2 >= SY.cfGap) { f.t2 = 0; const p = f.aw ? SY.cfAw : SY.cfL(f.L); for (const e of es) if (!e.boss && !e.elite && !e.syCf && Math.random() < p) syConfuse(f, e); } }
  }
}

// ---------- 護衛：霍征 ----------
function syGuardModel() {
  const c = makeChar({ base: 'Knight_M', skin: 'huozheng', recolor: { sat: 0.3, lit: 0.42 }, show: [], shadow: true, anims: { idle: 'Idle_Combat', atk: ['1H_Melee_Attack_Chop', '1H_Melee_Attack_Slice_Diagonal', '1H_Melee_Attack_Stab'], cast: 'Taunt' }, atkSpeed: 1.6 }), b = c.bones;
  const iron = M(0x101216, 0, { metalness: 0.75, roughness: 0.35 }), gold = M(0xa87a14, 0x281800, { metalness: 0.85, roughness: 0.28 }), red = M(0x7a0808, 0x1c0202, { roughness: 0.7 }), redD = M(0x4a0505, 0, { roughness: 0.8 }), steel = M(0xb8c2cc, 0x101418, { metalness: 0.85, roughness: 0.22 }), lac = M(0x08080a, 0, { roughness: 0.3 }), jade = M(0x2a8a68, 0x062018, { roughness: 0.3 });
  red.side = redD.side = iron.side = THREE.DoubleSide;
  // ----- 頭盔：圓頂、金邊帽簷、護頰、護頸；額前一隻展翅的金飾，盔頂一把往後飄的長紅纓 -----
  if (b.head) { const rim = mk(GEO.torus, gold, 0, 0.74, -0.03, 0.58, 0.6, 0.8); rim.rotation.x = Math.PI / 2; b.head.add(mk(GEO.sph, iron, 0, 0.78, -0.03, 0.58, 0.46, 0.6), rim);
    const ridge = mk(GEO.torus, gold, 0, 0.8, -0.03, 0.56, 0.44, 0.5); ridge.rotation.y = Math.PI / 2; b.head.add(ridge);   // 從前額到後腦的一道金脊
    const nape = mk(new THREE.CylinderGeometry(0.62, 0.78, 0.46, 16, 1, true, Math.PI * 0.55, Math.PI * 0.9), iron, 0, 0.48, -0.03, 1, 1, 1); b.head.add(nape); const napeRim = mk(new THREE.TorusGeometry(0.78, 0.03, 6, 20, Math.PI * 0.9), gold, 0, 0.26, -0.03, 1, 1, 1); napeRim.rotation.set(Math.PI / 2, 0, Math.PI * 1.05); b.head.add(napeRim);
    for (const sd of [-1, 1]) { const ck = mk(GEO.box, iron, sd * 0.52, 0.5, 0.16, 0.05, 0.4, 0.26); ck.rotation.z = sd * 0.12; b.head.add(ck, mk(GEO.box, gold, sd * 0.54, 0.33, 0.16, 0.055, 0.05, 0.28));
      const wing = mk(GEO.cone6, gold, sd * 0.2, 0.98, 0.5, 0.07, 0.36, 0.025); wing.rotation.z = -sd * 0.9; b.head.add(wing); const wing2 = mk(GEO.cone6, gold, sd * 0.12, 1.0, 0.5, 0.05, 0.26, 0.02); wing2.rotation.z = -sd * 0.45; b.head.add(wing2); }
    b.head.add(mk(GEO.octa, M(0xd01818, 0x700808, { roughness: 0.2 }), 0, 0.9, 0.56, 0.06, 0.08, 0.03), mk(GEO.sphLow, gold, 0, 0.9, 0.53, 0.09, 0.11, 0.03));
    b.head.add(mk(GEO.cyl8, gold, 0, 1.28, -0.03, 0.06, 0.2, 0.06), mk(GEO.sphLow, gold, 0, 1.4, -0.03, 0.09, 0.09, 0.09));
    for (let i = 0; i < 7; i++) { const sx = (i - 3) * 0.045, drop = 0.9 + (i % 3) * 0.18; hairTube(b, i & 1 ? red : redD, t => [sx * (1 + 2.2 * t), 1.42 + 0.3 * Math.sin(t * Math.PI) - drop * t * t, -0.03 - 1.05 * t - 0.1 * Math.sin(t * 3 + i)], 0.06, 0.02, 10); } }   // 長紅纓：往後拋出一道弧
  // ----- 肩：兩層甲片，上面一顆獸首 -----
  for (const s of ['l', 'r']) { const arm = b['upperarm' + s]; if (!arm) continue; arm.add(mk(GEO.sph, iron, 0, 0.02, 0, 0.32, 0.12, 0.32), mk(GEO.sph, iron, 0, 0.1, 0, 0.26, 0.12, 0.26), mk(GEO.torus, gold, 0, 0.0, 0, 0.31, 0.31, 0.5), mk(GEO.torus, gold, 0, 0.09, 0, 0.25, 0.25, 0.5));
    arm.add(mk(GEO.sphLow, gold, 0, 0.2, 0, 0.13, 0.11, 0.13), mk(GEO.cone6, gold, 0.08, 0.3, 0, 0.035, 0.1, 0.035), mk(GEO.cone6, gold, -0.08, 0.3, 0, 0.035, 0.1, 0.035)); }
  for (const s of ['l', 'r']) { const fa = b['lowerarm' + s]; if (fa) fa.add(mk(GEO.cyl8, iron, 0, 0.12, 0, 0.13, 0.26, 0.13), mk(GEO.torus, gold, 0, 0.02, 0, 0.13, 0.13, 0.6), mk(GEO.torus, gold, 0, 0.24, 0, 0.13, 0.13, 0.6)); }
  // ----- 胸：金色護心鏡、領口一圈金；背後四面靠旗、一件紅披風 -----
  if (b.chest) { const mir = mk(GEO.cyl, gold, 0, 0.2, 0.36, 0.2, 0.04, 0.2); mir.rotation.x = Math.PI / 2; b.chest.add(mir, mk(GEO.sphLow, M(0xe8d090, 0x403010, { metalness: 0.9, roughness: 0.15 }), 0, 0.2, 0.37, 0.13, 0.13, 0.04));
    const col = mk(GEO.torus, gold, 0, 0.5, 0, 0.3, 0.3, 0.8); col.rotation.x = Math.PI / 2; b.chest.add(col);
    const tri = new THREE.Shape(); tri.moveTo(0, 0); tri.lineTo(0.62, -0.16); tri.lineTo(0, -0.62); tri.lineTo(0, 0); const flagGeo = new THREE.ShapeGeometry(tri);
    for (const [sd, lean, hgt] of [[-1, 0.62, 1.25], [1, 0.62, 1.25], [-1, 0.26, 1.5], [1, 0.26, 1.5]]) { const pv = new THREE.Group(); pv.position.set(sd * 0.16, 0.34, -0.36); pv.rotation.set(-0.3, 0, -sd * lean);
      pv.add(mk(GEO.cyl8, lac, 0, hgt / 2, 0, 0.022, hgt, 0.022), mk(GEO.cone6, gold, 0, hgt + 0.07, 0, 0.04, 0.14, 0.04)); const fl = new THREE.Mesh(flagGeo, red); fl.position.set(0, hgt - 0.02, 0); fl.scale.set(sd, 1, 1); fl.castShadow = true; const edge = new THREE.Mesh(flagGeo, gold); edge.position.set(0, hgt + 0.01, -0.006); edge.scale.set(sd * 1.1, 1.1, 1); pv.add(edge, fl); b.chest.add(pv); }
    }   // 披風另外畫（會動的那一套，見 looks2.js 的 LOOK_CAPE_GUARD）
  // ----- 腰：獸面腰帶、一圈垂下來的甲裙 -----
  const hips = b.hips || b.spine; if (hips) { rsWaist(hips, iron, gold, null, 1.06); hips.add(mk(GEO.sphLow, gold, 0, 0.3, 0.43, 0.09, 0.08, 0.05), mk(GEO.octa, jade, 0, 0.3, 0.48, 0.035, 0.045, 0.02));
    for (let i = 0; i < 9; i++) { const a = (i + 0.5) / 9 * 6.283, pv = new THREE.Group(); pv.rotation.y = a; const pl = mk(GEO.box, iron, 0, -0.16, 0.5, 0.26, 0.4, 0.04), ed = mk(GEO.box, gold, 0, -0.35, 0.505, 0.27, 0.04, 0.045); pl.rotation.x = ed.rotation.x = -0.22; pv.add(pl, ed, mk(GEO.sphLow, gold, 0, -0.1, 0.53, 0.03, 0.03, 0.02)); hips.add(pv); } }
  // ----- 漢式長劍：寬直的劍身、青銅雲紋劍格、劍首掛朱紅劍穗 -----
  if (b.handslotr) { const sw = new THREE.Group(); sw.position.set(0, 0.033, 0);
    sw.add(mk(GEO.cyl8, lac, 0, -0.13, 0, 0.034, 0.38, 0.034), mk(GEO.sphLow, gold, 0, -0.34, 0, 0.06, 0.05, 0.06), mk(GEO.box, gold, 0, 0.09, 0, 0.32, 0.07, 0.07), mk(GEO.sphLow, gold, -0.16, 0.09, 0, 0.055, 0.055, 0.055), mk(GEO.sphLow, gold, 0.16, 0.09, 0, 0.055, 0.055, 0.055), mk(GEO.octa, jade, 0, 0.09, 0.04, 0.035, 0.045, 0.02),
      mk(GEO.box, steel, 0, 0.86, 0, 0.12, 1.5, 0.022), mk(GEO.box, gold, 0, 0.6, 0, 0.024, 0.9, 0.03), mk(GEO.cone6, steel, 0, 1.7, 0, 0.06, 0.22, 0.011));
    { const tm = new THREE.Object3D(); tm.position.set(0, -0.43, 0); sw.add(tm); c.lkTassel = tm; }   // 朱紅劍穗掛在這裡（會自然垂下來，見 looks2.js 的 LOOK_RIB_GUARD）
    sw.add(mk(GEO.sphLow, jade, 0, -0.41, 0, 0.04, 0.04, 0.04)); b.handslotr.add(sw); }
  return c;
}
function syGearLv(h) { let g = 0; for (const it of h.inv) if (it && ITEMS[it.id] && ITEMS[it.id].tier) g += ITEMS[it.id].tier; return g; }
function syGuardStats(h, g) { const L = h.level, gear = syGearLv(h), k = g.maxHp ? g.hp / g.maxHp : 1; const n = (h.attr && h.attr.int) || 0; g.maxHp = SY.guardHp(L, gear, n); g.hp = g.maxHp * k; g.dmg = SY.guardDmg(L, gear, n); g.armor = SY.guardArmor(L, gear, n); g.hpReg = 2 + 0.3 * L; }
function syGuardSpawn(h, first) { const c = syGuardModel(), a = h.face + 2.2;
  const g = makeSummonUnit(h, { name: TR('霍征'), syGuard: true, mesh: c.root, char: c, anim: animChar, x: h.x + Math.sin(a) * 2, z: h.z + Math.cos(a) * 2, hp: 1, dmg: 1, armor: 0, atkInt: 1.1, atkRange: 1.9, speed: 6.4, radius: 0.7, height: 2.9, life: 1e9, scan: 12, leashR: 17, offX: 1.6, offZ: -1.6 });
  c.root.scale.setScalar(1.18); g.maxHp = 0; syGuardStats(h, g); g.hp = g.maxHp; h.syG = g; h.syGT = 0; fxPillar(g.x, g.z, SY.silver, 1, 8, 0.5); syInk(g.x, 1, g.z, 10, 5, 0.18, 0.5);
  if (!first && typeof VOICE !== 'undefined' && (h.isPlayer || sndIn(g.x, g.z, 0))) VOICE.play('huozheng', 'pick', 20, false);
  return g; }

// ---------- 技能 ----------
Object.assign(SK, {
  sy_trap: { name: TR('「困」字陣'), icon: '⛓️', max: 4, mana: [60, 65, 70, 75], cd: [12, 11, 10, 9], target: 'point', range: SY.range, aoe: SY.R, ai: 'aoe', anim: '1H_Melee_Attack_Chop',
    desc: L => TR`以一個單位為陣眼寫下「困」字，陣眼周圍 ${SY.R} 範圍持續 ${SY.dur(L)} 秒：敵人緩速 ${Math.round(SY.slow * 100)}%，每 ${SY.rootGap} 秒被定住 ${SY.rootT} 秒並受到 ${SY.root(L)} 傷害。<br>【陣眼】敵人、隊友、霍征、防禦塔都可以，陣跟著陣眼走。陣眼是敵人：牠自己受到的效果加倍，牠死掉時陣會潰散、爆開造成 ${SY.burst(L)} 傷害。陣眼是自己人：獲得 ${SY.shield(L)} 護盾；是防禦塔：攻速 +${Math.round(SY.towerIas * 100)}%。<br>同時最多維持 ${SY.max} 個陣，同一種不能重複。`,
    cast(h, L) { syForm(h, L, 'trap', 0); } },
  sy_slash: { name: TR('「伐」字陣'), icon: '🖌️', max: 4, mana: [65, 70, 75, 80], cd: [11, 10, 9, 8], target: 'point', range: SY.range, aoe: SY.R, ai: 'aoe', anim: '1H_Melee_Attack_Slice_Diagonal',
    desc: L => TR`以一個單位為陣眼寫下「伐」字，持續 ${SY.dur(L)} 秒：陣內的敵人每秒受到 ${SY.slash(L)} 墨刃傷害（陣眼是敵人：牠受到兩倍）。霍征站在陣內時攻擊速度 +${Math.round(SY.guardIas * 100)}%。`,
    cast(h, L) { syForm(h, L, 'slash', 1); } },
  sy_chaos: { name: TR('「混」字陣'), icon: '🌀', max: 4, mana: [70, 75, 80, 85], cd: [14, 13, 12, 11], target: 'point', range: SY.range, aoe: SY.R, ai: 'aoe', anim: '1H_Melee_Attack_Stab',
    desc: L => TR`以一個單位為陣眼寫下「混」字，持續 ${SY.dur(L)} 秒：陣內的敵人造成的傷害 -${Math.round((1 - SY.weak) * 100)}%、受到的傷害 +${Math.round((SY.taken - 1) * 100)}%（陣眼是敵人：牠加倍）。每 ${SY.cfGap} 秒，陣內的小怪各有 ${Math.round(SY.cfL(L) * 100)}% 機率混亂 ${SY.cfT} 秒，轉頭去追打別的敵人（首領與菁英不會混亂）。被打的敵人會優先反擊牠；附近沒有清醒的敵人時，混亂的敵人會互相攻擊。`,
    cast(h, L) { syForm(h, L, 'chaos', 2); } },
  sy_dragon: { name: TR('畫龍點睛'), icon: '🐉', max: 3, ult: true, mana: [150, 200, 250], cd: [100, 90, 80], target: 'none', aoe: 14, ai: 'self', anim: 'Spellcast_Raise',
    desc: L => TR`在霍征身上落下最後一筆，他化為墨龍 ${SY.drDur(L)} 秒：不會倒下、攻擊力 +${Math.round((SY.drMul - 1) * 100)}%、每一下都打一片，並且輪流使出咬擊、龍尾橫掃、吐墨、盤旋俯衝（每招 ${SY.dr(L)} 起跳，依霍征的攻擊力加成）。霍征倒下時施放，他會立刻回到場上。`,
    cast(h, L) { syDragon(h, L); } },
});
for (const k of ['sy_trap', 'sy_slash', 'sy_chaos', 'sy_dragon']) SK[k].sc = 'int';

// ---------- R 畫龍點睛 ----------
// 墨龍的身體不是「一顆球拖著一串球」：龍頭自己在空中游動（沒事就繞著霍征站的位置盤旋），身體沿著龍頭游過的軌跡排過去，所以會彎、會盤、會甩
const SY_DRN = 40, SY_DRSEG = 0.4, SY_WHN = 10;   // 身體幾節、每一節隔多遠、龍鬚幾節
const syDrR = k => 0.92 * (0.62 + 0.38 * Math.sin(Math.min(1, k / 0.22) * Math.PI / 2)) * (1 - 0.88 * Math.pow(k, 1.5));   // 身體的粗細：頸細、肩粗、往尾巴收尖
function syDragonBody() { const g = new THREE.Group(), fxm = m => { m.userData.fx = true; return m; };
  const ink = fxm(new THREE.MeshStandardMaterial({ color: 0x07080d, roughness: 0.28, metalness: 0.35, emissive: 0x04050a })), ridge = fxm(new THREE.MeshStandardMaterial({ color: 0x2c3040, roughness: 0.4, metalness: 0.3 })), mane = fxm(new THREE.MeshBasicMaterial({ color: 0x1b1d28, transparent: true, opacity: 0.86, depthWrite: false, side: THREE.DoubleSide })),
    bone = fxm(new THREE.MeshStandardMaterial({ color: 0xcfc8b0, roughness: 0.5 })), eye = fxm(new THREE.MeshBasicMaterial({ color: 0xff2a18 })), pearlM = fxm(new THREE.MeshBasicMaterial({ color: 0xff4a30 }));
  const segs = [], legs = [];
  for (let i = 0; i < SY_DRN; i++) { const k = i / (SY_DRN - 1), r = syDrR(k), sg = new THREE.Group(); sg.add(mk(GEO.sph, ink, 0, 0, 0, r, r * 0.9, r * 1.35));
    if (i > 1 && i < SY_DRN - 3) { const fin = mk(GEO.cone6, mane, 0, r * 1.02, -r * 0.2, r * 0.16, r * (0.9 + 0.35 * (i % 2)), r * 0.8); fin.rotation.x = -0.5; fin.castShadow = false; sg.add(fin); }   // 背鰭：一整排往後倒的鬃
    if (i % 3 === 1 && i < SY_DRN - 6) { const band = mk(GEO.torus, ridge, 0, 0, 0, r * 0.93, r * 0.84, r * 2.2); band.castShadow = false; sg.add(band); }   // 一圈一圈的鱗紋
    if (i === 8 || i === 22) for (const sd of [-1, 1]) {   // 四條腿：大腿貼著身體往外下方，小腿往後收，掌上四趾張開、後面一根距——飛的時候腿是往後收著的，不是垂直吊著
      const leg = new THREE.Group(); leg.position.set(sd * r * 0.62, -r * 0.35, 0); leg.rotation.z = sd * 0.55;
      const thigh = mk(GEO.sph, ink, 0, -r * 0.42, -r * 0.1, r * 0.3, r * 0.52, r * 0.36); thigh.rotation.x = 0.5; const knee = new THREE.Group(); knee.position.set(0, -r * 0.85, -r * 0.32);
      const shin = mk(GEO.sph, ink, 0, -r * 0.3, -r * 0.22, r * 0.18, r * 0.42, r * 0.2); shin.rotation.x = 0.75; const paw = new THREE.Group(); paw.position.set(0, -r * 0.62, -r * 0.48); paw.rotation.x = 0.9;
      paw.add(mk(GEO.sph, ink, 0, 0, 0, r * 0.2, r * 0.12, r * 0.22)); for (let c = 0; c < 4; c++) { const a = (c - 1.5) * 0.42, toe = new THREE.Group(); toe.rotation.y = a; const t1 = mk(GEO.cone6, ink, 0, -r * 0.02, r * 0.26, r * 0.07, r * 0.3, r * 0.07); t1.rotation.x = 1.75; const cl = mk(GEO.cone6, bone, 0, -r * 0.12, r * 0.46, r * 0.045, r * 0.24, r * 0.045); cl.rotation.x = 2.5; toe.add(t1, cl); paw.add(toe); }
      const spur = mk(GEO.cone6, bone, 0, 0.0, -r * 0.24, r * 0.04, r * 0.2, r * 0.04); spur.rotation.x = -1.9; paw.add(spur);
      for (let c = 0; c < 3; c++) { const tuft = mk(GEO.cone6, mane, 0, -r * (0.2 + c * 0.16), -r * 0.42, r * 0.1, r * 0.4, r * 0.03); tuft.rotation.x = -1.9; tuft.castShadow = false; leg.add(tuft); }   // 肘後的毛
      knee.add(shin, paw); leg.add(thigh, knee); sg.add(leg); legs.push({ leg, knee, paw, sd, ph: i }); }
    if (i === SY_DRN - 1) for (let c = -2; c <= 2; c++) { const tf = mk(GEO.cone6, mane, c * 0.16, 0, -0.55, 0.1, 1.1, 0.03); tf.rotation.set(Math.PI / 2, 0, -c * 0.3); tf.castShadow = false; sg.add(tf); }   // 尾巴末端的一把鬃：毛根（尖的那頭）接在尾巴上，往後散開
    g.add(sg); segs.push(sg); }
  // 龍頭：長吻、上下顎（下顎會開合）、鹿角、耳、眉骨、紅眼、頭後一圈鬃、下巴的鬚
  const hd = new THREE.Group(); hd.scale.setScalar(1.75); segs[0].add(hd); const jaw = new THREE.Group(); jaw.position.set(0, -0.2, 0.35);
  hd.add(mk(GEO.sph, ink, 0, 0.05, 0.25, 0.62, 0.52, 0.72), mk(GEO.sph, ink, 0, 0.0, 1.0, 0.42, 0.3, 0.75), mk(GEO.sph, ink, 0, 0.12, 1.62, 0.34, 0.2, 0.22), mk(GEO.sph, ridge, 0, 0.3, 0.75, 0.2, 0.1, 0.6));
  jaw.add(mk(GEO.sph, ink, 0, -0.08, 0.6, 0.36, 0.13, 0.72)); for (let i = 0; i < 4; i++) for (const sd of [-1, 1]) { jaw.add(mk(GEO.cone6, bone, sd * 0.22, 0.08, 0.45 + i * 0.22, 0.04, 0.16, 0.04)); const up = mk(GEO.cone6, bone, sd * 0.26, -0.22, 0.85 + i * 0.22, 0.045, 0.2, 0.045); up.rotation.x = Math.PI; hd.add(up); } hd.add(jaw);
  for (const sd of [-1, 1]) { const a1 = mk(GEO.cone6, bone, sd * 0.3, 0.75, -0.25, 0.085, 1.3, 0.085); a1.rotation.set(-0.75, 0, -sd * 0.3); const a2 = mk(GEO.cone6, bone, sd * 0.46, 0.92, -0.35, 0.055, 0.6, 0.055); a2.rotation.set(-0.2, 0, -sd * 0.9); const a3 = mk(GEO.cone6, bone, sd * 0.36, 1.12, -0.8, 0.045, 0.5, 0.045); a3.rotation.set(-1.5, 0, -sd * 0.5); hd.add(a1, a2, a3);   // 分叉的鹿角
    const ear = mk(GEO.cone6, ink, sd * 0.58, 0.32, -0.1, 0.12, 0.42, 0.05); ear.rotation.set(-0.5, 0, -sd * 1.1); hd.add(ear, mk(GEO.sph, ink, sd * 0.3, 0.36, 0.62, 0.17, 0.09, 0.26), mk(GEO.sphLow, eye, sd * 0.33, 0.24, 0.72, 0.1, 0.075, 0.1), mk(GEO.sphLow, ink, sd * 0.16, 0.24, 1.78, 0.06, 0.05, 0.06));
    if (typeof glowMat === 'function') { const gl = new THREE.Sprite(glowMat(0xff3a20, 0.95)); gl.scale.setScalar(0.75); gl.position.set(sd * 0.36, 0.26, 0.78); hd.add(gl); } }
  for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.42, mn = mk(GEO.cone6, mane, Math.sin(a) * 0.58, 0.1 + Math.cos(a) * 0.5, -0.45, 0.13, 1.25 - 0.08 * Math.abs(i - 4), 0.04); mn.rotation.set(-1.2 - 0.25 * Math.cos(a), 0, -a * 0.6); mn.castShadow = false; hd.add(mn); }
  const beard = mk(GEO.cone6, mane, 0, -0.5, 0.35, 0.1, 0.8, 0.04); beard.rotation.x = Math.PI + 0.5; beard.castShadow = false; jaw.add(beard);
  // 龍鬚：兩條會飄的長鬚；龍珠：浮在嘴前的一顆紅珠
  const wh = [0, 1].map(() => { const m = rsStrip(SY_WHN, rsMat(null, 0.9, 0x20222c, false)); g.add(m); return { m, p: [] }; });
  const pearl = new THREE.Group(); pearl.add(mk(GEO.sph, pearlM, 0, 0, 0, 0.26)); for (let i = 0; i < 3; i++) { const fl = mk(GEO.cone6, pearlM, 0, 0, 0, 0.09, 0.5, 0.03); fl.rotation.set(0.6, i * 2.094, 0.5); fl.position.set(Math.sin(i * 2.094) * 0.22, 0.2, Math.cos(i * 2.094) * 0.22); pearl.add(fl); }   // 珠上三道火焰
  if (typeof glowMat === 'function') { const gl = new THREE.Sprite(glowMat(0xff5030, 0.9)); gl.scale.setScalar(1.7); pearl.add(gl); } g.add(pearl);
  return { g, segs, legs, hd, jaw, wh, pearl }; }
function syDragon(hp, L) { const h = RAW(hp); let g = h.syG; if (!G.heroes.includes(h)) return; if (!g || !g.alive) g = syGuardSpawn(h, true);
  if (g.syDr) syDragonEnd(g, true);
  const aw = rgAw(h, 'sy_dragon'), dur = SY.drDur(L) + (aw ? SY.drAw : 0), d = syDragonBody();
  g.syDr = { t: 0, dur, L, src: hp, h, aw, body: d, at: 1.2, n: 0, r0: g.radius, s0: g.speed, h0: g.height, ang: g.face, hx: g.x, hy: 0.5, hz: g.z, fx: Math.sin(g.face), fy: 0, fz: Math.cos(g.face), T: [[g.x, 0.5, g.z]], P: [], act: null, grow: 0 }; scene.add(d.g);
  g.invuln = true; g.radius = 1.2; g.speed = g.syDr.s0 * 1.25; g.height = 3.8; g.atkRange = 2.8; if (g.char) g.char.model.visible = false; g.hp = g.maxHp;
  addBuff(g, { id: 'sydragon', dur: dur + 0.2, dmgMul: SY.drMul, splash: 3, ias: 0.2 });
  if (aw) { const last = h.syLast || 'slash', slot = last === 'trap' ? 0 : last === 'slash' ? 1 : 2, sa = h.syA; h.syA = g; const f = syForm(hp, Math.max(1, slotLv(h, slot)), last, slot, true); h.syA = sa; if (f) f.dur = dur; }   // 覺醒「龍脈」：龍身上帶著你最後放的那種陣，不佔名額
  fxPillar(g.x, g.z, 0x30323c, 2.4, 16, 0.7); syBlot(g.x, g.z, 5, 0.9); syInk(g.x, 1.5, g.z, 30, 10, 0.26, 0.9); fxRing(g.x, g.z, 6, SY.red, 0.6); sfx('y_roar'); if (h.isPlayer) G.shake = Math.max(G.shake, 0.5);
  ft(g.x, 4.6, g.z, TR('點睛！'), '#ff6a50', 22);
}
function syDragonEnd(g, quiet) { const d = g.syDr; if (!d) return; g.syDr = null; scene.remove(d.body.g); disposeObj(d.body.g); g.radius = d.r0; g.speed = d.s0; g.height = d.h0; g.atkRange = 1.9; g.invuln = false; if (g.char) g.char.model.visible = true;
  const b = g.buffs.find(q => q.id === 'sydragon'); if (b) b.t = b.dur; if (!quiet && g.alive) { syInk(d.hx, d.hy, d.hz, 30, 9, 0.26, 0.9); syBlot(g.x, g.z, 4, 0.8); fxPillar(g.x, g.z, SY.silver, 1.2, 8, 0.5); } }
// 墨龍的四招：咬、掃尾、吐墨、俯衝。傷害在出招的那一刻算；d.act 是配合的動作（頭往前撲、整條身體甩一圈、抬頭噴墨、盤旋砸下去）
function syDragonMove(g, d) { const h = d.h, L = d.L, base = SY.dr(L) + getDmg(g) * 0.8, t = (g.target && isFoe(g.target) ? g.target : null) || nearestEnemy(g.x, g.z, 12); if (!t) return false;
  const ang = Math.atan2(t.x - g.x, t.z - g.z), a = { nx: Math.sin(ang), nz: Math.cos(ang) }, kind = d.n++ % 4; g.faceT = ang;
  if (kind === 0) { d.act = { k: 'bite', t: 0, T: 0.5, a, x: t.x, z: t.z }; rgLater(0.22, () => { if (!g.alive || !g.syDr) return; for (const e of coneEnemies(g, a, 6.5, 0.7)) { damage(d.src, e, base * 1.5, false); syInk(e.x, 1.2, e.z, 4, 4, 0.16, 0.4); } fxSlash(g.x + a.nx * 3, g.z + a.nz * 3, ang, SY.red, 3.4); sySlashFx(g.x + a.nx * 3.2, g.z + a.nz * 3.2, ang + 1.57, 5.5); sfx('y_cut'); }); ft(g.x, 4.6, g.z, TR('咬擊'), '#e8e4d8', 15); }
  else if (kind === 1) { d.act = { k: 'tail', t: 0, T: 0.6, a }; rgLater(0.3, () => { if (!g.alive || !g.syDr) return; for (const e of enemiesInRadius(g.x, g.z, 7)) { damage(d.src, e, base, false); const l = Math.hypot(e.x - g.x, e.z - g.z) || 1; rgShove(null, e, e.x + (e.x - g.x) / l * 3.5, e.z + (e.z - g.z) / l * 3.5, 0.25, 0.6); } syBlot(g.x, g.z, 7, 0.45, SY.ink, 0.5); fxRing(g.x, g.z, 7, 0x8890a0, 0.4); sfx('y_burst'); }); ft(g.x, 4.6, g.z, TR('龍尾橫掃'), '#e8e4d8', 15); }
  else if (kind === 2) { const LEN = 12, W = 2, hit = new Set(); d.act = { k: 'breath', t: 0, T: 0.9, a }; sfx('y_roar'); ft(g.x, 4.6, g.z, TR('吐墨'), '#e8e4d8', 15);   // 吐墨：直線傷害，地上留一道墨 3 秒，踩到的敵人緩速
    rgLater(0.3, () => { if (!g.alive || !g.syDr) return; const sx = g.x, sz = g.z, rot = Math.atan2(-a.nx, -a.nz); let acc = 0.3; const m = new THREE.Mesh(RG_PLANE, rsMat(syBrushTex(), 0.95)); m.rotation.set(-Math.PI / 2, 0, rot + Math.PI);   // 貼圖的起筆那一頭朝龍、散開的筆尾朝外
      syBreathFx(() => { const q = g.syDr; return q ? [q.hx + q.fx * 2.6, q.hy - 0.3, q.hz + q.fz * 2.6] : [sx, 2, sz]; }, a, LEN, 0.55);
      rgLater(0.5, () => { const ex = sx + a.nx * LEN, ez = sz + a.nz * LEN; syBlot(ex, ez, 3.2, 0.9); syInk(ex, 0.6, ez, 16, 8, 0.24, 0.7); fxRing(ex, ez, 3.2, 0x8890a0, 0.4); });   // 盡頭濺開
      addFx(m, 3, (f, k, dt) => { const gl = Math.max(0.02, Math.min(1, f.t / 0.4)), len = LEN * gl; m.scale.set(W * 3.2, len * 1.25, 1); m.position.set(sx + a.nx * len / 2, 0.16, sz + a.nz * len / 2); m.material.opacity = 0.95 * Math.min(1, (3 - f.t) / 0.7);   // 墨跡跟著噴出去的墨一路刷過去 acc += dt || 0; if (acc < 0.3) return; acc = 0;
        for (const e of enemiesInRadius(sx + a.nx * LEN / 2, sz + a.nz * LEN / 2, LEN / 2 + 1)) { const dx = e.x - sx, dz = e.z - sz, al = dx * a.nx + dz * a.nz; if (al < -0.5 || al > LEN + 0.5 || Math.abs(dx * a.nz - dz * a.nx) > W + e.radius) continue; if (!hit.has(e)) { hit.add(e); damage(d.src, e, base * 1.2, true); } addBuff(e, { id: 'syinkpool', dur: 0.5, ms: -0.4 }); } }); }); }
  else { let best = t, bs = 0; for (const e of enemiesInRadius(g.x, g.z, 13)) { let sc = e.boss ? 3 : 0; for (const o of enemiesInRadius(e.x, e.z, 4.8)) sc += o.boss ? 2 : 1; if (sc > bs) { bs = sc; best = e; } }   // 盤旋俯衝：朝怪最多的地方撞下去
    d.act = { k: 'dive', t: 0, T: 1.0, x0: d.hx, z0: d.hz, x1: best.x, z1: best.z, base }; ft(g.x, 4.6, g.z, TR('盤旋俯衝'), '#e8e4d8', 15); sfx('y_roar'); }
  return true; }
const _syV = new THREE.Vector3();
function syDragonTick(h, g, dt) { const d = g.syDr, B = d.body; d.t += dt; if (d.t >= d.dur || !g.alive) { syDragonEnd(g); return; }
  g.invuln = true; if (g.char) g.char.model.visible = false; d.grow = Math.min(1, d.grow + dt * 1.6);
  // ---- 龍頭要去哪 ----
  let tx, ty, tz, rate = 5, jawOpen = 0.12 + 0.08 * Math.sin(d.t * 3); const A = d.act; if (A) { A.t += dt; if (A.t >= A.T) d.act = null; }
  if (A && A.k === 'dive') { const k = Math.min(1, A.t / A.T), kk = k * k * (3 - 2 * k), sw = Math.sin(k * Math.PI), q = k * Math.PI * 3; tx = A.x0 + (A.x1 - A.x0) * kk + Math.cos(q) * 3.2 * sw; tz = A.z0 + (A.z1 - A.z0) * kk + Math.sin(q) * 3.2 * sw; ty = k < 0.8 ? 2.4 + 7 * Math.sin(k / 0.8 * Math.PI) : 2.4 - 1.6 * (k - 0.8) / 0.2; rate = 14; jawOpen = 0.5;
    g.x = A.x0 + (A.x1 - A.x0) * kk; g.z = A.z0 + (A.z1 - A.z0) * kk; g.stunT = Math.max(g.stunT, 0.1);
    if (k >= 1) { for (const e of enemiesInRadius(g.x, g.z, 5)) { damage(d.src, e, A.base * 2, false); stun(e, 0.6); } syBlot(g.x, g.z, 5, 0.8); syInk(g.x, 0.8, g.z, 28, 10, 0.26, 0.8); fxRing(g.x, g.z, 5, SY.red, 0.5); fxPillar(g.x, g.z, 0x30323c, 2.2, 11, 0.4); sfx('y_burst'); if (h.isPlayer) G.shake = Math.max(G.shake, 0.5); d.act = null; } }
  else if (A && A.k === 'bite') { const k = A.t / A.T, lun = Math.sin(Math.min(1, k * 1.6) * Math.PI); tx = g.x + A.a.nx * (1 + 4.2 * lun); tz = g.z + A.a.nz * (1 + 4.2 * lun); ty = 1.7; rate = 16; jawOpen = k < 0.4 ? 0.75 : 0.02; }
  else if (A && A.k === 'breath') { tx = g.x + A.a.nx * 1.2; tz = g.z + A.a.nz * 1.2; ty = 3.6; rate = 9; jawOpen = A.t > 0.25 ? 0.7 : 0.2; g.stunT = Math.max(g.stunT, 0.1); }
  else { const moving = g.moving, w = (A && A.k === 'tail' ? 11 : moving ? 0 : 2.3); d.ang += dt * w;   // 平常：繞著霍征站的位置盤旋；掃尾：整條身體快速甩一圈
    if (moving) { const side = Math.sin(d.t * 5) * 1.1, fx = Math.sin(g.face), fz = Math.cos(g.face); tx = g.x + fx * 1.4 + fz * side; tz = g.z + fz * 1.4 - fx * side; d.ang = Math.atan2(tx - g.x, tz - g.z); }
    else { const r = A && A.k === 'tail' ? 3.4 : 2.7; tx = g.x + Math.sin(d.ang) * r; tz = g.z + Math.cos(d.ang) * r; }
    ty = 2.3 + 0.8 * Math.sin(d.t * 2.6); if (A && A.k === 'tail') rate = 14; }
  const px = d.hx, py = d.hy, pz = d.hz, kq = Math.min(1, dt * rate); d.hx += (tx - d.hx) * kq; d.hy += (ty - d.hy) * kq; d.hz += (tz - d.hz) * kq;
  const mvx = d.hx - px, mvy = d.hy - py, mvz = d.hz - pz, ml = Math.hypot(mvx, mvy, mvz); if (ml > 0.004) { const kf = Math.min(1, dt * 12); d.fx += (mvx / ml - d.fx) * kf; d.fy += (mvy / ml - d.fy) * kf; d.fz += (mvz / ml - d.fz) * kf; }
  if (A && (A.k === 'bite' || A.k === 'breath')) { const kf = Math.min(1, dt * 10); d.fx += (A.a.nx - d.fx) * kf; d.fz += (A.a.nz - d.fz) * kf; d.fy += ((A.k === 'breath' ? -0.35 : 0) - d.fy) * kf; }   // 咬、吐墨：頭對著目標
  // ---- 身體：沿著龍頭游過的軌跡排過去 ----
  const T = d.T; if (Math.hypot(d.hx - T[0][0], d.hy - T[0][1], d.hz - T[0][2]) > 0.08) { T.unshift([d.hx, d.hy, d.hz]); if (T.length > 420) T.length = 420; }
  let ti = 0, acc = 0, cx = d.hx, cy = d.hy, cz = d.hz; const P = d.P;
  for (let i = 0; i < SY_DRN; i++) { const want = i * SY_DRSEG * d.grow; let done = false;
    while (ti < T.length) { const q = T[ti], l = Math.hypot(q[0] - cx, q[1] - cy, q[2] - cz); if (acc + l >= want) { const k = l > 0 ? (want - acc) / l : 0; P[i] = [cx + (q[0] - cx) * k, cy + (q[1] - cy) * k, cz + (q[2] - cz) * k]; done = true; break; } acc += l; cx = q[0]; cy = q[1]; cz = q[2]; ti++; }
    if (!done) P[i] = [cx, Math.max(0.4, cy - (want - acc) * 0.3), cz];   // 軌跡還不夠長（剛變身）：先往地下收
    P[i][1] += 0.16 * Math.sin(d.t * 6 - i * 0.45) * Math.min(1, i / 6); }
  B.segs.forEach((sg, i) => { const p = P[i]; sg.position.set(p[0], Math.max(0.35, p[1]), p[2]); if (i === 0) sg.lookAt(p[0] + d.fx, p[1] + d.fy, p[2] + d.fz); else { const n = P[i - 1]; if (Math.hypot(n[0] - p[0], n[1] - p[1], n[2] - p[2]) > 0.01) sg.lookAt(n[0], n[1], n[2]); } });
  B.jaw.rotation.x = jawOpen; for (const lg of B.legs) { const w = Math.sin(d.t * 4.5 + lg.ph * 0.9 + (lg.sd > 0 ? 0 : Math.PI)), reach = A && (A.k === 'bite' || A.k === 'dive') && lg.ph < 12 ? 1 : 0; lg.leg.rotation.x = 0.35 + 0.22 * w - 0.9 * reach; lg.knee.rotation.x = 0.25 + 0.3 * Math.max(0, w) - 0.5 * reach; lg.paw.rotation.x = 0.9 - 0.35 * Math.max(0, -w) - 0.6 * reach; }   // 腿：平常往後收著、慢慢划；咬和俯衝時前腿往前伸出去抓
  // ---- 龍鬚、龍珠 ----
  B.hd.updateWorldMatrix(true, false);
  B.wh.forEach((w, j) => { const sd = j ? 1 : -1; _syV.set(sd * 0.3, 0.0, 1.5).applyMatrix4(B.hd.matrixWorld); const ox = _syV.x, oy = _syV.y, oz = _syV.z, Q = w.p; if (!Q.length) for (let i = 0; i <= SY_WHN; i++) Q[i] = [ox, oy, oz]; Q[0] = [ox, oy, oz];
    for (let i = 1; i <= SY_WHN; i++) { const q = Q[i], o = Q[i - 1]; q[0] += (-d.fz * sd) * dt * 1.2; q[2] += (d.fx * sd) * dt * 1.2; q[1] += (oy - 0.25 * i + 0.3 * Math.sin(d.t * 5 + i * 0.8 + j) - q[1]) * Math.min(1, dt * 3) * 0.3; const dx = q[0] - o[0], dy = q[1] - o[1], dz = q[2] - o[2], l = Math.hypot(dx, dy, dz) || 0.01; if (l > 0.3) { q[0] = o[0] + dx / l * 0.3; q[1] = o[1] + dy / l * 0.3; q[2] = o[2] + dz / l * 0.3; } }
    rsStripSet(w.m, Q, k => 0.07 * (1 - 0.8 * k)); });
  { let qx, qy, qz; const lead = 1.15;   // 龍珠：飛在龍頭接下來要去的地方（盤旋時在圓上領先一段），自己上下飄、帶一點延遲——是龍在追珠，不是珠黏在龍嘴上
    if (A && A.k === 'dive') { qx = A.x1; qz = A.z1; qy = 1.2; } else if (A && (A.k === 'bite' || A.k === 'breath')) { qx = g.x + A.a.nx * 7; qz = g.z + A.a.nz * 7; qy = 1.6; }
    else if (g.moving) { qx = d.hx + Math.sin(g.face) * 4.2; qz = d.hz + Math.cos(g.face) * 4.2; qy = 2.8 + 0.6 * Math.sin(d.t * 3.3); }
    else { qx = g.x + Math.sin(d.ang + lead) * 3.3; qz = g.z + Math.cos(d.ang + lead) * 3.3; qy = 2.9 + 0.9 * Math.sin(d.t * 3.3 + 1); }
    if (d.px === undefined) { d.px = d.hx; d.py = d.hy + 1; d.pz = d.hz; } const kp = Math.min(1, dt * 5); d.px += (qx - d.px) * kp; d.py += (qy - d.py) * kp; d.pz += (qz - d.pz) * kp;
    B.pearl.position.set(d.px, d.py, d.pz); B.pearl.rotation.y += dt * 3; B.pearl.scale.setScalar(1 + 0.12 * Math.sin(d.t * 9));
    d.pk = (d.pk || 0) + dt; if (d.pk > 0.09 && FX.length < 220) { d.pk = 0; fxBurst(d.px, d.py, d.pz, 0xff5a38, 1, 0.8, 0.13, 0.45); } }
  if (!A) { d.at -= dt; if (d.at <= 0) d.at = syDragonMove(g, d) ? SY.drGap : 0.5; }
  d.ink = (d.ink || 0) + dt; if (d.ink > 0.1) { d.ink = 0; const p = P[(Math.random() * SY_DRN) | 0]; syInk(p[0], p[1] - 0.3, p[2], 2, 1.5, 0.15, 0.5); }
}

// ---------- 本人不會攻擊：有目標時只是站在後面看著 ----------
const _attackStep18 = attackStep;
attackStep = function (u, dt) { if (!isSuyan(u)) return _attackStep18(u, dt);
  const t = u.target; if (!t || !t.alive) return; const d = dist(u, t) - t.radius - u.radius;
  if (d > u.atkRange && !(u.order && u.order.type === 'hold')) { moveTo(u, t.x, t.z, dt, 0); return; } u.moving = false; u.faceT = Math.atan2(t.x - u.x, t.z - u.z); };

// 霍征的嘲諷：身邊怪多，或有怪正在打蘇硯時自己放。不耗魔力，有冷卻
function syTaunt(h, g) { if (G.t < (g.syTaT || 0) || g.stunT > 0 || !g.alive) return; let n = 0, onHero = false;
  for (const e of units) { if (!e.alive || e.team !== 'enemy' || e.untarget || e.neutral && !e.target) continue; const d2 = dist2(e.x, e.z, g.x, g.z); if (d2 < SY.tauntR * SY.tauntR) { n += e.boss ? 3 : 1; if (e.target === h) onHero = true; } else if (e.target === h && d2 < 81 && dist2(e.x, e.z, h.x, h.z) < 36) onHero = true; }
  if (!(n >= 3 || (onHero && n >= 1))) { g.syTaT = G.t + 0.5; return; } g.syTaT = G.t + SY.tauntCd;
  for (const e of enemiesInRadius(g.x, g.z, SY.tauntR)) { e.tauntBy = g; e.tauntT = SY.tauntT; e.target = g; }
  addBuff(g, { id: 'sytaunt', dur: SY.tauntT, armor: SY.tauntArmor(h.level) }); if (!g.syDr) { g.reqAnim = 'Taunt'; g.reqSpeed = 1.4; }
  fxRing(g.x, g.z, SY.tauntR, 0xd02a1e, 0.5); fxRing(g.x, g.z, SY.tauntR * 0.6, 0xffb060, 0.4); fxPillar(g.x, g.z, 0xd02a1e, 1.2, 7, 0.4); sfx('y_seal'); if (sndIn(g.x, g.z, 0)) ft(g.x, g.height + 0.8, g.z, TR('嘲諷'), '#ff8a70', 17); }
// 蘇硯身邊繞著的一圈墨字、衣帶（都畫在場景裡，不掛在模型上）
const SY_AURA = TR('仁義禮智信忠孝廉'), SY_RIBDEF = [   // 腰間與雙手的衣帶、筆尾的紅繩（披風另外畫，見 looks2.js 的 LOOK_CAPE）
  { at: 'tassel', side: -1, col: 0xc01810, seg: 0.05, w: 0.035, flare: 0.8 }, { at: 'tassel', side: 1, col: 0x8a0c0a, seg: 0.04, w: 0.03, flare: 0.8 },
  { at: 'waist', side: -1, off: 0.2, col: 0xe8e4d8, seg: 0.2, w: 0.1 }, { at: 'waist', side: 1, off: 0.2, col: 0xa8b2c0, seg: 0.2, w: 0.1 }, { at: 'hand', left: true, col: 0x101018, seg: 0.15, w: 0.11 }, { at: 'hand', left: false, col: 0xdcd8cc, seg: 0.13, w: 0.09 }];
function syAura(h, dt) { if (!h.syAu) { h.syAu = new THREE.Group(); for (let i = 0; i < SY_AURA.length; i++) { const m = new THREE.SpriteMaterial({ map: syCharTex(SY_AURA[i], '#0a0a10', 'rgba(255,255,255,0.95)'), transparent: true, depthWrite: false, toneMapped: false, opacity: 0.85 }); m.userData.fx = true; const sp = new THREE.Sprite(m); sp.scale.set(0.55, 0.55, 1); h.syAu.add(sp); } scene.add(h.syAu); }
  const show = h.alive && h.mesh.visible; h.syAu.visible = show; if (!show) return; h.syAu.position.set(h.x, 0, h.z); h.syPh = (h.syPh || 0) + dt * 0.9;
  h.syAu.children.forEach((sp, i) => { const a = h.syPh + i / SY_AURA.length * 6.283; sp.position.set(Math.sin(a) * 1.45, 1.5 + 0.45 * Math.sin(a * 2 + h.syPh), Math.cos(a) * 1.45); sp.material.opacity = 0.55 + 0.35 * Math.sin(a + h.syPh * 2); }); }
function syAuraFree(h) { if (h.syAu) { scene.remove(h.syAu); disposeObj(h.syAu); h.syAu = null; } if (h.syInkM) { scene.remove(h.syInkM); h.syInkM.geometry.dispose(); h.syInkM.material.dispose(); h.syInkM = null; h.syInkP = null; } }
// ---------- 揮筆的墨痕：放招時拿筆當劍揮（困＝直劈、伐＝斜劈、混＝直刺），筆尖走過的地方在空中留下一道墨，慢慢淡掉 ----------
const SY_INKN = 28, _syTip = new THREE.Vector3();
function syInkTick(h) { const b = h.char && h.char.bones && h.char.bones.handslotr, on = h.alive && h.mesh.visible && b && G.t < (h.syInkT || 0);
  if (!h.syInkM) { if (!on) return; h.syInkM = rsStrip(SY_INKN, new THREE.MeshBasicMaterial({ color: 0x08080c, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })); h.syInkM.frustumCulled = false; h.syInkM.material.userData.fx = true; h.syInkP = []; scene.add(h.syInkM); }
  const P = h.syInkP; if (on) { b.updateWorldMatrix(true, false); _syTip.set(0, 1.86, 0).applyMatrix4(b.matrixWorld); if (Math.abs(_syTip.x - h.x) < 4 && Math.abs(_syTip.z - h.z) < 4) P.push([_syTip.x, _syTip.y, _syTip.z, G.t]); }   // 筆尖＝右手那支筆的最前端
  while (P.length && (G.t - P[0][3] > 0.6 || P.length > 60)) P.shift();
  h.syInkM.visible = P.length > 2; if (!h.syInkM.visible) return;
  const A = h.syInkM.geometry.attributes.position.array; for (let i = 0; i <= SY_INKN; i++) { const q = P[Math.min(P.length - 1, Math.round(i / SY_INKN * (P.length - 1)))], w = 0.02 + 0.1 * (i / SY_INKN); A[i * 6] = q[0]; A[i * 6 + 1] = q[1] + w; A[i * 6 + 2] = q[2]; A[i * 6 + 3] = q[0]; A[i * 6 + 4] = q[1] - w; A[i * 6 + 5] = q[2]; }
  h.syInkM.geometry.attributes.position.needsUpdate = true; h.syInkM.material.opacity = 0.85 * Math.min(1, (0.6 - (G.t - P[P.length - 1][3])) / 0.3); }
// ---------- 每一格 ----------
function syTick(h, dt) {
  let g = h.syG; if (g && !g.alive) { g = h.syG = null; }
  if (!g) { if (!h.syGT) h.syGT = h.syHad ? G.t + SY.respawn * (h.flags && h.flags.suyan ? 0.5 : 1) : G.t; if (G.t >= h.syGT) { g = syGuardSpawn(h, !h.syHad); h.syHad = true; } }
  if (g) { h.syAcc = (h.syAcc || 0) + dt; if (h.syAcc >= 1) { h.syAcc = 0; syGuardStats(h, g); } if (g.syDr) syDragonTick(h, g, dt); syTaunt(h, g); syProtect(h, g);
    if (dist2(g.x, g.z, h.x, h.z) > 40 * 40 && !g.syDr) { g.x = h.x + 1.5; g.z = h.z - 1.5; g.target = null; fxPillar(g.x, g.z, SY.silver, 0.9, 7, 0.4); } }   // 主人傳送走了：跟過去
}

// ---------- 專屬武器：春秋筆 ----------
sig('suyan', { recipe: 680, name: TR('春秋筆'), icon: '🖌️', comps: ['sagetome'], stats: { int: 62, mpReg: 4, hpReg: 4, cdr: 0.2 }, flags: { suyan: 1 },
  note: TR('【陣】同時可以維持的陣 2 個 → 3 個。<br>【潰陣】任何陣消失時都會爆開一次，不限陣眼是敵人。<br>【護衛】霍征倒下後回到場上的時間減半。') });
Object.assign(SIG_FLAG_SK, { suyan: ['sy_trap', () => TR('可同時維持 3 個陣；陣消失時都會爆開')] });

// ---------- 外型：月白長衫、墨色外袍、儒冠；右手一支比手臂還長的大毛筆，腰間掛硯台 ----------
Object.assign(HERO_LOOK, { suyan: { base: 'Mage_M', skin: 'suyan', recolor: { hue: 0, sat: 0.08, lit: 1.75 }, show: [], anims: { atk: ['Spellcast_Shoot'], cast: 'Spellcast_Shoot' } } });
Object.assign(HERO_PARTS, {
  suyan(b, c) { const ink = M(0x06060a, 0, { roughness: 0.5 }), robe = M(0x0b0c11, 0, { roughness: 0.75 }), white = M(0xcfcabb, 0x18160f, { roughness: 0.7 }), jade = M(0x2a9a74, 0x0a3424, { roughness: 0.25 }), silver = M(0x9aa6b4, 0x14181c, { metalness: 0.85, roughness: 0.25 }), gold = M(0xa8801c, 0x281a00, { metalness: 0.8, roughness: 0.3 }), wood = M(0x2a1608, 0, { roughness: 0.6 }), bristle = M(0xd8d2c0, 0, { roughness: 0.9 }), red = M(0x8a100a, 0x280402, { roughness: 0.5 }), stone = M(0x15161a, 0, { roughness: 0.4, metalness: 0.2 });
    robe.side = white.side = THREE.DoubleSide;
    // ----- 頭：書生巾——米白的布巾蓋住頭頂與髮髻，下緣一圈墨色巾帶、正面一塊玉，後面高起一截；兩鬢各垂一綹，長髮披到背後，兩條巾帶垂在身後 -----
    // （原本是髻上一頂小銀冠，和獨缺敗的頭像太像，2026-10-13 使用者選定改成書生巾）
    const hair = ink, cap = new THREE.Group(); cap.position.set(0, 0.8, -0.07); cap.rotation.x = -0.12; b.head.add(cap);
    cap.add(mk(GEO.sph, white, 0, 0.14, 0, 0.42, 0.3, 0.4), mk(GEO.cyl8, white, 0, 0.1, 0, 0.405, 0.16, 0.385));   // 巾身：圓頂，下半截直筒
    const band = mk(GEO.torus, robe, 0, 0.02, 0, 0.41, 0.39, 0.95); band.rotation.x = Math.PI / 2; cap.add(band, mk(GEO.octa, jade, 0, 0.04, 0.41, 0.055, 0.075, 0.03));   // 墨色巾帶、正面一塊玉
    cap.add(mk(GEO.box, white, 0, 0.4, -0.2, 0.5, 0.2, 0.2), mk(GEO.box, robe, 0, 0.5, -0.2, 0.52, 0.025, 0.21), mk(GEO.box, robe, 0, 0.3, -0.03, 0.03, 0.03, 0.5));   // 後面高起的那一截（頂上滾一道墨邊）、巾頂的中線
    // 披到腰的長髮（遊戲裡換成會飄的那條，見 looks2.js 的 LOOK_HAIR）
    tailTag(b, () => hairTube(b, hair, t => [0, 0.86 - 1.75 * t, -0.42 - 0.3 * Math.sin(Math.min(1, t * 2) * Math.PI / 2) + 0.08 * t * t], 0.2, 0.07, 20));
    for (const s of [-1, 1]) { hairTube(b, hair, t => [s * (0.43 + 0.05 * Math.sin(t * 2)), 0.72 - 0.85 * t, 0.3 + 0.04 * t], 0.04, 0.015, 12); hairTube(b, white, t => [s * (0.14 + 0.1 * t), 0.98 - 1.5 * t, -0.36 - 0.36 * Math.sin(t * 1.8)], 0.04, 0.024, 10); }   // 兩鬢、巾帶
    // ----- 肩與領：墨色雲肩，銀邊；頸上一圈玉 -----
    if (b.chest) {   // 交領：兩片墨色衣襟在胸前交叉成 y 字，滾銀邊；領口一塊玉
      for (const sd of [-1, 1]) { const lap = mk(GEO.box, robe, sd * 0.13, 0.2, 0.33, 0.15, 0.62, 0.05), ed = mk(GEO.box, silver, sd * 0.065, 0.2, 0.345, 0.028, 0.62, 0.05); lap.rotation.z = ed.rotation.z = sd * 0.42; lap.rotation.x = ed.rotation.x = -0.12; b.chest.add(lap, ed); }
      b.chest.add(mk(GEO.octa, jade, 0, 0.0, 0.4, 0.055, 0.08, 0.03));
      // 背後橫背一卷大書軸
      const sc = new THREE.Group(); sc.position.set(0, 0.12, -0.5); sc.rotation.z = 0.5; sc.add(mk(GEO.cyl, white, 0, 0, 0, 0.11, 1.1, 0.11), mk(GEO.cyl, gold, 0, 0.58, 0, 0.13, 0.08, 0.13), mk(GEO.cyl, gold, 0, -0.58, 0, 0.13, 0.08, 0.13), mk(GEO.cyl, red, 0, 0, 0, 0.115, 0.14, 0.115)); b.chest.add(sc); }
    for (const s of ['l', 'r']) { const arm = b['upperarm' + s], fa = b['lowerarm' + s]; if (arm) arm.add(mk(GEO.sph, robe, 0, 0.03, 0, 0.29, 0.15, 0.29));
      if (fa) { const sl = mk(new THREE.CylinderGeometry(0.22, 0.13, 0.46, 14, 1, true), white, 0, 0.25, 0, 1, 1, 1), hem = mk(new THREE.CylinderGeometry(0.235, 0.205, 0.1, 14, 1, true), robe, 0, 0.45, 0, 1, 1, 1); fa.add(sl, hem); } }   // 寬袖：白袖、墨色袖口（原本袖口還套一圈銀環，又大又亮像盤子，拿掉了；袖口也收小）
    // ----- 腰以下：白色束腰蓋住底模的皮帶；墨色外袍前襟敞開，銀色下襬；身前一片蔽膝，上面一方朱印；玉佩、硯台 -----
    const hips = b.hips || b.spine; if (hips) { const open = new THREE.CylinderGeometry(0.56, 1, 1, 22, 1, true, 0.42, Math.PI * 2 - 0.84), inner = new THREE.CylinderGeometry(0.5, 1, 1, 22, 1, true);
      hips.add(mk(inner, white, 0, -0.27, 0, 0.62, 0.8, 0.62), mk(open, robe, 0, -0.16, 0, 0.68, 0.68, 0.68));   // 內層長衫拉到快貼地（腿收在裡面，見 looks2.js 的 LOOK_NOLEG）
      const hem = mk(new THREE.TorusGeometry(0.68, 0.022, 6, 28, Math.PI * 2 - 0.84), silver, 0, -0.5, 0, 1, 1, 1); hem.rotation.set(Math.PI / 2, 0, Math.PI / 2 + 0.42); hips.add(hem);
      rsWaist(hips, white, silver, jade, 1.02);
      const tab = mk(GEO.box, white, 0, -0.2, 0.52, 0.3, 0.6, 0.02); tab.rotation.x = -0.2; hips.add(tab, mk(GEO.box, robe, 0, -0.48, 0.585, 0.32, 0.05, 0.022), mk(GEO.box, red, 0, -0.26, 0.55, 0.12, 0.12, 0.02));
      hips.add(mk(GEO.cyl8, jade, 0.3, -0.06, 0.42, 0.07, 0.02, 0.07), mk(GEO.box, red, 0.3, -0.24, 0.42, 0.02, 0.26, 0.02), mk(GEO.sphLow, jade, 0.3, -0.38, 0.42, 0.035, 0.035, 0.035), mk(GEO.box, stone, -0.5, 0.0, 0.1, 0.1, 0.16, 0.24), mk(GEO.box, gold, -0.5, 0.09, 0.1, 0.105, 0.02, 0.245)); }
    // ----- 大毛筆：筆桿、玉筆斗、沾滿墨的筆頭，筆尾繫紅繩與玉墜 -----
    if (b.handslotr) { const br = new THREE.Group(); br.position.set(0, 0.033, 0);
      br.add(mk(GEO.cyl8, wood, 0, 0.35, 0, 0.036, 1.55, 0.036), mk(GEO.cyl8, gold, 0, 0.9, 0, 0.042, 0.04, 0.042), mk(GEO.cyl8, jade, 0, 1.14, 0, 0.06, 0.12, 0.06), mk(GEO.cyl8, gold, 0, 1.07, 0, 0.065, 0.025, 0.065), mk(GEO.sph, bristle, 0, 1.33, 0, 0.11, 0.2, 0.11), mk(GEO.cone, ink, 0, 1.62, 0, 0.1, 0.42, 0.1), mk(GEO.cyl8, jade, 0, -0.44, 0, 0.048, 0.06, 0.048), mk(GEO.sphLow, red, 0, -0.49, 0, 0.035, 0.035, 0.035));
      { const tm = new THREE.Object3D(); tm.position.set(0, -0.5, 0); br.add(tm); if (c) c.lkTassel = tm; }   // 筆尾的紅繩掛在這裡（會自然垂下來，見 SY_RIBDEF）
      if (typeof glowMat === 'function') { const gl = new THREE.Sprite(glowMat(0x9ab0d0, 0.5)); gl.scale.setScalar(0.7); gl.position.y = 1.6; br.add(gl); } b.handslotr.add(br); } },
});

// ---------- 音效（合成的）----------
const SY_SND_GAP = { y_cut: 140, y_ink: 120 };
const _sfx18 = sfx;
sfx = function (k) {
  if (k[0] !== 'y' || k[1] !== '_') return _sfx18(k);
  if (!AC || G.speed > 2 || !sndHere()) return;
  const now = performance.now(); if (now - (sfxLast[k] || 0) < (SY_SND_GAP[k] || 80)) return; sfxLast[k] = now;
  switch (k) {
    case 'y_ink': sNoise(0.3, 0.05, 900, 240, 'lowpass', 0.6); sNoise(0.12, 0.03, 2600, 900, 'bandpass', 0.9, 0.03); sTone('sine', 220, 110, 0.3, 0.05); break;   // 落筆：一筆濕墨刷下去
    case 'y_cut': sNoise(0.08, 0.04, 4200, 1600, 'bandpass', 1.4); sTone('triangle', 1500, 600, 0.07, 0.015); break;   // 墨刃
    case 'y_seal': sTone('sine', 196, 98, 0.35, 0.09); sNoise(0.12, 0.05, 700, 200, 'lowpass', 0.7); sTone('triangle', 784, 392, 0.2, 0.02, 0.02); break;   // 落印：定住
    case 'y_burst': sNoise(0.4, 0.09, 1400, 200, 'lowpass', 0.6); sTone('sine', 150, 55, 0.4, 0.11); sNoise(0.15, 0.04, 3000, 1000, 'bandpass', 0.9, 0.02); break;   // 潰陣
    case 'y_roar': sTone('sawtooth', 110, 70, 0.9, 0.05); sTone('sawtooth', 165, 82, 0.9, 0.03, 0.03); sNoise(0.9, 0.07, 500, 160, 'lowpass', 0.8); sTone('sine', 330, 140, 0.7, 0.03, 0.1); break;   // 龍吟
  }
};

// ---------- 電腦隊友怎麼用蘇硯的招 ----------
// 伐字陣掛在霍征身上（他走到哪打到哪、自己也加攻速）；困字陣、混字陣掛在怪最多的那一隻身上（有首領就掛首領）
function syAi(h, foes) {
  if (!foes.length) return; const g = h.syG, near = (u, r) => { let n = 0; for (const e of foes) if (dist2(e.x, e.z, u.x, u.z) < r * r) n += e.boss ? 4 : e.elite ? 2 : 1; return n; };
  if (rgCan(h, 3) && (foes.some(e => e.boss && dist(e, h) < 18) || near(g && g.alive ? g : h, 10) >= 7) && !tryCast(h, 3, h.x, h.z)) return;
  const pick = () => { let best = null, bs = 0; for (const e of foes) { if (dist(h, e) > SY.range + 6) continue; const s = near(e, SY.R) + (e.boss ? 6 : 0); if (s > bs) { bs = s; best = e; } } return bs >= 2 ? best : null; };
  if (rgCan(h, 1)) { const a = g && g.alive && !g.syDr && near(g, SY.R) >= 1 ? g : pick(); if (a) { h.syPick = a; if (!tryCast(h, 1, a.x, a.z)) return; } }
  if (rgCan(h, 0)) { const a = pick(); if (a) { h.syPick = a; if (!tryCast(h, 0, a.x, a.z)) return; } }
  if (rgCan(h, 2)) { const a = pick(); if (a && (a.boss || near(a, SY.R) >= 3)) { h.syPick = a; if (!tryCast(h, 2, a.x, a.z)) return; } }
}
const _aiCast18 = aiCast;
aiCast = function (h, foes) { if (h.key === 'suyan') return syAi(h, foes); return _aiCast18(h, foes); };
// 記下最後放的是哪一種陣（覺醒「龍脈」要用）
const _doCast18 = doCast;
doCast = function (h, slot, sk, L, x, z) { const sid = slotSkill(h, slot); if (SY_KIND[sid]) h.syLast = SY_KIND[sid]; if (h.key === 'suyan') h.syInkT = G.t + 0.7; return _doCast18(h, slot, sk, L, x, z); };

// ---------- 掛鉤 ----------
const _update18 = update;
update = function (dt) { _update18(dt); for (const h of G.heroes) { if (h.key !== 'suyan') continue; if (h.alive) syTick(h, dt); else if (h.syG && h.syG.alive && h.syG.syDr) syDragonTick(h, h.syG, dt); syAura(h, dt); syInkTick(h); rsRibbons(h, dt, SY_RIBDEF); }
  if (SY_F.length) syFormTick(dt); if (SY_CF.length) syConfuseTick(dt); };
const _resetWorld18 = resetWorld;
resetWorld = function () { for (const f of SY_F) { scene.remove(f.g); disposeObj(f.g); } SY_F.length = 0; SY_CF.length = 0;
  for (const u of units) if (u.syDr) { scene.remove(u.syDr.body.g); disposeObj(u.syDr.body.g); u.syDr = null; } for (const h of G.heroes) syAuraFree(h); return _resetWorld18.apply(this, arguments); };
const _kill18 = kill;
kill = function (u, src) { if (!u || !u.alive) return _kill18(u, src);
  if (u.syGuard) { const h = u.owner; if (u.syDr) syDragonEnd(u, true); const r = _kill18(u, src); if (h) { h.syG = null; h.syGT = 0; if (G.state === 'play' && h.isPlayer) msg(TR`霍征倒下了（${Math.round(SY.respawn * (h.flags && h.flags.suyan ? 0.5 : 1))} 秒後回來）`, 'sm bad'); if (typeof VOICE !== 'undefined' && G.state === 'play' && (h.isPlayer || sndIn(u.x, u.z, 0))) VOICE.play('huozheng', 'die', 0, true); } return r; }
  return _kill18(u, src); };

// ---------- 霍征倒下後：倒數顯示在技能列的「霍征」格（awaken9.js），蘇硯血條左邊只留一個小 ⟳ 提示（原本頭頂的大字會被血條擋住）----------
const syWaiting = h => !!h && h.alive && !h.syG && h.syHad && h.syGT > G.t;
const syRespawnMax = h => SY.respawn * (h.flags && h.flags.suyan ? 0.5 : 1);
{ const st = document.createElement('style'); st.textContent = '.hb em.syw{position:absolute;left:-17px;top:50%;transform:translateY(-50%);font-style:normal;font-size:14px;line-height:1;color:#d8e4f0;text-shadow:0 0 3px #000,0 0 3px #000;animation:sywP 1.2s ease-in-out infinite;pointer-events:none}@keyframes sywP{50%{opacity:.45}}'; document.head.appendChild(st); }
const _uoCd18 = updateOverlay;
updateOverlay = function (dt) { _uoCd18(dt);
  for (const h of G.heroes) { if (h.key !== 'suyan' || !h.bar) continue; const w = syWaiting(h); let m = h.syWEl;
    if (w && (!m || m.parentNode !== h.bar)) { m = h.syWEl = document.createElement('em'); m.className = 'syw'; m.textContent = '⟳'; h.bar.appendChild(m); }
    if (m && m.style.display !== (w ? '' : 'none')) m.style.display = w ? '' : 'none'; } };
