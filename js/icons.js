'use strict';
// ================= 圖片圖示（改版「芳華引墨」）=================
// 把技能、道具、素材、防禦塔原本的表情符號換成 assets/icons/ 裡的圖（Gemini 畫的，128×128）。
// 要退回原本的表情符號：把 index.html 裡載入這支的那一行拿掉就好，其他檔案都沒有改。
// 做法：
//   1. 圖示寫成 <g-i class="gi" style="background-image:…" data-e="原本的表情符號">。用背景圖而不是 <img>：技能列冷卻時每一格都在重畫，
//      背景圖從快取直接畫上去，不會閃；自訂的標籤名稱也不會被 .si i、.slot span 這類既有的樣式套到。
//   2. 每張圖先在背景載入，載入成功才換上；載不到的那一個就繼續用表情符號，不會變成破圖。
//   3. 飄字與訊息列只能顯示文字：裡面的圖示自動換回表情符號。
(function () {
  const st = document.createElement('style');
  st.textContent = `g-i.gi{display:inline-block;width:1.2em;height:1.2em;background:center/cover no-repeat;border-radius:.16em;vertical-align:-.22em;flex:none}
  .slot>g-i.gi{position:absolute;left:2px;top:2px;width:calc(100% - 4px);height:calc(100% - 4px);border-radius:3px}
  .slot .k,.slot .lv,.slot .mn,.slot .n{text-shadow:0 0 2px #000,0 0 3px #000,0 0 4px #000}
  .item .ic g-i.gi{width:40px;height:40px;vertical-align:middle}
  .port>g-i.gi{width:76%;height:76%;border-radius:50%}
  .mbtn .ic g-i.gi{width:1.15em;height:1.15em;border-radius:50%;vertical-align:middle}`;
  document.head.appendChild(st);

  const tag = (path, emoji) => `<g-i class="gi" style="background-image:url(assets/icons/${path}.png)" data-e="${emoji}"></g-i>`;
  // 要換的東西：[物件, 圖檔路徑]；載入成功才把 icon 換成圖
  const jobs = [];
  if (typeof SK !== 'undefined') for (const k in SK) { const base = k.startsWith('ab_') && typeof ABOOK !== 'undefined' ? ABOOK.skill[k.slice(3)] : k; if (base) jobs.push([SK[k], 'skills/' + base]); }   // 冥淵之書的招式：用那位英雄原本招式的圖
  if (typeof ITEMS !== 'undefined') for (const k in ITEMS) jobs.push([ITEMS[k], 'items/' + (k.startsWith('abook_') ? 'abook' : k)]);
  if (typeof MATS !== 'undefined') for (const k in MATS) jobs.push([MATS[k], 'mats/' + k]);
  if (typeof TOWERS !== 'undefined') for (const k in TOWERS) jobs.push([TOWERS[k], 'towers/' + k]);
  if (typeof TW_SPEC !== 'undefined') for (const t in TW_SPEC) for (const s of ['a', 'b']) if (TW_SPEC[t][s]) jobs.push([TW_SPEC[t][s], 'towers/' + t + '_' + s]);
  const cache = {};
  for (const [o, path] of jobs) {
    if (!o || typeof o.icon !== 'string' || o.icon.indexOf('<') >= 0) continue;
    const emoji = o.icon; o.emoji = emoji;
    const done = ok => { if (ok) o.icon = tag(path, emoji); };
    if (cache[path]) { cache[path].then(done); continue; }
    cache[path] = new Promise(r => { const im = new Image(); im.onload = () => r(true); im.onerror = () => r(false); im.src = 'assets/icons/' + path + '.png'; });
    cache[path].then(done);
  }

  // ---------- 介面上的按鈕與標示（assets/icons/ui/）：一樣先載入，成功才換 ----------
  const UI_OK = {}, UI_KEYS = ['build', 'shop', 'amove', 'stop', 'hold', 'back', 'upgrade', 'upall', 'maxed', 'sell', 'sell_confirm', 'tree', 'book_empty', 'tower_slot',
    'gold', 'wave', 'timer', 'core', 'dmg', 'settings', 'pause', 'help', 'atk_melee', 'atk_ranged', 'port_boss', 'port_creep', 'port_neutral', 'port_summon', 'recall', 'reload'];
  for (const k of UI_KEYS) { const im = new Image(); im.onload = () => { UI_OK[k] = true; }; im.src = 'assets/icons/ui/' + k + '.png'; }
  const ui = (k, emoji) => UI_OK[k] ? tag('ui/' + k, emoji) : emoji;
  window.UI_ICON = ui;
  // 下方指令列：原本寫死的表情符號 → 圖（技能、塔的圖上面已經換過了，這裡只換純表情符號的那幾顆）
  const CMD_UI = { '🏗️': 'build', '🏪': 'shop', '⚔️': 'amove', '✋': 'stop', '🚩': 'hold', '↩️': 'back', '⬆️': 'upgrade', '⏫': 'upall', '⭐': 'maxed', '💰': 'sell', '❗': 'sell_confirm', '🌳': 'tree', '📚': 'book_empty' };
  const _cmdDefsIco = cmdDefs; cmdDefs = function () { const a = _cmdDefsIco.apply(this, arguments); for (const c of a) if (c && CMD_UI[c.icon]) c.icon = ui(CMD_UI[c.icon], c.icon); return a; };
  // 資訊欄的頭像（敵人、野怪、召喚物、萬界之心）
  const PORT_UI = { '👹': 'port_boss', '👾': 'port_creep', '🐾': 'port_neutral', '🦊': 'port_summon', '🌳': 'core' };
  const _uihIco = unitInfoHtml; unitInfoHtml = function (u) { let s = _uihIco.apply(this, arguments); for (const e in PORT_UI) if (s.indexOf('>' + e + '</div>') >= 0) s = s.replace('>' + e + '</div>', '>' + ui(PORT_UI[e], e) + '</div>'); return s; };
  // 技能展示的「普攻」
  if (typeof demoPanel === 'function') { const _dpIco = demoPanel; demoPanel = function () { const r = _dpIco.apply(this, arguments); const i = document.querySelector('.ds[data-i="-1"] i');
    if (i && (i.textContent === '🏹' || i.textContent === '⚔️')) i.innerHTML = ui(i.textContent === '🏹' ? 'atk_ranged' : 'atk_melee', i.textContent); return r; }; }
  // 最上面一排、塔防欄：這些是別的程式直接寫進去的文字，每次畫面更新後檢查一次，開頭還是表情符號就換成圖（只動開頭那個字，文字照舊）
  const LEAD = [['gold', 'gold', '💰'], ['wave', 'wave', '🌊'], ['nextBox', 'timer', '⏱'], ['coreBox', 'core', '🌳'], ['btnShop', 'shop', '🏪'], ['btnDmg', 'dmg', '💥'], ['btnSet', 'settings', '⚙'], ['btnPause', 'pause', '⏸'], ['btnHelp', 'help', '❔']];
  const lead = (el, k, e) => { const n = el && el.firstChild; if (!n || n.nodeType !== 3 || n.nodeValue.indexOf(e) !== 0 || !UI_OK[k]) return;
    n.nodeValue = n.nodeValue.slice(e.length).replace(/^️/, ''); const t = document.createElement('template'); t.innerHTML = ui(k, e); el.insertBefore(t.content.firstChild, n); };
  const _ruiIco = renderUI; renderUI = function () { const r = _ruiIco.apply(this, arguments);
    for (const [id, k, e] of LEAD) { const el = document.getElementById(id); if (!el) continue; lead(id === 'gold' || id === 'wave' ? el.parentElement : el, k, e); }
    for (const el of document.querySelectorAll('#inv .tslot.empty')) if (el.innerHTML.indexOf('🗼') === 0 && UI_OK.tower_slot) { const keep = el._html; el.innerHTML = el.innerHTML.replace('🗼', ui('tower_slot', '🗼')); el._html = keep; }   // _html 留原本的字串：原本的程式才不會每一格都重寫
    return r; };

  // ---------- 覺醒技能：專屬圖示（skills/aw_<招式>.png）＋華麗金框（框是這裡用樣式畫的，72 張圖本身沒有框）----------
  const st2 = document.createElement('style');
  st2.textContent = `g-i.gi.aw{position:relative;overflow:hidden;box-shadow:inset 0 0 0 1px #2a1600,inset 0 0 10px 5px rgba(255,200,60,.5)}
  .slot>g-i.gi.aw{left:1px;top:1px;width:calc(100% - 2px);height:calc(100% - 2px)}
  g-i.gi.aw::before{content:"";position:absolute;inset:0;pointer-events:none;box-sizing:border-box;border:3px solid transparent;
    border-image:linear-gradient(135deg,#fff7c8 0%,#f0b83a 22%,#7a4608 45%,#ffd860 60%,#a86a14 80%,#fff7c8 100%) 1;
    background:linear-gradient(rgba(255,230,140,.35),rgba(255,230,140,0) 18%,rgba(255,230,140,0) 82%,rgba(255,200,80,.3))}
  g-i.gi.aw::after{content:"";position:absolute;top:-60%;left:-120%;width:60%;height:220%;pointer-events:none;transform:rotate(25deg);
    background:linear-gradient(90deg,rgba(255,240,180,0),rgba(255,244,200,.6),rgba(255,240,180,0));animation:awSheen 3.2s ease-in-out infinite}
  @keyframes awSheen{0%,55%{left:-120%}100%{left:160%}}`;
  document.head.appendChild(st2);
  const AW_OK = {};
  if (typeof AW !== 'undefined') for (const sid in AW) { const im = new Image(); im.onload = () => { AW_OK[sid] = true; }; im.src = 'assets/icons/skills/aw_' + sid + '.png'; }
  // 覺醒圖示：有專屬圖就用專屬圖，還沒有就用原本技能的圖；兩種都加上金框
  const awTag = sid => { const sk = SK[sid], e = (sk && sk.emoji) || (sk && sk.icon) || '';
    const path = AW_OK[sid] ? 'skills/aw_' + sid : (sk && sk.icon && sk.icon.indexOf('<g-i') === 0 ? 'skills/' + sid : null);
    return path ? `<g-i class="gi aw" style="background-image:url(assets/icons/${path}.png)" data-e="${e}"></g-i>` : (sk ? sk.icon : ''); };
  window.AW_ICON = awTag;
  // 技能列（電腦版、手機版都吃 cmdDefs）：已覺醒的那一招換成覺醒圖示
  const _cmdDefsAw = cmdDefs; cmdDefs = function () { const a = _cmdDefsAw.apply(this, arguments), h = G.player;
    if (h && G.mode !== 'build' && !(G.sel && G.sel.kind === 'tower')) for (let i = 0; i < 4; i++) { const c = a[i]; if (c && c.aw && h.def && h.def.skills[i]) c.icon = awTag(h.def.skills[i]); }
    return a; };
  // 技能展示：打開「技能覺醒」時，正在展示的那一招換成覺醒圖示
  if (typeof demoPanel === 'function') { const _dpAw = demoPanel; demoPanel = function () { const r = _dpAw.apply(this, arguments);
    if (DEMO.aw && DEMO.slot >= 0 && HEROES[DEMO.key]) { const i = document.querySelector('.ds[data-i="' + DEMO.slot + '"] i'); if (i) i.innerHTML = awTag(HEROES[DEMO.key].skills[DEMO.slot]); }
    return r; }; }
  // 選英雄畫面的技能列表：勾「顯示覺醒後的效果」時，四招都換成覺醒圖示（那一頁是另外畫的，這裡等它畫完再換）
  { const box = document.getElementById('hinfo');
    if (box) new MutationObserver(() => { const t = document.getElementById('awTog'); if (!t || !t.checked) return;
      const k = box.querySelectorAll('.s1 .ic');
      k.forEach(ic => { const g = ic.querySelector('g-i.gi'); if (!g || g.classList.contains('aw')) return; const m = /skills\/([a-z_0-9]+)\.png/.exec(g.getAttribute('style') || ''); if (!m || !AW[m[1]]) return;
        const t2 = document.createElement('template'); t2.innerHTML = awTag(m[1]); g.replaceWith(t2.content.firstChild); }); }).observe(box, { childList: true, subtree: true }); }
  window.ICON_EMOJI = s => typeof s === 'string' && s.indexOf('<g-i') >= 0 ? s.replace(/<g-i [^>]*data-e="([^"]*)"[^>]*><\/g-i>/g, '$1') : s;   // 只能放文字的地方：圖示換回表情符號
  const _ft = ft; ft = function (x, y, z, text, color, size) { return _ft(x, y, z, ICON_EMOJI(text), color, size); };
  const _msg = msg; msg = function (text, cls) { return _msg(ICON_EMOJI(text), cls); };
})();
