import { useSettings } from '@/state/settings';

/** 赛博朋克主题的 Relic 风背景：矩阵字纹、电路走线、扫描线与色差块。 */
export function CyberBackdrop() {
  const theme = useSettings((state) => state.theme);
  const reducedMotion = useSettings((state) => state.reducedMotion);
  if (theme !== 'cyberpunk') return null;

  return (
    <div className={`cyber-backdrop${reducedMotion ? ' is-reduced' : ''}`} aria-hidden>
      <svg className="cyber-backdrop__svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
        <defs>
          <pattern id="cyber-grid" width="48" height="48" patternUnits="userSpaceOnUse">
            <path d="M48 0H0V48" fill="none" stroke="currentColor" strokeWidth="0.55" opacity="0.28" />
            <circle cx="0" cy="0" r="1.1" fill="currentColor" opacity="0.58" />
          </pattern>
          <pattern id="cyber-code" width="220" height="128" patternUnits="userSpaceOnUse">
            <g fill="currentColor" fontSize="9" fontFamily="JetBrains Mono, Consolas, monospace" opacity="0.14">
              <text x="8" y="16">01 10 11 00 10 01</text>
              <text x="8" y="36">RELIC // 2077</text>
              <text x="8" y="56">10 00 01 11 01 10</text>
              <text x="8" y="76">SYS 0xA7 0x1F 0x03</text>
              <text x="8" y="96">11 01 00 10 11 00</text>
              <text x="8" y="116">NEURAL LINK :: OK</text>
            </g>
          </pattern>
          <linearGradient id="cyber-glow" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--accent-3)" stopOpacity="0" />
            <stop offset="48%" stopColor="var(--accent-3)" stopOpacity="0.5" />
            <stop offset="52%" stopColor="var(--accent-2)" stopOpacity="0.4" />
            <stop offset="100%" stopColor="var(--accent-2)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <rect width="1600" height="900" fill="url(#cyber-grid)" />
        <rect width="1600" height="900" fill="url(#cyber-code)" />
        <g className="cyber-backdrop__circuit" fill="none" stroke="currentColor" strokeWidth="1">
          <path d="M0 710 H180 V650 H330 V760 H520 V690 H700" />
          <path d="M1600 180 H1400 V260 H1260 V170 H1090 V300 H940" />
          <path d="M1180 900 V760 H1040 V820 H900 V700" />
          <path d="M0 180 H160 V250 H300 V150 H460 V260" />
          <path d="M1370 900 V680 H1510 V610 H1600" />
          <path d="M660 0 V90 H780 V170 H920" />
          <g fill="currentColor" stroke="none">
            <rect x="178" y="704" width="7" height="7" />
            <rect x="326" y="644" width="7" height="7" />
            <rect x="516" y="754" width="7" height="7" />
            <rect x="1394" y="174" width="7" height="7" />
            <rect x="1254" y="164" width="7" height="7" />
            <rect x="1084" y="294" width="7" height="7" />
            <rect x="1504" y="604" width="7" height="7" />
            <rect x="774" y="164" width="7" height="7" />
          </g>
        </g>
        <g className="cyber-backdrop__relic" fill="none" stroke="currentColor">
          <rect x="1270" y="86" width="238" height="82" rx="3" opacity="0.32" />
          <path d="M1270 98 L1284 86 H1508" opacity="0.45" />
          <path d="M1270 156 L1284 168 H1508" opacity="0.45" />
          <text x="1290" y="116" fill="currentColor" fontSize="17" fontFamily="Orbitron, sans-serif" letterSpacing="5" opacity="0.5">
            RELIC
          </text>
          <text x="1290" y="136" fill="currentColor" fontSize="8" fontFamily="JetBrains Mono, monospace" letterSpacing="1.5" opacity="0.45">
            NEURAL DATABASE / 1.1
          </text>
          <text x="1290" y="151" fill="currentColor" fontSize="8" fontFamily="JetBrains Mono, monospace" letterSpacing="1.5" opacity="0.35">
            // SIGNAL LOST
          </text>
        </g>
        <rect className="cyber-backdrop__sweep" x="-500" y="0" width="500" height="900" fill="url(#cyber-glow)" />
      </svg>
      <div className="cyber-backdrop__scanlines" />
      <div className="cyber-backdrop__glitch" />
    </div>
  );
}
