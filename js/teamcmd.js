'use strict';
// ================= 對電腦隊友下指令（優化規劃第 24 項，《雪落槍鳴》）=================
// 隊友頭像底下一顆「隊友指令」鈕（電腦版也可以按 T），打開指令盤選一個：
//   1 集結到我身邊：隊友跟著玩家走，只打玩家身邊的敵人（玩家倒下時先到萬界之心前面等）
//   2 回防萬界之心：隊友全部回到萬界之心周圍守著
//   3 集火目標：電腦版用滑鼠點一個敵人或野怪；手機版直接打玩家正在打的那隻（沒有就打玩家身邊最近的）。
//     目標倒下：野怪會接著打同一營的下一隻，其他的就自動恢復自由行動
//   4 恢復自由行動：回到原本各守各路、遊走打野
// 指令期間隊友照樣會喝水、殘血撤退、升技能；只是不會在打到一半時跑回去買裝備。
// 這支要在 squad.js、mirror_skill.js、recall.js 之後載入（要包在 aiHero 最外層）。
const TCMD = [
  { id: 'rally', icon: '🚩', name: TR('集結到我身邊') },
  { id: 'defend', icon: '🛡️', name: TR('回防萬界之心') },
  { id: 'focus', icon: '🎯', name: TR('集火目標') },
  { id: 'free', icon: '🧭', name: TR('恢復自由行動') },
];
const tcAllies = () => (G.heroes || []).filter(a => !a.isPlayer && !a.ghost);
const tcLive = u => !!u && u.alive && !u.untarget;
// 集火目標可以是怪、首領、野怪
const tcFoe = u => tcLive(u) && u.team === 'enemy';

function teamOrder(id, target) {
  if (G.state !== 'play') return false;
  const al = tcAllies(); if (!al.length) { err(TR('這一局沒有電腦隊友')); return false; }
  if (id === 'focus' && !tcFoe(target)) { err(TR('請選一個敵人或野怪當集火目標')); return false; }
  for (const a of al) { if (a.tcGuard0 === undefined) { a.tcGuard0 = a.guard; a.tcHunt0 = a.hunt; }
    a.order = null; a.target = null; a.aiT = 0; }
  if (id === 'free') {
    for (const a of al) { if (a.tcGuard0 !== undefined) { a.guard = a.tcGuard0; a.hunt = a.tcHunt0; } delete a.tcGuard0; delete a.tcHunt0; a.roamT = 0; }
    G.tcmd = null;
  } else G.tcmd = { id, target: id === 'focus' ? target : null, t: G.t };
  const c = TCMD.find(x => x.id === id);
  msg(TR`隊友指令：${c.icon} ${c.name}`, 'sm'); sfx('buff');
  if (id === 'focus') fxRing(target.x, target.z, target.radius + 1.5, 0xff4030, 0.5, 0.2, 1);
  return true;
}

// 每位隊友這一次的站位：集結＝玩家身邊一圈，回防＝萬界之心周圍一圈
function tcAnchor(a) {
  const al = tcAllies(), i = Math.max(0, al.indexOf(a)), n = Math.max(1, al.length), ang = i / n * Math.PI * 2 + 0.6, c = G.tcmd, P = G.player;
  if (c.id === 'rally' && P && P.alive) return { x: P.x + Math.cos(ang) * 3, z: P.z + Math.sin(ang) * 3, r: 15, p: P };
  if (c.id === 'focus') return { x: c.target.x, z: c.target.z, r: 14, p: c.target };
  return { x: CORE_POS.x + Math.cos(ang) * 7, z: CORE_POS.z + Math.sin(ang) * 7, r: 24, p: CORE_POS };
}
const tcCasting = a => a.action || a.channel || (a.order && a.order.type === 'cast');

const _aiHeroTC = aiHero;
aiHero = function (h, dt) {
  const c = G.tcmd; if (!c || h.isPlayer || h.ghost || !h.alive) return _aiHeroTC.apply(this, arguments);
  const tick = h.aiT - dt <= 0, A = tcAnchor(h);
  h.guard = { x: A.x, z: A.z };
  if (c.id === 'focus') h.hunt = c.target.camp || null;
  // 指令期間不要在打到一半時傳送回去買裝備（兩波之間的空檔還是會回去買）
  if (c.id !== 'defend') h.shopT = Math.max(h.shopT || 0, G.t + 1);
  const r = _aiHeroTC.apply(this, arguments);
  if (!tick || h.retreat || !h.alive || tcCasting(h)) return r;
  if (c.id === 'focus') { h.order = { type: 'attack', target: c.target }; return r; }
  // 集結／回防：只打站位附近的敵人；追太遠就換一隻近的，沒有就回站位
  const o = h.order, tg = o && o.type === 'attack' && o.target, P = A.p;
  if (tg && dist2(tg.x, tg.z, P.x, P.z) > A.r * A.r) {
    let best = null, bd = 1e9; for (const e of enemiesInRadius(P.x, P.z, A.r)) { if (e.neutral) continue; const d = dist2(e.x, e.z, h.x, h.z); if (d < bd) { bd = d; best = e; } }
    h.order = best ? { type: 'attack', target: best } : { type: 'move', x: A.x, z: A.z };
  } else if (!tg && dist2(h.x, h.z, A.x, A.z) > 4 * 4) h.order = { type: 'move', x: A.x, z: A.z };
  return r;
};
// 遊走隊友：有指令的時候不要自己換崗位
const _roamThinkTC = roamThink;
roamThink = function (h) { if (G.tcmd) return; return _roamThinkTC.apply(this, arguments); };

// 集火目標倒下：野怪接著打同一營的下一隻；其他的恢復自由行動
const _updateTC = update;
update = function (dt) {
  const c = G.tcmd;
  if (c && c.id === 'focus' && G.state === 'play' && !tcFoe(c.target)) {
    const nx = c.target.camp ? c.target.camp.units.find(tcFoe) : null;
    if (nx) c.target = nx; else { teamOrder('free'); msg(TR('集火目標已擊倒，隊友恢復自由行動'), 'sm'); }
  }
  return _updateTC.apply(this, arguments);
};
const _startGameTC = startGame;
startGame = function () { G.tcmd = null; return _startGameTC.apply(this, arguments); };

// ---------- 集火目標腳下的紅色標記 ----------
const tcMark = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 40), new THREE.MeshBasicMaterial({ color: 0xff3a2a, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }));
tcMark.rotation.x = -Math.PI / 2; tcMark.renderOrder = 5; tcMark.visible = false;

// ---------- 指令鈕與指令盤 ----------
(function () {
  const mob = typeof MOB !== 'undefined' && MOB.on;
  const css = document.createElement('style');
  css.textContent = `
  #tcBtn{position:fixed;left:8px;top:300px;z-index:6;display:none;align-items:center;gap:5px;padding:4px 10px 4px 6px;border-radius:16px;cursor:pointer;user-select:none;
    background:linear-gradient(#3a2f20,#241c12);border:1px solid #9a7a3e;color:#f3e3b8;font-size:13px;box-shadow:0 2px 6px rgba(0,0,0,.5)}
  #tcBtn:hover{border-color:#e3b961}#tcBtn .ic{font-size:17px;line-height:1}#tcBtn .k{color:#a89b7c;font-size:11px}
  #tcBtn.on{border-color:#ffd36a;box-shadow:0 0 8px rgba(255,200,90,.6)}
  #tcMenu{position:fixed;z-index:30;display:none;flex-direction:column;gap:4px;padding:6px;border-radius:10px;background:rgba(24,19,12,.96);border:1px solid #9a7a3e;box-shadow:0 4px 16px rgba(0,0,0,.6)}
  #tcMenu.on{display:flex}
  #tcMenu .tco{display:flex;align-items:center;gap:8px;padding:6px 12px 6px 8px;border-radius:7px;cursor:pointer;color:#f3e3b8;font-size:14px;white-space:nowrap;border:1px solid transparent}
  #tcMenu .tco:hover{background:rgba(227,185,97,.16);border-color:#7a6030}#tcMenu .tco.cur{background:rgba(227,185,97,.22);border-color:#c9a14e}
  #tcMenu .tco .ic{font-size:18px;width:22px;text-align:center}#tcMenu .tco .k{margin-left:auto;padding-left:12px;color:#a89b7c;font-size:11px}
  body.mobile #tcBtn{padding:0;width:calc(var(--u)*9);height:calc(var(--u)*9);border-radius:50%;justify-content:center;touch-action:none}
  body.mobile #tcBtn .tx,body.mobile #tcBtn .k,body.mobile #tcMenu .tco .k{display:none}body.mobile #tcBtn .ic{font-size:calc(var(--u)*4.6)}
  body.mobile #tcMenu .tco{font-size:16px;padding:9px 16px 9px 10px}body.mobile #tcMenu .tco .ic{font-size:21px}`;
  document.head.appendChild(css);
  const btn = document.createElement('div'); btn.id = 'tcBtn'; document.body.appendChild(btn);
  const menu = document.createElement('div'); menu.id = 'tcMenu'; document.body.appendChild(menu);
  menu.innerHTML = TCMD.map((c, i) => `<div class="tco" data-id="${c.id}"><span class="ic">${c.icon}</span>${c.name}<span class="k">${i + 1}</span></div>`).join('');
  const isOpen = () => menu.classList.contains('on');
  const close = () => menu.classList.remove('on');
  function open() {
    if (G.state !== 'play' || G.paused) return;
    const r = btn.getBoundingClientRect(); menu.classList.add('on');
    menu.style.left = Math.min(r.right + 6, innerWidth - menu.offsetWidth - 6) + 'px'; menu.style.top = Math.max(6, Math.min(r.top, innerHeight - menu.offsetHeight - 6)) + 'px';
    const cur = G.tcmd ? G.tcmd.id : 'free'; for (const el of menu.children) el.classList.toggle('cur', el.dataset.id === cur);
  }
  // 手機版的集火：玩家正在打的那隻，沒有就找玩家身邊最近的敵人（含野怪）
  function autoTarget() {
    const h = G.player; if (!h || !h.alive) return null;
    const o = h.order; if (o && o.type === 'attack' && tcFoe(o.target)) return o.target;
    if (tcFoe(h.target)) return h.target;
    if (G.sel && G.sel !== h && tcFoe(G.sel)) return G.sel;
    let best = null, bd = 18 * 18; for (const u of units) if (tcFoe(u)) { const d = dist2(u.x, u.z, h.x, h.z); if (d < bd) { bd = d; best = u; } }
    return best;
  }
  function choose(id) {
    close();
    if (id !== 'focus') return teamOrder(id);
    if (mob) { const t = autoTarget(); if (!t) return err(TR('身邊沒有敵人可以集火')); return teamOrder('focus', t); }
    if (G.sel && G.sel !== G.player && tcFoe(G.sel)) return teamOrder('focus', G.sel);
    G.mode = 'hero'; G.buildType = null; G.targeting = { tfocus: true }; msg(TR('點一個敵人或野怪，讓隊友集火'), 'sm');
  }
  const tap = (el, fn) => el.addEventListener(mob ? 'touchstart' : 'mousedown', e => { if (!mob && e.button !== 0) return; e.preventDefault(); e.stopPropagation(); if (mob) MOB.lastEnd = performance.now(); fn(e); }, { passive: false });
  tap(btn, () => { if (G.paused && mob) { const tip = $('tip'); tip.innerHTML = btn._tip; tip._src = null; tip.style.display = 'block'; tip.style.left = Math.max(6, (innerWidth - tip.offsetWidth) / 2) + 'px'; tip.style.top = '40px'; return; }
    if (isOpen()) close(); else open(); });
  tap(menu, e => { const o = e.target.closest('.tco'); if (o) choose(o.dataset.id); });
  // 點指令盤以外的地方就關掉
  addEventListener(mob ? 'touchstart' : 'mousedown', e => { if (isOpen() && !menu.contains(e.target) && !btn.contains(e.target)) close(); }, true);
  // 集火的點選：比 ui.js 的點擊更早接手
  addEventListener('mousedown', e => {
    const tg = G.targeting; if (!tg || !tg.tfocus || G.state !== 'play' || e.target !== renderer.domElement || e.altKey || e.button === 1) return;
    e.stopImmediatePropagation(); e.preventDefault(); G.targeting = null;
    if (e.button !== 0) return;
    const u = pickUnit(e.clientX, e.clientY, tcFoe); if (!u) return err(TR('請點一個敵人或野怪'));
    teamOrder('focus', u);
  }, true);
  // T 打開指令盤；指令盤開著的時候 1～4 選指令（不會用到物品欄）
  addEventListener('keydown', e => {
    if (G.state !== 'play' || e.repeat || e.ctrlKey || e.altKey) return;
    if (isOpen()) { const m = /^(?:Digit|Numpad)([1-4])$/.exec(e.code);
      if (m) { e.stopImmediatePropagation(); e.preventDefault(); return choose(TCMD[+m[1] - 1].id); }
      if (e.code === 'Escape' || e.code === 'KeyT') { e.stopImmediatePropagation(); e.preventDefault(); return close(); } }
    if (e.code === 'KeyT' && !G.paused && !$('shopM').classList.contains('on') && tcAllies().length) { e.stopImmediatePropagation(); e.preventDefault(); open(); }
  }, true);

  const _ru = renderUI;
  renderUI = function () {
    const r = _ru.apply(this, arguments), show = G.state === 'play' && !!G.player && tcAllies().length > 0;
    if ((btn.style.display === 'flex') !== show) btn.style.display = show ? 'flex' : 'none';
    if (!show) { if (isOpen()) close(); tcMark.visible = false; return r; }
    const ar = $('allies').getBoundingClientRect(), x = Math.round(ar.left), y = Math.round(ar.bottom + (mob ? 4 : 8));
    if (btn._x !== x || btn._y !== y) { btn._x = x; btn._y = y; btn.style.left = x + 'px'; btn.style.top = y + 'px'; }
    const c = G.tcmd, d = TCMD.find(v => v.id === (c ? c.id : 'free')), s = `<span class="ic">${c ? d.icon : '📣'}</span><span class="tx">${c ? d.name : TR('隊友指令')}</span><span class="k">[T]</span>`;
    if (btn._html !== s) { btn.innerHTML = s; btn._html = s;
      btn._tip = TR`<h4>隊友指令 <span class="c-d">[T]</span></h4>對電腦隊友下指令：集結到我身邊、回防萬界之心、集火目標、恢復自由行動。<br>目前：${d.icon} ${d.name}<br><span class="c-d">集火目標倒下後，隊友會自動恢復自由行動（野怪會打完整營）。</span>`; }
    btn.classList.toggle('on', !!c);
    const t = c && c.id === 'focus' ? c.target : null;
    if (t && tcLive(t)) { if (tcMark.parent !== scene) scene.add(tcMark); const k = t.radius + 0.9 + Math.sin(performance.now() / 160) * 0.12; tcMark.scale.set(k, k, k); tcMark.position.set(t.x, 0.12, t.z); tcMark.visible = true; }
    else tcMark.visible = false;
    return r;
  };
})();
