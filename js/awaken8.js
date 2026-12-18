'use strict';
// ================= 蘿賽塔的技能覺醒（效果寫在 hero17.js 的掛鉤裡，施放流程不變）=================
awReg('rs_rose', { name: TR('滿園荊棘'), d: () => TR`流血中的敵人死掉時，荊棘蔓延到附近 2 隻敵人身上，流血重新計時。`, cast: _same });
awReg('rs_iris', { name: TR('花落無聲'), d: () => TR`穿花步可以存 2 次。踏花成功時，剛才閃過的那條路開滿花 3 秒：踩上去的敵人緩速 40%，每 0.5 秒受到這招 20% 的傷害。`, cast: _same });
awReg('rs_poppy', { name: TR('沉眠'), d: () => TR`恍惚結束時，如果那隻敵人身上還有流血，改為睡著 1.5 秒（菁英 1 秒、首領 0.6 秒）。被攻擊會醒，流血不算。`, cast: _same });
awReg('rs_finale', { name: TR('安可'), d: () => TR`舞臺上每有一隻敵人被打倒，舞臺就延長 0.5 秒（最多 +4 秒）。結束的瞬間彩帶收攏，把舞臺上剩下的敵人抽向中央，造成 ${RS.rEnd(1)}／${RS.rEnd(2)}／${RS.rEnd(3)}＋100% 攻擊力的傷害。`, cast: _same });

// 技能鍵上的小字：Q 顯示現在有幾層舞韻；覺醒「花落無聲」後，W 顯示還存著幾次
const _cmdDefs17 = cmdDefs;
cmdDefs = function () { const a = _cmdDefs17(), h = G.player; if (!h || h.key !== 'rosetta' || G.mode === 'build' || (G.sel && G.sel.kind === 'tower' && G.sel.alive)) return a;
  if (a[0]) a[0].badge = '♪' + (h.rsN || 0);
  if (a[1] && rgAw(h, 'rs_iris')) a[1].badge = '×' + ((h.rsWch > 0 ? 1 : 0) + (h.cds[1] <= 0 ? 1 : 0));
  return a; };
