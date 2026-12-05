import React, { useEffect, useRef, useState } from 'react';
import { Z_INDEX } from '../constants/zIndex';

const BOT_UA_RE =
  /bot|crawl|spider|slurp|googlebot|bingbot|yandex|duckduckbot|baiduspider|lighthouse|pagespeed|gtmetrix|facebookexternalhit|linkedinbot|whatsapp|twitterbot|applebot|perplexity|claudebot|gptbot|oai-searchbot/i;

export default function Preloader({ onComplete }) {
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return false;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    if (typeof navigator !== 'undefined' && BOT_UA_RE.test(navigator.userAgent || '')) return false;
    try {
      return sessionStorage.getItem('raka_preloader_done') !== '1';
    } catch (err) {
      return true;
    }
  });
  const [sweeping, setSweeping] = useState(false);
  const completedRef = useRef(false);

  useEffect(() => {
    if (!visible) {
      if (!completedRef.current) {
        completedRef.current = true;
        onComplete?.();
      }
      return;
    }

    const sweepTimer = setTimeout(() => {
      setSweeping(true);
    }, 340);

    const finishTimer = setTimeout(() => {
      try {
        sessionStorage.setItem('raka_preloader_done', '1');
      } catch (err) {
        // Ignore storage restriction
      }
      setVisible(false);
      if (!completedRef.current) {
        completedRef.current = true;
        onComplete?.();
      }
    }, 820);

    return () => {
      clearTimeout(sweepTimer);
      clearTimeout(finishTimer);
    };
  }, [visible, onComplete]);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      style={{
        zIndex: Z_INDEX.PRELOADER_SKIP,
        transform: sweeping ? 'translate3d(0, -100dvh, 0)' : 'translate3d(0, 0, 0)',
        transition: 'transform 0.48s cubic-bezier(0.65, 0.05, 0, 1)',
      }}
      className="fixed inset-0 bg-[#282B1E] text-[#D2FF00] flex flex-col items-center justify-center gap-4 pointer-events-none select-none will-change-transform"
    >
      <svg
        viewBox="0 0 120 56"
        fill="none"
        className="w-28 h-14 text-[#D2FF00]"
      >
        <path
          d="M 12 46 L 12 10 L 34 10 C 44 10 44 28 34 28 L 12 28 M 28 28 L 44 46"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="kx-route-strike"
        />
        <path
          d="M 60 46 L 76 10 L 92 46 M 66 34 L 86 34"
          stroke="#F2F2EC"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="kx-route-strike"
        />
        <circle cx="105" cy="42" r="4" fill="#D2FF00" />
      </svg>

      <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#B6BAAB]">
        RAKA ALPIANSYAH
      </span>
    </div>
  );
}
