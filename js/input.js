/* ============================================================
   input.js — Mouse and touch input
   ============================================================ */

const Input = (() => {
  let canvas = null;
  let onDrag = null;
  let onTap = null;

  let dragging = false;
  let lastX = 0;

  function init(cvs, dragCb, tapCb) {
    canvas = cvs;
    onDrag = dragCb;
    onTap = tapCb;

    // Mouse
    canvas.addEventListener('mousedown', onDown);
    canvas.addEventListener('mousemove', onMove);
    canvas.addEventListener('mouseup', onUp);

    // Touch
    canvas.addEventListener('touchstart', onTouchStart, { passive: false });
    canvas.addEventListener('touchmove', onTouchMove, { passive: false });
    canvas.addEventListener('touchend', onTouchEnd);
  }

  function getCanvasX(clientX) {
    const rect = canvas.getBoundingClientRect();
    return (clientX - rect.left) * (canvas.width / rect.width);
  }
  function getCanvasY(clientY) {
    const rect = canvas.getBoundingClientRect();
    return (clientY - rect.top) * (canvas.height / rect.height);
  }

  function onDown(e) {
    dragging = true;
    lastX = getCanvasX(e.clientX);
  }
  function onMove(e) {
    if (!dragging) return;
    const x = getCanvasX(e.clientX);
    onDrag && onDrag(x, getCanvasX(e.clientX), getCanvasY(e.clientY));
    lastX = x;
  }
  function onUp(e) {
    if (!dragging) return;
    dragging = false;
    onTap && onTap(getCanvasX(e.clientX), getCanvasY(e.clientY));
  }

  function onTouchStart(e) {
    e.preventDefault();
    const t = e.touches[0];
    dragging = true;
    lastX = getCanvasX(t.clientX);
  }
  function onTouchMove(e) {
    e.preventDefault();
    if (!dragging) return;
    const t = e.touches[0];
    const x = getCanvasX(t.clientX);
    onDrag && onDrag(x, getCanvasX(t.clientX), getCanvasY(t.clientY));
    lastX = x;
  }
  function onTouchEnd(e) {
    if (!dragging) return;
    dragging = false;
    if (e.changedTouches.length > 0) {
      const t = e.changedTouches[0];
      onTap && onTap(getCanvasX(t.clientX), getCanvasY(t.clientY));
    }
  }

  function destroy() {
    if (!canvas) return;
    canvas.removeEventListener('mousedown', onDown);
    canvas.removeEventListener('mousemove', onMove);
    canvas.removeEventListener('mouseup', onUp);
    canvas.removeEventListener('touchstart', onTouchStart);
    canvas.removeEventListener('touchmove', onTouchMove);
    canvas.removeEventListener('touchend', onTouchEnd);
  }

  return { init, destroy };
})();
