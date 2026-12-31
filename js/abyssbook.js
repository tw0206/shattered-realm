'use strict';
// ================= 冥淵鏡之碎片與冥淵之書 =================
// 碎片：打倒英雄的倒影（冥潭淵鏡、或其他難度首領波變異出來的）有 17% 機率掉一片。全隊共用、而且跨局保留（存在瀏覽器裡，不跟著存檔走）。
// 冥淵之書：一位英雄一本，共 22 本，佔技能書那一格（D 鍵）。用 1 片碎片兌換，每升一級再 1 片，最高 4 級。
//   ・施放時在自己身邊召喚出那位英雄的「白色分身」，由分身把招放出來；招式結束前分身不會消失。
//     分身無敵、敵人不會打它、不會移動、不會普攻。（敵方的倒影是深潭色，我方的分身是白色。）
//   ・威力吃「使用者自己的主屬性」；主屬性與本尊相同＝80%，不同＝60%。
//   ・升到最高級（4 級）之後，分身放出來的是本尊的覺醒版（分身自己覺醒，不會動到玩家原本的覺醒）。
//   ・少數「加在自己身上」的招（聖盾術、旋風斬）還是作用在使用者身上，分身只是出來比個架式。
//   ・不能兌換自己的招式；電腦隊友不會買。
// 這個檔案要在 mirror_scene.js 之後載入。

const ABOOK = { drop: 0.17, same: 0.8, diff: 0.6, max: 4, awaken: true, clones: [], linger: 20,
  skill: { knight: 'k_charge', sword: 's_ult', mage: 'm_meteor', fox: 'f_heal', berserk: 'z_spin', ranger: 'r_snipe', ninja: 'n_mark', monk: 'k_palm',
    necro: 'c_link', paladin: 'p_shield', engineer: 'e_turret', taoist: 't_storm', ignis: 'i_ult', duqu: 'd_qi', ragnar: 'rg_whale', jiuyu: 'jy_ripple', rosetta: 'rs_finale', suyan: 'sy_slash', yanqiu: 'yq_pose', noel: 'np_strings', hanyue: 'hy_aval', barrett: 'bt_cover', xingwusi: 'xw_nine', meiqiaoer: 'mq_array', liufeng: 'lf_palm', fuxuan: 'fu_array' },
  self: { p_shield: 1, z_spin: 1 },   // 加在自己身上的招：作用在使用者身上
  // 分身至少要待幾秒（之後還在施法就繼續等）。沒列到的＝3 秒
  stay: { k_charge: 1.6, s_ult: 5, m_meteor: 6, f_heal: 7, r_snipe: 3, n_mark: 5, k_palm: 5, c_link: 7, e_turret: 1.6, t_storm: 7, i_ult: 7, d_qi: 14, rg_whale: 6, jy_ripple: 2.2, rs_finale: 1.5, sy_slash: 1.5, yq_pose: 1.6, np_strings: 4.6, hy_aval: 2.4, bt_cover: 5.6, xw_nine: 3.6, mq_array: 5, lf_palm: 2.6, p_shield: 1.2, z_spin: 1.2 } };
MATS.shard = { name: TR('冥淵鏡之碎片'), icon: '🪞', from: TR('英雄的倒影（冥潭淵鏡，或首領波變異）') };

// ---------- 碎片：跨局保留 ----------
const abShardLoad = () => { try { return Math.max(0, +(JSON.parse(localStorage.getItem('sj_shard') || '0')) || 0); } catch (e) { return 0; } };
const abShardSave = n => { if (typeof LS !== 'undefined') LS.set('sj_shard', n); };
const _updateAB = update;
update = function (dt) {
  if (G.mats && G.player && G._abFor !== G.player) { G._abFor = G.player; G.mats.shard = abShardLoad(); G._abSaved = G.mats.shard; }   // 開新局或讀檔：把保留下來的碎片放進素材欄
  _updateAB(dt);
  if (G.mats && G._abFor === G.player && (G.mats.shard || 0) !== G._abSaved) { G._abSaved = G.mats.shard || 0; abShardSave(G._abSaved); }
  if (ABOOK.clones.length) abTick(dt);
};
const _killAB = kill;
kill = function (u, src) { const was = u && u.alive, r = _killAB(u, src);
  if (was && u.mirror && G.state === 'play' && Math.random() < ABOOK.drop) { G.mats.shard = (G.mats.shard || 0) + 1; msg(TR`獲得 🪞冥淵鏡之碎片（現有 ${G.mats.shard} 片）`, 'good'); ft(u.x, u.height + 1.5, u.z, '🪞 +1', '#bfeeff', 22); fxPillar(u.x, u.z, 0xbfeeff, 1.4, 12, 0.9); sfx('lvl'); }
  return r; };

// ---------- 白色分身 ----------
function abWhiteModel(key) {
  const c = makeChar(Object.assign({ shadow: true }, HERO_LOOK[key], { skin: 'white_' + key, recolor: { all: true, sat: 0.12, lit: 1.55 }, mul: 0xffffff, emissive: 0x263440, holdMul: 0xe8f4ff, holdEmissive: 0x263440, extra: null }));
  try { if (HERO_PARTS[key]) HERO_PARTS[key](c.bones, c); } catch (e) { console.error(e); }
  const flat = M(0xe8f2fa, 0x2a3a48); c.root.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && o.material) o.material = flat; if (o.isSprite) o.visible = false; });
  return c;
}
// 召喚分身。cast＝要不要由分身把招放出來（false＝只是出來比個架式）
function abClone(h, key, oid, Lr, x, z, k, aw, cast) {
  const _hm = heroModel; let c; heroModel = kk => abWhiteModel(kk);
  try { c = makeHero(key, false, 1); } finally { heroModel = _hm; }
  const gi = G.heroes.indexOf(c); if (gi >= 0) G.heroes.splice(gi, 1);   // 不算隊伍成員：不分錢、不分經驗、電腦不會操作它
  removeBar(c); for (const o of c.mesh.children) if (o.geometry === RING_GEO) o.visible = false;
  const ang = h.face || 0, ox = cast ? 0 : -Math.cos(ang) * 1.6, oz = cast ? 0 : Math.sin(ang) * 1.6;
  Object.assign(c, { abClone: true, owner: h, x: h.x + ox, z: h.z + oz, face: h.face, faceT: h.faceT, invuln: true, untarget: true, speed: 0, atkRange: 0, order: { type: 'hold' }, level: h.level, aiT: 1e9, abK: k });
  c.px = c.x; c.pz = c.z; c.mesh.position.set(c.x, 0, c.z); c.anchor = { x: c.x, z: c.z };
  const slot = c.def.skills.indexOf(oid); c.skillLv = [0, 0, 0, 0]; if (slot >= 0) c.skillLv[slot] = Lr; recalc(c);
  const pv = h.attr ? h.attr[h.def.pri] : 0; c.attr = { str: pv, agi: pv, int: pv };   // 不管原招吃哪一項屬性，一律用使用者的主屬性
  c.dmg = getDmg(h); c.amp = h.amp || 0; c.maxMp = c.mp = 1e6; c.maxHp = c.hp = 1e6; c.cds = [0, 0, 0, 0, 0]; c.speed = 0; c.atkRange = 0;
  if (aw && slot >= 0) { c.awaken = slot; c.awakenLv = c.level; }
  fxRing(c.x, c.z, 2.2, 0xdff4ff, 0.4); fxPillar(c.x, c.z, 0xffffff, 0.9, 7, 0.4); fxBurst(c.x, 1.4, c.z, 0xffffff, 10, 5, 0.16, 0.4);
  ABOOK.clones.push({ c, h, t: ABOOK.stay[oid] || 3, cap: (Lr >= 3 ? 3 : 2) + (aw ? 1 : 0) });   // cap：弩臺上限照原招——1、2 級 2 座，3 級以上 3 座，覺醒再多 1 座
  if (cast && slot >= 0) { let r; try { r = tryCast(c, slot, x, z); } catch (e) { console.error(e); } if (r) c.abFail = r; }
  else { c.reqAnim = c.char.A.cast; }
  return c;
}
function abRemove(e) { const c = e.c, h = e.h; if (!c.alive) return; c.alive = false; if (c.swords && typeof swordsClear === 'function') { try { swordsClear(c); } catch (er) {} } if (!e.hid) { fxBurst(c.x, 1.4, c.z, 0xffffff, 8, 4, 0.14, 0.35); fxRing(c.x, c.z, 1.6, 0xdff4ff, 0.3); }
  if (h) { h.dmgDone = (h.dmgDone || 0) + (c.dmgDone || 0); h.kills = (h.kills || 0) + (c.kills || 0); }   // 分身打的算在本人頭上
  for (const b of c.buffs.slice()) { try { endBuff(c, b); } catch (er) {} } c.buffs.length = 0;
  scene.remove(c.mesh); removeBar(c); if (c.char && c.char.free) c.char.free(); }
function abTick(dt) { for (let i = ABOOK.clones.length - 1; i >= 0; i--) { const e = ABOOK.clones[i], c = e.c; e.t -= dt;
    // 獨缺敗的飛劍是另外更新的（遊戲只跑隊伍裡的英雄），分身的要自己帶，不然劍凝出來只會停在原地。
    // 獨缺敗本人身邊固定有一把劍，那不是書上的招：分身的那一把藏起來、也不讓它打人
    if (c.key === 'duqu' && c.alive && typeof swordsUpdate === 'function') { try { swordsUpdate(c, dt); for (const sw of c.swords || []) if (sw.type === 'base' && !sw.abOff) { sw.abOff = true; sw.g.visible = false; sw.hitT = { get: () => G.t, set() {}, clear() {}, size: 0 }; } } catch (er) { console.error(er); } }
    // 分身叫出來的東西（弩臺、召喚物）改掛在本人名下：分身消失後它們還在，數量上限也照本人算
    for (const u of units) if (u.owner === c) { u.owner = e.h; if (u.turret) { const mine = units.filter(q => q.alive && q.turret && q.owner === e.h).sort((p, q) => p.born - q.born); while (mine.length > (e.cap || 2)) kill(mine.shift(), null); } }
    c.x = c.px; c.z = c.pz; c.moving = false; c.target = null; c.invuln = true; c.untarget = true; if (!c.action && !c.channel) c.order = { type: 'hold' };
    // 玄霄覺醒的雷雲改跟著本人走：分身消失後雷雲照樣劈
    if (typeof CLOUDS !== 'undefined') for (const cl of CLOUDS) if (cl.owner === c) cl.owner = e.h;
    // 招式放完後分身先隱身、再多留 linger 秒才真正移除：火力掩護、九雷、劍陣這類持續的效果要靠分身還「活著」才會繼續打
    if (!e.hid && ((e.t <= 0 && !c.action && !c.channel) || e.t < -20)) { e.hid = true; e.lt = ABOOK.linger; fxBurst(c.x, 1.4, c.z, 0xffffff, 8, 4, 0.14, 0.35); fxRing(c.x, c.z, 1.6, 0xdff4ff, 0.3); removeBar(c); }
    if (e.hid) { c.mesh.visible = false; e.lt -= dt; }
    if ((e.hid && e.lt <= 0) || !c.alive || (G.state !== 'play' && G.state !== 'demo')) { abRemove(e); ABOOK.clones.splice(i, 1); } } }
const _resetWorldAB = resetWorld;
// 清場（技能展示換英雄、換招、重播）時，分身身上的飛劍也要收掉：分身不在 G.heroes 裡，獨缺敗那邊的清場只清英雄本人的劍，分身的劍會留在原地
resetWorld = function () { if (typeof swordsClear === 'function') for (const c of ABOOK.clones.map(e => e.c).concat(units)) if (c && c.swords) { try { swordsClear(c); } catch (er) {} }
  ABOOK.clones.length = 0; return _resetWorldAB.apply(this, arguments); };
// 威力折扣：scMult 是所有技能傷害、治療、護盾都會經過的地方。書上的招（作用在自己身上的那幾招）看使用者的 abK；分身放的招看分身的 abK
const _scMultAB = scMult;
scMult = function (h, sk) { const m = _scMultAB(h, sk), r = RAW(h); return sk && sk.abyss ? m * (r.abK || ABOOK.diff) : r && r.abClone ? m * (r.abK || ABOOK.diff) : m; };

// ---------- 每位英雄一本書：技能與商店項目 ----------
for (const key of Object.keys(ABOOK.skill)) {
  const oid = ABOOK.skill[key], o = SK[oid]; if (!o) continue;
  const who = HEROES[key].name.split('·')[1], pri = HEROES[key].pri || (HERO_ATTR[key] && HERO_ATTR[key].pri), pad = v => Array.isArray(v) ? [0, 1, 2, 3].map(i => v[Math.min(i, v.length - 1)]) : v, self = !!ABOOK.self[oid];
  const sk = SK['ab_' + key] = Object.create(o);
  Object.assign(sk, { name: TR`冥淵・${o.name}`, abyss: key, abOrig: oid, abPri: pri, max: ABOOK.max, sc: 'pri', ai: 'none', opener: false, mana: pad(o.mana), cd: pad(o.cd), anim: null,
    desc(L) { const h = G.player, k = h && h.def.pri === pri ? ABOOK.same : ABOOK.diff, A = ABOOK.awaken && !self && typeof AW !== 'undefined' && AW[oid];
      return (A ? (L >= ABOOK.max ? TR`<span style="color:#ffd23e">【已覺醒：${A.name}】</span><br>` : TR`<span class="c-d">升到 ${ABOOK.max} 級後覺醒：${A.name}</span><br>`) : '')
        + TR`<span style="color:#bfeeff">【冥淵之書・${who}】等級 ${L}/${ABOOK.max}。威力為原招的 ${Math.round(k * 100)}%（主屬性${k === ABOOK.same ? TR('相同') : TR('不同')}）。</span><br>`
        + (self ? TR`<span style="color:#bfeeff">${who}的白色分身現身，效果作用在你自己身上。</span><br>` : TR`<span style="color:#bfeeff">召喚${who}的白色分身在原地施放；分身無敵、不會移動，招式結束後消失。</span><br>`) + o.desc(Math.min(o.max, L)); },
    cast(hp, L, x, z) { const h = RAW(hp), k = h.def.pri === pri ? ABOOK.same : ABOOK.diff, Lr = Math.min(o.max, L), aw = ABOOK.awaken && L >= ABOOK.max;
      if (self) { h.abK = k; abClone(h, key, oid, Lr, x, z, k, false, false);
        o.cast(new Proxy(h, { get(t, q) { return q === '__sk' ? sk : q === '__raw' ? t : t[q]; }, set(t, q, v) { t[q] = v; return true; } }), Lr, x, z); return; }
      abClone(h, key, oid, Lr, x, z, k, aw, true); } });
  ITEMS['abook_' + key] = { name: TR`冥淵之書：${who}・${o.name}`, icon: '📔', cat: 'abyss', tier: 3, cost: 0, book: 'ab_' + key, abyss: key, mats: { shard: 1 },
    note: TR`【兌換】🪞冥淵鏡之碎片 ×1。學會後佔用技能書欄位（D 鍵）。已經學會時再兌換一次＝升一級（每級 1 片，最高 ${ABOOK.max} 級）。不能兌換自己英雄的招式。` };
}
SHOP_TABS.push(['abyss', TR('冥淵之書')]);
const _buyItemAB = buyItem;
buyItem = function (h, id) { const it = ITEMS[id]; if (!it || !it.abyss) return _buyItemAB(h, id);
  if (!h.isPlayer) return TR('電腦隊友不會使用冥淵之書');
  if (it.abyss === h.key) return TR('不能兌換自己英雄的招式');
  if (SK[h.book] && SK[h.book].abyss && h.book !== it.book) return TR('這一局已經學會另一本冥淵之書，不能再換別本');
  const up = h.book === it.book; if (up && (h.abLv || 1) >= ABOOK.max) return TR('這本冥淵之書已經升到最高級');
  if ((G.mats.shard || 0) < 1) return TR`素材不足：${MATS.shard.name}（${G.mats.shard || 0}/1），來源：${MATS.shard.from}`;
  G.mats.shard--; if (up) h.abLv = (h.abLv || 1) + 1; else { h.book = it.book; h.abLv = 1; h.cds[4] = 0; }
  if (h.alive) { fxPillar(h.x, h.z, 0xdff4ff, 1.3, 9, 0.8); fxRing(h.x, h.z, 4, 0xdff4ff, 0.6); } sfx('lvl');
  msg(up ? TR`${SK[it.book].name} 升到 ${h.abLv} 級` : TR`學會了 ${SK[it.book].name}`, 'good'); return null; };
