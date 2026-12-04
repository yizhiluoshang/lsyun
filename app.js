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

class TextParticleField {
  static particleCache = null;
  static sizeGradientCache = new Map();

  static getParticles() {
    if (TextParticleField.particleCache) return TextParticleField.particleCache;

    const fontSize = 100;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) return [];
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

  constructor(x, y, engine) {
    this.engine = engine;
    this.x = x;
    this.y = y;
    this.rgb = engine.rgb;
    this.particles = [];
    this.age = 0;
    this.maxAge = 85;
    this.createParticles();
  }

  createParticles() {
    const source = TextParticleField.getParticles();
    const selectedCount = Math.floor(source.length * 0.65);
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
        opacity: Math.random() * 0.22 + 0.82,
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
      particle.rotation += 0.048;
      particle.scale = 1 + Math.sin(this.age * 0.12 + particle.rotation) * 0.08;
    });
  }

  draw(ctx) {
    const progress = this.age / this.maxAge;
    const fade = progress > 0.72 ? 1 - (progress - 0.72) / 0.28 : 1;

    this.particles.forEach((particle) => {
      const particleOpacity = particle.opacity * fade;
      if (particleOpacity < 0.01) return;

      const roundedSize = Math.round(particle.size * particle.scale);
      const gradientKey = `${this.rgb.r}_${this.rgb.g}_${this.rgb.b}_${roundedSize}`;
      let gradient = TextParticleField.sizeGradientCache.get(gradientKey);
      if (!gradient) {
        gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, roundedSize * 2.1);
        gradient.addColorStop(0, rgba(this.rgb, 1));
        gradient.addColorStop(0.5, rgba(this.rgb, 0.5));
        gradient.addColorStop(1, rgba(this.rgb, 0));
        TextParticleField.sizeGradientCache.set(gradientKey, gradient);
      }

      ctx.save();
      ctx.translate(particle.x, particle.y);
      ctx.rotate(particle.rotation);
      ctx.globalAlpha = particleOpacity;
      ctx.fillStyle = gradient;
      ctx.fillRect(
        -particle.size * 2.1,
        -particle.size * 2.1,
        particle.size * 4.2,
        particle.size * 4.2,
      );
      ctx.restore();
    });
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
    this.textField = new TextParticleField(x, y, engine);
    this.createSplash();
  }

  createSplash() {
    for (let i = 0; i < 9; i += 1) {
      const strength = 0.85 + Math.random() * 0.45;
      this.ripples.push(new Ripple(
        this.engine,
        this.x + (Math.random() - 0.5) * 12,
        this.y + (Math.random() - 0.5) * 12,
        strength,
        i * 2.8,
      ));
    }

    for (let i = 0; i < 38; i += 1) {
      this.particles.push(new SplashParticle(this.engine, this.x, this.y, false));
    }

    for (let i = 0; i < 6; i += 1) {
      this.particles.push(new SplashParticle(this.engine, this.x, this.y, true));
    }
  }

  update() {
    for (let i = this.ripples.length - 1; i >= 0; i -= 1) {
      if (!this.ripples[i].update()) this.ripples.splice(i, 1);
    }

    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      if (!this.particles[i].update()) this.particles.splice(i, 1);
    }

    if (this.textField) this.textField.update();

    return this.ripples.length > 0 ||
      this.particles.length > 0 ||
      (this.textField && !this.textField.isDone());
  }

  draw(ctx) {
    this.ripples.forEach((ripple) => ripple.draw(ctx));
    this.particles.forEach((particle) => {
      ctx.save();
      ctx.translate(particle.x, particle.y);
      ctx.fillStyle = this.engine.cache.get(ctx, particle.opacity, particle.size, this.engine.rgb);
      ctx.beginPath();
      ctx.arc(0, 0, particle.size * 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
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
    this.y = height + 220;
    this.width = Math.random() * 420 + 310;
    this.height = Math.random() * 310 + 210;
    this.opacity = Math.random() * 0.32 + 0.14;
    this.speed = Math.random() * 0.28 + 0.09;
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
    this.y -= this.speed;
    if (this.y + this.height < 0) this.reset();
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

    const gradient = ctx.createLinearGradient(0, -this.height, 0, 0);
    gradient.addColorStop(0, rgba(this.engine.rgb, this.opacity));
    gradient.addColorStop(1, rgba(this.engine.rgb, 0));
    ctx.fillStyle = gradient;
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
    const gradient = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.size);
    gradient.addColorStop(0, rgba(paper, this.opacity * pulse));
    gradient.addColorStop(0.5, rgba(paper, this.opacity * pulse * 0.5));
    gradient.addColorStop(1, rgba(paper, 0));
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

class SceneEngine {
  constructor(inkCanvas, backgroundCanvas) {
    this.ink = inkCanvas;
    this.background = backgroundCanvas;
    this.contextReady = false;
    this.inkCtx = this.ink.getContext('2d', { alpha: true });
    this.bgCtx = this.background.getContext('2d', { alpha: true });
    if (!this.inkCtx || !this.bgCtx) return;
    this.contextReady = true;
    this.cache = new GradientCache();
    this.themeQuery = window.matchMedia('(prefers-color-scheme: dark)');
    this.motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.onThemeChange = () => this.readTheme();
    this.onMotionChange = (event) => {
      this.reducedMotion = event.matches;
      if (this.reducedMotion) {
        this.stop();
        this.renderStatic();
      } else {
        this.start();
      }
    };
    this.readTheme();
    this.reducedMotion = this.motionQuery.matches;
    this.motionQuery.addEventListener('change', this.onMotionChange);

    this.trails = [];
    this.splashes = [];
    this.mountains = [];
    this.glowLayers = [];
    this.particles = [];

    this.pointer = {
      lastX: 0,
      lastY: 0,
      lastTime: 0,
      pressure: 0,
    };
    this.lastPointerSource = null;
    this.lastPointerTime = 0;

    this.rafId = null;
    this.resizeTimer = 0;

    this.onResize = this.onResize.bind(this);
    this.onMouseMove = this.onMouseMove.bind(this);
    this.onTouchMove = this.onTouchMove.bind(this);
    this.onMouseDown = this.onMouseDown.bind(this);
    this.onTouchStart = this.onTouchStart.bind(this);
    this.onWindowBlur = this.onWindowBlur.bind(this);
    this.onVisibilityChange = this.onVisibilityChange.bind(this);

    this.resize();
    window.addEventListener('resize', this.onResize);
    window.addEventListener('blur', this.onWindowBlur);
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    this.themeQuery.addEventListener('change', this.onThemeChange);
    this.initScene();
    this.bindEvents();
  }

  readTheme() {
    const styles = getComputedStyle(document.body);
    this.rgb = parseRgb(styles.getPropertyValue('--ink'));
    this.paperRgb = parseRgb(styles.getPropertyValue('--paper'));
  }

  onResize() {
    window.clearTimeout(this.resizeTimer);
    this.resizeTimer = window.setTimeout(() => this.resize(), 80);
  }

  resize() {
    const viewportWidth = Math.max(0, Math.round(window.innerWidth || 0));
    const viewportHeight = Math.max(0, Math.round(window.innerHeight || 0));
    this.width = viewportWidth;
    this.height = viewportHeight;
    this.dpr = Math.min(Math.max(window.devicePixelRatio || 1, 1), 2);
    const pixelWidth = Math.max(1, Math.round(viewportWidth * this.dpr));
    const pixelHeight = Math.max(1, Math.round(viewportHeight * this.dpr));
    this.ink.width = pixelWidth;
    this.ink.height = pixelHeight;
    this.background.width = pixelWidth;
    this.background.height = pixelHeight;
    this.inkCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.bgCtx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.syncParticleCount();
  }

  syncParticleCount() {
    const desiredCount = this.particleCount();
    if (!this.particles.length) {
      this.particles = Array.from(
        { length: desiredCount },
        () => new AmbientParticle(this),
      );
      return;
    }
    if (desiredCount > this.particles.length) {
      while (this.particles.length < desiredCount) this.particles.push(new AmbientParticle(this));
    } else {
      this.particles.length = desiredCount;
    }
  }

  particleCount() {
    const { width, height } = this;
    const area = width * height;
    const cores = Number.isFinite(navigator.hardwareConcurrency) && navigator.hardwareConcurrency > 0
      ? navigator.hardwareConcurrency
      : 4;
    const memory = Number.isFinite(navigator.deviceMemory) && navigator.deviceMemory > 0
      ? navigator.deviceMemory
      : 4;
    const lowResource = cores <= 2 || memory <= 2;
    if (lowResource) return CONFIG.particleCounts.small;
    if (width < 480 || area < 400000) return CONFIG.particleCounts.small;
    if (width < 768 || area < 700000) return CONFIG.particleCounts.medium;
    if (width < 1200) return CONFIG.particleCounts.large;
    return CONFIG.particleCounts.desktop;
  }

  initScene() {
    this.mountains = Array.from({ length: 5 }, () => new Mountain(this));
    this.glowLayers = Array.from({ length: 7 }, () => new GlowLayer(this));
  }

  bindEvents() {
    this.ink.addEventListener('mousemove', this.onMouseMove);
    this.ink.addEventListener('touchmove', this.onTouchMove, { passive: false });
    this.ink.addEventListener('mousedown', this.onMouseDown);
    this.ink.addEventListener('touchstart', this.onTouchStart, { passive: false });
  }

  updatePointer(x, y) {
    const deltaX = x - this.pointer.lastX;
    const deltaY = y - this.pointer.lastY;
    this.pointer.pressure = Math.min(Math.sqrt(deltaX * deltaX + deltaY * deltaY) * 0.1, 1.1);
    const angle = Math.atan2(deltaY, deltaX);
    const now = Date.now();

    if (now - this.pointer.lastTime > 26 && this.pointer.pressure > 0.08) {
      this.trails.push(new MouseTrail(this, x, y, angle, this.pointer.pressure));
      this.pointer.lastTime = now;
    }

    this.pointer.lastX = x;
    this.pointer.lastY = y;
  }

  onMouseMove(event) {
    const rect = this.ink.getBoundingClientRect();
    this.updatePointer(event.clientX - rect.left, event.clientY - rect.top);
  }

  onTouchMove(event) {
    if (!(event.target instanceof Element)) return;
    if (event.target.closest('a, button')) return;
    const touch = event.touches && event.touches[0];
    if (!touch) return;
    event.preventDefault();
    const rect = this.ink.getBoundingClientRect();
    this.updatePointer(touch.clientX - rect.left, touch.clientY - rect.top);
  }

  addSplash(x, y, source) {
    const now = Date.now();
    if (source && this.lastPointerSource === source && now - this.lastPointerTime < CONFIG.pointerCooldown) return;
    this.lastPointerSource = source;
    this.lastPointerTime = now;
    while (this.splashes.length >= CONFIG.maxSplashes) this.splashes.shift();
    this.splashes.push(new Splash(this, x, y));
  }

  clearTransientEffects() {
    this.trails = [];
    this.splashes = [];
    this.pointer.pressure = 0;
    this.lastPointerSource = null;
    this.lastPointerTime = 0;
  }

  onWindowBlur() {
    this.clearTransientEffects();
  }

  onVisibilityChange() {
    if (document.hidden) {
      this.stop();
      this.clearTransientEffects();
    } else if (!this.reducedMotion && !this.rafId) {
      this.start();
    }
  }

  onMouseDown(event) {
    const rect = this.ink.getBoundingClientRect();
    this.addSplash(event.clientX - rect.left, event.clientY - rect.top, 'mouse');
  }

  onTouchStart(event) {
    if (!(event.target instanceof Element)) return;
    if (event.target.closest('a, button')) return;
    const touch = event.touches && event.touches[0];
    if (!touch) return;
    event.preventDefault();
    const rect = this.ink.getBoundingClientRect();
    this.addSplash(touch.clientX - rect.left, touch.clientY - rect.top, 'touch');
  }

  loop(time) {
    try {
      this.bgCtx.clearRect(0, 0, this.background.width, this.background.height);

      this.glowLayers.forEach((glow) => {
        if (!this.reducedMotion) glow.update();
        glow.draw(this.bgCtx);
      });

      this.mountains.forEach((mountain) => {
        if (!this.reducedMotion) mountain.update();
        mountain.draw(this.bgCtx);
      });

      this.inkCtx.fillStyle = rgba(this.paperRgb, 0.032);
      this.inkCtx.fillRect(0, 0, this.ink.width, this.ink.height);

      this.particles.forEach((particle) => {
        if (!this.reducedMotion) particle.update(time);
        particle.draw(this.inkCtx);
      });

      for (let i = this.trails.length - 1; i >= 0; i -= 1) {
        if (!this.trails[i].update()) this.trails.splice(i, 1);
        else this.trails[i].draw(this.inkCtx);
      }

      for (let i = this.splashes.length - 1; i >= 0; i -= 1) {
        if (!this.splashes[i].update()) this.splashes.splice(i, 1);
        else this.splashes[i].draw(this.inkCtx);
      }
    } catch (error) {
      console.error('Scene render error:', error);
    }

    this.rafId = window.requestAnimationFrame((nextTime) => this.loop(nextTime));
  }

  renderStatic() {
    this.bgCtx.clearRect(0, 0, this.background.width, this.background.height);
    this.glowLayers.forEach((glow) => glow.draw(this.bgCtx));
    this.mountains.forEach((mountain) => mountain.draw(this.bgCtx));
    this.particles.forEach((particle) => particle.draw(this.inkCtx));
  }

  start() {
    if (!this.rafId) this.rafId = window.requestAnimationFrame((time) => this.loop(time));
  }

  stop() {
    window.cancelAnimationFrame(this.rafId);
    this.rafId = null;
  }

  destroy() {
    this.stop();
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('blur', this.onWindowBlur);
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
    this.themeQuery.removeEventListener('change', this.onThemeChange);
    this.motionQuery.removeEventListener('change', this.onMotionChange);
    this.ink.removeEventListener('mousemove', this.onMouseMove);
    this.ink.removeEventListener('touchmove', this.onTouchMove);
    this.ink.removeEventListener('mousedown', this.onMouseDown);
    this.ink.removeEventListener('touchstart', this.onTouchStart);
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

  const teardown = () => {
    if (tornDown) return;
    tornDown = true;
    if (observer) observer.disconnect();
    observer = null;
    window.clearTimeout(fallbackTimer);
    timers.forEach((timer) => window.clearTimeout(timer));
    timers = [];
  };

  if (countScript) {
    countScript.addEventListener('error', markUnavailable, { once: true });
    countScript.addEventListener('abort', markUnavailable, { once: true });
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

let sceneEngine = null;

function initScene() {
  const inkCanvas = byId('ink-canvas');
  const backgroundCanvas = byId('bg-canvas');
  if (!inkCanvas || !backgroundCanvas) return null;

  const engine = new SceneEngine(inkCanvas, backgroundCanvas);
  if (!engine.contextReady) {
    inkCanvas.dataset.unavailable = 'true';
    backgroundCanvas.dataset.unavailable = 'true';
    return null;
  }

  sceneEngine = engine;
  if (engine.reducedMotion) engine.renderStatic();
  else engine.start();
  return engine;
}

function initServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  if (location.protocol === 'http:' && location.hostname !== 'localhost') return;

  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((error) => {
      console.warn('Service worker registration failed:', error);
    });
  });
}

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

  const email = decodeEmail();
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
}

function openEmailShortcutIfRequested() {
  const email = decodeEmail();
  const action = new URLSearchParams(window.location.search).get('action');
  if (action === 'email') window.location.href = `mailto:${email}`;
}

function initCopyGuard(contactLink) {
  const isAllowedTarget = (target) => {
    if (!target || !(target instanceof Element)) return false;
    if (target.tagName === 'TEXTAREA') return true;
    return Boolean(contactLink && target.closest && target.closest(contactLink));
  };

  document.addEventListener('selectstart', (event) => {
    if (!isAllowedTarget(event.target)) event.preventDefault();
  });
  document.addEventListener('copy', (event) => {
    if (!isAllowedTarget(event.target)) event.preventDefault();
  });
}

document.querySelectorAll('.ink-text').forEach((element) => {
  element.style.animationDelay = `${Math.random() * 0.5}s`;
});

initVisitCounter();
initScene();
initServiceWorker();
initOfflineStatus();
initEmailCopy();
initCopyGuard(byId('contactLink'));
openEmailShortcutIfRequested();
window.addEventListener('pagehide', () => {
  if (sceneEngine) sceneEngine.destroy();
});
