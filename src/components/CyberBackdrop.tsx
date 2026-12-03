import { useSettings } from '@/state/settings';

/**
 * 赛博朋克主题的强尼·银手 / Relic 故障背景。
 * 元素：六边形技能树节点、电路走线、Relic 生物芯片、红蓝故障、强尼黄。
 * 所有图形为原创 SVG，不使用游戏贴图。
 */
export function CyberBackdrop() {
  const theme = useSettings((state) => state.theme);
  const reducedMotion = useSettings((state) => state.reducedMotion);
  if (theme !== 'cyberpunk') return null;

  return (
    <div className={`cyber-backdrop${reducedMotion ? ' is-reduced' : ''}`} aria-hidden>
      <svg className="cyber-backdrop__svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">
        <defs>
          <pattern id="cyber-hex" width="64" height="56" patternUnits="userSpaceOnUse">
            <path
              d="M16 1 L48 1 L64 28 L48 55 L16 55 L0 28 Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.7"
              opacity="0.26"
            />
            <circle cx="64" cy="28" r="1.2" fill="currentColor" opacity="0.55" />
          </pattern>
          <radialGradient id="cyber-chip-glow" cx="50%" cy="50%" r="60%">
            <stop offset="0%" stopColor="var(--accent-2)" stopOpacity="0.24" />
            <stop offset="70%" stopColor="var(--accent-2)" stopOpacity="0.04" />
            <stop offset="100%" stopColor="var(--accent-2)" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="cyber-biochip" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--accent-3)" stopOpacity="0.65" />
            <stop offset="48%" stopColor="var(--accent-2)" stopOpacity="0.55" />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.35" />
          </linearGradient>
          <linearGradient id="cyber-glow" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="var(--accent-3)" stopOpacity="0" />
            <stop offset="45%" stopColor="var(--accent-3)" stopOpacity="0.45" />
            <stop offset="55%" stopColor="var(--accent-2)" stopOpacity="0.32" />
            <stop offset="100%" stopColor="var(--accent-2)" stopOpacity="0" />
          </linearGradient>
        </defs>

        <rect width="1600" height="900" fill="url(#cyber-hex)" />

        <g className="cyber-backdrop__circuit" fill="none" stroke="currentColor" strokeWidth="1">
          <path d="M0 712 H148 V646 H310 V760 H488 V690 H682 V742 H860" />
          <path d="M1600 164 H1432 V258 H1288 V168 H1120 V306 H964" />
          <path d="M1136 900 V748 H1010 V818 H860 V694" />
          <path d="M0 154 H136 V236 H286 V136 H442 V262 H590" />
          <path d="M1360 900 V668 H1492 V594 H1600" />
          <path d="M636 0 V86 H774 V178 H918 V118 H1060" />
          <path d="M320 0 V74 H470 V32 H570" />
          <path d="M1600 392 H1510 V472 H1600" />
        </g>

        <g className="cyber-backdrop__nodes">
          <g className="cyber-node" transform="translate(128 286)">
            <path d="M0 -17 L15 -8 L15 8 L0 17 L-15 8 L-15 -8 Z" />
            <circle r="3" />
          </g>
          <g className="cyber-node cyber-node--slow" transform="translate(252 352)">
            <path d="M0 -12 L10 -6 L10 6 L0 12 L-10 6 L-10 -6 Z" />
          </g>
          <g className="cyber-node cyber-node--red" transform="translate(1248 210)">
            <path d="M0 -22 L19 -11 L19 11 L0 22 L-19 11 L-19 -11 Z" />
            <circle r="4" />
          </g>
          <g className="cyber-node cyber-node--slow" transform="translate(1386 306)">
            <path d="M0 -14 L12 -7 L12 7 L0 14 L-12 7 L-12 -7 Z" />
          </g>
          <g className="cyber-node" transform="translate(1194 392)">
            <path d="M0 -9 L8 -4.5 L8 4.5 L0 9 L-8 4.5 L-8 -4.5 Z" />
          </g>
          <g className="cyber-node cyber-node--red cyber-node--slow" transform="translate(474 610)">
            <path d="M0 -13 L11 -6.5 L11 6.5 L0 13 L-11 6.5 L-11 -6.5 Z" />
          </g>
        </g>

        <g className="cyber-backdrop__biochip">
          <ellipse cx="1342" cy="590" rx="218" ry="112" fill="url(#cyber-chip-glow)" />
          <g transform="translate(1232 548) rotate(-8)">
            <path
              d="M0 18 L18 0 H188 L214 28 V86 L196 104 H28 L0 76 Z"
              fill="none"
              stroke="url(#cyber-biochip)"
              strokeWidth="1.4"
            />
            <path d="M18 18 H188 L202 34 V74 L188 86 H28 L14 72 V28 Z" fill="none" stroke="var(--accent-2)" opacity="0.42" />
            <path d="M34 34 H172 M34 48 H144 M34 62 H186 M34 76 H122" stroke="var(--accent-3)" opacity="0.36" />
            <path d="M218 40 H244 M218 60 H254 M0 44 H-18 M0 66 H-28" stroke="var(--accent)" opacity="0.45" />
            <g fill="var(--accent-2)">
              <rect x="58" y="26" width="5" height="5" />
              <rect x="78" y="26" width="5" height="5" />
              <rect x="98" y="26" width="5" height="5" />
              <rect x="158" y="26" width="5" height="5" />
              <rect x="178" y="26" width="5" height="5" />
            </g>
            <text x="34" y="101" fill="var(--accent)" fontSize="9" fontFamily="JetBrains Mono, monospace" letterSpacing="2.4">
              RELIC / BIOCHIP 2.0
            </text>
          </g>
          <g className="cyber-backdrop__chip-pulse">
            <circle cx="1342" cy="590" r="118" fill="none" stroke="var(--accent-2)" opacity="0.28" />
          </g>
        </g>

        <g className="cyber-backdrop__labels">
          <text x="110" y="72" fill="var(--accent)" fontSize="8" fontFamily="JetBrains Mono, monospace" letterSpacing="2.2" opacity="0.3">
            JOHNNY // SILVERHAND
          </text>
          <text x="110" y="86" fill="var(--accent-3)" fontSize="7" fontFamily="JetBrains Mono, monospace" letterSpacing="1.4" opacity="0.24">
            MEMORY FRAGMENT 0x1F3A // SIGNAL UNSTABLE
          </text>
          <text x="1532" y="790" fill="var(--accent-2)" fontSize="9" fontFamily="JetBrains Mono, monospace" letterSpacing="2.2" textAnchor="end" opacity="0.48">
            NIGHT CITY / 2077
          </text>
          <text x="1532" y="808" fill="var(--accent-3)" fontSize="8" fontFamily="JetBrains Mono, monospace" letterSpacing="1.5" textAnchor="end" opacity="0.32">
            WAKE UP, SAMURAI.
          </text>
        </g>

        <g className="cyber-backdrop__bits">
          <text x="66" y="430">01001010</text>
          <text x="86" y="448">SYS.OVR // 0x7F</text>
          <text x="46" y="466">10110100</text>
          <text x="1488" y="486" textAnchor="end">11 00 10 01</text>
          <text x="1488" y="504" textAnchor="end">RELIC 0xA7</text>
          <text x="1488" y="522" textAnchor="end">01 10 11 00</text>
        </g>

        <rect className="cyber-backdrop__sweep" x="-520" y="0" width="520" height="900" fill="url(#cyber-glow)" />
      </svg>
      <div className="cyber-backdrop__scanlines" />
      <div className="cyber-backdrop__glitch" />
    </div>
  );
}
