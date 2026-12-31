import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Compass,
  Copy,
  Download,
  Magnet,
  Pickaxe,
  ShieldCheck,
  Sprout,
  Trees,
} from 'lucide-react';
import { GAME_COMPAT_PROFILES, type GameCompatMode } from '../mc/compat';
import {
  ALL_HARVEST_ITEMS,
  buildAllHarvestMcAddon,
  countEnabledModules,
  DEFAULT_ALL_HARVEST_CONFIG,
  TRENDING_MODULE_META,
  type AllHarvestConfig,
  type ToolShowcaseId,
} from '../mc/allHarvest';
import {
  renderAllHarvestAssets,
  renderGraveKeyCanvas,
  renderGravestoneFaceCanvas,
  renderMagnetCharmCanvas,
  renderOmniHarvesterCanvas,
} from '../mc/allHarvestRenderer';
import { AllHarvestDiorama, type DioramaMode } from './AllHarvestDiorama';
import { MinecraftCraftingGrid } from './MinecraftCraftingGrid';

interface AllHarvestPanelProps {
  gameCompat?: GameCompatMode;
  onGameCompatChange?: (mode: GameCompatMode) => void;
}


export function AllHarvestPanel({
  gameCompat = 'universal',
  onGameCompatChange,
}: AllHarvestPanelProps) {
  const [config, setConfig] = useState<AllHarvestConfig>(() => ({
    ...DEFAULT_ALL_HARVEST_CONFIG,
    compat: gameCompat,
  }));
  const [selectedId, setSelectedId] = useState<ToolShowcaseId>('omni_harvester');
  const [dioramaMode, setDioramaMode] = useState<DioramaMode>('vein');
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [copiedCmd, setCopiedCmd] = useState(false);

  useEffect(() => {
    setConfig((prev) => (prev.compat === gameCompat ? prev : { ...prev, compat: gameCompat }));
  }, [gameCompat]);

  const icons = useMemo(() => {
    try {
      return {
        omni_harvester: renderOmniHarvesterCanvas(64).toDataURL('image/png'),
        grave_key: renderGraveKeyCanvas(64).toDataURL('image/png'),
        magnet_charm: renderMagnetCharmCanvas(64).toDataURL('image/png'),
        gravestone: renderGravestoneFaceCanvas('front', 64).toDataURL('image/png'),
      };
    } catch {
      return {
        omni_harvester: '',
        grave_key: '',
        magnet_charm: '',
        gravestone: '',
      };
    }
  }, []);

  const selectedItem =
    ALL_HARVEST_ITEMS.find((i) => i.id === selectedId) ?? ALL_HARVEST_ITEMS[0];
  const activeGiveCmd = `/give @s ${selectedItem.itemId}`;
  const enabledCount = countEnabledModules(config);

  const handleCopyCommand = async () => {
    try {
      await navigator.clipboard.writeText(activeGiveCmd);
      setCopiedCmd(true);
      window.setTimeout(() => setCopiedCmd(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted iframes
    }
  };

  const handleExport = async () => {
    setExporting(true);
    setExportError(null);
    setExportNotice(null);
    try {
      const assets = await renderAllHarvestAssets();
      const built = await buildAllHarvestMcAddon(config, assets);

      const url = URL.createObjectURL(built.blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = built.filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);

      setExportNotice(
        `Downloaded ${built.filename} (${built.moduleCount} QoL modules, ${built.itemCount} tools + Soul Gravestone block, ${built.recipeCount} recipes). Zero player.json or Beta APIs required!`
      );
      window.setTimeout(() => setExportNotice(null), 10000);
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : 'Could not build the AllHarvest QoL add-on.'
      );
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col-reverse lg:flex-row min-h-0">
      {/* Left Inspector Rail */}
      <aside
        aria-label="AllHarvest QoL add-on settings"
        className="w-full lg:w-[376px] shrink-0 bg-[#12181E] lg:border-r border-t lg:border-t-0 border-[#232E38] lg:overflow-y-auto pb-20 lg:pb-0"
      >
        <div className="divide-y divide-[#1F2933]">
          {/* Trending Source Summary */}
          <section className="p-4 space-y-2 bg-[#0E1318]">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-semibold text-[#F1F5F8] flex items-center gap-1.5">
                <Pickaxe className="w-3.5 h-3.5 text-[#4ADE80]" aria-hidden="true" />
                Survival QoL modules
              </h2>
              <span className="text-[10px] font-mono text-[#4ADE80]">
                {enabledCount} / 6 active
              </span>
            </div>
            <p className="text-[11px] text-[#8C9FB0] leading-snug">
              Built from 2026&apos;s top-downloaded Bedrock add-on trends: <span className="text-[#DCE6EF]">AllHarvest</span>, <span className="text-[#DCE6EF]">Gravestone</span>, and <span className="text-[#DCE6EF]">All-In-One Tools</span>.
            </p>
          </section>

          {/* Items & Custom Block Roster */}
          <section className="p-4 space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-[#F1F5F8]">
                Included tools &amp; block
              </h2>
              <span className="text-[10.5px] font-mono text-[#7E92A4]">3 items + 1 block</span>
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {ALL_HARVEST_ITEMS.map((item) => {
                const active = selectedId === item.id;
                const thumb = icons[item.id];
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setSelectedId(item.id);
                      if (item.id === 'grave_key' || item.id === 'gravestone') {
                        setDioramaMode('grave');
                      } else if (item.id === 'omni_harvester') {
                        setDioramaMode('vein');
                      }
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-md border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#18222C] border-[#22C55E] text-[#F1F5F8]'
                        : 'bg-[#0E1318] border-[#232E38] text-[#C6D4E0] hover:border-[#3A4A5A]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-10 h-10 rounded bg-[#070B13] border border-[#232E38] shrink-0 flex items-center justify-center overflow-hidden">
                        {thumb ? (
                          <img
                            src={thumb}
                            alt=""
                            className="w-8 h-8 object-contain"
                            style={{ imageRendering: 'pixelated' }}
                          />
                        ) : (
                          <Pickaxe className="w-4 h-4 text-[#4ADE80]" aria-hidden="true" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">{item.name}</div>
                        <div className="text-[10px] text-[#7E92A4] truncate">{item.role}</div>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono text-[#7E92A4] shrink-0">
                      {item.id === 'gravestone' ? 'Block' : 'Item'}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Module Toggles */}
          <section className="p-4 space-y-2.5">
            <h2 className="font-display text-sm font-semibold text-[#F1F5F8]">
              Gameplay toggles
            </h2>
            <div className="space-y-1.5">
              {[
                {
                  label: 'Chain Vein Miner (ores)',
                  checked: config.enableVeinMiner,
                  onChange: (v: boolean) => setConfig((p) => ({ ...p, enableVeinMiner: v })),
                },
                {
                  label: 'Tree Chopper (whole trunks)',
                  checked: config.enableTreeChopper,
                  onChange: (v: boolean) => setConfig((p) => ({ ...p, enableTreeChopper: v })),
                },
                {
                  label: 'Fast leaf decay on tree chop',
                  checked: config.enableFastLeafDecay,
                  onChange: (v: boolean) => setConfig((p) => ({ ...p, enableFastLeafDecay: v })),
                },
                {
                  label: 'Crop Sweeper (wheat/carrots/warts)',
                  checked: config.enableCropSweeper,
                  onChange: (v: boolean) => setConfig((p) => ({ ...p, enableCropSweeper: v })),
                },
                {
                  label: 'Auto-replant saplings & crops',
                  checked: config.enableAutoReplant,
                  onChange: (v: boolean) => setConfig((p) => ({ ...p, enableAutoReplant: v })),
                },
                {
                  label: 'Shear Chain (leaves, wool, cobwebs)',
                  checked: config.enableShearChain,
                  onChange: (v: boolean) => setConfig((p) => ({ ...p, enableShearChain: v })),
                },
                {
                  label: 'Death Soul Gravestone + Grave Key',
                  checked: config.enableGravestone,
                  onChange: (v: boolean) => setConfig((p) => ({ ...p, enableGravestone: v })),
                },
                {
                  label: 'Allow Sneak+Tap Grave Key teleport',
                  checked: config.allowGraveTeleport,
                  onChange: (v: boolean) => setConfig((p) => ({ ...p, allowGraveTeleport: v })),
                },
                {
                  label: 'Magnetic drops (pulls ores to you)',
                  checked: config.enableMagnetDrops,
                  onChange: (v: boolean) => setConfig((p) => ({ ...p, enableMagnetDrops: v })),
                },
                {
                  label: 'Auto-Smelt ores into ingots',
                  checked: config.enableAutoSmelt,
                  onChange: (v: boolean) => setConfig((p) => ({ ...p, enableAutoSmelt: v })),
                },
                {
                  label: 'Require Sneak to chain-harvest',
                  checked: config.requireSneak,
                  onChange: (v: boolean) => setConfig((p) => ({ ...p, requireSneak: v })),
                },
                {
                  label: 'Deduct tool durability fairly',
                  checked: config.respectDurability,
                  onChange: (v: boolean) => setConfig((p) => ({ ...p, respectDurability: v })),
                },
                {
                  label: 'Survival crafting recipes',
                  checked: config.enableCrafting,
                  onChange: (v: boolean) => setConfig((p) => ({ ...p, enableCrafting: v })),
                },
              ].map((opt) => (
                <label
                  key={opt.label}
                  className="flex items-center gap-2 text-xs text-[#C6D4E0] cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={opt.checked}
                    onChange={(e) => opt.onChange(e.target.checked)}
                    className="rounded border-[#334250] bg-[#0E1318] accent-[#22C55E]"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </section>

          {/* Limits Sliders */}
          <section className="p-4 space-y-3">
            <h2 className="font-display text-sm font-semibold text-[#F1F5F8]">
              Harvest limits
            </h2>
            <div className="space-y-2.5">
              <label className="block space-y-1">
                <div className="flex items-center justify-between text-[11px] text-[#97A8B8]">
                  <span>Max vein ores</span>
                  <span className="font-mono text-[#F1F5F8] tabular-nums">{config.maxVeinBlocks}</span>
                </div>
                <input
                  type="range"
                  min={8}
                  max={64}
                  step={4}
                  value={config.maxVeinBlocks}
                  onChange={(e) => setConfig((p) => ({ ...p, maxVeinBlocks: Number(e.target.value) }))}
                  className="w-full accent-[#22C55E]"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex items-center justify-between text-[11px] text-[#97A8B8]">
                  <span>Max tree logs</span>
                  <span className="font-mono text-[#F1F5F8] tabular-nums">{config.maxTreeBlocks}</span>
                </div>
                <input
                  type="range"
                  min={16}
                  max={96}
                  step={8}
                  value={config.maxTreeBlocks}
                  onChange={(e) => setConfig((p) => ({ ...p, maxTreeBlocks: Number(e.target.value) }))}
                  className="w-full accent-[#22C55E]"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex items-center justify-between text-[11px] text-[#97A8B8]">
                  <span>Crop sweep radius</span>
                  <span className="font-mono text-[#F1F5F8] tabular-nums">
                    {config.cropRadius * 2 + 1}×{config.cropRadius * 2 + 1}
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={4}
                  step={1}
                  value={config.cropRadius}
                  onChange={(e) => setConfig((p) => ({ ...p, cropRadius: Number(e.target.value) }))}
                  className="w-full accent-[#22C55E]"
                />
              </label>
            </div>
          </section>

          {/* Export Pack */}
          <section className="p-4 space-y-3">
            <div>
              <label htmlFor="allharvest-pack-name" className="block text-[11px] text-[#97A8B8] mb-1">
                Add-on name
              </label>
              <input
                id="allharvest-pack-name"
                type="text"
                maxLength={48}
                value={config.packName}
                onChange={(e) => setConfig((p) => ({ ...p, packName: e.target.value }))}
                className="w-full px-2.5 py-1.5 text-xs bg-[#0E1318] border border-[#26323D] rounded-md text-[#F1F5F8] focus:outline-none focus:ring-2 focus:ring-[#22C55E]/35 focus:border-[#22C55E]"
              />
            </div>

            {onGameCompatChange && (
              <div>
                <div className="text-[11px] text-[#97A8B8] mb-1.5">Target game</div>
                <div className="grid grid-cols-2 gap-1">
                  {(['universal', 'bedrock121'] as const).map((id) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={gameCompat === id}
                      onClick={() => onGameCompatChange(id)}
                      className={`py-1.5 text-[10.5px] font-medium rounded-md border transition-colors cursor-pointer ${
                        gameCompat === id
                          ? 'bg-[#22C55E]/18 border-[#22C55E]/60 text-[#86EFAC]'
                          : 'bg-[#0E1318] border-[#232E38] text-[#8C9FB0] hover:text-[#F1F5F8]'
                      }`}
                    >
                      {GAME_COMPAT_PROFILES[id].shortLabel}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <button
              type="button"
              disabled={exporting}
              onClick={() => void handleExport()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#052010] bg-[#22C55E] rounded-lg hover:bg-[#4ADE80] disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              {exporting ? 'Packing .mcaddon…' : 'Export AllHarvest .mcaddon'}
            </button>

            {exportError && (
              <p role="alert" className="text-[11px] text-[#F07178] leading-snug">
                {exportError}
              </p>
            )}
            {exportNotice && (
              <p className="text-[11px] text-[#4ADE80] leading-snug">{exportNotice}</p>
            )}

            <p className="text-[10px] text-[#7E92A4] leading-relaxed flex items-start gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-[#4ADE80] mt-0.5" aria-hidden="true" />
              <span>
                Uses stable <span className="font-mono">@minecraft/server</span> events with zero{' '}
                <span className="font-mono">player.json</span> edits and zero Beta API toggles.
              </span>
            </p>
          </section>
        </div>
      </aside>

      {/* Right Main Stage */}
      <main className="shrink-0 w-full min-w-0 lg:flex-1 lg:h-full bg-[#0B0F16] flex flex-col overflow-y-auto">
        <div className="shrink-0 px-4 py-2.5 bg-[#0E1318] border-b border-[#232E38] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Trees className="w-4 h-4 shrink-0 text-[#4ADE80]" aria-hidden="true" />
            <h1 className="font-display text-sm sm:text-base font-semibold text-[#F1F5F8] truncate">
              {selectedItem.name}
            </h1>
            <span className="text-[10.5px] font-mono text-[#7E92A4]">
              · Trending QoL Pack
            </span>
          </div>
          <button
            type="button"
            onClick={() => void handleCopyCommand()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono rounded-md bg-[#12181E] border border-[#2A3744] text-[#86EFAC] hover:border-[#22C55E] transition-colors cursor-pointer max-w-full"
          >
            {copiedCmd ? (
              <Check className="w-3.5 h-3.5 text-[#4ADE80] shrink-0" aria-hidden="true" />
            ) : (
              <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            )}
            <span className="truncate">{activeGiveCmd}</span>
          </button>
        </div>

        <div className="flex-1 p-4 sm:p-6 space-y-5 max-w-[920px] w-full mx-auto">
          {/* Interactive Diorama Preview */}
          <AllHarvestDiorama
            config={config}
            mode={dioramaMode}
            onModeChange={setDioramaMode}
          />

          {/* 6 Trending Modules Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {TRENDING_MODULE_META.map((mod) => {
              const active =
                mod.id === 'vein_miner'
                  ? config.enableVeinMiner
                  : mod.id === 'tree_chopper'
                    ? config.enableTreeChopper
                    : mod.id === 'crop_sweeper'
                      ? config.enableCropSweeper
                      : mod.id === 'shear_chain'
                        ? config.enableShearChain
                        : mod.id === 'gravestone'
                          ? config.enableGravestone
                          : config.enableMagnetDrops || config.enableAutoSmelt;
              const ModIcon =
                mod.id === 'vein_miner'
                  ? Pickaxe
                  : mod.id === 'tree_chopper'
                    ? Trees
                    : mod.id === 'crop_sweeper'
                      ? Sprout
                      : mod.id === 'gravestone'
                        ? Compass
                        : Magnet;
              return (
                <div
                  key={mod.id}
                  className={`p-3 rounded-lg border transition-colors ${
                    active
                      ? 'bg-[#12181E] border-[#22C55E]/40'
                      : 'bg-[#0E1318] border-[#1F2933] opacity-60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F1F5F8]">
                      <ModIcon
                        className={`w-3.5 h-3.5 ${active ? 'text-[#4ADE80]' : 'text-[#64748B]'}`}
                        aria-hidden="true"
                      />
                      {mod.title}
                    </span>
                    <span className="text-[9.5px] font-mono text-[#7E92A4]">
                      {active ? 'On' : 'Off'}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] text-[#97A8B8] leading-snug">
                    {mod.tagline}
                  </p>
                  <div className="mt-2 text-[10px] font-mono text-[#64748B]">
                    Inspired by {mod.sourceTrend}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Crafting Recipe + Description */}
          <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] gap-4">
            <MinecraftCraftingGrid
              title="Crafting table recipe"
              pattern={selectedItem.pattern}
              keyMap={selectedItem.key}
              resultName={selectedItem.name}
              resultId={selectedItem.itemId}
              resultCount={selectedItem.count}
              resultIconUrl={icons[selectedItem.id]}
              accentHex="#4ADE80"
              enabled={config.enableCrafting}
            />

            <div className="p-4 rounded-lg bg-[#12181E] border border-[#232E38] space-y-2">
              <h2 className="text-xs font-semibold text-[#F1F5F8]">{selectedItem.name}</h2>
              <p className="text-xs text-[#97A8B8] leading-relaxed">
                {selectedItem.description}
              </p>
              <div className="pt-1 text-[10.5px] font-mono text-[#7E92A4]">
                Compatible with Neon Guns · No experimental toggles
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
