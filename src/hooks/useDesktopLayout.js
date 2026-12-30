import { useEffect, useState } from 'react';

export default function useDesktopLayout(query = '(min-width: 1024px)') {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window === 'undefined' || window.matchMedia(query).matches
  );
  useEffect(() => {
    const mq = window.matchMedia(query);
    const syncBreakpoint = () => setIsDesktop(mq.matches);
    syncBreakpoint();
    mq.addEventListener('change', syncBreakpoint);
    return () => mq.removeEventListener('change', syncBreakpoint);
  }, [query]);
  return isDesktop;
}
