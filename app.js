'use strict';

// Original luoshang-cloud particle behavior, adapted to the lsyun file layout.
const CONFIG = {
  particleText: '落殇',
  maxSplashes: 5,
  trailLength: 12,
  trailLife: 45,
  rippleCount: 9,
  splashParticles: 38,
  riseParticles: 6,
  textParticleRatio: 0.65,
  particleCounts: {
    small: 20,
    medium: 32,
    large: 48,
    desktop: 65,
  },
};

const EMAIL = 'lsyun@vip.qq.com';
const byId = (id) => document.getElementById(id);
let toastTimer = 0;

function showToast(message) {
  const toast = byId('toast');
  if (!toast) return;

  toast.textContent = message;
  toast.classList.add('show');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove('show'), 2200);
}

// Keep the original iframe protection and shortcut guards.
(function protectPage() {
  if (window.top !== window.self) {
    try {
      window.top.location = window.self.location;
    } catch {
      // The fallback page below still runs when direct navigation is blocked.
    }
    document.body.innerHTML = '<div style="display:flex;align-items:center;justify-content:center;height:100vh;font-family:serif;color:#333;text-align:center;padding:20px;background:#f8f9fa"><div><h2 style="margin-bottom:12px">落殇云 · 版权保护</h2><p>本页面禁止在 iframe 中嵌入。<br>请直接在新标签页打开原页面。</p></div></div>';
    throw new Error('Protected');
  }

  ['contextmenu', 'selectstart', 'dragstart', 'copy'].forEach((eventName) => {
    document.addEventListener(eventName, (event) => event.preventDefault());
  });

  document.addEventListener('keydown', (event) => {
    const key = event.key.toUpperCase();
    const combo = event.ctrlKey;
    const shift = event.shiftKey;
    if (key === 'F12' ||
      (combo && key === 'U') ||
      (combo && shift && ['I', 'J', 'C'].includes(key)) ||
      (combo && ['S', 'P', 'A'].includes(key)) ||
      (combo && shift && key === 'S')) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);

  let devtoolsOpen = false;
  const threshold = 180;
  const detectDevtools = () => {
    if (devtoolsOpen) return;
    if (Math.abs(window.outerWidth - window.innerWidth) > threshold ||
      Math.abs(window.outerHeight - window.innerHeight) > threshold) {
      devtoolsOpen = true;
    }
  };
  window.setTimeout(detectDevtools, 2500);
  window.setInterval(detectDevtools, 4500);
})();

(function initScene() {
  const inkCanvas = byId('ink-canvas');
  const backgroundCanvas = byId('bg-canvas');
  if (!inkCanvas || !backgroundCanvas) return;

  const inkCtx = inkCanvas.getContext('2d', { alpha: true });
  const bgCtx = backgroundCanvas.getContext('2d', { alpha: true });
  const fallback = byId('canvasFallback');
  if (!inkCtx || !bgCtx) {
    if (fallback) fallback.hidden = false;
    return;
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let resizeTimer = 0;

  function resize() {
    inkCanvas.width = window.innerWidth;
    inkCanvas.height = window.innerHeight;
    backgroundCanvas.width = window.innerWidth;
    backgroundCanvas.height = window.innerHeight;
  }

  window.addEventListener('resize', () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(resize, 80);
  });
  resize();

  const gradientCache = new Map();
  function radialGradient(ctx, opacity, size) {
    const key = `${Math.round(opacity * 100)}_${Math.round(size)}`;
    if (!gradientCache.has(key)) {
      const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 2);
      gradient.addColorStop(0, `rgba(0, 0, 0, ${opacity})`);
      gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
      gradientCache.set(key, gradient);
    }
    return gradientCache.get(key);
  }

  class AmbientParticle {
    constructor() {
      this.reset();
    }

    reset() {
      this.x = Math.random() * inkCanvas.width;
      this.y = Math.random() * inkCanvas.height;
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
      return this;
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

      if (this.x < -50) this.x = inkCanvas.width + 50;
      if (this.x > inkCanvas.width + 50) this.x = -50;
      if (this.y < -50) this.y = inkCanvas.height + 50;
      if (this.y > inkCanvas.height + 50) this.y = -50;

      const pulse = Math.sin(time * 0.003 + this.wobble) * 0.5 + 0.5;
      this.size = this.originalSize * (1 + pulse * 0.5);
      this.opacity = this.originalOpacity * (0.8 + pulse * 0.2);
      this.life += 1;
      if (this.life >= this.maxLife) this.reset();
    }

    draw(ctx) {
      ctx.save();
      ctx.translate(this.x, this.y);
      ctx.fillStyle = radialGradient(ctx, this.opacity, this.size);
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
      this.maxTrailLength = CONFIG.trailLength;
      this.life = 0;
      this.maxLife = CONFIG.trailLife;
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

      const gradient = ctx.createLinearGradient(this.trail[0].x, this.trail[0].y, tail.x, tail.y);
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

  const textParticleSource = {
    cache: null,
    fontSize: 100,
    getParticles() {
      if (this.cache) return this.cache;

      const sampleCanvas = document.createElement('canvas');
      const sampleCtx = sampleCanvas.getContext('2d');
      sampleCanvas.width = this.fontSize * 2;
      sampleCanvas.height = this.fontSize * 1.5;
      sampleCtx.font = `bold ${this.fontSize}px "楷体", "KaiTi", serif`;
      sampleCtx.fillStyle = 'black';
      sampleCtx.textBaseline = 'middle';
      sampleCtx.textAlign = 'center';
      sampleCtx.fillText(CONFIG.particleText, sampleCanvas.width / 2, sampleCanvas.height / 2);

      const image = sampleCtx.getImageData(0, 0, sampleCanvas.width, sampleCanvas.height);
      const pixels = image.data;
      this.cache = [];
      for (let y = 0; y < sampleCanvas.height; y += 4) {
        for (let x = 0; x < sampleCanvas.width; x += 4) {
          const alpha = pixels[(y * sampleCanvas.width + x) * 4 + 3];
          if (alpha > 128) {
            this.cache.push({ relativeX: x - sampleCanvas.width / 2, relativeY: y - sampleCanvas.height / 2 });
          }
        }
      }
      return this.cache;
    },
  };

  const textGradientCache = new Map();

  class TextParticleField {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.particles = [];
      this.age = 0;
      this.maxAge = 85;
      this.createParticles();
    }

    createParticles() {
      const source = textParticleSource.getParticles();
      const selectedCount = Math.floor(source.length * CONFIG.textParticleRatio);
      const selected = new Set();
      while (selected.size < selectedCount) selected.add(Math.floor(Math.random() * source.length));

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
        let gradient = textGradientCache.get(roundedSize);
        if (!gradient) {
          if (textGradientCache.size >= 64) {
            textGradientCache.delete(textGradientCache.keys().next().value);
          }
          gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, roundedSize * 2.1);
          gradient.addColorStop(0, 'rgba(0, 0, 0, 1)');
          gradient.addColorStop(0.5, 'rgba(0, 0, 0, 0.5)');
          gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
          textGradientCache.set(roundedSize, gradient);
        }

        ctx.setTransform(1, 0, 0, 1, particle.x, particle.y);
        ctx.rotate(particle.rotation);
        ctx.globalAlpha = particleOpacity;
        ctx.fillStyle = gradient;
        ctx.fillRect(-particle.size * 2.1, -particle.size * 2.1, particle.size * 4.2, particle.size * 4.2);
      });
      ctx.restore();
    }

    isDone() {
      return this.age >= this.maxAge;
    }
  }

  class SplashParticle extends AmbientParticle {
    constructor(x, y, angle, velocity, rise) {
      super();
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
      if (this.speedY) this.speedY *= 0.985;
      this.opacity *= 0.975;
      return this.opacity >= 0.04;
    }
  }

  class Splash {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.ripples = [];
      this.particles = [];
      this.textField = new TextParticleField(x, y);
      this.createSplash();
    }

    createSplash() {
      for (let i = 0; i < CONFIG.rippleCount; i += 1) {
        this.ripples.push(new Ripple(
          this.x + (Math.random() - 0.5) * 12,
          this.y + (Math.random() - 0.5) * 12,
          0.85 + Math.random() * 0.45,
          i * 2.8,
        ));
      }

      for (let i = 0; i < CONFIG.splashParticles; i += 1) {
        const angle = Math.random() * Math.PI * 2;
        const velocity = 3.2 + Math.random() * 5.2;
        this.particles.push(new SplashParticle(this.x, this.y, angle, velocity, false));
      }

      for (let i = 0; i < CONFIG.riseParticles; i += 1) {
        this.particles.push(new SplashParticle(this.x, this.y, 0, 0, true));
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
      this.particles.forEach((particle) => particle.draw(ctx));
      if (this.textField) this.textField.draw(ctx);
    }
  }

  class Mountain {
    constructor() {
      this.reset();
    }

    reset() {
      this.x = Math.random() * inkCanvas.width;
      this.y = inkCanvas.height + 220;
      this.width = Math.random() * 420 + 310;
      this.height = Math.random() * 310 + 210;
      this.opacity = Math.random() * 0.32 + 0.14;
      this.speed = Math.random() * 0.28 + 0.09;
      this.points = this.generatePoints();
      return this;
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
        ctx.quadraticCurveTo((previous.x + current.x) / 2, previous.y, current.x, current.y);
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
    constructor() {
      this.reset();
    }

    reset() {
      this.x = Math.random() * inkCanvas.width;
      this.y = Math.random() * inkCanvas.height;
      this.size = Math.random() * 420 + 310;
      this.opacity = Math.random() * 0.16 + 0.09;
      this.angle = Math.random() * Math.PI * 2;
      this.speed = Math.random() * 0.18 + 0.08;
      this.pulsePhase = Math.random() * Math.PI * 2;
      return this;
    }

    update() {
      this.x += Math.cos(this.angle) * this.speed;
      this.y += Math.sin(this.angle) * this.speed;
      if (this.x < -this.size) this.x = inkCanvas.width + this.size;
      if (this.x > inkCanvas.width + this.size) this.x = -this.size;
      if (this.y < -this.size) this.y = inkCanvas.height + this.size;
      if (this.y > inkCanvas.height + this.size) this.y = -this.size;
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

  function particleCount() {
    const { width, height } = window;
    const area = width * height;
    const counts = CONFIG.particleCounts;
    if (width < 480 || area < 400000) return counts.small;
    if (width < 768 || area < 700000) return counts.medium;
    if (width < 1200) return counts.large;
    return counts.desktop;
  }

  const particles = Array.from({ length: particleCount() }, () => new AmbientParticle());
  const mountains = Array.from({ length: 5 }, () => new Mountain());
  const glowLayers = Array.from({ length: 7 }, () => new GlowLayer());
  const trails = [];
  const splashes = [];
  const pointer = { x: 0, y: 0, lastX: 0, lastY: 0, lastTime: 0, pressure: 0 };

  function updatePointer(x, y) {
    const deltaX = x - pointer.lastX;
    const deltaY = y - pointer.lastY;
    pointer.pressure = Math.min(Math.sqrt(deltaX * deltaX + deltaY * deltaY) * 0.1, 1.1);
    const angle = Math.atan2(deltaY, deltaX);
    const now = Date.now();

    if (now - pointer.lastTime > 26 && pointer.pressure > 0.08) {
      trails.push(new MouseTrail(x, y, angle, pointer.pressure));
      pointer.lastTime = now;
    }

    pointer.x = x;
    pointer.y = y;
    pointer.lastX = x;
    pointer.lastY = y;
  }

  inkCanvas.addEventListener('mousemove', (event) => {
    const rect = inkCanvas.getBoundingClientRect();
    updatePointer(event.clientX - rect.left, event.clientY - rect.top);
  });

  inkCanvas.addEventListener('touchmove', (event) => {
    event.preventDefault();
    const rect = inkCanvas.getBoundingClientRect();
    const touch = event.touches[0];
    updatePointer(touch.clientX - rect.left, touch.clientY - rect.top);
  }, { passive: false });

  function addSplash(x, y) {
    while (splashes.length >= CONFIG.maxSplashes) splashes.shift();
    splashes.push(new Splash(x, y));
  }

  inkCanvas.addEventListener('mousedown', (event) => {
    const rect = inkCanvas.getBoundingClientRect();
    addSplash(event.clientX - rect.left, event.clientY - rect.top);
  });

  inkCanvas.addEventListener('touchstart', (event) => {
    event.preventDefault();
    const rect = inkCanvas.getBoundingClientRect();
    const touch = event.touches[0];
    addSplash(touch.clientX - rect.left, touch.clientY - rect.top);
  }, { passive: false });

  let rafId = null;
  function loop(time) {
    try {
      glowLayers.forEach((glow) => {
        if (!reducedMotion) glow.update();
        glow.draw(bgCtx);
      });

      mountains.forEach((mountain) => {
        if (!reducedMotion) mountain.update();
        mountain.draw(bgCtx);
      });

      inkCtx.fillStyle = 'rgba(248, 249, 250, 0.032)';
      inkCtx.fillRect(0, 0, inkCanvas.width, inkCanvas.height);

      particles.forEach((particle) => {
        if (!reducedMotion) particle.update(time);
        particle.draw(inkCtx);
      });

      for (let i = trails.length - 1; i >= 0; i -= 1) {
        if (!trails[i].update()) trails.splice(i, 1);
        else trails[i].draw(inkCtx);
      }

      for (let i = splashes.length - 1; i >= 0; i -= 1) {
        if (!splashes[i].update()) splashes.splice(i, 1);
        else splashes[i].draw(inkCtx);
      }
    } catch (error) {
      console.error('Scene render error:', error);
    }

    rafId = window.requestAnimationFrame((nextTime) => loop(nextTime));
  }

  function start() {
    if (!rafId) rafId = window.requestAnimationFrame((time) => loop(time));
  }

  function stop() {
    window.cancelAnimationFrame(rafId);
    rafId = null;
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else if (!reducedMotion) start();
  });

  if (reducedMotion) {
    glowLayers.forEach((glow) => glow.draw(bgCtx));
    mountains.forEach((mountain) => mountain.draw(bgCtx));
    particles.forEach((particle) => particle.draw(inkCtx));
  } else {
    start();
  }

  initEmailModal();
  initVisitCounter();
})();

function initVisitCounter() {
  const counter = byId('vercount_value_site_pv');
  if (!counter) return;

  function syncCounter() {
    const value = counter.textContent.trim() || '0';
    counter.dataset.text = value;
    counter.style.animation = 'none';
    void counter.offsetWidth;
    counter.style.animation = '';
  }

  new MutationObserver(syncCounter).observe(counter.closest('#visit-counter'), {
    characterData: true,
    childList: true,
    subtree: true,
  });
  window.setTimeout(syncCounter, 800);
  window.setTimeout(syncCounter, 2000);
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

async function copyEmail() {
  if (!isValidEmail(EMAIL)) {
    showToast('邮箱格式不正确');
    return;
  }

  if (navigator.vibrate) navigator.vibrate(45);
  const copyButton = byId('copyBtn');
  const originalButtonText = copyButton ? copyButton.innerHTML : '';

  const onCopied = () => {
    if (copyButton) {
      copyButton.style.transition = 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)';
      copyButton.style.background = '#111';
      copyButton.style.color = '#fff';
      copyButton.style.borderColor = '#111';
      copyButton.style.transform = 'scale(0.985)';
      copyButton.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" style="margin-right:8px;vertical-align:middle" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg><span>已复制到剪贴板</span>';
      copyButton.disabled = true;
      window.setTimeout(() => {
        if (copyButton) copyButton.style.opacity = '0.88';
      }, 650);
    }

    window.setTimeout(() => {
      closeEmailModal();
      if (copyButton) {
        copyButton.innerHTML = originalButtonText;
        copyButton.style.background = '';
        copyButton.style.color = '';
        copyButton.style.borderColor = '';
        copyButton.style.transform = '';
        copyButton.style.opacity = '';
        copyButton.disabled = false;
      }
    }, 1400);
  };

  const legacyCopy = () => {
    const field = document.createElement('input');
    field.value = EMAIL;
    field.style.position = 'fixed';
    field.style.left = '-9999px';
    field.style.opacity = '0';
    document.body.appendChild(field);
    field.select();
    const copied = document.execCommand('copy');
    document.body.removeChild(field);
    if (copied) onCopied();
    else showToast('自动复制失败，请长按邮箱地址手动复制');
  };

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(EMAIL).then(onCopied).catch(legacyCopy);
  } else {
    legacyCopy();
  }
}

let lastFocusedElement = null;

function openEmailModal() {
  const modal = byId('emailModal');
  if (!modal) return;
  lastFocusedElement = document.activeElement;
  modal.setAttribute('aria-hidden', 'false');
  modal.classList.add('show');
  byId('copyBtn')?.focus();
}

function closeEmailModal() {
  const modal = byId('emailModal');
  if (!modal) return;
  modal.classList.remove('show');
  modal.setAttribute('aria-hidden', 'true');
  if (lastFocusedElement && lastFocusedElement.focus) lastFocusedElement.focus();
}

function initEmailModal() {
  const link = byId('contactLink');
  const modal = byId('emailModal');
  const emailField = byId('emailText');
  const copyButton = byId('copyBtn');

  link?.addEventListener('click', (event) => {
    event.preventDefault();
    const splash = document.createElement('div');
    splash.className = 'ink-splash';
    const rect = event.target.getBoundingClientRect();
    splash.style.left = `${event.clientX - rect.left}px`;
    splash.style.top = `${event.clientY - rect.top}px`;
    event.target.appendChild(splash);
    splash.addEventListener('animationend', () => splash.remove());
    window.setTimeout(openEmailModal, 280);
  });

  emailField?.addEventListener('click', copyEmail);
  emailField?.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      copyEmail();
    }
  });
  copyButton?.addEventListener('click', copyEmail);

  modal?.addEventListener('click', (event) => {
    if (event.target.id === 'emailModal') closeEmailModal();
  });

  document.addEventListener('keydown', (event) => {
    if (!modal?.classList.contains('show')) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      closeEmailModal();
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      copyEmail();
    }
  });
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

initServiceWorker();
