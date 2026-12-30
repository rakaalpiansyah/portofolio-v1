import React, { useRef, useState } from 'react';
import useNearbyEffect from '../hooks/useNearbyEffect';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion, useTransform } from 'framer-motion';
import useVisibleScroll from '../hooks/useVisibleScroll';
import {
  ArrowUpRight,
  CopySimple,
  Check,
  PaperPlaneTilt,
  EnvelopeSimple,
  X,
} from '@phosphor-icons/react';
import { useLanguage } from '../context/LanguageContext';
import ContourField from './ContourField';

gsap.registerPlugin(ScrollTrigger);

function ScrollFannedCard({ card, index, progress, prefersReduced }) {
  const spreadSign = index < 2 ? -1 : 1;
  const outerFactor = index === 0 || index === 3 ? 1 : 0.42;

  const x = useTransform(progress, [0.1, 0.65], [0, spreadSign * outerFactor * 14]);
  const y = useTransform(progress, [0.1, 0.65], [16, outerFactor === 1 ? 4 : -10]);
  const rotate = useTransform(
    progress,
    [0.1, 0.65],
    [card.baseRot * 0.45, card.baseRot * 1.25]
  );

  return (
    <motion.span
      aria-hidden="true"
      data-loop=""
      data-contact-photo=""
      style={prefersReduced ? undefined : { x, y, rotate, '--phase': -index * 1.32 + 's' }}
      className={`pointer-events-none absolute w-[118px] sm:w-[154px] aspect-[4/3] ${card.pos}`}
    >
      <span
        className={`block w-full h-full rounded-xl overflow-hidden border-2 border-[#11120E] bg-[#161812] shadow-[4px_4px_0_0_#11120E] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${card.hoverClass}`}
      >
        <img
          data-src={card.src}
          alt={card.alt}
          loading="lazy"
          decoding="async"
          className="w-full h-full object-cover opacity-90 group-hover:opacity-100 transition-opacity"
        />
      </span>
    </motion.span>
  );
}

export default function Contact() {
  const { t } = useLanguage();
  const emailAddress = 'rakaalpiansyah@gmail.com';
  const sectionRef = useRef(null);
  const discScrubRef = useRef(null);
  const discRef = useRef(null);
  const nameInputRef = useRef(null);

  const [copied, setCopied] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [validationError, setValidationError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState(null);

  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const scrollYProgress = useVisibleScroll(sectionRef, 'start end', 'end start', !prefersReduced);

  useNearbyEffect(sectionRef, () => {
    const section = sectionRef.current;
    if (!section) return;
    section.querySelectorAll('[data-contact-photo] img').forEach(img => { img.src = img.dataset.src; });
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.contact-line-inner',
        { yPercent: 108, skewY: 3 },
        {
          yPercent: 0, skewY: 0,
          duration: 0.84,
          stagger: 0.12,
          ease: 'power4.out',
          clearProps: 'transform',
          scrollTrigger: {
            trigger: section,
            start: 'top 86%',
            once: true,
          },
        }
      );

      gsap.fromTo(
        '.contact-reveal-item',
        { y: 32, opacity: 0.2 },
        {
          y: 0,
          opacity: 1,
          stagger: 0.12,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: section,
            start: 'top 88%',
            end: 'top 38%',
            scrub: 0.24,
          },
        }
      );

      if (discScrubRef.current) {
        gsap.fromTo(
          discScrubRef.current,
          { y: 44, scale: 0.9, opacity: 0.25 },
          {
            y: -16,
            scale: 1,
            opacity: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: section,
              start: 'top 88%',
              end: 'bottom 25%',
              scrub: 0.55,
            },
          }
        );
      }
    }, section);

    return () => ctx.revert();
  });

  const handleDiscPointerMove = (e) => {
    const disc = discRef.current;
    if (!disc) return;
    if (
      window.matchMedia('(pointer: coarse)').matches ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const rect = disc.getBoundingClientRect();
    const relX = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
    const relY = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);

    gsap.to(disc, {
      x: Math.max(-14, Math.min(14, relX * 14)),
      y: Math.max(-14, Math.min(14, relY * 14)),
      duration: 0.35,
      ease: 'power2.out',
      overwrite: 'auto',
    });
  };

  const handleDiscPointerLeave = () => {
    const disc = discRef.current;
    if (!disc) return;
    gsap.to(disc, {
      x: 0,
      y: 0,
      duration: 0.6,
      ease: 'power4.out',
      overwrite: 'auto',
    });
  };

  const handleCopyEmail = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(emailAddress).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2400);
  };

  const openAndFocusForm = () => {
    setFormOpen(true);
    setTimeout(() => {
      nameInputRef.current?.focus();
    }, 80);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setValidationError('');

    const trimmedName = formData.name.trim();
    const trimmedEmail = formData.email.trim();
    const trimmedSubject = formData.subject.trim();
    const trimmedMsg = formData.message.trim();
    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail);

    if (!trimmedName || !emailValid || !trimmedSubject || !trimmedMsg) {
      setValidationError(t.contact.errorValidation);
      return;
    }

    setIsSubmitting(true);
    setSubmitStatus(null);

    try {
      const res = await fetch(`https://formsubmit.co/ajax/${emailAddress}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          name: trimmedName,
          email: trimmedEmail,
          subject: trimmedSubject,
          message: trimmedMsg,
          _subject: `[Portfolio] Pesan Baru dari ${trimmedName}: ${trimmedSubject}`,
        }),
      });

      if (res.ok) {
        setSubmitStatus('success');
        setFormData({ name: '', email: '', subject: '', message: '' });
      } else {
        throw new Error('FormSubmit network error');
      }
    } catch (err) {
      const mailtoUrl = `mailto:${emailAddress}?subject=${encodeURIComponent(
        trimmedSubject
      )}&body=${encodeURIComponent(
        `Halo Raka,\n\nNama: ${trimmedName}\nEmail: ${trimmedEmail}\n\nPesan:\n${trimmedMsg}`
      )}`;
      window.location.href = mailtoUrl;
      setSubmitStatus('fallback');
    } finally {
      setIsSubmitting(false);
    }
  };

  const fanDeck = [
    {
      src: './projects/meeting-ai.jpg',
      alt: 'Meeting AI Speech Pipeline Preview',
      baseRot: -16,
      pos: 'left-[2%] sm:left-[4%] top-[18%]',
      hoverClass: 'group-hover:-translate-x-2',
    },
    {
      src: './projects/agritrace-chain.jpg',
      alt: 'AgriTraceChain Blockchain Preview',
      baseRot: -6,
      pos: 'left-[17%] sm:left-[19%] top-[4%]',
      hoverClass: 'group-hover:-translate-y-2',
    },
    {
      src: './projects/plantvillage-ai.jpg',
      alt: 'PlantVillage AI Vision Preview',
      baseRot: 6,
      pos: 'right-[17%] sm:right-[19%] top-[6%]',
      hoverClass: 'group-hover:-translate-y-2',
    },
    {
      src: './projects/royale-essence.png',
      alt: 'PT Royale Essence System Preview',
      baseRot: 16,
      pos: 'right-[2%] sm:right-[4%] top-[18%]',
      hoverClass: 'group-hover:translate-x-2',
    },
  ];

  const socialChannels = [
    {
      name: 'GitHub',
      displayName: 'Raka Alpiansyah',
      ariaLabel: 'GitHub Raka Alpiansyah (@rakaalpiansyah)',
      href: 'https://github.com/rakaalpiansyah',
    },
    {
      name: 'LinkedIn',
      displayName: 'Raka Alpiansyah',
      ariaLabel: 'LinkedIn Raka Alpiansyah (in/rakaalpiansyah)',
      href: 'https://www.linkedin.com/in/rakaalpiansyah',
    },
    {
      name: 'Instagram',
      displayName: '@vcols_',
      ariaLabel: 'Instagram Raka Alpiansyah (@vcols_)',
      href: 'https://www.instagram.com/vcols_/',
    },
  ];

  return (
    <section
      id="contact"
      ref={sectionRef}
      data-canvas-theme="light"
      className="relative isolate w-full bg-[#F2F2EC] text-[#11120E] pt-20 md:pt-24 pb-10 md:pb-16 px-4 sm:px-8 border-t border-[#282B1E]/15 overflow-hidden"
    >
      <ContourField variant="stone" />

      <div
        data-thread-anchor="contact-top"
        aria-hidden="true"
        className="hidden md:block pointer-events-none absolute right-4 top-24 w-2 h-2"
      />
      <div
        data-thread-anchor="contact-bottom"
        aria-hidden="true"
        className="hidden md:block pointer-events-none absolute right-4 bottom-12 w-2 h-2"
      />

      {/* Seamless Atmospheric Gradient Blending Warm Stone (#F2F2EC) into Soft Lime (#E4F892) Before Footer */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[260px] sm:h-[320px] z-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(242, 242, 236, 0) 0%, rgba(240, 246, 204, 0.55) 45%, rgba(232, 249, 152, 0.9) 78%, #E4F892 100%)',
        }}
      />

      <div className="relative z-10 max-w-[1440px] mx-auto space-y-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left 7 Columns: Headline, Copyable Email, Compact Specs, Structured Social Cards */}
          <div className="lg:col-span-7 space-y-6 lg:space-y-7">
            <div>
              <h2 className="kx-display text-[clamp(2.6rem,6.5vw,5.75rem)] leading-[0.86] text-[#11120E]">
                <span className="block overflow-hidden pb-[0.04em]">
                  <span className="contact-line-inner block">{t.contact.headingLine1}</span>
                </span>
                <span className="block overflow-hidden pb-[0.06em] text-[#282B1E]">
                  <span className="contact-line-inner ln-serif italic block">
                    {t.contact.headingLine2}
                  </span>
                </span>
              </h2>
            </div>

            {/* Email + Copy Pill */}
            <div className="contact-reveal-item flex flex-wrap items-center gap-3 sm:gap-4">
              <a
                href={`mailto:${emailAddress}`}
                className="dx-dir-link kx-display text-[1.35rem] sm:text-4xl md:text-5xl text-[#11120E] hover:text-[#282B1E] transition-colors break-all"
              >
                {emailAddress.toUpperCase()}
              </a>

              <button
                type="button"
                onClick={handleCopyEmail}
                data-cursor="COPY"
                className="min-h-[44px] px-5 py-2.5 rounded-full border border-[#282B1E]/30 bg-white/85 text-[#11120E] hover:border-[#282B1E] hover:bg-[#282B1E] hover:text-[#D2FF00] inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.08em] transition-colors"
              >
                {copied ? (
                  <>
                    <Check weight="bold" className="w-4 h-4" aria-hidden="true" />
                    <span>{t.contact.copiedBtn}</span>
                  </>
                ) : (
                  <>
                    <CopySimple weight="bold" className="w-4 h-4" aria-hidden="true" />
                    <span>{t.contact.copyBtn}</span>
                  </>
                )}
              </button>
            </div>

            {/* Compact Responsive Specs Grid (2-col phone / 3-col tablet+) */}
            <div className="contact-reveal-item grid grid-cols-2 sm:grid-cols-3 gap-4 sm:gap-6 pt-5 border-t border-[#282B1E]/15">
              {t.contact.specs.map((spec, idx) => (
                <div key={spec.label} className={idx === 2 ? 'col-span-2 sm:col-span-1' : ''}>
                  <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.1em] text-[#4B4E3E] block mb-0.5">
                    {spec.label}
                  </span>
                  <span className="text-sm sm:text-base font-semibold text-[#11120E]">
                    {spec.value}
                  </span>
                </div>
              ))}
            </div>

            {/* Structured Tactile Channel Cards & Form CTA */}
            <div className="contact-reveal-item space-y-3 pt-1">
              <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-2.5">
                {socialChannels.map((soc) => (
                  <a
                    key={soc.name}
                    href={soc.href}
                    target="_blank"
                    rel="me noopener noreferrer"
                    title={soc.ariaLabel}
                    className="min-h-[44px] px-3.5 py-2 rounded-xl bg-white/85 border border-[#282B1E]/15 hover:border-[#282B1E] hover:bg-[#282B1E] hover:text-[#D2FF00] text-[#11120E] inline-flex items-center justify-between gap-2.5 font-mono text-[11px] uppercase tracking-[0.06em] whitespace-nowrap transition-colors"
                  >
                    {/* Reserve the original handle's width so the buttons wrap at the same breakpoint. */}
                    <span className={soc.name === 'LinkedIn' ? 'sm:pr-[calc(2ch+0.12em)]' : undefined}>
                      {soc.name} / {soc.displayName}
                    </span>
                    <ArrowUpRight weight="bold" className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </a>
                ))}
              </div>

              <button
                type="button"
                onClick={() => (formOpen ? setFormOpen(false) : openAndFocusForm())}
                aria-expanded={formOpen}
                className="dx-keycap-btn min-h-[44px] w-full sm:w-auto px-6 py-2.5 rounded-xl bg-[#D2FF00] text-[#11120E] hover:bg-white font-mono text-xs font-semibold uppercase tracking-[0.08em]"
              >
                {formOpen ? t.contact.formToggleClose : t.contact.formToggleOpen}
              </button>
            </div>
          </div>

          {/* Right 5 Columns: Scroll-Fanned 4-Card Project Deck + Rotating Olive/Lime Disc */}
          <div className="lg:col-span-5 flex justify-center lg:justify-end">
            <div ref={discScrubRef} className="w-full max-w-[310px] sm:max-w-[420px]">
              <button
                type="button"
                onClick={openAndFocusForm}
                onPointerMove={handleDiscPointerMove}
                onPointerLeave={handleDiscPointerLeave}
                onPointerCancel={handleDiscPointerLeave}
                data-cursor="OPEN"
                aria-description={t.contact.formToggleOpen}
                className="group relative w-full h-[250px] sm:h-[310px] flex items-center justify-center rounded-3xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#282B1E]"
              >
                {/* Framer Motion Scroll-Linked Fanned Editorial Cards */}
                {fanDeck.map((card, i) => (
                  <ScrollFannedCard
                    key={card.src}
                    card={card}
                    index={i}
                    progress={scrollYProgress}
                    prefersReduced={prefersReduced}
                  />
                ))}

                {/* Central Magnetic Olive / Acid-Lime Circular Disc CTA */}
                <span
                  ref={discRef} data-loop=""
                  className="contact-disc-btn relative z-10 w-44 h-44 sm:w-52 sm:h-52 rounded-full bg-[#282B1E] text-[#D2FF00] border-2 border-[#D2FF00] group-hover:bg-[#D2FF00] group-hover:text-[#11120E] group-hover:border-[#282B1E] active:scale-[0.98] shadow-2xl transition-colors duration-300 flex flex-col items-center justify-center p-5"
                >
                  <svg
                    viewBox="0 0 240 240"
                    className="kx-spin-slow absolute inset-0 w-full h-full pointer-events-none"
                    aria-hidden="true"
                  >
                    <defs>
                      <path
                        id="kx-contact-circle"
                        d="M 120, 120 m -98, 0 a 98,98 0 1,1 196,0 a 98,98 0 1,1 -196,0"
                      />
                    </defs>
                    <text
                      fill="currentColor"
                      fontSize="11.5"
                      fontWeight="600"
                      letterSpacing="2.4"
                      className="font-mono uppercase"
                    >
                      <textPath href="#kx-contact-circle" startOffset="0%">
                        {t.contact.discRing}
                      </textPath>
                    </text>
                  </svg>

                  <span className="relative z-10 text-center space-y-1 text-[#F2F2EC] group-hover:text-[#11120E] transition-colors">
                    <span className="kx-display text-3xl sm:text-4xl leading-[0.88] block">
                      {t.contact.discTop}
                      <br />
                      {t.contact.discBottom}
                    </span>
                    <ArrowUpRight
                      weight="bold"
                      className="w-5 h-5 mx-auto group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform"
                      aria-hidden="true"
                    />
                    <span className="font-mono text-[10px] uppercase tracking-[0.12em] block">
                      {t.contact.discSub}
                    </span>
                  </span>
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Inline Smooth Expand/Collapse Direct Message Form */}
        <div
          inert={formOpen ? undefined : ''}
          className="kx-accordion-panel"
          data-open={formOpen ? 'true' : 'false'}
          aria-hidden={!formOpen}
        >
          <div className="kx-accordion-inner">
            <div className="p-6 sm:p-8 rounded-2xl bg-[#161812] text-[#F2F2EC] border border-[#282B1E]/25 space-y-6">
              <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#F2F2EC]/15">
                <h3 className="kx-display text-3xl text-[#F2F2EC] leading-none">
                  {t.contact.formTitle}
                </h3>
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  aria-label={t.contact.formToggleClose}
                  className="min-w-[44px] min-h-[44px] rounded-full border border-[#F2F2EC]/25 text-[#F2F2EC] hover:border-[#D2FF00] hover:text-[#D2FF00] flex items-center justify-center transition-colors"
                >
                  <X weight="bold" className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              {submitStatus === 'success' ? (
                <div
                  role="status"
                  aria-live="polite"
                  className="p-6 rounded-xl bg-[#11120E] border border-[#D2FF00]/45 text-center space-y-3"
                >
                  <Check weight="bold" className="w-8 h-8 text-[#D2FF00] mx-auto" aria-hidden="true" />
                  <h4 className="text-lg font-semibold text-[#F2F2EC]">{t.contact.successTitle}</h4>
                  <p className="text-sm text-[#B6BAAB]">
                    {t.contact.successDesc}{' '}
                    <span className="font-mono text-[#F2F2EC]">{emailAddress}</span>.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmitStatus(null)}
                    className="min-h-[44px] px-5 py-2 rounded-full bg-[#D2FF00] text-[#11120E] text-xs font-semibold uppercase tracking-[0.06em]"
                  >
                    {t.contact.sendAnother}
                  </button>
                </div>
              ) : submitStatus === 'fallback' ? (
                <div
                  role="status"
                  aria-live="polite"
                  className="p-6 rounded-xl bg-[#11120E] border border-[#D2FF00]/45 text-center space-y-3"
                >
                  <EnvelopeSimple
                    weight="bold"
                    className="w-8 h-8 text-[#D2FF00] mx-auto"
                    aria-hidden="true"
                  />
                  <h4 className="text-lg font-semibold text-[#F2F2EC]">{t.contact.fallbackTitle}</h4>
                  <p className="text-sm text-[#B6BAAB]">
                    {t.contact.fallbackDesc}{' '}
                    <span className="font-mono text-[#F2F2EC]">{emailAddress}</span>.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmitStatus(null)}
                    className="min-h-[44px] px-5 py-2 rounded-full bg-[#D2FF00] text-[#11120E] text-xs font-semibold uppercase tracking-[0.06em]"
                  >
                    {t.contact.backToForm}
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-4">
                  {validationError && (
                    <div
                      role="alert"
                      className="p-3.5 rounded-xl bg-[#282B1E] border border-[#D2FF00] text-[#D2FF00] text-xs sm:text-sm font-medium"
                    >
                      {validationError}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="contact-name"
                        className="block text-xs font-semibold uppercase tracking-[0.06em] text-[#F2F2EC]"
                      >
                        {t.contact.nameLabel}
                      </label>
                      <input
                        ref={nameInputRef}
                        id="contact-name"
                        name="name"
                        type="text"
                        autoComplete="name"
                        required
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder={t.contact.namePlaceholder}
                        className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#11120E] border border-[#6E735F] focus:border-[#D2FF00] text-[#F2F2EC] placeholder:text-[#9CA18E] text-sm transition-colors"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="contact-email"
                        className="block text-xs font-semibold uppercase tracking-[0.06em] text-[#F2F2EC]"
                      >
                        {t.contact.emailInputLabel}
                      </label>
                      <input
                        id="contact-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        required
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder={t.contact.emailPlaceholder}
                        className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#11120E] border border-[#6E735F] focus:border-[#D2FF00] text-[#F2F2EC] placeholder:text-[#9CA18E] text-sm transition-colors"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="contact-subject"
                      className="block text-xs font-semibold uppercase tracking-[0.06em] text-[#F2F2EC]"
                    >
                      {t.contact.topicLabel}
                    </label>
                    <input
                      id="contact-subject"
                      name="subject"
                      type="text"
                      required
                      value={formData.subject}
                      onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                      placeholder={t.contact.topicPlaceholder}
                      className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#11120E] border border-[#6E735F] focus:border-[#D2FF00] text-[#F2F2EC] placeholder:text-[#9CA18E] text-sm transition-colors"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="contact-message"
                      className="block text-xs font-semibold uppercase tracking-[0.06em] text-[#F2F2EC]"
                    >
                      {t.contact.messageLabel}
                    </label>
                    <textarea
                      id="contact-message"
                      name="message"
                      rows="4"
                      required
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      placeholder={t.contact.messagePlaceholder}
                      className="w-full px-4 py-2.5 rounded-xl bg-[#11120E] border border-[#6E735F] focus:border-[#D2FF00] text-[#F2F2EC] placeholder:text-[#9CA18E] text-sm transition-colors resize-none"
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="min-h-[44px] px-7 py-3 rounded-full bg-[#D2FF00] hover:bg-[#F2F2EC] text-[#11120E] font-semibold text-xs uppercase tracking-[0.08em] inline-flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
                    >
                      <span>{isSubmitting ? t.contact.sending : t.contact.sendBtn}</span>
                      <PaperPlaneTilt weight="bold" className="w-4 h-4" aria-hidden="true" />
                    </button>

                    <a
                      href={`mailto:${emailAddress}?subject=${encodeURIComponent(
                        formData.subject || t.contact.topicPlaceholder
                      )}`}
                      className="min-h-[44px] inline-flex items-center font-mono text-xs text-[#B6BAAB] hover:text-[#D2FF00] underline underline-offset-4 transition-colors"
                    >
                      {t.contact.orMailto}
                    </a>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
