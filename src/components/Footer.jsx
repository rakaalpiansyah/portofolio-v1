import React, { useEffect, useRef, useState } from 'react';
import useNearbyEffect from '../hooks/useNearbyEffect';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUp, ArrowUpRight } from '@phosphor-icons/react';
import { useLanguage } from '../context/LanguageContext';
import ContourField from './ContourField';

gsap.registerPlugin(ScrollTrigger);

const REHAT_PLAY_URL =
  'https://play.google.com/store/apps/details?id=com.rakaalpiansyah.rehat_app&pcampaignid=web_share';

const BandungClock = React.memo(function BandungClock({ className = '' }) {
  const [bandungTime, setBandungTime] = useState('');

  useEffect(() => {
    const updateClock = () => {
      try {
        const timeStr = new Intl.DateTimeFormat('en-GB', {
          timeZone: 'Asia/Jakarta',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        }).format(new Date());
        setBandungTime(`Bandung, ID / ${timeStr} WIB`);
      } catch (err) {
        setBandungTime('Bandung, ID / WIB');
      }
    };
    updateClock();
    const id = setInterval(updateClock, 1000);
    return () => clearInterval(id);
  }, []);

  return <span className={className}>{bandungTime}</span>;
});

export default function Footer({ onNavigate, onScrollTop }) {
  const { lang, t } = useLanguage();
  const footerRef = useRef(null);
  const ticketRef = useRef(null);
  const sigRef = useRef(null);

  useNearbyEffect(footerRef, () => {
    const footer = footerRef.current;
    if (!footer) return;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      if (ticketRef.current) {
        gsap.fromTo(
          ticketRef.current,
          { y: 68, scale: 0.91, rotateX: 7, transformPerspective: 1100 },
          {
            y: 0, rotateX: 0,
            scale: 1,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: footer,
              start: 'top 94%',
              end: 'top 16%',
              scrub: 0.28,
            },
          }
        );
      }

      gsap.utils.toArray('.footer-wordmark-inner', footer).forEach((el, idx) => {
        gsap.fromTo(
          el,
          { xPercent: idx === 0 ? -16 : 16 },
          {
            xPercent: 0,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: footer,
              start: 'top bottom',
              end: 'bottom bottom',
              scrub: 0.32,
            },
          }
        );
      });

      if (sigRef.current) {
        const length = sigRef.current.getTotalLength();
        gsap.set(sigRef.current, { strokeDasharray: length, strokeDashoffset: length });
        gsap.to(sigRef.current, {
          strokeDashoffset: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: footer,
            start: 'top 82%',
            end: 'top 36%',
            scrub: 0.45,
          },
        });
      }

      gsap.fromTo(
        '.footer-col',
        { y: 18, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.7,
          stagger: 0.06,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: footer,
            start: 'top 88%',
            once: true,
          },
        }
      );
    }, footer);

    return () => ctx.revert();
  });

  const handleLink = (e, href) => {
    e.preventDefault();
    if (onNavigate) {
      onNavigate(href);
    } else {
      document.querySelector(href)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const pageLinks = [
    { href: '#hero', label: 'Home' },
    { href: '#about', label: t.nav.about },
    { href: '#experience', label: t.nav.experience },
    { href: '#capabilities', label: t.nav.capabilities },
    { href: '#projects', label: t.nav.projects },
    { href: '#process', label: t.nav.process },
    { href: '#contact', label: t.nav.contact },
  ];

  const socialLinks = [
    {
      name: 'GitHub',
      handle: '@rakaalpiansyah',
      ariaLabel: 'GitHub Raka Alpiansyah (@rakaalpiansyah)',
      href: 'https://github.com/rakaalpiansyah',
    },
    {
      name: 'LinkedIn',
      handle: 'in/rakaalpiansyah',
      ariaLabel: 'LinkedIn Raka Alpiansyah (in/rakaalpiansyah)',
      href: 'https://www.linkedin.com/in/rakaalpiansyah',
    },
    {
      name: 'Instagram',
      handle: '@vcols_',
      ariaLabel: 'Instagram Raka Alpiansyah (@vcols_)',
      href: 'https://www.instagram.com/vcols_/',
    },
  ];

  return (
    <footer
      id="footer"
      ref={footerRef}
      data-canvas-theme="accent"
      className="relative isolate w-full min-h-[100dvh] flex flex-col text-[#11120E] pt-16 lg:pt-[76px] pb-2.5 sm:pb-3 px-2 sm:px-5 overflow-hidden"
      style={{
        background:
          'linear-gradient(180deg, #E4F892 0%, #D8FE2E 14%, #D2FF00 30%, #D2FF00 100%)',
      }}
    >
      <div className="max-w-[1440px] w-full mx-auto flex-1 flex flex-col">
        {/* Seamless borderless ticket silhouette combining concave top tab + radial side notches */}
        <div ref={ticketRef} className="flex-1 flex flex-col">
          {/* Smooth Curved Concave Architectural Notch Above Olive Card */}
          <svg
            viewBox="0 0 280 24"
            fill="currentColor"
            aria-hidden="true"
            className="w-44 sm:w-64 h-3.5 sm:h-5 mx-auto block -mb-[2px] text-[#1F2217] relative z-10 pointer-events-none shrink-0"
          >
            <path d="M 0 24 C 46 24, 56 0, 92 0 L 188 0 C 224 0, 234 24, 280 24 Z" />
          </svg>

          {/* Full-Height Curved Dark-Olive Ticket Card Fitting Cleanly Within One Viewport */}
          <div
            data-thread-dark-surface="true"
            className="relative flex-1 flex flex-col justify-between bg-[#1F2217] text-[#F2F2EC] rounded-[24px] sm:rounded-[34px] pt-3.5 sm:pt-6 lg:pt-8 pb-3.5 sm:pb-5 px-3.5 sm:px-9 overflow-hidden dx-ticket-mask shadow-[0_22px_50px_rgba(17,18,14,0.34)]"
          >
            <ContourField variant="olive" />

            <div
              data-thread-anchor="footer-end"
              aria-hidden="true"
              className="hidden md:block pointer-events-none absolute right-6 top-14 w-2 h-2"
            />

          <div className="relative z-10 flex-1 grid grid-cols-2 lg:grid-cols-12 items-start lg:items-center gap-x-3 sm:gap-x-4 gap-y-2.5 sm:gap-y-4 lg:gap-y-5 lg:gap-x-6">
            {/* Mobile/Tablet Top Strip: Centered Local Bandung WIB Clock */}
            <div className="col-span-2 lg:hidden order-1 flex items-center justify-center pb-1.5 border-b border-[#F2F2EC]/15">
              <BandungClock className="font-mono text-[10px] font-semibold tabular-nums text-[#D2FF00]" />
            </div>

            {/* Signature Crest & Commanding Editorial Statement */}
            <div className="footer-col col-span-2 order-4 lg:col-span-12 lg:order-2 text-center space-y-1">
              <svg
                viewBox="0 0 180 42"
                fill="none"
                aria-hidden="true"
                className="w-24 sm:w-40 h-5 sm:h-8 mx-auto text-[#D2FF00]"
              >
                <path
                  ref={sigRef}
                  d="M 10 30 C 32 10, 52 8, 56 26 C 60 38, 86 8, 108 22 C 122 30, 146 12, 170 20"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>

              <p className="kx-display text-[clamp(1.65rem,4.4vw,4rem)] leading-[0.86] text-[#F2F2EC]">
                {lang === 'id' ? 'TERUS ' : 'ALWAYS '}
                <span className="ln-serif italic text-[#C8E452]">
                  {lang === 'id' ? 'MEMBANGUN' : 'BUILDING'}
                </span>
                <br />
                {lang === 'id' ? 'SOLUSI ' : 'REAL '}
                <span className="ln-serif italic text-[#C8E452]">
                  {lang === 'id' ? 'NYATA.' : 'IMPACT.'}
                </span>
              </p>
            </div>

            {/* Directory Left: Top-Aligned 2-Col Compact Navigation Grid */}
            <div className="footer-col relative z-20 col-span-1 order-2 lg:col-span-3 lg:order-3 text-center self-start lg:my-auto space-y-1">
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#B6BAAB] mb-1">
                {t.footer.navTitle}
              </p>
              <ul className="grid grid-cols-2 gap-x-2 sm:gap-x-3 justify-items-center">
                {pageLinks.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      onClick={(e) => handleLink(e, link.href)}
                      className="min-h-[44px] inline-flex items-center kx-display text-base sm:text-lg xl:text-xl whitespace-nowrap text-[#F2F2EC] hover:text-[#D2FF00] transition-colors leading-none tracking-[0.01em]"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
                <li>
                  <a
                    href={REHAT_PLAY_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] inline-flex items-center gap-0.5 kx-display text-base sm:text-lg xl:text-xl whitespace-nowrap text-[#D2FF00] hover:text-[#F2F2EC] transition-colors leading-none"
                  >
                    <span>REHAT APP</span>
                    <ArrowUpRight weight="bold" className="w-3 h-3 sm:w-3.5 sm:h-3.5" aria-hidden="true" />
                  </a>
                </li>
              </ul>
            </div>

            {/* Centerpiece Inside Olive Card: Enlarged RAKA ALPIANSYAH Watermark + Portrait + Desktop Time */}
            <div className="footer-col relative z-10 col-span-2 order-5 lg:col-span-6 lg:order-4 flex flex-col items-center justify-center gap-2 text-center my-auto py-2">
              <div className="relative flex items-center justify-center w-full min-h-[156px] sm:min-h-[220px] lg:min-h-[268px] py-2">
                <div
                  data-loop="" className="footer-wordmark-wrap absolute -inset-x-6 sm:-inset-x-10 lg:-inset-x-20 inset-y-0 z-0 flex flex-col items-center justify-center select-none pointer-events-none"
                  aria-hidden="true"
                >
                  <span className="footer-wordmark-inner kx-display kx-wordmark-tint block text-[7rem] sm:text-[10rem] lg:text-[12rem] xl:text-[14rem] leading-[0.78] tracking-[-0.02em] whitespace-nowrap will-change-transform">
                    RAKA
                  </span>
                  <span className="footer-wordmark-inner kx-display kx-wordmark-outline block text-[4.4rem] sm:text-[6.25rem] lg:text-[7.35rem] xl:text-[8.6rem] leading-[0.8] tracking-[-0.02em] whitespace-nowrap will-change-transform">
                    ALPIANSYAH
                  </span>
                </div>

                <div data-depth="10" className="relative z-10 w-28 h-28 sm:w-40 sm:h-44 lg:w-48 lg:h-56 rounded-[999px] overflow-hidden border-2 border-[#D2FF00] bg-[#161812] shadow-[0_16px_42px_rgba(0,0,0,0.65)] shrink-0">
                  <img
                    src="./raka-portrait.webp"
                    alt="Raka Alpiansyah, Software & AI Engineer"
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover object-[50%_18%]"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1F2217]/75 via-transparent to-transparent"
                  />
                </div>
              </div>

              <BandungClock className="hidden lg:block font-mono text-xs font-semibold tabular-nums text-[#B6BAAB] mt-1" />
            </div>

            {/* Directory Right: Top-Aligned Centered Follow Channels */}
            <div className="footer-col relative z-20 col-span-1 order-3 lg:col-span-3 lg:order-5 text-center self-start lg:my-auto space-y-1">
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#B6BAAB] mb-1">
                {t.footer.socialTitle}
              </p>
              <ul className="flex flex-col items-center">
                {socialLinks.map((soc) => (
                  <li key={soc.name}>
                    <a
                      href={soc.href}
                      target="_blank"
                      rel="me noopener noreferrer"
                      aria-label={soc.ariaLabel}
                      title={soc.ariaLabel}
                      className="min-h-[44px] inline-flex items-center gap-1 text-[#F2F2EC] hover:text-[#D2FF00] transition-colors"
                    >
                      <span className="kx-display text-base sm:text-lg xl:text-xl leading-none tracking-[0.01em]">
                        {soc.name}
                      </span>
                      <span className="hidden sm:inline font-mono text-[11px] text-[#B6BAAB]">
                        {soc.handle}
                      </span>
                      <ArrowUpRight weight="bold" className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* Bottom Inside Olive Card: Centered Acid-Lime BACK TO TOP */}
            <div className="footer-col col-span-2 order-6 lg:col-span-12 lg:order-6 self-end w-full pt-2.5 sm:pt-3 border-t border-[#F2F2EC]/15 flex items-center justify-center">
              <button
                type="button"
                onClick={onScrollTop}
                className="dx-keycap-btn-dark group min-h-[44px] px-6 sm:px-7 rounded-xl bg-[#D2FF00] text-[#11120E] hover:bg-[#F2F2EC] inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-[0.08em] shrink-0"
              >
                <span>{t.footer.backToTop}</span>
                <ArrowUp
                  weight="bold"
                  className="w-3.5 h-3.5 group-hover:-translate-y-0.5 transition-transform duration-200"
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>
          </div>
        </div>

        {/* Outer Slim Acid-Lime Bottom Copyright Strip */}
        <div className="pt-2 px-2 flex items-center justify-between gap-2 text-[#11120E] shrink-0 whitespace-nowrap">
          <p className="font-mono text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.06em] sm:tracking-[0.08em] text-[#11120E]">
            &copy; {new Date().getFullYear()} {t.footer.copyright}
          </p>

          <span className="font-mono text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.06em] sm:tracking-[0.08em] text-[#11120E]">
            {t.footer.builtIn}
          </span>
        </div>
      </div>
    </footer>
  );
}
