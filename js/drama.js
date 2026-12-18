'use strict';
// ================= 第五模式「人生如戲」：劇本卡、意外、提魂線絲、魔偶之書、專屬配樂 =================
// 難度設定在 data.js 的 DIFF.drama（drama: true）。首領（戲班的六個角色）在 js/drama_boss.js。
// 劇本卡：第 5、10、15、20、25 波打完、下一波開始前，遊戲暫停，三張選一張；效果疊到這局結束（同一張可以重複選，效果再疊一次）。
// 意外：第 20、25 波選完卡之後，強制再抽一個「意外」，作用在下一波。
// 提魂線絲：人生如戲第 15、25、30 波的首領（無限模式每 10 波的首領）必掉 1 條，跨局保留（sj_thread）。
// 魔偶之書：3 條線絲兌換，佔 D 格；跟冥淵之書合起來一局只能學一本；每升一級再 1 條，最高 4 級，4 級覺醒。所有模式都能用。
DIFF.drama.count = 1.4;   // 怪物數量倍率（balance.js：普通 1、困難 1.15、地獄 1.3）
const DRAMA = { cardWaves: [5, 10, 15, 20, 25], accWaves: [20, 25], threadWaves: [15, 25, 30], threadCost: 3,
  book: { max: 4, life: L => 18 + 2 * L, hp: L => 700 + 450 * L, dmg: L => 30 + 18 * L, armor: L => 6 + 2 * L, taunt: 7, tauntEvery: 3, tauntT: 2.2, netR: 6, netT: 2 } };
const isDrama = () => !!(G.diff && G.diff.drama);

// ---------- 劇本卡 ----------
// n＝這張選了幾次。好處、代價的說明文字直接寫在卡上
const DR_CARDS = [
  { id: 'star', seal: TR('英'), icon: '🌟', n: TR('英雄登場'), good: TR('全隊英雄傷害 +20%'), bad: TR('之後出場的怪物血量 +15%') },
  { id: 'sponsor', seal: TR('金'), icon: '💰', n: TR('金主贊助'), good: TR('全隊英雄立刻各得 1500 金幣'), bad: TR('蓋塔、升塔的費用 +20%'), pick() { for (const h of G.heroes) { if (h.isPlayer) G.gold += 1500; else h.gold += 1500; } } },   // 玩家的錢放在 G.gold，電腦隊友的放在各自身上
  { id: 'stunt', seal: TR('替'), icon: '🎭', n: TR('替身演員'), good: TR('你的英雄倒下時，替身立刻頂上（原地復活一次）'), bad: TR('你的英雄最大生命 -10%'), pick() { G.dr.stunt = (G.dr.stunt || 0) + 1; recalc(G.player); } },
  { id: 'light', seal: TR('燈'), icon: '💡', n: TR('舞台燈光'), good: TR('全隊英雄技能冷卻 -15%'), bad: TR('之後出場的怪物移速 +10%') },
  { id: 'crowd', seal: TR('眾'), icon: '👥', n: TR('群眾演員'), good: TR('怪物給的金幣、經驗 +35%'), bad: TR('怪物數量 +25%') },
  { id: 'tragic', seal: TR('悲'), icon: '🥀', n: TR('悲劇英雄'), good: TR('英雄生命低於三成時，傷害 +50%'), bad: TR('英雄受到的治療 -30%') },
  { id: 'encore', seal: TR('演'), icon: '👏', n: TR('加演一場'), good: TR('下一隻首領多掉一顆虛蝕核心與兩樣素材'), bad: TR('下一隻首領血量 +50%'), pick() { G.dr.encore = (G.dr.encore || 0) + 1; } },
  { id: 'set', seal: TR('景'), icon: '🏯', n: TR('布景加固'), good: TR('萬界之心生命上限 +30%'), bad: TR('防禦塔傷害 -10%'), pick() { if (CORE) { CORE.maxHp *= 1.3; CORE.hp *= 1.3; } } },
  { id: 'fast', seal: TR('速'), icon: '⏩', n: TR('快轉'), good: TR('怪物給的金幣 +20%'), bad: TR('每一波的間隔縮短 40%') },
];
// 卡面的圖（assets/icons/cards/<id>.png，js/fix1023.js 載入成功後填 c.art）：有圖就放圖、印章字縮小蓋在右下角；沒圖照舊只有印章
const drArt = c => c.art ? `<div class="drart" style="background-image:url(${c.art})"><div class="drseal sm">${c.seal}</div></div>` : `<div class="drseal">${c.seal}</div>`;
const DR_ACC = [
  { id: 'roar', seal: TR('噪'), icon: '📣', n: TR('觀眾鼓譟'), d: TR('下一波的怪物移速、攻速 +30%') },
  { id: 'strike', seal: TR('罷'), icon: '🪧', n: TR('演員罷工'), d: TR('隨機一位電腦隊友，下一波整波都在發呆'), pick() { const al = G.heroes.filter(h => !h.isPlayer && h.alive); if (al.length) { const h = al[(Math.random() * al.length) | 0]; G.dr.strike = { key: h.key, w: G.wave + 1 }; } } },
  // 佈景倒塌：倒下的佈景擋住隨機一條路，下一波那一路的怪物輪流改走另外兩路（原本是萬界之心直接扣 15% 生命，2026-10-23 使用者要求改掉）
  { id: 'collapse', seal: TR('塌'), icon: '🧱', n: TR('佈景倒塌'), d: TR('倒下的佈景擋住一條路：下一波那一路的怪物全部改走另外兩路'), pick() { const a = G.dr.acc[G.dr.acc.length - 1]; if (!a || a.id !== 'collapse') return;
    a.lane = (Math.random() * 3) | 0; a.n = 0; msg(TR`佈景倒在${[TR('左路'), TR('中路'), TR('右路')][a.lane]}上！下一波那一路的怪物會分到另外兩路`, 'bad'); G.shake = Math.max(G.shake, 0.5); } },
  { id: 'recast', seal: TR('改'), icon: '📝', n: TR('臨時改戲'), d: TR('下一波的怪物全部改走中路') },
  { id: 'extra', seal: TR('加'), icon: '➕', n: TR('加碼演出'), d: TR('下一波三條路各多一隻菁英怪') },
];
const drN = id => (G.dr && G.dr.n[id]) || 0;
const drAccNext = id => !!(G.dr && G.dr.acc.some(a => a.id === id && a.w === G.wave));
function drReset() { G.dr = { n: {}, cards: [], acc: [], picked: {}, stunt: 0, encore: 0, strike: null }; drTowerCost(); }
// 防禦塔的費用：金主贊助每張 +20%（直接改 TOWERS 的價格，開新局時還原）
const DR_TCOST = {}; for (const k in TOWERS) DR_TCOST[k] = TOWERS[k].cost;
function drTowerCost() { const m = isDrama() ? Math.pow(1.2, drN('sponsor')) : 1; for (const k in TOWERS) if (DR_TCOST[k] !== undefined) TOWERS[k].cost = Math.round(DR_TCOST[k] * m); }

// ---------- 選卡畫面 ----------
function drPick(w, done) {
  const pool = DR_CARDS.slice().sort(() => Math.random() - 0.5).slice(0, 3), acc = DRAMA.accWaves.includes(w);
  const paused0 = G.paused; G.paused = true;
  let m = $('drM'); if (!m) { m = document.createElement('div'); m.id = 'drM'; m.className = 'modal top'; m.innerHTML = '<div class="panel" id="drP"></div>'; document.body.appendChild(m); }
  const act = DRAMA.cardWaves.indexOf(w) + 1, finish = () => { m.classList.remove('on'); G.paused = paused0; done(); };
  const NUM = ['', TR('一'), TR('二'), TR('三'), TR('四'), TR('五')], actName = TR`第${NUM[act] || act}幕`;
  const showAcc = () => { const a = DR_ACC[(Math.random() * DR_ACC.length) | 0];
    $('drP').innerHTML = TR`<div class="drcur l"></div><div class="drcur r"></div><div class="drtop"><small>突發狀況</small><h2 class="drh bad">意　外</h2><p class="drs">戲演到一半出了差錯——這一張不能拒絕。</p></div>
      <div class="drcs"><div class="drc acc"><em class="drst">意外</em>${drArt(a)}<b>${a.n}</b><div class="drln"></div><p class="drr bad"><u>失</u>${a.d}</p></div></div><div class="drb"><button class="drbtn" id="drOk">只好接受</button></div>`;
    $('drOk').onclick = () => { G.dr.acc.push({ id: a.id, w: G.wave + 1 }); if (a.pick) a.pick(); msg(TR`意外：${a.n}——${a.d}`, 'bad'); sfx('err'); finish(); };
    if (window.__sim) $('drOk').onclick(); };
  const choose = c => { G.dr.n[c.id] = drN(c.id) + 1; G.dr.cards.push(c.id); G.dr.picked[w] = 1; if (c.pick) c.pick(); drTowerCost(); recalcAll(); msg(TR`劇本：${c.n}`, 'good'); sfx('lvl'); if (acc) showAcc(); else finish(); };
  $('drP').innerHTML = TR`<div class="drcur l"></div><div class="drcur r"></div><div class="drtop"><small>${actName}・落幕</small><h2 class="drh">擇　本</h2><p class="drs">選一本劇本，接下來的戲就照它演——效果會一直留到這局結束。</p></div>
    <div class="drcs">${pool.map((c, i) => TR`<div class="drc" data-i="${i}">${drArt(c)}<b>${c.n}</b><div class="drln"></div><p class="drr good"><u>得</u>${c.good}</p><p class="drr bad"><u>失</u>${c.bad}</p>${drN(c.id) ? TR`<small class="drn">已選 ${drN(c.id)} 次・效果再疊一層</small>` : ''}</div>`).join('')}</div>`;
  m.querySelectorAll('.drc[data-i]').forEach(el => el.onclick = () => choose(pool[+el.dataset.i]));
  m.classList.add('on'); sfx('ui_pick');
  if (window.__sim) choose(pool[(Math.random() * 3) | 0]);   // 自動模擬：隨便選一張
}
const recalcAll = () => { for (const h of G.heroes) try { recalc(h); } catch (e) {} };

// ---------- 套到遊戲上 ----------
const _startGameDR = startGame;
startGame = function () { const r = _startGameDR.apply(this, arguments); drReset(); return r; };
const _startWaveDR = startWave;
startWave = function (w) {
  const last = w - 1;
  if (isDrama() && !G.endless && DRAMA.cardWaves.includes(last) && G.dr && !G.dr.picked[last] && G.state === 'play') {
    if (G.dr.pending) return; G.dr.pending = true;
    drPick(last, () => { G.dr.pending = false; startWave(w); }); return; }
  const r = _startWaveDR.apply(this, arguments);
  if (!isDrama() || !G.dr) return r;
  if (drN('fast')) G.waveTimer *= Math.pow(0.6, drN('fast'));
  if (drAccNext('extra')) for (let lane = 0; lane < 3; lane++) G.spawnQ.push({ t: 3 + lane * 0.4, lane, type: 'elite', w });
  if (G.dr.strike && G.dr.strike.w === w) { const h = G.heroes.find(q => q.key === G.dr.strike.key); if (h) msg(TR`${heroName(h.key)}罷工了，這一波都不會動`, 'bad'); }
  return r;
};
const _waveCompDR = waveComp;
waveComp = function (w) { const r = _waveCompDR(w); if (!isDrama() || !G.dr || !drN('crowd')) return r;
  const k = Math.pow(1.25, drN('crowd')); for (const t in r.c) r.c[t] = Math.round(r.c[t] * k); return r; };
const _spawnEnemyDR = spawnEnemy;
spawnEnemy = function (type, lane, w) {
  if (isDrama() && G.dr && type !== 'boss' && G.dr.acc.some(a => a.id === 'recast' && a.w === w)) lane = 1;
  if (isDrama() && G.dr && type !== 'boss') { const c = G.dr.acc.find(a => a.id === 'collapse' && a.w === w && a.lane === lane); if (c) { const o = [0, 1, 2].filter(l => l !== c.lane); lane = o[(c.n = (c.n || 0) + 1) % 2]; } }   // 被佈景擋住的那一路：輪流改走另外兩路
  const u = _spawnEnemyDR(type, lane, w); if (!u || !isDrama() || !G.dr || u.team !== 'enemy' || u.neutral) return u;
  const hp = Math.pow(1.15, drN('star')); u.hp *= hp; u.maxHp *= hp;
  u.speed *= Math.pow(1.1, drN('light'));
  const gold = Math.pow(1.35, drN('crowd')) * Math.pow(1.2, drN('fast')); u.bounty *= gold; u.xp *= Math.pow(1.35, drN('crowd'));
  if (G.dr.acc.some(a => a.id === 'roar' && a.w === w)) { u.speed *= 1.3; u.atkInt /= 1.3; }
  if (u.boss && type === 'boss' && G.dr.encore > 0) { G.dr.encore--; u.drEncore = true; u.hp *= 1.5; u.maxHp *= 1.5; }
  return u;
};
const _damageDR = damage;
damage = function (src, tgt, amt, magic, noLink) {
  if (isDrama() && G.dr && src && tgt && tgt.team === 'enemy') { const own = RAW(src.__raw || src.owner || src);
    if (own && own.kind === 'hero' && own.team === 'ally') { amt *= Math.pow(1.2, drN('star')); if (drN('tragic') && own.hp < own.maxHp * 0.3) amt *= 1 + 0.5 * drN('tragic'); }
    else if (own && own.kind === 'tower' && drN('set')) amt *= Math.pow(0.9, drN('set')); }
  return _damageDR(src, tgt, amt, magic, noLink);
};
const _healDR = healUnit;
healUnit = function (u, amt, quiet) { if (isDrama() && G.dr && u && u.kind === 'hero' && u.team === 'ally' && drN('tragic')) amt *= Math.pow(0.7, drN('tragic')); return _healDR(u, amt, quiet); };
const _doCastDR = doCast;
doCast = function (h, slot, sk, L, x, z) { const r = _doCastDR.apply(this, arguments);
  if (isDrama() && G.dr && drN('light') && h && h.kind === 'hero' && h.team === 'ally' && slot <= 3 && h.cds) { h.cds[slot] *= Math.pow(0.85, drN('light')); h.cdMax[slot] = h.cds[slot]; } return r; };   // 冷卻圈也照縮短後的時間畫
const _recalcDR = recalc;
recalc = function (h) { const r = _recalcDR.apply(this, arguments);
  if (isDrama() && G.dr && h && h.isPlayer && drN('stunt')) { const k = Math.pow(0.9, drN('stunt')); h.maxHp *= k; if (h.hp > h.maxHp) h.hp = h.maxHp; } return r; };
const _heroUpdateDR = heroUpdate;
heroUpdate = function (h, dt) { const s = isDrama() && G.dr && G.dr.strike;
  if (s && s.w === G.wave && h.key === s.key && !h.isPlayer && h.alive) { h.moving = false; h.order = { type: 'hold' }; h.target = null;
    if ((h.drStT = (h.drStT || 0) - dt) <= 0) { h.drStT = 4; ft(h.x, h.height + 0.8, h.z, TR('罷工中'), '#c9b98a', 14); } return; }
  return _heroUpdateDR(h, dt); };
// 替身演員：你的英雄倒下時原地復活一次（每張一次）；加演一場的首領多掉東西；提魂線絲
const _killDR = kill;
kill = function (u, src) {
  if (u && u.alive && u.isPlayer && u.kind === 'hero' && isDrama() && G.dr && G.dr.stunt > 0 && G.state === 'play') {
    G.dr.stunt--; u.hp = u.maxHp * 0.5; u.stunT = 0; fxPillar(u.x, u.z, 0xffe0a0, 1.4, 10, 0.6); fxRing(u.x, u.z, 4, 0xffd76a, 0.6); ft(u.x, u.height + 1, u.z, TR('替身頂上！'), '#ffd76a', 20); msg(TR('替身演員頂上了！你的英雄原地復活'), 'good'); sfx('lvl'); return; }
  const was = u && u.alive; const r = _killDR(u, src);
  if (was && u.boss && u.type === 'boss' && isDrama() && G.state === 'play') {
    if (u.drEncore) { giveMat('core', 1, u.x, u.z); const ks = Object.keys(MATS).filter(k => k !== 'core' && k !== 'shard' && k !== 'thread' && !MATS[k].noDrop); for (let i = 0; i < 2 && ks.length; i++) giveMat(ks[(Math.random() * ks.length) | 0], 1, u.x, u.z); }
    if (DRAMA.threadWaves.includes(u.w) || (u.w > 30 && u.w % 10 === 0)) { G.mats.thread = (G.mats.thread || 0) + 1; msg(TR`獲得 🧵提魂線絲（現有 ${G.mats.thread} 條）`, 'good'); ft(u.x, u.height + 1.5, u.z, '🧵 +1', '#ffe0a0', 22); fxPillar(u.x, u.z, 0xffe0a0, 1.2, 10, 0.6); } }
  return r; };

// ---------- 提魂線絲：跨局保留 ----------
MATS.thread = { name: TR('提魂線絲'), icon: '🧵', from: TR('人生如戲第 15、25、30 波的首領（必掉）') };
const drThreadLoad = () => { try { return Math.max(0, +(JSON.parse(localStorage.getItem('sj_thread') || '0')) || 0); } catch (e) { return 0; } };
const _updateDR = update;
update = function (dt) {
  if (G.mats && G.player && G._drFor !== G.player) { G._drFor = G.player; G.mats.thread = drThreadLoad(); G._drSaved = G.mats.thread; }
  _updateDR(dt);
  if (G.mats && G._drFor === G.player && (G.mats.thread || 0) !== G._drSaved) { G._drSaved = G.mats.thread || 0; LS.set('sj_thread', G._drSaved); }
};

// ---------- 魔偶之書 ----------
SK.pp_book = { name: TR('魔偶之書'), icon: '🎎', max: DRAMA.book.max, mana: [80, 90, 100, 110], cd: [40, 37, 34, 31], target: 'none', ai: 'none', sc: 'pri', abyss: 'puppet',
  desc(L) { const B = DRAMA.book; return (L >= B.max ? TR('<span style="color:#ffd23e">【已覺醒：斷線之網】</span><br>') : TR`<span class="c-d">升到 ${B.max} 級後覺醒：斷線之網</span><br>`)
    + TR`召喚一隻提線大木偶上台戰鬥 ${B.life(L)} 秒（生命 ${B.hp(L)}、攻擊 ${B.dmg(L)}，吃你的主屬性加成）。每 ${B.tauntEvery} 秒嘲諷身邊 ${B.taunt} 範圍內的敵人，讓牠們改打木偶。`
    + (L >= B.max ? TR`<br>覺醒：木偶倒下或時間到時炸成一張線網，把 ${B.netR} 範圍內的敵人定住 ${B.netT} 秒。` : ''); },
  cast(hp, L) { const h = RAW(hp); h.abK = 1; const k = scMult(hp, hp.__sk), B = DRAMA.book, c = npPuppetModel(), a = (h.face || 0) + 1.2;
    for (const u of units) if (u.ppBook && u.owner === h && u.alive) kill(u, null);   // 一次只有一隻
    const g = makeSummonUnit(h, { name: TR('提線大木偶'), ppBook: true, ppAw: L >= B.max, mesh: c.root, char: c, anim: animChar, x: h.x + Math.sin(a) * 2.4, z: h.z + Math.cos(a) * 2.4, hp: B.hp(L) * k + 25 * h.level, dmg: B.dmg(L) * k + 1.2 * h.level,
      armor: B.armor(L), atkInt: 1.0, atkRange: 2.2, speed: 6, radius: 1.0, height: 3.6, life: B.life(L), scan: 12, leashR: 16, offX: 1.8, offZ: -1.5 });
    c.root.scale.setScalar(1.55); g.ppT = 0.3; fxPillar(g.x, g.z, 0xffe0a0, 1.6, 12, 0.6); fxRing(g.x, g.z, 4, 0xffd76a, 0.6); sfx('buff'); } };
ITEMS.pbook = { name: TR('魔偶之書'), icon: '🎎', cat: 'puppet', tier: 3, cost: 0, book: 'pp_book', mats: { thread: DRAMA.threadCost },
  note: TR`【兌換】🧵提魂線絲 ×${DRAMA.threadCost}。學會後佔用技能書欄位（D 鍵）；跟冥淵之書合起來一局只能學一本。已經學會時再兌換一次＝升一級（每級 1 條，最高 ${DRAMA.book.max} 級，4 級覺醒）。所有模式都能用。` };
SHOP_TABS.push(['puppet', TR('魔偶之書')]);
const _buyItemDR = buyItem;
buyItem = function (h, id) { const it = ITEMS[id];
  if (it && it.abyss && h.book === 'pp_book') return TR('這一局已經學會魔偶之書，不能再換別本');
  if (!it || it.book !== 'pp_book') return _buyItemDR(h, id);
  if (!h.isPlayer) return TR('電腦隊友不會使用魔偶之書');
  if (SK[h.book] && SK[h.book].abyss && h.book !== 'pp_book') return TR('這一局已經學會冥淵之書，不能再換別本');
  const up = h.book === 'pp_book', need = up ? 1 : DRAMA.threadCost; if (up && (h.abLv || 1) >= DRAMA.book.max) return TR('魔偶之書已經升到最高級');
  if ((G.mats.thread || 0) < need) return TR`素材不足：${MATS.thread.name}（${G.mats.thread || 0}/${need}），來源：${MATS.thread.from}`;
  G.mats.thread -= need; if (up) h.abLv = (h.abLv || 1) + 1; else { h.book = 'pp_book'; h.abLv = 1; h.cds[4] = 0; }
  if (h.alive) { fxPillar(h.x, h.z, 0xffe0a0, 1.3, 9, 0.8); fxRing(h.x, h.z, 4, 0xffd76a, 0.6); } sfx('lvl');
  msg(up ? TR`魔偶之書升到 ${h.abLv} 級` : TR('學會了魔偶之書'), 'good'); return null; };
const _summonUpdateDR = summonUpdate;
summonUpdate = function (u, dt) { const r = _summonUpdateDR(u, dt);
  if (u.ppBook && u.alive && (u.ppT -= dt) <= 0) { const B = DRAMA.book; u.ppT = B.tauntEvery; let n = 0;
    for (const e of enemiesInRadius(u.x, u.z, B.taunt)) if (!e.boss) { e.tauntBy = u; e.tauntT = B.tauntT; e.target = u; n++; }
    if (n) { fxRing(u.x, u.z, B.taunt, 0xffd76a, 0.5); for (let i = 0; i < 6; i++) { const q = i / 6 * 6.283; fxBeam(V3(u.x, 5.5, u.z), V3(u.x + Math.sin(q) * B.taunt * 0.7, 0.3, u.z + Math.cos(q) * B.taunt * 0.7), 0xffe8b0, 0.35, 0.04); } } }
  return r; };
const _killPP = kill;
kill = function (u, src) { const was = u && u.alive && u.ppBook && u.ppAw; const r = _killPP(u, src);
  if (was && (G.state === 'play' || G.state === 'demo')) { const B = DRAMA.book; fxRing(u.x, u.z, B.netR, 0xffe0a0, 0.7); fxBurst(u.x, 1.5, u.z, 0xffe8b0, 30, 10, 0.3, 0.7);
    for (const e of enemiesInRadius(u.x, u.z, B.netR)) { stun(e, B.netT); fxBeam(V3(u.x, 1, u.z), V3(e.x, 0.6, e.z), 0xffe8b0, 0.5, 0.05); } sfx('zap'); }
  return r; };

// ---------- 存檔：劇本卡跟著存 ----------
const _saveDR = saveGame;
saveGame = function (n) { _saveDR(n); if (!isDrama() || !G.dr) return; const s = LS.get('sj_save'); if (!s) return; s.dr = G.dr; LS.set('sj_save', s); };
const _loadDR = loadGame;
loadGame = function () { const ok = _loadDR(); if (ok) { const s = LS.get('sj_save'); if (s && s.dr) { G.dr = Object.assign({ n: {}, cards: [], acc: [], picked: {}, stunt: 0, encore: 0, strike: null }, s.dr); G.dr.pending = false;
  drTowerCost(); recalcAll(); if (G.dr.n.set && CORE) { const k = Math.pow(1.3, G.dr.n.set); CORE.maxHp *= k; CORE.hp = Math.min(CORE.maxHp, CORE.hp); } } } return ok; };

// ---------- 其他：首領波不會變異成倒影；戰況面板列出已選的劇本 ----------
if (typeof stLive === 'function') { const _stLiveDR = stLive; stLive = function () { let s = _stLiveDR(); if (!isDrama() || !G.dr || !G.dr.cards.length) return s;
  const cnt = {}; for (const id of G.dr.cards) cnt[id] = (cnt[id] || 0) + 1;
  return s + TR`<div class="lsdr">📜 劇本：${Object.keys(cnt).map(id => { const c = DR_CARDS.find(x => x.id === id); return c ? c.icon + c.n + (cnt[id] > 1 ? '×' + cnt[id] : '') : ''; }).join('　')}</div>`; }; }

// ---------- 配樂：冥潭淵鏡（abyss_）、人生如戲（drama_）各有一套；沒有檔案就用原本的 ----------
for (const p of ['abyss', 'drama']) for (const n of ['battle1', 'battle2', 'battle3', 'boss', 'final']) BGM.slots[p + '_' + n] = [p + '_' + n].concat(BGM.slots[n]);
// BGM.tick 用「一般的曲名」判斷要不要換曲；這裡把它換成這個難度的版本，並記住原本的曲名給 tick 比對
let bgmSetCalled = false; const _bgmSetDR = BGM.set.bind(BGM);
BGM.set = function (slot) { bgmSetCalled = true; this.wantRaw = slot; const p = G.state === 'play' && !G.endless && G.diff ? (G.diff.drama ? 'drama_' : G.diff.mirror ? 'abyss_' : '') : '';
  if (p && BGM.slots[p + slot]) slot = p + slot; return _bgmSetDR(slot); };
const _bgmTickDR = BGM.tick.bind(BGM);
BGM.tick = function () { const m = this.want; if (this.wantRaw !== undefined) this.want = this.wantRaw; bgmSetCalled = false; _bgmTickDR(); if (!bgmSetCalled) this.want = m; };

{ const st = document.createElement('style');
  st.textContent = `#drM{background:radial-gradient(ellipse at 50% 40%,rgba(30,6,4,.72),rgba(4,1,1,.92))}
#drP{position:relative;width:min(900px,94vw);text-align:center;overflow:hidden;padding:26px 7% 26px;background:linear-gradient(#1c0a07,#0c0403);border:1px solid #6a4a20;box-shadow:0 0 60px rgba(0,0,0,.8),inset 0 0 80px rgba(120,30,10,.25)}
#drP .drcur{position:absolute;top:0;bottom:0;width:5.5%;background:repeating-linear-gradient(90deg,#5e0c0c 0 9px,#8a1616 9px 14px,#4a0808 14px 20px);box-shadow:inset 0 0 16px #000;opacity:.9}
#drP .drcur.l{left:0;border-radius:0 0 70% 0}#drP .drcur.r{right:0;border-radius:0 0 0 70%}
#drP .drtop small{display:block;color:#b8955a;letter-spacing:.5em;font-size:13px;padding-left:.5em}
#drP .drh{margin:2px 0 0;color:#f0c870;font-family:"DFKai-SB","標楷體","KaiTi",serif;font-size:40px;letter-spacing:.3em;padding-left:.3em;text-shadow:0 2px 0 #3a1a04,0 0 24px rgba(255,180,80,.25)}#drP .drh.bad{color:#e88a6a}
#drP .drs{color:#a99070;margin:6px 0 18px;font-size:13px;letter-spacing:1px}
#drP .drcs{display:flex;gap:2.2%;justify-content:center}
#drP .drc{position:relative;flex:1 1 0;min-width:0;max-width:240px;min-height:260px;padding:22px 16px 18px;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:8px;
  background:linear-gradient(170deg,#3a120c,#1e0806 55%,#160604);border:1px solid #c8a050;outline:1px solid rgba(200,160,80,.45);outline-offset:-7px;box-shadow:0 10px 26px rgba(0,0,0,.6);transition:transform .2s,box-shadow .2s}
#drP .drc::before,#drP .drc::after{content:"";position:absolute;width:16px;height:16px;border:2px solid #e0b860}
#drP .drc::before{left:4px;top:4px;border-right:0;border-bottom:0}#drP .drc::after{right:4px;bottom:4px;border-left:0;border-top:0}
#drP .drc:not(.acc):hover{transform:translateY(-8px);box-shadow:0 18px 34px rgba(0,0,0,.7),0 0 26px rgba(240,190,90,.35)}
#drP .drseal{width:76px;height:76px;margin:6px 0 4px;display:flex;align-items:center;justify-content:center;font-family:"DFKai-SB","標楷體","KaiTi",serif;font-size:48px;color:#fbe6c6;background:radial-gradient(circle at 35% 30%,#c0302a,#8a1410);border-radius:10px;box-shadow:inset 0 0 0 3px #e8c8a0,inset 0 0 0 5px #9a1a14,0 3px 8px rgba(0,0,0,.5);transform:rotate(-4deg)}
#drP .drc b{font-family:"DFKai-SB","標楷體","KaiTi",serif;font-size:24px;color:#f6dfa8;letter-spacing:.2em;padding-left:.2em;font-weight:normal}
#drP .drln{width:70%;height:7px;background:radial-gradient(circle,#e0b860 2px,transparent 3px) center/12px 7px repeat-x;opacity:.7}
#drP .drr{margin:0;display:flex;gap:8px;align-items:flex-start;text-align:left;font-size:13.5px;line-height:1.55;width:100%}
#drP .drr u{text-decoration:none;flex:0 0 22px;height:22px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:12px;font-family:"DFKai-SB","標楷體","KaiTi",serif;margin-top:1px}
#drP .drr.good{color:#cfe8c0}#drP .drr.good u{background:#2e5a2a;color:#e8f8d8;box-shadow:inset 0 0 0 1px #8ac078}
#drP .drr.bad{color:#f0c4b4}#drP .drr.bad u{background:#6a1a14;color:#ffe0d4;box-shadow:inset 0 0 0 1px #d07060}
#drP .drn{margin-top:auto;color:#b8955a;font-size:11.5px}
#drP .drc.acc{cursor:default;max-width:300px;filter:saturate(.75);background:linear-gradient(170deg,#24100c,#100604);border-color:#8a5a3a}
#drP .drst{position:absolute;right:-6px;top:18px;transform:rotate(14deg);font-style:normal;font-family:"DFKai-SB","標楷體","KaiTi",serif;font-size:22px;letter-spacing:.2em;color:#e04a3a;border:2px solid #e04a3a;padding:2px 10px;border-radius:4px;opacity:.85}
#drP .drb{margin-top:18px}
#drP .drbtn{font-family:"DFKai-SB","標楷體","KaiTi",serif;font-size:20px;letter-spacing:.3em;padding:9px 30px 9px calc(30px + .3em);color:#fbe6c6;background:linear-gradient(#8a1a14,#5a0c08);border:1px solid #e0b860;cursor:pointer}
#drP .drbtn:hover{box-shadow:0 0 18px rgba(240,190,90,.4)}
body.mobile #drP{padding:14px 7% 14px}body.mobile #drP .drh{font-size:28px}body.mobile #drP .drc{min-height:0;padding:12px 10px}body.mobile #drP .drseal{width:52px;height:52px;font-size:32px}body.mobile #drP .drs{margin-bottom:10px}
.lsdr{margin-top:6px;color:#e8dcc0;font-size:12px;text-align:left}`;
  document.head.appendChild(st); }
