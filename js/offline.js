'use strict';

const byId = (id) => document.getElementById(id);

function initOfflineStatus() {
  const banner = byId('offline-status');
  if (!banner) return;

  const setOffline = (offline) => {
    banner.hidden = !offline;
    banner.textContent = offline ? '当前离线，正在显示已缓存的页面内容' : '';
  };

  const handleOnline = () => setOffline(false);
  const handleOffline = () => setOffline(true);
  const handlePageHide = () => teardown();

  const teardown = () => {
    window.removeEventListener('online', handleOnline);
    window.removeEventListener('offline', handleOffline);
    window.removeEventListener('pagehide', handlePageHide);
  };

  setOffline(typeof navigator.onLine === 'boolean' && !navigator.onLine);
  window.addEventListener('online', handleOnline);
  window.addEventListener('offline', handleOffline);
  window.addEventListener('pagehide', handlePageHide, { once: true });
}

export { initOfflineStatus };
