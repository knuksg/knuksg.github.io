/* 두 폰을 바로 잇기(WebRTC, PeerJS). 방장이 방을 열고, 친구는 초대 링크의 #방이름 으로 들어온다.
   서로 자기 상태 전체를 보내므로 늦거나 끊겼다 이어져도 마지막 상태로 맞춰진다. */
(function () {
'use strict';
var N = { ready: 'wait', id: rid(9), st: 'home', vs: '', host: false, code: '', bad: '', net: false, mate: null, on: function () {} };
var peer = null, conn = null, my = {}, last = 0, dialAt = 0, tm = 0, downAt = 0, PRE = 'alkkagi-ddz-';
function rid(n) { var a = new Uint8Array(n), s = ''; crypto.getRandomValues(a); a.forEach(function (x) { s += 'abcdefghjkmnpqrstuvwxyz23456789'[x % 31]; }); return s; }
function ok(x) { return typeof x === 'string' && /^[a-z0-9]{4,14}$/.test(x); }
function net(v) { if (v) downAt = 0; else if (!downAt) downAt = Date.now(); if (N.net !== v) { N.net = v; N.on('here'); } }
function open() { /* 중계 서버에 이름 올리기 */
  if (peer && !peer.destroyed) { if (peer.disconnected) try { peer.reconnect(); } catch (e) { drop(); } return; }
  var o = window.PEER_OPT || {}, p = peer = N.host ? new Peer(PRE + N.code, o) : new Peer(o);
  p.on('open', function () { if (p !== peer) return; net(true); if (!N.host) dial(); });
  p.on('connection', function (c) { if (p === peer && N.host) hook(c); else c.close(); });
  p.on('disconnected', function () { if (p === peer) net(false); });
  p.on('error', function (e) { if (p !== peer) return; if (e.type === 'peer-unavailable') { dialAt = Date.now() - 6000; N.bad = 'none'; N.on('here'); } else if (e.type === 'browser-incompatible') { N.ready = 'no'; N.on('ready'); } else if (p.destroyed || e.type === 'unavailable-id') { drop(); net(false); } });
}
function drop() { var p = peer; peer = null; if (p) try { p.destroy(); } catch (e) { /* 무시 */ } }
function dial() { if (!peer || !peer.open) return; dialAt = Date.now(); if (conn) try { conn.close(); } catch (e) { /* 무시 */ } conn = peer.connect(PRE + N.code, { reliable: true, serialization: 'json' }); if (conn) hook(conn); }
function hook(c) { c.on('open', function () { try { c.send(my); } catch (e) { /* 무시 */ } }); c.on('data', function (d) { hear(c, d); }); c.on('error', function () {}); }
function hear(c, d) {
  if (!d || typeof d !== 'object' || N.st === 'home' || N.out) return; if (!N.host && c !== conn) return;
  if (d.full) { N.reset(); N.bad = 'full'; N.on('full'); return; } if (!ok(d.id) || d.id === N.id) return;
  if (N.host) {
    if (N.vs && d.id !== N.vs && N.mate) { c.send({ full: 1 }); setTimeout(function () { c.close(); }, 500); return; }
    if (d.st === 'home') { if (d.id !== N.vs) return; } else if (conn !== c) { var old = conn; conn = c; if (old) setTimeout(function () { old.close(); }, 100); }
    if (N.vs !== d.id) { N.vs = d.id; N.say({ vs: d.id }); }
  } else if (d.vs !== N.id && d.st !== 'home') return;
  last = Date.now(); N.bad = '';
  if (d.st === 'home') { N.out = true; N.mate = null; N.on('left'); return; }
  if (N.st === 'seek') { N.st = 'on'; N.vs = d.id; N.say({ st: 'on', vs: d.id }); N.on('match'); }
  var was = N.mate; N.mate = d; N.on(was ? 'got' : 'back');
}
function send() { clearTimeout(tm); tm = 0; if (conn && conn.open) try { conn.send(my); } catch (e) { /* 무시 */ } }
N.say = function (p) { Object.keys(p).forEach(function (k) { if (p[k] === null) delete my[k]; else my[k] = p[k]; }); if (!tm) tm = setTimeout(send, 33); return Promise.resolve(); };
setInterval(function () {
  if (N.st === 'home' || N.out) return; var t = Date.now(); open();
  if (N.mate && t - last > 5000) { N.mate = null; dialAt = 0; N.on('gone'); }
  if (!N.host && !N.mate && peer && peer.open && t - dialAt > 8000) dial();
  if (N.st === 'seek' && downAt && t - downAt > 9000 && !N.slow) { N.slow = true; N.on('here'); } send();
}, 1000);
document.addEventListener('visibilitychange', function () { if (!document.hidden && N.st !== 'home' && !N.out) { open(); if (!N.host && !N.mate) dial(); send(); } });
function go(code, host, st) { N.st = st; N.host = host; N.code = code; N.bad = ''; N.slow = false; N.out = false; my = { id: N.id, st: st }; if (N.vs) my.vs = N.vs; downAt = Date.now(); drop(); conn = null; open(); }
N.seek = function (code) { N.reset(); N.vs = ''; N.id = rid(9); go(code || rid(8), !code, 'seek'); };
N.resume = function (o) { N.id = o.id; N.vs = o.vs; go(o.code, o.host, 'on'); };
N.reset = function () { /* 나간다고 알리고 끊는다 */
  my = { id: N.id, st: 'home', vs: N.vs }; send(); var p = peer; peer = null; conn = null; if (p) setTimeout(function () { p.destroy(); }, 600); N.st = 'home'; N.vs = ''; N.mate = null; N.out = false; N.net = false;
};
N.hash = function () { var h = location.hash.slice(1); return ok(h) ? h : ''; };
N.link = function () { return location.origin + location.pathname + '#' + N.code; };
window.Net = N; setTimeout(function () { N.ready = window.Peer && window.RTCPeerConnection ? 'ok' : 'no'; N.on('ready'); }, 0);
})();
