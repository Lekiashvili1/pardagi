// Keeps the game on the phone: works without internet, updates itself, and can be put
// on the home screen (iPhone) or installed as an app (Android, see the android folder
// of the source). The Android app shows this same page, so it updates the same way.
{
  'use strict';
  const VERSION = /[?&]v=([0-9a-f]+)/.exec(document.currentScript?.src || '')?.[1] || '';
  const app = window.Android, APK = 'pardagi.apk', PACKAGE = 'ge.pardagi.app';
  const inside = !!app || matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true;
  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const android = /Android/i.test(navigator.userAgent);
  let ask = null, settled;
  // The change from one version's keeper of files to the next must not meet a rush of
  // pictures, or a phone can get stuck between the two. Whoever wants many files waits.
  const ready = new Promise(ok => { settled = ok; });
  async function settle(reg) {
    const pause = ms => new Promise(ok => setTimeout(ok, ms));
    await pause(600);
    await reg.update().catch(() => {}); // browsers look for a new one in their own time; here it has to be known
    await pause(300);
    for (let i = 0; i < 60 && (reg.installing || reg.waiting || !reg.active || reg.active.state !== 'activated'); i++) await pause(500);
    settled(); await pause(3000);
    reg.active?.postMessage({ gallery: document.documentElement.dataset.skin || 'woven' });
  }
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; });
  if ('serviceWorker' in navigator && location.protocol !== 'file:') addEventListener('load', () => navigator.serviceWorker.register('sw.js').then(settle).catch(e => { console.warn('offline copy', e); settled(); }));
  else settled();

  if (app) { // what a browser has and the inside of an app does not
    const give = (name, value) => { try { Object.defineProperty(navigator, name, { value, configurable: true }); } catch { /* it has its own */ } };
    give('share', async d => app.share([d.text, d.url].filter(Boolean).join(' ')));
    give('wakeLock', { request: async () => { app.keepOn(true); return { release: async () => app.keepOn(false) }; } });
  }

  /* ---------- a newer version ---------- */
  // Opening the game always brings the newest one. But phones often only wake a game that
  // was left open, so it also looks when it comes to the front, and changes over at the
  // title screen, never in the middle of a game.
  let looked = Date.now(), next = '';
  const read = k => { try { return localStorage.getItem(k); } catch { return null; } }, write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* saving is off */ } };
  async function look() {
    if (!VERSION || document.hidden || Date.now() - looked < 60000) return;
    looked = Date.now();
    try {
      const page = await (await fetch('./?now=' + looked, { cache: 'no-store' })).text(), v = /install\.js\?v=([0-9a-f]+)/.exec(page)?.[1];
      next = v && v !== VERSION ? v : ''; change();
    } catch { /* no internet: next time */ }
  }
  function change() {
    if (!next || document.hidden || !window.Table || Table.G || document.querySelector('dialog[open]')) return;
    const [v, at] = (read('pardagi.tried') || '').split(' ');
    if (v === next && Date.now() - at < 600000) return; // asked for it a moment ago and still got the old one
    write('pardagi.tried', next + ' ' + Date.now()); location.reload();
  }
  document.addEventListener('visibilitychange', () => { look(); change(); });
  addEventListener('pageshow', look);
  setInterval(() => { look(); change(); }, 5000);
  addEventListener('load', () => {
    const was = read('pardagi.build');
    if (VERSION) write('pardagi.build', VERSION);
    if (VERSION && was && was !== VERSION) setTimeout(() => { if (!Table.G) Table.toast(Words.t('updated')); }, 900);
  });

  /* ---------- the Android app ---------- */
  window.onAppBack = () => { // the phone's own back button: one step back, or out of the game
    const d = document.querySelector('dialog[open]'), tap = s => { const e = document.querySelector(s); if (e) e.click(); return 'stay'; };
    if (d) { d.dispatchEvent(new Event('cancel', { cancelable: true })); return 'stay'; }
    if (!window.Table?.G) return 'exit';
    return document.querySelector('#end').hidden ? tap('#game [data-do=menu]') : tap('#end [data-do=home]');
  };
  const openIn = id => `intent://open?t=${encodeURIComponent(id)}#Intent;scheme=pardagi;package=${PACKAGE};S.browser_fallback_url=${encodeURIComponent(new URL(APK, location.href.split('#')[0]).href)};end`;

  const sheet = (text, acts) => Table.sheet(() => `<div class="head"><h2>${Words.t('install')}</h2>${Table.closer()}</div><p>${Words.t(text)}</p><div class="acts">${acts()}</div>`);
  const add = async () => { const r = (ask.prompt(), await ask.userChoice.catch(() => null)); if (r?.outcome === 'accepted') ask = null; return r; };
  window.Install = {
    VERSION, ready, look: () => { looked = 0; return look(); },
    button: () => (inside || matchMedia('(min-width: 900px)').matches ? '' : `<button class="tool" data-do="install" aria-label="${Words.t('install')}">${Art.icon('phone')}</button>`),
    // under an invitation: whoever has the app can play there
    invited: id => (android && !inside ? `<button class="btn wool slim" data-do="openApp" data-t="${Words.esc(id)}">${Words.t('openApp')}</button>` : ''),
    DO: {
      install: async () => {
        if (android) return sheet('installApk', () => `<button class="btn" data-do="getApp">${Words.t('getApp')}</button>`);
        if (ask && await add()) return;
        sheet(apple ? 'installIos' : 'installHow', () => `<button class="btn" data-do="close">${Words.t('got')}</button>`);
      },
      getApp: () => { Table.closeSheet(); location.href = APK; },
      openApp: d => { location.href = openIn(d.t); },
    },
  };
}
