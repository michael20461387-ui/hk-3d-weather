/**
 * Lightweight Non-Blocking Weather Canvas Overlay
 * Renders subtle rain, lightning flash, soft drifting clouds, or warm sun glow
 * over the MapLibre GL 3D map without obstructing buildings or interaction.
 */

(function (global) {
  'use strict';

  class WeatherOverlay {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.mode = 'clear'; // 'clear' | 'cloudy' | 'rain' | 'storm' | 'fog'
      this.isNight = false;
      this.width = 1;
      this.height = 1;
      this.dpr = 1;

      this.drops = [];
      this.clouds = [];
      this.flash = 0;
      this.nextFlash = 3.0;

      this._initParticles();
      this.resize();
      window.addEventListener('resize', () => this.resize());

      this._last = performance.now();
      this._tick = this._tick.bind(this);
      requestAnimationFrame(this._tick);
    }

    _initParticles() {
      for (let i = 0; i < 150; i++) {
        this.drops.push({
          x: Math.random(),
          y: Math.random(),
          speed: 0.65 + Math.random() * 0.55,
          len: 14 + Math.random() * 14,
          alpha: 0.16 + Math.random() * 0.24
        });
      }
      for (let i = 0; i < 8; i++) {
        this.clouds.push({
          x: Math.random(),
          y: 0.04 + Math.random() * 0.28,
          rx: 140 + Math.random() * 160,
          ry: 38 + Math.random() * 34,
          speed: 0.008 + Math.random() * 0.012,
          alpha: 0.07 + Math.random() * 0.07
        });
      }
    }

    setMode(mode) {
      this.mode = mode || 'clear';
    }

    setNight(isNight) {
      this.isNight = Boolean(isNight);
    }

    resize() {
      const parent = this.canvas.parentElement;
      const w = parent ? parent.clientWidth : window.innerWidth;
      const h = parent ? parent.clientHeight : window.innerHeight;
      this.width = Math.max(1, w);
      this.height = Math.max(1, h);
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
    }

    _tick(now) {
      const dt = Math.min(0.05, (now - this._last) * 0.001);
      this._last = now;

      const ctx = this.ctx;
      ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      ctx.clearRect(0, 0, this.width, this.height);

      if (this.mode === 'clear' && !this.isNight) {
        // Subtle warm upper-left sunlight shimmer
        const g = ctx.createRadialGradient(this.width * 0.14, this.height * 0.06, 10, this.width * 0.14, this.height * 0.06, Math.max(this.width, this.height) * 0.42);
        g.addColorStop(0, 'rgba(255, 236, 179, 0.22)');
        g.addColorStop(0.45, 'rgba(255, 224, 140, 0.06)');
        g.addColorStop(1, 'rgba(255, 224, 140, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, this.width, this.height);
      }

      if (this.mode === 'cloudy' || this.mode === 'fog') {
        const mult = this.mode === 'fog' ? 1.65 : 1.0;
        const baseRgb = this.isNight ? '148, 163, 184' : '255, 255, 255';
        for (const c of this.clouds) {
          c.x += c.speed * dt;
          if (c.x > 1.25) c.x = -0.25;
          const cx = c.x * this.width;
          const cy = c.y * this.height;
          const g = ctx.createRadialGradient(cx, cy, 8, cx, cy, c.rx);
          g.addColorStop(0, `rgba(${baseRgb}, ${Math.min(0.24, c.alpha * mult)})`);
          g.addColorStop(1, `rgba(${baseRgb}, 0)`);
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.ellipse(cx, cy, c.rx, c.ry, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (this.mode === 'rain' || this.mode === 'storm') {
        const isStorm = this.mode === 'storm';
        const count = isStorm ? this.drops.length : Math.floor(this.drops.length * 0.65);
        const windDx = isStorm ? -6.5 : -3.0;
        ctx.strokeStyle = this.isNight ? 'rgba(186, 220, 255, 0.36)' : 'rgba(100, 148, 210, 0.36)';
        ctx.lineWidth = isStorm ? 1.35 : 1.1;
        ctx.beginPath();
        for (let i = 0; i < count; i++) {
          const d = this.drops[i];
          d.y += d.speed * (isStorm ? 1.35 : 1.0) * dt;
          d.x += (windDx / this.width) * 18 * dt;
          if (d.y > 1.05) {
            d.y = -0.05;
            d.x = Math.random();
          }
          if (d.x < -0.05) d.x = 1.05;
          const px = d.x * this.width;
          const py = d.y * this.height;
          ctx.moveTo(px, py);
          ctx.lineTo(px + windDx, py + d.len);
        }
        ctx.stroke();

        if (isStorm) {
          this.nextFlash -= dt;
          if (this.nextFlash <= 0) {
            this.flash = 0.24;
            this.nextFlash = 2.6 + Math.random() * 4.5;
          }
          if (this.flash > 0.005) {
            ctx.fillStyle = `rgba(219, 234, 254, ${this.flash})`;
            ctx.fillRect(0, 0, this.width, this.height);
            this.flash = Math.max(0, this.flash - dt * 1.1);
          }
        }
      }

      requestAnimationFrame(this._tick);
    }
  }

  global.WeatherOverlay = WeatherOverlay;
})(window);
