// CLICKRETINA Poker — game server. No npm packages needed: plain Node.js (v18+).
// Serves the page from ./public and runs every table over WebSocket at /ws.
'use strict';
const http = require('http');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { Room, cleanName, cleanCfg } = require('./public/engine.js');

const PORT = process.env.PORT || 3000;
const PUB = path.join(__dirname, 'public');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.json': 'application/json' };
const MAX_ROOMS = 500;
const rooms = new Map(); // code -> { room, clients:Set<client> }

/* ---------- static files ---------- */
const server = http.createServer((req, res) => {
  const url = decodeURIComponent((req.url || '/').split('?')[0]);
  if (url === '/health') { res.writeHead(200, { 'content-type': 'text/plain' }); return res.end('ok ' + rooms.size); }
  let file = path.normalize(path.join(PUB, url === '/' ? 'index.html' : url));
  if (!file.startsWith(PUB)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { // unknown paths fall back to the game page (so /ABCDE style links still open it)
      return fs.readFile(path.join(PUB, 'index.html'), (e2, d2) => {
        if (e2) { res.writeHead(404); return res.end('not found'); }
        res.writeHead(200, { 'content-type': TYPES['.html'], 'cache-control': 'no-cache' }); res.end(d2);
      });
    }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache' });
    res.end(data);
  });
});

/* ---------- minimal WebSocket (RFC 6455) ---------- */
class Socket {
  constructor(sock) {
    this.sock = sock; this.buf = Buffer.alloc(0); this.frag = null; this.alive = true; this.open = true;
    this.onmessage = () => {}; this.onclose = () => {};
    sock.setNoDelay(true);
    sock.on('data', d => { this.buf = Buffer.concat([this.buf, d]); try { this.parse(); } catch (e) { this.close(); } });
    sock.on('close', () => this.end());
    sock.on('error', () => this.end());
  }
  parse() {
    while (this.buf.length >= 2) {
      const b0 = this.buf[0], b1 = this.buf[1], fin = b0 & 0x80, op = b0 & 0x0f, masked = b1 & 0x80;
      let len = b1 & 0x7f, off = 2;
      if (len === 126) { if (this.buf.length < 4) return; len = this.buf.readUInt16BE(2); off = 4; }
      else if (len === 127) { if (this.buf.length < 10) return; len = Number(this.buf.readBigUInt64BE(2)); off = 10; }
      if (len > 64 * 1024) return this.close();
      let mask = null;
      if (masked) { if (this.buf.length < off + 4) return; mask = this.buf.subarray(off, off + 4); off += 4; }
      if (this.buf.length < off + len) return;
      const pl = Buffer.from(this.buf.subarray(off, off + len));
      if (mask) for (let i = 0; i < pl.length; i++) pl[i] ^= mask[i & 3];
      this.buf = this.buf.subarray(off + len);
      if (op === 0x8) return this.close();
      if (op === 0x9) { this.raw(0x8A, pl); continue; }
      if (op === 0xA) { this.alive = true; continue; }
      if (op === 0x1 || op === 0x0) {
        this.frag = this.frag ? Buffer.concat([this.frag, pl]) : pl;
        if (this.frag.length > 64 * 1024) return this.close();
        if (fin) { const t = this.frag.toString('utf8'); this.frag = null; this.onmessage(t); }
      }
    }
  }
  raw(op, payload) {
    if (!this.open) return;
    const n = payload.length; let h;
    if (n < 126) h = Buffer.from([op, n]);
    else if (n < 65536) { h = Buffer.alloc(4); h[0] = op; h[1] = 126; h.writeUInt16BE(n, 2); }
    else { h = Buffer.alloc(10); h[0] = op; h[1] = 127; h.writeBigUInt64BE(BigInt(n), 2); }
    try { this.sock.write(Buffer.concat([h, payload])); } catch (e) { this.end(); }
  }
  send(obj) { this.raw(0x81, Buffer.from(JSON.stringify(obj))); }
  close() { if (this.open) { this.raw(0x88, Buffer.alloc(0)); } this.end(); }
  end() { if (!this.open) return; this.open = false; try { this.sock.destroy(); } catch (e) {} this.onclose(); }
}

server.on('upgrade', (req, sock) => {
  const key = req.headers['sec-websocket-key'];
  if ((req.url || '').split('?')[0] !== '/ws' || !key) { sock.destroy(); return; }
  const accept = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + accept + '\r\n\r\n');
  onClient(new Socket(sock));
});

/* ---------- game protocol ---------- */
const sockets = new Set();
function newCode() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let t = 0; t < 50; t++) { let c = ''; for (let i = 0; i < 5; i++) c += A[crypto.randomInt(A.length)]; if (!rooms.has(c)) return c; }
  return null;
}
function flush(entry) {
  const { room, clients } = entry;
  if (!room.dirty) return;
  room.dirty = false;
  for (const c of clients) c.ws.send({ t: 'state', s: room.view(c.pid) });
}
function broadcast(entry, msg) { for (const c of entry.clients) c.ws.send(msg); }
function attach(client, code) {
  const entry = rooms.get(code);
  if (!entry) return client.ws.send({ t: 'err', code: 'noroom', msg: 'Room nahi mila — code check karo' });
  detach(client);
  client.code = code; entry.clients.add(client); entry.room.connect(client.pid, client.name);
  client.ws.send({ t: 'joined', code, chat: entry.room.chat });
  flush(entry);
}
function detach(client) {
  if (!client.code) return;
  const entry = rooms.get(client.code); client.code = null;
  if (!entry) return;
  entry.clients.delete(client); entry.room.disconnect(client.pid); flush(entry);
}
function onClient(ws) {
  const client = { ws, pid: null, name: 'Player', code: null, n: 0, t0: Date.now() };
  sockets.add(ws);
  ws.onclose = () => { sockets.delete(ws); detach(client); };
  ws.onmessage = text => {
    // simple flood guard: 40 messages per 5 seconds
    const now = Date.now(); if (now - client.t0 > 5000) { client.t0 = now; client.n = 0; }
    if (++client.n > 40) return;
    let m; try { m = JSON.parse(text); } catch (e) { return; }
    if (!m || typeof m !== 'object') return;
    if (m.t === 'hello') {
      const tok = String(m.token || '').slice(0, 100);
      if (tok.length < 16) return ws.close();
      client.pid = 'u' + crypto.createHash('sha256').update(tok).digest('hex').slice(0, 14); // public id, token stays secret
      client.name = cleanName(m.name);
      return ws.send({ t: 'hello', pid: client.pid });
    }
    if (!client.pid) return;
    if (m.t === 'create') {
      if (rooms.size >= MAX_ROOMS) return ws.send({ t: 'err', msg: 'Server full hai, thodi der baad try karo' });
      const code = newCode(); if (!code) return;
      const room = new Room(code, cleanCfg(m.cfg), client.pid);
      const entry = { room, clients: new Set() };
      room.emit = (t, payload) => broadcast(entry, Object.assign({ t }, payload));
      rooms.set(code, entry);
      return attach(client, code);
    }
    if (m.t === 'join') return attach(client, String(m.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5));
    if (m.t === 'leaveRoom') return detach(client);
    if (m.t === 'name') { client.name = cleanName(m.name); }
    const entry = client.code && rooms.get(client.code);
    if (!entry) return;
    entry.room.handle(client.pid, m);
    flush(entry);
  };
}

/* ---------- clocks ---------- */
setInterval(() => {
  const now = Date.now();
  for (const [code, entry] of rooms) {
    entry.room.tick(now); flush(entry);
    if (entry.clients.size === 0 && now - entry.room.last > 3 * 60 * 60 * 1000) rooms.delete(code); // empty for 3h → close
  }
}, 250);
setInterval(() => { // keep connections alive through proxies, drop dead ones
  for (const ws of sockets) { if (!ws.alive) { ws.close(); continue; } ws.alive = false; ws.raw(0x89, Buffer.alloc(0)); }
}, 25000);

server.listen(PORT, () => console.log('CLICKRETINA Poker running on http://localhost:' + PORT));
