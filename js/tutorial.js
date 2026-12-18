'use strict';
// ================= 遊戲說明：手把手教學關卡（優化規劃第 5＋6 項，《雪落槍鳴》）=================
// 主選單「遊戲說明」：六章，可以只玩一章，也可以「全部依序」。
//   1 移動與攻擊、2 技能、3 商店與合成、4 蓋塔、5 野怪與首領：在真的戰場上照著提示做，做到了自動進下一步
//   6 各模式介紹：只有文字（難度、冥潭淵鏡、人生如戲、無限模式、突發狀況）
// 教學關卡裡不出怪潮、不存檔、隊友站在世界樹旁不動；畫面上方的說明框隨時可以「回主選單」。
// 另外：正式遊戲裡第一次遇到新東西（首領、驚嚇、凍傷、突發狀況、聚光燈、劇本卡……）跳一次小提示，不會暫停（HINTS）。
// 第一次開新局不再直接跳七頁說明，改成問要不要看重點提示（原本的 TUT_STEPS 留著）。
// 這支要在 skins.js 之後、autosave.js 之前載入。
const TG = { hero: 'knight', allies: ['ranger', 'fox', 'monk'], cur: null, timer: 0, starting: false };
const TGM = () => typeof MOB !== 'undefined' && MOB.on;
const tgT = (pc, mob) => TGM() && mob ? mob : pc;
const tgPl = () => G.player;
const tgSkill = i => SK[HEROES[TG.hero].skills[i]].name;
// 在場上生一群不會走的敵人（教學用：血少、打人不痛、不給錢以外的東西）
function tgFoes(type, n, x, z, hp) {
  const list = [];
  for (let i = 0; i < n; i++) { const e = spawnEnemy(type, 1, 1); e.x = x + (i % 3 - 1) * 2 + rand(-0.3, 0.3); e.z = z - Math.floor(i / 3) * 2 + rand(-0.3, 0.3); e.mesh.position.set(e.x, 0, e.z);
    e.path = []; e.wp = 0; e.jx = e.jz = 0; e.dmg = 4; e.hp = e.maxHp = hp || 150; e.xp = 30; e.noCount = true; e.aggro = 10; e.leash = 99; e.speed *= 0.6; list.push(e); }
  return list;
}
// 地上的目標標記：一圈會轉的光環＋一道光柱
let TG_MARK = null;
function tgMark(x, z) {
  if (TG_MARK) { scene.remove(TG_MARK); TG_MARK = null; } if (x === undefined) return;
  const g = new THREE.Group(), ring = new THREE.Mesh(RING_GEO, fxMat(0xffe070, 0.9)); ring.rotation.x = -Math.PI / 2; ring.scale.setScalar(2.2); ring.position.y = 0.15; g.add(ring);
  const beam = new THREE.Mesh(GEO.tube, fxMat(0xffe070, 0.25)); beam.scale.set(1.4, 12, 1.4); beam.position.y = 6; g.add(beam);
  g.position.set(x, 0, z); g.onBeforeRender = () => {}; ring.onBeforeRender = () => { const t = performance.now() / 1000; ring.rotation.z = t; ring.scale.setScalar(2.2 + Math.sin(t * 4) * 0.2); };
  scene.add(g); TG_MARK = g;
}
const tgInvHas = f => tgPl().inv.some(s => s && f(s.id));
const tgPots = () => { const s = tgPl().inv.find(v => v && v.id === 'potion'); return s ? s.n : 0; };
const tgCamp = () => CAMPS.find(c => c.type === 'treant' && c.x > 0 && c.z < 20) || CAMPS[0];

// ---------- 六章 ----------
// 每一步：t＝說明（電腦版／手機版）、go＝開始這一步時做的事、ok＝做到了沒（沒有 ok 的就是「看完按下一步」）
const TG_CH = [
  { n: TR('移動與攻擊'), ic: '🏃', d: TR('走路、看地圖、打倒敵人'), steps: [
    { t: () => TR('這一章教你怎麼移動和攻擊。<br>你的英雄是腳下有<b style="color:#ffd23e">黃色圈</b>的那位。畫面下方的大樹是「<b>萬界之心</b>」，整場遊戲就是要守住它。') },
    { t: () => tgT(TR('用滑鼠<b>右鍵</b>點地面，走到發光的圈裡。'), TR('用畫面<b>左下的搖桿</b>，走到發光的圈裡。')), go: s => { s.p = { x: CORE_POS.x + 10, z: CORE_POS.z - 20 }; tgMark(s.p.x, s.p.z); }, ok: s => dist2(tgPl().x, tgPl().z, s.p.x, s.p.z) < 6.25 },
    { t: () => tgT(TR('鏡頭：滑鼠移到畫面邊緣或按<b>方向鍵</b>移動鏡頭，<b>滾輪</b>縮放，<b>空白鍵</b>回到英雄身上，按住 <b>Alt</b> 拖曳可以轉視角。<br>試試看，好了按「下一步」。'), TR('鏡頭會跟著英雄走；兩根手指可以縮放畫面。<br>右上角的小地圖可以看整張地圖，好了按「下一步」。')), go: () => tgMark() },
    { t: () => tgT(TR('前面出現了三隻敵人。用<b>右鍵點敵人</b>就會走過去攻擊。<br>把三隻都打倒！'), TR('前面出現了三隻敵人。按<b>右下的攻擊鍵</b>會自動打最近的敵人。<br>把三隻都打倒！')),
      go: s => { s.f = tgFoes('crawler', 3, CORE_POS.x + 10, CORE_POS.z - 30, 160); tgMark(CORE_POS.x + 10, CORE_POS.z - 31); }, ok: s => s.f.every(e => !e.alive) },
    { t: () => TR('打倒敵人會得到<b style="color:#ffd23e">金幣</b>和<b>經驗</b>。經驗滿了英雄就升級，變強也能學技能。<br>英雄倒下不用緊張，過一會兒會在世界樹旁復活。'), go: () => tgMark() },
  ] },
  { n: TR('技能'), ic: '✨', d: TR('學技能、放技能、大招'), go: () => { const h = tgPl(); h.level = 6; h.skillLv = [0, 0, 0, 0]; h.skillPts = 2; recalc(h); h.hp = h.maxHp; h.mp = h.maxMp; }, steps: [
    { t: () => TR('每升一級得到一個<b>技能點</b>。現在英雄已經 6 級，有 2 個技能點。'), },
    { t: () => tgT(TR`點畫面右下技能列 <b>Q</b> 那一格右下角的「<b>＋</b>」，學會「${tgSkill(0)}」。`, TR`點技能鍵旁邊的「<b>＋</b>」，學會「${tgSkill(0)}」。`), ok: () => tgPl().skillLv[0] > 0 },
    { t: () => tgT(TR`按 <b>Q</b>，再用左鍵點敵人，放出「${tgSkill(0)}」。`, TR`按住技能鍵、拖向敵人再放開，放出「${tgSkill(0)}」。`),
      go: s => { s.f = tgFoes('crawler', 5, tgPl().x, tgPl().z - 9, 400); TG.cast = {}; }, ok: () => TG.cast[0] },
    { t: () => tgT(TR`<b>R</b> 是大招，6 級才能學。學會「${tgSkill(3)}」再按 <b>R</b> 放出來！`, TR`最大的那顆是大招，6 級才能學。點「＋」學會「${tgSkill(3)}」再放出來！`),
      go: s => { if (!units.some(u => u.team === 'enemy' && u.alive)) tgFoes('brute', 3, tgPl().x, tgPl().z - 9, 900); }, ok: () => TG.cast[3] },
    { t: () => tgT(TR('放技能要<b style="color:#7fb6ff">魔力</b>（藍條），放完要等冷卻。<br>滑鼠移到技能上可以看說明，以及它吃哪一項<b>屬性</b>加成。<br>按 <b>Z</b> 是「回城」：站著不動 3 秒就傳回世界樹。'), TR('放技能要<b style="color:#7fb6ff">魔力</b>（藍條），放完要等冷卻。<br>長按技能鍵可以看說明。<br>蓋塔鈕上方的小圓鈕是「回城」：站著不動 3 秒就傳回世界樹。')) },
  ] },
  { n: TR('商店與合成'), ic: '🏪', d: TR('買裝備、用素材合成、喝藥水'), go: () => { const h = tgPl(); G.gold = 1500; G.mats.fang = 3; h.hp = h.maxHp * 0.4; }, steps: [
    { t: () => tgT(TR('在世界樹附近才能買東西。按 <b>G</b>（或畫面下方的「🏪 商店」）打開商店。'), TR('在世界樹附近才能買東西。點畫面上的「🏪」打開商店。')), ok: () => $('shopM').classList.contains('on') },
    { t: () => TR('送你 1500 金幣。到「<b>武器</b>」或「<b>防具</b>」分頁，點一件裝備買下來。<br>前面有 <b style="color:#ffd23e">★</b> 的是有你主屬性的裝備，最適合你。'), ok: () => tgInvHas(id => !['potion', 'tp', 'fangNecklace'].includes(id)) },
    { t: () => TR('打野怪會掉<b>素材</b>。送你 3 個🦷狼牙：到「<b>素材裝備</b>」分頁，合成「<b>狼牙項鍊</b>」。<br>合成需要的小裝備會自動一起買。'), ok: () => tgInvHas(id => id === 'fangNecklace') },
    { t: () => tgT(TR('關掉商店。你的血只剩一半，按數字鍵 <b>1</b>（物品欄第一格的藥水）喝下去。'), TR('關掉商店。你的血只剩一半，點物品欄的<b>藥水</b>喝下去。')), go: s => { s.n = tgPots(); if (!s.n) { tgPl().inv[0] = { id: 'potion', n: 2 }; s.n = 2; } tgPl().hp = Math.min(tgPl().hp, tgPl().maxHp * 0.5); }, ok: s => tgPots() < s.n },
    { t: () => TR('裝備的<span style="color:#ff8a70">力量</span>加生命、<span style="color:#8ff08a">敏捷</span>加移速與攻速、<span style="color:#7fb6ff">智力</span>加魔力，主屬性還會加攻擊力。<br>「合成・神器」分頁是用小裝備合成的大裝備；「專屬武器」是每位英雄自己的武器，會改變普攻。') },
  ] },
  { n: TR('蓋塔'), ic: '🗼', d: TR('蓋塔、升級、選種類'), go: () => { G.gold = 3000; }, steps: [
    { t: () => TR('防禦塔會自動打經過的敵人，是守住世界樹最重要的幫手。送你 3000 金幣。') },
    { t: () => tgT(TR('按 <b>B</b> 進入建造，在<b>道路旁</b>左鍵蓋一座塔（可以連續蓋，按右鍵結束）。<br>路上發亮的一段就是塔打得到的範圍。'), TR('點「🔨」蓋塔鈕，再點<b>道路旁</b>的空地蓋一座塔。')), go: s => { s.n = towers.length; tgMark(CORE_POS.x - 9, CORE_POS.z - 26); }, ok: s => towers.length > s.n },
    { t: () => tgT(TR('左鍵點選剛蓋好的塔，右下角會列出它可以變成的塔：按 <b>Q</b>、<b>W</b>、<b>E</b>、<b>R</b> 等鍵選一種，就會升到 2 級。<br>（之後再升級是按 <b>U</b>）'), TR('點剛蓋好的塔，下方會列出它可以變成的塔：點一種，就會升到 2 級。')), go: () => tgMark(), ok: () => towers.some(t => t.alive && t.level >= 2) },
    { t: () => tgT(TR('升到 6 級時可以再選一種<b>專精</b>，最高 10 級。<br>選取塔或建造的時候，按 <b>T</b> 打開「分歧表」看所有的塔；按 <b>A</b> 可以把所有的塔各升一級。<br>電腦隊友也會自己蓋塔。'), TR('升到 6 級時可以再選一種<b>專精</b>，最高 10 級。<br>選塔時的「分歧表」可以看所有的塔。電腦隊友也會自己蓋塔。')) },
  ] },
  { n: TR('野怪與首領'), ic: '🐺', d: TR('打野拿素材、菁英怪、首領'), go: () => { const h = tgPl(); h.level = 12; h.skillLv = [3, 3, 3, 2]; h.skillPts = 0; recalc(h); h.hp = h.maxHp; h.mp = h.maxMp; }, steps: [
    { t: () => TR('小地圖上的<b>菱形</b>是野怪營地。野怪不會主動攻擊世界樹，但打倒牠們會掉<b>素材</b>，過一陣子會重生。<br>這一章先把英雄升到 12 級了。') },
    { t: () => TR('到發光標記的「<b>古樹精營地</b>」，把野怪全部打倒。<br>（野怪出招前地上會亮預警圈，記得閃開）'), go: s => { const c = s.c = tgCamp(); if (!c.alive) spawnCamp(c); tgMark(c.x, c.z); }, ok: s => !s.c.units.some(u => u.alive) },
    { t: () => TR('拿到素材了！素材可以在商店的「素材裝備」「專屬武器」分頁合成裝備。'), go: () => tgMark() },
    { t: () => TR('每波怪裡偶爾會有<b>菁英怪</b>：比較大隻、比較硬。旁邊出現了一隻，把牠打倒！'), go: s => { const h = tgPl(); s.f = tgFoes('elite', 1, h.x + 3, h.z - 6, 3500); s.f[0].dmg = 10; tgMark(s.f[0].x, s.f[0].z); }, ok: s => s.f.every(e => !e.alive) },
    { t: () => TR('每 5 波有一隻<b>首領</b>走中路，左右兩路各有一隻菁英怪。<br>首領會掉「虛蝕核心」，是合成專屬武器需要的材料。<br>按 <b>N</b>（或「提前召喚」）可以提前叫下一波，拿額外獎金。'), go: () => tgMark() },
  ] },
  { n: TR('各模式介紹'), ic: '📜', d: TR('難度、冥潭淵鏡、人生如戲、無限模式'), read: true, pages: () => [
    [TR('難度'), TR('<b>普通</b>：第一次玩選這個。<br><b>困難</b>：怪更硬，多一位<b>遊走隊友</b>（常駐左路或右路，有空就去打野）。<br><b>地獄</b>：再更硬，兩位遊走隊友。<br>通關一個難度，才會開放下一個。')],
    [TR('冥潭淵鏡'), TR('地獄通關後開放。首領換成英雄的<b>倒影</b>：會用那位英雄的招式（暗紅色），出招前有預警。<br>倒影掉落「冥淵鏡之碎片」，可以換「冥淵之書」學到別的英雄的一招。')],
    [TR('人生如戲'), TR('冥潭淵鏡通關後開放，整場是一齣戲：<br>・每 5 波落幕一次，選一張<b>劇本卡</b>（有好有壞，會改變接下來的規則），第 20、25 波還有「意外」。<br>・<b>聚光燈</b>會隨機照一位英雄：被照到的人受到的傷害變痛、敵人都打他，但金幣經驗加倍——電腦隊友會往塔後面退。<br>・首領是<b>戲班</b>的六個角色，每個都有自己的戲路。')],
    [TR('突發狀況'), TR('每種模式都有。一波打完時偶爾發生，進行中下一波會等它結束：<br>野怪爆走（衝向世界樹）、補給空投、虛蝕裂縫擴大、流星雨、商人到訪（裝備打折）。畫面右上會說明要做什麼。')],
    [TR('無限模式'), TR('通關後可以選「繼續挑戰」：怪越來越強、越來越密，看你能撐到第幾波。<br>成績會記在排行榜；撐越久，結算拿到的<b>造型點數</b>越多。')],
    [TR('造型點數'), TR('每一局結束依成績給點數：難度越高，每一波值的點數越多（人生如戲大約三場換一套）。<br>點數到主選單的「造型商店」兌換聖誕造型；造型換人物外觀，也換招式的特效顏色。')],
  ] },
];

// ---------- 開始／結束一章 ----------
function tgStart(ch, seq) {
  if (!ASSETS_READY) return; const C = TG_CH[ch]; if (!C) return;
  tgMenuClose(); if (C.read) { tgRead(ch, seq, 0); return; }
  document.querySelectorAll('.modal.on').forEach(m => m.classList.remove('on'));
  const t = $('title'); if (t) t.style.display = 'none'; const m = $('menu'); if (m) m.style.display = 'none'; const g = $('gal'); if (g) g.classList.remove('on');
  try { initAudio(); } catch (e) {}
  TG.starting = true; try { startGame(TG.hero, 'normal', TG.allies.slice()); } finally { TG.starting = false; }
  G.tut = { ch, seq, i: -1 }; G.paused = false; TG.cast = {};
  // 隊友站在世界樹前面不動
  G.heroes.forEach((h, i) => { if (h.isPlayer) return; h.x = CORE_POS.x + (i - 2) * 3; h.z = CORE_POS.z - 9; h.mesh.position.set(h.x, 0, h.z); h.anchor = { x: h.x, z: h.z }; h.order = { type: 'hold' }; });
  if (C.go) C.go(); tgStep(0);
  if (!TG.timer) TG.timer = setInterval(tgTick, 250);
}
function tgStep(i) {
  const T = G.tut; if (!T) return; const C = TG_CH[T.ch]; T.i = i; T.s = {};
  if (i >= C.steps.length) { tgDone(); return; }
  const st = C.steps[i]; try { if (st.go) st.go(T.s); } catch (e) { console.error(e); }
  tgPanel();
}
function tgTick() {
  const T = G.tut; if (!T || G.state !== 'play' || T.i < 0) return; const st = TG_CH[T.ch].steps[T.i]; if (!st || !st.ok || T.wait) return;
  let ok = false; try { ok = st.ok(T.s); } catch (e) {}
  if (ok) { T.wait = true; sfx('lvl'); const p = $('tgP'); if (p) p.classList.add('ok'); setTimeout(() => { T.wait = false; if (G.tut === T) tgStep(T.i + 1); }, 1100); }
}
function tgDone() {
  const T = G.tut, C = TG_CH[T.ch], d = LS.get('sj_tutdone', {}); d[T.ch] = 1; LS.set('sj_tutdone', d); tgMark();
  const next = T.ch + 1 < TG_CH.length ? T.ch + 1 : -1;
  tgPanelHtml(TR`<div class="tgh"><b>${C.ic} 第 ${T.ch + 1} 章「${C.n}」完成！</b></div><p>${next >= 0 ? TR`下一章是「${TG_CH[next].n}」。` : TR('全部的章節都學完了，祝你守望成功！')}</p>
    <div class="tgb">${next >= 0 ? TR`<button class="gbtn gold" data-tg="next">下一章：${TG_CH[next].n}</button>` : ''}<button class="gbtn" data-tg="again">再玩一次這章</button><button class="gbtn" data-tg="menu">回主選單</button></div>`);
  sfx('buff');
}
function tgPanel() {
  const T = G.tut, C = TG_CH[T.ch], st = C.steps[T.i], n = C.steps.length;
  const dots = C.steps.map((x, k) => `<i class="${k < T.i ? 'd' : k === T.i ? 'c' : ''}"></i>`).join('');
  tgPanelHtml(TR`<div class="tgh"><b>${C.ic} 第 ${T.ch + 1} 章　${C.n}</b><span class="tgd">${dots}</span><small>${T.i + 1} / ${n}</small></div><p>${st.t()}</p>
    <div class="tgb">${st.ok ? TR('<span class="tgw">👉 做到了就會自動進下一步</span><button class="gbtn" data-tg="skip">跳過這一步</button>') : TR('<button class="gbtn gold" data-tg="ok">下一步</button>')}<button class="gbtn" data-tg="menu">回主選單</button></div>`);
}
function tgPanelHtml(h) { let p = $('tgP'); if (!p) { p = document.createElement('div'); p.id = 'tgP'; document.body.appendChild(p); } p.className = 'on'; p.innerHTML = h; }
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('#tgP [data-tg]'); if (!b) return; e.stopPropagation(); const a = b.dataset.tg, T = G.tut; sfx('ui_click');
  if (a === 'menu') { try { sessionStorage.setItem('sj_tgback', '1'); } catch (er) {} location.reload(); return; }
  if (!T) return;
  if (a === 'ok' || a === 'skip') tgStep(T.i + 1);
  else if (a === 'next') tgStart(T.ch + 1, T.seq);
  else if (a === 'again') tgStart(T.ch, T.seq);
}, true);

// ---------- 教學關卡期間：不出怪潮、不存檔、隊友不動、記下放了哪些招 ----------
const _updateTG = update;
update = function () { if (G.tut && G.state === 'play') G.waveTimer = 999; return _updateTG.apply(this, arguments); };
const _callNextWaveTG = callNextWave;
callNextWave = function () { if (G.tut) { msg(TR('教學關卡裡不會出怪潮'), 'sm'); return; } return _callNextWaveTG.apply(this, arguments); };
const _saveGameTut = saveGame;
saveGame = function () { if (G.tut) return; return _saveGameTut.apply(this, arguments); };
const _aiHeroTG = aiHero;
aiHero = function (h, dt) { if (G.tut) { h.order = { type: 'hold' }; return; } return _aiHeroTG.apply(this, arguments); };
const _doCastTG = doCast;
doCast = function (h, slot) { const r = _doCastTG.apply(this, arguments); if (G.tut && RAW(h) === G.player && TG.cast) TG.cast[slot] = 1; return r; };
const _startGameTG = startGame;
startGame = function () { if (!TG.starting) { G.tut = null; const p = $('tgP'); if (p) p.className = ''; tgMark(); } return _startGameTG.apply(this, arguments); };

// ---------- 第六章：只有文字 ----------
function tgRead(ch, seq, k) {
  const C = TG_CH[ch], P = C.pages(), pg = P[k];
  tgMenuOpen(); const el = $('tgMenu');
  el.innerHTML = TR`<div class="tgmt"><h2>${C.ic} ${C.n}</h2><button class="gbtn" data-tm="back">回到章節</button></div>
    <div class="tgread"><div class="tgtabs">${P.map((p, i) => `<div class="${i === k ? 'on' : ''}" data-pg="${i}">${p[0]}</div>`).join('')}</div><div class="tgpg"><h3>${pg[0]}</h3><p>${pg[1]}</p></div>
    <div class="tgb">${k > 0 ? TR('<button class="gbtn" data-tm="prev">上一頁</button>') : ''}${k < P.length - 1 ? TR('<button class="gbtn gold" data-tm="nextpg">下一頁</button>') : TR('<button class="gbtn gold" data-tm="fin">看完了</button>')}</div></div>`;
  el.dataset.ch = ch; el.dataset.k = k;
  if (k === P.length - 1) { const d = LS.get('sj_tutdone', {}); d[ch] = 1; LS.set('sj_tutdone', d); }
}

// ---------- 主選單的「遊戲說明」 ----------
function tgMenuOpen() { let el = $('tgMenu'); if (!el) { el = document.createElement('div'); el.id = 'tgMenu'; document.body.appendChild(el); } el.classList.add('on'); return el; }
function tgMenuClose() { const el = $('tgMenu'); if (el) el.classList.remove('on'); }
// 關掉說明：如果背後還是教學關卡（第 6 章是從第 5 章接過來的），就回主選單
function tgMenuExit() { if (G.tut) { try { sessionStorage.setItem('sj_tgback', '1'); } catch (e) {} location.reload(); return; } tgMenuClose(); }
function tgMenu() {
  const el = tgMenuOpen(), d = LS.get('sj_tutdone', {}), n = TG_CH.filter((c, i) => d[i]).length;
  el.innerHTML = TR`<div class="tgmt"><h2>📘 遊戲說明</h2><span class="tgn">已完成 ${n} / ${TG_CH.length} 章</span><button class="gbtn" data-tm="x">關閉</button></div>
    <p class="tgi">每一章都是一小段實際操作：照著畫面上方的提示做，做到了就會進下一步。可以只挑一章，也可以從頭依序學完。</p>
    <div class="tgl">${TG_CH.map((c, i) => `<div class="tgc${d[i] ? ' done' : ''}" data-ch="${i}"><i>${c.ic}</i><div><b>${TR`第 ${i + 1} 章`}　${c.n}</b><span>${c.d}</span></div><em>${d[i] ? TR('✓ 已完成') : c.read ? TR('閱讀') : TR('開始')}</em></div>`).join('')}</div>
    <div class="tgb"><button class="gbtn gold big" data-tm="all">從第 1 章依序開始</button></div>`;
}
document.addEventListener('click', e => {
  const el = $('tgMenu'); if (!el || !el.classList.contains('on') || !el.contains(e.target)) return;
  const c = e.target.closest('.tgc'); if (c) { sfx('ui_click'); tgStart(+c.dataset.ch, false); return; }
  const pg = e.target.closest('[data-pg]'); if (pg) { tgRead(+el.dataset.ch, false, +pg.dataset.pg); return; }
  const b = e.target.closest('[data-tm]'); if (!b) return; const a = b.dataset.tm; sfx('ui_click');
  if (a === 'x') tgMenuExit(); else if (a === 'all') tgStart(0, true); else if (a === 'back' || a === 'fin') tgMenu();
  else if (a === 'prev') tgRead(+el.dataset.ch, false, +el.dataset.k - 1); else if (a === 'nextpg') tgRead(+el.dataset.ch, false, +el.dataset.k + 1);
});
addEventListener('keydown', e => { const el = $('tgMenu'); if (e.key === 'Escape' && el && el.classList.contains('on')) { e.preventDefault(); tgMenuExit(); } });
(function () {
  const s = $('tStart'); if (!s) return; const b = document.createElement('button'); b.id = 'tGuide'; b.textContent = TR('遊戲說明'); s.parentNode.insertBefore(b, s.nextSibling);
  b.onclick = () => { try { initAudio(); } catch (e) {} if (FS.auto) FS.enter(); tgMenu(); };
  let back = false; try { back = sessionStorage.getItem('sj_tgback') === '1'; sessionStorage.removeItem('sj_tgback'); } catch (e) {}
  if (back) tgMenu();
})();

// ---------- 第一次開新局：問要不要看重點提示 ----------
maybeTutorial = function () {
  if (LS.get('sj_tut') || G.tut) return; if (!G.paused) togglePause(); const el = $('tut'); el.style.display = 'block';
  el.innerHTML = TR`<div class="th"><b>第一次玩嗎？</b><span class="c-d">遊戲暫停中</span></div><p>主選單的「<b>遊戲說明</b>」有手把手的教學關卡（移動、技能、商店、蓋塔、野怪），之後隨時可以去玩。<br>現在要先看一遍重點提示嗎？</p>
    <div class="tb"><button class="gbtn" id="tutSkip">直接開始</button><span style="flex:1"></span><button class="gbtn gold" id="tutNext">看重點提示</button></div>`;
  $('tutSkip').onclick = () => showTut(-1); $('tutNext').onclick = () => showTut(0);
};

// ---------- 遊戲中第一次遇到新東西：小提示（不暫停，12 秒後自己收起來）----------
const HINTS = [
  ['boss', TR('首領來了'), TR('首領走中路，血很厚、招式很痛，出招前地上會亮預警。打倒會掉「虛蝕核心」。'), () => units.some(u => u.alive && u.boss && u.team === 'enemy')],
  ['mats', TR('拿到素材了'), TR('素材可以到商店的「素材裝備」「專屬武器」分頁合成裝備。'), () => Object.values(G.mats || {}).some(v => v > 0)],
  ['ult', TR('可以學大招了'), TR('英雄到 6 級，可以學 R 大招了，記得點「＋」。'), () => G.player && G.player.level >= 6 && !G.player.skillLv[3] && G.player.skillPts > 0],
  ['fear', TR('驚嚇'), TR('被驚嚇的敵人不能攻擊、到處亂跑，護甲大降——趁現在集火！'), () => typeof FEAR !== 'undefined' && FEAR.list.size > 0],
  ['frost', TR('凍傷'), TR('凍傷每疊一點就更慢；疊滿 5 點會整個凍住幾秒。'), () => typeof FROST !== 'undefined' && FROST.list.size > 0],
  ['event', TR('突發狀況'), TR('突發狀況進行中，下一波會等它結束。看畫面右上的說明，照著做有獎勵。'), () => typeof EV !== 'undefined' && !!EV.cur],
  ['spot', TR('聚光燈'), TR('被聚光燈照到的英雄：受到的傷害變痛、敵人都打他，但金幣經驗加倍。被照到時往塔後面退！'), () => typeof SP !== 'undefined' && !!SP.cur],
  ['card', TR('劇本卡'), TR('每 5 波落幕一次，選一張劇本卡：有好有壞，會改變接下來幾波的規則。'), () => { const m = $('drM'); return !!(m && m.classList.contains('on')); }],
  ['mirror', TR('倒影首領'), TR('冥潭淵鏡的首領是英雄的倒影，會用那位英雄的招式（暗紅色）。看到預警就閃！'), () => units.some(u => u.alive && u.mirror)],
  ['core', TR('世界樹被攻擊了'), TR('萬界之心被打了！按 Z 回城（或用回城卷軸）趕回去守。'), () => typeof CORE !== 'undefined' && CORE && CORE.hp < CORE.maxHp * 0.85],
];
const HINT = { q: [], cur: null };
setInterval(() => {
  if (G.state !== 'play' || G.tut || G.paused || window.__sim) return; const seen = LS.get('sj_hints', {});
  for (const h of HINTS) if (!seen[h[0]] && !HINT.q.includes(h) && HINT.cur !== h) { let ok = false; try { ok = h[3](); } catch (e) {} if (ok) HINT.q.push(h); }
  if (!HINT.cur && HINT.q.length) hintShow(HINT.q.shift());
}, 1000);
function hintShow(h) {
  const seen = LS.get('sj_hints', {}); seen[h[0]] = 1; LS.set('sj_hints', seen); HINT.cur = h;
  let el = $('hintP'); if (!el) { el = document.createElement('div'); el.id = 'hintP'; document.body.appendChild(el); el.onclick = () => hintHide(); }
  el.innerHTML = TR`<b>💡 ${h[1]}</b><span>${h[2]}</span><small>點一下收起</small>`; el.className = 'on'; sfx('ui_pick');
  clearTimeout(HINT.t); HINT.t = setTimeout(hintHide, 12000);
}
function hintHide() { const el = $('hintP'); if (el) el.className = ''; HINT.cur = null; }

(function () {
  const css = document.createElement('style');
  css.textContent = `
  #tgP{position:fixed;left:50%;top:56px;transform:translateX(-50%);z-index:40;width:min(620px,calc(100vw - 24px));display:none;background:linear-gradient(rgba(30,22,10,.96),rgba(18,12,6,.96));border:2px solid #c9a050;border-radius:12px;padding:10px 16px;color:#f2e4c8;box-shadow:0 6px 24px rgba(0,0,0,.6)}
  #tgP.on{display:block}body:has(.modal.on) #tgP,body:has(#skShop.on) #tgP{top:auto;bottom:10px}#tgP.ok{border-color:#7dff8a;box-shadow:0 0 24px rgba(125,255,138,.5)}
  #tgP .tgh{display:flex;align-items:center;gap:10px}#tgP .tgh b{color:#ffd76a;font-size:16px}#tgP .tgh small{color:#aab;margin-left:auto}
  #tgP .tgd{display:flex;gap:4px}#tgP .tgd i{width:8px;height:8px;border-radius:50%;background:#4a3a20}#tgP .tgd i.d{background:#7dff8a}#tgP .tgd i.c{background:#ffd76a}
  #tgP p{margin:8px 0;font-size:15px;line-height:1.7}
  #tgP .tgb{display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:flex-end}#tgP .tgw{flex:1;color:#9fd;font-size:13px}
  #tgMenu{position:fixed;inset:0;z-index:60;display:none;flex-direction:column;align-items:center;overflow:auto;background:radial-gradient(ellipse at 50% 0,#22304a,#080a12 70%);color:#eadfc4;padding:0 16px 20px}
  #tgMenu.on{display:flex}
  #tgMenu .tgmt{width:min(820px,100%);display:flex;align-items:center;gap:14px;padding:12px 0;border-bottom:2px solid #4a5a7a}
  #tgMenu .tgmt h2{margin:0;flex:1;font-family:"DFKai-SB","標楷體","KaiTi",serif;color:#ffd76a;letter-spacing:.2em;font-size:26px}#tgMenu .tgn{color:#9fd}
  #tgMenu .tgi{width:min(820px,100%);color:#c8c0a8;font-size:14px;line-height:1.7}
  #tgMenu .tgl{width:min(820px,100%);display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:10px}
  #tgMenu .tgc{display:flex;align-items:center;gap:12px;padding:12px;border:2px solid #3a4a6a;border-radius:10px;background:rgba(20,28,44,.85);cursor:pointer;transition:transform .15s,border-color .15s}
  #tgMenu .tgc:hover{transform:translateY(-2px);border-color:#ffd76a}#tgMenu .tgc.done{border-color:#3f8a50}
  #tgMenu .tgc i{font-style:normal;font-size:30px}#tgMenu .tgc div{flex:1}#tgMenu .tgc b{display:block;color:#ffe6b0}#tgMenu .tgc span{font-size:13px;color:#a8b0c0}
  #tgMenu .tgc em{font-style:normal;font-size:13px;padding:2px 10px;border-radius:10px;background:#5a4410;color:#ffd76a}#tgMenu .tgc.done em{background:#1f5a2a;color:#c8ffd0}
  #tgMenu .tgb{width:min(820px,100%);display:flex;gap:10px;justify-content:center;margin-top:16px}
  #tgMenu .tgread{width:min(820px,100%);margin-top:12px}
  #tgMenu .tgtabs{display:flex;gap:6px;flex-wrap:wrap}#tgMenu .tgtabs div{padding:6px 14px;border:1px solid #4a5a7a;border-radius:14px;cursor:pointer;color:#c8c0a8}#tgMenu .tgtabs div.on{background:#a8741c;color:#fff;border-color:#ffd76a}
  #tgMenu .tgpg{margin-top:12px;padding:14px 18px;border:1px solid #4a5a7a;border-radius:10px;background:rgba(20,28,44,.85)}#tgMenu .tgpg h3{margin:0 0 8px;color:#ffd76a}#tgMenu .tgpg p{margin:0;font-size:15px;line-height:1.9}
  #hintP{position:fixed;right:12px;top:120px;z-index:30;width:min(320px,calc(100vw - 24px));display:none;flex-direction:column;gap:4px;padding:10px 14px;background:rgba(20,30,44,.94);border:2px solid #7fb6ff;border-radius:10px;color:#e8f0ff;cursor:pointer;box-shadow:0 4px 18px rgba(0,0,0,.5)}
  #hintP.on{display:flex;animation:hintIn .35s ease-out}@keyframes hintIn{from{opacity:0;transform:translateX(20px)}to{opacity:1;transform:none}}
  #hintP b{color:#ffd76a;font-size:15px}#hintP span{font-size:13px;line-height:1.6}#hintP small{color:#8a98b0;font-size:11px;text-align:right}
  body.mobile #tgP{top:40px;padding:6px 10px}body.mobile #tgP p{font-size:13px;margin:4px 0;line-height:1.5}body.mobile #tgP .gbtn{font-size:13px;padding:4px 10px}
  body.mobile #hintP{top:90px;width:260px}`;
  document.head.appendChild(css);
})();
