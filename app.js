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

class MouseTrail {
  constructor(engine, x, y, angle, pressure) {
    this.engine = engine;
    this.x = x;
    this.y = y;
    this.angle = angle;
    this.size = Math.min(pressure * 11, 22);
    this.opacity = Math.min(pressure * 0.85, 0.45);
    this.trail = [{ x, y }];
    this.maxTrailLength = 12;
    this.life = 0;
    this.maxLife = 45;
    this.speedX = Math.cos(angle) * pressure * 3.2;
    this.speedY = Math.sin(angle) * pressure * 3.2;
  }

  update() {
    this.life += 1;
    this.x -= this.speedX;
    this.y -= this.speedY;
    this.trail.unshift({ x: this.x, y: this.y });
    if (this.trail.length > this.maxTrailLength) this.trail.pop();

    this.speedX *= 0.94;
    this.speedY *= 0.94;
    this.opacity *= 0.94;
    this.size *= 0.97;

    return this.life < this.maxLife && this.opacity > 0.01;
  }

  draw(ctx) {
    if (this.trail.length < 2) return;

    ctx.beginPath();
    ctx.moveTo(this.trail[0].x, this.trail[0].y);

    for (let i = 1; i < this.trail.length - 1; i += 1) {
      const midX = (this.trail[i].x + this.trail[i + 1].x) / 2;
      const midY = (this.trail[i].y + this.trail[i + 1].y) / 2;
      ctx.quadraticCurveTo(this.trail[i].x, this.trail[i].y, midX, midY);
    }

    const tail = this.trail[this.trail.length - 1];
    ctx.lineTo(tail.x, tail.y);

    const gradient = ctx.createLinearGradient(
      this.trail[0].x,
      this.trail[0].y,
      tail.x,
      tail.y,
    );
    gradient.addColorStop(0, rgba(this.engine.rgb, this.opacity));
    gradient.addColorStop(1, rgba(this.engine.rgb, 0));
    ctx.strokeStyle = gradient;
    ctx.lineWidth = this.size;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();

    this.trail.forEach((point, index) => {
      const dotSize = this.size * 0.55 * (1 - index / this.trail.length);
      const dotOpacity = this.opacity * (1 - index / this.trail.length) * 0.55;
      ctx.fillStyle = rgba(this.engine.rgb, dotOpacity);
      ctx.beginPath();
      ctx.arc(point.x, point.y, dotSize, 0, Math.PI * 2);
      ctx.fill();
    });
  }
}

class Ripple {
  constructor(engine, x, y, strength, delay) {
    this.engine = engine;
    this.x = x;
    this.y = y;
    this.radius = 1;
    this.maxRadius = 320 + strength * 110;
    this.opacity = 0.85;
    this.speed = 8.5 + strength * 3.2;
    this.delay = delay || 0;
    this.started = false;
  }

  update() {
    if (this.delay > 0) {
      this.delay -= 1;
      return true;
    }
    if (!this.started) this.started = true;

    this.radius += this.speed;
    this.opacity *= 0.965;
    return this.opacity > 0.01 && this.radius < this.maxRadius;
  }

  draw(ctx) {
    if (!this.started) return;
    ctx.beginPath();
    ctx.strokeStyle = rgba(this.engine.rgb, this.opacity);
    ctx.lineWidth = 3.2;
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.stroke();
  }
}

class SplashParticle {
  constructor(engine, x, y, rise) {
    this.engine = engine;
    this.x = x;
    this.y = y;
    const angle = Math.random() * Math.PI * 2;
    const velocity = rise ? 0 : 3.2 + Math.random() * 5.2;
    this.speedX = rise ? (Math.random() - 0.5) * 1.5 : Math.cos(angle) * velocity;
    this.speedY = rise ? -(1.8 + Math.random() * 2.2) : Math.sin(angle) * velocity;
    this.opacity = rise ? 0.6 + Math.random() * 0.35 : Math.random() * 0.75 + 0.32;
    this.size = rise ? 1.8 + Math.random() * 1.6 : Math.random() * 4.2 + 2.1;
  }

  update() {
    this.x += (this.speedX || 0) * 0.98;
    this.y += (this.speedY || 0) * 0.98;
    if (this.speedY) this.speedY *= 0.985;
    this.opacity *= 0.975;
    return this.opacity >= 0.04;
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
