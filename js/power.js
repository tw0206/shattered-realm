'use strict';
// ================= 省電模式：降低手機發熱與耗電 =================
// 設定裡可以切換三段（存在這台裝置上，下次開啟還在）：
//   未開啟：原本的畫質。電腦和手機都固定最多每秒 60 格（120Hz、144Hz 的螢幕不會白白多畫一倍）
//   省電　：關掉影子、解析度降一級
//   超省電：再關掉泛光與漂浮光點、解析度再降、每秒最多 30 格
const POWER = { mode: 0, names: [TR('未開啟'), TR('省電'), TR('超省電')], note: [TR('原本的畫質'), TR('關閉影子、降低解析度'), TR('再關閉泛光、每秒 30 格，最不發熱')], fps: 0, last: 0,
  apply() { const mob = typeof MOB !== 'undefined' && MOB.on, md = this.mode;
    this.fps = md === 2 ? 30 : 60; PERF.cap = this.fps || 60;
    PERF.base = Math.min(PERF_BASE, md === 2 ? 1 : md === 1 ? 1.2 : mob ? 1.5 : 2);
    renderer.setPixelRatio(Math.max(0.6, PERF.base * PERF_SCALE[PERF.lvl])); renderer.setSize(innerWidth, innerHeight);
    sun.castShadow = md === 0; BLOOM.on = md < 2; for (const m of MOTES) m.p.visible = md < 2; },
  set(md) { this.mode = md; LS.set('sj_power', md); this.apply(); } };
POWER.mode = clamp(+LS.get('sj_power') || 0, 0, 2); POWER.apply();
// 限制每秒格數：還沒到下一格該畫的時間就跳過這一次
const _loopPower = loop;
loop = function (now) { if (POWER.fps && now - POWER.last < 1000 / POWER.fps - 2) { requestAnimationFrame(loop); return; } POWER.last = now; _loopPower(now); };
// 設定視窗多一列
const _showSettingsPower = showSettings;
showSettings = function () { _showSettingsPower(); const fx = $('sFx'); if (!fx) return;
  fx.closest('.srow').insertAdjacentHTML('afterend', TR`<div class="srow"><label>🔋 省電模式</label><span id="pwNote" style="grid-column:2/4;color:#aab;font-size:13px"></span><button class="gbtn" id="pwTog"></button></div>`);
  const draw = () => { $('pwTog').textContent = POWER.names[POWER.mode]; $('pwNote').textContent = POWER.note[POWER.mode] + TR('（手機發燙、耗電快時開啟）'); };
  $('pwTog').onclick = () => { POWER.set((POWER.mode + 1) % 3); draw(); }; draw();
  // 傷害數字開關：電腦版在畫面上方有按鈕，手機版畫面放不下，所以設定裡也放一個
  $('pwTog').closest('.srow').insertAdjacentHTML('afterend', TR`<div class="srow"><label>💥 傷害數字</label><span style="grid-column:2/4;color:#aab;font-size:13px">關閉後不顯示跳出的傷害數字，畫面比較乾淨，也稍微省電</span><button class="gbtn" id="dmgTog"></button></div>`);
  const dd = () => { $('dmgTog').textContent = DMGNUM.on ? TR('已開啟') : TR('已關閉'); };
  $('dmgTog').onclick = () => { const bd = $('btnDmg'); if (bd && bd.onclick) bd.onclick(); else { DMGNUM.on = !DMGNUM.on; LS.set('sj_dmgnum', DMGNUM.on ? 1 : 0); if (!DMGNUM.on) { for (const f of FTS) f.el.remove(); FTS.length = 0; } } dd(); }; dd(); };
