'use strict';
// ================= 人生如戲：擇本視窗的過場（優化規劃第 25 項，《雪落槍鳴》）=================
// 原本第 5、10、15、20、25 波打完，選劇本卡的視窗直接跳出來。現在照戲台的節奏走：
//   1. 預告 1.5 秒：畫面中央浮出「第○幕・落幕」，燈光慢慢暗下（這段遊戲照常進行）
//   2. 大紅布幕從左右兩邊拉上（遊戲暫停）
//   3. 布幕拉好，三張劇本卡（和「意外」）才出現在布幕前
//   4. 選完：卡片收起、布幕往兩邊拉開、燈亮，下一波才開始
// 時間都在 DCUT。這支要在 drama.js 之後載入。
const DCUT = { warn: 1.5, close: 0.9, open: 0.9, light: 0.6, dim: 0.62 };
function dcutEls() {
  let el = $('drCut'); if (el) return el;
  el = document.createElement('div'); el.id = 'drCut';
  el.innerHTML = '<div class="dcdim"></div><div class="dccur l"></div><div class="dccur r"></div><div class="dcval"></div><div class="dctxt"><small></small><b></b></div>';
  document.body.appendChild(el); return el;
}
const dcWait = s => new Promise(r => setTimeout(r, s * 1000));
const _drPickDC = drPick;
drPick = async function (w, done) {
  if (window.__sim) return _drPickDC.apply(this, arguments);
  const el = dcutEls(), act = DRAMA.cardWaves.indexOf(w) + 1, NUM = ['', TR('一'), TR('二'), TR('三'), TR('四'), TR('五')];
  el.querySelector('.dctxt small').textContent = TR`第${NUM[act] || act}幕`; el.querySelector('.dctxt b').textContent = TR('落　幕');
  // 1. 預告＋燈暗
  el.className = 'on'; void el.offsetWidth; el.classList.add('warn'); sfx('wave');
  await dcWait(DCUT.warn);
  // 預告期間離開了這一局（回主選單、輸了）：收掉過場就好
  if (G.state !== 'play') { el.className = ''; return; }
  // 2. 布幕拉上（這時才暫停）
  const paused0 = G.paused; G.paused = true;
  el.classList.add('shut'); sfx('ui_pick');
  await dcWait(DCUT.close);
  el.classList.remove('warn');
  // 3. 布幕前出卡；選完（含意外）先不開始下一波，等布幕拉開
  G.paused = paused0;
  _drPickDC.call(this, w, async () => {
    const m = $('drM'); if (m) m.classList.remove('on');
    const p0 = G.paused; G.paused = true;
    // 4. 布幕拉開、燈亮
    el.classList.remove('shut'); el.classList.add('opening'); sfx('buff');
    await dcWait(DCUT.open);
    el.classList.add('lit');
    await dcWait(DCUT.light);
    el.className = ''; G.paused = p0;
    done();
  });
  const m = $('drM'); if (m) m.classList.add('dccut');
};
(function () {
  const css = document.createElement('style');
  css.textContent = `
  #drCut{position:fixed;inset:0;z-index:30;pointer-events:none;display:none;overflow:hidden}
  #drCut.on{display:block}
  #drCut .dcdim{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 45%,rgba(20,6,2,.55),rgba(0,0,0,.95));opacity:0;transition:opacity ${DCUT.warn}s ease-in}
  #drCut.warn .dcdim,#drCut.shut .dcdim,#drCut.opening .dcdim{opacity:${DCUT.dim}}
  #drCut.lit .dcdim{opacity:0;transition:opacity ${DCUT.light}s ease-out}
  #drCut .dccur{position:absolute;top:0;bottom:0;width:51%;background:repeating-linear-gradient(90deg,#5e0c0c 0 22px,#8a1616 22px 34px,#4a0808 34px 48px);box-shadow:inset 0 0 60px rgba(0,0,0,.8),0 0 30px rgba(0,0,0,.8);transition:transform ${DCUT.close}s cubic-bezier(.55,.05,.35,1)}
  #drCut .dccur::after{content:"";position:absolute;left:0;right:0;bottom:0;height:22px;background:repeating-linear-gradient(90deg,#e0b860 0 6px,#a07830 6px 10px);opacity:.75}
  #drCut .dccur.l{left:0;transform:translateX(-101%)}#drCut .dccur.r{right:0;transform:translateX(101%)}
  #drCut.shut .dccur{transform:translateX(0)}
  #drCut.opening .dccur{transition-duration:${DCUT.open}s}
  #drCut .dcval{position:absolute;left:0;right:0;top:0;height:9%;min-height:34px;background:repeating-linear-gradient(90deg,#7a1010 0 30px,#9a1c1c 30px 60px);border-bottom:4px solid #e0b860;box-shadow:0 6px 18px rgba(0,0,0,.7);border-radius:0 0 40% 40%/0 0 30% 30%;transform:translateY(-110%);transition:transform .5s ease-out}
  #drCut.warn .dcval,#drCut.shut .dcval{transform:translateY(0)}
  #drCut .dctxt{position:absolute;left:0;right:0;top:38%;text-align:center;opacity:0;transform:scale(.9);transition:opacity .4s,transform .6s}
  #drCut.warn .dctxt{opacity:1;transform:scale(1)}
  #drCut .dctxt small{display:block;color:#d8b070;letter-spacing:.6em;padding-left:.6em;font-size:18px;font-family:"DFKai-SB","標楷體","KaiTi",serif}
  #drCut .dctxt b{display:block;color:#f6d890;font-size:64px;font-weight:normal;letter-spacing:.3em;padding-left:.3em;font-family:"DFKai-SB","標楷體","KaiTi",serif;text-shadow:0 3px 0 #3a1a04,0 0 30px rgba(255,170,60,.45)}
  #drM.dccut{background:rgba(0,0,0,.18)}
  #drM.dccut #drP{animation:dcIn .45s ease-out}
  @keyframes dcIn{from{opacity:0;transform:translateY(24px) scale(.96)}to{opacity:1;transform:none}}
  body.mobile #drCut .dctxt b{font-size:40px}body.mobile #drCut .dctxt small{font-size:14px}`;
  document.head.appendChild(css);
})();
