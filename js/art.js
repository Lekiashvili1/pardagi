// Small pictures used all over the game: yarn, tassels and icons.
// Every colour also has its own shape, so nobody has to rely on colour alone.
(function (root) {
  'use strict';
  const { YARN, DARK, GLOW } = root.Carpet, INK = '#2c1a16', WOOL = '#fffaf0';
  const SHAPE = [ // drawn on a 10 by 10 square: diamond, ring, star, triangle, square, sparkle
    '<path d="M5 0L10 5L5 10L0 5Z"/>',
    '<path fill-rule="evenodd" d="M5 0A5 5 0 1 0 5 10A5 5 0 1 0 5 0ZM5 2.9A2.1 2.1 0 1 1 5 7.1A2.1 2.1 0 1 1 5 2.9Z"/>',
    '<path d="M5 0L6.5 2.5L9 1.5L7.7 4L10 5L7.7 6L9 8.5L6.5 7.5L5 10L3.5 7.5L1 8.5L2.3 6L0 5L2.3 4L1 1.5L3.5 2.5Z"/>',
    '<path d="M5 0.5L10 9.5H0Z"/>',
    '<path d="M1 1H9V9H1Z"/>',
    '<path d="M5 0Q5.6 4.4 10 5Q5.6 5.6 5 10Q4.4 5.6 0 5Q4.4 4.4 5 0Z"/>',
  ];
  const put = (c, x, y, size, fill) => `<g transform="translate(${x - size / 2} ${y - size / 2}) scale(${size / 10})" fill="${fill}">${SHAPE[c]}</g>`;

  function ball(c) { // a wound ball of yarn, lit from the upper left
    const y = YARN[c], d = DARK[c], g = GLOW[c], lines = [], more = [];
    for (let i = -2; i < 8; i++) lines.push(`M${-6 + i * 5.2} 50Q${8 + i * 5.2} 20 ${26 + i * 5.2} -4`);
    for (let i = 0; i < 6; i++) more.push(`M${2 + i * 1.5} ${15 + i * 5.2}Q24 ${3 + i * 6.2} ${50 - i} ${19 + i * 5.2}`);
    return `<symbol id="ball${c}" viewBox="0 0 48 48"><path d="M33 42q7 5 14 1.5" fill="none" stroke="${d}" stroke-width="2.6" stroke-linecap="round"/><clipPath id="bc${c}"><circle cx="24" cy="23.5" r="20.5"/></clipPath><circle cx="24" cy="23.5" r="20.5" fill="${y}"/><g clip-path="url(#bc${c})" fill="none" stroke-linecap="round"><path d="${lines.join('')}" stroke="${d}" stroke-width="1.7"/><path d="M-2 16Q22 -4 52 20L52 44Q22 20 -2 40Z" fill="${y}"/><path d="${more.slice(0, 5).join('')}" stroke="${g}" stroke-width="1.9"/><path d="M48 16C46 36 34 46 14 44L30 60L60 40Z" fill="${d}" opacity=".5"/><path d="M9 17Q12 8.5 20 6.5" stroke="#fff" stroke-opacity=".5" stroke-width="3"/></g><circle cx="24" cy="24.5" r="8.8" fill="${c === 5 ? DARK[4] : WOOL}"/>${put(c, 24, 24.5, 10.5, c === 5 ? WOOL : c === 2 ? DARK[4] : d)}</symbol>`;
  }
  function pip(c) { // a flat yarn mark for lines of text and for counts
    return `<symbol id="pip${c}" viewBox="0 0 20 20"><circle cx="10" cy="10" r="9.5" fill="${YARN[c]}"/><path d="M17.5 4.2A9.5 9.5 0 0 1 4.2 17.5A11 11 0 0 0 17.5 4.2Z" fill="${DARK[c]}"/>${c === 5 ? '<circle cx="10" cy="10" r="9" fill="none" stroke="#b9a37c"/>' : ''}${put(c, 10, 10, 9, c === 2 || c === 5 ? INK : WOOL)}</symbol>`;
  }
  function tassel(c) { // hangs from a carpet and carries one part of its price
    const y = c === 3 ? '#567f28' : YARN[c], d = DARK[c];
    return `<symbol id="tassel${c}" viewBox="0 0 24 36"><path d="M4 10H20L23 31Q21.3 34.5 19 32Q17 35.5 14.5 32.5Q12 36 9.5 32.5Q7 35.5 5 32Q2.7 34.5 1 31Z" fill="${y}"/><path d="M5 27l-.8 5M9.5 28v5M14.5 28v5M19 27l.8 5" stroke="${d}" stroke-width="1.3" stroke-linecap="round"/><path d="M3.5 8.5h17v3.4h-17Z" fill="${d}"/><circle cx="12" cy="5.5" r="5.5" fill="${d}"/>${put(c, 12, 5.5, 6.8, WOOL)}</symbol>`;
  }

  const ICON = {
    menu: '<path d="M4 6.5h16M4 12h16M4 17.5h16" stroke-width="2.6"/>',
    close: '<path d="M6 6l12 12M18 6L6 18" stroke-width="2.6"/>',
    sound: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5Z" fill="currentColor"/><path d="M15.5 9q2 3 0 6M18.3 6.5q4 5.5 0 11"/>',
    mute: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5Z" fill="currentColor"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>',
    note: '<path d="M9 17.5V5.5l10-2v12"/><ellipse cx="6.7" cy="17.7" rx="2.6" ry="2.1" fill="currentColor"/><ellipse cx="16.7" cy="15.7" rx="2.6" ry="2.1" fill="currentColor"/>',
    settings: '<path d="M4 6.5h16M4 12h16M4 17.5h16"/><circle cx="9" cy="6.5" r="2.7" fill="currentColor"/><circle cx="15.5" cy="12" r="2.7" fill="currentColor"/><circle cx="8" cy="17.5" r="2.7" fill="currentColor"/>',
    help: '<path d="M8.5 9a3.6 3.6 0 1 1 5.3 3.2q-1.8 1-1.8 2.8" stroke-width="2.4"/><circle cx="12" cy="18.7" r="1.5" fill="currentColor" stroke="none"/>',
    check: '<path d="M4.5 12.5l5 5L20 6.5" stroke-width="3.2"/>',
    yarn: '<circle cx="11.5" cy="11.5" r="8.5"/><path d="M4 14.5Q10 6 19 8M6 18Q12 10.5 20 12.5M9 4Q15 8 16 18.5M16.5 18.5q3 2.5 5.5.5" stroke-width="1.7"/>',
    shelf: '<circle cx="7.5" cy="12" r="5"/><circle cx="7.5" cy="12" r="1.2" fill="currentColor"/><path d="M7.5 7H19.5V17H7.5M19.5 8.5h2.5M19.5 12h2.5M19.5 15.5h2.5M12.5 9.5v5M16 9.5v5" stroke-width="1.9"/>',
    share: '<path d="M12 14.5V3.5M7.5 7.5L12 3l4.5 4.5M5 11.5v8.5h14v-8.5" stroke-width="2.2"/>',
    phone: '<path d="M7 3h10v18H7ZM10.5 18.2h3" stroke-width="2.2"/><path d="M12 6.5v6M9.6 10.2L12 12.6l2.4-2.4" stroke-width="2"/>',
    door: '<path d="M13 4H5.5v16H13M10 12h10M16.5 8l4 4l-4 4" stroke-width="2.2"/>',
    crown: '<path d="M3 18.5L2 7l5.5 4L12 4l4.5 7L22 7l-1 11.5Z" fill="currentColor" stroke="none"/>',
  };
  const icon = n => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n]}</svg>`;
  const use = (id, cls = '') => `<svg class="${cls}" aria-hidden="true"><use href="#${id}"/></svg>`;

  function install() { // the shared drawings, once per page
    const el = document.createElement('div');
    el.hidden = false; el.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    const all = [0, 1, 2, 3, 4, 5].map(c => ball(c) + pip(c) + tassel(c)).join('').replace(/(\d\.\d*?[1-9])0+(?=\D)/g, '$1');
    el.innerHTML = `<svg width="0" height="0" aria-hidden="true">${all}</svg>`;
    document.body.prepend(el);
  }

  root.Art = {
    install, icon,
    ball: c => use('ball' + c, 'ball'),
    pip: c => use('pip' + c, 'pip'),
    pips: list => list.map(c => use('pip' + c, 'pip')).join(''),
    tassel: (c, n, cls = '') => `<i class="ts c${c} ${cls}">${use('tassel' + c)}<b>${n}</b></i>`,
    square: (c, n, cls = '') => `<i class="sq c${c} ${cls}">${n}</i>`,
  };
})(typeof self !== 'undefined' ? self : globalThis);
