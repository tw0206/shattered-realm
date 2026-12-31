'use strict';
// ================= 第 15 位英雄：腥紅狂潮·拉格納（改版「暴雨怒浪」）=================
// 這個檔案要在 hero13.js 之後、ui.js 之前載入（沿用 hero13.js 的劍氣特效與專屬武器工具）。
// 設計稿：暴雨怒浪_設計稿.md。位移類效果（甩、拉、推、定身、擊飛）對首領無效。

// ---------- 資料 ----------
HEROES.ragnar = { name: TR('腥紅狂潮·拉格納'), short: TR('拉'), realm: TR('艾爾蘭'), role: TR('鬥士・近戰'), color: '#2f86c8',
  desc: TR('縱橫北海的傳奇英雄，手持雙面斧斬殺海中吃人的惡獸。被暗流帶到這個世界後，面對如浪潮般的敵人，他把牠們甩開、拉近、再推成一團，一口氣葬進汪洋。'),
  base: { hp: 740, mp: 240, dmg: 36, armor: 3, atkInt: 1.5, range: 2.0, speed: 5.2, hpReg: 2.0, mpReg: 0.9 }, grow: { hp: 82, mp: 18, dmg: 3.9, armor: 0.45 },
  skills: ['rg_wave', 'rg_whirl', 'rg_tide', 'rg_whale'], build: ['axe', 'gem', 'boots', 'flameblade', 'bulwark', 'stormblades', 'godslayer', 'heart'] };
Object.assign(HERO_ATTR, { ragnar: { pri: 'str', str: [26, 3.1], agi: [14, 1.4], int: [13, 1.3] } });
HEROES.ragnar.attr = HERO_ATTR.ragnar; HEROES.ragnar.pri = 'str'; if (!window.SJ_HIDE_NEW) HERO_KEYS.push('ragnar');

const RG = { col: 0x3fb8ff, foam: 0xdff6ff, deep: 0x0b3c70, q: L => 40 + 50 * L, w: L => 30 + 40 * L, e12: L => 30 + 30 * L, e3: L => 50 + 50 * L, r: L => 300 + 300 * L, LEN: 11 };
const isRagnar = u => u.kind === 'hero' && u.key === 'ragnar';
const rgAw = (h, sid) => typeof awOn === 'function' && awOn(RAW(h), sid);
// 覺醒「裂岸」留下的積水：一條長方形（起點、方向、長、半寬）。裡面的敵人額外緩速，被拉格納搬動的距離 +50%
const RG_POOLS = [];
const rgInPool = e => RG_POOLS.some(q => { const dx = e.x - q.x, dz = e.z - q.z, al = dx * q.nx + dz * q.nz; return al >= -0.5 && al <= q.len + 0.5 && Math.abs(dx * q.nz - dz * q.nx) < q.w + e.radius; });
function rgPool(x, z, d, len, w) { const q = { x, z, nx: d.nx, nz: d.nz, len, w, acc: 0 }, m = new THREE.Mesh(RG_PLANE, rgMat(rgTex().pool, 0)); RG_POOLS.push(q);
  m.rotation.x = -Math.PI / 2; m.rotation.z = Math.atan2(-d.nx, -d.nz); m.scale.set(w * 2.1, len + 1, 1); m.position.set(x + d.nx * len / 2, 0.12, z + d.nz * len / 2);
  addFx(m, 4, (f, k, dt) => { m.material.opacity = 0.75 * Math.min(1, f.t / 0.3, (4 - f.t) / 0.6) * (0.9 + 0.1 * Math.sin(f.t * 5)); q.acc += dt || 0; if (q.acc < 0.2) return; q.acc = 0;
    for (const e of units) if (isFoe(e) && rgInPool(e)) { addBuff(e, { id: 'rgpool', dur: 0.45, ms: -0.35 }); if (Math.random() < 0.15) fxBurst(e.x, 0.3, e.z, RG.foam, 2, 2, 0.16, 0.3); } },
    () => { const i = RG_POOLS.indexOf(q); if (i >= 0) RG_POOLS.splice(i, 1); }); }

// ---------- 搬動敵人：不是瞬間換位置，而是在短時間內滑過去（hop＝中途騰空多高）。首領不受影響 ----------
const RG_MOVE = [];
function rgShove(src, e, tx, tz, dur, hop, spin) {   // spin：在空中往後翻幾圈（被巨鯨撞飛用）
  if (!e.alive || e.boss || e.team !== 'enemy') return false;
  if (src && RG_POOLS.length && rgInPool(e)) { tx = e.x + (tx - e.x) * 1.5; tz = e.z + (tz - e.z) * 1.5; }   // 裂岸：站在積水裡的被搬得更遠
  e.rgM = { x0: e.x, z0: e.z, tx: clamp(tx, -MAP + 2, MAP - 2), tz: clamp(tz, -MAP + 2, MAP - 2), t: 0, dur: dur || 0.3, hop: hop || 0.6, spin: spin || 0, tilt: (Math.random() - 0.5) * 0.9 }; if (!RG_MOVE.includes(e)) RG_MOVE.push(e);
  const r = src && RAW(src); if (r && r.flags && r.flags.ragnar) addBuff(e, { id: 'rgbreak', dur: 3, taken: 1.15 });   // 怒浪之牙：被搬動過的敵人 3 秒內受傷 +15%
  return true;
}
function rgMoveTick(dt) {
  for (let i = RG_MOVE.length - 1; i >= 0; i--) { const e = RG_MOVE[i], m = e.rgM;
    if (!m || !e.alive) { if (e.mesh) { e.mesh.position.y = 0; if (e.rgSpun) { e.mesh.rotation.x = e.mesh.rotation.z = 0; e.rgSpun = false; } } e.rgM = null; RG_MOVE.splice(i, 1); continue; }
    m.t += dt; const k = Math.min(1, m.t / m.dur), kk = 1 - (1 - k) * (1 - k); e.x = m.x0 + (m.tx - m.x0) * kk; e.z = m.z0 + (m.tz - m.z0) * kk;
    if (e.mesh) e.mesh.position.y = m.hop * Math.sin(Math.PI * k);
    if (e.mesh && m.spin) { e.rgSpun = true; e.mesh.rotation.order = 'YXZ'; e.mesh.rotation.x = -Math.PI * 2 * m.spin * k; e.mesh.rotation.z = m.tilt * Math.sin(Math.PI * k); }
    if (k >= 1) { if (e.mesh) { e.mesh.position.y = 0; if (e.rgSpun) { e.mesh.rotation.x = e.mesh.rotation.z = 0; e.rgSpun = false; } } e.rgM = null; RG_MOVE.splice(i, 1); } }
}
// ---------- 水的特效：浪（彎月形的水牆，浪頭有白沫，後面拖一道水痕）----------
let _rgTex = null;
function rgTex() { if (_rgTex) return _rgTex;
  const mkc = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; };
  const cres = mkc(256, 128, x => { const path = () => { x.beginPath(); x.arc(128, 150, 122, Math.PI + 0.3, 2 * Math.PI - 0.3); x.arc(128, 215, 150, 2 * Math.PI - 0.68, Math.PI + 0.68, true); x.closePath(); };
    x.shadowColor = 'rgba(8,60,130,1)'; x.shadowBlur = 22; x.fillStyle = 'rgba(14,86,170,0.92)'; path(); x.fill();
    x.shadowColor = 'rgba(40,160,240,1)'; x.shadowBlur = 12; x.fillStyle = 'rgba(48,168,240,0.9)'; path(); x.fill();
    x.shadowColor = 'rgba(255,255,255,1)'; x.shadowBlur = 10; x.strokeStyle = 'rgba(240,252,255,0.98)'; x.lineWidth = 9; x.lineCap = 'round'; x.beginPath(); x.arc(128, 150, 116, Math.PI + 0.42, 2 * Math.PI - 0.42); x.stroke();
    x.fillStyle = 'rgba(255,255,255,0.9)'; for (let i = 0; i < 26; i++) { const a = Math.PI + 0.45 + Math.random() * (Math.PI - 0.9), r = 96 + Math.random() * 16; x.beginPath(); x.arc(128 + Math.cos(a) * r, 150 + Math.sin(a) * r, 1.5 + Math.random() * 3, 0, 6.3); x.fill(); } });   // 浪頭後面的碎沫
  const streak = mkc(64, 256, x => { const g = x.createLinearGradient(0, 0, 64, 0); g.addColorStop(0, 'rgba(10,70,150,0)'); g.addColorStop(0.5, 'rgba(120,205,255,1)'); g.addColorStop(1, 'rgba(10,70,150,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 256);
    x.globalCompositeOperation = 'destination-in'; const a = x.createLinearGradient(0, 0, 0, 256); a.addColorStop(0, 'rgba(0,0,0,0.85)'); a.addColorStop(0.35, 'rgba(0,0,0,0.4)'); a.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = a; x.fillRect(0, 0, 64, 256); });
  const wall = mkc(64, 128, x => { const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, 'rgba(245,253,255,0.95)'); g.addColorStop(0.16, 'rgba(120,205,255,0.8)'); g.addColorStop(0.6, 'rgba(24,110,200,0.6)'); g.addColorStop(1, 'rgba(10,60,130,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 128); });
  // 斧頭後面拖的水：橫向＝離斧頭多遠（左邊是斧頭），直向＝離拉格納多遠；一道道前粗後尖的水痕
  const sweep = mkc(256, 128, x => { const g = x.createLinearGradient(0, 0, 256, 0); g.addColorStop(0, 'rgba(40,150,235,0.4)'); g.addColorStop(0.4, 'rgba(20,100,200,0.14)'); g.addColorStop(1, 'rgba(10,60,130,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 6; i++) { const y = 11 + i * 20, len = 150 + Math.random() * 100, th = 5.5 + Math.random() * 2, gg = x.createLinearGradient(0, 0, len, 0); gg.addColorStop(0, 'rgba(245,253,255,1)'); gg.addColorStop(0.22, 'rgba(140,215,255,0.95)'); gg.addColorStop(1, 'rgba(30,120,220,0)');
      x.fillStyle = gg; x.beginPath(); x.moveTo(0, y - th); x.quadraticCurveTo(len * 0.5, y - th * 0.85, len, y); x.quadraticCurveTo(len * 0.5, y + th * 0.85, 0, y + th); x.closePath(); x.fill(); }
    x.fillStyle = 'rgba(255,255,255,0.95)'; x.fillRect(0, 0, 5, 128);
    x.globalCompositeOperation = 'destination-in'; const a = x.createLinearGradient(0, 0, 0, 128); a.addColorStop(0, 'rgba(0,0,0,1)'); a.addColorStop(0.8, 'rgba(0,0,0,1)'); a.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = a; x.fillRect(0, 0, 256, 128); });
  const pool = mkc(64, 128, x => { const g = x.createLinearGradient(0, 0, 64, 0); g.addColorStop(0, 'rgba(20,100,190,0)'); g.addColorStop(0.2, 'rgba(16,84,170,0.85)'); g.addColorStop(0.5, 'rgba(40,140,220,0.7)'); g.addColorStop(0.8, 'rgba(16,84,170,0.85)'); g.addColorStop(1, 'rgba(20,100,190,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 128);
    x.strokeStyle = 'rgba(220,245,255,0.55)'; x.lineWidth = 1.5; for (let i = 0; i < 9; i++) { const y = 8 + i * 14; x.beginPath(); x.moveTo(12, y); x.quadraticCurveTo(32, y - 7, 52, y); x.stroke(); }
    x.globalCompositeOperation = 'destination-in'; const a = x.createLinearGradient(0, 0, 0, 128); a.addColorStop(0, 'rgba(0,0,0,0)'); a.addColorStop(0.1, 'rgba(0,0,0,1)'); a.addColorStop(0.9, 'rgba(0,0,0,1)'); a.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = a; x.fillRect(0, 0, 64, 128); });
  return _rgTex = { cres, streak, wall, sweep, pool }; }
// 跟著斧頭轉的扇形水流（格點）：u＝往斧頭後方（順時針）拖多遠，v＝由內到外
function rgSweepGeo(nA, nR) { const g = new THREE.BufferGeometry(), n = (nA + 1) * (nR + 1), uv = new Float32Array(n * 2), idx = [];
  for (let i = 0; i <= nA; i++) for (let j = 0; j <= nR; j++) { const q = i * (nR + 1) + j; uv[q * 2] = i / nA; uv[q * 2 + 1] = j / nR; }
  for (let i = 0; i < nA; i++) for (let j = 0; j < nR; j++) { const q = i * (nR + 1) + j, r = q + nR + 1; idx.push(q, r, q + 1, q + 1, r, r + 1); }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.userData = { nA, nR, fx: true }; return g; }
// len＝最外圈拖多長（弧度）；越外圈拖得越長。wallH>0 時改成立在外圈的水牆（前高後低）
function rgSweepShape(g, len, r0, r1, wallH) { const { nA, nR } = g.userData, p = g.attributes.position.array;
  for (let i = 0; i <= nA; i++) for (let j = 0; j <= nR; j++) { const q = (i * (nR + 1) + j) * 3, u = i / nA, v = j / nR, r = wallH ? r1 : r0 + (r1 - r0) * v, ph = -u * len * (wallH ? 1 : 0.3 + 0.7 * v);
    p[q] = Math.sin(ph) * r; p[q + 1] = wallH ? v * wallH * Math.pow(1 - u, 0.7) : 0; p[q + 2] = Math.cos(ph) * r; }
  g.attributes.position.needsUpdate = true; }
const RG_PLANE = new THREE.PlaneGeometry(1, 1), RG_WALL = new THREE.CylinderGeometry(1, 1, 1, 18, 1, true, Math.PI * 0.62, Math.PI * 0.76);   // 一段朝 +Z 鼓起的弧形水牆
const rgMat = (map, op) => { const m = new THREE.MeshBasicMaterial({ map, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }); m.userData.fx = true; return m; };
// 從 (sx,sz) 沿方向 d 推進 len 的浪：w＝半寬，h＝水牆高度；碰到的敵人各觸發一次 onHit
function rgWave(sx, sz, d, len, w, speed, h, onHit) {
  const g = new THREE.Group(), T = len / speed, hit = new Set(), c1 = new THREE.Mesh(RG_PLANE, rgMat(rgTex().cres, 1)), tr = new THREE.Mesh(RG_PLANE, rgMat(rgTex().streak, 0.6)), wl = new THREE.Mesh(RG_WALL, rgMat(rgTex().wall, 0.9));
  c1.rotation.x = -Math.PI / 2; c1.scale.set(w * 2.3, w * 2.0, 1); c1.position.set(0, 0.2, w * 0.12); tr.rotation.x = -Math.PI / 2; tr.position.y = 0.3; wl.scale.set(w * 1.05, h, w * 0.9); wl.position.set(0, h / 2, w * 0.4); g.add(tr, c1, wl);
  g.rotation.y = Math.atan2(-d.nx, -d.nz); let acc = 0;   // 彎月的凸面、水牆鼓起的那一面都在 -Z，所以讓 -Z 對準前進方向
  addFx(g, T + 0.3, (f, k, dt) => { const kk = Math.min(1, f.t / T), x = sx + d.nx * len * kk, z = sz + d.nz * len * kk, L = Math.min(len * kk, 9) + 0.01, fade = kk >= 1 ? Math.max(0, 1 - (f.t - T) / 0.3) : Math.min(1, f.t / 0.08);
    g.position.set(x, 0, z); tr.scale.set(w * 1.7, L, 1); tr.position.z = L / 2; c1.material.opacity = 0.3 * fade; tr.material.opacity = 0.6 * fade; wl.material.opacity = 0.9 * fade; wl.scale.y = h * (kk >= 1 ? fade : 1); wl.position.y = wl.scale.y / 2;
    acc += dt || 0; if (kk < 1 && acc > 0.05) { acc = 0; const s = (Math.random() - 0.5) * 2 * w; fxBurst(x + d.nz * s, 0.5, z - d.nx * s, RG.foam, 2, 3, 0.2, 0.35); }
    if (kk < 1 && onHit) for (const e of enemiesInRadius(x, z, w)) if (!hit.has(e)) { hit.add(e); onHit(e); } }); }
// 水花：往上噴的一團水珠＋一圈漣漪
function rgSplash(x, z, s = 1) { sfx('w_splash'); fxBurst(x, 0.6, z, RG.foam, Math.round(8 * s), 6 * s, 0.24, 0.45); fxBurst(x, 0.4, z, RG.col, Math.round(6 * s), 4 * s, 0.3, 0.5); fxRing(x, z, 1.6 * s, RG.col, 0.4); }
// 延遲一小段時間再做事（配合揮砍動作）
const rgLater = (t, fn) => addFx(new THREE.Group(), t, null, fn);

// ---------- 水的音效（用合成的，不用音檔）：浪、水花、漩渦、擲斧、汪洋、巨鯨；以及九雨的劍氣、水滴、引爆 ----------
// 鯨鳴：一聲又長又慢、會抖的低吟（先慢慢滑高，再拖長滑落），帶一點泛音與水下的回聲；最後接一小聲往上勾的尖鳴
function rgWhaleCall(delay) {
  const t = AC.currentTime + (delay || 0), out = AC.createGain(), lp = AC.createBiquadFilter(), dly = AC.createDelay(0.5), fb = AC.createGain(), wet = AC.createGain();
  lp.type = 'lowpass'; lp.frequency.value = 1400; lp.Q.value = 0.7; dly.delayTime.value = 0.21; fb.gain.value = 0.42; wet.gain.value = 0.5;
  out.connect(lp); lp.connect(sfxOut()); lp.connect(dly); dly.connect(fb); fb.connect(dly); dly.connect(wet); wet.connect(sfxOut());
  const voice = (type, mul, vol, t0, dur, f) => { const o = AC.createOscillator(), g = AC.createGain(), lfo = AC.createOscillator(), lg = AC.createGain(); o.type = type;
    o.frequency.setValueAtTime(f[0] * mul, t0); for (let i = 1; i < f.length; i++) o.frequency.exponentialRampToValueAtTime(f[i] * mul, t0 + dur * i / (f.length - 1));
    lfo.frequency.setValueAtTime(4.2, t0); lfo.frequency.linearRampToValueAtTime(6.5, t0 + dur); lg.gain.setValueAtTime(1.5 * mul, t0); lg.gain.linearRampToValueAtTime(9 * mul, t0 + dur * 0.7); lfo.connect(lg); lg.connect(o.frequency);   // 越到後面抖得越明顯
    g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + dur * 0.22); g.gain.setValueAtTime(vol, t0 + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0005, t0 + dur);
    o.connect(g); g.connect(out); o.start(t0); lfo.start(t0); o.stop(t0 + dur + 0.05); lfo.stop(t0 + dur + 0.05); };
  const moan = [150, 175, 250, 330, 345, 300, 215, 150, 118];
  voice('sine', 1, 0.11, t, 2.3, moan); voice('triangle', 2, 0.03, t, 2.3, moan); voice('sine', 3.01, 0.012, t, 2.3, moan);
  voice('sine', 1, 0.045, t + 2.05, 0.55, [330, 420, 640, 880]);
}
const RG_SND_GAP = { w_splash: 110, j_drop: 70, j_burst: 90 };
const _sfx15 = sfx;
sfx = function (k) {
  if (k[1] !== '_' || (k[0] !== 'w' && k[0] !== 'j')) return _sfx15(k);
  if (!AC || G.speed > 2 || !sndHere()) return;
  const now = performance.now(); if (now - (sfxLast[k] || 0) < (RG_SND_GAP[k] || 80)) return; sfxLast[k] = now;
  switch (k) {
    case 'w_wave': sNoise(0.5, 0.13, 1700, 260, 'lowpass', 0.6); sNoise(0.32, 0.05, 3200, 1100, 'bandpass', 0.8, 0.04); sTone('sine', 130, 55, 0.3, 0.12); break;   // 一道浪劈出去：低沉的水聲＋浪頭的白沫
    case 'w_splash': sNoise(0.2, 0.05, 2400, 650, 'bandpass', 0.9); sNoise(0.16, 0.04, 600, 180, 'lowpass', 0.5, 0.03); break;   // 小水花
    case 'w_whirl': sNoise(0.7, 0.10, 350, 1500, 'bandpass', 1.1); sNoise(0.6, 0.07, 1500, 500, 'bandpass', 1.1, 0.3); sTone('sine', 80, 150, 0.7, 0.10, 0, 0.1); break;   // 漩渦：由低轉高再落下的水流
    case 'w_throw': sNoise(0.55, 0.15, 1500, 180, 'lowpass', 0.5); sNoise(0.3, 0.06, 3000, 900, 'bandpass', 0.8, 0.02); sTone('sine', 150, 45, 0.4, 0.20); break;   // 一大團水砸出去
    case 'w_axe': for (let i = 0; i < 4; i++) sNoise(0.07, 0.07, 1300 + i * 120, 500, 'bandpass', 1.4, i * 0.075); sTone('triangle', 420, 240, 0.3, 0.02); break;   // 飛斧旋轉的呼呼聲
    case 'w_sea': sTone('sine', 62, 44, 2.6, 0.13, 0, 0.4); sNoise(2.6, 0.06, 320, 200, 'lowpass', 0.5); for (let i = 0; i < 12; i++) { const f = 260 + Math.random() * 520; sTone('sine', f, f * 1.7, 0.07, 0.025, 0.2 + i * 0.22 + Math.random() * 0.1, 0.005); } break;   // 地面化成汪洋：深處的低鳴＋冒泡
    case 'w_whale': sTone('sine', 72, 30, 1.3, 0.32); sNoise(1.3, 0.22, 950, 110, 'lowpass', 0.5); sNoise(0.9, 0.06, 3400, 1300, 'bandpass', 0.7, 0.05);
      rgWhaleCall(0.1); break;   // 巨鯨破水：轟然一聲＋一聲鯨鳴
    case 'w_slam': sTone('sine', 95, 34, 0.8, 0.26); sNoise(0.9, 0.18, 1200, 140, 'lowpass', 0.5); sNoise(0.5, 0.05, 2800, 900, 'bandpass', 0.8, 0.06); break;   // 巨鯨砸回海面
    case 'j_storm': for (let i = 0; i < 5; i++) { sNoise(0.09, 0.045, 3800 - i * 200, 1500, 'bandpass', 1.6, i * 0.06); sTone('triangle', 1700 - i * 90, 900, 0.07, 0.014, i * 0.06); } break;   // 一陣劍氣：連續幾下銳利的破空聲
    case 'j_dash': sNoise(0.26, 0.09, 500, 3000, 'bandpass', 0.9); sTone('sine', 300, 950, 0.22, 0.045); sNoise(0.2, 0.04, 2400, 700, 'bandpass', 0.8, 0.2); break;   // 突刺：由低到高的一聲，尾巴帶水花
    case 'j_ripple': sNoise(0.14, 0.06, 3600, 1400, 'bandpass', 1.4); [660, 784, 988, 1175, 1480].forEach((f, i) => sTone('sine', f, f * 1.35, 0.09, 0.03, 0.05 + i * 0.085, 0.004)); break;   // 一化二、二化四：一下破空聲接一串越來越高的水滴
    case 'j_drop': sTone('sine', 880, 1500, 0.07, 0.03, 0, 0.004); break;   // 疊上一點靈雨之氣：一滴水
    case 'j_burst': sTone('triangle', 1250, 420, 0.2, 0.05); sNoise(0.22, 0.07, 3200, 1100, 'bandpass', 1.0); sTone('sine', 190, 70, 0.22, 0.10); break;   // 引爆：清脆的一響＋四散的劍氣
  }
};

// ---------- 技能 ----------
Object.assign(SK, {
  rg_wave: { name: TR('狂浪斬'), icon: '🌊', max: 4, mana: [60, 65, 70, 75], cd: [8, 7, 6, 5], target: 'point', range: 9, clamp: true, aoe: 2.6, ai: 'line', anim: '2H_Melee_Attack_Slice',
    desc: L => TR`向前劈出一道又寬又短的浪（寬 5、長 9），穿透所有敵人，造成 ${RG.q(L)}＋80% 攻擊力的傷害，並緩速 35% 持續 2.5 秒。`,
    cast(h, L, x, z) { const r = RAW(h), a = dirTo(r, x, z, 9, true); r.face = r.faceT = a.ang;
      rgLater(0.18, () => { rgWave(r.x + a.nx * 0.8, r.z + a.nz * 0.8, a, 9, 2.6, 30, 2.6, e => { damage(h, e, RG.q(L) + getDmg(r) * 0.8, false); addBuff(e, { id: 'rgslow', dur: 2.5, ms: -0.35 }); rgSplash(e.x, e.z, 0.7); });
        if (rgAw(h, 'rg_wave')) rgPool(r.x + a.nx * 0.8, r.z + a.nz * 0.8, a, 9, 2.6);
        rgSplash(r.x + a.nx * 1.5, r.z + a.nz * 1.5, 1.2); G.shake = Math.max(G.shake, 0.3); sfx('slash'); sfx('w_wave'); }); } },
  rg_whirl: { name: TR('吞潮暗漩'), icon: '🌀', max: 4, mana: 70, cd: [13, 12, 11, 10], target: 'point', range: 5, clamp: true, aoe: 4.5, ai: 'line', demoRing: 3.2, demoRingAw: 6,
    desc: L => TR`從正前方開始逆時針揮斧一圈，斧頭掃到的敵人（4.5 範圍）受到 ${RG.w(L)}＋60% 攻擊力的傷害，並被水流捲著一起轉；轉回正前方時把牠們全部往前丟出去（暈眩 0.4 秒）。對首領只造成傷害。`,
    cast(h, L, x, z) { rgWhirl(h, L, x, z); } },
  rg_tide: { name: TR('狂浪不息'), icon: '🪓', max: 4, mana: [90, 100, 110, 120], cd: [18, 17, 16, 15], target: 'point', range: 11, clamp: true, aoe: 2, ai: 'line',
    desc: L => TR`一口氣打出三段：①擲出戰斧，沿途穿透造成 ${RG.e12(L)}＋50% 攻擊力的傷害並定身 1.2 秒；②戰斧飛回，再造成一次同樣的傷害，並把敵人往回拉 3 距離；③劈出一道長 11 的刀氣，把碰到的敵人推到盡頭，造成 ${RG.e3(L)}＋90% 攻擊力的傷害——離拉格納越近越痛（貼身 150%、最遠 75%，被拉到身後的敵人也算貼身）。施放期間無法操作。定身、拉、推對首領無效。`,
    cast(h, L, x, z) { rgTide(h, L, x, z); } },
  rg_whale: { name: TR('上古巨鯨'), icon: '🐋', max: 3, ult: true, mana: [200, 250, 300], cd: [90, 80, 70], target: 'point', range: 14, aoe: 7, ai: 'aoe', anim: 'Taunt',
    desc: L => TR`把指定區域（7 範圍）化為汪洋 3 秒：裡面的敵人不會受傷，但緩速 60%。3 秒後上古巨鯨衝出海面，對汪洋內所有敵人造成 ${RG.r(L)}＋200% 攻擊力的傷害並擊飛 1.5 秒（首領不會被擊飛）。`,
    cast(h, L, x, z) { rgWhale(h, L, x, z); } },
});
for (const k of ['rg_wave', 'rg_whirl', 'rg_tide', 'rg_whale']) SK[k].sc = 'str';

// W 吞潮暗漩：一圈逆時針的水流，把周圍的敵人捲起來甩到前方
function rgWhirl(hp, L, x, z) {
  const h = RAW(hp), a = dirTo(h, x, z, 5, true), R = 4.5, T = 0.62, TAU = Math.PI * 2, T0 = rgAw(h, 'rg_whirl') ? 0.5 : 0, R0 = 7, pulled = new Set(); h.face = h.faceT = a.ang;
  h.reqAnim = CLIPS['2H_Melee_Attack_Spinning'] ? '2H_Melee_Attack_Spinning' : '2H_Melee_Attack_Slice'; h.reqSpeed = 1.6;
  // 斧頭帶出的水流：水裹著斧頭，後面拖出一大片前粗後尖的水痕（越外圈拖得越長），整片跟著斧頭逆時針轉
  const g = new THREE.Group(), armG = new THREE.Group(), arm = new THREE.Mesh(RG_PLANE, rgMat(rgTex().streak, 1)), tip = new THREE.Sprite(glowMat(RG.foam, 0.9)), LEN = 2.3;
  arm.rotation.x = -Math.PI / 2; arm.scale.set(1.5, R, 1); arm.position.set(0, 1.05, R / 2); tip.position.set(0, 1.0, R * 0.95); tip.scale.set(2.2, 2.2, 1);
  const g1 = rgSweepGeo(28, 6), g2 = rgSweepGeo(28, 6), g3 = rgSweepGeo(28, 1), lo = new THREE.Mesh(g1, rgMat(rgTex().sweep, 0.55)), hi = new THREE.Mesh(g2, rgMat(rgTex().sweep, 1)), rim = new THREE.Mesh(g3, rgMat(rgTex().wall, 0.75));
  lo.position.y = 0.22; hi.position.y = 1.0; lo.frustumCulled = hi.frustumCulled = rim.frustumCulled = false; armG.add(lo, rim, hi, arm, tip); g.add(armG);
  const shape = (len, RR = R) => { rgSweepShape(g1, len * 1.12, 0.5, RR + 0.3, 0); rgSweepShape(g2, len, 0.8, RR, 0); rgSweepShape(g3, len * 0.8, 0, RR, 1.7); arm.scale.y = RR; arm.position.z = RR / 2; tip.position.z = RR * 0.95; }; shape(0.01);
  g.position.set(h.x, 0, h.z); scene.add(g);
  const carried = [], seen = new Set(), mine = new Set(enemiesInRadius(h.x, h.z, R)); let t = 0, acc = 0;   // mine：這一招要撈的敵人（出手時就在範圍內的＋覺醒第一圈吸過來的）。牠們中途被擠開一點也照樣撈走
  const done = () => { arm.visible = tip.visible = false; addFx(g, 0.4, (f, k) => { shape(LEN * (1 - 0.6 * k)); lo.material.opacity = 0.55 * (1 - k); hi.material.opacity = 1 - k; rim.material.opacity = 0.75 * (1 - k); }, () => { g1.dispose(); g2.dispose(); g3.dispose(); }); };   // 斧頭收回後，水痕收短、散掉
  sfx('w_whirl');
  h.action = { cancel() { scene.remove(g); disposeObj(g); for (const c of carried) if (c.e.mesh) c.e.mesh.position.y = 0; }, update(dt) { t += dt;
    if (t < T0) { const th0 = TAU * t / T0, ang0 = a.ang + th0; h.face = h.faceT = ang0; armG.rotation.y = ang0; shape(Math.min(LEN, th0 * 0.9 + 0.01), R0);   // 覺醒的第一圈：掃到的敵人被吸到身邊
      for (const e of enemiesInRadius(h.x, h.z, R0)) { if (pulled.has(e)) continue; let te = Math.atan2(e.x - h.x, e.z - h.z) - a.ang; te = ((te % TAU) + TAU) % TAU; if (th0 < te) continue; pulled.add(e); mine.add(e);
        const d = Math.hypot(e.x - h.x, e.z - h.z) || 1; if (d > 3 && rgShove(hp, e, h.x + (e.x - h.x) / d * 2.8, h.z + (e.z - h.z) / d * 2.8, 0.22, 0.4)) { stun(e, 0.8); fxBurst(e.x, 0.6, e.z, RG.foam, 3, 4, 0.2, 0.3); } }
      return false; }
    const k = Math.min(1, (t - T0) / T), th = TAU * k * k * (3 - 2 * k), ang = a.ang + th;   // th：斧頭已經轉過的角度（從正前方起算，逆時針）
    h.face = h.faceT = ang; armG.rotation.y = ang; shape(Math.min(LEN, th * 0.9 + 0.01));
    for (const e of enemiesInRadius(h.x, h.z, R + 3.5)) { if (seen.has(e) || (!mine.has(e) && Math.hypot(e.x - h.x, e.z - h.z) > R + e.radius)) continue; let te = Math.atan2(e.x - h.x, e.z - h.z) - a.ang; te = ((te % TAU) + TAU) % TAU; if (te > TAU - 0.25) te = 0;   // 一開始就在正前方的：馬上撥到
      if (th < te) continue; seen.add(e); damage(hp, e, RG.w(L) + getDmg(h) * 0.6, false); rgSplash(e.x, e.z, 0.6); sfx('slash');
      if (!e.boss) { e.rgM = null; carried.push({ e, r: clamp(Math.hypot(e.x - h.x, e.z - h.z), 2.2, R - 0.6), off: 0.12 + carried.length * 0.05 % 0.3 }); stun(e, T + T0 - t + 0.5); } }
    for (const c of carried) { const e = c.e; if (!e.alive) continue; const q = ang + c.off; e.x = h.x + Math.sin(q) * c.r; e.z = h.z + Math.cos(q) * c.r; if (e.mesh) e.mesh.position.y = 0.5 + 0.3 * Math.sin(t * 20 + c.off * 9); }   // 被水流帶著一起轉
    acc += dt; if (acc > 0.04) { acc = 0; fxBurst(h.x + Math.sin(ang) * R * 0.9, 0.8, h.z + Math.cos(ang) * R * 0.9, RG.foam, 2, 4, 0.2, 0.3); }
    if (k < 1) return false;
    done(); h.face = h.faceT = a.ang; const tx = h.x + a.nx * 5.5, tz = h.z + a.nz * 5.5; let n = 0;   // 轉回正前方：往前丟出去
    for (const c of carried) { if (!c.e.alive) continue; if (c.e.mesh) c.e.mesh.position.y = 0; if (rgShove(hp, c.e, tx + (Math.random() - 0.5) * 2.6, tz + (Math.random() - 0.5) * 2.6, 0.36, 2.4)) { stun(c.e, 0.4); n++; } }
    rgWave(h.x + a.nx * 1.2, h.z + a.nz * 1.2, a, 4.5, 1.6, 16, 1.8, null); if (n) rgLater(0.36, () => rgSplash(tx, tz, 1.6)); G.shake = Math.max(G.shake, 0.4); sfx('slash'); sfx('w_throw'); return true; } };
}

// E 狂浪不息：擲斧 → 飛回 → 劈出刀氣（按一次自動打完）
let _rgAxeGeo = null;
function rgAxeMesh(h) {   // 飛出去的那把雙面斧：直接複製他手上那一把（轉軸移到斧身中間，轉起來才像在飛）；找不到手上的斧頭時才用簡單的幾何形狀代替
  const g = new THREE.Group(), slot = h && h.char && h.char.bones && h.char.bones.handslotr, src = slot && (slot.children.find(o => o.isMesh && o.geometry && o.visible) || slot.children.find(o => o.isMesh && o.geometry && o.name === '2H_Axe'));
  if (src) { const c = src.clone(); if (!src.geometry.boundingBox) src.geometry.computeBoundingBox(); const bb = src.geometry.boundingBox, k = 1.12; c.visible = true; c.rotation.set(0, 0, 0); c.scale.setScalar(k); c.position.set(-(bb.min.x + bb.max.x) / 2 * k, -(bb.min.y + bb.max.y) / 2 * k, -(bb.min.z + bb.max.z) / 2 * k); g.add(c); }
  else { const steel = M(0xcfe6f5, 0x1a5a8a, { metalness: 0.7, roughness: 0.3 }), wood = M(0x5a3a1c); g.add(mk(GEO.cyl8, wood, 0, 0, 0, 0.07, 1.9, 0.07)); for (const s of [-1, 1]) { const b = mk(GEO.cyl, steel, s * 0.34, 0.62, 0, 0.5, 0.07, 0.5); b.rotation.x = Math.PI / 2; b.scale.set(0.5, 0.07, 0.62); g.add(b); } }
  const glow = new THREE.Sprite(glowMat(RG.col, 0.6)); glow.scale.set(2.6, 2.6, 1); g.add(glow); g.traverse(o => { if (o.isMesh) o.castShadow = false; }); return g;
}
function rgTide(hp, L, x, z) {
  const h = RAW(hp), a = dirTo(h, x, z, RG.LEN, true), LEN = RG.LEN, d12 = () => RG.e12(L) + getDmg(h) * 0.5; h.face = h.faceT = a.ang;
  const slot = h.char && h.char.bones && h.char.bones.handslotr, held = slot ? slot.children.filter(o => o.visible) : [];
  const axe = rgAxeMesh(h); axe.rotation.x = Math.PI / 2; scene.add(axe); for (const o of held) o.visible = false;
  const done = () => { scene.remove(axe); for (const o of held) o.visible = true; };
  let ph = 0, t = 0, hit = new Set(), slashed = false, acc = 0;
  const sweep = (px, pz, fn) => { for (const e of enemiesInRadius(px, pz, 1.9)) if (!hit.has(e)) { hit.add(e); fn(e); } };
  h.reqAnim = CLIPS.Throw ? 'Throw' : h.char.A.atk[0]; h.reqSpeed = 1.6; sfx('w_axe');
  h.action = { cancel() { done(); }, update(dt) { t += dt; h.face = h.faceT = a.ang;
    if (ph < 2) { const out = ph === 0, k = clamp((t - (out ? 0.1 : 0.08)) / 0.3, 0, 1), d = LEN * (out ? k : 1 - k), px = h.x + a.nx * d, pz = h.z + a.nz * d;
      axe.position.set(px, 1.5, pz); axe.rotation.z += dt * 30; acc += dt; if (acc > 0.05) { acc = 0; fxBurst(px, 1.2, pz, RG.col, 2, 3, 0.2, 0.3); }
      if (k > 0) sweep(px, pz, e => { damage(hp, e, d12(), false); rgSplash(e.x, e.z, 0.6);
        if (out) { if (!e.boss) stun(e, 1.2); } else rgShove(hp, e, e.x - a.nx * 3, e.z - a.nz * 3, 0.25, 0.5); });   // 回程：往回拉 3（原本就貼身的會被拉到身後）
      if (k >= 1) { ph++; t = 0; hit = new Set(); if (ph === 2) { done(); h.reqAnim = h.char.A.atk[0]; h.reqSpeed = 1.5; } else sfx('w_axe'); }
      return false; }
    if (!slashed && t >= 0.3) { slashed = true;   // 第三段：劈出刀氣，把碰到的敵人推到盡頭；越近越痛（身後的也算貼身）
      rgWave(h.x, h.z, a, LEN, 1.8, 55, 3.4, null);
      const got = [], crash = rgAw(h, 'rg_tide');
      for (const e of units) { if (!isFoe(e)) continue; const dx = e.x - h.x, dz = e.z - h.z, al = dx * a.nx + dz * a.nz, lat = dx * a.nz - dz * a.nx, dist = Math.hypot(dx, dz);
        if ((al >= 0 && al <= LEN + 1 && Math.abs(lat) < 2 + e.radius) || dist < 3.2 + e.radius) got.push({ e, al, lat }); }
      const bonus = crash ? 1 + 0.15 * Math.min(6, Math.max(0, got.filter(q => !q.e.boss).length - 1)) : 1;   // 驚濤拍岸：每多撞到一隻 +15%（最多 +90%）
      for (const { e, al, lat } of got) { const near = clamp(al, 0, LEN) / LEN; damage(hp, e, (RG.e3(L) + getDmg(h) * 0.9) * (1.5 - 0.75 * near) * bonus, false); rgSplash(e.x, e.z, 0.8);
        if (rgShove(hp, e, h.x + a.nx * LEN + a.nz * clamp(lat, -1.5, 1.5), h.z + a.nz * LEN - a.nx * clamp(lat, -1.5, 1.5), 0.42, 1.2) && crash) stun(e, 1.42); }
      if (crash && got.length > 1) rgLater(0.42, () => { const ex = h.x + a.nx * LEN, ez = h.z + a.nz * LEN; fxRing(ex, ez, 3.2, RG.foam, 0.5); fxPillar(ex, ez, RG.col, 1.6, 6, 0.5); fxBurst(ex, 1, ez, RG.foam, 24, 12, 0.3, 0.6); G.shake = Math.max(G.shake, 0.7); sfx('boom'); });
      rgLater(0.42, () => rgSplash(h.x + a.nx * LEN, h.z + a.nz * LEN, 2)); G.shake = Math.max(G.shake, 0.6); sfx('slash'); sfx('w_wave'); sfx('boom2'); }
    return t >= 0.62; } };
}

// R 上古巨鯨：汪洋 → 巨鯨衝出
let _rgWhaleProto = null;
// 沿著 Z 軸一節一節接起來的曲面：每一節 [z, 半寬, 上半高, 下半高, 中心高度, 方正程度]（方正程度 2＝橢圓，越大越接近方形）。頂點顏色由 col(頂點位置, 上下位置 -1～1) 決定
function rgLoft(secs, col, N = 16) { const pos = [], colr = [], idx = [], c = new THREE.Color();
  secs.forEach(([z, w, ht, hb, y, n]) => { for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, cs = Math.cos(a), sn = Math.sin(a), e = 2 / (n || 2), px = w * Math.sign(cs) * Math.pow(Math.abs(cs), e), v = Math.sign(sn) * Math.pow(Math.abs(sn), e), py = y + v * (sn >= 0 ? ht : hb);
      pos.push(px, py, z); col(c, px, py, z, v); colr.push(c.r, c.g, c.b); } });
  for (let s = 0; s < secs.length - 1; s++) for (let i = 0; i < N; i++) { const a = s * N + i, b = s * N + (i + 1) % N, d = a + N, e = b + N; idx.push(a, d, b, b, d, e); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
function rgWhaleModel() {   // 兇狠的上古巨鯨（抹香鯨的輪廓）：巨大方正的頭與身體是同一張連續的皮，下顎細長垂開、兩排利牙，眼睛發紅光，背上有骨刺與折斷的魚叉。鼻尖朝 +Z
  if (_rgWhaleProto) return _rgWhaleProto.clone();
  const g = new THREE.Group(), DARK = new THREE.Color(0x070f1b), HIDE = new THREE.Color(0x12263c), PALE = new THREE.Color(0x8a9fad), tmp = new THREE.Color();
  // 背黑、側面深藍、肚子灰白，交界處帶一點斑駁
  const skinCol = (c, x, y, z, v) => { const n = 0.5 + 0.5 * Math.sin(z * 1.7 + x * 2.3) * Math.sin(z * 0.6 - y * 1.9), k = clamp((v + 0.62 + 0.18 * (n - 0.5)) / 0.4, 0, 1); c.copy(PALE).lerp(HIDE, k); if (v > 0.25) c.lerp(DARK, clamp((v - 0.25) / 0.5, 0, 1)); c.multiplyScalar(0.96 + 0.08 * n); };
  const skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, side: THREE.DoubleSide }), tooth = M(0xfbf6e6, 0x50483a), scar = M(0xc4d4de, 0x20282e), mouth = M(0x23040a, 0, { roughness: 1 }), bone = M(0xd8d2c0, 0x2a2820), wood = M(0x5a3a1c), iron = M(0x8f9aa2, 0, { metalness: 0.7, roughness: 0.4 }), eye = new THREE.MeshBasicMaterial({ color: 0xff2a10 }), dark = M(0x070f1b, 0, { roughness: 0.95 });
  // 身體＋頭（一張皮）：尾柄 → 身體 → 方正的巨頭；頭的下緣是平的（上顎）
  const hull = new THREE.Mesh(rgLoft([[-11.8, 0.12, 0.16, 0.16, 0.5, 2], [-10.6, 0.45, 0.6, 0.55, 0.42, 2], [-8.4, 0.95, 1.15, 1.0, 0.3, 2], [-5.6, 1.7, 1.85, 1.65, 0.15, 2], [-2.6, 2.3, 2.3, 2.1, 0.05, 2.1], [0.2, 2.6, 2.5, 2.25, 0.05, 2.3], [2.4, 2.65, 2.55, 2.0, 0.15, 2.8],
    [4.0, 2.6, 2.6, 1.55, 0.3, 3.4], [6.0, 2.5, 2.55, 1.5, 0.42, 3.8], [7.6, 2.35, 2.4, 1.45, 0.5, 3.6], [8.5, 2.0, 2.0, 1.25, 0.52, 3], [9.0, 1.2, 1.2, 0.8, 0.5, 2.4], [9.15, 0.1, 0.1, 0.1, 0.5, 2]], skinCol), skin); g.add(hull);
  // 下顎：同一張皮的做法，從喉嚨往前伸、往下垂開
  const jaw = new THREE.Group(); jaw.position.set(0, -1.3, 2.3); jaw.rotation.x = 0.46;
  jaw.add(new THREE.Mesh(rgLoft([[-0.6, 1.9, 0.3, 0.9, -0.2, 2.6], [0.6, 1.75, 0.2, 0.75, -0.05, 3], [2.6, 1.45, 0.14, 0.6, 0, 3.2], [4.6, 1.15, 0.12, 0.5, 0, 3.2], [6.0, 0.85, 0.1, 0.42, 0, 3], [6.5, 0.4, 0.08, 0.25, 0, 2.4], [6.6, 0.05, 0.05, 0.05, 0, 2]], (c, x, y, z, v) => { skinCol(c, x, y, z, v > 0 ? 0.1 : v * 0.9 - 0.05); }), skin));
  jaw.add(mk(GEO.box, mouth, 0, 0.12, 3.0, 2.2, 0.06, 5.6));   // 嘴裡（暗紅）
  for (let i = 0; i < 12; i++) for (const s of [-1, 1]) { const w = 1.5 - i * 0.06; jaw.add(mk(GEO.cone6, tooth, s * (w - 0.22), 0.55, 0.5 + i * 0.5, 0.18, 1.0 - (i % 3) * 0.2, 0.18)); }
  for (let i = 0; i < 3; i++) jaw.add(mk(GEO.cone6, tooth, -0.4 + i * 0.4, 0.5, 6.2, 0.16, 0.85, 0.16)); g.add(jaw);
  g.add(mk(GEO.box, mouth, 0, -0.98, 4.9, 2.4, 0.08, 5.0));   // 上顎內側
  for (let i = 0; i < 12; i++) for (const s of [-1, 1]) { const tt = mk(GEO.cone6, tooth, s * (1.6 - (i > 9 ? (i - 9) * 0.25 : 0)), -1.45, 2.9 + i * 0.5, 0.2, 0.9 - (i % 2) * 0.25, 0.2); tt.rotation.x = Math.PI; g.add(tt); }
  for (let i = 0; i < 5; i++) { const tt = mk(GEO.cone6, tooth, -0.8 + i * 0.4, -1.4, 8.4, 0.18, 0.8, 0.18); tt.rotation.x = Math.PI; g.add(tt); }
  // 眼：皮上的一道凹槽裡發紅光，上方一塊壓低的眉骨
  for (const s of [-1, 1]) { const brow = mk(GEO.sph, dark, s * 2.5, 0.75, 4.7, 0.3, 0.3, 1.2); brow.rotation.z = s * 0.5; g.add(brow, mk(GEO.sphLow, mouth, s * 2.56, 0.3, 4.7, 0.12, 0.3, 0.6), mk(GEO.sphLow, eye, s * 2.62, 0.3, 4.75, 0.1, 0.15, 0.34));
    const gl = new THREE.Sprite(glowMat(0xff2a10, 0.95)); gl.position.set(s * 3.0, 0.3, 4.75); gl.scale.set(2.2, 1.5, 1); g.add(gl); }
  for (const [x, y, z, rx, len] of [[2.62, 1.3, 2.4, 0.45, 3.0], [2.56, -0.3, 6.2, -0.3, 2.2], [-2.62, 1.0, 1.6, 0.3, 2.6], [-2.52, 1.5, 6.4, -0.45, 1.8], [2.3, 0.6, -2.0, 0.5, 2.4], [-2.0, 0.9, -4.0, -0.4, 2.0]]) { const sc = mk(GEO.box, scar, x, y, z, 0.06, 0.12, len); sc.rotation.x = rx; g.add(sc); }   // 舊傷
  for (const [x, z, ry, len] of [[0.9, 5.2, 0.5, 3.0], [-1.1, 6.8, -0.4, 2.0], [0.3, 2.0, -0.2, 2.4]]) { const sc = mk(GEO.box, scar, x, 2.92 - Math.abs(x) * 0.12, z, 0.12, 0.06, len); sc.rotation.y = ry; g.add(sc); }
  for (let i = 0; i < 7; i++) { const sp = mk(GEO.cone6, bone, 0, 2.5 - i * 0.2, 0.6 - i * 1.3, 0.3, 1.5 - i * 0.14, 0.3); sp.rotation.x = -0.55; g.add(sp); }   // 背上的骨刺
  for (const [x, y, z, rx, rz] of [[1.2, 2.1, -1.4, -0.5, -0.5], [-1.5, 1.8, -3.2, -0.2, 0.7], [0.9, 1.7, -5.0, -0.9, -0.3]]) { const hp = new THREE.Group(); hp.position.set(x, y, z); hp.rotation.set(rx, 0, rz); hp.add(mk(GEO.cyl8, wood, 0, 1.0, 0, 0.07, 2.0, 0.07), mk(GEO.cone6, iron, 0, -0.05, 0, 0.14, 0.4, 0.14)); g.add(hp); }   // 折斷的魚叉
  // 胸鰭與尾鰭（也用同一張皮的做法，扁扁的一片）
  const finGeo = rgLoft([[-1.6, 0.05, 0.05, 0.05, 0, 2], [-1.2, 0.55, 0.12, 0.1, 0, 2], [0, 0.9, 0.16, 0.12, 0, 2], [1.2, 0.6, 0.12, 0.1, 0, 2], [1.7, 0.05, 0.05, 0.05, 0, 2]], (c, x, y, z, v) => skinCol(c, x, y, z, 0.6), 10);
  for (const s of [-1, 1]) { const fin = new THREE.Mesh(finGeo, skin); fin.position.set(s * 2.9, -1.2, 0.0); fin.rotation.set(0.2, s * 2.05, s * 0.5); fin.scale.set(1.3, 1, 1.5); g.add(fin);
    const fl = new THREE.Mesh(finGeo, skin); fl.position.set(s * 1.7, 0.5, -12.2); fl.rotation.set(0, s * 0.95, 0); fl.scale.set(1.5, 1, 1.7); g.add(fl); }
  for (let i = 0; i < 9; i++) g.add(mk(GEO.sphLow, bone, (i % 2 ? 1 : -1) * 2.55, 0.9 + Math.cos(i * 1.7) * 0.9, 5.2 + (i % 5) * 0.7, 0.12, 0.15, 0.15));   // 藤壺
  g.traverse(o => { if (o.isMesh) o.castShadow = false; }); _rgWhaleProto = g; return g.clone();
}
function rgWhale(hp, L, x, z) {
  const h = RAW(hp), sig = !!(h.flags && h.flags.ragnar), aw = typeof awOn === 'function' && awOn(h, 'rg_whale'), R = 7 * (sig ? 1.25 : 1) * (aw ? 1.3 : 1), ang = Math.atan2(x - h.x, z - h.z);
  // 水下的黑影是巨鯨的頭頂（牠是頭朝上直直衝出來的）：左右寬、前後窄；圓盤躺平後 rotation.z＝ang 才會對準施放方向
  // 汪洋：深色的海面、一圈圈往外的浪、邊緣的白沫；最後一秒水下浮現巨鯨的黑影
  const sea = new THREE.Group(), water = new THREE.Mesh(DISC_GEO, new THREE.MeshBasicMaterial({ color: RG.deep, transparent: true, opacity: 0, depthWrite: false })), shade = new THREE.Mesh(DISC_GEO, new THREE.MeshBasicMaterial({ color: 0x020812, transparent: true, opacity: 0, depthWrite: false }));
  water.rotation.x = shade.rotation.x = -Math.PI / 2; shade.renderOrder = 1; water.scale.setScalar(R); water.position.y = 0.13; shade.position.y = 0.15; sea.add(water, shade);
  const rip = []; for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(RING_GEO, fxMat(i % 2 ? RG.foam : RG.col, 0.6)); m.rotation.x = -Math.PI / 2; m.position.y = 0.17; sea.add(m); rip.push(m); }
  const edge = new THREE.Mesh(RING_GEO, fxMat(RG.foam, 0.8)); edge.rotation.x = -Math.PI / 2; edge.position.y = 0.19; edge.scale.setScalar(R); sea.add(edge);
  sea.position.set(x, 0, z); let acc = 0; const T = 3;
  const tick = dt => { acc += dt; if (acc < 0.2) return; acc = 0; for (const e of enemiesInRadius(x, z, R)) { addBuff(e, { id: 'rgsea', dur: 0.45, ms: -0.6 });
      if (sig && !e.boss) { const d = Math.hypot(e.x - x, e.z - z); if (d > 1.2) { e.x += (x - e.x) / d * 0.22; e.z += (z - e.z) / d * 0.22; } }   // 怒浪之牙：往汪洋中心拉
      if (Math.random() < 0.3) fxBurst(e.x, 0.3, e.z, RG.foam, 2, 2, 0.16, 0.3); } };
  const breach = (mult, again) => {
    for (const e of enemiesInRadius(x, z, R)) { damage(hp, e, (RG.r(L) + getDmg(h) * 2) * mult, false); if (!e.boss) { stun(e, 1.5); let dx = e.x - x, dz = e.z - z, d = Math.hypot(dx, dz); if (d < 0.3) { const q = Math.random() * 6.28; dx = Math.sin(q); dz = Math.cos(q); d = 1; }
        e.face = e.faceT = Math.atan2(-dx, -dz); rgShove(null, e, e.x, e.z, 1.15, 4.6 + Math.random() * 1.8, 1); } }   // 被巨鯨撞飛：面朝巨鯨、在空中後翻一圈，落回原地
    const w = rgWhaleModel(), s = R / 7 * 1.15; w.scale.setScalar(s); w.rotation.order = 'YXZ'; w.rotation.y = ang;
    addFx(w, 1.9, (f, k) => { const up = Math.sin(Math.PI * Math.pow(k, 0.85)), sink = Math.pow(Math.max(0, (k - 0.72) / 0.28), 2) * 9 * s;   // 破水而出、往前倒回海裡；最後整隻沉下去
      w.position.set(x + Math.sin(ang) * (k - 0.35) * 7 * s, -9.5 * s + 16 * s * up - sink, z + Math.cos(ang) * (k - 0.35) * 7 * s); w.rotation.x = -1.45 + 2.3 * k * k; w.rotation.z = Math.sin(k * 3) * 0.15; });
    fxPillar(x, z, RG.col, R * 0.3, 12, 0.6); fxRing(x, z, R, RG.foam, 0.9); fxRing(x, z, R * 1.3, RG.col, 1.1); fxBurst(x, 1, z, RG.foam, 46, 20, 0.34, 1.0); fxBurst(x, 2, z, RG.col, 36, 14, 0.4, 1.2);   // 水花別太亮，不然會把巨鯨整隻蓋掉
    for (let i = 0; i < 8; i++) rgLater(i * 0.04, () => rgSplash(x + Math.cos(i * 0.785) * R * 0.8, z + Math.sin(i * 0.785) * R * 0.8, 1.1));
    rgLater(1.45, () => { const ix = x + Math.sin(ang) * R * 0.7, iz = z + Math.cos(ang) * R * 0.7; for (const da of [0, 1.25, -1.25]) rgWave(ix, iz, { nx: Math.sin(ang + da), nz: Math.cos(ang + da) }, R * 0.85, R * 0.36, 13, R * 0.5, null);
      fxBurst(ix, 1.5, iz, RG.foam, 40, 18, 0.3, 0.9); fxRing(x, z, R * 1.1, RG.foam, 0.8); fxBurst(x, 0.6, z, RG.foam, 60, 16, 0.5, 1.0); G.shake = Math.max(G.shake, 0.7); sfx('w_slam'); if (again) again(); });   // 砸回海面
    G.shake = Math.max(G.shake, 1); sfx('w_whale'); sfx('boom2'); };
  addFx(sea, T + (aw ? 3.6 : 0) + 0.7, (f, k, dt) => { const t = f.t, life = T + (aw ? 3.6 : 0), on = Math.min(1, t / 0.35) * (t > life ? Math.max(0, 1 - (t - life) / 0.7) : 1);
    water.material.opacity = 0.82 * on; edge.material.opacity = 0.75 * on * (0.75 + 0.25 * Math.sin(t * 6)); edge.scale.setScalar(R * (1 + 0.012 * Math.sin(t * 5)));
    rip.forEach((m, i) => { const q = (t * 0.55 + i / 4) % 1; m.scale.setScalar(R * (0.1 + 0.9 * q)); m.material.opacity = 0.5 * on * (1 - q); });
    const sk = clamp((t - (T - 1.1)) / 1.1, 0, 1) * (t < T ? 1 : 0); shade.scale.set(R * 0.54 * (0.4 + 0.6 * sk), R * 0.36 * (0.4 + 0.6 * sk), 1); shade.rotation.z = ang; shade.material.opacity = 0.7 * sk;
    if (t < life) tick(dt || 0.016);
    if (!f.b1 && t >= T) { f.b1 = 1; breach(1, aw ? () => { for (const e of enemiesInRadius(x, z, R)) damage(hp, e, (RG.r(L) + getDmg(h) * 2) * 0.5, false); } : null); } });
  fxRing(x, z, R, RG.col, 0.8); rgSplash(x, z, 2); sfx('w_sea');
}

// ---------- 專屬武器：怒浪之牙 ----------
sig('ragnar', { name: TR('怒浪之牙'), icon: '🪓', comps: ['flameblade'], recipe: 680, stats: { dmg: 58, str: 46 }, flags: { ragnar: 1 },
  note: TR('【普攻】每第三下劈出一道小浪：穿透，70% 攻擊力，緩速 20% 持續 1.5 秒。<br>【破陣】被拉格納甩、拉、推過的敵人，3 秒內受到的所有傷害 +15%。<br>【上古巨鯨】汪洋範圍 +25%，緩速期間持續把敵人往中心拉。') });
Object.assign(SIG_FLAG_SK, { ragnar: ['rg_whale', () => TR('汪洋範圍 +25%，並把敵人往中心拉')] });
const _attackHitRg = attackHit;
attackHit = function (u, t) { _attackHitRg(u, t);
  if (!isRagnar(u) || !u.flags || !u.flags.ragnar || !t) return; u.rgN = (u.rgN || 0) + 1; if (u.rgN % 3) return;
  const a = dirTo(u, t.x, t.z, 7, true); rgWave(u.x, u.z, a, 7, 1.5, 34, 1.5, e => { damage(u, e, getDmg(u) * 0.7, false); addBuff(e, { id: 'rgslow2', dur: 1.5, ms: -0.2 }); }); };

// ---------- 外型：現有的野蠻人體型，海藍配色；牛角鐵盔、紅色的辮子鬍 ----------
Object.assign(HERO_LOOK, { ragnar: { base: 'Barbarian', skin: 'ragnar', recolor: { hue: 150, sat: 0.9, lit: 0.9 }, show: ['2H_Axe'], holdMul: 0xcfe9ff, anims: { idle: '2H_Melee_Idle', atk: ['2H_Melee_Attack_Chop', '2H_Melee_Attack_Slice'], cast: 'Taunt' } } });
Object.assign(HERO_PARTS, {
  ragnar(b) { const steel = M(0x9fb0bd, 0x10202c, { metalness: 0.75, roughness: 0.35 }), dark = M(0x4a5863, 0, { metalness: 0.6, roughness: 0.5 }), horn = M(0xe9dfc6, 0x2a2416, { roughness: 0.6 }), beard = M(0x8e2412, 0, { roughness: 0.7 }), ring = M(0xffd24a, 0x805010, { metalness: 0.7, roughness: 0.3 });
    b.head.add(mk(GEO.sph, steel, 0, 0.84, -0.02, 0.57, 0.42, 0.58)); const rim = mk(GEO.torus, dark, 0, 0.72, 0, 0.56, 0.56, 0.9); rim.rotation.x = Math.PI / 2; b.head.add(rim);
    b.head.add(mk(GEO.box, dark, 0, 0.6, 0.53, 0.09, 0.34, 0.06), mk(GEO.box, dark, 0, 0.98, 0, 0.1, 0.34, 1.1));   // 護鼻與盔脊
    for (const s of [-1, 1]) { const h1 = mk(GEO.cone6, horn, s * 0.66, 0.98, 0, 0.15, 0.5, 0.15); h1.rotation.z = -s * 1.15; const h2 = mk(GEO.cone6, horn, s * 0.9, 1.3, 0, 0.1, 0.46, 0.1); h2.rotation.z = -s * 0.3; b.head.add(h1, h2, mk(GEO.sphLow, dark, s * 0.5, 0.9, 0, 0.17, 0.17, 0.17)); }   // 牛角
    b.head.add(mk(GEO.sph, beard, 0, 0.1, 0.34, 0.3, 0.2, 0.17));   // 下巴的鬍子（不蓋住臉）
    for (const s of [-1, 1]) { hairTube(b, beard, t => [s * (0.12 + 0.02 * Math.sin(t * 9)), 0.02 - 0.5 * t, 0.42 + 0.05 * t], 0.07, 0.04, 14); const rg = mk(GEO.torus, ring, s * 0.13, -0.4, 0.46, 0.05, 0.05, 1.6); rg.rotation.x = Math.PI / 2; b.head.add(rg); } },
});

// ---------- 共用的掛鉤 ----------
// ---------- 電腦隊友怎麼用拉格納的招（玩家自己操作時不會用到）----------
// 想法：推人、甩人一律往「遠離世界樹」的方向（不要把怪送到家門口）；W 把身邊的怪撈成一堆 → E 再推成一團 → R 開在怪最多的地方 → Q 補緩速
const rgCan = (h, slot) => { const sk = SK[slotSkill(h, slot)], L = slotLv(h, slot); return L > 0 && h.cds[slot] <= 0 && h.mp >= lvOf(sk.mana, L); };
// 沿方向 (nx,nz) 的長條裡有幾隻（len 長、half 半寬）；首領算 3 隻、菁英算 2 隻
function rgLane(h, foes, nx, nz, len, half) { let n = 0; for (const e of foes) { const dx = e.x - h.x, dz = e.z - h.z, al = dx * nx + dz * nz; if (al < -0.5 || al > len + e.radius) continue; if (Math.abs(dx * nz - dz * nx) < half + e.radius) n += e.boss ? 3 : e.elite ? 2 : 1; } return n; }
function rgBestLane(h, foes, len, half, away) { let best = null, bs = 0; for (const e of foes) { const dx = e.x - h.x, dz = e.z - h.z, d = Math.hypot(dx, dz); if (d < 0.5 || d > len + 1) continue; const nx = dx / d, nz = dz / d;
    if (away && nx * away.x + nz * away.z < -0.25) continue;   // 這個方向會把怪推向世界樹：不要
    const n = rgLane(h, foes, nx, nz, len, half); if (n > bs) { bs = n; best = { x: h.x + nx * Math.min(d, len), z: h.z + nz * Math.min(d, len), n }; } } return best; }
function rgAi(h, foes) {
  if (!foes.length) return; const cnt = r => foes.filter(e => dist(h, e) < r + e.radius).length, big = foes.some(e => e.boss), tough = big || foes.some(e => e.elite);
  let ax = h.x - CORE_POS.x, az = h.z - CORE_POS.z; const al = Math.hypot(ax, az); const away = al > 3 ? { x: ax / al, z: az / al } : null;
  // R：開在怪最多的地方（7 範圍內至少 5 隻；有首領或菁英時 3 隻）
  if (rgCan(h, 3)) { let at = null, bs = 0; for (const e of foes) { if (dist(h, e) > 15) continue; let n = e.boss ? 3 : 0; for (const o of foes) if (dist(e, o) < 7) n++; if (n > bs) { bs = n; at = e; } }
    if (at && bs >= (tough ? 4 : 5) && !tryCast(h, 3, at.x, at.z)) return; }
  // W：身邊至少 2 隻（覺醒：7 範圍內至少 3 隻）就撈起來，往遠離世界樹的方向丟
  if (rgCan(h, 1) && (cnt(4.5) >= 2 || (rgAw(h, 'rg_whirl') && cnt(7) >= 3))) { const d = away || { x: Math.sin(h.face), z: Math.cos(h.face) }; if (!tryCast(h, 1, h.x + d.x * 4, h.z + d.z * 4)) return; }
  // E：一條線上至少 2 隻（或有首領、菁英）
  if (rgCan(h, 2)) { const b = rgBestLane(h, foes, 11, 2, away); if (b && b.n >= 2 && !tryCast(h, 2, b.x, b.z)) return; }
  // Q：又寬又短的浪，前面至少 2 隻；魔力還夠多時 1 隻也放
  if (rgCan(h, 0)) { const b = rgBestLane(h, foes, 9, 2.6, null); if (b && (b.n >= 2 || h.mp > h.maxMp * 0.6) && !tryCast(h, 0, b.x, b.z)) return; }
}
const _aiCast15 = aiCast;
aiCast = function (h, foes) { if (h.key === 'ragnar') return rgAi(h, foes); return _aiCast15(h, foes); };
const _update15 = update;
update = function (dt) { _update15(dt); if (RG_MOVE.length) rgMoveTick(dt); };
const _resetWorld15 = resetWorld;
resetWorld = function () {
  // 清場前先把施放到一半的招式收掉（例如技能展示中途切換技能或英雄）：這類招式的特效是自己掛在場景上的，不收掉會留在原地
  for (const h of new Set((G.heroes || []).concat(units.filter(u => u.kind === 'hero')))) { if (h.action && h.action.cancel) { try { h.action.cancel(); } catch (e) {} } h.action = null; }
  RG_MOVE.length = 0; RG_POOLS.length = 0; return _resetWorld15.apply(this, arguments); };
