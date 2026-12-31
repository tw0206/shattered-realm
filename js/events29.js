'use strict';
// ================= 突發狀況（優化規劃第 29 項，《雪落槍鳴》）=================
// 所有模式通用：一波打完、休息時間還很長的時候，有機會發生一件突發狀況。難度越高越常發生。
// 突發狀況進行中「下一波的倒數會停住」（不會出怪），處理完（或時間到）才繼續倒數。畫面上方會有一條說明＋剩餘時間。
//   野怪爆走：一兩個野怪營地的野怪衝出營地、沿著最近的路殺向萬界之心。打倒給雙倍金幣，照樣掉素材
//   補給空投：地圖上掉下補給箱（小地圖有金色記號），任何一位英雄碰到就打開：全隊金幣＋一樣素材，碰到的人補滿血魔
//   虛蝕裂縫擴大：某一條路上裂開一道裂縫，一直冒出小怪；打掉裂縫就停，還有素材與金幣。時間到裂縫自己合上
//   流星雨：一段時間內流星不斷落下，落點先亮預警圈（躲得掉，不會被砸死），砸過的地方留下星辰碎片，撿到給金幣
//   商人到訪：萬界之心旁邊來了一位旅行商人，限時賣四樣打折的東西（上方說明列的「🛒 看看商品」）
// 電腦隊友會去撿補給箱和碎片、會打爆走的野怪和裂縫。數字都在 EVC。
// 7.02（#29）：改成「下一波出發前」（倒數剩 preT 秒時）擲骰觸發；最多擋住下一波 limit（60）秒，時間到就照常進攻；
//   金幣獎勵提高五成；限時內解決（打光爆走野怪、打開所有補給箱、打掉裂縫、撿到六成以上的星辰碎片）再給造型點數 pts。商人不算。
// 這支要在 teamcmd.js、aitower.js 之後，autosave.js 之前載入。
const EVC = {
  minWave: 3, gap: 2, startDelay: 1, preT: 8, limit: 60, pts: 100, meteorGot: 0.6,
  // 每次一波打完、可以發生的時候，發生的機率（無限模式用 endless）
  chance: { normal: 0.25, hard: 0.33, hell: 0.42, abyss: 0.48, drama: 0.4, endless: 0.45 },
  rampage: { dur: 60, camps: d => d === 'normal' ? 1 : 2, gold: 2, hp: 1.15, speed: 1.1, reward: w => 60 + 15 * w },
  drop: { dur: 60, n: d => d === 'normal' || d === 'hard' ? 1 : 2, gold: w => 180 + 30 * w, r: 2.2 },
  rift: { dur: 60, hp: w => 900 * (1 + 0.16 * w), every: d => d === 'normal' ? 3.6 : d === 'hard' ? 3.0 : 2.5, per: 2, max: d => d === 'normal' ? 16 : 24, gold: w => 150 + 22 * w },
  meteor: { dur: 22, every: d => d === 'normal' ? 1.1 : 0.8, warn: 1.6, r: 2.6, hurt: 0.12, shardP: 0.6, shard: w => 22 + 5 * w },
  merchant: { dur: 45, off: 0.65, n: 3, mat: 2, matCost: w => 150 + 10 * w },
};
const EV_TYPES = [
  { id: 'rampage', icon: '🐺', name: TR('野怪爆走'), d: TR('野怪衝出營地、殺向萬界之心！打倒給雙倍金幣') },
  { id: 'drop', icon: '📦', name: TR('補給空投'), d: TR('補給箱從天而降！英雄碰到就打開（小地圖上的金色記號）') },
  { id: 'rift', icon: '🌀', name: TR('虛蝕裂縫擴大'), d: TR('路上裂開一道虛蝕裂縫，一直冒出小怪——快去打掉它！') },
  { id: 'meteor', icon: '☄️', name: TR('流星雨'), d: TR('流星落下！避開地上的紅圈，撿起星辰碎片換金幣') },
  { id: 'merchant', icon: '🛒', name: TR('商人到訪'), d: TR('旅行商人來到萬界之心旁，限時打折賣東西') },
];
const EV = { cur: null, last: null, lastW: -9, pend: null, picks: [] };
const evDiff = () => G.endless ? 'endless' : G.diffKey || 'normal';
const evOn = () => !!EV.cur;
const evPt = (lane, k) => { const p = PATHS[lane], i = Math.min(p.length - 1, Math.max(0, Math.round((p.length - 1) * k))); return { x: p[i][0], z: p[i][1], i }; };
const evHeroes = () => G.heroes.filter(h => h.alive && !h.ghost);

// ---------- 什麼時候發生：一波清除的當下擲骰，過幾秒才真的開始（讓自動存檔先存好）----------
function evTryStart() {
  const w = G.wave; if (G.state !== 'play' || EV.cur || EV.pend || w < EVC.minWave || w - EV.lastW < EVC.gap) return;
  if (!G.endless && w >= 29) return;
  if (G.diff && G.diff.drama && typeof DRAMA !== 'undefined' && DRAMA.cardWaves.includes(w)) return;   // 人生如戲選劇本卡的那一波就不要再來
  if (G.spawnQ.length || waveFighting()) return;
  if (Math.random() >= (EVC.chance[evDiff()] || 0.3)) return;
  const pool = EV_TYPES.filter(t => t.id !== EV.last);
  EV.pend = { t: G.t + EVC.startDelay, type: pool[(Math.random() * pool.length) | 0] };
}
function evStart(T) {
  const d = evDiff(), w = G.wave;
  EV.cur = { id: T.id, T, t0: G.t, end: G.t + EVC[T.id].dur, done: false }; EV.last = T.id; EV.lastW = w;
  msg(TR`⚠ 突發狀況：${T.icon} ${T.name}`, 'bad'); msg(T.d, 'sm'); sfx('alarm');
  msg(TR`突發狀況處理完之前，下一波不會來（最多等 ${EVC.limit} 秒）`, 'sm');
  if (T.id !== 'merchant') msg(TR`${EVC.limit} 秒內解決：額外得到造型點數 +${EVC.pts}`, 'sm');
  EV_START[T.id](EV.cur, d, w);
  evBanner();
}
function evEnd(ok) {
  const c = EV.cur; if (!c) return;
  if (EV_END[c.id]) EV_END[c.id](c, ok);
  // 限時內解決：給造型點數（跨局保留，存在 sj_skpt）
  const solved = ok && c.id !== 'merchant' && (c.id !== 'rift' || c.killed) && (c.id !== 'meteor' || (c.drop > 0 && (c.got || 0) >= Math.ceil(c.drop * EVC.meteorGot))) && G.t - c.t0 <= EVC.limit + 1;
  if (solved && typeof skPts === 'function') { LS.set('sj_skpt', skPts() + EVC.pts); msg(TR`🎁 限時內解決突發狀況：造型點數 +${EVC.pts}`, 'good'); }
  for (const h of G.heroes) h.evGoal = null;
  EV.cur = null; G.waveTimer = Math.max(G.waveTimer, 8);
  msg(ok ? TR('✔ 突發狀況解除！') : TR('突發狀況結束'), ok ? 'good' : 'sm'); if (ok) sfx('lvl');
  evShopClose(); evBanner();
}
// 全隊拿金幣（電腦隊友照難度倍率）
function evGold(n, x, z) { n = Math.round(n); for (const h of G.heroes) { if (h.isPlayer) G.gold += n; else h.gold += Math.round(n * (G.diff.ai || 1)); } if (x !== undefined) ft(x, 3, z, TR`全隊 +${n} 金幣`, '#ffd23e', 18); sfx('coin'); }
const evRandMat = () => ['fang', 'bark', 'crystal'][(Math.random() * 3) | 0];

// ---------- 撿東西（補給箱、星辰碎片）----------
function evPick(o) { o.mesh.position.set(o.x, o.y || 0, o.z); scene.add(o.mesh); EV.picks.push(o); return o; }
function evPickRemove(o) { const i = EV.picks.indexOf(o); if (i >= 0) EV.picks.splice(i, 1); scene.remove(o.mesh); disposeObj(o.mesh); }
function evPicksUpdate(dt) {
  for (let i = EV.picks.length - 1; i >= 0; i--) { const o = EV.picks[i]; o.age = (o.age || 0) + dt;
    if (o.anim) o.anim(o, dt);
    if (o.life && o.age > o.life) { evPickRemove(o); continue; }
    if (o.landT && o.age < o.landT) continue;
    const h = evHeroes().find(h => dist2(h.x, h.z, o.x, o.z) < o.r * o.r); if (h) { evPickRemove(o); o.got(h); } }
}
function boxModel() {
  const g = new THREE.Group(), wood = new THREE.MeshLambertMaterial({ color: 0x8a5a2a }), band = new THREE.MeshLambertMaterial({ color: 0xd8b040, emissive: 0x403000 });
  const b = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.1, 1.4), wood); b.position.y = 0.55; g.add(b);
  for (const s of [-0.45, 0.45]) { const m = new THREE.Mesh(new THREE.BoxGeometry(1.46, 1.16, 0.16), band); m.position.set(0, 0.55, s); g.add(m); }
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.9, 16, 12, 1, true), fxMat(0xffe070, 0.22)); beam.position.y = 8; g.add(beam); g.userData.beam = beam;
  const sp = new THREE.Sprite(glowMat(0xffd040, 0.8)); sp.scale.set(3, 3, 1); sp.position.y = 1.2; g.add(sp);
  return g;
}
function shardModel() {
  const g = new THREE.Group(), m = new THREE.Mesh(new THREE.OctahedronGeometry(0.42), new THREE.MeshLambertMaterial({ color: 0xbfe0ff, emissive: 0x4070c0 }));
  m.position.y = 0.7; g.add(m); g.userData.gem = m; const sp = new THREE.Sprite(glowMat(0x9fd0ff, 0.7)); sp.scale.set(1.8, 1.8, 1); sp.position.y = 0.7; g.add(sp); return g;
}

// ---------- 各種突發狀況 ----------
const EV_START = {
  rampage(c, d) {
    c.units = [];
    const camps = CAMPS.filter(k => k.type !== 'dragon' || d === 'hell' || d === 'abyss' || d === 'drama' || d === 'endless').sort(() => Math.random() - 0.5).slice(0, EVC.rampage.camps(d));
    for (const k of camps) { if (!k.alive || !k.units.some(u => u.alive)) spawnCamp(k);
      // 沿著離營地最近的那條路走向萬界之心
      let best = null; PATHS.forEach((p, lane) => p.forEach((q, i) => { const dd = dist2(q[0], q[1], k.x, k.z); if (!best || dd < best.d) best = { d: dd, lane, i }; }));
      for (const u of k.units) { if (!u.alive) continue;
        u.neutral = false; u.rampage = true; u.target = null; u.provoked = 0; u.castT = 0; u.lane = best.lane; u.path = PATHS[best.lane].slice(best.i); u.wp = 0; u.jx = rand(-1.5, 1.5); u.jz = rand(-1.5, 1.5);
        u.aggro = 7; u.leash = 12; u.bounty *= EVC.rampage.gold; u.maxHp *= EVC.rampage.hp; u.hp = u.maxHp; u.speed *= EVC.rampage.speed; u.w = G.wave;
        ft(u.x, u.height + 1.2, u.z, TR('爆走！'), '#ff6040', 20); fxRing(u.x, u.z, 3, 0xff4020, 0.6, 0.2, 0.3); c.units.push(u); }
      msg(TR`${CAMP_TYPES[k.type].name}爆走了！`, 'bad'); }
    if (G.player) G.shake = Math.max(G.shake, 0.4);
  },
  drop(c, d, w) {
    c.boxes = [];
    for (let n = 0; n < EVC.drop.n(d); n++) {
      const lane = (Math.random() * 3) | 0, p = evPt(lane, rand(0.25, 0.6)), a = rand(0, 6.28), x = clamp(p.x + Math.cos(a) * 5, -MAP + 8, MAP - 8), z = clamp(p.z + Math.sin(a) * 5, -MAP + 8, MAP - 8);
      const o = evPick({ kind: 'box', x, z, y: 0, r: EVC.drop.r, landT: 1.4, mesh: boxModel(),
        anim(o) { const k = Math.min(1, o.age / o.landT); o.mesh.children[0].position.y = 0.55 + 22 * (1 - k) * (1 - k); if (o.age >= o.landT && !o.landed) { o.landed = true; fxRing(o.x, o.z, 3, 0xffe070, 0.6, 0.2, 0.3); fxBurst(o.x, 0.5, o.z, 0xc8a060, 14, 6, 0.22, 0.5); sfx('boom2'); }
          o.mesh.userData.beam.material.opacity = 0.16 + 0.08 * Math.sin(o.age * 4); },
        got(h) { evGold(EVC.drop.gold(G.wave), o.x, o.z); giveMat(evRandMat(), 1, o.x, o.z); h.hp = h.maxHp; if (h.maxMp) h.mp = h.maxMp; fxPillar(o.x, o.z, 0xffe070, 1.6, 8, 0.7);
          msg(TR`${h.def.name.split('·').pop()} 打開了補給箱！`, 'good'); c.boxes = c.boxes.filter(b => b !== o); if (!c.boxes.length) c.done = true; } });
      c.boxes.push(o);
    }
  },
  rift(c, d, w) {
    const lane = (Math.random() * 3) | 0, p = evPt(lane, rand(0.35, 0.55)), g = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.22, 8, 28), new THREE.MeshBasicMaterial({ color: 0xc060ff })); ring.position.y = 2.2; g.add(ring);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(1.5, 24), new THREE.MeshBasicMaterial({ color: 0x14001e, side: THREE.DoubleSide })); disc.position.y = 2.2; g.add(disc);
    const sp = new THREE.Sprite(glowMat(0xa040ff, 0.9)); sp.scale.set(6, 6, 1); sp.position.y = 2.2; g.add(sp);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(2.8, 24), fxMat(0x6010a0, 0.35)); pool.rotation.x = -Math.PI / 2; pool.position.y = 0.08; g.add(pool);
    const u = makeUnit({ kind: 'creep', team: 'enemy', type: 'rift', rift: true, name: TR('虛蝕裂縫'), mesh: g, x: p.x, z: p.z, fixed: true, noCount: true, hp: EVC.rift.hp(w) * G.diff.hp, armor: 3, magicRes: 0.1, dmg: 0, speed: 0, atkRange: 0,
      radius: 1.6, height: 4.4, bounty: 0, xp: 40 * w, w, lane, wp: p.i, path: [], spawnT: 1.5, spawned: 0,
      anim(u, dt) { ring.rotation.z += dt * 2; disc.lookAt(camera.position.x, 2.2, camera.position.z); ring.lookAt(camera.position.x, 2.2, camera.position.z); sp.material.opacity = 0.7 + 0.25 * Math.sin(G.t * 5); } });
    u.maxHp = u.hp; c.rift = u; c.mobs = [];
    fxRing(p.x, p.z, 4, 0xc060ff, 0.8, 0.2, 0.2); fxBurst(p.x, 2, p.z, 0xa040ff, 24, 8, 0.3, 0.7); sfx('boss');
    msg(TR`虛蝕裂縫出現在${[TR('左路'), TR('中路'), TR('右路')][lane]}！`, 'bad');
  },
  meteor(c) { c.next = 1; },
  merchant(c, d, w) {
    const g = new THREE.Group(), robe = new THREE.Mesh(new THREE.ConeGeometry(0.9, 2.4, 10), new THREE.MeshLambertMaterial({ color: 0x5a3a8a })); robe.position.y = 1.2; g.add(robe);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), new THREE.MeshLambertMaterial({ color: 0xf0c8a0 })); head.position.y = 2.6; g.add(head);
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.9, 0.5, 12), new THREE.MeshLambertMaterial({ color: 0x8a6a3a })); hat.position.y = 3.05; g.add(hat);
    const pack = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.3, 0.8), new THREE.MeshLambertMaterial({ color: 0x8a5a2a })); pack.position.set(0, 1.8, -0.75); g.add(pack);
    const lamp = new THREE.Sprite(glowMat(0xffc060, 0.9)); lamp.scale.set(1.6, 1.6, 1); lamp.position.set(0.9, 2.2, 0.3); g.add(lamp);
    const x = CORE_POS.x + 7, z = CORE_POS.z + 5; g.position.set(x, 0, z); g.rotation.y = -0.6; scene.add(g); c.mesh = g; c.x = x; c.z = z;
    fxPillar(x, z, 0xffd070, 1.4, 6, 0.7);
    // 三件打折的裝備（不含專屬武器、素材裝備、書、消耗品）＋一包素材
    const ok = Object.keys(ITEMS).filter(k => { const it = ITEMS[k]; return ['weapon', 'armor', 'acc', 'craft'].includes(it.cat) && !it.hero && !it.mats && !it.tome && !it.book && !it.use && !it.stack && fullCost(k) >= 300; });
    c.offers = ok.sort(() => Math.random() - 0.5).slice(0, EVC.merchant.n).map(id => ({ id, full: fullCost(id), cost: Math.round(fullCost(id) * EVC.merchant.off / 10) * 10 }));
    const m = evRandMat(); c.offers.push({ mat: m, full: 0, cost: Math.round(EVC.merchant.matCost(w) / 10) * 10 });
  },
};
const EV_END = {
  rampage(c) { for (const u of c.units) if (u.alive) u.rampage = false; },
  drop(c) { for (const o of c.boxes) evPickRemove(o); },
  rift(c) { if (c.rift && c.rift.alive) { const u = c.rift; u.alive = false; removeBar(u); scene.remove(u.mesh); fxBurst(u.x, 2, u.z, 0xa040ff, 16, 6, 0.3, 0.6); msg(TR('虛蝕裂縫自己合上了'), 'sm'); } },
  merchant(c) { if (c.mesh) { fxPillar(c.x, c.z, 0xffd070, 1.4, 6, 0.6); scene.remove(c.mesh); disposeObj(c.mesh); } },
};
const EV_TICK = {
  rampage(c) { if (!c.units.some(u => u.alive)) { evGold(EVC.rampage.reward(G.wave)); return true; } },
  drop(c) { return c.done; },
  rift(c, dt, d) {
    const u = c.rift;
    if (u.alive && G.t < c.end) { u.spawnT -= dt;
      if (u.spawnT <= 0 && u.spawned < EVC.rift.max(d)) { u.spawnT = EVC.rift.every(d);
        for (let i = 0; i < EVC.rift.per; i++) { const e = spawnEnemy(['crawler', 'runner', 'crawler', 'brute'][(u.spawned + i) % 4], u.lane, Math.max(1, G.wave)); e.x = u.x + rand(-1.5, 1.5); e.z = u.z + rand(-1.5, 1.5); e.wp = Math.min(u.wp + 1, e.path.length); e.noCount = true; e.bounty *= 0.5; e.xp *= 0.5; c.mobs.push(e);
          fxPillar(e.x, e.z, 0xa040ff, 0.9, 5, 0.5); }
        u.spawned += EVC.rift.per; } }
    if (!u.alive && !c.killed && u.hp <= 0) { c.killed = true; evGold(EVC.rift.gold(G.wave), u.x, u.z); giveMat(evRandMat(), 2, u.x, u.z); msg(TR('虛蝕裂縫被打掉了！'), 'good'); G.shake = Math.max(G.shake, 0.4); }
    // 裂縫沒了（打掉或時間到）而且冒出來的小怪都清掉，才算結束
    if (!u.alive && (!c.mobs.some(e => e.alive) || G.t >= c.end + 30)) return true;
    if (u.alive && G.t >= c.end) EV_END.rift(c);
  },
  meteor(c, dt, d) {
    if (G.t >= c.end - 2) return !EV.picks.some(o => o.kind === 'shard') || G.t >= c.end + 10;
    c.next -= dt; if (c.next > 0) return; c.next = EVC.meteor.every(d) * rand(0.7, 1.3);
    const hs = evHeroes(), h = hs[(Math.random() * hs.length) | 0], M = EVC.meteor;
    let x, z; if (h && Math.random() < 0.55) { x = h.x + rand(-4, 4); z = h.z + rand(-4, 4); } else { const p = evPt((Math.random() * 3) | 0, rand(0.1, 0.8)); x = p.x + rand(-6, 6); z = p.z + rand(-6, 6); }
    x = clamp(x, -MAP + 4, MAP - 4); z = clamp(z, -MAP + 4, MAP - 4);
    if (dist2(x, z, CORE_POS.x, CORE_POS.z) < 64) return;
    // 一顆火球從天上斜斜落下
    const fb = new THREE.Sprite(glowMat(0xff9040, 1)); fb.scale.set(2.2, 2.2, 1);
    addFx(fb, M.warn, (f, k) => { fb.position.set(x - 10 * (1 - k), 0.5 + 30 * (1 - k), z - 6 * (1 - k)); if (Math.random() < 0.6 && FX.length < 220) fxBurst(fb.position.x, fb.position.y, fb.position.z, 0xffa040, 1, 1, 0.25, 0.4); });
    B.warn(x, z, M.r, M.warn, 0xff5020, () => {
      fxRing(x, z, M.r, 0xff8030, 0.5, 0.2, 0.3); fxBurst(x, 0.5, z, 0xffa040, 18, 8, 0.28, 0.6); if (typeof flash === 'function') flash(x, z, 0xff8040, 4, 0.4); sfx('boom2');
      if (G.player && dist2(x, z, G.player.x, G.player.z) < 256) G.shake = Math.max(G.shake, 0.3);
      // 砸到英雄、召喚物：扣最大生命的一成多，但不會被砸死
      for (const a of units) if (a.alive && a.team === 'ally' && (a.kind === 'hero' || a.kind === 'summon') && dist2(a.x, a.z, x, z) < (M.r + a.radius) * (M.r + a.radius)) { const n = Math.min(a.hp - 1, a.maxHp * M.hurt); if (n > 0) { a.hp -= n; a.hitT = 0.12; if (a.isPlayer) ft(a.x, a.height, a.z, Math.round(n) + '', '#ff6a5a', 14); } }
      for (const a of units) if (a.alive && a.team === 'enemy' && !a.neutral && dist2(a.x, a.z, x, z) < (M.r + a.radius) * (M.r + a.radius)) damage(null, a, a.maxHp * 0.2, true);
      if (Math.random() < M.shardP) c.drop = (c.drop || 0) + 1;
      if (c.drop > (c.made || 0)) { c.made = c.drop; evPick({ kind: 'shard', x, z, r: 1.6, life: 25, mesh: shardModel(), anim(o, dt) { o.mesh.userData.gem.rotation.y += dt * 2; o.mesh.userData.gem.position.y = 0.7 + 0.15 * Math.sin(o.age * 3); },
        got(h) { c.got = (c.got || 0) + 1; const n = EVC.meteor.shard(G.wave); if (h.isPlayer) G.gold += n; else h.gold += n; ft(x, 2.4, z, '✦ +' + n, '#bfe0ff', 15); sfx('coin'); } }); }
    });
  },
  merchant(c) {},
};

// ---------- 主迴圈 ----------
const _updateEV = update;
update = function (dt) {
  if (G.state === 'play' && (EV.cur || EV.pend) && G.wave < 30) G.waveTimer += dt;   // 突發狀況期間倒數停住
  const r = _updateEV.apply(this, arguments);
  if (G.state !== 'play') return r;
  // 一波打完先記下來，等下一波倒數剩 preT 秒（快出發了）才擲骰
  if (G.cleared !== EV.cl) { const first = EV.cl === undefined; EV.cl = G.cleared; if (!first) EV.rollW = G.wave; }
  if (EV.rollW === G.wave && G.waveTimer <= EVC.preT) { EV.rollW = null; evTryStart(); }
  if (EV.pend && G.t >= EV.pend.t) { const T = EV.pend.type; EV.pend = null; if (!waveFighting() && !G.spawnQ.length) evStart(T); }
  evPicksUpdate(dt);
  const c = EV.cur;
  // 裂縫、流星雨自己在 EV_TICK 裡判斷結束；其他的時間到就結束（爆走的野怪沒打完就留在場上繼續打）
  if (c) { if (EV_TICK[c.id](c, dt, evDiff())) evEnd(true);
    else if (G.t >= c.end && (c.id === 'rampage' || c.id === 'drop' || c.id === 'merchant')) evEnd(c.id === 'merchant');
    evBannerTick(); }
  return r;
};
// 爆走的野怪照樣掉素材
const _onEnemyKilledEV = onEnemyKilled;
onEnemyKilled = function (u) { if (u.rampage && G.state === 'play' && u.drop && Math.random() < u.dropP) giveMat(u.drop, 1, u.x, u.z); return _onEnemyKilledEV.apply(this, arguments); };
// 裂縫不會走、不會打，只負責冒怪（見 EV_TICK.rift）
const _creepUpdateEV = creepUpdate;
creepUpdate = function (u, dt) { if (u.rift) { u.moving = false; return; } return _creepUpdateEV.apply(this, arguments); };
// 突發狀況期間不能提前召喚下一波
const _callNextWaveEV = callNextWave;
callNextWave = function () { if (EV.cur && G.state === 'play') { err(TR('突發狀況處理完之前，不能召喚下一波')); return; } return _callNextWaveEV.apply(this, arguments); };
// 開新局、讀檔：清乾淨
function evClear() { if (EV.cur && EV.cur.id === 'merchant' && EV.cur.mesh) scene.remove(EV.cur.mesh); for (const o of EV.picks.slice()) evPickRemove(o); EV.cur = null; EV.pend = null; EV.last = null; EV.lastW = -9; EV.cl = undefined; EV.rollW = null; evShopClose(); evBanner(); }
const _resetWorldEV = resetWorld;
resetWorld = function () { evClear(); return _resetWorldEV.apply(this, arguments); };

// ---------- 電腦隊友：去撿補給箱／碎片 ----------
const _aiHeroEV = aiHero;
aiHero = function (h, dt) {
  const r = _aiHeroEV.apply(this, arguments);
  if (G.tcmd || h.isPlayer || !h.alive || h.retreat || h.action || h.channel) return r;
  if (h.order && h.order.type !== 'move') return r;
  if (enemiesInRadius(h.x, h.z, 9).some(e => !e.neutral && !e.rift)) return r;
  // 虛蝕裂縫：守那一路的隊友和遊走隊友去打
  const rf = EV.cur && EV.cur.id === 'rift' && EV.cur.rift;
  if (rf && rf.alive && (h.roam || h.lane === rf.lane)) { h.order = { type: 'attack', target: rf }; return r; }
  if (!EV.picks.length) return r;
  // 補給箱：每個箱子派最近的一位隊友；碎片：12 距離內的才去撿
  let best = null, bd = 1e9;
  for (const o of EV.picks) { if (o.landT && o.age < o.landT) continue; const d = dist2(o.x, o.z, h.x, h.z);
    if (o.kind === 'box') { const mine = evHeroes().filter(a => !a.isPlayer).sort((a, b) => dist2(a.x, a.z, o.x, o.z) - dist2(b.x, b.z, o.x, o.z))[0]; if (mine !== h) continue; }
    else if (d > 144) continue;
    if (d < bd) { bd = d; best = o; } }
  if (best) h.order = { type: 'move', x: best.x, z: best.z };
  return r;
};

// ---------- 小地圖：補給箱、碎片、商人、裂縫 ----------
const _renderMiniEV = renderMini;
renderMini = function () {
  const r = _renderMiniEV.apply(this, arguments);
  for (const o of EV.picks) { const x = W2M(o.x), y = W2M(o.z); mctx.fillStyle = o.kind === 'box' ? '#ffd23e' : '#bfe0ff'; const s = o.kind === 'box' ? 6 : 3; mctx.fillRect(x - s / 2, y - s / 2, s, s); if (o.kind === 'box') { mctx.strokeStyle = '#000'; mctx.lineWidth = 1; mctx.strokeRect(x - s / 2, y - s / 2, s, s); } }
  const c = EV.cur;
  if (c && c.id === 'merchant' && c.mesh) { mctx.fillStyle = '#ffb040'; mctx.beginPath(); mctx.arc(W2M(c.x), W2M(c.z), 4, 0, 7); mctx.fill(); }
  if (c && c.id === 'rift' && c.rift.alive) { mctx.strokeStyle = '#d070ff'; mctx.lineWidth = 2; mctx.beginPath(); mctx.arc(W2M(c.rift.x), W2M(c.rift.z), 6 + Math.sin(G.t * 6) * 1.5, 0, 7); mctx.stroke(); }
  return r;
};
// 倒數旁邊註明「暫停」
const _renderUIEV = renderUI;
renderUI = function () { const r = _renderUIEV.apply(this, arguments); if (EV.cur && $('nextInfo')) $('nextInfo').textContent = TR('（突發狀況中，倒數暫停）'); return r; };

// ---------- 畫面上方的說明列與商人的貨架 ----------
function evLeft() { const c = EV.cur; if (!c) return 0; if (c.id === 'rift') return c.rift.alive ? c.end - G.t : 0; return c.end - G.t; }
function evBanner() {
  let el = $('evBan'); if (!el) { el = document.createElement('div'); el.id = 'evBan'; document.body.appendChild(el); el.addEventListener('click', e => { if (e.target.closest('.evshop')) evShopOpen(); }); }
  const c = EV.cur; el.classList.toggle('on', !!c); if (!c) return;
  el.innerHTML = `<span class="evi">${c.T.icon}</span><div class="evt"><b>${TR('突發狀況')}：${c.T.name}</b><small>${c.T.d}</small>${c.id !== 'merchant' ? `<em class="evpt">${TR`⏱ ${EVC.limit} 秒內解決：造型點數 +${EVC.pts}`}</em>` : ''}</div><span class="evc" id="evCnt"></span>${c.id === 'merchant' ? `<button class="evshop">${TR('🛒 看看商品')}</button>` : ''}`;
  evBannerTick();
}
function evBannerTick() { const e = $('evCnt'), c = EV.cur; if (!e || !c) return; const s = Math.ceil(evLeft());
  let t = s > 0 ? TR`${s} 秒` : '';
  if (c.id === 'rampage') t = TR`剩 ${c.units.filter(u => u.alive).length} 隻`;
  else if (c.id === 'rift' && !c.rift.alive) t = TR`清掉剩下的 ${c.mobs.filter(u => u.alive).length} 隻`;
  else if (c.id === 'meteor' && s <= 2) t = TR('撿碎片');
  if (e.textContent !== t) e.textContent = t; }
function evShopOpen() {
  const c = EV.cur; if (!c || c.id !== 'merchant') return;
  let m = $('evShop'); if (!m) { m = document.createElement('div'); m.id = 'evShop'; document.body.appendChild(m);
    m.addEventListener('click', e => { if (e.target === m || e.target.closest('.evx')) { evShopClose(); return; } const b = e.target.closest('[data-o]'); if (b) evBuy(+b.dataset.o); }); }
  m.innerHTML = `<div class="evbox"><div class="evh">🛒 ${TR('旅行商人')}<span class="evx">✕</span></div><p class="evs">${TR('「遠道而來，難得碰上，算你便宜！」')}　💰 ${G.gold}</p>
    ${c.offers.map((o, i) => { const it = o.mat ? MATS[o.mat] : ITEMS[o.id], nm = o.mat ? `${it.name} ×${EVC.merchant.mat}` : it.name, note = o.mat ? it.from : (it.note || itemStatsTxt(it));
      return `<div class="evo${o.sold ? ' sold' : ''}"><span class="ic">${it.icon}</span><div class="evn"><b>${nm}</b><small>${note}</small></div><div class="evp">${o.full ? `<s>${o.full}</s>` : ''}<b>💰 ${o.cost}</b></div><button data-o="${i}"${o.sold ? ' disabled' : ''}>${o.sold ? TR('已售出') : TR('購買')}</button></div>`; }).join('')}
    <p class="evf">${TR('商人離開之前都可以買，每樣只有一份。')}</p></div>`;
  m.classList.add('on');
}
function itemStatsTxt(it) { const s = it.stats || {}, N = { dmg: TR('攻擊'), armor: TR('護甲'), hp: TR('生命'), mp: TR('魔力'), ias: TR('攻速'), ms: TR('移速'), hpReg: TR('回血'), mpReg: TR('回魔'), str: TR('力量'), agi: TR('敏捷'), int: TR('智力'), cdr: TR('冷卻'), all: TR('全屬性') };
  return Object.keys(s).filter(k => N[k]).map(k => `${N[k]} +${s[k] < 1 ? Math.round(s[k] * 100) + '%' : s[k]}`).join('　'); }
function evShopClose() { const m = $('evShop'); if (m) m.classList.remove('on'); }
function evBuy(i) {
  const c = EV.cur, o = c && c.offers && c.offers[i], h = G.player; if (!o || o.sold || !h) return;
  if (G.gold < o.cost) { err(TR('金幣不足')); return; }
  if (o.mat) { G.gold -= o.cost; giveMat(o.mat, EVC.merchant.mat); }
  else { const s = h.inv.findIndex(v => !v); if (s < 0) { err(TR('物品欄已滿')); return; } G.gold -= o.cost; h.inv[s] = { id: o.id, n: 1 }; recalc(h); msg(TR`買到了：${ITEMS[o.id].name}`, 'good'); sfx('coin'); }
  o.sold = true; evShopOpen();
}
(function () {
  const css = document.createElement('style');
  css.textContent = `
  #evBan{position:fixed;top:50px;right:8px;z-index:6;display:none;align-items:center;gap:10px;padding:6px 14px;border-radius:10px;background:linear-gradient(rgba(70,20,10,.9),rgba(40,12,6,.9));border:1px solid #d0703a;box-shadow:0 4px 16px rgba(0,0,0,.6);color:#ffe7c8;max-width:min(420px,calc(50vw - 180px))}
  #evBan.on{display:flex}
  #evBan .evi{font-size:24px}#evBan .evt{display:flex;flex-direction:column;line-height:1.3}#evBan .evt b{color:#ffb070;font-size:14px}#evBan .evt small{font-size:12px;color:#f0d8b8}
  #evBan .evpt{font-style:normal;font-size:12px;color:#ffd76a}body.mobile #evBan .evpt{font-size:11px}
  #evBan .evc{font-size:15px;font-weight:bold;color:#ffe29a;white-space:nowrap}
  #evBan .evshop{padding:4px 12px;border-radius:8px;border:1px solid #e3b961;background:#5a3a10;color:#ffe29a;font-size:14px;cursor:pointer;white-space:nowrap}
  #evBan .evshop:hover{background:#7a5218;color:#fff}
  #evShop{position:fixed;inset:0;z-index:150;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.45)}
  #evShop.on{display:flex}
  #evShop .evbox{width:min(480px,94vw);max-height:88vh;overflow:auto;padding:12px 16px;border-radius:10px;background:linear-gradient(#2e2216,#1c140c);border:1px solid #9a7a3e;color:#e9dcc0}
  #evShop .evh{font-size:17px;font-weight:bold;color:#ffe29a;display:flex}#evShop .evx{margin-left:auto;cursor:pointer;padding:0 6px}
  #evShop .evs{font-size:13px;color:#c9b88f;margin:4px 0 8px}
  #evShop .evo{display:flex;align-items:center;gap:8px;padding:6px 8px;margin-bottom:6px;border-radius:7px;background:rgba(255,255,255,.04);border:1px solid rgba(200,160,90,.3)}
  #evShop .evo.sold{opacity:.45}
  #evShop .ic{font-size:26px;width:40px;text-align:center}#evShop .ic g-i.gi{width:40px;height:40px}
  #evShop .evn{flex:1;display:flex;flex-direction:column;min-width:0}#evShop .evn b{color:#ffd76a;font-size:14px}#evShop .evn small{font-size:11px;color:#bba98a;line-height:1.4}
  #evShop .evp{display:flex;flex-direction:column;align-items:flex-end;font-size:13px;white-space:nowrap}#evShop .evp s{color:#998a70;font-size:11px}#evShop .evp b{color:#ffe29a}
  #evShop button[data-o]{padding:5px 12px;border-radius:7px;border:1px solid #c9a14e;background:#4a3010;color:#ffe29a;font-size:14px;cursor:pointer}
  #evShop button[data-o]:disabled{cursor:default;border-color:#666;color:#999;background:#333}
  #evShop .evf{font-size:12px;color:#a99a7a;margin:4px 0 0}
  @media (max-width:1000px){#evBan .evt small{display:none}}
  body.mobile #evBan{top:40px;right:max(8px,env(safe-area-inset-right));padding:3px 10px;gap:6px}body.mobile #evBan .evt small{display:none}body.mobile #evBan .evi{font-size:18px}`;
  document.head.appendChild(css);
})();
