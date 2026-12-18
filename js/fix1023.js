'use strict';
// ================= 2026-10-23 優化規劃・第一批（放進《同台異夢》）=================
// 清單在 守塔/優化規劃_2026-10-23.md。這支最後載入，用「包裝既有全域函式」的方式改，原本的檔案盡量不動。

// ---------- 1. 霍征的狀態格：技能列多一格（電腦版在 G 右邊、手機版在蓋塔鈕上方），倒下時像冷卻一樣倒數 ----------
const SYF = { face: null };
// 霍征的頭像：選角畫面畫英雄頭像時順便拍一張（用同一套燈光）
{ const _mp = makePortraits;
  makePortraits = function () { const r = _mp.apply(this, arguments); syfShoot(); return r; }; }
// 拍霍征的頭像。開場沒拍成功（例如那時候模型還沒準備好）的話，遊戲中用到時會再補拍，最多試 3 次
function syfShoot() { SYF.tries = (SYF.tries || 0) + 1; const pr = renderer.getPixelRatio();
    try { const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
      sc.add(new THREE.HemisphereLight(0xffffff, 0x554466, 0.75)); const key = new THREE.DirectionalLight(0xfff0d8, 1.3); key.position.set(2.5, 4, 4); sc.add(key);
      const rim = new THREE.DirectionalLight(0x88b8ff, 0.9); rim.position.set(-3, 3, -4); sc.add(rim); sc.background = new THREE.Color(0x4a5868).multiplyScalar(0.45);
      const c = syGuardModel(); c.root.rotation.y = 0.3; c.root.traverse(o => { o.castShadow = false; }); if (c.mixer) c.mixer.update(0.5); sc.add(c.root);
      // 霍征的頭盔很高：比英雄頭像退後一點、往下看，整顆頭與臉才放得進格子
      cam.position.set(0, 1.75, 4.0); cam.lookAt(0, 1.6, 0); renderer.setPixelRatio(1); renderer.setSize(160, 160, false); renderer.render(sc, cam);
      const u = renderer.domElement.toDataURL('image/jpeg', 0.9); if (u.length > 1000) SYF.face = u; sc.remove(c.root); if (c.free) c.free(); disposeObj(c.root); } catch (e) { console.warn(TR('霍征頭像'), e); }
    // 不管成功與否，畫布都要還原成原本的大小
    renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight); }
// 還沒有頭像時先補拍；真的拍不出來就顯示盾牌（不要用召喚物共用的狐狸圖）
const syfIcon = () => { if (!SYF.face && (SYF.tries || 0) < 3 && typeof ASSETS_READY !== 'undefined' && ASSETS_READY) syfShoot();
  return SYF.face ? `<g-i class="gi" style="background-image:url(${SYF.face})" data-e="🛡️"></g-i>` : '🛡️'; };
function syfTip(h) { const g = h.syG;
  if (g && g.alive) return TR`<h4>護衛・霍征</h4>生命 ${Math.ceil(g.hp)} / ${Math.round(g.maxHp)}<br><span class="c-d">霍征替蘇硯出手。倒下後 ${Math.round(syRespawnMax(h))} 秒會回來。點這格可以選取霍征。</span>`;
  if (syWaiting(h)) return TR`<h4>護衛・霍征</h4><b style="color:#ffb060">倒下了：還要 ${Math.ceil(h.syGT - G.t)} 秒回來</b>`;
  return TR('<h4>護衛・霍征</h4>');
}
function syfDef(h) { const g = h.syG, w = syWaiting(h);
  return { key: '', icon: syfIcon(), cd: w ? h.syGT - G.t : 0, cdMax: syRespawnMax(h), off: !w && !(g && g.alive), tip: syfTip(h),
    fn: () => { const g2 = h.syG; if (g2 && g2.alive) { G.sel = g2; CAM.x = g2.x; CAM.z = g2.z + 3; } else if (syWaiting(h)) err(TR`霍征還要 ${Math.ceil(h.syGT - G.t)} 秒回來`); } }; }
// 點選霍征時，下方資訊欄的頭像用霍征自己的（原本所有召喚物共用一張狐狸圖）
{ const _uiSY = unitInfoHtml;
  unitInfoHtml = function (u) { const s = _uiSY.apply(this, arguments); if (!u || !u.syGuard || !SYF.face) return s;
    return s.replace(/^<div class="port"[^>]*>[\s\S]*?<\/div>/, `<div class="port img" style="background-image:url(${SYF.face});background-color:#3a8ab0"></div>`); }; }
{ const _cd = cmdDefs;
  cmdDefs = function () { const a = _cd.apply(this, arguments), h = G.player;
    if (h && h.key === 'suyan' && G.mode !== 'build' && !(G.sel && G.sel.kind === 'tower' && G.sel.alive) && !a[7]) a[7] = syfDef(h);
    return a; }; }
{ const st = document.createElement('style'); st.textContent = '#mSyG .ic g-i.gi{width:calc(var(--u)*10.6);height:calc(var(--u)*10.6)}'; document.head.appendChild(st); }
// 手機版：蓋塔鈕正上方多一顆小圓鈕（只有玩蘇硯時出現）
if (typeof MOB !== 'undefined' && MOB.on && document.getElementById('mb')) {
  const el = document.createElement('div'); el.className = 'mbtn msm'; el.id = 'mSyG'; el.style.cssText = 'right:calc(var(--u)*51);bottom:calc(var(--u)*36);display:none';
  document.getElementById('mb').appendChild(el);
  el.addEventListener('touchstart', e => { e.preventDefault(); const h = G.player; if (!h || h.key !== 'suyan') return; const c = syfDef(h), tip = $('tip');
    tip.innerHTML = c.tip; tip._src = null; tip.style.display = 'block'; tip.style.left = Math.max(6, (innerWidth - tip.offsetWidth) / 2) + 'px'; tip.style.top = '40px'; MOB.tipHold = false; MOB.lastEnd = performance.now();
    if (h.syG && h.syG.alive) c.fn(); }, { passive: false });
  const _ru = renderUI;
  renderUI = function () { const r = _ru.apply(this, arguments), h = G.player, show = G.state === 'play' && !!h && h.key === 'suyan';
    if (el.style.display !== (show ? '' : 'none')) el.style.display = show ? '' : 'none';
    if (show) { const c = syfDef(h); let s = `<span class="ic">${c.icon}</span>`; if (c.cd > 0) s += `<span class="cd" style="height:${clamp(c.cd / c.cdMax * 100, 0, 100)}%"></span><span class="cdt">${Math.ceil(c.cd)}</span>`;
      if (el._html !== s) { el.innerHTML = s; el._html = s; } el.classList.toggle('off', !!c.off); }
    return r; };
}

// ---------- 2. 手機版「蓋塔」鈕：換成新圖示（電腦版的指令列早就換了，這顆是手機版另外寫死的）----------
if (typeof MOB !== 'undefined' && MOB.on) { const _ru = renderUI;
  renderUI = function () { const r = _ru.apply(this, arguments), ic = document.querySelector('#mBuild .ic');
    if (ic && !ic._done && typeof UI_ICON === 'function') { const s = UI_ICON('build', '🏗️'); if (s.indexOf('<g-i') === 0) { ic.innerHTML = s; ic._done = true; } }
    return r; }; }

// ---------- 8. 暫停時點技能鍵：只顯示說明，不施放（電腦版；手機版寫在 mobile.js 的技能鍵）----------
{ const _ps = pressSkill;
  pressSkill = function (slot) { if (G.paused && G.state === 'play') { const h = G.player, tip = $('tip'), el = $('cmd') && $('cmd').children[slot];
      if (h && el) { const r = el.getBoundingClientRect(); tip.innerHTML = skillTip(h, slot); tip._src = null; tip.style.display = 'block';
        tip.style.left = Math.max(6, Math.min(r.left, innerWidth - 345)) + 'px'; tip.style.top = Math.max(50, r.top - tip.offsetHeight - 10) + 'px'; }
      return; }
    return _ps.apply(this, arguments); }; }

// ---------- 12. 蘭斯打不死、敵人也打不到：拿掉血條，換成一個金色線軸小標記（還是看得出他在哪）----------
{ const st = document.createElement('style');
  st.textContent = '.hb.npmk{height:18px;background:none;border:none;margin-top:-8px}.hb.npmk i{display:none}.hb.npmk svg{display:block;width:18px;height:18px;filter:drop-shadow(0 0 2px #000) drop-shadow(0 0 3px rgba(255,200,80,.6))}';
  document.head.appendChild(st);
  const SPOOL = '<svg viewBox="0 0 20 20"><rect x="3" y="2" width="14" height="3" rx="1.2" fill="#f2c94c" stroke="#5a3a08" stroke-width=".8"/><rect x="3" y="15" width="14" height="3" rx="1.2" fill="#f2c94c" stroke="#5a3a08" stroke-width=".8"/>'
    + '<rect x="5.5" y="5" width="9" height="10" fill="#b8862a"/><path d="M5.5 6.5h9M5.5 8.5h9M5.5 10.5h9M5.5 12.5h9" stroke="#ffe7a0" stroke-width=".9"/><path d="M14.5 9 Q18 11 16.5 15.5" fill="none" stroke="#ffe7a0" stroke-width=".9"/></svg>';
  const _sp = npSpawn;
  npSpawn = function (h) { const u = _sp.apply(this, arguments);
    if (u && u.bar) { u.bar.className = 'hb npmk'; u.bar.innerHTML = '<i></i>' + SPOOL; u.barFill = u.bar.firstChild; u.barW = 18; u.bar._html = null; }
    return u; }; }

// ---------- 13. 電腦版也能「英雄固定在畫面中間」：設定裡的開關，預設關（手機版本來就會跟）----------
const CAMF = { on: (() => { try { return localStorage.getItem('sj_camfollow') === '1'; } catch (e) { return false; } })(), off: null, key: '' };
{ const _uc = updateCamera;
  updateCamera = function (dt) { const h = G.player;
    if (CAMF.on && !(typeof MOB !== 'undefined' && MOB.on) && G.state === 'play' && h) {
      // 方向鍵或滑鼠在畫面邊緣：暫時讓玩家看別處，放開就回來
      const edge = MOUSE.inside && !document.querySelector('.modal.on') && (MOUSE.x < 5 || MOUSE.x > innerWidth - 5 || MOUSE.y < 5 || MOUSE.y > innerHeight - 5);
      if (!edge && !KEYS.ArrowLeft && !KEYS.ArrowRight && !KEYS.ArrowUp && !KEYS.ArrowDown) {
        const o = CAMF.off || { x: 0, z: -2 }, tx = (h.alive ? h.x : CORE_POS.x) - o.x, tz = (h.alive ? h.z : CORE_POS.z) - o.z, k = Math.min(1, dt * 9);
        CAM.x += (tx - CAM.x) * k; CAM.z += (tz - CAM.z) * k; } }
    const r = _uc.apply(this, arguments);
    // 畫面正中央對到的地面離鏡頭對準點有一小段距離（只跟縮放與視角有關）。
    // 要在鏡頭「擺好之後」才量：原本是擺好之前量，剛進遊戲或剛縮放時量到的是上一個畫面的鏡頭，偶爾會記住錯的距離，英雄就一直卡在畫面左下角
    if (CAMF.on && !(typeof MOB !== 'undefined' && MOB.on) && G.state === 'play' && !G.shake) { camera.updateMatrixWorld(); const g = groundAt(innerWidth / 2, innerHeight / 2); if (g) CAMF.off = { x: g.x - CAM.x, z: g.z - CAM.z }; }
    return r; }; }
{ const _ss = showSettings;
  showSettings = function () { const r = _ss.apply(this, arguments);
    if (!(typeof MOB !== 'undefined' && MOB.on)) { const fs = $('fsTog'), row = fs && fs.closest('.srow');
      if (row) { row.insertAdjacentHTML('beforebegin', TR`<div class="srow"><label>🎥 鏡頭跟隨英雄</label><span style="grid-column:2/4;color:#aab;font-size:13px">英雄固定在畫面中間，鏡頭跟著走（方向鍵或滑鼠移到畫面邊緣可以暫時看別處）</span><button class="gbtn" id="camTog">${CAMF.on ? TR('已開啟') : TR('已關閉')}</button></div>`);
        $('camTog').onclick = () => { CAMF.on = !CAMF.on; LS.set('sj_camfollow', CAMF.on ? 1 : 0); $('camTog').textContent = CAMF.on ? TR('已開啟') : TR('已關閉'); }; } }
    return r; }; }

// ---------- 15. 戰況面板（Tab）：點面板以外的地方、按 Esc 或 Tab 都會關（這一下只用來關面板，不會同時讓英雄走過去）----------
{ const closeOut = e => { if (!LIVE.on || !LIVE.el) return; const t = e.target, b = $('btnStat');
    if (LIVE.el.contains(t) || (b && b.contains(t))) return;
    LIVE.show(false); e.preventDefault(); e.stopPropagation(); };
  addEventListener('mousedown', closeOut, true); addEventListener('touchstart', closeOut, { capture: true, passive: false });
  addEventListener('keydown', e => { if (LIVE.on && e.code === 'Escape') { LIVE.show(false); e.preventDefault(); e.stopImmediatePropagation(); } }, true); }

// ---------- 16. 世界樹頭上的寶石：跟樹一起在鏡頭靠近時變透明（泛光用的是同一個材質，光暈也會一起變淡）----------
coreCrystal.material = coreCrystal.material.clone(); coreCrystal.material.transparent = true; TREE_MATS.push(coreCrystal.material); TREE_MATS._last = -1;

// ---------- 27. 玩家開局身上多 2 瓶魔力藥水（電腦隊友不會喝魔力藥水，只給玩家，免得佔掉它們的裝備格）----------
{ const _mh = makeHero;
  makeHero = function (key, isPlayer) { const h = _mh.apply(this, arguments);
    if (isPlayer && h && h.inv && !h.inv.some(v => v && v.id === 'mpotion')) { const i = h.inv.findIndex(v => !v); if (i >= 0) h.inv[i] = { id: 'mpotion', n: 2 }; }
    return h; }; }

// ---------- 30. 回城卷軸：傳送的 2 秒內鎖住英雄的所有操作（移動、攻擊、技能、道具）；只有暈眩、魅惑、驚嚇或倒下會打斷，打斷不扣卷軸（game.js 的 tpUse／tpBreak）----------
const TP_BREAK = new Set(['drcharm', 'fear']);
{ const _hu = heroUpdate;
  heroUpdate = function (h, dt) { const c = h.tpCh;
    if (c && h.channel !== c) {   // 傳送被清掉了：是被控場就算打斷；是玩家自己按了移動或攻擊，就恢復傳送、取消那個指令
      const cc = !h.alive || h.stunT > 0 || (h.buffs.length && h.buffs.some(b => TP_BREAK.has(b.id)));
      if (cc) tpBreak(h); else { h.channel = c; h.order = null; h.target = null; h.moving = false; if (h.isPlayer) G.targeting = null; } }
    return _hu.apply(this, arguments); }; }
{ const _ui = useItem;
  useItem = function (h, slot) { if (h && h.tpCh && h.channel === h.tpCh) { if (h.isPlayer) err(TR('傳送中，不能做其他動作')); return; } return _ui.apply(this, arguments); }; }

// ---------- 22. 野狼：身體很長、頭伸在身體中心前面約 2.3，原本停在 1.0 的距離（或英雄自己走進狼群）咬人時頭會穿進英雄身體 ----------
// 攻擊距離拉長一點；太近時一邊咬一邊往後退，讓鼻尖剛好碰到目標
const WOLF_REACH = 2.1;
CAMP_TYPES.wolf.range = 1.4;
{ const _as = attackStep;
  attackStep = function (u, dt) { const t = u.target;
    if (u.type === 'wolf' && u.camp && t && t.alive && !u.stunT) { const dx = u.x - t.x, dz = u.z - t.z, d = Math.hypot(dx, dz) || 0.01, want = t.radius + WOLF_REACH;
      if (d < want) { const s = Math.min(want - d, 2.5 * dt); u.x += dx / d * s; u.z += dz / d * s; } }
    return _as.apply(this, arguments); }; }

// ---------- 20. 手機：一指按著搖桿時，另一指點上方的「提前召喚」、暫停等按鈕沒反應 ----------
// 原因：螢幕上已經有別的手指時，瀏覽器不會把「點一下」變成 click。改成每根手指各自判斷：同一根手指在同一顆按鈕上按下又放開，就幫它按一次。
if (typeof MOB !== 'undefined' && MOB.on) {
  const T = {}, SEL = 'button, .ally, .tab, .item';
  const pick = t => { const el = t.target && t.target.closest ? t.target.closest(SEL) : null; return el && !el.closest('#mb') ? el : null; };
  addEventListener('touchstart', e => { for (const t of e.changedTouches) { const el = pick(t); if (el) T[t.identifier] = { el, multi: e.touches.length > 1, x: t.clientX, y: t.clientY }; } }, true);
  addEventListener('touchend', e => { for (const t of e.changedTouches) { const r = T[t.identifier]; delete T[t.identifier];
      if (!r || !(r.multi || e.touches.length > 0) || Math.hypot(t.clientX - r.x, t.clientY - r.y) > 24) continue;   // 只有一根手指時照原本的 click，不重複按
      const under = document.elementFromPoint(t.clientX, t.clientY); if (!under || !r.el.contains(under)) continue;
      r.el._synth = performance.now(); r.el.click(); } }, true);
  addEventListener('touchcancel', e => { for (const t of e.changedTouches) delete T[t.identifier]; }, true);
  // 保險：萬一瀏覽器自己也送出了 click，同一顆按鈕半秒內的第二下不算
  addEventListener('click', e => { const el = e.target && e.target.closest ? e.target.closest(SEL) : null; if (el && e.isTrusted && el._synth && performance.now() - el._synth < 500) { e.preventDefault(); e.stopPropagation(); } }, true);
}

// ---------- 23. 新成就「閃避高手」：累計閃過首領的攻擊 ----------
// 判定：首領的招式出現地面預警圈的那一刻，你的英雄在圈裡（站很遠不算）；預警結束、招式打下來時你已經不在範圍內＝閃過一次（跳出「閃避！」）
ACH_N.dodge = 50;
ACH.push({ id: 'f_dodge', cat: 'fun', n: TR('閃避高手'), d: TR`累計閃過首領的攻擊 ${ACH_N.dodge} 次（招式預警出現時你在範圍內，最後沒被打中）`, prog: () => [achState().c.dodge || 0, ACH_N.dodge] });
const DODGE = { cur: null };
{ const _w = B.warn;
  B.warn = function (x, z, r, dur, col, fn) { const h = G.player;
    const inside = G.state === 'play' && h && h.alive && dist2(h.x, h.z, x, z) < (r + h.radius) * (r + h.radius);
    if (!inside || typeof fn !== 'function') return _w.apply(this, arguments);
    return _w.call(this, x, z, r, dur, col, function () { const rec = { swing: false, hit: false }, prev = DODGE.cur; DODGE.cur = rec;
      try { return fn.apply(this, arguments); }
      finally { DODGE.cur = prev; if (rec.swing && !rec.hit && h === G.player && h.alive && G.state === 'play') { achAdd('dodge'); ft(h.x, (h.height || 2.4) + 1.2, h.z, TR('閃避！'), '#9ff0ff', 17); } } }); };
  const _h = B.hit;
  B.hit = function (u, x, z, r) { const rec = DODGE.cur, h = G.player;
    // 首領被凍住、招式被打斷：這一下不算出手（也不算閃避）
    if (rec && !(u && u.frozenT > 0)) { rec.swing = true; if (h && h.alive && dist2(h.x, h.z, x, z) < (r + h.radius) * (r + h.radius)) rec.hit = true; }
    return _h.apply(this, arguments); }; }

// ---------- 3. 人生如戲的圖示（Gemini 畫的）：劇本卡 14 張、謝幕獎項 5 枚。提魂線絲、魔偶之書 ----------
// 一樣先載入、成功才換；載不到就維持原本的印章字／表情符號
{ const st = document.createElement('style');
  st.textContent = `#drP .drart{position:relative;width:112px;height:112px;margin:4px 0 2px;flex:none;background:center/cover no-repeat;border-radius:10px;box-shadow:inset 0 0 0 2px #e8c8a0,0 0 0 2px #8a1410,0 4px 12px rgba(0,0,0,.6)}
  #drP .drart .drseal.sm{position:absolute;right:-8px;bottom:-8px;width:34px;height:34px;margin:0;font-size:22px;border-radius:7px}
  #drP .drc.acc .drart{filter:saturate(1.05)}
  body.mobile #drP .drart{width:64px;height:64px}body.mobile #drP .drart .drseal.sm{width:24px;height:24px;font-size:15px;right:-6px;bottom:-6px}
  .caw g-i.gi{width:16px;height:16px;vertical-align:-4px;border-radius:50%}.lst g-i.gi{width:18px;height:18px;vertical-align:-4px;border-radius:50%}
  .cmvp::before,.lmvp::before{content:"";display:inline-block;width:18px;height:18px;margin-right:4px;vertical-align:-4px;border-radius:50%;background:url(assets/icons/awards/mvp.png) center/cover}
  .lmvp::before{width:13px;height:13px;margin-right:2px;vertical-align:-2px}`;
  document.head.appendChild(st);
  const load = (path, done) => { const im = new Image(); im.onload = () => done(path); im.src = path; };
  const tag = (path, e) => `<g-i class="gi" style="background-image:url(${path})" data-e="${e}"></g-i>`;
  for (const c of DR_CARDS.concat(DR_ACC)) load(`assets/icons/cards/${c.id}.png`, p => { c.art = p; c.emoji = c.icon; c.icon = tag(p, c.icon); });
  for (const a of ST.AWARDS) load(`assets/icons/awards/${a[0]}.png`, p => { a[2] = tag(p, a[2]); });
  // 提魂線絲、魔偶之書是 drama.js 定義的，比 icons.js 晚載入，icons.js 掃不到：在這裡換
  for (const [o, p] of [[MATS.thread, 'assets/icons/mats/thread.png'], [ITEMS.pbook, 'assets/icons/items/pbook.png'], [SK.pp_book, 'assets/icons/skills/pp_book.png']]) if (o && o.icon.indexOf('<') < 0) load(p, q => { o.emoji = o.icon; o.icon = tag(q, o.icon); });
}

// ---------- 10/23 回報：電腦隊友蓋的塔（t.by＝哪位隊友蓋的）玩家點不到、也不算進「全部升一級」（towertree.js／towergear.js 的 twUpPlan 加了 !t.by）----------
// 那些塔是隊友自己出錢、自己升級的；玩家點到會誤花自己的金幣去升級或賣掉
{ const mine = u => !(u && u.kind === 'tower' && u.by);
  const _pu = pickUnit; pickUnit = function (mx, my, filter) { return _pu.call(this, mx, my, u => mine(u) && (!filter || filter(u))); };
  const _tp = twPick; twPick = function () { const t = _tp.apply(this, arguments); return mine(t) ? t : null; };
  const _ru = renderUI; renderUI = function () { if (G.sel && !mine(G.sel)) G.sel = G.player; return _ru.apply(this, arguments); }; }

// ---------- 10/23 回報：上方一排放不下（筆電 1366 寬就超出，英文更長），最右邊的「說明」被擠到畫面外 ----------
// 放不下時分兩段收緊：t1 縮小間距與按鈕、藏下一波的怪物名單、血條變短；還放不下 t2 再藏掉文字標籤裡較不重要的部分
{ const st = document.createElement('style');
  st.textContent = `body:not(.mobile) #top.t1{gap:6px;padding:0 6px;font-size:13px}body:not(.mobile) #top.t1 button{padding:4px 6px;font-size:12px}
  body:not(.mobile) #top.t1 #nextInfo{display:none}body:not(.mobile) #top.t1 .cbar{width:90px}body:not(.mobile) #top.t1 b{font-size:15px}
  body:not(.mobile) #top.t2{gap:4px;font-size:12px}body:not(.mobile) #top.t2 button{padding:3px 5px;font-size:11px;letter-spacing:-.2px}
  body:not(.mobile) #top.t2 .cbar{width:60px}body:not(.mobile) #top.t2 #waveMax,body:not(.mobile) #top.t2 #coreTxt{display:none}body:not(.mobile) #top.t2 #nextBox{min-width:70px}`;
  document.head.appendChild(st);
  // 每秒重新量一次（按鈕上的字會變：暫停↔繼續、速度 x1↔x3）；拿掉再加回是同一個步驟裡做完，畫面不會閃
  const fit = () => { const top = $('top'); if (!top || (typeof MOB !== 'undefined' && MOB.on) || G.state !== 'play') return;
    top.classList.remove('t1', 't2'); for (const c of ['t1', 't2']) { if (top.scrollWidth <= top.clientWidth + 1) break; top.classList.add(c); } };
  addEventListener('resize', fit); setInterval(fit, 1000); }
