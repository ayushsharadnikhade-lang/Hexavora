import { useMemo, useState } from 'react';
import {
  Compass,
  Download,
  Flame,
  Image as ImageIcon,
  Layers,
  Moon,
  Palette,
  RotateCcw,
  Shield,
  Sun,
  Sunset,
} from 'lucide-react';
import {
  buildHexCitadel,
  CITADEL_SPECS,
  DEFAULT_CITADEL_PARAMS,
  SPLICER_THEMES,
  type BuiltCitadel,
  type CitadelBlueprintParams,
  type CitadelDensity,
  type CitadelId,
  type SplicerThemeId,
} from '../mc/hexCitadels';
import {
  HexShowcaseViewport3D,
  type ShowcaseLighting,
} from './HexShowcaseViewport3D';

import clockworkImg from '../assets/images/citadel_clockwork_forge_1797868140309.jpg';
import amethystImg from '../assets/images/citadel_void_amethyst_1797868139898.jpg';
import biodomeImg from '../assets/images/citadel_biodome_solarium_1797868140359.jpg';
import abyssalImg from '../assets/images/citadel_abyssal_station_1797868142102.jpg';
import magmaImg from '../assets/images/citadel_magma_aegis_1797868141019.jpg';
import skyreachImg from '../assets/images/citadel_skyreach_cloud_1797868141127.jpg';

const CITADEL_IMAGES: Record<CitadelId, string> = {
  clockwork: clockworkImg,
  amethyst: amethystImg,
  biodome: biodomeImg,
  abyssal: abyssalImg,
  magma: magmaImg,
  skyreach: skyreachImg,
};

type ShowcaseModeTab = 'blueprint' | 'explode' | 'simulate' | 'splicer';

interface HexShowcasePanelProps {
  onExportCitadel: (citadel: BuiltCitadel) => void;
  exporting?: boolean;
}

export function HexShowcasePanel({
  onExportCitadel,
  exporting = false,
}: HexShowcasePanelProps) {
  const [selectedId, setSelectedId] = useState<CitadelId>('clockwork');
  const [splicerId, setSplicerId] = useState<SplicerThemeId>('native');
  const [params, setParams] = useState<CitadelBlueprintParams>(DEFAULT_CITADEL_PARAMS);
  const [modeTab, setModeTab] = useState<ShowcaseModeTab>('blueprint');
  const [explodeAmount, setExplodeAmount] = useState<number>(0);
  const [lighting, setLighting] = useState<ShowcaseLighting>('sunset');
  const [showHeatmap, setShowHeatmap] = useState<boolean>(false);
  const [showSiegeLines, setShowSiegeLines] = useState<boolean>(false);
  const [showConceptArt, setShowConceptArt] = useState<boolean>(false);

  const citadel = useMemo(
    () => buildHexCitadel(selectedId, splicerId, params),
    [selectedId, splicerId, params]
  );

  const handleSelectCitadel = (id: CitadelId) => {
    setSelectedId(id);
    const spec = CITADEL_SPECS.find((s) => s.id === id);
    if (spec) {
      setLighting(spec.defaultTime);
    }
  };

  const handleSelectMode = (next: ShowcaseModeTab) => {
    setModeTab(next);
    setShowConceptArt(false);
    if (next === 'explode' && explodeAmount === 0) {
      setExplodeAmount(0.55);
    }
  };

  return (
    <div className="flex-1 flex flex-col-reverse lg:flex-row min-h-0">
      {/* Left Inspector & Concept Gallery Rail */}
      <aside
        aria-label="Hexagonal citadel showcase controls"
        className="w-full lg:w-[376px] shrink-0 bg-[#12181E] lg:border-r border-t lg:border-t-0 border-[#232E38] lg:overflow-y-auto pb-20 lg:pb-0"
      >
        <div className="divide-y divide-[#1F2933]">
          {/* 1. 6 Citadel Concept Gallery Cards */}
          <section className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-[#F1F5F8]">
                6 Citadel Concepts
              </h2>
              <button
                type="button"
                onClick={() => setShowConceptArt((v) => !v)}
                className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-1 rounded border transition-colors cursor-pointer ${
                  showConceptArt
                    ? 'bg-[#E59A38]/20 border-[#E59A38]/60 text-[#F2AD4E]'
                    : 'bg-[#0E1318] border-[#26323D] text-[#97A8B8] hover:text-[#F1F5F8]'
                }`}
              >
                <ImageIcon className="w-3 h-3" aria-hidden="true" />
                {showConceptArt ? '3D View' : 'Full Art'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {CITADEL_SPECS.map((spec) => {
                const active = spec.id === selectedId;
                return (
                  <button
                    key={spec.id}
                    type="button"
                    onClick={() => handleSelectCitadel(spec.id)}
                    aria-pressed={active}
                    className={`group text-left rounded-lg overflow-hidden border transition-all cursor-pointer ${
                      active
                        ? 'border-[#E59A38] ring-1 ring-[#E59A38]/40 bg-[#19222B]'
                        : 'border-[#232E38] bg-[#0E1318] hover:border-[#3A4A5A]'
                    }`}
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#090D12]">
                      <img
                        src={CITADEL_IMAGES[spec.id]}
                        alt={spec.name}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-[#0B0F14]/85 text-[10px] font-mono font-bold text-[#F2AD4E]">
                        {spec.code}
                      </span>
                    </div>
                    <div className="p-2">
                      <div className="text-[11px] font-semibold text-[#F1F5F8] leading-tight truncate">
                        {spec.shortName}
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-1">
                        <span className="text-[10px] text-[#8C9FB0] truncate">
                          {spec.category.split('·')[0].trim()}
                        </span>
                        <span className="flex items-center gap-0.5 shrink-0">
                          {spec.swatches.map((hex) => (
                            <span
                              key={hex}
                              className="w-2 h-2 rounded-full border border-black/30"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="p-2.5 rounded-lg bg-[#0E1318] border border-[#232E38] space-y-1">
              <div className="text-xs font-semibold text-[#F1F5F8]">
                {citadel.spec.name}
              </div>
              <p className="text-[11px] text-[#8C9FB0] leading-relaxed">
                {citadel.spec.highlight}
              </p>
            </div>
          </section>

          {/* 2. Dynamic Feature Mode Tabs */}
          <section className="p-4 space-y-4">
            <div
              role="tablist"
              aria-label="Dynamic showcase modes"
              className="grid grid-cols-4 gap-1 p-1 rounded-lg bg-[#0E1318] border border-[#232E38]"
            >
              {(
                [
                  ['blueprint', 'Blueprint', Compass],
                  ['explode', 'Explode', Layers],
                  ['simulate', 'Simulate', Shield],
                  ['splicer', 'Splicer', Palette],
                ] as const
              ).map(([id, label, Icon]) => {
                const active = modeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleSelectMode(id)}
                    className={`flex flex-col items-center gap-1 py-1.5 px-1 rounded-md text-[10px] font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1E2A36] text-[#F2AD4E]'
                        : 'text-[#8C9FB0] hover:text-[#F1F5F8]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            {/* Mode 1: AI Architect Blueprint */}
            {modeTab === 'blueprint' && (
              <div className="space-y-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#F1F5F8]">
                    Hex-Ring Blueprint
                  </span>
                  <button
                    type="button"
                    onClick={() => setParams(DEFAULT_CITADEL_PARAMS)}
                    className="inline-flex items-center gap-1 text-[11px] text-[#8C9FB0] hover:text-[#F1F5F8] cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" aria-hidden="true" />
                    Reset
                  </button>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <label htmlFor="citadel-ring-scale" className="text-[#97A8B8]">
                      Hex-ring expansion
                    </label>
                    <span className="font-mono text-[#F1F5F8] tabular-nums">
                      {Math.round(params.ringScale * 100)}%
                    </span>
                  </div>
                  <input
                    id="citadel-ring-scale"
                    type="range"
                    min={0.85}
                    max={1.25}
                    step={0.05}
                    value={params.ringScale}
                    onChange={(e) =>
                      setParams((p) => ({ ...p, ringScale: Number(e.target.value) }))
                    }
                    className="studio-slider w-full"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <label htmlFor="citadel-tower-height" className="text-[#97A8B8]">
                      Tower &amp; spire height
                    </label>
                    <span className="font-mono text-[#F1F5F8] tabular-nums">
                      {Math.round(params.towerHeight * 100)}%
                    </span>
                  </div>
                  <input
                    id="citadel-tower-height"
                    type="range"
                    min={0.75}
                    max={1.35}
                    step={0.05}
                    value={params.towerHeight}
                    onChange={(e) =>
                      setParams((p) => ({ ...p, towerHeight: Number(e.target.value) }))
                    }
                    className="studio-slider w-full"
                  />
                </div>

                <div>
                  <div className="text-xs text-[#97A8B8] mb-1.5">Detail density</div>
                  <div className="grid grid-cols-3 gap-1">
                    {(['minimal', 'standard', 'fortified'] as CitadelDensity[]).map((d) => (
                      <button
                        key={d}
                        type="button"
                        aria-pressed={params.density === d}
                        onClick={() => setParams((p) => ({ ...p, density: d }))}
                        className={`py-1.5 text-[11px] font-medium capitalize rounded-md border transition-colors cursor-pointer ${
                          params.density === d
                            ? 'bg-[#E59A38]/18 border-[#E59A38]/60 text-[#F2AD4E]'
                            : 'bg-[#0E1318] border-[#232E38] text-[#8C9FB0] hover:text-[#F1F5F8]'
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Mode 2: Exploded Layer View */}
            {modeTab === 'explode' && (
              <div className="space-y-3.5">
                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <label htmlFor="citadel-explode-slider" className="text-[#97A8B8]">
                      Slice separation
                    </label>
                    <span className="font-mono text-[#F1F5F8] tabular-nums">
                      {Math.round(explodeAmount * 100)}%
                    </span>
                  </div>
                  <input
                    id="citadel-explode-slider"
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={explodeAmount}
                    onChange={(e) => setExplodeAmount(Number(e.target.value))}
                    className="studio-slider w-full"
                  />
                </div>

                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      [0, 'Assembled'],
                      [0.5, 'Half'],
                      [1, 'Full Split'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => setExplodeAmount(val)}
                      className={`py-1.5 text-[11px] font-medium rounded-md border transition-colors cursor-pointer ${
                        Math.abs(explodeAmount - val) < 0.03
                          ? 'bg-[#E59A38]/18 border-[#E59A38]/60 text-[#F2AD4E]'
                          : 'bg-[#0E1318] border-[#232E38] text-[#8C9FB0] hover:text-[#F1F5F8]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11px] text-[#8C9FB0]">Vertical slices (bottom to top)</div>
                  {[...citadel.slices].reverse().map((s) => (
                    <div
                      key={s.slice}
                      className="flex items-center justify-between px-2.5 py-1.5 rounded-md bg-[#0E1318] border border-[#232E38] text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-mono text-[10px] text-[#E59A38] mr-1.5">
                          L{s.slice + 1}
                        </span>
                        <span className="text-[#E2E8F0]">{s.label}</span>
                      </div>
                      <span className="font-mono text-[10px] text-[#8C9FB0] tabular-nums shrink-0 ml-2">
                        Y{s.minY}–{s.maxY} · {s.blockCount}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Mode 3: Time / Siege Simulation HUD */}
            {modeTab === 'simulate' && (
              <div className="space-y-3.5">
                <div>
                  <div className="text-xs text-[#97A8B8] mb-1.5">Time &amp; lighting</div>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        ['day', 'Day', Sun],
                        ['sunset', 'Sunset', Sunset],
                        ['night', 'Night', Moon],
                      ] as const
                    ).map(([id, label, Icon]) => (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={lighting === id}
                        onClick={() => setLighting(id)}
                        className={`inline-flex items-center justify-center gap-1 py-1.5 text-[11px] font-medium rounded-md border transition-colors cursor-pointer ${
                          lighting === id
                            ? 'bg-[#E59A38]/18 border-[#E59A38]/60 text-[#F2AD4E]'
                            : 'bg-[#0E1318] border-[#232E38] text-[#8C9FB0] hover:text-[#F1F5F8]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    aria-pressed={showHeatmap}
                    onClick={() => setShowHeatmap((v) => !v)}
                    className={`flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                      showHeatmap
                        ? 'bg-[#22C55E]/15 border-[#22C55E]/60 text-[#4ADE80]'
                        : 'bg-[#0E1318] border-[#232E38] text-[#C6D4E0] hover:border-[#3A4A5A]'
                    }`}
                  >
                    <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                    Light Heatmap
                  </button>
                  <button
                    type="button"
                    aria-pressed={showSiegeLines}
                    onClick={() => setShowSiegeLines((v) => !v)}
                    className={`flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
                      showSiegeLines
                        ? 'bg-[#F59E0B]/15 border-[#F59E0B]/60 text-[#FBBF24]'
                        : 'bg-[#0E1318] border-[#232E38] text-[#C6D4E0] hover:border-[#3A4A5A]'
                    }`}
                  >
                    <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                    Siege Lines
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="p-2.5 rounded-md bg-[#0E1318] border border-[#232E38]">
                    <div className="text-[10px] text-[#8C9FB0]">Light Coverage</div>
                    <div className="mt-0.5 font-mono text-base font-bold text-[#4ADE80] tabular-nums">
                      {citadel.simulation.lightCoveragePct}%
                    </div>
                  </div>
                  <div className="p-2.5 rounded-md bg-[#0E1318] border border-[#232E38]">
                    <div className="text-[10px] text-[#8C9FB0]">Spawn-Risk Blocks</div>
                    <div className="mt-0.5 font-mono text-base font-bold text-[#F87171] tabular-nums">
                      {citadel.simulation.spawnRiskCount.toLocaleString()}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-md bg-[#0E1318] border border-[#232E38]">
                    <div className="text-[10px] text-[#8C9FB0]">Emissive Sources</div>
                    <div className="mt-0.5 font-mono text-base font-bold text-[#F2AD4E] tabular-nums">
                      {citadel.simulation.emissiveCount.toLocaleString()}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-md bg-[#0E1318] border border-[#232E38]">
                    <div className="text-[10px] text-[#8C9FB0]">Defense Rating</div>
                    <div className="mt-0.5 font-mono text-base font-bold text-[#38BDF8] tabular-nums">
                      {citadel.simulation.defenseRatingPct}%
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Mode 4: Material Splicer / Palette Swap */}
            {modeTab === 'splicer' && (
              <div className="space-y-2">
                <div className="text-xs text-[#97A8B8]">
                  Hot-swap block palette across the entire citadel
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  {SPLICER_THEMES.map((theme) => {
                    const active = splicerId === theme.id;
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setSplicerId(theme.id)}
                        className={`flex items-center justify-between px-3 py-2 rounded-md border text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#E59A38]/15 border-[#E59A38]/60 text-[#F1F5F8]'
                            : 'bg-[#0E1318] border-[#232E38] text-[#C6D4E0] hover:border-[#3A4A5A]'
                        }`}
                      >
                        <span className="text-xs font-medium">{theme.name}</span>
                        <span className="flex items-center gap-1 shrink-0">
                          {theme.swatches.map((hex) => (
                            <span
                              key={hex}
                              className="w-4 h-4 rounded border border-white/15"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          {/* 3. Export Citadel as Real Bedrock .mcpack */}
          <section className="p-4 space-y-2.5">
            <button
              type="button"
              disabled={exporting}
              onClick={() => onExportCitadel(citadel)}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#141008] bg-[#E59A38] rounded-lg hover:bg-[#F2AD4E] disabled:opacity-60 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              {exporting ? 'Building .mcpack…' : 'Export Citadel .mcpack'}
            </button>
            <div className="flex items-center justify-between text-[11px] font-mono text-[#7E92A4] tabular-nums">
              <span>{citadel.grid.palette.length} block types</span>
              <span>{citadel.simulation.totalBlocks.toLocaleString()} blocks</span>
            </div>
          </section>
        </div>
      </aside>

      {/* Main 3D / Art Showcase Viewport */}
      <main className="shrink-0 w-full min-w-0 h-[360px] sm:h-[480px] lg:flex-1 lg:h-full relative bg-[#0C1118]">
        <HexShowcaseViewport3D
          citadel={citadel}
          explodeAmount={explodeAmount}
          lighting={lighting}
          showHeatmap={showHeatmap}
          showSiegeLines={showSiegeLines}
          conceptArtUrl={CITADEL_IMAGES[selectedId]}
          showConceptArt={showConceptArt}
          onToggleConceptArt={() => setShowConceptArt((v) => !v)}
        />
      </main>
    </div>
  );
}
