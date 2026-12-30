// Playing with friends on other phones. A table is one document, and everyone who sits
// at it has one more that only they write, with their own moves in the order they made
// them. Every phone puts the moves back together and works out the same game from the
// same seed. Where the documents live is up to rooms-open.js or rooms-claude.js.
{
  'use strict';
  const { t, esc } = Words, E = Engine;
  const VERSION = 2;       // changes when the deck, the rules or the computer's play do
  const BOT = 2;           // the strength of computer players at an online table
  const T = () => window.Table;
  let who = null, state = 'idle';       // { uid, canWrite }; idle, connecting, ready, none, lost
  let tables = [], offTables = null, startedAt = 0;
  let cur = null;          // the table this phone is at

  const wait = ms => new Promise(f => setTimeout(f, ms));
  const open = () => window.Rooms.kind === 'open';

  async function connect() {
    if (state === 'ready' || state === 'connecting') return;
    state = 'connecting'; startedAt = Date.now();
    try { who = await window.Rooms.open(); state = who ? 'ready' : 'none'; } catch (e) { console.warn('online', e); state = 'none'; }
  }
  function lost() { state = 'lost'; offTables = null; T().redraw(); }
  function watchTables() { if (!offTables) offTables = window.Rooms.tables(list => { tables = list; T().redraw(); }, lost); }
  function restTables() { offTables?.(); offTables = null; window.Rooms.rest(); }

  /* ---------- the sheets ---------- */
  const head = title => `<div class="head"><h2>${title}</h2>${T().closer()}</div>`;
  const nameField = () => `<div class="person me"><button class="pick" data-do="myFace" aria-label="${t('changeFace')}">${T().faceOf({ face: T().cfg.face })}</button><input type="text" id="myname" maxlength="14" autocomplete="nickname" placeholder="${t('yourName')}" aria-label="${t('yourName')}"></div>`;
  const myName = () => (T().cfg.name || '').trim().slice(0, 14) || Words.WORDS[Words.lang].player.replace('{n}', '').trim();

  async function lobby() {
    if (!window.Rooms.up) startedAt = Date.now();
    T().sheet(view, () => { if (!cur) restTables(); });
    await connect();
    if (state === 'ready') { watchTables(); if (open()) setTimeout(() => T().redraw(), 6000); }
    T().redraw();
  }
  function view() {
    T().lock(false);
    if (state === 'none') return head(t('onlineTitle')) + `<p>${t('onlineNone')}</p><div class="acts"><button class="btn" data-do="close">${t('got')}</button></div>`;
    if (state === 'lost') return head(t('onlineTitle')) + `<p class="soft">${t('onlineLost')}</p>`;
    if (state !== 'ready') return head(t('onlineTitle')) + `<p class="soft">${t('connecting')}</p>`;
    if (cur && !cur.started) return cur.invited ? invitation() : room();
    const mine = tables.filter(x => x.state === 'play'), others = tables.filter(x => x.state === 'open');
    const row = (x, action, label, sub, soft) => `<div class="table">${T().faceOf({ face: x.host?.face })}<div><strong>${esc(x.host?.name || '')}</strong><small>${sub}</small></div><button class="btn slim ${soft ? 'wool' : ''}" data-do="${action}" data-t="${esc(x.id)}">${label}</button></div>`;
    const quiet = !window.Rooms.up && open();
    return head(t('onlineTitle')) + (who.canWrite ? nameField() : `<p class="note">${t('onlineRead')}</p>`) +
      (mine.length ? `<div class="field"><span>${t('yourGames')}</span><div>${mine.map(x => row(x, 'openTable', t('open'), x.seats.map(s => esc(T().seatName(s))).join(', '))).join('')}</div></div>` : '') +
      `<div class="field"><span>${t('openTables')}</span>${others.length ? `<div>${others.map(x => row(x, 'joinTable', t(x.host?.id === who.uid ? 'open' : 'join'), x.quiet ? t('hostAway') : `${t('goal')}: ${Number(x.target) || 15}`, x.quiet)).join('')}</div>` : `<p class="soft">${quiet ? t(Date.now() - startedAt > 5500 ? 'noLine' : 'connecting') : t('noTables')}</p>`}</div>` +
      (who.canWrite ? `<div class="acts"><button class="btn" data-do="newTable">${t('newTable')}</button>${open() ? '' : `<claude-share hidden><button class="btn wool slim" style="width:100%">${t('invite')}</button></claude-share><p class="soft">${t('shareHint')}</p>`}</div>` : '');
  }

  const bots = x => Math.max(0, Math.min(2, x?.bots | 0));
  const seated = () => [...cur.people].map(([id, p]) => ({ id, ...p })).sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1)).slice(0, 4 - bots(cur.doc));
  const present = () => seated().filter(p => p.id === who.uid || !window.Rooms.away(p.id));
  function faces(people) { // two people may have picked the same picture; the later one gets another
    const used = new Set(Faces.COMPUTER.slice(0, bots(cur.doc)));
    return people.map(p => { const f = !used.has(p.face) ? p.face : [...Faces.WEAVERS, ...Faces.COMPUTER].find(x => !used.has(x)); used.add(f); return f; });
  }
  function room() {
    const x = cur.doc;
    if (!x || x.state !== 'open') return head(t('onlineTitle')) + `<p class="soft">${t('connecting')}</p>`;
    T().lock(true); // a stray tap must not lose the seat
    const host = x.host?.id === who.uid, people = seated(), pics = faces(people), n = present().length + bots(x), link = window.Rooms.link(cur.id);
    const line = (face, name, sub, extra = '<span></span>') => `<div class="table ${sub ? 'out' : ''}">${T().faceOf({ face })}<div><strong>${esc(name)}</strong>${sub ? `<small>${sub}</small>` : ''}</div>${extra}</div>`;
    return `<h2>${t('waiting')}</h2><div>${people.map((p, i) => line(pics[i], p.name, p.id !== who.uid && window.Rooms.away(p.id) ? t('away') : '')).join('')}${Faces.COMPUTER.slice(0, bots(x)).map((f, i) => line(f, Words.names().computer[f], '', host ? `<button class="x" style="margin:0" data-do="lessBots" aria-label="${t('remove')}">${Art.icon('close')}</button>` : undefined)).join('')}</div>
      <div class="acts">${link ? `<button class="btn ${host && n < 2 ? '' : 'wool slim'}" data-do="invite">${Art.icon('share')}${t('invite')}</button>` : ''}
      ${host ? `<button class="btn ${n > 1 || !link ? '' : 'wool slim'}" data-do="startTable" ${n < 2 ? 'disabled' : ''}>${n < 2 ? t('startNeed') : t('startNow', { n })}</button>${people.length + bots(x) < 4 && bots(x) < 2 ? `<button class="btn wool slim" data-do="moreBots">${t('addBot')}</button>` : ''}` : `<p>${t('waitingHost', { name: x.host?.name })}</p>`}
      <button class="btn wool slim" data-do="quitTable">${t('leaveTable')}</button></div>${host && open() ? `<p class="soft">${t('listed')}</p>` : ''}`;
  }
  function invitation() { // came here by a friend's link
    const x = cur.doc;
    if (!x) return head(t('onlineTitle')) + (Date.now() - cur.invited > 9000 ? `<p>${t(window.Rooms.up ? 'tableGone' : 'noLine')}</p><div class="acts"><button class="btn" data-do="toLobby">${t('openTables')}</button></div>` : `<p class="soft">${t('connecting')}</p>`);
    if (seated().length >= 4 - bots(x)) return head(t('onlineFull')) + `<div class="acts"><button class="btn" data-do="toLobby">${t('openTables')}</button></div>`;
    return `<div class="head"><div class="who">${T().faceOf({ face: x.host?.face })}<h2>${t('invitedBy', { name: x.host?.name })}</h2></div>${T().closer()}</div>${nameField()}<div class="acts"><button class="btn" data-do="acceptTable">${t('join')}</button>${window.Install?.invited(cur.id) || ''}<button class="btn wool slim" data-do="how">${t('how')}</button></div>`;
  }

  /* ---------- sitting down and getting up ---------- */
  const mySeat = () => ({ name: myName(), face: T().cfg.face, at: Date.now(), moves: [] });
  async function newTable() {
    const id = window.Rooms.newId(), p = mySeat();
    const ok = await window.Rooms.saveTable(id, { v: VERSION, state: 'open', at: Date.now(), target: T().cfg.target || 15, host: { id: who.uid, name: p.name, face: p.face }, bots: 0 }) && await window.Rooms.saveSeat(id, p);
    if (!ok) return refused();
    enter(id);
  }
  function joinTable(d) { enter(d.t, 'sit'); }
  function refused() { if (!open()) who.canWrite = false; T().redraw(); }

  function enter(id, how) {
    drop();
    const mine = cur = { id, doc: null, people: new Map(), started: false, v: 0, thought: new Map(), invited: how === 'ask' ? Date.now() : 0, sit: how === 'sit',
      hold: how === 'back' ? Date.now() + 1300 : 0 }; // coming back: first hear what happened meanwhile
    mine.off = window.Rooms.table(id, ({ doc, people, gone }) => {
      if (cur !== mine) return;
      if (gone && !mine.started) { drop(); T().toast(t('tableGone')); T().sheet(view, () => { if (!cur) restTables(); }); return; }
      mine.doc = doc; mine.people = people; mine.v++;
      arrived();
    }, lost);
    mine.tick = setInterval(() => { if (cur === mine) look(); }, 4000);
    T().sheet(view, () => { if (cur === mine && mine.invited && !mine.started) { drop(); restTables(); } });
    if (how === 'ask') setTimeout(() => { if (cur === mine) T().redraw(); }, 9200);
  }
  function drop() { if (!cur) return; cur.off?.(); clearInterval(cur.tick); clearTimeout(cur.soon); cur = null; awake(false); }

  async function sit() { // take a chair, if there is one
    const mine = cur;
    if (!mine?.doc || mine.people.has(who.uid)) return;
    if (seated().length >= 4 - bots(mine.doc)) { drop(); T().sheet(() => head(t('onlineFull')) + `<div class="acts"><button class="btn" data-do="toLobby">${t('openTables')}</button></div>`); return; }
    if (who.canWrite && !await window.Rooms.saveSeat(mine.id, mySeat())) refused();
  }
  async function startTable() {
    const people = present(), x = cur.doc, pics = faces(people);
    const chairs = people.map((p, i) => ({ id: p.id, name: p.name, face: pics[i] })).concat(Faces.COMPUTER.slice(0, bots(x)).map(f => ({ id: 'bot-' + f, name: '', face: f, bot: 1 })));
    if (chairs.length < 2) return;
    for (let i = chairs.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [chairs[i], chairs[j]] = [chairs[j], chairs[i]]; }
    if (!await window.Rooms.saveTable(cur.id, { ...x, state: 'play', at: Date.now(), seed: (Math.random() * 4294967296) >>> 0, seats: chairs })) refused();
  }
  const setBots = n => window.Rooms.saveTable(cur.id, { ...cur.doc, bots: n });
  function quitTable() {
    const { id, doc } = cur;
    drop(); watchTables(); T().redraw();
    window.Rooms.leave(id, doc?.host?.id === who.uid);
  }
  async function invite() {
    const url = window.Rooms.link(cur.id), text = t('inviteText', { name: myName() }).replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n));
    if (navigator.share) { try { await navigator.share({ title: 'Pardagi', text, url }); return; } catch (e) { if (e?.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(text + ' ' + url); T().toast(t('copied')); } catch { T().toast(url); }
  }

  /* ---------- putting the game together ---------- */
  function claimed(id, i) { for (const [u, p] of cur.people) if (u !== id && p.auto?.[id]?.includes?.(i)) return true; return false; }
  // Everybody's moves as one line of turns, as far as they are known. A seat plays by
  // itself if it is a computer, or from the turn on which the others gave it to one
  // until its owner is back.
  function lineUp() {
    if (cur.memo?.v === cur.v) return cur.memo.line;
    const x = cur.doc, seats = x.seats, n = seats.length, out = [], auto = seats.map(s => !!s.bot);
    let s = E.newGame({ seed: x.seed, target: Number(x.target) || 15, players: chairs() });
    let mark = 7; // tells apart two histories of the same length
    cur.auto = auto;
    while (!s.over) {
      const k = s.cur, seat = seats[k], i = Math.floor(s.turn / n);
      if (!seat.bot) {
        if (!auto[k] && claimed(seat.id, i)) auto[k] = true;
        else if (auto[k] && cur.people.get(seat.id)?.back?.includes?.(i)) auto[k] = false;
      }
      let m;
      if (auto[k]) { const key = s.turn + ':' + mark; m = cur.thought.get(key); if (!m) cur.thought.set(key, m = Rivals.steady(s, x.seed, BOT)); }
      else m = cur.people.get(seat.id)?.moves?.[i];
      if (!m) break;
      try { s = E.apply(s, m); } catch { console.warn('a move does not fit', seat.name, m); break; }
      out.push(m);
      for (const ch of JSON.stringify(m)) mark = Math.imul(mark ^ ch.charCodeAt(0), 16777619);
    }
    cur.turns = out.length; cur.over = s.over;
    cur.memo = { v: cur.v, line: out };
    return out;
  }
  const chairs = () => cur.doc.seats.map(s => ({ name: s.bot ? '' : String(s.name || '').slice(0, 14) || '?', face: s.face, kind: s.id === who.uid ? 'human' : 'remote', bot: !!s.bot }));

  function arrived() { // something changed at the table
    const x = cur.doc;
    if (!x || x.state === 'open') {
      if (x && cur.sit) { cur.sit = false; sit(); }
      T().redraw(); return;
    }
    if (!cur.started) {
      if (x.v !== VERSION) { drop(); T().sheet(() => head(t('onlineOld')) + `<div class="acts"><button class="btn" data-do="close">${t('got')}</button></div>`); return; }
      if (!x.seats.some(s => s.id === who.uid)) { drop(); T().toast(t('withoutYou')); watchTables(); T().sheet(view, () => { if (!cur) restTables(); }); return; }
      const mine = cur, all = x.seats.every(s => s.bot || cur.people.has(s.id)), left = mine.hold - Date.now();
      if (left > 0) { clearTimeout(mine.held); mine.held = setTimeout(() => { if (cur === mine) arrived(); }, left + 20); T().redraw(); return; }
      if (!all && !mine.late) { if (!mine.soon) mine.soon = setTimeout(() => { mine.late = true; if (cur === mine) arrived(); }, 3000); return; }
      cur.started = true; restTables(); awake(true);
      begin(lineUp());
      comeBack();
      return;
    }
    catchUp();
  }
  function begin(line) {
    const x = cur.doc;
    T().begin('online', chairs(), Number(x.target) || 15, x.seed, line, { me: x.seats.findIndex(s => s.id === who.uid), table: cur.id });
  }
  function comeBack() { // a computer sat in for this player: take the chair back from the next turn
    const x = cur.doc, k = x.seats.findIndex(s => s.id === who.uid), mine = cur.people.get(who.uid);
    if (cur.over || !cur.auto?.[k] || !mine || document.hidden) return;
    const n = x.seats.length, i = Math.floor(cur.turns / n) + (cur.turns % n > k ? 1 : 0);
    if (mine.back?.includes(i)) return;
    save({ ...mine, back: [...(mine.back || []), i] });
    T().toast(t('satIn'));
  }
  async function save(seat) { cur.people.set(who.uid, seat); cur.v++; return window.Rooms.saveSeat(cur.id, seat); }

  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  let chasing = false;
  function pending() { // moves known here but not yet shown, or null when what was shown is no longer true
    const have = T().G.log, line = lineUp();
    if (line.length < have.length || have.some((m, i) => !same(m, line[i]))) return null;
    return line.slice(have.length);
  }
  const behind = () => { if (!cur?.started || !T().G) return false; const p = pending(); return !p || p.length > 0; };
  async function catchUp() { // plays whatever has arrived since, one move after another
    if (!cur?.started || chasing || !T().G || T().busy) return;
    chasing = true;
    const mine = cur, run = T().run, alive = () => cur === mine && run === T().run;
    let moved = false;
    try {
      for (;;) {
        const next = pending();
        if (next && !next.length) break;
        if (!next || next.length > mine.doc.seats.length * 2) { chasing = false; begin(lineUp()); comeBack(); return; } // too much to watch, or history changed
        const k = T().S.cur;
        if (mine.auto[k]) { T().ponder(k); await wait(T().pace(750)); if (!alive()) return; }
        if (!(await T().play(next[0])) || !alive()) return;
        moved = true;
      }
    } finally { if (alive()) chasing = false; }
    comeBack();
    if (moved) T().turn(); else look();
  }

  async function send(move) { // this player's own move
    const n = cur.doc.seats.length, i = Math.floor(T().G.log.length / n), mine = cur.people.get(who.uid) || mySeat(), moves = [];
    for (let k = 0; k < i; k++) moves.push(mine.moves?.[k] || 0);
    moves.push(move);
    const was = cur.people.get(who.uid);
    if (await save({ ...mine, moves })) return true;
    if (was && cur) { cur.people.set(who.uid, was); cur.v++; }
    return false;
  }
  function sitIn() { // give an absent player's chair to the computer, from this turn on
    const k = T().S.cur, id = cur.doc.seats[k].id, i = Math.floor(T().S.turn / cur.doc.seats.length), mine = cur.people.get(who.uid);
    if (!mine || id === who.uid) return;
    save({ ...mine, auto: { ...mine.auto, [id]: [...(mine.auto?.[id] || []), i] } });
    catchUp();
  }

  /* ---------- who is here ---------- */
  function isAway(k) {
    const s = cur?.doc?.seats?.[k];
    if (!s || s.bot || s.id === who.uid || cur.auto?.[k]) return false;
    const a = window.Rooms.away(s.id);
    return a ?? (T().S?.cur === k && Date.now() - T().G.since > 180000); // unknown on claude.ai: go by how long the turn takes
  }
  let looked = '';
  function look() { // keeps names and buttons honest while nothing else moves
    if (!cur?.started) { T().redraw(); return; }
    const now = JSON.stringify([cur.doc.seats.map((_, k) => isAway(k)), window.Rooms.up]);
    if (now !== looked && !T().busy && !chasing) { looked = now; T().refresh(); }
  }
  // What to say while someone else is thinking.
  function words(k) {
    if (!window.Rooms.up) return `<div class="say"><b>${t('noLine')}</b></div>`;
    if (!isAway(k)) return '';
    return `<div class="gone"><span>${t('isAway', { name: T().nameOf(k) })}</span><button class="btn slim" data-do="sitIn">${t('letBot')}</button></div>`;
  }

  let lock = null;
  async function awake(yes) { // the screen stays on while others take their turns
    try { if (yes && !document.hidden) lock = await navigator.wakeLock?.request('screen'); else if (!yes) { await lock?.release(); lock = null; } } catch { /* not allowed here */ }
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && cur?.started) { awake(true); catchUp(); } });

  function finished() { // the table is over, whoever is still here writes it down
    const mine = cur, k = mine?.doc?.seats?.findIndex(p => p.id === who.uid);
    if (!mine || k < 0) return;
    awake(false);
    const { id, doc } = mine;
    setTimeout(() => { if (mine.doc.state === 'play') window.Rooms.saveTable(id, { ...doc, state: 'done' }); }, (doc.seats.length - 1 - k) * 1500);
    window.Rooms.forget(id);
  }

  async function invited(id) { await connect(); if (state === 'ready') enter(id, 'ask'); else T().sheet(view); }
  async function backTo(id) { await connect(); if (state === 'ready') enter(id, 'back'); else T().sheet(view); }
  function byLink() {
    const id = /^#t-([\w]{4,24})$/.exec(location.hash)?.[1];
    if (!id || !open()) return;
    history.replaceState(null, '', location.pathname + location.search);
    invited(id);
  }
  addEventListener('hashchange', byLink);

  window.Net = {
    lobby, catchUp, behind, send, finished, words, isAway, close: () => { drop(); chasing = false; looked = ''; window.Rooms.rest(); },
    isAuto: k => !!cur?.started && !!cur.auto?.[k], saved: () => window.Rooms.saved(), backTo, boot() { window.Rooms.onStatus(() => { T().redraw(); look(); }); byLink(); },
    DO: {
      newTable, joinTable, openTable: d => enter(d.t, 'back'), acceptTable: () => { cur.invited = 0; sit(); T().redraw(); }, startTable, quitTable, invite, sitIn,
      moreBots: () => setBots(bots(cur.doc) + 1), lessBots: () => setBots(bots(cur.doc) - 1),
      myFace: () => { const all = [...Faces.WEAVERS, ...Faces.COMPUTER], c = T().cfg; c.face = all[(all.indexOf(c.face) + 1) % all.length]; T().keep(); T().redraw(); },
      toLobby: () => { drop(); lobby(); }, resumeOnline: () => { const x = window.Rooms.saved(); if (x) backTo(x.id); },
    },
  };
}
