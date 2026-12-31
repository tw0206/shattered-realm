'use strict';
// ================= 第 19 位英雄：千面無相·晏秋聲（改版《同台異夢》）=================
// 這個檔案要在 hero18.js 之後載入（沿用 hero15.js 的延遲、覺醒判斷工具）；「驚嚇」寫在 js/fear.js。
// 設計稿：下一版_設計稿.md。核心機制：
//   臉譜＝每放一招就換一張臉，換臉的瞬間嚇一下身邊的小怪；滿堂彩＝4 秒內連續換臉疊「叫好」，每層傷害提高；
//   攻弱點＝打被驚嚇的敵人，傷害大幅提高（暴擊）。武器是京劇武生的花槍：普攻刺、掃、挑三段。

// ---------- 資料 ----------
HEROES.yanqiu = { name: TR('千面無相·晏秋聲'), short: TR('晏'), realm: TR('蒼玄'), role: TR('武生・近戰'), color: '#c8323c',
  desc: TR('蒼玄最有名的武生，台下卻沒有人見過他真正的臉。戲班在裂隙之夜整團被吞沒，只有他活了下來；他照舊每天上妝、笑著亮相——只要還在戲裡，就不必面對那一晚。每放一招就換一張臉，嚇得身邊的怪四處亂跑；打被驚嚇的敵人必定暴擊。'),
  base: { hp: 640, mp: 270, dmg: 35, armor: 3, atkInt: 1.25, range: 2.6, speed: 5.4, hpReg: 1.8, mpReg: 0.9 }, grow: { hp: 70, mp: 22, dmg: 4.2, armor: 0.45 },
  skills: ['yq_thrust', 'yq_pose', 'yq_flip', 'yq_mask'], build: ['blade', 'gloves', 'boots', 'warhammer', 'axe', 'flameblade', 'godslayer', 'gem', 'bulwark'] };
Object.assign(HERO_ATTR, { yanqiu: { pri: 'str', str: [25, 2.9], agi: [18, 1.9], int: [14, 1.4] } });
HEROES.yanqiu.attr = HERO_ATTR.yanqiu; HEROES.yanqiu.pri = 'str'; HERO_KEYS.push('yanqiu');

// 要調整強度改這裡
const YQ = {
  faceR: 3.5, faceT: 0.6,                    // 換臉時嚇到身邊多大範圍的小怪、嚇多久
  clapT: 4, clapMax: 5, clapPct: 0.06,       // 滿堂彩：幾秒內要再換臉、最多幾層、每層傷害幾 %
  crit: 1.6,                                 // 打被驚嚇的敵人，傷害乘多少（攻弱點）
  stabLen: 1.6, sweepDeg: 110, sweepMul: 0.6, liftT: 0.35,   // 普攻：刺穿到後面多遠、掃的角度與旁邊敵人吃幾成、挑起來暈多久
  qLen: 5.5, qW: 1.1, qN: 5, q: L => 22 + 18 * L, qLast: 2.2,                    // Q 花槍連刺：長度、寬、刺幾下、每下傷害、最後一下貫穿的倍數
  wR: 6, wFear: L => 1.6 + 0.2 * L, w: L => 60 + 45 * L, wDR: 0.3, wDRT: 1.2,      // W 亮相：範圍、驚嚇幾秒、傷害、亮相時受到的傷害剩幾成
  eLen: 7, eLure: 6, eLureT: 1.6, eR: 4, eFear: L => 2 + 0.25 * L, e: L => 50 + 40 * L,   // E 翻筋斗：位移距離；面具吸引的範圍與時間、爆開範圍、驚嚇、傷害
  qAwLen: 4.5, qAwMul: 1.8, wAwPush: 2.6, wAwStun: 1.0, eAwN: 3, eAwSpd: 6, eAwSeek: 9, rAwSpear: 0.45, rAwMax: 30,   // 覺醒：回馬槍、震台、千面、滿台彩
  rDur: L => 3 + L, rGap: 0.4, rR: 5, rT: 1.2, rTick: L => 25 + 20 * L, rEndR: 9, rEndT: L => 2.5 + 0.5 * L, rEnd: L => 150 + 130 * L, rShred: 0.3,
};
// 臉譜：顏色、名字（只用在說明）、臉上圖案的主色與副色
const YQ_FACE = { red: { c: '#7a0c14', d: '#1a0204' }, black: { c: '#141016', d: '#b8b4ac' }, white: { c: '#b8b2a4', d: '#16121a' }, gold: { c: '#a07012', d: '#3a1c02' },   // 顏色寫得比看到的深：畫面輸出時會再提亮
  blue: { c: '#142e78', d: '#04081c' }, green: { c: '#145a28', d: '#021208' } };
const YQ_FACE_HEX = { red: 0xff4050, black: 0x8a8090, white: 0xf4f0ff, gold: 0xffd24a, blue: 0x4a8aff, green: 0x50e070 };
const isYanqiu = u => !!u && u.kind === 'hero' && u.key === 'yanqiu';

// ---------- 臉譜貼圖：同一張臉型，換顏色與圖案 ----------
const _yqTex = {};
function yqFaceTex(k) { if (_yqTex[k]) return _yqTex[k]; const f = YQ_FACE[k];
  return (_yqTex[k] = canvasTex(256, 256, (c, w) => { c.fillStyle = f.c; c.fillRect(0, 0, w, w);
    c.fillStyle = f.d; c.strokeStyle = f.d; c.lineCap = 'round';
    // 額頭的紋：紅臉一道直紋、黑臉月牙、白臉三點、金臉火焰、藍綠臉捲雲
    if (k === 'red') { c.fillRect(120, 20, 16, 70); } else if (k === 'black') { c.beginPath(); c.arc(128, 62, 26, 0.2, Math.PI - 0.2); c.lineWidth = 9; c.stroke(); }
    else if (k === 'white') { for (const x of [104, 128, 152]) { c.beginPath(); c.arc(x, 50, 8, 0, 7); c.fill(); } } else if (k === 'gold') { c.beginPath(); c.moveTo(128, 18); c.quadraticCurveTo(150, 60, 128, 92); c.quadraticCurveTo(106, 60, 128, 18); c.fill(); }
    else { c.lineWidth = 7; for (const s of [-1, 1]) { c.beginPath(); c.arc(128 + s * 24, 56, 16, s > 0 ? Math.PI : 0, s > 0 ? Math.PI * 2.4 : Math.PI * 1.4, s < 0); c.stroke(); } }
    // 眼眶：往上斜挑的大眼眶，中間留白（真正的眼睛在底下透出來）
    for (const s of [-1, 1]) { c.save(); c.translate(128 + s * 52, 128); c.rotate(s * -0.32); c.beginPath(); c.ellipse(0, 0, 40, 22, 0, 0, 7); c.fill(); c.fillStyle = k === 'white' || k === 'gold' ? '#fff' : '#f4efe4'; c.beginPath(); c.ellipse(s * 4, 2, 22, 11, 0, 0, 7); c.fill(); c.restore(); c.fillStyle = f.d; }
    // 劍眉：又粗又直、往太陽穴斜斜挑上去，尾端削尖（像劍）；黑臉用淺色畫，其他臉用濃黑
    c.save(); c.fillStyle = k === 'black' ? f.d : '#0c0406';
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(128 + s * 12, 112); c.lineTo(128 + s * 12, 78); c.quadraticCurveTo(128 + s * 66, 46, 128 + s * 124, 28); c.quadraticCurveTo(128 + s * 80, 96, 128 + s * 12, 112); c.closePath(); c.fill(); }
    c.restore();
    // 鼻樑與臉頰的紋
    c.lineWidth = 8; c.beginPath(); c.moveTo(128, 120); c.lineTo(128, 170); c.stroke();
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(128 + s * 30, 176); c.quadraticCurveTo(128 + s * 80, 200, 128 + s * 96, 160); c.stroke(); }
    // 嘴：紅臉白臉畫成笑、黑臉抿著、金臉不畫（神佛）
    if (k !== 'gold') { c.lineWidth = 7; c.beginPath(); if (k === 'black') { c.moveTo(104, 214); c.lineTo(152, 214); } else c.arc(128, 196, 26, 0.25, Math.PI - 0.25); c.stroke(); }
  })); }
// Gemini 畫的臉譜（js/yq_masks.js）：圖載好就把上面程式畫的那張蓋掉；讀不到就繼續用程式畫的。
//   戴在臉上的那張：把臉譜本體（去掉透明的四周）撐滿整張貼圖，四周補上那張臉的底色，弧面上才不會有破洞。
//   飛出去的、掉在地上的、頭頂的大金臉：直接用背景透明的原圖（yqMaskCut）。
const YQ_MASK_IMG = {};
function yqMaskUpgrade(k) { const im = YQ_MASK_IMG[k]; if (!im) return;
  const t = _yqTex[k]; if (t) { const c = t.image.getContext('2d'), w = t.image.width, f = YQ_FACE[k]; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = f.c; c.fillRect(0, 0, w, w);
    c.drawImage(im, 0.1 * im.width, 0.07 * im.height, 0.8 * im.width, 0.88 * im.height, -0.04 * w, 0, 1.08 * w, w); c.restore(); t.needsUpdate = true; }   // 臉譜本體約在原圖 10%～90%（寬）、7%～95%（高）
  const u = _yqCut[k]; if (u) { const c = u.image.getContext('2d'), w = u.image.width; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, w); c.drawImage(im, 0, 0, w, w); c.restore(); u.needsUpdate = true; } }
if (typeof YQ_MASK_PNG !== 'undefined') for (const k in YQ_MASK_PNG) { const im = new Image(); im.onload = () => { YQ_MASK_IMG[k] = im; yqMaskUpgrade(k); }; im.src = YQ_MASK_PNG[k]; }
{ const _ft = yqFaceTex; yqFaceTex = function (k) { const had = !!_yqTex[k], t = _ft(k); if (!had) yqMaskUpgrade(k); return t; }; }

// ---------- 換臉：換貼圖、噴一小團彩煙、嚇身邊的小怪、疊叫好 ----------
function yqSetFace(h, k, quiet) {
  if (!h || !h.char || !h.char.yqMask) return; const m = h.char.yqMask; m.material.map = yqFaceTex(k); m.material.needsUpdate = true; h.yqFace = k; h.yqPop = 0.18;
  const hd = h.char.bones.head; if (hd && FX.length < 220) { const p = hd.getWorldPosition(new THREE.Vector3()); fxBurst(p.x, p.y + 0.3, p.z, YQ_FACE_HEX[k], 8, 3.5, 0.16, 0.45); }
  if (quiet) return;
  if (G.heroes.includes(h)) { for (const e of enemiesInRadius(h.x, h.z, YQ.faceR)) if (!e.boss) fear(e, YQ.faceT); }
  const cap = yqCap(h); h.yqN = G.t - (h.yqLast || -99) <= YQ.clapT ? Math.min(cap, (h.yqN || 0) + 1) : 1; h.yqLast = G.t;
  if (h.yqN >= cap && h.isPlayer && FTS.length < 60) ft(h.x, h.height + 1.2, h.z, TR('滿堂彩'), '#ffd24a', 18);
}
const yqCap = h => (h.yqAwR && G.t < h.yqAwR ? 99 : h.flags && h.flags.yanqiu ? 8 : YQ.clapMax);   // 覺醒「滿台彩」：變臉期間叫好沒有上限
const yqClap = h => (G.t - (h.yqLast || -99) <= YQ.clapT ? h.yqN || 0 : 0);

// ---------- 傷害：叫好層數、攻弱點 ----------
const _damage19 = damage;
damage = function (src, tgt, amt, magic, noLink) {
  const s = RAW(src);
  if (isYanqiu(s) && tgt && tgt.team === 'enemy') { const n = yqClap(s); if (n) amt *= 1 + YQ.clapPct * n; if (typeof fearOn === 'function' && fearOn(tgt)) { amt *= YQ.crit; if (FX.length < 220 && Math.random() < 0.5) fxBurst(tgt.x, 1.3, tgt.z, 0xffe080, 4, 4, 0.12, 0.3); } }
  if (isYanqiu(tgt) && tgt.yqDR > G.t) amt *= YQ.wDR;   // 亮相：定格時受到的傷害大降
  return _damage19(src, tgt, amt, magic, noLink);
};

// ---------- 技能 ----------
// 四招共用的被動說明（附在每一招說明的最後面）
const yqNote = () => TR`<br>【換臉】放任何一招都會換一張臉，換臉的瞬間讓身邊 ${YQ.faceR} 範圍的小怪驚嚇 ${YQ.faceT} 秒。<br>【滿堂彩】換臉後 ${YQ.clapT} 秒內再換一次臉，就疊 1 層「叫好」，每層讓你造成的傷害 +${Math.round(YQ.clapPct * 100)}%，最多 ${YQ.clapMax} 層（梨園花槍 8 層）；${YQ.clapT} 秒內沒有再換臉，層數全部歸零。Q 技能鍵上的小字就是現在的層數。<br>【攻弱點】打被驚嚇的敵人必定暴擊（傷害 ×${YQ.crit}）。`;
Object.assign(SK, {
  yq_thrust: { name: TR('花槍連刺'), icon: '🔱', max: 4, mana: [40, 45, 50, 55], cd: [6, 5.5, 5, 4.5], target: 'point', range: YQ.qLen, clamp: true, aoe: YQ.qW, ai: 'line', anim: '1H_Melee_Attack_Stab',
    desc: L => TR`【紅臉】往前快速連刺 ${YQ.qN} 下（長度 ${YQ.qLen}），每下造成 ${YQ.q(L)}＋45% 攻擊力的傷害；最後一下貫穿一直線，傷害 ${YQ.qLast} 倍。打被驚嚇的敵人必定暴擊。` + yqNote(),
    cast(h, L, x, z) { yqThrust(h, L, x, z); } },
  yq_pose: { name: TR('亮相'), icon: '🥁', max: 4, mana: [70, 75, 80, 85], cd: [13, 12, 11, 10], target: 'none', aoe: YQ.wR, ai: 'self', anim: 'Taunt', demoRing: 5,
    desc: L => TR`【黑臉】鑼聲一響，原地擺出亮相：${YQ.wR} 範圍的敵人受到 ${YQ.w(L)}＋60% 攻擊力的傷害並驚嚇 ${YQ.wFear(L).toFixed(1)} 秒（首領時間減半、不會亂跑）。亮相的 ${YQ.wDRT} 秒內，自己受到的傷害 -${Math.round((1 - YQ.wDR) * 100)}%。` + yqNote(),
    cast(h, L) { yqPose(h, L); } },
  yq_flip: { name: TR('翻筋斗'), icon: '🎭', max: 4, mana: 60, cd: [12, 11, 10, 9], target: 'point', range: YQ.eLen, clamp: true, aoe: 1, ai: 'escape', anim: 'Jump_Full_Short',
    desc: L => TR`【白臉】連翻兩個筋斗位移 ${YQ.eLen}（途中無敵），原地留下一張臉譜面具：面具把 ${YQ.eLure} 範圍的敵人吸引過來，${YQ.eLureT} 秒後（或敵人圍上來時）爆開，對 ${YQ.eR} 範圍造成 ${YQ.e(L)}＋70% 攻擊力的傷害並驚嚇 ${YQ.eFear(L).toFixed(1)} 秒。` + yqNote(),
    cast(h, L, x, z) { yqFlip(h, L, x, z); } },
  yq_mask: { name: TR('變臉'), icon: '👺', max: 3, ult: true, mana: [150, 200, 250], cd: [90, 80, 70], target: 'none', aoe: YQ.rEndR, ai: 'self', anim: 'Cheer', demoRing: 5,
    desc: L => TR`甩頭狂變臉 ${YQ.rDur(L)} 秒：每 ${YQ.rGap} 秒換一張臉，每換一次都讓 ${YQ.rR} 範圍的敵人驚嚇 ${YQ.rT} 秒，並依臉色多一個效果（紅：傷害 ${YQ.rTick(L)}＋30% 攻擊力／黑：減傷／白：加速／藍：回魔／綠：回血）。最後定格在一張金臉，${YQ.rEndR} 範圍的敵人受到 ${YQ.rEnd(L)}＋120% 攻擊力的傷害、驚嚇 ${YQ.rEndT(L)} 秒，被驚嚇的敵人護甲再 -${Math.round(YQ.rShred * 100)}%。` + yqNote(),
    cast(h, L) { yqMask(h, L); } },
});
for (const k of ['yq_thrust', 'yq_pose', 'yq_flip', 'yq_mask']) SK[k].sc = 'str';

// Q 花槍連刺：一下一下往前戳，最後一下整條線貫穿
// Q 的特效「槍影」：每一刺從身前射出一桿半透明的花槍（槍桿、柳葉槍頭、紅纓），前四刺是紅色、位置左右錯開，像一陣槍影；
// 槍頭到底時紅纓甩開成一朵「槍花」。最後一刺是一桿金色大槍貫穿整條線，沿線炸開三圈直立的衝擊環。
function yqSpearGhost(sx, sz, ang, len, big, side, y, mini) {
  if (FX.length > 230) return; const col = big ? 0xffd24a : 0xff5060, g = new THREE.Group(), sc = big ? 2.3 : mini ? 1.0 : 1.45, nx = Math.sin(ang), nz = Math.cos(ang);
  const shaft = new THREE.Mesh(GEO.cyl8, fxMat(big ? 0xffe8a0 : 0xffb0a0, 0.8)); shaft.rotation.x = Math.PI / 2; shaft.scale.set(0.04 * sc, 2.2 * sc, 0.04 * sc); shaft.position.z = -1.1 * sc;
  const head = new THREE.Mesh(GEO.octa, fxMat(col, 1)); head.scale.set(0.11 * sc, 0.05 * sc, 0.38 * sc); head.position.z = 0.3 * sc;
  const tas = new THREE.Mesh(GEO.cone, fxMat(0xe8203a, 0.9)); tas.rotation.x = -Math.PI / 2; tas.scale.set(0.16 * sc, 0.3 * sc, 0.16 * sc); tas.position.z = -0.12 * sc;
  const streak = new THREE.Mesh(PLANE_GEO, fxMat(col, 0.5)); streak.rotation.x = -Math.PI / 2; streak.scale.set(0.16 * sc, 1, 1);
  g.add(streak, shaft, head, tas); g.rotation.y = ang; const ox = nz * side, oz = -nx * side, dur = big ? 0.34 : 0.2;
  addFx(g, dur + 0.12, (f, k) => { const m = Math.min(1, f.t / dur), e = 1 - (1 - m) * (1 - m) * (1 - m), d = 0.6 + (len - 0.6) * e, fade = f.t < dur ? 1 : Math.max(0, 1 - (f.t - dur) / 0.12);
    g.position.set(sx + ox + nx * d, y, sz + oz + nz * d); streak.position.set(0, 0, -d / 2); streak.scale.y = d / 2; streak.material.opacity = 0.5 * fade * (1 - m * 0.5);
    tas.scale.set(0.16 * sc * (1 + m * 1.2), 0.3 * sc * (1 + m), 0.16 * sc * (1 + m * 1.2)); for (const o of [shaft, head, tas]) o.material.opacity = (o === shaft ? 0.8 : 1) * fade; });
  rgLater(dur * 0.85, () => { const tx = sx + ox + nx * len, tz = sz + oz + nz * len;   // 槍花：紅纓甩開
    const fl = new THREE.Mesh(GEO.torus, fxMat(big ? 0xffd24a : 0xe8203a, 1)); fl.rotation.y = ang; addFx(fl, big ? 0.4 : 0.26, (f, k) => { fl.position.set(tx, y, tz); fl.scale.setScalar((big ? 0.5 : 0.25) + k * (big ? 1.4 : 0.6)); fl.rotation.z += 0.3; fl.material.opacity = 1 - k; });
    if (FX.length < 210) fxBurst(tx, y, tz, 0xe8203a, big ? 10 : 4, big ? 5 : 3, 0.1, 0.3);
    if (big) { for (let j = 1; j <= 3; j++) { const px = sx + nx * len * j / 3.4, pz = sz + nz * len * j / 3.4, r = new THREE.Mesh(RING_GEO, fxMat(0xffe080, 0.9)); r.rotation.y = ang;
        addFx(r, 0.35, (f, k) => { r.position.set(px, y, pz); r.scale.setScalar(0.4 + k * 1.6); r.material.opacity = 0.9 * (1 - k); }); } fxRing(tx, tz, 1.8, 0xffd24a, 0.3); G.shake = Math.max(G.shake, 0.2); } });
}
function yqThrust(hp, L, x, z) {
  const h = RAW(hp), a = dirTo(h, x, z, YQ.qLen, true); h.face = h.faceT = a.ang; if (G.heroes.includes(h)) yqSetFace(h, 'red');
  const gap = 0.14, aw = rgAw(h, 'yq_thrust'); h.yqLock = G.t + gap * YQ.qN + 0.15 + (aw ? 0.3 : 0);
  if (aw) rgLater(gap * YQ.qN + 0.12, () => { if (!h.alive) return; const t = nearestEnemy(h.x, h.z, YQ.qAwLen + 3); if (!t) return;   // 覺醒「回馬槍」：連刺完轉向最近的敵人，再刺一桿金色大槍
    const b = Math.atan2(t.x - h.x, t.z - h.z), bx = Math.sin(b), bz = Math.cos(b), sx = h.x, sz = h.z; h.face = h.faceT = b;
    if (h.char) h.char.play('1H_Melee_Attack_Stab', true, 2.4, 0.04); sfx('q_thrust2'); yqSpearGhost(sx, sz, b, YQ.qAwLen, true, 0, 1.15);
    for (const e of enemiesInRadius(sx + bx * YQ.qAwLen / 2, sz + bz * YQ.qAwLen / 2, YQ.qAwLen / 2 + 1)) { const dx = e.x - sx, dz = e.z - sz, al = dx * bx + dz * bz; if (al < -0.5 || al > YQ.qAwLen + e.radius || Math.abs(dx * bz - dz * bx) > YQ.qW + 0.3 + e.radius) continue;
      damage(hp, e, (YQ.q(L) + getDmg(h) * 0.45) * YQ.qAwMul, false); } });
  for (let i = 0; i < YQ.qN; i++) rgLater(i * gap, () => { if (!h.alive) return; const last = i === YQ.qN - 1, len = last ? YQ.qLen : 3.2 + (i % 2) * 0.6, sx = h.x, sz = h.z;
    if (h.char) h.char.play('1H_Melee_Attack_Stab', true, 2.6, 0.04); sfx(last ? 'q_thrust2' : 'q_thrust');
    const ex = sx + a.nx * len, ez = sz + a.nz * len; yqSpearGhost(sx, sz, a.ang, len, last, last ? 0 : [-0.35, 0.3, -0.15, 0.4][i % 4], last ? 1.15 : 0.95 + (i % 3) * 0.22);
    for (const e of enemiesInRadius(sx + a.nx * len / 2, sz + a.nz * len / 2, len / 2 + 1)) { const dx = e.x - sx, dz = e.z - sz, al = dx * a.nx + dz * a.nz; if (al < -0.5 || al > len + e.radius || Math.abs(dx * a.nz - dz * a.nx) > YQ.qW + e.radius) continue;
      damage(hp, e, (YQ.q(L) + getDmg(h) * 0.45) * (last ? YQ.qLast : 1), false); if (FX.length < 200) fxBurst(e.x, 1.1, e.z, last ? 0xffd24a : 0xe8203a, 3, 3, 0.1, 0.3); } });
}

// W 的特效「亮相」：頭頂打下一道舞台聚光燈，背後浮出一面大銅鑼——「鏘」一聲敲響、鑼面震動，
// 鑼聲化成三圈金紅色的聲波從腳下往外盪開（範圍＝驚嚇範圍），外加一層一閃而過的聲波罩。
const YQ_GONG_TEX = canvasTex(256, 256, (c, w) => { const m = w / 2; c.translate(m, m);
  const g = c.createRadialGradient(-20, -24, 10, 0, 0, 120); g.addColorStop(0, '#fff2b0'); g.addColorStop(0.45, '#f0b030'); g.addColorStop(1, '#a05a08'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 118, 0, 7); c.fill();
  c.strokeStyle = 'rgba(120,60,0,.85)'; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, 114, 0, 7); c.stroke(); c.lineWidth = 2.5; for (const r of [96, 74, 54]) { c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); }
  const b = c.createRadialGradient(-8, -8, 2, 0, 0, 34); b.addColorStop(0, '#fffbe0'); b.addColorStop(1, '#d08a10'); c.fillStyle = b; c.beginPath(); c.arc(0, 0, 32, 0, 7); c.fill();   // 中央鑼臍
  c.fillStyle = '#c81828'; c.beginPath(); c.arc(0, -118, 9, 0, 7); c.fill(); });
function yqPoseFx(h) {
  if (FX.length > 225) { fxRing(h.x, h.z, YQ.wR, 0xffd24a, 0.6); return; } const x = h.x, z = h.z, nx = Math.sin(h.face), nz = Math.cos(h.face), HOLD = 1.1, gx = x - nx * 0.6 - nz * 1.5, gz = z - nz * 0.6 + nx * 1.5;   // 鑼掛在右後上方，不擋住臉
  // 聚光燈：一個上窄下寬的半透明光錐＋地上一圈亮光
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 2.3, 9, 24, 1, true), fxMat(0xfff0c8, 0.0)); cone.geometry.userData.fx = true;
  addFx(cone, HOLD + 0.3, (f, k) => { cone.position.set(x, 4.5, z); cone.material.opacity = 0.1 * Math.min(1, f.t / 0.08) * (f.t < HOLD ? 1 : 1 - (f.t - HOLD) / 0.3); });
  const spot = new THREE.Mesh(DISC_GEO, fxMat(0xfff4d0, 0)); spot.rotation.x = -Math.PI / 2;
  addFx(spot, HOLD + 0.3, (f, k) => { spot.position.set(x, 0.1, z); spot.scale.setScalar(2.3); spot.material.opacity = 0.16 * Math.min(1, f.t / 0.08) * (f.t < HOLD ? 1 : 1 - (f.t - HOLD) / 0.3); });
  // 銅鑼：浮在背後、朝前；敲下的瞬間放大一下再震動
  const gong = new THREE.Mesh(PLANE_GEO, new THREE.MeshBasicMaterial({ map: YQ_GONG_TEX, transparent: true, depthWrite: false, side: THREE.DoubleSide, color: 0x9a8a70 })); gong.material.userData.fx = true; gong.rotation.y = h.face;
  addFx(gong, HOLD, (f, k) => { const t = f.t, pop = t < 0.08 ? t / 0.08 * 1.25 : 1 + 0.25 * Math.exp(-(t - 0.08) * 9), wob = Math.sin(t * 60) * 0.06 * Math.exp(-t * 4);
    gong.position.set(gx, 3.5 + Math.min(1, t / 0.1) * 0.25, gz); gong.scale.set(0.72 * pop * (1 + wob), 0.72 * pop * (1 - wob), 1); gong.material.opacity = t < HOLD - 0.25 ? 1 : (HOLD - t) / 0.25; });
  // 鑼響的衝擊：鑼面前一圈直立的金環往外擴散
  const ring = new THREE.Mesh(RING_GEO, fxMat(0xffe080, 0.7)); ring.rotation.y = h.face;
  addFx(ring, 0.4, (f, k) => { ring.position.set(gx, 3.75, gz); ring.scale.setScalar(0.8 + k * 2.2); ring.material.opacity = 0.7 * (1 - k); });
  // 聲波：三圈從腳下盪開，一金、一紅、一淡金
  [[0, 0xffd24a], [0.12, 0xff4050], [0.24, 0xfff0c0]].forEach(([d, col]) => rgLater(d, () => { const r = new THREE.Mesh(RING_GEO, fxMat(col, 0.9)); r.rotation.x = -Math.PI / 2;
    addFx(r, 0.55, (f, k) => { const e = 1 - (1 - k) * (1 - k); r.position.set(x, 0.15, z); r.scale.setScalar(0.8 + (YQ.wR - 0.8) * e); r.material.opacity = 0.9 * (1 - k); }); }));
  // 聲波罩：半個透明的球一閃而過
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), fxMat(0xffd890, 0.25)); dome.geometry.userData.fx = true;
  addFx(dome, 0.4, (f, k) => { dome.position.set(x, 0, z); dome.scale.set(YQ.wR * (0.3 + 0.7 * k), YQ.wR * 0.45 * (0.3 + 0.7 * k), YQ.wR * (0.3 + 0.7 * k)); dome.material.opacity = 0.25 * (1 - k); });
  if (FX.length < 215) fxBurst(gx, 3.7, gz, 0xffe080, 10, 5, 0.1, 0.4);
}
// W 亮相：鑼聲＋定格，範圍驚嚇
function yqPose(hp, L) {
  const h = RAW(hp); if (G.heroes.includes(h)) yqSetFace(h, 'black'); h.yqDR = G.t + YQ.wDRT; h.yqLock = G.t + 0.7; sfx('q_gong');
  yqPoseFx(h); G.shake = Math.max(G.shake, 0.35);
  for (const e of enemiesInRadius(h.x, h.z, YQ.wR)) { damage(hp, e, YQ.w(L) + getDmg(h) * 0.6, false); fear(e, YQ.wFear(L)); }
  if (rgAw(h, 'yq_pose')) rgLater(0.65, () => { if (!h.alive) return; sfx('n_land'); G.shake = Math.max(G.shake, 0.45); fxRing(h.x, h.z, YQ.wR + 1, 0xffd24a, 0.45); fxBurst(h.x, 0.3, h.z, 0xc8a070, 16, 7, 0.22, 0.5);   // 覺醒「震台」：跺腳
    const list = enemiesInRadius(h.x, h.z, YQ.wR + 1).filter(e => fearOn(e) && !e.boss);
    for (const e of list) { const dx = e.x - h.x, dz = e.z - h.z, l = Math.hypot(dx, dz) || 1; if (typeof npShove === 'function') npShove(e, dx / l, dz / l, YQ.wAwPush, 0.25); else knockback(e, dx / l, dz / l, YQ.wAwPush); }
    rgLater(0.26, () => { for (const e of list) { if (!e.alive) continue; const o = units.find(f => f !== e && isFoe(f) && dist2(f.x, f.z, e.x, e.z) < 1.3 * 1.3);   // 撞到別的怪：兩隻一起暈
      if (o) { stun(e, YQ.wAwStun); stun(o, YQ.wAwStun); damage(hp, e, YQ.w(L) * 0.5, false); damage(hp, o, YQ.w(L) * 0.5, false); fxBurst((e.x + o.x) / 2, 1.2, (e.z + o.z) / 2, 0xffd24a, 6, 4, 0.14, 0.35); } else stun(e, 0.4); } }); });
}

// E 翻筋斗：翻兩圈位移，原地留下會吸引敵人、再爆開的臉譜面具
const YQ_MASKS = [], YQ_THIN_RING = new THREE.RingGeometry(0.975, 1, 64);
function yqFlip(hp, L, x, z) {
  const h = RAW(hp), a = dirTo(h, x, z, YQ.eLen, false), mine = G.heroes.includes(h); if (mine) yqSetFace(h, 'white');
  const sx = h.x, sz = h.z, ex = clamp(sx + a.nx * a.d, -MAP + 3, MAP - 3), ez = clamp(sz + a.nz * a.d, -MAP + 3, MAP - 3); h.face = h.faceT = a.ang;
  if (mine) { h.yqFlip = { t: 0, dur: 0.62, sx, sz, ex, ez }; h.invuln = true; h.yqInv = G.t + 0.62; } else { h.x = ex; h.z = ez; }
  sfx('q_flip'); yqFlipTrail(sx, sz, ex, ez, 0.62);
  const aw = rgAw(h, 'yq_flip'); for (let i = 0; i < (aw ? YQ.eAwN : 1); i++) { const o = aw ? (i - 1) * 1.6 : 0; yqDropMask(sx + a.nz * o, sz - a.nx * o, L, hp, h, aw); }
}
// 掉在原地的面具（覺醒「千面」：會追著最近的敵人跑過去）
function yqDropMask(sx, sz, L, hp, h, chase) {
  const g = new THREE.Group(), face = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), new THREE.MeshBasicMaterial({ map: yqMaskCut('white'), transparent: true, alphaTest: 0.05, side: THREE.DoubleSide }));
  face.position.y = 0.9; g.add(face); if (typeof glowMat === 'function') { const gl = new THREE.Sprite(glowMat(0xffffff, 0.35)); gl.scale.setScalar(1.7); gl.position.y = 0.9; g.add(gl); }
  const lure = new THREE.Mesh(YQ_THIN_RING, fxMat(0xfff4f0, 0.3)); lure.rotation.x = -Math.PI / 2; lure.position.y = 0.12; g.add(lure);   // 地上的波紋：從吸引範圍往面具收過去（「過來看戲」）
  const edge = new THREE.Mesh(YQ_THIN_RING, fxMat(0xff4050, 0.2)); edge.rotation.x = -Math.PI / 2; edge.position.y = 0.11; edge.scale.setScalar(YQ.eLure); g.add(edge);
  g.position.set(sx, 0, sz); scene.add(g);
  YQ_MASKS.push({ g, face, lure, edge, x: sx, z: sz, t: 0, L, hp, h, chase });
}
// E 翻筋斗的軌跡：一道白色、邊緣帶紅的弧（像水袖甩過），沿著翻滾的路線慢慢畫出來再淡掉
function yqFlipTrail(sx, sz, ex, ez, dur) {
  if (FX.length > 225) return; const pts = []; for (let i = 0; i <= 24; i++) { const k = i / 24; pts.push(new THREE.Vector3(sx + (ex - sx) * k, 1.1 + Math.sin(Math.PI * k) * 1.8, sz + (ez - sz) * k)); }
  const curve = new THREE.CatmullRomCurve3(pts), mk2 = (r, col, op) => { const g = new THREE.TubeGeometry(curve, 48, r, 6, false); g.userData.fx = true; const m = new THREE.Mesh(g, fxMat(col, op)); return m; };
  const core = mk2(0.07, 0xffffff, 0.9), halo = mk2(0.2, 0xff5060, 0.35), grp = new THREE.Group(); grp.add(halo, core); const N = core.geometry.index.count;
  addFx(grp, dur + 0.35, (f, k) => { const r = Math.min(1, f.t / dur), n = Math.floor(N * r / 6) * 6, fade = f.t < dur ? 1 : 1 - (f.t - dur) / 0.35;
    core.geometry.setDrawRange(0, n); halo.geometry.setDrawRange(0, n); core.material.opacity = 0.9 * fade; halo.material.opacity = 0.35 * fade; });
}
// E 面具爆開：白臉譜碎成八片往外飛、邊轉邊落；中間噴出紅、白、黑三色的彩煙
function yqMaskShatter(x, z) {
  if (FX.length > 225) { fxBurst(x, 1, z, 0xffffff, 12, 6, 0.2, 0.5); return; } const tex = yqMaskCut('white');
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + Math.random() * 0.4, sp = 4 + Math.random() * 3, vy = 3 + Math.random() * 3, rx = Math.random() * 10 - 5, ry = Math.random() * 10 - 5;
    const sh = new THREE.Mesh(new THREE.CircleGeometry(0.22, 3), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, depthWrite: false })); sh.geometry.userData.fx = true; sh.material.userData.fx = true;
    addFx(sh, 0.7, (f, k) => { const t = f.t; sh.position.set(x + Math.sin(a) * sp * t, Math.max(0.1, 0.9 + vy * t - 9 * t * t), z + Math.cos(a) * sp * t); sh.rotation.set(rx * t, ry * t, 0); sh.material.opacity = k < 0.7 ? 1 : (1 - k) / 0.3; }); }
  for (const [col, n] of [[0xffffff, 10], [0xe8203a, 7], [0x302838, 5]]) fxBurst(x, 0.9, z, col, n, 5, 0.32, 0.6);
  const flash = new THREE.Sprite(glowMat(0xffffff, 0.9)); addFx(flash, 0.25, (f, k) => { flash.position.set(x, 0.9, z); flash.scale.setScalar(1 + k * 3); flash.material.opacity = 0.9 * (1 - k); });
}
function yqMaskBoom(m) {
  const i = YQ_MASKS.indexOf(m); if (i >= 0) YQ_MASKS.splice(i, 1); scene.remove(m.g); disposeObj(m.g);
  sfx('q_boom'); yqMaskShatter(m.x, m.z); fxRing(m.x, m.z, YQ.eR, 0xf4f0ff, 0.45); G.shake = Math.max(G.shake, 0.3);
  for (const e of enemiesInRadius(m.x, m.z, YQ.eR)) { damage(m.hp, e, YQ.e(m.L) + getDmg(RAW(m.h)) * 0.7, false); fear(e, YQ.eFear(m.L)); e.yqLure = null; }
}
function yqMaskTick(dt) {
  for (const m of YQ_MASKS.slice()) { m.t += dt; m.face.rotation.y += dt * 4; m.face.position.y = 0.9 + Math.sin(m.t * 6) * 0.08;
    if (m.lure) { const w = (m.t * 1.6) % 1; m.lure.scale.setScalar(YQ.eLure * (1 - w) + 0.6); m.lure.material.opacity = 0.3 * Math.sin(Math.PI * w); m.edge.material.opacity = 0.2 * (0.6 + 0.4 * Math.sin(m.t * 8)); }
    if (m.chase && m.t > 0.25) { const t = nearestEnemy(m.x, m.z, YQ.eAwSeek); if (t) { const dx = t.x - m.x, dz = t.z - m.z, l = Math.hypot(dx, dz) || 1, s = Math.min(l, YQ.eAwSpd * dt); m.x += dx / l * s; m.z += dz / l * s; m.g.position.set(m.x, 0, m.z); if (l < 1.2 + t.radius) { yqMaskBoom(m); continue; } } }
    let n = 0; for (const e of enemiesInRadius(m.x, m.z, YQ.eLure)) { if (!e.boss) e.yqLure = { x: m.x, z: m.z, t: G.t + 0.2 }; if (dist2(e.x, e.z, m.x, m.z) < 2.2 * 2.2) n++; }
    if (m.t >= YQ.eLureT + (m.chase ? 0.8 : 0) || n >= 3) yqMaskBoom(m); }
}
// 被面具吸引的敵人：不管原本要打誰，先往面具走
const _creepUpdate19 = creepUpdate;
creepUpdate = function (u, dt) { const q = u.yqLure; if (q && G.t < q.t && !(u.stunT > 0) && !(u.fearT > 0)) { u.target = null; moveTo(u, q.x, q.z, dt, 0.8); return; } if (q && G.t >= q.t) u.yqLure = null; return _creepUpdate19(u, dt); };

// 臉譜形狀的貼圖（把方形的臉色貼圖裁成上寬下尖的臉形，外加一圈描邊）：給飛出去的臉譜、頭頂的大金臉用
const _yqCut = {};
function yqMaskCut(k) { if (_yqCut[k]) return _yqCut[k]; const src = yqFaceTex(k).image;
  _yqCut[k] = canvasTex(256, 256, (c, w) => { const shape = () => { c.beginPath(); c.moveTo(28, 52); c.quadraticCurveTo(128, 6, 228, 52); c.quadraticCurveTo(240, 170, 128, 246); c.quadraticCurveTo(16, 170, 28, 52); c.closePath(); };
    c.save(); shape(); c.clip(); c.drawImage(src, 0, 0, w, w); c.restore(); shape(); c.lineWidth = 9; c.strokeStyle = k === 'gold' ? '#fff3c0' : '#2a1a10'; c.stroke(); }); yqMaskUpgrade(k); return _yqCut[k]; }
// R 變臉的特效：每換一張臉，上一張臉譜從頭上「彈」出去、邊轉邊飛走淡掉，頭邊噴一團那個顏色的彩煙，地上一圈細的同色圈（驚嚇範圍）
function yqSwapFx(h, k, prev, i) { if (FX.length > 225) return; const col = YQ_FACE_HEX[k], y = (h.height || 2.4) + 0.3, a = h.face + (i % 2 ? 1 : -1) * (1.2 + Math.random() * 0.6), sp = 3 + Math.random() * 1.5;
  const old = new THREE.Sprite(new THREE.SpriteMaterial({ map: yqMaskCut(prev), transparent: true, depthWrite: false })); old.material.userData.fx = true; const x0 = h.x, z0 = h.z, r0 = Math.random() * 6;
  addFx(old, 0.6, (f, q) => { const t = f.t; old.position.set(x0 + Math.sin(a) * sp * t, y + 2.6 * t - 3 * t * t, z0 + Math.cos(a) * sp * t); old.scale.setScalar(0.75 * (1 - q * 0.4)); old.material.rotation = r0 + t * 9; old.material.opacity = q < 0.6 ? 1 : (1 - q) / 0.4; });
  fxBurst(h.x, y - 0.2, h.z, col, 7, 3, 0.26, 0.4);
  const r = new THREE.Mesh(YQ_THIN_RING, fxMat(col, 0.55)); r.rotation.x = -Math.PI / 2; addFx(r, 0.4, (f, q) => { r.position.set(h.x, 0.12, h.z); r.scale.setScalar(YQ.rR * (0.6 + 0.4 * q)); r.material.opacity = 0.55 * (1 - q); });
}
// R 最後定格金臉：頭頂上方浮出一張巨大的金色臉譜（像戲台上的大幕），金色衝擊波盪到大驚嚇的範圍，金箔從空中灑下
function yqGoldFx(h) { const x = h.x, z = h.z;
  const big = new THREE.Sprite(new THREE.SpriteMaterial({ map: yqMaskCut('gold'), transparent: true, depthWrite: false })); big.material.userData.fx = true;
  addFx(big, 1.2, (f, q) => { const t = f.t, s = t < 0.15 ? t / 0.15 : 1; big.position.set(x, 5.2 + t * 0.4, z); big.scale.setScalar(4.2 * (0.6 + 0.4 * s) * (1 + 0.05 * Math.sin(t * 20) * Math.exp(-t * 5))); big.material.opacity = 0.85 * s * (t < 0.85 ? 1 : (1.2 - t) / 0.35); });
  const gl = new THREE.Sprite(glowMat(0xffd24a, 0.6)); addFx(gl, 0.9, (f, q) => { gl.position.set(x, 5.2, z); gl.scale.setScalar(7 * (0.5 + q * 0.5)); gl.material.opacity = 0.6 * (1 - q); });
  for (const [d, R, col] of [[0, YQ.rEndR, 0xffd24a], [0.1, YQ.rEndR * 0.7, 0xfff0c0], [0.2, YQ.rEndR * 1.05, 0xe8203a]]) rgLater(d, () => { const r = new THREE.Mesh(RING_GEO, fxMat(col, 0.8)); r.rotation.x = -Math.PI / 2;
    addFx(r, 0.6, (f, q) => { const e = 1 - (1 - q) * (1 - q); r.position.set(x, 0.14, z); r.scale.setScalar(1 + (R - 1) * e); r.material.opacity = 0.8 * (1 - q); }); });
  for (let i = 0; i < 26 && FX.length < 230; i++) { const px = x + (Math.random() - 0.5) * 9, pz = z + (Math.random() - 0.5) * 9, h0 = 5 + Math.random() * 3, ph = Math.random() * 6.283, d = 0.9 + Math.random() * 0.6;   // 金箔
    const leaf = new THREE.Mesh(PLANE_GEO, fxMat(i % 4 ? 0xffd24a : 0xe8203a, 1)); leaf.scale.setScalar(0.09);
    addFx(leaf, d, (f, q) => { leaf.position.set(px + Math.sin(ph + q * 6) * 0.4, h0 * (1 - q) + 0.2, pz + Math.cos(ph + q * 5) * 0.4); leaf.rotation.set(q * 9 + ph, q * 7, 0); leaf.material.opacity = q < 0.8 ? 1 : (1 - q) / 0.2; }); }
}
// 覺醒「滿台彩」的結尾：叫好幾層，就有幾桿金色槍影從天上直直插下來，各挑一隻範圍內的敵人（可以重複），插地時炸一朵槍花
function yqSpearRain(h, hp, L, n) { if (n <= 0) return; if (h.isPlayer && FTS.length < 60) ft(h.x, h.height + 1.6, h.z, TR`滿台彩 ×${n}`, '#ffd24a', 20);
  const foes = enemiesInRadius(h.x, h.z, YQ.rEndR + 3); if (!foes.length) return;
  for (let i = 0; i < n; i++) rgLater(0.12 + i * 0.05, () => { const e = foes[i % foes.length]; if (!e.alive) return; const x = e.x + (Math.random() - 0.5) * 0.6, z = e.z + (Math.random() - 0.5) * 0.6;
    if (FX.length < 225) { const g = new THREE.Group(), shaft = new THREE.Mesh(GEO.cyl8, fxMat(0xffe8a0, 0.85)), head = new THREE.Mesh(GEO.octa, fxMat(0xffd24a, 1)); shaft.scale.set(0.05, 2.6, 0.05); shaft.position.y = 1.5; head.scale.set(0.13, 0.42, 0.06); g.add(shaft, head);
      addFx(g, 0.22, (f, k) => { g.position.set(x, 9 * (1 - k * k), z); g.children.forEach(o => o.material.opacity = 1); }, () => { fxRing(x, z, 1.2, 0xffd24a, 0.25); if (FX.length < 215) fxBurst(x, 0.4, z, 0xe8203a, 4, 3, 0.1, 0.3); }); }
    rgLater(0.22, () => { if (e.alive) damage(hp, e, YQ.rTick(L) + getDmg(h) * YQ.rAwSpear, false); }); });
}
// R 變臉：一路換臉一路嚇，最後定格金臉
const YQ_FACE_CYCLE = ['red', 'black', 'white', 'blue', 'green'];
function yqMask(hp, L) {
  const h = RAW(hp), mine = G.heroes.includes(h), n = Math.round(YQ.rDur(L) / YQ.rGap), aw = rgAw(h, 'yq_mask'); h.yqLock = G.t + YQ.rDur(L) + 0.4; sfx('q_mask'); if (aw) h.yqAwR = G.t + YQ.rDur(L) + 0.3;
  for (let i = 0; i < n; i++) rgLater(i * YQ.rGap, () => { if (!h.alive) return; const k = YQ_FACE_CYCLE[i % YQ_FACE_CYCLE.length]; if (mine) yqSetFace(h, k); sfx('q_swap');
    yqSwapFx(h, k, YQ_FACE_CYCLE[(i + YQ_FACE_CYCLE.length - 1) % YQ_FACE_CYCLE.length], i);
    for (const e of enemiesInRadius(h.x, h.z, YQ.rR)) { if (aw && !fearOn(e)) { h.yqN = (h.yqN || 0) + 1; h.yqLast = G.t; } fear(e, YQ.rT); if (k === 'red') damage(hp, e, YQ.rTick(L) + getDmg(h) * 0.3, false); }
    if (k === 'black') addBuff(h, { id: 'yqblack', dur: YQ.rGap + 0.1, taken: 0.6 }); else if (k === 'white') addBuff(h, { id: 'yqwhite', dur: YQ.rGap * 2, ms: 0.3 });
    else if (k === 'blue') h.mp = Math.min(h.maxMp, h.mp + h.maxMp * 0.03); else if (k === 'green') healUnit(h, h.maxHp * 0.03, true); });
  rgLater(n * YQ.rGap, () => { if (!h.alive) return; if (mine) yqSetFace(h, 'gold'); sfx('q_gold'); if (h.char) h.char.play('Cheer', true, 1.2, 0.06);
    yqGoldFx(h); G.shake = Math.max(G.shake, 0.6);
    for (const e of enemiesInRadius(h.x, h.z, YQ.rEndR)) { damage(hp, e, YQ.rEnd(L) + getDmg(h) * 1.2, false); fear(e, YQ.rEndT(L)); addBuff(e, { id: 'yqshred', dur: YQ.rEndT(L), armor: -Math.max(2, Math.abs(e.armor) * YQ.rShred) }); }
    if (aw) yqSpearRain(h, hp, L, Math.min(YQ.rAwMax, h.yqN || 0)); });
}

// ---------- 普攻：刺、掃、挑三段 ----------
// 普攻命中：紅纓甩出的一小朵「槍花」（直立的紅圈）＋幾點紅、金色的碎光；第三段挑是往上的金色弧
function yqHitFx(t, ang, n) { const y = (t.height || 2) * 0.55, col = n === 3 ? 0xffd24a : 0xe8203a;
  const fl = new THREE.Mesh(GEO.torus, fxMat(col, 1)); fl.rotation.y = ang; if (n === 3) fl.rotation.x = Math.PI / 2;
  addFx(fl, 0.24, (f, k) => { fl.position.set(t.x, y + (n === 3 ? k * 0.8 : 0), t.z); fl.scale.setScalar(0.3 + k * 0.7); fl.rotation.z += 0.35; fl.material.opacity = 1 - k; });
  fxBurst(t.x, y, t.z, col, 4, 4, 0.11, 0.28); }
const _attackHit19 = attackHit;
attackHit = function (u, t) {
  if (!isYanqiu(u) || !t) return _attackHit19(u, t);
  u.yqHit = ((u.yqHit || 0) % 3) + 1; const ang = Math.atan2(t.x - u.x, t.z - u.z), a = { nx: Math.sin(ang), nz: Math.cos(ang) }, reach = u.atkRange + u.radius;
  _attackHit19(u, t); if (t.onScreen !== false && FX.length < 200) yqHitFx(t, ang, u.yqHit);
  if (u.yqHit === 1) {   // 刺：槍尖穿過目標，後面一點的敵人也挨到
    const d0 = Math.hypot(t.x - u.x, t.z - u.z); yqSpearGhost(u.x, u.z, ang, d0 + YQ.stabLen, false, 0, 1.15, true); for (const e of enemiesInRadius(t.x + a.nx * YQ.stabLen / 2, t.z + a.nz * YQ.stabLen / 2, YQ.stabLen)) if (e !== t) { const dx = e.x - u.x, dz = e.z - u.z, al = dx * a.nx + dz * a.nz; if (al > d0 && al < d0 + YQ.stabLen + e.radius && Math.abs(dx * a.nz - dz * a.nx) < 0.9 + e.radius) damage(u, e, getDmg(u) * MELEE.dmg * 0.7, false); }   // 刺：一桿小槍影（不是光束）
  } else if (u.yqHit === 2) {   // 掃：半圈
    fxSlash(u.x, u.z, ang, 0xffd8a0, reach * 0.9); const cosH = Math.cos(YQ.sweepDeg / 2 * Math.PI / 180);
    for (const e of coneEnemies(u, a, reach + 0.6, cosH)) if (e !== t && dist2(e.x, e.z, t.x, t.z) > MELEE.cleaveR * MELEE.cleaveR) damage(u, e, getDmg(u) * MELEE.dmg * YQ.sweepMul, false);
  } else {   // 挑：把目標挑起來（短暫暈眩），槍在手上轉一圈收勢
    if (!t.boss) { stun(t, YQ.liftT); t.yqLift = { t: 0, dur: 0.4 }; } u.yqTwirl = 0.45; fxBurst(t.x, 1.4, t.z, 0xffd8a0, 5, 4, 0.12, 0.35);
    if (u.flags && u.flags.yanqiu) for (const e of enemiesInRadius(t.x, t.z, 3)) fear(e, 1.2);   // 專屬武器：挑起來落地時嚇周圍
  }
};

// ---------- 每一格：翻筋斗的位移、無敵結束、面具、轉槍 ----------
function yqTick(h, dt) {
  if (h.yqFlip) { const f = h.yqFlip; f.t += dt; const k = Math.min(1, f.t / f.dur); h.x = f.sx + (f.ex - f.sx) * k; h.z = f.sz + (f.ez - f.sz) * k; h.moving = false; if (k >= 1) { h.yqFlip = null; h.order = null; h.anchor = { x: h.x, z: h.z }; } }
  if (h.yqInv && G.t >= h.yqInv) { h.yqInv = 0; h.invuln = h.buffs.some(b => b.id === 'divine' || b.id === 'phoenix' || b.id === 'duqu_r'); }
  if (h.yqPop > 0) h.yqPop -= dt; if (h.yqTwirl > 0) h.yqTwirl -= dt;
  if (h.yqN && G.t - (h.yqLast || -99) > YQ.clapT) h.yqN = 0;
}
const _sync19 = syncMeshes;
syncMeshes = function (dt) { _sync19(dt);
  for (const h of G.heroes) { if (!isYanqiu(h) || !h.mesh) continue; const c = h.char;
    if (h.yqFlip) { const k = Math.min(1, h.yqFlip.t / h.yqFlip.dur), th = Math.PI * 4 * k; h.mesh.rotation.order = 'YXZ'; h.mesh.rotation.x = th; h.mesh.position.y = Math.sin(Math.PI * k) * 1.8 + 0.9 * (1 - Math.cos(th)); }   // 往前翻（前滾翻）：人往前走，頭往前下方轉
    else if (h.mesh.rotation.x) { h.mesh.rotation.x = 0; h.mesh.position.y = 0; }
    if (c && c.yqMask) { const s = 1 + Math.max(0, h.yqPop || 0) * 1.6; c.yqMask.scale.setScalar(s); }
    if (c) { const mv = h.yqFlip ? 1 : h.moving ? 0.7 : 0; h.yqMv = (h.yqMv || 0) + (mv - (h.yqMv || 0)) * Math.min(1, dt * 3); yqCloth(c, G.t, h.yqMv); }
    if (c && c.yqSpear) c.yqSpear.rotation.y = h.yqTwirl > 0 ? (0.45 - h.yqTwirl) / 0.45 * Math.PI * 2 : 0; }
  for (const u of units) if (u.yqLift && u.mesh && u.alive) { const q = u.yqLift; q.t += dt; const k = q.t / q.dur; if (k >= 1) { u.yqLift = null; continue; } u.mesh.position.y = Math.sin(Math.PI * k) * 1.2; }
};
const _update19 = update;
update = function (dt) { _update19(dt); for (const h of G.heroes) if (isYanqiu(h) && h.alive) yqTick(h, dt); if (YQ_MASKS.length) yqMaskTick(dt); };
const _resetWorld19 = resetWorld;
resetWorld = function () { for (const m of YQ_MASKS.slice()) { scene.remove(m.g); disposeObj(m.g); } YQ_MASKS.length = 0; return _resetWorld19.apply(this, arguments); };
const _kill19 = kill;
kill = function (u, src) { if (isYanqiu(u)) { u.yqFlip = null; u.yqInv = 0; u.yqN = 0; } return _kill19(u, src); };

// 技能鍵上的小字：Q 顯示現在有幾層叫好
addEventListener('DOMContentLoaded', () => {   // cmdDefs 在 ui.js 裡，比這支晚載入：等全部載完再包
  const _cmdDefs19 = cmdDefs;
  cmdDefs = function () { const a = _cmdDefs19.apply(this, arguments), h = G.player; if (!isYanqiu(h) || G.mode === 'build' || (G.sel && G.sel.kind === 'tower' && G.sel.alive)) return a;
    if (a[0]) a[0].badge = TR('好') + yqClap(h); return a; }; });

// ---------- 頭頂的「叫好」小星星：有幾層亮幾顆，疊滿時一起閃 ----------
const YQ_PIP_TEX = canvasTex(64, 64, (c) => { c.translate(32, 32); c.fillStyle = '#ffd24a'; c.strokeStyle = '#7a3a00'; c.lineWidth = 3; c.beginPath();
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832 - Math.PI / 2, r = i % 2 ? 11 : 26; i ? c.lineTo(Math.cos(a) * r, Math.sin(a) * r) : c.moveTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); c.stroke(); });
const _syncPip19 = syncMeshes;
syncMeshes = function (dt) { _syncPip19(dt);
  for (const h of G.heroes) { if (!isYanqiu(h)) continue; const n = h.alive ? yqClap(h) : 0, cap = yqCap(h);
    if (!h.yqPips) { if (!n) continue; h.yqPips = []; }
    while (h.yqPips.length < Math.min(cap, 12)) { const m = new THREE.SpriteMaterial({ map: YQ_PIP_TEX, transparent: true, depthTest: false }), s = new THREE.Sprite(m); s.renderOrder = 21; s.scale.setScalar(0.32); scene.add(s); h.yqPips.push(s); }
    const show = Math.min(n, h.yqPips.length), full = n >= cap, w = 0.46;
    h.yqPips.forEach((s, i) => { s.visible = i < show && h.mesh && h.mesh.visible; if (!s.visible) return; const x = (i - (show - 1) / 2) * w;
      s.position.set(h.x + Math.cos(CAM.yaw || 0) * x, (h.height || 2.4) + 0.75, h.z - Math.sin(CAM.yaw || 0) * x); s.scale.setScalar(full ? 0.48 + 0.08 * Math.sin(G.t * 10 + i) : 0.42); s.material.opacity = full ? 0.75 + 0.25 * Math.sin(G.t * 10 + i) : 1; }); } };
const _resetPip19 = resetWorld;
resetWorld = function () { for (const h of G.heroes) if (h.yqPips) { for (const s of h.yqPips) scene.remove(s); h.yqPips = null; } return _resetPip19.apply(this, arguments); };

// ---------- 專屬武器：梨園花槍 ----------
sig('yanqiu', { recipe: 680, name: TR('梨園花槍'), icon: '🔱', comps: ['warhammer'], stats: { dmg: 46, str: 40, hp: 400 }, flags: { yanqiu: 1 },
  note: TR('【普攻】第三段「挑」把敵人挑起來時，周圍 3 範圍的敵人驚嚇 1.2 秒。<br>【滿堂彩】叫好上限 5 層 → 8 層。') });
Object.assign(SIG_FLAG_SK, { yanqiu: ['yq_mask', () => TR('叫好上限 8 層；普攻第三段的挑會嚇到周圍')] });

// ---------- 會動的配件：翎子（一節一節的鏈）、靠旗（可以變形的三角布）----------
function yqPlume(head, side) {
  const mat = M(0x3a2414, 0, { roughness: 0.65 }), tipM = M(0xe8d8b0, 0x101008, { roughness: 0.6 }), N = 11, L = 0.17, joints = [], base = [];
  let par = new THREE.Group(); par.position.set(side * 0.24, 1.0, -0.06); head.add(par);
  for (let i = 0; i < N; i++) { const j = new THREE.Group(); if (i) j.position.y = L; par.add(j); const r = 0.034 * (1 - i / N * 0.7);
    j.add(mk(GEO.cyl8, i > N - 3 ? tipM : mat, 0, L / 2, 0, r, L * 1.05, r)); const b0 = { x: i ? -0.13 : -0.35, z: (i ? 0.035 : 0.3) * -side }; j.rotation.set(b0.x, 0, b0.z); joints.push(j); base.push(b0); par = j; }
  return { joints, base, side };
}
let _yqFlagTex = null;
function yqFlagTex() { return _yqFlagTex || (_yqFlagTex = canvasTex(128, 128, (c, w) => { c.fillStyle = '#7a0a12'; c.fillRect(0, 0, w, w);
  c.strokeStyle = '#c8961e'; c.lineWidth = 10; c.strokeRect(4, 4, w - 8, w - 8); c.lineWidth = 3; c.strokeRect(16, 16, w - 32, w - 32);
  c.fillStyle = '#c8961e'; c.beginPath(); c.arc(42, 40, 18, 0, 7); c.fill(); c.fillStyle = '#7a0a12'; c.beginPath(); c.arc(42, 40, 11, 0, 7); c.fill();
  c.strokeStyle = '#e8e2d4'; c.lineWidth = 4; for (let k = 0; k < 4; k++) { c.beginPath(); for (let x = 0; x <= w; x += 8) c.lineTo(x, 84 + k * 9 + Math.sin(x / 8) * 3); c.stroke(); } })); }
function yqFlag(side, W, H) {
  const NU = 8, NV = 6, pos = [], uv = [], idx = [], rest = [];
  for (let iu = 0; iu <= NU; iu++) for (let iv = 0; iv <= NV; iv++) { const u = iu / NU, v = iv / NV, x = side * v * W * (1 - u), y = -u * H; pos.push(x, y, 0); rest.push(x, y, u, v); uv.push(v * (1 - u), 1 - u); }
  for (let iu = 0; iu < NU; iu++) for (let iv = 0; iv < NV; iv++) { const a = iu * (NV + 1) + iv, b = a + 1, c = a + NV + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: yqFlagTex(), side: THREE.DoubleSide, roughness: 0.7 })); m.castShadow = true;
  return { mesh: m, geo: g, rest };
}
// 每一格：旗面一波一波地飄（跑動時飄得大、往後拖），翎子跟著晃
// 長髯（京劇的「黑三髯」）：從嘴邊垂下三綹黑鬚——中間一綹最長、垂到胸口，兩邊兩綹短一點、微微往外開；走動時往後飄、站著輕輕晃
function yqBeard(head, c) { const hair = M(0x0c0a0a, 0, { roughness: 0.85 }), hair2 = M(0x221a1c, 0, { roughness: 0.8 }), wire = M(0x1a1416, 0, { roughness: 0.6 });
  head.add(mk(GEO.box, wire, 0, 0.2, 0.5, 0.34, 0.025, 0.025));   // 掛鬚的細鐵絲（髯口）
  for (const [x, L, W, rz, n] of [[0, 1.0, 0.2, 0, 12], [-0.16, 0.7, 0.13, 0.1, 8], [0.16, 0.7, 0.13, -0.1, 8]]) {
    const g = new THREE.Group(); g.position.set(x, 0.2, 0.5); g.rotation.set(-0.16, 0, rz); head.add(g);
    // 底下一片上寬下尖的鬚身（看起來是一整綹），上面再疊一根根的鬚絲做出髮流
    const body = new THREE.Mesh(new THREE.CylinderGeometry(W / 2, 0.012, L, 8, 1), hair); body.scale.z = 0.35; body.position.y = -L / 2; body.castShadow = true; g.add(body);
    for (let i = 0; i < n; i++) { const o = i / (n - 1) - 0.5, len = L * (0.86 + 0.14 * Math.cos(o * 3)), st = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.004, len, 4), i % 3 ? hair : hair2);
      st.position.set(o * W * 0.9, -len / 2, 0.03 + (i % 2) * 0.01); st.rotation.z = -o * 0.1; g.add(st); }
    if (c) (c.yqBeard = c.yqBeard || []).push({ g, rx: -0.16, rz, ph: x * 9 }); } }
function yqCloth(c, t, mv) {
  // 布面飄動的相位一格一格累加：頻率會跟著走路／停下改變，若直接用「總時間×頻率」，頻率一變相位就暴衝，旗子會狂抖（玩越久抖越兇）
  const dt = Math.max(0, Math.min(0.1, t - (c.yqLt === undefined ? t : c.yqLt))); c.yqLt = t; c.yqPh = (c.yqPh || 0) + dt * (3.2 + 2 * mv);
  if (c.yqCloth) for (const f of c.yqCloth) { const P = f.geo.attributes.position.array, R = f.rest;
    for (let i = 0, j = 0; i < R.length; i += 4, j += 3) { const u = R[i + 2], v = R[i + 3], w = v * (0.35 + 0.65 * (1 - u));
      P[j + 2] = w * (0.07 + 0.09 * mv) * Math.sin(c.yqPh - v * 3.2 - u * 1.6 + f.ph) - w * 0.32 * mv; P[j + 1] = R[i + 1] + w * 0.03 * Math.sin(t * 2.7 + v * 2 + f.ph); }
    f.geo.attributes.position.needsUpdate = true; f.geo.computeVertexNormals(); }
  if (c.yqBeard) for (const q of c.yqBeard) { q.g.rotation.x = q.rx + 0.22 * mv + 0.04 * Math.sin(t * 2.1 + q.ph); q.g.rotation.z = q.rz + 0.05 * Math.sin(t * 1.7 + q.ph); }   // 鬚：跑起來往後飄、站著輕晃
  if (c.yqPlumes) for (const p of c.yqPlumes) p.joints.forEach((j, i) => { const k = i / p.joints.length, b = p.base[i];
    j.rotation.x = b.x - (i ? 0.05 * mv : 0.15 * mv) + (0.05 + 0.05 * mv) * k * Math.sin(t * 2.4 - i * 0.55);
    j.rotation.z = b.z + 0.06 * k * Math.sin(t * 1.7 - i * 0.5 + p.side); });
}

// ---------- 外型：京劇武生——大紅靠甲、背後四面靠旗、頭盔上兩根翎子、臉上的臉譜；手上一桿紅纓花槍 ----------
Object.assign(HERO_LOOK, { yanqiu: { base: 'Rogue', skin: 'yanqiu', recolor: { hue: -115, sat: 1.3, lit: 0.75 }, show: [],
  anims: { idle: '2H_Melee_Idle', atk: ['1H_Melee_Attack_Stab', '2H_Melee_Attack_Slice', '2H_Melee_Attack_Chop'], cast: 'Taunt' }, atkSpeed: 1.6 } });
Object.assign(HERO_PARTS, {
  yanqiu(b, c) { const red = M(0x8a0a12, 0x180204, { roughness: 0.55 }), redD = M(0x4a0408, 0, { roughness: 0.6 }), gold = M(0xc8961e, 0x302000, { metalness: 0.75, roughness: 0.25 }), white = M(0xe8e2d4, 0x101010, { roughness: 0.6 }),
      blk = M(0x141016, 0, { roughness: 0.6 }), wood = M(0x5a2a10, 0, { roughness: 0.6 }), steel = M(0xd8dce4, 0x202428, { metalness: 0.85, roughness: 0.2 }), tassel = M(0xd01020, 0x300004, { roughness: 0.7 }), flagM = M(0xa8101a, 0x200206, { roughness: 0.6 });
    red.side = redD.side = flagM.side = THREE.DoubleSide;
    // ----- 臉譜：貼在臉前面的一片弧面，換臉就換貼圖 -----
    if (b.head) { const mask = new THREE.Mesh(new THREE.SphereGeometry(0.53, 24, 16, Math.PI / 2 - 1.0, 2.0, 0.72, 1.6), new THREE.MeshStandardMaterial({ map: yqFaceTex('red'), roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -2 }));
      mask.position.set(0, 0.44, 0.03); b.head.add(mask); if (c) c.yqMask = mask;
      // 頭盔（武生的盔頭）：金邊的帽圈、頂上一顆紅絨球、兩邊垂下的耳毛；兩根長長的翎子往後彎
      { const bk = new THREE.Mesh(new THREE.SphereGeometry(0.575, 28, 18, Math.PI / 2 + 1.0, Math.PI * 2 - 2.0, 0, 2.35), red); bk.position.set(0, 0.44, 0.0); b.head.add(bk);   // 盔頭的後半：除了臉譜那一片，整個頭（含後腦和兩側）都包進紅色的盔頭
        const rim = mk(GEO.torus, gold, 0, 0.44 + 0.575 * Math.cos(2.35), 0, 0.575 * Math.sin(2.35), 0.575 * Math.sin(2.35), 0.5); rim.rotation.x = Math.PI / 2; b.head.add(rim); }
      const band = mk(GEO.torus, gold, 0, 0.84, -0.02, 0.5, 0.5, 0.7); band.rotation.x = Math.PI / 2; b.head.add(band, mk(GEO.sph, red, 0, 0.98, -0.04, 0.42, 0.2, 0.42), mk(GEO.sphLow, tassel, 0, 1.2, -0.04, 0.12, 0.12, 0.12));
      for (const s of [-1, 1]) { b.head.add(mk(GEO.sphLow, white, s * 0.5, 0.45, 0.02, 0.07, 0.14, 0.07), mk(GEO.sphLow, tassel, s * 0.38, 0.92, 0.32, 0.07, 0.07, 0.07));
        if (c) (c.yqPlumes = c.yqPlumes || []).push(yqPlume(b.head, s)); }   // 翎子：一節一節的，會晃
      yqBeard(b.head, c); }
    // ----- 上身：大紅靠甲、金色護心鏡、肩上的虎頭肩甲、白色護領 -----
    if (b.chest) { b.chest.add(mk(GEO.sph, red, 0, 0.18, 0.02, 0.44, 0.4, 0.38), mk(GEO.sph, redD, 0, 0.0, 0.0, 0.46, 0.18, 0.4)); const tr = mk(GEO.torus, gold, 0, -0.06, 0.0, 0.46, 0.4, 0.5); tr.rotation.x = Math.PI / 2; b.chest.add(tr);
      b.chest.add(mk(GEO.cyl, gold, 0, 0.2, 0.36, 0.13, 0.03, 0.13)); const mir = b.chest.children[b.chest.children.length - 1]; mir.rotation.x = Math.PI / 2;
      const col = mk(GEO.torus, white, 0, 0.47, 0, 0.3, 0.3, 0.8); col.rotation.x = Math.PI / 2; b.chest.add(col);
      // 背後四面靠旗（照戲曲的樣子）：四根旗桿從背後直直往上、微微往外斜；三角旗掛在旗桿上段，直角在桿頂、往外展開，面向前方；旗面是會飄的布
      for (let i = 0; i < 4; i++) { const s = i < 2 ? -1 : 1, k = i % 2, p = new THREE.Group(); p.position.set(s * (0.1 + k * 0.06), 0.25, -0.36 - k * 0.04); p.rotation.set(-0.12, 0, -s * (0.12 + k * 0.3));
        p.add(mk(GEO.cyl8, gold, 0, 1.0, 0, 0.024, 2.0, 0.024), mk(GEO.cone6, gold, 0, 2.06, 0, 0.045, 0.14, 0.045), mk(GEO.sphLow, tassel, 0, 1.9, 0, 0.055, 0.09, 0.055));
        const fl = yqFlag(s, 0.82, 1.2); fl.mesh.position.set(0, 1.95, 0.02); p.add(fl.mesh); if (c) (c.yqCloth = c.yqCloth || []).push(Object.assign(fl, { ph: i * 1.3 })); b.chest.add(p); } }
    for (const s of ['l', 'r']) { const arm = b['upperarm' + s], fa = b['lowerarm' + s]; if (arm) arm.add(mk(GEO.sph, gold, 0, 0.04, 0, 0.28, 0.12, 0.28), mk(GEO.sph, red, 0, 0.1, 0, 0.22, 0.1, 0.22), mk(GEO.cyl8, red, 0, 0.18, 0, 0.15, 0.3, 0.15));
      if (fa) { fa.add(mk(GEO.cyl8, red, 0, 0.12, 0, 0.14, 0.26, 0.14)); const cuff = mk(GEO.torus, gold, 0, 0.24, 0, 0.14, 0.14, 0.6); cuff.rotation.x = Math.PI / 2; fa.add(cuff); } }
    // ----- 下身：靠甲的甲裙（前後兩片繡金的長片）＋腰帶 -----
    const hips = b.hips || b.spine; if (hips) { if (typeof rsWaist === 'function') rsWaist(hips, redD, gold, null, 1.05);
      const flare = new THREE.CylinderGeometry(0.62, 1, 1, 20, 1, true); hips.add(mk(flare, redD, 0, -0.1, 0, 0.52, 0.26, 0.5), mk(flare, red, 0, -0.06, 0, 0.48, 0.18, 0.46));   // 靠甲的下襬
      for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; hips.add(mk(GEO.sphLow, gold, Math.sin(a) * 0.52, -0.23, Math.cos(a) * 0.5, 0.03, 0.03, 0.03)); }
      hips.add(mk(GEO.box, red, 0, -0.26, 0.5, 0.24, 0.3, 0.03), mk(GEO.box, gold, 0, -0.41, 0.51, 0.26, 0.03, 0.04)); }   // 正面一片繡金的護襠
    // ----- 花槍：右手握在槍桿下三分之一，槍頭在上，槍頭下一圈紅纓 -----
    if (b.handslotr) { const sp = new THREE.Group(); sp.add(mk(GEO.cyl8, wood, 0, 0.5, 0, 0.035, 2.5, 0.035), mk(GEO.cone6, steel, 0, 1.92, 0, 0.07, 0.34, 0.03), mk(GEO.cyl8, gold, 0, 1.73, 0, 0.05, 0.06, 0.05));
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; sp.add(mk(GEO.sphLow, tassel, Math.sin(a) * 0.07, 1.62, Math.cos(a) * 0.07, 0.06, 0.12, 0.06)); }
      sp.add(mk(GEO.cyl8, gold, 0, -0.74, 0, 0.045, 0.06, 0.045)); b.handslotr.add(sp); if (c) c.yqSpear = sp; } },
});

// ---------- 音效（合成的）----------
const _sfx19 = sfx;
sfx = function (k) {
  if (k[0] !== 'q' || k[1] !== '_') return _sfx19(k);
  if (!AC || G.speed > 2 || !sndHere()) return;
  const now = performance.now(); if (now - (sfxLast[k] || 0) < (k === 'q_thrust' ? 70 : 90)) return; sfxLast[k] = now;
  switch (k) {
    case 'q_thrust': sNoise(0.07, 0.04, 2200, 3600, 'bandpass', 1.0); break;   // 槍尖破空
    case 'q_thrust2': sNoise(0.16, 0.06, 1600, 4200, 'bandpass', 1.1); sTone('triangle', 900, 300, 0.12, 0.04); break;
    case 'q_gong': sTone('sine', 196, 180, 1.4, 0.12); sTone('sine', 392, 370, 1.0, 0.06); sTone('triangle', 587, 560, 0.7, 0.04); sNoise(0.3, 0.05, 900, 2400, 'bandpass', 0.6); break;   // 鑼：噹——
    case 'q_flip': sNoise(0.25, 0.04, 1200, 3800, 'bandpass', 0.7); sNoise(0.25, 0.04, 1200, 3800, 'bandpass', 0.7, 0.3); break;
    case 'q_boom': sTone('sine', 150, 70, 0.4, 0.1); sNoise(0.35, 0.08, 500, 2200, 'lowpass', 0.8); break;
    case 'q_swap': sTone('sine', 760, 1020, 0.32, 0.07); sTone('sine', 1530, 2040, 0.2, 0.025); sNoise(0.05, 0.035, 2600, 2400, 'bandpass', 5); break;   // 甩頭換臉：小鑼「台」（音往上揚）＋一下板鼓
    case 'q_mask': { let t = 0; for (let i = 0; i < 12; i++) { sNoise(0.035, 0.07, 2600, 2400, 'bandpass', 5, t); if (i % 4 === 0) sTone('sine', 130, 70, 0.14, 0.09, t); t += 0.11 - i * 0.006; } } break;   // 板鼓「嘟嘟嘟」急急風，越打越快，每四下一聲堂鼓
    case 'q_gold': sTone('sine', 150, 118, 2.2, 0.16); sTone('sine', 233, 190, 1.8, 0.07); sTone('triangle', 417, 380, 1.2, 0.04); sNoise(0.9, 0.09, 6000, 3500, 'highpass', 0.7); sNoise(0.25, 0.06, 1800, 900, 'bandpass', 0.8); sTone('sine', 90, 45, 0.35, 0.14); break;   // 定格：大鑼往下沉＋鐃鈸「倉」＋一聲堂鼓
  }
};

// ---------- 電腦隊友怎麼用晏秋聲的招 ----------
function yqAi(h, foes) {
  if (!foes.length) return; const cnt = r => { let n = 0; for (const e of foes) if (Math.hypot(e.x - h.x, e.z - h.z) < r + e.radius) n += e.boss ? 4 : e.elite ? 2 : 1; return n; };
  if (rgCan(h, 3) && cnt(YQ.rR + 1) >= 6 && !tryCast(h, 3, h.x, h.z)) return;
  if (rgCan(h, 1) && cnt(YQ.wR - 0.5) >= 3 && !tryCast(h, 1, h.x, h.z)) return;
  if (rgCan(h, 0)) { const b = jyBestCone(h, foes, YQ.qLen, 0.97, false); if (b && (b.n >= 2 || h.mp > h.maxMp * 0.5) && !tryCast(h, 0, b.x, b.z)) return; }
  if (rgCan(h, 2) && h.hp >= h.maxHp * 0.35 && cnt(4.5) >= 4) { const dx = CORE_POS.x - h.x, dz = CORE_POS.z - h.z, l = Math.hypot(dx, dz) || 1; if (!tryCast(h, 2, h.x + dx / l * 4, h.z + dz / l * 4)) return; }   // 被一群怪圍住：往家的方向翻一小段，面具留在怪群中間吸引、爆開嚇牠們
  if (rgCan(h, 2) && h.hp < h.maxHp * 0.35 && cnt(6) >= 2) { const dx = CORE_POS.x - h.x, dz = CORE_POS.z - h.z, l = Math.hypot(dx, dz) || 1; tryCast(h, 2, h.x + dx / l * YQ.eLen, h.z + dz / l * YQ.eLen); }   // 殘血被圍：往家的方向翻走，面具留下來嚇追兵
}
const _aiCast19 = aiCast;
aiCast = function (h, foes) { if (h.key === 'yanqiu') return yqAi(h, foes); return _aiCast19(h, foes); };
