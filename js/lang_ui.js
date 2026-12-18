'use strict';
// ================= 語言選擇：開始畫面右上角的按鈕，以及設定裡的一列 =================
// 語言名稱一律用該語言自己的寫法（English、日本語…），不翻譯。選了之後存起來並重新載入頁面。
(function () {
  if (I18N.avail.length < 2) return;
  const st = document.createElement('style');
  st.textContent = `#tLang{position:absolute!important;right:max(14px,env(safe-area-inset-right));top:14px;z-index:3}
  #tLang>button{font-family:inherit;font-size:16px;padding:8px 14px;border-radius:10px;cursor:pointer;color:#ffe9b0;background:rgba(30,18,6,.82);border:1.5px solid #c9a050}
  #tLang>div{display:none;flex-direction:column;gap:6px;margin-top:6px}#tLang.on>div{display:flex}
  #tLang>div button{font-family:inherit;font-size:16px;padding:9px 16px;border-radius:8px;cursor:pointer;color:#f3e2b3;background:rgba(20,14,8,.92);border:1px solid #8a6e36;text-align:left}
  #tLang>div button.cur{border-color:#ffd76a;color:#fffbe6;background:rgba(120,80,20,.92)}`;
  document.head.appendChild(st);
  const list = () => I18N.avail.map(k => `<button data-l="${k}" class="${k === I18N.lang ? 'cur' : ''}">${I18N.NAMES[k]}</button>`).join('');
  const pick = e => { const b = e.target.closest('[data-l]'); if (b && b.dataset.l !== I18N.lang) I18N.set(b.dataset.l); };
  const t = $('title');
  if (t) { const box = document.createElement('div'); box.id = 'tLang'; box.innerHTML = `<button>🌐 ${I18N.NAMES[I18N.lang]} ▾</button><div>${list()}</div>`; t.appendChild(box);
    box.firstElementChild.onclick = () => box.classList.toggle('on'); box.lastElementChild.onclick = pick; }
  const _showSettingsLang = showSettings;
  showSettings = function () { _showSettingsLang(); const P = $('setP'), rows = P.querySelectorAll('.srow'); if (!rows.length) return;
    rows[0].insertAdjacentHTML('beforebegin', `<div class="srow"><label>🌐 Language</label><span id="langRow" style="grid-column:2/5;display:flex;gap:8px;flex-wrap:wrap">${list()}</span></div>`);
    for (const b of $('langRow').children) { b.className = 'gbtn' + (b.dataset.l === I18N.lang ? ' gold' : ''); } $('langRow').onclick = pick; };
})();
