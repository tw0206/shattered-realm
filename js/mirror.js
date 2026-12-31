'use strict';
// ================= 第四難度「冥潭淵鏡」：首領換成英雄的倒影 =================
// 每個首領波，三條路的怪全部集中走中路，並出現一位隨機英雄的倒影（比本尊大、整隻染成深色單色），有一小招、一大招，出手前一樣有地面預警；左右兩路的隊友會回中路一起守。
// 另外：電腦隊友看到預警圈會試著走出去（所有難度、所有首領的預警都適用）。
// 這個檔案要在 bossai.js、voice.js、squad.js 之後載入。

// ---------- 冥潭淵鏡的可調設定：打起來太難或太簡單，改這裡的數字就好 ----------
const MIRROR_CFG = {
  gather: false,     // true＝首領波所有怪集中走中路、只出一隻倒影、隊友回中路；false＝三條路各自出兵、各一隻倒影
  hold: false,       // true＝首領波沒清完不會有下一波，也不能提前召喚
  bossMobs: 1.5,     // 首領波每條路的小怪數量倍率（相對於這個難度原本首領波的量）
  sideHp: 0.5,       // 左右兩路倒影的血量（相對於中路那隻）
  speed: 1.08,       // 倒影的走路速度倍率（相對於一般首領）
  atkInt: 1.2,       // 倒影的普攻間隔倍率（越大打得越慢）
  cdRate: 0.875,     // 倒影招式冷卻的流速（越小出招越慢）
};

// ---------- 預警範圍登記：給電腦隊友閃避用 ----------
const DANGER = [];
function dangerAdd(x, z, r, dur) { DANGER.push({ x, z, r, t: G.t + dur, id: (dangerAdd.n = (dangerAdd.n || 0) + 1) }); }
const _bWarn = B.warn;
B.warn = function (x, z, r, dur, col, fn) { dangerAdd(x, z, r, dur); return _bWarn.call(this, x, z, r, dur, col, fn); };
// 電腦隊友的閃避：站在預警圈裡、而且還來得及走出去，就往最近的圈外走。不是每次都反應得過來（越難的難度反應越好）
function aiDodge(h) {
  if (!DANGER.length) return false;
  for (let i = DANGER.length - 1; i >= 0; i--) if (G.t > DANGER[i].t) DANGER.splice(i, 1);
  if (h.stunT > 0 || h.action || h.channel) return false;
  let zone = null, deep = -1e9;
  for (const d of DANGER) { const dd = Math.hypot(h.x - d.x, h.z - d.z), ins = d.r + h.radius + 0.4 - dd; if (ins <= 0) continue;
    if (!h.dodgeSeen) h.dodgeSeen = {}; if (h.dodgeSeen[d.id] === undefined) h.dodgeSeen[d.id] = Math.random() < (G.diffKey === 'normal' ? 0.7 : G.diffKey === 'hard' ? 0.82 : 0.94);   // 這一次有沒有反應過來
    if (!h.dodgeSeen[d.id]) continue;
    if (ins / Math.max(3, getSpeed(h)) > d.t - G.t + 0.6) continue;   // 怎麼走都來不及：不白跑，繼續打
    if (ins > deep) { deep = ins; zone = d; } }
  if (!zone) return false;
  let dx = h.x - zone.x, dz = h.z - zone.z, l = Math.hypot(dx, dz);
  if (l < 0.3) { const a = (h.id * 2.4) % 6.283; dx = Math.sin(a); dz = Math.cos(a); l = 1; }
  const out = zone.r + h.radius + 1.6; let tx = zone.x + dx / l * out, tz = zone.z + dz / l * out;
  // 一整排相連的預警圈：只往「最深的那一圈」外面走，會走進隔壁的圈、再被逼回來，在兩圈之間抖。
  // 改成找一個不在任何預警圈裡、走起來最近的點（例如往旁邊橫移出整排）；找不到才照舊往外走
  const safe = (x, z) => x > -MAP + 2 && x < MAP - 2 && z > -MAP + 2 && z < MAP - 2 && DANGER.every(d => Math.hypot(x - d.x, z - d.z) > d.r + h.radius + 0.6);
  // 已經選好安全的落腳點、而且它還是安全的：照原路走，不要每格重選（重選也會抖）
  if (h.dodging && h.order && h.order.type === 'move' && safe(h.order.x, h.order.z)) { h.dodgeWait = Math.max(h.dodgeWait || 0, zone.t + 0.2); return true; }
  if (!safe(tx, tz)) { let best = null; for (let d = 1; d <= 16 && !best; d += 0.75) for (let k = 0; k < 16; k++) { const an = k / 16 * 6.2832, x = h.x + Math.sin(an) * d, z = h.z + Math.cos(an) * d;
      if (!safe(x, z)) continue; const sc = d - 0.3 * ((x - h.x) * dx + (z - h.z) * dz) / l / d; if (!best || sc < best.sc) best = { x, z, sc }; }
    if (best) { const ddx = best.x - h.x, ddz = best.z - h.z, ll = Math.hypot(ddx, ddz) || 1; tx = best.x + ddx / ll * 0.8; tz = best.z + ddz / ll * 0.8; } }
  h.order = { type: 'move', x: clamp(tx, -MAP + 2, MAP - 2), z: clamp(tz, -MAP + 2, MAP - 2) }; h.target = null;
  h.dodgeWait = Math.max(h.dodgeWait || 0, zone.t + 0.2);   // 這一招落下之前都不要再走回去
  return true;
}
const _aiHeroDodge = aiHero;
aiHero = function (h, dt) { mirrorGather(h); if (h.alive && !h.retreat && aiDodge(h)) { h.dodging = true; return; }
  // 已經走出圈外、但那一招還沒落下：站在圈外等（射程夠的照樣打），不要走回去又被逼出來，在圈邊來回抖
  if (h.dodging && h.alive && G.t < (h.dodgeWait || 0)) { if (!h.order || h.order.type !== 'move' || Math.hypot(h.order.x - h.x, h.order.z - h.z) < 0.6) h.order = { type: 'hold' }; return; }
  if (h.dodging) { h.dodging = false; h.order = null; h.aiT = 0; } _aiHeroDodge(h, dt); };
// 冥潭淵鏡的首領波：怪都走中路，左右兩路的隊友（含遊走隊友）回中路一起守；首領波打完、或自己那條路還有殘兵時回原本的崗位
function mirrorGather(h) {
  // 倒影還活著（或這一波的倒影還沒出場）就算首領戰進行中——就算下一波已經開始也一樣；自己那條路有敵人時先回去顧自己的路
  const on = MIRROR_CFG.gather && G.diff && G.diff.mirror && G.state === 'play' && (units.some(u => u.alive && u.mirror) || (G.wave > 0 && G.wave % 5 === 0 && G.spawnQ.some(q => q.type === 'boss')));
  const own = Math.min(2, Math.floor(h.roamHome === undefined ? h.lane : h.roamHome));
  const want = on && own !== 1 && !units.some(u => u.alive && u.team === 'enemy' && !u.neutral && u.lane === own);
  if (want) { if (!h.guard0) h.guard0 = h.guard; const gp = PATHS[1][3], i = G.heroes.indexOf(h); h.guard = { x: gp[0] + ((i % 3) - 1) * 3.2, z: gp[1] + 3 + (i % 2) * 2.4 }; if (h.roam) { h.hunt = null; h.roamT = G.t + 1.5; } }
  else if (h.guard0) { h.guard = h.guard0; h.guard0 = null; }
}
const _resetWorldMirror = resetWorld;
resetWorld = function () { DANGER.length = 0; G.mutWave = 0; return _resetWorldMirror.apply(this, arguments); };

// ---------- 倒影的外觀：英雄本尊的模型，放大、整隻染成深潭色，眼睛與身周帶冷光 ----------
const MIRROR_COL = 0x07182a, MIRROR_GLOW = 0x40d0ff, MIRROR_SKILL = 0xd81c2c;   // MIRROR_SKILL：倒影所有招式一律暗紅色系，跟我方英雄的同名招式分得開
let MIRROR_NEXT = null;
function mirrorModel(key) {
  const look = HERO_LOOK[key], cfg = Object.assign({ shadow: true }, look, { skin: 'mirror_' + key, recolor: { all: true, sat: 0, lit: 0.7 }, mul: 0x16405e, emissive: 0x020a10, holdMul: 0x16405e, holdEmissive: 0x020a10, extra: null });
  const c = makeChar(cfg);
  try { if (HERO_PARTS[key]) HERO_PARTS[key](c.bones, c); } catch (e) { console.error(e); }
  // 倒影也穿上「芳華引墨」的新造型（looks2.js）：跟本尊一樣的披風、裙襬、光環，下面再統一染成深色。會飄的布帶不掛（倒影沒有顏色）
  try { if (typeof LOOK_NOPOUCH !== 'undefined' && LOOK_NOPOUCH[key] && look) lkNoPouch(c, look.base); if (typeof LOOK2 !== 'undefined' && LOOK2[key]) LOOK2[key](c.bones, c); } catch (e) { console.error('mirror looks2', key, e); }
  // 另外掛上去的零件（斗笠、劍、裝飾）不吃貼圖染色：一律換成同一個深色材質
  const flat = M(0x061724, 0x010508); c.root.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && o.material) { o.material = flat; o.layers.set(0); } if (o.isSprite) o.visible = false; });
  c.model.traverse(o => { if (o.isSkinnedMesh && /Eyes/.test(o.name)) o.material = MIRROR_EYE; });
  // 腳下：本尊英雄的法陣圖樣，染成倒影的冷藍色（bossrunes.js）
  bossRuneOn(c.root, key, MIRROR_GLOW, 1.05);
  if (typeof glowMat === 'function') { const g = new THREE.Sprite(glowMat(MIRROR_GLOW, 0.35)); g.position.set(0, 1.1, 0); g.scale.set(2.6, 3.4, 1); c.root.add(g); }
  return { root: c.root, char: c, anim: animChar };
}
const MIRROR_EYE = new THREE.MeshBasicMaterial({ color: 0x7fe8ff, skinning: true });
// 倒影不掛原本首領的岩石、光環等裝飾
if (typeof attachBossFx === 'function') { const _attachBossFxMirror = attachBossFx; attachBossFx = function (u) { if (MIRROR_NEXT) return; return _attachBossFxMirror(u); }; }
const _enemyModelMirror = enemyModel;
enemyModel = function (type, col) { if (type === 'boss' && MIRROR_NEXT) { try { return mirrorModel(MIRROR_NEXT); } catch (e) { console.error(e); } } return _enemyModelMirror(type, col); };

// ---------- 每個首領波三條路各一位，隨機不重複（16 位輪完才會再出現） ----------
function mirrorPick() {
  if (!G.mirrorBag || !G.mirrorBag.length) G.mirrorBag = HERO_KEYS.slice().sort(() => Math.random() - 0.5);
  return G.mirrorBag.pop();
}
const mirrorName = key => TR`鏡・${HEROES[key].name.split('·')[1]}`;
const _spawnEnemyMirror = spawnEnemy;
spawnEnemy = function (type, lane, w) {
  if (type !== 'boss' || !G.diff || !(G.diff.mirror || G.mutWave === w)) return _spawnEnemyMirror(type, lane, w);   // G.mutWave：其他難度的首領波變異（見 mirror_scene.js）
  const key = mirrorPick(), def = HEROES[key]; MIRROR_NEXT = key; let u; try { u = _spawnEnemyMirror(type, lane, w); } finally { MIRROR_NEXT = null; }
  u.mirror = key; u.name = mirrorName(key); u.bd = Object.assign({}, u.bd, { name: u.name, col: MIRROR_COL });
  const rng = (def.base && def.base.range) || 2; if (rng > 4) { u.atkRange = Math.min(9, rng); u.proj = MIRROR_SKILL; u.aggro = 11; }
  u.mid = lane === 1;   // 中路那一位是這一波的主角：體型再大一點，而且只有牠放大招時會出聲
  u.speed *= MIRROR_CFG.speed; u.atkInt *= MIRROR_CFG.atkInt;
  if (!u.mid) { u.hp = u.maxHp = u.hp * MIRROR_CFG.sideHp; }   // 左右兩路是比較小隻的倒影
  if (u.mesh) u.mesh.scale.multiplyScalar(u.mid ? 0.94 : 0.8); if (u.mid) { u.radius *= 1.12; u.height *= 1.15; }   // 英雄模型本來就比骷髏首領高，縮一點才不會大得離譜（還是比本尊大很多）
  msg(TR`冥潭淵鏡映出了「${def.name.split('·')[1]}」的倒影！`, 'bad');
  return u;
};
// 倒影的招式表接到首領技能系統上；原本首領的登場／倒下台詞在這個難度不播
const _bossAbilityMirror = bossAbility;
bossAbility = function (u, dt) { if (u.mirror && !u.kit) { const k = MIRROR_KITS[u.mirror] || MIRROR_KITS.knight; u.kit = k.map(a => ({ a, t: a.first })); u.gcd = 2.5; }
  if (!u.mirror) return _bossAbilityMirror(u, dt);
  const o = MIRROR_FX; MIRROR_FX = true; try { return _bossAbilityMirror(u, dt * MIRROR_CFG.cdRate); } finally { MIRROR_FX = o; } };   // 招式的冷卻也走得比較慢（等於每招間隔多三分之一）
// ---------- 倒影的招式一律暗紅色 ----------
// 一般特效是「疊加發光」，紅色疊在亮綠的草地上會變成黃白色，看不出是紅的；所以倒影出招期間產生的特效改成不發光的實色暗紅。
// 做法：倒影出招時立起 MIRROR_FX 旗標；這期間建立的特效材質一律換成暗紅，而且它們之後的更新與收尾（預警結束才爆開的那一下）也在旗標下執行。
const _fxMatMirror = fxMat;
fxMat = function (color, op = 1, map) {
  if (!MIRROR_FX) return _fxMatMirror(color, op, map);
  const c = new THREE.Color(color), lum = c.r * 0.3 + c.g * 0.59 + c.b * 0.11;
  const m = new THREE.MeshBasicMaterial({ color: lum > 0.6 ? 0x7a0810 : lum > 0.25 ? 0x4a040a : 0x220206, transparent: true, opacity: Math.min(1, op * 1.5), depthWrite: false, side: THREE.DoubleSide, map: map || null });
  m.userData.fx = true; m.userData.mir = true; return m;
};
const _addFxMirror = addFx;
addFx = function (obj, dur, update, onEnd) {
  if (!MIRROR_FX) return _addFxMirror(obj, dur, update, onEnd);
  const wrap = fn => fn && function () { const o = MIRROR_FX; MIRROR_FX = true; try { return fn.apply(this, arguments); } finally { MIRROR_FX = o; } };
  return _addFxMirror(obj, dur, wrap(update), wrap(onEnd));
};
if (typeof bossLine === 'function') { const _bossLineMirror = bossLine; bossLine = function (w, k, name) { if (G.diff && (G.diff.mirror || G.mutWave === w)) return; return _bossLineMirror(w, k, name); }; }
// 倒影放大招時，用本尊的語音壓低音調念出來
function mirrorVoice(key, line) {
  if (typeof VOICE === 'undefined' || !(VOICE.vol > 0)) return;
  try { const a = new Audio('voice/' + key + '_' + line + '.mp3'); a.preservesPitch = false; a.mozPreservesPitch = false; a.webkitPreservesPitch = false; a.playbackRate = 0.78; a.volume = clamp(VOICE.vol * 0.9, 0, 1); a.play().catch(() => {}); } catch (e) {}
}

// ---------- 倒影招式用的工具（都建立在首領技能的 B 上） ----------
const MB = {
  tgt(u, r) { const l = B.heroes(u, r); return l.length ? l[(Math.random() * l.length) | 0] : nearestAlly(u.x, u.z, r, true); },
  ang(u, t) { return Math.atan2(t.x - u.x, t.z - u.z); },
  ult(u, name) { B.say(u, name, '#ff4030'); if (u.mid) mirrorVoice(u.mirror, 'r'); fxRing(u.x, u.z, 5, MIRROR_SKILL, 0.6); fxPillar(u.x, u.z, MIRROR_SKILL, 1.6, 10, 0.6); },
  // 直線預警：從 (x,z) 朝 ang 方向、長 len、半寬 w
  line(u, x, z, ang, len, w, dur, col, fn) {
    const nx = Math.sin(ang), nz = Math.cos(ang), m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), fxMat(col, 0.2)); m.geometry.userData.fx = true;
    m.rotation.set(-Math.PI / 2, 0, ang); m.position.set(x + nx * len / 2, 0.16, z + nz * len / 2);
    for (let d = w; d < len + w; d += w * 1.4) dangerAdd(x + nx * d, z + nz * d, w, dur);
    addFx(m, dur, (f, k) => { m.scale.set(w * 2, Math.max(0.05, len), 1); m.material.opacity = 0.14 + 0.26 * k; }, () => fn(nx, nz));
  },
  hitLine(u, x, z, nx, nz, len, w, mul, fn) { for (const a of units) if (a.alive && a.team === 'ally' && a.kind !== 'core') { const dx = a.x - x, dz = a.z - z, al = dx * nx + dz * nz, pe = Math.abs(dx * nz - dz * nx); if (al > -a.radius && al < len + a.radius && pe < w + a.radius) { damage(u, a, u.dmg * mul, true); if (fn) fn(a); } } },
  // 扇形預警：以首領為頂點、朝 ang、半徑 len、半角 half（弧度）
  cone(u, ang, len, half, dur, col, fn) {
    const x = u.x, z = u.z, m = new THREE.Mesh(new THREE.CircleGeometry(1, 20, Math.PI / 2 - half, half * 2), fxMat(col, 0.2)); m.geometry.userData.fx = true;
    m.rotation.set(-Math.PI / 2, 0, ang + Math.PI); m.position.set(x, 0.16, z);
    for (let d = len * 0.35; d <= len; d += len * 0.32) for (let a = -half * 0.6; a <= half * 0.61; a += half * 0.6) dangerAdd(x + Math.sin(ang + a) * d, z + Math.cos(ang + a) * d, Math.max(1.6, d * Math.sin(half * 0.45) + 0.8), dur);
    addFx(m, dur, (f, k) => { m.scale.setScalar(Math.max(0.05, len * (0.25 + 0.75 * k))); m.material.opacity = 0.14 + 0.26 * k; }, () => fn(x, z));
  },
  hitCone(u, x, z, ang, len, half, mul, fn) { const nx = Math.sin(ang), nz = Math.cos(ang), ch = Math.cos(half); for (const a of units) if (a.alive && a.team === 'ally' && a.kind !== 'core') { const dx = a.x - x, dz = a.z - z, d = Math.hypot(dx, dz); if (d < len + a.radius && (d < 1.5 || (dx * nx + dz * nz) / d > ch)) { damage(u, a, u.dmg * mul, true); if (fn) fn(a, d); } } },
  // 持續傷害的區域：dur 秒內每 0.5 秒打一次
  zone(u, x, z, r, dur, mul, col, fn) { const m = new THREE.Mesh(DISC_GEO, fxMat(col, 0.22)); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.15, z); m.scale.setScalar(r); let acc = 0; dangerAdd(x, z, r, dur);
    addFx(m, dur, (f, k, dt) => { m.material.opacity = 0.16 + 0.1 * Math.sin(f.t * 8); acc += dt; if (acc >= 0.5) { acc -= 0.5; if (u.alive) { B.hit(u, x, z, r, mul, fn); fxRing(x, z, r, col, 0.4); } } }); },
  burn(a, u, mul, dur, col) { let acc = 0; addBuff(a, { id: 'mirburn', dur, tick(v, dt) { acc += dt; if (acc >= 0.5) { acc -= 0.5; if (u.alive) { damage(u, v, u.dmg * mul, true); fxBurst(v.x, 1.2, v.z, col, 3, 3, 0.16, 0.35); } } } }); },
  push(a, x, z, d) { if (a.kind === 'tower' || a.kind === 'core') return; const dx = a.x - x, dz = a.z - z, l = Math.hypot(dx, dz) || 1; a.x = clamp(a.x + dx / l * d, -MAP + 2, MAP - 2); a.z = clamp(a.z + dz / l * d, -MAP + 2, MAP - 2); },
  dash(u, x, z, dur) { const sx = u.x, sz = u.z; addFx(new THREE.Group(), dur, (f, k) => { if (!u.alive) return; u.x = sx + (x - sx) * k; u.z = sz + (z - sz) * k; }); },
};

// ---------- 16 位倒影的招式：每位一小招（冷卻短）、一大招（冷卻長，會喊本尊的台詞） ----------
const MIRROR_KITS = {
  // 艾德溫：盾擊衝鋒（直線衝過去撞暈）／審判隕擊（落點大範圍重擊）
  knight: [
    { cd: 8, first: 4, need: u => MB.tgt(u, 13), cast(u) { const t = MB.tgt(u, 13), ang = MB.ang(u, t), len = 11; B.say(u, TR('盾擊衝鋒'), '#ff6a5a');
      MB.line(u, u.x, u.z, ang, len, 2.2, 0.8, 0xd81c2c, (nx, nz) => { if (!u.alive) return; const sx = u.x, sz = u.z; MB.dash(u, sx + nx * (len - 2), sz + nz * (len - 2), 0.25); MB.hitLine(u, sx, sz, nx, nz, len, 2.2, 1.3, a => stun(a, 1)); fxBeam(V3(sx, 1.5, sz), V3(sx + nx * len, 1.5, sz + nz * len), 0xff5a48, 0.35, 0.6); G.shake = Math.max(G.shake, 0.4); sfx('boom2'); }); } },
    { cd: 17, first: 10, need: u => MB.tgt(u, 16), cast(u) { const t = MB.tgt(u, 16), x = t.x, z = t.z; MB.ult(u, TR('審判隕擊'));
      B.warn(x, z, 5.5, 1.4, 0xd81c2c, () => { B.hit(u, x, z, 5.5, 2.2, a => stun(a, 0.8)); fxPillar(x, z, 0xff5a48, 3.5, 16, 0.5); fxRing(x, z, 5.5, 0xff5a48, 0.6); fxBurst(x, 0.6, z, 0xff5a48, 30, 12, 0.35, 0.7); G.shake = Math.max(G.shake, 0.7); sfx('boom'); }); } },
  ],
  // 凌雲：劍氣（直線穿透）／劍陣降臨（落點劍陣持續傷害）
  sword: [
    { cd: 6, first: 3, need: u => MB.tgt(u, 15), cast(u) { const t = MB.tgt(u, 15), ang = MB.ang(u, t); B.say(u, TR('御風劍氣'), '#ff6a5a');
      MB.line(u, u.x, u.z, ang, 14, 2.3, 0.7, 0xff5a48, (nx, nz) => { if (!u.alive) return; MB.hitLine(u, u.x, u.z, nx, nz, 14, 2.3, 1.2); fxBeam(V3(u.x, 1.4, u.z), V3(u.x + nx * 14, 1.4, u.z + nz * 14), 0xff5a48, 0.3, 0.45); for (let i = 2; i < 14; i += 3) fxSlash(u.x + nx * i, u.z + nz * i, Math.atan2(nx, nz), 0xff5a48, 2); sfx('slash'); }); } },
    { cd: 18, first: 10, need: u => MB.tgt(u, 15), cast(u) { const t = MB.tgt(u, 15), x = t.x, z = t.z; MB.ult(u, TR('劍陣降臨'));
      B.warn(x, z, 6, 1.3, 0xff5a48, () => { B.hit(u, x, z, 6, 1.2); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; fxPillar(x + Math.cos(a) * 5, z + Math.sin(a) * 5, 0xff5a48, 0.5, 9, 0.5); } G.shake = Math.max(G.shake, 0.5); sfx('boom2'); MB.zone(u, x, z, 6, 4, 0.3, 0xff5a48, a => addBuff(a, { id: 'mirslow', dur: 0.7, ms: -0.35 })); }); } },
  ],
  // 希芙拉：星塵彈（兩個落點）／黑洞（把人往中心吸，最後坍縮爆炸）
  mage: [
    { cd: 7, first: 3, need: u => B.foes(u, 16).length, cast(u) { B.say(u, TR('星塵彈'), '#ff6a5a');
      B.foes(u, 16).sort(() => Math.random() - 0.5).slice(0, 2).forEach((t, i) => { const x = t.x, z = t.z; B.later(i * 0.3, () => B.warn(x, z, 3.4, 0.9, 0xd81c2c, () => { B.hit(u, x, z, 3.4, 1.3); fxRing(x, z, 3.4, 0xd81c2c, 0.5); fxBurst(x, 0.8, z, 0xff5a48, 14, 7, 0.25, 0.5); sfx('boom2'); })); }); } },
    { cd: 19, first: 11, need: u => MB.tgt(u, 15), cast(u) { const t = MB.tgt(u, 15), x = t.x, z = t.z; MB.ult(u, TR('黑洞'));
      B.warn(x, z, 7, 1.6, 0xd81c2c, () => { let acc = 0; const m = new THREE.Mesh(DISC_GEO, fxMat(0x7a0c18, 0.5)); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.17, z); m.scale.setScalar(7); dangerAdd(x, z, 7, 3);
        addFx(m, 3, (f, k, dt) => { m.rotation.z += dt * 6; acc += dt; for (const a of units) if (a.alive && a.team === 'ally' && a.kind === 'hero' && dist2(a.x, a.z, x, z) < 49) { const dx = x - a.x, dz = z - a.z, d = Math.hypot(dx, dz); if (d > 0.6) { a.x += dx / d * 3.2 * dt; a.z += dz / d * 3.2 * dt; } }
          if (acc >= 0.5) { acc -= 0.5; if (u.alive) B.hit(u, x, z, 7, 0.3); } }, () => { if (!u.alive) return; B.hit(u, x, z, 7, 1.6, a => stun(a, 0.6)); fxRing(x, z, 7, 0xd81c2c, 0.6); fxBurst(x, 1, z, 0xff5a48, 34, 12, 0.35, 0.7); G.shake = Math.max(G.shake, 0.7); sfx('boom'); }); }); } },
  ],
  // 白綾：狐火（追著三個人各一團）／九尾天狐（前方大扇形狐火，燒傷）
  fox: [
    { cd: 7, first: 3, need: u => B.foes(u, 15).length, cast(u) { B.say(u, TR('狐火'), '#ff6a5a');
      B.foes(u, 15).sort(() => Math.random() - 0.5).slice(0, 3).forEach((t, i) => { const x = t.x, z = t.z; B.later(i * 0.2, () => B.warn(x, z, 2.6, 0.9, 0xd81c2c, () => { B.hit(u, x, z, 2.6, 1.0, a => MB.burn(a, u, 0.12, 2.5, 0xd81c2c)); fxPillar(x, z, 0xd81c2c, 1.6, 7, 0.4); fxBurst(x, 0.8, z, 0xff5a48, 10, 6, 0.22, 0.5); sfx('fire'); })); }); } },
    { cd: 18, first: 10, need: u => MB.tgt(u, 11), cast(u) { const t = MB.tgt(u, 11), ang = MB.ang(u, t); MB.ult(u, TR('九尾天狐'));
      MB.cone(u, ang, 11, 0.62, 1.2, 0xd81c2c, (x, z) => { if (!u.alive) return; MB.hitCone(u, x, z, ang, 11, 0.62, 1.7, a => MB.burn(a, u, 0.15, 3, 0xd81c2c)); for (let i = 0; i < 9; i++) { const a = ang + (i - 4) * 0.15; fxPillar(x + Math.sin(a) * (4 + i % 3 * 3), z + Math.cos(a) * (4 + i % 3 * 3), 0xd81c2c, 1.2, 8, 0.5); } G.shake = Math.max(G.shake, 0.5); sfx('fire'); }); } },
  ],
  // 布蘭：裂地斬（前方扇形，緩速）／不滅狂怒（自己狂暴一段時間：打得更快更痛、吸血）
  berserk: [
    { cd: 7, first: 3, need: u => MB.tgt(u, 9), cast(u) { const t = MB.tgt(u, 9), ang = MB.ang(u, t); B.say(u, TR('裂地斬'), '#ff6a5a'); u.swingT = 0.5;
      MB.cone(u, ang, 9, 0.7, 0.8, 0xd81c2c, (x, z) => { if (!u.alive) return; MB.hitCone(u, x, z, ang, 9, 0.7, 1.5, a => addBuff(a, { id: 'mirslow', dur: 2, ms: -0.4 })); for (let i = 2; i <= 8; i += 2) fxPillar(x + Math.sin(ang) * i, z + Math.cos(ang) * i, 0xd81c2c, 1, 5, 0.4); fxBurst(x + Math.sin(ang) * 4, 0.5, z + Math.cos(ang) * 4, 0xd81c2c, 22, 9, 0.35, 0.6); G.shake = Math.max(G.shake, 0.5); sfx('boom2'); }); } },
    { cd: 20, first: 12, cast(u) { MB.ult(u, TR('不滅狂怒')); fxPillar(u.x, u.z, 0xd81c2c, 2.5, 12, 0.8); fxRing(u.x, u.z, 7, 0xd81c2c, 0.8); sfx('boss'); const d0 = u.dmg, a0 = u.atkInt; u.dmg = d0 * 1.5; u.atkInt = a0 * 0.6; let acc = 0;
      addFx(new THREE.Group(), 6, (f, k, dt) => { acc += dt; if (acc >= 0.4) { acc -= 0.4; if (u.alive) { fxRing(u.x, u.z, 3, 0xd81c2c, 0.4); u.hp = Math.min(u.maxHp, u.hp + u.maxHp * 0.004); } } }, () => { u.dmg = d0; u.atkInt = a0; }); } },
  ],
  // 薇拉：穿雲三箭（三道直線）／箭雨（落點連下四波）
  ranger: [
    { cd: 7, first: 3, need: u => MB.tgt(u, 17), cast(u) { const t = MB.tgt(u, 17), ang = MB.ang(u, t); B.say(u, TR('穿雲三箭'), '#ff6a5a');
      for (const o of [-0.3, 0, 0.3]) MB.line(u, u.x, u.z, ang + o, 16, 1.2, 0.8, 0xd81c2c, (nx, nz) => { if (!u.alive) return; MB.hitLine(u, u.x, u.z, nx, nz, 16, 1.2, 1.1); fxBeam(V3(u.x, 1.6, u.z), V3(u.x + nx * 16, 1.2, u.z + nz * 16), 0xff5a48, 0.25, 0.2); sfx('shoot'); }); } },
    { cd: 18, first: 10, need: u => MB.tgt(u, 17), cast(u) { const t = MB.tgt(u, 17), x = t.x, z = t.z; MB.ult(u, TR('箭雨'));
      for (let w = 0; w < 4; w++) B.later(w * 0.7, () => B.warn(x, z, 6, 0.9, 0xd81c2c, () => { if (!u.alive) return; B.hit(u, x, z, 6, 0.75); for (let i = 0; i < 10; i++) { const a = Math.random() * 6.283, r = Math.random() * 5.5; fxPillar(x + Math.cos(a) * r, z + Math.sin(a) * r, 0xff5a48, 0.25, 9, 0.3); } fxRing(x, z, 6, 0xd81c2c, 0.4); sfx('shoot'); })); } },
  ],
  // 夜鴉：影襲（瞬間出現在最遠的英雄身邊斬擊）／手裏劍風暴（自身周圍大範圍，流血）
  ninja: [
    { cd: 8, first: 4, need: u => B.heroes(u, 15).length, cast(u) { const t = B.heroes(u, 15).sort((a, b) => dist(b, u) - dist(a, u))[0], x = t.x, z = t.z; B.say(u, TR('影襲'), '#ff6a5a');
      B.warn(x, z, 3.2, 0.8, 0xd81c2c, () => { if (!u.alive) return; fxBurst(u.x, 1.5, u.z, 0x7a0c18, 16, 6, 0.3, 0.5); u.x = x; u.z = z; B.hit(u, x, z, 3.2, 1.6); fxSlash(x, z, 0, 0xd81c2c, 3.2); fxSlash(x, z, 1.57, 0xd81c2c, 3.2); fxBurst(x, 1.2, z, 0xd81c2c, 14, 8, 0.2, 0.4); sfx('slash'); }); } },
    { cd: 17, first: 10, need: u => B.foes(u, 8).length, cast(u) { MB.ult(u, TR('手裏劍風暴'));
      B.warn(u.x, u.z, 7.5, 1.5, 0xd81c2c, () => { if (!u.alive) return; B.hit(u, u.x, u.z, 7.5, 1.6, a => MB.burn(a, u, 0.14, 3, 0xd81c2c)); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; fxBeam(V3(u.x, 1.4, u.z), V3(u.x + Math.cos(a) * 7.5, 1.2, u.z + Math.sin(a) * 7.5), 0xd81c2c, 0.3, 0.12); } fxRing(u.x, u.z, 7.5, 0xd81c2c, 0.5); G.shake = Math.max(G.shake, 0.5); sfx('slash'); }); } },
  ],
  // 無塵：伏虎踢（前方扇形踢飛）／金剛伏魔（落地重擊，暈眩）
  monk: [
    { cd: 6, first: 3, need: u => MB.tgt(u, 7), cast(u) { const t = MB.tgt(u, 7), ang = MB.ang(u, t); B.say(u, TR('伏虎踢'), '#ff6a5a'); u.swingT = 0.4;
      MB.cone(u, ang, 7, 0.85, 0.6, 0xff5a48, (x, z) => { if (!u.alive) return; MB.hitCone(u, x, z, ang, 7, 0.85, 1.2, a => MB.push(a, x, z, 5)); fxSlash(x + Math.sin(ang) * 3, z + Math.cos(ang) * 3, ang, 0xff5a48, 4); fxBurst(x + Math.sin(ang) * 3, 1, z + Math.cos(ang) * 3, 0xff5a48, 16, 9, 0.25, 0.5); sfx('boom2'); }); } },
    { cd: 17, first: 9, need: u => B.foes(u, 9).length, cast(u) { MB.ult(u, TR('金剛伏魔'));
      B.warn(u.x, u.z, 8, 1.7, 0xff5a48, () => { if (!u.alive) return; B.hit(u, u.x, u.z, 8, 1.9, a => stun(a, 1.2)); fxPillar(u.x, u.z, 0xff5a48, 3, 14, 0.5); fxRing(u.x, u.z, 8, 0xff5a48, 0.7); fxRing(u.x, u.z, 5, 0xff5a48, 0.5); fxBurst(u.x, 0.5, u.z, 0xff5a48, 34, 12, 0.35, 0.7); G.shake = Math.max(G.shake, 0.8); sfx('boom'); }); } },
  ],
  // 莫緹絲：衰弱詛咒（兩位英雄攻速下降並持續受傷，躲不掉但不痛）／亡者之地（召喚一批骷髏）
  necro: [
    { cd: 9, first: 4, need: u => B.heroes(u, 15).length, cast(u) { B.say(u, TR('衰弱詛咒'), '#ff6a5a');
      for (const t of B.heroes(u, 15).sort(() => Math.random() - 0.5).slice(0, 2)) { fxRing(t.x, t.z, 2, 0xd81c2c, 0.6); fxBeam(V3(u.x, u.height * 0.7, u.z), V3(t.x, 1.4, t.z), 0xff5a48, 0.4, 0.1); addBuff(t, { id: 'mircurse', dur: 4, ias: -0.35 }); MB.burn(t, u, 0.1, 4, 0xd81c2c); } sfx('zap'); } },
    { cd: 18, first: 9, cast(u) { MB.ult(u, TR('亡者之地')); fxRing(u.x, u.z, 8, 0xd81c2c, 0.9); B.minions(u, 6, 0xd81c2c, ['crawler', 'runner', 'crawler']); } },
  ],
  // 瑟蓮：聖盾庇護（替自己和身邊的怪回血）／審判之光（三道光柱追著英雄落下）
  paladin: [
    { cd: 10, first: 5, cast(u) { B.say(u, TR('聖盾庇護'), '#ff6a5a'); fxPillar(u.x, u.z, 0xff5a48, 2.2, 12, 0.8); fxRing(u.x, u.z, 9, 0xff5a48, 0.8); sfx('buff');
      for (const e of units) if (e.alive && e.team === 'enemy' && !e.neutral && dist(e, u) < 9) { e.hp = Math.min(e.maxHp, e.hp + e.maxHp * (e === u ? 0.03 : e.boss ? 0.02 : 0.25)); fxBurst(e.x, 1.2, e.z, 0xff5a48, 5, 4, 0.18, 0.5); } } },
    { cd: 17, first: 10, need: u => B.heroes(u, 16).length, cast(u) { MB.ult(u, TR('審判之光'));
      B.heroes(u, 16).sort(() => Math.random() - 0.5).slice(0, 3).forEach((t, i) => { const x = t.x, z = t.z; B.later(i * 0.3, () => B.warn(x, z, 3.6, 1.2, 0xff5a48, () => { B.hit(u, x, z, 3.6, 1.8, a => stun(a, 0.5)); fxPillar(x, z, 0xff5a48, 2.6, 18, 0.5); fxRing(x, z, 3.6, 0xff5a48, 0.5); fxBurst(x, 0.6, z, 0xff5a48, 18, 9, 0.28, 0.6); G.shake = Math.max(G.shake, 0.4); sfx('boom2'); })); }); } },
  ],
  // 墨翎：連環雷（朝目標方向連炸三處）／機關獸群（放出一批機關怪）
  engineer: [
    { cd: 7, first: 3, need: u => MB.tgt(u, 14), cast(u) { const t = MB.tgt(u, 14), ang = MB.ang(u, t), d0 = Math.min(11, dist(u, t)); B.say(u, TR('連環雷'), '#ff6a5a');
      for (let i = 0; i < 3; i++) { const d = d0 - 3 + i * 3.2, x = u.x + Math.sin(ang) * d, z = u.z + Math.cos(ang) * d; B.later(i * 0.3, () => B.warn(x, z, 2.8, 0.9, 0xd81c2c, () => { B.hit(u, x, z, 2.8, 1.1); fxPillar(x, z, 0xff5a48, 1.8, 7, 0.4); fxBurst(x, 0.6, z, 0xff5a48, 16, 9, 0.28, 0.5); G.shake = Math.max(G.shake, 0.3); sfx('boom2'); })); } } },
    { cd: 18, first: 9, cast(u) { MB.ult(u, TR('機關獸群')); fxRing(u.x, u.z, 8, 0xd81c2c, 0.9); B.minions(u, 5, 0xd81c2c, ['runner', 'brute', 'runner', 'caster', 'runner']); } },
  ],
  // 玄霄：落雷（三位英雄頭上各一道）／天雷劫（大範圍內連續亂雷）
  taoist: [
    { cd: 7, first: 3, need: u => B.heroes(u, 16).length, cast(u) { B.say(u, TR('五雷咒'), '#ff6a5a');
      B.heroes(u, 16).sort(() => Math.random() - 0.5).slice(0, 3).forEach((t, i) => { const x = t.x, z = t.z; B.later(i * 0.25, () => B.warn(x, z, 2.8, 0.9, 0xd81c2c, () => { B.hit(u, x, z, 2.8, 1.2, a => stun(a, 0.3)); fxPillar(x, z, 0xff5a48, 0.8, 22, 0.3); fxRing(x, z, 2.8, 0xd81c2c, 0.4); fxBurst(x, 0.8, z, 0xff5a48, 10, 8, 0.2, 0.4); if (typeof flash === 'function') flash(x, z, 0xff5a48, 3, 0.25); sfx('zap'); })); }); } },
    { cd: 19, first: 11, need: u => MB.tgt(u, 16), cast(u) { const t = MB.tgt(u, 16), x = t.x, z = t.z; MB.ult(u, TR('天雷劫'));
      B.warn(x, z, 8, 1.7, 0xd81c2c, () => { for (let i = 0; i < 7; i++) B.later(i * 0.4, () => { if (!u.alive) return; const a = Math.random() * 6.283, r = Math.random() * 5.5, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; B.warn(px, pz, 3, 0.45, 0xff5a48, () => { B.hit(u, px, pz, 3, 1.0); fxPillar(px, pz, 0xff5a48, 1, 24, 0.3); fxBurst(px, 0.8, pz, 0xff5a48, 10, 9, 0.2, 0.4); if (typeof flash === 'function') flash(px, pz, 0xff5a48, 3, 0.25); G.shake = Math.max(G.shake, 0.3); sfx('zap'); }); }); }); } },
  ],
  // 伊格尼斯：炎斬（前方扇形，燒傷）／焱（自身周圍爆炎，地上留一片火）
  ignis: [
    { cd: 6, first: 3, need: u => MB.tgt(u, 9), cast(u) { const t = MB.tgt(u, 9), ang = MB.ang(u, t); B.say(u, TR('炎斬'), '#ff6a5a'); u.swingT = 0.4;
      MB.cone(u, ang, 9, 0.6, 0.7, 0xd81c2c, (x, z) => { if (!u.alive) return; MB.hitCone(u, x, z, ang, 9, 0.6, 1.3, a => MB.burn(a, u, 0.14, 3, 0xd81c2c)); fxSlash(x + Math.sin(ang) * 3, z + Math.cos(ang) * 3, ang, 0xd81c2c, 5); for (let i = 3; i <= 9; i += 3) fxBurst(x + Math.sin(ang) * i, 0.8, z + Math.cos(ang) * i, 0xd81c2c, 10, 6, 0.25, 0.5); sfx('fire'); }); } },
    { cd: 18, first: 10, need: u => B.foes(u, 9).length, cast(u) { MB.ult(u, TR('焱'));
      B.warn(u.x, u.z, 7.5, 1.6, 0xd81c2c, () => { if (!u.alive) return; const x = u.x, z = u.z; B.hit(u, x, z, 7.5, 1.7); fxPillar(x, z, 0xd81c2c, 3.5, 14, 0.6); fxRing(x, z, 7.5, 0xd81c2c, 0.6); fxBurst(x, 0.8, z, 0xd81c2c, 36, 12, 0.35, 0.7); G.shake = Math.max(G.shake, 0.7); sfx('boom'); MB.zone(u, x, z, 7.5, 4, 0.22, 0xd81c2c); }); } },
  ],
  // 獨缺敗：雙飛劍（朝兩位英雄各射一道）／萬劍歸宗（落點萬劍齊落）
  duqu: [
    { cd: 7, first: 3, need: u => B.heroes(u, 16).length, cast(u) { B.say(u, TR('御劍'), '#ff6a5a');
      B.heroes(u, 16).sort(() => Math.random() - 0.5).slice(0, 2).forEach((t, i) => { const ang = MB.ang(u, t); B.later(i * 0.25, () => MB.line(u, u.x, u.z, ang, 15, 1.6, 0.75, 0xd81c2c, (nx, nz) => { if (!u.alive) return; MB.hitLine(u, u.x, u.z, nx, nz, 15, 1.6, 1.25); fxBeam(V3(u.x, 1.5, u.z), V3(u.x + nx * 15, 1.3, u.z + nz * 15), 0xd81c2c, 0.3, 0.3); sfx('slash'); })); }); } },
    { cd: 19, first: 11, need: u => MB.tgt(u, 16), cast(u) { const t = MB.tgt(u, 16), x = t.x, z = t.z; MB.ult(u, TR('萬劍歸宗'));
      B.warn(x, z, 7, 1.5, 0xd81c2c, () => { B.hit(u, x, z, 7, 2.3); for (let i = 0; i < 18; i++) { const a = Math.random() * 6.283, r = Math.random() * 6.5; fxPillar(x + Math.cos(a) * r, z + Math.sin(a) * r, 0xff5a48, 0.3, 11, 0.4); } fxRing(x, z, 7, 0xd81c2c, 0.6); fxBurst(x, 0.8, z, 0xff5a48, 30, 12, 0.3, 0.7); G.shake = Math.max(G.shake, 0.8); sfx('boom'); }); } },
  ],
  // 拉格納：驚濤（直線大浪，把人往後推）／巨鯨躍擊（落點超大範圍，暈眩）
  ragnar: [
    { cd: 7, first: 3, need: u => MB.tgt(u, 12), cast(u) { const t = MB.tgt(u, 12), ang = MB.ang(u, t); B.say(u, TR('驚濤'), '#ff6a5a');
      MB.line(u, u.x, u.z, ang, 12, 2.4, 0.8, 0xd81c2c, (nx, nz) => { if (!u.alive) return; const x = u.x, z = u.z; MB.hitLine(u, x, z, nx, nz, 12, 2.4, 1.2, a => { if (a.kind !== 'tower') { a.x = clamp(a.x + nx * 4, -MAP + 2, MAP - 2); a.z = clamp(a.z + nz * 4, -MAP + 2, MAP - 2); } }); for (let i = 2; i <= 12; i += 2.5) { fxRing(x + nx * i, z + nz * i, 2.4, 0xff5a48, 0.45); fxBurst(x + nx * i, 0.5, z + nz * i, 0xff5a48, 8, 6, 0.2, 0.5); } sfx(typeof rgWave === 'function' ? 'w_wave' : 'boom2'); }); } },
    { cd: 20, first: 12, need: u => MB.tgt(u, 16), cast(u) { const t = MB.tgt(u, 16), x = t.x, z = t.z; MB.ult(u, TR('巨鯨躍擊')); sfx(typeof rgWave === 'function' ? 'w_whale' : 'boss');
      B.warn(x, z, 8, 1.8, 0xd81c2c, () => { B.hit(u, x, z, 8, 2.4, a => stun(a, 1)); fxPillar(x, z, 0xff5a48, 5, 16, 0.6); fxRing(x, z, 8, 0xff5a48, 0.7); fxRing(x, z, 5, 0xff5a48, 0.5); fxBurst(x, 0.6, z, 0xff5a48, 44, 14, 0.4, 0.9); if (typeof rgSplash === 'function') { try { rgSplash(x, z, 3); } catch (e) {} } G.shake = Math.max(G.shake, 0.9); sfx(typeof rgWave === 'function' ? 'w_slam' : 'boom'); }); } },
  ],
  // 九雨：秋水漣漪（細長扇形，越遠越痛）／劍雨（以自己為中心連下三波）
  jiuyu: [
    { cd: 7, first: 3, need: u => MB.tgt(u, 14), cast(u) { const t = MB.tgt(u, 14), ang = MB.ang(u, t); B.say(u, TR('秋水漣漪'), '#ff6a5a');
      MB.cone(u, ang, 13, 0.44, 0.8, 0xd81c2c, (x, z) => { if (!u.alive) return; MB.hitCone(u, x, z, ang, 13, 0.44, 0.7, (a, d) => damage(u, a, u.dmg * 0.9 * clamp(d / 13, 0, 1), true)); for (let i = -2; i <= 2; i++) { const a = ang + i * 0.2; fxBeam(V3(x, 1.2, z), V3(x + Math.sin(a) * 13, 1.2, z + Math.cos(a) * 13), 0xff5a48, 0.3, 0.16); } sfx(typeof jyRain === 'function' ? 'j_ripple' : 'slash'); }); } },
    { cd: 19, first: 11, need: u => B.foes(u, 11).length, cast(u) { MB.ult(u, TR('劍雨')); const x = u.x, z = u.z;
      for (let w = 0; w < 3; w++) B.later(w * 1.2, () => B.warn(x, z, 10, 1.9, 0xd81c2c, () => { if (!u.alive) return; B.hit(u, x, z, 10, 0.9); for (let i = 0; i < 22; i++) { const a = Math.random() * 6.283, r = 10 * Math.sqrt(Math.random()); fxPillar(x + Math.cos(a) * r, z + Math.sin(a) * r, 0xff5a48, 0.22, 10, 0.3); } fxRing(x, z, 10, 0xff5a48, 0.5); G.shake = Math.max(G.shake, 0.4); sfx(typeof jyRain === 'function' ? 'j_burst' : 'slash'); })); } },
  ],
  // 蘿賽塔：薔薇荊棘鞭（大扇形橫掃，流血）／謝幕・萬紫千紅（以自己為中心由內往外連開三圈，最後一圈讓人昏睡）
  rosetta: [
    { cd: 7, first: 3, need: u => MB.tgt(u, 11), cast(u) { const t = MB.tgt(u, 11), ang = MB.ang(u, t); B.say(u, TR('薔薇荊棘鞭'), '#ff6a5a');
      MB.cone(u, ang, 10, 0.95, 0.8, 0xd81c2c, (x, z) => { if (!u.alive) return; MB.hitCone(u, x, z, ang, 10, 0.95, 1.1, a => { if (a.kind !== 'tower') MB.burn(a, u, 0.12, 3, 0xff5a48); }); for (let i = -3; i <= 3; i++) { const a = ang + i * 0.3; fxBeam(V3(x, 1.3, z), V3(x + Math.sin(a) * 10, 0.8, z + Math.cos(a) * 10), 0xff5a48, 0.3, 0.2); } fxRing(x, z, 10, 0xff5a48, 0.35); sfx(typeof rsLash === 'function' ? 'o_whip' : 'slash'); }); } },
    { cd: 19, first: 11, need: u => B.foes(u, 11).length, cast(u) { MB.ult(u, TR('謝幕・萬紫千紅')); const x = u.x, z = u.z; sfx(typeof rsLash === 'function' ? 'o_stage' : 'boss');
      [5, 8.5, 12].forEach((r, i) => B.later(i * 0.9, () => B.warn(x, z, r, 1.3, 0xd81c2c, () => { if (!u.alive) return; B.hit(u, x, z, r, 0.85, a => { if (i === 2) stun(a, 1.2); });
        for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283; fxBurst(x + Math.cos(a) * r * 0.9, 0.8, z + Math.sin(a) * r * 0.9, 0xff5a48, 4, 5, 0.2, 0.5); } fxRing(x, z, r, 0xff5a48, 0.5); G.shake = Math.max(G.shake, 0.35 + i * 0.2); sfx(typeof rsLash === 'function' ? 'o_bloom' : 'boom2'); }))); } },
  ],
  // 蘇硯：陣法改成直接落在英雄腳下的範圍招——困字陣（定身＋留下緩速區）／混字陣（受到的傷害提高）／伐字陣（大範圍持續墨刃）
  suyan: [
    { cd: 8, first: 3, need: u => MB.tgt(u, 15), cast(u) { const t = MB.tgt(u, 15), x = t.x, z = t.z; B.say(u, TR('困字陣'), '#ff6a5a'); sfx(typeof syForm === 'function' ? 'y_ink' : 'zap');
      B.warn(x, z, 6, 1.2, 0xd81c2c, () => { if (!u.alive) return; B.hit(u, x, z, 6, 0.9, a => stun(a, 1.2)); fxRing(x, z, 6, 0xff5a48, 0.5); sfx(typeof syForm === 'function' ? 'y_seal' : 'boom2');
        MB.zone(u, x, z, 6, 4, 0.12, 0x4a040a, a => addBuff(a, { id: 'mirtrap', dur: 0.8, ms: -0.4 })); }); } },
    { cd: 13, first: 7, need: u => MB.tgt(u, 15), cast(u) { const t = MB.tgt(u, 15), x = t.x, z = t.z; B.say(u, TR('混字陣'), '#ff6a5a'); sfx(typeof syForm === 'function' ? 'y_ink' : 'zap');
      B.warn(x, z, 6.5, 1.3, 0xd81c2c, () => { if (!u.alive) return; B.hit(u, x, z, 6.5, 0.8, a => { addBuff(a, { id: 'mirweak', dur: 6, taken: 1.25 }); if (a.kind === 'hero') ft(a.x, a.height + 0.5, a.z, TR('衰弱'), '#ff8a70', 15); }); fxRing(x, z, 6.5, 0xff5a48, 0.5); fxPillar(x, z, 0xff5a48, 2, 9, 0.5); sfx(typeof syForm === 'function' ? 'y_seal' : 'boom2'); }); } },
    { cd: 20, first: 12, need: u => MB.tgt(u, 16), cast(u) { const t = MB.tgt(u, 16), x = t.x, z = t.z; MB.ult(u, TR('伐字陣')); sfx(typeof syForm === 'function' ? 'y_roar' : 'boss');
      B.warn(x, z, 8, 1.6, 0xd81c2c, () => { if (!u.alive) return; B.hit(u, x, z, 8, 1.0); fxRing(x, z, 8, 0xff5a48, 0.6); G.shake = Math.max(G.shake, 0.6);
        MB.zone(u, x, z, 8, 5, 0.3, 0xd81c2c, a => { if (FX.length < 180) fxBeam(V3(a.x + rand(-1.5, 1.5), 3.5, a.z + rand(-1.5, 1.5)), V3(a.x, 0.6, a.z), 0xff5a48, 0.2, 0.14); }); sfx(typeof syForm === 'function' ? 'y_cut' : 'slash'); }); } },
  ],
};

// ---------- 冥潭淵鏡的小怪比較多：讓玩家有足夠的金幣與經驗練等、衝裝備來對付三隻倒影 ----------
// 前期多五成，越後面加得越少（第 30 波多兩成半），後期本來就滿場都是怪，再多會拖慢手機。
const _waveCompMirror = waveComp;
waveComp = function (w) {
  const r = _waveCompMirror(w); if (!G.diff || !G.diff.mirror) return r;
  const m = (1.5 - 0.25 * Math.min(1, w / 30)) * (r.boss ? MIRROR_CFG.bossMobs : 1); for (const k in r.c) r.c[k] = Math.ceil(r.c[k] * m);
  if (r.boss) r.boss = Object.assign({}, r.boss, { name: TR('英雄的倒影') });   // 下一波預告與來襲訊息用的名字
  return r;
};
