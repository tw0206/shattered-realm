'use strict';
// ================= 選角畫面的技能展示：用真正的遊戲引擎在場上實際放一次 =================
const DEMO = { key: null, slot: 0, t: 0, cast: false, len: 7, cx: 26, cz: 4, sig: false, aw: false };   // slot = -1 表示展示普攻
function demoStart(key) {
  if (!ASSETS_READY) return; initAudio();
  if (!G.decorDone) { upgradeDecor(); G.decorDone = true; }
  if (!DEMO.placed) { DEMO.placed = true; let best = -1;   // 找一塊離樹、石頭、道路都最遠的空地（交戰中心在英雄北方 5 距離處）
    for (let x = -60; x <= 60; x += 2) for (let z = 4; z <= 46; z += 2) { let m = Math.min(pathDist(x, z - 5) - 9, 30);
      for (const o of BLOCKS) m = Math.min(m, Math.hypot(o.x - x, o.z - (z - 5)) - o.r);
      if (m > best) { best = m; DEMO.cx = x; DEMO.cz = z; } } }
  G.state = 'demo'; G.diff = DIFF.normal; G.paused = false; G.speed = 1;
  document.body.classList.add('demo'); $('menu').style.display = 'none'; $('demoP').style.display = 'flex';
  DEMO.key = key; DEMO.slot = 0; demoPanel(); demoSetup();
}
function demoEnd(pickIt) {
  resetWorld(); G.state = 'menu'; G.wave = 0; document.body.classList.remove('demo'); $('demoP').style.display = 'none'; $('menu').style.display = '';
  if (pickIt && window.menuPick) menuPick(DEMO.key);
}
function demoPanel() {
  // 版面：上方英雄與切換、兩個開關、五顆招式按鈕（普攻＋QWER），下面只顯示「目前這一招」的說明，整個面板一個畫面看完、不用捲動
  const d = HEROES[DEMO.key], lv = [3, 3, 3, 2], sg = ITEMS['sig_' + DEMO.key], ups = DEMO.sig ? sigSkillNotes(DEMO.key) : {}, [ttl, nm] = d.name.split('·'), i = DEMO.slot;
  // 傅軒拿到專屬武器後普攻變遠程：展示的圖示與說明跟著換
  const fuR = DEMO.sig && DEMO.key === 'fuxuan' && typeof FU !== 'undefined', rgd = !!d.proj || fuR, rng = fuR ? FU.sigR : d.base.range;
  const tabs = TR`<div class="ds${i === -1 ? ' on' : ''}" data-i="-1"><i>${rgd ? '🏹' : '⚔️'}</i><u>普攻</u></div>` + d.skills.map((s, n) => `<div class="ds${n === i ? ' on' : ''}${SK[s].ult ? ' ult' : ''}" data-i="${n}"><i>${SK[s].icon}</i><u>${'QWER'[n]}</u></div>`).join('');
  let det;
  if (i < 0) det = TR`<h3>普通攻擊</h3><p>${rgd ? TR`遠程攻擊，射程 ${rng}` : TR`近戰攻擊：傷害 +${Math.round((MELEE.dmg - 1) * 100)}%，範圍濺射 ${MELEE.cleave * 100}%，且受到的傷害 -${Math.round((1 - MELEE.taken) * 100)}%`}，每 ${d.base.atkInt} 秒攻擊一次。</p>
      <div class="dx sg${DEMO.sig ? '' : ' off'}"><b>${sg.icon} 專屬武器「${sg.name}」${DEMO.sig ? '' : TR('（未裝備）')}</b>${sg.note}</div>`;
  else { const s = d.skills[i], sk = SK[s], sc = sk.sc ? (sk.sc === 'pri' ? d.pri : sk.sc) : null, scs = !sc ? [] : Array.isArray(sc) ? sc : [sc];
    det = `<h3>${sk.name}${sk.ult ? TR('<em>大招</em>') : ''}${scs.length ? TR`<em style="color:${ATTR_COLOR[scs[0]]};border-color:${ATTR_COLOR[scs[0]]}">${scs.map(k => ATTR_NAME[k]).join('＋')}加成</em>` : ''}</h3><p>${sk.desc(lv[i])}</p>
      ${AW[s] ? TR`<div class="dx aw${DEMO.aw ? '' : ' off'}"><b>覺醒「${AW[s].name}」${DEMO.aw ? '' : TR('（未開啟）')}</b>${AW[s].d(1)}</div>` : ''}
      ${ups[s] ? TR`<div class="dx sg"><b>${sg.icon} 專屬武器強化</b>${ups[s].join('、')}</div>` : ''}`; }
  $('demoP').innerHTML = TR`<div class="dh"><button class="nav" data-a="prev" title="上一位">‹</button><div class="port img pt-${DEMO.key}" style="background-color:${d.color}"></div><div class="dn"><small>${ttl}</small><b>${nm}</b><span>${d.realm}・${d.role}・<i style="color:${ATTR_COLOR[d.pri]}">${ATTR_NAME[d.pri]}型</i></span></div><button class="nav" data-a="next" title="下一位">›</button></div>
    <div class="dsw"><button data-a="sig" class="${DEMO.sig ? 'on' : ''}"><i></i>專屬武器</button><button data-a="aw" class="${DEMO.aw ? 'on' : ''}"><i></i>技能覺醒</button></div>
    <div class="dsk">${tabs}</div>
    <div class="ddet">${det}</div>
    <div class="dhint">英雄 12 級、技能 ${lv[0]} 級（大招 ${lv[3]} 級）的效果，自動重播。怪群裡有一隻血量 10 倍的菁英怪。<br>拖曳平移・滾輪縮放・Alt＋拖曳轉視角・雙擊或空白鍵恢復</div>
    <div class="db"><button data-a="fx">特效亮度 ${Math.round(FX_DIM.v * 100)}%</button><button data-a="dmg" class="${DMGNUM.on ? '' : 'dim'}">傷害數字：${DMGNUM.on ? TR('開') : TR('關')}</button></div>
    <div class="db big"><button data-a="back">返回</button><button data-a="pick" class="go">選這位出戰</button></div>`;
}
$('demoP').addEventListener('click', e => {
  const s = e.target.closest('.ds'), b = e.target.closest('button');
  if (s) { DEMO.slot = +s.dataset.i; demoPanel(); demoSetup(); return; }
  if (!b) return; const a = b.dataset.a, i = HERO_KEYS.indexOf(DEMO.key), n = HERO_KEYS.length;
  if (a === 'fx') { cycleFxDim(); demoPanel(); return; }
  if (a === 'dmg') { DMGNUM.on = !DMGNUM.on; LS.set('sj_dmgnum', DMGNUM.on ? 1 : 0); if (!DMGNUM.on) { for (const f of FTS) f.el.remove(); FTS.length = 0; } const bd = $('btnDmg'); if (bd) { bd.textContent = TR('💥 傷害數字：') + (DMGNUM.on ? TR('開') : TR('關')); bd.style.opacity = DMGNUM.on ? '' : '.6'; } demoPanel(); return; }
  if (a === 'sig') { DEMO.sig = !DEMO.sig; demoPanel(); demoSetup(); return; }
  if (a === 'aw') { DEMO.aw = !DEMO.aw; demoPanel(); demoSetup(); return; }
  if (a === 'back') demoEnd(false); else if (a === 'pick') demoEnd(true);
  else { DEMO.key = HERO_KEYS[(i + (a === 'next' ? 1 : n - 1)) % n]; DEMO.slot = 0; demoPanel(); demoSetup(); }
});
// 每招的效果大約會持續幾秒（[未覺醒, 覺醒後]，施放後開始算）：展示時間會依此拉長，讓效果跑完才重來
const DEMO_DUR = {fuxuan_0: [4, 4], fuxuan_1: [4, 6], fuxuan_2: [5, 5], fuxuan_3: [10, 12], liufeng_0: [4, 4], liufeng_1: [7, 7], liufeng_2: [4, 4], liufeng_3: [6, 8], meiqiaoer_0: [8.5, 8.5], meiqiaoer_1: [3.2, 5.2], meiqiaoer_2: [1, 1.5], meiqiaoer_3: [10.5, 12.5], suyan_0: [8, 8], suyan_1: [8, 8], suyan_2: [8, 8], suyan_3: [10, 13], rosetta_0: [0.8, 4.8], rosetta_1: [0.8, 1.6], rosetta_2: [1.2, 4.6], rosetta_3: [7, 9.5], jiuyu_0: [0.8, 1.2], jiuyu_1: [0.8, 3.6], jiuyu_2: [1, 1.4], jiuyu_3: [3, 7.6], ragnar_0: [1, 5], ragnar_1: [1.6, 2.1], ragnar_2: [2, 2], ragnar_3: [5.6, 9.2], knight_0: [0.8, 5.9], knight_1: [6.4, 6.5], knight_2: [0.5, 5.5], knight_3: [1.4, 7.3], sword_0: [0.8, 1.2], sword_1: [0.5, 4.5], sword_2: [8.5, 8.5], sword_3: [2.7, 9.2], mage_0: [0.8, 1.1], mage_1: [0.8, 4.6], mage_2: [0, 0], mage_3: [7.3, 7.3], fox_0: [1.2, 4.5], fox_1: [0.8, 8.4], fox_2: [0.5, 6], fox_3: [13, 13], berserk_0: [3, 3.5], berserk_1: [0.5, 0.5], berserk_2: [0.8, 1.2], berserk_3: [8.5, 8.5], ranger_0: [0.7, 0.8], ranger_1: [0.3, 4.6], ranger_2: [0.3, 0.6], ranger_3: [1.4, 3.1], ninja_0: [0.5, 3], ninja_1: [6.4, 5.9], ninja_2: [0.5, 1.1], ninja_3: [3.9, 6], monk_0: [0.5, 1.4], monk_1: [0, 0], monk_2: [0.5, 0.8], monk_3: [3.7, 4.1], necro_0: [0.8, 3], necro_1: [0.5, 0.8], necro_2: [0.8, 6], necro_3: [0.8, 3.8], paladin_0: [0.5, 0.6], paladin_1: [0, 5.6], paladin_2: [0.8, 1], paladin_3: [1, 1], engineer_0: [3, 4], engineer_1: [8.5, 9], engineer_2: [0.7, 3.6], engineer_3: [8, 8], taoist_0: [0.3, 0.8], taoist_1: [0.8, 3.7], taoist_2: [0.6, 2.4], taoist_3: [1.1, 8.2]};
function demoSetup() {
  resetWorld(); G.wave = 30; G.waveTimer = 0; G.gold = 99999;
  const { cx, cz } = DEMO, h = makeHero(DEMO.key, true, 1);
  h.x = cx; h.z = cz; h.anchor = { x: cx, z: cz }; h.level = 12; h.skillLv = [3, 3, 3, 2]; h.skillPts = 0; if (DEMO.sig) h.inv[2] = { id: 'sig_' + DEMO.key, n: 1 }; if (DEMO.aw && DEMO.slot >= 0) { h.awaken = DEMO.slot; h.awakenLv = h.level; } recalc(h); h.hp = h.maxHp; h.mp = h.maxMp; h.hpReg += 30; h.face = h.faceT = Math.PI;
  G.player = h; G.sel = h; h.mesh.position.set(cx, 0, cz); h.order = { type: 'hold' };
  const sk0 = DEMO.slot < 0 ? {} : SK[h.def.skills[DEMO.slot]], far = sk0.opener ? Math.min(15, (sk0.range || sk0.aoe) - 1.5) : 9;
  ['crawler', 'crawler', 'brute', 'crawler', 'runner', 'caster', 'brute', 'crawler'].forEach((t, i) => {
    const e = spawnEnemy(t, 1, 4); e.x = cx + (i % 4 - 1.5) * 2.2 + rand(-0.4, 0.4); e.z = cz - far - Math.floor(i / 4) * 2.4 + rand(-0.4, 0.4); e.mesh.position.set(e.x, 0, e.z);
    e.path = []; e.wp = 0; e.jx = e.jz = 0; e.dmg = 5; e.hp = e.maxHp = t === 'brute' ? 1500 : 800; e.bounty = 0; e.xp = 0; e.noCount = true; e.aggro = 40; e.leash = 99; e.speed *= 0.55; e.face = e.faceT = 0; });
  if (sk0.demoRing || DEMO.aw && sk0.demoRingAw) { const foes = units.filter(isFoe), rr = DEMO.aw && sk0.demoRingAw || sk0.demoRing; foes.forEach((e, i) => { const q = i / foes.length * Math.PI * 2 + 0.4; e.x = cx + Math.sin(q) * rr; e.z = cz + Math.cos(q) * rr; e.mesh.position.set(e.x, 0, e.z); e.speed = 0; }); }   // 以自己為中心的招式：怪圍成一圈站在身邊
  // 一隻血量 10 倍的菁英怪站在怪群中間，讓技能的總傷害能完整打出來
  { const e = spawnEnemy('elite', 1, 4); e.x = cx + rand(-0.3, 0.3); e.z = cz - far - 1.2; e.mesh.position.set(e.x, 0, e.z); e.path = []; e.wp = 0; e.jx = e.jz = 0; e.dmg = 5; e.hp = e.maxHp = 15000; e.bounty = 0; e.xp = 0; e.noCount = true; e.aggro = 40; e.leash = 99; e.speed *= 0.45; e.face = e.faceT = 0; e.demoElite = true; }
  if (DEMO.key === 'engineer') for (const [ox, oz] of [[-7, -4], [7, -4], [-8, -2], [8, -2], [-6, -6], [6, -6]]) { const x = Math.round((cx + ox) / 2) * 2, z = Math.round((cz + oz) / 2) * 2; if (canBuild(x, z) && towers.length < 2) { placeTower(towers.length ? 'arcane' : 'arrow', x, z); const t = towers[towers.length - 1]; t.buildT = 0; t.mesh.position.y = 0; } }
  DEMO.t = 0; DEMO.cast = false; const dd = DEMO_DUR[DEMO.key + '_' + DEMO.slot]; DEMO.len = DEMO.slot < 0 ? 9 : Math.min(16, Math.max(sk0.ult ? 10 : 7.5, dd ? 1.1 + dd[DEMO.aw ? 1 : 0] + 1.8 : 0));
  CAM.x = cx - 5; CAM.z = cz - 2.5 - (far - 9) * 0.45; if (CAM.zoom > 0.75 || CAM.zoom < 0.4) CAM.zoom = 0.56;
}
function demoTick(dt) {
  DEMO.t += dt; const h = G.player; if (!h) return;
  if (!DEMO.cast) h.order = { type: 'hold' };
  if (!DEMO.cast && DEMO.t > 1.1) { DEMO.cast = true; h.order = null; const foes = units.filter(isFoe); if (!foes.length || !h.alive) return;
    if (DEMO.slot < 0) { h.order = { type: 'attack', target: foes.sort((a, b) => dist(h, a) - dist(h, b))[0] }; return; }   // 普攻展示：不放技能，直接開打
    let x = 0, z = 0; for (const e of foes) { x += e.x; z += e.z; } x /= foes.length; z /= foes.length;
    h.cds = [0, 0, 0, 0, 0]; h.mp = h.maxMp; tryCast(h, DEMO.slot, x, z); }
  if (DEMO.t > DEMO.len || (DEMO.t > 3.5 && !units.some(isFoe) && !h.action && DEMO.t > DEMO.len - 3)) demoSetup();
}
