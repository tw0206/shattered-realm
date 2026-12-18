'use strict';
// ================= 英雄外觀設定（KayKit 角色 + 換色 + 配件）=================
const HERO_LOOK = {
  knight: { base: 'Knight_M', show: ['1H_Sword', 'Rectangle_Shield', 'Knight_Helmet', 'Knight_Cape'], anims: { atk: ['1H_Melee_Attack_Chop', '1H_Melee_Attack_Slice_Diagonal'], cast: 'Cheer' } },
  sword: { base: 'Rogue', skin: 'sword', recolor: { hue: 50, sat: 0.75, lit: 1.3, dark: [0.125, 0, 0.25, 0.25] }, show: ['Rogue_Cape'], hold: { r: ['Knight', '1H_Sword'] }, holdMul: 0xbff4ff, holdEmissive: 0x1a8ab0,
    anims: { atk: ['1H_Melee_Attack_Slice_Diagonal', '1H_Melee_Attack_Stab'], cast: '1H_Melee_Attack_Slice_Diagonal' } },
  mage: { base: 'Mage', show: ['2H_Staff', 'Mage_Hat', 'Mage_Cape'], anims: { atk: ['Spellcast_Shoot'], cast: 'Spellcast_Raise' } },
  fox: { base: 'Mage', skin: 'fox', recolor: { hue: 100, sat: 1.1, lit: 1.2 }, show: [], anims: { idle: 'Pose_fox', atk: ['Spellcast_Shoot'], cast: 'Spellcast_Raise' }, extra: 'fox' },
  berserk: { base: 'Barbarian', show: ['2H_Axe', 'Barbarian_Hat', 'Barbarian_Cape'], anims: { idle: '2H_Melee_Idle', atk: ['2H_Melee_Attack_Chop', '2H_Melee_Attack_Slice'], cast: 'Taunt' } },
  ranger: { base: 'Ranger', skin: 'vera', recolor: { hue: -62, sat: 0.95, lit: 0.9 }, noIK: true, show: [], hold: { l: ['Ranger_Bow', 'bow_withString'] }, anims: { atk: ['2H_Ranged_Shoot'], cast: '2H_Ranged_Shoot' } },   // KayKit 2.0 的遊俠（自帶披風與箭筒），骨架與 1.0 相同
  ninja: { base: 'Rogue_Hooded', skin: 'ninja', recolor: { hue: 125, sat: 0.6, lit: 0.5 }, show: ['Knife', 'Knife_Offhand'], anims: { atk: ['Dualwield_Melee_Attack_Slice', 'Dualwield_Melee_Attack_Chop'], cast: 'Throw' }, atkSpeed: 1.8 },
  monk: { base: 'Barbarian', skin: 'monk', recolor: { hue: 185, sat: 1.5, lit: 1.1 }, show: [], anims: { idle: 'Unarmed_Idle', atk: ['Unarmed_Melee_Attack_Punch_A', 'Unarmed_Melee_Attack_Punch_B', 'Unarmed_Melee_Attack_Kick'], cast: 'Unarmed_Melee_Attack_Kick' }, atkSpeed: 1.8 },
  necro: { base: 'Mage', skin: 'necro', recolor: { hue: -130, sat: 0.8, lit: 0.65 }, show: ['Mage_Cape'], hold: { r: ['Mage', 'Spellbook_open'] }, anims: { idle: 'Pose_necro', atk: ['Spellcast_Shoot'], cast: 'Spellcast_Summon' } },
  paladin: { base: 'Knight', skin: 'paladin', recolor: { hue: 215, gray: 45, graySat: 0.5, lit: 1.2 }, show: ['2H_Sword', 'Knight_Cape'], anims: { idle: '2H_Melee_Idle', atk: ['2H_Melee_Attack_Chop', '2H_Melee_Attack_Slice'], cast: 'Spellcast_Raise' } },
  engineer: { base: 'Rogue', skin: 'engineer', recolor: { hue: -110, sat: 1.1, lit: 1.0 }, show: ['1H_Crossbow'], anims: { idle: 'Pose_engineer', atk: ['1H_Ranged_Shoot'], cast: 'Throw' } },
  taoist: { base: 'Mage_M', skin: 'taoist', recolor: { hue: -200, sat: 1.2, lit: 1.1 }, show: [], hold: { r: ['Knight', '1H_Sword'] }, holdMul: 0xd09050, anims: { atk: ['Spellcast_Shoot'], cast: 'Spellcast_Long' } },
};
function heroModel(key) {
  if (ARM_POSE[key]) poseIdleClip(key);
  const look = HERO_LOOK[key], c = makeChar(Object.assign({ shadow: true }, look));
  if (look.extra === 'fox') {
    const w = M(0xfaf6f0), tip = M(0xfff0f8, 0xff80c0);
    for (const s of [-1, 1]) { const e = mk(GEO.cone6, w, s * 0.3, 1.02, 0.05, 0.16, 0.42, 0.1); e.rotation.z = -s * 0.25; c.bones.head.add(e); }
    const tail = mk(GEO.sph, w, 0, -0.02, -0.62, 0.2, 0.2, 0.55); tail.rotation.x = -0.45; c.bones.hips.add(tail);   // 尾巴從腰下面長出來、往後翹（原本位置太高，尾巴尖都快到脖子）
    c.tails = new THREE.Group();
    for (let i = 0; i < 8; i++) { const a = (i - 3.5) * 0.3, t = mk(GEO.sph, tip, Math.sin(a) * 1.0, 0.5 + Math.cos(a) * 0.5, -0.7, 0.16, 0.16, 0.7); t.rotation.set(-1.0, 0, -a); c.tails.add(t); }
    c.tails.visible = false; c.bones.hips.add(c.tails);
    // 掌中狐火：掛在右手上，位置取「待機姿勢時手掌正上方」
    const fl = new THREE.Group(), fm = (col, e) => M(col, e, { transparent: true, opacity: 0.92, roughness: 1 });
    for (const [col, e, r, h] of [[0xff3208, 0x9a1400, 0.13, 0.3], [0xff7a10, 0x8a3000, 0.09, 0.22], [0xffd860, 0x806000, 0.05, 0.13]]) { const b = mk(GEO.sph, fm(col, e), 0, 0, 0, r, r, r), t = mk(GEO.cone, fm(col, e), 0, r * 0.55 + h / 2, 0, r * 0.88, h, r * 0.88); b.castShadow = t.castShadow = false; fl.add(b, t); }
    if (typeof glowMat === 'function') { const gs = new THREE.Sprite(glowMat(0xff6a20, 0.45)); gs.scale.setScalar(0.8); fl.add(gs); }
    c.mixer.update(0.3); c.root.updateMatrixWorld(true); const slot = c.bones.handslotr, wp = slot.getWorldPosition(new THREE.Vector3()); wp.y += 0.34;
    const hold = new THREE.Group(); hold.position.copy(slot.worldToLocal(wp)); slot.add(hold); hold.add(fl); c.root.updateMatrixWorld(true); fl.quaternion.copy(hold.getWorldQuaternion(new THREE.Quaternion()).invert()); c.flame = fl; c.flameHold = hold;
  }
  if (HERO_PARTS[key]) HERO_PARTS[key](c.bones, c);
  return c;
}
// ---------- 每位英雄專屬的造型零件（掛在骨頭上，會跟著動作一起動）----------
// 十二位英雄共用五種身體模型，靠這些零件把輪廓拉開。座標是骨頭的本地座標：head 的原點在脖子，頭頂大約 y=1.0、臉朝 +z。
const HOOD_GEO = new THREE.SphereGeometry(0.6, 20, 12, Math.PI * 0.78, Math.PI * 1.44, 0, Math.PI * 0.76);
const GOG = { y: 0.64, tilt: -0.2, rx: 0.5, rz: 0.5 };
// 專屬待機姿勢：一般待機的呼吸起伏，右手換成從別的動作裡取出來的某一格（from='l' 表示拿左手的姿勢鏡射到右手）
const ARM_POSE = { engineer: { clip: '1H_Ranged_Shoot', t: 0.3, from: 'r' }, necro: { clip: 'Spellcast_Long', t: 0.5, from: 'l' }, fox: { clip: 'Spellcast_Long', t: 0.5, from: 'l' } };   // 墨翎舉弩瞄準、莫緹絲把書捧在身前、白綾右手掌心向上托著狐火
function poseIdleClip(key) {
  const name = 'Pose_' + key, P = ARM_POSE[key]; if (CLIPS[name]) return; const idle = CLIPS.Idle, src = CLIPS[P.clip], arm = /^(upperarm|lowerarm|wrist|hand)r\.quaternion$/;
  const tracks = idle.tracks.filter(t => !arm.test(t.name));
  for (const t of src.tracks) { const m = /^(upperarm|lowerarm|wrist|hand)([lr])\.quaternion$/.exec(t.name); if (!m || m[2] !== P.from) continue;
    const v = Array.from(t.createInterpolant().evaluate(src.duration * P.t)); if (P.from === 'l') { v[1] = -v[1]; v[2] = -v[2]; }
    tracks.push(new THREE.QuaternionKeyframeTrack(m[1] + 'r.quaternion', [0, idle.duration], v.concat(v))); }
  CLIPS[name] = new THREE.AnimationClip(name, idle.duration, tracks);
}
// 只做前面那一段（後腦那段會從兜帽後面露出來）
const MASK_GEO = new THREE.CylinderGeometry(1, 0.7, 1, 24, 1, false, -Math.PI * 0.6, Math.PI * 1.2);
const HERO_PARTS = {
  // 薇拉：馬尾、兩側髮束、綠色髮帶與一根羽毛（身體是 KayKit 2.0 的遊俠，鬍子在打包時已拿掉）；弓弦會跟著射擊動作拉開
  ranger(b, c) { const hair = M(0x701e0a), band = M(0x2e8b57, 0x0a2a18), feather = M(0xf4f0e0), tipc = M(0xd04030), dark = M(0x2a0c04);
    b.head.add(mk(GEO.sph, hair, 0, 0.2, -0.27, 0.47, 0.5, 0.26));   // 披到肩膀的後髮
    b.head.add(mk(GEO.sph, band, 0, 0.8, -0.46, 0.11, 0.11, 0.09));
    const t1 = mk(GEO.sph, hair, 0, 0.7, -0.6, 0.15, 0.2, 0.15), t2 = mk(GEO.sph, hair, 0, 0.36, -0.7, 0.13, 0.38, 0.12); t2.rotation.x = 0.1; t1.userData.lkTail = t2.userData.lkTail = true; b.head.add(t1, t2);   // 馬尾（遊戲裡換成會飄的那條，見 looks2.js 的 LOOK_HAIR）
    for (const s of [-1, 1]) { const br = mk(GEO.box, dark, s * 0.2, 0.53, 0.455, 0.1, 0.022, 0.02); br.rotation.z = s * 0.14; b.head.add(br); }   // 細眉（原本的粗眉在打包時拿掉了）
    const f = mk(GEO.cone6, feather, 0.5, 0.86, -0.2, 0.05, 0.42, 0.02); f.rotation.set(-0.5, 0, -0.55); b.head.add(f); const ft = mk(GEO.cone6, tipc, 0.62, 1.0, -0.3, 0.035, 0.12, 0.015); ft.rotation.set(-0.5, 0, -0.55); b.head.add(ft);
    const bow = b.handslotl && b.handslotl.children.find(o => o.isMesh && o.morphTargetInfluences);
    if (bow) { bow.scale.setScalar(0.85); bow.material = bow.material.clone(); bow.material.morphTargets = true; bow.material.morphNormals = true; c.bow = bow; } },
  // 艾德溫：頭盔上的紅色盔纓
  knight(b) { const red = M(0xc0281e, 0x300804); for (let i = 0; i < 4; i++) b.head.add(mk(GEO.sph, red, 0, 1.1 - i * 0.02, 0.14 - i * 0.14, 0.07, 0.16 - i * 0.015, 0.12)); },
  // 瑟蓮：頭頂光環＋背後一對小光翼
  paladin(b) { const gold = M(0xffe08a, 0xc08a20), white = M(0xfffaf0, 0x505040);
    const halo = mk(GEO.torus, gold, 0, 1.3, -0.02, 0.36); halo.rotation.x = Math.PI / 2; halo.castShadow = false; b.head.add(halo);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const w = mk(GEO.sph, white, s * (0.3 + i * 0.13), 0.34 - i * 0.12, -0.3, 0.09, 0.36 - i * 0.07, 0.05); w.rotation.z = -s * (0.5 + i * 0.3); b.chest.add(w); } },
  // 無塵：戒疤、白鬍子、胸前一串大佛珠
  monk(b) { const bead = M(0x6a3a1a, 0x100600), white = M(0xf2f0ea), dot = M(0x8a4a3a);
    for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, f = Math.max(0, Math.cos(a)); b.chest.add(mk(GEO.sph, bead, Math.sin(a) * 0.3, 0.2 - f * 0.2, Math.cos(a) * 0.2 + 0.03 + f * 0.1, 0.07)); }
    b.chest.add(mk(GEO.sph, M(0xd0a030, 0x503000), 0, -0.07, 0.34, 0.09));
    for (const [x, y] of [[-0.09, 0.9], [0.09, 0.9], [-0.09, 0.8], [0.09, 0.8], [0, 0.85], [0, 0.95]]) b.head.add(mk(GEO.sph, dot, x, y, 0.36 + (0.95 - y) * 0.25, 0.022));
    const beard = mk(GEO.cone6, white, 0, 0.14, 0.4, 0.17, 0.36, 0.1); beard.rotation.x = Math.PI; b.head.add(beard);
    for (const s of [-1, 1]) { const br = mk(GEO.sph, white, s * 0.17, 0.62, 0.45, 0.1, 0.035, 0.04); br.rotation.z = s * 0.35; b.head.add(br); } },
  // 玄霄：斗笠＋長鬚，背後插一面令旗
  taoist(b) { const straw = M(0xc9a560), dark = M(0x1a1612), red = M(0xb02a20, 0x300804);
    b.head.add(mk(GEO.cone, straw, 0, 1.0, 0, 0.82, 0.3, 0.82), mk(GEO.cyl8, M(0x8a6a30), 0, 1.16, 0, 0.07, 0.08, 0.07));
    const beard = mk(GEO.cone, dark, 0, 0.02, 0.4, 0.15, 0.42, 0.08); beard.rotation.x = Math.PI; b.head.add(beard);
    for (const s of [-1, 1]) { const m = mk(GEO.sph, dark, s * 0.11, 0.3, 0.47, 0.09, 0.03, 0.03); m.rotation.z = -s * 0.45; b.head.add(m); }
    const pole = mk(GEO.cyl8, M(0x5a3a1a), 0.2, 0.45, -0.3, 0.025, 1.3, 0.025); pole.rotation.z = -0.25; b.chest.add(pole);
    const flag = mk(GEO.box, red, 0.42, 0.85, -0.3, 0.3, 0.38, 0.02); flag.rotation.z = -0.25; b.chest.add(flag); b.chest.add(mk(GEO.box, M(0xffe08a, 0x806010), 0.42, 0.85, -0.288, 0.05, 0.28, 0.01)); },
  // 莫緹絲：兜帽、彎角、額前一顆魂火寶石
  necro(b, c) { const book = b.handslotr && b.handslotr.children.find(o => o.isMesh && o.name === 'Spellbook_open');
    // 書：縮小一點，攤開托在右手掌上，書頁朝上並往自己這邊斜（自己在看書，不是拿給別人看）。書的模型：x=左右兩頁、y=書脊、+z=書頁那一面
    if (book) { c.mixer.update(0.3); c.root.updateMatrixWorld(true); const a = 0.6, S = 0.68, n = new THREE.Vector3(0, Math.cos(a), -Math.sin(a)), sp = new THREE.Vector3(0, Math.sin(a), Math.cos(a));
      const qw = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(-1, 0, 0), sp, n)), slot = b.handslotr;
      book.quaternion.copy(slot.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(qw)); book.scale.setScalar(S);
      book.position.copy(slot.worldToLocal(slot.getWorldPosition(new THREE.Vector3()).addScaledVector(n, 0.088 * S + 0.02).addScaledVector(sp, 0.04))); }
    const cloth = M(0x0f2a20, 0x020806, { side: THREE.DoubleSide, roughness: 0.9 }), soul = M(0x7dffb0, 0x30d080);
    const hood = new THREE.Mesh(HOOD_GEO, cloth); hood.position.set(0, 0.5, 0.02); hood.scale.set(1.04, 1.08, 1.06); hood.castShadow = true; b.head.add(hood);
    const tip = mk(GEO.cone6, cloth, 0, 1.12, -0.3, 0.2, 0.42, 0.2); tip.rotation.x = -1.0; b.head.add(tip);
    const gem = mk(GEO.octa, soul, 0, 0.98, 0.42, 0.07, 0.1, 0.05); gem.castShadow = false; b.head.add(gem); },
  // 凌雲：髮髻插玉簪，背後兩條飄帶
  sword(b) { const hair = M(0x030304, 0, { roughness: 0.55 }), tie = M(0x10309a, 0x040c30);   // 黑長髮、後腦高馬尾、藍色蝴蝶結（對照封面圖）
    b.head.add(mk(GEO.sph, hair, 0, 0.22, -0.26, 0.48, 0.52, 0.27));   // 披到肩膀的後髮
    for (let i = 0; i <= 20; i++) { const t = i / 20, y = 0.8 - 1.3 * t, z = -0.5 - 0.3 * Math.sin(Math.min(1, t * 1.6) * Math.PI / 2) + 0.08 * t * t, r = 0.17 * (1 - 0.62 * t * t);   // 馬尾：一串很密的球疊成一條順的髮束，越往下越細
      const sp = mk(GEO.sph, hair, 0, y, z, r, r * 1.25, r * 0.9); sp.userData.lkTail = true; b.head.add(sp); }
    b.head.add(mk(GEO.sph, tie, 0, 0.82, -0.5, 0.075, 0.075, 0.075));
    for (const s of [-1, 1]) { const bow = mk(GEO.octa, tie, s * 0.17, 0.86, -0.5, 0.16, 0.11, 0.035); bow.rotation.z = s * 0.35; b.head.add(bow); const end = mk(GEO.box, tie, s * 0.08, 0.6, -0.6, 0.055, 0.34, 0.02); end.rotation.set(0.25, 0, s * 0.22); b.head.add(end); } },
  // 白綾：後腦一個大紅蝴蝶結，胸前掛鈴鐺（狐耳、狐尾另外做）
  fox(b) { const red = M(0xd8283a, 0x400810), gold = M(0xffd24a, 0x805010);
    for (const s of [-1, 1]) { const w = mk(GEO.cone6, red, s * 0.2, 0.62, -0.5, 0.2, 0.34, 0.08); w.rotation.z = s * Math.PI / 2; b.head.add(w); const t = mk(GEO.box, red, s * 0.09, 0.3, -0.52, 0.08, 0.4, 0.02); t.rotation.z = s * 0.2; b.head.add(t); }
    b.head.add(mk(GEO.sph, red, 0, 0.62, -0.5, 0.08)); b.chest.add(mk(GEO.sph, gold, 0, 0.2, 0.3, 0.08)); },
  // 墨翎：額頭上的護目鏡，背著機關箱（齒輪＋發光的管子）
  engineer(b) { const brass = M(0xc89a3a, 0x3a2400, { metalness: 0.8, roughness: 0.3 }), frame = M(0x5a3c10, 0x120a00, { metalness: 0.7, roughness: 0.4 }), glass = M(0x146a80, 0x0c4458, { metalness: 0.3, roughness: 0.15 }), leather = M(0x150b06, 0, { roughness: 1 }), wood = M(0x7a5230);
    // 護目鏡推在額頭上：皮帶貼著頭、前高後低，兩片深色鏡片加鏡框與鼻樑
    const gg = new THREE.Group(); gg.position.set(0, GOG.y, 0); gg.rotation.x = GOG.tilt; b.head.add(gg);
    const strap = mk(GEO.torus, leather, 0, 0, 0, GOG.rx, GOG.rz, 1.1); strap.rotation.x = Math.PI / 2; gg.add(strap);
    for (const s of [-1, 1]) { const f = mk(GEO.cyl, frame, s * 0.19, 0, GOG.rz - 0.02, 0.17, 0.1, 0.15); f.rotation.x = Math.PI / 2; gg.add(f); const l = mk(GEO.cyl, glass, s * 0.19, 0, GOG.rz + 0.035, 0.125, 0.02, 0.108); l.rotation.x = Math.PI / 2; l.castShadow = false; gg.add(l); }
    gg.add(mk(GEO.box, frame, 0, 0, GOG.rz, 0.1, 0.07, 0.07));
    b.chest.add(mk(GEO.box, wood, 0, 0.12, -0.34, 0.46, 0.5, 0.24), mk(GEO.box, brass, 0, 0.36, -0.34, 0.5, 0.05, 0.27), mk(GEO.box, brass, 0, -0.1, -0.34, 0.5, 0.05, 0.27));
    const gear = mk(GEO.torus, brass, 0, 0.12, -0.48, 0.15, 0.15, 0.5); b.chest.add(gear); b.chest.add(mk(GEO.cyl8, brass, 0, 0.12, -0.48, 0.05, 0.05, 0.05));
    const pipe = mk(GEO.cyl8, M(0x5a6068, 0, { metalness: 0.7, roughness: 0.4 }), 0.17, 0.52, -0.38, 0.04, 0.42, 0.04); b.chest.add(pipe); const tip = mk(GEO.sph, M(0xff8a30, 0xd04000), 0.17, 0.76, -0.38, 0.06); tip.castShadow = false; b.chest.add(tip); },
  // 夜鴉：蒙面、護額、脖子上的紅圍巾拖著兩條尾巴
  ninja(b) { const dark = M(0x07050b, 0, { roughness: 1 }), red = M(0xb0202a, 0x300408);
    b.head.add(mk(MASK_GEO, dark, 0, 0.142, 0, 0.485, 0.336, 0.54));   // 蒙面巾：上寬下窄的圓筒，順著下巴往內收，才不會從兜帽下緣穿出去；上緣平切在眼睛下面
    b.chest.add(mk(GEO.cyl, red, 0, 0.26, 0.01, 0.31, 0.15, 0.27));
    for (const s of [-1, 1]) { const t = mk(GEO.box, red, s * 0.1, 0.02, -0.42, 0.11, 0.62, 0.025); t.rotation.set(0.55, 0, s * 0.18); b.chest.add(t); } },
  // 薇拉：兜帽上的羽毛，背後的箭筒
  // 布蘭：獸牙項鍊＋臉上的戰紋
  berserk(b) { const tusk = M(0xf0e8d0);
    for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.42, t = mk(GEO.cone6, tusk, Math.sin(a) * 0.3, 0.14 - Math.cos(a) * 0.06, Math.cos(a) * 0.26 + 0.05, 0.045, 0.16, 0.045); t.rotation.x = Math.PI; b.chest.add(t); } },
};

// ================= 敵人（骷髏系，染成虛蝕色）=================
const ENEMY_LOOK = {
  crawler: { base: 'Skeleton_Minion', skin: 'v1', recolor: { all: true, gray: 275, graySat: 0.45, hue: 200, lit: 0.8 }, show: ['Skeleton_Minion_Cloak'], anims: { atk: ['Unarmed_Melee_Attack_Punch_A', 'Unarmed_Melee_Attack_Punch_B'], run: 'Running_A', die: 'Death_C_Skeletons' } },
  runner: { base: 'Skeleton_Rogue', skin: 'v2', recolor: { all: true, gray: 195, graySat: 0.45, hue: 120, lit: 0.75 }, show: ['Skeleton_Rogue_Hood', 'Skeleton_Rogue_Cape'], hold: { r: ['Rogue', 'Knife'], l: ['Rogue', 'Knife_Offhand'] },
    anims: { atk: ['Dualwield_Melee_Attack_Slice', '1H_Melee_Attack_Stab'], die: 'Death_C_Skeletons' }, atkSpeed: 1.8 },
  brute: { base: 'Skeleton_Warrior', skin: 'v3', recolor: { all: true, gray: 300, graySat: 0.4, hue: 240, lit: 0.7 }, show: ['Skeleton_Warrior_Helmet', 'Skeleton_Warrior_Cloak'], hold: { r: ['Barbarian', '1H_Axe'], l: ['Knight', 'Spike_Shield'] },
    anims: { atk: ['1H_Melee_Attack_Chop', '1H_Melee_Attack_Slice_Diagonal'], run: 'Walking_D_Skeletons', die: 'Death_C_Skeletons' } },
  caster: { base: 'Skeleton_Mage', skin: 'v4', recolor: { all: true, gray: 250, graySat: 0.5, hue: 160, lit: 0.8 }, show: ['Skeleton_Mage_Hat'], hold: { r: ['Mage', '2H_Staff'] }, anims: { atk: ['Spellcast_Shoot'], die: 'Death_C_Skeletons' } },
  elite: { base: 'Skeleton_Warrior', skin: 'elite', recolor: { all: true, gray: 28, graySat: 0.6, hue: 30, lit: 0.75 }, emissive: 0x201000, show: ['Skeleton_Warrior_Helmet', 'Skeleton_Warrior_Cloak'], hold: { r: ['Knight', '2H_Sword'] },
    anims: { idle: '2H_Melee_Idle', atk: ['2H_Melee_Attack_Chop', '2H_Melee_Attack_Slice'], run: 'Walking_D_Skeletons', die: 'Death_A' }, atkSpeed: 1.1, shadow: true },
  boss: { base: 'Skeleton_Warrior', skin: 'boss', recolor: { all: true, gray: 350, graySat: 0.55, hue: 280, lit: 0.6 }, emissive: 0x280818, show: ['Skeleton_Warrior_Helmet', 'Skeleton_Warrior_Cloak'], hold: { r: ['Barbarian', '2H_Axe'] },
    anims: { idle: '2H_Melee_Idle', atk: ['2H_Melee_Attack_Chop', '2H_Melee_Attack_Slice'], run: 'Walking_D_Skeletons', die: 'Death_A' }, atkSpeed: 1.0, shadow: true },
};
const EYE_MAT = new THREE.MeshBasicMaterial({ color: 0xff40f0, skinning: true });
const BLOB_MAT = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32, depthWrite: false });
function enemyModel(type, col) {
  const look = ENEMY_LOOK[type], c = makeChar(Object.assign({}, look, col ? { skin: 'boss' + col, mul: new THREE.Color(col).lerp(new THREE.Color(0xffffff), 0.55) } : null));
  c.model.traverse(o => { if (o.isSkinnedMesh && /Eyes/.test(o.name)) o.material = EYE_MAT; });
  if (!look.shadow) { const b = new THREE.Mesh(DISC_GEO, BLOB_MAT); b.rotation.x = -Math.PI / 2; b.position.y = 0.04; b.scale.setScalar(0.75); c.root.add(b); }
  if (type === 'boss') { const ar = mk(GEO.torus, M(0xff3060, 0xff3060), 0, 0.12, 0, 1.3); ar.rotation.x = Math.PI / 2; ar.castShadow = false; c.root.add(ar); }
  return { root: c.root, char: c, anim: animChar };
}
// 咒魂師召喚的友方骷髏弓箭手（亡者之地覺醒）
function allySkeletonArcherModel() {
  const c = makeChar({ base: 'Skeleton_Rogue', skin: 'ally', recolor: { all: true, gray: 140, graySat: 0.4, hue: 60, lit: 0.95 }, emissive: 0x08301a, show: ['Skeleton_Rogue_Hood'], hold: { r: ['Rogue_Hooded', '2H_Crossbow'] },
    anims: { atk: ['2H_Ranged_Shoot'], die: 'Death_C_Skeletons' } });
  c.root.scale.setScalar(0.88); c.play('Spawn_Ground_Skeletons', true, 1.6);
  return { root: c.root, char: c, anim: animChar };
}
// 咒魂師召喚的友方骷髏
function allySkeletonModel() {
  const c = makeChar({ base: 'Skeleton_Warrior', skin: 'ally', recolor: { all: true, gray: 140, graySat: 0.4, hue: 60, lit: 0.95 }, emissive: 0x08301a, show: ['Skeleton_Warrior_Helmet'], hold: { r: ['Knight', '1H_Sword'] },
    anims: { atk: ['1H_Melee_Attack_Chop', '1H_Melee_Attack_Slice_Diagonal'], die: 'Death_C_Skeletons' } });
  c.root.scale.setScalar(0.9); c.play('Spawn_Ground_Skeletons', true, 1.6);
  return { root: c.root, char: c, anim: animChar };
}

// 靈狐模型（式神與大妖狐共用）：全部用圓滑的球體與細分圓錐組成，避免方塊感
// o: { fur, glow, mark, eye, op, tails, s }
function foxModel(o) {
  const root = new THREE.Group(), fur = M(o.fur, o.glow || 0, o.op ? { transparent: true, opacity: o.op } : undefined), mark = M(o.mark, o.markGlow || 0), dark = M(0x2a0a04), eyeM = M(o.eye, o.eye), legs = [], tails = [];
  const body = new THREE.Group(); root.add(body);
  // 身體：前後兩顆拉長的球＋腹部，胸前一圈毛
  body.add(mk(GEO.sph, fur, 0, 0.95, -0.15, 0.36, 0.34, 0.58), mk(GEO.sph, fur, 0, 1.02, 0.3, 0.34, 0.38, 0.42), mk(GEO.sph, fur, 0, 0.84, 0.05, 0.3, 0.26, 0.5));
  for (let i = 0; i < 7; i++) { const a = (i / 6 - 0.5) * 2.4; body.add(mk(GEO.sph, fur, Math.sin(a) * 0.26, 1.1 + Math.cos(a) * 0.04, 0.52 + Math.cos(a) * 0.08, 0.13, 0.17, 0.12)); }
  body.add(mk(GEO.sph, fur, 0, 1.3, 0.62, 0.2, 0.26, 0.22));
  for (const s of [-1, 1]) { const st = mk(GEO.sph, mark, s * 0.31, 1.0, 0.05, 0.035, 0.05, 0.32); body.add(st); }
  // 頭：圓頭、細長吻部、黑鼻、兩頰的毛、尖耳
  const head = new THREE.Group(); head.position.set(0, 1.5, 0.8); body.add(head);
  head.add(mk(GEO.sph, fur, 0, 0, 0, 0.26, 0.24, 0.27));
  const sn = mk(GEO.cone, fur, 0, -0.04, 0.32, 0.14, 0.4, 0.11); sn.rotation.x = Math.PI / 2; head.add(sn);
  head.add(mk(GEO.sph, fur, 0, -0.02, 0.2, 0.17, 0.14, 0.17), mk(GEO.sph, dark, 0, -0.01, 0.52, 0.045));
  const jaw = new THREE.Group(); jaw.position.set(0, -0.11, 0.1); head.add(jaw); jaw.add(mk(GEO.sph, fur, 0, -0.02, 0.18, 0.11, 0.045, 0.22));
  const mouth = mk(GEO.sph, M(0xc02a10, 0x601004), 0, -0.1, 0.27, 0.09, 0.04, 0.15); head.add(mouth); mouth.visible = false;
  for (const s of [-1, 1]) {
    head.add(mk(GEO.sph, fur, s * 0.2, -0.08, 0.04, 0.13, 0.12, 0.13));
    const ear = mk(GEO.cone, fur, s * 0.14, 0.3, -0.04, 0.1, 0.36, 0.07); ear.rotation.z = -s * 0.28; head.add(ear);
    const ein = mk(GEO.cone, mark, s * 0.135, 0.27, 0.0, 0.05, 0.24, 0.03); ein.rotation.z = -s * 0.28; head.add(ein);
    const ey = mk(GEO.sph, eyeM, s * 0.11, 0.06, 0.22, 0.05, 0.022, 0.03); ey.rotation.z = s * 0.35; head.add(ey);
    const ck = mk(GEO.sph, mark, s * 0.16, 0.0, 0.25, 0.018, 0.018, 0.09); ck.rotation.y = s * 0.5; head.add(ck); }
  head.add(mk(GEO.sph, mark, 0, 0.17, 0.21, 0.03, 0.06, 0.02));
  // 腳：大腿球＋往下變細的小腿＋腳掌
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const g = new THREE.Group(); g.position.set(sx * 0.19, 0.92, sz * 0.38 + (sz > 0 ? 0.04 : -0.06)); g.add(mk(GEO.sph, fur, 0, -0.08, 0, 0.13, 0.2, 0.15), mk(GEO.taper, fur, 0, -0.5, 0, 0.1, 0.7, 0.1), mk(GEO.sph, fur, 0, -0.86, 0.04, 0.09, 0.06, 0.12)); body.add(g); legs.push(g); }
  // 尾巴：每條由 4 顆漸大再漸細的球串起來，尾端是彩色毛尖
  const n = o.tails || 3, spread = n > 1 ? 1.1 : 0;
  for (let i = 0; i < n; i++) { const a = n > 1 ? (i / (n - 1) - 0.5) * spread : 0, g = new THREE.Group(); g.position.set(0, 1.08, -0.62); g.rotation.set(-1.1, a, 0);
    g.add(mk(GEO.sph, fur, 0, 0, -0.3, 0.16, 0.16, 0.36), mk(GEO.sph, fur, 0, 0.05, -0.72, 0.24, 0.24, 0.5), mk(GEO.sph, mark, 0, 0.1, -1.16, 0.15, 0.15, 0.22)); body.add(g); tails.push({ g, a, ph: i * 1.7 }); }
  root.traverse(c => { if (c.isMesh) c.castShadow = !o.op; });
  root.scale.setScalar(o.s || 1);
  let open = 0;
  return { root, anim(u, dt) { if (u.moving) u.walkPh += dt * 13; const s = u.moving ? Math.sin(u.walkPh) * 0.6 : 0; legs.forEach((l, i) => l.rotation.x = (i === 0 || i === 3) ? s : -s);
    const t = G.t; for (const q of tails) { q.g.rotation.y = q.a + Math.sin(t * 2.2 + q.ph) * 0.2; q.g.rotation.x = -1.1 + Math.sin(t * 1.7 + q.ph) * 0.12; }
    const br = u.br && u.br.on > 0; open += ((br ? 0.55 : 0) - open) * Math.min(1, dt * 12); jaw.rotation.x = open; mouth.visible = open > 0.15;
    head.rotation.x = br ? 0.18 : Math.sin(t * 2) * 0.04; body.position.y = u.moving ? Math.abs(Math.sin(u.walkPh)) * 0.05 : 0; } };
}
// 白綾的式神：半透明的藍白靈狐，兩條尾巴
function spiritFoxModel() { return foxModel({ fur: 0xe6f6ff, glow: 0x2a6aa8, op: 0.9, mark: 0x6ad0ff, markGlow: 0x2080c0, eye: 0xffffff, tails: 2, s: 0.82 }); }
// 墨翎的機關巨獸：英雄坐進駕駛艙，外面是雙足機甲（兩隻手臂是砲管，覺醒後肩上多兩座飛彈艙）
function mechModel() {
  const root = new THREE.Group(), iron = M(0x5a6068, 0, { metalness: 0.75, roughness: 0.38 }), dark = M(0x2e3238, 0, { metalness: 0.7, roughness: 0.45 }), paint = M(0xd8762a, 0x2a1000, { metalness: 0.3, roughness: 0.5 }),
    brass = M(0xc89a3a, 0x3a2400, { metalness: 0.8, roughness: 0.3 }), glow = M(0xffa040, 0xff7010), legs = [], arms = [];
  const top = new THREE.Group(); root.add(top);
  // 腿：髖關節→大腿→膝關節→小腿→腳板
  for (const s of [-1, 1]) { const hip = new THREE.Group(); hip.position.set(s * 0.5, 1.6, 0); root.add(hip);
    hip.add(mk(GEO.sph, dark, 0, 0, 0, 0.2), mk(GEO.box, paint, 0, -0.38, 0, 0.32, 0.62, 0.38));
    const knee = new THREE.Group(); knee.position.y = -0.72; hip.add(knee); knee.add(mk(GEO.sph, dark, 0, 0, 0, 0.17), mk(GEO.box, iron, 0, -0.38, -0.02, 0.28, 0.66, 0.3), mk(GEO.box, paint, 0, -0.2, 0.17, 0.3, 0.3, 0.06), mk(GEO.box, dark, 0, -0.8, 0.08, 0.42, 0.16, 0.66));
    legs.push({ hip, knee, s }); }
  // 骨盆與駕駛艙：背板、兩側護板、前方低護板，英雄站在裡面
  top.add(mk(GEO.box, dark, 0, 1.62, 0, 1.15, 0.28, 0.72), mk(GEO.box, paint, 0, 2.15, -0.44, 1.3, 1.05, 0.16), mk(GEO.box, iron, 0, 1.92, 0.4, 1.3, 0.42, 0.12));
  for (const s of [-1, 1]) top.add(mk(GEO.box, iron, s * 0.66, 2.0, -0.02, 0.14, 0.72, 0.84), mk(GEO.box, brass, s * 0.66, 2.38, -0.02, 0.16, 0.06, 0.86));
  top.add(mk(GEO.box, brass, 0, 2.12, 0.47, 1.32, 0.06, 0.14));
  for (const s of [-1, 1]) { const p = mk(GEO.cyl8, dark, s * 0.36, 2.85, -0.58, 0.09, 0.62, 0.09); top.add(p); const f = mk(GEO.sph, glow, s * 0.36, 3.18, -0.58, 0.07); f.castShadow = false; top.add(f); }
  // 手臂：肩甲＋上臂＋砲管
  for (const s of [-1, 1]) { const sh = new THREE.Group(); sh.position.set(s * 0.92, 2.42, -0.05); top.add(sh);
    sh.add(mk(GEO.sph, paint, 0, 0.05, 0, 0.32, 0.26, 0.34), mk(GEO.box, iron, 0, -0.34, 0, 0.22, 0.5, 0.24));
    const gun = new THREE.Group(); gun.position.set(0, -0.62, 0.05); sh.add(gun);
    const tube = mk(GEO.cyl, dark, 0, 0, 0.32, 0.16, 0.95, 0.16); tube.rotation.x = Math.PI / 2; gun.add(tube);
    const muz = mk(GEO.cyl, brass, 0, 0, 0.82, 0.2, 0.12, 0.2); muz.rotation.x = Math.PI / 2; gun.add(muz);
    gun.add(mk(GEO.box, paint, 0, 0.13, 0.1, 0.24, 0.12, 0.5)); arms.push({ sh, gun, s }); }
  // 飛彈艙（覺醒後才顯示）
  const pods = new THREE.Group(); pods.visible = false; top.add(pods);
  for (const s of [-1, 1]) { pods.add(mk(GEO.box, iron, s * 0.92, 2.95, -0.15, 0.5, 0.42, 0.56), mk(GEO.box, brass, s * 0.92, 3.17, -0.15, 0.52, 0.05, 0.58));
    for (const [dx, dy] of [[-0.12, -0.08], [0.12, -0.08], [-0.12, 0.1], [0.12, 0.1]]) { const t = mk(GEO.cone, M(0xd03020, 0x400800), s * 0.92 + dx, 2.95 + dy, 0.16, 0.07, 0.16, 0.07); t.rotation.x = Math.PI / 2; pods.add(t); } }
  let rec = 0;
  return { root, pods, anim(u, dt) { root.position.set(u.x, 0, u.z); root.rotation.y = u.face;
    if (u.moving) u.mechPh = (u.mechPh || 0) + dt * 8; const ph = u.mechPh || 0, w = u.moving ? 1 : 0;
    for (const l of legs) { const s = Math.sin(ph + (l.s > 0 ? Math.PI : 0)) * w; l.hip.rotation.x = s * 0.45; l.knee.rotation.x = Math.max(0, -s) * 0.7; }
    top.position.y = u.moving ? Math.abs(Math.sin(ph)) * 0.08 : Math.sin(G.t * 2) * 0.02;
    if (u.swingT > 0.2) rec = 0.22; rec = Math.max(0, rec - dt * 1.4); for (const a of arms) a.gun.position.z = 0.05 - rec;
    if (u.target && u.target.alive) { const da = Math.atan2(u.target.x - u.x, u.target.z - u.z) - u.face; for (const a of arms) a.sh.rotation.y = Math.atan2(Math.sin(da), Math.cos(da)) * 0.4; } } };
}
// 機關師的弩臺
function turretModel() {
  const root = new THREE.Group(), wood = M(0x7a5230), iron = M(0x5a6068, 0, { metalness: 0.7, roughness: 0.4 }), head = new THREE.Group();
  for (let i = 0; i < 3; i++) { const a = i * 2.094, l = mk(GEO.cyl8, wood, Math.cos(a) * 0.5, 0.55, Math.sin(a) * 0.5, 0.07, 1.3, 0.07); l.rotation.z = Math.cos(a) * 0.45; l.rotation.x = -Math.sin(a) * 0.45; root.add(l); }
  head.position.y = 1.25; head.add(mk(GEO.box, wood, 0, 0, 0.1, 0.22, 0.2, 1.3), mk(GEO.box, iron, 0, 0.05, 0.55, 1.5, 0.08, 0.12), mk(GEO.sph, M(0xff8a30, 0xc04000), 0, 0.2, -0.3, 0.14));
  root.add(head);
  return { root, anim(u) { if (u.target) head.rotation.y = Math.atan2(u.target.x - u.x, u.target.z - u.z) - u.mesh.rotation.y; head.position.z = u.swingT > 0 ? -0.15 : 0; } };
}

// 機關師覺醒後的砲臺：石座＋木製砲架＋鐵砲管，開砲時砲管後座
function cannonModel() {
  const root = new THREE.Group(), stone = M(0x7a7a80), wood = M(0x7a5230), iron = M(0x3a3e46, 0, { metalness: 0.8, roughness: 0.35 }), brass = M(0xc89a3a, 0x3a2400, { metalness: 0.8, roughness: 0.3 }), head = new THREE.Group(), barrel = new THREE.Group();
  root.add(mk(GEO.cyl8, stone, 0, 0.16, 0, 0.85, 0.32, 0.85), mk(GEO.cyl8, M(0x5a5a60), 0, 0.34, 0, 0.7, 0.06, 0.7));
  head.position.y = 0.37; root.add(head);
  for (const s of [-1, 1]) { head.add(mk(GEO.box, wood, s * 0.33, 0.3, -0.05, 0.13, 0.5, 0.95));
    for (const z of [-0.32, 0.3]) { const w = mk(GEO.cyl, iron, s * 0.45, 0.22, z, 0.24, 0.09, 0.24); w.rotation.z = Math.PI / 2; head.add(w); } }
  barrel.position.set(0, 0.62, 0); barrel.rotation.x = -0.18; head.add(barrel);
  const tube = mk(GEO.taper, iron, 0, 0, 0.35, 0.22, 1.5, 0.22); tube.rotation.x = Math.PI / 2; barrel.add(tube);
  const muz = mk(GEO.cyl, brass, 0, 0, 1.08, 0.27, 0.16, 0.27); muz.rotation.x = Math.PI / 2; barrel.add(muz);
  const hole = mk(GEO.cyl, M(0x0a0a0c), 0, 0, 1.17, 0.16, 0.02, 0.16); hole.rotation.x = Math.PI / 2; barrel.add(hole);
  for (const z of [-0.05, 0.55]) { const b = mk(GEO.cyl, brass, 0, 0, z, 0.25, 0.07, 0.25); b.rotation.x = Math.PI / 2; barrel.add(b); }
  barrel.add(mk(GEO.sph, iron, 0, 0, -0.42, 0.24), mk(GEO.sph, brass, 0, 0, -0.66, 0.08));
  const fuse = mk(GEO.sph, M(0xff8a30, 0xd04000), 0, 0.2, -0.38, 0.06); fuse.castShadow = false; barrel.add(fuse);
  let rec = 0;
  return { root, anim(u, dt) { if (u.target) head.rotation.y = Math.atan2(u.target.x - u.x, u.target.z - u.z) - u.mesh.rotation.y;
    if (u.swingT > 0.15) rec = 0.28; rec = Math.max(0, rec - dt * 1.2); barrel.position.z = -rec; fuse.scale.setScalar(0.06 * (1 + Math.sin(G.t * 20) * 0.3)); } };
}

// ================= 防禦塔 =================
const TOWER_ENV = { arrow: 'building_tower_A_red', arcane: 'building_tower_B_blue', frost: 'building_tower_A_blue', thunder: 'building_tower_B_yellow' };
function towerModel(type) {
  const root = new THREE.Group(), head = new THREE.Group(), tall = type === 'arcane' || type === 'thunder';
  root.add(envModel(TOWER_ENV[type], tall ? 7.2 : 6));
  head.position.y = tall ? 7.4 : 6.2;
  if (type === 'arcane') { const orb = mk(GEO.sph, M(0xc9a0ff, 0x9040ff), 0, 0.5, 0, 0.5); orb.castShadow = false; head.add(orb);
    for (let i = 0; i < 3; i++) { const a = i * 2.094; head.add(mk(GEO.octa, M(0xe0c8ff, 0x7030d0), Math.cos(a) * 0.9, 0.5, Math.sin(a) * 0.9, 0.12, 0.22, 0.12)); } }
  else if (type === 'frost') { head.add(mk(GEO.octa, M(0xa8f0ff, 0x30a0d0, { transparent: true, opacity: 0.9 }), 0, 0.7, 0, 0.45, 0.95, 0.45));
    for (let i = 0; i < 3; i++) { const a = i * 2.094; head.add(mk(GEO.octa, M(0xd8f8ff, 0x2080b0), Math.cos(a) * 0.8, 0.3, Math.sin(a) * 0.8, 0.16, 0.36, 0.16)); } }
  else if (type === 'thunder') { head.add(mk(GEO.cyl8, M(0xb87333, 0, { metalness: 0.8, roughness: 0.3 }), 0, 0.4, 0, 0.1, 1.0, 0.1));
    const orb = mk(GEO.sph, M(0xfff8a0, 0xffe020), 0, 1.1, 0, 0.34); orb.castShadow = false; head.add(orb);
    const t = mk(GEO.torus, M(0xb87333, 0x301808, { metalness: 0.8, roughness: 0.3 }), 0, 0.5, 0, 0.5); t.rotation.x = Math.PI / 2; head.add(t); }
  root.add(head);
  return { root, head };
}
function towerLevelRings(u) {
  if (u.rings) u.mesh.remove(u.rings);
  u.rings = new THREE.Group();
  for (let i = 1; i < u.level; i++) { const s = mk(GEO.octa, M(0xffd23e, 0xb07800), 0, 0, 0, 0.28, 0.42, 0.28), g = new THREE.Group(); g.add(s); s.position.set(1.9, 1.2, 0); g.rotation.y = i * 2.094; u.rings.add(g); }
  u.mesh.add(u.rings);
}

// ================= 場景升級：把程式生成的樹/岩石換成模型 =================
function upgradeDecor() {
  for (const o of DECOR.old) scene.remove(o);
  const sak = envMat(true), dark = envMat(false, 0x9a86b8), place = (name, x, z, h, ry, mat) => { const g = envModel(name, h); g.position.set(x, 0, z); g.rotation.y = ry === undefined ? rand(0, 6.28) : ry;
    if (mat) g.traverse(o => { if (o.isMesh) o.material = mat; }); g.traverse(o => { o.matrixAutoUpdate = false; }); g.updateMatrixWorld(true); g.traverse(o => o.updateMatrix()); scene.add(g); g.updateMatrixWorld(true); return g; };
  DECOR.pts.forEach((p, i) => {
    const north = p.z < -35;
    if (p.east) place(i % 3 === 0 ? 'tree_single_B' : 'tree_single_A', p.x, p.z, 5.2 * p.s, undefined, north ? dark : (i % 3 === 0 ? null : sak));
    else place(i % 4 === 0 ? 'tree_single_B' : 'tree_single_A', p.x, p.z, 5.2 * p.s, undefined, north ? dark : null);
  });
  const mts = ['mountain_A', 'mountain_B', 'mountain_C'], n = 46;
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, r = MAP * 1.3 + rand(0, 8), x = clamp(Math.cos(a) * r, -MAP - 12, MAP + 12), z = clamp(Math.sin(a) * r, -MAP - 12, MAP + 12);
    if (x > 0 && z > 0 && x + z > 146) continue;
    place(mts[i % 3], x, z, rand(14, 24), undefined, z < -40 ? dark : null); }
  const rk = ['rock_single_A', 'rock_single_B', 'rock_single_C'];
  for (let i = 0, k = 0; i < 300 && k < 45; i++) { const x = rand(-MAP + 4, MAP - 4), z = rand(-MAP + 4, MAP - 4), pd = pathDist(x, z);
    if (pd < 5 || pd > 9 || dist2(x, z, CORE_POS.x, CORE_POS.z) < 400) continue; place(rk[k % 3], x, z, rand(0.6, 1.3), undefined, z < -40 ? dark : null); k++; }
  scene.remove(DECOR.shop);
  const shop = place('building_market_blue', SHOP_POS.x, SHOP_POS.z, 4.6, -0.6);
  [[-9, 52, 'flag_blue'], [9, 52, 'flag_red'], [-14, 62, 'flag_blue'], [14, 58, 'flag_red']].forEach(f => place(f[2], f[0], f[1], 3.2, 0));
  place('tent', -15, 70, 3, 0.8);
}
