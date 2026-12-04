import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight } from '@phosphor-icons/react';
import { useLanguage } from '../context/LanguageContext';

gsap.registerPlugin(ScrollTrigger);

export default function Capabilities({ onNavigate }) {
  const sectionRef = useRef(null);
  const leftArcRef = useRef(null);
  const rightArcRef = useRef(null);
  const readoutRef = useRef(null);

  const [hoveredCap, setHoveredCap] = useState(null);
  const [pinnedCap, setPinnedCap] = useState(null);
  const { t } = useLanguage();

  const effectiveCapIndex = hoveredCap !== null ? hoveredCap : pinnedCap;
  const activeCap =
    effectiveCapIndex !== null ? t.capabilities.items[effectiveCapIndex] : null;
  const isLeftActive = effectiveCapIndex !== null && effectiveCapIndex < 3;
  const isRightActive = effectiveCapIndex !== null && effectiveCapIndex >= 3;

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.cap-line-inner',
        { yPercent: 105 },
        {
          yPercent: 0,
          duration: 0.95,
          stagger: 0.12,
          ease: 'power4.out',
          clearProps: 'transform',
          scrollTrigger: {
            trigger: section,
            start: 'top 80%',
            toggleActions: 'play none none reverse',
          },
        }
      );

      gsap.fromTo(
        ['.cap-center-sub', '.cap-center-cta'],
        { y: 22, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.85,
          stagger: 0.1,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: section,
            start: 'top 76%',
            toggleActions: 'play none none reverse',
          },
        }
      );
    }, section);

    const mm = gsap.matchMedia();

    mm.add('(min-width: 768px)', () => {
      [leftArcRef.current, rightArcRef.current].forEach((arc) => {
        if (!arc) return;
        const len = arc.getTotalLength();
        gsap.set(arc, { strokeDasharray: len, strokeDashoffset: len });
        gsap.to(arc, {
          strokeDashoffset: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: section,
            start: 'top 84%',
            end: 'bottom 80%',
            scrub: 0.6,
          },
        });
      });

      // Arc-hugging radial curve entry (zero CSS blur)
      const leftNodes = gsap.utils.toArray('.cap-orbital-left', section);
      const rightNodes = gsap.utils.toArray('.cap-orbital-right', section);

      const scrubRadialNode = (node, idx, dir) => {
        const proxy = { p: 0 };
        const yCurveOffset = (idx - 1) * 18;
        const apply = () => {
          const p = proxy.p;
          const xVal = ((1 - p) * 34 * dir).toFixed(1);
          const yVal = ((1 - p) * yCurveOffset).toFixed(1);
          node.style.opacity = (0.28 + 0.72 * p).toFixed(2);
          node.style.transform = `translate3d(${xVal}px, ${yVal}px, 0)`;
        };
        apply();

        gsap.to(proxy, {
          p: 1,
          ease: 'none',
          onUpdate: apply,
          scrollTrigger: {
            trigger: section,
            start: `${4 + idx * 7}% 88%`,
            end: `${16 + idx * 7}% 72%`,
            scrub: 0.55,
          },
        });
      };

      leftNodes.forEach((node, idx) => scrubRadialNode(node, idx, -1));
      rightNodes.forEach((node, idx) => scrubRadialNode(node, idx, 1));

      return () => {
        [...leftNodes, ...rightNodes].forEach((node) => {
          node.style.opacity = '';
          node.style.transform = '';
        });
      };
    });

    mm.add('(max-width: 767px)', () => {
      gsap.fromTo(
        '.cap-mobile-item',
        { y: 24, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.7,
          stagger: 0.08,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: '.cap-mobile-list',
            start: 'top 85%',
            toggleActions: 'play none none reverse',
          },
        }
      );
    });

    return () => {
      ctx.revert();
      mm.revert();
    };
  }, []);

  useEffect(() => {
    if (!readoutRef.current || effectiveCapIndex === null) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    gsap.fromTo(
      readoutRef.current,
      { opacity: 0, y: 6 },
      { opacity: 1, y: 0, duration: 0.28, ease: 'power2.out', overwrite: 'auto' }
    );
  }, [effectiveCapIndex]);

  const leftItems = t.capabilities.items.slice(0, 3);
  const rightItems = t.capabilities.items.slice(3, 6);

  const toggleCap = (idx) => {
    setPinnedCap((prev) => (prev === idx ? null : idx));
  };

  const handleCta = (e) => {
    e.preventDefault();
    if (onNavigate) {
      onNavigate('#contact');
    } else {
      document.querySelector('#contact')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section
      id="capabilities"
      ref={sectionRef}
      data-canvas-theme="accent"
      className="relative isolate w-full bg-[#C92A1D] text-white kx-grid-accent pt-24 pb-16 md:pt-28 md:pb-20 lg:pt-28 lg:pb-24 px-4 sm:px-8 overflow-hidden"
    >
      <div className="max-w-[1440px] mx-auto relative">
        {/* Continuous Thread Top Apex Anchor */}
        <div
          data-thread-anchor="capabilities-apex"
          className="mx-auto w-2 h-2 mb-6 md:mb-8 pointer-events-none"
          aria-hidden="true"
        />

        {/* Desktop Orbital Twin-Arc Interactive Composition */}
        <div
          onMouseLeave={() => setHoveredCap(null)}
          className="hidden md:grid grid-cols-12 gap-4 lg:gap-6 items-center relative min-h-[460px] xl:min-h-[540px]"
        >
          {/* Twin Opposing SVG Elliptical Arcs + Flowing Active Signal */}
          <svg
            viewBox="0 0 1200 600"
            fill="none"
            className="absolute inset-0 w-full h-full pointer-events-none"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              ref={leftArcRef}
              d="M 405 32 C 352 155, 352 445, 405 568"
              stroke="#FFFFFF"
              strokeWidth={isLeftActive ? '2.5' : '2'}
              strokeOpacity={isLeftActive ? '0.95' : '0.45'}
              className="transition-[stroke-opacity,stroke-width] duration-200"
            />
            <path
              ref={rightArcRef}
              d="M 795 32 C 848 155, 848 445, 795 568"
              stroke="#FFFFFF"
              strokeWidth={isRightActive ? '2.5' : '2'}
              strokeOpacity={isRightActive ? '0.95' : '0.45'}
              className="transition-[stroke-opacity,stroke-width] duration-200"
            />

            {isLeftActive && (
              <path
                d="M 405 32 C 352 155, 352 445, 405 568"
                stroke="#FFFFFF"
                strokeWidth="3.5"
                strokeLinecap="round"
                className="kx-arc-signal"
              />
            )}
            {isRightActive && (
              <path
                d="M 795 32 C 848 155, 848 445, 795 568"
                stroke="#FFFFFF"
                strokeWidth="3.5"
                strokeLinecap="round"
                className="kx-arc-signal"
              />
            )}

            <circle cx="405" cy="32" r="4" fill="#FFFFFF" />
            <circle cx="405" cy="568" r="4" fill="#FFFFFF" />
            <circle cx="795" cy="32" r="4" fill="#FFFFFF" />
            <circle cx="795" cy="568" r="4" fill="#FFFFFF" />
          </svg>

          {/* Left 3 Interactive Orbital Nodes */}
          <div className="col-span-4 space-y-8 xl:space-y-11 pr-2 lg:pr-6 relative z-10 text-right">
            {leftItems.map((item, idx) => {
              const globalIdx = idx;
              const isSelected = effectiveCapIndex === globalIdx;
              const isDimmed = effectiveCapIndex !== null && !isSelected;
              return (
                <button
                  key={item.num}
                  type="button"
                  onClick={() => toggleCap(globalIdx)}
                  onMouseEnter={() => setHoveredCap(globalIdx)}
                  onFocus={() => setHoveredCap(globalIdx)}
                  onBlur={() => setHoveredCap(null)}
                  aria-pressed={pinnedCap === globalIdx}
                  className="cap-orbital-left group block w-full text-right relative pr-2 lg:pr-8 py-1.5 min-h-[44px] rounded-xl cursor-pointer"
                >
                  <div
                    className={`transition-opacity duration-200 ${
                      isDimmed ? 'opacity-35 group-hover:opacity-100' : 'opacity-100'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`hidden lg:flex absolute right-0 top-2.5 w-3.5 h-3.5 rounded-full transition-transform duration-200 ${
                        isSelected
                          ? 'bg-white border-2 border-[#FFFFFF] ring-4 ring-white/40 scale-125'
                          : 'bg-white border-4 border-[#C92A1D] ring-2 ring-white group-hover:scale-110'
                      }`}
                    />
                    <span className="font-mono text-xs font-semibold tracking-[0.1em] text-white/95 block mb-1">
                      {item.num}
                    </span>
                    <h3 className="kx-display text-2xl lg:text-4xl text-white leading-none mb-2">
                      {item.title}
                    </h3>
                    <p className="text-sm text-white leading-relaxed max-w-[34ch] ml-auto">
                      {item.desc}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Center Focal Display Statement + Borderless Inline Stack Line + CTA */}
          <div className="col-span-4 text-center px-2 relative z-10 space-y-5">
            <h2 className="kx-display text-[clamp(2.5rem,4.6vw,5.25rem)] leading-[0.86] text-white">
              <span className="block overflow-hidden pb-[0.04em]">
                <span className="cap-line-inner block">{t.capabilities.headingLine1}</span>
              </span>
              <span className="block overflow-hidden pb-[0.04em] text-[#FFD8D2]">
                <span className="cap-line-inner block">{t.capabilities.headingLine2}</span>
              </span>
            </h2>
            <p className="cap-center-sub text-sm sm:text-base text-white leading-relaxed max-w-[34ch] mx-auto">
              {t.capabilities.subtext}
            </p>

            {/* Borderless Minimal Inline Stack Readout */}
            <div
              aria-live="polite"
              className="min-h-[24px] flex items-center justify-center px-2"
            >
              {activeCap && (
                <p
                  ref={readoutRef}
                  className="font-mono text-xs uppercase tracking-[0.08em] text-[#FFD8D2] leading-snug"
                >
                  {activeCap.stack?.join(' / ')}
                </p>
              )}
            </div>

            <div className="cap-center-cta">
              <a
                href="#contact"
                onClick={handleCta}
                className="min-h-[44px] px-7 py-3 rounded-full border border-white text-white hover:bg-white hover:text-[#C92A1D] active:scale-[0.98] transition-colors inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em]"
              >
                <span>{t.capabilities.cta}</span>
                <ArrowUpRight weight="bold" className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Right 3 Interactive Orbital Nodes */}
          <div className="col-span-4 space-y-8 xl:space-y-11 pl-2 lg:pl-6 relative z-10 text-left">
            {rightItems.map((item, idx) => {
              const globalIdx = idx + 3;
              const isSelected = effectiveCapIndex === globalIdx;
              const isDimmed = effectiveCapIndex !== null && !isSelected;
              return (
                <button
                  key={item.num}
                  type="button"
                  onClick={() => toggleCap(globalIdx)}
                  onMouseEnter={() => setHoveredCap(globalIdx)}
                  onFocus={() => setHoveredCap(globalIdx)}
                  onBlur={() => setHoveredCap(null)}
                  aria-pressed={pinnedCap === globalIdx}
                  className="cap-orbital-right group block w-full text-left relative pl-2 lg:pl-8 py-1.5 min-h-[44px] rounded-xl cursor-pointer"
                >
                  <div
                    className={`transition-opacity duration-200 ${
                      isDimmed ? 'opacity-35 group-hover:opacity-100' : 'opacity-100'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`hidden lg:flex absolute left-0 top-2.5 w-3.5 h-3.5 rounded-full transition-transform duration-200 ${
                        isSelected
                          ? 'bg-white border-2 border-[#FFFFFF] ring-4 ring-white/40 scale-125'
                          : 'bg-white border-4 border-[#C92A1D] ring-2 ring-white group-hover:scale-110'
                      }`}
                    />
                    <span className="font-mono text-xs font-semibold tracking-[0.1em] text-white/95 block mb-1">
                      {item.num}
                    </span>
                    <h3 className="kx-display text-2xl lg:text-4xl text-white leading-none mb-2">
                      {item.title}
                    </h3>
                    <p className="text-sm text-white leading-relaxed max-w-[34ch]">{item.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Mobile Interactive Numbered Stack */}
        <div className="md:hidden space-y-8">
          <div className="text-center space-y-4">
            <h2 className="kx-display text-[clamp(2.8rem,12vw,4rem)] leading-[0.86] text-white">
              <span className="block overflow-hidden pb-[0.04em]">
                <span className="cap-line-inner block">{t.capabilities.headingLine1}</span>
              </span>
              <span className="block overflow-hidden pb-[0.04em] text-[#FFD8D2]">
                <span className="cap-line-inner block">{t.capabilities.headingLine2}</span>
              </span>
            </h2>
            <p className="cap-center-sub text-sm text-white leading-relaxed max-w-[42ch] mx-auto">
              {t.capabilities.subtext}
            </p>
          </div>

          <ol className="cap-mobile-list space-y-3">
            {t.capabilities.items.map((item, idx) => {
              const isOpen = pinnedCap === idx;
              return (
                <li key={item.num} className="cap-mobile-item border-t border-white/25 pt-3">
                  <button
                    type="button"
                    onClick={() => toggleCap(idx)}
                    aria-pressed={isOpen}
                    className="w-full min-h-[44px] py-1.5 text-left flex items-start gap-4"
                  >
                    <span className="font-mono text-xs font-bold text-[#FFD8D2] pt-1 shrink-0">
                      {item.num}
                    </span>
                    <div className="flex-1 space-y-1.5">
                      <h3 className="kx-display text-2xl text-white leading-none">
                        {item.title}
                      </h3>
                      <p className="text-sm text-white leading-relaxed">{item.desc}</p>
                      {item.stack && isOpen && (
                        <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#FFD8D2] pt-1">
                          {item.stack.join(' / ')}
                        </p>
                      )}
                    </div>
                  </button>
                </li>
              );
            })}
          </ol>

          <div className="cap-center-cta text-center pt-2">
            <a
              href="#contact"
              onClick={handleCta}
              className="min-h-[44px] px-7 py-3 rounded-full border border-white text-white hover:bg-white hover:text-[#C92A1D] inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em]"
            >
              <span>{t.capabilities.cta}</span>
              <ArrowUpRight weight="bold" className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
