'use strict';
// ================= 第二批英雄（8 位）=================
Object.assign(HEROES, {
  berserk: { name: TR('裂地狂戰·布蘭'), short: TR('布'), realm: TR('艾爾蘭'), role: TR('鬥士・近戰'), color: '#a04020',
    desc: TR('北境雪原的熊皮戰士。越是瀕死越是兇猛，一把巨斧能把整群敵人捲進風暴。'),
    base: { hp: 720, mp: 220, dmg: 38, armor: 2.5, atkInt: 1.5, range: 2.0, speed: 5.2, hpReg: 2.0, mpReg: 0.8 }, grow: { hp: 82, mp: 16, dmg: 4.0, armor: 0.4 },
    skills: ['z_spin', 'z_blood', 'z_cry', 'z_rage'], build: ['axe', 'gem', 'boots', 'flameblade', 'bulwark', 'stormblades', 'godslayer', 'heart'] },
  ranger: { name: TR('鷹眼遊俠·薇拉'), short: TR('薇'), realm: TR('艾爾蘭'), role: TR('射手・遠程'), color: '#2e8b57',
    desc: TR('翠林的獨行獵手。射程全隊最遠，擅長佈置陷阱並一箭狙殺首領。'),
    base: { hp: 520, mp: 300, dmg: 34, armor: 1.5, atkInt: 1.05, range: 13, speed: 5.3, hpReg: 1.4, mpReg: 1.0 }, grow: { hp: 56, mp: 24, dmg: 4.0, armor: 0.35 }, proj: 0xffe8a0, arrow: true,
    skills: ['r_multi', 'r_trap', 'r_eye', 'r_snipe'], build: ['blade', 'gloves', 'boots', 'stormblades', 'axe', 'flameblade', 'godslayer', 'gem', 'bulwark'] },
  ninja: { name: TR('影忍·夜鴉'), short: TR('鴉'), realm: TR('蒼玄'), role: TR('刺客・近戰'), color: '#5b3a8a',
    desc: TR('蒼玄暗部的無名忍者。以毒與煙霧削弱敵陣，再對最強的目標一擊致命。'),
    base: { hp: 560, mp: 300, dmg: 34, armor: 2, atkInt: 1.0, range: 1.7, speed: 5.9, hpReg: 1.5, mpReg: 1.0 }, grow: { hp: 60, mp: 22, dmg: 3.8, armor: 0.4 },
    skills: ['n_poison', 'n_smoke', 'n_stab', 'n_mark'], build: ['blade', 'gloves', 'boots', 'stormblades', 'axe', 'flameblade', 'godslayer', 'gem', 'bulwark'] },
  monk: { name: TR('金剛武僧·無塵'), short: TR('塵'), realm: TR('蒼玄'), role: TR('鬥士・近戰'), color: '#d98a1e',
    desc: TR('蒼玄古剎的行腳僧。赤手空拳、出招極快，能把敵人踢回牠們來的地方。'),
    base: { hp: 700, mp: 280, dmg: 32, armor: 3.5, atkInt: 1.05, range: 1.7, speed: 5.6, hpReg: 2.2, mpReg: 1.0 }, grow: { hp: 78, mp: 22, dmg: 3.5, armor: 0.5 },
    skills: ['k_kick', 'k_bell', 'k_breath', 'k_palm'], build: ['gloves', 'gem', 'shield', 'bulwark', 'boots', 'blade', 'stormblades', 'heart'] },
  necro: { name: TR('咒魂師·莫緹絲'), short: TR('莫'), realm: TR('艾爾蘭'), role: TR('召喚・遠程'), color: '#2f7a55',
    desc: TR('被王國放逐的禁術學者。以敵人的屍骸為兵，用詛咒讓敵群彼此拖累。'),
    base: { hp: 480, mp: 440, dmg: 24, armor: 1, atkInt: 1.5, range: 11, speed: 5.0, hpReg: 1.3, mpReg: 1.6 }, grow: { hp: 52, mp: 42, dmg: 2.4, armor: 0.3 }, proj: 0x7dff9a,
    skills: ['c_link', 'c_reap', 'c_curse', 'c_harvest'], build: ['orb', 'ring', 'cdstone', 'sagetome', 'boots', 'starcrown', 'gem', 'bulwark'] },
  paladin: { name: TR('聖光守誓·瑟蓮'), short: TR('瑟'), realm: TR('艾爾蘭'), role: TR('輔助・坦克'), color: '#c9a227',
    desc: TR('艾爾蘭大教堂的誓約騎士。治療、無敵、控場，甚至能把倒下的同伴喚回戰場。'),
    base: { hp: 760, mp: 320, dmg: 30, armor: 4, atkInt: 1.6, range: 2.0, speed: 5.0, hpReg: 2.0, mpReg: 1.3 }, grow: { hp: 86, mp: 28, dmg: 3.0, armor: 0.55 },
    skills: ['p_light', 'p_shield', 'p_hammer', 'p_revive'], build: ['gem', 'shield', 'bulwark', 'orb', 'ring', 'boots', 'heart', 'cdstone', 'sagetome'] },
  engineer: { name: TR('墨門機關師·墨翎'), short: TR('翎'), realm: TR('蒼玄'), role: TR('工匠・遠程'), color: '#b5651d',
    desc: TR('蒼玄墨門的機關術傳人。弩臺、地雷、超載防禦塔——最懂得讓建築替她打仗。'),
    base: { hp: 520, mp: 360, dmg: 28, armor: 1.5, atkInt: 1.3, range: 10, speed: 5.2, hpReg: 1.4, mpReg: 1.4 }, grow: { hp: 56, mp: 34, dmg: 3.0, armor: 0.35 }, proj: 0xffb060, arrow: true,
    skills: ['e_turret', 'e_over', 'e_mine', 'e_mech'], build: ['orb', 'boots', 'cdstone', 'ring', 'sagetome', 'gloves', 'blade', 'stormblades', 'starcrown'] },
  taoist: { name: TR('雷法天師·玄霄'), short: TR('霄'), realm: TR('蒼玄'), role: TR('法師・遠程'), color: '#b8a000',
    desc: TR('蒼玄雷部的持符天師。雷法能在敵群間彈跳，大招更是直接劈遍整個戰場。'),
    base: { hp: 500, mp: 420, dmg: 26, armor: 1, atkInt: 1.45, range: 11, speed: 5.0, hpReg: 1.4, mpReg: 1.6 }, grow: { hp: 54, mp: 40, dmg: 2.6, armor: 0.3 }, proj: 0xfff27a,
    skills: ['t_chain', 't_bind', 't_haste', 't_storm'], build: ['orb', 'ring', 'cdstone', 'sagetome', 'boots', 'starcrown', 'gem', 'bulwark'] },
});
HERO_KEYS.length = 0; HERO_KEYS.push(...Object.keys(HEROES));
const pct = v => Math.round(v * 100);

Object.assign(SK, {
  // ---------- 裂地狂戰 ----------
  z_spin: { name: TR('旋風斬'), icon: '🪓', max: 4, mana: [70, 75, 80, 85], cd: [12, 11, 10, 9], target: 'none', aoe: 3.8, ai: 'self',
    desc: L => TR`掄起巨斧旋轉 3 秒，期間可以移動，每 0.3 秒對 3.8 範圍內的敵人造成 ${20 + 14 * L}＋35% 攻擊力的物理傷害。`,
    cast(h, L) { let acc = 0;
      addBuff(h, { id: 'spin', dur: 3, noAttack: true, ms: 0.15, mesh: spinBlades(0xffd0a0, 3.8), spin: -13.2, start(u) { u.loopAnim = '2H_Melee_Attack_Spinning'; }, end(u) { u.loopAnim = null; },
        tick(u, dt) { acc += dt; if (acc < 0.3) return; acc -= 0.3; for (const e of enemiesInRadius(u.x, u.z, 3.8)) damage(h, e, 20 + 14 * L + getDmg(u) * 0.35, false); sfx('slash'); } });
    } },
  z_blood: { name: TR('嗜血'), icon: '💢', max: 4, mana: 60, cd: 18, target: 'none', ai: 'buff',
    desc: L => TR`陷入嗜血狀態 8 秒：攻擊速度 +${35 + 10 * L}%，普攻吸取造成傷害的 ${15 + 6 * L}% 作為生命。`,
    cast(h, L) { const m = auraMesh(0xff2030, 0.8); m.rotation.x = -Math.PI / 2; m.position.y = 0.15; m.scale.setScalar(1.6);
      addBuff(h, { id: 'blood', dur: 8, ias: 0.35 + 0.1 * L, ls: 0.15 + 0.06 * L, mesh: m }); fxPillar(h.x, h.z, 0xff2030, 1.2, 6, 0.5); sfx('buff'); } },
  z_cry: { name: TR('破甲戰吼'), icon: '📣', max: 4, mana: 80, cd: [20, 19, 18, 17], target: 'none', aoe: 7, ai: 'buff', anim: 'Taunt',
    desc: L => TR`怒吼震懾 7 範圍內的敵人，使其護甲 -${3 + 2 * L}，並讓 9 範圍內的友方攻擊力 +${10 + 8 * L}，持續 6 秒。`,
    cast(h, L) { for (const e of enemiesInRadius(h.x, h.z, 7)) addBuff(e, { id: 'sunder', dur: 6, armor: -(3 + 2 * L) });
      for (const a of alliesInRadius(h.x, h.z, 9)) addBuff(a, { id: 'cry', dur: 6, dmg: 10 + 8 * L });
      fxRing(h.x, h.z, 7, 0xff7030, 0.6); fxRing(h.x, h.z, 9, 0xffd060, 0.8); sfx('boss'); } },
  z_rage: { name: TR('不滅狂怒'), icon: '🔱', max: 3, ult: true, mana: [150, 180, 210], cd: [90, 80, 70], target: 'none', ai: 'lowhp', anim: 'Taunt',
    desc: L => TR`${5 + L} 秒內生命不會低於 1 點、造成的傷害 +40%；狂怒結束時恢復 ${15 + 10 * L}% 最大生命。`,
    cast(h, L) { const m = shieldMesh(0xff3010); m.scale.setScalar(1.9); m.position.y = 1.2;
      addBuff(h, { id: 'rage', dur: 5 + L, undying: true, dmgMul: 1.4, mesh: m, start(u) { u.mesh.scale.setScalar(1.4); }, end(u) { u.mesh.scale.setScalar(1.12); if (u.alive) { healUnit(u, u.maxHp * (0.15 + 0.1 * L)); fxPillar(u.x, u.z, 0x7dff8a, 1.5, 7, 0.6); } } });
      fxPillar(h.x, h.z, 0xff3010, 2, 10, 0.7); sfx('boom2'); } },

  // ---------- 鷹眼遊俠 ----------
  r_multi: { name: TR('散射'), icon: '🏹', max: 4, mana: [60, 65, 70, 75], cd: [7, 6.5, 6, 5.5], target: 'point', range: 14, clamp: true, aoe: 6, ai: 'line',
    desc: L => TR`朝目標方向同時射出最多 ${4 + L} 支箭，各命中一名敵人，造成 ${130 + 20 * L}% 攻擊力＋${25 * L} 的物理傷害。`,
    cast(h, L, x, z) { const a = dirTo(h, x, z, 14); h.face = h.faceT = a.ang;
      const list = coneEnemies(h, a, 15, 0.55).slice(0, 4 + L);
      for (const e of list) spawnProj({ src: h, target: e, speed: 42, arrow: true, color: 0xffe8a0, onHit: t => { damage(h, t, getDmg(h) * (1.3 + 0.2 * L) + 25 * L, false); fxBurst(t.x, 1, t.z, 0xffe8a0, 4, 4); } });
      sfx('shoot'); } },
  r_trap: { name: TR('捕獸夾'), icon: '🪤', max: 4, mana: 70, cd: [14, 13, 12, 11], target: 'point', range: 10, aoe: 3.2, ai: 'aoe',
    desc: L => TR`在目標地點設置陷阱（存在 45 秒）。敵人踩到時，3.2 範圍內的敵人受到 ${80 + 60 * L}＋100% 攻擊力的傷害並被定身 ${(1.5 + 0.5 * L).toFixed(1)} 秒。`,
    cast(h, L, x, z) { const g = new THREE.Group(); const r = mk(GEO.torus, M(0x8a8f98, 0, { metalness: 0.8, roughness: 0.3 }), 0, 0.12, 0, 0.8); r.rotation.x = Math.PI / 2; g.add(r);
      for (let i = 0; i < 8; i++) { const an = i / 8 * 6.28; g.add(mk(GEO.cone6, M(0xc8ccd4), Math.cos(an) * 0.8, 0.3, Math.sin(an) * 0.8, 0.07, 0.35, 0.07)); }
      g.position.set(x, 0, z);
      groundObj(g, 45, () => { if (!enemiesInRadius(x, z, 1.6).length) return false;
        for (const e of enemiesInRadius(x, z, 3.2)) { damage(h, e, 80 + 60 * L + getDmg(h), false); stun(e, 1.5 + 0.5 * L); }
        fxRing(x, z, 3.2, 0xd0d8e0, 0.5); fxBurst(x, 0.5, z, 0xd0d8e0, 10, 6); sfx('hit'); return true; });
      sfx('build'); } },
  r_eye: { name: TR('鷹眼'), icon: '🦅', max: 4, mana: 60, cd: 20, target: 'none', aoe: 16, ai: 'self1',
    desc: L => TR`進入專注狀態 12 秒：射程 +4、普攻有 ${25 + 10 * L}% 機率造成 2 倍暴擊、攻擊速度 +${15 + 10 * L}%。`,
    cast(h, L) { addBuff(h, { id: 'eye', dur: 12, range: 4, crit: 0.25 + 0.1 * L, ias: 0.15 + 0.1 * L }); fxRing(h.x, h.z, 2.5, 0x9dff9a, 0.6); sfx('buff'); } },
  r_snipe: { name: TR('狙殺'), icon: '🎯', max: 3, ult: true, mana: [140, 170, 200], cd: [50, 44, 38], target: 'none', aoe: 24, ai: 'snipe', needEnemy: true, anim: '2H_Ranged_Shoot',
    desc: L => TR`瞄準 1.2 秒後，對 24 範圍內生命最高的敵人射出致命一箭，造成 ${400 + 400 * L}＋300% 攻擊力的物理傷害。若擊殺目標，冷卻時間減半。`,
    cast(h, L) { const t = enemiesInRadius(h.x, h.z, 24).sort((a, b) => b.hp - a.hp)[0]; let k = 1.2; h.face = h.faceT = Math.atan2(t.x - h.x, t.z - h.z);
      const line = () => fxBeam(V3(h.x, 1.4, h.z), V3(t.x, t.height * 0.5, t.z), 0xff3030, 0.1, 0.03);
      h.action = { update(dt) { k -= dt; h.moving = false; if (!t.alive) return true; h.faceT = Math.atan2(t.x - h.x, t.z - h.z); if (Math.random() < 0.4) line(); if (k > 0) return false;
        h.reqAnim = '2H_Ranged_Shoot'; spawnProj({ src: h, target: t, speed: 80, arrow: true, color: 0xff6040, size: 0.3, onHit: e => { damage(h, e, 400 + 400 * L + getDmg(h) * 3.0, false); fxBurst(e.x, 1.2, e.z, 0xff6040, 16, 9, 0.28); fxRing(e.x, e.z, 3, 0xff6040, 0.4); G.shake = Math.max(G.shake, 0.4); if (!e.alive) h.cds[3] *= 0.5; sfx('boom2'); } });
        return true; } }; } },

  // ---------- 影忍 ----------
  n_poison: { name: TR('淬毒'), icon: '☠️', max: 4, mana: 50, cd: [14, 13, 12, 11], target: 'none', ai: 'buff',
    desc: L => TR`為雙刃淬毒，接下來 ${4 + L} 次普攻會讓目標中毒 5 秒：每秒受到 ${20 + 14 * L}＋10% 攻擊力的傷害並緩速 20%，最多疊 5 層。`,
    cast(h, L) { let n = 4 + L;
      addBuff(h, { id: 'venom', dur: 12, onHit(u, t, b) { if (!t.alive) return; const old = t.buffs.find(x => x.id === 'poison'), st = Math.min(5, (old ? old.stacks : 0) + 1); let acc = 0;
        addBuff(t, { id: 'poison', dur: 5, ms: -0.2, stacks: st, tick(e, dt) { acc += dt; if (acc >= 0.5) { acc -= 0.5; damage(h, e, (20 + 14 * L + getDmg(h) * 0.1) * st * 0.5, true); fxBurst(e.x, 1.2, e.z, 0x70ff40, 1, 2, 0.16, 0.4); } } });
        if (--n <= 0) b.t = b.dur; } });
      fxRing(h.x, h.z, 2, 0x70ff40, 0.5); sfx('buff'); } },
  n_smoke: { name: TR('煙霧彈'), icon: '💣', max: 4, mana: 80, cd: [20, 18, 16, 14], target: 'point', range: 9, aoe: 5, ai: 'aoe',
    desc: L => TR`在目標地點引爆煙霧 ${4 + L * 0.5} 秒：5 範圍內的敵人普攻全部落空並緩速 30%；自己待在煙霧中攻擊速度 +40%；煙霧裡的友方有 ${5 + 5 * L}% 機率閃過敵人的普攻。`,
    cast(h, L, x, z) { const g = new THREE.Group(), mat = fxMat(0x9090a8, 0.35); mat.blending = THREE.NormalBlending;
      for (let i = 0; i < 9; i++) { const a = rand(0, 6.28), r = rand(0, 3.6), s = new THREE.Mesh(GEO.sphLow, mat); s.position.set(Math.cos(a) * r, rand(0.6, 1.8), Math.sin(a) * r); s.scale.setScalar(rand(1.2, 2)); g.add(s); }
      g.position.set(x, 0, z);
      if (typeof N_SMOKES !== 'undefined') N_SMOKES.push({ x, z, r: 5, L, end: G.t + 4 + L * 0.5 });
      addFx(g, 4 + L * 0.5, (f, k, dt) => { g.rotation.y += dt * 0.4; mat.opacity = k > 0.85 ? 0.35 * (1 - k) / 0.15 : 0.35;
        for (const e of enemiesInRadius(x, z, 5)) addBuff(e, { id: 'blind', dur: 0.4, blind: true, ms: -0.3 });
        if (h.alive && dist2(h.x, h.z, x, z) < 25) addBuff(h, { id: 'smokeIas', dur: 0.4, ias: 0.4 }); });
      sfx('boom2'); } },
  n_stab: { name: TR('背刺'), icon: '🔪', max: 4, mana: 60, cd: [10, 9, 8, 7], target: 'none', aoe: 13, ai: 'self1', needEnemy: true, opener: true, anim: '1H_Melee_Attack_Stab',
    desc: L => TR`瞬間出現在 13 範圍內生命最高的敵人背後，造成 ${160 + 30 * L}% 攻擊力的傷害，再追加目標已損失生命的 ${6 + 3 * L}%（對首領效果降為三成）。`,
    cast(h, L) { const t = enemiesInRadius(h.x, h.z, 13).sort((a, b) => b.hp - a.hp)[0]; fxBurst(h.x, 1, h.z, 0x8060c0, 10, 5);
      h.x = t.x - Math.sin(t.face) * (t.radius + 0.9); h.z = t.z - Math.cos(t.face) * (t.radius + 0.9); h.face = h.faceT = Math.atan2(t.x - h.x, t.z - h.z);
      const d = damage(h, t, getDmg(h) * (1.6 + 0.3 * L) + (t.maxHp - t.hp) * (0.06 + 0.03 * L) * (t.boss ? 0.3 : 1), false);
      ft(t.x, t.height + 0.6, t.z, Math.round(d) + '!', '#c080ff', 22); fxSlash(t.x, t.z, h.face, 0xc080ff, 2.2); h.order = { type: 'attack', target: t }; sfx('slash'); } },
  n_mark: { name: TR('死兆'), icon: '💀', max: 3, ult: true, mana: [180, 220, 260], cd: [75, 65, 55], target: 'none', aoe: 10, ai: 'self', needEnemy: true,
    desc: L => TR`為 10 範圍內所有敵人刻上死兆 3.5 秒：期間受到的傷害 +25%；時間到時引爆，追加這段期間所受傷害的 ${25 + 10 * L}%＋${80 + 60 * L}＋100% 攻擊力。`,
    cast(h, L) { for (const e of enemiesInRadius(h.x, h.z, 10)) { const m = mk(GEO.octa, fxMat(0xc040ff, 0.9), 0, (e.height + 1) / e.mesh.scale.y, 0, 0.25 / e.mesh.scale.y); m.castShadow = false;
        addBuff(e, { id: 'mark', dur: 3.5, taken: 1.25, acc: 0, mesh: m, spin: 4, end(u, b) { if (!u.alive) return; fxPillar(u.x, u.z, 0xc040ff, 0.8, 6, 0.4); damage(h, u, b.acc * (0.25 + 0.1 * L) + 80 + 60 * L + getDmg(h) * 1.0, true); } }); }
      fxRing(h.x, h.z, 10, 0xc040ff, 0.7); sfx('boss'); } },

  // ---------- 金剛武僧 ----------
  k_kick: { name: TR('連環踢'), icon: '🦵', max: 4, mana: [55, 60, 65, 70], cd: [9, 8, 7, 6], target: 'point', range: 5, clamp: true, aoe: 4, ai: 'line', anim: 'Unarmed_Melee_Attack_Kick',
    desc: L => TR`朝目標方向踢出氣勁，對前方 6 距離扇形內的敵人造成 ${50 + 40 * L}＋50% 攻擊力的傷害，並踢退 ${5 + L} 距離。`,
    cast(h, L, x, z) { const a = dirTo(h, x, z, 5); h.face = h.faceT = a.ang;
      for (const e of coneEnemies(h, a, 6, 0.35)) { damage(h, e, 50 + 40 * L + getDmg(h) * 0.5, false); knockback(e, a.nx, a.nz, 5 + L); fxBurst(e.x, 1, e.z, 0xffd070, 5, 5); }
      fxArc(h.x + a.nx * 1.2, h.z + a.nz * 1.2, a.ang, 0xffd070, 3.2); sfx('dash'); } },
  k_bell: { name: TR('金鐘罩'), icon: '🔔', max: 4, mana: 70, cd: [18, 17, 16, 15], target: 'none', ai: 'buff', anim: 'Block',
    desc: L => TR`金鐘護體 6 秒，完全格擋接下來 ${3 + L} 次傷害；每次格擋會反震攻擊者 ${30 + 25 * L} 傷害。`,
    cast(h, L) { const m = new THREE.Mesh(GEO.tube, fxMat(0xffd040, 0.3)); m.scale.set(1.3, 2.8, 1.3); m.position.y = 1.4;
      addBuff(h, { id: 'bell', dur: 6, block: 3 + L + (h.flags.bell || 0), mesh: m, onBlock(u, src) { if (src && src.alive && src.team === 'enemy') damage(h, src, 30 + 25 * L, true); fxRing(u.x, u.z, 2, 0xffd040, 0.3); sfx('hit'); } }); sfx('buff'); } },
  k_breath: { name: TR('調息'), icon: '🍃', max: 4, mana: 60, cd: [22, 20, 18, 16], target: 'none', ai: 'lowhp60',
    desc: L => TR`運氣調息：立即恢復 ${12 + 5 * L}% 最大生命、解除暈眩與緩速，並在 5 秒內攻擊速度 +${60 + 10 * L}%。`,
    cast(h, L) { healUnit(h, h.maxHp * (0.12 + 0.05 * L)); h.stunT = 0; for (const b of h.buffs.slice()) if (b.ms < 0) b.t = b.dur;
      addBuff(h, { id: 'breath', dur: 5, ias: 0.6 + 0.1 * L }); fxPillar(h.x, h.z, 0x9dffb0, 1.2, 6, 0.6); sfx('heal'); } },
  k_palm: { name: TR('千手如來'), icon: '🙏', max: 3, ult: true, mana: [170, 210, 250], cd: [70, 62, 54], target: 'point', range: 7, clamp: true, aoe: 5, ai: 'aoe',
    desc: L => TR`原地連續打出無數掌影 3.5 秒，每 0.2 秒對前方 9 距離扇形內的敵人造成 ${28 + 22 * L}＋25% 攻擊力的傷害並逐步推開。`,
    cast(h, L, x, z) { const a = dirTo(h, x, z, 7); let t = 0, acc = 0; h.face = h.faceT = a.ang;
      h.action = { update(dt) { t += dt; acc += dt; h.moving = false; h.loopAnim = 'Unarmed_Melee_Attack_Punch_A';
        if (acc >= 0.2) { acc -= 0.2; for (const e of coneEnemies(h, a, 9, 0.45)) { damage(h, e, 28 + 22 * L + getDmg(h) * 0.25, true); knockback(e, a.nx, a.nz, 0.5); }
          const r = rand(2, 8), s = rand(-0.5, 0.5), px = h.x + Math.sin(a.ang + s) * r, pz = h.z + Math.cos(a.ang + s) * r; fxPalm(px, rand(1, 2.4), pz); fxPalm(px + rand(-1.5, 1.5), rand(1, 2.4), pz + rand(-1.5, 1.5)); fxBurst(px, 1.4, pz, 0xffd040, 3, 4, 0.22, 0.3); sfx('hit'); }
        if (t < 3.5) return false; h.loopAnim = null; return true; }, cancel() { h.loopAnim = null; } };
      fxPillar(h.x, h.z, 0xffd040, 1.5, 8, 0.6); } },

  // ---------- 咒魂師 ----------
  c_link: { name: TR('靈魂鎖鏈'), icon: '⛓️', max: 4, mana: [80, 90, 100, 110], cd: [13, 12, 11, 10], target: 'point', range: 12, aoe: 6, ai: 'aoe',
    desc: L => TR`用鎖鏈串起目標地點 6 範圍內最多 ${4 + L} 名敵人，先造成 ${40 + 30 * L} 傷害；之後 6 秒內，其中任何一隻受到的傷害會有 ${25 + 7 * L}% 同時傳給其他被鎖的敵人。`,
    cast(h, L, x, z) { const list = enemiesInRadius(x, z, 6).sort((a, b) => dist2(a.x, a.z, x, z) - dist2(b.x, b.z, x, z)).slice(0, 4 + L);
      list.forEach((e, i) => { addBuff(e, { id: 'link', dur: 6, link: list, share: 0.25 + 0.07 * L }); damage(h, e, 40 + 30 * L, true, true);
        const o = list[(i + 1) % list.length]; if (o !== e) fxBeam(V3(e.x, 1.2, e.z), V3(o.x, 1.2, o.z), 0x60ffb0, 0.8, 0.06); });
      fxRing(x, z, 6, 0x60ffb0, 0.5); sfx('zap'); } },
  c_reap: { name: TR('亡者收割'), icon: '⚰️', max: 4, mana: 100, cd: [28, 26, 24, 22], target: 'none', ai: 'summon', anim: 'Spellcast_Summon',
    desc: L => TR`立刻喚起 1 具骷髏戰士；之後 15 秒內，13 範圍內每有敵人死亡就再喚起一具（同時最多 ${3 + L} 具，存在 75 秒，生命 ${350 + 200 * L}、攻擊 ${20 + 13 * L}）。骷髏會主動出擊，攻擊咒魂師普攻射程兩倍範圍內的敵人。`,
    cast(h, L) { const raise = (x, z) => { if (units.filter(u => u.alive && u.owner === RAW(h) && u.skel).length >= 3 + L + (h.flags.skel || 0)) return;
        const md = allySkeletonModel(); makeSummonUnit(h, { name: TR('骷髏戰士'), skel: true, mesh: md.root, char: md.char, anim: md.anim, x, z, hp: SV(h, 350 + 200 * L), dmg: SV(h, 20 + 13 * L), armor: 3 + L, atkInt: 1.2, atkRange: 1.2, speed: 5.5, radius: 0.65, height: 2.3, life: 75 * (awSkill(RAW(h)) === 'c_reap' ? 1.5 : 1), scan: RAW(h).atkRange * 2, leashR: RAW(h).atkRange * 2 + 4 });   // 索敵範圍＝咒魂師普攻射程的兩倍
        fxPillar(x, z, 0x60ffb0, 0.9, 5, 0.5); };
      raise(h.x + rand(-2, 2), h.z + rand(-2, 2));
      const m = auraMesh(0x40d890, 0.5); m.rotation.x = -Math.PI / 2; m.position.y = 0.15; m.scale.setScalar(13);
      addBuff(h, { id: 'reap', dur: 15, mesh: m, onEnemyDeath(u, e) { if (dist2(u.x, u.z, e.x, e.z) < 169) raise(e.x, e.z); } }); sfx('buff'); } },
  c_curse: { name: TR('衰弱詛咒'), icon: '🧿', max: 4, mana: 90, cd: [18, 17, 16, 15], target: 'point', range: 12, aoe: 6, ai: 'aoe',
    // 7.03：詛咒範圍跟著技能等級成長（6 → 7.5）
    desc: L => TR`詛咒目標地點 ${5.5 + 0.5 * L} 範圍的土地 6 秒：站在上面的敵人造成的傷害 -${25 + 7 * L}%、移動速度 -20%。`,
    cast(h, L, x, z) { const R = 5.5 + 0.5 * L, d = new THREE.Mesh(DISC_GEO, fxMat(0x408050, 0.45, SWIRL_TEX)); d.rotation.x = -Math.PI / 2; d.position.set(x, 0.16, z); d.scale.setScalar(R);
      addFx(d, 6, (f, k, dt) => { d.rotation.z -= dt; for (const e of enemiesInRadius(x, z, R)) addBuff(e, { id: 'curse', dur: 0.5, dmgMul: 0.75 - 0.07 * L, ms: -0.2 }); });
      fxRing(x, z, R, 0x60c080, 0.6, 0.2, 1); sfx('buff'); } },
  c_harvest: { name: TR('靈魂收割'), icon: '👻', max: 3, ult: true, mana: [220, 270, 320], cd: [80, 70, 60], target: 'none', aoe: 12, ai: 'self', needEnemy: true, anim: 'Spellcast_Long',
    desc: L => TR`撕扯 12 範圍內所有敵人的靈魂，各造成其「目前生命」${10 + 6 * L}%＋${80 + 60 * L} 的傷害（對首領的比例傷害降為 35%）；每命中一名敵人，自己恢復 2% 生命與魔力，自己的所有召喚物也各恢復 4% 生命。`,
    cast(h, L) { for (const e of enemiesInRadius(h.x, h.z, 12)) { damage(h, e, e.hp * (0.10 + 0.06 * L) * (e.boss ? 0.35 : 1) + 80 + 60 * L, true);
        fxBeam(V3(e.x, 1.2, e.z), V3(h.x, 2, h.z), 0xb0ffd8, 0.5, 0.07); healUnit(h, h.maxHp * 0.02, true); h.mp = Math.min(h.maxMp, h.mp + h.maxMp * 0.02);
        for (const s of units) if (s.alive && s.kind === 'summon' && s.owner === RAW(h)) { s.hp = Math.min(s.maxHp, s.hp + s.maxHp * 0.04); if (s.maxMp) s.mp = Math.min(s.maxMp, s.mp + s.maxMp * 0.04); } }
      for (const s of units) if (s.alive && s.kind === 'summon' && s.owner === RAW(h)) fxPillar(s.x, s.z, 0x60ffb0, 0.7, 4, 0.5);
      fxRing(h.x, h.z, 12, 0x60ffb0, 0.8); fxPillar(h.x, h.z, 0x60ffb0, 2, 10, 0.8); sfx('boss'); } },

  // ---------- 聖光守誓 ----------
  p_light: { name: TR('聖光術'), icon: '☀️', max: 4, mana: [75, 85, 95, 105], cd: [8, 7.5, 7, 6.5], target: 'none', ai: 'healany',
    desc: L => TR`自動治療 16 範圍內生命比例最低的友方英雄 ${160 + 110 * L} 生命，並以聖光灼燒他身邊 4 範圍內的敵人，造成 ${100 + 80 * L}＋60% 攻擊力的傷害。`,
    cast(h, L) { const t = G.heroes.filter(a => a.alive && dist(a, h) < 16).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0] || h;
      healUnit(t, SV(h, 160 + 110 * L)); fxPillar(t.x, t.z, 0xfff0a0, 1.3, 9, 0.6); if (t !== RAW(h)) fxBeam(V3(h.x, 2, h.z), V3(t.x, 2, t.z), 0xfff0a0, 0.3, 0.07);
      const e = nearestEnemy(t.x, t.z, 8); if (e) { for (const o of enemiesInRadius(e.x, e.z, 4)) damage(h, o, 100 + 80 * L + getDmg(h) * 0.6, true); fxPillar(e.x, e.z, 0xffe060, 1.5, 9, 0.4); fxRing(e.x, e.z, 4, 0xffe060, 0.4); } sfx('heal'); } },
  p_shield: { name: TR('聖盾術'), icon: '😇', max: 4, mana: 80, cd: [34, 31, 28, 25], target: 'none', ai: 'lowhp',
    desc: L => TR`以聖盾包覆自己 ${(2.5 + 0.5 * L).toFixed(1)} 秒，期間完全無敵（仍可攻擊與施法），並解除暈眩。`,
    cast(h, L) { const m = shieldMesh(0xfff0a0); m.scale.setScalar(1.9); m.position.y = 1.2; h.stunT = 0;
      addBuff(h, { id: 'divine', dur: 2.5 + 0.5 * L, mesh: m, start(u) { u.invuln = true; }, end(u) { u.invuln = false; } }); sfx('buff'); } },
  p_hammer: { name: TR('制裁之錘'), icon: '🔨', max: 4, mana: [70, 75, 80, 85], cd: [12, 11, 10, 9], target: 'none', aoe: 12, ai: 'self1', needEnemy: true, anim: 'Throw',
    desc: L => TR`向 12 範圍內生命最高的敵人擲出聖錘，造成 ${130 + 100 * L}＋100% 攻擊力的傷害並暈眩 ${(2 + 0.5 * L).toFixed(1)} 秒（首領的暈眩時間較短）。`,
    cast(h, L) { const t = enemiesInRadius(h.x, h.z, 12).sort((a, b) => b.hp - a.hp)[0];
      spawnProj({ src: h, target: t, speed: 26, shape: 'hammer', color: 0xffe060, size: 0.45, onHit: e => { damage(h, e, 130 + 100 * L + getDmg(h), true); stun(e, 2 + 0.5 * L); fxRing(e.x, e.z, 2, 0xffe060, 0.4); fxBurst(e.x, 1.5, e.z, 0xffe060, 10, 6); sfx('boom2'); } }); } },
  p_revive: { name: TR('復活禱言'), icon: '🕊️', max: 3, ult: true, mana: [200, 250, 300], cd: [120, 105, 90], target: 'none', ai: 'revive', anim: 'Spellcast_Long',
    desc: L => TR`讓所有陣亡的友方英雄立刻在自己身邊復活（生命 ${25 + 25 * L}%）。若沒有人陣亡，則改為治療 16 範圍內的友方英雄 ${30 + 15 * L}% 最大生命，並使其護甲 +10 持續 6 秒。`,
    cast(h, L) { const dead = G.heroes.filter(a => !a.alive);
      if (dead.length) for (const a of dead) { respawn(a, h.x + rand(-3, 3), h.z + rand(-3, 3)); a.hp = a.maxHp * (0.25 + 0.25 * L); }
      else for (const a of G.heroes) if (a.alive && dist(a, h) < 16) { healUnit(a, a.maxHp * (0.3 + 0.15 * L)); addBuff(a, { id: 'bless', dur: 6, armor: 10 }); fxPillar(a.x, a.z, 0xfff0a0, 1.3, 9, 0.7); }
      fxRing(h.x, h.z, 16, 0xfff0a0, 1); fxPillar(h.x, h.z, 0xffffff, 2.5, 14, 1); sfx('lvl'); } },

  // ---------- 墨門機關師 ----------
  e_turret: { name: TR('機關弩臺'), icon: '🗼', max: 4, mana: [80, 85, 90, 95], cd: [16, 15, 14, 13], target: 'point', range: 8, ai: 'summon',
    desc: L => TR`在目標地點架設一座自動弩臺（不會消失，最多同時 ${L >= 3 ? 3 : 2} 座，超過時最早架的那座會自動拆除）：射程 11、每 0.8 秒攻擊一次，傷害 ${20 + 14 * L}＋30% 攻擊力。`,
    cast(h, L, x, z) { const mine = units.filter(u => u.alive && u.owner === RAW(h) && u.turret); if (mine.length >= (L >= 3 ? 3 : 2) + (h.flags.turret || 0)) kill(mine.sort((a, b) => a.born - b.born)[0], null);   // 超過上限：拆掉最早架的那座
      const md = turretModel(); makeSummonUnit(h, { name: TR('機關弩臺'), turret: true, fixed: true, mesh: md.root, anim: md.anim, x, z, hp: SV(h, 300 + 150 * L), dmg: SV(h, 20 + 14 * L) + getDmg(h) * 0.3, armor: 4, atkInt: 0.8, atkRange: 11, speed: 0, radius: 0.8, height: 1.9, life: 1e9, born: G.t, proj: 0xffb060, arrow: true });
      fxRing(x, z, 2, 0xffb060, 0.5); sfx('build'); } },
  e_over: { name: TR('機關超載'), icon: '⚙️', max: 4, mana: 90, cd: [24, 22, 20, 18], target: 'none', aoe: 12, ai: 'tower',
    desc: L => TR`讓 12 範圍內所有防禦塔與弩臺超載運轉 8 秒，攻擊速度 +${50 + 20 * L}%；自己的攻擊速度也 +20%。<br>不開火的塔也有效：出兵塔的士兵攻速、回春塔的恢復量、寒域塔的傷害都提高同樣的比例。`,
    cast(h, L) { for (const u of units) if (u.alive && (u.kind === 'tower' || u.turret) && dist(u, h) < 12) { addBuff(u, { id: 'over', dur: 8, ias: 0.5 + 0.2 * L }); fxPillar(u.x, u.z, 0xffb060, 1.6, u.height + 2, 0.7); }
      addBuff(h, { id: 'overSelf', dur: 8, ias: 0.2 }); fxRing(h.x, h.z, 12, 0xffb060, 0.7); sfx('zap'); } },
  e_mine: { name: TR('連環地雷'), icon: '💥', max: 4, mana: [75, 80, 85, 90], cd: [14, 13, 12, 11], target: 'point', range: 10, aoe: 3, ai: 'aoe', anim: 'Throw',
    desc: L => TR`在目標地點撒下 3 顆地雷（存在 40 秒）。敵人靠近就會爆炸，各對 3 範圍造成 ${90 + 60 * L} 傷害。`,
    cast(h, L, x, z) { for (let i = 0; i < 3; i++) { const an = i * 2.094 + rand(0, 1), mx = x + Math.cos(an) * 1.8, mz = z + Math.sin(an) * 1.8, g = new THREE.Group();
        g.add(mk(GEO.cyl8, M(0x3a3a40), 0, 0.12, 0, 0.45, 0.24, 0.45), mk(GEO.sph, M(0xff3020, 0xff2010), 0, 0.3, 0, 0.12)); g.position.set(mx, 0, mz);
        groundObj(g, 40, () => { if (!enemiesInRadius(mx, mz, 1.5).length) return false;
          for (const e of enemiesInRadius(mx, mz, 3)) damage(h, e, 90 + 60 * L, true);
          fxRing(mx, mz, 3, 0xff7020, 0.4); fxBurst(mx, 0.5, mz, 0xff9030, 12, 7, 0.28); G.shake = Math.max(G.shake, 0.25); sfx('boom2'); return true; }); }
      sfx('build'); } },
  e_mech: { name: TR('機關巨獸'), icon: '🤖', max: 3, ult: true, mana: [200, 250, 300], cd: [90, 80, 70], target: 'none', aoe: 12, ai: 'self',
    desc: L => TR`啟動機關外骨骼 ${16 + 2 * L} 秒：攻擊力 +${30 + 30 * L}、護甲 +6、普攻變成對 3 範圍濺射的爆裂彈，並獲得可吸收 ${300 + 300 * L} 傷害的護盾。`,
    cast(h, L) { h.shield = SV(h, 300 + 300 * L);
      // 英雄坐進機甲：機甲是另一個模型跟著英雄走，英雄本人抬高到駕駛艙裡（不再把英雄本體放大）
      addBuff(h, { id: 'mech', dur: 16 + 2 * L, dmg: 30 + 30 * L, armor: 6, splash: 3,
        start(u) { if (u.mech) scene.remove(u.mech.root); u.mech = mechModel(); scene.add(u.mech.root); u.mech.anim(u, 0); u.mesh.position.y = 1.62; u.mesh.scale.setScalar(1.0); u.height0 = u.height0 || u.height; u.height = u.height0 + 1.4; },
        tick(u, dt) { if (u.mech) { u.mech.anim(u, dt); u.mesh.position.y = 1.62 + u.mech.root.children[0].position.y; } },
        end(u) { if (u.mech) { scene.remove(u.mech.root); fxBurst(u.x, 1.5, u.z, 0xffb060, 16, 7, 0.28); u.mech = null; } u.mesh.position.y = 0; u.mesh.scale.setScalar(1.12); if (u.height0) u.height = u.height0; u.shield = 0; } });
      fxPillar(h.x, h.z, 0xffb060, 2, 10, 0.7); G.shake = Math.max(G.shake, 0.4); sfx('boom'); } },

  // ---------- 雷法天師 ----------
  t_chain: { name: TR('掌心雷'), icon: '🌩️', max: 4, mana: [70, 80, 90, 100], cd: [6, 5.5, 5, 4.5], target: 'none', aoe: 12, ai: 'self1', needEnemy: true,
    desc: L => TR`對 12 範圍內最近的敵人打出雷電 ${80 + 50 * L} 傷害，之後在敵人之間彈跳 ${3 + L} 次，每次傷害遞減 10%。`,
    cast(h, L) { let cur = nearestEnemy(h.x, h.z, 12 + 3), prev = V3(h.x, 1.6, h.z), dmg = 80 + 50 * L; const hit = [];
      for (let i = 0; i <= 3 + L + (h.flags.chain || 0) && cur; i++) { hit.push(cur); const p = V3(cur.x, cur.height * 0.5, cur.z); fxBeam(prev, p, 0xfff27a, 0.3, 0.1); damage(h, cur, dmg, true); dmg *= 0.9; prev = p;
        let nx = null, bd = 64; for (const e of units) if (isFoe(e) && !hit.includes(e)) { const d = dist2(e.x, e.z, cur.x, cur.z); if (d < bd) { bd = d; nx = e; } } cur = nx; }
      sfx('zap'); } },
  t_bind: { name: TR('定身符'), icon: '🈲', max: 4, mana: 90, cd: [16, 15, 14, 13], target: 'point', range: 12, aoe: 6, ai: 'aoe', anim: 'Throw',
    desc: L => TR`朝目標地點擲出符咒，定住 6 範圍內最多 ${2 + L} 名敵人 ${(1.5 + 0.4 * L).toFixed(1)} 秒，被定住期間受到的傷害 +20%。`,
    cast(h, L, x, z) { const list = enemiesInRadius(x, z, 6).sort((a, b) => b.hp - a.hp).slice(0, 2 + L);
      list.forEach((e, i) => spawnProj({ src: h, target: e, speed: 30, shape: 'talisman', color: 0xffe040, size: 0.2, delay: i * 0.05, onHit: t => { stun(t, 1.5 + 0.4 * L);
        const m = mk(GEO.box, fxMat(0xffe040, 0.9), 0, (t.height + 0.6) / t.mesh.scale.y, 0, 0.35 / t.mesh.scale.y, 0.6 / t.mesh.scale.y, 0.03); m.castShadow = false;
        addBuff(t, { id: 'bind', dur: (1.5 + 0.4 * L) * (t.boss ? 0.4 : 1), taken: 1.2, mesh: m }); fxRing(t.x, t.z, 1.5, 0xffe040, 0.4); } }));
      sfx('shoot'); } },
  t_haste: { name: TR('神行符'), icon: '🍥', max: 4, mana: 80, cd: [24, 22, 20, 18], target: 'none', ai: 'buff',
    desc: L => TR`為 12 範圍內的友方英雄貼上神行符 6 秒：移動速度 +${30 + 10 * L}%，技能冷卻速度加快 ${30 + 15 * L}%。`,
    cast(h, L) { for (const a of G.heroes) if (a.alive && dist(a, h) < 12) { addBuff(a, { id: 'haste', dur: 6, ms: 0.3 + 0.1 * L, cdRate: 0.3 + 0.15 * L }); fxPillar(a.x, a.z, 0x9fe8ff, 1, 6, 0.6); }
      fxRing(h.x, h.z, 12, 0x9fe8ff, 0.7); sfx('buff'); } },
  t_storm: { name: TR('天雷劫'), icon: '⛈️', max: 3, ult: true, mana: [240, 290, 340], cd: [85, 75, 65], target: 'none', aoe: 999, ai: 'global', needEnemy: true, anim: 'Spellcast_Long',
    desc: L => TR`引動天雷，劈中「整張地圖」上的每一個敵人，各造成 ${150 + 150 * L} 傷害並暈眩 0.6 秒。`,
    cast(h, L) { const list = units.filter(u => isFoe(u) && !u.neutral); let i = 0;
      addFx(new THREE.Group(), 1, (f, k) => { while (i < list.length * k) { const e = list[i++]; if (!e.alive) continue; fxBeam(V3(e.x + rand(-2, 2), 26, e.z + rand(-2, 2)), V3(e.x, 0.5, e.z), 0xfff27a, 0.3, 0.14); fxRing(e.x, e.z, 1.6, 0xfff27a, 0.3); damage(h, e, 150 + 150 * L, true); stun(e, 0.6); } });
      G.shake = Math.max(G.shake, 0.6); sfx('boom'); sfx('zap'); } },
});
