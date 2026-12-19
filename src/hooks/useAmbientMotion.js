import { useEffect, useState } from 'react';

const preference = 'raka-pause-loops';

export default function useAmbientMotion(root, blocked) {
  const [paused, setPaused] = useState(() => {
    try {
      return localStorage.getItem(preference) === '1';
    } catch {
      return false;
    }
  });
  const [hidden, setHidden] = useState(document.hidden);
  const [reduced, setReduced] = useState(
    () => matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const stopped = paused || hidden || blocked || reduced;

  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      setHidden(document.hidden);
      setReduced(media.matches);
    };
    media.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    sync();
    return () => {
      document.removeEventListener('visibilitychange', sync);
      media.removeEventListener('change', sync);
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(preference, paused ? '1' : '0');
    } catch {
      /* The toggle still works for this page in private browsing. */
    }
  }, [paused]);

  useEffect(() => {
    const host = root.current;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const node = entry.target;
        const running = entry.isIntersecting && !stopped;
        node.toggleAttribute('data-sleep', !running);
        if (node.matches('svg[data-loop]')) {
          if (running) node.unpauseAnimations();
          else node.pauseAnimations();
        }
      }
    });
    const loops = '[data-loop], .kx-marquee-wrap, .kx-spin-slow, .hx-sticker-hop';
    host.querySelectorAll(loops).forEach((node) => observer.observe(node));
    // Re-register cards after filters, language changes and responsive deck switches.
    const changes = new MutationObserver((records) => {
      for (const record of records) {
        for (const [nodes, method] of [
          [record.removedNodes, 'unobserve'],
          [record.addedNodes, 'observe'],
        ]) {
          for (const node of nodes) {
            if (node.nodeType !== 1) continue;
            if (node.matches(loops)) observer[method](node);
            node.querySelectorAll(loops).forEach((el) => observer[method](el));
          }
        }
      }
    });
    changes.observe(host, { childList: true, subtree: true });
    return () => {
      changes.disconnect();
      observer.disconnect();
    };
  }, [root, stopped]);

  return { paused, stopped, reduced, toggle: () => setPaused((value) => !value) };
}
