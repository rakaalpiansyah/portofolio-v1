import { useEffect } from 'react';
import { scroll, useMotionValue } from 'framer-motion';

// Each Motion scroll target walks its offset parents on every scroll event.
// Subscribe just before the target enters the viewport, including on reverse scroll.
export default function useVisibleScroll(ref, start, end, enabled = true) {
  const progress = useMotionValue(0);
  useEffect(() => {
    const target = ref.current;
    if (!enabled || !target) return;

    let unsubscribe;
    const observer = new IntersectionObserver(entries => {
      const entry = entries[entries.length - 1];
      if (entry.isIntersecting) {
        unsubscribe ??= scroll(value => progress.set(value), { target, offset: [start, end] });
      } else {
        unsubscribe?.();
        unsubscribe = undefined;
      }
    }, { rootMargin: '240px 0px' });
    observer.observe(target);
    return () => {
      observer.disconnect();
      unsubscribe?.();
    };
  }, [ref, start, end, enabled, progress]);
  return progress;
}
