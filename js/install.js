// Keeps the game on the phone: works without internet, updates itself when opened,
// and can be put on the home screen.
{
  'use strict';
  let ask = null;
  const inside = matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true;
  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; });
  if ('serviceWorker' in navigator && location.protocol !== 'file:') addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(e => console.warn('offline copy', e)));
  window.Install = {
    button: () => (inside || matchMedia('(min-width: 900px)').matches ? '' : `<button class="tool" data-do="install" aria-label="${Words.t('install')}">${Art.icon('phone')}</button>`),
    DO: {
      install: async () => {
        if (ask) { ask.prompt(); const r = await ask.userChoice.catch(() => null); if (r?.outcome === 'accepted') { ask = null; return; } if (r) return; }
        const { t } = Words;
        Table.sheet(() => `<div class="head"><h2>${t('install')}</h2>${Table.closer()}</div><p>${t(apple ? 'installIos' : 'installHow')}</p><div class="acts"><button class="btn" data-do="close">${t('got')}</button></div>`);
      },
    },
  };
}
