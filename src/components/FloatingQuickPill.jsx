import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion, useSpring } from 'framer-motion';
import { ArrowUpRight } from '@phosphor-icons/react';
import { useLanguage } from '../context/LanguageContext';
import { useScrollControl } from '../context/ScrollControlContext';
import { Z_INDEX } from '../constants/zIndex';

export default function FloatingQuickPill({ topSentinelRef }) {
  const { t } = useLanguage();
  const { hasModalOpen, scrollToTarget } = useScrollControl();
  const prefersReduced = Boolean(useReducedMotion());

  const pullX = useSpring(0, { stiffness: 270, damping: 21 });
  const pullY = useSpring(0, { stiffness: 270, damping: 21 });
  const release = () => {
    pullX.set(0);
    pullY.set(0);
  };

  const [isAtTop, setIsAtTop] = useState(true);
  const [inBottomZone, setInBottomZone] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;

    const topEl = topSentinelRef?.current;
    let topObs = null;
    if (topEl) {
      topObs = new IntersectionObserver(
        (entries) => {
          setIsAtTop(entries[0].isIntersecting);
        },
        { threshold: 0.05 }
      );
      topObs.observe(topEl);
    }

    const projectsEl = document.getElementById('projects');
    const contactEl = document.getElementById('contact');
    const footerEl = document.getElementById('footer');
    const bottomVisibility = new Map();

    let bottomObs = null;
    if (projectsEl || contactEl || footerEl) {
      bottomObs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            bottomVisibility.set(entry.target.id, entry.isIntersecting);
          });
          setInBottomZone(
            Boolean(bottomVisibility.get('projects')) ||
              Boolean(bottomVisibility.get('contact')) ||
              Boolean(bottomVisibility.get('footer'))
          );
        },
        { threshold: 0.08 }
      );
      if (projectsEl) bottomObs.observe(projectsEl);
      if (contactEl) bottomObs.observe(contactEl);
      if (footerEl) bottomObs.observe(footerEl);
    }

    return () => {
      if (topObs) topObs.disconnect();
      if (bottomObs) bottomObs.disconnect();
    };
  }, [topSentinelRef]);

  const hideCompletely = inBottomZone || hasModalOpen;
  const fanPolaroids = isAtTop || isHovered;

  const handleClick = (e) => {
    e.preventDefault();
    scrollToTarget('#projects');
  };

  return (
    <div
      style={{ zIndex: Z_INDEX.FLOATING_CTA }}
      className={`fixed bottom-4 left-1/2 -translate-x-1/2 md:left-auto md:translate-x-0 md:bottom-7 md:right-7 transition-all duration-200 ${
        hideCompletely
          ? 'opacity-0 translate-y-6 pointer-events-none'
          : isAtTop
          ? 'opacity-0 pointer-events-none md:opacity-100 md:pointer-events-auto translate-y-0'
          : 'opacity-100 translate-y-0 pointer-events-auto'
      }`}
    >
      <div
        className="relative flex flex-col items-center"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onFocus={() => setIsHovered(true)}
        onBlur={() => setIsHovered(false)}
      >
        {/* Desktop Top-of-Page & Hover Fanning Polaroids (Decathlon .c-header_button mechanic) */}
        <div
          aria-hidden="true"
          data-loop=""
          data-fan={fanPolaroids && !hideCompletely ? 'open' : 'closed'}
          className="hidden md:block pointer-events-none relative w-52 h-24 mb-1"
        >
          <motion.div
            initial={false}
            animate={
              prefersReduced
                ? { opacity: fanPolaroids ? 1 : 0 }
                : fanPolaroids
                ? { opacity: 1, y: 0, x: -24, rotate: -10, scale: 1 }
                : { opacity: 0, y: 26, x: 0, rotate: -2, scale: 0.72 }
            }
            transition={
              prefersReduced ? { duration: 0 } : { type: 'spring', stiffness: 280, damping: 20 }
            }
            className="absolute left-5 bottom-0 w-20 h-20 rounded-xl bg-white p-1 border-[2.5px] border-[#11120E] shadow-[3px_3px_0_0_#11120E] overflow-hidden"
          >
            <img
              src="./projects/meeting-ai-thumb.webp"
              alt=""
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover rounded-md"
            />
          </motion.div>

          <motion.div
            initial={false}
            animate={
              prefersReduced
                ? { opacity: fanPolaroids ? 1 : 0 }
                : fanPolaroids
                ? { opacity: 1, y: -4, x: 24, rotate: 12, scale: 1 }
                : { opacity: 0, y: 26, x: 0, rotate: 2, scale: 0.72 }
            }
            transition={
              prefersReduced
                ? { duration: 0 }
                : { type: 'spring', stiffness: 280, damping: 20, delay: 0.04 }
            }
            className="absolute right-5 bottom-0 w-20 h-20 rounded-xl bg-white p-1 border-[2.5px] border-[#11120E] shadow-[3px_3px_0_0_#11120E] overflow-hidden"
          >
            <img
              src="./projects/plantvillage-ai-thumb.webp"
              alt=""
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover rounded-md"
            />
          </motion.div>

          <motion.span
            initial={false}
            animate={
              prefersReduced
                ? { opacity: fanPolaroids ? 1 : 0 }
                : fanPolaroids
                ? { opacity: 1, scale: 1, rotate: -6, y: -2 }
                : { opacity: 0, scale: 0.4, rotate: 0, y: 18 }
            }
            transition={
              prefersReduced
                ? { duration: 0 }
                : { type: 'spring', stiffness: 320, damping: 18, delay: 0.06 }
            }
            className="dx-sticker-badge absolute left-1/2 -translate-x-1/2 top-0 px-2.5 py-0.5 rounded-full bg-[#282B1E] text-[#D2FF00] font-mono text-[10px] font-bold uppercase tracking-[0.08em] whitespace-nowrap"
          >
            {t.quickPill.tag}
          </motion.span>
        </div>

        <motion.a
          style={prefersReduced ? undefined : {
            x: pullX, y: pullY, transitionProperty: 'box-shadow, background-color, color',
          }}
          onPointerMove={e => {
            if (prefersReduced || e.pointerType !== 'mouse') return;
            const rect = e.currentTarget.getBoundingClientRect();
            pullX.set((e.clientX - rect.left - rect.width / 2) * 0.085);
            pullY.set((e.clientY - rect.top - rect.height / 2) * 0.15);
          }}
          onPointerLeave={release}
          onPointerCancel={release}
          whileTap={prefersReduced ? undefined : { scale: 0.96 }}
          href="#projects"
          onClick={handleClick}
          data-cursor="WORK"
          className="dx-keycap-btn min-h-[44px] px-5 py-2.5 bg-[#D2FF00] text-[#11120E] hover:bg-[#F2F2EC] inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.08em] whitespace-nowrap"
        >
          <span>{t.quickPill.cta}</span>
          <ArrowUpRight weight="bold" className="w-4 h-4 shrink-0" aria-hidden="true" />
        </motion.a>
      </div>
    </div>
  );
}
