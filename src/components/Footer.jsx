import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUp, ArrowUpRight } from '@phosphor-icons/react';
import { useLanguage } from '../context/LanguageContext';

gsap.registerPlugin(ScrollTrigger);

export default function Footer({ onNavigate, onScrollTop }) {
  const { t } = useLanguage();
  const footerRef = useRef(null);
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

  useEffect(() => {
    const footer = footerRef.current;
    if (!footer) return;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.footer-col',
        { y: 24, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.8,
          stagger: 0.08,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: footer,
            start: 'top bottom-=30px',
            toggleActions: 'play none none reverse',
          },
        }
      );

      gsap.fromTo(
        '.footer-wordmark-inner',
        { scale: 0.9, backgroundPositionY: '35%' },
        {
          scale: 1,
          backgroundPositionY: '65%',
          ease: 'none',
          clearProps: 'transform,backgroundPositionY',
          scrollTrigger: {
            trigger: '.footer-wordmark-wrap',
            start: 'top bottom',
            end: 'bottom bottom',
            scrub: 0.7,
          },
        }
      );
    }, footer);

    return () => ctx.revert();
  }, []);

  const handleLink = (e, href) => {
    e.preventDefault();
    if (onNavigate) {
      onNavigate(href);
    } else {
      document.querySelector(href)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <footer
      id="footer"
      ref={footerRef}
      data-canvas-theme="accent"
      className="relative isolate w-full bg-[#C92A1D] text-white pt-16 pb-8 px-4 sm:px-8 overflow-hidden"
    >
      <div className="max-w-[1440px] mx-auto space-y-12">
        {/* Top Columns */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10">
          <div className="footer-col lg:col-span-4 space-y-4">
            <span className="kx-display text-3xl sm:text-4xl text-white leading-none block">
              RAKA ALPIANSYAH
            </span>
            <p className="text-sm text-white leading-relaxed max-w-[38ch]">{t.footer.bio}</p>
            <a
              href="mailto:rakaalpiansyah@gmail.com"
              className="min-h-[44px] inline-flex items-center font-mono text-xs sm:text-sm underline underline-offset-4 text-white hover:text-[#FFD8D2] transition-colors"
            >
              rakaalpiansyah@gmail.com
            </a>
          </div>

          <div className="footer-col lg:col-span-3 space-y-2">
            <p className="font-mono text-xs uppercase tracking-[0.1em] text-[#FFD8D2]">
              {t.footer.navTitle}
            </p>
            <ul className="space-y-0.5 text-sm">
              {[
                { href: '#hero', label: 'Home' },
                { href: '#about', label: t.nav.about },
                { href: '#projects', label: t.nav.projects },
                { href: '#capabilities', label: t.nav.capabilities },
                { href: '#process', label: t.nav.process },
                { href: '#experience', label: t.nav.experience },
                { href: '#contact', label: t.nav.contact },
              ].map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    onClick={(e) => handleLink(e, link.href)}
                    className="min-h-[44px] text-white hover:text-[#FFD8D2] transition-colors inline-flex items-center"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer-col lg:col-span-2 space-y-2">
            <p className="font-mono text-xs uppercase tracking-[0.1em] text-[#FFD8D2]">
              {t.footer.projectsTitle}
            </p>
            <ul className="space-y-0.5 text-sm">
              {t.projects.items.slice(0, 5).map((item) => (
                <li key={item.shortTitle}>
                  <a
                    href="#projects"
                    onClick={(e) => handleLink(e, '#projects')}
                    className="min-h-[44px] text-white hover:text-[#FFD8D2] transition-colors inline-flex items-center"
                  >
                    {item.shortTitle}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer-col lg:col-span-3 space-y-5">
            <div className="space-y-2">
              <p className="font-mono text-xs uppercase tracking-[0.1em] text-[#FFD8D2]">
                {t.footer.socialTitle}
              </p>
              <ul className="space-y-0.5 text-sm">
                {[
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
                ].map((soc) => (
                  <li key={soc.name}>
                    <a
                      href={soc.href}
                      target="_blank"
                      rel="me noopener noreferrer"
                      aria-label={soc.ariaLabel}
                      title={soc.ariaLabel}
                      className="min-h-[44px] text-white hover:text-[#FFD8D2] transition-colors inline-flex items-center gap-1.5"
                    >
                      <span>{soc.name}</span>
                      <span className="font-mono text-xs text-white/95">({soc.handle})</span>
                      <ArrowUpRight weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="font-mono text-xs uppercase tracking-[0.1em] text-[#FFD8D2] mb-1">
                {t.footer.timeTitle}
              </p>
              <p className="font-mono text-xs sm:text-sm font-semibold tabular-nums text-white">
                {bandungTime}
              </p>
            </div>
          </div>
        </div>

        {/* Giant Edge-to-Edge Wordmark */}
        <div className="footer-wordmark-wrap select-none overflow-hidden py-2" aria-hidden="true">
          <div className="kx-display text-[clamp(5.2rem,24vw,21rem)] leading-[0.8] tracking-[-0.03em] text-center flex items-center justify-center">
            <span
              className="footer-wordmark-inner kx-wordmark-clipped kx-wordmark-outline inline-block"
              style={{ backgroundImage: "url('./projects/agritrace-chain.png')" }}
            >
              RAKA
            </span>
          </div>
        </div>

        {/* Bottom Copyright & Thread Terminus Back-to-Top */}
        <div className="pt-6 border-t border-white/25 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-white text-center sm:text-left">
            &copy; {new Date().getFullYear()} {t.footer.copyright}
          </p>

          <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-white hidden md:inline">
            {t.footer.builtIn}
          </span>

          <button
            type="button"
            onClick={onScrollTop}
            data-thread-anchor="footer-top"
            data-thread-loop="circle"
            className="min-h-[44px] px-5 py-2 rounded-full border border-white/45 text-white hover:bg-white hover:text-[#C92A1D] inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.08em] transition-colors"
          >
            <span>{t.footer.backToTop}</span>
            <ArrowUp weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </footer>
  );
}
