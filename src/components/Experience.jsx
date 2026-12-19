import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'framer-motion';
import { MapPin } from '@phosphor-icons/react';
import { useLanguage } from '../context/LanguageContext';
import ContourField from './ContourField';
import StickyCollage from './StickyCollage';

gsap.registerPlugin(ScrollTrigger);

const TOOLKIT_ITEMS = [
  { id: 'laravel', label: 'Laravel 11', category: 'backend' },
  { id: 'php', label: 'PHP 8', category: 'backend' },
  { id: 'mysql', label: 'MySQL', category: 'backend' },
  { id: 'oracle', label: 'Oracle SQL', category: 'backend' },
  { id: 'rest', label: 'REST & Webhooks', category: 'backend' },
  { id: 'ai_python', label: 'Python / FastAPI / AI', category: 'ai' },
  { id: 'flutter', label: 'Flutter', category: 'mobile_web' },
  { id: 'dart', label: 'Dart', category: 'mobile_web' },
  { id: 'react', label: 'React', category: 'mobile_web' },
  { id: 'ts', label: 'TypeScript', category: 'mobile_web' },
  { id: 'js', label: 'JavaScript', category: 'mobile_web' },
  { id: 'java', label: 'Java OOP', category: 'mobile_web' },
  { id: 'linux', label: 'Linux', category: 'infra' },
  { id: 'docker', label: 'Docker', category: 'infra' },
  { id: 'git', label: 'Git & GitHub', category: 'infra' },
  { id: 'cisco', label: 'Cisco CCNA', category: 'infra' },
];

const MARQUEE_ROW_ONE = [
  'LARAVEL 11',
  'FASTAPI',
  'FLUTTER',
  'REACT',
  'HYPERLEDGER FABRIC',
  'TENSORFLOW LITE',
];

const MARQUEE_ROW_TWO = [
  'MYSQL & ORACLE SQL',
  'WHISPER AI',
  'DOCKER',
  'LINUX',
  'CISCO CCNA',
  'TYPESCRIPT',
];

function StickyExpCard({ index, total, prefersReduced, children }) {
  const wrapRef = useRef(null);
  const isLast = index >= total - 1;
  const { scrollYProgress } = useScroll({
    target: wrapRef,
    offset: ['start 22%', 'end 10%'],
  });
  const scale = useTransform(scrollYProgress, [0, 1], [1, isLast ? 1 : 0.93]);
  const y = useTransform(scrollYProgress, [0, 1], [0, isLast ? 0 : -10]);

  return (
    <div
      ref={wrapRef}
      className="sticky"
      style={{ top: `calc(76px + ${index * 10}px)`, zIndex: index + 1 }}
    >
      <motion.article
        initial={prefersReduced ? false : { opacity: 0, y: 32, scale: 0.96 }}
        whileInView={prefersReduced ? undefined : { opacity: 1, y: 0, scale: 1 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={
          prefersReduced
            ? { duration: 0 }
            : { type: 'spring', stiffness: 220, damping: 24 }
        }
        style={prefersReduced ? undefined : { scale, y }}
        className="bg-white rounded-2xl border border-[#282B1E]/15 p-5 sm:p-7 flex flex-col justify-between gap-4 sm:gap-5 shadow-[0_-16px_32px_-12px_rgba(40,43,30,0.22)] will-change-transform"
      >
        {children}
      </motion.article>
    </div>
  );
}

export default function Experience() {
  const { lang, t } = useLanguage();
  const sectionRef = useRef(null);
  const timelineWrapRef = useRef(null);
  const timelineViewportRef = useRef(null);
  const timelineTrackRef = useRef(null);
  const timelineProgressRef = useRef(null);
  const signaturePathRef = useRef(null);
  const marqueeWrapRef = useRef(null);
  const marqueeSkewRef = useRef(null);
  const marqueeRow1DriftRef = useRef(null);
  const marqueeRow2DriftRef = useRef(null);

  const prefersReduced = Boolean(useReducedMotion());
  const [isLg, setIsLg] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : true
  );
  const [expFilter, setExpFilter] = useState('all');
  const [techCategory, setTechCategory] = useState('backend');
  const [activeTechId, setActiveTechId] = useState('laravel');

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const syncBreakpoint = () => setIsLg(mq.matches);
    syncBreakpoint();
    mq.addEventListener('change', syncBreakpoint);
    return () => mq.removeEventListener('change', syncBreakpoint);
  }, []);

  // Heading reveal, Toolkit panel reveal, and single Marquee velocity-skew animations
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.exp-line-inner',
        { yPercent: 108 },
        {
          yPercent: 0,
          duration: 0.9,
          stagger: 0.12,
          ease: 'power4.out',
          clearProps: 'transform',
          scrollTrigger: {
            trigger: section,
            start: 'top 86%',
            once: true,
          },
        }
      );

      gsap.fromTo(
        '.exp-toolkit-panel',
        { y: 48, scale: 0.955, opacity: 0.25 },
        {
          y: 0,
          scale: 1,
          opacity: 1,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: '.exp-toolkit-panel',
            start: 'top 94%',
            end: 'top 52%',
            scrub: 0.45,
            onLeave: () => gsap.set('.exp-toolkit-panel', { clearProps: 'transform,opacity' }),
          },
        }
      );

      if (marqueeWrapRef.current && marqueeRow1DriftRef.current && marqueeRow2DriftRef.current) {
        // Adjust playback rate without restarting either CSS loop or losing its phase.
        const tracks = marqueeWrapRef.current.querySelectorAll('.kx-marquee-track, .kx-marquee-track-reverse');
        const loops = Array.from(tracks).flatMap(track => track.getAnimations());
        const speed = { rate: 1 };
        const easeRate = gsap.quickTo(speed, 'rate', {
          duration: 0.46,
          ease: 'power3.out',
          onUpdate: () => loops.forEach(loop => loop.updatePlaybackRate(speed.rate)),
        });
        const skewTo = marqueeSkewRef.current
          ? gsap.quickTo(marqueeSkewRef.current, 'skewX', { duration: 0.35, ease: 'power3.out' })
          : null;

        gsap.fromTo(
          marqueeRow1DriftRef.current,
          { x: -60 },
          {
            x: 60,
            ease: 'none',
            scrollTrigger: {
              trigger: marqueeWrapRef.current,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.32,
              onUpdate: (self) => {
                easeRate(1 + Math.min(1.75, Math.abs(self.getVelocity()) / 1350));
                if (skewTo) {
                  const clampedSkew = Math.max(-2.4, Math.min(2.4, self.getVelocity() * -0.0016));
                  skewTo(clampedSkew);
                }
              },
              onScrubComplete: () => {
                easeRate(1);
                if (skewTo) skewTo(0);
              },
            },
          }
        );

        gsap.fromTo(
          marqueeRow2DriftRef.current,
          { x: 60 },
          {
            x: -60,
            ease: 'none',
            scrollTrigger: {
              trigger: marqueeWrapRef.current,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.32,
            },
          }
        );
      }
    }, section);

    let marqueeObserver = null;
    if (marqueeWrapRef.current && 'IntersectionObserver' in window) {
      marqueeObserver = new IntersectionObserver(
        (entries) => {
          marqueeWrapRef.current?.setAttribute(
            'data-offscreen',
            entries[0].isIntersecting ? 'false' : 'true'
          );
        },
        { threshold: 0.01 }
      );
      marqueeObserver.observe(marqueeWrapRef.current);
    }

    return () => {
      if (marqueeObserver) marqueeObserver.disconnect();
      marqueeWrapRef.current?.querySelectorAll('.kx-marquee-track, .kx-marquee-track-reverse')
        .forEach(track => track.getAnimations().forEach(loop => loop.updatePlaybackRate(1)));
      if (marqueeSkewRef.current) gsap.set(marqueeSkewRef.current, { clearProps: 'transform' });
      ctx.revert();
    };
  }, []);

  // Desktop Pinned Horizontal Floating Timeline (expFilter === 'all') vs Mobile/Filtered Staggered Timeline
  useEffect(() => {
    const wrap = timelineWrapRef.current;
    if (!wrap) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const mm = gsap.matchMedia();

    if (expFilter === 'all') {
      mm.add('(min-width: 1024px)', () => {
        const viewportEl = timelineViewportRef.current;
        const trackEl = timelineTrackRef.current;
        if (!viewportEl || !trackEl) return;

        const getDistance = () =>
          Math.max(0, trackEl.scrollWidth - viewportEl.clientWidth);

        if (signaturePathRef.current) {
          const sigLen = signaturePathRef.current.getTotalLength();
          gsap.set(signaturePathRef.current, {
            strokeDasharray: sigLen,
            strokeDashoffset: sigLen,
          });
        }

        const floatCards = gsap.utils.toArray('.exp-float-card', trackEl);
        const scaleCards = floatCards.map(card => gsap.quickSetter(card, 'scale'));
        let offsets = [];
        const measure = () => {
          const center = viewportEl.clientWidth / 2;
          offsets = floatCards.map(card => card.offsetLeft - trackEl.offsetLeft + card.offsetWidth / 2 - center);
        };
        measure();
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: wrap,
            start: 'top top',
            end: () => `+=${Math.max(380, getDistance())}`,
            pin: true,
            scrub: 0.38,
            anticipatePin: 1,
            fastScrollEnd: true,
            invalidateOnRefresh: true,
            onRefresh: measure,
          },
          onUpdate() {
            const x = gsap.getProperty(trackEl, 'x');
            scaleCards.forEach((scale, i) => {
              const distance = Math.min(1, Math.abs(offsets[i] + x) / 530);
              scale(1 - 0.044 * distance * distance);
            });
            if (timelineProgressRef.current) {
              timelineProgressRef.current.style.transform = `scaleX(${Math.max(0.06, this.progress())})`;
            }
          },
        });

        tl.to(
          trackEl,
          {
            x: () => -getDistance(),
            duration: 1,
            ease: 'none',
          },
          0
        );

        // Gentle floating vertical drift & counter-rotation per milestone while panning horizontally
        floatCards.forEach((card, i) => {
          const dir = i % 2 === 0 ? -1 : 1;
          tl.fromTo(
            card,
            { y: dir * -12, rotate: dir * -0.7 },
            { y: dir * 16, rotate: dir * 0.7, duration: 1, ease: 'none' },
            0
          );
        });

        if (signaturePathRef.current) {
          tl.to(
            signaturePathRef.current,
            {
              strokeDashoffset: 0,
              ease: 'power2.out',
              duration: 0.35,
            },
            0.62
          );
        }

        return () => {
          gsap.set([trackEl, ...floatCards], { clearProps: 'transform' });
        };
      });
    }

    const mobileQuery = expFilter === 'all' ? '(max-width: 1023px)' : '(min-width: 1px)';
    mm.add(mobileQuery, () => {
      const ctx = gsap.context(() => {
        if (signaturePathRef.current) {
          const sigLen = signaturePathRef.current.getTotalLength();
          gsap.set(signaturePathRef.current, {
            strokeDasharray: sigLen,
            strokeDashoffset: sigLen,
          });
          gsap.to(signaturePathRef.current, {
            strokeDashoffset: 0,
            duration: 1.1,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: signaturePathRef.current,
              start: 'top 88%',
              once: true,
            },
          });
        }
      }, wrap);

      return () => ctx.revert();
    });

    const refreshId = setTimeout(() => ScrollTrigger.refresh(), 60);

    return () => {
      clearTimeout(refreshId);
      mm.revert();
    };
  }, [expFilter, lang, isLg]);

  const filteredExp =
    expFilter === 'all'
      ? t.experience.items
      : t.experience.items.filter((item) => item.category === expFilter);

  const visibleTools =
    techCategory === 'all'
      ? TOOLKIT_ITEMS
      : TOOLKIT_ITEMS.filter((tool) => tool.category === techCategory);

  const selectedToolMeta =
    TOOLKIT_ITEMS.find((item) => item.id === activeTechId) || TOOLKIT_ITEMS[0];
  const selectedToolCopy = t.skills.keycaps[selectedToolMeta.id] || {};

  const handleCategoryPick = (catId) => {
    setTechCategory(catId);
    const nextList =
      catId === 'all' ? TOOLKIT_ITEMS : TOOLKIT_ITEMS.filter((i) => i.category === catId);
    if (nextList.length && !nextList.some((i) => i.id === activeTechId)) {
      setActiveTechId(nextList[0].id);
    }
  };

  const isHorizontalDesktop = expFilter === 'all';
  const showHorizontalPin = isLg && isHorizontalDesktop;

  const renderExpCardContent = (exp, idx) => (
    <>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#282B1E]/10">
          <span className="font-mono text-xs font-semibold uppercase tracking-[0.08em] text-[#282B1E] tabular-nums">
            0{idx + 1} / {exp.period}
          </span>
          <span className="px-2.5 py-0.5 rounded-full bg-[#D2FF00] text-[#11120E] font-mono text-[11px] font-semibold">
            {exp.tag}
          </span>
        </div>

        <div>
          <h3 className="kx-display text-3xl sm:text-4xl text-[#11120E] leading-[0.92]">
            {exp.role}
          </h3>
          <p className="font-mono text-xs uppercase tracking-[0.08em] text-[#4D5142] mt-1.5">
            {exp.company}
          </p>
          <p className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#4D5142] mt-1">
            <MapPin weight="bold" className="w-3.5 h-3.5 text-[#282B1E]" aria-hidden="true" />
            <span>{exp.location}</span>
          </p>
        </div>

        <ul className="space-y-2">
          {exp.highlights.map((item, hIdx) => (
            <li
              key={hIdx}
              className="text-sm text-[#11120E] leading-relaxed flex items-start gap-2.5"
            >
              <span
                className="w-1.5 h-1.5 rounded-full bg-[#282B1E] mt-2 shrink-0"
                aria-hidden="true"
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[#282B1E]/10">
        {exp.skills.map((skill) => (
          <span
            key={skill}
            className="px-2.5 py-1 rounded-full text-[11px] font-mono bg-[#F2F2EC] border border-[#282B1E]/15 text-[#11120E]"
          >
            {skill}
          </span>
        ))}
      </div>
    </>
  );

  const renderToolButton = (tool, index) => {
    const isSelected = activeTechId === tool.id;
    return (
      <motion.button
        key={tool.id}
        data-loop=""
        data-keycap=""
        style={{ '--phase': index * 0.16 + 's' }}
        type="button"
        onClick={() => setActiveTechId(tool.id)}
        aria-pressed={isSelected}
        whileHover={prefersReduced ? undefined : { y: -3 }}
        whileTap={prefersReduced ? undefined : { y: 3, scale: 0.95 }}
        transition={{ type: 'spring', stiffness: 380, damping: 24 }}
        className={`min-h-[44px] w-full px-3.5 py-2.5 rounded-xl font-mono text-xs border text-left flex items-center gap-2.5 transition-colors ${
          isSelected
            ? 'bg-[#D2FF00] border-[#11120E] text-[#11120E] font-bold shadow-[0_3px_0_0_#11120E]'
            : 'bg-white border-[#282B1E]/20 text-[#11120E] hover:border-[#11120E] hover:bg-[#F2F2EC]'
        }`}
      >
        <span
          aria-hidden="true"
          className={`w-2 h-2 rounded-full shrink-0 ${
            isSelected ? 'bg-[#11120E]' : 'bg-[#282B1E]/35'
          }`}
        />
        <span className="leading-snug">{tool.label}</span>
      </motion.button>
    );
  };

  return (
    <section
      id="experience"
      ref={sectionRef}
      data-canvas-theme="light"
      className="relative isolate w-full bg-[#F2F2EC] text-[#11120E] overflow-x-clip"
    >
      <ContourField variant="stone" />

      <div
        data-thread-anchor="experience-top"
        aria-hidden="true"
        className="hidden md:block pointer-events-none absolute left-4 top-20 w-2 h-2"
      />
      <div
        data-thread-anchor="experience-bottom"
        aria-hidden="true"
        className="hidden md:block pointer-events-none absolute left-4 bottom-12 w-2 h-2"
      />

      {/* Part 1: Floating Staggered Horizontal Timeline (Desktop All) / Interactive Framer Motion Deck (Mobile & Filtered) */}
      <div
        ref={timelineWrapRef}
        className={`relative z-10 max-w-[1440px] mx-auto px-4 sm:px-8 pt-16 sm:pt-20 pb-8 lg:pt-24 lg:pb-12 ${
          showHorizontalPin
            ? 'lg:min-h-[100dvh] lg:flex lg:flex-col lg:justify-center lg:py-20'
            : ''
        }`}
      >
        <div className="space-y-6 lg:space-y-8 w-full">
          {/* Header + Filter Switch */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 lg:gap-6">
            <div>
              <h2 className="kx-display text-[clamp(2.8rem,6vw,5.25rem)] leading-[0.86] text-[#11120E]">
                <span className="block overflow-hidden pb-[0.04em]">
                  <span className="exp-line-inner block">{t.experience.headingLine1}</span>
                </span>
                <span className="block overflow-hidden pb-[0.06em] text-[#282B1E]">
                  <span className="exp-line-inner block ln-serif italic">
                    {t.experience.headingLine2}
                  </span>
                </span>
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono text-xs uppercase tracking-[0.1em] text-[#4D5142] mr-2 tabular-nums">
                {t.experience.spanLabel}
              </span>
              <div className="inline-flex items-center p-1 rounded-full bg-white border border-[#282B1E]/15">
                {[
                  { id: 'all', label: t.experience.allTab },
                  { id: 'work', label: t.experience.workTab },
                  { id: 'education', label: t.experience.eduTab },
                ].map((tab) => {
                  const active = expFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setExpFilter(tab.id)}
                      aria-pressed={active}
                      className={`relative min-h-[44px] px-4 rounded-full font-mono text-xs uppercase tracking-[0.06em] transition-colors ${
                        active
                          ? 'text-[#D2FF00] font-semibold'
                          : 'text-[#4D5142] hover:text-[#11120E]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="exp-filter-bg"
                          aria-hidden="true"
                          transition={
                            prefersReduced
                              ? { duration: 0 }
                              : { type: 'spring', stiffness: 380, damping: 32 }
                          }
                          className="absolute inset-0 rounded-full bg-[#282B1E]"
                        />
                      )}
                      <span className="relative z-10">{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {showHorizontalPin && (
            <div className="hidden lg:block w-full h-[2px] bg-[#282B1E]/15 overflow-hidden relative">
              <div
                ref={timelineProgressRef}
                className="h-full w-full bg-[#282B1E] origin-left"
                style={{ transform: 'scaleX(0.06)' }}
              />
            </div>
          )}

          {showHorizontalPin ? (
            <div ref={timelineViewportRef} className="lg:overflow-hidden lg:py-6">
              <div
                ref={timelineTrackRef}
                className="flex items-stretch gap-6 w-max pb-0"
              >
                {filteredExp.map((exp, idx) => (
                  <article
                    key={exp.id}
                    className="exp-timeline-card exp-float-card bg-white rounded-2xl border border-[#282B1E]/15 hover:border-[#282B1E] transition-colors p-6 sm:p-7 flex flex-col justify-between gap-5 w-[440px] xl:w-[480px] shrink-0"
                  >
                    {renderExpCardContent(exp, idx)}
                  </article>
                ))}

                {/* End-of-Track Dark Olive Signature Card */}
                <div className="exp-timeline-card bg-[#282B1E] text-[#F2F2EC] rounded-2xl border border-[#282B1E] p-6 sm:p-7 flex flex-col justify-between gap-4 lg:w-[340px] lg:shrink-0">
                  <div className="space-y-1.5">
                    <span className="font-mono text-xs uppercase tracking-[0.1em] text-[#D2FF00]">
                      {t.experience.spanLabel}
                    </span>
                    <p className="kx-display text-3xl sm:text-4xl leading-[0.9] text-[#F2F2EC]">
                      RAKA ALPIANSYAH
                    </p>
                  </div>

                  <div className="relative w-full aspect-[4/3] rounded-xl overflow-hidden border border-[#F2F2EC]/15 bg-[#161812]">
                    <img
                      src="./raka-portrait.webp"
                      alt="Raka Alpiansyah, Software & AI Engineer"
                      width="640"
                      height="760"
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover object-[50%_18%]"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1F2217]/85 via-transparent to-transparent"
                    />
                    <svg
                      viewBox="0 0 220 72"
                      fill="none"
                      className="absolute left-3 bottom-2 w-28 sm:w-32 h-10 overflow-visible pointer-events-none"
                      aria-hidden="true"
                    >
                      <path
                        ref={signaturePathRef}
                        d="M 10 54 C 34 12, 66 10, 58 46 C 52 68, 92 22, 118 28 C 138 32, 128 56, 152 44 C 174 32, 194 18, 212 38"
                        stroke="#D2FF00"
                        strokeWidth="3.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>

                  <p className="font-mono text-xs uppercase tracking-[0.08em] text-[#B6BAAB]">
                    {t.experience.toolkitCount}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="max-w-3xl lg:mx-auto space-y-5 pb-6">
              {filteredExp.map((exp, idx) => (
                <StickyExpCard
                  key={`${expFilter}-${exp.id}`}
                  index={idx}
                  total={filteredExp.length}
                  prefersReduced={prefersReduced}
                >
                  {renderExpCardContent(exp, idx)}
                </StickyExpCard>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Part 2: 16-Technology Interactive Toolkit Inspector */}
      <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-8 pt-4 sm:pt-6 pb-14 md:pb-20">
        <div className="exp-toolkit-panel bg-white rounded-2xl border border-[#282B1E]/15 p-4 sm:p-8 space-y-5 sm:space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 sm:pb-4 border-b border-[#282B1E]/15">
            <h3 className="kx-display text-3xl sm:text-4xl text-[#11120E] leading-none">
              {t.experience.toolkitTitle}
            </h3>
            <span className="px-3 py-1 rounded-full bg-[#282B1E] text-[#D2FF00] font-mono text-xs font-semibold tracking-[0.08em]">
              {t.experience.toolkitCount}
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-start">
            <div className="lg:col-span-6 space-y-4">
              {/* Ergonomic Domain Filter Pills (All at end so initial load highlights curated 5-item stack) */}
              <div className="flex flex-wrap gap-1.5">
                {[
                  ...t.experience.categories,
                  { id: 'all', label: `${t.experience.allTab} (16)` },
                ].map((cat) => {
                  const active = techCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => handleCategoryPick(cat.id)}
                      aria-pressed={active}
                      className={`min-h-[44px] px-3.5 rounded-full font-mono text-[11px] uppercase tracking-[0.06em] border whitespace-nowrap transition-colors ${
                        active
                          ? 'bg-[#282B1E] border-[#282B1E] text-[#D2FF00] font-semibold'
                          : 'bg-[#F2F2EC] border-[#282B1E]/15 text-[#4D5142] hover:text-[#11120E]'
                      }`}
                    >
                      <span>{cat.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Clean Uniform 2-Col / 3-Col Interactive Technology Selector Grid */}
              <div
                className={`grid grid-cols-2 xl:grid-cols-3 gap-2 ${
                  techCategory === 'all' ? 'max-h-[248px] lg:max-h-none overflow-y-auto pr-0.5' : ''
                }`}
              >
                {visibleTools.map(renderToolButton)}
              </div>
            </div>

            {/* Verified Competency Detail View */}
            <div className="lg:col-span-6">
              <motion.div
                key={selectedToolMeta.id}
                initial={prefersReduced ? false : { opacity: 0.45, y: 9, clipPath: 'inset(0% 0% 85% 0%)' }}
                animate={{ opacity: 1, y: 0, clipPath: 'inset(-2% -2% -2% -2%)' }}
                transition={
                  prefersReduced
                    ? { duration: 0 }
                    : { duration: 0.41, ease: [0.22, 1, 0.36, 1] }
                }
                className="p-5 sm:p-6 rounded-xl bg-[#F2F2EC] border border-[#282B1E]/15 space-y-3"
              >
                  <div className="flex items-center justify-between gap-2">
                    <span className="kx-display text-2xl sm:text-3xl text-[#11120E] leading-none">
                      {selectedToolMeta.label}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#282B1E] text-[#D2FF00] font-mono text-[11px] uppercase tracking-[0.08em] font-semibold">
                      {selectedToolCopy.tag}
                    </span>
                  </div>

                  <p className="text-sm sm:text-base font-medium text-[#11120E] leading-snug">
                    {selectedToolCopy.punchline}
                  </p>

                  <p className="text-xs sm:text-sm text-[#4D5142] leading-relaxed">
                    {selectedToolCopy.description}
                  </p>

                  {Array.isArray(selectedToolCopy.highlights) && (
                    <div className="pt-2 border-t border-[#282B1E]/10">
                      <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#4D5142] mb-2">
                        {t.experience.focusLabel}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedToolCopy.highlights.map((hl) => (
                          <span
                            key={hl}
                            className="px-2.5 py-1 rounded-md bg-white border border-[#282B1E]/15 font-mono text-[11px] text-[#11120E]"
                          >
                            {hl}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
              </motion.div>
            </div>
          </div>
        </div>
      </div>

      {/* Decathlon Sticky Parallax Showcase */}
      <StickyCollage />

      {/* Decathlon Crossed Full-Bleed Tilted Ribbons */}
      <div
        ref={marqueeWrapRef}
        className="kx-marquee-wrap relative z-10 py-8 sm:py-12 overflow-x-clip select-none"
        aria-label="Engineering Stack Ticker"
      >
        <div ref={marqueeSkewRef} className="space-y-1 sm:space-y-2">
          <div className="relative z-10 w-[114%] -ml-[7%] -rotate-[2deg] overflow-hidden bg-[#282B1E] text-[#F2F2EC] border-y-[2.5px] border-[#11120E] py-3 sm:py-3.5 shadow-[0_5px_0_0_#11120E]">
            <div ref={marqueeRow1DriftRef}>
              <div className="kx-marquee-track flex items-center gap-7 sm:gap-8">
                {[...MARQUEE_ROW_ONE, ...MARQUEE_ROW_ONE, ...MARQUEE_ROW_ONE, ...MARQUEE_ROW_ONE].map(
                  (item, idx) => (
                    <span
                      key={idx}
                      className="kx-display text-2xl sm:text-4xl leading-none text-[#F2F2EC] whitespace-nowrap inline-flex items-center gap-7 sm:gap-8"
                    >
                      <span>{item}</span>
                      <svg
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        aria-hidden="true"
                        className="w-5 h-5 text-[#D2FF00] dx-spin-badge shrink-0"
                      >
                        <path d="M12 1L14.8 7.6L22 6.8L17.4 12L22 17.2L14.8 16.4L12 23L9.2 16.4L2 17.2L6.6 12L2 6.8L9.2 7.6L12 1Z" />
                      </svg>
                    </span>
                  )
                )}
              </div>
            </div>
          </div>

          <div className="relative z-20 w-[114%] -ml-[7%] rotate-[2deg] overflow-hidden bg-[#D2FF00] text-[#11120E] border-y-[2.5px] border-[#11120E] py-3 sm:py-3.5 shadow-[0_5px_0_0_#11120E]">
            <div ref={marqueeRow2DriftRef}>
              <div className="kx-marquee-track-reverse flex items-center gap-7 sm:gap-8">
                {[...MARQUEE_ROW_TWO, ...MARQUEE_ROW_TWO, ...MARQUEE_ROW_TWO, ...MARQUEE_ROW_TWO].map(
                  (item, idx) => (
                    <span
                      key={idx}
                      className="ln-serif italic text-2xl sm:text-4xl leading-none text-[#11120E] whitespace-nowrap inline-flex items-center gap-7 sm:gap-8"
                    >
                      <span>{item}</span>
                      <svg
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        aria-hidden="true"
                        className="w-5 h-5 text-[#11120E] dx-spin-badge-rev shrink-0 not-italic"
                      >
                        <path d="M12 2L14.9 9.1L22 12L14.9 14.9L12 22L9.1 14.9L2 12L9.1 9.1L12 2Z" />
                      </svg>
                    </span>
                  )
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
