'use strict';
// ================= 技能展示的鏡頭平移＋拍照模式 =================
// 技能展示：滑鼠左鍵拖曳平移、Alt＋拖曳轉視角、滾輪縮放、雙擊恢復；手機單指平移、雙指縮放與旋轉（js/mobile.js）。面板上有「回到中央」
// 拍照模式：戰鬥中上方的「📷 拍照」或技能展示面板的按鈕。時間停住、介面全部收起來，自由移動鏡頭，按「拍下」存成 PNG
// 　電腦版存到瀏覽器的下載資料夾；APK 透過 SJNative.savePhoto 存到手機相簿的「Pictures/碎界守望」
const PAN = { on: false, x: 0, y: 0, lim: 40 };
const PHOTO = { on: false, frozen: true, paused0: false, bar: null };
const panOk = () => G.state === 'demo' || PHOTO.on;
// 把畫面上的位移換成地面上的位移，鏡頭跟著手指（或滑鼠）走
function panBy(px, py, x, y) {
  camera.updateMatrixWorld(); const a = groundAt(px, py), b = groundAt(x, y); if (!a || !b) return; const dx = a.x - b.x, dz = a.z - b.z;
  if (G.state === 'demo') { const nx = clamp((DEMO.px || 0) + dx, -PAN.lim, PAN.lim), nz = clamp((DEMO.pz || 0) + dz, -PAN.lim, PAN.lim); CAM.x += nx - (DEMO.px || 0); CAM.z += nz - (DEMO.pz || 0); DEMO.px = nx; DEMO.pz = nz; }
  else if (typeof MOB !== 'undefined' && MOB.on) { MOB.look.x = clamp(MOB.look.x + dx, -60, 60); MOB.look.z = clamp(MOB.look.z + dz, -60, 60); }
  else { CAM.x = clamp(CAM.x + dx, -MAP, MAP); CAM.z = clamp(CAM.z + dz, -MAP, MAP + 10); }
}
function demoCenter() { CAM.x -= DEMO.px || 0; CAM.z -= DEMO.pz || 0; DEMO.px = DEMO.pz = 0; resetView(); }
// 每次重播都會把鏡頭放回原位：把平移量加回去
const _demoSetupPan = demoSetup;
demoSetup = function () { const r = _demoSetupPan.apply(this, arguments); CAM.x += DEMO.px || 0; CAM.z += DEMO.pz || 0; return r; };
const _demoStartPan = demoStart;
demoStart = function () { DEMO.px = DEMO.pz = 0; return _demoStartPan.apply(this, arguments); };
const _demoTickPan = demoTick;
demoTick = function (dt) { if (PHOTO.on && G.paused) return; return _demoTickPan(dt); };
// 展示面板多兩顆鈕：回到中央、拍照
const _demoPanelPan = demoPanel;
demoPanel = function () { _demoPanelPan.apply(this, arguments); const db = $('demoP').querySelector('.db'); if (!db) return;
  db.insertAdjacentHTML('beforeend', TR`<button data-a="center">⌖ 回到中央</button><button data-a="photo">📷 拍照</button>`);
  if (typeof MOB !== 'undefined' && MOB.on) { const h = $('demoP').querySelector('.dhint'); if (h) h.lastChild.textContent = TR('單指拖曳平移・雙指捏合縮放、轉動旋轉'); } };
$('demoP').addEventListener('click', e => { const b = e.target.closest('[data-a="center"],[data-a="photo"]'); if (!b) return; e.stopPropagation();
  if (b.dataset.a === 'center') demoCenter(); else photoOn(); }, true);

// ---------- 電腦：左鍵拖曳平移、雙擊恢復 ----------
{ const cv = renderer.domElement;
  cv.addEventListener('mousedown', e => { if (!panOk()) return;
    if (PHOTO.on) { e.stopImmediatePropagation(); e.preventDefault(); }   // 拍照模式：點畫面不會選取單位或下指令
    if (e.button === 0 && !e.altKey) { PAN.on = true; PAN.x = e.clientX; PAN.y = e.clientY; } }, true);
  addEventListener('mousemove', e => { if (!PAN.on) return; if (!(e.buttons & 1) || !panOk()) { PAN.on = false; return; } panBy(PAN.x, PAN.y, e.clientX, e.clientY); PAN.x = e.clientX; PAN.y = e.clientY; });
  addEventListener('mouseup', () => { PAN.on = false; });
  cv.addEventListener('dblclick', () => { if (G.state === 'demo' && !PHOTO.on) demoCenter(); else if (PHOTO.on) photoReset(); });
}

// ---------- 拍照模式 ----------
function photoOn() {
  if (PHOTO.on || (G.state !== 'play' && G.state !== 'demo')) return;
  PHOTO.on = true; PHOTO.paused0 = G.paused; G.paused = true; PHOTO.cam = { x: CAM.x, z: CAM.z, zoom: CAM.zoom, yaw: CAM.yaw, pitch: CAM.pitch }; PHOTO.dp = [DEMO.px || 0, DEMO.pz || 0];
  document.body.classList.add('photo'); if (typeof hideTip === 'function') try { hideTip(); } catch (e) {}
  let b = PHOTO.bar; if (!b) { b = PHOTO.bar = document.createElement('div'); b.id = 'photoBar'; document.body.appendChild(b);
    b.addEventListener('click', e => { const t = e.target.closest('button'); if (!t) return; const a = t.dataset.a;
      if (a === 'shot') photoShot(); else if (a === 'time') { G.paused = !G.paused; photoBar(); } else if (a === 'reset') photoReset(); else if (a === 'x') photoOff(); });
    for (const ev of ['mousedown', 'touchstart']) b.addEventListener(ev, e => e.stopPropagation()); }
  photoBar(); b.classList.add('on');
}
function photoBar() { const mob = typeof MOB !== 'undefined' && MOB.on;
  PHOTO.bar.innerHTML = TR`<button data-a="shot" class="go">📸 拍下</button><button data-a="time">${G.paused ? TR('▶ 時間：停止中') : TR('❚❚ 時間：流動中')}</button><button data-a="reset">↺ 鏡頭重設</button><button data-a="x">✕ 離開</button>
    <small>${mob ? TR('單指拖曳平移・雙指捏合縮放、轉動旋轉') : TR('左鍵拖曳平移・滾輪縮放・Alt＋拖曳轉視角・雙擊重設・Esc 離開')}</small>`; }
function photoReset() { const c = PHOTO.cam; if (!c) return; Object.assign(CAM, c); if (PHOTO.dp) { DEMO.px = PHOTO.dp[0]; DEMO.pz = PHOTO.dp[1]; } if (typeof MOB !== 'undefined' && MOB.look) MOB.look.x = MOB.look.z = 0; }
function photoOff() { if (!PHOTO.on) return; PHOTO.on = false; G.paused = PHOTO.paused0; document.body.classList.remove('photo'); PHOTO.bar.classList.remove('on');
  // 鏡頭的位置、角度、俯仰、縮放全部回到進拍照模式之前（手機沒有重設視角的鍵，不還原就回不去）
  photoReset(); if (G.state === 'play' && $('btnPause')) $('btnPause').textContent = G.paused ? TR('▶ 繼續 (P)') : TR('⏸ 暫停 (P)'); }
function photoShot() {
  const pr = renderer.getPixelRatio(), hi = Math.min(2, Math.max(1, devicePixelRatio || 1)); let url = '';
  try { if (hi !== pr) { renderer.setPixelRatio(hi); renderer.setSize(innerWidth, innerHeight); }
    camera.updateMatrixWorld(); cullUnits(); renderer.render(scene, camera); if (BLOOM.on) BLOOM.render(performance.now() / 1000); url = renderer.domElement.toDataURL('image/png'); }
  finally { if (hi !== pr) { renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight); } }
  if (!url) return; sfx('ui_click');
  const d = new Date(), p2 = n => String(n).padStart(2, '0'), name = TR`碎界守望_${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}_${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}.png`;
  let ok = true, where = TR('已存到下載資料夾');
  if (window.SJNative && SJNative.savePhoto) { const r = SJNative.savePhoto(url.split(',')[1], name); ok = r === 'ok'; where = ok ? TR('已存到相簿「碎界守望」') : TR('存檔失敗：') + r; }
  else { const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
  // 閃一下白光＋右下角小縮圖
  const fl = document.createElement('div'); fl.className = 'pflash'; document.body.appendChild(fl); setTimeout(() => fl.remove(), 500);
  const th = document.createElement('div'); th.className = 'pthumb'; th.innerHTML = `<img src="${url}"><span>${ok ? '✓ ' : '⚠ '}${where}</span>`; document.body.appendChild(th); setTimeout(() => th.classList.add('out'), 2600); setTimeout(() => th.remove(), 3200);
}
// 拍照模式的鍵盤：Esc 離開、Enter 拍下；方向鍵照常移動鏡頭，其他鍵不會觸發遊戲操作
addEventListener('keydown', e => { if (!PHOTO.on) return;
  if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); photoOff(); return; }
  if (e.key === 'Enter') { e.preventDefault(); e.stopImmediatePropagation(); photoShot(); return; }
  if (/^Arrow/.test(e.code) || /^Alt/.test(e.code)) return; e.stopImmediatePropagation(); }, true);
// 結束一局或離開展示時，拍照模式也一起關
setInterval(() => { if (PHOTO.on && G.state !== 'play' && G.state !== 'demo') photoOff(); }, 300);
// 上方工具列的按鈕
addEventListener('DOMContentLoaded', () => { const s = $('btnShop'); if (!s) return; const b = document.createElement('button'); b.id = 'btnPhoto'; b.textContent = TR('📷 拍照');
  s.parentNode.insertBefore(b, s.nextSibling); b.onclick = () => photoOn(); b.addEventListener('mousedown', e => e.preventDefault()); });
{ const st = document.createElement('style');
  st.textContent = `body.photo>*:not(#game):not(#photoBar):not(.pflash):not(.pthumb):not(#intro){visibility:hidden!important}
#photoBar{position:fixed;left:50%;bottom:max(18px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:250;display:none;flex-wrap:wrap;justify-content:center;align-items:center;gap:8px;padding:10px 14px;border-radius:12px;background:rgba(14,10,6,.78);border:1px solid #8a6e36;max-width:94vw}
#photoBar.on{display:flex}
#photoBar button{font-family:inherit;font-size:15px;padding:7px 14px;border-radius:8px;cursor:pointer;color:#f3e2b3;background:rgba(40,28,12,.9);border:1px solid #8a6e36}
#photoBar button:hover{border-color:#ffd76a;color:#fffbe6}#photoBar button.go{background:linear-gradient(#c0861e,#7a4a0c);color:#fffbe6;border-color:#ffe08a;font-size:17px}
#photoBar small{flex-basis:100%;text-align:center;color:#c9b98a;font-size:12px}
.pflash{position:fixed;inset:0;z-index:260;background:#fff;pointer-events:none;animation:pfl .45s ease-out forwards}@keyframes pfl{from{opacity:.85}to{opacity:0}}
.pthumb{position:fixed;right:18px;bottom:90px;z-index:261;background:rgba(14,10,6,.9);border:1px solid #ffd76a;border-radius:8px;padding:6px;color:#f3e2b3;font-size:13px;text-align:center;transition:opacity .5s,transform .5s;pointer-events:none}
.pthumb img{display:block;width:220px;border-radius:4px;margin-bottom:4px}.pthumb.out{opacity:0;transform:translateY(10px)}`;
  document.head.appendChild(st); }
