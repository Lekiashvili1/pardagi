/* Pardagi visual bridge for d9bb6c6. Classic script. Load renderer.js first.
   No rules, saves, randomness, tracking, fetch, storage or external dependencies.
   For a portable build, set window.PardagiArt[style][id] to a WebP data URL. */
(function (host) {
  'use strict';
  const R = host.PardagiCards;
  if (!R) throw new Error('Load renderer.js before bridge.js');
  const src = document.currentScript && document.currentScript.src;
  const artDir = src ? new URL('../art/', src).href : 'art/';
  const images = new Map();
  const pending = new WeakMap();
  const sequence = new WeakMap();
  const abbr = Object.freeze(['madder','indigo','saffron','nettle','walnut']);
  function validateStyle(style) {
    if (!R.STYLES.includes(style)) throw new RangeError('Unrecognized card style');
  }
  function validateId(id) {
    if (!Number.isInteger(id) || id < 0 || id > 89) throw new RangeError('Expected a public card ID in 0..89');
  }
  function artURL(style, id) {
    validateStyle(style); validateId(id);
    const item = host.PardagiArt && host.PardagiArt[style] && host.PardagiArt[style][id];
    return item || artDir + style + '/' + String(id).padStart(3,'0') + '.webp';
  }
  function adapt(card) {
    validateId(card.id);
    if (card.color !== card.id % 5 || card.pattern !== Math.floor(card.id / 5) ||
        card.level !== (card.id < 40 ? 1 : card.id < 70 ? 2 : 3)) {
      throw new RangeError('The installed deck has a different ID mapping. Check deck.json.');
    }
    return {tier:card.level, bonus:R.COLORS[card.color], points:card.points, cost:card.cost.slice()};
  }
  function five(a) {
    if (!a || a.length !== 5 || !Array.from(a).every(n => Number.isInteger(n) && n>=0))
      throw new RangeError('Supply five counts in Engine.COLORS order');
    return Array.from(a);
  }
  function displayCost(card, options = {}) {
    if (options.price === false || options.effectiveCost === null) return null;
    if (options.effectiveCost !== undefined && options.bonus !== undefined)
      throw new TypeError('Pass either the five discounts or the final cost');
    if (options.effectiveCost !== undefined) return five(options.effectiveCost);
    const base = five(card.cost);
    if (options.bonus === undefined) return base;
    const b = five(options.bonus);
    return base.map((n,i) => Math.max(0,n-b[i]));
  }
  function load(style,id) {
    const url = artURL(style,id);
    const key = style + '/' + id;
    let rec = images.get(key);
    if (!rec || rec.url !== url) {
      const img = new Image();
      rec = {url};
      rec.promise = new Promise((resolve,reject) => {
        img.onload = () => resolve(img);
        img.onerror = () => {
          if (images.get(key) === rec) images.delete(key);
          reject(new Error('Missing Pardagi tile ' + key));
        };
        img.src = url;
      });
    }
    images.delete(key); images.set(key,rec);
    if (images.size>100) images.delete(images.keys().next().value);
    return rec.promise;
  }
  // Resolves to false when a newer paint superseded this request.
  async function face(canvas,card,options={}) {
    const style = options.style || 'woven';
    const data = adapt(card), cost = displayCost(card,options);
    const request = {};
    pending.set(canvas,request);
    const img = await load(style,card.id);
    if (pending.get(canvas) !== request) return false;
    if (options.artOnly) {
      const g=canvas.getContext('2d');
      g.save();
      try {
        g.setTransform(1,0,0,1,0,0);
        g.clearRect(0,0,canvas.width,canvas.height);
        // Fit unframed art without cutting off the motif in tall host frames.
        const scale=Math.min(canvas.width/img.width,canvas.height/img.height);
        const w=scale*img.width,h=scale*img.height;
        g.fillStyle=style==='enamel'?'#02021a':style==='woven'?
          ['#811920','#15295b','#955010','#103d32','#402116'][card.color]:'#112833';
        g.fillRect(0,0,canvas.width,canvas.height);
        g.drawImage(img,(canvas.width-w)/2,(canvas.height-h)/2,w,h);
      } finally {g.restore();}
    } else R.drawToCanvas(canvas,data,style,img,cost);
    return true;
  }
  function back(canvas,level,style='woven') {
    pending.delete(canvas);
    const g=canvas.getContext('2d');
    g.save();
    try {
      g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,canvas.width,canvas.height);
      const scale=Math.min(canvas.width/200,canvas.height/280);
      g.translate((canvas.width-200*scale)/2,(canvas.height-280*scale)/2);
      g.scale(scale,scale);R.drawBack(g,level,style);
    } finally {g.restore();}
  }
  function attributes(id,bonus,price=true) {
    validateId(id);
    return 'data-pdg-face="'+id+'" data-pdg-bonus="'+five(bonus).join(',')+'" data-pdg-price="'+(price?1:0)+'"';
  }
  function collect(root,selector) {
    const nodes=Array.from(root.querySelectorAll(selector));
    if (root.matches && root.matches(selector)) nodes.unshift(root);
    return nodes;
  }
  // Opt-in DOM adapter. Original focusable buttons and labels remain intact.
  async function refresh(root,cards,style='woven') {
    validateStyle(style);
    const jobs=[];
    for(const btn of collect(root,'button[data-pdg-face]')) {
      const ticket={};
      sequence.set(btn,ticket);
      const id=Number(btn.dataset.pdgFace);
      const b=btn.dataset.pdgBonus.split(',').map(Number);
      const price=btn.dataset.pdgPrice!=='0';
      const signature=[style,id,price,...b].join('/');
      let cv=btn.querySelector('canvas.pdg-front');
      if (cv && cv.dataset.pdgKey===signature && btn.classList.contains('pdg-ready')) continue;
      btn.classList.remove('pdg-ready');
      if (!cv) {
        cv=document.createElement('canvas'); cv.width=400;cv.height=560;
        cv.className='pdg-front';cv.setAttribute('aria-hidden','true');btn.appendChild(cv);
      }
      jobs.push(face(cv,cards[id],{style,bonus:b,price}).then(ok=>{
        if(ok && sequence.get(btn)===ticket && cv.parentNode===btn) {
          cv.dataset.pdgKey=signature;
          btn.classList.add('pdg-ready');
        }
      }));
    }
    for(const cv of collect(root,'canvas[data-rug]')) {
      if (cv.closest('button[data-pdg-face]')) continue;
      const key=cv.dataset.rug;
      // roll1, roll2, roll3 are narrow deck cylinders with their own counts.
      if (!/^\d+$/.test(key)) continue;
      const id=Number(key);
      if (!cards[id]) continue;
      jobs.push(face(cv,cards[id],{style,artOnly:true}));
    }
    const outcomes=await Promise.allSettled(jobs);
    for(const row of outcomes) if(row.status==='rejected') console.warn('Pardagi art fallback',row.reason);
    return outcomes;
  }
  host.PardagiSkin=Object.freeze({face,back,artURL,adapt,displayCost,attributes,refresh,
    engineColors:abbr,styles:R.STYLES});
})(window);
