'use strict';

import { createScene } from './js/scene-engine.js';
import {
  initEmailCopy,
  openEmailShortcutIfRequested,
  initCopyGuard,
} from './js/email.js';
import { initVisitCounter } from './js/visit-counter.js';
import { initOfflineStatus } from './js/offline.js';

let sceneEngine = null;

function initServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  if (location.protocol === 'http:' && location.hostname !== 'localhost') return;

  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((error) => {
      console.warn('Service worker registration failed:', error);
    });
  });
}

const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
if (!motionQuery.matches) {
  document.querySelectorAll('.ink-text').forEach((element) => {
    element.style.animationDelay = `${Math.random() * 0.5}s`;
  });
}

initVisitCounter();
sceneEngine = createScene();
initServiceWorker();
initOfflineStatus();
initEmailCopy();
initCopyGuard(document.getElementById('contactLink'));
openEmailShortcutIfRequested();

window.addEventListener('pagehide', () => {
  if (sceneEngine) sceneEngine.destroy();
});
