'use strict';
// ================= 蘇硯的技能覺醒（效果寫在 hero18.js 的掛鉤裡，施放流程不變），以及選陣眼的操作 =================
awReg('sy_trap', { name: TR('畫地為牢'), d: () => TR`定住敵人的間隔從 ${SY.rootGap} 秒縮短到 ${SY.rootGapAw} 秒。陣眼如果是敵人，那隻敵人在陣存在期間完全無法移動（首領只有前半段時間）。`, cast: _same });
awReg('sy_slash', { name: TR('筆走龍蛇'), d: () => TR`陣內每多一隻敵人，墨刃傷害 +${Math.round(SY.slashAw * 100)}%（最多 +${Math.round(SY.slashAw * SY.slashAwMax * 100)}%）。霍征在陣內攻擊時，每一下都濺出墨刃打到旁邊的敵人。`, cast: _same });
awReg('sy_chaos', { name: TR('指鹿為馬'), d: () => TR`混亂的機率從 ${Math.round(SY.cf * 100)}% 提高到 ${Math.round(SY.cfAw * 100)}%；混亂中的敵人打同伴時傷害加倍。`, cast: _same });
awReg('sy_dragon', { name: TR('龍脈'), d: () => TR`墨龍多持續 ${SY.drAw} 秒，而且龍本身成為一個額外的陣眼：自動帶著你最後放的那種陣跟著牠移動（不佔陣的名額）。`, cast: _same });

// 技能鍵上的小字：Q 顯示現在維持著幾個陣
const _cmdDefs18 = cmdDefs;
cmdDefs = function () { const a = _cmdDefs18(), h = G.player; if (!h || h.key !== 'suyan' || G.mode === 'build' || (G.sel && G.sel.kind === 'tower' && G.sel.alive)) return a;
  const nF = '◎ ' + SY_F.filter(f => f.h === h && !f.free).length + '/' + syMax(h); for (let i = 0; i < 3; i++) if (a[i]) a[i].badge = nF;   // 陣的數量上限是 Q、W、E 三招共用的，所以三格都顯示
  return a; };

// 同一個技能鍵快按兩下＝直接把陣掛在霍征身上
const _pressSkill18 = pressSkill;
pressSkill = function (slot) { const h = G.player;
  if (h && h.key === 'suyan' && h.alive && slot < 3 && G.targeting && G.targeting.slot === slot) { G.targeting = null; const g = h.syG;
    if (!g || !g.alive) return err(TR('霍征現在不在場上')); h.syPick = g; return err(tryCast(h, slot, g.x, g.z)); }
  return _pressSkill18(slot); };

// 瞄準時：游標附近會被選成陣眼的那個單位腳下亮一圈，並畫出陣的範圍
const SY_IND = (() => { const m = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 40), new THREE.MeshBasicMaterial({ color: 0xfff2c0, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m); return m; })();
const _updateIndicators18 = updateIndicators;
updateIndicators = function () { _updateIndicators18(); SY_IND.visible = false; const h = G.player;
  if (G.state !== 'play' || !h || h.key !== 'suyan' || !h.alive || !G.targeting || G.targeting.slot === undefined || !SY_KIND[slotSkill(h, G.targeting.slot)] || !aoeRing.visible) return;
  const a = syAnchor(h, aoeRing.position.x, aoeRing.position.z); if (!a) return;
  SY_IND.visible = true; SY_IND.position.set(a.x, 0.22, a.z); SY_IND.scale.setScalar(a.radius + 0.9); SY_IND.material.color.set(a.team === 'enemy' ? 0xff7060 : 0x80ffb0); aoeRing.position.set(a.x, 0.2, a.z); };

// 選角時：蘇硯說完之後，霍征接一句
if (typeof VOICE !== 'undefined') { const _vp18 = VOICE.play; let timer = 0;
  VOICE.play = function (hero, k) { const r = _vp18.apply(this, arguments);
    if (k === 'pick' && hero !== 'huozheng') { clearTimeout(timer); if (hero === 'suyan' && G.state !== 'play') timer = setTimeout(() => { if (G.state !== 'play') _vp18.call(VOICE, 'huozheng', 'pick', 0, true); }, 5200); }
    return r; }; }
