import { useState } from 'react';
import { Check, Copy, Crosshair, Download, Layers } from 'lucide-react';
import {
  getHexBaseStats,
  HEX_BASE_LOCKED_SPEC,
  HEX_STRUCTURES,
  type BuiltHexBasePack,
  type HexBaseConfig,
  type HexStructureId,
} from '../mc/hexbase';
import { HexBaseViewport3D, type HexCameraTarget } from './HexBaseViewport3D';
import type { LightingPreset } from './VoxelViewport3D';

interface HexBasePanelProps {
  config: HexBaseConfig;
  onChangeConfig: (next: HexBaseConfig) => void;
  builtPack: BuiltHexBasePack | null;
  building: boolean;
  onDownloadPack: () => void;
}

export function HexBasePanel({
  config,
  onChangeConfig,
  builtPack,
  building,
  onDownloadPack,
}: HexBasePanelProps) {
  const [lighting, setLighting] = useState<LightingPreset>('night');
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');
  const [showQuadrants, setShowQuadrants] = useState(false);
  const [focusTarget, setFocusTarget] = useState<{ target: HexCameraTarget; seq: number }>({
    target: 'iso',
    seq: 0,
  });
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  const stats = getHexBaseStats(config);

  const copyCommand = (key: string, cmd: string) => {
    navigator.clipboard?.writeText(cmd).catch(() => {});
    setCopiedCmd(key);
    window.setTimeout(() => setCopiedCmd(null), 1500);
  };

  const toggleStructure = (id: HexStructureId) => {
    onChangeConfig({
      ...config,
      enabledStructures: {
        ...config.enabledStructures,
        [id]: !config.enabledStructures[id],
      },
    });
  };

  const jumpTo = (target: HexCameraTarget) => {
    setViewMode('3d');
    setFocusTarget((prev) => ({ target, seq: prev.seq + 1 }));
  };

  const quickCommands = [
    {
      key: 'full',
      label: 'Full 3-tier mega-base (auto-builds in ~17s)',
      cmd: '/function hexbase_final',
      primary: true,
    },
    {
      key: 'core',
      label: 'Structures + 36 planters from Inner Core (Y+13)',
      cmd: '/function hexstructures_core',
      primary: false,
    },
    {
      key: 'only',
      label: 'Structures + 36 planters at Y+0 (~11s)',
      cmd: '/function hexstructures',
      primary: false,
    },
    {
      key: 'clean',
      label: 'Emergency remove ticking areas & anchor',
      cmd: '/function hexbase_cleanup',
      primary: false,
    },
  ];

  return (
    <div className="flex-1 flex flex-col-reverse lg:flex-row min-h-0">
      {/* Left Inspector Rail */}
      <aside
        aria-label="Hex Base builder settings"
        className="w-full lg:w-[348px] shrink-0 bg-[#12181E] lg:border-r border-t lg:border-t-0 border-[#232E38] lg:overflow-y-auto pb-20 lg:pb-0"
      >
        <div className="divide-y divide-[#1F2933]">
          {/* Header & Locked Dimensions */}
          <section className="p-4 sm:p-5 space-y-3">
            <div>
              <h1 className="font-display text-base font-semibold text-[#F1F5F8]">
                3-Tier Hexagonal Mega-Base
              </h1>
              <p className="text-xs text-[#97A8B8] mt-0.5 leading-relaxed">
                Centered at <span className="font-mono text-[#E59A38]">X=0, Z=0</span> for MCPE Android
                (Bedrock 1.20+). Runs automatically via{' '}
                <span className="font-mono text-[#F1F5F8]">tick.json</span> with 4-wave quadrant
                loading and zero <span className="font-mono text-[#F1F5F8]">hollow</span> fills.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-1.5 text-[11px]">
              <div className="rounded-md bg-[#0E1318] border border-[#232E38] px-2 py-1.5">
                <div className="text-[#8FA2B5]">Outer</div>
                <div className="font-mono font-semibold text-[#F1F5F8]">
                  {HEX_BASE_LOCKED_SPEC.outerSide} · Y-1
                </div>
              </div>
              <div className="rounded-md bg-[#0E1318] border border-[#232E38] px-2 py-1.5">
                <div className="text-[#8FA2B5]">Middle</div>
                <div className="font-mono font-semibold text-[#F1F5F8]">
                  {HEX_BASE_LOCKED_SPEC.middleSide} · Y+6
                </div>
              </div>
              <div className="rounded-md bg-[#1A2618] border border-[#32512D] px-2 py-1.5">
                <div className="text-[#8FCB7A]">Core</div>
                <div className="font-mono font-semibold text-[#D6F0C9]">
                  {HEX_BASE_LOCKED_SPEC.innerSide} · Y+13
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-mono text-[#8FA2B5] tabular-nums">
              <span>{stats.footprint} footprint</span>
              <span>· {stats.planterCount} planters</span>
              <span>· {stats.bridgeCount} bridges</span>
              <span>· {stats.waterfallCount} waterfalls</span>
            </div>
          </section>

          {/* Terrain & Water Modules */}
          <section className="p-4 sm:p-5 space-y-2.5">
            <h2 className="font-display text-sm font-semibold text-[#F1F5F8]">
              Base tiers &amp; features
            </h2>
            {(
              [
                ['includeCliffUnderside', '16-deep tapered cliff underside'],
                ['includeWallsAndTowers', 'Outer walls & 6 corner watchtowers'],
                ['includeCanalsAndWaterfalls', 'Glowing canals & 24 waterfalls'],
                ['includeBridges', '12 stepped radial bridges'],
                ['includePlanters', '36 planters on Middle ring (s=185)'],
              ] as const
            ).map(([key, label]) => (
              <label
                key={key}
                className="flex items-center gap-2.5 text-xs text-[#C8D4E0] cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={config[key]}
                  onChange={(e) => onChangeConfig({ ...config, [key]: e.target.checked })}
                  className="w-4 h-4 accent-[#E59A38] rounded"
                />
                <span>{label}</span>
              </label>
            ))}

            <label className="flex items-center gap-2.5 text-xs text-[#C8D4E0] pt-1 cursor-pointer">
              <input
                type="checkbox"
                checked={showQuadrants}
                onChange={(e) => setShowQuadrants(e.target.checked)}
                className="w-4 h-4 accent-[#E59A38] rounded"
              />
              <span className="inline-flex items-center gap-1">
                <Layers className="w-3.5 h-3.5 text-[#E59A38]" aria-hidden="true" />
                Show 4-wave quadrant grid (NW→SE)
              </span>
            </label>
          </section>

          {/* 6 Phase-1 Special Structures (Outer Ring, s=230) */}
          <section className="p-4 sm:p-5 space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-[#F1F5F8]">
                Outer ring structures (s=230)
              </h2>
              <span className="text-[11px] font-mono text-[#8FA2B5]">
                {stats.enabledStructureCount}/6
              </span>
            </div>

            <div className="space-y-1.5">
              {HEX_STRUCTURES.map((spec) => {
                const enabled = config.enabledStructures[spec.id];
                return (
                  <div
                    key={spec.id}
                    className={`flex items-center justify-between gap-2 p-2 rounded-lg border transition-colors ${
                      enabled
                        ? 'border-[#232E38] bg-[#0E1318]'
                        : 'border-[#1C252E] bg-[#0B0F13] opacity-55'
                    }`}
                  >
                    <label className="flex items-center gap-2 min-w-0 flex-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={enabled}
                        onChange={() => toggleStructure(spec.id)}
                        className="w-3.5 h-3.5 accent-[#E59A38] rounded shrink-0"
                      />
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: spec.accentHex }}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-[#F1F5F8] truncate">
                          {spec.name}
                        </div>
                        <div className="text-[10px] font-mono text-[#8FA2B5] leading-snug">
                          <span>{spec.locationLabel}</span>
                          <span className="block text-[#E59A38] font-medium">
                            /function {spec.functionName}
                          </span>
                        </div>
                      </div>
                    </label>
                    <button
                      type="button"
                      disabled={!enabled}
                      onClick={() => jumpTo(spec.id)}
                      title={`Focus camera on ${spec.name}`}
                      aria-label={`Focus camera on ${spec.name}`}
                      className="p-1.5 text-[#8FA2B5] hover:text-[#F1F5F8] hover:bg-[#1E2832] rounded disabled:opacity-40 cursor-pointer shrink-0"
                    >
                      <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Pack Details & Export */}
          <section className="p-4 sm:p-5 space-y-3">
            <div>
              <label htmlFor="hexbase-name" className="block text-xs font-medium text-[#97A8B8] mb-1">
                Pack name
              </label>
              <input
                id="hexbase-name"
                type="text"
                value={config.name}
                onChange={(e) => onChangeConfig({ ...config, name: e.target.value })}
                className="w-full px-2.5 py-1.5 text-xs bg-[#0E1318] border border-[#232E38] rounded-md text-[#F1F5F8] focus:outline-none focus:ring-2 focus:ring-[#E59A38]/40 focus:border-[#E59A38]"
              />
            </div>

            <div className="text-[11px] text-[#A9BACB] bg-[#0E1318] border border-[#232E38] rounded-lg px-3 py-2 leading-relaxed">
              <strong className="text-[#3FB984]">Bedrock safety:</strong> {stats.ticking.totalAreas}{' '}
              quadrant areas (max {stats.ticking.maxActivePerWave} active/wave, ≤
              {stats.ticking.maxChunksPerArea} chunks each) auto-scheduled via{' '}
              <span className="font-mono text-[#F1F5F8]">tick.json</span> with a 45-tick wait per
              wave and automatic cleanup.
            </div>

            <button
              type="button"
              disabled={building}
              onClick={onDownloadPack}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#141008] bg-[#E59A38] rounded-lg hover:bg-[#F2AD4E] disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              {building ? 'Building .mcpack...' : 'Download HexBase .mcpack'}
            </button>
          </section>

          {/* Ready-to-copy MCPE Commands */}
          <section className="p-4 sm:p-5 space-y-2.5">
            <h2 className="font-display text-sm font-semibold text-[#F1F5F8]">
              In-game commands
            </h2>
            <p className="text-[11px] text-[#97A8B8] leading-relaxed">
              Remove any older HexBase pack first, re-import this{' '}
              <span className="font-mono text-[#F1F5F8]">.mcpack</span>, turn on Cheats, and run{' '}
              <strong className="text-[#F1F5F8]">one command</strong>. An invisible gold-block
              anchor builds all 4 quadrants automatically via{' '}
              <span className="font-mono text-[#F1F5F8]">tick.json</span> (45-tick wait per wave,
              max 4 active areas, no manual waiting):
            </p>
            <div className="space-y-1.5">
              {quickCommands.map((item) => (
                <div
                  key={item.key}
                  className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-md border ${
                    item.primary
                      ? 'bg-[#19150E] border-[#E59A38]/50'
                      : 'bg-[#0E1318] border-[#232E38]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-[10px] text-[#8FA2B5]">{item.label}</div>
                    <code
                      className={`block font-mono text-[11px] truncate ${
                        item.primary ? 'text-[#F2AD4E] font-semibold' : 'text-[#F1F5F8]'
                      }`}
                    >
                      {item.cmd}
                    </code>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyCommand(item.key, item.cmd)}
                    aria-label={`Copy ${item.label}`}
                    className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded shrink-0 cursor-pointer border ${
                      item.primary
                        ? 'text-[#F2AD4E] bg-[#241C10] border-[#E59A38]/50 hover:bg-[#2F2415]'
                        : 'text-[#C8D4E0] bg-[#171F27] border-[#2A3744] hover:bg-[#222D38] hover:text-white'
                    }`}
                  >
                    {copiedCmd === item.key ? (
                      <Check className="w-3 h-3 text-[#3FB984]" aria-hidden="true" />
                    ) : (
                      <Copy className="w-3 h-3" aria-hidden="true" />
                    )}
                    {copiedCmd === item.key ? 'Copied' : 'Copy'}
                  </button>
                </div>
              ))}
            </div>

            <p className="text-[11px] text-[#8FA2B5] leading-relaxed">
              Need a single building fast? Each{' '}
              <span className="font-mono text-[#E59A38]">/function build_*</span> command above
              spawns right in front of you (14 blocks ahead) with no wait.
            </p>

            {builtPack && (
              <div className="pt-1 text-[11px] font-mono text-[#7D8F9F] tabular-nums">
                Ready: {builtPack.filename} · {builtPack.totalCommands.toLocaleString()} commands ·{' '}
                {builtPack.fileList.length} files
              </div>
            )}
          </section>
        </div>
      </aside>

      {/* Interactive 3D / 2D Radar Viewport */}
      <main className="shrink-0 w-full min-w-0 h-[380px] sm:h-[480px] lg:flex-1 lg:h-full relative">
        <HexBaseViewport3D
          config={config}
          lighting={lighting}
          onChangeLighting={setLighting}
          focusTarget={focusTarget}
          showQuadrants={showQuadrants}
          viewMode={viewMode}
          onChangeViewMode={setViewMode}
        />
      </main>
    </div>
  );
}
