'use strict';
// ================= 戰況統計與謝幕結算 =================
// 每位英雄多記四項：ctrl＝控場秒數（暈眩、驚嚇讓敵人多出來的秒數）、heal＝治療與護盾（給隊友與萬界之心，不含自己）、
// taken＝承受傷害（扣掉的生命＋被打掉的護盾，召喚物替主人挨的打也算主人的）、resc＝救援（隊友血量低於三成時補血或上盾）
// 誰出的手：靠 RUNE_CUR（施法、英雄更新、特效、投射物期間記著是哪位英雄）；召喚物更新時換成主人
const ST = { RESC_HP: 0.3, RESC_MIN: 0.05, RESC_CD: 5,
  AWARDS: [['dmg', TR('最佳輸出'), '⚔'], ['ctrl', TR('最佳控場'), '⛓'], ['taken', TR('最佳坦克'), '🛡'], ['heal', TR('最佳支援'), '✚']] };
const stOf = h => h.stv || (h.stv = { ctrl: 0, heal: 0, taken: 0, resc: 0 });   // 不能叫 h.st：伊格尼斯的三種火焰姿態用了 h.st
const stHero = () => { if (MIRROR_FX || !RUNE_CUR || !G.heroes) return null; return G.heroes.find(h => h.key === RUNE_CUR) || null; };
const stAllyHero = u => u && u.kind === 'hero' && u.team === 'ally' && G.heroes && G.heroes.includes(u);
// 補給隊友：記治療量，順便看算不算救援
function stGive(by, u, amt, hp0) {
  if (!by || !u || u === by || amt <= 0) return; const s = stOf(by); s.heal += amt;
  if (stAllyHero(u) && hp0 < u.maxHp * ST.RESC_HP && amt >= u.maxHp * ST.RESC_MIN && G.t - (u.stRescT || -99) > ST.RESC_CD) { u.stRescT = G.t; s.resc++; }
}

// ---------- 控場 ----------
const _stunST = stun;
stun = function (u, t) { const by = u && u.team === 'enemy' && u.alive ? stHero() : null, b = by ? u.stunT || 0 : 0; const r = _stunST(u, t); if (by && u.stunT > b) stOf(by).ctrl += u.stunT - b; return r; };
const _fearST = fear;
fear = function (u, t) { const by = u && u.team === 'enemy' && u.alive ? stHero() : null, b = by ? Math.max(0, u.fearT || 0) : 0; const r = _fearST(u, t); if (by && u.fearT > b) stOf(by).ctrl += u.fearT - b; return r; };

// ---------- 治療 ----------
const _healST = healUnit;
healUnit = function (u, amt, quiet) { const by = u && u.alive && u.team === 'ally' ? stHero() : null, hp0 = u ? u.hp : 0; const r = _healST(u, amt, quiet); if (by) stGive(by, u, u.hp - hp0, hp0); return r; };

// ---------- 護盾：施法前後比一比隊友的護盾，多出來的算施法者給的 ----------
function stShieldWrap(fn, who) {
  return function () { const by = who.apply(null, arguments); if (!by || MIRROR_FX || !G.heroes) return fn.apply(this, arguments);
    const tg = G.heroes.filter(o => o !== by && o.alive), s0 = tg.map(o => o.shield || 0), h0 = tg.map(o => o.hp);
    const r = fn.apply(this, arguments);
    tg.forEach((o, i) => { const d = (o.shield || 0) - s0[i]; if (d > 0) stGive(by, o, d, h0[i]); }); return r; };
}
doCast = stShieldWrap(doCast, h => h && h.kind === 'hero' && G.heroes && G.heroes.includes(h) ? h : null);
heroUpdate = stShieldWrap(heroUpdate, h => G.heroes && G.heroes.includes(h) ? h : null);

// ---------- 召喚物：更新期間當成主人在出手 ----------
const _sumST = summonUpdate;
summonUpdate = function (u, dt) { const o = RAW(u.owner); if (!o || o.kind !== 'hero') return _sumST(u, dt);
  const prev = RUNE_CUR; RUNE_CUR = o.key; try { return _sumST(u, dt); } finally { RUNE_CUR = prev; } };

// 蘇硯的陣是在全域更新裡定住敵人（不在施法期間），一樣算他的控場
if (typeof syFormTick === 'function') { const _syST = syFormTick; syFormTick = function (dt) { const prev = RUNE_CUR; RUNE_CUR = 'suyan'; try { return _syST(dt); } finally { RUNE_CUR = prev; } }; }

// ---------- 承受傷害 ----------
const _dmgST = damage;
damage = function (src, tgt, amt, magic, noLink) {
  const own = tgt && tgt.team === 'ally' && !MIRROR_FX ? (stAllyHero(tgt) ? tgt : tgt.kind === 'summon' && stAllyHero(RAW(tgt.owner)) ? RAW(tgt.owner) : null) : null;
  if (!own) return _dmgST(src, tgt, amt, magic, noLink);
  const h0 = tgt.hp, s0 = tgt.shield || 0; const r = _dmgST(src, tgt, amt, magic, noLink);
  const d = Math.max(0, h0 - Math.max(tgt.hp, 0)) + Math.max(0, s0 - (tgt.shield || 0)); if (d > 0) stOf(own).taken += d; return r;
};

// ---------- 存檔／讀檔：統計跟著英雄一起存 ----------
const _saveST = saveGame;
saveGame = function (n) { _saveST(n); const s = LS.get('sj_save'); if (!s || !s.heroes || !G.heroes) return; s.heroes.forEach((d, i) => { const h = G.heroes[i]; if (h && h.stv) d.stv = h.stv; }); LS.set('sj_save', s); };
const _loadST = loadGame;
loadGame = function () { const ok = _loadST(); if (ok) { const s = LS.get('sj_save'); if (s && s.heroes) s.heroes.forEach((d, i) => { const h = G.heroes[i]; if (h && d.stv) h.stv = Object.assign({ ctrl: 0, heal: 0, taken: 0, resc: 0 }, d.stv); }); } return ok; };

// ---------- 戰績資料多帶四項（排行榜也會存下來） ----------
const _teamST = teamData;
teamData = function () { const t = _teamST(); t.forEach((m, i) => { const s = stOf(G.heroes[i]); Object.assign(m, { ctrl: Math.round(s.ctrl * 10) / 10, heal: Math.round(s.heal), taken: Math.round(s.taken), resc: s.resc }); }); return t; };

// ---------- 頒獎：四個單項＋MVP ----------
function stAwards(team) {
  const max = k => Math.max(0, ...team.map(m => m[k] || 0)), res = team.map(() => []);
  for (const [k, name, ic] of ST.AWARDS) { const v = max(k); if (v <= 0) continue; const i = team.findIndex(m => (m[k] || 0) === v); res[i].push({ k, name, ic }); }
  // MVP：各項跟隊上最高比的比例加權；救援每次 +0.08
  const W = { dmg: 1, kills: 0.45, ctrl: 0.55, taken: 0.45, heal: 0.6 }, mx = {}; for (const k in W) mx[k] = max(k) || 1;
  const score = team.map(m => { let s = 0; for (const k in W) s += W[k] * (m[k] || 0) / mx[k]; return s + 0.08 * (m.resc || 0); });
  const mvp = score.indexOf(Math.max(...score));
  return { res, mvp, score };
}
const stNum = v => v >= 1e6 ? (v / 1e6).toFixed(2) + 'M' : v >= 1e4 ? (v / 1e3).toFixed(1) + 'K' : Math.round(v) + '';
// 謝幕台詞：MVP 站到台中央說一句
const ST_BOW = {   // 跟選角語音同一句（謝幕時會播）
  knight: TR('烈盾騎士，聽候差遣。'), sword: TR('一劍足矣。'), mage: TR('星象已經給了答案。'), fox: TR('白綾來幫忙囉。'),
  berserk: TR('哈！終於有架打了。'), ranger: TR('獵物在哪？'), ninja: TR('了解。'), monk: TR('阿彌陀佛。'),
  necro: TR('死亡，只是開始。'), paladin: TR('願聖光與你同在。'), engineer: TR('交給墨門的機關吧！'), taoist: TR('貧道玄霄，奉命降魔。'),
  ignis: TR('火之勇者伊格尼斯，報到！'), duqu: TR('但求一敗。'), ragnar: TR('北海的拉格納，還沒輸給過浪。'), jiuyu: TR('三尺秋水，請賜教。'),
  rosetta: TR('上一場沒跳完。這一場，請看到最後。'), suyan: TR('聖儒閣，蘇硯。門生未歸，恕我失禮了。'), yanqiu: TR('蒼玄，晏秋聲。好戲——開鑼！'), noel: TR('蘭斯，上台了。這一次……我站在幕前。'), hanyue: TR('迷路了嗎？跟著雪走吧。'), barrett: TR('裂隙？只要槍在手，沒有解決不了的事！'), xingwusi: TR('天興門下，刑無私。'), meiqiaoer: TR('天興門，梅巧兒。一起把裂隙凍起來吧！'), liufeng: TR('天興門下，柳風。四氣調和，方能守住這片天。'), fuxuan: TR('天興門下，傅軒！大家——跟上！'),
};
function curtainHtml(team) {
  const { res, mvp } = stAwards(team), order = team.map((m, i) => i).filter(i => i !== mvp);
  order.splice(Math.floor(order.length / 2), 0, mvp);   // MVP 站中間
  const mx = k => Math.max(1, ...team.map(m => m[k] || 0));
  const bar = (m, k, label, col, fmt) => `<div class="cbr"><span>${label}</span><i><b style="width:${Math.round(100 * (m[k] || 0) / mx(k))}%;background:${col}"></b></i><em>${fmt(m[k] || 0)}</em></div>`;
  const card = i => { const m = team[i], d = HEROES[m.key], isM = i === mvp;
    return `<div class="ccard${isM ? ' mvp' : ''}" style="--hc:${d.color}">
      ${isM ? '<div class="cspot"></div><div class="cmvp">MVP</div>' : ''}
      <div class="cimg" style="background-image:url(assets/still/${m.key}.jpg);background-position:${Math.round(((window.STILL_FX || {})[m.key] || 0.6) * 100)}% 30%"></div>
      <div class="cnm">${m.isPlayer ? '★ ' : ''}${d.name.split('·')[1] || d.name}<small>Lv ${m.level}</small></div>
      <div class="caw">${res[i].map(a => `<span class="ca-${a.k}">${a.ic} ${a.name}</span>`).join('')}</div>
      <div class="cst">${bar(m, 'dmg', TR('輸出'), '#ff9a5a', stNum)}${bar(m, 'ctrl', TR('控場'), '#b48cff', v => v.toFixed(1) + TR('秒'))}${bar(m, 'taken', TR('承傷'), '#7fb2ff', stNum)}${bar(m, 'heal', TR('支援'), '#7dff8a', stNum)}</div>
      <div class="cft">${TR`擊殺 ${m.kills}`}${m.resc ? TR`　救援 ${m.resc}` : ''}</div></div>`; };
  const q = ST_BOW[team[mvp].key];
  return `<div class="curtain"><div class="cvl"></div><div class="cvr"></div><div class="cval"></div>
    <div class="cstage">${order.map(card).join('')}</div>
    ${q ? `<div class="cquote">「${q}」<small>── ${HEROES[team[mvp].key].name}</small></div>` : ''}
    <div class="cfloor"></div></div>`;
}

// ---------- 結算畫面：謝幕在上，原本的裝備表收進「詳細戰績」 ----------
const _showResST = showResult;
showResult = function (final, rank) {
  _showResST(final, rank);
  const P = $('overP'), tt = P.querySelector('.tt'); if (!tt) return;
  const team = teamData(), wrap = document.createElement('div'); wrap.innerHTML = curtainHtml(team);
  const det = document.createElement('details'); det.className = 'cdet'; det.innerHTML = TR('<summary>詳細戰績（等級、裝備）</summary>');
  const tk = tt.nextElementSibling && tt.nextElementSibling.classList.contains('c-d') ? tt.nextElementSibling : null;
  tt.parentNode.insertBefore(wrap.firstElementChild, tt); tt.parentNode.insertBefore(det, tt); det.appendChild(tt); if (tk) det.appendChild(tk);
  P.classList.add('wide');
  if (!ST.bowed) { ST.bowed = true; const k = team[stAwards(team).mvp].key; setTimeout(() => { if (typeof VOICE !== 'undefined' && $('overM').classList.contains('on')) VOICE.play(k, 'pick', 0, true); }, 1400); }
};

// ---------- 戰鬥中即時統計（按住 Tab；手機點上方「📊 戰況」切換） ----------
function stLive() {
  if (!G.heroes || !G.heroes.length) return '';
  const team = teamData(), { res, mvp } = stAwards(team), mx = k => Math.max(1, ...team.map(m => m[k] || 0));
  const cell = (m, k, col, fmt) => `<td><div class="lsb"><b style="width:${Math.round(100 * (m[k] || 0) / mx(k))}%;background:${col}"></b><em>${fmt(m[k] || 0)}</em></div></td>`;
  return TR`<div class="lsh">📊 戰況　<small>第 ${G.wave} 波　${fmtTime(G.t)}　總擊殺 ${G.kills}　防禦塔擊殺 ${G.towerKills || 0}</small></div>
    <table class="lst"><tr><th></th><th>英雄</th><th>擊殺</th><th>輸出</th><th>控場</th><th>承傷</th><th>支援</th><th>救援</th></tr>
    ${team.map((m, i) => { const d = HEROES[m.key], h = G.heroes[i];
      return `<tr class="${h.alive ? '' : 'dead'}${m.isPlayer ? ' me' : ''}"><td><div class="port img pt-${m.key}" style="background-color:${d.color}"></div></td>
        <td style="text-align:left">${i === mvp ? '<b class="lmvp">MVP</b> ' : ''}${d.name.split('·')[1] || d.name}<small> Lv${m.level}</small>${res[i].map(a => ` <span title="${a.name}">${a.ic}</span>`).join('')}</td>
        <td>${m.kills}</td>${cell(m, 'dmg', '#ff9a5a', stNum)}${cell(m, 'ctrl', '#b48cff', v => v.toFixed(1) + TR('秒'))}${cell(m, 'taken', '#7fb2ff', stNum)}${cell(m, 'heal', '#7dff8a', stNum)}<td>${m.resc}</td></tr>`; }).join('')}</table>`;
}
const LIVE = { on: false, el: null, acc: 0,
  show(on) { if (on && G.state !== 'play') on = false; this.on = on; if (!this.el) { this.el = document.createElement('div'); this.el.id = 'liveSt'; document.body.appendChild(this.el); }
    this.el.classList.toggle('on', on); if (on) this.el.innerHTML = stLive(); } };
addEventListener('keydown', e => { if (e.code !== 'Tab' || e.repeat) return; if (G.state === 'play') LIVE.show(true); });
addEventListener('keyup', e => { if (e.code === 'Tab') LIVE.show(false); });
addEventListener('blur', () => { if (LIVE.on) LIVE.show(false); });
setInterval(() => { if (LIVE.on) { if (G.state !== 'play') LIVE.show(false); else LIVE.el.innerHTML = stLive(); } }, 500);
addEventListener('DOMContentLoaded', () => {
  const nx = $('btnShop'); if (!nx) return; const b = document.createElement('button'); b.id = 'btnStat'; b.textContent = TR('📊 戰況 (Tab)');
  nx.parentNode.insertBefore(b, nx); b.onclick = () => LIVE.show(!LIVE.on);
  if (typeof MOB !== 'undefined' && MOB.on) b.textContent = TR('📊 戰況');
});
