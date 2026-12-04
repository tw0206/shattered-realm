'use strict';
// ================= 改版紀錄：開始畫面左上角「📜 改版紀錄」；更新後第一次打開遊戲自動跳出最新那一版 =================
// CHANGELOG 最新的放最前面。每一版的檔案只放到它自己為止（舊版本的發布檔裡，後面的版本要刪掉）
// 看過哪一版記在 sj_clseen；第一次玩的人（沒有任何紀錄）不跳，直接記成已看過
const CHANGELOG = [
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
