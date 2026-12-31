import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
import {
  MAHAVIRA_SWORD_EFFECTS,
  MAHAVIRA_SWORD_QUOTES,
  MAHAVIRA_SWORD_STATS,
} from '../mc/mahadev';
import type { DialogueLang } from '../mc/kaliyaNaag';

interface MahaviraSwordShowcaseProps {
  lang: DialogueLang;
  iconUrl: string;
}

type BladeView = 'front' | 'side' | 'back';

/**
 * Full visual showcase for the Mythic Mahavira Sword — Divine Blade of Lord Mahadev.
 * Faithfully reflects the user's concept sheet:
 * - Diamond sapphire crystal pommel in golden prong cradle
 * - Dark wrapped grip with glowing blue bands
 * - Sculptural winged golden crossguard framing the glowing blue Om medallion
 * - Golden lotus blade throat & broad cobalt-indigo fuller blade etched with Om
 * - Radiating electric-blue divine flame aura
 * - Interactive Front / Side / Back Design Views + 4 In-Game Effects strip
 */
const SwordVectorView: React.FC<{ view: BladeView }> = ({ view }) => {
  const isSide = view === 'side';
  const showOm = view === 'front' || view === 'back';

  return (
    <svg
      viewBox="0 0 120 260"
      className="w-[116px] h-[230px] mx-auto block"
      role="img"
      aria-label={`Mahavira Sword ${view} design view`}
    >
      <defs>
        <radialGradient id={`msAura-${view}`} cx="50%" cy="56%" r="50%">
          <stop offset="0%" stopColor="#BAE6FD" stopOpacity="0.65" />
          <stop offset="45%" stopColor="#0EA5E9" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#0284C7" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`msBlade-${view}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#7DD3FC" />
          <stop offset="28%" stopColor="#1D4ED8" />
          <stop offset="50%" stopColor="#0B132B" />
          <stop offset="72%" stopColor="#1D4ED8" />
          <stop offset="100%" stopColor="#7DD3FC" />
        </linearGradient>
        <linearGradient id={`msGold-${view}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#92400E" />
        </linearGradient>
      </defs>

      {/* Radiating divine blue fire aura behind blade */}
      <ellipse
        cx="60"
        cy="168"
        rx={isSide ? 16 : 38}
        ry="78"
        fill={`url(#msAura-${view})`}
        className="bs-blade-flame"
      />

      {/* Electric blue flame licks */}
      <g className="bs-blade-flame" style={{ '--flame-dur': '1.8s' } as React.CSSProperties}>
        <path
          d={
            isSide
              ? 'M56 244 C49 208, 52 162, 57 120 L60 248 L63 120 C68 162, 71 208, 64 244 Z'
              : 'M60 250 C44 218, 36 176, 46 130 C34 152, 34 198, 50 232 Z M60 250 C76 218, 84 176, 74 130 C86 152, 86 198, 70 232 Z'
          }
          fill="#38BDF8"
          fillOpacity="0.65"
        />
      </g>

      {/* Diamond sapphire crystal pommel */}
      <polygon
        points="60,8 69,20 60,32 51,20"
        fill="#0284C7"
        stroke="#BAE6FD"
        strokeWidth="1.2"
      />
      <polygon points="60,11 65,20 60,23 55,20" fill="#E0F2FE" fillOpacity="0.9" />
      {/* Gold prong cradle */}
      <path
        d="M50 28 L55 34 L65 34 L70 28 L68 20 L63 29 L57 29 L52 20 Z"
        fill={`url(#msGold-${view})`}
        stroke="#FDE68A"
        strokeWidth="0.9"
      />

      {/* Dark obsidian wrapped grip with electric-blue spiral bands */}
      <rect x="55" y="34" width="10" height="32" rx="2" fill="#0F172A" stroke="#334155" strokeWidth="0.9" />
      <line x1="55" y1="40" x2="65" y2="44" stroke="#38BDF8" strokeWidth="1.6" />
      <line x1="55" y1="48" x2="65" y2="52" stroke="#38BDF8" strokeWidth="1.6" />
      <line x1="55" y1="56" x2="65" y2="60" stroke="#38BDF8" strokeWidth="1.6" />
      {/* Gold collar ring above guard */}
      <rect x="52" y="64" width="16" height="5" rx="1.5" fill={`url(#msGold-${view})`} />

      {/* Ornate sculptural golden winged crossguard */}
      {isSide ? (
        <g>
          <rect x="53" y="68" width="14" height="24" rx="4" fill={`url(#msGold-${view})`} stroke="#FDE68A" strokeWidth="1.1" />
          <ellipse cx="60" cy="80" rx="5" ry="9" fill="#0284C7" stroke="#BAE6FD" strokeWidth="0.9" />
        </g>
      ) : (
        <g>
          <path
            d="M16 74 C26 66, 40 70, 48 73 L60 66 L72 73 C80 70, 94 66, 104 74 L96 84 C88 81, 80 86, 72 91 L60 98 L48 91 C40 86, 32 81, 24 84 Z"
            fill={`url(#msGold-${view})`}
            stroke="#FEF08A"
            strokeWidth="1.2"
          />
          <circle cx="60" cy="81" r="11.5" fill="#0369A1" stroke="#FCD34D" strokeWidth="2.1" />
          <circle cx="60" cy="81" r="8.2" fill="#38BDF8" fillOpacity={view === 'back' ? 0.72 : 0.95} />
          {showOm && (
            <text
              x="60"
              y="85.5"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="12"
              fontWeight="700"
              fontFamily="serif"
            >
              {view === 'front' ? 'ॐ' : '✦'}
            </text>
          )}
        </g>
      )}

      {/* Golden lotus collar embracing blade throat */}
      <path
        d={
          isSide
            ? 'M55 92 L60 118 L65 92 Z'
            : 'M44 96 L52 122 L60 108 L68 122 L76 96 L68 92 L52 92 Z'
        }
        fill={`url(#msGold-${view})`}
        stroke="#FDE68A"
        strokeWidth="1"
      />

      {/* Broad indigo-obsidian fuller blade tapering cleanly to white-hot tip */}
      <path
        d={
          isSide
            ? 'M57.5 108 L62.5 108 L61.5 230 L60 248 L58.5 230 Z'
            : 'M46 106 L74 106 L70 218 L60 248 L50 218 Z'
        }
        fill={`url(#msBlade-${view})`}
        stroke="#BAE6FD"
        strokeWidth="1.3"
      />
      {/* Central fuller spine highlight */}
      <line
        x1="60"
        y1="112"
        x2="60"
        y2="244"
        stroke="#E0F2FE"
        strokeWidth={isSide ? 1.4 : 1.1}
        strokeOpacity="0.85"
      />
      {/* Etched glowing Om rune inside blade fuller */}
      {!isSide && (
        <text
          x="60"
          y="174"
          textAnchor="middle"
          fill="#E0F2FE"
          fontSize="15"
          fontWeight="700"
          fontFamily="serif"
          opacity={view === 'back' ? 0.72 : 1}
        >
          ॐ
        </text>
      )}
      {/* Piercing white tip */}
      <polygon points="60,248 63,234 60,238 57,234" fill="#FFFFFF" />
    </svg>
  );
};

export const MahaviraSwordShowcase: React.FC<MahaviraSwordShowcaseProps> = ({
  lang,
  iconUrl,
}) => {
  const [bladeView, setBladeView] = useState<BladeView>('front');

  return (
    <div className="rounded-xl border border-[#D97706]/55 bg-[#05101D] overflow-hidden">
      {/* Ornate Golden Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-[#0C4A6E] bg-[#081A2E]">
        <div className="flex items-center gap-2.5 min-w-0">
          {iconUrl && (
            <div className="w-10 h-10 shrink-0 rounded-lg border border-[#F59E0B]/60 bg-[#040C17] flex items-center justify-center">
              <img
                src={iconUrl}
                alt="Mahavira Sword pixel icon"
                className="w-8 h-8"
                style={{ imageRendering: 'pixelated' }}
              />
            </div>
          )}
          <div className="min-w-0">
            <div className="font-display text-sm sm:text-base font-bold text-[#FDE68A] leading-tight tracking-wide">
              {lang === 'hi'
                ? MAHAVIRA_SWORD_STATS.displayNameHi
                : MAHAVIRA_SWORD_STATS.displayNameEn}
            </div>
            <div className="text-[10.5px] text-[#7DD3FC]">
              {lang === 'hi'
                ? MAHAVIRA_SWORD_STATS.subtitleHi
                : MAHAVIRA_SWORD_STATS.subtitleEn}
            </div>
          </div>
        </div>
        <span className="text-[10.5px] font-mono text-[#FCD34D] border border-[#F59E0B]/50 rounded px-2 py-0.5 bg-[#1C1206]">
          {lang === 'hi' ? MAHAVIRA_SWORD_STATS.rarityHi : MAHAVIRA_SWORD_STATS.rarityEn}
        </span>
      </div>

      {/* Main Layout: Design Views (top/left) + Specs & Quote (bottom/right) */}
      <div className="p-3.5 space-y-3.5">
        <div className="grid grid-cols-1 md:grid-cols-[164px_1fr] gap-3.5 items-center">
          {/* Interactive Front / Side / Back Blade Preview */}
          <div className="rounded-lg border border-[#0C4A6E] bg-[#040B14] p-2.5 flex flex-col items-center">
            <SwordVectorView view={bladeView} />
            <div className="mt-1.5 flex items-center gap-1 w-full">
              {(
                [
                  { id: 'front', en: 'Front', hi: 'सामने' },
                  { id: 'side', en: 'Side', hi: 'बगल' },
                  { id: 'back', en: 'Back', hi: 'पीछे' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setBladeView(tab.id)}
                  className={`flex-1 py-1 rounded text-[10px] font-medium border transition-colors cursor-pointer ${
                    bladeView === tab.id
                      ? 'bg-[#0284C7] border-[#7DD3FC] text-[#F0F9FF]'
                      : 'bg-[#081A2E] border-[#0C4A6E] text-[#7DD3FC] hover:text-[#F0F9FF]'
                  }`}
                >
                  {lang === 'hi' ? tab.hi : tab.en}
                </button>
              ))}
            </div>
          </div>

          {/* Quotes + Mythic Item Details */}
          <div className="space-y-3 min-w-0">
            <blockquote className="text-xs italic text-[#BAE6FD] leading-relaxed border-l-2 border-[#38BDF8] pl-2.5">
              {lang === 'hi' ? MAHAVIRA_SWORD_QUOTES.primaryHi : MAHAVIRA_SWORD_QUOTES.primaryEn}
              <span className="not-italic font-semibold text-[#FDE68A] ml-1.5">— Mahadev</span>
            </blockquote>

            {/* Mythic Item Details Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10.5px]">
              <div className="rounded border border-[#0C4A6E] bg-[#071728] px-2.5 py-2">
                <div className="text-[#7DD3FC] font-mono">DMG / DUR</div>
                <div className="font-semibold text-[#F0F9FF] tabular-nums mt-0.5">
                  +{MAHAVIRA_SWORD_STATS.damage} · {MAHAVIRA_SWORD_STATS.durability}
                </div>
              </div>
              <div className="rounded border border-[#0C4A6E] bg-[#071728] px-2.5 py-2">
                <div className="text-[#7DD3FC] font-mono">
                  {lang === 'hi' ? 'स्रोत' : 'Source'}
                </div>
                <div className="font-semibold text-[#F0F9FF] leading-snug mt-0.5">
                  {lang === 'hi' ? MAHAVIRA_SWORD_STATS.sourceHi : MAHAVIRA_SWORD_STATS.sourceEn}
                </div>
              </div>
              <div className="rounded border border-[#0C4A6E] bg-[#071728] px-2.5 py-2 sm:col-span-2">
                <div className="text-[#7DD3FC] font-mono">
                  {lang === 'hi' ? 'प्रभाव' : 'Effect'}
                </div>
                <div className="font-semibold text-[#FDE68A] leading-snug mt-0.5">
                  {lang === 'hi' ? MAHAVIRA_SWORD_STATS.effectHi : MAHAVIRA_SWORD_STATS.effectEn}
                </div>
              </div>
            </div>

            <div className="text-[10.5px] text-[#93C5FD]/90 italic">
              {lang === 'hi' ? MAHAVIRA_SWORD_QUOTES.secondaryHi : MAHAVIRA_SWORD_QUOTES.secondaryEn}
            </div>
          </div>
        </div>

        {/* Full-Width 4 Signature In-Game Effects strip */}
        <div className="space-y-1.5 pt-1 border-t border-[#0C4A6E]/70">
          <div className="text-[10.5px] font-semibold text-[#7DD3FC] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
            <span>
              {lang === 'hi'
                ? '4 दिव्य इन-गेम प्रभाव (3D मॉडल सहित)'
                : '4 In-Game Effects (with 3D Held Model)'}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {MAHAVIRA_SWORD_EFFECTS.map((eff) => (
              <div
                key={eff.id}
                className="rounded-lg border border-[#0C4A6E] bg-[#071728] px-2.5 py-2 flex items-start gap-2"
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0 mt-1"
                  style={{ backgroundColor: eff.accentHex }}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-[#F0F9FF] leading-tight">
                    {lang === 'hi' ? eff.nameHi : eff.nameEn}
                  </div>
                  <div className="text-[10px] text-[#BAE6FD]/90 leading-snug mt-0.5">
                    {lang === 'hi' ? eff.summaryHi : eff.summaryEn}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
