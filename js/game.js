/* ============================================================
   game.js — Main game controller
   ============================================================ */

const Game = (() => {
  // DOM
  const startScreen   = document.getElementById('start-screen');
  const gameScreen    = document.getElementById('game-screen');
  const gameoverScreen = document.getElementById('gameover-screen');
  const canvas        = document.getElementById('game-canvas');
  const ctx           = canvas.getContext('2d');

  // HUD elements
  const scoreEl    = document.getElementById('score');
  const waveEl     = document.getElementById('wave');
  const fireRateEl = document.getElementById('fire-rate');
  const livesEl    = document.getElementById('lives-display');
  const shieldBar  = document.getElementById('shield-bar');
  const bombCount  = document.getElementById('bomb-count');
  const bombSlot   = document.getElementById('bomb-slot');
  const toast      = document.getElementById('powerup-toast');

  // Game state
  let state = 'start'; // 'start' | 'playing' | 'gameover'
  let player, bullets, enemies, powerups;
  let score, wave, kills, startTime;
  let bombs, bombMode;
  let spawnTimer, powerupTimer, waveTimer;
  let lastTime, animId;
  let toastTimeout;
  let gameTime;

  // ---- RESIZE ----
  function resize() {
    const dpr = window.devicePixelRatio || 1;
    canvas.width  = canvas.clientWidth  * dpr;
    canvas.height = canvas.clientHeight * dpr;
    ctx.scale(dpr, dpr);
    if (state !== 'playing') return;
    Renderer.initStars(canvas.clientWidth, canvas.clientHeight);
  }

  window.addEventListener('resize', () => {
    resize();
    if (state === 'playing' && player) {
      player.x = clamp(player.x, player.w / 2, canvas.clientWidth - player.w / 2);
      player.targetX = player.x;
    }
  });

  // ---- SCREENS ----
  function showScreen(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(id).classList.add('active');
  }

  // ---- INIT GAME ----
  function startGame() {
    Audio.resume();
    resize();
    Renderer.initStars(canvas.clientWidth, canvas.clientHeight);
    Particles.clear();

    const W = canvas.clientWidth, H = canvas.clientHeight;
    player = new Player(W / 2, H - 90);
    bullets = [];
    enemies = [];
    powerups = [];
    score = 0;
    wave = 1;
    kills = 0;
    bombs = 0;
    bombMode = false;
    spawnTimer = 0;
    powerupTimer = 0;
    waveTimer = 0;
    gameTime = 0;
    startTime = Date.now();
    lastTime = performance.now();

    updateHUD();
    showScreen('game-screen');
    state = 'playing';

    Input.init(canvas, onDrag, onTap);
    if (animId) cancelAnimationFrame(animId);
    loop(performance.now());
  }

  // ---- LOOP ----
  function loop(now) {
    if (state !== 'playing') return;
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    gameTime += dt;

    update(dt);
    draw();

    animId = requestAnimationFrame(loop);
  }

  // ---- UPDATE ----
  function update(dt) {
    const W = canvas.clientWidth, H = canvas.clientHeight;

    Renderer.update(dt);
    Particles.update(dt);

    // Player
    player.update(dt, W);

    // Fire
    if (player.fireReady && player.alive) {
      const spread = Math.min(player.fireRate - 1, 3);
      for (let i = 0; i <= spread; i++) {
        const ox = spread === 0 ? 0 : (i / spread - 0.5) * 20;
        bullets.push(new Bullet(player.x + ox, player.y - player.h / 2));
      }
      player.resetFireTimer();
      Audio.shoot();
    }

    // Bullets
    for (let i = bullets.length - 1; i >= 0; i--) {
      bullets[i].update(dt);
      if (!bullets[i].active) bullets.splice(i, 1);
    }

    // Wave / difficulty
    waveTimer += dt;
    const waveInterval = Math.max(18, 35 - wave * 1.5);
    if (waveTimer >= waveInterval) {
      waveTimer = 0;
      wave++;
      waveEl.textContent = wave;
      showToast(`WAVE ${wave}`, '#7ee8ff', false);
    }

    // Spawn enemies
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawnEnemy(W, H);
      const base = Math.max(0.4, 1.8 - wave * 0.07);
      spawnTimer = base * (0.6 + Math.random() * 0.8);
    }

    // Spawn powerups
    powerupTimer -= dt;
    if (powerupTimer <= 0) {
      powerups.push(new Powerup(
        80 + Math.random() * (W - 160),
        -30,
        wave
      ));
      powerupTimer = 6 + Math.random() * 8;
    }

    // Update enemies
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      e.update(dt);

      // Off screen
      if (e.y - e.size > H) {
        // Reached player bottom
        player.takeDamage(e.damage);
        enemies.splice(i, 1);
        updateHUD();
        if (!player.alive) { endGame(); return; }
        continue;
      }

      // Bullet collision
      for (let j = bullets.length - 1; j >= 0; j--) {
        const b = bullets[j];
        if (!b.active) continue;
        if (circleRect(e.x, e.y, e.size * 0.85, b.x, b.y, b.w, b.h)) {
          b.active = false;
          const killed = e.hit(1);
          if (killed) {
            score += e.score;
            kills++;
            scoreEl.textContent = score;
            enemies.splice(i, 1);
          }
          break;
        }
      }
    }

    // Update powerups
    for (let i = powerups.length - 1; i >= 0; i--) {
      const p = powerups[i];
      p.update(dt, H);

      if (!p.active) { powerups.splice(i, 1); continue; }

      // Player collision
      const pb = p.bounds;
      const pl = player;
      if (rectsOverlap(pb.x, pb.y, pb.w, pb.h, pl.x - pl.w/2, pl.y - pl.h/2, pl.w, pl.h)) {
        applyPowerup(p.def);
        Particles.spawnPowerup(p.x, p.y, p.def.positive);
        powerups.splice(i, 1);
      }
    }
  }

  // ---- SPAWN ENEMY ----
  function spawnEnemy(W, H) {
    const r = Math.random();
    let type;
    const bossChance = wave >= 5 ? Math.min(0.04, (wave - 4) * 0.008) : 0;
    const largeChance = Math.min(0.22, wave * 0.025);
    const medChance = Math.min(0.35, wave * 0.04);

    if (r < bossChance) type = 'boss';
    else if (r < bossChance + largeChance) type = 'large';
    else if (r < bossChance + largeChance + medChance) type = 'medium';
    else type = 'small';

    const t = ENEMY_TYPES[type];
    const size = t.baseSize;
    enemies.push(new Enemy(
      size + Math.random() * (W - size * 2),
      -size - Math.random() * 40,
      type,
      wave
    ));
  }

  // ---- POWERUP ----
  function applyPowerup(def) {
    const gameRef = {
      player,
      get bombs() { return bombs; },
      set bombs(v) { bombs = v; },
      updateHUD
    };
    def.apply(gameRef);
    Audio.powerupPickup(def.positive);
    showToast(`${def.icon} ${def.label}`, def.color, def.positive);
    updateHUD();
  }

  // ---- BOMB ----
  function throwBomb(x, y) {
    if (bombs <= 0 || !bombMode) return;
    bombs--;
    bombMode = false;
    document.body.classList.remove('bomb-mode');
    bombSlot.classList.remove('active-bomb');

    Audio.bombExplode();
    Particles.spawnExplosion(x, y, '#ffe066', 'large');
    Particles.spawn(x, y, { count: 20, speed: 180, life: 0.8, size: 5, color: '#ffe066', glow: true });

    const bombRadius = 120;
    for (let i = enemies.length - 1; i >= 0; i--) {
      const e = enemies[i];
      const dist = Math.hypot(e.x - x, e.y - y);
      if (dist <= bombRadius + e.size) {
        const dmg = Math.ceil(4 * (1 - dist / (bombRadius + e.size)));
        const killed = e.hit(dmg);
        if (killed) { score += e.score; kills++; enemies.splice(i, 1); scoreEl.textContent = score; }
      }
    }
    updateHUD();
  }

  // ---- DRAW ----
  function draw() {
    const W = canvas.clientWidth, H = canvas.clientHeight;
    ctx.clearRect(0, 0, W, H);

    Renderer.drawBackground(ctx, W, H);
    Renderer.drawGrid(ctx, W, H, gameTime);
    Particles.draw(ctx);

    for (const b of bullets) b.draw(ctx);
    for (const e of enemies) e.draw(ctx);
    for (const p of powerups) p.draw(ctx);
    player.draw(ctx);

    // Bomb target reticle
    if (bombMode) {
      // drawn via CSS cursor
    }
  }

  // ---- HUD ----
  function updateHUD() {
    scoreEl.textContent = score;
    waveEl.textContent = wave;
    fireRateEl.textContent = player.fireRate.toFixed(1) + 'x';
    bombCount.textContent = bombs;
    shieldBar.style.width = (player.shield / player.maxShield * 100) + '%';

    // Lives
    livesEl.innerHTML = '';
    for (let i = 0; i < player.maxLives; i++) {
      const d = document.createElement('div');
      d.className = 'life-icon' + (i >= player.lives ? ' lost' : '');
      livesEl.appendChild(d);
    }
  }

  // ---- TOAST ----
  function showToast(msg, color = '#7ee8ff', positive = true) {
    clearTimeout(toastTimeout);
    toast.textContent = msg;
    toast.style.background = positive === false
      ? `rgba(255,107,107,0.15)` : `rgba(${hexToRgb(color) || '126,232,255'},0.15)`;
    toast.style.border = `1px solid ${color}66`;
    toast.style.color = color;
    toast.style.boxShadow = `0 0 20px ${color}44`;
    toast.classList.add('show');
    toastTimeout = setTimeout(() => toast.classList.remove('show'), 2000);
  }

  function hexToRgb(hex) {
    const r = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return r ? `${parseInt(r[1],16)},${parseInt(r[2],16)},${parseInt(r[3],16)}` : null;
  }

  // ---- END GAME ----
  function endGame() {
    state = 'gameover';
    cancelAnimationFrame(animId);
    Input.destroy();

    const elapsed = Math.floor((Date.now() - startTime) / 1000);
    document.getElementById('final-score').textContent = score;
    document.getElementById('final-wave').textContent = wave;
    document.getElementById('final-kills').textContent = kills;
    document.getElementById('final-time').textContent = elapsed + 's';

    setTimeout(() => showScreen('gameover-screen'), 800);
  }

  // ---- INPUT CALLBACKS ----
  function onDrag(x) {
    if (!player || !player.alive) return;
    if (bombMode) return;
    player.targetX = x;
  }

  function onTap(x, y) {
    if (!player || !player.alive) return;
    if (bombMode) {
      throwBomb(x, y);
    } else {
      player.targetX = x;
    }
  }

  // Bomb slot click
  bombSlot.addEventListener('click', () => {
    if (state !== 'playing') return;
    if (bombs <= 0) return;
    bombMode = !bombMode;
    document.body.classList.toggle('bomb-mode', bombMode);
    bombSlot.classList.toggle('active-bomb', bombMode);
    if (bombMode) showToast('💣 TAP TO THROW BOMB', '#ffe066', true);
  });

  // ---- COLLISION HELPERS ----
  function circleRect(cx, cy, cr, rx, ry, rw, rh) {
    const nx = clamp(cx, rx, rx + rw);
    const ny = clamp(cy, ry, ry + rh);
    return (cx - nx) ** 2 + (cy - ny) ** 2 < cr * cr;
  }

  function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  // ---- BUTTONS ----
  document.getElementById('btn-start').addEventListener('click', () => {
    Audio.init();
    startGame();
  });
  document.getElementById('btn-restart').addEventListener('click', () => {
    startGame();
  });
  document.getElementById('btn-menu').addEventListener('click', () => {
    state = 'menu';
    cancelAnimationFrame(animId);
    showScreen('start-screen');
  });

  // ---- INIT ----
  showScreen('start-screen');
  resize();

  return { updateHUD, showToast };
})();
