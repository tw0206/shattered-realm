'use strict';
// ================= 手機版：觸控操作與介面（操作方式參考傳說對決）=================
// 左下虛擬搖桿移動、右下普攻鍵與技能鍵（按住拖曳可瞄準、拖到「取消」放開就不施放）、鏡頭跟著英雄走。
// 觸控裝置與 APK（Capacitor）會自動啟用；網址加 ?mobile=1 可在電腦上強制開啟、?mobile=0 強制關閉。
const MOB = { on: /[?&]mobile=1/.test(location.search) || !!window.Capacitor || (!/[?&]mobile=0/.test(location.search) && typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches),
  joy: null, moved: false, aim: null, look: { x: 0, z: 0 }, heroY: 0.62, off: null, info: false, lastEnd: 0, tipHold: false };
(function () {
  if (!MOB.on) return;
  document.body.classList.add('mobile');
  if (!document.querySelector('meta[name=viewport]')) { const m = document.createElement('meta'); m.name = 'viewport'; m.content = 'width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover'; document.head.appendChild(m); }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.setSize(innerWidth, innerHeight);

  // ---------- 樣式 ----------
  const U = n => `calc(var(--u)*${n})`, st = document.createElement('style');
  st.textContent = `
  body.mobile{--u:min(1vmin,5.4px);--mz:1;--sz:1;touch-action:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}
  body.mobile #game canvas{touch-action:none}
  /* 選單縮放一律用 transform（不要用 zoom）：手機瀏覽器和 APK 的 WebView 有「最小字級」，用 zoom 縮小時字會被撐大、把版面擠到重疊 */
  body.mobile{text-size-adjust:none;-webkit-text-size-adjust:none}
  body.mobile #title,body.mobile #menu[data-pg="a"]{inset:auto;left:0;top:0;width:calc(100vw / var(--mz));height:calc(100vh / var(--mz));transform:scale(var(--mz));transform-origin:0 0}
  body.mobile #demoP{transform:scale(var(--mz));transform-origin:0 0}
  body.mobile .modal .panel{transform:scale(var(--sz));flex:none}
  body.mobile #tut{top:40px;max-width:none;transform:translateX(-50%) scale(var(--sz));transform-origin:50% 0}
  body.mobile .modal .panel{max-height:calc(94vh / var(--sz));max-width:calc(96vw / var(--sz));overflow:auto;-webkit-overflow-scrolling:touch}
  body.mobile #top{height:34px;gap:8px;padding:0 max(8px,env(safe-area-inset-right)) 0 max(8px,env(safe-area-inset-left));font-size:12px;overflow:hidden}
  body.mobile #top b{font-size:14px}body.mobile #top button{padding:4px 8px;font-size:12px}
  body.mobile #nextInfo,body.mobile #btnDmg,body.mobile #btnHelp,body.mobile #top .sp{display:none!important}
  body.mobile #coreBox{font-size:0;gap:4px;margin-left:auto}body.mobile #coreBox span{font-size:12px}body.mobile #coreBox .cbar{width:${U(20)}}body.mobile #coreBox::before{content:"🌳";font-size:14px}
  /* ---- 選角畫面（手機專用版面，不縮放）：左邊一整面英雄卡片、右邊選中英雄的資料、底部隊伍與按鈕 ---- */
  body.mobile #menu[data-pg="b"]{transform:none;width:100vw;height:100vh;padding:0;overflow:hidden}
  body.mobile #pgB{display:grid;grid-template-columns:minmax(0,1fr) min(38vw,340px);grid-template-rows:34px 112px minmax(0,1fr) 64px;gap:6px 8px;width:100vw;max-width:none;height:100vh;min-height:0;padding:6px max(10px,env(safe-area-inset-right)) 6px max(10px,env(safe-area-inset-left))}
  body.mobile .bmain{display:contents}
  body.mobile .bhead{grid-column:1/3;grid-row:1;height:auto;gap:10px;border:none}
  body.mobile .bhead .bt{font-size:20px;letter-spacing:5px}
  body.mobile #diffTag{font-size:13px;padding:2px 10px;letter-spacing:1px}
  body.mobile #squadNote{visibility:hidden;height:0}
  body.mobile #rndAll{font-size:12px;padding:5px 10px}
  body.mobile #pickL{grid-column:1;grid-row:2/4;padding:0;background:none;border:none;box-shadow:none;position:relative;min-width:0}
  body.mobile #rfil{display:flex;flex-wrap:nowrap;gap:5px;align-items:center;overflow-x:auto;margin:0 0 6px;padding-bottom:2px;scrollbar-width:none}
  body.mobile #rfil::-webkit-scrollbar{display:none}
  body.mobile #rfil .fg,body.mobile #rfil .fc{display:contents}
  body.mobile #rfil .fg>span{flex:none;width:auto;font-size:12px;letter-spacing:0;padding:0 0 0 6px;color:#9a927c}
  body.mobile #rfil .fg:nth-child(4){display:none}
  body.mobile #rfil .fchip{flex:none;font-size:12px;padding:4px 11px;border-radius:13px}
  body.mobile #fcount{flex:none;font-size:11px;padding-left:8px}
  body.mobile #roster{grid-template-columns:repeat(5,minmax(0,1fr));gap:6px;grid-auto-rows:calc((100vh - 152px) / 2.32);padding:0 6px 0 0}
  body.mobile .rt{aspect-ratio:auto;height:auto;min-height:0;border-radius:6px}
  body.mobile .rt::before{display:none}
  body.mobile .rt .rf{bottom:24px;background-position:center 18%}
  body.mobile .rt b{font-size:16px;letter-spacing:2px;padding:14px 0 17px}
  body.mobile .rt::after{content:attr(title);position:absolute;left:2px;right:2px;bottom:3px;text-align:center;font-size:9.5px;color:#cfc5a8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  body.mobile .rt:hover{transform:none}
  body.mobile #roster::-webkit-scrollbar,body.mobile #hinfo .ib::-webkit-scrollbar{width:5px}
  body.mobile #roster::-webkit-scrollbar-thumb,body.mobile #hinfo .ib::-webkit-scrollbar-thumb{background:#c9a050;border-radius:3px}
  body.mobile #roster::-webkit-scrollbar-track,body.mobile #hinfo .ib::-webkit-scrollbar-track{background:rgba(255,255,255,.1)}
  body.mobile #team::-webkit-scrollbar{height:3px}body.mobile #team::-webkit-scrollbar-thumb{background:#c9a050}
  body.mobile #stage{grid-column:2;grid-row:2;display:block;min-height:0;background:linear-gradient(180deg,rgba(24,20,38,.94),rgba(10,9,18,.96));border:1px solid rgba(201,160,80,.32)}
  body.mobile #stage .sbg::after{background:linear-gradient(90deg,rgba(8,7,14,.86),rgba(8,7,14,.25) 46%,rgba(8,7,14,0) 62%)}
  body.mobile #stage .glow{left:auto;right:-30px;top:50%;width:190px;transform:translateY(-50%)}
  body.mobile #stage .ring,body.mobile #stage .seal,body.mobile #stage .sinfo p{display:none}
  body.mobile #stage .simg{left:auto;right:-6px;top:-20px;height:158px;transform:none;animation:none}
  body.mobile #stage .vname{writing-mode:horizontal-tb;left:10px;top:7px;flex-direction:column-reverse;gap:0}
  body.mobile #stage .vname b{font-size:30px;letter-spacing:.14em;line-height:1.15}body.mobile #stage .vname small{font-size:13px;padding:0;letter-spacing:.2em}
  body.mobile #stage .sinfo{position:absolute;left:10px;bottom:8px;width:auto;text-align:left;padding:0}
  body.mobile #stage .chips{justify-content:flex-start;margin:0;gap:5px}body.mobile #stage .chips span{font-size:11.5px;padding:1px 8px;letter-spacing:0}
  body.mobile #stage .sbtn{position:fixed;right:calc(max(10px,env(safe-area-inset-right)) + 124px);bottom:16px;gap:6px;z-index:3}
  body.mobile #stage .sbtn button{height:40px;font-size:15px;letter-spacing:.08em;text-indent:.08em}
  body.mobile #stage #hdPick{width:132px}body.mobile #stage #hdDemo{width:84px}
  body.mobile #hinfo{grid-column:2;grid-row:3;max-height:none;position:relative;min-height:0}
  body.mobile #hinfo .tabs div{font-size:14px;padding:6px 0 5px;letter-spacing:2px}
  body.mobile #hinfo .ib{padding:7px 10px 22px}
  body.mobile #hinfo .hawt{font-size:11px;margin-bottom:5px;display:block}
  body.mobile #hinfo .s1{gap:8px;padding:6px 0}body.mobile #hinfo .s1 .ic{width:34px;height:34px;font-size:19px}
  body.mobile #hinfo .s1 b{font-size:15px;letter-spacing:2px}body.mobile #hinfo .s1 p{font-size:11.5px;line-height:1.5;margin-top:2px}
  body.mobile #hinfo .bars{font-size:12px;gap:7px 10px;margin-bottom:10px}body.mobile #hinfo .attrs b{font-size:19px}body.mobile #hinfo .attrs div{padding:5px 0}
  body.mobile #hinfo .sig h4{font-size:17px}body.mobile #hinfo .sig p{font-size:12px;line-height:1.6}
  body.mobile .bbar{grid-column:1/3;grid-row:4;height:auto;gap:8px;padding:4px 0 0;flex-wrap:nowrap;justify-content:flex-start;position:relative}
  body.mobile #menu .bbar .mback{width:62px;height:40px;font-size:15px;letter-spacing:.1em;text-indent:.1em;flex:none}
  body.mobile #team{flex:1;min-width:0;justify-content:flex-start;gap:3px;overflow-x:auto;flex-wrap:nowrap;margin-right:230px}
  body.mobile .ts{width:64px;flex:none;padding:2px 0}body.mobile .ts.off{display:none}
  body.mobile .ts .tp{font-size:10px;letter-spacing:0}body.mobile .ts .tc{width:32px;height:32px;margin:2px auto;font-size:17px;border-width:1px}
  body.mobile .ts b{font-size:12px;letter-spacing:1px}
  body.mobile .ts .tsr{display:none}body.mobile .ts.act .tsr{display:block;right:1px;top:13px;font-size:9px;padding:0 3px}
  body.mobile #menu #startBtn{position:absolute;right:0;bottom:10px;width:116px;height:40px;font-size:16px;padding:0;margin:0;letter-spacing:.12em;text-indent:.12em;border-radius:3px}
  .mmore{position:absolute;left:0;right:0;bottom:0;height:34px;display:none;align-items:flex-end;justify-content:center;padding-bottom:3px;pointer-events:none;font-size:11.5px;color:#ffe9a8;background:linear-gradient(rgba(9,8,16,0),rgba(9,8,16,.94) 70%);letter-spacing:1px;z-index:2}
  .mmore.on{display:flex}.mmore span{animation:mmoreB 1.1s ease-in-out infinite;text-shadow:0 0 6px #000}
  @keyframes mmoreB{0%,100%{transform:translateY(0)}50%{transform:translateY(3px)}}
  .mmoreX{position:absolute;right:232px;top:6px;bottom:0;width:26px;display:none;align-items:center;justify-content:flex-end;pointer-events:none;color:#ffe9a8;font-size:18px;background:linear-gradient(90deg,rgba(9,8,16,0),rgba(9,8,16,.95))}
  .mmoreX.on{display:flex}
  body.mobile #shopP{width:min(860px,calc(96vw / var(--sz)));height:calc(94vh / var(--sz))}
  body.mobile #bottom{height:0;padding:0;border:none;background:none;z-index:6}   /* 要比搖桿感應區（z-index 5）高，不然物品欄左邊兩格會被搖桿區蓋住、點不到 */
  body.mobile #cmd{display:none}
  body.mobile #mini{position:fixed;left:max(6px,env(safe-area-inset-left));top:40px;width:${U(27)};height:${U(27)};opacity:.94;z-index:5}
  body.mobile #allies{left:calc(max(6px,env(safe-area-inset-left)) + ${U(29)});top:40px;flex-direction:row;gap:4px}
  body.mobile #allies .ally{min-width:0;padding:1px;background:none;border:none;gap:0}body.mobile #allies .ally.me{display:none}
  body.mobile #allies .bars{display:none}body.mobile #allies .port{width:${U(9)};height:${U(9)};font-size:${U(4)}}
  body.mobile #msgs{top:40px;transform:translateX(-50%) scale(.8);transform-origin:50% 0}
  body.mobile #info{position:fixed;left:50%;top:38px;transform:translateX(-50%);width:min(560px,62vw);min-width:0;display:none;z-index:7;background:rgba(12,10,6,.94);padding:6px 10px;gap:10px}
  body.mobile.minfo #info{display:flex}
  body.mobile #info .port{width:54px;height:54px;font-size:28px}body.mobile #info .col{font-size:11.5px;line-height:1.4}body.mobile #info h3{font-size:14px}
  body.mobile #inv{position:fixed;left:50%;bottom:${U(13.5)};transform:translateX(-50%);display:flex;gap:${U(1)};z-index:6}
  body.mobile #inv .ttl,body.mobile #inv .mats{display:none}
  body.mobile #inv .slot{width:${U(10.5)};height:${U(10.5)};font-size:${U(6)};background:rgba(13,11,8,.72);border-width:1px}body.mobile #inv .slot .k{display:none}
  body.mobile #tip{max-width:min(420px,62vw);font-size:12px;line-height:1.45}
  body.mobile #demoP{left:6px;top:6px;bottom:auto;height:calc((100vh - 12px) / var(--mz))}
  body.mobile #coreBanner{top:34px;padding:2px 16px 3px;font-size:13px;letter-spacing:1px;border-width:1px;border-top:none;border-radius:0 0 8px 8px;box-shadow:0 0 10px rgba(255,40,40,.6);pointer-events:none;cursor:default}
  body.mobile.mcoreoff #coreBanner{display:none}
  body.mobile #bossLine{bottom:auto;top:24%;font-size:16px;padding:5px 20px;letter-spacing:2px}
  body.mobile #shopP .mshead{position:sticky;top:-16px;z-index:3;margin:-16px -20px 8px;padding:10px 20px 8px;background:linear-gradient(#2e261b,#241d14);border-bottom:1px solid #6a5630;box-shadow:0 6px 10px rgba(0,0,0,.45)}
  body.mobile #shopP .mshead .tabs{margin-top:6px}
  #mb{display:none}
  #mb>*{position:fixed;z-index:6;touch-action:none}
  #mJoyZone{left:0;bottom:0;width:44vw;height:60vh;z-index:5}
  #mJoy{left:${U(8)};bottom:${U(8)};width:${U(34)};height:${U(34)};border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,.05) 55%,rgba(255,255,255,.16) 100%);border:2px solid rgba(255,255,255,.28);pointer-events:none}
  #mJoy.on{border-color:rgba(255,220,130,.75)}
  #mKnob{position:absolute;left:50%;top:50%;width:44%;height:44%;margin:-22% 0 0 -22%;border-radius:50%;background:radial-gradient(circle at 40% 35%,rgba(255,255,255,.75),rgba(200,200,210,.35));border:1px solid rgba(255,255,255,.6)}
  .mbtn{border-radius:50%;background:radial-gradient(circle at 35% 30%,rgba(60,50,80,.9),rgba(14,12,22,.9));border:2px solid rgba(227,185,97,.75);display:flex;align-items:center;justify-content:center;overflow:hidden;color:#fff;box-shadow:0 2px 8px rgba(0,0,0,.5)}
  .mbtn .ic{font-size:${U(8)};line-height:1}
  .mbtn>*,body.mobile #inv .slot>*{pointer-events:none}
  .mbtn .cd{position:absolute;left:0;right:0;bottom:0;background:rgba(0,0,0,.72);pointer-events:none}
  .mbtn .cdt{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:${U(5.5)};font-weight:bold;text-shadow:0 0 4px #000;pointer-events:none}
  .mbtn .lv{position:absolute;left:0;right:0;bottom:${U(0.8)};text-align:center;font-size:${U(2.6)};color:#8ff;text-shadow:0 0 3px #000,0 0 3px #000;pointer-events:none}
  .mbtn.off{filter:grayscale(1) brightness(.6)}
  .mbtn.act{border-color:#6f6;box-shadow:0 0 14px #6f6}
  .mbtn.aw{border-color:#ffd23e;box-shadow:0 0 12px rgba(255,210,62,.8)}
  .msk{width:${U(15)};height:${U(15)}}
  .msk.ult{border-color:rgba(255,150,110,.85)}
  #mAtk{right:${U(5.5)};bottom:${U(6.5)};width:${U(21)};height:${U(21)};border-color:rgba(255,120,90,.85);background:radial-gradient(circle at 35% 30%,rgba(120,50,40,.92),rgba(40,14,12,.92))}
  #mAtk .ic{font-size:${U(11)};display:flex;align-items:center;justify-content:center;width:100%;height:100%}#mAtk .ic g-i.gi{position:static;width:72%;height:72%;border-radius:50%;box-shadow:0 0 6px rgba(0,0,0,.6)}#mAtk:active{filter:brightness(1.4)}
  .msm{width:${U(12)};height:${U(12)}}.msm .ic{font-size:${U(6)}}
  .mplus{width:${U(7)};height:${U(7)};border-radius:50%;background:linear-gradient(#fff3a0,#e0a020);color:#2a1a00;font-size:${U(4.6)};font-weight:bold;display:none;align-items:center;justify-content:center;z-index:7!important;box-shadow:0 0 8px #ffd23e;animation:pulse 1s infinite}
  .mplus.on{display:flex}
  #mCancel{right:${U(20)};bottom:${U(62)};width:${U(15)};height:${U(15)};border-radius:50%;display:none;align-items:center;justify-content:center;background:rgba(60,10,10,.75);border:2px solid #ff6a5a;color:#ffb0a0;font-size:${U(3.4)}}
  #mCancel.on{display:flex}#mCancel.hot{background:rgba(200,30,20,.9);color:#fff;transform:scale(1.15)}
  #mStat{left:50%;bottom:${U(1.5)};transform:translateX(-50%);width:${U(58)};height:${U(10.5)};display:flex;gap:${U(1.2)};align-items:center;padding:${U(0.8)};background:rgba(12,10,6,.72);border:1px solid rgba(201,160,80,.5);border-radius:${U(1.5)}}
  #mStat .port{width:${U(8.6)};height:${U(8.6)};flex:none;border-radius:50%;border-width:1px;display:flex;align-items:center;justify-content:center;font-size:${U(4)}}
  #mStat .bx{flex:1;min-width:0;display:flex;flex-direction:column;gap:${U(0.6)}}
  #mStat .b{position:relative;height:${U(3.3)};background:#120a0a;border:1px solid #000;border-radius:2px;overflow:hidden}
  #mStat .b i{position:absolute;left:0;top:0;bottom:0}#mStat .b span{position:absolute;inset:0;text-align:center;font-size:${U(2.5)};line-height:${U(3.1)};text-shadow:0 0 2px #000,0 0 2px #000}
  #mStat .b.x{height:${U(1)}}
  #mStat .lvl{flex:none;width:${U(8)};text-align:center;font-size:${U(2.6)};color:#ffe9a8;line-height:1.15}#mStat .lvl b{display:block;font-size:${U(4.4)};color:#ffd76a}
  #mBar{left:50%;bottom:${U(26)};transform:translateX(-50%);display:none;gap:${U(1.2)};padding:${U(1)};background:rgba(12,10,6,.9);border:1px solid rgba(201,160,80,.6);border-radius:${U(1.5)};z-index:7!important}
  #mBar.on{display:flex}
  #mBar button{min-width:${U(15)};height:${U(13)};padding:0 ${U(1.5)};font-family:inherit;font-size:${U(2.9)};line-height:1.25;color:#f3e2b3;background:linear-gradient(#4a3a22,#261c0c);border:1px solid #a88a45;border-radius:${U(1)}}
  #mBar button i{display:block;font-style:normal;font-size:${U(5)}}
  #mBar button.act{border-color:#6f6;box-shadow:0 0 8px #6f6 inset}#mBar button.off{filter:grayscale(1) brightness(.6)}#mBar button.x{min-width:${U(10)};color:#ffb0a0;border-color:#a55}
  #mBar .hint{position:absolute;left:0;right:0;bottom:100%;margin-bottom:${U(0.8)};text-align:center;font-size:${U(2.8)};color:#9fd;text-shadow:0 0 3px #000,0 0 3px #000;white-space:nowrap;pointer-events:none}
  #mBar button.tw{min-width:${U(13)}}
  #mRot{display:none;position:fixed;inset:0;z-index:99;background:#0b0912;color:#ffe9a8;align-items:center;justify-content:center;text-align:center;font-size:20px;line-height:2}
  @media (orientation:portrait){body.mobile #mRot{display:flex}}
  .msell{grid-column:1/-1;margin-top:10px;padding-top:8px;border-top:1px solid #5a4a28;font-size:13px;color:#e9dcb0}
  .msell button{margin:4px 6px 0 0;padding:6px 10px;font-family:inherit;font-size:13px;color:#f3e2b3;background:linear-gradient(#5a4526,#33260f);border:1px solid #a88a45;border-radius:4px}`;
  document.head.appendChild(st);

  // ---------- 元件 ----------
  // 技能鍵繞著普攻鍵排成一圈（座標是「按鈕中心」離右下角的距離）
  const POS = [[42.7, 13.2], [39.4, 30.5], [27.4, 41.5], [11.3, 43.6]], mb = document.createElement('div'); mb.id = 'mb';
  let html = TR('<div id="mJoyZone"></div><div id="mJoy"><div id="mKnob"></div></div><div id="mAtk" class="mbtn"><span class="ic">⚔️</span></div><div id="mCancel">取消</div>');
  POS.forEach((p, i) => { html += `<div class="mbtn msk${i === 3 ? ' ult' : ''}" data-i="${i}" style="right:${U(p[0] - 7.5)};bottom:${U(p[1] - 7.5)}"></div><div class="mplus" data-i="${i}" style="right:${U(p[0] + 2.5)};bottom:${U(p[1] + 2.5)}">+</div>`; });
  html += `<div class="mbtn msk msm" data-i="4" style="right:${U(53)};bottom:${U(6)}"></div><div class="mbtn msm" id="mBuild" style="right:${U(51)};bottom:${U(22)}"><span class="ic">🏗️</span></div>`;
  html += '<div id="mStat"></div><div id="mBar"></div>';
  mb.innerHTML = html; document.body.appendChild(mb);
  const rot = document.createElement('div'); rot.id = 'mRot'; rot.innerHTML = TR('📱↻<br>請把手機橫放遊玩'); document.body.appendChild(rot);
  const cv = renderer.domElement, tipEl = $('tip'), skEls = Array.from(mb.querySelectorAll('.msk')), plusEls = Array.from(mb.querySelectorAll('.mplus'));
  const on = (el, ev, fn) => el.addEventListener(ev, fn, { passive: false });
  const showTip = s => { tipEl.innerHTML = s; tipEl._src = null; tipEl.style.display = 'block'; tipEl.style.left = Math.max(6, (innerWidth - tipEl.offsetWidth) / 2) + 'px'; tipEl.style.top = '40px'; MOB.tipHold = true; };
  const hideTip = () => { tipEl.style.display = 'none'; MOB.tipHold = false; };
  const scale = () => { document.body.style.setProperty('--mz', Math.min(1, innerHeight / 800, innerWidth / 1420).toFixed(3)); document.body.style.setProperty('--sz', Math.min(1, innerWidth * 0.9 / 880, innerHeight / 520).toFixed(3)); };   // --mz：整頁選單的縮放；--sz：彈出視窗（商店、設定）的縮放，字要大一點
  scale(); addEventListener('resize', scale);
  addEventListener('touchend', () => { MOB.lastEnd = performance.now(); }, true);
  // 第一次碰觸：進全螢幕並鎖定橫向（瀏覽器不支援就算了）
  // 瀏覽器只准「全螢幕中」的網頁鎖方向，所以要先進全螢幕、成功後再鎖橫向；安裝版（APK）本來就鎖橫向，不用做
  const goLandscape = () => { if (window.Capacitor) return; const lock = () => { try { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); } catch (e) {} };
    try { const el = document.documentElement, fs = el.requestFullscreen || el.webkitRequestFullscreen; if (document.fullscreenElement || document.webkitFullscreenElement || !fs) return lock(); const r = fs.call(el, { navigationUI: 'hide' }); if (r && r.then) r.then(lock, lock); else setTimeout(lock, 300); } catch (e) { lock(); } };
  addEventListener('touchend', function once() { removeEventListener('touchend', once, true); try { initAudio(); } catch (e) {} goLandscape(); }, true);
  rot.addEventListener('touchend', goLandscape); rot.addEventListener('click', goLandscape);   // 還是直的：點一下「請橫放」的提示再試一次

  // ---------- 鏡頭：跟著英雄；在畫面上拖曳可以暫時看別處，放開就回來 ----------
  const _resetView = resetView; resetView = function () { _resetView(); if (G.state !== 'demo') CAM.zoom = 0.6; };
  const _updateCamera = updateCamera;
  updateCamera = function (dt) {
    const h = G.player;
    if (G.state === 'play' && h) {
      // 怪從畫面上方打下來，所以英雄不放正中間，放在畫面高度 HERO_Y 的地方，上面留多一點視野。
      // 做法：算出「畫面上那個點」對應到地面時離鏡頭對準點多遠（只跟縮放和視角有關，所以縮放或轉視角時才重算），鏡頭就對準「英雄位置減掉這段距離」
      const key = CAM.zoom.toFixed(3) + '|' + CAM.yaw.toFixed(3) + '|' + CAM.pitch.toFixed(3) + '|' + innerWidth + 'x' + innerHeight;
      if (MOB.offKey !== key && !G.shake) { camera.updateMatrixWorld(); const g = groundAt(innerWidth / 2, innerHeight * MOB.heroY); if (g) { MOB.off = { x: g.x - CAM.x, z: g.z - CAM.z }; if (MOB.offStable === key) MOB.offKey = key; MOB.offStable = key; } }
      const o = MOB.off || { x: 0, z: -3 }, tx = (h.alive ? h.x : CORE_POS.x) - o.x + MOB.look.x, tz = (h.alive ? h.z : CORE_POS.z) - o.z + MOB.look.z, k = Math.min(1, dt * 9); CAM.x += (tx - CAM.x) * k; CAM.z += (tz - CAM.z) * k; }
    _updateCamera(dt);
  };
  // 螢幕方向 → 世界方向（跟鏡頭的水平旋轉一致）：sx 向右為正、sy 向下為正
  const toWorld = (sx, sy) => { const s = Math.sin(CAM.yaw), c = Math.cos(CAM.yaw); return { x: sx * c + sy * s, z: sy * c - sx * s }; };

  // ---------- 搖桿 ----------
  const jz = $('mJoyZone'), jb = $('mJoy'), jk = $('mKnob'); let jid = null, jc = null;
  const joyMove = t => { const r = jb.offsetWidth / 2, max = r * 0.72; let dx = t.clientX - jc.x, dy = t.clientY - jc.y; const l = Math.hypot(dx, dy) || 1; if (l > max) { dx *= max / l; dy *= max / l; }
    jk.style.transform = `translate(${dx}px,${dy}px)`; MOB.joy = l > r * 0.16 ? { x: dx / Math.min(l, max), y: dy / Math.min(l, max) } : null; };
  const joyEnd = () => { jid = null; MOB.joy = null; jb.classList.remove('on'); jb.style.left = jb.style.top = jb.style.bottom = ''; jk.style.transform = ''; };
  // 搖桿區蓋住畫面左下一大塊，所以「點一下」不能被它吃掉：手指按在搖桿本體上才立刻啟動；按在其他地方要先拖動一小段才算搖桿，
  // 沒拖動就放開＝點選（選塔、升級、放塔、選單位），照一般點畫面處理
  let js = null;
  const joyOn = t => { const r = jb.offsetWidth / 2; js.active = true;
    jc = { x: clamp(js.x, r + 4, jz.offsetWidth - r * 0.3), y: clamp(js.y, innerHeight - jz.offsetHeight + r * 0.3, innerHeight - r - 4) };
    jb.style.left = jc.x - r + 'px'; jb.style.top = jc.y - r + 'px'; jb.style.bottom = 'auto'; jb.classList.add('on'); joyMove(t); };
  on(jz, 'touchstart', e => { e.preventDefault(); hideTip(); if (jid !== null) return; const t = e.changedTouches[0], b = jb.getBoundingClientRect(); jid = t.identifier;
    js = { x: t.clientX, y: t.clientY, t0: performance.now(), active: false };
    if (Math.hypot(t.clientX - (b.left + b.width / 2), t.clientY - (b.top + b.height / 2)) < b.width * 0.55) joyOn(t); });
  on(jz, 'touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === jid) { if (js.active) joyMove(t); else if (Math.hypot(t.clientX - js.x, t.clientY - js.y) > 10) joyOn(t); } });
  for (const ev of ['touchend', 'touchcancel']) on(jz, ev, e => { for (const t of e.changedTouches) if (t.identifier === jid) { const tapped = ev === 'touchend' && !js.active && performance.now() - js.t0 < 450; joyEnd(); if (tapped) tap(js.x, js.y); } });
  const _update = update;
  update = function (dt) {
    const h = G.player;
    if (G.state === 'play' && h && h.alive) {
      if (MOB.joy) { const w = toWorld(MOB.joy.x, MOB.joy.y); h.order = { type: 'move', x: clamp(h.x + w.x * 4, -MAP + 2, MAP - 2), z: clamp(h.z + w.z * 4, -MAP + 2, MAP - 2) }; h.channel = null; MOB.moved = true; }
      else if (MOB.moved) { MOB.moved = false; if (h.order && h.order.type === 'move') stopHero(); }
    }
    _update(dt);
  };

  // ---------- 普攻鍵：攻擊最近的敵人 ----------
  on($('mAtk'), 'touchstart', e => { e.preventDefault(); hideTip(); const h = G.player; if (G.state !== 'play' || !h || !h.alive) return; try { initAudio(); } catch (er) {}
    const en = nearestEnemy(h.x, h.z, 20); G.sel = h; MOB.info = false; cancelModes();
    if (en) { h.order = { type: 'attack', target: en }; h.channel = null; fxRing(en.x, en.z, en.radius + 1, 0xff5040, 0.4, 0.15, 1); } else msg(TR('附近沒有敵人'), 'sm'); });

  // ---------- 技能鍵：點一下自動瞄準最近的敵人；按住拖曳可以自己瞄準，拖到「取消」放開就不施放 ----------
  const cancelEl = $('mCancel'), V = new THREE.Vector3();
  function aimPoint() {
    const a = MOB.aim, h = G.player, sk = SK[slotSkill(h, a.slot)], rg = sk.range || 8;
    if (a.drag) { const R = a.size * 1.15; let fx = a.dx / R, fy = a.dy / R; const l = Math.hypot(fx, fy); if (l > 1) { fx /= l; fy /= l; } const w = toWorld(fx, fy); return { x: h.x + w.x * rg, z: h.z + w.z * rg }; }
    const en = nearestEnemy(h.x, h.z, rg + 4); if (en) return { x: en.x, z: en.z };
    const d = Math.min(rg, 5); return { x: h.x + Math.sin(h.face) * d, z: h.z + Math.cos(h.face) * d };
  }
  const endAim = () => { if (MOB.aim) clearTimeout(MOB.aim.timer); MOB.aim = null; G.targeting = null; cancelEl.classList.remove('on', 'hot'); hideTip(); };
  const overCancel = t => { const r = cancelEl.getBoundingClientRect(); return t.clientX > r.left - 10 && t.clientX < r.right + 10 && t.clientY > r.top - 10 && t.clientY < r.bottom + 10; };
  // 保險：按住技能鍵的那根手指如果已經不在螢幕上（放開的訊號沒收到），就把瞄準狀態清掉，否則之後所有技能鍵都會沒反應
  addEventListener('touchstart', e => { const a = MOB.aim; if (a && !Array.from(e.touches).some(t => t.identifier === a.id)) endAim(); }, true);
  for (const el of skEls) { const slot = +el.dataset.i;
    on(el, 'touchstart', e => { e.preventDefault(); hideTip(); const h = G.player, t = e.changedTouches[0]; if (G.state !== 'play' || !h || MOB.aim) return; try { initAudio(); } catch (er) {}
      const sid = slotSkill(h, slot); if (!sid) return err(TR('尚未擁有技能書技能'));
      if (G.paused) { showTip(skillTip(h, slot)); MOB.tipHold = false; return; }   // 暫停時點技能鍵：只顯示說明，不施放（放開幾秒後自己收起來）
      if (!h.alive) return;
      const r = el.getBoundingClientRect(), sk = SK[sid], learned = slotLv(h, slot) > 0, none = sk.target === 'none';
      const a = MOB.aim = { slot, id: t.identifier, cx: r.left + r.width / 2, cy: r.top + r.height / 2, size: r.width, dx: 0, dy: 0, drag: false, none, learned, tip: false, ready: false };
      a.timer = setTimeout(() => { if (MOB.aim === a && !a.drag) { a.tip = true; showTip(skillTip(h, slot)); } }, 480);
      if (!learned) return;
      a.ready = !(h.cds[slot] > 0) && h.mp >= lvOf(sk.mana, slotLv(h, slot));
      if (a.ready && !none) { cancelModes(); G.targeting = { slot }; cancelEl.classList.add('on'); } });
    on(el, 'touchmove', e => { e.preventDefault(); const a = MOB.aim; if (!a || a.slot !== slot) return; for (const t of e.changedTouches) if (t.identifier === a.id) { a.dx = t.clientX - a.cx; a.dy = t.clientY - a.cy;
      if (!a.drag && Math.hypot(a.dx, a.dy) > a.size * 0.3) { a.drag = true; if (a.tip) { a.tip = false; hideTip(); } } cancelEl.classList.toggle('hot', a.ready && overCancel(t)); } });
    for (const ev of ['touchend', 'touchcancel']) on(el, ev, e => { e.preventDefault(); const a = MOB.aim; if (!a || a.slot !== slot) return; for (const t of e.changedTouches) if (t.identifier === a.id) {
      const h = G.player, cancel = ev === 'touchcancel' || a.tip || (a.ready && overCancel(t)), p = a.ready && !a.none ? (a.p || aimPoint()) : null; endAim(); if (cancel || !h.alive) return;
      if (!a.learned) { if (!learn(h, slot)) err(TR('尚未學習這個技能')); return; }
      const sk = SK[slotSkill(h, slot)]; if (h.cds[slot] > 0) return err(TR('技能冷卻中')); if (h.mp < lvOf(sk.mana, slotLv(h, slot))) return err(TR('魔力不足'));
      err(a.none ? tryCast(h, slot, h.x, h.z) : tryCast(h, slot, p.x, p.z)); mobRender(); } }); }
  // 瞄準時把「準星」放到瞄準點在畫面上的位置，原本的射程圈／範圍圈就會照常顯示
  const _updateIndicators = updateIndicators;
  updateIndicators = function () {
    const a = MOB.aim;
    if (a && a.ready && !a.none && G.targeting && G.player.alive) { const p = a.p = aimPoint(); V.set(p.x, 0, p.z).project(camera); MOUSE.x = (V.x + 1) / 2 * innerWidth; MOUSE.y = (1 - V.y) / 2 * innerHeight; }
    _updateIndicators(); cv.style.cursor = 'default';
  };
  // 「＋」：學技能／升級／覺醒
  for (const el of plusEls) on(el, 'touchstart', e => { e.preventDefault(); const c = MOB.defs && MOB.defs[+el.dataset.i]; if (c && c.plusFn) { c.plusFn(); mobRender(); } });

  // ---------- 建造防禦塔 ----------
  const bar = $('mBar');
  on($('mBuild'), 'touchstart', e => { e.preventDefault(); hideTip(); if (G.state !== 'play') return; if (G.mode === 'build') cancelModes(); else { G.targeting = null; G.mode = 'build'; G.buildType = twLast(); G.sel = G.player; MOUSE.x = innerWidth / 2; MOUSE.y = innerHeight * 0.42; } mobRender(); });
  on(bar, 'touchstart', e => { const b = e.target.closest('button'); if (!b) return; e.preventDefault(); const k = b.dataset.k, t = G.sel;
    twBarKey(k);
    mobRender(); });

  // ---------- 畫面上的觸控：點一下＝選取／放塔，拖曳＝看別處（展示模式是轉視角），兩指＝縮放 ----------
  const ct = new Map(); let pinch = null;
  function tap(x, y) {
    if (G.state !== 'play') return; const h = G.player, g = groundAt(x, y); if (!g) return;
    if (G.mode === 'build') { if (!G.buildType) return; MOUSE.x = x; MOUSE.y = y; const bx = Math.round(g.x / 2) * 2, bz = Math.round(g.z / 2) * 2;
      if (!buildInRange(bx, bz)) return err(TR`離英雄太遠了，只能蓋在青色圓圈內`); placeTower(G.buildType, bx, bz); return; }
    const u = twPick(x, y, 26) || pickUnit(x, y); if (!u && dist2(g.x, g.z, SHOP_POS.x, SHOP_POS.z) < 16) return toggleShop(true);   // 防禦塔優先：點到塔身附近就算選到塔
    G.sel = u || h; MOB.info = false; mobRender();
  }
  on(cv, 'touchstart', e => { e.preventDefault(); hideTip(); try { initAudio(); } catch (er) {}
    for (const t of e.changedTouches) ct.set(t.identifier, { sx: t.clientX, sy: t.clientY, x: t.clientX, y: t.clientY, t0: performance.now(), moved: false });
    if (ct.size === 2) { const [a, b] = [...ct.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: CAM.zoom, ang: Math.atan2(b.y - a.y, b.x - a.x), yaw: CAM.yaw }; a.moved = b.moved = true; } });
  on(cv, 'touchmove', e => { e.preventDefault();
    for (const t of e.changedTouches) { const c = ct.get(t.identifier); if (!c) continue; const px = c.x, py = c.y; c.x = t.clientX; c.y = t.clientY; if (Math.hypot(c.x - c.sx, c.y - c.sy) > 12) c.moved = true;
      if (ct.size !== 1 || !c.moved) continue;
      if (G.state === 'demo' || (typeof PHOTO !== 'undefined' && PHOTO.on)) panBy(px, py, c.x, c.y);   // 技能展示、拍照模式：單指平移（js/photo.js）
      else if (G.state === 'play') { if (G.mode === 'build' && G.buildType) { MOUSE.x = c.x; MOUSE.y = c.y; }
        else { const a = groundAt(px, py), b = groundAt(c.x, c.y); if (a && b) { MOB.look.x = clamp(MOB.look.x + a.x - b.x, -45, 45); MOB.look.z = clamp(MOB.look.z + a.z - b.z, -45, 45); } } } }
    if (ct.size === 2 && pinch) { const [a, b] = [...ct.values()]; CAM.zoom = clamp(pinch.z * pinch.d / (Math.hypot(a.x - b.x, a.y - b.y) || 1), 0.4, 1.7);
      if (G.state === 'demo' || (typeof PHOTO !== 'undefined' && PHOTO.on)) CAM.yaw = pinch.yaw + (Math.atan2(b.y - a.y, b.x - a.x) - pinch.ang); } });   // 技能展示、拍照模式：雙指轉動＝旋轉視角
  for (const ev of ['touchend', 'touchcancel']) on(cv, ev, e => { e.preventDefault();
    for (const t of e.changedTouches) { const c = ct.get(t.identifier); ct.delete(t.identifier); if (c && ev === 'touchend' && !c.moved && performance.now() - c.t0 < 450) tap(c.x, c.y); }
    if (ct.size < 2) pinch = null; if (!ct.size && !(typeof PHOTO !== 'undefined' && PHOTO.on)) MOB.look.x = MOB.look.z = 0; });
  // 小地圖：按住可以看那個位置，放開鏡頭回到英雄
  const miniLook = e => { e.preventDefault(); const h = G.player; if (G.state !== 'play' || !h) return; const t = e.touches[0]; if (!t) return; const r = $('mini').getBoundingClientRect();
    MOB.look.x = (t.clientX - r.left) / r.width * 2 * MAP - MAP - (h.alive ? h.x : CORE_POS.x); MOB.look.z = (t.clientY - r.top) / r.height * 2 * MAP - MAP + 1 - (h.alive ? h.z : CORE_POS.z); };
  on($('mini'), 'touchstart', miniLook); on($('mini'), 'touchmove', miniLook);
  for (const ev of ['touchend', 'touchcancel']) on($('mini'), ev, e => { e.preventDefault(); MOB.look.x = MOB.look.z = 0; });

  // ---------- 物品欄：點一下使用，長按看說明 ----------
  Array.from($('inv').children).forEach((el, n) => { if (!el.classList.contains('slot')) return; const i = n - 1; let timer = 0, long = false;
    on(el, 'touchstart', e => { e.preventDefault(); long = false; hideTip(); timer = setTimeout(() => { if (el._tip) { long = true; showTip(el._tip); } }, 450); });
    on(el, 'touchend', e => { e.preventDefault(); clearTimeout(timer); if (long) hideTip(); else if (G.state === 'play') useItem(G.player, i); });
    on(el, 'touchcancel', () => { clearTimeout(timer); hideTip(); }); });
  // 狀態列：點一下展開／收起完整的英雄資訊
  on($('mStat'), 'touchstart', e => { e.preventDefault(); if (G.sel !== G.player) { G.sel = G.player; MOB.info = true; } else MOB.info = !MOB.info; mobRender(); });

  // ---------- 商店：手機沒有右鍵，出售改成商店最下面的按鈕 ----------
  const _renderShop = renderShop;
  renderShop = function () {
    const P = $('shopP'), keep = P.scrollTop; _renderShop(); renderShop.gold = G.gold; const h = G.player, box = P.querySelector('.items'); if (!box || !h) return;
    // 店名／金幣／關閉那一列和分類頁籤固定在最上面，滑到下面也能直接關閉或換分類
    let head = P.querySelector('.mshead'); if (!head) { head = document.createElement('div'); head.className = 'mshead'; const top = P.firstElementChild, tabs = P.querySelector('.tabs'); P.insertBefore(head, top); head.appendChild(top); if (tabs) head.appendChild(tabs); }
    const x = $('shopX'); if (x) x.textContent = TR('關閉'); for (const d of P.children) if (d !== head && d.textContent.includes(TR('滑鼠移到技能上可查看'))) d.innerHTML = d.innerHTML.replace(TR('滑鼠移到技能上可查看'), TR('長按技能鍵可查看'));
    P.scrollTop = keep;
    const list = h.inv.map((s, i) => s ? `<button data-sell="${i}">${ITEMS[s.id].icon} ${ITEMS[s.id].name}${ITEMS[s.id].stack ? ' ×' + s.n : ''}　💰 ${Math.round(fullCost(s.id) * 0.5)}</button>` : '').join('');
    box.insertAdjacentHTML('beforeend', TR`<div class="msell"><b>出售身上的裝備（半價）</b><br>${list || TR('<span class="c-d">物品欄是空的</span>')}</div>`);
  };
  $('shopP').addEventListener('click', e => { const b = e.target.closest('[data-sell]'); if (!b) return; const h = G.player; if (!nearShop(h)) return err(TR('要在萬界之心旁邊才能出售')); sellItem(h, +b.dataset.sell); sfx('coin'); renderShop(); });

  // ---------- 介面更新 ----------
  const set = (el, s) => { if (el._html !== s) { el.innerHTML = s; el._html = s; } };
  function mobRender() {
    const h = G.player, play = G.state === 'play' && !!h; mb.style.display = play ? 'block' : 'none'; if (!play) { if (MOB.aim) endAim(); return; }
    // 技能鍵永遠顯示英雄的技能（就算正在蓋塔或選著防禦塔）
    const m = G.mode, s0 = G.sel; G.mode = 'hero'; G.sel = h; const defs = MOB.defs = cmdDefs(); G.mode = m; G.sel = s0;
    skEls.forEach((el, i) => { const c = defs[i], empty = i === 4 && !h.book; el.style.display = empty ? 'none' : ''; if (empty) return;
      let s = `<span class="ic">${c.icon}</span>`; if (c.lv) s += `<span class="lv">${c.lv}</span>`; if (c.badge) s += `<span class="bdg">${c.badge}</span>`;
      if (c.cd > 0) s += `<span class="cd" style="height:${clamp(c.cd / c.cdMax * 100, 0, 100)}%"></span><span class="cdt">${c.cd > 9.5 ? Math.ceil(c.cd) : c.cd.toFixed(1)}</span>`;
      set(el, s); el.className = 'mbtn msk' + (i === 3 ? ' ult' : '') + (i === 4 ? ' msm' : '') + (c.off ? ' off' : '') + (c.act ? ' act' : '') + (c.aw ? ' aw' : ''); });
    plusEls.forEach((el, i) => { const c = defs[i]; el.classList.toggle('on', !!(c && c.plus)); const t = (c && c.plusTxt) || '+'; if (el.textContent !== t) el.textContent = t; });
    $('mBuild').classList.toggle('act', G.mode === 'build');
    const need = xpNeed(h.level);
    set($('mStat'), `<div class="port img pt-${h.key}" style="background-color:${h.def.color};${h.alive ? '' : 'filter:grayscale(1) brightness(.6)'}">${h.alive ? '' : Math.ceil(h.respawnT)}</div><div class="lvl">Lv<b>${h.level}</b></div>
      <div class="bx"><div class="b"><i style="width:${h.hp / h.maxHp * 100}%;background:#2e9e3e"></i><span>${Math.ceil(h.hp)} / ${Math.round(h.maxHp)}</span></div>
      <div class="b"><i style="width:${h.mp / h.maxMp * 100}%;background:#2a6fd0"></i><span>${Math.floor(h.mp)} / ${Math.round(h.maxMp)}</span></div>
      <div class="b x"><i style="width:${h.level >= levelCap() ? 100 : h.xp / need * 100}%;background:#b08ae0"></i></div></div>`);
    const t = G.sel; let b = '';
    b = twBarHtml();
    set(bar, b); bar.classList.toggle('on', !!b);
    document.body.classList.toggle('minfo', MOB.info || (t && t !== h && t.alive));
    if (tipEl.style.display === 'block' && !MOB.tipHold && performance.now() - MOB.lastEnd > 2500) tipEl.style.display = 'none';
    const tx = (id, s) => { const el = $(id); if (el && el.textContent !== s) el.textContent = s; };
    tx('btnNext', TR('⏩ 提前召喚')); tx('btnShop', TR('🏪 商店')); tx('btnSet', TR('⚙ 設定')); tx('btnPause', G.paused ? TR('▶ 繼續') : TR('⏸ 暫停')); tx('btnSpeed', 'x' + G.speed);
  }
  const _renderUI = renderUI; renderUI = function () { _renderUI(); mobRender();
    // 主塔被打的橫幅：每一輪攻擊開始時只顯示 3 秒，之後收起來，只留上方血條與小地圖閃紅
    const on = document.body.classList.contains('corehit'), now = performance.now(); if (on && !MOB.coreOn) MOB.coreT = now; MOB.coreOn = on; document.body.classList.toggle('mcoreoff', on && now - MOB.coreT > 3000); };
  const _loop = setInterval(() => { if (G.state !== 'play' && mb.style.display !== 'none') mobRender(); }, 300);

  // ---------- 選角畫面：還有內容在畫面外時，底下顯示「往下滑還有更多」 ----------
  (function () { const mk = (host, cls, html) => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; host.appendChild(d); return d; };
    const m1 = mk($('pickL'), 'mmore', TR('<span>▼ 往下滑還有更多英雄</span>')), m2 = mk($('hinfo'), 'mmore', TR('<span>▼ 往下滑看更多</span>')), m3 = mk(document.querySelector('.bbar'), 'mmoreX', '›');
    const chk = () => { if ($('menu').style.display === 'none' || $('menu').dataset.pg !== 'b') return;
      const r = $('roster'), ib = $('hinfo').querySelector('.ib'), t = $('team'); if (m2.parentNode !== $('hinfo')) $('hinfo').appendChild(m2);
      m1.classList.toggle('on', r.scrollHeight - r.scrollTop - r.clientHeight > 8); m2.classList.toggle('on', !!ib && ib.scrollHeight - ib.scrollTop - ib.clientHeight > 8); m3.classList.toggle('on', t.scrollWidth - t.scrollLeft - t.clientWidth > 8); };
    setInterval(chk, 250); for (const id of ['roster', 'team']) $(id).addEventListener('scroll', chk, { passive: true }); $('hinfo').addEventListener('scroll', chk, { passive: true, capture: true }); })();

  // ---------- 新手教學：換成觸控版的說明 ----------
  if (typeof TUT_STEPS !== 'undefined') {
    TUT_STEPS[1][1] = TR('用<b>左下角的搖桿</b>移動英雄，鏡頭會跟著英雄走。<br>在畫面上<b>拖曳</b>可以暫時看別的地方，放開就回來；<b>兩指捏合</b>縮放；按住<b>小地圖</b>可以看遠處。<br>右下角最大的 <b>⚔️</b> 是普攻鍵，會攻擊最近的敵人；站著不動時英雄也會自動迎敵。');
    TUT_STEPS[2][1] = TR('普攻鍵周圍是技能鍵。技能鍵上出現「<b>＋</b>」時點它學會或升級技能。<br><b>點一下</b>技能會自動瞄準最近的敵人；<b>按住拖曳</b>可以自己瞄準，拖到「<b>取消</b>」再放開就不施放。<br><b>長按</b>技能鍵可以看說明。右上角紅框的是大招，6 級才能學。');
    TUT_STEPS[3][1] = TR('點技能鍵旁邊的 <b>🏗️</b> 進入建造，<b>點地面</b>蓋下「基礎塔」（只能蓋在英雄周圍的青色圓圈內），可以連續蓋，蓋完按「結束」。路上發亮的一段就是塔打得到的範圍。<br>點蓋好的塔可以升級：升到 2 級時選它要變成哪一種塔，升到 6 級時再選一種專精，最高 10 級。<br>按「<b>🌳 分歧表</b>」可以看所有的塔，點一下想要的塔，之後升級就會自動往那裡升。「<b>⏫ 全部升一級</b>」可以一次升所有的塔。');
    TUT_STEPS[4][1] = TR('英雄回到世界樹附近時，點上方的「<b>🏪 商店</b>」買裝備；出售在商店最下面。<br>裝備帶有<span style="color:#ff8a70">力量</span>（生命）、<span style="color:#8ff08a">敏捷</span>（移速、攻速）、<span style="color:#7fb6ff">智力</span>（魔力）。前面有 <b style="color:#ffd23e">★</b> 的是含有你主屬性的裝備。<br>畫面下方中間是物品欄：<b>點一下</b>使用藥水和回城卷軸，<b>長按</b>看說明。');
    TUT_STEPS[6][1] = TUT_STEPS[6][1].replace(TR('按 <b>N</b> 可以提前召喚下一波拿獎金。'), TR('上方的「⏩ 提前召喚」可以提早叫下一波拿獎金。'));
  }
})();
// 攻擊鈕的圖示照目前的普攻換：近戰、遠程用鑑賞室技能展示「普攻」那兩張圖（atk_melee／atk_ranged；圖沒載入時退回 ⚔️／🏹）。傅軒拿到專屬武器會從近戰變遠程
if (typeof MOB !== 'undefined' && MOB.on) { const _ruAtk = renderUI;
  renderUI = function () { const r = _ruAtk.apply(this, arguments), h = G.player, el = document.getElementById('mAtk');
    if (el && h) { const em = h.proj ? '🏹' : '⚔️', ic = typeof UI_ICON === 'function' ? UI_ICON(h.proj ? 'atk_ranged' : 'atk_melee', em) : em; if (el._ic !== ic) { el._ic = ic; const s = el.querySelector('.ic'); if (s) s.innerHTML = ic; } }
    return r; }; }
