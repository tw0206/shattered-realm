'use strict';
// ================= 召喚物跟著存檔 =================
// 以前存檔只記英雄和防禦塔，讀檔後弩臺、式神、骷髏這些召喚物全部不見。
// 做法：召喚物出生時記下「是哪一招叫出來的」；存檔時記下每一隻的主人、招式、位置、血量比例、剩餘時間；
// 讀檔時替主人把那一招再放一次（不扣魔、不進冷卻、不出聲），再把新叫出來的召喚物擺回原本的位置與狀態。
let CAST_SLOT = null;                 // 現在正在放的是第幾招（放招當下，以及它延後觸發的效果裡才有值）
const SUMMON_SLOT = {};               // 「主人|召喚物名稱」→ 第幾招，給不是在放招當下出生的召喚物（例如敵人死掉才爬起來的骷髏）查
const _slotWith = (k, fn) => fn && function () { const p = CAST_SLOT; CAST_SLOT = k; try { return fn.apply(this, arguments); } finally { CAST_SLOT = p; } };
const _doCastSS = doCast;
doCast = function (h, slot, sk, L, x, z) { const p = CAST_SLOT; CAST_SLOT = slot; try { return _doCastSS(h, slot, sk, L, x, z); } finally { CAST_SLOT = p; } };
const _addFxSS = addFx;
addFx = function (obj, dur, update, onEnd) { const k = CAST_SLOT; return k === null ? _addFxSS(obj, dur, update, onEnd) : _addFxSS(obj, dur, _slotWith(k, update), _slotWith(k, onEnd)); };
const _makeUnitSS = makeUnit;
makeUnit = function (o) { const u = _makeUnitSS(o);
  if (u && u.kind === 'summon' && u.owner) { const key = u.owner.key + '|' + u.name; if (CAST_SLOT !== null) { u.castSlot = CAST_SLOT; SUMMON_SLOT[key] = CAST_SLOT; } else if (SUMMON_SLOT[key] !== undefined) u.castSlot = SUMMON_SLOT[key]; }
  return u; };

const _saveGameSS = saveGame;
saveGame = function (nextWave) { _saveGameSS(nextWave); if (G.state !== 'play' || !CORE) return;
  const s = LS.get('sj_save'); if (!s) return;
  s.summons = units.filter(u => u.alive && u.kind === 'summon' && u.owner && u.castSlot !== undefined && !u.shadowClone)   // 忍者的殘影只有幾秒，不存
    .sort((a, b) => (a.born || 0) - (b.born || 0))
    .map(u => ({ hi: G.heroes.indexOf(u.owner), slot: u.castSlot, x: +u.x.toFixed(1), z: +u.z.toFixed(1), hp: +(u.hp / u.maxHp).toFixed(3), life: u.life > 1e8 ? -1 : +u.life.toFixed(1) })).filter(r => r.hi >= 0);
  LS.set('sj_save', s); };

function restoreSummons(list) { const vol = VOICE.vol, groups = {}; VOICE.vol = 0;
  for (const r of list) (groups[r.hi + '_' + r.slot] = groups[r.hi + '_' + r.slot] || []).push(r);
  try { for (const k in groups) { const left = groups[k].slice(), h = G.heroes[left[0].hi], slot = left[0].slot; if (!h) continue;
      const sid = slotSkill(h, slot), sk = SK[sid], L = slotLv(h, slot); if (!sk || L <= 0) continue;
      for (let guard = 0; left.length && guard < 8; guard++) { const before = new Set(units), r0 = left[0];
        try { doCast(h, slot, sk, L, r0.x, r0.z); } catch (e) { break; }
        const made = units.filter(u => !before.has(u) && u.alive && u.kind === 'summon' && u.owner === h); if (!made.length) break;
        for (const u of made) { const r = left.shift(); if (!r) { kill(u, null); continue; }   // 一次叫出來的比存檔時多：多的收掉
          u.x = r.x; u.z = r.z; if (u.mesh) u.mesh.position.set(r.x, 0, r.z); u.hp = Math.max(1, u.maxHp * r.hp); if (r.life >= 0) u.life = r.life; } }
      h.cds = h.cds.map(() => 0); if (h.cdMax) h.cdMax = h.cdMax.map(() => 0); h.mp = h.maxMp; } }
  finally { VOICE.vol = vol; } }
const _loadGameSS = loadGame;
loadGame = function () { const ok = _loadGameSS(); if (!ok) return ok;
  const s = LS.get('sj_save'); if (s && s.summons && s.summons.length) restoreSummons(s.summons);
  return ok; };
