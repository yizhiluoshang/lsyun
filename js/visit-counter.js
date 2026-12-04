'use strict';

const byId = (id) => document.getElementById(id);

function syncVisitCounter() {
  const counter = byId('vercount_value_site_pv');
  if (!counter) return;
  const container = counter.closest('#visit-counter');
  const value = counter.textContent.trim() || '0';
  if (container && value !== '0') container.classList.remove('is-unavailable');
  counter.dataset.text = value;
  counter.style.animation = 'none';
  void counter.offsetWidth;
  counter.style.animation = '';
}

function initVisitCounter() {
  const counter = byId('vercount_value_site_pv');
  if (!counter) return;
  const container = counter.closest('#visit-counter');
  const countScript = document.querySelector('script[src*="vercount.one"]');
  let unavailable = false;
  let observer = null;
  let fallbackTimer = 0;
  let timers = [];
  let tornDown = false;

  const markUnavailable = () => {
    if (tornDown) return;
    unavailable = true;
    if (container) container.classList.add('is-unavailable');
  };

  const markAvailable = () => {
    if (tornDown) return;
    unavailable = false;
    if (container) container.classList.remove('is-unavailable');
  };

  const onScriptError = () => markUnavailable();
  const onScriptAbort = () => markUnavailable();

  const teardown = () => {
    if (tornDown) return;
    tornDown = true;
    if (observer) observer.disconnect();
    observer = null;
    window.clearTimeout(fallbackTimer);
    timers.forEach((timer) => window.clearTimeout(timer));
    timers = [];
    if (countScript) {
      countScript.removeEventListener('error', onScriptError);
      countScript.removeEventListener('abort', onScriptAbort);
    }
  };

  if (countScript) {
    countScript.addEventListener('error', onScriptError, { once: true });
    countScript.addEventListener('abort', onScriptAbort, { once: true });
  } else {
    markUnavailable();
  }

  if (container) {
    observer = new MutationObserver(() => {
      const value = counter.textContent.trim();
      if (value && value !== '0') markAvailable();
      syncVisitCounter();
    });
    observer.observe(container, {
      characterData: true,
      childList: true,
      subtree: true,
    });
  }

  timers.push(window.setTimeout(syncVisitCounter, 800));
  timers.push(window.setTimeout(syncVisitCounter, 2000));
  fallbackTimer = window.setTimeout(() => {
    if (!unavailable && counter.textContent.trim() === '0') markUnavailable();
    teardown();
  }, 3000);

  window.addEventListener('pagehide', teardown, { once: true });
}

export { syncVisitCounter, initVisitCounter };
