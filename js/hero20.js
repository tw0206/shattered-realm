'use strict';
// ================= 第 20 位英雄：提線微光·諾艾爾（改版《同台異夢》）=================
// 這個檔案要在 hero19.js 之後載入（沿用 hero15.js 的延遲、覺醒判斷工具、hero17.js 的緞帶條）。設計稿：下一版_設計稿.md。
// 核心：諾艾爾本人不攻擊，所有攻擊都由木偶騎士「蘭斯」執行；蘭斯打不死、敵人也打不到它，弱點在本人。
//   提線＝蘭斯最遠只能離她 NP.leash，超過會被線拉回來；線碰到的敵人會緩速。
//   普攻＝諾艾爾點誰，蘭斯就衝過去打誰（傷害吃諾艾爾的攻擊力與攻速）。

// ---------- 資料 ----------
HEROES.noel = { name: TR('提線微光·諾艾爾'), short: TR('諾'), realm: TR('艾爾蘭'), role: TR('傀儡師・操控'), color: '#d8a24a',
  desc: TR('艾爾蘭小鎮木偶戲班的女兒，從小說話結巴，只有躲在幕後操著木偶騎士「蘭斯」時才說得出完整的話。裂隙之夜，是蘭斯擋在孩子們前面——她這才明白，木偶的勇氣一直是她自己的。本人不出手，由打不死的蘭斯替她戰鬥。'),
  base: { hp: 560, mp: 300, dmg: 31, armor: 2, atkInt: 1.15, range: 8, speed: 5.5, hpReg: 1.5, mpReg: 1.2 }, grow: { hp: 60, mp: 26, dmg: 3.8, armor: 0.38 }, proj: 0xffe8b0,
  skills: ['np_rush', 'np_whirl', 'np_leap', 'np_strings'], build: ['blade', 'gloves', 'boots', 'stormblades', 'axe', 'flameblade', 'godslayer', 'gem', 'bulwark'] };
Object.assign(HERO_ATTR, { noel: { pri: 'agi', str: [15, 1.6], agi: [25, 3.0], int: [17, 1.7] } });
HEROES.noel.attr = HERO_ATTR.noel; HEROES.noel.pri = 'agi'; HERO_KEYS.push('noel');

// 要調整強度改這裡
const NP = {
  leash: 9, leashSig: 13, slow: 0.2,          // 蘭斯最遠離諾艾爾多遠；絲線碰到的敵人緩速多少
  atkMul: 1.6, cleave: 0.5, cleaveR: 2.2,      // 蘭斯的普攻：諾艾爾攻擊力的幾倍；旁邊的敵人吃幾成、範圍
  speed: 9,                                    // 蘭斯跑多快
  qLen: 9, qW: 1.3, q: L => 60 + 55 * L,       // Q 直衝：衝多遠、多寬、每一趟的傷害（＋80% 攻擊力）
  wR: 2.8, w: L => 75 + 60 * L, wKnock: 2.4,   // W 迴旋：繞著諾艾爾掃一圈的半徑、傷害（＋70% 攻擊力）、擊退
  eRange: 16, eR: 2.6, e: L => 110 + 85 * L, eStun: 1.0, eRecall: 3,   // E 天降：最遠、落地範圍、傷害（＋100% 攻擊力）、暈眩、幾秒內可以收線
  rR: 7, rT: L => 2.5 + 0.25 * L, rBossT: 0.8, r: L => 170 + 150 * L,  // R 萬縷：範圍、吊起幾秒、首領只吊多久、摔下來的傷害（＋120% 攻擊力）
};
NP.rRNow = h => NP.rR;   // （專屬武器原本的「萬縷範圍 +30%」改成弓手木偶的箭雨，見 hero20b.js）
const isNoel = u => !!u && u.kind === 'hero' && u.key === 'noel';
const npLeash = h => (h.flags && h.flags.noel ? NP.leashSig : NP.leash);
const NP_GOLD = 0xffd27a, NP_SILK = 0xfff2c8;

// ---------- 木偶騎士蘭斯的模型：木頭騎士，關節是圓球，臉是畫上去的笑臉 ----------
let _npFaceTex = null;
// 木偶的臉：跟遊戲裡其他角色一樣的Q版畫法——兩顆大大的黑眼睛（帶反光）、淡淡的腮紅、小小的微笑；整顆頭是溫暖的木頭色
function npFaceTex() { return _npFaceTex || (_npFaceTex = canvasTex(512, 256, (c, w, hh) => { const g = c.createLinearGradient(0, 0, 0, hh); g.addColorStop(0, '#c08a52'); g.addColorStop(1, '#9a6634'); c.fillStyle = g; c.fillRect(0, 0, w, hh);
  c.strokeStyle = 'rgba(90,50,20,0.18)'; c.lineWidth = 3; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(0, 20 + i * 26); c.bezierCurveTo(150, 10 + i * 26, 360, 34 + i * 26, 512, 18 + i * 26); c.stroke(); }   // 木紋
  const X = 128; c.fillStyle = '#1a1210'; for (const dx of [-24, 24]) { c.beginPath(); c.ellipse(X + dx, 122, 11, 16, 0, 0, 7); c.fill(); }
  c.fillStyle = '#fff'; for (const dx of [-24, 24]) { c.beginPath(); c.arc(X + dx + 4, 114, 4.5, 0, 7); c.fill(); c.beginPath(); c.arc(X + dx - 3, 128, 2, 0, 7); c.fill(); }   // 眼睛的反光
  c.fillStyle = 'rgba(235,110,110,0.55)'; for (const dx of [-40, 40]) { c.beginPath(); c.ellipse(X + dx, 146, 11, 7, 0, 0, 7); c.fill(); }   // 腮紅
  c.strokeStyle = '#5a2a14'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.arc(X, 146, 9, 0.25, Math.PI - 0.25); c.stroke(); })); }   // 小小的微笑
// Gemini 畫的五官與木紋（js/np_faces.js）：圖載好就換上；讀不到就繼續用上面程式畫的那張。蘭斯和蘿蘋各一張臉（表情不同）
const NP_IMG = {}, _npFaceK = {};
const NP_WOOD_TEX = canvasTex(512, 256, (c, w, hh) => { c.fillStyle = '#b07a44'; c.fillRect(0, 0, w, hh); });
function npFaceTexK(k) { if (_npFaceK[k]) return _npFaceK[k]; const base = npFaceTex().image; _npFaceK[k] = canvasTex(512, 256, c => c.drawImage(base, 0, 0)); npFaceUpgrade(k); return _npFaceK[k]; }
function npFaceUpgrade(k) { const t = _npFaceK[k], w = NP_IMG.wood, f = NP_IMG[k]; if (!t || !w) return; const c = t.image.getContext('2d');
  c.drawImage(w, 0, 0, 512, 256); if (f) c.drawImage(f, 48, 50, 160, 160); t.needsUpdate = true; }   // 圓頭的正面在貼圖的 x＝128 一帶（球的貼圖展開後，前方在四分之一的位置）
const npWoodMat = tint => new THREE.MeshStandardMaterial({ map: NP_WOOD_TEX, color: tint || 0xa07850, roughness: 0.65 });
if (typeof NP_IMG_SRC !== 'undefined') for (const k in NP_IMG_SRC) { const im = new Image(); im.onload = () => { NP_IMG[k] = im;
  if (k === 'wood') { const c = NP_WOOD_TEX.image.getContext('2d'); c.drawImage(im, 0, 0, 512, 256); NP_WOOD_TEX.needsUpdate = true; } for (const q in _npFaceK) npFaceUpgrade(q); }; im.src = NP_IMG_SRC[k]; }
// o（7.02 魔偶之書用）：base／skin／show／anims／atkSpeed 換底模與武器，cloth＝罩袍顏色；不給就是原本的蘭斯
function npPuppetModel(o = {}) {
  const c = makeChar({ base: o.base || 'Knight', skin: o.skin || 'npPuppet', recolor: { all: true, sat: 0, lit: 1.05 }, mul: 0xd09a62, show: o.show || ['1H_Sword'], holdMul: 0xc08850, shadow: true,
    anims: o.anims || { idle: 'Idle_Combat', atk: ['1H_Melee_Attack_Chop', '1H_Melee_Attack_Slice_Diagonal', '1H_Melee_Attack_Stab'], cast: '1H_Melee_Attack_Chop' }, atkSpeed: o.atkSpeed || 1.8 }), b = c.bones;
  const wood = npWoodMat(), woodL = M(0xb07a44, 0, { roughness: 0.65 }), red = o.cloth ? M(o.cloth, 0x0c0c10, { roughness: 0.6 }) : M(0x8a1018, 0x180204, { roughness: 0.6 }), gold = M(0xc8961e, 0x302000, { metalness: 0.7, roughness: 0.3 });
  // 關節：手肘、膝蓋、肩膀各一顆木球
  for (const n of ['upperarml', 'upperarmr', 'lowerarml', 'lowerarmr', 'upperlegl', 'upperlegr', 'lowerlegl', 'lowerlegr']) if (b[n]) b[n].add(mk(GEO.sphLow, wood, 0, 0, 0, 0.13, 0.13, 0.13));
  // 頭：一顆上了亮漆的木頭圓頭（蓋住原本的頭），正面畫著木偶臉；頭上一圈金冠帶、一撮紅羽、一個綁線的金環
  if (b.head) { const hd = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), new THREE.MeshStandardMaterial({ map: npFaceTexK('lance'), roughness: 0.6, metalness: 0 })); hd.position.set(0, 0.5, 0.02); hd.scale.set(0.6, 0.64, 0.6); hd.castShadow = true; b.head.add(hd);
    const band = mk(GEO.torus, gold, 0, 0.86, 0.02, 0.5, 0.5, 1.2); band.rotation.x = Math.PI / 2; b.head.add(band);
    for (let i = 0; i < 4; i++) { const sp = mk(GEO.cone6, gold, Math.sin(i * 1.5708) * 0.42, 0.98, 0.02 + Math.cos(i * 1.5708) * 0.42, 0.06, 0.14, 0.06); b.head.add(sp); }   // 小王冠的尖
    for (let i = 0; i < 3; i++) b.head.add(mk(GEO.sph, red, 0, 1.1 + i * 0.05, -0.06 - i * 0.12, 0.08, 0.24, 0.08));
    b.head.add(mk(GEO.torus, gold, 0, 1.16, 0.14, 0.09, 0.09, 0.3)); }
  // 身上：紅色罩袍（前後兩片）＋金色十字，看得出是「玩具騎士」；腰上一條金帶
  if (b.chest) { for (const z of [0.33, -0.31]) { const tb = mk(GEO.box, red, 0, 0.1, z, 0.56, 0.62, 0.03); b.chest.add(tb);
      b.chest.add(mk(GEO.box, gold, 0, 0.12, z + Math.sign(z) * 0.02, 0.07, 0.44, 0.02), mk(GEO.box, gold, 0, 0.22, z + Math.sign(z) * 0.02, 0.3, 0.07, 0.02)); }
    for (const s of [-1, 1]) b.chest.add(mk(GEO.sphLow, gold, s * 0.12, 0.62, 0, 0.04, 0.04, 0.04)); }   // 肩上綁線的金環
  // 手腕、腳踝：深色木榫（一看就是關節接起來的）
  for (const n of ['handl', 'handr', 'footl', 'footr']) if (b[n]) { const d = mk(GEO.cyl8, wood, 0, 0, 0, 0.09, 0.16, 0.09); d.rotation.z = Math.PI / 2; b[n].add(d); }
  c.root.scale.setScalar(1.08);
  return c;
}
// 動作照常播（停格會讓畫面看起來在卡）；木偶的感覺改成被線吊著：身體輕輕上下晃、左右擺（見 syncMeshes 的掛鉤）
function npPuppetAnim(u, dt) { animChar(u, dt); }
const npEaseOut = k => 1 - (1 - k) * (1 - k), npEaseIO = k => k * k * (3 - 2 * k);

function npSpawn(h) {
  const c = npPuppetModel(), a = h.face + 2.4;
  const u = makeSummonUnit(h, { name: TR('蘭斯'), npPuppet: true, mesh: c.root, char: c, anim: npPuppetAnim, x: h.x + Math.sin(a) * 2, z: h.z + Math.cos(a) * 2, hp: 1e9, dmg: 1, armor: 99, atkInt: 1, atkRange: 1.6, speed: NP.speed,
    radius: 0.6, height: 2.8, life: 1e12, scan: 0, leashR: 99, offX: 1.6, offZ: -1.4 });
  u.untarget = true; u.invuln = true; h.np = u; npStars(u.x, 1.4, u.z, 12, NP_GOLD, 2.5, 0.7); npChips(u.x, u.z, 6, 2); return u;
}
const npOk = h => h.np && h.np.alive && units.includes(h.np);

// ---------- 絲線：從諾艾爾手上的木十字，連到蘭斯的頭和雙手 ----------
const NP_LINE_MAT = new THREE.LineBasicMaterial({ color: NP_SILK, transparent: true, opacity: 0.85 });
const NP_SEG = 10;   // 每條線分幾段畫（線會彎，不是直的）
function npLines(h) {
  const u = h.np; if (!h.npLn) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(5 * NP_SEG * 2 * 3), 3)); h.npLn = new THREE.LineSegments(g, NP_LINE_MAT); h.npLn.frustumCulled = false; scene.add(h.npLn); }
  const show = h.alive && npOk(h) && h.mesh && h.mesh.visible && u.mesh.visible; h.npLn.visible = !!show; if (!show) return;
  // 線的彎曲：蘭斯動得越快，線的中段越往「後面」甩（像鞭子轉圈時鞭身拖在後面）；平常也微微下垂
  const dt = Math.max(1 / 120, G.dtLast || 1 / 60), vx = u.npPx === undefined ? 0 : (u.x - u.npPx) / dt, vz = u.npPz === undefined ? 0 : (u.z - u.npPz) / dt; u.npPx = u.x; u.npPz = u.z;
  const kk = Math.min(1, dt * 10); u.npVx = (u.npVx || 0) + (clamp(vx, -60, 60) - (u.npVx || 0)) * kk; u.npVz = (u.npVz || 0) + (clamp(vz, -60, 60) - (u.npVz || 0)) * kk;
  const lag = 0.075, bx = clamp(-u.npVx * lag, -3, 3), bz = clamp(-u.npVz * lag, -3, 3), sag = 0.35 + Math.min(1.2, dist(u, h) * 0.06);
  const P = h.npLn.geometry.attributes.position.array, cb = h.char && h.char.npCross, rb = h.char && h.char.npBar, A = new THREE.Vector3(), B = new THREE.Vector3();
  if (cb) cb.getWorldPosition(A); else A.set(h.x, 3, h.z); if (rb) rb.getWorldPosition(B); else B.copy(A);
  // 左手的木十字：頭、左手；右手的橫桿：右手、雙腳
  let o = 0; [['head', A], ['handslotl', A], ['handslotr', B], ['lowerlegl', B], ['lowerlegr', B]].forEach(([n, src], i) => { const bn = u.char && u.char.bones[n], v = new THREE.Vector3(); if (bn) { bn.getWorldPosition(v); if (n === 'head') v.y += 1.0; } else v.set(u.x, 2, u.z);
    const w = 1 + i * 0.06; let qx = src.x, qy = src.y, qz = src.z;
    for (let j = 1; j <= NP_SEG; j++) { const t = j / NP_SEG, bend = Math.sin(Math.PI * Math.pow(t, 0.8)) * w, x = src.x + (v.x - src.x) * t + bx * bend, y = Math.max(0.2, src.y + (v.y - src.y) * t - sag * Math.sin(Math.PI * t)), z = src.z + (v.z - src.z) * t + bz * bend;
      P[o++] = qx; P[o++] = qy; P[o++] = qz; P[o++] = x; P[o++] = y; P[o++] = z; qx = x; qy = y; qz = z; } });
  h.npLn.geometry.attributes.position.needsUpdate = true;
}
// 推開敵人：不瞬移，0.25 秒內滑過去（越滑越慢）
const NP_SHOVE = [];
function npShove(e, nx, nz, d, dur) { if (!e || e.boss || !e.alive || e.kind === 'tower' || e.kind === 'core') return; dur = dur || 0.25; for (let i = NP_SHOVE.length - 1; i >= 0; i--) if (NP_SHOVE[i].e === e) NP_SHOVE.splice(i, 1); NP_SHOVE.push({ e, nx, nz, d, dur, t: 0 }); }
function npShoveTick(dt) { for (let i = NP_SHOVE.length - 1; i >= 0; i--) { const q = NP_SHOVE[i], e = q.e, k0 = Math.min(1, q.t / q.dur); q.t += dt; const k1 = Math.min(1, q.t / q.dur), m = x => 1 - (1 - x) * (1 - x), s = (m(k1) - m(k0)) * q.d;
    if (e.alive) { e.x = clamp(e.x + q.nx * s, -MAP + 2, MAP - 2); e.z = clamp(e.z + q.nz * s, -MAP + 2, MAP - 2); } if (k1 >= 1 || !e.alive) NP_SHOVE.splice(i, 1); } }
// 諾艾爾本人「用力一扯」：雙手往上拉、身體往後仰一下
function npYank(h, dur) { h.npYk = { t: 0, dur: dur || 0.45 }; h.reqAnim = 'Spellcast_Raise'; h.reqSpeed = 1.8; }
// 絲線碰到的敵人緩速（線＝諾艾爾到蘭斯的那一段）
function npLineSlow(h) { const u = h.np, dx = u.x - h.x, dz = u.z - h.z, L2 = dx * dx + dz * dz; if (L2 < 4) return;
  for (const e of units) { if (!isFoe(e)) continue; const t = clamp(((e.x - h.x) * dx + (e.z - h.z) * dz) / L2, 0, 1), px = h.x + dx * t - e.x, pz = h.z + dz * t - e.z;
    if (px * px + pz * pz < (0.6 + e.radius) * (0.6 + e.radius)) addBuff(e, { id: 'npslow', dur: 0.35, ms: -NP.slow }); } }

// ---------- 技能 ----------
Object.assign(SK, {
  np_rush: { name: TR('突刺・直衝'), icon: '🪆', max: 4, mana: [45, 50, 55, 60], cd: [7, 6.5, 6, 5.5], target: 'point', range: 14, aoe: NP.qW, ai: 'line', anim: 'Spellcast_Shoot',
    desc: L => TR`蘭斯朝指定方向直線衝出 ${NP.qLen} 距離，撞穿路上所有敵人，衝到底被絲線拉回諾艾爾身邊、回程再撞一次；每一趟造成 ${NP.q(L)}＋80% 攻擊力的傷害，去程會把敵人往前推。`,
    cast(h, L, x, z) { npRush(h, L, x, z); } },
  np_whirl: { name: TR('迴旋・護主'), icon: '🌀', max: 4, mana: [60, 65, 70, 75], cd: [11, 10, 9, 8], target: 'none', aoe: NP.wR + 0.6, ai: 'self', anim: 'Spellcast_Long', demoRing: 3,
    desc: L => TR`蘭斯被拉回來，以諾艾爾為圓心繞一圈橫掃，${NP.wR + 0.6} 範圍內的敵人受到 ${NP.w(L)}＋70% 攻擊力的傷害並被往外擊退 ${NP.wKnock}。`,
    cast(h, L) { npWhirl(h, L); } },
  np_leap: { name: TR('天降・收線'), icon: '🎪', max: 4, mana: 70, cd: [13, 12, 11, 10], target: 'point', range: NP.eRange, aoe: NP.eR, ai: 'aoe', anim: 'Spellcast_Raise',
    desc: L => TR`蘭斯被拋上高空，從最遠 ${NP.eRange} 的地方落到目標背後重擊，${NP.eR} 範圍內的敵人受到 ${NP.e(L)}＋100% 攻擊力的傷害並暈眩 ${NP.eStun} 秒。落地後 ${NP.eRecall} 秒內再按一次「收線」（不耗魔力）：把被砸中的那隻敵人一路拖回諾艾爾面前（首領不會被拖走）。`,
    cast(h, L, x, z) { npLeap(h, L, x, z); } },
  np_strings: { name: TR('萬縷・提線劇場'), icon: '🧵', max: 3, ult: true, mana: [150, 200, 250], cd: [90, 80, 70], target: 'none', aoe: NP.rR, ai: 'self', anim: 'Spellcast_Summon', demoRing: 5,
    desc: L => TR`蘭斯放出無數絲線，以蘭斯為中心 ${NP.rR} 範圍內的敵人全部被吊起來 ${NP.rT(L)} 秒（離地、不能動、不能攻擊；首領只吊 ${NP.rBossT} 秒）。時間到時諾艾爾一扯，所有被吊的敵人被拉到蘭斯身邊摔在一起，受到 ${NP.r(L)}＋120% 攻擊力的傷害（首領不會被拉走）。`,
    cast(h, L) { npStrings(h, L); } },
});
for (const k of ['np_rush', 'np_whirl', 'np_leap', 'np_strings']) SK[k].sc = 'agi';
// E 落地後可以收線的那 3 秒：再按一次 E 直接收線，不用再點施放地點（電腦按鍵、手機點按鈕都一樣），也不檢查魔力（收線本來就不耗魔力）
{ const recallNow = () => { const h = G.player; return !!(h && isNoel(h) && h.npRecall && G.t < h.npRecall.until); }, mana0 = SK.np_leap.mana;
  Object.defineProperty(SK.np_leap, 'target', { get: () => recallNow() ? 'none' : 'point', configurable: true });
  Object.defineProperty(SK.np_leap, 'mana', { get: () => recallNow() ? 0 : mana0, configurable: true }); }

// 木偶的「演出」：放招時由這裡接管蘭斯的位置，演完才回到一般的跟隨／攻擊
const npAct = (h, a) => { const u = h.np; if (!u) return; u.npA = Object.assign({ t: 0 }, a); u.target = null; u.moving = true; };
// ---------- 諾艾爾的特效共用：星星（微光）、木屑、金線、聚光燈 ----------
const NP_STAR_TEX = canvasTex(64, 64, (c, w) => { c.translate(32, 32); c.fillStyle = '#fff'; c.shadowColor = '#fff'; c.shadowBlur = 8; c.beginPath();
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832 - Math.PI / 2, r = i % 2 ? 9 : 24; i ? c.lineTo(Math.cos(a) * r, Math.sin(a) * r) : c.moveTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); });
// 星星：從一點往外飄、一閃一閃、慢慢轉
function npStars(x, y, z, n, col, spd, dur, size) { for (let i = 0; i < n && FX.length < 232; i++) { const m = new THREE.SpriteMaterial({ map: NP_STAR_TEX, color: col || NP_GOLD, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); m.userData.fx = true;
  const sp = new THREE.Sprite(m), a = Math.random() * 6.283, v = (spd || 2) * (0.4 + Math.random() * 0.8), vy = (Math.random() - 0.3) * (spd || 2), ph = Math.random() * 6, sz = (size || 0.35) * (0.6 + Math.random() * 0.8), d = (dur || 0.6) * (0.7 + Math.random() * 0.6);
  addFx(sp, d, (f, k) => { const t = f.t; sp.position.set(x + Math.sin(a) * v * t, y + vy * t, z + Math.cos(a) * v * t); sp.scale.setScalar(sz * (0.6 + 0.4 * Math.abs(Math.sin(t * 14 + ph)))); m.rotation = ph + t * 3; m.opacity = 1 - k * k; }); } }
// 木屑：小木片往上噴、轉著掉回地上
const NP_CHIP_MAT = M(0xb07a44, 0, { roughness: 0.7 });
function npChips(x, z, n, spd) { for (let i = 0; i < n && FX.length < 232; i++) { const m = new THREE.Mesh(GEO.box, NP_CHIP_MAT), a = Math.random() * 6.283, v = (spd || 4) * (0.5 + Math.random() * 0.7), vy = 3 + Math.random() * 4, r0 = Math.random() * 12, r1 = Math.random() * 12, s = 0.06 + Math.random() * 0.08;
  addFx(m, 0.75, (f, k) => { const t = f.t, e = k < 0.8 ? 1 : (1 - k) / 0.2; m.position.set(x + Math.sin(a) * v * t, Math.max(0.05, 0.4 + vy * t - 12 * t * t), z + Math.cos(a) * v * t); m.rotation.set(r0 * t, r1 * t, 0); m.scale.set(s * 2 * e, s * 0.5 * e, s * e); }); } }
// 一條金線：從諾艾爾拉到蘭斯，閃一下就淡掉
function npThread(h, u, dur) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(6), 3)); g.userData.fx = true; const ln = new THREE.Line(g, new THREE.LineBasicMaterial({ color: NP_GOLD, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); ln.material.userData.fx = true; ln.frustumCulled = false;
  addFx(ln, dur, (f, k) => { const P = g.attributes.position.array; P[0] = h.x; P[1] = 2.2; P[2] = h.z; P[3] = u.x; P[4] = 1.4 + (u.npY || 0); P[5] = u.z; g.attributes.position.needsUpdate = true; ln.material.opacity = 1 - k; }); }
// 舞台聚光燈：天降的落點先打一道光，蘭斯落下時燈熄
function npSpot(x, z, r, dur) { const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.3, r, 10, 24, 1, true), fxMat(0xfff0c8, 0)); cone.geometry.userData.fx = true; const disc = new THREE.Mesh(DISC_GEO, fxMat(0xfff0c8, 0)); disc.rotation.x = -Math.PI / 2;
  const g = new THREE.Group(); g.add(cone, disc); cone.position.y = 5; disc.position.y = 0.1; disc.scale.setScalar(r);
  addFx(g, dur, (f, k) => { g.position.set(x, 0, z); const o = Math.min(1, f.t / 0.12) * (k < 0.85 ? 1 : (1 - k) / 0.15); cone.material.opacity = 0.12 * o; disc.material.opacity = 0.22 * o; }); }
// Q 直衝
function npRush(hp, L, x, z) {
  const h = RAW(hp); if (!npOk(h)) return; const u = h.np, a = dirTo(u, x, z, NP.qLen, true), sx = u.x, sz = u.z, ex = clamp(sx + a.nx * NP.qLen, -MAP + 2, MAP - 2), ez = clamp(sz + a.nz * NP.qLen, -MAP + 2, MAP - 2);
  const hitOut = new Set(), hitBack = new Set(); sfx('n_rush'); u.face = u.faceT = a.ang; u.reqAnim = '1H_Melee_Attack_Stab'; u.reqSpeed = 1.6;
  const sweep = (px, pz, qx, qz, set, push) => { for (const e of enemiesInRadius((px + qx) / 2, (pz + qz) / 2, Math.hypot(qx - px, qz - pz) / 2 + NP.qW + 1)) { if (set.has(e)) continue; const dx = qx - px, dz = qz - pz, l2 = dx * dx + dz * dz || 1, t = clamp(((e.x - px) * dx + (e.z - pz) * dz) / l2, 0, 1), ox = px + dx * t - e.x, oz = pz + dz * t - e.z;
    if (ox * ox + oz * oz > (NP.qW + e.radius) * (NP.qW + e.radius)) continue; set.add(e); damage(hp, e, NP.q(L) + getDmg(h) * 0.8, false); if (push) npShove(e, a.nx, a.nz, 1.4, 0.22); npStars(e.x, 1.3, e.z, 3, NP_GOLD, 2.5, 0.4, 0.3); npChips(e.x, e.z, 2, 3); } };
  npThread(h, u, 0.75); const aw = rgAw(h, 'np_rush');
  // 覺醒「連環衝」：衝到底不回來，轉向最近（還沒撞過）的敵人再衝一次，最多三段，最後才被線拉回
  npAct(h, { kind: 'rush', seg: 1, sx, sz, ex, ez, t0: 0, step(dt, q) { const out = 0.32, back = 0.38; let px = u.x, pz = u.z; const tt = q.t - q.t0;
    if (q.back === undefined && tt < out) { const k = npEaseOut(tt / out); u.x = q.sx + (q.ex - q.sx) * k; u.z = q.sz + (q.ez - q.sz) * k; sweep(px, pz, u.x, u.z, hitOut, true); npStars(u.x, 1.2, u.z, 1, NP_SILK, 0.6, 0.45, 0.32); return false; }
    if (q.back === undefined) { const nx2 = aw && q.seg < 3 ? units.filter(e => isFoe(e) && !hitOut.has(e) && dist2(e.x, e.z, u.x, u.z) < 64 && dist(e, h) < npLeash(h)).sort((p, r) => dist(p, u) - dist(r, u))[0] : null;
      if (nx2) { const dx = nx2.x - u.x, dz = nx2.z - u.z, l = Math.hypot(dx, dz) || 1, len = Math.min(NP.qLen * 0.8, l + 2); a.nx = dx / l; a.nz = dz / l; q.seg++; q.sx = u.x; q.sz = u.z; q.ex = clamp(u.x + a.nx * len, -MAP + 2, MAP - 2); q.ez = clamp(u.z + a.nz * len, -MAP + 2, MAP - 2); q.t0 = q.t;
        u.face = u.faceT = Math.atan2(a.nx, a.nz); u.reqAnim = '1H_Melee_Attack_Stab'; u.reqSpeed = 1.6; sfx('n_rush'); npStars(u.x, 1.2, u.z, 6, NP_GOLD, 3, 0.4); return false; }
      q.back = q.t; q.bx = u.x; q.bz = u.z; }
    const k = npEaseIO(Math.min(1, (q.t - q.back) / back)), tx = h.x + Math.sin(h.face + 2.4) * 1.6, tz = h.z + Math.cos(h.face + 2.4) * 1.6; u.x = q.bx + (tx - q.bx) * k; u.z = q.bz + (tz - q.bz) * k; u.faceT = Math.atan2(tx - q.bx, tz - q.bz); sweep(px, pz, u.x, u.z, hitBack, false);
    return k >= 1; } });
}
// W 迴旋
function npWhirl(hp, L) {
  const h = RAW(hp); if (!npOk(h)) return; const u = h.np, hit = new Set(), a0 = Math.atan2(u.x - h.x, u.z - h.z), turns = rgAw(h, 'np_whirl') ? 2 : 1, dur = 0.75 * turns, IN = 0.16, sx = u.x, sz = u.z; sfx('n_whirl');
  npAct(h, { kind: 'whirl', step(dt, q) { if (q.t < IN) { const k = npEaseIO(q.t / IN), r = NP.wR; u.x = sx + (h.x + Math.sin(a0) * r - sx) * k; u.z = sz + (h.z + Math.cos(a0) * r - sz) * k; u.faceT = a0 + Math.PI / 2; return false; }   // 先從原地飛到圈上，不瞬移
    const k = npEaseIO(Math.min(1, (q.t - IN) / dur)), ang = a0 + Math.PI * 2 * turns * k, r = NP.wR;
    u.x = h.x + Math.sin(ang) * r; u.z = h.z + Math.cos(ang) * r; u.faceT = ang + Math.PI / 2; h.face = h.faceT = ang; h.moving = false; if (q.t - IN < dt * 1.5) { h.reqAnim = 'Spellcast_Summon'; h.reqSpeed = 1.4; } npStars(u.x, 1.1, u.z, 1, NP_GOLD, 0.5, 0.5, 0.3);   // 諾艾爾跟著蘭斯原地轉身，雙手帶著線甩一圈
    if (!q.arc) { q.arc = new THREE.Mesh(new THREE.RingGeometry(r - 0.07, r + 0.07, 96, 1, a0 - Math.PI / 2, Math.PI * 2), fxMat(NP_GOLD, 0.8)); q.arc.geometry.userData.fx = true; q.arc.rotation.x = -Math.PI / 2; const arc = q.arc; addFx(arc, dur + 0.5, (f2, k2) => { arc.position.set(h.x, 0.14, h.z); arc.material.opacity = 0.8 * (f2.t < dur ? 1 : 1 - (f2.t - dur) / 0.5); }); }
    q.arc.geometry.setDrawRange(0, Math.ceil(96 * Math.min(1, k * turns)) * 6);   // 地上的金線圈：蘭斯掃到哪、線就畫到哪
    if (q.t % 0.18 < dt) u.reqAnim = '1H_Melee_Attack_Slice_Diagonal';
    const ti = Math.min(turns - 1, Math.floor(k * turns)), hs = q.hs || (q.hs = [new Set(), new Set()]);
    for (const e of enemiesInRadius(u.x, u.z, ti ? 2.6 : 1.6)) { if (hs[ti].has(e)) continue;   // 覺醒「刃舞」的第二圈：蘭斯伸出刀刃，掃得更寬
      hs[ti].add(e);
      damage(hp, e, NP.w(L) + getDmg(h) * 0.7, false); const dx = e.x - h.x, dz = e.z - h.z, l = Math.hypot(dx, dz) || 1; npShove(e, dx / l, dz / l, NP.wKnock, 0.3); npChips(e.x, e.z, 2, 3); }
    if (k >= 1) { npStars(h.x, 1, h.z, 10, NP_GOLD, 4, 0.5); return true; } return false; } });
}
// E 天降／收線
function npLeap(hp, L, x, z) {
  const h = RAW(hp); if (!npOk(h)) return; const u = h.np;
  if (h.npRecall && G.t < h.npRecall.until) { const m = lvOf(SK.np_leap.mana, L); npRecallNow(h); if (m) h.mp = Math.min(h.maxMp, h.mp + m); return; }   // 收線：不耗魔力（玩家操作時魔力本來就算 0；電腦隊友照原本扣了再退回）
  const a = dirTo(h, x, z, NP.eRange, false), cx = h.x + a.nx * a.d, cz = h.z + a.nz * a.d, tgt = nearestEnemy(cx, cz, 3);
  let lx = cx, lz = cz; if (tgt) { const dx = tgt.x - h.x, dz = tgt.z - h.z, l = Math.hypot(dx, dz) || 1; lx = tgt.x + dx / l * 1.4; lz = tgt.z + dz / l * 1.4; }   // 落在目標「背後」（離諾艾爾比較遠的那一側）
  lx = clamp(lx, -MAP + 2, MAP - 2); lz = clamp(lz, -MAP + 2, MAP - 2); const sx = u.x, sz = u.z, dur = 0.7; sfx('n_leap');
  npSpot(lx, lz, NP.eR * 0.6, dur + 0.25);
  npAct(h, { kind: 'leap', step(dt, q) { const k = Math.min(1, q.t / dur), m = npEaseIO(k); u.x = sx + (lx - sx) * m; u.z = sz + (lz - sz) * m; u.npY = Math.sin(Math.PI * Math.pow(k, 0.8)) * 6; u.faceT = Math.atan2(lx - sx, lz - sz);
    if (k < 1) return false; u.npY = 0; u.reqAnim = '1H_Melee_Attack_Chop'; u.reqSpeed = 1.6; sfx('n_land'); G.shake = Math.max(G.shake, 0.35);
    fxRing(lx, lz, NP.eR, NP_GOLD, 0.4); npChips(lx, lz, 14, 5); npStars(lx, 1, lz, 14, NP_GOLD, 5, 0.6, 0.4);
    for (const e of enemiesInRadius(lx, lz, NP.eR)) { damage(hp, e, NP.e(L) + getDmg(h) * 1.0, false); stun(e, NP.eStun); }
    if (rgAw(h, 'np_leap')) for (const e of enemiesInRadius(lx, lz, NP.eR)) addBuff(e, { id: 'npexpose', dur: 3, taken: 1.25 });
    const main = tgt && tgt.alive ? tgt : nearestEnemy(lx, lz, NP.eR); if (true) { const m0 = main && !main.boss ? main : null; h.npRecall = { e: m0, until: G.t + NP.eRecall, L }; h.npCdKeep = h.cds[2]; h.cds[2] = 0; }
    return true; } });
}
// 收線：蘭斯被絲線猛地扯回諾艾爾身邊，一路撞開敵人；被砸中的那隻一起被拖回來（首領不會被拖）
function npRecallNow(h, quiet) {
  const r = h.npRecall; h.npRecall = null; if (h.npCdKeep !== undefined) { h.cds[2] = h.npCdKeep; h.cdMax[2] = Math.max(h.cdMax[2], h.npCdKeep); h.npCdKeep = undefined; }
  if (!npOk(h)) return; const e = !quiet && r && r.e && r.e.alive && !r.e.boss ? r.e : null; if (!quiet) { npYank(h, 0.5); h.face = h.faceT = Math.atan2(h.np.x - h.x, h.np.z - h.z); }
  npReel(h, { hit: !quiet, drag: e, L: r && r.L || 1 });
}
// 把蘭斯捲回諾艾爾身邊：越拉越快（像被線猛扯）；hit＝路上撞開敵人；drag＝拖著一隻敵人一起回來
function npReel(h, o) {
  o = o || {}; const u = h.np; if (!u) return; const sx = u.x, sz = u.z, a = Math.atan2(sx - h.x, sz - h.z), tx = h.x + Math.sin(a) * 1.6, tz = h.z + Math.cos(a) * 1.6, d = Math.hypot(tx - sx, tz - sz);
  if (d < 0.5) return; const dur = clamp(0.12 + d * 0.022, 0.16, 0.42), hit = new Set(), e = o.drag, nx = (tx - sx) / (d || 1), nz = (tz - sz) / (d || 1);
  if (o.hit) sfx('n_pull'); if (e) stun(e, dur + 0.7);
  npAct(h, { kind: 'reel', step(dt, q) { const k = Math.min(1, q.t / dur), m = k * k * (1.6 - 0.6 * k), px = u.x, pz = u.z; u.x = sx + (tx - sx) * m; u.z = sz + (tz - sz) * m; u.faceT = Math.atan2(sx - tx, sz - tz); u.npY = Math.sin(Math.PI * k) * 0.8;
    npStars(u.x, 1.2, u.z, 1, NP_SILK, 0.6, 0.4, 0.3);
    if (e && e.alive) { e.x = u.x - nx * 0.9; e.z = u.z - nz * 0.9; }
    if (o.hit) for (const f of enemiesInRadius((px + u.x) / 2, (pz + u.z) / 2, Math.hypot(u.x - px, u.z - pz) / 2 + 1.4)) { if (f === e || hit.has(f)) continue; hit.add(f);
      damage(h, f, getDmg(h) * 0.6 + NP.e(o.L) * 0.3, false); const side = ((f.x - u.x) * nz - (f.z - u.z) * nx) >= 0 ? 1 : -1; npShove(f, nz * side, -nx * side, 2.2, 0.25); npChips(f.x, f.z, 2, 3); }   // 往兩側撞開
    if (k < 1) return false; u.npY = 0;
    if (e && e.alive) { damage(h, e, getDmg(h) * 0.8, false); npStars(e.x, 1.2, e.z, 8, NP_GOLD, 3, 0.5); npChips(e.x, e.z, 5, 3); if (rgAw(h, 'np_leap')) { npAct(h, { kind: 'combo', step(dt2, q2) { if (e.alive) { u.faceT = u.face = Math.atan2(e.x - u.x, e.z - u.z); u.moving = false; } return q2.t >= 0.75; } });   // 覺醒「背刺」：拖回來的那隻，蘭斯站定連打三下（換三種揮法）
      ['1H_Melee_Attack_Chop', '1H_Melee_Attack_Slice_Diagonal', '1H_Melee_Attack_Stab'].forEach((an, i) => rgLater(0.08 + i * 0.22, () => { if (!e.alive) return; if (u.char) u.char.play(an, true, 2.2, 0.04); damage(h, e, getDmg(h) * 0.8, false); sfx('n_hit'); npStars(e.x, 1.3, e.z, 4, NP_GOLD, 2.5, 0.35, 0.3); npChips(e.x, e.z, 2, 3); if (FX.length < 220) fxSlash(e.x, e.z, u.face + (i - 1) * 0.8, NP_GOLD, 1.4); })); } }
    return true; } });
}
// R 萬縷：吊起來，時間到一扯摔在一起
const NP_HANG = [];
function npStrings(hp, L) {
  const h = RAW(hp); let u = h.np; if (!npOk(h)) { if (!h.abClone) return; u = { x: h.x, z: h.z, height: 2.8, npDummy: true }; }   // 冥淵之書的白色分身沒有木偶：以分身自己為中心放萬縷
  const cx = u.x, cz = u.z, T = NP.rT(L), R = NP.rRNow(h); sfx('n_strings');
  fxRing(cx, cz, R, NP_SILK, 0.5); npStars(cx, 4, cz, 16, NP_SILK, 4, 0.8, 0.4); u.reqAnim = 'Cheer'; u.reqSpeed = 1.2; h.reqAnim = 'Spellcast_Summon'; h.reqSpeed = 1.2; if (!u.npDummy) h.face = h.faceT = Math.atan2(cx - h.x, cz - h.z);
  const list = []; for (const e of enemiesInRadius(cx, cz, R)) { const t = e.boss ? NP.rBossT : T; stun(e, t / (e.boss ? 0.4 : e.elite ? 0.65 : 1)); e.npHang = { t: 0, dur: e.boss ? t : t + 0.4, boss: e.boss }; list.push(e); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(Math.max(1, list.length) * 6), 3)); const ln = new THREE.LineSegments(g, NP_LINE_MAT); ln.frustumCulled = false; scene.add(ln);
  const cross = new THREE.Group(), cm = fxMat(NP_GOLD, 0); cross.add(new THREE.Mesh(GEO.box, cm), new THREE.Mesh(GEO.box, cm)); cross.children[0].scale.set(0.25, 0.25, 4.2); cross.children[1].scale.set(3.6, 0.25, 0.25); cross.children[1].position.z = -0.6;   // 頭頂的大木十字（主控十字）
  for (const [px, pz] of [[0, 2.1], [0, -2.1], [1.8, -0.6], [-1.8, -0.6]]) { const k = new THREE.Mesh(GEO.sphLow, cm); k.position.set(px, 0, pz); k.scale.setScalar(0.28); cross.add(k); } cross.position.set(cx, 6.2, cz); scene.add(cross);
  NP_HANG.push({ h, u, hp, L, list, ln, t: 0, T, cx, cz, cross, cm, aw: rgAw(h, 'np_strings') });
  npAct(h, { kind: 'strings', step(dt, q) { u.x = cx; u.z = cz; u.moving = false; u.npY = 1.2 + Math.sin(q.t * 3) * 0.2 + (q.t > T ? Math.min(1, (q.t - T) / 0.3) * 0.8 : 0); return q.t >= T + 0.6; } });   // 吊著的時候蘭斯飄在半空中操線，不會跑回主人身邊
}
function npHangTick(dt) {
  for (const s of NP_HANG.slice()) { s.t += dt; const P = s.ln.geometry.attributes.position.array, top = new THREE.Vector3(s.cx, 6.0, s.cz); if (s.cross) { s.cross.rotation.y = s.t * 0.6; s.cross.position.y = 6.2 + Math.sin(s.t * 2) * 0.15 + (s.pull ? s.pull * 3 : 0); s.cm.opacity = 0.85 * Math.min(1, s.t / 0.25); }
    s.list.forEach((e, i) => { const y = e.alive && e.npHang ? e.npHang.y || 0 : e.alive && e.npPull ? e.npPull.y || 0 : 0; P[i * 6] = top.x; P[i * 6 + 1] = top.y; P[i * 6 + 2] = top.z; P[i * 6 + 3] = e.x; P[i * 6 + 4] = (e.height || 2) + y + 0.3; P[i * 6 + 5] = e.z; });
    s.ln.geometry.attributes.position.needsUpdate = true; s.ln.visible = s.h.alive;
    if (s.aw && !s.awDone && s.t >= s.T * 0.5) { s.awDone = true; const live = s.list.filter(e => e.alive && !e.boss); for (let i = 0; i + 1 < live.length; i += 2) { damage(s.hp, live[i], getDmg(s.h) * 0.6, false); damage(s.hp, live[i + 1], getDmg(s.h) * 0.6, false); fxBeam(V3(live[i].x, 2.2, live[i].z), V3(live[i + 1].x, 2.2, live[i + 1].z), NP_GOLD, 0.25, 0.06); } }   // 覺醒：被吊著的敵人兩兩互打一次
    if (s.t < s.T) continue;
    if (!s.pull) { s.pull = 0; npYank(s.h, 0.5); sfx('n_pull');   // 時間到：諾艾爾一扯，吊著的怪被拖向中央（不瞬移）
      for (const e of s.list) { if (!e.alive) continue; const y0 = e.npHang ? e.npHang.y || 1.2 : 0; e.npHang = null; stun(e, 0.8);
        if (e.boss) { e.npPull = null; continue; } const a = Math.random() * 6.283, d = 0.8 + Math.random() * 1.6; e.npPull = { sx: e.x, sz: e.z, tx: s.cx + Math.sin(a) * d, tz: s.cz + Math.cos(a) * d, y0, t: 0 }; } }
    // 先被線往上提（0.3 秒，升到 3 公尺多，水平只動一點點），停半拍，再朝中央俯衝砸下（0.28 秒，越落越快）
    s.pull += dt; const UP = 0.3, DIVE = 0.28, PT = UP + DIVE, k = Math.min(1, s.pull / PT), PEAK = 3.4;
    for (const e of s.list) if (e.alive && e.npPull) { const q = e.npPull; let hm, y;
      if (s.pull < UP) { const a = s.pull / UP, eo = 1 - (1 - a) * (1 - a); hm = 0.12 * eo; y = q.y0 + (PEAK - q.y0) * eo; }
      else { const b = Math.min(1, (s.pull - UP) / DIVE), ei = b * b; hm = 0.12 + 0.88 * ei; y = PEAK * (1 - ei); }
      e.x = q.sx + (q.tx - q.sx) * hm; e.z = q.sz + (q.tz - q.sz) * hm; q.y = y; }
    if (k < 1) continue;
    const i = NP_HANG.indexOf(s); NP_HANG.splice(i, 1); scene.remove(s.ln); s.ln.geometry.dispose(); if (s.cross) { scene.remove(s.cross); s.cm.dispose(); } sfx('n_slam'); G.shake = Math.max(G.shake, 0.55);
    fxRing(s.cx, s.cz, 3, NP_GOLD, 0.5); npChips(s.cx, s.cz, 20, 6); npStars(s.cx, 1, s.cz, 18, NP_GOLD, 6, 0.7, 0.45); s.u.npY = 0;
    for (const e of s.list) { if (!e.alive) continue; e.npPull = null; if (e.mesh) { e.mesh.position.y = 0; e.mesh.rotation.z = 0; } damage(s.hp, e, NP.r(s.L) + getDmg(s.h) * 1.2, false); }   // 摔在萬縷的正中央（不是主人身邊）
  }
}

// ---------- 普攻與本人：諾艾爾不出手，有目標時站在後面下指令，蘭斯去打 ----------
const _attackStep20 = attackStep;
attackStep = function (u, dt) { if (!isNoel(u)) return _attackStep20(u, dt);
  const t = u.target; if (!t || !t.alive) return; const d = dist(u, t) - t.radius - u.radius;
  if (d > u.atkRange && !(u.order && u.order.type === 'hold')) { moveTo(u, t.x, t.z, dt, 0); return; } u.moving = false; u.faceT = Math.atan2(t.x - u.x, t.z - u.z);
  if (npOk(u) && !u.np.npA) u.np.npCmd = t; };
// 蘭斯的一般行為：有演出就演；諾艾爾有目標就去打；否則跟在她身邊。離太遠一律被線拉回
// 演出：演完的那一段才清掉（演出中途接了下一段，例如收線接連打三下，要留著）
function npPuppetUpdate(u, dt) {
  const h = u.owner; if (!h) return; const L = npLeash(h);
  if (!h.alive) { u.npA = null; u.target = null; u.moving = false; u.loopAnim = null; return; }
  if (u.npA) { const q = u.npA; q.t += dt; let done = false; try { done = q.step(dt, q); } catch (e) { console.error(e); done = true; } if (done || q.t > 4) { if (u.npA === q) u.npA = null; u.npY = 0; } return; }
  if (u.stunT > 0) u.stunT = 0;
  const dh = dist(u, h); if (dh > L + 0.5) { u.npCmd = null; npReel(h); return; }   // 離太遠：被線捲回來
  let t = u.npCmd; if (t && (!isFoe(t) || dist(t, h) > L + 2)) t = u.npCmd = null;
  if (!t && !(h.order && h.order.type === 'move')) { const n = nearestEnemy(u.x, u.z, 6, true); if (n && dist(n, h) < L) t = n; }   // 諾艾爾沒下指令（也沒在走路）時，蘭斯自己打身邊的怪，不會呆站著
  if (!t && h.order && h.order.type === 'move') t = null;
  if (t) { const d = dist(u, t) - t.radius - u.radius;
    if (d > u.atkRange) { moveTo(u, t.x, t.z, dt, 0); return; }
    u.moving = false; u.faceT = Math.atan2(t.x - u.x, t.z - u.z);
    if (u.atkCd <= 0) { u.atkCd = getAtkInt(h); u.swingT = 0.3; u.atkPick = (u.atkPick || 0) + 1; npHit(h, u, t); }
    return; }
  if (dh > 4.5 && !h.npRecall) { npReel(h); return; }   // 沒事做又離得遠：捲回身邊，不用走的
  npFollow(u, h, 1, dt);
}
// 木偶跟著諾艾爾走：站在她的斜後方兩側（蘭斯右、蘿蘋左），不貼在背後。
// 她在走的時候木偶一路跟著走（快追上時放慢成跟她一樣的速度），不會「追到→停→又追」一格一格地卡；她停下來時，木偶走到位置才停。
function npFollow(u, h, side, dt) {
  const a = h.face + side * 2.0, tx = h.x + Math.sin(a) * 2.1, tz = h.z + Math.cos(a) * 2.1, dx = tx - u.x, dz = tz - u.z, d = Math.hypot(dx, dz);
  if (h.moving) u.npFol = true; else if (!u.npFol && d > 1.1) u.npFol = true;
  if (!u.npFol) { u.moving = false; u.faceT = h.face; return; }
  if (!h.moving && d < 0.3) { u.npFol = false; u.moving = false; u.faceT = h.face; return; }
  const sp = d > 1.2 ? getSpeed(u) : Math.max(getSpeed(h), d / 0.25), st = Math.min(d, sp * dt);
  if (d > 0.01) { u.x += dx / d * st; u.z += dz / d * st; } u.moving = h.moving || d > 0.3; u.faceT = h.moving ? h.face : Math.atan2(dx, dz);
}
function npHit(h, u, t) {
  const dmg = getDmg(h) * NP.atkMul; damage(h, t, dmg, false); npStars(t.x, 1.3, t.z, 2, NP_GOLD, 2, 0.35, 0.28); npChips(t.x, t.z, 1, 2);
  for (const e of enemiesInRadius(t.x, t.z, NP.cleaveR)) if (e !== t) damage(h, e, dmg * NP.cleave, false);
  if (h.isPlayer || sndIn(u.x, u.z, 0)) sfx('n_hit');
}
const _summonUpdate20 = summonUpdate;
summonUpdate = function (u, dt) { if (u.npPuppet) return npPuppetUpdate(u, dt); return _summonUpdate20(u, dt); };

// ---------- 每一格 ----------
function npTick(h, dt) {
  if (!npOk(h)) npSpawn(h);
  const u = h.np; if (dist2(u.x, u.z, h.x, h.z) > 40 * 40) { u.x = h.x + 1.5; u.z = h.z - 1.5; u.npA = null; }   // 主人傳送走了：跟過去
  h.npAcc = (h.npAcc || 0) + dt; if (h.npAcc >= 0.25) { h.npAcc = 0; npLineSlow(h); }
  if (h.npRecall && G.t >= h.npRecall.until) npRecallNow(h, true);   // 過期沒收線：冷卻照原本的算
}
const _sync20 = syncMeshes;
syncMeshes = function (dt) { _sync20(dt);
  for (const h of G.heroes) if (isNoel(h) && h.np) { const u = h.np; if (u.mesh) { u.npPh = (u.npPh || 0) + dt; const sw = u.npA ? 0.4 : 1; u.mesh.position.y = (u.npY || 0) + 0.12 + Math.sin(u.npPh * 3.1) * 0.06 * sw; u.mesh.rotation.z = Math.sin(u.npPh * 2.3) * 0.06 * sw; } npLines(h); }
  for (const h of G.heroes) if (h.npYk && h.char) { const q = h.npYk; q.t += dt; const k = Math.min(1, q.t / q.dur), w = Math.sin(Math.PI * Math.min(1, k * 1.6)) * (1 - k * 0.4), bn = h.char.bones; if (bn.spine) bn.spine.rotation.x -= 0.35 * w; if (bn.chest) bn.chest.rotation.x -= 0.25 * w; if (k >= 1) h.npYk = null; }   // 一扯：往後仰
  for (const e of units) if (e.npPull && e.mesh && e.alive) { e.mesh.position.y = Math.max(0, e.npPull.y || 0); e.mesh.rotation.z = 0; }
  for (const e of units) if (e.npHang && e.mesh && e.alive) { const q = e.npHang; q.t += dt; q.y = Math.min(1, q.t / 0.3) * (q.boss ? 0.4 : 1.3) + Math.sin(q.t * 7 + e.x) * 0.12; e.mesh.position.y = q.y; e.mesh.rotation.z = Math.sin(q.t * 5 + e.z) * 0.18; if (q.t >= q.dur) { e.npHang = null; e.mesh.position.y = 0; e.mesh.rotation.z = 0; } }
};
const _update20 = update;
update = function (dt) { _update20(dt); for (const h of G.heroes) if (isNoel(h)) { if (h.alive) npTick(h, dt); else if (h.npLn) h.npLn.visible = false; } if (NP_HANG.length) npHangTick(dt); if (NP_SHOVE.length) npShoveTick(dt); G.dtLast = dt; };
const _resetWorld20 = resetWorld;
resetWorld = function () { for (const s of NP_HANG.slice()) { scene.remove(s.ln); s.ln.geometry.dispose(); if (s.cross) scene.remove(s.cross); } NP_HANG.length = 0; NP_SHOVE.length = 0; for (const h of G.heroes) if (h.npLn) { scene.remove(h.npLn); h.npLn.geometry.dispose(); h.npLn = null; } return _resetWorld20.apply(this, arguments); };
const _kill20 = kill;
kill = function (u, src) { if (u && u.npPuppet && u.alive && u.owner && u.owner.alive && G.state === 'play') return; return _kill20(u, src); };   // 蘭斯打不死（只有整局結束、場景重設時才會被收走）

// ---------- 專屬武器：主控十字 ----------
sig('noel', { recipe: 680, name: TR('主控十字'), icon: '✝️', comps: ['stormblades'], stats: { dmg: 40, agi: 46, ias: 0.3 }, flags: { noel: 1 },
  note: TR('【雙偶】多操控一具弓手木偶「蘿蘋」（打不死、打不到），跟在諾艾爾身邊，射她正在打的目標，每箭 55% 攻擊力。<br>【提線】蘭斯最遠可以離諾艾爾 9 → 13。<br>【直衝】蘭斯衝出去時，蘿蘋朝終點射一發爆裂箭：3 範圍內造成直衝的傷害＋100% 攻擊力。<br>【萬縷】吊著敵人的期間，蘿蘋對吊起來的範圍持續放箭雨，每支 35% 攻擊力。') });
Object.assign(SIG_FLAG_SK, { noel: ['np_strings', () => TR('蘿蘋在吊起來的範圍放箭雨')] });

// ---------- 外型：街頭木偶戲班的女孩——酒紅貝雷帽、深藍短斗篷、條紋背心、手上一副木十字操縱桿 ----------
Object.assign(HERO_LOOK, { noel: { base: 'Mage', skin: 'noel', recolor: { hue: 40, sat: 0.9, lit: 1.0 }, show: [], anims: { idle: 'Spellcast_Long', atk: ['Spellcast_Shoot'], cast: 'Spellcast_Shoot' } } });
Object.assign(HERO_PARTS, {
  noel(b, c) { const navy = M(0x101a3a, 0, { roughness: 0.6 }), wine = M(0x5a0a18, 0x100204, { roughness: 0.55 }), cream = M(0xd8cca8, 0x101008, { roughness: 0.6 }), gold = M(0xc8961e, 0x302000, { metalness: 0.7, roughness: 0.3 }), wood = M(0x6a3e1c, 0, { roughness: 0.65 });
    navy.side = wine.side = THREE.DoubleSide;
    if (b.head) { const beret = mk(GEO.sph, wine, 0.08, 0.92, -0.04, 0.56, 0.18, 0.52); beret.rotation.z = -0.25; b.head.add(beret, mk(GEO.sphLow, wine, 0.12, 1.05, -0.04, 0.06, 0.08, 0.06), mk(GEO.sphLow, gold, -0.3, 0.86, 0.36, 0.05, 0.05, 0.03)); }
    // 背後的短斗篷改成會飄的那種（looks2.js 的 LOOK_CAPE.noel）
    if (b.chest) { const col = mk(GEO.torus, cream, 0, 0.47, 0, 0.3, 0.3, 0.8); col.rotation.x = Math.PI / 2; b.chest.add(col); for (let i = 0; i < 3; i++) b.chest.add(mk(GEO.sphLow, gold, 0, 0.3 - i * 0.12, 0.37, 0.03, 0.03, 0.02)); }
    const hips = b.hips || b.spine; if (hips && typeof rsWaist === 'function') rsWaist(hips, wine, gold, null, 1.0);
    // 左手舉著的木十字操縱桿：一長一短兩根木條交叉，四個角各一個金環（絲線從這裡拉下去）
    if (b.handslotl) { const x = new THREE.Group(); x.position.set(0, 0.25, 0); x.add(mk(GEO.box, wood, 0, 0, 0, 0.06, 0.6, 0.06), mk(GEO.box, wood, 0, 0.12, 0, 0.5, 0.06, 0.06));
      for (const [px, py] of [[0, 0.3], [0, -0.3], [0.25, 0.12], [-0.25, 0.12]]) x.add(mk(GEO.sphLow, gold, px, py, 0, 0.035, 0.035, 0.035));
      const top = new THREE.Object3D(); top.position.set(0, 0.3, 0); x.add(top); b.handslotl.add(x); if (c) c.npCross = top; }
    if (b.handslotr) { const y = new THREE.Group(); y.position.set(0, 0.2, 0); y.add(mk(GEO.box, wood, 0, 0, 0, 0.45, 0.06, 0.06)); for (const px of [-0.22, 0.22]) y.add(mk(GEO.sphLow, gold, px, 0, 0, 0.035, 0.035, 0.035));   // 右手：一支橫桿，拉蘭斯的右手和雙腳
      const top2 = new THREE.Object3D(); y.add(top2); b.handslotr.add(y); if (c) c.npBar = top2; } },
});

// ---------- 音效（合成的）----------
const _sfx20 = sfx;
sfx = function (k) {
  if (k[0] !== 'n' || k[1] !== '_') return _sfx20(k);
  if (!AC || G.speed > 2 || !sndHere()) return;
  const now = performance.now(); if (now - (sfxLast[k] || 0) < 80) return; sfxLast[k] = now;
  switch (k) {
    // 主題：木偶戲台——木頭的「叩」、絲線的「錚」、音樂盒的「叮」
    case 'n_hit': sTone('sine', 1150, 1020, 0.06, 0.07); sTone('triangle', 640, 600, 0.05, 0.035); sNoise(0.03, 0.035, 3200, 3000, 'bandpass', 6); break;   // 木魚般的「叩」
    case 'n_rush': sTone('triangle', 196, 175, 0.4, 0.07); sTone('sine', 392, 350, 0.3, 0.03); sNoise(0.25, 0.04, 1200, 3600, 'bandpass', 0.9); break;   // 粗弦「錚」一聲＋破風
    case 'n_whirl': [1047, 1319, 1568, 2093, 1568, 1319].forEach((f, i) => sTone('sine', f, f, 0.18, 0.04, i * 0.07)); sNoise(0.45, 0.03, 900, 2600, 'bandpass', 0.7); break;   // 音樂盒轉一圈
    case 'n_leap': sTone('sine', 520, 1500, 0.45, 0.045); sTone('triangle', 262, 250, 0.3, 0.04); break;   // 滑哨往上飛
    case 'n_land': sTone('sine', 160, 70, 0.3, 0.13); sTone('sine', 1100, 980, 0.05, 0.06); sTone('sine', 900, 820, 0.05, 0.05, 0.06); sNoise(0.18, 0.05, 1600, 900, 'bandpass', 2.5); break;   // 木頭落地：咚＋叩叩
    case 'n_pull': sTone('triangle', 180, 540, 0.18, 0.07); sNoise(0.2, 0.045, 700, 4200, 'bandpass', 1.2); sTone('sine', 1200, 1080, 0.06, 0.06, 0.3); break;   // 線一扯「錚——」，收回來「叩」
    case 'n_strings': [2093, 1760, 1568, 1319, 1175, 1047, 880, 784].forEach((f, i) => sTone('triangle', f, f * 0.99, 0.35, 0.03, i * 0.05)); sTone('sine', 3136, 3136, 0.8, 0.012, 0.1); break;   // 豎琴刷弦：千絲萬縷放出去
    case 'n_slam': sTone('sine', 110, 45, 0.6, 0.16); sNoise(0.4, 0.07, 500, 1800, 'lowpass', 0.8); for (let i = 0; i < 5; i++) sTone('sine', 800 + Math.random() * 500, 700, 0.05, 0.05, 0.04 + i * 0.05 + Math.random() * 0.03); break;   // 重摔＋一串木頭散落的叩叩聲
  }
};

// ---------- 電腦隊友怎麼用諾艾爾的招 ----------
function npAi(h, foes) {
  if (!foes.length || !npOk(h)) return; const u = h.np, cnt = (x, z, r) => { let n = 0; for (const e of foes) if (dist2(e.x, e.z, x, z) < (r + e.radius) * (r + e.radius)) n += e.boss ? 4 : e.elite ? 2 : 1; return n; };
  // 萬縷：權重 4 以上就放（首領算 4，單打首領也會放）
  if (rgCan(h, 3) && cnt(u.x, u.z, NP.rR - 1) >= 4 && !tryCast(h, 3, h.x, h.z)) return;
  if (rgCan(h, 1) && cnt(h.x, h.z, NP.wR + 1) >= 2 && !tryCast(h, 1, h.x, h.z)) return;   // 有怪貼近本人：拉回來護主
  if (h.npRecall && rgCan(h, 2)) { tryCast(h, 2, h.x, h.z); return; }
  if (rgCan(h, 2)) { const far = foes.filter(e => (e.proj || e.elite || e.boss) && dist(e, h) < NP.eRange && dist(e, h) > 6).sort((p, q) => dist(q, h) - dist(p, h))[0]; if (far && !tryCast(h, 2, far.x, far.z)) return; }
  if (rgCan(h, 0)) { const b = jyBestCone(u, foes, NP.qLen, 0.97, false); if (b && (b.n >= 2 || h.mp > h.maxMp * 0.5) && !tryCast(h, 0, b.x, b.z)) return; }
}
const _aiCast20 = aiCast;
aiCast = function (h, foes) { if (h.key === 'noel') return npAi(h, foes); return _aiCast20(h, foes); };

// 技能展示：天降落地後 0.9 秒自動再按一次「收線」，才看得到拖回來的樣子（覺醒時還有連打三下）
addEventListener('DOMContentLoaded', () => {   // 收線期間：E 按鈕上顯示「收線」與剩幾秒（電腦版、手機版都吃 cmdDefs）
  const _cmdDefs20 = cmdDefs;
  cmdDefs = function () { const a = _cmdDefs20.apply(this, arguments), h = G.player; if (!isNoel(h) || G.mode === 'build' || (G.sel && G.sel.kind === 'tower' && G.sel.alive)) return a;
    if (a[2] && h.npRecall && G.t < h.npRecall.until) a[2].badge = TR('收線') + ' ' + (h.npRecall.until - G.t).toFixed(1); return a; }; });
addEventListener('DOMContentLoaded', () => { if (typeof demoTick !== 'function') return; const _demoTick20 = demoTick; demoTick = function (dt) { _demoTick20(dt); const h = G.player;
  if (DEMO.t < 1) DEMO.npRe = false; if (!h || DEMO.key !== 'noel' || DEMO.slot !== 2 || DEMO.npRe || !h.npRecall) return;
  if (G.t >= h.npRecall.until - NP.eRecall + 0.9) { DEMO.npRe = true; tryCast(h, 2, h.x, h.z); } }; if (typeof DEMO_DUR !== 'undefined') DEMO_DUR.noel_2 = [3, 4]; });   // demo.js 比這支晚載入
