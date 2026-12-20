import { useEffect, useState } from 'react';

export default function useDesktopLayout() {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window === 'undefined' || window.matchMedia('(min-width: 1024px)').matches
  );
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const syncBreakpoint = () => setIsDesktop(mq.matches);
    syncBreakpoint();
    mq.addEventListener('change', syncBreakpoint);
    return () => mq.removeEventListener('change', syncBreakpoint);
  }, []);
  return isDesktop;
}
