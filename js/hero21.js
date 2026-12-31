'use strict';
// ================= 第 21 位英雄：雪絨花精·寒月（改版《雪落槍鳴》）=================
// 設計稿：下一版_寒月與巴雷特_設計稿.md。「凍傷」寫在 js/frost.js（這支在 hero20b.js 之後、ui.js 之前載入；frost() 在遊戲開始後才會被呼叫）。
// 核心：每一下普攻、每一波雪都疊 1 點凍傷，疊到 5 點凍住。Q 降雪五波、W 雪中引路（隊友加速、穿過單位）、E 暴風雪（開關型，越放越密）、R 大雪崩。

// ---------- 資料 ----------
HEROES.hanyue = { name: TR('雪絨花精·寒月'), short: TR('寒'), realm: TR('蒼玄'), role: TR('仙靈・控場'), color: '#8fc8ee',
  desc: TR('蒼玄第一高峰上的千年雪絨花，幻化而成的精靈。她時常指引在山中迷途的人，卻從未露面——人們只知道她一身白衣、披著紅色的披帛，當地人把她當成守護神。每一下攻擊都讓敵人凍傷，疊到五點就整個凍住。'),
  base: { hp: 500, mp: 430, dmg: 24, armor: 1, atkInt: 1.5, range: 8, speed: 5.3, hpReg: 1.3, mpReg: 1.8 }, grow: { hp: 52, mp: 40, dmg: 2.4, armor: 0.3 }, proj: 0xcfeeff, projShape: 'shard',
  skills: ['hy_snow', 'hy_path', 'hy_storm', 'hy_aval'], build: ['orb', 'ring', 'cdstone', 'sagetome', 'boots', 'starcrown', 'gem', 'bulwark', 'book_blink'] };
Object.assign(HERO_ATTR, { hanyue: { pri: 'int', str: [14, 1.4], agi: [16, 1.5], int: [27, 3.2] } });
HEROES.hanyue.attr = HERO_ATTR.hanyue; HEROES.hanyue.pri = 'int'; HERO_KEYS.push('hanyue');

// 要調整強度改這裡
const HY = {
  qR: 4, qN: 5, qGap: 0.5, q: L => 30 + 24 * L,                                      // Q 降雪：範圍、幾波、每波間隔、每波傷害（＋35% 攻擊力）
  qAwR: 5.2, qAwMul: 1.5, qAwFrozen: 2,                                             // Q 覺醒「瑞雪」：最後一波冰花的範圍、傷害倍數、打凍住的敵人再乘多少
  wLen: 14, wW: 2.6, wT: L => 4.5 + 0.5 * L, wSpd: 0.35, wSlow: 0.3, wAwHeal: 0.02,  // W 雪中引路：最遠、路寬、持續、隊友加速、敵人減速；覺醒每秒回血幾 %
  eR: 8, eGap0: 0.7, eGapStep: 0.04, eGapMin: 0.3, e: L => 14 + 11 * L, eDrain: L => 16 + 6 * L, eAwSlow: 0.5,   // E 暴風雪：範圍、間隔（越放越密）、每波傷害（＋15% 攻擊力）、每秒耗魔；覺醒移速剩幾成
  rLen: 40, rW: 6, rSpd: 16, r: L => 150 + 130 * L, rAwT: 6, rAwSlow: 0.5,           // R 大雪崩：長、寬、速度、傷害（＋100% 攻擊力）；覺醒冰面持續、減速
  sigBounce: 4,                                                                     // 專屬武器：寒氣彈到旁邊多遠的敵人
};
const isHanyue = u => !!u && u.kind === 'hero' && u.key === 'hanyue';
const HY_WHITE = 0xe8f6ff, HY_BLUE = 0x9fd8ff, HY_RED = 0xd8283a;
// 寒月的地面效果一律用 1×1 的平面（遊戲共用的 PLANE_GEO 是 2×2，照它放大會變成實際範圍的兩倍大）
const HY_PLANE = new THREE.PlaneGeometry(1, 1);

// ---------- 共用的雪花特效：一團雪從天上飄下來 ----------
// 一陣雪從天上飄下來：六角形的雪花（跟凍傷標記同一張雪花圖），大小不一、邊飄邊轉、左右擺動，落地前淡掉並揚起一點雪粉
function hySnowFall(x, z, r, n, y0, dur) {
  if (FX.length > 230) return; const g = new THREE.Group(), ps = [];
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, d = r * Math.sqrt(Math.random()), mat = new THREE.SpriteMaterial({ map: FROST_FLAKE_TEX, transparent: true, depthWrite: false, opacity: 0 }); mat.userData.fx = true;
    const m = new THREE.Sprite(mat), sz = 0.38 + Math.random() * 0.42; m.scale.set(sz, sz, 1); g.add(m);
    ps.push({ m, x: Math.cos(a) * d, z: Math.sin(a) * d, y: y0 * (0.55 + Math.random() * 0.6), w: Math.random() * 6, sw: 0.2 + Math.random() * 0.35, delay: Math.random() * 0.3 }); }
  addFx(g, dur, (f, k) => { g.position.set(x, 0, z); const t = f.t;
    for (const p of ps) { const kk = Math.max(0, Math.min(1, (t - p.delay) / Math.max(0.1, dur - p.delay))); p.m.position.set(p.x + Math.sin(G.t * 2.4 + p.w) * p.sw, Math.max(0.05, p.y * (1 - kk)), p.z + Math.cos(G.t * 1.9 + p.w) * p.sw * 0.6);
      p.m.material.rotation = G.t * 1.5 + p.w; p.m.material.opacity = kk <= 0 ? 0 : 0.95 * Math.min(1, kk * 6) * (kk < 0.85 ? 1 : (1 - kk) / 0.15); } });
  rgLater(dur * 0.85, () => { if (FX.length < 215) for (let i = 0; i < 3; i++) { const a = Math.random() * 6.283, d = r * Math.sqrt(Math.random()); fxBurst(x + Math.cos(a) * d, 0.2, z + Math.sin(a) * d, 0xf4f9ff, 4, 2, 0.1, 0.35); } });   // 落地的雪粉
}
// 地上一圈冰花紋（降雪落地、暴風雪的每一波）
function hyFrostRing(x, z, r, col, dur) { fxRing(x, z, r, col || HY_BLUE, dur || 0.45); if (FX.length < 220) fxBurst(x, 0.3, z, HY_WHITE, 6, Math.max(3, r), 0.12, 0.35); }

// ---------- 普攻：冰晶打中 +1 凍傷；專屬武器：寒氣彈到旁邊一隻 ----------
const _attackHit21 = attackHit;
attackHit = function (u, t) {
  const r = _attackHit21(u, t); if (!isHanyue(u) || !t) return r;
  frost(t, 1, u); if (t.onScreen !== false && FX.length < 210) fxBurst(t.x, (t.height || 2) * 0.6, t.z, HY_WHITE, 4, 3, 0.1, 0.3);
  if (u.flags && u.flags.hanyue) { let best = null, bd = HY.sigBounce * HY.sigBounce; for (const e of units) if (e !== t && isFoe(e)) { const d = dist2(e.x, e.z, t.x, t.z); if (d < bd) { bd = d; best = e; } }
    if (best) { frost(best, 1, u); damage(u, best, getDmg(u) * 0.3, true); if (FX.length < 210) fxBeam(V3(t.x, (t.height || 2) * 0.6, t.z), V3(best.x, (best.height || 2) * 0.6, best.z), HY_BLUE, 0.2, 0.05); } }
  return r;
};

// ---------- Q 降雪：五波，每波傷害＋1 凍傷 ----------
function hySnow(hp, L, x, z) {
  const h = RAW(hp), aw = rgAw(h, 'hy_snow'); hySnowArea(x, z, aw ? HY.qAwR : HY.qR, 0.15 + HY.qGap * HY.qN + 0.4);
  for (let i = 0; i < HY.qN; i++) rgLater(0.15 + i * HY.qGap, () => { if (!G.heroes.includes(h)) return; const last = i === HY.qN - 1, big = aw && last, R = big ? HY.qAwR : HY.qR;
    hySnowFall(x, z, R, big ? 60 : 40, 6, 0.55); rgLater(0.45, () => {
      if (big) { hyIceFlower(x, z, R); G.shake = Math.max(G.shake, 0.4); sfx('hy_shatter'); } else { hyFrostRing(x, z, R * 0.9); sfx('hy_snow'); }
      for (const e of enemiesInRadius(x, z, R)) { const wasFrozen = frozen(e); let d = HY.q(L) + 0.35 * getDmg(hp); if (big) d *= HY.qAwMul * (wasFrozen ? HY.qAwFrozen : 1); damage(hp, e, d, true); frost(e, 1, h);
        if (big && wasFrozen && FX.length < 220) fxBurst(e.x, (e.height || 2) * 0.6, e.z, 0xcfeeff, 10, 5, 0.18, 0.45); } }); });
}
// 降雪的落點：地上一片雪花法陣（外圈＝實際範圍），淡入、慢慢轉、最後淡出
function hySnowArea(x, z, R, dur) {
  const man = new THREE.Mesh(HY_PLANE, hyIceMat(0xdff4ff, 0, HY_MANDALA)); man.rotation.x = -Math.PI / 2; const s = R * 2 * 256 / 236; man.scale.set(s, s, 1);
  addFx(man, dur, (f, k, dt) => { man.position.set(x, 0.07, z); man.rotation.z += (dt || 0.016) * 0.6; man.material.opacity = 0.6 * Math.min(1, k * 8) * (k < 0.85 ? 1 : (1 - k) / 0.15); });
}
// 瑞雪：一朵冰做的大花從天上落下，落地時花瓣一片片張開，開到最盛再碎成冰晶散掉
// 花瓣形狀：底部窄、中間圓胖、尖端微尖的一片（長 1、最寬 0.52），貼圖用同一個輪廓畫出漸層、葉脈和冰晶亮點
const HY_PETAL_PTS = (() => { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.bezierCurveTo(0.2, 0.08, 0.34, 0.45, 0.26, 0.75); sh.quadraticCurveTo(0.16, 0.95, 0, 1); sh.quadraticCurveTo(-0.16, 0.95, -0.26, 0.75); sh.bezierCurveTo(-0.34, 0.45, -0.2, 0.08, 0, 0); return sh; })();
const HY_PETAL_GEO = (() => { const g = new THREE.ShapeGeometry(HY_PETAL_PTS, 16), pos = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i); uv.setXY(i, x / 0.7 + 0.5, y);
    // 花瓣微微往上捲成湯匙狀（越靠邊、越靠尖端翹越多）
    pos.setZ(i, -((x * x) * 1.1 + y * y * 0.12)); } g.computeVertexNormals(); return g; })();
const HY_PETAL_TEX = canvasTex(128, 256, (c, w, h) => { const P = (x, y) => [(x / 0.7 + 0.5) * w, (1 - y) * h];
  c.beginPath(); c.moveTo(...P(0, 0)); c.bezierCurveTo(...P(0.2, 0.08), ...P(0.34, 0.45), ...P(0.26, 0.75)); c.quadraticCurveTo(...P(0.16, 0.95), ...P(0, 1)); c.quadraticCurveTo(...P(-0.16, 0.95), ...P(-0.26, 0.75)); c.bezierCurveTo(...P(-0.34, 0.45), ...P(-0.2, 0.08), ...P(0, 0)); c.closePath();
  const g = c.createLinearGradient(0, h, 0, 0); g.addColorStop(0, 'rgba(120,190,255,0.95)'); g.addColorStop(0.35, 'rgba(205,236,255,0.85)'); g.addColorStop(0.8, 'rgba(240,250,255,0.75)'); g.addColorStop(1, 'rgba(255,255,255,0.9)');
  c.fillStyle = g; c.fill(); c.save(); c.clip();
  // 邊緣一圈比較亮的冰藍（像冰的稜邊透光）
  c.lineWidth = 7; c.strokeStyle = 'rgba(150,215,255,0.9)'; c.stroke(); c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,0.95)'; c.stroke();
  // 中間一條主脈＋兩旁細脈
  c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(...P(0, 0.02)); c.lineTo(...P(0, 0.9)); c.stroke(); c.lineWidth = 1.2; c.strokeStyle = 'rgba(255,255,255,0.55)';
  for (const sd of [-1, 1]) for (const y0 of [0.2, 0.38, 0.56]) { c.beginPath(); c.moveTo(...P(0, y0)); c.quadraticCurveTo(...P(sd * 0.12, y0 + 0.1), ...P(sd * 0.2, y0 + 0.22)); c.stroke(); }
  for (let k = 0; k < 26; k++) { const [x, y] = P((Math.random() - 0.5) * 0.4, 0.1 + Math.random() * 0.85); c.fillStyle = 'rgba(255,255,255,' + (0.5 + Math.random() * 0.5) + ')'; c.beginPath(); c.arc(x, y, 0.8 + Math.random() * 1.6, 0, 7); c.fill(); }
  c.restore(); });
const HY_BUD_GEO = new THREE.SphereGeometry(1, 20, 14);
function hyIceFlower(x, z, R) { if (FX.length > 230) return; const g = new THREE.Group(), petals = [];
  // 花瓣顏色乘上淡冰藍（純白在泛光效果下會糊成一團白光，看不出花瓣的紋路）
  const pmat = (op, col) => { const m = new THREE.MeshBasicMaterial({ map: HY_PETAL_TEX, color: col, transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false }); m.userData.fx = true; return m; };
  // 外圈 6 片大花瓣、內圈 6 片小花瓣（錯開 30 度）、最裡面 5 片更小更直立的，包住中間的花心
  const layers = [{ n: 6, L: R * 0.56, off: 0, open: 1.3, op: 0.75, col: 0x8cc4f0 }, { n: 6, L: R * 0.4, off: Math.PI / 6, open: 0.95, op: 0.8, col: 0xa8d4f6 }, { n: 5, L: R * 0.22, off: 0.3, open: 0.55, op: 0.85, col: 0xc8e6fa }];
  for (const [li, ly] of layers.entries()) for (let i = 0; i < ly.n; i++) { const pv = new THREE.Group(); pv.rotation.y = ly.off + i / ly.n * Math.PI * 2; g.add(pv);
    const m = new THREE.Mesh(HY_PETAL_GEO, pmat(ly.op, ly.col)); m.scale.set(ly.L, ly.L, ly.L); m.position.y = li * 0.06; pv.add(m);
    petals.push({ m, open: ly.open + (Math.random() - 0.5) * 0.08, delay: li * 0.05 + i * 0.012, op: ly.op }); }
  // 花心：一顆發光的冰珠＋一圈細細的花蕊（頂端一粒小亮點）
  const core = new THREE.Mesh(HY_BUD_GEO, fxMat(0x9ad8ff, 0.7)); core.scale.set(R * 0.07, R * 0.05, R * 0.07); core.position.y = 0.25; g.add(core);
  const stam = []; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, st = new THREE.Group(); st.rotation.y = a; g.add(st);
    const stem = new THREE.Mesh(GEO.cyl || GEO.box, fxMat(0xcfeeff, 0.8)); stem.scale.set(0.04, R * 0.12, 0.04); stem.position.set(0, R * 0.06, 0); stem.rotation.x = 0.5; st.add(stem);
    const tip = new THREE.Mesh(HY_BUD_GEO, fxMat(0xffffff, 1)); tip.scale.setScalar(0.11); tip.position.set(0, R * 0.11, R * 0.055); st.add(tip); stam.push(st); }
  const D = 1.15;
  addFx(g, D, (f, k) => { const t = f.t, land = Math.min(1, t / 0.18);
    // 先從上面落下（花苞合著），一落地就綻開；最後 0.3 秒花瓣往外散、變淡
    g.position.set(x, 0.25 + (1 - land) * (1 - land) * 5, z); g.rotation.y = 0.4 + t * 0.5;
    const end = Math.max(0, (t - (D - 0.32)) / 0.32);
    for (const p of petals) { const o = Math.max(0, Math.min(1, (t - 0.12 - p.delay) / 0.32)); 
      p.m.rotation.x = 0.2 + (p.open - 0.2) * (o < 1 ? 1 - Math.pow(1 - o, 3) + Math.sin(o * Math.PI) * 0.12 : 1) + end * 0.4; p.m.position.z = end * R * 0.25;
      p.m.material.opacity = p.op * Math.min(1, t * 10) * (1 - end); }
    core.scale.set(R * 0.07 * (1 + end), R * 0.05 * (1 + end), R * 0.07 * (1 + end)); core.material.opacity = 0.95 * (1 - end);
    for (const st of stam) { st.children[0].material.opacity = st.children[1].material.opacity = 0.9 * Math.min(1, Math.max(0, (t - 0.25) * 5)) * (1 - end); }
  });
  // 綻開那一下：冰晶往外噴、地上兩圈霜環；散掉時再一陣碎冰
  rgLater(0.18, () => { fxBurst(x, 0.6, z, 0xe8f6ff, 18, 8, 0.12, 0.5); fxRing(x, z, R, 0xe8f6ff, 0.5); fxRing(x, z, R * 0.6, HY_BLUE, 0.4); });
  rgLater(D - 0.3, () => fxBurst(x, 0.8, z, 0xdff2ff, 26, 10, 0.1, 0.6)); }

// ---------- W 雪中引路：一條雪光小路 ----------
const HY_PATHS = [];
// 光之隧道：
//   地板＝一條中間亮、兩邊柔和淡出的光帶（不是方正的色塊），上面的光點一路往前流；
//   光罩＝從頭到尾罩住整條路的半透明拱形光幕，上面一道道縱向的光絲往前流動；
//   拱門＝每隔一段一道發光的拱形光環，出現時從近到遠依序亮起，之後一波一波往前閃。
const HY_ARCH_GEO = new THREE.TorusGeometry(1, 0.09, 8, 32, Math.PI);
const HY_PATH_TEX = (() => { const t = canvasTex(128, 512, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(200,232,255,0)'); g.addColorStop(0.3, 'rgba(214,240,255,0.55)'); g.addColorStop(0.5, 'rgba(255,255,255,0.95)'); g.addColorStop(0.7, 'rgba(214,240,255,0.55)'); g.addColorStop(1, 'rgba(200,232,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { const x = w / 2 + (Math.random() - 0.5) * w * 0.7, y = Math.random() * h, r = 1 + Math.random() * 2.5; c.fillStyle = 'rgba(255,255,255,' + (0.5 + Math.random() * 0.5) + ')'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } });
  t.wrapT = THREE.RepeatWrapping; return t; })();
const HY_VEIL_TEX = (() => { const t = canvasTex(256, 256, (c, w, h) => { for (let i = 0; i < 34; i++) { const x = Math.random() * w, l = 40 + Math.random() * 140, y = Math.random() * h, g = c.createLinearGradient(0, y, 0, y + l);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(225,245,255,' + (0.4 + Math.random() * 0.5) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(x, y, 1.5 + Math.random() * 3, l); }
    const v = c.createLinearGradient(0, 0, w, 0); v.addColorStop(0, 'rgba(190,225,255,0.18)'); v.addColorStop(0.5, 'rgba(190,225,255,0.04)'); v.addColorStop(1, 'rgba(190,225,255,0.18)'); c.fillStyle = v; c.fillRect(0, 0, w, h); });   // 兩側稍微濃、頂上淡，看得出是拱形
  t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
// 7.03：路上隊友加速跟著技能等級成長（35% → 50%）
HY.wSpdL = L => HY.wSpd + 0.05 * (Math.max(1, L || 1) - 1);
function hyPath(hp, L, x, z) {
  // 不管點多近或多遠，一律朝那個方向鋪滿最長的距離
  const h = RAW(hp), a = dirTo(h, x, z, HY.wLen, true), aw = rgAw(h, 'hy_path'), len = HY.wLen, dur = HY.wT(L) * (aw ? 2 : 1);
  const p = { h, L, x0: h.x, z0: h.z, nx: a.nx, nz: a.nz, len, w: HY.wW, end: G.t + dur, aw, acc: 0, ang: a.ang, born: G.t, arches: [], motes: [] };
  const g = new THREE.Group(); g.position.set(h.x, 0, h.z); g.rotation.y = a.ang;   // 群組裡：+z＝小路往前的方向
  const floorTex = HY_PATH_TEX.clone(); floorTex.needsUpdate = true; floorTex.repeat.set(1, len / 5);
  const floor = new THREE.Mesh(HY_PLANE, hyIceMat(0xffffff, 0, floorTex)); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0.08, len / 2); floor.scale.set(p.w * 1.6, len, 1); g.add(floor);
  const veilTex = HY_VEIL_TEX.clone(); veilTex.needsUpdate = true; veilTex.repeat.set(3, len / 6);
  const R = p.w / 2 + 0.35, veil = new THREE.Mesh(new THREE.CylinderGeometry(R, R, len, 28, 1, true, -Math.PI / 2, Math.PI), hyIceMat(0xeaf6ff, 0, veilTex)); veil.geometry.userData.fx = true;
  veil.rotation.x = -Math.PI / 2; veil.position.set(0, 0.05, len / 2); veil.scale.set(1, 1, 1.15); g.add(veil);
  const n = Math.max(3, Math.round(len / 2));
  for (let i = 0; i <= n; i++) { const m = new THREE.Mesh(HY_ARCH_GEO, hyIceMat(i % 2 ? 0xcfeaff : 0xffffff, 0)); m.position.set(0, 0.05, i / n * len); m.scale.set(R + 0.05, (R + 0.05) * 1.15, 1); g.add(m); p.arches.push({ m, k: i / n }); }
  for (let i = 0; i < 18; i++) { const mat = new THREE.SpriteMaterial({ map: FROST_FLAKE_TEX, transparent: true, depthWrite: false, opacity: 0 }); mat.userData.fx = true; const m = new THREE.Sprite(mat); m.scale.setScalar(0.16 + Math.random() * 0.14); g.add(m);
    p.motes.push({ m, d: Math.random() * len, x: (Math.random() - 0.5) * p.w * 0.8, y: 0.3 + Math.random() * 1.6, s: 3 + Math.random() * 3 }); }
  p.floor = floor; p.veil = veil; scene.add(g); p.g = g; HY_PATHS.push(p);
  fxRing(h.x, h.z, 1.4, 0xe8f6ff, 0.4); sfx('hy_path');
}
// 收掉隧道：每條隧道複製了兩張貼圖（各自捲動），要一起釋放
const hyPathFree = p => { scene.remove(p.g); p.floor.material.map.dispose(); p.veil.material.map.dispose(); disposeObj(p.g); };
// 隧道的動態
function hyPathFx(p, fade) { const age = G.t - p.born, appear = Math.min(1, age / 0.45);
  p.floor.material.opacity = 0.9 * fade * Math.min(1, age / 0.25); p.floor.material.map.offset.y -= 0.012;
  p.veil.material.opacity = 0.75 * fade * appear; p.veil.material.map.offset.y -= 0.01; p.veil.scale.y = Math.max(0.01, appear);
  for (const a of p.arches) { const grow = clamp((age - a.k * 0.4) / 0.25, 0, 1), wave = 0.5 + 0.5 * Math.sin(a.k * 6 - G.t * 5); a.m.material.opacity = (0.35 + 0.55 * wave) * grow * fade; a.m.scale.y = (p.w / 2 + 0.4) * 1.15 * (0.2 + 0.8 * grow); }
  for (const q of p.motes) { q.d += q.s / 60; if (q.d > p.len) q.d -= p.len; q.m.position.set(q.x, q.y + Math.sin(G.t * 3 + q.d) * 0.1, q.d); q.m.material.rotation = G.t + q.d; q.m.material.opacity = 0.9 * fade * appear; } }
const hyOnPath = (p, u) => { const dx = u.x - p.x0, dz = u.z - p.z0, al = dx * p.nx + dz * p.nz; return al >= -0.6 && al <= p.len + 0.6 && Math.abs(dx * p.nz - dz * p.nx) < p.w / 2 + (u.radius || 0.5) * 0.5; };
function hyPathTick(dt) {
  for (let i = HY_PATHS.length - 1; i >= 0; i--) { const p = HY_PATHS[i], left = p.end - G.t;
    if (left <= 0 || !G.heroes.includes(p.h)) { hyPathFree(p); HY_PATHS.splice(i, 1); continue; }
    hyPathFx(p, Math.min(1, left / 0.6));
    p.acc += dt; const sec = p.acc >= 1; if (sec) p.acc -= 1;
    for (const u of units) { if (!u.alive) continue;
      // 穿過單位：這 0.25 秒內不跟怪、塔互推（見下面的 separation）
      if (u.team === 'ally' && (u.kind === 'hero' || u.kind === 'summon') && hyOnPath(p, u)) { addBuff(u, { id: 'hypath', dur: 0.25, ms: HY.wSpdL(p.L) }); u.hyGhost = G.t + 0.25;
        if (p.aw && sec && u.hp < u.maxHp) healUnit(u, u.maxHp * HY.wAwHeal); }
      else if (u.team === 'enemy' && hyOnPath(p, u)) { addBuff(u, { id: 'hypathslow', dur: 0.25, ms: -HY.wSlow }); if (p.aw && sec) frost(u, 1, p.h); } } }
}
// 小路上的隊友不參與互推。遊戲本身的 ghost 標記另有用途（冥潭淵鏡的分身：帶著它的電腦隊友不會思考），
// 所以只在計算碰撞的那一下暫時借用，算完馬上拿掉。離開小路後恢復碰撞：停在塔或怪身上的話，下一格就會被推到旁邊，不會卡住。
{ const _sep21 = separation;
  separation = function () { const on = []; for (const u of units) if (u.hyGhost > G.t && u.alive && !u.ghost) { u.ghost = true; on.push(u); }
    try { return _sep21.apply(this, arguments); } finally { for (const u of on) u.ghost = false; } }; }

// ---------- E 暴風雪（開關型）：越放越密 ----------
function hyStormStart(hp, L) { const h = RAW(hp); if (h.hyStorm) return hyStormStop(h);
  const hold = { type: 'hold' }; h.hyStorm = { L, hp, gap: HY.eGap0, next: 0.25, t: 0, hold }; h.order = hold; h.target = null; sfx('hy_storm');   // 站定施法（不會自己走去追怪）
  if (!h.hyStormG) h.hyStormG = hyStormModel();
  scene.add(h.hyStormG); }
// 收招：拿掉施法時的「站定」，電腦隊友才會繼續照原本的路線打
function hyStormStop(h) { if (!h.hyStorm) return; if (h.order === h.hyStorm.hold) h.order = null; h.hyStorm = null; h.loopAnim = null; if (h.hyStormG) scene.remove(h.hyStormG); const i = h.buffs.findIndex(b => b.id === 'hystorm'); if (i >= 0) { endBuff(h, h.buffs[i]); h.buffs.splice(i, 1); } }
function hyStormTick(h, dt) { const s = h.hyStorm; if (!s) return; const aw = rgAw(h, 'hy_storm');
  if (!h.alive || (!aw && h.moving)) return hyStormStop(h);   // 一移動就收招（覺醒「風雪夜歸」可以慢慢走）
  h.mp -= HY.eDrain(s.L) * dt; if (h.mp <= 0) { h.mp = 0; return hyStormStop(h); }
  // 施法中不能普攻：不要自己挑目標、也不要走去貼著怪（只有玩家下的「移動」會走；走到了就站定繼續施法）
  const od = h.order; if (od && od.type === 'amove') h.order = { type: 'move', x: od.x, z: od.z }; else if (od !== s.hold && !(od && (od.type === 'move' || od.type === 'cast'))) h.order = s.hold; h.target = null;
  addBuff(h, { id: 'hystorm', dur: 0.3, noAttack: true, ms: aw ? -HY.eAwSlow : 0 }); h.loopAnim = h.moving ? null : 'Spellcast_Long'; s.t += dt; if (G.state === 'demo' && s.t > 7) return hyStormStop(h);
  s.next -= dt; if (s.next <= 0) { s.next = s.gap; s.gap = Math.max(HY.eGapMin, s.gap - HY.eGapStep);
    for (const e of enemiesInRadius(h.x, h.z, HY.eR)) { damage(s.hp, e, HY.e(s.L) + 0.15 * getDmg(s.hp), true); frost(e, 1, h); if (e.onScreen !== false && FX.length < 200 && Math.random() < 0.35) fxBurst(e.x, (e.height || 2) * 0.6, e.z, 0xe8f6ff, 3, 2.5, 0.1, 0.3); }
    hyStormPulse(h);
    if (sndIn(h.x, h.z, 0) && Math.random() < 0.5) sfx('hy_gust'); } }
// 暴風雪的樣子：
//   地上一大片會旋轉的雪花紋（像冰的法陣）；三層高低不同的「風牆」由內往外繞著她轉（貼圖是一道道斜斜的白色風痕，往上淡掉）；
//   雪花被捲成漩渦，一邊轉一邊往下落；越放越密，風轉得越快、法陣越亮。
const HY_MANDALA = canvasTex(512, 512, (c, w) => { const m = w / 2; c.translate(m, m); c.strokeStyle = '#ffffff'; c.lineCap = 'round'; c.shadowColor = '#9fd8ff'; c.shadowBlur = 14;
  c.lineWidth = 6; c.beginPath(); c.arc(0, 0, 236, 0, 7); c.stroke(); c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 214, 0, 7); c.stroke(); c.beginPath(); c.arc(0, 0, 120, 0, 7); c.stroke();
  for (let i = 0; i < 6; i++) { c.save(); c.rotate(i * Math.PI / 3); c.lineWidth = 7; c.beginPath(); c.moveTo(0, -30); c.lineTo(0, -200); c.stroke(); c.lineWidth = 5;
    for (const [y, l] of [[-80, 40], [-130, 52], [-175, 34]]) { c.beginPath(); c.moveTo(0, y); c.lineTo(-l, y - l * 0.8); c.moveTo(0, y); c.lineTo(l, y - l * 0.8); c.stroke(); }
    c.lineWidth = 3; c.beginPath(); c.moveTo(0, -214); c.lineTo(-16, -232); c.lineTo(0, -248); c.lineTo(16, -232); c.closePath(); c.stroke(); c.restore(); }
  for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; c.beginPath(); c.arc(Math.cos(a) * 225, Math.sin(a) * 225, 3, 0, 7); c.fillStyle = '#fff'; c.fill(); } });
const HY_WIND = (() => { const t = canvasTex(512, 128, (c, w, h) => {
  for (let i = 0; i < 26; i++) { const x = Math.random() * w, y = 20 + Math.random() * (h - 40), l = 60 + Math.random() * 140, g = c.createLinearGradient(x, 0, x + l, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(235,248,255,' + (0.35 + Math.random() * 0.5) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.strokeStyle = g; c.lineWidth = 2 + Math.random() * 5; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l / 2, y - 10, x + l, y - 18); c.stroke(); }
  c.globalCompositeOperation = 'destination-in'; const v = c.createLinearGradient(0, 0, 0, h); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(0.3, 'rgba(0,0,0,1)'); v.addColorStop(0.7, 'rgba(0,0,0,1)'); v.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = v; c.fillRect(0, 0, w, h); });   // 上下兩端淡掉（透明，不是黑色）
  t.wrapS = THREE.RepeatWrapping; return t; })();
// 法陣與風牆用一般的半透明（不是發光疊加）：疊在綠色草地上才不會變成綠色，任何地面上都是冰雪的白藍色
const hyIceMat = (col, op, map) => { const m = new THREE.MeshBasicMaterial({ color: col, map, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }); m.userData.fx = true; return m; };
function hyStormModel() { const g = new THREE.Group(), R = HY.eR;
  const man = new THREE.Mesh(HY_PLANE, hyIceMat(0xdff4ff, 0.6, HY_MANDALA)); man.rotation.x = -Math.PI / 2; man.scale.set(R * 2 * 256 / 236, R * 2 * 256 / 236, 1); man.position.y = 0.06; g.add(man);   // 貼圖的外圈畫在半徑 236／256：放大到外圈剛好等於實際範圍
  const walls = [[0.45, 2.2, 1.6], [0.72, 3.0, -1.1], [1.0, 2.4, 0.8]].map(([k, hh, sp]) => { const geo = new THREE.CylinderGeometry(R * k, R * k * 1.06, hh, 40, 1, true), mat = hyIceMat(0xf2faff, 0.6, HY_WIND.clone());
    mat.map.wrapS = THREE.RepeatWrapping; mat.map.repeat.set(3, 1); mat.map.needsUpdate = true; geo.userData.fx = true; const m = new THREE.Mesh(geo, mat); m.position.y = hh / 2; g.add(m); return { m, sp }; });
  const flakes = []; for (let i = 0; i < 70; i++) { const m = new THREE.Mesh(GEO.sphLow, fxMat(HY_WHITE, 0.9)); m.scale.set(0.05 + Math.random() * 0.05, 0.05, 0.12 + Math.random() * 0.1); g.add(m); flakes.push({ m, a: Math.random() * 6.283, r: 0.6 + Math.random() * (R - 0.6), y: Math.random() * 4.5, s: 0.6 + Math.random() }); }
  g.userData = { man, walls, flakes }; return g; }
function hyStormFx(h, dt) { const g = h.hyStormG; if (!g || !h.hyStorm) return; const s = h.hyStorm, spd = 0.7 / s.gap, u = g.userData;
  g.position.set(h.x, 0.02, h.z); g.visible = !!(h.mesh && h.mesh.visible); const k = clamp((0.7 - s.gap) / 0.4, 0, 1), born = Math.min(1, (s.t || 0) / 0.5 + 0.2);
  u.man.rotation.z += dt * 0.25 * spd; u.man.material.opacity = (0.45 + 0.3 * k + 0.08 * Math.sin(G.t * 6)) * born;
  for (const w of u.walls) { w.m.material.map.offset.x += dt * 0.18 * w.sp * spd; w.m.rotation.y += dt * 0.4 * w.sp * spd; w.m.material.opacity = (0.45 + 0.35 * k) * born; }
  for (const f of u.flakes) { f.a += dt * f.s * 1.4 * spd; f.y -= dt * (1.2 + f.s); f.r -= dt * 0.25 * f.s; if (f.y < 0.1 || f.r < 0.5) { f.y = 4.5; f.r = 0.8 + Math.random() * (HY.eR - 0.8); }
    f.m.position.set(Math.cos(f.a) * f.r, f.y, Math.sin(f.a) * f.r); f.m.rotation.y = -f.a; } }
// 暴風雪的每一波：從她腳下往外推出一圈冰霜，打到的敵人身上迸出冰屑
function hyStormPulse(h) { if (FX.length > 215) return; const r = new THREE.Mesh(RING_GEO, fxMat(HY_WHITE, 0.7)); r.rotation.x = -Math.PI / 2;
  addFx(r, 0.45, (f, k) => { r.position.set(h.x, 0.12, h.z); r.scale.setScalar(0.8 + k * (HY.eR - 0.8)); r.material.opacity = 0.7 * (1 - k); }); }
// 開著暴風雪時再按一次＝收招：不看魔力、不看冷卻（不然魔力快沒了想關也關不掉）
{ const _tc = tryCast;
  tryCast = function (h, slot, x, z) { const r = RAW(h); if (isHanyue(r) && r.hyStorm && slotSkill(r, slot) === 'hy_storm') { hyStormStop(r); r.cds[slot] = SK.hy_storm.cd; return null; } return _tc.apply(this, arguments); }; }

// ---------- R 大雪崩：一道往前推的雪牆 ----------
const HY_AVAL = [], HY_ICE = [], HY_DRIFT = [];
// 雪印：一片邊緣不規則、中間濃四周淡的雪（三種形狀輪流用，每片隨機轉角度、大小），疊起來就是一條自然的雪痕
const HY_DRIFT_TEX = [0, 1, 2].map(seed => canvasTex(256, 256, (c, w) => { let r = seed * 9301 + 49297; const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
  for (let i = 0; i < 46; i++) { const a = rnd() * 6.283, d = Math.pow(rnd(), 0.7) * 92, x = 128 + Math.cos(a) * d * 1.15, y = 128 + Math.sin(a) * d * 0.85, rr = 22 + rnd() * 34, g = c.createRadialGradient(x, y, 0, x, y, rr);
    const blue = rnd() < 0.3; g.addColorStop(0, blue ? 'rgba(214,232,246,0.55)' : 'rgba(255,255,255,0.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, rr, 0, 7); c.fill(); }
  for (let i = 0; i < 40; i++) { c.fillStyle = 'rgba(255,255,255,' + (0.4 + rnd() * 0.5) + ')'; c.beginPath(); c.arc(40 + rnd() * 176, 50 + rnd() * 156, 1 + rnd() * 2.2, 0, 7); c.fill(); } }));   // 亮晶晶的雪粒
function hyDrift(x, z, ang, W) { const m = new THREE.Mesh(HY_PLANE, hyIceMat(0xffffff, 0, HY_DRIFT_TEX[(Math.random() * 3) | 0])); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.random() * 6.283;
  const s = W * (0.75 + Math.random() * 0.45); m.scale.set(s * 1.15, s, 1); m.position.set(x + (Math.random() - 0.5) * 0.8, 0.05 + Math.random() * 0.02, z + (Math.random() - 0.5) * 0.8); scene.add(m);
  let mound = null; if (Math.random() < 0.55) { mound = new THREE.Mesh(HY_SNOW_GEO, HY_SNOW_M[0]); const r = 0.35 + Math.random() * 0.4, lx = (Math.random() - 0.5) * W * 0.9; mound.scale.set(r * 1.3, r * 0.45, r); mound.position.set(x + Math.cos(ang) * lx, 0, z - Math.sin(ang) * lx); mound.rotation.y = Math.random() * 6; scene.add(mound); }
  HY_DRIFT.push({ m, mound, born: G.t, life: 3.2 + Math.random() * 0.8 }); }
function hyDriftTick() { for (let i = HY_DRIFT.length - 1; i >= 0; i--) { const d = HY_DRIFT[i], k = (G.t - d.born) / d.life;
    if (k >= 1) { scene.remove(d.m); disposeObj(d.m); if (d.mound) scene.remove(d.mound); HY_DRIFT.splice(i, 1); continue; }
    d.m.material.opacity = 0.95 * Math.min(1, k * 10) * (k < 0.5 ? 1 : (1 - k) / 0.5); if (d.mound) d.mound.position.y = -0.4 * Math.max(0, k - 0.45) / 0.55; } }   // 雪堆最後慢慢沉進地面
// 大雪崩的樣子：施放時身後一大團雪炸開；一道比人還高的雪浪（捲起來的浪頭＋一顆顆翻滾的大雪塊＋往上噴的雪霧）往前衝，
// 經過的地面留下一整片積雪慢慢淡掉；雪浪衝過的這段時間畫面一直震動。雪塊用一般有光影的材質（看起來有份量），不是發光的特效。
const HY_SNOW_GEO = new THREE.IcosahedronGeometry(1, 0);
const HY_SNOW_M = [new THREE.MeshStandardMaterial({ color: 0xf6faff, roughness: 0.9, flatShading: true }), new THREE.MeshStandardMaterial({ color: 0xcfe2f2, roughness: 0.85, flatShading: true })];
const HY_PUFF_GEO = new THREE.IcosahedronGeometry(1, 2), HY_PUFF_M = [new THREE.MeshStandardMaterial({ color: 0xf8fbff, emissive: 0x6a7c8c, roughness: 1 }), new THREE.MeshStandardMaterial({ color: 0xdcebf8, emissive: 0x4a6278, roughness: 1 })];
function hyAval(hp, L, x, z) {
  const h = RAW(hp), a = dirTo(h, x, z, HY.rLen, true), aw = rgAw(h, 'hy_aval'), W = HY.rW;
  const g = new THREE.Group(); g.rotation.y = a.ang;   // 群組裡：+z＝雪浪前進的方向、x＝左右
  // 浪頭：一團團圓滾滾的雪雲，繞著橫軸往前翻滾（前面往下捲、後面往上翻），中間高、兩邊矮，看起來像整片雪往前湧
  const puffs = []; for (let i = 0; i < 46; i++) { const m = new THREE.Mesh(HY_PUFF_GEO, HY_PUFF_M[i % 3 ? 0 : 1]); g.add(m);
    const lx = (Math.random() - 0.5) * (W + 2), edge = 1 - Math.pow(Math.abs(lx) / (W / 2 + 1), 2) * 0.55;
    puffs.push({ m, x: lx, edge, th: Math.random() * 6.283, rr: 0.5 + Math.random() * 0.9, sz: (0.75 + Math.random() * 0.75) * (0.6 + edge * 0.4), sp: 2.2 + Math.random() * 1.4 }); }
  const rocks = []; for (let i = 0; i < 12; i++) { const m = new THREE.Mesh(HY_SNOW_GEO, HY_SNOW_M[i % 2]); const sc = 0.4 + Math.random() * 0.5; m.scale.set(sc, sc * 0.85, sc); g.add(m);
    rocks.push({ m, x: (Math.random() - 0.5) * (W + 1.5), z: -Math.random() * 3.2, y: 0.6 + Math.random() * 3.4, ph: Math.random() * 6.283, sp: 4 + Math.random() * 5 }); }
  scene.add(g); HY_AVAL.push({ hp, h, L, x: h.x, z: h.z, nx: a.nx, nz: a.nz, d: 0, g, puffs, rocks, hit: new Set(), aw, lastIce: 0, lastDrift: -1, ang: a.ang, done: 0 });
  // 起手：身後的雪炸開、天上落下一陣雪
  for (let i = 0; i < 3; i++) fxBurst(h.x - a.nx * 1.5, 1 + i, h.z - a.nz * 1.5, 0xf4f9ff, 14, 7, 0.3, 0.8); fxRing(h.x, h.z, 4, 0xe8f6ff, 0.5); hySnowFall(h.x, h.z, 5, 30, 8, 0.8);
  G.shake = Math.max(G.shake, 0.9); sfx('hy_aval');
}
function hyAvalTick(dt) {
  for (let i = HY_AVAL.length - 1; i >= 0; i--) { const v = HY_AVAL[i];
    if (v.done) { v.done += dt; v.g.scale.setScalar(Math.max(0.01, 1 - v.done * 3)); if (v.done > 0.4) { scene.remove(v.g); HY_AVAL.splice(i, 1); } continue; }   // 衝到底：浪頭縮掉（地上的雪印各自慢慢淡掉）
    const d0 = v.d; v.d = Math.min(HY.rLen, v.d + HY.rSpd * dt);
    const fx = v.x + v.nx * v.d, fz = v.z + v.nz * v.d; v.g.position.set(fx, 0, fz); G.shake = Math.max(G.shake, 0.32);
    for (const p of v.puffs) { p.th -= dt * p.sp; const c = Math.cos(p.th), sn = Math.sin(p.th), H = 2.4 * p.edge; p.m.position.set(p.x, Math.max(p.sz * 0.6, H + sn * (1.1 + p.rr) * p.edge), -0.6 + c * (1.2 + p.rr)); p.m.scale.setScalar(p.sz * (0.9 + 0.15 * Math.sin(p.th * 2))); }
    for (const r of v.rocks) { r.m.position.set(r.x + Math.sin(G.t * 3 + r.ph) * 0.3, r.y + Math.abs(Math.sin(G.t * r.sp + r.ph)) * 0.9, r.z); r.m.rotation.x += dt * r.sp; r.m.rotation.z += dt * r.sp * 0.6; }
    while (v.lastDrift + 1.6 <= v.d) { v.lastDrift += 1.6; hyDrift(v.x + v.nx * v.lastDrift, v.z + v.nz * v.lastDrift, v.ang, HY.rW + 1); }   // 每推進一段，地上蓋一片雪印
    if (FX.length < 215) { for (let k = 0; k < 2; k++) { const lx = (Math.random() - 0.5) * HY.rW; fxBurst(fx + v.nz * lx + v.nx * 0.8, 2.6 + Math.random() * 1.2, fz - v.nx * lx + v.nz * 0.8, 0xf4f9ff, 4, 6, 0.22, 0.55); } }   // 浪頭往上噴的雪霧
    for (const e of units) { if (!isFoe(e) || v.hit.has(e)) continue; const dx = e.x - v.x, dz = e.z - v.z, al = dx * v.nx + dz * v.nz; if (al < d0 - 1 || al > v.d + 0.5 || Math.abs(dx * v.nz - dz * v.nx) > HY.rW / 2 + e.radius) continue;
      v.hit.add(e); damage(v.hp, e, HY.r(v.L) + 1.0 * getDmg(v.hp), true); frost(e, FROST.max, v.h); if (!e.boss && !e.fixed) { e.x += v.nx * 1.6; e.z += v.nz * 1.6; } if (e.onScreen !== false && FX.length < 220) fxBurst(e.x, 1.2, e.z, 0xcfeeff, 8, 5, 0.18, 0.5); }
    if (v.aw && v.d - v.lastIce >= 4) { hyIcePatch(v.x + v.nx * (v.lastIce + 2), v.z + v.nz * (v.lastIce + 2), v.ang, v.h); v.lastIce += 4; }   // 千里冰封：經過的地面一段一段結冰
    if (v.d >= HY.rLen) { v.done = 0.0001; fxBurst(fx, 1.5, fz, 0xf4f9ff, 24, 9, 0.35, 0.9); fxRing(fx, fz, 4, 0xe8f6ff, 0.5); } }
  for (let i = HY_ICE.length - 1; i >= 0; i--) { const p = HY_ICE[i], left = p.end - G.t; if (left <= 0) { scene.remove(p.m); disposeObj(p.m); HY_ICE.splice(i, 1); continue; }
    // 冰面：剛結冰時從中間往外擴開；最後 0.8 秒淡掉，冰晶縮回地面
    const age = G.t - p.born, grow = Math.min(1, age / 0.35), fade = Math.min(1, left / 0.8); p.ice.scale.set(p.sw * (0.4 + 0.6 * grow), p.sl * (0.4 + 0.6 * grow), 1); p.ice.material.opacity = 0.9 * fade * grow;
    for (const c of p.cr) { const g = Math.min(1, Math.max(0, (age - c.d) / 0.25)); c.m.scale.set(c.w, c.hh * g * fade, c.w); }
    p.acc += dt; const sec = p.acc >= 1; if (sec) p.acc -= 1;
    for (const e of units) if (isFoe(e)) { const dx = e.x - p.x, dz = e.z - p.z, al = dx * p.nx + dz * p.nz; if (Math.abs(al) > 2.2 || Math.abs(dx * p.nz - dz * p.nx) > HY.rW / 2 + e.radius) continue; addBuff(e, { id: 'hyice', dur: 0.25, ms: -HY.rAwSlow }); if (sec) frost(e, 1, p.h); } }
}
// 千里冰封的冰面貼圖：邊緣不規則、往外漸淡的一片冰，中間透出淡藍，邊上一圈白霜，表面有幾道白色裂紋和霜花亮點（做三種輪流用）
const HY_ICE_TEX = [0, 1, 2].map(seed => canvasTex(256, 256, (c, w) => { let r = seed * 7919 + 1237; const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
  const C = w / 2, pts = []; for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, rr = C * (0.72 + rnd() * 0.22); pts.push([C + Math.cos(a) * rr, C + Math.sin(a) * rr]); }
  const blob = () => { c.beginPath(); c.moveTo((pts[0][0] + pts[27][0]) / 2, (pts[0][1] + pts[27][1]) / 2); for (let i = 0; i < 28; i++) { const a = pts[i], b = pts[(i + 1) % 28]; c.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } c.closePath(); };
  c.filter = 'blur(6px)'; blob(); c.fillStyle = 'rgba(236,247,255,0.85)'; c.fill(); c.filter = 'none';
  c.save(); blob(); c.clip(); const g = c.createRadialGradient(C * 0.85, C * 0.8, 4, C, C, C * 0.85); g.addColorStop(0, 'rgba(150,205,250,0.75)'); g.addColorStop(0.65, 'rgba(178,222,255,0.6)'); g.addColorStop(1, 'rgba(240,250,255,0.2)');
  c.fillStyle = g; c.fillRect(0, 0, w, w);
  // 冰面上的反光斜紋
  c.globalAlpha = 0.35; c.fillStyle = '#ffffff'; for (let k = 0; k < 3; k++) { const y = 60 + k * 50 + rnd() * 20; c.beginPath(); c.moveTo(0, y); c.lineTo(w, y - 70); c.lineTo(w, y - 70 + 6 + rnd() * 8); c.lineTo(0, y + 6 + rnd() * 8); c.fill(); } c.globalAlpha = 1;
  // 裂紋：從幾個點往外分岔的細白線
  c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineCap = 'round';
  const crack = (x, y, a, len, wd, dep) => { c.lineWidth = wd; c.beginPath(); c.moveTo(x, y); let px = x, py = y; for (let k = 0; k < 4; k++) { a += (rnd() - 0.5) * 0.9; px += Math.cos(a) * len / 4; py += Math.sin(a) * len / 4; c.lineTo(px, py); } c.stroke();
    if (dep < 2) { crack(px, py, a + 0.6 + rnd() * 0.4, len * 0.6, wd * 0.6, dep + 1); crack(px, py, a - 0.6 - rnd() * 0.4, len * 0.55, wd * 0.6, dep + 1); } };
  for (let k = 0; k < 3; k++) crack(C + (rnd() - 0.5) * 60, C + (rnd() - 0.5) * 60, rnd() * 6.28, 50 + rnd() * 30, 2.2, 0);
  for (let k = 0; k < 60; k++) { c.fillStyle = 'rgba(255,255,255,' + (0.4 + rnd() * 0.6) + ')'; c.beginPath(); c.arc(rnd() * w, rnd() * w, 0.6 + rnd() * 1.8, 0, 7); c.fill(); }
  c.restore();
  // 邊緣一圈白霜
  blob(); c.lineWidth = 5; c.strokeStyle = 'rgba(255,255,255,0.7)'; c.filter = 'blur(2px)'; c.stroke(); c.filter = 'none'; }));
// 冰晶：細長的六角冰柱（有光影、半透明），幾根一叢從冰面長出來
const HY_CRYS_GEO = (() => { const g = new THREE.CylinderGeometry(0, 1, 1, 6, 1); g.translate(0, 0.5, 0); return g; })();
const HY_CRYS_M = new THREE.MeshStandardMaterial({ color: 0xd8f0ff, emissive: 0x3a6a90, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.85, flatShading: true });
function hyIcePatch(x, z, ang, h) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ang;
  // 冰面比每段間距長一點、寬度也略超出雪崩，前後段互相重疊，連成一整條不規則的冰路
  const sw = HY.rW * (1.2 + Math.random() * 0.2), sl = 6 + Math.random();
  const ice = new THREE.Mesh(HY_PLANE, hyIceMat(0xffffff, 0, HY_ICE_TEX[(Math.random() * 3) | 0])); ice.rotation.x = -Math.PI / 2; ice.rotation.z = Math.random() < 0.5 ? 0 : Math.PI; ice.position.y = 0.06 + Math.random() * 0.01; g.add(ice);
  const cr = []; const nc = 2 + ((Math.random() * 2) | 0);
  for (let k = 0; k < nc; k++) { const cx = (Math.random() - 0.5) * sw * 0.75, cz = (Math.random() - 0.5) * sl * 0.7, n = 3 + ((Math.random() * 3) | 0);
    for (let q = 0; q < n; q++) { const m = new THREE.Mesh(HY_CRYS_GEO, HY_CRYS_M), a = Math.random() * 6.28, rr = q ? 0.15 + Math.random() * 0.3 : 0;
      m.position.set(cx + Math.cos(a) * rr, 0, cz + Math.sin(a) * rr); m.rotation.set((Math.random() - 0.5) * 0.9 * (q ? 1 : 0.3), Math.random() * 6.28, (Math.random() - 0.5) * 0.9 * (q ? 1 : 0.3));
      const c = { m, w: q ? 0.07 + Math.random() * 0.06 : 0.12 + Math.random() * 0.05, hh: q ? 0.35 + Math.random() * 0.4 : 0.8 + Math.random() * 0.4, d: 0.1 + Math.random() * 0.25 }; m.scale.set(c.w, 0.001, c.w); g.add(m); cr.push(c); } }
  scene.add(g);
  HY_ICE.push({ m: g, ice, cr, sw, sl, born: G.t, x, z, nx: Math.sin(ang), nz: Math.cos(ang), end: G.t + HY.rAwT, acc: 0, h }); }

// ---------- 技能 ----------
const hyNote = () => TR`<br>【凍傷】寒月的普攻與每一波雪都讓敵人 +1 點凍傷：每點移速、攻速 -${Math.round(FROST.slow * 100)}%，疊到 ${FROST.max} 點凍住 ${FROST.freeze} 秒（首領 ${FROST.bossFreeze} 秒、緩速減半）；${FROST.decay} 秒沒有再被疊就開始一點一點退掉。`;
Object.assign(SK, {
  hy_snow: { name: TR('降雪'), icon: '🌨️', max: 4, mana: [70, 80, 90, 100], cd: [9, 8.5, 8, 7.5], target: 'point', range: 9, aoe: HY.qR, ai: 'aoe', anim: 'Spellcast_Raise',
    desc: L => TR`在指定範圍（半徑 ${HY.qR}）降下 ${HY.qN} 波雪，每 ${HY.qGap} 秒一波；每波造成 ${HY.q(L)}＋35% 攻擊力的傷害並 +1 凍傷——站在裡面吃滿五波的敵人會剛好被凍住。` + hyNote(),
    cast(h, L, x, z) { hySnow(h, L, x, z); } },
  hy_path: { name: TR('雪中引路'), icon: '🛤️', max: 4, mana: [60, 65, 70, 75], cd: [16, 15, 14, 13], target: 'point', range: HY.wLen, clamp: true, aoe: 1.3, ai: 'escape', anim: 'Spellcast_Shoot',
    desc: L => TR`朝指定方向，從寒月腳下鋪出一條長 ${HY.wLen}、寬 ${HY.wW} 的光之隧道，持續 ${HY.wT(L)} 秒：我方英雄與召喚物在路上移速 +${Math.round(HY.wSpdL(L) * 100)}%，而且可以直接穿過敵人和防禦塔；敵人在路上移速 -${Math.round(HY.wSlow * 100)}%。` + hyNote(),
    cast(h, L, x, z) { hyPath(h, L, x, z); } },
  hy_storm: { name: TR('暴風雪'), icon: '❄️', max: 4, mana: 20, cd: 0.6, target: 'none', aoe: HY.eR, ai: 'self', anim: 'Spellcast_Long', demoRing: HY.eR,
    desc: L => TR`【開關】按一下開始、再按一下停止（沒有冷卻，開著時每秒消耗 ${HY.eDrain(L)} 魔力）。以寒月為中心 ${HY.eR} 範圍內不停降下暴風雪，每一波造成 ${HY.e(L)}＋15% 攻擊力的傷害並 +1 凍傷。<br>【越放越密】一開始每 ${HY.eGap0} 秒一波，之後每一波間隔縮短 ${HY.eGapStep} 秒，最快每 ${HY.eGapMin} 秒一波；收招後重新算。<br>施法時寒月站著不動、不能普攻，一移動就收招。` + hyNote(),
    cast(h, L) { hyStormStart(h, L); } },
  hy_aval: { name: TR('大雪崩'), icon: '🏔️', max: 3, ult: true, mana: [150, 200, 250], cd: [80, 72, 64], target: 'point', range: 18, aoe: HY.rW / 2, ai: 'line', anim: 'Spellcast_Raise',
    desc: L => TR`往指定方向引發一道寬 ${HY.rW}、長 ${HY.rLen} 的大雪崩，一路穿透；被捲到的敵人受到 ${HY.r(L)}＋100% 攻擊力的傷害，並直接疊滿 ${FROST.max} 點凍傷（立刻凍住，首領 ${FROST.bossFreeze} 秒）。` + hyNote(),
    cast(h, L, x, z) { hyAval(h, L, x, z); } },
});
for (const k of ['hy_snow', 'hy_path', 'hy_storm', 'hy_aval']) SK[k].sc = 'int';
// 施放前的範圍預覽（indicator.js 在 ui.js 之後才載入：等全部載完再登記）
addEventListener('DOMContentLoaded', () => { if (typeof SK_IND !== 'undefined') Object.assign(SK_IND, {
  hy_snow: { t: 'circle', r: h => (rgAw(h, 'hy_snow') ? HY.qAwR : HY.qR) }, hy_path: { t: 'line', len: HY.wLen, w: HY.wW / 2 }, hy_storm: { t: 'self', r: HY.eR }, hy_aval: { t: 'line', len: HY.rLen, w: HY.rW / 2 } }); });

// ---------- 每一格 ----------
const _update21 = update;
update = function (dt) { _update21(dt); for (const h of G.heroes) if (isHanyue(h)) { hyStormTick(h, dt); rsRibbons(h, dt, HY_RIBDEF); } if (HY_PATHS.length) hyPathTick(dt); if (HY_AVAL.length || HY_ICE.length) hyAvalTick(dt); if (HY_DRIFT.length) hyDriftTick(); };
const _sync21 = syncMeshes;
syncMeshes = function (dt) { _sync21(dt); for (const h of G.heroes) if (isHanyue(h)) { hyStormFx(h, dt); hyMotes(h, dt); } };
const _kill21 = kill;
kill = function (u, src) { if (isHanyue(u)) hyStormStop(u); return _kill21(u, src); };
const _resetWorld21 = resetWorld;
resetWorld = function () {
  for (const p of HY_PATHS) hyPathFree(p); HY_PATHS.length = 0;
  for (const v of HY_AVAL) scene.remove(v.g); HY_AVAL.length = 0; for (const d of HY_DRIFT) { scene.remove(d.m); disposeObj(d.m); if (d.mound) scene.remove(d.mound); } HY_DRIFT.length = 0; for (const p of HY_ICE) { scene.remove(p.m); disposeObj(p.m); } HY_ICE.length = 0;
  for (const h of G.heroes) if (isHanyue(h)) { hyStormStop(h); if (h.hyStormG) { disposeObj(h.hyStormG); h.hyStormG = null; } if (h.hyMote) { scene.remove(h.hyMote); disposeObj(h.hyMote); h.hyMote = null; } }
  for (const u of units) if (u.hyGhost) u.hyGhost = 0;
  return _resetWorld21.apply(this, arguments); };

// 身邊一直飄著幾點細雪（她走到哪裡，雪就跟到哪裡）
function hyMotes(h, dt) { if (!h.hyMote) { const g = new THREE.Group(); for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(GEO.sphLow, fxMat(HY_WHITE, 0.8)); m.scale.setScalar(0.04 + Math.random() * 0.03); m.userData = { a: Math.random() * 6.283, r: 0.6 + Math.random() * 0.7, y: Math.random() * 2.6, s: 0.5 + Math.random() }; g.add(m); } h.hyMote = g; scene.add(g); }
  const g = h.hyMote; g.visible = !!(h.alive && h.mesh && h.mesh.visible); if (!g.visible) return; g.position.set(h.x, 0, h.z);
  for (const m of g.children) { const d = m.userData; d.a += dt * d.s * 0.8; d.y -= dt * 0.35 * d.s; if (d.y < 0.2) d.y = 2.8; m.position.set(Math.cos(d.a) * d.r, d.y, Math.sin(d.a) * d.r); } }

// ---------- 專屬武器：月華披帛 ----------
sig('hanyue', { recipe: 680, name: TR('月華披帛'), icon: '🧣', comps: ['starcrown'], stats: { int: 60, mp: 300, mpReg: 5, cdr: 0.1 }, flags: { hanyue: 1 },
  note: TR('【普攻】打中後，寒氣彈到旁邊最近的一隻敵人（30% 攻擊力的傷害、+1 凍傷）。<br>【凍傷】寒月讓敵人凍住的時間 +0.5 秒（首領不加）。') });
Object.assign(SIG_FLAG_SK, { hanyue: ['hy_snow', () => TR('普攻的寒氣會彈到旁邊一隻；凍住時間 +0.5 秒')] });

// ---------- 外型：東方仙女（嫦娥的感覺）——雙環髮髻、白衣拖地長裙、寬袖、紅色披帛繞過肩後；身邊飄著細雪 ----------
Object.assign(HERO_LOOK, { hanyue: { base: 'Mage', skin: 'hanyue', recolor: { hue: 0, sat: 0.06, lit: 2.2, dark: [0.125, 0, 0.25, 0.1875] }, show: [],   // dark：頭髮維持黑色
  anims: { atk: ['Spellcast_Shoot'], cast: 'Spellcast_Raise' } } });
// 披帛的兩端：從兩手垂下、跑起來會飄的兩條長帶（畫法沿用蘿賽塔的緞帶）；肩後拱起來的那一段是模型的一部分（HERO_PARTS 裡的 hyStrip）
const HY_RIBDEF = [{ at: 'hand', left: true, col: 0xe0485c, seg: 0.24, w: 0.15, long: 3.2, flare: 0.5 }, { at: 'hand', left: false, col: 0xd03044, seg: 0.24, w: 0.15, long: 3.2, flare: 0.5 }];
// 一條扁的飄帶（披帛）：沿著曲線做成有寬度的帶子，顏色從 c0 漸層到 c1；width 可以是函式（k＝0～1）
function hyStrip(pts, width, c0, c1, n) {
  const cur = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2]))), N = n || 40, pos = [], col = [], idx = [], A = new THREE.Color(c0), B = new THREE.Color(c1), up = new THREE.Vector3(0, 0, 1);
  for (let i = 0; i <= N; i++) { const k = i / N, p = cur.getPointAt(k), t = cur.getTangentAt(k), s = new THREE.Vector3().crossVectors(t, up).normalize(), w = (typeof width === 'function' ? width(k) : width) / 2;
    if (s.lengthSq() < 0.01) s.set(1, 0, 0); pos.push(p.x - s.x * w, p.y - s.y * w, p.z - s.z * w, p.x + s.x * w, p.y + s.y * w, p.z + s.z * w);
    const c = A.clone().lerp(B, Math.abs(k - 0.5) * 2); col.push(c.r, c.g, c.b, c.r, c.g, c.b); if (i < N) { const j = i * 2; idx.push(j, j + 1, j + 2, j + 1, j + 3, j + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.55, emissive: 0x2a0408, emissiveIntensity: 0.6 }));
}
// 旋轉體（長裙、袖子）：profile＝[[半徑, 高度], …] 由上往下
const hyLathe = (profile, seg) => new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(p[0], p[1])), seg || 28);
Object.assign(HERO_PARTS, {
  hanyue(b, c) { const white = M(0xf6f8fc, 0x1c2026, { roughness: 0.65 }), pale = M(0xd6e6f6, 0x142030, { roughness: 0.6 }), blue = M(0x6a9ee0, 0x0c1c3a, { roughness: 0.55 }), silver = M(0xe4ecf4, 0x203040, { metalness: 0.8, roughness: 0.25 }),
      red = M(0xc8202e, 0x2a0406, { roughness: 0.6 }), hair = M(0x0a0a10, 0, { roughness: 0.45 }), ice = M(0xbfe8ff, 0x2a5a7a, { roughness: 0.15, metalness: 0.2 }), petal = M(0xffffff, 0x3a4048, { roughness: 0.6 });
    white.side = pale.side = blue.side = red.side = THREE.DoubleSide;
    // ----- 頭：雙環髮髻（兩個往上翹的髮環）、額前一彎銀色月牙冠、側邊一朵雪絨花、兩條垂到肩後的長髮 -----
    if (b.head) { b.head.add(mk(GEO.sph, hair, 0, 0.96, -0.1, 0.24, 0.16, 0.22));
      for (const s of [-1, 1]) { const loop = mk(GEO.torus, hair, s * 0.18, 1.16, -0.1, 0.16, 0.16, 0.9); loop.rotation.set(0, Math.PI / 2, s * 0.45); b.head.add(loop); }
      const moon = mk(GEO.torus, silver, 0, 0.86, 0.3, 0.13, 0.13, 0.35); moon.rotation.set(0.2, 0, Math.PI); b.head.add(moon, mk(GEO.sphLow, ice, 0, 0.92, 0.34, 0.04, 0.04, 0.03));
      const fl = new THREE.Group(); fl.position.set(0.3, 0.92, 0.04); fl.rotation.set(-0.3, 0.5, -0.6);
      for (let i = 0; i < 8; i++) { const p = mk(GEO.sph, petal, Math.sin(i * Math.PI / 4) * 0.1, 0, Math.cos(i * Math.PI / 4) * 0.1, 0.045, 0.02, 0.085); p.rotation.y = i * Math.PI / 4; fl.add(p); }
      fl.add(mk(GEO.sphLow, M(0xf4e8a0, 0x3a3010), 0, 0.02, 0, 0.045, 0.03, 0.045)); b.head.add(fl);
      for (const s of [-1, 1]) b.head.add(hyStrip([[s * 0.32, 0.5, -0.22], [s * 0.36, 0.1, -0.3], [s * 0.3, -0.35, -0.34]], k => 0.16 * (1 - k * 0.5), 0x0a0a10, 0x0a0a10, 10)); }
    // ----- 上身：白色交領（淡藍滾邊）；披帛從兩肘繞過肩後、在頭後方拱起來 -----
    if (b.chest) { b.chest.add(mk(GEO.sph, white, 0, 0.1, 0.02, 0.4, 0.32, 0.34));
      for (const s of [-1, 1]) { const l = mk(GEO.box, pale, s * 0.08, 0.26, 0.31, 0.035, 0.44, 0.02); l.rotation.z = s * 0.55; b.chest.add(l); }
      b.chest.add(hyStrip([[-0.66, -0.1, 0.16], [-0.78, 0.35, -0.05], [-0.7, 0.72, -0.42], [-0.36, 0.9, -0.66], [0, 0.94, -0.72], [0.36, 0.9, -0.66], [0.7, 0.72, -0.42], [0.78, 0.35, -0.05], [0.66, -0.1, 0.16]], 0.2, 0xc8202e, 0xf2869a, 56)); }
    // ----- 手臂：寬大的長袖，從手肘往下垂到大腿 -----
    for (const s of ['l', 'r']) { const arm = b['upperarm' + s], fa = b['lowerarm' + s]; if (arm) arm.add(mk(GEO.cyl8, white, 0, 0.14, 0, 0.17, 0.34, 0.17));
      if (fa) fa.add(mk(hyLathe([[0.16, 0], [0.22, 0.2], [0.32, 0.45], [0.4, 0.7], [0.38, 0.74]], 16), white, 0, -0.05, 0, 1, 1, 1)); }
    // ----- 長裙：從胸口一路拖到地上（把底模的皮帶、腰包整個蓋住），下襬一圈淡藍漸層與銀色月牙、星點 -----
    const hips = b.hips || b.spine; if (hips) {
      hips.add(mk(hyLathe([[0.44, 0.46], [0.46, 0.2], [0.5, 0.0], [0.62, -0.4], [0.8, -0.78], [1.0, -1.1], [1.08, -1.24]]), white, 0, 0, 0, 1, 1, 1));
      // 下半截是淡藍的外裙（參考圖二的藍白配色）
      hips.add(mk(hyLathe([[0.64, -0.38], [0.86, -0.78], [1.06, -1.1], [1.14, -1.25], [1.14, -1.27]]), M(0x8cb8ec, 0x10243a, { roughness: 0.55, side: THREE.DoubleSide }), 0, 0, 0, 1, 1, 1));
      hips.add(mk(hyLathe([[0.9, -0.92], [1.02, -1.1], [1.12, -1.25], [1.12, -1.27]]), blue, 0, 0, 0, 1.005, 1, 1.005));
      hips.add(mk(hyLathe([[0.47, 0.44], [0.48, 0.16]]), red, 0, 0, 0, 1.03, 1, 1.03));   // 高腰的紅腰帶（同時蓋住底模的皮帶）
      for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; if (i % 2) hips.add(mk(GEO.sphLow, silver, Math.sin(a) * 1.04, -1.0, Math.cos(a) * 1.04, 0.03, 0.03, 0.03));
        else { const m = mk(GEO.torus, silver, Math.sin(a) * 1.05, -1.02, Math.cos(a) * 1.05, 0.07, 0.07, 0.35); m.rotation.y = a; hips.add(m); } } }
    // ----- 左手：托著一朵小冰花 -----
    if (b.handslotl) { const g = new THREE.Group(); for (let i = 0; i < 6; i++) { const p = mk(GEO.octa, ice, Math.sin(i * Math.PI / 3) * 0.08, 0.06, Math.cos(i * Math.PI / 3) * 0.08, 0.03, 0.02, 0.08); p.rotation.y = i * Math.PI / 3; g.add(p); } b.handslotl.add(g); } },
});

// ---------- 音效（合成的）----------
const _sfx21 = sfx;
sfx = function (k) {
  if (!/^hy_/.test(k)) return _sfx21(k);
  if (typeof SFX_VOL !== 'undefined' && SFX_VOL.v <= 0) return;
  try { switch (k) {
    case 'hy_snow': sNoise(0.35, 0.05, 2200, 600, 'highpass', 0.6); sTone('sine', 1568, 1318, 0.25, 0.025, 0.02); break;   // 細雪落地：沙沙聲＋一點清脆的高音
    case 'hy_shatter': sNoise(0.3, 0.12, 3200, 900, 'highpass', 0.5); sTone('triangle', 2093, 1046, 0.3, 0.05, 0.01); sTone('sine', 1318, 659, 0.4, 0.04, 0.02); break;   // 冰花碎開
    case 'hy_path': sTone('sine', 880, 1318, 0.4, 0.04, 0.03); sTone('sine', 1318, 1760, 0.5, 0.03, 0.08); break;   // 引路：往上爬的兩個清亮音
    case 'hy_storm': sNoise(0.9, 0.09, 900, 300, 'bandpass', 0.8); sTone('sine', 196, 146, 0.8, 0.05, 0.1); break;   // 起風
    case 'hy_gust': sNoise(0.5, 0.05, 700, 260, 'bandpass', 0.9); break;
    case 'hy_aval': sNoise(1.4, 0.2, 400, 80, 'lowpass', 0.6); sTone('sine', 80, 40, 1.3, 0.12, 0.05); sNoise(0.8, 0.08, 2600, 800, 'highpass', 0.4); break;   // 雪崩：低沉的轟隆聲
  } } catch (e) {}
};

// ---------- 電腦隊友怎麼用寒月的招 ----------
// 大雪崩：權重 4 以上就放（首領算 4）——原本要 5，單獨打首領時不會放大招（2026-10-31 平衡測試發現）
function hyAi(h, foes) {
  if (!foes.length) { if (h.hyStorm) hyStormStop(h); return; }
  const cnt = (x, z, r) => { let n = 0; for (const e of foes) if (Math.hypot(e.x - x, e.z - z) < r + e.radius) n += e.boss ? 4 : e.elite ? 2 : 1; return n; };
  if (h.hyStorm) { if (cnt(h.x, h.z, HY.eR) === 0 || h.mp < h.maxMp * 0.15) hyStormStop(h); return; }   // 暴風雪開著：周圍沒怪或魔力快沒了就收
  if (rgCan(h, 3)) { const b = jyBestCone(h, foes, 18, 0.98, true); if (b && b.n >= 4 && !tryCast(h, 3, b.x, b.z)) return; }
  if (rgCan(h, 0)) { let best = null, bn = 0; for (const e of foes) { if (Math.hypot(e.x - h.x, e.z - h.z) > 9) continue; const n = cnt(e.x, e.z, HY.qR); if (n > bn) { bn = n; best = e; } } if (best && (bn >= 3 || best.boss) && !tryCast(h, 0, best.x, best.z)) return; }
  if (rgCan(h, 2) && cnt(h.x, h.z, HY.eR - 1) >= 5 && h.mp > h.maxMp * 0.5) { tryCast(h, 2, h.x, h.z); return; }
  if (rgCan(h, 1) && h.hp < h.maxHp * 0.35 && cnt(h.x, h.z, 6) >= 2) { const dx = CORE_POS.x - h.x, dz = CORE_POS.z - h.z, l = Math.hypot(dx, dz) || 1; tryCast(h, 1, h.x + dx / l * HY.wLen, h.z + dz / l * HY.wLen); }   // 殘血：鋪一條路往家的方向跑
}
const _aiCast21 = aiCast;
aiCast = function (h, foes) { if (h.key === 'hanyue') return hyAi(h, foes); return _aiCast21(h, foes); };
