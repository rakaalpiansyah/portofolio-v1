import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useLanguage } from '../context/LanguageContext';

gsap.registerPlugin(ScrollTrigger);

const COLLAGE_PLATES = [
  {
    src: './galeri/01.jpg',
    frameAspect: 'aspect-[16/10]',
    imgClass: 'object-cover object-center',
    rot: '-5deg',
    align: 'md:justify-self-start md:mt-0',
    fromY: 28,
    toY: -34,
    aspect: 'max-w-[310px] sm:max-w-[360px]',
  },
  {
    src: './galeri/02.jpg',
    frameAspect: 'aspect-[4/5]',
    imgClass: 'object-cover object-[50%_72%]',
    rot: '4deg',
    align: 'md:justify-self-end md:mt-16',
    fromY: 48,
    toY: -48,
    aspect: 'max-w-[270px] sm:max-w-[315px]',
  },
  {
    src: './galeri/03.jpg',
    frameAspect: 'aspect-[4/5]',
    imgClass: 'object-cover object-[50%_52%]',
    rot: '-4deg',
    align: 'md:justify-self-center md:-ml-12 md:-mt-4',
    fromY: 40,
    toY: -40,
    aspect: 'max-w-[270px] sm:max-w-[315px]',
  },
  {
    src: './galeri/04.jpg',
    frameAspect: 'aspect-[16/10]',
    imgClass: 'object-cover object-center',
    rot: '6deg',
    align: 'md:justify-self-end md:mr-6 md:mt-12',
    fromY: 56,
    toY: -46,
    aspect: 'max-w-[310px] sm:max-w-[360px]',
  },
  {
    src: './galeri/05.jpg',
    frameAspect: 'aspect-[4/5]',
    imgClass: 'object-cover object-[50%_80%]',
    rot: '-5deg',
    align: 'md:justify-self-start md:ml-8 md:-mt-4',
    fromY: 44,
    toY: -44,
    aspect: 'max-w-[270px] sm:max-w-[315px]',
  },
  {
    src: './galeri/06.jpg',
    frameAspect: 'aspect-[4/5]',
    imgClass: 'object-cover object-[50%_38%]',
    rot: '4deg',
    align: 'md:justify-self-end md:mt-10',
    fromY: 38,
    toY: -42,
    aspect: 'max-w-[270px] sm:max-w-[315px]',
  },
  {
    src: './galeri/07.jpg',
    frameAspect: 'aspect-[16/10]',
    imgClass: 'object-cover object-center',
    rot: '-4deg',
    align: 'md:justify-self-start md:ml-4 md:-mt-2',
    fromY: 42,
    toY: -38,
    aspect: 'max-w-[310px] sm:max-w-[360px]',
  },
  {
    src: './galeri/08.jpg',
    frameAspect: 'aspect-[16/10]',
    imgClass: 'object-cover object-center',
    rot: '5deg',
    align: 'md:justify-self-end md:mr-4 md:mt-10',
    fromY: 48,
    toY: -44,
    aspect: 'max-w-[310px] sm:max-w-[360px]',
  },
  {
    src: './galeri/09.jpg',
    frameAspect: 'aspect-[4/5]',
    imgClass: 'object-cover object-[50%_65%]',
    rot: '-3deg',
    align: 'md:col-span-2 md:justify-self-center md:mt-2',
    fromY: 34,
    toY: -34,
    aspect: 'max-w-[275px] sm:max-w-[320px]',
  },
];

export default function StickyCollage() {
  const { t } = useLanguage();
  const wrapRef = useRef(null);
  const starRef = useRef(null);
  const cardRefs = useRef([]);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const mm = gsap.matchMedia();

    mm.add('(min-width: 768px)', () => {
      const ctx = gsap.context(() => {
        if (starRef.current) {
          gsap.fromTo(
            starRef.current,
            { rotate: -22, y: 12 },
            {
              rotate: 38,
              y: -18,
              ease: 'none',
              scrollTrigger: {
                trigger: wrap,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.7,
              },
            }
          );
        }

        cardRefs.current.forEach((el, idx) => {
          if (!el) return;
          const plate = COLLAGE_PLATES[idx];
          gsap.fromTo(
            el,
            { y: plate.fromY },
            {
              y: plate.toY,
              ease: 'none',
              scrollTrigger: {
                trigger: el,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.85,
              },
            }
          );
        });
      }, wrap);

      return () => ctx.revert();
    });

    mm.add('(max-width: 767px)', () => {
      const ctx = gsap.context(() => {
        cardRefs.current.forEach((el, idx) => {
          if (!el) return;
          const dir = idx % 2 === 0 ? 1 : -1;
          gsap.fromTo(
            el,
            { y: 14 * dir },
            {
              y: -14 * dir,
              ease: 'none',
              scrollTrigger: {
                trigger: el,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.7,
              },
            }
          );
        });
      }, wrap);

      return () => ctx.revert();
    });

    return () => mm.revert();
  }, []);

  return (
    <div
      ref={wrapRef}
      className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-8 pt-4 sm:pt-8 pb-12 sm:pb-16"
    >
      {/* Decathlon LA COLLAB Sticky Backdrop */}
      <div className="sticky top-[20vh] z-0 pointer-events-none select-none flex flex-col items-center justify-center text-center py-8 sm:py-14">
        <div className="relative inline-flex flex-col items-center">
          <div
            ref={starRef}
            aria-hidden="true"
            className="dx-sticker-badge mb-3 inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#D2FF00] text-[#11120E]"
          >
            <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 shrink-0">
              <path d="M12 1L14.8 7.6L22 6.8L17.4 12L22 17.2L14.8 16.4L12 23L9.2 16.4L2 17.2L6.6 12L2 6.8L9.2 7.6L12 1Z" />
            </svg>
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.12em]">
              {t.collage.badge}
            </span>
          </div>

          <h3 className="kx-display text-[clamp(3.2rem,9.5vw,8.5rem)] leading-[0.84] tracking-[-0.03em] text-[#282B1E]/25">
            <span className="block">{t.collage.stickyLine1}</span>
            <span className="block ln-serif italic text-[#282B1E]/40 pb-1">
              {t.collage.stickyLine2}
            </span>
          </h3>
        </div>
      </div>

      {/* Staggered Foreground Tilted Polaroid Frames */}
      <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-y-12 sm:gap-y-16 md:gap-x-10 pt-10 sm:pt-16 pb-6">
        {COLLAGE_PLATES.map((plate, idx) => {
          const caption = t.collage.captions[idx] || '';
          return (
            <figure
              key={plate.src}
              ref={(el) => {
                cardRefs.current[idx] = el;
              }}
              style={{ transform: `rotate(${plate.rot})` }}
              className={`w-full mx-auto md:mx-0 ${plate.aspect} ${plate.align} will-change-transform`}
            >
              <div className="bg-white p-2 sm:p-2.5 rounded-2xl border-[2.5px] border-[#11120E] shadow-[6px_6px_0_0_#11120E]">
                <div className={`relative w-full ${plate.frameAspect} rounded-xl overflow-hidden bg-[#161812] border border-[#11120E]/20`}>
                  <img
                    src={plate.src}
                    alt={`${caption} - Raka Alpiansyah`}
                    loading="lazy"
                    decoding="async"
                    className={`w-full h-full ${plate.imgClass}`}
                  />
                </div>
                <figcaption className="pt-2 px-1 flex items-center justify-between gap-2 font-mono text-[10px] sm:text-[11px] font-semibold text-[#11120E]">
                  <span className="truncate">{caption}</span>
                  <span className="text-[#4B4E3E] tabular-nums shrink-0">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                </figcaption>
              </div>
            </figure>
          );
        })}
      </div>
    </div>
  );
}
