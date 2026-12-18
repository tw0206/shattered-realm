'use strict';
// ================= 聖誕造型（《雪落槍鳴》）=================
// 每位英雄一套聖誕造型，用「造型點數」兌換。點數在每一局結束時依成績發放：難度越高，每一波值的點數越多。
//   點數＝難度係數 ×（撐過的波數＋通關 5 波＋MVP 3 波＋無限模式每波算一半）
//   人生如戲（係數 4）通關約 140～150 點、中途失守約 60～100 點，平均三場左右換一套（一套 300 點）。
// 造型換的東西：
//   1. 人物：衣服換成這套的配色（膚色、頭髮、皮革保留），身上的零件跟著換色，再戴上聖誕配件（聖誕帽、圍巾、冬青花圈、鹿角、星星……）
//   2. 招式：這位英雄放出來的特效全部換成這套的配色（跟倒影首領換成暗紅色是同一招：出招期間立旗標，之後才發生的事也帶著旗標）；
//      每次出招再從身上蹦出小禮物（禮物盒、彩球、雪花、拐杖糖、星星、鈴鐺），大招落點下一陣雪
// 主選單多一顆「造型商店」：看造型、預覽（技能展示，可以切換原版／聖誕版比較）、兌換、穿上。
// 立繪：assets/skins/<代號>_xmas.jpg；主選單輪播圖：assets/carousel/<代號>.jpg。圖做好放進去之後，把代號加進 SKIN_ART。
// 這支要在所有英雄、mirror_skill.js、demo.js、gallery.js、stats.js、awardhelp.js 之後載入。
const SKIN = { price: 300, k: { normal: 1, hard: 1.6, hell: 2.4, abyss: 3.2, drama: 4 }, clear: 5, mvp: 3, endless: 0.5 };
// 已經有圖的英雄（圖還沒做好的先用劇照代替；輪播圖一張都沒有時，主選單照舊用原本的背景）
const SKIN_ART = { skins: ['knight', 'sword', 'mage', 'fox', 'berserk', 'ranger', 'ninja', 'monk', 'necro', 'paladin', 'engineer', 'taoist', 'ignis', 'duqu', 'ragnar', 'jiuyu', 'rosetta', 'suyan', 'yanqiu', 'noel', 'hanyue', 'barrett'], carousel: ['knight', 'sword', 'mage', 'fox', 'berserk', 'ranger', 'ninja', 'monk', 'necro', 'paladin', 'engineer', 'taoist', 'ignis', 'duqu', 'ragnar', 'jiuyu', 'rosetta', 'suyan', 'yanqiu', 'noel', 'hanyue', 'barrett'] };
// 每套主題：cols＝三個代表色（英雄自己的主色會換成第一個，其他顏色換成第二、三個）、acc＝身上的配件、pop＝出招蹦出來的小東西
const SK_THEME = {
  santa: { n: TR('聖誕老人'), cols: [0xe02030, 0xffd24a, 0x2fbf5a], acc: ['hat', 'fur'], pop: 'gift' },
  tree: { n: TR('聖誕樹'), cols: [0x1fae4a, 0xffc93a, 0xe02030], acc: ['wreath', 'scarf'], pop: 'ball' },
  snow: { n: TR('初雪'), cols: [0x9fdcff, 0xf0f8ff, 0x7a9cff], acc: ['flake', 'scarf'], pop: 'flake' },
  candy: { n: TR('拐杖糖'), cols: [0xff3050, 0xff9ac8, 0xfff4f4], acc: ['hat', 'stripe'], pop: 'cane' },
  star: { n: TR('聖誕星'), cols: [0xffa020, 0xfff2d8, 0xff5a30], acc: ['star', 'scarf'], pop: 'star' },
  night: { n: TR('平安夜'), cols: [0x3a5cff, 0xffd24a, 0xc8e4ff], acc: ['hat', 'scarf'], pop: 'flake' },
  reindeer: { n: TR('馴鹿'), cols: [0xb87830, 0xe02030, 0xffd24a], acc: ['antler', 'bell', 'nose'], pop: 'bell' },
};
// 每位英雄的造型：t＝主題、n＝造型名、d＝介紹；hy/hz/hs＝頭上配件的高度、前後、大小（各英雄頭型與原本的帽子不同，個別微調）
const XMAS = {
  knight: { t: 'santa', n: TR('聖夜盾衛'), d: TR('紅袍白絨的聖誕騎士，盾牌上別著一枝冬青。') },
  sword: { t: 'snow', n: TR('踏雪劍仙'), d: TR('一身霜白，劍氣過處落下細雪。') },
  mage: { t: 'star', n: TR('星夜祈願'), d: TR('頭頂一顆聖誕星，隕星都化成金色的願望。') },
  fox: { t: 'candy', n: TR('糖霜靈狐'), d: TR('紅白相間的糖果裝，狐火甜得像拐杖糖。') },
  berserk: { t: 'reindeer', n: TR('雪橇領頭鹿'), d: TR('戴上鹿角、掛上鈴鐺，旋風斬叮噹作響。') },
  ranger: { t: 'tree', n: TR('冬青獵手'), d: TR('冬青花圈、紅綠披肩，箭雨裡藏著聖誕彩球。') },
  ninja: { t: 'snow', n: TR('雪隱'), d: TR('白雪裡的影子，煙霧彈是一場小雪。') },
  monk: { t: 'star', n: TR('鐘聲行者'), d: TR('金色的聖誕鐘聲，一拳一聲。') },
  necro: { t: 'night', n: TR('平安夜詩'), d: TR('深藍夜色與金色星光，亡魂也安靜下來聽詩。') },
  paladin: { t: 'star', n: TR('聖誕之星'), d: TR('紅金戰袍配上紅披風，聖光化成星光，治癒的光芒帶著暖意。') },
  engineer: { t: 'tree', n: TR('玩具工坊'), d: TR('機關弩臺漆成聖誕樹的顏色，地雷是一顆顆彩球。') },
  taoist: { t: 'tree', n: TR('臘月符師'), d: TR('符紙換成紅綠兩色，天雷落下時滿地彩球。') },
  ignis: { t: 'santa', n: TR('暖爐之火'), d: TR('壁爐裡最旺的那團火，燒出一地禮物。') },
  duqu: { t: 'star', n: TR('星落劍林'), d: TR('萬劍化作流星，劍林閃著金光。') },
  ragnar: { t: 'night', n: TR('冬夜海狼'), d: TR('平安夜的海面，巨鯨帶著星光躍出。') },
  jiuyu: { t: 'snow', n: TR('寒江獨釣'), d: TR('斗笠積了雪、披上蓑衣，孤舟蓑笠翁，獨釣寒江雪。') },
  rosetta: { t: 'tree', n: TR('槲寄生之舞'), d: TR('荊棘鞭開出冬青與紅果，謝幕時落下彩球。') },
  suyan: { t: 'snow', n: TR('雪箋'), d: TR('以雪為紙、以冰為墨，字陣寫在雪地上。') },
  yanqiu: { t: 'santa', n: TR('賀歲大戲'), d: TR('年底封箱大戲，臉譜換成大紅喜色。') },
  noel: { t: 'candy', n: TR('糖果木偶'), d: TR('諾艾爾就是聖誕節；提線木偶穿上了糖果裝。') },
  hanyue: { t: 'candy', n: TR('薄荷糖霜'), d: TR('雪仙女沾上了糖霜，雪花帶著薄荷甜味。') },
  barrett: { t: 'santa', n: TR('禮炮手'), d: TR('每一發子彈都包著緞帶，火力掩護是一場禮炮。') },
};
const skOwnAll = () => LS.get('sj_skown', {});
const skOwn = k => !!skOwnAll()[k];
const skPts = () => LS.get('sj_skpt', 0);
// 這位英雄現在要不要穿聖誕造型：技能展示照展示面板上的開關；平常照商店裡「穿上」的設定
function skinOn(key) {
  if (!XMAS[key]) return false;
  if (G.state === 'demo') return !!DEMO.skin;
  return !!LS.get('sj_skon', {})[key] && skOwn(key);
}

// ---------- 換色 ----------
const _skC = new THREE.Color(), _skH = {}, _skH2 = {};
const skHue = hex => { _skC.set(hex).getHSL(_skH); return _skH.h * 360; };
// 每位英雄可以在 SK_PARTS 裡蓋掉主題的設定：cols＝三個代表色、w／dk／keepH／map 見 SK_PARTS 上面的說明
function skTheme(key) { const x = XMAS[key]; if (!x) return null; const t = SK_THEME[x.t], p = SK_PARTS[key] || {};
  return Object.assign({ id: x.t + '_' + key, key, base: skHue(HEROES[key].color) }, t, { w: p.w, dk: p.dk, keepH: p.keepH || [8, 60], map: p.map, ex: p.ex }, p.cols ? { cols: p.cols } : {}); }
// map：指定色相（與亮度）範圍直接換成某個顏色，[色相起, 色相迄, 亮度下限, 亮度上限, 顏色]（色相起 > 迄 表示跨過 0 度，例如 340～15 的紅）
const skMapHit = (th, H, s, l) => { if (!th.map || s < 0.15) return null; for (const m of th.map) { const inH = m[0] <= m[1] ? H >= m[0] && H <= m[1] : H >= m[0] || H <= m[1]; if (inH && l >= m[2] && l <= m[3]) return m[4]; } return null; };
// 把一個顏色換成主題的顏色：灰白黑不動；keep＝膚色、皮革、金色、頭髮（色相 8～60）也不動（人物身上的零件用）
// （人物身上的零件會被畫面再提亮一次，所以 keep 時顏色壓暗一點）
const skChroma = hex => { const r = (hex >> 16) & 255, g = (hex >> 8) & 255, b = hex & 255; return (Math.max(r, g, b) - Math.min(r, g, b)) / 255; };
function skCol(th, hex, keep) {
  // ex＝某個材質的顏色指定換成什麼（[原色, 新色]，同一個顏色才換）
  if (keep && th.ex) for (const e of th.ex) { _skC.set(e[0]); const r = _skC.r, g = _skC.g, b = _skC.b; _skC.set(hex); if (Math.abs(_skC.r - r) + Math.abs(_skC.g - g) + Math.abs(_skC.b - b) < 0.02) return e[1]; }
  _skC.set(hex); _skC.getHSL(_skH); const H = _skH.h * 360, s = _skH.s, l = _skH.l;
  if (keep && th.w && l > 0.5 && l < 0.93 && skChroma(hex) < 0.12) { _skC.set(th.w).getHSL(_skH2); return _skC.setHSL(_skH2.h, _skH2.s, clamp(_skH2.l * (0.2 + l * 0.4), 0.05, 0.85)).getHex(); }
  if (keep && th.dk && l < 0.14 && skChroma(hex) < 0.1) { _skC.set(th.dk).getHSL(_skH2); return _skC.setHSL(_skH2.h, _skH2.s, clamp(_skH2.l * (0.75 + l * 2), 0.05, 0.85)).getHex(); }
  const mh = keep && skMapHit(th, H, s, l); if (mh) { _skC.set(mh).getHSL(_skH2); return _skC.setHSL(_skH2.h, _skH2.s, clamp(_skH2.l * (0.55 + l * 0.6), 0.04, 0.85)).getHex(); }
  if (s < 0.15 || l < 0.04) return _skC.getHex();
  if (keep && H >= th.keepH[0] && H <= th.keepH[1]) return _skC.getHex();
  const b = Math.floor(((H - th.base + 60 + 720) % 360) / 120); _skC.set(th.cols[b]).getHSL(_skH2);
  _skC.setHSL(_skH2.h, _skH2.s < 0.2 ? _skH2.s : Math.max(0.6, _skH2.s), keep ? clamp(l * 0.5 + _skH2.l * 0.3, 0.05, 0.85) : clamp(l * 0.55 + _skH2.l * 0.45, 0.06, 0.94));
  return _skC.getHex();
}
// 人物貼圖：先照原本的換色，再把衣服的顏色換成主題色（膚色與皮革照舊保留）
const _recolorSK = recolorImage;
recolorImage = function (img, o) {
  const c = _recolorSK(img, o); if (!o || !o.xmas) return c;
  const th = o.xmas, x = c.getContext('2d'), d = x.getImageData(0, 0, c.width, c.height), p = d.data, cols = th.cols.map(v => { _skC.set(v).getHSL(_skH2); return [_skH2.h * 360, _skH2.s, _skH2.l]; }), wc = th.w && new THREE.Color(th.w), dc = th.dk && new THREE.Color(th.dk), kh = [th.keepH[0], Math.min(42, th.keepH[1])];
  for (let i = 0; i < p.length; i += 4) {
    const r = p[i] / 255, g = p[i + 1] / 255, bl = p[i + 2] / 255, mx = Math.max(r, g, bl), mn = Math.min(r, g, bl), l = (mx + mn) / 2, dl = mx - mn;
    // w＝原本是白衣服的英雄：白色的布換成這個顏色（不然換了造型還是一身白）
    if (wc && l > 0.55 && dl < 0.1) { const k = 0.45 + l * 0.55; p[i] = wc.r * k * 255; p[i + 1] = wc.g * k * 255; p[i + 2] = wc.b * k * 255; continue; }
    // dk＝黑色的布（蒙面巾、腰帶）換成這個顏色
    if (dc && l < 0.12 && dl < 0.06) { const k = 0.7 + l * 2; p[i] = dc.r * k * 255; p[i + 1] = dc.g * k * 255; p[i + 2] = dc.b * k * 255; continue; }
    if (dl < 0.0001) continue;
    const s = dl / (1 - Math.abs(2 * l - 1)); let h = mx === r ? ((g - bl) / dl) % 6 : mx === g ? (bl - r) / dl + 2 : (r - g) / dl + 4; h *= 60; if (h < 0) h += 360;
    const mh = skMapHit(th, h, s, l); if (mh) { _skC.set(mh); const k = 0.55 + l * 0.7; p[i] = clamp(_skC.r * k, 0, 1) * 255; p[i + 1] = clamp(_skC.g * k, 0, 1) * 255; p[i + 2] = clamp(_skC.b * k, 0, 1) * 255; continue; }
    if (s < 0.15 || (h >= kh[0] && h <= kh[1])) continue;
    const q = cols[Math.floor(((h - th.base + 60 + 720) % 360) / 120)], ns = q[1] < 0.2 ? q[1] : clamp(Math.max(s, 0.55) * (0.6 + q[1] * 0.5), 0, 1), nl = clamp(l * 0.5 + q[2] * 0.3, 0, 0.88);
    const cc = (1 - Math.abs(2 * nl - 1)) * ns, hp = q[0] / 60, xx = cc * (1 - Math.abs(hp % 2 - 1)), m = nl - cc / 2;
    let rr = 0, gg = 0, bb = 0;
    if (hp < 1) { rr = cc; gg = xx; } else if (hp < 2) { rr = xx; gg = cc; } else if (hp < 3) { gg = cc; bb = xx; } else if (hp < 4) { gg = xx; bb = cc; } else if (hp < 5) { rr = xx; bb = cc; } else { rr = cc; bb = xx; }
    p[i] = (rr + m) * 255; p[i + 1] = (gg + m) * 255; p[i + 2] = (bb + m) * 255;
  }
  x.putImageData(d, 0, 0); return c;
};

// ---------- 聖誕配件（掛在骨頭上，會跟著動作一起動）----------
// head 的原點在脖子，頭頂大約 y=1.0、臉朝 +z；chest 的領口大約 y=0.48
const SK_FUR = () => M(0xfff8f2, 0x2a2622, { roughness: 0.95 });
const skMat = (c, k) => { const v = new THREE.Color(c).multiplyScalar(0.62); return M(v.getHex(), v.clone().multiplyScalar(k === undefined ? 0.18 : k).getHex(), { roughness: 0.6 }); };
const SK_STAR_GEO = (() => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.42 : 1; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ExtrudeGeometry(s, { depth: 0.25, bevelEnabled: false }).translate(0, 0, -0.125); })();
const SK_SCARF_GEO = new THREE.TorusGeometry(0.38, 0.09, 8, 26);
const SK_BRIM_GEO = new THREE.TorusGeometry(0.47, 0.11, 8, 26);
// 聖誕帽的帽身：沿著一條二次曲線（從頭頂往上、再往後下垂）一圈一圈做出來，每一圈垂直於曲線、半徑越往上越小
const SK_HAT_TIP = new THREE.Vector3(0, 0.42, -0.68);
const SK_HAT_GEO = (() => { const N = 14, R = 16, A = new THREE.Vector3(0, 0, 0), B = new THREE.Vector3(0, 0.78, 0.04), C = SK_HAT_TIP, pos = [], idx = [], X = new THREE.Vector3(1, 0, 0), T = new THREE.Vector3(), Q = new THREE.Vector3(), Bn = new THREE.Vector3();
  for (let i = 0; i <= N; i++) { const t = i / N, u = 1 - t; Q.set(0, 0, 0).addScaledVector(A, u * u).addScaledVector(B, 2 * u * t).addScaledVector(C, t * t);
    T.set(0, 0, 0).addScaledVector(B.clone().sub(A), 2 * u).addScaledVector(C.clone().sub(B), 2 * t).normalize(); Bn.crossVectors(T, X).normalize();
    const r = 0.45 * Math.pow(1 - t, 0.85) + 0.025; for (let j = 0; j <= R; j++) { const a = j / R * Math.PI * 2; pos.push(Q.x + X.x * Math.cos(a) * r + Bn.x * Math.sin(a) * r, Q.y + Bn.y * Math.sin(a) * r, Q.z + Bn.z * Math.sin(a) * r); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < R; j++) { const a = i * (R + 1) + j, b = a + R + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; })();
const SKA = {
  // 聖誕帽（平安夜是深藍色的睡帽、金色毛球）：帽尖往後垂
  //   帽身是一條往後彎的軟管：底部平平地套在頭上（跟白絨帽緣同一圈），越往上越細、往後垂（不是把整個圓錐往後倒，那樣底部會翹離頭頂）
  hat(b, th, o) { if (!b.head) return; const g = new THREE.Group(), cap = skMat(o.hatC === undefined ? th.cols[0] : o.hatC), fur = th.pop === 'flake' ? skMat(0xffd24a, 0.3) : SK_FUR();
    const brim = mk(SK_BRIM_GEO, SK_FUR(), 0, 0, 0); brim.rotation.x = Math.PI / 2; g.add(brim);
    const body = new THREE.Mesh(SK_HAT_GEO, cap); body.castShadow = true; g.add(body); g.add(mk(GEO.sph, fur, SK_HAT_TIP.x, SK_HAT_TIP.y, SK_HAT_TIP.z, 0.13, 0.13, 0.13));
    g.position.set(0, o.hy === undefined ? 0.9 : o.hy, o.hz === undefined ? -0.02 : o.hz); g.rotation.z = -0.1; g.scale.setScalar(o.hs || 1); b.head.add(g); },
  // 冬青花圈：一圈葉子＋紅果
  wreath(b, th, o) { if (!b.head) return; const g = new THREE.Group(), leaf = skMat(0x1f9a40, 0.12), berry = skMat(0xe01828, 0.3);
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, l = mk(GEO.sph, leaf, Math.cos(a) * 0.48, 0, Math.sin(a) * 0.48, 0.16, 0.05, 0.08); l.rotation.y = -a + (i % 2 ? 0.6 : -0.6); g.add(l); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.3; g.add(mk(GEO.sph, berry, Math.cos(a) * 0.5, 0.06, Math.sin(a) * 0.5, 0.06, 0.06, 0.06)); }
    g.position.set(0, o.hy === undefined ? 0.84 : o.hy, o.hz === undefined ? 0 : o.hz); g.scale.setScalar(o.hs || 1); b.head.add(g); },
  // 鹿角：左右各一支，帶兩根分叉
  antler(b, th, o) { if (!b.head) return; const br = skMat(0x8a5a2a, 0.1), g = new THREE.Group();
    for (const s of [-1, 1]) { const a = new THREE.Group(); a.position.set(s * 0.3, 0, 0); a.rotation.z = -s * 0.45; g.add(a);
      a.add(mk(GEO.cyl8, br, 0, 0.28, 0, 0.045, 0.56, 0.045));
      for (const [y, ang, len] of [[0.22, 0.9, 0.26], [0.4, 0.75, 0.22], [0.5, -0.5, 0.18]]) { const t = mk(GEO.cyl8, br, 0, 0, 0, 0.032, len, 0.032); t.position.set(-s * Math.sin(ang) * len / 2, y + Math.cos(ang) * len / 2, 0); t.rotation.z = s * ang; a.add(t); } }
    g.position.set(0, o.hy === undefined ? 0.88 : o.hy, o.hz === undefined ? -0.04 : o.hz); g.scale.setScalar(o.hs || 1); b.head.add(g); },
  // 雪花髮飾：別在頭的右側
  flake(b, th, o) { if (!b.head) return; const m = M(0xeaf8ff, 0x5aa0d0, { roughness: 0.3, metalness: 0.4 }), g = new THREE.Group();
    for (let i = 0; i < 3; i++) { const r = mk(GEO.box, m, 0, 0, 0, 0.05, 0.42, 0.03); r.rotation.z = i * Math.PI / 3; g.add(r); }
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, t = mk(GEO.box, m, Math.sin(a) * 0.15, Math.cos(a) * 0.15, 0, 0.12, 0.03, 0.03); t.rotation.z = -a; g.add(t); }
    g.position.set(0.42, o.hy === undefined ? 0.72 : o.hy - 0.15, o.hz === undefined ? 0.12 : o.hz + 0.12); g.rotation.y = 1.1; g.scale.setScalar(o.hs || 1); b.head.add(g); },
  // 頭頂一顆慢慢轉的聖誕星
  star(b, th, o) { if (!b.head) return; const s = mk(SK_STAR_GEO, M(0xffd040, 0x8a5a00, { metalness: 0.6, roughness: 0.3 }), 0, o.hy === undefined ? 1.32 : o.hy + 0.45, o.hz || 0, 0.18, 0.18, 0.18);
    s.onBeforeRender = () => { s.rotation.y = performance.now() / 900; }; b.head.add(s);
    if (typeof glowMat === 'function') { const gs = new THREE.Sprite(glowMat(0xffd060, 0.5)); gs.scale.setScalar(0.7); gs.position.copy(s.position); b.head.add(gs); } },
  // 圍巾：繞脖子一圈，前面垂兩條
  scarf(b, th, o, c1, c2) { if (!b.chest) return; const m = skMat(c1 === undefined ? th.cols[0] : c1), f = skMat(c2 === undefined ? th.cols[1] : c2), y = o.sy === undefined ? 0.2 : o.sy;
    const r = mk(SK_SCARF_GEO, m, 0, y, 0.02); r.rotation.x = Math.PI / 2; b.chest.add(r);
    // scarfFlow：圍巾尾巴改成會飄的（見下面的 skScarf），這裡只做繞脖子那一圈
    if (o.scarfFlow) return;
    for (const [x, rz, len] of [[0.16, 0.12, 0.38], [0.03, -0.08, 0.3]]) { const t = mk(GEO.box, m, x, y - 0.06 - len / 2, 0.4, 0.13, len, 0.05); t.rotation.z = rz; b.chest.add(t);
      b.chest.add(mk(GEO.box, f, x - Math.sin(rz) * len / 2, y - 0.06 - len, 0.4, 0.14, 0.05, 0.06)); } },
  // 聖誕老人的白絨圍領
  fur(b, th, o) { if (!b.chest) return; const r = mk(new THREE.TorusGeometry(0.38, 0.12, 8, 26), SK_FUR(), 0, o.sy === undefined ? 0.2 : o.sy, 0.02); r.rotation.x = Math.PI / 2; b.chest.add(r);
    const btn = skMat(0xffd24a, 0.3); for (let i = 0; i < 3; i++) b.chest.add(mk(GEO.sph, btn, 0, 0.02 - i * 0.14, 0.42, 0.045, 0.045, 0.03)); },
  // 拐杖糖圍巾：一圈紅白相間的珠子
  stripe(b, th, o) { if (!b.chest) return; const a = skMat(th.cols[0]), w = SK_FUR(), y = o.sy === undefined ? 0.2 : o.sy;
    for (let i = 0; i < 20; i++) { const q = i / 20 * Math.PI * 2; b.chest.add(mk(GEO.sph, i % 2 ? w : a, Math.cos(q) * 0.38, y, Math.sin(q) * 0.38 + 0.02, 0.11, 0.11, 0.11)); }
    for (let i = 0; i < 5; i++) b.chest.add(mk(GEO.sph, i % 2 ? w : a, 0.16 + i * 0.005, y - 0.12 - i * 0.09, 0.4, 0.085, 0.085, 0.085)); },
  // 馴鹿的鈴鐺項圈
  bell(b, th, o) { if (!b.chest) return; const y = o.sy === undefined ? 0.2 : o.sy, r = mk(SK_SCARF_GEO, skMat(0xc01820, 0.2), 0, y, 0.02); r.rotation.x = Math.PI / 2; b.chest.add(r);
    const gold = M(0xffd040, 0x7a5000, { metalness: 0.7, roughness: 0.3 }); b.chest.add(mk(GEO.sph, gold, 0, y - 0.15, 0.46, 0.12, 0.12, 0.12), mk(GEO.cone, gold, 0, y - 0.05, 0.46, 0.1, 0.13, 0.1)); },
  // 馴鹿的紅鼻子（會發光）
  nose(b, th, o) { if (!b.head) return; b.head.add(mk(GEO.sph, M(0xff2020, 0xc00000, { roughness: 0.3 }), 0, o.ny === undefined ? 0.5 : o.ny, o.nz === undefined ? 0.5 : o.nz, 0.1, 0.1, 0.1)); },
  // 斗笠上積了一層雪（九雨）：照斗笠的位置疊一個白色的錐面
  snowcap(b, th, o) { if (!b.head) return; const g = new THREE.Group(), m = M(0xf4faff, 0x506070, { roughness: 0.9 }); g.position.set(0, 0.5, 0.02); g.rotation.x = 0.13;
    g.add(mk(new THREE.ConeGeometry(1, 1, 30), m, 0, 0.6 * 0.62 + 0.035, 0, 1.22 * 0.78, 0.6 * 0.78, 1.22 * 0.78));
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; g.add(mk(GEO.sph, m, Math.sin(a) * 0.96, 0.15, Math.cos(a) * 0.96, 0.16, 0.06, 0.12)); }
    b.head.add(g); },
};
// 頭上的配件（帽子、花圈、鹿角）要把原本的 KayKit 帽子拿掉，不然會疊在一起
const SK_HEADGEAR = { hat: 1, wreath: 1, antler: 1 };
// hide＝頭上高過這個高度的原本零件（頭盔的羽飾、髮髻）先藏起來，免得從帽子裡穿出來；cape＝加一件披風（原本是盔甲或灰色衣服的英雄）
// 披風一律用會飄的那種（looks2.js 的 lkCape）：本來就有披風的英雄換成這套的顏色，cape＝本來沒有、聖誕造型才加的
// w＝白衣服換成的顏色；dk＝黑色的布換成的顏色；capeC／capeLin＝披風外面／裡面的顏色（不填：外面主題色、裡面暗一點；聖誕老人主題裡面是白絨）
// capeD＝披風的大小另外指定（len／w0／w1／arc／wrap，見 looks2.js 的 LOOK_CAPE）；scarfFlow＝圍巾的兩條尾巴從後頸往後飄
// keepH＝不換色的色相範圍（膚色、皮革；預設 8～60，衣服本來是黃色、土黃的英雄要縮小）；map＝指定的顏色直接換掉；snowcap＝斗笠積雪；hair＝加一頭長髮（顏色）
const SK_PARTS = {
  knight: { hide: 1.02, cape: 1 }, duqu: { cape: 1, capeC: 0xe0a828, capeLin: 0xf4eee6, capeD: { len: 1.75, w0: 0.5, w1: 1.0, arc: 0.55, wrap: 0.8 }, scarfFlow: 1 }, barrett: { cape: 1 }, monk: { cape: 1, capeC: 0xe0a020, capeLin: 0xf4eee6 },
  mage: { capeC: 0xe0a828, capeLin: 0xf0d890 },
  paladin: { cape: 1, w: 0xc8202e, capeC: 0xc8202e }, jiuyu: { cape: 1, w: 0x6fa8e8, capeC: 0x9a7a40, capeLin: 0xf4eee6, snowcap: 1 },
  ninja: { cols: [0x8cc4f0, 0xeaf6ff, 0x9fd0ff], dk: 0x1c4c7c }, noel: { hide: 1.06 },
  necro: { hide: 1.0, hy: 0.84, cols: [0x26357a, 0xffd24a, 0xa8d0f0], capeC: 0x26357a, capeLin: 0xf4eee6, hair: 0x1e1f20 },
  engineer: { keepH: [8, 38], map: [[165, 220, 0, 1, 0x2a8a3a]] }, taoist: { keepH: [8, 38], capeLin: 0xf4eee6 },
  ragnar: { cols: [0x24305e, 0xf4eee6, 0x9fc8ee], map: [[345, 45, 0, 0.45, 0x24305e], [185, 240, 0.45, 1, 0xa8b0b8]], ex: [[0x8e2412, 0xd8a848], [0x9fb0bd, 0x9fb0bd], [0x4a5863, 0x4a5863]], hy: 1.1, hs: 0.85 },
};
const SK_CAPE_DEF = { len: 1.4, w0: 0.34, w1: 0.58, top: 'neck' };
// 脖子上有一圈東西（圍巾、白絨圍領、珠子、鈴鐺項圈）：披風掛遠一點、肩上少包一點，才不會穿過去
const SK_NECK = { scarf: 1, fur: 1, stripe: 1, bell: 1 };
const _heroModelSK = heroModel;
heroModel = function (key) {
  if (!skinOn(key) || !HERO_LOOK[key]) return _heroModelSK(key);
  const th = skTheme(key), look = HERO_LOOK[key], o = Object.assign({}, SK_PARTS[key], XMAS[key]), hat = th.acc.some(a => SK_HEADGEAR[a]);
  HERO_LOOK[key] = Object.assign({}, look, { skin: 'xmas_' + key, recolor: Object.assign({}, look.recolor || { hue: 0 }, { xmas: th }),
    // 有加聖誕披風的，原本的披風也要拿掉，不然兩件疊在一起
    show: (look.show || []).filter(n => !(hat && /Hat|Helmet|Hood/.test(n)) && !(o.cape && /Cape/.test(n))) });
  let c; const f = SKCTX; SKCTX = null;
  try { c = _heroModelSK(key); } finally { HERO_LOOK[key] = look; SKCTX = f; }
  // 身上的零件（頭髮、腰帶、布帶……）也換成這套的顏色；膚色、皮革、金色不動
  const done = new Map();
  c.root.traverse(m => { if (m.isSkinnedMesh || !m.material || Array.isArray(m.material) || m.material.map || !m.material.color) return;
    let n = done.get(m.material); if (!n) { n = m.material.clone(); const c0 = n.color.getHex(); n.color.setHex(skCol(th, c0, true)); if (n.emissive && n.emissive.getHex()) n.emissive.setHex(th.w && skChroma(c0) < 0.12 && n.color.getHex() !== c0 ? new THREE.Color(th.w).multiplyScalar(0.12).getHex() : skCol(th, n.emissive.getHex(), true)); n.userData = Object.assign({}, n.userData, { skd: true }); done.set(m.material, n); }
    m.material = n; });
  // 用零件實際的範圍判斷（飄動的羽飾、布條原點在脖子，但會往上長）
  if (o.hide && hat && c.bones.head) { c.root.updateMatrixWorld(true); const hd = c.bones.head, hy = hd.getWorldPosition(new THREE.Vector3()).y, hs = hd.getWorldScale(new THREE.Vector3()).y || 1, bx = new THREE.Box3();
    for (const m of hd.children.slice()) if (!m.isBone && m.visible && (bx.setFromObject(m).max.y - hy) / hs > o.hide) m.visible = false; }
  for (const a of th.acc.concat(o.snowcap ? ['snowcap'] : [])) try { SKA[a](c.bones, th, o); } catch (e) { console.error(e); }
  // 加的長髮：後面那片換成會飄的（樣子跟瑟蓮的一樣）
  if (o.hair !== undefined && typeof lkLongHair === 'function') try { lkLongHair(c.bones, o.hair); c.skHair = { col: lkTex(o.hair), mat: { roughness: 0.5, metalness: 0 }, at: [0, 0.5, -0.44], len: 1.45, w0: 0.36, w1: 0.22, t0: 0.1, t1: 0.05, arc: 0.06 }; } catch (e) { console.error(e); }
  const lc = typeof LOOK_CAPE !== 'undefined' && LOOK_CAPE[key];
  if (lc || o.cape) { const col = o.capeC === undefined ? th.cols[0] : o.capeC; c.skCape = { d: Object.assign({}, lc || SK_CAPE_DEF, th.acc.some(a => SK_NECK[a]) ? { back: 0.5, wrap: 0.45 } : {}, o.capeD || {}, { col, lin: o.capeLin !== undefined ? o.capeLin : th.pop === 'gift' ? 0xf4eee6 : new THREE.Color(col).multiplyScalar(0.55).getHex() }) }; }
  // 會飄的圍巾尾巴：兩條扁扁的布，從後頸往後飄、蓋在披風外面
  if (o.scarfFlow) { const v = new THREE.Color(th.cols[0]).multiplyScalar(0.5); c.skScarf = { col: v.getHex(), em: v.clone().multiplyScalar(0.12).getHex(), mat: { roughness: 0.6 }, at: [0, 0, -0.3], len: 1.3, w0: 0.15, w1: 0.17, t0: 0.05, t1: 0.04, arc: 0.5, row: [2, 0.75], hv: [0.6, 0, 0.3, 0.3, 0.3] }; }
  c.skTh = th; return c;
};
// 諾艾爾穿聖誕造型時，木偶蘭斯也換成糖果裝：身體和罩袍是紅白斜條紋（照位置畫在身上，動起來條紋跟著身體走），羽飾紅白相間
const skStripeMat = (base, a, b, K) => { const m = base.clone(); m.map = null; m.color.set(0xffffff); m.onBeforeCompile = sh => { sh.uniforms.sA = { value: new THREE.Color(a) }; sh.uniforms.sB = { value: new THREE.Color(b) };
    sh.vertexShader = 'varying vec3 vSkP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSkP = position;');
    sh.fragmentShader = 'uniform vec3 sA; uniform vec3 sB; varying vec3 vSkP;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(sA, sB, step(0.5, fract((vSkP.x + vSkP.y * 0.8 + vSkP.z * 0.3) * ' + K.toFixed(2) + ')));'); };
  m.customProgramCacheKey = () => 'skStripe' + K; m.needsUpdate = true; return m; };
if (typeof npPuppetModel === 'function') {
  const _npPuppetSK = npPuppetModel;
  npPuppetModel = function () { const c = _npPuppetSK(); if (!skinOn('noel')) return c;
    const red = 0xc01428, white = 0xf4eee6, redM = M(0x8a1018, 0x180204, { roughness: 0.6 });
    c.root.traverse(m => { if (m.isSkinnedMesh) m.material = skStripeMat(m.material, red, white, 4.5); });
    if (c.bones.chest) { const sm = skStripeMat(M(0xffffff, 0, { roughness: 0.6 }), red, white, 3); for (const m of c.bones.chest.children) if (m.material === redM) m.material = sm; }
    if (c.bones.head) { let i = 0; const w = M(white, 0x202020, { roughness: 0.6 }); for (const m of c.bones.head.children) if (m.material === redM && i++ % 2) m.material = w; }
    return c; };
}
// 弓手傀儡也一樣：身體紅白斜條紋，綠尖帽換成紅色
if (typeof nbModel === 'function') {
  const _nbModelSK = nbModel;
  nbModel = function () { const c = _nbModelSK(); if (!skinOn('noel')) return c;
    c.root.traverse(m => { if (m.isSkinnedMesh) m.material = skStripeMat(m.material, 0xc01428, 0xf4eee6, 4.5); });
    if (c.bones.head) { const green = M(0x2e6a32, 0x081a0a, { roughness: 0.6 }), red = M(0xc01428, 0x200204, { roughness: 0.6 }); for (const m of c.bones.head.children) if (m.material === green) m.material = red; }
    return c; };
}
// 會飄的披風：穿聖誕造型時換成上面那件（顏色不同就整件重做）；本來沒有披風的英雄另外每格更新
if (typeof lkCape === 'function') {
  const _lkCapeSK = lkCape;
  lkCape = function (h, dt, d) { const s = h.char && h.char.skCape; if (s && typeof LOOK_CAPE !== 'undefined' && d === LOOK_CAPE[h.key]) d = s.d;
    if (h.lkCape && h.lkCape.d0 && h.lkCape.d0 !== d) lkCapeFree(h); _lkCapeSK(h, dt, d); if (h.lkCape) h.lkCape.d0 = d; };
  const _updateSKC = update;
  update = function (dt) { _updateSKC(dt); for (const h of G.heroes) { if (!h.mesh || (typeof LOOK_CAPE !== 'undefined' && LOOK_CAPE[h.key])) continue; const s = h.char && h.char.skCape;
    if (s) lkCape(h, dt, s.d); else if (h.lkCape) lkCapeFree(h); }
    for (const h of G.heroes) { if (!h.mesh) continue; const sc = h.char && h.char.skScarf; if (sc) lkHairSlot(h, dt, sc, 'lkScarf'); else if (h.lkScarf) lkHairSlotFree(h, 'lkScarf'); } };
}

// ---------- 招式特效換色 ----------
// SKCTX＝{ th: 主題, all: 連實體零件也換色, mid: 開始時的材質編號 }。
//   出招（doCast）期間 all=true：特效、召喚物、機關、巨鯨……全部換色
//   英雄與召喚物自己每一格的更新（普攻、被動、升級的光柱）只換發光特效的顏色（all=false），蓋防禦塔之類的不受影響
// 跟倒影一樣，之後才發生的事（特效的更新與收尾、飛行物命中、掛在別人身上的狀態、延遲觸發）也帶著同一個旗標。
let SKCTX = null;
const skMid = () => { const m = new THREE.Material(); const id = m.id; m.dispose(); return id; };
const skWith = (ctx, fn) => fn && function () { const o = SKCTX; SKCTX = ctx; try { return fn.apply(this, arguments); } finally { SKCTX = o; } };
const skThOf = u => { u = RAW(u); return u && ((u.char && u.char.skTh) || (u.owner && u.owner.char && u.owner.char.skTh)) || null; };
const _fxMatSK = fxMat;
fxMat = function (color, op, map) { if (!SKCTX || color === undefined || color === null) return _fxMatSK.apply(this, arguments);
  const m = _fxMatSK(skCol(SKCTX.th, color), op, map); m.userData.skd = true; return m; };
const _glowMatSK = glowMat;
glowMat = function (color, op) { if (!SKCTX || color === undefined || color === null) return _glowMatSK.apply(this, arguments);
  const m = _glowMatSK(skCol(SKCTX.th, color), op); m.userData.skd = true; return m; };
const _MSK = M;
M = function (c, e, opt) { if (!SKCTX || !SKCTX.all) return _MSK(c, e, opt); const m = _MSK(skCol(SKCTX.th, c), e ? skCol(SKCTX.th, e) : e, opt); m.userData.skd = true; return m; };
const _flashSK = flash;
flash = function (x, z, color) { if (SKCTX && color !== undefined) arguments[2] = skCol(SKCTX.th, color); return _flashSK.apply(this, arguments); };
// 掛上場景的東西：這次新建的材質直接改色，共用的先複製一份再改
function skTint(obj) {
  const ctx = SKCTX; if (!ctx || !obj.traverse) return;
  obj.traverse(o => {
    if (o.isLight) { if (o.color) o.color.setHex(skCol(ctx.th, o.color.getHex())); return; }
    if (o.isSkinnedMesh || o.isBone) return; let m = o.material; if (!m || Array.isArray(m) || !m.color || !m.userData || m.userData.skd) return;
    if (!ctx.all && !m.userData.fx) return;
    if (m.id < ctx.mid) { m = o.material = m.clone(); m.userData = Object.assign({}, m.userData); }
    m.color.setHex(skCol(ctx.th, m.color.getHex())); if (m.emissive && m.emissive.getHex()) m.emissive.setHex(skCol(ctx.th, m.emissive.getHex()));
    m.userData.skd = true;
  });
}
const _objAddSK = THREE.Object3D.prototype.add;
THREE.Object3D.prototype.add = function (o) { if (SKCTX && o && o.isObject3D && arguments.length === 1) { try { skTint(o); } catch (e) {} } return _objAddSK.apply(this, arguments); };
const _addFxSK = addFx;
addFx = function (obj, dur, update, onEnd) { if (!SKCTX) return _addFxSK.apply(this, arguments); const c = SKCTX; return _addFxSK(obj, dur, skWith(c, update), skWith(c, onEnd)); };
const _spawnProjSK = spawnProj;
spawnProj = function (o) { if (SKCTX && o) { if (o.onHit) o.onHit = skWith(SKCTX, o.onHit); if (o.onArrive) o.onArrive = skWith(SKCTX, o.onArrive); } return _spawnProjSK.apply(this, arguments); };
const _addBuffSK = addBuff;
addBuff = function (u, b) { if (SKCTX && b && !b.skW) { b.skW = true; for (const k of ['tick', 'start', 'end', 'onBlock', 'onEnemyDeath']) if (typeof b[k] === 'function') b[k] = skWith(SKCTX, b[k]); } return _addBuffSK.apply(this, arguments); };
const _setTimeoutSK = window.setTimeout;
window.setTimeout = function (fn) { if (SKCTX && typeof fn === 'function') arguments[0] = skWith(SKCTX, fn); return _setTimeoutSK.apply(window, arguments); };
const _updateUnitSK = updateUnit;
updateUnit = function (u, dt) { const th = (u.kind === 'hero' || u.kind === 'summon') && skThOf(u); if (!th || SKCTX) return _updateUnitSK.apply(this, arguments);
  SKCTX = { th, all: false, mid: SK_FRAME_MID }; try { return _updateUnitSK.apply(this, arguments); } finally { SKCTX = null; } };
// 每一格記一次「目前的材質編號」，英雄更新期間新建的材質（編號比它大）才可以直接改色
let SK_FRAME_MID = skMid();
const _syncMeshesSK = syncMeshes;
syncMeshes = function () { SK_FRAME_MID = skMid(); return _syncMeshesSK.apply(this, arguments); };
const _doCastSK = doCast;
doCast = function (h, slot, sk, L, x, z) {
  const th = skThOf(h); if (!th) return _doCastSK.apply(this, arguments);
  const o = SKCTX; SKCTX = { th, all: true, mid: skMid() };
  try { return _doCastSK.apply(this, arguments); } finally { SKCTX = o; try { skPop(RAW(h), th, !!sk.ult, x, z); } catch (e) { console.error(e); } }
};
// 只建一次、之後複製來用的模型（巨鯨）：原型不能被染色
if (typeof rgWhaleModel === 'function') { const _rgWhaleModelSK = rgWhaleModel; rgWhaleModel = function () { const f = SKCTX; SKCTX = null; try { return _rgWhaleModelSK(); } finally { SKCTX = f; } }; }

// ---------- 出招時蹦出來的小禮物 ----------
const SK_FLAKE_TEX = canvasTex(128, 128, (c, w) => { const m = w / 2; c.translate(m, m); c.strokeStyle = '#fff'; c.lineCap = 'round'; c.shadowColor = '#bfe8ff'; c.shadowBlur = 8; c.lineWidth = 7;
  for (let i = 0; i < 6; i++) { c.save(); c.rotate(i * Math.PI / 3); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -52); c.moveTo(0, -30); c.lineTo(-14, -42); c.moveTo(0, -30); c.lineTo(14, -42); c.stroke(); c.restore(); } });
const SK_CANE_TEX = canvasTex(64, 64, (c, w) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, w); c.fillStyle = '#e8203a'; for (let i = -2; i < 4; i++) { c.beginPath(); c.moveTo(i * 22, 0); c.lineTo(i * 22 + 11, 0); c.lineTo(i * 22 + 11 + 32, w); c.lineTo(i * 22 + 32, w); c.fill(); } });
const SK_POP = {
  gift(th, i) { const g = new THREE.Group(), box = skMat([th.cols[0], 0x2fbf5a, 0x3a7cff, 0xffd24a][i % 4], 0.2), rib = skMat(i % 4 === 3 ? 0xe02030 : 0xffe080, 0.3);
    g.add(mk(GEO.box, box, 0, 0, 0, 0.36, 0.3, 0.36), mk(GEO.box, rib, 0, 0, 0, 0.38, 0.31, 0.07), mk(GEO.box, rib, 0, 0, 0, 0.07, 0.31, 0.38), mk(GEO.sph, rib, 0, 0.18, 0, 0.08, 0.06, 0.08)); return g; },
  ball(th, i) { const g = new THREE.Group(), c = [0xe02030, 0xffc93a, 0x3a7cff, 0xd040ff][i % 4]; g.add(mk(GEO.sph, M(c, new THREE.Color(c).multiplyScalar(0.3).getHex(), { metalness: 0.6, roughness: 0.2 }), 0, 0, 0, 0.17, 0.17, 0.17), mk(GEO.cyl8, M(0xffd040, 0x604000, { metalness: 0.7 }), 0, 0.18, 0, 0.05, 0.06, 0.05)); return g; },
  flake() { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: SK_FLAKE_TEX, color: 0xffffff, transparent: true, depthWrite: false })); s.material.userData.fx = true; s.scale.setScalar(0.42); return s; },
  cane() { const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ map: SK_CANE_TEX, roughness: 0.4 }); m.userData.fx = true;
    g.add(mk(GEO.cyl8, m, 0, -0.1, 0, 0.05, 0.42, 0.05)); const hk = mk(new THREE.TorusGeometry(0.1, 0.05, 6, 12, Math.PI), m, -0.1, 0.11, 0); hk.geometry.userData.fx = true; g.add(hk); return g; },
  star() { return mk(SK_STAR_GEO, M(0xffd040, 0x8a5a00, { metalness: 0.6, roughness: 0.3 }), 0, 0, 0, 0.16, 0.16, 0.16); },
  bell() { const g = new THREE.Group(), gold = M(0xffd040, 0x7a5000, { metalness: 0.7, roughness: 0.3 }); g.add(mk(GEO.cone, gold, 0, 0.04, 0, 0.13, 0.2, 0.13), mk(GEO.sph, gold, 0, -0.06, 0, 0.13, 0.08, 0.13), mk(GEO.sph, skMat(0xe02030, 0.3), 0, 0.17, 0, 0.05, 0.05, 0.05)); return g; },
};
const SKPOP = { n: 5, ult: 9, snow: 34, snowR: 6, snowT: 2.6 };
function skPop(h, th, ult, x, z) {
  if (!h || !h.alive || FX.length > 220 || (typeof FX_DIM !== 'undefined' && FX_DIM.v < 0.3)) return;
  const mk1 = SK_POP[th.pop], n = ult ? SKPOP.ult : SKPOP.n;
  for (let i = 0; i < n; i++) { const o = mk1(th, i), a = Math.random() * Math.PI * 2, sp = rand(2.5, 4.5), v = V3(Math.cos(a) * sp, rand(5, 8), Math.sin(a) * sp), w = V3(rand(-6, 6), rand(-6, 6), rand(-6, 6)), y0 = (h.height || 2.6) * 0.7;
    const sc = o.scale.clone(); o.userData.noGlow = true;
    addFx(o, rand(0.9, 1.3), (f, k, dt) => { if (!dt) { o.position.set(h.x, y0, h.z); return; } o.position.addScaledVector(v, dt); v.y -= 16 * dt; if (o.position.y < 0.2) { o.position.y = 0.2; v.y = Math.abs(v.y) * 0.35; v.x *= 0.6; v.z *= 0.6; }
      if (!o.isSprite) { o.rotation.x += w.x * dt; o.rotation.y += w.y * dt; o.rotation.z += w.z * dt; } const s = k > 0.75 ? (1 - k) / 0.25 : 1; o.scale.copy(sc).multiplyScalar(Math.max(0.01, s)); }); }
  if (typeof glowMat === 'function') fxGlow(h.x, (h.height || 2.6) * 0.7, h.z, th.cols[0], 2.2, 0.35, 0.6);
  // 大招：落點下一陣雪（雪花從天上飄下來）
  if (ult && x !== undefined && isFinite(x)) for (let i = 0; i < SKPOP.snow; i++) { const s = SK_POP.flake(), r = Math.sqrt(Math.random()) * SKPOP.snowR, a = Math.random() * Math.PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, y0 = rand(6, 11), sw = rand(0, 6), dl = rand(0, 0.8);
    s.scale.setScalar(rand(0.3, 0.55)); const s0 = s.scale.x;
    addFx(s, SKPOP.snowT, (f, k) => { const t = Math.max(0, k * SKPOP.snowT - dl), q = t / (SKPOP.snowT - dl); s.position.set(px + Math.sin(sw + t * 2) * 0.4, Math.max(0.15, y0 * (1 - q)), pz + Math.cos(sw + t * 1.7) * 0.4);
      s.material.opacity = t <= 0 ? 0 : q > 0.8 ? (1 - q) * 5 : 1; s.material.rotation = sw + t; s.scale.setScalar(s0); }); }
}

// ---------- 一局結束：依成績給點數 ----------
const _startGameSK = startGame;
startGame = function () { G.skPaid = 0; G.skGot = 0; return _startGameSK.apply(this, arguments); };
function skEarn() {
  if (window.__sim || !G.diffKey || !SKIN.k[G.diffKey] || !G.player) return null;
  const clear = !!(G.won || G.clearedMain), main = clear ? 30 : Math.max(0, Math.min(30, G.wave - 1)), endl = G.endless ? Math.max(0, G.wave - 1 - 30) : 0;
  let mvp = false; try { const a = stAwards(teamData()); mvp = a.mvp === G.heroes.indexOf(G.player); } catch (e) {}
  const K = SKIN.k[G.diffKey], total = Math.round(K * (main + (clear ? SKIN.clear : 0) + endl * SKIN.endless + (mvp ? SKIN.mvp : 0)));
  const got = Math.max(0, total - (G.skPaid || 0)); G.skPaid = Math.max(G.skPaid || 0, total);
  if (got) { LS.set('sj_skpt', skPts() + got); G.skGot = (G.skGot || 0) + got; }
  return { got, all: G.skGot || got, K, main, endl, clear, mvp };
}
const _showResultSK = showResult;
showResult = function () {
  const r = _showResultSK.apply(this, arguments); let e = null; try { e = skEarn(); } catch (er) { console.error(er); }
  const P = $('overP'), b = P && P.querySelector('#goEndless,#endRun,#seeRank'); if (!e || !b) return r;
  const parts = [TR`${e.main} 波`]; if (e.clear) parts.push(TR`通關 ${SKIN.clear}`); if (e.mvp) parts.push(TR`MVP ${SKIN.mvp}`); if (e.endl) parts.push(TR`無限模式 ${e.endl} 波 × ${SKIN.endless}`);
  const have = skPts(), left = HERO_KEYS.filter(k => XMAS[k] && !skOwn(k)).length, d = document.createElement('div'); d.className = 'skEarn';
  d.innerHTML = TR`<b>🎁 造型點數 +${e.all}</b><span>（${parts.join('＋')}）× 難度係數 ${e.K}</span><em>現有 ${have} 點${have >= SKIN.price && left ? TR('，可以到主選單的「造型商店」兌換聖誕造型！') : TR`，一套聖誕造型 ${SKIN.price} 點`}</em>`;
  b.parentNode.parentNode.insertBefore(d, b.parentNode);
  return r;
};

// ---------- 造型商店 ----------
const SHOP = { sel: null, demo: false };
const skArt = k => SKIN_ART.skins.includes(k) ? `assets/skins/${k}_xmas.jpg` : `assets/still/${k}.jpg`;
// 新畫的立繪人物在右邊三分之一；還沒有立繪的用劇照，照劇照裡人物的位置裁
const skFX = k => SKIN_ART.skins.includes(k) ? 72 : Math.round(((window.STILL_FX || {})[k] || 0.6) * 100);
function skOpen(sel) {
  let el = $('skShop'); if (!el) { el = document.createElement('div'); el.id = 'skShop'; document.body.appendChild(el); }
  SHOP.sel = sel || SHOP.sel || HERO_KEYS.find(k => XMAS[k]); skDraw(); el.classList.add('on');
}
function skClose() { const el = $('skShop'); if (el) el.classList.remove('on'); }
function skDraw() {
  const el = $('skShop'); if (!el) return; const own = skOwnAll(), on = LS.get('sj_skon', {}), pts = skPts(), k = SHOP.sel, x = XMAS[k], th = SK_THEME[x.t], d = HEROES[k];
  const card = h => { const X = XMAS[h]; if (!X) return ''; const st = on[h] && own[h] ? TR('穿著中') : own[h] ? TR('已擁有') : `✦ ${SKIN.price}`;
    return `<div class="skc${h === k ? ' on' : ''}${own[h] ? ' own' : ''}${on[h] && own[h] ? ' wear' : ''}" data-k="${h}"><div class="ski" style="background-image:url(${skArt(h)});background-position:${skFX(h)}% 30%"></div><b>${X.n}</b><small>${heroName(h)}</small><em>${st}</em></div>`; };
  const mine = own[k], wear = mine && on[k], can = pts >= SKIN.price;
  const btn = mine ? (wear ? TR('<button class="gbtn" data-a="off">換回原本的造型</button>') : TR('<button class="gbtn gold" data-a="on">穿上</button>'))
    : `<button class="gbtn gold${can ? '' : ' dis'}" data-a="buy">${TR`兌換（✦ ${SKIN.price} 點）`}</button>`;
  const row = (dk, nm) => { const K = SKIN.k[dk]; return `<tr><td>${nm}</td><td>× ${K}</td><td>${Math.round(K * (30 + SKIN.clear))}～${Math.round(K * (30 + SKIN.clear + SKIN.mvp))}</td></tr>`; };
  el.innerHTML = TR`<div class="skt"><h2>🎄 造型商店</h2><span class="skp">✦ <b>${pts}</b> 點</span><button class="gbtn" data-a="x">關閉</button></div>
    <div class="skb"><div class="skl">${HERO_KEYS.map(card).join('')}</div>
    <div class="skr"><div class="skbig" style="background-image:url(${skArt(k)});background-position:${skFX(k)}% 30%">${SKIN_ART.skins.includes(k) ? '' : TR('<i>聖誕立繪製作中（先放原本的劇照）</i>')}<div class="skn"><small>${d.name}</small><b>${x.n}</b><span>${th.n}主題</span></div></div>
      <p class="skd">${x.d}</p>
      <ul class="skf"><li>人物：衣服換成${th.n}的配色，戴上聖誕配件</li><li>招式：所有特效換成${th.n}的顏色，出招時蹦出小禮物，大招落點下一陣雪</li><li>穿上之後，這位英雄不論是你玩或電腦隊友玩，都會穿這套</li></ul>
      <div class="skbtn"><button class="gbtn" data-a="demo">▶ 預覽（技能展示）</button>${btn}</div>
      <details class="skhow"><summary>點數怎麼來？</summary><p>每一局結束時依成績發放：<b>難度係數 ×（撐過的波數＋通關 ${SKIN.clear}＋MVP ${SKIN.mvp}）</b>，無限模式每多撐一波算 ${SKIN.endless} 波。一套聖誕造型 ${SKIN.price} 點。</p>
      <table><tr><th>難度</th><th>係數</th><th>通關一場約得</th></tr>${row('normal', DIFF.normal.name)}${row('hard', DIFF.hard.name)}${row('hell', DIFF.hell.name)}${row('abyss', DIFF.abyss.name)}${row('drama', DIFF.drama.name)}</table></details>
    </div></div>`;
}
document.addEventListener('click', e => {
  const el = $('skShop'); if (!el || !el.classList.contains('on') || !el.contains(e.target)) return;
  const c = e.target.closest('.skc'); if (c) { SHOP.sel = c.dataset.k; skDraw(); sfx('ui_click'); return; }
  const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, k = SHOP.sel;
  if (a === 'x') { skClose(); return; }
  if (a === 'buy') { if (skOwn(k)) return; const p = skPts(); if (p < SKIN.price) { skToast(TR`點數不夠：還差 ${SKIN.price - p} 點`); return; }
    LS.set('sj_skpt', p - SKIN.price); const o = skOwnAll(); o[k] = 1; LS.set('sj_skown', o); const w = LS.get('sj_skon', {}); w[k] = 1; LS.set('sj_skon', w); sfx('lvl'); skDraw(); skToast(TR`兌換成功！已經幫${heroName(k)}穿上「${XMAS[k].n}」`); skCarousel(); return; }
  if (a === 'on' || a === 'off') { const w = LS.get('sj_skon', {}); if (a === 'on') w[k] = 1; else delete w[k]; LS.set('sj_skon', w); sfx('ui_pick'); skDraw(); return; }
  if (a === 'demo') skDemo(k);
});
addEventListener('keydown', e => { const el = $('skShop'); if (e.key === 'Escape' && el && el.classList.contains('on')) { e.preventDefault(); skClose(); } });
function skToast(t) { const el = $('skShop'); if (!el) return; let m = el.querySelector('.sktoast'); if (!m) { m = document.createElement('div'); m.className = 'sktoast'; el.appendChild(m); }
  m.textContent = t; m.classList.remove('on'); void m.offsetWidth; m.classList.add('on'); }

// ---------- 預覽：沿用技能展示，按「返回」回到商店 ----------
function skDemo(k) {
  if (!ASSETS_READY) return; skClose(); SHOP.demo = true; DEMO.skin = true; DEMO.sig = false; DEMO.aw = false;
  $('title').style.display = 'none'; document.body.classList.add('galdemo'); demoStart(k);
}
const _demoStartSK = demoStart;
demoStart = function (key) { if (!SHOP.demo) DEMO.skin = skinOn(key) || (LS.get('sj_skon', {})[key] && skOwn(key)); return _demoStartSK.apply(this, arguments); };
const _demoEndSK = demoEnd;
demoEnd = function (pickIt) {
  if (!SHOP.demo) return _demoEndSK.apply(this, arguments);
  SHOP.demo = false; const k = DEMO.key; _demoEndSK.call(this, false); document.body.classList.remove('galdemo');
  const t = $('title'); t.style.display = 'flex'; t.style.opacity = '1'; skOpen(k);
};
const _demoPanelSK = demoPanel;
demoPanel = function () { const r = _demoPanelSK.apply(this, arguments); const w = document.querySelector('#demoP .dsw'), x = XMAS[DEMO.key];
  if (w && x) w.insertAdjacentHTML('beforeend', `<button data-a="skin" class="${DEMO.skin ? 'on' : ''}" title="${x.n}"><i></i>${TR('🎄 聖誕造型')}</button>`);
  return r; };
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('#demoP [data-a="skin"]'); if (!b) return; e.stopPropagation(); DEMO.skin = !DEMO.skin; demoPanel(); demoSetup(); sfx('ui_click'); }, true);

// ---------- 主選單：造型商店按鈕＋英雄輪播圖 ----------
(function () {
  const g = $('tGal') || $('tRank'); if (!g) return; const b = document.createElement('button'); b.id = 'tSkin'; b.textContent = TR('造型商店'); g.parentNode.insertBefore(b, g.nextSibling);
  b.onclick = () => { try { initAudio(); } catch (e) {} if (FS.auto) FS.enter(); skOpen(); };
})();
// 輪播：英雄的輪播圖＋已經兌換的聖誕立繪，每張停 CAR.hold 秒、交叉淡入，慢慢推近
const CAR = { hold: 7, fade: 1.6, list: [], i: -1, timer: 0 };
function skCarousel() {
  const t = $('title'); if (!t) return; const own = skOwnAll();
  CAR.list = [{ src: 'assets/title_h.jpg', pos: 'center' }].concat(SKIN_ART.carousel.map(k => ({ k, src: `assets/carousel/${k}.jpg` })).concat(SKIN_ART.skins.filter(k => own[k]).map(k => ({ k, src: `assets/skins/${k}_xmas.jpg`, sk: 1 }))));
  let el = $('tCar'); if (!CAR.list.length) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'tCar'; el.innerHTML = '<div class="tcs"></div><div class="tcs"></div><div class="tcn"></div>'; t.insertBefore(el, t.firstChild); }
  if (!CAR.timer) { skCarNext(); CAR.timer = setInterval(() => { if (t.style.display !== 'none') skCarNext(); }, CAR.hold * 1000); }
}
function skCarNext() {
  const el = $('tCar'); if (!el || !CAR.list.length) return; CAR.i = (CAR.i + 1) % CAR.list.length; const s = CAR.list[CAR.i], L = el.querySelectorAll('.tcs'), on = L[CAR.i % 2], off = L[(CAR.i + 1) % 2];
  // 新的一張疊在上面淡入，舊的那張留在底下不動，等新的完全蓋住才收掉（不然兩張同時半透明，會透出底下的封面）
  on.style.backgroundImage = `url(${s.src})`; on.style.backgroundPosition = s.pos || ''; on.classList.remove('on'); void on.offsetWidth; on.classList.add('on', 'top'); off.classList.remove('top');
  clearTimeout(CAR.offT); CAR.offT = setTimeout(() => off.classList.remove('on'), CAR.fade * 1000 + 100);
  const n = el.querySelector('.tcn'); n.innerHTML = s.k ? `<small>${HEROES[s.k].name.split('·')[0]}</small><b>${heroName(s.k)}</b>${s.sk ? `<span>🎄 ${XMAS[s.k].n}</span>` : ''}` : ''; n.classList.remove('on'); void n.offsetWidth; n.classList.add('on');
}
skCarousel();

(function () {
  const css = document.createElement('style');
  css.textContent = `
  #title>#tCar{position:absolute;inset:0;z-index:-1;overflow:hidden;pointer-events:none}
  #tCar .tcs{position:absolute;inset:0;z-index:0;background:72% center/cover no-repeat;opacity:0;transition:opacity ${CAR.fade}s ease}#tCar .tcs.top{z-index:1}
  #tCar .tcs.on{opacity:1;animation:tcZoom ${CAR.hold + CAR.fade}s linear forwards}
  @keyframes tcZoom{from{transform:scale(1.02)}to{transform:scale(1.1)}}
  #tCar .tcn{position:absolute;left:3vw;bottom:4vh;z-index:2;opacity:0;font-family:"DFKai-SB","標楷體","KaiTi",serif;text-shadow:0 2px 6px #000;color:#f6e6c0}
  #tCar .tcn.on{animation:tcName ${CAR.hold}s ease forwards}
  @keyframes tcName{0%{opacity:0;transform:translateY(10px)}12%,85%{opacity:1;transform:none}100%{opacity:0}}
  #tCar .tcn small{display:block;font-size:14px;letter-spacing:.3em;color:#d8c08a}#tCar .tcn b{font-size:30px;letter-spacing:.2em}#tCar .tcn span{display:block;font-size:14px;color:#ffb0b0}
  #skShop{position:fixed;inset:0;z-index:60;display:none;flex-direction:column;background:radial-gradient(ellipse at 50% 0,#3a1414,#100606 70%);color:#f2e4c8}
  #skShop.on{display:flex}
  #skShop::before{content:"";position:absolute;inset:0;pointer-events:none;background-image:radial-gradient(2px 2px at 20% 30%,#fff8,transparent),radial-gradient(2px 2px at 70% 20%,#fff6,transparent),radial-gradient(3px 3px at 40% 70%,#fff5,transparent),radial-gradient(2px 2px at 85% 60%,#fff7,transparent),radial-gradient(2px 2px at 10% 80%,#fff5,transparent);background-size:300px 300px;animation:skSnow 18s linear infinite;opacity:.6}
  @keyframes skSnow{to{background-position:0 300px}}
  #skShop .skt{position:relative;display:flex;align-items:center;gap:14px;padding:10px 18px;border-bottom:2px solid #8a2a2a;background:rgba(30,8,8,.9)}
  #skShop .skt h2{margin:0;flex:1;font-family:"DFKai-SB","標楷體","KaiTi",serif;color:#ffd76a;letter-spacing:.2em;font-size:26px}
  #skShop .skp{font-size:18px;color:#ffe9a0;background:rgba(80,20,20,.7);border:1px solid #c9a050;border-radius:16px;padding:4px 14px}#skShop .skp b{font-size:22px;color:#fff}
  #skShop .skb{position:relative;flex:1;min-height:0;display:flex;gap:16px;padding:14px 18px}
  #skShop .skl{flex:1;min-width:0;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:10px;align-content:start;grid-auto-rows:max-content;padding-right:4px}
  #skShop .skc{position:relative;border:2px solid #5a2a20;border-radius:10px;background:rgba(40,14,10,.8);cursor:pointer;overflow:hidden;padding-bottom:6px;text-align:center;transition:transform .15s,border-color .15s}
  #skShop .skc:hover{transform:translateY(-2px);border-color:#c9a050}#skShop .skc.on{border-color:#ffd76a;box-shadow:0 0 14px rgba(255,200,90,.5)}
  #skShop .ski{height:78px;flex:none;background:center/cover no-repeat;filter:saturate(.75) brightness(.8)}#skShop .skc.own .ski{filter:none}
  #skShop .skc b{display:block;margin-top:5px;font-size:14px;color:#ffe6b0}#skShop .skc small{display:block;font-size:12px;color:#c8b090}
  #skShop .skc em{display:inline-block;margin-top:3px;font-style:normal;font-size:12px;padding:1px 8px;border-radius:9px;background:#5a1a14;color:#ffd76a}
  #skShop .skc.own em{background:#1f5a2a;color:#c8ffd0}#skShop .skc.wear em{background:#c0861e;color:#fff}
  #skShop .skr{width:min(46%,560px);overflow:auto;display:flex;flex-direction:column;gap:10px}
  #skShop .skbig{position:relative;aspect-ratio:16/9;border:2px solid #c9a050;border-radius:10px;background:center/cover no-repeat #200a08;overflow:hidden;flex:none}
  #skShop .skbig i{position:absolute;right:8px;top:8px;font-style:normal;font-size:12px;background:rgba(0,0,0,.6);padding:2px 8px;border-radius:8px;color:#e8d8b0}
  #skShop .skn{position:absolute;left:0;right:0;bottom:0;padding:24px 14px 10px;background:linear-gradient(transparent,rgba(10,2,2,.9));font-family:"DFKai-SB","標楷體","KaiTi",serif}
  #skShop .skn small{display:block;color:#d8c08a;font-size:14px}#skShop .skn b{font-size:30px;color:#ffe6a0;letter-spacing:.15em}#skShop .skn span{margin-left:10px;font-size:14px;color:#ffb0b0}
  #skShop .skd{margin:0;font-size:15px;line-height:1.7}
  #skShop .skf{margin:0;padding-left:20px;font-size:13px;line-height:1.8;color:#d8c8a8}
  #skShop .skbtn{display:flex;gap:10px;flex-wrap:wrap}#skShop .skbtn .gbtn{font-size:16px;padding:8px 18px}#skShop .gbtn.dis{opacity:.5}
  #skShop .skhow{font-size:13px;color:#d8c8a8;background:rgba(40,14,10,.6);border:1px solid #5a2a20;border-radius:8px;padding:6px 10px}#skShop .skhow summary{cursor:pointer;color:#ffd76a}
  #skShop .skhow table{border-collapse:collapse;margin-top:6px}#skShop .skhow td,#skShop .skhow th{padding:2px 12px;border-bottom:1px solid #4a2018;text-align:left}
  #skShop .sktoast{position:absolute;left:50%;top:70px;transform:translateX(-50%);background:rgba(20,6,4,.95);border:2px solid #ffd76a;border-radius:10px;padding:8px 20px;font-size:16px;opacity:0;pointer-events:none}
  #skShop .sktoast.on{animation:skToast 2.6s ease forwards}@keyframes skToast{0%{opacity:0;transform:translate(-50%,-8px)}10%,80%{opacity:1;transform:translate(-50%,0)}100%{opacity:0}}
  #overP .skEarn{margin:12px auto 0;max-width:640px;padding:8px 14px;border:1px solid #c9a050;border-radius:10px;background:linear-gradient(90deg,rgba(120,20,20,.5),rgba(20,80,40,.4));display:flex;flex-wrap:wrap;gap:4px 10px;align-items:baseline;justify-content:center}
  #overP .skEarn b{color:#ffe08a;font-size:18px}#overP .skEarn span{color:#e8d8b8;font-size:13px}#overP .skEarn em{font-style:normal;color:#c8ffd0;font-size:13px}
  body.mobile #skShop .skt{padding:6px 10px}body.mobile #skShop .skt h2{font-size:20px}body.mobile #skShop .skb{padding:8px 10px;gap:10px}
  body.mobile #skShop .skl{grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:6px}body.mobile #skShop .ski{height:52px}body.mobile #skShop .skc b{font-size:12px}
  body.mobile #skShop .skr{width:52%}body.mobile #skShop .skn b{font-size:22px}body.mobile #skShop .skd{font-size:13px}body.mobile #skShop .skf{display:none}
  @media (orientation:portrait){#skShop .skb{flex-direction:column}#skShop .skr{width:auto}}`;
  document.head.appendChild(css);
})();
