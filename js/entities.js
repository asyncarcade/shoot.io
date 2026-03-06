/* ============================================================
   entities.js — Player, Enemy, Bullet classes
   ============================================================ */

/* ---- PLAYER ---- */
class Player {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.w = 38;
    this.h = 42;
    this.lives = 3;
    this.maxLives = 5;
    this.shield = 0;
    this.maxShield = 100;
    this.fireRate = 1;       // base multiplier
    this.fireInterval = 0.2; // seconds between shots
    this.fireTimer = 0;
    this.invincible = 0;     // invincibility frames (seconds)
    this.thrustTimer = 0;
    this.targetX = x;
    this.speed = 520;
    this.alive = true;
    this.hitFlash = 0;
  }

  update(dt, canvasW) {
    // Smooth follow
    const dx = this.targetX - this.x;
    this.x += dx * Math.min(1, 12 * dt);
    this.x = Math.max(this.w / 2, Math.min(canvasW - this.w / 2, this.x));

    this.fireTimer -= dt;
    if (this.invincible > 0) this.invincible -= dt;
    if (this.hitFlash > 0) this.hitFlash -= dt;

    this.thrustTimer += dt;

    // Thrust particles
    if (Math.abs(dx) > 2) {
      if (Math.random() < 0.6) {
        Particles.spawnPlayerThrust(this.x, this.y + this.h * 0.4);
      }
    }
  }

  get fireReady() {
    return this.fireTimer <= 0;
  }

  resetFireTimer() {
    this.fireTimer = this.fireInterval / this.fireRate;
  }

  takeDamage(amount) {
    if (this.invincible > 0) return false;
    if (this.shield > 0) {
      Audio.shieldHit();
      this.shield = Math.max(0, this.shield - amount * 40);
      Particles.spawn(this.x, this.y, { count: 8, speed: 80, life: 0.4, size: 3, color: '#a0c4ff', glow: true });
      return false;
    }
    this.lives -= 1;
    this.invincible = 1.8;
    this.hitFlash = 0.15;
    Audio.playerHit();
    Particles.spawn(this.x, this.y, { count: 16, speed: 140, life: 0.6, size: 4, color: '#ff7eb3', glow: true });
    if (this.lives <= 0) {
      this.alive = false;
      Audio.playerDie();
      Particles.spawnExplosion(this.x, this.y, '#ff7eb3', 'large');
    }
    return true;
  }

  draw(ctx) {
    if (!this.alive) return;

    const blink = this.invincible > 0 && Math.floor(this.invincible * 10) % 2 === 0;
    if (blink) return;

    ctx.save();
    ctx.translate(this.x, this.y);

    // Glow halo
    const grd = ctx.createRadialGradient(0, 0, 5, 0, 0, 34);
    grd.addColorStop(0, 'rgba(126,232,255,0.18)');
    grd.addColorStop(1, 'rgba(126,232,255,0)');
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fill();

    // Engine glow
    const pulse = 0.7 + 0.3 * Math.sin(this.thrustTimer * 8);
    ctx.shadowBlur = 18 * pulse;
    ctx.shadowColor = '#ff7eb3';
    ctx.fillStyle = '#ff7eb3';
    ctx.beginPath();
    ctx.moveTo(-9, 14);
    ctx.lineTo(9, 14);
    ctx.lineTo(6, 22 + 6 * pulse);
    ctx.lineTo(-6, 22 + 6 * pulse);
    ctx.closePath();
    ctx.fill();

    // Ship body
    ctx.shadowBlur = 12;
    ctx.shadowColor = '#7ee8ff';
    const bodyGrad = ctx.createLinearGradient(0, -this.h / 2, 0, this.h / 2);
    bodyGrad.addColorStop(0, '#e0f7ff');
    bodyGrad.addColorStop(0.5, '#7ee8ff');
    bodyGrad.addColorStop(1, '#3ab8d8');
    ctx.fillStyle = bodyGrad;

    // Main hull
    ctx.beginPath();
    ctx.moveTo(0, -this.h / 2);
    ctx.lineTo(this.w / 2, this.h / 4);
    ctx.lineTo(this.w / 3, this.h / 2);
    ctx.lineTo(-this.w / 3, this.h / 2);
    ctx.lineTo(-this.w / 2, this.h / 4);
    ctx.closePath();
    ctx.fill();

    // Wing accents
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.moveTo(0, -this.h / 2 + 4);
    ctx.lineTo(8, this.h / 4 - 6);
    ctx.lineTo(-8, this.h / 4 - 6);
    ctx.closePath();
    ctx.fill();

    // Cockpit
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.shadowColor = '#fff';
    ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.ellipse(0, -4, 5, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Hit flash
    if (this.hitFlash > 0) {
      ctx.fillStyle = `rgba(255,255,255,${this.hitFlash / 0.15 * 0.6})`;
      ctx.beginPath();
      ctx.arc(0, 0, 30, 0, Math.PI * 2);
      ctx.fill();
    }

    // Shield visual
    if (this.shield > 0) {
      ctx.strokeStyle = `rgba(160,196,255,${0.4 + 0.3 * Math.sin(Date.now() / 300)})`;
      ctx.lineWidth = 2;
      ctx.shadowColor = '#a0c4ff';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }
}

/* ---- BULLET ---- */
class Bullet {
  constructor(x, y, vy = -520) {
    this.x = x;
    this.y = y;
    this.vy = vy;
    this.w = 4;
    this.h = 14;
    this.active = true;
    this.age = 0;
  }

  update(dt) {
    this.y += this.vy * dt;
    this.age += dt;
    if (this.y < -20) this.active = false;
  }

  draw(ctx) {
    ctx.save();
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#7ee8ff';
    const g = ctx.createLinearGradient(this.x, this.y - this.h, this.x, this.y);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.4, '#7ee8ff');
    g.addColorStop(1, 'rgba(126,232,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(this.x - this.w / 2, this.y - this.h, this.w, this.h, 2);
    ctx.fill();
    ctx.restore();
  }
}

/* ---- ENEMY ---- */
const ENEMY_TYPES = {
  small: {
    baseHp: 1, baseSpeed: 130, baseSize: 16,
    color: '#ff7eb3', glowColor: '#ff7eb3',
    score: 10, damage: 1, shape: 'triangle'
  },
  medium: {
    baseHp: 3, baseSpeed: 75, baseSize: 26,
    color: '#ffaa7e', glowColor: '#ffaa7e',
    score: 25, damage: 1, shape: 'hex'
  },
  large: {
    baseHp: 8, baseSpeed: 38, baseSize: 42,
    color: '#a87eff', glowColor: '#a87eff',
    score: 60, damage: 2, shape: 'diamond'
  },
  boss: {
    baseHp: 24, baseSpeed: 22, baseSize: 64,
    color: '#ff4e7e', glowColor: '#ff4e7e',
    score: 200, damage: 3, shape: 'star'
  }
};

class Enemy {
  constructor(x, y, typeName, wave) {
    this.typeName = typeName;
    const t = ENEMY_TYPES[typeName];
    const waveScale = 1 + (wave - 1) * 0.12;
    this.x = x;
    this.y = y;
    this.size = t.baseSize * (1 + (wave - 1) * 0.04);
    this.hp = Math.ceil(t.baseHp * waveScale);
    this.maxHp = this.hp;
    this.speed = t.baseSpeed * (1 + (wave - 1) * 0.07);
    this.color = t.color;
    this.glowColor = t.glowColor;
    this.score = Math.ceil(t.score * waveScale);
    this.damage = t.damage;
    this.shape = t.shape;
    this.active = true;
    this.angle = 0;
    this.wobble = Math.random() * Math.PI * 2;
    this.wobbleSpeed = 1.5 + Math.random() * 2;
    this.wobbleAmp = typeName === 'small' ? 30 : 15;
    this.hitFlash = 0;
    this.baseX = x;
  }

  update(dt) {
    this.y += this.speed * dt;
    this.wobble += this.wobbleSpeed * dt;
    this.x = this.baseX + Math.sin(this.wobble) * this.wobbleAmp;
    this.angle += (this.typeName === 'small' ? 3 : 1) * dt;
    if (this.hitFlash > 0) this.hitFlash -= dt;
  }

  hit(dmg = 1) {
    this.hp -= dmg;
    this.hitFlash = 0.1;
    Audio.enemyHit();
    Particles.spawnBulletHit(this.x, this.y);
    if (this.hp <= 0) {
      this.active = false;
      if (this.typeName === 'boss' || this.typeName === 'large') {
        Audio.bigEnemyDie();
        Particles.spawnExplosion(this.x, this.y, this.color, this.typeName === 'boss' ? 'large' : 'medium');
      } else {
        Audio.enemyDie();
        Particles.spawnExplosion(this.x, this.y, this.color, this.typeName === 'small' ? 'small' : 'medium');
      }
      return true;
    }
    return false;
  }

  draw(ctx) {
    if (!this.active) return;
    const { x, y, size, color, shape, angle, hitFlash, hp, maxHp } = this;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);

    if (hitFlash > 0) {
      ctx.shadowBlur = 30;
      ctx.shadowColor = '#ffffff';
    } else {
      ctx.shadowBlur = 14;
      ctx.shadowColor = this.glowColor;
    }

    ctx.fillStyle = hitFlash > 0 ? '#ffffff' : color;

    // Shapes
    if (shape === 'triangle') {
      ctx.beginPath();
      ctx.moveTo(0, -size);
      ctx.lineTo(size * 0.866, size * 0.5);
      ctx.lineTo(-size * 0.866, size * 0.5);
      ctx.closePath();
      ctx.fill();
    } else if (shape === 'hex') {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        i === 0 ? ctx.moveTo(Math.cos(a) * size, Math.sin(a) * size) : ctx.lineTo(Math.cos(a) * size, Math.sin(a) * size);
      }
      ctx.closePath();
      ctx.fill();
    } else if (shape === 'diamond') {
      ctx.beginPath();
      ctx.moveTo(0, -size);
      ctx.lineTo(size * 0.7, 0);
      ctx.lineTo(0, size);
      ctx.lineTo(-size * 0.7, 0);
      ctx.closePath();
      ctx.fill();
      // inner glow
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.moveTo(0, -size * 0.5);
      ctx.lineTo(size * 0.35, 0);
      ctx.lineTo(0, size * 0.5);
      ctx.lineTo(-size * 0.35, 0);
      ctx.closePath();
      ctx.fill();
    } else if (shape === 'star') {
      const spikes = 6;
      ctx.beginPath();
      for (let i = 0; i < spikes * 2; i++) {
        const a = (i / (spikes * 2)) * Math.PI * 2;
        const r = i % 2 === 0 ? size : size * 0.5;
        i === 0 ? ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      // Core
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // HP bar (for non-small enemies)
    if (this.typeName !== 'small' && hp < maxHp) {
      const bw = size * 2.2;
      const bh = 4;
      const bx = x - bw / 2;
      const by = y + size + 6;
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.roundRect(bx, by, bw, bh, 2);
      ctx.fill();
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 6;
      ctx.roundRect(bx, by, bw * (hp / maxHp), bh, 2);
      ctx.fill();
      ctx.restore();
    }
  }

  get bounds() {
    return { x: this.x - this.size, y: this.y - this.size, w: this.size * 2, h: this.size * 2 };
  }
}
