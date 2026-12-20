import React, { useEffect, useRef, useState } from 'react';
import useNearbyEffect from '../hooks/useNearbyEffect';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useLanguage } from '../context/LanguageContext';
import { useScrollControl } from '../context/ScrollControlContext';
import ContourField from './ContourField';

gsap.registerPlugin(ScrollTrigger);

export default function Process() {
  const sectionRef = useRef(null);
  const phaseListRef = useRef(null);
  const spineRef = useRef(null);
  const stepCardRefs = useRef([]);
  const monitorImgRefs = useRef([]);
  const manualLockUntilRef = useRef(0);
  const [activeStep, setActiveStep] = useState(0);
  const { t } = useLanguage();
  const { lenisRef } = useScrollControl();

  useEffect(() => {
    // Fully clipped slides can stay lazy even when the monitor is already visible.
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      monitorImgRefs.current.forEach(img => {
        if (img) img.src = img.dataset.src;
      });
    }, { rootMargin: '900px 0px' });
    observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  useNearbyEffect(sectionRef, () => {
    const section = sectionRef.current;
    if (!section) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const ctx = gsap.context(() => {
      if (!prefersReducedMotion) {
        gsap.fromTo(
          '.process-line-inner',
          { yPercent: 108 },
          {
            yPercent: 0,
            duration: 0.95,
            stagger: 0.12,
            ease: 'power4.out',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: section,
              start: 'top 84%',
              once: true,
            },
          }
        );

        gsap.fromTo(
          '.process-subtext',
          { y: 20, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.8,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: section,
              start: 'top 82%',
              once: true,
            },
          }
        );

        // Continuous Olive vertical spine tracking phase list progress
        if (spineRef.current && phaseListRef.current) {
          gsap.fromTo(
            spineRef.current,
            { scaleY: 0 },
            {
              scaleY: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: phaseListRef.current,
                start: 'top 65%',
                end: 'bottom 45%',
                scrub: true,
              },
            }
          );
        }
      }

      stepCardRefs.current.forEach((card, idx) => {
        if (!card) return;
        ScrollTrigger.create({
          trigger: card,
          start: 'top 52%',
          end: 'bottom 52%',
          onEnter: () => {
            if (Date.now() < manualLockUntilRef.current) return;
            setActiveStep(idx);
          },
          onEnterBack: () => {
            if (Date.now() < manualLockUntilRef.current) return;
            setActiveStep(idx);
          },
        });
      });
    }, section);

    let mm;
    if (!prefersReducedMotion) {
      mm = gsap.matchMedia();
      mm.add('(min-width: 1024px)', () => {
        stepCardRefs.current.forEach((card, idx) => {
          if (card) {
            gsap.fromTo(
              card,
              { y: 40, scale: 0.96, opacity: 0.73 },
              {
                y: 0,
                scale: 1,
                opacity: 1,
                ease: 'power2.out',
                scrollTrigger: {
                  trigger: card,
                  start: 'top 94%',
                  end: 'top 58%',
                  scrub: 0.4,
                },
              }
            );
          }

          const imgEl = monitorImgRefs.current[idx];
          if (!imgEl) return;

          if (idx === 0) {
            gsap.set(imgEl, { clipPath: 'inset(0% 0% 0% 0%)', scale: 1.08 });
            gsap.to(imgEl, {
              scale: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: section,
                start: 'top 80%',
                end: 'top 20%',
                scrub: 0.5,
              },
            });
            return;
          }

          if (!card) return;
          gsap.fromTo(imgEl,
            { clipPath: 'inset(100% 0% 0% 0%)', scale: 1.16 },
            {
              clipPath: 'inset(0% 0% 0% 0%)', scale: 1, ease: 'power2.inOut',
              scrollTrigger: {
                trigger: card, start: 'top 81%', end: 'top 32%', scrub: 0.25,
              },
            }
          );
        });

        return () => {
          const cards = stepCardRefs.current.filter(Boolean);
          if (cards.length) gsap.set(cards, { clearProps: 'transform,opacity' });
          monitorImgRefs.current.forEach((el, idx) => {
            if (!el) return;
            gsap.set(el, { clearProps: 'transform' });
            if (idx > 0) el.style.clipPath = '';
          });
        };
      });

      mm.add('(max-width: 1023px)', () => {
        stepCardRefs.current.forEach((card) => {
          if (!card) return;
          gsap.fromTo(
            card,
            { y: 30, scale: 0.965, opacity: 0.73 },
            {
              y: 0,
              scale: 1,
              opacity: 1,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: card,
                start: 'top 95%',
                end: 'top 66%',
                scrub: 0.18,
              },
            }
          );
        });

        return () => {
          const targets = stepCardRefs.current.filter(Boolean);
          if (targets.length) gsap.set(targets, { clearProps: 'transform,opacity' });
        };
      });
    }

    return () => {
      if (mm) mm.revert();
      monitorImgRefs.current.forEach((el, idx) => {
        if (el && idx > 0) {
          el.style.clipPath = '';
        }
      });
      ctx.revert();
    };
  });

  const handleCardSelect = (idx) => {
    manualLockUntilRef.current = Date.now() + 800;
    setActiveStep(idx);
    if (window.innerWidth >= 1024) {
      const card = stepCardRefs.current[idx];
      if (card) {
        if (lenisRef?.current) {
          lenisRef.current.scrollTo(card, { offset: -120, duration: 0.8 });
        } else {
          card.scrollIntoView({ behavior: prefersReduced ? 'instant' : 'smooth', block: 'center' });
        }
      }
    }
  };

  const steps = t.process.steps;
  const currentStep = steps[activeStep] || steps[0];
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  return (
    <section
      id="process"
      ref={sectionRef}
      data-canvas-theme="light"
      className="relative isolate w-full bg-[#F2F2EC] text-[#11120E] py-20 md:py-28 px-4 sm:px-8 overflow-x-clip"
    >
      <ContourField variant="stone" />

      <div
        data-thread-anchor="process-top"
        aria-hidden="true"
        className="hidden md:block pointer-events-none absolute left-4 top-24 w-2 h-2"
      />
      <div
        data-thread-anchor="process-bottom"
        aria-hidden="true"
        className="hidden md:block pointer-events-none absolute left-4 bottom-12 w-2 h-2"
      />

      <div className="relative z-10 max-w-[1440px] mx-auto space-y-12 md:space-y-16">
        {/* Header */}
        <div className="max-w-3xl">
          <h2 className="kx-display text-[clamp(2.8rem,6.2vw,5.25rem)] leading-[0.86] text-[#11120E] mb-4">
            <span className="block overflow-hidden pb-[0.04em]">
              <span className="process-line-inner block">{t.process.headingLine1}</span>
            </span>
            <span className="block overflow-hidden pb-[0.06em] text-[#282B1E]">
              <span className="process-line-inner ln-serif italic block">{t.process.headingLine2}</span>
            </span>
          </h2>
          <p className="process-subtext text-sm sm:text-base text-[#4B4E3E] max-w-[54ch] leading-relaxed">
            {t.process.subtext}
          </p>
        </div>

        {/* 12-Column Sticky Monitor + Ordered Engineering Steps */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left 5 Columns: Sticky Viewfinder Monitor (opaque stone backing prevents underlying card bleed on mobile) */}
          <div className="lg:col-span-5 sticky top-16 lg:top-[14vh] z-20 bg-[#F2F2EC] pt-1 pb-3 -mx-1 px-1 border-b border-[#282B1E]/15 lg:border-b-0 lg:bg-transparent lg:p-0 lg:m-0">
            <div className="relative w-full aspect-[16/9] sm:aspect-[16/10] lg:aspect-[4/5] max-h-[195px] sm:max-h-[245px] lg:max-h-none rounded-2xl bg-[#11120E] overflow-hidden border border-[#282B1E]/20">
              {steps.map((step, idx) => (
                <img
                  key={step.num}
                  ref={(el) => {
                    monitorImgRefs.current[idx] = el;
                  }}
                  data-src={step.image}
                  alt={step.title}
                  decoding="async"
                  className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-200 lg:transition-none ${
                    idx === activeStep
                      ? 'opacity-100'
                      : prefersReduced
                      ? 'opacity-0'
                      : 'opacity-0 lg:opacity-100'
                  }`}
                  style={{ zIndex: idx + 1 }}
                />
              ))}

              <svg key={activeStep} data-loop="" className="process-circuit" viewBox="0 0 144 36" aria-hidden="true">
                <path d={['M8 18H45L57 6H88L100 18H136','M8 18H42L52 8H92L102 18H136 M42 18L52 28H92L102 18','M8 18H62L72 8L82 18H136 M62 18L72 28L82 18','M8 18H54L64 8H84L94 18H136'][activeStep]} />
                {[8, 136].map(x => <circle key={x} cx={x} cy="18" r="3" />)}
              </svg>
              {/* Scrim */}
              <div className="absolute inset-0 bg-gradient-to-t from-[#11120E] via-[#11120E]/25 to-[#11120E]/65 z-10 pointer-events-none" />

              {/* Bottom Stage Caption + 4-Segment Progress Bar */}
              <div className="absolute bottom-6 inset-x-7 z-20 space-y-4">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#D2FF00] mb-1">
                    {currentStep.tag}
                  </p>
                  <h3 className="kx-display text-3xl sm:text-4xl text-[#F2F2EC] leading-none">
                    {currentStep.title}
                  </h3>
                </div>

                <div data-loop="" className="process-meter grid grid-cols-4 gap-2" aria-hidden="true">
                  {steps.map((s, idx) => (
                    <span
                      key={s.num}
                      data-current={idx === activeStep || undefined}
                      className={`h-1 rounded-full transition-colors duration-300 ${
                        idx <= activeStep ? 'bg-[#D2FF00]' : 'bg-[#F2F2EC]/25'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Right 7 Columns: Continuous Vertical Spine + 4 Engineering Phase Cards */}
          <div ref={phaseListRef} className="lg:col-span-7 relative sm:pl-7">
            <div
              className="hidden sm:block absolute left-0 top-2 bottom-2 w-0.5 bg-[#282B1E]/15 rounded-full overflow-hidden"
              aria-hidden="true"
            >
              <div ref={spineRef} data-loop="" data-flow-line="" className="w-full h-full bg-[#282B1E] origin-top" />
            </div>

            <ol className="space-y-5">
              {steps.map((step, idx) => {
                const isActive = idx === activeStep;
                return (
                  <li
                    key={step.num}
                    ref={(el) => {
                      stepCardRefs.current[idx] = el;
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => handleCardSelect(idx)}
                      aria-pressed={isActive}
                      className={`relative w-full text-left p-6 sm:p-8 rounded-2xl border overflow-hidden transition-colors duration-200 ${
                        isActive
                          ? 'bg-[#282B1E] text-[#F2F2EC] border-[#282B1E]'
                          : 'bg-white text-[#11120E] border-[#282B1E]/15 hover:border-[#282B1E]/40'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <span
                          className={`font-mono text-xs font-semibold ${
                            isActive ? 'text-[#B6BAAB]' : 'text-[#4B4E3E]'
                          }`}
                        >
                          {step.num} /
                        </span>
                        <span
                          className={`font-mono text-[11px] uppercase tracking-[0.08em] px-3 py-1 rounded-full border ${
                            isActive
                              ? 'border-[#D2FF00] bg-[#D2FF00] text-[#11120E] font-semibold'
                              : 'border-[#282B1E]/20 bg-[#F2F2EC] text-[#282B1E]'
                          }`}
                        >
                          {step.tag}
                        </span>
                      </div>

                      <h3
                        className={`kx-display text-3xl sm:text-4xl leading-none mb-3 ${
                          isActive ? 'text-[#D2FF00]' : 'text-[#11120E]'
                        }`}
                      >
                        {step.title}
                      </h3>

                      <p
                        className={`text-sm sm:text-base leading-relaxed max-w-[60ch] mb-4 ${
                          isActive ? 'text-[#F2F2EC]/90' : 'text-[#4B4E3E]'
                        }`}
                      >
                        {step.desc}
                      </p>

                      <div
                        className={`inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.06em] ${
                          isActive ? 'text-[#F2F2EC]' : 'text-[#11120E]'
                        }`}
                      >
                        <span
                          data-loop="" data-pulse={isActive || undefined} className={`w-2 h-2 rounded-full shrink-0 ${
                            isActive ? 'bg-[#D2FF00]' : 'bg-[#282B1E]'
                          }`}
                          aria-hidden="true"
                        />
                        <span className="font-semibold">{t.process.deliverableLabel}</span>
                        <span className={isActive ? 'text-[#B6BAAB]' : 'text-[#4B4E3E]'}>
                          {step.deliverable}
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
