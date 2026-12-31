'use strict';
// ================= 柳風的技能覺醒（效果寫在 hero25.js 裡，施放流程不變）=================
awReg('lf_fire', { name: TR('焚天煉獄'), d: () => TR`火海持續 ${LF.qAwSeaT} 秒、變寬；最遠處的爆炸範圍變成 ${LF.qAwBoomR}，炸完原地再留下一圈火海。<br>【冰火爆追加】冰火爆炸開時，原地留下一小片火海（${LF.boomSeaT} 秒；怪物擠在一起會一片疊一片）。`, cast: _same });
awReg('lf_ice', { name: TR('冰封千里'), d: () => TR`冰球每次射出的冰矛從 ${LF.wN} 支變成 ${LF.wAwN} 支；冰矛打中時另外緩速 ${Math.round(LF.wAwSlow * 100)}%（1.5 秒）。<br>【冰火爆追加】被冰火爆打到的敵人疊 ${LF.boomFrost} 層凍傷。`, cast: _same });
awReg('lf_calm', { name: TR('太和歸一'), d: () => TR`可以一邊移動一邊詠唱（移動不會取消詠唱）；詠唱時間再縮短 ${Math.round(LF.eAwCut * 100)}%。<br>【冰火爆追加】冰火爆會連鎖到附近（${LF.boomChainR} 範圍）的敵人，最多跳 ${LF.boomChainN} 次；每一跳只打一隻、傷害 ${Math.round(LF.boomChainMul * 100)}%。`, cast: _same });
awReg('lf_palm', { name: TR('四源歸一'), d: () => TR`四顆球都爆炸後，一起飛回掌氣的爆炸點，再炸一次大的（${LF.rAwR} 範圍）：火之標記、冰之標記、擊退、虛弱一起套用。`, cast: _same });
