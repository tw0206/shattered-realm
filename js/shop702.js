'use strict';
// ================= 商店整理（7.02 優化第五批，2026-11-06）=================
// #22 技能書、冥淵之書、魔偶之書收進同一個「書冊」分頁，點進去再分三個子分頁（記得上次看的是哪一本）
// #13 冥淵之書加兩個下拉選單：依英雄陣營、依那本書英雄的主屬性篩選（跟你同主屬性的書效果比較好）
// #14 新分頁「合成表」：全部要合成的裝備一張表看完，表上任何一件（成品或材料）點一下就直接買
// 做法：原本的 renderShop 照畫，畫完再改分頁列；書冊的三個子分頁就是原本的 book／abyss／puppet 分頁，購買與排序邏輯都不動。
// 這支要在 abyssbook.js、drama.js、towergear.js 之後載入（它們會往 SHOP_TABS 加分頁）。
const SHOP_BOOKS = [['book', TR('技能書')], ['abyss', TR('冥淵之書')], ['puppet', TR('魔偶之書')]];
let shopBookSub = 'book';
const SHOP_AB_F = { realm: '', pri: '' };
// 合成表依這個順序分組（專屬武器只列自己英雄的）
const RECIPE_GROUPS = [['craft', TR('合成・神器')], ['mat', TR('素材裝備')], ['sig', TR('專屬武器')], ['tower', TR('塔防裝備')]];
SHOP_TABS.splice(SHOP_TABS.findIndex(t => t[0] === 'craft'), 0, ['recipe', TR('合成表')]);

// ---------- 合成表 ----------
// h：玩家英雄（標出已持有、算實際要付的錢）；buy：表上的裝備能不能點了直接買（鑑賞室只看不買）
function recipeHtml(h, buy) {
  const ownN = id => h ? h.inv.filter(v => v && v.id === id).length : 0;
  const chip = (id, big) => { const it = ITEMS[id], own = ownN(id) > 0, c = h ? costToBuild(h, id, new Set()) : fullCost(id);
    const tip = (it.name + '：' + itemDesc(it)).replace(/<[^>]+>/g, ' ').replace(/"/g, '');
    // 鑑賞室（沒有英雄）列出全部專屬武器：名字後面標出是誰的
    const who = !h && it.hero && HEROES[it.hero] ? `<small class="rcpW">${heroName(it.hero)}</small>` : '';
    return `<span class="rcp${big ? ' big t' + (it.tier || 1) : ''}${own ? ' ok' : ''}${buy ? ' buy' : ''}" ${buy ? `data-buy="${id}"` : ''} title="${tip}">${it.icon} ${it.name}${who}${own ? ' ✓' : ''}<i>💰${c}</i></span>`; };
  let s = TR`<div class="rcpHint">${buy ? TR('點表上任何一件裝備就直接買（材料已經有的會自動扣抵，綠色＝已持有）。') : TR('全部需要合成的裝備與它們的材料。')}</div>`;
  for (const [cat, nm] of RECIPE_GROUPS) {
    const ids = Object.keys(ITEMS).filter(id => ITEMS[id].cat === cat && ITEMS[id].comps && (!ITEMS[id].hero || !h || ITEMS[id].hero === h.key));
    if (!ids.length) continue; ids.sort((a, b) => (ITEMS[a].tier || 1) - (ITEMS[b].tier || 1) || fullCost(a) - fullCost(b));
    s += `<div class="rcpG">${nm}</div>`;
    for (const id of ids) { const it = ITEMS[id];
      s += `<div class="rcpRow">${chip(id, true)}<b>＝</b>${it.comps.map(c => chip(c)).join('<b>＋</b>')}`;
      if (it.mats) for (const m in it.mats) { const ok = (G.mats[m] || 0) >= it.mats[m]; s += `<b>＋</b><span class="cc${!h ? '' : ok ? ' ok' : ' bad'}" title="${MATS[m].from}">${MATS[m].icon}${MATS[m].name} ×${it.mats[m]}</span>`; }
      if (it.recipe) s += TR`<b>＋</b><span class="cc rc2">📜配方 💰${it.recipe}</span>`;
      s += '</div>'; } }
  return s;
}

// ---------- 改寫分頁列 ----------
const _renderShop702 = renderShop;
renderShop = function () {
  if (shopTab === 'books') shopTab = shopBookSub;
  const inBook = SHOP_BOOKS.some(b => b[0] === shopTab); if (inBook) shopBookSub = shopTab;
  _renderShop702();
  const P = $('shopP'), tabs = P.querySelector('.tabs'); if (!tabs) return;
  // 三種書的分頁拿掉，原本「技能書」那一格改成「書冊」
  for (const [k] of SHOP_BOOKS) { const t = tabs.querySelector(`[data-tab="${k}"]`); if (t && k !== 'book') t.remove(); }
  const bt = tabs.querySelector('[data-tab="book"]'); if (bt) { bt.dataset.tab = 'books'; bt.textContent = TR('書冊'); bt.classList.toggle('on', inBook); }
  if (inBook) { const sub = document.createElement('div'); sub.className = 'tabs subtabs';
    sub.innerHTML = SHOP_BOOKS.filter(b => b[0] !== 'puppet' || ITEMS.pbook).map(b => `<div class="tab${b[0] === shopTab ? ' on' : ''}" data-tab="${b[0]}">${b[1]}</div>`).join(''); tabs.after(sub); }
  const box = P.querySelector('.items'); if (!box) return;
  // 道具說明裡的素材表情符號（例如魔偶之書的🧵提魂線絲）換成素材的圖：只換文字節點，不動其他標籤
  { const mm = Object.values(MATS).filter(m => m.emoji && typeof m.icon === 'string' && m.icon.indexOf('<') >= 0), tw = document.createTreeWalker(box, NodeFilter.SHOW_TEXT), hit = [];
    while (tw.nextNode()) { const n = tw.currentNode; if (n.parentElement.closest('.item') && mm.some(m => n.nodeValue.indexOf(m.emoji) >= 0)) hit.push(n); }
    for (const n of hit) { let x = n.nodeValue.replace(/&/g, '&amp;').replace(/</g, '&lt;'); for (const m of mm) x = x.split(m.emoji).join(m.icon); const t = document.createElement('template'); t.innerHTML = x; n.replaceWith(t.content); } }
  // 合成表
  if (shopTab === 'recipe') { box.innerHTML = `<div class="rcpBox">${recipeHtml(G.player, true)}</div>`; return; }
  // 冥淵之書的篩選
  if (shopTab === 'abyss') { const keys = HERO_KEYS.filter(k => ITEMS['abook_' + k]), realms = [...new Set(keys.map(k => HEROES[k].realm))];
    const sel = (f, label, opts) => `<label>${label} <select data-abf="${f}"><option value="">${TR('全部')}</option>${opts.map(([v, t]) => `<option value="${v}"${SHOP_AB_F[f] === v ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`;
    const bar = document.createElement('div'); bar.className = 'abFil';
    bar.innerHTML = sel('realm', TR('陣營'), realms.map(r => [r, r])) + sel('pri', TR('主屬性'), ['str', 'agi', 'int'].map(a => [a, ATTR_NAME[a] + (a === G.player.def.pri ? TR('（跟你相同）') : '')]));
    let shown = 0;
    for (const el of box.querySelectorAll('.item')) { const k = ITEMS[el.dataset.id] && ITEMS[el.dataset.id].abyss; if (!k) continue; const d = HEROES[k];
      const ok = (!SHOP_AB_F.realm || d.realm === SHOP_AB_F.realm) && (!SHOP_AB_F.pri || d.pri === SHOP_AB_F.pri); el.style.display = ok ? '' : 'none'; if (ok) shown++; }
    bar.insertAdjacentHTML('beforeend', TR`<span class="c-d">共 ${shown} 本</span>`);
    const first = box.querySelector('.item'); box.insertBefore(bar, first || null); }
};
$('shopP').addEventListener('change', e => { const f = e.target.dataset && e.target.dataset.abf; if (!f) return; SHOP_AB_F[f] = e.target.value; renderShop(); });
$('shopP').addEventListener('click', e => { const c = e.target.closest('[data-buy]'); if (!c || !$('shopP').contains(c)) return; const h = G.player;
  if (!nearShop(h)) return err(TR('英雄需要回到萬界之心附近才能購買'));
  const r = buyItem(h, c.dataset.buy); if (r) err(r); else { sfx('coin'); const y = $('shopP').scrollTop; renderShop(); $('shopP').scrollTop = y; } });

(() => { const st = document.createElement('style'); st.textContent = `
#shopP .subtabs{margin:4px 0 6px;padding-left:12px;border-left:3px solid #6a5226;display:flex;gap:8px;flex-wrap:wrap}#shopP .subtabs .tab{padding:8px 22px;font-size:16px;font-weight:bold;min-width:96px;text-align:center}
.abFil{grid-column:1/-1;display:flex;gap:14px;align-items:center;flex-wrap:wrap;font-size:13px;color:#e9dcb0}
.abFil select{background:#1c160d;color:#ffe9a8;border:1px solid #6a5630;border-radius:4px;padding:2px 6px;font-size:13px}
.rcpBox{grid-column:1/-1}.rcpHint{font-size:12px;color:#c9b98a;margin-bottom:6px}
.rcpG{margin:12px 0 4px;padding-bottom:2px;border-bottom:1px solid #6a5630;color:#ffd76a;font-size:15px}
.rcpRow{display:flex;flex-wrap:wrap;align-items:center;gap:3px;padding:4px 2px;border-bottom:1px dashed rgba(106,86,48,.5);line-height:1.9}
.rcpRow b{color:#a99;font-weight:normal;margin:0 2px}
.rcp{display:inline-flex;align-items:center;gap:4px;font-size:12px;padding:1px 8px;border-radius:10px;border:1px solid #6a5630;background:#1c160d;color:#e6d9b0;white-space:nowrap}
.rcp i{font-style:normal;color:#ffd23e;font-size:11px}.rcpW{color:#9fd0ff;font-size:11px}
.rcp.big{font-size:14px;padding:2px 10px;min-width:150px;color:#ffe9a8;border-color:#a88a45}.rcp.big.t3{color:#ff9d5c}.rcp.big.t2{color:#b9a0ff}
.rcp.ok{border-color:#4a9a5a;background:#12301a;color:#9f9}
.rcp.buy{cursor:pointer}.rcp.buy:hover{border-color:#ffd76a;background:#2a2010}
body.mobile .rcp.big{min-width:0}`; document.head.appendChild(st); })();
