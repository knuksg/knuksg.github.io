/* 알까기 말고 다른 게임들. 껍데기(ui.js)가 A 를 넘겨주고 start / tick / paint / down·move·up / hear 를 부른다.
   0번(host)은 아래쪽, 1번은 위쪽이 자기 자리이고, 손님 화면은 뒤집어 그린다. tick 은 판이 끝나면 이긴 쪽(0, 1, 비김 2)을 돌려준다. */
{
const TAU = 6.2832, clamp = (v, a, b) => v < a ? a : v > b ? b : v, int = (x, a, b) => Number.isInteger(x) && x >= a && x <= b, hyp = (x, y) => Math.sqrt(x * x + y * y);
const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
const svg = s => `<svg viewBox="0 0 100 100" aria-hidden="true">${s}</svg>`;
const dot = (x, y, r, w) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${w ? '#f7f2e6' : '#222429'}" stroke="#0006" stroke-width="2"/>`;
const wood = (g, B, n, mar) => { const l = g.createLinearGradient(0, 0, B, B); l.addColorStop(0, '#f0c67c'); l.addColorStop(1, '#d59c4c'); g.fillStyle = l; g.fillRect(0, 0, B, B); let s = 5; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 90; i++) { const x = r() * B; g.strokeStyle = r() < .5 ? '#a8692418' : '#fff0c820'; g.lineWidth = 1 + r() * 3; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + r() * 22 - 11, B * .3, x + r() * 22 - 11, B * .7, x, B); g.stroke(); } };

/* ==================== 에어하키 ==================== */
/* 퍽은 그 퍽이 있는 쪽 폰이 계산한다(내 앞의 퍽은 늘 바로 맞는다). 가운데를 넘으면 상대에게 넘긴다. */
const hockey = (() => {
  const W = 600, H = 1000, PR = 27, MR = 48, GW = 124, VM = 1750, base = '<rect width="100" height="100" rx="8" fill="#8f2b24"/><path d="M4 50H96" stroke="#e8bf62" stroke-width="3"/><circle cx="50" cy="50" r="15" fill="none" stroke="#e8bf62" stroke-width="3"/>', coin = (x, y) => `<circle cx="${x}" cy="${y}" r="8" fill="#f0c33c" stroke="#7a5410" stroke-width="2"/>`;
  const M = [{ name: '기본', text: '엽전 하나로 겨뤄요', svg: svg(base + coin(62, 66)) }, { name: '엽전 둘', text: '정신없이 두 개!', svg: svg(base + coin(30, 66) + coin(70, 36)) }, { name: '말뚝', text: '가운데 말뚝에 튕겨요', svg: svg(base + dot(26, 50, 7, 1) + dot(74, 50, 7, 1)) }, { name: '넓은 골대', text: '골이 펑펑 터져요', svg: svg(base + '<path d="M14 97H86M14 3H86" stroke="#fff" stroke-width="6"/>') }];
  let A, P, m, mate, hold = {}, done, acc, sent, out, img = null, key = '', hot = 0, gw = GW, u = 1, R0 = { x: 0, y: 0 }, spark = [], heat = 0;
  const pegs = () => A.S.map === 2 ? [[130, 500, 30], [470, 500, 30]] : [];
  const mine = w => A.mode !== 'net' || w === A.me, fl = () => A.mode === 'net' && A.me === 1;
  function start(a) {
    A = a; done = -1; out = 0; acc = 0; sent = 0; hold = {}; spark = []; heat = 0; gw = A.S.map === 3 ? 190 : GW; const y = A.S.first ? 350 : 650, o = A.S.first;
    P = A.S.map === 1 ? [{ x: 220, y: 650, o: 0 }, { x: 380, y: 350, o: 1 }] : [{ x: 300, y, o }]; P.forEach(p => { p.vx = p.vy = p.ex = p.ey = 0; p.q = 0; p.tr = []; });
    m = [{ x: 300, y: 860, tx: 300, ty: 860, vx: 0, vy: 0 }, { x: 300, y: 140, tx: 300, ty: 140, vx: 0, vy: 0 }]; tell();
  }
  const tell = () => { if (A.mode === 'net') A.say([A.S.k, Math.round(m[A.me].x), Math.round(m[A.me].y), out, ...P.flatMap(p => [p.o, p.q, Math.round(p.x), Math.round(p.y), Math.round(p.vx), Math.round(p.vy)])]); };
  function knock(p, cx, cy, r, vx, vy, big) {
    const dx = p.x - cx, dy = p.y - cy, d = hyp(dx, dy); if (d >= r || d === 0) return; const nx = dx / d, ny = dy / d; p.x = cx + nx * r; p.y = cy + ny * r; const v = (p.vx - vx) * nx + (p.vy - vy) * ny; if (v < 0) { p.vx -= 1.88 * v * nx; p.vy -= 1.88 * v * ny; bang(-v, p, big); }
  }
  function bang(v, p, big) { if (v < 60) return; A.clack(v * 1.3); if (v > 500) spark.push({ x: p.x, y: p.y, t: performance.now(), z: v / 40 }); if (big && v > 900) A.shake(90); }
  function step(p, dt, full) { // full: 채에도 맞는다
    p.x += p.vx * dt; p.y += p.vy * dt; const f = 1 - .12 * dt; p.vx *= f; p.vy *= f;
    if (full) m.forEach((s, w) => { if (mine(w)) knock(p, s.x, s.y, PR + MR, s.vx, s.vy, true); }); pegs().forEach(q => knock(p, q[0], q[1], PR + q[2], 0, 0));
    if (p.x < PR) { p.x = PR; if (p.vx < 0) { bang(-p.vx, p); p.vx *= -.94; } } if (p.x > W - PR) { p.x = W - PR; if (p.vx > 0) { bang(p.vx, p); p.vx *= -.94; } }
    const mouth = Math.abs(p.x - 300) < gw - PR * .5; if (!mouth) { if (p.y < PR && p.y > -PR) { p.y = PR; if (p.vy < 0) { bang(-p.vy, p); p.vy *= -.94; } } if (p.y > H - PR && p.y < H + PR) { p.y = H - PR; if (p.vy > 0) { bang(p.vy, p); p.vy *= -.94; } } }
    const s = hyp(p.vx, p.vy), c = VM + Math.min(500, heat * 8); if (s > c) { p.vx *= c / s; p.vy *= c / s; }
  }
  function tick(dt, t) {
    heat += dt; m.forEach((s, w) => { if (A.mode === 'bot' && w === 1) think(dt); const px = s.x, py = s.y; if (mine(w)) { s.x = s.tx; s.y = s.ty; } else { const k = 1 - Math.exp(-28 * dt); s.x += (s.tx - s.x) * k; s.y += (s.ty - s.y) * k; } s.nx = s.x; s.ny = s.y; s.px = px; s.py = py; const d = Math.max(dt, .004), vx = (s.x - px) / d, vy = (s.y - py) / d, v = hyp(vx, vy), z = v > 2300 ? 2300 / v : 1; s.vx = vx * z; s.vy = vy * z; });
    if (done < 0 && !out) { const n = Math.max(1, Math.min(24, Math.ceil(dt * 400))), h = Math.min(dt, .06) / n; for (let i = 1; i <= n; i++) { m.forEach(s => { s.x = s.px + (s.nx - s.px) * i / n; s.y = s.py + (s.ny - s.py) * i / n; }); P.forEach(p => step(p, h, A.mode !== 'net' || p.o === A.me)); } }
    P.forEach(p => { const k = Math.exp(-11 * dt); p.ex *= k; p.ey *= k;
      const sd = p.y > 500 ? 0 : 1; if (sd !== p.sd) { p.sd = sd; p.st = 0; } p.st += dt; if (p.st > 8 && done < 0 && !out && (A.mode !== 'net' || p.o === A.me)) { p.ex = p.ey = p.vx = p.vy = 0; p.x = 300; p.y = sd ? 650 : 350; p.sd = 1 - sd; p.st = 0; p.tr = []; if (A.mode === 'net') { p.o = 1 - A.me; p.q++; sent = 0; } A.note('너무 오래 잡았어요', '상대에게 넘어가요', 1000); A.tone(300, .2, .2, 'square', 200); }
      if (A.mode === 'net') { if (p.o !== A.me) { p.y = clamp(p.y, -PR * 2, H + PR * 2); return; } if (A.me === 0 ? p.y < 468 : p.y > 532) { p.o = 1 - A.me; p.q++; sent = 0; } }
      if (done < 0 && (p.y > H + PR || p.y < -PR)) { const lose = p.y > 500 ? 0 : 1; if (A.mode !== 'net' || A.host) { if (mine(lose)) done = 1 - lose; } else if (lose === A.me) out = 1; if (done >= 0 || out) { sent = 0; A.tone(520, .3, .25, 'sawtooth', 130); A.buzz(80); } } });
    if (A.mode === 'net' && t - sent > 30) { sent = t; tell(); } return done;
  }
  function think(dt) { // 컴퓨터 채
    const s = m[1], lv = A.lv, sp = [520, 900, 1500][lv]; let b = P[0]; P.forEach(p => { if (p.y < b.y) b = p; }); let gx = 300 + (b.x - 300) * .55, gy = 130; if (b.y < 480 && b.vy < 420) { if (s.y < b.y - 34) { gx = b.x + (b.x - 300) * .1 + Math.sin(heat * 3) * 14; gy = b.y + 20; } else { gx = b.x + (b.x < 300 ? 90 : -90); gy = b.y - 110; } } else if (b.vy < -60 && lv) { const q = (b.y - 150) / -b.vy; gx = clamp(b.x + b.vx * Math.min(q, .9), 80, 520); }
    const dx = gx - s.tx, dy = gy - s.ty, d = hyp(dx, dy), k = d > sp * dt ? sp * dt / d : 1; s.tx = clamp(s.tx + dx * k, MR, W - MR); s.ty = clamp(s.ty + dy * k, MR, 500 - MR);
  }
  function hear(p) {
    const g = p.g; if (!Array.isArray(g) || g[0] !== A.S.k || g.length < 4 + P.length * 6 || !g.every(Number.isFinite)) return; const o = 1 - A.me, s = m[o]; s.tx = clamp(g[1], MR, W - MR); s.ty = o ? clamp(g[2], MR, 500 - MR) : clamp(g[2], 500 + MR, H - MR); if (g[3] === 1 && A.host && done < 0) done = 0;
    P.forEach((p, i) => { const [w, q, x, y, vx, vy] = g.slice(4 + i * 6, 10 + i * 6); if (q < p.q || (q === p.q && p.o === A.me) || (w !== 0 && w !== 1)) return; const nx = clamp(x, 0, W), ny = clamp(y, -80, H + 80); p.ex += p.x - nx; p.ey += p.y - ny; if (hyp(p.ex, p.ey) > 260) p.ex = p.ey = 0; p.x = nx; p.y = ny; p.vx = clamp(vx, -2400, 2400); p.vy = clamp(vy, -2400, 2400); p.o = w; p.q = q; });
  }
  const at = (x, y) => { const q = [(x - R0.x) / u, (y - R0.y) / u]; return fl() ? [W - q[0], H - q[1]] : q; };
  const put = (w, x, y) => { m[w].tx = clamp(x, MR, W - MR); m[w].ty = w ? clamp(y + 46, MR, 500 - MR) : clamp(y - 46, 500 + MR, H - MR); };
  const down = (id, x, y) => { const q = at(x, y), w = A.mode === 'two' ? (q[1] < 500 ? 1 : 0) : A.me; if (Object.values(hold).includes(w)) return; hold[id] = w; put(w, ...q); }, move = (id, x, y) => { if (id in hold) put(hold[id], ...at(x, y)); }, up = id => { delete hold[id]; };
  function table() {
    const c = img = sheet((W * u + 60) * A.dpr, (H * u + 60) * A.dpr), g = c.getContext('2d'); g.scale(A.dpr, A.dpr); g.translate(30, 30); g.scale(u, u); const q = 1 / u, b = 16 * q > 26 ? 26 : 16 * q;
    g.shadowColor = '#000a'; g.shadowBlur = 22 * A.dpr; g.shadowOffsetY = 12 * A.dpr; g.fillStyle = '#4a2413'; g.beginPath(); g.roundRect(-b, -b, W + b * 2, H + b * 2, 34); g.fill(); g.shadowColor = 'transparent'; g.strokeStyle = '#8a5229'; g.lineWidth = 5; g.stroke();
    const l = g.createLinearGradient(0, 0, W, H); l.addColorStop(0, '#a5352c'); l.addColorStop(.5, '#8a2720'); l.addColorStop(1, '#a5352c'); g.fillStyle = l; g.beginPath(); g.roundRect(0, 0, W, H, 22); g.fill(); g.save(); g.clip(); g.strokeStyle = '#ffd98a14'; g.lineWidth = 2; for (let y = 0; y < H + 60; y += 52) for (let x = (y / 52 % 2) * 45; x < W + 60; x += 90) for (const r of [44, 30, 16]) { g.beginPath(); g.arc(x, y, r, 3.1416, TAU); g.stroke(); } g.restore();
    g.strokeStyle = '#e8bf62'; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 500); g.lineTo(W, 500); g.stroke(); g.beginPath(); g.arc(300, 500, 92, 0, TAU); g.stroke(); g.lineWidth = 3; for (const y of [0, H]) { g.beginPath(); g.arc(300, y, gw + 30, 0, TAU); g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip(); g.beginPath(); g.arc(300, y, gw + 30, 0, TAU); g.stroke(); g.restore(); g.fillStyle = '#130806'; g.beginPath(); g.roundRect(300 - gw, y ? H - 5 : -b - 2, gw * 2, b + 7, 8); g.fill(); g.fillStyle = '#fff'; g.fillRect(300 - gw, y ? H - 7 : 1, gw * 2, 6); }
    pegs().forEach(p => { g.fillStyle = '#0005'; g.beginPath(); g.arc(p[0] + 3, p[1] + 7, p[2], 0, TAU); g.fill(); const h = g.createRadialGradient(p[0] - 9, p[1] - 11, 2, p[0], p[1], p[2]); h.addColorStop(0, '#fff3c9'); h.addColorStop(.5, '#d9a83e'); h.addColorStop(1, '#6d470f'); g.fillStyle = h; g.beginPath(); g.arc(p[0], p[1], p[2], 0, TAU); g.fill(); });
  }
  function paint(cx, t) {
    const a = A.area(), q = [a.x, a.y, a.w, a.h, A.S.map, A.dpr].join(); u = Math.min((a.w - 20) / W, (a.h - 26) / H); R0 = { x: a.x + (a.w - W * u) / 2, y: a.y + (a.h - H * u) / 2 }; if (key !== q) { key = q; table(); } cx.drawImage(img, R0.x - 30, R0.y - 30, W * u + 60, H * u + 60);
    cx.save(); cx.translate(R0.x, R0.y); if (fl()) { cx.translate(W * u, H * u); cx.scale(-1, -1); } cx.scale(u, u); const s = fl() ? -1 : 1;
    P.forEach(p => { const x = p.x + p.ex, y = p.y + p.ey; p.tr.push([x, y]); if (p.tr.length > 9) p.tr.shift(); p.tr.forEach((q, i) => { cx.globalAlpha = i / 34; cx.fillStyle = '#ffe28a'; cx.beginPath(); cx.arc(q[0], q[1], PR * (.4 + i / 15), 0, TAU); cx.fill(); }); cx.globalAlpha = 1; cx.fillStyle = '#0006'; cx.beginPath(); cx.arc(x + 4 * s, y + 8 * s, PR, 0, TAU); cx.fill(); cx.fillStyle = '#7a5410'; cx.beginPath(); cx.arc(x, y, PR, 0, TAU); cx.fill(); cx.fillStyle = '#f3c843'; cx.beginPath(); cx.arc(x, y, PR - 3, 0, TAU); cx.fill(); cx.strokeStyle = '#a87a1c'; cx.lineWidth = 3; cx.beginPath(); cx.arc(x, y, PR - 8, 0, TAU); cx.stroke(); cx.fillStyle = '#5a2016'; cx.fillRect(x - 6, y - 6, 12, 12); });
    m.forEach((o, w) => { cx.fillStyle = '#0006'; cx.beginPath(); cx.arc(o.x + 5 * s, o.y + 11 * s, MR, 0, TAU); cx.fill(); const c = w ? ['#fffdf6', '#e9e1cf', '#b3a78e'] : ['#5b5f68', '#26282d', '#08090a'], r = (z, y0, n) => { const h = cx.createRadialGradient(o.x - z * .35 * s, o.y - z * .4 * s + y0, z * .05, o.x, o.y + y0, z); h.addColorStop(0, c[n]); h.addColorStop(1, c[n + 1]); cx.fillStyle = h; cx.beginPath(); cx.arc(o.x, o.y + y0, z, 0, TAU); cx.fill(); }; r(MR, 0, 1); cx.strokeStyle = w ? '#b5342b' : '#e8bf62'; cx.lineWidth = 4; cx.beginPath(); cx.arc(o.x, o.y, MR - 8, 0, TAU); cx.stroke(); r(MR * .5, -5 * s, 0); });
    spark = spark.filter(f => t - f.t < 260); spark.forEach(f => { const k = (t - f.t) / 260; cx.strokeStyle = `rgba(255,244,190,${1 - k})`; cx.lineWidth = 6 * (1 - k); cx.beginPath(); cx.arc(f.x, f.y, 26 + k * f.z * 2, 0, TAU); cx.stroke(); }); cx.restore();
  }
  return { name: '에어하키', need: 5, rest: 1700, num: 'score', maps: M, icon: svg(base + dot(50, 82, 12, 0) + dot(50, 18, 12, 1) + coin(60, 58)), how: '<p>내 채를 손가락으로 끌어서 <b>엽전을 쳐요</b>. 둘이 동시에 움직여요.</p><p>상대 골대에 넣으면 1점, <b>5점</b>을 먼저 내면 이겨요.</p><p>골을 먹은 쪽 앞에 엽전이 놓여요. 8초 넘게 붙잡고 있으면 상대에게 넘어가요.</p>', start, tick, hear, paint, down, move, up, turn: () => -1, sub: () => '5점 먼저!', intro: () => A.S.sc[0] + A.S.sc[1] ? null : ['시작!', '5점을 먼저 내요'], win: w => w ? '골!' : '골 먹었어요', dbg: () => ({ P, m }) };
})();

/* ==================== 오목 ==================== */
/* 둔 자리 목록(S.mv)만 있으면 판을 그대로 만들 수 있다. 0~224 놓기, 300+ 지우기, -1 쉬기 */
const omok = (() => {
  const N = 15, LIM = 40, DR = [[1, 0], [0, 1], [1, 1], [1, -1]], grid = '<rect width="100" height="100" rx="6" fill="#e2ae62"/><path d="M14 4V96M38 4V96M62 4V96M86 4V96M4 14H96M4 38H96M4 62H96M4 86H96" stroke="#8a5a24" stroke-width="2"/>';
  const M = [{ name: '기본', text: '다섯 개를 먼저 이어요', svg: svg(grid + dot(38, 62, 11, 0) + dot(62, 38, 11, 1)) }, { name: '지우개', text: '한 번, 상대 돌을 지워요', svg: svg(grid + '<g transform="rotate(-25 50 50)"><rect x="24" y="36" width="52" height="28" rx="5" fill="#f3efe6" stroke="#555" stroke-width="2"/><path d="M24 41a5 5 0 0 1 5-5H50V64H29a5 5 0 0 1-5-5Z" fill="#c2412f"/></g>') }, { name: '막힌 판', text: '못 놓는 자리가 있어요', svg: svg(grid + '<path d="M30 54l16 16m0-16l-16 16M54 30l16 16m0-16l-16 16" stroke="#b5342b" stroke-width="6" stroke-linecap="round"/>') }];
  let A, b, seen, cur, er, used, line, left, wt, img = null, key = '', B = 300, X = 0, Y = 0, pop = {}, pend = -9;
  const turn = () => (A.S.first + A.S.mv.length) % 2, my = () => A.S.ph === 'play' && !line && pend !== A.S.mv.length && (A.mode === 'two' || turn() === A.me), fl = () => A.mode === 'net' && A.me === 1;
  function wipe() { b = new Int8Array(N * N).fill(-1); used = [0, 0]; line = null; seen = 0; if (A.S.map === 2) { let s = A.S.k % 2147483646 + 1; const r = () => (s = s * 16807 % 2147483647) / 2147483647; r(); r(); for (let i = 0; i < 9;) { const c = r() * 225 | 0; if (c !== 112 && b[c] === -1) { b[c] = 9; i++; } } } }
  function start(a) { A = a; wipe(); cur = -1; er = false; left = LIM; wt = 0; pop = {}; pend = -9; A.S.t = LIM; sync(true); }
  function sync(q) { // 목록을 따라 둔다
    if (A.S.mv.length < seen) wipe(); while (seen < A.S.mv.length) { const v = A.S.mv[seen], w = (A.S.first + seen) % 2; seen++; if (v >= 300) { b[v - 300] = -1; used[w] = 1; if (!q) { pop[v - 300] = performance.now(); A.tone(400, .25, .2, 'sawtooth', 100); } } else if (v >= 0) { b[v] = w; if (!q) { pop[v] = performance.now(); A.clack(900); } line = five(v, w) || line; } if (!q) { cur = -1; er = false; if (v === -1) A.note('시간 끝!', '', 700); } } pend = pend < seen ? -9 : pend; if (!q) A.bars();
  }
  const five = (c, w) => { const x = c % N, y = c / N | 0; for (const [a, d] of DR) { const l = [c]; for (const s of [1, -1]) for (let i = 1; i < N; i++) { const X = x + a * i * s, Y = y + d * i * s; if (X < 0 || Y < 0 || X >= N || Y >= N || b[Y * N + X] !== w) break; l.push(Y * N + X); } if (l.length >= 5) return l; } return null; };
  const ok = (v, w) => int(v, 0, 224) ? b[v] === -1 : int(v, 300, 524) ? A.S.map === 1 && !used[w] && b[v - 300] === 1 - w : false;
  function put(v) { if (!my() || !ok(v, turn())) return; if (A.host) { A.S.mv.push(v); left = LIM; A.S.t = LIM; sync(); A.push(); } else { pend = A.S.mv.length; A.send([A.S.k, pend, v]); A.bars(); } }
  function hear(p) { const s = p.s; if (A.host && Array.isArray(s) && s[0] === A.S.k && s[1] === A.S.mv.length && turn() === 1 && !line && ok(s[2], 1)) { A.S.mv.push(s[2]); left = LIM; A.S.t = LIM; sync(); A.push(); } }
  function tick(dt, t) {
    if (!A.host) return -1; if (line) return b[line[0]]; if (!b.includes(-1) || A.S.mv.length >= 280) return 2; if (A.mode !== 'two') { left -= dt; const s = clamp(Math.ceil(left), 0, 99); if (s !== A.S.t) { A.S.t = s; if (A.mode === 'net') A.push(); else A.bars(); if (s <= 5 && s && turn() === A.me) A.tone(1200, .05, .12, 'square'); } if (left < (turn() === A.me ? 0 : -2.5)) { A.S.mv.push(-1); left = LIM; A.S.t = LIM; sync(); A.push(); return -1; } }
    if (A.mode === 'bot' && turn() === 1) { if (!wt) wt = t + 700; else if (t > wt) { wt = 0; A.S.mv.push(think()); left = LIM; A.S.t = LIM; sync(); A.push(); } } return -1;
  }
  function worth(c, w) { // 여기에 두면 얼마나 좋은가
    const x = c % N, y = c / N | 0; let s = 0, th = 0; for (const [a, d] of DR) { let n = 1, o = 0, g = 0; for (const k of [1, -1]) { let gap = false; for (let i = 1; i < 6; i++) { const X = x + a * i * k, Y = y + d * i * k, v = X < 0 || Y < 0 || X >= N || Y >= N ? 9 : b[Y * N + X]; if (v === w) { if (gap) g++; else n++; } else if (v === -1) { if (gap) { break; } gap = true; o++; } else break; } } if (n >= 5) return 1e6; const m = Math.min(4, n + g * .9); if (n === 4) { s += o === 2 ? 50000 : o ? 5000 : 0; th += o ? 1 : 0; } else if (m >= 3.6 && o) { s += 4500; th++; } else if (m >= 2.8) { s += o === 2 ? 4000 : o ? 350 : 0; if (o === 2) th++; } else if (m >= 1.9) s += o === 2 ? 220 : o ? 40 : 0; else s += o * 5; } if (th > 1) s += 20000; return s;
  }
  function think() { let best = 112, bs = -1; const nz = [.75, .25, .02][A.lv]; if (b.every(v => v !== 0 && v !== 1)) return b[112] === -1 ? 112 : 113; for (let c = 0; c < 225; c++) { if (b[c] !== -1) continue; const x = c % N, y = c / N | 0, a = worth(c, 1), d = worth(c, 0), s = (Math.max(a * 1.15, d) + Math.min(a, d) * .4 + 7 - Math.max(Math.abs(x - 7), Math.abs(y - 7))) * (1 - Math.random() * nz * (a >= 1e6 || d >= 1e6 ? A.lv ? 0 : .6 : 1)); if (s > bs) { bs = s; best = c; } } if (A.S.map === 1 && !used[1] && A.lv) { const l = []; b.forEach((v, c) => { if (v === -1 && worth(c, 0) >= 1e6) l.push(c); }); if (l.length > 1 && bs < 1e6 * 1.1) { let z = -1, zs = 99; b.forEach((v, c) => { if (v !== 0) return; b[c] = -1; let k = 0; l.forEach(e => { if (worth(e, 0) >= 1e6) k++; }); b[c] = 0; if (k < zs) { zs = k; z = c; } }); if (z >= 0 && zs < 2) return 300 + z; } } return best; }
  const xy = c => { const x = c % N, y = c / N | 0, q = B / N; return fl() ? [X + (N - .5 - x) * q, Y + (N - .5 - y) * q] : [X + (x + .5) * q, Y + (y + .5) * q]; };
  function hit(px, py) { const q = B / N; let x = Math.floor((px - X) / q), y = Math.floor((py - Y) / q); if (x < -1 || y < -1 || x > N || y > N) return -1; x = clamp(x, 0, N - 1); y = clamp(y, 0, N - 1); return fl() ? 224 - (y * N + x) : y * N + x; }
  let dn = null;
  const down = (i, x, y) => { if (!my()) return; const c = hit(x, y); if (c < 0) return; dn = { i, c, x, y, was: cur }; pickAt(c); }, move = (i, x, y) => { if (dn && dn.i === i && hyp(x - dn.x, y - dn.y) > 8) { dn.was = -1; const c = hit(x, y); if (c >= 0) pickAt(c); } }, up = i => { if (dn && dn.i === i) { const same = dn.was === cur && cur >= 0; dn = null; if (same) act('put'); } };
  const pickAt = c => { const v = er ? 300 + c : c; if (ok(v, turn()) && cur !== c) { cur = c; A.tone(500, .02, .06); A.bars(); } };
  const act = a => { if (a === 'put' && cur >= 0) put(er ? 300 + cur : cur); if (a === 'er') { er = !er; cur = -1; A.bars(); } };
  function paint(cx, t) {
    const a = A.area(); B = Math.min(a.w - 14, a.h); X = a.x + (a.w - B) / 2; Y = a.y + (a.h - B) / 2; const k = [B, A.dpr].join(), q = B / N, r = q * .46; if (k !== key) { key = k; img = sheet(B * A.dpr, B * A.dpr); const g = img.getContext('2d'); g.scale(A.dpr, A.dpr); wood(g, B); g.strokeStyle = '#3a2410'; g.lineWidth = Math.max(1, B / 420); g.beginPath(); for (let i = 0; i < N; i++) { const p = (i + .5) * q; g.moveTo(q / 2, p); g.lineTo(B - q / 2, p); g.moveTo(p, q / 2); g.lineTo(p, B - q / 2); } g.stroke(); g.fillStyle = '#3a2410'; for (const i of [3, 7, 11]) for (const j of [3, 7, 11]) { g.beginPath(); g.arc((i + .5) * q, (j + .5) * q, B / 130, 0, TAU); g.fill(); } }
    cx.fillStyle = '#0006'; cx.fillRect(X + 2, Y + 8, B, B + 6); cx.fillStyle = '#7a4a1c'; cx.fillRect(X - 3, Y, B + 6, B + 10); cx.drawImage(img, X, Y, B, B);
    b.forEach((v, c) => { if (v === -1) return; const [x, y] = xy(c); if (v === 9) { cx.fillStyle = '#7a1f18'; cx.beginPath(); cx.roundRect(x - r * .8, y - r * .8, r * 1.6, r * 1.6, 3); cx.fill(); cx.strokeStyle = '#ffd9a0'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(x - r * .4, y - r * .4); cx.lineTo(x + r * .4, y + r * .4); cx.moveTo(x + r * .4, y - r * .4); cx.lineTo(x - r * .4, y + r * .4); cx.stroke(); return; } const e = pop[c] ? clamp((t - pop[c]) / 140, 0, 1) : 1; A.stone(v, x, y, r * (1.5 - .5 * e)); });
    const lm = A.S.mv[A.S.mv.length - 1]; if (lm >= 0) { const [x, y] = xy(lm % 300); cx.strokeStyle = '#e2392c'; cx.lineWidth = 3; cx.beginPath(); if (lm < 300) cx.arc(x, y, r * .42, 0, TAU); else { cx.moveTo(x - r * .5, y - r * .5); cx.lineTo(x + r * .5, y + r * .5); cx.moveTo(x + r * .5, y - r * .5); cx.lineTo(x - r * .5, y + r * .5); } cx.stroke(); }
    if (cur >= 0 && my()) { const [x, y] = xy(cur); cx.strokeStyle = '#d9271c'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(X, y); cx.lineTo(X + B, y); cx.moveTo(x, Y); cx.lineTo(x, Y + B); cx.stroke(); cx.globalAlpha = .75; if (!er) A.stone(turn(), x, y, r * 1.1); cx.globalAlpha = 1; cx.lineWidth = 3; cx.beginPath(); cx.arc(x, y, r * (1.35 + .12 * Math.sin(t / 140)), 0, TAU); cx.stroke(); }
    if (line) line.forEach(c => { const [x, y] = xy(c); cx.strokeStyle = `rgba(226,57,44,${.6 + .4 * Math.sin(t / 120)})`; cx.lineWidth = 5; cx.beginPath(); cx.arc(x, y, r * 1.05, 0, TAU); cx.stroke(); });
  }
  const bar = () => my() ? (A.S.map === 1 && !used[turn()] ? `<button class="ic ${er ? 'y' : ''}" data-a="x" data-x="er">지우개</button>` : '') + (cur >= 0 ? `<button class="ic r" data-a="x" data-x="put">${er ? '지우기' : '놓기'}</button>` : '') : '';
  return { name: '오목', need: 1, rest: 2600, maps: M, icon: svg(grid + dot(14, 86, 10, 0) + dot(38, 62, 10, 0) + dot(62, 38, 10, 0) + dot(86, 14, 10, 0) + dot(38, 38, 10, 1) + dot(62, 62, 10, 1)), how: '<p>번갈아 돌을 놓아 가로, 세로, 대각선으로 <b>다섯 개를 먼저 이으면</b> 이겨요.</p><p>놓을 곳을 누르면 미리 보여요. <b>한 번 더 누르거나 놓기</b>를 눌러야 진짜로 놓여요.</p><p>한 번에 40초예요. 지우개 판에서는 딱 한 번 상대 돌을 지울 수 있어요.</p>', start, tick, hear, sync: () => sync(), paint, down, move, up, act, bar, turn: () => line ? -1 : turn(), clock: true, sub: w => turn() === w && !line ? w === A.me || A.mode === 'two' ? '내 차례' : '생각하는 중' : A.S.map === 1 && !used[w] ? '지우개 있음' : '기다리는 중', intro: () => ['오목', A.mode === 'two' ? `${turn() ? '흰' : '검은'} 돌 먼저!` : turn() === A.me ? '나 먼저!' : '상대부터 놓아요'], dbg: () => ({ b, line, think, my: my(), put }) };
})();
window.GAMES = [null, hockey, omok];
}
