'use strict';
// ================= 《天興四俠》新英雄的技能覺醒（效果寫在 hero23.js 的掛鉤裡，施放流程不變）=================
awReg('xw_dash', { name: TR('雷霆萬里'), d: () => TR`突斬落地後 ${XW.qAwT} 秒內可以再按一次，免費再突斬一次（第二斬也會劈下天雷）。`, cast: _same });
awReg('xw_body', { name: TR('天雷護體'), d: () => TR`雷體延長到 ${XW.wAwT} 秒；雷電連鎖彈到 ${XW.wAwN} 隻，被連鎖打到的敵人也掛上雷印。`, cast: _same });
awReg('xw_blade', { name: TR('紫電千刃'), d: () => TR`刀芒從 ${XW.eN} 道變成 ${XW.eAwN} 道；雷印改成「暴擊傷害 +${Math.round((XW.markCrit - 1) * 100)}%，而且受到的所有傷害 +${Math.round((XW.markAwTaken - 1) * 100)}%」。`, cast: _same });
awReg('xw_nine', { name: TR('十方雷獄'), d: () => TR`前面的雷從 ${XW.rN} 道變成 ${XW.rAwN} 道；審判之雷之後，原地留下 ${XW.rAwSeaT} 秒的雷海（範圍 ${XW.rAwSeaR}）：敵人在裡面每秒受到雷電傷害並緩速 ${Math.round(XW.rAwSlow * 100)}%。`, cast: _same });
