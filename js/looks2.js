'use strict';
// ================= 舊英雄造型加強（改版「芳華引墨」）=================
// 這個檔案要在 hero18.js 之後、ui.js 之前載入。
// 只動最早的 12 位（騎士到天師）；雙劍傳說之後加入的伊格尼斯、獨缺敗、拉格納、九雨照使用者指示先不動。
// 原本這些英雄的造型只有「底模換色＋幾樣配件」，跟新做的蘿賽塔、蘇硯比起來單薄。這裡不動他們原本的特徵（帽子、武器、顏色），
// 只是往上加：蓋住底模共用的皮帶、肩甲、披風、滾邊、寶石、會飄的布帶。每位英雄一段，寫在 LOOK2；會飄的布帶寫在 LOOK_RIB。
// 顏色寫得比看到的深：畫面輸出時會再提亮一次。
const LK = {
  mat: (c, e, o) => M(c, e || 0, Object.assign({ roughness: 0.6 }, o || {})), metal: (c, e) => M(c, e || 0, { metalness: 0.8, roughness: 0.28 }),
  ring(p, mat, x, y, z, r, t) { const m = mk(GEO.torus, mat, x, y, z, r, r, t || 0.6); m.rotation.x = Math.PI / 2; p.add(m); return m; },
  // 束腰：蓋住底模的皮帶與腰包。上下各一道邊，正中一顆寶石
  sash(b, mat, trim, gem, k) { const h = b.hips || b.spine; if (h) rsWaist(h, mat, trim, gem, k); },   // k：腰比較細的底模用小一號的
  // 肩甲：兩層，可以加一根角
  pads(b, mat, trim, spike) { for (const s of ['l', 'r']) { const a = b['upperarm' + s]; if (!a) continue; a.add(mk(GEO.sph, mat, 0, 0.03, 0, 0.3, 0.12, 0.3), mk(GEO.sph, mat, 0, 0.1, 0, 0.24, 0.11, 0.24)); LK.ring(a, trim, 0, 0.01, 0, 0.29, 0.5); if (spike) { const c = mk(GEO.cone6, spike, 0, 0.28, 0, 0.06, 0.3, 0.06); a.add(c); } } },
  bracers(b, mat, trim) { for (const s of ['l', 'r']) { const a = b['lowerarm' + s]; if (!a) continue; a.add(mk(GEO.cyl8, mat, 0, 0.12, 0, 0.125, 0.24, 0.125)); LK.ring(a, trim, 0, 0.02, 0, 0.125, 0.6); LK.ring(a, trim, 0, 0.23, 0, 0.125, 0.6); } },
  // 寬袖
  sleeves(b, mat, hemMat) { for (const s of ['l', 'r']) { const a = b['lowerarm' + s]; if (!a) continue; a.add(mk(new THREE.CylinderGeometry(0.28, 0.13, 0.46, 12, 1, true), mat, 0, 0.25, 0, 1, 1, 1), mk(new THREE.CylinderGeometry(0.3, 0.26, 0.1, 12, 1, true), hemMat, 0, 0.45, 0, 1, 1, 1)); } },
  // 披風：罩住背後，從肩膀垂到 len
  cape(b, mat, lining, len, trim) { if (!b.chest) return; const L = len || 1.4; b.chest.add(mk(new THREE.CylinderGeometry(0.44, 0.8, L, 14, 1, true, Math.PI * 0.62, Math.PI * 0.76), mat, 0, 0.36 - L / 2, -0.1, 1, 1, 1)); if (lining) b.chest.add(mk(new THREE.CylinderGeometry(0.43, 0.78, L - 0.02, 14, 1, true, Math.PI * 0.64, Math.PI * 0.72), lining, 0, 0.36 - L / 2, -0.08, 1, 1, 1));
    if (trim) { const t = mk(new THREE.TorusGeometry(0.8, 0.022, 6, 18, Math.PI * 0.76), trim, 0, 0.36 - L, -0.1, 1, 1, 1); t.rotation.set(Math.PI / 2, 0, Math.PI * 1.12); b.chest.add(t); } },
  // 下襬：一圈張開的裙／袍
  skirt(b, mat, y, r, h, trim, open) { const p = b.hips || b.spine; if (!p) return; const g = open ? new THREE.CylinderGeometry(0.56, 1, 1, 20, 1, true, 0.42, Math.PI * 2 - 0.84) : new THREE.CylinderGeometry(0.56, 1, 1, 20, 1, true); p.add(mk(g, mat, 0, y, 0, r, h, r)); if (trim) LK.ring(p, trim, 0, y - h / 2, 0, r, 0.3); },
  // 甲裙：一圈垂下來的甲片
  tassets(b, mat, trim, n, noBack) { const p = b.hips || b.spine; if (!p) return; for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * 6.283; if (noBack && Math.cos(a) < -0.3) continue; const pv = new THREE.Group(); pv.rotation.y = a; const pl = mk(GEO.box, mat, 0, -0.14, 0.5, 2.6 / n, 0.36, 0.04), ed = mk(GEO.box, trim, 0, -0.31, 0.505, 2.7 / n, 0.04, 0.045); pl.rotation.x = ed.rotation.x = -0.22; pv.add(pl, ed); p.add(pv); } },
  emblem(b, mat, y, r, z) { if (!b.chest) return; const m = mk(GEO.cyl, mat, 0, y === undefined ? 0.2 : y, z || 0.36, r || 0.16, 0.035, r || 0.16); m.rotation.x = Math.PI / 2; b.chest.add(m); return m; },
  collar(b, mat, y, r) { if (b.chest) LK.ring(b.chest, mat, 0, y === undefined ? 0.48 : y, 0, r || 0.3, 0.7); },
  glow(p, col, size, x, y, z, op) { if (typeof glowMat !== 'function') return; const s = new THREE.Sprite(glowMat(col, op || 0.6)); s.scale.setScalar(size); s.position.set(x, y, z); p.add(s); },
  beads(p, mat, n, r, y, z, sag) { for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * (2.6 / n); p.add(mk(GEO.sphLow, mat, Math.sin(a) * r, y - (sag || 0.12) * Math.cos(a), z + r * 1.15 * Math.cos(a), 0.045, 0.045, 0.045)); } },
};
for (const k of ['mat']) void k;
const DS = m => { m.side = THREE.DoubleSide; return m; };
const LOOK2 = {
  // 鐵壁騎士：鎧甲滾金邊、盔上一束藍纓、胸前獅徽、甲裙
  knight(b) { const gold = LK.metal(0xa87a14, 0x281800), steel = LK.metal(0x7a8490), blue = DS(LK.mat(0x0c2a6a, 0x020818)), red = LK.mat(0x8a0a0a);
    LK.pads(b, steel, gold, gold); LK.bracers(b, steel, gold); LK.tassets(b, steel, gold, 8, true); LK.sash(b, steel, gold, LK.mat(0x1840c0, 0x0a2060, { roughness: 0.2 }), true); LK.collar(b, gold); const e = LK.emblem(b, gold, 0.2, 0.17); if (e) b.chest.add(mk(GEO.octa, red, 0, 0.2, 0.39, 0.07, 0.09, 0.03));
    if (b.head) { b.head.add(mk(GEO.cyl8, gold, 0, 1.2, -0.05, 0.05, 0.14, 0.05)); for (let i = 0; i < 5; i++) hairTube(b, blue, t => [(i - 2) * 0.04 * (1 + 2 * t), 1.3 + 0.25 * Math.sin(t * Math.PI) - 0.75 * t * t, -0.05 - 0.8 * t], 0.06, 0.02, 8); } },
  // 風語劍仙：玉冠、雲紋披肩、白色束腰與玉佩、寬袖
  sword(b, c) { const white = DS(LK.mat(0xb8c8d8, 0x101820)), jade = LK.mat(0x2a9a84, 0x0a3428, { roughness: 0.25 }), silver = LK.metal(0x9aa6b4, 0x14181c), blue = DS(LK.mat(0x1a4a9a, 0x040c20));
    LK.sash(b, white, silver, jade); LK.sleeves(b, white, blue); LK.skirt(b, blue, -0.16, 0.7, 0.6, silver, true); LK.skirt(b, white, -0.27, 0.72, 0.8);
    for (const s of ['l', 'r']) { const a = b['upperarm' + s]; if (a) { a.add(mk(GEO.sph, white, 0, 0.04, 0, 0.27, 0.1, 0.27)); LK.ring(a, silver, 0, 0.0, 0, 0.26, 0.5); } }
    if (b.head) { b.head.add(mk(GEO.taper, silver, 0, 0.99, -0.26, 0.1, 0.12, 0.1), mk(GEO.octa, jade, 0, 0.99, -0.15, 0.035, 0.05, 0.025)); const pin = mk(GEO.cyl8, jade, 0, 0.99, -0.26, 0.016, 0.5, 0.016); pin.rotation.z = Math.PI / 2; b.head.add(pin); }   // 玉冠：貼在頭頂後方、馬尾根部（原本放太高，整個浮在頭上）
    const h = b.hips; if (h) h.add(mk(GEO.cyl8, jade, 0.3, -0.06, 0.42, 0.07, 0.02, 0.07), mk(GEO.box, white, 0.3, -0.26, 0.42, 0.02, 0.3, 0.02)); if (b.handslotr) { const sw = new THREE.Group(); sw.position.set(0, 0.033, 0);   // 風語劍：細長的冰藍劍身、中間一道血槽，劍格是一對往後掠的銀翼，玉劍首，淺藍長穗
      const ice = M(0x6ac8f0, 0x1a6a9a, { metalness: 0.5, roughness: 0.12, transparent: true, opacity: 0.92 }), edge = M(0xd8f4ff, 0x4aa8d0, { metalness: 0.6, roughness: 0.1 }), wrap = LK.mat(0x14305a), tas = LK.mat(0x6ab8e8, 0x102838);
      sw.add(mk(GEO.cyl8, wrap, 0, -0.12, 0, 0.028, 0.34, 0.028), mk(GEO.octa, jade, 0, -0.33, 0, 0.05, 0.07, 0.05), mk(GEO.sphLow, silver, 0, 0.08, 0, 0.06, 0.045, 0.045));
      for (const sd of [-1, 1]) { const w1 = mk(GEO.cone6, silver, sd * 0.13, 0.05, 0, 0.035, 0.26, 0.018); w1.rotation.z = -sd * 1.95; const w2 = mk(GEO.cone6, silver, sd * 0.1, 0.0, 0, 0.026, 0.18, 0.014); w2.rotation.z = -sd * 2.3; sw.add(w1, w2); }
      sw.add(mk(GEO.box, ice, 0, 0.84, 0, 0.075, 1.46, 0.02), mk(GEO.box, edge, 0, 0.8, 0, 0.016, 1.3, 0.026), mk(GEO.cone6, ice, 0, 1.66, 0, 0.0375, 0.2, 0.01));
      { const tm = new THREE.Object3D(); tm.position.set(0, -0.37, 0); sw.add(tm); if (c) c.lkTassel = tm; sw.add(mk(GEO.sphLow, tas, 0, -0.39, 0, 0.03, 0.03, 0.03)); }   // 劍穗掛在這裡（會自然垂下來的那種，見 LOOK_RIB）
      LK.glow(sw, 0x7fdcff, 0.9, 0, 0.9, 0, 0.35); LK.glow(sw, 0xbff0ff, 0.5, 0, 1.6, 0, 0.5); b.handslotr.add(sw); } },
  // 星紋術士：帽上星月、鑲金短披肩、星紋長裙、法杖發光
  mage(b) { const gold = LK.metal(0xb89020, 0x302000), purple = DS(LK.mat(0x2a1458, 0x08041a)), deep = DS(LK.mat(0x140a30)), star = LK.mat(0xf0d060, 0x806010, { roughness: 0.3 });
    LK.sash(b, purple, gold, LK.mat(0x60c0ff, 0x2060a0, { roughness: 0.2 })); LK.skirt(b, deep, -0.27, 0.74, 0.8, gold); LK.skirt(b, purple, -0.1, 0.62, 0.46); LK.sleeves(b, purple, gold); LK.collar(b, gold, 0.46, 0.32);
    for (const sd of ['l', 'r']) { const a = b['upperarm' + sd]; if (a) { a.add(mk(GEO.sph, purple, 0, 0.04, 0, 0.26, 0.1, 0.26)); LK.ring(a, gold, 0, 0.0, 0, 0.25, 0.5); a.add(mk(GEO.octa, star, 0, 0.14, 0, 0.045, 0.06, 0.045)); } }
    if (b.chest) b.chest.add(mk(GEO.octa, star, 0, 0.3, 0.36, 0.06, 0.08, 0.03));
    if (b.head) { for (const [x, y, z, s] of [[0.42, 0.98, 0.3, 0.07], [-0.36, 1.1, 0.26, 0.05], [0.1, 1.5, 0.1, 0.06], [-0.2, 1.32, -0.3, 0.05]]) b.head.add(mk(GEO.octa, star, x, y, z, s, s * 1.4, s * 0.5)); const moon = mk(new THREE.TorusGeometry(0.12, 0.035, 6, 14, Math.PI * 1.3), star, 0, 1.2, 0.36, 1, 1, 1); moon.rotation.z = 0.9; b.head.add(moon); }
    if (b.handslotr) LK.glow(b.handslotr, 0xb388ff, 1.0, 0, 1.2, 0, 0.5); },
  // 靈狐巫女：巫女服——白色寬袖滾紅邊、紅色袴裙、背後大蝴蝶結、金鈴
  fox(b) { const white = DS(LK.mat(0xd0c8c0, 0x181410)), red = DS(LK.mat(0x8a0a12, 0x200204)), gold = LK.metal(0xb89020, 0x302000);
    LK.skirt(b, red, -0.27, 0.74, 0.8, gold); LK.sash(b, red, gold, null); LK.sleeves(b, white, red); LK.collar(b, red, 0.46, 0.3);
    const h = b.hips; if (h) { const bow = new THREE.Group(); bow.position.set(0, 0.24, -0.46); for (const s of [-1, 1]) { const w = mk(GEO.sph, red, s * 0.28, 0.04, 0, 0.28, 0.18, 0.07); w.rotation.z = s * 0.35; bow.add(w); } bow.add(mk(GEO.sphLow, gold, 0, 0, 0.03, 0.08, 0.08, 0.08)); h.add(bow); for (const s of [-1, 1]) h.add(mk(GEO.sphLow, gold, s * 0.2, 0.02, 0.5, 0.06, 0.06, 0.06)); }
    if (b.head) { for (const s of [-1, 1]) { b.head.add(mk(GEO.sphLow, gold, s * 0.46, 0.5, 0.2, 0.055, 0.055, 0.055), mk(GEO.box, red, s * 0.46, 0.34, 0.2, 0.03, 0.26, 0.012)); } } },
  // 狂戰士：獸骨項鍊、帶角的毛皮肩甲、骷髏腰扣、皮甲裙
  berserk(b) { const fur = LK.mat(0x2a1a0e, 0, { roughness: 1 }), bone = LK.mat(0xb8b098), leather = DS(LK.mat(0x24140a, 0, { roughness: 0.9 })), iron = LK.metal(0x3a3e44);
    LK.pads(b, fur, iron, bone); LK.bracers(b, leather, iron); LK.tassets(b, leather, iron, 7); LK.sash(b, leather, iron, null);
    if (b.chest) LK.beads(b.chest, bone, 9, 0.3, 0.34, 0.02, 0.16); const h = b.hips; if (h) h.add(mk(GEO.sph, bone, 0, 0.2, 0.5, 0.1, 0.11, 0.07), mk(GEO.sphLow, LK.mat(0x100808), -0.035, 0.22, 0.56, 0.025, 0.03, 0.015), mk(GEO.sphLow, LK.mat(0x100808), 0.035, 0.22, 0.56, 0.025, 0.03, 0.015));
    },
  // 翠影遊俠：葉形披風、羽飾、皮肩甲、藤紋束腰
  ranger(b) { const green = DS(LK.mat(0x0e3a1a, 0x021006)), leaf = DS(LK.mat(0x1a5a24, 0x04180a)), leather = LK.mat(0x2a1a0c, 0, { roughness: 0.9 }), gold = LK.metal(0x9a7a1a, 0x201400), fe = LK.mat(0xd8d2c0);
    { const hp = b.hips || b.spine; if (hp) { hp.add(mk(GEO.cyl, leather, 0, 0.1, 0, 0.44, 0.09, 0.4), mk(GEO.octa, LK.mat(0x2aa050, 0x0a4020, { roughness: 0.25 }), 0, 0.1, 0.41, 0.05, 0.06, 0.03)); } }   // 細腰帶（大束腰會把拉弓的手臂埋住）
    const a = b.upperarml; if (a) { a.add(mk(GEO.sph, leather, 0, 0.04, 0, 0.28, 0.12, 0.28)); LK.ring(a, gold, 0, 0.0, 0, 0.27, 0.5); }
    const h = b.hips; if (h) for (let i = 0; i < 7; i++) { const pv = new THREE.Group(); pv.rotation.y = (i + 0.5) / 7 * 6.283; const lf = mk(GEO.sph, i & 1 ? leaf : green, 0, -0.12, 0.46, 0.17, 0.035, 0.3); lf.rotation.x = 1.0; pv.add(lf); h.add(pv); }
    if (b.head) for (const [x, r] of [[0.36, -0.5], [0.44, -0.9]]) { const f = mk(GEO.cone6, fe, x, 0.98, -0.2, 0.045, 0.5, 0.012); f.rotation.set(-0.5, 0, r); b.head.add(f); } },
  // 影舞者：護額、單肩甲、腰後的苦無、手臂纏帶
  ninja(b) { const iron = LK.metal(0x2a2e36), dark = LK.mat(0x08060e, 0, { roughness: 0.85 }), red = LK.mat(0x7a0810), purple = DS(LK.mat(0x1a0a30));
    LK.sash(b, dark, iron, LK.mat(0xa01020, 0x500810, { roughness: 0.2 }), 0.9); LK.bracers(b, dark, red); const a = b.upperarmr; if (a) { a.add(mk(GEO.sph, iron, 0, 0.04, 0, 0.3, 0.12, 0.3), mk(GEO.sph, iron, 0, 0.11, 0, 0.23, 0.1, 0.23), mk(GEO.cone6, iron, 0, 0.26, 0, 0.05, 0.22, 0.05)); }
    if (b.head) b.head.add(mk(GEO.box, iron, 0, 0.8, 0.46, 0.4, 0.13, 0.04), mk(GEO.octa, red, 0, 0.8, 0.49, 0.035, 0.045, 0.015));
    const h = b.hips; if (h) for (const sd of [-1, 1]) { const k = mk(GEO.cone6, iron, sd * 0.2, 0.3, -0.4, 0.03, 0.22, 0.012); k.rotation.z = sd * 0.5 + Math.PI; h.add(k); } },   // 腰後交叉插兩把苦無（原本掛在大腿兩側的苦無套和下襬會被腿穿過去，拿掉了）
  // 伏魔武僧：斜披的袈裟、大顆佛珠、金臂環、腦後一輪佛光
  monk(b) { const saffron = DS(LK.mat(0x6a2c06, 0x140600)), deep = DS(LK.mat(0x3c1004)), gold = LK.metal(0xb89020, 0x302000), wood = LK.mat(0x3a1c0a, 0, { roughness: 0.5 });
    LK.sash(b, deep, gold, null); LK.skirt(b, saffron, -0.06, 0.53, 0.34, null, true);   // 短短一圈、前面開衩，腿看得到 if (b.chest) { const k = mk(GEO.box, saffron, 0, 0.16, 0.0, 0.26, 1.0, 0.82); k.rotation.z = 0.7; b.chest.add(k); const e = mk(GEO.box, gold, -0.02, 0.18, 0.0, 0.03, 1.0, 0.84); e.rotation.z = 0.7; b.chest.add(e); for (let i = 0; i < 11; i++) { const a = (i - 5) * 0.3; b.chest.add(mk(GEO.sphLow, wood, Math.sin(a) * 0.36, 0.3 - 0.24 * Math.cos(a), 0.06 + 0.38 * Math.cos(a), 0.07, 0.07, 0.07)); } }
    for (const s of ['l', 'r']) { const a = b['upperarm' + s]; if (a) { LK.ring(a, gold, 0, -0.12, 0, 0.17, 1.4); LK.ring(a, gold, 0, -0.2, 0, 0.165, 1.2); } }
    if (b.head) { const halo = mk(new THREE.TorusGeometry(0.62, 0.03, 6, 32), LK.mat(0xffd860, 0xa07010, { roughness: 0.3 }), 0, 0.62, -0.42, 1, 1, 1); halo.castShadow = false; b.head.add(halo); LK.glow(b.head, 0xffc850, 1.8, 0, 0.62, -0.62, 0.3); } },   // 佛光不投影（不然後腦會被它的影子蓋出一塊暗的），光暈往後放一點、不貼著後腦
  // 咒魂師：骨飾肩甲、破碎的長袍、鎖鏈腰帶、飄在身邊的鬼火
  necro(b) { const robe = DS(LK.mat(0x0a2014, 0x020804)), deep = DS(LK.mat(0x06100a)), bone = LK.mat(0xb8b098), violet = LK.mat(0x5020a0, 0x2a1060, { roughness: 0.25 }), iron = LK.metal(0x2a2e34);
    LK.sash(b, deep, iron, violet); LK.skirt(b, deep, -0.27, 0.82, 0.8); LK.skirt(b, robe, -0.12, 0.66, 0.5, null, true); LK.sleeves(b, robe, deep); LK.pads(b, deep, bone, bone);   // 內層長袍拉到快貼地、下襬放寬：跑步時腳才不會從前面戳出來；長袖與骨飾肩甲
    if (b.chest) { b.chest.add(mk(GEO.sph, bone, 0, 0.24, 0.36, 0.1, 0.11, 0.06), mk(GEO.sphLow, deep, -0.035, 0.26, 0.41, 0.025, 0.03, 0.015), mk(GEO.sphLow, deep, 0.035, 0.26, 0.41, 0.025, 0.03, 0.015)); for (const [x, y, z] of [[0.75, 0.5, 0.1], [-0.7, 0.2, 0.3], [0.5, -0.1, -0.5]]) { b.chest.add(mk(GEO.sphLow, LK.mat(0x40ff90, 0x20c060), x, y, z, 0.07, 0.09, 0.07)); LK.glow(b.chest, 0x40ff90, 0.7, x, y, z, 0.6); } }
    const h = b.hips; if (h) for (let i = 0; i < 9; i++) { const pv = new THREE.Group(); pv.rotation.y = i / 9 * 6.283; const st = mk(GEO.cone6, i & 1 ? robe : deep, 0, -0.74, 0.76, 0.14, 0.3, 0.03); st.rotation.x = Math.PI - 0.25; pv.add(st); h.add(pv); } },
  // 聖光守護者：金肩甲、白金戰袍、甲裙、光環更亮
  paladin(b) { const gold = LK.metal(0xb89020, 0x382400), white = DS(LK.mat(0xc8c4b4, 0x181610)), blue = DS(LK.mat(0x1a3a8a, 0x040c20)), gem = LK.mat(0x40a0ff, 0x1050a0, { roughness: 0.2 });
    LK.pads(b, gold, white, gold); LK.bracers(b, white, gold); LK.sash(b, white, gold, gem, true); LK.tassets(b, white, gold, 8, true); LK.collar(b, gold);   // 不加披風：會把背後的翅膀蓋住
    if (b.chest) { const t = mk(GEO.box, white, 0, -0.5, 0.42, 0.3, 0.7, 0.02); b.chest.add(t, mk(GEO.box, gold, 0, -0.5, 0.435, 0.06, 0.4, 0.02), mk(GEO.box, gold, 0, -0.42, 0.435, 0.2, 0.06, 0.02)); LK.emblem(b, gold, 0.22, 0.15); b.chest.add(mk(GEO.octa, gem, 0, 0.22, 0.39, 0.06, 0.08, 0.03)); }
    if (b.head) LK.glow(b.head, 0xffe890, 1.6, 0, 1.25, 0, 0.35);
    lkLongHair(b, 0xe4bf90); },
  // 機關宗師：黃銅齒輪肩甲、工具腰帶、護手、圍巾
  engineer(b) { const brass = LK.metal(0xa87a1c, 0x281800), leather = LK.mat(0x24140a, 0, { roughness: 0.9 }), teal = DS(LK.mat(0x0a4a50, 0x021418)), steel = LK.metal(0x5a6068);
    LK.sash(b, leather, brass, LK.mat(0x20c0d0, 0x0a6070, { roughness: 0.2 })); LK.bracers(b, leather, brass); LK.skirt(b, teal, -0.1, 0.58, 0.4, brass, true);
    const gear = (p, x, y, z, r) => { const g = new THREE.Group(); g.position.set(x, y, z); g.add(mk(GEO.cyl, brass, 0, 0, 0, r, 0.05, r)); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; g.add(mk(GEO.box, brass, Math.sin(a) * r, 0, Math.cos(a) * r, r * 0.3, 0.05, r * 0.3)); } p.add(g); return g; };
    for (const s of ['l', 'r']) { const a = b['upperarm' + s]; if (a) { a.add(mk(GEO.sph, leather, 0, 0.04, 0, 0.28, 0.12, 0.28)); gear(a, 0, 0.14, 0, 0.17); } }
    const h = b.hips; if (h) { for (const [x, len] of [[-0.3, 0.26], [-0.18, 0.2], [0.26, 0.24]]) h.add(mk(GEO.cyl8, steel, x, -0.04 - len / 2, 0.46, 0.025, len, 0.025), mk(GEO.box, leather, x, 0.02, 0.47, 0.07, 0.1, 0.04)); }
    if (b.chest) { gear(b.chest, 0.16, 0.2, 0.36, 0.1).rotation.x = Math.PI / 2; LK.collar(b, teal, 0.44, 0.33); } },
  // 雷法天師：道袍下襬、胸前太極、腰間符籙、寬袖
  taoist(b, c) { const robe = DS(LK.mat(0x2a2408, 0x0a0800)), dark = DS(LK.mat(0x0c0c10)), gold = LK.metal(0xa88a1c, 0x282000), paper = LK.mat(0xb8a040, 0x201800), red = LK.mat(0x8a100a);
    LK.sash(b, dark, gold, null); LK.skirt(b, dark, -0.27, 0.74, 0.8, gold); LK.skirt(b, robe, -0.12, 0.64, 0.5, null, true); LK.sleeves(b, robe, dark);
    const e = LK.emblem(b, LK.mat(0xc8c4b4), 0.2, 0.17); if (e && b.chest) { b.chest.add(mk(GEO.sph, dark, 0.0, 0.2, 0.375, 0.165, 0.165, 0.01)); const y = mk(GEO.sph, LK.mat(0xc8c4b4), 0, 0.2, 0.38, 0.165, 0.165, 0.01); y.scale.x = 0.083; y.position.x = -0.083; b.chest.add(mk(GEO.sphLow, LK.mat(0xc8c4b4), 0.0, 0.285, 0.39, 0.04, 0.04, 0.01), mk(GEO.sphLow, dark, 0.0, 0.115, 0.392, 0.04, 0.04, 0.01)); LK.ring(b.chest, gold, 0, 0.2, 0.37, 0.17, 0.4).rotation.x = 0; }
    if (b.handslotr) { const sw = new THREE.Group(); sw.position.set(0, 0.033, 0);   // 桃木劍：木頭劍身上刻朱砂符文與北斗七星，八卦劍格，劍首繫銅錢與紅穗；劍尖一點雷光
      const wood = LK.mat(0x6a3a16, 0x100600, { roughness: 0.55 }), woodD = LK.mat(0x3a1c08, 0, { roughness: 0.6 }), cin = LK.mat(0xc01810, 0x601008, { roughness: 0.4 }), coin = LK.metal(0x9a7a1a, 0x201400), star = LK.mat(0xffe070, 0xa07010, { roughness: 0.3 });
      sw.add(mk(GEO.cyl8, woodD, 0, -0.12, 0, 0.032, 0.34, 0.032), mk(GEO.sphLow, woodD, 0, -0.31, 0, 0.045, 0.04, 0.045)); const gd = mk(new THREE.CylinderGeometry(1, 1, 1, 8), wood, 0, 0.08, 0, 0.13, 0.06, 0.13); gd.rotation.x = Math.PI / 2; sw.add(gd, mk(GEO.sphLow, LK.mat(0xd8d2c0), 0, 0.08, 0.035, 0.05, 0.05, 0.01), mk(GEO.sphLow, woodD, 0, 0.08, -0.035, 0.05, 0.05, 0.01));
      sw.add(mk(GEO.box, wood, 0, 0.8, 0, 0.1, 1.36, 0.03), mk(GEO.cone6, wood, 0, 1.57, 0, 0.05, 0.2, 0.015));
      for (let i = 0; i < 5; i++) sw.add(mk(GEO.box, cin, (i & 1 ? 0.012 : -0.012), 0.34 + i * 0.2, 0.017, 0.05 - (i & 1) * 0.02, 0.07, 0.006), mk(GEO.box, cin, 0, 0.42 + i * 0.2, 0.017, 0.012, 0.09, 0.006));   // 朱砂符文
      for (let i = 0; i < 7; i++) sw.add(mk(GEO.sphLow, star, [0.02, -0.02, 0.01, -0.01, 0.025, 0, -0.025][i], 0.3 + i * 0.17, -0.017, 0.013, 0.013, 0.006));   // 另一面：北斗七星
      for (let i = 0; i < 3; i++) { const c1 = mk(GEO.torus, coin, 0, -0.4 - i * 0.075, 0, 0.035, 0.035, 0.5); sw.add(c1); } { const tm = new THREE.Object3D(); tm.position.set(0, -0.62, 0); sw.add(tm); if (c) c.lkTassel = tm; }   // 紅穗掛在銅錢下面（會自然垂下來）
      LK.glow(sw, 0xfff27a, 0.55, 0, 1.6, 0, 0.5); b.handslotr.add(sw); }
    const h = b.hips; if (h) for (const [x, len] of [[-0.32, 0.4], [-0.2, 0.34], [0.22, 0.38], [0.34, 0.3]]) { const t1 = mk(GEO.box, paper, x, -0.1 - len / 2, 0.62, 0.085, len, 0.012), t2 = mk(GEO.box, red, x, -0.1 - len / 2, 0.63, 0.02, len * 0.7, 0.012); t1.rotation.x = t2.rotation.x = -0.4; h.add(t1, t2); } },
};
// 會飄的布帶（跟蘿賽塔的緞帶同一套）：只留給本來就適合的角色——凌雲的衣帶、白綾背後蝴蝶結垂下來的兩條。其他人不硬加
const LOOK_RIB = {
  sword: [{ at: 'waist', side: -1, off: 0.2, col: 0x9fdcff, seg: 0.21, w: 0.11 }, { at: 'waist', side: 1, off: 0.2, col: 0xe8f4ff, seg: 0.21, w: 0.11 },
    { at: 'tassel', side: -1, col: 0x6ab8e8, seg: 0.05, w: 0.035, flare: 0.6 }, { at: 'tassel', side: 1, col: 0xbfe8ff, seg: 0.04, w: 0.03, flare: 0.6 }],   // 後兩條是劍穗
  taoist: [{ at: 'tassel', side: -1, col: 0xc81810, seg: 0.05, w: 0.035, flare: 0.8 }, { at: 'tassel', side: 1, col: 0x9a100a, seg: 0.042, w: 0.03, flare: 0.8 }],
  fox: [{ at: 'waist', side: -1, off: 0.14, y: 1.0, back: 0.42, col: 0xc81828, seg: 0.2, w: 0.13 }, { at: 'waist', side: 1, off: 0.14, y: 1.0, back: 0.42, col: 0xf0ece4, seg: 0.2, w: 0.11 }],
};
// ---------- 披風 ----------
// 有披風的英雄：對局裡把模型上那件硬梆梆的披風藏起來，換成會動的。做法：
//   一串點從肩後掛下來，每一點都有一個「該在的位置」——先往後拱出一個弧度、再往下墜（這就是披風的形狀）；
//   上面的點緊緊跟著身體，越下面跟得越鬆，所以轉身、起跑、停下時下襬會慢半拍甩過去；跑起來整件往後飄；
//   身體當成一根柱子，披風的點只能待在柱子外面、而且只能在背後，所以不會穿過身體或繞到胸前。
// col＝外面的顏色、lin＝裡面的顏色、len＝長度、w0／w1＝肩上與下襬的半寬、arc＝往後拱多少、hide＝模型上原本那件披風的名字
const LOOK_CAPE_ON = true;   // false＝全部改回模型上原本那件硬的披風
const LOOK_CAPE = {
  knight: { col: 0xa81818, lin: 0x5a0c0c, len: 1.5, w0: 0.36, w1: 0.6, hide: 'Knight_Cape' },
  sword: { col: 0x2a62c0, lin: 0xcfe0f4, len: 1.1, w0: 0.3, w1: 0.5, top: 1.38, hide: 'Rogue_Cape' },   // top：她的披風掛得比別人低（從肩胛，不是從後頸）
  mage: { col: 0xa0206a, lin: 0x3a1c78, len: 1.4, w0: 0.34, w1: 0.58, hide: 'Mage_Cape' },
  berserk: { col: 0x4a3626, lin: 0x241810, len: 1.35, w0: 0.4, w1: 0.6, hide: 'Barbarian_Cape' },
  ranger: { col: 0x1c6a34, lin: 0x0e3a1a, len: 1.4, w0: 0.32, w1: 0.56 },
  necro: { col: 0x1a4a6a, lin: 0x143a24, len: 1.5, w0: 0.34, w1: 0.6, hide: 'Mage_Cape' },
  paladin: { col: 0x2f66c8, lin: 0xe0dccc, len: 1.5, w0: 0.34, w1: 0.56, hide: 'Knight_Cape' },
  ignis: { col: 0xc0200c, lin: 0xe87a18, len: 1.5, w0: 0.36, w1: 0.6, hide: 'Knight_Cape' },
  suyan: { col: 0x14151c, lin: 0xcfcabb, len: 1.75, w0: 0.38, w1: 0.68, arc: 0.5 },
  noel: { col: 0x101a3a, lin: 0x5a0a18, len: 1.05, w0: 0.34, w1: 0.56 },
};
// 一頭長髮：頭頂與後腦的髮量、臉旁兩撮鬢髮，背後一片垂到背上的長髮（遊戲裡有 LOOK_HAIR 的英雄，這片會換成會飄的）
// 貼圖上量到的顏色 → 材質要填的顏色（貼圖會先從 sRGB 換算，材質的顏色不會；直接填同一個數字會變淡）
const lkTex = hex => new THREE.Color(hex).convertSRGBToLinear().getHex();
// 顏色（貼圖上量到的）與質感要跟模型貼圖上的頭髮一樣（貼圖材質是 roughness 0.5、metalness 0）
function lkLongHair(b, color) { if (!b.head || typeof hairTube !== 'function') return; const hair = M(lkTex(color), 0, { roughness: 0.5, metalness: 0 });
  b.head.add(mk(GEO.sph, hair, 0, 0.5, -0.12, 0.53, 0.56, 0.5), mk(GEO.sph, hair, 0, 0.28, -0.36, 0.46, 0.42, 0.22));
  const back = mk(GEO.sph, hair, 0, -0.05, -0.46, 0.44, 0.7, 0.13); back.rotation.x = -0.12; back.userData.lkTail = true; b.head.add(back);
  for (const sx of [-1, 1]) hairTube(b, hair, t => [sx * (0.47 - 0.05 * t), 0.66 - 0.75 * t, 0.12 - 0.06 * t + 0.03 * Math.sin(t * 6)], 0.07, 0.03, 10); }
// 披風的網格：直向 LK_CN 節、橫向 LK_CC 格（橫向有弧度，肩上那幾排會往前包住肩膀）
function lkGrid(mat) { const R = LK_CN + 1, C = LK_CC + 1, g = new THREE.BufferGeometry(), I = []; for (let i = 0; i < LK_CN; i++) for (let c = 0; c < LK_CC; c++) { const a = i * C + c, b = a + C; I.push(a, b, a + 1, a + 1, b, b + 1); }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(R * C * 3), 3)); g.setIndex(I); g.userData = { fx: true }; const m = new THREE.Mesh(g, mat); m.frustumCulled = false; return m; }
const LOOK_RIB_GUARD = [{ at: 'tassel', side: -1, col: 0xc01810, seg: 0.055, w: 0.04, flare: 0.8 }, { at: 'tassel', side: 1, col: 0x8a0c0a, seg: 0.045, w: 0.034, flare: 0.8 }, { at: 'tassel', side: 0, col: 0xd83020, seg: 0.035, w: 0.03, flare: 0.8 }];   // 霍征劍上的三條朱紅劍穗
const LOOK_CAPE_GUARD = { col: 0xb01410, lin: 0x5a0808, len: 1.6, w0: 0.38, w1: 0.64, top: 1.75 };
const _lkN = new THREE.Vector3(), LK_CC = 6, LK_CN = 9, _lkP = new THREE.Vector3(), _lkQ = new THREE.Quaternion(), _lkS = new THREE.Vector3(), _lkB = new THREE.Vector3();
function lkCape(h, dt, d) {
  let c = h.lkCape; if (!c) { const cm = col => { const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(col).multiplyScalar(0.55), roughness: 0.85, metalness: 0, side: THREE.DoubleSide }); m.userData.fx = true; return m; };   // 實心、會受光（不是特效那種半透明材質，不然裡外兩層會疊錯）
    c = h.lkCape = { P: [], m: lkGrid(cm(d.col)), m2: lkGrid(cm(d.lin === undefined ? d.col : d.lin)) }; c.m.castShadow = true; scene.add(c.m, c.m2);
    if (d.hide && h.char && h.char.model) h.char.model.traverse(o => { if (o.name === d.hide) o.visible = false; }); }
  // 不在畫面裡也不算（手機省效能）
  const show = h.alive && h.mesh.visible && !(h.char && h.char.model && h.char.model.visible === false) && lkVis(h); c.m.visible = c.m2.visible = show; if (!show) { c.P.length = 0; return; }
  // 身體的方向：背後（水平）、右手邊；肩後的掛點跟著胸口的骨頭（前傾、後仰、跳起來都跟著）
  let fx = Math.sin(h.face + (h.rsSpinA || 0)), fz = Math.cos(h.face + (h.rsSpinA || 0)), bx = -fx, bz = -fz, rx = fz, rz = -fx, jump = h.mesh.position.y || 0, bone = h.char && h.char.bones && h.char.bones.chest;
  // back＝掛點離胸口多遠（脖子上有圍巾的要掛遠一點，不然會穿過圍巾）；top 是 'neck'＝照這個模型脖子的高度掛（每個模型高矮不同）
  let TOP = d.top === undefined ? 'neck' : d.top; const BK = d.back || 0.3;
  if (TOP === 'neck') { const hb = h.char && h.char.bones && h.char.bones.head; TOP = hb ? hb.getWorldPosition(_lkN).y - jump - 0.02 : 1.34; }   // 披風從脖子後面掛下來（頭骨的根部就是脖子；不能再往上，不然會長在後腦勺）
  let ax = h.x + bx * BK, ay = TOP + jump, az = h.z + bz * BK, bcx = h.x, bcz = h.z;
  if (bone) { bone.updateWorldMatrix(true, false); bone.matrixWorld.decompose(_lkP, _lkQ, _lkS);
    // 背後的方向跟著胸口的骨頭（旋風斬這種整個身體轉圈的動作，模型不轉、骨頭在轉）
    _lkN.set(0, 0, 1).applyQuaternion(_lkQ); { const l = Math.hypot(_lkN.x, _lkN.z); if (l > 0.3) { fx = _lkN.x / l; fz = _lkN.z / l; bx = -fx; bz = -fz; rx = fz; rz = -fx; } }
    if (Math.abs(_lkP.x - h.x) < 3 && Math.abs(_lkP.z - h.z) < 3) { bcx = _lkP.x; bcz = _lkP.z; if (c.dy === undefined) c.dy = clamp(TOP - (_lkP.y - jump), -0.6, 1.2);
      _lkB.set(0, c.dy, -BK).applyQuaternion(_lkQ); ax = _lkP.x + _lkB.x; ay = _lkP.y + _lkB.y; az = _lkP.z + _lkB.z; } }
  const spd = c.hx === undefined || dt <= 0 ? 0 : Math.hypot(h.x - c.hx, h.z - c.hz) / dt, lift = Math.min(1, spd / 6); c.hx = h.x; c.hz = h.z;
  // sl＝身體轉得多快（轉圈時披風往外甩、甩得比較平）
  let sl = 0; { const a = Math.atan2(fx, fz); if (c.pa !== undefined && dt > 0) { let da = a - c.pa; da -= Math.round(da / 6.2832) * 6.2832; sl = Math.min(1, Math.abs(da) / dt / 8); } c.pa = a; c.sl = (c.sl || 0) + (sl - (c.sl || 0)) * Math.min(1, dt * 6); sl = c.sl; }
  const P = c.P, N = LK_CN, seg = d.len / N, arc = d.arc === undefined ? 0.42 : d.arc, kdt = Math.min(dt, 0.05);
  const rest = (k, i) => { const out = sl * 0.9 * k + 0.08 + arc * Math.sin(Math.min(1, k * 1.4) * Math.PI / 2) + lift * (0.4 * k + 0.25 * k * k) + (0.04 + 0.07 * lift) * k * Math.sin(G.t * (5 + 5 * lift) - i * 0.9), drop = d.len * k * (1 - 0.12 * lift * k - 0.45 * sl * k); return [ax + bx * out, ay - drop + 0.03 * k * Math.sin(G.t * 6 - i), az + bz * out]; };
  if (!P.length || Math.hypot(P[0][0] - ax, P[0][2] - az) > 6) for (let i = 0; i <= N; i++) P[i] = rest(i / N, i);
  P[0][0] = ax; P[0][1] = ay; P[0][2] = az;
  for (let i = 1; i <= N; i++) { const q = P[i], o = P[i - 1], k = i / N, t = rest(k, i), st = Math.min(1, kdt * (18 * (1 - k) * (1 - k) + 9));   // 上緊下鬆
    q[0] += (t[0] - q[0]) * st; q[1] += (t[1] - q[1]) * st; q[2] += (t[2] - q[2]) * st;
    // 不穿過身體：留在柱子外面，而且留在背後
    // 柱子的中心：肩上跟著胸口的骨頭、往下慢慢回到腳底。走路、跑步時上身往前傾，若一律用腳底當中心，披風會被推到身體後面一大段、跟背分開
    const ox = bcx + (h.x - bcx) * k, oz = bcz + (h.z - bcz) * k;
    let cx = q[0] - ox, cz = q[2] - oz; const back = cx * bx + cz * bz, need = BK + 0.12 * k; if (back < need) { q[0] += bx * (need - back); q[2] += bz * (need - back); cx = q[0] - ox; cz = q[2] - oz; }
    const cr = Math.hypot(cx, cz), R0 = 0.44 + 0.08 * k; if (cr < R0 && cr > 0.01) { q[0] = ox + cx / cr * R0; q[2] = oz + cz / cr * R0; }
    if (q[1] < 0.13) q[1] = 0.13;
    const dx = q[0] - o[0], dy = q[1] - o[1], dz = q[2] - o[2], l = Math.hypot(dx, dy, dz) || 0.001; q[0] = o[0] + dx / l * seg; q[1] = o[1] + dy / l * seg; q[2] = o[2] + dz / l * seg; }   // 每一節一樣長：不會被拉長也不會縮短
  // 攤成一片：左右往身體兩側張開，下襬比肩上寬；橫向是彎的——越靠兩側越往前包（肩上包得多，下襬只留一點波浪）
  const A1 = c.m.geometry.attributes.position.array, A2 = c.m2.geometry.attributes.position.array, C = LK_CC + 1;
  for (let i = 0; i <= N; i++) { const q = P[i], k = i / N, w = d.w0 + (d.w1 - d.w0) * Math.sin(k * Math.PI / 2), deep = (0.3 * (1 - k) * (1 - k) + 0.07) * (d.wrap === undefined ? 1 : d.wrap);
    for (let cc = 0; cc <= LK_CC; cc++) { const u = cc / LK_CC * 2 - 1, fold = 0.05 * k * Math.sin(u * 7 + G.t * (2 + 3 * lift) + i * 0.6), fw = deep * u * u + fold, j = (i * C + cc) * 3, sx = rx * w * u - bx * fw, sz = rz * w * u - bz * fw;
      A1[j] = q[0] + sx; A1[j + 1] = q[1] - 0.05 * k * u * u; A1[j + 2] = q[2] + sz; A2[j] = q[0] + sx * 0.95 - bx * 0.05; A2[j + 1] = q[1] - 0.05 * k * u * u + 0.012; A2[j + 2] = q[2] + sz * 0.95 - bz * 0.05; } }
  c.m.geometry.attributes.position.needsUpdate = c.m2.geometry.attributes.position.needsUpdate = true; c.m.geometry.computeVertexNormals(); c.m2.geometry.computeVertexNormals();
}
// ---------- 會飄的頭髮（長髮、馬尾）：跟披風一樣每格模擬一串點，再包成一條扁扁的髮束 ----------
// row＝[幾撮, 間距]：並排的好幾撮（一起飄）；hv＝頭和原本頭髮佔的範圍 [中心高, 中心前後, 左右半徑, 上下半徑, 前後半徑]（頭骨的座標），會飄的頭髮不會穿進去
// mat＝材質（跟模型上原本那段頭髮一樣）、at＝髮根（頭骨的座標，要藏在頭裡、髮冠或髮帶下面，髮根才不會是一截平平的斷面）、len＝長度、w0／w1＝髮根／髮尾的半寬、t0／t1＝髮根／髮尾的厚度、arc＝往後飄多遠；有披風的話一律蓋在披風外面
const LOOK_HAIR = {
  paladin: { col: lkTex(0xe4bf90), mat: { roughness: 0.5, metalness: 0 }, at: [0, 0.5, -0.44], len: 1.45, w0: 0.36, w1: 0.22, t0: 0.1, t1: 0.05, arc: 0.06 },
  ignis: { col: 0x6e0705, mat: { roughness: 0.6 }, at: [0, 0.95, -0.4], len: 1.6, w0: 0.15, w1: 0.06, t0: 0.15, t1: 0.06, arc: 0.3, twist: 3 },
  duqu: { col: 0x08080b, mat: { roughness: 0.5 }, at: [0, 0.95, -0.28], len: 1.9, w0: 0.17, w1: 0.07, t0: 0.15, t1: 0.06, arc: 0.3 },
  suyan: { col: 0x06060a, mat: { roughness: 0.5 }, at: [0, 0.8, -0.38], len: 1.75, w0: 0.2, w1: 0.08, t0: 0.17, t1: 0.06, arc: 0.2 },
  ranger: { col: 0x701e0a, mat: { roughness: 0.7, metalness: 0.1 }, at: [0, 0.78, -0.48], len: 1.0, w0: 0.15, w1: 0.07, t0: 0.14, t1: 0.06, arc: 0.18 },
  jiuyu: { col: 0x08090c, mat: { roughness: 0.5 }, at: [0, 0.46, -0.4], len: 1.2, w0: 0.065, w1: 0.03, t0: 0.065, t1: 0.03, arc: 0.1, row: [5, 0.1] },
  sword: { col: 0x030304, mat: { roughness: 0.55 }, at: [0, 0.78, -0.42], len: 1.6, w0: 0.17, w1: 0.07, t0: 0.15, t1: 0.06, arc: 0.22 },
};
const LH_HV = [0.5, -0.04, 0.58, 0.62, 0.62], _lhI = new THREE.Matrix4(), LH_N = 10, LH_R = 12, _lhA = new THREE.Vector3(), _lhC = new THREE.Vector3(), _lhT = new THREE.Vector3(), _lhS = new THREE.Vector3(), _lhD = new THREE.Vector3();
function lkHair(h, dt, d) {
  const head = h.char && h.char.bones && h.char.bones.head; if (!head) return;
  const ST = d.twist || (d.row && d.row[0]) || 1, NR = LH_N * (d.twist ? 4 : 1) + 1;   // twist＝幾股髮束互相纏成螺旋（每一股切得比較細，螺旋才順）
  let c = h.lkHair; if (c && c.d0 !== d) { lkHairFree(h); c = null; }   // 換了一套頭髮（換造型）：整條重做
  if (!c) { const g = new THREE.BufferGeometry(), I = []; for (let st = 0; st < ST; st++) for (let i = 0; i < NR - 1; i++) for (let j = 0; j < LH_R; j++) { const a = (st * NR + i) * (LH_R + 1) + j, b = a + LH_R + 1; I.push(a, b, a + 1, a + 1, b, b + 1); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ST * NR * (LH_R + 1) * 3), 3)); g.setIndex(I); g.userData = { fx: true };
    const mat = M(d.col, d.em || 0, d.mat).clone(); mat.side = THREE.DoubleSide; mat.userData.fx = true;
    c = h.lkHair = { P: [], R: [], d0: d, m: new THREE.Mesh(g, mat) }; c.m.frustumCulled = false; c.m.castShadow = true; scene.add(c.m); }
  // 換了模型（例如換造型）：把新模型上原本那條不會動的髮束藏起來
  if (c.ch !== h.char) { c.ch = h.char; head.traverse(o => { if (o.userData.lkTail) o.visible = false; }); }
  const show = h.alive && h.mesh.visible && !(h.char.model && h.char.model.visible === false) && lkVis(h); c.m.visible = show; if (!show) { c.P.length = 0; return; }
  head.updateWorldMatrix(true, false); head.matrixWorld.decompose(_lkP, _lkQ, _lkS); const s = _lkS.y || 1;
  _lhA.set(d.at[0], d.at[1], d.at[2]).applyMatrix4(head.matrixWorld); _lhI.copy(head.matrixWorld).invert();   // 髮根、頭的中心
  let fx = Math.sin(h.face + (h.rsSpinA || 0)), fz = Math.cos(h.face + (h.rsSpinA || 0)), bx = -fx, bz = -fz, rx = fz, rz = -fx;
  // 背後的方向跟著頭的骨頭（轉圈、回頭的動作）
  _lkN.set(0, 0, 1).applyQuaternion(_lkQ); { const l = Math.hypot(_lkN.x, _lkN.z); if (l > 0.3) { fx = _lkN.x / l; fz = _lkN.z / l; bx = -fx; bz = -fz; rx = fz; rz = -fx; } }
  const spd = c.hx === undefined || dt <= 0 ? 0 : Math.hypot(h.x - c.hx, h.z - c.hz) / dt, lift = Math.min(1, spd / 6); c.hx = h.x; c.hz = h.z;
  let sl = 0; { const a = Math.atan2(fx, fz); if (c.pa !== undefined && dt > 0) { let da = a - c.pa; da -= Math.round(da / 6.2832) * 6.2832; sl = Math.min(1, Math.abs(da) / dt / 8); } c.pa = a; c.sl = (c.sl || 0) + (sl - (c.sl || 0)) * Math.min(1, dt * 6); sl = c.sl; }
  const P = c.P, N = LH_N, L = d.len * s, seg = L / N, kdt = Math.min(dt, 0.05);
  const rest = (k, i) => { const out = sl * 0.8 * k * s + d.arc * s * Math.sin(Math.min(1, k * 1.6) * Math.PI / 2) + lift * (0.5 * k + 0.3 * k * k) * s + (0.03 + 0.08 * lift) * s * k * Math.sin(G.t * (4 + 5 * lift) - i * 0.8), sway = 0.05 * s * k * Math.sin(G.t * 2.3 - i * 0.5);
    return [_lhA.x + bx * out + rx * sway, _lhA.y - L * k * (1 - 0.15 * lift * k - 0.4 * sl * k), _lhA.z + bz * out + rz * sway]; };
  if (!P.length || Math.hypot(P[0][0] - _lhA.x, P[0][2] - _lhA.z) > 6) { for (let i = 0; i <= N; i++) P[i] = rest(i / N, i); c.R = P.map(p => p.slice()); }
  P[0][0] = _lhA.x; P[0][1] = _lhA.y; P[0][2] = _lhA.z;
  const cp = h.lkCape && h.lkCape.P.length > 1 ? h.lkCape.P : null, hv = d.hv || LH_HV;
  for (let i = 1; i <= N; i++) { const q = P[i], o = P[i - 1], k = i / N, t = rest(k, i), st = Math.min(1, kdt * (16 * (1 - k) * (1 - k) + 8)), th = (d.t0 + (d.t1 - d.t0) * k) * s;
    q[0] += (t[0] - q[0]) * st; q[1] += (t[1] - q[1]) * st; q[2] += (t[2] - q[2]) * st;
    // 不穿過頭
    //   換到頭骨的座標，看有沒有進到「頭＋原本頭髮」那顆橢圓（半徑加上這一節的厚度，表面才不會陷進去）；有就沿著中心往外推到表面
    { const m = (th + (d.twist ? (0.05 + 0.13 * k) * s : 0)) / s; _lhC.set(q[0], q[1], q[2]).applyMatrix4(_lhI); const ex = _lhC.x / (hv[2] + m), ey = (_lhC.y - hv[0]) / (hv[3] + m), ez = (_lhC.z - hv[1]) / (hv[4] + m), e = ex * ex + ey * ey + ez * ez;
      if (e < 1 && e > 1e-6) { const f = 1 / Math.sqrt(e); _lhC.set(_lhC.x * f, hv[0] + (_lhC.y - hv[0]) * f, hv[1] + (_lhC.z - hv[1]) * f).applyMatrix4(head.matrixWorld); q[0] = _lhC.x; q[1] = _lhC.y; q[2] = _lhC.z; } }
    // 肩膀以下：不穿過身體、留在背後（d.back／d.bodyR：身上衣服比較寬的角色可以設大一點）
    if (q[1] < _lhC.y - 0.6 * s) { let cx = q[0] - h.x, cz = q[2] - h.z; const back = cx * bx + cz * bz, need = (d.back || 0.32) + th; if (back < need) { q[0] += bx * (need - back); q[2] += bz * (need - back); cx = q[0] - h.x; cz = q[2] - h.z; }
      const cr = Math.hypot(cx, cz), R0 = (d.bodyR || 0.46) + th; if (cr < R0 && cr > 0.01) { q[0] = h.x + cx / cr * R0; q[2] = h.z + cz / cr * R0; } }
    // 蓋在披風外面：找披風同一個高度的那一節，頭髮要比它更靠後面
    if (cp) for (let j = 0; j < cp.length - 1; j++) { const a = cp[j], b2 = cp[j + 1]; if (q[1] <= a[1] && q[1] >= b2[1]) { const u = (a[1] - q[1]) / Math.max(0.001, a[1] - b2[1]), cb = ((a[0] + (b2[0] - a[0]) * u) - h.x) * bx + ((a[2] + (b2[2] - a[2]) * u) - h.z) * bz, hb = (q[0] - h.x) * bx + (q[2] - h.z) * bz, need = cb + th + 0.05; if (hb < need) { q[0] += bx * (need - hb); q[2] += bz * (need - hb); } break; } }
    if (q[1] < 0.1) q[1] = 0.1;
    const ex = q[0] - o[0], ey = q[1] - o[1], ez = q[2] - o[2], l = Math.hypot(ex, ey, ez) || 0.001; q[0] = o[0] + ex / l * seg; q[1] = o[1] + ey / l * seg; q[2] = o[2] + ez / l * seg; }
  // 每一節套一圈扁的橢圓：左右是寬、前後是厚；髮尾收成一點。螺旋的話：每一股繞著模擬出來的那條線轉，越往下繞得越開
  // 畫出來的位置稍微追著模擬的位置走（濾掉一格一格被推來推去的小抖動）；髮根直接黏在頭上
  const R = c.R, sm = Math.min(1, dt * 18); for (let i = 0; i <= N; i++) for (let e = 0; e < 3; e++) R[i][e] = i === 0 ? P[i][e] : R[i][e] + (P[i][e] - R[i][e]) * sm;
  const A = c.m.geometry.attributes.position.array, sub = (NR - 1) / N, q = [0, 0, 0];
  for (let st = 0; st < ST; st++) for (let i = 0; i < NR; i++) { const u = i / sub, i0 = Math.min(N - 1, Math.floor(u)), f = u - i0, a = R[i0], b2 = R[i0 + 1], k = i / (NR - 1);
    for (let e = 0; e < 3; e++) q[e] = a[e] + (b2[e] - a[e]) * f;
    _lhT.set(b2[0] - a[0], b2[1] - a[1], b2[2] - a[2]).normalize(); _lhS.set(rx, 0, rz).addScaledVector(_lhT, -(rx * _lhT.x + rz * _lhT.z)).normalize(); _lhD.crossVectors(_lhT, _lhS);
    if (d.row) { const o = (st - (ST - 1) / 2) * d.row[1] * (1 - 0.35 * k) * s; q[0] += _lhS.x * o; q[1] += _lhS.y * o; q[2] += _lhS.z * o; }
    if (d.twist) { const ph = k * 13 + st * 2.1, sp = (0.05 + 0.13 * k) * s; for (let e = 0; e < 3; e++) q[e] += ([_lhS.x, _lhS.y, _lhS.z][e] * Math.cos(ph) + [_lhD.x, _lhD.y, _lhD.z][e] * Math.sin(ph)) * sp; }
    // 髮根從細變粗（藏在頭裡的那一截），髮尾收成一點
    const tip = (i === NR - 1 ? 0.12 : 1) * Math.min(1, 0.4 + k * 6), w = (d.w0 + (d.w1 - d.w0) * k) * s * tip, th = (d.t0 + (d.t1 - d.t0) * k) * s * tip;
    for (let j = 0; j <= LH_R; j++) { const an = j / LH_R * Math.PI * 2, cw = Math.cos(an) * w, sh = Math.sin(an) * th, p = ((st * NR + i) * (LH_R + 1) + j) * 3;
      A[p] = q[0] + _lhS.x * cw + _lhD.x * sh; A[p + 1] = q[1] + _lhS.y * cw + _lhD.y * sh; A[p + 2] = q[2] + _lhS.z * cw + _lhD.z * sh; } }
  c.m.geometry.attributes.position.needsUpdate = true; c.m.geometry.computeVertexNormals();
}
function lkHairFree(h) { const c = h.lkHair; if (!c) return; scene.remove(c.m); disposeObj(c.m); h.lkHair = null; }
// 同一套模擬拿來做別的會飄的東西（例如圍巾尾巴）：存在 h[key]，不跟頭髮搶同一格
function lkHairSlot(h, dt, d, key) { const s = h.lkHair; h.lkHair = h[key]; try { lkHair(h, dt, d); } finally { h[key] = h.lkHair; h.lkHair = s; } }
function lkHairSlotFree(h, key) { const s = h.lkHair; h.lkHair = h[key]; lkHairFree(h); h[key] = null; h.lkHair = s; }
// 英雄在不在畫面裡（留一圈邊，披風、頭髮比人寬）。只有對戰中才判斷，技能展示、造型預覽一律照算
const _lkV = new THREE.Vector3();
function lkVis(h) { if (G.state !== 'play') return true; _lkV.set(h.x, 1.5, h.z).project(camera); return _lkV.z < 1 && Math.abs(_lkV.x) < 1.35 && Math.abs(_lkV.y) < 1.5; }
function lkCapeFree(h) { const c = h.lkCape; if (!c) return; scene.remove(c.m, c.m2); disposeObj(c.m); disposeObj(c.m2); h.lkCape = null; }
// ---------- 把底模的腰包、皮帶扣拿掉 ----------
// 法師、道士、盜賊這三種底模腰上有彩色小腰包和皮帶扣，跟新造型不搭。皮帶扣是獨立的一小塊，直接收進身體裡；
// 腰包跟身體是同一塊網格，沒辦法單獨刪，所以把腰那一段「凸出去的點」往內壓平：每個方向取那一圈大多數點的半徑當基準，超出太多的就壓回去。
// 只改複製出來的那一份，其他用同一個底模的角色（九雨、獨缺敗、怪物）不受影響。
const LOOK_NOPOUCH = { mage: 1, fox: 1, necro: 1, rosetta: 1, taoist: 1, suyan: 1, sword: 1, engineer: 1 }, _lkBody = {};
// 男法師底模（Mage_M）的腰包比較高，上緣到 0.85，要把壓平的範圍往上拉，不然會從腰帶上面露出來
const LK_POUCH_HI = { Mage_M: 0.9 };
function lkNoPouch(c, base) { let sm = null; c.model.traverse(o => { if (o.isSkinnedMesh && !sm) sm = o; }); if (!sm || !sm.geometry.index) return;
  if (!_lkBody[base]) { const g = sm.geometry.clone(), P = g.attributes.position, n = P.count, par = Array.from({ length: n }, (_, i) => i), find = i => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; }, uni = (a, b) => { a = find(a); b = find(b); if (a !== b) par[a] = b; };
    const key = new Map(); for (let i = 0; i < n; i++) { const k = P.getX(i).toFixed(3) + ',' + P.getY(i).toFixed(3) + ',' + P.getZ(i).toFixed(3); if (key.has(k)) uni(i, key.get(k)); else key.set(k, i); }
    const I = g.index.array; for (let i = 0; i < I.length; i += 3) { uni(I[i], I[i + 1]); uni(I[i], I[i + 2]); }
    const comp = new Map(); for (let i = 0; i < n; i++) { const r = find(i); let q = comp.get(r); if (!q) comp.set(r, q = { v: [], lo: 9, hi: -9, ax: 0, zmin: 9 }); q.v.push(i); const x = P.getX(i), y = P.getY(i), z = P.getZ(i); q.lo = Math.min(q.lo, y); q.hi = Math.max(q.hi, y); q.ax = Math.max(q.ax, Math.abs(x)); q.zmin = Math.min(q.zmin, z); }
    let torso = null, lo = 0.45, hi = LK_POUCH_HI[base] || 0.82; for (const q of comp.values()) { if (!torso || q.v.length > torso.v.length) torso = q; }
    for (const q of comp.values()) if (q !== torso && q.v.length < 160 && q.lo > 0.38 && q.hi < 0.9 && q.ax < 0.22 && q.zmin > 0.15) { lo = Math.min(lo, q.lo - 0.12); hi = Math.max(hi, q.hi + 0.06); for (const i of q.v) P.setXYZ(i, 0, (q.lo + q.hi) / 2, 0.05); }   // 皮帶扣：收進身體裡
    const NB = 24, bins = Array.from({ length: NB }, () => []), band = []; for (const i of torso.v) { const y = P.getY(i); if (y < lo || y > hi) continue; const x = P.getX(i), z = P.getZ(i), r = Math.hypot(x, z); if (r < 0.05) continue; const bi = Math.floor((Math.atan2(x, z) + Math.PI) / (2 * Math.PI) * NB) % NB; bins[bi].push(r); band.push([i, bi, r]); }
    const lim = bins.map(a => { if (!a.length) return 9; a.sort((p, q) => p - q); return a[Math.floor(a.length * 0.25)] + 0.022; });
    for (let k = 0; k < NB; k++) lim[k] = Math.min(lim[k], Math.min(lim[(k + 1) % NB], lim[(k + NB - 1) % NB]) + 0.03);   // 相鄰方向不要差太多
    for (const [i, bi, r] of band) if (r > lim[bi]) { const k = lim[bi] / r; P.setX(i, P.getX(i) * k); P.setZ(i, P.getZ(i) * k); }
    P.needsUpdate = true; g.computeVertexNormals(); _lkBody[base] = g; }
  sm.geometry = _lkBody[base]; }
// 凌雲、玄霄原本手上拿的是「騎士的劍換個顏色」，改成各自的劍（寫在上面 LOOK2 裡），所以這裡把原本那把拿掉
for (const k of ['sword', 'taoist']) if (HERO_LOOK[k]) delete HERO_LOOK[k].hold;
const _heroModelL2 = heroModel;
heroModel = function (key) { const c = _heroModelL2(key); if (LOOK_NOPOUCH[key] && c && c.model && HERO_LOOK[key]) { try { lkNoPouch(c, HERO_LOOK[key].base); } catch (e) { console.error('nopouch', key, e); } }
  if (LOOK2[key] && c && c.bones) { try { LOOK2[key](c.bones, c); } catch (e) { console.error('looks2', key, e); } } return c; };
const _updateL2 = update;
update = function (dt) { _updateL2(dt); for (const h of G.heroes) { if (!h.mesh) continue; if (LOOK_RIB[h.key]) rsRibbons(h, dt, LOOK_RIB[h.key]); if (LOOK_CAPE_ON && LOOK_CAPE[h.key]) lkCape(h, dt, LOOK_CAPE[h.key]); { const hd = LOOK_HAIR[h.key] || (h.char && h.char.skHair); if (hd) lkHair(h, dt, hd); else if (h.lkHair) lkHairFree(h); } if (LOOK_CAPE_ON && h.syG && h.syG.mesh) lkCape(h.syG, dt, LOOK_CAPE_GUARD); if (h.syG && h.syG.mesh) rsRibbons(h.syG, dt, LOOK_RIB_GUARD); } };
// ---------- 頭髮、披風、緞帶等「模型擺好之後」才算 ----------
// 這些模擬都是在 update 裡呼叫的，可是角色要到 syncMeshes 才會移到新位置、播這一格的動作；
// 先算的話髮根黏的是「上一格的頭」，跑步、加速時頭髮就會跟頭分開。所以在 update 裡先記下來
// （同一個角色、同一條只記一次，時間加總），等 syncMeshes 把模型擺好再一起算。
const LK_LATE = new Map(), LK_LATE_FN = ['lkHair', 'lkHairSlot', 'lkCape', 'rsRibbons'], _lkDid = new WeakMap(); let lkInUpd = 0, lkLateRun = false, lkDidN = 0;
const lkDefId = d => d && typeof d === 'object' ? (_lkDid.get(d) || (_lkDid.set(d, ++lkDidN), lkDidN)) : 0;
addEventListener('load', () => {
  for (const n of LK_LATE_FN) { const f = window[n]; if (typeof f !== 'function') continue;
    window[n] = function (h, dt, d, key) { if (!lkInUpd || lkLateRun || !h) return f.apply(this, arguments);
      let m = LK_LATE.get(h); if (!m) LK_LATE.set(h, m = new Map());
      const id = n + '|' + lkDefId(d) + '|' + (typeof key === 'string' ? key : ''), e = m.get(id);
      if (e) { e.dt += dt || 0; e.a = arguments; } else m.set(id, { f, dt: dt || 0, a: arguments }); }; }
  // 包在最外面：整個 update 都算「還沒擺好」，整個 syncMeshes 做完才補算
  const _u = update; update = function () { lkInUpd++; try { return _u.apply(this, arguments); } finally { lkInUpd--; } };
  const _s = syncMeshes; syncMeshes = function () { const r = _s.apply(this, arguments); lkLateFlush(); return r; };
});
function lkLateFlush() { if (!LK_LATE.size) return; lkLateRun = true;
  try { for (const [h, m] of LK_LATE) for (const e of m.values()) { const a = Array.from(e.a); a[1] = e.dt; try { e.f.apply(null, a); } catch (err) { console.error('lkLate', err); } } }
  finally { lkLateRun = false; LK_LATE.clear(); } }
const _resetWorldL2 = resetWorld;
resetWorld = function () { LK_LATE.clear(); for (const h of G.heroes) { lkCapeFree(h); lkHairFree(h); lkHairSlotFree(h, 'lkScarf'); if (h.syG) { lkCapeFree(h.syG); rsRibbonsFree(h.syG); } } return _resetWorldL2.apply(this, arguments); };
const _killL2 = kill;
kill = function (u, src) { const r = _killL2(u, src); if (u && u.syGuard && !u.alive) { lkCapeFree(u); rsRibbonsFree(u); } return r; };

// ---------- 薇拉射箭的姿勢 ----------
// 這個底模的射箭動作少了輔助骨（遊戲裡拿掉了），結果持弓的左手縮在胸前，弓貼著臉、弦穿過身體。
// 這裡在每一格動作算完之後，把左手臂往正前方伸直（照拉弓→放箭的進度慢慢伸出去、放完收回來），弓維持原本直立的方向。
const _lkA = new THREE.Vector3(), _lkBv = new THREE.Vector3(), _lkD = new THREE.Vector3(), _lkW = new THREE.Vector3(), _lkQ1 = new THREE.Quaternion(), _lkQ2 = new THREE.Quaternion(), _lkQ3 = new THREE.Quaternion(), _lkQ4 = new THREE.Quaternion();
function lkAim(bone, child, dir, w) {   // 把 bone→child 這一段骨頭轉向 dir（世界座標），w＝轉幾成
  bone.updateWorldMatrix(true, false); child.updateWorldMatrix(true, false); _lkA.setFromMatrixPosition(bone.matrixWorld); _lkBv.setFromMatrixPosition(child.matrixWorld); _lkD.copy(_lkBv).sub(_lkA); if (_lkD.lengthSq() < 1e-6) return; _lkD.normalize();
  _lkQ1.setFromUnitVectors(_lkD, dir); _lkQ2.set(0, 0, 0, 1).slerp(_lkQ1, w); bone.parent.getWorldQuaternion(_lkQ3); _lkQ4.copy(_lkQ3).invert();
  bone.quaternion.premultiply(_lkQ3).premultiply(_lkQ2).premultiply(_lkQ4); }
// 弓本身的方向：從模型量出「弓臂是哪一軸」「弦往哪邊拉」（拉弓的變形會把弦往射手那邊移）
function lkBowAxes(c) { if (c.bowAx !== undefined) return c.bowAx; c.bowAx = null; const g = c.bow.geometry, mp = g.morphAttributes && g.morphAttributes.position && g.morphAttributes.position[0]; if (!mp) return null;
  g.computeBoundingBox(); const sz = g.boundingBox.getSize(new THREE.Vector3()), limb = new THREE.Vector3(sz.x >= sz.y && sz.x >= sz.z ? 1 : 0, sz.y > sz.x && sz.y >= sz.z ? 1 : 0, sz.z > sz.x && sz.z > sz.y ? 1 : 0), P = g.attributes.position, d = new THREE.Vector3(), best = new THREE.Vector3(); let bl = 0;
  for (let i = 0; i < mp.count; i++) { d.set(mp.getX(i), mp.getY(i), mp.getZ(i)); if (!g.morphTargetsRelative) d.sub(_lkA.set(P.getX(i), P.getY(i), P.getZ(i))); const l = d.lengthSq(); if (l > bl) { bl = l; best.copy(d); } }
  best.addScaledVector(limb, -best.dot(limb)); if (best.lengthSq() < 1e-8) return null; best.normalize(); const third = new THREE.Vector3().crossVectors(limb, best);
  return c.bowAx = new THREE.Matrix4().makeBasis(limb, best, third).transpose(); }   // 把弓的本地座標轉成（弓臂、拉弦方向、第三軸）
function lkBowPose(c, face, k) {   // k＝這一下射箭動作進行到幾成（0～1）
  const b = c.bones, ua = b.upperarml, la = b.lowerarml, hand = b.handl || b.wristl, slot = b.handslotl; if (!ua || !la || !slot || !c.bow) return;
  const w = k < 0.12 ? k / 0.12 : k < 0.62 ? 1 : Math.max(0, 1 - (k - 0.62) / 0.3); if (w <= 0) { c.bow.quaternion.set(0, 0, 0, 1); return; }
  const fx = Math.sin(face), fz = Math.cos(face); _lkW.set(fx, 0.1, fz).normalize();   // 持弓的手往正前方伸直（微微上揚）
  lkAim(ua, la, _lkW, w * 0.9); if (hand) lkAim(la, hand, _lkW, w * 0.9);
  // 弓：弓臂直立、弦朝射手——也就是箭的方向是她面對的正前方
  const ax = lkBowAxes(c); slot.updateWorldMatrix(true, false); const qs = new THREE.Quaternion(); slot.getWorldQuaternion(qs);
  if (ax) { const up = new THREE.Vector3(0, 1, 0), back = new THREE.Vector3(-fx, 0, -fz), third = new THREE.Vector3().crossVectors(up, back), qw = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(up, back, third).multiply(ax));
    c.bow.quaternion.set(0, 0, 0, 1).slerp(qs.invert().multiply(qw), w); } }
const _animCharL2 = animChar;
// 穿長袍、下襬快貼地的英雄：腿整個收進袍子裡（跑步時膝蓋和腳才不會從袍子前面戳出來）。只給袍子夠長的人用，不然會變成沒有腳
const LOOK_NOLEG = { necro: 1, taoist: 1, mage: 1, fox: 1, sword: 1, suyan: 1, rosetta: 1 };
animChar = function (u, dt) { _animCharL2(u, dt); const c = u.char; if (!c || u.onScreen === false) return;
  if (LOOK_NOLEG[u.key || u.mirror] && c.bones) for (const n of ['upperlegl', 'upperlegr']) { const b = c.bones[n]; if (b) b.scale.setScalar(0.02); }   // u.mirror：冥潭淵鏡的倒影也一樣
  if (!c.bow || u.key !== 'ranger') return;
  if (c.locked === 'atk' && c.lockT > 0 && c.cur) lkBowPose(c, u.face, c.cur.time / c.cur.getClip().duration); else c.bow.quaternion.set(0, 0, 0, 1); };
for (const u of [typeof G !== 'undefined' ? G : null]) void u;
