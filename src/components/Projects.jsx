import React, { useEffect, useRef, useState } from 'react';
import useNearbyEffect from '../hooks/useNearbyEffect';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useReducedMotion } from 'framer-motion';
import { ArrowDownLeft, ArrowUpRight, GithubLogo } from '@phosphor-icons/react';
import { useLanguage } from '../context/LanguageContext';
import { useScrollControl } from '../context/ScrollControlContext';
import useDesktopLayout from '../hooks/useDesktopLayout';
import { STATIC_PROJECT_META } from '../data/projectsMeta';
import ContourField from './ContourField';
import ProjectVisual from './ProjectVisual';
import ProjectLoop from './ProjectLoop';
import './Projects.css';

gsap.registerPlugin(ScrollTrigger);

export default function Projects() {
  const { lang, t } = useLanguage();
  const { lenisRef, openCaseStudy } = useScrollControl();
  const sectionRef = useRef(null);
  const pinStageRef = useRef(null);
  const stageInnerRef = useRef(null);
  const archCapRef = useRef(null);
  const panelRefs = useRef([]);
  const tabRefs = useRef([]);
  const indexTriggerRef = useRef(null);

  const [activeIndex, setActiveIndex] = useState(0);

  const projects = STATIC_PROJECT_META.map((meta, idx) => ({
    ...meta,
    ...(t.projects.items[idx] || {}),
  }));

  const prefersReduced = Boolean(useReducedMotion());
  const isDesktop = useDesktopLayout('(min-width: 1024px) and (min-height: 560px)');

  const selectProject = (idx) => {
    const st = indexTriggerRef.current;
    if (st) {
      const targetY = Math.round(st.start + (idx / (projects.length - 1)) * (st.end - st.start));
      const lenis = lenisRef?.current;
      if (lenis) {
        lenis.scrollTo(targetY, {
          immediate: prefersReduced,
          duration: prefersReduced ? 0 : 0.85,
        });
      } else {
        window.scrollTo({ top: targetY, behavior: prefersReduced ? 'auto' : 'smooth' });
      }
    } else {
      setActiveIndex(idx);
    }
  };

  // Section heading and arch reveal
  useNearbyEffect(sectionRef, () => {
    const section = sectionRef.current;
    if (!section) return;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.projects-line-inner',
        { yPercent: 108 },
        {
          yPercent: 0,
          duration: 0.9,
          stagger: 0.1,
          ease: 'power4.out',
          clearProps: 'transform',
          scrollTrigger: {
            trigger: section,
            start: 'top 85%',
            once: true,
          },
        }
      );

      if (archCapRef.current) {
        gsap.set(archCapRef.current, { scaleY: 0.08 });
        const archTl = gsap.timeline({
          scrollTrigger: {
            trigger: section,
            start: 'top bottom',
            end: 'top top',
            scrub: true,
            invalidateOnRefresh: true,
          },
        });
        archTl
          .to(archCapRef.current, { scaleY: 1, duration: 0.38, ease: 'power2.out' })
          .to(archCapRef.current, { scaleY: 0.94, duration: 0.2, ease: 'none' })
          .to(archCapRef.current, { scaleY: 0, duration: 0.42, ease: 'power2.inOut' });
      }

      if (stageInnerRef.current) {
        gsap.fromTo(
          stageInnerRef.current,
          { y: 64 },
          {
            y: 0,
            ease: 'none',
            immediateRender: false,
            scrollTrigger: {
              trigger: section,
              start: 'top bottom',
              end: 'top top',
              scrub: true,
              invalidateOnRefresh: true,
              onLeave: () => {
                if (stageInnerRef.current) {
                  gsap.set(stageInnerRef.current, { clearProps: 'transform' });
                }
              },
            },
          }
        );
      }
    }, section);

    return () => ctx.revert();
  }, [prefersReduced]);

  useEffect(() => {
    if (prefersReduced || !isDesktop) return;
    const mm = gsap.matchMedia();
    mm.add('(min-width: 1024px) and (hover: hover) and (pointer: fine)', () => {
      const controller = new AbortController();
      const options = { signal: controller.signal };
      sectionRef.current.querySelectorAll('[data-cursor="VIEW"]').forEach(button => {
        // Move the inner image only. The panel and its mask keep their own scroll transforms.
        const img = button.querySelector('img');
        if (!img) return;
        const moveX = gsap.quickTo(img, 'xPercent', { duration: 0.48, ease: 'power3.out' });
        const moveY = gsap.quickTo(img, 'yPercent', { duration: 0.48, ease: 'power3.out' });
        const zoomX = gsap.quickTo(img, 'scaleX', { duration: 0.48, ease: 'power3.out' });
        const zoomY = gsap.quickTo(img, 'scaleY', { duration: 0.48, ease: 'power3.out' });
        const zoom = value => {
          zoomX(value);
          zoomY(value);
        };
        const reset = () => {
          moveX(0);
          moveY(0);
          zoom(1);
        };
        button.addEventListener('pointermove', e => {
          if (e.pointerType !== 'mouse') return;
          const rect = button.getBoundingClientRect();
          moveX((0.5 - (e.clientX - rect.left) / rect.width) * 7);
          moveY((0.5 - (e.clientY - rect.top) / rect.height) * 7);
          zoom(1.09);
        }, options);
        button.addEventListener('pointerleave', reset, options);
        button.addEventListener('pointercancel', reset, options);
        button.addEventListener('focus', () => { if (button.matches(':focus-visible')) zoom(1.05); }, options);
        button.addEventListener('blur', reset, options);
      });
      return () => controller.abort();
    });
    return () => mm.revert();
  }, [prefersReduced, isDesktop]);

  // Use the same selection for scroll, keyboard navigation and the running demo.
  useNearbyEffect(sectionRef, () => {
    if (prefersReduced) return;
    const panels = panelRefs.current.filter(Boolean);
    const ctx = gsap.context(() => {
      if (isDesktop) {
        const sync = ({ progress }) => setActiveIndex(Math.round(progress * (panels.length - 1)));
        indexTriggerRef.current = ScrollTrigger.create({
          trigger: pinStageRef.current,
          start: 'top top',
          end: () => '+=' + (panels.length - 1) * Math.min(420, window.innerHeight * 0.5),
          pin: true,
          anticipatePin: 1,
          onUpdate: sync,
          onRefresh: sync,
        });
        return () => { indexTriggerRef.current = null; };
      }

      panels.forEach((panel, idx) => {
        const media = panel.querySelector('.project-media');
        ScrollTrigger.create({
          trigger: panel,
          start: 'top 55%',
          end: 'bottom 45%',
          onEnter: () => setActiveIndex(idx),
          onEnterBack: () => setActiveIndex(idx),
        });
        gsap.fromTo(media, { scale: 1.09, clipPath: 'inset(0 0 25% 0)' }, {
          scale: 1, clipPath: 'inset(0 0 0% 0)', ease: 'power2.out',
          scrollTrigger: { trigger: panel, start: 'top 96%', end: 'top 48%', scrub: 0.18 },
        });
      });
    }, sectionRef);
    return () => ctx.revert();
  }, [lang, isDesktop, prefersReduced], { immediate: true });

  useEffect(() => {
    if (!isDesktop || prefersReduced) return;
    const panel = panelRefs.current[activeIndex];
    const ctx = gsap.context(() => {
      gsap.from('.project-media', { scale: 1.09, duration: 0.65, ease: 'power3.out' });
      gsap.from('h3, .project-caption', {
        y: 14, opacity: 0, duration: 0.35, stagger: 0.06, ease: 'power2.out',
      });
    }, panel);
    return () => ctx.revert();
  }, [activeIndex, isDesktop, prefersReduced]);

  const navigateIndex = (event, idx) => {
    const count = projects.length;
    const next = {
      ArrowDown: (idx + 1) % count, ArrowUp: (idx + count - 1) % count,
      Home: 0, End: count - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    tabRefs.current[next].focus({ preventScroll: true });
    selectProject(next);
  };

  const renderProject = (proj, idx) => {
    const active = idx === activeIndex;
    const inspect = (event) => openCaseStudy(idx, event.currentTarget);
    return (
      <article key={proj.id} id={`work-${proj.id}`}
        ref={el => { panelRefs.current[idx] = el; }}
        role={isDesktop ? 'tabpanel' : undefined}
        aria-labelledby={isDesktop ? `tab-${proj.id}` : `title-${proj.id}`}
        hidden={isDesktop && !active}>
        <div className="project-cover">
          <button type="button" data-cursor="VIEW" onClick={inspect}
            aria-label={`${t.projects.inspectBtn}: ${proj.shortTitle}`} className="absolute inset-0 w-full h-full">
            <span className="project-media block w-full h-full pointer-events-none">
              <ProjectVisual project={proj} hoverStyle="tracked" />
            </span>
            {active && !prefersReduced && <ProjectLoop id={proj.id} lang={lang} />}
          </button>
          <span className="project-label font-mono">
            {!isDesktop && `0${idx + 1} / `}{proj.category.split(' / ')[0]}
          </span>
          <h3 className="kx-display" id={`title-${proj.id}`}>{proj.shortTitle}</h3>
        </div>
        <div className="project-caption">
          <p>{proj.subtitle}</p>
          <div className="flex items-center shrink-0">
            <a href={proj.githubUrl} target="_blank" rel="noopener noreferrer"
              aria-label={`GitHub ${proj.shortTitle} - Raka Alpiansyah`} title={`GitHub: ${proj.shortTitle}`}>
              <GithubLogo size={21} aria-hidden="true" />
            </a>
            {proj.liveUrl && (
              <a href={proj.liveUrl} target="_blank" rel="noopener noreferrer"
                aria-label={`${proj.liveLabel || t.projects.liveDemoDefault} - ${proj.shortTitle}`}
                title={proj.liveLabel || t.projects.liveDemoDefault}>
                <ArrowUpRight size={21} aria-hidden="true" />
              </a>
            )}
            <button type="button" onClick={inspect} aria-label={`${t.projects.inspectBtn}: ${proj.shortTitle}`}
              className="font-mono uppercase">
              {lang === 'id' ? 'Studi kasus' : 'Case study'} <span aria-hidden="true">+</span>
            </button>
          </div>
        </div>
      </article>
    );
  };

  return (
    <section
      id="projects"
      ref={sectionRef}
      data-canvas-theme="dark"
      className="relative isolate z-20 w-full bg-[#11120E] text-[#F2F2EC]"
    >
      <div
        ref={archCapRef}
        aria-hidden="true"
        style={{ transform: 'scaleY(0.08)' }}
        className="pointer-events-none motion-reduce:hidden absolute inset-x-0 bottom-full -mb-px h-[96px] sm:h-[140px] lg:h-[190px] origin-bottom will-change-transform z-20"
      >
        <svg
          viewBox="0 0 1440 180"
          preserveAspectRatio="none"
          className="block w-full h-full overflow-visible"
        >
          <defs>
            <linearGradient id="kx-projects-dome-shadow" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#11120E" stopOpacity="0" />
              <stop offset="58%" stopColor="#11120E" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#11120E" stopOpacity="0.62" />
            </linearGradient>
            <linearGradient id="kx-projects-dome-rim" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#F2F2EC" stopOpacity="0.08" />
              <stop offset="50%" stopColor="#D2FF00" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#F2F2EC" stopOpacity="0.08" />
            </linearGradient>
          </defs>
          <path d="M 0 180 Q 720 -175 1440 180 Z" fill="url(#kx-projects-dome-shadow)" />
          <path d="M 0 180 Q 720 -120 1440 180 Z" fill="#11120E" />
          <path
            d="M 0 180 Q 720 -120 1440 180"
            fill="none"
            stroke="url(#kx-projects-dome-rim)"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>

      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <ContourField variant="dark" />
      </div>

      <div
        data-thread-anchor="projects-top"
        aria-hidden="true"
        className="hidden md:block pointer-events-none absolute right-4 top-20 w-2 h-2"
      />
      <div
        data-thread-anchor="projects-bottom"
        aria-hidden="true"
        className="hidden md:block pointer-events-none absolute right-4 bottom-20 w-2 h-2"
      />

      <div ref={pinStageRef} className="project-stage relative z-10">
        <div ref={stageInnerRef} className="max-w-[1440px] mx-auto w-full">
          <h2 className="kx-display">
            <span className="overflow-hidden"><span className="projects-line-inner">{t.projects.headingLine1}</span></span>
            <span className="overflow-hidden"><span className="projects-line-inner ln-serif italic">
              {t.projects.headingLine2}
            </span></span>
          </h2>
          <div className="project-index">
            {isDesktop && (
              <div role="tablist" aria-orientation="vertical" aria-label={t.nav.projects}>
                {projects.map((proj, idx) => (
                  <button key={proj.id} ref={el => { tabRefs.current[idx] = el; }}
                    type="button" role="tab" id={`tab-${proj.id}`} aria-controls={`work-${proj.id}`}
                    aria-selected={activeIndex === idx} tabIndex={activeIndex === idx ? 0 : -1}
                    onClick={() => selectProject(idx)} onKeyDown={e => navigateIndex(e, idx)}
                    className="kx-display">
                    <span className="font-mono">0{idx + 1}</span>{proj.shortTitle}
                    {activeIndex === idx && <ArrowDownLeft aria-hidden="true" />}
                  </button>
                ))}
              </div>
            )}
            <div className="project-panels">{projects.map(renderProject)}</div>
          </div>
        </div>
      </div>
    </section>
  );
}
