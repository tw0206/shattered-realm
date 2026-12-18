'use strict';
// ================= 個人紀錄：每位英雄（你自己操作的）在每個難度的最佳成績 =================
// 存在 sj_pb：{ 英雄: { 難度: { cleared 通關, wave 最遠波數, time 通關時間, kills, ew 無限模式最遠波數, n 玩過幾局 } } }
// 第一次讀取時用排行榜補登（排行榜只留前十名，所以只能補回進過排行榜的那幾局）
// 選角畫面：名冊頭像在目前選的難度通關過就打勾；中間的介紹下方顯示這個難度的紀錄；鑑賞室的角色頁列出四個難度
const pbBetter = (a, b) => !b || (a.cleared !== b.cleared ? a.cleared : a.wave !== b.wave ? a.wave > b.wave : a.time < b.time);
function pbAdd(p, key, diff, e) {
  const h = p[key] = p[key] || {}, o = h[diff] || { n: 0 }, mainWave = Math.min(e.wave, 30), cl = !!e.cleared;
  const cand = { cleared: cl, wave: cl ? 30 : mainWave, time: e.time, kills: e.kills };
  const best = pbBetter(cand, o.wave ? o : null) ? cand : { cleared: o.cleared, wave: o.wave, time: o.time, kills: o.kills };
  h[diff] = Object.assign(best, { n: (o.n || 0) + 1, ew: Math.max(o.ew || 0, e.endless ? e.wave : 0) });
}
function pbAll() {
  let p = LS.get('sj_pb', null); if (p && p.v === 1) return p;
  p = { v: 1 }; const rank = LS.get('sj_rank', {});
  for (const d in rank) for (const e of rank[d] || []) { const me = (e.team || []).find(m => m.isPlayer); if (me && HEROES[me.key]) pbAdd(p, me.key, d, e); }
  LS.set('sj_pb', p); return p;
}
const pbGet = (k, d) => (pbAll()[k] || {})[d] || null;
const _recordRankPB = recordRank;
recordRank = function () { const r = _recordRankPB.apply(this, arguments);
  try { const p = pbAll(), me = G.heroes.find(h => h.isPlayer); if (me) { pbAdd(p, me.key, G.diffKey, { wave: G.wave, cleared: !!G.clearedMain || (G.won && G.wave >= 30), endless: !!G.endless, time: Math.round(G.t), kills: G.kills }); LS.set('sj_pb', p); } } catch (e) { console.error(e); }
  return r; };
// 一行文字：這個難度的紀錄
function pbText(r) { if (!r) return TR('還沒有紀錄');
  return (r.cleared ? TR`✓ 通關（${fmtTime(r.time)}）` : TR`最遠第 ${r.wave} 波`) + (r.ew ? TR`・無限模式第 ${r.ew} 波` : '') + TR`・玩過 ${r.n} 局`; }
function pbLine(k, d) { return TR`<b>個人紀錄（${DIFF[d] ? DIFF[d].name : d}）</b>${pbText(pbGet(k, d))}`; }
function pbTile(t, k, d) { let m = t.querySelector('.rpb'); const r = pbGet(k, d), on = !!(r && r.cleared);
  if (!m) { m = document.createElement('em'); m.className = 'rpb'; m.textContent = '✓'; t.appendChild(m); } m.style.display = on ? '' : 'none'; m.title = on ? TR`已用這位英雄通關「${DIFF[d].name}」` : ''; }
function pbTable(k) { return `<div class="gpr">${Object.keys(DIFF).map(d => { const r = pbGet(k, d); return `<div class="${r && r.cleared ? 'ok' : ''}"><b>${DIFF[d].name}</b><span>${pbText(r)}</span></div>`; }).join('')}</div>`; }
// 鑑賞室的角色頁：故事下面加一段「個人紀錄」（class 用 gpr：gpb 已經是音樂播放器的進度條，高度只有 8px、超出的藏起來，會把紀錄擋住）
if (typeof galHero === 'function') { const _galHeroPB = galHero;
  galHero = function () { return _galHeroPB().replace('<!--pb-->', TR`<div class="gsec"><h4>個人紀錄</h4>${pbTable(GAL.hero)}</div>`); }; }
{ const st = document.createElement('style');
  st.textContent = `.rt .rpb{position:absolute;left:3px;bottom:20px;width:18px;height:18px;border-radius:50%;font:bold 12px/18px Arial,sans-serif;font-style:normal;text-align:center;color:#2a1600;background:radial-gradient(#ffe9a0,#d8962a);box-shadow:0 0 6px rgba(255,200,80,.7);z-index:2}
.spb{margin-top:6px;font-size:13px;color:#d8cba8}.spb b{color:#ffd76a;font-weight:normal;margin-right:6px}
#gal .gpr{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:6px}#gal .gpr div{padding:5px 10px;border:1px solid #4a3a20;border-radius:8px;background:rgba(30,20,10,.7);font-size:13px}
#gal .gpr div.ok{border-color:#a88a45}#gal .gpr b{color:#ffd76a;font-weight:normal;margin-right:8px}#gal .gpr span{color:#d8cba8}`;
  document.head.appendChild(st); }
