'use strict';
// ================= 技能書的合成升級 =================
// 三本技能書各有一本進階版：要先學會原本那一本，再花金幣和打野素材「合成升級」，原本的技能會直接換成進階版。
Object.assign(SK, {
  b_blink2: { name: TR('瞬影步'), icon: '💫', max: 4, mana: 45, cd: 9, target: 'point', range: 14, clamp: true, ai: 'none',
    desc: L => TR`瞬間移動到最多 14 距離外的目標位置，落地時對 3.5 範圍內的敵人造成 ${80 + 50 * L} 傷害並緩速 30%，持續 1.5 秒。（隨英雄等級成長）`,
    cast(h, L, x, z) { const a = dirTo(h, x, z, 14), ox = h.x, oz = h.z; fxBurst(ox, 1, oz, 0xbfe0ff, 14, 5); h.x += a.nx * a.d; h.z += a.nz * a.d; fxBeam(V3(ox, 1.2, oz), V3(h.x, 1.2, h.z), 0xbfe0ff, 0.3, 0.1);
      for (const e of enemiesInRadius(h.x, h.z, 3.5)) { damage(h, e, 80 + 50 * L, true); addBuff(e, { id: 'blink2slow', dur: 1.5, ms: -0.3 }); }
      fxPillar(h.x, h.z, 0xbfe0ff, 1.4, 7, 0.4); fxRing(h.x, h.z, 3.5, 0xbfe0ff, 0.4); sfx('blink'); } },
  b_thunder2: { name: TR('天雷震擊'), icon: '🌩️', max: 4, mana: 100, cd: 13, target: 'none', aoe: 6.5, ai: 'self',
    desc: L => TR`猛擊地面，對 6.5 範圍內的敵人造成 ${160 + 90 * L} 傷害並暈眩 1.8 秒；1 秒後餘震再造成一半的傷害。（隨英雄等級成長）`,
    cast(h, L) { const x = h.x, z = h.z, hit = k => { for (const e of enemiesInRadius(x, z, 6.5)) { damage(h, e, (160 + 90 * L) * k, true); if (k === 1) stun(e, 1.8); fxBeam(V3(e.x, 12, e.z), V3(e.x, 0.5, e.z), 0xfff27a, 0.3, k === 1 ? 0.16 : 0.09); } fxRing(x, z, 6.5, 0xfff27a, 0.5); G.shake = Math.max(G.shake, k === 1 ? 0.55 : 0.3); sfx('zap'); };
      hit(1); sfx('boom2'); fxRing(x, z, 3.5, 0xffffff, 0.35); addFx(new THREE.Group(), 1, null, () => hit(0.5)); } },
  b_drain2: { name: TR('血魂汲取'), icon: '🩸', max: 4, mana: 90, cd: 14, target: 'none', aoe: 8, ai: 'drain', needEnemy: true,
    desc: L => TR`汲取 8 範圍內所有敵人的生命，各造成 ${80 + 50 * L} 傷害，把造成的傷害全數轉為自身生命，並替 10 範圍內的友方英雄回復其中的 40%。（隨英雄等級成長）`,
    cast(h, L) { let tot = 0; for (const e of enemiesInRadius(h.x, h.z, 8)) { tot += damage(h, e, 80 + 50 * L, true); fxBeam(V3(e.x, 1, e.z), V3(h.x, 1.4, h.z), 0xff4060, 0.5, 0.15); fxBurst(e.x, 1.2, e.z, 0xff4060, 8, 4, 0.2, 0.4); }
      fxRing(h.x, h.z, 8, 0xff4060, 0.6); fxPillar(h.x, h.z, 0xff6080, 1.5, 7, 0.5); healUnit(h, tot);
      for (const a of G.heroes) if (a !== RAW(h) && a.alive && dist(a, h) < 10) { healUnit(a, tot * 0.4); fxBeam(V3(h.x, 1.6, h.z), V3(a.x, 1.6, a.z), 0xff8098, 0.4, 0.07); } sfx('heal'); } },
});
for (const k of ['b_blink2', 'b_thunder2', 'b_drain2']) SK[k].sc = 'pri';
Object.assign(ITEMS, {
  book_blink2: { name: TR('技能書：瞬影步'), icon: '📗', cat: 'book', tier: 2, cost: 700, book: 'b_blink2', needBook: 'b_blink', mats: { fang: 2 }, note: TR('【合成升級】學會「閃現術」後再加上 🦷狼牙 ×2（野狼營地）合成；還沒學過也能直接買，價錢會加上閃現術的費用。學會後取代原本的技能書。') },
  book_thunder2: { name: TR('技能書：天雷震擊'), icon: '📙', cat: 'book', tier: 2, cost: 900, book: 'b_thunder2', needBook: 'b_thunder', mats: { crystal: 2 }, note: TR('【合成升級】學會「雷霆震擊」後再加上 💠魔晶石 ×2（晶岩魔像營地）合成；還沒學過也能直接買，價錢會加上雷霆震擊的費用。學會後取代原本的技能書。') },
  book_drain2: { name: TR('技能書：血魂汲取'), icon: '📓', cat: 'book', tier: 2, cost: 850, book: 'b_drain2', needBook: 'b_drain', mats: { bark: 2 }, note: TR('【合成升級】學會「生命汲取」後再加上 🪵古樹精華 ×2（樹精營地）合成；還沒學過也能直接買，價錢會加上生命汲取的費用。學會後取代原本的技能書。') },
});
const _buyItemBook = buyItem;
buyItem = function (h, id) { const it = ITEMS[id];
  if (it && it.needBook && h.book === it.book) return TR('已經學會這個技能');
  // 還沒學過一階也能直接買二階：價錢在 costToBuild 裡已經加上一階的費用；直接買的不沿用原本的冷卻
  const keep = it && it.needBook && h.book === it.needBook ? h.cds[4] : null, r = _buyItemBook(h, id);
  if (r === null && keep !== null) { h.cds[4] = Math.min(keep, lvOf(SK[it.book].cd, 1)); if (h.alive) fxPillar(h.x, h.z, 0xffd23e, 1.2, 7, 0.7); if (h.isPlayer) msg(TR`合成完成：${it.name}`, 'sm'); }   // 升級不重置冷卻
  return r; };
// 電腦隊友也會升級技能書：它們不打野、沒有素材，比照其他素材裝備用「每個素材 350 金」折抵。
const BOOK_UP = { b_thunder: 'book_thunder2', b_drain: 'book_drain2', b_blink: 'book_blink2' };
SK.b_blink.ai = SK.b_blink2.ai = 'escape';   // 電腦隊友現在會用閃現逃命了
const _costToBuildBook = costToBuild;
costToBuild = function (h, id, reserved) { let c = _costToBuildBook(h, id, reserved); const it = ITEMS[id];
  if (it && it.needBook && it.mats && !h.isPlayer) for (const m in it.mats) c += 350 * it.mats[m];
  if (it && it.needBook && h.book !== it.needBook) { const base = Object.keys(ITEMS).find(k => ITEMS[k].book === it.needBook); if (base) c += ITEMS[base].cost; }
  return c; };
