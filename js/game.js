// The screens and everything you touch. The rules live in engine.js; this file
// shows a game, turns taps into moves and plays the moves of the others.
{
  'use strict';
  const E = Engine, A = Art, C = Carpet, F = Faces, { t, esc } = Words;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ROMAN = ['', 'I', 'II', 'III'];

  /* ---------- what is remembered between visits ---------- */
  const KEY = 'pardagi.v1';
  const store = {
    set: { lang: null, sound: true, music: false, fast: false, face: 'braid', rivals: 2, level: 1, target: 15, name: '', pass: null, passTarget: 15, turns: 0, skin: 'woven' },
    game: null, stats: {},
  };
  function recall(raw) {
    if (!raw || typeof raw !== 'object') return;
    Object.assign(store.set, raw.set || {});
    store.game = raw.game || null; store.stats = raw.stats || {};
  }
  function keep() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { /* private browsing: play on without saving */ } }
  const cfg = store.set;

  /* ---------- the game on the table ---------- */
  let S = null;            // the state from engine.js
  let G = null;            // { mode, me, players, seed, target, log, story }
  let sel = [];            // yarn picked so far this turn
  let busy = false;        // something is moving
  let run = 0;             // goes up when a game is left, so its timers stop
  let screen = 'home';
  let redraw = null;       // draws the open sheet again

  const pace = n => (cfg.fast ? n * 0.45 : n);
  const wait = ms => new Promise(f => setTimeout(f, ms));
  const me = () => S.players[G.me];
  const nameOf = i => { const p = S.players[i]; return p.name || (p.kind === 'ai' || p.bot ? Words.names().computer[p.face] : t('you')); };
  const myTurn = () => S && !S.over && !busy && S.cur === G.me && S.players[G.me].kind === 'human' && !(G.mode === 'online' && Net.isAuto(G.me));
  const colorName = c => Words.names().colors[c];
  const designName = id => Words.names().designs[E.CARDS[id].pattern];
  const patronName = id => Words.names().patrons[F.PATRON_LIST[id]];
  const roundNo = () => Math.floor((S.over ? S.turn - 1 : S.turn) / S.players.length) + 1;

  function show(name) {
    screen = name;
    for (const id of ['home', 'game', 'end']) $('#' + id).hidden = id !== name;
  }
  function html(el, str) { // only touches the page when something changed, and keeps the keyboard's place
    if (el._was === str) return false;
    const at = el.contains(document.activeElement) ? document.activeElement.dataset.k : null;
    el._was = str; el.innerHTML = str; paint(el);
    if (at) $(`[data-k="${at}"]`, el)?.focus();
    return true;
  }
  function patch(el, str) { // like html(), but keeps every top-level piece that did not change
    const at = el.contains(document.activeElement) ? document.activeElement.dataset.k : null, tmp = document.createElement('template');
    tmp.innerHTML = str;
    const next = [...tmp.content.children], prev = [...el.children];
    next.forEach((n, i) => {
      const src = n.outerHTML, p = prev[i];
      if (p && p._src === src) return;
      n._src = src;
      if (p) p.replaceWith(n); else el.append(n);
      paint(n);
      for (const f of n.matches('#myname') ? [n] : $$('#myname', n)) f.value = cfg.name;
    });
    prev.slice(next.length).forEach(p => p.remove());
    if (at && !el.contains(document.activeElement)) $(`[data-k="${at}"]`, el)?.focus();
  }
  /* The cards can wear one of several styles (skins/, drawn by PardagiSkin). It is only a
     look: this phone's own choice, never part of a game, a save or an online table. */
  const LOOKS = ['original', ...(window.PardagiSkin?.styles || [])];
  const look = () => (LOOKS.includes(cfg.skin) ? cfg.skin : LOOKS.includes('woven') ? 'woven' : 'original');
  const skinned = () => look() !== 'original';
  const ART = { woven: [198, 162], enamel: [180, 151], illustrated: [196, 165] }, WHOLE = [400, 560];
  const missing = e => console.warn('card art', e?.message || e); // then the original carpet is shown
  function paint(root) { // fills in the carpets and cards a piece of page asked for
    const all = q => (root.matches?.(q) ? [root] : []).concat($$(q, root)), style = look(), Skin = window.PardagiSkin;
    for (const c of all('canvas[data-rug]')) {
      if (c._done) continue;
      const id = c.dataset.rug, src = C.canvas(id.startsWith('roll') ? id : +id, +(c.dataset.k || 6)), g = c.getContext('2d');
      const bare = skinned() && !id.startsWith('roll') && !c.closest('button[data-pdg-face]'); // not one of the cards on the wall or the shelf
      c._done = true;
      const rug = () => { c.width = src.width; c.height = src.height; g.drawImage(src, 0, 0); };
      if (!bare) { rug(); continue; }
      if (c.dataset.whole) { [c.width, c.height] = WHOLE; Skin.face(c, E.CARDS[+id], { style, price: false }).catch(e => { missing(e); rug(); }); continue; }
      const pic = new Image(); // the bare picture, in the same shape as on the card
      [c.width, c.height] = [ART[style][0] * 2, ART[style][1] * 2];
      pic.onload = () => { g.imageSmoothingQuality = 'high'; g.drawImage(pic, 0, 0, c.width, c.height); };
      pic.onerror = () => { missing('no picture ' + id); rug(); };
      pic.src = Skin.artURL(style, +id);
    }
    for (const c of all('canvas[data-back]')) if (skinned()) { [c.width, c.height] = WHOLE; Skin.back(c, +c.dataset.back, style); }
    for (const c of all('canvas[data-look]')) { // the little examples in the settings
      if (c._done) continue;
      c._done = true;
      if (c.dataset.look === 'original') { const src = C.canvas(41, 6); c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0); } else { [c.width, c.height] = WHOLE; Skin.face(c, E.CARDS[41], { style: c.dataset.look }).catch(missing); }
    }
    if (skinned()) for (const b of all('button[data-pdg-face]')) void Skin.refresh(b, E.CARDS, style);
  }
  function restyle() { // another style: everything on the screen changes its clothes
    document.documentElement.dataset.skin = look();
    for (const c of $$('canvas.pdg-front')) c.remove();
    for (const b of $$('.pdg-ready')) b.classList.remove('pdg-ready');
    for (const c of $$('canvas[data-rug]')) c.replaceWith(c.cloneNode()); // a picture still on its way must not land on the new one
    paint(document.body); warm();
  }
  let warming = 0;
  async function warm() { // brings in the whole deck early, so that no card changes its picture in front of the player
    const go = ++warming, style = look(), c = document.createElement('canvas');
    c.width = c.height = 4;
    if (!skinned()) return;
    for (const card of E.CARDS) { try { await window.PardagiSkin.face(c, card, { style, artOnly: true }); } catch { return; } if (go !== warming) return; }
  }
  const rugCanvas = (id, k = 6) => `<canvas data-rug="${id}" data-k="${k}"></canvas>`;
  const cardCanvas = (id, k = 5) => `<canvas data-rug="${id}" data-k="${k}" data-whole="1"></canvas>`; // in a style: the card with its points and colour
  const backHTML = l => (l && skinned() ? `<canvas data-back="${l}"></canvas>` : '<span class="back-rug"></span>');
  const say = text => { $('#live').textContent = text; };

  /* ---------- pieces ---------- */
  function rugHTML(id, p, { attrs = '', price = true, cls = '' } = {}) {
    const card = E.CARDS[id], b = p ? E.bonus(p) : [0, 0, 0, 0, 0], can = p && E.payment(p, id, b) && G && p === S.players[G.me];
    const tags = card.cost.map((n, c) => {
      if (!n) return '';
      const left = Math.max(0, n - b[c]);
      return A.tassel(c, left || A.icon('check'), left ? '' : 'paid');
    }).join('');
    const label = `${designName(id)}, ${t('level', { l: ROMAN[card.level] })}, ${colorName(card.color)}, ${card.points} ${t('points')}, ${t('price')}: ${card.cost.map((n, c) => n ? `${Math.max(0, n - b[c])} ${colorName(c)}` : '').filter(Boolean).join(', ')}`;
    return `<button class="rug ${can ? 'can' : ''} ${cls}" ${attrs} ${window.PardagiSkin ? PardagiSkin.attributes(id, b, price) : ''} aria-label="${esc(label)}"><span class="cloth">${rugCanvas(id)}</span>${card.points ? `<b class="tag pts">${card.points}</b>` : ''}${A.ball(card.color)}${price ? `<span class="price">${tags}</span>` : ''}</button>`;
  }
  const squares = (b, cls = '') => b.map((n, c) => A.square(c, n || '', n ? cls : 'none')).join('');
  const colorsText = list => list.map(colorName).join(', ');

  function drawRivals() {
    const n = S.players.length, out = [];
    for (let k = 1; k < n; k++) {
      const i = (G.me + k) % n, p = S.players[i];
      const away = G.mode === 'online' && !p.bot && (Net.isAway(i) || Net.isAuto(i));
      out.push(`<button class="rival ${S.cur === i && !S.over ? 'cur' : ''} ${away ? 'away' : ''}" data-do="weaver" data-i="${i}" data-k="r${i}" aria-label="${esc(nameOf(i))}, ${E.points(p)} ${t('points')}">
        <span class="pic">${faceOf(p)}<b class="tag">${E.points(p)}</b></span><span class="sqs">${squares(E.bonus(p))}</span>
        <span class="bits"><span>${A.icon('yarn')}${E.sum(p.yarn)}</span>${p.yarn[5] ? `<span class="silk">${A.pip(5)}${p.yarn[5]}</span>` : ''}${p.held.length ? `<span>${A.icon('shelf')}${p.held.length}</span>` : ''}</span></button>`);
    }
    out.push(`<button class="menu" data-do="menu" data-k="menu" aria-label="${t('menu')}">${A.icon('menu')}</button>`);
    html($('#rivals'), out.join(''));
  }
  const faceCache = new Map();
  function faceOf(p) { // each face is drawn once, so its picture does not flicker between redraws
    const who = Object.hasOwn(F.PEOPLE, p.face) ? p.face : 'braid';
    if (!faceCache.has(who)) faceCache.set(who, F.face(who));
    return faceCache.get(who);
  }
  const patronCache = new Map();
  function patronFace(id) {
    if (!patronCache.has(id)) patronCache.set(id, F.face(F.PATRON_LIST[id], 'arch'));
    return patronCache.get(id);
  }

  function drawPatrons() {
    const b = E.bonus(me());
    html($('#patrons'), S.patrons.map((id, i) => {
      if (id == null) return `<div class="patron gone" data-i="${i}"><span class="win"><span class="shut"></span></span></div>`;
      const need = E.PATRONS[id].need, list = need.map((n, c) => n ? A.square(c, b[c] >= n ? A.icon('check') : n, b[c] >= n ? 'ok' : '') : '');
      return `<button class="patron" data-do="patron" data-id="${id}" data-i="${i}" data-k="p${id}" aria-label="${esc(patronName(id))}, 3 ${t('points')}: ${need.map((n, c) => n ? `${n} ${colorName(c)}` : '').filter(Boolean).join(', ')}"><b class="tag">3</b><span class="win">${patronFace(id)}</span><span class="needs ${list.filter(Boolean).length > 2 ? 'three' : ''}">${list.join('')}</span></button>`;
    }).join(''));
  }

  function drawMarket() {
    for (const row of $$('#market .row')) {
      const l = +row.dataset.l;
      if (!row._made) {
        row._made = true;
        row.innerHTML = `<button class="roll" data-do="deck" data-l="${l + 1}" data-k="d${l}"><span class="cyl">${rugCanvas('roll' + (l + 1), 5)}</span><b class="tag"></b></button>` + '<div class="slot"></div>'.repeat(4);
        paint(row);
      }
      const left = S.decks[l].length, roll = $('.roll', row);
      roll.classList.toggle('none', !left); roll.disabled = !left;
      $('.tag', roll).textContent = left;
      roll.setAttribute('aria-label', t('unseen', { l: ROMAN[l + 1] }) + ', ' + left);
      $$('.slot', row).forEach((slot, i) => drawSlot(slot, l, i));
    }
  }
  function drawSlot(slot, l, i) {
    const id = S.market[l][i];
    if (id == null) { slot._id = null; html(slot, ''); return; }
    const str = rugHTML(id, me(), { attrs: `data-do="carpet" data-id="${id}" data-k="c${id}"` });
    if (slot._id === id && slot._was !== str) { // same carpet, new price: leave the picture alone
      const tmp = document.createElement('div'); tmp.innerHTML = str;
      const old = $('.rug', slot), now = $('.rug', tmp);
      old.className = now.className + (old.classList.contains('pdg-ready') ? ' pdg-ready' : ''); old.setAttribute('aria-label', now.getAttribute('aria-label'));
      old.dataset.pdgBonus = now.dataset.pdgBonus ?? ''; // the price in the picture follows too
      $('.price', old).replaceWith($('.price', now)); slot._was = str; paint(old);
    } else html(slot, str);
    slot._id = id;
  }

  function drawBank() {
    const mine = myTurn();
    html($('#bank'), S.bank.map((n, c) => {
      const left = n - sel.filter(x => x === c).length, open = mine && (sel.includes(c) || E.canAdd(S, sel, c));
      return `<button class="pile ${left < 1 ? 'empty' : ''} ${mine && !open && c !== 5 && sel.length ? 'dim' : ''} ${sel.includes(c) ? 'on' : ''}" data-do="yarn" data-c="${c}" data-k="y${c}" aria-label="${colorName(c)}: ${left}">${A.ball(c)}<b class="tag">${left}</b></button>`;
    }).join(''));
  }

  function drawMine() {
    const p = me(), b = E.bonus(p);
    html($('#cols'), p.yarn.map((n, c) => `<div class="col" data-c="${c}">${c < 5 ? A.square(c, b[c] || '', b[c] ? '' : 'none') : ''}<i class="yn c${c} ${n ? '' : 'none'}">${n || ''}</i></div>`).join(''));
    html($('#score'), `<b>${E.points(p)}</b><small>${t('of', { n: S.target })}</small>`);
    html($('#shelf'), [0, 1, 2].map(i => p.held[i] ? `<div class="keep">${rugHTML(p.held[i].id, p, { price: false, attrs: `data-do="carpet" data-id="${p.held[i].id}" data-k="h${p.held[i].id}"` })}</div>` : '<div class="keep none"></div>').join(''));
    drawAct();
  }

  function canWeave() {
    const p = me(), b = E.bonus(p);
    return S.market.flat().concat(p.held.map(h => h.id)).some(id => id != null && E.payment(p, id, b));
  }
  function drawAct() {
    const el = $('#act');
    if (S.over) return html(el, '');
    if (!myTurn()) { const w = (G.mode === 'online' && !busy && S.players[S.cur].kind === 'remote' && Net.words(S.cur)) || G.word; if (w) html(el, w); return; }
    if (sel.length) {
      const ok = E.canTake(S, sel), open = E.openColors(S).length, left = Math.min(3, open) - sel.length;
      const pair = sel.length === 1 && E.canAdd(S, sel, sel[0]);
      return html(el, `<div class="hand">${sel.map((c, i) => `<button data-do="unpick" data-i="${i}" data-k="u${i}" aria-label="${t('clear')}: ${colorName(c)}">${A.ball(c)}</button>`).join('')}</div>` +
        (ok ? `<button class="btn" data-do="take" data-k="take">${t('take')}</button>` : `<div class="say" style="flex:0 1 112px">${pair && left > 1 ? t('orPair') : left > 1 ? t('more2') : t('more1')}</div>`));
    }
    const moves = E.legal(S);
    if (moves[0].t === 'pass') return html(el, `<div class="say">${t('hintPass')}</div><button class="btn" data-do="pass">${t('skip')}</button>`);
    const first = cfg.turns < 3, hint = canWeave() && cfg.turns < 30 ? t('hintCan') : !E.openColors(S).length ? t('hintNone') : first ? t('hintFirst') : t('hint');
    const title = G.mode === 'pass' ? t('turnOf', { name: nameOf(G.me) }) : t('yourTurn');
    html(el, `<div class="say"><b>${title}${S.final ? '. ' + t('lastRound') : ''}</b>${hint}</div>`);
  }

  function draw() {
    if (!S || screen !== 'game') return;
    drawRivals(); drawPatrons(); drawMarket(); drawBank(); drawMine();
    html($('#feed'), G.story.slice(-7).map(storyLine).join(''));
    fit();
  }

  function fit() { // the carpets are as large as the wall allows
    const m = $('#market');
    if (screen !== 'game' || !m.clientHeight) return;
    const css = getComputedStyle(m), H = m.clientHeight - parseFloat(css.paddingTop), W = m.clientWidth - 16;
    const w = Math.floor(Math.max(48, Math.min(W / 4.72, (H / 3 - 8) / 1.41, 190)) * 2) / 2;
    m.style.setProperty('--w', w + 'px');
  }

  /* ---------- things that move ---------- */
  const rectOf = q => { const el = typeof q === 'string' ? $(q) : q; return el ? el.getBoundingClientRect() : null; };
  function fly(inner, from, to, { ms = 420, delay = 0, end = 1, arc = 0, spin = 0, cls = '' } = {}) {
    if (CALM || !from || !to || document.hidden) return Promise.resolve();
    const el = document.createElement('div');
    el.className = cls; el.innerHTML = inner;
    el.style.width = from.width + 'px'; el.style.height = from.height + 'px';
    $('#fx').append(el); paint(el);
    const s = Math.max(0.05, (to.width * end) / from.width);
    const dx = to.left + to.width / 2 - from.width / 2, dy = to.top + to.height / 2 - from.height / 2;
    const a = `translate(${from.left}px,${from.top}px)`, z = `translate(${dx}px,${dy}px) scale(${s}) rotate(${spin}deg)`;
    const mid = `translate(${(from.left + dx) / 2}px,${(from.top + dy) / 2 - arc}px) scale(${(1 + s) / 2 * 1.08}) rotate(${spin / 2}deg)`;
    const an = el.animate([{ transform: a }, { transform: mid, offset: 0.5 }, { transform: z }], { duration: pace(ms), delay: pace(delay), easing: 'cubic-bezier(.45,.05,.35,1)', fill: 'both' });
    return an.finished.catch(() => {}).then(() => el.remove());
  }
  const yarnSpot = (i, c) => i === G.me ? rectOf(`#cols .col[data-c="${c}"] .yn`) : rectOf(`.rival[data-i="${i}"] .pic`);
  const pileSpot = c => rectOf(`.pile[data-c="${c}"] .ball`);
  const flyYarn = (list, from, to, opt = {}) => Promise.all(list.map((c, k) => fly(A.ball(c), from(c, k), to(c, k), { ms: 430, delay: k * 85, end: 0.8, arc: 26, spin: 160, ...opt })));
  const expand = counts => counts.flatMap((n, c) => Array(n).fill(c));

  async function weaving(id, to) { // the carpet grows on the loom, row by row, then goes to its place
    if (CALM || document.hidden) return;
    const el = document.createElement('div');
    el.className = 'loom'; el.style.position = 'fixed';
    el.innerHTML = `<div class="set"><div class="warp">${rugCanvas(id, 8)}<div class="beater"></div></div></div>`;
    $('#fx').append(el); paint(el);
    const ms = pace(820), rug = $('canvas', el), bar = $('.beater', el);
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120 });
    rug.animate([{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: ms, easing: 'steps(20,end)', fill: 'both' });
    await bar.animate([{ top: '100%' }, { top: '-9px' }], { duration: ms, easing: 'steps(20,end)', fill: 'both' }).finished.catch(() => {});
    Sound.play('done');
    await wait(pace(260));
    const from = rug.getBoundingClientRect(); el.remove();
    await fly(rugCanvas(id, 6), from, to, { ms: 420, end: 1 });
  }

  function unroll(slot) { // a new carpet drops open from the rod
    const rug = $('.rug', slot), card = $('.pdg-front', slot), cloth = card || $('.cloth', slot);
    if (CALM || !cloth || document.hidden) return Promise.resolve();
    Sound.play('unroll');
    rug.style.animation = 'none';
    if (card) return card.animate([{ transform: 'translateY(-9%) scaleX(0)' }, { transform: 'none' }], { duration: pace(300), easing: 'cubic-bezier(.3,.7,.4,1.1)' }).finished.catch(() => {}).then(() => { rug.style.animation = ''; }); // a card is turned over
    for (const x of [$('.price', rug), $('.pts', rug), $('.ball', rug)]) x?.animate([{ opacity: 0 }, { opacity: 0, offset: 0.7 }, { opacity: 1 }], { duration: pace(430), fill: 'backwards' });
    return cloth.animate([{ clipPath: 'inset(0 -9px 100% -9px)' }, { clipPath: 'inset(0 -9px -14px -9px)' }], { duration: pace(330), easing: 'cubic-bezier(.3,.7,.4,1.1)' }).finished.catch(() => {}).then(() => { rug.style.animation = ''; });
  }

  async function greet(id, i) { // a patron steps in
    const el = document.createElement('div');
    el.className = 'greet'; el.style.position = 'fixed';
    const line = i === G.me && G.mode !== 'pass' ? t('visitsYou', { patron: patronName(id) }) : t('visits', { patron: patronName(id), name: nameOf(i) });
    el.innerHTML = `<div class="card">${patronFace(id)}<span>${line}</span><b class="tag">+3</b></div>`;
    Sound.play('guest'); say(line.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n)));
    $('#fx').append(el);
    if (!CALM) $('.card', el).animate([{ transform: 'translateY(-40px) scale(.7)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: pace(260), easing: 'cubic-bezier(.2,.9,.3,1.25)' });
    await wait(pace(1500));
    const from = $('svg', el).getBoundingClientRect(); el.remove();
    await fly(patronFace(id), from, i === G.me ? rectOf('#score') : rectOf(`.rival[data-i="${i}"] .pic`), { ms: 420, end: 0.7 });
  }

  /* ---------- playing a move, whoever it belongs to ---------- */
  async function play(move, quiet = false) {
    const mine = run, before = S, who = S.cur, isMe = who === G.me, picked = sel;
    // where things start from, while they are still on the screen
    const hands = isMe && move.t === 'take' ? $$('#act .hand .ball').map(rectOf) : [];
    const heldRug = move.id != null && isMe ? rectOf(`#shelf [data-id="${move.id}"]${skinned() ? '' : ' .cloth'}`) : null;
    const slotRug = move.id != null ? rectOf(`#market [data-id="${move.id}"]${skinned() ? '' : ' .cloth'}`) : null;
    const deckSpot = move.deck ? rectOf(`.roll[data-l="${move.deck}"]`) : null;
    const patronSpots = S.patrons.slice();
    let next;
    try { next = E.apply(S, move); } catch (e) { console.warn('move refused', e.code, move); return false; }
    busy = true; sel = []; S = next;
    G.log.push(move);
    const L = S.last; G.story.push(L); if (G.story.length > 60) G.story.shift();
    if (who === G.me && S.players[who].kind === 'human') cfg.turns++;
    remember();
    if (quiet) { busy = false; return true; }
    closeSheet('move');
    tell(L);

    const S1 = S; // while things fly, show the board as it was except for what has left it
    const mid = E.clone(before);
    if (L.t === 'take') {
      Sound.play('take', L.c);
      for (const c of L.c) mid.bank[c]--;
      S = mid; drawBank(); S = S1;
      if (isMe && picked.length) $('#act .hand')?.style.setProperty('visibility', 'hidden');
      await flyYarn(L.c, (c, k) => hands[k] || pileSpot(c), c => yarnSpot(who, c));
    } else if (L.t === 'hold') {
      Sound.play('keep');
      const to = isMe ? rectOf($$('#shelf .keep')[before.players[who].held.length]) : rectOf(`.rival[data-i="${who}"] .pic`);
      hideSlot(L);
      const seen = isMe || !L.deck;
      await Promise.all([
        fly(seen ? cardCanvas(L.id) : backHTML(L.deck), slotRug || deckSpot, to, { ms: 460, end: isMe ? 0.95 : 0.5 }),
        L.silk ? flyYarn([5], pileSpot, () => yarnSpot(who, 5), { delay: 140 }) : null,
      ]);
    } else if (L.t === 'buy') {
      const paid = expand(L.pay), to = isMe ? rectOf(`#cols .col[data-c="${E.CARDS[L.id].color}"] .sq`) : rectOf(`.rival[data-i="${who}"] .pic`);
      const from = heldRug || slotRug || rectOf(`.rival[data-i="${who}"] .pic`);
      Sound.play('weave');
      if (paid.length) flyYarn(paid, c => yarnSpot(who, c), pileSpot, { ms: 380, delay: 0 });
      hideSlot(L);
      if (isMe) await weaving(L.id, to);
      else { await fly(cardCanvas(L.id), from, to, { ms: 560, end: 0.5 }); Sound.play('done'); }
    }
    if (mine !== run) return true;
    if (L.back) { await flyYarn(expand(L.back), c => yarnSpot(who, c), pileSpot, { ms: 360 }); if (mine !== run) return true; }
    if (L.patron != null) {
      const seat = $(`.patron[data-i="${patronSpots.indexOf(L.patron)}"]`);
      if (seat) seat.style.visibility = 'hidden';
      await greet(L.patron, who);
      if (mine !== run) return true;
    }
    draw();
    for (const el of $$('#patrons .patron')) el.style.visibility = '';
    if (L.next != null && L.row != null) await unroll($$('#market .row').find(r => +r.dataset.l === L.row).children[L.slot + 1]);
    if (mine !== run) return true;
    busy = false;
    redraw?.();
    return true;
  }
  function hideSlot(L) {
    if (L.row == null) return;
    const rug = $('.rug', $$('#market .row').find(r => +r.dataset.l === L.row).children[L.slot + 1]);
    if (rug) { rug.style.visibility = 'hidden'; rug.style.opacity = 0; }
  }

  function moveLine(L, i) { // one move in words and little pictures: [words, pictures, plain text]
    const self = i === G.me && !S.players[i].name, say = key => (self ? t(key + 'You') : t(key, { name: nameOf(i) }));
    if (L.t === 'take') return [say('took'), A.pips(L.c), colorsText(L.c)];
    if (L.t === 'buy') return [say('wove'), `<span class="mini">${rugCanvas(L.id, 2)}</span>${E.CARDS[L.id].points ? `<b>+${E.CARDS[L.id].points}</b>` : ''}`, designName(L.id)];
    if (L.t === 'hold') {
      const known = !L.deck || (i === G.me && G.mode !== 'pass');
      return [say(known ? 'kept' : 'keptUnseen'), (known ? `<span class="mini">${rugCanvas(L.id, 2)}</span>` : '') + (L.silk ? A.pip(5) : ''), known ? designName(L.id) : ''];
    }
    return [say('skipped'), '', ''];
  }
  function tell(L) { // what the others just did, beside the player's own things
    const [words, art, plain] = moveLine(L, L.p);
    if (L.p === G.me && G.mode !== 'pass') { G.word = ''; html($('#act'), ''); return; }
    G.word = `<button class="say" data-do="story">${'<b>' + words + '</b>'}<span class="pips">${art}</span></button>`;
    html($('#act'), G.word);
    say(words.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n)) + ' ' + plain);
  }

  function remember() { // the seed and the moves are enough to rebuild a game
    if (G.mode === 'online') return;
    store.game = { v: 1, mode: G.mode, seed: G.seed, target: G.target, players: G.players, log: G.log, me: G.me };
    keep();
  }

  async function turn() { // whose turn it is, and what happens next
    const mine = run;
    if (S.over) { await wait(pace(500)); if (mine === run) finish(); return; }
    if (G.mode === 'online' && Net.behind()) return Net.catchUp();
    G.since = Date.now();
    const p = S.players[S.cur];
    if (p.kind !== 'human') {
      // say who is next, but leave the last move readable if there was one
      const last = G.word && G.word.includes('data-do="story"') ? G.word : '';
      G.word = last || `<div class="say"><b>${t(p.kind === 'ai' ? 'thinks' : 'moveOf', { name: nameOf(S.cur) })}</b></div>`;
      draw();
      if (p.kind === 'remote') return;
      const [move] = await Promise.all([Rivals.think(S, p.level || 1), wait(pace(CALM ? 1100 : 850))]);
      if (mine !== run) return;
      await play(move);
      if (mine === run) turn();
      return;
    }
    if (G.mode === 'pass' && G.me !== S.cur) {
      if (G.me >= 0 && S.players.some(q => q.held.some(h => h.secret))) await handOver(S.cur);
      if (mine !== run) return;
      G.me = S.cur;
    }
    draw(); Sound.play('turn');
    if (G.mode === 'pass') say(t('turnOf', { name: nameOf(G.me) }).replace(/&#(\d+);/g, (_, n) => String.fromCharCode(n)));
  }

  function handOver(i) { // covers the table while the phone changes hands
    closeSheet();
    return new Promise(done => {
      const el = document.createElement('div');
      el.className = 'cover';
      el.innerHTML = `${faceOf(S.players[i])}<h2>${t('handTo', { name: nameOf(i) })}</h2><p>${t('handText', { name: nameOf(i) })}</p><button class="btn">${t('ready', { name: nameOf(i) })}</button>`;
      document.body.append(el);
      const b = $('button', el); b.focus();
      b.onclick = () => { G.me = i; S.cur === i && draw(); el.remove(); done(); };
      el._leave = () => { el.remove(); done(); };
    });
  }

  /* ---------- the player's own move ---------- */
  async function commit(move) {
    if (!myTurn()) return;
    const pre = E.preview(S, move);
    if (pre.over > 0 && !move.back) return giveBack(move, pre);
    if (pre.guests.length > 1 && move.patron == null) return pickPatron(move, pre.guests);
    const mine = run;
    if (G.mode === 'online') {
      busy = true; const sent = await Net.send(move); busy = false;
      if (mine !== run) return;
      if (!sent) { sheet(() => `<div class="head"><h2>${t('saveFailed')}</h2>${closer()}</div><div class="acts"><button class="btn" data-do="close">${t('back')}</button></div>`); return; }
    }
    closeSheet();
    if (await play(move) && mine === run) turn();
  }

  /* ---------- sheets ---------- */
  const dlg = $('#sheet'), page = $('#page');
  let onClose = null;
  function sheet(view, after) {
    redraw = () => { const s = view(); if (s) patch(page, s); else closeSheet(); };
    onClose = after || null;
    page.replaceChildren(); redraw();
    if (!redraw) return;
    if (!dlg.open) { if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', ''); }
    page.scrollTop = 0;
  }
  function closeSheet(why) {
    if (why === 'move' && dlg._stay) return; // looking something up while the others play is fine
    redraw = null; dlg._stay = dlg._lock = false;
    if (dlg.open) dlg.close ? dlg.close() : dlg.removeAttribute('open');
    const f = onClose; onClose = null; f?.();
  }
  dlg.addEventListener('cancel', e => { e.preventDefault(); if (!dlg._lock) closeSheet(); });
  dlg.addEventListener('click', e => { if (e.target === dlg && !dlg._lock) closeSheet(); });
  const closer = () => `<button class="x" data-do="close" aria-label="${t('close')}">${A.icon('close')}</button>`;

  function carpetSheet(id) {
    let silkFor = [0, 0, 0, 0, 0]; // yarns the player would rather replace with silk
    const view = () => {
      const card = E.CARDS[id], p = me(), b = E.bonus(p), held = p.held.find(h => h.id === id);
      const owner = S.players.findIndex((q, i) => i !== G.me && q.held.some(h => h.id === id));
      if (!held && owner < 0 && !S.market.flat().includes(id)) return null;
      const lack = E.missing(p, id, b), base = E.payment(p, id, b), can = !!base && owner < 0, mine = myTurn();
      let pay = base && base.slice(), spare = 0;
      if (can) {
        spare = p.yarn[5] - pay[5];
        silkFor = silkFor.map((n, c) => Math.min(n, pay[c]));
        while (E.sum(silkFor) > spare) silkFor[silkFor.findIndex(n => n > 0)]--;
        silkFor.forEach((n, c) => { pay[c] -= n; pay[5] += n; });
        spare -= E.sum(silkFor);
      }
      let silkLeft = p.yarn[5];
      const lines = card.cost.map((n, c) => {
        if (!n) return '';
        const need = Math.max(0, n - b[c]), own = Math.min(need, p.yarn[c]), swap = can ? silkFor[c] : 0, cells = [];
        for (let i = 0; i < own; i++) {
          const asSilk = i >= own - swap;
          cells.push(can && mine && (spare > 0 || asSilk) ? `<button data-do="swap" data-c="${c}" data-n="${asSilk ? -1 : 1}" data-k="s${c}${i}" aria-label="${colorName(asSilk ? 5 : c)}">${A.ball(asSilk ? 5 : c)}</button>` : `<span>${A.ball(c)}</span>`);
        }
        for (let i = own; i < need; i++) { if (silkLeft > 0) { silkLeft--; cells.push(`<span>${A.ball(5)}</span>`); } else cells.push(`<span class="gap c${c}" role="img" aria-label="${t('lacking')}: ${colorName(c)}"></span>`); }
        return `<div class="line">${A.tassel(c, n)}<span class="minus">${b[c] ? '&minus;' + A.square(c, Math.min(b[c], n)) : ''}</span><span class="paying">${need ? cells.join('') : `<span class="free">${t('free')}</span>`}</span></div>`;
      }).join('');
      let short = p.yarn[5];
      const lacking = lack.map((n, c) => { const s = Math.min(short, n); short -= s; return [c, n - s]; }).filter(([, n]) => n > 0);
      const worth = card.points === 1 ? t('worth1') : card.points ? t('worth', { n: card.points }) : t('worth0');
      const acts = [];
      if (owner >= 0) acts.push(`<p class="soft">${t('reservedBy', { name: nameOf(owner) })}</p>`);
      else {
        if (can) acts.push(`<button class="btn" data-do="weave" data-k="weave" ${mine ? '' : 'disabled'}>${E.sum(base) ? t('weave') : t('weaveFree')}</button>`);
        else acts.push(`<p class="lack"><span>${t('need')}</span>${lacking.map(([c, n]) => `<span>${n} ${A.pip(c)}</span>`).join('')}</p>`);
        if (!held) {
          if (p.held.length >= E.HOLD_LIMIT) acts.push(`<p class="soft">${t('shelfFull')}</p>`);
          else acts.push(`<button class="btn wool slim" data-do="reserve" data-k="reserve" ${mine ? '' : 'disabled'}>${S.bank[5] ? A.pip(5).replace('class="pip"', 'width="22" height="22"') + t('reserve') : t('reserveNoSilk')}</button>`);
        }
        if (!mine) acts.push(`<p class="soft">${t('notNow')}</p>`);
      }
      const swapHint = can && mine && p.yarn[5] > base[5] && E.sum(base.slice(0, 5)) ? `<p class="soft">${t('swap')}</p>` : '';
      sheetPay = can ? pay : null; sheetId = id;
      return `<div class="one"><div class="head"><h2>${designName(id)}</h2>${closer()}</div>
        <div class="big"><div class="frame">${rugCanvas(id, 10)}</div><div class="facts"><div class="worth"><b class="tag">${card.points}</b><span>${worth}</span></div><div class="gain">${A.ball(card.color)}<span>${t('gives')}</span></div><p class="soft">${t('level', { l: ROMAN[card.level] })}</p></div></div>
        <div class="rest"><div class="bill">${lines}</div>${swapHint}<div class="acts">${acts.join('')}</div></div></div>`;
    };
    sheet(view); dlg._stay = !myTurn();
    page._swap = (c, n) => { silkFor[c] = Math.max(0, silkFor[c] + n); redraw(); };
  }
  let sheetPay = null, sheetId = null;

  function deckSheet(l) {
    sheet(() => {
      const n = S.decks[l - 1].length, full = me().held.length >= E.HOLD_LIMIT, mine = myTurn();
      if (!n) return null;
      return `<div class="head"><h2>${t('unseen', { l: ROMAN[l] })}</h2>${closer()}</div>
        <div class="pile-back"><canvas data-back="${l}"></canvas></div><p>${t('unseenText', { n })}</p>${full ? `<p class="soft">${t('shelfFull')}</p>` : ''}
        <div class="acts"><button class="btn" data-do="reserveDeck" data-l="${l}" ${mine && !full ? '' : 'disabled'}>${S.bank[5] ? A.pip(5).replace('class="pip"', 'width="24" height="24"') + t('reserve') : t('reserveNoSilk')}</button>${mine ? '' : `<p class="soft">${t('notNow')}</p>`}</div>`;
    });
    dlg._stay = !myTurn();
  }

  function giveBack(move, pre) {
    const back = [0, 0, 0, 0, 0, 0];
    sheet(() => {
      const left = pre.over - E.sum(back), total = E.sum(pre.yarn);
      return `<div class="head"><h2>${t('tooMuch', { n: total })}</h2></div><p>${pre.over === 1 ? t('tooMuchText1') : t('tooMuchText', { k: pre.over })}</p>
        <div class="keys">${pre.yarn.map((n, c) => `<button data-do="back" data-c="${c}" data-k="b${c}" ${n - back[c] > 0 && left > 0 ? '' : 'disabled'} aria-label="${colorName(c)}: ${n - back[c]}">${A.ball(c)}<b class="tag">${n - back[c]}</b></button>`).join('')}</div>
        <div class="tray">${expand(back).map(c => `<button data-do="unback" data-c="${c}" aria-label="${t('clear')}: ${colorName(c)}">${A.ball(c)}</button>`).join('')}${'<span class="hole"></span>'.repeat(left)}</div>
        <div class="acts two"><button class="btn wool" data-do="close">${t('cancel')}</button><button class="btn" data-do="backDone" ${left ? 'disabled' : ''}>${t('giveBack')}</button></div>`;
    }, () => { if (!busy) drawAct(); });
    page._back = back; page._move = move;
  }

  function pickPatron(move, guests) {
    sheet(() => `<div class="head"><h2>${t('choosePatron')}</h2>${closer()}</div><p>${t('choosePatronText')}</p>
      <div class="guests">${guests.map(id => `<button class="guest" data-do="guest" data-id="${id}">${patronFace(id)}<span>${patronName(id)}</span></button>`).join('')}</div>`);
    page._move = move;
  }

  function patronSheet(id) {
    sheet(() => {
      if (!S.patrons.includes(id)) return null;
      const need = E.PATRONS[id].need;
      return `<div class="head"><div class="who">${patronFace(id)}<div><h2>${patronName(id)}</h2><p>${t('worth', { n: 3 })}</p></div></div>${closer()}</div><p>${t('patronText')}</p>
        <div class="moves">${S.players.map((p, i) => { const b = E.bonus(p); return `<div class="mv">${faceOf(p)}<div class="who" style="gap:14px;flex-wrap:wrap"><b>${esc(plain(nameOf(i)))}</b>${need.map((n, c) => n ? `<span class="minus" style="display:flex;align-items:center;gap:5px;font-weight:700">${A.square(c, '').replace('class="sq', 'style="width:20px;height:25px" class="sq')}${Math.min(b[c], n)}/${n}</span>` : '').join('')}</div></div>`; }).join('')}</div>`;
    });
    dlg._stay = true;
  }
  const plain = s => s; // names are escaped where they are printed

  function weaverSheet(i) {
    sheet(() => {
      const p = S.players[i], b = E.bonus(p);
      return `<div class="head"><div class="who">${faceOf(p)}<div><h2>${esc(nameOf(i))}</h2><p>${E.points(p)} ${t('points')}</p></div></div>${closer()}</div>
        <div class="field"><span>${t('yarnHeld')}</span><div class="hold">${p.yarn.map((n, c) => `<i class="yn c${c} ${n ? '' : 'none'}">${n || ''}</i>`).join('')}</div></div>
        <div class="field"><span>${t('carpetsWoven')}</span>${p.cards.length ? `<div class="hold">${squares(b)}</div>${wall(p.cards)}` : `<p class="soft">${t('nothing')}</p>`}</div>
        ${p.patrons.length ? `<div class="field"><span>${t('patrons')}</span><div class="tray" style="justify-content:start">${p.patrons.map(id => `<span style="width:56px;height:56px">${patronFace(id)}</span>`).join('')}</div></div>` : ''}
        <div class="field"><span>${t('reserved')}</span>${p.held.length ? `<div class="wall">${p.held.map(h => h.secret ? `<span class="cell"><span class="back-rug" role="img" aria-label="${t('unseenHidden', { name: nameOf(i) })}"></span></span>` : `<button class="cell" data-do="carpet" data-id="${h.id}">${cardCanvas(h.id)}${E.CARDS[h.id].points ? `<b class="tag">${E.CARDS[h.id].points}</b>` : ''}</button>`).join('')}</div>${p.held.some(h => h.secret) ? `<p class="soft">${t('unseenHidden', { name: nameOf(i) })}</p>` : ''}` : `<p class="soft">${t('nothing')}</p>`}</div>`;
    });
    dlg._stay = true;
  }
  const wall = ids => `<div class="wall">${ids.map(id => `<span class="cell" role="img" aria-label="${designName(id)}, ${colorName(E.CARDS[id].color)}">${cardCanvas(id)}${E.CARDS[id].points ? `<b class="tag">${E.CARDS[id].points}</b>` : ''}</span>`).join('')}</div>`;

  const storyLine = L => {
    const [words, art] = moveLine(L, L.p);
    return `<div class="mv">${faceOf(S.players[L.p])}<div class="pips"><span>${words}</span>${art}${L.back ? `<span>, ${t('gaveBack')}</span>${A.pips(expand(L.back))}` : ''}${L.patron != null ? `<span>. ${L.p === G.me && !S.players[L.p].name ? t('visitsYou', { patron: patronName(L.patron) }) : t('visits', { patron: patronName(L.patron), name: nameOf(L.p) })}</span>` : ''}</div></div>`;
  };
  function storySheet() {
    sheet(() => `<div class="head"><h2>${t('round', { n: roundNo() })}</h2>${closer()}</div><div class="moves">${G.story.slice(-16).reverse().map(storyLine).join('')}</div>`);
    dlg._stay = true;
  }

  const toggles = () => `<button class="btn wool slim" data-do="toggle" data-w="sound">${A.icon(cfg.sound ? 'sound' : 'mute')}${t('sound')}: ${t(cfg.sound ? 'on' : 'off')}</button>
    <button class="btn wool slim" data-do="toggle" data-w="music">${A.icon('note')}${t('music')}: ${t(cfg.music ? 'on' : 'off')}</button>`;
  function menuSheet() {
    sheet(() => `<div class="head"><h2>${t('round', { n: roundNo() })}</h2>${closer()}</div>
      <div class="acts"><button class="btn" data-do="close">${t('back')}</button><button class="btn wool slim" data-do="how">${A.icon('help')}${t('how')}</button></div>
      ${settings()}
      <div class="acts"><button class="btn wool slim" data-do="leave">${A.icon('door')}${t('leave')}</button></div>`);
    dlg._stay = true;
  }

  const styles = () => (LOOKS.length < 2 ? '' : `<div class="field"><span>${t('skin')}</span><div class="looks" role="group" aria-label="${t('skin')}">${['woven', 'enamel', 'illustrated', 'original'].map(v => `<button data-do="skin" data-v="${v}" data-k="look${v}" aria-pressed="${v === look()}"><canvas data-look="${v}"></canvas><span>${t('skin_' + v)}</span></button>`).join('')}</div></div>`);
  const settings = () => `${styles()}<div class="acts two">${toggles()}<button class="btn wool slim" data-do="toggle" data-w="fast">${t('speed')}: ${t(cfg.fast ? 'on' : 'off')}</button><button class="btn wool slim" data-do="lang">${Words.WORDS[Words.lang === 'en' ? 'ka' : 'en'].langName}</button></div>`;
  function settingsSheet() {
    sheet(() => `<div class="head"><h2>${t('settings')}</h2>${closer()}</div>${settings()}<div class="acts"><button class="btn" data-do="close">${t('got')}</button></div>`);
  }

  function howSheet() {
    const demo = 57;
    sheet(() => `<div class="head"><h2>${t('how')}</h2>${closer()}</div><div class="rules">
      <section><h3>${t('h1')}</h3><p>${t('h1t')}</p></section>
      <section><h3>${t('h2')}</h3><div class="do"><span class="art">${A.ball(0)}${A.ball(1)}${A.ball(2)}</span><span>${t('h2a')}</span><span class="art">${A.ball(3)}${A.ball(3)}</span><span>${t('h2b')}</span><span class="art">${A.tassel(0, 2).replace('class="ts', 'style="--w:110px" class="ts')}${A.tassel(1, 1).replace('class="ts', 'style="--w:110px" class="ts')}</span><span>${t('h2c')}</span><span class="art">${A.icon('shelf').replace('class="icon"', 'width="34" height="34"')}${A.ball(5)}</span><span>${t('h2d')}</span></div></section>
      <section><h3>${t('h3')}</h3><div class="read">${rugHTML(demo, null, { attrs: 'tabindex="-1" disabled' })}<ul><li><b class="tag">${E.CARDS[demo].points}</b><span>${t('h3a')}</span></li><li>${A.ball(E.CARDS[demo].color)}<span>${t('h3b')}</span></li><li>${A.tassel(E.CARDS[demo].cost.findIndex(n => n > 0), E.CARDS[demo].cost.find(n => n > 0))}<span>${t('h3c')}</span></li></ul></div></section>
      <section><h3>${t('h4')}</h3><p>${t('h4t')}</p></section>
      <section><h3>${t('h5')}</h3><p>${t('h5t')}</p></section>
      <section><h3>${t('h6')}</h3><div class="do" style="grid-template-columns:64px minmax(0,1fr)"><span style="width:64px;height:64px">${patronFace(1)}</span><span>${t('h6t')}</span></div></section>
      </div><div class="acts"><button class="btn" data-do="close">${t('got')}</button></div>`);
    dlg._stay = true;
  }

  /* ---------- setting up ---------- */
  const seg = (what, value, options) => `<div class="seg" role="group">${options.map(([v, label]) => `<button data-do="set" data-w="${what}" data-v="${v}" data-k="${what}${v}" aria-pressed="${v === value}">${label}</button>`).join('')}</div>`;
  const faceTiny = names => `<span class="faces">${names.map(n => faceOf({ face: n })).join('')}</span>`;

  function soloSheet() {
    sheet(() => {
      const r = store.stats[cfg.level];
      return `<div class="head"><h2>${t('soloTitle')}</h2>${closer()}</div>
        <div class="field"><span>${t('rivals')}</span>${seg('rivals', cfg.rivals, [1, 2, 3].map(n => [n, faceTiny(F.COMPUTER.slice(0, n))]))}</div>
        <div class="field"><span>${t('strength')}</span>${seg('level', cfg.level, [[1, t('easy')], [2, t('normal')], [3, t('hard')]])}${r?.n ? `<p class="soft">${r.best ? t('recordBest', { w: r.w, n: r.n, r: r.best }) : t('record', { w: r.w, n: r.n })}</p>` : ''}</div>
        <div class="field"><span>${t('goal')}</span>${seg('target', cfg.target, [[10, t('goal10')], [15, t('goal15')], [20, t('goal20')]])}</div>
        <div class="acts"><button class="btn" data-do="startSolo">${t('start')}</button>${store.game ? `<p class="soft" style="text-align:center">${t('replaces')}</p>` : ''}</div>`;
    });
  }
  function seats() { return cfg.pass || (cfg.pass = [{ name: '', face: 'braid' }, { name: '', face: 'curls' }]); }
  function passSheet() {
    sheet(() => `<div class="head"><h2>${t('passTitle')}</h2>${closer()}</div>
      <div class="people">${seats().map((p, i) => `<div class="person"><button class="pick" data-do="face" data-i="${i}" data-k="f${i}" aria-label="${t('changeFace')}">${faceOf(p)}</button><input type="text" id="name${i}" data-i="${i}" maxlength="14" autocomplete="off" placeholder="${t('player', { n: i + 1 })}" aria-label="${t('player', { n: i + 1 })}" value="${esc(p.name)}">${seats().length > 2 ? `<button class="x" style="margin:0" data-do="unseat" data-i="${i}" aria-label="${t('remove')}">${A.icon('close')}</button>` : '<span></span>'}</div>`).join('')}</div>
      ${seats().length < 4 ? `<button class="btn wool slim" data-do="seat">${t('add')}</button>` : ''}
      <div class="field"><span>${t('goal')}</span>${seg('passTarget', cfg.passTarget, [[10, t('goal10')], [15, t('goal15')], [20, t('goal20')]])}</div>
      <div class="acts"><button class="btn" data-do="startPass">${t('start')}</button>${store.game ? `<p class="soft" style="text-align:center">${t('replaces')}</p>` : ''}</div>`);
  }
  page.addEventListener('input', e => { const i = e.target.dataset?.i; if (e.target.id?.startsWith('name') && seats()[i]) { seats()[i].name = e.target.value; keep(); } else if (e.target.id === 'myname') { cfg.name = e.target.value; keep(); } });

  function begin(mode, players, target, seed = (Math.random() * 4294967296) >>> 0, log = [], extra = {}) {
    run++; busy = false; sel = [];
    G = { mode, seed, target, players, log: [], story: [], word: '', since: Date.now(), me: Math.max(0, players.findIndex(p => p.kind === 'human')), ...extra };
    S = E.newGame({ seed, target, players });
    for (const m of log) { S = E.apply(S, m); G.log.push(m); G.story.push(S.last); }
    if (mode === 'pass') G.me = S.cur;
    G.story = G.story.slice(-60);
    $('.cover')?.remove(); $('#fx').replaceChildren();
    closeSheet(); show('game'); $('#act')._was = null;
    draw(); requestAnimationFrame(fit);
    if (!log.length && mode !== 'online') { remember(); dealIn(); } else turn();
  }
  async function dealIn() { // the carpets drop open one after another
    const mine = run; busy = true;
    const starter = nameOf(0);
    G.word = `<div class="say"><b>${S.players[0].kind === 'human' && G.mode === 'solo' ? t('yourTurn') : t('starts', { name: starter })}</b></div>`; html($('#act'), G.word);
    if (!CALM) for (const row of $$('#market .row')) { for (const s of $$('.slot', row)) { unroll(s); await wait(pace(55)); } if (mine !== run) return; }
    await wait(pace(420));
    if (mine !== run) return;
    busy = false; turn();
  }
  function startSolo() {
    const people = [{ name: '', kind: 'human', face: cfg.face }, ...F.COMPUTER.slice(0, cfg.rivals).map(f => ({ name: '', kind: 'ai', face: f, level: cfg.level }))];
    const k = Math.floor(Math.random() * people.length); // someone else may well go first
    begin('solo', people.slice(k).concat(people.slice(0, k)), cfg.target);
  }
  function startPass() {
    const people = seats().map((p, i) => ({ name: p.name.trim() || plainPlayer(i + 1), kind: 'human', face: p.face }));
    const k = Math.floor(Math.random() * people.length);
    begin('pass', people.slice(k).concat(people.slice(0, k)), cfg.passTarget);
  }
  const plainPlayer = n => Words.WORDS[Words.lang].player.replace('{n}', n);
  function resume() {
    const g = store.game;
    try { begin(g.mode, g.players, g.target, g.seed, g.log); }
    catch (e) { console.warn('saved game no longer fits', e); store.game = null; keep(); home(); }
  }
  function leave() { run++; busy = false; sel = []; closeSheet(); $('.cover')?.remove(); $('#fx').replaceChildren(); if (G?.mode === 'online') Net.close(); S = G = null; home(); }

  /* ---------- the end ---------- */
  function finish() {
    const rank = E.ranking(S), top = rank.filter(r => r.place === 1), human = G.mode !== 'pass';
    const won = human && top.some(r => r.i === G.me);
    if (G.mode === 'solo' && !G.counted) {
      const lv = S.players.find(p => p.kind === 'ai').level, r = store.stats[lv] || (store.stats[lv] = { n: 0, w: 0, best: 0 });
      r.n++; if (won) { r.w++; if (G.target === 15 && (!r.best || roundNo() < r.best)) r.best = roundNo(); }
      G.counted = true;
    }
    if (G.mode === 'online') Net.finished(); else store.game = null;
    keep();
    G.wall = human ? G.me : top[0].i;
    Sound.play(human && !won ? 'lose' : 'win');
    closeSheet(); show('end'); drawEnd(); $('#end').scrollTop = 0;
    say($('#end h2').textContent);
  }
  function drawEnd() {
    const rank = E.ranking(S), top = rank.filter(r => r.place === 1), human = G.mode !== 'pass', won = human && top.some(r => r.i === G.me);
    const title = top.length > 1 ? t('shared') : won ? t('youWin') : t('wins', { name: nameOf(top[0].i) });
    const second = rank.find(r => r.place === 2), tie = top.length === 1 && second && second.points === top[0].points;
    const p = S.players[G.wall];
    html($('#end'), `<div class="in"><div class="top"><span class="faces">${top.map(r => faceOf(S.players[r.i])).join('')}</span><h2>${title}</h2><p>${tie ? t('tieBreak') : t('endIn', { n: roundNo() })}</p></div>
      <div>${rank.map(r => `<button class="place" data-do="wall" data-i="${r.i}" data-k="w${r.i}" aria-pressed="${r.i === G.wall}"><b>${r.place}</b>${faceOf(S.players[r.i])}<span><strong>${esc(nameOf(r.i))}</strong><small>${r.cards === 1 ? t('carpets1') : t('carpetsN', { n: r.cards })}</small></span><span class="pt">${r.points}</span></button>`).join('')}</div>
      <div class="acts two"><button class="btn wool" data-do="home">${t('home')}</button><button class="btn" data-do="again">${t('again')}</button></div>
      <div class="field"><span>${human && G.wall === G.me ? t('yourWall') : t('wallOf', { name: nameOf(G.wall) })}</span>${p.cards.length ? wall(p.cards) : `<p>${t('nothing')}</p>`}</div></div>`);
  }

  let toastTimer = 0;
  function toast(text) { // a short word at the top of the screen
    let el = $('#toast');
    if (!el) { el = document.createElement('div'); el.id = 'toast'; el.setAttribute('role', 'status'); }
    (dlg.open ? dlg : document.body).append(el); // a sheet covers everything outside it
    el.textContent = text; el.classList.add('on');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('on'), 4200);
  }

  /* ---------- first screen ---------- */
  let woven = false;
  function home() {
    show('home');
    let line = '';
    if (store.game) {
      try {
        const g = store.game; let s = E.newGame({ seed: g.seed, target: g.target, players: g.players });
        for (const m of g.log) s = E.apply(s, m);
        const n = Math.floor(s.turn / s.players.length) + 1;
        if (g.mode === 'pass') line = t('resumePass', { n, name: s.players[s.cur].name });
        else { const i = s.players.findIndex(p => p.kind === 'human'), pts = s.players.map(E.points), best = Math.max(...pts.filter((_, k) => k !== i)); line = pts[i] > best ? t('resumeTop', { n, a: pts[i] }) : pts[i] === best ? t('resumeEven', { n, a: best }) : t('resumeAt', { n, a: pts[i], b: best }); }
      } catch { store.game = null; keep(); }
    }
    const table = Net.saved(), names = table && table.seats.map(x => esc(window.Table.seatName(x))).join(', ');
    const main = table ? `<button class="btn main" data-do="resumeOnline">${t('resumeOnline')}<small>${names}</small></button>` : store.game ? `<button class="btn main" data-do="resume">${t('resume')}<small>${line}</small></button>` : `<button class="btn main" data-do="solo">${t('solo')}</button>`;
    const rest = [table && store.game && ['resume', t('resume')], (table || store.game) && ['solo', t('solo')], ['passOpen', t('pass')], ['online', t('online')]].filter(Boolean);
    const outside = Rooms.kind === 'open' ? `<button class="tool" data-do="tellFriends" aria-label="${t('share')}">${A.icon('share')}</button>` : `<claude-share hidden><button class="tool" aria-label="${t('share')}">${A.icon('share')}</button></claude-share>`;
    html($('#home'), `<div id="hang"><div class="rod"></div><h1 id="hero" aria-label="Pardagi"><canvas></canvas></h1></div>
      <div id="doors">${main}<div class="two ${rest.length % 2 ? 'odd' : ''}">${rest.map(([go, label]) => `<button class="btn wool slim" data-do="${go}">${label}</button>`).join('')}</div>
      <div class="tools"><button class="tool" data-do="how">${A.icon('help')}${t('how')}</button><button class="tool" data-do="settings" aria-label="${t('settings')}">${A.icon('settings')}</button>${outside}${window.Install?.button() || ''}<button class="tool" data-do="lang">${Words.WORDS[Words.lang === 'en' ? 'ka' : 'en'].langName}</button></div></div>`);
    heroSize();
  }
  function heroSize() { // hangs the title carpet, as long as the space allows
    const box = $('#hang');
    if (screen !== 'home' || !box) return;
    const css = getComputedStyle(box), W = box.clientWidth, H = box.clientHeight - parseFloat(css.paddingTop) - 22;
    const wide = Math.min(W * 0.9, 560, H * 111 / 57), knots = 111;
    let tall = Math.floor(H / (wide / knots)); tall = Math.max(57, Math.min(171, tall)); if (tall % 2 === 0) tall--;
    const el = $('#hero'), key = [Math.round(wide), tall, Words.lang].join();
    if (el._key === key) return;
    el._key = key;
    el.style.width = wide + 'px'; el.style.height = wide * tall / knots + 'px';
    const k = Math.max(4, Math.min(8, Math.ceil(wide / knots * (devicePixelRatio || 1)))), L = C.hero(knots, tall, Words.lang), c = $('canvas', el);
    c.width = knots * k; c.height = tall * k;
    C.paint(c.getContext('2d'), L.a, k, knots, tall, 3);
    if (!woven && !CALM) c.animate([{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 1500, easing: 'steps(38,end)' });
    woven = true;
  }

  /* ---------- taps ---------- */
  const DO = {
    close: () => closeSheet(), menu: menuSheet, settings: settingsSheet, how: howSheet, solo: soloSheet, passOpen: passSheet, story: storySheet, resume, leave, startSolo, startPass,
    home: () => leave(), online: () => Net.lobby(),
    tellFriends: async () => {
      const url = location.origin + location.pathname, text = t('tellText');
      if (navigator.share) { try { await navigator.share({ title: 'Pardagi', text, url }); return; } catch (e) { if (e?.name === 'AbortError') return; } }
      try { await navigator.clipboard.writeText(url); toast(t('copied')); } catch { toast(url); }
    },
    again: () => { if (G.mode === 'online') { leave(); Net.lobby(); return; } const k = Math.floor(Math.random() * G.players.length); begin(G.mode, G.players.slice(k).concat(G.players.slice(0, k)), G.target); },
    wall: d => { G.wall = +d.i; drawEnd(); },
    weaver: d => weaverSheet(+d.i), patron: d => patronSheet(+d.id), carpet: d => carpetSheet(+d.id), deck: d => deckSheet(+d.l),
    yarn: d => {
      const c = +d.c;
      if (!myTurn()) return;
      if (E.canAdd(S, sel, c)) { sel = sel.concat(c); Sound.play('pick', c); navigator.vibrate?.(8); }
      else if (sel.includes(c)) { sel = sel.filter((x, i) => i !== sel.lastIndexOf(c)); Sound.play('drop', c); }
      else return;
      drawBank(); drawAct();
    },
    unpick: d => { Sound.play('drop', sel[+d.i]); sel = sel.filter((_, i) => i !== +d.i); drawBank(); drawAct(); },
    take: () => commit({ t: 'take', c: sel.slice() }), pass: () => commit({ t: 'pass' }),
    weave: () => { const std = E.payment(me(), sheetId), m = { t: 'buy', id: sheetId }; if (sheetPay && String(sheetPay) !== String(std)) m.pay = sheetPay; commit(m); },
    reserve: () => commit({ t: 'hold', id: sheetId }), reserveDeck: d => commit({ t: 'hold', deck: +d.l }),
    swap: d => page._swap(+d.c, +d.n),
    back: d => { page._back[+d.c]++; Sound.play('drop', +d.c); redraw(); }, unback: d => { page._back[+d.c]--; Sound.play('pick', +d.c); redraw(); },
    backDone: () => { const m = { ...page._move, back: page._back.slice() }; commit(m); },
    guest: d => commit({ ...page._move, patron: +d.id }),
    set: d => { cfg[d.w] = +d.v; keep(); redraw(); },
    skin: d => { if (!LOOKS.includes(d.v) || d.v === look()) return; cfg.skin = d.v; keep(); redraw?.(); restyle(); },
    face: d => { const p = seats()[+d.i], all = [...F.WEAVERS, ...F.COMPUTER], used = seats().map(q => q.face); let k = all.indexOf(p.face); do k = (k + 1) % all.length; while (used.includes(all[k])); p.face = all[k]; keep(); redraw(); },
    seat: () => { const used = seats().map(q => q.face); seats().push({ name: '', face: [...F.WEAVERS, ...F.COMPUTER].find(f => !used.includes(f)) }); keep(); redraw(); },
    unseat: d => { seats().splice(+d.i, 1); keep(); redraw(); },
    toggle: d => { cfg[d.w] = !cfg[d.w]; if (d.w !== 'fast') Sound.set(d.w, cfg[d.w]); keep(); if (screen === 'home') home(); redraw?.(); },
    lang: () => { cfg.lang = Words.lang === 'en' ? 'ka' : 'en'; speak(); keep(); if (screen === 'home') { woven = true; home(); } else if (screen === 'game') draw(); redraw?.(); },
  };
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-do]');
    if (!el || el.disabled) return;
    Sound.wake();
    const f = DO[el.dataset.do] || Net.DO[el.dataset.do] || window.Install?.DO[el.dataset.do];
    if (!f) return;
    if (!['yarn', 'unpick', 'take', 'weave', 'reserve', 'reserveDeck', 'back', 'unback'].includes(el.dataset.do)) Sound.play('tap');
    f(el.dataset);
  });
  document.addEventListener('pointerdown', () => Sound.wake(), { once: true });

  function speak() { Words.lang = cfg.lang || (/^ka/i.test(navigator.language || '') ? 'ka' : 'en'); document.documentElement.lang = Words.lang; }

  let settle = 0;
  new ResizeObserver(() => { cancelAnimationFrame(settle); settle = requestAnimationFrame(() => { fit(); heroSize(); }); }).observe(document.body);

  /* ---------- start ---------- */
  function boot(kept) {
    try { recall(JSON.parse(localStorage.getItem(KEY))); } catch { /* nothing saved, or saving is off */ }
    if (kept?.store) recall(kept.store);
    speak(); A.install(); document.documentElement.dataset.skin = look(); (window.Install?.ready || new Promise(ok => setTimeout(ok, 1200))).then(warm);
    Sound.set('sound', cfg.sound); Sound.on.music = false;
    if (cfg.music) document.addEventListener('pointerdown', () => { if (cfg.music) Sound.set('music', true); }, { once: true });
    if (kept?.playing && store.game) resume(); else home();
    Net.boot();
    document.fonts?.ready.then(() => { fit(); });
  }

  // What the online part needs from this file.
  window.Table = {
    get S() { return S; }, get G() { return G; }, get busy() { return busy; }, get sel() { return sel; }, cfg, keep, begin, play, turn, sheet, closeSheet, closer, faceOf, leave, nameOf, home, pace, toast, lock: v => { dlg._lock = v; },
    seatName: s => (s.bot ? Words.names().computer[s.face] : String(s.name || '')),
    refresh: () => { if (S && screen === 'game') { drawRivals(); drawAct(); } },
    ponder: i => { G.word = `<div class="say"><b>${t('thinks', { name: nameOf(i) })}</b></div>`; const last = $('#act')._was; draw(); if (last?.includes('data-do="story"')) { G.word = last; html($('#act'), last); } },
    redraw: () => redraw?.(), get run() { return run; },
  };
  const hot = window.claude?.hot;
  hot?.snapshot?.(() => ({ store, playing: screen === 'game' && G?.mode !== 'online' }));
  if (hot?.ready) hot.ready(boot); else boot(hot?.data);
}
