'use strict';

const CONFIG = {
  particleText: '落殇',
  maxSplashes: 5,
};

const CONTACT_EMAIL = 'yizhiluoshang@gmail.com';

const byId = (id) => document.getElementById(id);

class GradientCache {
  constructor() {
    this.cache = new Map();
  }

  get(ctx, opacity, size) {
    const key = `${Math.round(opacity * 100)}_${Math.round(size)}`;
    if (!this.cache.has(key)) {
      const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 2);
      gradient.addColorStop(0, `rgba(0, 0, 0, ${opacity})`);
      gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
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
    ctx.fillStyle = this.engine.cache.get(ctx, this.opacity, this.size);
    ctx.beginPath();
    ctx.arc(0, 0, this.size * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

class MouseTrail {
  constructor(x, y, angle, pressure) {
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
    gradient.addColorStop(0, `rgba(0, 0, 0, ${this.opacity})`);
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.strokeStyle = gradient;
    ctx.lineWidth = this.size;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();

    ctx.shadowBlur = 3;
    this.trail.forEach((point, index) => {
      const dotSize = this.size * 0.55 * (1 - index / this.trail.length);
      const dotOpacity = this.opacity * (1 - index / this.trail.length) * 0.55;
      ctx.fillStyle = `rgba(0, 0, 0, ${dotOpacity})`;
      ctx.beginPath();
      ctx.arc(point.x, point.y, dotSize, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.shadowBlur = 0;
  }
}

class Ripple {
  constructor(x, y, strength, delay) {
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
    ctx.strokeStyle = `rgba(0, 0, 0, ${this.opacity})`;
    ctx.lineWidth = 3.2;
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.stroke();
  }
}

class TextParticleField {
  static particleCache = null;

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

  constructor(x, y) {
    this.x = x;
    this.y = y;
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

    ctx.save();
    this.particles.forEach((particle) => {
      const particleOpacity = particle.opacity * fade;
      if (particleOpacity < 0.01) return;

      const roundedSize = Math.round(particle.size * particle.scale);
      if (!this.gradientForSize) this.gradientForSize = new Map();
      if (!this.gradientForSize.has(roundedSize)) {
        const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, roundedSize * 2.1);
        gradient.addColorStop(0, 'rgba(0, 0, 0, 1)');
        gradient.addColorStop(0.5, 'rgba(0, 0, 0, 0.5)');
        gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
        this.gradientForSize.set(roundedSize, gradient);
      }

      ctx.setTransform(1, 0, 0, 1, particle.x, particle.y);
      ctx.rotate(particle.rotation);
      ctx.globalAlpha = particleOpacity;
      ctx.fillStyle = this.gradientForSize.get(roundedSize);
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
    this.textField = new TextParticleField(x, y);
    this.createSplash();
  }

  createSplash() {
    for (let i = 0; i < 9; i += 1) {
      const strength = 0.85 + Math.random() * 0.45;
      this.ripples.push(new Ripple(
        this.x + (Math.random() - 0.5) * 12,
        this.y + (Math.random() - 0.5) * 12,
        strength,
        i * 2.8,
      ));
    }

    for (let i = 0; i < 38; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const velocity = 3.2 + Math.random() * 5.2;
      const particle = new AmbientParticle(this.engine);
      particle.x = this.x;
      particle.y = this.y;
      particle.speedX = Math.cos(angle) * velocity;
      particle.speedY = Math.sin(angle) * velocity;
      particle.opacity = Math.random() * 0.75 + 0.32;
      particle.size = Math.random() * 4.2 + 2.1;
      this.particles.push(particle);
    }

    for (let i = 0; i < 6; i += 1) {
      const particle = new AmbientParticle(this.engine);
      particle.x = this.x + (Math.random() - 0.5) * 30;
      particle.y = this.y + (Math.random() - 0.5) * 20;
      particle.speedX = (Math.random() - 0.5) * 1.5;
      particle.speedY = -(1.8 + Math.random() * 2.2);
      particle.opacity = 0.6 + Math.random() * 0.35;
      particle.size = 1.8 + Math.random() * 1.6;
      this.particles.push(particle);
    }
  }

  update() {
    for (let i = this.ripples.length - 1; i >= 0; i -= 1) {
      if (!this.ripples[i].update()) this.ripples.splice(i, 1);
    }

    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const particle = this.particles[i];
      particle.x += (particle.speedX || 0) * 0.98;
      particle.y += (particle.speedY || 0) * 0.98;
      if (particle.speedY) particle.speedY *= 0.985;
      particle.opacity *= 0.975;
      if (particle.opacity < 0.04) this.particles.splice(i, 1);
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
      ctx.fillStyle = this.engine.cache.get(ctx, particle.opacity, particle.size);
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
    gradient.addColorStop(0, `rgba(0, 0, 0, ${this.opacity})`);
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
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
    const gradient = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.size);
    gradient.addColorStop(0, `rgba(255, 255, 255, ${this.opacity * pulse})`);
    gradient.addColorStop(0.5, `rgba(255, 255, 255, ${this.opacity * pulse * 0.5})`);
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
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
    this.inkCtx = this.ink.getContext('2d', { alpha: true });
    this.bgCtx = this.background.getContext('2d', { alpha: true });
    this.cache = new GradientCache();
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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
      pressure: 0,
    };

    this.rafId = null;
    this.resizeTimer = 0;

    this.onResize = this.onResize.bind(this);
    this.onMouseMove = this.onMouseMove.bind(this);
    this.onTouchMove = this.onTouchMove.bind(this);
    this.onMouseDown = this.onMouseDown.bind(this);
    this.onTouchStart = this.onTouchStart.bind(this);

    this.resize();
    window.addEventListener('resize', this.onResize);
    this.initScene();
    this.bindEvents();
  }

  onResize() {
    window.clearTimeout(this.resizeTimer);
    this.resizeTimer = window.setTimeout(() => this.resize(), 80);
  }

  resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.ink.width = this.width;
    this.ink.height = this.height;
    this.background.width = this.width;
    this.background.height = this.height;
  }

  particleCount() {
    const { width, height } = this;
    const area = width * height;
    if (width < 480 || area < 400000) return 20;
    if (width < 768 || area < 700000) return 32;
    if (width < 1200) return 48;
    return 65;
  }

  initScene() {
    this.particles = Array.from({ length: this.particleCount() }, () => new AmbientParticle(this));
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
      this.trails.push(new MouseTrail(x, y, angle, this.pointer.pressure));
      this.pointer.lastTime = now;
    }

    this.pointer.x = x;
    this.pointer.y = y;
    this.pointer.lastX = x;
    this.pointer.lastY = y;
  }

  onMouseMove(event) {
    const rect = this.ink.getBoundingClientRect();
    this.updatePointer(event.clientX - rect.left, event.clientY - rect.top);
  }

  onTouchMove(event) {
    event.preventDefault();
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
    event.preventDefault();
    const rect = this.ink.getBoundingClientRect();
    const touch = event.touches[0];
    this.addSplash(touch.clientX - rect.left, touch.clientY - rect.top);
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

      this.inkCtx.fillStyle = 'rgba(248, 249, 250, 0.032)';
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
}

class ContactPanel {
  constructor() {
    this.link = byId('contactLink');
    this.modal = byId('emailModal');
    this.emailText = byId('emailText');
    this.copyButton = byId('copyBtn');
    this.toast = byId('toast');
    this.previousFocus = null;
    this.savedButtonHtml = this.copyButton.innerHTML;

    this.open = this.open.bind(this);
    this.close = this.close.bind(this);
    this.copyEmail = this.copyEmail.bind(this);
    this.onKeyDown = this.onKeyDown.bind(this);

    this.link.addEventListener('click', (event) => {
      event.preventDefault();
      const splash = document.createElement('div');
      splash.className = 'ink-splash';
      const rect = this.link.getBoundingClientRect();
      splash.style.left = `${event.clientX - rect.left}px`;
      splash.style.top = `${event.clientY - rect.top}px`;
      this.link.appendChild(splash);
      splash.addEventListener('animationend', () => splash.remove());
      window.setTimeout(this.open, 280);
    });

    this.modal.addEventListener('click', (event) => {
      if (event.target.id === 'emailModal') this.close();
    });

    this.link.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        this.link.click();
      }
    });

    this.emailText.addEventListener('click', this.copyEmail);
    this.emailText.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        this.copyEmail();
      }
    });

    this.copyButton.addEventListener('click', this.copyEmail);
    document.addEventListener('keydown', this.onKeyDown);
  }

  open() {
    this.previousFocus = document.activeElement;
    this.focusable = [this.emailText, this.copyButton];
    this.modal.setAttribute('aria-hidden', 'false');
    this.modal.classList.add('show');
    this.copyButton.focus();
  }

  close() {
    this.modal.classList.remove('show');
    this.modal.setAttribute('aria-hidden', 'true');
    if (this.previousFocus && this.previousFocus.focus) this.previousFocus.focus();
  }

  showToast(message) {
    this.toast.textContent = message;
    this.toast.classList.add('show');
    window.setTimeout(() => this.toast.classList.remove('show'), 2200);
  }

  async copyEmail() {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(CONTACT_EMAIL)) {
      this.showToast('邮箱格式不正确');
      return;
    }

    const markCopied = () => {
      if (navigator.vibrate) navigator.vibrate(45);

      this.emailText.style.transition = 'all 0.2s ease';
      this.emailText.style.background = 'rgba(0, 0, 0, 0.1)';
      this.emailText.style.transform = 'scale(1.015)';
      window.setTimeout(() => {
        this.emailText.style.background = '';
        this.emailText.style.transform = '';
      }, 900);

      this.copyButton.style.transition = 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)';
      this.copyButton.style.background = '#111';
      this.copyButton.style.color = '#fff';
      this.copyButton.style.borderColor = '#111';
      this.copyButton.style.transform = 'scale(0.985)';
      this.copyButton.innerHTML = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <polyline points="20 6 9 17 4 12"></polyline>
        </svg>
        <span>已复制到剪贴板</span>`;
      this.copyButton.disabled = true;
      window.setTimeout(() => {
        if (this.copyButton) this.copyButton.style.opacity = '0.88';
      }, 650);

      window.setTimeout(() => {
        this.close();
        this.copyButton.innerHTML = this.savedButtonHtml;
        this.copyButton.style.background = '';
        this.copyButton.style.color = '';
        this.copyButton.style.borderColor = '';
        this.copyButton.style.transform = '';
        this.copyButton.style.opacity = '';
        this.copyButton.disabled = false;
      }, 1400);
    };

    const fallbackCopy = () => {
      const input = document.createElement('input');
      input.value = CONTACT_EMAIL;
      input.style.position = 'fixed';
      input.style.left = '-9999px';
      input.style.opacity = '0';
      document.body.appendChild(input);
      input.select();
      const copied = document.execCommand('copy');
      document.body.removeChild(input);
      if (copied) markCopied();
      else this.showToast('自动复制失败，请长按邮箱地址手动复制');
    };

    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(CONTACT_EMAIL);
        markCopied();
      } catch {
        fallbackCopy();
      }
    } else {
      fallbackCopy();
    }
  }

  onKeyDown(event) {
    if (!this.modal.classList.contains('show')) return;

    if (event.key === 'Escape') {
      event.preventDefault();
      this.close();
      return;
    }

    if (event.key === 'Tab' && this.focusable?.length) {
      event.preventDefault();
      const currentIndex = this.focusable.indexOf(document.activeElement);
      const nextIndex = event.shiftKey
        ? (currentIndex - 1 + this.focusable.length) % this.focusable.length
        : (currentIndex + 1) % this.focusable.length;
      this.focusable[nextIndex].focus();
      return;
    }

    if (event.key === 'Enter') {
      event.preventDefault();
      this.copyEmail();
    }
  }
}

function syncVisitCounter() {
  const counter = byId('vercount_value_site_pv');
  if (!counter) return;
  const value = counter.textContent.trim() || '0';
  counter.dataset.text = value;
  counter.style.animation = 'none';
  void counter.offsetWidth;
  counter.style.animation = '';
}

function initVisitCounter() {
  const counter = byId('vercount_value_site_pv');
  if (!counter) return;
  new MutationObserver(syncVisitCounter).observe(counter, {
    characterData: true,
    childList: true,
    subtree: true,
  });
  window.setTimeout(syncVisitCounter, 800);
  window.setTimeout(syncVisitCounter, 2000);
}

function initScene() {
  const engine = new SceneEngine(byId('ink-canvas'), byId('bg-canvas'));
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

function initGreeting() {
  const greeting = byId('greeting');
  if (!greeting) return;

  const hour = new Date().getHours();
  const greetings = [
    [5, '凌晨好'],
    [11, '早上好'],
    [13, '中午好'],
    [17, '下午好'],
    [23, '晚上好'],
  ];
  const label = greetings.find(([limit]) => hour <= limit)?.[1] || '晚上好';
  greeting.textContent = label;
  greeting.dataset.text = label;
}

function initServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  if (location.protocol === 'http:' && location.hostname !== 'localhost') return;

  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/lsyun/sw.js').catch((error) => {
      console.warn('Service worker registration failed:', error);
    });
  });
}

document.querySelectorAll('.ink-text').forEach((element) => {
  element.style.animationDelay = `${Math.random() * 0.5}s`;
});

initVisitCounter();
initScene();
initGreeting();
initServiceWorker();

new ContactPanel();
