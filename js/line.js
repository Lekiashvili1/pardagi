// A small MQTT 3.1.1 client over WebSocket, with just what the game needs: publish,
// subscribe, and messages the server keeps for whoever arrives later. One Line is
// one public relay server; it reconnects by itself for as long as it is wanted.
(function (root) {
  'use strict';
  const enc = new TextEncoder(), dec = new TextDecoder();
  const str = s => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };

  function packet(head, body) {
    const size = [];
    let n = body.length;
    do { let b = n % 128; n = Math.floor(n / 128); if (n) b |= 128; size.push(b); } while (n);
    const out = new Uint8Array(1 + size.length + body.length);
    out[0] = head; out.set(size, 1); out.set(body, 1 + size.length);
    return out;
  }

  class Line {
    // hooks: message(topic, text, kept, line), state(line), calm() = no hurry, another server is up
    constructor(url, hooks) {
      this.url = url; this.hooks = hooks; this.up = false; this.dead = false;
      this.topics = new Set(); this.waiting = new Map(); this.nextId = 0; this.tries = 0;
      this.beat = setInterval(() => this.check(), 20000);
      this.open();
    }
    open() {
      if (this.dead) return;
      clearTimeout(this.again); this.again = 0;
      let ws;
      try { ws = new WebSocket(this.url, 'mqtt'); } catch { this.retry(); return; }
      this.ws = ws; this.buf = new Uint8Array(0); this.heard = Date.now();
      ws.binaryType = 'arraybuffer';
      const slow = setTimeout(() => { if (this.ws === ws && !this.up) ws.close(); }, 9000);
      ws.onopen = () => ws.send(packet(0x10, [...str('MQTT'), 4, 2, 0, 50, ...str('pardagi' + Math.random().toString(36).slice(2, 14))]));
      ws.onmessage = e => { if (this.ws === ws) { this.heard = Date.now(); this.feed(new Uint8Array(e.data)); } };
      ws.onerror = () => {};
      ws.onclose = () => { clearTimeout(slow); if (this.ws === ws) this.lost(); };
    }
    lost() {
      const was = this.up;
      this.up = false; this.ws = null;
      for (const w of this.waiting.values()) { clearTimeout(w.timer); w.no(new Error('lost')); }
      this.waiting.clear();
      this.retry();
      if (was) this.hooks.state(this);
    }
    retry() {
      if (this.dead || this.again) return;
      const ms = Math.min(this.hooks.calm?.() ? 120000 : 20000, 800 * 2 ** Math.min(this.tries++, 8)) * (0.7 + Math.random() * 0.6);
      this.again = setTimeout(() => { this.again = 0; this.open(); }, ms);
    }
    check() { // a phone that slept can hold a dead connection without knowing it
      if (!this.up) return;
      if (Date.now() - this.heard > 48000) { this.ws.close(); this.lost(); return; }
      this.send(packet(0xC0, []));
    }
    wake() { // the page is in front again, or the network is back
      if (this.dead) return;
      if (!this.up) { if (!this.ws || Date.now() - this.heard > 9000) { this.tries = 0; const old = this.ws; this.ws = null; old?.close(); this.open(); } return; }
      const ws = this.ws, asked = Date.now();
      this.send(packet(0xC0, []));
      setTimeout(() => { if (this.ws === ws && this.heard < asked) { ws.close(); this.tries = 0; this.lost(); } }, 3500);
    }
    send(bytes) { try { this.ws?.send(bytes); } catch { /* it will reconnect */ } }

    feed(data) {
      const all = new Uint8Array(this.buf.length + data.length);
      all.set(this.buf); all.set(data, this.buf.length);
      let at = 0;
      for (;;) {
        let i = at + 1, size = 0, mult = 1, b;
        if (all.length < at + 2) break;
        do { if (i >= all.length || i > at + 4) { b = 128; break; } b = all[i++]; size += (b & 127) * mult; mult *= 128; } while (b & 128);
        if (b & 128 || all.length < i + size) break;
        this.take(all[at], all.subarray(i, i + size));
        at = i + size;
      }
      this.buf = all.slice(at);
    }
    take(head, body) {
      const kind = head >> 4;
      if (kind === 2) {
        if (body[1] !== 0) { this.ws.close(); return; }
        this.up = true; this.tries = 0;
        for (const t of this.topics) this.ask(t);
        this.hooks.state(this);
      } else if (kind === 3) {
        const qos = (head >> 1) & 3, n = body[0] << 8 | body[1], topic = dec.decode(body.subarray(2, 2 + n));
        let at = 2 + n;
        if (qos) { this.send(packet(0x40, [body[at], body[at + 1]])); at += 2; }
        if (body.length - at < 40000) this.hooks.message(topic, dec.decode(body.subarray(at)), !!(head & 1), this);
      } else if (kind === 4) {
        const id = body[0] << 8 | body[1], w = this.waiting.get(id);
        if (w) { this.waiting.delete(id); clearTimeout(w.timer); w.ok(); }
      }
    }
    id() { this.nextId = this.nextId % 65000 + 1; return this.nextId; }
    ask(topic) { const id = this.id(); this.send(packet(0x82, [id >> 8, id & 255, ...str(topic), 1])); }

    subscribe(topic) { if (!this.topics.has(topic)) { this.topics.add(topic); if (this.up) this.ask(topic); } }
    unsubscribe(topic) { if (this.topics.delete(topic) && this.up) { const id = this.id(); this.send(packet(0xA2, [id >> 8, id & 255, ...str(topic)])); } }
    // Resolves once the server says it has the message.
    publish(topic, text, kept = true) {
      if (!this.up) return Promise.reject(new Error('down'));
      return new Promise((ok, no) => {
        const id = this.id();
        this.waiting.set(id, { ok, no, timer: setTimeout(() => { this.waiting.delete(id); no(new Error('slow')); }, 9000) });
        this.send(packet(0x32 | (kept ? 1 : 0), [...str(topic), id >> 8, id & 255, ...enc.encode(text)]));
      });
    }
    whisper(topic, text) { if (this.up) this.send(packet(0x30, [...str(topic), ...enc.encode(text)])); } // may get lost, and nobody minds
    close() {
      this.dead = true; clearInterval(this.beat); clearTimeout(this.again);
      const ws = this.ws; this.ws = null; this.up = false;
      if (ws) { try { ws.send(packet(0xE0, [])); } catch { /* already closing */ } ws.close(); }
      for (const w of this.waiting.values()) { clearTimeout(w.timer); w.no(new Error('closed')); }
      this.waiting.clear();
    }
  }
  root.Line = Line;
})(typeof self !== 'undefined' ? self : globalThis);
