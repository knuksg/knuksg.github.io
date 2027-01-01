/* 그림과 효과. 그림은 art/ 안의 평면 webp. 아직 안 받아졌으면 간단한 모양으로 대신 그린다 */
{
const TAU = 6.2832, L = {}, V = 2, T = '"HanpanT","Apple SD Gothic Neo",sans-serif', B = '"HanpanB","Apple SD Gothic Neo",sans-serif';
const get = n => { let i = L[n]; if (!i) { i = L[n] = new Image(); i.decoding = 'async'; i.onerror = () => { if (!i.again) { i.again = 1; setTimeout(() => { i.src = `art/${n}.webp?${V}r`; }, 1500); } }; i.src = `art/${n}.webp?${V}`; } return i.complete && i.naturalWidth ? i : null; };
const SET = [['st0', 'st1', 'wood', 'ice', 'hole', 'bp', 'bg0'], ['hk0', 'hk1', 'm0', 'm1', 'pk', 'bp', 'bg1'], ['st0', 'st1', 'wood', 'bg0'], ['yb', 'k0', 'k1', 'k2', 'k3', 'k4', 'k5', 'k6', 'k7', 'k8', 't0', 't1', 'star', 'bg3'], ['sky', 'dirt', 'c0', 'c1', 'br', 'wh', 'bm', 'tree'], ['fl', 'wh_', 'wv_', 'gh', 'key', 'dr', 'do', 'sp', 'h0', 'h1', 'bg5'], ['sea', 'sh2', 'sh3', 'sh4', 'ch', 'fi', 'ws', 'bm'], ['sky', 'palm', 'vb', ...[0, 1].flatMap(w => [...'abcde'].map(k => 'v' + w + k))], ['bg4', 'fr0', 'fr1', 'fr2', 'fr3', 'bell', 'bel2', 'bm'], ['bg6', 'su0', 'su1', 'su2', 'su3', 'qn', 'h0', 'h1', 'h2', 'h3'], ['bg7', 'su0', 'su1', 'su2', 'su3', 'qn', 'cp0', 'cp1', 'cp2'], ['sky', 'crw', 'sb', 'star', ...[0, 1].flatMap(w => [...'abcek'].map(k => 'v' + w + k))]];
const need = (g, n) => { (SET[g] || []).forEach(get); if (n) { ['h2', 'h3', 's2', 's3'].forEach(get); if (g === 7 || g === 11) [2, 3].forEach(w => [...(g === 7 ? 'abcde' : 'abcek')].forEach(k => get('v' + w + k))); } }, rest = () => { ['h0', 'h1', 'h2', 'h3', 's0', 's1', 'cup'].forEach(get); let i = 0; const go = () => { if (i < SET.length) { need(i++); setTimeout(go, 700); } }; setTimeout(go, 1200); };
const put = (cx, n, x, y, w, h, rot, a) => { const i = get(n); if (!i) return false; h = h || w * i.naturalHeight / i.naturalWidth; const o = cx.globalAlpha; if (a !== undefined) cx.globalAlpha = o * a; if (rot) { cx.save(); cx.translate(x, y); cx.rotate(rot); cx.drawImage(i, -w / 2, -h / 2, w, h); cx.restore(); } else cx.drawImage(i, x - w / 2, y - h / 2, w, h); cx.globalAlpha = o; return true; };
const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
/* 평평한 점: 강조, 연기 */
const disc = (cx, x, y, rx, ry) => { cx.beginPath(); cx.ellipse(x, y, Math.max(0, rx), Math.max(0, ry === undefined ? rx : ry), 0, 0, TAU); cx.fill(); };
const glow = (cx, col, x, y, rx, ry) => { const o = cx.globalAlpha; cx.globalAlpha = o * .42; cx.fillStyle = col; disc(cx, x, y, rx * .66, (ry || rx) * .66); cx.globalAlpha = o; };
const shade = (cx, x, y, rx, ry) => { if (rx > 120) return; cx.fillStyle = '#1d254729'; disc(cx, x, y, rx * .76, (ry || rx) * .76); };
const cover = (cx, n, x, y, w, h, fall) => { const i = get(n); if (!i) { cx.fillStyle = fall || '#12314f'; cx.fillRect(x, y, w, h); return false; } const k = Math.max(w / i.naturalWidth, h / i.naturalHeight), sw = w / k, sh = h / k; cx.drawImage(i, (i.naturalWidth - sw) / 2, (i.naturalHeight - sh) / 2, sw, sh, x, y, w, h); return true; };
/* 글씨: 테두리 하나, 색 하나 */
const txt = (cx, s, x, y, z, a, st, b) => { cx.save(); cx.font = `${z}px ${T}`; if (st !== 0) { cx.lineJoin = 'round'; cx.lineWidth = z * .24; cx.strokeStyle = st || '#1d2547'; cx.strokeText(s, x, y); } cx.fillStyle = b || a || '#fff'; cx.fillText(s, x, y); cx.restore(); };
const rr = (cx, x, y, w, h, r) => { cx.beginPath(); cx.roundRect(x, y, w, h, r); };
const panel = (cx, x, y, w, h, r) => { rr(cx, x, y, w, h, r); cx.fillStyle = '#ffffff'; cx.fill(); };
const PAL = { y: ['#ffc933', '#ffc933', '#e09a12'], r: ['#f4505a', '#f4505a', '#c23644'], b: ['#2f7cf6', '#2f7cf6', '#1c58c4'], g: ['#4cc38a', '#4cc38a', '#2f9c69'], w: ['#ffffff', '#ffffff', '#cbd5ea'], k: ['#8791b3', '#8791b3', '#626c90'] };
const btn = (cx, x, y, w, h, c, r) => { const p = PAL[c] || PAL.b; r = r || Math.min(w, h) * .28; rr(cx, x, y + h * .09, w, h, r); cx.fillStyle = p[2]; cx.fill(); rr(cx, x, y, w, h, r); cx.fillStyle = p[0]; cx.fill(); };
const bar = (cx, x, y, w, h, k, c) => { rr(cx, x - 3, y - 3, w + 6, h + 6, h); cx.fillStyle = '#fff'; cx.fill(); rr(cx, x, y, w, h, h); cx.fillStyle = '#d5dced'; cx.fill(); if (k > 0) { rr(cx, x, y, Math.max(h, w * k), h, h); cx.fillStyle = PAL[c || (k > .5 ? 'g' : k > .25 ? 'y' : 'r')][0]; cx.fill(); } };
/* 나무판(알까기, 오목): 평평한 판 + 아래 두께 */
const slab = (g, x, y, z, tex, o) => { const ice = tex === 'ice', e = o.e, r = (o.r || 8) + 5; rr(g, x - e, y - e + 10, z + e * 2, z + e * 2, r); g.fillStyle = ice ? '#8cc3e6' : '#cf9547'; g.fill(); g.save(); rr(g, x - e, y - e, z + e * 2, z + e * 2, r); g.clip(); const i = get(tex); g.fillStyle = ice ? '#d3efff' : '#f6cd86'; g.fillRect(x - e, y - e, z + e * 2, z + e * 2); if (i) g.drawImage(i, o.x0 - e, o.y0 - e, o.z0 + e * 2, o.z0 + e * 2); g.restore(); return !!i; };
const lines = (g, P, w, ice) => { g.strokeStyle = ice ? '#7db4d8' : '#c98f45'; g.lineWidth = w * 1.15; g.beginPath(); P.forEach(p => { g.moveTo(p[0], p[1]); g.lineTo(p[2], p[3]); }); g.stroke(); };
const stone = (cx, w, x, y, r, a, lift) => { const h = lift || 0, o = cx.globalAlpha; if (a !== undefined) cx.globalAlpha = o * a; cx.fillStyle = '#1d254733'; disc(cx, x + r * .1 + h * .3, y + r * .16 + h * .5, r); if (!put(cx, 'st' + w, x, y - h, r * 2.02)) { cx.fillStyle = w ? '#f4ecdb' : '#1b1d24'; cx.beginPath(); cx.arc(x, y - h, r, 0, TAU); cx.fill(); } cx.globalAlpha = o; };
/* 효과 */
let P = [];
const R = (a, b) => a + Math.random() * (b - a), now = () => performance.now();
const fx = {
  spark(x, y, n, col, v, z, o) { o = o || {}; for (let i = 0; i < n; i++) { const a = o.a === undefined ? R(0, TAU) : o.a + R(-.6, .6), s = R(.25, 1) * v; P.push({ k: 's', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - (o.up || 0), g: o.g || 0, z: R(.5, 1.2) * z, c: Array.isArray(col) ? col[Math.random() * col.length | 0] : col, t: now(), l: R(.5, 1) * (o.l || 600) }); } },
  dust(x, y, n, col, v, z, o) { o = o || {}; for (let i = 0; i < n; i++) { const a = R(0, TAU), s = R(.2, 1) * v; P.push({ k: 'd', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s * .8 - (o.up || 0), g: 0, z: R(.6, 1.3) * z, c: col, t: now() + (o.w || 0), l: R(.6, 1) * (o.l || 700) }); } },
  ring(x, y, r, col, l, w) { P.push({ k: 'r', x, y, z: r, c: col, t: now(), l: l || 420, w: w || 8, vx: 0, vy: 0, g: 0 }); },
  flash(x, y, r, col, l) { P.push({ k: 'f', x, y, z: r, c: col || '#fff2b0', t: now(), l: l || 260, vx: 0, vy: 0, g: 0 }); },
  rays(x, y, r, col, l) { P.push({ k: 'y', x, y, z: r, c: col || '#ffe27a', t: now(), l: l || 1100, vx: 0, vy: 0, g: 0 }); },
  text(s, x, y, z, a, b, st, l) { const q = Math.min(innerWidth / 2 - 6, String(s).length * z * .47); x = Math.max(q + 6, Math.min(innerWidth - q - 6, x)); P.push({ k: 't', s, x, y, z, c: a || '#fff', b: b || a || '#fff', st, t: now(), l: l || 1100, vx: 0, vy: 0, g: 0 }); },
  confetti(W, H) { const C = ['#ff4d5e', '#ffc91f', '#35c5ff', '#6fe04a', '#b06bff', '#ffffff']; for (let i = 0; i < 90; i++) P.push({ k: 'c', x: R(0, W), y: R(-H * .7, -20), vx: R(-30, 30), vy: R(170, 330), g: 0, z: R(6, 12), c: C[i % 6], t: now(), l: 4600, q: R(0, 6) }); },
  clear() { P = []; }, n: () => P.length,
  paint(cx, t, only) { P = P.filter(p => t - p.t < p.l); if (P.length > 700) P.splice(0, P.length - 700); P.forEach(p => { if (t < p.t || (p.k === 'c') !== !!only) return; const s = (t - p.t) / 1000, k = (t - p.t) / p.l, x = p.x + p.vx * s * (p.k === 'c' ? 1 : 1 - k * .4), y = p.y + p.vy * s * (p.k === 'c' ? 1 : 1 - k * .4) + p.g * s * s; cx.save();
    if (p.k === 's') { cx.fillStyle = p.c; disc(cx, x, y, p.z * (1 - k * k)); }
    if (p.k === 'd') { cx.globalAlpha = .9; cx.fillStyle = p.c; disc(cx, x, y, p.z * .7 * (1 + k * .5) * (1 - k * k)); }
    if (p.k === 'r') { cx.strokeStyle = p.c; cx.lineWidth = p.w * (1 - k) + .1; cx.beginPath(); cx.arc(x, y, p.z * (.25 + .75 * (1 - (1 - k) ** 3)), 0, TAU); cx.stroke(); }
    if (p.k === 'f') { cx.fillStyle = p.c; disc(cx, x, y, p.z * .6 * (.5 + k * .5) * (1 - k ** 4)); cx.fillStyle = '#fff'; disc(cx, x, y, p.z * .36 * (1 - k)); }
    if (p.k === 'y') { cx.globalAlpha = .5 * Math.sin(Math.min(1, k * 1.05) * 3.14); cx.translate(x, y); cx.rotate(s * .7); cx.fillStyle = p.c; cx.beginPath(); for (let i = 0; i < 12; i++) { const a = i * TAU / 12; cx.moveTo(0, 0); cx.lineTo(Math.cos(a - .12) * p.z, Math.sin(a - .12) * p.z); cx.lineTo(Math.cos(a + .12) * p.z, Math.sin(a + .12) * p.z); } cx.fill(); }
    if (p.k === 'c') { cx.translate(p.x + Math.sin(s * 2 + p.q) * 26, y); cx.rotate(s * 4 + p.q); cx.scale(1, Math.cos(s * 7 + p.q)); cx.fillStyle = p.c; cx.fillRect(-p.z / 2, -p.z / 3, p.z, p.z * .66); }
    if (p.k === 't') { const q = Math.min(1, s / .16), z = p.z * (q < 1 ? .4 + .8 * q : 1.2 - .2 * Math.min(1, (s - .16) / .1)); cx.globalAlpha = k > .7 ? (1 - k) / .3 : 1; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.font = `${p.z}px ${T}`; const w = cx.measureText(p.s).width / 2 + p.z * .2; txt(cx, p.s, Math.max(w, Math.min(innerWidth - w, x)), y - k * p.z * .5, z, p.c, p.st, p.b); } cx.restore(); }); }
};
window.ART = { get, need, rest, put, cover, shade, glow, txt, panel, btn, bar, slab, lines, stone, sheet, fx, rr, T, B, PAL };
}
