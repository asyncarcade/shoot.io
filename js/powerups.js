/* ============================================================
   powerups.js — Powerup definitions and class
   ============================================================ */

const POWERUP_DEFS = [
  // Positive fire rate
  { id: 'fire_plus',   label: '+1 FIRE',    icon: '⚡', color: '#7effa0', positive: true,  weight: 18,
    apply(game) { game.player.fireRate = Math.min(game.player.fireRate + 1, 8); game.updateHUD(); } },
  { id: 'fire_times',  label: '×2 FIRE',    icon: '⚡⚡', color: '#7effa0', positive: true, weight: 10,
    apply(game) { game.player.fireRate = Math.min(game.player.fireRate * 2, 8); game.updateHUD(); } },
  // Negative fire rate
  { id: 'fire_minus',  label: '-1 FIRE',    icon: '💀', color: '#ff6b6b', positive: false, weight: 8,
    apply(game) { game.player.fireRate = Math.max(game.player.fireRate - 1, 0.5); game.updateHUD(); } },
  { id: 'fire_divide', label: '÷2 FIRE',    icon: '⚠️', color: '#ff6b6b', positive: false, weight: 6,
    apply(game) { game.player.fireRate = Math.max(game.player.fireRate / 2, 0.5); game.updateHUD(); } },
  // Shield
  { id: 'shield',      label: 'SHIELD',     icon: '🛡️', color: '#a0c4ff', positive: true,  weight: 14,
    apply(game) { game.player.shield = game.player.maxShield; game.updateHUD(); } },
  // Life
  { id: 'life',        label: '+1 LIFE',    icon: '❤️', color: '#ff7eb3', positive: true,  weight: 10,
    apply(game) {
      if (game.player.lives < game.player.maxLives) { game.player.lives++; game.updateHUD(); }
    }
  },
  // Bomb
  { id: 'bomb',        label: 'BOMB',       icon: '💣', color: '#ffe066', positive: true,  weight: 12,
    apply(game) { game.bombs = Math.min(game.bombs + 1, 5); game.updateHUD(); } },
  // Invincibility
  { id: 'invinc',      label: 'INVINCIBLE', icon: '✨', color: '#fff59d', positive: true,  weight: 5,
    apply(game) { game.player.invincible = 5; } },
];

function weightedRandom(defs) {
  const total = defs.reduce((s, d) => s + d.weight, 0);
  let r = Math.random() * total;
  for (const d of defs) { r -= d.weight; if (r <= 0) return d; }
  return defs[0];
}

class Powerup {
  constructor(x, y, wave) {
    const def = weightedRandom(POWERUP_DEFS);
    this.def = def;
    this.x = x;
    this.y = y;
    this.speed = 70 + wave * 3;
    this.size = 20;
    this.active = true;
    this.angle = 0;
    this.pulse = Math.random() * Math.PI * 2;
  }

  update(dt, canvasH) {
    this.y += this.speed * dt;
    this.angle += 1.5 * dt;
    this.pulse += 3 * dt;
    if (this.y > canvasH + 40) this.active = false;
  }

  draw(ctx) {
    const { x, y, size, def, pulse } = this;
    const glow = 0.6 + 0.4 * Math.sin(pulse);

    ctx.save();
    ctx.translate(x, y);

    // Outer ring
    ctx.shadowBlur = 16 * glow;
    ctx.shadowColor = def.color;
    ctx.strokeStyle = def.color;
    ctx.globalAlpha = 0.6 + 0.4 * glow;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, size + 4, 0, Math.PI * 2);
    ctx.stroke();

    // Background
    ctx.globalAlpha = 0.85;
    const bg = ctx.createRadialGradient(0, 0, 0, 0, 0, size);
    bg.addColorStop(0, def.color + '55');
    bg.addColorStop(1, def.color + '22');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(0, 0, size, 0, Math.PI * 2);
    ctx.fill();

    // Icon
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
    ctx.font = `${size}px serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(def.icon, 0, 1);

    ctx.restore();
  }

  get bounds() {
    return { x: this.x - this.size, y: this.y - this.size, w: this.size * 2, h: this.size * 2 };
  }
}
