'use strict';
// ================= 人生如戲的首領：戲班的六個角色（只在人生如戲出現；無限模式輪流上場、越來越強） =================
// 每 5 波一位：檢場人、丑角・笑面、花旦・水袖、霸王・黑臉、皮影大將、提線魔偶（終幕）。
// 做法：生成首領時把 BOSSES[w] 暫時換成這裡的設定（名字、顏色鑰匙、旗標），模型由 enemyModel 依顏色鑰匙改造，招式直接放進 u.kit。
// 招式的寫法跟 bossai.js 一樣：{ cd, first, need(u), cast(u) }，地上一定先預警（B.warn）。
const DRB = {
  5: { id: 'd5', name: TR('檢場人'), col: 0xd10005, kit: 'd5' },
  10: { id: 'd10', name: TR('丑角・笑面'), col: 0xd10010, kit: 'd10', summon: true },
  15: { id: 'd15', name: TR('花旦・水袖'), col: 0xd10015, kit: 'd15', fast: true },
  20: { id: 'd20', name: TR('霸王・黑臉'), col: 0xd10020, kit: 'd20', summon: true },
  25: { id: 'd25', name: TR('皮影大將'), col: 0xd10025, kit: 'd25', summon: true },
  30: { id: 'd30', name: TR('提線魔偶'), col: 0xd10030, kit: 'd30', summon: true },
};
const DRB_HP = 1.25;
const DRB_COL = {}; for (const w in DRB) DRB_COL[DRB[w].col] = DRB[w];
// 無限模式：第 35 波起依序輪流（35＝檢場人…60＝提線魔偶），名字後面加階數
const drbDef = w => w <= 30 ? DRB[w] : Object.assign({}, DRB[(((w / 5 | 0) - 7) % 6 + 6) % 6 * 5 + 5], { endless: true });
const drbName = (d, w) => w > 30 ? TR`${d.name}·${w} 階` : d.name;
Object.assign(BOSS_LINES, {
  d5: { in: TR('換景了，閒雜人等請下台。'), out: TR('燈……還沒收……') },
  d10: { in: TR('哈哈！今晚的笑話，就是你們！'), out: TR('這……一點也不好笑……') },
  d15: { in: TR('水袖一甩，誰也走不了。'), out: TR('不要奪走……屬於我的舞台……') },
  d20: { in: TR('力拔山兮氣蓋世！'), out: TR('天亡我……非戰之罪……') },
  d25: { in: TR('燈一滅，影子就是我的兵。'), out: TR('是誰開的燈……') },
  d30: { in: TR('戲，是我寫的。你們，只是任我擺布的傀儡。'), out: TR('線……斷了……我……終於……自由了……') },
});

// ---------- 模型 ----------
// 怪物模型：把零件掛到骨頭上（零件先用「模型座標」擺好位置，再換算成骨頭座標），跟著動作一起動
function drbBonePos(r, name) { r.root.updateMatrixWorld(true); const b = r.char.model.getObjectByName(name), v = new THREE.Vector3(); if (b) b.getWorldPosition(v); return v; }
function drbAttach(r, name, obj) { r.root.updateMatrixWorld(true); const b = r.char.model.getObjectByName(name); if (!b) { r.root.add(obj); return; } obj.updateMatrix(); obj.applyMatrix4(new THREE.Matrix4().copy(b.matrixWorld).invert()); b.add(obj); }
// 實際高度（怪物模型的骨頭估算會偏矮，零件尺寸用這個）
const drbH = r => { r.root.updateMatrixWorld(true); return Math.max(0.5, new THREE.Box3().setFromObject(r.root).max.y); };
// 換顏色：先把頂點色變成灰階（保留明暗、眼睛的黑白），再乘上指定的顏色；base＝最暗的地方保留幾成
function drbRecolor(r, col, base) { const tc = new THREE.Color(col); r.root.traverse(o => { if (!o.isSkinnedMesh || !o.geometry.attributes.color) return; o.geometry = o.geometry.clone(); const c = o.geometry.attributes.color;
    for (let i = 0; i < c.count; i++) { const l = 0.3 * c.getX(i) + 0.59 * c.getY(i) + 0.11 * c.getZ(i), k = base + (1 - base) * l; c.setXYZ(i, tc.r * k, tc.g * k, tc.b * k); } c.needsUpdate = true; }); }
function drbTint(r, col, em) { const tc = new THREE.Color(col); r.root.traverse(o => { if (o.isSkinnedMesh || (o.isMesh && o.material && o.material.vertexColors)) { o.material = o.material.clone(); o.material.userData.own = true; o.material.color.multiply(tc); if (em !== undefined && o.material.emissive) o.material.emissive.setHex(em); } }); }
const drbBossH = () => ENEMIES.boss.height * 0.95 / ENEMIES.boss.scale;
const DRM = { wood: () => (typeof npWoodMat === 'function' ? npWoodMat() : M(0x8a5a30)), fake: null };
function drbCanvasTex(w, h, draw) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; return t; }
const DRB_MODEL = {
  // 檢場人：Quaternius 的忍者（全身黑衣，像歌舞伎裡換景的「黑子」），背上扛著一片畫了山水的佈景板、腰上掛著沙包
  d5() { const r = monModel({ m: 'Ninja', run: 'Walk', atk: ['Punch', 'Weapon'] }, drbBossH()), H = drbH(r);
    const wood = M(0x6a4422, 0, { roughness: 0.7 }), sand = M(0xa8875a, 0, { roughness: 0.9 }), rope = M(0xc8b080, 0, { roughness: 0.8 });
    const art = drbCanvasTex(256, 384, (g, w, h) => { g.fillStyle = '#e8dcc0'; g.fillRect(0, 0, w, h); g.fillStyle = '#5a7a9a'; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-20 + i * 70, h * 0.75); g.lineTo(40 + i * 70, h * (0.35 + 0.08 * (i % 2))); g.lineTo(110 + i * 70, h * 0.75); g.fill(); }
      g.fillStyle = '#c84030'; g.beginPath(); g.arc(w * 0.72, h * 0.22, 26, 0, 6.3); g.fill(); g.strokeStyle = '#3a2a1a'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10); });
    const tp = drbBonePos(r, 'Torso'), bd = new THREE.Mesh(new THREE.BoxGeometry(H * 0.75, H * 1.05, H * 0.03), new THREE.MeshStandardMaterial({ map: art, roughness: 0.8 })); bd.position.set(tp.x + H * 0.22, tp.y + H * 0.22, tp.z - H * 0.2); bd.rotation.set(-0.1, Math.PI - 0.5, 0.18); drbAttach(r, 'Torso', bd);
    for (const sx of [-1, 1]) r.root.add(mk(GEO.box, rope, sx * H * 0.12, H * 0.5, -H * 0.12, H * 0.025, H * 0.4, H * 0.22));
    for (const sx of [-1, 1]) r.root.add(mk(GEO.sph, sand, sx * H * 0.2, H * 0.32, H * 0.02, H * 0.08, H * 0.1, H * 0.08));
    return { __mon: r }; },
  // 丑角：Quaternius 的部落戰士（臉上一張彩繪面具、頭插羽毛、飄在空中），頸上一圈白色荷葉領、手腕掛小鈴
  d10() { const r = monModel({ m: 'Tribal', idle: 'Flying_Idle', run: 'Fast_Flying', atk: ['Headbutt', 'Punch'] }, drbBossH()), H = drbH(r);
    const white = M(0xf2efe8, 0x181818), bell = M(0xe8c040, 0x403000, { metalness: 0.7, roughness: 0.3 });
    const tp = drbBonePos(r, 'Torso'), cl = new THREE.Group(), rf = mk(GEO.torus, white, tp.x, tp.y - H * 0.02, tp.z, H * 0.16, H * 0.16, H * 0.45); rf.rotation.x = Math.PI / 2; cl.add(rf);
    for (let i = 0; i < 5; i++) { const q = i / 5 * 6.283; cl.add(mk(GEO.sph, bell, tp.x + Math.sin(q) * H * 0.16, tp.y - H * 0.06, tp.z + Math.cos(q) * H * 0.16, H * 0.025, H * 0.025, H * 0.025)); }
    drbAttach(r, 'Torso', cl);
    return { __mon: r }; },
  // 花旦：Quaternius 的幽魂染成白粉色——戲台上的幽魂花旦。頭上一排珠花、兩側垂珠，雙手垂著會飄的長白水袖
  d15() { const r = monModel({ m: 'Ghost', idle: 'Flying_Idle', run: 'Fast_Flying', atk: ['Headbutt', 'Punch'] }, drbBossH()), H = drbH(r); drbRecolor(r, 0xffcfe2, 0.42);
    const white = M(0xf8f4fa, 0x202024, { roughness: 0.5 }), pink = M(0xf07aa8, 0x300818), pearl = M(0xfff4fa, 0x403840, { roughness: 0.25, metalness: 0.2 }), blue = M(0x4a7ad0, 0x081830); white.side = THREE.DoubleSide;
    const hp = drbBonePos(r, 'Head'), hd = new THREE.Group();
    for (let i = 0; i < 9; i++) { const q = (i / 8 - 0.5) * 2.2; hd.add(mk(GEO.sph, i % 3 === 1 ? blue : pearl, hp.x + Math.sin(q) * H * 0.2, hp.y + H * 0.2 + Math.cos(q) * H * 0.04, hp.z + Math.cos(q) * H * 0.12, H * 0.03, H * 0.03, H * 0.03)); }
    for (const sx of [-1, 1]) { hd.add(mk(GEO.sph, pink, hp.x + sx * H * 0.2, hp.y + H * 0.12, hp.z + H * 0.05, H * 0.05, H * 0.05, H * 0.035)); for (let i = 0; i < 4; i++) hd.add(mk(GEO.sph, pearl, hp.x + sx * H * 0.22, hp.y + H * (0.06 - i * 0.06), hp.z + H * 0.05, H * 0.02, H * 0.02, H * 0.02)); }
    drbAttach(r, 'Head', hd); r.char.drSleeves = [];
    for (const n of ['LowerArmL', 'LowerArmR']) { const bp = drbBonePos(r, n), g = new THREE.Group(); g.position.copy(bp);
      for (let i = 0; i < 5; i++) g.add(mk(GEO.box, white, 0, -H * (0.04 + i * 0.065), H * 0.008 * i, H * (0.055 + i * 0.014), H * 0.07, H * 0.008));
      drbAttach(r, n, g); r.char.drSleeves.push(g); }
    return { __mon: r }; },
  // 霸王：Quaternius 的雪怪染成黑金色——魁梧的霸王。臉上戴黑色大花臉、背插四支黑底金邊的靠旗、腰繫金帶
  d20() { const r = monModel({ m: 'Yeti', run: 'Walk', atk: ['Punch', 'Weapon'] }, drbBossH() * 1.12), H = drbH(r); drbRecolor(r, 0x2a2430, 0.14);
    const gold = M(0xc8961e, 0x302000, { metalness: 0.75, roughness: 0.3 }), pole = M(0x2a1608, 0, { roughness: 0.6 });
    const hp = drbBonePos(r, 'Head'), tp = drbBonePos(r, 'Torso'), face = new THREE.Group();
    let tex = null; try { if (typeof yqMaskCut === 'function') tex = yqMaskCut('black'); } catch (e) {}
    const mask = new THREE.Mesh(new THREE.PlaneGeometry(H * 0.3, H * 0.3), new THREE.MeshStandardMaterial({ map: tex, color: tex ? 0xffffff : 0x111111, transparent: true, alphaTest: 0.1, roughness: 0.6 }));
    mask.position.set(hp.x, hp.y + H * 0.02, hp.z + H * 0.22); face.add(mask);
    const crown = mk(GEO.torus, gold, hp.x, hp.y + H * 0.24, hp.z, H * 0.16, H * 0.16, H * 0.4); crown.rotation.x = Math.PI / 2; face.add(crown); drbAttach(r, 'Head', face);
    const flagTex = drbCanvasTex(128, 192, (g, w, h) => { g.fillStyle = '#141018'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(0, h); g.fill(); g.strokeStyle = '#d8a83a'; g.lineWidth = 9; g.beginPath(); g.moveTo(4, 4); g.lineTo(w - 6, 4); g.lineTo(4, h - 8); g.closePath(); g.stroke(); g.fillStyle = '#d8a83a'; g.font = 'bold 44px serif'; g.fillText(TR('霸'), 14, 64); });
    const back = new THREE.Group();
    for (let i = 0; i < 4; i++) { const a = (i - 1.5) * 0.32, x = tp.x + Math.sin(a) * H * 0.25, z = tp.z - H * 0.24, y = tp.y + H * 0.2;
      const pl = mk(GEO.cyl8, pole, x, y + H * 0.3, z, H * 0.012, H * 0.62, H * 0.012); pl.rotation.z = -a * 0.9; back.add(pl);
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(H * 0.22, H * 0.33), new THREE.MeshStandardMaterial({ map: flagTex, transparent: true, side: THREE.DoubleSide, roughness: 0.7 })); fl.position.set(x + Math.sin(-a) * H * 0.06 + (i < 2 ? -1 : 1) * H * 0.07, y + H * 0.48, z - H * 0.01); fl.rotation.z = -a * 0.9; back.add(fl); }
    const belt = mk(GEO.torus, gold, tp.x, tp.y - H * 0.08, tp.z, H * 0.3, H * 0.3, H * 0.25); belt.rotation.x = Math.PI / 2; back.add(belt);
    drbAttach(r, 'Torso', back); return { __mon: r }; },
  // 皮影大將：一整片黑色的剪影（扁扁的），背後一張透著橘光的紙幕
  d25() { const c = makeChar({ base: 'Knight', skin: 'drb_d25', recolor: { all: true, sat: 0, lit: 0.1 }, show: ['2H_Sword'], shadow: true,
      anims: { idle: '2H_Melee_Idle', atk: ['2H_Melee_Attack_Chop', '2H_Melee_Attack_Slice'], cast: '2H_Melee_Attack_Spin' } });
    const ink = new THREE.MeshBasicMaterial({ color: 0x06040a, skinning: true }), inkS = new THREE.MeshBasicMaterial({ color: 0x06040a });
    c.root.traverse(o => { if (o.isMesh) o.material = o.isSkinnedMesh ? ink : inkS; });
    c.model.scale.z *= 0.12;
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.6), new THREE.MeshBasicMaterial({ map: drbCanvasTex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w * 0.62); gr.addColorStop(0, 'rgba(255,190,90,0.85)'); gr.addColorStop(0.7, 'rgba(230,120,40,0.45)'); gr.addColorStop(1, 'rgba(120,40,10,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }), transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    scr.position.set(0, 1.9, -0.35); c.root.add(scr); c.drScreen = scr;
    c.root.scale.setScalar(1.5); return c; },
  // 提線魔偶：跟蘭斯（溫暖的原木玩具騎士）刻意做成反差——黑漆的細長身體、象牙白的關節、
  // 一張有裂痕的白瓷面具（細長的黑眼、上揚的紅笑），破爛的深紫長披風，飄在半空；頭頂一支大十字操控架，金線垂到四肢
  d30() { const c = makeChar({ base: 'Rogue', skin: 'drb_d30', recolor: { all: true, sat: 0, lit: 0.13 }, show: [], shadow: true,
      anims: { idle: 'Idle', atk: ['Unarmed_Melee_Attack_Punch_A', 'Unarmed_Melee_Attack_Punch_B'], cast: 'Spellcast_Raise' } }), b = c.bones;
    const ivory = M(0xf0e6d0, 0x201c14, { roughness: 0.35, metalness: 0.1 }), lac = M(0x0a080c, 0x020103, { roughness: 0.45, metalness: 0.15 }), purp = M(0x2a0c3a, 0x08020e, { roughness: 0.75 }), gold = M(0xffd27a, 0xffb040);
    purp.side = THREE.DoubleSide;
    c.model.scale.set(c.model.scale.x * 0.82, c.model.scale.y * 1.22, c.model.scale.z * 0.82);   // 手腳細長、身材高瘦
    for (const n of ['upperarml', 'upperarmr', 'lowerarml', 'lowerarmr', 'upperlegl', 'upperlegr', 'lowerlegl', 'lowerlegr', 'handl', 'handr']) if (b[n]) b[n].add(mk(GEO.sphLow, ivory, 0, 0, 0, 0.12, 0.12, 0.12));
    if (b.head) { const hd = mk(GEO.sph, lac, 0, 0.47, 0.02, 0.52, 0.58, 0.54); b.head.add(hd);
      const face = drbCanvasTex(256, 320, (g, w, h) => { g.clearRect(0, 0, w, h); const gr = g.createRadialGradient(w * 0.45, h * 0.38, 10, w / 2, h / 2, w * 0.6); gr.addColorStop(0, '#fffaf0'); gr.addColorStop(1, '#d8cbb0');
        g.fillStyle = gr; g.beginPath(); g.ellipse(w / 2, h / 2, w * 0.44, h * 0.46, 0, 0, 7); g.fill(); g.strokeStyle = '#8a7a60'; g.lineWidth = 4; g.stroke();
        g.fillStyle = '#0a0608'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w / 2 + s * 18, h * 0.42); g.quadraticCurveTo(w / 2 + s * 55, h * 0.33, w / 2 + s * 92, h * 0.44); g.quadraticCurveTo(w / 2 + s * 55, h * 0.42, w / 2 + s * 18, h * 0.42); g.fill(); }
        g.strokeStyle = '#b01020'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(w * 0.24, h * 0.64); g.quadraticCurveTo(w / 2, h * 0.8, w * 0.76, h * 0.64); g.stroke();
        g.lineWidth = 3; g.beginPath(); g.moveTo(w * 0.24, h * 0.64); g.lineTo(w * 0.19, h * 0.6); g.moveTo(w * 0.76, h * 0.64); g.lineTo(w * 0.81, h * 0.6); g.stroke();
        g.fillStyle = '#6a2a8a'; for (const s of [-1, 1]) { g.save(); g.translate(w / 2 + s * 70, h * 0.56); g.rotate(0.785); g.fillRect(-6, -6, 12, 12); g.restore(); }
        g.strokeStyle = '#2a2018'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(w * 0.62, h * 0.06); g.lineTo(w * 0.58, h * 0.2); g.lineTo(w * 0.66, h * 0.3); g.lineTo(w * 0.6, h * 0.4); g.lineTo(w * 0.64, h * 0.52); g.stroke();
        g.lineWidth = 1.5; g.beginPath(); g.moveTo(w * 0.66, h * 0.3); g.lineTo(w * 0.74, h * 0.34); g.stroke(); });
      const mask = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.86), new THREE.MeshStandardMaterial({ map: face, transparent: true, alphaTest: 0.1, roughness: 0.3, metalness: 0.05 })); mask.position.set(0, 0.46, 0.6); b.head.add(mask);
      const crown = mk(GEO.torus, gold, 0, 1.03, 0.02, 0.28, 0.28, 0.45); crown.rotation.x = Math.PI / 2; b.head.add(crown); }
    // 破爛的長披風：從肩膀垂到腳邊，一條條長短不齊，會飄
    if (b.chest) { const cape = new THREE.Group(); cape.position.set(0, 0.62, -0.3); b.chest.add(cape); c.drCape = cape;
      for (let i = 0; i < 9; i++) { const x = (i - 4) * 0.11, L = 1.55 + Math.sin(i * 2.3) * 0.3, st = mk(GEO.box, purp, x, -L / 2, -Math.abs(i - 4) * 0.035, 0.17, L, 0.02); st.rotation.z = (i - 4) * 0.06; cape.add(st); }
      b.chest.add(mk(GEO.box, purp, 0, 0.66, -0.2, 0.95, 0.08, 0.32)); for (const s of [-1, 1]) b.chest.add(mk(GEO.sph, gold, s * 0.42, 0.66, -0.05, 0.07, 0.07, 0.07)); }
    c.model.position.y += 0.45; c.drFloat = 0.45;   // 飄在半空（syncMeshes 讓它上下晃）
    const bar = M(0x1a0e06, 0, { roughness: 0.5 }), line = new THREE.LineBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.85 });
    const cross = new THREE.Group(); cross.add(mk(GEO.box, bar, 0, 0, 0, 2.6, 0.14, 0.14), mk(GEO.box, bar, 0, 0, 0, 0.14, 0.14, 1.8)); for (const [x, z] of [[1.3, 0], [-1.3, 0], [0, 0.9], [0, -0.9]]) cross.add(mk(GEO.sph, gold, x, 0, z, 0.08, 0.08, 0.08));
    cross.position.set(0, 3.9, 0); c.root.add(cross); c.drCross = cross;
    const geo = new THREE.BufferGeometry().setFromPoints(new Array(8).fill(0).map(() => new THREE.Vector3())); const ls = new THREE.LineSegments(geo, line); ls.frustumCulled = false; c.root.add(ls); c.drStrings = ls;
    { const p = geo.attributes.position; [[1.3, 0, 0.55, 1.5, 0.1], [-1.3, 0, -0.55, 1.5, 0.1], [0, 0.9, 0.22, 0.5, 0], [0, -0.9, -0.22, 0.5, 0]].forEach(([cx, cz, x, y, z], i) => { p.setXYZ(i * 2, cx, 3.9, cz); p.setXYZ(i * 2 + 1, x, y, z); }); }
    c.root.scale.setScalar(1.25 * 1.4); return c; },
};
// 小丑的假分身、皮影投出來的英雄影子、魔偶召喚的小木偶：一般怪物的身體換成這裡的模型
const DRB_MINI = {
  fake: () => DRB_MODEL.d10(),
  puppet() { const c = npPuppetModel(); c.root.traverse(o => { if (o.isMesh && o.material && o.material.color) { o.material = o.material.clone(); o.material.color.multiplyScalar(0.55); } }); c.root.scale.setScalar(0.75); return c; },
  shadow: k => { const r = mirrorModel(k); r.root.traverse(o => { if (o.isMesh && o.material) { o.material = new THREE.MeshBasicMaterial({ color: 0x06040a, skinning: !!o.isSkinnedMesh }); } }); return r.char; },
};
let DRB_MINI_NEXT = null;
const DRB_HUM = m => ({ m, run: 'Walk', atk: ['Punch', 'Weapon'] }), DRB_BLOB = m => ({ m, run: 'Walk', atk: ['Bite_Front'] });
const DRB_EXTRA = { crawler: [DRB_HUM('Frog'), DRB_HUM('Bunny')], runner: [Object.assign(DRB_HUM('Fish'), { run: 'Run' })], brute: [DRB_HUM('Monkroose'), DRB_HUM('Cactoro')], bomber: [Object.assign(DRB_BLOB('Birb'), { runSpeed: 2 })], splitter: [DRB_BLOB('OrcSkull')] };
const _enemyModelDRB = enemyModel;
enemyModel = function (type, col) {
  if (DRB_MINI_NEXT) { const f = DRB_MINI_NEXT; DRB_MINI_NEXT = null; try { const c = f(); return c.__mon || { root: c.root, char: c, anim: animChar }; } catch (e) { console.error(e); } }
  if (type === 'boss' && DRB_COL[col]) { try { const c = DRB_MODEL[DRB_COL[col].id](), m = c.__mon, root = m ? m.root : c.root;
      return m || { root: c.root, char: c, anim: animChar }; } catch (e) { console.error('drama boss model', e); } }
  // 人生如戲的群眾演員：一般小怪有六成換成戲班裡的動物演員（Quaternius Ultimate Monsters）
  if (G.diff && G.diff.drama && G.state === 'play' && DRB_EXTRA[type] && Math.random() < 0.6) { const L = DRB_EXTRA[type][(Math.random() * DRB_EXTRA[type].length) | 0], d = ENEMIES[type];
    if (MON[L.m]) try { return monModel(L, d.height * 0.9 / d.scale); } catch (e) { console.error(e); } }
  return _enemyModelDRB(type, col); };
if (typeof attachBossFx === 'function') { const _abfDRB = attachBossFx; attachBossFx = function (u) { if (u && u.drId) return; return _abfDRB(u); }; }
// 一般怪物生成後換成指定模型（mf 回傳 makeChar 的 c）
function drbMini(type, lane, w, mf, x, z) { DRB_MINI_NEXT = mf; let e; try { e = spawnEnemy(type, lane, w); } finally { DRB_MINI_NEXT = null; }
  if (x !== undefined) { e.x = x; e.z = z; e.mesh.position.set(x, 0, z); } return e; }

// ---------- 生成：把第 w 波的首領換成戲班角色 ----------
let DRB_SPAWNING = null;
const _spawnEnemyDRB = spawnEnemy;
spawnEnemy = function (type, lane, w) {
  if (type !== 'boss' || !G.diff || !G.diff.drama || DRB_SPAWNING) return _spawnEnemyDRB(type, lane, w);
  const d = drbDef(w), bd = { name: drbName(d, w), col: d.col, summon: !!d.summon, fast: !!d.fast, final: w === 30 || (w > 30 && w % 30 === 0) };
  const keepB = BOSSES[w], keepE = endlessBoss; DRB_SPAWNING = d; let u;
  try { BOSSES[w] = bd; endlessBoss = () => bd; u = _spawnEnemyDRB(type, lane, w); } finally { if (keepB === undefined) delete BOSSES[w]; else BOSSES[w] = keepB; endlessBoss = keepE; DRB_SPAWNING = null; }
  u.hp *= DRB_HP; u.maxHp *= DRB_HP;   // 戲班首領比一般首領硬一點（模擬：電腦隊伍後半段 60 秒就打倒，太快）
  u.drId = d.id; u.name = bd.name; u.bd = bd; u.kit = DRB_KITS[d.kit].map(a => ({ a, t: a.first })); u.gcd = 2;
  if (d.id === 'd30') { u.bd.final = false; u.drPhase = 1; }   // 提線魔偶不用通用的狂暴，改成自己的「斷線」轉階段
  return u; };
const _waveCompDRB = waveComp;
waveComp = function (w) { const r = _waveCompDRB(w); if (r.boss && G.diff && G.diff.drama) { const d = drbDef(w); r.boss = Object.assign({}, r.boss, { name: drbName(d, w), col: d.col }); } return r; };
// 台詞：用 d5…d30 的台詞與語音（voice/boss_d5_in.mp3…，還沒錄的只顯示字幕）
const _bossVoiceLoadDRB = bossVoiceLoad;
bossVoiceLoad = function (w, id) { id = id || (G.diff && G.diff.drama ? drbDef(w).id : null); if (!id || !/^d/.test(id)) return _bossVoiceLoadDRB(w);
  const v = 'boss_' + id; if (VOICE.loaded[v]) return; VOICE.loaded[v] = true; for (const k of ['in', 'out']) VOICE.probe(v + '_' + k, v + '_' + k); };
const _bossLineDRB = bossLine;
bossLine = function (w, k, name) { if (!G.diff || !G.diff.drama) return _bossLineDRB(w, k, name);
  const id = drbDef(w).id, L = BOSS_LINES[id]; if (!L) return; bossVoiceLoad(w, id);
  let el = document.getElementById('bossLine'); if (!el) { el = document.createElement('div'); el.id = 'bossLine'; document.body.appendChild(el); }
  el.innerHTML = `<b>${name || drbName(drbDef(w), w)}</b>「${L[k]}」`; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  setTimeout(() => VOICE.play('boss_' + id, k, 0, true), k === 'in' ? 700 : 150); };
const _startWaveDRB = startWave;
startWave = function (w) { if (G.diff && G.diff.drama && (w + 1) % 5 === 0) bossVoiceLoad(w + 1); return _startWaveDRB.apply(this, arguments); };

// ---------- 招式 ----------
const drbWarnLine = (x0, z0, x1, z1, r, dur, col, fn) => { const n = Math.max(2, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / (r * 1.4))); for (let i = 0; i <= n; i++) { const k = i / n; B.warn(x0 + (x1 - x0) * k, z0 + (z1 - z0) * k, r, dur, col, i === n ? fn : null); } };
const drbOnLine = (a, x0, z0, x1, z1, r) => segDist(a.x, a.z, x0, z0, x1, z1) < r + (a.radius || 0.5);
function drbPull(u, a, k) { if (a.kind === 'tower' || a.kind === 'core' || a.fixed) return; a.x += (u.x - a.x) * k; a.z += (u.z - a.z) * k; }
const DRB_KITS = {
  // ---------- 檢場人：換景的工作人員。沙包從天而降、佈景板倒下、暗轉（舞台燈全暗）----------
  d5: [
    { cd: 8, first: 3, need: u => B.foes(u, 16).length, cast(u) { B.say(u, TR('落沙包'), '#e8d0a0'); u.reqAnim = u.char && u.char.A.cast;
      B.foes(u, 16).sort(() => Math.random() - 0.5).slice(0, 3).forEach((t, i) => { const x = t.x, z = t.z;
        B.later(i * 0.3, () => { const bag = mk(GEO.sph, M(0xa8875a, 0, { roughness: 0.9 }), x, 12, z, 0.7, 0.6, 0.7); scene.add(bag);
          addFx(bag, 1.0, (f, k) => { bag.position.y = 12 * (1 - k * k); }, () => scene.remove(bag));
          B.warn(x, z, 2.6, 1.0, 0xe8c080, () => { if (!u.alive) return; B.hit(u, x, z, 2.6, 1.3, a => stun(a, 0.6)); fxBurst(x, 0.4, z, 0xc8a878, 22, 9, 0.35, 0.6); fxRing(x, z, 2.6, 0xe8c080, 0.4); G.shake = Math.max(G.shake, 0.35); sfx('boom2'); }); }); }); } },
    { cd: 12, first: 7, need: u => B.heroes(u, 14).length, cast(u) { B.say(u, TR('佈景倒下'), '#e8d0a0');
      const t = B.heroes(u, 14)[0], dx = t.x - u.x, dz = t.z - u.z, l = Math.hypot(dx, dz) || 1, x1 = u.x + dx / l * 13, z1 = u.z + dz / l * 13;
      drbWarnLine(u.x, u.z, x1, z1, 1.8, 1.1, 0xe8c080, () => { if (!u.alive) return;
        for (const a of B.foes(u, 16)) if (drbOnLine(a, u.x, u.z, x1, z1, 1.8)) { damage(u, a, u.dmg * 1.6, true); stun(a, 1.0); }
        for (let i = 0; i <= 8; i++) { const k = i / 8; fxBurst(u.x + (x1 - u.x) * k, 0.4, u.z + (z1 - u.z) * k, 0xb08a5a, 6, 6, 0.3, 0.5); } G.shake = Math.max(G.shake, 0.6); sfx('boom'); }); } },
    // 暗轉（原本的聚光燈改成人生如戲整場的隨機狀態，見 js/spotlight.js）：舞台燈全暗，圈內的英雄看不清楚——普攻落空、移動變慢
    { cd: 13, first: 6, need: u => B.heroes(u, 10).length, cast(u) { B.say(u, TR('暗轉'), '#b0a0ff'); u.reqAnim = u.char && u.char.A.cast;
      B.warn(u.x, u.z, 10, 1.3, 0x302060, () => { if (!u.alive) return;
        for (const a of B.foes(u, 10)) if (a.kind === 'hero' || a.kind === 'summon') { addBuff(a, { id: 'drdark', dur: 2.5, blind: true, ms: -0.3 }); fxBurst(a.x, 1.5, a.z, 0x302060, 8, 3, 0.3, 0.6); }
        fxRing(u.x, u.z, 10, 0x6040c0, 0.6, 0.2, 0.2); if (typeof flash === 'function') flash(u.x, u.z, 0x2a1850, 3, 0.6); sfx('boom2'); }); } },
  ],
  // ---------- 丑角・笑面：戲法分身（只有一個是真的）、會彈跳的彩球炸彈、翻筋斗跳到後排 ----------
  d10: [
    { cd: 16, first: 6, cast(u) { B.say(u, TR('戲法分身'), '#ffe060'); const pos = [[u.x, u.z]];
      for (let i = 0; i < 2; i++) { const a = rand(0, 6.28); pos.push([u.x + Math.cos(a) * 4, u.z + Math.sin(a) * 4]); }
      pos.sort(() => Math.random() - 0.5); fxBurst(u.x, 1.5, u.z, 0xffe060, 30, 10, 0.3, 0.6);
      for (let i = 0; i < 3; i++) { const [x, z] = pos[i]; fxRing(x, z, 2, 0xff80c0, 0.4); fxBurst(x, 1.4, z, 0xffffff, 14, 6, 0.3, 0.5);
        if (i === 0) { u.x = x; u.z = z; continue; }
        const e = drbMini('runner', u.lane, u.w, DRB_MINI.fake, x, z); Object.assign(e, { name: u.name, drFake: true, noCount: true, bounty: 0, xp: 0, dmg: u.dmg * 0.2, speed: u.speed, wp: u.wp, path: u.path });
        e.hp = e.maxHp = u.maxHp * 0.035; e.height = u.height; e.radius = u.radius; e.life = 14; } sfx('zap'); } },
    { cd: 9, first: 3, need: u => B.foes(u, 15).length, cast(u) { B.say(u, TR('彩球炸彈'), '#ffe060');
      B.foes(u, 15).sort(() => Math.random() - 0.5).slice(0, 3).forEach((t, i) => { let x = t.x, z = t.z; const col = [0xff5060, 0x60c0ff, 0xffe040][i];
        for (let j = 0; j < 3; j++) { const bx = x, bz = z; B.later(i * 0.2 + j * 0.75, () => B.warn(bx, bz, 2.2, 0.7, col, () => { if (!u.alive) return; B.hit(u, bx, bz, 2.2, 0.8); fxBurst(bx, 0.8, bz, col, 18, 9, 0.3, 0.5); fxRing(bx, bz, 2.2, col, 0.35); sfx('boom2'); }));
          const a = rand(0, 6.28); x += Math.cos(a) * 3.2; z += Math.sin(a) * 3.2; } }); } },
    { cd: 12, first: 8, need: u => B.heroes(u, 22).length, cast(u) { B.say(u, TR('翻筋斗'), '#ffe060');
      const t = B.heroes(u, 22).sort((a, b) => dist(b, u) - dist(a, u))[0], x = t.x, z = t.z, sx = u.x, sz = u.z;
      B.warn(x, z, 3.5, 0.9, 0xff80c0, () => { if (!u.alive) return; u.x = x; u.z = z; B.hit(u, x, z, 3.5, 1.3, a => { const d = Math.max(0.5, dist(a, u)), k = 3 / d; if (a.kind !== 'tower') { a.x += (a.x - u.x) * k; a.z += (a.z - u.z) * k; } });
        fxBeam(V3(sx, 4, sz), V3(x, 0.5, z), 0xff80c0, 0.4, 0.2); fxRing(x, z, 3.5, 0xff80c0, 0.5); fxBurst(x, 1, z, 0xffe060, 30, 11, 0.35, 0.6); G.shake = Math.max(G.shake, 0.5); sfx('boom'); }); } },
  ],
  // ---------- 花旦・水袖：水袖橫掃把人拉過來、迴旋舞、勾魂一眼（英雄不由自主走向她） ----------
  d15: [
    { cd: 8, first: 3, need: u => B.heroes(u, 11).length, cast(u) { B.say(u, TR('水袖橫掃'), '#ffc0e0');
      const t = B.heroes(u, 11)[0], a0 = Math.atan2(t.x - u.x, t.z - u.z);
      const cs = []; for (let i = -2; i <= 2; i++) { const a = a0 + i * 0.32; cs.push([u.x + Math.sin(a) * 6.5, u.z + Math.cos(a) * 6.5]); }
      for (let i = -2; i <= 2; i++) { const c = cs[i + 2]; B.warn(c[0], c[1], 2.4, 0.8, 0xffc0e0, i === 2 ? () => { if (!u.alive) return;
        for (const h of B.foes(u, 30)) { const rr = 2.4 + (h.radius || 0.5) * 0.5; if (cs.some(c => dist2(h.x, h.z, c[0], c[1]) < rr * rr)) { damage(u, h, u.dmg * 1.0, true); drbPull(u, h, 0.6); fxBeam(V3(u.x, 2, u.z), V3(h.x, 1.2, h.z), 0xfff4fa, 0.4, 0.12); } }
        sfx('slash'); } : null); } } },
    { cd: 10, first: 6, need: u => B.foes(u, 6).length, cast(u) { B.say(u, TR('迴旋舞'), '#ffc0e0');
      B.warn(u.x, u.z, 6, 0.6, 0xffc0e0, () => { for (let i = 0; i < 3; i++) B.later(i * 0.35, () => { if (!u.alive) return; B.hit(u, u.x, u.z, 6, 0.6); fxRing(u.x, u.z, 6, 0xffc0e0, 0.35); fxBurst(u.x, 1.6, u.z, 0xfff4fa, 12, 9, 0.25, 0.4); sfx('slash'); }); }); } },
    { cd: 14, first: 9, need: u => B.heroes(u, 16).length, cast(u) { B.say(u, TR('勾魂一眼'), '#ff80b0');
      const t = B.heroes(u, 16).sort(() => Math.random() - 0.5)[0]; fxBeam(V3(u.x, 2.6, u.z), V3(t.x, 1.6, t.z), 0xff80b0, 0.5, 0.1);
      addBuff(t, { id: 'drcharm', dur: 1.6, ms: -0.3, tick(v) { if (u.alive) { v.order = { type: 'move', x: u.x, z: u.z }; v.channel = null; v.target = null; } } });
      ft(t.x, t.height + 0.8, t.z, '💗', '#ff80b0', 22); } },
  ],
  // ---------- 霸王・黑臉：舉鼎重砸、策馬衝鋒（直線）、四面楚歌（四個方向湧出士兵） ----------
  d20: [
    { cd: 11, first: 5, need: u => B.foes(u, 12).length, cast(u) { B.say(u, TR('舉鼎'), '#ffb080'); u.swingT = 1.0;
      const t = B.foes(u, 12)[0], x = (u.x + t.x) / 2, z = (u.z + t.z) / 2, d = new THREE.Group(), br = M(0x8a6a2a, 0x201000, { metalness: 0.7, roughness: 0.4 });
      d.add(mk(GEO.cyl8, br, 0, 0, 0, 1.1, 1.0, 1.1)); for (const s of [-1, 1]) d.add(mk(GEO.torus, br, s * 0.8, 0.7, 0, 0.25, 0.25, 0.6)); d.position.set(u.x, 7, u.z); scene.add(d);
      addFx(d, 1.3, (f, k) => { d.position.set(u.x + (x - u.x) * k, 7 - 6.5 * k * k, u.z + (z - u.z) * k); d.rotation.y += 0.1; }, () => scene.remove(d));
      B.warn(x, z, 7.5, 1.3, 0xff7040, () => { if (!u.alive) return; B.hit(u, x, z, 7.5, 1.8, a => stun(a, 0.8)); fxRing(x, z, 7.5, 0xff7040, 0.6); fxBurst(x, 0.6, z, 0xc8a050, 40, 13, 0.4, 0.8); G.shake = Math.max(G.shake, 0.9); sfx('boom'); }); } },
    { cd: 10, first: 3, need: u => B.heroes(u, 20).length, cast(u) { B.say(u, TR('策馬衝鋒'), '#ffb080');
      const t = B.heroes(u, 20).sort((a, b) => dist(b, u) - dist(a, u))[0], dx = t.x - u.x, dz = t.z - u.z, l = Math.hypot(dx, dz) || 1, x1 = clamp(u.x + dx / l * Math.min(20, l + 3), -MAP + 2, MAP - 2), z1 = clamp(u.z + dz / l * Math.min(20, l + 3), -MAP + 2, MAP - 2), sx = u.x, sz = u.z;
      drbWarnLine(sx, sz, x1, z1, 2.2, 0.9, 0xff7040, () => { if (!u.alive) return; u.x = x1; u.z = z1;
        for (const a of B.foes(u, 30)) if (drbOnLine(a, sx, sz, x1, z1, 2.2)) { damage(u, a, u.dmg * 1.4, true); if (a.kind !== 'tower') { a.x += -dz / l * 3; a.z += dx / l * 3; } }
        fxBeam(V3(sx, 1.2, sz), V3(x1, 1.2, z1), 0xff7040, 0.5, 0.5); fxBurst(x1, 1, z1, 0xffb080, 26, 11, 0.3, 0.5); G.shake = Math.max(G.shake, 0.5); sfx('slash'); sfx('boom2'); }); } },
    { cd: 18, first: 8, cast(u) { B.say(u, TR('四面楚歌'), '#ffb080'); fxRing(u.x, u.z, 10, 0xff7040, 0.8);
      for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.785, x = u.x + Math.cos(a) * 9, z = u.z + Math.sin(a) * 9;
        for (let j = 0; j < 2; j++) { const e = spawnEnemy(j ? 'brute' : 'crawler', u.lane, G.wave); e.x = x + rand(-1, 1); e.z = z + rand(-1, 1); e.wp = u.wp; e.noCount = true; e.bounty = 0; e.xp *= 0.3; e.mesh.position.set(e.x, 0, e.z); }
        fxPillar(x, z, 0xff7040, 1.2, 8, 0.5); } sfx('boss'); } },
  ],
  // ---------- 皮影大將：投出英雄的影子、化成剪影（移動時打不到）、燈滅（畫面變暗） ----------
  d25: [
    { cd: 15, first: 6, need: u => B.heroes(u, 16).length, cast(u) { B.say(u, TR('投影'), '#ffc080');
      for (const h of B.heroes(u, 16).slice(0, 3)) { const a = rand(0, 6.28), x = h.x + Math.cos(a) * 3, z = h.z + Math.sin(a) * 3;
        const e = drbMini('runner', u.lane, u.w, () => DRB_MINI.shadow(h.key), x, z); Object.assign(e, { name: TR`${heroName(h.key)}的影子`, drShadow: true, noCount: true, bounty: 0, xp: 0, dmg: u.dmg * 0.35, target: h, aggro: 30, leash: 99, life: 12 });
        e.hp = e.maxHp = u.maxHp * 0.03; e.tauntBy = null; fxPillar(x, z, 0x2a1408, 1, 6, 0.4); fxBurst(x, 1.2, z, 0x1a0a04, 14, 6, 0.3, 0.5); } sfx('zap'); } },
    { cd: 12, first: 4, cast(u) { B.say(u, TR('化成剪影'), '#ffc080'); u.untarget = true; u.drSil = 2.6; const sp = u.speed; u.speed = sp * 2.2;
      B.later(2.6, () => { u.untarget = false; u.speed = sp; if (!u.alive) return; B.warn(u.x, u.z, 5, 0.5, 0xffa040, () => { if (!u.alive) return; B.hit(u, u.x, u.z, 5, 1.1); fxRing(u.x, u.z, 5, 0xffa040, 0.4); fxBurst(u.x, 1.5, u.z, 0x1a0a04, 24, 10, 0.3, 0.5); sfx('slash'); }); }); } },
    { cd: 20, first: 10, cast(u) { B.say(u, TR('燈滅'), '#ffc080'); msg(TR('燈滅了——畫面變暗，小心影子'), 'bad'); drbDark(5); } },
  ],
  // ---------- 提線魔偶：提線（綁住拖過來）、傀儡登台、斷線（血量一半時倒地 3 秒、受到的傷害加倍，之後進入第二階段）、全場提線（第二階段） ----------
  d30: [
    { cd: 9, first: 3, need: u => B.heroes(u, 16).length, cast(u) { B.say(u, TR('提線'), '#ffd27a');
      for (const t of B.heroes(u, 16).sort((a, b) => dist(a, u) - dist(b, u)).slice(0, u.drPhase > 1 ? 3 : 2)) { fxBeam(V3(u.x, 9, u.z), V3(t.x, 1.4, t.z), 0xffd27a, 0.6, 0.05);
        const wx = t.x, wz = t.z, wr = 1.8 + (t.radius || 0.5) * 0.5; B.warn(wx, wz, 1.8, 0.6, 0xffd27a, () => { if (!u.alive || !t.alive || dist2(t.x, t.z, wx, wz) > wr * wr) return; stun(t, 1.5); drbPull(u, t, 0.7); damage(u, t, u.dmg * 0.8, true); fxBeam(V3(u.x, 8, u.z), V3(t.x, 1.4, t.z), 0xffe8b0, 0.8, 0.07); }); } sfx('zap'); } },
    { cd: 16, first: 7, cast(u) { B.say(u, TR('傀儡登台'), '#ffd27a'); const n = u.drPhase > 1 ? 5 : 4;
      for (let i = 0; i < n; i++) { const a = i / n * 6.283, x = u.x + Math.cos(a) * 4, z = u.z + Math.sin(a) * 4, e = drbMini(i % 2 ? 'brute' : 'crawler', u.lane, G.wave, DRB_MINI.puppet, x, z); e.wp = u.wp; e.noCount = true; e.bounty = 0; e.xp *= 0.3;
        fxBeam(V3(x, 10, z), V3(x, 1, z), 0xffd27a, 0.6, 0.04); } sfx('buff'); } },
    { cd: 22, first: 4, need: u => u.drPhase > 1, cast(u) { B.say(u, TR('全場提線'), '#ffd27a'); msg(TR('提線魔偶：全場提線！'), 'bad');
      for (const h of G.heroes) if (h.alive && dist(h, u) < 40) B.warn(h.x, h.z, 1.6, 0.9, 0xffd27a, () => { if (!u.alive || !h.alive) return; stun(h, 2); fxBeam(V3(h.x, 14, h.z), V3(h.x, 1.4, h.z), 0xffe8b0, 2, 0.05); });
      G.shake = Math.max(G.shake, 0.5); sfx('boss'); } },
  ],
};
// 斷線：提線魔偶血量剩一半時倒地 3 秒（受到的傷害加倍），之後招式冷卻快 30%
const _bossAbilityDRB = bossAbility;
bossAbility = function (u, dt) {
  if (u.drId === 'd30' && u.drPhase === 1 && u.hp < u.maxHp * 0.5) { u.drPhase = 1.5; B.say(u, TR('斷線'), '#ffd27a'); msg(TR('提線魔偶的線斷了——趁現在！'), 'good');
    stun(u, 7.5); addBuff(u, { id: 'drcut', dur: 3, taken: 2 }); fxBurst(u.x, 4, u.z, 0xffd27a, 40, 12, 0.4, 0.8); G.shake = Math.max(G.shake, 0.7); sfx('boom');
    B.later(3, () => { if (!u.alive) return; u.drPhase = 2; u.stunT = 0; for (const s of u.kit) s.t = Math.min(s.t, 2); B.say(u, TR('第二幕'), '#ffd27a'); fxRing(u.x, u.z, 12, 0xffd27a, 1); sfx('boss'); }); }
  if (u.drPhase === 1.5) return;
  if (u.drPhase === 2) { for (const s of u.kit || []) s.t -= dt * 0.43; }
  return _bossAbilityDRB(u, dt); };
// 每一格：皮影大將永遠側身對著鏡頭（像映在布幕上）、化成剪影時半透明；魔偶的線跟著四肢
const _syncDRB = syncMeshes;
syncMeshes = function (dt) { _syncDRB(dt);
  for (const u of units) { if (!u.alive || !u.drId || !u.char) continue; const c = u.char;
    if (u.drId === 'd25') { u.mesh.rotation.y = CAM.yaw; if (c.drScreen) c.drScreen.material.opacity = u.untarget ? 0.25 : 1; c.model.visible = !u.untarget || Math.sin(G.t * 30) > 0; }
    if (u.drId === 'd15' && c.drSleeves) c.drSleeves.forEach((g, i) => { g.rotation.x = Math.sin(G.t * 3 + i) * 0.35; g.rotation.z = Math.sin(G.t * 2.2 + i * 2) * 0.25; });
    if (u.drId === 'd30' && c.drStrings) { const p = c.drStrings.geometry.attributes.position, b = c.bones, tmp = new THREE.Vector3(), inv = new THREE.Matrix4().copy(u.mesh.matrixWorld).invert();
      ['handl', 'handr', 'footl', 'footr'].forEach((n, i) => { const cx = [1.3, -1.3, 0, 0][i]; p.setXYZ(i * 2, cx, 3.9, i < 2 ? 0 : (i === 2 ? 0.9 : -0.9)); if (b[n]) { b[n].getWorldPosition(tmp); tmp.applyMatrix4(inv); p.setXYZ(i * 2 + 1, tmp.x, tmp.y, tmp.z); } });
      p.needsUpdate = true; if (c.drCross) c.drCross.rotation.z = Math.sin(G.t * 1.3) * 0.12;
      if (c.drCape) c.drCape.rotation.x = 0.15 + Math.sin(G.t * 2.1) * 0.12; if (c.drFloat) c.model.position.y = c.drFloat + Math.sin(G.t * 1.6) * 0.12; } } };
// 小丑的假分身：時間到或被打倒時「砰」一聲變成彩帶
const _killDRB = kill;
kill = function (u, src) { const was = u && u.alive && (u.drFake || u.drShadow); const r = _killDRB(u, src); if (was) { fxBurst(u.x, 1.4, u.z, u.drFake ? 0xffe060 : 0x1a0a04, 18, 8, 0.3, 0.5); } return r; };
const _creepUpdateDRB = creepUpdate;
creepUpdate = function (u, dt) { if ((u.drFake || u.drShadow) && u.life !== undefined && (u.life -= dt) <= 0) { kill(u, null); return; } return _creepUpdateDRB(u, dt); };
// 燈滅：畫面除了你的英雄附近都暗下來
function drbDark(sec) { let el = $('drDark'); if (!el) { el = document.createElement('div'); el.id = 'drDark'; document.body.appendChild(el); }
  const t0 = performance.now(), V = new THREE.Vector3(); el.style.display = 'block';
  const step = () => { const k = (performance.now() - t0) / 1000; if (k > sec || G.state !== 'play') { el.style.display = 'none'; return; }
    const h = G.player; if (h) { V.set(h.x, 1, h.z).project(camera); el.style.setProperty('--x', ((V.x + 1) / 2 * 100) + '%'); el.style.setProperty('--y', ((1 - V.y) / 2 * 100) + '%'); }
    el.style.opacity = Math.min(1, k * 3, (sec - k) * 2); requestAnimationFrame(step); }; step(); }
{ const st = document.createElement('style'); st.textContent = `#drDark{position:fixed;inset:0;z-index:5;pointer-events:none;display:none;background:radial-gradient(circle at var(--x,50%) var(--y,50%),rgba(0,0,0,0) 0,rgba(0,0,0,0) 14vmin,rgba(4,2,8,.93) 32vmin)}`; document.head.appendChild(st); }

// ---------- 首領圖鑑：多六隻 ----------
if (typeof GAL_BOSS !== 'undefined') GAL_BOSS.push(
  { id: 'd5', w: 5, col: DRB[5].col, n: DRB[5].name, where: TR('人生如戲・第 5 波'), sk: [TR('落沙包'), TR('佈景倒下'), TR('暗轉')], d: TR('戲班裡負責換景的工作人員，一身黑衣、背著佈景板。從天而降的沙包、倒下的佈景、說暗就暗的舞台燈——他在台上，只是為了讓這齣戲照劇本走。') },
  { id: 'd10', w: 10, col: DRB[10].col, n: DRB[10].name, where: TR('人生如戲・第 10 波'), sk: [TR('戲法分身'), TR('彩球炸彈'), TR('翻筋斗')], d: TR('白鼻頭的丑角，臉上永遠掛著笑。戲法一變就是三個自己，只有一個是真的；彩球會彈跳著炸開，筋斗一翻就落到後排。') },
  { id: 'd15', w: 15, col: DRB[15].col, n: DRB[15].name, where: TR('人生如戲・第 15 波'), sk: [TR('水袖橫掃'), TR('迴旋舞'), TR('勾魂一眼')], d: TR('身段柔美的花旦，一雙長水袖甩出去就把人捲回身邊。被她看上一眼的英雄，會不由自主地走向她。') },
  { id: 'd20', w: 20, col: DRB[20].col, n: DRB[20].name, where: TR('人生如戲・第 20 波'), sk: [TR('舉鼎'), TR('策馬衝鋒'), TR('四面楚歌')], d: TR('勾著黑色大花臉、背插靠旗的霸王。力能舉鼎，一聲令下，四面八方湧出他的兵。') },
  { id: 'd25', w: 25, col: DRB[25].col, n: DRB[25].name, where: TR('人生如戲・第 25 波'), sk: [TR('投影'), TR('化成剪影'), TR('燈滅')], d: TR('映在紙幕上的皮影大將，扁扁的一整片黑。它能把英雄的影子投出來反過來打英雄；燈一滅，整個戲台都是它的。') },
  { id: 'd30', w: 30, col: DRB[30].col, n: DRB[30].name, where: TR('人生如戲・第 30 波（終幕）'), sk: [TR('提線'), TR('傀儡登台'), TR('斷線'), TR('全場提線')], d: TR('這齣戲的作者。頭頂的十字操控架上垂下無數條線，整個戲班——甚至英雄——都是它的木偶。血量剩一半時線會斷，倒地喘息之後，才是真正的終幕。') },
);
