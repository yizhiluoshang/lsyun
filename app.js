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

class AmbientParticle {
  constructor(engine) {
    this.engine = engine;
    this.reset();
  }

  reset() {
    const { width, height } = this.engine;
    this.x = Math.random() * width;
    this.y = Math.random() * height;
    this.size = Math.random() * 2 + 1;
    this.originalSize = this.size;
    this.opacity = Math.random() * 0.3 + 0.1;
    this.originalOpacity = this.opacity;
    this.speed = Math.random() * 0.5 + 0.2;
    this.angle = Math.random() * Math.PI * 2;
    this.wobble = Math.random() * Math.PI * 2;
    this.wobbleSpeed = (Math.random() * 2 - 1) * 0.02;
    this.life = 0;
    this.maxLife = Math.random() * 200 + 100;
    this.wind = Math.random() * 0.3 - 0.15;
  }

  update(time) {
    const field = Math.sin(this.x * 0.01 + time * 0.001) *
      Math.cos(this.y * 0.01 + time * 0.001) * 2;
    this.angle += field * 0.05;
    this.wobble += this.wobbleSpeed;

    const wobbleX = Math.sin(this.wobble) * 2;
    const wobbleY = Math.cos(this.wobble) * 2;

    this.x += Math.cos(this.angle) * this.speed + wobbleX + this.wind;
    this.y += Math.sin(this.angle) * this.speed + wobbleY;

    if (this.x < -50) this.x = this.engine.width + 50;
    if (this.x > this.engine.width + 50) this.x = -50;
    if (this.y < -50) this.y = this.engine.height + 50;
    if (this.y > this.engine.height + 50) this.y = -50;

    const pulse = Math.sin(time * 0.003 + this.wobble) * 0.5 + 0.5;
    this.size = this.originalSize * (1 + pulse * 0.5);
    this.opacity = this.originalOpacity * (0.8 + pulse * 0.2);
    this.life += 1;

    if (this.life >= this.maxLife) this.reset();
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.fillStyle = this.engine.cache.get(ctx, this.opacity, this.size, this.engine.rgb);
    ctx.beginPath();
    ctx.arc(0, 0, this.size * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
