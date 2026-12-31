/* 두 폰을 바로 잇기(WebRTC, PeerJS). 방장이 방을 열고, 친구는 초대 링크의 #방이름 으로 들어온다.
   서로 자기 상태 전체를 보내므로 늦거나 끊겼다 이어져도 마지막 상태로 맞춰진다. */
(function () {
'use strict';
var N = { ready: 'wait', id: rid(9), st: 'home', vs: '', host: false, code: '', bad: '', net: false, mate: null, on: function () {} };
var peer = null, conn = null, my = {}, last = 0, dialAt = 0, tm = 0, downAt = 0, PRE = 'alkkagi-ddz-', tries = [], hidAt = 0, ping = null, seenP = 0;
function rid(n) { var a = new Uint8Array(n), s = ''; crypto.getRandomValues(a); a.forEach(function (x) { s += 'abcdefghjkmnpqrstuvwxyz23456789'[x % 31]; }); return s; }
function ok(x) { return typeof x === 'string' && /^[a-z0-9]{4,14}$/.test(x); }
function net(v) { if (v) downAt = 0; else if (!downAt) downAt = Date.now(); if (N.net !== v) { N.net = v; N.on('here'); } }
/* 가까운 STUN 을 여럿 두고, 직접 못 이을 때만 PeerJS 의 중계(TURN)로 돌아간다 */
var ICE = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }, { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }], iceCandidatePoolSize: 2 };
function open() { /* 중계 서버에 이름 올리기. 같은 표(token)를 쓰면 죽은 옛 연결을 바로 밀어낸다 */
  if (peer && !peer.destroyed) { if (peer.disconnected) try { peer.reconnect(); } catch (e) { drop(); } return; }
  var name = N.host ? PRE + N.code : PRE + 'g-' + N.id, p = peer = new Peer(name, Object.assign({ token: 't' + name.slice(-9), config: ICE }, window.PEER_OPT || {})); tries = [];
  p.on('open', function () { if (p !== peer) return; net(true); if (!N.host) dial(); });
  p.on('connection', function (c) { if (p === peer && N.host) hook(c); else c.close(); });
  p.on('disconnected', function () { if (p === peer) { net(false); setTimeout(function () { if (p === peer && N.st !== 'home') open(); }, 300); } });
  p.on('error', function (e) { if (p !== peer) return; if (e.type === 'peer-unavailable') { if (N.bad !== 'none') { N.bad = 'none'; N.on('here'); } if (Date.now() - dialAt > 400) dial(); } else if (e.type === 'browser-incompatible') { N.ready = 'no'; N.on('ready'); } else if (p.destroyed || e.type === 'unavailable-id') { drop(); net(false); } });
}
function drop() { var p = peer; peer = null; conn = null; tries = []; if (p) try { p.destroy(); } catch (e) { /* 무시 */ } }
function live() { return conn && conn.open && Date.now() - last < 3000; }
function dial() { /* 앞선 시도를 끊지 않고 겹쳐 걸어서 먼저 열리는 것을 쓴다 */
  if (N.host || !peer || !peer.open || live()) return; dialAt = Date.now(); var c = peer.connect(PRE + N.code, { reliable: true, serialization: 'json' }); if (!c) return;
  tries.push(c); if (tries.length > 7) shut(tries.shift()); hook(c);
}
function shut(c) { if (c && c !== conn) try { c.close(); } catch (e) { /* 무시 */ } }
function hook(c) {
  c.on('open', function () { if (!N.host) { if (live()) { shut(c); return; } conn = c; last = Date.now(); tries.forEach(shut); tries = []; } try { c.send(my); } catch (e) { /* 무시 */ } });
  c.on('data', function (d) { hear(c, d); }); c.on('error', function () {}); c.on('close', function () { if (c === conn) { conn = null; last = 0; dial(); } });
}
function hear(c, d) {
  if (!d || typeof d !== 'object' || N.st === 'home' || N.out) return; if (!N.host && c !== conn) return;
  if (d.full) { N.reset(); N.bad = 'full'; N.on('full'); return; } if (!ok(d.id) || d.id === N.id) return;
  if (N.host) {
    if (N.vs && d.id !== N.vs && N.mate) { c.send({ full: 1 }); setTimeout(function () { c.close(); }, 500); return; }
    if (d.st === 'home') { if (d.id !== N.vs) return; } else if (conn !== c) { var old = conn; conn = c; if (old) setTimeout(function () { old.close(); }, 100); }
    if (N.vs !== d.id) { N.vs = d.id; N.say({ vs: d.id }); }
  } else if (d.vs !== N.id && d.st !== 'home') return;
  last = Date.now(); N.bad = ''; if (d.p > 0) ping = [d.p, last]; if (Array.isArray(d.e) && d.e[0] !== seenP) { seenP = d.e[0]; var ms = last - d.e[0] - d.e[1]; if (ms >= 0 && ms < 9999) N.ms = Math.round(N.ms ? N.ms * 0.7 + ms * 0.3 : ms); }
  if (d.st === 'home') { N.out = true; N.mate = null; N.on('left'); return; }
  if (N.st === 'seek') { N.st = 'on'; N.vs = d.id; N.say({ st: 'on', vs: d.id }); N.on('match'); }
  var was = N.mate; N.mate = d; N.on(was ? 'got' : 'back');
}
function send() { clearTimeout(tm); tm = 0; my.p = Date.now(); if (ping) my.e = [ping[0], my.p - ping[1]]; if (conn && conn.open) try { conn.send(my); } catch (e) { /* 무시 */ } }
N.say = function (p) { Object.keys(p).forEach(function (k) { if (p[k] === null) delete my[k]; else my[k] = p[k]; }); if (!tm) tm = setTimeout(send, 33); return Promise.resolve(); };
setInterval(function () {
  if (N.st === 'home' || N.out) return; var t = Date.now(); open();
  if (N.mate && t - last > 5000) { N.mate = null; last = 0; N.on('gone'); if (N.host) { drop(); open(); } }
  if (N.mate && t % 5000 < 1000) route();
  if (N.st === 'seek' && downAt && t - downAt > 9000 && !N.slow) { N.slow = true; N.on('here'); } send();
}, 1000);
setInterval(function () { if (!N.host && N.st !== 'home' && !N.out && !N.mate && peer && peer.open && Date.now() - dialAt > 1000) dial(); }, 200);
function wake() { /* 카톡에 다녀오면 옛 연결은 겉만 살아 있을 때가 많다. 바로 새로 올린다 */
  if (document.hidden) { hidAt = Date.now(); return; } if (N.st === 'home' || N.out) return; if (Date.now() - hidAt > 1500 && Date.now() - last > 2500) drop(); hidAt = Date.now(); open(); dial(); send();
}
document.addEventListener('visibilitychange', wake); addEventListener('online', function () { if (N.st !== 'home' && !N.out && !live()) { drop(); open(); } });
function route() { /* 바로 이어졌는지, 돌아서 이어졌는지 */
  var pc = conn && conn.peerConnection; if (!pc || !pc.getStats) return; pc.getStats().then(function (r) { var by = {}, on = null; r.forEach(function (x) { by[x.id] = x; }); r.forEach(function (x) { if (x.type === 'transport' && x.selectedCandidatePairId) on = by[x.selectedCandidatePairId]; }); if (!on) r.forEach(function (x) { if (x.type === 'candidate-pair' && x.nominated && x.state === 'succeeded') on = x; }); if (on) N.relay = [on.localCandidateId, on.remoteCandidateId].some(function (i) { return by[i] && by[i].candidateType === 'relay'; }); }).catch(function () {});
}
function go(code, host, st) { N.st = st; N.host = host; N.code = code; N.bad = ''; N.slow = false; N.out = false; my = { id: N.id, st: st }; if (N.vs) my.vs = N.vs; N.ms = 0; N.relay = false; ping = null; last = 0; downAt = Date.now(); drop(); open(); }
N.seek = function (code) { N.reset(); N.vs = ''; N.id = rid(9); go(code || rid(8), !code, 'seek'); };
N.resume = function (o) { N.id = o.id; N.vs = o.vs; go(o.code, o.host, 'on'); };
N.reset = function () { /* 나간다고 알리고 끊는다 */
  my = { id: N.id, st: 'home', vs: N.vs }; send(); var p = peer; peer = null; conn = null; if (p) setTimeout(function () { p.destroy(); }, 600); N.st = 'home'; N.vs = ''; N.mate = null; N.out = false; N.net = false;
};
N.hash = function () { var h = location.hash.slice(1); return ok(h) ? h : ''; };
N.link = function () { return location.origin + location.pathname + '#' + N.code; };
window.Net = N; setTimeout(function () { N.ready = window.Peer && window.RTCPeerConnection ? 'ok' : 'no'; N.on('ready'); }, 0);
})();
