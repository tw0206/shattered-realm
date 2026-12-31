'use strict';
// ================= 成就：只給榮譽（打勾＋完成度）。英雄成就全滿→選角頭像金框；全部達成→開始畫面徽章 =================
// 存在 sj_ach：{ v, done: { 成就代號: 達成時間 }, c: 累計用的計數 }。從這一版開始記，以前的局不補算（首領圖鑑例外，沿用圖鑑紀錄）
// 檢查時機：一局結束（gameOver）時檢查「這一局」的條件；累計類（MVP 次數、拍照、看影片、聽音樂…）在發生當下檢查
// 英雄成就：每位兩個。①用他（自己操作）通關任一難度 ②用他在一局裡達成他的招牌數字（門檻見 ACH_HERO）
const ACH_HERO = {   // [統計項目, 門檻, 名稱, 說明]　統計項目：dmg 輸出、kills 擊殺、ctrl 控場秒數、heal 支援、taken 承傷、resc 救援、nodie 零陣亡通關
  knight: ['taken', 30000, TR('城門不倒'), TR('用艾德溫在一局裡承受 {0} 點傷害')],
  sword: ['kills', 450, TR('劍出無影'), TR('用凌雲在一局裡擊殺 {0} 隻敵人')],
  mage: ['dmg', 1000000, TR('星辰隕落'), TR('用希芙拉在一局裡造成 {0} 點傷害')],
  fox: ['heal', 8000, TR('九尾庇佑'), TR('用白綾在一局裡替隊友補血、上盾 {0} 點')],
  berserk: ['taken', 25000, TR('越痛越笑'), TR('用布蘭在一局裡承受 {0} 點傷害')],
  ranger: ['dmg', 800000, TR('百步穿楊'), TR('用薇拉在一局裡造成 {0} 點傷害')],
  ninja: ['kills', 450, TR('影過無痕'), TR('用夜鴉在一局裡擊殺 {0} 隻敵人')],
  monk: ['kills', 300, TR('一腳一佛號'), TR('用無塵在一局裡擊殺 {0} 隻敵人')],
  necro: ['dmg', 600000, TR('亡者軍團'), TR('用莫緹絲在一局裡造成 {0} 點傷害（召喚物也算）')],
  paladin: ['resc', 3, TR('誓約守護'), TR('用瑟蓮在一局裡救援隊友 {0} 次')],
  engineer: ['dmg', 700000, TR('全速運轉'), TR('用墨翎在一局裡造成 {0} 點傷害（機關也算）')],
  taoist: ['ctrl', 500, TR('天雷號令'), TR('用玄霄在一局裡控場 {0} 秒')],
  ignis: ['dmg', 700000, TR('火之意志'), TR('用伊格尼斯在一局裡造成 {0} 點傷害')],
  duqu: ['nodie', 1, TR('一生未嘗一敗'), TR('用獨缺敗通關，而且一次都沒有倒下')],
  ragnar: ['ctrl', 250, TR('怒海翻騰'), TR('用拉格納在一局裡控場 {0} 秒')],
  jiuyu: ['kills', 350, TR('雨落劍成'), TR('用九雨在一局裡擊殺 {0} 隻敵人')],
  rosetta: ['kills', 350, TR('最後一幕'), TR('用蘿賽塔在一局裡擊殺 {0} 隻敵人')],
  suyan: ['dmg', 1000000, TR('落筆成陣'), TR('用蘇硯在一局裡造成 {0} 點傷害（霍征也算）')],
  yanqiu: ['ctrl', 600, TR('滿堂喝彩'), TR('用晏秋聲在一局裡控場 {0} 秒（驚嚇也算）')],
  noel: ['dmg', 500000, TR('提線劇場'), TR('用諾艾爾在一局裡造成 {0} 點傷害（木偶也算）')],
  hanyue: ['ctrl', 500, TR('千山暮雪'), TR('用寒月在一局裡控場 {0} 秒（凍住也算）')],
  barrett: ['dmg', 400000, TR('火力全開'), TR('用巴雷特在一局裡造成 {0} 點傷害')],
  xingwusi: ['kills', 400, TR('九雷震八荒'), TR('用刑無私在一局裡擊殺 {0} 隻敵人')],
  meiqiaoer: ['ctrl', 400, TR('冰心玉魄'), TR('用梅巧兒在一局裡控場 {0} 秒（凍住也算）')],
  liufeng: ['dmg', 900000, TR('四氣歸流'), TR('用柳風在一局裡造成 {0} 點傷害')],
  fuxuan: ['kills', 400, TR('九龍神劍'), TR('用傅軒在一局裡擊殺 {0} 隻敵人')],
};
// 門檻依 2026-10-19 的模擬（普通難度、電腦操作、30 波）抓：英雄招牌數字大約是電腦打得到的程度，自己操作通常更高
const ACH_N = { e1: 40, e2: 50, core: 0.8, sig: 10, aw: 10, heroes: 10, mvp: 10, slam: 3, resc: 5, photo: 10, tower: 15, kill: 600 };
const ACH_CAT = [['clear', TR('通關')], ['hero', TR('英雄')], ['col', TR('收集')], ['fun', TR('趣味')]];
// 每個成就：{ id, cat, n 名稱, d 說明, hero, end(ctx) 一局結束時判斷, prog() 累計進度 [目前, 目標] }
const ACH = [
  { id: 'c_normal', cat: 'clear', n: TR('初次守望'), d: TR('通關「普通」'), end: c => c.clear && c.diff === 'normal' },
  { id: 'c_hard', cat: 'clear', n: TR('百戰不殆'), d: TR('通關「困難」'), end: c => c.clear && c.diff === 'hard' },
  { id: 'c_hell', cat: 'clear', n: TR('煉獄歸來'), d: TR('通關「地獄」'), end: c => c.clear && c.diff === 'hell' },
  { id: 'c_abyss', cat: 'clear', n: TR('照見本心'), d: TR('通關「冥潭淵鏡」'), end: c => c.clear && c.diff === 'abyss' },
  { id: 'c_drama', cat: 'clear', n: TR('人生如戲'), d: TR('通關「人生如戲」'), end: c => c.clear && c.diff === 'drama' },
  { id: 'c_e1', cat: 'clear', n: TR('永夜不眠'), d: TR`無限模式撐過第 ${ACH_N.e1} 波`, end: c => c.survived >= ACH_N.e1 },
  { id: 'c_e2', cat: 'clear', n: TR('萬界不滅'), d: TR`無限模式撐過第 ${ACH_N.e2} 波`, end: c => c.survived >= ACH_N.e2 },
  { id: 'c_nodie', cat: 'clear', n: TR('毫髮無傷'), d: TR('通關任一難度，你的英雄一次都沒有倒下'), end: c => c.clear && c.deaths === 0 },
  { id: 'c_core', cat: 'clear', n: TR('固若金湯'), d: TR`通關任一難度時，萬界之心還有 ${ACH_N.core * 100}% 以上的生命`, end: c => c.clear && c.core >= ACH_N.core },
];
for (const k of HERO_KEYS) { const nm = HEROES[k].name.split('·')[1], x = ACH_HERO[k];
  ACH.push({ id: 'h1_' + k, cat: 'hero', hero: k, n: TR`${nm}・首演`, d: TR`用${nm}通關任一難度`, end: c => c.clear && c.key === k });
  if (x) ACH.push({ id: 'h2_' + k, cat: 'hero', hero: k, n: x[2], d: x[3], stat: x[0], need: x[1], end: c => c.key === k && (x[0] === 'nodie' ? c.clear && c.deaths === 0 : (c.me[x[0]] || 0) >= x[1]) }); }
const achCnt = k => Object.keys(achState().c[k] || {}).length;
ACH.push(
  { id: 'k_boss', cat: 'col', n: TR('首領圖鑑'), d: TR('首領圖鑑全部收集'), prog: () => [typeof codex === 'function' ? GAL_BOSS.filter(b => codex().boss[b.id]).length : 0, GAL_BOSS.length] },
  { id: 'k_film', cat: 'col', n: TR('影迷'), d: TR('在鑑賞室把每一支微電影看到最後'), prog: () => [achCnt('film'), GAL_FILM.length] },
  { id: 'k_bgm', cat: 'col', n: TR('知音'), d: TR('在鑑賞室聽過每一首曲子'), prog: () => [achCnt('bgm'), GAL_BGM.length] },
  { id: 'k_sig', cat: 'col', n: TR('神兵譜'), d: TR`合成 ${ACH_N.sig} 位不同英雄的專屬武器（你操作的英雄）`, prog: () => [achCnt('sig'), ACH_N.sig] },
  { id: 'k_aw', cat: 'col', n: TR('覺醒之道'), d: TR`覺醒過 ${ACH_N.aw} 種不同的技能（你操作的英雄）`, prog: () => [achCnt('aw'), ACH_N.aw] },
  { id: 'k_heroes', cat: 'col', n: TR('群英譜'), d: TR`用 ${ACH_N.heroes} 位不同的英雄通關`, prog: () => [achCnt('clr'), ACH_N.heroes] },
  { id: 'k_pbook', cat: 'col', n: TR('提線之主'), d: TR('把魔偶之書升到 4 級（覺醒）'), live: () => G.player && SK[G.player.book] && SK[G.player.book].abyss === 'puppet' && (G.player.abLv || 1) >= 4 },
  { id: 'f_mvp', cat: 'fun', n: TR('謝幕常客'), d: TR`在謝幕拿到 ${ACH_N.mvp} 次 MVP`, prog: () => [achState().c.mvp || 0, ACH_N.mvp] },
  { id: 'f_slam', cat: 'fun', n: TR('全能主角'), d: TR`一局裡你的英雄拿下 ${ACH_N.slam} 個單項獎`, end: c => c.awards >= ACH_N.slam },
  { id: 'f_resc', cat: 'fun', n: TR('及時雨'), d: TR`一局裡救援隊友 ${ACH_N.resc} 次`, end: c => (c.me.resc || 0) >= ACH_N.resc },
  { id: 'f_photo', cat: 'fun', n: TR('戰地攝影師'), d: TR`在拍照模式拍下 ${ACH_N.photo} 張照片`, prog: () => [achState().c.photo || 0, ACH_N.photo] },
  { id: 'f_tower', cat: 'fun', n: TR('築城者'), d: TR`一局裡你自己蓋的防禦塔同時有 ${ACH_N.tower} 座`, live: () => towers.filter(t => t.alive && !t.by).length >= ACH_N.tower },   // t.by＝電腦隊友蓋的（記著是誰），玩家蓋的沒有
  { id: 'f_cards', cat: 'fun', n: TR('照本宣科'), d: TR('在人生如戲的一局裡選滿 5 張劇本卡'), live: () => G.dr && G.dr.cards && G.dr.cards.length >= 5 },
  { id: 'f_kill', cat: 'fun', n: TR('所向披靡'), d: TR`一局裡你的英雄擊殺 ${ACH_N.kill} 隻敵人`, end: c => (c.me.kills || 0) >= ACH_N.kill },
);
// 英雄成就的門檻：說明裡的 {0} 換成數字
for (const a of ACH) if (a.stat && a.stat !== 'nodie') a.d = a.d.replace('{0}', a.need.toLocaleString('en-US'));

// ---------- 存檔 ----------
let ACH_S = null;
function achState() { if (!ACH_S) { ACH_S = LS.get('sj_ach', null); if (!ACH_S || ACH_S.v !== 1) ACH_S = { v: 1, done: {}, c: {} }; ACH_S.c = ACH_S.c || {}; } return ACH_S; }
const achSave = () => LS.set('sj_ach', achState());
const achDone = id => !!achState().done[id];
function achGive(a) { const s = achState(); if (s.done[a.id]) return; s.done[a.id] = Date.now(); achSave(); achToast(a); }
function achMark(k, v) { const s = achState(), o = s.c[k] = s.c[k] || {}; if (o[v]) return; o[v] = 1; achSave(); achCheckProg(); }
function achAdd(k, n) { const s = achState(); s.c[k] = (s.c[k] || 0) + (n || 1); achSave(); achCheckProg(); }
function achCheckProg() { for (const a of ACH) if (a.prog && !achDone(a.id)) { const [c, m] = a.prog(); if (c >= m) achGive(a); } }
const achTotal = () => ACH.length, achCount = () => ACH.filter(a => achDone(a.id)).length;
const achHeroAll = k => ACH.filter(a => a.hero === k).every(a => achDone(a.id));

// ---------- 達成提示 ----------
const ACH_Q = []; let achBusy = false;
function achToast(a) { ACH_Q.push(a); if (!achBusy) achNext(); }
function achNext() { const a = ACH_Q.shift(); if (!a) { achBusy = false; return; } achBusy = true;
  const el = document.createElement('div'); el.className = 'achT'; el.innerHTML = TR`<i>🏆</i><div><small>成就達成</small><b>${a.n}</b><span>${a.d}</span></div>`; document.body.appendChild(el);
  try { sfx('lvl'); } catch (e) {} requestAnimationFrame(() => el.classList.add('on'));
  setTimeout(() => { el.classList.remove('on'); setTimeout(() => { el.remove(); achNext(); }, 450); }, 3200); }

// ---------- 一局的追蹤 ----------
const _startGameAch = startGame;
startGame = function () { const r = _startGameAch.apply(this, arguments); G.achDeaths = 0; G.achMvp = false; return r; };
const _killAch = kill;
kill = function (u, src) { const was = u && u.alive; _killAch(u, src); if (was && u.kind === 'hero' && u.isPlayer && G.state === 'play') G.achDeaths = (G.achDeaths || 0) + 1; };
setInterval(() => { if (G.state !== 'play') return; const h = G.player; if (!h) return;
  for (const a of ACH) if (a.live && !achDone(a.id) && a.live()) achGive(a);
  if (h.inv && h.inv.some(i => i && i.id === 'sig_' + h.key)) achMark('sig', h.key);
  const aw = awSkill(h); if (aw) achMark('aw', aw); }, 2000);
const _gameOverAch = gameOver;
gameOver = function (win) { const was = G.state; _gameOverAch.apply(this, arguments); if (was !== 'play') return;
  try { achEnd(win); } catch (e) { console.error(e); } };
function achEnd(win) {
  const h = G.player; if (!h) return; const team = teamData(), i = G.heroes.indexOf(h), me = team[i] || {}, aw = typeof stAwards === 'function' ? stAwards(team) : null;
  const clear = !!win && !G.endless;
  const c = { key: h.key, diff: G.diffKey, clear, deaths: G.achDeaths || 0, core: CORE ? CORE.hp / CORE.maxHp : 0, me, survived: G.endless ? G.wave - 1 : 0, awards: aw ? aw.res[i].length : 0 };
  if (aw && aw.mvp === i && !G.achMvp) { G.achMvp = true; achAdd('mvp'); }
  if (clear) achMark('clr', h.key);
  for (const a of ACH) if (a.end && !achDone(a.id) && a.end(c)) achGive(a);
}
// 拍照、微電影、音樂、首領圖鑑
if (typeof photoShot === 'function') { const _shotAch = photoShot; photoShot = function () { const r = _shotAch.apply(this, arguments); achAdd('photo'); return r; }; }
if (typeof INTRO !== 'undefined') { const _playAch = INTRO.play.bind(INTRO);
  INTRO.play = function (src) { _playAch(src); const v = INTRO.el && INTRO.el.querySelector('video'), f = GAL_FILM.findIndex(x => x.src === (src || INTRO.src));
    if (v && f >= 0) v.addEventListener('timeupdate', () => { if (v.duration && v.currentTime > v.duration - 1.5) achMark('film', f); }); }; }
if (typeof galPlay === 'function') { const _gpAch = galPlay; galPlay = function (i) { const r = _gpAch.apply(this, arguments); if (GAL.au && GAL_BGM[i]) achMark('bgm', GAL_BGM[i][0]); return r; }; }
if (typeof codexMark === 'function') { const _cmAch = codexMark; codexMark = function () { const r = _cmAch.apply(this, arguments); achCheckProg(); return r; }; }

// ---------- 鑑賞室的成就分頁 ----------
galAch = function () {
  const n = achCount(), T = achTotal(), pct = Math.floor(n / T * 100), f = GAL.achF || 'all';
  const card = a => { const ok = achDone(a.id), p = a.prog && !ok ? a.prog() : null, dt = ok ? new Date(achState().done[a.id]).toLocaleDateString() : '';
    return `<div class="ach${ok ? ' ok' : ''}"><i>${ok ? '✓' : a.hero ? '' : '🔒'}</i>${a.hero ? `<u class="port img pt-${a.hero}" style="background-color:${HEROES[a.hero].color}"></u>` : ''}<div><b>${a.n}</b><span>${a.d}</span>${p ? `<em><s style="width:${Math.min(100, p[0] / p[1] * 100)}%"></s></em><small>${Math.min(p[0], p[1])} / ${p[1]}</small>` : ''}${dt ? `<small>${dt}</small>` : ''}</div></div>`; };
  const tabs = [['all', TR('全部')]].concat(ACH_CAT).map(([k, nm]) => { const l = k === 'all' ? ACH : ACH.filter(a => a.cat === k); return `<div data-af="${k}" class="${k === f ? 'on' : ''}">${nm} ${l.filter(a => achDone(a.id)).length}/${l.length}</div>`; }).join('');
  const list = ACH_CAT.filter(([k]) => f === 'all' || f === k).map(([k, nm]) => TR`<h4>${nm}</h4><div class="achs">${ACH.filter(a => a.cat === k).map(card).join('')}</div>`).join('');
  return TR`<div class="achTop"><div class="achP"><b>${pct}%</b><span>已達成 ${n} / ${T}</span><em><s style="width:${pct}%"></s></em></div><div class="achF">${tabs}</div></div><div class="achL">${list}</div>`;
};
addEventListener('click', e => { const t = e.target.closest && e.target.closest('#gal [data-af]'); if (!t) return; GAL.achF = t.dataset.af; galDraw(); });

// ---------- 金框與徽章 ----------
if (typeof pbTile === 'function') { const _pbTileAch = pbTile; pbTile = function (t, k, d) { _pbTileAch(t, k, d); t.classList.toggle('agold', achHeroAll(k)); }; }
if (typeof galHero === 'function') { const _ghAch = galHero; galHero = function () { return _ghAch().replace(/class="gface( on)?" data-h="(\w+)"/g, (m, on, k) => `class="gface${on || ''}${achHeroAll(k) ? ' agold' : ''}" data-h="${k}"`); }; }
function achBadge() { const t = $('title'); if (!t) return; let b = $('achBadge'); const all = achCount() >= achTotal();
  if (!all) { if (b) b.remove(); return; } if (!b) { b = document.createElement('div'); b.id = 'achBadge'; t.appendChild(b); } b.innerHTML = TR('🏆<b>萬界傳說</b><small>全成就達成</small>'); }
achBadge(); setInterval(achBadge, 3000);
{ const st = document.createElement('style');
  st.textContent = `.achT{position:fixed;left:50%;top:70px;transform:translate(-50%,-20px);z-index:270;display:flex;gap:12px;align-items:center;padding:10px 20px 10px 14px;border-radius:12px;background:linear-gradient(rgba(70,46,12,.96),rgba(30,18,6,.96));border:2px solid #ffd76a;box-shadow:0 0 26px rgba(255,200,80,.45);color:#f3e2b3;opacity:0;transition:opacity .4s,transform .4s;pointer-events:none;max-width:90vw}
.achT.on{opacity:1;transform:translate(-50%,0)}.achT i{font-style:normal;font-size:30px}.achT small{display:block;color:#ffd76a;font-size:12px;letter-spacing:2px}.achT b{display:block;font-size:18px;color:#fffbe6}.achT span{font-size:12px;color:#c9b98a}
#gal .g-ach{overflow:hidden}#gal .achTop{display:flex;gap:16px;align-items:center;flex-wrap:wrap}
#gal .achP{display:flex;align-items:center;gap:10px;min-width:260px}#gal .achP b{font-size:30px;color:#ffd76a;font-family:"DFKai-SB","標楷體","KaiTi",serif}#gal .achP span{color:#c9b98a;font-size:13px}
#gal .achP em,#gal .ach em{display:block;flex:1;height:8px;border-radius:4px;background:#2a2014;overflow:hidden;min-width:90px}#gal .achP s,#gal .ach s{display:block;height:100%;background:linear-gradient(90deg,#c8921e,#ffd76a)}
#gal .achF{display:flex;gap:6px;flex-wrap:wrap}#gal .achF div{padding:4px 12px;border:1px solid #6a5028;border-radius:14px;cursor:pointer;color:#c9b98a;font-size:13px}#gal .achF div.on{background:#6a4410;color:#fffbe6;border-color:#ffd76a}
#gal .achL{flex:1;overflow:auto;margin-top:8px;padding-right:4px}#gal .achL h4{margin:10px 0 6px}
#gal .achs{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:6px}
#gal .ach{display:flex;gap:8px;align-items:center;padding:7px 10px;border:1px solid #3a2c18;border-radius:8px;background:rgba(20,13,6,.75);opacity:.72}
#gal .ach.ok{opacity:1;border-color:#a88a45;background:rgba(70,48,14,.55)}
#gal .ach>i{font-style:normal;width:22px;height:22px;border-radius:50%;flex:0 0 22px;display:flex;align-items:center;justify-content:center;font-size:12px;background:#2a2014;color:#8a7a5a}#gal .ach.ok>i{background:radial-gradient(#ffe9a0,#d8962a);color:#2a1600;font-weight:bold}
#gal .ach u{flex:0 0 34px;height:34px;border-radius:50%;border:1px solid #6a5028}#gal .ach div{min-width:0;flex:1}
#gal .ach b{display:block;font-size:14px;color:#ffe9b0}#gal .ach span{display:block;font-size:12px;color:#b9ab88}#gal .ach small{font-size:11px;color:#8a7a5a}
#gal .ach em{margin-top:3px}
.rt.agold{border-color:#ffd76a!important;box-shadow:0 0 10px rgba(255,210,90,.75),inset 0 0 0 2px #e0a530}
#gal .gface.agold{border-color:#ffd76a;box-shadow:0 0 10px rgba(255,210,90,.8),inset 0 0 0 2px #e0a530}
#achBadge{position:absolute;right:max(16px,env(safe-area-inset-right));top:max(14px,env(safe-area-inset-top));z-index:2;display:flex;flex-direction:column;align-items:center;padding:8px 16px;border-radius:12px;background:linear-gradient(rgba(90,60,14,.92),rgba(40,24,6,.92));border:2px solid #ffd76a;box-shadow:0 0 22px rgba(255,200,80,.55);color:#ffe9b0;font-size:26px;line-height:1.1}
#achBadge b{font-family:"DFKai-SB","標楷體","KaiTi",serif;font-size:18px;letter-spacing:.2em;margin-top:2px}#achBadge small{font-size:11px;color:#c9b98a;letter-spacing:2px}`;
  document.head.appendChild(st); }
