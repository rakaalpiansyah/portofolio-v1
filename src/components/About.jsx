import React, { useRef, useState } from 'react';
import useNearbyEffect from '../hooks/useNearbyEffect';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion, useReducedMotion } from 'framer-motion';
import {
  GithubLogo,
  LinkedinLogo,
  InstagramLogo,
  EnvelopeSimple,
  CopySimple,
  Check,
  ArrowUpRight,
} from '@phosphor-icons/react';
import { useLanguage } from '../context/LanguageContext';
import ContourField from './ContourField';

gsap.registerPlugin(ScrollTrigger);

function ScrubWords({ text, langKey }) {
  const words = text.split(' ');
  return (
    <>
      {words.map((word, idx) => (
        <span key={`${langKey}-${idx}`} className="about-scrub-word inline">
          {word}
          {idx < words.length - 1 ? ' ' : ''}
        </span>
      ))}
    </>
  );
}

export default function About({ ready }) {
  const sectionRef = useRef(null);
  const bioRef = useRef(null);
  const archCapRef = useRef(null);
  const identityWrapRef = useRef(null);
  const scribble1Ref = useRef(null);
  const scribble2Ref = useRef(null);
  const leadHighlightRef = useRef(null);
  const [copied, setCopied] = useState(false);
  const { lang, t } = useLanguage();
  // Keep the server markup until hydration, then replace reels with plain numbers.
  const prefersReduced = Boolean(useReducedMotion()) && ready;

  const email = 'rakaalpiansyah@gmail.com';

  useNearbyEffect(sectionRef, () => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion || !sectionRef.current) return;

    const ctx = gsap.context(() => {
      const wipeEls = gsap.utils.toArray('.about-block-wipe', sectionRef.current);
      const lineEls = gsap.utils.toArray('.about-line-inner', sectionRef.current);

      const headerTl = gsap.timeline({
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 84%',
          once: true,
        },
      });

      wipeEls.forEach((wipe, idx) => {
        const line = lineEls[idx];
        const tOffset = idx * 0.14;
        headerTl
          .fromTo(
            wipe,
            { scaleX: 0, transformOrigin: 'left center' },
            { scaleX: 1, duration: 0.34, ease: 'power3.inOut' },
            tOffset
          )
          .fromTo(
            line,
            { opacity: 0, yPercent: 20 },
            { opacity: 1, yPercent: 0, duration: 0.25, ease: 'power3.out', clearProps: 'transform,opacity' },
            tOffset + 0.16
          )
          .to(
            wipe,
            { scaleX: 0, transformOrigin: 'right center', duration: 0.36, ease: 'power3.inOut' },
            tOffset + 0.26
          );
      });

      if (archCapRef.current) {
        gsap.set(archCapRef.current, { scaleY: 0.08 });
        const archTl = gsap.timeline({
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top bottom',
            end: 'top top',
            scrub: true,
            invalidateOnRefresh: true,
          },
        });
        archTl
          .to(archCapRef.current, { scaleY: 1, duration: 0.38, ease: 'power2.out' })
          .to(archCapRef.current, { scaleY: 0.92, duration: 0.2, ease: 'none' })
          .to(archCapRef.current, { scaleY: 0, duration: 0.42, ease: 'power2.inOut' });
      }

      const scribblePaths = [scribble1Ref.current, scribble2Ref.current].filter(Boolean);
      if (scribblePaths.length) {
        const scribbleTl = gsap.timeline({
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 76%',
            end: 'top 34%',
            scrub: 0.45,
          },
        });
        scribblePaths.forEach((path, idx) => {
          const len = path.getTotalLength();
          gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });
          scribbleTl.to(path, { strokeDashoffset: 0, duration: 0.85, ease: 'none' }, idx * 0.18);
        });
      }

      if (leadHighlightRef.current) {
        gsap.fromTo(
          leadHighlightRef.current,
          { clipPath: 'inset(0% 100% 0% 0%)' },
          {
            clipPath: 'inset(0% 0% 0% 0%)',
            ease: 'none',
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top 62%',
              end: 'top 22%',
              scrub: 0.45,
            },
          }
        );
      }

      const credTl = gsap.timeline({
        scrollTrigger: {
          trigger: '.about-cred-grid',
          start: 'top 90%',
          end: 'top 52%',
          scrub: 0.4,
        },
      });
      credTl
        .fromTo(
          '.about-cred-rule',
          { scaleX: 0 },
          { scaleX: 1, stagger: 0.08, duration: 0.6, ease: 'power2.out' },
          0
        )
        .fromTo(
          '.about-cred-item',
          { y: 36, scale: 0.95, opacity: 0.2 },
          { y: 0, scale: 1, opacity: 1, stagger: 0.08, duration: 0.85, ease: 'power2.out' },
          0.05
        );

      if (identityWrapRef.current) {
        gsap.fromTo(
          identityWrapRef.current,
          { y: 48, rotate: -2.2, scale: 0.95 },
          {
            y: 0,
            rotate: 0.8,
            scale: 1,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: identityWrapRef.current,
              start: 'top 92%',
              end: 'top 46%',
              scrub: 0.5,
            },
          }
        );
      }

      const credValueEls = gsap.utils.toArray('.about-cred-value', sectionRef.current);
      const glyphSet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
      credValueEls.forEach((el, idx) => {
        const finalVal = el.getAttribute('data-cred-value') || el.textContent || '';
        const match = finalVal.match(/^(\d+)(.*)$/);
        if (match) {
          const digits = el.querySelectorAll('[data-reel]');
          gsap.fromTo(digits, { yPercent: 0 }, {
            yPercent: -90, stagger: 0.095, duration: 1.14, delay: idx * 0.07,
            ease: 'power3.inOut',
            scrollTrigger: { trigger: el, start: 'top 90%', once: true },
          });
        } else {
          const proxy = { p: 0 };
          gsap.to(proxy, {
            p: 1,
            duration: 0.75,
            delay: idx * 0.08,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: '.about-cred-grid',
              start: 'top 86%',
              once: true,
            },
            onUpdate: () => {
              const locked = Math.floor(proxy.p * finalVal.length);
              let out = '';
              for (let i = 0; i < finalVal.length; i++) {
                out +=
                  i < locked
                    ? finalVal[i]
                    : glyphSet[(i * 7 + Math.floor(proxy.p * 24)) % glyphSet.length];
              }
              el.textContent = out;
            },
            onComplete: () => {
              el.textContent = finalVal;
            },
          });
        }
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [], { margin: -1 });

  useNearbyEffect(bioRef, () => {
    if (!sectionRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const ctx = gsap.context(() => {
      const words = gsap.utils.toArray('.about-scrub-word', sectionRef.current);
      if (!words.length) return;

      gsap.fromTo(
        words,
        { opacity: 0.64 },
        {
          opacity: 1,
          keyframes: [{ color: '#D2FF00' }, { color: '#B6BAAB' }],
          stagger: 0.05,
          ease: 'none',
          scrollTrigger: {
            trigger: '.about-bio-grid',
            start: 'top 84%',
            end: 'bottom 70%',
            scrub: 0.2,
          },
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, [lang], { margin: 120 });

  const handleCopyEmail = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(email).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2400);
  };

  const socials = [
    {
      name: 'GitHub',
      handle: '@rakaalpiansyah',
      ariaLabel: 'GitHub Raka Alpiansyah (@rakaalpiansyah)',
      href: 'https://github.com/rakaalpiansyah',
      Icon: GithubLogo,
    },
    {
      name: 'LinkedIn',
      handle: 'in/rakaalpiansyah',
      ariaLabel: 'LinkedIn Raka Alpiansyah (in/rakaalpiansyah)',
      href: 'https://www.linkedin.com/in/rakaalpiansyah',
      Icon: LinkedinLogo,
    },
    {
      name: 'Instagram',
      handle: '@vcols_',
      ariaLabel: 'Instagram Raka Alpiansyah (@vcols_)',
      href: 'https://www.instagram.com/vcols_/',
      Icon: InstagramLogo,
    },
    {
      name: 'Email',
      handle: email,
      ariaLabel: 'Email Raka Alpiansyah (rakaalpiansyah@gmail.com)',
      href: `mailto:${email}`,
      Icon: EnvelopeSimple,
    },
  ];

  return (
    <section
      id="about"
      ref={sectionRef}
      data-canvas-theme="dark"
      className="relative isolate z-20 w-full bg-[#282B1E] text-[#F2F2EC] py-20 md:py-28 px-4 sm:px-8"
    >
      <div
        ref={archCapRef}
        aria-hidden="true"
        style={{ transform: 'scaleY(0.08)' }}
        className="pointer-events-none motion-reduce:hidden absolute inset-x-0 bottom-full -mb-px h-[84px] sm:h-[124px] lg:h-[168px] origin-bottom will-change-transform z-20"
      >
        <svg
          viewBox="0 0 1440 180"
          preserveAspectRatio="none"
          className="block w-full h-full overflow-visible"
        >
          <defs>
            <linearGradient id="kx-about-dome-shadow" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#11120E" stopOpacity="0" />
              <stop offset="60%" stopColor="#11120E" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#11120E" stopOpacity="0.5" />
            </linearGradient>
            <linearGradient id="kx-about-dome-rim" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#D2FF00" stopOpacity="0.05" />
              <stop offset="50%" stopColor="#D2FF00" stopOpacity="0.48" />
              <stop offset="100%" stopColor="#D2FF00" stopOpacity="0.05" />
            </linearGradient>
          </defs>
          <path d="M 0 180 Q 720 -175 1440 180 Z" fill="url(#kx-about-dome-shadow)" />
          <path d="M 0 180 Q 720 -120 1440 180 Z" fill="#282B1E" />
          <path
            d="M 0 180 Q 720 -120 1440 180"
            fill="none"
            stroke="url(#kx-about-dome-rim)"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>

      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <ContourField variant="olive" />
      </div>

      <div
        data-thread-anchor="about-top"
        aria-hidden="true"
        className="hidden md:block pointer-events-none absolute right-4 top-20 w-2 h-2"
      />
      <div
        data-thread-anchor="about-bottom"
        aria-hidden="true"
        className="hidden md:block pointer-events-none absolute right-4 bottom-8 w-2 h-2"
      />

      <div className="relative z-10 max-w-[1440px] mx-auto space-y-12 md:space-y-16">
        {/* Centered Olive Charcoal Manifesto Statement (inspired by Lando Norris Message section) */}
        <div className="max-w-5xl mx-auto text-center space-y-5">
          <h2 className="kx-display text-[clamp(2.8rem,6.6vw,5.75rem)] leading-[0.88] text-[#F2F2EC]">
            <span className="relative inline-block overflow-hidden pb-[0.04em]">
              <span className="about-line-inner block">{t.about.headingLine1}</span>
              {!prefersReduced && (
                <span
                  aria-hidden="true"
                  className="about-block-wipe pointer-events-none absolute inset-0 bg-[#D2FF00] origin-left scale-x-0"
                />
              )}
            </span>
            <br />
            <span className="relative inline-block overflow-hidden pb-[0.08em] text-[#D2FF00]">
              <span className="about-line-inner block ln-serif italic leading-[1.06]">
                {t.about.headingLine2}
              </span>
              {!prefersReduced && (
                <span
                  aria-hidden="true"
                  className="about-block-wipe pointer-events-none absolute inset-0 bg-[#F2F2EC] origin-left scale-x-0"
                />
              )}
            </span>
          </h2>

          <svg
            viewBox="0 0 540 34"
            fill="none"
            className="w-full max-w-[460px] h-7 mx-auto overflow-visible"
            aria-hidden="true"
          >
            <path
              ref={scribble1Ref}
              d="M 4 14 Q 140 4, 290 12 T 532 8"
              stroke="#D2FF00"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <path
              ref={scribble2Ref}
              d="M 42 25 Q 190 16, 330 22 T 480 19"
              stroke="#F2F2EC"
              strokeOpacity="0.45"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>

          <div className="relative inline-block max-w-[60ch] mx-auto">
            <p className="font-mono text-xs sm:text-sm text-[#B6BAAB] uppercase tracking-[0.06em] px-2 py-1">
              {t.about.lead}
            </p>
            {!prefersReduced && (
              <p
                ref={leadHighlightRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 px-2 py-1 rounded-sm bg-[#D2FF00] text-[#11120E] font-mono text-xs sm:text-sm font-semibold uppercase tracking-[0.06em]"
                style={{ clipPath: 'inset(0% 100% 0% 0%)' }}
              >
                {t.about.lead}
              </p>
            )}
          </div>
        </div>

        {/* 4 Verified Credential Columns */}
        <div className="about-cred-grid grid grid-cols-2 md:grid-cols-4 gap-6 sm:gap-8">
          {t.about.credentials.map((cred) => (
            <div key={cred.label} className="about-cred-item relative pt-4">
              <span
                aria-hidden="true"
                data-loop="" className="about-cred-rule pointer-events-none absolute inset-x-0 top-0 h-px bg-[#F2F2EC]/25 origin-left"
              />
              <div
                data-cred-value={cred.value}
                className="relative about-cred-value kx-display text-[clamp(2.6rem,4.5vw,4.5rem)] leading-[0.85] text-[#D2FF00] mb-2 tabular-nums"
              >
                {/^\d/.test(cred.value) && !prefersReduced ? (
                  <>
                    <span className="invisible" aria-hidden="true">{cred.value}</span>
                    <span className="sr-only">{cred.value}</span>
                    <span aria-hidden="true" className="reel-window">
                      {Array.from(cred.value).map((char, i) => /\d/.test(char) ? (
                        <span className="digit-window" key={i}>
                          <span data-reel="">{Array.from({length:10}, (_, j) => (
                            <span key={j}>{(Number(char) + j + 1) % 10}</span>
                          ))}</span>
                        </span>
                      ) : char)}
                    </span>
                  </>
                ) : cred.value}
              </div>
              <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[#F2F2EC]">
                {cred.label}
              </div>
              <div className="text-xs text-[#B6BAAB] mt-1 leading-snug">{cred.sub}</div>
            </div>
          ))}
        </div>

        {/* Bio Columns + Verified Channels Strip */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start pt-4 border-t border-[#F2F2EC]/15">
          <div ref={bioRef} className="about-bio-grid lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-8">
            <p className="about-bio-p text-sm sm:text-base text-[#F2F2EC] leading-relaxed max-w-[60ch]">
              <ScrubWords text={t.about.p1} langKey={`${lang}-p1`} />
            </p>
            <p className="about-bio-p text-sm sm:text-base text-[#B6BAAB] leading-relaxed max-w-[60ch]">
              <ScrubWords text={t.about.p2} langKey={`${lang}-p2`} />
            </p>
          </div>

          {/* Right 5 Columns: Dark Verified Identity & Channels Box */}
          <div ref={identityWrapRef} className="lg:col-span-5 will-change-transform">
            <motion.div
              data-depth="5"
              transition={
                prefersReduced
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 180, damping: 22 }
              }
              className="rounded-2xl bg-[#161812] border border-[#F2F2EC]/15 p-5 sm:p-6 space-y-4"
            >
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#F2F2EC]/15">
              <div>
                <h3 className="kx-display text-2xl sm:text-3xl text-[#F2F2EC] leading-none">
                  RAKA <span className="text-[#D2FF00]">ALPIANSYAH</span>
                </h3>
                <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#B6BAAB] mt-1">
                  {t.about.cardRole}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyEmail}
                data-cursor="COPY"
                className="dx-keycap-btn-dark min-h-[44px] px-4 rounded-xl bg-[#D2FF00] text-[#11120E] hover:bg-white inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.06em] shrink-0"
              >
                {copied ? (
                  <>
                    <Check weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.contact.copiedBtn}</span>
                  </>
                ) : (
                  <>
                    <CopySimple weight="bold" className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.contact.copyBtn}</span>
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              {socials.map(({ name, handle, ariaLabel, href, Icon }, idx) => {
                const spanClass =
                  idx <= 1 ? 'sm:col-span-6' : idx === 2 ? 'sm:col-span-4' : 'sm:col-span-8';
                return (
                  <a
                    key={name}
                    href={href}
                    target={href.startsWith('http') ? '_blank' : undefined}
                    rel={href.startsWith('http') ? 'me noopener noreferrer' : 'me'}
                    aria-label={`${handle} (${name})`}
                    title={ariaLabel}
                    className={`group min-h-[44px] px-3 py-2 rounded-xl bg-[#282B1E] border border-[#F2F2EC]/15 hover:border-[#D2FF00] hover:-translate-y-0.5 transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] flex items-center justify-between gap-2 ${spanClass}`}
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <Icon
                        weight="bold"
                        className="w-4 h-4 text-[#D2FF00] shrink-0"
                        aria-hidden="true"
                      />
                      <span className="font-mono text-[11px] text-[#F2F2EC] truncate">{handle}</span>
                    </span>
                    <ArrowUpRight
                      weight="bold"
                      className="w-3.5 h-3.5 text-[#B6BAAB] group-hover:text-[#D2FF00] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0"
                      aria-hidden="true"
                    />
                  </a>
                );
              })}
            </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
