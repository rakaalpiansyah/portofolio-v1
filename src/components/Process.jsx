import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useLanguage } from '../context/LanguageContext';

gsap.registerPlugin(ScrollTrigger);

export default function Process() {
  const sectionRef = useRef(null);
  const phaseListRef = useRef(null);
  const spineRef = useRef(null);
  const stepCardRefs = useRef([]);
  const monitorImgRefs = useRef([]);
  const monitorCaptionRef = useRef(null);
  const manualLockUntilRef = useRef(0);
  const [activeStep, setActiveStep] = useState(0);
  const { t } = useLanguage();

  useEffect(() => {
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
              toggleActions: 'play none none reverse',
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
              toggleActions: 'play none none reverse',
            },
          }
        );

        // Continuous Vermilion vertical spine tracking phase list progress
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
                scrub: 0.4,
              },
            }
          );
        }
      }

      stepCardRefs.current.forEach((card, idx) => {
        if (!card) return;
        ScrollTrigger.create({
          trigger: card,
          start: 'top 62%',
          end: 'bottom 46%',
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
          if (!card || idx === 0) return;
          const imgEl = monitorImgRefs.current[idx];
          if (!imgEl) return;

          const proxy = { p: 0 };
          const applyWipe = (p) => {
            const insetTop = ((1 - p) * 100).toFixed(2);
            const scaleVal = (1.12 - p * 0.12).toFixed(4);
            imgEl.style.clipPath = `inset(${insetTop}% 0% 0% 0%)`;
            imgEl.style.transform = `scale(${scaleVal})`;
          };
          applyWipe(0);

          gsap.to(proxy, {
            p: 1,
            ease: 'none',
            onUpdate: () => applyWipe(proxy.p),
            scrollTrigger: {
              trigger: card,
              start: 'top 80%',
              end: 'top 30%',
              scrub: 0.45,
            },
          });
        });

        return () => {
          monitorImgRefs.current.forEach((el, idx) => {
            if (el && idx > 0) {
              el.style.clipPath = '';
              el.style.transform = '';
            }
          });
        };
      });
    }

    return () => {
      if (mm) mm.revert();
      monitorImgRefs.current.forEach((el, idx) => {
        if (el && idx > 0) {
          el.style.clipPath = '';
          el.style.transform = '';
        }
      });
      ctx.revert();
    };
  }, []);

  useEffect(() => {
    if (!monitorCaptionRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    gsap.fromTo(
      monitorCaptionRef.current,
      { opacity: 0.3, y: 10 },
      { opacity: 1, y: 0, duration: 0.32, ease: 'power2.out', overwrite: 'auto' }
    );
  }, [activeStep]);

  const handleCardSelect = (idx) => {
    manualLockUntilRef.current = Date.now() + 800;
    setActiveStep(idx);
    if (window.innerWidth >= 1024) {
      const card = stepCardRefs.current[idx];
      if (card) {
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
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
      className="relative isolate w-full bg-white text-[#0B0E1A] py-20 md:py-28 px-4 sm:px-8 border-t border-[#0B0E1A]/10"
    >
      <div className="max-w-[1440px] mx-auto space-y-12 md:space-y-16">
        {/* Header */}
        <div className="max-w-3xl">
          <h2 className="kx-display text-[clamp(2.8rem,6.2vw,5.25rem)] leading-[0.86] text-[#0B0E1A] mb-4">
            <span className="block overflow-hidden pb-[0.04em]">
              <span className="process-line-inner block">{t.process.headingLine1}</span>
            </span>
            <span className="block overflow-hidden pb-[0.04em] text-[#C92A1D]">
              <span className="process-line-inner block">{t.process.headingLine2}</span>
            </span>
          </h2>
          <p className="process-subtext text-sm sm:text-base text-[#4A5068] max-w-[54ch] leading-relaxed">
            {t.process.subtext}
          </p>
        </div>

        {/* 12-Column Sticky Monitor + Ordered Engineering Steps */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Left 5 Columns: Sticky Viewfinder Monitor (sticky below header on mobile/tablet too) */}
          <div className="lg:col-span-5 sticky top-[68px] lg:top-[14vh] z-20 bg-white/95 pt-1 pb-3 -mx-1 px-1 lg:bg-transparent lg:p-0 lg:m-0">
            <div className="relative w-full aspect-[16/9] sm:aspect-[16/10] lg:aspect-[4/5] rounded-2xl bg-[#080A12] overflow-hidden border border-[#0B0E1A]/15">
              {steps.map((step, idx) => (
                <img
                  key={step.num}
                  ref={(el) => {
                    monitorImgRefs.current[idx] = el;
                  }}
                  src={step.image}
                  alt={step.title}
                  decoding="async"
                  className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
                    idx === activeStep
                      ? 'opacity-100'
                      : prefersReduced
                      ? 'opacity-0'
                      : 'opacity-0 lg:opacity-100'
                  }`}
                  style={{
                    zIndex: idx + 1,
                    clipPath: idx === 0 ? 'inset(0% 0% 0% 0%)' : undefined,
                  }}
                />
              ))}

              {/* Scrim & Scanlines */}
              <div className="absolute inset-0 bg-gradient-to-t from-[#080A12] via-[#080A12]/25 to-[#080A12]/65 z-10 pointer-events-none" />
              <div className="kx-scan absolute inset-0 z-10 pointer-events-none opacity-45" />

              {/* Viewfinder Corner Brackets */}
              <div className="absolute top-4 left-4 w-4 h-4 border-t-2 border-l-2 border-white/80 z-20 pointer-events-none" />
              <div className="absolute top-4 right-4 w-4 h-4 border-t-2 border-r-2 border-white/80 z-20 pointer-events-none" />
              <div className="absolute bottom-4 left-4 w-4 h-4 border-b-2 border-l-2 border-white/80 z-20 pointer-events-none" />
              <div className="absolute bottom-4 right-4 w-4 h-4 border-b-2 border-r-2 border-white/80 z-20 pointer-events-none" />

              {/* Bottom Stage Caption + 4-Segment Progress Bar */}
              <div className="absolute bottom-6 inset-x-7 z-20 space-y-4">
                <div ref={monitorCaptionRef}>
                  <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#FF5B4D] mb-1">
                    {currentStep.tag}
                  </p>
                  <h3 className="kx-display text-3xl sm:text-4xl text-white leading-none">
                    {currentStep.title}
                  </h3>
                </div>

                <div className="grid grid-cols-4 gap-2" aria-hidden="true">
                  {steps.map((s, idx) => (
                    <span
                      key={s.num}
                      className={`h-1 rounded-full transition-colors duration-300 ${
                        idx <= activeStep ? 'bg-[#FF5B4D]' : 'bg-white/25'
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
              className="hidden sm:block absolute left-0 top-2 bottom-2 w-0.5 bg-[#0B0E1A]/10 rounded-full overflow-hidden"
              aria-hidden="true"
            >
              <div ref={spineRef} className="w-full h-full bg-[#C92A1D] origin-top" />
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
                    data-thread-anchor={idx === 1 ? 'process-steps' : undefined}
                    data-thread-loop={idx === 1 ? 'circle' : undefined}
                  >
                    <button
                      type="button"
                      onClick={() => handleCardSelect(idx)}
                      aria-pressed={isActive}
                      className={`relative w-full text-left p-6 sm:p-8 rounded-2xl border transition-colors duration-200 overflow-hidden ${
                        isActive
                          ? 'bg-[#F5F4F0] border-[#C92A1D]'
                          : 'bg-white border-[#0B0E1A]/12 hover:border-[#0B0E1A]/35'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <span className="font-mono text-xs font-semibold text-[#4A5068]">
                          {step.num} /
                        </span>
                        <span className="font-mono text-[11px] uppercase tracking-[0.08em] px-3 py-1 rounded-full border border-[#0B0E1A]/15 bg-white text-[#0B0E1A]">
                          {step.tag}
                        </span>
                      </div>

                      <h3
                        className={`kx-display text-3xl sm:text-4xl leading-none mb-3 transition-colors ${
                          isActive ? 'text-[#C92A1D]' : 'text-[#0B0E1A]'
                        }`}
                      >
                        {step.title}
                      </h3>

                      <p className="text-sm sm:text-base text-[#4A5068] leading-relaxed max-w-[60ch] mb-4">
                        {step.desc}
                      </p>

                      <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.06em] text-[#0B0E1A]">
                        <span className="w-2 h-2 rounded-full bg-[#C92A1D] shrink-0" aria-hidden="true" />
                        <span className="font-semibold">{t.process.deliverableLabel}</span>
                        <span className="text-[#4A5068]">{step.deliverable}</span>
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
