'use strict';
// ================= 梅巧兒的技能覺醒（效果寫在 hero24.js 裡，施放流程不變）=================
awReg('mq_strike', { name: TR('冰魄萬刃'), d: () => TR`巨劍碎成的小飛劍從 ${MQ.qOrbN} 柄變成 ${MQ.qAwOrbN} 柄；巨劍打到的敵人疊 2 點凍傷。`, cast: _same });
awReg('mq_flip', { name: TR('鏡花水月'), d: () => TR`分身持續 ${MQ.wAwT} 秒，消失時炸開，把附近（${MQ.wAwBoomR} 範圍）的敵人凍住；翻騰後的普攻從三連射變成五連射。`, cast: _same });
awReg('mq_shift', { name: TR('陰陽劍匣'), d: () => TR`切換姿態時，舊姿態不會馬上消失，而是留在劍匣裡 ${MQ.eAwKeep} 秒：這段時間寒鋒與游龍同時生效（射程、凍傷、冰爆、追蹤飛劍、移動速度全部都有）。來回切換就能幾乎一直保持雙姿態。`, cast: _same });
awReg('mq_array', { name: TR('劍陣挪移'), d: () => TR`劍陣持續 ${MQ.rAwT} 秒；劍陣期間可以再按一次 R（不耗魔力、不用選位置），整個劍陣連同滿天飛劍飛回巧兒身邊（每次劍陣一次）。`, cast: _same });
