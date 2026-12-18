'use strict';
// ================= 每波結束自動存檔（優化規劃 A 項，《雪落槍鳴》）=================
// 原本只在「下一波開始前」自動存：打完一波、在休息時間關掉遊戲，那一波就白打了，下次會從那一波開始前接著打。
// 現在多兩個存檔時機（跟手動儲存一樣，只在「場上沒有正在打的波」時才存，存的是「下一波開始前」的狀態）：
//   1. 一波清除的當下（下一波已經開打、還有怪在場上的話就不存，等下一波開始前那次）
//   2. 休息時間關掉或重新整理遊戲頁面
// 這支放在 index.html 的最後面（所有包 saveGame 的檔案之後）。
function autoSaveOk() { return G.state === 'play' && !!CORE && CORE.alive && G.wave >= 1 && !G.spawnQ.length && !waveFighting(); }
const _updateAS = update;
update = function (dt) {
  const r = _updateAS.apply(this, arguments);
  if (G.state === 'play' && G.cleared !== G.asCleared) { const first = G.asCleared === undefined; G.asCleared = G.cleared;
    if (!first && autoSaveOk()) { saveGame(G.wave + 1); msg(TR('💾 已自動存檔'), 'sm'); } }
  return r;
};
const _startGameAS = startGame;
startGame = function () { G.asCleared = undefined; return _startGameAS.apply(this, arguments); };
addEventListener('pagehide', () => { try { if (autoSaveOk()) saveGame(G.wave + 1); } catch (e) {} });
