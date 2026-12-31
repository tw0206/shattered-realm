'use strict';
// ================= 無限模式：少而強、清完才出下一波（2026-10-30 使用者定案）=================
// 原本後期每 28 秒來一波、不管上一波清完沒，場上常常三百多隻：畫面卡、範圍招一次打幾十隻太強、單體英雄相對吃虧。改成：
//   一、每條路的小怪最多 cap 隻；砍掉的數量換算成倍數，加到出來的每隻怪的血量、金幣、經驗上（整波總血量、總收入不變），攻擊力只加 dmgK 成。
//   二、這一波打完才開始倒數 gap 秒出下一波（場上剩 few 隻以下、而且首領與菁英都倒了就算打完；卡住超過 waitMax 秒也照樣出，避免整局停住）。
//       2026-10-30 使用者試玩後決定關掉（wait: false），波次改回原本的倒數；要再打開把 wait 改成 true。
//   三、怪的體型隨波數慢慢變大，第 30＋sizeW 波到上限 size 倍（看得出怪變強了；平衡靠第一點，不靠體型）。
// 這支要在所有改 waveComp 的檔案（balance、mobs、mirror、drama…）之後載入，上限才會是最後的數量。
const ENDLESS2 = { wait: false, cap: 20, dmgK: 0.5, gap: 30, few: 3, waitMax: 240, size: 1.2, sizeW: 20 };
const ENDLESS2_K = {};
const _waveCompE2 = waveComp;
waveComp = function (w) { const r = _waveCompE2(w); if (!G.endless || w <= 30) return r;
  const c = r.c; let n = 0; for (const k in c) n += c[k];
  if (n <= ENDLESS2.cap) { ENDLESS2_K[w] = 1; return r; }
  let m = 0; for (const k in c) { if (c[k] > 0) c[k] = Math.max(1, Math.floor(c[k] * ENDLESS2.cap / n)); m += c[k]; }
  ENDLESS2_K[w] = n / m; return r; };
// 從出怪佇列生出來的怪：套上第一、三點（首領不動；菁英只變大、不加倍）
function endlessBulk(u, w) { if (!u || !G.endless || w <= 30 || u.boss || u.team !== 'enemy') return;
  const k = u.elite ? 1 : ENDLESS2_K[w] || 1;
  if (k > 1) { u.hp *= k; u.maxHp *= k; u.dmg *= 1 + (k - 1) * ENDLESS2.dmgK; u.bounty *= k; u.xp *= k; }
  const s = 1 + (ENDLESS2.size - 1) * Math.min(1, (w - 30) / ENDLESS2.sizeW);
  if (s > 1 && u.mesh) { u.mesh.scale.multiplyScalar(s); u.radius *= s; u.height *= s; } }
// 這一波還剩幾隻（還沒出來的也算）
const endlessLeft = () => { let n = G.spawnQ.length; for (const u of units) if (u.alive && u.team === 'enemy' && !u.neutral && !u.noCount) n++; return n; };
function endlessHold() { if (G.spawnQ.length) { G.e2Since = G.t; return true; }
  if (G.t - (G.e2Since === undefined ? G.t : G.e2Since) > ENDLESS2.waitMax) return false;
  if (endlessLeft() > ENDLESS2.few) return true;
  return units.some(u => u.alive && u.team === 'enemy' && (u.boss || u.elite) && !u.noCount && !u.neutral); }
