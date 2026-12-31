/* 화면과 진행. 방장(host)이 기록(S.log)을 가지고, 두 폰은 같은 기록을 각자 똑같이 돌려 본다 */
{
const $ = s => document.querySelector(s), cv = $('#cv'), cx = cv.getContext('2d'), ov = $('#ov'), KEY = 'alkkagi-1', LIM = 25, NEED = 2;
const int = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;
let mode = 'home', me = 0, S = null, G = null, k = -1, lg = [], pend = null, pick = { map: 0, f: 0, lv: 1, game: 0, maps: [0, 0, 0, 0] }, X_ = null, aim = null, oaim = null, acc = 0, last = 0, fx = [], falls = [], shakeT = 0, paintDt = 0, left = LIM, seen = '', emo = 0, thinkAt = 0, endAt = 0, lost = false, quit = false, okMe = false, okOp = false, mute = false, noteT = 0;
try { Object.assign(pick, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) {}
const NG = window.GAMES.length; if (!Array.isArray(pick.maps)) pick.maps = []; pick.maps = Array.from({ length: NG }, (_, i) => int(pick.maps[i], 0, 3) ? pick.maps[i] : 0); if (!int(pick.game, 0, NG - 1)) pick.game = 0;
const GM = window.GAMES, mapsOf = g => g ? GM[g].maps : K.MAPS, need = () => X_ ? X_.need : NEED, nameOf = g => g ? GM[g].name : '알까기', setGame = () => { S.game = pick.game; S.map = Math.min(pick.maps[pick.game], mapsOf(pick.game).length - 1); };
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(pick)); } catch (e) {} };
const hold = () => { try { sessionStorage.setItem(KEY, JSON.stringify(mode === 'net' ? { id: Net.id, vs: Net.vs, host: Net.host, code: Net.code, S, t: Date.now() } : null)); } catch (e) {} };

/* ---------- 소리 ---------- */
let ac = null;
const wake = () => { try { ac = ac || new (window.AudioContext || webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) {} };
function tone(f, d, v, ty, f2) { if (!ac || mute) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = ty || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); }
const clack = p => { const v = Math.min(.5, .04 + p / 3000); tone(2300 + Math.random() * 500, .045, v, 'triangle'); tone(900, .07, v * .8, 'square', 420); };
const buzz = n => { try { navigator.vibrate && navigator.vibrate(n); } catch (e) {} };

/* ---------- 그림 ---------- */
let trail = [], shooter = 0, knocked = 0; let sel = -1, T0 = 0, B0 = 0, W = 0, V = 0, B = 0, X = 0, Y = 0, dpr = 1, floor = null, board = null, bkey = '', dol = [];
const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647, sheet = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
function fit() {
  dpr = Math.min(3, devicePixelRatio || 1); W = innerWidth; V = innerHeight; cv.width = W * dpr; cv.height = V * dpr; const wide = W >= V, st = getComputedStyle(document.documentElement), pad = document.createElement('div'); pad.style.cssText = 'position:fixed;padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px)'; document.body.append(pad); const q = getComputedStyle(pad), t = parseFloat(q.paddingTop) || 0, b = parseFloat(q.paddingBottom) || 0; pad.remove(); T0 = t; B0 = b;
  B = wide ? Math.min(V * .82, W * .6) : Math.min(W - 52, V - t - b - 84 * 2 - 24); X = (W - B) / 2; Y = wide ? (V - B) / 2 : t + (V - t - b - B) / 2; floor = null; bkey = ''; makeDol();
}
function makeFloor() { // 조각보
  const c = floor = sheet(W * dpr, V * dpr), g = c.getContext('2d'), r = rnd(77), P = ['#1f5f5b', '#2b7470', '#8e2f35', '#b9574a', '#c98d3a', '#27425e', '#4d7a6a', '#d7a7a0', '#e3cfa4', '#5c3350']; g.scale(dpr, dpr);
  const cut = (x, y, w, h, d) => { if (d && (w > 90 || h > 90)) { const f = .32 + r() * .36; if (w > h) { cut(x, y, w * f, h, d - 1); cut(x + w * f, y, w * (1 - f), h, d - 1); } else { cut(x, y, w, h * f, d - 1); cut(x, y + h * f, w, h * (1 - f), d - 1); } return; } g.fillStyle = P[r() * P.length | 0]; g.fillRect(x, y, w, h); g.fillStyle = '#ffffff10'; for (let i = x; i < x + w; i += 3) g.fillRect(i, y, 1, h); g.fillStyle = '#0000000d'; for (let i = y; i < y + h; i += 3) g.fillRect(x, i, w, 1); g.strokeStyle = '#0003'; g.lineWidth = 2; g.strokeRect(x, y, w, h); g.setLineDash([5, 4]); g.strokeStyle = '#fff5'; g.lineWidth = 1; g.strokeRect(x + 5, y + 5, w - 10, h - 10); g.setLineDash([]); };
  cut(0, 0, W, V, 6); const l = g.createLinearGradient(0, 0, W, V); l.addColorStop(0, '#0a162058'); l.addColorStop(.5, '#0a162030'); l.addColorStop(1, '#0a162090'); g.fillStyle = l; g.fillRect(0, 0, W, V);
}
function makeBoard(map, ins) {
  bkey = map + ':' + ins; const M = K.MAPS[map], m = 40, c = board = sheet((B + m * 2) * dpr, (B + m * 2) * dpr), g = c.getContext('2d'), u = B / 1000, r = rnd(31 + map), a = ins * u, z = B - a * 2, ice = map === 1; g.scale(dpr, dpr); g.translate(m, m);
  g.shadowColor = '#0009'; g.shadowBlur = 24; g.shadowOffsetY = 16 * dpr; g.fillStyle = ice ? '#5c8fa8' : '#7a4a1c'; g.beginPath(); g.roundRect(a - 5, a - 3, z + 10, z + 14, 7); g.fill(); g.shadowColor = 'transparent';
  g.save(); g.beginPath(); g.roundRect(a - 5, a - 5, z + 10, z + 10, 6); g.clip(); const l = g.createLinearGradient(0, 0, B, B); ice ? (l.addColorStop(0, '#e4f6fb'), l.addColorStop(1, '#9fd0e2')) : (l.addColorStop(0, '#f0c67c'), l.addColorStop(1, '#d59c4c')); g.fillStyle = l; g.fillRect(-9, -9, B + 18, B + 18);
  if (ice) { g.strokeStyle = '#ffffffa0'; for (let i = 0; i < 26; i++) { let x = r() * B, y = r() * B; g.lineWidth = .6 + r(); g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 4; j++) g.lineTo(x += (r() - .4) * 60, y += (r() - .5) * 50); g.stroke(); } }
  else for (let i = 0; i < 90; i++) { const x = r() * B; g.strokeStyle = r() < .5 ? '#a8692418' : '#fff0c820'; g.lineWidth = 1 + r() * 3; g.beginPath(); g.moveTo(x, -6); g.bezierCurveTo(x + r() * 22 - 11, B * .3, x + r() * 22 - 11, B * .7, x + r() * 12 - 6, B + 6); g.stroke(); }
  g.fillStyle = '#ffffff50'; g.fillRect(a - 5, a - 5, z + 10, 2); g.restore();
  g.save(); g.beginPath(); g.rect(a, a, z, z); g.clip(); g.strokeStyle = ice ? '#2a5f7a' : '#3a2410'; g.lineWidth = Math.max(1, B / 420); g.beginPath(); for (let i = 0; i < 13; i++) { const q = (44 + 76 * i) * u; g.moveTo(44 * u, q); g.lineTo(956 * u, q); g.moveTo(q, 44 * u); g.lineTo(q, 956 * u); } g.stroke(); g.fillStyle = g.strokeStyle; for (const i of [3, 6, 9]) for (const j of [3, 6, 9]) { g.beginPath(); g.arc((44 + 76 * i) * u, (44 + 76 * j) * u, B / 115, 0, 7); g.fill(); } g.restore();
  if (M.hole) { const [x, y, q] = M.hole.map(v => v * u), h = g.createRadialGradient(x, y + q * .25, q * .2, x, y, q); h.addColorStop(0, '#050302'); h.addColorStop(.85, '#1c0f06'); h.addColorStop(1, '#4a2a10'); g.fillStyle = h; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); g.lineWidth = 3; g.strokeStyle = '#ffe2a0a0'; g.beginPath(); g.arc(x, y + 1, q, .3, 2.84); g.stroke(); }
  if (M.pegs) for (const p of M.pegs) { const [x, y, q] = p.map(v => v * u); g.fillStyle = '#0005'; g.beginPath(); g.arc(x + 3, y + 5, q * 1.05, 0, 7); g.fill(); const h = g.createRadialGradient(x - q * .3, y - q * .4, 1, x, y, q); h.addColorStop(0, '#ff9a80'); h.addColorStop(.5, '#b5342b'); h.addColorStop(1, '#6a1712'); g.fillStyle = h; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); g.strokeStyle = '#ffd6a0'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, q * .55, 0, 7); g.stroke(); }
}
function makeDol() { const q = K.R * B / 1000 * dpr; dol = [0, 1].map(w => { const c = sheet(q * 2 + 2, q * 2 + 2), g = c.getContext('2d'), o = q + 1, h = g.createRadialGradient(o - q * .35, o - q * .42, q * .05, o, o, q); (w ? [[0, '#fff'], [.5, '#f5f0e4'], [.85, '#d8cfba'], [1, '#a99d84']] : [[0, '#a4a9b2'], [.22, '#4a4d54'], [.6, '#1d1f23'], [1, '#050506']]).forEach(a => h.addColorStop(...a)); g.fillStyle = h; g.beginPath(); g.arc(o, o, q, 0, 7); g.fill(); if (w) { g.strokeStyle = '#cfc4aa70'; g.lineWidth = 1; for (let i = -2; i < 3; i++) { g.beginPath(); g.arc(o, o + q * 2.4 + i * q * .4, q * 2.6, 4.4, 5.02); g.stroke(); } } return c; }); }
const flip = () => mode === 'net' && me === 1, sx = (x, y) => { const f = flip(), u = B / 1000; return [X + (f ? 1000 - x : x) * u, Y + (f ? 1000 - y : y) * u]; }, bx = (px, py) => { const u = B / 1000, x = (px - X) / u, y = (py - Y) / u; return flip() ? [1000 - x, 1000 - y] : [x, y]; };
function stone(w, x, y, z, a) { const q = K.R * B / 1000 * z; cx.globalAlpha = a; cx.fillStyle = '#0006'; cx.beginPath(); cx.ellipse(x + q * .16, y + q * .26, q, q * .96, 0, 0, 7); cx.fill(); cx.drawImage(dol[w], x - q, y - q, q * 2, q * 2); cx.globalAlpha = 1; }
function mark(kind, used, x, y, q, w, t) { // 특별한 돌
  if (!kind) return; cx.save(); cx.translate(x, y); cx.lineCap = 'round';
  if (kind === 1) { const l = cx.createLinearGradient(-q, -q, q, q); l.addColorStop(0, w ? '#a9b6c4' : '#f2f6fa'); l.addColorStop(.45, w ? '#5f6d7c' : '#8d99a6'); l.addColorStop(1, w ? '#36414d' : '#4c5763'); cx.strokeStyle = l; cx.lineWidth = q * .26; cx.beginPath(); cx.arc(0, 0, q * .83, 0, 7); cx.stroke(); cx.fillStyle = '#2c343c'; for (let i = 0; i < 6; i++) { cx.beginPath(); cx.arc(Math.cos(i * 1.047) * q * .83, Math.sin(i * 1.047) * q * .83, q * .075, 0, 7); cx.fill(); } }
  if (kind === 2) { cx.globalAlpha = used ? .35 : 1; cx.fillStyle = '#d9271c'; cx.beginPath(); cx.arc(0, 0, q * .58, 0, 7); cx.fill(); cx.fillStyle = used ? '#5a1a14' : '#ffd23e'; cx.beginPath(); for (let i = 0; i < 16; i++) { const a = i * .3927, r = q * (i % 2 ? .2 : .46 + (used ? 0 : Math.sin(t / 160) * .05)); cx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } cx.fill(); }
  if (kind === 3) { cx.strokeStyle = w ? '#1f8a4c' : '#5fe08f'; cx.lineWidth = q * .15; for (const r of [.8, .5, .2]) { cx.beginPath(); cx.arc(0, 0, q * r, 0, 7); cx.stroke(); } }
  cx.restore();
}
function arrow(i, dx, dy, mine) { // 당긴 만큼
  const s = G.st[i]; if (!s || !s[5]) return; const f = flip() ? -1 : 1, p = Math.min(1, Math.sqrt(dx * dx + dy * dy) / K.VMAX), [x, y] = sx(s[1], s[2]), L = (dx * dx + dy * dy) / (2 * K.MAPS[G.map].mu), d = Math.sqrt(dx * dx + dy * dy) || 1, u = B / 1000, ex = dx / d * f, ey = dy / d * f, len = Math.min(L, 520) * u, q = K.R * u;
  cx.lineCap = 'round'; cx.strokeStyle = mine ? '#fff' : '#ffe08a'; cx.lineWidth = Math.max(3, q * .22); cx.setLineDash([1, q * .55]); cx.beginPath(); cx.moveTo(x + ex * q * 1.3, y + ey * q * 1.3); cx.lineTo(x + ex * (q * 1.3 + len), y + ey * (q * 1.3 + len)); cx.stroke(); cx.setLineDash([]);
  const c = `hsl(${120 - p * 120} 85% 50%)`; cx.lineWidth = q * .3; cx.strokeStyle = '#0007'; cx.beginPath(); cx.arc(x, y, q * 1.4, 0, 7); cx.stroke(); cx.strokeStyle = c; cx.beginPath(); cx.arc(x, y, q * 1.4, -1.571, -1.571 + p * 6.283); cx.stroke();
  if (mine) { cx.strokeStyle = '#fff9'; cx.lineWidth = q * .18; cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x - ex * p * 260 * u, y - ey * p * 260 * u); cx.stroke(); }
}
function paint(t) {
  cx.setTransform(dpr, 0, 0, dpr, 0, 0); if (!floor) makeFloor(); cx.drawImage(floor, 0, 0, W, V); if (!G && !X_ || mode === 'home' || mode === 'pre' || mode === 'seek') return;
  if (shakeT > t) cx.translate((Math.random() - .5) * 7, (Math.random() - .5) * 7);
  if (X_) { X_.paint(cx, t); return; }
  const ins = K.inset(G.n); if (bkey !== G.map + ':' + ins) makeBoard(G.map, ins);
  const low = falls.filter(f => !f.hole); low.forEach(f => dropped(f, t));
  if (flip()) { cx.save(); cx.translate(X + B / 2, Y + B / 2); cx.drawImage(board, -B / 2 - 40, -B / 2 - 40, B + 80, B + 80); cx.restore(); } else cx.drawImage(board, X - 40, Y - 40, B + 80, B + 80);
  falls.filter(f => f.hole).forEach(f => dropped(f, t)); falls = falls.filter(f => t - f.t < 700);
  const my = canShoot(); G.st.forEach((s, i) => { if (!s[5]) return; const [x, y] = sx(s[1], s[2]); if (my && s[0] === turn() && !aim) { cx.strokeStyle = i === sel ? '#d9271c' : `rgba(255,255,255,${.55 + .4 * Math.sin(t / 230)})`; cx.lineWidth = i === sel ? 4 : 3; cx.beginPath(); cx.arc(x, y, K.R * B / 1000 * 1.22, 0, 7); cx.stroke(); } const q0 = K.R * B / 1000, v = G.mv ? Math.sqrt(s[3] * s[3] + s[4] * s[4]) : 0; if (v > 420) trail.push({ x, y, t, w: s[0], z: q0 * Math.min(1, v / 1500) }); if (!i) { trail = trail.filter(f => t - f.t < 200); trail.forEach(f => { cx.globalAlpha = .3 * (1 - (t - f.t) / 200); cx.fillStyle = f.w ? '#fffbe8' : '#2a2c31'; cx.beginPath(); cx.arc(f.x, f.y, f.z * (1 - (t - f.t) / 400), 0, 7); cx.fill(); }); cx.globalAlpha = 1; } stone(s[0], x, y, 1, 1); mark(s[6], s[7], x, y, q0, s[0], t); });
  if (aim && aim.v) arrow(aim.i, aim.v[0], aim.v[1], true); else if (oaim && !G.mv) arrow(oaim[0], oaim[1], oaim[2], false);
  fx = fx.filter(f => t - f.t < f.d); fx.forEach(f => { const a = (t - f.t) / f.d; if (f.p) { const s = (t - f.t) / 1000; cx.globalAlpha = 1 - a; cx.fillStyle = f.c; cx.beginPath(); cx.arc(f.x + f.vx * s, f.y + f.vy * s, f.z * (1 - a * .6), 0, 7); cx.fill(); cx.globalAlpha = 1; return; } if (f.b) { cx.globalAlpha = 1 - a; const h = cx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.z * (.35 + a * .75)); h.addColorStop(0, '#fff7c9'); h.addColorStop(.45, '#ffb52e'); h.addColorStop(1, '#d9271c00'); cx.fillStyle = h; cx.beginPath(); cx.arc(f.x, f.y, f.z * (.35 + a * .75), 0, 7); cx.fill(); cx.globalAlpha = 1; return; } cx.strokeStyle = `rgba(255,250,220,${1 - a})`; cx.lineWidth = 3 * (1 - a) + 1; for (let i = 0; i < 8; i++) { const c = Math.cos(i * .785 + f.r), s = Math.sin(i * .785 + f.r), r0 = f.z * (.3 + a * .5), r1 = f.z * (.5 + a); cx.beginPath(); cx.moveTo(f.x + c * r0, f.y + s * r0); cx.lineTo(f.x + c * r1, f.y + s * r1); cx.stroke(); } });
}
function dropped(f, t) { const a = (t - f.t) / 700, z_ = f.hole ? Math.max(.05, 1 - a * 1.1) : 1 - Math.min(a, .5) * .5; stone(f.w, f.x + f.vx * Math.min(a, .6) , f.y + f.vy * Math.min(a, .6), f.hole ? Math.max(.05, 1 - a * 1.1) : 1 - Math.min(a, .5) * .5, f.hole ? 1 - a : a < .6 ? 1 : 1 - (a - .6) * 2.5); if (a < .6) mark(f.k, f.u, f.x + f.vx * Math.min(a, .6), f.y + f.vy * Math.min(a, .6), K.R * B / 1000 * z_, f.w, t); }

/* ---------- 다른 게임에 빌려주는 것 ---------- */
const A = { get S() { return S; }, get me() { return me; }, get mode() { return mode; }, get host() { return host(); }, get dpr() { return dpr; }, get lv() { return pick.lv; }, tone, clack, buzz, note: (a, b, c) => note(a, b, c), bars: () => bars(), push: () => push(), say: g => Net.say({ g }), send: s => Net.say({ s }), shake: ms => { shakeT = performance.now() + ms; },
  area: () => W >= V ? { x: W * .2, y: 14, w: W * .6, h: V - 28 } : { x: 0, y: T0 + 84, w: W, h: V - T0 - B0 - 168 },
  side: () => { const y = $('#top').getBoundingClientRect().bottom + 14, x = W * .25, w = W * .47; return { x, w, bx: 12, by: y, bw: x - 24, bh: V - y - 14 }; },
  stoneOn: (c, w, x, y, r) => c.drawImage(dol[w], x - r, y - r, r * 2, r * 2),
  stone: (w, x, y, r) => { cx.fillStyle = '#0005'; cx.beginPath(); cx.arc(x + r * .12, y + r * .2, r, 0, 7); cx.fill(); cx.drawImage(dol[w], x - r, y - r, r * 2, r * 2); } };
/* ---------- 진행 ---------- */
const host = () => mode !== 'net' || Net.host, logOf = () => pend && S.log.length === pend.n ? S.log.concat([pend.sh]) : S.log, turn = () => X_ ? X_.turn() : (S.first + (G ? G.n : 0)) % 2;
const idle = () => X_ ? true : G && !G.mv && G.n >= logOf().length, canShoot = () => !X_ && S && S.ph === 'play' && k === S.k && !lost && !quit && idle() && K.result(G) < 0 && (mode === 'two' || turn() === me);
const names = w => mode === 'two' ? ['검은 돌', '흰 돌'][w] : w === me ? '나' : mode === 'bot' ? '컴퓨터' : '친구';
function fresh(ph) { return { k: Date.now() % 1e9, ph, game: pick.game, mv: [], map: Math.min(pick.maps[pick.game], mapsOf(pick.game).length - 1), f: [pick.f, pick.f], sc: [0, 0], first: Math.random() < .5 ? 0 : 1, log: [], w: -1, t: LIM }; }
function push() { if (mode === 'net' && host()) { Net.say({ S }); hold(); } bars(); view(); }
function begin() { S.ph = 'play'; S.log = []; S.mv = []; S.w = -1; S.k++; S.t = LIM; okMe = okOp = false; load(); push(); }
function load() {
  if (S.game) { k = S.k; G = null; pend = null; aim = oaim = null; X_ = GM[S.game]; if (mode === 'net') Net.say({ aim: null, s: null }); X_.start(A); const n = X_.intro(); if (n) note(n[0], n[1], 1300); return; }
  X_ = null; k = S.k; G = K.setup(S.map, S.f); pend = null; aim = oaim = null; sel = -1; falls = []; fx = []; acc = 0; left = LIM; endAt = 0; thinkAt = 0; note(`${S.sc[0] + S.sc[1] + 1}판`, turn() === me || mode === 'two' ? `${names(turn())} 먼저!` : `${names(turn())}부터 쳐요`, 1300); if (mode === 'net') Net.say({ aim: null, s: null }); }
function hit(sh) { // 내가 친다
  const n = S.log.length; if (host()) { S.log.push(sh); S.t = left = LIM; push(); } else { pend = { n, sh }; Net.say({ s: [S.k, n, ...sh], aim: null }); } if (mode === 'net') Net.say({ aim: null }); bars();
}
function note(a, b, ms) { const n = $('#note'); n.textContent = a; if (b) { const s = document.createElement('small'); s.textContent = b; n.append(s); } clearTimeout(noteT); noteT = setTimeout(() => { n.textContent = ''; }, ms); }
function ev(kind, a, b, c) {
  const t = performance.now(); if (kind === 'fall') { const s = G.st[a], [x, y] = sx(s[1], s[2]), f = flip() ? -1 : 1, u = B / 1000, d = Math.sqrt(s[3] ** 2 + s[4] ** 2) || 1, z = b ? 0 : Math.max(46, Math.min(90, d * .12)); let vx = s[3] / d * f * z, vy = s[4] / d * f * z; if (!b && d < 30) { vx = (s[1] < 500 ? -46 : 46) * f; vy = 0; } if (s[0] !== shooter) knocked++; for (let i = 0; i < 10; i++) fx.push({ p: 1, x, y, vx: (Math.random() - .5) * 220 + vx * 2, vy: (Math.random() - .5) * 220 + vy * 2, t, d: 420, z: 2 + Math.random() * 4, c: s[0] ? '#fff3d0' : '#4a4038' }); falls.push({ w: s[0], k: s[6], u: s[7], x, y, vx, vy, t, hole: b }); tone(300, .28, .3, 'sine', 70); setTimeout(() => tone(140, .1, .25, 'square', 60), 170); buzz(s[0] === me ? 60 : [20, 30, 20]); bars(); return; }
  if (kind === 'boom') { const s = G.st[a], [x, y] = sx(s[1], s[2]); fx.push({ b: 1, x, y, t, d: 420, z: K.BR * B / 1000 }); for (let i = 0; i < 26; i++) fx.push({ p: 1, x, y, vx: (Math.random() - .5) * 620, vy: (Math.random() - .5) * 620, t, d: 300 + Math.random() * 400, z: 2 + Math.random() * 5, c: ['#ffd23e', '#ff7a2e', '#fff'][i % 3] }); shakeT = t + 260; tone(120, .5, .5, 'sawtooth', 35); clack(2000); buzz([50, 30, 60]); return; }
  if (a < 25) return; clack(a); if (a > 250) { const [x, y] = sx(b, c); fx.push({ x, y, t, d: 260, z: 14 + a / 45, r: Math.random() * 6 }); } if (a > 1100) { shakeT = t + 120; buzz(15); }
}
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(20, (t - last) / 1000 || 0); last = t; try { tick(dt, t); } catch (e) { console.error(e); } paint(t);
}
function tick(dt, t) {
  if (X_ && S) { if (S.ph === 'play' && k === S.k && !lost && !quit) { const r = X_.tick(Math.min(dt, .1), t); if (host() && r >= 0) { if (!endAt) endAt = t + (X_ === GM[1] ? 60 : 900); else if (t > endAt) { endAt = 0; finish(r); } } } return; }
  if (!S || !G || S.ph === 'set') return; const L = logOf();
  if (k === S.k) {
    if (!G.mv && G.n < L.length) { const was = K.inset(G.n); shooter = L[G.n][0]; knocked = 0; K.shoot(G, L[G.n]); oaim = null; aim = null; sel = -1; acc = 0; if (L[G.n - 1][1] >= 0) tone(520, .05, .2, 'triangle'); if (K.inset(G.n) > was && G.n % 4 === 1) note('판이 줄어들어요!', '', 900); bars(); }
    if (G.mv) { const c_ = K.left(G); acc += Math.min(dt, 12) * (c_[0] && c_[1] ? 1 : .4); let n = 0; while (G.mv && acc >= K.DT) { K.step(G, n++ < 40 ? ev : null); acc -= K.DT; } if (!G.mv) { left = LIM; if (host()) S.t = LIM; if (knocked > 1 && K.result(G) < 0) { note(['', '', '두 개', '세 개', '네 개'][knocked] ? ['', '', '두 개', '세 개', '네 개'][knocked] + ' 한꺼번에!' : '싹쓸이!', '', 1000); [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, .12, .18, 'triangle'), i * 70)); } bars(); if (K.result(G) < 0 && canShoot() && mode !== 'two') tone(880, .09, .12, 'sine'); } }
  }
  if (S.ph !== 'play' || quit || lost) return;
  if (idle()) {
    const r = K.result(G);
    if (host()) {
      if (r >= 0) { if (!endAt) endAt = t + 700; else if (t > endAt) finish(r); return; }
      if (mode !== 'two') { left -= dt; const s = Math.max(0, Math.ceil(left)); if (s !== S.t && left > -3) { S.t = s; if (mode === 'net') Net.say({ S }); bars(); if (s <= 5 && s && turn() === me) tone(1200, .05, .15, 'square'); } if (left < (turn() === me || mode === 'bot' ? 0 : -2.5)) { S.log.push([turn(), -1, 0, 0]); note('시간 끝!', '', 700); S.t = left = LIM; push(); return; } }
      if (mode === 'bot' && turn() === 1) { if (!thinkAt) { thinkAt = t + 900; const sh = K.think(G, 1, pick.lv, [40, 120, 260][pick.lv]); thinkAt = t + 700; frame.sh = sh; } oaim = [frame.sh[1], frame.sh[2] * Math.min(1, 1 - (thinkAt - t) / 700 || 0), frame.sh[3] * Math.min(1, 1 - (thinkAt - t) / 700 || 0)]; if (t > thinkAt + 200) { thinkAt = 0; hit(frame.sh); } }
    }
  }
}
function finish(r) { S.w = r; if (r < 2) S.sc[r]++; S.ph = X_ && X_.coop || r < 2 && S.sc[r] >= need() ? 'end' : 'rend'; push(); const key = S.k; if (S.ph === 'rend') setTimeout(() => { if (S && S.k === key && S.ph === 'rend') { S.first = r < 2 ? 1 - r : 1 - S.first; begin(); } }, X_ ? X_.rest : 3600); }

/* ---------- 두 폰 ---------- */
function clean(x) { // 상대가 보낸 것은 모양을 확인하고 쓴다
  if (!x || typeof x !== 'object' || !int(x.k, 0, 2e9) || !['set', 'play', 'rend', 'end'].includes(x.ph) || !int(x.game, 0, NG - 1) || !int(x.map, 0, mapsOf(x.game).length - 1) || !Array.isArray(x.f) || !Array.isArray(x.sc) || !Array.isArray(x.log)) return null;
  return { k: x.k, ph: x.ph, game: x.game, mv: (Array.isArray(x.mv) ? x.mv : []).slice(0, 1200).filter(v => int(v, -1, 2e7)), map: x.map, f: [0, 1].map(i => int(x.f[i], 0, 3) ? x.f[i] : 0), sc: [0, 1].map(i => int(x.sc[i], 0, 9) ? x.sc[i] : 0), first: x.first === 1 ? 1 : 0, w: int(x.w, -1, 2) ? x.w : -1, t: int(x.t, 0, 99) ? x.t : LIM, log: x.log.slice(0, 200).map(shot).filter(Boolean) };
}
const shot = a => Array.isArray(a) && int(a[0], 0, 1) && int(a[1], -1, 13) ? [a[0], a[1], ...K.clampV(a[2], a[3])] : null;
let held = null;
function got() {
  const p = Net.mate; if (!p) return; if (lost) { lost = false; view(); }
  if (emo === null) emo = Array.isArray(p.em) ? p.em[0] : 0;
  if (Array.isArray(p.em) && p.em[0] !== emo && int(p.em[1], 0, SAYS.length - 1)) { bubble(p.em[1], false); emo = p.em[0]; }
  if (Net.host) {
    if (S.ph === 'set' || S.ph === 'end') { const f = int(p.f, 0, 3) ? p.f : 0, ok = p.ok === S.k; if (f !== S.f[1] || ok !== okOp) { S.f[1] = f; okOp = ok; if (okMe && okOp) return go(); push(); } }
    const s = p.s; if (X_) { if (S.ph === 'play' && k === S.k) X_.hear(p); } else if (S.ph === 'play' && Array.isArray(s) && s[0] === S.k && s[1] === S.log.length && (S.first + s[1]) % 2 === 1) { const q = shot(s.slice(2)); if (q && q[0] === 1) { S.log.push(q); left = S.t = LIM; push(); } }
  } else if (p.S !== held) { held = p.S; const n = clean(p.S); if (n) take(n); }
  if (X_ && !Net.host && S && S.ph === 'play' && k === S.k) X_.hear(p);
  oaim = !X_ && S && Array.isArray(p.aim) && int(p.aim[0], 0, 13) && G && G.st[p.aim[0]][0] === 1 - me ? [p.aim[0], ...K.clampV(p.aim[1], p.aim[2])] : null;
}
let wait = 0;
function take(n) { // 손님: 방장의 기록을 따라간다. 아직 돌이 구르는 중이면 끝까지 보고 넘어간다
  clearTimeout(wait); if (S && G && n.k !== k && G.mv && n.ph === 'play') { wait = setTimeout(() => take(n), 200); return; }
  const o = S; S = n; if (S.game && S.ph !== 'set' && (X_ ? X_ === GM[S.game] || S.k !== k : true)) { if (S.k !== k) load(); else if (X_ && X_.sync) X_.sync(); if (S.ph === 'play' && (!o || o.ph !== 'play')) okMe = false; hold(); bars(); view(); return; }
  let bad = false; if (pend && (S.k !== k || S.log.length > pend.n)) { bad = S.k === k && String(S.log[pend.n]) !== String(pend.sh); pend = null; }
  if (S.ph !== 'set' && S.k !== k) load(); if (X_) { hold(); bars(); view(); return; } if (S.ph !== 'set' && S.k === k && (bad || G.n > logOf().length)) { load(); while (G.n < S.log.length) { K.shoot(G, S.log[G.n]); K.run(G); } }
  if (G && S.log.length - G.n > 2) while (G.n < S.log.length - 1) { if (G.mv) K.run(G); K.shoot(G, S.log[G.n]); K.run(G); }
  if (S.ph === 'play' && (!o || o.ph !== 'play')) okMe = false; hold(); bars(); view();
}
function go() { if (S.ph === 'end') { S.sc = [0, 0]; S.first = 1 - S.first; } begin(); }
Net.on = what => {
  if (what === 'here' || what === 'ready') { if (what === 'ready' && Net.ready === 'ok') { back(); if (mode === 'home' && Net.hash()) enter(); } if (mode === 'home' || mode === 'seek') view(); return; }
  if (what === 'full') { mode = 'seek'; view(); return; }
  if (what === 'match') { mode = 'net'; me = Net.host ? 0 : 1; lost = false; quit = false; G = X_ = null; k = -1; okMe = okOp = false; emo = 0; held = null; S = Net.host ? fresh('set') : null; Net.say({ f: pick.f, ok: null, s: null, em: null }); wakeUp(); push(); tone(660, .12, .2); setTimeout(() => tone(990, .18, .2), 120); return; }
  if (mode !== 'net') return;
  if (what === 'got' || what === 'back') return got(); if (what === 'gone') { lost = true; aim = null; } if (what === 'left') { lost = 'left'; aim = null; } view();
};
const enter = () => { mode = 'seek'; S = G = X_ = null; Net.seek(Net.hash()); bars(); view(); }, unhash = () => { if (location.hash) history.replaceState(null, '', location.pathname + location.search); };
async function invite() { const url = Net.link(); try { if (navigator.share) { await navigator.share({ title: '한판 하자!', url }); return; } } catch (e) { if (e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(url); copied = '링크를 복사했어요. 카톡에 붙여 넣으세요!'; } catch (e) { copied = url; } view(); }
const qr = () => { const q = qrcode(0, 'M'); q.addData(Net.link()); q.make(); return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); };
let copied = '', tried = false;
function back() { if (tried) return; tried = true; let o = null; try { o = JSON.parse(sessionStorage.getItem(KEY)); } catch (e) {} if (!o || !o.vs || !o.code || Net.hash() && Net.hash() !== o.code || Date.now() - o.t > 6e5 || mode !== 'home') return; mode = 'net'; me = o.host ? 0 : 1; emo = null; lost = true; S = o.host ? clean(o.S) : null; Net.resume(o); if (S) { if (S.ph === 'play' || S.ph === 'rend') { const s = S; load(); while (G && G.n < s.log.length) { K.shoot(G, s.log[G.n]); K.run(G); } if (S.ph === 'rend') { S.first = 1 - S.first; begin(); } else if (S.game === 2) begin(); } push(); } view(); bars(); }
let wl = null; const wakeUp = async () => { try { wl = await navigator.wakeLock.request('screen'); } catch (e) {} }; document.addEventListener('visibilitychange', () => { if (!document.hidden && mode === 'net') wakeUp(); });

/* ---------- 창과 막대 ---------- */
const SAYS = ['좋아!', '으악!', '아깝다', '잘한다'];
const put = (el, h) => { if (el._h !== h) { el._h = h; el.innerHTML = h; } }, bt = (a, t, c, x) => `<button class="bt ${c || ''}" data-a="${a}" ${x || ''}>${t}</button>`;
function bubble(i, mine) { document.querySelectorAll('.say').forEach(e => e.remove()); const d = document.createElement('div'); d.className = 'say ' + (mine ? 'b' : 't'); d.textContent = SAYS[i]; document.body.append(d); tone(mine ? 600 : 760, .08, .12); setTimeout(() => d.remove(), 1800); }
function bars() {
  const T = $('#top'), D = $('#bot'); if (!S || !G && !X_ || S.ph === 'set') { put(T, ''); put(D, ''); return; } if (X_) { const x = X_, tn = S.ph === 'play' ? x.turn() : -1, wide = W >= V, pl = (w, tm) => `<div class="pl ${tn === w || tn < 0 ? 'on' : ''}"><span class="dol k${w}">${x.num ? S.sc[w] : ''}</span><span><b>${names(w)}${x.need === 2 ? `<span class="win">${[0, 1].map(i => `<i class="${S.sc[w] > i ? 'y' : ''}"></i>`).join('')}</span>` : ''}</b><small>${x.sub(w)}</small></span>${x.clock && (tn === w || tn < 0 && tm) && mode !== 'two' || x === GM[2] && tm ? `<span class="tm ${S.t <= 5 ? 'h' : ''}">${S.t}</span>` : ''}</div>`, b = mode === 'two' ? 0 : me; put(T, pl(1 - b, true)); put(D, pl(b) + (S.ph === 'play' && !lost && x.bar ? x.bar() : '') + (mode === 'net' ? '<button class="ic" data-a="talk">말</button>' : '') + '<button class="ic" data-a="menu" aria-label="메뉴">≡</button>'); return; }
  const c = K.left(G), tn = S.ph === 'play' && K.result(G) < 0 && !G.mv ? turn() : -1;
  const pl = w => `<div class="pl ${tn === w ? 'on' : ''}"><span class="dol k${w}">${c[w]}</span><span><b>${names(w)}<span class="win">${[0, 1].map(i => `<i class="${S.sc[w] > i ? 'y' : ''}"></i>`).join('')}</span></b><small>${tn === w ? (w === me || mode === 'two' ? ['돌을 당겼다 놓아요', '무쇠돌: 묵직해요', G.st[sel] && G.st[sel][7] ? '다 쓴 폭탄돌' : '폭탄돌: 부딪히면 펑!', '용수철돌: 통통!'][G.st[sel] ? G.st[sel][6] : 0] : '치는 중') : `돌 ${c[w]}개`}</small></span>${tn === w && mode !== 'two' ? `<span class="tm ${S.t <= 5 ? 'h' : ''}">${S.t}</span>` : ''}</div>`;
  const b = mode === 'two' ? 0 : me; put(T, pl(1 - b)); put(D, pl(b) + (mode === 'net' ? `<button class="ic" data-a="talk">말</button>` : '') + `<button class="ic" data-a="menu" aria-label="메뉴">≡</button>`);
}
const mini = (i, map) => { const M = K.MAPS[i]; return `<svg viewBox="0 0 100 100" aria-hidden="true">${map ? `<rect width="100" height="100" rx="6" fill="${i === 1 ? '#bfe4f0' : '#e2ae62'}"/><path d="M20 4V96M40 4V96M60 4V96M80 4V96M4 20H96M4 40H96M4 60H96M4 80H96" stroke="${i === 1 ? '#5a93ab' : '#8a5a24'}" stroke-width="2"/>${M.hole ? '<circle cx="50" cy="50" r="17" fill="#1c0f06"/>' : ''}${M.pegs ? M.pegs.map(p => `<circle cx="${p[0] / 10}" cy="${p[1] / 10}" r="8" fill="#b5342b"/>`).join('') : ''}` : K.FORMS[i].p.map(p => `<circle cx="${p[0] / 10}" cy="${(p[1] - 560) / 4.4}" r="6.5" fill="currentColor"/>`).join('')}</svg>`; };
const pickG = (on, cur) => `<div class="pick g" ${on ? '' : 'data-off'}>${Array.from({ length: NG }, (_, i) => i).map(i => `<button class="${cur === i ? 'on' : ''}" data-a="${on ? 'game' : ''}" data-i="${i}">${i ? GM[i].icon : mini(0, 1).replace('</svg>', '<circle cx="34" cy="66" r="13" fill="#222429"/><circle cx="66" cy="34" r="13" fill="#f7f2e6"/></svg>')}${nameOf(i)}</button>`).join('')}</div>`;
const pickMap = on => { const g = on ? pick.game : S.game, L = mapsOf(g), c = Math.min(on ? pick.maps[g] : S.map, L.length - 1); return `<p class="lb">${on ? '판' : '게임과 판 (친구가 골라요)'}</p>${on ? '' : pickG(false, g)}<div class="pick" ${on ? '' : 'data-off'}>${L.map((m, i) => `<button class="${c === i ? 'on' : ''}" data-a="${on ? 'map' : ''}" data-i="${i}">${m.svg || mini(i, 1)}${m.name}</button>`).join('')}</div><p class="sm">${L[c].text}</p>`; }, pickF = () => (mode === 'net' ? S.game : pick.game) ? '' : `<p class="lb">돌 놓는 모양</p><div class="pick">${K.FORMS.map((m, i) => `<button class="${pick.f === i ? 'on' : ''}" data-a="form" data-i="${i}">${mini(i)}${m.name}</button>`).join('')}</div>`;
const howG = () => X_ && S ? GM.indexOf(X_) : mode === 'net' && S && !G ? S.game : mode === 'home' || mode === 'pre' ? pick.game : 0;
const HOW0 = `<p>내 돌을 손가락으로 <b>당겼다 놓으면</b> 반대쪽으로 날아가요. 많이 당길수록 세요. 옆이 좁으면 돌을 톡 고른 뒤 빈 곳에서 당겨도 돼요.</p><p>상대 돌을 모두 판 밖으로 떨어뜨리면 이겨요. 내 돌도 떨어지니 조심!</p><p><b>무쇠돌</b>은 무거워서 잘 안 밀려요. <b>폭탄돌</b>은 세게 부딪히면 한 번 펑 터져 둘레를 날려요. <b>용수철돌</b>은 더 세게 튕겨요.</p><p>한 번씩 번갈아 치고, 두 판을 먼저 이기면 승리예요. 오래 끌면 판이 점점 줄어들어요.</p>`;
const TAG = ['돌을 튕겨 떨어뜨려요', '쉴 새 없이 치고 막기', '달리며 땅을 넓혀요', '다섯 개를 먼저!', '던지고 잡고 업고', '그리고 맞히고', '바람을 읽고 펑!', '이어서 터뜨리는 싸움', '한 명은 길잡이', '숨기고 찾아내기'], iconOf = i => i ? GM[i].icon : mini(0, 1).replace('</svg>', '<circle cx="34" cy="66" r="13" fill="#222429"/><circle cx="66" cy="34" r="13" fill="#f7f2e6"/></svg>'), team = i => i && GM[i].coop;
let one = false; let menuOn = false, talkOn = false, howOn = false;
function view() {
  document.body.classList.toggle('h', mode === 'home' && !howOn && !one); let h = '', dim = true; const r = Net.ready;
  if (howOn) h = `<div class="box"><h2>${nameOf(howG())}</h2>${howG() ? GM[howG()].how : HOW0}${bt('howx', '알겠어요')}</div>`;
  else if (mode === 'home' && !one) { dim = false; h = `<div class="home"><h1>친구랑 한판</h1><div class="cards">${Array.from({ length: NG }, (_, i) => `<button data-a="game" data-i="${i}">${iconOf(i)}<span><b>${nameOf(i)}</b><small>${TAG[i]}</small>${team(i) ? '<i>둘이 한편</i>' : ''}</span></button>`).join('')}</div></div>`; }
  else if (mode === 'home') { h = `<div class="box gm"><div class="l"><div class="top">${iconOf(pick.game)}<h2>${nameOf(pick.game)}</h2></div><div class="hw">${howG() ? GM[howG()].how : HOW0}</div></div><div class="l">${r === 'ok' ? bt('seek', '친구 부르기', 'r') + '<p class="sm">링크를 보내면 친구는 누르기만 하면 돼요</p>' : r === 'wait' ? bt('', '연결 준비 중…', 'r', 'disabled') : '<p class="sm"><b>지금은 다른 폰과 이을 수 없어요.</b><br>크롬이나 사파리로 열어 보세요.</p>'}${GM[pick.game] && GM[pick.game].only ? '<p class="sm">둘이 폰 하나씩 들고 해야 재미있는 게임이에요</p>' : GM[pick.game] && GM[pick.game].no2 ? bt('bot', '컴퓨터와 연습') : `<div class="two">${bt('bot', '컴퓨터와 연습')}${bt('two', '한 폰으로 둘이')}</div>`}${bt('list', '다른 게임 고르기', 'w')}</div></div>`; }
  else if (mode === 'seek') h = `<div class="box">${Net.bad === 'full' ? '<h2>자리가 없어요</h2><p>이 방에서는 벌써 두 명이 하고 있어요.</p>' : Net.host ? `<h2>친구를 불러요</h2>${bt('invite', '초대 링크 보내기', 'r')}${copied ? `<p class="sm" style="user-select:text;-webkit-user-select:text;word-break:break-all"><b>${copied}</b></p>` : ''}<p class="sm">옆에 있으면 친구 폰 카메라로 비춰도 돼요</p><div class="qr">${qr()}</div><p class="dots"><i></i><i></i><i></i></p><p class="sm">${Net.net ? '친구가 들어오면 바로 시작돼요. 이 화면을 켜 두세요.' : '방을 여는 중이에요'}</p>` : `<h2>${Net.wait() > 5 ? '친구를 기다려요' : '친구 방에 들어가요'}</h2><p class="dots"><i></i><i></i><i></i></p><p>${Net.net && Net.wait() > 5 ? '친구 폰에 <b>게임 화면이 켜져 있어야</b> 이어져요.<br>친구가 카톡을 보고 있다면 게임으로 돌아오라고 해 주세요.' : Net.net ? '친구 폰과 잇는 중이에요.' : '들어가는 길을 여는 중이에요.'}</p>`}${Net.bad !== 'full' && Net.wait() > 9 && !Net.net ? '<p class="sm"><b>연결이 잘 안 돼요.</b> 와이파이를 끄고 데이터로 해 보세요.</p>' : ''}${Net.bad !== 'full' && Net.wait() > 5 ? `<p class="sm">${Net.diag()}</p>` : ''}${bt('home', '그만두기', 'w')}</div>`;
  else if (mode === 'pre') h = `<div class="box"><h2>${nameOf(pick.game)}</h2>${pickMap(true)}${pickF()}${pre === 'bot' ? `<p class="lb">컴퓨터 실력</p><div class="pick" style="grid-template-columns:repeat(3,1fr)">${['살살', '보통', '고수'].map((t, i) => `<button class="${pick.lv === i ? 'on' : ''}" data-a="lv" data-i="${i}">${t}</button>`).join('')}</div>` : ''}${bt('start', '시작!', 'r')}${bt('home', '뒤로', 'w')}</div>`;
  else if (lost === 'left') h = `<div class="box"><h2>친구가 나갔어요</h2>${bt('seek', '새 방 만들기', 'r')}${bt('home', '처음으로', 'w')}</div>`;
  else if (lost) h = `<div class="box"><h2>친구를 기다려요</h2><p class="dots"><i></i><i></i><i></i></p><p>친구 폰 화면이 꺼졌거나 연결이 느려요. 돌아오면 이어서 해요.</p>${bt('home', '그만두기', 'w')}</div>`;
  else if (mode === 'net' && !S) h = `<div class="box"><h2>친구를 만났어요!</h2><p class="dots"><i></i><i></i><i></i></p></div>`;
  else if (S.ph === 'set') h = `<div class="box"><h2>친구를 만났어요!</h2><p class="pair"><span class="dol k${me}"></span>내 돌은 ${me ? '흰 돌' : '검은 돌'}</p>${Net.host ? pickG(true, pick.game) : ''}${pickMap(Net.host)}${pickF()}${okMe ? bt('', '친구를 기다리는 중…', 'r', 'disabled') : bt('ok', '준비 끝!', 'r')}${Net.host && okOp && !okMe ? '<p class="sm"><b>친구는 준비됐어요</b></p>' : ''}${bt('home', '나가기', 'w')}</div>`;
  else if ((S.ph === 'end' || S.ph === 'rend') && (G || X_) && idle()) {
    const w = S.w, t = w === 2 ? '비겼어요' : mode === 'two' ? `${names(w)} 승리!` : w === me ? '이겼어요!' : '졌어요'; if (seen !== S.k + S.ph) { seen = S.k + S.ph; const up = w === me || mode === 'two' || X_ && X_.coop; [0, 1, 2].forEach(i => setTimeout(() => tone(up ? [523, 659, 784][i] : [440, 370, 294][i], .22, .2, 'triangle'), i * 140)); }
    if (S.ph === 'rend') { dim = false; note(X_ && X_.win && mode !== 'two' && w < 2 ? X_.win(w === me) : t, `${S.sc[mode === 'two' ? 0 : me]} : ${S.sc[mode === 'two' ? 1 : 1 - me]}${X_ === GM[1] ? '' : '  다음 판으로!'}`, (X_ ? X_.rest : 3600) - 500); }
    else h = `<div class="box">${X_ && X_.coop ? `<h2>${X_.result()[0]}</h2><p>${X_.result()[1]}</p>` : `<h2>${mode === 'two' ? t : w === me ? '최종 승리!' : '아쉽게 졌어요'}</h2><p class="pair"><span class="dol k0">${S.sc[0]}</span>:<span class="dol k1">${S.sc[1]}</span></p>`}${mode === 'net' && !Net.host ? pickMap(false) : pickG(true, pick.game) + pickMap(true)}${pickF()}${okMe ? bt('', '친구를 기다리는 중…', 'r', 'disabled') : bt('ok', '한 번 더!', 'r')}${bt('home', '처음으로', 'w')}</div>`;
  }
  if (!h && talkOn) h = `<div class="box"><h2>한마디</h2><div class="two">${SAYS.map((s, i) => bt('say', s, 'w', `data-i="${i}"`)).join('')}</div>${bt('close', '닫기')}</div>`;
  if (!h && menuOn) h = `<div class="box"><h2>잠깐!</h2>${mode === 'net' && Net.ms ? `<p class="sm">친구 폰까지 오가는 데 <b>${(Net.ms / 1000).toFixed(2)}초</b> · ${Net.relay ? '돌아서 이어짐(느릴 수 있어요)' : '바로 이어짐'}</p>` : ''}${bt('close', '계속하기', 'r')}${bt('mute', mute ? '소리 켜기' : '소리 끄기')}${bt('how', '노는 방법')}${bt('home', '그만두고 처음으로', 'w')}</div>`;
  put(ov, h); ov.className = h && dim ? 'dim' : '';
}
setInterval(() => { if (S && (S.ph === 'end' || S.ph === 'rend') && seen !== S.k + S.ph && idle()) { view(); bars(); } if (mode === 'net') hold(); }, 250);
let pre = 'bot';
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; wake(); const a = b.dataset.a, i = +b.dataset.i; if (!a) return; tone(700, .04, .1, 'triangle');
  if (a === 'how') howOn = true; if (a === 'howx') howOn = false; if (a === 'mute') mute = !mute; if (a === 'menu') menuOn = true; if (a === 'talk') talkOn = true; if (a === 'close') menuOn = talkOn = false;
  if (a === 'say') { talkOn = false; bubble(i, true); Net.say({ em: [Date.now() % 1e6, i] }); }
  if (a === 'x' && X_ && X_.act) X_.act(b.dataset.x);
  if (a === 'list') one = false; if (a === 'game') { pick.game = i; if (mode === 'home') one = true; keep(); if (S && mode === 'net' && Net.host) { setGame(); push(); } }
  if (a === 'home') { if (mode === 'net' || mode === 'seek') Net.reset(); unhash(); one = mode === 'pre'; mode = 'home'; S = G = X_ = null; k = -1; lost = menuOn = talkOn = false; hold(); demo(); bars(); }
  if (a === 'seek') { mode = 'seek'; S = G = X_ = null; lost = false; copied = ''; unhash(); bars(); Net.seek(); }
  if (a === 'invite') invite();
  if (a === 'bot' || a === 'two') { pre = a; mode = 'pre'; }
  if (a === 'map') { pick.maps[pick.game] = i; keep(); if (S && mode === 'net' && Net.host) { S.map = i; push(); } } if (a === 'lv') { pick.lv = i; keep(); }
  if (a === 'form') { pick.f = i; keep(); if (mode === 'net') { if (Net.host) { S.f[0] = i; push(); } else Net.say({ f: i }); } }
  if (a === 'start') { mode = pre; me = 0; S = fresh('play'); S.f = [pick.f, pre === 'two' ? pick.f : Math.random() * 4 | 0]; okMe = false; begin(); }
  if (a === 'ok') { if (mode !== 'net') { setGame(); S.f = [pick.f, mode === 'two' ? pick.f : Math.random() * 4 | 0]; go(); } else { okMe = true; if (Net.host) { setGame(); if (okOp) go(); } else Net.say({ ok: S.k, f: pick.f }); } }
  view();
});
/* ---------- 당겨서 치기 ---------- */
cv.addEventListener('pointerdown', e => {
  wake(); if (X_) { if (!ov._h && S && S.ph === 'play') { X_.down(e.pointerId, e.clientX, e.clientY); try { cv.setPointerCapture(e.pointerId); } catch (er) {} } return; }
  if (!canShoot() || ov._h) return; const [x, y] = bx(e.clientX, e.clientY); let at = -1, d = 78 * 78; G.st.forEach((s, i) => { const q = (s[1] - x) ** 2 + (s[2] - y) ** 2; if (s[5] && s[0] === turn() && q < d) { d = q; at = i; } }); if (at < 0) { const s = G.st[sel]; if (!s || !s[5] || s[0] !== turn()) return; at = sel; } sel = at; bars(); aim = { i: at, id: e.pointerId, x, y, v: null }; try { cv.setPointerCapture(e.pointerId); } catch (er) {} tone(420, .04, .1, 'triangle');
});
cv.addEventListener('pointermove', e => { if (X_) { if (S && S.ph === 'play') X_.move(e.pointerId, e.clientX, e.clientY); return; } if (!aim || e.pointerId !== aim.id) return; const [x, y] = bx(e.clientX, e.clientY), dx = aim.x - x, dy = aim.y - y, d = Math.sqrt(dx * dx + dy * dy), p = Math.min(1, d / 260); aim.v = d < 22 ? null : K.clampV(dx / d * p * K.VMAX, dy / d * p * K.VMAX); if (mode === 'net') Net.say({ aim: aim.v ? [aim.i, ...aim.v] : null }); });
addEventListener('keydown', e => { if (X_ && X_.key && S && S.ph === 'play' && !ov._h) X_.key(e.key); });
const up = (e, off) => { if (X_) { X_.up(e.pointerId); return; } if (!aim || e.pointerId !== aim.id) return; const a = aim; aim = null; if (mode === 'net') Net.say({ aim: null }); if (off || !a.v || !canShoot()) return; hit([turn(), a.i, a.v[0], a.v[1]]); };
cv.addEventListener('pointerup', e => up(e)); cv.addEventListener('pointercancel', e => up(e, true)); document.addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('touchmove', e => { if (!e.target.closest('#ov')) e.preventDefault(); }, { passive: false });
function demo() { G = K.setup(0, [2, 1]); [[3, 520, 470], [9, 470, 395], [0, 610, 640]].forEach(([i, x, y]) => { G.st[i][1] = x; G.st[i][2] = y; }); }
addEventListener('hashchange', () => { if (Net.hash() && mode !== 'net') enter(); }); addEventListener('resize', fit); fit(); demo(); view(); requestAnimationFrame(frame);
if (Net.ready !== 'wait') Net.on('ready'); // 화면 파일이 늦게 도착해 신호를 놓쳤을 때
if (/[?&]dev/.test(location.href)) window.__ak = { get S() { return S; }, get G() { return G; }, get me() { return me; }, get idle() { return idle(); }, get my() { return canShoot(); }, hit, sx: (x, y) => sx(x, y), get mode() { return mode; }, get X() { return X_; }, area: () => A.area() };
}
