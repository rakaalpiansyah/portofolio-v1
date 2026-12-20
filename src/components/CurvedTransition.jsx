import React, { useId, useRef } from 'react';
import { motion, useReducedMotion, useTransform } from 'framer-motion';
import useVisibleScroll from '../hooks/useVisibleScroll';

/**
 * Scroll-driven sculpted curved sheet transition between chapter grounds without gradient smear.
 */
export default function CurvedTransition({ fromColor, toColor, className = '' }) {
  const ref = useRef(null);
  const uid = useId().replace(/:/g, '');
  const shadowId = `kx-ct-shadow-${uid}`;
  const rimId = `kx-ct-rim-${uid}`;
  const isDarkFrom = /#282B1E|#11120E/i.test(fromColor);

  const prefersReduced = Boolean(useReducedMotion());
  const scrollYProgress = useVisibleScroll(ref, 'start end', 'end start', !prefersReduced);
  const archScaleY = useTransform(scrollYProgress, [0, 0.5, 1], [1, 0.72, 0.24]);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      data-thread-dark-surface={isDarkFrom ? 'true' : undefined}
      className={`pointer-events-none relative z-10 w-full overflow-hidden -mt-px -mb-[2px] h-12 sm:h-16 md:h-24 ${className}`}
      style={{ backgroundColor: fromColor }}
    >
      <motion.div
        style={prefersReduced ? { scaleY: 0.65 } : { scaleY: archScaleY }}
        className="absolute inset-x-0 bottom-0 h-full origin-bottom will-change-transform"
      >
        <svg
          viewBox="0 0 1440 120"
          preserveAspectRatio="none"
          className="block w-full h-full overflow-visible"
        >
          <defs>
            <linearGradient id={shadowId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#11120E" stopOpacity="0" />
              <stop offset="68%" stopColor="#11120E" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#11120E" stopOpacity="0.22" />
            </linearGradient>
            <linearGradient id={rimId} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#D2FF00" stopOpacity="0.04" />
              <stop offset="50%" stopColor="#D2FF00" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#D2FF00" stopOpacity="0.04" />
            </linearGradient>
          </defs>
          <path d="M 0 120 Q 720 -108 1440 120 Z" fill={`url(#${shadowId})`} />
          <path d="M 0 120 Q 720 -84 1440 120 L 1440 126 L 0 126 Z" fill={toColor} />
          <path
            d="M 0 120 Q 720 -84 1440 120"
            fill="none"
            stroke={`url(#${rimId})`}
            strokeWidth="1.25"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </motion.div>
    </div>
  );
}
