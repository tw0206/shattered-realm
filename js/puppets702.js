'use strict';
// ================= 魔偶之書（7.02 優化第七批 #27 #28，2026-11-06）=================
// #27 魔偶不再有存在時間；全部魔偶加起來最多 5 隻（一局只能學一本書，所以場上只會有同一種）。召喚第 6 隻時，最早上台的那隻退場。
//     附近沒有敵人時每秒回 3% 生命，才不會一路被磨到死。
// #28 原本的「提線大木偶」（嘲諷）之外，再加四本：長槍、盾手、法師、補師。
//     兌換規則跟原本那本一樣（🧵提魂線絲 3 條，再兌換一次＝升一級，最高 4 級覺醒），全部吃英雄的主屬性加成。
// 這支要在 drama.js、hero20.js、skins.js、gallery702.js 之後載入。
const PP = { cap: 5, regen: 0.03, regenR: 9 };
// 每一種魔偶：數值（L＝書的等級 1～4）、模型、技能每幾秒放一次（skT）
const PPK = {
  pp_book: { item: 'pbook', u: TR('提線大木偶'), cloth: 0, scale: 1.55,
    hp: L => DRAMA.book.hp(L), dmg: L => DRAMA.book.dmg(L), armor: L => DRAMA.book.armor(L), range: 2.2, atkInt: 1.0 },
  pp_spear: { item: 'pspear', n: TR('長槍魔偶之書'), u: TR('長槍木偶'), icon: '🔱', cloth: 0x1c3a8c, scale: 1.35,
    hp: L => 420 + 260 * L, dmg: L => 36 + 22 * L, armor: L => 3 + L, range: 3.2, atkInt: 1.1, cleave: 0.6, skT: 5, len: 9, w: 1.5, mul: 2.2 },
  pp_shield: { item: 'pshield', n: TR('盾手魔偶之書'), u: TR('盾手木偶'), icon: '🛡️', cloth: 0x3a4a5e, scale: 1.5,
    hp: L => 950 + 550 * L, dmg: L => 20 + 12 * L, armor: L => 10 + 3 * L, range: 2.2, atkInt: 1.2, skT: 4, taunt: 7, tauntT: 2.5, bashN: 3, bashT: 0.6 },
  pp_mage: { item: 'pmage', n: TR('法師魔偶之書'), u: TR('法師木偶'), icon: '🔮', cloth: 0x5a1a8a, scale: 1.3,
    hp: L => 360 + 200 * L, dmg: L => 34 + 20 * L, armor: L => 2 + L, range: 9, atkInt: 1.3, proj: 0xa080ff, skT: 6, r: 4, mul: 1.3, slow: 0.35, slowT: 2.5 },
  pp_heal: { item: 'pheal', n: TR('補師魔偶之書'), u: TR('補師木偶'), icon: '💚', cloth: 0xe8e2c8, scale: 1.3,
    hp: L => 380 + 210 * L, dmg: L => 18 + 10 * L, armor: L => 2 + L, range: 9, atkInt: 1.3, proj: 0x80ffa0, skT: 4, heal: L => 50 + 40 * L, healR: 14 },
};
const ppIsBook = b => !!(b && SK[b] && SK[b].abyss === 'puppet');
const ppOf = h => units.filter(u => u.ppPup && u.alive && u.owner === h);

// ---------- 模型：都是蘭斯那種木頭玩具兵，換罩袍顏色與手上的東西 ----------
// 把 meshName 那件武器的模型藏起來，沿著它最長的那一軸換成自己做的東西（長槍、法杖頂端的寶珠）
// 尺寸用「世界單位」來做（u＝那件武器模型一單位等於幾個世界單位），再縮回武器自己的座標
function ppOnWeapon(c, meshName, build) {
  c.root.updateMatrixWorld(true);
  c.root.traverse(o => { if (o.name !== meshName || !o.isMesh) return; o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox, sz = bb.getSize(new THREE.Vector3());
    const ax = sz.x >= sz.y && sz.x >= sz.z ? 'x' : sz.y >= sz.z ? 'y' : 'z', ws = o.getWorldScale(new THREE.Vector3()), u = ws[ax] / (c.root.scale.x || 1);
    const g = new THREE.Group(); g.scale.setScalar(1 / u); o.add(g); build(o, ax, bb, u, g); });
}
// 武器改成「照手的實際姿勢擺好再黏到手上」：先把待機動作擺出來，用世界座標把武器放到該在的位置（法杖立在地上、長槍兩手橫握），
// 再用 attach 黏到右手骨頭，之後跟著手一起動。以前是沿著原本那把劍的方向接，劍在待機時是劍尖朝下，所以法杖變成寶珠朝下。
function ppPose(c, clip) { c.play(clip, false, 1, 0); c.mixer.update(0.4); c.root.updateMatrixWorld(true); }
function ppHideSword(c) { c.root.traverse(o => { if (o.isMesh && o.name === '1H_Sword') o.material = new THREE.MeshBasicMaterial({ visible: false }); }); }
// 沿著 dir 方向的一根棍子（世界單位）：從 a 點開始、長 L
function ppStick(a, dir, L, r, mt) { const m = mk(GEO.cyl8, mt, 0, 0, 0, r, L, r); m.quaternion.setFromUnitVectors(V3(0, 1, 0), dir); m.position.copy(a).addScaledVector(dir, L / 2); return m; }
function ppAttach(c, g) { g.updateMatrixWorld(true); (c.bones.handr || c.root).attach(g); }
function ppModel(kind) {
  const K = PPK[kind], mat = (col, em) => M(col, em || 0, { roughness: 0.55 });
  if (kind === 'pp_book') return npPuppetModel();
  const hand = c => c.bones.handr.getWorldPosition(new THREE.Vector3());
  if (kind === 'pp_spear') {
    // 長槍：兩手握（雙手武器的待機與攻擊動作），槍頭朝前；普攻輪流「高舉往前劈」與「橫掃一圈」（橫掃配合濺射），技能（直線突刺）用高舉往前劈
    const c = npPuppetModel({ cloth: K.cloth, noSkin: true, show: ['1H_Sword'], anims: { idle: '2H_Melee_Idle', atk: ['2H_Melee_Attack_Chop', '2H_Melee_Attack_Spinning'], cast: '2H_Melee_Attack_Chop' }, atkSpeed: 1.4 });
    ppHideSword(c); ppPose(c, '2H_Melee_Idle');
    const pr = hand(c), pl = c.bones.handl.getWorldPosition(new THREE.Vector3()), lr = pl.clone().sub(pr).setY(0).normalize();
    // 槍頭朝前（+z）、稍微往上，再往左手那邊偏一點：兩手一前一後握著
    const dir = V3(0, 0.18, 1).addScaledVector(lr, 0.45).normalize();
    const L = 3.0, back = 0.7, a = pr.clone().addScaledVector(dir, -back), g = new THREE.Group();
    g.add(ppStick(a, dir, L, 0.05, mat(0x8a5a2a)));
    const tip = mk(GEO.cone6, mat(0xdfe4ee, 0x202830), 0, 0, 0, 0.11, 0.45, 0.11); tip.quaternion.setFromUnitVectors(V3(0, 1, 0), dir); tip.position.copy(a).addScaledVector(dir, L + 0.2); g.add(tip);
    const tas = mk(GEO.cone6, mat(0xc01c28), 0, 0, 0, 0.12, 0.2, 0.12); tas.quaternion.setFromUnitVectors(V3(0, -1, 0), dir); tas.position.copy(a).addScaledVector(dir, L - 0.08); g.add(tas);
    ppAttach(c, g); c.play(c.A.idle); c.mixer.update(0);
    return c; }
  if (kind === 'pp_shield') {
    // 盾手：單手劍＋大盾；待機舉盾防禦，嘲諷技能也是舉盾
    const c = npPuppetModel({ cloth: K.cloth, noSkin: true, show: ['1H_Sword', 'Rectangle_Shield'], anims: { idle: 'Block', atk: ['1H_Melee_Attack_Chop', '1H_Melee_Attack_Slice_Diagonal'], cast: 'Block' }, atkSpeed: 1.4 });
    c.root.traverse(o => { if (o.name === 'Rectangle_Shield' && o.isMesh) { o.scale.multiplyScalar(1.35); o.material = M(0x5a6a7e, 0x10141a, { metalness: 0.5, roughness: 0.4 }); } });
    return c; }
  // 法師：長法杖立在地上（駐地施法），攻擊時把杖往前一指，技能時高舉法杖
  // 補師：短杖斜舉在胸前，攻擊時往前一指，補血時高舉
  // 技能都用 Spellcast_Long：Spellcast_Summon／Raise 會把手腕翻過來，杖頭變成朝下
  const heal = kind === 'pp_heal';
  const c = npPuppetModel({ cloth: K.cloth, noSkin: true, show: ['1H_Sword'], anims: { idle: 'Idle', atk: ['Spellcast_Shoot'], cast: 'Spellcast_Long' }, atkSpeed: 1.0 });
  ppHideSword(c); ppPose(c, 'Idle');
  const pr = hand(c), g = new THREE.Group();
  let dir, a, L;
  if (heal) { L = 1.5; dir = V3(0.1, 1, 0.55).normalize(); a = pr.clone().addScaledVector(dir, -0.35); }
  else { L = 2.4; dir = V3(0.04, 1, 0.12).normalize(); a = pr.clone().addScaledVector(dir, -(pr.y - 0.03) / dir.y); }   // 杖底剛好碰到地面
  g.add(ppStick(a, dir, L, heal ? 0.045 : 0.055, mat(heal ? 0xb88a3a : 0x5a3a20)));
  const top = a.clone().addScaledVector(dir, L + 0.12);
  // 杖頭：法師是一圈托住寶珠的木爪，補師是一圈金環
  if (heal) { const ring = mk(GEO.torus, M(0xd8b048, 0x302000, { metalness: 0.6, roughness: 0.35 }), 0, 0, 0, 0.2, 0.2, 0.2); ring.position.copy(top); ring.quaternion.setFromUnitVectors(V3(0, 0, 1), dir); g.add(ring); }
  else for (let k = 0; k < 3; k++) { const cl = mk(GEO.cone6, mat(0x5a3a20), 0, 0, 0, 0.05, 0.3, 0.05); const ang = k * 2.094; cl.position.copy(top).add(V3(Math.cos(ang) * 0.15, -0.1, Math.sin(ang) * 0.15)); cl.rotation.set(Math.sin(ang) * 0.5, 0, -Math.cos(ang) * 0.5); g.add(cl); }
  const orb = mk(GEO.sph, M(K.proj, K.proj, { roughness: 0.3 }), 0, 0, 0, heal ? 0.15 : 0.17, heal ? 0.15 : 0.17, heal ? 0.15 : 0.17); orb.position.copy(top); g.add(orb);
  const sp = new THREE.Sprite(glowMat(K.proj, 0.85)); sp.scale.set(0.8, 0.8, 1); sp.position.copy(top); g.add(sp);
  ppStaffRec(c, g); ppAttach(c, g); c.play(c.A.idle); c.mixer.update(0);
  return c;
}
// 拿杖的魔偶走路時：跑步動作的右手會大幅前後甩，杖跟著歪成斜的、橫的。
// 所以走路時杖只跟著手「移動」，角度維持待機時的樣子（法杖直立、補師斜舉）；停下、攻擊、施法時慢慢回到跟著手轉
function ppStaffRec(c, g) { c.root.updateMatrixWorld(true); const ri = c.root.matrixWorld.clone().invert(), hp = c.bones.handr.getWorldPosition(new THREE.Vector3()).applyMatrix4(ri);
  c.ppSt = { g, rel: ri, h0: hp, w: 0, p0: null, q0: null, s0: null }; }
const _psM = new THREE.Matrix4(), _psI = new THREE.Matrix4(), _psT = new THREE.Matrix4(), _psV = new THREE.Vector3(), _psP = new THREE.Vector3(), _psQ = new THREE.Quaternion(), _psS = new THREE.Vector3();
function ppStaffAnim(u, dt) {
  animChar(u, dt); const c = u.char, S = c && c.ppSt; if (!S || u.onScreen === false) return;
  const g = S.g; if (!S.p0) { S.p0 = g.position.clone(); S.q0 = g.quaternion.clone(); S.s0 = g.scale.clone(); }
  const want = u.moving && !(c.lockT > 0) ? 1 : 0; S.w += (want - S.w) * Math.min(1, (dt > 0 ? dt : 0) * 10); if (!(S.w >= 0)) S.w = 0;
  if (S.w < 0.01) { g.position.copy(S.p0); g.quaternion.copy(S.q0); return; }
  c.root.updateMatrixWorld(true); const hb = c.bones.handr;
  _psI.copy(c.root.matrixWorld).invert(); _psV.setFromMatrixPosition(hb.matrixWorld).applyMatrix4(_psI).sub(S.h0);
  _psT.makeTranslation(_psV.x, _psV.y, _psV.z).multiply(S.rel);
  _psM.copy(hb.matrixWorld).invert().multiply(c.root.matrixWorld).multiply(_psT); _psM.decompose(_psP, _psQ, _psS);
  g.position.copy(S.p0).lerp(_psP, S.w); g.quaternion.copy(S.q0).slerp(_psQ, S.w); g.scale.copy(S.s0);
}

// ---------- 召喚（每一本共用）----------
function ppSummon(hp, L, kind) {
  const h = RAW(hp); h.abK = 1; const K = PPK[kind], k = scMult(hp, hp.__sk), c = ppModel(kind), a = (h.face || 0) + 1.2 + ppOf(h).length * 0.9;
  // 上限 5 隻：多出來的話，最早上台的退場
  const old = ppOf(h).sort((p, q) => p.ppBorn - q.ppBorn); while (old.length >= PP.cap) { const u = old.shift(); fxBurst(u.x, 1.5, u.z, 0xffe0a0, 14, 6, 0.3, 0.5); kill(u, null); }
  const r = 2.4, g = makeSummonUnit(h, { name: K.u, ppPup: true, ppKind: kind, ppBook: kind === 'pp_book', ppAw: L >= DRAMA.book.max, ppL: L, ppBorn: G.t, mesh: c.root, char: c, anim: c.ppSt ? ppStaffAnim : animChar,
    x: h.x + Math.sin(a) * r, z: h.z + Math.cos(a) * r, hp: K.hp(L) * k + 25 * h.level, dmg: K.dmg(L) * k + 1.2 * h.level, armor: K.armor(L), atkInt: K.atkInt, atkRange: K.range,
    proj: K.proj || 0, speed: 6, radius: 1.0, height: 3.4, life: 1e9, scan: Math.max(12, K.range + 4), leashR: 16, offX: Math.sin(a) * 2.6, offZ: Math.cos(a) * 2.6 });
  if (K.cleave) g.flags = { cleave: K.cleave, cleaveR: K.range };
  if (K.heal) g.ppHeal = K.heal(L) * k + 3 * h.level;
  c.root.scale.setScalar(K.scale); g.ppT = kind === 'pp_book' ? 0.3 : 1.5;
  fxPillar(g.x, g.z, 0xffe0a0, 1.6, 12, 0.6); fxRing(g.x, g.z, 4, 0xffd76a, 0.6); sfx('buff');
}

// ---------- 說明 ----------
const ppHead = (L, aw) => L >= DRAMA.book.max ? TR`<span style="color:#ffd23e">【已覺醒：${aw}】</span><br>` : TR`<span class="c-d">升到 ${DRAMA.book.max} 級後覺醒：${aw}</span><br>`;
const ppStat = (K, L) => TR`召喚一隻${K.u}上台戰鬥，不會消失（生命 ${K.hp(L)}、攻擊 ${K.dmg(L)}，吃你的主屬性加成）。場上的魔偶最多 ${PP.cap} 隻，再召喚時最早上台的那隻退場；附近沒有敵人時會慢慢回血。`;
const PP_DESC = {
  pp_book: L => { const B = DRAMA.book; return ppHead(L, TR('斷線之網')) + ppStat(PPK.pp_book, L) + TR`<br>每 ${B.tauntEvery} 秒嘲諷身邊 ${B.taunt} 範圍內的敵人，讓牠們改打木偶。`
    + (L >= B.max ? TR`<br>覺醒：木偶倒下時炸成一張線網，把 ${B.netR} 範圍內的敵人定住 ${B.netT} 秒。` : ''); },
  pp_spear: L => { const K = PPK.pp_spear; return ppHead(L, TR('三叉突刺')) + ppStat(K, L) + TR`<br>普攻是大範圍的槍掃（身邊的敵人一起受到 ${Math.round(K.cleave * 100)}% 傷害）；每 ${K.skT} 秒朝敵人使出「穿雲突刺」，貫穿一整排（長 ${K.len}）造成 ${Math.round(K.mul * 100)}% 攻擊的傷害。`
    + (L >= DRAMA.book.max ? TR('<br>覺醒：突刺一次刺出三道，呈扇形貫穿。') : ''); },
  pp_shield: L => { const K = PPK.pp_shield; return ppHead(L, TR('鐵壁')) + ppStat(K, L) + TR`<br>普攻是盾擊，每 ${K.bashN} 下暈眩目標 ${K.bashT} 秒（首領不會暈）；每 ${K.skT} 秒嘲諷身邊 ${K.taunt} 範圍內的敵人 ${K.tauntT} 秒。生命、護甲最高。`
    + (L >= DRAMA.book.max ? TR('<br>覺醒：每次嘲諷後 3 秒內受到的傷害減半。') : ''); },
  pp_mage: L => { const K = PPK.pp_mage; return ppHead(L, TR('冰封法陣')) + ppStat(K, L) + TR`<br>普攻是射向單一敵人的魔法球；每 ${K.skT} 秒在敵人腳下展開法陣，${K.r} 範圍內的敵人受到 ${Math.round(K.mul * 100)}% 攻擊的魔法傷害並緩速 ${Math.round(K.slow * 100)}%（${K.slowT} 秒）。不會嘲諷。`
    + (L >= DRAMA.book.max ? TR('<br>覺醒：法陣範圍變大，而且先把敵人凍住 1 秒。') : ''); },
  pp_heal: L => { const K = PPK.pp_heal; return ppHead(L, TR('同心')) + ppStat(K, L) + TR`<br>普攻是射向單一敵人的魔法球；每 ${K.skT} 秒替你的英雄（只補你操作的英雄）恢復 ${K.heal(L)} 生命（吃主屬性加成），距離 ${K.healR} 以內才補得到。`
    + (L >= DRAMA.book.max ? TR('<br>覺醒：補你的英雄時，身邊的其他魔偶也一起恢復同樣的生命。') : ''); },
};

// ---------- 技能書與商品 ----------
SK.pp_book.desc = PP_DESC.pp_book;
SK.pp_book.cast = function (hp, L) { ppSummon(hp, L, 'pp_book'); };
for (const kind of ['pp_spear', 'pp_shield', 'pp_mage', 'pp_heal']) { const K = PPK[kind];
  SK[kind] = Object.assign({}, SK.pp_book, { name: K.n, icon: K.icon, desc: PP_DESC[kind], cast(hp, L) { ppSummon(hp, L, kind); } });
  ITEMS[K.item] = Object.assign({}, ITEMS.pbook, { name: K.n, icon: K.icon, book: kind }); }
ITEMS.pbook.note = TR`【兌換】🧵提魂線絲 ×${DRAMA.threadCost}。學會後佔用技能書欄位（D 鍵）；魔偶之書（五本）與冥淵之書合起來一局只能學一本。已經學會時再兌換一次＝升一級（每級 1 條，最高 ${DRAMA.book.max} 級，4 級覺醒）。所有模式都能用。`;
for (const kind of ['pp_spear', 'pp_shield', 'pp_mage', 'pp_heal']) ITEMS[PPK[kind].item].note = ITEMS.pbook.note;

// 兌換：原本只認 pp_book，改成五本都認（學了其中一本就不能換別本）
const _buyItemPP = buyItem;
buyItem = function (h, id) { const it = ITEMS[id];
  if (!it || !ppIsBook(it.book)) { if (it && it.abyss && ppIsBook(h.book)) return TR`這一局已經學會${SK[h.book].name}，不能再換別本`; return _buyItemPP.apply(this, arguments); }
  if (!h.isPlayer) return TR('電腦隊友不會使用魔偶之書');
  if (h.book && SK[h.book] && SK[h.book].abyss && h.book !== it.book) return TR`這一局已經學會${SK[h.book].name}，不能再換別本`;
  const up = h.book === it.book, need = up ? 1 : DRAMA.threadCost; if (up && (h.abLv || 1) >= DRAMA.book.max) return TR`${it.name}已經升到最高級`;
  if ((G.mats.thread || 0) < need) return TR`素材不足：${MATS.thread.name}（${G.mats.thread || 0}/${need}），來源：${MATS.thread.from}`;
  G.mats.thread -= need; if (up) h.abLv = (h.abLv || 1) + 1; else { h.book = it.book; h.abLv = 1; h.cds[4] = 0; }
  if (h.alive) { fxPillar(h.x, h.z, 0xffe0a0, 1.3, 9, 0.8); fxRing(h.x, h.z, 4, 0xffd76a, 0.6); } sfx('lvl');
  msg(up ? TR`${it.name}升到 ${h.abLv} 級` : TR`學會了${it.name}`, 'good'); return null; };

// ---------- 每一種魔偶的技能 ----------
const PP_SK = {
  pp_spear(u, K) { const t = u.target; if (!t || !isFoe(t) || dist(u, t) > K.len) return false; const a0 = Math.atan2(t.x - u.x, t.z - u.z);
    for (const da of u.ppAw ? [-0.38, 0, 0.38] : [0]) { const a = a0 + da, dx = Math.sin(a), dz = Math.cos(a), x1 = u.x + dx * K.len, z1 = u.z + dz * K.len;
      for (const e of enemiesInRadius(u.x, u.z, K.len + 1)) { const px = e.x - u.x, pz = e.z - u.z, along = px * dx + pz * dz; if (along < 0 || along > K.len) continue;
        if (Math.abs(px * dz - pz * dx) <= K.w + e.radius * 0.5) damage(u, e, u.dmg * K.mul, false); }
      fxBeam(V3(u.x, 1.4, u.z), V3(x1, 1.2, z1), 0x9fd0ff, 0.35, 0.18); fxBurst(x1, 1, z1, 0xcfe8ff, 8, 6, 0.25, 0.4); }
    u.faceT = a0; u.reqAnim = u.char && u.char.A.cast; sfx('slash'); return true; },
  pp_shield(u, K) { let n = 0; for (const e of enemiesInRadius(u.x, u.z, K.taunt)) if (!e.boss) { e.tauntBy = u; e.tauntT = K.tauntT; e.target = u; n++; }
    if (!n) return false; fxRing(u.x, u.z, K.taunt, 0x9fb8d8, 0.5); fxBurst(u.x, 2, u.z, 0xcfe0ff, 10, 6, 0.25, 0.4);
    if (u.ppAw) addBuff(u, { id: 'ppGuard', dur: 3, taken: 0.5 }); sfx('buff'); return true; },
  pp_mage(u, K) { const t = u.target; if (!t || !isFoe(t) || dist(u, t) > K.range + 2) return false; const x = t.x, z = t.z, r = u.ppAw ? K.r + 1.5 : K.r;
    u.reqAnim = u.char && u.char.A.cast; fxRing(x, z, r, 0xa080ff, 0.5, 0.2, 0.3);
    B.warn(x, z, r, 0.5, 0xa080ff, () => { if (!u.alive) return; for (const e of enemiesInRadius(x, z, r)) { damage(u, e, u.dmg * K.mul, true); addBuff(e, { id: 'ppSlow', dur: K.slowT, ms: -K.slow }); if (u.ppAw) stun(e, 1); }
      fxBurst(x, 0.8, z, u.ppAw ? 0xbfe8ff : 0xa080ff, 20, 8, 0.3, 0.5); fxRing(x, z, r, u.ppAw ? 0xbfe8ff : 0xc0a0ff, 0.5); sfx('zap'); }); return true; },
  pp_heal(u, K) { const o = u.owner; if (!o || !o.alive || o.hp >= o.maxHp - 1 || dist(u, o) > K.healR) return false;
    healUnit(o, u.ppHeal); fxBeam(V3(u.x, 3, u.z), V3(o.x, 1.5, o.z), 0x80ffa0, 0.4, 0.1); fxPillar(o.x, o.z, 0x80ffa0, 0.8, 4, 0.4); u.reqAnim = u.char && u.char.A.cast;
    if (u.ppAw) for (const p of ppOf(o)) if (p !== u && dist(p, u) < 8) { healUnit(p, u.ppHeal, true); fxBeam(V3(u.x, 3, u.z), V3(p.x, 2, p.z), 0x80ffa0, 0.3, 0.06); }
    sfx('heal'); return true; },
};
const _summonUpdatePP = summonUpdate;
summonUpdate = function (u, dt) { const r = _summonUpdatePP(u, dt);
  if (!u.ppPup || !u.alive) return r;
  if (u.hp < u.maxHp && !enemiesInRadius(u.x, u.z, PP.regenR).some(e => !e.neutral)) u.hp = Math.min(u.maxHp, u.hp + u.maxHp * PP.regen * dt);
  const K = PPK[u.ppKind], f = PP_SK[u.ppKind]; if (!f || u.stunT > 0) return r;
  if ((u.ppT -= dt) <= 0) u.ppT = f(u, K) ? K.skT : 0.5;   // 沒放成（沒目標）就半秒後再試
  return r; };
// 盾手的盾擊：每第 N 下暈眩目標
const _attackHitPP = attackHit;
attackHit = function (u, t) { const r = _attackHitPP.apply(this, arguments);
  if (u && u.ppKind === 'pp_shield' && t && t.alive && !t.boss) { const K = PPK.pp_shield; if ((u.ppHits = (u.ppHits || 0) + 1) % K.bashN === 0) { stun(t, K.bashT); fxBurst(t.x, 1.2, t.z, 0xcfe0ff, 8, 5, 0.25, 0.4); } }
  return r; };

// 魔偶之書的圖示：五本共用已經畫好的魔偶之書圖（道具 pbook.png、技能 pp_book.png），新的四本在右下角疊一個小標記（長槍、盾、法師、補師）
(function () {
  const st = document.createElement('style');
  st.textContent = 'g-i.gi.ppb{position:relative}g-i.gi.ppb::after{content:attr(data-b);position:absolute;right:-6%;bottom:-6%;font-size:.55em;line-height:1;filter:drop-shadow(0 0 1px #000) drop-shadow(0 0 2px #000)}';
  document.head.appendChild(st);
  const img = (path, e, b) => `<g-i class="gi${b ? ' ppb' : ''}" style="background-image:url(assets/icons/${path}.png)" data-e="${e}"${b ? ` data-b="${b}"` : ''}></g-i>`;
  const load = (path, fn) => { const im = new Image(); im.onload = fn; im.src = 'assets/icons/' + path + '.png'; };
  // 原本那本（pbook／pp_book）由 fix1023.js 換圖，這裡只處理新的四本（兩邊同時換會把圖包兩層）
  const NEW = Object.keys(PPK).filter(k => k !== 'pp_book'), emo = kind => PPK[kind].icon;
  load('items/pbook', () => { for (const kind of NEW) { const it = ITEMS[PPK[kind].item]; if (it) it.icon = img('items/pbook', emo(kind), emo(kind)); } });
  load('skills/pp_book', () => { for (const kind of NEW) if (SK[kind]) SK[kind].icon = img('skills/pp_book', emo(kind), emo(kind)); });
})();

// 學了冥淵之書或魔偶之書之後，一般技能書也不能買（買了會把那本書換掉）；商店裡也不會列出來
const _buyItemPPB = buyItem;
buyItem = function (h, id) { const it = ITEMS[id];
  if (it && it.book && SK[it.book] && !SK[it.book].abyss && h && SK[h.book] && SK[h.book].abyss) return TR`這一局已經學會${SK[h.book].name}，不能再換別本`;
  return _buyItemPPB.apply(this, arguments); };
