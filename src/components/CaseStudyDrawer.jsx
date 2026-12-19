import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ArrowUpRight, GithubLogo, X } from '@phosphor-icons/react';
import { useLanguage } from '../context/LanguageContext';
import { useScrollControl } from '../context/ScrollControlContext';
import { STATIC_PROJECT_META } from '../data/projectsMeta';
import ProjectVisual from './ProjectVisual';

export default function CaseStudyDrawer() {
  const { t } = useLanguage();
  const { activeCaseIndex, closeCaseStudy } = useScrollControl();
  const dialogRef = useRef(null);
  const scrollerRef = useRef(null);
  const [renderedIdx, setRenderedIdx] = useState(0);

  const projects = STATIC_PROJECT_META.map((meta, idx) => ({
    ...meta,
    ...(t.projects.items[idx] || {}),
  }));

  useEffect(() => {
    if (activeCaseIndex !== null) {
      setRenderedIdx(activeCaseIndex);
    }
  }, [activeCaseIndex]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      closeCaseStudy();
    };

    dialog.addEventListener('close', handleClose);

    // Fallback for browsers without native closedby="any" support
    let removeFallback = null;
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const isOutside = (event) => {
        const rect = dialog.getBoundingClientRect();
        return (
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom
        );
      };
      let pressedOutside = false;
      const onPointerDown = (event) => {
        pressedOutside = isOutside(event);
      };
      const onPointerUp = (event) => {
        if (pressedOutside && isOutside(event)) {
          dialog.close();
        }
      };
      dialog.addEventListener('pointerdown', onPointerDown);
      dialog.addEventListener('pointerup', onPointerUp);
      removeFallback = () => {
        dialog.removeEventListener('pointerdown', onPointerDown);
        dialog.removeEventListener('pointerup', onPointerUp);
      };
    }

    let lastTouchY = 0;
    const shouldBlockScroll = (target, deltaY) => {
      const scroller = scrollerRef.current;
      if (!scroller || !scroller.contains(target)) return true;

      const maxScroll = scroller.scrollHeight - scroller.clientHeight;
      if (maxScroll <= 0) return true;
      if (deltaY < 0 && scroller.scrollTop <= 0) return true;
      if (deltaY > 0 && maxScroll - scroller.scrollTop <= 1.5) return true;
      return false;
    };

    const onTouchStart = (event) => {
      if (event.touches.length === 1) {
        lastTouchY = event.touches[0].clientY;
      }
    };

    const onTouchMove = (event) => {
      if (event.touches.length !== 1) return;
      const currentY = event.touches[0].clientY;
      const deltaY = lastTouchY - currentY;
      lastTouchY = currentY;
      if (shouldBlockScroll(event.target, deltaY) && event.cancelable) {
        event.preventDefault();
      }
    };

    const onWheel = (event) => {
      if (event.ctrlKey) return;
      if (shouldBlockScroll(event.target, event.deltaY) && event.cancelable) {
        event.preventDefault();
      }
    };

    dialog.addEventListener('wheel', onWheel, { passive: false });
    dialog.addEventListener('touchstart', onTouchStart, { passive: true });
    dialog.addEventListener('touchmove', onTouchMove, { passive: false });

    return () => {
      dialog.removeEventListener('close', handleClose);
      dialog.removeEventListener('wheel', onWheel);
      dialog.removeEventListener('touchstart', onTouchStart);
      dialog.removeEventListener('touchmove', onTouchMove);
      if (removeFallback) removeFallback();
    };
  }, [closeCaseStudy]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (activeCaseIndex !== null) {
      if (!dialog.open) {
        dialog.showModal();
      }
      if (scrollerRef.current) {
        scrollerRef.current.scrollTop = 0;
      }
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const reveal = gsap.timeline();
        const image = dialog.querySelector('.drawer-stagger img');
        if (image) {
          reveal.fromTo(image, { scale: 1.14, clipPath: 'inset(0% 0% 100% 0%)' },
            { scale: 1, clipPath: 'inset(0% 0% 0% 0%)', duration: 0.6, ease: 'power3.out' }, 0.12);
        }
        reveal.fromTo(
          dialog.querySelectorAll('.drawer-stagger'),
          { y: 22, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.4,
            stagger: 0.045,
            delay: 0.08,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          }, 0
        );
        return () => reveal.revert();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [activeCaseIndex]);

  const drawerProject = projects[renderedIdx] || projects[0];

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="case-study-drawer-title"
      closedby="any"
      className="kx-drawer-dialog w-full max-w-2xl h-full bg-[#11120E] text-[#F2F2EC] border-l border-[#2D3024] shadow-2xl"
    >
      <div
        ref={scrollerRef}
        data-lenis-prevent
        className="kx-drawer-scroller p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:p-8 sm:pb-[max(2rem,env(safe-area-inset-bottom))] space-y-6 w-full"
      >
        <div className="drawer-stagger flex items-start justify-between gap-4 pb-5 border-b border-[#2D3024]">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.1em] text-[#D2FF00] mb-2">
              0{renderedIdx + 1} / {drawerProject.category}
            </p>
            <h3
              id="case-study-drawer-title"
              className="kx-display text-4xl sm:text-5xl text-[#F2F2EC] leading-[0.9]"
            >
              {drawerProject.title.replace(/"/g, '')}
            </h3>
          </div>

          <button
            type="button"
            autoFocus
            onClick={() => dialogRef.current?.close()}
            aria-label={t.projects.closeDrawer}
            className="dx-keycap-btn-dark min-w-[44px] min-h-[44px] rounded-xl bg-[#D2FF00] text-[#11120E] hover:bg-white flex items-center justify-center shrink-0"
          >
            <X weight="bold" className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="drawer-stagger aspect-[16/10] w-full rounded-xl overflow-hidden bg-[#161812] border border-[#2D3024]">
          <ProjectVisual project={drawerProject} />
        </div>

        <div className="drawer-stagger space-y-2">
          <p className="font-mono text-xs text-[#D2FF00]">{drawerProject.routeBadge}</p>
          <p className="text-base font-medium text-[#F2F2EC]">{drawerProject.subtitle}</p>
          <p className="text-sm text-[#B6BAAB] leading-relaxed">{drawerProject.description}</p>
        </div>

        <div className="drawer-stagger grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-[#161812] border border-[#2D3024]">
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#D2FF00] mb-1.5">
              {t.projects.challengeLabel}
            </p>
            <p className="text-xs sm:text-sm text-[#F2F2EC] leading-relaxed">
              {drawerProject.challenge}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#161812] border border-[#2D3024]">
            <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#D2FF00] mb-1.5">
              {t.projects.solutionLabel}
            </p>
            <p className="text-xs sm:text-sm text-[#F2F2EC] leading-relaxed">
              {drawerProject.solution}
            </p>
          </div>
        </div>

        <div className="drawer-stagger">
          <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#B6BAAB] mb-2.5">
            {t.projects.stackLabel}
          </p>
          <div className="flex flex-wrap gap-2">
            {drawerProject.techStack.map((tech) => (
              <span
                key={tech}
                className="px-3 py-1 rounded-full text-xs font-mono bg-[#161812] border border-[#2D3024] text-[#F2F2EC]"
              >
                {tech}
              </span>
            ))}
          </div>
        </div>

        <div className="drawer-stagger flex flex-wrap items-center gap-3 pt-4 border-t border-[#2D3024]">
          {drawerProject.liveUrl && (
            <a
              href={drawerProject.liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="dx-keycap-btn-dark min-h-[44px] px-5 py-2.5 rounded-xl bg-[#D2FF00] hover:bg-white text-[#11120E] font-semibold text-xs uppercase tracking-[0.08em] inline-flex items-center gap-2"
            >
              <span>{drawerProject.liveLabel || t.projects.liveDemoDefault}</span>
              <ArrowUpRight weight="bold" className="w-4 h-4" aria-hidden="true" />
            </a>
          )}

          <a
            href={drawerProject.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] px-5 py-2.5 rounded-xl border border-[#F2F2EC]/25 text-[#F2F2EC] hover:border-[#D2FF00] hover:text-[#D2FF00] font-mono text-xs uppercase tracking-[0.08em] inline-flex items-center gap-2 transition-colors"
          >
            <GithubLogo weight="bold" className="w-4 h-4" aria-hidden="true" />
            <span>{t.projects.sourceCode}</span>
          </a>
        </div>
      </div>
    </dialog>
  );
}
