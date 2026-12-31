'use strict';
// ================= 傅軒的技能覺醒（效果寫在 hero26.js 裡，施放流程不變）=================
awReg('fu_nine', { name: TR('九龍歸一'), d: () => TR`八道劍氣交會之後，中心衝出一條紅色神龍（${FU.qAwR} 範圍），造成 ${Math.round(FU.qAwMul * 100)}% 的劍氣傷害，捲飛、定身、燒傷、流血、緩速一起套用；神龍盤旋飛行時，龍頭撞到的敵人各受到一道劍氣 ${Math.round(FU.qAwHit * 100)}% 的傷害並被撞開。`, cast: _same });
awReg('fu_memo', { name: TR('一覽無遺'), d: () => TR`一次打出全部的劍譜（扇形散開）；劍譜上限從 ${FU.wMax} 張變成 ${FU.wAwMax} 張。`, cast: _same });
awReg('fu_learn', { name: TR('融會貫通'), d: () => TR`同時保留最近兩種不同主屬性的加成。一書一劍的衝刺距離與斬擊範圍 ×${FU.eAwK}，斬完 ${FU.eAwBack} 秒後瞬移回出發點（衝出去的地方留下一道殘影）。`, cast: _same });
awReg('fu_array', { name: TR('九龍天陣'), d: () => TR`八個化身化成八條對應劍氣顏色、半透明發光的神龍，持續 ${FU.rAwT} 秒：各自繞著傅軒交錯盤旋（龍身穿透一切），每條每 ${FU.rAwShot} 秒朝 ${FU.rR} 範圍內的敵人射出自己那種劍氣；每 ${FU.rAwVolley} 秒八條龍一起朝同一隻敵人（優先首領、菁英）齊射，傅軒本人也一起射出第九條龍——紅色的龍形劍氣（一路飛到地圖邊界，路上每個敵人受到劍氣 ${Math.round(FU.dq * 100)}% 的傷害並燒傷）。`, cast: _same });

// ---------- 傅軒的技能列：第二覺醒的「覺」、劍譜與加成的小字（要等 ui.js、awaken.js 載入後才能包）----------
const _cmdDefs26 = cmdDefs;
cmdDefs = function () { const a = _cmdDefs26(), h = G.player; if (!isFu(h) || G.mode === 'build' || (G.sel && G.sel.kind === 'tower' && G.sel.alive)) return a;
  for (let i = 0; i < 4; i++) { const c = a[i]; if (!c) continue;
    if (h.fuAw2 === i) { c.lv = TR('覺醒'); c.aw = true; }
    else if (fuCan2(h) && i !== h.awaken) { c.plus = true; c.plusTxt = TR('覺'); c.plusFn = () => fuAwaken2(h, i); } }
  // 技能格角落：W 顯示記到的劍譜（隊友簡稱），E 顯示現在的加成（力／敏／智）
  if (a[1] && h.skillLv[1] > 0) a[1].badge = (h.fuBook || []).map(b => HEROES[b.key].short).join('') || '—';
  if (a[2] && h.skillLv[2] > 0) a[2].badge = fuLearnTxt(h);
  return a; };
const _renderCmd26 = renderCmd;
renderCmd = function () { _renderCmd26(); const P = G.player;
  if (fuCan2(P) && !P.fuAw2Prompt) { P.fuAw2Prompt = true; msg(TR('龍陽神劍：可以再選一招「第二覺醒」'), ''); msg(TR('點技能圖示上的「覺」，或按 Ctrl+Q/W/E/R'), 'sm'); } };
addEventListener('keydown', e => {
  if (G.state !== 'play' || e.repeat || !e.ctrlKey || !e.code.startsWith('Key')) return; const i = 'QWER'.indexOf(e.code.slice(3)); if (i < 0) return;
  const h = G.player; if (fuCan2(h) && i !== h.awaken) { e.stopImmediatePropagation(); e.preventDefault(); fuAwaken2(h, i); }
}, true);
const _skillTip26 = skillTip;
skillTip = function (h, slot) { let s = _skillTip26(h, slot); if (!isFu(h) || slot > 3) return s; const sid = h.def.skills[slot], a = AW[sid];
  if (slot === 1) { const b = h.fuBook || []; s += TR`<br><span style="color:#ffe0a0">目前劍譜（${b.length}/${fuBookMax(h)}）：${b.length ? b.map(q => HEROES[q.key].short + '＝' + FU_QI[q.kind].n).join('、') : TR('沒有')}</span>`; }
  if (slot === 2 && h.skillLv[2] > 0) s += TR`<br><span style="color:#ffe0a0">目前加成：${fuLearnTxt(h)}</span>`;
  if (a && h.fuAw2 === slot) s += `<br><span style="color:#ffd23e">${awText(h, sid, awGrow(h))}</span>`;
  else if (a && fuCan2(h) && slot !== h.awaken) s += TR`<br><span style="color:#ffd23e">▶ 龍陽神劍：可以再選這招「第二覺醒」（點「覺」或按 Ctrl+${'QWER'[slot]}）</span>`;
  return s; };
