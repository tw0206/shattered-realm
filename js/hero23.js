'use strict';
// ================= 第 23 位英雄：紫雷道人·刑無私（改版《天興四俠》）=================
// 設計稿：下一版_天興四俠_設計稿.md。這支在 hero22.js 之後載入。
// 核心：刀刀都重。E 掛「雷印」（暴擊傷害 +25%）→ 專屬武器讓放完技能的下一刀必暴擊 → W 雷體每刀縮短 Q 冷卻 → Q 突斬再觸發下一刀必暴擊。
// R 九雷震八荒：前八道雷隨機劈周圍，第九道「審判之雷」劈整張地圖（真實傷害），前八雷打到越多隻越痛。雷是紫色（玄霄的雷是黃白色）。

// ---------- 資料 ----------
HEROES.xingwusi = { name: TR('紫雷道人·刑無私'), short: TR('刑'), realm: TR('蒼玄'), role: TR('刀客・近戰'), color: '#8a5cd6',
  desc: TR('天興門年輕一輩的大弟子，為人穩重、重視紀律，主修刀法，一刀下去雷霆萬鈞。沒有人知道他的出身——他自己也從不提起。先掛雷印、再放技能，下一刀必定暴擊。'),
  base: { hp: 620, mp: 280, dmg: 35, armor: 2.5, atkInt: 1.2, range: 1.8, speed: 5.4, hpReg: 1.8, mpReg: 1.0 }, grow: { hp: 66, mp: 22, dmg: 4.1, armor: 0.45 },
  skills: ['xw_dash', 'xw_body', 'xw_blade', 'xw_nine'], build: ['blade', 'gloves', 'boots', 'stormblades', 'reaper', 'gem', 'bulwark', 'godslayer', 'book_blink'] };
Object.assign(HERO_ATTR, { xingwusi: { pri: 'agi', str: [20, 2.1], agi: [24, 2.8], int: [15, 1.5] } });
HEROES.xingwusi.attr = HERO_ATTR.xingwusi; HEROES.xingwusi.pri = 'agi'; HERO_KEYS.push('xingwusi');

// 要調整強度改這裡
const XW = {
  qRange: 10, qR: 3, qCore: 1.5, qStun: 1, q: L => 80 + 60 * L, qT: L => 60 + 40 * L, qAwT: 3,          // Q 怒雷轟頂：最遠、天雷範圍、正中間範圍、暈幾秒、突斬傷害（＋60% 攻擊力）、天雷傷害（＋40% 攻擊力）；覺醒幾秒內可再斬
  wT: 6, wIas: L => 0.2 + 0.1 * L, wMs: 0.15, wN: 3, wChain: 0.4, wR: 5, wCdr: 1, wAwT: 9, wAwN: 5,   // W 驚雷萬鈞：持續、攻速、移速、彈幾隻、彈跳傷害（普攻的幾成）、彈跳距離、每刀減 Q 冷卻幾秒；覺醒
  eLen: 7, eHalf: 0.61, eN: 3, eAwN: 5, e: L => 70 + 55 * L, eKnock: 2.2, markT: 4, markCrit: 1.25, markAwTaken: 1.1,   // E 狂雷破雲：長、扇形半角（約 70 度）、刀芒數、傷害（＋50% 攻擊力）、擊退；雷印
  rR: 12, rN: 8, rAwN: 12, rGap: 0.25, r: L => 120 + 80 * L, rLift: 0.6, r9: L => 100 + 100 * L, r9Per: 0.05, r9Max: 0.5, r9R: 6, r9Stun: 2,   // R 九雷震八荒
  rAwSeaT: 4, rAwSeaR: 6, rAwSea: L => 30 + 20 * L, rAwSlow: 0.3,                                        // R 覺醒「十方雷獄」：雷海
  sigR: 2.5, sigMul: 0.6,                                                                                // 專屬武器：雷爆範圍、傷害（攻擊力的幾成）
};
const isXw = u => !!u && u.kind === 'hero' && u.key === 'xingwusi';
const XW_PURPLE = 0x8a3cff, XW_CORE = 0xd8b8ff, XW_DEEP = 0x5a1ac8;
const XW_SK = ['xw_dash', 'xw_body', 'xw_blade', 'xw_nine'];

// ---------- 共用特效：一道曲折的紫色閃電 ----------
function xwBolt(x0, y0, z0, x1, y1, z1, col, dur, w, seg) {
  if (FX.length > 230) return; seg = seg || 7; const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, len = Math.hypot(dx, dy, dz) || 1, j = Math.min(0.9, len * 0.08);
  let px = x0, py = y0, pz = z0;
  for (let i = 1; i <= seg; i++) { const k = i / seg, last = i === seg; const nx = x0 + dx * k + (last ? 0 : rand(-j, j)), ny = y0 + dy * k + (last ? 0 : rand(-j, j) * 0.5), nz = z0 + dz * k + (last ? 0 : rand(-j, j));
    fxBeam(V3(px, py, pz), V3(nx, ny, nz), col || XW_PURPLE, dur || 0.22, w || 0.1); px = nx; py = ny; pz = nz; }
}
// 從天上劈下來的一道雷：一道粗的主幹＋一道細的白芯＋落點一圈電光
function xwStrike(x, z, big) { const H = big ? 30 : 22;
  xwBolt(x + rand(-1.5, 1.5), H, z + rand(-1.5, 1.5), x, 0.3, z, XW_PURPLE, big ? 0.32 : 0.24, big ? 0.32 : 0.18, 9);
  xwBolt(x + rand(-0.8, 0.8), H, z + rand(-0.8, 0.8), x, 0.3, z, XW_CORE, big ? 0.22 : 0.16, big ? 0.12 : 0.07, 9);
  fxRing(x, z, big ? 3 : 1.8, XW_PURPLE, 0.35); if (FX.length < 220) fxBurst(x, 0.5, z, XW_CORE, big ? 14 : 7, big ? 8 : 5, 0.16, 0.35); }
// 擊飛：被雷劈起來，在空中一下再落地（首領不會被擊飛）
const XW_LIFT = [];
function xwLift(e, t) { if (!e.alive || e.boss || e.kind === 'tower' || e.kind === 'core') return; stun(e, t); e.xwLift = { t: 0, dur: t }; if (!XW_LIFT.includes(e)) XW_LIFT.push(e); }
// 真實傷害：不吃護甲、不吃魔抗
function xwTrue(src, t, amt) { const mr = t.magicRes; t.magicRes = 0; const r = damage(src, t, amt, true); t.magicRes = mr; return r; }
// 雷印：頭上一個紫色的雷字符
function xwMark(h, t) { if (!t.alive) return; const aw = rgAw(h, 'xw_blade'), s = t.mesh.scale.y || 1;
  const m = mk(GEO.octa, fxMat(XW_PURPLE, 0.9), 0, (t.height + 0.7) / s, 0, 0.22 / s, 0.34 / s, 0.06 / s); m.castShadow = false;
  addBuff(t, { id: 'xwMark', dur: XW.markT, mesh: m, spin: 4, taken: aw ? XW.markAwTaken : 1 }); }
const xwMarked = t => !!(t && t.buffs && t.buffs.length && t.buffs.some(b => b.id === 'xwMark'));

// ---------- Q 神皇令・怒雷轟頂：瞬身突斬，落點劈下天雷 ----------
function xwDash(hp, L, x, z) {
  const h = RAW(hp), aw = rgAw(h, 'xw_dash'), a = dirTo(h, x, z, XW.qRange), x0 = h.x, z0 = h.z;
  // 覺醒：第一斬之後 3 秒內可以免費再斬一次（第二斬不再給機會）
  if (aw) { if (h.xwRe && G.t < h.xwRe.t) { h.cds[0] = h.xwRe.cd; h.mp += lvOf(SK.xw_dash.mana, L); h.xwRe = null; }
    else { h.xwRe = { t: G.t + XW.qAwT, cd: h.cds[0] }; h.cds[0] = 0; } }
  const x1 = clamp(x0 + a.nx * a.d, -MAP + 2, MAP - 2), z1 = clamp(z0 + a.nz * a.d, -MAP + 2, MAP - 2);
  // 路上碰到的敵人：突斬
  const len = Math.hypot(x1 - x0, z1 - z0); for (const e of units) { if (!isFoe(e)) continue; const ex = e.x - x0, ez = e.z - z0, al = ex * a.nx + ez * a.nz; if (al < -0.5 || al > len + 0.5 || Math.abs(ex * a.nz - ez * a.nx) > 1.3 + e.radius) continue;
    damage(hp, e, XW.q(L) + 0.6 * getDmg(h), false); if (FX.length < 215) fxBurst(e.x, 1.1, e.z, XW_PURPLE, 4, 4, 0.12, 0.25); }
  // 殘影：從起點到落點一排淡紫色的刀光
  for (let i = 0; i < 5; i++) { const k = i / 5; fxSlash(x0 + (x1 - x0) * k, z0 + (z1 - z0) * k, a.ang, XW_PURPLE, 1.4); }
  xwBolt(x0, 1.1, z0, x1, 1.1, z1, XW_CORE, 0.18, 0.07, 6);
  h.x = x1; h.z = z1; h.face = h.faceT = a.ang; if (h.mesh) h.mesh.position.set(x1, 0, z1); h.order = null; h.target = null;
  // 落點：天雷
  rgLater(0.08, () => { xwStrike(x1, z1, true); G.shake = Math.max(G.shake, 0.35); sfx('xw_thunder');
    for (const e of enemiesInRadius(x1, z1, XW.qR)) { damage(hp, e, XW.qT(L) + 0.4 * getDmg(h), true); if (dist2(e.x, e.z, x1, z1) < (XW.qCore + e.radius) ** 2) stun(e, XW.qStun); } });
  sfx('xw_dash');
}

// ---------- W 神皇令・驚雷萬鈞：雷體 ----------
// 7.03：雷電連鎖的傷害跟著技能等級成長（40% → 70%）
XW.wChainL = L => XW.wChain + 0.1 * (Math.max(1, L || 1) - 1);
function xwBody(hp, L) { const h = RAW(hp), aw = rgAw(h, 'xw_body');
  addBuff(h, { id: 'xwBody', dur: aw ? XW.wAwT : XW.wT, ias: XW.wIas(L), ms: XW.wMs,
    onHit(u, t) { if (!t) return;
      u.cds[0] = Math.max(0, u.cds[0] - XW.wCdr); if (u.xwRe) u.xwRe.cd = Math.max(0, u.xwRe.cd - XW.wCdr);
      // 普攻的雷電連鎖：從被打的那隻彈到旁邊最近、還沒被彈過的敵人
      let cur = t; const hit = [t], d = getDmg(u) * XW.wChainL(L), N = aw ? XW.wAwN : XW.wN;
      for (let i = 0; i < N; i++) { let nx = null, bd = XW.wR * XW.wR; for (const e of units) if (isFoe(e) && !hit.includes(e)) { const q = dist2(e.x, e.z, cur.x, cur.z); if (q < bd) { bd = q; nx = e; } } if (!nx) break;
        if (FX.length < 215) xwBolt(cur.x, (cur.height || 2) * 0.6, cur.z, nx.x, (nx.height || 2) * 0.6, nx.z, XW_PURPLE, 0.16, 0.06, 4);
        damage(u, nx, d, true); if (aw) xwMark(u, nx); hit.push(nx); cur = nx; }
      if (hit.length > 1) sfx('xw_zap'); } });
  fxPillar(h.x, h.z, XW_PURPLE, 1.2, 5, 0.5); for (let i = 0; i < 4; i++) { const an = i * 1.571 + rand(0, 1); xwBolt(h.x + Math.cos(an) * 2.2, 3.5, h.z + Math.sin(an) * 2.2, h.x, 1.2, h.z, XW_PURPLE, 0.25, 0.08, 5); }
  sfx('xw_body'); }
// 雷體的樣子：身上一直有細細的紫色電光竄來竄去
function xwBodyFx(h, dt) { if (!h.alive || !h.buffs.length || !h.buffs.some(b => b.id === 'xwBody') || FX.length > 200) return;
  h.xwSpark = (h.xwSpark || 0) - dt; if (h.xwSpark > 0) return; h.xwSpark = 0.09;
  const a = rand(0, 6.283), b = a + rand(1.5, 3), r = 0.55, y0 = rand(0.4, 2.2), y1 = rand(0.4, 2.2);
  xwBolt(h.x + Math.cos(a) * r, y0, h.z + Math.sin(a) * r, h.x + Math.cos(b) * r, y1, h.z + Math.sin(b) * r, Math.random() < 0.3 ? XW_CORE : XW_PURPLE, 0.1, 0.035, 3); }

// ---------- E 神皇令・狂雷破雲：扇形三道刀芒，擊退＋雷印 ----------
function xwBlade(hp, L, x, z) { const h = RAW(hp), aw = rgAw(h, 'xw_blade'), a = dirTo(h, x, z, XW.eLen, true), N = aw ? XW.eAwN : XW.eN, half = XW.eHalf;
  h.face = h.faceT = a.ang; const hit = new Set();
  for (let i = 0; i < N; i++) { const an = a.ang + (N === 1 ? 0 : -half + 2 * half * i / (N - 1)), nx = Math.sin(an), nz = Math.cos(an);
    rgLater(i * 0.05, () => { if (!G.heroes.includes(h)) return;
      xwWave(h, h.x, h.z, nx, nz, an, e => { if (hit.has(e)) return; hit.add(e);
        damage(hp, e, XW.e(L) + 0.5 * getDmg(h), false); knockback(e, nx, nz, XW.eKnock); xwMark(h, e); if (FX.length < 215) fxBurst(e.x, 1.1, e.z, XW_PURPLE, 5, 4, 0.12, 0.3); });
      }); }
  sfx('xw_blade'); }
// 刀芒的樣子：一彎月牙形的紫色刀氣（中間厚、兩端尖），外面一層淡紫的光暈、裡面一道淡紫白的刃光；
// 往前飛的時候後面拖著兩道漸淡的殘影，身上不時竄出細小的電光
const XW_MOON = (() => { const sh = new THREE.Shape(), N = 24, A = 1.15;
  for (let i = 0; i <= N; i++) { const t = -A + 2 * A * i / N; i ? sh.lineTo(Math.sin(t), Math.cos(t)) : sh.moveTo(Math.sin(t), Math.cos(t)); }   // 外緣（往前凸）
  for (let i = N; i >= 0; i--) { const t = -A + 2 * A * i / N, k = 1 - Math.abs(t) / A; sh.lineTo(Math.sin(t) * (0.97 - 0.05 * k), Math.cos(t) * (0.97 - 0.05 * k) - 0.32 * k); }   // 內緣：中間往後退（最厚），兩端跟外緣會合（尖）
  const g = new THREE.ShapeGeometry(sh, 2); g.translate(0, -0.55, 0); return g; })();
function xwWave(src, x0, z0, nx, nz, an, onHit) {
  const W = 1.7, len = XW.eLen, spd = 30, g = new THREE.Group(); g.rotation.y = an; g.position.set(x0, 1.0, z0);
  const lay = (col, op, sc, y, nb) => { const m = new THREE.Mesh(XW_MOON, fxMat(col, op)); if (nb) m.material.blending = THREE.NormalBlending; m.rotation.x = Math.PI / 2; m.scale.set(W * sc, W * sc, 1); m.position.y = y; g.add(m); return m; };
  const glow = lay(XW_DEEP, 0.4, 1.18, -0.02), body = lay(0x6a22d8, 0.8, 1, 0, 1), core = lay(XW_CORE, 0.45, 0.66, 0.02, 1); core.position.z = 0.12;
  const ghosts = [lay(XW_DEEP, 0.4, 0.95, 0, 1), lay(XW_DEEP, 0.2, 0.9, 0, 1)];
  let sp = 0; const hit = new Set();
  addFx(g, len / spd, (f, k, dt) => { const d = len * k, x = x0 + nx * d, z = z0 + nz * d; g.position.set(x, 1.0, z);
    const fade = k > 0.75 ? (1 - k) / 0.25 : 1; glow.material.opacity = 0.4 * fade; body.material.opacity = 0.8 * fade; core.material.opacity = 0.45 * fade;
    ghosts.forEach((m, i) => { m.position.z = -(0.55 + 0.5 * i); m.material.opacity = (0.4 - 0.2 * i) * fade; });
    sp -= dt || 0.016; if (sp <= 0 && FX.length < 210) { sp = 0.09; const s = rand(-1, 1) * W * 0.9; xwBolt(x + nz * s, 1.0, z - nx * s, x + nz * s - nx * 0.9 + rand(-0.3, 0.3), 1.0 + rand(-0.3, 0.3), z - nx * s - nz * 0.9 + rand(-0.3, 0.3), XW_DEEP, 0.1, 0.03, 3); }
    for (const e of enemiesInRadius(x, z, W * 0.85)) if (!hit.has(e)) { hit.add(e); onHit(e); } });
}

// ---------- R 神皇令・九雷震八荒 ----------
function xwNine(hp, L) { const h = RAW(hp), aw = rgAw(h, 'xw_nine'), N = aw ? XW.rAwN : XW.rN, struck = new Set(), cx = h.x, cz = h.z;
  fxPillar(cx, cz, XW_PURPLE, 1.6, 8, 0.7); fxRing(cx, cz, XW.rR, XW_PURPLE, 0.8); G.shake = Math.max(G.shake, 0.3); sfx('xw_body');
  h.xwPlant = 0.4 + N * XW.rGap + 0.4;   // 神刀插地：這段時間站著不動
  for (let i = 0; i < N; i++) rgLater(0.4 + i * XW.rGap, () => { if (!(G.heroes.includes(h) || h.abClone && h.alive) || !h.alive) return;
    const list = enemiesInRadius(h.x, h.z, XW.rR); let x, z;
    if (list.length) { const e = list[(Math.random() * list.length) | 0]; x = e.x + rand(-0.6, 0.6); z = e.z + rand(-0.6, 0.6); } else { const an = rand(0, 6.283), d = rand(2, XW.rR); x = h.x + Math.cos(an) * d; z = h.z + Math.sin(an) * d; }
    xwStrike(x, z, false); G.shake = Math.max(G.shake, 0.2); sfx('xw_thunder');
    for (const e of enemiesInRadius(x, z, 2.2)) { damage(hp, e, XW.r(L) + 0.6 * getDmg(h), true); xwLift(e, XW.rLift); struck.add(e); } });
  // 第九道：審判之雷
  rgLater(0.4 + N * XW.rGap + 0.25, () => { if (!(G.heroes.includes(h) || h.abClone && h.alive) || !h.alive) return;
    const mul = 1 + Math.min(XW.r9Max, struck.size * XW.r9Per), dmg = (XW.r9(L) + getDmg(h)) * mul, list = units.filter(u => isFoe(u) && !u.neutral);
    xwStrike(h.x, h.z, true); fxPillar(h.x, h.z, XW_CORE, 2.4, 14, 0.6); xwSeal(h.x, h.z, XW.r9R, 1.6); G.shake = Math.max(G.shake, 0.8); sfx('xw_judge');
    if (h.isPlayer && struck.size) ft(h.x, h.height + 1.2, h.z, TR`審判之雷 +${Math.round((mul - 1) * 100)}%`, '#d8b8ff', 18);
    let i = 0; addFx(new THREE.Group(), 0.6, (f, k) => { while (i < list.length * k) { const e = list[i++]; if (!e.alive) continue;
      if (e.onScreen !== false && FX.length < 225) xwStrike(e.x, e.z, false);
      xwTrue(hp, e, dmg); if (dist2(e.x, e.z, h.x, h.z) < XW.r9R * XW.r9R) stun(e, XW.r9Stun); } });
    if (aw) xwSea(hp, L, h.x, h.z);
    });
  sfx('xw_thunder'); }
// 審判之雷落地後，地上浮現刑無私自己的法陣（不用加亮混色，才不會在草地上變白）
function xwSeal(x, z, r, dur) { const m = new THREE.Mesh(PLANE_GEO, fxMat(XW_PURPLE, 0.9, runeTex('xingwusi'))); m.material.blending = THREE.NormalBlending; m.rotation.x = -Math.PI / 2; m.position.set(x, 0.15, z);
  addFx(m, dur, (f, k, dt) => { const s = r * (0.6 + 0.4 * Math.min(1, k * 5)); m.scale.set(s, s, s); m.rotation.z += (dt || 0.016) * 0.8; m.material.opacity = 0.9 * (k < 0.6 ? 1 : (1 - k) / 0.4); }); }
// 覺醒「十方雷獄」：原地留下一片雷海
// 雷海的地面：中間濃、往外慢慢淡掉的圓，邊緣不要一刀切
const XW_SEA_TEX = canvasTex(256, 256, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.45, 'rgba(255,255,255,.6)'); g.addColorStop(0.8, 'rgba(255,255,255,.2)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); });
function xwSea(hp, L, x, z) { const R = XW.rAwSeaR, g = new THREE.Group(), disk = new THREE.Mesh(new THREE.PlaneGeometry(R * 2.3, R * 2.3), fxMat(0x7a30e8, 0.5, XW_SEA_TEX)); disk.material.blending = THREE.NormalBlending; disk.rotation.x = -Math.PI / 2; disk.position.y = 0.06; g.add(disk); g.position.set(x, 0, z);
  let acc = 0, sp = 0; addFx(g, XW.rAwSeaT, (f, k, dt) => { dt = dt || 0.016; disk.material.opacity = 0.5 * (k < 0.85 ? 1 : (1 - k) / 0.15); acc += dt; sp -= dt;
    if (sp <= 0 && FX.length < 210) { sp = 0.12; const a = rand(0, 6.283), d = rand(0, R), b = rand(0, 6.283); xwBolt(x + Math.cos(a) * d, 0.2, z + Math.sin(a) * d, x + Math.cos(b) * rand(0, R), 0.2, z + Math.sin(b) * rand(0, R), XW_PURPLE, 0.14, 0.05, 4); }
    if (acc >= 0.5) { acc -= 0.5; for (const e of enemiesInRadius(x, z, R)) { damage(hp, e, XW.rAwSea(L) * 0.5, true); addBuff(e, { id: 'xwSea', dur: 0.7, ms: -XW.rAwSlow }); } } }); }

// ---------- 技能 ----------
const xwNote = () => TR`<br>【雷印】被刑無私 E 打到的敵人掛上雷印 ${XW.markT} 秒：受到的暴擊傷害 +${Math.round((XW.markCrit - 1) * 100)}%（任何人的暴擊都算）。`;
Object.assign(SK, {
  xw_dash: { name: TR('神皇令・怒雷轟頂'), icon: '⚡', max: 4, mana: [80, 85, 90, 95], cd: [10, 9, 8, 7], target: 'point', range: XW.qRange, clamp: true, aoe: XW.qR, ai: 'blink', opener: true, anim: '1H_Melee_Attack_Stab',
    desc: L => TR`拔刀往指定地點瞬身突斬（最遠 ${XW.qRange}），路上的敵人受到 ${XW.q(L)}＋60% 攻擊力的物理傷害；落點劈下一道天雷，${XW.qR} 範圍內造成 ${XW.qT(L)}＋40% 攻擊力的雷電傷害，正中間（${XW.qCore} 範圍）的敵人暈眩 ${XW.qStun} 秒。` + xwNote(),
    cast(h, L, x, z) { xwDash(h, L, x, z); } },
  xw_body: { name: TR('神皇令・驚雷萬鈞'), icon: '🌩️', max: 4, mana: 90, cd: [18, 17, 16, 15], target: 'none', aoe: 4, ai: 'self', anim: 'Cheer',
    desc: L => TR`進入「雷體」${XW.wT} 秒：攻擊速度 +${Math.round(XW.wIas(L) * 100)}%、移動速度 +${Math.round(XW.wMs * 100)}%；普攻附帶雷電連鎖，彈到旁邊 ${XW.wN} 隻敵人（每隻受到普攻 ${Math.round(XW.wChainL(L) * 100)}% 的雷電傷害）。<br>每次普攻打中，「怒雷轟頂」的冷卻減 ${XW.wCdr} 秒。` + xwNote(),
    cast(h, L) { xwBody(h, L); } },
  xw_blade: { name: TR('神皇令・狂雷破雲'), icon: '🗡️', max: 4, mana: 75, cd: [12, 11, 10, 9], target: 'point', range: XW.eLen, clamp: true, aoe: 1.6, ai: 'line', anim: '1H_Melee_Attack_Slice_Diagonal',
    desc: L => TR`往前方扇形揮出 ${XW.eN} 道紫色刀芒（長 ${XW.eLen}），每道造成 ${XW.e(L)}＋50% 攻擊力的傷害並把敵人往後擊退，打到的敵人掛上「雷印」。` + xwNote(),
    cast(h, L, x, z) { xwBlade(h, L, x, z); } },
  xw_nine: { name: TR('神皇令・九雷震八荒'), icon: '🌌', max: 3, ult: true, mana: [250, 300, 350], cd: [90, 80, 70], target: 'none', aoe: XW.rR, ai: 'self', needEnemy: true, anim: '1H_Melee_Attack_Chop',
    desc: L => TR`神刀插地，降下九道紫雷：前 ${XW.rN} 道隨機劈向周圍 ${XW.rR} 範圍內的敵人，每道造成 ${XW.r(L)}＋60% 攻擊力的傷害並擊飛 ${XW.rLift} 秒；第九道「審判之雷」劈中整張地圖上的每一個敵人，造成 ${XW.r9(L)}＋100% 攻擊力的真實傷害（無視護甲與魔抗），身邊 ${XW.r9R} 範圍內的敵人暈眩 ${XW.r9Stun} 秒。<br>前八道每打中一隻不同的敵人，審判之雷傷害 +${Math.round(XW.r9Per * 100)}%（最多 +${Math.round(XW.r9Max * 100)}%）。`,
    cast(h, L) { xwNine(h, L); } },
});
for (const k of XW_SK) SK[k].sc = 'agi';
addEventListener('DOMContentLoaded', () => { if (typeof SK_IND !== 'undefined') Object.assign(SK_IND, {
  xw_dash: { t: 'line', len: XW.qRange, w: 1.3 }, xw_body: { t: 'self', r: XW.wR }, xw_blade: { t: 'line', len: XW.eLen, w: 2.6 }, xw_nine: { t: 'self', r: XW.rR } });
  if (typeof LOOK_NOPOUCH !== 'undefined') LOOK_NOPOUCH.xingwusi = 1;
  // 高馬尾：會飄的那種（跟凌雲、獨缺敗同一套）；髮根藏在紫繩下面
  if (typeof LOOK_HAIR !== 'undefined') LOOK_HAIR.xingwusi = { col: 0x07070a, mat: { roughness: 0.5 }, at: [0, 0.86, -0.36], len: 1.45, w0: 0.18, w1: 0.06, t0: 0.16, t1: 0.06, arc: 0.32 }; });

// ---------- 普攻：雷印讓暴擊更痛；專屬武器：放完技能的下一刀必暴擊＋雷爆 ----------
// 這支比 gear18.js 早載入：gear18 的暴擊骰子先擲（設好 critNext），才輪到這裡，所以看 critNext 就知道這一刀會不會暴擊
const _attackHit23 = attackHit;
attackHit = function (u, t) {
  if (!t || !u) return _attackHit23(u, t);
  const crit = !!u.critNext, raw = RAW(u), burst = crit && isXw(raw) && raw.xwBurst;
  if (crit && xwMarked(t)) { u.critNext *= XW.markCrit; if (FX.length < 215) fxBurst(t.x, (t.height || 2) * 0.7, t.z, XW_PURPLE, 6, 5, 0.14, 0.3); }
  const r = _attackHit23(u, t);
  if (burst) { raw.xwBurst = false; xwStrike(t.x, t.z, false); for (const e of enemiesInRadius(t.x, t.z, XW.sigR)) damage(u, e, getDmg(u) * XW.sigMul, true); sfx('xw_thunder'); }
  return r;
};
const _doCast23 = doCast;
doCast = function (h, slot, sk, L, x, z) { const r = _doCast23(h, slot, sk, L, x, z);
  if (isXw(h) && h.flags && h.flags.xingwusi && XW_SK.includes(slotSkill(h, slot))) { const x18 = h.x18; h.critNext = Math.max(h.critNext || 0, 2 + (x18 && x18.critDmg || 0)); h.xwBurst = true; }
  return r; };
// 專屬武器：擊殺首領或菁英怪，Q 立刻冷卻完畢
const _kill23 = kill;
kill = function (u, src) { const s = src && RAW(src.owner || src);
  if (s && isXw(s) && s.flags && s.flags.xingwusi && (u.boss || u.elite) && u.team === 'enemy' && u.alive) { s.cds[0] = 0; if (s.xwRe) s.xwRe = null; if (s.isPlayer) ft(s.x, s.height + 1, s.z, TR('神刀雷鳴：怒雷轟頂就緒'), '#d8b8ff', 16); }
  return _kill23(u, src); };

// ---------- 每一格 ----------
const _update23 = update;
update = function (dt) { _update23(dt);
  for (const h of G.heroes) if (isXw(h)) {
    if (h.xwRe && G.t >= h.xwRe.t) { h.cds[0] = Math.max(0, h.xwRe.cd - XW.qAwT); h.xwRe = null; }   // 覺醒的第二斬沒用掉：照原本的冷卻繼續算
    if (h.xwPlant > 0) { h.xwPlant -= dt; h.moving = false; if (!h.isPlayer) h.order = null; } }
  for (let i = XW_LIFT.length - 1; i >= 0; i--) { const e = XW_LIFT[i], q = e.xwLift; if (!q || !e.alive) { if (e.mesh) { e.mesh.position.y = 0; e.mesh.rotation.x = 0; } e.xwLift = null; XW_LIFT.splice(i, 1); continue; } q.t += dt; if (q.t >= q.dur) { e.xwLift = null; if (e.mesh) { e.mesh.position.y = 0; e.mesh.rotation.x = 0; } XW_LIFT.splice(i, 1); } } };
const _sync23 = syncMeshes;
syncMeshes = function (dt) { _sync23(dt);
  for (const e of XW_LIFT) if (e.xwLift && e.mesh) { const s = Math.sin(Math.PI * Math.min(1, e.xwLift.t / e.xwLift.dur)); e.mesh.position.y = s * 1.4; e.mesh.rotation.order = 'YXZ'; e.mesh.rotation.x = -1.0 * s; }
  for (const h of G.heroes) if (isXw(h)) xwBodyFx(h, dt); };
const _resetWorld23 = resetWorld;
resetWorld = function () { for (const e of XW_LIFT) { e.xwLift = null; if (e.mesh) { e.mesh.position.y = 0; e.mesh.rotation.x = 0; } } XW_LIFT.length = 0; return _resetWorld23.apply(this, arguments); };

// ---------- 專屬武器：神刀雷鳴 ----------
sig('xingwusi', { recipe: 700, name: TR('神刀雷鳴'), icon: '🗡️', comps: ['stormblades'], stats: { dmg: 55, agi: 45, ias: 0.3 }, flags: { xingwusi: 1 },
  note: TR`【普攻】放完任何技能後，下一次普攻必定暴擊，並在目標身上炸出雷爆（${XW.sigR} 範圍，攻擊力 ${Math.round(XW.sigMul * 100)}% 的雷電傷害）。<br>【擊殺】打倒首領或菁英怪時，「怒雷轟頂」立刻冷卻完畢。` });
Object.assign(SIG_FLAG_SK, { xingwusi: ['xw_dash', () => TR('放完技能的下一刀必暴擊＋雷爆；擊殺首領、菁英怪重置冷卻')] });

// ---------- 外型：黑紫道袍、束髮紫帶、手持一把黑色長刀（刀身紫色雷紋）----------
Object.assign(HERO_LOOK, { xingwusi: { base: 'Mage_M', skin: 'xingwusi', recolor: { hue: 60, sat: 0.55, lit: 0.42, paint: [[0.625, 0, 0.75, 0.25, 40, 34, 52]] }, show: [],
  anims: { atk: ['1H_Melee_Attack_Slice_Diagonal', '1H_Melee_Attack_Chop'], cast: '1H_Melee_Attack_Slice_Diagonal' } } });
Object.assign(HERO_PARTS, {
  xingwusi(b, c) { const hair = M(0x07070a, 0, { roughness: 0.5 }), robe = M(0x0d0b12, 0, { roughness: 0.75 }), violet = M(0x4a2486, 0x1a0838, { roughness: 0.6 }), silver = M(0xa8a8b8, 0x18141e, { metalness: 0.85, roughness: 0.25 }),
      steel = M(0x121016, 0x08040e, { metalness: 0.9, roughness: 0.3 }), edgeM = M(0xe8e0f8, 0x4a2a90, { metalness: 0.9, roughness: 0.15 }), grip = M(0x1a1420, 0, { roughness: 0.8 }), rune = M(0xc090ff, 0xa060ff, { roughness: 0.4 });
    robe.side = violet.side = THREE.DoubleSide;
    // 頭：黑色抹額（額帶）繞頭一圈，正中一枚銀色閃電紋飾、兩側各一顆紫晶；頭頂偏後紮一束高馬尾，用紫繩綁住（馬尾會飄，見 LOOK_HAIR）
    if (b.head) { const band = mk(GEO.torus, robe, 0, 0.62, 0.02, 0.5, 0.47, 0.9); band.rotation.x = Math.PI / 2; b.head.add(band);
      const trim = mk(GEO.torus, violet, 0, 0.56, 0.02, 0.505, 0.475, 0.3); trim.rotation.x = Math.PI / 2; b.head.add(trim);
      const bolt = new THREE.Shape(); bolt.moveTo(0.02, 0.16); bolt.lineTo(-0.07, -0.01); bolt.lineTo(0.0, -0.01); bolt.lineTo(-0.04, -0.16); bolt.lineTo(0.08, 0.03); bolt.lineTo(0.01, 0.03); bolt.lineTo(0.06, 0.16); bolt.closePath();
      const bg = new THREE.ExtrudeGeometry(bolt, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.008, bevelSegments: 1 });
      b.head.add(mk(bg, silver, -0.005, 0.64, 0.5, 0.9, 0.9, 1), mk(GEO.octa, rune, 0, 0.64, 0.5, 0.035, 0.07, 0.015));
      for (const sd of [-1, 1]) b.head.add(mk(GEO.octa, rune, sd * 0.34, 0.62, 0.38, 0.03, 0.045, 0.02));
      // 馬尾的根：頭頂偏後一團髮、一圈紫繩
      b.head.add(mk(GEO.sph, hair, 0, 0.86, -0.3, 0.16, 0.14, 0.16));
      const tie = mk(GEO.torus, violet, 0, 0.86, -0.38, 0.11, 0.11, 0.9); tie.rotation.x = 0.4; b.head.add(tie);
      // 頭像、立繪用的靜態馬尾：往右肩甩出去，從正面也看得到（遊戲裡會換成會飄的那條）
      tailTag(b, () => hairTube(b, hair, t => { const k = Math.sin(Math.min(1, t * 1.6) * Math.PI / 2); return [-0.42 * k, 0.88 + 0.12 * Math.sin(Math.min(1, t * 3) * Math.PI / 2) - 1.45 * t, -0.42 - 0.12 * k]; }, 0.18, 0.06, 18)); }
    // 胸前：黑色交領，紫色滾邊
    if (b.chest) for (const sd of [-1, 1]) { const lap = mk(GEO.box, robe, sd * 0.13, 0.2, 0.33, 0.15, 0.62, 0.05), ed = mk(GEO.box, violet, sd * 0.065, 0.2, 0.345, 0.03, 0.62, 0.05); lap.rotation.z = ed.rotation.z = sd * 0.42; lap.rotation.x = ed.rotation.x = -0.12; b.chest.add(lap, ed); }
    for (const s of ['l', 'r']) { const fa = b['lowerarm' + s]; if (fa) fa.add(mk(new THREE.CylinderGeometry(0.2, 0.13, 0.42, 14, 1, true), robe, 0, 0.23, 0, 1, 1, 1), mk(new THREE.CylinderGeometry(0.215, 0.19, 0.08, 14, 1, true), violet, 0, 0.42, 0, 1, 1, 1)); }
    // 紫腰帶：繞腰一圈，蓋住底模原本的皮帶
    if (b.spine) b.spine.add(mk(GEO.cyl, violet, 0, 0.13, 0, 0.46, 0.15, 0.41));
    // 腰以下：黑色外袍下襬（紫邊）
    const hips = b.hips || b.spine; if (hips) { const open = new THREE.CylinderGeometry(0.56, 0.95, 1, 22, 1, true, 0.5, Math.PI * 2 - 1.0);
      hips.add(mk(open, robe, 0, -0.18, 0, 0.66, 0.7, 0.66));
      const hem = mk(new THREE.TorusGeometry(0.63, 0.02, 6, 28, Math.PI * 2 - 1.0), violet, 0, -0.53, 0, 1, 1, 1); hem.rotation.set(Math.PI / 2, 0, Math.PI / 2 + 0.5); hips.add(hem);
      for (const [dx, len, rz] of [[-0.16, 0.36, 0.1], [-0.08, 0.46, -0.05]]) { const t = mk(GEO.box, violet, dx, 0.08 - len / 2, 0.42, 0.07, len, 0.02); t.rotation.z = rz; hips.add(t); } }
    // 黑色長刀（苗刀的樣子）：刀身細長、往刀背微彎，刀尖是一道順的弧（不是折角）；刃口一條淡紫白的亮邊，刀身中間一道紫色雷紋；
    // 圓形銀刀鐔、黑布纏柄（一圈一圈的紋）、柄尾一只小銀環
    if (b.handslotr) { const sw = new THREE.Group(); sw.position.set(0, 0.033, 0);
      const BL = 1.2, cv = y => 0.09 * (y / BL) * (y / BL), BK = -0.055, ED = 0.065;   // 刀身長、彎度（越往刀尖越往刀背彎）、刀背與刃口的位置
      const blade = new THREE.Shape(); blade.moveTo(BK, 0.04); for (let i = 1; i <= 12; i++) { const y = 0.04 + (BL - 0.04) * i / 12; blade.lineTo(BK - cv(y), y); }   // 刀背
      for (let i = 12; i >= 0; i--) { const y = 0.04 + (BL - 0.26) * i / 12; if (i === 12) { const tipX = BK - cv(BL), y0 = BL - 0.22; blade.quadraticCurveTo(ED - cv(BL) + 0.01, BL - 0.06, ED - cv(y0), y0); } else blade.lineTo(ED - cv(y), y); }   // 刀尖的弧、刃口
      blade.closePath();
      const ex = (sh, d) => { const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 1, curveSegments: 10 }); g.translate(0, 0, -d / 2); return g; };
      sw.add(mk(ex(blade, 0.022), steel, 0, 0, 0, 1, 1, 1));
      // 刃口亮邊：沿著刃口與刀尖的一條細帶
      const edge2 = new THREE.Shape(); edge2.moveTo(ED - 0.022, 0.06); for (let i = 1; i <= 12; i++) { const y = 0.06 + (BL - 0.3) * i / 12; edge2.lineTo(ED - 0.022 - cv(y), y); }
      edge2.quadraticCurveTo(ED - cv(BL) - 0.005, BL - 0.08, BK - cv(BL) + 0.012, BL - 0.01); edge2.lineTo(BK - cv(BL) + 0.02, BL - 0.03); edge2.quadraticCurveTo(ED - cv(BL) - 0.012, BL - 0.1, ED - cv(BL - 0.24) + 0.002, BL - 0.24);
      for (let i = 12; i >= 0; i--) { const y = 0.06 + (BL - 0.3) * i / 12; edge2.lineTo(ED - cv(y) + 0.003, y); } edge2.closePath();
      sw.add(mk(ex(edge2, 0.026), edgeM, 0, 0, 0, 1, 1, 1));
      // 雷紋：刀身中線一道曲折的紫光（兩面都有）
      const zz = new THREE.Shape(), pts = []; for (let i = 0; i <= 9; i++) { const y = 0.14 + (BL - 0.5) * i / 9; pts.push([-0.005 - cv(y) + (i % 2 ? 0.022 : -0.012), y]); }
      zz.moveTo(pts[0][0] - 0.008, pts[0][1]); for (const p of pts) zz.lineTo(p[0] - 0.008, p[1]); for (let i = pts.length - 1; i >= 0; i--) zz.lineTo(pts[i][0] + 0.008, pts[i][1] + 0.01); zz.closePath();
      const zg = new THREE.ShapeGeometry(zz); for (const sd of [-1, 1]) { const m = mk(zg, rune, 0, 0, sd * 0.0135, 1, 1, 1); if (sd < 0) m.rotation.y = Math.PI, m.position.x = 0, m.scale.x = -1; sw.add(m); }
      // 刀鐔、吞口、刀柄、柄尾環
      sw.add(mk(GEO.cyl, silver, 0, 0.01, 0, 0.13, 0.035, 0.1), mk(GEO.cyl8, silver, 0, 0.045, 0, 0.055, 0.05, 0.035));
      sw.add(mk(GEO.cyl8, grip, 0, -0.2, 0, 0.034, 0.42, 0.03)); for (let i = 0; i < 6; i++) sw.add(mk(GEO.cyl8, violet, 0, -0.04 - i * 0.065, 0, 0.037, 0.015, 0.033));
      const ring = mk(GEO.torus, silver, 0, -0.45, 0, 0.045, 0.045, 0.6); ring.rotation.y = Math.PI / 2; sw.add(ring);
      b.handslotr.add(sw); if (c) c.xwSword = sw; } },
});

// ---------- 音效（合成的）----------
const _sfx23 = sfx;
sfx = function (k) {
  if (!/^xw_/.test(k)) return _sfx23(k);
  if (typeof SFX_VOL !== 'undefined' && SFX_VOL.v <= 0) return;
  try { switch (k) {
    case 'xw_dash': sNoise(0.18, 0.08, 3000, 900, 'highpass', 0.6); sTone('sawtooth', 600, 180, 0.15, 0.03); break;   // 瞬身：一聲破風
    case 'xw_thunder': sNoise(0.5, 0.18, 1800, 120, 'lowpass', 0.7); sNoise(0.12, 0.1, 5000, 2000, 'highpass', 0.5); sTone('square', 110, 45, 0.4, 0.05, 0.02); break;   // 雷：先劈啪一聲、再轟隆
    case 'xw_zap': sNoise(0.08, 0.05, 6000, 2500, 'highpass', 0.6); break;
    case 'xw_body': sTone('sawtooth', 90, 180, 0.6, 0.04); sNoise(0.6, 0.06, 4000, 1500, 'bandpass', 1.2); break;   // 雷體：電流嗡嗡聲
    case 'xw_blade': sNoise(0.22, 0.09, 2500, 600, 'bandpass', 0.8); sTone('triangle', 900, 300, 0.2, 0.03); break;
    case 'xw_judge': sNoise(1.2, 0.25, 1200, 60, 'lowpass', 0.6); sTone('sine', 70, 30, 1.2, 0.14, 0.05); sNoise(0.2, 0.12, 6000, 2000, 'highpass', 0.5); break;   // 審判之雷
  } } catch (e) {}
};

// ---------- 電腦隊友怎麼用刑無私的招 ----------
// 想法：E 先掛雷印 → Q 突進（放完技能下一刀必暴擊）→ 怪多就開 W；R 等身邊怪夠多或有首領時放
function xwAi(h, foes) {
  if (!foes.length) return;
  const cnt = (x, z, r) => { let n = 0; for (const e of foes) if (Math.hypot(e.x - x, e.z - z) < r + e.radius) n += e.boss ? 4 : e.elite ? 2 : 1; return n; };
  if (rgCan(h, 3)) { const n = cnt(h.x, h.z, XW.rR - 1); if ((n >= 6 || foes.some(e => e.boss && Math.hypot(e.x - h.x, e.z - h.z) < XW.rR)) && !tryCast(h, 3, h.x, h.z)) return; }
  if (rgCan(h, 2)) { const b = jyBestCone(h, foes, XW.eLen, 0.8, false); if (b && b.n >= 3 && !tryCast(h, 2, b.x, b.z)) return; }
  if (h.xwRe && G.t < h.xwRe.t && rgCan(h, 0)) { let best = null, bn = 0; for (const e of foes) { if (Math.hypot(e.x - h.x, e.z - h.z) > XW.qRange) continue; const n = cnt(e.x, e.z, XW.qR); if (n > bn) { bn = n; best = e; } } if (best && !tryCast(h, 0, best.x, best.z)) return; }
  if (rgCan(h, 0) && h.hp > h.maxHp * 0.35) { let best = null, bn = 0;
    for (const e of foes) { const d = Math.hypot(e.x - h.x, e.z - h.z); if (d > XW.qRange || d < 2.5) continue; const n = cnt(e.x, e.z, XW.qR) + (e.elite && e.hp < e.maxHp * 0.3 ? 3 : 0); if (n > bn) { bn = n; best = e; } }
    if (best && bn >= 3 && !tryCast(h, 0, best.x, best.z)) return; }
  if (rgCan(h, 1) && cnt(h.x, h.z, 4) >= 3) tryCast(h, 1, h.x, h.z);
}
const _aiCast23 = aiCast;
aiCast = function (h, foes) { if (h.key === 'xingwusi') return xwAi(h, foes); return _aiCast23(h, foes); };
