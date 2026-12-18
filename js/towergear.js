'use strict';
// ================= 塔防裝備與蓋塔介面（改版「芳華引墨」）=================
// 設計稿：芳華引墨_設計稿.md 第三節。
// 塔防裝備：玩家多兩格「塔防欄」（G.tgear），只能放塔防裝備，不佔一般的六格；效果套用在場上所有防禦塔（包含隊友蓋的）。
//   回春藍圖 tw_heal  ：解鎖「回春塔」（不攻擊，定時替範圍內的自己人補血）
//   工匠扳手 tw_repair：所有塔生命提高、會自己慢慢修復
//   連弩機括 tw_focus ：所有塔攻速提高、攻擊會濺射
// 蓋塔介面：按建造直接拿著上次蓋的那種塔（少一步）、可以連續蓋、放置時把射程涵蓋到的道路標出來、一鍵把所有塔各升一級、手機上點塔的判定放大。
const TW = { hpMul: 1.5, repair: 0.02, ias: 0.25, splash: 0.35, splashR: 2.5, healGap: 1 };

// ---------- 回春塔 ----------
TOWERS.heal = { name: TR('回春塔'), icon: '💚', key: 'D', cost: 200, dmg: 14, int: TW.healGap, range: 11, heal: true, need: 'tw_heal',
  note: TR('不會攻擊。每秒替範圍內的英雄、召喚物和其他防禦塔恢復生命（多座回春塔不會疊加）。') };
TOWER_ENV.heal = 'building_tower_B_yellow';
const _towerModelTG = towerModel;
towerModel = function (type) { const md = _towerModelTG(type); if (type !== 'heal') return md;
  md.root.traverse(o => { if (o.isMesh && o.material && o.material.color) { o.material = o.material.clone(); o.material.color.setRGB(0.5, 1, 0.45); } });   // 黃色的塔染成草綠色，一眼分得出來
  const orb = mk(GEO.sph, M(0xa8ffc0, 0x30d060), 0, 0.6, 0, 0.5); orb.castShadow = false; md.head.add(orb);
  const ring = mk(GEO.torus, M(0xf2e6b0, 0x806020, { metalness: 0.7, roughness: 0.3 }), 0, 0.6, 0, 0.78); ring.rotation.x = Math.PI / 2; md.head.add(ring);
  for (let i = 0; i < 4; i++) { const a = i * 1.5708; md.head.add(mk(GEO.octa, M(0xd8ffe0, 0x20a050), Math.cos(a) * 0.95, 0.6, Math.sin(a) * 0.95, 0.13, 0.3, 0.13)); }
  return md; };

// ---------- 三件塔防裝備 ----------
setItem('tw_heal', { name: TR('回春藍圖'), icon: '📗', cat: 'tower', tower: true, tier: 2, comps: ['ring', 'gem'], recipe: 250, note: TR('【塔防裝備】解鎖「回春塔」：不會攻擊，每秒替範圍內的英雄、召喚物和其他防禦塔恢復生命。') });
setItem('tw_repair', { name: TR('工匠扳手'), icon: '🔧', cat: 'tower', tower: true, tier: 2, comps: ['leather', 'ring'], recipe: 200, note: TR`【塔防裝備】場上所有防禦塔：最大生命 +${Math.round((TW.hpMul - 1) * 100)}%，每秒自動修復 ${TW.repair * 100}% 最大生命。` });
setItem('tw_focus', { name: TR('連弩機括'), icon: '⚙️', cat: 'tower', tower: true, tier: 2, comps: ['gloves', 'blade'], recipe: 280, note: TR`【塔防裝備】場上所有防禦塔：攻擊速度 +${Math.round(TW.ias * 100)}%，每次攻擊濺射 ${Math.round(TW.splash * 100)}% 傷害給目標周圍 ${TW.splashR} 範圍的敵人。` });
SHOP_TABS.push(['tower', TR('塔防裝備')]);

const twHas = id => !!(G.tgear && G.tgear.includes(id));
const twList = () => Object.keys(TOWERS).filter(k => !TOWERS[k].need || twHas(TOWERS[k].need));   // 現在能蓋的塔
const twLast = () => (TOWERS.base ? 'base' : G.twLast && twList().includes(G.twLast) ? G.twLast : 'arrow');   // 有分歧表之後一律從基礎塔蓋起
function twApply() { for (const t of towers) if (t.alive) towerStats(t); }

const _buyItemTG = buyItem;
buyItem = function (h, id) { const it = ITEMS[id]; if (!it || !it.tower) return _buyItemTG(h, id);
  if (!h.isPlayer || !G.tgear) return TR('金幣不足');
  if (G.tgear.includes(id)) return TR('已經裝著這件塔防裝備了');
  const slot = G.tgear.indexOf(null); if (slot < 0) return TR('塔防欄只有兩格，已經放滿了（先在這一頁賣掉一件）');
  const reserved = new Set(), cost = costToBuild(h, id, reserved); if (G.gold < cost) return TR('金幣不足');
  G.gold -= cost; reserved.forEach(i => h.inv[i] = null); G.tgear[slot] = id; recalc(h); twApply();
  if (h.alive) fxPillar(h.x, h.z, 0x70ffb0, 1.2, 7, 0.7); msg(TR`合成完成：${it.name}`, 'sm');
  return null; };
function twSell(i) { const id = G.tgear && G.tgear[i]; if (!id) return; G.gold += Math.round(fullCost(id) * 0.5); G.tgear[i] = null; twApply(); if (G.buildType && !twList().includes(G.buildType)) G.buildType = null; sfx('coin'); }

// ---------- 裝備效果 ----------
const _towerStatsTG = towerStats;
towerStats = function (u) { _towerStatsTG(u);
  if (twHas('tw_repair')) { const r = u.hp / u.maxHp; u.maxHp *= TW.hpMul; u.hp = u.maxHp * r; }
  u.atkInt = u.td.int / (twHas('tw_focus') && !u.td.heal ? 1 + TW.ias : 1); };
const _towerUpdateTG = towerUpdate;
towerUpdate = function (u, dt) {
  if (u.buildT <= 0 && u.hp < u.maxHp && twHas('tw_repair')) u.hp = Math.min(u.maxHp, u.hp + u.maxHp * TW.repair * dt);
  if (u.type !== 'heal') return _towerUpdateTG(u, dt);
  if (u.buildT > 0) { u.buildT -= dt; u.mesh.position.y = -Math.max(0, u.buildT) * 4; return; }
  if (u.hp < u.maxHp) u.hp = Math.min(u.maxHp, u.hp + 4 * u.level * dt);
  u.head.rotation.y += dt * 1.5; u.hlT = (u.hlT || 0) - dt; if (u.hlT > 0) return; u.hlT = TW.healGap;
  const r2 = u.range * u.range; let n = 0;
  for (const a of units) { if (!a.alive || a.team !== 'ally' || a === u || a.kind === 'core' || a.hp >= a.maxHp || dist2(a.x, a.z, u.x, u.z) > r2 || G.t < (a.twHealT || 0)) continue;
    a.twHealT = G.t + TW.healGap * 0.9; healUnit(a, u.dmg * TW.healGap, true); if (FX.length < 150 && n++ < 6) fxRing(a.x, a.z, a.radius + 0.9, 0x70ff9a, 0.45, 0.25, 0.4); }
  if (n && FX.length < 150) fxRing(u.x, u.z, 2.6, 0x70ff9a, 0.5, 0.3, 0.3); };
const _damageTG = damage;
damage = function (src, tgt, amt, magic, noLink) { const r = _damageTG(src, tgt, amt, magic, noLink);
  if (src && src.kind === 'tower' && src.twSpT !== G.t && tgt && tgt.team === 'enemy' && twHas('tw_focus')) { src.twSpT = G.t;   // 每座塔每一下只濺射一次（奧術塔的濺射、雷鳴塔的連鎖不會再各自濺射）
    for (const e of enemiesInRadius(tgt.x, tgt.z, TW.splashR)) if (e !== tgt) _damageTG(src, e, amt * TW.splash, magic, true);
    if (FX.length < 150) fxRing(tgt.x, tgt.z, TW.splashR, 0xffc060, 0.25, 0.2, 0.5); }
  return r; };

// ---------- 開局、存檔、讀檔 ----------
const _resetWorldTG = resetWorld;
resetWorld = function () { _resetWorldTG(); G.tgear = [null, null]; G.twLast = null; };
const _saveGameTG = saveGame;
saveGame = function (nextWave) { _saveGameTG(nextWave); if (G.state !== 'play' || !CORE) return; const s = LS.get('sj_save'); if (!s) return; s.tgear = G.tgear; s.twLast = G.twLast || null; LS.set('sj_save', s); };
const _loadGameTG = loadGame;
loadGame = function () { const ok = _loadGameTG(); if (!ok) return ok; const s = LS.get('sj_save');
  G.tgear = [0, 1].map(i => (s && s.tgear && ITEMS[s.tgear[i]] && ITEMS[s.tgear[i]].tower ? s.tgear[i] : null)); G.twLast = (s && s.twLast) || null; twApply(); for (const t of towers) t.hp = t.maxHp;
  return ok; };
const _placeTowerTG = placeTower;
placeTower = function (type, x, z) { const ok = _placeTowerTG(type, x, z); if (ok && G.mode === 'build') G.twLast = type; return ok; };

// ---------- 一鍵升級：所有還沒滿級的塔各升一級，錢不夠就從便宜的開始升 ----------
function twUpPlan() { let gold = G.gold, cost = 0; const list = [], all = towers.filter(t => t.alive && !t.by && t.level < 4 && !(t.buildT > 0)).sort((a, b) => upCost(a) - upCost(b));
  for (const t of all) { const c = upCost(t); if (c > gold) break; gold -= c; cost += c; list.push(t); }
  return { list, cost, all: all.length, full: all.reduce((s, t) => s + upCost(t), 0) }; }
function twUpAll() { const p = twUpPlan(); if (!p.all) return err(TR('所有防禦塔都已經升到最高級了')); if (!p.list.length) return err(TR('金幣不足'));
  const sel = G.sel; for (const t of p.list) upgradeTower(t); G.sel = sel;
  msg(p.list.length < p.all ? TR`升級了 ${p.list.length} 座塔（花費 ${p.cost}），還有 ${p.all - p.list.length} 座金幣不夠` : TR`${p.list.length} 座塔全部升了一級（花費 ${p.cost}）`, 'sm'); }
function twUpBtn() { const p = twUpPlan();
  return { key: 'A', icon: '⏫', mn: p.all ? (p.list.length < p.all ? p.cost : p.full) : '', off: !p.list.length, fn: twUpAll,
    tip: TR`<h4>全部升一級 <span class="c-d">[A]</span></h4>場上所有還沒滿級的防禦塔各升一級。<br>${p.all ? TR`<span class="g">💰 ${p.full}</span>（${p.all} 座）${p.list.length < p.all ? TR`<br>金幣不夠全部升：這次會從便宜的開始升 ${p.list.length} 座，花費 ${p.cost}` : ''}` : TR('目前沒有可以升級的塔')}` }; }

// ---------- 指令列 ----------
const twTip = (k, key) => { const d = TOWERS[k]; return TR`<h4>${d.name} <span class="c-d">[${key}]</span></h4><span class="g">💰 ${d.cost}</span><br>${d.heal ? TR`每秒恢復 ${d.dmg}` : TR`攻擊 ${d.dmg}`}・射程 ${d.range}${d.heal ? '' : TR`・攻擊間隔 ${d.int} 秒`}<br>${d.note}<br><span class="c-d">可升級 3 次。只能蓋在英雄附近（青色圓圈內）。道路上發亮的一段＝這座塔打得到的範圍。可以連續蓋，按右鍵或 Esc 結束。</span>`; };
const _cmdDefsTG = cmdDefs;
cmdDefs = function () { const a = _cmdDefsTG(), h = G.player; if (!h) return a;
  if (G.mode === 'build') { for (let i = 0; i < 11; i++) a[i] = null;
    twList().forEach((k, i) => { const d = TOWERS[k], key = 'QWERD'[i]; a[i] = { key, icon: d.icon, mn: d.cost, off: G.gold < d.cost, act: G.buildType === k, fn: () => { G.buildType = k; G.twLast = k; }, tip: twTip(k, key) }; });
    a[8] = twUpBtn(); return a; }
  const t = G.sel;
  if (t && t.kind === 'tower' && t.alive) { a[2] = twUpBtn(); return a; }
  if (a[5] && a[5].key === 'B') { a[5].fn = () => { G.targeting = null; G.mode = 'build'; G.buildType = twLast(); };
    a[5].tip = TR`<h4>建造防禦塔 <span class="c-d">[B]</span></h4>花費金幣在道路旁建造防禦塔。按下後直接拿著上次蓋的那一種，可以連續蓋；要換別種再按上面的鍵。只能蓋在英雄周圍 ${BUILD_RANGE} 距離內。`; }
  return a; };

// ---------- 防禦塔資訊 ----------
const _unitInfoHtmlTG = unitInfoHtml;
unitInfoHtml = function (u) { if (!u || u.kind !== 'tower') return _unitInfoHtmlTG(u);
  const hpb = `<div class="bar2"><i style="width:${u.hp / u.maxHp * 100}%;background:#2e9e3e"></i><span>${Math.ceil(u.hp)} / ${Math.round(u.maxHp)}</span></div>`, gear = (G.tgear || []).filter(id => id && id !== 'tw_heal').map(id => ITEMS[id].icon + ITEMS[id].name).join('　');
  return TR`<div class="port" style="background:#5a6a7a">${u.td.icon}</div><div class="col"><h3>${u.name} <span style="font-size:13px;color:#9fd">${u.level} 級</span></h3>${hpb}
    <div class="stats"><span>${u.td.heal ? TR`💚 每秒恢復 ${Math.round(u.dmg)}` : TR`⚔ 攻擊 ${Math.round(u.dmg)}`}</span><span>🎯 射程 ${u.range}</span>${u.td.heal ? '' : TR`<span>⏱ 間隔 ${+u.atkInt.toFixed(2)} 秒</span>`}<span>🛡 護甲 ${u.armor}</span></div><div class="stats">${u.td.note}${gear ? TR`<br><span style="color:#9fd">塔防裝備生效中：${gear}</span>` : ''}</div></div>`; };

// ---------- 放置時：把射程涵蓋到的道路標出來 ----------
const TW_PATH = [];   // 三條路上每隔一小段取一個點
for (const p of PATHS) for (let i = 0; i < p.length - 1; i++) { const dx = p[i + 1][0] - p[i][0], dz = p[i + 1][1] - p[i][1], n = Math.max(1, Math.round(Math.hypot(dx, dz) / 1.4)); for (let k = 0; k < n; k++) TW_PATH.push([p[i][0] + dx * k / n, p[i][1] + dz * k / n]); }
const TW_DOTN = 260, twDots = new THREE.InstancedMesh(new THREE.CircleGeometry(0.62, 12), new THREE.MeshBasicMaterial({ color: 0xffe14a, transparent: true, opacity: 0.85, depthWrite: false }), TW_DOTN);
twDots.frustumCulled = false; twDots.visible = false; twDots.renderOrder = 3; scene.add(twDots);
const _twM = new THREE.Matrix4(), _twQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), _twS = new THREE.Vector3(1, 1, 1), _twP = new THREE.Vector3();
function twCover(x, z, r) { let n = 0; const r2 = r * r, pulse = 0.85 + 0.15 * Math.sin(performance.now() / 180);
  for (const q of TW_PATH) { if (n >= TW_DOTN) break; if (dist2(q[0], q[1], x, z) > r2) continue; _twP.set(q[0], 0.24, q[1]); _twS.setScalar(pulse); _twM.compose(_twP, _twQ, _twS); twDots.setMatrixAt(n++, _twM); }
  twDots.count = n; twDots.instanceMatrix.needsUpdate = true; twDots.visible = n > 0; return n; }
const _updateIndicatorsTG = updateIndicators;
updateIndicators = function () {
  if (G.state === 'play' && G.mode === 'build' && !G.buildType) G.buildType = twLast();   // 進入建造就直接拿著上次蓋的那一種
  if (G.buildType && !TOWERS[G.buildType]) G.buildType = null;
  _updateIndicatorsTG(); twDots.visible = false; G.twCover = -1; if (G.state !== 'play') return;
  if (G.mode === 'build' && G.buildType && ghost.visible) { twDots.material.color.set(TOWERS[G.buildType].heal ? 0x70ff9a : 0xffe14a); G.twCover = twCover(ghost.position.x, ghost.position.z, TOWERS[G.buildType].range); }
  else if (G.mode !== 'build' && G.sel && G.sel.alive && G.sel.kind === 'tower') { twDots.material.color.set(G.sel.td.heal ? 0x70ff9a : 0xffe14a); twCover(G.sel.x, G.sel.z, G.sel.range); } };

// ---------- 手機上點塔：塔在畫面上是一根細長的柱子，照「整根柱子」來判定，點到塔身任何一段都算 ----------
const _twV = new THREE.Vector3();
function twScreen(x, y, z) { _twV.set(x, y, z).project(camera); return _twV.z > 1 ? null : [(_twV.x + 1) / 2 * innerWidth, (1 - _twV.y) / 2 * innerHeight]; }
function twPick(mx, my, pad) { let best = null, bd = pad;
  for (const t of towers) { if (!t.alive) continue; const a = twScreen(t.x, 0, t.z), b = twScreen(t.x, t.height + 1, t.z); if (!a || !b) continue;
    const wide = Math.abs(b[1] - a[1]) * 0.22, dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1, k = clamp(((mx - a[0]) * dx + (my - a[1]) * dy) / l2, 0, 1), d = Math.hypot(mx - a[0] - dx * k, my - a[1] - dy * k) - wide;
    if (d < bd) { bd = d; best = t; } }
  return best; }

// ---------- 塔防欄（物品欄旁邊多兩格）----------
(function () {
  const st = document.createElement('style');
  st.textContent = `#inv{grid-template-columns:repeat(3,56px) 56px}
#inv .tslot{grid-column:4;border-color:#3f8f6a;background:#08120d;margin-left:3px}#inv .tslot.t0{grid-row:2}#inv .tslot.t1{grid-row:3}
#inv .tslot .k{color:#7fe0b0}#inv .tslot.empty{font-size:20px;color:#2f6a50}
body.mobile #inv .tslot{margin-left:0;border-color:#3f8f6a}
#shopP .tgbox{grid-column:1/-1;font-size:13px;color:#cfeedd;background:rgba(20,50,36,.5);border:1px solid #3f8f6a;border-radius:6px;padding:8px 10px;line-height:1.7}
#shopP .tgbox button{font:inherit;color:#f3e2b3;background:linear-gradient(#4a3a22,#261c0c);border:1px solid #a88a45;border-radius:5px;padding:3px 10px;margin:2px 6px 2px 0;cursor:pointer}`;
  document.head.appendChild(st);
  const inv = $('inv'), els = [0, 1].map(i => { const el = document.createElement('div'); el.className = 'slot tslot t' + i;
    el.addEventListener('contextmenu', e => { e.preventDefault(); if (!G.tgear || !G.tgear[i]) return; if (nearShop(G.player)) twSell(i); else err(TR('要在萬界之心附近才能出售')); }); inv.appendChild(el); return el; });
  const _renderUITG = renderUI;
  renderUI = function () { _renderUITG(); if (!G.player || !G.tgear) return;
    els.forEach((el, i) => { const id = G.tgear[i], it = id && ITEMS[id], s = (it ? it.icon : '🗼') + TR('<span class="k">塔</span>'); el.classList.toggle('empty', !it); if (el._html !== s) { el.innerHTML = s; el._html = s; }
      el._tip = it ? TR`<h4>${it.name}</h4>${itemDesc(it)}<br><span class="c-d">塔防欄的裝備。在商店旁按右鍵可出售（${Math.round(fullCost(id) * 0.5)} 金幣）。</span>` : TR('<h4>塔防欄</h4>只能放塔防裝備，不佔一般的物品欄。到商店的「塔防裝備」分頁合成。'); }); };
  const _renderShopTG = renderShop;
  renderShop = function () { _renderShopTG(); if (shopTab !== 'tower' || !G.tgear) return; const box = $('shopP').querySelector('.items'); if (!box) return;
    const own = G.tgear.map((id, i) => id ? TR`<button data-tsell="${i}">${ITEMS[id].icon} ${ITEMS[id].name}　賣出 💰 ${Math.round(fullCost(id) * 0.5)}</button>` : '').join('');
    box.insertAdjacentHTML('afterbegin', TR`<div class="tgbox"><b>塔防欄（${G.tgear.filter(Boolean).length}/2）</b>　塔防裝備放在另外的兩格，不佔一般的物品欄；效果對場上所有防禦塔都有效，包含隊友蓋的。三件裡最多帶兩件。<br>${own || TR('<span class="c-d">目前兩格都是空的</span>')}</div>`);
    for (const el of box.querySelectorAll('.item')) if (G.tgear.includes(el.dataset.id)) { const nm = el.querySelector('.nm'); if (nm && !nm.querySelector('.own')) nm.insertAdjacentHTML('beforeend', TR('<span class="own">已裝備</span>')); } };
  $('shopP').addEventListener('click', e => { const b = e.target.closest('[data-tsell]'); if (!b) return; if (!nearShop(G.player)) return err(TR('要在萬界之心附近才能出售')); twSell(+b.dataset.tsell); renderShop(); });
})();
