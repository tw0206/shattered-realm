'use strict';
// ================= 第 26 位英雄：九龍劍神·傅軒（改版《天興四俠》）=================
// 設計稿：下一版_天興四俠_設計稿.md 第四節。這支在 hero25.js 之後載入。
// 核心：八種劍氣（破日、懸空、飛升、滅世、虛藏、絕生、真焰、玄天）。Q 化出八個化身朝中心齊射；W 把隊友放過的招記成「劍譜」再打出去；
// E 照最近一張劍譜的主屬性給加成；R 八個化身跟著他走、輪流射劍氣。專屬武器讓每道劍氣多兩道小的，18 級可以第二次覺醒。

// ---------- 資料 ----------
HEROES.fuxuan = { name: TR('九龍劍神·傅軒'), short: TR('軒'), realm: TR('蒼玄'), role: TR('劍客・近戰'), color: '#ef4b3f',
  desc: TR('天興四俠之一，天興門的下屆掌門人選。學武過目不忘，重義氣、天生的領袖。隊友放過的招，他看一眼就記下來，化進自己的〈九龍神劍訣〉裡——八種劍氣，一種比一種花俏。'),
  base: { hp: 700, mp: 280, dmg: 36, armor: 3, atkInt: 1.3, range: 2.0, speed: 5.3, hpReg: 2.0, mpReg: 1.0 }, grow: { hp: 74, mp: 22, dmg: 4.0, armor: 0.45 },
  skills: ['fu_nine', 'fu_memo', 'fu_learn', 'fu_array'], build: ['axe', 'gem', 'boots', 'flameblade', 'bulwark', 'stormblades', 'godslayer', 'heart'] };
Object.assign(HERO_ATTR, { fuxuan: { pri: 'str', str: [26, 3.0], agi: [15, 1.5], int: [15, 1.5] } });
HEROES.fuxuan.attr = HERO_ATTR.fuxuan; HEROES.fuxuan.pri = 'str'; HERO_KEYS.push('fuxuan');

// 要調整強度改這裡（2026-10-31 平衡：Q、R 的傷害與攻擊力加成降約三成、W 降約四成、第九龍 1.5→0.6 倍——原本群戰、打王都是第二名的 1.6～2 倍）
const FU = {
  qRange: 9, qRing: 8.5, q: L => 40 + 30 * L, qMul: 0.28, qAwR: 4, qAwMul: 3, qAwHit: 1, qAwHitR: 1.8, qAwHitY: 3.5,                     // Q 九龍並現：最遠、化身圍的半徑、劍氣傷害（＋40% 攻擊力）；覺醒神龍範圍、倍率、龍頭撞擊（劍氣倍率、範圍、多高以下才撞得到）
  wRec: 15, wMax: 3, wAwMax: 4, wGap: 3, wLen: 14, wW: 2.4, w: L => 100 + 70 * L, wMul: 0.8, wFx: 2,   // W 過目不忘：記招範圍、劍譜上限、覺醒上限、同一人幾秒記一次、大劍氣長寬、傷害（＋80% 攻擊力）、大劍氣的效果加倍（2026-11-01 加強）
  eArm: L => 2 + 3 * L, eLs: L => 0.06 + 0.06 * L, eIas: L => 0.15 + 0.08 * L, eCrit: L => 0.06 + 0.06 * L, eSp: L => 0.08 + 0.08 * L, eMpr: L => 2 + 1.5 * L,   // E 學以自用：力（護甲、吸血）、敏（攻速、暴擊）、智（技能傷害、魔力回復）
  eBook: L => 0.03 + 0.015 * L,   // E 學以自用：身上每張劍譜，所有劍氣傷害多幾成（2026-11-01 加強）
  eDash: 8, eW: 2.4, e: L => 60 + 45 * L, eMul: 0.8, eQi: L => 70 + 55 * L, eQiMul: 0.7, eGap: 0.12,   // E 主動「一書一劍」（2026-11-06）：衝多遠、斬多寬、衝刺斬傷害；每張劍譜多斬一刀的劍氣傷害、每刀間隔
  rT: 10, rAwT: 14, rGap: 1.5, rR: 12, r: L => 35 + 28 * L, rMul: 0.25, rOrb: 2.6, rAwVolley: 4,   // R 九龍幻陣：持續、覺醒持續、每個化身幾秒揮一道、覺醒神龍俯衝範圍、傷害（＋35% 攻擊力）、化身繞的半徑、覺醒齊撲間隔
  rLeash: 7, rShoot: 5.5, rSpd: 7, rAwS: 0.6, rAwLen: 26, rAwShot: 1.2,   // 化身：離傅軒多遠內的敵人會去打、走到多近開始射、跑速；覺醒神龍：大小、身長（龍自己的尺寸，乘上大小才是實際長度）、每條幾秒射一道
  len: 9, wid: 1.6, spd: 26,                                                                    // 劍氣：長、寬、飛行速度
  poriN: 3, poriLen: 5, poriMul: 0.4, xuanKnock: 3, xuanLift: 0.6, feiR: 2.5, feiMul: 1.3, mieT: 3, mieSlow: 0.4,
  xuDelay: 2, xuMul: 1.3, xuBleedT: 3, xuBleed: 0.15, jueT: 1.2, yanT: 4, yan: 0.25, tianMul: 2,
  dq: 0.6, dqSpd: 32, dqW: 2.2, dqS: 0.55,                                                    // 第九龍（傅軒本人射出的龍形劍氣）：傷害倍率（乘這招的劍氣傷害）、飛行速度、打到的寬度、龍的大小
  sigMul: 0.35, sigAng: 0.28, aw2Lv: 18,                                                        // 專屬武器：小劍氣傷害、左右張開的角度；第二覺醒等級
  sigR: 7, sigSpd: 24, sigS: 0.28, sigCoilR: 1.6, sigCoilT: 0.9, sigCoilHit: 1.1, sigCoil: 0.5,   // 劍如遊龍：普攻射程、小龍飛行速度、大小；打中後盤旋的半徑、兩圈幾秒、撞到的範圍、撞到旁邊敵人的傷害（普攻的幾成）
};
const isFu = u => !!u && u.kind === 'hero' && u.key === 'fuxuan';
const FU_RED = 0xef4b3f, FU_SK = ['fu_nine', 'fu_memo', 'fu_learn', 'fu_array'];
// 八種劍氣：名字、顏色、芯的顏色
const FU_QI = {
  pori: { n: TR('破日'), col: 0xffc020, core: 0xfff4c0 },
  xuan: { n: TR('懸空'), col: 0x30d890, core: 0xd8fff0 },
  fei: { n: TR('飛升'), col: 0xffe8a0, core: 0xffffff },
  mie: { n: TR('滅世'), col: 0xb87828, core: 0xffd890 },
  xu: { n: TR('虛藏'), col: 0x8a30e0, core: 0xe0b8ff },
  jue: { n: TR('絕生'), col: 0xa8b0c0, core: 0xffffff },
  yan: { n: TR('真焰'), col: 0xff3010, core: 0xffc080 },
  tian: { n: TR('玄天'), col: 0x1c48d8, core: 0xffd860 },
};
const FU_KINDS = ['pori', 'xuan', 'fei', 'mie', 'xu', 'jue', 'yan', 'tian'];
// 劍譜：主屬性＋近戰／遠程 → 劍氣種類
const FU_BOOK_KIND = { str: ['mie', 'xuan'], agi: ['xu', 'pori'], int: ['jue', 'yan'] };
const fuBookKind = k => { const d = HEROES[k], pri = (d && d.pri) || 'str'; return FU_BOOK_KIND[pri][d && d.base.range > 3 ? 1 : 0]; };
const FU_ATTR_TXT = { str: TR('力'), agi: TR('敏'), int: TR('智') }, FU_ATTR_COL = { str: '#ff6a5a', agi: '#5ae08a', int: '#6aa8ff' };

// 有沒有覺醒這一招：一般覺醒，或專屬武器給的第二覺醒
const fuAw = (h, sid) => { const u = RAW(h); return rgAw(u, sid) || (u.fuAw2 !== undefined && u.fuAw2 !== null && u.def.skills[u.fuAw2] === sid); };
// 智力加成：傅軒的技能傷害
// E 的劍譜加成：身上每張劍譜，所有劍氣傷害多 eBook
const fuSp = h => { const u = RAW(h), L = u.skillLv ? u.skillLv[2] : 0; return 1 + (u.fuLearn && u.fuLearn.int ? FU.eSp(L) : 0) + (L > 0 && u.fuBook ? u.fuBook.length * FU.eBook(L) : 0); };

// ---------- 劍氣的樣子 ----------
// 一道劍光：尾端淡、往前越亮越寬，劍尖收成尖的；中間白、兩邊淡出
const FU_QI_TEX = canvasTex(256, 64, (c, W, H) => { const m = H / 2;
  for (let x = 0; x < W; x++) { const t = x / W, hw = m * (t < 0.8 ? 0.16 + 0.84 * Math.pow(t / 0.8, 0.7) : Math.max(0.03, (1 - t) / 0.2)), a = Math.min(1, Math.pow(t, 1.3) * 1.15);
    const g = c.createLinearGradient(0, m - hw, 0, m + hw); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.35, `rgba(255,255,255,${a * 0.75})`); g.addColorStop(0.5, `rgba(255,255,255,${a})`); g.addColorStop(0.65, `rgba(255,255,255,${a * 0.75})`); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(x, m - hw, 1, hw * 2); } });
// 懸空的龍捲風：斜斜的條紋，繞著轉
const FU_TORN_TEX = canvasTex(128, 128, (c, w) => { for (let i = -4; i < 8; i++) { const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,.85)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.strokeStyle = g; c.lineWidth = 7; c.beginPath(); c.moveTo(i * 22, 0); c.lineTo(i * 22 + w * 0.7, w); c.stroke(); } });
FU_TORN_TEX.wrapS = FU_TORN_TEX.wrapT = THREE.RepeatWrapping;
// 滅世的地裂：一條歪歪扭扭的深色裂縫，兩邊透出土黃的光
const FU_CRACK_TEX = canvasTex(256, 64, (c, W, H) => { const pts = []; let y = H / 2; for (let x = 0; x <= W; x += 8) { y = Math.max(14, Math.min(H - 14, y + rand(-7, 7))); pts.push([x, y]); }
  pts[pts.length - 1][1] = H / 2;
  const line = (w, col) => { c.strokeStyle = col; c.lineWidth = w; c.lineJoin = 'round'; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); };
  line(16, 'rgba(255,190,90,.35)'); line(8, 'rgba(120,70,20,.95)'); line(3, 'rgba(30,16,6,1)');
  for (let i = 0; i < 10; i++) { const p = pts[(Math.random() * pts.length) | 0], s = Math.random() < 0.5 ? -1 : 1; c.strokeStyle = 'rgba(60,30,10,.9)'; c.lineWidth = 2; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[0] + rand(-14, 14), p[1] + s * rand(8, 18)); c.stroke(); } });
// 每種劍氣自己的樣子（劍尖朝右）：後面一條由淡到濃的光尾，前面一彎月牙形的刃，從本色漸層到亮白；再加上各自的花紋
const fuRGBA = (n, a) => `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`;
function fuBladeTex(kind) { const q = FU_QI[kind], A = q.col, B = q.core;
  return canvasTex(256, 128, (c, W, H) => { const m = H / 2, rnd = (a, b) => a + Math.random() * (b - a);
    const path = pts => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); };
    // ① 光尾：越往前越寬、越濃
    let g = c.createLinearGradient(0, 0, W * 0.8, 0); g.addColorStop(0, fuRGBA(A, 0)); g.addColorStop(0.45, fuRGBA(A, 0.35)); g.addColorStop(1, fuRGBA(A, 0.85));
    c.fillStyle = g; c.beginPath(); c.moveTo(0, m); c.quadraticCurveTo(W * 0.45, m - H * 0.1, W * 0.72, m - H * 0.34); c.lineTo(W * 0.8, m); c.lineTo(W * 0.72, m + H * 0.34); c.quadraticCurveTo(W * 0.45, m + H * 0.1, 0, m); c.fill();
    // 光尾中間一道亮線
    g = c.createLinearGradient(0, 0, W * 0.85, 0); g.addColorStop(0, fuRGBA(B, 0)); g.addColorStop(1, fuRGBA(B, 0.9));
    c.fillStyle = g; c.beginPath(); c.moveTo(W * 0.1, m); c.quadraticCurveTo(W * 0.5, m - H * 0.05, W * 0.85, m - H * 0.07); c.lineTo(W * 0.85, m + H * 0.07); c.quadraticCurveTo(W * 0.5, m + H * 0.05, W * 0.1, m); c.fill();
    // ② 月牙刃：外弧往前凸，兩個尖角往後掃；顏色從本色 → 淺色 → 刃口白
    const thin = kind === 'jue' ? 0.9 : kind === 'mie' ? 0.7 : 0.8;
    c.beginPath(); c.moveTo(W * 0.55, 3); c.quadraticCurveTo(W * 1.06, m, W * 0.55, H - 3); c.quadraticCurveTo(W * (0.55 + 0.35 * thin), m, W * 0.55, 3);
    g = c.createLinearGradient(W * 0.6, 0, W, 0); g.addColorStop(0, fuRGBA(A, 0.75)); g.addColorStop(0.55, fuRGBA(B, 1)); g.addColorStop(0.9, 'rgba(255,255,255,1)'); c.fillStyle = g; c.fill();
    c.strokeStyle = kind === 'tian' ? 'rgba(255,214,90,1)' : 'rgba(255,255,255,.85)'; c.lineWidth = kind === 'tian' ? 5 : 2;
    c.beginPath(); c.moveTo(W * 0.55, 3); c.quadraticCurveTo(W * 1.06, m, W * 0.55, H - 3); c.stroke();
    // ③ 花紋
    if (kind === 'pori') {
      // 破日：刃前一顆太陽，四周放射光芒
      c.strokeStyle = 'rgba(255,240,170,.8)'; c.lineWidth = 2; for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, r0 = 14, r1 = i % 2 ? 34 : 50; c.beginPath(); c.moveTo(W * 0.78 + Math.cos(a) * r0, m + Math.sin(a) * r0); c.lineTo(W * 0.78 + Math.cos(a) * r1, m + Math.sin(a) * r1); c.stroke(); }
      g = c.createRadialGradient(W * 0.78, m, 0, W * 0.78, m, 20); g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#fff0a0'); g.addColorStop(1, fuRGBA(A, 0)); c.fillStyle = g; c.beginPath(); c.arc(W * 0.78, m, 20, 0, 7); c.fill(); }
    else if (kind === 'xuan') {
      // 懸空：光尾上一圈圈捲起來的風
      c.strokeStyle = 'rgba(220,255,240,.75)'; c.lineWidth = 2.5; for (let i = 0; i < 5; i++) { const x = W * (0.15 + i * 0.13), r = 8 + i * 4; c.beginPath(); c.ellipse(x, m, r * 0.6, r * 1.5, 0, -1.2, 2.6); c.stroke(); } }
    else if (kind === 'mie') {
      // 滅世：光尾兩邊是鋸齒狀的岩石邊，夾著幾塊碎石
      c.fillStyle = 'rgba(70,40,14,.9)'; for (const s of [-1, 1]) { const pts = []; for (let x = W * 0.12; x <= W * 0.72; x += 12) pts.push([x, m + s * (H * 0.06 + (x / W) * H * 0.38) + s * rnd(-5, 4)]); pts.push([W * 0.72, m]); pts.push([W * 0.12, m]); path(pts); c.globalAlpha = 0.55; c.fill(); c.globalAlpha = 1; }
      for (let i = 0; i < 7; i++) { const x = rnd(W * 0.2, W * 0.7), y = m + rnd(-H * 0.25, H * 0.25), r = rnd(3, 7); c.fillStyle = i % 2 ? 'rgba(90,52,18,.95)' : 'rgba(255,214,140,.9)'; path([[x - r, y], [x, y - r], [x + r, y + r * 0.3], [x - r * 0.3, y + r]]); c.fill(); } }
    else if (kind === 'xu') {
      // 虛藏：光尾是一團團紫煙，中間閃著星點
      for (let i = 0; i < 9; i++) { const x = rnd(W * 0.08, W * 0.65), y = m + rnd(-H * 0.22, H * 0.22), r = rnd(10, 22); g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(60,10,110,.6)'); g.addColorStop(1, 'rgba(60,10,110,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
      c.fillStyle = 'rgba(240,220,255,.95)'; for (let i = 0; i < 12; i++) { c.beginPath(); c.arc(rnd(W * 0.1, W * 0.75), m + rnd(-H * 0.25, H * 0.25), rnd(1, 2.4), 0, 7); c.fill(); } }
    else if (kind === 'jue') {
      // 絕生：細細的冰針和霜花
      c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1.5; for (let i = 0; i < 6; i++) { const y = m + (i - 2.5) * 7; c.beginPath(); c.moveTo(W * (0.25 + Math.abs(i - 2.5) * 0.05), y); c.lineTo(W * 0.75, m + (i - 2.5) * 2); c.stroke(); }
      for (let i = 0; i < 5; i++) { const x = rnd(W * 0.2, W * 0.65), y = m + rnd(-H * 0.2, H * 0.2), r = rnd(4, 7); for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; c.beginPath(); c.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r); c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); c.stroke(); } } }
    else if (kind === 'yan') {
      // 真焰：光尾兩邊竄出一條條火舌，由黃到紅
      for (let i = 0; i < 12; i++) { const x = rnd(W * 0.15, W * 0.7), s = i % 2 ? -1 : 1, y0 = m + s * (x / W) * H * 0.3, len = rnd(18, 34);
        g = c.createLinearGradient(x, y0, x - len, y0 + s * len * 0.5); g.addColorStop(0, 'rgba(255,230,120,.95)'); g.addColorStop(0.5, 'rgba(255,90,20,.8)'); g.addColorStop(1, 'rgba(180,20,0,0)'); c.fillStyle = g;
        c.beginPath(); c.moveTo(x + 6, y0); c.quadraticCurveTo(x - len * 0.3, y0 + s * len * 0.15, x - len, y0 + s * len * 0.5); c.quadraticCurveTo(x - len * 0.4, y0 - s * 2, x - 6, y0); c.fill(); } }
    else if (kind === 'tian') {
      // 玄天：深藍光尾裡一串連起來的金色星座
      const st = []; for (let i = 0; i < 7; i++) st.push([W * (0.12 + i * 0.09), m + rnd(-H * 0.2, H * 0.2)]);
      c.strokeStyle = 'rgba(255,214,90,.6)'; c.lineWidth = 1.2; path(st); c.stroke();
      for (const [x, y] of st) { g = c.createRadialGradient(x, y, 0, x, y, 6); g.addColorStop(0, '#fff6d0'); g.addColorStop(1, 'rgba(255,200,60,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); } }
  }); }
const FU_BLADE_TEX = {}; for (const k in FU_QI) FU_BLADE_TEX[k] = fuBladeTex(k);
// 飛升從天而降的那把劍（劍尖朝右）：劍身中間一道血槽，白金漸層，後面有護手和劍柄
const FU_SWORD_TEX = canvasTex(256, 64, (c, W, H) => { const m = H / 2;
  let g = c.createLinearGradient(0, 0, W, 0); g.addColorStop(0, 'rgba(255,232,160,0)'); g.addColorStop(0.3, 'rgba(255,232,160,.5)'); g.addColorStop(1, 'rgba(255,255,255,.9)');
  c.fillStyle = g; c.beginPath(); c.moveTo(W * 0.3, m - 12); c.lineTo(W * 0.86, m - 10); c.lineTo(W - 2, m); c.lineTo(W * 0.86, m + 10); c.lineTo(W * 0.3, m + 12); c.fill();
  c.fillStyle = 'rgba(255,255,255,.95)'; c.fillRect(W * 0.32, m - 2, W * 0.5, 4);
  g = c.createLinearGradient(0, m - 26, 0, m + 26); g.addColorStop(0, '#fff4c0'); g.addColorStop(0.5, '#ffc030'); g.addColorStop(1, '#fff4c0'); c.fillStyle = g; c.fillRect(W * 0.26, m - 26, 12, 52);
  c.fillStyle = 'rgba(255,214,90,.9)'; c.fillRect(W * 0.08, m - 5, W * 0.18, 10); c.beginPath(); c.arc(W * 0.07, m, 8, 0, 7); c.fill(); });
// map：用哪張貼圖（預設光帶）；vk：直立那片的寬度比例
function fuLayer(par, col, op, len, w, add, nb, map, vk) { const m = new THREE.MeshBasicMaterial({ map: map || FU_QI_TEX, color: col, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending });
  m.userData.fx = true; m.toneMapped = false;
  // 兩片交叉（一片平躺、一片直立），從哪個角度看都有厚度；holder 把平面的 X 軸轉成往前
  for (const flat of [true, false]) { const hold = new THREE.Group(); hold.rotation.y = -Math.PI / 2; const p = new THREE.Mesh(PLANE_GEO, m); if (flat) p.rotation.x = -Math.PI / 2; p.scale.set(len / 2, w / 2 * (flat ? 1 : vk || 1), 1); p.position.x = -len / 2 + 0.3; if (nb) p.userData.noGlow = true; hold.add(p); par.add(hold); }
  return m; }
// 做一道劍氣的模型（往 +Z 飛）；big：W 的大劍氣
function fuQiMesh(kind, w, big) { const q = FU_QI[kind], g = new THREE.Group(), L = big ? 5.2 : 3.6, mats = [];
  // 底下一層同色的柔光（加亮），上面疊這種劍氣自己的月牙刃；玄天外面再包一圈金光
  if (kind === 'tian') mats.push(fuLayer(g, 0xffc830, 0.45, L * 1.1, w * 1.9, true, false, null, 0.5));
  mats.push(fuLayer(g, q.col, 0.5, L * 1.05, w * 1.6, true, false, null, 0.5), fuLayer(g, 0xffffff, 1, L, w * 1.45, false, true, FU_BLADE_TEX[kind], 0.6), fuLayer(g, q.core, 0.7, L * 0.7, w * 0.3, true));
  if (kind === 'xuan') { const tor = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 0.22, 2.4, 14, 1, true), new THREE.MeshBasicMaterial({ map: FU_TORN_TEX, color: q.col, transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide }));
    tor.material.userData.fx = true; tor.position.set(0, 0.1, 0.2); tor.userData.spin = true; g.add(tor); g.userData.tor = tor; mats.push(tor.material); }
  g.userData.mats = mats.map(m => [m, m.opacity]); return g; }

// ---------- 劍氣：飛出去、打中、各自的效果 ----------
// o: { src(施放者代理), kind, x, z, ang, len, w, D(基本傷害), big, side(專武的小劍氣), noSig }
function fuQi(o) { const h = RAW(o.src); if (!h) return;
  const kind = o.kind, D = o.D * fuSp(h), w = o.w || FU.wid, len = o.len || FU.len;
  // 專屬武器：左右多兩道小劍氣（同一種效果、傷害 35%）
  if (!o.side && !o.noSig && h.flags && h.flags.fuxuan) for (const s of [-1, 1]) {
    if (kind === 'fei') fuQi(Object.assign({}, o, { side: true, D: o.D * FU.sigMul, x: o.x, z: o.z, tx: o.tx + Math.cos(o.ang) * s * 2.4, tz: o.tz - Math.sin(o.ang) * s * 2.4 }));
    else fuQi(Object.assign({}, o, { side: true, D: o.D * FU.sigMul, ang: o.ang + s * FU.sigAng, w: w * 0.7 })); }
  if (kind === 'fei') return fuFall(o.src, o.tx, o.tz, D * FU.feiMul, o.side ? FU.feiR * 0.7 : FU.feiR, o.side);
  const nx = Math.sin(o.ang), nz = Math.cos(o.ang), spd = FU.spd * (kind === 'xu' ? 1.6 : 1) * (o.big ? 0.85 : 1), g = fuQiMesh(kind, w, o.big), hit = new Set(), x0 = o.x, z0 = o.z, y = o.big ? 1.3 : 1.15;
  g.rotation.y = o.ang; g.position.set(x0, y, z0); if (o.side) g.scale.setScalar(0.75);
  let prev = 0, first = true, sp = 0, crack = null;
  if (kind === 'mie') crack = fuCrack(o.src, x0, z0, nx, nz, w, o.wfx);
  addFx(g, len / spd, (f, k, dt) => { dt = dt || 0.016; const d = len * k, x = x0 + nx * d, z = z0 + nz * d; g.position.set(x, y, z);
    const fade = k > 0.8 ? (1 - k) / 0.2 : Math.min(1, k * 8 + 0.3); for (const [m, op] of g.userData.mats) m.opacity = op * fade;
    if (g.userData.tor) g.userData.tor.rotation.y += dt * 18;
    if (crack) crack.len = d;
    // 一路灑出同色的光點
    if ((sp -= dt) <= 0 && FX.length < 200) { sp = o.side ? 0.09 : 0.05; fxBurst(x - nx * 0.8, y, z - nz * 0.8, FU_QI[kind].col, kind === 'yan' ? 3 : 2, 3, 0.1, 0.3); }
    // 這一格飛過的那一段都算打到（飛很快也不會漏掉）
    const px = x0 + nx * prev, pz = z0 + nz * prev; prev = d;
    for (const e of units) { if (!isFoe(e) || hit.has(e) || segDist(e.x, e.z, px, pz, x, z) > w * 0.5 + e.radius) continue; hit.add(e);
      fuQiHit(o.src, kind, e, D, nx, nz, first, o); first = false; } });
  if (!o.side) sfx(o.big ? 'fu_big' : 'fu_qi'); }
// 打中一隻敵人時，照劍氣種類套效果
// W 的大劍氣（o.wfx）：捲飛、緩速、定身、燒傷、流血、碎劍氣都加倍；絕生也多一下傷害
function fuQiHit(src, kind, e, D, nx, nz, first, o) { const col = FU_QI[kind].col, B = (o && o.wfx) || 1;
  if (FX.length < 215) fxBurst(e.x, 1.1, e.z, col, 5, 4, 0.12, 0.28);
  if (kind === 'pori') { damage(src, e, D, true);
    // 打中的第一隻：身後再噴出三片碎劍氣
    if (first && !o.frag) for (let i = 0; i < FU.poriN; i++) { const an = Math.atan2(nx, nz) + (i - (FU.poriN - 1) / 2) * 0.42;
      rgLater(0.03, () => fuQi({ src, kind: 'pori', x: e.x + nx * 0.6, z: e.z + nz * 0.6, ang: an, len: FU.poriLen * B, w: 1.0, D: D * FU.poriMul * B / fuSp(src), side: true, frag: true })); } }
  else if (kind === 'xuan') { damage(src, e, D, true); if (!e.boss && e.kind !== 'tower' && e.kind !== 'core') { knockback(e, nx, nz, FU.xuanKnock * B); xwLift(e, FU.xuanLift * B); } }
  else if (kind === 'mie') damage(src, e, D, true);
  else if (kind === 'xu') { fuXuMark(src, e, D, B); }
  else if (kind === 'jue') { stun(e, FU.jueT * B); if (B > 1) damage(src, e, D, true); if (FX.length < 215) fxRing(e.x, e.z, 1.2, 0xe8ecf4, 0.4); }
  else if (kind === 'yan') { damage(src, e, D, true); fuDot(src, e, 'fuBurn', FU.yanT, D * FU.yan * B, 0xff5020); }
  else if (kind === 'tian') { damage(src, e, D * FU.tianMul, true); if (FX.length < 215) fxBurst(e.x, 1.2, e.z, 0xffd860, 6, 5, 0.14, 0.3); }
}
// 持續傷害（燒傷、流血）：每 0.5 秒扣一次
function fuDot(src, e, id, dur, dps, col) { let acc = 0;
  addBuff(e, { id, dur, tick(v, dt) { acc += dt; if (acc < 0.5) return; acc -= 0.5; if (!v.alive) return; damage(src, v, dps * 0.5, true); if (v.onScreen !== false && FX.length < 200) fxBurst(v.x, 1.2, v.z, col, 2, 2, 0.1, 0.3); } }); }
// 虛藏：打中當下沒事，2 秒後才爆開，同時開始流血
function fuXuMark(src, e, D, B = 1) { const s = e.mesh && e.mesh.scale.y || 1, m = mk(GEO.octa, fxMat(0x8a30e0, 0.85), 0, ((e.height || 2) + 0.6) / s, 0, 0.18 / s, 0.3 / s, 0.18 / s); m.castShadow = false;
  addBuff(e, { id: 'fuXu' + Math.random(), dur: FU.xuDelay, mesh: m, spin: 5 });
  rgLater(FU.xuDelay, () => { if (!e.alive) return; damage(src, e, D * FU.xuMul, true); fuDot(src, e, 'fuBleed', FU.xuBleedT, D * FU.xuBleed * B, 0xc01830);
    if (FX.length < 215) { fxBurst(e.x, 1.2, e.z, 0x8a30e0, 10, 6, 0.16, 0.35); fxRing(e.x, e.z, 1.4, 0xb070ff, 0.35); } sfx('fu_xu'); }); }
// 飛升：一把大劍從目標點正上方落下
function fuFall(src, x, z, D, r, small) { const g = new THREE.Group(), q = FU_QI.fei, H = 16, T = 0.32;
  // 劍尖朝下：把劍光的 X 軸轉成往下，兩片交叉
  for (const ry of [0, Math.PI / 2]) { const hold = new THREE.Group(); hold.rotation.y = ry; const inner = new THREE.Group(); inner.rotation.z = -Math.PI / 2; hold.add(inner);
    for (const [col, op, w, add] of [[0xffffff, 1, 1.6, false], [q.col, 0.7, 0.9, true]]) { const m = new THREE.MeshBasicMaterial({ map: add ? FU_QI_TEX : FU_SWORD_TEX, color: col, transparent: true, opacity: op, depthWrite: false, side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending });
      m.userData.fx = true; const p = new THREE.Mesh(PLANE_GEO, m); p.scale.set(3.2, w / 2 * (small ? 0.7 : 1), 1); p.position.x = -3.2 + 0.2; if (!add) p.userData.noGlow = true; inner.add(p); } g.add(hold); }
  g.position.set(x, H, z); if (small) g.scale.setScalar(0.7);
  if (!small) fxRing(x, z, r, q.col, T + 0.1, 0.2, 0.9);
  addFx(g, T, (f, k) => { g.position.y = H * (1 - k * k) + 0.2; }, () => {
    for (const e of enemiesInRadius(x, z, r)) damage(src, e, D, true);
    fxRing(x, z, r, q.col, 0.45); fxRing(x, z, r * 0.5, 0xffffff, 0.3); fxPillar(x, z, q.col, small ? 0.6 : 1.0, small ? 4 : 7, 0.35); if (FX.length < 210) fxBurst(x, 0.6, z, q.core, small ? 6 : 12, 7, 0.2, 0.4);
    if (!small) { G.shake = Math.max(G.shake, 0.2); sfx('fu_fall'); } }); }
// 滅世：地面從劍氣出發的地方一路裂到劍氣現在的位置（裂縫照實際長度重複貼，不會被拉長）；裂開的最前端噴碎石；裂縫上的敵人緩速
FU_CRACK_TEX.wrapS = THREE.RepeatWrapping;
const FU_CRACKS = [];
function fuCrack(src, x0, z0, nx, nz, w, mul) { const cw = Math.max(1.2, w * 0.8), seg = cw * 4, geo = new THREE.BufferGeometry(), pos = new Float32Array(12), uv = new Float32Array(8);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex([0, 1, 2, 2, 1, 3]); geo.userData.fx = true;
  const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: FU_CRACK_TEX, transparent: true, opacity: 0.95, depthWrite: false }));
  m.material.userData.fx = true; m.userData.noGlow = true; m.rotation.order = 'YXZ'; m.rotation.set(-Math.PI / 2, Math.atan2(nx, nz) - Math.PI / 2, 0); m.position.set(x0, 0.08, z0);
  const c = { src, x0, z0, nx, nz, w: cw, len: 0, t: FU.mieT * (mul || 1) + 0.5, acc: 0, m };
  // 裂縫的四個角：從 0 到 d（往前），寬 cw；貼圖每 seg 長重複一次
  const shape = d => { pos.set([0, -cw / 2, 0, d, -cw / 2, 0, 0, cw / 2, 0, d, cw / 2, 0]); uv.set([0, 0, d / seg, 0, 0, 1, d / seg, 1]); geo.attributes.position.needsUpdate = true; geo.attributes.uv.needsUpdate = true; geo.computeBoundingSphere(); };
  let shown = 0.01, dust = 0; shape(shown);
  addFx(m, c.t, (f, k, dt) => { if (c.len > shown + 0.01) { shown = c.len; shape(shown);
      if ((dust -= dt || 0) <= 0 && FX.length < 200) { dust = 0.04; const tx = x0 + nx * shown, tz = z0 + nz * shown; fxBurst(tx, 0.3, tz, 0x6a4018, 3, 5, 0.14, 0.4); fxBurst(tx, 0.2, tz, 0xffc070, 2, 3, 0.1, 0.25); } }
    m.material.opacity = 0.95 * (k < 0.8 ? 1 : (1 - k) / 0.2); });
  FU_CRACKS.push(c); return c; }

// ---------- 化身：半透明的傅軒（用他自己的模型），不是單位，敵人打不到也選不到 ----------
const FU_POOL = [], FU_CLONES = [];
function fuCloneGet(col, em) { let p = FU_POOL.pop();
  if (!p) { const c = heroModel('fuxuan'), mats = [];
    c.root.traverse(o => { if (!o.isMesh) return; const m = o.material.clone(); m.transparent = true; m.depthWrite = false; o.material = m; o.castShadow = false; mats.push([m, m.color ? m.color.clone() : null]); });
    // 身上一團同色的柔光（R 的化身才亮）
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW_TEX, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); gl.position.y = 1.1; gl.scale.set(3.4, 3.8, 1); c.root.add(gl);
    p = { c, mats, gl }; }
  const tc = new THREE.Color(col); p.gl.material.color.copy(tc); for (const [m, c0] of p.mats) { if (c0) m.color.copy(c0).lerp(tc, 0.5); if (m.emissive) m.emissive.copy(tc).multiplyScalar(em || 0.45); m.opacity = 0; }
  scene.add(p.c.root); p.c.play(p.c.A.idle, false, 1, 0); return p; }
// cl: { p, x, z, face, life, t, op, upd(cl, dt), glow（自帶光芒、自發光更強）}
function fuClone(kind, x, z, face, life, upd, glow) { const p = fuCloneGet(FU_QI[kind].col, glow ? 0.6 : 0.45), cl = { p, kind, x, z, face, life, t: 0, op: 0.6, upd, glow };
  FU_CLONES.push(cl); if (FX.length < 210) { fxBurst(x, 1.2, z, FU_QI[kind].col, 6, 4, 0.14, 0.35); fxRing(x, z, 1.1, FU_QI[kind].col, 0.35); } return cl; }
function fuCloneAtk(cl) { const A = cl.p.c.A.atk; cl.p.c.play(A[(Math.random() * A.length) | 0], true, 1.7, 0.05); cl.atkT = 0.5; cl.anim = 'atk'; }
function fuCloneFree(cl) { scene.remove(cl.p.c.root); cl.p.c.cur = null; FU_POOL.push(cl.p); }
function fuCloneUpdate(dt) { for (let i = FU_CLONES.length - 1; i >= 0; i--) { const cl = FU_CLONES[i]; cl.t += dt;
  if (cl.upd) cl.upd(cl, dt);
  if (cl.atkT > 0 && (cl.atkT -= dt) <= 0) { cl.p.c.play(cl.p.c.A.idle, false, 1, 0.15); cl.anim = 'idle'; }
  if (cl.t >= cl.life) { fuCloneFree(cl); FU_CLONES.splice(i, 1); if (FX.length < 210) fxBurst(cl.x, 1.2, cl.z, FU_QI[cl.kind].col, 5, 3, 0.12, 0.3); } } }
function fuCloneSync(dt) { for (const cl of FU_CLONES) { const r = cl.p.c.root, k = Math.min(1, cl.t / 0.15, (cl.life - cl.t) / 0.25), op = cl.op * Math.max(0, k);
  r.position.set(cl.x, 0, cl.z); r.rotation.y = cl.face; cl.p.c.mixer.update(dt); for (const [m] of cl.p.mats) m.opacity = op; cl.p.gl.material.opacity = cl.glow ? op * (0.38 + 0.08 * Math.sin(cl.t * 5)) : 0; } }

// ---------- Q 九龍神劍訣・九龍並現 ----------
function fuNine(hp, L, x, z) { const h = RAW(hp), aw = fuAw(h, 'fu_nine'), a = dirTo(h, x, z, FU.qRange), cx = h.x + a.nx * a.d, cz = h.z + a.nz * a.d, D = FU.q(L) + FU.qMul * getDmg(h), R = FU.qRing;
  h.face = h.faceT = a.ang; fxRing(cx, cz, R, FU_RED, 0.55, 0.2, 0.95); fxRing(cx, cz, 1.4, 0xffffff, 0.4);
  FU_KINDS.forEach((kind, i) => { const an = i * Math.PI / 4 + 0.2, px = cx + Math.sin(an) * R, pz = cz + Math.cos(an) * R, face = Math.atan2(cx - px, cz - pz);
    fuClone(kind, px, pz, face, 0.25 + 0.4 + 0.25, cl => { if (!cl.shot && cl.t >= 0.22) { cl.shot = true; fuCloneAtk(cl);
      rgLater(0.08, () => fuQi({ src: hp, kind, x: px, z: pz, ang: face, len: R * 2, D, tx: cx, tz: cz })); } }); });
  // 傅軒本人就是第九條龍：跟化身同時朝中心射出龍形劍氣，一路飛到地圖邊界
  h.swingT = 0.3; rgLater(0.3, () => fuDragonQi(hp, a.ang, D));
  // 覺醒「九龍歸一」：八道劍氣交會之後，中心衝出一條紅色神龍
  if (aw) rgLater(0.3 + R / FU.spd + 0.1, () => fuDragon(hp, cx, cz, D * FU.qAwMul));
  sfx('fu_clone'); }
// 神龍：一條紅色的龍從地上盤旋衝天
function fuDragon(src, x, z, D) { const R = FU.qAwR;
  for (const e of enemiesInRadius(x, z, R)) { damage(src, e, D, true); stun(e, FU.jueT); fuDot(src, e, 'fuBurn', FU.yanT, D / FU.qAwMul * FU.yan, 0xff5020); fuDot(src, e, 'fuBleed', FU.xuBleedT, D / FU.qAwMul * FU.xuBleed, 0xc01830);
    addBuff(e, { id: 'fuMie', dur: FU.mieT, ms: -FU.mieSlow }); if (!e.boss && e.kind !== 'tower' && e.kind !== 'core') xwLift(e, FU.xuanLift); }
  // 神龍飛行時龍頭撞到的敵人：每隻撞一次，受到一道劍氣的傷害並被撞開
  const hit = new Set(), Dh = D / FU.qAwMul * FU.qAwHit;
  fuDragonFx(x, z, { hit(hx, hy, hz) { if (hy > FU.qAwHitY) return;
    for (const e of enemiesInRadius(hx, hz, FU.qAwHitR)) { if (hit.has(e)) continue; hit.add(e); damage(src, e, Dh, true);
      if (FX.length < 215) fxBurst(e.x, 1.2, e.z, 0xff5020, 6, 5, 0.14, 0.3);
      if (!e.boss && e.kind !== 'tower' && e.kind !== 'core') { const d = Math.hypot(e.x - hx, e.z - hz) || 1; knockback(e, (e.x - hx) / d, (e.z - hz) / d, 1.2); } } } });
  fxPillar(x, z, FU_RED, R * 0.5, 16, 0.8); fxRing(x, z, R, FU_RED, 0.6); fxRing(x, z, R * 1.6, 0xffc840, 0.5); fxBurst(x, 1, z, 0xffc840, 20, 9, 0.3, 0.6); G.shake = Math.max(G.shake, 0.6); sfx('fu_dragon'); }

// 神龍的樣子：中國龍——一條由粗到細、會扭動的長身體（紅鱗、金色龍腹），背上一排金鰭，四隻帶金爪的腳，尾巴一撮火焰鬃；
// 龍頭有大鹿角、張開的嘴（上下兩排白牙）、發光的眼睛、往後飄的長鬚、腦後一圈火紅的鬃毛。
// 路線：從地底竄出 → 在中心低空繞一大圈（從上往下看也看得到整條龍）→ 一路往天上衝，邊飛邊淡掉
const FU_SCALE_TEX = canvasTex(64, 64, (c, w) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, w); c.strokeStyle = 'rgba(90,20,10,.55)'; c.lineWidth = 3;
  for (let r = 0; r < 3; r++) for (let i = -1; i < 3; i++) { const cx = i * 32 + (r % 2) * 16, cy = r * 24; c.beginPath(); c.arc(cx, cy, 18, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke(); } });
FU_SCALE_TEX.wrapS = FU_SCALE_TEX.wrapT = THREE.RepeatWrapping; FU_SCALE_TEX.repeat.set(26, 3);
// o（都可省略，省略就是 Q 覺醒那條紅龍）：col 各部位顏色、S 大小、T 幾秒、fade 最後幾秒淡掉、spark 每格嘴裡噴火星的機率、
//   H(t)：龍頭在 t 秒時的位置（區域座標）；或 head(tau, dt, f)：每一格給龍頭現在的位置，身體沿著龍頭走過的路跟上來
function fuDragonFx(x, z, o) { o = o || {};
  const P = Object.assign({ back: 0xa80c06, bodyEm: 0x3a0402, gold: 0xffc030, goldEm: 0x6a3a00, flame: 0xff6a18, flameEm: 0xc02800, c1: [0.62, 0.03, 0.02], c2: [1, 0.7, 0.15] }, o.col || {});
  const S = o.S || 1, T = o.T || 3.2, FADE = o.fade || 0.7, OP = o.op || 1, spark = o.spark === undefined ? 1 : o.spark, c1 = P.c1, c2 = P.c2;
  const mats = [], mat = (col, em, q) => { const m = new THREE.MeshStandardMaterial(Object.assign({ color: col, emissive: em || 0, roughness: 0.45, metalness: 0.2, transparent: true }, q || {})); m.userData.fx = true; mats.push(m); return m; };
  const bodyM = mat(0xffffff, P.bodyEm, { map: FU_SCALE_TEX, vertexColors: true, roughness: 0.4 }), red = mat(P.back, P.bodyEm), gold = mat(P.gold, P.goldEm, { metalness: 0.7, roughness: 0.25 }),
    flame = mat(P.flame, P.flameEm), white = mat(0xfff8e8, 0x302820), eyeM = mat(0xfff060, 0xffd020), dark = mat(0x200404, 0);
  const gg = q => { q.userData.fx = true; return q; };
  const part = (geo, m, px, py, pz, sx, sy, sz) => { const q = new THREE.Mesh(geo, m); q.position.set(px, py, pz); q.scale.set(sx, sy, sz === undefined ? sx : sz); return q; };
  const SPH = gg(new THREE.SphereGeometry(1, 14, 10)), CONE = gg(new THREE.ConeGeometry(1, 1, 8)), CYL = gg(new THREE.CylinderGeometry(1, 1, 1, 8));
  const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(S);
  const bodyMesh = new THREE.Mesh(new THREE.BufferGeometry(), bodyM); g.add(bodyMesh);
  // ---- 龍頭（+Z 朝前、+Y 朝上）----
  const head = new THREE.Group(); g.add(head);
  head.add(part(SPH, red, 0, 0.08, 0, 0.5, 0.42, 0.55), part(SPH, red, 0, 0.1, 0.55, 0.3, 0.2, 0.5), part(SPH, red, 0, 0.14, 0.95, 0.22, 0.16, 0.2));
  for (const sd of [-1, 1]) head.add(part(SPH, dark, sd * 0.09, 0.2, 1.1, 0.04, 0.03, 0.03));
  // 張開的下顎、上下兩排牙、喉嚨裡的火光
  const jaw = new THREE.Group(); jaw.position.set(0, -0.08, 0.15); jaw.rotation.x = 0.5; head.add(jaw);
  jaw.add(part(SPH, red, 0, -0.06, 0.42, 0.26, 0.09, 0.5), part(SPH, flame, 0, 0.0, 0.3, 0.18, 0.05, 0.3));
  for (let i = 0; i < 5; i++) for (const sd of [-1, 1]) { const zz = 0.25 + i * 0.15, tw = 0.24 - i * 0.03;
    const up = part(CONE, white, sd * tw, -0.04, zz + 0.32, 0.035, 0.12); up.rotation.x = Math.PI; head.add(up); jaw.add(part(CONE, white, sd * tw * 0.9, 0.06, zz, 0.03, 0.1)); }
  // 眼睛：金黃發光、黑色瞳孔，上面一道往後挑的眉
  for (const sd of [-1, 1]) { head.add(part(SPH, eyeM, sd * 0.27, 0.27, 0.32, 0.1, 0.09, 0.08), part(SPH, dark, sd * 0.3, 0.28, 0.38, 0.035, 0.07, 0.03));
    const brow = part(CONE, red, sd * 0.26, 0.4, 0.22, 0.07, 0.4); brow.rotation.set(-1.9, 0, -sd * 0.4); head.add(brow); }
  // 鹿角：往後上方岔開，每支兩個分叉
  for (const sd of [-1, 1]) { const ant = new THREE.Group(); ant.position.set(sd * 0.2, 0.4, -0.15); ant.rotation.set(-0.9, 0, -sd * 0.45); head.add(ant);
    ant.add(part(CYL, gold, 0, 0.45, 0, 0.05, 0.9, 0.05), part(CONE, gold, 0, 1.0, 0, 0.05, 0.22));
    for (const [y, rz] of [[0.35, sd * 0.9], [0.65, -sd * 0.8]]) { const br = part(CONE, gold, -Math.sin(rz) * 0.17, y + Math.cos(rz) * 0.17, 0, 0.035, 0.38); br.rotation.z = rz; ant.add(br); } }
  // 長鬚：從鼻子兩側往外、往後飄
  for (const sd of [-1, 1]) { const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new THREE.Vector3(sd * (0.2 + 0.7 * t), 0.08 - 0.25 * t + 0.15 * Math.sin(t * 5), 1.0 - 1.6 * t)); }
    head.add(new THREE.Mesh(gg(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.028, 5, false)), gold)); }
  // 腦後一圈鬃毛、下巴一撮鬍
  for (let i = 0; i < 9; i++) { const a = -Math.PI * 0.85 + i / 8 * Math.PI * 1.7, m = part(CONE, flame, Math.cos(a) * 0.38, 0.12 + Math.sin(a) * 0.32, -0.3, 0.11, 0.7); m.rotation.set(-Math.PI / 2 + Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); head.add(m); }
  for (const sd of [-1, 0, 1]) { const m = part(CONE, flame, sd * 0.08, -0.25, 0.5, 0.06, 0.35); m.rotation.x = Math.PI * 0.85; jaw.add(m); }
  head.scale.setScalar(1.6);
  // ---- 背鰭、四隻腳、尾鬃 ----
  const fins = []; for (let i = 0; i < 18; i++) { const m = part(CONE, gold, 0, 0, 0, 0.13, 0.45); g.add(m); fins.push(m); }
  // 腳：大腿 → 膝蓋 → 小腿 → 腳掌（四根往內勾的金爪），肘後一撮火焰毛；三段各自擺動，像在空中划水
  const legs = [0.17, 0.45].flatMap((t, fi) => [-1, 1].map(sd => { const L = new THREE.Group(), thigh = new THREE.Group(), knee = new THREE.Group(), paw = new THREE.Group();
    L.add(thigh); const th = part(CYL, red, 0, 0, 0.19, 0.13, 0.38, 0.13); th.rotation.x = Math.PI / 2; thigh.add(th, part(SPH, red, 0, 0, 0, 0.14, 0.14, 0.14));
    knee.position.z = 0.38; thigh.add(knee); const sh = part(CYL, red, 0, 0, 0.17, 0.09, 0.34, 0.09); sh.rotation.x = Math.PI / 2; knee.add(sh, part(SPH, red, 0, 0, 0, 0.1, 0.1, 0.1));
    const tuft = part(CONE, flame, 0, -0.08, -0.02, 0.06, 0.3); tuft.rotation.x = -2.3; knee.add(tuft);
    // 腳掌：手腕一圈金環，張開的四根長金爪（尖端往下勾）
    paw.position.z = 0.34; knee.add(paw); paw.add(part(SPH, red, 0, 0, 0.08, 0.16, 0.09, 0.17), part(CYL, gold, 0, 0, -0.02, 0.095, 0.05, 0.095));
    paw.children[1].rotation.x = Math.PI / 2;
    for (const a of [-0.75, -0.25, 0.25, 0.75]) { const c = part(CONE, gold, Math.sin(a) * 0.15, -0.02, 0.24 + Math.cos(a) * 0.04, 0.05, 0.32); c.rotation.set(Math.PI / 2 + 0.5, 0, -a * 0.9); c.rotation.order = 'ZXY'; paw.add(c); }
    L.scale.setScalar(1.4); g.add(L); return { L, thigh, knee, paw, t, sd, ph: fi * 1.6 + (sd > 0 ? 0 : Math.PI) }; }));
  const tail = new THREE.Group(); for (const a of [-0.5, 0, 0.5]) { const m = part(CONE, flame, Math.sin(a) * 0.25, 0, -0.4, 0.13, 0.9); m.rotation.x = -Math.PI / 2; m.rotation.y = a; tail.add(m); } tail.scale.setScalar(1.4); g.add(tail);
  // glow：沿著身體幾團同色柔光（龍頭最大），看起來龍自己在發光
  const glows = []; if (o.glow !== undefined) for (let i = 0; i < 9; i++) { const sm = new THREE.SpriteMaterial({ map: GLOW_TEX, color: o.glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); sm.userData.fx = true; const sp = new THREE.Sprite(sm); g.add(sp); glows.push(sp); }
  // ---- 路線 ----
  // 沒給 H：預設是 Q 覺醒的路線——從地底竄出 → 在中心低空繞兩大圈 → 一路往天上衝
  const A0 = rand(0, 6.283), H = o.head ? null : o.H || (t => { if (t <= 0) return new THREE.Vector3(Math.cos(A0) * 0.5, -2 + t * 6, Math.sin(A0) * 0.5);
    if (t < 1.8) { const k = t / 1.8, a = A0 + k * Math.PI * 4, r = 0.5 + 4.0 * Math.min(1, k * 6); return new THREE.Vector3(Math.cos(a) * r, -2 + Math.min(1, t * 4) * 3 + 3.5 * k, Math.sin(a) * r); }
    const u = t - 1.8, a = A0 + Math.PI * 4 + u * 2.2, r = Math.max(1.6, 4.5 - u * 3); return new THREE.Vector3(Math.cos(a) * r, 4.5 + u * 14 + u * u * 12, Math.sin(a) * r); });
  // 用 head 時：記下龍頭走過的位置（新的在前），身體每一節去查「那時候龍頭在哪」
  const hist = [];
  const LX = new THREE.Vector3(), LY = new THREE.Vector3(), NS = 46, LAG = 0.027, SEG = o.seg || (o.head ? 48 : 70), RAD = o.rad || (o.head ? 8 : 10), UP = new THREE.Vector3(0, 1, 0), _t = new THREE.Vector3(), _s = new THREE.Vector3(), _n = new THREE.Vector3(), _z = new THREE.Vector3(0, 0, 1), _y = new THREE.Vector3(0, 1, 0), _m = new THREE.Matrix4(), C = new THREE.Vector3(), V = new THREE.Vector3();
  const rad = t => 0.7 * (t < 0.06 ? 0.75 + 0.25 * t / 0.06 : 1 - 0.85 * Math.pow((t - 0.06) / 0.94, 1.3));
  // 身體某一點的方向：_t 往前（朝龍頭）、_s 側邊、_n 背（盡量朝上）
  const frame = (curve, t) => { curve.getTangentAt(t, _t).negate(); _s.crossVectors(_t, UP); if (_s.lengthSq() < 1e-4) _s.set(1, 0, 0); _s.normalize(); _n.crossVectors(_s, _t).normalize(); };
  let tau = 0;
  addFx(g, T, (f, k, dt) => { tau += dt || 0;
    let pts = [];
    if (H) for (let i = 0; i < NS; i++) pts.push(H(tau - i * LAG));
    else { const p = o.head(tau, dt || 0, f).clone();
      // 身體沿著龍頭飛過的路線排，但每一節的間距固定（照長度、不照時間）：飛得慢、或上下飛的時候身體也不會縮短
      const BL = o.len || 26, sp = BL / (NS - 1);
      // 第一格：先在龍頭正下方的地底補一段身體，看起來是從地裡竄出來
      // o.back：身體一開始往哪個方向補（第九龍是往後拖在傅軒身後）
      if (!hist.length) for (let j = 0; j <= Math.ceil(BL / 0.5) + 4; j++) hist.push(p.clone().add(V.copy(o.back || _y).multiplyScalar(o.back ? j * 0.5 : -j * 0.5)));
      if (hist[0].distanceToSquared(p) > 0.0025) hist.unshift(p); else hist[0].copy(p);
      // cur 沿著路線往回走，每走 sp 放一節
      pts.push(p.clone()); let need = sp, j = 0; const cur = p.clone();
      while (pts.length < NS && j < hist.length - 1) { const b = hist[j + 1], d = cur.distanceTo(b);
        if (d >= need) { cur.lerp(b, need / d); pts.push(cur.clone()); need = sp; }
        else { need -= d; cur.copy(b); j++; } }
      // 路線不夠長：照最後一段的方向補直
      while (pts.length < NS) { const a = pts[pts.length - 1], b = pts[pts.length - 2] || a.clone().add(V.set(0, 1, 0)); pts.push(a.clone().addScaledVector(V.copy(a).sub(b).normalize(), sp)); }
      hist.length = Math.min(hist.length, j + 2);
      // 龍頭幾乎沒動的時候，曲線會擠成一團算不出方向：把前兩點拉開一點點
      for (let i = 1; i < NS; i++) if (pts[i].distanceToSquared(pts[i - 1]) < 1e-6) pts[i].x += 1e-3 * i; }
    pts.forEach((p, i) => { p.y += Math.sin(tau * 9 - i * 0.5) * 0.18 * Math.min(1, i / 6); });
    const curve = new THREE.CatmullRomCurve3(pts), geo = new THREE.TubeGeometry(curve, SEG, 1, RAD, false), pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
    for (let ring = 0; ring <= SEG; ring++) { const t = ring / SEG, r = rad(t); curve.getPointAt(t, C); const cr = Math.hypot(C.x, C.z) + 0.01;
      for (let q = 0; q <= RAD; q++) { const i = ring * (RAD + 1) + q; V.set(pos.getX(i) - C.x, pos.getY(i) - C.y, pos.getZ(i) - C.z);
        pos.setXYZ(i, C.x + V.x * r, C.y + V.y * r, C.z + V.z * r);
        // 龍腹（朝下、朝圈內那一面）是淺色，背是深色
        const b = Math.min(1, 1.6 * Math.max(0, -V.y * 0.8 - (H ? (V.x * C.x + V.z * C.z) / cr * 0.6 : 0.15)));
        col[i * 3] = c1[0] + (c2[0] - c1[0]) * b; col[i * 3 + 1] = c1[1] + (c2[1] - c1[1]) * b; col[i * 3 + 2] = c1[2] + (c2[2] - c1[2]) * b; } }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals(); geo.userData.fx = true;
    bodyMesh.geometry.dispose(); bodyMesh.geometry = geo;
    // 龍頭朝著前進的方向，頭頂盡量朝上
    frame(curve, 0); head.position.copy(pts[0]); _m.makeBasis(V.copy(_s).negate(), _n, _t); head.quaternion.setFromRotationMatrix(_m);
    fins.forEach((m, i) => { const t = 0.08 + i * 0.045; frame(curve, t); const r = rad(t), s = r / 0.5; curve.getPointAt(t, C); m.position.copy(C).addScaledVector(_n, r * 0.95);
      m.quaternion.setFromUnitVectors(_y, V.copy(_n).addScaledVector(_t, -0.6).normalize()); m.scale.set(0.13 * (s + 0.3), 0.45 * (s + 0.2), 0.13 * (s + 0.3)); });
    for (const lg of legs) { frame(curve, lg.t); curve.getPointAt(lg.t, C); const r = rad(lg.t); lg.L.position.copy(C).addScaledVector(_s, lg.sd * r * 0.8).addScaledVector(_n, -r * 0.3);
      // 腳往外、往下、稍微往後伸；腳的「側軸」用來前後擺
      V.copy(_s).multiplyScalar(lg.sd * 0.75).addScaledVector(_n, -0.6).addScaledVector(_t, -0.3).normalize(); LX.crossVectors(_t, V).normalize(); LY.crossVectors(V, LX); _m.makeBasis(LX, LY, V); lg.L.quaternion.setFromRotationMatrix(_m);
      // 大腿前後划、膝蓋跟著彎、腳掌收放，三段錯開一點時間
      const ph = tau * 6.5 + lg.ph; lg.thigh.rotation.x = Math.sin(ph) * 0.6; lg.knee.rotation.x = -0.75 - 0.5 * Math.sin(ph + 1.3); lg.paw.rotation.x = 0.35 + 0.35 * Math.sin(ph + 2.4); }
    frame(curve, 1); tail.position.copy(pts[NS - 1]); _m.makeBasis(V.copy(_s).negate(), _n, _t); tail.quaternion.setFromRotationMatrix(_m);
    // 嘴裡噴火星
    frame(curve, 0); if (o.hit) o.hit(x + pts[0].x * S, pts[0].y * S, z + pts[0].z * S);
    if (FX.length < 210 && Math.random() < spark) fxBurst(x + (pts[0].x + _t.x * 1.2) * S, (pts[0].y + _t.y * 1.2) * S, z + (pts[0].z + _t.z * 1.2) * S, P.flame, 2, 3, 0.12, 0.35);
    // 最後幾秒淡掉（用 head 的龍一出場也是慢慢浮現）
    const op = Math.max(0, Math.min(1, (f.dur - tau) / FADE, H ? 1 : tau / 0.25)); for (const m of mats) m.opacity = op * OP;
    glows.forEach((sp, i) => { const t = i / (glows.length - 1) * 0.92; curve.getPointAt(t, C); sp.position.copy(C); const r = rad(t) * 4.2 + (i ? 0 : 1.6); sp.scale.set(r, r, 1); sp.material.opacity = op * (0.5 + 0.12 * Math.sin(tau * 6 - i)); }); });
  return g; }

// 第九龍：傅軒本人射出的龍形劍氣（紅龍、自帶光芒），左右擺著身體往前直飛，沒有距離限制，一路飛到地圖邊界才消失；
// 路上每隻敵人只打一次：受到 D×dq 的傷害並燒傷（真焰），小怪被撞開
function fuDragonQi(hp, ang, D) { const h = RAW(hp); if (!h) return;
  const S = FU.dqS, nx = Math.sin(ang), nz = Math.cos(ang), x0 = h.x + nx * 0.8, z0 = h.z + nz * 0.8, Y = 1.5;
  // 到地圖邊界的距離
  let L = 1e9; for (const [p, n] of [[x0, nx], [z0, nz]]) if (Math.abs(n) > 1e-4) L = Math.min(L, ((n > 0 ? MAP : -MAP) - p) / n);
  L = Math.max(4, L); const T = L / FU.dqSpd, Dd = D * FU.dq * fuSp(h), hit = new Set(), out = new THREE.Vector3();
  let px = x0, pz = z0, done = false;
  fuDragonFx(0, 0, { S, T: T + 0.45, fade: 0.45, spark: 0.5, op: 0.85, glow: FU_RED, len: 22, back: new THREE.Vector3(-nx, 0, -nz), head(tau, dt, f) {
    // 龍頭往前飛，身體左右擺動（像在游）
    const d = Math.min(L, tau * FU.dqSpd), w = Math.sin(tau * 7) * 0.7 * Math.min(1, tau * 3);
    const x = x0 + nx * d + nz * w, z = z0 + nz * d - nx * w;
    if (!done) {
      // 這一格龍頭掃過的那一段都算撞到
      for (const e of units) { if (!isFoe(e) || hit.has(e) || segDist(e.x, e.z, px, pz, x, z) > FU.dqW * 0.5 + e.radius) continue; hit.add(e);
        damage(hp, e, Dd, true); fuDot(hp, e, 'fuBurn', FU.yanT, D * FU.yan, 0xff5020);
        if (FX.length < 215) fxBurst(e.x, 1.2, e.z, 0xff5020, 6, 5, 0.14, 0.3);
        if (!e.boss && e.kind !== 'tower' && e.kind !== 'core') knockback(e, nx, nz, 1.2); }
      if (d >= L) { done = true; if (FX.length < 210) fxBurst(x, Y, z, FU_RED, 10, 6, 0.2, 0.4); } }
    px = x; pz = z;
    return out.set(x / S, (Y + Math.sin(tau * 5) * 0.15) / S, z / S); } });
  sfx('fu_big'); }

// ---------- W 過目不忘：記招（被動）＋打出劍譜 ----------
const fuBookMax = h => fuAw(h, 'fu_memo') ? FU.wAwMax : FU.wMax;
function fuRecord(f, who) { if (!f.fuBook) f.fuBook = []; f.fuRecT = f.fuRecT || {};
  if ((f.fuRecT[who.key] || -99) + FU.wGap > G.t) return; f.fuRecT[who.key] = G.t;
  f.fuBook.push({ key: who.key, kind: who.qi || fuBookKind(who.key) }); while (f.fuBook.length > fuBookMax(f)) f.fuBook.shift();
  // 一道細細的光從放招的隊友飛到傅軒身上
  if (FX.length < 210) { fxBeam(V3(who.x, 1.6, who.z), V3(f.x, 1.6, f.z), 0xffe0a0, 0.3, 0.05); fxBurst(f.x, 2.2, f.z, 0xffe0a0, 5, 3, 0.12, 0.3); }
  if (f.isPlayer) ft(f.x, f.height + 1.1, f.z, TR`劍譜：${HEROES[who.key].short}`, '#ffe0a0', 14); }
function fuMemo(hp, L, x, z) { const h = RAW(hp), aw = fuAw(h, 'fu_memo'), a = dirTo(h, x, z, FU.wLen, true), D = FU.w(L) + FU.wMul * getDmg(h), book = h.fuBook || (h.fuBook = []);
  h.face = h.faceT = a.ang;
  // 沒有劍譜：隨機打一種；覺醒：全部劍譜一起打出去（扇形散開）
  const list = !book.length ? [{ kind: FU_KINDS.filter(k => k !== 'fei' && k !== 'tian')[(Math.random() * 6) | 0] }] : aw ? book.splice(0) : [book.shift()];
  list.forEach((b, i) => { const an = a.ang + (list.length === 1 ? 0 : (i - (list.length - 1) / 2) * 0.22);
    rgLater(i * 0.06, () => fuQi({ src: hp, kind: b.kind, x: h.x, z: h.z, ang: an, len: FU.wLen, w: FU.wW, D, big: true, wfx: FU.wFx })); });
  if (h.isPlayer) ft(h.x, h.height + 1.1, h.z, list.map(b => FU_QI[b.kind].n).join('・'), '#ffd0a0', 16);
  fxRing(h.x, h.z, 2, 0xffe0a0, 0.35); }

// ---------- E 學以自用（被動）----------
// 照最近一張劍譜的主屬性給加成；覺醒「融會貫通」：保留最近兩種不同的
function fuLearnTick(h, dt) { const L = h.skillLv[2]; if (L <= 0) { h.fuLearn = null; return; }
  const want = {}, book = h.fuBook || [], aw = fuAw(h, 'fu_learn');
  for (let i = book.length - 1; i >= 0 && Object.keys(want).length < (aw ? 2 : 1); i--) want[(HEROES[book[i].key] || {}).pri || 'str'] = 1;
  if (!Object.keys(want).length) want.str = 1;
  h.fuLearn = want;
  if (want.int && h.alive) h.mp = Math.min(h.maxMp, h.mp + FU.eMpr(L) * dt);
  if ((h.fuLearnAcc = (h.fuLearnAcc || 0) - dt) > 0) return; h.fuLearnAcc = 0.25;
  addBuff(h, { id: 'fuLearn', dur: 0.6, armor: want.str ? FU.eArm(L) : 0, ls: want.str ? FU.eLs(L) : 0, ias: want.agi ? FU.eIas(L) : 0, crit: want.agi ? FU.eCrit(L) : 0 }); }
const fuLearnTxt = h => Object.keys(h.fuLearn || { str: 1 }).map(k => FU_ATTR_TXT[k]).join('');

// E 是被動；技能展示時：力、敏、智三位「隊友」輪流在傅軒身邊放招，記下劍譜，加成跟著換
function fuLearnDemo(h) { const keys = ['knight', 'ranger', 'mage'];
  h.fuBook = []; h.fuRecT = {}; const f = units.filter(isFoe).sort((a, b) => dist(h, a) - dist(h, b))[0]; if (f) h.order = { type: 'attack', target: f };
  keys.forEach((key, i) => rgLater(0.2 + i * 1.6, () => { if (G.state !== 'demo' || !h.alive) return;
    const q = h.face + Math.PI + (i - 1) * 0.9, x = h.x + Math.sin(q) * 3.2, z = h.z + Math.cos(q) * 3.2;
    fxPillar(x, z, 0xffe0a0, 0.6, 3, 0.5); fxRing(x, z, 1.2, 0xffe0a0, 0.4);
    fuRecord(h, { key, x, z }); fuLearnTick(h, 0);
    ft(h.x, h.height + 1.6, h.z, TR`目前加成：${fuLearnTxt(h)}`, '#ffe0a0', 18); })); }
{ const _tc = tryCast;
  tryCast = function (h, slot, x, z) { const sid = slotSkill(h, slot);
    // 技能展示：先讓三位「隊友」記下劍譜，再照常放（才看得到一書一劍多斬幾刀）
    if (sid === 'fu_learn' && G.state === 'demo') { const u = RAW(h); u.fuBook = []; u.fuRecT = {}; for (const key of ['knight', 'ranger', 'mage']) fuRecord(u, { key, x: u.x, z: u.z }); }
    return _tc.apply(this, arguments); }; }

// ---------- E 主動：一書一劍 ----------
// 往前衝刺斬一刀；身上每有一張劍譜，落地後再多斬一刀（打出那張劍譜的劍氣），斬完劍譜全部用掉
// 覺醒（7.03 加強）：衝刺距離與斬擊寬度 ×1.5，斬完瞬移回出發點（衝出去的地方留一道殘影）
function fuSlash(hp, L, x, z) { const h = RAW(hp), aw = fuAw(h, 'fu_learn'), K = aw ? FU.eAwK : 1, a = dirTo(h, x, z, FU.eDash), x0 = h.x, z0 = h.z;
  const x1 = clamp(x0 + a.nx * a.d * K, -MAP + 2, MAP - 2), z1 = clamp(z0 + a.nz * a.d * K, -MAP + 2, MAP - 2), len = Math.hypot(x1 - x0, z1 - z0), D0 = FU.e(L) + FU.eMul * getDmg(h), W = FU.eW * K;
  for (const e of units) { if (!isFoe(e)) continue; const ex = e.x - x0, ez = e.z - z0, al = ex * a.nx + ez * a.nz; if (al < -0.5 || al > len + 0.8 || Math.abs(ex * a.nz - ez * a.nx) > W * 0.5 + e.radius) continue;
    damage(hp, e, D0 * fuSp(h), false); if (FX.length < 215) fxBurst(e.x, 1.1, e.z, FU_RED, 5, 4, 0.12, 0.3); }
  for (let i = 0; i < 5; i++) { const k = i / 5; fxSlash(x0 + (x1 - x0) * k, z0 + (z1 - z0) * k, a.ang, 0xffd0a0, 1.5 * K); }
  fxBeam(V3(x0, 1.2, z0), V3(x1, 1.2, z1), 0xffe0a0, 0.35, 0.12);
  h.x = x1; h.z = z1; h.face = h.faceT = a.ang; if (h.mesh) h.mesh.position.set(x1, 0, z1); h.order = null; h.target = null; sfx('fu_qi');
  // 劍譜一張一刀：傷害照斬之前的劍譜共鳴算（劍譜用掉之後共鳴就沒了）
  const book = (h.fuBook || []).splice(0), sp0 = fuSp(h), D1 = FU.eQi(L) + FU.eQiMul * getDmg(h);
  book.forEach((b, i) => rgLater(FU.eGap * (i + 1), () => { if (!h.alive) return; const an = a.ang + (i % 2 ? 1 : -1) * 0.12 * Math.ceil(i / 2);
    h.swingT = 0.25; fuQi({ src: hp, kind: b.kind, x: h.x, z: h.z, ang: an, len: FU.len, D: D1 * sp0 / fuSp(h), tx: h.x + Math.sin(an) * 4, tz: h.z + Math.cos(an) * 4 }); fxSlash(h.x, h.z, an, FU_QI[b.kind].col, 1.8); }));
  if (book.length && h.isPlayer) ft(h.x, h.height + 1.1, h.z, TR`一書一劍 ×${book.length}`, '#ffd0a0', 17);
  fxRing(x1, z1, 2, 0xffe0a0, 0.35);
  if (aw) rgLater(FU.eGap * book.length + FU.eAwBack, () => { if (!h.alive) return; fuClone('fei', h.x, h.z, h.face, 0.6); fxBeam(V3(h.x, 1.2, h.z), V3(x0, 1.2, z0), 0xffe0a0, 0.25, 0.1);
    h.x = x0; h.z = z0; if (h.mesh) h.mesh.position.set(x0, 0, z0); h.order = null; h.target = null; fxRing(x0, z0, 1.6, 0xffe0a0, 0.3); if (FX.length < 215) fxBurst(x0, 1.2, z0, 0xffe0a0, 8, 4, 0.14, 0.35); }); }
// 覺醒的衝刺倍率、斬完幾秒瞬移回去
FU.eAwK = 1.5; FU.eAwBack = 0.3;

// ---------- R 九龍神劍訣・九龍幻陣 ----------
// 化身會自己走去砍傅軒身邊的敵人，沒有敵人就回到身邊繞圈；覺醒「九龍天陣」：八個化身變成八條各色神龍
function fuCloneAnim(cl, name) { if (cl.anim === name) return; cl.anim = name; cl.p.c.play(cl.p.c.A[name] || cl.p.c.A.idle, false, name === 'run' ? 0.9 : 1, 0.15); }
// 轉向：從 a 往 b 轉 k 的比例（走最短的那一邊）
const fuTurn = (a, b, k) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * Math.min(1, k); };
function fuArray(hp, L) { const h = RAW(hp), aw = fuAw(h, 'fu_array'), T = aw ? FU.rAwT : FU.rT, D = FU.r(L) + FU.rMul * getDmg(h), st = { ang: 0, t: 0, volley: FU.rAwVolley, dragons: aw ? [] : null, D, hp };
  h.fuArr = st; fxPillar(h.x, h.z, FU_RED, 1.6, 9, 0.6); fxRing(h.x, h.z, FU.rR, FU_RED, 0.8); G.shake = Math.max(G.shake, 0.3);
  FU_KINDS.forEach((kind, i) => { const off = i * Math.PI / 4;
    if (aw) return fuDragonR(hp, h, st, kind, i, T, D);
    fuClone(kind, h.x + Math.sin(off) * FU.rOrb, h.z + Math.cos(off) * FU.rOrb, h.face, T, (cl, dt) => { if (!h.alive || !(G.heroes.includes(h) || h.abClone && h.alive)) { cl.life = Math.min(cl.life, cl.t + 0.25); return; }
      if (cl.next === undefined) { cl.next = 0.3 + i * 0.12; cl.v = 0; }
      // 目標：傅軒身邊 rLeash 以內的敵人；跟別的化身錯開（同一隻被越多化身盯上，就越不想選牠）
      if (cl.tg && (!cl.tg.alive || Math.hypot(cl.tg.x - h.x, cl.tg.z - h.z) > FU.rLeash + 1)) cl.tg = null;
      if (!cl.tg && (cl.seek = (cl.seek || 0) - dt) <= 0) { cl.seek = 0.25; let bs = 1e9;
        for (const e of enemiesInRadius(h.x, h.z, FU.rLeash)) { let n = 0; for (const c of FU_CLONES) if (c.tg === e) n++; const s = Math.hypot(e.x - cl.x, e.z - cl.z) + n * 3; if (s < bs) { bs = s; cl.tg = e; } } }
      if (cl.atkT > 0 || !dt) return;
      const tg = cl.tg, x0 = cl.x, z0 = cl.z; let face;
      if (tg) { const dx = tg.x - cl.x, dz = tg.z - cl.z, d = Math.hypot(dx, dz); face = Math.atan2(dx, dz);
        // 走到射程內就停下來射
        if (d > FU.rShoot) { const s = Math.min(d - FU.rShoot * 0.9, FU.rSpd * dt); cl.x += dx / d * s; cl.z += dz / d * s; }
        else if (cl.t >= cl.next && cl.t < T - 0.3) { cl.next = cl.t + FU.rGap; cl.face = face; fuCloneShoot(hp, cl, kind, tg, D); return; } }
      else { // 沒有敵人：平滑地跟著繞圈的位置走（不是每格瞬移到定點，所以不會抖）
        const a = st.ang + off, gx = h.x + Math.sin(a) * FU.rOrb, gz = h.z + Math.cos(a) * FU.rOrb, k = Math.min(1, dt * 5), dx = gx - cl.x, dz = gz - cl.z, d = Math.hypot(dx, dz);
        if (d > 3) { const s = Math.min(d, FU.rSpd * dt); cl.x += dx / d * s; cl.z += dz / d * s; } else { cl.x += dx * k; cl.z += dz * k; } }
      // 用實際移動的速度決定跑或站（有緩衝，不會一下跑一下站），面向慢慢轉過去
      const vx = (cl.x - x0) / dt, vz = (cl.z - z0) / dt, v = Math.hypot(vx, vz); cl.v += (v - cl.v) * Math.min(1, dt * 8);
      if (cl.v > 1.4) fuCloneAnim(cl, 'run'); else if (cl.v < 0.7) fuCloneAnim(cl, 'idle');
      cl.face = fuTurn(cl.face, tg ? face : v > 0.5 ? Math.atan2(vx, vz) : h.face, dt * 10); }, true).ownerH = h; });
  sfx('fu_array'); }
function fuCloneShoot(hp, cl, kind, e, D) { const ang = Math.atan2(e.x - cl.x, e.z - cl.z), d = Math.hypot(e.x - cl.x, e.z - cl.z);
  cl.face = ang; fuCloneAtk(cl); const x = cl.x, z = cl.z;
  rgLater(0.08, () => fuQi({ src: hp, kind, x, z, ang, len: Math.max(FU.len, d + 3), D, tx: e.x, tz: e.z })); }
// 覺醒的神龍：顏色照牠那種劍氣、半透明、自帶光芒；每條龍有自己的軌道（半徑、高度、方向、快慢都不同），
// 彼此交錯穿梭，不會一條咬著前一條的尾巴；輪到牠就從嘴裡射出自己那種劍氣
function fuDragonR(hp, h, st, kind, i, T, D) { const q = FU_QI[kind], S = FU.rAwS, off = i * Math.PI / 4, W = c => new THREE.Color(c);
  const em = (c, k) => W(c).multiplyScalar(k).getHex(), c1 = W(q.col).multiplyScalar(0.7), c2 = W(q.core).lerp(W(q.col), 0.25), gold = W(q.core).lerp(W(0xffc030), kind === 'tian' ? 1 : 0.45).getHex(), flame = W(q.col).lerp(W(0xffffff), 0.25).getHex();
  const col = { back: q.col, bodyEm: em(q.col, 0.4), gold, goldEm: em(gold, 0.45), flame, flameEm: em(q.col, 0.8), c1: [c1.r, c1.g, c1.b], c2: [c2.r, c2.g, c2.b] };
  const dr = { kind, st: 'rise', p: new THREE.Vector3(h.x + Math.sin(off) * 1.5, -1.5, h.z + Math.cos(off) * 1.5), next: 1.0 + i * FU.rAwShot / 8, call: null };
  st.dragons.push(dr);
  const R0 = 3.6 + (i % 4) * 1.2, Y0 = 2.4 + ((i * 3) % 4) * 0.75, dir = i % 2 ? 1 : -1, w = 0.75 + (i % 3) * 0.2, ph = i * 1.7;
  const O = new THREE.Vector3(), V = new THREE.Vector3(), out = new THREE.Vector3();
  fuDragonFx(0, 0, { col, S, len: FU.rAwLen, T: T + 1.4, fade: 1.0, spark: 0.2, op: 0.72, glow: q.col, head(tau, dt, f) {
    if (dr.st !== 'leave' && (tau > T || !h.alive || !(G.heroes.includes(h) || h.abClone && h.alive))) { dr.st = 'leave'; f.dur = Math.min(f.dur, tau + 1.2); }
    // 自己的軌道：繞的方向一半順時針、一半逆時針，半徑和高度也會慢慢起伏
    const a = off + dir * w * tau, r = R0 + Math.sin(tau * 1.3 + ph) * 1.0;
    O.set(h.x + Math.sin(a) * r, Y0 + Math.sin(tau * 1.9 + ph) * 1.1, h.z + Math.cos(a) * r);
    if (dr.st === 'leave') dr.p.add(V.set(Math.sin(a) * 4, 16, Math.cos(a) * 4).multiplyScalar(dt));
    else { V.copy(O).sub(dr.p); const d = V.length(); if (d > 0.01) dr.p.addScaledVector(V, Math.min(1, (dr.st === 'rise' ? 11 : 16) * dt / d)); if (dr.st === 'rise' && d < 1) dr.st = 'orbit';
      if (dr.st === 'orbit' && (dr.call || tau >= dr.next)) { let e = dr.call && dr.call.alive ? dr.call : null; dr.call = null;
        if (!e) { const list = enemiesInRadius(h.x, h.z, FU.rR); e = list.length ? list[(Math.random() * list.length) | 0] : null; }
        dr.next = tau + FU.rAwShot; if (e) fuDragonShoot(hp, dr, kind, e, D); } }
    return out.copy(dr.p).multiplyScalar(1 / S); } }); }
// 神龍張嘴射出一道劍氣（從龍頭底下的地面位置出發）
function fuDragonShoot(hp, dr, kind, e, D) { const x = dr.p.x, z = dr.p.z, ang = Math.atan2(e.x - x, e.z - z), d = Math.hypot(e.x - x, e.z - z);
  if (FX.length < 210) { fxBurst(x, dr.p.y, z, FU_QI[kind].col, 6, 4, 0.14, 0.3); fxBeam(V3(x, dr.p.y, z), V3(x + Math.sin(ang) * 1.2, 1.2, z + Math.cos(ang) * 1.2), FU_QI[kind].col, 0.2, 0.08); }
  fuQi({ src: hp, kind, x, z, ang, len: Math.max(FU.len, d + 3), D, tx: e.x, tz: e.z }); }
function fuArrayTick(h, dt) { const st = h.fuArr; if (!st) return; st.ang += dt * 0.9; st.t += dt;
  if (!st.dragons) { if (!FU_CLONES.some(c => c.ownerH === h)) h.fuArr = null; return; }
  if (st.t > FU.rAwT + 1.5 || !h.alive) { h.fuArr = null; return; }
  // 覺醒：每 4 秒八條龍一起撲向同一隻敵人（優先首領、菁英）
  if ((st.volley -= dt) > 0) return; st.volley = FU.rAwVolley;
  const list = enemiesInRadius(h.x, h.z, FU.rR); if (!list.length) return;
  let t = list[0], bs = -1; for (const e of list) { const s = (e.boss ? 1e7 : e.elite ? 1e6 : 0) + e.hp; if (s > bs) { bs = s; t = e; } }
  for (const dr of st.dragons) dr.call = t;
  // 第九龍：傅軒本人也朝那隻敵人射出龍形劍氣
  h.face = h.faceT = Math.atan2(t.x - h.x, t.z - h.z); h.swingT = 0.3; fuDragonQi(st.hp, h.face, st.D);
  fxRing(t.x, t.z, 2.5, FU_RED, 0.5); if (h.isPlayer) ft(h.x, h.height + 1.2, h.z, TR('九龍齊射！'), '#ff8a7a', 17); }

// ---------- 技能 ----------
const fuNote = () => TR`<br>【八種劍氣】破日（金，第一隻身後噴出碎劍氣）、懸空（青，捲飛）、飛升（白金，從天落下）、滅世（土黃，地裂緩速）、虛藏（紫，2 秒後爆開＋流血）、絕生（灰白，定身、沒傷害）、真焰（紅，燒傷）、玄天（深藍金邊，兩倍傷害）。`;
Object.assign(SK, {
  fu_nine: { name: TR('九龍神劍訣・九龍並現'), icon: '🐉', max: 4, mana: [90, 115, 140, 165], cd: [12, 11, 10, 9], target: 'point', range: FU.qRange, clamp: true, aoe: FU.qRing, ai: 'aoe', anim: '1H_Melee_Attack_Stab',
    desc: L => TR`在指定地點（最遠 ${FU.qRange}）四周化出 8 個化身（圍成半徑 ${FU.qRing} 的圓），同時朝中心射出八種劍氣，每道 ${FU.q(L)}＋${Math.round(FU.qMul * 100)}% 攻擊力的傷害。站在中心的敵人會吃到全部的效果。<br>傅軒本人是第九條龍：同時朝中心射出一道紅色的龍形劍氣，沒有距離限制、一路飛到地圖邊界，路上每個敵人受到劍氣 ${Math.round(FU.dq * 100)}% 的傷害並燒傷。` + fuNote(),
    cast(h, L, x, z) { fuNine(h, L, x, z); } },
  fu_memo: { name: TR('過目不忘'), icon: '📜', max: 4, mana: [70, 90, 110, 130], cd: [8, 7, 6, 5], target: 'point', range: FU.wLen, clamp: false, aoe: FU.wW, ai: 'line', anim: '1H_Melee_Attack_Slice_Diagonal',
    desc: L => TR`【被動・記招】身邊 ${FU.wRec} 範圍內的隊友每放一次技能，記下一張「劍譜」（最多 ${FU.wMax} 張，同一位 ${FU.wGap} 秒內只記一次）。<br>【主動】把最舊的一張劍譜化成一道大劍氣打出去（長 ${FU.wLen}），造成 ${FU.w(L)}＋${Math.round(FU.wMul * 100)}% 攻擊力的傷害。劍氣種類看那位隊友：力量近戰＝滅世、力量遠程＝懸空、敏捷近戰＝虛藏、敏捷遠程＝破日、智力近戰＝絕生、智力遠程＝真焰。沒有劍譜時隨機打一種。<br>傅軒自己放 Q 或大招時，也會記下一張「九龍」劍譜，打出去是玄天。<br>大劍氣的效果是一般劍氣的 ${FU.wFx} 倍：捲得更高、緩速與定身更久、燒傷與流血更痛、碎劍氣更多；絕生也會造成傷害。` + fuNote(),
    cast(h, L, x, z) { fuMemo(h, L, x, z); } },
  fu_learn: { name: TR('學以自用'), icon: '🧠', max: 4, mana: [60, 70, 80, 90], cd: [12, 11, 10, 9], target: 'point', range: FU.eDash, clamp: true, aoe: FU.eW, ai: 'line', anim: '1H_Melee_Attack_Slice_Diagonal',
    cast(h, L, x, z) { fuSlash(h, L, x, z); },
    desc: L => TR`【主動・一書一劍】往指定方向衝刺 ${FU.eDash}，一路斬過的敵人受到 ${FU.e(L)}＋${Math.round(FU.eMul * 100)}% 攻擊力的傷害。身上每有一張劍譜，落地後再多斬一刀：打出那張劍譜的劍氣（${FU.eQi(L)}＋${Math.round(FU.eQiMul * 100)}% 攻擊力，效果照劍氣種類），斬完劍譜全部用掉。<br>` + TR`【被動】照最近一張劍譜那位隊友的主屬性，給自己一種加成（沒有劍譜時算力量）：<br>力量：護甲 +${FU.eArm(L)}、普攻吸血 ${Math.round(FU.eLs(L) * 100)}%<br>敏捷：攻擊速度 +${Math.round(FU.eIas(L) * 100)}%、暴擊率 +${Math.round(FU.eCrit(L) * 100)}%<br>智力：技能傷害 +${Math.round(FU.eSp(L) * 100)}%、魔力回復 +${FU.eMpr(L)}／秒<br>【劍譜共鳴】身上每有一張劍譜，所有劍氣的傷害 +${Math.round(FU.eBook(L) * 1000) / 10}%（留著不用就越來越痛）` },
  fu_array: { name: TR('九龍神劍訣・九龍幻陣'), icon: '☯️', max: 3, ult: true, mana: [200, 275, 350], cd: [100, 90, 80], target: 'none', aoe: FU.rR, ai: 'self', needEnemy: true, anim: '1H_Melee_Attack_Stab',
    desc: L => TR`化出 8 個化身守在傅軒身邊，持續 ${FU.rT} 秒（化身不會被攻擊、不能被選為目標）。化身會自己走向傅軒身邊 ${FU.rLeash} 範圍內的敵人，每個化身各管一種劍氣，每 ${FU.rGap} 秒射出一道，造成 ${FU.r(L)}＋${Math.round(FU.rMul * 100)}% 攻擊力的傷害；沒有敵人時回到傅軒身邊繞圈。` + fuNote(),
    cast(h, L) { fuArray(h, L); } },
});
for (const k of FU_SK) SK[k].sc = 'str';
addEventListener('DOMContentLoaded', () => { if (typeof SK_IND !== 'undefined') Object.assign(SK_IND, {
  fu_nine: { t: 'circle', r: FU.qRing }, fu_memo: { t: 'line', len: FU.wLen, w: FU.wW }, fu_learn: { t: 'line', len: h => FU.eDash * (fuAw(h, 'fu_learn') ? FU.eAwK : 1), w: h => FU.eW * (fuAw(h, 'fu_learn') ? FU.eAwK : 1) }, fu_array: { t: 'self', r: FU.rR } });
  if (typeof LOOK_NOPOUCH !== 'undefined') LOOK_NOPOUCH.fuxuan = 1; });

// ---------- 記招：任何隊友放技能，附近的傅軒記下劍譜 ----------
const _doCast26 = doCast;
doCast = function (h, slot, sk, L, x, z) { const r = _doCast26(h, slot, sk, L, x, z), u = RAW(h);
  // 傅軒自己放 Q 或大招：也記一張「九龍」劍譜（打出去是玄天），單獨守一路也有劍譜用
  if (u && isFu(u) && (slot === 0 || slot === 3) && u.skillLv[1] > 0) fuRecord(u, { key: 'fuxuan', qi: 'tian', x: u.x, z: u.z });
  if (slot <= 3 && u && u.kind === 'hero' && !isFu(u)) for (const f of G.heroes) if (isFu(f) && f.alive && f.team === u.team && f.skillLv[1] > 0 && dist2(f.x, f.z, u.x, u.z) <= FU.wRec * FU.wRec) fuRecord(f, u);
  return r; };

// ---------- 每一格 ----------
const _update26 = update;
update = function (dt) { _update26(dt);
  for (const h of G.heroes) if (isFu(h)) { fuLearnTick(h, dt); fuArrayTick(h, dt); if (!h.isPlayer && fuCan2(h)) fuAwaken2(h, fuAiAw2(h)); }
  fuCloneUpdate(dt);
  for (let i = FU_CRACKS.length - 1; i >= 0; i--) { const c = FU_CRACKS[i]; c.t -= dt; if (c.t <= 0) { FU_CRACKS.splice(i, 1); continue; }
    if ((c.acc -= dt) > 0) continue; c.acc = 0.25;
    for (const e of units) if (isFoe(e) && segDist(e.x, e.z, c.x0, c.z0, c.x0 + c.nx * c.len, c.z0 + c.nz * c.len) < c.w * 0.5 + e.radius) addBuff(e, { id: 'fuMie', dur: 0.4, ms: -FU.mieSlow }); } };
const _sync26 = syncMeshes;
syncMeshes = function (dt) { _sync26(dt); fuCloneSync(dt); };
const _resetWorld26 = resetWorld;
resetWorld = function () { for (const cl of FU_CLONES) fuCloneFree(cl); FU_CLONES.length = 0; FU_CRACKS.length = 0; return _resetWorld26.apply(this, arguments); };

// ---------- 專屬武器：龍陽神劍 ----------
sig('fuxuan', { recipe: 700, name: TR('龍陽神劍'), icon: '🗡️', comps: ['flameblade'], stats: { str: 45, dmg: 45, hp: 400 }, flags: { fuxuan: 1 },
  note: TR`【一劍三刃】九龍神劍訣（Q、W、R）的每一道劍氣，左右再多化出兩道小劍氣（同一種效果，傷害 ${Math.round(FU.sigMul * 100)}%）。<br>【劍如遊龍】普攻變成遠程（射程 ${FU.sigR}）：射出一條縮小版的龍形劍氣，打中敵人後在牠身邊盤旋兩圈，撞到旁邊的敵人造成普攻 ${Math.round(FU.sigCoil * 100)}% 的傷害，盤完就淡出消失。<br>【第二覺醒】英雄到 ${FU.aw2Lv} 級後，可以再選一招覺醒。` });
Object.assign(SIG_FLAG_SK, { fuxuan: ['fu_nine', () => TR('每道劍氣左右多兩道小劍氣；普攻變成遠程的小龍劍氣；18 級可以第二次覺醒')] });

// 【劍如遊龍】裝上龍陽神劍，普攻變成遠程：射出一條縮小版的紅色龍形劍氣，打中之後在那隻敵人身邊盤旋兩圈，
// 盤旋時撞到旁邊的敵人（每隻一次）造成普攻 sigCoil 倍的傷害，盤完就淡出消失
const _recalc26 = recalc;
recalc = function (h) { _recalc26(h); if (!isFu(h)) return;
  if (h.flags && h.flags.fuxuan) { h.proj = FU_RED; h.atkRange = FU.sigR; } else if (h.proj === FU_RED) { h.proj = 0; h.atkRange = h.def.base.range; } };
// 普攻的彈道：原本是一顆小光球，傅軒的換成小龍（命中時一樣走 onHit → 普攻傷害）
const _spawnProj26 = spawnProj;
spawnProj = function (o) { if (o && o.target && o.onHit && o.color === FU_RED && isFu(o.src) && o.src.flags && o.src.flags.fuxuan) return fuCoilShot(o.src, o.target, o.onHit); return _spawnProj26.apply(this, arguments); };
function fuCoilShot(h, t, onHit) { const S = FU.sigS, out = new THREE.Vector3(), hit = new Set([t]), P = new THREE.Vector3(h.x, 1.3, h.z);
  const dx0 = t.x - h.x, dz0 = t.z - h.z, d0 = Math.hypot(dx0, dz0) || 1;
  let st = 'fly', cx = t.x, cz = t.z, a0 = 0, t0 = 0;
  fuDragonFx(0, 0, { S, T: 3, fade: 0.3, spark: 0.15, op: 0.9, glow: FU_RED, len: 16, seg: 24, rad: 6, back: new THREE.Vector3(-dx0 / d0, 0, -dz0 / d0), head(tau, dt, f) {
    if (st === 'fly') {
      // 追著目標飛（目標死了就飛到牠最後的位置）
      if (t.alive) { cx = t.x; cz = t.z; }
      const vx = cx - P.x, vz = cz - P.z, d = Math.hypot(vx, vz), step = FU.sigSpd * dt;
      if (d <= step + 0.5 || tau > 1.5) { if (t.alive) onHit(t); st = 'coil'; t0 = tau; a0 = Math.atan2(P.x - cx, P.z - cz); if (FX.length < 210) fxBurst(cx, 1.2, cz, FU_RED, 5, 4, 0.12, 0.25); }
      else { P.x += vx / d * step; P.z += vz / d * step; } }
    if (st === 'coil') {
      // 繞著那隻敵人盤兩圈（敵人走動就跟著），邊繞邊上下起伏
      if (t.alive) { cx = t.x; cz = t.z; }
      const k = (tau - t0) / FU.sigCoilT, a = a0 + k * Math.PI * 4, r = FU.sigCoilR + (t.radius || 0.5) * 0.5;
      P.set(cx + Math.sin(a) * r, 1.1 + Math.sin(k * Math.PI * 4) * 0.35, cz + Math.cos(a) * r);
      for (const e of enemiesInRadius(P.x, P.z, FU.sigCoilHit)) { if (hit.has(e)) continue; hit.add(e); damage(h, e, getDmg(h) * FU.sigCoil, false); if (FX.length < 210) fxBurst(e.x, 1.1, e.z, FU_RED, 4, 4, 0.1, 0.25); }
      if (k >= 1) { st = 'end'; f.dur = Math.min(f.dur, tau + 0.3); } }
    return out.copy(P).multiplyScalar(1 / S); } });
  if (h.isPlayer) sfx('shoot'); }

// ---------- 第二覺醒（專屬武器、18 級）----------
const fuCan2 = h => isFu(h) && h.flags && h.flags.fuxuan && awSkill(h) !== null && (h.fuAw2 === undefined || h.fuAw2 === null) && h.level >= FU.aw2Lv;
function fuAwaken2(h, slot) { if (!fuCan2(h) || slot > 3 || slot === h.awaken) return false;
  h.fuAw2 = slot; const a = AW[h.def.skills[slot]]; fxPillar(h.x, h.z, 0xff5040, 2.2, 12, 1.2); fxRing(h.x, h.z, 5, 0xffd23e, 0.9); fxBurst(h.x, 1.5, h.z, 0xffe680, 24, 9, 0.35);
  if (h.isPlayer) { msg(TR`第二覺醒：${a.name}！`); sfx('lvl'); } else msg(TR`${h.def.name.split('·')[1]} 的第二覺醒：${a.name}`, 'sm');
  return true; }
// 電腦：大招還沒覺醒就選大招，不然選 Q
const fuAiAw2 = h => h.awaken !== 3 ? 3 : 0;

// ---------- 外型：白內袍、黑外褂（白雲紋）、紅領、紅護肩、紅護腕；黑色短髮、額前一撮紅色挑染；手持纏紅龍的銀白寶劍 ----------
// 騎士底模：金髮塗黑、鎧甲塗成白袍、飾邊塗紅、褲子與腰帶塗黑
Object.assign(HERO_LOOK, { fuxuan: { base: 'Knight_M', skin: 'fuxuan', recolor: { hue: 0, sat: 1, lit: 1, paint: [[0.125, 0, 0.25, 0.25, 26, 24, 30], [0.375, 0, 0.5, 0.25, 236, 234, 226], [0.875, 0, 1, 0.25, 200, 40, 36], [0.5, 0, 0.625, 0.25, 200, 40, 36], [0.875, 0.25, 1, 0.5, 34, 32, 38], [0.25, 0.25, 0.375, 0.5, 34, 32, 38], [0.625, 0, 0.875, 0.5, 34, 32, 38]] }, show: [],
  anims: { atk: ['1H_Melee_Attack_Slice_Diagonal', '1H_Melee_Attack_Chop', '1H_Melee_Attack_Stab'], cast: '1H_Melee_Attack_Stab' } } });
// 外褂上的白色雲紋
const FU_CLOUD_TEX = canvasTex(128, 128, (c, w) => { c.fillStyle = '#16141a'; c.fillRect(0, 0, w, w); c.strokeStyle = '#e8e6e0'; c.lineWidth = 3.5; c.lineCap = 'round';
  const cloud = (x, y, s) => { c.beginPath(); c.arc(x, y, 9 * s, Math.PI * 0.9, Math.PI * 2.1); c.arc(x + 14 * s, y + 2 * s, 7 * s, Math.PI * 1.1, Math.PI * 2.3); c.stroke();
    c.beginPath(); c.moveTo(x - 9 * s, y + 4 * s); c.quadraticCurveTo(x + 4 * s, y + 12 * s, x + 21 * s, y + 6 * s); c.stroke(); c.beginPath(); c.arc(x + 2 * s, y + 1 * s, 3.5 * s, 0, 7); c.stroke(); };
  cloud(22, 30, 1); cloud(76, 74, 1.1); cloud(20, 104, 0.8); cloud(92, 22, 0.7); });
FU_CLOUD_TEX.encoding = THREE.sRGBEncoding; FU_CLOUD_TEX.wrapS = THREE.RepeatWrapping; FU_CLOUD_TEX.repeat.set(3, 1);
Object.assign(HERO_PARTS, {
  fuxuan(b, c) { const hair = M(0x1a181e, 0, { roughness: 0.5 }), red = M(0xa81810, 0x1a0302, { roughness: 0.55 }), redH = M(0xd02818, 0x300804, { roughness: 0.5 }), vest = M(0xffffff, 0, { roughness: 0.75, map: FU_CLOUD_TEX }),
      white = M(0xeeece4, 0x101010, { roughness: 0.7 }), black = M(0x18161c, 0, { roughness: 0.7 }), gold = M(0xe0b040, 0x402a00, { metalness: 0.7, roughness: 0.3 }), silver = M(0xe8ecf4, 0x202430, { metalness: 0.9, roughness: 0.18 });
    vest.side = white.side = black.side = THREE.DoubleSide;
    if (b.head) {
      // 瀏海偏一邊：額前右側一撮往旁邊撥的黑髮，裡面夾一撮紅色挑染（頭像的記號）
      const fr = (mat, x0, y0, r0) => hairTube(b, mat, t => [x0 + 0.36 * t, y0 - 0.14 * t - 0.08 * t * t, 0.44 + 0.05 * Math.sin(t * Math.PI)], r0, 0.02, 10);
      fr(hair, -0.16, 0.9, 0.06); fr(hair, -0.08, 0.86, 0.055); fr(redH, -0.02, 0.9, 0.04);
      // 頭頂往後翹的兩撮短髮，輪廓跟別人不一樣
      for (const [dx, rz] of [[-0.12, 0.3], [0.1, -0.2]]) { const sp = mk(GEO.cone6, hair, dx, 1.06, -0.4, 0.11, 0.36, 0.09); sp.rotation.set(-1.25, 0, rz); b.head.add(sp); } }
    // 胸前：黑色外褂（白雲紋）兩片前襟、背後一片；高的紅色衣領
    // 外褂：一圈包住上身、前面開襟的筒，開襟兩邊鑲紅邊
    if (b.chest) { const VO = 0.5, VR = 0.42; b.chest.add(mk(new THREE.CylinderGeometry(VR * 0.92, VR, 0.5, 24, 1, true, VO, Math.PI * 2 - VO * 2), vest, 0, 0.08, -0.01, 1, 1, 0.86));
      for (const s of [-1, 1]) { const e = mk(GEO.box, red, s * Math.sin(VO) * VR * 0.97, 0.08, Math.cos(VO) * VR * 0.86 - 0.01, 0.035, 0.5, 0.04); e.rotation.y = s * VO; b.chest.add(e); }
      const col = mk(new THREE.CylinderGeometry(0.24, 0.3, 0.12, 18, 1, true), red, 0, 0.38, 0.0, 1, 1, 1); col.material.side = THREE.DoubleSide; b.chest.add(col); }
    // 紅色護肩、紅色護腕（金邊）
    for (const s of ['l', 'r']) { const ua = b['upperarm' + s]; if (ua) ua.add(mk(GEO.sph, red, 0, 0.03, 0, 0.31, 0.12, 0.31), mk(GEO.sph, red, 0, 0.11, 0, 0.25, 0.11, 0.25), mk(GEO.cyl8, gold, 0, -0.02, 0, 0.3, 0.03, 0.3));
      const fa = b['lowerarm' + s]; if (fa) fa.add(mk(GEO.cyl8, red, 0, 0.13, 0, 0.14, 0.24, 0.14), mk(GEO.cyl8, gold, 0, 0.02, 0, 0.15, 0.03, 0.15), mk(GEO.cyl8, gold, 0, 0.25, 0, 0.15, 0.03, 0.15)); }
    // 腰以下：白色長袍下襬（黑邊），前面開衩
    const hips = b.hips || b.spine; if (hips) { const open = new THREE.CylinderGeometry(0.55, 0.85, 1, 22, 1, true, 0.35, Math.PI * 2 - 0.7);
      hips.add(mk(open, white, 0, -0.16, 0, 0.66, 0.6, 0.64));
      const hem = mk(new THREE.TorusGeometry(0.565, 0.025, 6, 28, Math.PI * 2 - 0.7), black, 0, -0.46, 0, 1, 1, 1); hem.rotation.set(Math.PI / 2, 0, Math.PI / 2 + 0.35); hips.add(hem); }
    // 寶劍：劍身銀白、直的雙刃，一條紅色盤龍纏著劍身往上爬；劍格是金色龍頭、紅色纏柄、金色劍首
    if (b.handslotr) { const sw = new THREE.Group(); sw.position.set(0, 0.04, 0);
      const BL = 1.25, bl = new THREE.Shape(); bl.moveTo(-0.055, 0.06); bl.lineTo(-0.05, BL - 0.16); bl.lineTo(0, BL); bl.lineTo(0.05, BL - 0.16); bl.lineTo(0.055, 0.06); bl.closePath();
      const bg = new THREE.ExtrudeGeometry(bl, { depth: 0.016, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.006, bevelSegments: 1 }); bg.translate(0, 0, -0.008); sw.add(mk(bg, silver, 0, 0, 0, 1, 1, 1));
      // 劍脊一條細的紅線
      sw.add(mk(GEO.box, red, 0, 0.62, 0, 0.012, 1.0, 0.03));
      // 盤龍：沿著劍身繞兩圈半的紅色長管，越往上越細，頂端一顆小龍頭
      const pts = []; for (let i = 0; i <= 40; i++) { const t = i / 40, a = t * Math.PI * 5; pts.push(new THREE.Vector3(Math.cos(a) * 0.075, 0.08 + t * 0.8, Math.sin(a) * 0.05)); }
      const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.022, 6, false), redH); tube.castShadow = true; sw.add(tube);
      const p = pts[40]; sw.add(mk(GEO.sph, redH, p.x, p.y + 0.02, p.z, 0.045, 0.04, 0.06), mk(GEO.sphLow, gold, p.x, p.y + 0.05, p.z + 0.03, 0.015, 0.015, 0.015));
      // 劍格：金色龍頭（兩邊往上翹的角）
      sw.add(mk(GEO.box, gold, 0, 0.03, 0, 0.26, 0.06, 0.06), mk(GEO.sph, gold, 0, 0.04, 0, 0.07, 0.07, 0.07));
      for (const s of [-1, 1]) { const horn = mk(GEO.cone6, gold, s * 0.14, 0.08, 0, 0.025, 0.1, 0.025); horn.rotation.z = -s * 0.7; sw.add(horn); }
      sw.add(mk(GEO.cyl8, red, 0, -0.14, 0, 0.032, 0.3, 0.03)); for (let i = 0; i < 5; i++) sw.add(mk(GEO.cyl8, black, 0, -0.02 - i * 0.055, 0, 0.035, 0.012, 0.034));
      sw.add(mk(GEO.sph, gold, 0, -0.31, 0, 0.045, 0.05, 0.045));
      b.handslotr.add(sw); if (c) c.fuSword = sw; } },
});

// ---------- 普攻：劍身帶一道淡紅的劍光 ----------
const _attackHit26 = attackHit;
attackHit = function (u, t) { const r = _attackHit26(u, t);
  if (t && isFu(u) && FX.length < 210) { fxSlash(u.x + Math.sin(u.face) * 1.0, u.z + Math.cos(u.face) * 1.0, u.face, 0xff7060, 1.3); }
  return r; };

// ---------- 音效（合成的）----------
const _sfx26 = sfx;
sfx = function (k) {
  if (!/^fu_/.test(k)) return _sfx26(k);
  if (typeof SFX_VOL !== 'undefined' && SFX_VOL.v <= 0) return;
  try { switch (k) {
    case 'fu_qi': sNoise(0.16, 0.06, 4000, 1200, 'highpass', 0.6); sTone('triangle', 1200, 600, 0.12, 0.02); break;   // 劍氣破空：一聲清的「咻」
    case 'fu_big': sNoise(0.3, 0.1, 3000, 600, 'bandpass', 0.8); sTone('sawtooth', 500, 160, 0.3, 0.03); break;
    case 'fu_clone': sTone('sine', 660, 1320, 0.25, 0.04); sTone('sine', 990, 1980, 0.25, 0.03, 0.05); sNoise(0.2, 0.05, 6000, 3000, 'highpass', 0.5); break;   // 化身現身：一串清亮的鳴響
    case 'fu_fall': sNoise(0.35, 0.14, 1600, 200, 'lowpass', 0.6); sTone('square', 160, 60, 0.3, 0.04); break;
    case 'fu_xu': sNoise(0.2, 0.08, 2000, 400, 'bandpass', 0.7); sTone('sine', 300, 120, 0.2, 0.04); break;
    case 'fu_dragon': sTone('sawtooth', 80, 320, 0.9, 0.08); sNoise(1.0, 0.16, 2400, 200, 'bandpass', 0.8); sTone('sine', 60, 30, 1.0, 0.12, 0.05); break;   // 神龍衝天：低吼往上拉
    case 'fu_array': sTone('sine', 440, 880, 0.6, 0.05); sTone('sine', 660, 1320, 0.6, 0.04, 0.1); sNoise(0.6, 0.08, 5000, 1500, 'bandpass', 1.0); break;
  } } catch (e) {}
};

// ---------- 電腦隊友怎麼用傅軒的招 ----------
// 想法：Q 找怪最多的地方（有首領、菁英就對牠）；E 在 W 冷卻時用掉兩張以上的劍譜；W 有劍譜就朝怪最多的直線打；R 身邊怪多或首領在附近時開
function fuAi(h, foes) {
  if (!foes.length) return;
  const cnt = (x, z, r) => { let n = 0; for (const e of foes) if (Math.hypot(e.x - x, e.z - z) < r + e.radius) n += e.boss ? 4 : e.elite ? 2 : 1; return n; };
  if (rgCan(h, 3)) { const n = cnt(h.x, h.z, FU.rR); if ((n >= 8 || foes.some(e => e.boss && Math.hypot(e.x - h.x, e.z - h.z) < FU.rR)) && !tryCast(h, 3, h.x, h.z)) return; }
  if (rgCan(h, 0)) { let best = null, bn = 0;
    for (const e of foes) { if (Math.hypot(e.x - h.x, e.z - h.z) > FU.qRange + 1) continue; const n = cnt(e.x, e.z, 4) + (e.boss || e.elite ? 3 : 0); if (n > bn) { bn = n; best = e; } }
    if (best && bn >= 3 && !tryCast(h, 0, best.x, best.z)) return; }
  // E：W 在冷卻、劍譜已經存滿（再記就會擠掉舊的）才用（W 的大劍氣與劍譜共鳴比較划算）；衝到怪堆前緣就停（衝過頭會站到怪的後面，劍氣打不到整群）
  if (rgCan(h, 2) && !rgCan(h, 1) && h.fuBook && h.fuBook.length >= fuBookMax(h)) { let b = null, bd = 1e9; for (const e of foes) { const d = Math.hypot(e.x - h.x, e.z - h.z); if (d < bd && d < FU.eDash + 3) { bd = d; b = e; } }
    if (b) { const dx = b.x - h.x, dz = b.z - h.z, l = Math.hypot(dx, dz) || 1, d = Math.max(1, l - 2.5); if (!tryCast(h, 2, h.x + dx / l * d, h.z + dz / l * d)) return; } }
  if (rgCan(h, 1)) { const b = jyBestCone(h, foes, FU.wLen, 0.95, false); if (b && (b.n >= 2 || (h.fuBook && h.fuBook.length >= fuBookMax(h))) && !tryCast(h, 1, b.x, b.z)) return; }
}
const _aiCast26 = aiCast;
aiCast = function (h, foes) { if (h.key === 'fuxuan') return fuAi(h, foes); return _aiCast26(h, foes); };
