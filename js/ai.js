// The computer weavers. Each one scores every move by the position it leads to:
// points made, colours it already weaves for free, how near it is to the carpets
// it likes, and how near a patron is. The strongest also plays its best ideas on
// for a few rounds before deciding.
(function (root) {
  'use strict';
  const E = root.Engine || (typeof require !== 'undefined' ? require('./engine.js') : null);
  const { CARDS, PATRONS, SILK } = E;

  const TUNE = {
    pts: 10,        // a point already made
    own: 7.141,       // a colour woven for free, before demand
    demand: 0.336,   // how much the table's prices raise a colour's worth
    fade: 0.622,     // how much a carpet's worth drops for each turn it is away
    second: 0.432, third: 0.275,  // weight of the second and third best carpets in sight
    cardPts: 3.262,   // points on a carpet not yet woven
    patron: 17.387, patronFade: 0.878,
    yarn: 0.541,     // yarn in hand, whatever its colour
    silk: 0.679,
    held: 2.673,      // the price of filling a place on the reserve shelf
    late: 0.963,      // colours are worth less as the end nears
  };

  // Powers worked out with plain arithmetic, so that every phone gets exactly the same
  // number, and online the same move. (Math.pow may differ in the last digit.)
  const logs = new Map();
  function ln(y) {
    if (!logs.has(y)) { const z = (y - 1) / (y + 1), q = z * z; let s = 0, p = z; for (let k = 1; k < 80; k += 2) { s += p / k; p *= q; } logs.set(y, 2 * s); }
    return logs.get(y);
  }
  function power(base, d) {
    const x = d * ln(base) / 1024;
    let e = 1 + x * (1 + x / 2 * (1 + x / 3 * (1 + x / 4)));
    for (let i = 0; i < 10; i++) e *= e;
    return e;
  }

  // A light view of one player's position; market is a list of ids in reach.
  function view(s, i) {
    const p = s.players[i];
    return {
      yarn: p.yarn.slice(), bonus: E.bonus(p), pts: E.points(p), held: p.held.map(h => h.id), n: p.cards.length,
      table: s.market.flat().filter(id => id != null), bank: s.bank.slice(),
      patrons: s.patrons.filter(id => id != null),
    };
  }

  // Plays a move on a view. Unknown draws are simply left out.
  function step(v, m, T) {
    const w = { yarn: v.yarn.slice(), bonus: v.bonus.slice(), pts: v.pts, held: v.held.slice(), n: v.n, table: v.table, bank: v.bank.slice(), patrons: v.patrons };
    if (m.t === 'take') for (const c of m.c) { w.yarn[c]++; w.bank[c]--; }
    else if (m.t === 'hold') {
      if (m.id != null) { w.held.push(m.id); w.table = w.table.filter(x => x !== m.id); } else w.blind = 1;
      if (w.bank[SILK] > 0) { w.bank[SILK]--; w.yarn[SILK]++; }
    } else if (m.t === 'buy') {
      const card = CARDS[m.id];
      for (let c = 0; c < 5; c++) {
        const need = Math.max(0, card.cost[c] - w.bonus[c]), own = Math.min(need, w.yarn[c]);
        w.yarn[c] -= own; w.bank[c] += own;
        w.yarn[SILK] -= need - own; w.bank[SILK] += need - own;
      }
      w.bonus[card.color]++; w.pts += card.points; w.n++;
      w.held = w.held.filter(x => x !== m.id); w.table = w.table.filter(x => x !== m.id);
    }
    const guest = w.patrons.find(id => PATRONS[id].need.every((n, c) => w.bonus[c] >= n));
    if (guest != null) { w.pts += PATRONS[guest].points; w.patrons = w.patrons.filter(x => x !== guest); m.patron = guest; }
    let over = E.sum(w.yarn) - E.YARN_LIMIT;
    if (over > 0) { // give back what helps least
      const use = usefulness(w, T), back = [0, 0, 0, 0, 0, 0];
      while (over-- > 0) {
        let worst = -1, low = Infinity;
        for (let c = 0; c < 6; c++) if (w.yarn[c] > 0) {
          const u = c === SILK ? 99 : use[c] - 0.15 * w.yarn[c] - (w.yarn[c] > use.max[c] ? 2 : 0);
          if (u < low) { low = u; worst = c; }
        }
        w.yarn[worst]--; w.bank[worst]++; back[worst]++;
      }
      m.back = back;
    }
    return w;
  }

  function usefulness(w, T) { // how badly each colour is wanted for the carpets worth having
    const use = [0, 0, 0, 0, 0]; use.max = [0, 0, 0, 0, 0];
    for (const id of w.table.concat(w.held)) {
      const card = CARDS[id], d = distance(w, card), worth = (card.points * T.cardPts + T.own) * power(T.fade, d);
      for (let c = 0; c < 5; c++) {
        const need = card.cost[c] - w.bonus[c];
        if (need > 0) { use[c] += worth * Math.min(need, 3) / 3; use.max[c] = Math.max(use.max[c], need); }
      }
    }
    return use;
  }

  function distance(w, card) { // about how many turns of gathering before this can be woven
    let lack = 0, most = 0;
    for (let c = 0; c < 5; c++) {
      const d = card.cost[c] - w.bonus[c] - w.yarn[c];
      if (d > 0) { lack += d; most = Math.max(most, d / (w.bank[c] >= 4 ? 1.6 : w.bank[c] > 0 ? 1 : 0.6)); }
    }
    lack -= w.yarn[SILK];
    if (lack <= 0) return 0;
    return Math.max(lack / 2.6, most - 0.6 * w.yarn[SILK], 0.8);
  }

  function score(w, s, me, T) {
    const near = Math.min(1, w.pts / s.target), late = 1 - T.late * near;
    let v = w.pts * T.pts;
    // what each colour is worth, from the prices in sight
    const want = [0, 0, 0, 0, 0];
    for (const id of w.table) { const c = CARDS[id]; for (let k = 0; k < 5; k++) want[k] += Math.max(0, c.cost[k] - w.bonus[k]) * (0.5 + 0.25 * c.points); }
    const most = Math.max(1, ...want);
    const worth = want.map(n => (T.own + T.demand * 6 * n / most) * late);
    for (let k = 0; k < 5; k++) for (let j = 0; j < w.bonus[k]; j++) v += worth[k] * (j < 3 ? 1 : j < 5 ? 0.75 : 0.35);
    // the best carpets within reach
    const best = [];
    for (const id of w.table.concat(w.held)) {
      const card = CARDS[id], held = w.held.includes(id);
      let gain = card.points * T.cardPts + worth[card.color] * 0.8;
      const d = distance(w, card);
      gain *= power(T.fade, d + (held ? 0 : 0.35));
      best.push(gain);
    }
    best.sort((a, b) => b - a);
    v += (best[0] || 0) + T.second * (best[1] || 0) + T.third * (best[2] || 0);
    // patrons
    let top = 0;
    for (const id of w.patrons) {
      let left = 0;
      PATRONS[id].need.forEach((n, c) => { left += Math.max(0, n - w.bonus[c]); });
      const g = T.patron * power(T.patronFade, left);
      v += g * 0.5; top = Math.max(top, g);
    }
    v += top * 0.5;
    for (let c = 0; c < 5; c++) v += T.yarn * Math.min(w.yarn[c], 4);
    v += T.silk * w.yarn[SILK];
    v -= T.held * w.held.length * (w.held.length > 2 ? 1.6 : 1) + (w.blind ? 1.5 : 0);
    return v;
  }

  // The three strengths. slack is how careless a weaver is when picking among its
  // best few ideas; plan replaces some of the weights above.
  const LEVELS = {
    1: { pool: 14, slack: 44, plan: { patron: 3, cardPts: 6, own: 3.5, fade: 0.8, second: 0.2, third: 0 } },
    2: { pool: 7, slack: 19, plan: {} },
    3: { pool: 5, plays: 10, rounds: 6 },
  };

  const best = s => rank(s, 1)[0].m; // the quick answer, with no carelessness

  function careless(s, L, rand) {
    const T = { ...TUNE, ...L.plan }, pool = rank(s, L.pool, T);
    // A weaver that can finish the game does so.
    if (s.target - E.points(s.players[s.cur]) <= 5) {
      const win = pool.find(o => o.m.t === 'buy' && E.points(E.apply(s, o.m).players[s.cur]) >= s.target);
      if (win) return win.m;
    }
    let pick = pool[0], top = -Infinity;
    for (const o of pool) { const x = o.x + (rand() - 0.5) * L.slack; if (x > top) { top = x; pick = o; } }
    return pick.m;
  }

  // Hard: takes its best few ideas and plays each one on for some rounds, with the
  // decks shuffled afresh every time since it may not peek at them.
  function* ponder(s, L, rand) {
    const cand = rank(s, L.pool), me = s.cur, sum = cand.map(() => 0);
    if (cand.length === 1) return cand[0].m;
    for (let n = 0; n < L.plays; n++) {
      const w = E.clone(s);
      w.decks = w.decks.map(d => E.shuffle(d, rand));
      for (let i = 0; i < cand.length; i++) {
        let t = E.apply(w, cand[i].m);
        const stop = t.turn + L.rounds * s.players.length;
        while (!t.over && t.turn < stop) t = E.apply(t, best(t));
        sum[i] += verdict(t, me);
        yield;
      }
    }
    let k = 0, top = -Infinity;
    cand.forEach((o, i) => { const x = sum[i] / L.plays + 0.004 * (o.x - cand[0].x); if (x > top) { top = x; k = i; } });
    return cand[k].m;
  }

  function choose(s, level = 2, rand = Math.random) {
    const L = LEVELS[level];
    if (!L.plays) return careless(s, L, rand);
    const g = ponder(s, L, rand);
    for (;;) { const r = g.next(); if (r.done) return r.value; }
  }

  // For a shared table: the same position gives the same move on every phone.
  function steady(s, seed, level = 2) {
    return careless(s, LEVELS[level], E.rng((seed ^ Math.imul(s.turn + 1, 0x9E3779B1)) >>> 0));
  }

  // The same, giving the screen a chance to draw between thoughts.
  async function think(s, level, rand = Math.random) {
    const L = LEVELS[level];
    if (!L.plays) return careless(s, L, rand);
    const g = ponder(s, L, rand);
    let t = Date.now();
    for (;;) {
      const r = g.next();
      if (r.done) return r.value;
      if (Date.now() - t > 10) { await new Promise(f => setTimeout(f, 0)); t = Date.now(); }
    }
  }

  // The best few moves by the quick score, best first.
  function rank(s, k, T = TUNE) {
    const me = s.cur, v = view(s, me), last = me === s.players.length - 1;
    const lead = Math.max(...s.players.map((p, i) => i === me ? 0 : E.points(p)));
    const out = E.legal(s).map(m => {
      m = { ...m };
      const w = step(v, m, T);
      let x = score(w, s, me, T);
      if (w.pts >= s.target && w.pts > lead) x += 60 + (last ? 400 : 0) + 8 * (w.pts - lead);
      if (s.final) x += w.pts * 30;
      return { m: clean(m), x };
    });
    return out.sort((a, b) => b.x - a.x).slice(0, k);
  }
  // How good a position is for one player, from 0 (lost) to 1 (won).
  function verdict(s, me, T = TUNE) {
    if (s.over) {
      const r = E.ranking(s), mine = r.find(x => x.i === me);
      if (mine.place > 1) return 0;
      return 1 / r.filter(x => x.place === 1).length;
    }
    const v = s.players.map((p, i) => score(view(s, i), s, i, T));
    const best = Math.max(...v.filter((_, i) => i !== me));
    return 1 / (1 + Math.exp(-(v[me] - best) / 22));
  }

  const clean = m => { const o = { t: m.t }; for (const k of ['c', 'id', 'deck', 'back', 'patron']) if (m[k] != null) o[k] = m[k]; return o; };

  const api = { choose, think, steady, best, rank, LEVELS, TUNE };
  root.Rivals = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof self !== 'undefined' ? self : globalThis);
