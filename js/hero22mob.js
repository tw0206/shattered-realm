'use strict';
// ================= 手機版：巴雷特的彈匣鈕（電腦版是技能列第 8 格＋F 鍵；手機版沒有技能列，另外放一顆）=================
// 位置在蓋塔鈕上方（原本回城鈕的位置；玩巴雷特時回城鈕往上一格，跟蘇硯一樣）。
// 按鈕上直接顯示子彈數「5/6」（數字疊在換彈匣圖示上，圖示半透明）（最多 16 發，畫成一排子彈會擠不下，所以只寫數字）；換彈匣時由下往上填滿、寫「換彈」；子彈打完時外框閃紅。點一下＝按 F（提早換彈匣）。
// 這支要在 mobile.js、recall.js 之後載入。
if (typeof MOB !== 'undefined' && MOB.on && document.getElementById('mb')) {
  const st = document.createElement('style');
  st.textContent = `#mReload .am{position:absolute;left:0;right:0;top:50%;transform:translateY(-50%);text-align:center;font-size:calc(var(--u)*4.2);white-space:nowrap;letter-spacing:-.04em;font-weight:bold;color:#ffe9a8;text-shadow:0 0 3px #000,0 0 3px #000;pointer-events:none}
  #mReload .ic{font-size:calc(var(--u)*7);opacity:.55}
  #mReload .rl{position:absolute;left:0;right:0;bottom:0;background:rgba(127,208,255,.45);pointer-events:none}
  #mReload.empty{animation:mRlBlink .6s infinite alternate}
  @keyframes mRlBlink{from{border-color:#ff5040;box-shadow:0 0 6px #f43}to{border-color:rgba(227,185,97,.75);box-shadow:0 0 14px #f43}}`;
  document.head.appendChild(st);
  const el = document.createElement('div'); el.className = 'mbtn msm'; el.id = 'mReload'; el.style.cssText = 'right:calc(var(--u)*51);bottom:calc(var(--u)*36);display:none';
  document.getElementById('mb').appendChild(el);
  el.addEventListener('touchstart', e => { e.preventDefault(); const h = G.player; if (!isBarrett(h)) return; MOB.lastEnd = performance.now();
    if (G.paused) { const tip = $('tip'); tip.innerHTML = TR`<h4>換彈匣</h4>彈匣還沒打完也可以先換。要停著不動才會開始換（${btRlT(h).toFixed(1)} 秒），換到一半移動就中斷。<br>目前子彈：${h.btAmmo}/${btMagSize(h)}`;
      tip._src = null; tip.style.display = 'block'; tip.style.left = Math.max(6, (innerWidth - tip.offsetWidth) / 2) + 'px'; tip.style.top = '40px'; return; }
    btReload(h); }, { passive: false });
  const _ru = renderUI;
  renderUI = function () { const r = _ru.apply(this, arguments), h = G.player, show = G.state === 'play' && isBarrett(h);
    if (el.style.display !== (show ? '' : 'none')) el.style.display = show ? '' : 'none';
    if (show) { const max = btMagSize(h), n = h.btAmmo === undefined ? max : h.btAmmo, rl = h.btRl > 0, p = rl ? Math.min(1, h.btRl / btRlT(h)) : 0;
      let s = `<span class="ic">${typeof UI_ICON === 'function' ? UI_ICON('reload', '🔄') : '🔄'}</span><span class="am">${rl ? TR('換彈') : n + '/' + max}</span>`; if (rl) s += `<span class="rl" style="height:${Math.round(p * 100)}%"></span>`;
      if (el._html !== s) { el.innerHTML = s; el._html = s; }
      el.classList.toggle('off', !h.alive); el.classList.toggle('act', !!h.btWant && !rl); el.classList.toggle('empty', h.alive && n <= 0 && !rl); }
    return r; };
}
