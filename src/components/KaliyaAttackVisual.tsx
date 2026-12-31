import React from 'react';
import type { KaliyaAttackSpec } from '../mc/kaliyaNaag';

interface KaliyaAttackVisualProps {
  attackId: KaliyaAttackSpec['id'];
}

/**
 * Custom animated SVG visual cards capturing Kaliya Naag's 4 signature attack styles:
 * vivid glowing violet/magenta Poison Breath, staggered multi-head Serpent Strike,
 * spiraling Constricting Coil binding zone, and sweeping corrupted-water Toxic Wave.
 */
export const KaliyaAttackVisual: React.FC<KaliyaAttackVisualProps> = ({ attackId }) => {
  if (attackId === 'poison_breath') {
    return (
      <svg
        viewBox="0 0 220 118"
        className="w-full h-full block"
        role="img"
        aria-label="Poison Breath multi-head violet cloud illustration"
      >
        <defs>
          <radialGradient id="pbBg" cx="50%" cy="62%" r="68%">
            <stop offset="0%" stopColor="#6D28D9" stopOpacity="0.85" />
            <stop offset="55%" stopColor="#2E1065" stopOpacity="0.96" />
            <stop offset="100%" stopColor="#090414" />
          </radialGradient>
          <radialGradient id="pbMouth" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#FDF4FF" />
            <stop offset="35%" stopColor="#F0ABFC" />
            <stop offset="72%" stopColor="#C026D3" />
            <stop offset="100%" stopColor="#581C87" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="220" height="118" fill="url(#pbBg)" />
        {/* Drifting violet poison mist clouds */}
        <g className="bs-venom-drift" style={{ '--venom-dur': '2.6s' } as React.CSSProperties}>
          <ellipse cx="110" cy="88" rx="88" ry="26" fill="#A855F7" fillOpacity="0.32" />
          <ellipse cx="64" cy="78" rx="44" ry="20" fill="#E879F9" fillOpacity="0.28" />
          <ellipse cx="158" cy="80" rx="48" ry="21" fill="#C026D3" fillOpacity="0.26" />
        </g>
        {/* Left serpent head exhaling magenta mist */}
        <g transform="translate(46 44) rotate(-18)">
          <path d="M-24 44 C-16 14, -8 -2, 10 -14 C24 -8, 22 10, 10 22 L-4 44 Z" fill="#180D2B" stroke="#A855F7" strokeWidth="1.4" />
          <ellipse cx="12" cy="8" rx="14" ry="12" fill="url(#pbMouth)" />
          <circle cx="2" cy="-5" r="2.2" fill="#4ADE80" />
          <polygon points="10,-1 13,5 15,-1" fill="#F8FAFC" />
          <polygon points="10,16 13,10 15,16" fill="#F8FAFC" />
        </g>
        {/* Right serpent head exhaling magenta mist */}
        <g transform="translate(174 46) rotate(18) scale(-1 1)">
          <path d="M-24 44 C-16 14, -8 -2, 10 -14 C24 -8, 22 10, 10 22 L-4 44 Z" fill="#180D2B" stroke="#A855F7" strokeWidth="1.4" />
          <ellipse cx="12" cy="8" rx="14" ry="12" fill="url(#pbMouth)" />
          <circle cx="2" cy="-5" r="2.2" fill="#4ADE80" />
          <polygon points="10,-1 13,5 15,-1" fill="#F8FAFC" />
          <polygon points="10,16 13,10 15,16" fill="#F8FAFC" />
        </g>
        {/* Central King Hood roaring downward with glowing jaws */}
        <g transform="translate(110 38)">
          <path d="M-22 30 C-26 -4, -18 -26, 0 -30 C18 -26, 26 -4, 22 30 L12 40 L-12 40 Z" fill="#120922" stroke="#E879F9" strokeWidth="1.8" />
          <ellipse cx="0" cy="14" rx="22" ry="18" fill="url(#pbMouth)" />
          <circle cx="-9" cy="-9" r="2.8" fill="#4ADE80" />
          <circle cx="9" cy="-9" r="2.8" fill="#4ADE80" />
          <polygon points="-8,3 -5,11 -2,3" fill="#FFFFFF" />
          <polygon points="2,3 5,11 8,3" fill="#FFFFFF" />
          <polygon points="-7,23 -4,16 -1,23" fill="#F5D0FE" />
          <polygon points="1,23 4,16 7,23" fill="#F5D0FE" />
        </g>
        {/* Rising glowing poison droplets */}
        <circle className="bs-venom-drift" cx="92" cy="96" r="2.5" fill="#F0ABFC" />
        <circle className="bs-venom-drift" style={{ '--venom-dur': '1.9s' } as React.CSSProperties} cx="128" cy="92" r="3" fill="#C084FC" />
        <circle className="bs-venom-drift" style={{ '--venom-dur': '2.2s' } as React.CSSProperties} cx="72" cy="64" r="2" fill="#86EFAC" />
        <circle className="bs-venom-drift" style={{ '--venom-dur': '2.8s' } as React.CSSProperties} cx="152" cy="60" r="2" fill="#86EFAC" />
      </svg>
    );
  }

  if (attackId === 'serpent_strike') {
    return (
      <svg
        viewBox="0 0 220 118"
        className="w-full h-full block"
        role="img"
        aria-label="Serpent Strike sequential multi-head lunge illustration"
      >
        <defs>
          <linearGradient id="ssBg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1E1433" />
            <stop offset="55%" stopColor="#3B2154" />
            <stop offset="100%" stopColor="#0C0814" />
          </linearGradient>
        </defs>
        <rect width="220" height="118" fill="url(#ssBg)" />
        {/* Arena churning water floor */}
        <path d="M0 92 Q55 82, 110 92 T220 92 L220 118 L0 118 Z" fill="#171026" stroke="#A855F7" strokeOpacity="0.45" />
        {/* Speed slash lanes for sequential strikes 1 -> 2 -> 3 */}
        <path d="M24 38 L146 32" stroke="#E879F9" strokeWidth="2.2" strokeDasharray="8 6" opacity="0.65" />
        <path d="M18 68 L178 62" stroke="#C084FC" strokeWidth="2.6" strokeDasharray="10 6" opacity="0.82" />
        <path d="M36 96 L158 84" stroke="#F0ABFC" strokeWidth="1.8" strokeDasharray="6 6" opacity="0.55" />
        {/* Head 1 (upper left, first strike) */}
        <g className="bs-hydra-lunge" style={{ '--lunge-dur': '1.35s' } as React.CSSProperties}>
          <path d="M8 52 Q52 14, 112 26 L128 32 L112 42 Q64 38, 22 64 Z" fill="#180F28" stroke="#C084FC" strokeWidth="1.5" />
          <polygon points="122,28 138,31 122,36" fill="#E879F9" />
          <circle cx="110" cy="28" r="2.2" fill="#F0ABFC" />
          <text x="148" y="34" fill="#F0ABFC" fontSize="10" fontWeight="700" fontFamily="monospace">#1</text>
        </g>
        {/* Head 2 (center, second strike) */}
        <g className="bs-hydra-lunge" style={{ '--lunge-dur': '1.65s' } as React.CSSProperties}>
          <path d="M0 84 Q56 44, 148 52 L168 60 L146 72 Q68 68, 12 96 Z" fill="#120A20" stroke="#F0ABFC" strokeWidth="1.9" />
          <polygon points="160,55 182,60 160,67" fill="#FFFFFF" />
          <circle cx="144" cy="54" r="2.6" fill="#4ADE80" />
          <polygon points="158,61 163,68 166,61" fill="#FFFFFF" />
          <text x="188" y="64" fill="#FDE68A" fontSize="11" fontWeight="700" fontFamily="monospace">#2</text>
        </g>
        {/* Head 3 (lower, follow-up strike) */}
        <g className="bs-hydra-lunge" style={{ '--lunge-dur': '1.9s' } as React.CSSProperties}>
          <path d="M18 106 Q72 74, 126 78 L142 84 L124 92 Q78 92, 34 112 Z" fill="#1D1130" stroke="#A855F7" strokeWidth="1.4" />
          <polygon points="136,80 152,84 136,89" fill="#E879F9" />
          <circle cx="123" cy="80" r="2" fill="#F0ABFC" />
          <text x="158" y="88" fill="#C4B5FD" fontSize="10" fontWeight="700" fontFamily="monospace">#3</text>
        </g>
      </svg>
    );
  }

  if (attackId === 'constricting_coil') {
    return (
      <svg
        viewBox="0 0 220 118"
        className="w-full h-full block"
        role="img"
        aria-label="Constricting Coil temporary binding zone illustration"
      >
        <defs>
          <radialGradient id="ccBg" cx="50%" cy="50%" r="65%">
            <stop offset="0%" stopColor="#9333EA" stopOpacity="0.6" />
            <stop offset="52%" stopColor="#3B1A5A" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#0A0614" />
          </radialGradient>
        </defs>
        <rect width="220" height="118" fill="url(#ccBg)" />
        {/* Spinning outer magenta binding aura ring */}
        <g className="bs-coil-spin" style={{ '--coil-dur': '7s' } as React.CSSProperties}>
          <ellipse cx="110" cy="60" rx="76" ry="44" fill="none" stroke="#E879F9" strokeWidth="2.5" strokeDasharray="16 8" opacity="0.72" />
          <ellipse cx="110" cy="60" rx="58" ry="34" fill="none" stroke="#A855F7" strokeWidth="2" strokeDasharray="8 6" opacity="0.82" />
        </g>
        {/* Coiled armored serpent body wrapping the zone */}
        <path
          d="M52 24 C22 44, 34 90, 92 94 C154 98, 192 66, 174 36 C158 10, 92 12, 74 38 C60 58, 92 78, 128 70 C150 64, 152 46, 134 40"
          fill="none"
          stroke="#140B24"
          strokeWidth="15"
          strokeLinecap="round"
        />
        <path
          d="M52 24 C22 44, 34 90, 92 94 C154 98, 192 66, 174 36 C158 10, 92 12, 74 38 C60 58, 92 78, 128 70 C150 64, 152 46, 134 40"
          fill="none"
          stroke="#C026D3"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeOpacity="0.8"
        />
        {/* Inner binding glyph center */}
        <circle className="bs-aura-breath" cx="110" cy="58" r="16" fill="#F0ABFC" fillOpacity="0.22" stroke="#F5D0FE" strokeWidth="1.4" />
        <circle cx="110" cy="58" r="5" fill="#FDF4FF" />
        {/* Corner rim glow dots showing escape boundary */}
        <circle cx="42" cy="60" r="2.2" fill="#E879F9" />
        <circle cx="178" cy="60" r="2.2" fill="#E879F9" />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 220 118"
      className="w-full h-full block"
      role="img"
      aria-label="Toxic Wave surging corrupted purple water illustration"
    >
      <defs>
        <linearGradient id="twBg" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#1A0E2E" />
          <stop offset="55%" stopColor="#4C1D95" />
          <stop offset="100%" stopColor="#0E071B" />
        </linearGradient>
        <linearGradient id="twCrest" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#581C87" />
          <stop offset="55%" stopColor="#C084FC" />
          <stop offset="100%" stopColor="#F5D0FE" />
        </linearGradient>
      </defs>
      <rect width="220" height="118" fill="url(#twBg)" />
      {/* Background dungeon torches */}
      <rect x="34" y="24" width="12" height="44" fill="#1F1333" opacity="0.65" />
      <circle cx="40" cy="22" r="3.5" fill="#F59E0B" opacity="0.85" />
      <rect x="174" y="20" width="12" height="48" fill="#1F1333" opacity="0.65" />
      <circle cx="180" cy="18" r="3.5" fill="#F59E0B" opacity="0.85" />
      {/* Far traveling corrupted wave layer */}
      <g className="bs-wave-surge" style={{ '--wave-dur': '2.5s' } as React.CSSProperties}>
        <path
          d="M-10 74 C36 42, 74 38, 114 66 C150 92, 178 44, 232 56 L232 118 L-10 118 Z"
          fill="#6B21A8"
          fillOpacity="0.65"
        />
      </g>
      {/* Front towering toxic water crest sweeping outward */}
      <g className="bs-wave-surge" style={{ '--wave-dur': '1.9s' } as React.CSSProperties}>
        <path
          d="M-8 94 C44 82, 92 24, 152 24 C170 24, 178 38, 162 46 C146 54, 160 72, 232 76 L232 118 L-8 118 Z"
          fill="url(#twCrest)"
          fillOpacity="0.88"
        />
        <path
          d="M84 48 C110 24, 142 18, 162 24 C176 28, 172 42, 154 44"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {/* Spray droplets arcing over the crest */}
        <circle cx="168" cy="20" r="2.8" fill="#F5D0FE" />
        <circle cx="180" cy="30" r="2.2" fill="#E879F9" />
        <circle cx="194" cy="44" r="1.8" fill="#C084FC" />
      </g>
      {/* Stone arena rim */}
      <rect x="0" y="106" width="220" height="12" fill="#120B1F" opacity="0.85" />
    </svg>
  );
};
