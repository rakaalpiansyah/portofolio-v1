import React, { useEffect, useRef } from 'react';

export default function CustomCursor({ activeTheme = 'light' }) {
  const dotRef = useRef(null);
  const ringRef = useRef(null);
  const badgeRef = useRef(null);
  const inkCanvasRef = useRef(null);
  const themeRef = useRef(activeTheme);
  const syncRef = useRef(null);
  themeRef.current = activeTheme;

  useEffect(() => {
    if (syncRef.current) {
      syncRef.current();
    }
  }, [activeTheme]);

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      window.innerWidth < 768 ||
      window.matchMedia('(pointer: coarse)').matches ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    let mouseX = -120;
    let mouseY = -120;
    let ringX = -120;
    let ringY = -120;
    let ringScale = 0.82;
    let targetScale = 0.82;
    let visible = false;
    let inHeader = false;
    let hovered = false;
    let pressed = false;
    let labelText = '';
    let animId = null;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    const inkPoints = [];

    const prevState = {
      visible: null,
      inHeader: null,
      hovered: null,
      pressed: null,
      labelText: null,
      theme: null,
    };

    const syncCanvasSize = () => {
      const canvas = inkCanvasRef.current;
      if (!canvas) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
    };
    syncCanvasSize();
    window.addEventListener('resize', syncCanvasSize, { passive: true });

    const syncAppearance = () => {
      const dot = dotRef.current;
      const ring = ringRef.current;
      const badge = badgeRef.current;
      if (!dot || !ring || !badge) return;

      const theme = themeRef.current;
      if (
        prevState.visible === visible &&
        prevState.inHeader === inHeader &&
        prevState.hovered === hovered &&
        prevState.pressed === pressed &&
        prevState.labelText === labelText &&
        prevState.theme === theme
      ) {
        return;
      }

      prevState.visible = visible;
      prevState.inHeader = inHeader;
      prevState.hovered = hovered;
      prevState.pressed = pressed;
      prevState.labelText = labelText;
      prevState.theme = theme;

      const accentColor =
        theme === 'accent' ? '#11120E' : theme === 'dark' ? '#D2FF00' : '#282B1E';
      const ringBorder =
        theme === 'accent'
          ? 'rgba(17, 18, 14, 0.72)'
          : theme === 'dark'
          ? 'rgba(210, 255, 0, 0.65)'
          : 'rgba(40, 43, 30, 0.48)';

      const showCursor = visible && !inHeader;
      dot.style.opacity = showCursor ? '1' : '0';
      dot.style.backgroundColor = accentColor;
      const dotScale = pressed ? 1.35 : 1;
      dot.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0) translate(-50%, -50%) scale(${dotScale})`;

      targetScale = pressed ? 0.9 : hovered ? 1.32 : 0.82;
      ring.style.opacity = showCursor ? '1' : '0';
      ring.style.borderColor = hovered || pressed ? accentColor : ringBorder;

      if (showCursor && labelText) {
        badge.textContent = labelText;
        badge.style.opacity = '1';
        badge.style.backgroundColor = theme === 'accent' ? '#11120E' : '#D2FF00';
        badge.style.color = theme === 'accent' ? '#D2FF00' : '#11120E';
      } else {
        badge.style.opacity = '0';
      }
    };

    syncRef.current = syncAppearance;

    const renderInkTrail = () => {
      const canvas = inkCanvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      for (let i = inkPoints.length - 1; i >= 0; i--) {
        inkPoints[i].life -= 0.065;
        if (inkPoints[i].life <= 0) inkPoints.splice(i, 1);
      }

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (inkPoints.length < 2) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const isAccent = themeRef.current === 'accent';
      const headLife = inkPoints[inkPoints.length - 1]?.life ?? 1;
      ctx.globalAlpha = Math.min(1, headLife * 1.35);

      if (!isAccent) {
        // Solid opaque strokes prevent overlapping round caps from showing dark seams along curves
        for (let i = 1; i < inkPoints.length; i++) {
          const curr = inkPoints[i];
          const prev = inkPoints[i - 1];
          const next = inkPoints[i + 1];
          const life = Math.max(0, Math.min(1, curr.life));
          const p0x = i === 1 ? prev.x : (prev.x + curr.x) * 0.5;
          const p0y = i === 1 ? prev.y : (prev.y + curr.y) * 0.5;
          const p1x = !next ? curr.x : (curr.x + next.x) * 0.5;
          const p1y = !next ? curr.y : (curr.y + next.y) * 0.5;

          const w = 5 * Math.pow(life, 1.35);
          ctx.strokeStyle = '#11120E';
          ctx.lineWidth = w + Math.max(1.5, 3 * life);
          ctx.beginPath();
          ctx.moveTo(p0x, p0y);
          ctx.quadraticCurveTo(curr.x, curr.y, p1x, p1y);
          ctx.stroke();
        }
      }

      for (let i = 1; i < inkPoints.length; i++) {
        const curr = inkPoints[i];
        const prev = inkPoints[i - 1];
        const next = inkPoints[i + 1];
        const life = Math.max(0, Math.min(1, curr.life));
        const p0x = i === 1 ? prev.x : (prev.x + curr.x) * 0.5;
        const p0y = i === 1 ? prev.y : (prev.y + curr.y) * 0.5;
        const p1x = !next ? curr.x : (curr.x + next.x) * 0.5;
        const p1y = !next ? curr.y : (curr.y + next.y) * 0.5;

        const w = (isAccent ? 4 : 5) * Math.pow(life, 1.35);
        ctx.strokeStyle = isAccent ? '#11120E' : '#D2FF00';
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(p0x, p0y);
        ctx.quadraticCurveTo(curr.x, curr.y, p1x, p1y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };

    const tick = () => {
      ringX += (mouseX - ringX) * 0.22;
      ringY += (mouseY - ringY) * 0.22;
      ringScale += (targetScale - ringScale) * 0.24;

      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ringX.toFixed(2)}px, ${ringY.toFixed(
          2
        )}px, 0) translate(-50%, -50%) scale(${ringScale.toFixed(3)})`;
      }
      if (badgeRef.current) {
        badgeRef.current.style.transform = `translate3d(${(ringX + 18).toFixed(2)}px, ${(
          ringY + 18
        ).toFixed(2)}px, 0)`;
      }

      renderInkTrail();

      if (
        inkPoints.length > 0 ||
        Math.hypot(mouseX - ringX, mouseY - ringY) > 0.25 ||
        Math.abs(targetScale - ringScale) > 0.005
      ) {
        animId = requestAnimationFrame(tick);
      } else {
        animId = null;
      }
    };

    const ensureLoop = () => {
      if (!animId) {
        animId = requestAnimationFrame(tick);
      }
    };

    const onMouseMove = (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      visible = true;

      if (dotRef.current) {
        const dotScale = pressed ? 1.35 : 1;
        dotRef.current.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0) translate(-50%, -50%) scale(${dotScale})`;
      }

      const lastPt = inkPoints[inkPoints.length - 1];
      const distance = lastPt ? Math.hypot(mouseX - lastPt.x, mouseY - lastPt.y) : Infinity;
      if (distance > 100) inkPoints.length = 0;
      if (distance > 3) {
        inkPoints.push({ x: mouseX, y: mouseY, life: 1 });
        if (inkPoints.length > 34) inkPoints.shift();
      }

      const target = e.target;
      if (target && target.closest) {
        inHeader = Boolean(target.closest('header'));
        const cursorTagged = target.closest('[data-cursor]');
        const interactiveEl = target.closest('a, button, [role="button"], input, textarea');
        labelText = cursorTagged ? cursorTagged.getAttribute('data-cursor') || '' : '';
        hovered = !inHeader && (Boolean(interactiveEl) || Boolean(cursorTagged));
      } else {
        inHeader = false;
      }

      syncAppearance();
      ensureLoop();
    };

    const onPointerDown = () => {
      if (!visible) return;
      pressed = true;
      syncAppearance();
      ensureLoop();
    };

    const onPointerUp = () => {
      if (!pressed) return;
      pressed = false;
      syncAppearance();
      ensureLoop();
    };

    const onMouseLeave = () => {
      visible = false;
      inHeader = false;
      pressed = false;
      syncAppearance();
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    window.addEventListener('pointerup', onPointerUp, { passive: true });
    window.addEventListener('blur', onMouseLeave);
    document.addEventListener('mouseleave', onMouseLeave);

    return () => {
      syncRef.current = null;
      if (animId) cancelAnimationFrame(animId);
      window.removeEventListener('resize', syncCanvasSize);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('blur', onMouseLeave);
      document.removeEventListener('mouseleave', onMouseLeave);
    };
  }, []);

  return (
    <>
      <canvas
        ref={inkCanvasRef}
        className="custom-cursor !transform-none inset-0 w-full h-full"
        style={{ zIndex: 89 }}
        aria-hidden="true"
      />
      <div
        ref={dotRef}
        className="custom-cursor w-2 h-2 rounded-full opacity-0 transition-opacity duration-150"
        aria-hidden="true"
      />
      <div
        ref={ringRef}
        className="custom-cursor w-8 h-8 rounded-full border opacity-0 transition-[border-color,opacity] duration-200 ease-out"
        aria-hidden="true"
      />
      <span
        ref={badgeRef}
        className="custom-cursor px-2 py-0.5 rounded-full font-mono text-[10px] font-bold tracking-[0.08em] uppercase opacity-0 transition-opacity duration-150 shadow-sm"
        aria-hidden="true"
      />
    </>
  );
}
