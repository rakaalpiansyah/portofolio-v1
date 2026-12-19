import React from 'react';

const captions = {
  rehat: ['Focus session', 'Sesi fokus'],
  'meeting-ai': ['Schedule the next meeting.', 'Jadwalkan rapat berikutnya.'],
  agritrace: ['Farm to buyer', 'Petani ke pembeli'],
  plantvillage: ['Leaf classification', 'Klasifikasi daun'],
  greenv: ['Recycle & earn', 'Daur ulang dan dapatkan poin'],
  royale: ['Order confirmed', 'Pesanan dikonfirmasi'],
};

function Focus() {
  return (
    <>
      <circle cx="160" cy="70" r="43" opacity=".27" />
      <circle
        className="timer-ring"
        cx="160"
        cy="70"
        r="43"
        pathLength="100"
        strokeWidth="4"
        transform="rotate(-90 160 70)"
      />
      {['00:03', '00:02', '00:01', '00:00'].map((time, i) => (
        <text key={time} x="160" y="77" className="timer-value" style={{ animationDelay: i + 's' }}>
          {time}
        </text>
      ))}
    </>
  );
}

function Meeting() {
  return (
    <>
      {Array.from({ length: 33 }, (_, i) => {
        const height = 8 + 55 * Math.abs(Math.sin(i * 0.61) * Math.cos(i * 0.37));
        return (
          <path
            className="audio-bar"
            key={i}
            strokeWidth="4"
            style={{ animationDelay: -i * 0.12 + 's' }}
            d={`M${48 + 7 * i} ${72 - height / 2}v${height}`}
          />
        );
      })}
    </>
  );
}

function Chain() {
  const points = [
    [46, 77],
    [103, 46],
    [160, 77],
    [217, 46],
    [274, 77],
  ];
  return (
    <>
      <polyline points={points.join(' ')} opacity=".45" />
      <polyline className="chain-route" points={points.join(' ')} pathLength="100" />
      {points.map(([x, y], i) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path fill="#15170f" d="M0 -13L12 -6V7L0 14L-12 7V-6Z M-12 -6L0 1L12 -6M0 1V14" />
          <circle className="node-flash" style={{ animationDelay: 1.1 + i * 0.74 + 's' }} r="17" />
        </g>
      ))}
    </>
  );
}

function Scan() {
  return (
    <>
      <path d="M120 42V30H133 M187 30H200V42 M200 97V109H187 M133 109H120V97" />
      <path d="M142 89Q122 51 184 41Q194 100 142 89L134 99M142 89L175 52M157 72V57M151 79L173 78" />
      <path className="leaf-scan" d="M112 34H208" strokeWidth="3" />
      <path className="order-check" pathLength="1" d="M208 84l6 6 14-16" />
    </>
  );
}

function Grow() {
  return (
    <>
      <path className="chain-route" pathLength="100" d="M160 110V47" />
      <path className="sprout" d="M160 92Q126 94 121 62Q157 62 160 92Z" />
      <path
        className="sprout"
        style={{ animationDelay: '1.9s' }}
        d="M160 70Q193 73 202 40Q164 37 160 70Z"
      />
      <path d="M134 111Q160 104 186 111" />
      <path className="order-check" pathLength="1" d="M109 51H121M115 45V57" />
    </>
  );
}

function Shop() {
  return (
    <>
      <g className="bottle">
        <rect x="121" y="53" width="43" height="53" rx="7" />
        <path d="M134 53V42H151V53 M138 42V32H155 M121 67H164 M121 91H164" />
        <path d="M137 80L143 74L149 80L143 86Z" fill="currentColor" />
      </g>
      <circle cx="190" cy="77" r="15" opacity=".6" />
      <path className="order-check" pathLength="1" d="M182 77l6 6 12-14" strokeWidth="3" />
    </>
  );
}

const scenes = {
  rehat: Focus,
  'meeting-ai': Meeting,
  agritrace: Chain,
  plantvillage: Scan,
  greenv: Grow,
  royale: Shop,
};

export default function ProjectLoop({ id, lang }) {
  const Scene = scenes[id];
  if (!Scene) return null;
  return (
    <div data-loop="" data-preview={id} className="project-loop" aria-hidden="true">
      <svg
        viewBox="0 0 320 168"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <Scene />
        <text x="160" y="134" className={id === 'meeting-ai' ? 'transcript' : ''}>
          {captions[id][lang === 'id' ? 1 : 0]}
        </text>
        <text x="160" y="152" className="sim-label">
          {lang === 'id' ? 'SIMULASI' : 'SIMULATION'}
        </text>
      </svg>
    </div>
  );
}
