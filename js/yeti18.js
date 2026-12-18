'use strict';
// ================= 新野怪營地「雪原巨怪」（優化規劃第 18 項第一步，《雪落槍鳴》）=================
// 位置：中路與左路之間再往上（world.js 的 CAMP_POS 最後一個；原本跟右邊的第二個樹精營地對稱，但太靠中路，召喚物會跑去打，所以往上移）。
// 一隻雪原巨怪＋兩隻小雪妖（遠程丟冰錐）。巨怪必掉新素材「霜魄」，拿來做暴擊、召喚、治療輔助三套新裝備的頂級素材裝備（gear18.js）。
// 招式（沿用 campskill.js 的出招預警）：
//   雪原巨怪「冰雹砸地」：目標腳下和旁邊各亮一個圈（共 3 個），時間到冰雹落下，圈內受傷並緩速
//   小雪妖「寒氣冰錐」：目標腳下亮小圈，時間到冰錐從地面竄出，受傷並緩速
// 這支要在 camps.js、campskill.js 之後、icons.js 之前載入（素材圖示要讓 icons.js 一起換）。
MATS.frostsoul = { name: TR('霜魄'), icon: '🧊', from: TR('雪原巨怪營地') };
CAMP_TYPES.yeti = { name: TR('雪原巨怪'), label: TR('雪原巨怪營地'), n: 1, hp: 1800, dmg: 46, armor: 6, speed: 2.8, atkInt: 1.8, range: 1.9, radius: 1.6, height: 5.2, bounty: 70, xp: 230, drop: 'frostsoul', dropP: 1, respawn: 90, magicRes: 0.2, color: '#bfe8ff' };
// 小雪妖不是單獨的營地，跟著巨怪一起出生
const YETI_IMP = { name: TR('小雪妖'), n: 2, hp: 320, dmg: 18, armor: 1, speed: 4.2, atkInt: 1.4, range: 7, radius: 0.7, height: 2.2, bounty: 12, xp: 40, magicRes: 0.2 };
CSK.yeti = { name: TR('冰雹砸地'), col: 0xbfe8ff, cd: 11, first: 3, warn: 1.4, minD: 0, maxD: 9, r: 2.4, mul: 1.4, slow: 0.3, slowT: 2 };
CSK.snowimp = { name: TR('寒氣冰錐'), col: 0x9fd8ff, cd: 9, first: 2, warn: 1.0, minD: 0, maxD: 9, r: 1.6, mul: 1.3, slow: 0.35, slowT: 1.5 };

// ---------- 模型 ----------
function yetiModel() {
  // 雪原巨怪：駝背的白毛巨獸，冰藍色的臉、一對往後彎的角、垂到膝蓋的長手臂與大拳頭，背上結著一排冰柱，嘴裡呼出白氣
  const root = new THREE.Group(), body = new THREE.Group(), fur = M(0xe8eef4), fur2 = M(0xc6d2de), skin = M(0x5a7a9a), horn = M(0x3a3e48), ice = M(0x9fe0ff, 0x2a7ab0), eye = M(0x9ff0ff, 0x40c8ff), arms = [], legs = [];
  root.add(body); body.scale.setScalar(1.25);
  body.add(mk(GEO.sph, fur, 0, 2.2, 0, 1.15, 1.2, 1.0), mk(GEO.sph, fur2, 0, 1.45, 0.1, 0.95, 0.75, 0.85), mk(GEO.sph, fur, 0, 2.9, -0.25, 0.95, 0.75, 0.85));
  const head = new THREE.Group(); head.position.set(0, 3.15, 0.7); body.add(head);
  head.add(mk(GEO.sph, fur, 0, 0.1, -0.1, 0.62, 0.58, 0.6), mk(GEO.sph, skin, 0, 0, 0.32, 0.42, 0.38, 0.3), mk(GEO.sph, eye, -0.17, 0.1, 0.58, 0.07, 0.06, 0.04), mk(GEO.sph, eye, 0.17, 0.1, 0.58, 0.07, 0.06, 0.04), mk(GEO.box, horn, 0, -0.16, 0.6, 0.3, 0.05, 0.04));
  for (const s of [-1, 1]) { const h = mk(GEO.cone6, horn, s * 0.45, 0.45, -0.15, 0.1, 0.6, 0.1); h.rotation.set(-0.9, 0, s * -0.6); head.add(h); }
  for (const [x, y, z, h, rx] of [[0, 3.5, -0.75, 0.9, -0.5], [-0.45, 3.2, -0.85, 0.7, -0.7], [0.45, 3.2, -0.85, 0.7, -0.7], [-0.25, 2.6, -1.0, 0.6, -1.0], [0.25, 2.6, -1.0, 0.6, -1.0]]) { const c = mk(GEO.cone6, ice, x, y, z, 0.14, h, 0.14); c.rotation.x = rx; body.add(c); }
  for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(s * 1.15, 2.85, 0.15); g.add(mk(GEO.sph, fur, s * 0.1, -0.2, 0, 0.45, 0.5, 0.45), mk(GEO.sph, fur2, s * 0.15, -1.1, 0.1, 0.36, 0.7, 0.36), mk(GEO.sph, skin, s * 0.15, -1.85, 0.2, 0.42, 0.36, 0.42));
    for (let k = -1; k <= 1; k++) g.add(mk(GEO.cone6, horn, s * 0.15 + k * 0.16, -2.1, 0.5, 0.05, 0.16, 0.05).rotateX(1.4)); body.add(g); arms.push(g);
    const l = new THREE.Group(); l.position.set(s * 0.5, 1.0, 0); l.add(mk(GEO.sph, fur, 0, -0.3, 0, 0.42, 0.55, 0.42), mk(GEO.sph, skin, 0, -0.85, 0.15, 0.36, 0.18, 0.48)); body.add(l); legs.push(l); }
  const breath = campSpr(head, 0xffffff, 0, 0, -0.1, 0.9, 0.8);
  if (typeof glowOn === 'function') body.traverse(o => { if (o.isMesh && o.material === ice) glowOn(o); });
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { root, anim(u, dt) { if (u.moving) u.walkPh += dt * 5; const wk = u.moving ? Math.sin(u.walkPh) : 0, sw = u.swingT > 0 ? Math.sin((1 - u.swingT / 0.3) * Math.PI) : 0, t = G.t * 1.6 + u.id, cast = u.castT > G.t;
    arms.forEach((a, i) => { a.rotation.x = cast ? -2.6 : sw > 0 ? -2.4 * sw : (i ? -wk : wk) * 0.4 + Math.sin(t + i) * 0.05; a.rotation.z = (i ? 1 : -1) * (cast ? 0.35 : 0.08); });
    legs.forEach((l, i) => l.rotation.x = (i ? wk : -wk) * 0.5); body.position.y = Math.abs(wk) * 0.12; body.rotation.x = 0.15 + sw * 0.3 - (cast ? 0.2 : 0); head.rotation.x = Math.sin(t * 0.7) * 0.05;
    if (breath) { const k = (t * 0.5) % 1; breath.material.opacity = (1 - k) * 0.35; breath.position.z = 0.6 + k * 0.8; breath.scale.setScalar(0.5 + k * 0.9); }
    if (campHit(u)) { const tg = u.target; u._slam = { x: tg.x, z: tg.z, t: G.t + 0.12 }; }
    if (u._slam && G.t >= u._slam.t) { const q = u._slam; u._slam = null; fxRing(q.x, q.z, 2.2, 0xdff4ff, 0.4); fxBurst(q.x, 0.6, q.z, 0xeaf6ff, 10, 6, 0.2, 0.5); } } };
}
function snowImpModel() {
  // 小雪妖：飄在半空的雪球小精靈，頭頂一圈冰晶、兩顆發光的藍眼睛，兩隻小手，身體下面拖著雪霧
  const root = new THREE.Group(), body = new THREE.Group(), snow = M(0xf4f8ff), ice = M(0xaee8ff, 0x3a9ad0), eye = M(0x9ff0ff, 0x40c8ff), hands = [];
  root.add(body); body.position.y = 1.2;
  body.add(mk(GEO.sph, snow, 0, 0, 0, 0.55, 0.55, 0.55), mk(GEO.sph, snow, 0, -0.45, 0, 0.38, 0.32, 0.38), mk(GEO.sph, eye, -0.17, 0.08, 0.47, 0.08, 0.1, 0.05), mk(GEO.sph, eye, 0.17, 0.08, 0.47, 0.08, 0.1, 0.05));
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.2832, c = mk(GEO.octa, ice, Math.sin(a) * 0.3, 0.55, Math.cos(a) * 0.3, 0.09, 0.28, 0.09); c.rotation.set(Math.cos(a) * 0.35, 0, -Math.sin(a) * 0.35); body.add(c); }
  for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(s * 0.55, -0.05, 0.1); g.add(mk(GEO.sph, snow, s * 0.12, -0.05, 0.05, 0.14, 0.14, 0.14)); body.add(g); hands.push(g); }
  const mist = campSpr(root, 0xdff2ff, 0.4, 0, 0.35, 0, 1.4), glow = campSpr(body, 0x80d8ff, 0.35, 0, 0, 0, 1.6);
  if (typeof glowOn === 'function') body.traverse(o => { if (o.isMesh && o.material === ice) glowOn(o); });
  root.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { root, anim(u, dt) { const t = G.t * 2.4 + u.id * 1.7, sw = u.swingT > 0 ? Math.sin((1 - u.swingT / 0.3) * Math.PI) : 0, cast = u.castT > G.t;
    body.position.y = 1.2 + Math.sin(t) * 0.15; body.rotation.y = Math.sin(t * 0.5) * 0.2; body.rotation.x = u.moving ? 0.25 : 0;
    hands.forEach((h, i) => { h.rotation.x = cast ? -2.2 : sw > 0 ? -2 * sw : Math.sin(t + i * 2) * 0.3; });
    if (mist) mist.material.opacity = 0.3 + Math.sin(t * 1.3) * 0.1; if (glow) glow.material.opacity = cast ? 0.7 : 0.3 + sw * 0.4; } };
}
CAMP_MODEL.yeti = yetiModel;

// ---------- 營地出生：巨怪旁邊多兩隻小雪妖 ----------
const _spawnCampY = spawnCamp;
spawnCamp = function (c) {
  const r = _spawnCampY.apply(this, arguments); if (c.type !== 'yeti') return r;
  const d = YETI_IMP, w = Math.max(1, G.wave), hm = (1 + 0.11 * (w - 1)) * G.diff.hp, dm = (1 + 0.06 * (w - 1)) * G.diff.dmg;
  for (let i = 0; i < d.n; i++) { const a = 0.9 + i * 4.4, md = snowImpModel();
    const u = makeUnit({ kind: 'creep', team: 'enemy', neutral: true, noCount: true, camp: c, type: 'snowimp', name: d.name, mesh: md.root, anim: md.anim, x: c.x + Math.cos(a) * 3, z: c.z + Math.sin(a) * 3,
      hp: d.hp * hm, dmg: d.dmg * dm, armor: d.armor + Math.floor(w / 8), speed: d.speed, atkInt: d.atkInt, atkRange: d.range, radius: d.radius, height: d.height, magicRes: d.magicRes,
      bounty: d.bounty * (1 + 0.05 * w) * G.diff.gold, xp: d.xp * (1 + 0.07 * w), boss: false, elite: false, w: 0, wp: 0, path: [], jx: 0, jz: 0, aggro: 6, leash: 99, breathT: 4, provoked: 0, faceT: Math.PI * 0.5 });
    u.proj = 0xcfeeff; u.maxHp = u.hp; u.hx = u.x; u.hz = u.z; c.units.push(u); fxPillar(u.x, u.z, 0xdff4ff, d.radius, 4, 0.5); }
  return r;
};

// ---------- 招式 ----------
const _campSkillY = campSkill;
campSkill = function (u, k) {
  if (u.type !== 'yeti' && u.type !== 'snowimp') return _campSkillY.apply(this, arguments);
  const t = u.target; u.castT = G.t + k.warn; u.moving = false; u.faceT = Math.atan2(t.x - u.x, t.z - u.z);
  B.say(u, k.name, '#' + k.col.toString(16).padStart(6, '0'));
  const spots = [[t.x, t.z]];
  if (u.type === 'yeti') for (let i = 0; i < 2; i++) { const a = Math.random() * 6.2832; spots.push([t.x + Math.cos(a) * 3.2, t.z + Math.sin(a) * 3.2]); }
  for (const [x, z] of spots) B.warn(x, z, k.r, k.warn, k.col, () => {
    if (!u.alive || u.stunT > 0 || G.state !== 'play') return; u.swingT = 0.3;
    B.hit(u, x, z, k.r, k.mul, a => { if (a.kind !== 'tower') addBuff(a, { id: 'cs_' + u.type, dur: k.slowT, ms: -k.slow }); });
    if (u.type === 'yeti') { if (typeof fxPillar === 'function') fxPillar(x, z, 0xdff4ff, k.r * 0.6, 10, 0.35); campSpikes(x, z, 7, k.r, 0xbfe8ff, 1.3, true); fxBurst(x, 0.5, z, 0xeaf6ff, 14, 7, 0.24, 0.6); sfx('boom2'); }
    else { campSpikes(x, z, 5, k.r, 0x9fd8ff, 1.5, true); fxBurst(x, 0.5, z, 0xcfeeff, 8, 5, 0.18, 0.45); sfx('hit'); }
  });
};
