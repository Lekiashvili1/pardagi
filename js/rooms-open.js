// Tables on the open internet. There is no game server: small documents are kept on
// several public relay servers at once, and on the phones of the people playing.
// A document only ever moves forward, so the newest copy wins, and whoever has a
// newer one than a server does hands it over. A server may also forget things (some
// free ones do): the players at a table hand everything to whoever arrives.
{
  'use strict';
  const SERVERS = ['wss://broker.hivemq.com:8884/mqtt', 'wss://iot.coreflux.cloud:443/mqtt', 'wss://broker.connectmq.com:8084/mqtt', 'wss://broker.emqx.io:8084/mqtt'];
  const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), test = new URLSearchParams(local ? location.search : ''); // only for trying it out on one computer
  const urls = test.get('servers')?.split(',') || SERVERS, haste = +test.get('haste') || 1;
  const ROOT = 'pardagi/v2/', BEAT = 25000 / haste, HOUR = 36e5;
  const T = id => `${ROOT}t/${id}`, SEAT = (id, u) => `${ROOT}s/${id}/${u}`, NEAR = id => `${ROOT}p/${id}`;

  /* ---------- who this phone is, and the tables it sits at ---------- */
  const memory = {};
  const get = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return memory[k] ?? null; } };
  const put = (k, v) => { memory[k] = v; try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private browsing */ } };
  const uid = get('pardagi.me') || Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 6);
  put('pardagi.me', uid);
  let kept = get('pardagi.tables') || {};
  function keep() {
    const ids = Object.keys(kept).sort((a, b) => kept[b].at - kept[a].at);
    for (const id of ids.slice(8)) delete kept[id];
    put('pardagi.tables', kept);
  }

  /* ---------- the relay servers ---------- */
  let lines = null, statusHook = null;
  const docs = new Map(); // topic -> the newest document seen
  const rank = { open: 0, play: 1, done: 2 };
  const isTable = topic => topic.startsWith(ROOT + 't/');
  function newer(a, b, table) { // is a newer than b?
    if (!b) return true;
    if (table) return rank[a.state] !== rank[b.state] ? rank[a.state] > rank[b.state] : a.r > b.r;
    return a.moves.length !== b.moves.length ? a.moves.length > b.moves.length : a.r > b.r; // moves are only ever added: a shorter page comes from a phone that lost some
  }
  const stamp = old => Math.max(Date.now(), (old?.r || 0) + 1);

  function connect() {
    if (lines) return;
    lines = urls.map(u => new Line(u, { message, state, calm: () => lines?.some(l => l.up) }));
  }
  function state(line) {
    line.has = new Map();
    if (line.up) { // give the server a moment to send what it kept, then fill the gaps
      for (const topic of wanted()) line.subscribe(topic);
      setTimeout(() => { if (line.up) for (const topic of ours()) tell(line, topic); }, 1500);
      if (here) line.whisper(NEAR(here.id), JSON.stringify({ u: uid, q: 1 }));
    } else if (lines && !lines.some(l => l.up)) lines.forEach(l => l.wake()); // the last one went: try them all at once
    statusHook?.();
  }
  function tell(line, topic, again) {
    const d = docs.get(topic);
    if (d && (again || newer(d, line.has?.get(topic), isTable(topic)))) { line.has?.set(topic, d); line.publish(topic, JSON.stringify(d)).catch(() => line.has?.delete(topic)); }
  }
  // Resolves true as soon as one server has it. With no connection it still counts:
  // the phone keeps the document and hands it over when a server is back.
  function publish(topic, d) {
    docs.set(topic, d);
    for (const line of lines || []) if (line.up) tell(line, topic);
  }
  function clear(topic, only) { for (const line of only ? [only] : lines || []) if (line.up) line.publish(topic, '').catch(() => {}); }

  function sound(d, topic) { // is this a document this game could have written?
    if (!d || typeof d !== 'object' || !Number.isFinite(d.r)) return false;
    if (isTable(topic)) return d.state in rank && d.host && typeof d.host === 'object' && (d.state === 'open' || (Array.isArray(d.seats) && d.seats.length >= 2 && d.seats.length <= 4 && d.seats.every(s => s && typeof s === 'object')));
    return Array.isArray(d.moves) && d.moves.length < 200;
  }
  function message(topic, text, stored, line) {
    if (topic.startsWith(ROOT + 'p/')) return nearby(topic, text, line);
    if (!text) { // taken down
      line.has?.delete(topic);
      if (isTable(topic) && docs.get(topic)?.state === 'open' && docs.get(topic).host.id !== uid) { docs.delete(topic); changed(topic, true); }
      return;
    }
    let d;
    try { d = JSON.parse(text); } catch { return; }
    if (!sound(d, topic)) return;
    line.has?.set(topic, d);
    const have = docs.get(topic);
    if (newer(d, have, isTable(topic))) { docs.set(topic, d); changed(topic); }
    else if (have !== d && newer(have, d, isTable(topic)) && ours().includes(topic)) tell(line, topic);
  }

  /* ---------- the table this phone is at ---------- */
  let here = null; // { id, tell, since, seen: Map, mine }
  const wanted = () => [...(listeners.size ? [T('+')] : []), ...(here ? [T(here.id), SEAT(here.id, '+'), NEAR(here.id)] : [])];
  const ours = () => (here ? [T(here.id), ...[...docs.keys()].filter(k => k.startsWith(SEAT(here.id, '')))] : []);

  function changed(topic, gone) {
    if (isTable(topic)) { clearTimeout(changed.timer); changed.timer = setTimeout(() => listeners.forEach(f => f()), 60); }
    if (here && (topic === T(here.id) || topic.startsWith(SEAT(here.id, '')))) {
      const mine = docs.get(SEAT(here.id, uid));
      if (topic === SEAT(here.id, uid) && here.mine && mine !== here.mine) mergeMine(mine);
      show(gone && topic === T(here.id));
    }
  }
  // The same person twice (the link opened again, or a phone that lost its memory): put
  // both pages together. Whichever side does it, the result is the same, so it settles.
  const union = (x, y) => [...new Set([...(x || []), ...(y || [])])].sort((p, q) => p - q);
  const unions = (x, y) => Object.fromEntries([...new Set([...Object.keys(x || {}), ...Object.keys(y || {})])].sort().map(k => [k, union(x?.[k], y?.[k])]));
  function mergeMine(other) {
    const m = here.mine, a = m.moves, b = other.moves, txt = JSON.stringify;
    const moves = Array.from({ length: Math.max(a.length, b.length) }, (_, i) => {
      if (!a[i] || !b[i] || txt(a[i]) === txt(b[i])) return a[i] || b[i] || 0;
      return (a.length !== b.length ? a.length > b.length : txt(a[i]) < txt(b[i])) ? a[i] : b[i];
    });
    const both = { moves, back: union(m.back, other.back), auto: unions(m.auto, other.auto) };
    here.mine = { ...other, ...both };
    if (txt(both) === txt({ moves: b, back: union(other.back), auto: unions(other.auto) })) { docs.set(SEAT(here.id, uid), here.mine); return; }
    here.mine.r = stamp(other); publish(SEAT(here.id, uid), here.mine);
  }
  function show(gone) {
    const id = here.id, doc = docs.get(T(id)) || null, people = new Map();
    for (const [k, d] of docs) if (k.startsWith(SEAT(id, ''))) people.set(k.split('/').at(-1), d);
    if (doc && doc.state === 'play' && doc.seats.some(s => s.id === uid)) { kept[id] = { at: Date.now(), t: doc, s: Object.fromEntries(people) }; keep(); }
    else if (doc?.state === 'done' && kept[id]) { delete kept[id]; keep(); }
    here.tell({ doc, people, gone: !!gone });
  }
  // Presence: a whisper now and then. Whoever arrives asks (q), and gets an answer from
  // everyone: that they are here, and the pages of this game, in case the server forgot.
  function saw(u) { if (here && u !== uid) { const was = away(u); here.seen.set(u, Date.now()); if (was) show(); } }
  function nearby(topic, text, line) {
    let m;
    try { m = JSON.parse(text); } catch { return; }
    if (!here || topic !== NEAR(here.id) || !m || m.u === uid) return;
    saw(m.u);
    if (!m.q) return;
    (line.askers ||= new Set()).add(m.u);
    line.answer ||= setTimeout(() => answer(line), 150 + Math.random() * 150); // one answer for all who ask in the same moment
  }
  function answer(line) {
    const askers = line.askers;
    line.askers = null; line.answer = 0;
    if (!here || !line.up) return;
    if (!document.hidden) line.whisper(NEAR(here.id), JSON.stringify({ u: uid }));
    for (const topic of ours()) { // everyone sends their own page, and the pages of those who are not here or who ask
      const writer = isTable(topic) ? docs.get(topic)?.host.id : topic.split('/').at(-1);
      if (writer === uid || away(writer) || askers.has(writer)) tell(line, topic, true);
    }
  }
  function whisper(q) { if (here && !document.hidden) for (const line of lines || []) line.whisper(NEAR(here.id), JSON.stringify(q ? { u: uid, q: 1 } : { u: uid })); }
  function away(u) {
    if (!here || u === uid) return false;
    const last = here.seen.get(u);
    return last ? Date.now() - last > 70000 / haste : Date.now() - here.since > 12000 / haste;
  }
  setInterval(() => {
    whisper();
    const d = here && docs.get(T(here.id));
    if (d?.state === 'open' && d.host.id === uid && !document.hidden) publish(T(here.id), { ...d, r: stamp(d) }); // still waiting for players
  }, BEAT);
  function wake() { if (!document.hidden) { lines?.forEach(l => l.wake()); whisper(true); } }
  document.addEventListener('visibilitychange', wake);
  addEventListener('online', wake); addEventListener('pageshow', wake);

  /* ---------- the list of tables ---------- */
  const listeners = new Set();
  function list() {
    const now = Date.now(), out = [];
    for (const [topic, d] of docs) {
      if (!isTable(topic)) continue;
      const id = topic.slice(ROOT.length + 2), age = now - d.r, mine = d.state === 'play' && d.seats.some(s => s.id === uid);
      const old = d.state === 'open' ? 24 * HOUR : d.state === 'play' ? 14 * 24 * HOUR : HOUR;
      if (age > old) { // sweep up behind games long over
        docs.delete(topic); clear(topic);
        for (const s of d.seats || []) if (s.id) clear(SEAT(id, s.id));
      } else if (mine || (d.state === 'open' && age < HOUR / 3)) out.push({ id, ...d, quiet: d.state === 'open' && age > 75000 });
    }
    return out.sort((a, b) => b.r - a.r);
  }

  window.Rooms = {
    kind: 'open',
    async open() { connect(); return { uid, canWrite: true }; },
    get up() { return !!lines?.some(l => l.up); },
    onStatus(f) { statusHook = f; },
    newId: () => Math.random().toString(36).slice(2, 8) + Math.random().toString(36).slice(2, 4),
    tables(f) {
      connect(); // again, after a rest
      const g = () => f(list());
      listeners.add(g); lines?.forEach(l => l.subscribe(T('+'))); g();
      return () => { listeners.delete(g); if (!listeners.size) lines?.forEach(l => l.unsubscribe(T('+'))); };
    },
    table(id, f) {
      connect();
      const saved = kept[id];
      if (saved) { // what this phone remembers counts as much as what a server says
        if (newer(saved.t, docs.get(T(id)), true)) docs.set(T(id), saved.t);
        for (const u in saved.s) if (newer(saved.s[u], docs.get(SEAT(id, u)))) docs.set(SEAT(id, u), saved.s[u]);
      }
      here = { id, tell: f, since: Date.now(), seen: new Map(), mine: docs.get(SEAT(id, uid)) || null };
      const mine = here;
      for (const l of lines || []) { for (const topic of wanted()) l.subscribe(topic); }
      setTimeout(() => { if (here === mine) for (const l of lines || []) if (l.up) for (const topic of ours()) tell(l, topic); }, 1500);
      whisper(true);
      if (docs.has(T(id))) queueMicrotask(() => { if (here === mine) show(); });
      return () => { if (here === mine) { for (const l of lines || []) for (const topic of [T(id), SEAT(id, '+'), NEAR(id)]) l.unsubscribe(topic); here = null; } };
    },
    async saveTable(id, doc) { const d = { ...doc, r: stamp(docs.get(T(id))) }; publish(T(id), d); changed(T(id)); return true; },
    async saveSeat(id, seat) { const d = { ...seat, r: stamp(docs.get(SEAT(id, uid))) }; if (here?.id === id) here.mine = d; publish(SEAT(id, uid), d); changed(SEAT(id, uid)); return true; },
    async leave(id, host) {
      docs.delete(SEAT(id, uid)); clear(SEAT(id, uid));
      if (host) { docs.delete(T(id)); clear(T(id)); listeners.forEach(f => f()); }
    },
    away,
    saved() { // the unfinished game this phone was last at
      const id = Object.keys(kept).filter(k => kept[k].t?.state === 'play').sort((a, b) => kept[b].at - kept[a].at)[0];
      return id ? { id, ...kept[id].t } : null;
    },
    forget(id) { if (kept[id]) { delete kept[id]; keep(); } },
    link: id => location.origin + location.pathname + '#t-' + id,
    rest() { if (!here && !listeners.size && lines) { lines.forEach(l => l.close()); lines = null; docs.clear(); } }, // nothing to listen for; what is heard later will be fresh
  };
}
