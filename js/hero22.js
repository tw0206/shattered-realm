'use strict';
// ================= 第 22 位英雄：火槍改造狂·巴雷特（改版《雪落槍鳴》）=================
// 設計稿：下一版_寒月與巴雷特_設計稿.md。這支在 hero21.js 之後載入。
// 三條招牌規則：
//   一、彈匣：一匣 6 發，打完不能攻擊；停下來自動換彈匣（移動會中斷、要重換）；F 鍵主動換。
//   二、子彈不追蹤：射向「開槍那一刻敵人所在的位置」，敵人走開就打空；打到途中第一個碰到的敵人。
//   三、技能點：QWE 一共只有 12 點、每招最高 12 級、沒有等級限制，10 級質變——要自己選主修。R 照常 6／11／16 級。

// ---------- 資料 ----------
HEROES.barrett = { name: TR('火槍改造狂·巴雷特'), short: TR('巴'), realm: TR('艾爾蘭'), role: TR('槍手・輸出'), color: '#c8843a',
  desc: TR('艾爾蘭出名的火槍改造專家，對火槍有莫名的執著與熱愛，認為只要火槍在手，就能解決裂隙的所有問題。手上那把槍，是他不斷改造後的成果。子彈不會轉彎、彈匣打完就得停下來換——但他的三項改造只能挑一項改到極致。'),
  base: { hp: 540, mp: 300, dmg: 26, armor: 2, atkInt: 0.6, range: 8, speed: 5.2, hpReg: 1.6, mpReg: 1.2 }, grow: { hp: 58, mp: 26, dmg: 2.6, armor: 0.35 }, proj: 0xffc860,
  skills: ['bt_power', 'bt_mag', 'bt_range', 'bt_cover'], build: ['claw', 'boots', 'ring', 'stormblades', 'bloodblade', 'gem', 'bulwark', 'starcrown', 'book_blink'] };
Object.assign(HERO_ATTR, { barrett: { pri: 'agi', str: [19, 2.0], agi: [24, 2.9], int: [13, 1.2] } });
HEROES.barrett.attr = HERO_ATTR.barrett; HEROES.barrett.pri = 'agi'; HERO_KEYS.push('barrett');

// 要調整強度改這裡
const BT = {
  pts: 12, max: 12, brk: 10,                                                       // QWE 合計幾點、每招最高幾級、幾級質變
  mag: 6, sigMag: 8, rl: L => Math.max(0.8, 2 - 0.1 * L),                           // 彈匣幾發（專屬武器幾發）；換彈匣幾秒（W 每級 -0.1，最快 0.8）
  shot: 3.5,                                                                        // 每發子彈（飛彈直接命中）造成幾倍攻擊力：補回換彈匣停下來的時間（2026-10-26 使用者定 3.5 倍）
  q: L => 15 * L, qBoomR: 2.2, qBoom: 0.55,                                         // Q：每級 +15 攻擊力；10 級飛彈的爆炸範圍、爆炸傷害（攻擊力的幾成）
  e: L => 0.5 * L, eNear: 0.3, eNearR: 0.5,                                        // E：每級射程 +0.5；10 級時近距離（最大射程的幾成以內）傷害 +30%
  wAtk: 9, eAtk: 13,                                                                // 2026-10-31 平衡：W、E 每級也加攻擊力（原本只有 Q 加，W、E 主修只有 Q 主修一半強）
  spd: 58, mSpd: 34,                                                                // 子彈、飛彈的速度
  rR: 9, rT: 3, rGap: 0.1, rBoom: 2.2, r: L => 55 + 45 * L, rKnock: 1.4,           // R 火力掩護：範圍、持續、每幾秒一發、每發範圍、每發傷害（＋30% 攻擊力）、震飛距離
  rAwT: 5, rAwBigR: 6, rAwBig: 4,                                                   // R 覺醒「地毯式轟炸」：持續、最後那一發的範圍、傷害倍數
  awPierce: 0.7, awSnipeT: 2, awSnipeMul: 3, awSnipeRange: 4,                       // 覺醒：穿甲彈第二隻的傷害；狙擊架要站幾秒、傷害倍數、射程
};
const isBarrett = u => !!u && u.kind === 'hero' && u.key === 'barrett';
const BT_GOLD = 0xffc860, BT_FIRE = 0xff7a20;
const btQWE = h => h.skillLv[0] + h.skillLv[1] + h.skillLv[2];
const btLv = (h, i) => (RAW(h).skillLv || [0, 0, 0, 0])[i] || 0;
const btMagSize = h => (h.flags && h.flags.barrett ? BT.sigMag : BT.mag) * (btLv(h, 1) >= BT.brk ? 2 : 1);
const btMissile = h => btLv(h, 0) >= BT.brk;
// 換彈匣實際要幾秒：只看 W 的等級，攻速不影響（使用者 2026-10-24 決定）
const btRlT = h => BT.rl(btLv(h, 1));

// ---------- 技能點：QWE 合計 12 點、每招最高 12 級、沒有等級限制 ----------
const _canLearn22 = canLearn;
canLearn = function (h, slot) {
  if (!isBarrett(h) || slot > 2) return _canLearn22(h, slot);
  return h.skillPts > 0 && btQWE(h) < BT.pts && h.skillLv[slot] < BT.max;
};
// 能力：Q 加攻擊力、E 加射程
const _recalc22 = recalc;
recalc = function (h) { _recalc22(h); if (!isBarrett(h)) return;
  h.dmg += BT.q(h.skillLv[0]) + BT.wAtk * h.skillLv[1] + BT.eAtk * h.skillLv[2]; h.atkRange = h.def.base.range + BT.e(h.skillLv[2]);
  if (h.btAmmo === undefined || h.btAmmo > btMagSize(h)) h.btAmmo = btMagSize(h); };

// ---------- 彈匣與換彈匣 ----------
// h.btAmmo：剩幾發；h.btRl：換彈匣的進度（秒，0＝沒在換）；h.btWant：玩家按了 F（或電腦要求）主動換
function btReloadTick(h, dt) {
  const max = btMagSize(h), walk = rgAw(h, 'bt_mag');
  if (h.btRl > 0) {
    if (h.moving && !walk) { h.btRl = 0; if (h.isPlayer && FTS.length < 50) ft(h.x, h.height + 0.4, h.z, TR('換彈中斷'), '#ff9a60', 14); return; }   // 換到一半移動：中斷，要重新換
    h.btRl += dt;
    if (h.btRl >= btRlT(h)) { h.btRl = 0; h.btAmmo = max; h.btWant = false; if (h.flags.barrett) h.btCritNext = true; sfx('bt_reload_end'); }
    return; }
  if (h.btAmmo < max && (h.btAmmo <= 0 || h.btWant) && (!h.moving || walk) && !h.action && h.stunT <= 0) { h.btRl = 0.0001; h.btAim = 0; sfx('bt_reload'); btMagDrop(h); btVoice(h, 'w', 12); }
}
let btReload = h => { h = RAW(h); if (!isBarrett(h) || !h.alive) return; if (h.btAmmo >= btMagSize(h)) { if (h.isPlayer) err(TR('彈匣是滿的')); return; } h.btWant = true; if (h.isPlayer && h.moving) msg(TR('停下來才會開始換彈匣'), 'sm'); };

// ---------- 語音：QWE 是被動、不會施放，改在開火、換彈匣、遠距離命中時喊（cd＝同一句至少隔幾秒）----------
// 跟出招語音一樣：自己操作的每次都喊；電腦隊友只有在畫面內才喊，而且隔久一點
function btVoice(h, k, cd) { if (typeof VOICE === 'undefined' || !h.alive) return; const T = h.btVT || (h.btVT = {}); if (G.t - (T[k] === undefined ? -99 : T[k]) < cd) return; T[k] = G.t;
  if (h.isPlayer) VOICE.play(h.key, k, 0, true); else if (G.state !== 'play' || sndIn(h.x, h.z, 0)) VOICE.play(h.key, k, 7, false); }

// ---------- 普攻：開槍 ----------
// 照原本的普攻流程判斷距離；輪到開槍時改成射出一發「不追蹤」的子彈（沒子彈、正在換彈匣就原地等）
const _attackStep22 = attackStep;
attackStep = function (u, dt) {
  if (!isBarrett(u)) return _attackStep22(u, dt);
  const t = u.target, d = dist(u, t) - t.radius - u.radius, noAtk = u.buffs.length && u.buffs.some(b => b.noAttack), aim = u.btAim >= BT.awSnipeT;
  const rng = u.atkRange + (u.buffs.length ? buffSum(u, 'range') : 0) + (aim ? BT.awSnipeRange : 0);
  if (u.btRl > 0 || u.btAmmo <= 0) { if (rgAw(u, 'bt_mag') && d > rng && !(u.order && u.order.type === 'hold')) return _attackStep22(u, dt); u.moving = false; if (d <= rng + 2) u.faceT = Math.atan2(t.x - u.x, t.z - u.z); return; }   // 沒子彈：站著等換好（覺醒「邊走邊換」可以邊追邊換）
  if (d > rng || noAtk) return _attackStep22(u, dt);
  u.moving = false; u.faceT = Math.atan2(t.x - u.x, t.z - u.z);
  if (u.atkCd <= 0 && btAimed(u, t)) { u.atkCd = getAtkInt(u); u.swingT = 0.3; btFire(u, t, aim); }
};
// 槍管有沒有對準目標（差 17 度以內）。剛換目標時先把槍轉過去；轉了 0.5 秒還對不準（例如動作擋住）就照樣開槍
function btAimed(u, t) { if (u.btAimE !== t) { u.btAimE = t; u.btAimFrom = G.t; } u.btAimUntil = G.t + 0.8; if (G.t - (u.btAimFrom || 0) > 0.5) return true;
  const g = u.char && u.char.btGun; if (!g || !u.mesh || !u.mesh.visible) return true; g.updateWorldMatrix(true, false); g.getWorldQuaternion(_btQ3); _btV2.set(0, 0, 1).applyQuaternion(_btQ3);
  const m = btMuzzle(u); let d = Math.atan2(_btV2.x, _btV2.z) - Math.atan2(t.x - m.x, t.z - m.z); d = Math.atan2(Math.sin(d), Math.cos(d)); return Math.abs(d) < 0.3; }
const _btQ3 = new THREE.Quaternion(), _btV2 = new THREE.Vector3();
const BT_SHOTS = [];
const BT_BULLET_GEO = new THREE.CylinderGeometry(0.05, 0.05, 1, 6), BT_MISSILE_GEO = new THREE.ConeGeometry(0.13, 0.55, 8);
// 槍口的位置：直接取模型上槍管末端的世界座標（槍跟著動作移動，子彈就從槍口當下的位置射出）
const _btV = new THREE.Vector3();
function btMuzzle(u) { const g = u.char && u.char.btGun; if (g && u.mesh && u.mesh.visible) { g.updateWorldMatrix(true, false); g.localToWorld(_btV.set(0, 0.1, 1.75)); return { x: _btV.x, y: Math.max(0.6, _btV.y), z: _btV.z }; }
  const f = u.face || 0; return { x: u.x + Math.sin(f) * 1.15 - Math.cos(f) * 0.1, y: 1.55, z: u.z + Math.cos(f) * 1.15 + Math.sin(f) * 0.1 }; }
function btFire(u, t, aim) {
  // 語音：狙擊架那一發喊 E；隔 8 秒以上沒開槍、重新開火的第一槍喊 Q
  if (aim) btVoice(u, 'e', 6); else if (G.t - (u.btShotT === undefined ? -99 : u.btShotT) > 8) btVoice(u, 'q', 0); u.btShotT = G.t;
  const m = btMuzzle(u), dx = t.x - m.x, dz = t.z - m.z, l = Math.hypot(dx, dz) || 1, nx = dx / l, nz = dz / l, missile = btMissile(u);
  const reach = u.atkRange + (aim ? BT.awSnipeRange : 0) + 2.5, ty = (t.height || 2) * 0.5;
  u.btAmmo--; u.btAim = 0; u.btStill = 0; u.btKick = 1; u.btAimE = t; u.btAimUntil = G.t + 0.8;
  const g = new THREE.Group();
  if (missile) { const b = new THREE.Mesh(BT_MISSILE_GEO, M(0xd8d0c0, 0x402010, { metalness: 0.6, roughness: 0.35 })); b.rotation.x = Math.PI / 2; g.add(b);
    const fl = new THREE.Mesh(GEO.sphLow, fxMat(BT_FIRE, 0.9)); fl.scale.set(0.12, 0.12, 0.3); fl.position.z = -0.38; g.add(fl); }
  else { const b = new THREE.Mesh(BT_BULLET_GEO, fxMat(0xfff0b0, 1)); b.rotation.x = Math.PI / 2; b.scale.set(1, 0.35, 1); g.add(b);
    const tr = new THREE.Mesh(BT_BULLET_GEO, fxMat(BT_GOLD, 0.55)); tr.rotation.x = Math.PI / 2; tr.scale.set(0.7, 2.6, 0.7); tr.position.z = -1.3; g.add(tr); }   // 曳光：子彈後面拖一道亮線
  g.position.set(m.x, m.y, m.z); g.rotation.y = Math.atan2(nx, nz); scene.add(g);
  const crit = u.btCritNext; u.btCritNext = false;
  BT_SHOTS.push({ u, g, x: m.x, z: m.z, y: m.y, ty, nx, nz, left: reach, spd: missile ? BT.mSpd : BT.spd, missile, aim, crit, pierce: rgAw(u, 'bt_power') ? 1 : 0, hit: new Set(), smoke: 0 });
  // 槍口火光、退膛的彈殼
  if (FX.length < 220) { fxBurst(m.x, m.y, m.z, aim ? 0xff5040 : 0xffd080, missile ? 6 : 4, 3, 0.12, 0.18); btShell(u); }
  sfx(missile ? 'bt_missile' : aim ? 'bt_snipe' : 'bt_shot');
}
function btShell(u) { if (FX.length > 225) return; const f = u.face || 0, s = new THREE.Mesh(GEO.cyl8 || BT_BULLET_GEO, M(0xe0b040, 0x302000, { metalness: 0.8, roughness: 0.3 })); s.scale.set(0.05, 0.1, 0.05);
  let x = u.x + Math.sin(f) * 0.5 + Math.cos(f) * 0.3, z = u.z + Math.cos(f) * 0.5 - Math.sin(f) * 0.3, y = 1.5, vx = Math.cos(f) * 2.5, vz = -Math.sin(f) * 2.5, vy = 3;
  addFx(s, 0.7, (fx, k, dt) => { dt = dt || 0.016; vy -= 14 * dt; x += vx * dt; z += vz * dt; y = Math.max(0.04, y + vy * dt); if (y <= 0.04) { vx *= 0.6; vz *= 0.6; vy = Math.abs(vy) * 0.3; } s.position.set(x, y, z); s.rotation.x += dt * 20; s.rotation.z += dt * 13; }); }
// 子彈每一格往前飛，檢查途中第一個碰到的敵人
function btShotTick(dt) {
  for (let i = BT_SHOTS.length - 1; i >= 0; i--) { const s = BT_SHOTS[i], step = Math.min(s.left, s.spd * dt);
    let hitE = null, hd = 1e9;
    for (const e of units) { if (!isFoe(e) || s.hit.has(e)) continue; const dx = e.x - s.x, dz = e.z - s.z, al = dx * s.nx + dz * s.nz; if (al < -0.3 || al > step + 0.3) continue;
      if (Math.abs(dx * s.nz - dz * s.nx) < (e.radius || 0.5) + (s.missile ? 0.25 : 0.12) && al < hd) { hd = al; hitE = e; } }
    if (hitE) { s.x += s.nx * hd; s.z += s.nz * hd; s.left -= hd; btShotHit(s, hitE);
      if (s.pierce > 0 && !s.missile) { s.pierce--; s.hit.add(hitE); s.second = true; } else { btShotEnd(s, i, !s.missile); continue; } }
    else { s.x += s.nx * step; s.z += s.nz * step; s.left -= step; }
    s.y += (s.ty - s.y) * Math.min(1, dt * 6); s.g.position.set(s.x, s.y, s.z);
    if (s.missile && (s.smoke += dt) > 0.03 && FX.length < 215) { s.smoke = 0; fxBurst(s.x - s.nx * 0.4, s.y, s.z - s.nz * 0.4, 0xb0a898, 1, 0.6, 0.12, 0.45); }
    if (s.left <= 0.01) btShotEnd(s, i, false);   // 飛到底：打空（飛彈在落點爆炸）
  }
}
function btShotEnd(s, i, quiet) { if (s.missile) btBoom(s); else if (!quiet && FX.length < 220) fxBurst(s.x, 0.15, s.z, 0xd0c0a0, 3, 2, 0.08, 0.25);
  scene.remove(s.g); BT_SHOTS.splice(i, 1); }
function btShotHit(s, e) {
  const u = s.u; if (!u.alive && !u.kind) return; let mul = 1;
  if (btLv(u, 2) >= BT.brk && dist(u, e) <= u.atkRange * BT.eNearR + e.radius) mul *= 1 + BT.eNear;   // E 10 級：近距離傷害提高
  // 沒覺醒狙擊架時，打中射程最遠處（85% 以外）的敵人喊 E
  if (!s.aim && !s.second && !rgAw(u, 'bt_range') && dist(u, e) - e.radius > u.atkRange * 0.85) btVoice(u, 'e', 15);
  mul *= BT.shot;
  if (s.aim) mul *= BT.awSnipeMul; if (s.second) mul *= BT.awPierce; if (s.crit) u.critNext = Math.max(u.critNext || 0, 2);
  const d0 = u.dmg; u.dmg *= mul; try { attackHit(u, e); } finally { u.dmg = d0; }
  if (s.aim && e.onScreen !== false && FX.length < 220) { fxRing(e.x, e.z, 1.4, 0xff5040, 0.35); fxBurst(e.x, 1.2, e.z, 0xff6050, 10, 6, 0.18, 0.4); }
  else if (!s.missile && FX.length < 215) fxBurst(e.x, (e.height || 2) * 0.55, e.z, 0xffe0a0, 3, 3, 0.08, 0.2);
  if (s.missile) s.hitE = e;
}
// 飛彈爆炸：落點小範圍（直接打到的那隻已經吃過普攻傷害，不再重複）
function btBoom(s) { const u = s.u, R = BT.qBoomR, dmg = getDmg(u) * BT.qBoom;
  for (const e of enemiesInRadius(s.x, s.z, R)) if (e !== s.hitE) damage(u, e, dmg, false);
  if (FX.length < 220) { fxBurst(s.x, 0.8, s.z, BT_FIRE, 10, 6, 0.22, 0.4); fxBurst(s.x, 0.6, s.z, 0x8a8078, 6, 3, 0.25, 0.7); fxRing(s.x, s.z, R, 0xffa040, 0.3); }
  sfx('bt_boom'); }

// ---------- 邊走邊開槍：移動中射程內有敵人就開槍（身體轉向敵人一下，打完再轉回去）----------
function btRunGun(h) {
  if (G.t < (h.btFaceT || 0)) h.faceT = h.btFaceA;
  if (!h.moving || h.btAmmo <= 0 || h.btRl > 0 || h.atkCd > 0 || h.action || h.stunT > 0 || h.channel || h.frozenT > 0) return;
  if (h.buffs.length && h.buffs.some(b => b.noAttack || b.blind)) return;
  const rng = h.atkRange + (h.buffs.length ? buffSum(h, 'range') : 0); let t = h.target && isFoe(h.target) && dist(h, h.target) - h.target.radius - h.radius <= rng ? h.target : null;
  const a = h.btAimE; if (!t && a && isFoe(a) && dist(h, a) - a.radius - h.radius <= rng) t = a;   // 正在瞄的那隻還在射程內就繼續打牠，不要每一格換目標
  if (!t) { let bd = 1e9; for (const e of units) { if (!isFoe(e)) continue; const d = dist(h, e) - e.radius - h.radius; if (d <= rng && d < bd) { bd = d; t = e; } } }
  if (!t) return;
  h.btFaceA = Math.atan2(t.x - h.x, t.z - h.z); h.btFaceT = G.t + 0.35; h.face = h.faceT = h.btFaceA;
  // 先轉身、把槍對準，下一格再開槍（不然子彈會從還沒轉過來的槍口射出去）
  if (!btAimed(h, t)) return;
  h.atkCd = getAtkInt(h); h.swingT = 0.3; btFire(h, t, false);
}
// ---------- 槍的動作：開槍的後座力（槍往後頓、槍口上揚）；換彈匣（槍口朝下側翻、新彈匣從下面推進去）----------
const _btQ = new THREE.Quaternion(), _btQ2 = new THREE.Quaternion(), _btE = new THREE.Euler(), _btZ = new THREE.Vector3(0, 0, 1);
// 槍要對準誰：剛開過槍的那隻（0.8 秒內），或正在攻擊、已經在射程附近的目標
function btAimTarget(h) { const a = h.btAimE; if (a && a.alive && G.t < (h.btAimUntil || 0)) return a; const t = h.target; return t && t.alive && t.team !== h.team && dist(h, t) < h.atkRange + 4 ? t : null; }
function btGunPose(h, dt) { const c = h.char, g = c && c.btGun; if (!g) return; dt = dt || 0.016;
  h.btKick = Math.max(0, (h.btKick || 0) - dt * 9); const kk = h.btKick * h.btKick;
  let tilt = 0, magY = -0.2, magOn = true;
  if (h.btRl > 0) { const p = Math.min(1, h.btRl / btRlT(h)); tilt = p < 0.18 ? p / 0.18 : p > 0.85 ? (1 - p) / 0.15 : 1;
    if (p < 0.45) magOn = false; else { const q = Math.min(1, (p - 0.45) / 0.3); magY = -0.2 - (1 - q) * 0.45; } }
  const tt = tilt * tilt * (3 - 2 * tilt);
  g.position.set(0, -0.08 * tt, -0.2 * kk);
  // 瞄準：槍管轉向正在打的那隻敵人（換彈匣時不瞄）；後座力與換彈匣的翻轉疊在瞄準的方向上
  const aq = g.userData.aimQ || (g.userData.aimQ = new THREE.Quaternion()), want = _btQ.identity(), e = btAimTarget(h);
  if (e && !(h.btRl > 0) && g.parent) { g.parent.updateWorldMatrix(true, false); const v = g.parent.worldToLocal(_btV.set(e.x, (e.height || 2) * 0.5, e.z)).sub(g.position);
    if (v.lengthSq() > 0.01) want.setFromUnitVectors(_btZ, v.normalize()); }
  aq.slerp(want, Math.min(1, dt * 22)); g.quaternion.copy(aq).multiply(_btQ2.setFromEuler(_btE.set(-0.35 * kk + 0.85 * tt, 0, 0.55 * tt)));
  if (c.btMag) { c.btMag.visible = magOn; c.btMag.position.y = magY; } }
// 換彈匣時舊彈匣從槍上掉下來，在地上彈一下、躺一下再消失
function btMagDrop(h) { const c = h.char; if (!c || !c.btMag || !h.mesh || !h.mesh.visible || FX.length > 228) return;
  c.btMag.updateWorldMatrix(true, false); const p = new THREE.Vector3(); c.btMag.getWorldPosition(p);
  const m = new THREE.Mesh(GEO.box, M(0xc8963a, 0x2a1800, { metalness: 0.8, roughness: 0.3 })); m.scale.set(0.14, 0.34, 0.2);
  let x = p.x, y = p.y, z = p.z, vy = 1.2, vx = Math.random() - 0.5, vz = Math.random() - 0.5, rx = 0;
  addFx(m, 1.6, (f, k, dt) => { dt = dt || 0.016; if (y > 0.07 || vy > 0) { vy -= 14 * dt; x += vx * dt; z += vz * dt; y += vy * dt; rx += dt * 9; if (y <= 0.07) { y = 0.07; vy = Math.abs(vy) > 1.5 ? Math.abs(vy) * 0.3 : 0; vx *= 0.4; vz *= 0.4; rx = Math.PI / 2; } }
    m.position.set(x, y, z); m.rotation.set(rx, 0, 0.4); m.visible = k < 0.9 || Math.floor(G.t * 20) % 2 === 0; }); }
// 蘑菇雲（地毯式轟炸最後那一發）：火球往上衝拉出一根煙柱，頂上翻成一朵傘狀的大雲；地面一圈往外推開的塵環；一開始被火光照成橘紅，慢慢變灰再散掉
// 蘑菇雲用的圓球、塵環要夠細（面數少會一顆顆稜角很明顯）
const BT_PUFF_GEO = new THREE.SphereGeometry(1, 28, 18), BT_RING_GEO = new THREE.TorusGeometry(1, 0.38, 18, 56);
function btMushroom(x, z, R) { const g = new THREE.Group(), H = R * 1.9, puffs = [];
  const add = (kind, i, n) => { const mat = new THREE.MeshStandardMaterial({ color: 0x6a625a, emissive: 0xff5a10, emissiveIntensity: 1, roughness: 1, transparent: true, depthWrite: false }); mat.userData.fx = true;
    const m = new THREE.Mesh(BT_PUFF_GEO, mat); g.add(m); puffs.push({ m, kind, i, a: i / n * 6.283 + Math.random() * 0.25, r: Math.random(), s: 0.9 + Math.random() * 0.25, w: Math.random() * 6.283 }); };
  for (let i = 0; i < 32; i++) add('stem', i, 32); for (let i = 0; i < 24; i++) add('cap', i, 24); for (let i = 0; i < 9; i++) add('top', i, 9); for (let i = 0; i < 30; i++) add('base', i, 30);
  const ring = new THREE.Mesh(BT_RING_GEO, new THREE.MeshStandardMaterial({ color: 0xd8d0c8, roughness: 1, transparent: true, depthWrite: false })); ring.material.userData.fx = true; ring.rotation.x = Math.PI / 2; g.add(ring);
  addFx(g, 4.2, (f, k) => { g.position.set(x, 0, z); const t = f.t, rise = 1 - Math.pow(1 - Math.min(1, t / 1.3), 3), top = H * rise, heat = Math.max(0, 1 - t / 1.6), fade = t < 3 ? 1 : Math.max(0, 1 - (t - 3) / 1.2);
    for (const p of puffs) { let px = 0, py = 0, pz = 0, sc = 1;
      if (p.kind === 'stem') { const hh = (p.a / 6.283) * top * 0.92; px = Math.cos(p.a * 5) * R * 0.07; pz = Math.sin(p.a * 5) * R * 0.07; py = hh; sc = R * (0.17 + 0.07 * (1 - hh / H)) * p.s; }
      else if (p.kind === 'cap') { const out = p.i % 2 === 0, rr = R * (out ? 0.2 + 0.42 * rise : 0.12 + 0.22 * rise) * (0.95 + p.r * 0.1); px = Math.cos(p.a) * rr; pz = Math.sin(p.a) * rr; py = top - R * (out ? 0.1 : -0.06); sc = R * (out ? 0.22 + 0.16 * rise : 0.26 + 0.18 * rise) * p.s; }
      else if (p.kind === 'top') { const rr = R * 0.18 * rise * p.r; px = Math.cos(p.a) * rr; pz = Math.sin(p.a) * rr; py = top + R * 0.25 * rise; sc = R * (0.22 + 0.2 * rise) * p.s; }
      else { const rr = R * (0.3 + 1.1 * Math.min(1, t / 1.8)) * (0.9 + p.r * 0.2); px = Math.cos(p.a) * rr; pz = Math.sin(p.a) * rr; py = R * 0.05; sc = R * (0.14 + 0.09 * Math.min(1, t / 1.8)) * p.s; }
      // 每顆煙球慢慢鼓起、縮回，看起來在翻滾
      sc *= 1 + 0.07 * Math.sin(t * 2.2 + p.w);
      p.m.position.set(px, py, pz); p.m.scale.set(sc, sc * (p.kind === 'cap' ? 0.78 : p.kind === 'base' ? 0.7 : 1), sc); p.m.rotation.y = t * 0.3 + p.a;
      p.m.material.emissiveIntensity = p.kind === 'base' ? heat * 0.4 : heat * (p.kind === 'stem' ? 1.2 : 0.9); p.m.material.opacity = 0.92 * fade * Math.min(1, t * 8) * (p.kind === 'base' ? Math.max(0, 1 - t / 2.2) : 1); }
    ring.position.y = top * 0.62; const rs = R * (0.35 + 0.35 * rise); ring.scale.set(rs, rs, R * 0.3); ring.material.opacity = 0.5 * Math.min(1, t * 2) * Math.max(0, 1 - t / 2.6); });
  fxPillar(x, z, 0xffb060, R * 0.4, H * 0.7, 0.5); fxBurst(x, R * 0.5, z, 0xfff0c0, 30, 14, 0.45, 0.6); }

// ---------- R 火力掩護：指定範圍內不停落下砲彈 ----------
function btCover(hp, L, x, z) {
  const h = RAW(hp), aw = rgAw(h, 'bt_cover'), T = aw ? BT.rAwT : BT.rT, R = BT.rR, n = Math.round(T / BT.rGap);
  btCoverZone(x, z, R, T + 0.6); sfx('bt_cover');
  for (let i = 0; i < n; i++) rgLater(0.35 + i * BT.rGap, () => { if (!(G.heroes.includes(h) || h.abClone && h.alive)) return; const a = Math.random() * 6.283, d = R * Math.sqrt(Math.random()); btShell2(hp, L, x + Math.cos(a) * d, z + Math.sin(a) * d, BT.rBoom, 1); });
  if (aw) rgLater(0.35 + T, () => { if (G.heroes.includes(h) || h.abClone && h.alive) btShell2(hp, L, x, z, BT.rAwBigR, BT.rAwBig); });
  // 7.03 覺醒加上「火力指引」：轟炸期間巴雷特的普攻打到哪裡，就追加一發小砲彈（v703.js）
  if (aw) h.btGuide = { end: G.t + 0.35 + T, L, hp };   // 地毯式轟炸：最後一發大砲彈
}
// 地上的落點標記：一圈紅色的警戒線＋十字準星
function btCoverZone(x, z, R, dur) { const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.RingGeometry(R - 0.16, R, 64), new THREE.MeshBasicMaterial({ color: 0xe02818, transparent: true, depthWrite: false })); ring.material.userData.fx = true; ring.geometry.userData.fx = true; ring.rotation.x = -Math.PI / 2; g.add(ring);
  for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(PLANE_GEO, new THREE.MeshBasicMaterial({ color: 0xe02818, transparent: true, depthWrite: false })); b.material.userData.fx = true; b.rotation.x = -Math.PI / 2; b.rotation.z = i * Math.PI / 2; b.scale.set(0.05, R * 0.18, 1); b.position.set(Math.sin(i * Math.PI / 2) * R * 0.82, 0, Math.cos(i * Math.PI / 2) * R * 0.82); g.add(b); }
  addFx(g, dur, (f, k) => { g.position.set(x, 0.08, z); g.rotation.y += 0.004; for (const c of g.children) c.material.opacity = 0.7 * Math.min(1, k * 10) * (k < 0.85 ? 0.75 + 0.25 * Math.sin(G.t * 9) : (1 - k) / 0.15); }); }
// 震飛：怪被炸得往外飛出去、在空中往後翻，落地再彈一下（首領、塔不會飛）。位置在 update 裡沿著拋物線移動，高度與翻滾在 syncMeshes 裡套到模型上
const BT_FLY = [];
function btLaunch(e, nx, nz, d, big) { if (e.boss || !e.alive || e.kind === 'tower' || e.kind === 'core' || !e.mesh) return; const q = e.btFly;
  const sx = q ? q.ex : e.x, sz = q ? q.ez : e.z;
  e.btFly = { t: 0, dur: big ? 0.85 : 0.55, sx: e.x, sz: e.z, ex: clamp(sx + nx * d, -MAP + 2, MAP - 2), ez: clamp(sz + nz * d, -MAP + 2, MAP - 2), h: big ? 3.2 : 1.6, spin: Math.PI * 2 * (big && Math.random() < 0.5 ? 2 : 1), nx, nz };
  if (BT_FLY.indexOf(e) < 0) BT_FLY.push(e); }
// 位置：活著的怪沿著拋物線往外滑（死掉的就不再動位置，模型照樣落地）
// 飛完就不再拉位置（落地、清掉狀態原本只在畫面更新時做；不畫畫面時（模擬）怪會一直被釘在落點，這裡也補一個保險）
function btFlyTick(dt) { for (let i = BT_FLY.length - 1; i >= 0; i--) { const e = BT_FLY[i], q = e.btFly; if (!q) continue; q.t += dt;
    if (q.t >= q.dur + 1) { const m = e.mesh; if (m) { m.position.y = 0; m.rotation.x = 0; m.rotation.z = 0; m.rotation.order = 'XYZ'; } e.btFly = null; BT_FLY.splice(i, 1); continue; }
    if (!e.alive || q.t - dt > q.dur) continue; const k = Math.min(1, q.t / q.dur), ek = 1 - (1 - k) * (1 - k);
    e.x = q.sx + (q.ex - q.sx) * ek; e.z = q.sz + (q.ez - q.sz) * ek; } }
function btFlyPose() { for (let i = BT_FLY.length - 1; i >= 0; i--) { const e = BT_FLY[i], q = e.btFly, m = e.mesh;
    if (!q || q.t >= q.dur + 0.18) { m.position.y = 0; m.rotation.x = 0; m.rotation.z = 0; m.rotation.order = 'XYZ'; e.btFly = null; BT_FLY.splice(i, 1); continue; }
    m.rotation.order = 'YXZ'; const k = Math.min(1, q.t / q.dur);
    // 主拋物線＋落地後小彈一下
    const b = q.t > q.dur ? Math.sin(Math.PI * (q.t - q.dur) / 0.18) * q.h * 0.12 : 0; m.position.y = Math.sin(Math.PI * k) * q.h + b;
    // 臉朝著爆炸點、整隻往後空翻一圈（翻滿一圈剛好回到站姿）
    const f = Math.atan2(-q.nx, -q.nz); e.face = e.faceT = f; m.rotation.y = f; m.rotation.x = -q.spin * (1 - (1 - k) * (1 - k)); m.rotation.z = 0; } }
// 一發砲彈：從高空斜斜落下（拖著煙），落地爆炸：範圍傷害＋震飛
function btShell2(hp, L, x, z, R, mul) { const big = mul > 1, fall = big ? 0.7 : 0.4, g = new THREE.Group();
  const b = new THREE.Mesh(GEO.sph, M(0x2a2a2e, 0x100804, { metalness: 0.7, roughness: 0.4 })); b.scale.set(big ? 0.55 : 0.22, big ? 0.85 : 0.34, big ? 0.55 : 0.22); g.add(b);
  const tr = new THREE.Mesh(BT_BULLET_GEO, fxMat(0xffb060, 0.5)); tr.scale.set(big ? 4 : 2, 2.2, big ? 4 : 2); tr.position.y = 1.2; g.add(tr);
  const sx = x - 3, sy = 18, sz = z - 1.5;
  addFx(g, fall, (f, k) => { g.position.set(sx + (x - sx) * k, sy * (1 - k) + 0.3, sz + (z - sz) * k); g.rotation.set(0.16, 0, 0.16); });
  rgLater(fall, () => { const src = hp, dmg = (BT.r(L) + 0.3 * getDmg(src)) * mul;
    for (const e of enemiesInRadius(x, z, R)) { damage(src, e, dmg, true); const dx = e.x - x, dz = e.z - z, l = Math.hypot(dx, dz) || 1; btLaunch(e, dx / l, dz / l, BT.rKnock * (big ? 2 : 1), big); stun(e, big ? 1 : 0.5); }
    if (FX.length < 230) { fxBurst(x, 0.8, z, BT_FIRE, big ? 30 : 9, big ? 12 : 6, big ? 0.4 : 0.24, big ? 0.8 : 0.4); fxBurst(x, 0.6, z, 0x6a625a, big ? 14 : 5, big ? 5 : 3, big ? 0.5 : 0.3, 0.9); fxRing(x, z, R, 0xffa040, big ? 0.6 : 0.3); }
    btBlast(x, z, R, big);
    if (big) { btMushroom(x, z, R); fxRing(x, z, R * 0.6, 0xffffff, 0.4); fxRing(x, z, R * 1.6, 0xffd0a0, 0.8); }
    G.shake = Math.max(G.shake, big ? 1 : 0.22); sfx(big ? 'bt_bigboom' : 'bt_boom'); }); }

// 爆炸的樣子：一團先白後橘、往外脹的火球＋往上翻滾的黑煙＋地上一圈焦黑的彈坑（慢慢淡掉）
const BT_SMOKE_M = new THREE.MeshStandardMaterial({ color: 0x3a3632, roughness: 1, transparent: true, depthWrite: false });
const BT_SCORCH_TEX = canvasTex(128, 128, (c, w) => { const g = c.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(20,14,10,0.85)'); g.addColorStop(0.55, 'rgba(40,28,18,0.55)'); g.addColorStop(1, 'rgba(40,28,18,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); });
function btBlast(x, z, R, big) { if (FX.length > 232) return; const g = new THREE.Group();
  const core = new THREE.Mesh(GEO.sph, fxMat(0xfff2c0, 1)), fire = new THREE.Mesh(GEO.sph, fxMat(BT_FIRE, 0.9)); g.add(core, fire);
  const puffs = []; for (let i = 0; i < (big ? 9 : 4); i++) { const m = new THREE.Mesh(GEO.sph, BT_SMOKE_M.clone()); m.material.userData.fx = true; const a = Math.random() * 6.283, d = Math.random() * R * 0.4; g.add(m); puffs.push({ m, x: Math.cos(a) * d, z: Math.sin(a) * d, s: R * (0.25 + Math.random() * 0.2), v: 1.5 + Math.random() * 2 }); }
  const sc = new THREE.Mesh(PLANE_GEO, new THREE.MeshBasicMaterial({ map: BT_SCORCH_TEX, transparent: true, depthWrite: false })); sc.material.userData.fx = true; sc.rotation.x = -Math.PI / 2; sc.rotation.z = Math.random() * 6; sc.scale.setScalar(R * 0.55); sc.position.y = 0.04; g.add(sc);
  addFx(g, big ? 2.4 : 1.6, (f, k) => { g.position.set(x, 0, z); const t = f.t, q = Math.min(1, t / 0.22);
    core.visible = fire.visible = t < 0.45; if (core.visible) { core.scale.setScalar(R * 0.45 * q); core.position.y = R * 0.25; fire.scale.setScalar(R * 0.62 * q); fire.position.y = R * 0.28; core.material.opacity = Math.max(0, 1 - t / 0.25); fire.material.opacity = 0.9 * Math.max(0, 1 - t / 0.45); }
    for (const p of puffs) { const y = 0.4 + t * p.v; p.m.position.set(p.x, y, p.z); p.m.scale.setScalar(p.s * (0.6 + t * 0.9)); p.m.material.opacity = 0.75 * Math.min(1, t * 6) * Math.max(0, 1 - k); }
    sc.material.opacity = k < 0.6 ? 1 : (1 - k) / 0.4; }); }

// ---------- 技能 ----------
const btNote = () => TR`<br><span class="c-d">【技能點】Q、W、E 三招一共只有 ${BT.pts} 點，每招最高 ${BT.max} 級、沒有等級限制；一招點到 ${BT.brk} 級會質變——要自己選主修。<br>【彈匣】一匣 ${BT.mag} 發，每發子彈造成 ${BT.shot} 倍攻擊力的傷害；打完要停下來換（移動會中斷）；F 鍵主動換。子彈不會追蹤，敵人走開就會打空。</span>`;
Object.assign(SK, {
  bt_power: { name: TR('火力加強'), icon: '🔥', max: BT.max, passive: true, mana: 0, cd: 0, target: 'none', aoe: 0,
    desc: L => TR`【被動】普攻攻擊力 +${BT.q(L)}（每級 +${BT.q(1)}）。<br>【${BT.brk} 級】子彈換成會爆炸的飛彈：落點 ${BT.qBoomR} 範圍內的其他敵人受到攻擊力 ${Math.round(BT.qBoom * 100)}% 的傷害（飛彈比子彈慢一點）。` + btNote() },
  bt_mag: { name: TR('彈匣改造'), icon: '🔧', max: BT.max, passive: true, mana: 0, cd: 0, target: 'none', aoe: 0,
    desc: L => TR`【被動】換彈匣的時間縮短為 ${BT.rl(L).toFixed(1)} 秒（原本 2 秒，每級 -0.1 秒）；改造過的彈藥讓普攻攻擊力 +${BT.wAtk * L}（每級 +${BT.wAtk}）。<br>【${BT.brk} 級】可以帶 2 個彈匣：一次能連打 ${BT.mag * 2} 發才要換。` + btNote() },
  bt_range: { name: TR('射程優化'), icon: '🔭', max: BT.max, passive: true, mana: 0, cd: 0, target: 'none', aoe: 0,
    desc: L => TR`【被動】射程 +${BT.e(L)}（原本 ${HEROES.barrett.base.range}，每級 +0.5）；瞄得更準，普攻攻擊力 +${BT.eAtk * L}（每級 +${BT.eAtk}）。<br>【${BT.brk} 級】敵人在最大射程 ${Math.round(BT.eNearR * 100)}% 以內時，傷害 +${Math.round(BT.eNear * 100)}%。` + btNote() },
  bt_cover: { name: TR('火力掩護'), icon: '💣', max: 3, ult: true, mana: [140, 180, 220], cd: [70, 62, 54], target: 'point', range: 14, aoe: BT.rR, ai: 'aoe', anim: 'Throw',
    desc: L => TR`呼叫砲火：指定範圍（半徑 ${BT.rR}）內 ${BT.rT} 秒間不停落下砲彈（位置隨機，約 ${Math.round(BT.rT / BT.rGap)} 發），每發對 ${BT.rBoom} 範圍造成 ${BT.r(L)}＋30% 攻擊力的傷害，並把敵人震飛。`,
    cast(h, L, x, z) { btCover(h, L, x, z); } },
});
SK.bt_cover.sc = 'agi';
addEventListener('DOMContentLoaded', () => { if (typeof SK_IND !== 'undefined') Object.assign(SK_IND, { bt_cover: { t: 'circle', r: BT.rR } }); });

// QWE 是被動：按了不會施放（技能展示時改成直接開槍示範）
const _tryCast22 = tryCast;
tryCast = function (h, slot, x, z) { const sid = slotSkill(h, slot);
  if (isBarrett(RAW(h)) && slot < 3 && sid && SK[sid].passive) {
    if (G.state === 'demo') { const foes = units.filter(isFoe).sort((a, b) => dist(h, a) - dist(h, b)); if (foes.length) h.order = { type: 'attack', target: foes[0] }; return null; }
    return slotLv(h, slot) <= 0 ? TR('尚未學習這個技能') : TR`${SK[sid].name}是被動技能，不需要施放`; }
  return _tryCast22(h, slot, x, z); };

// 覺醒條件、技能列（F 換彈匣鍵）、技能說明寫在 hero22ui.js（要等 ui.js、awaken.js 載入之後才能掛）

// ---------- 電腦隊友：隨機選一招主修到 10 級，剩下的點隨機 ----------
// meta.js（比較晚載入）會整個換掉 aiLearn：等全部載完再掛上去
addEventListener('DOMContentLoaded', () => { const _aiLearn22 = aiLearn;
aiLearn = function (h) { if (!isBarrett(h)) return _aiLearn22(h);
  if (learn(h, 3)) return true; if (h.btMain === undefined) h.btMain = (Math.random() * 3) | 0;
  if (h.skillLv[h.btMain] < BT.brk && learn(h, h.btMain)) return true;
  const o = [0, 1, 2].sort(() => Math.random() - 0.5); for (const s of o) if (learn(h, s)) return true; return false; }; });
function btAi(h, foes) {
  if (!foes.length || !foes.some(e => dist(e, h) < h.atkRange + 4)) { if (h.btAmmo < btMagSize(h) && !h.btRl) h.btWant = true; }   // 附近沒怪：先把彈匣換滿
  if (rgCan(h, 3)) { let best = null, bn = 0; for (const e of foes) { if (dist(e, h) > 16) continue; let n = 0; for (const o of foes) if (dist2(o.x, o.z, e.x, e.z) < 36) n += o.boss ? 4 : o.elite ? 2 : 1; if (n > bn) { bn = n; best = e; } }
    if (best && bn >= 6) tryCast(h, 3, best.x, best.z); }
}
const _aiCast22 = aiCast;
aiCast = function (h, foes) { if (h.key === 'barrett') return btAi(h, foes); return _aiCast22(h, foes); };

// ---------- 每一格 ----------
const _update22 = update;
update = function (dt) { _update22(dt);
  for (const h of G.heroes) if (isBarrett(h)) { if (h.btAmmo === undefined) h.btAmmo = btMagSize(h); if (!h.alive) { h.btRl = 0; continue; } btReloadTick(h, dt); btRunGun(h);
    if (rgAw(h, 'bt_range') && !h.moving && !(h.btRl > 0)) h.btAim = (h.btAim || 0) + dt; else h.btAim = 0; }   // 狙擊架：站著不動 2 秒架起槍
  if (BT_SHOTS.length) btShotTick(dt); btFlyTick(dt); };
const _sync22 = syncMeshes;
syncMeshes = function (dt) { _sync22(dt); for (const h of G.heroes) if (isBarrett(h)) { btHud(h); btGunPose(h, dt); } btFlyPose(); };
const _resetWorld22 = resetWorld;
resetWorld = function () { for (const s of BT_SHOTS) scene.remove(s.g); BT_SHOTS.length = 0; for (const e of BT_FLY) e.btFly = null; BT_FLY.length = 0;
  for (const h of G.heroes) if (isBarrett(h) && h.btHud) { scene.remove(h.btHud.s); h.btHud.s.material.map.dispose(); h.btHud.s.material.dispose(); h.btHud = null; }
  return _resetWorld22.apply(this, arguments); };

// 頭上的子彈數：一排小子彈（打掉的變暗），換彈匣時下面一條進度條；狙擊架架好時多一個紅色準星
function btHud(h) {
  if (!h.btHud) { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; const tex = new THREE.CanvasTexture(cv), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false }));
    s.renderOrder = 20; s.scale.set(3.4, 0.85, 1); scene.add(s); h.btHud = { s, cv, tex, key: '' }; }
  const o = h.btHud, show = h.alive && h.mesh && h.mesh.visible; o.s.visible = show; if (!show) return;
  o.s.position.set(h.x, h.height + 1.15, h.z);
  const max = btMagSize(h), rl = btRlT(h), p = h.btRl > 0 ? Math.min(1, h.btRl / rl) : -1, aim = h.btAim >= BT.awSnipeT, key = h.btAmmo + '/' + max + '/' + (p < 0 ? -1 : Math.round(p * 40)) + (aim ? 'a' : '') + (h.btArTry ? 't' : '');
  if (key === o.key) return; o.key = key;
  const c = o.cv.getContext('2d'), n = max, bw = Math.min(18, 232 / n), x0 = 128 - n * bw / 2; c.clearRect(0, 0, 256, 64);
  for (let i = 0; i < n; i++) { const on = i < h.btAmmo, x = x0 + i * bw + bw * 0.18, w = bw * 0.64;
    c.fillStyle = on ? '#ffd27a' : 'rgba(80,70,60,0.55)'; c.strokeStyle = 'rgba(0,0,0,0.7)'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(x, 40); c.lineTo(x, 14); c.quadraticCurveTo(x + w / 2, 2, x + w, 14); c.lineTo(x + w, 40); c.closePath(); c.fill(); c.stroke();
    if (on) { c.fillStyle = '#b07a2a'; c.fillRect(x, 32, w, 8); } }
  // 玩家有覺醒「戰術換彈」時，換彈進度改用畫面上的一條大進度條（見 v703.js 的 btRlBar），頭上這張只畫子彈
  if (p >= 0 && !(h.isPlayer && rgAw(h, 'bt_mag'))) { c.fillStyle = 'rgba(0,0,0,0.6)'; c.fillRect(28, 46, 200, 12); c.fillStyle = '#7fd0ff'; c.fillRect(30, 48, 196 * p, 8);
    if (typeof BT_AR !== 'undefined' && rgAw(h, 'bt_mag') && !h.btArTry) { c.fillStyle = 'rgba(255,240,150,0.85)'; c.fillRect(30 + 196 * BT_AR.a, 44, 196 * (BT_AR.b - BT_AR.a), 4); c.fillRect(30 + 196 * BT_AR.a, 56, 196 * (BT_AR.b - BT_AR.a), 4); } }
  if (aim) { c.strokeStyle = '#ff4030'; c.lineWidth = 3; c.beginPath(); c.arc(16, 28, 11, 0, 7); c.moveTo(16, 12); c.lineTo(16, 44); c.moveTo(0, 28); c.lineTo(32, 28); c.stroke(); }
  o.tex.needsUpdate = true; }

// ---------- 專屬武器：巴雷特 Mk.XII ----------
sig('barrett', { recipe: 680, name: TR('巴雷特 Mk.XII'), icon: '🔫', comps: ['stormblades'], stats: { dmg: 40, agi: 50, ias: 0.3 }, flags: { barrett: 1 },
  note: TR`【彈匣】一匣 ${BT.mag} 發 → ${BT.sigMag} 發。<br>【換彈匣】每次換完彈匣後的第一發必定暴擊。` });
Object.assign(SIG_FLAG_SK, { barrett: ['bt_mag', () => TR`一匣 ${BT.sigMag} 發；換完第一發必定暴擊`] });

// ---------- 外型：愛因斯坦那樣的發明家——一頭亂翹的白髮、大鬍子、護目鏡推在額頭上、皮革工作圍裙、腰上掛滿工具；一把管線外露的大槍 ----------
Object.assign(HERO_LOOK, { barrett: { base: 'Barbarian', skin: 'barrett', recolor: { hue: 20, sat: 0.55, lit: 0.95 }, show: [], anims: { idle: 'Pose_barrett', atk: ['Pose_barrett'], cast: 'Throw' } } });
ARM_POSE.barrett = { clip: '1H_Ranged_Shoot', t: 0.3, from: 'r' };
Object.assign(HERO_PARTS, {
  barrett(b, c) { const hairM = M(0xf2f0ea, 0x1a1a1a, { roughness: 0.9 }), brass = M(0xc8963a, 0x2a1800, { metalness: 0.8, roughness: 0.3 }), steel = M(0x4a4e56, 0x080a0c, { metalness: 0.85, roughness: 0.35 }),
      dark = M(0x1e1e22, 0, { metalness: 0.6, roughness: 0.5 }), leather = M(0x6a3e1e, 0x140800, { roughness: 0.8 }), wood = M(0x7a4520, 0x1a0800, { roughness: 0.7 }), copper = M(0xc06a3a, 0x2a1000, { metalness: 0.75, roughness: 0.3 }),
      glass = M(0x7fd8ff, 0x1a5a7a, { metalness: 0.2, roughness: 0.1 }), red = M(0xd84030, 0x400a04);
    // ----- 頭：往四面八方亂翹的白髮、濃眉、大鬍子；護目鏡推在額頭上 -----
    if (b.head) { b.head.add(mk(GEO.sph, hairM, 0, 0.82, -0.12, 0.5, 0.32, 0.46));
      for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, up = i % 3 === 0 ? 0.25 : 0; if (Math.cos(a) > 0.55) continue;   // 前額留空（臉）
        const t = mk(GEO.cone, hairM, Math.sin(a) * 0.46, 0.72 + up, Math.cos(a) * 0.42 - 0.08, 0.14, 0.38, 0.14); t.rotation.set(Math.cos(a) * 1.2 + 0.2, 0, -Math.sin(a) * 1.3); b.head.add(t); }
      for (const s of [-1, 1]) { b.head.add(mk(GEO.sph, hairM, s * 0.44, 0.45, -0.05, 0.16, 0.2, 0.2)); const br = mk(GEO.box, hairM, s * 0.17, 0.57, 0.44, 0.15, 0.05, 0.04); br.rotation.z = s * -0.25; b.head.add(br); }
      const mus = mk(GEO.sph, hairM, 0, 0.3, 0.44, 0.24, 0.07, 0.08); b.head.add(mus); for (const s of [-1, 1]) { const e = mk(GEO.sph, hairM, s * 0.22, 0.25, 0.42, 0.09, 0.06, 0.06); b.head.add(e); }
      b.head.add(mk(GEO.sph, hairM, 0, 0.14, 0.36, 0.26, 0.2, 0.16));   // 下巴的大鬍子
      const gg = new THREE.Group(); gg.position.set(0, 0.74, 0.3); gg.rotation.x = -0.35; b.head.add(gg);
      gg.add(mk(GEO.box, leather, 0, 0, -0.1, 0.92, 0.07, 0.42));
      for (const s of [-1, 1]) { const r = mk(GEO.cyl8, brass, s * 0.15, 0, 0.1, 0.12, 0.1, 0.12); r.rotation.x = Math.PI / 2; gg.add(r); const l = mk(GEO.cyl8, glass, s * 0.15, 0, 0.16, 0.09, 0.02, 0.09); l.rotation.x = Math.PI / 2; gg.add(l); } }
    // ----- 上身：捲起袖子的襯衫＋皮革工作圍裙（胸前口袋插著螺絲起子） -----
    if (b.chest) { b.chest.add(mk(GEO.box, leather, 0, 0.0, 0.3, 0.62, 0.62, 0.05)); for (const s of [-1, 1]) { const st = mk(GEO.box, leather, s * 0.24, 0.38, 0.12, 0.06, 0.04, 0.44); st.rotation.x = 0.35; b.chest.add(st); }
      b.chest.add(mk(GEO.box, M(0x5a3418, 0x100600), 0.14, 0.08, 0.34, 0.2, 0.16, 0.03), mk(GEO.cyl8, red, 0.1, 0.22, 0.35, 0.025, 0.12, 0.025), mk(GEO.cyl8, steel, 0.18, 0.24, 0.35, 0.015, 0.14, 0.015)); }
    // ----- 腰：皮帶上掛滿工具（扳手、鉗子、零件袋、一捲銅線）-----
    const hips = b.hips || b.spine; if (hips) {
      // 全部掛在皮帶的高度、貼著身體（Y 是皮帶上下、X 左右、Z 前後）
      const BY = 0.22, wr = mk(GEO.box, steel, -0.4, BY - 0.12, 0.1, 0.05, 0.3, 0.06); wr.rotation.z = 0.15; hips.add(wr, mk(GEO.torus, steel, -0.42, BY - 0.3, 0.1, 0.06, 0.06, 0.3));
      hips.add(mk(GEO.box, M(0x8a5a2a, 0x180a00), 0.4, BY - 0.1, 0.05, 0.12, 0.18, 0.2), mk(GEO.torus, copper, 0.24, BY - 0.06, -0.3, 0.1, 0.1, 0.45), mk(GEO.box, steel, -0.2, BY - 0.12, -0.32, 0.08, 0.24, 0.05)); }
    // ----- 大槍：拿在右手——木頭槍托、管線外露的槍身、長槍管＋砲口制退器、瞄準鏡、黃銅的彈匣和儲氣罐 -----
    // 外層只負責把槍口轉向前方；裡面那層 g 做後座力、換彈匣的動作（g 的 +z＝槍口方向）
    if (b.handslotr) { const outer = new THREE.Group(); outer.rotation.y = Math.PI / 2; b.handslotr.add(outer); const g = new THREE.Group(); outer.add(g);
      g.add(mk(GEO.box, wood, 0, -0.06, -0.5, 0.16, 0.26, 0.55));                      // 槍托
      g.add(mk(GEO.box, steel, 0, 0.04, 0.12, 0.2, 0.24, 0.75));                       // 機匣
      const bar = mk(GEO.cyl8, dark, 0, 0.1, 1.05, 0.07, 1.2, 0.07); bar.rotation.x = Math.PI / 2; g.add(bar);   // 槍管
      const mz = mk(GEO.box, steel, 0, 0.1, 1.68, 0.16, 0.14, 0.16); g.add(mz);         // 砲口制退器
      const sc = mk(GEO.cyl8, dark, 0, 0.28, 0.2, 0.07, 0.5, 0.07); sc.rotation.x = Math.PI / 2; g.add(sc); const ln = mk(GEO.cyl8, glass, 0, 0.28, 0.46, 0.06, 0.02, 0.06); ln.rotation.x = Math.PI / 2; g.add(ln);   // 瞄準鏡
      const mag = mk(GEO.box, brass, 0, -0.2, 0.15, 0.12, 0.3, 0.18); g.add(mag); c.btMag = mag;   // 彈匣
      const tank = mk(GEO.cyl8, brass, 0.16, 0.02, 0.45, 0.07, 0.4, 0.07); tank.rotation.x = Math.PI / 2; g.add(tank);   // 儲氣罐
      for (let i = 0; i < 3; i++) { const p = mk(GEO.torus, copper, -0.12, 0.08, 0.3 + i * 0.25, 0.07, 0.07, 0.4); p.rotation.y = Math.PI / 2; g.add(p); }   // 外露的銅管
      const pipe = mk(GEO.cyl8, copper, -0.12, 0.14, 0.6, 0.03, 0.75, 0.03); pipe.rotation.x = Math.PI / 2; g.add(pipe);
      for (let i = 0; i < 4; i++) g.add(mk(GEO.sphLow, brass, 0.11, 0.12, -0.1 + i * 0.18, 0.03, 0.03, 0.03));   // 鉚釘
      c.btGun = g; } },
});

// ---------- 音效（合成的）----------
const _sfx22 = sfx;
sfx = function (k) {
  if (!/^bt_/.test(k)) return _sfx22(k);
  if (typeof SFX_VOL !== 'undefined' && SFX_VOL.v <= 0) return;
  try { switch (k) {
    case 'bt_shot': sNoise(0.12, 0.14, 2600, 500, 'lowpass', 0.2); sTone('square', 180, 60, 0.08, 0.05, 0.002); break;   // 槍聲：短促的爆裂
    case 'bt_snipe': sNoise(0.25, 0.2, 3000, 300, 'lowpass', 0.3); sTone('square', 140, 40, 0.2, 0.08, 0.002); break;
    case 'bt_missile': sNoise(0.35, 0.1, 900, 300, 'bandpass', 0.6); sTone('sawtooth', 220, 440, 0.3, 0.03, 0.01); break;   // 飛彈：咻
    case 'bt_boom': sNoise(0.35, 0.12, 700, 80, 'lowpass', 0.5); sTone('sine', 90, 40, 0.3, 0.07, 0.005); break;
    case 'bt_bigboom': sNoise(1.0, 0.25, 500, 50, 'lowpass', 0.6); sTone('sine', 70, 30, 0.9, 0.14, 0.01); break;
    case 'bt_reload': sTone('square', 900, 700, 0.05, 0.03, 0.002); sNoise(0.08, 0.05, 3000, 1200, 'highpass', 0.5); break;   // 退彈匣：喀
    case 'bt_reload_end': sTone('square', 700, 1100, 0.06, 0.035, 0.002); sTone('square', 1200, 900, 0.05, 0.03, 0.08); break;   // 上膛：喀嚓
    case 'bt_cover': sTone('sine', 1200, 600, 0.9, 0.04, 0.05); sTone('sine', 1100, 550, 0.9, 0.03, 0.4); break;   // 呼叫砲火：高空的呼嘯
  } } catch (e) {}
};
