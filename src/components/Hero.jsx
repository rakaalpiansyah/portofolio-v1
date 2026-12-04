import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, ArrowUpRight, Play } from '@phosphor-icons/react';
import { useLanguage } from '../context/LanguageContext';
import useScrambleText from '../hooks/useScrambleText';

gsap.registerPlugin(ScrollTrigger);

const HERO_REEL_PLATES = [
  './projects/meeting-ai.png',
  './projects/agritrace-chain.png',
  './projects/plantvillage-ai.png',
  './projects/greenv-platform.png',
  './projects/royale-essence.png',
];

function AnimatedWords({ text, className = '' }) {
  return (
    <span className={className} aria-label={text}>
      {text.split(' ').map((word, wIdx) => (
        <span key={wIdx} className="inline-block whitespace-nowrap mr-[0.18em] last:mr-0">
          {word.split('').map((char, cIdx) => (
            <span
              key={cIdx}
              aria-hidden="true"
              className="inline-block transition-transform duration-200 ease-out hover:-translate-y-1.5 hover:-rotate-3"
            >
              {char}
            </span>
          ))}
        </span>
      ))}
    </span>
  );
}

export default function Hero({ onNavigate }) {
  const heroRef = useRef(null);
  const pillRef = useRef(null);
  const primaryCtaRef = useRef(null);
  const isHeroVisibleRef = useRef(true);
  const isPillPausedRef = useRef(false);
  const magneticResetRef = useRef(null);
  const magneticMoveRef = useRef(null);

  const { t } = useLanguage();
  const [plateIdx, setPlateIdx] = useState(0);

  const { displayText: scrambledRole, ref: roleRef } = useScrambleText(t.hero.roleScramble, {
    triggerOnView: false,
    duration: 850,
  });

  // Cycle the kinetic pill reel plates only when Hero is visible and the pill is not hovered/focused
  useEffect(() => {
    const heroEl = heroRef.current;
    if (!heroEl) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const observer = new IntersectionObserver(
      (entries) => {
        isHeroVisibleRef.current = entries[0].isIntersecting;
      },
      { threshold: 0.05 }
    );
    observer.observe(heroEl);

    const plateTimer = setInterval(() => {
      if (isHeroVisibleRef.current && !isPillPausedRef.current) {
        setPlateIdx((prev) => (prev + 1) % HERO_REEL_PLATES.length);
      }
    }, 2400);

    return () => {
      observer.disconnect();
      clearInterval(plateTimer);
    };
  }, []);

  useEffect(() => {
    if (!heroRef.current) return;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      const applyPillClip = (p) => {
        if (!pillRef.current) return;
        const insetX = (42 * (1 - p)).toFixed(2);
        pillRef.current.style.clipPath = `inset(0% ${insetX}% 0% ${insetX}% round 9999px)`;
      };

      const pillProxy = { p: 0 };
      applyPillClip(0);

      const tl = gsap.timeline({ delay: 0.12 });

      tl.fromTo(
        '.hero-top-strip',
        { y: -16, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.75, ease: 'power3.out' },
        0
      )
        .fromTo(
          '.hero-line-inner',
          { yPercent: 108 },
          {
            yPercent: 0,
            duration: 1.05,
            stagger: 0.12,
            ease: 'power4.out',
            clearProps: 'transform',
          },
          0.08
        )
        .to(
          pillProxy,
          {
            p: 1,
            duration: 1.0,
            ease: 'power4.out',
            onUpdate: () => applyPillClip(pillProxy.p),
          },
          0.16
        )
        .fromTo(
          pillRef.current,
          { scale: 0.88 },
          { scale: 1, duration: 1.0, ease: 'power4.out', clearProps: 'transform' },
          0.16
        )
        .fromTo(
          '.hero-bottom-item',
          { y: 28, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.85,
            stagger: 0.08,
            ease: 'power3.out',
            clearProps: 'transform',
          },
          '-=0.45'
        );
    }, heroRef);

    const mm = gsap.matchMedia();
    mm.add('(min-width: 768px)', () => {
      const exitTl = gsap.timeline({
        scrollTrigger: {
          trigger: heroRef.current,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.7,
        },
      });

      exitTl
        .to('.hero-split-left', { xPercent: -5, ease: 'none' }, 0)
        .to('.hero-split-right', { xPercent: 5, ease: 'none' }, 0)
        .to('.hero-pill-scroll-scale', { scale: 1.08, ease: 'none' }, 0)
        .to('.hero-bottom-bar', { y: -28, opacity: 0.25, ease: 'none' }, 0);
    });

    if (
      primaryCtaRef.current &&
      window.matchMedia('(pointer: fine)').matches &&
      window.innerWidth >= 768
    ) {
      const btn = primaryCtaRef.current;
      const xTo = gsap.quickTo(btn, 'x', { duration: 0.35, ease: 'power3.out' });
      const yTo = gsap.quickTo(btn, 'y', { duration: 0.35, ease: 'power3.out' });

      magneticMoveRef.current = (e) => {
        const rect = btn.getBoundingClientRect();
        const relX = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
        const relY = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
        xTo(Math.max(-8, Math.min(8, relX * 8)));
        yTo(Math.max(-8, Math.min(8, relY * 8)));
      };

      magneticResetRef.current = () => {
        xTo(0);
        yTo(0);
      };
    }

    return () => {
      magneticMoveRef.current = null;
      magneticResetRef.current = null;
      if (pillRef.current) pillRef.current.style.clipPath = '';
      ctx.revert();
      mm.revert();
    };
  }, []);

  const handleNav = (e, target) => {
    e.preventDefault();
    if (onNavigate) {
      onNavigate(target);
    } else {
      document.querySelector(target)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section
      id="hero"
      ref={heroRef}
      data-canvas-theme="light"
      className="relative isolate min-h-[100dvh] w-full bg-white text-[#0B0E1A] pt-20 md:pt-24 pb-8 md:pb-10 px-4 sm:px-8 flex flex-col justify-between overflow-hidden"
    >
      <div className="hero-scroll-stage max-w-[1440px] w-full mx-auto flex-1 flex flex-col justify-between gap-6">
        {/* Top Metadata Strip */}
        <div className="hero-top-strip flex flex-wrap items-center justify-between gap-3 pt-2 border-b border-[#0B0E1A]/12 pb-3">
          <div className="flex items-center gap-2.5">
            <span
              ref={roleRef}
              className="font-mono text-[11px] sm:text-xs font-semibold uppercase tracking-[0.12em] text-[#0B0E1A]"
            >
              {scrambledRole}
            </span>
          </div>
        </div>

        {/* Center Monumental 3-Line Display Headline with Inline Media Pill */}
        <div className="my-auto py-2 sm:py-4">
          <h1
            className="kx-display text-[clamp(3.1rem,9.2vw,8rem)] leading-[0.86] tracking-[-0.02em] text-[#0B0E1A] select-none"
            aria-label={`${t.hero.headlineLine1Left} ${t.hero.headlineLine1Right} ${t.hero.headlineLine2} ${t.hero.headlineLine3}`}
          >
            <span className="hero-split-left flex flex-wrap items-center gap-x-3 sm:gap-x-5 gap-y-2 mb-1 sm:mb-2">
              <span className="inline-block overflow-hidden pt-[0.06em] pb-[0.06em]">
                <span className="hero-line-inner inline-block">
                  <AnimatedWords text={t.hero.headlineLine1Left} />
                </span>
              </span>

              {/* Inline Interactive Kinetic Media Pill with Layered Shutter Crossfade */}
              <span className="hero-pill-scroll-scale inline-block align-middle">
                <a
                  ref={pillRef}
                  href="#projects"
                  onClick={(e) => handleNav(e, '#projects')}
                  onMouseEnter={() => {
                    isPillPausedRef.current = true;
                  }}
                  onMouseLeave={() => {
                    isPillPausedRef.current = false;
                  }}
                  onFocus={() => {
                    isPillPausedRef.current = true;
                  }}
                  onBlur={() => {
                    isPillPausedRef.current = false;
                  }}
                  data-thread-anchor="hero-pill"
                  data-thread-loop="circle"
                  data-cursor="WORK"
                  className="group relative inline-flex items-center justify-center w-[clamp(140px,18vw,250px)] h-[clamp(48px,6.4vw,86px)] rounded-full overflow-hidden bg-[#080A12] border border-[#0B0E1A]/20 align-middle transition-transform duration-300 hover:scale-[1.03] active:scale-[0.98]"
                  aria-label={t.hero.pillAction}
                >
                  {HERO_REEL_PLATES.map((src, idx) => {
                    const active = idx === plateIdx;
                    return (
                      <img
                        key={src}
                        src={src}
                        alt=""
                        loading="eager"
                        decoding="async"
                        className={`absolute inset-0 w-full h-full object-cover transition-[opacity,transform] duration-700 ease-out ${
                          active
                            ? 'opacity-90 scale-100 group-hover:scale-110'
                            : 'opacity-0 scale-105'
                        }`}
                      />
                    );
                  })}
                  <span className="absolute inset-0 bg-[#080A12]/45 group-hover:bg-[#C92A1D]/60 transition-colors duration-300" />
                  <span className="relative z-10 inline-flex items-center gap-2 px-3 py-1">
                    <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white text-[#0B0E1A] flex items-center justify-center shrink-0">
                      <Play weight="fill" className="w-3.5 h-3.5 ml-0.5" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-[10px] sm:text-xs font-semibold tracking-[0.1em] text-white uppercase whitespace-nowrap">
                      {t.hero.pillAction}
                    </span>
                  </span>
                </a>
              </span>

              <span className="inline-block overflow-hidden pt-[0.06em] pb-[0.06em]">
                <span className="hero-line-inner inline-block">
                  <AnimatedWords text={t.hero.headlineLine1Right} />
                </span>
              </span>
            </span>

            <span className="hero-split-right block overflow-hidden pt-[0.04em] pb-[0.06em] mb-1 sm:mb-2">
              <span className="hero-line-inner block">
                <AnimatedWords text={t.hero.headlineLine2} />
              </span>
            </span>

            <span className="hero-split-left block overflow-hidden pt-[0.04em] pb-[0.06em] text-[#C92A1D]">
              <span className="hero-line-inner block">
                <AnimatedWords text={t.hero.headlineLine3} />
              </span>
            </span>
          </h1>
        </div>

        {/* Bottom Value Prop + Dual CTAs + Active Preview Strip */}
        <div className="hero-bottom-bar grid grid-cols-1 lg:grid-cols-12 gap-6 items-end pt-4 border-t border-[#0B0E1A]/12">
          <div className="lg:col-span-6 space-y-4">
            <p className="hero-bottom-item text-sm sm:text-base text-[#4A5068] max-w-[54ch] leading-relaxed">
              {t.hero.subtext}
            </p>

            <div className="hero-bottom-item flex flex-wrap items-center gap-3">
              <a
                ref={primaryCtaRef}
                href="#projects"
                onClick={(e) => handleNav(e, '#projects')}
                onPointerMove={(e) => magneticMoveRef.current?.(e)}
                onPointerLeave={() => magneticResetRef.current?.()}
                onPointerCancel={() => magneticResetRef.current?.()}
                className="min-h-[44px] px-6 py-2.5 rounded-full bg-[#0B0E1A] text-white hover:bg-[#C92A1D] active:scale-[0.98] transition-colors inline-flex items-center gap-2 text-xs sm:text-sm font-semibold uppercase tracking-[0.06em] whitespace-nowrap"
              >
                <span>{t.hero.primaryCta}</span>
                <ArrowUpRight weight="bold" className="w-4 h-4" aria-hidden="true" />
              </a>

              <a
                href="#contact"
                onClick={(e) => handleNav(e, '#contact')}
                className="min-h-[44px] px-6 py-2.5 rounded-full border border-[#0B0E1A]/25 text-[#0B0E1A] hover:border-[#C92A1D] hover:text-[#C92A1D] active:scale-[0.98] transition-colors inline-flex items-center justify-center text-xs sm:text-sm font-semibold uppercase tracking-[0.06em] whitespace-nowrap"
              >
                <span>{t.hero.secondaryCta}</span>
              </a>
            </div>
          </div>

          <div className="hero-bottom-item lg:col-span-6 flex flex-col sm:flex-row sm:items-center justify-between lg:justify-end gap-4">
            {/* Compact Active Release Strip */}
            <a
              href="https://play.google.com/store/apps/details?id=com.rakaalpiansyah.rehat_app&pcampaignid=web_share"
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center gap-3.5 p-2.5 pr-4 rounded-xl bg-[#F5F4F0] border border-[#0B0E1A]/10 hover:border-[#C92A1D] transition-colors"
            >
              <div className="w-12 h-12 rounded-lg bg-[#080A12] p-1.5 flex items-center justify-center shrink-0 overflow-hidden">
                <img
                  src="./projects/rehat.webp"
                  alt="Rehat Mobile App"
                  width="40"
                  height="40"
                  className="w-full h-full object-contain rounded-md group-hover:scale-105 transition-transform"
                />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.1em] text-[#C92A1D] font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#C92A1D]" aria-hidden="true" />
                  <span>{t.hero.activeCardBadge}</span>
                </div>
                <p className="text-xs sm:text-sm font-semibold text-[#0B0E1A] truncate">
                  {t.hero.activeCardTitle}
                </p>
              </div>
            </a>

            <a
              href="#about"
              onClick={(e) => handleNav(e, '#about')}
              className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.08em] text-[#4A5068] hover:text-[#C92A1D] transition-colors py-2 min-h-[44px]"
            >
              <span>{t.hero.scrollHint}</span>
              <ArrowDown weight="bold" className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
