'use strict';
// ================= 遊走隊友（困難 +1、地獄 +2）與主塔警報 =================
// 遊走隊友常駐一條路（困難：隨機左或右路；地獄：左右各一），站在守路隊友旁邊一起打兵、一起吃經驗；
// 自己這條路沒什麼怪的時候，就主動去打「打得贏」的野怪，素材進共用素材欄。

// 這條路目前的壓力：敵人越多、越靠近世界樹、有首領，分數越高；守這條路的人倒了或快倒了再加分
function laneThreat(l) {
  let s = 0, front = null, fd = 1e9;
  for (const e of units) { if (!e.alive || e.team !== 'enemy' || e.neutral || e.lane !== l) continue;
    const d = Math.hypot(e.x - CORE_POS.x, e.z - CORE_POS.z); s += (e.boss ? 14 : e.elite ? 4 : 1) * (d < 45 ? 1.6 : d < 80 ? 1 : 0.5); if (d < fd) { fd = d; front = e; } }
  if (!s) return { s: 0, front: null };
  const def = G.heroes.filter(a => !a.roam && Math.floor(a.lane) === l);
  const up = def.filter(a => a.alive && a.hp > a.maxHp * 0.4).length;
  return { s: s / (0.5 + up) + (def.some(a => !a.alive) ? 4 : 0), front, fd };
}
// 打不打得贏這個營地：估計打完要多久、這段時間會吃多少傷害
function canBeatCamp(h, c) {
  const us = c.units.filter(u => u.alive); if (!c.alive || !us.length) return false;
  let hp = 0, dps = 0; for (const u of us) { hp += u.hp * (1 + getArmor(u) * 0.05); dps += u.dmg / u.atkInt; }
  const myDps = getDmg(h) / getAtkInt(h) * 2.4, ttk = hp / myDps, taken = dps * ttk / (1 + getArmor(h) * 0.06) * (us.some(u => u.dragon) ? 1.8 : 1);
  return ttk < 40 && taken < h.hp * 0.5;
}
function roamThink(h) {
  if (G.t < (h.roamT || 0)) return; h.roamT = G.t + 1.2;
  const l = h.roamHome === undefined ? Math.min(2, Math.floor(h.lane)) : h.roamHome, t = laneThreat(l), gp = PATHS[l][3];
  const post = { x: gp[0] + (l === 0 ? 3 : -3), z: gp[1] + 2 };   // 站在守路隊友旁邊，打兵時一起分經驗
  const hunting = h.hunt && h.hunt.alive && h.hunt.units.some(u => u.alive);
  // 家裡有事（首領已經推進到世界樹附近、或有敵人打到家門口）：不管哪一條路，立刻放下野怪回去幫忙
  let danger = null, dd = 1e9; for (const e of units) { if (!e.alive || e.team !== 'enemy' || e.neutral) continue; const d = Math.hypot(e.x - CORE_POS.x, e.z - CORE_POS.z); if (d < (e.boss ? 75 : 34) && d < dd) { dd = d; danger = e; } }
  if (danger) { h.hunt = null; h.roamLane = l; h.guard = { x: danger.x, z: danger.z + 2 }; return; }
  // 自己這條路壓力變大（正在打野時門檻高一點，避免一直來回跑）就回來守
  if (t.s >= (hunting ? 6 : 1.5)) { h.hunt = null; h.roamLane = l; h.guard = t.front && t.fd < Math.hypot(gp[0] - CORE_POS.x, gp[1] + 3 - CORE_POS.z) ? { x: t.front.x, z: t.front.z + 2 } : post; return; }
  if (hunting) { h.guard = { x: h.hunt.x, z: h.hunt.z }; return; }
  // 路上沒事：血量夠就去打最近的、打得贏的野怪
  let camp = null, cd = 1e9;
  if (h.hp > h.maxHp * 0.65) for (const c of CAMPS) if (canBeatCamp(h, c)) { const d = Math.hypot(c.x - h.x, c.z - h.z); if (d < cd) { cd = d; camp = c; } }
  h.hunt = camp; h.roamLane = camp ? -1 : l; h.guard = camp ? { x: camp.x, z: camp.z } : post;
}
const _aiHeroSquad = aiHero;
aiHero = function (h, dt) { if (h.roam && h.alive && h.aiT - dt <= 0) roamThink(h); _aiHeroSquad(h, dt); };

// ---------------- 主塔（萬界之心）被攻擊的警報 ----------------
const coreAlertOn = () => G.state === 'play' && CORE && G.t - (G.coreHitT === undefined ? -9 : G.coreHitT) < 2.5;
function lookAtCore() { CAM.x = CORE_POS.x; CAM.z = CORE_POS.z - 2; }
(function () {
  const v = document.createElement('div'); v.id = 'coreVig'; document.body.appendChild(v);
  const b = document.createElement('div'); b.id = 'coreBanner'; b.onclick = lookAtCore; document.body.appendChild(b);
  const _renderUISq = renderUI;
  renderUI = function () {
    _renderUISq(); if (!CORE) return;
    const on = coreAlertOn(); document.body.classList.toggle('corehit', on);
    if (on) { const p = Math.max(0, Math.ceil(CORE.hp / CORE.maxHp * 100)), s = typeof MOB !== 'undefined' && MOB.on ? TR`⚠ 萬界之心遭受攻擊　${p}%` : TR`⚠ 萬界之心正遭受攻擊！　剩餘 ${p}%　<small>點這裡或按 C 查看</small>`; if (b._s !== s) { b.innerHTML = s; b._s = s; } }
    // 血量每掉過一個門檻（75 / 50 / 25%）再大聲提醒一次
    const stage = CORE.hp < CORE.maxHp * 0.25 ? 3 : CORE.hp < CORE.maxHp * 0.5 ? 2 : CORE.hp < CORE.maxHp * 0.75 ? 1 : 0;
    if (stage > (G.coreStage || 0)) { G.coreStage = stage; msg(TR`萬界之心只剩 ${[0, 75, 50, 25][stage]}%！`, 'bad'); sfx('alarm'); G.shake = Math.max(G.shake, 0.5); } else if (stage < (G.coreStage || 0)) G.coreStage = stage;
    const al = $('allies'); for (let i = 0; i < al.children.length; i++) { const sh = i < G.heroes.length; if ((al.children[i].style.display !== 'none') !== sh) al.children[i].style.display = sh ? '' : 'none'; }
  };
  const _renderMiniSq = renderMini;
  renderMini = function () {
    _renderMiniSq(); if (!coreAlertOn()) return;
    const x = W2M(CORE_POS.x), y = W2M(CORE_POS.z), k = (performance.now() % 900) / 900;
    mctx.strokeStyle = `rgba(255,60,60,${1 - k})`; mctx.lineWidth = 3; mctx.beginPath(); mctx.arc(x, y, 6 + k * 22, 0, 7); mctx.stroke();
    mctx.strokeStyle = '#ff3030'; mctx.lineWidth = 2; mctx.beginPath(); mctx.arc(x, y, 8, 0, 7); mctx.stroke();
  };
  addEventListener('keydown', e => { if (G.state === 'play' && e.code === 'KeyC' && !e.ctrlKey && !e.repeat && !$('shopM').classList.contains('on')) lookAtCore(); });
})();
