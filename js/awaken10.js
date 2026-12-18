'use strict';
// ================= 晏秋聲、諾艾爾的技能覺醒（效果寫在 hero19.js、hero20.js 的掛鉤裡，施放流程不變）=================
awReg('yq_thrust', { name: TR('回馬槍'), d: () => TR`連刺完自動轉向最近的敵人，再刺一桿金色大槍（長 ${YQ.qAwLen}，貫穿一直線），傷害是每一下連刺的 ${YQ.qAwMul} 倍。打被驚嚇的敵人照樣必定暴擊。`, cast: _same });
awReg('yq_pose', { name: TR('震台'), d: () => TR`亮相結束時跺腳，把範圍內被驚嚇的敵人往外震開 ${YQ.wAwPush}。被震開時撞到其他敵人，兩隻一起暈眩 ${YQ.wAwStun} 秒並受到額外傷害；沒撞到的也會暈 0.4 秒。`, cast: _same });
awReg('yq_flip', { name: TR('千面'), d: () => TR`面具一次掉 ${YQ.eAwN} 張，而且會自己追著最近的敵人跑過去，碰到就爆開。`, cast: _same });
awReg('yq_mask', { name: TR('滿台彩'), d: () => TR`變臉期間「叫好」沒有上限，而且每嚇到一隻還沒被嚇的敵人就再 +1 層。定格金臉時，叫好有幾層，就有幾桿金色槍影從天上插下來（最多 ${YQ.rAwMax} 桿），每桿造成 ${YQ.rTick(1)}／${YQ.rTick(2)}／${YQ.rTick(3)}＋${Math.round(YQ.rAwSpear * 100)}% 攻擊力的傷害。`, cast: _same });
awReg('np_rush', { name: TR('連環衝'), d: () => TR`蘭斯衝到底不回來，轉向最近、還沒撞過的敵人再衝一次，最多三段，最後才被線拉回。`, cast: _same });
awReg('np_whirl', { name: TR('刃舞'), d: () => TR`迴旋變成兩圈；第二圈蘭斯伸出刀刃，掃的範圍更大。`, cast: _same });
awReg('np_leap', { name: TR('背刺'), d: () => TR`天降砸中的敵人 3 秒內受到的傷害 +25%；收線拖回來的那隻，在諾艾爾面前再被蘭斯連打三下。`, cast: _same });
awReg('np_strings', { name: TR('提線劇場'), d: () => TR`吊到一半時，被吊起來的敵人兩兩一組被迫互相攻擊一次（各受到 60% 攻擊力的傷害），然後才摔下去。`, cast: _same });
