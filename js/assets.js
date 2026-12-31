'use strict';
// ================= 外部模型載入（KayKit, CC0）=================
const ASSETS = {}, CLIPS = {}, ENV = {}, PERF = { frame: 0, lvl: 0, acc: 0, n: 0, good: 0 };
let ASSETS_READY = false, ENV_TEX = null, ENV_TEX_SAKURA = null;
function b64buf(s) { const bin = atob(s), n = bin.length, u = new Uint8Array(n); for (let i = 0; i < n; i++) u[i] = bin.charCodeAt(i); return u.buffer; }
const CHAR_TEX = {};
const texOf = base => CHAR_TEX[base.startsWith('Skeleton') ? 'Skeleton' : base === 'Rogue_Hooded' ? 'Rogue' : base.startsWith('Ranger') ? 'Ranger' : base.replace(/_M$/, '')];
function loadAssets() {
  const loader = new THREE.GLTFLoader(), parse = buf => new Promise((res, rej) => loader.parse(buf, '', res, rej)), jobs = [];
  const mkTex = src => { const t = new THREE.Texture(src); t.flipY = false; t.encoding = THREE.sRGBEncoding; t.needsUpdate = true; return t; };
  const loadImg = b64 => new Promise((res, rej) => { const img = new Image(); img.onload = () => res(img); img.onerror = rej; img.src = 'data:image/png;base64,' + b64; });
  for (const k in CHAR_B64) {
    if (k.startsWith('TEX_')) jobs.push(loadImg(CHAR_B64[k]).then(img => { CHAR_TEX[k.slice(4)] = mkTex(img); }));
    else jobs.push(parse(b64buf(CHAR_B64[k])).then(g => { if (k === 'ANIMS') for (const c of g.animations) CLIPS[c.name] = c; else ASSETS[k] = g.scene; }));
  }
  jobs.push(loadImg(ENV_B64._TEX).then(img => { ENV_TEX = mkTex(img); ENV_TEX_SAKURA = mkTex(recolorImage(img, { hue: 215, sat: 0.75, lit: 1.25, only: [70, 170] })); }));
  for (const k in ENV_B64) if (k !== '_TEX') jobs.push(parse(b64buf(ENV_B64[k])).then(g => { ENV[k] = g.scene; }));
  if (typeof LOAD !== 'undefined') { let n = 0; for (const j of jobs) j.then(() => LOAD.set(76 + 17 * ++n / jobs.length, TR('正在組裝英雄與怪物模型…'), 94)); }
  return Promise.all(jobs).then(() => {
    for (const k in ASSETS) ASSETS[k].traverse(o => { if (o.isMesh && o.material.userData.tex) { o.material.map = texOf(k); o.material.needsUpdate = true; } });
    for (const k in ENV) ENV[k].traverse(o => { if (o.isMesh) { o.material = envMat(false); o.castShadow = true; o.receiveShadow = true; } });
    // 男角專用的分身（雷法天師、艾德溫）：保留原本的粗眉；其餘（女角共用的身體）眉毛改細長
    for (const k of ['Mage', 'Knight']) { const m = ASSETS[k + '_M'] = THREE.SkeletonUtils.clone(ASSETS[k]); m.traverse(o => { if (o.isSkinnedMesh) o.geometry = o.geometry.clone(); }); faceFix(m, false); }
    for (const k of ['Mage', 'Knight', 'Rogue', 'Rogue_Hooded']) faceFix(ASSETS[k], true);
    ASSETS.Rogue_Hooded.traverse(o => { if (!o.isSkinnedMesh) return; const p = o.geometry.attributes.position;   // 夜鴉：鼻尖壓平，才不會從蒙面巾戳出來
      for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0.45 && Math.abs(p.getX(i)) < 0.13 && p.getY(i) > 1.4 && p.getY(i) < 1.56) p.setZ(i, 0.45); p.needsUpdate = true; });
    for (const k in ASSETS) mergeSkinned(ASSETS[k], o => ATTACH.has(o.name) || /Eyes/.test(o.name));   // 身體各部位合成一塊（配件與眼睛除外）
    ASSETS_READY = true;
  });
}
// 臉部修整：眉毛、眼睛是頭部網格裡各自獨立的小零件，先把它們找出來。
// 眼睛：外眼角那一小撮翹起來的睫毛收回眼眶裡（所有角色）；眉毛：brows=true 時上下壓扁、左右拉長成細長眉（女角）
function faceFix(root, brows) {
  root.traverse(o => { if (!o.isSkinnedMesh || !o.geometry.index) return; const p = o.geometry.attributes.position, ix = o.geometry.index, key = new Map(), w = new Int32Array(p.count);
    for (let i = 0; i < p.count; i++) { const k = Math.round(p.getX(i) * 5000) + '_' + Math.round(p.getY(i) * 5000) + '_' + Math.round(p.getZ(i) * 5000); if (!key.has(k)) key.set(k, key.size); w[i] = key.get(k); }
    const par = Array.from({ length: key.size }, (_, i) => i), find = x => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
    for (let i = 0; i < ix.count; i += 3) { const a = find(w[ix.getX(i)]); par[find(w[ix.getX(i + 1)])] = a; par[find(w[ix.getX(i + 2)])] = a; }
    const comp = new Map(); for (let i = 0; i < p.count; i++) { const r = find(w[i]); if (!comp.has(r)) comp.set(r, []); comp.get(r).push(i); }
    for (const vs of comp.values()) { let x0 = 9, x1 = -9, y0 = 9, y1 = -9, z0 = 9; for (const i of vs) { const x = p.getX(i), y = p.getY(i); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); z0 = Math.min(z0, p.getZ(i)); }
      if (vs.length > 260 || z0 < 0.24 || x0 * x1 < 0 || x1 - x0 > 0.34) continue; const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, s = Math.sign(cx);
      if (y0 > 1.5 && y1 < 1.69) { for (const i of vs) if (Math.abs(p.getX(i)) > 0.244 && p.getY(i) > 1.645) p.setXYZ(i, s * 0.236, 1.64, 0.385); p.needsUpdate = true; }   // 眼睛：收掉眼尾睫毛
      else if (brows && y0 > 1.63 && y1 < 1.84) { for (const i of vs) { const dx = p.getX(i) - cx; p.setX(i, cx + s * 0.015 + dx * 1.2); p.setY(i, cy + 0.01 + (p.getY(i) - cy) * 0.42 - s * dx * 0.03); } p.needsUpdate = true; } } });
}
// 合併蒙皮網格。colorize = true 時把各塊的材質顏色烤進頂點色，整隻只用一個材質（怪物模型用）。
function mergeSkinned(root, skip, colorize) {
  const parts = []; root.traverse(o => { if (o.isSkinnedMesh && !(skip && skip(o))) parts.push(o); });
  if (parts.length < 2) return null;
  // 有些零件（怪物手上的武器等）雖然用同一組骨頭，但「基準姿勢」的資料跟身體不一樣。直接併進身體的骨架會整件跑位（例如惡魔的三叉戟飄在背後），
  // 所以先把這種零件的頂點換算成身體那套基準：v' = 身體bind⁻¹ · 身體boneInverse⁻¹ · 零件boneInverse · 零件bind · v
  { const f = parts[0], fb = new THREE.Matrix4().copy(f.bindMatrix).invert(), M = new THREE.Matrix4(), N = new THREE.Matrix3(), v = new THREE.Vector3(), cache = {};
    for (const q of parts) { if (q === f || q.skeleton === f.skeleton || q.skeleton.bones.length !== f.skeleton.bones.length) continue;
      const diff = q.skeleton.boneInverses.some((m, i) => m.elements.some((e, j) => Math.abs(e - f.skeleton.boneInverses[i].elements[j]) > 1e-4)) || q.bindMatrix.elements.some((e, j) => Math.abs(e - f.bindMatrix.elements[j]) > 1e-4); if (!diff) continue;
      const P = q.geometry.attributes.position, Nm = q.geometry.attributes.normal, SI = q.geometry.attributes.skinIndex, SW = q.geometry.attributes.skinWeight; if (!SI || !SW) continue;
      for (let i = 0; i < P.count; i++) { let bj = SI.getX(i), bw = SW.getX(i); for (const [gi, gw] of [[SI.getY(i), SW.getY(i)], [SI.getZ(i), SW.getZ(i)], [SI.getW(i), SW.getW(i)]]) if (gw > bw) { bw = gw; bj = gi; }
        const T = cache[q.uuid + '_' + bj] || (cache[q.uuid + '_' + bj] = new THREE.Matrix4().copy(fb).multiply(M.copy(f.skeleton.boneInverses[bj]).invert()).multiply(q.skeleton.boneInverses[bj]).multiply(q.bindMatrix));
        v.set(P.getX(i), P.getY(i), P.getZ(i)).applyMatrix4(T); P.setXYZ(i, v.x, v.y, v.z);
        if (Nm) { N.getNormalMatrix(T); v.set(Nm.getX(i), Nm.getY(i), Nm.getZ(i)).applyMatrix3(N).normalize(); Nm.setXYZ(i, v.x, v.y, v.z); } } } }
  const names = ['position', 'normal', 'uv', 'skinIndex', 'skinWeight'].filter(n => parts.every(p => p.geometry.attributes[n]));
  let nv = 0, ni = 0; for (const p of parts) { nv += p.geometry.attributes.position.count; ni += p.geometry.index ? p.geometry.index.count : p.geometry.attributes.position.count; }
  const geo = new THREE.BufferGeometry(), idx = new (nv > 65535 ? Uint32Array : Uint16Array)(ni), col = colorize ? new Float32Array(nv * 3) : null;
  for (const n of names) { const size = parts[0].geometry.attributes[n].itemSize, arr = n === 'skinIndex' ? new Uint16Array(nv * size) : new Float32Array(nv * size); let off = 0;
    for (const p of parts) { const at = p.geometry.attributes[n], k = at.normalized ? 1 / (at.array instanceof Uint8Array ? 255 : at.array instanceof Uint16Array ? 65535 : 1) : 1;
      for (let i = 0; i < at.count; i++) { arr[off++] = at.getX(i) * k; if (size > 1) arr[off++] = at.getY(i) * k; if (size > 2) arr[off++] = at.getZ(i) * k; if (size > 3) arr[off++] = at.getW(i) * k; } }
    geo.setAttribute(n, new THREE.BufferAttribute(arr, size)); }
  let vo = 0, io = 0;
  for (const p of parts) { const g = p.geometry, c = g.attributes.position.count;
    if (g.index) for (let i = 0; i < g.index.count; i++) idx[io++] = g.index.getX(i) + vo; else for (let i = 0; i < c; i++) idx[io++] = i + vo;
    if (col) { const cc = p.material.color; for (let i = 0; i < c; i++) { col[(vo + i) * 3] = cc.r; col[(vo + i) * 3 + 1] = cc.g; col[(vo + i) * 3 + 2] = cc.b; } }
    vo += c; }
  geo.setIndex(new THREE.BufferAttribute(idx, 1)); if (col) geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const first = parts[0], mat = colorize ? new THREE.MeshStandardMaterial({ vertexColors: true, skinning: true, metalness: 0, roughness: 0.8 }) : first.material;
  const m = new THREE.SkinnedMesh(geo, mat); m.name = 'Merged'; m.bind(first.skeleton, first.bindMatrix); m.frustumCulled = false; m.castShadow = first.castShadow;
  first.parent.add(m); for (const p of parts) p.parent.remove(p);
  return m;
}
const _envMats = {};
function envMat(sakura, tint) { const k = (sakura ? 's' : 'n') + (tint || '');
  return _envMats[k] || (_envMats[k] = new THREE.MeshStandardMaterial({ map: sakura ? ENV_TEX_SAKURA : ENV_TEX, roughness: 0.85, metalness: 0, color: tint || 0xffffff })); }
function envModel(name, height) {
  const g = ENV[name].clone(true), box = new THREE.Box3().setFromObject(g), s = height / (box.max.y - box.min.y);
  g.scale.setScalar(s); g.position.y = -box.min.y * s; const w = new THREE.Group(); w.add(g); return w;
}

// 貼圖換色：hue 位移(度)、sat/lit 倍率；skin 色相範圍預設保留不變；only=[a,b] 則只改該色相範圍
function recolorImage(img, o) {
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height), p = d.data;
  for (let i = 0; i < p.length; i += 4) {
    const r = p[i] / 255, g = p[i + 1] / 255, b = p[i + 2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, dl = mx - mn;
    let h = 0, s = 0;
    if (dl > 0.0001) { s = dl / (1 - Math.abs(2 * l - 1)); h = mx === r ? ((g - b) / dl) % 6 : mx === g ? (b - r) / dl + 2 : (r - g) / dl + 4; h *= 60; if (h < 0) h += 360; }
    if (o.dark) { const px = ((i >> 2) % c.width) / c.width, py = (((i >> 2) / c.width) | 0) / c.height;   // dark=[u0,v0,u1,v1]：貼圖上這一塊（頭髮、眉毛）染成黑色
      if (px >= o.dark[0] && px < o.dark[2] && py >= o.dark[1] && py < o.dark[3]) { const k = l * 0.26; p[i] = k * 235; p[i + 1] = k * 240; p[i + 2] = k * 275; continue; } }
    if (o.paint) { const px = ((i >> 2) % c.width) / c.width, py = (((i >> 2) / c.width) | 0) / c.height, q = o.paint.find(q => px >= q[0] && px < q[2] && py >= q[1] && py < q[3]);   // paint=[[u0,v0,u1,v1,r,g,b]]：貼圖上這一塊改成指定顏色（保留原本的明暗）
      if (q) { const k = 0.55 + l * 0.9; p[i] = Math.min(255, q[4] * k); p[i + 1] = Math.min(255, q[5] * k); p[i + 2] = Math.min(255, q[6] * k); continue; } }
    if (o.only) { if (s < 0.12 || h < o.only[0] || h > o.only[1]) continue; }
    else if (s > 0.15 && h >= 8 && h <= 42 && !o.all) continue; // 膚色與皮革保留
    let nh = (h + (o.hue || 0) + 360) % 360, ns = clamp(s * (o.sat === undefined ? 1 : o.sat), 0, 1), nl = clamp(l * (o.lit === undefined ? 1 : o.lit), 0, 1);
    if (o.gray !== undefined && s < 0.15) { nh = o.gray; ns = o.graySat || 0.35; }
    const cc = (1 - Math.abs(2 * nl - 1)) * ns, hp = nh / 60, xx = cc * (1 - Math.abs(hp % 2 - 1)), m = nl - cc / 2;
    let rr = 0, gg = 0, bb = 0;
    if (hp < 1) { rr = cc; gg = xx; } else if (hp < 2) { rr = xx; gg = cc; } else if (hp < 3) { gg = cc; bb = xx; } else if (hp < 4) { gg = xx; bb = cc; } else if (hp < 5) { rr = xx; bb = cc; } else { rr = cc; bb = xx; }
    p[i] = (rr + m) * 255; p[i + 1] = (gg + m) * 255; p[i + 2] = (bb + m) * 255;
  }
  x.putImageData(d, 0, 0); return c;
}

// ================= 角色 =================
const ATTACH = new Set(['1H_Sword_Offhand', 'Badge_Shield', 'Rectangle_Shield', 'Round_Shield', 'Spike_Shield', '1H_Sword', '2H_Sword', 'Knight_Helmet', 'Knight_Cape', '1H_Axe_Offhand', 'Barbarian_Round_Shield', '1H_Axe', '2H_Axe', 'Mug',
  'Barbarian_Hat', 'Barbarian_Cape', 'Spellbook', 'Spellbook_open', '1H_Wand', '2H_Staff', 'Mage_Hat', 'Mage_Cape', 'Knife_Offhand', '1H_Crossbow', '2H_Crossbow', 'Knife', 'Throwable', 'Rogue_Cape',
  'Skeleton_Mage_Hat', 'Skeleton_Rogue_Hood', 'Skeleton_Rogue_Cape', 'Skeleton_Warrior_Helmet', 'Skeleton_Warrior_Cloak', 'Skeleton_Minion_Cloak']);
const _charMats = {};
function charMaterial(base, cfg) {
  const key = base + '|' + (cfg.skin || '');
  if (_charMats[key]) return _charMats[key];
  let src = null; ASSETS[base].traverse(o => { if (!src && o.isMesh && o.material.map) src = o.material; });
  const m = src.clone(); m.skinning = true;
  if (cfg.recolor) { const t = new THREE.Texture(recolorImage(src.map.image, cfg.recolor)); t.flipY = false; t.encoding = THREE.sRGBEncoding; t.needsUpdate = true; m.map = t; }
  if (cfg.mul) m.color.set(cfg.mul);
  if (cfg.emissive) { m.emissive.set(cfg.emissive); m.emissiveMap = m.map; }
  if (cfg.opacity) { m.transparent = true; m.opacity = cfg.opacity; }
  return _charMats[key] = m;
}
function heldMaterial(base, cfg) {
  const key = base + '|held|' + (cfg.holdMul || '') + '|' + (cfg.holdEmissive || '');
  if (!_charMats[key]) { const m = charMaterial(base, { skin: 'wp' + (cfg.holdMul || ''), mul: cfg.holdMul, emissive: cfg.holdEmissive }).clone(); m.skinning = false; _charMats[key] = m; }
  return _charMats[key];
}
// KayKit 2.0 的角色沒有 IK 輔助骨，動作裡那些軌道要先拿掉（不然每次播放都會跳找不到骨頭的警告）
const _clipsNoIK = {};
function clipNoIK(n) { return _clipsNoIK[n] || (_clipsNoIK[n] = new THREE.AnimationClip(n + '_noIK', CLIPS[n].duration, CLIPS[n].tracks.filter(t => !/IK|control/.test(t.name)))); }
// cfg: { base, skin(快取鍵), recolor, mul, emissive, show:[], hold:{r:[base,node], l:[base,node]}, shadow, anims:{idle,run,atk:[],cast,die}, atkSpeed }
function makeChar(cfg) {
  const root = new THREE.Group(), m = THREE.SkeletonUtils.clone(ASSETS[cfg.base]); root.add(m);
  const mat = charMaterial(cfg.base, cfg), matStatic = (() => { const k = cfg.base + '|' + (cfg.skin || '') + '|st'; if (!_charMats[k]) { _charMats[k] = mat.clone(); _charMats[k].skinning = false; } return _charMats[k]; })();
  const show = new Set(cfg.show || []), bones = {};
  m.traverse(o => {
    if (o.isBone || o.type === 'Object3D') bones[o.name] = o;
    if (!o.isMesh) return;
    o.material = o.isSkinnedMesh ? mat : matStatic; o.castShadow = !!cfg.shadow; o.frustumCulled = false;
    if (ATTACH.has(o.name) && !show.has(o.name)) o.visible = false;
  });
  if (cfg.hold) for (const side in cfg.hold) { const [b, n] = cfg.hold[side], src = ASSETS[b].getObjectByName(n), slot = bones[side === 'r' ? 'handslotr' : 'handslotl'];
    if (src && slot) { const w = src.clone(); w.visible = true; w.castShadow = !!cfg.shadow; w.material = heldMaterial(b, cfg); slot.add(w); } }
  let skel = null;
  m.traverse(o => { if (o.isSkinnedMesh) { if (!skel) skel = o.skeleton; else { const old = o.skeleton; o.bind(skel, o.bindMatrix); if (old !== skel) old.dispose(); } } });
  const mixer = new THREE.AnimationMixer(m), acts = {}, A = Object.assign({ idle: 'Idle', run: 'Running_A', atk: ['1H_Melee_Attack_Chop'], cast: 'Spellcast_Shoot', die: 'Death_A' }, cfg.anims || {});
  const act = n => acts[n] || (acts[n] = mixer.clipAction(cfg.noIK ? clipNoIK(n) : CLIPS[n]));
  const c = { root, model: m, bones, mixer, A, cur: null, lockT: 0, swingPrev: false, atkSpeed: cfg.atkSpeed || 1.5,
    // 回收：角色從場上移除時釋放骨架貼圖與動畫資料（材質、模型幾何是共用的，不能釋放）
    free() { if (this.freed) return; this.freed = true; mixer.stopAllAction(); mixer.uncacheRoot(m); if (skel) skel.dispose(); },
    play(name, once, speed, fade) {
      const a = act(name); if (this.cur === a && !once) return;
      a.reset(); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = !!once; a.timeScale = speed || 1; a.fadeIn(fade === undefined ? 0.12 : fade).play();
      if (this.cur && this.cur !== a) this.cur.fadeOut(fade === undefined ? 0.12 : fade); this.cur = a;
      this.lockT = once ? CLIPS[name].duration / (speed || 1) * 0.85 : 0;
    } };
  c.play(A.idle); mixer.update(0);
  return c;
}
const _fq = new THREE.Quaternion();
function animChar(u, dt) {
  const c = u.char; if (!c) return;
  if (u.reqAnim) { c.play(u.reqAnim, true, u.reqSpeed || 1.3); u.reqAnim = null; u.reqSpeed = 0; c.locked = 'cast'; }
  else if (u.swingT > 0 && !c.swingPrev) { const l = c.A.atk; c.play(l[u.atkPick !== undefined ? u.atkPick % l.length : (Math.random() * l.length) | 0], true, Math.max(c.atkSpeed, 1.0 / Math.max(0.3, getAtkInt(u)))); c.locked = 'atk'; }
  c.swingPrev = u.swingT > 0;
  if (c.lockT > 0) { c.lockT -= dt; if (u.moving && c.lockT < 99) c.lockT = Math.min(c.lockT, 0.08); }
  if (c.lockT <= 0) { if (u.loopAnim) c.play(u.loopAnim, false, 1.4); else if (u.moving) c.play(c.A.run, false, clamp(getSpeed(u) / 5.2, 0.6, 2)); else c.play(c.A.idle); }
  if (c.bow) { const k = c.locked === 'atk' && c.lockT > 0 && c.cur ? c.cur.time / c.cur.getClip().duration : 1; c.bow.morphTargetInfluences[0] = k < 0.3 ? k / 0.3 : Math.max(0, 1 - (k - 0.3) / 0.08); }   // 拉弓→放箭
  if (c.flame) { const t = performance.now() / 1000, k = 1 + Math.sin(t * 11) * 0.08; c.flameHold.getWorldQuaternion(_fq); c.flame.quaternion.copy(_fq.invert()); c.flame.scale.set(k, 1 + Math.sin(t * 7.3) * 0.16, k); }   // 狐火：永遠朝上、微微跳動
  if (u.onScreen === false) return;
  if (u.kind === 'creep' && !u.boss && units.length > 70) { if ((PERF.frame + u.id) & 1) return; dt *= 2; }   // 怪很多時，小怪的動畫隔一格更新
  c.mixer.update(dt);
}
