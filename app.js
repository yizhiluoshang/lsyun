'use strict';

const CONFIG = {
  particleText: '落殇',
  maxSplashes: 5,
  particleCounts: {
    small: 20,
    medium: 32,
    large: 48,
    desktop: 65,
  },
};

const byId = (id) => document.getElementById(id);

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
  constructor() {
    this.cache = new Map();
  }

  get(ctx, opacity, size, rgb) {
    const key = `${rgb.r}_${rgb.g}_${rgb.b}_${Math.round(opacity * 100)}_${Math.round(size)}`;
    if (!this.cache.has(key)) {
      const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 2);
      gradient.addColorStop(0, rgba(rgb, opacity));
      gradient.addColorStop(1, rgba(rgb, 0));
      this.cache.set(key, gradient);
    }
    return this.cache.get(key);
  }
}
