'use strict';
// ================= 存檔、戰績、排行榜、無限模式、設定、新手教學、隊友的隨機配裝 =================
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} },
};
const fmtTime = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const heroName = k => HEROES[k].name.split('·')[1];

// ---------------- 存檔：每一波開始前自動存 ----------------
function saveGame(nextWave) {
  if (G.state !== 'play' || !CORE) return;
  LS.set('sj_save', { v: 2, diff: G.diffKey, endless: !!G.endless, clearedMain: !!G.clearedMain, wave: nextWave - 1, t: G.t, kills: G.kills, towerKills: G.towerKills || 0, gold: G.gold, mats: G.mats, core: CORE.hp, cleared: G.cleared, date: Date.now(),
    heroes: G.heroes.map(h => ({ key: h.key, isPlayer: !!h.isPlayer, level: h.level, xp: h.xp, skillLv: h.skillLv, skillPts: h.skillPts, inv: h.inv, tome: h.tome, tomeN: h.tomeN || 0, book: h.book, abLv: h.abLv || 0, gold: h.gold, kills: h.kills || 0, dmgDone: h.dmgDone || 0, plan: h.plan || null, buildIdx: h.buildIdx, awaken: h._awDef ? (h._awOwn === undefined ? null : h._awOwn) : h.awaken === undefined ? null : h.awaken, awakenLv: h.awakenLv || 0 })),
    towers: towers.map(t => ({ type: t.type, x: t.x, z: t.z, level: t.level, invested: t.invested, by: t.by || null })) });
}
function loadGame() {
  const s = LS.get('sj_save'); if (!s || s.v !== 2) return false;
  const p = s.heroes.find(h => h.isPlayer), al = s.heroes.filter(h => !h.isPlayer);
  startGame(p.key, s.diff, al.map(h => h.key));
  [p].concat(al).forEach((d, i) => { const h = G.heroes[i]; Object.assign(h, { level: d.level, xp: d.xp, skillLv: d.skillLv, skillPts: d.skillPts, inv: d.inv, tome: d.tome || {}, tomeN: d.tomeN, book: d.book, abLv: d.abLv || 0, gold: d.gold, kills: d.kills, dmgDone: d.dmgDone, plan: d.plan, buildIdx: d.buildIdx, awaken: d.awaken === undefined ? null : d.awaken, awakenLv: d.awakenLv || 0 }); recalc(h); h.hp = h.maxHp; h.mp = h.maxMp; });
  for (const t of s.towers) { G.gold = 1e9; if (placeTower(t.type, t.x, t.z)) { const u = towers[towers.length - 1]; while (u.level < t.level) upgradeTower(u); u.invested = t.invested; u.by = t.by || null; u.buildT = 0; u.mesh.position.y = 0; } }
  Object.assign(G, { gold: s.gold, mats: s.mats || {}, kills: s.kills, towerKills: s.towerKills, wave: s.wave, cleared: s.cleared, waveTimer: 15, endless: s.endless, clearedMain: s.clearedMain, t: s.t });
  if (s.endless && typeof coreEndless === 'function') coreEndless(s.wave);   // 無限模式的存檔：萬界之心的血量上限要先照波數加回去
  CORE.hp = Math.min(CORE.maxHp, s.core);
  msg(TR`讀取進度：第 ${s.wave} 波結束，15 秒後下一波`, 'sm');
  return true;
}

// ---------------- 戰績與排行榜 ----------------
function teamData() { return G.heroes.map(h => ({ key: h.key, isPlayer: !!h.isPlayer, level: h.level, kills: h.kills || 0, dmg: Math.round(h.dmgDone || 0), items: h.inv.filter(Boolean).map(i => i.id), book: h.book || null, aw: awSkill(h) ? SK[awSkill(h)].name : '' })); }
function recordRank() {
  const e = { date: Date.now(), diff: G.diffKey, wave: G.wave, cleared: !!G.clearedMain || (G.won && G.wave >= 30), endless: !!G.endless, time: Math.round(G.t), kills: G.kills, towerKills: G.towerKills || 0, team: teamData() };
  const all = LS.get('sj_rank', {}), list = all[G.diffKey] || []; list.push(e);
  list.sort((a, b) => b.wave - a.wave || (b.cleared ? 1 : 0) - (a.cleared ? 1 : 0) || a.time - b.time);
  const pos = list.indexOf(e); all[G.diffKey] = list.slice(0, 10); LS.set('sj_rank', all);
  return pos < 10 ? pos + 1 : 0;
}
function teamTable(team, tk) {
  return TR`<table class="tt"><tr><th></th><th>英雄</th><th>等級</th><th>擊殺</th><th>總傷害</th><th>裝備</th></tr>${team.map(m => { const d = HEROES[m.key];
    return TR`<tr><td><div class="port img pt-${m.key}" style="background-color:${d.color}"></div></td><td style="text-align:left">${m.isPlayer ? '★ ' : ''}${d.name}<br><small style="color:${ATTR_COLOR[d.pri]}">${ATTR_NAME[d.pri]}型${m.isPlayer ? TR('・你') : TR('・電腦')}</small></td><td>${m.level}${m.aw ? TR`<br><small style="color:#ffd23e">覺醒：${m.aw}</small>` : ''}</td><td>${m.kills}</td><td>${m.dmg.toLocaleString()}</td>
      <td style="text-align:left">${m.items.filter(id => ITEMS[id] && !ITEMS[id].use).map(id => `<span class="ti" data-tip="${id}">${ITEMS[id].icon}</span>`).join('') || TR('<span class="c-d">無</span>')}${m.book ? `<span class="ti" title="${SK[m.book].name}">${SK[m.book].icon}</span>` : ''}</td></tr>`; }).join('')}</table>
    ${tk !== undefined ? TR`<div class="c-d" style="font-size:12px;margin-top:4px">防禦塔擊殺：${tk}</div>` : ''}`;
}
function bindItemTips(root) { root.querySelectorAll('.ti[data-tip]').forEach(el => { const it = ITEMS[el.dataset.tip]; el._tip = `<h4>${it.icon} ${it.name}</h4>${itemDesc(it)}`; }); }
function showResult(final, rank) {
  const win = G.won, canGo = win && !G.endless;
  $('overP').innerHTML = TR`<h2 style="color:${win ? '#7ffbe0' : '#ff6a5a'}">${win ? TR('守望成功') : G.endless ? TR('無限模式結束') : TR('萬界之心殞落')}</h2>
    <p>${win ? TR('三十夜過去，世界樹綻放出光之花，破碎的天空開始癒合。') : G.endless ? TR`你在無限模式撐到了第 ${G.wave} 波。` : TR('虛蝕吞沒了最後的世界樹……碎界陷入永夜。')}</p>
    <p>難度：${G.diff.name}　第 <b style="color:#ffd76a">${G.wave}</b> 波　時間 ${fmtTime(G.t)}　總擊殺 ${G.kills}</p>
    ${final ? `<p style="color:${rank ? '#ffd23e' : '#aab'}">${rank ? TR`🏆 進入排行榜第 ${rank} 名！` : TR('這次沒有進入排行榜前十名。')}</p>` : ''}
    ${teamTable(teamData(), G.towerKills || 0)}
    <div style="margin-top:14px;display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
      ${canGo && !final ? TR('<button class="gbtn big gold" id="goEndless">繼續挑戰（無限模式）</button><button class="gbtn big" id="endRun">結束並記錄成績</button>') : TR('<button class="gbtn big" onclick="location.reload()">回主選單</button><button class="gbtn big" id="seeRank">查看排行榜</button>')}
    </div>`;
  bindItemTips($('overP')); $('overM').classList.add('on');
  const b1 = $('goEndless'), b2 = $('endRun'), b3 = $('seeRank');
  if (b1) b1.onclick = () => { $('overM').classList.remove('on'); G.state = 'play'; G.endless = true; G.clearedMain = true; G.won = false; G.waveTimer = 25; msg(TR('無限模式開始！怪物會越來越強，看你能撐到第幾波'), ''); msg(TR('25 秒後第 31 波；之後出怪會越來越密，且不能提前召喚。萬界之心獲得強化，生命上限提高'), 'sm'); msg(TR('無限模式：英雄等級上限提高到 60，屬性書不再漲過 2000 金'), 'sm'); };
  if (b2) b2.onclick = () => finishRun();
  if (b3) b3.onclick = () => showRank(G.diffKey);
}
function finishRun() { const r = recordRank(); LS.del('sj_save'); showResult(true, r); }
gameOver = function (win) {
  if (G.state !== 'play') return; G.state = 'over'; G.won = win; sfx(win ? 'lvl' : 'die');
  if (win) { const c = LS.get('sj_clear', {}); c[G.diffKey] = true; LS.set('sj_clear', c); if (!G.endless) { showResult(false); return; } }
  finishRun();
};
function showRank(diff) {
  const all = LS.get('sj_rank', {}), keys = Object.keys(DIFF); diff = diff || keys.find(k => (all[k] || []).length) || 'normal';
  const list = all[diff] || [];
  $('rankP').innerHTML = TR`<div style="display:flex;align-items:center"><h2 style="flex:1">🏆 排行榜</h2><button class="gbtn" id="rankX">關閉</button></div>
    <div class="tabs">${keys.map(k => `<div class="tab${k === diff ? ' on' : ''}" data-d="${k}">${DIFF[k].name}（${(all[k] || []).length}）</div>`).join('')}</div>
    ${list.length ? list.map((e, i) => TR`<details class="rk"${i === 0 ? ' open' : ''}><summary><b class="no">${i + 1}</b><span class="wv">第 ${e.wave} 波</span><span class="tg ${e.endless ? 'en' : e.cleared ? 'ok' : ''}">${e.endless ? TR('無限模式') : e.cleared ? TR('通關') : TR('失守')}</span>
      <span>${fmtTime(e.time)}</span><span>擊殺 ${e.kills}</span><span class="tm">${e.team.map(m => `<i class="port img pt-${m.key}" style="background-color:${HEROES[m.key].color}${m.isPlayer ? ';border-color:#ffd23e' : ''}"></i>`).join('')}</span><span class="c-d">${new Date(e.date).toLocaleDateString()}</span></summary>${teamTable(e.team, e.towerKills)}</details>`).join('')
      : TR('<p class="c-d" style="padding:20px;text-align:center">這個難度還沒有紀錄。</p>')}`;
  bindItemTips($('rankP')); $('rankM').classList.add('on');
  $('rankX').onclick = () => $('rankM').classList.remove('on');
  $('rankP').querySelectorAll('.tab').forEach(t => t.onclick = () => showRank(t.dataset.d));
}

// ---------------- 設定：音樂、音效、語音、特效亮度 ----------------
// 自動全螢幕：瀏覽器不允許網頁一打開就自己全螢幕，必須等使用者點一下或按一個鍵，所以在第一次操作時切換
const FS = { auto: (() => { try { return localStorage.getItem('sj_fs') !== '0'; } catch (e) { return true; } })(),
  enter() { const d = document.documentElement; if (document.fullscreenElement || !d.requestFullscreen) return; d.requestFullscreen().catch(() => {}); } };
(function () { const go = () => { if (FS.auto) FS.enter(); removeEventListener('pointerdown', go, true); removeEventListener('keydown', go, true); };
  addEventListener('pointerdown', go, true); addEventListener('keydown', go, true); })();
function showSettings() {
  const row = (id, label, v, max) => `<div class="srow"><label>${label}</label><input type="range" id="${id}" min="0" max="${max}" step="5" value="${Math.round(v * 100)}"><b id="${id}V">${Math.round(v * 100)}%</b><button class="gbtn" data-m="${id}">${v > 0 ? TR('靜音') : TR('取消靜音')}</button></div>`;
  $('setP').innerHTML = TR`<div style="display:flex;align-items:center"><h2 style="flex:1">⚙ 設定</h2><button class="gbtn" id="setX">關閉</button></div>
    ${row('sBgm', TR('🎵 音樂'), BGM.vol, 100)}${row('sSfx', TR('🔊 音效'), SFX_VOL.v, 100)}${row('sVoice', TR('🗣 語音'), VOICE.vol, 100)}
    <div class="srow"><label>✨ 特效亮度</label><input type="range" id="sFx" min="20" max="100" step="5" value="${Math.round(FX_DIM.v * 100)}"><b id="sFxV">${Math.round(FX_DIM.v * 100)}%</b><span></span></div>
    <div class="srow"><label>⛶ 自動全螢幕</label><span style="grid-column:2/4;color:#aab;font-size:13px">開啟遊戲後第一次點畫面或按鍵就切成全螢幕（Esc 或 F11 可離開）</span><button class="gbtn" id="fsTog">${FS.auto ? TR('已開啟') : TR('已關閉')}</button></div>
    <div class="srow"><label>📘 新手教學</label><span style="grid-column:2/4;color:#aab;font-size:13px">下次開始新遊戲時再顯示一次</span><button class="gbtn" id="tutReset">重設</button></div>
    ${G.state === 'play' ? TR`<div class="srow"><label>💾 儲存進度</label><span id="saveNote" style="grid-column:2/4;color:#aab;font-size:13px">${saveNote()}</span><button class="gbtn" id="saveNow">儲存</button></div>
    <div class="srow"><label>🚪 離開遊戲</label><span id="quitNote" style="grid-column:2/4;color:#aab;font-size:13px">回到主選單。之後可以從「繼續上次進度」接著玩（從存檔的那一波開始）。</span><button class="gbtn" id="quitNow">離開</button></div>` : ''}`;
  const apply = { sBgm: v => BGM.setVol(v), sSfx: v => setSfxVol(v), sVoice: v => VOICE.setVol(v), sFx: v => { FX_DIM.v = v; LS.set('sj_fxdim', v); applyFxDim(); } }, last = { sBgm: BGM.vol || 0.6, sSfx: SFX_VOL.v || 1, sVoice: VOICE.vol || 1 };
  for (const id in apply) { const el = $(id); el.oninput = () => { const v = el.value / 100; apply[id](v); $(id + 'V').textContent = el.value + '%'; if (v > 0) last[id] = v; const b = $('setP').querySelector(`[data-m="${id}"]`); if (b) b.textContent = v > 0 ? TR('靜音') : TR('取消靜音'); if (id === 'sSfx') { initAudio(); sfx('coin'); } }; }
  $('setP').querySelectorAll('[data-m]').forEach(b => b.onclick = () => { const id = b.dataset.m, el = $(id); el.value = +el.value > 0 ? 0 : Math.round(last[id] * 100); el.oninput(); });
  $('setX').onclick = () => $('setM').classList.remove('on');
  $('fsTog').onclick = () => { FS.auto = !FS.auto; LS.set('sj_fs', FS.auto ? 1 : 0); $('fsTog').textContent = FS.auto ? TR('已開啟') : TR('已關閉'); if (FS.auto) FS.enter(); };
  $('tutReset').onclick = () => { LS.del('sj_tut'); msg(TR('下次開始新遊戲會顯示新手教學'), 'sm'); };
  if ($('saveNow')) {
    $('saveNow').onclick = () => { const r = manualSave(); $('saveNote').innerHTML = `<b style="color:${r.ok ? '#8f8' : '#ffb060'}">${r.text}</b>`; sfx(r.ok ? 'coin' : 'err'); };
    let armed = false; $('quitNow').onclick = () => { if (!armed) { armed = true; $('quitNow').textContent = TR('確定離開'); $('quitNow').classList.add('gold'); $('quitNote').innerHTML = TR`<b style="color:#ffb060">再按一次「確定離開」回到主選單。${saveNote()}</b>`; return; } location.reload(); };
  }
  $('setM').classList.add('on');
}
// 手動儲存：存檔只記「一波結束、下一波還沒開始」的狀態（跟每一波開始前的自動存檔是同一種）。
// 波與波之間按儲存＝把現在的狀態存下來；戰鬥打到一半不能存，存檔會停在這一波開始前。
function waveFighting() { return G.wave > 0 && units.some(u => u.alive && u.team === 'enemy' && !u.neutral); }
function saveNote() { const s = LS.get('sj_save'); return waveFighting() ? (s ? TR`戰鬥中不能存檔。目前的存檔是「第 ${s.wave + 1} 波開始前」（每一波開始前會自動存）。` : TR('戰鬥中不能存檔，而且還沒有任何存檔（這一波打完後會自動存）。')) : TR`現在是兩波之間，可以存檔：會存成「第 ${G.wave + 1} 波開始前」。`; }
function manualSave() {
  if (G.state !== 'play') return { ok: false, text: TR('現在不能存檔。') };
  if (waveFighting()) { const s = LS.get('sj_save'); return { ok: false, text: s ? TR`戰鬥中不能存檔。存檔仍是「第 ${s.wave + 1} 波開始前」。` : TR('戰鬥中不能存檔，這一波打完後會自動存。') }; }
  saveGame(G.wave + 1); return { ok: true, text: TR`已儲存：第 ${G.wave + 1} 波開始前的進度。` };
}

// ---------------- 新手教學 ----------------
const TUT_STEPS = [
  [TR('目標'), TR('守住畫面下方的世界樹「<b>萬界之心</b>」，撐過 30 波敵人。敵人會從北方三個紫色裂隙沿著三條路走過來。<br>你操控一位英雄，另外三位隊友由電腦操控，各守一條路。')],
  [TR('移動與鏡頭'), TR('<b>滑鼠右鍵</b>點地面移動、點敵人攻擊。<br>滑鼠移到畫面邊緣或按<b>方向鍵</b>移動鏡頭，<b>滾輪</b>縮放，<b>空白鍵</b>回到英雄。<br>按住 <b>Alt</b> 拖曳可以旋轉視角。')],
  [TR('技能'), TR('右下角是技能列。先點技能圖示右下角的「<b>＋</b>」學會技能，之後按 <b>Q W E R</b> 施放。<br>每升一級得到一個技能點；<b>R</b> 是大招，6 級才能學。<br>滑鼠移到技能上可以看說明，以及它吃哪一項屬性加成。')],
  [TR('防禦塔'), TR('按 <b>B</b> 進入建造，在道路旁<b>左鍵</b>蓋下「基礎塔」，可以連續蓋，按右鍵結束。路上發亮的一段就是塔打得到的範圍。<br>左鍵點選蓋好的塔，按 <b>U</b> 升級：升到 2 級時選它要變成哪一種塔，升到 6 級時再選一種專精，最高 10 級。<br>按 <b>T</b> 打開「分歧表」可以看所有的塔，點一下想要的塔，之後升級就會自動往那裡升。按 <b>A</b> 可以把所有塔各升一級。')],
  [TR('商店與屬性'), TR('英雄回到世界樹附近時按 <b>G</b> 開商店。<br>裝備帶有<span style="color:#ff8a70">力量</span>（生命）、<span style="color:#8ff08a">敏捷</span>（移速、攻速）、<span style="color:#7fb6ff">智力</span>（魔力）。前面有 <b style="color:#ffd23e">★</b> 的是含有你主屬性的裝備。<br>數字鍵 <b>1～6</b> 使用藥水和回城卷軸。')],
  [TR('野怪與專屬武器'), TR('小地圖上的<b>菱形</b>是野怪營地。打倒野怪會掉素材，野怪過一段時間會重生。<br>素材可以到商店的「素材裝備」「專屬武器」分頁合成。專屬武器會改變你的普攻方式。')],
  [TR('首領與進度'), TR('每 5 波有一隻<b>首領</b>走中路，左右兩路各有一隻<b>菁英怪</b>。首領會掉落合成專屬武器需要的虛蝕核心。<br>每一波開始前會<b>自動存檔</b>，下次可以從主選單繼續。按 <b>N</b> 可以提前召喚下一波拿獎金。<br>祝你守望成功！')],
];
let tutI = -1;
function showTut(i) {
  tutI = i; const el = $('tut');
  if (i < 0 || i >= TUT_STEPS.length) { el.style.display = 'none'; if (tutI >= TUT_STEPS.length || i < 0) { LS.set('sj_tut', 1); if (G.state === 'play' && G.paused) togglePause(); } tutI = -1; return; }
  el.style.display = 'block';
  el.innerHTML = TR`<div class="th"><b>新手教學 ${i + 1} / ${TUT_STEPS.length}　${TUT_STEPS[i][0]}</b><span class="c-d">教學期間遊戲暫停</span></div><p>${TUT_STEPS[i][1]}</p>
    <div class="tb"><button class="gbtn" id="tutSkip">跳過教學</button><span style="flex:1"></span>${i ? TR('<button class="gbtn" id="tutPrev">上一步</button>') : ''}<button class="gbtn gold" id="tutNext">${i === TUT_STEPS.length - 1 ? TR('開始遊戲') : TR('下一步')}</button></div>`;
  $('tutSkip').onclick = () => showTut(-1); $('tutNext').onclick = () => showTut(i + 1); if ($('tutPrev')) $('tutPrev').onclick = () => showTut(i - 1);
}
function maybeTutorial() { if (LS.get('sj_tut')) return; if (!G.paused) togglePause(); showTut(0); }

// ---------------- 電腦隊友：技能與配裝帶機率，最適合自己的選項機率最高 ----------------
function weightedPick(list, wf) { let tot = 0; const ws = list.map(x => { const w = Math.max(0.0001, wf(x)); tot += w; return w; }); let r = Math.random() * tot; for (let i = 0; i < list.length; i++) { r -= ws[i]; if (r <= 0) return list[i]; } return list[list.length - 1]; }
aiLearn = function (h) {
  const opts = [0, 1, 2, 3].filter(s => canLearn(h, s)); if (!opts.length) return false;
  const s = weightedPick(opts, s => { const sk = SK[h.def.skills[s]]; return (s === 3 ? 8 : 1) * (sk.sc === h.def.pri ? 2.2 : Array.isArray(sk.sc) && sk.sc.includes(h.def.pri) ? 1.8 : sk.sc ? 1.3 : 0.9) * (1 + (sk.max - h.skillLv[s]) * 0.35); });
  return learn(h, s);
};
function itemScore(h, it) {   // 這件裝備對這位英雄有多合適
  const st = it.stats || {}, pri = h.def.pri, frac = a => h.def.skills.reduce((n, s) => { const c = SK[s].sc; return n + (c === a ? 1 : Array.isArray(c) && c.includes(a) ? 0.5 : 0); }, 0) / 4, caster = pri === 'int';
  const w = { str: 1 + (pri === 'str' ? 2 : 0) + frac('str') * 1.5, agi: 0.6 + (pri === 'agi' ? 2 : 0) + frac('agi') * 1.5, int: 0.3 + (pri === 'int' ? 2 : 0) + frac('int') * 1.5 };
  let v = (st.str || 0) * w.str + (st.agi || 0) * w.agi + (st.int || 0) * w.int + (st.dmg || 0) * (caster ? 0.3 : 1.1) + (st.armor || 0) * 2.2 + (st.ias || 0) * (caster ? 20 : 55) + (st.ms || 0) * 45
    + (st.cdr || 0) * (caster ? 200 : 110) + (st.mpReg || 0) * (caster ? 4 : 1.5) + (st.hpReg || 0) * 1.8 + (st.mres || 0) * 70 + (st.hp || 0) / 20;
  if (it.flags) v += 14; return Math.max(1, v);
}
function makePlan(h) {
  const expand = id => ITEMS[id].comps ? ITEMS[id].comps.flatMap(expand).concat(id) : [id];
  const pool = Object.keys(ITEMS).filter(id => ITEMS[id].comps && !ITEMS[id].mats && !ITEMS[id].hero && !ITEMS[id].tower), picks = [];
  while (picks.length < 4 && pool.length) { const id = weightedPick(pool, id => Math.pow(itemScore(h, ITEMS[id]), 3)); pool.splice(pool.indexOf(id), 1);
    if (picks.some(p => expand(p).includes(id) || expand(id).includes(p))) continue; picks.push(id); }   // 不要同時選一件裝備和它的上位合成
  picks.sort((a, b) => fullCost(a) - fullCost(b));
  const sigId = 'sig_' + h.key, plan = ['boots'].concat(expand(picks[0] || 'gem'));
  plan.push('tome_' + h.def.pri);                      // 第一件大裝之後先買一本主屬性的屬性書
  if (Math.random() < 0.9) plan.push(sigId);
  if (picks[1]) plan.push(...expand(picks[1]));
  // 每位電腦隊友都會買一本自己用得上的技能書：近戰力量型＝雷霆震擊（範圍暈眩）、其他近戰＝生命汲取（續戰）、遠程＝閃現術（殘血時逃開）
  plan.push((h.def.base.range || 0) > 4 ? 'book_blink' : h.def.pri === 'str' ? 'book_thunder' : 'book_drain');
  plan.push('tome_' + h.def.pri);
  if (picks[2]) plan.push(...expand(picks[2]));
  if (!plan.includes(sigId)) plan.push(sigId);
  if (picks[3]) plan.push(...expand(picks[3]));   // 第四件大裝：後期把藥水那一格讓出來放（見 aiShop）
  return plan;
}
// 購買計畫買完之後：錢不再只拿去買越來越貴的屬性書——把身上最不合用的一件大裝換成更合用的（舊的半價賣掉）
// 回傳 true＝換好了一件、'save'＝有想換的但錢還不夠（先存錢，不買屬性書）、false＝沒有更好的可以換了
function aiUpgrade(h) {
  const own = new Set(h.inv.filter(v => v).map(v => v.id)), pool = Object.keys(ITEMS).filter(id => ITEMS[id].comps && !ITEMS[id].mats && !ITEMS[id].hero && !ITEMS[id].tower && !own.has(id));
  if (!pool.length) return false;
  let junk = h.inv.findIndex(v => !v); if (junk < 0) junk = h.inv.findIndex(v => v && (v.id === 'boots' || v.id === 'potion')); if (junk < 0) junk = h.inv.findIndex(v => v && v.id === 'tp');   // 後期連傳送卷軸那一格也讓給裝備（快沒血就用走的回防）
  let low = -1, lowS = 1e9; if (junk < 0) h.inv.forEach((v, i) => { const it = v && ITEMS[v.id]; if (!it || !it.comps || it.hero) return; const sc = itemScore(h, it); if (sc < lowS) { lowS = sc; low = i; } });
  if (junk < 0 && low < 0) return false;
  let best = null, bs = junk >= 0 ? 0 : lowS * 1.25; for (const id of pool) { const sc = itemScore(h, ITEMS[id]); if (sc > bs) { bs = sc; best = id; } }
  if (!best) return false;
  const slot = junk >= 0 ? junk : low, old = h.inv[slot], back = old && old.id !== 'potion' && old.id !== 'tp' ? Math.round(fullCost(old.id) * 0.5) : 0;
  if (h.gold + back < costToBuild(h, best, new Set())) { h.upT = best; return 'save'; }
  if (old) { h.gold += back; h.inv[slot] = null; if (old.id === 'potion') h.noPot = true; if (old.id === 'tp') h.noTp = true; }
  if (buyItem(h, best)) { if (old) { h.gold -= back; h.inv[slot] = old; if (old.id === 'tp') h.noTp = false; } return false; }
  return true;
}
// 物品欄滿了、要合成最後一件時，把散裝的鞋子賣掉騰出格子
aiShop = function (h) {
  h.upT = null;
  if (!h.noTp && !h.inv.some(v => v && v.id === 'tp') && h.gold >= 300) buyItem(h, 'tp');   // 傳送卷軸那一格先補好（逃命、回城用），剩下的格子才拿來放裝備
  if (h.plan && h.buildIdx >= h.plan.length && ITEMS[aiNextItem(h)].tome) for (let n = 0; n < 3; n++) { const u = aiUpgrade(h); if (u === 'save') return; if (!u) break; }
  for (let n = 0; n < 12; n++) { const id = aiNextItem(h); let r = buyItem(h, id);
    if (r === TR('物品欄已滿') && ITEMS[id].comps) { const s = h.inv.findIndex(v => v && v.id === 'boots'); if (s >= 0 && h.gold + fullCost('boots') * 0.5 >= costToBuild(h, id, new Set())) { h.gold += Math.round(fullCost('boots') * 0.5); h.inv[s] = null; r = buyItem(h, id); } }
    if (r === TR('物品欄已滿') && ITEMS[id].comps) { const s = h.inv.findIndex(v => v && v.id === 'potion'); if (s < 0) { h.buildIdx++; continue; } if (h.gold < costToBuild(h, id, new Set())) break; h.inv[s] = null; h.noPot = true; r = buyItem(h, id); }   // 後期：格子不夠就不帶藥水了，換成一件大裝（存夠錢才換）
    if (r === TR('金幣不足')) break; h.buildIdx++; }
  const pot = h.inv.find(v => v && v.id === 'potion'); if (!h.noPot && (!pot || pot.n < 2) && h.gold >= 400) buyItem(h, 'potion');
  if (!h.noTp && !h.inv.some(v => v && v.id === 'tp') && h.gold >= 300) buyItem(h, 'tp');
};
aiNextItem = function (h) { if (!h.plan) h.plan = makePlan(h);
  const up = h.book && typeof BOOK_UP !== 'undefined' && BOOK_UP[h.book];   // 購買計畫都買完之後：有技能書就先存錢升級成二階，再去買屬性書
  return h.plan[h.buildIdx] || up || h.upT || 'tome_' + h.def.pri; };

// ---------------- 無限模式的首領 ----------------
function endlessBoss(w) { const names = [TR('虛蝕化身'), TR('永夜吞噬者'), TR('碎界行者'), TR('終焉回響')], cols = [0x402060, 0x602020, 0x204060, 0x505010];
  return { name: TR`${names[(w / 5 | 0) % names.length]}·${w} 階`, col: cols[(w / 5 | 0) % cols.length], summon: true, nova: true, fast: w % 10 === 5, final: w % 10 === 0 }; }

// ---------------- 主選單上的按鈕 ----------------
(function () {
  const bar = $('menuBar'), s = LS.get('sj_save');
  if (s && s.v === 2) { const p = s.heroes.find(h => h.isPlayer), b = document.createElement('button'); b.className = 'gbtn big gold'; b.id = 'contBtn'; b.disabled = true;
    b.innerHTML = TR`▶ 繼續上次進度<small>${DIFF[s.diff].name}・${heroName(p.key)}・第 ${s.wave} 波結束${s.endless ? TR('・無限模式') : ''}</small>`; bar.appendChild(b);
    b.onclick = () => { if (!ASSETS_READY) return; initAudio(); $('menu').style.display = 'none'; loadGame(); };
    const t = setInterval(() => { if (ASSETS_READY) { b.disabled = false; clearInterval(t); } }, 200); }
  if (!(s && s.v === 2)) { const n = document.createElement('span'); n.style.cssText = 'color:#8a93ad;font-size:13px;margin-right:8px'; n.textContent = TR('目前沒有存檔（每一波開始前會自動存檔）'); bar.appendChild(n); }
  const mk2 = (txt, fn) => { const b = document.createElement('button'); b.className = 'gbtn'; b.innerHTML = txt; b.onclick = fn; bar.appendChild(b); };
  mk2(TR('🏆 排行榜'), () => showRank()); mk2(TR('⚙ 設定'), () => { initAudio(); showSettings(); });
  $('btnSet').onclick = () => showSettings();
  const bd = $('btnDmg'), dl = () => { bd.textContent = TR('💥 傷害數字：') + (DMGNUM.on ? TR('開') : TR('關')); bd.style.opacity = DMGNUM.on ? '' : '.6'; };
  bd.onclick = () => { DMGNUM.on = !DMGNUM.on; LS.set('sj_dmgnum', DMGNUM.on ? 1 : 0); dl(); if (!DMGNUM.on) { for (const f of FTS) f.el.remove(); FTS.length = 0; } }; dl();
  const c = LS.get('sj_clear', {}), n = Object.keys(c).length;
  if (n) { const d = document.createElement('span'); d.style.cssText = 'color:#8fe9d8;font-size:13px'; d.textContent = TR('已通關：') + Object.keys(DIFF).filter(k => c[k]).map(k => DIFF[k].name).join('、'); bar.appendChild(d); }
})();

// ---------------- 開始畫面（標題）：開始遊戲／排行榜／設定 ----------------
// 第一次點擊同時解鎖音樂並切成全螢幕（瀏覽器規定要使用者操作後才能做這兩件事）
(function () {
  const t = $('title'); if (!t) return;
  const wake = () => { try { initAudio(); } catch (e) {} if (FS.auto) FS.enter(); };
  $('tStart').onclick = () => { wake(); t.style.transition = 'opacity .45s'; t.style.opacity = '0'; setTimeout(() => { t.style.display = 'none'; }, 450); };
  $('tRank').onclick = () => { wake(); showRank(); };
  const bk = $('backBtn'); if (bk) bk.onclick = () => { const mn = $('menu'); mn.dataset.pg = 'a'; mn.scrollTop = 0; };   // 編組隊伍 → 回到難度頁
  const bka = $('backBtnA'); if (bka) bka.onclick = () => { t.style.display = 'flex'; t.style.opacity = '0'; setTimeout(() => { t.style.opacity = '1'; }, 30); };   // 難度頁 → 回到開始畫面
  $('tSet').onclick = () => { wake(); showSettings(); };
  addEventListener('keydown', e => { if (t.style.display !== 'none' && (e.key === 'Enter' || e.key === ' ') && !document.querySelector('.modal.on')) { e.preventDefault(); $('tStart').click(); } });
})();

// ---------------- 選單音效：滑過、點選（開始畫面、選角選單、排行榜／設定視窗）----------------
(function () {
  const HOVER = '#title button, #menu .dcard, #menu .ts, #menu .rt, #menu .fchip, #menu button, .modal.top button, #demoP button, #demoP .ds';
  const CLICK = '#title button, #menu .dcard, #menu .ts, #menu .rt, #menu .fchip, #menu button, .modal.top button, #menu input[type=checkbox], #demoP button, #demoP .ds';
  let last = null;
  document.addEventListener('mouseover', e => { const el = e.target.closest && e.target.closest(HOVER); if (!el || el === last || el.disabled) { if (!el) last = null; return; } last = el; sfx('ui_hover'); });
  document.addEventListener('click', e => { const el = e.target.closest && e.target.closest(CLICK); if (!el || el.disabled) return; try { initAudio(); } catch (err) {}
    if (el.id === 'startBtn' || el.id === 'hdPick') return;   // 這兩顆有自己的音效
    sfx(el.id === 'backBtn' || el.id === 'backBtnA' || el.id === 'setX' ? 'ui_back' : 'ui_click'); }, true);
})();
