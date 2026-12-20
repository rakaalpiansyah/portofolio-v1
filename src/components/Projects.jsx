import React, { useEffect, useRef, useState } from 'react';
import useNearbyEffect from '../hooks/useNearbyEffect';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, ArrowUpRight, GithubLogo } from '@phosphor-icons/react';
import { useLanguage } from '../context/LanguageContext';
import { useScrollControl } from '../context/ScrollControlContext';
import useDesktopLayout from '../hooks/useDesktopLayout';
import { STATIC_PROJECT_META } from '../data/projectsMeta';
import ContourField from './ContourField';
import ProjectVisual from './ProjectVisual';
import ProjectLoop from './ProjectLoop';

gsap.registerPlugin(ScrollTrigger);

export default function Projects() {
  const { lang, t } = useLanguage();
  const { lenisRef, openCaseStudy } = useScrollControl();
  const sectionRef = useRef(null);
  const pinStageRef = useRef(null);
  const stageInnerRef = useRef(null);
  const archCapRef = useRef(null);
  const underlineRef = useRef(null);
  const deckCardRefs = useRef([]);
  const stickyWrapRefs = useRef([]);
  const stickyCardRefs = useRef([]);
  const progressBarRef = useRef(null);
  const deckTriggerRef = useRef(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const [activeMobileIdx, setActiveMobileIdx] = useState(0);

  const projects = STATIC_PROJECT_META.map((meta, idx) => ({
    ...meta,
    ...(t.projects.items[idx] || {}),
  }));

  const prefersReduced = Boolean(useReducedMotion());
  const isDesktop = useDesktopLayout();

  const jumpToCard = (idx) => {
    const clamped = Math.max(0, Math.min(projects.length - 1, idx));
    const st = deckTriggerRef.current;
    if (st) {
      const targetY = Math.round(st.start + (clamped / (projects.length - 1)) * (st.end - st.start));
      const lenis = lenisRef?.current;
      if (lenis) {
        lenis.scrollTo(targetY, {
          immediate: prefersReduced,
          duration: prefersReduced ? 0 : 0.85,
        });
      } else {
        window.scrollTo({ top: targetY, behavior: prefersReduced ? 'auto' : 'smooth' });
      }
    } else {
      setActiveIndex(clamped);
    }
  };

  // Section heading and underline stroke reveal
  useNearbyEffect(sectionRef, () => {
    const section = sectionRef.current;
    if (!section) return;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      return;
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.projects-line-inner',
        { yPercent: 108 },
        {
          yPercent: 0,
          duration: 0.9,
          stagger: 0.1,
          ease: 'power4.out',
          clearProps: 'transform',
          scrollTrigger: {
            trigger: section,
            start: 'top 85%',
            once: true,
          },
        }
      );

      if (underlineRef.current) {
        const len = underlineRef.current.getTotalLength();
        gsap.set(underlineRef.current, { strokeDasharray: len, strokeDashoffset: len });
        gsap.to(underlineRef.current, {
          strokeDashoffset: 0,
          duration: 1.1,
          ease: 'power2.inOut',
          scrollTrigger: {
            trigger: section,
            start: 'top 82%',
            once: true,
          },
        });
      }

      if (archCapRef.current) {
        gsap.set(archCapRef.current, { scaleY: 0.08 });
        const archTl = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: 'top bottom',
            end: 'top top',
            scrub: true,
            invalidateOnRefresh: true,
          },
        });
        archTl
          .to(archCapRef.current, { scaleY: 1, duration: 0.38, ease: 'power2.out' })
          .to(archCapRef.current, { scaleY: 0.94, duration: 0.2, ease: 'none' })
          .to(archCapRef.current, { scaleY: 0, duration: 0.42, ease: 'power2.inOut' });
      }

      if (stageInnerRef.current) {
        gsap.fromTo(
          stageInnerRef.current,
          { y: 64 },
          {
            y: 0,
            ease: 'none',
            immediateRender: false,
            scrollTrigger: {
              trigger: section,
              start: 'top bottom',
              end: 'top top',
              scrub: true,
              invalidateOnRefresh: true,
              onLeave: () => {
                if (stageInnerRef.current) {
                  gsap.set(stageInnerRef.current, { clearProps: 'transform' });
                }
              },
            },
          }
        );
      }
    }, section);

    return () => ctx.revert();
  });

  useEffect(() => {
    if (prefersReduced || !isDesktop) return;
    const mm = gsap.matchMedia();
    mm.add('(min-width: 1024px) and (hover: hover) and (pointer: fine)', () => {
      const controller = new AbortController();
      const options = { signal: controller.signal };
      sectionRef.current.querySelectorAll('[data-cursor="VIEW"]').forEach(button => {
        // Move the inner image only. The deck and its mask keep their own scroll transforms.
        const img = button.querySelector('img');
        if (!img) return;
        const moveX = gsap.quickTo(img, 'xPercent', { duration: 0.48, ease: 'power3.out' });
        const moveY = gsap.quickTo(img, 'yPercent', { duration: 0.48, ease: 'power3.out' });
        const zoomX = gsap.quickTo(img, 'scaleX', { duration: 0.48, ease: 'power3.out' });
        const zoomY = gsap.quickTo(img, 'scaleY', { duration: 0.48, ease: 'power3.out' });
        const zoom = value => {
          zoomX(value);
          zoomY(value);
        };
        const reset = () => {
          moveX(0);
          moveY(0);
          zoom(1);
        };
        button.addEventListener('pointermove', e => {
          if (e.pointerType !== 'mouse') return;
          const rect = button.getBoundingClientRect();
          moveX((0.5 - (e.clientX - rect.left) / rect.width) * 7);
          moveY((0.5 - (e.clientY - rect.top) / rect.height) * 7);
          zoom(1.09);
        }, options);
        button.addEventListener('pointerleave', reset, options);
        button.addEventListener('pointercancel', reset, options);
        button.addEventListener('focus', () => { if (button.matches(':focus-visible')) zoom(1.05); }, options);
        button.addEventListener('blur', reset, options);
      });
      return () => controller.abort();
    });
    return () => mm.revert();
  }, [prefersReduced, isDesktop]);

  // Desktop 3D Deck / Mobile Sticky Stack triggers
  useNearbyEffect(sectionRef, () => {
    const section = sectionRef.current;
    if (!section) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      if (isDesktop) {
        const stage = pinStageRef.current;
        const cards = deckCardRefs.current.filter(Boolean);
        const count = cards.length;
        if (!stage || count < 2) return;

        cards.forEach((el, idx) => {
          gsap.set(el, {
            xPercent: idx === 0 ? 0 : 16,
            clipPath: idx === 0 ? 'inset(0% 0% 0% 0%)' : 'inset(0% 0% 0% 100%)',
            y: idx === 0 ? 0 : 12,
            scale: idx === 0 ? 1 : 0.94,
            opacity: idx === 0 ? 1 : 0,
            force3D: true,
          });
        });

        const master = gsap.timeline({
          scrollTrigger: {
            trigger: stage,
            start: 'top top',
            end: '+=2100',
            pin: true,
            scrub: 0.22,
            anticipatePin: 1,
            fastScrollEnd: true,
            invalidateOnRefresh: true,
          },
          // Bind controls to the rendered frame, including the final scrub after a fast scroll.
          onUpdate() {
            const progress = this.progress();
            if (progressBarRef.current) {
              progressBarRef.current.style.transform = `scaleX(${Math.max(0.06, progress)})`;
            }
            const active = Math.round(progress * (count - 1));
            setActiveIndex(prev => prev === active ? prev : active);
          },
        });

        deckTriggerRef.current = master.scrollTrigger;

        for (let i = 1; i < count; i++) {
          const stepOffset = i - 1;

          master.to(
            cards[i],
            {
              opacity: 1,
              duration: 0.18,
              ease: 'none',
            },
            stepOffset
          );

          master.to(
            cards[i],
            {
              xPercent: 0,
              clipPath: 'inset(0% 0% 0% 0%)',
              y: 0,
              scale: 1,
              duration: 1,
              ease: 'power2.inOut',
            },
            stepOffset
          );

          const media = cards[i].querySelector('.kx-notched-media');
          const details = cards[i].querySelectorAll('article > div:last-child > div');
          master
            .fromTo(media, { scale: 1.17, xPercent: -5 },
              { scale: 1, xPercent: 0, duration: 0.92, ease: 'power2.out' }, stepOffset + 0.08)
            .fromTo(details, { y: 24, opacity: 0 },
              { y: 0, opacity: 1, duration: 0.44, stagger: 0.08, ease: 'power2.out' }, stepOffset + 0.46);

          master.to(
            cards[i - 1],
            {
              xPercent: -4,
              y: -14,
              scale: 0.94,
              opacity: 0.5,
              duration: 1,
              ease: 'power2.inOut',
            },
            stepOffset
          );

          if (i - 2 >= 0) {
            master.to(
              cards[i - 2],
              {
                xPercent: -8,
                y: -26,
                scale: 0.89,
                opacity: 0,
                duration: 0.7,
                ease: 'power2.out',
              },
              stepOffset
            );
          }
        }

        return () => {
          deckTriggerRef.current = null;
          gsap.set(cards, { clearProps: 'transform,opacity,clipPath' });
        };
      } else {
        const wraps = stickyWrapRefs.current.filter(Boolean);
        const cards = stickyCardRefs.current.filter(Boolean);

        wraps.forEach((wrap, idx) => {
          ScrollTrigger.create({
            trigger: wrap,
            start: 'top 55%',
            end: 'bottom 42%',
            onEnter: () => setActiveMobileIdx(idx),
            onEnterBack: () => setActiveMobileIdx(idx),
          });

          const card = cards[idx];
          const media = card?.querySelector('.kx-notched-media');
          if (media) {
            const img = media.querySelector('img');
            if (img) {
              gsap.fromTo(img, { scale: 1.12, yPercent: -5 }, {
                scale: 1, yPercent: 0, ease: 'power1.out',
                scrollTrigger: { trigger: wrap, start: 'top bottom', end: 'top 8%', scrub: 0.2 },
              });
            }
            gsap.fromTo(media, { scale: 1.13, clipPath: 'inset(0% 0% 30% 0%)' }, {
              scale: 1, clipPath: 'inset(0% 0% 0% 0%)', ease: 'power2.out',
              scrollTrigger: { trigger: wrap, start: 'top 96%', end: 'top 48%', scrub: 0.18 },
            });
          }
          const nextWrap = wraps[idx + 1];
          if (!card || !nextWrap) return;

          gsap.fromTo(
            card,
            { scale: 1, y: 0 },
            {
              scale: 0.93,
              y: -8,
              ease: 'none',
              scrollTrigger: {
                trigger: nextWrap,
                start: 'top 80%',
                end: 'top 25%',
                scrub: true,
              },
            }
          );
        });

        return () => {
          gsap.set(cards, { clearProps: 'transform,opacity,clipPath' });
        };
      }
    }, section);

    return () => ctx.revert();
  }, [lang, isDesktop], { immediate: isDesktop });

  const inspectShortLabel = t.projects.inspectShort || (lang === 'id' ? 'Detail' : 'Inspect');

  const renderDeckCardContent = (proj, idx, extraShadow = '', playing = false) => (
    <article
      className={`ln-hall-card group relative w-full h-full rounded-[24px] lg:rounded-[30px] bg-[#161812] border border-[#2D3024] hover:border-[#D2FF00]/60 transition-colors duration-200 overflow-hidden grid grid-cols-1 lg:grid-cols-12 ${extraShadow}`}
    >
      <div className="relative lg:col-span-7 bg-[#11120E] overflow-hidden">
        <button
          type="button"
          onClick={(e) => openCaseStudy(idx, e.currentTarget)}
          data-cursor="VIEW"
          aria-label={`${t.projects.inspectBtn}: ${proj.shortTitle}`}
          className="block w-full h-full text-left focus-visible:outline-none cursor-pointer"
        >
          <div className="kx-notched-media relative aspect-[16/10] lg:aspect-auto lg:h-full w-full max-h-[210px] lg:max-h-none overflow-hidden pointer-events-none">
            <ProjectVisual project={proj} hoverStyle="tracked" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#11120E]/80 via-transparent to-[#11120E]/20 pointer-events-none" />
          </div>
          {playing && !prefersReduced && <ProjectLoop id={proj.id} lang={lang} />}
        </button>

        <div className="absolute bottom-1 left-4 flex items-center gap-2 pointer-events-none">
          <span className="font-mono text-xs font-bold text-[#D2FF00] tabular-nums">
            0{idx + 1}
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#B6BAAB]">
            {proj.metrics}
          </span>
        </div>
      </div>

      <div className="lg:col-span-5 p-5 sm:p-6 lg:p-7 flex flex-col justify-between gap-4">
        <div className="space-y-2.5">
          <p className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.08em] text-[#D2FF00]">
            {proj.category}
          </p>
          <h3 className="kx-display text-3xl sm:text-4xl text-[#F2F2EC] leading-[0.92]">
            <button
              type="button"
              onClick={(e) => openCaseStudy(idx, e.currentTarget)}
              className="text-left hover:text-[#D2FF00] transition-colors"
            >
              {proj.shortTitle}
            </button>
          </h3>
          <p className="text-xs sm:text-sm text-[#B6BAAB] leading-relaxed line-clamp-3">
            {proj.subtitle}
          </p>

          <div className="flex flex-wrap gap-1.5 pt-1">
            {proj.techStack.slice(0, 4).map((tech) => (
              <span
                key={tech}
                className="px-2.5 py-0.5 rounded-full font-mono text-[10px] bg-[#11120E] border border-[#2D3024] text-[#F2F2EC]"
              >
                {tech}
              </span>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#2D3024]">
          <div className="flex items-center gap-1.5 shrink-0">
            <a
              href={proj.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`GitHub ${proj.shortTitle} - Raka Alpiansyah`}
              title={`GitHub: ${proj.shortTitle}`}
              className="min-w-[44px] min-h-[44px] w-11 h-11 rounded-full border border-[#F2F2EC]/20 bg-[#11120E] text-[#F2F2EC] hover:border-[#D2FF00] hover:bg-[#D2FF00] hover:text-[#11120E] inline-flex items-center justify-center transition-colors"
            >
              <GithubLogo weight="bold" className="w-4 h-4" aria-hidden="true" />
            </a>

            {proj.liveUrl && (
              <a
                href={proj.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${proj.liveLabel || t.projects.liveDemoDefault} - ${proj.shortTitle}`}
                title={proj.liveLabel || t.projects.liveDemoDefault}
                className="min-w-[44px] min-h-[44px] w-11 h-11 rounded-full border border-[#F2F2EC]/20 bg-[#11120E] text-[#F2F2EC] hover:border-white hover:bg-white hover:text-[#11120E] inline-flex items-center justify-center transition-colors"
              >
                <ArrowUpRight weight="bold" className="w-4 h-4" aria-hidden="true" />
              </a>
            )}
          </div>

          <button
            type="button"
            onClick={(e) => openCaseStudy(idx, e.currentTarget)}
            aria-label={`${t.projects.inspectBtn}: ${proj.shortTitle}`}
            className="dx-keycap-btn-dark group/btn min-h-[44px] px-4 rounded-xl bg-[#D2FF00] text-[#11120E] hover:bg-[#F2F2EC] inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.06em] whitespace-nowrap"
          >
            <span>{inspectShortLabel}</span>
            <ArrowUpRight
              weight="bold"
              className="w-3.5 h-3.5 group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5 transition-transform duration-200"
              aria-hidden="true"
            />
          </button>
        </div>
      </div>
    </article>
  );

  return (
    <section
      id="projects"
      ref={sectionRef}
      data-canvas-theme="dark"
      className="relative isolate z-20 w-full bg-[#11120E] text-[#F2F2EC]"
    >
      <div
        ref={archCapRef}
        aria-hidden="true"
        style={{ transform: 'scaleY(0.08)' }}
        className="pointer-events-none motion-reduce:hidden absolute inset-x-0 bottom-full -mb-px h-[96px] sm:h-[140px] lg:h-[190px] origin-bottom will-change-transform z-20"
      >
        <svg
          viewBox="0 0 1440 180"
          preserveAspectRatio="none"
          className="block w-full h-full overflow-visible"
        >
          <defs>
            <linearGradient id="kx-projects-dome-shadow" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#11120E" stopOpacity="0" />
              <stop offset="58%" stopColor="#11120E" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#11120E" stopOpacity="0.62" />
            </linearGradient>
            <linearGradient id="kx-projects-dome-rim" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#F2F2EC" stopOpacity="0.08" />
              <stop offset="50%" stopColor="#D2FF00" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#F2F2EC" stopOpacity="0.08" />
            </linearGradient>
          </defs>
          <path d="M 0 180 Q 720 -175 1440 180 Z" fill="url(#kx-projects-dome-shadow)" />
          <path d="M 0 180 Q 720 -120 1440 180 Z" fill="#11120E" />
          <path
            d="M 0 180 Q 720 -120 1440 180"
            fill="none"
            stroke="url(#kx-projects-dome-rim)"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>

      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <ContourField variant="dark" />
      </div>

      <div
        data-thread-anchor="projects-top"
        aria-hidden="true"
        className="hidden md:block pointer-events-none absolute right-4 top-20 w-2 h-2"
      />
      <div
        data-thread-anchor="projects-bottom"
        aria-hidden="true"
        className="hidden md:block pointer-events-none absolute right-4 bottom-20 w-2 h-2"
      />

      <div
        ref={pinStageRef}
        className="relative z-10 w-full lg:h-[100dvh] py-20 lg:pt-20 lg:pb-8 px-4 sm:px-8 lg:flex lg:flex-col lg:justify-center overflow-hidden"
      >
        <div ref={stageInnerRef} className="max-w-[1440px] w-full mx-auto space-y-8 lg:space-y-5">
          {/* Header + Deck Controls */}
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div>
              <h2 className="kx-display text-[clamp(2.5rem,5.4vw,4.5rem)] leading-[0.86]">
                <span className="inline-block overflow-hidden pb-[0.04em] mr-3">
                  <span className="projects-line-inner inline-block text-[#F2F2EC]">
                    {t.projects.headingLine1}
                  </span>
                </span>
                <span className="inline-block overflow-hidden pb-[0.08em]">
                  <span
                    className="projects-line-inner inline-block ln-serif italic leading-[1.06] text-[#D2FF00]"
                  >
                    {t.projects.headingLine2}
                  </span>
                </span>
              </h2>
              <svg
                viewBox="0 0 360 14"
                fill="none"
                className="w-52 sm:w-64 h-3 mt-2"
                aria-hidden="true"
              >
                <path
                  ref={underlineRef}
                  d="M 2 9 Q 110 2, 220 8 T 356 5"
                  stroke="#D2FF00"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            {!prefersReduced && (
              <div className="flex flex-wrap items-center gap-3 justify-between lg:justify-end">
                <div className="lg:hidden flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.1em]">
                  <span className="tabular-nums">
                    <span className="font-bold text-[#D2FF00]">0{activeMobileIdx + 1}</span> / 0
                    {projects.length}
                  </span>
                </div>

                <div className="hidden lg:flex items-center gap-2 shrink-0">
                  <span className="font-mono text-xs font-bold tracking-[0.12em] tabular-nums mr-1">
                    <span className="text-[#D2FF00]">0{activeIndex + 1}</span> / 0{projects.length}
                  </span>

                  <div className="flex items-center gap-1" role="tablist" aria-label="Select project">
                    {projects.map((p, idx) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => jumpToCard(idx)}
                        aria-label={`Project 0${idx + 1}: ${p.shortTitle}`}
                        aria-current={activeIndex === idx ? 'true' : undefined}
                        className={`min-w-[34px] min-h-[34px] px-2 rounded-full font-mono text-[11px] font-bold transition-colors ${
                          activeIndex === idx
                            ? 'bg-[#D2FF00] text-[#11120E]'
                            : 'bg-[#161812] text-[#B6BAAB] border border-[#2D3024] hover:text-[#F2F2EC]'
                        }`}
                      >
                        0{idx + 1}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => jumpToCard(activeIndex - 1)}
                    disabled={activeIndex === 0}
                    aria-label={t.projects.prevAria}
                    className="min-w-[44px] min-h-[44px] rounded-full bg-[#161812] border border-[#2D3024] text-[#F2F2EC] hover:border-[#D2FF00] hover:text-[#D2FF00] disabled:opacity-35 inline-flex items-center justify-center transition-colors"
                  >
                    <ArrowLeft weight="bold" className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => jumpToCard(activeIndex + 1)}
                    disabled={activeIndex === projects.length - 1}
                    aria-label={t.projects.nextAria}
                    className="min-w-[44px] min-h-[44px] rounded-full bg-[#161812] border border-[#2D3024] text-[#F2F2EC] hover:border-[#D2FF00] hover:text-[#D2FF00] disabled:opacity-35 inline-flex items-center justify-center transition-colors"
                  >
                    <ArrowRight weight="bold" className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </div>

          {prefersReduced ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {projects.map((proj, idx) => (
                <div key={proj.id}>{renderDeckCardContent(proj, idx)}</div>
              ))}
            </div>
          ) : isDesktop ? (
              <div key="desktop" className="space-y-4">
                <div className="relative h-[clamp(330px,50dvh,420px)] max-w-[960px] mx-auto w-full">
                  {projects.map((proj, idx) => (
                    <div
                      key={proj.id}
                      ref={(el) => {
                        deckCardRefs.current[idx] = el;
                      }}
                      style={{ zIndex: 20 + idx }}
                      className={`absolute inset-0 will-change-transform ${
                        idx === activeIndex ? 'pointer-events-auto' : 'pointer-events-none'
                      }`}
                    >
                      {renderDeckCardContent(
                        proj,
                        idx,
                        'shadow-[0_24px_64px_rgba(0,0,0,0.65)]',
                        idx === activeIndex
                      )}
                    </div>
                  ))}
                </div>

                <div className="max-w-[960px] mx-auto flex items-center gap-4">
                  <div className="flex-1 h-1 rounded-full bg-[#2D3024] overflow-hidden">
                    <div
                      ref={progressBarRef}
                      className="h-full w-full bg-[#D2FF00] origin-left"
                      style={{ transform: 'scaleX(0.06)' }}
                    />
                  </div>
                  <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#B6BAAB] shrink-0">
                    {projects[activeIndex]?.shortTitle}
                  </span>
                </div>
              </div>

          ) : (
              <div key="mobile" className="space-y-6 pb-8 max-w-[680px] mx-auto">
                {projects.map((proj, idx) => (
                  <div
                    key={proj.id}
                    ref={(el) => {
                      stickyWrapRefs.current[idx] = el;
                    }}
                    className="sticky"
                    style={{ top: `calc(74px + ${Math.min(idx, 4) * 10}px)`, zIndex: idx + 1 }}
                  >
                    <div
                      ref={(el) => {
                        stickyCardRefs.current[idx] = el;
                      }}
                      className="will-change-transform"
                    >
                      {renderDeckCardContent(
                        proj,
                        idx,
                        'shadow-[0_-18px_36px_-10px_rgba(0,0,0,0.85)]',
                        idx === activeMobileIdx
                      )}
                    </div>
                  </div>
                ))}
              </div>
          )}
        </div>
      </div>
    </section>
  );
}
