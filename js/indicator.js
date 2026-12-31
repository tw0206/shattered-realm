'use strict';
// ================= 施放前的範圍預覽：照招式實際的形狀畫（直線、扇形、以自己為中心），不再一律在游標位置畫圓 =================
// 這個檔案要在 ui.js 之後載入。沒有列在 SK_IND 的招式沿用原本的圓圈；有 clamp（超出射程就放在最遠處）的招式，圓圈會跟著停在最遠處。
// t＝'line' 直線（len 長、w 半寬；to＝只到游標為止）、'cone' 扇形（len 長、deg 半角）、'circle' 落點圓（r 半徑、outer 外圈）、'self' 以自己為中心（r 半徑、throw＝往游標方向丟多遠）
const SK_IND = {
  k_charge: { t: 'line', len: 13, w: 2.2, to: true },
  s_wave: { t: 'line', len: 14, w: 2.5 },
  r_multi: { t: 'cone', len: 15, deg: 57 },
  k_kick: { t: 'cone', len: 6, deg: 69 },
  k_palm: { t: 'cone', len: 9, deg: 63 },
  i_ult: { t: 'circle', r: 6, outer: 11 },
  d_forest: { t: 'circle', r: (h, L) => (typeof DQ !== 'undefined' && DQ.eR ? DQ.eR(L) : 6) },
  rg_wave: { t: 'line', len: 9.8, w: 2.6 },
  rg_whirl: { t: 'self', r: 4.5, throw: 5.5, outer: h => (typeof rgAw === 'function' && rgAw(h, 'rg_whirl') ? 7 : 0) },
  rg_tide: { t: 'line', len: 11, w: 2 },
  rg_whale: { t: 'circle', r: h => 7 * (h.flags && h.flags.ragnar ? 1.25 : 1) * (typeof rgAw === 'function' && rgAw(h, 'rg_whale') ? 1.3 : 1) },
  jy_storm: { t: 'cone', len: 9, deg: 30 },
  jy_dash: { t: 'line', len: 9, w: 1.9 },
  jy_ripple: { t: 'cone', len: 13, deg: 25 },
  rs_rose: { t: 'line', len: 8, w: 1.3 },
  rs_iris: { t: 'line', len: 7, w: 1.6 },
  rs_poppy: { t: 'self', r: 5.5 },
  rs_finale: { t: 'self', r: 8 },
};
const IND_FX = (() => {
  const fill = () => new THREE.MeshBasicMaterial({ color: 0x18b088, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false });
  const g = new THREE.Group(), strip = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), fill()), cone = new THREE.Mesh(new THREE.BufferGeometry(), fill()), outer = new THREE.Mesh(new THREE.RingGeometry(0.985, 1, 64), indMat(0x7fffd0));
  const edge = [0, 1, 2].map(() => new THREE.Mesh(new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), indMat(0x7fffd0)));   // 直線的兩條邊與盡頭；扇形的兩條邊
  strip.rotation.x = cone.rotation.x = outer.rotation.x = -Math.PI / 2; for (const e of edge) e.rotation.x = -Math.PI / 2; g.add(strip, cone, ...edge); g.position.y = 0.18; outer.position.y = 0.16; scene.add(g, outer);
  const cones = {}; return { g, strip, cone, edge, outer, coneGeo: d => cones[d] || (cones[d] = new THREE.CircleGeometry(1, 28, Math.PI / 2 - d * Math.PI / 180, d * Math.PI / 90)) };
})();
const _updateIndicatorsShape = updateIndicators;
updateIndicators = function () {
  _updateIndicatorsShape(); const F = IND_FX; F.g.visible = F.outer.visible = false;
  if (G.state !== 'play' || !G.targeting || G.targeting.slot === undefined || !aoeRing.visible) return;
  const h = G.player, slot = G.targeting.slot, sid = slotSkill(h, slot), sk = SK[sid], L = Math.max(1, slotLv(h, slot)), spec = SK_IND[sid], V = (v, d) => (typeof v === 'function' ? v(h, L) : v) || d || 0;
  let dx = aoeRing.position.x - h.x, dz = aoeRing.position.z - h.z, d = Math.hypot(dx, dz) || 0.001; const nx = dx / d, nz = dz / d;
  if (sk.clamp && d > sk.range) { d = sk.range; aoeRing.position.set(h.x + nx * d, 0.2, h.z + nz * d); }   // 超出射程：實際會落在最遠處
  if (!spec) return;
  if (spec.outer) { const r = V(spec.outer); if (r) { F.outer.visible = true; F.outer.scale.setScalar(r); F.outer.position.x = spec.t === 'self' ? h.x : aoeRing.position.x; F.outer.position.z = spec.t === 'self' ? h.z : aoeRing.position.z; } }
  if (spec.t === 'circle') { aoeRing.scale.setScalar(V(spec.r, sk.aoe)); return; }
  F.g.visible = true; F.g.position.x = h.x; F.g.position.z = h.z; F.g.rotation.y = Math.atan2(-nx, -nz); F.cone.visible = F.strip.visible = false; for (const e of F.edge) e.visible = false;
  const T = 0.17;   // 邊線粗細
  if (spec.t === 'self') { aoeRing.position.set(h.x, 0.2, h.z); aoeRing.scale.setScalar(V(spec.r)); const len = V(spec.throw); if (len) { F.strip.visible = true; F.strip.scale.set(1.6, len, 1); F.strip.position.set(0, 0, 0); } return; }
  aoeRing.visible = false;
  if (spec.t === 'line') { const len = spec.to ? Math.min(d, V(spec.len)) : V(spec.len), w = V(spec.w); F.strip.visible = true; F.strip.scale.set(w * 2, len, 1); F.strip.position.set(0, 0, 0);
    F.edge.forEach((e, i) => { e.visible = true; e.rotation.z = 0; if (i < 2) { e.scale.set(T, len, 1); e.position.set((i ? 1 : -1) * w, 0.01, 0); } else { e.scale.set(w * 2, T, 1); e.position.set(0, 0.01, -len); } }); }
  else if (spec.t === 'cone') { const len = V(spec.len), a = V(spec.deg) * Math.PI / 180; F.cone.visible = true; F.cone.geometry = F.coneGeo(V(spec.deg)); F.cone.scale.set(len, len, 1);
    F.edge.forEach((e, i) => { e.visible = i < 2; if (i < 2) { e.scale.set(T, len, 1); e.position.set(0, 0.01, 0); e.rotation.z = (i ? -1 : 1) * a; } });
    F.outer.visible = true; F.outer.scale.setScalar(len); F.outer.position.x = h.x; F.outer.position.z = h.z; }
};
