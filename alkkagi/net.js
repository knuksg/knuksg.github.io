/* 두 폰 잇기. 길이 여럿이고 먼저 닿는 길로 바로 시작한다.
   1) 중계: 공개 MQTT 서버(m0, m1, m2)를 거쳐 상태를 주고받는다. 통신사가 직접 연결을 막아도 된다.
   2) 직접(p2p, WebRTC): 뒤에서 시도하다가 이어지면 그쪽으로 갈아탄다. 더 빠르다.
   서로 자기 상태 전체를 번호(n)와 함께 보내므로 겹치거나 빠지거나 늦게 와도 괜찮다. */
(function () {
'use strict';
var N = { ready: 'wait', id: rid(9), st: 'home', vs: '', host: false, code: '', bad: '', net: false, mate: null, ms: 0, on: function () {} };
var PRE = 'alkkagi-ddz-', URLS = window.MQ_URLS || ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
var ICE = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }, { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }] };
var my = {}, peer = null, conn = null, tries = [], mq = [], at = {}, best = '', seen = {}, last = 0, num = 0, dialAt = 0, dials = 0, tm = 0, relAt = 0, relTm = 0, since = 0, hidAt = 0, ping = null, seenP = 0;
function rid(n) { var a = new Uint8Array(n), s = ''; crypto.getRandomValues(a); a.forEach(function (x) { s += 'abcdefghjkmnpqrstuvwxyz23456789'[x % 31]; }); return s; }
function ok(x) { return typeof x === 'string' && /^[a-z0-9]{4,14}$/.test(x); }
function now() { return Date.now(); }
function active() { return N.st !== 'home' && !N.out; }
function net() { var v = !!(peer && peer.open) || mq.some(function (m) { return m.up; }); if (N.net !== v) { N.net = v; N.on('here'); } }
function p2p() { return conn && conn.open && now() - (at.p2p || 0) < 3000; }

/* ----- 작은 MQTT 3.1.1 (QoS 0) ----- */
function Mq(url, via) {
  var M = { up: false }, ws = null, buf = new Uint8Array(0), dead = false, beat = 0, E = new TextEncoder(), T = new TextDecoder(), topic = PRE + N.code + '/';
  function str(s) { var b = E.encode(s); return [b.length >> 8, b.length & 255].concat(Array.from(b)); }
  function pack(h, body) { var l = body.length, o = [h]; do { var b = l % 128; l = l / 128 | 0; o.push(l ? b | 128 : b); } while (l); var u = new Uint8Array(o.length + body.length); u.set(o); u.set(body, o.length); return u; }
  function open() {
    if (dead) return; try { ws = new WebSocket(url, 'mqtt'); } catch (e) { return; } var w = ws; w.binaryType = 'arraybuffer'; buf = new Uint8Array(0);
    w.onopen = function () { w.send(pack(16, str('MQTT').concat([4, 2, 0, 40], str('ak' + rid(12))))); };
    w.onmessage = function (e) { var a = new Uint8Array(e.data), b = new Uint8Array(buf.length + a.length); b.set(buf); b.set(a, buf.length); buf = b; read(w); };
    w.onclose = function () { if (w !== ws) return; M.up = false; net(); clearInterval(beat); setTimeout(open, 2000); };
  }
  function read(w) {
    for (;;) { var i = 1, l = 0, m = 1, b; do { if (i >= buf.length || i > 4) return; b = buf[i++]; l += (b & 127) * m; m *= 128; } while (b & 128); if (buf.length < i + l) return; var t = buf[0] >> 4, p = buf.subarray(i, i + l); buf = buf.slice(i + l);
      if (t === 2 && p[1] === 0) { w.send(pack(130, [0, 1].concat(str(topic + (N.host ? 'g' : 'h')), [0]))); beat = setInterval(function () { if (w.readyState === 1) w.send(new Uint8Array([192, 0])); }, 20000); } if (t === 9) { M.up = true; net(); flush(); }
      if (t === 3) { var d = null; try { d = JSON.parse(T.decode(p.subarray(2 + (p[0] << 8 | p[1])))); } catch (e) { /* 무시 */ } hear(via, d); } }
  }
  M.send = function (o) { if (M.up && ws.readyState === 1) ws.send(pack(48, str(topic + (N.host ? 'h' : 'g')).concat(Array.from(E.encode(JSON.stringify(o)))))); };
  M.close = function () { dead = true; M.up = false; clearInterval(beat); if (ws) { ws.onclose = null; try { ws.close(); } catch (e) { /* 무시 */ } } };
  open(); return M;
}

/* ----- PeerJS: 직접 연결 ----- */
function name() { return N.host ? PRE + N.code : PRE + 'g-' + N.id; }
function open() {
  if (!window.Peer) return; if (peer && !peer.destroyed) { if (peer.disconnected) try { peer.reconnect(); } catch (e) { peer = null; } return; }
  var p, me = name(); try { p = peer = new Peer(me, Object.assign({ token: 't' + me.slice(-9), config: ICE }, window.PEER_OPT || {})); } catch (e) { return; } /* 같은 표(token)면 죽은 옛 연결을 바로 밀어낸다 */
  p.on('open', function () { if (p !== peer) return; net(); flush(); dial(); });
  p.on('connection', function (c) { if (p === peer && N.host) hook(c); else c.close(); });
  p.on('disconnected', function () { if (p === peer) { net(); setTimeout(function () { if (p === peer && active()) open(); }, 300); } });
  p.on('error', function (e) { if (p !== peer) return; if (e.type === 'peer-unavailable') return; if (p.destroyed || e.type === 'unavailable-id') { peer = null; try { p.destroy(); } catch (x) { /* 무시 */ } net(); } });
}
function dial() {
  if (N.host || !peer || !peer.open || p2p() || window.NO_P2P) return; dialAt = now(); dials++; var c; try { c = peer.connect(PRE + N.code, { reliable: true, serialization: 'json' }); } catch (e) { return; } if (!c) return;
  tries.push(c); if (tries.length > 5) shut(tries.shift()); hook(c);
}
function shut(c) { if (c && c !== conn) try { c.close(); } catch (e) { /* 무시 */ } }
function hook(c) {
  c.on('open', function () { if (!N.host) { if (p2p()) { shut(c); return; } conn = c; tries.forEach(shut); tries = []; } try { c.send(stamp()); } catch (e) { /* 무시 */ } });
  c.on('data', function (d) { hear('p2p', d, c); }); c.on('error', function () {}); c.on('close', function () { if (c === conn) { conn = null; at.p2p = 0; flush(); } });
}

/* ----- 듣기 ----- */
function hear(via, d, c) {
  if (!d || typeof d !== 'object' || !active()) return; if (c && !N.host && c !== conn) return;
  if (d.full) { if (d.full !== N.id || N.host) return; N.reset(); N.bad = 'full'; N.on('full'); return; }
  if (!ok(d.id) || d.id === N.id || !(d.n > 0)) return; var t = now();
  if (N.host) {
    if (N.vs && d.id !== N.vs) { if (d.st === 'home') return; if (N.mate) { var no = { full: d.id }; if (c) { c.send(no); setTimeout(function () { c.close(); }, 500); } else mq.forEach(function (m) { m.send(no); }); return; } }
    if (d.st === 'home' && !N.vs) return; if (c && conn !== c) { var old = conn; conn = c; if (old) setTimeout(function () { old.close(); }, 100); }
    if (N.vs !== d.id) { N.vs = d.id; N.say({ vs: d.id }); }
  } else if (d.vs !== N.id) return;
  at[via] = t; if (d.n <= (seen[d.id] || 0)) return; seen[d.id] = d.n; if (via !== 'p2p') best = via; last = t; N.bad = '';
  if (d.p > 0) ping = [d.p, t]; if (Array.isArray(d.e) && d.e[0] !== seenP) { seenP = d.e[0]; var ms = t - d.e[0] - d.e[1]; if (ms >= 0 && ms < 9999) N.ms = Math.round(N.ms ? N.ms * 0.7 + ms * 0.3 : ms); }
  if (d.st === 'home') { N.out = true; N.mate = null; N.on('left'); return; }
  if (N.st === 'seek') { N.st = 'on'; N.vs = d.id; N.say({ st: 'on', vs: d.id }); N.on('match'); }
  var was = N.mate; N.mate = d; N.on(was ? 'got' : 'back');
}

/* ----- 보내기 ----- */
function stamp() { num = Math.max(num + 1, now()); my.n = num; my.p = now(); if (ping) my.e = [ping[0], my.p - ping[1]]; return my; }
function relay(all) {
  relAt = now(); var one = !all && best && now() - (at[best] || 0) < 2500 ? best : ''; mq.forEach(function (m, i) { if (!one || one === 'm' + i) m.send(my); });
}
function flush(all) {
  clearTimeout(tm); tm = 0; if (N.st === 'home' && !all) return; stamp(); if (conn && conn.open) try { conn.send(my); } catch (e) { /* 무시 */ } if (p2p() && !all) return;
  var w = 90 - (now() - relAt); if (all || w <= 0) relay(all); else if (!relTm) relTm = setTimeout(function () { relTm = 0; if (N.st !== 'home') { stamp(); relay(); } }, w); /* 중계는 천천히 */
}
N.say = function (p) { Object.keys(p).forEach(function (k) { if (p[k] === null) delete my[k]; else my[k] = p[k]; }); if (!tm) tm = setTimeout(flush, 33); return Promise.resolve(); };
function drop() { var p = peer; peer = conn = null; tries = []; if (p) try { p.destroy(); } catch (e) { /* 무시 */ } mq.forEach(function (m) { m.close(); }); mq = []; }
function up() { open(); if (!mq.length && window.WebSocket) mq = URLS.map(function (u, i) { return Mq(u, 'm' + i); }); }
setInterval(function () {
  if (!active()) return; var t = now(); open(); if (N.mate && t - last > 5000) { N.mate = null; last = 0; N.on('gone'); drop(); up(); } if (N.mate && t % 5000 < 1000) route();
  if (N.st === 'seek' && !N.mate) N.on('here'); flush();
}, 1000);
setInterval(function () { if (active() && !N.host && now() - dialAt > (N.mate ? dials < 8 ? 4000 : 30000 : 1500)) dial(); }, 250);
function wake() { /* 카톡에 다녀오면 옛 연결은 겉만 살아 있을 때가 많다. 바로 새로 올린다 */
  if (document.hidden) { hidAt = now(); return; } if (!active()) return; if (now() - hidAt > 1500 && now() - last > 2500) drop(); hidAt = now(); up(); flush();
}
document.addEventListener('visibilitychange', wake); addEventListener('pageshow', function (e) { if (e.persisted && active()) { drop(); up(); } }); addEventListener('online', function () { if (active() && now() - last > 2500) { drop(); up(); } });
function route() { var pc = conn && conn.peerConnection; N.relay = !p2p(); if (N.relay || !pc || !pc.getStats) return; pc.getStats().then(function (r) { var by = {}, on = null; r.forEach(function (x) { by[x.id] = x; if (x.type === 'candidate-pair' && x.nominated && x.state === 'succeeded') on = x; }); if (on) N.relay = [on.localCandidateId, on.remoteCandidateId].some(function (i) { return by[i] && by[i].candidateType === 'relay'; }); }).catch(function () {}); }
function go(code, host, st) { N.st = st; N.host = host; N.code = code; N.bad = ''; N.out = false; my = { id: N.id, st: st }; if (N.vs) my.vs = N.vs; N.ms = 0; N.relay = true; ping = null; last = 0; best = ''; at = {}; seen = {}; dials = 0; since = now(); drop(); up(); }
N.seek = function (code) { N.reset(); N.vs = ''; N.id = rid(9); go(code || rid(8), !code, 'seek'); };
N.resume = function (o) { N.id = o.id; N.vs = o.vs; go(o.code, o.host, 'on'); };
N.reset = function () { /* 나간다고 알리고 끊는다 */
  if (N.st !== 'home') { my = { id: N.id, st: 'home', vs: N.vs }; flush(true); } var p = peer, q = mq; peer = conn = null; mq = []; tries = []; setTimeout(function () { if (p) p.destroy(); q.forEach(function (m) { m.close(); }); }, 600); N.st = 'home'; N.vs = ''; N.mate = null; N.out = false; N.net = false;
};
N.wait = function () { return N.st === 'home' ? 0 : (now() - since) / 1000 | 0; };
N.diag = function () { return '연결 서버 ' + mq.filter(function (m) { return m.up; }).length + '/' + URLS.length + ' · 직접 연결 ' + (peer && peer.open ? '시도 ' + dials + '번' : '준비 중') + ' · ' + N.wait() + '초째'; };
N.hash = function () { var h = location.hash.slice(1); return ok(h) ? h : ''; };
N.link = function () { return location.origin + location.pathname + '#' + N.code; };
window.Net = N; setTimeout(function () { N.ready = window.WebSocket ? 'ok' : 'no'; N.on('ready'); }, 0);
})();
