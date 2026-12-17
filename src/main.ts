import { createApp, watch } from 'vue';
import App from './ui/menu/App.vue';
import { boot } from './app/boot';
import { lang } from './core/i18n';
import { t } from './content/text';
import './style.css';

// Phones held upright cannot fit the lawn; ask for landscape before the menu
// or the HUD can be used. Desktop windows are never affected.
function mountRotateHint() {
  const el = document.createElement('div');
  el.id = 'rotate-hint';
  el.setAttribute('role', 'alert');
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `
    <div class="rotate-hint-card">
      <svg class="rotate-hint-icon" viewBox="0 0 64 64" aria-hidden="true">
        <rect x="21" y="12" width="22" height="40" rx="4" fill="none" stroke="currentColor" stroke-width="3"/>
        <rect x="27" y="16" width="10" height="2" rx="1" fill="currentColor"/>
        <circle cx="32" cy="46" r="2" fill="currentColor"/>
        <path d="M10 32a22 22 0 0 1 6-15M6 20l4-4 4 5" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
      <b id="rotate-title"></b>
      <span id="rotate-sub"></span>
    </div>`;
  document.body.appendChild(el);
  // Swallow input while the prompt covers the screen so taps never reach the
  // window-level HUD and camera listeners underneath.
  for (const ev of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'wheel', 'contextmenu', 'keydown']) {
    el.addEventListener(ev, e => {
      if (!el.classList.contains('show')) return;
      e.stopPropagation();
      e.preventDefault();
    }, { passive: false });
  }
  const title = el.querySelector('#rotate-title') as HTMLElement;
  const sub = el.querySelector('#rotate-sub') as HTMLElement;
  const coarse = window.matchMedia ? window.matchMedia('(pointer: coarse)') : null;
  const portrait = window.matchMedia ? window.matchMedia('(orientation: portrait)') : null;
  const phoneUA = /Android|iPhone|iPad|iPod|Mobile/i;
  const update = () => {
    const touch = !!coarse?.matches || ((navigator.maxTouchPoints || 0) > 0 && phoneUA.test(navigator.userAgent));
    const upright = portrait ? portrait.matches : window.innerHeight > window.innerWidth;
    const show = touch && upright;
    el.classList.toggle('show', show);
    el.setAttribute('aria-hidden', show ? 'false' : 'true');
    title.textContent = t('rotateTitle');
    sub.textContent = t('rotateSub');
  };
  watch(lang, update);
  coarse?.addEventListener?.('change', update);
  portrait?.addEventListener?.('change', update);
  window.addEventListener('resize', update);
  window.addEventListener('orientationchange', update);
  update();
}

try {
  mountRotateHint();
  boot();
  createApp(App).mount('#menu-root');
} catch (e) {
  const ld = document.getElementById('load');
  if (ld) ld.innerHTML = '<b>LAWNWATCH</b><span>IT NEEDS WEBGL 2.</span>';
  throw e;
}
