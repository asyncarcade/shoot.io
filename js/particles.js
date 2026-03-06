/* ============================================================
   particles.js — Particle effects system
   ============================================================ */

const Particles = (() => {
  const pool = [];

  function spawn(x, y, opts = {}) {
    const count = opts.count || 8;
    const color = opts.color || '#7ee8ff';
    const speed = opts.speed || 120;
    const life = opts.life || 0.6;
    const size = opts.size || 3;
    const gravity = opts.gravity !== undefined ? opts.gravity : 30;
    const spread = opts.spread !== undefined ? opts.spread : Math.PI * 2;
    const baseAngle = opts.angle !== undefined ? opts.angle : -Math.PI / 2;

    for (let i = 0; i < count; i++) {
      const angle = baseAngle - spread / 2 + Math.random() * spread;
      const spd = speed * (0.5 + Math.random() * 0.8);
      pool.push({
        x, y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        life, maxLife: life,
        size: size * (0.5 + Math.random() * 0.8),
        color,
        gravity,
        glow: opts.glow !== false,
        shape: opts.shape || 'circle',
        active: true
      });
    }
  }

  function spawnExplosion(x, y, color, size = 'medium') {
    const cfg = {
      small:  { count: 10, speed: 100, life: 0.5, size: 2.5 },
      medium: { count: 20, speed: 160, life: 0.7, size: 4 },
      large:  { count: 36, speed: 220, life: 1.0, size: 6 },
    }[size] || { count: 20, speed: 160, life: 0.7, size: 4 };

    spawn(x, y, { ...cfg, color, glow: true });
    // Sparks
    spawn(x, y, { count: Math.floor(cfg.count * 0.6), speed: cfg.speed * 1.5, life: cfg.life * 0.5, size: cfg.size * 0.5, color: '#fff', glow: false });
    // Shockwave ring (drawn separately via ring pool)
    rings.push({ x, y, r: 0, maxR: cfg.size * 12, life: 0.35, maxLife: 0.35, color });
  }

  function spawnBulletHit(x, y) {
    spawn(x, y, { count: 5, speed: 80, life: 0.25, size: 2, color: '#7ee8ff', spread: Math.PI, angle: -Math.PI / 2, glow: true });
  }

  function spawnPlayerThrust(x, y) {
    spawn(x, y, {
      count: 3, speed: 60, life: 0.35, size: 3,
      color: '#ff7eb3', spread: Math.PI * 0.4,
      angle: Math.PI / 2, glow: true, gravity: -20
    });
  }

  function spawnPowerup(x, y, positive) {
    spawn(x, y, {
      count: 14, speed: 130, life: 0.7, size: 4,
      color: positive ? '#7effa0' : '#ff6b6b',
      glow: true
    });
  }

  const rings = [];

  function update(dt) {
    for (let i = pool.length - 1; i >= 0; i--) {
      const p = pool[i];
      p.life -= dt;
      if (p.life <= 0) { pool.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += p.gravity * dt;
      p.vx *= 0.98;
    }
    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i];
      r.life -= dt;
      if (r.life <= 0) { rings.splice(i, 1); continue; }
      r.r = (1 - r.life / r.maxLife) * r.maxR;
    }
  }

  function draw(ctx) {
    // Draw rings
    for (const r of rings) {
      const alpha = (r.life / r.maxLife) * 0.5;
      ctx.save();
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Draw particles
    for (const p of pool) {
      const alpha = p.life / p.maxLife;
      ctx.save();
      ctx.globalAlpha = alpha;
      if (p.glow) {
        ctx.shadowColor = p.color;
        ctx.shadowBlur = p.size * 3;
      }
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function clear() {
    pool.length = 0;
    rings.length = 0;
  }

  return { spawn, spawnExplosion, spawnBulletHit, spawnPlayerThrust, spawnPowerup, update, draw, clear };
})();
