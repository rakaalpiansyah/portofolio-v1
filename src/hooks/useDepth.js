import { useEffect } from 'react';
import gsap from 'gsap';

// Only animate an inner surface. ScrollTrigger retains control of its outer frame.
export default function useDepth(root, ready) {
  useEffect(() => {
    if (!ready) return;
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const controller = new AbortController();
      const options = { signal: controller.signal, passive: true };
      const observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          observer.unobserve(entry.target);
          attach(entry.target);
        }
      }, { rootMargin: '420px 0px' });
      function attach(el) {
        const range = Number(el.dataset.depth);
        const spring = { duration: 0.38, ease: 'power3.out' };
        const turn = gsap.quickTo(el, 'rotationY', spring);
        const tip = gsap.quickTo(el, 'rotationX', spring);
        const lift = gsap.quickTo(el, 'scaleX', spring);
        const rise = gsap.quickTo(el, 'scaleY', spring);
        gsap.set(el, { transformPerspective: 850 });
        const move = (event) => {
          const bounds = el.getBoundingClientRect();
          const x = (event.clientX - bounds.left) / bounds.width - 0.5;
          const y = (event.clientY - bounds.top) / bounds.height - 0.5;
          turn(2 * x * range);
          tip(-2 * y * range);
          lift(1.025);
          rise(1.025);
        };
        const release = () => {
          turn(0);
          tip(0);
          lift(1);
          rise(1);
        };
        el.addEventListener('pointermove', move, options);
        el.addEventListener('pointerdown', move, options);
        ['pointerleave', 'pointerup', 'pointercancel'].forEach((type) =>
          el.addEventListener(type, release, options),
        );
      }
      root.current.querySelectorAll('[data-depth]').forEach(el => observer.observe(el));
      return () => {
        observer.disconnect();
        controller.abort();
      };
    });
    return () => mm.revert();
  }, [root, ready]);
}
