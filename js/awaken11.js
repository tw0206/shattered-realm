'use strict';
// ================= 《雪落槍鳴》新英雄的技能覺醒（效果寫在 hero21.js 的掛鉤裡，施放流程不變）=================
awReg('hy_snow', { name: TR('瑞雪'), d: () => TR`第 ${HY.qN} 波改成一朵巨大的冰花砸下（範圍 ${HY.qAwR}、傷害 ${HY.qAwMul} 倍）；已經被凍住的敵人受到的冰花傷害再 ${HY.qAwFrozen} 倍（碎冰）。`, cast: _same });
awReg('hy_path', { name: TR('踏雪無痕'), d: () => TR`小路持續時間加倍；隊友在路上每秒回復 ${Math.round(HY.wAwHeal * 100)}% 生命，敵人在路上每秒 +1 凍傷。`, cast: _same });
awReg('hy_storm', { name: TR('風雪夜歸'), d: () => TR`施放暴風雪時可以慢慢移動（移速 -${Math.round(HY.eAwSlow * 100)}%），暴風雪跟著寒月走，移動不會收招。`, cast: _same });
awReg('hy_aval', { name: TR('千里冰封'), d: () => TR`雪崩經過的地面結冰 ${HY.rAwT} 秒：敵人在冰上移速 -${Math.round(HY.rAwSlow * 100)}%，每秒 +1 凍傷。`, cast: _same });
// ---- 巴雷特：Q／W／E 是被動，覺醒效果寫在 hero22.js 的開槍與換彈匣裡；沒學過的招也可以選來覺醒 ----
awReg('bt_power', { name: TR('穿甲彈'), d: () => TR`子彈穿透第一隻敵人，繼續往後飛再打一隻（第二隻受到 ${Math.round(BT.awPierce * 100)}% 傷害）。`, cast: _same });
awReg('bt_mag', { name: TR('邊走邊換'), d: () => TR`換彈匣時移動不會中斷（照樣要花時間，但可以邊跑邊換）。`, cast: _same });
awReg('bt_range', { name: TR('狙擊架'), d: () => TR`站著不動 ${BT.awSnipeT} 秒後架起槍：下一發傷害 ${BT.awSnipeMul} 倍、射程再 +${BT.awSnipeRange}。`, cast: _same });
awReg('bt_cover', { name: TR('地毯式轟炸'), d: () => TR`砲火持續 ${BT.rAwT} 秒；轟炸期間巴雷特的每一發普攻打到哪裡，就追加呼叫一發小砲彈；最後落下一發大砲彈，範圍中心 ${BT.rAwBigR} 範圍大爆炸（${BT.rAwBig} 倍傷害、暈眩 1 秒）。`, cast: _same });
