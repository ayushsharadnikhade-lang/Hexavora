import React, { useState } from 'react';
import { Eye, Layers, Sparkles, Swords } from 'lucide-react';
import type { DialogueLang } from '../mc/kaliyaNaag';
import { BossInspectModal } from './BossInspectModal';

interface BossArenasPreviewProps {
  lang: DialogueLang;
  onInspectBoss?: (id: 'kaliya_naag' | 'raktabija' | 'mahadev') => void;
  focusArena?: 'all' | 'kaliya_naag' | 'raktabija' | 'mahadev';
}

type ArenaId = 'kaliya_naag' | 'raktabija' | 'mahadev';
type ArenaViewMode = 'cinematic' | 'topdown';
type ArenaStateMode = 'entry' | 'combat' | 'ending';

interface ArenaMeta {
  id: ArenaId;
  num: string;
  bossEn: string;
  bossHi: string;
  dungeonEn: string;
  dungeonHi: string;
  subtitleEn: string;
  subtitleHi: string;
  size: string;
  borderClass: string;
  bgClass: string;
  accentHex: string;
  palette: { hex: string; labelEn: string; labelHi: string }[];
  landmarksEn: string[];
  landmarksHi: string[];
  endingLabelEn: string;
  endingLabelHi: string;
  combatLabelEn: string;
  combatLabelHi: string;
}

const ARENA_SPECS: readonly ArenaMeta[] = [
  {
    id: 'kaliya_naag',
    num: '01',
    bossEn: 'Kaliya Naag',
    bossHi: 'कालिया नाग',
    dungeonEn: 'Ancient Dungeon',
    dungeonHi: 'प्राचीन कालकोठरी',
    subtitleEn: 'Corrupted Abyssal Lagoon',
    subtitleHi: 'दूषित पाताल झील',
    size: '63 × 64 × 63',
    borderClass: 'border-[#7E22CE]/70',
    bgClass: 'bg-[#0C0714]',
    accentHex: '#C084FC',
    palette: [
      { hex: '#1B112B', labelEn: 'Obsidian', labelHi: 'ओब्सीडियन' },
      { hex: '#3B1D6A', labelEn: 'Deepslate', labelHi: 'डीपस्लेट' },
      { hex: '#9333EA', labelEn: 'Void Water', labelHi: 'शून्य जल' },
      { hex: '#F59E0B', labelEn: 'Torch Gold', labelHi: 'मशाल स्वर्ण' },
    ],
    landmarksEn: [
      'Flooded central basin where 5-hooded Kaliya rises',
      '4 carved sanctuary pillars & torch-lit outer rim',
      'Arched void gateway & stepping-stone combat ring',
    ],
    landmarksHi: [
      'मध्य जलकुंड जहाँ पाँच-फन वाला कालिया नाग प्रकट होता है',
      '4 प्राचीन स्तंभ और मशालों से सजा बाहरी अखाड़ा',
      'शून्य प्रवेशद्वार और पत्थर का युद्ध-पथ',
    ],
    combatLabelEn: 'Toxic Wave + Coil + Poison Cloud',
    combatLabelHi: 'विषैली लहर + कुंडली + विष-बादल',
    endingLabelEn: 'Surrender Water Portal',
    endingLabelHi: 'समर्पण जल-पोर्टल',
  },
  {
    id: 'raktabija',
    num: '02',
    bossEn: 'Raktabija',
    bossHi: 'रक्तबीज',
    dungeonEn: 'Asura Dungeon',
    dungeonHi: 'असुर कालकोठरी',
    subtitleEn: 'Caldera Fortress of the Asuras',
    subtitleHi: 'असुरों का लावा दुर्ग',
    size: '63 × 64 × 63',
    borderClass: 'border-[#B91C1C]/70',
    bgClass: 'bg-[#120608]',
    accentHex: '#F87171',
    palette: [
      { hex: '#170B0D', labelEn: 'Basalt', labelHi: 'बेसाल्ट' },
      { hex: '#450A0A', labelEn: 'Red Brick', labelHi: 'लाल ईंट' },
      { hex: '#EF4444', labelEn: 'Crimson Aura', labelHi: 'रक्तिम आभा' },
      { hex: '#F97316', labelEn: 'Magma Moat', labelHi: 'लावा खाई' },
    ],
    landmarksEn: [
      'Molten magma moat & cascading magma waterfall',
      'Chain-tethered floating war towers framing the sky',
      'Horned fortress spire & central crimson dais',
    ],
    landmarksHi: [
      'धधकती लावा खाई और गिरता हुआ लावा झरना',
      'आकाश में जंजीरों से बँधी तैरती युद्ध मीनारें',
      'सींगनुमा दुर्ग शिखर और केंद्रीय रक्तिम मंच',
    ],
    combatLabelEn: 'Crimson Rain + Echoes + Rupture',
    combatLabelHi: 'रक्तिम वर्षा + प्रतिबिंब + दरारें',
    endingLabelEn: 'Crimson Departure Portal',
    endingLabelHi: 'रक्तिम विदाई पोर्टल',
  },
  {
    id: 'mahadev',
    num: '03',
    bossEn: 'Mahadev',
    bossHi: 'महादेव',
    dungeonEn: 'Shaiva Dungeon',
    dungeonHi: 'शैव कालकोठरी',
    subtitleEn: 'Abode of Mahadev',
    subtitleHi: 'महादेव का पावन धाम',
    size: '63 × 64 × 63',
    borderClass: 'border-[#0284C7]/75',
    bgClass: 'bg-[#05101A]',
    accentHex: '#38BDF8',
    palette: [
      { hex: '#E2E8F0', labelEn: 'Snow/Calcite', labelHi: 'हिम/कैल्साइट' },
      { hex: '#0C4A6E', labelEn: 'Glacier Ice', labelHi: 'हिमनद नील' },
      { hex: '#38BDF8', labelEn: 'Divine Flame', labelHi: 'दिव्य ज्वाला' },
      { hex: '#FCD34D', labelEn: 'Trishul Gold', labelHi: 'त्रिशूल स्वर्ण' },
    ],
    landmarksEn: [
      'Twin towering sharp Trishuls flanking the sanctum',
      'Double-rim crescent-moon halo & cyan pediment gate',
      'Snow, calcite & blue-ice glacier veined combat floor',
    ],
    landmarksHi: [
      'मंदिर के दोनों ओर विशाल और तीक्ष्ण जुड़वाँ त्रिशूल',
      'दोहरा अर्धचंद्र प्रभामंडल और नीला प्रवेश तोरण',
      'हिम, कैल्साइट और नीली बर्फ की शिराओं वाला अखाड़ा',
    ],
    combatLabelEn: 'Trishul Lanes + Third-Eye + Tandav',
    combatLabelHi: 'त्रिशूल तरंग + त्रिनेत्र + तांडव',
    endingLabelEn: 'Divine Blessing & Sword Gift',
    endingLabelHi: 'दिव्य आशीर्वाद व तलवार वरदान',
  },
];

/* -------------------------------------------------------------------------- */
/*                     1. KALIYA NAAG — ANCIENT ARENA                         */
/* -------------------------------------------------------------------------- */
const KaliyaArenaSvg: React.FC<{ view: ArenaViewMode; state: ArenaStateMode }> = ({
  view,
  state,
}) => {
  if (view === 'topdown') {
    return (
      <svg viewBox="0 0 360 220" className="w-full h-full block" role="img" aria-label="Ancient Dungeon top-down fighting arena map">
        <defs>
          <radialGradient id="kTopWater" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor={state === 'ending' ? '#38BDF8' : '#7E22CE'} stopOpacity="0.65" />
            <stop offset="65%" stopColor="#1E1033" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#0A0612" />
          </radialGradient>
        </defs>
        <rect width="360" height="220" fill="#090510" />
        {/* 63x63 stone perimeter */}
        <rect x="44" y="14" width="272" height="192" rx="14" fill="#160E24" stroke="#4C1D95" strokeWidth="2.5" />
        {/* Flooded corrupted water lagoon */}
        <ellipse cx="180" cy="110" rx="112" ry="74" fill="url(#kTopWater)" stroke="#9333EA" strokeWidth="1.5" strokeDasharray="6 4" />
        {/* Stepping stone ring */}
        <circle cx="180" cy="110" r="62" fill="none" stroke="#64748B" strokeWidth="5" strokeOpacity="0.32" strokeDasharray="10 10" />
        {/* 4 Sanctuary Pillars */}
        {[
          [82, 46],
          [278, 46],
          [82, 174],
          [278, 174],
        ].map(([x, y], i) => (
          <g key={`kp-${i}`}>
            <rect x={x - 10} y={y - 10} width="20" height="20" rx="3" fill="#2A1C42" stroke="#A855F7" strokeWidth="1.2" />
            <circle cx={x} cy={y} r="3" fill="#F59E0B" />
          </g>
        ))}
        {/* Void gateway at bottom */}
        <rect x="150" y="196" width="60" height="10" rx="2" fill="#581C87" stroke="#E879F9" strokeWidth="1" />
        <text x="180" y="216" textAnchor="middle" fill="#A78BFA" fontSize="8" fontFamily="monospace">
          VOID GATE · 63m
        </text>
        {/* Combat telegraphs */}
        {state === 'combat' && (
          <g>
            {/* Sweeping toxic wave ring */}
            <circle cx="180" cy="100" r="46" fill="none" stroke="#E879F9" strokeWidth="3.5" strokeDasharray="12 6" opacity="0.85" className="bs-coil-spin" style={{ '--coil-dur': '10s' } as React.CSSProperties} />
            {/* Poison breath cone toward player */}
            <polygon points="180,96 146,162 214,162" fill="#C026D3" fillOpacity="0.32" stroke="#F0ABFC" strokeWidth="1" strokeDasharray="4 3" />
            {/* Constricting coil zone */}
            <circle cx="222" cy="146" r="18" fill="#A855F7" fillOpacity="0.28" stroke="#E879F9" strokeWidth="1.5" />
          </g>
        )}
        {/* Ending calm water portal */}
        {state === 'ending' && (
          <g>
            <ellipse cx="180" cy="64" rx="28" ry="12" fill="#38BDF8" fillOpacity="0.35" stroke="#BAE6FD" strokeWidth="2" className="bs-divine-pulse" />
            <text x="180" y="45" textAnchor="middle" fill="#BAE6FD" fontSize="8.5" fontWeight="700">
              PORTAL
            </text>
          </g>
        )}
        {/* Boss marker */}
        <circle cx="180" cy="96" r="17" fill="#1E1033" stroke="#E879F9" strokeWidth="2" />
        <text x="180" y="99" textAnchor="middle" fill="#F5D0FE" fontSize="8.5" fontWeight="700">
          KALIYA
        </text>
        {/* Real Player Marker */}
        <circle cx="180" cy="170" r="7" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="1.5" />
        <text x="180" y="187" textAnchor="middle" fill="#E0F2FE" fontSize="8" fontFamily="monospace">
          YOU (REAL SKIN)
        </text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 360 220" className="w-full h-full block" role="img" aria-label="Ancient Dungeon cinematic boss fighting arena preview">
      <defs>
        <linearGradient id="kSky" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#090510" />
          <stop offset="60%" stopColor={state === 'ending' ? '#172554' : '#2E1065'} />
          <stop offset="100%" stopColor="#0F081C" />
        </linearGradient>
        <linearGradient id="kWater" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={state === 'ending' ? '#0284C7' : '#7E22CE'} stopOpacity="0.82" />
          <stop offset="100%" stopColor="#0A0614" />
        </linearGradient>
      </defs>
      <rect width="360" height="220" fill="url(#kSky)" />
      {/* Background arched void gateway */}
      <path d="M116 146 L116 62 Q180 18, 244 62 L244 146" fill="none" stroke="#4C1D95" strokeWidth="12" opacity="0.65" />
      <path d="M128 146 L128 70 Q180 34, 232 70 L232 146" fill={state === 'ending' ? '#38BDF8' : '#7E22CE'} fillOpacity="0.16" />
      {/* Flanking tall obsidian sanctuary pillars + amber torches */}
      {[42, 92, 268, 318].map((x, i) => (
        <g key={`col-${i}`}>
          <rect x={x - 10} y={i === 0 || i === 3 ? 34 : 52} width="20" height={i === 0 || i === 3 ? 128 : 104} fill="#180F28" stroke="#4C1D95" strokeWidth="1.2" />
          <circle cx={x} cy={i === 0 || i === 3 ? 76 : 92} r="3.5" fill="#F59E0B" />
          <circle cx={x} cy={i === 0 || i === 3 ? 76 : 92} r="8" fill="#F59E0B" fillOpacity="0.22" className="bs-aura-breath" />
        </g>
      ))}
      {/* Corrupted water floor basin */}
      <rect x="0" y="144" width="360" height="76" fill="url(#kWater)" />
      <ellipse cx="180" cy="156" rx="145" ry="18" fill="none" stroke="#C084FC" strokeOpacity="0.38" strokeWidth="1.5" />
      {/* Combat waves & poison clouds */}
      {state === 'combat' && (
        <g>
          <path d="M60 158 Q115 112, 180 148 T300 156 L320 176 L40 176 Z" fill="#C026D3" fillOpacity="0.35" className="bs-wave-surge" />
          <ellipse cx="180" cy="144" rx="88" ry="16" fill="#E879F9" fillOpacity="0.26" className="bs-venom-drift" />
          <path d="M180 96 L96 184 M180 96 L180 184 M180 96 L264 184" stroke="#F0ABFC" strokeWidth="1.6" strokeDasharray="5 4" opacity="0.72" />
        </g>
      )}
      {/* Ending calm departure portal */}
      {state === 'ending' && (
        <ellipse cx="268" cy="108" rx="22" ry="42" fill="#38BDF8" fillOpacity="0.32" stroke="#BAE6FD" strokeWidth="2.4" className="bs-divine-pulse" />
      )}
      {/* 7-Hooded Kaliya Naag rising at center */}
      <g transform={`translate(180 ${state === 'ending' ? 114 : 96})`}>
        {[-44, -29, -15, 15, 29, 44].map((hx, idx) => (
          <g key={`kh-${idx}`} transform={`translate(${hx} ${Math.abs(hx) * 0.28 + (state === 'ending' ? 14 : 0)}) rotate(${hx * 0.7})`}>
            <path d="M-7 18 C-10 4, -8 -10, 0 -14 C8 -10, 10 4, 7 18 Z" fill="#160C26" stroke="#A855F7" strokeWidth="1.3" />
            <circle cx="-2.5" cy="-3" r="1.4" fill={state === 'ending' ? '#7DD3FC' : '#E879F9'} />
            <circle cx="2.5" cy="-3" r="1.4" fill={state === 'ending' ? '#7DD3FC' : '#E879F9'} />
          </g>
        ))}
        {/* Center King Hood */}
        <path d="M-13 30 C-18 6, -15 -22, 0 -28 C15 -22, 18 6, 13 30 Z" fill="#110720" stroke="#F59E0B" strokeWidth="1.8" transform={state === 'ending' ? 'translate(0 16)' : ''} />
        <circle cx="-4.5" cy={state === 'ending' ? 4 : -12} r="2.2" fill={state === 'ending' ? '#BAE6FD' : '#4ADE80'} />
        <circle cx="4.5" cy={state === 'ending' ? 4 : -12} r="2.2" fill={state === 'ending' ? '#BAE6FD' : '#4ADE80'} />
      </g>
      {/* Stone foreground ledge & Real Minecraft Player silhouette */}
      <rect x="0" y="188" width="360" height="32" fill="#120B1F" />
      <g transform="translate(88 158)">
        <rect x="-6" y="0" width="12" height="11" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="0.9" />
        <rect x="-7" y="11" width="14" height="13" fill="#0284C7" />
        <rect x="-6" y="24" width="5" height="9" fill="#1E293B" />
        <rect x="1" y="24" width="5" height="9" fill="#1E293B" />
        <text x="0" y="-6" textAnchor="middle" fill="#BAE6FD" fontSize="8" fontFamily="monospace">
          YOU
        </text>
      </g>
    </svg>
  );
};

/* -------------------------------------------------------------------------- */
/*                     2. RAKTABIJA — ASURA CALDERA ARENA                     */
/* -------------------------------------------------------------------------- */
const RaktabijaArenaSvg: React.FC<{ view: ArenaViewMode; state: ArenaStateMode }> = ({
  view,
  state,
}) => {
  if (view === 'topdown') {
    return (
      <svg viewBox="0 0 360 220" className="w-full h-full block" role="img" aria-label="Asura Dungeon top-down fighting arena map">
        <rect width="360" height="220" fill="#100406" />
        {/* Magma moat outer */}
        <rect x="34" y="12" width="292" height="196" rx="18" fill="#450A0A" stroke="#F97316" strokeWidth="2.5" />
        {/* Lava river flow lines */}
        <rect x="46" y="22" width="268" height="176" rx="14" fill="#9A3412" fillOpacity="0.45" stroke="#FB923C" strokeWidth="1.2" strokeDasharray="10 6" />
        {/* Central obsidian fighting dais */}
        <polygon points="180,28 286,110 180,192 74,110" fill="#1C0A0E" stroke="#EF4444" strokeWidth="2.2" />
        {/* Floating tethered war towers */}
        {[
          [56, 40],
          [304, 40],
          [56, 180],
          [304, 180],
        ].map(([x, y], i) => (
          <g key={`rt-${i}`}>
            <line x1={x} y1={y} x2={180} y2={110} stroke="#7F1D1D" strokeWidth="1.2" strokeDasharray="3 4" />
            <rect x={x - 10} y={y - 10} width="20" height="20" rx="2" fill="#2A0B10" stroke="#F97316" strokeWidth="1.2" />
          </g>
        ))}
        {/* Combat telegraphs */}
        {state === 'combat' && (
          <g>
            {/* Caldera rupture cracks */}
            <line x1="180" y1="96" x2="106" y2="128" stroke="#F97316" strokeWidth="2.4" strokeDasharray="6 4" />
            <line x1="180" y1="96" x2="254" y2="128" stroke="#F97316" strokeWidth="2.4" strokeDasharray="6 4" />
            {/* Crimson rain circles */}
            <circle cx="136" cy="126" r="14" fill="#EF4444" fillOpacity="0.3" stroke="#FCA5A5" strokeWidth="1.2" className="bs-crimson-pulse" />
            <circle cx="224" cy="134" r="14" fill="#EF4444" fillOpacity="0.3" stroke="#FCA5A5" strokeWidth="1.2" className="bs-crimson-pulse" />
            {/* Echoes */}
            <circle cx="140" cy="78" r="9" fill="#450A0A" stroke="#F87171" strokeWidth="1.5" strokeDasharray="3 2" />
            <circle cx="220" cy="78" r="9" fill="#450A0A" stroke="#F87171" strokeWidth="1.5" strokeDasharray="3 2" />
          </g>
        )}
        {state === 'ending' && (
          <ellipse cx="180" cy="56" rx="28" ry="11" fill="#EF4444" fillOpacity="0.32" stroke="#FCA5A5" strokeWidth="2" className="bs-crimson-pulse" />
        )}
        {/* Boss */}
        <circle cx="180" cy="96" r="17" fill="#2A080C" stroke="#EF4444" strokeWidth="2" />
        <text x="180" y="99" textAnchor="middle" fill="#FECACA" fontSize="7.5" fontWeight="700">
          RAKTABIJA
        </text>
        {/* Player */}
        <circle cx="180" cy="164" r="7" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="1.5" />
        <text x="180" y="182" textAnchor="middle" fill="#E0F2FE" fontSize="8" fontFamily="monospace">
          YOU (REAL SKIN)
        </text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 360 220" className="w-full h-full block" role="img" aria-label="Asura Dungeon cinematic boss fighting arena preview">
      <defs>
        <linearGradient id="rSky" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#0D0306" />
          <stop offset="65%" stopColor="#450A0A" />
          <stop offset="100%" stopColor="#1C0609" />
        </linearGradient>
      </defs>
      <rect width="360" height="220" fill="url(#rSky)" />
      {/* Magma waterfall backdrop */}
      <rect x="156" y="0" width="48" height="148" fill="#EA580C" fillOpacity="0.48" />
      <rect x="168" y="0" width="24" height="148" fill="#FDE047" fillOpacity="0.28" />
      {/* Chain-tethered floating war towers */}
      {[
        [52, 42],
        [308, 42],
      ].map(([x, y], i) => (
        <g key={`ft-${i}`}>
          <line x1={x} y1={y + 38} x2={x === 52 ? 108 : 252} y2={156} stroke="#94A3B8" strokeOpacity="0.4" strokeWidth="1.4" strokeDasharray="3 3" />
          <rect x={x - 16} y={y - 16} width="32" height="50" fill="#1F0B0E" stroke="#B91C1C" strokeWidth="1.2" />
          <polygon points={`${x - 18},${y - 16} ${x},${y - 34} ${x + 18},${y - 16}`} fill="#2E0C10" stroke="#F97316" strokeWidth="1" />
          <rect x={x - 4} y={y - 4} width="8" height="14" fill="#F97316" fillOpacity="0.7" />
        </g>
      ))}
      {/* Molten moat edge */}
      <rect x="0" y="152" width="360" height="68" fill="#7C2D12" />
      <rect x="0" y="152" width="360" height="12" fill="#F97316" fillOpacity="0.7" />
      {/* Central obsidian spire platform */}
      <polygon points="62,164 298,164 334,200 26,200" fill="#1A0A0D" stroke="#EF4444" strokeWidth="1.6" />
      {/* Combat effects: Crimson Rain + Clones */}
      {state === 'combat' && (
        <g>
          {[112, 146, 224, 258].map((rx, i) => (
            <line key={`cr-${i}`} x1={rx} y1={8} x2={rx} y2={166} stroke="#EF4444" strokeWidth="1.8" strokeDasharray="8 6" opacity="0.7" />
          ))}
          <g opacity="0.52" transform="translate(122 108)">
            <rect x="-11" y="0" width="22" height="44" rx="2" fill="#450A0A" stroke="#F87171" strokeWidth="1" />
          </g>
          <g opacity="0.52" transform="translate(238 108)">
            <rect x="-11" y="0" width="22" height="44" rx="2" fill="#450A0A" stroke="#F87171" strokeWidth="1" />
          </g>
        </g>
      )}
      {state === 'ending' && (
        <ellipse cx="268" cy="112" rx="20" ry="40" fill="#EF4444" fillOpacity="0.32" stroke="#FCA5A5" strokeWidth="2.2" className="bs-crimson-pulse" />
      )}
      {/* 4-Armed Armored Raktabija silhouette */}
      <g transform={`translate(180 ${state === 'ending' ? 104 : 88})`}>
        {/* Four arms */}
        <path d="M-16 14 L-38 4 M-16 26 L-36 34 M16 14 L38 4 M16 26 L36 34" stroke="#991B1B" strokeWidth="6" strokeLinecap="round" />
        {/* Torso + horned crown */}
        <rect x="-18" y="8" width="36" height="46" rx="3" fill="#180709" stroke="#F59E0B" strokeWidth="1.4" />
        <polygon points="-14,0 -8,-14 -2,0 2,0 8,-14 14,0" fill="#2A090E" stroke="#EF4444" strokeWidth="1.2" />
        {/* Central Crimson Aura Core */}
        <circle cx="0" cy="26" r="7" fill={state === 'ending' ? '#FCA5A5' : '#EF4444'} className="bs-crimson-pulse" />
        <circle cx="-5" cy="4" r="1.8" fill="#FEF08A" />
        <circle cx="5" cy="4" r="1.8" fill="#FEF08A" />
      </g>
      {/* Real Player */}
      <g transform="translate(88 158)">
        <rect x="-6" y="0" width="12" height="11" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="0.9" />
        <rect x="-7" y="11" width="14" height="13" fill="#0284C7" />
        <rect x="-6" y="24" width="5" height="9" fill="#1E293B" />
        <rect x="1" y="24" width="5" height="9" fill="#1E293B" />
        <text x="0" y="-6" textAnchor="middle" fill="#BAE6FD" fontSize="8" fontFamily="monospace">
          YOU
        </text>
      </g>
    </svg>
  );
};

/* -------------------------------------------------------------------------- */
/*                     3. MAHADEV — SHAIVA SANCTUM ARENA                      */
/* -------------------------------------------------------------------------- */
const MahadevArenaSvg: React.FC<{ view: ArenaViewMode; state: ArenaStateMode }> = ({
  view,
  state,
}) => {
  if (view === 'topdown') {
    return (
      <svg viewBox="0 0 360 220" className="w-full h-full block" role="img" aria-label="Shaiva Dungeon top-down fighting arena map">
        <defs>
          <radialGradient id="mTopIce" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#0EA5E9" stopOpacity="0.45" />
            <stop offset="65%" stopColor="#082034" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#040B13" />
          </radialGradient>
        </defs>
        <rect width="360" height="220" fill="#030911" />
        {/* Calcite / snow sanctum outer square */}
        <rect x="44" y="14" width="272" height="192" rx="16" fill="#0B1E30" stroke="#7DD3FC" strokeWidth="2.2" />
        {/* Double-rim crescent moon inner circle */}
        <circle cx="180" cy="110" r="78" fill="url(#mTopIce)" stroke="#38BDF8" strokeWidth="2" />
        <circle cx="180" cy="110" r="60" fill="none" stroke="#E0F2FE" strokeWidth="1" strokeDasharray="8 6" opacity="0.65" />
        {/* Twin Trishul markers flanking the arena */}
        {[82, 278].map((x, i) => (
          <g key={`mt-${i}`} transform={`translate(${x} 102)`}>
            <circle cx="0" cy="0" r="12" fill="#0C4A6E" stroke="#FCD34D" strokeWidth="1.4" />
            <path d="M0 -8 L0 8 M-5 -4 Q0 0 5 -4" stroke="#E0F2FE" strokeWidth="1.8" fill="none" />
          </g>
        ))}
        {/* Cyan pediment gate at bottom */}
        <rect x="148" y="196" width="64" height="10" rx="2" fill="#0284C7" stroke="#BAE6FD" strokeWidth="1" />
        <text x="180" y="216" textAnchor="middle" fill="#7DD3FC" fontSize="8" fontFamily="monospace">
          PEDIMENT GATE · 63m
        </text>
        {/* Combat telegraphs */}
        {state === 'combat' && (
          <g>
            {/* Three Trishul Strike shockwave lanes */}
            <rect x="132" y="96" width="12" height="84" fill="#38BDF8" fillOpacity="0.28" stroke="#7DD3FC" strokeWidth="1" />
            <rect x="174" y="96" width="12" height="84" fill="#38BDF8" fillOpacity="0.34" stroke="#E0F2FE" strokeWidth="1.2" />
            <rect x="216" y="96" width="12" height="84" fill="#38BDF8" fillOpacity="0.28" stroke="#7DD3FC" strokeWidth="1" />
            {/* Mahakaal Aura ring */}
            <circle cx="180" cy="96" r="36" fill="none" stroke="#BAE6FD" strokeWidth="2" strokeDasharray="5 5" className="bs-divine-pulse" />
          </g>
        )}
        {/* Blessing light ring */}
        {state === 'ending' && (
          <g>
            <circle cx="180" cy="110" r="46" fill="#38BDF8" fillOpacity="0.18" stroke="#FDE68A" strokeWidth="2" className="bs-divine-pulse" />
            <text x="180" y="54" textAnchor="middle" fill="#FDE68A" fontSize="8.5" fontWeight="700">
              BLESSING + MAHAVIRA SWORD
            </text>
          </g>
        )}
        {/* Mahadev marker */}
        <circle cx="180" cy="96" r="17" fill="#08243A" stroke="#38BDF8" strokeWidth="2" />
        <text x="180" y="99" textAnchor="middle" fill="#E0F2FE" fontSize="8" fontWeight="700">
          MAHADEV
        </text>
        {/* Player */}
        <circle cx="180" cy="170" r="7" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="1.5" />
        <text x="180" y="187" textAnchor="middle" fill="#E0F2FE" fontSize="8" fontFamily="monospace">
          YOU (REAL SKIN)
        </text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 360 220" className="w-full h-full block" role="img" aria-label="Shaiva Dungeon cinematic boss fighting arena preview">
      <defs>
        <linearGradient id="mSky" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#020810" />
          <stop offset="55%" stopColor="#0B2E4E" />
          <stop offset="100%" stopColor="#071928" />
        </linearGradient>
      </defs>
      <rect width="360" height="220" fill="url(#mSky)" />
      {/* Double-rim giant crescent moon halo */}
      <circle cx="180" cy="76" r="56" fill="#38BDF8" fillOpacity="0.1" stroke="#BAE6FD" strokeWidth="1.5" strokeDasharray="8 6" className="bs-divine-pulse" />
      <path
        d="M150 40 A40 40 0 1 1 150 112 A31 31 0 1 0 150 40 Z"
        fill="#E0F2FE"
        fillOpacity="0.82"
      />
      {/* Flanking twin sharp Trishuls rising from glacier sanctum */}
      {[56, 304].map((x, i) => (
        <g key={`tri-${i}`} transform={`translate(${x} 24)`}>
          <rect x="-3" y="28" width="6" height="122" fill="#D97706" stroke="#FDE68A" strokeWidth="0.8" />
          <path d="M0 0 L-3 30 L3 30 Z" fill="#E0F2FE" stroke="#38BDF8" strokeWidth="1" />
          <path d="M-16 8 Q-12 36 0 34 Q12 36 16 8" fill="none" stroke="#7DD3FC" strokeWidth="3.2" strokeLinecap="round" />
        </g>
      ))}
      {/* Glacier-veined snow/calcite floor */}
      <rect x="0" y="156" width="360" height="64" fill="#0F2A42" />
      <path d="M0 162 L90 158 L180 164 L270 158 L360 162" stroke="#BAE6FD" strokeWidth="1.6" fill="none" />
      <line x1="80" y1="158" x2="40" y2="218" stroke="#38BDF8" strokeOpacity="0.35" strokeWidth="2" />
      <line x1="280" y1="158" x2="320" y2="218" stroke="#38BDF8" strokeOpacity="0.35" strokeWidth="2" />
      {/* Combat: Third-Eye beam + shockwave lanes */}
      {state === 'combat' && (
        <g>
          <polygon points="180,82 164,218 196,218" fill="#38BDF8" fillOpacity="0.28" />
          <line x1="180" y1="82" x2="180" y2="218" stroke="#E0F2FE" strokeWidth="2.4" strokeDasharray="8 5" />
          <ellipse cx="180" cy="160" rx="115" ry="14" fill="none" stroke="#7DD3FC" strokeWidth="2" className="bs-divine-pulse" />
        </g>
      )}
      {/* Ending blessing glow & floating Mahavira Sword */}
      {state === 'ending' && (
        <g>
          <ellipse cx="180" cy="118" rx="95" ry="52" fill="#38BDF8" fillOpacity="0.16" className="bs-divine-pulse" />
          <g transform="translate(132 132) rotate(32)">
            <rect x="-2" y="-18" width="4" height="24" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="0.7" />
            <rect x="-7" y="4" width="14" height="3" fill="#FCD34D" />
          </g>
        </g>
      )}
      {/* Mahadev dignified silhouette */}
      <g transform="translate(180 94)">
        {/* Flowing matted hair */}
        <path d="M-16 10 Q-20 -18 0 -22 Q20 -18 16 10 Z" fill="#0F172A" />
        {/* Serene blue-ash torso + rudraksha */}
        <rect x="-16" y="10" width="32" height="50" rx="3" fill="#1E3A5F" stroke="#7DD3FC" strokeWidth="1.2" />
        <line x1="-12" y1="22" x2="12" y2="22" stroke="#D97706" strokeWidth="2" strokeDasharray="3 2" />
        {/* Face + tripundra + third eye */}
        <rect x="-9" y="-10" width="18" height="18" rx="3" fill="#2B5B84" />
        <line x1="-6" y1="-6" x2="6" y2="-6" stroke="#E0F2FE" strokeWidth="1.1" />
        <circle cx="0" cy="-2" r={state === 'combat' ? 2.4 : 1.5} fill="#E0F2FE" />
        {/* Held Trishul */}
        <line x1="26" y1="-24" x2={state === 'ending' ? 38 : 26} y2="62" stroke="#FCD34D" strokeWidth="2.4" />
        <path d={state === 'ending' ? 'M32 -14 Q38 -6 44 -14' : 'M18 -18 Q26 -8 34 -18'} fill="none" stroke="#BAE6FD" strokeWidth="2" />
      </g>
      {/* Real Player */}
      <g transform="translate(88 158)">
        <rect x="-6" y="0" width="12" height="11" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="0.9" />
        <rect x="-7" y="11" width="14" height="13" fill="#0284C7" />
        <rect x="-6" y="24" width="5" height="9" fill="#1E293B" />
        <rect x="1" y="24" width="5" height="9" fill="#1E293B" />
        <text x="0" y="-6" textAnchor="middle" fill="#BAE6FD" fontSize="8" fontFamily="monospace">
          YOU
        </text>
      </g>
    </svg>
  );
};

export const BossArenasPreview: React.FC<BossArenasPreviewProps> = ({
  lang,
  onInspectBoss,
  focusArena = 'all',
}) => {
  const [viewMode, setViewMode] = useState<ArenaViewMode>('cinematic');
  const [stateMode, setStateMode] = useState<ArenaStateMode>('combat');
  const [inspectTarget, setInspectTarget] = useState<ArenaId | null>(null);

  const arenas =
    focusArena === 'all'
      ? ARENA_SPECS
      : ARENA_SPECS.filter((a) => a.id === focusArena);

  return (
    <section
      id="bs-boss-arenas-preview"
      className="rounded-xl border border-[#2A3744] bg-[#0B1016] p-4 space-y-4"
    >
      {/* Header + Global View / State Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-0.5 min-w-0">
          <h3 className="font-display text-sm sm:text-base font-bold text-[#F1F5F8] flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#A855F7]" aria-hidden="true" />
            <span>
              {lang === 'hi'
                ? 'तीनों बॉस युद्ध अखाड़ों का पूर्वावलोकन (63 × 64 × 63)'
                : 'Boss Fighting Arena Preview — All 3 Arenas (63 × 64 × 63)'}
            </span>
          </h3>
          <p className="text-[11px] text-[#94A3B8]">
            {lang === 'hi'
              ? 'हर अखाड़े में आपकी असली Minecraft स्किन (YOU) बॉस के सामने खड़ी होती है।'
              : 'Every arena places your real Minecraft skin (YOU) facing the boss — no fixed hero NPC.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Cinematic vs Top-down Tactical Toggle */}
          <div className="inline-flex rounded-lg border border-[#2A3744] bg-[#10161E] p-0.5">
            {(
              [
                { id: 'cinematic', en: 'Arena View', hi: 'दृश्य' },
                { id: 'topdown', en: 'Top-Down Map', hi: 'नक्शा' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setViewMode(opt.id)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                  viewMode === opt.id
                    ? 'bg-[#26323D] text-[#F8FAFC]'
                    : 'text-[#94A3B8] hover:text-[#E2E8F0]'
                }`}
              >
                {lang === 'hi' ? opt.hi : opt.en}
              </button>
            ))}
          </div>

          {/* Entry / Combat Telegraphs / Ending Toggle */}
          <div className="inline-flex rounded-lg border border-[#2A3744] bg-[#10161E] p-0.5">
            {(
              [
                { id: 'entry', en: 'Entry', hi: 'प्रवेश' },
                { id: 'combat', en: 'Attack Telegraphs', hi: 'हमले' },
                { id: 'ending', en: 'Ending', hi: 'समाप्ति' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStateMode(opt.id)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                  stateMode === opt.id
                    ? opt.id === 'combat'
                      ? 'bg-[#7C3AED] text-[#FAF5FF]'
                      : opt.id === 'ending'
                        ? 'bg-[#0284C7] text-[#F0F9FF]'
                        : 'bg-[#26323D] text-[#F8FAFC]'
                    : 'text-[#94A3B8] hover:text-[#E2E8F0]'
                }`}
              >
                {lang === 'hi' ? opt.hi : opt.en}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Arena Grid (3 clean cards side-by-side on wide screens, stacked on mobile) */}
      <div
        className={`grid gap-3.5 ${
          arenas.length === 1
            ? 'grid-cols-1'
            : 'grid-cols-1 lg:grid-cols-3'
        }`}
      >
        {arenas.map((arena) => (
          <div
            key={arena.id}
            className={`rounded-xl border overflow-hidden flex flex-col ${arena.borderClass} ${arena.bgClass}`}
          >
            {/* Card Header */}
            <div className="px-3.5 py-2.5 border-b border-white/10 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div
                  className="text-[10px] font-mono tracking-wide uppercase"
                  style={{ color: arena.accentHex }}
                >
                  Boss {arena.num} · {lang === 'hi' ? arena.dungeonHi : arena.dungeonEn} · {arena.size}
                </div>
                <div className="font-display text-sm font-bold text-[#F8FAFC] leading-tight">
                  {lang === 'hi' ? arena.bossHi : arena.bossEn} —{' '}
                  <span className="font-normal text-[#CBD5E1] text-xs">
                    {lang === 'hi' ? arena.subtitleHi : arena.subtitleEn}
                  </span>
                </div>
              </div>
            </div>

            {/* Live Arena Viewport */}
            <div className="h-[200px] sm:h-[214px] w-full bg-black border-b border-white/10">
              {arena.id === 'kaliya_naag' && (
                <KaliyaArenaSvg view={viewMode} state={stateMode} />
              )}
              {arena.id === 'raktabija' && (
                <RaktabijaArenaSvg view={viewMode} state={stateMode} />
              )}
              {arena.id === 'mahadev' && (
                <MahadevArenaSvg view={viewMode} state={stateMode} />
              )}
            </div>

            {/* Clean Mode Caption Strip (never covers arena labels or YOU marker) */}
            <div className="px-3 py-1.5 border-b border-white/10 bg-white/[0.03] text-[10px] font-mono text-[#E2E8F0] flex items-center gap-1.5">
              {stateMode === 'combat' ? (
                <Swords className="w-3 h-3 shrink-0" style={{ color: arena.accentHex }} aria-hidden="true" />
              ) : stateMode === 'ending' ? (
                <Sparkles className="w-3 h-3 shrink-0 text-[#FDE68A]" aria-hidden="true" />
              ) : (
                <Eye className="w-3 h-3 shrink-0 text-[#94A3B8]" aria-hidden="true" />
              )}
              <span className="truncate">
                {stateMode === 'combat'
                  ? lang === 'hi'
                    ? arena.combatLabelHi
                    : arena.combatLabelEn
                  : stateMode === 'ending'
                    ? lang === 'hi'
                      ? arena.endingLabelHi
                      : arena.endingLabelEn
                    : lang === 'hi'
                      ? 'प्रवेश स्थिति'
                      : 'Arena Entry'}
              </span>
            </div>

            {/* Palette Swatches + Key Landmarks */}
            <div className="p-3 space-y-2.5 flex-1 flex flex-col">
              <div className="grid grid-cols-2 gap-1.5">
                {arena.palette.map((sw) => (
                  <div
                    key={sw.labelEn}
                    className="flex items-center gap-1.5 text-[10px] text-[#CBD5E1]"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0 border border-white/20"
                      style={{ backgroundColor: sw.hex }}
                      aria-hidden="true"
                    />
                    <span className="truncate">
                      {lang === 'hi' ? sw.labelHi : sw.labelEn}
                    </span>
                  </div>
                ))}
              </div>

              <ul className="space-y-1 text-[10.5px] text-[#CBD5E1] leading-snug flex-1">
                {(lang === 'hi' ? arena.landmarksHi : arena.landmarksEn).map(
                  (lm, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <span
                        className="mt-1.5 w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: arena.accentHex }}
                        aria-hidden="true"
                      />
                      <span>{lm}</span>
                    </li>
                  )
                )}
              </ul>

              <button
                type="button"
                onClick={() => setInspectTarget(arena.id)}
                className="mt-auto w-full py-1.5 px-3 rounded-lg border border-white/20 bg-white/10 hover:bg-white/15 text-[11px] font-semibold text-[#F8FAFC] transition-colors cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {lang === 'hi'
                    ? `${arena.bossHi} — 3D एनीमेशन देखें`
                    : `Inspect ${arena.bossEn} (3D)`}
                </span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {inspectTarget && (
        <BossInspectModal
          initialTarget={inspectTarget}
          lang={lang}
          onClose={() => setInspectTarget(null)}
          onOpenFullPanel={onInspectBoss}
        />
      )}
    </section>
  );
};
