// Pardagi: the rules. No drawing here and no hidden randomness: the same seed
// and the same moves always give the same game, which is what saving, replaying
// and playing online rely on.
(function (root) {
  'use strict';

  const COLORS = ['madder', 'indigo', 'saffron', 'nettle', 'walnut']; // 0-4
  const SILK = 5;          // stands in for any colour
  const YARN_LIMIT = 10;   // most yarn you may keep at the end of a turn
  const HOLD_LIMIT = 3;    // most carpets you may set aside
  const PATRON_POINTS = 3;

  // The deck. One line makes five carpets, one per colour.
  // [level, points, price], where a price is [steps round the colour wheel, amount].
  const PATTERNS = [
    [1, 0, [[1, 1], [3, 1]]],
    [1, 0, [[1, 1], [2, 1], [4, 1]]],
    [1, 0, [[1, 1], [3, 2], [4, 1]]],
    [1, 0, [[0, 1], [2, 3]]],
    [1, 0, [[1, 2], [4, 2]]],
    [1, 0, [[0, 1], [3, 1], [4, 2]]],
    [1, 1, [[1, 3], [2, 2]]],
    [1, 1, [[2, 2], [3, 2], [4, 2]]],

    [2, 1, [[1, 2], [2, 2], [3, 2], [4, 1]]],
    [2, 2, [[1, 4], [3, 3]]],
    [2, 2, [[0, 2], [1, 3], [2, 3]]],
    [2, 2, [[3, 5], [4, 1]]],
    [2, 3, [[0, 1], [2, 4], [3, 4]]],
    [2, 3, [[0, 3], [1, 3], [4, 4]]],

    [3, 3, [[1, 3], [2, 3], [3, 3], [4, 3]]],
    [3, 4, [[1, 6], [3, 3]]],
    [3, 4, [[1, 1], [2, 5], [4, 4]]],
    [3, 5, [[0, 3], [3, 2], [4, 6]]],
  ];

  const CARDS = [];
  PATTERNS.forEach(([level, points, price], pattern) => {
    for (let color = 0; color < 5; color++) {
      const cost = [0, 0, 0, 0, 0];
      for (const [step, n] of price) cost[(color + step) % 5] = n;
      CARDS.push({ id: CARDS.length, level, points, color, cost, pattern });
    }
  });

  // Patrons: how many carpets of each colour they want to see.
  const PATRONS = [
    [4, 3, 0, 0, 0], [0, 4, 3, 0, 0], [0, 0, 4, 3, 0], [0, 0, 0, 4, 3], [3, 0, 0, 0, 4],
    [3, 0, 2, 2, 0], [0, 3, 0, 2, 2], [2, 0, 3, 0, 2], [2, 2, 0, 3, 0], [0, 2, 2, 0, 3],
  ].map((need, id) => ({ id, need, points: PATRON_POINTS }));

  function rng(seed) { // mulberry32
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(list, rand) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  const sum = a => { let s = 0; for (const n of a) s += n; return s; };

  // players: [{name, kind, level, face}]
  function newGame({ seed, players, target = 15 }) {
    const n = players.length;
    if (n < 2 || n > 4) throw new Error('players');
    const rand = rng(seed);
    const pile = [0, 0, 4, 5, 7][n];
    const decks = [1, 2, 3].map(l => shuffle(CARDS.filter(c => c.level === l).map(c => c.id), rand));
    const market = decks.map(d => [d.pop(), d.pop(), d.pop(), d.pop()]);
    return {
      seed, target,
      players: players.map(p => ({ ...p, yarn: [0, 0, 0, 0, 0, 0], cards: [], held: [], patrons: [] })),
      bank: [pile, pile, pile, pile, pile, 5],
      decks, market,
      patrons: shuffle(PATRONS.map(p => p.id), rand).slice(0, n + 1),
      turn: 0, cur: 0, passes: 0, final: false, over: false, last: null,
    };
  }

  function clone(s) {
    return {
      ...s,
      players: s.players.map(p => ({ ...p, yarn: p.yarn.slice(), cards: p.cards.slice(), held: p.held.slice(), patrons: p.patrons.slice() })),
      bank: s.bank.slice(),
      decks: s.decks.map(d => d.slice()),
      market: s.market.map(r => r.slice()),
      patrons: s.patrons.slice(),
    };
  }

  function bonus(p) { // carpets woven, by colour: what each later carpet gets for free
    const b = [0, 0, 0, 0, 0];
    for (const id of p.cards) b[CARDS[id].color]++;
    return b;
  }
  function points(p) {
    let s = p.patrons.length * PATRON_POINTS;
    for (const id of p.cards) s += CARDS[id].points;
    return s;
  }

  // What p would pay for a carpet: its own colours first, silk for the rest. null if it can't.
  function payment(p, id, b = bonus(p)) {
    const pay = [0, 0, 0, 0, 0, 0];
    const cost = CARDS[id].cost;
    for (let c = 0; c < 5; c++) {
      const need = Math.max(0, cost[c] - b[c]);
      pay[c] = Math.min(need, p.yarn[c]);
      pay[SILK] += need - pay[c];
    }
    return pay[SILK] <= p.yarn[SILK] ? pay : null;
  }
  // Yarn still missing for a carpet, by colour, before silk is counted.
  function missing(p, id, b = bonus(p)) {
    return CARDS[id].cost.map((n, c) => Math.max(0, n - b[c] - p.yarn[c]));
  }

  function openColors(s) { return [0, 1, 2, 3, 4].filter(c => s.bank[c] > 0); }

  // Is this a complete, legal handful of yarn?
  function canTake(s, picks) {
    if (picks.some(c => !(c >= 0 && c < 5) || s.bank[c] < 1)) return false;
    if (picks.length === 2 && picks[0] === picks[1]) return s.bank[picks[0]] >= 4;
    return new Set(picks).size === picks.length && picks.length > 0 &&
      picks.length === Math.min(3, openColors(s).length);
  }
  // May this colour be added to the handful so far?
  function canAdd(s, picks, c) {
    if (c === SILK || s.bank[c] < 1) return false;
    if (picks.length === 0) return true;
    if (picks.length === 1 && picks[0] === c) return s.bank[c] >= 4;
    if (picks.length === 2 && picks[0] === picks[1]) return false;
    return picks.length < 3 && !picks.includes(c);
  }

  // Every move open to the current player, leaving out what to give back.
  function legal(s) {
    if (s.over) return [];
    const p = s.players[s.cur], out = [], open = openColors(s);
    if (open.length >= 3) {
      for (let a = 0; a < open.length; a++)
        for (let b = a + 1; b < open.length; b++)
          for (let c = b + 1; c < open.length; c++) out.push({ t: 'take', c: [open[a], open[b], open[c]] });
    } else if (open.length) out.push({ t: 'take', c: open });
    for (const c of open) if (s.bank[c] >= 4) out.push({ t: 'take', c: [c, c] });
    const b = bonus(p);
    const table = s.market.flat().filter(id => id != null);
    for (const id of table.concat(p.held.map(h => h.id))) if (payment(p, id, b)) out.push({ t: 'buy', id });
    if (p.held.length < HOLD_LIMIT) {
      for (const id of table) out.push({ t: 'hold', id });
      s.decks.forEach((d, l) => { if (d.length) out.push({ t: 'hold', deck: l + 1 }); });
    }
    if (!out.length) out.push({ t: 'pass' });
    return out;
  }

  function waiting(s, p) { // patrons who would visit p now
    const b = bonus(p);
    return s.patrons.filter(id => id != null && PATRONS[id].need.every((n, c) => b[c] >= n));
  }

  const fail = code => { const e = new Error(code); e.code = code; throw e; };

  // Plays one whole turn and returns the new state. The move may carry
  // back: [6 numbers] when the player ends over the yarn limit, and
  // patron: id when more than one patron would visit.
  function apply(state, move) {
    if (state.over) fail('over');
    const s = clone(state), me = s.cur, p = s.players[me];
    const last = { p: me, t: move.t, turn: s.turn };

    if (move.t === 'take') {
      if (!Array.isArray(move.c) || !canTake(s, move.c)) fail('take');
      for (const c of move.c) { s.bank[c]--; p.yarn[c]++; }
      last.c = move.c.slice();
    } else if (move.t === 'hold') {
      if (p.held.length >= HOLD_LIMIT) fail('hold');
      if (move.deck) {
        const d = s.decks[move.deck - 1];
        if (!d || !d.length) fail('hold');
        last.id = d.pop(); last.deck = move.deck;
        p.held.push({ id: last.id, secret: true });
      } else {
        draw(s, move.id, last);
        p.held.push({ id: move.id, secret: false });
      }
      last.silk = s.bank[SILK] > 0;
      if (last.silk) { s.bank[SILK]--; p.yarn[SILK]++; }
    } else if (move.t === 'buy') {
      const h = p.held.findIndex(x => x.id === move.id);
      const pay = move.pay ? checkPay(p, move.id, move.pay) : payment(p, move.id);
      if (!pay) fail('buy');
      if (h >= 0) { p.held.splice(h, 1); last.id = move.id; last.heldSlot = h; } else draw(s, move.id, last);
      for (let c = 0; c < 6; c++) { p.yarn[c] -= pay[c]; s.bank[c] += pay[c]; }
      p.cards.push(move.id);
      last.pay = pay;
    } else if (move.t === 'pass') {
      if (legal(state)[0].t !== 'pass') fail('pass');
    } else fail('move');

    const over = sum(p.yarn) - YARN_LIMIT;
    if (over > 0) {
      const back = move.back;
      if (!Array.isArray(back) || back.length !== 6 || sum(back) !== over ||
        back.some((n, c) => !Number.isInteger(n) || n < 0 || n > p.yarn[c])) fail('back');
      for (let c = 0; c < 6; c++) { p.yarn[c] -= back[c]; s.bank[c] += back[c]; }
      last.back = back.slice();
    }

    const guests = waiting(s, p);
    if (guests.length) {
      let id = guests[0];
      if (guests.length > 1) { if (!guests.includes(move.patron)) fail('patron'); id = move.patron; }
      s.patrons[s.patrons.indexOf(id)] = null;
      p.patrons.push(id);
      last.patron = id;
    }

    s.passes = move.t === 'pass' ? s.passes + 1 : 0;
    if (points(p) >= s.target) s.final = true;
    if ((s.final && me === s.players.length - 1) || s.passes >= s.players.length) s.over = true;
    s.last = last;
    s.turn++;
    if (!s.over) s.cur = (me + 1) % s.players.length;
    return s;
  }

  function draw(s, id, last) { // takes a face-up carpet and hangs a new one in its place
    for (let l = 0; l < 3; l++) {
      const i = s.market[l].indexOf(id);
      if (i < 0) continue;
      const next = s.decks[l].length ? s.decks[l].pop() : null;
      s.market[l][i] = next;
      last.id = id; last.row = l; last.slot = i; last.next = next;
      return;
    }
    fail('card');
  }

  function checkPay(p, id, pay) { // silk may be used even where the colour is at hand
    const b = bonus(p), cost = CARDS[id].cost;
    if (!Array.isArray(pay) || pay.length !== 6 || pay.some((n, c) => !Number.isInteger(n) || n < 0 || n > p.yarn[c])) return null;
    let silk = 0;
    for (let c = 0; c < 5; c++) {
      const need = Math.max(0, cost[c] - b[c]);
      if (pay[c] > need) return null;
      silk += need - pay[c];
    }
    return silk === pay[SILK] ? pay.slice() : null;
  }

  // Yarn over the limit and patrons to choose between, if this move were played.
  function preview(s, move) {
    const t = clone(s), p = t.players[t.cur];
    if (move.t === 'take') for (const c of move.c) p.yarn[c]++;
    if (move.t === 'hold' && t.bank[SILK] > 0) p.yarn[SILK]++;
    if (move.t === 'buy') p.cards.push(move.id);
    return { yarn: p.yarn, over: move.t === 'buy' ? 0 : Math.max(0, sum(p.yarn) - YARN_LIMIT), guests: waiting(t, p) };
  }

  // Best first. Fewer carpets woven breaks a tie; still level means a shared place.
  function ranking(s) {
    const rows = s.players.map((p, i) => ({ i, points: points(p), cards: p.cards.length }));
    rows.sort((a, b) => b.points - a.points || a.cards - b.cards || a.i - b.i);
    rows.forEach((r, k) => {
      const q = rows[k - 1];
      r.place = q && q.points === r.points && q.cards === r.cards ? q.place : k + 1;
    });
    return rows;
  }

  const api = { COLORS, SILK, YARN_LIMIT, HOLD_LIMIT, PATRON_POINTS, CARDS, PATRONS, rng, shuffle, sum, newGame, clone, bonus, points, payment, missing, openColors, canTake, canAdd, legal, waiting, apply, preview, ranking };
  root.Engine = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
