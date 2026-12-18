'use strict';
// ================= 拉格納、九雨的技能覺醒（效果寫在 hero15.js、hero16.js 的掛鉤裡，施放流程不變）=================
awReg('rg_wave', { name: TR('裂岸'), d: () => TR`浪經過的地面留下 4 秒積水。站在積水裡的敵人額外緩速 35%，而且被拉格納甩、拉、推的距離 +50%。`, cast: _same });
awReg('rg_whirl', { name: TR('大渦流'), d: () => TR`改成轉兩圈：第一圈先把 7 範圍內的敵人吸到身邊，第二圈再一起甩出去。`, cast: _same });
awReg('rg_tide', { name: TR('驚濤拍岸'), d: () => TR`第三段把敵人推到盡頭時互相撞擊：每多撞到一隻，傷害 +15%（最多 +90%），並暈眩 1 秒。`, cast: _same });
awReg('rg_whale', { name: TR('鯨落'), d: () => TR`汪洋範圍 +30%。巨鯨躍出後重重砸回海面，再造成一次 50% 的傷害，汪洋多延續 3 秒。`, cast: _same });
awReg('jy_storm', { name: TR('驟雨不歇'), d: () => TR`0.4 秒後自動再射出第二波。第二波打中身上已有靈雨之氣的敵人時，傷害 +50%。`, cast: _same });
awReg('jy_dash', { name: TR('逆江三折'), d: () => TR`衝刺結束後 3 秒內可以再按一次，往新的方向再衝一段（不耗魔力）。`, cast: _same });
awReg('jy_ripple', { name: TR('漣漪不息'), d: () => TR`劍氣到盡頭後不會消失：32 把飛劍各自追擊附近的敵人（每把連續追擊 2 個目標），每一下造成這招最近距離傷害的 10%。`, cast: _same });
awReg('jy_spirit', { name: TR('一劍化雨'), d: () => TR`引爆射出的劍氣可以替命中的敵人疊 1 點靈雨之氣（同一隻每 2 秒最多一次）——可以連環引爆。<br>【劍雨】每次引爆累積 1 點（覺醒前就開始累積），滿 ${JY.rainN} 點後按 R 施放（只能存一發）：以施放的位置為中心、半徑 ${JY.rainR} 降下 ${JY.rainW} 波劍雨（每秒一波），總傷害是秋水動漣漪最遠端的 150%。不耗魔力、沒有冷卻、不會疊靈雨之氣。`, cast: _same });

// 覺醒「劍靈靈雨」後，R 的圖示上顯示劍雨蓄了幾次；蓄滿時圖示亮起來
const _cmdDefs16 = cmdDefs;
cmdDefs = function () { const a = _cmdDefs16(), h = G.player; if (!h || h.key !== 'jiuyu' || G.mode === 'build' || (G.sel && G.sel.kind === 'tower' && G.sel.alive)) return a;
  const i = h.def.skills.indexOf('jy_spirit'), c = a[i]; if (!c || !rgAw(h, 'jy_spirit')) return a;
  const n = h.jyCh || 0, full = n >= JY.rainN; c.badge = full ? TR('劍雨') : n + '/' + JY.rainN; c.act = full; c.mn = 0; c.off = !h.alive || h.skillLv[i] <= 0;
  return a; };

// 覺醒「逆江三折」的第二段衝刺不再喊一次語音
if (typeof VOICE !== 'undefined') { const _vp = VOICE.play; VOICE.play = function (key, k) { if (key === 'jiuyu' && k === 'w' && JY.mute === G.t) return; return _vp.apply(this, arguments); }; }
