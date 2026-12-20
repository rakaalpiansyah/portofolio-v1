import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const MIN_DY = 180;
const CROSS_JUMP_THRESHOLD = 0.35;
const CROSS_JUMP_MIN_DY = 440;
const WAVE_MIN_DY = 380;
const WAVE_MAX_DX = 48;

/**
 * Measure resting document coordinates inside wrapperEl even when a section or inner stage
 * is currently position: sticky or position: fixed inside a GSAP ScrollTrigger .pin-spacer.
 */
function getPinSafeCoords(el, wrapperEl) {
  const wrapperRect = wrapperEl.getBoundingClientRect();
  const elRect = el.getBoundingClientRect();
  const stickySection = el.closest('[data-sticky-underlay="true"]');
  if (stickySection && stickySection.parentElement) {
    const stageRect = stickySection.parentElement.getBoundingClientRect();
    const stickyRect = stickySection.getBoundingClientRect();
    const stickyTopInStage =
      stickySection.offsetParent === stickySection.parentElement
        ? stickySection.offsetTop
        : 0;
    return {
      x: elRect.left - wrapperRect.left + elRect.width / 2,
      y:
        stageRect.top -
        wrapperRect.top +
        stickyTopInStage +
        (elRect.top - stickyRect.top) +
        elRect.height / 2,
    };
  }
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

/**
 * Build an organic, C1-continuous, strictly y-monotonic SVG spline passing near
 * section anchors while remaining strictly within [12, width - 12].
 */
function buildThreadPath(rawPoints, width) {
  if (!rawPoints || !rawPoints.length || width <= 24) return null;

  const minX = 12;
  const maxX = Math.max(minX + 1, width - 12);
  const clampX = (x) => Math.min(maxX, Math.max(minX, x));

  const sorted = rawPoints
    .filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y))
    .map((p) => ({ x: clampX(p.x), y: p.y }))
    .sort((a, b) => a.y - b.y);

  if (sorted.length < 2) return null;

  // Enforce a minimum vertical separation so tight seams never create sharp kinks.
  const pts = [{ ...sorted[0] }];
  for (let i = 1; i < sorted.length; i++) {
    const prev = pts[pts.length - 1];
    pts.push({
      x: sorted[i].x,
      y: Math.max(sorted[i].y, prev.y + MIN_DY),
    });
  }

  // Distribute vertical lead-in across short cross-screen jumps without breaking y order.
  for (let i = 0; i < pts.length - 1; i++) {
    const curr = pts[i];
    const next = pts[i + 1];
    const dxAbs = Math.abs(next.x - curr.x);
    const dy = next.y - curr.y;

    if (dxAbs > width * CROSS_JUMP_THRESHOLD && dy < CROSS_JUMP_MIN_DY) {
      const need = CROSS_JUMP_MIN_DY - dy;
      const slackPrev = i > 0 ? Math.max(0, curr.y - (pts[i - 1].y + MIN_DY)) : 0;
      const slackNext =
        i + 2 < pts.length ? Math.max(0, pts[i + 2].y - MIN_DY - next.y) : 140;

      const shiftUp = Math.min(slackPrev, need * 0.5);
      const shiftDown = Math.min(slackNext, need * 0.5);
      curr.y -= shiftUp;
      next.y += shiftDown;
    }
  }

  // Subdivide long same-side vertical segments with an inward S-wave away from edges.
  const waypoints = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const curr = pts[i];
    const next = pts[i + 1];
    const dy = next.y - curr.y;
    const dxAbs = Math.abs(next.x - curr.x);

    waypoints.push(curr);

    if (dxAbs < WAVE_MAX_DX && dy > WAVE_MIN_DY) {
      const towardCenter = curr.x > width / 2 ? -1 : 1;
      const outOffset = 7;
      const inOffset = width >= 1440 ? 18 : 6;
      waypoints.push({
        x: clampX(curr.x - towardCenter * outOffset),
        y: curr.y + dy * 0.34,
      });
      waypoints.push({
        x: clampX(next.x + towardCenter * inOffset),
        y: curr.y + dy * 0.68,
      });
    }
  }
  waypoints.push(pts[pts.length - 1]);

  // Fritsch-Carlson monotone Hermite tangents in x(y) combined with trisected y control points.
  // Keeping c1y = y0 + dy/3 and c2y = y1 - dy/3 makes y(t) exact linear, so dy is strictly monotonic.
  const n = waypoints.length;
  const dyArr = new Array(n - 1);
  const sec = new Array(n - 1);
  for (let i = 0; i < n - 1; i++) {
    dyArr[i] = Math.max(1, waypoints[i + 1].y - waypoints[i].y);
    sec[i] = (waypoints[i + 1].x - waypoints[i].x) / dyArr[i];
  }

  const m = new Array(n).fill(0);
  for (let i = 1; i < n - 1; i++) {
    if (sec[i - 1] * sec[i] <= 0) {
      m[i] = 0;
    } else {
      const w1 = 2 * dyArr[i] + dyArr[i - 1];
      const w2 = dyArr[i] + 2 * dyArr[i - 1];
      m[i] = (w1 + w2) / (w1 / sec[i - 1] + w2 / sec[i]);
      const limit = 3 * Math.min(Math.abs(sec[i - 1]), Math.abs(sec[i]));
      if (Math.abs(m[i]) > limit) {
        m[i] = Math.sign(m[i]) * limit;
      }
    }
  }

  const samples = [{ ...waypoints[0], length: 0 }];
  let d = `M ${waypoints[0].x.toFixed(1)} ${waypoints[0].y.toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const p0 = waypoints[i];
    const p1 = waypoints[i + 1];
    const dy = dyArr[i];
    const c1y = p0.y + dy / 3;
    const c2y = p1.y - dy / 3;
    const c1x = clampX(p0.x + (m[i] * dy) / 3);
    const c2x = clampX(p1.x - (m[i + 1] * dy) / 3);

    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;

    // Y is linear in t. Bound the chord error in X by max |x''| / (8 * steps²).
    const curvature = 6 * Math.max(
      Math.abs(p0.x - 2 * c1x + c2x),
      Math.abs(c1x - 2 * c2x + p1.x),
    );
    const steps = Math.max(1, Math.ceil(Math.sqrt(curvature / (8 * 0.05))));
    for (let j = 1; j <= steps; j++) {
      const t = j / steps;
      const u = 1 - t;
      const x = u ** 3 * p0.x + 3 * u * t * (u * c1x + t * c2x) + t ** 3 * p1.x;
      const y = p0.y + t * dy;
      const prev = samples[samples.length - 1];
      samples.push({ x, y, length: prev.length + Math.hypot(x - prev.x, y - prev.y) });
    }
  }

  return { pathData: d, samples };
}

// Both Y and distance increase along the path, so the same table works in both directions.
function sampleAt(samples, key, value) {
  let lo = 0;
  let hi = samples.length - 1;
  if (value <= samples[lo][key]) return samples[lo];
  if (value >= samples[hi][key]) return samples[hi];
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (samples[mid][key] < value) lo = mid;
    else hi = mid;
  }
  const a = samples[lo];
  const b = samples[hi];
  const t = (value - a[key]) / (b[key] - a[key]);
  return {
    x: a.x + t * (b.x - a.x),
    y: a.y + t * (b.y - a.y),
    length: a.length + t * (b.length - a.length),
  };
}

export default function KineticThread({ wrapperRef, lang }) {
  const glowPathRef = useRef(null);
  const casingPathRef = useRef(null);
  const limeInkPathRef = useRef(null);
  const tipRingRef = useRef(null);
  const tipDotRef = useRef(null);
  const mobileFillRef = useRef(null);

  const [svgState, setSvgState] = useState(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  // Track user reduced-motion preference dynamically.
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener?.('change', sync);
    return () => mq.removeEventListener?.('change', sync);
  }, []);

  // Measure section anchors inside wrapperRef and rebuild the spline path on layout changes.
  useEffect(() => {
    const wrapperEl = wrapperRef?.current;
    if (!wrapperEl) return undefined;

    let rafId = 0;
    let alive = true;

    const measure = () => {
      if (!alive || !wrapperRef.current) return;
      if (window.innerWidth < 768) {
        setSvgState(null);
        return;
      }

      const w = wrapperEl.clientWidth;
      // scrollHeight includes the old absolute SVG when a filter shortens the page.
      const h = wrapperEl.clientHeight;
      const anchors = Array.from(wrapperEl.querySelectorAll('[data-thread-anchor]'));
      const points = anchors.map((el) => getPinSafeCoords(el, wrapperEl));
      const nextPath = buildThreadPath(points, w);

      setSvgState((prev) => {
        if (!nextPath) return null;
        if (prev?.width === w && prev.height === h && prev.pathData === nextPath.pathData) {
          return prev;
        }
        return { width: w, height: h, ...nextPath };
      });
    };

    const scheduleMeasure = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(measure);
    };

    scheduleMeasure();

    const resizeObserver = new ResizeObserver(scheduleMeasure);
    resizeObserver.observe(wrapperEl);

    window.addEventListener('resize', scheduleMeasure);
    window.addEventListener('load', scheduleMeasure);
    ScrollTrigger.addEventListener('refresh', scheduleMeasure);
    document.fonts?.ready?.then(() => {
      if (alive) scheduleMeasure();
    });

    return () => {
      alive = false;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener('resize', scheduleMeasure);
      window.removeEventListener('load', scheduleMeasure);
      ScrollTrigger.removeEventListener('refresh', scheduleMeasure);
    };
  }, [wrapperRef, lang]);

  // Synchronize desktop SVG spline progression + glowing green node, and mobile right-edge rail.
  useEffect(() => {
    const wrapperEl = wrapperRef?.current;
    if (!wrapperEl) return undefined;

    const isMobileViewport = window.innerWidth < 768;

    if (isMobileViewport) {
      if (reducedMotion) {
        if (mobileFillRef.current) {
          mobileFillRef.current.style.transform = 'scaleY(1)';
        }
        return undefined;
      }

      const st = ScrollTrigger.create({
        trigger: wrapperEl,
        start: 'top top',
        end: 'bottom bottom',
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          if (!mobileFillRef.current) return;
          const progress = Math.max(0.04, self.progress);
          mobileFillRef.current.style.transform = `scaleY(${progress.toFixed(4)})`;
        },
      });

      return () => st.kill();
    }

    const inkEl = limeInkPathRef.current;
    if (!inkEl || !svgState) return undefined;

    const totalLen = inkEl.getTotalLength();
    if (!totalLen || !Number.isFinite(totalLen)) return undefined;
    const { samples } = svgState;
    const lengthScale = totalLen / samples[samples.length - 1].length;
    const targetLength = (progress) => {
      if (progress >= 0.995) return totalLen;
      const y = window.scrollY + window.innerHeight * (0.24 + 0.52 * progress);
      return sampleAt(samples, 'y', y).length * lengthScale;
    };

    const paths = [glowPathRef.current, casingPathRef.current, inkEl].filter(Boolean);
    const dashLenStr = totalLen.toFixed(2);
    paths.forEach((p) => {
      p.style.strokeDasharray = dashLenStr;
    });

    const setDrawnLen = (len) => {
      const clamped = Math.min(totalLen, Math.max(0, len));
      const pt = sampleAt(samples, 'length', clamped / lengthScale);
      const offsetStr = Math.max(0, totalLen - clamped).toFixed(2);
      paths.forEach((p) => {
        p.style.strokeDashoffset = offsetStr;
      });

      const cx = pt.x.toFixed(2);
      const cy = pt.y.toFixed(2);
      if (tipRingRef.current) {
        tipRingRef.current.setAttribute('cx', cx);
        tipRingRef.current.setAttribute('cy', cy);
      }
      if (tipDotRef.current) {
        tipDotRef.current.setAttribute('cx', cx);
        tipDotRef.current.setAttribute('cy', cy);
      }
    };

    if (reducedMotion) {
      setDrawnLen(totalLen);
      return undefined;
    }

    const scrollRange = Math.max(1, svgState.height - window.innerHeight);
    const lenProxy = { len: targetLength(window.scrollY / scrollRange) };
    setDrawnLen(lenProxy.len);

    const quickLen = gsap.quickTo(lenProxy, 'len', {
      duration: 0.16,
      ease: 'power2.out',
      onUpdate: () => setDrawnLen(lenProxy.len),
    });

    const haloProxy = { boost: 0 };
    const quickHalo = gsap.quickTo(haloProxy, 'boost', {
      duration: 0.24,
      ease: 'power2.out',
      onUpdate: () => {
        if (!tipRingRef.current) return;
        const b = haloProxy.boost;
        tipRingRef.current.setAttribute('r', (9 + b * 6).toFixed(2));
        tipRingRef.current.setAttribute('opacity', (0.55 + b * 0.45).toFixed(2));
      },
    });

    const resetHalo = () => quickHalo(0);

    const st = ScrollTrigger.create({
      trigger: wrapperEl,
      start: 'top top',
      end: 'bottom bottom',
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        quickLen(targetLength(self.progress));

        const speed = Math.min(1, Math.abs(self.getVelocity()) / 1800);
        quickHalo(speed);
      },
      onScrubComplete: resetHalo,
    });

    ScrollTrigger.addEventListener('scrollEnd', resetHalo);

    return () => {
      st.kill();
      ScrollTrigger.removeEventListener('scrollEnd', resetHalo);
      gsap.killTweensOf(lenProxy);
      gsap.killTweensOf(haloProxy);
    };
  }, [wrapperRef, svgState, reducedMotion]);

  return (
    <>
      {/* Desktop kinetic telemetry spline */}
      {svgState && svgState.width > 0 && svgState.height > 0 && (
        <svg
          className="pointer-events-none absolute left-0 top-0 z-20 hidden md:block"
          width={svgState.width}
          height={svgState.height}
          viewBox={`0 0 ${svgState.width} ${svgState.height}`}
          fill="none"
          aria-hidden="true"
        >
          {/* Quiet continuous architectural track guide */}
          <path
            d={svgState.pathData}
            stroke="rgba(40, 43, 30, 0.11)"
            strokeWidth="1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Ambient lime green glow underlayer */}
          <path
            ref={glowPathRef}
            d={svgState.pathData}
            stroke="#D2FF00"
            strokeOpacity="0.22"
            strokeWidth="6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Contrast casing so neon green remains crisp on warm stone light sections */}
          <path
            ref={casingPathRef}
            d={svgState.pathData}
            stroke="#1F2217"
            strokeOpacity="0.55"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Primary unified electric lime ink */}
          <path
            ref={limeInkPathRef}
            d={svgState.pathData}
            stroke="#D2FF00"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Glowing telemetry tip node */}
          {!reducedMotion && (
            <g>
              <circle
                ref={tipRingRef}
                cx="0"
                cy="0"
                r="9"
                fill="rgba(210, 255, 0, 0.18)"
                stroke="#D2FF00"
                strokeWidth="1.25"
                opacity="0.55"
              />
              <circle
                ref={tipDotRef}
                cx="0"
                cy="0"
                r="4"
                fill="#D2FF00"
                stroke="#1F2217"
                strokeWidth="1.5"
              />
            </g>
          )}
        </svg>
      )}

      {/* Mobile unified electric lime right-edge scroll rail (< 768px) */}
      <div
        className="md:hidden fixed right-1.5 top-20 bottom-6 w-[3px] pointer-events-none z-20 rounded-full bg-[#1F2217]/[0.18]"
        aria-hidden="true"
      >
        <div
          ref={mobileFillRef}
          className="h-full w-full origin-top rounded-full bg-[#D2FF00]"
          style={{
            transform: reducedMotion ? 'scaleY(1)' : 'scaleY(0.04)',
            boxShadow: '0 0 6px rgba(210, 255, 0, 0.45)',
            outline: '0.5px solid rgba(31, 34, 23, 0.4)',
          }}
        />
      </div>
    </>
  );
}
