'use strict';
const DIFF = {
  normal: { name: TR('普通'), hp: 1, dmg: 1, gold: 1 },
  hard: { name: TR('困難'), hp: 1.45, dmg: 1.25, gold: 0.92, extra: 1, ai: 1.15 },   // extra：多幾位遊走隊友；ai：電腦隊友的金幣與經驗倍率
  hell: { name: TR('地獄'), hp: 2.1, dmg: 1.6, gold: 0.85, extra: 2, ai: 1.3 },
  abyss: { name: TR('冥潭淵鏡'), hp: 2.5, dmg: 1.9, gold: 0.85, extra: 2, ai: 1.3, mirror: true, need: 'hell' },   // mirror：首領換成英雄的倒影（js/mirror.js）；need：要先通關哪個難度才開放
  drama: { name: TR('人生如戲'), hp: 3.0, dmg: 2.2, gold: 0.85, extra: 2, ai: 1.35, drama: true, need: 'abyss' },   // drama：第五模式（js/drama.js）：劇本卡、意外、戲班首領
};

// ================= 英雄 =================
const HEROES = {
  knight: { name: TR('烈盾騎士·艾德溫'), short: TR('艾'), realm: TR('艾爾蘭'), role: TR('坦克・近戰'), color: '#c0392b',
    desc: TR('西方聖城艾爾蘭的烈盾騎士團長。以盾為牆、以焰為劍，是戰線上最堅固的屏障。'),
    base: { hp: 780, mp: 240, dmg: 30, armor: 4, atkInt: 1.45, range: 1.8, speed: 5.0, hpReg: 2.2, mpReg: 0.9 },
    grow: { hp: 90, mp: 18, dmg: 3.1, armor: 0.55 },
    skills: ['k_charge', 'k_flame', 'k_iron', 'k_judge'], build: ['boots', 'gem', 'shield', 'bulwark', 'ring', 'heart', 'axe', 'flameblade', 'book_thunder'] },
  sword: { name: TR('風語劍仙·凌雲'), short: TR('凌'), realm: TR('蒼玄'), role: TR('刺客・近戰'), color: '#2e86c1',
    desc: TR('蒼玄仙門最年輕的劍仙。御風而行、身法如電，擅長在敵陣中穿梭收割。'),
    base: { hp: 600, mp: 280, dmg: 36, armor: 2, atkInt: 1.15, range: 1.8, speed: 5.6, hpReg: 1.6, mpReg: 1.0 },
    grow: { hp: 64, mp: 22, dmg: 4.2, armor: 0.4 },
    skills: ['s_wave', 's_blink', 's_orbit', 's_ult'], build: ['blade', 'gloves', 'boots', 'stormblades', 'axe', 'flameblade', 'godslayer', 'gem', 'bulwark', 'book_drain'] },
  mage: { name: TR('星紋術士·希芙拉'), short: TR('希'), realm: TR('艾爾蘭'), role: TR('法師・遠程'), color: '#8e44ad',
    desc: TR('艾爾蘭星象塔的首席術士。能牽引星辰之力，一口氣抹去成群的敵人。'),
    base: { hp: 500, mp: 420, dmg: 26, armor: 1, atkInt: 1.5, range: 11, speed: 5.0, hpReg: 1.4, mpReg: 1.6 },
    grow: { hp: 54, mp: 40, dmg: 2.6, armor: 0.3 }, proj: 0xb388ff,
    skills: ['m_star', 'm_grav', 'm_shield', 'm_meteor'], build: ['orb', 'ring', 'cdstone', 'sagetome', 'boots', 'starcrown', 'gem', 'bulwark', 'book_blink'] },
  fox: { name: TR('靈狐巫女·白綾'), short: TR('綾'), realm: TR('蒼玄'), role: TR('輔助・召喚'), color: '#e67e22',
    desc: TR('蒼玄靈山的九尾狐族巫女。以符咒治癒同伴、召喚式神助戰。'),
    base: { hp: 540, mp: 380, dmg: 25, armor: 1.5, atkInt: 1.4, range: 10, speed: 5.2, hpReg: 1.6, mpReg: 1.4 },
    grow: { hp: 60, mp: 34, dmg: 2.4, armor: 0.35 }, proj: 0xff9f43,
    skills: ['f_fire', 'f_heal', 'f_summon', 'f_ult'], build: ['ring', 'boots', 'orb', 'sagetome', 'gem', 'bulwark', 'starcrown', 'book_thunder'] },
};
const HERO_KEYS = Object.keys(HEROES);

// ================= 技能 =================
// target: none | point；clamp: 超出距離時自動截到最大距離；ai: 電腦使用時機
const lvOf = (v, L) => Array.isArray(v) ? v[Math.max(0, Math.min(v.length, L) - 1)] : v;
const SK = {
  // ---------- 烈盾騎士 ----------
  k_charge: { name: TR('盾擊衝鋒'), icon: '🛡️', max: 4, mana: [70, 75, 80, 85], cd: [10, 9, 8, 7], target: 'point', range: 13, clamp: true, aoe: 2.2, ai: 'line', opener: true,
    desc: L => TR`舉盾向前衝鋒最多 13 距離，撞擊路徑上的敵人造成 ${80 + 60 * L}＋60% 攻擊力的傷害並暈眩 ${(0.8 + 0.2 * L).toFixed(1)} 秒。`,
    cast(h, L, x, z) {
      const a = dirTo(h, x, z, 13), hit = new Set(), sx = h.x, sz = h.z, dur = a.d / 30 + 0.05; let t = 0; h.face = h.faceT = a.ang;
      h.action = { update(dt) { t += dt; const k = Math.min(1, t / dur); h.x = sx + a.nx * a.d * k; h.z = sz + a.nz * a.d * k; h.moving = true;
        for (const e of enemiesInRadius(h.x, h.z, 2.2)) if (!hit.has(e)) { hit.add(e); damage(h, e, 80 + 60 * L + getDmg(h) * 0.6, true); stun(e, 0.8 + 0.2 * L); fxBurst(e.x, 1, e.z, 0xffd27a, 6, 5); }
        fxRing(h.x, h.z, 1.4, 0xffc864, 0.3); return k >= 1; } };
      sfx('dash');
    } },
  k_flame: { name: TR('烈焰光環'), icon: '🔥', max: 4, mana: [80, 85, 90, 95], cd: 16, target: 'none', aoe: 4.5, ai: 'self',
    desc: L => TR`點燃周身烈焰 6 秒，每秒對 4.5 範圍內的敵人造成 ${40 + 30 * L}＋40% 攻擊力的傷害。`,
    cast(h, L) {
      const ring = auraMesh(0xff6a1a, 0.85); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.2; ring.scale.setScalar(4.5); let acc = 0;
      addBuff(h, { id: 'flame', dur: 6, mesh: ring, tick(u, dt) { acc += dt;
        if (Math.random() < dt * 14) { const a = rand(0, 6.28), r = rand(1, 4.3); fxBurst(u.x + Math.cos(a) * r, 0.3, u.z + Math.sin(a) * r, 0xff7a20, 2, 2.5, 0.28, 0.5); }
        if (acc >= 0.5) { acc -= 0.5; for (const e of enemiesInRadius(u.x, u.z, 4.5)) damage(h, e, (40 + 30 * L + getDmg(h) * 0.4) * 0.5, true); } } });
      sfx('fire');
    } },
  k_iron: { name: TR('鋼鐵意志'), icon: '⚜️', max: 4, mana: 90, cd: [22, 20, 18, 16], target: 'none', aoe: 7, ai: 'buff',
    desc: L => TR`5 秒內護甲 +${6 + 4 * L}，並嘲諷 7 範圍內的敵人，強制牠們攻擊自己 ${(1.5 + 0.5 * L).toFixed(1)} 秒。`,
    cast(h, L) {
      const sh = shieldMesh(0xffd54a); sh.scale.setScalar(1.8); sh.position.y = 1.2;
      addBuff(h, { id: 'iron', dur: 5, armor: 6 + 4 * L, mesh: sh });
      for (const e of enemiesInRadius(h.x, h.z, 7)) { e.tauntBy = h; e.tauntT = 1.5 + 0.5 * L; e.target = h; }
      fxRing(h.x, h.z, 7, 0xffd54a, 0.6); sfx('buff');
    } },
  k_judge: { name: TR('審判隕擊'), icon: '☄️', max: 3, ult: true, mana: [180, 220, 260], cd: [70, 60, 50], target: 'point', range: 18, clamp: true, aoe: 6, ai: 'aoe', opener: true,
    desc: L => TR`高高躍起、飛越最遠 18 距離重擊目標區域，對 6 範圍內的敵人造成 ${200 + 200 * L}＋150% 攻擊力的傷害並暈眩 1.5 秒。`,
    cast(h, L, x, z) {
      const a = dirTo(h, x, z, 18), sx = h.x, sz = h.z, tx = sx + a.nx * a.d, tz = sz + a.nz * a.d, dur = 0.55 + a.d * 0.03, top = 4 + a.d * 0.4; let t = 0; h.untarget = true; h.face = h.faceT = a.ang; h.reqAnim = 'Jump_Full_Short'; h.reqSpeed = 0.9 / dur;
      h.action = { update(dt) { t += dt; const k = Math.min(1, t / dur); h.x = sx + (tx - sx) * k; h.z = sz + (tz - sz) * k; h.mesh.position.y = Math.sin(k * Math.PI) * top; h.moving = false;
        if (k < 1) return false;
        h.mesh.position.y = 0; h.untarget = false;
        for (const e of enemiesInRadius(tx, tz, 6)) { damage(h, e, 200 + 200 * L + getDmg(h) * 1.5, true); stun(e, 1.5); }
        fxRing(tx, tz, 6, 0xffb030, 0.7); fxRing(tx, tz, 4, 0xffffff, 0.4); fxPillar(tx, tz, 0xffa020, 3, 9, 0.5); fxBurst(tx, 0.5, tz, 0xff8a20, 24, 10, 0.3, 0.9);
        G.shake = 0.8; sfx('boom'); return true; },
        cancel() { h.mesh.position.y = 0; h.untarget = false; } };
      sfx('dash');
    } },

  // ---------- 風語劍仙 ----------
  s_wave: { name: TR('流雲劍氣'), icon: '🌊', max: 4, mana: [60, 65, 70, 75], cd: [8, 7, 6, 5], target: 'point', range: 14, clamp: true, aoe: 2.5, ai: 'line',
    desc: L => TR`揮出一道飛行 14 距離的劍氣，貫穿路徑上所有敵人，造成 ${70 + 50 * L}＋60% 攻擊力的傷害。`,
    cast(h, L, x, z) { const a = dirTo(h, x, z, 14, true); h.face = h.faceT = a.ang;
      lineWave(h, a, 14, 2.5, 32, 0x7fdcff, e => { damage(h, e, 70 + 50 * L + getDmg(h) * 0.6, true); fxBurst(e.x, 1, e.z, 0x7fd7ff, 5, 4); }); sfx('slash'); } },
  s_blink: { name: TR('瞬影步'), icon: '💨', max: 4, mana: 60, cd: [12, 10, 8, 6], target: 'point', range: 12, clamp: true, aoe: 3, ai: 'blink', opener: true,
    desc: L => TR`瞬間移動到最遠 12 距離外的目標位置，對落點 3 範圍內的敵人造成 ${50 + 40 * L}＋50% 攻擊力的傷害；下一次普攻造成 ${(1.5 + 0.25 * L).toFixed(2)} 倍暴擊。`,
    cast(h, L, x, z) { const a = dirTo(h, x, z, 12); fxBurst(h.x, 1, h.z, 0x9fe8ff, 12, 5);
      h.x += a.nx * a.d; h.z += a.nz * a.d; fxRing(h.x, h.z, 3, 0x9fe8ff, 0.4);
      for (const e of enemiesInRadius(h.x, h.z, 3)) damage(h, e, 50 + 40 * L + getDmg(h) * 0.5, true);
      h.critNext = 1.5 + 0.25 * L; sfx('blink'); } },
  s_orbit: { name: TR('御劍護體'), icon: '🗡️', max: 4, mana: 80, cd: 18, target: 'none', aoe: 3.5, ai: 'self',
    desc: L => TR`召喚三把飛劍環繞自身 8 秒，每秒對 3.5 範圍內的敵人造成 ${40 + 28 * L}＋20% 攻擊力的傷害，並使攻擊速度 +${20 + 5 * L}%。`,
    cast(h, L) {
      const g = new THREE.Group();
      for (let i = 0; i < 3; i++) { const a = i * 2.094, s = energySword(0x7fdcff, 1.5); s.position.set(Math.cos(a) * 2.7, 1.3, Math.sin(a) * 2.7); s.rotation.y = Math.PI - a; g.add(s); }
      let acc = 0;
      addBuff(h, { id: 'orbit', dur: 8, ias: 0.2 + 0.05 * L, mesh: g, spin: 7, tick(u, dt) { acc += dt;
        if (acc >= 0.5) { acc -= 0.5; for (const e of enemiesInRadius(u.x, u.z, 3.5)) { damage(h, e, (40 + 28 * L + getDmg(h) * 0.2) * 0.5, true); fxBurst(e.x, 1, e.z, 0x9fe8ff, 2, 3); } } } });
      sfx('buff');
    } },
  s_ult: { name: TR('萬劍歸宗'), icon: '⚔️', max: 3, ult: true, mana: [200, 250, 300], cd: [80, 70, 60], target: 'none', aoe: 12, ai: 'self', needEnemy: true,
    desc: L => TR`化為劍光，無敵地連續斬擊 12 範圍內的敵人共 ${6 + 3 * L} 次，每次造成 ${120 + 100 * L}＋40% 攻擊力的傷害。`,
    cast(h, L) {
      const ox = h.x, oz = h.z; let n = 6 + 3 * L, t = 0; h.untarget = true; h.invuln = true;
      const done = () => { h.x = ox; h.z = oz; h.untarget = false; h.invuln = false; fxBurst(ox, 1, oz, 0x9fe8ff, 14, 6); };
      h.action = { update(dt) { t -= dt; if (t > 0) return false; t = 0.15;
        const list = enemiesInRadius(ox, oz, 12); if (!n || !list.length) { done(); return true; }
        n--; const e = list[(Math.random() * list.length) | 0], px = h.x, pz = h.z;
        h.x = e.x + rand(-1, 1); h.z = e.z + rand(-1, 1); h.face = h.faceT = Math.atan2(e.x - h.x, e.z - h.z);
        fxBeam(V3(px, 1.2, pz), V3(h.x, 1.2, h.z), 0xbff0ff, 0.25, 0.12); fxSlash(e.x, e.z, rand(0, 6.28), 0xdff8ff, 2);
        damage(h, e, 120 + 100 * L + getDmg(h) * 0.4, true); sfx('slash'); return false; },
        cancel: done };
    } },

  // ---------- 星紋術士 ----------
  m_star: { name: TR('星隕彈'), icon: '🌟', max: 4, mana: [70, 80, 90, 100], cd: 5, target: 'point', range: 14, aoe: 3.5, ai: 'aoe',
    desc: L => TR`向目標地點射出星辰光彈，爆炸對 3.5 範圍內的敵人造成 ${90 + 55 * L} 傷害。`,
    cast(h, L, x, z) { shootPoint(h, x, z, 24, 0xc9a0ff, 0.5, () => {
      for (const e of enemiesInRadius(x, z, 3.5)) damage(h, e, 90 + 55 * L, true);
      fxRing(x, z, 3.5, 0xc9a0ff, 0.5); fxBurst(x, 0.8, z, 0xe0c0ff, 14, 7); sfx('boom2'); }); sfx('shoot'); } },
  m_grav: { name: TR('重力井'), icon: '🌀', max: 4, mana: 100, cd: [18, 16, 14, 12], target: 'point', range: 12, aoe: 5, ai: 'aoe',
    desc: L => TR`在目標地點製造重力井 4 秒，把 5 範圍內的敵人拉向中心並緩速 50%，每秒造成 ${12 + 10 * L} 傷害。`,
    cast(h, L, x, z) {
      const disk = new THREE.Mesh(DISC_GEO, fxMat(0x7a3cff, 0.5, SWIRL_TEX)); disk.rotation.x = -Math.PI / 2; disk.position.set(x, 0.18, z); disk.scale.setScalar(5); let acc = 0;
      addFx(disk, 4, (f, k, dt) => { disk.rotation.z += dt * 4; acc += dt;
        const list = enemiesInRadius(x, z, 5);
        for (const e of list) { if (!e.boss) { const dx = x - e.x, dz = z - e.z, d = Math.hypot(dx, dz); if (d > 0.6) { e.x += dx / d * 3 * dt; e.z += dz / d * 3 * dt; } } addBuff(e, { id: 'slow', dur: 0.3, ms: -0.5 }); }
        if (acc >= 0.5) { acc -= 0.5; for (const e of list) damage(h, e, (12 + 10 * L) * 0.5, true); } });
      fxRing(x, z, 5, 0x9a5cff, 0.6, 0.2, 1); sfx('buff');
    } },
  m_shield: { name: TR('奧術屏障'), icon: '🔷', max: 4, mana: 90, cd: 18, target: 'none', ai: 'shield',
    desc: L => TR`展開奧術屏障 8 秒，可吸收 ${150 + 110 * L} 點傷害。`,
    cast(h, L) { h.shield = SV(h, 150 + 110 * L);
      const b = shieldMesh(0x66ccff); b.scale.setScalar(1.8); b.position.y = 1.2;
      addBuff(h, { id: 'mshield', dur: 8, mesh: b, tick(u, dt, bf) { if (u.shield <= 0) bf.t = bf.dur; }, end(u) { u.shield = 0; } }); sfx('buff'); } },
  m_meteor: { name: TR('流星雨'), icon: '🌠', max: 3, ult: true, mana: [250, 300, 350], cd: [75, 65, 55], target: 'point', range: 16, aoe: 8, ai: 'aoe',
    desc: L => TR`在 3 秒內朝 8 範圍的區域降下 ${10 + 3 * L} 顆流星，每顆對 3 範圍造成 ${90 + 55 * L} 傷害。`,
    cast(h, L, x, z) { let n = 0; const total = 10 + 3 * L + (h.flags.meteor || 0);
      addFx(new THREE.Group(), 3, (f, k) => { while (n < total * k) { n++; const a = rand(0, 6.28), r = Math.sqrt(Math.random()) * 6.5; meteor(h, x + Math.cos(a) * r, z + Math.sin(a) * r, 90 + 55 * L); } });
      fxRing(x, z, 8, 0xff6030, 1.5, 0.2, 1); } },

  // ---------- 靈狐巫女 ----------
  f_fire: { name: TR('狐火'), icon: '🦊', max: 4, mana: [70, 75, 80, 85], cd: 6, target: 'none', aoe: 13, ai: 'self1', needEnemy: true,
    desc: L => TR`放出 ${L >= 3 ? 4 : 3} 團狐火，自動追蹤 13 範圍內最近的敵人，每團造成 ${70 + 45 * L}＋30% 攻擊力的傷害。`,
    cast(h, L) { const foes = enemiesInRadius(h.x, h.z, 13).sort((a, b) => dist(h, a) - dist(h, b)), n = L >= 3 ? 4 : 3;
      for (let i = 0; i < n; i++) { const t = foes[i % foes.length];
        spawnProj({ src: h, target: t, speed: 16, shape: 'flame', color: 0xff8a3d, size: 0.38, delay: i * 0.12, arc: true, onHit: e => { damage(h, e, 70 + 45 * L + getDmg(h) * 0.3, true); fxBurst(e.x, 1, e.z, 0xffa05a, 6, 4); } }); }
      sfx('fire'); } },
  f_heal: { name: TR('靈符癒陣'), icon: '💚', max: 4, mana: [110, 120, 130, 140], cd: 14, target: 'point', range: 12, aoe: 5, ai: 'heal',
    desc: L => TR`在目標地點展開癒陣，立即為 5 範圍內的友方恢復 ${100 + 70 * L} 生命，之後 4 秒內再恢復 ${60 + 40 * L}。`,
    cast(h, L, x, z) { fxDisc(x, z, 5, 0x5dff8a, 1, 0.5); fxRing(x, z, 5, 0x9dffb0, 0.8, 0.2, 1); fxPillar(x, z, 0x7dff9a, 1.5, 8, 0.7);
      for (const a of alliesInRadius(x, z, 5)) { healUnit(a, SV(h, 100 + 70 * L)); let acc = 0;
        addBuff(a, { id: 'hot', dur: 4, tick(u, dt) { acc += dt; if (acc >= 0.5) { acc -= 0.5; healUnit(u, SV(h, (60 + 40 * L) / 8), true); } } }); }
      sfx('heal'); } },
  f_summon: { name: TR('式神召喚'), icon: '🐺', max: 4, mana: 120, cd: 30, target: 'none', ai: 'summon',
    desc: L => TR`召喚 ${L >= 4 ? 3 : 2} 隻靈狐式神協助作戰 30 秒（生命 ${300 + 180 * L}、攻擊 ${20 + 14 * L}）。`,
    cast(h, L) { const n = (L >= 4 ? 3 : 2) + (h.flags.fox || 0); for (let i = 0; i < n; i++) makeSummon(h, L, i); sfx('buff'); } },
  f_ult: { name: TR('九尾天狐'), icon: '🌸', max: 3, ult: true, mana: [220, 270, 320], cd: [90, 80, 70], target: 'none', aoe: 10, ai: 'self',
    desc: L => TR`現出九尾真身 12 秒：10 範圍內的敵人每秒受到 ${60 + 45 * L}＋20% 攻擊力的傷害並緩速 40%；友方攻擊速度 +30%、每秒恢復 2% 生命。`,
    cast(h, L) {
      const fx = kyubiAura(10 / 1.3); let acc = 0, pet = 0;
      addBuff(h, { id: 'kyubi', dur: 12, mesh: fx, spin: 1.3, dmg: 10 + 10 * L,
        start(u) { u.mesh.scale.setScalar(1.3); if (!u.parts.tails9) { u.parts.tails9 = kyubiTails(); u.parts.bones.hips.add(u.parts.tails9); } u.parts.tails9.visible = true; u.parts.tails9.userData.grow = 0; },
        end(u) { u.mesh.scale.setScalar(1.12); if (u.parts.tails9) u.parts.tails9.visible = false; if (u.alive) fxPetals(u.x, u.z, 3, 16); },
        tick(u, dt) { u.parts.tails9.userData.update(G.t, dt); fx.userData.update(G.t);
          pet += dt; if (pet > 0.12) { pet = 0; fxPetals(u.x, u.z, 9, 1); }
          acc += dt; if (acc < 0.5) return; acc -= 0.5;
          for (const e of enemiesInRadius(u.x, u.z, 10)) { damage(h, e, (60 + 45 * L + getDmg(h) * 0.2) * 0.5, true); addBuff(e, { id: 'slow', dur: 0.7, ms: -0.4 }); fxBurst(e.x, 1, e.z, 0xff8ad8, 3, 3, 0.16, 0.4); }
          for (const a of alliesInRadius(u.x, u.z, 10)) { addBuff(a, { id: 'kyubiAlly', dur: 0.7, ias: 0.3 }); healUnit(a, a.maxHp * 0.01, true); } } });
      fxPillar(h.x, h.z, 0xffb0f0, 2.2, 10, 0.8); fxPetals(h.x, h.z, 4, 26); fxRing(h.x, h.z, 10, 0xff9ff3, 0.9, 0.25, 0.1); sfx('boom2');
    } },

  // ---------- 技能書 ----------
  b_blink: { name: TR('閃現術'), icon: '✨', max: 4, mana: 50, cd: 12, target: 'point', range: 11, clamp: true, ai: 'none',
    desc: L => TR`瞬間移動到最多 11 距離外的目標位置。`,
    cast(h, L, x, z) { const a = dirTo(h, x, z, 11); fxBurst(h.x, 1, h.z, 0xfff0a0, 12, 5); h.x += a.nx * a.d; h.z += a.nz * a.d; fxPillar(h.x, h.z, 0xfff0a0, 1.2, 6, 0.4); sfx('blink'); } },
  b_thunder: { name: TR('雷霆震擊'), icon: '⚡', max: 4, mana: 90, cd: 14, target: 'none', aoe: 5, ai: 'self',
    desc: L => TR`猛擊地面，對 5 範圍內的敵人造成 ${100 + 60 * L} 傷害並暈眩 1.2 秒。（隨英雄等級成長）`,
    cast(h, L) { for (const e of enemiesInRadius(h.x, h.z, 5)) { damage(h, e, 100 + 60 * L, true); stun(e, 1.2); fxBeam(V3(e.x, 12, e.z), V3(e.x, 0.5, e.z), 0xfff27a, 0.3, 0.12); }
      fxRing(h.x, h.z, 5, 0xfff27a, 0.5); G.shake = Math.max(G.shake, 0.4); sfx('zap'); sfx('boom2'); } },
  b_drain: { name: TR('生命汲取'), icon: '🩸', max: 4, mana: 80, cd: 16, target: 'none', aoe: 6, ai: 'drain', needEnemy: true,
    desc: L => TR`汲取 6 範圍內所有敵人的生命，各造成 ${50 + 35 * L} 傷害，並把造成的傷害全數轉為自身生命。（隨英雄等級成長）`,
    cast(h, L) { let tot = 0; for (const e of enemiesInRadius(h.x, h.z, 6)) { tot += damage(h, e, 50 + 35 * L, true); fxBeam(V3(e.x, 1, e.z), V3(h.x, 1.4, h.z), 0xff4060, 0.5, 0.13); fxBurst(e.x, 1.2, e.z, 0xff4060, 8, 4, 0.2, 0.4); }
      fxRing(h.x, h.z, 6, 0xff4060, 0.6); fxPillar(h.x, h.z, 0xff6080, 1.3, 6, 0.5); healUnit(h, tot); sfx('heal'); } },
};

// ================= 物品 =================
// cat: weapon 武器 | armor 防具 | acc 飾品 | use 消耗品 | book 技能書 | craft 合成
const ITEMS = {
  blade: { name: TR('鋒利短刃'), icon: '🗡️', cat: 'weapon', cost: 220, stats: { dmg: 10 } },
  axe: { name: TR('戰斧'), icon: '🪓', cat: 'weapon', cost: 480, stats: { dmg: 22 } },
  gloves: { name: TR('迅捷手套'), icon: '🧤', cat: 'weapon', cost: 320, stats: { ias: 0.2 } },
  leather: { name: TR('皮甲'), icon: '🦺', cat: 'armor', cost: 200, stats: { armor: 3 } },
  shield: { name: TR('鐵盾'), icon: '🛡️', cat: 'armor', cost: 450, stats: { armor: 6 } },
  gem: { name: TR('生命寶石'), icon: '💎', cat: 'armor', cost: 350, stats: { hp: 220 } },
  boots: { name: TR('疾風之靴'), icon: '👢', cat: 'armor', cost: 320, stats: { ms: 0.2 } },
  ring: { name: TR('回復指環'), icon: '💍', cat: 'acc', cost: 260, stats: { hpReg: 4 } },
  orb: { name: TR('法師寶珠'), icon: '🔮', cat: 'acc', cost: 300, stats: { mp: 150, mpReg: 1 } },
  cdstone: { name: TR('時之沙漏'), icon: '⏳', cat: 'acc', cost: 450, stats: { cdr: 0.1 } },
  potion: { name: TR('治療藥水'), icon: '🧪', cat: 'use', cost: 70, stack: true, use: 'potion', note: TR('使用：立即恢復 450 生命。') },
  mpotion: { name: TR('魔力藥水'), icon: '🫧', cat: 'use', cost: 60, stack: true, use: 'mpotion', note: TR('使用：立即恢復 250 魔力。') },
  tp: { name: TR('回城卷軸'), icon: '📜', cat: 'use', cost: 90, stack: true, use: 'tp', note: TR('使用：引導 2 秒後傳送回萬界之心。') },
  tome_str: { name: TR('力量之書'), icon: '📕', cat: 'book', cost: 500, tome: { hp: 70, dmg: 4 }, note: TR('購買後立即永久獲得：+70 生命、+4 攻擊力。不佔物品欄。') },
  tome_int: { name: TR('智慧之書'), icon: '📘', cat: 'book', cost: 500, tome: { mp: 70, mpReg: 0.4, amp: 0.02 }, note: TR('購買後立即永久獲得：+70 魔力、+0.4 魔力回復、+2% 技能傷害。不佔物品欄。') },
  book_blink: { name: TR('技能書：閃現術'), icon: '📗', cat: 'book', cost: 600, book: 'b_blink' },
  book_thunder: { name: TR('技能書：雷霆震擊'), icon: '📙', cat: 'book', cost: 900, book: 'b_thunder' },
  book_drain: { name: TR('技能書：生命汲取'), icon: '📓', cat: 'book', cost: 800, book: 'b_drain' },
  // --- 二階合成 ---
  flameblade: { name: TR('烈焰之刃'), icon: '🔥', cat: 'craft', tier: 2, comps: ['axe', 'blade'], recipe: 350, stats: { dmg: 45 }, flags: { proc: 80 }, note: TR('普攻有 25% 機率引爆烈焰，對 2.5 範圍造成 80 傷害。') },
  bulwark: { name: TR('聖騎士壁壘'), icon: '🏰', cat: 'craft', tier: 2, comps: ['shield', 'gem'], recipe: 300, stats: { armor: 10, hp: 450 }, flags: { reflect: 0.2 }, note: TR('受到近戰攻擊時反彈 20% 傷害。') },
  stormblades: { name: TR('暴風雙刃'), icon: '🌪️', cat: 'craft', tier: 2, comps: ['gloves', 'blade', 'boots'], recipe: 200, stats: { dmg: 18, ias: 0.45, ms: 0.25 } },
  sagetome: { name: TR('賢者法典'), icon: '📖', cat: 'craft', tier: 2, comps: ['orb', 'cdstone', 'ring'], recipe: 300, stats: { mp: 300, mpReg: 3, hpReg: 4, cdr: 0.2 } },
  // --- 三階神器 ---
  godslayer: { name: TR('弒神者'), icon: '⚔️', cat: 'craft', tier: 3, comps: ['flameblade', 'stormblades'], recipe: 1200, stats: { dmg: 95, ias: 0.6, ms: 0.25 }, flags: { proc: 200, cleave: 0.4 }, note: TR('普攻濺射 40% 傷害給 3 範圍內的敵人；25% 機率引爆烈焰造成 200 傷害。') },
  heart: { name: TR('永恆之心'), icon: '❤️', cat: 'craft', tier: 3, comps: ['bulwark', 'ring', 'gem'], recipe: 900, stats: { armor: 14, hp: 1400, hpReg: 14 }, flags: { reflect: 0.3 }, note: TR('受到近戰攻擊時反彈 30% 傷害。') },
  starcrown: { name: TR('星界之冠'), icon: '👑', cat: 'craft', tier: 3, comps: ['sagetome', 'orb'], recipe: 1100, stats: { mp: 600, mpReg: 6, hpReg: 4, cdr: 0.3, amp: 0.3 } },
};
const STAT_TXT = { dmg: v => TR`+${v} 攻擊力`, armor: v => TR`+${v} 護甲`, hp: v => TR`+${v} 生命`, mp: v => TR`+${v} 魔力`, hpReg: v => TR`+${v} 生命回復/秒`, mpReg: v => TR`+${v} 魔力回復/秒`,
  ias: v => TR`+${Math.round(v * 100)}% 攻擊速度`, ms: v => TR`+${Math.round(v * 100)}% 移動速度`, cdr: v => TR`-${Math.round(v * 100)}% 技能冷卻`, amp: v => TR`+${Math.round(v * 100)}% 技能傷害` };
function itemDesc(it) {
  let s = it.stats ? Object.keys(it.stats).map(k => STAT_TXT[k](it.stats[k])).join('、') : '';
  if (it.book) s = TR`學會技能【${SK[it.book].name}】(D 鍵)：` + SK[it.book].desc(1) + TR(' 同時只能擁有一個技能書技能。');
  if (it.note) s += (s ? '<br>' : '') + it.note;
  return s;
}

// ================= 防禦塔 =================
const TOWERS = {
  arrow: { name: TR('箭塔'), icon: '🏹', key: 'Q', cost: 100, dmg: 20, int: 0.8, range: 15, note: TR('射速快的單體物理攻擊。') },
  arcane: { name: TR('奧術塔'), icon: '🔮', key: 'W', cost: 160, dmg: 36, int: 1.7, range: 13, splash: 3, magic: true, note: TR('魔法光球，對 3 範圍造成濺射傷害。') },
  frost: { name: TR('霜晶塔'), icon: '❄️', key: 'E', cost: 130, dmg: 12, int: 1.0, range: 13, slow: 0.45, note: TR('命中的敵人緩速 45%，持續 2 秒。') },
  thunder: { name: TR('雷鳴塔'), icon: '⚡', key: 'R', cost: 220, dmg: 38, int: 1.5, range: 12, chain: 3, magic: true, note: TR('連鎖閃電，可在多個敵人之間彈跳。') },
};
const TOWER_MULT = [1, 2.2, 4.6, 9.5], TOWER_UP = [0.9, 1.8, 3.4];

// ================= 敵人 =================
const ENEMIES = {
  crawler: { name: TR('虛蝕爬行者'), hp: 130, dmg: 11, armor: 0, speed: 3.4, atkInt: 1.2, range: 1.0, radius: 0.7, bounty: 5, xp: 22, scale: 0.85, height: 2.2 },
  brute: { name: TR('甲殼魔'), hp: 300, dmg: 22, armor: 4, speed: 2.5, atkInt: 1.6, range: 1.3, radius: 1.15, bounty: 9, xp: 36, scale: 1.3, height: 3.3 },
  runner: { name: TR('疾影獸'), hp: 95, dmg: 9, armor: 1, speed: 5.6, atkInt: 0.9, range: 1.0, radius: 0.65, bounty: 6, xp: 20, scale: 0.9, height: 2.3 },
  caster: { siege: true, name: TR('虛空術士'), hp: 150, dmg: 18, armor: 0, speed: 3.0, atkInt: 1.8, range: 8, radius: 0.7, bounty: 9, xp: 32, scale: 1, height: 2.6, proj: 0xd060ff, magicRes: 0.25 },
  elite: { name: TR('虛蝕菁英'), hp: 620, dmg: 28, armor: 4, speed: 2.6, atkInt: 1.5, range: 1.8, radius: 1.5, bounty: 90, xp: 260, scale: 1.75, height: 4.4, magicRes: 0.15 },
  boss: { name: TR('首領'), hp: 3200, dmg: 80, armor: 7, speed: 2.5, atkInt: 1.6, range: 2.2, radius: 2.3, bounty: 260, xp: 700, scale: 2.5, height: 6.6, magicRes: 0.25 },
};
const BOSSES = { 5: { name: TR('腐化巨像'), col: 0x5a4a3a }, 10: { name: TR('虛空織魂者'), col: 0x3a2a6a, summon: true }, 15: { name: TR('深淵獵主'), col: 0x6a2a3a, nova: true, fast: true },
  20: { name: TR('燼滅魔將'), col: 0x7a3a1a, summon: true, nova: true }, 25: { name: TR('碎星巨獸'), col: 0x2a4a6a, summon: true, nova: true }, 30: { name: TR('虛蝕之主·終焉'), col: 0x200a30, summon: true, nova: true, final: true } };
function waveComp(w) {
  const n = Math.round(Math.min(24, 4 + Math.floor(w * 0.55)) * (w % 5 === 0 ? 0.55 : 1)), c = { crawler: n }, th = w % 6;   // 首領波的小怪較少，改由首領與兩側菁英怪主攻
  if (w >= 2 && th === 2) { c.runner = Math.ceil(n * 0.7); c.crawler = n - c.runner; }
  else if (w >= 3 && th === 4) { c.brute = Math.ceil(n * 0.6); c.crawler = n - c.brute; }
  else {
    if (w >= 3) { c.brute = Math.floor(n * 0.25); c.crawler -= c.brute; }
    if (w >= 4) { c.runner = Math.floor(n * 0.2); c.crawler -= c.runner; }
  }
  if (w >= 6) { c.caster = Math.floor(n * 0.2); c.crawler = Math.max(0, c.crawler - c.caster); }
  return { c, boss: w % 5 === 0 ? BOSSES[w] || endlessBoss(w) : null };
}
const xpNeed = l => 150 + 100 * (l - 1);
