/**
 * Pardagi — draw card faces, backs and thread tokens on a Canvas 2D context.
 *
 * No dependencies. Load as a classic script (window.PardagiCards) or require
 * this file in CommonJS. The host supplies a decoded image, all game state
 * and the final price. There are no network calls or changes to game state.
 *
 * draw(ctx, card, style, artImage, effectiveCost?)
 *   card = {tier: 1, bonus: "blue", points: 0, cost: [0, 1, 0, 3, 0]}
 *   cost and effectiveCost both follow [red, blue, yellow, green, brown].
 *   effectiveCost is the final visible cost. When omitted, card.cost is used.
 *   A resource discounted to zero retains its ribbon with a vector check.
 *   For price-free views pass null or {price:false} instead of effectiveCost,
 *   or set card.price = false on the display object.
 *   style = "woven" | "enamel" | "illustrated"
 *   artImage is ONE decoded art tile, e.g. an HTMLImageElement or ImageBitmap.
 *   draw in 200 × 280 logical units at the current transform. No canvas clear.
 * drawBack(ctx, tier, style) uses the same units. It takes no secret card data.
 * drawYarn(ctx, x, y, radius, bonus) uses the five bonus color names above.
 * drawToCanvas(canvas, card, style, artImage, effectiveCost?) clears and fits
 *   one face to the backing resolution. A 400 × 560 canvas fits a 200 × 280
 *   CSS box at 2x. Provide an accessible button/label in the host application.
 */
(function () {
  'use strict';

  const WIDTH = 200, HEIGHT = 280, TAU = Math.PI * 2;
  const COLORS = Object.freeze(['red', 'blue', 'yellow', 'green', 'brown']);
  const STYLES = Object.freeze(['woven', 'enamel', 'illustrated']);
  const THREAD = ['#b82930', '#2146a0', '#ffbd26', '#24744b', '#563024'];
  const WOVEN = ['#811920', '#15295b', '#955010', '#103d32', '#402116'];
  const SCENE = ['#781729', '#192e58', '#784014', '#113e35', '#462922'];

  function checkStyle(style) {
    if (!STYLES.includes(style)) throw new RangeError('Unknown Pardagi style: ' + style);
  }
  function checkTier(tier) {
    if (![1, 2, 3].includes(tier)) throw new RangeError('Expected tier 1, 2 or 3');
  }
  function threadIndex(bonus) {
    const i = COLORS.indexOf(bonus);
    if (i < 0) throw new RangeError('Unknown Pardagi bonus: ' + bonus);
    return i;
  }
  function checkCost(cost) {
    if (!cost || cost.length !== 5 ||
        !Array.from(cost).every(n => Number.isInteger(n) && n >= 0)) {
      throw new TypeError('Expected five non-negative integer costs in red, blue, yellow, green, brown order');
    }
  }
  function layer(g, paint) {
    g.save();
    try { paint(); } finally { g.restore(); }
  }
  function gradient(g, x, y, u, v, ...colors) {
    const grad = g.createLinearGradient(x, y, u, v);
    colors.forEach((c, i) => grad.addColorStop(i / (colors.length - 1), c));
    return grad;
  }
  function paint(g, fill, stroke, width = 1) {
    if (fill) { g.fillStyle = fill; g.fill(); }
    if (stroke) { g.strokeStyle = stroke; g.lineWidth = width; g.stroke(); }
  }
  function box(g, x, y, w, h, r, ...ink) {
    g.beginPath();
    if (!r) g.rect(x, y, w, h);
    else if (g.roundRect) g.roundRect(x, y, w, h, r);
    else {
      g.moveTo(x + r, y);
      g.arcTo(x + w, y, x + w, y + h, r);
      g.arcTo(x + w, y + h, x, y + h, r);
      g.arcTo(x, y + h, x, y, r);
      g.arcTo(x, y, x + w, y, r);
      g.closePath();
    }
    paint(g, ...ink);
  }
  function disc(g, x, y, r, ...ink) {
    g.beginPath(); g.arc(x, y, r, 0, TAU); paint(g, ...ink);
  }
  function poly(g, points, ...ink) {
    g.beginPath();
    points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
    g.closePath(); paint(g, ...ink);
  }
  function diamond(g, x, y, r, ...ink) {
    poly(g, [[x, y-r], [x+r, y], [x, y+r], [x-r, y]], ...ink);
  }
  function digit(g, x, y, value, size, color, maxWidth) {
    g.font = '700 ' + size + 'px "PardagiDigits", Inter, Arial, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.fillStyle = color;
    g.fillText(String(value), x, y, maxWidth);
  }
  function symbol(g, x, y, r, k) {
    const c = k === 2 ? '#382311' : '#fff9e9';
    switch (k) {
      case 0: diamond(g, x, y, r, c); break;
      case 1: disc(g, x, y, r * .715, null, c, r * .505); break;
      case 2:
        poly(g, Array.from({length:16}, (_, i) => {
          const angle = i * TAU / 16, radius = r * (i % 2 ? .62 : 1.12);
          return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius];
        }), c);
        break;
      case 3: poly(g, [[x,y-r], [x+1.03*r,y+.83*r], [x-1.03*r,y+.83*r]], c); break;
      case 4: box(g, x-r*.81, y-r*.81, r*1.62, r*1.62, r*.09, c); break;
    }
  }
  function drawYarn(g, x, y, radius, bonus) {
    const k = threadIndex(bonus);
    layer(g, () => {
      g.translate(x, y); g.scale(radius / 30, radius / 30);
      const gold = gradient(g, -16,-26,22,27, '#f8e6b6','#bb8641','#e7c680','#ffedbf','#986024');
      layer(g, () => {
        g.shadowColor = '#100d0aaa'; g.shadowBlur = 5; g.shadowOffsetY = 2;
        disc(g, 0, 0, 30, gold);
      });
      disc(g, 0, 0, 28.4, THREAD[k], '#402918', 1.25);
      layer(g, () => {
        disc(g, 0, 0, 27.7); g.clip(); g.rotate(-.48);
        for (let d = -42; d < 51; d += 4) {
          g.beginPath(); g.moveTo(-35, d); g.quadraticCurveTo(2, d-16, 35, d+4);
          paint(g, null, '#fff6ca45', 1.65);
        }
      });
      disc(g, 0, 0, 21.7, THREAD[k], '#fff6e84a', .7);
      symbol(g, 0, 0, 15.9, k);
    });
  }
  function ribbon(g, x, k, n, width) {
    layer(g, () => {
      g.translate(x, 210);
      const r = width / 2;
      const outline = [[-r,0], [r,0], [r,56], [0,62], [-r,56]];
      layer(g, () => {
        g.shadowColor = '#30221d59'; g.shadowBlur = 2; g.shadowOffsetY = 1;
        poly(g, outline, THREAD[k]);
      });
      poly(g, outline, gradient(g,0,0,0,62,'#0003','#fff0','#ffffff09','#0000','#1b060715'));
      symbol(g, 0, 12.3, 8.25, k);
      const ink = k === 2 ? '#332213' : '#fffaf0';
      if (n > 0) digit(g, 0, 52, n, 35.8, ink, width-3);
      else {
        g.lineCap = 'round'; g.lineJoin = 'round';
        g.beginPath(); g.moveTo(-10,39); g.lineTo(-3,46); g.lineTo(10,30);
        paint(g, null, ink, 5);
      }
    });
  }
  function price(g, cost, base) {
    const entries = COLORS.map((_, i) => i).filter(i => base[i] > 0 || cost[i] > 0);
    const spacing = entries.length === 5 ? 36.8 : 45.4;
    const width = entries.length === 5 ? 33 : 40;
    entries.forEach((k, i) => ribbon(g, 100 + spacing * (i - (entries.length-1)/2), k, cost[k], width));
    if (!entries.length) digit(g, 100, 257, 0, 41, '#20322d', 60);
  }
  function finish(g) {
    const ink = '#a8834f';
    box(g, 33, 242, 42, 1.5, 0, ink);
    box(g, 125, 242, 42, 1.5, 0, ink);
    diamond(g, 100, 242.75, 10, null, ink, 2);
    diamond(g, 100, 242.75, 4, ink);
    diamond(g, 82, 242.75, 3.5, ink);
    diamond(g, 118, 242.75, 3.5, ink);
  }
  function tierMarks(g, tier, color, y = 22.5) {
    const gap = tier * 6.6 + 4;
    layer(g, () => {
      g.shadowColor = '#100901bb'; g.shadowBlur = 2; g.shadowOffsetY = .85;
      box(g, 66, y-.5, 34-gap, .95, 0, color);
      box(g, 100+gap, y-.5, 34-gap, .95, 0, color);
      for (let i = 0; i < tier; i++) diamond(g, 100+(i-(tier-1)/2)*13.2, y, 5.35, color);
    });
  }
  function outerFrame(g) {
    const gold = gradient(g,0,0,180,270,'#ffefc2','#c4964f','#f2d18b','#fef2cf','#b3874d');
    box(g,1.95,1.95,196.1,276.1,10.5, null, gold, 3.9);
    box(g,4.1,4.1,191.8,271.8,8.5, null, '#40210688', .75);
  }
  function draw(g, card, style, artImage, effectiveCost) {
    checkStyle(style);
    const {tier, bonus, points} = card;
    const k = threadIndex(bonus);
    const hide = card.price === false || effectiveCost === null ||
      (effectiveCost && effectiveCost.price === false);
    const cost = effectiveCost === undefined ? card.cost : effectiveCost;
    checkTier(tier);
    if (!hide) { checkCost(card.cost); checkCost(cost); }
    if (!Number.isInteger(points) || points < 0) throw new TypeError('Expected non-negative integer points');
    if (!artImage) throw new TypeError('Expected a decoded art image');
    layer(g, () => {
      const gold = gradient(g,0,0,200,0,'#a17e46','#efd293','#fff3c6','#ce9c55','#e9c083');
      const paper = gradient(g,0,0,200,20,'#eadbb8','#fff5db','#fbefd1','#fffae4','#e6ce9a');
      box(g,0,0,200,280,12,'#102431'); g.clip();
      if (style === 'illustrated') {
        box(g,0,0,200,209,0,SCENE[k]);
        g.drawImage(artImage, 2,44,196,165);
        box(g,0,3,200,60,0,gradient(g,0,5,0,62,'#101c25b0','#08121d90','#10151d00'));
        box(g,0,44,200,1.3,0,gold);
      } else if (style === 'enamel') {
        box(g,0,0,200,217,0,'#02021a');
        g.drawImage(artImage, 10,54,180,151);
      } else {
        box(g,0,0,200,209,0,WOVEN[k]);
        g.drawImage(artImage, 1,47,198,162);
        box(g,0,46,200,17,0,gradient(g,0,46,0,63,'#150d0670','#150d0600'));
        box(g,0,46,200,1.4,0,gold);
      }
      box(g,0,208,200,72,0,paper);
      box(g,0,207,200,3,0,gold);
      if (hide) finish(g);
      else price(g, cost, card.cost);
      tierMarks(g, tier, style === 'illustrated' ? '#fff2cb' : '#f5d99f');
      outerFrame(g);
      if (points) {
        layer(g, () => {
          g.shadowColor = '#10060388'; g.shadowBlur = 4; g.shadowOffsetY = 2;
          poly(g,[[11,0],[60,0],[60,52],[35.5,61],[11,52]],gold);
        });
        poly(g,[[13,0],[58,0],[58,50.6],[35.5,58.5],[13,50.6]],paper);
        digit(g, 35.5, 45, points, 46.8, '#271a14', 41);
      }
      drawYarn(g, 164, 34, 30.9, bonus);
    });
  }

  // Only the public tier selects the palette. Each style repeats the same
  // large tier mark at its center so the stack is identifiable at phone size.
  const BACKS = [
    ['#422015', '#915631', '#e9a856'],
    ['#10254b', '#24559b', '#6db2d9'],
    ['#590e1d', '#b22930', '#eb7552']
  ];
  function wovenBack(g, palette) {
    const [dark, base, light] = palette;
    box(g,0,0,200,280,0,gradient(g,0,0,200,280,base,dark,base));
    // Loom lines and stepped diagonal bands.
    for (let y = 5; y < 280; y += 3) box(g,0,y,200,.85,0,'#ffebae21');
    for (let x = 5; x < 200; x += 3) box(g,x,0,.8,280,0,'#0c060727');
    for (const flip of [1,-1]) layer(g, () => {
      g.translate(100,140); g.scale(1,flip);
      for (let i = -8; i <= 8; i++) {
        const x = i * 10, y = 45 + Math.abs(i) * 8;
        box(g,x-5,y,10,16,0,light);
        box(g,x-5,y+16,10,9,0,'#ffe4a7');
        box(g,x-5,y+25,10,6,0,dark);
        if (!(i % 2)) {
          box(g,x-4,y+1,8,11,0,dark);
          box(g,x-2,y+3,4,6,0,'#efd091');
        }
      }
      for (let i = -4; i <= 4; i++) {
        const y = 106 - Math.abs(i) * 10;
        box(g,i*8-4,y,8,6,0,'#f3c07c');
      }
      box(g,-3,88,6,14,0,'#f7d7a2');
    });
    box(g,10,10,180,260,5,null,'#ffe8b0',2.4);
    for (let i = 0; i < 20; i++) {
      box(g,13,19+12.5*i,5,6,0,'#fff0ca98');
      box(g,182,19+12.5*i,5,6,0,'#fff0ca98');
    }
  }
  function enamelBack(g, palette, gold) {
    const [dark, base, light] = palette;
    box(g,0,0,200,280,0,'#04071d');
    box(g,11,11,178,258,8,null,gold,1.6);
    // Mirrored enamel leaves. No face-specific motif is used on a back.
    for (const sy of [1,-1]) for (const sx of [1,-1]) layer(g, () => {
      g.translate(100,140); g.scale(sx,sy);
      const enamel = gradient(g,0,30,60,112,light,base,dark,base);
      g.beginPath(); g.moveTo(0,91);
      g.bezierCurveTo(63,80,77,23,24,16);
      g.bezierCurveTo(42,41,14,63,0,91);
      paint(g,enamel,gold,2);
      g.beginPath(); g.moveTo(1,88); g.quadraticCurveTo(52,43,26,18); paint(g,null,gold,1.3);
      g.beginPath(); g.moveTo(24,89);
      g.bezierCurveTo(59,92,83,70,75,40);
      g.bezierCurveTo(54,48,54,66,24,89);
      paint(g,enamel,gold,2);
      g.beginPath(); g.moveTo(71,45); g.quadraticCurveTo(72,72,26,89); paint(g,null,gold,1.3);
      g.beginPath(); g.moveTo(15,103); g.quadraticCurveTo(65,105,77,74); paint(g,null,gold,2);
      disc(g,76,76,4,light,gold,1.7);
      disc(g,71,110,8,base,gold,2.5);
      disc(g,69,108,2.2,'#ffffdec9');
    });
    disc(g,100,140,39,dark,gold,2);
    disc(g,100,140,33,'#0b0a23',gold,1.7);
  }
  function illustratedBack(g, palette, gold) {
    const [dark,base,light] = palette;
    box(g,0,0,200,280,0,gradient(g,0,0,0,280,base,light,'#ffe5a4',base,dark));
    disc(g,100,84,31,'#ffeab2');
    disc(g,100,84,37,null,'#ffefca9a',1);
    // Layers of distant snow, ochre ridges and fir trees.
    poly(g,[[0,80],[39,57],[99,120],[146,76],[173,90],[200,68],[200,280],[0,280]],base);
    poly(g,[[8,75],[39,57],[64,84],[40,69],[34,75],[29,69]],'#ffedc1');
    poly(g,[[115,105],[146,76],[167,88],[149,84],[144,90],[142,86]],'#ffedc1');
    poly(g,[[0,128],[38,105],[60,136],[164,99],[200,119],[200,280],[0,280]],dark);
    poly(g,[[0,155],[49,170],[152,156],[200,165],[200,280],[0,280]],base);
    poly(g,[[0,185],[45,176],[111,191],[171,162],[200,167],[200,280],[0,280]],dark);
    poly(g,[[106,191],[114,191],[86,199],[133,215],[96,237],[99,280],[61,280],
            [85,233],[118,216],[75,199]],light);
    for (let i = 0; i < 20; i++) {
      const x = (i < 10 ? 9 : 150) + (i % 10)*5, y = 203 + 37*Math.sin(i*1.2);
      poly(g,[[x,y-25],[x-11,y+15],[x+11,y+15]],'#10141d');
      box(g,x-1,y+14,2,18,0,'#10141d');
    }
    poly(g,[[0,208],[42,217],[100,251],[200,197],[200,280],[0,280]],'#10141d');
    box(g,10,10,180,260,6,null,gold,1.6);
  }
  function drawBack(g, tier, style) {
    checkTier(tier); checkStyle(style);
    layer(g, () => {
      const palette = BACKS[tier-1], [dark, base] = palette;
      const gold = gradient(g,0,0,180,270,'#ffefc2','#c4964f','#f2d18b','#fef2cf','#b3874d');
      box(g,0,0,200,280,12,dark); g.clip();
      if (style === 'woven') wovenBack(g,palette);
      else if (style === 'enamel') enamelBack(g,palette,gold);
      else illustratedBack(g,palette,gold);
      const band = [[16,140],[39,111],[161,111],[184,140],[161,169],[39,169]];
      poly(g,band,style === 'enamel' ? '#04071d' : dark,gold,2.6);
      for (let i = 0; i < tier; i++) {
        const x = 100 + (i-(tier-1)/2)*40;
        diamond(g,x,140,17.5,'#fff0c9');
        diamond(g,x,140,10,base);
        diamond(g,x,140,5,'#ffe0a8');
      }
      tierMarks(g,tier,'#ffe6b4',29);
      tierMarks(g,tier,'#ffe6b4',251);
      outerFrame(g);
    });
  }
  function drawToCanvas(canvas, card, style, artImage, effectiveCost) {
    const g = canvas.getContext('2d');
    if (!g || !canvas.width || !canvas.height) throw new Error('A nonempty 2D canvas is required');
    layer(g, () => {
      g.setTransform(1,0,0,1,0,0);
      g.clearRect(0,0,canvas.width,canvas.height);
      const scale = Math.min(canvas.width/WIDTH, canvas.height/HEIGHT);
      g.translate((canvas.width-WIDTH*scale)/2, (canvas.height-HEIGHT*scale)/2);
      g.scale(scale,scale);
      draw(g,card,style,artImage,effectiveCost);
    });
    return canvas;
  }
  const api = Object.freeze({WIDTH, HEIGHT, COLORS, STYLES, draw, drawBack, drawYarn, drawToCanvas});
  if (typeof window !== 'undefined') window.PardagiCards = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
