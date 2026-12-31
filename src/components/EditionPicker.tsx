import { ArrowUpRight, Monitor, Smartphone } from 'lucide-react';
import { HexavoraLogo } from './HexavoraLogo';
import { PWAInstallButton } from './PWAInstallButton';

export type AppEdition = 'bedrock' | 'java';

interface EditionPickerProps {
  onSelectEdition: (edition: AppEdition) => void;
  accessLabel?: string | null;
  showGetApp?: boolean;
}

const HOME_BG_SRC = '/assets/aistudio/1785593201553_061a711b.png';

export function EditionPicker({
  onSelectEdition,
  accessLabel,
  showGetApp = true,
}: EditionPickerProps) {
  return (
    <div className="relative min-h-[100dvh] w-full flex flex-col justify-between overflow-x-hidden bg-[#060608] text-[#F4F5F7]">
      {/* Subtle radial atmosphere matching Hexavora */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 65% 50% at 50% 42%, #14191F 0%, #090B0E 65%, #050507 100%)',
          }}
        />
        <img
          src={HOME_BG_SRC}
          alt=""
          className="absolute inset-0 w-full h-full object-cover opacity-[0.14] mix-blend-screen"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(6,6,8,0.82) 0%, rgba(6,6,8,0.45) 45%, rgba(6,6,8,0.92) 100%)',
          }}
        />
      </div>

      {/* Top Bar */}
      <header className="relative z-10 px-5 sm:px-8 py-5 flex items-center justify-between gap-4">
        <div className="inline-flex items-center gap-2.5">
          <HexavoraLogo className="w-8 h-8" />
          <span className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#F1F5F8]">
            Hexavora
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          {accessLabel && (
            <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-medium bg-[#12181E] border border-[#232E38] text-[#C6D4E0]">
              {accessLabel}
            </span>
          )}
          {showGetApp && <PWAInstallButton />}
        </div>
      </header>

      {/* Main Two-Edition Selector */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-5 sm:px-8 py-8 sm:py-12">
        <div className="w-full max-w-4xl">
          <div className="text-center mb-8 sm:mb-10">
            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#F4F5F7]">
              Choose Your Edition
            </h1>
            <p className="text-sm sm:text-base text-[#97A8B8] mt-3 max-w-xl mx-auto">
              Bedrock and Java Edition workspaces are completely separate—every structure, terrain, painting pack, and addon exports in its native format.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
            {/* BEDROCK EDITION */}
            <button
              type="button"
              onClick={() => onSelectEdition('bedrock')}
              className="group relative flex flex-col text-left p-6 sm:p-8 rounded-2xl bg-[#0E1318]/90 border border-[#232E38] hover:border-[#E59A38]/75 focus-visible:border-[#E59A38] focus-visible:outline-none transition-all duration-200 cursor-pointer overflow-hidden shadow-2xl"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#E59A38]/16 via-transparent to-transparent opacity-60 group-hover:opacity-100 transition-opacity"
              />
              <div className="relative z-10 flex items-center justify-between gap-3 mb-5">
                <div className="w-12 h-12 rounded-xl bg-[#E59A38]/14 border border-[#E59A38]/35 flex items-center justify-center text-[#F2AD4E]">
                  <Smartphone className="w-6 h-6" aria-hidden="true" />
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#F2AD4E]">
                  Enter Bedrock
                  <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                </span>
              </div>

              <div className="relative z-10 space-y-2 flex-1">
                <h2 className="font-display text-2xl sm:text-[26px] font-bold tracking-tight text-[#F4F5F7]">
                  Bedrock Edition
                </h2>
                <p className="text-xs sm:text-sm text-[#A5B4C2] leading-relaxed">
                  For Android (MCPE), iOS, Windows Bedrock, Consoles &amp; Crafting and Building.
                </p>
              </div>

              <div className="relative z-10 mt-6 pt-4 border-t border-[#1F2933] space-y-1.5 text-xs text-[#C6D4E0]">
                <p>• 3D Structures, Hex Bases &amp; Multi-Photo Builder</p>
                <p>• 7-Style 3D Terrain Builder</p>
                <p>• 26-Slot Paintings (kz.png atlas)</p>
                <p>• Neon Arsenal, AllHarvest, Music &amp; Custom Worlds</p>
                <p className="pt-2 font-mono text-[11px] text-[#F2AD4E]">
                  Exports: .mcpack · .mcaddon · .mcstructure
                </p>
              </div>
            </button>

            {/* JAVA EDITION */}
            <button
              type="button"
              onClick={() => onSelectEdition('java')}
              className="group relative flex flex-col text-left p-6 sm:p-8 rounded-2xl bg-[#0E1318]/90 border border-[#232E38] hover:border-[#22C55E]/75 focus-visible:border-[#22C55E] focus-visible:outline-none transition-all duration-200 cursor-pointer overflow-hidden shadow-2xl"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#22C55E]/16 via-transparent to-transparent opacity-60 group-hover:opacity-100 transition-opacity"
              />
              <div className="relative z-10 flex items-center justify-between gap-3 mb-5">
                <div className="w-12 h-12 rounded-xl bg-[#22C55E]/14 border border-[#22C55E]/35 flex items-center justify-center text-[#4ADE80]">
                  <Monitor className="w-6 h-6" aria-hidden="true" />
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#4ADE80]">
                  Enter Java
                  <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                </span>
              </div>

              <div className="relative z-10 space-y-2 flex-1">
                <h2 className="font-display text-2xl sm:text-[26px] font-bold tracking-tight text-[#F4F5F7]">
                  Java Edition
                </h2>
                <p className="text-xs sm:text-sm text-[#A5B4C2] leading-relaxed">
                  For Windows, macOS &amp; Linux PC — native datapacks and resource packs (1.20.4 – 1.21.4).
                </p>
              </div>

              <div className="relative z-10 mt-6 pt-4 border-t border-[#1F2933] space-y-1.5 text-xs text-[#C6D4E0]">
                <p>• 3D Structures Datapack (Java block IDs)</p>
                <p>• 7-Style 3D Terrain Datapack</p>
                <p>• 26-Slot Paintings Resource Pack (individual PNGs)</p>
                <p>• Vanilla Addon Datapacks (QoL, Weapons, Skybase, Arena)</p>
                <p className="pt-2 font-mono text-[11px] text-[#4ADE80]">
                  Exports: .zip datapacks · resource packs · .mcfunction
                </p>
              </div>
            </button>
          </div>
        </div>
      </main>

      <footer className="relative z-10 px-5 sm:px-8 py-4 text-center text-xs text-[#6F8294]">
        You can switch between Bedrock and Java Edition at any time from the top bar.
      </footer>
    </div>
  );
}
