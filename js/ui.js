'use strict';
// ================= 鏡頭 =================
const MOUSE = { x: innerWidth / 2, y: innerHeight / 2, inside: false }, KEYS = {};
// 鏡頭：yaw = 水平旋轉、pitch = 俯仰角。按住 Alt 拖曳滑鼠（或按住滑鼠中鍵拖曳）可調整，空白鍵恢復原始視角。
const CAM_DIST = Math.hypot(38, 27), CAM_PITCH0 = Math.atan2(38, 27), CAM_ZOOM0 = CAM.zoom, ROT = { on: false, x: 0, y: 0 };
CAM.yaw = 0; CAM.pitch = CAM_PITCH0;
function resetView() { CAM.yaw = 0; CAM.pitch = CAM_PITCH0; CAM.zoom = G.state === 'demo' ? 0.56 : CAM_ZOOM0; }
function updateCamera(dt) {
  if (G.state === 'play') {
    const sp = 55 * CAM.zoom * dt; let dx = 0, dz = 0;
    if (MOUSE.inside && !document.querySelector('.modal.on')) { if (MOUSE.x < 5) dx = -1; else if (MOUSE.x > innerWidth - 5) dx = 1; if (MOUSE.y < 5) dz = -1; else if (MOUSE.y > innerHeight - 5) dz = 1; }
    if (KEYS.ArrowLeft) dx = -1; if (KEYS.ArrowRight) dx = 1; if (KEYS.ArrowUp) dz = -1; if (KEYS.ArrowDown) dz = 1;
    if (ROT.on) dx = dz = 0;
    // 捲動方向跟著鏡頭的朝向走：畫面的「上」永遠是鏡頭正前方
    const sy = Math.sin(CAM.yaw), cy = Math.cos(CAM.yaw);
    CAM.x = clamp(CAM.x + (dx * cy + dz * sy) * sp, -MAP, MAP); CAM.z = clamp(CAM.z + (dz * cy - dx * sy) * sp, -MAP, MAP + 10);
  }
  const sh = G.shake, dist = CAM_DIST * CAM.zoom, cp = Math.cos(CAM.pitch), sy = Math.sin(CAM.yaw), cy = Math.cos(CAM.yaw);
  camera.position.set(CAM.x + sy * cp * dist + rand(-sh, sh), Math.sin(CAM.pitch) * dist + rand(-sh, sh), CAM.z + cy * cp * dist);
  camera.lookAt(CAM.x - sy * 2, 0, CAM.z - cy * 2);
  sun.position.set(CAM.x - 30, 70, CAM.z + 22); sun.target.position.set(CAM.x, 0, CAM.z);
}
const ray = new THREE.Raycaster(), mv2 = new THREE.Vector2(), gPlane = new THREE.Plane(V3(0, 1, 0), 0), gHit = V3();
function groundAt(mx, my) { mv2.set(mx / innerWidth * 2 - 1, -(my / innerHeight) * 2 + 1); ray.setFromCamera(mv2, camera); return ray.ray.intersectPlane(gPlane, gHit) ? { x: gHit.x, z: gHit.z } : null; }
function pickUnit(mx, my, filter) {
  let best = null, bd = 1e9;
  for (const u of units) { if (!u.alive || u.sx < 0 || (filter && !filter(u))) continue;
    const r = Math.max(22, u.radius * 26 / CAM.zoom), d = Math.hypot(u.sx - mx, (u.sy - my) * 0.7); if (d < r && d < bd) { bd = d; best = u; } }
  return best;
}

// ================= 指示器 =================
const indMat = c => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false });
const aoeRing = new THREE.Mesh(RING_GEO, indMat(0x7fffd0)), rangeRing = new THREE.Mesh(new THREE.RingGeometry(0.985, 1, 64), indMat(0xffffff)), selRing = new THREE.Mesh(RING_GEO, indMat(0x60ff80));
const ghost = new THREE.Mesh(GEO.taper, new THREE.MeshBasicMaterial({ color: 0x60ff80, transparent: true, opacity: 0.5 }));
for (const m of [aoeRing, rangeRing, selRing]) { m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m); }
ghost.scale.set(1.6, 4, 1.6); ghost.visible = false; scene.add(ghost);
function updateIndicators() {
  aoeRing.visible = rangeRing.visible = ghost.visible = selRing.visible = false;
  if (G.state !== 'play') return;
  const g = groundAt(MOUSE.x, MOUSE.y), h = G.player;
  if (G.mode === 'build' && !G.buildType) { aoeRing.visible = true; aoeRing.position.set(h.alive ? h.x : CORE_POS.x, 0.2, h.alive ? h.z : CORE_POS.z); aoeRing.scale.setScalar(BUILD_RANGE); }
  if (G.mode === 'build' && G.buildType && g) {
    const x = Math.round(g.x / 2) * 2, z = Math.round(g.z / 2) * 2, ok = canBuild(x, z) && G.gold >= TOWERS[G.buildType].cost && buildInRange(x, z);
    aoeRing.visible = true; aoeRing.position.set(h.alive ? h.x : CORE_POS.x, 0.2, h.alive ? h.z : CORE_POS.z); aoeRing.scale.setScalar(BUILD_RANGE);   // 可建造的範圍
    ghost.visible = rangeRing.visible = true; ghost.position.set(x, 2, z); ghost.material.color.set(ok ? 0x60ff80 : 0xff5040);
    rangeRing.position.set(x, 0.15, z); rangeRing.scale.setScalar(TOWERS[G.buildType].range);
  } else if (G.targeting && G.targeting.slot !== undefined && g && h.alive) {
    const sk = SK[slotSkill(h, G.targeting.slot)];
    rangeRing.visible = true; rangeRing.position.set(h.x, 0.15, h.z); rangeRing.scale.setScalar(sk.range);
    aoeRing.visible = true; aoeRing.position.set(g.x, 0.2, g.z); aoeRing.scale.setScalar(sk.aoe || 1.2);
  } else if (G.sel && G.sel.alive && G.sel !== h) {
    selRing.visible = true; selRing.position.set(G.sel.x, 0.12, G.sel.z); selRing.scale.setScalar(G.sel.radius + 0.6); selRing.material.color.set(G.sel.team === 'enemy' ? 0xff5040 : 0x60ff80);
    if (G.sel.kind === 'tower') { rangeRing.visible = true; rangeRing.position.set(G.sel.x, 0.15, G.sel.z); rangeRing.scale.setScalar(G.sel.range); }
  }
  renderer.domElement.style.cursor = (G.targeting || G.mode === 'build') ? 'crosshair' : 'default';
}

// ================= 指令 =================
function err(s) { if (s) { msg(s, 'sm bad'); sfx('err'); } }
function cancelModes() { G.targeting = null; G.mode = 'hero'; G.buildType = null; }
function pressSkill(slot) {
  const h = G.player, sid = slotSkill(h, slot); if (!sid) return err(TR('尚未擁有技能書技能'));
  if (!h.alive) return;
  if (slotLv(h, slot) <= 0) { if (!learn(h, slot)) err(TR('尚未學習這個技能')); return; }
  const sk = SK[sid];
  if (sk.target === 'none') { err(tryCast(h, slot, h.x, h.z)); return; }
  if (h.cds[slot] > 0) return err(TR('技能冷卻中'));
  if (h.mp < lvOf(sk.mana, slotLv(h, slot))) return err(TR('魔力不足'));
  G.mode = 'hero'; G.targeting = { slot };
}
function stopHero() { const h = G.player; h.order = null; h.target = null; h.channel = null; h.anchor = { x: h.x, z: h.z }; h.nextScan = G.t + 1; }
function toggleShop(force) { const m = $('shopM'); const on = force !== undefined ? force : !m.classList.contains('on'); m.classList.toggle('on', on); if (on) renderShop(); }
function togglePause() { if (G.state !== 'play') return; G.paused = !G.paused; $('btnPause').textContent = G.paused ? TR('▶ 繼續 (P)') : TR('⏸ 暫停 (P)'); if (G.paused) msg(TR('已暫停'), 'sm'); }
let CMD = [];
function skillTip(h, slot) {
  const sk = SK[slotSkill(h, slot)], L = slotLv(h, slot), sl = Math.max(1, L);
  let s = TR`<h4>${sk.name} <span class="c-d">[${'QWERD'[slot]}]</span></h4><span class="c-b">魔力 ${lvOf(sk.mana, sl)}</span>　冷卻 ${lvOf(sk.cd, sl)} 秒　${slot < 4 ? TR`等級 ${L}/${sk.max}` : TR('技能書')}<br>${sk.desc(sl)}`;
  const sn = h.sig ? sigSkillNotes(h.key)[slotSkill(h, slot)] : null;
  if (sn) s += TR`<br><span style="color:#ffd23e">【專屬武器強化】${sn.join('、')}</span>`;
  const sts = scStats(h, sk), st = sts[0];
  if (sts.length === 1) s += TR`<br><span style="color:${ATTR_COLOR[st]}">【${ATTR_NAME[st]}加成】目前 ${ATTR_NAME[st]} ${Math.round(h.attr[st])} → 此技能效果 +${Math.round((scMult(h, sk) - 1) * 100)}%（每點 +0.6%）</span>`;
  // 主＋副屬性一起算：兩項各算一半
  else if (sts.length) s += TR`<br><span style="color:${ATTR_COLOR[st]}">【${sts.map(k => ATTR_NAME[k]).join('＋')}加成】目前 ${sts.map(k => `${ATTR_NAME[k]} ${Math.round(h.attr[k])}`).join('、')} → 此技能效果 +${Math.round((scMult(h, sk) - 1) * 100)}%（兩項各每點 +0.3%）</span>`;
  if (slot < 4 && L > 0 && L < sk.max) s += TR`<br><span class="c-g">下一級：${sk.desc(L + 1)}</span>`;
  if (slot < 4 && L < sk.max) s += TR`<br><span class="c-d">${slot === 3 ? TR`需要英雄等級 ${6 + L * 5}` : TR`需要英雄等級 ${L * 2 + 1}`}（Ctrl+${'QWER'[slot]} 或點「＋」升級）</span>`;
  return s;
}
function cmdDefs() {
  const h = G.player, a = new Array(12).fill(null);
  if (G.mode === 'build') {
    Object.keys(TOWERS).forEach((k, i) => { const d = TOWERS[k];
      a[i] = { key: d.key, icon: d.icon, mn: d.cost, off: G.gold < d.cost, act: G.buildType === k, fn: () => { G.buildType = k; },
        tip: TR`<h4>${d.name} <span class="c-d">[${d.key}]</span></h4><span class="g">💰 ${d.cost}</span><br>攻擊 ${d.dmg}・射程 ${d.range}・攻擊間隔 ${d.int} 秒<br>${d.note}<br><span class="c-d">可升級 3 次，每級大幅提升傷害。只能蓋在英雄附近（青色圓圈內）。</span>` }; });
    a[11] = { key: 'Esc', icon: '↩️', tip: TR('<h4>取消建造</h4>'), fn: cancelModes }; return a;
  }
  const t = G.sel;
  if (t && t.kind === 'tower' && t.alive) {
    if (t.level < 4) a[0] = { key: 'U', icon: '⬆️', mn: upCost(t), off: G.gold < upCost(t), fn: () => upgradeTower(t), tip: TR`<h4>升級到 ${t.level + 1} 級 <span class="c-d">[U]</span></h4><span class="g">💰 ${upCost(t)}</span><br>攻擊 ${Math.round(t.dmg)} → ${Math.round(t.td.dmg * TOWER_MULT[t.level])}，射程 +1` };
    a[1] = { key: 'X', icon: sellArmed(t) ? '❗' : '💰', fn: () => sellAsk(t), tip: TR`<h4>出售 <span class="c-d">[X]</span></h4>退還 ${Math.round(t.invested * 0.6)} 金幣<br><span class="c-d">要按兩次才會賣出</span>` };
    a[11] = { key: 'Esc', icon: '↩️', tip: TR('<h4>回到英雄</h4>'), fn: () => { G.sel = h; } }; return a;
  }
  for (let i = 0; i < 4; i++) { const sk = SK[h.def.skills[i]], L = h.skillLv[i];
    a[i] = { key: 'QWER'[i], icon: sk.icon, lv: L + '/' + sk.max, mn: lvOf(sk.mana, Math.max(1, L)), cd: h.cds[i], cdMax: h.cdMax[i], off: L <= 0 || h.mp < lvOf(sk.mana, L) || !h.alive, plus: canLearn(h, i),
      act: G.targeting && G.targeting.slot === i, fn: () => pressSkill(i), plusFn: () => learn(h, i), tip: skillTip(h, i) }; }
  if (h.book) { const sk = SK[h.book]; a[4] = { key: 'D', icon: sk.icon, mn: sk.mana, cd: h.cds[4], cdMax: h.cdMax[4], off: h.mp < sk.mana || !h.alive, act: G.targeting && G.targeting.slot === 4, fn: () => pressSkill(4), tip: skillTip(h, 4) }; }
  else a[4] = { key: 'D', icon: '📚', off: true, fn: () => err(TR('尚未擁有技能書技能')), tip: TR('<h4>技能書欄位 <span class="c-d">[D]</span></h4>在商店購買「技能書」後，可在這裡多一個技能。') };
  a[5] = { key: 'B', icon: '🏗️', fn: () => { G.targeting = null; G.mode = 'build'; G.buildType = null; }, tip: TR`<h4>建造防禦塔 <span class="c-d">[B]</span></h4>花費金幣在道路旁建造防禦塔。只能蓋在英雄周圍 ${BUILD_RANGE} 距離內。` };
  a[6] = { key: 'G', icon: '🏪', fn: () => toggleShop(), tip: TR('<h4>商店 <span class="c-d">[G]</span></h4>購買裝備、技能書與合成神器。英雄需在萬界之心附近。') };
  a[8] = { key: 'A', icon: '⚔️', act: G.targeting && G.targeting.amove, fn: () => { G.targeting = { amove: true }; }, tip: TR('<h4>攻擊移動 <span class="c-d">[A]</span></h4>移動到目標地點，途中遇到敵人就攻擊。') };
  a[9] = { key: 'S', icon: '✋', fn: stopHero, tip: TR('<h4>停止 <span class="c-d">[S]</span></h4>') };
  a[10] = { key: 'H', icon: '🚩', fn: () => { stopHero(); h.order = { type: 'hold' }; }, tip: TR('<h4>原地駐守 <span class="c-d">[H]</span></h4>不追擊，只攻擊射程內的敵人。') };
  return a;
}
function renderCmd() {
  CMD = cmdDefs(); const box = $('cmd');
  CMD.forEach((c, i) => { const el = box.children[i];
    if (!c) { el.className = 'slot'; el.innerHTML = ''; el._html = ''; el.style.visibility = 'hidden'; el._tip = null; return; }
    el.style.visibility = ''; el.className = 'slot' + (c.off ? ' off' : '') + (c.act ? ' act' : ''); el._tip = c.tip;
    let s = c.icon + `<span class="k">${c.key}</span>`;
    if (c.lv) s += `<span class="lv">${c.lv}</span>`; if (c.mn) s += `<span class="mn">${c.mn}</span>`; if (c.badge) s += `<span class="bdg">${c.badge}</span>`;
    if (c.cd > 0) s += `<span class="cd" style="height:${clamp(c.cd / c.cdMax * 100, 0, 100)}%"></span><span class="cdt">${c.cd > 9.5 ? Math.ceil(c.cd) : c.cd.toFixed(1)}</span>`;
    if (c.plus) s += '<span class="plus">+</span>';
    if (el._html !== s) { el.innerHTML = s; el._html = s; } });
}
function unitInfoHtml(u) {
  const hpb = `<div class="bar2"><i style="width:${u.hp / u.maxHp * 100}%;background:${u.team === 'enemy' ? '#c0392b' : '#2e9e3e'}"></i><span>${Math.ceil(u.hp)} / ${Math.round(u.maxHp)}${u.shield > 0 ? ' (+' + Math.round(u.shield) + TR(' 護盾)') : ''}</span></div>`;
  if (u.kind === 'hero') {
    const d = u.def, need = xpNeed(u.level);
    return TR`<div class="port img pt-${u.key}" style="background-color:${d.color}"></div><div class="col"><h3>${d.name} <span style="font-size:13px;color:#9fd">Lv ${u.level}${u.level >= levelCap() ? TR('（上限）') : ''}　${d.role}</span>${u.alive ? '' : TR` <span class="c-r">復活 ${Math.ceil(u.respawnT)} 秒</span>`}</h3>
      ${hpb}<div class="bar2"><i style="width:${u.mp / u.maxMp * 100}%;background:#2a6fd0"></i><span>${Math.floor(u.mp)} / ${Math.round(u.maxMp)}</span></div>
      <div class="bar2" style="height:8px"><i style="width:${u.level >= levelCap() ? 100 : u.xp / need * 100}%;background:#b08ae0"></i></div>
      <div class="stats">${['str', 'agi', 'int'].map(k => `<span style="color:${ATTR_COLOR[k]}${u.def.pri === k ? ';font-weight:bold;text-decoration:underline' : ''}">${ATTR_NAME[k]} ${Math.round(u.attr[k])}${u.attrBonus[k] ? `<small style="opacity:.75">（${sgn(u.attrBonus[k])}）</small>` : ''}</span>`).join('')}</div><div class="stats"><span>⚔ 攻擊 ${Math.round(getDmg(u))}</span><span>🛡 護甲 ${getArmor(u).toFixed(1)}</span><span>⏱ 攻速 ${(1 / getAtkInt(u)).toFixed(2)}/秒${1 / getAtkInt(u) >= ATK_RATE_CAP - 0.01 ? TR('（上限）') : ''}</span><span>👟 移速 ${getSpeed(u).toFixed(1)}${u.kind === 'hero' && getSpeed(u) >= SPEED_CAP - 0.01 ? TR('（上限）') : ''}</span>${u.cdr ? TR`<span>⏳ 冷卻 -${Math.round(u.cdr * 100)}%</span>` : ''}${u.amp ? TR`<span>✨ 技能傷害 +${Math.round(u.amp * 100)}%</span>` : ''}${u.skillPts ? TR`<span style="color:#ffd23e">可用技能點 ${u.skillPts}</span>` : ''}${u.isPlayer ? '' : `<span>💰 ${u.gold}</span>`}</div></div>`;
  }
  if (u.kind === 'tower') return TR`<div class="port" style="background:#5a6a7a">${u.td.icon}</div><div class="col"><h3>${u.name} <span style="font-size:13px;color:#9fd">${u.level} 級</span></h3>${hpb}
    <div class="stats"><span>⚔ 攻擊 ${Math.round(u.dmg)}</span><span>🎯 射程 ${u.range}</span><span>⏱ 間隔 ${u.atkInt} 秒</span><span>🛡 護甲 ${u.armor}</span></div><div class="stats">${u.td.note}</div></div>`;
  if (u.kind === 'core') return TR`<div class="port" style="background:#1b9c8a">🌳</div><div class="col"><h3>萬界之心</h3>${hpb}<div class="stats">最後的世界樹。附近的英雄會快速恢復生命與魔力。它倒下就輸了。</div></div>`;
  return TR`<div class="port" style="background:${u.team === 'enemy' ? '#6a2a7a' : '#3a8ab0'}">${u.team === 'enemy' ? (u.boss ? '👹' : u.neutral ? '🐾' : '👾') : '🦊'}</div><div class="col"><h3>${u.name}${u.neutral ? TR` <span style="font-size:12px;color:#ffe9a8">野怪・掉落 ${MATS[u.drop].icon}${MATS[u.drop].name}${u.dropP < 1 ? TR('（機率）') : ''}</span>` : u.elite ? TR(' <span style="font-size:12px;color:#ffb060">菁英</span>') : ''}</h3>${hpb}
    <div class="stats"><span>⚔ 攻擊 ${Math.round(u.dmg)}</span><span>🛡 護甲 ${getArmor(u).toFixed(0)}</span><span>👟 移速 ${getSpeed(u).toFixed(1)}</span>${u.magicRes ? TR`<span>魔抗 ${Math.round(u.magicRes * 100)}%</span>` : ''}</div>${u.team === 'enemy' && ENEMIES[u.type] && ENEMIES[u.type].note ? `<div style="font-size:12px;color:#ffb0a0;margin-top:3px">${ENEMIES[u.type].note}</div>` : ''}</div>`;
}
function setHtml(el, s) { if (el._html !== s) { el.innerHTML = s; el._html = s; } }
function renderUI() {
  const h = G.player; if (!h) return;
  if (G.sel && !G.sel.alive && G.sel !== h && G.sel.kind !== 'hero') G.sel = h;
  $('gold').textContent = G.gold; $('wave').textContent = G.wave;
  $('waveMax').textContent = G.endless ? TR('（無限模式）') : ' / 30';
  const bn = $('btnNext'), hideN = G.endless || G.wave >= 30 || (typeof bossWaveHold === 'function' && bossWaveHold()); if ((bn.style.display === 'none') !== hideN) bn.style.display = hideN ? 'none' : '';
  if (G.wave >= 30 && !G.endless) setHtml($('nextBox'), TR('最終波！'));
  // 無限模式這一波還沒打完：顯示還剩幾隻（打完才開始倒數下一波）
  else if (G.endless && G.endlessWait) setHtml($('nextBox'), TR`⚔ 本波還剩 <b>${endlessLeft()}</b> 隻`); else { if (!$('timer')) { $('nextBox').innerHTML = TR('⏱ 下一波 <b id="timer">0</b> 秒<span id="nextInfo"></span>'); $('nextBox')._html = null; }
    $('timer').textContent = typeof bossWaveHold === 'function' && bossWaveHold() && G.waveTimer <= 0 ? '—' : Math.ceil(G.waveTimer);   // 首領波還沒清完、倒數已經到 0：顯示「—」表示在等
    const wc = waveComp(G.wave + 1); $('nextInfo').textContent = '（' + (wc.boss ? TR('首領：') + wc.boss.name : Object.keys(wc.c).filter(k => wc.c[k] > 0).map(k => ENEMIES[k].name).join('、')) + '）'; }
  $('coreFill').style.width = CORE.hp / CORE.maxHp * 100 + '%'; $('coreTxt').textContent = Math.ceil(CORE.hp);
  setHtml($('info'), unitInfoHtml(G.sel || h));
  renderCmd();
  const inv = $('inv');
  for (let i = 0; i < 6; i++) { const el = inv.children[i + 1], s = h.inv[i];
    if (!s) { setHtml(el, `<span class="k">${i + 1}</span>`); el._tip = null; continue; }
    const it = ITEMS[s.id], cd = it.cdLeft ? it.cdLeft(h) : 0;   // 有冷卻的裝備（例如不死鳥羽衣）：跟技能一樣蓋上陰影與剩餘秒數
    setHtml(el, it.icon + `<span class="k">${i + 1}</span>` + (it.stack ? `<span class="n">${s.n}</span>` : '') + (cd > 0 ? `<span class="cd" style="height:${clamp(cd / it.cdMax * 100, 0, 100)}%"></span><span class="cdt">${Math.ceil(cd)}</span>` : ''));
    el._tip = TR`<h4>${it.name}</h4>${itemDesc(it)}${cd > 0 ? TR`<br><b style="color:#ffb060">冷卻中：還要 ${Math.ceil(cd)} 秒</b>` : it.cdLeft ? TR('<br><b style="color:#8f8">已就緒</b>') : ''}<br><span class="c-d">${it.use ? TR('左鍵或數字鍵使用。') : ''}在商店旁按右鍵可出售（${Math.round(fullCost(s.id) * 0.5)} 金幣）。</span>${usedIn(s.id, h).length ? TR`<br><span style="color:#9fd">可以合成為：${usedIn(s.id, h).map(k => ITEMS[k].icon + ITEMS[k].name).join('、')}</span>` : ''}`; }
  const al = $('allies');
  G.heroes.forEach((a, i) => { const el = al.children[i];
    setHtml(el, `<div class="port img pt-${a.key}" style="background-color:${a.def.color};${a.alive ? '' : 'filter:grayscale(1) brightness(.6)'}">${a.alive ? '' : Math.ceil(a.respawnT)}</div><div class="bars"><div class="nm">${a.isPlayer ? '★ ' : a.roam ? '🧭 ' : ''}${a.def.name.split('·')[1]} Lv${a.level}${a.roam ? `<small style="color:#7fd0ff"> ${a.hunt ? TR('打野') : a.roamLane >= 0 ? TR('守') + TR('左中右')[a.roamLane] + TR('路') : TR('待命')}</small>` : ''}</div>
      <div class="mini"><i style="width:${a.hp / a.maxHp * 100}%;background:#3ecf4a"></i></div><div class="mini"><i style="width:${a.mp / a.maxMp * 100}%;background:#3d8bff"></i></div></div>`); });
  setHtml($('matsRow'), matsHtml(''));   // 物品欄底下這一列很窄：不用全形空白隔開，改由版面平均分配（素材種類變多也不會超出去）
  if ($('shopM').classList.contains('on') && G.gold !== renderShop.gold) renderShop();
}

// ================= 商店 =================
// 分頁順序：先是隨時會買的消耗品，再來三類基礎裝備，接著是要合成的（合成・神器 → 素材裝備 → 專屬武器），最後是書（技能書、冥淵之書）
const SHOP_TABS = [['use', TR('消耗品')], ['weapon', TR('武器')], ['armor', TR('防具')], ['acc', TR('飾品')], ['craft', TR('合成・神器')], ['mat', TR('素材裝備')], ['sig', TR('專屬武器')], ['book', TR('技能書')]];
// 技能書那一頁的固定順序：三本屬性書 → 每本技能書後面緊跟它的升級版
const BOOK_ORDER = ['tome_str', 'tome_agi', 'tome_int', 'book_blink', 'book_blink2', 'book_thunder', 'book_thunder2', 'book_drain', 'book_drain2'];
function shopSort(h, ids, tab) {
  if (tab === 'book') return ids.sort((a, b) => { const i = BOOK_ORDER.indexOf(a), j = BOOK_ORDER.indexOf(b); return (i < 0 ? 99 : i) - (j < 0 ? 99 : j); });
  if (tab === 'abyss') return ids.sort((a, b) => (ITEMS[a].abyss === h.key) - (ITEMS[b].abyss === h.key) || HERO_KEYS.indexOf(ITEMS[a].abyss) - HERO_KEYS.indexOf(ITEMS[b].abyss));   // 照英雄順序，自己那本（不能換）排最後
  if (tab === 'sig') return ids.sort((a, b) => (ITEMS[b].hero === h.key) - (ITEMS[a].hero === h.key));
  return ids.sort((a, b) => (ITEMS[a].tier || 1) - (ITEMS[b].tier || 1) || fullCost(a) - fullCost(b));   // 其他分頁：先照階級、再照價格由低到高
}
const matsHtml = (sep = '　') => Object.keys(MATS).map(k => `<span title="${MATS[k].name}：${MATS[k].from}">${MATS[k].icon} ${G.mats[k] || 0}</span>`).join(sep);
// 這件裝備是哪些更高階裝備的材料（別人的專屬武器不列）
const usedIn = (id, h) => Object.keys(ITEMS).filter(k => ITEMS[k].comps && ITEMS[k].comps.includes(id) && (!ITEMS[k].hero || ITEMS[k].hero === h.key));
// 合成樹：逐層列出材料；已持有的標成綠色，沒有的顯示單價，材料本身若也是合成品就再往下展開
function compTree(h, id, reserved) {
  const it = ITEMS[id]; let s = '';
  for (const c of it.comps) { const ci = ITEMS[c], slot = h.inv.findIndex((v, i) => v && v.id === c && !reserved.has(i)), own = slot >= 0; if (own) reserved.add(slot);
    s += `<span class="cc${own ? ' ok' : ''}">${ci.icon}${ci.name}${own ? ' ✓' : ci.comps ? '' : ' 💰' + ci.cost}</span>`;
    if (!own && ci.comps) s += `<span class="sub">（${compTree(h, c, reserved)}）</span>`; }
  if (it.mats) for (const m in it.mats) { const ok = (G.mats[m] || 0) >= it.mats[m]; s += TR`<span class="cc${ok ? ' ok' : ' bad'}" title="來源：${MATS[m].from}">${MATS[m].icon}${MATS[m].name} ${G.mats[m] || 0}/${it.mats[m]}</span>`; }
  if (it.recipe) s += TR`<span class="cc rc2">📜配方 💰${it.recipe}</span>`;
  return s;
}
let shopTab = 'weapon';
function renderShop() {
  const h = G.player; renderShop.gold = G.gold;
  let s = TR`<div style="display:flex;align-items:center"><h2 style="flex:1">🏪 兩界行商</h2><span class="g" style="color:#ffd23e;font-size:18px;margin-right:16px">💰 ${G.gold}</span><button class="gbtn" id="shopX">關閉 (G)</button></div>`;
  s += TR`<div style="font-size:12px;color:#c9b98a;margin-top:2px">你的主屬性是 <b style="color:${ATTR_COLOR[h.def.pri]}">${ATTR_NAME[h.def.pri]}</b>（每點 +${ATTR_K.dmg[h.def.pri]} 攻擊力）。力量：每點 +20 生命　敏捷：每點 +0.3% 移速（上限 ${SPEED_CAP}）與 +0.5% 攻速（上限每秒 ${ATK_RATE_CAP} 下）　智力：每點 +12 魔力。技能吃哪項屬性，滑鼠移到技能上可查看。★ = 含有主屬性的裝備</div>`;
  if (!nearShop(h)) s += TR`<div class="c-r" style="margin-top:4px">⚠ 英雄需要回到萬界之心附近才能購買（可使用回城卷軸）。</div>`;
  s += '<div class="tabs">' + SHOP_TABS.map(t => `<div class="tab${t[0] === shopTab ? ' on' : ''}" data-tab="${t[0]}">${t[1]}</div>`).join('') + '</div><div class="items">';
  if (shopTab !== 'mat' && shopTab !== 'sig' && shopTab !== 'book' && shopTab !== 'abyss') s += TR`<div style="grid-column:1/-1;font-size:13px;color:#e9dcb0">持有素材：${matsHtml()}</div>`;   // 每一頁最上面都看得到手上的素材
  if (shopTab === 'mat' || shopTab === 'sig' || shopTab === 'book' || shopTab === 'abyss') s += TR`<div style="grid-column:1/-1;font-size:13px;color:#e9dcb0">持有素材：${matsHtml()}<br><span class="c-d">${Object.keys(MATS).map(k => MATS[k].icon + MATS[k].name + '＝' + MATS[k].from).join('　')}。野怪被打倒後過一段時間會重生。</span></div>`;
  const ids = Object.keys(ITEMS).filter(id => ITEMS[id].cat === shopTab && (!ITEMS[id].hero || ITEMS[id].hero === h.key)).filter(id => shopTab !== 'abyss' || !(SK[h.book] && SK[h.book].abyss) || ITEMS[id].book === h.book); shopSort(h, ids, shopTab);   // 這一局已經有冥淵之書：只列出那一本（拿來升級）
  if (shopTab === 'abyss' && SK[h.book] && SK[h.book].abyss) s += TR`<div style="grid-column:1/-1;font-size:13px;color:#bfeeff">這一局已經學會 ${SK[h.book].name}（等級 ${h.abLv || 1}/4），只能繼續升級這一本。</div>`;
  for (const id of ids) { const it = ITEMS[id];
    const cost = costToBuild(h, id, new Set()), full = fullCost(id), other = it.hero && it.hero !== h.key, lack = it.mats && Object.keys(it.mats).some(m => (G.mats[m] || 0) < it.mats[m]);
    const have = h.inv.some(v => v && v.id === id) && !it.stack, ups = usedIn(id, h);
    s += `<div class="item t${it.tier || 1}${G.gold < cost || other || lack ? ' no' : ''}" data-id="${id}" style="${other ? 'opacity:.45' : ''}"><div class="ic">${it.icon}</div><div><div class="nm">${it.stats && it.stats[h.def.pri] > 0 ? TR('<span title="含有你的主屬性" style="color:#ffd23e">★</span> ') : ''}${it.name}${it.hero ? TR`<span style="font-size:11px;color:#ffb060"> ${HEROES[it.hero].name.split('·')[1]}專屬</span>` : it.tier ? `<span style="font-size:11px;color:#999"> ${it.tier === 3 ? TR('神器') : TR('二階')}</span>` : ''}${have ? TR('<span class="own">已持有</span>') : ''}</div>
      <div class="cost">💰 ${cost}${cost < full ? ` <span class="c-d" style="text-decoration:line-through">${full}</span>` : ''}</div><div>${itemDesc(it)}</div>
      ${it.comps ? TR`<div class="tree"><div class="tl">合成材料（綠色＝已持有，會自動扣抵）</div>${compTree(h, id, new Set())}</div>` : ''}
      ${ups.length ? TR`<div class="tree up"><div class="tl">可以合成為</div>${ups.map(k => `<span class="cc go" title="${ITEMS[k].name}：${itemDesc(ITEMS[k]).replace(/<[^>]+>/g, ' ').replace(/"/g, '')}">${ITEMS[k].icon}${ITEMS[k].name}</span>`).join('')}</div>` : ''}</div></div>`; }
  s += '</div>'; $('shopP').innerHTML = s;
}
$('shopP').addEventListener('click', e => {
  const tab = e.target.closest('.tab'), item = e.target.closest('.item');
  if (e.target.id === 'shopX') return toggleShop(false);
  if (tab) { shopTab = tab.dataset.tab; renderShop(); $('shopP').scrollTop = 0; }   // 換分頁一律回到最上面，否則會停在上一頁捲到的位置
  if (item) { const h = G.player; if (!nearShop(h)) return err(TR('英雄需要回到萬界之心附近才能購買'));
    const r = buyItem(h, item.dataset.id); if (r) err(r); else { sfx('coin'); renderShop(); } }
});

// ================= 小地圖 =================
const mini = $('mini'), mctx = mini.getContext('2d'), MS = 184, miniBg = document.createElement('canvas'); miniBg.width = miniBg.height = MS;
miniBg.getContext('2d').drawImage(tcv, 0, 0, MS, MS);
const W2M = v => (v + MAP) / (2 * MAP) * MS;
function renderMini() {
  mctx.drawImage(miniBg, 0, 0);
  for (const u of units) { const x = W2M(u.x), y = W2M(u.z);
    if (u.neutral) continue;
    if (u.team === 'enemy') { mctx.fillStyle = u.boss ? '#ff2040' : u.elite ? '#ff9020' : '#ff5a4a'; const s = u.boss ? 7 : u.elite ? 5 : 3; mctx.fillRect(x - s / 2, y - s / 2, s, s); }
    else if (u.kind === 'tower') { mctx.fillStyle = '#7fd0ff'; mctx.fillRect(x - 2, y - 2, 4, 4); }
    else if (u.kind === 'hero') { mctx.fillStyle = u.isPlayer ? '#ffe030' : '#50ff70'; mctx.beginPath(); mctx.arc(x, y, u.isPlayer ? 4.5 : 3.5, 0, 7); mctx.fill(); mctx.strokeStyle = '#000'; mctx.lineWidth = 1; mctx.stroke(); }
    else if (u.kind === 'core') { mctx.fillStyle = '#6ff5d8'; mctx.beginPath(); mctx.arc(x, y, 6, 0, 7); mctx.fill(); } }
  for (const c of CAMPS) { const x = W2M(c.x), y = W2M(c.z); mctx.fillStyle = c.alive ? CAMP_TYPES[c.type].color : 'rgba(255,255,255,.25)'; mctx.beginPath(); mctx.moveTo(x, y - 5); mctx.lineTo(x + 5, y); mctx.lineTo(x, y + 5); mctx.lineTo(x - 5, y); mctx.closePath(); mctx.fill(); mctx.strokeStyle = '#000'; mctx.lineWidth = 1; mctx.stroke(); }
  const cs = [[0, 42], [innerWidth, 42], [innerWidth, innerHeight - 200], [0, innerHeight - 200]].map(c => groundAt(c[0], c[1]));
  if (cs.every(Boolean)) { mctx.strokeStyle = '#fff'; mctx.lineWidth = 1; mctx.beginPath(); cs.forEach((c, i) => i ? mctx.lineTo(W2M(c.x), W2M(c.z)) : mctx.moveTo(W2M(c.x), W2M(c.z))); mctx.closePath(); mctx.stroke(); }
}
function miniEvt(e) { const r = mini.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 * MAP - MAP, z = (e.clientY - r.top) / r.height * 2 * MAP - MAP;
  if (e.button === 2 || e.type === 'contextmenu') { e.preventDefault(); const h = G.player; if (h.alive) { h.order = { type: 'move', x, z }; h.channel = null; } }
  else if (e.buttons & 1 || e.type === 'mousedown') { CAM.x = x; CAM.z = z + 4; } }
mini.addEventListener('mousedown', miniEvt); mini.addEventListener('mousemove', e => { if (e.buttons & 1) miniEvt(e); }); mini.addEventListener('contextmenu', e => e.preventDefault());

// ================= 輸入 =================
const cv = renderer.domElement;
addEventListener('mouseup', () => { ROT.on = false; });
addEventListener('mousemove', e => { MOUSE.x = e.clientX; MOUSE.y = e.clientY; MOUSE.inside = true;
  if (ROT.on) { if (!(e.buttons & 5)) ROT.on = false; else { CAM.yaw -= (e.clientX - ROT.x) * 0.006; CAM.pitch = clamp(CAM.pitch + (e.clientY - ROT.y) * 0.004, 0.35, 1.5); ROT.x = e.clientX; ROT.y = e.clientY; } }
  let t = e.target; while (t && !t._tip) t = t.parentElement; const tip = $('tip');
  if (t) { if (tip._src !== t._tip) { tip.innerHTML = t._tip; tip._src = t._tip; } tip.style.display = 'block'; tip.style.left = Math.min(e.clientX + 14, innerWidth - 345) + 'px'; tip.style.top = Math.max(50, e.clientY - tip.offsetHeight - 14) + 'px'; } else tip.style.display = 'none'; });
document.addEventListener('mouseleave', () => MOUSE.inside = false);
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('mousedown', e => {
  if (e.altKey || e.button === 1) { e.preventDefault(); ROT.on = true; ROT.x = e.clientX; ROT.y = e.clientY; return; }
  if (G.state !== 'play') return; initAudio();
  const h = G.player, g = groundAt(e.clientX, e.clientY); if (!g) return;
  if (e.button === 0) {
    if (G.mode === 'build') { const bx = Math.round(g.x / 2) * 2, bz = Math.round(g.z / 2) * 2; if (G.buildType && !buildInRange(bx, bz)) { err(TR`離英雄太遠了，只能蓋在 ${BUILD_RANGE} 距離內（青色圓圈內）`); return; }
      if (G.buildType) placeTower(G.buildType, bx, bz); return; }   // 可以連續蓋，按右鍵或 Esc 結束
    if (G.targeting) { const tg = G.targeting; G.targeting = null; if (!h.alive) return;
      if (tg.amove) { h.order = { type: 'amove', x: g.x, z: g.z }; h.channel = null; fxRing(g.x, g.z, 1.5, 0xff5040, 0.4, 0.15, 1); }
      else { const en = pickUnit(e.clientX, e.clientY, isFoe); err(tryCast(h, tg.slot, en ? en.x : g.x, en ? en.z : g.z)); }
      return; }
    const u = pickUnit(e.clientX, e.clientY);
    if (!u && dist2(g.x, g.z, SHOP_POS.x, SHOP_POS.z) < 16) return toggleShop(true);
    G.sel = u || h;
  } else if (e.button === 2) {
    if (G.targeting || G.mode === 'build') return cancelModes();
    if (!h.alive) return; G.sel = h; h.channel = null;
    const en = pickUnit(e.clientX, e.clientY, isFoe);
    if (en) { h.order = { type: 'attack', target: en }; fxRing(en.x, en.z, en.radius + 1, 0xff5040, 0.4, 0.15, 1); }
    else { h.order = { type: 'move', x: clamp(g.x, -MAP + 2, MAP - 2), z: clamp(g.z, -MAP + 2, MAP - 2) }; fxRing(g.x, g.z, 1.2, 0x60ff80, 0.4, 0.15, 1); }
  }
});
cv.addEventListener('wheel', e => { CAM.zoom = clamp(CAM.zoom * (e.deltaY > 0 ? 1.1 : 0.9), 0.45, 1.7); e.preventDefault(); }, { passive: false });
addEventListener('keydown', e => {
  KEYS[e.code] = true;
  if (e.code === 'AltLeft' || e.code === 'AltRight') e.preventDefault();   // 不讓 Alt 把焦點帶到瀏覽器選單
  if (e.code === 'Space' && G.state === 'demo') { e.preventDefault(); resetView(); return; }
  if (G.state !== 'play') return;
  const c = e.code, k = c.startsWith('Key') ? c.slice(3) : c === 'Escape' ? 'Esc' : c;
  if (c.startsWith('Arrow') || c === 'Space' || c === 'Tab') e.preventDefault();
  if (e.repeat) return;
  if (k === 'Esc') { if ($('helpM').classList.contains('on')) return $('helpM').classList.remove('on'); if ($('shopM').classList.contains('on')) return toggleShop(false); if (G.targeting || G.mode === 'build') return cancelModes(); if (G.sel !== G.player) { G.sel = G.player; return; } return; }
  if (k === 'G') return toggleShop(); if (k === 'P') return togglePause(); if (k === 'N') return callNextWave();
  if (k === 'Space') { const h = G.player; resetView(); CAM.x = h.alive ? h.x : CORE_POS.x; CAM.z = (h.alive ? h.z : CORE_POS.z) + 3; G.sel = h; return; }
  if ($('shopM').classList.contains('on') || G.paused) return;
  if (/^Digit[1-6]$/.test(c)) return useItem(G.player, +c[5] - 1);
  if (e.ctrlKey && 'QWER'.includes(k) && k.length === 1) { e.preventDefault(); if (!learn(G.player, 'QWER'.indexOf(k))) err(TR('現在無法升級這個技能')); return; }
  const cmd = CMD.find(x => x && x.key === k); if (cmd) { cmd.fn(); renderCmd(); return; }
  if (G.sel && G.sel.kind === 'tower') { const hc = { Q: 0, W: 1, E: 2, R: 3, D: 4 }[k]; if (hc !== undefined) pressSkill(hc); if (k === 'B') { G.sel = G.player; G.mode = 'build'; } }
});
addEventListener('keyup', e => { KEYS[e.code] = false; if (e.code === 'AltLeft' || e.code === 'AltRight') e.preventDefault(); });
addEventListener('blur', () => { for (const k in KEYS) KEYS[k] = false; MOUSE.inside = false; });
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
$('btnNext').onclick = callNextWave; $('btnShop').onclick = () => toggleShop(); $('btnPause').onclick = togglePause;
$('btnSpeed').onclick = () => { G.speed = G.speed === 1 ? 2 : G.speed === 2 ? 3 : 1; $('btnSpeed').textContent = TR('速度 x') + G.speed; };
$('btnFx').onclick = () => { cycleFxDim(); }; fxDimLabel();
$('btnBgm').onclick = () => { const v = BGM.vol > 0.7 ? 0 : BGM.vol > 0.45 ? 1 : BGM.vol > 0.2 ? 0.6 : 0.3; BGM.setVol(v); bgmLabel(); if (!BGM.count()) msg(TR('bgm 資料夾裡還沒有音樂檔'), 'sm'); };
function bgmLabel() { $('btnBgm').textContent = BGM.vol <= 0 ? TR('🔇 音樂') : TR('🎵 音樂 ') + Math.round(BGM.vol * 100) + '%'; } bgmLabel();
$('btnHelp').onclick = () => $('helpM').classList.add('on'); $('helpClose').onclick = () => $('helpM').classList.remove('on');
for (const b of document.querySelectorAll('#top button')) b.addEventListener('mousedown', e => e.preventDefault());

// ================= 英雄頭像：用模型即時算圖 =================
const HERO_IMG = {}, HERO_BIG = {}, HERO_FACE = {};
function makePortraits() {
  const W = 320, H = 300, sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, W / H, 0.1, 50), pr = renderer.getPixelRatio();
  sc.add(new THREE.HemisphereLight(0xffffff, 0x554466, 0.75));
  const key = new THREE.DirectionalLight(0xfff0d8, 1.3); key.position.set(2.5, 4, 4); sc.add(key);
  const rim = new THREE.DirectionalLight(0x88b8ff, 0.9); rim.position.set(-3, 3, -4); sc.add(rim);
  cam.position.set(0, 1.9, 6.6); cam.lookAt(0, 1.45, 0);
  const face = new THREE.PerspectiveCamera(30, 1, 0.1, 50); face.position.set(0, 1.85, 3.3);
  const big = new THREE.PerspectiveCamera(27, 1, 0.1, 50); big.position.set(0, 1.75, 6.5); big.lookAt(0, 1.08, 0);
  // 台座（石座＋金邊）與從背後打的代表色光
  const ped = new THREE.Group(), stone = new THREE.MeshStandardMaterial({ color: 0x2a2634, roughness: 0.75, metalness: 0.2 }), gold = new THREE.MeshStandardMaterial({ color: 0xe3b961, emissive: 0x6a4a10, roughness: 0.35, metalness: 0.8 });
  const p1 = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.68, 0.2, 56), stone); p1.position.y = -0.1; const p2 = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.035, 10, 72), gold); p2.rotation.x = Math.PI / 2; p2.position.y = 0.005;
  const p3 = new THREE.Mesh(new THREE.CylinderGeometry(1.86, 2.0, 0.14, 56), stone); p3.position.y = -0.27; const p4 = new THREE.Mesh(new THREE.TorusGeometry(1.86, 0.025, 10, 72), gold); p4.rotation.x = Math.PI / 2; p4.position.y = -0.2;
  ped.add(p1, p2, p3, p4); ped.visible = false; sc.add(ped);
  const halo = new THREE.PointLight(0xffffff, 0, 14, 2); halo.position.set(0, 2.2, -3.2); sc.add(halo);
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  let css = '';
  for (const k of HERO_KEYS) { const c = heroModel(k); c.root.rotation.y = 0.5; c.root.traverse(o => { o.castShadow = false; }); c.mixer.update(0.5); sc.add(c.root);
    sc.background = new THREE.Color(HEROES[k].color).multiplyScalar(0.45); sc.fog = null;
    renderer.render(sc, cam); HERO_IMG[k] = renderer.domElement.toDataURL('image/jpeg', 0.9);
    // 圓形頭像另外對著臉拍一張正方形特寫
    renderer.setSize(160, 160, false); face.lookAt(0, 1.78, 0); c.root.rotation.y = 0.3;
    renderer.render(sc, face); css += `.pt-${k}{background-image:url(${renderer.domElement.toDataURL('image/jpeg', 0.9)})}
`;
    // 選單用：深色底的頭像，以及站在台座上的全身像（背景壓暗、只留一點英雄代表色）
    const tint = new THREE.Color(HEROES[k].color);
    sc.background = tint.clone().multiplyScalar(0.2).add(new THREE.Color(0x0d0b16)); renderer.setSize(240, 280, false); face.aspect = 240 / 280; face.updateProjectionMatrix(); face.position.set(0, 1.8, 3.9); face.lookAt(0, 1.62, 0); c.root.rotation.y = 0.32;
    renderer.render(sc, face); HERO_FACE[k] = renderer.domElement.toDataURL('image/jpeg', 0.9); face.aspect = 1; face.updateProjectionMatrix(); face.position.set(0, 1.85, 3.3);
    sc.background = tint.clone().multiplyScalar(0.1).add(new THREE.Color(0x0a0913)); ped.visible = true; halo.color.copy(tint); halo.intensity = 1.6;
    renderer.setSize(900, 900, false); c.root.rotation.y = 0.42; renderer.render(sc, big); HERO_BIG[k] = renderer.domElement.toDataURL('image/jpeg', 0.93); ped.visible = false; halo.intensity = 0;
    renderer.setSize(W, H, false); sc.remove(c.root); }
  renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight);
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
}

// ================= 建立 UI 元件 =================
(function buildUI() {
  const cmd = $('cmd');
  for (let i = 0; i < 12; i++) { const el = document.createElement('div'); el.className = 'slot';
    el.addEventListener('mousedown', e => { const c = CMD[i]; if (!c || e.button) return; initAudio(); if (e.target.classList.contains('plus') && c.plusFn) c.plusFn(); else c.fn(); renderCmd(); }); cmd.appendChild(el); }
  const inv = $('inv'); inv.innerHTML = TR('<div class="ttl">物品欄</div>');
  for (let i = 0; i < 6; i++) { const el = document.createElement('div'); el.className = 'slot';
    el.addEventListener('mousedown', e => { if (e.button === 0) useItem(G.player, i); });
    el.addEventListener('contextmenu', e => { e.preventDefault(); if (!G.player.inv[i]) return; if (nearShop(G.player)) sellItem(G.player, i); else err(TR('要在萬界之心附近才能出售')); }); inv.appendChild(el); }
  const mr = document.createElement('div'); mr.id = 'matsRow'; mr.className = 'mats'; inv.appendChild(mr);
  const al = $('allies');
  for (let i = 0; i < 6; i++) { const el = document.createElement('div'); el.className = 'ally'; el.onclick = () => { const a = G.heroes[i]; if (!a) return; G.sel = a; if (a.alive) { CAM.x = a.x; CAM.z = a.z + 3; } }; al.appendChild(el); }
  // 主選單。第一頁：繼續遊戲＋難度（按確認進下一頁）。第二頁：編組隊伍——左邊英雄名冊、中間舞台、右邊資料、下方隊伍列
  let diff = 'normal', active = 0, view = 'knight', awOn = false, tab = 'sk';
  const SLOTS = [{ name: TR('玩家角色'), me: true }, { name: TR('中路隊友') }, { name: TR('左路隊友') }, { name: TR('右路隊友') }, { name: TR('一號輔助位') }, { name: TR('二號輔助位') }];
  const sel = ['knight', null, null, null, null, null];   // null = 隨機（開始時才抽，不會跟已選的重複）
  const nSlot = () => 4 + (DIFF[diff].extra || 0), F = { realm: '', pri: '', role: '', q: '' };
  const HARD = { knight: 1, sword: 2, mage: 2, fox: 2, berserk: 1, ranger: 1, ninja: 3, monk: 2, necro: 3, paladin: 2, engineer: 3, taoist: 2, ignis: 3, duqu: 2, ragnar: 2, jiuyu: 3, rosetta: 3, suyan: 3 };   // 上手難度（沒列到的當 2）
  const nm = k => HEROES[k].name.split('·'), slotOf = k => sel.findIndex((v, i) => v === k && i < nSlot());
  const DNOTE = { normal: TR('敵人為標準強度。<br>你＋中、左、右路各一位電腦隊友。'), hard: TR('敵人的生命與傷害提高。<br>多一位輔助位隊友，隨機常駐左路或右路。'), hell: TR('敵人大幅強化。<br>多兩位輔助位隊友，左、右路各一位。'), abyss: TR('首領換成英雄的倒影：首領波三條路各有一位，敵人也更多。<br>多兩位輔助位隊友，左、右路各一位。'), drama: TR('整局是一齣戲：每 5 波抽三張劇本卡選一張，後段還有強制的意外。<br>首領全是戲班的角色，最後由提線魔偶登場。') };
  const dLocked = k => { if (!DIFF[k].need) return false; try { return !(JSON.parse(localStorage.getItem('sj_clear') || '{}') || {})[DIFF[k].need]; } catch (e) { return true; } };   // 這裡比 LS（meta.js）早載入，直接讀
  // --- 第一頁：難度（點選只是選取，按「確認」才進下一頁）---
  const dr = $('diffRow'), mn = $('menu');
  Object.keys(DIFF).forEach(k => { const el = document.createElement('div'); el.className = 'dcard'; el.dataset.k = k;
    el.innerHTML = TR`<div class="pips">${Object.keys(DIFF).map((_, i) => `<i class="${i <= Object.keys(DIFF).indexOf(k) ? 'f' : ''}"></i>`).join('')}</div><b>${DIFF[k].name}</b><div class="dn">出戰<u>${4 + (DIFF[k].extra || 0)}</u>人</div><p>${DNOTE[k] || ''}</p>` + (dLocked(k) ? TR`<p class="dlock">🔒 通關「${DIFF[DIFF[k].need].name}」難度（第 30 波）後開放</p>` : '');
    if (dLocked(k)) el.classList.add('lock');
    if (DIFF[k].name.length >= 4) el.classList.add('long');   // 四個字以上的難度名稱：字縮小一點、字距收窄，才不會斷行
    el.onclick = () => { if (dLocked(k)) return; diff = k; if (active >= nSlot()) active = 0; draw(); }; el.ondblclick = () => $('diffOk').click(); dr.appendChild(el); });
  $('diffOk').onclick = () => { mn.dataset.pg = 'b'; mn.scrollTop = 0; draw(); };
  // --- 隊伍列 ---
  const team = $('team');
  SLOTS.forEach((sl, i) => { const el = document.createElement('div'); el.className = 'ts' + (sl.me ? ' me' : '');
    el.onclick = e => { if (e.target.classList.contains('tsr')) { sel[i] = null; active = i; draw(); return; } active = i; if (sel[i]) view = sel[i]; draw(); }; team.appendChild(el); });
  $('rndAll').onclick = () => { for (let i = 1; i < 6; i++) sel[i] = null; draw(); };
  // 把英雄放進某個位置：同一位英雄只能出現一次，如果他原本在別的位置，那個位置改回隨機（玩家位置則換成另一位）
  const assign = (i, k) => { const old = slotOf(k); if (old >= 0 && old !== i) sel[old] = old === 0 ? (sel[i] || HERO_KEYS.find(x => x !== k && slotOf(x) < 0)) : null;
    sel[i] = k; view = k; sfx('ui_pick'); if (typeof VOICE !== 'undefined') { for (const o in VOICE.playing) { const p = VOICE.playing[o]; if (p && !p.paused) p.pause(); } VOICE.play(k, 'pick', 0, true); }
    let nx = -1; for (let j = 1; j < nSlot(); j++) { const q = (i + j) % nSlot(); if (!sel[q]) { nx = q; break; } } if (nx >= 0) active = nx; draw(); };
  // --- 篩選（選項從英雄資料自動產生，之後加新英雄會自己出現）---
  const realms = [...new Set(HERO_KEYS.map(k => HEROES[k].realm))], roles = [...new Set(HERO_KEYS.flatMap(k => HEROES[k].role.split('・')))];
  const fl = $('rfil'), fgrp = (label, key, opts) => TR`<div class="fg"><span>${label}</span><div class="fc"><div class="fchip" data-f="${key}" data-v="">全部</div>${opts.map(([v, t]) => `<div class="fchip" data-f="${key}" data-v="${v}">${t}</div>`).join('')}</div></div>`;
  fl.innerHTML = fgrp(TR('陣營'), 'realm', realms.map(r => [r, r])) + fgrp(TR('屬性'), 'pri', ['str', 'agi', 'int'].map(a => [a, ATTR_NAME[a]])) + fgrp(TR('定位'), 'role', roles.map(r => [r, r])) + TR`<div class="fg"><span>搜尋</span><input id="fq" placeholder="輸入名字或稱號"></div><div id="fcount"></div>`;
  fl.addEventListener('click', e => { const c = e.target.closest('.fchip'); if (!c) return; F[c.dataset.f] = c.dataset.v; drawGrid(); });
  $('fq').addEventListener('input', e => { F.q = e.target.value.trim(); drawGrid(); }); $('fq').addEventListener('keydown', e => e.stopPropagation());
  const pass = k => { const d = HEROES[k]; return (!F.realm || d.realm === F.realm) && (!F.pri || d.pri === F.pri) && (!F.role || d.role.split('・').includes(F.role)) && (!F.q || d.name.includes(F.q)); };
  // --- 英雄名冊 ---
  const grid = $('roster'), tiles = {}, NEW_HEROES = [];   // 名冊上加 NEW 標記的英雄（填英雄代號）。使用者 10/19 決定不放：改版間隔可能一個月，NEW 掛太久會很怪
  HERO_KEYS.forEach(k => { const d = HEROES[k], el = document.createElement('div'); el.className = 'rt'; tiles[k] = el; el.title = `${nm(k)[0]}・${d.role}`;
    el.innerHTML = `<div class="rf"></div><i style="background:${ATTR_COLOR[d.pri]}"></i><div class="rk"></div>${NEW_HEROES.includes(k) ? '<em class="rnew">NEW</em>' : ''}<b>${nm(k)[1]}</b>`;
    el.onclick = () => { view = k; draw(); }; el.ondblclick = () => assign(active, k); grid.appendChild(el); });
  function drawGrid() { let n = 0; for (const k of HERO_KEYS) { const ok = pass(k), t = tiles[k], si = slotOf(k); t.style.display = ok ? '' : 'none'; if (ok) n++;
      t.classList.toggle('view', k === view); t.classList.toggle('used', si >= 0); t.classList.toggle('mine', si === 0); t.querySelector('.rk').textContent = si < 0 ? '' : si === 0 ? TR('你') : SLOTS[si].name.replace(TR('隊友'), '').replace(TR('號輔助位'), TR('輔'));
      if (HERO_FACE[k]) t.querySelector('.rf').style.backgroundImage = `url(${HERO_FACE[k]})`; if (typeof pbTile === 'function') pbTile(t, k, diff); }
    fl.querySelectorAll('.fchip').forEach(c => c.classList.toggle('on', F[c.dataset.f] === c.dataset.v)); $('fcount').textContent = TR`顯示 ${n}／${HERO_KEYS.length} 位`; }
  // --- 中間舞台：大張站台像、直書名字、陣營印、介紹與選定按鈕 ---
  const st = $('stage'); let stKey = null;
  setTimeout(() => { for (const k of HERO_KEYS) new Image().src = 'assets/still/' + k + '.jpg'; }, 1500);   // 先把劇照都載好，切換時才不會滑進來一片黑
  // 英雄劇照（assets/still/<代號>.jpg）當展示區的底圖；STILL_FX＝英雄在劇照裡的水平位置（0 左～1 右），底圖被裁切時讓他留在畫面內
  const STILL_FY = { mage: 92, taoist: 88, sword: 72, engineer: 46, ranger: 60, necro: 56, knight: 34, berserk: 34 };   // 垂直位置（%）：手機版的展示區很扁，上下會被裁
  const STILL_UP = { mage: 17, duqu: 10, suyan: 20, rosetta: 12 };   // 電腦版把整張劇照往上推多少（%）：人物站得低、會被下方的介紹文字蓋住的用
  const STILL_FX = window.STILL_FX = { knight: 0.52, sword: 0.8, mage: 0.74, fox: 0.74, berserk: 0.56, ranger: 0.62, ninja: 0.58, monk: 0.68, necro: 0.62, paladin: 0.68, engineer: 1, taoist: 1, ignis: 0.62, duqu: 0.62, ragnar: 0.66, jiuyu: 0.66, rosetta: 0.5, suyan: 0.5, yanqiu: 0.6, noel: 0.56, hanyue: 0.64, barrett: 0.9 };
  function drawStage() { const k = view, d = HEROES[k], si = slotOf(k), done = si === active;
    if (stKey !== k || !st.querySelector('.simg').getAttribute('src')) { const prev = stKey !== k && st.querySelector('.sbg:not(.out)'), old = prev ? prev.getAttribute('style') : ''; stKey = k;
      st.innerHTML = `<div class="sbg" style="background-image:url(assets/still/${k}.jpg);background-position:${Math.round((STILL_FX[k] || 0.6) * 100)}% ${STILL_FY[k] || 42}%${STILL_UP[k] ? ';--up:' + STILL_UP[k] + '%' : ''}"></div>` + TR`<div class="glow" style="background:radial-gradient(circle,${d.color}66 0%,${d.color}22 34%,rgba(0,0,0,0) 62%)"></div><div class="ring"></div><img class="simg" src="${HERO_BIG[k] || ''}" alt="">
        <div class="vname"><b>${nm(k)[1]}</b><small>${nm(k)[0]}</small></div><div class="seal ${d.realm === TR('蒼玄') ? 'e' : 'w'}">${d.realm}</div>
        <div class="sinfo"><div class="chips">${d.role.split('・').map(r => `<span>${r}</span>`).join('')}<span style="color:${ATTR_COLOR[d.pri]};border-color:${ATTR_COLOR[d.pri]}">${ATTR_NAME[d.pri]}型</span></div><p>${d.desc}</p><div class="spb"></div>
        <div class="sbtn"><button id="hdPick"></button><button id="hdDemo">技能展示</button></div></div>`;
      // 換英雄時像投影片一樣往右滑：舊的劇照往右滑出去，新的從左邊滑進來
      if (old) { const o = document.createElement('div'); o.className = 'sbg out'; o.setAttribute('style', old); st.insertBefore(o, st.firstChild); st.querySelector('.sbg:not(.out)').classList.add('in'); setTimeout(() => o.remove(), 520); }
      $('hdPick').onclick = () => assign(active, view); $('hdDemo').onclick = () => demoStart(view); }
    { const sp = st.querySelector('.spb'); if (sp && typeof pbLine === 'function') sp.innerHTML = pbLine(k, diff); }
    const pb = $('hdPick'); pb.textContent = done ? TR('已在這個位置') : TR`選為${SLOTS[active].name}`; pb.classList.toggle('done', done); }
  // --- 右側資料：技能／能力／專屬武器 ---
  const info = $('hinfo');
  function drawInfo() { const k = view, d = HEROES[k], b = d.base, sg = ITEMS['sig_' + k], hasAW = typeof AW !== 'undefined';
    const bar = (label, v) => `<span>${label}</span><i><u style="width:${Math.round(Math.max(0.08, Math.min(1, v)) * 100)}%"></u></i>`;
    const body = tab === 'sk' ? `${hasAW ? TR`<label class="hawt"><input type="checkbox" id="awTog"${awOn ? ' checked' : ''}> 顯示覺醒後的效果（17 級、四招升滿後可選一招覺醒）</label>` : ''}${d.skills.map((s, i) => `<div class="s1"><div class="ic"><u>${'QWER'[i]}</u>${SK[s].icon}</div><div><b>${SK[s].name}</b>${SK[s].ult ? TR('<em>大招</em>') : ''}<p>${SK[s].desc(1)}</p>${awOn && hasAW && AW[s] ? TR`<p class="aw">覺醒「${AW[s].name}」：${AW[s].d(1)}</p>` : ''}</div></div>`).join('')}`
      : tab === 'st' ? `<div class="bars">${bar(TR('生命'), b.hp / 900)}${bar(TR('攻擊'), b.dmg / 40)}${bar(TR('護甲'), b.armor / 5)}${bar(TR('射程'), b.range / 12)}${bar(TR('攻速'), (1 / b.atkInt - 0.55) / 0.35)}${bar(TR('上手難度'), (HARD[k] || 2) / 3)}</div>
          <div class="attrs">${['str', 'agi', 'int'].map(a => TR`<div class="${d.pri === a ? 'pri' : ''}" style="color:${ATTR_COLOR[a]}">${ATTR_NAME[a]}<b>${d.attr[a][0]}</b><small>每級 +${d.attr[a][1]}</small></div>`).join('')}</div>`
      : TR`<div class="sig"><h4>${sg ? sg.icon + '　' + sg.name : '—'}</h4><p>${sg ? sg.note : ''}</p><div class="how">專屬武器要在遊戲中討伐野怪、收集素材後，在商店合成。</div></div>`;
    info.innerHTML = TR`<div class="tabs"><div data-t="sk" class="${tab === 'sk' ? 'on' : ''}">技能</div><div data-t="st" class="${tab === 'st' ? 'on' : ''}">能力</div><div data-t="sg" class="${tab === 'sg' ? 'on' : ''}">專屬武器</div></div><div class="ib">${body}</div>`;
    info.querySelectorAll('.tabs div').forEach(t => t.onclick = () => { tab = t.dataset.t; sfx('ui_click'); drawInfo(); });
    const at = $('awTog'); if (at) at.onchange = () => { awOn = at.checked; drawInfo(); }; }
  function draw() { dr.querySelectorAll('.dcard').forEach(c => c.classList.toggle('on', c.dataset.k === diff));
    const ex = DIFF[diff].extra || 0;
    SLOTS.forEach((sl, i) => { const el = team.children[i], k = sel[i], off = i >= nSlot(); el.classList.toggle('off', off); el.classList.toggle('act', i === active && !off);
      el.innerHTML = `<div class="tp">${sl.name}</div>${!sl.me && k ? TR('<div class="tsr" title="改回隨機">改回隨機</div>') : ''}<div class="tc${k ? '' : ' rnd'}"${k && HERO_FACE[k] ? ` style="background-image:url(${HERO_FACE[k]})"` : ''}>${k ? '' : '？'}</div><b>${k ? nm(k)[1] : TR('隨機')}</b>`; });
    $('diffTag').textContent = TR`${DIFF[diff].name}・出戰 ${nSlot()} 人`;
    $('squadNote').textContent = TR`先點下方要設定的位置，再從左邊挑英雄（雙擊可直接選定）。電腦隊友的金幣與經驗${DIFF[diff].ai > 1 ? ` +${Math.round((DIFF[diff].ai - 1) * 100)}%` : TR('與你相同')}${ex ? TR('；輔助位隊友跟守路隊友一起打兵，路上沒怪時會主動打野') : ''}。`;
    drawGrid(); drawStage(); drawInfo(); }
  draw();
  window.menuPick = k => { active = 0; mn.dataset.pg = 'b'; assign(0, k); };   // 技能展示的「選這位出戰」會呼叫
  const sb = $('startBtn'); sb.disabled = true; sb.textContent = TR('載入中');
  // 模型載完後還要畫十二位英雄的頭像（會卡住畫面一下），先把進度條的文字換掉、讓畫面更新一次再開始畫
  loadAssets().then(() => new Promise(res => { LOAD.set(94, TR('正在繪製英雄頭像…'), 99); setTimeout(res, 60); })).then(() => { makePortraits(); stKey = null; draw(); sb.disabled = false; sb.textContent = TR('開始守望'); LOAD.done(); })
    .catch(e => { sb.textContent = TR('載入失敗'); LOAD.fail(TR('載入失敗，請重新整理頁面再試一次')); console.error(e); });
  sb.onclick = () => { if (!ASSETS_READY) return; initAudio(); sfx('ui_start'); mn.style.display = 'none';
    // 把「隨機」的位置抽出來（不重複），再換成遊戲要的順序：左路、中路、右路、輔助一、輔助二
    const n = nSlot(), used = sel.slice(0, n).filter(Boolean), pool = HERO_KEYS.filter(k => !used.includes(k)), fin = sel.slice(0, n).map(k => k || pool.splice((Math.random() * pool.length) | 0, 1)[0]);
    startGame(fin[0], diff, [fin[2], fin[1], fin[3]].concat(fin.slice(4))); maybeTutorial(); };
  document.body.classList.add('inmenu');
})();

// ================= 主迴圈 =================
// 角色模型沒有開啟引擎內建的視野裁切（骨架動畫的包圍盒不準），所以這裡自己判斷：不在畫面內的怪物與召喚物整隻不畫。
// 沒有這一步的話，全地圖的怪都會被畫出來，怪一多就會卡。
const PERF_BASE = Math.min(devicePixelRatio, 2), PERF_SCALE = [1, 0.8, 0.62];
let perfLast = 0;
function perfTick(now) {
  PERF.frame++; if (perfLast) { PERF.acc += now - perfLast; PERF.n++; } perfLast = now;
  if (PERF.acc < 2000) return; const fps = PERF.n * 1000 / PERF.acc; PERF.acc = 0; PERF.n = 0; PERF.fps = fps;
  if (document.hidden || G.paused) return;
  let lvl = PERF.lvl;
  const cap = PERF.cap || 60;   // 省電模式限制每秒格數時，判斷「跑不動」的門檻跟著調
  if (fps < cap * 0.55 && lvl < 2) { lvl++; PERF.good = 0; } else if (fps > cap * 0.93 && lvl > 0 && units.length < 70) { if (++PERF.good >= 6) { lvl--; PERF.good = 0; } } else PERF.good = 0;
  if (lvl !== PERF.lvl) { PERF.lvl = lvl; renderer.setPixelRatio(Math.max(0.6, (PERF.base || PERF_BASE) * PERF_SCALE[lvl])); renderer.setSize(innerWidth, innerHeight); }
}
const CULL_V = new THREE.Vector3();
function cullUnits() {
  for (const u of units) { if (u.kind !== 'creep' && u.kind !== 'summon') continue;
    CULL_V.set(u.x, u.height * 0.5, u.z).project(camera);
    const m = 0.16 + u.height * 0.035 / CAM.zoom, v = CULL_V.z < 1 && CULL_V.x > -1 - m && CULL_V.x < 1 + m && CULL_V.y > -1 - m * 1.6 && CULL_V.y < 1 + m * 2.2;
    if (u.mesh.visible !== v) u.mesh.visible = v; }
  for (const d of DYING) if (d.char) { CULL_V.setFromMatrixPosition(d.mesh.matrixWorld).project(camera); const v = CULL_V.z < 1 && Math.abs(CULL_V.x) < 1.25 && Math.abs(CULL_V.y) < 1.35; if (d.mesh.visible !== v) d.mesh.visible = v; }
}
let lastT = performance.now(), uiAcc = 0;
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
  const run = (G.state === 'play' || G.state === 'demo') && !G.paused;
  if (G.state === 'demo') demoTick(dt);
  if (run) for (let i = 0; i < G.speed; i++) update(dt);
  updateCamera(dt);
  if (run || G.state === 'over') syncMeshes(dt * (run ? G.speed : 1));
  const t = now / 1000; treeFade(dt); coreCrystal.rotation.y = t; coreCrystal.position.y = 19.5 + Math.sin(t * 1.5) * 0.5; coreRing.rotation.z = t * 0.3; for (const r of RIFTS) r.rotation.z = -t * 1.5;
  updateIndicators(); updateAmbient(dt, t);
  cullUnits(); renderer.render(scene, camera); BLOOM.render(t); perfTick(now);
  if (G.state !== 'menu') { updateOverlay(dt); uiAcc += dt; if (uiAcc > 0.1 && G.state !== 'demo') { uiAcc = 0; renderUI(); renderMini(); } }
}
requestAnimationFrame(loop);

// 商店：店名／金幣／關閉那一列和分類頁籤固定在最上面，往下滑也看得到金幣、能直接關閉或換分類（電腦、手機共用）
const _renderShopHead = renderShop;
renderShop = function () { const P = $('shopP'), keep = P.scrollTop; _renderShopHead(); renderShop.gold = G.gold;
  const top = P.firstElementChild, tabs = P.querySelector('.tabs'); if (top && !top.classList.contains('mshead')) { const head = document.createElement('div'); head.className = 'mshead'; P.insertBefore(head, top); head.appendChild(top); if (tabs) head.appendChild(tabs); }
  P.scrollTop = keep; };
// 整個遊戲畫面都不要跳出瀏覽器的右鍵選單（戰鬥中在介面上按到右鍵會被選單擋住）；只有打字的輸入框保留
document.addEventListener('contextmenu', e => { const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return; e.preventDefault(); });
