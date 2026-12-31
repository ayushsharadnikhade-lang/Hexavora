import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Compass,
  Copy,
  Dices,
  Download,
  Globe2,
  Layers,
  MapPin,
  Shield,
  Swords,
} from 'lucide-react';
import {
  buildAutoDungeon,
  buildAutoDungeonMcPack,
  DUNGEON_THEMES,
  getDifficultyLootPreview,
  type DungeonTheme,
} from '../mc/autoDungeon';
import {
  buildMythicDungeon,
  buildMythicDungeonMcPack,
  MYTHIC_DIFFICULTY_LEVELS,
  MYTHIC_DUNGEON_BY_ID,
  MYTHIC_DUNGEONS,
  MYTHIC_LEVEL_META_BY_NUM,
  MYTHIC_REFERENCE_IMAGE,
  type MythicDungeonId,
  type MythicLevel,
} from '../mc/mythicDungeons';
import { GAME_COMPAT_PROFILES, type GameCompatMode } from '../mc/compat';
import {
  buildCustomWorldMcPack,
  DEFAULT_CUSTOM_WORLD_CONFIG,
  DIFFICULTY_PROFILES,
  generateCustomWorld,
  WORLD_TEMPLATE_BY_ID,
  WORLD_TEMPLATES,
  type CustomWorldConfig,
  type WorldDifficulty,
  type WorldSize,
  type WorldTemplateId,
} from '../mc/customWorlds';
import {
  buildWholeWorldPack,
  type WorldGenFeatureInfo,
  type WorldRarity,
} from '../mc/wholeWorldPack';
import {
  AMPLIFIED_MYTHIC_QUADRANTS,
  buildAmplifiedMythicTemplateAddon,
} from '../mc/amplifiedMythicTemplate';
import { loadAllChakraAssets } from '../mc/chakraAssetLoader';
import { BlueprintView2D } from './BlueprintView2D';
import { VoxelViewport3D } from './VoxelViewport3D';

interface CustomWorldsPanelProps {
  gameCompat?: GameCompatMode;
  onGameCompatChange?: (mode: GameCompatMode) => void;
  focusMythicDungeon?: { id: MythicDungeonId; seq: number } | null;
  onOpenChakras?: () => void;
}

type WorldScope = 'whole_world' | 'region' | 'dungeon' | 'mythic';

const DIFFICULTY_ORDER: WorldDifficulty[] = ['easy', 'normal', 'hard', 'hardcore'];
const WORLD_SIZES: WorldSize[] = [64, 96, 112];
const RARITY_OPTIONS: { id: WorldRarity; label: string }[] = [
  { id: 'abundant', label: 'Abundant' },
  { id: 'balanced', label: 'Balanced' },
  { id: 'rare', label: 'Rare' },
];

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1200);
}

export function CustomWorldsPanel({
  gameCompat = 'universal',
  onGameCompatChange,
  focusMythicDungeon = null,
  onOpenChakras,
}: CustomWorldsPanelProps) {
  const [scope, setScope] = useState<WorldScope>('whole_world');
  const [dungeonTheme, setDungeonTheme] = useState<DungeonTheme>('deepslate_crypt');
  const [mythicId, setMythicId] = useState<MythicDungeonId>('shaiva');
  const [mythicLevel, setMythicLevel] = useState<MythicLevel>(1);

  useEffect(() => {
    if (!focusMythicDungeon) return;
    setScope('mythic');
    setMythicId(focusMythicDungeon.id);
  }, [focusMythicDungeon]);
  const [allBiomes, setAllBiomes] = useState(true);
  const [rarity, setRarity] = useState<WorldRarity>('balanced');
  const [includeSkyIslands, setIncludeSkyIslands] = useState(true);
  const [templateMythicLevel, setTemplateMythicLevel] = useState<MythicLevel>(10);
  const [includeTemplateWorldGen, setIncludeTemplateWorldGen] = useState(true);

  const [config, setConfig] = useState<CustomWorldConfig>(() => ({
    ...DEFAULT_CUSTOM_WORLD_CONFIG,
  }));
  const [showGridFloor, setShowGridFloor] = useState(true);
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');
  const [maxLayer, setMaxLayer] = useState(60);
  const [exporting, setExporting] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [lastCommands, setLastCommands] = useState<
    { key: string; label: string; cmd: string }[] | null
  >(null);
  const [exportedFeatures, setExportedFeatures] = useState<WorldGenFeatureInfo[] | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const generated = useMemo(() => generateCustomWorld(config), [config]);
  const { grid: worldGrid, summary } = generated;
  const autoDungeon = useMemo(
    () =>
      buildAutoDungeon({
        seed: config.seed,
        difficulty: config.difficulty,
        theme: dungeonTheme,
        includeLoot: config.includeLoot,
      }),
    [config.seed, config.difficulty, dungeonTheme, config.includeLoot]
  );
  const mythicDungeon = useMemo(
    () =>
      buildMythicDungeon({
        id: mythicId,
        level: mythicLevel,
        includeLoot: config.includeLoot,
      }),
    [mythicId, mythicLevel, config.includeLoot]
  );
  const activeMythicLevelMeta =
    MYTHIC_LEVEL_META_BY_NUM[mythicLevel] ?? MYTHIC_DIFFICULTY_LEVELS[0];
  const lootPreview = useMemo(
    () => getDifficultyLootPreview(config.difficulty),
    [config.difficulty]
  );
  const activeGrid =
    scope === 'dungeon'
      ? autoDungeon.grid
      : scope === 'mythic'
        ? mythicDungeon.grid
        : worldGrid;
  const templateMeta = WORLD_TEMPLATE_BY_ID[config.templateId] ?? WORLD_TEMPLATES[0];
  const diffMeta = DIFFICULTY_PROFILES[config.difficulty] ?? DIFFICULTY_PROFILES.easy;
  const activeThemeMeta =
    DUNGEON_THEMES.find((t) => t.id === dungeonTheme) ?? DUNGEON_THEMES[0];
  const activeMythicMeta = MYTHIC_DUNGEON_BY_ID[mythicId] ?? MYTHIC_DUNGEONS[0];

  // Open roof slice automatically in Auto Dungeon mode; show full monumental exterior in Mythic Dungeons
  useEffect(() => {
    if (scope === 'dungeon') {
      setMaxLayer(Math.min(6, Math.max(5, autoDungeon.grid.sizeY - 3)));
    } else if (scope === 'mythic') {
      setMaxLayer(mythicDungeon.grid.sizeY);
    } else {
      setMaxLayer(worldGrid.sizeY);
    }
  }, [
    scope,
    mythicId,
    config.templateId,
    config.size,
    worldGrid.sizeY,
    autoDungeon.grid.sizeY,
    mythicDungeon.grid.sizeY,
  ]);

  const handleSelectTemplate = (templateId: WorldTemplateId) => {
    const next = WORLD_TEMPLATE_BY_ID[templateId];
    if (!next) return;
    setConfig((prev) => ({
      ...prev,
      templateId,
      difficulty: next.recommendedDifficulty,
      relief: next.defaultRelief,
      waterLevel: next.defaultWaterLevel,
    }));
    setExportNotice(null);
    setExportError(null);
  };

  const handleRandomSeed = () => {
    const nextSeed = 10000 + Math.floor(Math.random() * 89999);
    setConfig((prev) => ({ ...prev, seed: nextSeed }));
  };

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      // Clipboard unavailable inside restricted iframe — fail quietly
    }
  };

  const handleExport = async () => {
    setExporting(true);
    setExportError(null);
    setExportNotice(null);
    setLastCommands(null);
    setExportedFeatures(null);
    try {
      const isAmplifiedBundle =
        config.templateId === 'amplified_mythic' &&
        (scope === 'whole_world' || scope === 'region');
      if (isAmplifiedBundle) {
        const assets = await loadAllChakraAssets();
        const built = await buildAmplifiedMythicTemplateAddon(
          {
            difficulty: config.difficulty,
            seed: config.seed,
            size: config.size,
            relief: config.relief,
            waterLevel: config.waterLevel,
            mythicLevel: templateMythicLevel,
            includeNormalDungeons: config.includeDungeons,
            includeInfiniteWorldGen: includeTemplateWorldGen,
            includeTrees: config.includeTrees,
            includeStructures: config.includeStructures,
            includeWaterfalls: config.includeWaterfalls,
            includeLoot: config.includeLoot,
            compat: gameCompat,
          },
          assets
        );
        triggerDownload(built.blob, built.filename);
        setLastCommands(built.commands);
        setExportNotice(
          `Exported ${built.filename} — Amplified Hub + ${built.mythicDungeonCount} Mythic Dungeons (Lv.${templateMythicLevel}) + ALL ${built.bossCount} overhauled bosses, ${built.lootTableCount} loot tables${
            built.normalFeatureCount > 0 ? ` & ${built.normalFeatureCount} world-gen rules` : ''
          }!`
        );
      } else if (scope === 'whole_world') {
        const pack = await buildWholeWorldPack(
          {
            templateId: config.templateId,
            difficulty: config.difficulty,
            seed: config.seed,
            allBiomes,
            rarity,
            includeTrees: config.includeTrees,
            includeStructures: config.includeStructures,
            includeDungeons: config.includeDungeons,
            includeSkyIslands,
            includeLoot: config.includeLoot,
          },
          gameCompat
        );
        triggerDownload(pack.blob, pack.filename);
        setExportedFeatures(pack.features);
        setLastCommands([
          {
            key: 'start',
            label: 'Optional Day-1 kit & starter camp',
            cmd: pack.setupCommand,
          },
        ]);
        setExportNotice(
          `Exported ${pack.filename} — ${pack.featureCount} landmarks + auto dungeons with ${diffMeta.label} loot tables!`
        );
      } else if (scope === 'dungeon') {
        const { pack, dungeon } = await buildAutoDungeonMcPack(
          {
            seed: config.seed,
            difficulty: config.difficulty,
            theme: dungeonTheme,
            includeLoot: config.includeLoot,
          },
          gameCompat
        );
        triggerDownload(pack.blob, pack.filename);
        setLastCommands([
          { key: 'load', label: '1. Spawn dungeon (instant)', cmd: pack.structureCommand },
          { key: 'fn', label: '2. Universal fallback', cmd: pack.functionCommand },
        ]);
        setExportNotice(
          `Exported ${pack.filename} — ${dungeon.rooms.length} rooms, ${dungeon.chestPlacements.length} loot chests scaled for ${diffMeta.label}.`
        );
      } else if (scope === 'mythic') {
        const { pack, dungeon } = await buildMythicDungeonMcPack(
          {
            id: mythicId,
            level: mythicLevel,
            includeLoot: config.includeLoot,
          },
          gameCompat
        );
        triggerDownload(pack.blob, pack.filename);
        setLastCommands([
          { key: 'load', label: '1. Spawn dungeon (instant)', cmd: pack.structureCommand },
          { key: 'fn', label: '2. Universal fallback', cmd: pack.functionCommand },
        ]);
        setExportNotice(
          `Exported ${pack.filename} — ${dungeon.meta.name} Lv.${dungeon.level} ${dungeon.levelMeta.rankName} (all 10 loot tiers bundled, no boss yet) with ${dungeon.chestPlacements.length} chests.`
        );
      } else {
        const { pack, setupCommand } = await buildCustomWorldMcPack(config, gameCompat);
        triggerDownload(pack.blob, pack.filename);
        setLastCommands([
          ...(pack.preloadCommand
            ? [{ key: 'preload', label: '1. Preload chunks', cmd: pack.preloadCommand }]
            : []),
          {
            key: 'load',
            label: pack.preloadCommand ? '2. Spawn region' : '1. Spawn region',
            cmd: pack.structureCommand,
          },
          {
            key: 'setup',
            label: pack.preloadCommand ? '3. Difficulty & kit' : '2. Difficulty & kit',
            cmd: setupCommand,
          },
        ]);
        setExportNotice(
          `Exported ${pack.filename} (${pack.tileCount} tile${pack.tileCount === 1 ? '' : 's'}) with ${diffMeta.label} survival loot.`
        );
      }
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Failed to build world pack.');
    } finally {
      setExporting(false);
    }
  };

  const dungeonSliceHintY = useMemo(() => {
    if (scope === 'dungeon') {
      return Math.min(6, Math.max(5, autoDungeon.grid.sizeY - 3));
    }
    if (scope === 'mythic') {
      return activeMythicMeta.interiorSliceY;
    }
    const dungeonPoi = summary.pointsOfInterest.find((p) => p.kind === 'dungeon');
    if (!dungeonPoi) return Math.round(worldGrid.sizeY * 0.45);
    return Math.min(worldGrid.sizeY - 1, dungeonPoi.y + 4);
  }, [
    scope,
    autoDungeon.grid.sizeY,
    activeMythicMeta.interiorSliceY,
    worldGrid.sizeY,
    summary.pointsOfInterest,
  ]);

  const isPeekingDungeon = maxLayer <= dungeonSliceHintY + 2 && maxLayer < activeGrid.sizeY;

  return (
    <div className="flex-1 flex flex-col-reverse lg:flex-row min-h-0 bg-[#0B0F13]">
      {/* Left World Generator Inspector */}
      <aside
        aria-label="Custom world settings"
        className="w-full lg:w-[348px] shrink-0 bg-[#12181E] lg:border-r border-t lg:border-t-0 border-[#232E38] lg:overflow-y-auto pb-20 lg:pb-0"
      >
        <div className="divide-y divide-[#1F2933]">
          {/* Header, Scope Toggle & Export */}
          <section className="p-4 sm:p-5 space-y-3">
            <div>
              <h2 className="font-display text-base font-semibold text-[#F1F5F8] flex items-center gap-2">
                {scope === 'whole_world' ? (
                  <Globe2 className="w-4 h-4 text-[#22C55E]" aria-hidden="true" />
                ) : scope === 'dungeon' ? (
                  <Swords className="w-4 h-4 text-[#22C55E]" aria-hidden="true" />
                ) : scope === 'mythic' ? (
                  <Shield className="w-4 h-4" style={{ color: activeMythicMeta.accentHex }} aria-hidden="true" />
                ) : (
                  <Compass className="w-4 h-4 text-[#22C55E]" aria-hidden="true" />
                )}
                <span>{scope === 'mythic' ? 'Mythic Dungeons' : 'Custom Worlds'}</span>
              </h2>
              <p className="text-[11.5px] text-[#8C9FB0] mt-1 leading-relaxed">
                {scope === 'whole_world'
                  ? 'Infinite world-gen pack using native Bedrock rules — structures, auto dungeons, sky islands & difficulty loot spawn everywhere you travel.'
                  : scope === 'dungeon'
                    ? 'Procedural multi-room dungeon with library, forge, cellblock, boss sanctum & difficulty-scaled Bedrock loot tables inside every chest.'
                    : scope === 'mythic'
                      ? 'Four monumental temple dungeons built directly from your reference artwork — structure & loot arenas only, with zero bosses spawned yet.'
                      : 'Placeable showcase region with sculpted peaks, structures, subterranean dungeons, and loot chests.'}
              </p>
            </div>

            {/* Scope switch: 2x2 grid for clean labels */}
            <div
              role="radiogroup"
              aria-label="World generation scope"
              className="grid grid-cols-2 gap-1 bg-[#0B0F13] p-1 rounded-lg border border-[#232E38]"
            >
              {(
                [
                  { id: 'whole_world', label: 'Whole World' },
                  { id: 'region', label: 'Region' },
                  { id: 'dungeon', label: 'Auto Dungeon' },
                  { id: 'mythic', label: 'Mythic Dungeons' },
                ] as { id: WorldScope; label: string }[]
              ).map((tab) => {
                const active = scope === tab.id;
                const activeBg =
                  tab.id === 'mythic' ? activeMythicMeta.accentHex : '#22C55E';
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => {
                      setScope(tab.id);
                      setExportNotice(null);
                      setExportError(null);
                    }}
                    className={`py-1.5 text-[11px] font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      active ? 'text-[#050B0E]' : 'text-[#8C9FB0] hover:text-[#F1F5F8]'
                    }`}
                    style={active ? { backgroundColor: activeBg } : undefined}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="text-[10.5px] font-mono text-[#94A3B8] tabular-nums whitespace-nowrap truncate">
              {scope === 'whole_world'
                ? `${allBiomes ? 'All biomes' : templateMeta.biomeLabel} · Auto dungeons · ${rarity}`
                : scope === 'dungeon'
                  ? autoDungeon.summaryText
                  : scope === 'mythic'
                    ? mythicDungeon.summaryText
                    : `${summary.structureCount} build${summary.structureCount === 1 ? '' : 's'} · ${summary.dungeonCount} dungeon${summary.dungeonCount === 1 ? '' : 's'} · ${summary.treeCount} trees · ${summary.chestCount} chests`}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExport}
                disabled={exporting}
                className="flex-1 inline-flex items-center justify-center gap-2 px-3.5 py-2.5 text-sm font-semibold text-[#04100B] rounded-lg disabled:opacity-60 transition-opacity hover:opacity-90 cursor-pointer whitespace-nowrap"
                style={{
                  backgroundColor: scope === 'mythic' ? activeMythicMeta.accentHex : '#22C55E',
                }}
              >
                <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {exporting
                    ? 'Building...'
                    : config.templateId === 'amplified_mythic' &&
                        (scope === 'whole_world' || scope === 'region')
                      ? 'Export Template (.mcaddon)'
                      : scope === 'whole_world'
                        ? 'Export Whole World'
                        : scope === 'dungeon'
                          ? 'Export Dungeon'
                          : scope === 'mythic'
                            ? `Export ${activeMythicMeta.name.split(' ')[0]}`
                            : 'Export Region'}
                </span>
              </button>
              {(scope === 'dungeon' || scope === 'mythic' || summary.dungeonCount > 0) && (
                <button
                  type="button"
                  onClick={() =>
                    setMaxLayer(isPeekingDungeon ? activeGrid.sizeY : dungeonSliceHintY)
                  }
                  title="Slice roof height to inspect dungeon rooms and loot chests"
                  className={`inline-flex items-center gap-1.5 px-3 py-2.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                    isPeekingDungeon
                      ? 'bg-[#22C55E]/15 border-[#22C55E]/60 text-[#86EFAC]'
                      : 'bg-[#171F27] border-[#2A3744] text-[#CBD5E1] hover:border-[#3A4B5C]'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {scope === 'dungeon' || scope === 'mythic'
                      ? isPeekingDungeon
                        ? 'Close Roof'
                        : 'Open Roof'
                      : isPeekingDungeon
                        ? 'Full View'
                        : 'Peek Crypt'}
                  </span>
                </button>
              )}
            </div>

            {exportError && (
              <p className="text-xs text-[#FCA5A5] leading-snug" role="alert">
                {exportError}
              </p>
            )}
            {exportNotice && (
              <div className="space-y-2 pt-1">
                <p className="text-xs text-[#86EFAC] leading-snug">{exportNotice}</p>
                {lastCommands && (
                  <div className="space-y-1.5 bg-[#0C1116] border border-[#232E38] rounded-lg p-2.5">
                    {lastCommands.map((row) => (
                      <div key={row.key} className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[10px] text-[#7E92A4]">{row.label}</div>
                          <code className="text-[11px] font-mono text-[#E2E8F0] truncate block">
                            {row.cmd}
                          </code>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleCopy(row.key, row.cmd)}
                          className="p-1.5 rounded hover:bg-[#1A242E] text-[#94A3B8] hover:text-[#F1F5F8] cursor-pointer shrink-0"
                          aria-label={`Copy ${row.label} command`}
                        >
                          {copiedKey === row.key ? (
                            <Check className="w-3.5 h-3.5 text-[#4ADE80]" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                {exportedFeatures && exportedFeatures.length > 0 && (
                  <div className="bg-[#0C1116] border border-[#232E38] rounded-lg p-2.5 space-y-1">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                      Active Spawn Rules ({exportedFeatures.length})
                    </div>
                    <ul className="space-y-1 max-h-36 overflow-y-auto">
                      {exportedFeatures.map((f) => (
                        <li
                          key={f.id}
                          className="flex items-center justify-between gap-2 text-[11px]"
                        >
                          <span className="text-[#CBD5E1] truncate">{f.label}</span>
                          <span className="font-mono text-[10px] text-[#4ADE80] shrink-0">
                            {f.chanceText}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Amplified Mythic Unified Template Card */}
          {config.templateId === 'amplified_mythic' &&
            (scope === 'whole_world' || scope === 'region') && (
              <section className="p-4 sm:p-5 space-y-3 bg-[#15120D]">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-[#FBBF24]">
                    Amplified Mythic Template
                  </h3>
                  <span className="text-[10.5px] font-mono text-[#FDE68A]">4 Bosses · .mcaddon</span>
                </div>
                <p className="text-[11px] text-[#CBD5E1] leading-snug">
                  Bundles the quad-biome amplified hub, normal dungeons, all 4 real Mythic Dungeons,
                  all 4 overhauled bosses, Mahavira Sword, Suryaputra Armour &amp; Hindi voice clips.
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {AMPLIFIED_MYTHIC_QUADRANTS.map((q) => (
                    <div
                      key={q.dungeonId}
                      className="rounded-lg bg-[#0C1116] border border-[#232E38] p-2 space-y-0.5"
                    >
                      <div className="flex items-center justify-between gap-1 text-[10.5px] font-semibold text-[#F1F5F8]">
                        <span className="flex items-center gap-1.5 truncate">
                          <span
                            className="w-1.5 h-1.5 rounded-full shrink-0"
                            style={{ backgroundColor: q.accentHex }}
                          />
                          <span className="truncate">{q.bossName}</span>
                        </span>
                        <span className="font-mono text-[9.5px] text-[#94A3B8]">{q.compass}</span>
                      </div>
                      <div className="text-[10px] text-[#8C9FB0] truncate">{q.label}</div>
                    </div>
                  ))}
                </div>
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#CBD5E1]">Mythic dungeon &amp; boss tier</span>
                    <span className="font-mono text-[#FBBF24]">Lv.{templateMythicLevel}</span>
                  </div>
                  <div
                    role="radiogroup"
                    aria-label="Template Mythic level"
                    className="grid grid-cols-5 gap-1 bg-[#0B0F13] p-1 rounded-lg border border-[#232E38]"
                  >
                    {MYTHIC_DIFFICULTY_LEVELS.map((tier) => {
                      const active = templateMythicLevel === tier.level;
                      return (
                        <button
                          key={tier.level}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => setTemplateMythicLevel(tier.level)}
                          className={`py-1 text-[10.5px] font-mono font-bold rounded cursor-pointer ${
                            active ? 'text-[#050A0E]' : 'text-[#94A3B8] hover:text-[#F1F5F8]'
                          }`}
                          style={active ? { backgroundColor: tier.accentHex } : undefined}
                        >
                          {tier.level}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="flex items-center justify-between gap-2 text-xs text-[#CBD5E1] cursor-pointer select-none">
                    <span>Normal dungeons spawn naturally across world</span>
                    <input
                      type="checkbox"
                      checked={includeTemplateWorldGen}
                      onChange={(e) => setIncludeTemplateWorldGen(e.target.checked)}
                      className="w-4 h-4 accent-[#F59E0B] cursor-pointer"
                    />
                  </label>
                  <p className="text-[10.5px] text-[#94A3B8] leading-snug">
                    Each of the 4 Mythic Dungeons is guarded to spawn only once per world.
                  </p>
                </div>
              </section>
            )}

          {/* Whole World Specific Controls */}
          {scope === 'whole_world' && config.templateId !== 'amplified_mythic' && (
            <section className="p-4 sm:p-5 space-y-3">
              <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                Infinite World Generation
              </h3>

              <label className="flex items-center justify-between gap-2 text-xs text-[#CBD5E1] cursor-pointer select-none">
                <span>Mix all 6 biome families across world</span>
                <input
                  type="checkbox"
                  checked={allBiomes}
                  onChange={(e) => setAllBiomes(e.target.checked)}
                  className="w-4 h-4 accent-[#22C55E] cursor-pointer"
                />
              </label>

              <div className="space-y-1.5">
                <span className="text-xs text-[#CBD5E1]">Structure spawn rate</span>
                <div
                  role="radiogroup"
                  aria-label="Structure spawn rate"
                  className="grid grid-cols-3 gap-1 bg-[#0B0F13] p-1 rounded-lg border border-[#232E38]"
                >
                  {RARITY_OPTIONS.map((opt) => {
                    const active = rarity === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setRarity(opt.id)}
                        className={`py-1.5 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#22C55E]/20 text-[#86EFAC] border border-[#22C55E]/40'
                            : 'text-[#8C9FB0] hover:text-[#F1F5F8] border border-transparent'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <p className="text-[11px] text-[#7E92A4] leading-relaxed">
                Activate on any new Bedrock survival world (no experimental toggles needed) — works
                everywhere you travel, infinitely.
              </p>
            </section>
          )}

          {/* Dungeon Theme & Rooms (Auto Dungeon mode) */}
          {scope === 'dungeon' && (
            <section className="p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                  Dungeon Architecture
                </h3>
                <span className="text-[11px] font-mono text-[#64748B]">3 themes</span>
              </div>
              <div className="space-y-2">
                {DUNGEON_THEMES.map((t) => {
                  const active = t.id === dungeonTheme;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setDungeonTheme(t.id)}
                      aria-pressed={active}
                      className={`w-full text-left p-2.5 rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#17212B] border-[#22C55E]/70'
                          : 'bg-[#0F151A] border-[#222C36] hover:border-[#344352]'
                      }`}
                    >
                      <div className="font-display text-sm font-semibold text-[#F1F5F8] flex items-center gap-2">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: t.accentHex }}
                          aria-hidden="true"
                        />
                        {t.label}
                      </div>
                      <p className="text-[11px] text-[#8C9FB0] mt-0.5 pl-4 leading-snug">
                        {t.description}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="pt-1 space-y-1.5">
                <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                  Generated Chambers ({autoDungeon.rooms.length})
                </div>
                <ul className="space-y-1">
                  {autoDungeon.rooms.map((r) => {
                    const chestCnt = autoDungeon.chestPlacements.filter(
                      (c) => c.roomKind === r.kind
                    ).length;
                    return (
                      <li
                        key={`${r.kind}-${r.x0}-${r.z0}`}
                        className="flex items-center justify-between text-[11.5px]"
                      >
                        <span className="text-[#CBD5E1]">{r.label}</span>
                        <span className="font-mono text-[10.5px] text-[#7E92A4]">
                          {chestCnt > 0 ? `${chestCnt} chest${chestCnt === 1 ? '' : 's'}` : 'clear'}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </section>
          )}

          {/* Mythic Dungeons Realm Selector (reference image quadrants!) */}
          {scope === 'mythic' && (
            <section className="p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                  Mythic Realms
                </h3>
                <span className="text-[11px] font-mono text-[#64748B]">Structures only</span>
              </div>
              <div className="space-y-2">
                {MYTHIC_DUNGEONS.map((m) => {
                  const active = m.id === mythicId;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setMythicId(m.id);
                        setExportNotice(null);
                        setExportError(null);
                      }}
                      aria-pressed={active}
                      className={`w-full text-left rounded-xl border overflow-hidden transition-colors cursor-pointer ${
                        active ? 'bg-[#17212B]' : 'bg-[#0F151A] border-[#222C36] hover:border-[#344352]'
                      }`}
                      style={active ? { borderColor: `${m.accentHex}B3` } : undefined}
                    >
                      <div className="flex items-stretch gap-3 p-2">
                        <div
                          aria-hidden="true"
                          className="w-20 h-16 shrink-0 rounded-lg border border-[#232E38] bg-[#0B0F13] bg-no-repeat"
                          style={{
                            backgroundImage: `url(${MYTHIC_REFERENCE_IMAGE})`,
                            backgroundSize: '248% 248%',
                            backgroundPosition: m.referencePosition,
                          }}
                        />
                        <div className="min-w-0 flex-1 py-0.5">
                          <div className="font-display text-sm font-semibold text-[#F1F5F8] flex items-center gap-1.5">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: m.accentHex }}
                              aria-hidden="true"
                            />
                            <span className="truncate">{m.name}</span>
                          </div>
                          <div className="text-[10.5px] font-mono text-[#8C9FB0] truncate">
                            {m.subtitle}
                          </div>
                          <p className="text-[10.5px] text-[#7E92A4] mt-0.5 line-clamp-2 leading-tight">
                            {m.highlights[0]} · {m.highlights[1]}
                          </p>
                        </div>
                      </div>
                      {active && (
                        <div className="px-3 pb-2.5 pt-1 border-t border-[#1F2933] space-y-1">
                          <p className="text-[11px] text-[#CBD5E1] leading-snug">{m.tagline}</p>
                          <ul className="grid grid-cols-1 gap-0.5 pt-0.5 text-[10.5px] text-[#94A3B8]">
                            {m.highlights.map((h) => (
                              <li key={h} className="truncate">
                                • {h}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
              <div className="rounded-lg border border-[#3B2A52] bg-[#161221] p-2.5 space-y-1.5">
                <div className="text-[11px] font-semibold text-[#E9D5FF]">
                  Chakra Upgrade Order
                </div>
                <p className="text-[10.5px] text-[#C4B5FD] leading-snug">
                  7 Chakras → 1. Ancient → 2. Asura → 3. Shaiva → 4. Vaishnava
                </p>
                {onOpenChakras && (
                  <button
                    type="button"
                    onClick={onOpenChakras}
                    className="w-full py-1.5 px-2.5 rounded-md bg-[#7C3AED] hover:bg-[#6D28D9] text-[11px] font-semibold text-[#FAF5FF] transition-colors cursor-pointer"
                  >
                    Open 7 Chakras &amp; Export One .mcaddon
                  </button>
                )}
              </div>
              <p className="text-[10.5px] text-[#7E92A4] leading-snug">
                Boss entities are intentionally disabled for now — each dungeon includes an empty interior arena &amp; treasure chests ready for future bosses.
              </p>
            </section>
          )}

          {/* 1. World Archetypes (Whole World & Region modes) */}
          {scope !== 'dungeon' && scope !== 'mythic' && (
            <section className="p-4 sm:p-5 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                  {scope === 'whole_world' ? 'Preview Biome' : 'World Archetype'}
                </h3>
                <span className="text-[11px] font-mono text-[#64748B]">6 presets</span>
              </div>

              <div className="space-y-2">
                {WORLD_TEMPLATES.map((tpl) => {
                  const active = tpl.id === config.templateId;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => handleSelectTemplate(tpl.id)}
                      aria-pressed={active}
                      className={`w-full text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#17212B] border-[#22C55E]/70'
                          : 'bg-[#0F151A] border-[#222C36] hover:border-[#344352]'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-display text-sm font-semibold text-[#F1F5F8] flex items-center gap-2">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: tpl.accentHex }}
                            aria-hidden="true"
                          />
                          {tpl.name}
                        </span>
                        <span className="text-[10.5px] font-mono text-[#8C9FB0] uppercase">
                          {tpl.recommendedDifficulty}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#7E92A4] mt-0.5 pl-4">
                        {tpl.biomeLabel} · {tpl.inspiredBy}
                      </div>
                      {active && (
                        <p className="text-[11.5px] text-[#CBD5E1] mt-1.5 pl-4 leading-relaxed">
                          {tpl.summary}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* 2. Difficulty: 10-Level Mythic Matrix OR 4-Tier Survival Selector */}
          {scope === 'mythic' ? (
            <section className="p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                  10 Difficulty Levels
                </h3>
                <span
                  className="text-[11px] font-mono font-semibold px-1.5 py-0.5 rounded bg-[#0B0F13] border border-[#232E38]"
                  style={{ color: activeMythicLevelMeta.accentHex }}
                >
                  Lv.{mythicLevel} · {activeMythicLevelMeta.rankName}
                </span>
              </div>

              <div
                role="radiogroup"
                aria-label="Mythic dungeon difficulty level"
                className="grid grid-cols-5 gap-1 bg-[#0B0F13] p-1 rounded-lg border border-[#232E38]"
              >
                {MYTHIC_DIFFICULTY_LEVELS.map((tier) => {
                  const active = mythicLevel === tier.level;
                  return (
                    <button
                      key={tier.level}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      title={`Level ${tier.level}: ${tier.rankName} — ${tier.fortificationSummary}`}
                      onClick={() => setMythicLevel(tier.level)}
                      className={`py-1.5 text-[11px] font-mono font-bold rounded-md transition-colors cursor-pointer ${
                        active ? 'text-[#050A0E]' : 'text-[#94A3B8] hover:text-[#F1F5F8] hover:bg-[#171F27]'
                      }`}
                      style={active ? { backgroundColor: tier.accentHex } : undefined}
                    >
                      {tier.level}
                    </button>
                  );
                })}
              </div>

              {/* Compact Level Stats & Fortification Upgrade */}
              <div className="grid grid-cols-3 gap-1.5 text-center">
                <div className="rounded-md bg-[#0C1116] border border-[#232E38] py-1.5 px-1">
                  <div className="text-[9.5px] uppercase tracking-wider text-[#7E92A4]">Boss HP</div>
                  <div className="text-xs font-mono font-bold text-[#F1F5F8] tabular-nums">
                    {activeMythicLevelMeta.bossHpMult.toFixed(1)}×
                  </div>
                </div>
                <div className="rounded-md bg-[#0C1116] border border-[#232E38] py-1.5 px-1">
                  <div className="text-[9.5px] uppercase tracking-wider text-[#7E92A4]">Boss DMG</div>
                  <div className="text-xs font-mono font-bold text-[#F1F5F8] tabular-nums">
                    {activeMythicLevelMeta.bossDmgMult.toFixed(2)}×
                  </div>
                </div>
                <div className="rounded-md bg-[#0C1116] border border-[#232E38] py-1.5 px-1">
                  <div className="text-[9.5px] uppercase tracking-wider text-[#7E92A4]">Chests</div>
                  <div className="text-xs font-mono font-bold text-[#F1F5F8] tabular-nums">
                    {mythicDungeon.chestPlacements.length}
                  </div>
                </div>
              </div>

              <div className="rounded-lg bg-[#0C1116] border border-[#232E38] p-2.5 space-y-1">
                <div className="flex items-center justify-between text-[10.5px]">
                  <span className="font-semibold text-[#CBD5E1]">Structure Upgrade</span>
                  <span className="font-mono text-[#7E92A4]">{activeMythicLevelMeta.recommendedGear}</span>
                </div>
                <p className="text-[11px] text-[#94A3B8] leading-snug">
                  {activeMythicLevelMeta.fortificationSummary}
                </p>
              </div>

              {/* Live 10-Level Loot Preview */}
              {config.includeLoot && (
                <div className="bg-[#0C1116] border border-[#232E38] rounded-lg p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[10.5px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                    <span>Chest Loot · Lv.{mythicLevel}</span>
                    <span className="font-mono text-[9.5px] text-[#64748B]">30 tables bundled</span>
                  </div>
                  {(
                    [
                      {
                        label: `Boss Sanctum (${activeMythicLevelMeta.bossChestCount})`,
                        rolls: activeMythicLevelMeta.rollsRange.boss,
                        items: activeMythicLevelMeta.lootHighlights.boss,
                      },
                      {
                        label: `Vault Alcoves (${activeMythicLevelMeta.dungeonChestCount})`,
                        rolls: activeMythicLevelMeta.rollsRange.dungeon,
                        items: activeMythicLevelMeta.lootHighlights.dungeon,
                      },
                      {
                        label: `Supply Barrels (${activeMythicLevelMeta.supplyBarrelCount})`,
                        rolls: activeMythicLevelMeta.rollsRange.supply,
                        items: activeMythicLevelMeta.lootHighlights.supply,
                      },
                    ] as const
                  ).map((row) => (
                    <div key={row.label} className="space-y-0.5">
                      <div className="flex items-baseline justify-between gap-2 text-[11px]">
                        <span className="font-medium text-[#E2E8F0]">{row.label}</span>
                        <span className="font-mono text-[10px] text-[#7E92A4]">
                          {row.rolls[0]}–{row.rolls[1]} rolls
                        </span>
                      </div>
                      <p className="text-[11px] text-[#8C9FB0] leading-snug">
                        {row.items.join(' · ')}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          ) : (
            <section className="p-4 sm:p-5 space-y-3">
              <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                Survival Difficulty &amp; Loot
              </h3>
              <div
                role="radiogroup"
                aria-label="Survival difficulty"
                className="grid grid-cols-4 gap-1 bg-[#0B0F13] p-1 rounded-lg border border-[#232E38]"
              >
                {DIFFICULTY_ORDER.map((diffId) => {
                  const prof = DIFFICULTY_PROFILES[diffId];
                  const active = config.difficulty === diffId;
                  return (
                    <button
                      key={diffId}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setConfig((prev) => ({ ...prev, difficulty: diffId }))}
                      className={`py-1.5 text-[11px] font-semibold rounded-md transition-colors cursor-pointer ${
                        active ? 'text-[#051008]' : 'text-[#8C9FB0] hover:text-[#F1F5F8]'
                      }`}
                      style={active ? { backgroundColor: prof.accentHex } : undefined}
                    >
                      {prof.label}
                    </button>
                  );
                })}
              </div>
              <p className="text-[11.5px] text-[#94A3B8] leading-snug">{diffMeta.tagline}</p>

              {/* Live Bedrock chest loot table preview for active difficulty */}
              {config.includeLoot && (
                <div className="bg-[#0C1116] border border-[#232E38] rounded-lg p-3 space-y-2.5">
                  <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[#94A3B8]">
                    Embedded Chest Loot · {diffMeta.label}
                  </div>
                  {lootPreview.map((tier) => (
                    <div key={tier.tier} className="space-y-0.5">
                      <div className="flex items-baseline justify-between gap-2 text-[11px]">
                        <span className="font-medium text-[#E2E8F0]">{tier.label}</span>
                        <span className="font-mono text-[10px] text-[#7E92A4]">{tier.rollsText}</span>
                      </div>
                      <p className="text-[11px] text-[#8C9FB0] leading-snug">
                        {tier.highlights.join(' · ')}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* 3. Seed & Terrain Controls */}
          {scope !== 'mythic' && (
          <section className="p-4 sm:p-5 space-y-3.5">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="cw-seed" className="text-xs font-medium text-[#CBD5E1]">
                  {scope === 'whole_world' ? 'Recommended world seed' : 'World seed'}
                </label>
                <button
                  type="button"
                  onClick={handleRandomSeed}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#4ADE80] hover:text-[#86EFAC] cursor-pointer"
                >
                  <Dices className="w-3.5 h-3.5" aria-hidden="true" />
                  Random
                </button>
              </div>
              <input
                id="cw-seed"
                type="number"
                value={config.seed}
                onChange={(e) =>
                  setConfig((prev) => ({
                    ...prev,
                    seed: Number.isFinite(Number(e.target.value)) ? Number(e.target.value) : 0,
                  }))
                }
                className="w-full px-3 py-1.5 text-sm font-mono text-[#F1F5F8] bg-[#0B0F13] border border-[#283440] rounded-lg focus:outline-none focus:border-[#22C55E]"
              />
            </div>

            {scope === 'region' && (
              <>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#CBD5E1] font-medium">Footprint size</span>
                    <span className="font-mono text-[#8C9FB0] tabular-nums">
                      {config.size} × {config.size} blocks
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1 bg-[#0B0F13] p-1 rounded-lg border border-[#232E38]">
                    {WORLD_SIZES.map((sz) => {
                      const active = config.size === sz;
                      return (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => setConfig((prev) => ({ ...prev, size: sz }))}
                          className={`py-1.5 text-xs font-mono font-semibold rounded-md transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#22C55E]/20 text-[#86EFAC] border border-[#22C55E]/40'
                              : 'text-[#8C9FB0] hover:text-[#F1F5F8] border border-transparent'
                          }`}
                        >
                          {sz}²
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="cw-relief" className="text-[#CBD5E1]">
                      Mountain relief
                    </label>
                    <span className="font-mono text-[#8C9FB0] tabular-nums">{config.relief}%</span>
                  </div>
                  <input
                    id="cw-relief"
                    type="range"
                    min={20}
                    max={100}
                    value={config.relief}
                    onChange={(e) =>
                      setConfig((prev) => ({ ...prev, relief: Number(e.target.value) }))
                    }
                    className="w-full accent-[#22C55E] cursor-pointer"
                  />
                </div>

                {config.templateId !== 'shattered_skies' && (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <label htmlFor="cw-water" className="text-[#CBD5E1]">
                        {config.templateId === 'obsidian_citadel'
                          ? 'Magma moat level'
                          : 'Water level'}
                      </label>
                      <span className="font-mono text-[#8C9FB0] tabular-nums">
                        {config.waterLevel === 0 ? 'Off' : `${config.waterLevel}%`}
                      </span>
                    </div>
                    <input
                      id="cw-water"
                      type="range"
                      min={0}
                      max={60}
                      value={config.waterLevel}
                      onChange={(e) =>
                        setConfig((prev) => ({ ...prev, waterLevel: Number(e.target.value) }))
                      }
                      className="w-full accent-[#22C55E] cursor-pointer"
                    />
                  </div>
                )}
              </>
            )}
          </section>

          )}

          {/* 4. World Features (show loot toggle in Auto Dungeon / Mythic; full list in World/Region modes) */}
          <section className="p-4 sm:p-5 space-y-2.5">
            <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
              {scope === 'dungeon' || scope === 'mythic' ? 'Dungeon Options' : 'Features & Landmarks'}
            </h3>
            <div className="space-y-2 text-xs text-[#CBD5E1]">
              {scope !== 'dungeon' && scope !== 'mythic' && (
                <>
                  <label className="flex items-center justify-between gap-2 cursor-pointer select-none">
                    <span>Custom groves &amp; standing trees</span>
                    <input
                      type="checkbox"
                      checked={config.includeTrees}
                      onChange={(e) =>
                        setConfig((prev) => ({ ...prev, includeTrees: e.target.checked }))
                      }
                      className="w-4 h-4 accent-[#22C55E] cursor-pointer"
                    />
                  </label>
                  <label className="flex items-center justify-between gap-2 cursor-pointer select-none">
                    <span>Watchtowers, cabins, pyramids &amp; keeps</span>
                    <input
                      type="checkbox"
                      checked={config.includeStructures}
                      onChange={(e) =>
                        setConfig((prev) => ({ ...prev, includeStructures: e.target.checked }))
                      }
                      className="w-4 h-4 accent-[#22C55E] cursor-pointer"
                    />
                  </label>
                  <label className="flex items-center justify-between gap-2 cursor-pointer select-none">
                    <span>Underground crypts &amp; boss arenas</span>
                    <input
                      type="checkbox"
                      checked={config.includeDungeons}
                      onChange={(e) =>
                        setConfig((prev) => ({ ...prev, includeDungeons: e.target.checked }))
                      }
                      className="w-4 h-4 accent-[#22C55E] cursor-pointer"
                    />
                  </label>
                  {scope === 'whole_world' ? (
                    <label className="flex items-center justify-between gap-2 cursor-pointer select-none">
                      <span>Floating sky shrine islands (Y 118+)</span>
                      <input
                        type="checkbox"
                        checked={includeSkyIslands}
                        onChange={(e) => setIncludeSkyIslands(e.target.checked)}
                        className="w-4 h-4 accent-[#22C55E] cursor-pointer"
                      />
                    </label>
                  ) : (
                    <label className="flex items-center justify-between gap-2 cursor-pointer select-none">
                      <span>Plunging waterfalls</span>
                      <input
                        type="checkbox"
                        checked={config.includeWaterfalls}
                        onChange={(e) =>
                          setConfig((prev) => ({ ...prev, includeWaterfalls: e.target.checked }))
                        }
                        className="w-4 h-4 accent-[#22C55E] cursor-pointer"
                      />
                    </label>
                  )}
                </>
              )}
              <label className="flex items-center justify-between gap-2 cursor-pointer select-none">
                <span>
                  {scope === 'dungeon' || scope === 'mythic'
                    ? 'Fill chests & barrels with difficulty loot'
                    : 'Loot chests, barrels & ender chests'}
                </span>
                <input
                  type="checkbox"
                  checked={config.includeLoot}
                  onChange={(e) =>
                    setConfig((prev) => ({ ...prev, includeLoot: e.target.checked }))
                  }
                  className="w-4 h-4 accent-[#22C55E] cursor-pointer"
                />
              </label>
            </div>
          </section>

          {/* 5. Compatibility & Coordinates */}
          <section className="p-4 sm:p-5 space-y-3">
            {onGameCompatChange && (
              <div className="space-y-1.5">
                <label htmlFor="cw-compat" className="text-xs font-medium text-[#CBD5E1]">
                  Game compatibility
                </label>
                <select
                  id="cw-compat"
                  value={gameCompat}
                  onChange={(e) => onGameCompatChange(e.target.value as GameCompatMode)}
                  className="w-full px-2.5 py-1.5 text-xs text-[#F1F5F8] bg-[#0B0F13] border border-[#283440] rounded-lg focus:outline-none focus:border-[#22C55E]"
                >
                  {Object.values(GAME_COMPAT_PROFILES).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {scope !== 'dungeon' && scope !== 'mythic' && summary.pointsOfInterest.length > 0 && (
              <div className="space-y-1.5">
                <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                  Preview Landmarks
                </h3>
                <ul className="space-y-1.5">
                  {summary.pointsOfInterest.map((p, idx) => (
                    <li
                      key={`${p.kind}-${idx}`}
                      className="flex items-center justify-between gap-2 text-[11.5px]"
                    >
                      <span className="text-[#CBD5E1] flex items-center gap-1.5 truncate">
                        <MapPin className="w-3 h-3 text-[#22C55E] shrink-0" aria-hidden="true" />
                        <span className="truncate">{p.label}</span>
                      </span>
                      <span className="font-mono text-[10.5px] text-[#7E92A4] tabular-nums shrink-0">
                        ~{p.x} ~{p.y} ~{p.z}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </div>
      </aside>

      {/* Main 3D / 2D Interactive Viewport */}
      <main className="flex-1 flex flex-col min-w-0 min-h-[380px] lg:min-h-0">
        <div className="shrink-0 px-4 py-2.5 bg-[#0E1318] border-b border-[#232E38] flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="font-display text-sm sm:text-base font-semibold text-[#F1F5F8] truncate">
              {scope === 'whole_world'
                ? `${allBiomes ? 'Whole World' : templateMeta.name} — ${diffMeta.label}`
                : scope === 'dungeon'
                  ? `${activeThemeMeta.label} Dungeon — ${diffMeta.label}`
                  : scope === 'mythic'
                    ? `${activeMythicMeta.name} — Lv.${mythicLevel} ${activeMythicLevelMeta.rankName}`
                    : templateMeta.name}
            </h1>
            <p className="text-[11px] font-mono text-[#8C9FB0] truncate">
              {scope === 'whole_world'
                ? `Infinite Bedrock world-gen · ${allBiomes ? 'All 6 biome sets' : templateMeta.biomeLabel} · Auto dungeons & loot included`
                : scope === 'dungeon'
                  ? `${autoDungeon.summaryText} · ${activeGrid.sizeX}×${activeGrid.sizeY}×${activeGrid.sizeZ} · Seed ${config.seed}`
                  : scope === 'mythic'
                    ? `${activeGrid.sizeX}×${activeGrid.sizeY}×${activeGrid.sizeZ} · ${activeGrid.blockCount.toLocaleString()} blocks · ${mythicDungeon.chestPlacements.length} loot chests · 10 tiers bundled · No boss`
                    : `${templateMeta.biomeLabel} · ${diffMeta.label} · ${activeGrid.sizeX}×${activeGrid.sizeY}×${activeGrid.sizeZ} · ${activeGrid.blockCount.toLocaleString()} blocks`}
            </p>
          </div>
          <span className="text-[11px] text-[#94A3B8] hidden sm:inline">
            {scope === 'dungeon'
              ? `Loot tables scaled to ${diffMeta.label}`
              : scope === 'mythic'
                ? `Boss-ready · HP ${activeMythicLevelMeta.bossHpMult.toFixed(1)}× · DMG ${activeMythicLevelMeta.bossDmgMult.toFixed(2)}×`
                : `Inspired by ${templateMeta.inspiredBy}`}
          </span>
        </div>

        <div className="flex-1 relative min-h-[360px]">
          <VoxelViewport3D
            grid={activeGrid}
            showGridFloor={showGridFloor}
            onToggleGridFloor={() => setShowGridFloor((v) => !v)}
            viewMode={viewMode}
            onChangeViewMode={setViewMode}
            maxLayer={maxLayer}
            onChangeMaxLayer={setMaxLayer}
            children2D={<BlueprintView2D grid={activeGrid} showGrid={showGridFloor} />}
          />
        </div>
      </main>
    </div>
  );
}
