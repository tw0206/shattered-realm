'use strict';
// ================= 背景音樂 =================
// 把音樂檔放進 bgm 資料夾，檔名照下表（副檔名 mp3 / m4a / ogg / wav 皆可）。沒有放的曲目會自動跳過或用替代曲。
const BGM = {
  slots: { menu: ['menu'], battle1: ['battle1'], battle2: ['battle2', 'battle1'], battle3: ['battle3', 'battle2', 'battle1'], boss: ['boss', 'battle3', 'battle2', 'battle1'],
    final: ['final', 'boss', 'battle3', 'battle2', 'battle1'], victory: ['victory'], defeat: ['defeat'],
    endless: ['battle3', 'battle2', 'battle1'], eboss: ['final', 'boss', 'battle3', 'battle2', 'battle1'] },   // 無限模式沒放專用曲時的替代曲
  // 無限模式的隨機曲庫：一首播完就隨機換下一首
  lists: { endless: ['endless1', 'endless2', 'endless3', 'endless4', 'endless5'], eboss: ['endlessboss1', 'endlessboss2', 'endlessboss3', 'endlessboss4', 'endlessboss5'] }, last: null,
  exts: ['mp3', 'm4a', 'ogg', 'wav'], audio: {}, state: {}, cur: null, want: null, unlocked: false,
  vol: (() => { try { const v = localStorage.getItem('sj_bgmvol'); return v === null ? 0.6 : +v; } catch (e) { return 0.6; } })(),
  // 載入方式（網頁版很重要）：不再一次下載全部曲目。一次只載一首，照「目前需要的曲目優先、其他依序排隊」；
  // 只要能開始播（canplay）就算準備好，剩下的邊播邊下載。
  order: ['menu', 'battle1', 'battle2', 'battle3', 'boss', 'final', 'victory', 'defeat'], queue: [], busy: 0, missT: {}, loadEl: {}, tries: {}, resume: {}, errs: {}, used: {},
  probe(name, i = 0) {   // 依序嘗試各種副檔名
    if (i >= this.exts.length) {   // 每種副檔名都失敗：可能只是一時讀不到（網路或手機忙），先重試 2 次，還是不行才當作沒有這首
      const n = this.tries[name] = (this.tries[name] || 0) + 1; delete this.loadEl[name];
      if (n <= 2 && !/^hero_/.test(name)) { setTimeout(() => this.probe(name, 0), 2500 * n); return; }   // 英雄主題曲本來就可能沒有，不重試
      this.state[name] = 'missing'; this.missT[name] = performance.now(); this.tries[name] = 0; this.busy--; this.pump(); return; }
    const a = new Audio(); a.preload = 'auto'; a.loop = name !== 'victory' && name !== 'defeat' && !/^endless/.test(name) && !/^hero_/.test(name); a.volume = 0;
    if (/^hero_/.test(name)) a.addEventListener('ended', () => { this.themeDone = true; if (this.cur === name) { this.cur = null; this.tick(); } });   // 英雄主題曲只播一次，播完接回原本的戰鬥曲
    if (/^endless/.test(name)) a.addEventListener('ended', () => { if (this.cur === name) { this.last = name; this.cur = null; this.apply(); } });
    let done = false; this.loadEl[name] = { a, t: performance.now(), i, fail: () => { if (!done) { done = true; a.removeAttribute('src'); a.load(); this.probe(name, i + 1); } } };
    const ok = () => { if (done) return; done = true; delete this.loadEl[name]; this.tries[name] = 0; this.state[name] = 'ok'; this.audio[name] = a; this.used[name] = performance.now(); this.busy--;
      // 上次播到一半出錯：重新載好之後從原本的位置接著播（不要每次都從頭）
      const rp = this.resume[name]; if (rp) { delete this.resume[name]; try { a.currentTime = rp; a._keepPos = true; } catch (e) {} }
      this.apply(); setTimeout(() => this.pump(), 1500);   // 稍等一下再載下一首，讓這首先多緩衝一點
      // 載好之後才壞掉（手機同時開太多播放器、播到一半讀檔失敗）：放掉這個播放器，記住播到哪，重新載一次
      a.addEventListener('error', () => { if (this.audio[name] !== a) return; const now = performance.now();
        if (this.cur === name && a.currentTime > 1) this.resume[name] = a.currentTime;
        delete this.audio[name]; a.removeAttribute('src'); a.load(); if (this.cur === name) this.cur = null;
        // 2 分鐘內壞了 3 次：這首先當作沒有（60 秒後再試），改播同一格的備用曲，不會一直重播開頭
        const e = this.errs[name] = (this.errs[name] || []).filter(t => now - t < 120000).concat(now);
        if (e.length >= 3) { this.errs[name] = []; delete this.resume[name]; this.state[name] = 'missing'; this.missT[name] = now + 40000; this.apply(); }
        else { this.state[name] = 'wait'; this.need([name]); } }); };
    a.addEventListener('canplay', ok, { once: true }); a.addEventListener('canplaythrough', ok, { once: true });
    a.addEventListener('progress', () => { const L = this.loadEl[name]; if (L && L.a === a) L.t = performance.now(); });   // 還在下載（網路慢也一樣）：不算卡住
    a.addEventListener('error', () => this.loadEl[name] && this.loadEl[name].a === a && this.loadEl[name].fail(), { once: true });
    a.src = `bgm/${name}.${this.exts[i]}`; a.load();
  },
  load(name) { if (this.state[name] === 'loading' || this.state[name] === 'ok') return; this.state[name] = 'loading'; this.busy++; this.probe(name); },
  // 排隊載入：背景同時只下載 1 首；目前要播的曲目可以插隊（最多 2 首同時）
  pump() { while (this.busy < 1 && this.queue.length) { const n = this.queue.shift(); if (this.state[n] === 'wait') this.load(n); } },
  need(names) { for (const n of names) { if (this.state[n] === 'ok' || this.state[n] === 'loading') return;   // 已經有可以播或正在載的就好
      if (this.state[n] === 'missing' && performance.now() - (this.missT[n] || 0) < 20000) continue;   // 剛確認沒有的，20 秒內不重試
      this.queue = this.queue.filter(q => q !== n); if (this.state[n] === 'missing') this.state[n] = 'wait'; if (this.busy < 2) this.load(n); else this.queue.unshift(n); return; } },
  init() { for (const n of this.order.concat(this.lists.endless, this.lists.eboss)) this.state[n] = 'wait'; this.queue = this.order.slice(1); this.load('menu'); },
  resolve(slot) {
    const l = this.lists[slot] && this.lists[slot].filter(n => this.state[n] === 'ok');
    if (l && l.length) { if (l.includes(this.cur)) return this.cur; const c = l.length > 1 ? l.filter(n => n !== this.last) : l; return c[(Math.random() * c.length) | 0]; }
    for (const n of this.slots[slot] || []) if (this.state[n] === 'ok') return n; return null; },
  set(slot) { this.want = slot; this.need((this.lists[slot] || []).concat(this.slots[slot] || []));
    // 隨機曲庫（無限模式）：其他幾首排到背景慢慢載，播完一首才有得換
    for (const n of this.lists[slot] || []) if (this.state[n] === 'wait' && !this.queue.includes(n)) this.queue.push(n);
    this.apply(); },
  apply() {
    if (!this.unlocked || !this.want) return;
    const n = this.resolve(this.want); if (n === this.cur) return;
    const old = this.cur && this.audio[this.cur]; this.cur = n;
    if (old) { old._out = true; this.fade(old, 0, 1.2, () => { old.pause(); old._out = false; }); setTimeout(() => { if (old._out) { clearInterval(old._fade); old.pause(); old._out = false; } }, 2500); }
    if (n) { const a = this.audio[n]; a._out = false; if ((!a.loop || a.paused) && !a._keepPos) a.currentTime = 0; a._keepPos = false; a.volume = 0; a.play().catch(() => {}); this.fade(a, this.vol, 1.5); }
  },
  fade(a, to, sec, done) { clearInterval(a._fade); const from = a.volume, t0 = performance.now();
    a._fade = setInterval(() => { const k = Math.min(1, (performance.now() - t0) / (sec * 1000)); a.volume = clamp(from + (to - from) * k, 0, 1); if (k >= 1) { clearInterval(a._fade); if (done) done(); } }, 50); },
  setVol(v) { this.vol = v; try { localStorage.setItem('sj_bgmvol', v); } catch (e) {} const a = this.cur && this.audio[this.cur]; if (a) { clearInterval(a._fade); a.volume = v; } },
  count() { return Object.values(this.state).filter(s => s === 'ok').length; },
  // 依遊戲狀態決定該播哪一首
  tick() {
    let s = 'menu';
    if (G.state === 'play') { const boss = units.some(u => u.boss && u.alive && (G.endless || u.w >= 10 || !/^hero_/.test(this.cur || '')));   // 英雄主題曲正在播的時候，第 5 波的首領不換首領曲；沒有主題曲就跟原本一樣
      // 英雄主題曲：bgm/hero_<英雄代號>.mp3。每一局開場播一次；還沒載好或沒有檔案時先播一般戰鬥曲
      if (this.themeHero !== G.player) { this.themeHero = G.player; this.themeDone = !G.player || G.endless || G.wave >= 10; }
      if (!this.themeDone && (G.endless || G.wave >= 10)) this.themeDone = true;
      const hn = G.player ? 'hero_' + G.player.key : null; if (hn && !this.themeDone && !this.slots[hn]) { this.slots[hn] = [hn, 'battle1']; if (!this.state[hn]) this.state[hn] = 'wait'; }
      s = hn && !this.themeDone && this.state[hn] !== 'missing' ? hn : G.endless ? (boss ? 'eboss' : 'endless') : G.wave === 30 ? 'final' : boss ? 'boss' : G.wave > 20 ? 'battle3' : G.wave > 10 ? 'battle2' : 'battle1'; }
    else if (G.state === 'over') s = G.won ? 'victory' : 'defeat';
    if (s !== this.want) this.set(s);
    // 保險：除了目前這首和正在淡出的舊曲，其他不該有聲音
    for (const n in this.audio) { const a = this.audio[n]; if (n !== this.cur && !a.paused && !a._out) a.pause(); }
    // 手機同時能開的播放器有限：目前這格用不到、又 3 分鐘沒播的曲目放掉，要用時再載（主選單曲留著，回選單馬上有聲音）
    { const now = performance.now(), keep = new Set((this.lists[this.want] || []).concat(this.slots[this.want] || []));
      if (this.cur) this.used[this.cur] = now;
      for (const n in this.audio) { const a = this.audio[n]; if (n === this.cur || n === 'menu' || keep.has(n) || a._out || now - (this.used[n] || 0) < 180000) continue;
        a.pause(); a.removeAttribute('src'); a.load(); delete this.audio[n]; this.state[n] = 'wait'; } }
    // 保險：某一首 15 秒都沒有任何下載進度、也沒報錯（卡住）＝當作這次失敗，換下一個副檔名或稍後重試；不然後面排隊的曲子全部都不會再載
    const now = performance.now(); for (const n in this.loadEl) { const L = this.loadEl[n]; if (now - L.t > 15000) L.fail(); }
    // 保險：該播的這首停住了（播放被打斷、手機切到背景又回來），重新播
    const c = this.cur && this.audio[this.cur]; if (c && this.unlocked && this.vol > 0 && c.paused && !c._out && (c.loop || !c.ended) && !document.hidden) { c.play().catch(() => {}); if (c.volume < this.vol * 0.5) this.fade(c, this.vol, 1.5); }
  },
};
BGM.init();
// 瀏覽器規定要先有一次點擊或按鍵才能出聲；每次操作都再確認一次有在播
function bgmUnlock() { BGM.unlocked = true; const a = BGM.cur && BGM.audio[BGM.cur]; if (a && a.paused && BGM.vol > 0 && (a.loop || !a.ended)) { BGM.cur = null; } BGM.apply(); bgmHint(); }
for (const ev of ['pointerdown', 'mousedown', 'keydown', 'touchend', 'click']) addEventListener(ev, bgmUnlock, true);
function bgmHint() { const el = document.getElementById('bgmHint'); if (!el) return; const n = BGM.count(), a = BGM.cur && BGM.audio[BGM.cur];
  el.textContent = !n ? TR('🎵 bgm 資料夾裡還沒有偵測到音樂檔') : BGM.vol <= 0 ? TR('🔇 音樂已靜音（進遊戲後按右上角「音樂」可開啟）') : a && !a.paused ? TR`🎵 正在播放：${BGM.cur}（共偵測到 ${n} 首）` : TR`🎵 已偵測到 ${n} 首音樂，點一下畫面任意處開始播放`; }
setInterval(() => { BGM.tick(); if (BGM.want) BGM.need((BGM.lists[BGM.want] || []).concat(BGM.slots[BGM.want] || [])); BGM.pump(); bgmHint(); }, 1000);
