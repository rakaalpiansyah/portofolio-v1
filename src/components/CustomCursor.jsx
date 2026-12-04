import React, { useEffect, useRef } from 'react';

export default function CustomCursor({ activeTheme = 'light' }) {
  const dotRef = useRef(null);
  const ringRef = useRef(null);
  const badgeRef = useRef(null);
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
    let hovered = false;
    let pressed = false;
    let labelText = '';
    let animId = null;

    const prevState = {
      visible: null,
      hovered: null,
      pressed: null,
      labelText: null,
      theme: null,
    };

    const syncAppearance = () => {
      const dot = dotRef.current;
      const ring = ringRef.current;
      const badge = badgeRef.current;
      if (!dot || !ring || !badge) return;

      const theme = themeRef.current;
      if (
        prevState.visible === visible &&
        prevState.hovered === hovered &&
        prevState.pressed === pressed &&
        prevState.labelText === labelText &&
        prevState.theme === theme
      ) {
        return;
      }

      prevState.visible = visible;
      prevState.hovered = hovered;
      prevState.pressed = pressed;
      prevState.labelText = labelText;
      prevState.theme = theme;

      const accentColor =
        theme === 'accent' ? '#FFFFFF' : theme === 'dark' ? '#FF5B4D' : '#C92A1D';
      const ringBorder =
        theme === 'accent'
          ? 'rgba(255, 255, 255, 0.85)'
          : theme === 'dark'
          ? 'rgba(248, 249, 252, 0.55)'
          : 'rgba(11, 14, 26, 0.45)';

      dot.style.opacity = visible ? '1' : '0';
      dot.style.backgroundColor = accentColor;
      const dotScale = pressed ? 1.35 : 1;
      dot.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0) translate(-50%, -50%) scale(${dotScale})`;

      targetScale = pressed ? 0.9 : hovered ? 1.32 : 0.82;
      ring.style.opacity = visible ? '1' : '0';
      ring.style.borderColor = hovered || pressed ? accentColor : ringBorder;

      if (visible && labelText) {
        badge.textContent = labelText;
        badge.style.opacity = '1';
        badge.style.backgroundColor = accentColor;
        badge.style.color = theme === 'accent' ? '#C92A1D' : theme === 'dark' ? '#080A12' : '#FFFFFF';
      } else {
        badge.style.opacity = '0';
      }
    };

    syncRef.current = syncAppearance;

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

      if (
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

      const target = e.target;
      if (target && target.closest) {
        const cursorTagged = target.closest('[data-cursor]');
        const interactiveEl = target.closest('a, button, [role="button"], input, textarea');
        labelText = cursorTagged ? cursorTagged.getAttribute('data-cursor') || '' : '';
        hovered = !!interactiveEl || !!cursorTagged;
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
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('blur', onMouseLeave);
      document.removeEventListener('mouseleave', onMouseLeave);
    };
  }, []);

  return (
    <>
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
