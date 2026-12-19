import React, { useState, useEffect, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { X, ArrowUpRight, Pause, Play } from '@phosphor-icons/react';
import { useLanguage } from '../context/LanguageContext';
import { useScrollControl } from '../context/ScrollControlContext';
import { Z_INDEX } from '../constants/zIndex';
import ContourField from './ContourField';

function RollLink({ href, label, onClick, isActive = false, className = '' }) {
  return (
    <a
      href={href}
      onClick={onClick}
      aria-current={isActive ? 'location' : undefined}
      className={`dx-dir-link kx-roll-link h-5 leading-5 text-xs font-semibold uppercase tracking-[0.08em] px-1 ${className}`}
    >
      <span className="kx-roll-track">
        <span className="flex items-center h-5 leading-5 whitespace-nowrap">{label}</span>
        <span aria-hidden="true" className="flex items-center h-5 leading-5 whitespace-nowrap">
          {label}
        </span>
      </span>
    </a>
  );
}

const MenuLocalClock = React.memo(function MenuLocalClock() {
  const [bandungTime, setBandungTime] = useState('');

  useEffect(() => {
    const updateClock = () => {
      try {
        const formatted = new Intl.DateTimeFormat('en-GB', {
          timeZone: 'Asia/Jakarta',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        }).format(new Date());
        setBandungTime(`${formatted} WIB`);
      } catch (e) {
        setBandungTime('WIB');
      }
    };
    updateClock();
    const id = setInterval(updateClock, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <span className="font-mono text-sm font-semibold tabular-nums text-[#F2F2EC]">
      {bandungTime}
    </span>
  );
});

export default function Navbar({ ambient, activeTheme = 'light', activeSection = 'hero', onNavigate }) {
  const { lang, setLang, t } = useLanguage();
  const { lockScroll, unlockScroll } = useScrollControl();
  const prefersReduced = useReducedMotion();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const overlayRef = useRef(null);
  const menuBtnRef = useRef(null);
  const closeBtnRef = useRef(null);
  const sentinelRef = useRef(null);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || typeof IntersectionObserver === 'undefined') return;

    const obs = new IntersectionObserver(
      (entries) => {
        setScrolled(!entries[0].isIntersecting);
      },
      { threshold: 0.01 }
    );
    obs.observe(sentinel);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (!menuOpen) {
      unlockScroll('menu');
      return;
    }

    lockScroll('menu');
    const focusTimer = setTimeout(() => closeBtnRef.current?.focus(), 80);

    return () => {
      clearTimeout(focusTimer);
      unlockScroll('menu');
    };
  }, [menuOpen, lockScroll, unlockScroll]);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && menuOpen) {
        setMenuOpen(false);
        menuBtnRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  const handleLinkClick = (e, href) => {
    e.preventDefault();
    const wasMenuOpen = menuOpen;
    if (wasMenuOpen) {
      unlockScroll('menu');
      setMenuOpen(false);
    }
    const navigateNow = () => {
      if (onNavigate) {
        onNavigate(href);
      } else {
        document.querySelector(href)?.scrollIntoView({ behavior: 'smooth' });
      }
    };
    if (wasMenuOpen) {
      requestAnimationFrame(navigateNow);
    } else {
      navigateNow();
    }
  };

  const navItems = [
    { href: '#about', label: t.nav.about },
    { href: '#experience', label: t.nav.experience },
    { href: '#capabilities', label: t.nav.capabilities },
    { href: '#projects', label: t.nav.projects },
    { href: '#process', label: t.nav.process },
    { href: '#contact', label: t.nav.contact },
  ];

  const normalizedActive = activeSection === 'manifesto' ? 'projects' : activeSection;

  const themeClasses = {
    light: {
      bar: scrolled
        ? 'bg-[#F2F2EC]/75 backdrop-blur-md border-b border-[#282B1E]/15 text-[#11120E]'
        : 'bg-[#F2F2EC]/50 backdrop-blur-md border-b border-[#282B1E]/10 text-[#11120E]',
      hover: 'hover:text-[#282B1E]',
      pillWrap: 'border-[#282B1E]/25 bg-white/85',
      langBgActive: 'bg-[#282B1E]',
      langTextActive: 'text-[#D2FF00]',
      langIdle: 'text-[#4D5142] hover:text-[#11120E]',
      menuBtn: 'bg-white text-[#11120E] hover:bg-[#D2FF00]',
    },
    dark: {
      bar: scrolled
        ? 'bg-[#282B1E]/75 backdrop-blur-md border-b border-[#D2FF00]/20 text-[#F2F2EC]'
        : 'bg-[#282B1E]/55 backdrop-blur-md text-[#F2F2EC]',
      hover: 'hover:text-[#D2FF00]',
      pillWrap: 'border-[#F2F2EC]/25 bg-[#161812]/85',
      langBgActive: 'bg-[#D2FF00]',
      langTextActive: 'text-[#11120E]',
      langIdle: 'text-[#B6BAAB] hover:text-[#F2F2EC]',
      menuBtn: 'bg-[#161812] text-[#F2F2EC] hover:bg-[#D2FF00] hover:text-[#11120E]',
    },
    accent: {
      bar: scrolled
        ? 'bg-[#D2FF00]/82 backdrop-blur-md border-b border-[#11120E]/20 text-[#11120E]'
        : 'bg-[#D2FF00]/78 backdrop-blur-md text-[#11120E]',
      hover: 'hover:opacity-75',
      pillWrap: 'border-[#11120E]/25 bg-[#F2F2EC]/90',
      langBgActive: 'bg-[#11120E]',
      langTextActive: 'text-[#D2FF00]',
      langIdle: 'text-[#282B1E] hover:text-[#11120E]',
      menuBtn: 'bg-[#F2F2EC] text-[#11120E] hover:bg-[#11120E] hover:text-[#D2FF00]',
    },
  }[activeTheme] || {
    bar: 'bg-[#F2F2EC]/75 backdrop-blur-md border-b border-[#282B1E]/15 text-[#11120E]',
    hover: 'hover:text-[#282B1E]',
    pillWrap: 'border-[#282B1E]/25 bg-white/85',
    langBgActive: 'bg-[#282B1E]',
    langTextActive: 'text-[#D2FF00]',
    langIdle: 'text-[#4D5142] hover:text-[#11120E]',
    menuBtn: 'bg-white text-[#11120E]',
  };

  return (
    <>
      <div
        ref={sentinelRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 w-px h-8"
      />

      <header
        style={{ zIndex: Z_INDEX.NAVBAR }}
        className={`fixed top-0 inset-x-0 h-16 md:h-[72px] ${themeClasses.bar}`}
      >
        <nav
          aria-label="Main Navigation"
          className="max-w-[1440px] mx-auto h-full px-4 sm:px-8 flex items-center justify-between gap-3"
        >
          <div className="flex items-center shrink-0">
            <a
              href="#hero"
              onClick={(e) => handleLinkClick(e, '#hero')}
              className="kx-display text-2xl sm:text-3xl tracking-tight leading-none flex items-baseline gap-0.5 py-2"
            >
              <span>RAKA</span>
              <span className={activeTheme === 'dark' ? 'text-[#D2FF00]' : 'text-[#282B1E]'}>
                .
              </span>
            </a>
          </div>

          <div className="hidden lg:flex items-center gap-5">
            {navItems.map((item) => {
              const isActive = normalizedActive === item.href.slice(1);
              const indicatorBg = activeTheme === 'dark' ? 'bg-[#D2FF00]' : 'bg-[#282B1E]';
              return (
                <div key={item.href} className="relative flex flex-col items-center py-1">
                  <RollLink
                    href={item.href}
                    label={item.label}
                    isActive={isActive}
                    onClick={(e) => handleLinkClick(e, item.href)}
                    className={`transition-colors ${themeClasses.hover}`}
                  />
                  <div className="relative mt-1 h-[2px] w-full" aria-hidden="true">
                    {isActive && (
                      <motion.span
                        layoutId="nav-active-underline"
                        transition={
                          prefersReduced
                            ? { duration: 0 }
                            : { type: 'spring', stiffness: 380, damping: 32 }
                        }
                        className={`block h-full w-full rounded-full ${indicatorBg}`}
                      />
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div
              className={`inline-flex items-center p-1 rounded-full border text-[11px] font-mono ${themeClasses.pillWrap}`}
              role="group"
              aria-label="Language switch"
            >
              {[
                { code: 'id', label: 'ID' },
                { code: 'en', label: 'EN' },
              ].map((opt) => {
                const isSelected = lang === opt.code;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => setLang(opt.code)}
                    aria-pressed={isSelected}
                    className={`relative min-w-[34px] min-h-[34px] px-2.5 rounded-full font-semibold ${
                      isSelected ? themeClasses.langTextActive : themeClasses.langIdle
                    }`}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="nav-lang-pill"
                        aria-hidden="true"
                        transition={
                          prefersReduced
                            ? { duration: 0 }
                            : { type: 'spring', stiffness: 380, damping: 32 }
                        }
                        className={`absolute inset-0 rounded-full ${themeClasses.langBgActive}`}
                      />
                    )}
                    <span className="relative z-10">{opt.label}</span>
                  </button>
                );
              })}
            </div>

            <button
              ref={menuBtnRef}
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label={t.nav.menuAria}
              aria-expanded={menuOpen}
              className={`${
                activeTheme === 'dark' ? 'dx-keycap-btn-dark' : 'dx-keycap-btn'
              } min-w-[44px] min-h-[44px] px-3 sm:px-3.5 rounded-xl inline-flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] ${
                themeClasses.menuBtn
              }`}
            >
              <span className="flex flex-col items-end gap-[3.5px] w-4" aria-hidden="true">
                <span className="w-full h-[1.5px] bg-current" />
                <span className="w-2/3 h-[1.5px] bg-current" />
              </span>
              <span className="hidden sm:inline">{t.nav.menuLabel}</span>
            </button>
          </div>
        </nav>
      </header>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            key="nav-overlay"
            ref={overlayRef}
            role="dialog"
            aria-modal="true"
            aria-label="Navigation Overlay"
            style={{ zIndex: Z_INDEX.MENU_OVERLAY }}
            initial={
              prefersReduced
                ? { opacity: 0 }
                : { clipPath: 'ellipse(125% 0% at 50% 0%)', opacity: 0.96 }
            }
            animate={
              prefersReduced
                ? { opacity: 1 }
                : { clipPath: 'ellipse(150% 140% at 50% 25%)', opacity: 1 }
            }
            exit={
              prefersReduced
                ? { opacity: 0 }
                : { clipPath: 'ellipse(125% 0% at 50% 0%)', opacity: 0.92 }
            }
            transition={{
              duration: prefersReduced ? 0.14 : 0.54,
              ease: [0.76, 0, 0.24, 1],
            }}
            data-lenis-prevent
            className="fixed inset-0 bg-[#282B1E] text-[#F2F2EC] overflow-y-auto overscroll-contain"
          >
            <ContourField variant="olive" className="fixed opacity-95" />

            <div className="relative z-10 max-w-[1440px] mx-auto min-h-[100dvh] px-4 sm:px-8 pt-4 pb-6 sm:py-6 flex flex-col justify-between gap-4 sm:gap-8">
              <div className="flex items-center justify-between h-12 sm:h-14">
                <a
                  href="#hero"
                  onClick={(e) => handleLinkClick(e, '#hero')}
                  className="kx-display text-2xl sm:text-3xl tracking-tight text-[#F2F2EC] hover:text-[#D2FF00] transition-colors py-1"
                >
                  RAKA<span className="text-[#D2FF00]">.</span> ALPIANSYAH
                </a>

                {!ambient.reduced && (
                  <button
                    type="button"
                    aria-label={lang === 'id' ? 'Jeda animasi otomatis' : 'Pause automatic animations'}
                    aria-pressed={ambient.paused}
                    onClick={ambient.toggle}
                    className="inline-flex h-11 min-w-11 items-center justify-center gap-2 text-xs font-mono text-[#D2FF00]"
                  >
                    {ambient.paused ? <Play weight="fill" size={17}/> : <Pause weight="fill" size={17}/>}
                    <span className="hidden sm:inline">
                      {ambient.paused ? (lang === 'id' ? 'Lanjutkan animasi' : 'Resume motion')
                        : (lang === 'id' ? 'Jeda animasi' : 'Pause motion')}
                    </span>
                  </button>
                )}
                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    menuBtnRef.current?.focus();
                  }}
                  aria-label={t.nav.closeAria}
                  className="dx-keycap-btn-dark min-w-[44px] min-h-[44px] px-4 rounded-xl bg-[#D2FF00] text-[#11120E] hover:bg-white inline-flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-[0.08em]"
                >
                  <X weight="bold" className="w-4 h-4" aria-hidden="true" />
                  <span>{t.nav.closeLabel}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-12 my-auto py-1">
                <div className="lg:col-span-7 flex flex-col gap-1">
                  <p className="font-mono text-xs uppercase tracking-[0.12em] text-[#B6BAAB] mb-1">
                    {t.nav.navigationHeading}
                  </p>
                  {navItems.map((item, idx) => {
                    const isActiveRoute = item.href === `#${normalizedActive}`;
                    return (
                      <motion.a
                        key={item.href}
                        href={item.href}
                        onClick={(e) => handleLinkClick(e, item.href)}
                        aria-current={isActiveRoute ? 'location' : undefined}
                        initial={prefersReduced ? false : {
                          opacity: 0, y: 20, skewY: 2, clipPath: 'inset(0% 0% 100% 0%)',
                        }}
                        animate={{ opacity: 1, y: 0, skewY: 0, clipPath: 'inset(-10% -5% -10% -5%)' }}
                        exit={
                          prefersReduced
                            ? undefined
                            : { opacity: 0, y: -18, transition: { duration: 0.18 } }
                        }
                        transition={
                          prefersReduced
                            ? { duration: 0 }
                            : {
                                duration: 0.53,
                                ease: [0.16, 1, 0.3, 1],
                                delay: 0.08 + idx * 0.052,
                              }
                        }
                        className="kx-menu-item group flex items-baseline gap-4 sm:gap-6 py-1.5 sm:py-2 border-b border-[#F2F2EC]/15 hover:border-[#D2FF00] transition-colors"
                      >
                        <span
                          className={`font-mono text-xs sm:text-sm tabular-nums ${
                            isActiveRoute ? 'text-[#D2FF00] font-bold' : 'text-[#B6BAAB]'
                          }`}
                        >
                          0{idx + 1}
                        </span>
                        <span className="relative inline-block">
                          <span
                            className={`kx-display text-4xl sm:text-6xl md:text-7xl transition-transform duration-200 inline-block ${
                              isActiveRoute
                                ? 'text-[#D2FF00]'
                                : 'text-[#F2F2EC] group-hover:translate-x-2 group-hover:text-[#D2FF00]'
                            }`}
                          >
                            {item.label}
                          </span>
                          {isActiveRoute && (
                            <svg
                              viewBox="0 0 320 28"
                              fill="none"
                              preserveAspectRatio="none"
                              aria-hidden="true"
                              className="pointer-events-none absolute -left-2 -right-2 top-1/2 -translate-y-1/2 w-[calc(100%+16px)] h-7"
                            >
                              <path
                                d="M 4 16 C 72 6, 130 24, 198 11 C 242 3, 280 20, 316 12"
                                stroke="#D2FF00"
                                strokeWidth="3.5"
                                strokeLinecap="round"
                                className="kx-route-strike"
                              />
                            </svg>
                          )}
                        </span>
                        <ArrowUpRight
                          weight="bold"
                          className="w-5 h-5 sm:w-6 sm:h-6 text-[#B6BAAB] ml-auto opacity-75 group-hover:text-[#D2FF00] group-hover:opacity-100 group-hover:translate-x-1 group-hover:-translate-y-1 transition-all"
                          aria-hidden="true"
                        />
                      </motion.a>
                    );
                  })}
                </div>

                <motion.div
                  initial={prefersReduced ? false : { opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReduced ? undefined : { opacity: 0, y: 12, transition: { duration: 0.16 } }}
                  transition={prefersReduced ? { duration: 0 } : { duration: 0.35, delay: 0.18 }}
                  className="lg:col-span-5 flex flex-col justify-between gap-4 sm:gap-6 lg:pl-8 lg:border-l border-[#F2F2EC]/15"
                >
                  <div className="hidden lg:grid grid-cols-2 gap-2.5" aria-hidden="true">
                    {[
                      './projects/meeting-ai.jpg',
                      './projects/agritrace-chain.jpg',
                      './projects/plantvillage-ai.jpg',
                      './projects/royale-essence.png',
                    ].map((src, gIdx) => (
                      <motion.div
                        key={src}
                        initial={prefersReduced ? false : { opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={
                          prefersReduced
                            ? { duration: 0 }
                            : { type: 'spring', stiffness: 240, damping: 22, delay: 0.22 + gIdx * 0.05 }
                        }
                        className="aspect-[16/10] rounded-xl overflow-hidden border border-[#F2F2EC]/15 bg-[#161812] group"
                      >
                        <img
                          src={src}
                          alt=""
                          loading="lazy"
                          fetchpriority="low"
                          decoding="async"
                          className="w-full h-full object-cover opacity-85 group-hover:scale-105 transition-transform duration-300"
                        />
                      </motion.div>
                    ))}
                  </div>

                  <div className="space-y-4 sm:space-y-5">
                    <div>
                      <p className="font-mono text-xs uppercase tracking-[0.12em] text-[#B6BAAB] mb-1">
                        {t.nav.softwareEngineer}
                      </p>
                      <p className="text-base sm:text-lg font-medium text-[#F2F2EC]">
                        {t.nav.available}
                      </p>
                      <p className="text-xs sm:text-sm text-[#B6BAAB] mt-0.5">{t.nav.location}</p>
                    </div>

                    <div>
                      <p className="font-mono text-xs uppercase tracking-[0.12em] text-[#B6BAAB] mb-1">
                        Direct Email
                      </p>
                      <a
                        href="mailto:rakaalpiansyah@gmail.com"
                        className="dx-dir-link text-lg sm:text-2xl font-semibold text-[#D2FF00] hover:text-white transition-colors break-all"
                      >
                        rakaalpiansyah@gmail.com
                      </a>
                    </div>

                    <div>
                      <p className="font-mono text-xs uppercase tracking-[0.12em] text-[#B6BAAB] mb-2">
                        {t.nav.socialHeading}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {[
                          {
                            name: 'GitHub',
                            ariaLabel: 'GitHub Raka Alpiansyah (@rakaalpiansyah)',
                            href: 'https://github.com/rakaalpiansyah',
                          },
                          {
                            name: 'LinkedIn',
                            ariaLabel: 'LinkedIn Raka Alpiansyah (in/rakaalpiansyah)',
                            href: 'https://www.linkedin.com/in/rakaalpiansyah',
                          },
                          {
                            name: 'Instagram',
                            ariaLabel: 'Instagram Raka Alpiansyah (@vcols_)',
                            href: 'https://www.instagram.com/vcols_/',
                          },
                        ].map((soc) => (
                          <a
                            key={soc.name}
                            href={soc.href}
                            target="_blank"
                            rel="me noopener noreferrer"
                            aria-label={soc.ariaLabel}
                            title={soc.ariaLabel}
                            className="min-h-[44px] px-4 rounded-full border border-[#F2F2EC]/25 bg-[#161812] text-[#F2F2EC] hover:border-[#D2FF00] hover:bg-[#D2FF00] hover:text-[#11120E] inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.06em] transition-colors"
                          >
                            <span>{soc.name}</span>
                            <ArrowUpRight weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                          </a>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[#F2F2EC]/15">
                    <div>
                      <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#B6BAAB] block">
                        {t.nav.localTimeLabel}
                      </span>
                      <MenuLocalClock />
                    </div>

                    <div className="inline-flex items-center p-1 rounded-full bg-[#161812] border border-[#F2F2EC]/20 text-xs font-mono">
                      <button
                        type="button"
                        onClick={() => setLang('id')}
                        aria-pressed={lang === 'id'}
                        className={`min-h-[36px] px-3 rounded-full font-semibold transition-colors ${
                          lang === 'id'
                            ? 'bg-[#D2FF00] text-[#11120E]'
                            : 'text-[#B6BAAB] hover:text-white'
                        }`}
                      >
                        ID
                      </button>
                      <button
                        type="button"
                        onClick={() => setLang('en')}
                        aria-pressed={lang === 'en'}
                        className={`min-h-[36px] px-3 rounded-full font-semibold transition-colors ${
                          lang === 'en'
                            ? 'bg-[#D2FF00] text-[#11120E]'
                            : 'text-[#B6BAAB] hover:text-white'
                        }`}
                      >
                        EN
                      </button>
                    </div>
                  </div>
                </motion.div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
