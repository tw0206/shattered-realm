'use strict';
// ================= 彈跳攻擊的特效：依英雄的屬性各自一種 =================
// 以前所有「打中後彈到下一個敵人」都是同一道鋸齒閃電。現在：
//   希芙拉＝星光（直線光束＋星芒）　莫緹絲＝幽魂（綠色魂火沿弧線飄過去）　伊格尼斯＝火舌（火球低弧線飛過去、落點小爆）
//   瑟蓮的聖光折射＝一道平滑的金色光弧　玄霄＝雷，維持閃電　其他＝原本的閃電
// 這些只是畫面，傷害仍然是命中當下就結算。
const _bzP = (a, b, t, h) => V3(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t + Math.sin(t * Math.PI) * h, a.z + (b.z - a.z) * t);
// 一顆東西沿著弧線從 a 飛到 b，沿路留下漸淡的光點
function fxFly(a, b, dur, arc, col, size, onEnd) { const head = new THREE.Sprite(glowMat(col, 1)); head.scale.set(size, size, 1); let acc = 0;
  addFx(head, dur, (f, k, dt) => { head.position.copy(_bzP(a, b, k, arc)); acc += dt || 0; if (acc > 0.022 && FX.length < 230) { acc = 0; const tp = new THREE.Sprite(glowMat(col, 0.55)); tp.position.copy(head.position);
      addFx(tp, 0.22, (g, q) => { const s = size * 0.7 * (1 - q * 0.6); tp.scale.set(s, s, 1); tp.material.opacity = 0.55 * (1 - q); }); } }, onEnd); }
// 星光：筆直的細光束，落點一個十字星芒
function fxStarBolt(a, b, col) { const d = b.clone().sub(a), len = d.length() || 0.01, m = new THREE.Mesh(GEO.cyl8, fxMat(col, 0.9)); m.position.copy(a).addScaledVector(d, 0.5); m.scale.set(0.05, len, 0.05); m.quaternion.setFromUnitVectors(UPV, d.clone().normalize());
  addFx(m, 0.2, (f, k) => { m.material.opacity = 0.9 * (1 - k); m.scale.x = m.scale.z = 0.05 * (1 - k * 0.6); });
  const star = new THREE.Group(), sm = fxMat(0xffffff, 1); for (let i = 0; i < 2; i++) { const r = new THREE.Mesh(GEO.octa, sm); r.scale.set(i ? 0.07 : 0.75, i ? 0.75 : 0.07, 0.07); star.add(r); } const gl = new THREE.Sprite(glowMat(col, 0.9)); gl.scale.set(1.6, 1.6, 1); star.add(gl); star.position.copy(b);
  addFx(star, 0.3, (f, k) => { const s = 0.5 + k * 1.1; star.scale.setScalar(s); star.rotation.z = k * 1.2; sm.opacity = 1 - k; gl.material.opacity = 0.9 * (1 - k); star.quaternion.copy(camera.quaternion); star.rotateZ(k * 1.2); }); }
// 幽魂：綠色魂火沿著高弧線飄過去
function fxSoulHop(a, b) { fxFly(a, b, 0.24, 1.6, 0x7dffb0, 0.9, () => { fxRing(b.x, b.z, 1.1, 0x7dffb0, 0.3); if (FX.length < 230) fxBurst(b.x, b.y, b.z, 0xb8ffd8, 5, 3, 0.14, 0.3); }); }
// 火舌：火球低弧線飛過去，落點小爆
function fxFlameHop(a, b) { fxFly(a, b, 0.16, 0.7, 0xff5a14, 1.0, () => { if (typeof igPuff === 'function') igPuff(b.x, b.y, b.z, 2.4, 0.3, 0xff8a30); else fxBurst(b.x, b.y, b.z, 0xff7020, 8, 5, 0.22, 0.3); }); }
// 聖光：一道平滑的金色光弧，慢慢淡掉
function fxLightArc(a, b, col = 0xfff0a0) { const pts = []; for (let i = 0; i <= 12; i++) pts.push(_bzP(a, b, i / 12, 1.3));
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.07, 6, false); g.userData.fx = true; const m = new THREE.Mesh(g, fxMat(col, 0.95));
  addFx(m, 0.45, (f, k) => { m.material.opacity = 0.95 * (1 - k * k); }); if (FX.length < 230) fxBurst(b.x, b.y, b.z, 0xfffbe0, 6, 3, 0.12, 0.4); }
// 普攻彈跳（專屬武器的效果）：依英雄挑特效
function bounceFx(u, from, to) { const a = V3(from.x, (from.height || 2) * 0.5, from.z), b = V3(to.x, (to.height || 2) * 0.5, to.z);
  if (u.key === 'mage') fxStarBolt(a, b, 0x9fd8ff); else if (u.key === 'necro') fxSoulHop(a, b); else if (u.key === 'ignis') fxFlameHop(a, b);
  else fxBeam(a, b, u.proj || 0xfff27a, 0.2, 0.07); }
