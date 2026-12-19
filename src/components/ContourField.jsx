import React from 'react';

const STROKE_MAP = {
  stone: 'rgba(40, 43, 30, 0.095)',
  light: 'rgba(40, 43, 30, 0.095)',
  olive: 'rgba(210, 255, 0, 0.085)',
  dark: 'rgba(242, 242, 236, 0.065)',
  accent: 'rgba(17, 18, 14, 0.14)',
};

/**
 * Lightweight inline topographic contour backdrop tuned to stone, olive, dark, and lime grounds.
 */
export default function ContourField({ variant = 'stone', className = '' }) {
  const stroke = STROKE_MAP[variant] || STROKE_MAP.stone;

  return (
    <svg
      data-loop=""
      viewBox="0 0 1440 900"
      fill="none"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className={`pointer-events-none select-none absolute inset-0 w-full h-full ${className}`}
    >
      <g className="kx-contour-layer-a">
        <path
          d="M -120 190 C 180 70, 420 280, 740 160 C 1020 55, 1260 195, 1560 95"
          stroke={stroke}
          strokeWidth="1.15"
        />
        <path
          d="M -80 390 C 210 520, 480 260, 820 385 C 1100 490, 1290 310, 1540 420"
          stroke={stroke}
          strokeWidth="1.1"
        />
        <path
          d="M -100 660 C 160 560, 390 790, 710 650 C 980 530, 1240 730, 1540 610"
          stroke={stroke}
          strokeWidth="1.15"
        />
      </g>
      <path className="contour-light" pathLength="100" stroke="#D2FF00" strokeWidth="2.8"
        strokeLinecap="round" strokeOpacity="0" d="M -100 660 C 160 560, 390 790, 710 650 C 980 530, 1240 730, 1540 610" />
      <g className="kx-contour-layer-b">
        <path
          d="M 260 -60 C 440 180, 160 440, 380 680 C 495 805, 650 860, 760 960"
          stroke={stroke}
          strokeWidth="1"
        />
        <path
          d="M 1080 -50 C 930 190, 1220 430, 1010 695 C 915 815, 1020 890, 1180 960"
          stroke={stroke}
          strokeWidth="1"
        />
      </g>
      <path
        d="M -60 520 C 290 420, 540 590, 880 490 C 1140 415, 1330 530, 1520 465"
        stroke={stroke}
        strokeOpacity="0.85"
        strokeWidth="1.25"
        className="kx-contour-dash"
      />
    </svg>
  );
}
