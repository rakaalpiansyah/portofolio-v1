import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AnimatePresence, motion, useReducedMotion, useSpring, useTransform } from 'framer-motion';
import useVisibleScroll from '../hooks/useVisibleScroll';
import { ArrowDown } from '@phosphor-icons/react';
import { useLanguage } from '../context/LanguageContext';
import useScrambleText from '../hooks/useScrambleText';
import ContourField from './ContourField';

gsap.registerPlugin(ScrollTrigger);

const REHAT_PLAY_URL =
  'https://play.google.com/store/apps/details?id=com.rakaalpiansyah.rehat_app&pcampaignid=web_share';

function ElasticHeadline({ text, className = '' }) {
  const triggerElastic = (e) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const el = e.currentTarget;
    if (el.dataset.bouncing === '1') return;
    el.dataset.bouncing = '1';

    const dir = e.clientY < el.getBoundingClientRect().top + el.offsetHeight / 2 ? 1 : -1;
    gsap
      .timeline({
        onComplete: () => {
          el.dataset.bouncing = '';
          gsap.set(el, { clearProps: 'transform' });
        },
      })
      .to(el, { y: dir * 12, scaleY: 1.1, duration: 0.16, ease: 'power2.out' })
      .to(el, { y: 0, scaleY: 1, duration: 0.76, ease: 'elastic.out(1, 0.42)' });
  };

  return (
    <span className={className}>
      {text.split(' ').map((word, wIdx, arr) => (
        <React.Fragment key={wIdx}>
          <span className="inline-block whitespace-nowrap mr-[0.18em] last:mr-0">
            {word.split('').map((char, cIdx) => (
              // Entrance and pointer feedback use independent transforms.
              <span key={cIdx} className="hero-wave-char inline-block will-change-transform" style={{ '--beat': (cIdx + wIdx * 4) * 0.068 + 's' }}>
                <span
                  onMouseEnter={triggerElastic}
                  onPointerDown={triggerElastic}
                  className="hero-elastic-char inline-block cursor-pointer will-change-transform"
                >
                  {char}
                </span>
              </span>
            ))}
          </span>
          {wIdx < arr.length - 1 ? <span className="sr-only"> </span> : null}
        </React.Fragment>
      ))}
    </span>
  );
}

export default function Hero({ playing, onNavigate, ready = true }) {
  const heroRef = useRef(null);
  const scrimRef = useRef(null);
  const inkRef = useRef(null);

  const [stickyTop, setStickyTop] = useState(0);

  const { t } = useLanguage();
  const prefersReduced = Boolean(useReducedMotion());
  const [wordIdx, setWordIdx] = useState(0);

  const words = t.hero.rotatingWords || [];
  const activeWord = words[wordIdx % Math.max(1, words.length)] || '';

  const scrollYProgress = useVisibleScroll(heroRef, 'start start', 'end start', !prefersReduced);
  const repelLeft = useSpring(0, { stiffness: 190, damping: 17 });
  const repelRight = useSpring(0, { stiffness: 190, damping: 17 });
  const pointerX = useSpring(0, { stiffness: 95, damping: 19 });
  const pointerY = useSpring(0, { stiffness: 95, damping: 19 });
  const leftStickerX = useTransform(() => -12 * pointerX.get() + repelLeft.get());
  const rightStickerX = useTransform(() => 18 * pointerX.get() + repelRight.get());
  const leftStickerY = useTransform(() => -48 * scrollYProgress.get() - 8 * pointerY.get());
  const leftStickerRot = useTransform(scrollYProgress, [0, 1], [-5, -11]);
  const rightStickerY = useTransform(() => -76 * scrollYProgress.get() + 12 * pointerY.get());
  const rightStickerRot = useTransform(scrollYProgress, [0, 1], [4, 10]);
  const mobileLeftStickerY = useTransform(scrollYProgress, [0, 1], [0, -14]);
  const mobileRightStickerY = useTransform(scrollYProgress, [0, 1], [0, -22]);
  const stageY = useTransform(scrollYProgress, [0, 1], [0, -32]);
  const stageScale = useTransform(scrollYProgress, [0, 1], [1, 0.93]);

  const { displayText: scrambledRole, ref: roleRef } = useScrambleText(t.hero.roleScramble, {
    triggerOnView: false,
    duration: 820,
  });

  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;

    const updateStickyTop = () => {
      const vh = window.innerHeight || document.documentElement.clientHeight || 800;
      const sh = hero.offsetHeight || 0;
      setStickyTop(Math.min(0, Math.round(vh - sh)));
    };

    updateStickyTop();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateStickyTop) : null;
    if (ro) ro.observe(hero);
    window.addEventListener('resize', updateStickyTop, { passive: true });

    return () => {
      if (ro) ro.disconnect();
      window.removeEventListener('resize', updateStickyTop);
    };
  }, []);

  // Rotating word ticker
  useEffect(() => {
    if (!playing || prefersReduced || words.length < 2) return;
    const id = setInterval(() => {
      setWordIdx((prev) => (prev + 1) % words.length);
    }, 3000);
    return () => clearInterval(id);
  }, [playing, prefersReduced, words.length]);

  useEffect(() => {
    setWordIdx(0);
  }, [t]);

  // Autonomous right-side telemetry ink ribbon (keeps left H1 clear while CustomCursor handles global mouse ink)
  useEffect(() => {
    const hero = heroRef.current;
    const canvas = inkRef.current;
    if (!hero || !canvas || !playing) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 1;
    let height = 1;
    let dpr = 1;
    const points = [];
    let lastTouchMs = -10000;
    let lastFrame = 0;
    let animId = null;
    let dirty = null;
    const startMs = performance.now();

    const syncSize = () => {
      width = Math.max(1, hero.clientWidth);
      height = Math.max(1, hero.clientHeight);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      dirty = null;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    };
    syncSize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncSize) : null;
    if (ro) ro.observe(hero);

    const pushPoint = (x, y, life) => {
      const last = points[points.length - 1];
      if (last && Math.hypot(x - last.x, y - last.y) <= 3) return;
      points.push({ x, y, life });
      if (points.length > 36) points.shift();
    };

    const onPointerMove = (e) => {
      if (e.pointerType === 'mouse') return;
      const rect = hero.getBoundingClientRect();
      lastTouchMs = performance.now();
      pushPoint(e.clientX - rect.left, e.clientY - rect.top, 1);
    };
    hero.addEventListener('pointermove', onPointerMove, { passive: true });

    const frame = (now) => {
      animId = requestAnimationFrame(frame);

      const elapsed = Math.min(50, now - lastFrame);
      lastFrame = now;
      if (now - lastTouchMs > 1800) {
        const ts = (now - startMs) / 1000;
        const idleXRatio =
          width < 768
            ? 0.5 + 0.3 * Math.sin(ts * 0.95)
            : 0.9 + 0.055 * Math.sin(ts * 0.95);
        const idleYRatio =
          width < 768
            ? 0.8 + 0.045 * Math.sin(ts * 1.65)
            : 0.44 + 0.18 * Math.sin(ts * 1.65);
        pushPoint(width * idleXRatio, height * idleYRatio, 0.78);
      }

      let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
      for (let i = points.length - 1; i >= 0; i--) {
        const point = points[i];
        point.life -= elapsed * 0.00144;
        if (point.life <= 0) {
          points.splice(i, 1);
          continue;
        }
        left = Math.min(left, point.x);
        right = Math.max(right, point.x);
        top = Math.min(top, point.y);
        bottom = Math.max(bottom, point.y);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (dirty) {
        ctx.clearRect(dirty.x, dirty.y, dirty.width, dirty.height);
        dirty = null;
      }
      if (points.length < 2) return;
      const maxW = width < 768 ? 16 : 24;
      // The curve stays inside its control points, plus round caps and antialiasing.
      const pad = maxW / 2 + 2;
      dirty = { x: left - pad, y: top - pad, width: right - left + 2 * pad, height: bottom - top + 2 * pad };
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const headLife = points[points.length - 1]?.life ?? 1;
      ctx.globalAlpha = Math.min(1, headLife * 1.25);

      for (let i = 1; i < points.length; i++) {
        const curr = points[i];
        const prev = points[i - 1];
        const next = points[i + 1];
        const life = Math.max(0, Math.min(1, curr.life));
        const p0x = i === 1 ? prev.x : (prev.x + curr.x) * 0.5;
        const p0y = i === 1 ? prev.y : (prev.y + curr.y) * 0.5;
        const p1x = !next ? curr.x : (curr.x + next.x) * 0.5;
        const p1y = !next ? curr.y : (curr.y + next.y) * 0.5;

        ctx.strokeStyle = '#D2FF00';
        ctx.lineWidth = maxW * Math.pow(life, 1.35);
        ctx.beginPath();
        ctx.moveTo(p0x, p0y);
        ctx.quadraticCurveTo(curr.x, curr.y, p1x, p1y);
        ctx.stroke();
      }
      for (let i = 1; i < points.length; i++) {
        const curr = points[i];
        const prev = points[i - 1];
        const next = points[i + 1];
        const life = Math.max(0, Math.min(1, curr.life));
        const p0x = i === 1 ? prev.x : (prev.x + curr.x) * 0.5;
        const p0y = i === 1 ? prev.y : (prev.y + curr.y) * 0.5;
        const p1x = !next ? curr.x : (curr.x + next.x) * 0.5;
        const p1y = !next ? curr.y : (curr.y + next.y) * 0.5;

        ctx.strokeStyle = '#11120E';
        ctx.lineWidth = 1.6 * Math.pow(life, 0.8);
        ctx.beginPath();
        ctx.moveTo(p0x, p0y);
        ctx.quadraticCurveTo(curr.x, curr.y, p1x, p1y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };
    animId = requestAnimationFrame(frame);

    return () => {
      if (animId) cancelAnimationFrame(animId);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (ro) ro.disconnect();
      hero.removeEventListener('pointermove', onPointerMove);
    };
  }, [playing]);

  // Entrance and scroll use separate transform properties so a quick swipe can interrupt the intro.
  React.useLayoutEffect(() => {
    if (!heroRef.current || !ready) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let removeReset;
    const ctx = gsap.context(() => {
      const hero = heroRef.current;
      const lines = gsap.utils.toArray('.hero-line-inner', hero);
      const letters = gsap.utils.toArray('.hero-wave-char', hero);
      const next = hero.nextElementSibling;
      const intro = gsap.timeline({ defaults: { ease: 'power4.out' } });
      intro
        .fromTo(letters,
          { y: i => letters[i].offsetHeight * 1.12, rotation: 8, transformOrigin: 'bottom left' },
          { y: 0, rotation: 0, duration: 0.82, stagger: 0.026 })
        .fromTo(lines.slice(1),
          { yPercent: 112, skewY: 3 },
          { yPercent: 0, skewY: 0, duration: 0.91, stagger: 0.115, clearProps: 'transform' }, 0.24)
        .fromTo('.hero-bottom-item',
          { y: 18, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.62, stagger: 0.055, clearProps: 'transform,opacity' }, 0.42);

      // Move the masks on scroll so hover and entrance transforms stay independent.
      if (next) {
        const setSkew = gsap.quickTo(hero.querySelector('h1'), 'skewX', { duration: 0.25, ease: 'power3.out' });
        ScrollTrigger.create({
          trigger: next, start: 'top bottom', end: 'top top',
          onUpdate: self => setSkew(gsap.utils.clamp(-3, 3, self.getVelocity() / -700)),
          onToggle: self => { if (!self.isActive) setSkew(0); },
        });
        const reset = () => setSkew(0);
        ScrollTrigger.addEventListener('scrollEnd', reset);
        removeReset = () => ScrollTrigger.removeEventListener('scrollEnd', reset);
        // The name opens out from its centre as the next section covers the hero.
        gsap.to(letters, {
          x: (i) => (i - (letters.length - 1) / 2) * Math.min(hero.clientWidth * 0.008, 10),
          yPercent: i => -12 - 4 * Math.abs(i - (letters.length - 1) / 2),
          ease: 'power2.in',
          scrollTrigger: {
            trigger: next, start: 'top 98%', end: 'top 43%',
            scrub: 0.18, invalidateOnRefresh: true,
          },
        });
        gsap.to(lines.map(line => line.parentElement), {
          xPercent: i => (i === 1 ? -1 : 1) * (hero.clientWidth < 768 ? 6 : 13),
          stagger: 0.045, ease: 'power1.in',
          scrollTrigger: {
            trigger: next, start: 'top bottom', end: 'top 18%',
            scrub: 0.24, invalidateOnRefresh: true,
          },
        });
      }

      if (scrimRef.current) {
        const nextSection = heroRef.current.nextElementSibling;
        gsap.fromTo(
          scrimRef.current,
          { opacity: 0 },
          {
            opacity: 0.58,
            ease: 'none',
            immediateRender: false,
            scrollTrigger: {
              trigger: nextSection || heroRef.current,
              start: 'top bottom',
              end: 'top top',
              scrub: true,
              invalidateOnRefresh: true,
              onLeaveBack: () => {
                if (scrimRef.current) {
                  gsap.set(scrimRef.current, { opacity: 0 });
                }
              },
            },
          }
        );
      }
    }, heroRef);

    return () => {
      removeReset?.();
      ctx.revert();
    };
  }, [ready, t]);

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
      data-idle={playing || undefined}
      ref={heroRef}
      onPointerMove={e => {
        if (prefersReduced || e.pointerType !== 'mouse') return;
        const repel = (x, y) => {
          const dx = e.clientX - x;
          const proximity = Math.max(0, 1 - Math.hypot(dx, e.clientY - y) / 185);
          return -Math.tanh(dx / 42) * proximity * 32;
        };
        repelLeft.set(repel(innerWidth * 0.12, innerHeight * 0.23));
        repelRight.set(repel(innerWidth * 0.88, innerHeight * 0.7));
        pointerX.set(2 * e.clientX / window.innerWidth - 1);
        pointerY.set(2 * e.clientY / window.innerHeight - 1);
      }}
      onPointerLeave={() => {
        repelLeft.set(0);
        repelRight.set(0);
        pointerX.set(0);
        pointerY.set(0);
      }}
      data-canvas-theme="light"
      data-sticky-underlay="true"
      style={{ top: `${stickyTop}px`, visibility: ready || prefersReduced ? undefined : 'hidden' }}
      className="sticky motion-reduce:relative motion-reduce:!top-auto isolate z-10 min-h-[100dvh] w-full bg-[#F2F2EC] text-[#11120E] pt-20 md:pt-24 pb-4 sm:pb-5 px-4 sm:px-8 flex flex-col justify-between overflow-hidden"
    >
      <ContourField variant="stone" />

      <div
        data-thread-anchor="hero-start"
        aria-hidden="true"
        className="hidden md:block pointer-events-none absolute right-4 top-28 w-2 h-2"
      />
      <div
        data-thread-anchor="hero-margin"
        aria-hidden="true"
        className="hidden md:block pointer-events-none absolute right-4 top-[68%] w-2 h-2"
      />

      <canvas
        ref={inkRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[5]"
      />

      {/* Habito curtain-parallax dimming scrim on exit */}
      <div
        ref={scrimRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-30 bg-[#11120E] opacity-0"
      />

      <motion.div
        aria-hidden="true"
        style={prefersReduced ? undefined : { x: leftStickerX, y: leftStickerY, rotate: leftStickerRot }}
        className="hidden md:flex pointer-events-none select-none absolute left-[4%] lg:left-[7%] top-[21%] z-20"
      >
        <span className="hx-sticker-hop dx-sticker-badge rounded-full bg-[#D2FF00] text-[#11120E] px-3.5 py-1.5 inline-flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.1em]">
          <span className="w-2 h-2 rounded-full bg-[#11120E]" />
          <span>BANDUNG, ID</span>
        </span>
      </motion.div>

      <motion.div
        aria-hidden="true"
        style={prefersReduced ? undefined : { x: rightStickerX, y: rightStickerY, rotate: rightStickerRot }}
        className="hidden md:flex pointer-events-none select-none absolute right-[4%] lg:right-[7%] top-[67%] z-20"
      >
        <span className="hx-sticker-hop hx-sticker-hop-alt dx-sticker-badge rounded-xl bg-white text-[#11120E] px-3.5 py-1.5 inline-flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.1em]">
          <span className="w-2 h-2 rounded-full bg-[#D2FF00] border border-[#11120E]" />
          <span>06 LIVE SYSTEMS</span>
        </span>
      </motion.div>

      <motion.div
        style={prefersReduced ? undefined : { y: stageY, scale: stageScale }}
        className="relative z-10 max-w-[1440px] w-full mx-auto flex-1 flex flex-col justify-between gap-3 md:gap-5 origin-center will-change-transform"
      >
        <div className="my-auto flex flex-col items-center text-center space-y-4 sm:space-y-6 py-2">
          <span
            ref={roleRef}
            className="hero-bottom-item block font-mono text-[11px] sm:text-xs font-semibold uppercase tracking-[0.14em] text-[#282B1E]"
          >
            {scrambledRole}
          </span>

          <h1 data-loop=""
            aria-label={`${t.hero.headlineLine1} ${t.hero.headlineLine2Left} ${activeWord} ${t.hero.headlineLine3}`}
            className="kx-display tracking-[-0.02em] text-[#11120E] text-center"
          >
            <span className="block overflow-hidden pt-[0.06em] pb-[0.04em] text-[clamp(3rem,9.5vw,8.75rem)] leading-[0.86]">
              <span className="hero-line-inner block">
                <ElasticHeadline text={t.hero.headlineLine1} />
              </span>
            </span>

            <span className="block overflow-hidden pt-[0.08em] pb-[0.12em] text-[clamp(1.9rem,5.2vw,4.6rem)] leading-[1.06]">
              <span className="hero-line-inner flex flex-col sm:flex-row sm:flex-wrap items-center justify-center sm:gap-x-4 gap-y-1.5">
                <span className="ln-serif italic text-[#282B1E]">{t.hero.headlineLine2Left}</span>
                <motion.span
                  layout
                  transition={prefersReduced ? { duration: 0 } : { type: 'spring', stiffness: 360, damping: 30 }}
                  className="relative inline-grid grid-cols-1 grid-rows-1 place-items-center overflow-hidden align-bottom dx-sticker-badge rounded-xl bg-[#D2FF00] text-[#11120E] px-[0.22em] py-[0.02em] leading-[1.0]"
                >
                  <AnimatePresence initial={false} mode="popLayout">
                    <motion.span
                      key={activeWord}
                      initial={prefersReduced ? false : { y: '105%', rotateX: -65, opacity: 0 }}
                      animate={{ y: '0%', rotateX: 0, opacity: 1 }}
                      exit={prefersReduced ? undefined : { y: '-105%', rotateX: 65, opacity: 0 }}
                      transition={prefersReduced ? { duration: 0 } : { duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                      className="col-start-1 row-start-1 inline-block whitespace-nowrap"
                    >
                      {activeWord}
                    </motion.span>
                  </AnimatePresence>
                </motion.span>
              </span>
            </span>

            <span className="block overflow-hidden pt-[0.02em] pb-[0.08em] text-[clamp(1.9rem,5.2vw,4.6rem)] leading-[1.06] text-[#282B1E]">
              <span className="hero-line-inner block ln-serif italic">{t.hero.headlineLine3}</span>
            </span>
          </h1>

          <p className="hero-bottom-item text-sm sm:text-base text-[#4D5142] max-w-[54ch] mx-auto text-center leading-relaxed">
            {t.hero.subtext}
          </p>

          {/* Mobile animated tilted stickers matching desktop BANDUNG, ID & 06 LIVE SYSTEMS */}
          <div
            aria-hidden="true"
            className="hero-bottom-item flex md:hidden flex-wrap items-center justify-center gap-3.5 pt-2 pb-1 pointer-events-none select-none"
          >
            <motion.div
              style={
                prefersReduced
                  ? { rotate: -5 }
                  : { y: mobileLeftStickerY, rotate: leftStickerRot }
              }
            >
              <span className="hx-sticker-hop dx-sticker-badge rounded-full bg-[#D2FF00] text-[#11120E] px-3 py-1.5 inline-flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.1em]">
                <span className="w-2 h-2 rounded-full bg-[#11120E]" />
                <span>BANDUNG, ID</span>
              </span>
            </motion.div>

            <motion.div
              style={
                prefersReduced
                  ? { rotate: 4 }
                  : { y: mobileRightStickerY, rotate: rightStickerRot }
              }
              className="mt-1.5"
            >
              <span className="hx-sticker-hop hx-sticker-hop-alt dx-sticker-badge rounded-xl bg-white text-[#11120E] px-3 py-1.5 inline-flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.1em]">
                <span className="w-2 h-2 rounded-full bg-[#D2FF00] border border-[#11120E]" />
                <span>06 LIVE SYSTEMS</span>
              </span>
            </motion.div>
          </div>
        </div>

        {/* Bottom HUD bar padded on right above md so fixed FloatingQuickPill never overlaps controls */}
        <div className="hero-bottom-bar flex items-center justify-between md:justify-start gap-2 sm:gap-3.5 pt-2.5 border-t border-[#282B1E]/15 md:pr-[280px]">
          <motion.a
            href={REHAT_PLAY_URL}
            target="_blank"
            rel="noopener noreferrer"
            whileHover={prefersReduced ? undefined : { y: -2, scale: 1.02 }}
            whileTap={prefersReduced ? undefined : { scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 360, damping: 24 }}
            className="hero-bottom-item group flex items-center gap-2.5 p-1.5 pr-3 rounded-xl bg-white border-[2px] border-[#11120E] hover:bg-[#D2FF00] transition-colors min-w-0 max-w-[calc(100%-108px)] md:max-w-none"
          >
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-[#11120E] p-1 flex items-center justify-center shrink-0 overflow-hidden">
              <img
                src="./projects/rehat.webp"
                alt="Rehat Mobile App"
                width="32"
                height="32"
                className="w-full h-full object-contain rounded-md group-hover:scale-105 transition-transform"
              />
            </div>
            <div className="min-w-0">
              <div className="font-mono text-[9px] sm:text-[10px] uppercase tracking-[0.08em] text-[#282B1E] font-bold truncate">
                {t.hero.activeCardBadge}
              </div>
              <p className="text-[11px] sm:text-sm font-semibold text-[#11120E] truncate">
                {t.hero.activeCardTitle}
              </p>
            </div>
          </motion.a>

          <a
            href="#experience"
            onClick={(e) => handleNav(e, '#experience')}
            className="hero-bottom-item dx-dir-link inline-flex items-center gap-1.5 font-mono text-[10px] sm:text-xs font-semibold uppercase tracking-[0.08em] text-[#282B1E] hover:text-[#11120E] transition-colors py-2 min-h-[44px] whitespace-nowrap shrink-0"
          >
            <span>{t.hero.expJump}</span>
            <ArrowDown weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>
      </motion.div>
    </section>
  );
}
