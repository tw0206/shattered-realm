'use strict';
// ================= 最終首領「虛蝕之主·終焉」的新模型（7.02 優化 #10，2026-11-06 試稿）=================
// 原本：骷髏戰士換成紫色、拿雙手斧，跟一般骷髏怪太像，不夠兇。已經拍好的微電影是影片檔，不受影響。
// 兩款都用（使用者 11/06 選定）：開場是 A 骸骨魔王，血量掉到一半狂暴時「蛻變」成 B 虛蝕巫妖（骨翼碎裂、換模型）。
// 兩款的樣子：
//   'A' 骸骨魔王：骷髏戰士底，頭上一對往後彎的巨角、浮空尖刺王冠、肩甲尖刺、背上骨翼與脊刺、胸口虛蝕核心發光、加大的雙手斧
//   'B' 虛蝕巫妖：骷髏法師底，浮在半空、下身是破爛長袍，頭上一圈高聳的尖冠與兩支長角，背後八把虛蝕之刃排成光環慢慢轉，手持頂著虛空球的法杖
//   ZY.variant＝出場時的樣子（'A'；設成 null 就變回原本的骷髏）
// 只換掉主線第 30 波（顏色 0x200a30）的首領；人生如戲、冥潭淵鏡的首領不受影響。
const ZY = { variant: 'A', col: 0x200a30, morph: 'B', morphT: 2.4, rise: 4.5, wingMul: 2.0, wingR: 3.4 };   // morph：狂暴時變成哪一款；morphT：蛻變演出幾秒
const ZY_MAT = {
  bone: () => M(0x2a2030, 0x120418, { roughness: 0.55, metalness: 0.2 }),
  horn: () => M(0x16101c, 0x0a0210, { roughness: 0.35, metalness: 0.4 }),
  glow: () => M(0xd070ff, 0xb040ff),
  pink: () => M(0xff60c0, 0xff3090),
  robe: () => M(0x140a1e, 0x05010a, { roughness: 0.9, side: THREE.DoubleSide }),
  wing: () => M(0x24082e, 0x16001e, { roughness: 0.8, side: THREE.DoubleSide, transparent: true, opacity: 0.92 }),
};
// 粗細漸變的管子（角、骨翼、尖刺）：pts 是控制點，r0→r1 是頭尾半徑
function zyTube(pts, r0, r1, mat, seg = 18) {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2]))), g = new THREE.TubeGeometry(curve, seg, 1, 8, false), pos = g.attributes.position, P = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) { const c = curve.getPointAt(i / seg), r = r0 + (r1 - r0) * Math.pow(i / seg, 0.8);
    for (let j = 0; j <= 8; j++) { const k = i * 9 + j; P.fromBufferAttribute(pos, k).sub(c).multiplyScalar(r).add(c); pos.setXYZ(k, P.x, P.y, P.z); } }
  g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.castShadow = true; return m;
}
// 一片三角形的膜（骨翼）：a、b、c 三個點
function zyTri(pts, mat) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flat(), 3)); g.computeVertexNormals(); return new THREE.Mesh(g, mat); }
function zyGlow(col, op, sx, sy) { const s = new THREE.Sprite(glowMat(col, op)); s.scale.set(sx, sy || sx, 1); return s; }

// ---------- A 骸骨魔王 ----------
function zyModelA() {
  // 拿掉頭盔，露出骷髏頭，角直接從太陽穴長出來；骨頭染成暗紫黑
  const look = Object.assign({}, ENEMY_LOOK.boss, { skin: 'zyA', recolor: { all: true, gray: 360, graySat: 0.25, hue: 280, lit: 0.3 }, emissive: 0x14031c, show: ['Skeleton_Warrior_Cloak'] });
  const c = makeChar(look), b = c.bones, H = ZY_MAT.horn(), G = ZY_MAT.glow(), BN = ZY_MAT.bone();
  // 一對巨角：從頭盔兩側往外、往上再往後彎，角尖發光
  for (const s of [-1, 1]) {
    b.head.add(zyTube([[s * 0.34, 0.66, 0.1], [s * 0.72, 0.78, 0.06], [s * 0.98, 1.1, 0.02], [s * 1.0, 1.5, 0.12], [s * 0.82, 1.82, 0.32]], 0.17, 0.015, H));
    const tip = mk(GEO.sph, G, s * 0.82, 1.82, 0.32, 0.05); b.head.add(tip); }
  // 浮在頭頂的尖刺王冠（一圈發光的錐）
  const crown = new THREE.Group(); crown.position.set(0, 0.92, -0.04); crown.rotation.x = -0.15; b.head.add(crown);
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, h = i % 2 ? 0.32 : 0.5; const sp = mk(GEO.cone6, i % 2 ? H : G, Math.cos(a) * 0.32, h / 2, Math.sin(a) * 0.32, 0.06, h, 0.06); crown.add(sp); }
  const band = mk(GEO.torus, G, 0, 0, 0, 0.34, 0.34, 0.6); band.rotation.x = Math.PI / 2; crown.add(band);
  // 眼睛後面的紫光
  const eg = zyGlow(0xff3080, 1, 1.1, 0.55); eg.position.set(0, 0.45, 0.46); b.head.add(eg);
  // 肩甲尖刺：每邊三支往外上方
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.chest.add(zyTube([[s * 0.3, 0.2 - i * 0.02, -0.06 + i * 0.08], [s * (0.56 + i * 0.05), 0.44 - i * 0.08, -0.08 + i * 0.1], [s * (0.72 + i * 0.08), 0.6 - i * 0.12, -0.14 + i * 0.1]], 0.07, 0.01, H));
  // 背上的脊刺
  for (let i = 0; i < 4; i++) b.chest.add(zyTube([[0, 0.3 - i * 0.16, -0.22], [0, 0.4 - i * 0.16, -0.42 - (3 - i) * 0.04]], 0.06, 0.008, H, 4));
  // 骨翼：每邊四根骨頭從背後展開，骨頭之間撐著暗紫色的膜
  const wingL = new THREE.Group(), wingR = new THREE.Group(), WM = ZY_MAT.wing();
  for (const [s, w] of [[-1, wingL], [1, wingR]]) { w.position.set(s * 0.14, 0.24, -0.26); b.chest.add(w);
    const root = [0, 0, 0], arm = [s * 0.7, 0.75, -0.3], tips = [[s * 1.9, 1.5, -0.55], [s * 2.2, 0.9, -0.6], [s * 2.1, 0.2, -0.55], [s * 1.6, -0.45, -0.45]];
    w.add(zyTube([root, [s * 0.35, 0.45, -0.18], arm], 0.08, 0.05, BN, 8));
    tips.forEach((t, i) => { w.add(zyTube([arm, [(arm[0] + t[0]) / 2, (arm[1] + t[1]) / 2 + 0.12, (arm[2] + t[2]) / 2], t], 0.045, 0.01, BN, 8)); w.add(mk(GEO.cone6, G, t[0], t[1], t[2], 0.03, 0.12, 0.03)); });
    const pts = [root, arm, ...tips]; for (let i = 1; i < pts.length - 1; i++) w.add(zyTri([root, pts[i], pts[i + 1]], WM)); }
  c.zyWings = [wingL, wingR];
  // 胸口：肋骨裡一團虛蝕核心
  const core = mk(GEO.octa, ZY_MAT.pink(), 0, 0.12, 0.18, 0.12); b.chest.add(core); const cg = zyGlow(0xd060ff, 0.8, 1.2); cg.position.set(0, 0.12, 0.25); b.chest.add(cg); c.zyCore = core;
  // 斧頭加大並染成虛蝕色
  c.root.traverse(o => { if (o.name === '2H_Axe') { o.scale.multiplyScalar(1.45); o.material = M(0x0e0a14, 0x0a0010, { roughness: 0.35, metalness: 0.8 }); o.add(zyGlow(0xb040ff, 0.45, 1.6)); } });
  return c;
}

// ---------- B 虛蝕巫妖 ----------
function zyModelB() {
  const look = { base: 'Skeleton_Mage', skin: 'zyB', recolor: { all: true, gray: 360, graySat: 0.25, hue: 280, lit: 0.32 }, emissive: 0x14031c, show: [], hold: { r: ['Mage', '2H_Staff'] },
    anims: { idle: 'Idle', atk: ['Spellcast_Shoot', 'Spellcast_Long'], run: 'Walking_D_Skeletons', die: 'Death_A' }, atkSpeed: 1.0, shadow: true };
  const c = makeChar(look), b = c.bones, H = ZY_MAT.horn(), G = ZY_MAT.glow(), R = ZY_MAT.robe();
  // 高聳的尖冠：前高後低的一圈黑色尖刺，中間一顆發光的寶石
  for (let i = 0; i < 11; i++) { const a = (i / 11 - 0.5) * Math.PI * 1.5, h = 0.35 + 0.45 * Math.cos(a * 0.8);
    const sp = zyTube([[Math.sin(a) * 0.4, 0.95, Math.cos(a) * 0.34], [Math.sin(a) * 0.48, 0.95 + h * 0.6, Math.cos(a) * 0.4 - 0.05], [Math.sin(a) * 0.5, 0.95 + h, Math.cos(a) * 0.38 - 0.12]], 0.06, 0.008, H, 6); b.head.add(sp); }
  b.head.add(mk(GEO.octa, ZY_MAT.pink(), 0, 1.1, 0.4, 0.08, 0.12, 0.05));
  // 兩支往後掃的長角
  for (const s of [-1, 1]) b.head.add(zyTube([[s * 0.4, 0.7, -0.05], [s * 0.66, 0.8, -0.4], [s * 0.7, 1.0, -0.85], [s * 0.6, 1.3, -1.15]], 0.12, 0.012, H));
  const eg = zyGlow(0xff3080, 1, 1.1, 0.55); eg.position.set(0, 0.45, 0.46); b.head.add(eg);
  // 破爛長袍：從腰往下張開，下襬一條條鋸齒
  const robe = new THREE.Group(); b.hips.add(robe);
  robe.add(mk(new THREE.CylinderGeometry(0.34, 0.7, 0.8, 14, 1, true), R, 0, -0.32, 0));
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, l = 0.25 + (i * 37 % 7) * 0.04; const t = mk(GEO.cone6, R, Math.sin(a) * 0.64, -0.72 - l / 2, Math.cos(a) * 0.64, 0.12, l, 0.06); t.rotation.set(Math.PI, a, 0); robe.add(t); }
  // 雙腿藏在袍子裡
  c.model.traverse(o => { if (o.isSkinnedMesh) o.frustumCulled = false; });
  // 高領尖刺披肩
  for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * Math.PI * 1.1; b.chest.add(zyTube([[Math.sin(a) * 0.3, 0.2, -Math.cos(a) * 0.12], [Math.sin(a) * 0.5, 0.55, -Math.cos(a) * 0.28], [Math.sin(a) * 0.55, 0.8, -Math.cos(a) * 0.36]], 0.07, 0.01, H, 6)); }
  // 背後的虛蝕之刃光環：八把刀尖朝外，慢慢轉
  const halo = new THREE.Group(); halo.position.set(0, 0.62, -0.78); halo.scale.setScalar(1.25); b.chest.add(halo);
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, bl = new THREE.Group(); bl.rotation.z = a; halo.add(bl);
    const blade = mk(GEO.octa, G, 0, 0.95, 0, 0.07, 0.42, 0.02); bl.add(blade); bl.add(mk(GEO.box, H, 0, 0.48, 0, 0.16, 0.04, 0.04)); }
  halo.add(mk(GEO.torus, ZY_MAT.pink(), 0, 0, 0, 0.62, 0.62, 0.5)); halo.add(zyGlow(0xb040ff, 0.5, 2.6));
  c.zyHalo = halo;
  // 法杖頂端的虛空球
  const orb = new THREE.Group(); c.root.traverse(o => { if (o.name === '2H_Staff') { o.material = M(0x1a0c22, 0x2a0640, { roughness: 0.5 }); o.add(orb); } });
  orb.position.set(0, 1.25, 0); orb.add(mk(GEO.sph, ZY_MAT.pink(), 0, 0, 0, 0.13)); orb.add(zyGlow(0xff60e0, 0.9, 0.9)); c.zyOrb = orb;
  c.zyFloat = 0.45; c.model.position.y = c.zyFloat;
  return c;
}

// 動畫：骨翼緩緩拍動、核心脈動、光環旋轉、巫妖上下浮動
function zyAnim(u, dt) { animChar(u, dt); const c = u.char; if (!c || u.onScreen === false) return; const t = performance.now() / 1000;
  if (c.zyWings) c.zyWings.forEach((w, i) => { w.rotation.y = (i ? -1 : 1) * (0.25 + 0.18 * Math.sin(t * 1.8)); });
  if (c.zyCore) { const k = 0.12 * (1 + 0.15 * Math.sin(t * 5)); c.zyCore.scale.setScalar(k); c.zyCore.rotation.y += dt * 2; }
  if (c.zyHalo) c.zyHalo.rotation.z += dt * 0.6;
  if (c.zyFloat) c.model.position.y = c.zyFloat + 0.08 * Math.sin(t * 1.6); }
function zyModel(v) { const c = v === 'B' ? zyModelB() : zyModelA(); c.zyForm = v; return { root: c.root, char: c, anim: zyAnim }; }
// ---------- 蛻變（2026-11-08 改成有演出）：狂暴時飛上半空 → 卸下的兩片骨翼化成兩道攻擊砸向英雄 → 在空中換成虛蝕巫妖、緩緩降下 ----------
// 全程無敵。時間軸（秒）：0 開始上升、0.5 骨翼脫落飛出（落點先亮預警）、1.4 骨翼砸地、1.6 換成巫妖、1.6～2.4 降到浮空高度
// rise＝飛多高；wingMul＝骨翼一擊是首領攻擊力的幾倍；wingR＝骨翼砸地的範圍
const zyEase = k => k * k * (3 - 2 * k);
function zyWingStrike(u, w, tx, tz) {
  const p0 = new THREE.Vector3(); w.getWorldPosition(p0); scene.attach(w);
  const q0 = w.quaternion.clone(), s0 = w.scale.clone(), T = 0.9, side = tx > u.x ? 1 : -1;
  addFx(w, T, f => { const t = f.t, k = Math.min(1, t / T), e = k * k;
    w.position.set(p0.x + (tx - p0.x) * e, p0.y + (0.6 - p0.y) * e + Math.sin(k * Math.PI) * 3, p0.z + (tz - p0.z) * e);
    w.quaternion.copy(q0); w.rotateY(side * k * 9); w.scale.copy(s0).multiplyScalar(1 + k * 0.5);
    if (FX.length < 220 && Math.random() < 0.7) fxBurst(w.position.x, w.position.y, w.position.z, 0xa040ff, 3, 2, 0.14, 0.35); });
}
function zyMorph(u) { const c0 = u.char; if (!c0 || c0.zyForm !== 'A' || u.zyMorphing) return; u.zyMorphing = true;
  // 蛻變期間無敵（打不動、控不住），演完才恢復
  u.stunT = Math.max(u.stunT || 0, ZY.morphT + 0.3); u.invuln = true; B.later(ZY.morphT, () => { u.invuln = false; }); B.say(u, TR('蛻變'), '#e090ff'); msg(TR`「${u.name}」褪去骨翼，化為虛蝕巫妖！`, 'bad');
  fxPillar(u.x, u.z, 0x9030d0, 3, 22, ZY.morphT + 0.3); fxRing(u.x, u.z, 9, 0xc040ff, ZY.morphT, 0.2, 0.2); sfx('boss');
  // 飛上半空
  addFx(new THREE.Group(), 1.6, f => { const t = f.t; if (u.char === c0) c0.model.position.y = ZY.rise * zyEase(Math.min(1, t / 1.0)); });
  // 兩片骨翼脫落、各自砸向一位英雄（沒有英雄就砸首領前方兩側），落點先亮預警
  B.later(0.5, () => { if (!u.alive || u.char !== c0) return;
    const hs = B.heroes(u, 26).sort((a, b) => dist(u, a) - dist(u, b));
    (c0.zyWings || []).forEach((w, i) => { const t = hs[i] || hs[0], a = u.face + (i ? 0.6 : -0.6);
      const tx = t ? t.x : u.x + Math.sin(a) * 7, tz = t ? t.z : u.z + Math.cos(a) * 7;
      B.warn(tx, tz, ZY.wingR, 0.9, 0xc040ff, () => { B.hit(u, tx, tz, ZY.wingR, ZY.wingMul); fxPillar(tx, tz, 0xb040ff, ZY.wingR * 0.6, 12, 0.5); fxRing(tx, tz, ZY.wingR * 1.2, 0xff50c0, 0.5);
        fxBurst(tx, 0.8, tz, 0xd070ff, 30, 12, 0.35, 0.7); G.shake = Math.max(G.shake, 0.6); sfx('boom2'); });
      zyWingStrike(u, w, tx, tz); }); });
  // 在空中換成巫妖，再緩緩降到浮空高度
  B.later(1.6, () => { if (!u.alive || u.char !== c0) return;
    const c1 = zyModelB(); c1.zyForm = 'B'; const root = u.mesh; root.remove(c0.model); root.add(c1.model); c1.root = root;
    c1.model.traverse(o => { if (o.material === EYE_MAT) o.layers.enable(GLOW_LAYER); }); c0.free(); u.char = c1; u.anim = zyAnim;
    const fl = c1.zyFloat; c1.zyFloat = ZY.rise; c1.model.position.y = ZY.rise;
    addFx(new THREE.Group(), ZY.morphT - 1.6, f => { const t = f.t; c1.zyFloat = ZY.rise + (fl - ZY.rise) * zyEase(Math.min(1, t / (ZY.morphT - 1.6))); }, () => { c1.zyFloat = fl; });
    fxRing(u.x, u.z, 12, 0xff50c0, 0.9, 0.25, 0.1); fxBurst(u.x, ZY.rise + 2, u.z, 0xd060ff, 60, 16, 0.4, 1.0); G.shake = Math.max(G.shake, 0.9); sfx('boss'); }); }
const _bossAbilityZY = bossAbility;
bossAbility = function (u, dt) { _bossAbilityZY(u, dt); if (u.enraged && u.char && u.char.zyForm === 'A' && ZY.morph) zyMorph(u); };

const _enemyModelZY = enemyModel;
// 冥潭淵鏡的第 30 波也是用終焉的顏色鑰匙生成，但那一隻要換成英雄倒影（MIRROR_NEXT）：倒影優先，不能被這裡先攔走
enemyModel = function (type, col) { if (type === 'boss' && col === ZY.col && ZY.variant && !(typeof MIRROR_NEXT !== 'undefined' && MIRROR_NEXT)) { try { return zyModel(ZY.variant); } catch (e) { console.error(TR('終焉模型'), e); } } return _enemyModelZY(type, col); };
