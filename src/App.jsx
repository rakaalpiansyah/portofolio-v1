import useDepth from './hooks/useDepth';
import useAmbientMotion from './hooks/useAmbientMotion';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import { firstPaint, playEntrance } from './firstPaint';
import CustomCursor from './components/CustomCursor';
import KineticThread from './components/KineticThread';
import Navbar from './components/Navbar';
import FloatingQuickPill from './components/FloatingQuickPill';
import PortfolioPet from './components/PortfolioPet';
import Hero from './components/Hero';
import About from './components/About';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { ScrollControlProvider, useScrollControl } from './context/ScrollControlContext';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

function PortfolioShell() {
  const wrapperRef = useRef(null);
  const topSentinelRef = useRef(null);
  const syncThemeFnRef = useRef(null);
  const refreshFrame = useRef(null);
  const [activeTheme, setActiveTheme] = useState('light');
  const [activeSection, setActiveSection] = useState('hero');
  const [preloaderDone, setPreloaderDone] = useState(false);
  const [sections, setSections] = useState(null);
  const mounted = Boolean(sections);
  const pendingTarget = useRef(null);
  const { lang, t } = useLanguage();
  const { lenisRef, scrollToTarget, scrollToTop, hasModalOpen } = useScrollControl();
  useDepth(wrapperRef, mounted);
  const motionStopped = useAmbientMotion(wrapperRef, hasModalOpen);

  useEffect(() => {
    const root = wrapperRef.current.parentElement;
    if (!root.dataset.introEnd) firstPaint(root, lang, playEntrance);
    root.dataset.interactive = 'true';
    root.dispatchEvent(new Event('interactive'));
    const timer = setTimeout(() => setPreloaderDone(true), Math.max(0, +root.dataset.introEnd - performance.now()));
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    let active = true;
    import('./PortfolioSections').then(module => {
      if (!active) return;
      React.startTransition(() => setSections(module));
    });
    return () => { active = false; };
  }, []);

  const navigate = useCallback(target => {
    if (!mounted && target !== '#hero') {
      pendingTarget.current = target;
      return;
    }
    scrollToTarget(target);
  }, [mounted, scrollToTarget]);

  // Language changes rebuild multiple pinned sections in the same React commit.
  const scheduleRefresh = useCallback(() => {
    if (refreshFrame.current !== null) return;
    refreshFrame.current = requestAnimationFrame(() => {
      refreshFrame.current = null;
      ScrollTrigger.refresh();
    });
  }, []);

  useEffect(() => {
    const cancelPendingRefresh = () => {
      cancelAnimationFrame(refreshFrame.current);
      refreshFrame.current = null;
    };
    ScrollTrigger.addEventListener('refresh', cancelPendingRefresh);
    if (mounted) document.fonts?.addEventListener('loadingdone', scheduleRefresh);
    return () => {
      cancelPendingRefresh();
      ScrollTrigger.removeEventListener('refresh', cancelPendingRefresh);
      document.fonts?.removeEventListener('loadingdone', scheduleRefresh);
    };
  }, [mounted, scheduleRefresh]);

  // Touch already scrolls natively. Keep Lenis's non-passive handlers off that path.
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion || window.matchMedia('(pointer: coarse)').matches) return;

    let isDisposed = false;
    let updateLenis = null;

    const initLenis = async () => {
      if (isDisposed || lenisRef.current) return;
      try {
        const { default: Lenis } = await import('lenis');
        if (isDisposed) return;

        const lenis = new Lenis({
          duration: 0.9,
          easing: (x) => Math.min(1, 1.001 - Math.pow(2, -10 * x)),
          orientation: 'vertical',
          gestureOrientation: 'vertical',
          smoothWheel: true,
          wheelMultiplier: 0.95,
          touchMultiplier: 1.2,
        });

        lenisRef.current = lenis;
        lenis.on('scroll', () => {
          ScrollTrigger.update();
        });

        updateLenis = (time) => {
          lenis.raf(time * 1000);
        };

        gsap.ticker.add(updateLenis);
        gsap.ticker.lagSmoothing(0);
      } catch (err) {
        // Native scroll fallback
      }
    };

    initLenis();

    return () => {
      isDisposed = true;
      if (updateLenis) gsap.ticker.remove(updateLenis);
      if (lenisRef.current) {
        lenisRef.current.destroy();
        lenisRef.current = null;
      }
    };
  }, [lenisRef]);

  // Sync active canvas theme & section ID using pin-spacer bounds + Lenis scroll callback
  useEffect(() => {
    if (!mounted) return;
    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    const syncActiveCanvas = () => {
      const themeSections = Array.from(wrapper.querySelectorAll('[data-canvas-theme]'));
      const probeY = 36;

      for (let i = themeSections.length - 1; i >= 0; i--) {
        const sec = themeSections[i];
        const host = sec.closest('.pin-spacer') || sec;
        const rect = host.getBoundingClientRect();
        if (rect.top <= probeY && rect.bottom > probeY) {
          const nextTheme = sec.getAttribute('data-canvas-theme') || 'light';
          const nextId = sec.getAttribute('id') || 'hero';
          setActiveTheme((prev) => (prev === nextTheme ? prev : nextTheme));
          setActiveSection((prev) => (prev === nextId ? prev : nextId));
          return;
        }
      }

      if (window.scrollY < 40 && themeSections[0]) {
        setActiveTheme(themeSections[0].getAttribute('data-canvas-theme') || 'light');
        setActiveSection(themeSections[0].getAttribute('id') || 'hero');
      }
    };

    let rafId = null;
    const scheduleSync = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = null;
        syncActiveCanvas();
      });
    };

    syncThemeFnRef.current = scheduleSync;

    const triggers = Array.from(wrapper.querySelectorAll('[data-canvas-theme]')).map((sec) => {
      return ScrollTrigger.create({
        trigger: sec,
        start: 'top 36px',
        end: 'bottom 36px',
        onToggle: (self) => {
          if (self.isActive) scheduleSync();
        },
      });
    });

    syncActiveCanvas();
    window.addEventListener('resize', scheduleSync, { passive: true });
    window.addEventListener('kx-theme-change', scheduleSync);
    ScrollTrigger.addEventListener('refresh', scheduleSync);
    ScrollTrigger.addEventListener('scrollEnd', scheduleSync);

    scheduleRefresh();
    if (pendingTarget.current) {
      scrollToTarget(pendingTarget.current);
      pendingTarget.current = null;
    }

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      syncThemeFnRef.current = null;
      triggers.forEach((st) => st.kill());
      window.removeEventListener('resize', scheduleSync);
      window.removeEventListener('kx-theme-change', scheduleSync);
      ScrollTrigger.removeEventListener('refresh', scheduleSync);
      ScrollTrigger.removeEventListener('scrollEnd', scheduleSync);
    };
  }, [lang, mounted, scheduleRefresh, scrollToTarget]);

  return (
    <div
      ref={wrapperRef}
      data-loops-paused={(mounted && motionStopped) || undefined}
      className="relative min-h-screen w-full overflow-x-clip bg-[#F2F2EC] text-[#11120E]"
    >
      <div
        ref={topSentinelRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 w-px h-[180px]"
      />

      <a href="#main-content" className="skip-link">
        {t.skipToContent}
      </a>

      <CustomCursor activeTheme={activeTheme} />
      <KineticThread wrapperRef={wrapperRef} activeTheme={activeTheme} lang={lang} />
      <Navbar
        activeTheme={activeTheme}
        activeSection={activeSection}
        onNavigate={navigate}
      />
      {mounted && <FloatingQuickPill topSentinelRef={topSentinelRef} />}
      <PortfolioPet stopped={motionStopped} hidden={hasModalOpen} ready={preloaderDone} />

      <main id="main-content" className="relative z-10 w-full">
        <div className="relative w-full">
          <Hero
            playing={preloaderDone && !motionStopped && activeSection === 'hero'}
            onNavigate={navigate}
          />
          <About ready={preloaderDone} />
        </div>
        {sections && <sections.Content onNavigate={scrollToTarget} scheduleRefresh={scheduleRefresh} />}
      </main>

      {sections && <sections.Footer onNavigate={scrollToTarget} onScrollTop={scrollToTop} />}

      {sections && <sections.CaseStudyDrawer />}
    </div>
  );
}

export default function App({ initialLang }) {
  return (
    <LanguageProvider initialLang={initialLang}>
      <ScrollControlProvider>
        <PortfolioShell />
      </ScrollControlProvider>
    </LanguageProvider>
  );
}
