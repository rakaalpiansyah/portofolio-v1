const running = new WeakMap();

// The first screen and React share one loop so attaching the scroll handlers
// doesn't clear a stroke in progress.
export function startInk(hero, canvas) {
  if (!hero || !canvas || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (running.has(canvas)) return running.get(canvas);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let width = 1;
  let height = 1;
  let dpr = 1;
  const points = [];
  let lastTouchMs = -10000;
  let lastFrame = 0;
  let animId = null;
  let dirty = null;
  const startMs = performance.now();

  const syncSize = () => {
    width = Math.max(1, hero.clientWidth);
    height = Math.max(1, hero.clientHeight);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    dirty = null;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
  };
  syncSize();
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncSize) : null;
  if (ro) ro.observe(hero);

  const pushPoint = (x, y, life) => {
    const last = points[points.length - 1];
    if (last && Math.hypot(x - last.x, y - last.y) <= 3) return;
    points.push({ x, y, life });
    if (points.length > 36) points.shift();
  };

  const onPointerMove = (e) => {
    if (e.pointerType === 'mouse') return;
    const rect = hero.getBoundingClientRect();
    lastTouchMs = performance.now();
    pushPoint(e.clientX - rect.left, e.clientY - rect.top, 1);
  };
  hero.addEventListener('pointermove', onPointerMove, { passive: true });

  const frame = (now) => {
    animId = requestAnimationFrame(frame);

    const elapsed = Math.min(50, now - lastFrame);
    lastFrame = now;
    if (now - lastTouchMs > 1800) {
      const ts = (now - startMs) / 1000;
      const idleXRatio =
        width < 768
          ? 0.5 + 0.3 * Math.sin(ts * 0.95)
          : 0.9 + 0.055 * Math.sin(ts * 0.95);
      const idleYRatio =
        width < 768
          ? 0.8 + 0.045 * Math.sin(ts * 1.65)
          : 0.44 + 0.18 * Math.sin(ts * 1.65);
      pushPoint(width * idleXRatio, height * idleYRatio, 0.78);
    }

    let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
    for (let i = points.length - 1; i >= 0; i--) {
      const point = points[i];
      point.life -= elapsed * 0.00144;
      if (point.life <= 0) {
        points.splice(i, 1);
        continue;
      }
      left = Math.min(left, point.x);
      right = Math.max(right, point.x);
      top = Math.min(top, point.y);
      bottom = Math.max(bottom, point.y);
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (dirty) {
      ctx.clearRect(dirty.x, dirty.y, dirty.width, dirty.height);
      dirty = null;
    }
    if (points.length < 2) return;
    const maxW = width < 768 ? 16 : 24;
    // The curve stays inside its control points, plus round caps and antialiasing.
    const pad = maxW / 2 + 2;
    dirty = { x: left - pad, y: top - pad, width: right - left + 2 * pad, height: bottom - top + 2 * pad };
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const headLife = points[points.length - 1]?.life ?? 1;
    ctx.globalAlpha = Math.min(1, headLife * 1.25);

    for (let i = 1; i < points.length; i++) {
      const curr = points[i];
      const prev = points[i - 1];
      const next = points[i + 1];
      const life = Math.max(0, Math.min(1, curr.life));
      const p0x = i === 1 ? prev.x : (prev.x + curr.x) * 0.5;
      const p0y = i === 1 ? prev.y : (prev.y + curr.y) * 0.5;
      const p1x = !next ? curr.x : (curr.x + next.x) * 0.5;
      const p1y = !next ? curr.y : (curr.y + next.y) * 0.5;

      ctx.strokeStyle = '#D2FF00';
      ctx.lineWidth = maxW * Math.pow(life, 1.35);
      ctx.beginPath();
      ctx.moveTo(p0x, p0y);
      ctx.quadraticCurveTo(curr.x, curr.y, p1x, p1y);
      ctx.stroke();
    }
    for (let i = 1; i < points.length; i++) {
      const curr = points[i];
      const prev = points[i - 1];
      const next = points[i + 1];
      const life = Math.max(0, Math.min(1, curr.life));
      const p0x = i === 1 ? prev.x : (prev.x + curr.x) * 0.5;
      const p0y = i === 1 ? prev.y : (prev.y + curr.y) * 0.5;
      const p1x = !next ? curr.x : (curr.x + next.x) * 0.5;
      const p1y = !next ? curr.y : (curr.y + next.y) * 0.5;

      ctx.strokeStyle = '#11120E';
      ctx.lineWidth = 1.6 * Math.pow(life, 0.8);
      ctx.beginPath();
      ctx.moveTo(p0x, p0y);
      ctx.quadraticCurveTo(curr.x, curr.y, p1x, p1y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  };
  animId = requestAnimationFrame(frame);

  const stop = () => {
    running.delete(canvas);
    if (animId) cancelAnimationFrame(animId);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (ro) ro.disconnect();
    hero.removeEventListener('pointermove', onPointerMove);
  };
  running.set(canvas, stop);
  return stop;
}
