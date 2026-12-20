import { useEffect } from 'react';

// Prepare unpinned reveals before they enter the viewport. Keep the timeline
// after the first visit so reversing a scroll doesn't replay one-shot tweens.
export default function useNearbyEffect(ref, setup, dependencies = [], { immediate = false, margin = 720 } = {}) {
  useEffect(() => {
    const target = ref.current;
    if (!target) return;
    if (immediate || !window.IntersectionObserver) return setup();

    let cleanup;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      cleanup = setup();
    }, { rootMargin: `${margin}px 0px` });
    observer.observe(target);
    return () => {
      observer.disconnect();
      cleanup?.();
    };
  }, [ref, immediate, margin, ...dependencies]);
}
