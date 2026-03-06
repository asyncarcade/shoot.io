/* ============================================================
   renderer.js — Background, stars, nebula rendering
   ============================================================ */

const Renderer = (() => {
  // Star layers for parallax
  const starLayers = [
    { stars: [], speed: 15, size: [0.5, 1.2], count: 80, alpha: [0.2, 0.5] },
    { stars: [], speed: 30, size: [1.0, 2.0], count: 40, alpha: [0.4, 0.8] },
    { stars: [], speed: 55, size: [1.5, 3.0], count: 20, alpha: [0.6, 1.0] },
  ];

  let nebulaCanvas = null;
  let canvasW = 0, canvasH = 0;

  function initStars(w, h) {
    canvasW = w; canvasH = h;
    for (const layer of starLayers) {
      layer.stars = [];
      for (let i = 0; i < layer.count; i++) {
        layer.stars.push({
          x: Math.random() * w,
          y: Math.random() * h,
          size: layer.size[0] + Math.random() * (layer.size[1] - layer.size[0]),
          alpha: layer.alpha[0] + Math.random() * (layer.alpha[1] - layer.alpha[0]),
          twinkle: Math.random() * Math.PI * 2,
          twinkleSpeed: 0.5 + Math.random() * 2,
        });
      }
    }
    buildNebulaTexture(w, h);
  }

  function buildNebulaTexture(w, h) {
    nebulaCanvas = document.createElement('canvas');
    nebulaCanvas.width = w;
    nebulaCanvas.height = h;
    const nc = nebulaCanvas.getContext('2d');

    // Deep space base
    nc.fillStyle = '#050a1a';
    nc.fillRect(0, 0, w, h);

    // Nebula clouds
    const nebulas = [
      { x: w * 0.2, y: h * 0.2, r: w * 0.5, color: 'rgba(80,30,160,0.12)' },
      { x: w * 0.8, y: h * 0.6, r: w * 0.4, color: 'rgba(20,60,180,0.10)' },
      { x: w * 0.5, y: h * 0.8, r: w * 0.45, color: 'rgba(120,20,100,0.08)' },
      { x: w * 0.1, y: h * 0.7, r: w * 0.3, color: 'rgba(10,80,160,0.09)' },
    ];
    for (const n of nebulas) {
      const g = nc.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
      g.addColorStop(0, n.color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      nc.fillStyle = g;
      nc.fillRect(0, 0, w, h);
    }
  }

  function update(dt) {
    for (const layer of starLayers) {
      for (const s of layer.stars) {
        s.y += layer.speed * dt;
        s.twinkle += s.twinkleSpeed * dt;
        if (s.y > canvasH + 4) {
          s.y = -4;
          s.x = Math.random() * canvasW;
        }
      }
    }
  }

  function drawBackground(ctx, w, h) {
    // Nebula texture
    if (nebulaCanvas) {
      ctx.drawImage(nebulaCanvas, 0, 0);
    } else {
      ctx.fillStyle = '#050a1a';
      ctx.fillRect(0, 0, w, h);
    }

    // Stars
    for (const layer of starLayers) {
      for (const s of layer.stars) {
        const twinkleAlpha = s.alpha * (0.7 + 0.3 * Math.sin(s.twinkle));
        ctx.save();
        ctx.globalAlpha = twinkleAlpha;
        ctx.fillStyle = '#ffffff';
        ctx.shadowBlur = s.size > 2 ? 4 : 0;
        ctx.shadowColor = '#a0c4ff';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  function drawGrid(ctx, w, h, t) {
    ctx.save();
    ctx.strokeStyle = 'rgba(126,232,255,0.03)';
    ctx.lineWidth = 1;
    const gridSize = 60;
    const offset = (t * 15) % gridSize;
    for (let y = -gridSize + offset; y < h + gridSize; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    for (let x = 0; x < w + gridSize; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    ctx.restore();
  }

  return { initStars, update, drawBackground, drawGrid };
})();
