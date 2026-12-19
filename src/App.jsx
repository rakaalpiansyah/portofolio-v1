import useDepth from './hooks/useDepth';
import useAmbientMotion from './hooks/useAmbientMotion';
import './ambient.css';
import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import Preloader from './components/Preloader';
import CustomCursor from './components/CustomCursor';
import KineticThread from './components/KineticThread';
import Navbar from './components/Navbar';
import FloatingQuickPill from './components/FloatingQuickPill';
import PortfolioPet from './components/PortfolioPet';
import CaseStudyDrawer from './components/CaseStudyDrawer';
import Hero from './components/Hero';
import About from './components/About';
import Experience from './components/Experience';
import Capabilities from './components/Capabilities';
import Projects from './components/Projects';
import Process from './components/Process';
import Contact from './components/Contact';
import Footer from './components/Footer';
import CurvedTransition from './components/CurvedTransition';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { ScrollControlProvider, useScrollControl } from './context/ScrollControlContext';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

function PortfolioShell() {
  const wrapperRef = useRef(null);
  const topSentinelRef = useRef(null);
  const syncThemeFnRef = useRef(null);
  const [activeTheme, setActiveTheme] = useState('light');
  const [activeSection, setActiveSection] = useState('hero');
  const [preloaderDone, setPreloaderDone] = useState(() => {
    if (typeof window === 'undefined') return true;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
    if (
      typeof navigator !== 'undefined' &&
      /bot|crawl|spider|slurp|googlebot|bingbot|yandex|duckduckbot|baiduspider|lighthouse|pagespeed|gtmetrix|facebookexternalhit|linkedinbot|whatsapp|twitterbot|applebot|perplexity|claudebot|gptbot|oai-searchbot/i.test(
        navigator.userAgent || ''
      )
    ) {
      return true;
    }
    try {
      return sessionStorage.getItem('raka_preloader_done') === '1';
    } catch (err) {
      return false;
    }
  });
  const { lang, t } = useLanguage();
  const { lenisRef, scrollToTarget, scrollToTop, hasModalOpen } = useScrollControl();
  useDepth(wrapperRef);
  const ambient = useAmbientMotion(wrapperRef, hasModalOpen);

  // Initialize Lenis smooth scroll synced to GSAP ScrollTrigger
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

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

    // The webfont stylesheet can arrive after fonts.ready and change a pinned track's height.
    let refreshTimer;
    let disposed = false;
    const scheduleRefresh = () => {
      if (disposed) return;
      clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => {
        ScrollTrigger.refresh();
        scheduleSync();
      }, 100);
    };
    document.fonts?.addEventListener('loadingdone', scheduleRefresh);
    document.fonts?.ready.then(scheduleRefresh);
    scheduleRefresh();

    return () => {
      disposed = true;
      document.fonts?.removeEventListener('loadingdone', scheduleRefresh);
      clearTimeout(refreshTimer);
      if (rafId) cancelAnimationFrame(rafId);
      syncThemeFnRef.current = null;
      triggers.forEach((st) => st.kill());
      window.removeEventListener('resize', scheduleSync);
      window.removeEventListener('kx-theme-change', scheduleSync);
      ScrollTrigger.removeEventListener('refresh', scheduleSync);
      ScrollTrigger.removeEventListener('scrollEnd', scheduleSync);
    };
  }, [lang]);

  return (
    <div
      ref={wrapperRef}
      data-loops-paused={ambient.stopped || undefined}
      className="relative min-h-screen w-full overflow-x-clip bg-[#F2F2EC] text-[#11120E]"
    >
      <div
        ref={topSentinelRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 w-px h-[180px]"
      />

      <Preloader onComplete={() => setPreloaderDone(true)} />

      <a href="#main-content" className="skip-link">
        {t.skipToContent}
      </a>

      <CustomCursor activeTheme={activeTheme} />
      <KineticThread wrapperRef={wrapperRef} activeTheme={activeTheme} lang={lang} />
      <Navbar
        ambient={ambient}
        activeTheme={activeTheme}
        activeSection={activeSection}
        onNavigate={scrollToTarget}
      />
      <FloatingQuickPill topSentinelRef={topSentinelRef} />
      {preloaderDone && <PortfolioPet stopped={ambient.stopped} hidden={hasModalOpen} />}

      <main id="main-content" className="relative z-10 w-full">
        <div className="relative w-full">
          <Hero
            playing={preloaderDone && !ambient.stopped && activeSection === 'hero'}
            onNavigate={scrollToTarget}
            ready={preloaderDone}
          />
          <About />
        </div>
        <CurvedTransition fromColor="#282B1E" toColor="#F2F2EC" />
        <Experience />
        <div className="relative w-full">
          <Capabilities onNavigate={scrollToTarget} />
          <Projects />
        </div>
        <CurvedTransition fromColor="#11120E" toColor="#F2F2EC" />
        <Process />
        <Contact />
      </main>

      <Footer onNavigate={scrollToTarget} onScrollTop={scrollToTop} />

      <CaseStudyDrawer />
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <ScrollControlProvider>
        <PortfolioShell />
      </ScrollControlProvider>
    </LanguageProvider>
  );
}
