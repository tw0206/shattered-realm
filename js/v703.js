'use strict';
// ================= 7.03 優化（2026-11-07，清單在 優化規劃_2026-11-07.md）=================
// 這支放在 puppets702.js 之後載入。

// ---------- #2 點召喚物看狀態：頭像依召喚物種類顯示 ----------
// 原本所有友方召喚物都用同一張狐狸頭像。改成：照召喚物的名字（或旗標）對回召喚它的那一招的圖示；對不到的，用主人英雄的頭像。
const SUMMON_PORT = [
  [u => u.ppPup, u => u.ppKind],
  [u => u.bigfox || u.name === TR('靈狐式神') || u.name === TR('大妖狐'), () => 'f_summon'],
  [u => u.name === TR('骷髏戰士') || u.name === TR('骷髏巨人') || u.name === TR('骷髏弓箭手'), () => 'c_reap'],
  [u => u.cannon || u.name === TR('機關弩臺'), () => 'e_turret'],
  [u => u.shadowClone || u.name === TR('殘影'), () => 's_blink'],
  [u => u.name === TR('冰霜分身'), () => 'mq_flip'],
];
function summonPortHtml(u) {
  for (const [hit, sk] of SUMMON_PORT) { let id = null; try { if (hit(u)) id = sk(u); } catch (e) {} if (id && SK[id]) return `<div class="port" style="background:#3a8ab0">${SK[id].icon}</div>`; }
  const o = u.owner && u.owner.def; if (o) return `<div class="port img pt-${u.owner.key}" style="background-color:${o.color}"></div>`;
  return null;
}
const _unitInfoHtml703 = unitInfoHtml;
unitInfoHtml = function (u) { const s = _unitInfoHtml703.apply(this, arguments);
  if (!u || u.kind !== 'summon' || u.team === 'enemy') return s;
  const p = summonPortHtml(u); return p ? s.replace(/^<div class="port"[^>]*>[\s\S]*?<\/div>/, p) : s; };

// ---------- #1 召喚類技能的圖示右下角顯示「場上幾隻」 ----------
// 式神（含大妖狐）、骷髏（戰士、巨人、弓箭手）、機關弩臺、魔偶之書（五本，上限 5 隻）
const SUMMON_COUNT = {
  f_summon: u => u.bigfox || u.name === TR('靈狐式神'),
  c_reap: u => u.name === TR('骷髏戰士') || u.name === TR('骷髏巨人') || u.name === TR('骷髏弓箭手'),
  e_turret: u => u.cannon || u.name === TR('機關弩臺'),
};
function summonCount(h, skId) {
  if (typeof ppIsBook === 'function' && ppIsBook(skId)) return { n: ppOf(h).length, cap: PP.cap };
  const f = SUMMON_COUNT[skId]; if (!f) return null;
  let n = 0; for (const u of units) if (u.alive && u.owner === h && u.kind === 'summon' && f(u)) n++; return { n };
}
const _cmdDefs703 = cmdDefs;
cmdDefs = function () { const a = _cmdDefs703.apply(this, arguments), h = G.player;
  if (!h || G.mode === 'build' || (G.sel && G.sel.kind === 'tower')) return a;
  for (let i = 0; i < 5; i++) { const c = a[i]; if (!c) continue; const id = i < 4 ? h.def.skills[i] : h.book; if (!id) continue;
    const r = summonCount(h, id); if (!r || r.n <= 0) continue;
    c.icon += `<span class="smn">${r.cap ? r.n + '/' + r.cap : '×' + r.n}</span>`; }
  return a; };
(() => { const st = document.createElement('style');
  st.textContent = `.slot .smn,.mbtn .smn{position:absolute;right:2px;bottom:2px;z-index:3;min-width:16px;padding:0 3px;border-radius:7px;background:rgba(20,60,30,.88);border:1px solid #7fe08a;color:#d8ffd8;font-size:11px;font-weight:700;line-height:14px;text-align:center;text-shadow:0 0 2px #000;pointer-events:none}
  .mbtn .smn{font-size:10px}`;
  document.head.appendChild(st); })();

// ---------- #6 遊戲中開商店往下捲，畫面會自己慢慢跳回上面 ----------
// 原因：金幣一變動商店就整個重畫；重畫的那一層有把捲動位置存回去，但外面幾層（書冊子分頁、素材圖示、塔防裝備）
// 之後又改了內容，瀏覽器的「捲動錨點」就自動把位置往上挪一點（每次約 20 像素），金幣一直變就一直往上跑。
// 修法：在最外層記住位置、全部畫完再放回去，並把商店的捲動錨點關掉。
const _renderShop703 = renderShop;
renderShop = function () { const P = $('shopP'), keep = P ? P.scrollTop : 0; const r = _renderShop703.apply(this, arguments); if (P) P.scrollTop = keep; return r; };
(() => { const st = document.createElement('style'); st.textContent = '#shopP{overflow-anchor:none}'; document.head.appendChild(st); })();

// ---------- #5 冥潭淵鏡、人生如戲的無限模式（31 波以後）：隨機首領加入「終焉」 ----------
// 每個首領波，中路那一隻有 1/7 的機會換成「虛蝕之主·終焉」（照樣會狂暴、半血蛻變）。
// 掉落照那個難度的首領：冥潭淵鏡照倒影的機率掉冥淵鏡之碎片；人生如戲照波數掉提魂線絲（drama.js 本來就只看波數）。
const ZY_EX = { chance: 1 / 7 };
const _spawnEnemy703 = spawnEnemy;
spawnEnemy = function (type, lane, w) {
  if (type !== 'boss' || !(w > 30) || lane !== 1 || !G.diff || !(G.diff.mirror || G.diff.drama) || Math.random() >= ZY_EX.chance) return _spawnEnemy703.apply(this, arguments);
  // 暫時把難度的「倒影／戲班」旗標拿掉、第 w 波的首領換成終焉，生成完馬上還原（血量、攻擊倍率照原本難度）
  const keepD = G.diff, keepB = BOSSES[w], bd = Object.assign({}, BOSSES[30], { name: TR`${BOSSES[30].name}·${w} 階` }); let u;
  try { G.diff = Object.assign({}, keepD, { mirror: false, drama: false }); BOSSES[w] = bd; u = _spawnEnemy703.call(this, type, lane, w); }
  finally { G.diff = keepD; if (keepB === undefined) delete BOSSES[w]; else BOSSES[w] = keepB; }
  u.zyEx = keepD.mirror ? 'mirror' : 'drama'; u.name = bd.name;
  msg(TR`虛蝕之主·終焉 再次降臨！`, 'bad');
  return u; };
const _kill703 = kill;
kill = function (u, src) { const was = u && u.alive, r = _kill703.apply(this, arguments);
  if (was && u.zyEx === 'mirror' && G.state === 'play' && typeof ABOOK !== 'undefined' && Math.random() < ABOOK.drop) {
    G.mats.shard = (G.mats.shard || 0) + 1; msg(TR`獲得 🪞冥淵鏡之碎片（現有 ${G.mats.shard} 片）`, 'good'); ft(u.x, u.height + 1.5, u.z, '🪞 +1', '#bfeeff', 22); fxPillar(u.x, u.z, 0xbfeeff, 1.4, 12, 0.9); }
  return r; };

// ---------- #8 合成表改成樹狀圖，每一格都有數值 ----------
// 上面分頁（武器／防具／飾品）選一類；每一件基礎裝備是一棵樹的根，往右拉線到「用到它的裝備」，那件再往右拉到更高階的。
// 一件能做成好幾件，就分岔成好幾條線。需要其他材料的，格子裡寫「另需」。
// 商店：點格子直接買（跟原本一樣）。鑑賞室：點格子把那條路線（往左的材料、往右能做成的）亮起來，再點一次取消。
// 專屬武器在商店只列自己英雄的；鑑賞室另外列成一張「專屬武器用哪件做」的清單，樹上不放（26 把會把樹撐爆）。
const RCP_TABS = [['weapon', TR('武器')], ['armor', TR('防具')], ['acc', TR('飾品')]];
let RCP_TAB = 'weapon';
const rcpStats = it => it.stats ? Object.keys(it.stats).filter(k => STAT_TXT[k]).map(k => STAT_TXT[k](it.stats[k])).join('、') : '';
const rcpPlain = s => String(s || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
function rcpKids(id, h) { return Object.keys(ITEMS).filter(k => { const it = ITEMS[k]; return it.comps && it.comps.includes(id) && (it.cat !== 'sig' || (h && it.hero === h.key)); })
  .sort((a, b) => (ITEMS[a].tier || 1) - (ITEMS[b].tier || 1) || fullCost(a) - fullCost(b)); }
function rcpCard(id, h, buy, from) {
  const it = ITEMS[id], own = h && h.inv.some(v => v && v.id === id), c = h ? costToBuild(h, id, new Set()) : fullCost(id);
  const other = it.comps ? it.comps.filter(x => x !== from) : [], extra = [];
  if (other.length) extra.push(TR`另需 ${other.map(x => ITEMS[x] ? ITEMS[x].icon + ITEMS[x].name : x).join('＋')}`);
  if (it.mats) extra.push(Object.keys(it.mats).map(m => MATS[m] ? MATS[m].icon + MATS[m].name + ' ×' + it.mats[m] : m).join('＋'));
  if (it.recipe) extra.push(TR`配方 💰${it.recipe}`);
  const st = rcpStats(it), note = it.note ? rcpPlain(it.note) : '', who = it.cat === 'sig' && it.hero && HEROES[it.hero] ? `<small class="rcpW">${heroName(it.hero)}</small>` : '';
  const tip = (it.name + '：' + rcpPlain(itemDesc(it))).replace(/"/g, '');
  return `<div class="rcd t${it.tier || 1}${own ? ' ok' : ''}${buy ? ' buy' : ''}" data-rid="${id}" ${buy ? `data-buy="${id}"` : ''} title="${tip}">`
    + `<div class="rh"><i>${it.icon}</i><b>${it.name}</b>${who}${own ? ' ✓' : ''}<em>💰${c}</em></div>${st ? `<div class="rs">${st}</div>` : ''}`
    + `${note ? `<div class="rn">${note.length > 44 ? note.slice(0, 44) + '…' : note}</div>` : ''}${extra.length ? `<div class="rx">${extra.join('　')}</div>` : ''}</div>`;
}
function rcpNode(id, h, buy, from, depth, seen) {
  const kids = depth < 4 ? rcpKids(id, h).filter(k => !seen.has(k)) : [], s2 = new Set(seen); s2.add(id);
  return `<div class="tn">${rcpCard(id, h, buy, from)}${kids.length ? `<div class="tch">${kids.map(k => rcpNode(k, h, buy, id, depth + 1, s2)).join('')}</div>` : ''}</div>`;
}
recipeHtml = function (h, buy) {
  const roots = Object.keys(ITEMS).filter(id => ITEMS[id].cat === RCP_TAB && !ITEMS[id].comps && rcpKids(id, h).length).sort((a, b) => fullCost(a) - fullCost(b));
  let s = `<div class="rcpT" data-rbuy="${buy ? 1 : 0}">`;
  s += `<div class="rtabs">${RCP_TABS.map(([k, n]) => `<button class="rtab${k === RCP_TAB ? ' on' : ''}" data-rcpt="${k}">${n}</button>`).join('')}</div>`;
  s += `<div class="rcpHint">${buy ? TR('左邊是基礎裝備，往右是它能合成的裝備（線分岔＝可以做成好幾種）。點任何一格就直接買，材料已經有的會自動扣抵，綠框＝已持有。') : TR('左邊是基礎裝備，往右是它能合成的裝備（線分岔＝可以做成好幾種）。點一格會把那條路線亮起來。')}</div>`;
  s += `<div class="rtree">${roots.map(id => `<div class="rroot">${rcpNode(id, h, buy, null, 0, new Set())}</div>`).join('')}</div>`;
  if (!h) { const sg = Object.keys(ITEMS).filter(id => ITEMS[id].cat === 'sig' && ITEMS[id].comps);
    s += `<div class="rcpG">${TR('專屬武器（每位英雄一把，只有那位英雄能買）')}</div><div class="rsig">${sg.map(id => { const it = ITEMS[id];
      return `<span title="${rcpPlain(itemDesc(it)).replace(/"/g, '')}">${it.icon} ${it.name}<small class="rcpW">${heroName(it.hero)}</small>＝${it.comps.map(x => ITEMS[x].icon + ITEMS[x].name).join('＋')}</span>`; }).join('')}</div>`; }
  return s + '</div>';
};
document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('.rcpT [data-rcpt]');
  if (t) { e.stopPropagation(); RCP_TAB = t.dataset.rcpt; const box = t.closest('.rcpT'), buy = box.dataset.rbuy === '1';
    box.outerHTML = recipeHtml(buy ? G.player : null, buy); return; }
  const c = e.target.closest && e.target.closest('.rcpT[data-rbuy="0"] .rcd'); if (!c) return;
  const tree = c.closest('.rtree'), was = c.classList.contains('self');
  tree.querySelectorAll('.rcd.hl').forEach(x => x.classList.remove('hl', 'self')); tree.classList.remove('dim'); if (was) return;
  const node = c.parentElement; tree.classList.add('dim'); c.classList.add('self');
  node.querySelectorAll('.rcd').forEach(x => x.classList.add('hl'));
  for (let p = node.parentElement && node.parentElement.closest('.tn'); p; p = p.parentElement && p.parentElement.closest('.tn')) p.firstElementChild.classList.add('hl');
}, true);
(() => { const st = document.createElement('style'); st.textContent = `
.rcpT{grid-column:1/-1}.rtabs{display:flex;gap:8px;margin:2px 0 6px}
.rtab{padding:6px 20px;font-size:15px;font-weight:bold;border-radius:6px;border:1px solid #6a5630;background:#1c160d;color:#e6d9b0;cursor:pointer}.rtab.on{background:#5a4320;color:#ffe9a8;border-color:#d8b060}
.rtree{overflow-x:auto;padding:4px 2px 8px}.rroot{padding:6px 0;border-bottom:1px dashed rgba(106,86,48,.5)}
.tn{display:flex;align-items:center}
.tch{display:flex;flex-direction:column;margin-left:18px;position:relative}
.tch::before{content:'';position:absolute;left:-18px;top:50%;width:18px;border-top:2px solid #8a7038}
.tch>.tn{position:relative;padding-left:18px}
.tch>.tn::before{content:'';position:absolute;left:0;top:50%;width:18px;border-top:2px solid #8a7038}
.tch>.tn::after{content:'';position:absolute;left:0;top:0;bottom:0;border-left:2px solid #8a7038}
.tch>.tn:first-child::after{top:50%}.tch>.tn:last-child::after{bottom:50%}.tch>.tn:only-child::after{display:none}
.rcd{flex:none;width:210px;margin:3px 0;padding:4px 7px;border-radius:7px;border:1px solid #6a5630;background:#1c160d;color:#e6d9b0;font-size:12px;line-height:1.35}
.rcd .rh{display:flex;align-items:center;gap:4px}.rcd .rh b{flex:1;font-size:13px;color:#ffe9a8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rcd .rh em{font-style:normal;color:#ffd23e;font-size:11px}
.rcd .rh i{font-style:normal}.rcd .rs{color:#9fe0a8}.rcd .rn{color:#c9b98a;font-size:11px}.rcd .rx{color:#b9a0ff;font-size:11px}
.rcd.t2{border-color:#8a74d0}.rcd.t2 .rh b{color:#cdb8ff}.rcd.t3{border-color:#d08040}.rcd.t3 .rh b{color:#ffb070}
.rcd.ok{border-color:#4a9a5a;background:#12301a}.rcd.buy{cursor:pointer}.rcd.buy:hover{border-color:#ffd76a;background:#2a2010}
.rcpT[data-rbuy="0"] .rcd{cursor:pointer}.rtree.dim .rcd{opacity:.3}.rtree.dim .rcd.hl,.rtree.dim .rcd.self{opacity:1;box-shadow:0 0 0 2px #ffd76a}.rtree.dim .rcd.self{box-shadow:0 0 0 3px #fff2a0}
.rsig{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12px;color:#e6d9b0}.rsig span{padding:1px 6px;border:1px solid #6a5630;border-radius:8px}
@media (max-width:700px){.rcd{width:170px}.tch{margin-left:12px}.tch::before{left:-12px;width:12px}.tch>.tn{padding-left:12px}.tch>.tn::before{width:12px}}`;
  document.head.appendChild(st); })();

// ---------- #4 梅巧兒 R 覺醒「劍陣挪移」：劍陣期間按 R 直接把劍陣叫回身邊（不用選位置、不耗魔力）----------
// 效果寫在 hero24.js（mqCanMove／mqArrMove）；這裡只讓技能鍵在那段時間變成「按了就放」
{ const t0 = SK.mq_array.target, m0 = SK.mq_array.mana, now = () => { const h = G.player && RAW(G.player); return isMq(h) && mqCanMove(h); };
  Object.defineProperty(SK.mq_array, 'target', { get: () => now() ? 'none' : t0, configurable: true });
  Object.defineProperty(SK.mq_array, 'mana', { get: () => now() ? 0 : m0, configurable: true }); }

// ================= #9 表一：升級不明顯的招式，補上跟著等級成長的效果 =================
// （梅巧兒 W、刑無私 W、寒月 W、蘇硯 E、莫緹絲 E 直接改在各自的檔案；這裡是要包函式的四招）

// ---------- 夜鴉 W 煙霧彈：煙霧裡的友方有機率閃過敵人的普攻（10% → 25%）----------
// 煙霧的位置由 data2.js 的煙霧彈推進 N_SMOKES
const N_SMOKES = [];
const nSmokeDodge = u => { let p = 0; for (let i = N_SMOKES.length - 1; i >= 0; i--) { const s = N_SMOKES[i]; if (G.t > s.end) { N_SMOKES.splice(i, 1); continue; }
  if (dist2(u.x, u.z, s.x, s.z) < s.r * s.r) p = Math.max(p, 0.05 + 0.05 * s.L); } return p; };

// ---------- 瑟蓮 W 聖盾術：結束時回復這段期間擋下傷害的 20% → 50% ----------
const pShieldPct = L => 0.1 + 0.1 * Math.max(1, L || 1);
{ const c0 = SK.p_shield.cast, d0 = SK.p_shield.desc;
  SK.p_shield.cast = function (h, L) { const r = c0.apply(this, arguments), u = RAW(h), b = u.buffs && u.buffs.find(x => x.id === 'divine');
    if (b && !b.pSh) { const e0 = b.end, k = pShieldPct(L); b.pSh = { v: 0 }; u.pShTrack = b.pSh;
      b.end = function (w) { if (e0) e0.apply(this, arguments); if (w.pShTrack === b.pSh) w.pShTrack = null; const amt = b.pSh.v * k;
        if (amt > 1 && w.alive) { healUnit(w, amt); fxRing(w.x, w.z, 1.8, 0xfff0a0, 0.45); if (FX.length < 215) fxBurst(w.x, 1.4, w.z, 0xfff0a0, 10, 4, 0.16, 0.45); } }; }
    return r; };
  SK.p_shield.desc = L => d0(L) + TR`<br>聖盾結束時，回復這段期間擋下傷害的 ${Math.round(pShieldPct(L) * 100)}%。`; }
// 無敵時傷害不會進來，所以在最前面先記下「本來會受到多少」
{ const _dm = damage;
  damage = function (src, tgt, amt) { if (tgt && tgt.pShTrack && tgt.invuln && tgt.alive && amt > 0) tgt.pShTrack.v += amt; return _dm.apply(this, arguments); }; }

// ---------- 柳風 E 太和清興訣：詠唱完成後 8 秒內，下一次冰火爆傷害 +10% → +40% ----------
const LF_CALM_T = 8, lfCalmK = L => 0.1 * Math.max(1, L || 1);
{ const _dc = doCast;
  doCast = function (h, slot, sk, L) { const r = _dc.apply(this, arguments), u = RAW(h);
    if (isLf(u) && u.lfGo && (u.skillLv[2] || 0) > 0) { u.lfCalmB = G.t + LF_CALM_T; u.lfCalmK = lfCalmK(u.skillLv[2]); }
    return r; }; }
{ const _lb = lfBoom;
  lfBoom = function (u, h) { if (!(h && h.lfCalmB > G.t)) return _lb.apply(this, arguments);
    const m = 1 + (h.lfCalmK || 0), b0 = LF.boom, m0 = LF.boomMul; h.lfCalmB = 0; LF.boom = lv => b0(lv) * m; LF.boomMul = m0 * m;
    try { return _lb.apply(this, arguments); } finally { LF.boom = b0; LF.boomMul = m0; if (FX.length < 215) fxRing(u.x, u.z, LF.boomR, 0xfad68a, 0.4); } };
  const d0 = SK.lf_calm.desc;
  SK.lf_calm.desc = L => d0(L).replace('%。', '%。' + TR`詠唱完成後 ${LF_CALM_T} 秒內，下一次冰火爆的傷害 +${Math.round(lfCalmK(L) * 100)}%。`); }

// ---------- 伊格尼斯 W 炎：劍氣變寬（打中時旁邊的敵人也受傷）、傷害小幅成長 ----------
const igFlameW = L => 0.8 + 0.2 * Math.max(1, L || 1), igFlameMul = L => 1 + 0.05 * (Math.max(1, L || 1) - 1), IG_FLAME_SPLASH = 0.3;
{ const d0 = SK.i_flame.desc;
  SK.i_flame.desc = L => d0(L) + TR`<br>劍氣寬 ${igFlameW(L).toFixed(1)}：打中時旁邊（${igFlameW(L).toFixed(1)} 範圍）的敵人也受到 ${Math.round(IG_FLAME_SPLASH * 100)}% 傷害；劍氣傷害 ${Math.round(igFlameMul(L) * 100)}%。`; }
{ const _pl = igProjLook;
  igProjLook = function (h, tg) { _pl.apply(this, arguments); const p = PROJ[PROJ.length - 1], L = h.skillLv ? h.skillLv[1] : 1;
    if (p && p.src === h && p.m.children.length) p.m.children[p.m.children.length - 1].scale.multiplyScalar(igFlameW(L)); }; }

// ---------- 普攻打中的那一刻：煙霧閃避、伊格尼斯的寬劍氣 ----------
{ const _ah = attackHit;
  attackHit = function (u, t) {
    if (u && t && u.team === 'enemy' && t.team === 'ally' && N_SMOKES.length) { const p = nSmokeDodge(t); if (p > 0 && Math.random() < p) { ft(t.x, (t.height || 2) + 0.4, t.z, TR('閃避'), '#c8c8e0', 13); return; } }
    if (!u || !t || !isIgnis(u) || u.proj !== 0xff8a30 || !(u.skillLv && u.skillLv[1] > 0)) return _ah.apply(this, arguments);
    const L = u.skillLv[1], mul = igFlameMul(L), b = mul > 1 ? { id: 'igFlameMul', dmg: (mul - 1) * getDmg(u) } : null;
    if (b) u.buffs.push(b);
    let r; try { r = _ah.apply(this, arguments); } finally { if (b) { const i = u.buffs.indexOf(b); if (i >= 0) u.buffs.splice(i, 1); } }
    const W = igFlameW(L), D = getDmg(u) * IG_FLAME_SPLASH; for (const e of enemiesInRadius(t.x, t.z, W)) if (e !== t) damage(u, e, D, false);
    return r; }; }

// 莫緹絲 E 的範圍圈跟著等級變大
addEventListener('DOMContentLoaded', () => { if (typeof SK_IND !== 'undefined' && !SK_IND.c_curse) SK_IND.c_curse = { t: 'circle', r: (h, L) => 5.5 + 0.5 * L }; });

// ================= #9 表三：「最後再爆一次」型的覺醒換成新玩法 =================
// （梅巧兒 R「劍陣挪移」寫在 hero24.js；巴雷特 R 的轟炸狀態記在 hero22.js）

// ---------- 希芙拉 Q 覺醒「引力星核」：爆炸處留一顆小引力星把敵人往中心拉；跟 W 重力井疊在一起就合體成黑洞 ----------
const MG_STAR = { splitR: 5.2, T: 2, R: 3.8, pull: 3.2, holeT: 2.5, holeR: 7, holePull: 6.5 };
const MG_WELLS = [], MG_CORES = [];
{ const c0 = SK.m_grav.cast;
  SK.m_grav.cast = function (h, L, x, z) { const r = c0.apply(this, arguments); MG_WELLS.push({ x, z, r: awOn(h, 'm_grav') ? 7 : 5, end: G.t + 4, hole: false }); return r; }; }
function mgPull(x, z, R, spd, dt) { for (const e of enemiesInRadius(x, z, R)) { if (e.boss) continue; const dx = x - e.x, dz = z - e.z, d = Math.hypot(dx, dz); if (d > 0.5) { e.x += dx / d * spd * dt; e.z += dz / d * spd * dt; } } }
function mgStar(h, L, x, z) { const g = new THREE.Group(), disk = new THREE.Mesh(DISC_GEO, fxMat(0xb080ff, 0.45, SWIRL_TEX)), core = new THREE.Sprite(glowMat(0xe0c0ff, 0.95));
  disk.rotation.x = -Math.PI / 2; disk.position.y = 0.17; disk.scale.setScalar(MG_STAR.R); core.position.y = 1.2; g.add(disk, core); g.position.set(x, 0, z);
  addFx(g, MG_STAR.T, (f, k, dt) => { dt = dt || 0.016; disk.rotation.z += dt * 6; const s = 0.9 + 0.25 * Math.sin(f.t * 14); core.scale.set(s, s, 1); disk.material.opacity = 0.45 * (k > 0.8 ? (1 - k) / 0.2 : 1); mgPull(x, z, MG_STAR.R, MG_STAR.pull, dt); }); }
// 黑洞：在重力井的位置張開，吸力加倍、中心的敵人動彈不得，最後坍縮爆炸
function mgHole(h, L, w) { w.hole = true; const x = w.x, z = w.z, R = MG_STAR.holeR, D = 90 + 55 * L, disk = new THREE.Mesh(DISC_GEO, fxMat(0x2a0860, 0.75, SWIRL_TEX)), core = new THREE.Sprite(glowMat(0x7a3cff, 0.9));
  disk.rotation.x = -Math.PI / 2; disk.position.set(x, 0.2, z); disk.scale.setScalar(R); core.position.set(x, 1.4, z); core.scale.set(2.4, 2.4, 1); scene.add(core); MG_CORES.push(core); let acc = 0;
  if (h.isPlayer) ft(x, 4, z, TR('黑洞'), '#c8a0ff', 18); fxRing(x, z, R, 0x9a5cff, 0.6); sfx('boom2');
  addFx(disk, MG_STAR.holeT, (f, k, dt) => { dt = dt || 0.016; disk.rotation.z += dt * 9; acc += dt; mgPull(x, z, R, MG_STAR.holePull, dt);
    for (const e of enemiesInRadius(x, z, 2)) stun(e, 0.25);
    if (acc >= 0.5) { acc -= 0.5; for (const e of enemiesInRadius(x, z, R)) damage(h, e, D * 0.25, true); } },
    () => { scene.remove(core); for (const e of enemiesInRadius(x, z, 6)) { damage(h, e, D * 1.5, true); stun(e, 1); }
      fxRing(x, z, 6, 0x9a5cff, 0.6); fxBurst(x, 1, z, 0xe0c0ff, 30, 12, 0.3, 0.6); fxPillar(x, z, 0x7a3cff, 2, 10, 0.5); G.shake = Math.max(G.shake, 0.6); sfx('boom'); }); }
awReg('m_star', { name: TR('引力星核'), d: () => TR`爆炸後分裂成 4 顆小星彈向四周飛散，各自在 5 距離外再爆炸一次（${MG_STAR.splitR} 範圍，大到連原本爆炸的中心都會被四顆一起炸到，每顆 60% 傷害）；爆炸處同時留下一顆小引力星 ${MG_STAR.T} 秒，把附近（${MG_STAR.R} 範圍）的敵人往中心拉（首領拉不動）。打在 W 重力井裡時，兩個合體變成黑洞 ${MG_STAR.holeT} 秒：${MG_STAR.holeR} 範圍強力吸引、中心的敵人動彈不得，最後坍縮爆炸並暈眩 1 秒。`,
  cast(h, L, x, z) { shootPoint(h, x, z, 24, 0xc9a0ff, 0.5, () => {
      for (const e of enemiesInRadius(x, z, 3.5)) damage(h, e, 90 + 55 * L, true); fxRing(x, z, 3.5, 0xc9a0ff, 0.5); fxBurst(x, 0.8, z, 0xe0c0ff, 14, 7); sfx('boom2');
      for (let i = MG_WELLS.length - 1; i >= 0; i--) if (G.t > MG_WELLS[i].end) MG_WELLS.splice(i, 1);
      const w = MG_WELLS.find(w => !w.hole && dist2(x, z, w.x, w.z) < w.r * w.r);
      if (w) mgHole(h, L, w); else mgStar(h, L, x, z);
      // 原本的「星塵四散」保留：分裂成 4 顆小星彈往四周飛，5 距離外再爆一次；範圍 MG_STAR.splitR（5.2）比 5 大，原本爆炸中心的敵人會吃到四發
      const a0 = rand(0, 1.57); for (let i = 0; i < 4; i++) { const a = a0 + i * 1.5708, px = x + Math.cos(a) * 5, pz = z + Math.sin(a) * 5;
        spawnProj({ src: h, sx: x, sz: z, sy: 1, px, pz, speed: 14, color: 0xe0c0ff, size: 0.32, onArrive: () => { for (const e of enemiesInRadius(px, pz, MG_STAR.splitR)) damage(h, e, (90 + 55 * L) * 0.6, true); fxRing(px, pz, MG_STAR.splitR, 0xc9a0ff, 0.4); fxBurst(px, 0.6, pz, 0xe0c0ff, 8, 5); } }); } }); sfx('shoot'); } });

// ---------- 獨缺敗 Q 覺醒「劍氣傳承」：時間到的氣劍插進地上變劍樁；在劍樁附近放 W、E，劍樁飛起來加入那一招 ----------
const DQ_STAKE = { T: 10, max: 12, wR: 12, eR: 2 };
const DQ_STAKES = [];
function dqStakeAdd(h, x, z) { if (DQ_STAKES.filter(s => s.h === h).length >= DQ_STAKE.max) return;
  const c = SW_COL.q, g = new THREE.Group(), m = new THREE.Mesh(SW_GEO, M(c[0], c[1])); m.castShadow = false; g.add(m, mk(GEO.box, M(c[0], c[1]), 0, 0, -0.62, 0.42, 0.06, 0.08));
  const gl = new THREE.Sprite(glowMat(c[1], 0.6)); gl.scale.set(1.2, 1.2, 1); g.add(gl); g.rotation.x = Math.PI / 2; g.position.set(x, 0.9, z);
  const st = { h, x, z, used: false };
  addFx(g, DQ_STAKE.T, (f, k) => { if (st.used) { g.visible = false; f.t = f.dur; return; } gl.material.opacity = 0.45 + 0.2 * Math.sin(f.t * 5); if (k > 0.85) g.position.y = 0.9 - (k - 0.85) / 0.15 * 1.2; },
    () => { const i = DQ_STAKES.indexOf(st); if (i >= 0) DQ_STAKES.splice(i, 1); });
  DQ_STAKES.push(st); fxRing(x, z, 0.9, 0x9fe8ff, 0.35); if (FX.length < 215) fxBurst(x, 0.3, z, 0xdff6ff, 5, 3, 0.12, 0.3); }
// 把附近的劍樁拔起來，變成這一招的飛劍（從劍樁的位置飛起來）
function dqStakeRise(h, x, z, R, make) { let n = 0; for (const st of DQ_STAKES.slice()) { if (st.used || st.h !== h || dist2(st.x, st.z, x, z) > R * R) continue; st.used = true;
    const s = make(); if (!s) continue; s.x = st.x; s.z = st.z; s.g.position.set(st.x, 1.7, st.z); fxPillar(st.x, st.z, 0x9fe8ff, 0.4, 4, 0.4); n++; }
  if (n && h.isPlayer) ft(h.x, h.height + 1.2, h.z, TR`劍樁 ×${n}`, '#bff4ff', 15); return n; }
dqAwBurst = function (h, s) { if (!awOn(h, 'd_qi') || s.noStake) return; dqStakeAdd(h, s.x, s.z); };
{ const cw = SK.d_blood.cast, ce = SK.d_forest.cast;
  SK.d_blood.cast = function (h, L) { const r = RAW(h), before = new Set(r.swords || []), out = cw.apply(this, arguments);
    if (awOn(r, 'd_qi')) { const nw = (r.swords || []).find(s => s.type === 'w' && !before.has(s)); if (nw) dqStakeRise(r, r.x, r.z, DQ_STAKE.wR, () => swordAdd(r, 'w', 8, nw.mul, { L: nw.L, prey: nw.prey })); }
    return out; };
  SK.d_forest.cast = function (h, L, x, z) { const r = RAW(h), out = ce.apply(this, arguments);
    if (awOn(r, 'd_qi')) dqStakeRise(r, x, z, DQ.eR(L) + DQ_STAKE.eR, () => swordAdd(r, 'q', 6, 0.35, { L, noStake: true }));
    return out; }; }
awReg('d_qi', { name: TR('劍氣傳承'), d: () => TR`時間到的氣劍不會消失，而是插進地上變成劍樁 ${DQ_STAKE.T} 秒（最多 ${DQ_STAKE.max} 根）。在劍樁附近施放 W 以血凝劍（${DQ_STAKE.wR} 範圍內）或 E 以劍成林（劍陣範圍內），劍樁會全部飛起來加入那一招：W 變成血劍、E 變成在劍陣裡飛的氣劍。`, cast: _same });

// ---------- 獨缺敗 R 覺醒「人劍合一」：化劍期間每殺一隻敵人，延長 0.5 秒（最多 +4 秒）----------
// 原本結束時「所有飛劍合成巨劍斬下」保留（awaken6.js 的 dqAwFinal），這裡只加延長
const DQ_ONE = { add: 0.5, max: 4 };
{ const _kl = kill;
  kill = function (u, src) { const was = u && u.alive, r = _kl.apply(this, arguments);
    if (was && u.team === 'enemy' && src) { const h = RAW(src); if (h && h.kind === 'hero' && h.key === 'duqu' && awOn(h, 'd_ult')) { const b = h.buffs.find(x => x.id === 'duqu_r');
      if (b && (b.dqExt || 0) < DQ_ONE.max) { const a = Math.min(DQ_ONE.add, DQ_ONE.max - (b.dqExt || 0)); b.dqExt = (b.dqExt || 0) + a; b.dur += a;
        if (h.isPlayer) ft(h.x, (h.height || 2) + 1.4, h.z, TR`化劍 +${a} 秒`, '#bff4ff', 13); } } }
    return r; }; }
awReg('d_ult', { name: TR('人劍合一'), d: g => TR`化劍期間每殺一隻敵人，化劍時間延長 ${DQ_ONE.add} 秒（最多延長 ${DQ_ONE.max} 秒）；結束時所有飛劍合成一把巨劍斬下，對 7 範圍造成 ${Math.round(500 * (g || 1))} 傷害並暈眩 1.5 秒。`, cast: _same });

// ---------- 巴雷特 R 覺醒「火力指引」：轟炸期間普攻打到哪裡，就追加一發小砲彈 ----------
{ const _ah = attackHit;
  attackHit = function (u, t) { const r = _ah.apply(this, arguments), h = u && RAW(u);
    if (h && t && h.btGuide && G.t < h.btGuide.end && h.key === 'barrett') { const q = h.btGuide, x = t.x, z = t.z; rgLater(0.05, () => btShell2(q.hp, q.L, x, z, BT.rBoom * 0.8, 0.6)); }
    return r; }; }

// ================= 7.03 打包後追加：商店合成表 =================
// 1. 合成表「武器」分頁最上面加一列「專屬武器」：只列自己英雄那把（它的材料多半是飾品類，原本只藏在「飾品」分頁的樹裡）
// 2. 錢不夠、素材不夠：價錢與素材文字變紅色（跟一般商店一樣）
// 3. 合成表不再是商店的一個分頁，改成標題「兩界行商」右邊的按鈕，點了跳出一個視窗
{ const i = SHOP_TABS.findIndex(t => t[0] === 'recipe'); if (i >= 0) SHOP_TABS.splice(i, 1); }
// 錢夠不夠：玩家用全隊的金幣
const rcpGold = h => h ? (h.isPlayer ? G.gold : h.gold) : Infinity;
{ const _card = rcpCard;
  rcpCard = function (id, h, buy, from) { let s = _card.apply(this, arguments); if (!h) return s;
    const it = ITEMS[id], c = costToBuild(h, id, new Set()), own = h.inv.some(v => v && v.id === id);
    if (!own && rcpGold(h) < c) s = s.replace('<em>💰', '<em class="no">💰');
    if (it.mats) for (const m in it.mats) { if (!MATS[m] || (G.mats[m] || 0) >= it.mats[m]) continue; const t = MATS[m].icon + MATS[m].name + ' ×' + it.mats[m]; s = s.replace(t, `<u class="no">${t}</u>`); }
    return s; }; }
{ const _rh = recipeHtml;
  recipeHtml = function (h, buy) { let s = _rh.apply(this, arguments);
    if (!h || RCP_TAB !== 'weapon') return s;
    const sg = Object.keys(ITEMS).filter(id => ITEMS[id].cat === 'sig' && ITEMS[id].comps && ITEMS[id].hero === h.key); if (!sg.length) return s;
    const row = sg.map(id => { const c0 = ITEMS[id].comps[0];
      return `<div class="rroot rsigRow"><div class="tn">${rcpCard(c0, h, buy, null)}<div class="tch"><div class="tn">${rcpCard(id, h, buy, c0)}</div></div></div></div>`; }).join('');
    return s.replace('<div class="rtree">', `<div class="rtree"><div class="rcpG">${TR('專屬武器')}</div>${row}<div class="rcpG">${TR('一般武器')}</div>`); }; }

// ---------- 合成表視窗 ----------
const rcpM = document.createElement('div'); rcpM.className = 'modal top'; rcpM.id = 'rcpM';
rcpM.innerHTML = '<div class="panel" id="rcpP"></div>'; document.body.appendChild(rcpM);
const rcpOpen = () => rcpM.classList.contains('on');
function rcpRender() { const P = $('rcpP'), y = P.scrollTop, h = G.player; if (!h) return;
  P.innerHTML = TR`<div class="rcpHd"><h2>📜 合成表</h2><span class="g">💰 ${G.gold}</span><button class="gbtn" id="rcpX">關閉</button></div>`
    + (nearShop(h) ? '' : TR`<div class="c-r" style="margin:2px 0 4px">⚠ 英雄需要回到萬界之心附近才能購買（可使用回城卷軸）。</div>`)
    + `<div style="font-size:13px;color:#e9dcb0;margin-bottom:4px">${TR('持有素材：')}${matsHtml()}</div>` + recipeHtml(h, true);
  P.scrollTop = y; }
function rcpShow(on) { rcpM.classList.toggle('on', on); if (on) { $('rcpP').scrollTop = 0; rcpRender(); } }
rcpM.addEventListener('click', e => {
  if (e.target === rcpM || e.target.id === 'rcpX') return rcpShow(false);
  const c = e.target.closest('[data-buy]'); if (!c) return; const h = G.player;
  if (!nearShop(h)) return err(TR('英雄需要回到萬界之心附近才能購買'));
  const r = buyItem(h, c.dataset.buy); if (r) err(r); else { sfx('coin'); renderShop(); } });
// Esc 先關合成表；商店關掉時合成表一起關
addEventListener('keydown', e => { if (e.key === 'Escape' && rcpOpen()) { e.stopImmediatePropagation(); e.preventDefault(); rcpShow(false); } }, true);
new MutationObserver(() => { if (!$('shopM').classList.contains('on') && rcpOpen()) rcpShow(false); }).observe($('shopM'), { attributes: true, attributeFilter: ['class'] });
{ const _rs = renderShop;
  renderShop = function () { if (shopTab === 'recipe') shopTab = 'craft';
    _rs.apply(this, arguments);
    const h2 = $('shopP').querySelector('h2'); if (h2 && !h2.querySelector('.rcpBtn')) h2.insertAdjacentHTML('beforeend', TR`<button class="gbtn rcpBtn" id="rcpBtn">📜 合成表</button>`);
    if (rcpOpen()) rcpRender(); }; }
$('shopP').addEventListener('click', e => { if (e.target.closest('#rcpBtn')) { e.stopPropagation(); rcpShow(true); } });
(() => { const st = document.createElement('style'); st.textContent = `
#rcpP{width:1180px;max-width:96vw;height:88vh}
#rcpP .rcpHd{display:flex;align-items:center;gap:16px;position:sticky;top:-16px;z-index:3;margin:-16px -20px 6px;padding:12px 20px 8px;background:linear-gradient(#2e261b,#241d14);border-bottom:1px solid #6a5630}
#rcpP .rcpHd h2{flex:1;margin:0}#rcpP .rcpHd .g{color:#ffd23e;font-size:18px}
#shopP h2 .rcpBtn{margin-left:14px;vertical-align:middle;font-size:15px;padding:4px 14px}
.rcd .rh em.no,.rcd u.no{color:#ff6a5a}.rcd u.no{text-decoration:none}
.rsigRow{border-bottom:none}`;
  document.head.appendChild(st); })();

// ================= #9 表二：覺醒只是數字變大的 7 招，加上新玩法（原本的覺醒效果全部保留）=================
// 改名、在原本的覺醒說明後面接上新效果：直接改 AW 表（施放流程不變，所以不用再包一次 awReg）
const awRename = (sid, name, extra) => { const a = AW[sid]; if (!a) return; const d0 = a.d; a.name = name; a.d = (...v) => d0(...v) + '<br>' + extra(...v); };

// ---------- 伊格尼斯 E「三昧真火」：火、炎、焱三個姿態都開著時，焱彈過的敵人之間連成火線 ----------
// 火線留 IG_SM.T 秒，其他敵人碰到就被點燃（燒 IG_SM.burnT 秒）。同一位伊格尼斯每 IG_SM.gap 秒最多拉一次，場上最多 IG_SM.max 條
const IG_SM = { T: 3, w: 1.1, burnT: 3, gap: 0.4, max: 30, burn: 15, burnK: 0.08 }, IG_LINES = [];
// 焱一跳一跳落地時呼叫（hero13.js）：這一下普攻有拿到三昧真火的「令牌」，就在這一段拉火線
function igHopHook(u, tok, a, b) { if (tok) igLine(u, a.x, a.z, b.x, b.z); }
function igSmOn(u) { return awOn(u, 'i_blaze') && igOn(u, 0) && igOn(u, 1) && igOn(u, 2); }
function igBurn(h, e) { const g = awG(h), per = IG_SM.burn * g + getDmg(h) * IG_SM.burnK, src = castProxy(h, SK.i_blaze);
  const fresh = !e.buffs.some(b => b.id === 'igsm'); if (fresh && FX.length < 200) ft(e.x, (e.height || 2) + 0.3, e.z, TR('點燃'), '#ff8a30', 13);
  addBuff(e, { id: 'igsm', dur: IG_SM.burnT, tk: 0, tick(v, dt, b) { b.tk += dt; if (b.tk < 0.5) return; b.tk -= 0.5; damage(src, v, per, true); if (v.alive && FX.length < 200) fxBurst(v.x, 1, v.z, 0xff6a20, 2, 2, 0.12, 0.3); } }); }
function igLine(h, x0, z0, x1, z1) { const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz); if (len < 0.5) return;
  const m = new THREE.Group(), pl = new THREE.Mesh(IG_PLANE, igMat(igTex().glow, 0.85)); pl.rotation.x = -Math.PI / 2; pl.scale.set(IG_SM.w * 1.6, len, 1); m.add(pl);
  m.position.set((x0 + x1) / 2, 0.4, (z0 + z1) / 2); m.rotation.y = Math.atan2(dx, dz);
  const L = { x0, z0, nx: dx / len, nz: dz / len, len, h }; IG_LINES.push(L); let acc = 0;
  addFx(m, IG_SM.T, (f, k, dt) => { pl.material.opacity = 0.85 * (1 - k * 0.6); acc += dt; if (acc < 0.25) return; acc -= 0.25;
    for (const e of units) { if (!isFoe(e)) continue; const rx = e.x - x0, rz = e.z - z0, al = rx * L.nx + rz * L.nz; if (al < 0 || al > len) continue; if (Math.abs(rx * L.nz - rz * L.nx) < IG_SM.w + e.radius) igBurn(h, e); }
    if (FX.length < 190) { const q = Math.random() * len; fxBurst(x0 + L.nx * q, 0.5, z0 + L.nz * q, 0xff7020, 2, 3, 0.2, 0.4); } },
    () => { const i = IG_LINES.indexOf(L); if (i >= 0) IG_LINES.splice(i, 1); }); }
{ const _ie = igExtra;
  igExtra = function (u, t) { const sm = igSmOn(u) && G.t - (u.igSmT || 0) >= IG_SM.gap && IG_LINES.length < IG_SM.max; if (sm) u.igSmT = G.t; u.igSmTok = sm ? {} : null;
    try { return _ie.apply(this, arguments); } finally { u.igSmTok = null; } }; }
awRename('i_blaze', TR('連鎖引爆・三昧真火'), g => TR`【三昧真火】火、炎、焱三個姿態都開著時，焱彈過的敵人之間連成火線 ${IG_SM.T} 秒；其他敵人碰到火線會被點燃 ${IG_SM.burnT} 秒（每 0.5 秒 ${Math.round(IG_SM.burn * (g || 1))}＋${Math.round(IG_SM.burnK * 100)}% 攻擊力）。`);

// ---------- 蘇硯 E「化敵為墨」：每 5 秒把陣內最強的一隻（不含首領）變成墨色傀儡，替你打同伴，時間到化成墨水爆開 ----------
// 傀儡用的是「混」字陣原本的混亂（打同伴），只是時間固定、挑最強的、結束時爆開
const SY_INK = { gap: 5, T: 4, R: 4, d: L => 80 + 60 * L, k: 0.8 };
function syInkBoom(e, c) { const h = c.h; if (!h) return; const src = castProxy(h, SK.sy_chaos), dm = SY_INK.d(c.inkL || 1) + getDmg(h) * SY_INK.k;
  for (const o of enemiesInRadius(e.x, e.z, SY_INK.R)) damage(src, o, dm, true);
  syBlot(e.x, e.z, SY_INK.R * 0.9, 0.6, SY.ink, 0.6); syInk(e.x, 1.2, e.z, 16, 6, 0.2, 0.6); fxRing(e.x, e.z, SY_INK.R, 0x202024, 0.5); sfx('y_seal'); }
{ const _ft = syFormTick;
  syFormTick = function (dt) { _ft.apply(this, arguments);
    for (const f of SY_F) { if (f.kind !== 'chaos' || !f.aw || f.enemy) continue; f.inkT = (f.inkT === undefined ? SY_INK.gap - 0.5 : f.inkT) + dt; if (f.inkT < SY_INK.gap) continue;
      const e = enemiesInRadius(f.x, f.z, SY.R).filter(o => !o.boss && !o.neutral && !o.syCf && o.alive).sort((p, q) => q.maxHp - p.maxHp)[0]; if (!e) continue; f.inkT = 0;
      syConfuse(f, e); if (!e.syCf) continue; e.syCf.t = SY_INK.T; e.syCf.inkL = f.L; e.syInk = true;
      ft(e.x, e.height + 0.8, e.z, TR('墨傀'), '#d8d8e8', 17); syInk(e.x, e.height, e.z, 10, 4, 0.18, 0.5); } }; }
{ const _ct = syConfuseTick;
  syConfuseTick = function (dt) { const ink = SY_CF.filter(e => e && e.syInk && e.syCf).map(e => [e, e.syCf]); _ct.apply(this, arguments);
    for (const [e, c] of ink) if (!e.syCf || !e.alive) { e.syInk = false; syInkBoom(e, c); } }; }
awRename('sy_chaos', TR('指鹿為馬・化敵為墨'), () => TR`【化敵為墨】每 ${SY_INK.gap} 秒把陣內最大生命最高的一隻敵人（首領除外）變成墨色傀儡 ${SY_INK.T} 秒，替你打牠的同伴；時間到化成墨水爆開，對 ${SY_INK.R} 範圍造成 ${SY_INK.d(1)}／${SY_INK.d(2)}／${SY_INK.d(3)}／${SY_INK.d(4)}＋${Math.round(SY_INK.k * 100)}% 攻擊力的傷害。`);

// ---------- 獨缺敗 W「以命換劍」：自己每掉 10% 生命，自動凝出一把血劍（血越少劍越多）----------
const DQ_LIFE = { step: 0.1, life: 8, max: 12 };
function dqLifeSword(h) { const L = h.skillLv[1] || 0; if (!L || (h.swords || []).filter(s => s.type === 'w').length >= DQ_LIFE.max) return false;
  const t = enemiesInRadius(h.x, h.z, 12).sort((a, b) => b.maxHp - a.maxHp)[0], mul = t ? clamp(t.maxHp * 0.05 / Math.max(1, getDmg(h)), 0.2, DQ.wCap(L)) : 0.2;
  swordAdd(h, 'w', DQ_LIFE.life, mul, { L, prey: t || null }); fxBurst(h.x, 1.6, h.z, 0xff3050, 8, 4, 0.2, 0.4); return true; }
{ const _dm = damage;
  damage = function (src, tgt, amt) { const was = tgt && tgt.kind === 'hero' && tgt.key === 'duqu' && tgt.alive ? tgt.hp : -1, r = _dm.apply(this, arguments);
    if (was > 0 && tgt.alive && tgt.hp < was && awOn(tgt, 'd_blood')) { const m0 = Math.floor(was / tgt.maxHp / DQ_LIFE.step), m1 = Math.floor(tgt.hp / tgt.maxHp / DQ_LIFE.step);
      let n = 0; for (let i = m1; i < m0 && n < 3; i++) if (dqLifeSword(tgt)) n++; if (n) { ft(tgt.x, tgt.height + 0.5, tgt.z, TR('以命換劍'), '#ff5060', 14); sfx('zap'); } }
    return r; }; }
awRename('d_blood', TR('血祭・以命換劍'), g => TR`【以命換劍】自己每掉 10% 生命，就自動凝出一把血劍（持續 ${DQ_LIFE.life} 秒，最多 ${DQ_LIFE.max} 把）——血越少，劍越多。`);

// ---------- 刑無私 W「雷體反噬」：雷體期間被打會累積雷能，滿 8 層自動劈天雷給打他的敵人，並把雷體時間重置 ----------
const XW_BACK = { n: 8, gap: 0.2, d: L => 100 + 60 * L, k: 0.8, stun: 0.6 };
{ const _dm = damage;
  damage = function (src, tgt, amt) { const r = _dm.apply(this, arguments);
    if (tgt && tgt.kind === 'hero' && tgt.key === 'xingwusi' && tgt.alive && amt > 0 && src && !src.isPlayer && RAW(src).team === 'enemy' && rgAw(tgt, 'xw_body')) {
      const b = tgt.buffs.find(q => q.id === 'xwBody'), a = RAW(src); if (b && G.t - (tgt.xwBkT || 0) >= XW_BACK.gap) { tgt.xwBkT = G.t; tgt.xwBk = (tgt.xwBk || 0) + 1;
        if (tgt.xwBk >= XW_BACK.n) { tgt.xwBk = 0; b.t = 0; const L = tgt.skillLv[1] || 1, x = a.alive ? a.x : tgt.x, z = a.alive ? a.z : tgt.z;
          xwBolt(x, 14, z, x, 0.2, z, XW_PURPLE, 0.3, 0.16, 7); fxPillar(x, z, XW_PURPLE, 1.2, 9, 0.5); fxRing(x, z, 2.5, XW_PURPLE, 0.5); G.shake = Math.max(G.shake, 0.18);
          if (a.alive) { damage(castProxy(tgt, SK.xw_body), a, XW_BACK.d(L) + getDmg(tgt) * XW_BACK.k, true); stun(a, XW_BACK.stun); }
          ft(tgt.x, tgt.height + 0.6, tgt.z, TR('雷體反噬'), '#d8a8ff', 16); sfx('xw_body'); }
        else if (tgt.isPlayer && FX.length < 200) ft(tgt.x, tgt.height + 0.3, tgt.z, '⚡' + tgt.xwBk, '#c8a0ff', 11); } }
    return r; }; }
{ const _xb = xwBody; xwBody = function (hp) { const h = RAW(hp); h.xwBk = 0; return _xb.apply(this, arguments); }; }
awRename('xw_body', TR('天雷護體・雷體反噬'), () => TR`【雷體反噬】雷體期間每被打一下累積 1 層雷能，滿 ${XW_BACK.n} 層自動劈一道天雷給打你的敵人（${XW_BACK.d(1)}／${XW_BACK.d(2)}／${XW_BACK.d(3)}／${XW_BACK.d(4)}＋${Math.round(XW_BACK.k * 100)}% 攻擊力，暈眩 ${XW_BACK.stun} 秒），並把雷體時間重置。`);

// ---------- 巴雷特 Q「彈殼回收」：打死敵人會掉彈殼，走過去撿到直接補 2 發 ----------
const BT_SHELL = { add: 2, R: 1.8, T: 12, max: 15 }, BT_SHELLS = [];
function btShellDrop(h, x, z) { if (BT_SHELLS.length >= BT_SHELL.max) { const o = BT_SHELLS.shift(); scene.remove(o.m); }
  const m = new THREE.Group(), c = mk(GEO.cyl8, M(0xd8a040, 0x402000, { metalness: 0.8, roughness: 0.3 }), 0, 0, 0, 0.12, 0.42, 0.12); c.rotation.z = Math.PI / 2; m.add(c);
  const gl = new THREE.Sprite(glowMat(0xffc860, 0.7)); gl.scale.set(1.1, 1.1, 1); m.add(gl); m.position.set(x, 0.25, z); m.rotation.y = rand(0, 6.28); scene.add(m);
  BT_SHELLS.push({ h, m, x, z, end: G.t + BT_SHELL.T }); }
function btShellTick() { for (let i = BT_SHELLS.length - 1; i >= 0; i--) { const s = BT_SHELLS[i], h = s.h;
    s.m.position.y = 0.25 + 0.08 * Math.sin(G.t * 4 + i); s.m.rotation.y += 0.03;
    if (G.t > s.end || !h || !h.alive && G.t > s.end - 0.1) { scene.remove(s.m); BT_SHELLS.splice(i, 1); continue; }
    if (h.alive && dist2(h.x, h.z, s.x, s.z) < BT_SHELL.R * BT_SHELL.R) { const max = btMagSize(h); if (h.btAmmo >= max && !(h.btRl > 0)) continue;
      h.btAmmo = Math.min(max, (h.btAmmo || 0) + BT_SHELL.add); if (h.btAmmo >= max) { h.btRl = 0; h.btWant = false; }
      scene.remove(s.m); BT_SHELLS.splice(i, 1); ft(h.x, h.height + 0.4, h.z, TR`+${BT_SHELL.add} 發`, '#ffd27a', 13); sfx('bt_reload_end'); } } }
{ const _kl = kill;
  kill = function (u, src) { const was = u && u.alive, r = _kl.apply(this, arguments), h = src && RAW(src);
    if (was && u && !u.alive && u.team === 'enemy' && h && h.kind === 'hero' && isBarrett(h) && rgAw(h, 'bt_power')) btShellDrop(h, u.x + rand(-0.5, 0.5), u.z + rand(-0.5, 0.5));
    return r; }; }
awRename('bt_power', TR('穿甲彈・彈殼回收'), () => TR`【彈殼回收】巴雷特打死的敵人會掉一顆彈殼（留 ${BT_SHELL.T} 秒），走過去撿到直接補 ${BT_SHELL.add} 發子彈。`);

// ---------- 巴雷特 W「戰術換彈」：換彈進度條中間有一段亮區，在亮區再按一次換彈鍵（F）就立刻換好，這一匣傷害 +30% ----------
// 每次換彈只能試一次；按太早或太晚就照常慢慢換。電腦控制的巴雷特有一半機會按中
const BT_AR = { a: 0.42, b: 0.62, mul: 1.3 };
{ const _br = btReload;
  btReload = function (hp) { const h = RAW(hp);
    if (h && isBarrett(h) && h.alive && h.btRl > 0 && rgAw(h, 'bt_mag')) { if (h.btArTry) return; h.btArTry = true; const p = h.btRl / btRlT(h);
      if (p >= BT_AR.a && p <= BT_AR.b) { h.btRl = btRlT(h); addBuff(h, { id: 'btAr', dur: 999, dmgMul: BT_AR.mul }); ft(h.x, h.height + 0.5, h.z, TR('完美換彈'), '#7fe0ff', 16); fxRing(h.x, h.z, 1.6, 0x7fd0ff, 0.35); }
      else ft(h.x, h.height + 0.5, h.z, TR('失手'), '#bbb', 13);
      return; }
    return _br.apply(this, arguments); }; }
function btArTick(h) { if (!rgAw(h, 'bt_mag')) return;
  if (h.btRl > 0) { if (!h.btArOn) { h.btArOn = true; h.btArTry = false; const b = h.buffs.find(q => q.id === 'btAr'); if (b) b.dur = 0; }
    if (!h.isPlayer && !h.btArTry) { const p = h.btRl / btRlT(h); if (p >= (BT_AR.a + BT_AR.b) / 2) { if (Math.random() < 0.5) btReload(h); else h.btArTry = true; } } }
  else h.btArOn = false; }
awRename('bt_mag', TR('邊走邊換・戰術換彈'), () => TR`【戰術換彈】換彈進度條中間有一段亮區，在亮區再按一次換彈鍵（F，手機是換彈按鈕）就立刻換好，而且這一匣傷害 +${Math.round((BT_AR.mul - 1) * 100)}%；每次換彈只能試一次。`);

// ---------- 蘿賽塔 E「迷夢之舞」：恍惚的敵人被蘿賽塔的舞步牽著走（首領不會），可以把怪帶進陷阱 ----------
const RS_LEAD = { d: 3 };
{ const _rt = rsTrance;
  rsTrance = function (h, e) { const r = _rt.apply(this, arguments), b = e && e.buffs && e.buffs.find(q => q.id === 'rstrance');
    if (b && !e.boss && rgAw(h, 'rs_poppy')) b.rsLead = RAW(h); return r; }; }
{ const _cu = creepUpdate;
  creepUpdate = function (u, dt) {
    if (u.team === 'enemy' && !u.boss && u.buffs && u.buffs.length && u.stunT <= 0 && !u.syCf) { const b = u.buffs.find(q => q.id === 'rstrance' && q.rsLead);
      if (b) { const h = b.rsLead; if (h.alive) { u.target = null; if (dist2(u.x, u.z, h.x, h.z) > RS_LEAD.d * RS_LEAD.d) moveTo(u, h.x, h.z, dt, 0); else { u.moving = false; u.faceT = Math.atan2(h.x - u.x, h.z - u.z); }
          if (FX.length < 180 && Math.random() < dt * 2) fxBurst(u.x, u.height + 0.3, u.z, RS.iris, 1, 1, 0.1, 0.4); return; } } }
    return _cu.apply(this, arguments); }; }
awRename('rs_poppy', TR('沉眠・迷夢之舞'), () => TR`【迷夢之舞】恍惚中的敵人（首領除外）不再攻擊，被蘿賽塔的舞步牽著走，跟在她身後 ${RS_LEAD.d} 距離——可以把怪帶進塔陣或陷阱。`);

// ---------- 每一格：彈殼、戰術換彈 ----------
{ const _up = update;
  update = function (dt) { _up.apply(this, arguments); if (G.state !== 'play') return;
    if (BT_SHELLS.length) btShellTick();
    for (const h of G.heroes) if (isBarrett(h)) { if (h.alive) btArTick(h); btRlBar(h); } }; }

// ---------- 重置場地（技能展示換人、重播、回主選單、開新局）：把這版加的東西一起清掉 ----------
// resetWorld 會直接清掉特效，不會跑特效的收尾，所以自己加進場景的東西（彈殼、黑洞中心的光球）和各種紀錄要在這裡清
{ const _rw = resetWorld;
  resetWorld = function () { for (const s of BT_SHELLS) scene.remove(s.m); BT_SHELLS.length = 0; for (const c of MG_CORES) scene.remove(c); MG_CORES.length = 0;
    MG_WELLS.length = 0; DQ_STAKES.length = 0; IG_LINES.length = 0; N_SMOKES.length = 0; return _rw.apply(this, arguments); }; }

// ---------- 巴雷特的換彈進度條（玩家操作的那位）：畫面上一條獨立的大進度條，跟在頭頂上方 ----------
// 不掛在血條上：手機畫面矮時頭上的血條會被藏起來。走到畫面下方時進度條停在下方面板的上面，不會被擋住
// 覺醒「戰術換彈」時中間有一塊發光的金色亮區；進度走到亮區裡，整條閃金光並寫「現在！」
let BT_RL_EL = null; const _btRlV = new THREE.Vector3();
function btRlBar(h) { let el = BT_RL_EL;
  // 只有覺醒「戰術換彈」（要抓時機按換彈鍵）才顯示；平常看右邊的換彈按鈕就好，手機畫面不被擋
  const on = h.isPlayer && h === G.player && h.alive && h.btRl > 0 && (G.state === 'play' || G.state === 'demo') && rgAw(h, 'bt_mag');
  if (!on) { if (el && h === G.player) el.style.display = 'none'; return; }
  if (!el) { el = BT_RL_EL = document.createElement('div'); el.id = 'btRl'; el.innerHTML = '<em></em><i></i><span></span>'; document.body.appendChild(el); }
  _btRlV.set(h.x, (h.height || 2.5) + 1.9, h.z).project(camera);
  // 頭上的血條有顯示時，放在血條與名字的上方（不然會被名字蓋住）；血條被藏起來時，跟著頭頂走
  let sx = (_btRlV.x * 0.5 + 0.5) * innerWidth, sy = (-_btRlV.y * 0.5 + 0.5) * innerHeight; const B = h.bar, m = B && B.style.display !== 'none' && /translate3d\((-?[\d.]+)px,\s*(-?[\d.]+)px/.exec(B.style.transform);
  if (m) { sx = +m[1] + (h.barW || 62) / 2; sy = +m[2] - 40; }
  const W = el.offsetWidth || 150, x = clamp(sx, W / 2 + 8, innerWidth - W / 2 - 8), y = clamp(sy, 70, innerHeight - (document.body.classList.contains('mobile') ? 175 : 230));
  el.style.transform = `translate3d(${(x - W / 2) | 0}px,${y | 0}px,0)`;
  const p = Math.min(1, h.btRl / btRlT(h)), aw = rgAw(h, 'bt_mag') && !h.btArTry, inZ = aw && p >= BT_AR.a && p <= BT_AR.b, z = el.firstChild;
  el.style.display = 'block'; el.children[1].style.width = (p * 100).toFixed(1) + '%';
  z.style.display = aw ? '' : 'none'; if (aw) { z.style.left = BT_AR.a * 100 + '%'; z.style.width = (BT_AR.b - BT_AR.a) * 100 + '%'; }
  el.classList.toggle('hot', inZ); el.children[2].textContent = inZ ? TR('現在！') : ''; }
{ const _rw2 = resetWorld; resetWorld = function () { if (BT_RL_EL) BT_RL_EL.style.display = 'none'; return _rw2.apply(this, arguments); }; }
(() => { const st = document.createElement('style'); st.textContent = `
#btRl{position:fixed;left:0;top:0;z-index:15;width:150px;height:14px;background:rgba(10,14,22,.88);border:1px solid #000;border-radius:4px;box-shadow:0 0 0 1px rgba(127,208,255,.45);pointer-events:none;display:none}
#btRl i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(#a8e4ff,#3d9be0);border-radius:3px}
#btRl em{position:absolute;top:-4px;bottom:-4px;background:rgba(255,215,90,.6);border:2px solid #ffe27a;border-radius:4px;animation:btRlZ .45s ease-in-out infinite alternate;z-index:1}
#btRl span{position:absolute;left:100%;top:50%;transform:translateY(-50%);margin-left:8px;font-size:16px;font-weight:bold;color:#fff3a0;white-space:nowrap;text-shadow:0 0 3px #000,0 0 8px #ffb020}
#btRl.hot{box-shadow:0 0 12px 4px rgba(255,230,120,.95)}#btRl.hot i{background:linear-gradient(#fff6c0,#ffc83a)}#btRl.hot em{background:rgba(255,250,200,.9)}
.mobile #btRl{width:120px;height:10px;opacity:.5}.mobile #btRl span{font-size:14px}.mobile #btRl.hot{opacity:1}
@keyframes btRlZ{from{box-shadow:0 0 4px 1px rgba(255,210,80,.6)}to{box-shadow:0 0 14px 5px rgba(255,220,100,1)}}`;
  document.head.appendChild(st); })();
