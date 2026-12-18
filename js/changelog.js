'use strict';
// ================= 改版紀錄：開始畫面左上角「📜 改版紀錄」；更新後第一次打開遊戲自動跳出最新那一版 =================
// CHANGELOG 最新的放最前面。每一版的檔案只放到它自己為止（舊版本的發布檔裡，後面的版本要刪掉）
// 看過哪一版記在 sj_clseen；第一次玩的人（沒有任何紀錄）不跳，直接記成已看過
const CHANGELOG = [
  { id: 'xueluo', name: TR('雪落槍鳴'), date: '2026/12/19', items: [
    TR('新英雄：雪絨花精・寒月、火槍改造狂・巴雷特（共 22 位）；新的負面狀態「凍傷」，疊滿會整個凍住'),
    TR('巴雷特的火槍：子彈不會追蹤、彈匣打完要停下來換（F 鍵主動換）；Q、W、E 三招一共只有 12 點，要自己選主修'),
    TR('冥潭淵鏡加入寒月、巴雷特的倒影；新增兩本冥淵之書'),
    TR('鑑賞室加入兩位新英雄的故事、語音與成就'),
    TR('每位英雄都有「回城」（Z 鍵）：引導 3 秒傳回萬界之心，冷卻 90 秒，被打斷不進冷卻；回城卷軸照樣保留'),
    TR('隊友指令（T 鍵，手機在隊友頭像底下）：集結到我身邊、回防萬界之心、集火目標（含野怪）、恢復自由行動'),
    TR('電腦隊友會看局勢挑塔：接下來的怪、附近已經有的塔、自己是近戰還是遠程，出兵塔、回春塔也會蓋；後期還會升到 7 級並選專精'),
    TR('野怪都有自己的招式：野狼「飛撲」、古樹精「盤根纏繞」、晶岩魔像「晶岩震擊」，出招前地上都會先亮預警圈；炎龍吐息的預警拉長到 1.5 秒'),
    TR('謝幕結算的每個獎項旁邊多了「？」，點開就能看 MVP、各單項和救援是怎麼算的'),
    TR('自動存檔更勤：一波打完、場上沒有怪就立刻存；休息時間直接關掉遊戲也會存，下次從主選單「繼續上次進度」接著打'),
    TR('新野怪營地「雪原巨怪」：在中路與左路之間，巨怪會砸冰雹、身邊兩隻小雪妖會丟冰錐，打倒必掉新素材「霜魄」'),
    TR('三套新裝備流派：暴擊（鷹眼匕首→斷魂刃→霜魄斬鐵）、召喚（引魂鈴→萬靈法幡→霜魄號角）、治療輔助（慈光玉墜→春風法杖→霜魄聖杯，附春風光環），電腦隊友也會依英雄挑著配'),
    TR('突發狀況：一波打完、休息時間偶爾會出事——野怪爆走、補給空投、虛蝕裂縫擴大、流星雨、商人到訪。難度越高越常發生，處理完之前下一波不會來'),
    TR('人生如戲：聚光燈改成整場隨機——會先預告 2 秒，照到的英雄受傷變痛、附近敵人都衝著他來（挑釁也轉不走），但金幣與經驗加倍；照到電腦隊友時他會先退到塔邊。檢場人換新招「暗轉」'),
    TR('人生如戲選劇本卡前多了過場：先浮出「落幕」、燈光暗下、紅布幕拉上，卡片才出現；選完布幕拉開、燈亮才開始下一波'),
    TR('世界樹底下多了金綠色的大法陣、回春塔底下多了花葉小法陣，一眼看出補血回魔的範圍；範圍內有人在回血時法陣會亮起來'),
    TR('鑑賞室的音樂播放器重做：播放列固定在上方，多了上一首、下一首與播放模式（全部重複、單曲重複、隨機播放）；點曲子或換角色時畫面停在原位，不會跳回最上面'),
    TR('部分舊角色的招式改成「主屬性＋副屬性」一起加成（艾德溫、凌雲、薇拉、夜鴉、無塵、瑟蓮、墨翎共 10 招），主屬性不再用不上'),
    TR('聖誕造型：22 位英雄每人一套，主選單新增「造型商店」。每局結束依成績拿「造型點數」（難度越高越多，人生如戲大約三場換一套），兌換後穿上；造型不只換人物外觀（聖誕帽、圍巾、冬青花圈、鹿角……），招式特效也換成聖誕配色，出招時還會蹦出小禮物，大招落點下一陣雪'),
    TR('造型商店可以預覽：用技能展示實際放招，展示面板上有「🎄 聖誕造型」開關可以和原版比較'),
    TR('主選單新增「遊戲說明」：六章手把手的教學關卡（移動與攻擊、技能、商店與合成、蓋塔、野怪與首領、各模式介紹），照著畫面上方的提示做就會進下一步，可以只玩一章或依序學完'),
    TR('遊戲中第一次遇到新東西（首領、驚嚇、凍傷、突發狀況、聚光燈、劇本卡、倒影首領……）會在右側跳一次小提示，不會暫停遊戲'),
    TR('手機更順：畫面外的英雄不再計算飄動的披風和頭髮、手機的影子改用較小的貼圖、真的跑不動時自動關閉泛光；設定新增「📊 顯示每秒格數」，卡的時候可以截圖回報；也修正手機上音樂偶爾一直重播開頭幾秒'),
  ] },
  { id: 'tongtai', name: TR('同台異夢'), date: '2026/12/05', items: [
    TR('新英雄：千面無相・晏秋聲、提線微光・諾艾爾（共 20 位）；新的負面狀態「驚嚇」'),
    TR('謝幕結算：打完一局英雄上台謝幕，頒發最佳輸出、控場、坦克、支援與 MVP；戰鬥中按住 Tab 看即時戰況'),
    TR('鑑賞室：角色故事與語音、首領圖鑑、音樂、微電影（新增《同台異夢》微電影）'),
    TR('拍照模式、技能展示的鏡頭可以平移、每位英雄的個人紀錄'),
    TR('第五模式「人生如戲」（通關冥潭淵鏡後開放）：每 5 波三選一的劇本卡、後段的意外、六位戲班首領；打倒首領掉提魂線絲，可以兌換魔偶之書'),
    TR('成就 64 個：英雄成就全部完成，選角頭像會變成金框'),
    TR('冥潭淵鏡、人生如戲各有一套專屬配樂'),
    TR('小改進：電腦版可開「鏡頭跟隨英雄」；暫停時點技能可看說明；回城卷軸傳送中不能操作、被打斷不消耗；開局多 2 瓶魔力藥水；音樂與語音載入失敗會自動重試'),
  ] },
  { id: 'fanghua', name: TR('芳華引墨'), date: '2026/11/15', items: [
    TR('新英雄：荊棘芳華・蘿賽塔、引墨成陣・蘇硯（共 18 位）'),
    TR('防禦塔全面翻新：基礎塔二級選路線、六級選專精，最高 10 級；分歧表；新的兵營塔、回春塔'),
    TR('商店新分頁「塔防裝備」'),
    TR('前 12 位英雄造型加強；技能、道具改用圖片圖示，覺醒技能有專屬圖示與金框'),
    TR('冥潭淵鏡加入蘿賽塔、蘇硯的倒影'),
  ] },
  { id: 'storm', name: TR('暴雨怒浪'), date: '2026/10/31', items: [
    TR('新英雄：腥紅狂潮・拉格納、三尺秋水・九雨（共 16 位）'),
    TR('第四難度「冥潭淵鏡」（通關地獄後開放）：首領變成英雄的倒影；其他難度的首領波有一成機率變異'),
    TR('冥淵鏡之碎片與 16 本冥淵之書'),
    TR('野怪換新造型、多一個樹精營地、東南角的海灘；施放前的範圍預覽改成招式實際的形狀'),
    TR('電腦隊友會把裝備買滿、會閃首領的招；商店分頁重新整理'),
  ] },
  { id: 'twin', name: TR('雙劍傳說'), date: '2026/10/18', items: [
    TR('新英雄：火之勇者・伊格尼斯、人劍合一・獨缺敗（共 14 位）'),
    TR('片頭動畫《守望》'),
    TR('英雄等級上限提高到 30 級；三本技能書可以合成升級，電腦隊友也會自己買書、升級'),
    TR('陣亡時技能冷卻照常倒數；弩臺、式神、骷髏跟著存檔保留；近戰武器揮到的那一刻才算命中'),
    TR('每位英雄有專屬的法陣圖樣；首領模型優化；補血、回魔特效'),
  ] },
  { id: 'launch', name: TR('正式上線'), date: '2026/10/05', items: [
    TR('12 位英雄，每位四招技能；48 招都能「覺醒」'),
    TR('四種防禦塔；打野收集素材，合成每位英雄的專屬武器'),
    TR('每 5 波一隻首領；普通、困難、地獄三種難度，通關後可以挑戰無限模式'),
    TR('電腦、手機網頁、Android APK 都能玩'),
  ] },
];
const CL = {
  el: null,
  open(only) {
    let m = this.el; if (!m) { m = this.el = document.createElement('div'); m.className = 'modal top'; m.id = 'clM'; m.innerHTML = '<div class="panel" id="clP"></div>'; document.body.appendChild(m);
      m.addEventListener('click', e => { const b = e.target.closest('[data-cl]'); if (b) { if (b.dataset.cl === 'all') this.open(false); else this.close(); } else if (e.target === m) this.close(); }); }
    const list = only ? CHANGELOG.slice(0, 1) : CHANGELOG;
    $('clP').innerHTML = (only ? TR`<h2>📜 這次更新了什麼</h2>` : TR`<div class="clh"><h2>📜 改版紀錄</h2><button class="gbtn" data-cl="x">關閉</button></div>`)
      + `<div class="cll">${list.map((v, i) => `<div class="clv${i === 0 ? ' new' : ''}"><div class="clt"><b>${v.name}</b><span>${v.date}</span>${i === 0 ? TR('<em>最新</em>') : ''}</div><ul>${v.items.map(t => `<li>${t}</li>`).join('')}</ul></div>`).join('')}</div>`
      + (only ? TR`<div class="clb"><button class="gbtn" data-cl="all">查看完整改版紀錄</button><button class="gbtn gold" data-cl="x">知道了</button></div>` : '');
    m.classList.add('on'); try { sfx('ui_click'); } catch (e) {}
  },
  close() { if (this.el) this.el.classList.remove('on'); },
};
addEventListener('keydown', e => { if (e.key === 'Escape' && CL.el && CL.el.classList.contains('on')) { e.preventDefault(); e.stopImmediatePropagation(); CL.close(); } }, true);
(function () {
  const t = $('title'); if (!t) return;
  const b = document.createElement('button'); b.id = 'tLog'; b.textContent = TR('📜 改版紀錄'); t.appendChild(b);
  b.onclick = () => { try { initAudio(); } catch (e) {} CL.open(false); };
  const st = document.createElement('style');
  st.textContent = `#tLog{position:absolute;left:max(14px,env(safe-area-inset-left));top:calc(max(14px,env(safe-area-inset-top)) + 50px);z-index:2;font-family:inherit;font-size:16px;padding:9px 16px;border-radius:8px;cursor:pointer;color:#f3e2b3;background:rgba(20,14,8,.92);border:1px solid #8a6e36}
#tLog:hover{border-color:#ffd76a;color:#fffbe6}
#clP{width:min(640px,92vw);max-height:84vh;display:flex;flex-direction:column}
#clP h2{margin:0 0 8px;color:#ffd76a;font-family:"DFKai-SB","標楷體","KaiTi",serif;letter-spacing:.1em}
#clP .clh{display:flex;align-items:center}#clP .clh h2{flex:1}
#clP .cll{overflow:auto;padding-right:4px}
#clP .clv{border:1px solid #4a3a20;border-radius:8px;padding:10px 14px;margin-bottom:8px;background:rgba(20,13,6,.6)}
#clP .clv.new{border-color:#ffd76a;background:rgba(70,48,14,.45)}
#clP .clt{display:flex;align-items:center;gap:10px}#clP .clt b{font-family:"DFKai-SB","標楷體","KaiTi",serif;font-size:22px;color:#ffe9b0}#clP .clt span{color:#a99a7a;font-size:13px}
#clP .clt em{font-style:normal;font-size:11px;padding:1px 8px;border-radius:8px;background:linear-gradient(#ffe27a,#c8921e);color:#3a2205}
#clP ul{margin:6px 0 0;padding-left:20px;line-height:1.75;font-size:14px;color:#e8dcc0}
#clP .clb{display:flex;gap:10px;justify-content:center;margin-top:8px}`;
  document.head.appendChild(st);
  // 更新後第一次打開：自動跳出最新那一版（第一次玩的人不跳）
  const cur = CHANGELOG[0].id, seen = LS.get('sj_clseen', null);
  if (seen !== cur) { const old = LS.get('sj_intro', 0) || LS.get('sj_save', null) || Object.keys(LS.get('sj_rank', {})).length || seen;
    LS.set('sj_clseen', cur); if (old) setTimeout(() => CL.open(true), 700); }
})();
