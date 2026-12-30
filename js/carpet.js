// Draws the carpets, knot by knot. Each of the 18 price patterns in the deck has
// its own design, woven in five colourways. The ground is the colour the carpet
// gives; the motifs use the yarns in its price.
(function (root) {
  'use strict';
  const E = root.Engine;
  const W = 41, H = 47; // knots
  const YARN = ['#b52f2a', '#24468c', '#e8aa2a', '#64902f', '#4a2d23', '#f3e8d2']; // 0-4 dyes, 5 undyed wool
  const DARK = ['#8c201f', '#1a3368', '#c5861a', '#496d22', '#331e17', '#dccba9'];
  const GLOW = ['#d4513f', '#3f68b4', '#f6c654', '#86b148', '#6e4838', '#fffaf0'];

  const STAMPS = {
    goat: ['.a.a.......', 'a.aa.......', '.aaa.......', '..aa......a', '..aaaaaaaa.', '..aaaaaaaa.', '...aaaaaa..', '...a.a.a.a.', '...a.a.a.a.', '...a.a.a.a.'],
    bird: ['..aa.....', '.aaaa...a', 'a.aaaa.aa', '...aabaa.', '...aaaaa.', '....aaa..', '.....a...', '....aa...'],
    tree: ['.....a.....', '....aba....', '...a.a.a...', '..a.aba.a..', '.a.a.a.a.a.', '...a.a.a...', '..a..a..a..', '.....a.....', '...a.a.a...', '....aaa....', '...bbbbb...'],
    star: ['....a....', '...aaa...', '.aaabaaa.', '.aabbbaa.', 'aabbcbbaa', '.aabbbaa.', '.aaabaaa.', '...aaa...', '....a....'],
    rose: ['..aaa..', '.abbba.', 'abbcbba', 'abcccba', 'abbcbba', '.abbba.', '..aaa..'],
    bud: ['.a.a.', 'aabaa', '.bcb.', 'aabaa', '.a.a.'],
    horns: ['aaa...aaa', 'a.a...a.a', '..aa.aa..', '...aaa...', '....a....'],
    pome: ['..a.a.a..', '...aaa...', '..aabaa..', '.aabbbaa.', '.abbcbba.', '.abcccba.', '.aabbbaa.', '..aaaaa..', '....a....'],
    s: ['aaaa.', 'a....', 'aaaaa', '....a', '.aaaa'],
    cross: ['..a..', '..a..', 'aabaa', '..a..', '..a..'],
    dot: ['.a.', 'aba', '.a.'],
    comb: ['a.a.a.a', 'a.a.a.a', 'aaaaaaa', '...a...', '...a...'],
  };

  // A blank carpet with helpers that keep it symmetrical, as a weaver would.
  function loom(ground, W = 41, H = 47) {
    const a = new Uint8Array(W * H).fill(ground);
    const cx = (W - 1) / 2, cy = (H - 1) / 2;
    const L = {
      a, cx, cy, w: W, h: H,
      put(x, y, v) { if (v != null && x >= 0 && y >= 0 && x < W && y < H) a[y * W + x] = v; },
      get: (x, y) => a[y * W + x],
      // f(dx, dy, x, y) for each knot inside the inset; null leaves the knot alone
      field(inset, f) {
        for (let y = inset; y < H - inset; y++) for (let x = inset; x < W - inset; x++) L.put(x, y, f(Math.abs(x - cx), Math.abs(y - cy), x, y));
      },
      stamp(name, x, y, roles, flipX = false, flipY = false) { // x, y is the middle
        const rows = STAMPS[name], h = rows.length, w = rows[0].length;
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
          const ch = rows[flipY ? h - 1 - j : j][flipX ? w - 1 - i : i];
          if (ch !== '.') L.put(Math.round(x - (w - 1) / 2) + i, Math.round(y - (h - 1) / 2) + j, roles['abc'.indexOf(ch)]);
        }
      },
      pair(name, dx, y, roles, flipY) { L.stamp(name, cx - dx, y, roles, false, flipY); L.stamp(name, cx + dx, y, roles, true, flipY); },
      four(name, dx, dy, roles) { L.pair(name, dx, cy - dy, roles, false); L.pair(name, dx, cy + dy, roles, true); },
      // A band round the edge. f(u, v): u runs along it from the middle of a side, v runs inwards.
      border(inset, t, f, corner) {
        for (let y = inset; y < H - inset; y++) for (let x = inset; x < W - inset; x++) {
          const l = Math.min(x, W - 1 - x) - inset, m = Math.min(y, H - 1 - y) - inset;
          if (l >= t && m >= t) continue;
          if (l < t && m < t) L.put(x, y, corner(l, m));
          else if (m < t) L.put(x, y, f(Math.abs(x - cx), m));
          else L.put(x, y, f(Math.abs(y - cy), l));
        }
      },
      line(inset, v, w) { L.border(inset, 1, u => (w == null || u % 2 === 0 ? v : w), () => v); },
    };
    return L;
  }

  const tri = (u, p) => { const m = u % p; return m <= p / 2 ? m : p - m; }; // 0 up to p/2 and back

  // Border patterns, each giving [f, corner] for a foreground and background.
  const BANDS = {
    barber: (a, b) => [(u, v) => ((u + v) % 4 < 2 ? a : b), (l, m) => (l === 1 && m === 1 ? b : a)],
    beads: (a, b) => [(u, v) => (v === 1 && u % 3 === 0 ? a : b), (l, m) => (l === 1 && m === 1 ? a : b)],
    teeth: (a, b) => [(u, v) => (v < tri(u, 4) + 0.5 ? a : b), () => a],
    peaks: (a, b, c) => [(u, v) => (v < tri(u + 3, 6) + 0.5 ? a : b), (l, m) => (l === 2 && m === 2 ? c : a)],
    gems: (a, b, c) => [(u, v) => { const d = Math.abs((u + 4) % 8 - 4) + Math.abs(v - 2); return d === 0 ? c : d <= 2 ? a : b; }, (l, m) => { const d = Math.max(Math.abs(l - 2), Math.abs(m - 2)); return d === 0 ? c : d === 1 ? a : b; }],
    keys: (a, b, c) => [(u, v) => { const k = u % 8; return (v === 0 && k < 5) || (v === 4 && k >= 3) || (k === 0 && v < 3) || (k === 4) || (v === 2 && k > 5) ? a : b; }, (l, m) => (l === 2 && m === 2 ? c : a)],
    roses: (a, b, c) => [(u, v) => { const k = Math.abs((u + 5) % 10 - 5), e = Math.abs(v - 2); return k === 5 ? (e === 0 ? c : b) : k === 4 ? (e === 1 ? a : b) : k + e === 0 ? b : k + e === 1 ? c : k <= 2 && e <= 2 && k + e <= 3 ? a : b; }, (l, m) => { const x = Math.abs(l - 2), y = Math.abs(m - 2); return x + y === 0 ? b : x + y === 1 ? c : x + y <= 3 ? a : b; }],
  };
  function band(L, inset, t, name, ...colors) { const [f, k] = BANDS[name](...colors); L.border(inset, t, f, k); }

  // The designs. g: ground, w: light, d: dark, a b c: motif colours, r: random.
  const DESIGNS = [
    // Level I: plain weaves from the village
    function stripes(L, { g, w, a, b, r }) {
      const k = r() < 0.5 ? 0 : 1;
      L.field(0, (dx, dy) => {
        const y = dy;
        if (y <= 4) { const t = tri(dx + y, 8); return Math.abs(tri(dx, 8) - y) < 1 ? w : t % 4 === 0 && y < 2 ? a : g; }
        if (y === 5 || y === 11) return w;
        if (y <= 10) return y === 8 ? (dx % 4 < 2 ? g : w) : y === 6 || y === 10 ? a : g;
        if (y <= 17) return tri(dx + 2, 6) + 12 >= y ? b : tri(dx + 2, 6) + 13 === y ? w : g;
        if (y === 18 || y === 22) return w;
        return y === 20 ? (dx % 4 < 2 ? w : a) : a;
      });
      if (k) L.field(0, (dx, dy) => (dy === 0 && dx % 8 === 4 ? b : null));
    },
    function lattice(L, { g, w, a, b }) {
      L.field(3, (dx, dy) => {
        const u = (dx + dy) % 10, v = Math.abs(dx - dy) % 10;
        if (u === 0 || v === 0) return w;
        const p = Math.min(u, 10 - u), q = Math.min(v, 10 - v);
        if (p === 5 && q === 5) return w;
        return p >= 4 && q >= 4 ? a : p >= 3 && q >= 3 ? b : g;
      });
      band(L, 0, 3, 'barber', a, w);
    },
    function goats(L, { g, w, a, b }) {
      band(L, 0, 3, 'teeth', a, w);
      L.pair('goat', 9, 12, [w]); L.pair('goat', 9, 34, [w]);
      L.stamp('star', L.cx, L.cy, [b, w, a]);
      L.pair('dot', 11, L.cy, [b, w]);
      L.pair('dot', 16, L.cy, [a, w]);
      L.stamp('cross', L.cx, 9, [b, w]); L.stamp('cross', L.cx, 37, [b, w]);
    },
    function chevrons(L, { g, w, a, b }) {
      L.field(0, (dx, dy) => {
        const k = (dx + dy) % 18;
        return k < 2 ? w : k < 6 ? a : k < 8 ? g : k < 9 ? w : k < 12 ? b : k < 13 ? w : g;
      });
      L.field(0, (dx, dy) => (dx + dy <= 1 ? w : null));
      band(L, 0, 2, 'teeth', w, g);
    },
    function stars(L, { g, w, a, b }) {
      band(L, 0, 3, 'barber', w, a);
      for (const y of [-14, 0, 14]) for (const x of [-12, 0, 12]) {
        const odd = (x / 12 + y / 14) % 2 !== 0;
        L.stamp(odd ? 'rose' : 'star', L.cx + x, L.cy + y, odd ? [w, b, a] : [a, w, b]);
      }
      for (const y of [-7, 7]) for (const x of [-6, 6]) L.stamp('dot', L.cx + x, L.cy + y, [w, g]);
    },
    function birds(L, { g, w, a, b }) {
      band(L, 0, 3, 'beads', w, a);
      L.stamp('tree', L.cx, 12, [w, b]); L.stamp('tree', L.cx, 34, [w, b]);
      L.pair('bird', 11, 13, [b, w]); L.pair('bird', 11, 35, [b, w]);
      L.field(3, (dx, dy) => (dy <= 2 ? (dy === 2 ? w : dy === 0 ? (dx % 4 < 2 ? w : a) : a) : null));
    },
    function flames(L, { g, w, a, b }) {
      L.field(3, (dx, dy) => {
        const k = (dy + 40 - tri(dx, 12) * 1.5 | 0) % 14;
        return k === 0 ? w : k < 4 ? a : k === 4 ? w : k < 8 ? g : k === 8 ? w : k < 11 ? b : k === 11 ? w : g;
      });
      band(L, 0, 3, 'peaks', w, g, a);
      L.line(3, w);
    },
    function crosses(L, { g, w, a, b }) {
      L.field(4, (dx, dy) => {
        const p = tri(dx, 12), q = tri(dy, 14), odd = (Math.round(dx / 12) + Math.round(dy / 14)) % 2;
        const s = Math.max(p, q) <= 1 ? 0 : (p <= 1 && q <= 5) || (q <= 1 && p <= 5) ? 1 : p + q <= 5 ? 2 : p + q === 6 ? 3 : 4;
        return s === 0 ? w : s === 1 ? (odd ? b : a) : s === 2 ? w : s === 3 ? (odd ? a : b) : g;
      });
      L.line(0, w); band(L, 1, 3, 'teeth', g, w);
    },
    // Level II: town workshops, one proud figure and a real border
    function medallion(L, { g, w, d, a, b }) {
      band(L, 0, 5, 'gems', g, w, a); L.line(5, g); L.line(6, w, g);
      L.field(7, (dx, dy) => {
        const k = Math.floor(dx / 2) * 2 * 1.15 + dy;
        return k < 2 ? w : k < 4 ? b : k < 6 ? w : k < 10 ? a : k < 11.5 ? w : k < 13 ? d : k < 15 ? b : k < 16.4 ? w : null;
      });
      L.four('bud', 10, 13, [w, a, b]);
    },
    function threeStars(L, { g, w, d, a, b }) {
      band(L, 0, 5, 'peaks', g, w, b); L.line(5, a); L.line(6, w);
      for (const [y, p, q] of [[-12, a, b], [0, b, a], [12, a, b]]) {
        L.stamp('star', L.cx, L.cy + y, [w, p, q]);
        L.pair('bud', 10, L.cy + y, [q, w, p]);
      }
      L.field(7, (dx, dy) => (dy === 6 && dx % 4 !== 3 ? w : null));
    },
    function hooked(L, { g, w, d, a, b }) {
      band(L, 0, 5, 'keys', w, g, b); L.line(5, a); L.line(6, w);
      L.field(7, (dx, dy) => {
        const k = dx * 1.25 + dy;
        if (k > 14.6 && k < 17.8 && (dy % 4 === 0 || (dy % 4 === 1 && k > 16.4))) return w; // latch hooks
        return k < 2 ? w : k < 4.5 ? b : k < 6 ? w : k < 9.5 ? a : k < 11 ? w : k < 13 ? d : k < 14.6 ? w : null;
      });
      L.four('dot', 11, 13, [b, w]);
    },
    function twins(L, { g, w, d, a, b }) {
      band(L, 0, 5, 'gems', w, g, b); L.line(5, a); L.line(6, w);
      for (const y of [-8, 8]) L.field(7, (dx, _, x, yy) => {
        const e = Math.abs(yy - L.cy - y), k = Math.max(dx * 0.95, e, (dx + e) * 0.72);
        return k <= 1 ? w : k <= 2.2 ? b : k <= 3.4 ? w : k <= 5.4 ? a : k <= 6.6 ? w : k <= 7.6 ? b : null;
      });
      L.pair('s', 11, L.cy, [w]); L.pair('dot', 11, L.cy - 14, [b, w]); L.pair('dot', 11, L.cy + 14, [b, w]);
    },
    function orchard(L, { g, w, d, a, b }) {
      band(L, 0, 5, 'roses', g, w, a); L.line(5, a); L.line(6, w, a);
      L.field(7, (dx, dy, x, y) => (dx === 0 && y > 10 && y < 39 ? w : null));
      for (const [y, x] of [[12, 0], [19, 8], [27, 8], [34, 6]]) {
        if (x) { L.field(7, (dx, _, xx, yy) => (dx <= x && yy === y + 4 - Math.round((dx / x) * 3) ? w : null)); L.pair('rose', x, y, [w, a, b]); }
        else L.stamp('pome', L.cx, y, [w, a, b]);
      }
      L.field(7, (dx, dy, x, y) => (y === 38 && dx < 6 ? w : y === 37 && dx < 3 ? w : null));
    },
    function octagons(L, { g, w, d, a, b }) {
      band(L, 0, 5, 'roses', w, g, a); L.line(5, w); L.line(6, a, w);
      for (const y of [-11, 0, 11]) for (const x of [-7, 7]) {
        const p = (x > 0) === (y === 0) ? a : b, q = p === a ? b : a;
        L.field(7, (_, __, xx, yy) => {
          const dx = Math.abs(xx - L.cx - x), e = Math.abs(yy - L.cy - y), k = Math.max(dx, e, (dx + e) * 0.7);
          return k > 5.2 ? null : k > 4 ? w : k > 2.6 ? p : k > 1.6 ? w : k > 0.8 ? q : w;
        });
      }
      L.field(7, (dx, dy) => (dx === 0 && dy % 4 < 2 ? w : null));
    },
    // Level III: palace carpets, every knot in use
    function grandStar(L, { g, w, d, a, b }) {
      band(L, 0, 3, 'barber', w, a); band(L, 3, 5, 'roses', w, g, b); L.line(8, a); L.line(9, w);
      L.field(10, (dx, dy) => {
        const sq = Math.max(dx, dy), di = (dx + dy) * 0.74, k = Math.min(sq, di);
        const c = dx + dy;
        if (k <= 9.4) return c < 2 ? w : c < 4 ? b : c < 5 ? w : k <= 4.4 ? a : k <= 5.4 ? w : k <= 7 ? g : k <= 8.2 ? b : w;
        return (dx + dy) % 5 === 0 && (dx - dy + 60) % 5 === 0 ? w : null;
      });
      L.four('horns', 7, 11.5, [w]);
    },
    function sunburst(L, { g, w, d, a, b }) {
      band(L, 0, 5, 'keys', w, g, a); L.line(5, a); L.line(6, w); L.line(7, b);
      L.field(8, (dx, dy) => {
        const m = Math.max(dx * 1.25, dy), n = Math.min(dx * 1.25, dy);
        if (dx + dy <= 1) return w;
        if (Math.max(dx, dy) <= 3 && dx + dy <= 4) return b;
        if (Math.max(dx, dy) <= 4 && dx + dy <= 6) return w;
        if (n < m * 0.28 - 0.2 && m <= 15) return n < m * 0.12 ? a : w;                 // four broad blades
        if (Math.abs(dx * 1.2 - dy) <= 2.6 && dx + dy <= 20 && dx > 2) return Math.abs(dx * 1.2 - dy) <= 1.1 ? b : w; // four slim ones
        return dx + dy > 24 ? ((dx + dy) % 3 === 0 ? w : a) : null;
      });
    },
    function garden(L, { g, w, d, a, b }) {
      band(L, 0, 3, 'teeth', a, w); band(L, 3, 5, 'gems', w, g, b); L.line(8, w); L.line(9, a, w);
      const cell = (dx, dy) => (dx <= 10 && dy <= 13);
      L.field(10, (dx, dy) => {
        if (!cell(dx, dy)) return null;
        const arch = dx + dy * 0.9;
        return arch < 12.5 ? null : arch < 14 ? w : (dx + dy) % 4 === 0 ? w : a;
      });
      L.stamp('pome', L.cx, L.cy, [w, b, a]);
      L.stamp('bud', L.cx, L.cy - 9, [w, a, b]); L.stamp('bud', L.cx, L.cy + 9, [w, a, b]);
      L.pair('dot', 7, L.cy, [w, b]);
    },
    function crown(L, { g, w, d, a, b }) {
      L.line(0, a); band(L, 1, 5, 'roses', w, g, a); L.line(6, w); band(L, 7, 3, 'barber', g, w); L.line(10, a);
      L.field(11, (dx, dy) => {
        const k = Math.floor(dx / 1.5) * 1.5 + dy * 0.85;
        return k < 1.6 ? w : k < 3 ? a : k < 4.4 ? w : k < 7 ? g : k < 8.2 ? w : k < 10.4 ? a : k < 11.6 ? w : (dx + dy) % 4 === 0 ? w : null;
      });
      L.field(11, (dx, dy) => (dy >= 11 && dx <= 1 ? w : null));
    },
  ];

  // The name of the game, knotted in both alphabets.
  const LATIN = {
    P: ['#########.', '##########', '###....###', '###....###', '###....###', '###....###', '##########', '#########.', '###.......', '###.......', '###.......', '###.......', '###.......', '###.......'],
    A: ['....##....', '...####...', '...####...', '..######..', '..##..##..', '.###..###.', '.###..###.', '.##....##.', '##########', '##########', '###....###', '###....###', '###....###', '###....###'],
    R: ['#########.', '##########', '###....###', '###....###', '###....###', '##########', '#########.', '###.###...', '###..###..', '###..###..', '###...###.', '###...###.', '###....###', '###....###'],
    D: ['########..', '#########.', '###...####', '###....###', '###....###', '###....###', '###....###', '###....###', '###....###', '###....###', '###....###', '###...####', '#########.', '########..'],
    G: ['..#######.', '.#########', '####...###', '###....###', '###.......', '###.......', '###..#####', '###..#####', '###....###', '###....###', '###....###', '####...###', '.#########', '..#######.'],
    I: ['#####', '#####', '.###.', '.###.', '.###.', '.###.', '.###.', '.###.', '.###.', '.###.', '.###.', '.###.', '#####', '#####'],
  };
  const TITLE = {
    en: LATIN.P.map((_, y) => [...'PARDAGI'].map(ch => LATIN[ch][y]).join('..')),
    ka: [
      '.............................#####.................................................',
      '...........................#######.................................................',
      '..........................####.....................................................',
      '.........................###.......................................................',
      '.#####..####......##.....#####..####.....####..#####......##......#####.....#####..',
      '#############.....###....############...############......###....#######...#######.',
      '###..###..###.....####...###..###..###.###..####..###.....####...##...###.###...###',
      '##...###...##......###...###..###..###.###...##...###......###........###.###...###',
      '##...###...##..##..###...###..###..###.###...##...###..##..###.....#####..###...###',
      '###..###..###.###..###...###.......###.###...##...###.###..###...#######..###...###',
      '########..###.###..###...###.......###.###...###..###.###..###..####..###.###...###',
      '.######...###.########...###......###..###...######...########..###...###.###...###',
      '..........###..######....###......###...###...####.....######...###...###..#######.',
      '..........###...........................#####...................###...###...#####..',
      '..###....####............................#######................####.####..........',
      '..###########............................#########...............#######...........',
      '...#########.................................#####................#####............',
    ],
  };

  // The big carpet on the first screen, as many knots tall as there is room for.
  function hero(w, h, lang) {
    const [r, i, y, , k, u] = [0, 1, 2, 3, 4, 5];
    const L = loom(r, w, h), rows = TITLE[lang] || TITLE.en, th = rows.length, tw = rows[0].length;
    band(L, 0, 3, 'barber', u, i); band(L, 3, 5, 'roses', u, i, y); L.line(8, y); L.line(9, u);
    const top = Math.round(L.cy - (th - 1) / 2), left = Math.round(L.cx - (tw - 1) / 2);
    const on = (x, yy) => (rows[yy] || '')[x] === '#';
    for (let yy = -1; yy <= th; yy++) for (let x = -1; x <= tw; x++) {
      if (on(x, yy)) L.put(left + x, top + yy, u);
      else if (on(x - 1, yy - 1) || on(x, yy - 1) || on(x - 1, yy)) L.put(left + x, top + yy, k);
    }
    const rule = Math.ceil(th / 2) + 4, room = Math.floor(L.cy) - rule - 11;
    const at = (d, f) => { f(L.cy - d); f(L.cy + d); };
    if (room >= 3) L.field(10, (dx, dy) => (dy === rule || dy === rule + 2 ? (dx % 4 < 2 ? u : y) : dy === rule + 1 ? i : null));
    if (room >= 15) at(rule + 10, c => {
      L.stamp('tree', L.cx, c, [u, y]);
      L.pair('goat', 13, c, [u]); L.pair('star', 26, c, [y, u, i]); L.pair('goat', 38, c, [u]);
    });
    if (room >= 28) at(rule + 23, c => {
L.stamp('rose', L.cx, c, [u, i, y]); L.pair('bird', 13, c, [y, u]); L.pair('rose', 26, c, [u, i, y]); L.pair('bird', 38, c, [y, u]);
    });
    if (room >= 40) at(rule + 34, c => { for (const x of [0, 12, 24, 36]) x ? L.pair('star', x, c, [u, i, y]) : L.stamp('star', L.cx, c, [u, i, y]); });
    if (room >= 52) at(rule + 46, c => { L.stamp('pome', L.cx, c, [u, i, y]); L.pair('horns', 15, c, [y]); L.pair('pome', 30, c, [u, i, y]); });
    if (room >= 64) at(rule + 58, c => { L.stamp('tree', L.cx, c, [u, y]); L.pair('goat', 13, c, [u]); L.pair('star', 26, c, [y, u, i]); L.pair('goat', 38, c, [u]); });
    return L;
  }

  // A rolled carpet standing beside its row: one look for each level's pile.
  function roll(level) {
    const g = [4, 1, 0][level - 1], L = loom(g, 13, 47);
    for (let y = 0; y < 47; y++) for (let x = 0; x < 13; x++) {
      const dx = Math.abs(x - 6), t = tri(y + 1, 12), d = dx + t;
      let v = null;
      if (dx === 5) v = y % 4 < 2 ? 5 : 2; else if (dx === 6) v = g;
      else if (d === 4) v = 5; else if (d < 4) v = level === 1 ? (d < 2 ? 5 : 2) : level === 2 ? (d < 2 ? 0 : 5) : d === 3 ? 1 : d < 2 ? 5 : 2;
      L.put(x, y, v);
    }
    return L;
  }

  const cache = new Map();
  function design(id) { // the knots of one carpet, as colour numbers
    if (cache.has(id)) return cache.get(id);
    const card = E.CARDS[id], g = card.color, r = E.rng(id * 7919 + 17);
    // the price's yarns, the dearest first; then whatever sits well beside them
    const own = [0, 1, 2, 3, 4].filter(c => c !== g && card.cost[c] > 0).sort((x, y) => card.cost[y] - card.cost[x]);
    const spare = [2, 0, 1, 4, 3].filter(c => c !== g && !own.includes(c));
    const [a, b, c] = own.concat(spare);
    const d = g === 4 ? 0 : 4;
    const L = loom(g);
    DESIGNS[card.pattern](L, { g, w: 5, d, a, b: b === d && card.level > 1 ? (c ?? b) : b, c, r });
    cache.set(id, L.a);
    return L.a;
  }

  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const PAL = YARN.map(rgb);

  // Paints a carpet at k pixels a knot. Bands of slightly different dye (abrash)
  // and the lie of each knot keep it from looking printed.
  function paint(ctx, knots, k, w = W, h = H, seed = 1) {
    const r = E.rng(seed * 104729 + 7), img = ctx.createImageData(w * k, h * k), px = img.data;
    const wave = []; let v = 0;
    for (let y = 0; y < h; y++) { v = v * 0.8 + (r() - 0.5) * 9; wave.push(v); }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const c = PAL[knots[y * w + x]], n = wave[y] + (r() - 0.5) * 11;
      for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) {
        const u = (i + 0.5) / k, t = (j + 0.5) / k;
        // two strands of wool leaning towards each other
        const strand = Math.abs((u < 0.5 ? u * 2 : (1 - u) * 2) - 0.5), lean = (t + (u < 0.5 ? u : 1 - u)) % 1;
        let s = n;
        if (k >= 4) s += 9 - strand * 26 - (t > 0.82 ? 17 : 0) + (lean < 0.3 ? 7 : 0);
        const p = ((y * k + j) * w * k + x * k + i) * 4;
        px[p] = c[0] + s; px[p + 1] = c[1] + s; px[p + 2] = c[2] + s; px[p + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }

  const kept = new Map();
  function canvas(id, k) { // a painted carpet, kept for next time
    const key = id + ':' + k;
    if (!kept.has(key)) {
      const L = typeof id === 'number' ? { a: design(id), w: W, h: H } : roll(+id.slice(4));
      const c = document.createElement('canvas');
      c.width = L.w * k; c.height = L.h * k;
      paint(c.getContext('2d'), L.a, k, L.w, L.h, typeof id === 'number' ? id + 1 : 500 + k);
      if (k > 6) return c; // the large ones are shown one at a time, so they are not worth the memory
      kept.set(key, c);
      if (kept.size > 120) kept.delete(kept.keys().next().value);
    }
    return kept.get(key);
  }

  root.Carpet = { W, H, YARN, DARK, GLOW, design, paint, canvas, hero, roll };
})(typeof self !== 'undefined' ? self : globalThis);
