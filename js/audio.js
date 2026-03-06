/* ============================================================
   audio.js — Web Audio API sound effects
   ============================================================ */

const Audio = (() => {
  let ctx = null;
  let masterGain = null;
  let enabled = true;

  function init() {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      masterGain = ctx.createGain();
      masterGain.gain.value = 0.4;
      masterGain.connect(ctx.destination);
    } catch (e) {
      enabled = false;
    }
  }

  function resume() {
    if (ctx && ctx.state === 'suspended') ctx.resume();
  }

  function noise(duration, freq1, freq2, gainVal, type = 'sine') {
    if (!ctx || !enabled) return;
    try {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.connect(g); g.connect(masterGain);
      osc.type = type;
      osc.frequency.setValueAtTime(freq1, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(freq2, ctx.currentTime + duration);
      g.gain.setValueAtTime(gainVal, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + duration);
    } catch (e) {}
  }

  function shoot() {
    noise(0.12, 880, 220, 0.18, 'square');
  }

  function enemyHit() {
    noise(0.08, 440, 180, 0.15, 'sawtooth');
  }

  function enemyDie() {
    noise(0.3, 200, 40, 0.25, 'sawtooth');
    setTimeout(() => noise(0.15, 100, 30, 0.15, 'sine'), 80);
  }

  function bigEnemyDie() {
    noise(0.5, 120, 20, 0.35, 'sawtooth');
    setTimeout(() => noise(0.3, 80, 15, 0.25, 'sine'), 100);
    setTimeout(() => noise(0.2, 60, 10, 0.2, 'square'), 200);
  }

  function playerHit() {
    noise(0.2, 300, 80, 0.3, 'square');
  }

  function playerDie() {
    noise(0.8, 200, 30, 0.4, 'sawtooth');
    setTimeout(() => noise(0.5, 100, 20, 0.3, 'sine'), 200);
    setTimeout(() => noise(0.4, 60, 10, 0.2, 'square'), 400);
  }

  function powerupPickup(positive = true) {
    if (positive) {
      noise(0.1, 660, 880, 0.2, 'sine');
      setTimeout(() => noise(0.1, 880, 1100, 0.15, 'sine'), 80);
    } else {
      noise(0.2, 330, 110, 0.2, 'sawtooth');
      setTimeout(() => noise(0.15, 200, 80, 0.15, 'sawtooth'), 100);
    }
  }

  function bombExplode() {
    noise(0.6, 150, 20, 0.5, 'sawtooth');
    setTimeout(() => noise(0.4, 80, 15, 0.35, 'square'), 50);
    setTimeout(() => noise(0.3, 50, 10, 0.25, 'sine'), 150);
  }

  function shieldHit() {
    noise(0.15, 1200, 600, 0.2, 'sine');
  }

  return { init, resume, shoot, enemyHit, enemyDie, bigEnemyDie, playerHit, playerDie, powerupPickup, bombExplode, shieldHit };
})();
