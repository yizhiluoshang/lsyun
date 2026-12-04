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

  const registerOnLoad = () => {
    navigator.serviceWorker.register('./sw.js').catch((error) => {
      console.warn('Service worker registration failed:', error);
    });
  };

  window.addEventListener('load', registerOnLoad);
  window.addEventListener('pagehide', () => window.removeEventListener('load', registerOnLoad), { once: true });
}

const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const applyMotionPreference = () => {
  document.querySelectorAll('.ink-text').forEach((element) => {
    if (motionQuery.matches) {
      element.style.animationDelay = '';
    } else {
      element.style.animationDelay = `${Math.random() * 0.5}s`;
    }
  });
};
const onMotionPreferenceChange = () => applyMotionPreference();
applyMotionPreference();
motionQuery.addEventListener('change', onMotionPreferenceChange);

initVisitCounter();
sceneEngine = createScene();
initServiceWorker();
initOfflineStatus();
initEmailCopy();
initCopyGuard(document.getElementById('contactLink'));
openEmailShortcutIfRequested();

window.addEventListener('pagehide', () => {
  motionQuery.removeEventListener('change', onMotionPreferenceChange);
  if (sceneEngine) sceneEngine.destroy();
});
