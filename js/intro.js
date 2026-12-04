'use strict';
// ================= 片頭動畫 =================
// 第一次按「開始遊戲」時播放 assets/intro.mp4（可以跳過）；之後從開始畫面左上角的「觀看影片」重看。
// 先行版（SJ_HIDE_NEW）不放這支影片：片中有還沒上線的兩位新英雄。
const INTRO = { src: 'assets/intro.mp4', el: null,
  play(src) {   // src：要播別支影片時傳入（鑑賞室的微電影）；沒傳就是片頭
    if (this.el) return;
    const box = this.el = document.createElement('div'); box.id = 'intro';
    box.innerHTML = `<video playsinline webkit-playsinline preload="auto" src="${src || this.src}"></video><button>${TR('跳過')} ▶▶</button>`;
    document.body.appendChild(box);
    const v = box.firstElementChild, vol = BGM.vol, mute = () => { const a = BGM.cur && BGM.audio[BGM.cur]; if (a) { clearInterval(a._fade); a.volume = 0; } };
    BGM.vol = 0; mute(); const mt = setInterval(mute, 300);   // 影片有自己的配樂：播放期間把選單音樂關掉
    let closed = false;
    const close = () => { if (closed) return; closed = true; clearInterval(mt); removeEventListener('keydown', key, true); try { v.pause(); } catch (e) {}
      BGM.vol = vol; const a = BGM.cur && BGM.audio[BGM.cur]; if (a) BGM.fade(a, vol, 1.2);
      box.style.opacity = '0'; setTimeout(() => { box.remove(); if (this.el === box) this.el = null; }, 420); };
    const key = e => { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); close(); } };
    addEventListener('keydown', key, true);
    box.lastElementChild.onclick = close; v.onended = close; v.onerror = close;
    setTimeout(() => { box.style.opacity = '1'; }, 30);
    const p = v.play(); if (p && p.catch) p.catch(close);   // 檔案不在或瀏覽器不讓播：直接略過，不擋住玩家
  } };
(function () {
  if (window.SJ_HIDE_NEW) return;
  const st = document.createElement('style');
  st.textContent = `#intro{position:fixed;inset:0;z-index:300;background:#000;opacity:0;transition:opacity .4s;display:flex;align-items:center;justify-content:center}
  #intro video{width:100%;height:100%;object-fit:contain;background:#000}
  #intro button{position:absolute;right:max(18px,env(safe-area-inset-right));bottom:max(16px,env(safe-area-inset-bottom));font-family:inherit;font-size:16px;padding:9px 18px;border-radius:8px;cursor:pointer;color:#f3e2b3;background:rgba(20,14,8,.72);border:1px solid #8a6e36;opacity:.75}
  #intro button:hover{opacity:1;border-color:#ffd76a;color:#fffbe6}
  #tIntro{position:absolute;left:max(14px,env(safe-area-inset-left));top:max(14px,env(safe-area-inset-top));z-index:2;font-family:inherit;font-size:16px;padding:9px 16px;border-radius:8px;cursor:pointer;color:#f3e2b3;background:rgba(20,14,8,.92);border:1px solid #8a6e36}
  #tIntro:hover{border-color:#ffd76a;color:#fffbe6}`;
  document.head.appendChild(st);
  const t = $('title'), start = $('tStart'); if (!t || !start) return;
  const b = document.createElement('button'); b.id = 'tIntro'; b.textContent = '🎬 ' + TR('觀看影片'); t.appendChild(b);
  b.onclick = () => { try { initAudio(); } catch (e) {} INTRO.play(); };
  // 第一次按「開始遊戲」：照常進選單（同時解鎖音效、切全螢幕），片頭疊在最上面播，播完或跳過就看到選單
  const go = start.onclick;
  start.onclick = function () { const first = !LS.get('sj_intro', 0); go.apply(this, arguments); if (first) { LS.set('sj_intro', 1); INTRO.play(); } };
})();
