// The sleeve, label and arm scale together. Only the record turns under the stylus.
export default function Turntable() {
  return (
    <span className="turntable" aria-hidden="true">
      <span className="vinyl">
        <svg className="record-label" viewBox="0 0 180 180">
          <circle cx="90" cy="90" r="90" fill="var(--accent)" />
          <circle cx="90" cy="90" r="81" stroke="currentColor" fill="none" strokeWidth="0.85" />
          <path d="M53 28h74M16 75h148M16 105h148" stroke="currentColor" strokeWidth="0.8" />
          <g textAnchor="middle" fill="currentColor">
            <text x="90" y="24" fontSize="8" fontWeight="700" letterSpacing="2">SIDE A</text>
            <text x="90" y="61" fontSize="32" fontWeight="800" letterSpacing="-1.9">Cadence</text>
            <g fontSize="9" fontWeight="700" letterSpacing=".5">
              <text x="40" y="93">STEREO</text>
              <text x="139" y="93">33 ⅓</text>
            </g>
            <text x="90" y="126" fontSize="10" fontWeight="700" letterSpacing="1">C · G · Am · F</text>
          </g>
          <g stroke="currentColor" strokeWidth="3" strokeLinecap="round">
            <path d="M78 143v4m6-9v13m6-17v21m6-16v12m6-11v5" />
          </g>
        </svg>
        <span className="spindle" />
      </span>
      <svg className="tonearm" viewBox="0 0 580 520" fill="none">
        <defs>
          <linearGradient id="steel">
            <stop stopColor="#383735" />
            <stop offset=".15" stopColor="#a09c99" />
            <stop offset=".37" stopColor="#fffefa" />
            <stop offset=".61" stopColor="#c9c5bc" />
            <stop offset=".9" stopColor="#615f5a" />
            <stop offset="1" stopColor="#353432" />
          </linearGradient>
          <linearGradient id="brushed" x2="1" y2="1">
            <stop stopColor="#f8f7f1" />
            <stop offset=".4" stopColor="#7b7974" />
            <stop offset=".55" stopColor="#e1dfd6" />
            <stop offset=".88" stopColor="#787672" />
          </linearGradient>
        </defs>
        <circle cx="536" cy="96" r="34" fill="#171715" />
        <circle cx="536" cy="96" r="30" fill="url(#brushed)" />
        <circle cx="536" cy="96" r="25" fill="#282725" stroke="#191917" strokeWidth="2" />
        <g className="arm-swing">
          <g transform="translate(536 96) rotate(7)">
            <rect x="-6" y="-66" width="12" height="218" fill="url(#steel)" />
            <rect x="-18" y="-66" width="36" height="34" rx="4" fill="#20201e" />
            <path d="M-18-59h36m-36 4h36m-36 4h36m-36 4h36m-36 4h36" stroke="#434340" strokeWidth="2" />
            <rect x="-10" y="-27" width="20" height="54" rx="3" fill="#171715" />
            <circle r="16" fill="#111" stroke="url(#steel)" strokeWidth="1.5" />
            <circle r="10" fill="url(#brushed)" />
            <path d="M-6 2 6-2" stroke="#252422" strokeWidth="2" />
            <path d="M0 150q0 20-16 36l-50 50" stroke="#393937" strokeWidth="12" />
            <path d="M0 150q0 20-16 36l-50 50" stroke="#b9b8b3" strokeWidth="9" />
            <path d="M0 150q0 20-16 36l-50 50" stroke="#f6f6f3" strokeWidth="3" />
            <g transform="translate(-60 230) rotate(45)">
              <rect x="-8" y="-19" width="16" height="22" rx="2" fill="url(#steel)" />
              <path d="M4 18h27l9-10" stroke="#222" strokeWidth="5" strokeLinecap="round" />
              <rect x="-11" y="32" width="22" height="18" rx="3" fill="var(--accent)" />
              <rect x="-14" width="28" height="41" rx="4" fill="#1d1d1b" stroke="#52514e" />
              <circle cx="-7" cy="9" r="2.5" fill="url(#brushed)" />
              <circle cx="7" cy="9" r="2.5" fill="url(#brushed)" />
              <path d="M-5 20v13m5-13v13m5-13v13" stroke="#40403f" strokeWidth="2" />
            </g>
          </g>
        </g>
      </svg>
    </span>
  );
}
