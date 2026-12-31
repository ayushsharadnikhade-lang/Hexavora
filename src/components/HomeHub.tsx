import { useState } from 'react';
import { ArrowLeftRight, ArrowUpRight, Box, Compass, FlaskConical, Lock, Paintbrush, Zap } from 'lucide-react';
import { DeviceTierSwitcher } from './DeviceTierSwitcher';
import { HexavoraLogo } from './HexavoraLogo';
import { PWAInstallButton } from './PWAInstallButton';

export type WorkspaceSection = 'building' | 'painting' | 'addons' | 'worlds' | 'development';

interface HomeHubProps {
  onSelectSection: (section: WorkspaceSection) => void;
  onSwitchEdition?: () => void;
  accessLabel: string | null;
  showGetApp: boolean;
}

const HOME_BG_SRC = '/assets/aistudio/1785593201553_061a711b.png';

const WORKSPACE_DOORS: {
  id: WorkspaceSection;
  index: string;
  title: string;
  summary: string;
  meta: string;
  accentHex: string;
  hoverBorder: string;
  hoverGlow: string;
  iconBg: string;
  Icon: typeof Box;
}[] = [
  {
    id: 'building',
    index: '01',
    title: 'Building',
    summary: 'Turn any image into a 3D structure, combine scenes, or forge Hex Bases.',
    meta: '3D voxelizer · Builder · .mcpack',
    accentHex: '#D8DEE6',
    hoverBorder: 'hover:border-[#D8DEE6]/55 focus-visible:border-[#D8DEE6]/70',
    hoverGlow: 'from-[#D8DEE6]/18 via-[#D8DEE6]/5 to-transparent',
    iconBg: 'bg-[#D8DEE6]/10 border-[#D8DEE6]/25 text-[#E8EDF3]',
    Icon: Box,
  },
  {
    id: 'painting',
    index: '02',
    title: 'Painting',
    summary: 'Create crisp custom wall paintings for vanilla slots or standalone frames.',
    meta: '26 kz.png slots · .mcpack',
    accentHex: '#E59A38',
    hoverBorder: 'hover:border-[#E59A38]/65 focus-visible:border-[#E59A38]/80',
    hoverGlow: 'from-[#E59A38]/22 via-[#E59A38]/6 to-transparent',
    iconBg: 'bg-[#E59A38]/12 border-[#E59A38]/30 text-[#F2AD4E]',
    Icon: Paintbrush,
  },
  {
    id: 'addons',
    index: '03',
    title: 'Addons & Mods',
    summary: 'Export Neon Arsenal guns, AllHarvest QoL tools, or custom MP3 jukebox discs.',
    meta: 'Guns · QoL · Discs',
    accentHex: '#00E8FF',
    hoverBorder: 'hover:border-[#00E8FF]/60 focus-visible:border-[#00E8FF]/80',
    hoverGlow: 'from-[#00E8FF]/20 via-[#00E8FF]/5 to-transparent',
    iconBg: 'bg-[#00E8FF]/10 border-[#00E8FF]/28 text-[#38F2FF]',
    Icon: Zap,
  },
  {
    id: 'worlds',
    index: '04',
    title: 'Custom Worlds',
    summary: 'Generate Easy to Hardcore survival worlds with peaks, structures, dungeons, and loot.',
    meta: '6 biomes · Dungeons · .mcpack',
    accentHex: '#22C55E',
    hoverBorder: 'hover:border-[#22C55E]/65 focus-visible:border-[#22C55E]/80',
    hoverGlow: 'from-[#22C55E]/22 via-[#22C55E]/6 to-transparent',
    iconBg: 'bg-[#22C55E]/12 border-[#22C55E]/30 text-[#4ADE80]',
    Icon: Compass,
  },
  {
    id: 'development',
    index: '05',
    title: 'Under Development',
    summary: 'Protected preview lab for the 7 Chakras Mythic add-on and upcoming boss trials.',
    meta: 'Key Required · 7 Chakras',
    accentHex: '#A855F7',
    hoverBorder: 'hover:border-[#A855F7]/65 focus-visible:border-[#A855F7]/80',
    hoverGlow: 'from-[#A855F7]/22 via-[#A855F7]/6 to-transparent',
    iconBg: 'bg-[#A855F7]/12 border-[#A855F7]/30 text-[#C084FC]',
    Icon: FlaskConical,
  },
];

export function HomeHub({
  onSelectSection,
  onSwitchEdition,
  accessLabel,
  showGetApp,
}: HomeHubProps) {
  const [hoveredId, setHoveredId] = useState<WorkspaceSection | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  const activeAmbient =
    hoveredId === 'development'
      ? 'rgba(168, 85, 247, 0.14)'
      : hoveredId === 'worlds'
        ? 'rgba(34, 197, 94, 0.14)'
        : hoveredId === 'addons'
          ? 'rgba(0, 232, 255, 0.12)'
          : hoveredId === 'painting'
            ? 'rgba(229, 154, 56, 0.14)'
            : hoveredId === 'building'
              ? 'rgba(216, 222, 230, 0.10)'
              : 'rgba(229, 154, 56, 0.06)';

  return (
    <div className="bs-home-hub relative min-h-[100dvh] w-full flex flex-col justify-between overflow-x-hidden bg-[#060608] text-[#F4F5F7]">
      {/* Full-bleed user emblem backdrop with measured vignette scrims */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 70% 55% at 50% 42%, #1C1917 0%, #09090B 62%, #050507 100%)',
          }}
        />
        {!imgFailed && (
          <img
            src={HOME_BG_SRC}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="absolute inset-x-0 top-10 h-[52svh] w-full object-cover object-center sm:inset-0 sm:top-0 sm:h-full sm:object-[50%_32%] scale-[1.01] select-none transition-transform duration-700 ease-out"
            style={{
              filter: 'contrast(1.06) brightness(0.94)',
              transform: hoveredId ? 'scale(1.025)' : 'scale(1.01)',
            }}
          />
        )}

        {/* Dynamic soft aura reacting subtly to whichever workspace door is hovered */}
        <div
          className="absolute inset-0 transition-opacity duration-500"
          style={{
            background: `radial-gradient(ellipse 52% 42% at 50% 78%, ${activeAmbient} 0%, transparent 72%)`,
          }}
        />

        {/* Top header readability scrim */}
        <div
          className="absolute inset-x-0 top-0 h-32"
          style={{
            background:
              'linear-gradient(to bottom, rgba(5, 5, 7, 0.82) 0%, rgba(5, 5, 7, 0.35) 55%, rgba(5, 5, 7, 0) 100%)',
          }}
        />

        {/* Mobile seamless blend directly below the upper eagle hero band */}
        <div
          className="absolute inset-x-0 top-[36svh] bottom-0 sm:hidden"
          style={{
            background:
              'linear-gradient(to bottom, rgba(6, 6, 8, 0) 0%, rgba(6, 6, 8, 0.72) 22%, rgba(6, 6, 8, 0.98) 42%, #060608 100%)',
          }}
        />

        {/* Deep lower scrim so typography & 3 workspace doors sit with crisp WCAG AA contrast while keeping the eagle crest & wings unobstructed */}
        <div
          className="hidden sm:block absolute inset-x-0 bottom-0 h-[62%]"
          style={{
            background:
              'linear-gradient(to top, rgba(5, 5, 7, 0.96) 0%, rgba(5, 5, 7, 0.78) 42%, rgba(5, 5, 7, 0.24) 76%, rgba(5, 5, 7, 0) 100%)',
          }}
        />

        {/* Edge vignette (also cleanly fades out the faint bottom-right corner mark) */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 96% 94%, rgba(4, 4, 6, 0.98) 0%, rgba(4, 4, 6, 0.9) 12%, rgba(4, 4, 6, 0) 28%), radial-gradient(ellipse 88% 82% at 50% 38%, rgba(0, 0, 0, 0) 48%, rgba(4, 4, 6, 0.78) 100%)',
          }}
        />
      </div>

      {/* Minimal transparent top bar (Brand + quiet utility controls) */}
      <header className="relative z-10 h-16 px-5 sm:px-8 lg:px-12 flex items-center justify-between gap-6">
        <span className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-[#F4F5F7] whitespace-nowrap shrink-0">
          <HexavoraLogo className="w-7 h-7" />
          <span>Hexavora</span>
        </span>

        <div className="flex items-center gap-2 shrink-0">
          {onSwitchEdition && (
            <button
              type="button"
              onClick={onSwitchEdition}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[#12181E]/85 border border-[#2A3744] text-[#DCE6EF] hover:border-[#22C55E]/70 hover:text-[#4ADE80] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Switch Edition</span>
              <span className="sm:hidden">Edition</span>
            </button>
          )}
          <DeviceTierSwitcher />
          {showGetApp && <PWAInstallButton />}
        </div>
      </header>

      {/* Center spacer so the eagle head & metallic/copper wings remain the commanding hero anchor */}
      <main className="relative z-10 flex-1 flex flex-col justify-end px-4 sm:px-8 lg:px-10 pb-6 sm:pb-10 pt-[27svh] sm:pt-40 lg:pt-48">
        <div className="w-full max-w-[1280px] mx-auto space-y-5 sm:space-y-8">
          {/* Editorial title lockup anchored cleanly over the lower chest scrim */}
          <div className="relative isolate text-center max-w-2xl mx-auto space-y-2 sm:space-y-2.5 py-1.5 sm:py-2">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-x-10 -inset-y-8 -z-10"
              style={{
                background:
                  'radial-gradient(ellipse 68% 66% at 50% 56%, rgba(5, 5, 7, 0.72) 0%, rgba(5, 5, 7, 0.42) 48%, rgba(5, 5, 7, 0) 78%)',
              }}
            />
            <h1
              className="font-display font-bold tracking-[-0.03em] text-[#F8FAFC] leading-[1.03]"
              style={{
                fontSize: 'clamp(2.2rem, 5.2vw, 4.25rem)',
                textWrap: 'balance',
                textShadow: '0 6px 28px rgba(0, 0, 0, 0.85), 0 2px 10px rgba(0, 0, 0, 0.7)',
              }}
            >
              Forge Your World
            </h1>
            <p
              className="text-[13px] sm:text-base text-[#E2E8F0] leading-relaxed max-w-2xl mx-auto"
              style={{ textShadow: '0 2px 14px rgba(0, 0, 0, 0.95), 0 1px 4px rgba(0, 0, 0, 0.85)' }}
            >
              Pick a studio to build 3D structures, craft custom paintings, export neon add-ons, or
              generate survival worlds with dungeons for Minecraft Bedrock.
            </p>
          </div>

          {/* The 5 Workspace Doors */}
          <div
            role="navigation"
            aria-label="Choose a Hexavora studio"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 sm:gap-3.5"
          >
            {WORKSPACE_DOORS.map((door) => {
              const Icon = door.Icon;
              const isHovered = hoveredId === door.id;
              return (
                <button
                  key={door.id}
                  type="button"
                  onClick={() => onSelectSection(door.id)}
                  onMouseEnter={() => setHoveredId(door.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onFocus={() => setHoveredId(door.id)}
                  onBlur={() => setHoveredId(null)}
                  className={`group relative text-left flex flex-col justify-between gap-2.5 sm:gap-4 p-4 sm:p-6 rounded-xl border border-white/14 bg-[#0B0C10]/76 backdrop-blur-md transition-all duration-200 ease-out cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40 hover:-translate-y-0.5 hover:bg-[#101218]/84 ${door.hoverBorder}`}
                >
                  {/* Subtle top hairline shimmer tied to door accent */}
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-x-0 top-0 h-[1px] rounded-t-xl bg-gradient-to-r from-transparent via-current to-transparent transition-opacity duration-200 ${
                      isHovered ? 'opacity-90' : 'opacity-25'
                    }`}
                    style={{ color: door.accentHex }}
                  />
                  {/* Soft internal radial hover wash */}
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-0 rounded-xl bg-gradient-to-b ${door.hoverGlow} transition-opacity duration-200 ${
                      isHovered ? 'opacity-100' : 'opacity-0'
                    }`}
                  />

                  <div className="relative flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${door.iconBg}`}
                      >
                        <Icon className="w-5 h-5" aria-hidden="true" />
                      </span>
                      <span className="font-mono text-xs tabular-nums text-[#94A3B8]">
                        {door.index}
                      </span>
                    </div>
                    <ArrowUpRight
                      className="w-4 h-4 text-[#94A3B8] transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      style={isHovered ? { color: door.accentHex } : undefined}
                      aria-hidden="true"
                    />
                  </div>

                  <div className="relative space-y-1.5">
                    <h2 className="font-display text-lg sm:text-xl font-semibold text-[#F8FAFC] tracking-tight">
                      {door.title}
                    </h2>
                    <p className="text-xs sm:text-[13.5px] text-[#B8C4D4] leading-relaxed">
                      {door.summary}
                    </p>
                  </div>

                  <div className="relative pt-3 border-t border-white/10 text-[11px] font-mono text-[#94A3B8] tracking-wide flex items-center gap-1.5">
                    {door.id === 'development' && !accessLabel && (
                      <Lock className="w-3 h-3 text-[#C084FC] shrink-0" aria-hidden="true" />
                    )}
                    <span className="truncate">
                      {door.id === 'development' && accessLabel
                        ? `${accessLabel} · 7 Chakras`
                        : door.meta}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
}
