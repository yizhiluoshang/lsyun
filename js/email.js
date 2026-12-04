'use strict';

const EMAIL_ENCODED = 'bHN5dW5AdmlwLnFxLmNvbQ==';
const byId = (id) => document.getElementById(id);

function decodeEmail() {
  const bytes = Uint8Array.from(atob(EMAIL_ENCODED), (character) => character.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

const EMAIL = decodeEmail();

function copyEmailFallback(email) {
  const textarea = document.createElement('textarea');
  textarea.value = email;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.top = '0';
  textarea.style.left = '0';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();

  let copied;
  try {
    copied = document.execCommand('copy');
  } catch {
    copied = false;
  }

  textarea.remove();
  return copied;
}

function initEmailCopy() {
  const link = byId('contactLink');
  if (!link) return;

  const email = EMAIL;
  const feedback = byId('email-feedback');
  const label = link.querySelector('.ink-text');
  const idleText = label ? label.dataset.text || label.textContent.trim() : '';
  let resetTimer = 0;

  link.href = `mailto:${email}`;
  link.setAttribute('aria-label', `联系邮箱：${email}`);

  const reset = () => {
    window.clearTimeout(resetTimer);
    link.classList.remove('is-copied', 'is-copy-error');
    if (label) {
      label.dataset.text = idleText;
      label.textContent = idleText;
    }
    link.setAttribute('aria-label', `联系邮箱：${email}`);
    if (feedback) feedback.textContent = '';
  };

  const showState = (copied) => {
    const text = copied ? '已复制邮箱' : '复制失败';
    link.classList.toggle('is-copied', copied);
    link.classList.toggle('is-copy-error', !copied);
    if (label) {
      label.dataset.text = text;
      label.textContent = text;
    }
    link.setAttribute('aria-label', copied ? `邮箱已复制：${email}` : `邮箱复制失败：${email}`);
    if (feedback) feedback.textContent = copied ? '邮箱地址已复制' : '邮箱地址复制失败';
    window.clearTimeout(resetTimer);
    resetTimer = window.setTimeout(reset, 2000);
  };

  link.addEventListener('click', async (event) => {
    event.preventDefault();

    let copied;
    try {
      if (!navigator.clipboard || !navigator.clipboard.writeText) {
        throw new Error('Clipboard API unavailable');
      }
      await navigator.clipboard.writeText(email);
      copied = true;
    } catch {
      copied = copyEmailFallback(email);
    }

    showState(copied);
    window.location.href = link.href;
  });

  window.addEventListener('pagehide', () => window.clearTimeout(resetTimer), { once: true });
}

function openEmailShortcutIfRequested() {
  const action = new URLSearchParams(window.location.search).get('action');
  if (action === 'email') window.location.href = `mailto:${EMAIL}`;
}

function initCopyGuard(contactLink) {
  if (!contactLink) return;
  const isAllowedTarget = (target) => {
    if (!target || !(target instanceof Element)) return false;
    if (target.tagName === 'TEXTAREA') return true;
    return Boolean(contactLink && target.closest && target.closest(contactLink));
  };

  const onSelectStart = (event) => {
    if (!isAllowedTarget(event.target)) event.preventDefault();
  };
  const onCopy = (event) => {
    if (!isAllowedTarget(event.target)) event.preventDefault();
  };

  document.addEventListener('selectstart', onSelectStart);
  document.addEventListener('copy', onCopy);
  window.addEventListener('pagehide', () => {
    document.removeEventListener('selectstart', onSelectStart);
    document.removeEventListener('copy', onCopy);
  }, { once: true });
}

export {
  decodeEmail,
  copyEmailFallback,
  initEmailCopy,
  openEmailShortcutIfRequested,
  initCopyGuard,
};
