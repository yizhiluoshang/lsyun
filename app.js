'use strict';

const CONFIG = {
  particleText: '落殇',
  maxSplashes: 5,
  pointerCooldown: 30,
  particleCounts: {
    small: 20,
    medium: 32,
    large: 48,
    desktop: 65,
  },
};

const EMAIL_ENCODED = 'bHN5dW5AdmlwLnFxLmNvbQ==';
const byId = (id) => document.getElementById(id);

function decodeEmail() {
  const bytes = Uint8Array.from(atob(EMAIL_ENCODED), (character) => character.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

function parseRgb(color) {
  const value = (color || '').trim();
  if (value.startsWith('#')) {
    const hex = value.slice(1);
    const full = hex.length === 3 ? hex.split('').map((char) => char + char).join('') : hex;
    const num = parseInt(full, 16);
    return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
  }
  const match = value.match(/rgba?\(([^)]+)\)/);
  if (match) {
    const [r, g, b] = match[1].split(',').map((part) => Number(part.trim()));
    return { r, g, b };
  }
  return { r: 0, g: 0, b: 0 };
}

function rgba(rgb, alpha) {
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
}

class GradientCache {
  constructor(maxEntries = 64) {
    this.cache = new Map();
    this.maxEntries = maxEntries;
  }

  get(ctx, opacity, size, rgb) {
    const key = `${rgb.r}_${rgb.g}_${rgb.b}_${Math.round(opacity * 100)}_${Math.round(size)}`;
    const existing = this.cache.get(key);
    if (existing) {
      this.cache.delete(key);
      this.cache.set(key, existing);
      return existing;
    }
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 2);
    gradient.addColorStop(0, rgba(rgb, opacity));
    gradient.addColorStop(1, rgba(rgb, 0));
    this.cache.set(key, gradient);
    while (this.cache.size > this.maxEntries) {
      const oldest = this.cache.keys().next().value;
      this.cache.delete(oldest);
    }
    return gradient;
  }
}
