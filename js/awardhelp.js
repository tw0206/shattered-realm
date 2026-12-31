'use strict';
// ================= 謝幕結算的獎項說明（優化規劃第 4 項，《雪落槍鳴》）=================
// 結算畫面上每個獎項（MVP、最佳輸出／控場／坦克／支援）和「救援」旁邊加一個「？」，舞台底下再一顆「？ 獎項怎麼算」，
// 點開是一張說明卡，把 stats.js 實際的判定寫成白話（點哪一項就把那一項標亮）。判定本身沒有改。
// 這支放在 index.html 最後（stats.js、fix1023.js 之後）。
const AW_HELP = [
  ['mvp', '👑', 'MVP', TR('綜合表現分數最高的人，站在舞台中央。輸出、擊殺、控場、承傷、支援五項，各自跟隊上最高的人比（最高的人算滿分），再依重要程度加起來：輸出最重，其次是支援、控場，擊殺和承傷比較輕；每救援一次再多加一點分。')],
  ['dmg', '⚔', TR('最佳輸出'), TR('對敵人（含野怪、首領）造成的總傷害最多。技能、普攻、召喚物打的都算。')],
  ['ctrl', '⛓', TR('最佳控場'), TR('讓敵人被暈眩、凍住、驚嚇的總秒數最多。同一隻還在暈的時候再暈牠，只算多出來的秒數；緩速、纏住不算。')],
  ['taken', '🛡', TR('最佳坦克'), TR('自己承受的傷害最多：被扣掉的生命加上被打掉的護盾。自己的召喚物替你挨的打也算你的。')],
  ['heal', '✚', TR('最佳支援'), TR('給隊友和萬界之心的治療加護盾最多。補自己不算。')],
  ['resc', '🆘', TR('救援'), TR('隊友英雄的生命不到三成時，你替他補血或上盾，而且一次至少補他最大生命的 5%，就算救援一次。同一位隊友 5 秒內只算一次。')],
];
function awHelpOpen(k) {
  let el = $('awHelp');
  if (!el) { el = document.createElement('div'); el.id = 'awHelp'; document.body.appendChild(el);
    el.addEventListener('click', e => { if (e.target === el || e.target.closest('.awx')) el.classList.remove('on'); }); }
  el.innerHTML = `<div class="awbox"><div class="awt">${TR('獎項怎麼算')}<span class="awx">✕</span></div>
    ${AW_HELP.map(([id, ic, name, d]) => `<div class="awi${id === k ? ' cur' : ''}"><b>${ic} ${name}</b><p>${d}</p></div>`).join('')}
    <div class="awf">${TR('每個單項只頒給一個人；同分時頒給隊伍裡排前面的；那一項全隊都是 0 就不頒。')}</div></div>`;
  el.classList.add('on');
  const cur = el.querySelector('.awi.cur'); if (cur) cur.scrollIntoView({ block: 'nearest' });
}
(function () {
  const css = document.createElement('style');
  css.textContent = `
  .awq{display:inline-block;width:14px;height:14px;line-height:14px;margin-left:4px;border-radius:50%;background:rgba(255,230,160,.18);border:1px solid rgba(255,215,120,.6);color:#ffe29a;font-size:10px;font-style:normal;font-weight:bold;text-align:center;cursor:pointer;vertical-align:1px;letter-spacing:0}
  .awq:hover{background:rgba(255,215,120,.45);color:#fff}
  .cmvp{white-space:nowrap}.cmvp .awq{color:#3a2205;background:rgba(255,255,255,.45);border-color:#7a5210}
  .awhb{position:relative;z-index:1;display:block;margin:8px auto 0;padding:3px 14px;border-radius:12px;background:rgba(40,24,12,.8);border:1px solid #8a6a30;color:#ffd76a;font-size:12px;cursor:pointer}
  .awhb:hover{border-color:#e3b961;color:#fff}
  #awHelp{position:fixed;inset:0;z-index:200;display:none;align-items:center;justify-content:center;background:rgba(0,0,0,.55)}
  #awHelp.on{display:flex}
  #awHelp .awbox{width:min(460px,92vw);max-height:86vh;overflow:auto;padding:14px 18px;border-radius:10px;background:linear-gradient(#2e2216,#1c140c);border:1px solid #9a7a3e;box-shadow:0 8px 30px rgba(0,0,0,.7);color:#e9dcc0}
  #awHelp .awt{font-size:17px;font-weight:bold;color:#ffe29a;margin-bottom:8px;display:flex;align-items:center}
  #awHelp .awx{margin-left:auto;cursor:pointer;padding:0 6px;color:#c9b88f}#awHelp .awx:hover{color:#fff}
  #awHelp .awi{padding:7px 10px;margin-bottom:6px;border-radius:7px;border:1px solid transparent}
  #awHelp .awi.cur{background:rgba(255,215,120,.12);border-color:#c9a14e}
  #awHelp .awi b{color:#ffd76a;font-size:14px}#awHelp .awi p{margin:3px 0 0;font-size:13px;line-height:1.6}
  #awHelp .awf{font-size:12px;color:#a99a7a;margin-top:4px;line-height:1.5}`;
  document.head.appendChild(css);
  const q = k => `<i class="awq" data-aw="${k}">？</i>`;
  const _show = showResult;
  showResult = function () {
    const r = _show.apply(this, arguments), cur = document.querySelector('#overP .curtain'); if (!cur || cur._awq) return r; cur._awq = true;
    for (const s of cur.querySelectorAll('.caw span')) { const k = (/ca-(\w+)/.exec(s.className) || [])[1]; if (k) s.insertAdjacentHTML('beforeend', q(k)); }
    for (const m of cur.querySelectorAll('.cmvp')) m.insertAdjacentHTML('beforeend', q('mvp'));
    for (const f of cur.querySelectorAll('.cft')) if (f.textContent.indexOf(TR('救援')) >= 0) f.insertAdjacentHTML('beforeend', q('resc'));
    const st = cur.querySelector('.cstage'); if (st) st.insertAdjacentHTML('afterend', `<button class="awhb" data-aw="">？ ${TR('獎項怎麼算')}</button>`);
    return r;
  };
  document.addEventListener('click', e => { const b = e.target.closest('.awq,.awhb'); if (!b) return; e.preventDefault(); e.stopPropagation(); awHelpOpen(b.dataset.aw); }, true);
})();
