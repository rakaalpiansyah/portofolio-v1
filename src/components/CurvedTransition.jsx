import React, { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';

/**
 * Scroll-driven curved-to-straight arch transition and ambient color crossfade between chapter grounds.
 */
export default function CurvedTransition({ fromColor, toColor, className = '' }) {
  const ref = useRef(null);
  const prefersReduced = Boolean(useReducedMotion());
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'start 0.25'],
  });
  const archScaleY = useTransform(scrollYProgress, [0, 1], [1, 0]);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={`pointer-events-none relative z-10 w-full overflow-hidden -my-px h-14 sm:h-20 md:h-24 ${className}`}
      style={{
        background: `linear-gradient(180deg, ${fromColor} 0%, ${toColor} 100%)`,
      }}
    >
      <motion.div
        style={prefersReduced ? { scaleY: 0 } : { scaleY: archScaleY }}
        className="absolute inset-x-0 bottom-0 h-full origin-bottom will-change-transform"
      >
        <svg viewBox="0 0 1440 100" preserveAspectRatio="none" className="block w-full h-full">
          <path d="M0 100 Q 720 -20 1440 100 L 1440 100 L 0 100 Z" fill={toColor} />
        </svg>
      </motion.div>
    </div>
  );
}
