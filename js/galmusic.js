'use strict';
// ================= 鑑賞室的音樂播放器重做（優化規劃第 10 項，《雪落槍鳴》）=================
// 1. 播放列固定在音樂分頁最上面（曲目清單自己捲，播放列不會被捲走）
// 2. 播放列多了：⏮ 上一首、⏭ 下一首、播放模式（🔁 全部重複 → 🔂 單曲重複 → 🔀 隨機播放，點一下換一種，會記住）
//    上一首：這首已經播超過 3 秒就從頭播；隨機模式會回到剛剛聽過的那首
// 3. 點曲子、換角色、換首領……畫面停在原來捲到的位置，不會再跳回最上面（每個分頁各自記住捲到哪）
// 這支要在 gallery.js、achieve.js、records.js 之後載入。
const GMP = { modes: ['all', 'one', 'shuf'], icon: { all: '🔁', one: '🔂', shuf: '🔀' }, name: { all: TR('全部重複'), one: TR('單曲重複'), shuf: TR('隨機播放') }, hist: [] };
const gmMode = () => { const m = LS.get('sj_galmode', 'all'); return GMP.modes.includes(m) ? m : 'all'; };

// ---------- 換分頁、重畫時記住捲到哪 ----------
const GM_SCROLL = ['.gl', '.gr', '.gtracks', '.gfilms', '.achL', '.gbody'];
const _galDrawGM = galDraw;
galDraw = function () {
  const el = $('gal'), body = el && el.querySelector('.gbody'), was = body && (/g-(\w+)/.exec(body.className) || [])[1];
  GAL.scr = GAL.scr || {};
  if (was) { const s = GAL.scr[was] = {}; for (const q of GM_SCROLL) { const n = el.querySelector(q); if (n) s[q] = n.scrollTop; } }
  const r = _galDrawGM.apply(this, arguments);
  const s = el && GAL.scr[GAL.tab]; if (s) for (const q in s) { const n = el.querySelector(q); if (n) n.scrollTop = s[q]; }
  return r;
};

// ---------- 播完、上一首、下一首 ----------
function gmNext(auto) {
  const n = GAL_BGM.length, m = gmMode(), i = GAL.tr;
  if (auto && m === 'one' && GAL.au) { GAL.au.currentTime = 0; GAL.au.play().catch(() => {}); return; }
  let j;
  if (m === 'shuf') { do j = (Math.random() * n) | 0; while (n > 1 && j === i); }
  else j = ((i < 0 ? -1 : i) + 1) % n;
  if (i >= 0) GMP.hist.push(i); if (GMP.hist.length > 50) GMP.hist.shift();
  galPlay(j);
}
function gmPrev() {
  const a = GAL.au, n = GAL_BGM.length;
  if (a && a.currentTime > 3) { a.currentTime = 0; if (a.paused) a.play().catch(() => {}); galBar(); return; }
  const j = gmMode() === 'shuf' && GMP.hist.length ? GMP.hist.pop() : ((GAL.tr < 0 ? 0 : GAL.tr) - 1 + n) % n;
  galPlay(j);
}
const _galPlayGM = galPlay;
galPlay = function (i) {
  const r = _galPlayGM.apply(this, arguments);
  if (GAL.au) GAL.au.onended = () => gmNext(true);
  // 正在播的那首捲到看得見的地方（只在它跑出畫面時才捲）
  const t = document.querySelector(`#gal .gtr[data-tr="${GAL.tr}"]`); if (t && t.scrollIntoView) t.scrollIntoView({ block: 'nearest' });
  return r;
};

// ---------- 播放列 ----------
galBar = function () {
  const el = $('galBar'); if (!el) return; const a = GAL.au, t = GAL_BGM[GAL.tr], m = gmMode();
  const modeBtn = `<button class="gm" data-a="mode" title="${GMP.name[m]}">${GMP.icon[m]}<span>${GMP.name[m]}</span></button>`;
  if (!a || !t) { if (el.dataset.tr !== '' || el.dataset.m !== m) { el.dataset.tr = ''; el.dataset.m = m;
      el.innerHTML = `<button data-a="next" title="${TR('播放')}">▶</button><span class="c-d gmh">${TR('點一首曲子開始播放（播放時選單音樂會暫停）')}</span>${modeBtn}`; } return; }
  const d = a.duration || 0, k = d ? a.currentTime / d : 0, tm = `${fmtTime(a.currentTime)} / ${d ? fmtTime(d) : '--:--'}`;
  // 只更新進度，不重畫（重畫會吃掉點擊）
  if (el.dataset.tr === String(GAL.tr) && el.dataset.m === m && el.querySelector('.gpb')) { el.querySelector('.gpb i').style.width = (k * 100).toFixed(1) + '%'; el.querySelector('.gmt').textContent = tm; el.querySelector('[data-a="pp"]').textContent = a.paused ? '▶' : '❚❚'; return; }
  el.dataset.tr = GAL.tr; el.dataset.m = m;
  el.innerHTML = `<button data-a="prev" title="${TR('上一首')}">⏮</button><button data-a="pp">${a.paused ? '▶' : '❚❚'}</button><button data-a="next" title="${TR('下一首')}">⏭</button>
    <div class="gmi"><b>${t[1]}</b><small class="gms">${t[2]}</small></div><div class="gpb" data-a="seek"><i style="width:${(k * 100).toFixed(1)}%"></i></div><small class="gmt">${tm}</small>${modeBtn}<button data-a="stop" title="${TR('停止')}">■</button>`;
};
// 播放列的新按鈕（原本的播放／暫停、停止、拖進度還是 gallery.js 處理）
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('#galBar [data-a]'); if (!b) return; const a = b.dataset.a;
  if (a === 'prev') { gmPrev(); sfx('ui_click'); }
  else if (a === 'next') { gmNext(false); sfx('ui_click'); }
  else if (a === 'mode') { const m = GMP.modes[(GMP.modes.indexOf(gmMode()) + 1) % GMP.modes.length]; LS.set('sj_galmode', m); GMP.hist = []; galBar(); sfx('ui_click'); }
  else return;
  e.stopPropagation();
}, true);

(function () {
  const css = document.createElement('style');
  css.textContent = `
  #gal .g-bgm{overflow:hidden}
  #gal .gplay{position:sticky;top:0;z-index:2;flex:none;flex-wrap:wrap;gap:8px}
  #gal .gplay .gmi{display:flex;flex-direction:column;min-width:110px;max-width:220px}#gal .gplay .gmi b{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#gal .gplay .gms{min-width:0;text-align:left;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #gal .gplay .gpb{min-width:120px}
  #gal .gplay .gm{width:auto;padding:0 10px;display:flex;align-items:center;gap:5px;font-size:15px}#gal .gplay .gm span{font-size:12px;color:#e9d8a8}
  #gal .gplay .gmh{flex:1}
  body.mobile #gal .gplay{padding:6px 8px;gap:5px;min-height:0}body.mobile #gal .gplay button{width:32px;height:28px;font-size:14px}body.mobile #gal .gplay .gm{width:auto;padding:0 6px}body.mobile #gal .gplay .gm span{display:none}
  body.mobile #gal .gplay .gmi{min-width:70px;max-width:120px}body.mobile #gal .gplay .gms{display:none}body.mobile #gal .gplay .gmt{min-width:0;font-size:11px}`;
  document.head.appendChild(css);
})();
