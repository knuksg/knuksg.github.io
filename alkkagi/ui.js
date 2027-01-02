/* 화면과 진행. 방장(host)이 기록(S.log)을 가지고, 두 폰은 같은 기록을 각자 똑같이 돌려 본다 */
{
const $ = s => document.querySelector(s), cv = $('#cv'), cx = cv.getContext('2d'), ov = $('#ov'), KEY = 'hanpan-2', LIM = 25, NEED = 2;
/* 자리: 0·2 는 파랑 편, 1·3 은 빨강 편. 각자 하는 게임(solo)과 협동은 자리마다 따로다. me 는 내 편(각자면 내 자리), seat 는 내 자리 */
const int = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;
let mode = 'home', me = 0, seat = 0, gnS = {}, emS = {}, relS = {}, holdS = [], S = null, G = null, k = -1, lg = [], pend = null, pick = { map: 0, f: 0, lv: 1, game: 0, maps: [0, 0, 0, 0] }, X_ = null, aim = null, oaim = null, acc = 0, last = 0, fx = [], falls = [], shakeT = 0, paintDt = 0, left = LIM, seen = '', emo = 0, thinkAt = 0, endAt = 0, lost = false, quit = false, okMe = false, okOp = false, mute = false, noteT = 0;
try { Object.assign(pick, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) {}
const NG = window.GAMES.length; if (!Array.isArray(pick.maps)) pick.maps = []; pick.maps = Array.from({ length: NG }, (_, i) => int(pick.maps[i], 0, 3) ? pick.maps[i] : 0); if (!int(pick.game, 0, NG - 1)) pick.game = 0;
const GM = window.GAMES, mapsOf = g => g ? GM[g].maps : K.MAPS, need = () => X_ ? X_.need : NEED, nameOf = g => g ? GM[g].name : '알까기', setGame = () => { S.game = pick.game; S.map = Math.min(pick.maps[pick.game], mapsOf(pick.game).length - 1); stk(); };
const al = () => mode === 'bot' && !!X_ && !!X_.alone; /* 혼자 하는 퍼즐 */
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(pick)); } catch (e) {} };
const hold = () => { try { sessionStorage.setItem(KEY, JSON.stringify(mode === 'net' ? { id: Net.id, vs: Net.vs, host: Net.host, code: Net.code, S, t: Date.now() } : null)); } catch (e) {} };

/* ---------- 소리 ---------- */
let ac = null;
const wake = () => { try { ac = ac || new (window.AudioContext || webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); } catch (e) {} };
function tone(f, d, v, ty, f2) { if (!ac || mute) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = ty || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d); }
const clack = p => { const v = Math.min(.5, .04 + p / 3000); tone(2300 + Math.random() * 500, .045, v, 'triangle'); tone(900, .07, v * .8, 'square', 420); };
const buzz = n => { try { navigator.vibrate && navigator.vibrate(n); } catch (e) {} };

/* ---------- 그림 ---------- */
let sel = -1, T0 = 0, B0 = 0, W = 0, V = 0, B = 0, X = 0, Y = 0, dpr = 1, floor = null, board = null, bkey = '', dol = [];
const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647, sheet = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
function fit() {
  dpr = Math.min(3, devicePixelRatio || 1); W = innerWidth; V = innerHeight; cv.width = W * dpr; cv.height = V * dpr; const wide = W >= V, st = getComputedStyle(document.documentElement), pad = document.createElement('div'); pad.style.cssText = 'position:fixed;padding:env(safe-area-inset-top,0px) 0 env(safe-area-inset-bottom,0px)'; document.body.append(pad); const q = getComputedStyle(pad), t = parseFloat(q.paddingTop) || 0, b = parseFloat(q.paddingBottom) || 0; pad.remove(); T0 = t; B0 = b;
  B = wide ? Math.min(V * .82, W * .6) : Math.min(W - 52, V - t - b - 84 * 2 - 24); X = (W - B) / 2; Y = wide ? (V - B) / 2 : t + (V - t - b - B) / 2; floor = null; bkey = ''; makeDol();
}
function makeFloor(n) { // 게임마다 다른 배경
  floor = sheet(W * dpr, V * dpr); const g = floor.getContext('2d'), ok = ART.cover(g, n, 0, 0, floor.width, floor.height, '#cfe6ff'); floor.k = n + ok;
}
function makeBoard(map, ins) {
  const M = K.MAPS[map], m = 40, c = board = sheet((B + m * 2) * dpr, (B + m * 2) * dpr), g = c.getContext('2d'), u = B / 1000, a = ins * u, z = B - a * 2, ice = map === 1; g.scale(dpr, dpr); g.translate(m, m); const ok = ART.slab(g, a, a, z, ice ? 'ice' : 'wood', { e: 5, r: 7, d: dpr, x0: 0, y0: 0, z0: B });
  g.save(); g.beginPath(); g.rect(a, a, z, z); g.clip(); const P = []; for (let i = 0; i < 13; i++) { const q = (44 + 76 * i) * u; P.push([44 * u, q, 956 * u, q], [q, 44 * u, q, 956 * u]); } ART.lines(g, P, Math.max(1.2, B / 330), ice); g.fillStyle = ice ? '#5f9dc6' : '#a86f2c'; for (const i of [3, 6, 9]) for (const j of [3, 6, 9]) { g.beginPath(); g.arc((44 + 76 * i) * u, (44 + 76 * j) * u, B / 105, 0, 7); g.fill(); } g.restore();
  if (ins) { g.strokeStyle = '#ff5a3c'; g.lineWidth = 3; g.setLineDash([10, 7]); g.beginPath(); g.roundRect(a, a, z, z, 5); g.stroke(); g.setLineDash([]); }
  let ok2 = true; if (M.hole) { const [x, y, q] = M.hole.map(v => v * u); if (!ART.put(g, 'hole', x, y, q * 2.3)) { ok2 = false; g.fillStyle = '#120803'; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); } }
  if (M.pegs) for (const p of M.pegs) { const [x, y, q] = p.map(v => v * u); ART.shade(g, x + q * .25, y + q * .4, q * 1.5, q * 1.4, .7); if (!ART.put(g, 'bp', x, y, q * 2.06)) { ok2 = false; g.fillStyle = '#e0402a'; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); } } bkey = ok && ok2 ? map + ':' + ins : '';
}
function makeDol() {}
const flip = () => mode === 'net' && me === 1, sx = (x, y) => { const f = flip(), u = B / 1000; return [X + (f ? 1000 - x : x) * u, Y + (f ? 1000 - y : y) * u]; }, bx = (px, py) => { const u = B / 1000, x = (px - X) / u, y = (py - Y) / u; return flip() ? [1000 - x, 1000 - y] : [x, y]; };
function stone(w, x, y, z, a, lift) { ART.stone(cx, w, x, y, K.R * B / 1000 * z, a, lift); }
function arrow(i, dx, dy, mine) { // 당긴 만큼
  const s = G.st[i]; if (!s || !s[5]) return; const f = flip() ? -1 : 1, p = Math.min(1, Math.sqrt(dx * dx + dy * dy) / K.VMAX), [x, y] = sx(s[1], s[2]), L = (dx * dx + dy * dy) / (2 * K.MAPS[G.map].mu), d = Math.sqrt(dx * dx + dy * dy) || 1, u = B / 1000, ex = dx / d * f, ey = dy / d * f, q = K.R * u, len = Math.max(q * 1.2, Math.min(L, 520) * u), col = p < .45 ? '#4cc38a' : p < .8 ? '#ffb01f' : '#f4505a', t = performance.now();
  if (mine) { cx.strokeStyle = '#1d254780'; cx.lineWidth = q * .16; cx.lineCap = 'round'; cx.setLineDash([1, q * .42]); cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x - ex * p * 260 * u, y - ey * p * 260 * u); cx.stroke(); cx.setLineDash([]); ART.glow(cx, '#1d2547', x - ex * p * 260 * u, y - ey * p * 260 * u, q * .5); }
  cx.save(); cx.translate(x, y); cx.rotate(Math.atan2(ey, ex)); const a = q * 1.15, b = a + len, w0 = q * .2, w1 = q * (.34 + p * .2), hd = q * (.95 + p * .5), g = col; cx.beginPath(); cx.moveTo(a, -w0); cx.lineTo(b - hd, -w1); cx.lineTo(b - hd, -w1 * 2.1); cx.lineTo(b, 0); cx.lineTo(b - hd, w1 * 2.1); cx.lineTo(b - hd, w1); cx.lineTo(a, w0); cx.closePath(); cx.lineJoin = 'round'; cx.strokeStyle = '#fff'; cx.lineWidth = 6; cx.stroke(); cx.fillStyle = g; cx.fill(); cx.restore();
  const R = q * 1.42; cx.lineCap = 'round'; cx.lineWidth = q * .34; cx.strokeStyle = '#fff'; cx.beginPath(); cx.arc(x, y, R, 0, 7); cx.stroke(); cx.lineWidth = q * .22; cx.strokeStyle = col; cx.beginPath(); cx.arc(x, y, R, -1.571, -1.571 + p * 6.283); cx.stroke();
  if (mine && p > .2) { cx.textAlign = 'center'; cx.textBaseline = 'middle'; ART.txt(cx, Math.round(p * 100), x - ex * R * 1.9, y - ey * R * 1.9, q * .85 * (p > .95 ? 1.1 + .08 * Math.sin(t / 60) : 1), '#fff', col); cx.textBaseline = 'alphabetic'; }
}
const BG = ['bg0', 'bg1', 'bg0', 'bg3', 'sky', 'bg5', 'sea', 'sky', 'bg4', 'bg6', 'bg7', 'sky', 'sea', 'sky', 'bg8', 'bg9', 'bg9', 'bg9', 'bg9', 'bg10', 'bg11', 'bg12', 'bg13', 'bg14', 'bg15'];
function paint(t) {
  cx.setTransform(dpr, 0, 0, dpr, 0, 0); if (mode === 'home' || mode === 'pre' || mode === 'seek') { cx.fillStyle = '#5db4ff'; cx.fillRect(0, 0, W, V); return; }
  const bg = BG[X_ ? GM.indexOf(X_) : S && S.ph === 'set' ? 0 : 0] || 'bg0'; if (!floor || floor.k !== bg + 'true') makeFloor(bg); cx.drawImage(floor, 0, 0, W, V); if (!G && !X_) return;
  if (shakeT > t) { const k = Math.min(1, (shakeT - t) / 200) * 9; cx.translate((Math.random() - .5) * k, (Math.random() - .5) * k); }
  if (X_) { X_.paint(cx, t); ART.fx.paint(cx, t); ART.fx.paint(cx, t, 1); return; }
  const ins = K.inset(G.n); if (bkey !== G.map + ':' + ins) makeBoard(G.map, ins);
  const low = falls.filter(f => !f.hole); low.forEach(f => dropped(f, t));
  if (flip()) { cx.save(); cx.translate(X + B / 2, Y + B / 2); cx.drawImage(board, -B / 2 - 40, -B / 2 - 40, B + 80, B + 80); cx.restore(); } else cx.drawImage(board, X - 40, Y - 40, B + 80, B + 80);
  falls.filter(f => f.hole).forEach(f => dropped(f, t)); falls = falls.filter(f => t - f.t < 700); const q = K.R * B / 1000;
  const my = canShoot(); if (G.mv) G.st.forEach((s, i) => { if (!s[5]) return; const v = Math.hypot(s[3], s[4]); if (v < 260) return; const [x, y] = sx(s[1], s[2]), f = flip() ? -1 : 1, n = Math.min(9, v / 140); cx.save(); for (let k = 1; k < n; k++) { cx.globalAlpha = .34 * (1 - k / n); ART.glow(cx, s[0] ? '#ff5a4a' : '#3aa0ff', x - s[3] / v * f * k * q * .42, y - s[4] / v * f * k * q * .42, q * (1.15 - k / n * .6)); } cx.restore(); });
  G.st.forEach((s, i) => { if (!s[5]) return; const [x, y] = sx(s[1], s[2]); if (my && s[0] === turn() && !aim) { const on = i === sel, k = .5 + .5 * Math.sin(t / 260); cx.save(); cx.globalAlpha = on ? .95 : .35 + .35 * k; ART.glow(cx, on ? '#ffc933' : '#2f7cf6', x, y, q * (1.75 + .15 * k)); cx.restore(); cx.strokeStyle = on ? '#ffb01f' : `rgba(47,124,246,${.55 + .4 * k})`; cx.lineWidth = on ? 4 : 2.5; cx.beginPath(); cx.arc(x, y, q * 1.16, 0, 7); cx.stroke(); } stone(s[0], x, y, 1, 1, aim && aim.i === i && aim.v ? 3 : 0); });
  if (aim && aim.v) arrow(aim.i, aim.v[0], aim.v[1], true); else if (oaim && !G.mv) arrow(oaim[0], oaim[1], oaim[2], false); ART.fx.paint(cx, t); ART.fx.paint(cx, t, 1);
}
function dropped(f, t) { const a = (t - f.t) / 700; stone(f.w, f.x + f.vx * Math.min(a, .6) , f.y + f.vy * Math.min(a, .6), f.hole ? Math.max(.05, 1 - a * 1.1) : 1 - Math.min(a, .5) * .5, f.hole ? 1 - a : a < .6 ? 1 : 1 - (a - .6) * 2.5); }

/* ---------- 다른 게임에 빌려주는 것 ---------- */
const A = { get S() { return S; }, get me() { return me; }, get mode() { return mode; }, get host() { return host(); }, get seat() { return seat; }, get n() { return seats().length; }, seats: () => seats(), mem: w => mem(w), can: (w, c, s) => can(w, c, s), actor: (w, c) => actor(w, c), nm: s => nmS(s), /* 내 폰이 움직임을 계산할 자리인가. 셋이면 빈자리 고양이는 방장이 맡는다 */ mine: s => mode !== 'net' || s === seat || Net.host && !seats().includes(s), all: () => S.pl.length > 2 ? [0, 1, 2, 3] : [0, 1], get fill() { return mode === 'bot' ? 1 : mode === 'net' && Net.host && S.pl.length === 3 ? [1, 2, 3].find(s => !seats().includes(s)) : -1; }, get dpr() { return dpr; }, get lv() { return pick.lv; }, tone, clack, buzz, note: (a, b, c) => note(a, b, c), bars: () => bars(), push: () => push(), say: g => Net.say({ g }), send: s => Net.say({ s }), shake: ms => { shakeT = performance.now() + ms; },
  area: () => W >= V ? { x: W * .2, y: 14, w: W * .6, h: V - 28 } : { x: 0, y: T0 + 84, w: W, h: V - T0 - B0 - 168 },
  side: () => { const y = $('#top').getBoundingClientRect().bottom + 14, x = W * .25, w = W * .47; return { x, w, bx: 12, by: y, bw: x - 24, bh: V - y - 14 }; },
  stoneOn: (c, w, x, y, r) => ART.put(c, 'st' + w, x, y, r * 2.02),
  stone: (w, x, y, r, l) => ART.stone(cx, w, x, y, r, undefined, l) };
/* ---------- 진행 ---------- */
const host = () => mode !== 'net' || Net.host, logOf = () => pend && S.log.length === pend.n ? S.log.concat([pend.sh]) : S.log, turn = () => X_ ? X_.turn() : (S.first + (G ? G.n : 0)) % 2;
const NM = ['흑표', '백호', '치즈냥', '먼지냥'], each = g => !!g && !!(GM[g].solo || GM[g].coop), side = s => each(S.game) ? s : s % 2, crowd = () => !!S && !!S.game && !!GM[S.game].crowd, seats = () => mode === 'net' ? S.pl.map(p => p[1]).sort() : mode === 'bot' && crowd() ? GM[S.game].alone ? [0] : GM[S.game].trio ? [0, 1, 2] : [0, 1, 2, 3] : [0, 1], many = () => mode === 'net' && S.pl.length > 2 || crowd() && mode !== 'two', mem = w => seats().filter(s => side(s) === w), actor = (w, c) => { const l = mem(w); return l.length ? l[c % l.length] : -1; }, can = (w, c, s) => mode === 'two' || actor(w, c) === (s === undefined ? seat : s), seatOf = id => { const p = S && S.pl.find(p => p[0] === id); return p ? p[1] : -1; }, nmS = s => s === seat ? '나' : many() ? NM[s] : mode === 'bot' ? '컴퓨터' : '친구';
const sit = () => { if (mode !== 'net') { seat = me = 0; return; } seat = seatOf(Net.id); me = seat < 0 ? -1 : side(seat); }, inGame = () => S && (S.ph === 'play' || S.ph === 'rend'), watching = () => mode === 'net' && S && S.ph !== 'set' && seat < 0;
const idle = () => X_ ? true : G && !G.mv && G.n >= logOf().length, canShoot = () => !X_ && S && S.ph === 'play' && k === S.k && !lost && !quit && idle() && K.result(G) < 0 && can(turn(), G.n >> 1);
const names = w => many() ? each(S.game) ? nmS(w) : mem(w).length === 1 ? nmS(mem(w)[0]) : w === me ? '우리 편' : '상대 편' : mode === 'two' ? ['흑돌', '백돌'][w] : w === me ? '나' : mode === 'bot' ? '컴퓨터' : '친구';
function fresh(ph) { return { k: Date.now() % 1e9, ph, game: pick.game, mv: [], map: Math.min(pick.maps[pick.game], mapsOf(pick.game).length - 1), f: [pick.f, pick.f], sc: [0, 0], first: Math.random() < .5 ? 0 : 1, log: [], w: -1, t: LIM, pl: [], nx: [], rm: [], hk: 0, arr: 0 }; }
function push() { if (mode === 'net' && host()) { Net.say({ S }); hold(); } bars(); view(); }
/* 방에 누가 있는지(rm: [이름표, 준비, 모양])와 다음 판 자리(nx). 방장만 정한다 */
function room() {
  if (!Net.host || !S) return; const was = JSON.stringify([S.rm, S.nx]), open_ = !inGame(); S.rm = Net.mates.filter(m => m.d).map(m => [m.id, open_ && m.d.ok === S.k ? 1 : 0, int(m.d.f, 0, 3) ? m.d.f : 0]);
  const ids = [Net.id, ...S.rm.map(r => r[0])], n = ids.length, a = each(pick.game) || n < 3 ? [0, 1, 2, 3] : (n === 3 ? [[0, 1, 2], [0, 2, 1], [0, 1, 3]] : [[0, 1, 2, 3], [0, 2, 1, 3], [0, 1, 3, 2]])[S.arr % 3]; S.nx = ids.map((id, i) => [id, a[i]]);
  okOp = S.rm.length > 0 && S.rm.every(r => r[1]); if (open_ && okMe && okOp) { go(); return; } if (was !== JSON.stringify([S.rm, S.nx])) push();
}
function check() { // 방장: 하던 사람이 사라지면 모두 멈추고 기다린다
  const miss = inGame() ? S.pl.filter(p => p[0] !== Net.id && !Net.mates.some(m => m.id === p[0])).map(p => p[1]) : [], l = miss.length > 0; if (String(miss) !== String(holdS) || l !== !!lost) { holdS = miss; lost = l; aim = null; Net.say({ hp: l ? miss : null }); } bars(); view();
}
function lobby(t) { S = fresh('set'); G = X_ = null; k = -1; pend = aim = oaim = null; stk(); okMe = false; lost = false; holdS = []; endAt = 0; ART.fx.clear(); Net.say({ hp: null, aim: null }); sit(); room(); push(); if (t) note(t[0], t[1], 1600); }
const stk = () => { if (S && GM[S.game] && GM[S.game].stake) S.f = [pick.st || 0, 0]; };
function begin() { sit(); S.ph = 'play'; stk(); S.log = []; S.mv = []; S.w = -1; S.k++; S.t = LIM; okMe = okOp = false; load(); push(); }
function load() {
  if (S.game) { k = S.k; G = null; pend = null; aim = oaim = null; X_ = GM[S.game]; if (mode === 'net') Net.say({ aim: null, s: null }); ART.need(S.game, many()); X_.start(A); ART.fx.clear(); const n = X_.intro(), v = versus(); if (n) v ? setTimeout(() => X_ && S && S.ph === 'play' && note(n[0], n[1], 1100), 1500) : note(n[0], n[1], 1300); return; }
  X_ = null; k = S.k; G = K.setup(S.map, S.f); pend = null; aim = oaim = null; sel = -1; falls = []; fx = []; acc = 0; left = LIM; endAt = 0; thinkAt = 0; ART.fx.clear(); const n0 = S.k, vv = versus(); setTimeout(() => S && S.k === n0 && !X_ && note(`${S.sc[0] + S.sc[1] + 1}판`, can(turn(), 0) ? `${mode === 'two' ? names(turn()) : '나'} 먼저!` : `${nmS(actor(turn(), 0))}부터 쳐요`, 1300), vv ? 1500 : 0); if (mode === 'net') Net.say({ aim: null, s: null }); }
function hit(sh) { // 내가 친다
  const n = S.log.length; if (host()) { S.log.push(sh); S.t = left = LIM; push(); } else { pend = { n, sh }; Net.say({ s: [S.k, n, ...sh], aim: null }); } if (mode === 'net') Net.say({ aim: null }); bars();
}
function versus() { document.querySelectorAll('.vs').forEach(e => e.remove()); if (X_ && X_.coop || S.sc[0] + S.sc[1] || many() && each(S.game)) return false; const fs = w => mem(w).map(s => face(s)).join(''); const b = mode === 'two' ? 0 : me, d = document.createElement('div'); d.className = 'vs'; d.innerHTML = `<div class="a p${1 - b} ${mem(1 - b).length > 1 ? 'duo' : ''}">${fs(1 - b)}<b>${names(1 - b)}</b></div><div class="b p${b} ${mem(b).length > 1 ? 'duo' : ''}">${fs(b)}<b>${names(b)}</b></div><em>VS</em>`; document.body.append(d); tone(180, .3, .25, 'sawtooth', 60); setTimeout(() => { tone(90, .35, .4, 'square', 40); tone(1400, .2, .12, 'triangle', 500); }, 260); setTimeout(() => d.remove(), 1650); return true; }
function note(a, b, ms) { const n = $('#note'); n.textContent = a; if (b) { const s = document.createElement('small'); s.textContent = b; n.append(s); } clearTimeout(noteT); noteT = setTimeout(() => { n.textContent = ''; }, ms); }
function ev(kind, a, b, c) {
  const t = performance.now(); if (kind === 'fall') { const s = G.st[a], [x, y] = sx(s[1], s[2]), f = flip() ? -1 : 1, u = B / 1000, d = Math.sqrt(s[3] ** 2 + s[4] ** 2) || 1, z = b ? 0 : Math.max(46, Math.min(90, d * .12)); let vx = s[3] / d * f * z, vy = s[4] / d * f * z; if (!b && d < 30) { vx = (s[1] < 500 ? -46 : 46) * f; vy = 0; } falls.push({ w: s[0], x, y, vx, vy, t, hole: b }); { const E = ART.fx, c = s[0] ? '#ff6a5a' : '#5ab4ff'; E.ring(x, y, 70, c, 420); E.spark(x, y, 16, [c, '#fff2b0'], 210, 5); E.dust(x + vx * .6, y + vy * .6, 9, '#ffffff', 70, 14, { w: b ? 0 : 420 }); E.text(b ? '퐁당!' : '아웃!', x + vx * .3, y - 26, 30, '#fff', c); } tone(300, .28, .3, 'sine', 70); setTimeout(() => tone(140, .1, .25, 'square', 60), 170); buzz(s[0] === me ? 60 : [20, 30, 20]); bars(); return; }
  if (a < 25) return; clack(a); if (a > 250) { const [x, y] = sx(b, c); const z = Math.min(1, a / 1600); ART.fx.flash(x, y, 26 + z * 46, '#ffe9a0', 180); ART.fx.ring(x, y, 24 + z * 60, '#fff0b8', 300, 3 + z * 8); ART.fx.spark(x, y, 5 + z * 16 | 0, ['#fff2b0', '#ffc04a', '#ffffff'], 90 + z * 260, 3 + z * 3, { l: 420 }); } if (a > 1100) { shakeT = t + 120; buzz(15); }
}
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(20, (t - last) / 1000 || 0); last = t; try { tick(dt, t); } catch (e) { console.error(e); } paint(t);
}
function tick(dt, t) {
  if (X_ && S) { if (S.ph === 'play' && k === S.k && !lost && !quit && !(al() && (menuOn || howOn))) { const r = X_.tick(Math.min(dt, .1), t); if (host() && r >= 0) { if (!endAt) endAt = t + (X_.num ? 60 : 900); else if (t > endAt) { endAt = 0; finish(r); } } } return; }
  if (!S || !G || S.ph === 'set') return; const L = logOf();
  if (k === S.k) {
    if (!G.mv && G.n < L.length) { const was = K.inset(G.n); K.shoot(G, L[G.n]); oaim = null; aim = null; sel = -1; acc = 0; if (L[G.n - 1][1] >= 0) tone(520, .05, .2, 'triangle'); if (K.inset(G.n) > was && G.n % 4 === 1) note('판이 줄어들어요!', '', 900); bars(); }
    if (G.mv) { acc += Math.min(dt, 12); let n = 0; while (G.mv && acc >= K.DT) { K.step(G, n++ < 40 ? ev : null); acc -= K.DT; } if (!G.mv) { left = LIM; if (host()) S.t = LIM; bars(); if (K.result(G) < 0 && canShoot() && mode !== 'two') tone(880, .09, .12, 'sine'); } }
  }
  if (S.ph !== 'play' || quit || lost) return;
  if (idle()) {
    const r = K.result(G);
    if (host()) {
      if (r >= 0) { if (!endAt) endAt = t + 700; else if (t > endAt) finish(r); return; }
      if (mode !== 'two') { left -= dt; const s = Math.max(0, Math.ceil(left)); if (s !== S.t && left > -3) { S.t = s; if (mode === 'net') Net.say({ S }); bars(); if (s <= 5 && s && can(turn(), G.n >> 1)) tone(1200, .05, .15, 'square'); } if (left < (can(turn(), G.n >> 1) || mode === 'bot' ? 0 : -2.5)) { S.log.push([turn(), -1, 0, 0]); note('시간 끝!', '', 700); S.t = left = LIM; push(); return; } }
      if (mode === 'bot' && turn() === 1) { if (!thinkAt) { thinkAt = t + 900; const sh = K.think(G, 1, pick.lv, [40, 120, 260][pick.lv]); thinkAt = t + 700; frame.sh = sh; } oaim = [frame.sh[1], frame.sh[2] * Math.min(1, 1 - (thinkAt - t) / 700 || 0), frame.sh[3] * Math.min(1, 1 - (thinkAt - t) / 700 || 0)]; if (t > thinkAt + 200) { thinkAt = 0; hit(frame.sh); } }
    }
  }
}
function finish(r) { S.w = r; if (r < 2) S.sc[r]++; S.ph = X_ && X_.coop || r >= 10 || r < 2 && S.sc[r] >= need() ? 'end' : 'rend'; push(); const key = S.k; if (S.ph === 'rend') setTimeout(() => { if (S && S.k === key && S.ph === 'rend') { S.first = r < 2 ? 1 - r : 1 - S.first; begin(); } }, X_ ? X_.rest : 3600); }

/* ---------- 두 폰 ---------- */
const folk = l => (Array.isArray(l) ? l : []).slice(0, 4).filter(p => Array.isArray(p) && typeof p[0] === 'string' && /^[a-z0-9]{4,14}$/.test(p[0]) && int(p[1], 0, 3)).map(p => [p[0], p[1]]);
function clean(x) { // 상대가 보낸 것은 모양을 확인하고 쓴다
  if (!x || typeof x !== 'object' || !int(x.k, 0, 2e9) || !['set', 'play', 'rend', 'end'].includes(x.ph) || !int(x.game, 0, NG - 1) || !int(x.map, 0, mapsOf(x.game).length - 1) || !Array.isArray(x.f) || !Array.isArray(x.sc) || !Array.isArray(x.log)) return null;
  return { k: x.k, ph: x.ph, game: x.game, mv: (Array.isArray(x.mv) ? x.mv : []).slice(0, 1600).filter(v => int(v, -1, 9e15)), map: x.map, f: [0, 1].map(i => int(x.f[i], 0, 5) ? x.f[i] : 0), sc: [0, 1].map(i => int(x.sc[i], 0, 9) ? x.sc[i] : 0), first: x.first === 1 ? 1 : 0, w: int(x.w, -1, 13) ? x.w : -1, pl: folk(x.pl), nx: folk(x.nx), rm: folk(x.rm), hk: x.hk === 1 ? 1 : 0, arr: 0, t: int(x.t, 0, 99) ? x.t : LIM, log: x.log.slice(0, 200).map(shot).filter(Boolean) };
}
const shot = a => Array.isArray(a) && int(a[0], 0, 1) && int(a[1], -1, 13) ? [a[0], a[1], ...K.clampV(a[2], a[3])] : null;
let held = null;
const said = (id, em, s) => { if (!Array.isArray(em)) { if (!(id in emS)) emS[id] = 0; return; } if (id in emS && emS[id] !== em[0] && int(em[1], 0, SAYS.length - 1)) bubble(em[1], false, s); emS[id] = em[0]; };
function tell(p, id) { // 한 사람의 소식을 게임에 넘긴다. 같은 움직임(g)을 두 번 넘기지 않는다
  const s = seatOf(id); if (s < 0 || !S || S.ph !== 'play' || k !== S.k || seat < 0) return; if (X_) { const o = {}; if (p.s !== undefined) o.s = p.s; if (p.gn !== gnS[id]) { gnS[id] = p.gn; o.g = p.g; } if ('s' in o || 'g' in o) X_.hear(o, s); return; }
  if (G && can(turn(), G.n >> 1, s)) oaim = Array.isArray(p.aim) && int(p.aim[0], 0, 13) && G.st[p.aim[0]] && G.st[p.aim[0]][0] === turn() ? [p.aim[0], ...K.clampV(p.aim[1], p.aim[2])] : null;
}
function got(m) {
  const p = m && m.d; if (!p) return;
  if (Net.host) {
    if (!S) return; if (Net.mates.length > 1) { const o = {}; Net.mates.forEach(q => { if (q.d) o[q.id] = { g: q.d.g, gn: q.d.gn, em: q.d.em, aim: q.d.aim }; }); const c = JSON.stringify(o); if (c !== relS) { relS = c; Net.say({ o }); } } else if (relS) { relS = ''; Net.say({ o: null }); }
    said(m.id, p.em, (S.nx.find(x => x[0] === m.id) || [0, 1])[1]); room(); const q = seatOf(m.id), s = p.s; if (S.ph !== 'play' || q < 0) return; tell(p, m.id);
    if (!X_ && Array.isArray(s) && s[0] === S.k && s[1] === S.log.length && can((S.first + s[1]) % 2, s[1] >> 1, q)) { const h = shot(s.slice(2)); if (h && h[0] === (S.first + s[1]) % 2) { S.log.push(h); left = S.t = LIM; push(); } } return;
  }
  const hp = Array.isArray(p.hp) ? p.hp.filter(x => int(x, 0, 3)) : []; if (String(hp) !== String(holdS) || !!lost !== hp.length > 0) { holdS = hp; lost = hp.length > 0; aim = null; view(); }
  if (p.S !== held) { held = p.S; const n = clean(p.S); if (n) take(n); } if (!S) return; said(m.id, p.em, 0); tell({ g: p.g, gn: p.gn, aim: p.aim }, m.id);
  if (p.o && typeof p.o === 'object') Object.keys(p.o).forEach(id => { const o = p.o[id]; if (id === Net.id || !o) return; said(id, o.em, (S.nx.find(x => x[0] === id) || [0, 1])[1]); tell({ g: o.g, gn: o.gn, aim: o.aim }, id); });
}
let wait = 0;
function take(n) { // 손님: 방장의 기록을 따라간다. 아직 돌이 구르는 중이면 끝까지 보고 넘어간다
  clearTimeout(wait); if (S && G && n.k !== k && G.mv && n.ph === 'play') { wait = setTimeout(() => take(n), 200); return; }
  const o = S; S = n; sit(); if (S.ph === 'set' || seat < 0) { G = X_ = null; k = -1; pend = aim = oaim = null; if (S.ph !== 'set' || !o || o.ph !== 'set') ART.fx.clear(); if (o && o.k !== S.k) okMe = false; hold(); bars(); view(); return; } if (S.game && S.ph !== 'set' && (X_ ? X_ === GM[S.game] || S.k !== k : true)) { if (S.k !== k) load(); else if (X_ && X_.sync) X_.sync(); if (S.ph === 'play' && (!o || o.ph !== 'play')) okMe = false; hold(); bars(); view(); return; }
  let bad = false; if (pend && (S.k !== k || S.log.length > pend.n)) { bad = S.k === k && String(S.log[pend.n]) !== String(pend.sh); pend = null; }
  if (S.ph !== 'set' && S.k !== k) load(); if (X_) { hold(); bars(); view(); return; } if (S.ph !== 'set' && S.k === k && (bad || G.n > logOf().length)) { load(); while (G.n < S.log.length) { K.shoot(G, S.log[G.n]); K.run(G); } }
  if (G && S.log.length - G.n > 2) while (G.n < S.log.length - 1) { if (G.mv) K.run(G); K.shoot(G, S.log[G.n]); K.run(G); }
  if (S.ph === 'play' && (!o || o.ph !== 'play')) okMe = false; hold(); bars(); view();
}
function go() { if (S.ph === 'end') { S.sc = [0, 0]; S.first = 1 - S.first; } if (mode === 'net') { S.pl = S.nx.slice(); const q = S.pl.find(p => p[1] === 1), r = q && S.rm.find(r => r[0] === q[0]); S.f = [pick.f, r ? r[2] || 0 : 0]; } S.hk = 0; begin(); }
Net.on = (what, m) => {
  if (what === 'here' || what === 'ready') { if (what === 'ready' && Net.ready === 'ok') { back(); if (mode === 'home' && Net.hash()) enter(); } if (mode === 'home' || mode === 'seek') view(); return; }
  if (what === 'full') { mode = 'seek'; view(); return; }
  if (what === 'match') { mode = 'net'; lost = false; quit = false; seat = me = -1; gnS = {}; emS = {}; relS = ''; holdS = []; G = X_ = null; k = -1; okMe = okOp = false; emo = 0; held = null; S = Net.host ? fresh('set') : null; stk(); Net.say({ f: pick.f, ok: null, s: null, em: null, hp: null, o: null }); wakeUp(); if (S) { room(); push(); } else view(); tone(660, .12, .2); setTimeout(() => tone(990, .18, .2), 120); return; }
  if (mode !== 'net') return;
  if (what === 'got') return got(m);
  if (!Net.host) { if (what === 'gone') { lost = true; holdS = []; aim = null; } if (what === 'left') { lost = 'left'; aim = null; } bars(); view(); return; }
  if (!S) return; if (what === 'join') { tone(660, .12, .2); room(); check(); return; }
  const was = seatOf(m.id), wn = NM[(S.nx.find(x => x[0] === m.id) || [0, 1])[1]]; if (!Net.mates.length) { lost = what === 'left' ? 'left' : true; holdS = []; aim = null; bars(); view(); return; }
  if (what === 'left' && was >= 0 && inGame()) return lobby([`${wn}${/흑표|백호/.test(wn) ? '가' : '이'} 나갔어요`, '남은 친구끼리 다시 시작해요']); room(); check();
};
const enter = () => { mode = 'seek'; S = G = X_ = null; Net.seek(Net.hash()); bars(); view(); }, unhash = () => { if (location.hash) history.replaceState(null, '', location.pathname + location.search); };
async function invite() { const url = Net.link(); try { if (navigator.share) { await navigator.share({ title: '한판 하자!', url }); return; } } catch (e) { if (e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(url); copied = '링크를 복사했어요. 카톡에 붙여 넣으세요!'; } catch (e) { copied = url; } view(); }
const qr = () => { const q = qrcode(0, 'M'); q.addData(Net.link()); q.make(); return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); };
let copied = '', tried = false;
function back() { if (tried) return; tried = true; let o = null; try { o = JSON.parse(sessionStorage.getItem(KEY)); } catch (e) {} if (!o || !o.vs || !o.code || Net.hash() && Net.hash() !== o.code || Date.now() - o.t > 6e5 || mode !== 'home') return; mode = 'net'; lost = true; gnS = {}; emS = {}; relS = ''; holdS = []; S = o.host ? clean(o.S) : null; Net.resume(o); if (S) sit(); if (S) { if (S.ph === 'play' || S.ph === 'rend') { const s = S; load(); while (G && G.n < s.log.length) { K.shoot(G, s.log[G.n]); K.run(G); } if (S.ph === 'rend') { S.first = 1 - S.first; begin(); } } push(); } view(); bars(); }
let wl = null; const wakeUp = async () => { try { wl = await navigator.wakeLock.request('screen'); } catch (e) {} }; document.addEventListener('visibilitychange', () => { if (!document.hidden && mode === 'net') wakeUp(); });

/* ---------- 창과 막대 ---------- */
const SAYS = ['좋아!', '으악!', '아깝다', '잘한다'];
const put = (el, h) => { if (el._h !== h) { el._h = h; el.innerHTML = h; } }, bt = (a, t, c, x) => `<button class="bt ${c || ''}" data-a="${a}" ${x || ''}>${t}</button>`;
function bubble(i, mine, s) { document.querySelectorAll('.say').forEach(e => e.remove()); const d = document.createElement('div'); d.className = 'say ' + (mine ? 'b' : 't'); d.textContent = SAYS[i]; if (!mine && S && S.nx.length > 2) d.insertAdjacentHTML('afterbegin', face(s)); document.body.append(d); tone(mine ? 600 : 760, .08, .12); setTimeout(() => d.remove(), 1800); }
const face = (w, sad) => `<img src="art/${sad ? 's' : 'h'}${w}.webp?2" alt="">`, clock = () => `<span class="tm ${S.t <= 5 ? 'h' : ''}">${S.t}</span>`, stars = (w, n) => n === 2 ? `<span class="win">${[0, 1].map(i => `<i class="${S.sc[w] > i ? 'y' : ''}"></i>`).join('')}</span>` : '';
const plate = (w, on, sub, big, tm, n, c) => { const M = many(), E = M && each(S.game), l = M && !E ? c === undefined ? mem(w) : [actor(w, c)] : [w], duo = l.length > 1, nm = l.length === 1 && M && !E ? nmS(l[0]) : names(w); return `<div class="pl p${w} ${on ? 'on' : ''} ${duo ? 'duo' : ''} ${E && w !== me ? 's' : ''}">${l.map(s => `<span class="av">${face(Math.max(0, s))}</span>`).join('')}<span class="nm"><b>${nm}${stars(w, n)}</b><small>${sub}</small></span>${big !== '' ? `<span class="big">${big}</span>` : ''}${tm ? clock() : ''}</div>`; };
const tools = () => (mode === 'net' ? '<button class="ic" data-a="talk" aria-label="한마디"><svg viewBox="0 0 24 24"><path d="M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-8l-5 4v-4H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z"/></svg></button>' : '') + '<button class="ic" data-a="menu" aria-label="메뉴"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="3.2" rx="1.6"/><rect x="3" y="10.4" width="18" height="3.2" rx="1.6"/><rect x="3" y="15.8" width="18" height="3.2" rx="1.6"/></svg></button>';
function bars() {
  const T = $('#top'), D = $('#bot'); if (!S || !G && !X_ || S.ph === 'set' || seat < 0) { put(T, ''); put(D, ''); return; } const b = mode === 'two' ? 0 : me;
  if (X_) { const x = X_, tn = S.ph === 'play' ? x.turn() : -1, pl = (w, tm) => plate(w, tn === w || tn < 0, x.sub(w), x.num ? S.sc[w] : '', x.clock && (tn === w || tn < 0 && tm) && mode !== 'two', x.need, x.tc ? tn === w ? x.tc() : x.tc() + (w === S.first ? 1 : 0) : undefined), E = many() && each(S.game); put(T, E ? seats().filter(s => s !== me).map(s => pl(s)).join('') : pl(1 - b, true)); put(D, pl(b, E) + (S.ph === 'play' && !lost && x.bar ? x.bar() : '') + tools()); return; }
  const c = K.left(G), tn = S.ph === 'play' && K.result(G) < 0 && !G.mv ? turn() : -1, pl = w => plate(w, tn === w, tn === w ? (can(w, G.n >> 1) ? '당겼다 놓아요' : '치는 중…') : '남은 돌', c[w], tn === w && mode !== 'two', 2, tn === w ? G.n >> 1 : G.n + (w === S.first ? 1 : 0) >> 1); put(T, pl(1 - b)); put(D, pl(b) + tools());
}
const mini = (i, map) => { const M = K.MAPS[i]; return `<svg viewBox="0 0 100 100" aria-hidden="true">${map ? `<rect width="100" height="100" rx="6" fill="${i === 1 ? '#bfe4f0' : '#e9b866'}"/><path d="M20 4V96M40 4V96M60 4V96M80 4V96M4 20H96M4 40H96M4 60H96M4 80H96" stroke="${i === 1 ? '#5a93ab' : '#8a5a24'}" stroke-width="2"/>${M.hole ? '<circle cx="50" cy="50" r="17" fill="#1c0f06"/>' : ''}${M.pegs ? M.pegs.map(p => `<circle cx="${p[0] / 10}" cy="${p[1] / 10}" r="8" fill="#b5342b"/>`).join('') : ''}` : K.FORMS[i].p.map(p => `<circle cx="${p[0] / 10}" cy="${(p[1] - 560) / 4.4}" r="6.5" fill="currentColor"/>`).join('')}</svg>`; };
const TAG = ['튕겨서 떨어뜨려라!', '정신없는 골 싸움', '다섯 개를 먼저!', '던지고 잡고 업고', '걷고 뛰고 쏘는 땅굴 싸움', '서로 도와서 탈출', '숨기고 찾아내기', '뛰어서 스파이크!', '다섯 개면 땡!', '벌점 카드를 피해라!', '센 척도 실력!', '불꽃슛을 날려라!', '마지막까지 버텨라!', '바나나 조심!', '오늘 밥은 누가 사?', '숫자를 보고 피해라!', '밀어서 2048까지!', '꽉 채우면 사라져요', '빈칸에 딱 맞는 숫자', '누가 갖고 있을까?', '1부터 누가 빨라?', '괴물이 문을 두드려요!', '고 할까, 스톱 할까?', '골문이 세 개!', '터지기 전에 넘겨라!'], cvr = i => `<img src="art/cv${i}.webp?${i === 4 ? 3 : 2}" alt="" draggable="false">`;
const fell = () => !!(X_ && X_.lostAll && X_.lostAll()); /* 함께 하다 모두 진 경우 */
const canG = i => mode === 'net' || mode === 'seek' || !(GM[i] && GM[i].only) && !(mode === 'two' && GM[i] && GM[i].no2) && (!X_ || !!(GM[i] && GM[i].alone) === !!X_.alone);
const pickG = (on, cur) => `<div class="pick g" ${on ? '' : 'data-off'}>${Array.from({ length: NG }, (_, i) => !canG(i) ? '' : `<button class="${cur === i ? 'on' : ''}" data-a="${on ? 'game' : ''}" data-i="${i}">${cvr(i)}<span>${GM[i] && GM[i].short || nameOf(i)}</span></button>`).join('')}</div>`;
const pickMap = on => { const g = on ? pick.game : S.game, L = mapsOf(g), c = Math.min(on ? pick.maps[g] : S.map, L.length - 1); return `<p class="lb">${on ? GM[g] && GM[g].mapL || '판' : '게임과 판 (친구가 골라요)'}</p>${on ? '' : pickG(false, g)}<div class="pick" ${on ? '' : 'data-off'}>${L.map((m, i) => `<button class="${c === i ? 'on' : ''}" data-a="${on ? 'map' : ''}" data-i="${i}">${m.svg || mini(i, 1)}${m.name}</button>`).join('')}</div><p class="sm">${L[c].text}${on && mode !== 'net' && GM[g] && GM[g].alone && GM[g].best(c) ? `<br><b>최고 기록 ${GM[g].best(c)}</b>` : ''}</p>${GM[g] && GM[g].stake ? `<p class="lb">벌칙</p><div class="pick st" ${on ? '' : 'data-off'}>${GM[g].stake.map((n, i) => `<button class="${(on ? pick.st || 0 : S.f[0]) === i ? 'on' : ''}" data-a="${on ? 'stake' : ''}" data-i="${i}">${n}</button>`).join('')}</div>` : ''}`; }, pickF = () => (mode === 'net' ? S.game : pick.game) ? '' : `<p class="lb">돌 놓는 모양</p><div class="pick">${K.FORMS.map((m, i) => `<button class="${pick.f === i ? 'on' : ''}" data-a="form" data-i="${i}">${mini(i)}${m.name}</button>`).join('')}</div>`;
const ready = id => id === (Net.host ? Net.id : Net.vs) ? S.hk || Net.host && okMe : (S.rm.find(r => r[0] === id) || [])[1], ppl = () => { // 지금 방에 있는 사람들. 셋부터는 편도 보여 준다
  const g = Net.host ? pick.game : S.game, n = S.nx.length, team = n > 2 && !each(g), P = ([id, s]) => `<span class="pp p${team ? s % 2 : s} ${ready(id) ? 'ok' : ''}">${face(s)}<b>${id === Net.id ? '나' : n > 2 || GM[g] && GM[g].crowd ? NM[s] : '친구'}</b></span>`, add = n < 4 ? '<button class="pp e" data-a="invite"><i>+</i><b>더 부르기</b></button>' : '', T = w => S.nx.filter(p => p[1] % 2 === w).map(P).join('');
  return `<div class="ppl">${team ? `<div class="tm0">${T(0)}</div><em>VS</em><div class="tm1">${T(1)}</div>` : S.nx.map(P).join('')}${team ? '' : add}</div>${team ? `<div class="two">${Net.host ? bt('mix', '편 바꾸기', 'w') : ''}${n < 4 ? bt('invite', '더 부르기', 'w') : ''}</div>${n === 3 && GM[g] && GM[g].rt ? '<p class="sm">빈자리는 컴퓨터 고양이가 채워요</p>' : ''}` : ''}${copied ? `<p class="sm"><b>${copied}</b></p>` : ''}`; }, okN = () => `기다리는 중 ${S.nx.filter(p => ready(p[0]) || p[0] === Net.id).length}/${S.nx.length}`;
const howG = () => X_ && S ? GM.indexOf(X_) : mode === 'net' && S && !G ? S.game : mode === 'home' || mode === 'pre' ? pick.game : 0;
let one = false, menuOn = false, talkOn = false, howOn = false;
function view() {
  document.body.classList.toggle('h', mode === 'home' && !howOn && !one); let h = '', dim = true; const r = Net.ready;
  if (howOn) h = `<div class="box"><h2>노는 방법</h2><b class="hn">${nameOf(howG())}</b>${howG() ? GM[howG()].how : `<p>내 돌을 손가락으로 <b>당겼다 놓으면</b> 반대쪽으로 날아가요. 많이 당길수록 세요. 옆이 좁으면 돌을 톡 고른 뒤 빈 곳에서 당겨도 돼요.</p><p>상대 돌을 모두 판 밖으로 떨어뜨리면 이겨요. 내 돌도 떨어지니 조심!</p><p>한 번씩 번갈아 치고, 두 판을 먼저 이기면 승리예요. 오래 끌면 판이 점점 줄어들어요.</p>`}${bt('howx', '알겠어요')}</div>`;
  else if (mode === 'home' && !one) { dim = false; h = `<div class="home"><div class="hero"><img class="logo" src="art/logo.webp?2" alt="친구랑 한판"></div><div class="tabs"><button class="${pick.tab ? '' : 'on'}" data-a="tab" data-i="0">친구랑</button><button class="${pick.tab ? 'on' : ''}" data-a="tab" data-i="1">혼자서</button></div><div class="cards ${pick.tab ? 'alone' : ''}">${Array.from({ length: NG }, (_, i) => i).filter(i => !!(GM[i] && GM[i].alone) === !!pick.tab).map(i => `<button data-a="game" data-i="${i}">${cvr(i)}<span class="ct"><b>${nameOf(i)}</b><small>${TAG[i]}</small></span>${GM[i] && GM[i].coop ? '<i class="tg">협동</i>' : GM[i] && GM[i].trio ? '<i class="tg n">셋이 딱!</i>' : ''}</button>`).join('')}</div>${pick.tab ? '<p class="hint">친구와 같은 판으로 겨룰 수도 있어요</p>' : ''}</div>`; }
  else if (mode === 'home') { const g = GM[pick.game] || {}; h = `<div class="box gm"><div class="art">${cvr(pick.game)}<button class="x" data-a="list" aria-label="뒤로"></button></div><div class="in"><div><h1>${nameOf(pick.game)}</h1><small>${TAG[pick.game]}</small></div>${g.alone ? bt('bot', '혼자 하기', 'r') : ''}${r === 'ok' ? bt('seek', g.alone ? '친구와 겨루기' : '친구 부르기', g.alone ? '' : 'r') + '<p class="sm">링크만 보내면 돼요. <b>네 명까지</b> 같이 해요</p>' : r === 'wait' ? bt('', '연결 준비 중…', 'r', 'disabled') : '<p class="sm"><b>지금은 다른 폰과 이을 수 없어요.</b><br>크롬이나 사파리로 열어 보세요.</p>'}${g.alone ? '' : g.only ? '<p class="sm">폰 하나씩 들고 하는 게임이에요</p>' : `<div class="two">${bt('bot', '컴퓨터와 연습')}${g.no2 ? '' : bt('two', '한 폰으로 둘이')}</div>`}${bt('how', '노는 방법', 'w')}</div></div>`; }
  else if (mode === 'seek') h = `<div class="box">${Net.bad === 'full' ? '<h2>자리가 없어요</h2><p>이 방에서는 벌써 네 명이 하고 있어요.</p>' : Net.host ? `<h2>친구를 불러요</h2>${bt('invite', '초대 링크 보내기', 'r')}${copied ? `<p class="sm" style="user-select:text;-webkit-user-select:text;word-break:break-all"><b>${copied}</b></p>` : ''}<p class="sm">옆에 있으면 친구 폰 카메라로 비춰도 돼요</p><div class="qr">${qr()}</div><p class="dots"><i></i><i></i><i></i></p><p class="sm">${Net.net ? '네 명까지 들어올 수 있어요. 이 화면을 켜 두세요.' : '방을 여는 중이에요'}</p>` : `<h2>${Net.wait() > 5 ? '친구를 기다려요' : '친구 방에 들어가요'}</h2><p class="dots"><i></i><i></i><i></i></p><p>${Net.net && Net.wait() > 5 ? '친구 폰에 <b>게임 화면이 켜져 있어야</b> 이어져요.<br>친구가 카톡을 보고 있다면 게임으로 돌아오라고 해 주세요.' : Net.net ? '친구 폰과 잇는 중이에요.' : '들어가는 길을 여는 중이에요.'}</p>`}${Net.bad !== 'full' && Net.wait() > 9 && !Net.net ? '<p class="sm"><b>연결이 잘 안 돼요.</b> 와이파이를 끄고 데이터로 해 보세요.</p>' : ''}${Net.bad !== 'full' && Net.wait() > 5 ? `<p class="sm">${Net.diag()}</p>` : ''}${bt('home', '그만두기', 'w')}</div>`;
  else if (mode === 'pre') h = `<div class="box"><h2>${nameOf(pick.game)}</h2>${pickMap(true)}${pickF()}${GM[pick.game] && GM[pick.game].alone ? GM[pick.game].saved() ? bt('resume', `하던 판 이어서 (${mapsOf(pick.game)[GM[pick.game].saved().map].name})`, 'b') : '' : pre === 'bot' ? `<p class="lb">컴퓨터 실력</p><div class="pick" style="grid-template-columns:repeat(3,1fr)">${['살살', '보통', '고수'].map((t, i) => `<button class="${pick.lv === i ? 'on' : ''}" data-a="lv" data-i="${i}">${t}</button>`).join('')}</div>` : ''}${bt('start', '시작!', 'r')}${bt('home', '뒤로', 'w')}</div>`;
  else if (lost === 'left') h = `<div class="box"><h2>친구가 나갔어요</h2>${bt('seek', '새 방 만들기', 'r')}${bt('home', '처음으로', 'w')}</div>`;
  else if (lost) h = `<div class="box"><h2>${holdS.length && S && many() ? holdS.map(x => NM[x]).join(', ') + ' 기다리는 중' : '친구를 기다려요'}</h2><p class="dots"><i></i><i></i><i></i></p><p>친구 폰 화면이 꺼졌거나 연결이 느려요. 돌아오면 이어서 해요.</p>${Net.host && Net.mates.length ? bt('skip', '빼고 다시 시작하기') : ''}${bt('home', '그만두기', 'w')}</div>`;
  else if (mode === 'net' && !S) h = `<div class="box"><h2>친구를 만났어요!</h2><p class="dots"><i></i><i></i><i></i></p></div>`;
  else if (S.ph === 'set') h = `<div class="box"><h2>${S.nx.length > 2 ? `${['', '', '', '세', '네'][S.nx.length]} 명이 모였어요!` : '친구를 만났어요!'}</h2>${ppl()}${Net.host ? pickG(true, pick.game) : ''}${pickMap(Net.host)}${pickF()}${okMe ? bt('', okN(), 'r', 'disabled') : bt('ok', '준비 끝!', 'r')}${bt('home', '나가기', 'w')}</div>`;
  else if (watching()) h = `<div class="box"><h2>한판 하는 중이에요</h2><div class="who sml">${S.pl.map(p => face(p[1])).join('')}</div><p class="dots"><i></i><i></i><i></i></p><p>${S.ph === 'end' ? '이제 같이 할 수 있어요!' : '끝나면 같이 해요. 조금만 기다려 주세요.'}</p>${S.ph === 'end' ? okMe ? bt('', okN(), 'r', 'disabled') : bt('ok', '같이 할래요!', 'r') : ''}${bt('home', '나가기', 'w')}</div>`;
  else if ((S.ph === 'end' || S.ph === 'rend') && (G || X_) && idle()) {
    const w = S.w >= 10 ? S.w - 10 : S.w, sol = many() && each(S.game), duo = many() && !sol, t = S.w === 2 ? '비겼어요' : mode === 'two' ? `${names(w)} 승리!` : w === me ? '이겼어요!' : '졌어요'; if (seen !== S.k + S.ph) { seen = S.k + S.ph; const up = al() ? X_.won() : (X_ && X_.fate ? w !== me : w === me) || mode === 'two' || X_ && X_.coop; if (fell()) [0, 1, 2].forEach(i => setTimeout(() => tone([392, 330, 262][i], .24, .2, 'triangle'), i * 160)); else [0, 1, 2].forEach(i => setTimeout(() => tone(up ? [523, 659, 784][i] : [440, 370, 294][i], .22, .2, 'triangle'), i * 140)); }
    if (S.ph === 'rend') { dim = false; note(X_ && X_.win && mode !== 'two' && S.w !== 2 ? X_.win(w === me) : t, `${S.sc[mode === 'two' ? 0 : me]} : ${S.sc[mode === 'two' ? 1 : 1 - me]}${X_.num ? '' : '  다음 판으로!'}`, (X_ ? X_.rest : 3600) - 500); }
    else { const co = X_ && X_.coop, ft = X_ && X_.fate, ap = al(), won = ap ? X_.won() : co && !fell() || !co && (ft ? w !== me : w === me) || mode === 'two'; if (won && party !== S.k) { party = S.k; ART.fx.confetti(W, V); setTimeout(() => ART.fx.confetti(W, V), 900); } h = `<div class="fin ${won ? 'w' : 'l'}">${won ? '<i class="ray"></i>' : ''}<div class="who">${ap && !won ? face(0, X_.result()[0] === '펑!') : co ? seats().map(s => face(s, fell() ? 1 : 0)).join('') : ft ? face(w, 1) : won ? `<img class="cup" src="art/cup.webp?2" alt="">${(duo ? mem(me) : [mode === 'two' ? w : me]).map(s => face(s)).join('')}` : (duo ? mem(me) : [me]).map(s => face(s, 1)).join('')}</div><h1>${co || ap ? X_.result()[0] : ft ? won ? '살았다!' : '당첨!' : mode === 'two' ? t : won ? '승리!' : '아깝다!'}</h1></div><div class="box">${ap ? X_.result()[1] : co ? `<p>${X_.result()[1]}</p>` : sol ? `${ft ? `<p class="ft"><b>${w === me ? '내가' : nmS(w) + (/흑표|백호/.test(nmS(w)) ? '가' : '이')}</b> ${X_.what()}!</p>` : ''}<div class="rank">${X_.rank().map((s, i, l) => `<p class="${s === me ? 'me' : ''}">${ft ? '' : `<i>${l.findIndex(q => X_.tally(q) === X_.tally(s)) + 1}</i>`}${face(s)}<b>${nmS(s)}</b><em>${X_.unit(s)}</em></p>`).join('')}</div>` : `<p class="score"><span class="p0">${duo ? mem(0).map(s => face(s)).join('') : face(0)}<b>${X_ && X_.tally ? X_.tally(0) : S.sc[0]}</b></span><em>:</em><span class="p1"><b>${X_ && X_.tally ? X_.tally(1) : S.sc[1]}</b>${duo ? mem(1).map(s => face(s)).join('') : face(1)}</span></p>`}${X_ && X_.memo ? `<p class="sm">${X_.memo}</p>` : ''}${okMe ? bt('', okN(), 'r', 'disabled') : bt('ok', '한 번 더!', 'r')}${mode === 'net' ? ppl() : ''}${mode === 'net' && !Net.host ? pickMap(false) : pickG(true, pick.game) + pickMap(true)}${pickF()}${bt('home', '처음으로', 'w')}</div>`; }
  }
  if (!h && talkOn) h = `<div class="box"><h2>한마디</h2><div class="two">${SAYS.map((s, i) => bt('say', s, 'w', `data-i="${i}"`)).join('')}</div>${bt('close', '닫기')}</div>`;
  if (!h && menuOn) h = `<div class="box"><h2>잠깐!</h2>${mode === 'net' && Net.ms ? `<p class="sm">친구 폰까지 오가는 데 <b>${(Net.ms / 1000).toFixed(2)}초</b> · ${Net.relay ? '돌아서 이어짐(느릴 수 있어요)' : '바로 이어짐'}</p>` : ''}${bt('close', '계속하기', 'r')}${bt('mute', mute ? '소리 켜기' : '소리 끄기')}${bt('how', '노는 방법')}${bt('home', '그만두고 처음으로', 'w')}</div>`;
  { const v = [mode, one, howOn, S && S.k, S && S.ph].join(); if (ov._v !== v) { ov._v = v; ov._h = null; } } put(ov, h); if (ov._s !== ov._v) { ov._s = ov._v; ov.scrollTop = 0; } ov.className = h && dim ? 'dim' : '';
}
setInterval(() => { if (S && (S.ph === 'end' || S.ph === 'rend') && seen !== S.k + S.ph && idle()) { view(); bars(); } if (mode === 'net') hold(); }, 250);
let pre = 'bot', party = 0;
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; wake(); const a = b.dataset.a, i = +b.dataset.i; if (!a) return; tone(700, .04, .1, 'triangle');
  if (a === 'how') howOn = true; if (a === 'howx') howOn = false; if (a === 'mute') mute = !mute; if (a === 'menu') menuOn = true; if (a === 'talk') talkOn = true; if (a === 'close') menuOn = talkOn = false;
  if (a === 'say') { talkOn = false; bubble(i, true); Net.say({ em: [Date.now() % 1e6, i] }); }
  if (a === 'x' && X_ && X_.act) X_.act(b.dataset.x);
  if (a === 'list') one = false; if (a === 'game') { pick.game = i; ART.need(i); if (mode === 'home') one = true; keep(); if (S && mode === 'net' && Net.host) { setGame(); room(); push(); } }
  if (a === 'mix' && S && Net.host) { S.arr = (S.arr + 1) % 3; room(); } if (a === 'skip') { holdS.forEach(x => { const p = S.pl.find(p => p[1] === x); if (p) Net.kick(p[0]); }); lobby(); }
  if (a === 'home') { if (mode === 'net' || mode === 'seek') Net.reset(); unhash(); ART.fx.clear(); one = mode === 'pre'; mode = 'home'; S = G = X_ = null; k = -1; lost = menuOn = talkOn = false; hold(); demo(); bars(); }
  if (a === 'seek') { mode = 'seek'; S = G = X_ = null; lost = false; copied = ''; unhash(); bars(); Net.seek(); }
  if (a === 'invite') invite();
  if (a === 'bot' || a === 'two') { pre = a; mode = 'pre'; }
  if (a === 'map') { pick.maps[pick.game] = i; keep(); if (S && mode === 'net' && Net.host) { S.map = i; push(); } } if (a === 'lv') { pick.lv = i; keep(); }
  if (a === 'form') { pick.f = i; keep(); if (mode === 'net') { if (Net.host) { S.f[0] = i; push(); } else Net.say({ f: i }); } }
  if (a === 'stake') { pick.st = i; keep(); if (S && mode === 'net' && Net.host) { stk(); push(); } }
  if (a === 'tab') { pick.tab = i; keep(); }
  if (a === 'resume') { const o = GM[pick.game].saved(); if (o) { mode = 'bot'; me = seat = 0; pick.maps[pick.game] = o.map; S = fresh('play'); S.k = o.k - 1; okMe = false; begin(); } }
  if (a === 'start') { mode = pre; me = seat = 0; S = fresh('play'); S.f = [pick.f, pre === 'two' ? pick.f : Math.random() * 4 | 0]; okMe = false; begin(); }
  if (a === 'ok') { if (mode !== 'net') { setGame(); S.f = [pick.f, mode === 'two' ? pick.f : Math.random() * 4 | 0]; go(); } else { okMe = true; if (Net.host) { setGame(); S.hk = 1; room(); push(); } else Net.say({ ok: S.k, f: pick.f }); } }
  view();
});
/* ---------- 당겨서 치기 ---------- */
cv.addEventListener('pointerdown', e => {
  wake(); if (X_) { if (!ov._h && S && S.ph === 'play') { X_.down(e.pointerId, e.clientX, e.clientY); try { cv.setPointerCapture(e.pointerId); } catch (er) {} } return; }
  if (!canShoot() || ov._h) return; const [x, y] = bx(e.clientX, e.clientY); let at = -1, d = 78 * 78; G.st.forEach((s, i) => { const q = (s[1] - x) ** 2 + (s[2] - y) ** 2; if (s[5] && s[0] === turn() && q < d) { d = q; at = i; } }); if (at < 0) { const s = G.st[sel]; if (!s || !s[5] || s[0] !== turn()) return; at = sel; } sel = at; aim = { i: at, id: e.pointerId, x, y, v: null }; try { cv.setPointerCapture(e.pointerId); } catch (er) {} tone(420, .04, .1, 'triangle');
});
cv.addEventListener('pointermove', e => { if (X_) { if (S && S.ph === 'play') X_.move(e.pointerId, e.clientX, e.clientY); return; } if (!aim || e.pointerId !== aim.id) return; const [x, y] = bx(e.clientX, e.clientY), dx = aim.x - x, dy = aim.y - y, d = Math.sqrt(dx * dx + dy * dy), p = Math.min(1, d / 260); aim.v = d < 22 ? null : K.clampV(dx / d * p * K.VMAX, dy / d * p * K.VMAX); if (mode === 'net') Net.say({ aim: aim.v ? [aim.i, ...aim.v] : null }); });
addEventListener('keydown', e => { if (X_ && X_.key && S && S.ph === 'play' && !ov._h) X_.key(e.key); });
const up = (e, off) => { if (X_) { X_.up(e.pointerId); return; } if (!aim || e.pointerId !== aim.id) return; const a = aim; aim = null; if (mode === 'net') Net.say({ aim: null }); if (off || !a.v || !canShoot()) return; hit([turn(), a.i, a.v[0], a.v[1]]); };
cv.addEventListener('pointerup', e => up(e)); cv.addEventListener('pointercancel', e => up(e, true)); document.addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('touchmove', e => { if (!e.target.closest('#ov')) e.preventDefault(); }, { passive: false });
function demo() { G = K.setup(0, [2, 1]); [[3, 520, 470], [9, 470, 395], [0, 610, 640]].forEach(([i, x, y]) => { G.st[i][1] = x; G.st[i][2] = y; }); }
addEventListener('hashchange', () => { if (Net.hash() && mode !== 'net') enter(); }); addEventListener('resize', fit); fit(); demo(); view(); requestAnimationFrame(frame); ART.need(pick.game); ART.rest();
if (Net.ready !== 'wait') Net.on('ready'); // 화면 파일이 늦게 도착해 신호를 놓쳤을 때
if (/[?&]dev/.test(location.href)) window.__ak = { get S() { return S; }, get G() { return G; }, get me() { return me; }, get idle() { return idle(); }, get my() { return canShoot(); }, get seat() { return seat; }, A, hit, sx: (x, y) => sx(x, y), get mode() { return mode; }, get X() { return X_; }, area: () => A.area() };
}
