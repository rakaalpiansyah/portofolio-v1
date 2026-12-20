import React, { useRef } from 'react';
import useNearbyEffect from '../hooks/useNearbyEffect';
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
  const line1Ref = useRef(null);
  const line2Ref = useRef(null);
  const cardRefs = useRef([]);
  const imgRefs = useRef([]);

  useNearbyEffect(wrapRef, () => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const mm = gsap.matchMedia();

    const setupCollageScroll = (driftRange, isMobile) => {
      const ctx = gsap.context(() => {
        if (!isMobile && starRef.current) {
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

        if (line1Ref.current) {
          gsap.fromTo(
            line1Ref.current,
            { xPercent: -driftRange },
            {
              xPercent: driftRange,
              ease: 'none',
              scrollTrigger: {
                trigger: wrap,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.6,
              },
            }
          );
        }

        if (line2Ref.current) {
          gsap.fromTo(
            line2Ref.current,
            { xPercent: driftRange },
            {
              xPercent: -driftRange,
              ease: 'none',
              scrollTrigger: {
                trigger: wrap,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.6,
              },
            }
          );
        }

        cardRefs.current.forEach((el, idx) => {
          if (!el) return;
          const plate = COLLAGE_PLATES[idx];
          const rotDeg = parseFloat(plate.rot) || 0;
          const fromY = isMobile ? (idx % 2 === 0 ? 14 : -14) : plate.fromY;
          const toY = isMobile ? (idx % 2 === 0 ? -14 : 14) : plate.toY;

          const cardTl = gsap.timeline({
            scrollTrigger: {
              trigger: el,
              start: 'top 96%',
              end: 'bottom top',
              scrub: isMobile ? 0.18 : 0.34,
            },
          });

          cardTl
            .fromTo(
              el,
              { y: fromY + 40, scale: 0.91, opacity: 0.45, rotate: rotDeg * 2.2 },
              { y: 0, scale: 1, opacity: 1, rotate: rotDeg, duration: 0.42, ease: 'power2.out' }
            )
            .to(el, { y: toY, rotate: rotDeg * -0.4, duration: 0.58, ease: 'none' });

          const imgEl = imgRefs.current[idx];
          if (imgEl) {
            // The image opens inside its moving frame, then travels more slowly than the frame.
            const startMask = idx % 2 ? 'inset(0% 0% 92% 0%)' : 'inset(92% 0% 0% 0%)';
            cardTl
              .fromTo(imgEl, { clipPath: startMask },
                { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.32, ease: 'power2.out' }, 0)
              .fromTo(imgEl, { yPercent: -5, scale: 1.24 },
                { yPercent: 5, scale: 1.12, duration: 1, ease: 'none' }, 0);
          }
        });
      }, wrap);

      return () => {
        ctx.revert();
        cardRefs.current.forEach((el, idx) => {
          if (el) el.style.transform = `rotate(${COLLAGE_PLATES[idx].rot})`;
        });
      };
    };

    mm.add('(min-width: 768px)', () => setupCollageScroll(7, false));
    mm.add('(max-width: 767px)', () => setupCollageScroll(4, true));

    return () => mm.revert();
  });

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
            <span ref={line1Ref} className="block will-change-transform">
              {t.collage.stickyLine1}
            </span>
            <span
              ref={line2Ref}
              className="block ln-serif italic text-[#282B1E]/40 pb-1 will-change-transform"
            >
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
              <div data-depth="8" data-loop="" style={{ '--phase': -idx * 1.17 + 's' }}
                className="floating-photo bg-white p-2 sm:p-2.5 rounded-2xl border-[2.5px] border-[#11120E] shadow-[6px_6px_0_0_#11120E]">
                <div className={`relative w-full ${plate.frameAspect} rounded-xl overflow-hidden bg-[#161812] border border-[#11120E]/20`}>
                  <img
                    ref={(el) => {
                      imgRefs.current[idx] = el;
                    }}
                    src={plate.src}
                    alt={`${caption} - Raka Alpiansyah`}
                    loading="lazy"
                    decoding="async"
                    className={`w-full h-full scale-[1.12] will-change-transform ${plate.imgClass}`}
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
