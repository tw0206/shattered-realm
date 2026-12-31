'use strict';
// ================= 通用技能「回城」（優化規劃第 26 項，《雪落槍鳴》）=================
// 每位英雄都有：指令列最後一格（Z 鍵；手機版是蓋塔鈕上方的小圓鈕），引導 3 秒後傳回萬界之心，冷卻 90 秒。原本的回城卷軸照舊保留，兩個各算各的。
// 引導跟回城卷軸共用同一套（game.js 的 channel／tpUse／tpBreak、fix1023.js 的鎖操作）：期間不能移動、攻擊、施法、用道具；
// 只有暈眩、魅惑、驚嚇或倒下會打斷，被打斷不進冷卻（第 30 項的規則）。電腦隊友要回城時先用這招，冷卻中才用卷軸。
// 這支要在 mobile.js 之後、fix1023.js 之前載入。
const RECALL = { t: 3, cd: 90 };
function recallBusy(h) { return !!(h && h.tpCh && h.tpCh.recall && h.channel === h.tpCh); }
function recallCast(h) {
  if (!h || !h.alive || G.state !== 'play') return false;
  if (recallBusy(h)) return false;
  if (h.recallCd > 0) { if (h.isPlayer) err(TR`回城冷卻中（還要 ${Math.ceil(h.recallCd)} 秒）`); return false; }
  if (h.channel || h.action || h.stunT > 0) { if (h.isPlayer) err(TR('現在無法回城')); return false; }
  h.channel = h.tpCh = { t: RECALL.t, tp: true, recall: true }; h.order = null; h.target = null; h.moving = false;
  if (h.isPlayer) G.targeting = null; sfx('buff'); return true;
}
// 傳送成功：回城進冷卻、不扣卷軸；被打斷：不進冷卻
const _tpUseRC = tpUse;
tpUse = function (h) { if (h.tpCh && h.tpCh.recall) { h.tpCh = null; h.recallCd = RECALL.cd; return; } return _tpUseRC.apply(this, arguments); };
const _tpBreakRC = tpBreak;
tpBreak = function (h) { if (h.tpCh && h.tpCh.recall) { h.tpCh = null; if (h.isPlayer && h.alive && G.state === 'play') msg(TR('回城被打斷了（沒有進入冷卻）'), 'sm bad'); return; } return _tpBreakRC.apply(this, arguments); };
const _heroUpdateRC = heroUpdate;
heroUpdate = function (h, dt) { if (h.recallCd > 0) h.recallCd -= dt; return _heroUpdateRC.apply(this, arguments); };
// 陣亡期間 heroUpdate 不會跑：回城冷卻照樣倒數（跟技能冷卻一樣）
const _updateRC = update;
update = function (dt) { if (G.state === 'play' && G.heroes) for (const h of G.heroes) if (!h.alive && h.recallCd > 0) h.recallCd -= dt; return _updateRC.apply(this, arguments); };
// 引導到一半倒下：倒下後 heroUpdate 不會跑，打斷的判定等不到；復活時把它清掉，不然一復活就被傳回去（回城卷軸原本也有這個問題）
const _respawnRC = respawn;
respawn = function (h) { if (h && h.tpCh) tpBreak(h); return _respawnRC.apply(this, arguments); };
// 電腦隊友：要用卷軸回城的地方都先試回城
const _aiUseRC = aiUse;
aiUse = function (h, id) { if (id === 'tp' && !h.isPlayer && !(h.recallCd > 0) && recallCast(h)) return true; return _aiUseRC.apply(this, arguments); };

// ---------- 指令列最後一格（Z）----------
function recallDef(h) { const cd = h.recallCd > 0 ? h.recallCd : 0;
  return { key: 'Z', icon: typeof UI_ICON === 'function' ? UI_ICON('recall', '🏠') : '🏠', cd, cdMax: RECALL.cd, off: !h.alive || cd > 0, act: recallBusy(h), fn: () => recallCast(h),
    tip: TR`<h4>回城 <span class="c-d">[Z]</span></h4>引導 ${RECALL.t} 秒後傳送回萬界之心，冷卻 ${RECALL.cd} 秒。<br>引導期間不能移動、攻擊、施法；被暈眩、魅惑、驚嚇或倒下會打斷，打斷不進冷卻。<br><span class="c-d">回城卷軸照樣可以用，兩個各算各的。</span>` }; }
{ const _cd = cmdDefs;
  cmdDefs = function () { const a = _cd.apply(this, arguments), h = G.player;
    if (h && G.mode !== 'build' && !(G.sel && G.sel.kind === 'tower' && G.sel.alive) && !a[11]) a[11] = recallDef(h);
    return a; }; }

// ---------- 手機版：蓋塔鈕上方的小圓鈕（玩蘇硯時那一格是霍征、玩巴雷特時是彈匣鈕，回城就再往上一格）----------
if (typeof MOB !== 'undefined' && MOB.on && document.getElementById('mb')) {
  const el = document.createElement('div'); el.className = 'mbtn msm'; el.id = 'mRecall'; el.style.cssText = 'right:calc(var(--u)*51);bottom:calc(var(--u)*36);display:none';
  document.getElementById('mb').appendChild(el);
  el.addEventListener('touchstart', e => { e.preventDefault(); const h = G.player; if (!h) return; MOB.lastEnd = performance.now();
    if (G.paused) { const tip = $('tip'); tip.innerHTML = recallDef(h).tip; tip._src = null; tip.style.display = 'block'; tip.style.left = Math.max(6, (innerWidth - tip.offsetWidth) / 2) + 'px'; tip.style.top = '40px'; return; }
    recallCast(h); }, { passive: false });
  const _ru = renderUI;
  renderUI = function () { const r = _ru.apply(this, arguments), h = G.player, show = G.state === 'play' && !!h;
    if (el.style.display !== (show ? '' : 'none')) el.style.display = show ? '' : 'none';
    if (show) { const c = recallDef(h); let s = `<span class="ic">${c.icon}</span>`;
      if (c.cd > 0) s += `<span class="cd" style="height:${clamp(c.cd / c.cdMax * 100, 0, 100)}%"></span><span class="cdt">${Math.ceil(c.cd)}</span>`;
      if (el._html !== s) { el.innerHTML = s; el._html = s; } el.classList.toggle('off', !!c.off); el.classList.toggle('act', !!c.act);
      const b = h.key === 'suyan' || h.key === 'barrett' ? 50 : 36; if (el._b !== b) { el._b = b; el.style.bottom = `calc(var(--u)*${b})`; } }
    return r; };
}
