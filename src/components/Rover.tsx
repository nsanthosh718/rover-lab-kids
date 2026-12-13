import type { PartId } from '../types';

interface Props {
  color: string;
  parts: PartId[];
  mood?: 'idle' | 'happy' | 'still';
  highlight?: PartId | null; // newly earned part pops in
  size?: number;
  title?: string;
}

function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v + amt * 255)));
  const r = f((n >> 16) & 255), g = f((n >> 8) & 255), b = f(n & 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}

/** A LEGO-style rover, drawn side-on. Each earned part adds a visible piece. */
export function Rover({ color, parts, mood = 'idle', highlight = null, size = 320, title }: Props) {
  const has = (p: PartId) => parts.includes(p);
  const pop = (p: PartId) => (highlight === p ? 'part-pop' : undefined);
  const dark = shade(color, -0.22);
  const light = shade(color, 0.15);
  const wheelXs = [78, 120, 162];
  return (
    <svg
      viewBox="0 0 240 180"
      width={size}
      height={(size * 180) / 240}
      className={`rover rover-${mood}`}
      role="img"
      aria-label={title ?? 'Your rover'}
    >
      <ellipse cx="120" cy="164" rx="86" ry="7" fill="#000" opacity="0.35" />
      <g className="rover-body">
        {/* solar wings sit behind the body */}
        {has('solar') && (
          <g className={pop('solar')}>
            <rect x="34" y="62" width="74" height="10" rx="2" fill="#2b4c9b" stroke="#8fb3ff" strokeWidth="1.5" />
            {[46, 58, 70, 82, 94].map((x) => (
              <line key={x} x1={x} y1="62" x2={x} y2="72" stroke="#8fb3ff" strokeWidth="1" />
            ))}
            <rect x="68" y="72" width="4" height="10" fill="#555" />
          </g>
        )}
        {has('antenna') && (
          <g className={pop('antenna')}>
            <line x1="62" y1="82" x2="62" y2="26" stroke="#c9d2e8" strokeWidth="3" strokeLinecap="round" />
            <circle cx="62" cy="24" r="5" fill="#ff5470" className="blink" />
          </g>
        )}
        {has('camera') && (
          <g className={pop('camera')}>
            <rect x="152" y="42" width="6" height="40" fill="#c9d2e8" />
            <rect x="140" y="24" width="38" height="22" rx="5" fill={light} stroke={dark} strokeWidth="2" />
            <circle cx="152" cy="35" r="6" fill="#0d1220" />
            <circle cx="168" cy="35" r="6" fill="#0d1220" />
            <circle cx="154" cy="33" r="2" fill="#fff" className="eye-glint" />
            <circle cx="170" cy="33" r="2" fill="#fff" className="eye-glint" />
          </g>
        )}
        {has('scanner') && (
          <g className={pop('scanner')}>
            <rect x="102" y="66" width="4" height="16" fill="#c9d2e8" />
            <path d="M88 60 Q104 74 120 60 Z" fill="#7ef0ff" stroke="#3de0c8" strokeWidth="2" className="scan" />
          </g>
        )}
        {has('beacon') && (
          <g className={pop('beacon')}>
            <rect x="122" y="72" width="14" height="10" rx="2" fill="#555" />
            <path d="M123 72 Q129 58 135 72 Z" fill="#ffd23f" className="beacon-light" />
          </g>
        )}

        {/* body with LEGO studs */}
        {[58, 82, 106, 130, 154, 178].map((x) => (
          <rect key={x} x={x - 7} y="76" width="14" height="7" rx="2" fill={light} stroke={dark} strokeWidth="1.5" />
        ))}
        <rect x="44" y="82" width="152" height="48" rx="6" fill={color} stroke={dark} strokeWidth="3" />
        <rect x="44" y="114" width="152" height="10" fill={dark} opacity="0.5" />
        {/* base sensor eye */}
        <circle cx="184" cy="98" r="7" fill="#0d1220" stroke={dark} strokeWidth="2" />
        <circle cx="186" cy="96" r="2.2" fill="#7ef0ff" className="eye-glint" />

        {has('patch-signal') && (
          <g className={pop('patch-signal')}>
            <circle cx="70" cy="100" r="10" fill="#0d1220" stroke="#ffd23f" strokeWidth="2" />
            <path d="M64 100 h3 l2 -5 l3 10 l2 -5 h3" stroke="#ffd23f" strokeWidth="2" fill="none" />
          </g>
        )}
        {has('patch-explorer') && (
          <g className={pop('patch-explorer')}>
            <circle cx="96" cy="100" r="10" fill="#0d1220" stroke="#3de0c8" strokeWidth="2" />
            <path d="M96 92 l2.4 5.2 5.6 .6 -4.2 3.8 1.2 5.6 -5 -2.8 -5 2.8 1.2 -5.6 -4.2 -3.8 5.6 -.6z" fill="#3de0c8" />
          </g>
        )}

        {has('patch-engineer') && (
          <g className={pop('patch-engineer')}>
            <circle cx="122" cy="100" r="10" fill="#b8733a" stroke="#ffd23f" strokeWidth="2" />
            <path d="M117 104 l5 -9 l5 9 M119 101 h6" stroke="#0d1220" strokeWidth="2" fill="none" strokeLinecap="round" />
          </g>
        )}
        {has('drone') && (
          <g className={pop('drone')}>
            <g className="drone-hover">
              <line x1="4" y1="18" x2="40" y2="18" stroke="#c9d2e8" strokeWidth="3" strokeLinecap="round" />
              <ellipse cx="6" cy="14" rx="9" ry="2.5" fill="#7ef0ff" opacity="0.7" className="rotor" />
              <ellipse cx="38" cy="14" rx="9" ry="2.5" fill="#7ef0ff" opacity="0.7" className="rotor" />
              <line x1="6" y1="14" x2="6" y2="18" stroke="#c9d2e8" strokeWidth="2" />
              <line x1="38" y1="14" x2="38" y2="18" stroke="#c9d2e8" strokeWidth="2" />
              <rect x="13" y="17" width="18" height="10" rx="4" fill={light} stroke={dark} strokeWidth="2" />
              <circle cx="27" cy="23" r="2.5" fill="#0d1220" />
            </g>
          </g>
        )}
        {has('lights') && (
          <g className={pop('lights')}>
            <path d="M198 104 L238 92 L238 122 Z" fill="#ffd23f" opacity="0.18" />
            <rect x="194" y="100" width="7" height="10" rx="2" fill="#ffd23f" />
          </g>
        )}
        {has('arm') && (
          <g className={pop('arm')} stroke="#c9d2e8" strokeWidth="4" strokeLinecap="round" fill="none">
            <path d="M190 118 L212 104 L222 128" />
            <path d="M222 128 l-6 6 M222 128 l6 5" strokeWidth="3" />
          </g>
        )}
        {has('drill') && (
          <g className={pop('drill')}>
            <rect x="136" y="128" width="8" height="8" fill="#888" />
            <path d="M136 136 L144 136 L140 150 Z" fill="#c9d2e8" className="drill-bit" />
          </g>
        )}
        {has('shield') && (
          <path className={pop('shield')} d="M140 124 Q162 104 186 124" stroke={dark} strokeWidth="5" fill="none" strokeLinecap="round" />
        )}

        {/* wheels */}
        {has('treads') && (
          <rect className={pop('treads')} x="54" y="120" width="132" height="40" rx="20" fill="#1f2433" stroke="#3a4157" strokeWidth="4" strokeDasharray="6 4" />
        )}
        {wheelXs.map((x) => (
          <g key={x} className="wheel">
            <circle cx={x} cy="140" r="17" fill="#2a2f40" stroke="#11141d" strokeWidth="3" />
            <circle cx={x} cy="140" r="7" fill="#9aa3b8" />
            <line x1={x} y1="128" x2={x} y2="152" stroke="#11141d" strokeWidth="2" />
          </g>
        ))}
      </g>
    </svg>
  );
}
