'use strict';
// ================= 巴雷特的覺醒條件與介面（掛在 ui.js、awaken.js 之上，所以在 awaken11.js 之後載入）=================
// ---------- 覺醒：17 級、QWE 的 12 點全部點完、R 滿級；沒學過的招也可以選 ----------
const btCanAwaken = h => isBarrett(h) && awSkill(h) === null && h.level >= AW_LEVEL && btQWE(h) >= BT.pts && h.skillLv[3] >= SK.bt_cover.max;
const _awaken22 = awaken;
awaken = function (h, slot) {
  if (!isBarrett(h)) return _awaken22(h, slot);
  if (!btCanAwaken(h) || slot > 3) return false;
  h.awaken = slot; h.awakenLv = h.level; h.skillPts = 0; recalc(h);
  const a = AW[h.def.skills[slot]]; fxPillar(h.x, h.z, 0xffd23e, 2.2, 12, 1.2); fxRing(h.x, h.z, 5, 0xffd23e, 0.9); fxBurst(h.x, 1.5, h.z, 0xffe680, 24, 9, 0.35);
  if (h.isPlayer) { msg(TR`技能覺醒：${a.name}！`); sfx('lvl'); } else msg(TR`${h.def.name.split('·')[1]} 的技能覺醒：${a.name}`, 'sm');
  return true; };
const _gainXp22 = gainXp;
gainXp = function (h, amt) { const l0 = h.level; _gainXp22(h, amt); if (h.level === l0 || !isBarrett(h) || h.isPlayer || !btCanAwaken(h)) return; awaken(h, Math.random() < 0.4 ? 3 : (Math.random() * 3) | 0); };
// 技能列：可以覺醒時四招都出現「覺」；F 換彈匣鍵（第 8 格）
const _cmdDefs22 = cmdDefs;
cmdDefs = function () { const a = _cmdDefs22(), h = G.player; if (!isBarrett(h) || G.mode === 'build' || (G.sel && G.sel.kind === 'tower' && G.sel.alive)) return a;
  for (let i = 0; i < 4; i++) { const c = a[i]; if (!c) continue; if (i < 3) { c.mn = 0; c.off = h.skillLv[i] <= 0 || !h.alive; if (h.skillLv[i] >= BT.brk) c.badge = '★'; }
    if (btCanAwaken(h)) { c.plus = true; c.plusTxt = TR('覺'); c.plusFn = () => awaken(h, i); } }
  const max = btMagSize(h), rl = h.btRl > 0;
  a[7] = { key: 'F', icon: typeof UI_ICON === 'function' ? UI_ICON('reload', '🔄') : '🔄', badge: rl ? TR('換彈') : h.btAmmo + '/' + max, cd: rl ? BT.rl(h.skillLv[1]) - h.btRl : 0, cdMax: BT.rl(h.skillLv[1]), off: !h.alive || (h.btAmmo >= max && !rl), act: !!h.btWant && !rl, fn: () => btReload(h),
    tip: TR`<h4>換彈匣 <span class="c-d">[F]</span></h4>彈匣還沒打完也可以先換。要停著不動才會開始換（${BT.rl(h.skillLv[1]).toFixed(1)} 秒），換到一半移動就中斷。<br>目前子彈：${h.btAmmo}/${max}` };
  return a; };
const _renderCmd22 = renderCmd;
renderCmd = function () { _renderCmd22(); const P = G.player;
  if (btCanAwaken(P) && !P.awPrompt) { P.awPrompt = true; msg(TR('技能點都點完了！選一招「覺醒」（沒學過的招也可以）'), ''); msg(TR('點技能圖示上的「覺」，或按 Ctrl+Q/W/E/R（只能選一招）'), 'sm'); } };
addEventListener('keydown', e => {
  if (G.state !== 'play' || e.repeat) return; const h = G.player; if (!isBarrett(h)) return;
  if (e.ctrlKey && e.code.startsWith('Key')) { const i = 'QWER'.indexOf(e.code.slice(3)); if (i >= 0 && btCanAwaken(h)) { e.stopImmediatePropagation(); e.preventDefault(); awaken(h, i); } return; }
  if (e.code === 'KeyF' && !e.altKey && !e.metaKey && !(document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName))) { e.preventDefault(); btReload(h); }
}, true);
// 技能說明：等級寫成 x/12、不寫「需要英雄等級」，覺醒條件改成巴雷特的
const _skillTip22 = skillTip;
skillTip = function (h, slot) { if (!isBarrett(h) || slot > 3) return _skillTip22(h, slot);
  const sid = h.def.skills[slot], sk = SK[sid], L = h.skillLv[slot], sl = Math.max(1, L), a = AW[sid];
  let s = slot < 3 ? TR`<h4>${sk.name} <span class="c-d">[${'QWER'[slot]}]</span></h4><span class="c-d">被動</span>　等級 ${L}/${sk.max}（Q、W、E 已用 ${btQWE(h)}/${BT.pts} 點）<br>${sk.desc(sl)}`
    : TR`<h4>${sk.name} <span class="c-d">[R]</span></h4><span class="c-b">魔力 ${lvOf(sk.mana, sl)}</span>　冷卻 ${lvOf(sk.cd, sl)} 秒　等級 ${L}/${sk.max}<br>${sk.desc(sl)}`;
  if (slot < 3 && L < sk.max && btQWE(h) < BT.pts) s += TR`<br><span class="c-d">（Ctrl+${'QWER'[slot]} 或點「＋」升級）</span>`;
  if (slot === 3 && L < 3) s += TR`<br><span class="c-d">需要英雄等級 ${6 + L * 5}（Ctrl+R 或點「＋」升級）</span>`;
  if (a) { if (h.awaken === slot) s += TR`<br><span style="color:#ffd23e">${awText(h, sid, awGrow(h))}</span>`;
    else if (awSkill(h) === null) s += `<br><span style="color:${btCanAwaken(h) ? '#ffd23e' : '#b0a070'}">${awText(h, sid, 1)}${btCanAwaken(h) ? TR('<br>▶ 現在可以覺醒（只能選一招）：點「覺」或按 Ctrl+') + 'QWER'[slot] : TR`<br><span class="c-d">英雄 ${AW_LEVEL} 級、Q／W／E 的 ${BT.pts} 點全部點完、R 滿級後，可選一招覺醒（沒學過的招也可以選）。</span>`}</span>`; }
  return s; };


// ---------- 技能展示：Q／W／E 是被動，各自用「主修到 12 級」的狀態直接開槍示範 ----------
Object.assign(DEMO_DUR, { barrett_0: [4.5, 4.5], barrett_1: [6, 6], barrett_2: [4.5, 6.5], barrett_3: [4.5, 6.5] });
const _demoSetup22 = demoSetup;
demoSetup = function () { _demoSetup22(); const h = G.player; if (!isBarrett(h)) return;
  h.skillLv = DEMO.slot === 0 ? [12, 0, 0, 3] : DEMO.slot === 1 ? [0, 12, 0, 3] : DEMO.slot === 2 ? [0, 0, 12, 3] : [4, 4, 4, 3];
  recalc(h); h.btAmmo = DEMO.slot === 1 ? 2 : btMagSize(h); h.btRl = 0; h.hp = h.maxHp; h.mp = h.maxMp;
  // 怪站著不動（子彈不追蹤，怪走來走去就看不出每一招的效果）
  for (const e of units) if (e.team === 'enemy') { e.speed = 0; e.aggro = -99; e.face = e.faceT = Math.atan2(h.x - e.x, h.z - e.z); } };

// 底模（野蠻人）腰前那一塊皮帶扣／腰包收掉（looks2.js 的工具）
if (typeof LOOK_NOPOUCH !== 'undefined') LOOK_NOPOUCH.barrett = 1;
