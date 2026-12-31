'use strict';
// ================= 鑑賞室與技能展示（7.02 優化第六批，2026-11-06）=================
// #26 鑑賞室新增「裝備介紹」分頁：合成表（商店那張，只看不買）＋基礎裝備一覽
// #7  首領圖鑑每一招都有解說；冥潭淵鏡的倒影列出全部英雄的倒影與招式
// #8  鑑賞室新增「技能書」分頁：技能書、魔偶之書、全部冥淵之書都能看說明、按下去實際展示（由目前選的英雄施放）
// #30 技能展示多一格「冥淵」：這位英雄的冥淵之書（召喚他的白色分身放招）
// #25 人物立繪頁的開關：主選單隨機輪播所有已解鎖的立繪
// #18 手機版技能展示面板：不再整塊縮小，改成窄版、字放大，說明區可以捲動
// 這支要在 gallery.js、demo.js、skins.js、abyssbook.js、drama.js、drama_boss.js、shop702.js 之後載入。

// ---------- #7 首領招式解說 ----------
const GAL_BOSS_SKD = {
  [TR('震地重擊')]: TR('舉拳重砸身邊的地面，預警圈內的英雄受到重擊並暈眩 0.8 秒。站遠一點就打不到。'),
  [TR('落石')]: TR('隨機挑兩位遠處的英雄，在他們腳下砸落石頭。看到腳下出現預警圈就走開。'),
  [TR('魂絲束縛')]: TR('用魂絲纏住最近的兩位英雄 3 秒：移動速度大減，而且每 0.4 秒被抽一次血。'),
  [TR('織魂召喚')]: TR('放出四隻織好的魂體小怪一起進攻。'),
  [TR('虛空尖嘯')]: TR('被兩個人以上近身圍住時發出尖嘯，把身邊的英雄震開並造成傷害。'),
  [TR('獵殺突襲')]: TR('鎖定離牠最遠的英雄，畫出一道紅線後撲過去重擊落點。看到紅線就快跑出圈。'),
  [TR('血刃旋風')]: TR('原地連轉三圈，每一圈都砍到身邊所有人。近戰英雄先退開再打。'),
  [TR('燼滅火雨')]: TR('在四位英雄腳下降下火柱，落地後留下燃燒 3 秒的火海，站在上面會持續掉血。'),
  [TR('熔岩震擊')]: TR('重砸身邊的地面，被打到的英雄身上著火，3 秒內持續受傷。'),
  [TR('烈焰眷族')]: TR('召喚四隻烈焰小怪助戰。'),
  [TR('碎星墜落')]: TR('瞄準英雄群的中心砸下大隕石（預警最久、範圍最大，砸到會暈），外圍再落四顆小碎星。'),
  [TR('星震')]: TR('重踩地面，身邊的英雄受傷並緩速 2.5 秒。'),
  [TR('星屑眷族')]: TR('召喚四隻星屑小怪助戰。'),
  [TR('終焉新星')]: TR('同時鎖定最多三位英雄，在腳下依序炸開紫色新星。'),
  [TR('虛蝕波動')]: TR('以自己為中心放出一圈往外擴散的波，掃到的英雄受傷並緩速。'),
  [TR('滅世重擊')]: TR('重擊身邊大範圍，被打到的英雄暈眩 0.8 秒。'),
  [TR('虛蝕眷族')]: TR('召喚四隻虛蝕小怪助戰。'),
  [TR('狂暴・蛻變')]: TR('血量掉到一半時狂暴：所有招式冷卻加快 35%。同時骨翼碎裂、原地蛻變成浮空的虛蝕巫妖。'),
  [TR('落沙包')]: TR('隨機挑三位英雄，沙包從舞台頂上一個接一個砸下來，砸到的人暈眩 0.6 秒。看到腳下的預警圈就走開。'),
  [TR('佈景倒下')]: TR('把背上的佈景板朝一位英雄推倒，地上先畫出一條長長的預警，壓到的人受到重擊並暈眩 1 秒。'),
  [TR('暗轉')]: TR('舞台燈全暗：身邊一大圈的英雄 2.5 秒內看不清楚，普攻會落空、移動也變慢。'),
  [TR('戲法分身')]: TR('一變三，三個丑角只有一個是真的。假的血很少、一打就散，14 秒後也會自己消失。'),
  [TR('彩球炸彈')]: TR('朝三位英雄丟出彩球，每顆會連彈三下，每一下的落點都會炸開。'),
  [TR('翻筋斗')]: TR('一個筋斗翻到離他最遠的英雄身邊，落地時砸一下，並把周圍的人彈開。'),
  [TR('水袖橫掃')]: TR('朝英雄甩出一排五個預警圈，站在圈裡的英雄受傷，還會被水袖捲回她身邊。'),
  [TR('迴旋舞')]: TR('原地連轉三圈，水袖每一圈都掃到身邊所有人。近戰英雄先退開。'),
  [TR('勾魂一眼')]: TR('被她看上一眼的英雄，1.6 秒內不由自主地走向她。'),
  [TR('舉鼎')]: TR('舉起大鼎朝英雄砸下，範圍很大，砸到的人暈眩 0.8 秒。'),
  [TR('策馬衝鋒')]: TR('朝離他最遠的英雄策馬直衝，地上先畫出直線預警，撞到的人受傷並被撞開。'),
  [TR('四面楚歌')]: TR('一聲令下，四個方向同時湧出他的兵。'),
  [TR('投影')]: TR('把最多三位英雄的影子投出來，影子會追著自己的本尊打 12 秒。'),
  [TR('化成剪影')]: TR('化成一片剪影快速移動 2.6 秒，這段時間打不到它；現身時在身邊砍一圈。'),
  [TR('燈滅')]: TR('燈一滅，畫面除了你的英雄附近之外整個變暗 5 秒，小心藏在暗處的影子。'),
  [TR('提線')]: TR('垂下絲線綁住最近的兩位英雄（第二幕三位）。預警圈出現時走開就不會被綁；被綁到會暈眩 1.5 秒並被拖到它身邊。'),
  [TR('傀儡登台')]: TR('放出四隻傀儡上台助戰（第二幕五隻）。'),
  [TR('斷線')]: TR('血量剩一半時頭上的線斷了：倒地 3 秒、受到的傷害加倍，趁這時候全力輸出，之後進入第二幕，招式也變快。'),
  [TR('全場提線')]: TR('第二幕才會用：全場每位英雄腳下都出現預警，沒走開的人暈眩 2 秒。'),
};
// 冥潭淵鏡：每位英雄的倒影出哪兩招（MIRROR_SK：id＝本尊的招式；mul＝威力是首領攻擊力的幾倍）
function galMirrorHtml() {
  // 沒有借用本尊招式的倒影（MIRROR_KITS 自己寫的招）：從招式程式裡喊出來的招名（B.say）抓名字
  const kitName = (k, i) => { const a = typeof MIRROR_KITS !== 'undefined' && MIRROR_KITS[k] && MIRROR_KITS[k][i], m = a && /(?:B\.say|MB\.ult)\(u,\s*TR\('([^']+)'\)/.exec(String(a.cast)); return m ? TR(m[1]) : ''; };
  const tag = i => `<i>${i ? TR('大招') : TR('小招')}</i>`;
  // 招名對不上的（炎斬、狙擊架、看我的槍）直接指定本尊的哪一招
  const KIT_ICON = { ignis: ['i_flame'], barrett: ['bt_range'], yanqiu: ['yq_thrust'] }, norm = s => String(s || '').replace(/[「」・\s]/g, '');
  const kitIcon = (k, i, n) => { const fix = KIT_ICON[k] && KIT_ICON[k][i]; if (fix && SK[fix]) return SK[fix].icon;
    const nn = norm(n), id = nn && (HEROES[k].skills || []).find(id => SK[id] && (norm(SK[id].name).indexOf(nn) >= 0 || nn.indexOf(norm(SK[id].name)) >= 0)); return id ? SK[id].icon : ''; };
  const rows = HERO_KEYS.map(k => { const d = HEROES[k], L = (typeof MIRROR_SK !== 'undefined' && MIRROR_SK[k]) || [null, null];
    const mv = [0, 1].map(i => { const m = L[i];
      if (m && SK[m.id]) return `<span title="${TR`威力＝首領攻擊力 ×${m.mul}，冷卻 ${m.cd} 秒`}">${SK[m.id].icon} ${SK[m.id].name}${tag(i)}</span>`;
      const n = kitName(k, i); return n ? `<span>${kitIcon(k, i, n)} ${n}${tag(i)}</span>` : ''; }).join('');
    return `<div class="gmr"><b style="color:${d.color}">${typeof mirrorName === 'function' ? mirrorName(k) : d.name}</b><div>${mv}</div></div>`; }).join('');
  return TR`<h4>全部倒影與招式</h4><p class="c-d" style="font-size:13px">倒影使出的是英雄本尊的招式（特效染成暗紅色），出手前會照那一招的形狀先畫出預警。滑鼠移到招式上看威力與冷卻。</p><div class="gmrs">${rows}</div>`;
}
const _galBoss702 = galBoss;
galBoss = function () { let s = _galBoss702(); const b = GAL_BOSS.find(x => x.id === GAL.boss) || GAL_BOSS[0];
  if (!codex().boss[b.id]) return s;
  const list = `<div class="gskd">${b.sk.map(n => `<div><b>${n}</b>${GAL_BOSS_SKD[n] ? `<span>${GAL_BOSS_SKD[n]}</span>` : ''}</div>`).join('')}</div>`;
  s = s.replace(/<div class="gsks">[\s\S]*?<\/div>/, b.id === 'mirror' ? galMirrorHtml() : list);
  return s; };

// ---------- 新分頁：裝備介紹、技能書 ----------
GAL_TABS.splice(GAL_TABS.findIndex(t => t[0] === 'ach'), 0, ['gear', TR('⚔️ 裝備介紹')], ['book', TR('📚 技能書')]);
const GAL_EXTRA = {
  gear() { const base = ['weapon', 'armor', 'acc'].map(c => Object.keys(ITEMS).filter(id => ITEMS[id].cat === c && !ITEMS[id].comps)).flat().sort((a, b) => fullCost(a) - fullCost(b));
    return TR`<div class="ggear"><h4>基礎裝備</h4><div class="ggb">${base.map(id => { const it = ITEMS[id]; return `<div><i>${it.icon}</i><b>${it.name}</b><small>💰${it.cost}</small><span>${itemDesc(it)}</span></div>`; }).join('')}</div>
      <h4>合成表</h4>${recipeHtml(null, false)}</div>`; },
  book() { const h = HEROES[GAL.hero], who = h.name.split('·')[1], ready = ASSETS_READY;
    const card = (sid, icon, nm, note) => { const sk = SK[sid]; if (!sk) return '';
      let dsc = ''; try { dsc = sk.desc(3); } catch (e) {}
      return `<div class="gbk"><div class="gbh"><i>${icon}</i><b>${nm}</b><button class="gbtn" data-bk="${sid}"${ready ? '' : ' disabled'}>${TR('▶ 展示')}</button></div>${note ? `<small>${note}</small>` : ''}<p>${dsc}</p></div>`; };
    const books = Object.keys(ITEMS).filter(id => ITEMS[id].cat === 'book' && ITEMS[id].book).map(id => card(ITEMS[id].book, ITEMS[id].icon, ITEMS[id].name)).join('');
    const pp = Object.keys(ITEMS).filter(id => ITEMS[id].cat === 'puppet' && ITEMS[id].book).map(id => card(ITEMS[id].book, ITEMS[id].icon, ITEMS[id].name, TR('人生如戲打倒首領掉的提魂線絲兌換'))).join('');
    const ab = HERO_KEYS.filter(k => ITEMS['abook_' + k]).map(k => card('ab_' + k, ITEMS['abook_' + k].icon, ITEMS['abook_' + k].name.replace(/^[^：]*：/, ''), TR`${HEROES[k].realm}・${ATTR_NAME[HEROES[k].pri]}型`)).join('');
    return TR`<div class="gbooks"><p class="c-d">技能書、魔偶之書按「展示」會由目前選的英雄 <b style="color:${h.color}">${who}</b> 在場上實際施放（到「🎭 角色」換英雄）；冥淵之書由那本書的英雄本人示範。說明是 3 級的效果。</p>
      <h4>技能書</h4><div class="gbks">${books}</div><h4>魔偶之書</h4><div class="gbks">${pp}</div><h4>冥淵之書<small>召喚那位英雄的白色分身施放他的招式</small></h4><div class="gbks">${ab}</div></div>`; },
};
const _galDraw702 = galDraw;
galDraw = function () {
  if (!GAL_EXTRA[GAL.tab]) return _galDraw702.apply(this, arguments);
  const real = GAL.tab; GAL.tab = 'ach'; _galDraw702.apply(this, arguments); GAL.tab = real;   // 先照常畫外框（內容會是成就頁），再換成這一頁的內容
  const el = $('gal'); if (!el) return; el.querySelectorAll('.gtabs [data-t]').forEach(t => t.classList.toggle('on', t.dataset.t === real));
  const body = el.querySelector('.gbody'); if (body) { body.className = 'gbody g-' + real; body.innerHTML = GAL_EXTRA[real](); }
};
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#gal [data-bk]'); if (!b || b.disabled) return; e.stopPropagation(); const id = b.dataset.bk;
  // 冥淵之書由那本書的英雄本人示範（第 6 格本來就是「這位英雄的冥淵之書」，展示中換英雄也會跟著換）；技能書、魔偶之書才由目前選的英雄示範
  if (/^ab_/.test(id) && HEROES[id.slice(3)]) { GAL.hero = id.slice(3); DEMO.book = null; } else DEMO.book = id;
  galDemo(4); }, true);
// 從「技能書」等分頁按展示，返回時回到原本那一頁（捲到原本的位置），不要跳回「角色」頁
const _galDemoRet = galDemo;
galDemo = function () { if (!GAL.demo) { const b = document.querySelector('#gal .gbody'); GAL.ret = GAL.tab !== 'hero' ? { tab: GAL.tab, top: b ? b.scrollTop : 0 } : null; } return _galDemoRet.apply(this, arguments); };
const _demoEndRet = demoEnd;
demoEnd = function () { const ret = GAL.demo && GAL.ret; GAL.ret = null; const r = _demoEndRet.apply(this, arguments);
  if (ret) { galOpen(ret.tab); const b = document.querySelector('#gal .gbody'); if (b) b.scrollTop = ret.top; }
  return r; };

// ---------- #8 #30 技能展示的第 6 格：書（slot 4） ----------
DEMO.book = null;
const demoBookOf = () => DEMO.book || 'ab_' + DEMO.key;
const _galDemo702 = galDemo;
galDemo = function (slot) { if (slot !== 4) DEMO.book = null; return _galDemo702(slot); };
const _demoEnd702 = demoEnd;
demoEnd = function () { DEMO.book = null; return _demoEnd702.apply(this, arguments); };
const _demoPanel702 = demoPanel;
demoPanel = function () {
  const s = DEMO.slot; if (s === 4) DEMO.slot = 0;
  const r = _demoPanel702.apply(this, arguments); DEMO.slot = s;
  const P = $('demoP'), tabs = P.querySelector('.dsk'), sid = demoBookOf(), sk = SK[sid]; if (!tabs || !sk) return r;
  const lbl = sk.abyss === 'puppet' ? TR('魔偶') : sk.abyss ? TR('冥淵') : TR('書');
  // 圖示用那本書在商店裡的圖（冥淵之書、魔偶之書、各本技能書都有自己的圖），找不到才用表情符號
  const bkIt = Object.values(ITEMS).find(it => it.book === sid), bkIco = (bkIt && bkIt.icon) || (sk.abyss === 'puppet' ? '🎎' : '📔');
  tabs.insertAdjacentHTML('beforeend', `<div class="ds bk${s === 4 ? ' on' : ''}" data-i="4"><i>${bkIco}</i><u>${lbl}</u></div>`);
  if (s === 4) { tabs.querySelectorAll('.ds').forEach(d => d.classList.toggle('on', d.dataset.i === '4'));
    const L = sk.abyss ? (DEMO.aw ? 4 : 3) : (DEMO.aw ? 4 : 3), det = P.querySelector('.ddet');
    if (det) det.innerHTML = TR`<h3>${sk.name}<em>D 鍵・書</em></h3><p>${sk.desc(L)}</p><p class="c-d" style="font-size:12.5px">展示的是 ${L} 級的效果${sk.abyss && sk.abyss !== 'puppet' ? TR('（打開「技能覺醒」看 4 級覺醒）') : ''}。</p>`; }
  return r; };
// 停在第 6 格時按左右換英雄：留在第 6 格（冥淵之書換成新英雄自己的那本），不要跳回 Q
$('demoP').addEventListener('click', e => { const b = e.target.closest && e.target.closest('button'); if (!b || DEMO.slot !== 4 || (b.dataset.a !== 'prev' && b.dataset.a !== 'next')) return;
  e.stopPropagation(); const i = HERO_KEYS.indexOf(DEMO.key), n = HERO_KEYS.length; DEMO.key = HERO_KEYS[(i + (b.dataset.a === 'next' ? 1 : n - 1)) % n];
  if (DEMO.book && /^ab_/.test(DEMO.book)) DEMO.book = null; demoPanel(); demoSetup(); }, true);
const _demoSetup702 = demoSetup;
demoSetup = function () {
  if (DEMO.slot !== 4) return _demoSetup702.apply(this, arguments);
  DEMO.slot = -1; try { _demoSetup702.apply(this, arguments); } finally { DEMO.slot = 4; }
  const h = G.player, sid = demoBookOf(), sk = SK[sid]; if (!h || !sk) return;
  h.book = sid; h.abLv = DEMO.aw ? 4 : 3; if (!sk.abyss && DEMO.aw) h.level = 16; h.cds[4] = 0; recalc(h); h.mp = h.maxMp;
  DEMO.len = Math.max(DEMO.len, sk.abyss ? 11 : 8);
};

// ---------- #19 技能升級差異：只列出會變的數值（例：劍氣攻擊力 5%→7.5%）----------
// 兩段說明把數字拿掉之後文字完全一樣，才逐一比對數字；結構不同（例如升級多了一句）就照舊顯示整段
function lvDiff(a, b) {
  const strip = t => String(t).replace(/<br\s*\/?>/g, '\n').replace(/<[^>]+>/g, ''), A = strip(a).split(/(\d+(?:\.\d+)?)/), B = strip(b).split(/(\d+(?:\.\d+)?)/);
  if (A.length !== B.length) return b;
  for (let i = 0; i < A.length; i += 2) if (A[i] !== B[i]) return b;
  const cut = /[，。、：；（）【】「」！？,;:!?()\n]|\.\s/, out = [];
  for (let i = 1; i < A.length; i += 2) { if (A[i] === B[i]) continue;
    // 標籤＝數字前面那一小段（從上一個標點或上一個數字之後算起），再修掉頭尾的單位、連接詞，只留像「暈眩」「護甲」這樣的短詞
    let pre = A[i - 1].split(cut).pop().replace(/^[%％\s]+/, '').replace(/^(秒內|秒|點|倍|層|次|隻|個|格|名|道|顆|支|範圍內|距離)?的?/, '');
    const neg = /[-－]\s*$/.test(pre), post = A[i + 1] || ''; pre = pre.replace(/[-－+＋×\s]+$/, '').trim();
    let lab = pre;
    if (!/[a-z]/i.test(lab)) { lab = lab.split(/並|且|再|使|讓|後/).filter(Boolean).pop() || ''; if (lab.length > 6 && lab.includes(String.fromCharCode(0x7684))) lab = lab.split(String.fromCharCode(0x7684)).filter(Boolean).pop() || lab; if (lab.length > 10) lab = lab.slice(-10); }
    else if (lab.length > 24) lab = lab.slice(-24).replace(/^\S*\s/, '');
    const unit = (/^\s*(%|％|秒|點|倍|層|次|隻|個|格|名|道|顆|支|範圍|距離|s\b)/.exec(post) || ['', ''])[1], sg = neg ? '-' : '';
    out.push(`${lab ? lab + ' ' : ''}${sg}${A[i]}→${sg}${B[i]}${unit}`); }
  return out.length ? out.join('、') : b;
}

// ---------- #25 主選單隨機輪播所有已解鎖的立繪 ----------
const CAR_RND = { on: !!LS.get('sj_carRnd', 0) };
if (typeof skCarousel === 'function') { const _skCar702 = skCarousel;
  skCarousel = function () { _skCar702.apply(this, arguments); if (!CAR_RND.on || typeof galArtList !== 'function') return;
    const L = galArtList().filter(a => !a.lock).map(a => ({ k: a.k, src: a.src, sk: a.sk }));
    for (let i = L.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [L[i], L[j]] = [L[j], L[i]]; }
    CAR.list = [{ src: 'assets/title_h.jpg', pos: 'center' }].concat(L); };
  const _galArt702 = galArt;
  galArt = function () { return TR`<label class="gcar"><input type="checkbox" data-car="1"${CAR_RND.on ? ' checked' : ''}> 主選單隨機輪播所有已解鎖的立繪（不勾＝照原本的順序輪播）</label>` + _galArt702(); };
  document.addEventListener('change', e => { if (!e.target.dataset || !e.target.dataset.car) return; CAR_RND.on = e.target.checked; LS.set('sj_carRnd', CAR_RND.on ? 1 : 0); CAR.i = -1; skCarousel(); }); }

// ---------- 樣式 ----------
(() => { const st = document.createElement('style'); st.textContent = `
#gal .gskd>div{padding:6px 0;border-bottom:1px dashed rgba(201,160,80,.25);line-height:1.6}#gal .gskd b{display:inline-block;min-width:96px;color:#ffd76a;margin-right:8px}#gal .gskd span{color:#d8d0bc;font-size:14px}
#gal .gmrs{display:flex;flex-direction:column;gap:4px}#gal .gmr{display:flex;gap:10px;align-items:baseline;padding:3px 0;border-bottom:1px dashed rgba(201,160,80,.2);font-size:13.5px}
#gal .gmr>b{flex:none;width:150px}#gal .gmr span{margin-right:12px;color:#e6d9b0}#gal .gmr i{font-style:normal;font-size:11px;color:#c98a6a;margin-left:4px}
#gal .g-gear,#gal .g-book{display:block;overflow:auto;padding:12px 22px}
#gal .ggear h4,#gal .gbooks h4{color:#ffd76a;font-size:17px;margin:14px 0 6px;border-bottom:1px solid #6a5028;padding-bottom:3px}#gal .gbooks h4 small{font-size:12px;color:#a99;margin-left:10px;font-weight:normal}
#gal .ggb{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:6px}#gal .ggb>div{background:rgba(0,0,0,.3);border:1px solid #4a3d22;border-radius:5px;padding:6px 8px;font-size:12.5px;line-height:1.5}
#gal .ggb i{font-style:normal;font-size:20px;margin-right:6px}#gal .ggb b{color:#ffe9a8}#gal .ggb small{color:#ffd23e;margin-left:6px}#gal .ggb span{display:block;color:#cfc6b0}
#gal .gbks{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:8px}#gal .gbk{background:rgba(0,0,0,.3);border:1px solid #4a3d22;border-radius:6px;padding:8px 10px}
#gal .gbh{display:flex;align-items:center;gap:8px}#gal .gbh i{font-style:normal;font-size:24px}#gal .gbh b{flex:1;color:#ffe9a8;font-size:15px}#gal .gbh .gbtn{padding:3px 12px;font-size:13px}
#gal .gbk small{display:block;color:#a9a090;font-size:12px}#gal .gbk p{margin:4px 0 0;font-size:13px;line-height:1.6;color:#d8d0bc;max-height:9.6em;overflow:auto}
#gal .gcar{display:block;margin:6px 0 4px;font-size:14px;color:#e9dcb0;cursor:pointer}
#demoP .dsk{grid-template-columns:repeat(6,1fr)}#demoP .dskin{flex:1;display:flex;align-items:center;justify-content:center;gap:8px;height:40px;font-size:14px;color:#c9b98a;border:1px solid rgba(255,255,255,.14);border-radius:6px;background:rgba(255,255,255,.03);white-space:nowrap}#demoP .ddet h3 em{white-space:nowrap}#demoP .dskin select{background:#1c160d;color:#ffe9b0;border:1px solid #6a5630;border-radius:4px;padding:2px 4px;font-size:14px}#demoP .ds.bk{border-color:rgba(120,200,255,.45)}
/* #18 手機版技能展示：不整塊縮小，改成窄版、字大一點 */
body.mobile #demoP{transform:none;left:4px;top:4px;bottom:4px;height:auto;width:min(340px,44vw);padding:8px 10px;gap:6px}
body.mobile #demoP .dh{gap:6px;padding-bottom:6px}body.mobile #demoP .dh .port{width:40px;height:40px}body.mobile #demoP .nav{width:24px;height:40px;font-size:20px}
body.mobile #demoP .dn small{font-size:12px;letter-spacing:1px}body.mobile #demoP .dn b{font-size:21px;letter-spacing:3px}body.mobile #demoP .dn span{font-size:11.5px}
body.mobile #demoP .dsw{gap:6px}body.mobile #demoP .dsw button,body.mobile #demoP .dsw select{height:30px;font-size:13px;letter-spacing:0;gap:5px}body.mobile #demoP .dsw button i{width:26px;height:14px}body.mobile #demoP .dsw button i::after{width:10px;height:10px}body.mobile #demoP .dsw button.on i::after{left:13px}
body.mobile #demoP .dsk{gap:4px}body.mobile #demoP .ds{height:44px}body.mobile #demoP .ds i{font-size:19px;line-height:28px}body.mobile #demoP .ds u{font-size:11px}
body.mobile #demoP .ddet{padding:6px 8px}body.mobile #demoP .ddet h3{font-size:18px;letter-spacing:2px}body.mobile #demoP .ddet p{font-size:14px;line-height:1.6}body.mobile #demoP .dx{font-size:13px;padding:5px 8px}body.mobile #demoP .dx b{font-size:13.5px}
body.mobile #demoP .dhint{display:none}body.mobile #demoP .db{gap:6px}body.mobile #demoP .db button{height:30px;font-size:12.5px}body.mobile #demoP .db.big button{height:38px;font-size:17px}
body.mobile #gal .gmr{flex-direction:column;gap:0}body.mobile #gal .gskd b{min-width:0;display:block}`; document.head.appendChild(st); })();
