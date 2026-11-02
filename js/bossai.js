'use strict';
// ================= 首領技能：每隻首領有自己的一套招式（取代原本大家共用的「震地＋召喚＋魔法陣」）=================
// 原則：1. 每一招在出手前都有地面預警圈（看得到、躲得掉）；2. 出招時頭上會跳出招式名稱；3. 強度跟原本差不多，只是打法不一樣。
// 每一招的寫法：{ cd 冷卻秒數, first 第一次出手前要等幾秒, need(u) 能不能放（沒寫＝一定放）, cast(u) 施放 }
const B = {
  foes(u, r) { const out = []; for (const a of units) if (a.alive && a.team === 'ally' && a.kind !== 'core' && !a.untarget && dist(a, u) < r + a.radius) out.push(a); return out; },
  heroes(u, r) { return this.foes(u, r).filter(a => a.kind === 'hero'); },
  hit(u, x, z, r, mul, fn) { for (const a of units) if (a.alive && a.team === 'ally' && a.kind !== 'core' && dist2(a.x, a.z, x, z) < (r + a.radius) * (r + a.radius)) { damage(u, a, u.dmg * mul, true); if (fn) fn(a); } },
  say(u, name, col) { ft(u.x, u.height + 1.5, u.z, name, col, 22); },
  later(sec, fn) { addFx(new THREE.Group(), Math.max(0.01, sec), null, fn); },
  // 地面預警：一個外框加上慢慢填滿的圓，時間到就呼叫 fn
  warn(x, z, r, dur, col, fn) {
    fxRing(x, z, r, col, dur, 0.2, 1);
    const m = new THREE.Mesh(DISC_GEO, fxMat(col, 0.28)); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.16, z);
    addFx(m, dur, (f, k) => { m.scale.setScalar(Math.max(0.05, r * k)); m.material.opacity = 0.16 + 0.22 * k; }, fn);
  },
  minions(u, n, col, types) { for (let i = 0; i < n; i++) { const e = spawnEnemy(types[i % types.length], u.lane, G.wave); e.x = u.x + rand(-3.5, 3.5); e.z = u.z + rand(-3.5, 3.5); e.wp = u.wp; e.noCount = true; e.bounty = 0; e.xp *= 0.3; fxPillar(e.x, e.z, col, 0.9, 6, 0.6); fxRing(e.x, e.z, 1.6, col, 0.5); } sfx('buff'); },
};
const BOSS_KITS = {
  // ---------- 腐化巨像：笨重但每一下都很痛。震地重擊＋召喚落石 ----------
  b5: [
    { cd: 7, first: 4, need: u => nearestAlly(u.x, u.z, 5), cast(u) { B.say(u, TR('震地重擊'), '#ffd080'); u.swingT = 0.5;
      B.warn(u.x, u.z, 6.5, 0.6, 0xd8a850, () => { if (!u.alive) return; B.hit(u, u.x, u.z, 6.5, 1.4, a => stun(a, 0.8));
        fxRing(u.x, u.z, 6.5, 0xd8a850, 0.6); fxRing(u.x, u.z, 4, 0xfff0c0, 0.4); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; fxPillar(u.x + Math.cos(a) * 5, u.z + Math.sin(a) * 5, 0x9a8460, 0.7, 4, 0.5); }
        fxBurst(u.x, 0.5, u.z, 0xb89860, 30, 11, 0.4, 0.7); G.shake = Math.max(G.shake, 0.7); sfx('boom'); }); } },
    { cd: 11, first: 8, need: u => B.foes(u, 15).length, cast(u) { B.say(u, TR('落石'), '#ffd080');
      const ts = B.foes(u, 15).sort(() => Math.random() - 0.5).slice(0, 2);
      ts.forEach((t, i) => { const x = t.x, z = t.z; B.later(i * 0.35, () => B.warn(x, z, 2.8, 1.1, 0xc09050, () => { B.hit(u, x, z, 2.8, 0.9);
        fxPillar(x, z, 0x9a8460, 2.2, 12, 0.4); fxBurst(x, 0.5, z, 0x9a8460, 18, 9, 0.4, 0.6); fxRing(x, z, 2.8, 0xd8a850, 0.4); G.shake = Math.max(G.shake, 0.35); sfx('boom2'); })); }); } },
  ],
  // ---------- 虛空織魂者：不靠蠻力，用魂絲纏住英雄慢慢抽乾，再叫小怪圍上來 ----------
  b10: [
    { cd: 9, first: 4, need: u => B.heroes(u, 14).length, cast(u) { B.say(u, TR('魂絲束縛'), '#d0a0ff');
      for (const t of B.heroes(u, 14).sort((a, b) => dist(a, u) - dist(b, u)).slice(0, 2)) { let acc = 0;
        fxRing(t.x, t.z, 2, 0xb080ff, 0.6);
        addBuff(t, { id: 'soulbind', dur: 3.2, ms: -0.5, tick(v, dt) { acc += dt; if (acc >= 0.4) { acc -= 0.4; if (u.alive) { damage(u, v, u.dmg * 0.16, true); fxBeam(V3(u.x, u.height * 0.7, u.z), V3(v.x, 1.2, v.z), 0xc090ff, 0.3, 0.07); fxBurst(v.x, 1.2, v.z, 0xb080ff, 3, 3, 0.2, 0.4); } } } }); }
      sfx('zap'); } },
    { cd: 12, first: 7, cast(u) { B.say(u, TR('織魂召喚'), '#d0a0ff'); fxRing(u.x, u.z, 7, 0xa060ff, 0.8); B.minions(u, 4, 0xa060ff, ['crawler', 'runner']); } },
    { cd: 10, first: 6, need: u => B.foes(u, 6).length >= 2, cast(u) { B.say(u, TR('虛空尖嘯'), '#d0a0ff');   // 被近身圍毆時把周圍的人震開
      B.warn(u.x, u.z, 6, 0.5, 0xa060ff, () => { if (!u.alive) return; B.hit(u, u.x, u.z, 6, 1.0, a => { if (a.kind !== 'tower') { const d = Math.max(0.5, dist(a, u)), k = 4 / d; a.x += (a.x - u.x) * k; a.z += (a.z - u.z) * k; } });
        fxRing(u.x, u.z, 6, 0xc090ff, 0.5); fxRing(u.x, u.z, 9, 0x8040e0, 0.7); fxBurst(u.x, 2, u.z, 0xb080ff, 26, 12, 0.3, 0.6); sfx('boom2'); }); } },
  ],
  // ---------- 深淵獵主：速度型。鎖定最遠的英雄撲過去，貼身後用刀刃旋風連砍 ----------
  b15: [
    { cd: 8, first: 3, need: u => B.heroes(u, 18).length, cast(u) { B.say(u, TR('獵殺突襲'), '#ff8090');
      const t = B.heroes(u, 18).sort((a, b) => dist(b, u) - dist(a, u))[0], x = t.x, z = t.z, sx = u.x, sz = u.z;
      fxBeam(V3(sx, 0.4, sz), V3(x, 0.4, z), 0xff3050, 0.8, 0.25);
      B.warn(x, z, 3.6, 0.8, 0xff3050, () => { if (!u.alive) return; fxBeam(V3(sx, 1.5, sz), V3(x, 1.5, z), 0xff6070, 0.35, 0.5);
        u.x = x + rand(-0.6, 0.6); u.z = z + rand(-0.6, 0.6); B.hit(u, x, z, 3.6, 1.8);
        fxRing(x, z, 3.6, 0xff3050, 0.5); fxBurst(x, 1, z, 0xff4060, 26, 12, 0.3, 0.5); fxPillar(x, z, 0xff3050, 1.6, 9, 0.4); G.shake = Math.max(G.shake, 0.5); sfx('slash'); sfx('boom2'); }); } },
    { cd: 7, first: 5, need: u => nearestAlly(u.x, u.z, 5), cast(u) { B.say(u, TR('血刃旋風'), '#ff8090');
      for (let i = 0; i < 3; i++) B.later(0.25 + i * 0.35, () => { if (!u.alive) return; u.swingT = 0.3; B.hit(u, u.x, u.z, 5.5, 0.55);
        fxRing(u.x, u.z, 5.5, 0xff3050, 0.3, 0.6 + i * 0.5, 0.5); fxBurst(u.x, 1.5, u.z, 0xff4060, 12, 11, 0.24, 0.35); sfx('slash'); }); } },
  ],
  // ---------- 燼滅魔將：把戰場燒成火海。火柱會留下燃燒的地面，站著不走會一直掉血 ----------
  b20: [
    { cd: 9, first: 4, need: u => B.foes(u, 16).length, cast(u) { B.say(u, TR('燼滅火雨'), '#ffb060');
      B.foes(u, 16).sort(() => Math.random() - 0.5).slice(0, 4).forEach((t, i) => { const x = t.x, z = t.z;
        B.later(i * 0.25, () => B.warn(x, z, 3.2, 1.2, 0xff6a10, () => { B.hit(u, x, z, 3.2, 1.5);
          fxPillar(x, z, 0xff6a10, 3, 13, 0.6); fxBurst(x, 0.5, z, 0xffc040, 20, 10, 0.34, 0.6); sfx('fire');
          // 燃燒的地面：3 秒
          const m = auraMesh(0xff5a10, 1, 'boss'); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.17, z); m.scale.setScalar(6.4); let acc = 0;
          addFx(m, 3, (f, k, dt) => { m.rotation.z += dt * 1.2; m.material.opacity = 0.5 * (1 - k * 0.6); acc += dt; if (acc >= 0.5) { acc -= 0.5; B.hit(u, x, z, 3.2, 0.15); fxBurst(x + rand(-2, 2), 0.3, z + rand(-2, 2), 0xff8020, 4, 4, 0.3, 0.6); } }); })); }); } },
    { cd: 8, first: 6, need: u => nearestAlly(u.x, u.z, 5), cast(u) { B.say(u, TR('熔岩震擊'), '#ffb060'); u.swingT = 0.5;
      B.warn(u.x, u.z, 6.5, 0.6, 0xff7a20, () => { if (!u.alive) return; let acc = 0;
        B.hit(u, u.x, u.z, 6.5, 1.2, a => addBuff(a, { id: 'lavaburn', dur: 3, tick(v, dt) { acc += dt; if (acc >= 0.5) { acc -= 0.5; if (u.alive) damage(u, v, u.dmg * 0.12, true); fxBurst(v.x, 1, v.z, 0xff7a20, 3, 3, 0.2, 0.4); } } }));
        fxRing(u.x, u.z, 6.5, 0xff7a20, 0.6); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; fxPillar(u.x + Math.cos(a) * 4.5, u.z + Math.sin(a) * 4.5, 0xff5a10, 0.9, 7, 0.5); }
        fxBurst(u.x, 0.5, u.z, 0xffa030, 30, 11, 0.36, 0.7); G.shake = Math.max(G.shake, 0.6); sfx('boom'); sfx('fire'); }); } },
    { cd: 13, first: 9, cast(u) { B.say(u, TR('烈焰眷族'), '#ffb060'); fxRing(u.x, u.z, 7, 0xff7a20, 0.8); B.minions(u, 4, 0xff7a20, ['runner', 'crawler']); } },
  ],
  // ---------- 碎星巨獸：從天上砸東西下來。大隕石預警最久、範圍最大、砸到會暈 ----------
  b25: [
    { cd: 10, first: 4, need: u => B.heroes(u, 18).length, cast(u) { B.say(u, TR('碎星墜落'), '#a0d0ff');
      const hs = B.heroes(u, 18); let x = 0, z = 0; for (const h of hs) { x += h.x; z += h.z; } x /= hs.length; z /= hs.length;
      fxBeam(V3(x, 30, z), V3(x, 0.2, z), 0x9fd0ff, 1.6, 0.12);
      B.warn(x, z, 6, 1.6, 0x60b0ff, () => { B.hit(u, x, z, 6, 2.2, a => stun(a, 1.0));
        fxPillar(x, z, 0xdff0ff, 6, 22, 0.7); fxRing(x, z, 6, 0x60b0ff, 0.7); fxRing(x, z, 9, 0xdff0ff, 0.9); fxBurst(x, 1, z, 0xdff0ff, 44, 15, 0.42, 0.8); G.shake = Math.max(G.shake, 0.9); sfx('boom'); sfx('boom2'); });
      for (let i = 0; i < 4; i++) { const a = rand(0, 6.28), r = rand(7, 12), sx = x + Math.cos(a) * r, sz = z + Math.sin(a) * r;   // 外圍再落四顆小碎星
        B.later(0.5 + i * 0.3, () => B.warn(sx, sz, 2.5, 1.0, 0x9fd0ff, () => { B.hit(u, sx, sz, 2.5, 0.9); fxPillar(sx, sz, 0x9fd0ff, 2, 14, 0.4); fxBurst(sx, 0.5, sz, 0xdff0ff, 14, 9, 0.3, 0.5); sfx('boom2'); })); } } },
    { cd: 8, first: 6, need: u => nearestAlly(u.x, u.z, 5), cast(u) { B.say(u, TR('星震'), '#a0d0ff'); u.swingT = 0.5;
      B.warn(u.x, u.z, 6.5, 0.6, 0x60b0ff, () => { if (!u.alive) return; B.hit(u, u.x, u.z, 6.5, 1.4, a => addBuff(a, { id: 'starslow', dur: 2.5, ms: -0.4 }));
        fxRing(u.x, u.z, 6.5, 0x60b0ff, 0.6); fxRing(u.x, u.z, 3.5, 0xdff0ff, 0.4); fxBurst(u.x, 0.5, u.z, 0xdff0ff, 30, 11, 0.36, 0.7); G.shake = Math.max(G.shake, 0.6); sfx('boom'); }); } },
    { cd: 13, first: 9, cast(u) { B.say(u, TR('星屑眷族'), '#a0d0ff'); fxRing(u.x, u.z, 7, 0x60b0ff, 0.8); B.minions(u, 4, 0x60b0ff, ['crawler', 'brute', 'crawler', 'runner']); } },
  ],
  // ---------- 虛蝕之主·終焉：最終首領，招式最多。血量掉到一半會狂暴，所有招式變快 ----------
  b30: [
    { cd: 9, first: 4, need: u => B.heroes(u, 18).length, cast(u) { B.say(u, TR('終焉新星'), '#e090ff');   // 同時鎖定最多三位英雄
      B.heroes(u, 18).slice(0, 3).forEach((t, i) => { const x = t.x, z = t.z; B.later(i * 0.3, () => B.warn(x, z, 4, 1.2, 0xff40a0, () => { B.hit(u, x, z, 4, 1.9);
        fxPillar(x, z, 0xff40a0, 4, 14, 0.6); fxRing(x, z, 4, 0xc040ff, 0.5); fxBurst(x, 0.5, z, 0xff60c0, 22, 10, 0.34, 0.6); sfx('boom2'); })); }); } },
    { cd: 11, first: 7, need: u => B.foes(u, 15).length, cast(u) { B.say(u, TR('虛蝕波動'), '#e090ff');   // 一圈往外擴散的波，掃到的人受傷並緩速
      const x = u.x, z = u.z, hitSet = new Set(); fxRing(x, z, 15, 0xb040ff, 1.5, 0.25, 0.05); fxRing(x, z, 15, 0xff50a0, 1.5, 0.4, 0.05); sfx('boom');
      addFx(new THREE.Group(), 1.5, (f, k) => { const r = 15 * k; for (const a of units) if (a.alive && a.team === 'ally' && a.kind !== 'core' && !hitSet.has(a) && Math.abs(Math.hypot(a.x - x, a.z - z) - r) < 1.4 + a.radius) { hitSet.add(a); damage(u, a, u.dmg * 1.3, true); addBuff(a, { id: 'voidslow', dur: 2.5, ms: -0.4 }); fxBurst(a.x, 1, a.z, 0xc040ff, 8, 6, 0.26, 0.4); } }); } },
    { cd: 7, first: 5, need: u => nearestAlly(u.x, u.z, 5), cast(u) { B.say(u, TR('滅世重擊'), '#e090ff'); u.swingT = 0.5;
      B.warn(u.x, u.z, 7, 0.6, 0xc040ff, () => { if (!u.alive) return; B.hit(u, u.x, u.z, 7, 1.4, a => stun(a, 0.8));
        fxRing(u.x, u.z, 7, 0xc040ff, 0.6); fxRing(u.x, u.z, 4, 0xff60c0, 0.4); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; fxBeam(V3(u.x, u.height, u.z), V3(u.x + Math.cos(a) * 7, 0.1, u.z + Math.sin(a) * 7), 0xd070ff, 0.3, 0.12); }
        fxBurst(u.x, 0.5, u.z, 0xc040ff, 34, 12, 0.4, 0.7); G.shake = Math.max(G.shake, 0.8); sfx('boom'); }); } },
    { cd: 12, first: 9, cast(u) { B.say(u, TR('虛蝕眷族'), '#e090ff'); fxRing(u.x, u.z, 8, 0xc040ff, 0.8); B.minions(u, 4, 0xc040ff, ['runner', 'crawler']); } },
  ],
};
// 無限模式的四種首領：各拿前面幾套招式重新組合（招式名稱與特效沿用）
const _kit = (id, i) => BOSS_KITS[id][i];
BOSS_KITS.e0 = [_kit('b30', 1), _kit('b30', 0), _kit('b30', 3)];          // 虛蝕化身：波動＋新星＋眷族
BOSS_KITS.e1 = [_kit('b10', 0), _kit('b20', 1), _kit('b10', 1)];          // 永夜吞噬者：魂絲＋熔岩震擊＋召喚
BOSS_KITS.e2 = [_kit('b15', 0), _kit('b15', 1), _kit('b20', 2)];          // 碎界行者：突襲＋旋風＋眷族
BOSS_KITS.e3 = [_kit('b25', 0), _kit('b5', 0), _kit('b25', 2)];           // 終焉回響：隕石＋震地＋眷族
const bossKitId = u => u.w <= 30 && BOSS_KITS['b' + u.w] ? 'b' + u.w : 'e' + ((u.w / 5 | 0) % 4);

bossAbility = function (u, dt) {
  if (!u.kit) { u.kit = BOSS_KITS[bossKitId(u)].map(a => ({ a, t: a.first })); u.gcd = 2; }
  // 最終型（主線第 30 波、無限模式每 10 波）血量低於一半時狂暴：招式冷卻加快 35%
  if (u.bd && u.bd.final && !u.enraged && u.hp < u.maxHp * 0.5) { u.enraged = true; B.say(u, TR('狂暴！'), '#ff6060'); msg(TR`「${u.name}」狂暴了！`, 'bad');
    fxRing(u.x, u.z, 14, 0xff3050, 1.0); fxPillar(u.x, u.z, 0xff3050, 4, 20, 0.9); fxBurst(u.x, 2, u.z, 0xff3050, 50, 16, 0.4, 0.9); G.shake = Math.max(G.shake, 0.8); sfx('boss'); }
  const rate = u.enraged ? 1.35 : 1; u.gcd -= dt;
  for (const s of u.kit) s.t -= dt * rate;
  if (u.gcd > 0) return;   // 兩招之間至少隔一小段，不會同一瞬間全部丟出來
  for (const s of u.kit) if (s.t <= 0 && (!s.a.need || s.a.need(u))) { s.t = s.a.cd; u.gcd = 1.6 / rate; try { s.a.cast(u); } catch (e) { console.error(e); } break; }
};
