'use strict';
// ================= 鑑賞室：開始畫面的「鑑賞室」按鈕。角色／首領圖鑑／音樂／微電影／成就 =================
// 角色：劇照、故事、六句語音、技能展示（直接開選角畫面那套展示，可切專屬武器與覺醒）
// 首領圖鑑：打倒過的首領才看得到樣子與台詞，沒打倒的是剪影（紀錄存在 sj_codex；第一次打開時用通關紀錄與排行榜補登）
// 音樂：只放遊戲裡真的會播的曲目；微電影：assets/film（守望・片頭動畫沿用 assets/intro.mp4）
const GAL_STORY = {
  knight: TR('艾爾蘭烈盾騎士團的團長，三十年來沒有讓任何一座城門在他身後倒下。裂隙撕開天空的那一夜，他帶著僅存的騎士退守世界樹，盾上的烈焰從那天起就沒有熄過。他不擅言辭，只相信一件事——只要自己還站著，身後的人就不必害怕。'),
  sword: TR('蒼玄仙門百年來最年輕的劍仙，御風而行、出劍如電，旁人還沒看清，劍氣已經走完一圈。她話少、看似冷淡，師弟九雨總說要追上她，她嘴上不理，卻總會放慢一步等他。裂隙開啟後，她奉師命下山，第一次親眼看見凡間的戰火。'),
  mage: TR('艾爾蘭星象塔的首席術士。傳說她在裂隙開啟前三天，就從星圖裡看見了這場災難，卻沒有人相信她。如今她不再試圖說服誰，只是安靜地把星辰一顆顆拉下來，砸在虛蝕頭上。她總像早就知道結局——只是這一次，她想親手改寫。'),
  fox: TR('蒼玄靈山九尾狐族最小的巫女。她愛笑、愛熱鬧，第一次離開靈山就遇上碎界之戰，卻比誰都勤快地替大家貼符療傷，還會召喚式神陪大家一起打。族裡的長老說，等她真心想守護某個人的時候，就會懂得九尾天狐真正的力量。'),
  berserk: TR('北境雪原熊皮部族的戰士，赤手撂倒過三頭冰原熊。他不懂什麼世界樹，只知道這裡的敵人多得打不完——對他來說簡直是天堂。傷得越重笑得越大聲，隊友一開始覺得他瘋了，後來才發現：只要還聽得見他的笑聲，戰線就還沒垮。'),
  ranger: TR('翠林深處的獨行獵手，能在三百步外射穿一片落葉。她從不加入任何軍隊，這次會來，是因為虛蝕燒掉了她的森林。她說話總帶點調侃，彷彿一切盡在掌握；只有在拉滿弓弦、瞄準首領眉心的那一刻，她才會安靜下來。'),
  ninja: TR('蒼玄暗部沒有名字的忍者，「夜鴉」只是一個代號。他受命潛入裂隙調查，回來時整支小隊只剩他一人。從那之後他的話更少了，只用毒、煙與刀說話。沒有人知道面罩下是什麼表情——也許連他自己都忘了。'),
  monk: TR('蒼玄古剎的行腳僧，走遍天下數十年，鞋底不知磨破了多少雙。平日慈眉善目，連螞蟻都捨不得踩；可一旦出手，拳腳快得只剩殘影。他說虛蝕也是眾生，所以送牠們回去的時候，每一腳都會念一聲佛號。'),
  necro: TR('曾是艾爾蘭王立學院最出色的學者，因為研究亡者之術而被逐出王國。如今王國求她回來，她只是冷笑，卻還是來了。她說死亡不是終點，只是另一種開始——而在這片戰場上，每一個倒下的敵人，都會成為她的士兵。'),
  paladin: TR('艾爾蘭大教堂的誓約騎士，立誓終生不讓一位同伴死在她面前。她能溫柔地替人包紮，也能一錘把巨獸砸進地裡。裂隙之夜她沒能救下所有人，那份遺憾讓她更加堅定——如今就算同伴倒下，她也會把人從死亡那頭拉回來。'),
  engineer: TR('蒼玄墨門機關術的傳人，從小拆壞的東西比做出來的還多。她最得意的是會自己瞄準的弩臺，最喜歡的聲音是地雷爆炸。師父說墨門的機關只守不攻，她眨眨眼：「那我蓋的塔，也是在守呀。」'),
  taoist: TR('蒼玄雷部的持符天師，一張符就能召來九天驚雷。他說話像在對天宣令，一板一眼、不容置疑。裂隙開啟時，他在山頂連劈了三天三夜，才把第一波虛蝕擋在山門之外。他相信天道昭昭，邪不勝正——而他就是那道雷。'),
  ignis: TR('傳承「火之意志」的年輕勇者，曾在另一個世界挑戰過魔王。被裂隙捲進碎界之後，他二話不說就站上了最前線。熱血、衝動、有點莽撞，卻從不退後一步。他說火焰不會熄滅——只要心還在燃燒，就能一直戰鬥下去。'),
  duqu: TR('一生未嘗一敗的劍客，走遍天下只為求一場敗仗。高手們都不敢再接他的戰帖，他便越來越寂寞。直到裂隙打開、無窮無盡的敵人湧來，他第一次覺得：也許這裡有能讓他敗的東西。他從不親自出劍，身邊的飛劍替他說話。'),
  ragnar: TR('縱橫北海的傳奇英雄，一把雙面斧斬過吞船的海怪。一場風暴把他的船捲進暗流，醒來時已經身在碎界。他把這裡的敵人當成另一片海，把牠們推開、拉近、再一口氣葬進浪裡。他總是笑著跟大海說話，說等打完這一仗，要請大家喝北海的酒。'),
  jiuyu: TR('風語劍仙凌雲的同門師弟，天資不在師姐之下，偏偏總慢她一步。他閉關苦修，在雨中悟出「靈雨劍法」，出關第一件事就是去找師姐比劍——卻發現她早已下山守望世界樹。他禮數周到，驕傲卻藏不住：這一次，他要在戰場上追上她。'),
  rosetta: TR('艾爾蘭王都歌劇院的首席舞者。裂隙打開的那一晚，演出停在最後一幕之前，觀眾席在她眼前崩塌。她把舞衣上的緞帶換成帶刺的長鞭，走進了戰場。她說那場舞還沒跳完——這一次，她要觀眾看到最後。'),
  suyan: TR('聖儒閣當代掌門，千古一遇的陣法奇才，一揮手便能佈下數陣。可他天生留不住真氣，無法習武，陣也必須借「陣眼」才立得住。裂隙之夜，門生們為了護他四散失蹤，只剩護衛霍征陪在身邊。他溫文有禮，卻從未停止尋找他們。'),
  yanqiu: TR('蒼玄最有名的武生，台上千面，台下卻沒有人見過他真正的臉。戲班在裂隙之夜整團被吞沒，只有他活了下來。他照舊每天上妝、笑著亮相——只要還在戲裡，就不必面對那一晚。台下的觀眾換成了怪物，這齣戲，他打算一個人唱完。'),
  noel: TR('艾爾蘭小鎮木偶戲班的女兒，從小說話結巴，只有躲在幕後操著木偶騎士「蘭斯」時，才說得出完整的話。裂隙之夜，是蘭斯擋在孩子們前面——她這才明白，木偶的勇氣一直是她自己的。如今她走到幕前，帶著蘭斯一起上台。'),
  hanyue: TR('蒼玄第一高峰上開了一千年的雪絨花，幻化成了精靈。千年來她替迷途的旅人在雪裡鋪路，自己卻從不露面——山下的人只記得風雪裡一抹紅色的披帛。裂隙撕開那一夜，山裡的雪第一次染上了黑色。她終於走下山來：這一次，要迷路的是怪物。'),
  xingwusi: TR('天興門年輕一輩的大弟子，同門都叫他「大師兄」。他刀法穩、話更少，練功從不缺席，門規一條一條守得比誰都緊——像是怕自己哪一天會犯錯。沒有人知道他從哪裡來，掌門只說過一句：「這孩子的雷，是天生的。」裂隙撕開那一夜，天興門的師弟妹們第一次看見大師兄拔刀。'),
  meiqiaoer: TR('天興門裡劍法領悟最高的弟子。師兄弟練一套劍要一個月，她看一遍就會，還會順手改出三種變化——掌門說她的劍「沒有定形」。她愛笑、嘴上不饒人，總愛拿師兄弟開玩笑，劍招卻比誰都乾淨。裂隙撕開那夜，她御起滿天冰劍，第一次沒有在出劍前開玩笑。'),
  fuxuan: TR('天興門的下屆掌門人選，天興四俠裡最吵、也最可靠的那一個。他學武有個怪本事：別人的招，他看一眼就記住，記住了就拿來改——同門的刀、劍、扇、掌，全被他揉進自己創的〈九龍神劍訣〉，八種劍氣，一種比一種花俏。師兄弟笑他招式取名太中二，他不在乎；真到了出事的時候，大家還是會不自覺地站到他身後。'),
  liufeng: TR('水、火、聖、魔四氣同時落在一個少年身上——四氣在體內互相衝撞，他連多運一口內元都會咳血。他拜入天興門，只為學那一套能調和四氣的〈太和清興訣〉。平日溫和寡言，一把紙扇不離手；可每到出手之前，他都得先把四氣一一安撫好，等那一聲詠唱落下，掌中放出來的，從來不是小事。'),
  barrett: TR('艾爾蘭出了名的火槍改造狂，鬍子白了，手上的槍還沒改完。年輕時被嘲笑「火槍打不準、換彈又慢」，他就一輩子都在跟這兩件事較勁。裂隙之夜，鎮上的劍與魔法都擋不住怪物，是他那把冒著蒸氣的老槍守住了工坊大門。從那天起他更相信了：只要槍在手，就沒有解決不了的事。'),
};
const GAL_LINES = {   // 跟 voice/lines.json 的台詞一樣
  knight: { pick: TR('烈盾騎士，聽候差遣。'), q: TR('讓開！'), w: TR('烈焰，燃起！'), e: TR('衝著我來！'), r: TR('接受審判吧！'), die: TR('守住……聖樹……') },
  sword: { pick: TR('一劍足矣。'), q: TR('劍氣，破！'), w: TR('太慢了。'), e: TR('劍，隨我心。'), r: TR('萬劍歸宗！'), die: TR('劍……還未盡……') },
  mage: { pick: TR('星象已經給了答案。'), q: TR('星辰，墜落。'), w: TR('別想逃。'), e: TR('屏障展開。'), r: TR('群星啊，降臨吧！'), die: TR('星光……暗了……') },
  fox: { pick: TR('白綾來幫忙囉。'), q: TR('狐火，去！'), w: TR('撐住，我來了！'), e: TR('式神，出來吧！'), r: TR('九尾，現身！'), die: TR('對不起……大家……') },
  berserk: { pick: TR('哈！終於有架打了。'), q: TR('全部砍碎！'), w: TR('血！更多的血！'), e: TR('給我跪下！'), r: TR('我還沒倒下！'), die: TR('痛快……') },
  ranger: { pick: TR('獵物在哪？'), q: TR('一個都別想跑。'), w: TR('小心腳下。'), e: TR('看見你了。'), r: TR('一箭，結束。'), die: TR('失手了……') },
  ninja: { pick: TR('了解。'), q: TR('淬毒！'), w: TR('散！'), e: TR('背後！'), r: TR('死兆，已至。'), die: TR('任務……失敗……') },
  monk: { pick: TR('阿彌陀佛。'), q: TR('退下！'), w: TR('金鐘護體。'), e: TR('心靜，則氣順。'), r: TR('千手如來！'), die: TR('塵歸塵……') },
  necro: { pick: TR('死亡，只是開始。'), q: TR('一起痛苦吧。'), w: TR('起來，為我而戰。'), e: TR('衰弱吧。'), r: TR('你們的靈魂，歸我了。'), die: TR('我……還會回來……') },
  paladin: { pick: TR('願聖光與你同在。'), q: TR('聖光庇佑你。'), w: TR('聖盾，護我！'), e: TR('制裁！'), r: TR('以聖光之名，站起來！'), die: TR('聖光……不滅……') },
  engineer: { pick: TR('交給墨門的機關吧！'), q: TR('弩臺，架好！'), w: TR('全速運轉！'), e: TR('踩到算你倒楣！'), r: TR('機關巨獸，啟動！'), die: TR('零件……散了……') },
  taoist: { pick: TR('貧道玄霄，奉命降魔。'), q: TR('掌心雷！'), w: TR('定！'), e: TR('神行，疾！'), r: TR('天雷，聽我號令！'), die: TR('道法……自然……') },
  ignis: { pick: TR('火之勇者伊格尼斯，報到！'), q: TR('點火！'), w: TR('燒過去！'), e: TR('一個都別想跑！'), r: TR('四火齊燃——意！'), die: TR('勇者……是不會倒下的……我一定會回來……') },
  duqu: { pick: TR('但求一敗。'), q: TR('劍來。'), w: TR('以血養劍。'), e: TR('萬物，皆為我劍。'), r: TR('人劍合一。'), die: TR('終於……敗了。') },
  ragnar: { pick: TR('北海的拉格納，還沒輸給過浪。'), q: TR('浪來！'), w: TR('都給我捲進來！'), e: TR('海中，誰都別想站穩！'), r: TR('深海的老朋友——出來！'), die: TR('潮水……退了……') },
  jiuyu: { pick: TR('三尺秋水，請賜教。'), q: TR('下雨了。'), w: TR('借過。'), e: TR('劍，化無限。'), r: TR('雨落，劍成。'), die: TR('……原來，還差一點。') },
  rosetta: { pick: TR('上一場沒跳完。這一場，請看到最後。'), q: TR('小心，有刺。'), w: TR('踩不到。'), e: TR('睡吧。'), r: TR('最後一幕——開演！'), die: TR('幕……還沒落……') },
  suyan: { pick: TR('聖儒閣，蘇硯。門生未歸，恕我失禮了。'), q: TR('此路不通！'), w: TR('落筆成刃！'), e: TR('敵我不分！'), r: TR('霍征——點睛！'), die: TR('霍征……帶他們回去……') },
  yanqiu: { pick: TR('蒼玄，晏秋聲。好戲——開鑼！'), q: TR('看我的槍！'), w: TR('亮——相！'), e: TR('來呀，看這兒！'), r: TR('千面……無相！'), die: TR('這齣戲……還沒唱完……') },
  noel: { pick: TR('蘭斯，上台了。這一次……我站在幕前。'), q: TR('蘭斯，衝！'), w: TR('轉起來！'), e: TR('飛吧，蘭斯！'), r: TR('萬縷——提線劇場！'), die: TR('蘭斯……對不起……') },
  hanyue: { pick: TR('迷路了嗎？跟著雪走吧。'), q: TR('雪，落下吧。'), w: TR('這邊走。'), e: TR('風雪，起！'), r: TR('千山的雪——一起崩落吧！'), die: TR('雪……要融了……') },
  xingwusi: { pick: TR('天興門下，刑無私。'), q: TR('神皇令——雷來！'), w: TR('雷霆在身。'), e: TR('破！'), r: TR('九雷——震八荒！'), die: TR('師父……弟子……失職了……') },
  meiqiaoer: { pick: TR('天興門，梅巧兒——看劍！'), q: TR('玄穹訣，擊！'), w: TR('抓不到我喔。'), e: TR('變！'), r: TR('萬劍——天興！'), die: TR('這一劍……還沒教你呢……') },
  fuxuan: { pick: TR('天興門下，傅軒！大家——跟上！'), q: TR('九龍——並現！'), w: TR('這招，我看過了！'), e: TR('學以致用！'), r: TR('九龍神劍訣——九龍幻陣！'), die: TR('大家……先走……') },
  liufeng: { pick: TR('天興門下，柳風。四氣……今日就讓它們聽話。'), q: TR('人間煉獄！'), w: TR('天地——無聲。'), e: TR('心平，氣和。'), r: TR('怒流——四源掌！'), die: TR('四氣……壓不住了……') },
  barrett: { pick: TR('裂隙？只要槍在手，沒有解決不了的事！'), q: TR('加點火藥！'), w: TR('換彈匣！'), e: TR('看清楚了——砰！'), r: TR('全部給我炸——地毯式轟炸！'), die: TR('我的槍……還沒改完……') },
};
const GAL_BOSS = [
  { id: 'b5', w: 5, col: 0x5a4a3a, where: TR('主線・第 5 波'), sk: [TR('震地重擊'), TR('落石')], d: TR('被虛蝕侵蝕的古老石像，曾是守護世界樹的巨人。動作笨重，但每一拳都能震裂大地，還會招來落石砸向後排。') },
  { id: 'b10', w: 10, col: 0x3a2a6a, where: TR('主線・第 10 波'), sk: [TR('魂絲束縛'), TR('織魂召喚'), TR('虛空尖嘯')], d: TR('以亡魂為絲、以裂隙為梭的幽影。用魂絲把英雄綁在原地，再把織好的魂體放出來助戰。') },
  { id: 'b15', w: 15, col: 0x6a2a3a, where: TR('主線・第 15 波'), sk: [TR('獵殺突襲'), TR('血刃旋風')], d: TR('深淵裡最兇猛的掠食者，跑得比誰都快。專挑落單的獵物突襲，再用血刃旋風把身邊的一切撕碎。') },
  { id: 'b20', w: 20, col: 0x7a3a1a, where: TR('主線・第 20 波'), sk: [TR('燼滅火雨'), TR('熔岩震擊'), TR('烈焰眷族')], d: TR('率領烈焰眷族的魔將，所到之處只剩灰燼。火雨與熔岩會讓整片戰場變成煉獄。') },
  { id: 'b25', w: 25, col: 0x2a4a6a, where: TR('主線・第 25 波'), sk: [TR('碎星墜落'), TR('星震'), TR('星屑眷族')], d: TR('從碎裂的星空墜落的巨獸。牠把星辰一顆顆砸向大地，星震讓英雄站不穩腳步。') },
  { id: 'b30', w: 30, col: 0x200a30, where: TR('主線・第 30 波（最終首領）'), sk: [TR('終焉新星'), TR('虛蝕波動'), TR('滅世重擊'), TR('虛蝕眷族'), TR('狂暴・蛻變')], d: TR('一切虛蝕的源頭，要讓世界樹凋零的終焉之王。以長著骨翼的骸骨魔王現身；血量低於一半時陷入狂暴，骨翼碎裂、蛻變成浮空的虛蝕巫妖，招式越放越快。') },
  { id: 'e0', w: 40, col: 0x402060, where: TR('無限模式・第 40、60、80… 波'), sk: [TR('虛蝕波動'), TR('終焉新星'), TR('虛蝕眷族')], d: TR('終焉不滅的化身。在無限模式中一次又一次歸來，每一次都比上一次更強。') },
  { id: 'e1', w: 45, col: 0x602020, where: TR('無限模式・第 45、65、85… 波'), sk: [TR('魂絲束縛'), TR('熔岩震擊'), TR('織魂召喚')], d: TR('想要吞下所有光芒的巨龍。牠所到之處，天空就不會再亮。') },
  { id: 'e2', w: 50, col: 0x204060, where: TR('無限模式・第 50、70、90… 波'), sk: [TR('獵殺突襲'), TR('血刃旋風'), TR('烈焰眷族')], d: TR('踏碎過無數世界的藍色魔物。對牠來說，這個世界只是下一站。') },
  { id: 'e3', w: 35, col: 0x505010, where: TR('無限模式・第 35、55、75… 波'), sk: [TR('碎星墜落'), TR('震地重擊'), TR('星屑眷族')], d: TR('終焉留下的回響，在無盡的戰鬥中反覆甦醒，永遠不會真正結束。') },
  { id: 'mirror', w: 0, col: 0, where: TR('冥潭淵鏡・每個首領波'), sk: [TR('英雄本尊的招式')], d: TR('冥潭淵鏡映出的英雄倒影。三條路各來一位，使出跟英雄本尊一樣的招式；中路那一位體型最大，也最難纏。') },
];
const GAL_BGM = [
  ['menu', TR('萬界之心'), TR('主選單')], ['battle1', TR('裂隙初開'), TR('第 1～10 波')], ['battle2', TR('群英並起'), TR('第 11～20 波')], ['battle3', TR('守望至終'), TR('第 21～29 波')],
  ['boss', TR('虛蝕將至'), TR('首領戰')], ['final', TR('碎界之戰'), TR('第 30 波・最終首領')], ['victory', TR('晨光再臨'), TR('守望成功')], ['defeat', TR('殘燭'), TR('萬界之心殞落')],
  ['endless1', TR('永夜疾行'), TR('無限模式')], ['endless2', TR('鐵與鼓'), TR('無限模式')], ['endless3', TR('劍舞'), TR('無限模式')], ['endless4', TR('深淵迴廊'), TR('無限模式')], ['endless5', TR('不落之旗'), TR('無限模式')],
  ['endlessboss1', TR('虛蝕化身'), TR('無限模式・首領')], ['endlessboss2', TR('永夜吞噬者'), TR('無限模式・首領')], ['endlessboss3', TR('碎界行者'), TR('無限模式・首領')], ['endlessboss4', TR('終焉回響'), TR('無限模式・首領')], ['endlessboss5', TR('萬界之怒'), TR('無限模式・首領')],
  ['abyss_battle1', TR('潭底微光'), TR('冥潭淵鏡・第 1～10 波')], ['abyss_battle2', TR('鏡中回聲'), TR('冥潭淵鏡・第 11～20 波')], ['abyss_battle3', TR('沉淵'), TR('冥潭淵鏡・第 21～29 波')], ['abyss_boss', TR('倒影對決'), TR('冥潭淵鏡・首領戰')], ['abyss_final', TR('淵底之光'), TR('冥潭淵鏡・第 30 波')],
  ['drama_battle1', TR('開鑼'), TR('人生如戲・第 1～10 波')], ['drama_battle2', TR('武戲'), TR('人生如戲・第 11～20 波')], ['drama_battle3', TR('亂臺'), TR('人生如戲・第 21～29 波')], ['drama_boss', TR('登場'), TR('人生如戲・首領戰')], ['drama_final', TR('終幕'), TR('人生如戲・第 30 波')],
  ['film_sword', TR('雙劍傳說'), TR('雙劍傳說・微電影')], ['film_intro', TR('守望'), TR('守望・片頭動畫')], ['film_storm', TR('暴雨怒浪'), TR('暴雨怒浪・微電影')], ['film_abyss', TR('冥潭淵鏡'), TR('冥潭淵鏡・微電影')], ['film_ink', TR('一筆一舞'), TR('芳華引墨・一筆一舞')], ['film_drama', TR('同台異夢'), TR('同台異夢・微電影')], ['film_snow', TR('雪落槍鳴'), TR('雪落槍鳴・微電影')], ['film_eve', TR('平安夜'), TR('平安夜・微電影')], ['film_tianxing', TR('天興四俠'), TR('天興四俠・微電影')],   // 微電影的配樂（只在鑑賞室播，遊戲裡不會用到）
];
const GAL_FILM = [
  { src: 'assets/film/sword.mp4', img: 'assets/film/sword.jpg', n: TR('雙劍傳說・微電影'), len: '0:56', d: TR('凌雲與獨缺敗，兩把劍迎戰虛蝕之主・終焉。') },
  { src: 'assets/intro.mp4', img: 'assets/film/intro.jpg', n: TR('守望・片頭動畫'), len: '1:46', d: TR('裂隙打開的那一夜，英雄們聚到世界樹下。') },
  { src: 'assets/film/storm.mp4', img: 'assets/film/storm.jpg', n: TR('暴雨怒浪・微電影'), len: '1:16', d: TR('北海的拉格納被暗流捲進碎界，一斧掀起浪潮。') },
  { src: 'assets/film/abyss.mp4', img: 'assets/film/abyss.jpg', n: TR('冥潭淵鏡・微電影'), len: '1:25', d: TR('九雨出關，在冥潭裡看見了自己的倒影。') },
  { src: 'assets/film/ink.mp4', img: 'assets/film/ink.jpg', n: TR('芳華引墨・一筆一舞'), len: '1:14', d: TR('蘿賽塔的舞，蘇硯的陣——一筆一舞，守住戲台。') },
  { src: 'assets/film/drama.mp4', img: 'assets/film/drama.jpg', n: TR('同台異夢・微電影'), len: '1:32', d: TR('晏秋聲與諾艾爾，對上寫下整齣戲的提線魔偶。') },
  { src: 'assets/film/snow.mp4', img: 'assets/film/snow.jpg', n: TR('雪落槍鳴・微電影'), len: '1:39', d: TR('暴風雪的高峰上，巴雷特的槍凍住了；從不露面的寒月第一次現身。') },
  { src: 'assets/film/eve.mp4', img: 'assets/film/eve.jpg', n: TR('平安夜・微電影'), len: '1:44', d: TR('平安夜的裂隙裡，諾艾爾和蘭斯一起把星星掛上世界樹。') },
  { src: 'assets/film/tianxing.mp4', img: 'assets/film/tianxing.jpg', n: TR('天興四俠・微電影'), len: '2:32', d: TR('裂隙撕開天興門的那一夜，四個性子完全不同的同門第一次並肩作戰。') },
];
const GAL = { tab: 'hero', hero: 'knight', boss: 'b5', sig: false, aw: false, demo: false, img: {}, sil: {}, imgBusy: false, au: null, tr: -1, mt: null };

// ---------- 首領圖鑑紀錄 ----------
function codex() {
  let c = LS.get('sj_codex', null); if (c && c.v === 1) return c;
  // 第一次：用以前的通關紀錄與排行榜補登已經打倒過的首領
  c = { v: 1, boss: {} }; const clr = LS.get('sj_clear', {}), rank = LS.get('sj_rank', {});
  if (clr.normal || clr.hard || clr.hell) for (const w of [5, 10, 15, 20, 25, 30]) c.boss['b' + w] = 1;
  if (clr.abyss) c.boss.mirror = 1;
  for (const d in rank) for (const e of rank[d] || []) { const top = e.cleared ? Math.max(e.wave, 31) : e.wave;
    for (let w = 5; w < top; w += 5) { if (d === 'abyss' && w <= 30) c.boss.mirror = 1; else if (w <= 30) c.boss['b' + w] = 1; else c.boss['e' + ((w / 5 | 0) % 4)] = 1; } }
  LS.set('sj_codex', c); return c;
}
function codexMark(id) { const c = codex(); if (c.boss[id]) return; c.boss[id] = 1; LS.set('sj_codex', c); }
const _killGal = kill;
kill = function (u, src) { const was = u && u.alive; _killGal(u, src);
  if (!was || !u.boss || u.team !== 'enemy' || G.state !== 'play') return;
  if (u.drId) codexMark(u.drId); else if (u.mirror) codexMark('mirror'); else if (u.type === 'boss' && u.w) codexMark(u.w <= 30 ? 'b' + u.w : 'e' + ((u.w / 5 | 0) % 4)); };
const galBossName = b => b.n ? b.n : b.id === 'mirror' ? TR('冥潭倒影') : b.w <= 30 ? BOSSES[b.w].name : endlessBoss(b.w).name.split('·')[0];

// ---------- 首領的立繪：用遊戲裡的模型拍一張 ----------
function galBossShots() {
  if (GAL.imgBusy || !ASSETS_READY || GAL_BOSS.every(b => GAL.img[b.id])) return; GAL.imgBusy = true;
  const SIL = new THREE.MeshBasicMaterial({ color: 0x050307 }), W = 360, H = 360, sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 200), pr = renderer.getPixelRatio();
  sc.add(new THREE.HemisphereLight(0xffffff, 0x443355, 0.8));
  const key = new THREE.DirectionalLight(0xfff0d8, 1.25); key.position.set(3, 5, 5); sc.add(key);
  const rim = new THREE.DirectionalLight(0xb088ff, 1.0); rim.position.set(-4, 3, -4); sc.add(rim);
  renderer.setPixelRatio(1); renderer.setSize(W, H, false);
  try {
    for (const b of GAL_BOSS) { if (GAL.img[b.id]) continue; let m;
      try { m = b.id === 'mirror' ? mirrorModel('jiuyu') : enemyModel('boss', b.col); } catch (e) { console.error(e); continue; }
      const root = m.root; root.rotation.y = 0.45; root.traverse(o => { o.castShadow = false; }); if (m.char && m.char.mixer) m.char.mixer.update(0.6); else if (m.mixer) m.mixer.update(0.6);
      sc.add(root); root.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(root), sz = box.getSize(new THREE.Vector3()), cy = box.min.y + sz.y * 0.5, hgt = Math.max(sz.y, sz.x * 0.9, 1);
      const d = hgt * 0.5 / Math.tan(15 * Math.PI / 180) * 1.12; cam.position.set(0, cy + hgt * 0.12, d); cam.lookAt(0, cy, 0);
      sc.background = new THREE.Color(b.col || 0x203050).multiplyScalar(0.35).add(new THREE.Color(0x0a0812));
      renderer.render(sc, cam); GAL.img[b.id] = renderer.domElement.toDataURL('image/jpeg', 0.88);
      sc.overrideMaterial = SIL; sc.background = new THREE.Color(0x2a2230); renderer.render(sc, cam); GAL.sil[b.id] = renderer.domElement.toDataURL('image/jpeg', 0.85); sc.overrideMaterial = null; sc.remove(root);
      if (m.char && m.char.free) m.char.free(); }
  } finally { renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight); GAL.imgBusy = false; }
}

// ---------- 介面 ----------
function galOpen(tab) {
  if (tab) GAL.tab = tab; let el = $('gal');
  if (!el) { el = document.createElement('div'); el.id = 'gal'; document.body.appendChild(el);
    el.addEventListener('click', galClick);
    // 看大圖時左右滑動切換（手機）
    let tx = null; el.addEventListener('touchstart', e => { tx = GAL.lb >= 0 && e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
    el.addEventListener('touchend', e => { if (tx === null || GAL.lb < 0) return; const dx = e.changedTouches[0].clientX - tx; tx = null; if (Math.abs(dx) > 50) galLbStep(dx < 0 ? 1 : -1); }); }
  el.classList.add('on'); galDraw();
}
function galClose(keepMusic) { const el = $('gal'); if (el) el.classList.remove('on'); if (!keepMusic) galStop(); }
const GAL_TABS = [['hero', TR('🎭 角色')], ['art', TR('🖼️ 人物立繪')], ['boss', TR('👹 首領圖鑑')], ['bgm', TR('🎵 音樂')], ['film', TR('🎬 微電影')], ['ach', TR('🏆 成就')]];
function galDraw() {
  const el = $('gal'); if (!el) return; GAL.lb = -1;
  const body = GAL.tab === 'art' ? galArt() : GAL.tab === 'hero' ? galHero() : GAL.tab === 'boss' ? galBoss() : GAL.tab === 'bgm' ? galBgm() : GAL.tab === 'film' ? galFilm() : galAch();
  el.innerHTML = TR`<div class="gtop"><h2>鑑賞室</h2><div class="gtabs">${GAL_TABS.map(([k, n]) => `<div data-t="${k}" class="${k === GAL.tab ? 'on' : ''}">${n}</div>`).join('')}</div><button class="gbtn" data-a="x">關閉</button></div><div class="gbody g-${GAL.tab}">${body}</div>`;
  if (GAL.tab === 'bgm') galBar();
}
function galHero() {
  const k = GAL.hero, d = HEROES[k], [ttl, nm] = d.name.split('·'), L = GAL_LINES[k] || {}, ready = ASSETS_READY;
  const face = h => (typeof HERO_FACE !== 'undefined' && HERO_FACE[h]) || 'assets/still/' + h + '.jpg';
  const grid = HERO_KEYS.map(h => `<div class="gface${h === k ? ' on' : ''}" data-h="${h}" style="background-image:url(${face(h)});--hc:${HEROES[h].color}"><b>${HEROES[h].name.split('·')[1]}</b></div>`).join('');
  const vk = [['pick', TR('選角')], ['q', 'Q'], ['w', 'W'], ['e', 'E'], ['r', 'R'], ['die', TR('倒下')]];
  const voices = vk.filter(([v]) => L[v]).map(([v, n]) => `<button class="gv" data-v="${v}"><i>▶</i><small>${n}</small>${L[v]}</button>`).join('');
  const demo = [-1, 0, 1, 2, 3].map(i => { const s = i < 0 ? null : SK[d.skills[i]];
    return `<button class="gd" data-d="${i}"${ready ? '' : ' disabled'}><i>${s ? s.icon : d.proj ? '🏹' : '⚔️'}</i><small>${i < 0 ? TR('普攻') : 'QWER'[i]}</small>${s ? s.name : TR('普通攻擊')}</button>`; }).join('');
  return TR`<div class="gl">${grid}</div><div class="gr">
    <div class="gstill" style="background-image:url(assets/still/${k}.jpg);background-position:${Math.round(((window.STILL_FX || {})[k] || 0.6) * 100)}% 35%"><div class="gname"><small>${ttl}</small><b>${nm}</b><span>${d.realm}・${d.role}・${ATTR_NAME[d.pri]}型</span></div></div>
    <div class="gsec"><h4>故事</h4><p class="gstory">${GAL_STORY[k] || d.desc}</p></div>
    <!--pb--><div class="gsec"><h4>語音</h4><div class="gvs">${voices}</div></div>
    <div class="gsec"><h4>技能展示<label><input type="checkbox" data-o="sig"${GAL.sig ? ' checked' : ''}> 裝備專屬武器</label><label><input type="checkbox" data-o="aw"${GAL.aw ? ' checked' : ''}> 技能覺醒</label></h4>
      <div class="gds">${demo}</div>${ready ? '' : TR('<p class="c-d">模型載入中，稍等一下就能看技能展示。</p>')}</div></div>`;
}
function galBoss() {
  galBossShots(); const c = codex().boss, b = GAL_BOSS.find(x => x.id === GAL.boss) || GAL_BOSS[0], got = !!c[b.id], n = GAL_BOSS.filter(x => c[x.id]).length;
  const img = id => { const u = (c[id] ? GAL.img : GAL.sil)[id]; return u ? `background-image:url(${u})` : ''; };
  const grid = GAL_BOSS.map(x => `<div class="gbc${x.id === b.id ? ' on' : ''}${c[x.id] ? '' : ' lock'}" data-b="${x.id}"><div class="gbi" style="${img(x.id)}"></div><b>${c[x.id] ? galBossName(x) : '？？？'}</b><small>${x.where}</small></div>`).join('');
  const bl = typeof BOSS_LINES !== 'undefined' && BOSS_LINES[b.id];
  const det = got ? TR`<h3>${galBossName(b)}</h3><div class="gwhere">${b.where}</div><p>${b.d}</p><h4>招式</h4><div class="gsks">${b.sk.map(s => `<span>${s}</span>`).join('')}</div>
      ${bl ? TR`<h4>台詞</h4><div class="gvs"><button class="gv" data-bv="in"><i>▶</i><small>登場</small>${bl.in}</button><button class="gv" data-bv="out"><i>▶</i><small>倒下</small>${bl.out}</button></div>` : ''}`
    : TR`<h3>？？？</h3><div class="gwhere">${b.where}</div><p class="c-d">還沒有打倒過這隻首領。打倒之後，這裡會記下牠的樣子、招式與台詞。</p>`;
  return TR`<div class="gl"><div class="gcnt">已收集 ${n} / ${GAL_BOSS.length}</div>${grid}</div><div class="gr"><div class="gbig${got ? '' : ' lock'}" style="${img(b.id)}">${GAL.img[b.id] ? '' : TR('<span>載入中…</span>')}</div>${det}</div>`;
}
function galBgm() {
  let g = '';
  return `<div class="gplay" id="galBar"></div><div class="gtracks">${GAL_BGM.map(([f, n, at], i) => { const grp = i < 8 ? TR('主線') : i < 13 ? TR('無限模式') : i < 18 ? TR('無限模式・首領') : i < 23 ? TR('冥潭淵鏡') : i < 28 ? TR('人生如戲') : TR('微電影配樂'), h = grp !== g ? `<h4>${grp}</h4>` : ''; g = grp;
    return `${h}<div class="gtr${i === GAL.tr ? ' on' : ''}" data-tr="${i}"><i>${i === GAL.tr && GAL.au && !GAL.au.paused ? '❚❚' : '▶'}</i><b>${n}</b><small>${at}</small></div>`; }).join('')}</div>`;
}
function galFilm() {
  return `<div class="gfilms">${GAL_FILM.map((f, i) => `<div class="gfm" data-f="${i}"><div class="gfi" style="background-image:url(${f.img})"><i>▶</i><em>${f.len}</em></div><b>${f.n}</b><small>${f.d}</small></div>`).join('')}</div>`;
}
// ---------- 人物立繪：一般立繪＝主選單輪播圖，聖誕立繪＝造型商店那張（兌換之後才看得到） ----------
function galArtList() {
  const SA = typeof SKIN_ART !== 'undefined' ? SKIN_ART : { skins: [], carousel: [] }, own = typeof skOwnAll === 'function' ? skOwnAll() : {}, nm = h => HEROES[h].name.split('·');
  const base = HERO_KEYS.map(h => ({ k: h, src: SA.carousel.includes(h) ? `assets/carousel/${h}.jpg` : `assets/still/${h}.jpg`, t: nm(h)[0], n: nm(h)[1] }));
  const xm = HERO_KEYS.filter(h => SA.skins.includes(h)).map(h => ({ k: h, src: `assets/skins/${h}_xmas.jpg`, t: nm(h)[1], n: typeof XMAS !== 'undefined' && XMAS[h] ? XMAS[h].n : nm(h)[1], sk: 1, lock: !own[h] }));
  return base.concat(xm);
}
function galArt() {
  const L = GAL.art = galArtList(), xm = L.filter(a => a.sk), got = xm.filter(a => !a.lock).length;
  const tile = (a, i) => `<div class="gart${a.lock ? ' lock' : ''}${a.sk ? ' xm' : ''}" data-art="${i}"><div class="gai" style="background-image:url(${a.src})"></div>${a.lock ? TR('<em>🔒 造型商店兌換後解鎖</em>') : ''}<b>${a.n}</b><small>${a.t}</small></div>`;
  return TR`<div class="garts"><h4>一般立繪</h4>${L.map((a, i) => a.sk ? '' : tile(a, i)).join('')}${xm.length ? TR`<h4>🎄 聖誕造型<small>已兌換 ${got} / ${xm.length}</small></h4>` : ''}${L.map((a, i) => a.sk ? tile(a, i) : '').join('')}</div>`;
}
// 看大圖：左右切換只在看得到的圖之間跳（還沒兌換的聖誕立繪跳過）
function galLb(i) {
  const el = $('gal'); if (!el) return; let lb = el.querySelector('.glb'); const L = GAL.art || [];
  if (i < 0 || !L[i]) { GAL.lb = -1; if (lb) lb.remove(); return; }
  GAL.lb = i; const a = L[i], vis = L.map((x, j) => x.lock ? -1 : j).filter(j => j >= 0);
  if (!lb) { lb = document.createElement('div'); lb.className = 'glb'; el.appendChild(lb); }
  lb.innerHTML = `<img src="${a.src}" alt=""><button class="glbp" data-lb="-1">‹</button><button class="glbn" data-lb="1">›</button><button class="glbx" data-a="lbx">✕</button><div class="glbt"><b>${a.n}</b><small>${a.sk ? TR('聖誕造型') + '・' : ''}${a.t}</small><span>${vis.indexOf(i) + 1} / ${vis.length}</span></div>`;
}
function galLbStep(d) { const L = GAL.art || [], vis = L.map((x, j) => x.lock ? -1 : j).filter(j => j >= 0); if (GAL.lb < 0 || !vis.length) return;
  const p = vis.indexOf(GAL.lb); sfx('ui_click'); galLb(vis[(p + d + vis.length) % vis.length]); }
function galAch() { return TR('<div class="gsoon">🏆<br>成就系統製作中，完成後會出現在這裡。</div>'); }

// ---------- 音樂播放 ----------
function galMute(on) {
  if (on) { if (GAL.mt) return; GAL.bv = BGM.vol; BGM.vol = 0; const m = () => { const a = BGM.cur && BGM.audio[BGM.cur]; if (a) { clearInterval(a._fade); a.volume = 0; } }; m(); GAL.mt = setInterval(m, 300); }
  else if (GAL.mt) { clearInterval(GAL.mt); GAL.mt = null; BGM.vol = GAL.bv; const a = BGM.cur && BGM.audio[BGM.cur]; if (a) BGM.fade(a, BGM.vol, 1.2); }
}
function galPlay(i) {
  if (i === GAL.tr && GAL.au) { if (GAL.au.paused) GAL.au.play().catch(() => {}); else GAL.au.pause(); galDraw(); return; }
  galStop(true); GAL.tr = i; const a = GAL.au = new Audio('bgm/' + GAL_BGM[i][0] + '.mp3'); a.volume = Math.max(0.25, GAL.bv !== undefined && GAL.mt ? GAL.bv : BGM.vol) || 0.6;
  a.onended = () => galPlay((i + 1) % GAL_BGM.length); a.ontimeupdate = galBar; a.play().catch(() => {}); galMute(true); galDraw();
}
function galStop(keepMute) { if (GAL.au) { GAL.au.pause(); GAL.au.onended = GAL.au.ontimeupdate = null; GAL.au = null; } GAL.tr = -1; if (!keepMute) galMute(false); }
function galBar() { const el = $('galBar'); if (!el) return; const a = GAL.au, t = GAL_BGM[GAL.tr];
  if (!a || !t) { el.dataset.tr = ''; el.innerHTML = TR('<span class="c-d">點一首曲子開始播放（播放時選單音樂會暫停）</span>'); return; }
  const d = a.duration || 0, k = d ? a.currentTime / d : 0, tm = `${fmtTime(a.currentTime)} / ${d ? fmtTime(d) : '--:--'}`;
  if (el.dataset.tr === String(GAL.tr) && el.querySelector('.gpb')) { el.querySelector('.gpb i').style.width = (k * 100).toFixed(1) + '%'; el.querySelector('small').textContent = tm; el.querySelector('[data-a="pp"]').textContent = a.paused ? '▶' : '❚❚'; return; }   // 只更新進度，不重畫（重畫會吃掉點擊）
  el.dataset.tr = GAL.tr;
  el.innerHTML = `<button data-a="pp">${a.paused ? '▶' : '❚❚'}</button><b>${t[1]}</b><div class="gpb" data-a="seek"><i style="width:${(k * 100).toFixed(1)}%"></i></div><small>${tm}</small><button data-a="stop">■</button>`; }

// ---------- 點擊 ----------
function galClick(e) {
  const t = e.target, q = s => t.closest(s);
  if (q('[data-a="x"]')) { sfx('ui_back'); galClose(); return; }
  const lbd = q('[data-lb]'); if (lbd) { galLbStep(+lbd.dataset.lb); return; }
  if (q('[data-a="lbx"]') || t.classList.contains('glb')) { sfx('ui_back'); galLb(-1); return; }
  if (q('.glb')) return;
  const ar = q('[data-art]'); if (ar) { const a = (GAL.art || [])[+ar.dataset.art]; if (!a || a.lock) { sfx('ui_back'); return; } sfx('ui_click'); galLb(+ar.dataset.art); return; }
  const tb = q('.gtabs [data-t]'); if (tb) { GAL.tab = tb.dataset.t; sfx('ui_click'); galDraw(); return; }
  const h = q('[data-h]'); if (h) { GAL.hero = h.dataset.h; sfx('ui_click'); galDraw(); return; }
  const v = q('[data-v]'); if (v) { VOICE.play(GAL.hero, v.dataset.v, 0, true); return; }
  const o = t.dataset && t.dataset.o; if (o) { GAL[o] = t.checked; return; }
  const d = q('[data-d]'); if (d && !d.disabled) { galDemo(+d.dataset.d); return; }
  const b = q('[data-b]'); if (b) { GAL.boss = b.dataset.b; sfx('ui_click'); galDraw(); return; }
  const bv = q('[data-bv]'); if (bv) { const bb = GAL_BOSS.find(x => x.id === GAL.boss); if (bb && bb.w) { bossVoiceLoad(bb.w, bb.id); const go = () => VOICE.play('boss_' + bb.id, bv.dataset.bv, 0, true); if (!go()) setTimeout(go, 700); } return; }
  const tr = q('[data-tr]'); if (tr) { galPlay(+tr.dataset.tr); return; }
  if (q('[data-a="pp"]')) { galPlay(GAL.tr); return; }
  if (q('[data-a="stop"]')) { galStop(); galDraw(); return; }
  const sk = q('[data-a="seek"]'); if (sk && GAL.au && GAL.au.duration) { const r = sk.getBoundingClientRect(); GAL.au.currentTime = GAL.au.duration * clamp((e.clientX - r.left) / r.width, 0, 1); galBar(); return; }
  const f = q('[data-f]'); if (f) { galStop(); INTRO.play(GAL_FILM[+f.dataset.f].src); return; }
}
addEventListener('keydown', e => { const el = $('gal'); if (el && el.classList.contains('on') && GAL.lb >= 0) { if (e.key === 'Escape') { e.preventDefault(); galLb(-1); } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); galLbStep(e.key === 'ArrowLeft' ? -1 : 1); } return; }
  if (e.key === 'Escape' && el && el.classList.contains('on') && !INTRO.el) { e.preventDefault(); galClose(); } });

// ---------- 技能展示：沿用選角畫面那一套，按「返回」回到鑑賞室 ----------
function galDemo(slot) {
  if (!ASSETS_READY) return; galClose(); GAL.demo = true; DEMO.sig = GAL.sig; DEMO.aw = GAL.aw;
  $('title').style.display = 'none'; document.body.classList.add('galdemo'); demoStart(GAL.hero);
  if (slot !== DEMO.slot) { DEMO.slot = slot; demoPanel(); demoSetup(); }
}
const _demoEndGal = demoEnd;
demoEnd = function (pickIt) {
  if (!GAL.demo) return _demoEndGal.apply(this, arguments);
  GAL.demo = false; GAL.hero = DEMO.key; GAL.sig = DEMO.sig; GAL.aw = DEMO.aw; _demoEndGal(false); document.body.classList.remove('galdemo');
  const t = $('title'); t.style.display = 'flex'; t.style.opacity = '1'; galOpen('hero');
};

// ---------- 開始畫面的按鈕 ----------
(function () {
  const r = $('tRank'); if (!r) return; const b = document.createElement('button'); b.id = 'tGal'; b.textContent = TR('鑑賞室'); r.parentNode.insertBefore(b, r.nextSibling);
  b.onclick = () => { try { initAudio(); } catch (e) {} if (FS.auto) FS.enter(); galOpen(); };
  const st = document.createElement('style');
  st.textContent = `#gal{position:fixed;inset:0;z-index:60;display:none;flex-direction:column;background:radial-gradient(ellipse at 50% 0,#2a1c10,#0c0806 70%);color:#eadfc4}
#gal.on{display:flex}
#gal ::-webkit-scrollbar{width:8px}#gal ::-webkit-scrollbar-thumb{background:#5a4424;border-radius:4px}#gal ::-webkit-scrollbar-track{background:transparent}
#gal .gtop{display:flex;align-items:center;gap:14px;padding:10px 18px;border-bottom:2px solid #6a5028;background:rgba(20,13,6,.9)}
#gal .gtop h2{margin:0;font-family:"DFKai-SB","標楷體","KaiTi",serif;color:#ffd76a;letter-spacing:.2em;font-size:26px}
#gal .gtabs{display:flex;gap:6px;flex:1;flex-wrap:wrap}
#gal .gtabs div{padding:7px 16px;border:1px solid #6a5028;border-radius:16px;cursor:pointer;color:#c9b98a;background:rgba(40,28,12,.7)}
#gal .gtabs div.on{background:linear-gradient(#a8741c,#6a4410);color:#fffbe6;border-color:#ffd76a}
#gal .gbody{flex:1;min-height:0;display:flex;gap:14px;padding:14px 18px}
#gal .gl{width:min(40%,430px);overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(78px,1fr));gap:8px;align-content:start;padding-right:4px}
#gal .gr{flex:1;min-width:0;overflow:auto;padding-right:4px}
#gal .gface{aspect-ratio:6/7;border-radius:8px;background-size:cover;background-position:center;border:2px solid #3a2c18;position:relative;cursor:pointer;overflow:hidden}
#gal .gface b{position:absolute;left:0;right:0;bottom:0;font-size:12px;text-align:center;background:rgba(0,0,0,.6);padding:2px 0;font-weight:normal}
#gal .gface:hover{border-color:#a88a45}#gal .gface.on{border-color:#ffd76a;box-shadow:0 0 12px var(--hc)}
#gal .gstill{height:min(38vh,320px);border-radius:10px;background-size:cover;position:relative;border:1px solid #6a5028}
#gal .gname{position:absolute;left:0;bottom:0;padding:14px 20px;background:linear-gradient(90deg,rgba(8,5,2,.85),rgba(8,5,2,0));border-radius:0 0 0 10px}
#gal .gname small{display:block;color:#c9b98a;font-size:14px}#gal .gname b{font-family:"DFKai-SB","標楷體","KaiTi",serif;font-size:34px;color:#ffe9b0;letter-spacing:.1em}#gal .gname span{display:block;font-size:12px;color:#a99a7a}
#gal .gsec{margin-top:12px}#gal h4{margin:0 0 6px;color:#ffd76a;font-size:15px;display:flex;gap:14px;align-items:center}#gal h4 label{font-size:13px;color:#c9b98a;font-weight:normal;cursor:pointer}
#gal .gstory{margin:0;line-height:1.85;font-size:15px}
#gal .gvs,#gal .gds{display:flex;flex-wrap:wrap;gap:6px}
#gal .gv,#gal .gd{font-family:inherit;font-size:13px;color:#eadfc4;background:rgba(40,28,12,.85);border:1px solid #6a5028;border-radius:8px;padding:6px 10px;cursor:pointer;text-align:left;display:flex;align-items:center;gap:6px}
#gal .gv:hover,#gal .gd:hover:not(:disabled){border-color:#ffd76a;color:#fffbe6}#gal .gd:disabled{opacity:.45;cursor:default}
#gal .gv i,#gal .gd i{font-style:normal;color:#ffd76a}#gal .gv small,#gal .gd small{color:#a99a7a;border:1px solid #5a4424;border-radius:4px;padding:0 4px}
#gal .g-boss .gl{grid-template-columns:repeat(auto-fill,minmax(118px,1fr))}
#gal .gcnt{grid-column:1/-1;color:#c9b98a;font-size:13px}
#gal .gbc{border:2px solid #3a2c18;border-radius:8px;padding:4px;cursor:pointer;text-align:center;background:rgba(20,13,6,.7)}#gal .gbc.on{border-color:#ffd76a}
#gal .gbc b{display:block;font-size:13px;margin-top:3px}#gal .gbc small{display:block;font-size:10px;color:#a99a7a}
#gal .gbi{aspect-ratio:1/1;border-radius:5px;background:#120c08 center/cover}
#gal .gbc.lock{background:rgba(10,8,6,.8)}#gal .gbc.lock b{color:#8a7a5a}
#gal .gbig{width:min(320px,60%);aspect-ratio:1/1;border-radius:10px;background:#120c08 center/cover;border:1px solid #6a5028;float:right;margin:0 0 10px 14px;display:flex;align-items:center;justify-content:center;color:#a99a7a}
#gal .gr h3{margin:0;font-family:"DFKai-SB","標楷體","KaiTi",serif;font-size:30px;color:#ffe9b0}#gal .gwhere{color:#c9b98a;font-size:13px;margin:2px 0 8px}#gal .gr p{line-height:1.8}
#gal .gsks{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px}#gal .gsks span{padding:3px 10px;border-radius:10px;background:#3a2410;border:1px solid #8a5a30;font-size:13px}
#gal .g-bgm,#gal .g-film,#gal .g-ach,#gal .g-art{flex-direction:column}
#gal .garts{flex:1;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px;align-content:start;padding-right:4px}
#gal .garts h4{grid-column:1/-1;margin:6px 0 0}#gal .garts h4 small{color:#a99a7a;font-weight:normal;font-size:13px}
#gal .gart{cursor:pointer;position:relative}#gal .gai{aspect-ratio:16/9;border-radius:8px;background:#120c08 center/cover;border:1px solid #6a5028;transition:transform .2s}
#gal .gart:hover .gai{border-color:#ffd76a;box-shadow:0 0 16px rgba(255,210,100,.35);transform:scale(1.02)}#gal .gart.xm .gai{border-color:#8a3a2a}
#gal .gart b{display:block;margin-top:5px;color:#ffe9b0;font-weight:normal}#gal .gart small{color:#a99a7a;font-size:12px}
#gal .gart.lock{cursor:default}#gal .gart.lock .gai{filter:blur(10px) brightness(.35) grayscale(.6)}#gal .gart.lock:hover .gai{transform:none;box-shadow:none;border-color:#6a5028}#gal .gart.lock b{color:#8a7a5a}
#gal .gart em{position:absolute;left:0;right:0;top:0;aspect-ratio:16/9;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:13px;color:#c9b98a;text-align:center;padding:0 8px}
#gal .glb{position:absolute;inset:0;z-index:5;background:rgba(4,3,2,.94);display:flex;align-items:center;justify-content:center}
#gal .glb img{max-width:calc(100% - 140px);max-height:calc(100% - 90px);border-radius:8px;box-shadow:0 0 40px rgba(0,0,0,.8);border:1px solid #6a5028;pointer-events:none}
#gal .glb button{position:absolute;font-family:inherit;color:#ffd76a;background:rgba(40,28,12,.85);border:1px solid #8a6a30;cursor:pointer;border-radius:50%}
#gal .glbp,#gal .glbn{top:50%;transform:translateY(-50%);width:52px;height:52px;font-size:34px;line-height:1;padding-bottom:4px}#gal .glbp{left:14px}#gal .glbn{right:14px}
#gal .glb button:hover{border-color:#ffd76a;color:#fffbe6}#gal .glbx{top:12px;right:14px;width:40px;height:40px;font-size:18px}
#gal .glbt{position:absolute;left:0;right:0;bottom:10px;text-align:center;pointer-events:none}#gal .glbt b{font-family:"DFKai-SB","標楷體","KaiTi",serif;font-size:24px;color:#ffe9b0;letter-spacing:.1em;margin-right:10px}#gal .glbt small{color:#c9b98a}#gal .glbt span{margin-left:12px;color:#a99a7a;font-size:13px}
#gal .gplay{display:flex;align-items:center;gap:10px;padding:10px 14px;border:1px solid #6a5028;border-radius:10px;background:rgba(20,13,6,.85);min-height:46px}
#gal .gplay button{font-family:inherit;font-size:16px;width:38px;height:32px;border-radius:6px;border:1px solid #8a6a30;background:#3a2810;color:#ffd76a;cursor:pointer}
#gal .gplay b{min-width:110px;color:#ffe9b0}#gal .gpb{flex:1;height:8px;border-radius:4px;background:#2a2014;cursor:pointer;overflow:hidden}#gal .gpb i{display:block;height:100%;background:linear-gradient(90deg,#c8921e,#ffd76a)}
#gal .gplay small{color:#a99a7a;min-width:84px;text-align:right}
#gal .gtracks{flex:1;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:6px;align-content:start}
#gal .gtracks h4{grid-column:1/-1;margin:8px 0 0}
#gal .gtr{display:flex;align-items:center;gap:10px;padding:8px 12px;border:1px solid #4a3a20;border-radius:8px;cursor:pointer;background:rgba(30,20,10,.7)}
#gal .gtr:hover{border-color:#a88a45}#gal .gtr.on{border-color:#ffd76a;background:rgba(80,54,16,.6)}
#gal .gtr i{font-style:normal;color:#ffd76a;width:18px}#gal .gtr b{font-weight:normal}#gal .gtr small{margin-left:auto;color:#a99a7a;font-size:11px}
#gal .gfilms{overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px;align-content:start}
#gal .gfm{cursor:pointer}#gal .gfi{aspect-ratio:16/9;border-radius:8px;background:#000 center/cover;border:1px solid #6a5028;position:relative}
#gal .gfm:hover .gfi{border-color:#ffd76a;box-shadow:0 0 16px rgba(255,210,100,.35)}
#gal .gfi i{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-style:normal;font-size:30px;color:#fffbe6;background:rgba(0,0,0,.45);width:58px;height:58px;border-radius:50%;display:flex;align-items:center;justify-content:center;padding-left:4px;box-sizing:border-box}
#gal .gfi em{position:absolute;right:6px;bottom:6px;font-style:normal;font-size:12px;background:rgba(0,0,0,.65);padding:1px 6px;border-radius:4px}
#gal .gfm b{display:block;margin-top:6px;color:#ffe9b0}#gal .gfm small{color:#a99a7a;font-size:12px}
#gal .gsoon{margin:auto;text-align:center;font-size:18px;color:#c9b98a;line-height:2.2}
body.galdemo #demoP [data-a="pick"]{display:none}
body.mobile #gal .gtop{padding:6px 10px;gap:8px}body.mobile #gal .gtop h2{font-size:18px}body.mobile #gal .gtabs div{padding:4px 10px;font-size:13px}
body.mobile #gal .gbody{padding:8px 10px;gap:10px}body.mobile #gal .gl{grid-template-columns:repeat(auto-fill,minmax(56px,1fr));gap:5px}
body.mobile #gal .garts{grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px}body.mobile #gal .gart b{font-size:13px}body.mobile #gal .gart em{font-size:11px}
body.mobile #gal .glb img{max-width:calc(100% - 20px);max-height:calc(100% - 70px)}body.mobile #gal .glbp,body.mobile #gal .glbn{width:40px;height:40px;font-size:26px;opacity:.8}body.mobile #gal .glbp{left:6px}body.mobile #gal .glbn{right:6px}body.mobile #gal .glbt b{font-size:18px}
body.mobile #gal .gstill{height:34vh}body.mobile #gal .gname b{font-size:24px}body.mobile #gal .gstory{font-size:13px;line-height:1.7}`;
  document.head.appendChild(st);
})();
