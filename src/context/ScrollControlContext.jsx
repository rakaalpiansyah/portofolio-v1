import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

const ScrollControlContext = createContext(null);
const MODAL_LOCK_TOKENS = new Set(['menu', 'reel-modal', 'case-drawer']);
const BODY_OVERFLOW_LOCK_TOKENS = new Set(['menu']);

export function ScrollControlProvider({ children }) {
  const lenisRef = useRef(null);
  const lockTokensRef = useRef(new Set());
  const prevOverflowRef = useRef('');
  const showreelReturnElRef = useRef(null);
  const caseReturnElRef = useRef(null);

  const [hasModalOpen, setHasModalOpen] = useState(false);
  const [heroTouchLocked, setHeroTouchLocked] = useState(false);
  const [coreTouchLocked, setCoreTouchLocked] = useState(false);
  const [showreelOpen, setShowreelOpen] = useState(false);
  const [activeCaseIndex, setActiveCaseIndex] = useState(null);

  const syncScrollEngines = useCallback(() => {
    const tokens = lockTokensRef.current;
    const anyModal = Array.from(tokens).some((tok) => MODAL_LOCK_TOKENS.has(tok));
    const needsBodyOverflowLock = (!lenisRef.current && anyModal) ||
      Array.from(tokens).some(tok => BODY_OVERFLOW_LOCK_TOKENS.has(tok));
    const anyLock = tokens.size > 0;

    if (lenisRef.current) {
      if (anyLock) {
        lenisRef.current.stop();
      } else {
        lenisRef.current.start();
      }
    }

    if (typeof document !== 'undefined') {
      if (needsBodyOverflowLock) {
        if (document.body.style.overflow !== 'hidden') {
          prevOverflowRef.current = document.body.style.overflow;
        }
        document.body.style.overflow = 'hidden';
      } else if (document.body.style.overflow === 'hidden') {
        document.body.style.overflow = prevOverflowRef.current || '';
      }
    }

    setHasModalOpen(anyModal);
    setHeroTouchLocked(tokens.has('hero-canvas'));
    setCoreTouchLocked(tokens.has('core-3d'));
  }, []);

  const lockScroll = useCallback(
    (token) => {
      if (!token) return;
      lockTokensRef.current.add(token);
      syncScrollEngines();
    },
    [syncScrollEngines]
  );

  const unlockScroll = useCallback(
    (token) => {
      if (!token) return;
      lockTokensRef.current.delete(token);
      syncScrollEngines();
    },
    [syncScrollEngines]
  );

  const clearCanvasTouchLocks = useCallback(() => {
    lockTokensRef.current.delete('hero-canvas');
    lockTokensRef.current.delete('core-3d');
    syncScrollEngines();
  }, [syncScrollEngines]);

  const setHeroLock = useCallback(
    (locked) => {
      if (locked) {
        lockTokensRef.current.delete('core-3d');
        lockScroll('hero-canvas');
      } else {
        unlockScroll('hero-canvas');
      }
    },
    [lockScroll, unlockScroll]
  );

  const setCoreLock = useCallback(
    (locked) => {
      if (locked) {
        lockTokensRef.current.delete('hero-canvas');
        lockScroll('core-3d');
      } else {
        unlockScroll('core-3d');
      }
    },
    [lockScroll, unlockScroll]
  );

  const openShowreel = useCallback(
    (triggerEl = null) => {
      showreelReturnElRef.current = triggerEl || document.activeElement;
      clearCanvasTouchLocks();
      setActiveCaseIndex(null);
      unlockScroll('case-drawer');
      setShowreelOpen(true);
      lockScroll('reel-modal');
    },
    [clearCanvasTouchLocks, lockScroll, unlockScroll]
  );

  const closeShowreel = useCallback(
    ({ restoreFocus = true } = {}) => {
      setShowreelOpen(false);
      unlockScroll('reel-modal');
      if (restoreFocus) {
        const el = showreelReturnElRef.current;
        showreelReturnElRef.current = null;
        if (el && typeof el.focus === 'function' && el.isConnected) {
          setTimeout(() => el.focus(), 40);
        }
      }
    },
    [unlockScroll]
  );

  const openCaseStudy = useCallback(
    (idx, triggerEl = null) => {
      caseReturnElRef.current = triggerEl || document.activeElement;
      clearCanvasTouchLocks();
      setShowreelOpen(false);
      unlockScroll('reel-modal');
      setActiveCaseIndex(idx);
      lockScroll('case-drawer');
    },
    [clearCanvasTouchLocks, lockScroll, unlockScroll]
  );

  const closeCaseStudy = useCallback(() => {
    setActiveCaseIndex(null);
    unlockScroll('case-drawer');
    const el = caseReturnElRef.current || showreelReturnElRef.current;
    caseReturnElRef.current = null;
    if (el && typeof el.focus === 'function' && el.isConnected) {
      setTimeout(() => el.focus(), 40);
    }
  }, [unlockScroll]);

  const inspectFromReel = useCallback(
    (idx) => {
      // Transfer focus back to the Hero showreel trigger once the case drawer closes
      caseReturnElRef.current = showreelReturnElRef.current;
      showreelReturnElRef.current = null;
      setShowreelOpen(false);
      unlockScroll('reel-modal');
      requestAnimationFrame(() => {
        setActiveCaseIndex(idx);
        lockScroll('case-drawer');
      });
    },
    [lockScroll, unlockScroll]
  );

  const scrollToTarget = useCallback(
    (selectorOrEl) => {
      lockTokensRef.current.delete('menu');
      clearCanvasTouchLocks();
      const target =
        typeof selectorOrEl === 'string' ? document.querySelector(selectorOrEl) : selectorOrEl;
      if (!target) return;

      const host = target.hasAttribute?.('data-sticky-underlay')
        ? target.parentElement || target
        : target.closest('.pin-spacer') || target;
      const targetY = Math.max(0, Math.round(host.getBoundingClientRect().top + window.scrollY));

      if (typeof selectorOrEl === 'string' && selectorOrEl.startsWith('#') && window.history?.replaceState) {
        window.history.replaceState(null, '', selectorOrEl);
      }

      if (lenisRef.current) {
        lenisRef.current.start();
        lenisRef.current.resize();
        lenisRef.current.scrollTo(targetY, { duration: 1.0, force: true });
      } else {
        window.scrollTo({ top: targetY, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
      }
    },
    [clearCanvasTouchLocks]
  );

  const scrollToTop = useCallback(() => {
    lockTokensRef.current.delete('menu');
    clearCanvasTouchLocks();
    if (window.history?.replaceState) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    if (lenisRef.current) {
      lenisRef.current.start();
      lenisRef.current.scrollTo(0, { duration: 1.1, force: true });
    } else {
      window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    }
  }, [clearCanvasTouchLocks]);

  useEffect(() => {
    return () => {
      if (typeof document !== 'undefined') {
        document.body.style.overflow = prevOverflowRef.current || '';
      }
    };
  }, []);

  return (
    <ScrollControlContext.Provider
      value={{
        lenisRef,
        hasModalOpen,
        heroTouchLocked,
        coreTouchLocked,
        showreelOpen,
        activeCaseIndex,
        lockScroll,
        unlockScroll,
        clearCanvasTouchLocks,
        setHeroLock,
        setCoreLock,
        openShowreel,
        closeShowreel,
        openCaseStudy,
        closeCaseStudy,
        inspectFromReel,
        scrollToTarget,
        scrollToTop,
      }}
    >
      {children}
    </ScrollControlContext.Provider>
  );
}

export function useScrollControl() {
  const ctx = useContext(ScrollControlContext);
  if (!ctx) {
    throw new Error('useScrollControl must be used within a ScrollControlProvider');
  }
  return ctx;
}
