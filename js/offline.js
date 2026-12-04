'use strict';

const byId = (id) => document.getElementById(id);

function initOfflineStatus() {
  const banner = byId('offline-status');
  if (!banner) return;

  const setOffline = (offline) => {
    banner.hidden = !offline;
    banner.textContent = offline ? '当前离线，正在显示已缓存的页面内容' : '';
  };

  setOffline(typeof navigator.onLine === 'boolean' && !navigator.onLine);
  window.addEventListener('online', () => setOffline(false));
  window.addEventListener('offline', () => setOffline(true));
}

export { initOfflineStatus };
