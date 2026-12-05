import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * Measure resting document coordinates inside wrapperEl even when a section or inner stage
 * is currently position: fixed inside a GSAP ScrollTrigger .pin-spacer.
 */
function getPinSafeCoords(el, wrapperEl) {
  const wrapperRect = wrapperEl.getBoundingClientRect();
  const elRect = el.getBoundingClientRect();
  const pinSpacer = el.closest('.pin-spacer');

  let topInWrapper = elRect.top - wrapperRect.top;

  if (pinSpacer) {
    let cur = el;
    while (cur && cur !== pinSpacer) {
      if (window.getComputedStyle(cur).position === 'fixed') {
        const spacerRect = pinSpacer.getBoundingClientRect();
        const fixedRect = cur.getBoundingClientRect();
        topInWrapper = spacerRect.top - wrapperRect.top + (elRect.top - fixedRect.top);
        break;
      }
      cur = cur.parentElement;
    }
  }

  return {
    x: elRect.left - wrapperRect.left + elRect.width / 2,
    y: topInWrapper + elRect.height / 2,
  };
}

function hasDarkGradient(el) {
  if (!el || el.hasAttribute('data-canvas-theme')) return false;
  const bg = el.style?.background || '';
  return /#282B1E|#11120E|40,\s*43,\s*30|17,\s*18,\s*14/i.test(bg);
}

function getPinSafeDarkBounds(node, wrapperEl) {
  const wrapperRect = wrapperEl.getBoundingClientRect();
  const host = node.closest('.pin-spacer') || node;
  const hostRect = host.getBoundingClientRect();

  let top = Math.max(0, hostRect.top - wrapperRect.top);
  let bottom = top + Math.max(0, hostRect.height);

  // Extend across the dark gradient half of adjacent CurvedTransition dividers so ink stays visible
  if (!node.hasAttribute('data-thread-dark-surface')) {
    const prevEl = host.previousElementSibling;
    if (hasDarkGradient(prevEl)) {
      top = Math.max(0, top - prevEl.getBoundingClientRect().height * 0.56);
    }
    const nextEl = host.nextElementSibling;
    if (hasDarkGradient(nextEl)) {
      bottom += nextEl.getBoundingClientRect().height * 0.52;
    }
  }

  return {
    top,
    height: Math.max(0, bottom - top),
  };
}

// Monotonic cubic Beziers with vertical tangents guarantee y(len) is non-decreasing end to end
function buildThreadPath(points) {
  if (!points.length) return '';
  if (points.length === 1) {
    return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  }

  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const curr = points[i];
    const next = points[i + 1];
    const dy = next.y - curr.y;
    const c1y = curr.y + dy * 0.45;
    const c2y = next.y - dy * 0.45;

    d += ` C ${curr.x.toFixed(1)} ${c1y.toFixed(1)}, ${next.x.toFixed(1)} ${c2y.toFixed(1)}, ${next.x.toFixed(1)} ${next.y.toFixed(1)}`;
  }

  return d;
}

export default function KineticThread({ wrapperRef, activeTheme, lang }) {
  const [geometry, setGeometry] = useState({
    width: 1440,
    height: 4000,
    pathData: '',
    darkBands: [],
    lightBands: [],
  });

  const mobileRailFillRef = useRef(null);
  const darkInkPathRef = useRef(null);
  const limeInkPathRef = useRef(null);
  const tipDarkRef = useRef(null);
  const tipLimeRef = useRef(null);
  const tipRingDarkRef = useRef(null);
  const tipRingLimeRef = useRef(null);

  useEffect(() => {
    const wrapper = wrapperRef?.current;
    if (!wrapper) return;

    let rafMeasure = null;
    let resizeTimer = null;
    let lastObservedWidth = wrapper.clientWidth;
    let lastObservedHeight = wrapper.scrollHeight;

    const computeGeometry = () => {
      if (!wrapperRef.current || window.innerWidth < 768) return;

      const wrap = wrapperRef.current;
      const width = wrap.clientWidth;
      const height = wrap.scrollHeight;
      lastObservedWidth = width;
      lastObservedHeight = height;

      const anchorNodes = Array.from(wrap.querySelectorAll('[data-thread-anchor]'));
      const points = anchorNodes
        .filter((el) => el.offsetParent !== null)
        .map((el) => getPinSafeCoords(el, wrap))
        .sort((a, b) => a.y - b.y);

      const pathData = buildThreadPath(points);

      const darkNodes = Array.from(
        wrap.querySelectorAll('[data-canvas-theme="dark"], [data-thread-dark-surface="true"]')
      );
      const darkBands = darkNodes
        .map((node) => getPinSafeDarkBounds(node, wrap))
        .filter((band) => band.height > 0)
        .sort((a, b) => a.top - b.top);

      const mergedDark = [];
      for (const band of darkBands) {
        const bTop = Math.max(0, band.top);
        const bBottom = Math.min(height, band.top + band.height);
        if (bBottom <= bTop) continue;
        const prev = mergedDark[mergedDark.length - 1];
        if (prev && bTop <= prev.top + prev.height + 0.5) {
          prev.height = Math.max(prev.height, bBottom - prev.top);
        } else {
          mergedDark.push({ top: bTop, height: bBottom - bTop });
        }
      }

      const lightBands = [];
      let cursor = 0;
      for (const band of mergedDark) {
        if (band.top > cursor) {
          lightBands.push({ top: cursor, height: band.top - cursor });
        }
        cursor = Math.max(cursor, band.top + band.height);
      }
      if (cursor < height) {
        lightBands.push({ top: cursor, height: height - cursor });
      }

      setGeometry((prev) => {
        const sameBands =
          prev.darkBands.length === mergedDark.length &&
          prev.darkBands.every(
            (b, i) =>
              Math.abs(b.top - mergedDark[i].top) < 1 &&
              Math.abs(b.height - mergedDark[i].height) < 1
          );
        if (
          prev.width === width &&
          Math.abs(prev.height - height) < 1 &&
          prev.pathData === pathData &&
          sameBands
        ) {
          return prev;
        }
        return { width, height, pathData, darkBands: mergedDark, lightBands };
      });
    };

    const scheduleCompute = () => {
      if (rafMeasure) cancelAnimationFrame(rafMeasure);
      rafMeasure = requestAnimationFrame(computeGeometry);
    };

    const debouncedResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(scheduleCompute, 150);
    };

    const handleObservedResize = () => {
      const wrap = wrapperRef.current;
      if (!wrap) return;
      const nextW = wrap.clientWidth;
      const nextH = wrap.scrollHeight;
      if (nextW === lastObservedWidth && Math.abs(nextH - lastObservedHeight) <= 24) {
        return;
      }
      lastObservedWidth = nextW;
      lastObservedHeight = nextH;
      debouncedResize();
    };

    scheduleCompute();

    let resizeObserver = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(handleObservedResize);
      resizeObserver.observe(wrapper);
    }

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(scheduleCompute);
    }

    window.addEventListener('kx-theme-change', scheduleCompute);
    ScrollTrigger.addEventListener('refresh', scheduleCompute);
    window.addEventListener('resize', debouncedResize);

    return () => {
      if (rafMeasure) cancelAnimationFrame(rafMeasure);
      clearTimeout(resizeTimer);
      if (resizeObserver) resizeObserver.disconnect();
      window.removeEventListener('kx-theme-change', scheduleCompute);
      ScrollTrigger.removeEventListener('refresh', scheduleCompute);
      window.removeEventListener('resize', debouncedResize);
    };
  }, [wrapperRef, lang]);

  useEffect(() => {
    const wrapper = wrapperRef?.current;
    if (!wrapper) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isMobile = window.innerWidth < 768;

    if (isMobile) {
      const mobileSt = ScrollTrigger.create({
        trigger: wrapper,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => {
          if (mobileRailFillRef.current) {
            mobileRailFillRef.current.style.transform = `scaleY(${Math.max(0.06, self.progress)})`;
          }
        },
      });
      return () => mobileSt.kill();
    }

    const pDark = darkInkPathRef.current;
    const pLime = limeInkPathRef.current;
    if (!pDark || !pLime || !geometry.pathData) return;

    const totalLen = pDark.getTotalLength();
    if (!totalLen) return;

    if (prefersReducedMotion) {
      pDark.style.strokeDasharray = 'none';
      pDark.style.strokeDashoffset = '0';
      pLime.style.strokeDasharray = 'none';
      pLime.style.strokeDashoffset = '0';
      const endPt = pDark.getPointAtLength(totalLen);
      [tipDarkRef.current, tipLimeRef.current, tipRingDarkRef.current, tipRingLimeRef.current].forEach(
        (circle) => {
          if (circle) {
            circle.setAttribute('cx', endPt.x.toFixed(1));
            circle.setAttribute('cy', endPt.y.toFixed(1));
          }
        }
      );
      return;
    }

    const sampleCount = 320;
    const samples = [];
    for (let i = 0; i <= sampleCount; i++) {
      const l = (totalLen * i) / sampleCount;
      const pt = pDark.getPointAtLength(l);
      samples.push({ len: l, x: pt.x, y: pt.y });
    }
    const firstY = samples[0].y;
    const lastY = samples[samples.length - 1].y;

    const pointAtLen = (len) => {
      const clamped = Math.max(0, Math.min(totalLen, len));
      const exactIdx = (clamped / totalLen) * sampleCount;
      const i0 = Math.min(sampleCount, Math.floor(exactIdx));
      const i1 = Math.min(sampleCount, i0 + 1);
      const frac = exactIdx - i0;
      const p0 = samples[i0];
      const p1 = samples[i1];
      return {
        x: p0.x + (p1.x - p0.x) * frac,
        y: p0.y + (p1.y - p0.y) * frac,
      };
    };

    const updateTips = (len) => {
      const pt = pointAtLen(len);
      [tipDarkRef.current, tipLimeRef.current, tipRingDarkRef.current, tipRingLimeRef.current].forEach(
        (circle) => {
          if (circle) {
            circle.setAttribute('cx', pt.x.toFixed(1));
            circle.setAttribute('cy', pt.y.toFixed(1));
          }
        }
      );
    };

    const lenForTargetY = (targetY) => {
      if (targetY <= firstY) return 0;
      if (targetY >= lastY) return totalLen;

      let lo = 0;
      let hi = samples.length - 1;
      while (lo + 1 < hi) {
        const mid = (lo + hi) >> 1;
        if (samples[mid].y <= targetY) lo = mid;
        else hi = mid;
      }

      const a = samples[lo];
      const b = samples[hi];
      const span = b.y - a.y;
      if (span <= 0.001) return a.len;
      const frac = (targetY - a.y) / span;
      return a.len + frac * (b.len - a.len);
    };

    pDark.style.strokeDasharray = `${totalLen}`;
    pLime.style.strokeDasharray = `${totalLen}`;

    const setDrawnLen = (len) => {
      const clampedLen = Math.max(0, Math.min(totalLen, len));
      const offset = Math.max(0, totalLen - clampedLen);
      pDark.style.strokeDashoffset = `${offset}`;
      pLime.style.strokeDashoffset = `${offset}`;
      updateTips(clampedLen);
    };

    const computeTargetLen = (progress) => {
      if (window.scrollY <= 4 || progress <= 0.002) return 0;
      if (progress >= 0.992) return totalLen;
      const targetY = window.scrollY + window.innerHeight * (0.32 + 0.34 * progress);
      return lenForTargetY(targetY);
    };

    const maxScroll = Math.max(1, wrapper.scrollHeight - window.innerHeight);
    const initialProgress = Math.max(0, Math.min(1, window.scrollY / maxScroll));
    setDrawnLen(computeTargetLen(initialProgress));

    const haloProxy = { level: 0 };
    const applyHalo = () => {
      const rVal = (8 + haloProxy.level * 6).toFixed(2);
      const opVal = (0.35 + haloProxy.level * 0.5).toFixed(2);
      [tipRingDarkRef.current, tipRingLimeRef.current].forEach((ring) => {
        if (ring) {
          ring.setAttribute('r', rVal);
          ring.setAttribute('opacity', opVal);
        }
      });
    };
    const quickHalo = gsap.quickTo(haloProxy, 'level', {
      duration: 0.2,
      ease: 'power2.out',
      onUpdate: applyHalo,
    });

    const st = ScrollTrigger.create({
      trigger: wrapper,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => {
        setDrawnLen(computeTargetLen(self.progress));
        const velLevel = Math.min(1, Math.abs(self.getVelocity()) / 2400);
        quickHalo(velLevel);
      },
      onScrubComplete: () => {
        quickHalo(0);
      },
    });

    return () => {
      gsap.killTweensOf(haloProxy);
      st.kill();
    };
  }, [geometry.pathData, wrapperRef]);

  const isDarkMobile = activeTheme === 'dark';

  return (
    <>
      {/* Desktop Continuous Zero-Gap Dual-Masked SVG Thread */}
      <div
        className="hidden md:block absolute inset-0 pointer-events-none z-[11] overflow-hidden"
        aria-hidden="true"
      >
        {geometry.pathData && (
          <svg
            width={geometry.width}
            height={geometry.height}
            viewBox={`0 0 ${geometry.width} ${geometry.height}`}
            fill="none"
            className="block w-full h-full"
          >
            <defs>
              <clipPath id="kx-thread-clip-light" clipPathUnits="userSpaceOnUse">
                {geometry.lightBands.map((b, idx) => (
                  <rect
                    key={idx}
                    x="0"
                    y={b.top}
                    width={geometry.width}
                    height={b.height}
                  />
                ))}
              </clipPath>
              <clipPath id="kx-thread-clip-dark" clipPathUnits="userSpaceOnUse">
                {geometry.darkBands.map((b, idx) => (
                  <rect
                    key={idx}
                    x="0"
                    y={b.top}
                    width={geometry.width}
                    height={b.height}
                  />
                ))}
              </clipPath>
            </defs>

            {/* Dark Olive ink over Warm Stone and Acid Lime zones */}
            <g clipPath="url(#kx-thread-clip-light)">
              <path
                d={geometry.pathData}
                stroke="#282B1E"
                strokeWidth="1"
                strokeDasharray="3 7"
                strokeLinecap="round"
                opacity="0.18"
              />
              <path
                ref={darkInkPathRef}
                d={geometry.pathData}
                stroke="#282B1E"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.8"
              />
              <circle
                ref={tipRingDarkRef}
                r="8"
                stroke="#282B1E"
                strokeWidth="1.25"
                opacity="0.35"
              />
              <circle ref={tipDarkRef} r="3.5" fill="#282B1E" />
            </g>

            {/* Acid Lime ink over Deep Olive and Obsidian surfaces */}
            <g clipPath="url(#kx-thread-clip-dark)">
              <path
                d={geometry.pathData}
                stroke="#D2FF00"
                strokeWidth="1"
                strokeDasharray="3 7"
                strokeLinecap="round"
                opacity="0.22"
              />
              <path
                ref={limeInkPathRef}
                d={geometry.pathData}
                stroke="#D2FF00"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.92"
              />
              <circle
                ref={tipRingLimeRef}
                r="8"
                stroke="#D2FF00"
                strokeWidth="1.25"
                opacity="0.35"
              />
              <circle ref={tipLimeRef} r="3.5" fill="#D2FF00" />
            </g>
          </svg>
        )}
      </div>

      {/* Mobile Vertical Edge Scroll Hairline */}
      <div
        className="md:hidden fixed right-1 top-20 bottom-6 w-[2px] pointer-events-none z-30 rounded-full overflow-hidden"
        style={{
          backgroundColor: isDarkMobile ? 'rgba(210, 255, 0, 0.18)' : 'rgba(40, 43, 30, 0.14)',
        }}
        aria-hidden="true"
      >
        <div
          ref={mobileRailFillRef}
          className="w-full origin-top transition-colors duration-200 rounded-full"
          style={{
            height: '100%',
            transform: 'scaleY(0.06)',
            backgroundColor: isDarkMobile ? '#D2FF00' : '#282B1E',
          }}
        />
      </div>
    </>
  );
}
