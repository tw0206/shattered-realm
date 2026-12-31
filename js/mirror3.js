'use strict';
// ================= 冥潭淵鏡：晏秋聲、諾艾爾（《同台異夢》）、寒月、巴雷特（《雪落槍鳴》）的倒影招式 =================
// 跟蘿賽塔、蘇硯一樣用預警圈做的倒影招式（不是叫本尊替身放）：晏秋聲的招要靠換臉嚇怪、諾艾爾的招要靠木偶，倒影身上都沒有。
// 每位兩小招、一大招（大招會壓低音調喊本尊的 R 台詞）。這個檔案要在 mirror.js、mirror_skill.js 之後載入。
Object.assign(MIRROR_KITS, {
  // 晏秋聲：看我的槍（直線連刺）／亮相（以自己為中心一聲鑼響，被打到的「嚇呆」不能動）／變臉（由內往外連開三圈，最後一圈讓人衰弱）
  yanqiu: [
    { cd: 7, first: 3, need: u => MB.tgt(u, 10), cast(u) { const t = MB.tgt(u, 10), ang = MB.ang(u, t); B.say(u, TR('看我的槍'), '#ff6a5a');
      MB.line(u, u.x, u.z, ang, 9, 1.4, 0.8, 0xd81c2c, (nx, nz) => { if (!u.alive) return; const x = u.x, z = u.z; MB.hitLine(u, x, z, nx, nz, 9, 1.4, 1.2);
        for (let i = 0; i < 5; i++) B.later(i * 0.07, () => fxBeam(V3(x + nx * 0.8, 1.2, z + nz * 0.8), V3(x + nx * (5 + i), 1.1 + (i % 2) * 0.3, z + nz * (5 + i)), 0xff5a48, 0.12, 0.08)); sfx('slash'); }); } },
    { cd: 12, first: 6, need: u => B.foes(u, 6).length, cast(u) { B.say(u, TR('亮相'), '#ff6a5a'); const x = u.x, z = u.z;
      B.warn(x, z, 6, 1.1, 0xd81c2c, () => { if (!u.alive) return; B.hit(u, x, z, 6, 0.9, a => { if (a.kind === 'hero') { stun(a, 0.8); ft(a.x, a.height + 0.5, a.z, TR('驚嚇'), '#cfe8ff', 15); } });
        fxRing(x, z, 6, 0xff5a48, 0.5); fxRing(x, z, 4, 0xff5a48, 0.4); G.shake = Math.max(G.shake, 0.35); sfx('boom2'); }); } },
    { cd: 20, first: 11, need: u => B.foes(u, 9).length, cast(u) { MB.ult(u, TR('千面無相')); const x = u.x, z = u.z;
      [5, 7, 9].forEach((r, i) => B.later(i * 0.7, () => B.warn(x, z, r, 1.0, 0xd81c2c, () => { if (!u.alive) return;
        B.hit(u, x, z, r, 0.75, a => { if (i === 2) { addBuff(a, { id: 'mirweak', dur: 5, taken: 1.25 }); if (a.kind === 'hero') ft(a.x, a.height + 0.5, a.z, TR('衰弱'), '#ff8a70', 15); } });
        fxRing(x, z, r, 0xff5a48, 0.5); fxBurst(x, 2.4, z, 0xff5a48, 10, 6, 0.2, 0.4); G.shake = Math.max(G.shake, 0.3 + i * 0.15); sfx('boom2'); }))); } },
  ],
  // 諾艾爾：直衝（直線撞開）／天降（落點重擊暈眩）／萬縷（大範圍先吊起來、再一扯摔下）
  noel: [
    { cd: 7, first: 3, need: u => MB.tgt(u, 12), cast(u) { const t = MB.tgt(u, 12), ang = MB.ang(u, t); B.say(u, TR('直衝'), '#ff6a5a');
      MB.line(u, u.x, u.z, ang, 12, 2, 0.8, 0xd81c2c, (nx, nz) => { if (!u.alive) return; const x = u.x, z = u.z; MB.hitLine(u, x, z, nx, nz, 12, 2, 1.1, a => { if (a.kind !== 'tower') { a.x = clamp(a.x + nx * 3, -MAP + 2, MAP - 2); a.z = clamp(a.z + nz * 3, -MAP + 2, MAP - 2); } });
        fxBeam(V3(x, 1.4, z), V3(x + nx * 12, 1.2, z + nz * 12), 0xff5a48, 0.3, 0.12); sfx('slash'); }); } },
    { cd: 12, first: 6, need: u => MB.tgt(u, 15), cast(u) { const t = MB.tgt(u, 15), x = t.x, z = t.z; B.say(u, TR('天降'), '#ff6a5a');
      B.warn(x, z, 4, 1.2, 0xd81c2c, () => { if (!u.alive) return; B.hit(u, x, z, 4, 1.4, a => stun(a, 1)); fxRing(x, z, 4, 0xff5a48, 0.5); fxBurst(x, 0.6, z, 0xff5a48, 18, 7, 0.22, 0.5); G.shake = Math.max(G.shake, 0.4); sfx('boom2'); }); } },
    { cd: 20, first: 11, need: u => MB.tgt(u, 15), cast(u) { const t = MB.tgt(u, 15), x = t.x, z = t.z; MB.ult(u, TR('萬縷・提線劇場'));
      B.warn(x, z, 7, 1.4, 0xd81c2c, () => { if (!u.alive) return; B.hit(u, x, z, 7, 0.4, a => stun(a, 1.7));   // 先吊起來：不能動
        for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; fxBeam(V3(x, 9, z), V3(x + Math.sin(a) * 6, 0.4, z + Math.cos(a) * 6), 0xff5a48, 1.5, 0.05); }
        B.later(1.3, () => B.warn(x, z, 7, 0.35, 0xd81c2c, () => { if (!u.alive) return; B.hit(u, x, z, 7, 1.6); fxRing(x, z, 7, 0xff5a48, 0.6); fxBurst(x, 0.8, z, 0xff5a48, 24, 8, 0.22, 0.6); G.shake = Math.max(G.shake, 0.6); sfx('boom2'); })); }); } },
  ],
  // 寒月：降雪（落點一波一波下雪、緩速）／暴風雪（以自己為中心的持續風雪）／大雪崩（寬直線，被捲到的凍住）
  hanyue: [
    { cd: 8, first: 3, need: u => MB.tgt(u, 14), cast(u) { const t = MB.tgt(u, 14), x = t.x, z = t.z; B.say(u, TR('降雪'), '#ff6a5a');
      B.warn(x, z, 4, 1.0, 0xd81c2c, () => { for (let i = 0; i < 3; i++) B.later(i * 0.5, () => { if (!u.alive) return; B.hit(u, x, z, 4, 0.45, a => addBuff(a, { id: 'mirslow', dur: 2, ms: -0.3 }));
        fxRing(x, z, 4, 0xff5a48, 0.4); fxBurst(x, 3.5, z, 0xffd6d0, 14, 5, 0.16, 0.6); sfx('frost'); }); }); } },
    { cd: 13, first: 6, need: u => B.foes(u, 6).length, cast(u) { B.say(u, TR('暴風雪'), '#ff6a5a'); const x = u.x, z = u.z;
      B.warn(x, z, 6, 1.1, 0xd81c2c, () => { if (!u.alive) return; MB.zone(u, x, z, 6, 3, 0.35, 0xd81c2c, a => addBuff(a, { id: 'mirslow', dur: 1.5, ms: -0.35 }));
        for (let i = 0; i < 6; i++) B.later(i * 0.5, () => fxBurst(x, 2.5, z, 0xffd6d0, 16, 7, 0.16, 0.5)); }); } },
    { cd: 20, first: 11, need: u => MB.tgt(u, 15), cast(u) { const t = MB.tgt(u, 15), ang = MB.ang(u, t); MB.ult(u, TR('大雪崩'));
      MB.line(u, u.x, u.z, ang, 16, 3.2, 1.3, 0xd81c2c, (nx, nz) => { if (!u.alive) return; const x = u.x, z = u.z;
        MB.hitLine(u, x, z, nx, nz, 16, 3.2, 1.5, a => { stun(a, 1.2); if (a.kind === 'hero') ft(a.x, a.height + 0.5, a.z, TR('凍住'), '#ffd6d0', 15); });
        for (let d = 2; d <= 16; d += 2) B.later(d * 0.03, () => fxBurst(x + nx * d, 0.8, z + nz * d, 0xffd6d0, 10, 6, 0.24, 0.5)); G.shake = Math.max(G.shake, 0.5); sfx('boom2'); }); } },
  ],
  // 巴雷特：狙擊架（一條細長的預警線，一槍打穿）／火力加強（扇形三連發）／火力掩護（大範圍裡一發一發落下砲彈，會震開）
  barrett: [
    { cd: 7, first: 3, need: u => MB.tgt(u, 18), cast(u) { const t = MB.tgt(u, 18), ang = MB.ang(u, t); B.say(u, TR('狙擊架'), '#ff6a5a');
      MB.line(u, u.x, u.z, ang, 18, 0.8, 1.0, 0xd81c2c, (nx, nz) => { if (!u.alive) return; const x = u.x, z = u.z; MB.hitLine(u, x, z, nx, nz, 18, 0.8, 1.5);
        fxBeam(V3(x + nx, 1.5, z + nz), V3(x + nx * 18, 1.3, z + nz * 18), 0xff5a48, 0.25, 0.1); fxBurst(x + nx * 1.2, 1.5, z + nz * 1.2, 0xffb070, 10, 6, 0.2, 0.3); sfx('shot'); }); } },
    { cd: 11, first: 6, need: u => MB.tgt(u, 14), cast(u) { const t = MB.tgt(u, 14), ang = MB.ang(u, t); B.say(u, TR('火力加強'), '#ff6a5a');
      [-0.25, 0, 0.25].forEach((o, i) => MB.line(u, u.x, u.z, ang + o, 14, 1.0, 0.8 + i * 0.15, 0xd81c2c, (nx, nz) => { if (!u.alive) return; const x = u.x, z = u.z; MB.hitLine(u, x, z, nx, nz, 14, 1.0, 0.8);
        fxBeam(V3(x + nx, 1.5, z + nz), V3(x + nx * 14, 1.2, z + nz * 14), 0xff5a48, 0.18, 0.08); fxBurst(x + nx * 14, 1, z + nz * 14, 0xff8a40, 10, 5, 0.2, 0.35); sfx('shot'); })); } },
    { cd: 20, first: 11, need: u => MB.tgt(u, 16), cast(u) { const t = MB.tgt(u, 16), x = t.x, z = t.z; MB.ult(u, TR('火力掩護'));
      B.warn(x, z, 8, 1.4, 0xd81c2c, () => { for (let i = 0; i < 8; i++) B.later(i * 0.3, () => { if (!u.alive) return; const a = Math.random() * 6.283, r = Math.random() * 6, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
        B.warn(px, pz, 2.6, 0.6, 0xd81c2c, () => { if (!u.alive) return; B.hit(u, px, pz, 2.6, 0.6, v => MB.push(v, px, pz, 2)); fxPillar(px, pz, 0xff5a48, 1.6, 8, 0.4); fxBurst(px, 0.6, pz, 0xff8a40, 16, 7, 0.24, 0.5); G.shake = Math.max(G.shake, 0.3); sfx('boom2'); }); }); }); } },
  ],
  // 刑無私：怒雷轟頂（瞬身突斬到英雄身邊、劈下天雷）／狂雷破雲（前方扇形三道刀芒，擊退）／九雷震八荒（身邊連續落雷，最後一道大雷暈眩）
  xingwusi: [
    { cd: 8, first: 3, need: u => MB.tgt(u, 11), cast(u) { const t = MB.tgt(u, 11), x = t.x, z = t.z; B.say(u, TR('怒雷轟頂'), '#ff6a5a');
      B.warn(x, z, 3, 1.0, 0xd81c2c, () => { if (!u.alive) return; fxBeam(V3(u.x, 1.1, u.z), V3(x, 1.1, z), 0xff5a48, 0.2, 0.08); u.x = x; u.z = z;
        B.hit(u, x, z, 3, 1.3, a => stun(a, 0.8)); fxPillar(x, z, 0xff5a48, 1.4, 14, 0.4); fxRing(x, z, 3, 0xff5a48, 0.4); G.shake = Math.max(G.shake, 0.35); sfx('boom2'); }); } },
    { cd: 11, first: 6, need: u => MB.tgt(u, 7), cast(u) { const t = MB.tgt(u, 7), ang = MB.ang(u, t); B.say(u, TR('狂雷破雲'), '#ff6a5a');
      [-0.5, 0, 0.5].forEach((o, i) => MB.line(u, u.x, u.z, ang + o, 7, 1.2, 0.8 + i * 0.08, 0xd81c2c, (nx, nz) => { if (!u.alive) return; const x = u.x, z = u.z; MB.hitLine(u, x, z, nx, nz, 7, 1.2, 0.9, v => MB.push(v, x, z, 2));
        fxSlash(x + nx * 2, z + nz * 2, Math.atan2(nx, nz), 0xff5a48, 2.2); sfx('slash'); })); } },
    { cd: 20, first: 11, need: u => B.foes(u, 10).length, cast(u) { MB.ult(u, TR('九雷震八荒')); const x = u.x, z = u.z;
      for (let i = 0; i < 8; i++) B.later(0.3 + i * 0.3, () => { if (!u.alive) return; const a = Math.random() * 6.283, r = 2 + Math.random() * 8, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
        B.warn(px, pz, 2.2, 0.6, 0xd81c2c, () => { if (!u.alive) return; B.hit(u, px, pz, 2.2, 0.7); fxPillar(px, pz, 0xff5a48, 0.8, 14, 0.3); G.shake = Math.max(G.shake, 0.2); sfx('boom2'); }); });
      B.later(3.0, () => B.warn(x, z, 6, 0.8, 0xd81c2c, () => { if (!u.alive) return; B.hit(u, x, z, 6, 1.6, a => stun(a, 1.2)); fxPillar(x, z, 0xff5a48, 2.2, 18, 0.5); fxRing(x, z, 6, 0xff5a48, 0.6); G.shake = Math.max(G.shake, 0.6); sfx('boom2'); })); } },
  ],
  // 梅巧兒：玄穹訣・擊（一道冰晶巨劍直線穿過，緩速）／玄穹訣・化（翻開後原地留下分身，靠近的英雄被凍住）／萬劍天興（一大片範圍連續落劍）
  meiqiaoer: [
    { cd: 8, first: 3, need: u => MB.tgt(u, 12), cast(u) { const t = MB.tgt(u, 12), ang = MB.ang(u, t); B.say(u, TR('玄穹訣・擊'), '#8fe8ff');
      MB.line(u, u.x, u.z, ang, 12, 1.4, 0.9, 0x2aa8d8, (nx, nz) => { if (!u.alive) return; const x = u.x, z = u.z; MB.hitLine(u, x, z, nx, nz, 12, 1.4, 1.0, v => addBuff(v, { id: 'mqSlow', dur: 2, ms: -0.3 }));
        fxBeam(V3(x, 1.2, z), V3(x + nx * 12, 1.2, z + nz * 12), 0x8fe8ff, 0.3, 0.15); sfx('mq_strike'); }); } },
    { cd: 13, first: 7, need: u => MB.tgt(u, 3), cast(u) { const x = u.x, z = u.z; B.say(u, TR('玄穹訣・化'), '#8fe8ff');
      B.warn(x, z, 2.2, 1.0, 0x2aa8d8, () => { B.hit(u, x, z, 2.2, 0.6, a => stun(a, 1.2)); fxPillar(x, z, 0x8fe8ff, 1, 10, 0.4); fxBurst(x, 1.2, z, 0xe8fbff, 14, 6, 0.18, 0.4); sfx('mq_shatter'); });
      const t = MB.tgt(u, 10); if (t) { const a = MB.ang(u, t) + Math.PI; u.x = clamp(x + Math.sin(a) * 5, -MAP + 2, MAP - 2); u.z = clamp(z + Math.cos(a) * 5, -MAP + 2, MAP - 2); } sfx('mq_flip'); } },
    { cd: 20, first: 11, need: u => B.foes(u, 10).length, cast(u) { MB.ult(u, TR('萬劍天興')); const x = u.x, z = u.z;
      for (let i = 0; i < 10; i++) B.later(0.3 + i * 0.28, () => { if (!u.alive) return; const a = Math.random() * 6.283, r = Math.random() * 7, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
        B.warn(px, pz, 1.8, 0.6, 0x2aa8d8, () => { if (!u.alive) return; B.hit(u, px, pz, 1.8, 0.6); fxBurst(px, 0.5, pz, 0xe8fbff, 8, 5, 0.14, 0.35); sfx('mq_fly'); }); }); } },
  ],
  // 柳風：先站著詠唱（身上四色氣旋），再放人間煉獄（一道火球直線穿過、留下火海）／天地無聲（身邊爆一圈寒氣緩速）／怒流四源掌（直線掌氣，盡頭爆開再往四方炸）
  liufeng: [
    { cd: 9, first: 3, need: u => MB.tgt(u, 13), cast(u) { const t = MB.tgt(u, 13), ang = MB.ang(u, t); B.say(u, TR('人間煉獄'), '#ff9a50');
      MB.line(u, u.x, u.z, ang, 13, 1.5, 1.2, 0xd8401c, (nx, nz) => { if (!u.alive) return; const x = u.x, z = u.z; MB.hitLine(u, x, z, nx, nz, 13, 1.5, 1.1);
        fxBeam(V3(x, 1.3, z), V3(x + nx * 13, 1.3, z + nz * 13), 0xff7a2e, 0.4, 0.3); fxBurst(x + nx * 13, 1.2, z + nz * 13, 0xffc060, 16, 8, 0.25, 0.5); sfx('lf_fireboom'); }); } },
    { cd: 12, first: 6, need: u => MB.tgt(u, 5), cast(u) { const x = u.x, z = u.z; B.say(u, TR('天地無聲'), '#9fdcff');
      B.warn(x, z, 5, 1.2, 0x2a8ad8, () => { if (!u.alive) return; B.hit(u, x, z, 5, 0.7, a => addBuff(a, { id: 'lfSlow', dur: 2.5, ms: -0.4 })); fxRing(x, z, 5, 0x7fd6ff, 0.5); fxBurst(x, 1, z, 0xe6f8ff, 16, 8, 0.18, 0.5); sfx('lf_iceend'); }); } },
    { cd: 20, first: 11, need: u => MB.tgt(u, 12), cast(u) { const t = MB.tgt(u, 12), ang = MB.ang(u, t); MB.ult(u, TR('怒流四源掌'));
      MB.line(u, u.x, u.z, ang, 12, 2, 1.8, 0x1c9a80, (nx, nz) => { if (!u.alive) return; const x = u.x, z = u.z, ex = x + nx * 12, ez = z + nz * 12; MB.hitLine(u, x, z, nx, nz, 12, 2, 1.3);
        fxPillar(ex, ez, 0x5fd3b0, 2.4, 12, 0.5); G.shake = Math.max(G.shake, 0.5); sfx('lf_palmboom');
        [0xff7a2e, 0x7fd6ff, 0xffe9a0, 0x8a3cff].forEach((col, i) => { const a = ang + i * Math.PI / 2, px = ex + Math.sin(a) * 6, pz = ez + Math.cos(a) * 6;
          B.warn(px, pz, 2.6, 0.7, 0xd81c2c, () => { if (!u.alive) return; B.hit(u, px, pz, 2.6, 0.8); fxRing(px, pz, 2.6, col, 0.45); fxBurst(px, 1, pz, col, 12, 7, 0.2, 0.45); sfx('lf_orb'); }); }); }); } },
  ],
  // 傅軒：九龍並現（英雄四周亮起一圈，八道彩色劍氣朝中心交會）／過目不忘（一道大劍氣直線打過來）
  fuxuan: [
    { cd: 10, first: 3, need: u => MB.tgt(u, 14), cast(u) { const t = MB.tgt(u, 14), x = t.x, z = t.z; B.say(u, TR('九龍並現'), '#ff8a7a');
      B.warn(x, z, 3.5, 1.2, 0xd81c2c, () => { if (!u.alive) return; B.hit(u, x, z, 3.5, 1.2);
        FU_KINDS.forEach((k, i) => { const a = i * Math.PI / 4; fxBeam(V3(x + Math.sin(a) * 6, 1.2, z + Math.cos(a) * 6), V3(x, 1.2, z), FU_QI[k].col, 0.35, 0.2); });
        fxRing(x, z, 3.5, 0xff5040, 0.5); fxBurst(x, 1.2, z, 0xffd860, 16, 8, 0.2, 0.45); sfx('fu_clone'); }); } },
    { cd: 7, first: 6, need: u => MB.tgt(u, 13), cast(u) { const t = MB.tgt(u, 13), ang = MB.ang(u, t), k = FU_KINDS[(Math.random() * 8) | 0]; B.say(u, TR('過目不忘'), '#ff8a7a');
      MB.line(u, u.x, u.z, ang, 13, 2.2, 0.9, 0xd81c2c, (nx, nz) => { if (!u.alive) return; const x = u.x, z = u.z; MB.hitLine(u, x, z, nx, nz, 13, 2.2, 1.1);
        fxBeam(V3(x, 1.3, z), V3(x + nx * 13, 1.3, z + nz * 13), FU_QI[k].col, 0.4, 0.4); sfx('fu_big'); }); } },
  ],
});
