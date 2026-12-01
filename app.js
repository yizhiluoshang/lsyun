'use strict';

const CONFIG = {
  particleText: '落殇',
  maxSplashes: 3,
  trailMax: 24,
  trailLength: 7,
  trailLife: 32,
  rippleCount: 5,
  splashParticles: 20,
  riseParticles: 3,
  textParticleRatio: 0.38,
  particleCounts: {
    small: 16,
    medium: 24,
    large: 34,
    desktop: 46,
  },

};

const byId = (id) => document.getElementById(id);
const EMAIL = 'lsyun@vip.qq.com';
let toastTimer = 0;

function subscribeMediaQuery(query, handler) {
  if (typeof query.addEventListener === 'function') {
    query.addEventListener('change', handler);
  } else if (typeof query.addListener === 'function') {
    query.addListener(handler);
  }
}

function showToast(message) {
  const toast = byId('toast');
  if (!toast) return;

  toast.textContent = message;
  toast.hidden = false;
  toast.classList.add('is-visible');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toast.classList.remove('is-visible');
    toast.hidden = true;
  }, 1800);
}

function parseRgb(color) {
  const value = (color || '').trim();
  if (value.startsWith('#')) {
    let hex = value.slice(1);
    if (hex.length === 3 || hex.length === 4) {
      hex = hex.split('').map((char) => char + char).join('');
    }
    if (hex.length === 8) hex = hex.slice(0, 6);
    const num = parseInt(hex, 16);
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

  get(ctx, size, rgb) {
    const key = `${rgb.r}_${rgb.g}_${rgb.b}_${Math.round(size)}`;
    let gradient = this.cache.get(key);
    if (!gradient) {
      if (this.cache.size >= this.maxEntries) {
        this.cache.delete(this.cache.keys().next().value);
      }
      gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 2);
      gradient.addColorStop(0, rgba(rgb, 1));
      gradient.addColorStop(1, rgba(rgb, 0));
      this.cache.set(key, gradient);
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
    ctx.globalAlpha = this.opacity;
    ctx.fillStyle = this.engine.cache.get(ctx, this.size, this.engine.rgb);
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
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
    this.maxTrailLength = CONFIG.trailLength;
    this.trail = Array.from({ length: this.maxTrailLength }, () => ({ x, y }));
    this.life = 0;
    this.maxLife = CONFIG.trailLife;
    this.speedX = Math.cos(angle) * pressure * 3.2;
    this.speedY = Math.sin(angle) * pressure * 3.2;
  }

  update() {
    this.life += 1;
    this.x -= this.speedX;
    this.y -= this.speedY;

    for (let i = this.trail.length - 1; i > 0; i -= 1) {
      this.trail[i].x = this.trail[i - 1].x;
      this.trail[i].y = this.trail[i - 1].y;
    }
    this.trail[0].x = this.x;
    this.trail[0].y = this.y;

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

    const color = this.engine.rgb;
    ctx.strokeStyle = rgba(color, this.opacity);
    ctx.lineWidth = this.size;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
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
  constructor(engine, x, y, angle, velocity, rise) {
    this.engine = engine;
    this.x = x;
    this.y = y;
    this.speedX = rise ? (Math.random() - 0.5) * 1.5 : Math.cos(angle) * velocity;
    this.speedY = rise ? -(1.8 + Math.random() * 2.2) : Math.sin(angle) * velocity;
    this.opacity = rise ? 0.6 + Math.random() * 0.35 : Math.random() * 0.75 + 0.32;
    this.size = rise ? 1.8 + Math.random() * 1.6 : Math.random() * 4.2 + 2.1;
  }

  update() {
    this.x += this.speedX * 0.98;
    this.y += this.speedY * 0.98;
    this.speedX *= 0.985;
    this.speedY *= 0.985;
    this.opacity *= 0.975;
    return this.opacity >= 0.04;
  }

  draw(ctx) {
    ctx.globalAlpha = this.opacity;
    ctx.fillStyle = this.engine.cache.get(ctx, this.size, this.engine.rgb);
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

class TextParticleField {
  static particleCache = null;
  static sizeGradientCache = new Map();
  static sizeGradientCacheLimit = 64;

  static getParticles() {
    if (TextParticleField.particleCache) return TextParticleField.particleCache;

    const fontSize = 100;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = fontSize * 2;
    canvas.height = fontSize * 1.5;
    ctx.font = `bold ${fontSize}px "楷体", "KaiTi", serif`;
    ctx.fillStyle = 'black';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillText(CONFIG.particleText, canvas.width / 2, canvas.height / 2);

    const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const pixels = image.data;
    const particles = [];

    for (let y = 0; y < canvas.height; y += 4) {
      for (let x = 0; x < canvas.width; x += 4) {
        const alpha = pixels[(y * canvas.width + x) * 4 + 3];
        if (alpha > 128) {
          particles.push({
            relativeX: x - canvas.width / 2,
            relativeY: y - canvas.height / 2,
          });
        }
      }
    }

    TextParticleField.particleCache = particles;
    return particles;
  }

  constructor(x, y, rgb, engine) {
    this.x = x;
    this.y = y;
    this.rgb = rgb;
    this.engine = engine;
    this.particles = [];
    this.age = 0;
    this.maxAge = 85;
    this.createParticles();
  }

  createParticles() {
    const source = TextParticleField.getParticles();
    const selectedCount = Math.floor(source.length * CONFIG.textParticleRatio);
    const selected = new Set();

    while (selected.size < selectedCount) {
      selected.add(Math.floor(Math.random() * source.length));
    }

    this.particles = Array.from(selected).map((index) => {
      const sourcePoint = source[index];
      return {
        x: this.x + sourcePoint.relativeX + (Math.random() - 0.5) * 22,
        y: this.y + sourcePoint.relativeY + (Math.random() - 0.5) * 22,
        originX: this.x + sourcePoint.relativeX,
        originY: this.y + sourcePoint.relativeY,
        size: Math.random() * 3.2 + 2.1,
        opacity: Math.min(Math.random() * 0.22 + 0.82, 1),
        speedX: (Math.random() - 0.5) * 16,
        speedY: (Math.random() - 0.5) * 16,
        rotation: Math.random() * Math.PI * 2,
        scale: 1,
      };
    });
  }

  update() {
    this.age += 1;
    const progress = this.age / this.maxAge;
    const pull = Math.min(1, (progress - 0.28) * 2.1);

    this.particles.forEach((particle) => {
      if (progress < 0.28) {
        particle.x += particle.speedX * (1 - progress * 2.1);
        particle.y += particle.speedY * (1 - progress * 2.1);
      } else {
        particle.x += (particle.originX - particle.x) * 0.19 * pull;
        particle.y += (particle.originY - particle.y) * 0.19 * pull;
      }
      particle.scale = 1 + Math.sin(this.age * 0.12 + particle.rotation) * 0.08;
    });
  }

  draw(ctx) {
    const progress = this.age / this.maxAge;
    const fade = progress > 0.72 ? 1 - (progress - 0.72) / 0.28 : 1;
    const dpr = this.engine.dpr || 1;

    ctx.save();
    this.particles.forEach((particle) => {
      const particleOpacity = particle.opacity * fade;
      if (particleOpacity < 0.01) return;

      const roundedSize = Math.round(particle.size * particle.scale);
      const gradientKey = `${this.rgb.r}_${this.rgb.g}_${this.rgb.b}_${roundedSize}`;
      let gradient = TextParticleField.sizeGradientCache.get(gradientKey);
      if (!gradient) {
        if (TextParticleField.sizeGradientCache.size >= TextParticleField.sizeGradientCacheLimit) {
          const oldestKey = TextParticleField.sizeGradientCache.keys().next().value;
          TextParticleField.sizeGradientCache.delete(oldestKey);
        }
        gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, roundedSize * 2.1);
        gradient.addColorStop(0, rgba(this.rgb, 1));
        gradient.addColorStop(0.5, rgba(this.rgb, 0.5));
        gradient.addColorStop(1, rgba(this.rgb, 0));
        TextParticleField.sizeGradientCache.set(gradientKey, gradient);
      }

      ctx.setTransform(dpr, 0, 0, dpr, particle.x * dpr, particle.y * dpr);
      ctx.globalAlpha = particleOpacity;
      ctx.fillStyle = gradient;
      ctx.fillRect(
        -particle.size * 2.1,
        -particle.size * 2.1,
        particle.size * 4.2,
        particle.size * 4.2,
      );
    });
    ctx.restore();
  }

  isDone() {
    return this.age >= this.maxAge;
  }
}

class Splash {
  constructor(engine, x, y) {
    this.engine = engine;
    this.x = x;
    this.y = y;
    this.ripples = [];
    this.particles = [];
    this.textField = new TextParticleField(x, y, engine.rgb, engine);
    this.createSplash();
  }

  createSplash() {
    for (let i = 0; i < CONFIG.rippleCount; i += 1) {
      const strength = 0.85 + Math.random() * 0.45;
      this.ripples.push(new Ripple(
        this.engine,
        this.x + (Math.random() - 0.5) * 12,
        this.y + (Math.random() - 0.5) * 12,
        strength,
        i * 2.8,
      ));
    }

    for (let i = 0; i < CONFIG.splashParticles; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const velocity = 3.2 + Math.random() * 5.2;
      this.particles.push(new SplashParticle(this.engine, this.x, this.y, angle, velocity, false));
    }

    for (let i = 0; i < CONFIG.riseParticles; i += 1) {
      this.particles.push(new SplashParticle(this.engine, this.x, this.y, 0, 0, true));
    }
  }

  update() {
    for (let i = this.ripples.length - 1; i >= 0; i -= 1) {
      if (!this.ripples[i].update()) {
        this.ripples[i] = this.ripples[this.ripples.length - 1];
        this.ripples.pop();
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      if (!this.particles[i].update()) {
        this.particles[i] = this.particles[this.particles.length - 1];
        this.particles.pop();
      }
    }

    if (this.textField) this.textField.update();

    return this.ripples.length > 0 ||
      this.particles.length > 0 ||
      (this.textField && !this.textField.isDone());
  }

  draw(ctx) {
    this.ripples.forEach((ripple) => ripple.draw(ctx));
    this.particles.forEach((particle) => particle.draw(ctx));
    if (this.textField) this.textField.draw(ctx);
  }
}

class Mountain {
  constructor(engine) {
    this.engine = engine;
    this.reset();
  }

  reset() {
    const { width, height } = this.engine;
    this.x = Math.random() * width;
    this.width = Math.random() * 420 + 310;
    this.height = Math.random() * 310 + 210;
    this.targetY = height - 24;
    this.y = this.engine.reducedMotion ? this.targetY : height + this.height;
    this.opacity = Math.random() * 0.32 + 0.14;
    this.speed = Math.random() * 0.28 + 0.09;
    this.direction = Math.random() < 0.5 ? -1 : 1;
    this.speedX = this.direction * this.speed;
    this.points = this.generatePoints();
  }

  generatePoints() {
    const points = [];
    const segments = 11;
    for (let i = 0; i <= segments; i += 1) {
      const x = (i / segments) * this.width - this.width / 2;
      const peak = Math.sin((i / segments) * Math.PI) * this.height;
      points.push({ x, y: -peak * (0.78 + Math.random() * 0.42) });
    }
    return points;
  }

  update() {
    this.x += this.speedX;
    const halfWidth = this.width / 2;
    if (this.x < -halfWidth) this.x = this.engine.width + halfWidth;
    else if (this.x > this.engine.width + halfWidth) this.x = -halfWidth;

    if (this.y > this.targetY) {
      this.y = Math.max(this.targetY, this.y - this.speed);
    }
  }

  draw(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.beginPath();
    ctx.moveTo(this.points[0].x, this.points[0].y);

    for (let i = 1; i < this.points.length; i += 1) {
      const previous = this.points[i - 1];
      const current = this.points[i];
      ctx.quadraticCurveTo(previous.x, previous.y, current.x, current.y);
    }

    ctx.lineTo(this.width / 2, 0);
    ctx.lineTo(-this.width / 2, 0);
    ctx.closePath();

    const rgb = this.engine.rgb;
    const gradientKey = `${rgb.r}_${rgb.g}_${rgb.b}_${Math.round(this.opacity * 100)}_${Math.round(this.height)}`;
    if (!this.gradient || this.gradientKey !== gradientKey) {
      this.gradient = ctx.createLinearGradient(0, -this.height, 0, 0);
      this.gradient.addColorStop(0, rgba(rgb, this.opacity));
      this.gradient.addColorStop(1, rgba(rgb, 0));
      this.gradientKey = gradientKey;
    }
    ctx.fillStyle = this.gradient;
    ctx.fill();
    ctx.restore();
  }
}

class GlowLayer {
  constructor(engine) {
    this.engine = engine;
    this.reset();
  }

  reset() {
    const { width, height } = this.engine;
    this.x = Math.random() * width;
    this.y = Math.random() * height;
    this.size = Math.random() * 420 + 310;
    this.opacity = Math.random() * 0.16 + 0.09;
    this.angle = Math.random() * Math.PI * 2;
    this.speed = Math.random() * 0.18 + 0.08;
    this.pulsePhase = Math.random() * Math.PI * 2;
  }

  update() {
    this.x += Math.cos(this.angle) * this.speed;
    this.y += Math.sin(this.angle) * this.speed;

    if (this.x < -this.size) this.x = this.engine.width + this.size;
    if (this.x > this.engine.width + this.size) this.x = -this.size;
    if (this.y < -this.size) this.y = this.engine.height + this.size;
    if (this.y > this.engine.height + this.size) this.y = -this.size;

    this.pulsePhase += 0.008;
  }

  draw(ctx) {
    const pulse = Math.sin(this.pulsePhase) * 0.25 + 0.75;
    const paper = this.engine.paperRgb;
    const paperKey = `${paper.r}_${paper.g}_${paper.b}`;
    if (!this.gradient || this.paperKey !== paperKey || this.gradientSize !== this.size) {
      this.gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, this.size);
      this.gradient.addColorStop(0, rgba(paper, 1));
      this.gradient.addColorStop(0.5, rgba(paper, 0.5));
      this.gradient.addColorStop(1, rgba(paper, 0));
      this.paperKey = paperKey;
      this.gradientSize = this.size;
    }
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.globalAlpha = this.opacity * pulse;
    ctx.fillStyle = this.gradient;
    ctx.beginPath();
    ctx.arc(0, 0, this.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

class SceneEngine {
  constructor(inkCanvas, backgroundCanvas) {
    this.ink = inkCanvas;
    this.background = backgroundCanvas;
    this.inkCtx = this.ink.getContext('2d', { alpha: true });
    this.bgCtx = this.background.getContext('2d', { alpha: false });
    this.cache = new GradientCache();
    this.themeQuery = window.matchMedia('(prefers-color-scheme: dark)');
    this.reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.reducedMotion = this.reducedMotionQuery.matches;
    this.readTheme();

    this.trails = [];
    this.splashes = [];
    this.mountains = [];
    this.glowLayers = [];
    this.particles = [];

    this.pointer = {
      x: 0,
      y: 0,
      lastX: 0,
      lastY: 0,
      lastTime: 0,
      lastTouchAt: 0,
      pressure: 0,
    };

    this.rafId = null;
    this.resizeTimer = 0;

    this.onResize = this.onResize.bind(this);
    this.onMouseMove = this.onMouseMove.bind(this);
    this.onTouchMove = this.onTouchMove.bind(this);
    this.onMouseDown = this.onMouseDown.bind(this);
    this.onTouchStart = this.onTouchStart.bind(this);
    this.onTouchEnd = this.onTouchEnd.bind(this);
    this.onThemeChange = () => this.readTheme();
    this.onReducedMotionChange = () => {
      this.reducedMotion = this.reducedMotionQuery.matches;
      if (this.reducedMotion) {
        this.stop();
        this.renderStatic();
      } else {
        this.start();
      }
    };

    this.resize();
    window.addEventListener('resize', this.onResize);
    subscribeMediaQuery(this.themeQuery, this.onThemeChange);
    subscribeMediaQuery(this.reducedMotionQuery, this.onReducedMotionChange);
    this.initScene();
    this.bindEvents();
  }

  readTheme() {
    const styles = getComputedStyle(document.body);
    this.rgb = parseRgb(styles.getPropertyValue('--ink'));
    this.paperRgb = parseRgb(styles.getPropertyValue('--paper'));
    if (this.reducedMotion && this.particles.length > 0) this.renderStatic();
  }

  onResize() {
    window.clearTimeout(this.resizeTimer);
    this.resizeTimer = window.setTimeout(() => this.resize(), 80);
  }

  resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    const maxDpr = this.width < 768 ? 1.5 : 2;
    this.dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    this.ink.width = Math.round(this.width * this.dpr);
    this.ink.height = Math.round(this.height * this.dpr);
    this.background.width = Math.round(this.width * this.dpr);
    this.background.height = Math.round(this.height * this.dpr);
    this.inkCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.bgCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.syncParticleCount();
    this.mountains.forEach((mountain) => mountain.reset());
    this.glowLayers.forEach((layer) => layer.reset());
    if (this.reducedMotion) this.renderStatic();
  }

  syncParticleCount() {
    const target = this.particleCount();
    while (this.particles.length < target) {
      this.particles.push(new AmbientParticle(this));
    }
    if (this.particles.length > target) this.particles.length = target;
  }

  particleCount() {
    const { width, height } = this;
    const area = width * height;
    const counts = CONFIG.particleCounts;
    if (width < 480 || area < 400000) return counts.small;
    if (width < 768 || area < 700000) return counts.medium;
    if (width < 1200) return counts.large;
    return counts.desktop;
  }

  initScene() {
    this.mountains = Array.from({ length: 5 }, () => new Mountain(this));
    this.glowLayers = Array.from({ length: 5 }, () => new GlowLayer(this));
  }

  bindEvents() {
    this.ink.addEventListener('mousemove', this.onMouseMove);
    this.ink.addEventListener('touchmove', this.onTouchMove, { passive: false });
    this.ink.addEventListener('mousedown', this.onMouseDown);
    this.ink.addEventListener('touchstart', this.onTouchStart, { passive: false });
    this.ink.addEventListener('touchend', this.onTouchEnd);
    this.ink.addEventListener('touchcancel', this.onTouchEnd);
  }

  updatePointer(x, y) {
    const deltaX = x - this.pointer.lastX;
    const deltaY = y - this.pointer.lastY;
    this.pointer.pressure = Math.min(Math.sqrt(deltaX * deltaX + deltaY * deltaY) * 0.1, 1.1);
    const angle = Math.atan2(deltaY, deltaX);
    const now = Date.now();

    if (now - this.pointer.lastTime > 26 && this.pointer.pressure > 0.08) {
      this.trails.push(new MouseTrail(this, x, y, angle, this.pointer.pressure));
      if (this.trails.length > CONFIG.trailMax) this.trails.shift();
      this.pointer.lastTime = now;
    }

    this.pointer.x = x;
    this.pointer.y = y;
    this.pointer.lastX = x;
    this.pointer.lastY = y;
  }

  onMouseMove(event) {
    if (Date.now() - this.pointer.lastTouchAt < 500) return;
    const rect = this.ink.getBoundingClientRect();
    this.updatePointer(event.clientX - rect.left, event.clientY - rect.top);
  }

  onTouchMove(event) {
    if (event.target.closest('a, button')) return;
    event.preventDefault();
    this.pointer.lastTouchAt = Date.now();
    const rect = this.ink.getBoundingClientRect();
    const touch = event.touches[0];
    this.updatePointer(touch.clientX - rect.left, touch.clientY - rect.top);
  }

  addSplash(x, y) {
    while (this.splashes.length >= CONFIG.maxSplashes) this.splashes.shift();
    this.splashes.push(new Splash(this, x, y));
  }

  onMouseDown(event) {
    const rect = this.ink.getBoundingClientRect();
    this.addSplash(event.clientX - rect.left, event.clientY - rect.top);
  }

  onTouchStart(event) {
    if (event.target.closest('a, button')) return;
    event.preventDefault();
    this.pointer.lastTouchAt = Date.now();
    const rect = this.ink.getBoundingClientRect();
    const touch = event.touches[0];
    this.addSplash(touch.clientX - rect.left, touch.clientY - rect.top);
  }

  onTouchEnd() {
    this.pointer.pressure = 0;
    this.pointer.lastTime = 0;
  }

  loop(time) {
    try {
      this.glowLayers.forEach((glow) => {
        if (!this.reducedMotion) glow.update();
        glow.draw(this.bgCtx);
      });

      this.mountains.forEach((mountain) => {
        if (!this.reducedMotion) mountain.update();
        mountain.draw(this.bgCtx);
      });

      this.inkCtx.fillStyle = rgba(this.paperRgb, 0.032);
      this.inkCtx.fillRect(0, 0, this.width, this.height);

      this.particles.forEach((particle) => {
        if (!this.reducedMotion) particle.update(time);
        particle.draw(this.inkCtx);
      });

      for (let i = this.trails.length - 1; i >= 0; i -= 1) {
        const trail = this.trails[i];
        if (!trail.update()) {
          this.trails[i] = this.trails[this.trails.length - 1];
          this.trails.pop();
        } else {
          trail.draw(this.inkCtx);
        }
      }

      for (let i = this.splashes.length - 1; i >= 0; i -= 1) {
        const splash = this.splashes[i];
        if (!splash.update()) {
          this.splashes[i] = this.splashes[this.splashes.length - 1];
          this.splashes.pop();
        } else {
          splash.draw(this.inkCtx);
        }
      }
    } catch (error) {
      console.error('Scene render error:', error);
    }

    this.rafId = window.requestAnimationFrame((nextTime) => this.loop(nextTime));
  }

  paintBackground() {
    this.bgCtx.fillStyle = rgba(this.paperRgb, 1);
    this.bgCtx.fillRect(0, 0, this.width, this.height);
    this.glowLayers.forEach((glow) => glow.draw(this.bgCtx));
    this.mountains.forEach((mountain) => mountain.draw(this.bgCtx));
  }

  renderStatic() {
    this.paintBackground();
    this.particles.forEach((particle) => particle.draw(this.inkCtx));
  }

  start() {
    if (!this.rafId) this.rafId = window.requestAnimationFrame((time) => this.loop(time));
  }

  stop() {
    window.cancelAnimationFrame(this.rafId);
    this.rafId = null;
  }
}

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

  const markUnavailable = () => {
    if (container) container.classList.add('is-unavailable');
  };

  if (countScript) {
    countScript.addEventListener('error', markUnavailable);
    countScript.addEventListener('abort', markUnavailable);
  } else {
    markUnavailable();
  }

  if (container) {
    new MutationObserver(syncVisitCounter).observe(container, {
      characterData: true,
      childList: true,
      subtree: true,
    });
  }
  window.setTimeout(syncVisitCounter, 800);
  window.setTimeout(syncVisitCounter, 2000);
  window.setTimeout(() => {
    if (counter.textContent.trim() === '0') markUnavailable();
  }, 6000);
}

function initScene() {
  const inkCanvas = byId('ink-canvas');
  const backgroundCanvas = byId('bg-canvas');
  if (!inkCanvas || !backgroundCanvas) return null;

  const inkCtx = inkCanvas.getContext('2d', { alpha: true });
  const bgCtx = backgroundCanvas.getContext('2d', { alpha: true });
  const fallback = byId('canvasFallback');
  if (!inkCtx || !bgCtx) {
    if (fallback) fallback.hidden = false;
    return null;
  }

  const engine = new SceneEngine(inkCanvas, backgroundCanvas);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      engine.stop();
    } else if (!engine.reducedMotion) {
      engine.start();
    }
  });

  if (engine.reducedMotion) engine.renderStatic();
  else engine.start();
  return engine;
}

function initServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  if (location.protocol === 'file:' || (location.protocol === 'http:' && location.hostname !== 'localhost')) return;

  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((error) => {
      console.warn('Service worker registration failed:', error);
    });
  });
}

function preventCopy(event) {
  event.preventDefault();
}

async function copyText(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Continue with the legacy textarea fallback below.
    }
  }

  document.removeEventListener('copy', preventCopy);
  const field = document.createElement('textarea');
  field.value = text;
  field.setAttribute('readonly', '');
  field.style.position = 'fixed';
  field.style.opacity = '0';
  document.body.appendChild(field);
  field.select();

  let copied = false;
  try {
    copied = document.execCommand('copy');
  } finally {
    document.body.removeChild(field);
    document.addEventListener('copy', preventCopy);
  }
  return copied;
}

function initEmailLink() {
  const link = byId('contactLink');
  if (!link) return;

  link.addEventListener('click', async (event) => {
    event.preventDefault();
    const copied = await copyText(EMAIL);
    showToast(copied ? '邮箱已复制' : '复制失败，请手动复制');
    window.location.href = link.href;
  });
}

function initCopyGuard() {
  document.addEventListener('selectstart', (event) => event.preventDefault());
  document.addEventListener('copy', preventCopy);
}

document.querySelectorAll('.ink-text').forEach((element) => {
  element.style.animationDelay = `${Math.random() * 0.5}s`;
});

initVisitCounter();
initScene();
initServiceWorker();
initEmailLink();
initCopyGuard();
