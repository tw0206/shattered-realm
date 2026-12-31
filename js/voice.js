'use strict';
// ================= 英雄語音 =================
// 檔案放在 voice 資料夾：<英雄代號>_<q|w|e|r|pick|die>.mp3，可加 _2、_3 當作隨機的替換版本。沒有的檔案自動跳過。
const VOICE = {
  keys: ['q', 'w', 'e', 'r', 'pick', 'die'], clips: {}, last: {}, playing: {}, lastAny: 0,
  vol: (() => { try { const v = localStorage.getItem('sj_voicevol'); return v === null ? 1 : +v; } catch (e) { return 1; } })(),
  // 網頁版：不再一開始就下載全部語音（會跟背景音樂搶頻寬），改成用到哪位英雄才載那位的六句
  loaded: {}, pend: {},
  // 載入方式：音檔一建立就先登記（不等「可以播完」的通知），並且排隊一個一個載。
  // 手機／APK 同時載太多音檔時，有些檔案永遠收不到載好的通知，以前那幾句就會變成沒聲音（例如某位英雄的 Q）。
  queue: [], busy: false,
  probe(base, file) { const a = new Audio(); a.preload = 'auto'; (this.clips[base] = this.clips[base] || []).push(a);
    // 載入失敗：可能只是一時讀不到（手機忙、跟音樂搶頻寬），隔幾秒重新排隊再試，試 3 次都失敗才當作沒有這句
    a.addEventListener('error', () => { if (!a.getAttribute('src')) return; a._try = (a._try || 0) + 1;
      if (a._try <= 3) { const src = a.getAttribute('src'); a.removeAttribute('src'); setTimeout(() => { this.queue.push([a, src, base]); this.pump(); }, 1500 * a._try); return; }
      const l = this.clips[base]; if (l) { const i = l.indexOf(a); if (i >= 0) l.splice(i, 1); if (!l.length) delete this.clips[base]; } });
    this.queue.push([a, 'voice/' + file + '.mp3', base]); this.pump(); },
  pump() { if (this.busy || !this.queue.length) return; this.busy = true; const [a, src, base] = this.queue.shift(); let done = false;
    const next = () => { if (done) return; done = true; this.busy = false; const p = this.pend[base]; if (p) { delete this.pend[base]; if (this.clips[base] && performance.now() - (this.pendT || 0) < 2500) this.play.apply(this, p); } this.pump(); };
    for (const ev of ['canplaythrough', 'loadeddata', 'error']) a.addEventListener(ev, next, { once: true }); setTimeout(next, 2500);
    a._src = src;
    a.src = src; a.load(); },
  ensure(hero) { if (this.loaded[hero]) return; this.loaded[hero] = true; for (const k of this.keys) this.probe(hero + '_' + k, hero + '_' + k); },
  init() {},
  count() { return Object.keys(this.clips).length; },
  // gap：同一位英雄兩句之間至少隔幾秒；force：無視間隔（大招、陣亡、選角）
  play(hero, k, gap, force) {
    const list = this.clips[hero + '_' + k]; if (!list) { const first = !this.loaded[hero]; this.ensure(hero); if (first && this.clips[hero + '_' + k]) return this.play(hero, k, gap, force); return false; } if (this.vol <= 0) return false;
    const now = performance.now(); if (!force && (now - (this.last[hero] || 0) < gap * 1000 || now - this.lastAny < 300)) return false;
    // 同一位英雄上一句還沒念完：新的一句直接蓋掉舊的（先停掉舊的，不會兩句疊在一起）
    const prev = this.playing[hero];
    if (prev && !prev.paused && !prev.ended) prev.pause();
    this.last[hero] = now; this.lastAny = now;
    const ok = list.filter(c => c.getAttribute('src') && !c.error), a = ok.length ? ok[(Math.random() * ok.length) | 0] : list[(Math.random() * list.length) | 0];   // 有別的版本載好了就先播那個
    if (!a.getAttribute('src')) { const base = hero + '_' + k, i = this.queue.findIndex(q => q[0] === a); if (i > 0) this.queue.unshift(this.queue.splice(i, 1)[0]); this.pend[base] = [hero, k, gap, true]; this.pendT = now; return false; }   // 還在排隊沒開始載：插隊先載，載好馬上播
    this.playing[hero] = a; a.currentTime = 0; a.volume = Math.min(1, this.vol);
    a.play().catch(e => { if (e && e.name !== 'NotAllowedError' && e.name !== 'AbortError' && a._src) { a.src = a._src; a.load(); } });   // 播不出來（檔案狀態壞掉）：重新載一次，下次喊就會正常
    const b = BGM.cur && BGM.audio[BGM.cur]; if (b && !b.paused) { clearInterval(b._fade); b.volume = BGM.vol * 0.55; clearTimeout(this._duck); this._duck = setTimeout(() => { if (BGM.cur && BGM.audio[BGM.cur] === b && !b.paused) BGM.fade(b, BGM.vol, 0.6); }, 1300); }
    return true;
  },
  setVol(v) { this.vol = v; try { localStorage.setItem('sj_voicevol', v); } catch (e) {} },
};
VOICE.init();
// 開局（或技能展示）時，先把上場英雄的語音載好
const _startGameV = startGame; startGame = function () { const r = _startGameV.apply(this, arguments); G.coreVoiceT = undefined; if (!VOICE.loaded.sys) { VOICE.loaded.sys = true; VOICE.probe('sys_core', 'sys_core'); } for (const h of G.heroes) VOICE.ensure(h.key); return r; };
const _demoSetupV = demoSetup; demoSetup = function () { VOICE.ensure(DEMO.key); return _demoSetupV.apply(this, arguments); };
// 出招語音：自己的英雄每招都喊；隊友只有在畫面內才喊，而且一般技能隔久一點
const _doCastV = doCast;
doCast = function (h, slot, sk, L, x, z) { _doCastV(h, slot, sk, L, x, z);
  // 柳風按下技能只是開始詠唱（還沒放出去）：這時不念，唸完真的放出去時才念，不然會連念兩次
  if (slot > 3 || h.lfCh) return; const k = 'qwer'[slot];
  if (h.isPlayer) VOICE.play(h.key, k, 0, true); else if (G.state !== 'play' || sndIn(h.x, h.z, 0)) VOICE.play(h.key, k, sk.ult ? 2 : 7, false); };
const _killV = kill;
kill = function (u, src) { const was = u.alive; _killV(u, src); if (was && u.kind === 'hero' && G.state === 'play' && (u.isPlayer || sndIn(u.x, u.z, 0))) VOICE.play(u.key, 'die', 0, true); };
// ---- 首領台詞：登場一句、被打倒一句。語音檔 voice/boss_<代號>_in.mp3、_out.mp3（沒有檔案時只顯示字幕）----
const BOSS_LINES = {
  b5: { in: TR('擋路者……碾碎。'), out: TR('終於……安靜了……') },
  b10: { in: TR('你們的靈魂，正好拿來織我的網。'), out: TR('線……斷了……') },
  b15: { in: TR('獵物們，跑快一點，才有意思。'), out: TR('哈……這次換我……當獵物……') },
  b20: { in: TR('此地，將只剩灰燼！'), out: TR('火……還沒……熄……') },
  b25: { in: TR('連星辰，都在我腳下粉碎！'), out: TR('星光……好刺眼……') },
  b30: { in: TR('我即是終焉。世界樹，該凋零了。'), out: TR('不可能……區區凡人……竟能守住……') },
  e0: { in: TR('我又回來了。這一次，沒有盡頭。'), out: TR('下一次……我會更強……') },
  e1: { in: TR('把光交出來，讓永夜降臨。'), out: TR('天……亮了……') },
  e2: { in: TR('每一個世界，我都踏碎過。'), out: TR('這個世界……還不肯碎……') },
  e3: { in: TR('終焉不會結束，只會一再迴響。'), out: TR('迴響……還在……') },
};
const bossId = w => w <= 30 ? 'b' + w : 'e' + ((w / 5 | 0) % 4);
function bossVoiceLoad(w) { const id = 'boss_' + bossId(w); if (!BOSS_LINES[bossId(w)] || VOICE.loaded[id]) return; VOICE.loaded[id] = true; for (const k of ['in', 'out']) VOICE.probe(id + '_' + k, id + '_' + k); }
function bossLine(w, k, name) {
  const L = BOSS_LINES[bossId(w)]; if (!L) return; bossVoiceLoad(w);
  let el = document.getElementById('bossLine'); if (!el) { el = document.createElement('div'); el.id = 'bossLine'; document.body.appendChild(el); }
  el.innerHTML = `<b>${name}</b>「${L[k]}」`; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  setTimeout(() => VOICE.play('boss_' + bossId(w), k, 0, true), k === 'in' ? 700 : 150);   // 登場那句稍微晚一點，不要跟警報聲撞在一起
}
// 首領波的前一波就先把語音載好
const _startWaveBV = startWave; startWave = function (w) { if ((w + 1) % 5 === 0) bossVoiceLoad(w + 1); if (w % 5 === 0) bossVoiceLoad(w); return _startWaveBV.apply(this, arguments); };
// ---- 系統語音「萬界之心遭受攻擊」（voice/sys_core.mp3）：主塔開始挨打時播一次，之後至少隔 12 秒才會再播 ----
function coreVoice() { if (!VOICE.loaded.sys) { VOICE.loaded.sys = true; VOICE.probe('sys_core', 'sys_core'); } if (G.t - (G.coreVoiceT === undefined ? -99 : G.coreVoiceT) < 12) return; G.coreVoiceT = G.t; setTimeout(() => VOICE.play('sys', 'core', 0, true), 350); }
// 選角時的語音：由選單在「選為玩家角色」時直接呼叫 VOICE.play(key, 'pick')
(function () { const b = document.getElementById('btnVoice'); if (!b) return;
  const label = () => { b.textContent = VOICE.vol <= 0 ? TR('🔇 語音') : TR('🗣 語音 ') + Math.round(VOICE.vol * 100) + '%'; };
  b.onclick = () => { VOICE.setVol(VOICE.vol > 0.8 ? 0 : VOICE.vol > 0.55 ? 1 : VOICE.vol > 0.2 ? 0.7 : 0.4); label(); if (!VOICE.count()) msg(TR('voice 資料夾裡還沒有語音檔'), 'sm'); };
  b.addEventListener('mousedown', e => e.preventDefault()); label(); })();
