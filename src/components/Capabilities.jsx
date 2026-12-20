import React, { useEffect, useRef, useState } from 'react';
import useNearbyEffect from '../hooks/useNearbyEffect';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion, useReducedMotion, useTransform } from 'framer-motion';
import useVisibleScroll from '../hooks/useVisibleScroll';
import { ArrowUpRight } from '@phosphor-icons/react';
import { useLanguage } from '../context/LanguageContext';
import ContourField from './ContourField';

gsap.registerPlugin(ScrollTrigger);

function StickyCapCard({ index, total, isPinned, onClick, prefersReduced, children }) {
  const wrapRef = useRef(null);
  const isLast = index >= total - 1;
  const scrollYProgress = useVisibleScroll(wrapRef, 'start 25%', 'end 10%', !isLast && !prefersReduced);
  const scale = useTransform(scrollYProgress, [0, 1], [1, isLast ? 1 : 0.93]);
  const y = useTransform(scrollYProgress, [0, 1], [0, isLast ? 0 : -8]);

  return (
    <div
      ref={wrapRef}
      className="sticky"
      style={{ top: `calc(78px + ${Math.min(index, 5) * 10}px)`, zIndex: index + 1 }}
    >
      <motion.button
        type="button"
        onClick={onClick}
        aria-pressed={isPinned}
        initial={prefersReduced ? false : { opacity: 0, rotateX: -12, transformPerspective: 900 }}
        whileInView={prefersReduced ? undefined : { opacity: 1, rotateX: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={
          prefersReduced
            ? { duration: 0 }
            : { type: 'spring', stiffness: 220, damping: 24 }
        }
        style={prefersReduced ? undefined : { scale, y }}
        className={`w-full text-left rounded-2xl p-5 border shadow-[0_-16px_32px_-10px_rgba(40,43,30,0.22)] will-change-transform transition-colors ${
          isPinned
            ? 'bg-[#282B1E] text-[#F2F2EC] border-[#282B1E]'
            : 'bg-white text-[#11120E] border-[#282B1E]/15 hover:border-[#11120E]'
        }`}
      >
        {children}
      </motion.button>
    </div>
  );
}

export default function Capabilities({ onNavigate, scheduleRefresh }) {
  const sectionRef = useRef(null);
  const contentWrapRef = useRef(null);
  const exitScrimRef = useRef(null);
  const gridRef = useRef(null);
  const leftTrackRef = useRef(null);
  const rightTrackRef = useRef(null);
  const [activeTrack, setActiveTrack] = useState('systems');
  const [mobileFilter, setMobileFilter] = useState('all');
  const [pinnedCap, setPinnedCap] = useState(null);
  const [stickyTop, setStickyTop] = useState(0);
  const { lang, t } = useLanguage();

  const prefersReduced = Boolean(useReducedMotion());

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const updateStickyTop = () => {
      const vh = window.innerHeight || document.documentElement.clientHeight || 800;
      const sh = section.offsetHeight || 0;
      setStickyTop(Math.min(0, Math.round(vh - sh)));
    };

    updateStickyTop();
    scheduleRefresh();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateStickyTop) : null;
    if (ro) ro.observe(section);
    window.addEventListener('resize', updateStickyTop, { passive: true });

    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener('resize', updateStickyTop);
    };
  }, [mobileFilter, lang, scheduleRefresh]);

  useNearbyEffect(sectionRef, () => {
    const section = sectionRef.current;
    if (!section) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.cap-line-inner',
        { yPercent: 105 },
        {
          yPercent: 0,
          duration: 0.75,
          stagger: 0.08,
          ease: 'power4.out',
          clearProps: 'transform',
          scrollTrigger: {
            trigger: section,
            start: 'top 90%',
            once: true,
          },
        }
      );
    }, section);

    const mm = gsap.matchMedia();

    // Desktop (>= 1024px): Opposing Column Continuous Scroll Parallax Float
    mm.add('(min-width: 1024px)', () => {
      if (gridRef.current && leftTrackRef.current && rightTrackRef.current) {
        gsap.fromTo(
          leftTrackRef.current,
          { y: 16 },
          {
            y: -16,
            ease: 'none',
            scrollTrigger: {
              trigger: gridRef.current,
              start: 'top 90%',
              end: 'bottom 15%',
              scrub: 0.36,
            },
          }
        );

        gsap.fromTo(
          rightTrackRef.current,
          { y: -16 },
          {
            y: 16,
            ease: 'none',
            scrollTrigger: {
              trigger: gridRef.current,
              start: 'top 90%',
              end: 'bottom 15%',
              scrub: 0.36,
            },
          }
        );
      }

      return () => {
        gsap.set([leftTrackRef.current, rightTrackRef.current].filter(Boolean), {
          clearProps: 'transform',
        });
      };
    });

    const nextSection = section.nextElementSibling;

    const addExitDepth = (query, { y, scale, scrimOpacity }) => {
      mm.add(query, () => {
        if (!nextSection) return;

        if (contentWrapRef.current) {
          gsap.fromTo(
            contentWrapRef.current,
            { y: 0, scale: 1 },
            {
              y,
              scale,
              ease: 'none',
              immediateRender: false,
              scrollTrigger: {
                trigger: nextSection,
                start: 'top bottom',
                end: 'top top',
                scrub: true,
                invalidateOnRefresh: true,
                onLeaveBack: () => {
                  if (contentWrapRef.current) {
                    gsap.set(contentWrapRef.current, { clearProps: 'transform' });
                  }
                },
              },
            }
          );
        }

        if (exitScrimRef.current) {
          gsap.fromTo(
            exitScrimRef.current,
            { opacity: 0 },
            {
              opacity: scrimOpacity,
              ease: 'none',
              immediateRender: false,
              scrollTrigger: {
                trigger: nextSection,
                start: 'top bottom',
                end: 'top top',
                scrub: true,
                invalidateOnRefresh: true,
                onLeaveBack: () => {
                  if (exitScrimRef.current) {
                    gsap.set(exitScrimRef.current, { clearProps: 'opacity' });
                  }
                },
              },
            }
          );
        }

        return () => {
          if (contentWrapRef.current) gsap.set(contentWrapRef.current, { clearProps: 'transform' });
          if (exitScrimRef.current) gsap.set(exitScrimRef.current, { clearProps: 'opacity' });
        };
      });
    };

    addExitDepth('(min-width: 768px)', {
      y: -44,
      scale: 0.89,
      scrimOpacity: 0.72,
    });

    addExitDepth('(max-width: 767px)', {
      y: -24,
      scale: 0.91,
      scrimOpacity: 0.68,
    });

    return () => {
      mm.revert();
      ctx.revert();
    };
  });

  const systemsIndices = [0, 3, 5];
  const aiIndices = [1, 2, 4];

  const systemsItems = systemsIndices
    .map((idx) => ({ idx, item: t.capabilities.items[idx] }))
    .filter((entry) => Boolean(entry.item));
  const aiItems = aiIndices
    .map((idx) => ({ idx, item: t.capabilities.items[idx] }))
    .filter((entry) => Boolean(entry.item));

  const handleCta = (e) => {
    e.preventDefault();
    if (onNavigate) {
      onNavigate('#contact');
    } else {
      document.querySelector('#contact')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const trackCopy =
    lang === 'id'
      ? {
          systemsSerif: 'SISTEM',
          systemsSans: '& BACKEND',
          aiSerif: 'AI PIPELINE',
          aiSans: '& RISET',
        }
      : {
          systemsSerif: 'SYSTEMS',
          systemsSans: '& BACKEND',
          aiSerif: 'AI &',
          aiSans: 'INTELLIGENCE',
        };

  const allCapItems = t.capabilities.items.map((item, idx) => ({ idx, item }));
  const mobileCapItems =
    mobileFilter === 'systems' ? systemsItems : mobileFilter === 'ai' ? aiItems : allCapItems;

  const renderCardBody = ({ item }, isPinned) => (
    <>
      <div className="flex items-start justify-between gap-3 mb-2">
        <h3 className="kx-display text-2xl sm:text-3xl leading-none">{item.title}</h3>
        <span
          className={`font-mono text-xs font-bold shrink-0 px-2 py-0.5 rounded-full ${
            isPinned ? 'bg-[#D2FF00] text-[#11120E]' : 'bg-[#F2F2EC] text-[#282B1E]'
          }`}
        >
          {item.num}
        </span>
      </div>
      <p className={`text-sm leading-relaxed mb-3 ${isPinned ? 'text-[#B6BAAB]' : 'text-[#4D5142]'}`}>
        {item.desc}
      </p>
      <div className="flex flex-wrap gap-1.5">
        {item.stack.map((tech) => (
          <span
            key={tech}
            className={`px-2.5 py-0.5 rounded-full font-mono text-[11px] border ${
              isPinned
                ? 'bg-[#161812] border-[#F2F2EC]/15 text-[#D2FF00]'
                : 'bg-[#F2F2EC] border-[#282B1E]/10 text-[#11120E]'
            }`}
          >
            {tech}
          </span>
        ))}
      </div>
    </>
  );

  const renderCapCard = ({ idx, item }, i, trackId) => {
    const isPinned = pinnedCap === idx;
    return (
      <motion.button
        key={item.num}
        type="button"
        onClick={() => {
          setActiveTrack(trackId);
          setPinnedCap(isPinned ? null : idx);
        }}
        aria-pressed={isPinned}
        initial={prefersReduced ? false : { opacity: 0, y: 44, scale: 0.96, rotateX: -12 }}
        whileInView={{ opacity: 1, y: 0, scale: 1, rotateX: 0 }}
        viewport={{ once: true, amount: 0.12 }}
        transition={prefersReduced ? { duration: 0 } : {
          type: 'spring', stiffness: 185, damping: 23,
          delay: i * 0.075 + (trackId === 'systems' ? 0 : 0.1),
        }}
        whileHover={prefersReduced ? undefined : { y: -4, transition: { duration: 0.18 } }}
        whileTap={prefersReduced ? undefined : { scale: 0.985 }}
        style={{ transformPerspective: 1000 }}
        className={`cap-pillar-card w-full text-left rounded-2xl p-5 border hover:-translate-y-0.5 transition-colors duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform ${
          isPinned
            ? 'bg-[#282B1E] text-[#F2F2EC] border-[#282B1E]'
            : 'bg-white text-[#11120E] border-[#282B1E]/15 hover:border-[#11120E]'
        }`}
      >
        {renderCardBody({ idx, item }, isPinned)}
      </motion.button>
    );
  };

  return (
    <section
      id="capabilities"
      ref={sectionRef}
      data-canvas-theme="light"
      data-sticky-underlay="true"
      style={{ top: `${stickyTop}px` }}
      className="sticky motion-reduce:relative motion-reduce:!top-auto isolate z-10 w-full bg-[#F2F2EC] text-[#11120E] pt-16 pb-24 md:pt-28 md:pb-32 px-4 sm:px-8 border-t border-[#282B1E]/15 overflow-x-clip"
    >
      <ContourField variant="stone" />

      <div
        ref={exitScrimRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 bg-[#11120E] opacity-0"
      />

      <div
        data-thread-anchor="capabilities-top"
        aria-hidden="true"
        className="hidden md:block pointer-events-none absolute left-4 top-20 w-2 h-2"
      />
      <div
        data-thread-anchor="capabilities-bottom"
        aria-hidden="true"
        className="hidden md:block pointer-events-none absolute left-4 bottom-16 w-2 h-2"
      />

      <div
        ref={contentWrapRef}
        className="relative z-10 max-w-[1440px] mx-auto space-y-10 md:space-y-14 origin-center will-change-transform"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3">
            <h2 className="kx-display text-[clamp(2.6rem,6vw,5.25rem)] leading-[0.86] text-[#11120E]">
              <span className="block overflow-hidden pb-[0.04em]">
                <span className="cap-line-inner block">{t.capabilities.headingLine1}</span>
              </span>
              <span className="block overflow-hidden pb-[0.06em] text-[#282B1E]">
                <span className="cap-line-inner block ln-serif italic">
                  {t.capabilities.headingLine2}
                </span>
              </span>
            </h2>
            <p className="text-sm sm:text-base text-[#4D5142] max-w-[54ch] leading-relaxed">
              {t.capabilities.subtext}
            </p>
          </div>

          <a
            href="#contact"
            onClick={handleCta}
            className="dx-keycap-btn min-h-[44px] px-6 py-3 rounded-xl bg-[#D2FF00] text-[#11120E] hover:bg-white inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.08em] w-fit shrink-0"
          >
            <span>{t.capabilities.cta}</span>
            <ArrowUpRight weight="bold" className="w-4 h-4" aria-hidden="true" />
          </a>
        </div>

        {/* Mobile (< 768px): Scroll-Driven Sticky Depth-Stack Frame Motion Cards */}
        <div className="md:hidden space-y-4">
          <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-white border border-[#282B1E]/15">
            {[
              { id: 'all', label: lang === 'id' ? 'SEMUA (6)' : 'ALL (6)' },
              { id: 'systems', label: trackCopy.systemsSerif },
              { id: 'ai', label: lang === 'id' ? 'AI & RISET' : 'AI & DATA' },
            ].map((tab) => {
              const isActive = mobileFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMobileFilter(tab.id)}
                  aria-pressed={isActive}
                  className={`relative min-h-[44px] px-2 py-2 rounded-xl font-mono text-[11px] font-semibold uppercase tracking-[0.04em] whitespace-nowrap transition-colors ${
                    isActive ? 'text-[#D2FF00]' : 'text-[#4D5142] hover:text-[#11120E]'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="cap-mobile-track"
                      aria-hidden="true"
                      transition={
                        prefersReduced
                          ? { duration: 0 }
                          : { type: 'spring', stiffness: 360, damping: 30 }
                      }
                      className="absolute inset-0 rounded-xl bg-[#282B1E]"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="space-y-4 pb-6">
            {mobileCapItems.map((entry, mIdx) => {
              const isPinned = pinnedCap === entry.idx;
              return (
                <StickyCapCard
                  key={`${mobileFilter}-${entry.item.num}`}
                  index={mIdx}
                  total={mobileCapItems.length}
                  isPinned={isPinned}
                  onClick={() => setPinnedCap(isPinned ? null : entry.idx)}
                  prefersReduced={prefersReduced}
                >
                  {renderCardBody(entry, isPinned)}
                </StickyCapCard>
              );
            })}
          </div>
        </div>

        {/* Dual Split Columns with Framer Motion Depth Cards + Animated SVG Telemetry Spine (Tablet & Desktop) */}
        <div
          ref={gridRef}
          className="cap-dual-grid hidden md:grid relative grid-cols-1 md:grid-cols-2 gap-8 lg:gap-16"
          style={{ perspective: '1200px' }}
        >
          {/* Central Jiro-Inspired Animated Dashed Telemetry Spine (Tablet & Desktop) */}
          <div
            aria-hidden="true"
            className="hidden md:flex pointer-events-none absolute inset-y-4 left-1/2 -translate-x-1/2 w-6 lg:w-8 items-center justify-center z-0"
          >
            <svg data-loop="" viewBox="0 0 32 420" fill="none" className="w-8 h-full overflow-visible">
              <path
                id="cap-signal-spine"
                d="M 16 8 C 24 115, 8 220, 16 320 C 20 365, 16 392, 16 412"
                stroke="rgba(40, 43, 30, 0.25)"
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />
              {!prefersReduced && (
                <circle r="4.5" fill="#D2FF00" stroke="#282B1E" strokeWidth="1.5">
                  <animateMotion dur="3.6s" repeatCount="indefinite" rotate="auto">
                    <mpath href="#cap-signal-spine" />
                  </animateMotion>
                </circle>
              )}
            </svg>
          </div>

          {/* Left Track: Systems, Backend & Mobile */}
          <div
            ref={leftTrackRef}
            onMouseEnter={() => setActiveTrack('systems')}
            className={`relative z-10 space-y-5 transition-opacity duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              activeTrack === 'systems' ? 'opacity-100' : 'opacity-80 hover:opacity-100'
            }`}
          >
            <button
              type="button"
              onClick={() => setActiveTrack('systems')}
              aria-pressed={activeTrack === 'systems'}
              className="group relative text-left w-full py-2 min-h-[44px] border-b border-[#282B1E]/15 flex flex-col items-start gap-1.5"
            >
              <span className="flex flex-wrap items-baseline gap-x-2">
                <span className="ln-serif italic text-[1.75rem] sm:text-4xl text-[#282B1E] whitespace-nowrap">
                  {trackCopy.systemsSerif}
                </span>{' '}
                <span className="kx-display text-[1.75rem] sm:text-4xl text-[#11120E] whitespace-nowrap">
                  {trackCopy.systemsSans}
                </span>
              </span>
              {activeTrack === 'systems' && (
                <svg
                  viewBox="0 0 260 22"
                  fill="none"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  className="pointer-events-none w-40 sm:w-48 h-4 shrink-0"
                >
                  <path
                    d="M 4 14 C 60 3, 130 20, 256 7"
                    stroke="#D2FF00"
                    strokeWidth="6"
                    strokeLinecap="round"
                    className="ln-brush-stroke"
                  />
                  <path
                    d="M 4 14 C 60 3, 130 20, 256 7"
                    stroke="#282B1E"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    className="ln-brush-stroke"
                  />
                </svg>
              )}
            </button>

            <div className="space-y-4">
              {systemsItems.map((entry, i) => renderCapCard(entry, i, 'systems'))}
            </div>
          </div>

          {/* Right Track: AI, Vision & Blockchain */}
          <div
            ref={rightTrackRef}
            onMouseEnter={() => setActiveTrack('ai')}
            className={`relative z-10 space-y-5 transition-opacity duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              activeTrack === 'ai' ? 'opacity-100' : 'opacity-80 hover:opacity-100'
            }`}
          >
            <button
              type="button"
              onClick={() => setActiveTrack('ai')}
              aria-pressed={activeTrack === 'ai'}
              className="group relative text-left w-full py-2 min-h-[44px] border-b border-[#282B1E]/15 flex flex-col items-start gap-1.5"
            >
              <span className="flex flex-wrap items-baseline gap-x-2">
                <span className="ln-serif italic text-[1.75rem] sm:text-4xl text-[#282B1E] whitespace-nowrap">
                  {trackCopy.aiSerif}
                </span>{' '}
                <span className="kx-display text-[1.75rem] sm:text-4xl text-[#11120E] whitespace-nowrap">
                  {trackCopy.aiSans}
                </span>
              </span>
              {activeTrack === 'ai' && (
                <svg
                  viewBox="0 0 260 22"
                  fill="none"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  className="pointer-events-none w-40 sm:w-48 h-4 shrink-0"
                >
                  <path
                    d="M 4 14 C 60 3, 130 20, 256 7"
                    stroke="#D2FF00"
                    strokeWidth="6"
                    strokeLinecap="round"
                    className="ln-brush-stroke"
                  />
                  <path
                    d="M 4 14 C 60 3, 130 20, 256 7"
                    stroke="#282B1E"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    className="ln-brush-stroke"
                  />
                </svg>
              )}
            </button>

            <div className="space-y-4">
              {aiItems.map((entry, i) => renderCapCard(entry, i, 'ai'))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
