/* 알까기 규칙과 움직임. 화면을 모른다.
   두 폰이 같은 계산을 해야 하므로 + - * / 와 Math.sqrt 만 쓴다(어느 기기에서나 결과가 같다). */
(function (root) {
'use strict';
var R = 42, DT = 1 / 120, VMAX = 2200, SH0 = 16;
var MAPS = [
  { name: '바둑판', text: '기본 판이에요', mu: 1450 },
  { name: '얼음판', text: '쭉쭉 미끄러져요', mu: 620 },
  { name: '구멍판', text: '가운데에 빠지면 끝!', mu: 1450, hole: [500, 500, 92] },
  { name: '말뚝판', text: '부딪히면 튕겨요', mu: 1300, pegs: [[272, 500, 30], [500, 500, 30], [728, 500, 30]] }
];
var g = function (c, r) { return [44 + 76 * c, 44 + 76 * r]; };
var FORMS = [
  { name: '일자진', p: [g(0, 10), g(2, 10), g(4, 10), g(6, 10), g(8, 10), g(10, 10), g(12, 10)] },
  { name: '학익진', p: [g(0, 8), g(2, 9), g(4, 10), g(6, 11), g(8, 10), g(10, 9), g(12, 8)] },
  { name: '쐐기진', p: [g(6, 8), g(4, 9), g(8, 9), g(2, 10), g(10, 10), g(4, 11), g(8, 11)] },
  { name: '갈지자진', p: [g(0, 11), g(2, 9), g(4, 11), g(6, 9), g(8, 11), g(10, 9), g(12, 11)] }
];
/* 돌: [주인, x, y, vx, vy, 살았나, 종류, 썼나]. 종류 1 무쇠돌(무겁다) 2 폭탄돌(세게 부딪히면 한 번 터진다) 3 용수철돌(통통 튕긴다) */
var KIND = [0, 2, 0, 1, 0, 3, 0], MASS = [1, 2.4, 1, 1], BR = 250;
function setup(map, forms) {
  var st = []; [0, 1].forEach(function (w) { FORMS[forms[w]].p.forEach(function (q, i) { st.push([w, w ? 1000 - q[0] : q[0], w ? 1000 - q[1] : q[1], 0, 0, 1, KIND[i], 0]); }); });
  return { map: map, st: st, n: 0, mv: false, steps: 0 };
}
function inset(n) { return Math.min(260, Math.max(0, n - SH0) * 20); } /* 오래 끌면 판이 줄어든다 */
function clampV(vx, vy) { vx = Math.round(+vx || 0); vy = Math.round(+vy || 0); var s = Math.sqrt(vx * vx + vy * vy); if (s > VMAX) { vx = Math.round(vx * VMAX / s); vy = Math.round(vy * VMAX / s); } return [vx, vy]; }
function shoot(G, sh) { /* sh: [주인, 돌 번호(-1은 쉬기), vx, vy] */
  var s = G.st[sh[1]]; if (s && s[5] && s[0] === sh[0]) { var v = clampV(sh[2], sh[3]), z = s[6] === 1 ? 0.84 : 1; s[3] = v[0] * z; s[4] = v[1] * z; } G.n++; G.mv = true; G.steps = 0;
}
function boom(G, n, ev) { var b = G.st[n], i, s; b[7] = 1; for (i = 0; i < G.st.length; i++) { s = G.st[i]; if (i === n || !s[5]) continue; var dx = s[1] - b[1], dy = s[2] - b[2], d = Math.sqrt(dx * dx + dy * dy); if (d >= BR || d === 0) continue; var f = (500 + 700 * (1 - d / BR)) / MASS[s[6]]; s[3] = s[3] + dx / d * f; s[4] = s[4] + dy / d * f; } b[3] = b[3] * 0.4; b[4] = b[4] * 0.4; if (ev) ev('boom', n); }
function step(G, ev) {
  var st = G.st, M = MAPS[G.map], a = M.mu * DT, i, j, s, t, any = false, k = inset(G.n);
  for (i = 0; i < st.length; i++) { s = st[i]; if (!s[5]) continue; if (s[3] !== 0 || s[4] !== 0) { var v = Math.sqrt(s[3] * s[3] + s[4] * s[4]); if (v <= a) { s[3] = 0; s[4] = 0; } else { var q = (v - a) / v; s[3] = s[3] * q; s[4] = s[4] * q; s[1] = s[1] + s[3] * DT; s[2] = s[2] + s[4] * DT; any = true; } } }
  for (i = 0; i < st.length; i++) { s = st[i]; if (!s[5]) continue;
    for (j = i + 1; j < st.length; j++) { t = st[j]; if (!t[5]) continue; var dx = t[1] - s[1], dy = t[2] - s[2], d2 = dx * dx + dy * dy; if (d2 >= 4 * R * R || d2 === 0) continue;
      var d = Math.sqrt(d2), nx = dx / d, ny = dy / d, o = (2 * R - d) / 2; s[1] = s[1] - nx * o; s[2] = s[2] - ny * o; t[1] = t[1] + nx * o; t[2] = t[2] + ny * o;
      var p = (s[3] - t[3]) * nx + (s[4] - t[4]) * ny; if (p > 0) { var ma = MASS[s[6]], mb = MASS[t[6]], pw = p; p = p * (s[6] === 3 || t[6] === 3 ? 2.6 : 1.92) / (ma + mb); s[3] = s[3] - p * mb * nx; s[4] = s[4] - p * mb * ny; t[3] = t[3] + p * ma * nx; t[4] = t[4] + p * ma * ny; any = true; p = pw; if (p > 380) { if (s[6] === 2 && !s[7]) boom(G, i, ev); if (t[6] === 2 && !t[7]) boom(G, j, ev); } if (ev) ev('hit', p, (s[1] + t[1]) / 2, (s[2] + t[2]) / 2); } }
    if (M.pegs) for (j = 0; j < M.pegs.length; j++) { var g0 = M.pegs[j], ex = s[1] - g0[0], ey = s[2] - g0[1], e2 = ex * ex + ey * ey, rr = R + g0[2]; if (e2 >= rr * rr || e2 === 0) continue; var e = Math.sqrt(e2), mx = ex / e, my = ey / e; s[1] = g0[0] + mx * rr; s[2] = g0[1] + my * rr; var w = s[3] * mx + s[4] * my; if (w < 0) { s[3] = s[3] - 1.9 * w * mx; s[4] = s[4] - 1.9 * w * my; if (ev) ev('peg', -w, g0[0], g0[1]); } }
  }
  for (i = 0; i < st.length; i++) { s = st[i]; if (!s[5]) continue; var h = M.hole, hx = h ? s[1] - h[0] : 0, hy = h ? s[2] - h[1] : 0, inH = h && hx * hx + hy * hy < h[2] * h[2];
    if (inH || s[1] < k || s[2] < k || s[1] > 1000 - k || s[2] > 1000 - k) { s[5] = 0; any = true; if (ev) ev('fall', i, inH ? 1 : 0); } }
  G.steps++; if (!any || G.steps > 4000) { for (i = 0; i < st.length; i++) { st[i][3] = 0; st[i][4] = 0; } G.mv = false; }
}
function left(G) { var c = [0, 0]; G.st.forEach(function (s) { if (s[5]) c[s[0]]++; }); return c; }
function result(G) { var c = left(G); if (G.n >= 100 && !G.mv && c[0] && c[1]) return c[0] > c[1] ? 0 : c[1] > c[0] ? 1 : 2; return c[0] && c[1] ? -1 : c[0] ? 0 : c[1] ? 1 : 2; } /* -1 계속, 2 비김 */
function copy(G) { return { map: G.map, st: G.st.map(function (s) { return s.slice(); }), n: G.n, mv: G.mv, steps: 0 }; }
function run(G) { while (G.mv) step(G); return G; }
/* 컴퓨터: 이리저리 쳐 보고 제일 나은 것을 고른 다음, 손이 떨리는 만큼 빗나간다 */
function think(G, w, lv, n) {
  var b = [], me = [], op = [], M = MAPS[G.map]; G.st.forEach(function (s, i) { if (s[5]) (s[0] === w ? me : op).push(i); }); var c0 = left(G);
  for (var k = 0; k < n; k++) { var i = me[Math.random() * me.length | 0], t = G.st[op[Math.random() * op.length | 0]], s = G.st[i]; if (!s || !t) break; var dx = t[1] - s[1] + (Math.random() - 0.5) * 60, dy = t[2] - s[2] + (Math.random() - 0.5) * 60, d = Math.sqrt(dx * dx + dy * dy) || 1, v = Math.min(VMAX, Math.sqrt(2 * M.mu * d) * (0.95 + Math.random() * 0.8)), C = copy(G), sh = [w, i, Math.round(dx / d * v), Math.round(dy / d * v)];
    shoot(C, sh); run(C); var c = left(C), sc = (c0[1 - w] - c[1 - w]) * 10 - (c0[w] - c[w]) * 11 + (c[1 - w] ? 0 : 50) - (c[w] ? 0 : 60); C.st.forEach(function (q) { if (!q[5]) return; var e = Math.min(q[1], q[2], 1000 - q[1], 1000 - q[2]) / 500; sc += (q[0] === w ? 1 : -1) * e; }); b.push([sc, sh]); }
  b.sort(function (x, y) { return y[0] - x[0]; }); var r = (b[0] || [0, [w, -1, 0, 0]])[1].slice(), er = [0.2, 0.085, 0.02][lv], z = function () { return (Math.random() + Math.random() + Math.random() - 1.5) * er; }, u = z(), f = 1 + z(), x0 = r[2]; r[2] = Math.round((x0 - r[3] * u) * f); r[3] = Math.round((r[3] + x0 * u) * f); return r;
}
root.K = { R: R, BR: BR, DT: DT, VMAX: VMAX, SH0: SH0, MAPS: MAPS, FORMS: FORMS, setup: setup, inset: inset, clampV: clampV, shoot: shoot, step: step, run: run, left: left, result: result, copy: copy, think: think };
if (typeof module !== 'undefined') module.exports = root.K;
})(typeof window !== 'undefined' ? window : globalThis);
