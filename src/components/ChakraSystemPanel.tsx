import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronRight,
  Compass,
  Copy,
  Download,
  Flame,
  Flower2,
  Globe,
  HeartHandshake,
  Image as ImageIcon,
  Lock,
  RotateCcw,
  Shield,
  Sparkles,
  Sun,
  Swords,
  Zap,
} from 'lucide-react';
import { GAME_COMPAT_PROFILES, type GameCompatMode } from '../mc/compat';
import {
  buildChakraMcAddon,
  canEnterDungeon,
  CHAKRA_BY_ID,
  CHAKRA_MEDALLION_ID,
  CHAKRA_MEDALLION_RECIPE,
  CHAKRAS,
  computeAlignmentStats,
  DEFAULT_CHAKRA_CONFIG,
  DUNGEON_PROGRESSION_ORDER,
  DUNGEON_PROGRESSION_STAGES,
  DUNGEON_STAGE_BY_ID,
  getAuraProfile,
  getEffectiveCooldownSec,
  REQUIRED_BOSS_LEVEL,
  type ChakraAddonConfig,
  type ChakraId,
} from '../mc/chakraSystem';
import { loadAllChakraAssets } from '../mc/chakraAssetLoader';
import {
  renderChakraMedallionIconUrl,
  renderChakraOrbIconUrl,
  renderChakraSealIconUrl,
} from '../mc/mcItemIcons';
import type { MythicDungeonId, MythicLevel } from '../mc/mythicDungeons';
import {
  formatDialogueLine,
  KALIYA_ATTACKS,
  KALIYA_BASE_DMG,
  KALIYA_BASE_HP,
  KALIYA_DIALOGUES,
  KALIYA_ENTITY_ID,
  KALIYA_PHASES,
  type DialogueLang,
} from '../mc/kaliyaNaag';
import {
  RAKTABIJA_ATTACKS,
  RAKTABIJA_AURA_ANIMS,
  RAKTABIJA_AURA_CAP,
  RAKTABIJA_BASE_DMG,
  RAKTABIJA_BASE_HP,
  RAKTABIJA_DIALOGUES,
  RAKTABIJA_ENTITY_ID,
  RAKTABIJA_PHASES,
  type RaktabijaAuraAnimId,
} from '../mc/raktabija';
import {
  MAHADEV_ANIM_STATES,
  MAHADEV_ATTACKS,
  MAHADEV_BASE_DMG,
  MAHADEV_BASE_HP,
  MAHADEV_DIALOGUES,
  MAHADEV_ENTITY_ID,
  MAHADEV_PHASES,
  MAHAVIRA_SWORD_ID,
  MAHAVIRA_SWORD_STATS,
  type MahadevAnimPreviewId,
} from '../mc/mahadev';
import { renderMahaviraSwordIconUrl } from '../mc/mahadevTexture';
import { MinecraftCraftingGrid } from './MinecraftCraftingGrid';
import { KaliyaAttackVisual } from './KaliyaAttackVisual';
import { MahaviraSwordShowcase } from './MahaviraSwordShowcase';
import { VishnuShowcase } from './VishnuShowcase';
import { BossArenasPreview } from './BossArenasPreview';
import { BossPosterGallery } from './BossPosterGallery';

interface ChakraSystemPanelProps {
  gameCompat?: GameCompatMode;
  onGameCompatChange?: (mode: GameCompatMode) => void;
  onInspectDungeon?: (dungeonId: MythicDungeonId) => void;
}

type FocusSelection =
  | { kind: 'chakra'; id: ChakraId }
  | { kind: 'medallion' }
  | { kind: 'stage'; id: MythicDungeonId }
  | { kind: 'boss'; id: 'kaliya_naag' | 'raktabija' | 'mahadev' | 'vishnu' };

const AURA_WISPS = [
  { cx: 56, cy: 332, r: 2.8, dur: '3.1s', delay: '0s' },
  { cx: 82, cy: 344, r: 2.2, dur: '3.7s', delay: '0.6s' },
  { cx: 108, cy: 350, r: 3.1, dur: '2.9s', delay: '1.1s' },
  { cx: 126, cy: 354, r: 2.0, dur: '3.4s', delay: '0.3s' },
  { cx: 154, cy: 354, r: 2.4, dur: '3.0s', delay: '1.4s' },
  { cx: 174, cy: 348, r: 3.0, dur: '3.6s', delay: '0.8s' },
  { cx: 198, cy: 342, r: 2.3, dur: '2.8s', delay: '1.8s' },
  { cx: 224, cy: 330, r: 2.7, dur: '3.3s', delay: '0.4s' },
  { cx: 70, cy: 292, r: 2.1, dur: '2.6s', delay: '1.2s' },
  { cx: 210, cy: 292, r: 2.2, dur: '2.7s', delay: '0.9s' },
  { cx: 95, cy: 266, r: 2.5, dur: '2.4s', delay: '1.6s' },
  { cx: 185, cy: 266, r: 2.5, dur: '2.5s', delay: '0.2s' },
  { cx: 118, cy: 238, r: 1.9, dur: '2.2s', delay: '1.9s' },
  { cx: 162, cy: 238, r: 1.9, dur: '2.3s', delay: '0.5s' },
] as const;

export function ChakraSystemPanel({
  gameCompat = 'universal',
  onGameCompatChange,
  onInspectDungeon,
}: ChakraSystemPanelProps) {
  const [config, setConfig] = useState<ChakraAddonConfig>(() => ({
    ...DEFAULT_CHAKRA_CONFIG,
    compat: gameCompat,
  }));
  const [unlockedChakras, setUnlockedChakras] = useState<ChakraId[]>([
    'root',
    'sacral',
    'solar',
    'heart',
    'throat',
    'third_eye',
    'crown',
  ]);
  const [claimedUpgrades, setClaimedUpgrades] = useState<MythicDungeonId[]>([]);
  const [completedLevels, setCompletedLevels] = useState<Record<MythicDungeonId, number>>({
    ancient: 0,
    asura: 0,
    shaiva: 0,
    vaishnava: 0,
  });
  const [selection, setSelection] = useState<FocusSelection>({ kind: 'chakra', id: 'crown' });
  const [lang, setLang] = useState<DialogueLang>('en');
  const [previewPlayerName, setPreviewPlayerName] = useState<string>('Warrior');
  const [selectedBossPhase, setSelectedBossPhase] = useState<1 | 2 | 3>(1);
  const [dialogueTab, setDialogueTab] = useState<'start' | 'midgame' | 'defeat' | 'surrender'>(
    'start'
  );
  const [raktabijaPhase, setRaktabijaPhase] = useState<1 | 2 | 3>(1);
  const [raktabijaDialogueTab, setRaktabijaDialogueTab] = useState<
    'start' | 'midgame' | 'defeat' | 'surrender' | 'departure'
  >('start');
  const [raktabijaAuraAnim, setRaktabijaAuraAnim] = useState<RaktabijaAuraAnimId>('aura_harvest');
  const [raktabijaAuraMeter, setRaktabijaAuraMeter] = useState<number>(48);
  const [mahadevPhase, setMahadevPhase] = useState<1 | 2 | 3>(1);
  const [mahadevDialogueTab, setMahadevDialogueTab] = useState<
    'start' | 'midgame' | 'final_phase' | 'blessing' | 'foreshadowing'
  >('start');
  const [mahadevAnimState, setMahadevAnimState] = useState<MahadevAnimPreviewId>('greeting');
  const [pulseSeq, setPulseSeq] = useState(0);
  const [pulseColor, setPulseColor] = useState('#A855F7');
  const [pulseY, setPulseY] = useState(9);
  const [exporting, setExporting] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    setConfig((prev) => (prev.compat === gameCompat ? prev : { ...prev, compat: gameCompat }));
  }, [gameCompat]);

  const orbUrls = useMemo(() => {
    const out = {} as Record<ChakraId, string>;
    for (const c of CHAKRAS) {
      out[c.id] = renderChakraOrbIconUrl(c.colorHex, c.rimHex, c.glowHex);
    }
    return out;
  }, []);

  const medallionUrl = useMemo(() => renderChakraMedallionIconUrl(), []);
  const mahaviraSwordUrl = useMemo(() => renderMahaviraSwordIconUrl(), []);

  const sealUrls = useMemo(() => {
    const out = {} as Record<MythicDungeonId, string>;
    for (const s of DUNGEON_PROGRESSION_STAGES) {
      out[s.dungeonId] = renderChakraSealIconUrl(s.accentHex, s.rimHex, s.glowHex);
    }
    return out;
  }, []);

  const stats = useMemo(
    () =>
      computeAlignmentStats(unlockedChakras, config.enableFullAlignmentBonus, claimedUpgrades),
    [unlockedChakras, config.enableFullAlignmentBonus, claimedUpgrades]
  );

  const aura = useMemo(() => getAuraProfile(stats), [stats]);

  const selectedChakra =
    selection.kind === 'chakra' ? CHAKRA_BY_ID[selection.id] : CHAKRA_BY_ID.crown;
  const selectedStage =
    selection.kind === 'stage' ? DUNGEON_STAGE_BY_ID[selection.id] : null;

  const triggerVisualPulse = (color: string, yPercent: number) => {
    setPulseColor(color);
    setPulseY(yPercent);
    setPulseSeq((n) => n + 1);
  };

  const toggleChakra = (id: ChakraId) => {
    const spec = CHAKRA_BY_ID[id];
    setUnlockedChakras((prev) => {
      if (prev.includes(id)) {
        // Removing a chakra seals the dungeon progression chain until all 7 are active again
        setClaimedUpgrades([]);
        return prev.filter((x) => x !== id);
      }
      triggerVisualPulse(spec.colorHex, spec.diagramY);
      return [...prev, id];
    });
  };

  const toggleStageClaim = (dungeonId: MythicDungeonId) => {
    const idx = DUNGEON_PROGRESSION_ORDER.indexOf(dungeonId);
    const stage = DUNGEON_STAGE_BY_ID[dungeonId];
    setClaimedUpgrades((prev) => {
      if (prev.includes(dungeonId)) {
        // Unclaiming a stage also unclaims later dependent stages
        return prev.filter((id) => DUNGEON_PROGRESSION_ORDER.indexOf(id) < idx);
      }
      if (!canEnterDungeon(dungeonId, unlockedChakras, prev)) {
        return prev;
      }
      triggerVisualPulse(stage.accentHex, 45);
      return [...prev, dungeonId];
    });
  };

  const handleAwakenAll = () => {
    setUnlockedChakras(CHAKRAS.map((c) => c.id));
    triggerVisualPulse('#A855F7', 9);
  };

  const handleClaimNextSeal = () => {
    if (unlockedChakras.length < CHAKRAS.length) {
      handleAwakenAll();
      return;
    }
    const nextId = DUNGEON_PROGRESSION_ORDER.find((id) => !claimedUpgrades.includes(id));
    if (!nextId) return;
    const stage = DUNGEON_STAGE_BY_ID[nextId];
    setClaimedUpgrades((prev) => [...prev, nextId]);
    setSelection({ kind: 'stage', id: nextId });
    triggerVisualPulse(stage.accentHex, 45);
  };

  const handleMaxAura = () => {
    setUnlockedChakras(CHAKRAS.map((c) => c.id));
    setClaimedUpgrades([...DUNGEON_PROGRESSION_ORDER]);
    setSelection({ kind: 'stage', id: 'vaishnava' });
    triggerVisualPulse('#F59E0B', 9);
  };

  const handleReset = () => {
    setUnlockedChakras([]);
    setClaimedUpgrades([]);
    setCompletedLevels({ ancient: 0, asura: 0, shaiva: 0, vaishnava: 0 });
  };

  const stepDungeonLevel = (id: MythicDungeonId, delta: number) => {
    setCompletedLevels((prev) => ({
      ...prev,
      [id]: Math.max(0, Math.min(REQUIRED_BOSS_LEVEL, prev[id] + delta)),
    }));
  };

  const setDungeonLevelExact = (id: MythicDungeonId, lvl: number) => {
    setCompletedLevels((prev) => ({
      ...prev,
      [id]: Math.max(0, Math.min(REQUIRED_BOSS_LEVEL, lvl)),
    }));
  };

  const triggerRaktabijaAuraAnim = (animId: RaktabijaAuraAnimId) => {
    const spec = RAKTABIJA_AURA_ANIMS.find((a) => a.id === animId);
    setRaktabijaAuraAnim(animId);
    if (spec) {
      setRaktabijaAuraMeter((prev) => Math.max(0, Math.min(RAKTABIJA_AURA_CAP, prev + spec.auraDelta)));
    }
  };

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      // Ignore clipboard failures in restricted iframes
    }
  };

  const handleExport = async () => {
    setExporting(true);
    setExportError(null);
    setExportNotice(null);
    try {
      const assets = await loadAllChakraAssets();
      const built = await buildChakraMcAddon(config, assets);
      const url = URL.createObjectURL(built.blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = built.filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 1200);

      setExportNotice(
        lang === 'hi'
          ? `डाउनलोड हुआ ${built.filename} — ${built.chakraCount} चक्र, ${built.upgradeSealCount} मुद्राएँ, सभी 4 बॉस (कालिया नाग, रक्तबीज, महादेव, भगवान विष्णु + आवाज़ संवाद), महावीर तलवार और सूर्यपुत्र कवच!`
          : `Downloaded ${built.filename} — ${built.chakraCount} Chakras, ${built.upgradeSealCount} Upgrade Seals, ALL 4 Bosses (Kaliya, Raktabija, Mahadev & Lord Vishnu with real Hindi voice lines), Mahavira Sword, Suryaputra Armour (5 powers), ${built.recipeCount} recipes${
              built.dungeonStructureCount > 0
                ? `, ${built.dungeonStructureCount} Mythic Dungeon structures & ${built.lootTableCount} loot tables`
                : ''
            }.`
      );
      window.setTimeout(() => setExportNotice(null), 12000);
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : 'Could not export the unified Chakras .mcaddon.'
      );
    } finally {
      setExporting(false);
    }
  };

  const activeCommand =
    selection.kind === 'boss'
      ? selection.id === 'vishnu'
        ? '/function bs_chakra/spawn_vishnu'
        : selection.id === 'mahadev'
          ? '/function bs_chakra/spawn_mahadev'
          : selection.id === 'raktabija'
            ? '/function bs_chakra/spawn_raktabija'
            : '/function bs_chakra/spawn_kaliya'
      : selection.kind === 'medallion'
        ? `/give @s ${CHAKRA_MEDALLION_ID}`
        : selection.kind === 'stage'
          ? `/function ${DUNGEON_STAGE_BY_ID[selection.id].enterFunction}`
          : `/give @s ${selectedChakra.itemId}`;

  const activeAccent =
    selection.kind === 'boss'
      ? selection.id === 'vishnu'
        ? '#FBBF24'
        : selection.id === 'mahadev'
          ? '#38BDF8'
          : selection.id === 'raktabija'
            ? '#EF4444'
            : '#A855F7'
      : selection.kind === 'stage' && selectedStage
        ? selectedStage.accentHex
        : selection.kind === 'medallion'
          ? '#F59E0B'
          : selectedChakra.colorHex;

  return (
    <div className="flex-1 flex flex-col-reverse lg:flex-row min-h-0">
      {/* Left Inspector Rail */}
      <aside
        aria-label="Chakra and Mythic Dungeon progression settings"
        className="w-full lg:w-[380px] shrink-0 bg-[#12181E] lg:border-r border-t lg:border-t-0 border-[#232E38] lg:overflow-y-auto pb-20 lg:pb-0"
      >
        <div className="divide-y divide-[#1F2933]">
          {/* Primary Header & Unified Export */}
          <section className="p-4 space-y-3 bg-[#0E1318]">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1">
                <h2 className="font-display text-base font-semibold text-[#F1F5F8] flex items-center gap-2">
                  <Flower2 className="w-4 h-4 text-[#A855F7] shrink-0" aria-hidden="true" />
                  <span>7 Chakras &amp; Mythic Path</span>
                </h2>
                <p className="text-[11.5px] text-[#8C9FB0] leading-snug">
                  {lang === 'hi' ? (
                    <>
                      एक ही ऐड-ऑन: सभी 7 चक्र जगाएँ, प्रत्येक कालकोठरी में लेवल 10 पूर्ण करें, फिर{' '}
                      <span className="text-[#E2E8F0]">कालिया नाग</span>,{' '}
                      <span className="text-[#E2E8F0]">रक्तबीज</span> और{' '}
                      <span className="text-[#E2E8F0]">महादेव</span> की परीक्षा पार करें।
                    </>
                  ) : (
                    <>
                      One unified add-on: activate 7 Chakras, clear Level 10 in each dungeon, face{' '}
                      <span className="text-[#E2E8F0]">Kaliya</span>,{' '}
                      <span className="text-[#E2E8F0]">Raktabija</span> &amp;{' '}
                      <span className="text-[#E2E8F0]">Mahadev</span>, then unlock{' '}
                      <span className="text-[#E2E8F0]">Vaishnava</span>.
                    </>
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] font-mono tabular-nums text-[#94A3B8]">
              <span>
                {stats.unlockedCount}/7 Chakras · {stats.tierLabel}
              </span>
              <span className="text-[#CBD5E1]">{claimedUpgrades.length}/4 Seals</span>
            </div>

            <button
              type="button"
              onClick={handleExport}
              disabled={exporting}
              className="w-full py-2.5 px-4 rounded-lg bg-[#A855F7] hover:bg-[#9333EA] disabled:opacity-60 text-[#FAF5FF] text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{exporting ? 'Building Unified .mcaddon…' : 'Export Unified .mcaddon'}</span>
            </button>

            {exportError && (
              <p className="text-[11px] text-[#FCA5A5] leading-snug">{exportError}</p>
            )}
            {exportNotice && (
              <p className="text-[11px] text-[#86EFAC] leading-snug">{exportNotice}</p>
            )}
          </section>

          {/* Step 0: All 7 Body Chakras Roster */}
          <section className="p-4 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-[#F1F5F8]">Step 0 · Seven Body Chakras</h3>
              <span className="text-[10.5px] font-mono tabular-nums text-[#7E92A4]">
                {stats.unlockedCount} of 7 active
              </span>
            </div>
            <div className="grid grid-cols-1 gap-1.5">
              {CHAKRAS.map((chakra) => {
                const isAwakened = unlockedChakras.includes(chakra.id);
                const isSelected = selection.kind === 'chakra' && selection.id === chakra.id;
                return (
                  <div
                    key={chakra.id}
                    className={`flex items-center gap-2 rounded-lg border p-2 transition-colors ${
                      isSelected
                        ? 'bg-[#19222C] border-[#3B4C5F]'
                        : 'bg-[#0F141A] border-[#1F2933] hover:border-[#2C3A48]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelection({ kind: 'chakra', id: chakra.id });
                        triggerVisualPulse(chakra.colorHex, chakra.diagramY);
                      }}
                      className="flex-1 flex items-center gap-2.5 text-left min-w-0 cursor-pointer"
                    >
                      <img
                        src={orbUrls[chakra.id]}
                        alt={`${chakra.englishName} orb`}
                        className={`w-7 h-7 shrink-0 transition-opacity ${
                          isAwakened ? 'opacity-100' : 'opacity-40 grayscale'
                        }`}
                        style={{ imageRendering: 'pixelated' }}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F1F5F8] truncate">
                          <span>{chakra.sanskritName}</span>
                          <span className="text-[10px] font-normal text-[#7E92A4]">
                            {chakra.shortLabel}
                          </span>
                        </div>
                        <div className="text-[10.5px] text-[#8C9FB0] truncate">
                          {chakra.element} · {chakra.ability.name}
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleChakra(chakra.id)}
                      aria-label={`${isAwakened ? 'Deactivate' : 'Activate'} ${chakra.englishName}`}
                      aria-pressed={isAwakened}
                      className={`px-2 py-1 rounded text-[10px] font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        isAwakened
                          ? 'bg-[#1A242D] text-[#E2E8F0] border-[#364758]'
                          : 'bg-transparent text-[#7E92A4] border-[#26323E] hover:text-[#E2E8F0]'
                      }`}
                    >
                      {isAwakened ? 'On' : 'Off'}
                    </button>
                  </div>
                );
              })}

              {/* Kundalini Lotus Core Medallion */}
              <button
                type="button"
                onClick={() => setSelection({ kind: 'medallion' })}
                className={`flex items-center gap-2.5 rounded-lg border p-2 text-left transition-colors cursor-pointer ${
                  selection.kind === 'medallion'
                    ? 'bg-[#19222C] border-[#D97706]/70'
                    : 'bg-[#0F141A] border-[#1F2933] hover:border-[#2C3A48]'
                }`}
              >
                <img
                  src={medallionUrl}
                  alt="Kundalini Lotus Core"
                  className="w-7 h-7 shrink-0"
                  style={{ imageRendering: 'pixelated' }}
                />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-[#FDE68A] truncate">
                    Kundalini Lotus Core
                  </div>
                  <div className="text-[10.5px] text-[#8C9FB0] truncate">
                    Use: fire burst · Sneak + Use: switch Chakra
                  </div>
                </div>
              </button>
            </div>
          </section>

          {/* Steps 1–4: Sequential Dungeon Upgrade Chain */}
          <section className="p-4 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-[#F1F5F8]">
                Steps 1–4 · Dungeon Upgrade Order
              </h3>
              <span className="text-[10.5px] font-mono text-[#7E92A4]">Sequential</span>
            </div>
            <div className="space-y-1.5">
              {DUNGEON_PROGRESSION_STAGES.map((stage) => {
                const open = canEnterDungeon(stage.dungeonId, unlockedChakras, claimedUpgrades);
                const claimed = claimedUpgrades.includes(stage.dungeonId);
                const selected = selection.kind === 'stage' && selection.id === stage.dungeonId;
                return (
                  <div
                    key={stage.dungeonId}
                    className={`rounded-lg border p-2.5 transition-colors ${
                      selected
                        ? 'bg-[#19222C] border-[#425568]'
                        : 'bg-[#0F141A] border-[#1F2933] hover:border-[#2D3C4B]'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelection({ kind: 'stage', id: stage.dungeonId })}
                        className="flex-1 flex items-center gap-2.5 text-left min-w-0 cursor-pointer"
                      >
                        <img
                          src={sealUrls[stage.dungeonId]}
                          alt={stage.upgradeName}
                          className={`w-7 h-7 shrink-0 ${
                            claimed ? 'opacity-100' : open ? 'opacity-90' : 'opacity-35 grayscale'
                          }`}
                          style={{ imageRendering: 'pixelated' }}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F1F5F8] truncate">
                            <span className="font-mono text-[10px] text-[#7E92A4]">
                              {stage.stageOrder}.
                            </span>
                            <span>{stage.dungeonName}</span>
                          </div>
                          <div className="text-[10.5px] text-[#8C9FB0] truncate">
                            +{stage.powerMultiplierPct}% power · -{stage.cooldownReductionPct}% CD
                            · Rank {stage.rankNumeral}
                          </div>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleStageClaim(stage.dungeonId)}
                        disabled={!open && !claimed}
                        className={`px-2 py-1 rounded text-[10px] font-medium border transition-colors whitespace-nowrap shrink-0 flex items-center gap-1 ${
                          claimed
                            ? 'bg-[#14532D]/40 border-[#22C55E]/50 text-[#86EFAC] cursor-pointer'
                            : open
                              ? 'bg-[#1E293B] border-[#475569] text-[#F1F5F8] hover:bg-[#273549] cursor-pointer'
                              : 'bg-transparent border-[#222E3A] text-[#5B6C7E] cursor-not-allowed'
                        }`}
                      >
                        {claimed ? (
                          <>
                            <Check className="w-3 h-3" aria-hidden="true" />
                            <span>Claimed</span>
                          </>
                        ) : open ? (
                          <>
                            <Sparkles className="w-3 h-3" aria-hidden="true" />
                            <span>Claim</span>
                          </>
                        ) : (
                          <>
                            <Lock className="w-3 h-3" aria-hidden="true" />
                            <span>Locked</span>
                          </>
                        )}
                      </button>
                    </div>
                    {stage.dungeonId === 'ancient' ? (
                      <button
                        type="button"
                        onClick={() => setSelection({ kind: 'boss', id: 'kaliya_naag' })}
                        className={`mt-2 w-full flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-[11px] font-medium transition-colors cursor-pointer ${
                          selection.kind === 'boss' && selection.id === 'kaliya_naag'
                            ? 'bg-[#A855F7]/20 border-[#A855F7]/70 text-[#F3E8FF]'
                            : 'bg-[#141022] border-[#3B2654] text-[#D8B4FE] hover:bg-[#1E1535]'
                        }`}
                      >
                        <span className="flex items-center gap-1.5 truncate">
                          <Swords className="w-3.5 h-3.5 text-[#C084FC] shrink-0" aria-hidden="true" />
                          <span className="truncate">
                            {lang === 'hi'
                              ? `बॉस 01: कालिया नाग (Lv.${completedLevels.ancient}/10)`
                              : `Boss 01: Kaliya Naag (Lv.${completedLevels.ancient}/10)`}
                          </span>
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      </button>
                    ) : stage.dungeonId === 'asura' ? (
                      <button
                        type="button"
                        onClick={() => setSelection({ kind: 'boss', id: 'raktabija' })}
                        className={`mt-2 w-full flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-[11px] font-medium transition-colors cursor-pointer ${
                          selection.kind === 'boss' && selection.id === 'raktabija'
                            ? 'bg-[#EF4444]/20 border-[#EF4444]/70 text-[#FEE2E2]'
                            : 'bg-[#210D12] border-[#591C26] text-[#FCA5A5] hover:bg-[#2F1118]'
                        }`}
                      >
                        <span className="flex items-center gap-1.5 truncate">
                          <Flame className="w-3.5 h-3.5 text-[#F87171] shrink-0" aria-hidden="true" />
                          <span className="truncate">
                            {lang === 'hi'
                              ? `बॉस 02: रक्तबीज (Lv.${completedLevels.asura}/10)`
                              : `Boss 02: Raktabija (Lv.${completedLevels.asura}/10)`}
                          </span>
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      </button>
                    ) : stage.dungeonId === 'shaiva' ? (
                      <button
                        type="button"
                        onClick={() => setSelection({ kind: 'boss', id: 'mahadev' })}
                        className={`mt-2 w-full flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-[11px] font-medium transition-colors cursor-pointer ${
                          selection.kind === 'boss' && selection.id === 'mahadev'
                            ? 'bg-[#38BDF8]/20 border-[#38BDF8]/70 text-[#E0F2FE]'
                            : 'bg-[#0C1D2B] border-[#1E4B6E] text-[#7DD3FC] hover:bg-[#12293D]'
                        }`}
                      >
                        <span className="flex items-center gap-1.5 truncate">
                          <Zap className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" aria-hidden="true" />
                          <span className="truncate">
                            {lang === 'hi'
                              ? `बॉस 03: महादेव (Lv.${completedLevels.shaiva}/10)`
                              : `Boss 03: Mahadev (Lv.${completedLevels.shaiva}/10)`}
                          </span>
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setSelection({ kind: 'boss', id: 'vishnu' })}
                        className={`mt-2 w-full flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-[11px] font-medium transition-colors cursor-pointer ${
                          selection.kind === 'boss' && selection.id === 'vishnu'
                            ? 'bg-[#F59E0B]/20 border-[#FBBF24]/80 text-[#FEF3C7]'
                            : 'bg-[#1C1408] border-[#614114] text-[#FDE68A] hover:bg-[#2B1F0C]'
                        }`}
                      >
                        <span className="flex items-center gap-1.5 truncate">
                          <Sun className="w-3.5 h-3.5 text-[#FBBF24] shrink-0" aria-hidden="true" />
                          <span className="truncate">
                            {lang === 'hi'
                              ? `बॉस 04: भगवान विष्णु (Lv.${completedLevels.vaishnava}/10)`
                              : `Boss 04: Lord Vishnu (Lv.${completedLevels.vaishnava}/10)`}
                          </span>
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Add-on Pack Options */}
          <section className="p-4 space-y-3">
            <h3 className="text-xs font-semibold text-[#F1F5F8]">Unified Pack Options</h3>
            <div className="space-y-2 text-[11.5px] text-[#CBD5E1]">
              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <span>Bundle 4 dungeon structures &amp; 30 loot tables</span>
                <input
                  type="checkbox"
                  checked={config.includeMythicDungeons}
                  onChange={(e) =>
                    setConfig((p) => ({ ...p, includeMythicDungeons: e.target.checked }))
                  }
                  className="accent-[#A855F7]"
                />
              </label>
              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <span>Passive Chakra aura effects</span>
                <input
                  type="checkbox"
                  checked={config.enablePassiveAuras}
                  onChange={(e) =>
                    setConfig((p) => ({ ...p, enablePassiveAuras: e.target.checked }))
                  }
                  className="accent-[#A855F7]"
                />
              </label>
              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <span>Active Elemental Burst skills</span>
                <input
                  type="checkbox"
                  checked={config.enableActiveBursts}
                  onChange={(e) =>
                    setConfig((p) => ({ ...p, enableActiveBursts: e.target.checked }))
                  }
                  className="accent-[#A855F7]"
                />
              </label>
              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <span>Survival crafting recipes</span>
                <input
                  type="checkbox"
                  checked={config.enableCrafting}
                  onChange={(e) => setConfig((p) => ({ ...p, enableCrafting: e.target.checked }))}
                  className="accent-[#A855F7]"
                />
              </label>
              <label className="flex items-center justify-between gap-2 cursor-pointer">
                <span>Boss-ready progress hooks</span>
                <input
                  type="checkbox"
                  checked={config.enableBossHook}
                  onChange={(e) => setConfig((p) => ({ ...p, enableBossHook: e.target.checked }))}
                  className="accent-[#A855F7]"
                />
              </label>
            </div>

            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[#94A3B8]">Bundled dungeon tier</span>
                <span className="font-mono tabular-nums text-[#E2E8F0]">
                  Lv.{config.dungeonStructureLevel}
                </span>
              </div>
              <input
                type="range"
                min={1}
                max={10}
                step={1}
                value={config.dungeonStructureLevel}
                onChange={(e) =>
                  setConfig((p) => ({
                    ...p,
                    dungeonStructureLevel: Number(e.target.value) as MythicLevel,
                  }))
                }
                aria-label="Bundled dungeon difficulty level"
                className="w-full accent-[#A855F7]"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[#94A3B8]">Base cooldown scale</span>
                <span className="font-mono tabular-nums text-[#E2E8F0]">
                  {config.cooldownScale.toFixed(1)}×
                </span>
              </div>
              <input
                type="range"
                min={0.5}
                max={2.0}
                step={0.1}
                value={config.cooldownScale}
                onChange={(e) =>
                  setConfig((p) => ({ ...p, cooldownScale: Number(e.target.value) }))
                }
                aria-label="Base cooldown scale"
                className="w-full accent-[#A855F7]"
              />
            </div>

            <label className="block space-y-1 pt-1">
              <span className="text-[11px] text-[#94A3B8]">Game compatibility</span>
              <select
                value={config.compat}
                onChange={(e) => {
                  const next = e.target.value as GameCompatMode;
                  setConfig((p) => ({ ...p, compat: next }));
                  onGameCompatChange?.(next);
                }}
                aria-label="Game compatibility"
                className="w-full rounded-md bg-[#0E1318] border border-[#2A3744] px-2.5 py-1.5 text-xs text-[#E2E8F0]"
              >
                {Object.values(GAME_COMPAT_PROFILES).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>
          </section>
        </div>
      </aside>

      {/* Main Interactive Two-Zone Stage */}
      <main className="flex-1 min-w-0 bg-[#0B0F14] overflow-y-auto p-4 sm:p-5 space-y-3.5">
        {/* Top Context Bar */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#1E2933] pb-3">
          <div className="space-y-1">
            <h1 className="font-display text-xl sm:text-2xl font-bold text-[#F8FAFC] tracking-tight">
              {lang === 'hi'
                ? 'सात चक्र और पौराणिक कालकोठरी मार्ग'
                : 'Seven Chakras & Mythic Dungeon Path'}
            </h1>
            <p className="text-xs text-[#8C9FB0]">
              {stats.nextGateLabel} ·{' '}
              {lang === 'hi'
                ? 'प्रत्येक कालकोठरी में लेवल 10 पूर्ण होने पर मुख्य बॉस प्रकट होता है · अंग्रेज़ी/हिन्दी संवाद'
                : 'Main Boss spawns after Level 10 in each dungeon · EN/HI world-entry selector'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {/* Live Bilingual English / Hindi Toggle */}
            <div
              role="group"
              aria-label="Dialogue language selector"
              className="flex items-center rounded-md border border-[#324150] bg-[#12181E] overflow-hidden"
            >
              <span className="px-2 py-1.5 text-[#8C9FB0] border-r border-[#24303D]" aria-hidden="true">
                <Globe className="w-3.5 h-3.5" />
              </span>
              <button
                type="button"
                onClick={() => setLang('en')}
                aria-pressed={lang === 'en'}
                className={`px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  lang === 'en'
                    ? 'bg-[#7C3AED] text-[#FAF5FF]'
                    : 'text-[#94A3B8] hover:text-[#F1F5F8]'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLang('hi')}
                aria-pressed={lang === 'hi'}
                className={`px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap border-l border-[#24303D] ${
                  lang === 'hi'
                    ? 'bg-[#7C3AED] text-[#FAF5FF]'
                    : 'text-[#94A3B8] hover:text-[#F1F5F8]'
                }`}
              >
                हिन्दी
              </button>
            </div>
            <button
              type="button"
              onClick={() => setSelection({ kind: 'boss', id: 'kaliya_naag' })}
              className={`px-3 py-1.5 rounded-md border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                selection.kind === 'boss' && selection.id === 'kaliya_naag'
                  ? 'border-[#C084FC] bg-[#A855F7]/25 text-[#FAF5FF]'
                  : 'border-[#581C87] bg-[#1A1026] hover:bg-[#27153A] text-[#E9D5FF]'
              }`}
            >
              <Swords className="w-3.5 h-3.5 text-[#C084FC]" aria-hidden="true" />
              <span>{lang === 'hi' ? 'कालिया नाग' : 'Boss 01: Kaliya'}</span>
            </button>
            <button
              type="button"
              onClick={() => setSelection({ kind: 'boss', id: 'raktabija' })}
              className={`px-3 py-1.5 rounded-md border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                selection.kind === 'boss' && selection.id === 'raktabija'
                  ? 'border-[#F87171] bg-[#EF4444]/25 text-[#FEF2F2]'
                  : 'border-[#7F1D1D] bg-[#240C10] hover:bg-[#331117] text-[#FECACA]'
              }`}
            >
              <Flame className="w-3.5 h-3.5 text-[#F87171]" aria-hidden="true" />
              <span>{lang === 'hi' ? 'रक्तबीज' : 'Boss 02: Raktabija'}</span>
            </button>
            <button
              type="button"
              onClick={() => setSelection({ kind: 'boss', id: 'mahadev' })}
              className={`px-3 py-1.5 rounded-md border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                selection.kind === 'boss' && selection.id === 'mahadev'
                  ? 'border-[#38BDF8] bg-[#0284C7]/30 text-[#E0F2FE]'
                  : 'border-[#0C4A6E] bg-[#081A28] hover:bg-[#0E283D] text-[#BAE6FD]'
              }`}
            >
              <Zap className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
              <span>{lang === 'hi' ? 'महादेव' : 'Boss 03: Mahadev'}</span>
            </button>
            <button
              type="button"
              onClick={() => setSelection({ kind: 'boss', id: 'vishnu' })}
              className={`px-3 py-1.5 rounded-md border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                selection.kind === 'boss' && selection.id === 'vishnu'
                  ? 'border-[#FBBF24] bg-[#F59E0B]/30 text-[#FEF9C3]'
                  : 'border-[#92400E] bg-[#211507] hover:bg-[#33200B] text-[#FDE68A]'
              }`}
            >
              <Sun className="w-3.5 h-3.5 text-[#FBBF24]" aria-hidden="true" />
              <span>{lang === 'hi' ? 'विष्णु व सूर्यपुत्र' : 'Boss 04: Vishnu'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                document
                  .getElementById('bs-boss-arenas-preview')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className="px-3 py-1.5 rounded-md border border-[#3B4E60] bg-[#131C26] hover:bg-[#1C2836] text-xs font-semibold text-[#E2E8F0] transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5"
            >
              <Compass className="w-3.5 h-3.5 text-[#FDE68A]" aria-hidden="true" />
              <span>{lang === 'hi' ? 'तीनों अखाड़े' : 'All 3 Arenas'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                document
                  .getElementById('bs-boss-posters')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className="px-3 py-1.5 rounded-md border border-[#F59E0B]/45 bg-[#231A0B] hover:bg-[#33250F] text-xs font-semibold text-[#FDE68A] transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5"
            >
              <ImageIcon className="w-3.5 h-3.5 text-[#F59E0B]" aria-hidden="true" />
              <span>{lang === 'hi' ? 'पोस्टर' : 'Posters'}</span>
            </button>
            <button
              type="button"
              onClick={handleAwakenAll}
              className="px-3 py-1.5 rounded-md border border-[#324150] bg-[#141B23] hover:bg-[#1B2530] text-xs font-medium text-[#E2E8F0] transition-colors cursor-pointer whitespace-nowrap"
            >
              {lang === 'hi' ? 'सभी 7 जगाएँ' : 'Awaken All 7'}
            </button>
            <button
              type="button"
              onClick={handleMaxAura}
              className="px-3 py-1.5 rounded-md border border-[#F59E0B]/50 bg-[#F59E0B]/15 hover:bg-[#F59E0B]/25 text-xs font-semibold text-[#FDE68A] transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5"
            >
              <Flame className="w-3.5 h-3.5 text-[#F59E0B]" aria-hidden="true" />
              <span>Max Aura V</span>
            </button>
            <button
              type="button"
              onClick={handleClaimNextSeal}
              disabled={claimedUpgrades.length === 4}
              className="px-3 py-1.5 rounded-md bg-[#7C3AED] hover:bg-[#6D28D9] disabled:opacity-45 text-xs font-medium text-[#FAF5FF] transition-colors cursor-pointer whitespace-nowrap"
            >
              {stats.unlockedCount < 7
                ? 'Unlock Ancient'
                : claimedUpgrades.length < 4
                  ? `Claim ${DUNGEON_PROGRESSION_STAGES[claimedUpgrades.length].dungeonName.split(' ')[0]}`
                  : 'Rank V Max'}
            </button>
            <button
              type="button"
              onClick={handleReset}
              aria-label="Reset chakra simulation"
              className="p-1.5 rounded-md border border-[#2C3A48] bg-[#12181E] hover:bg-[#1A242D] text-[#94A3B8] hover:text-[#F1F5F8] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* 5-Stage Horizontal Progression Strip */}
        <section
          aria-label="Dungeon unlock chain"
          className="grid grid-cols-2 sm:grid-cols-5 gap-2 items-stretch"
        >
          <button
            type="button"
            onClick={() => setSelection({ kind: 'chakra', id: 'crown' })}
            className={`rounded-lg border p-3 text-left transition-colors cursor-pointer ${
              stats.fullAlignment
                ? 'bg-[#17211B] border-[#22C55E]/50'
                : 'bg-[#11171E] border-[#26323F]'
            }`}
          >
            <div className="flex items-center justify-between text-[10.5px] font-mono text-[#8C9FB0]">
              <span>Step 0</span>
              <span>{stats.unlockedCount}/7</span>
            </div>
            <div className="mt-1 text-xs font-semibold text-[#F8FAFC]">7 Chakras</div>
            <div className="mt-0.5 text-[10.5px] text-[#94A3B8]">
              {stats.fullAlignment ? 'Aligned (I)' : 'Required first'}
            </div>
          </button>

          {DUNGEON_PROGRESSION_STAGES.map((stage) => {
            const open = canEnterDungeon(stage.dungeonId, unlockedChakras, claimedUpgrades);
            const claimed = claimedUpgrades.includes(stage.dungeonId);
            const active = selection.kind === 'stage' && selection.id === stage.dungeonId;
            return (
              <button
                key={stage.dungeonId}
                type="button"
                onClick={() => setSelection({ kind: 'stage', id: stage.dungeonId })}
                className={`rounded-lg border p-3 text-left transition-colors cursor-pointer ${
                  stage.stageOrder === 4 ? 'col-span-2 sm:col-span-1' : ''
                } ${
                  active
                    ? 'bg-[#1A222D] border-[#64748B]'
                    : claimed
                      ? 'bg-[#151D26] border-[#334155]'
                      : open
                        ? 'bg-[#131922] border-[#3A4A5C]'
                        : 'bg-[#0E1319] border-[#222D38] opacity-90'
                }`}
              >
                <div className="flex items-center justify-between text-[10.5px] font-mono">
                  <span style={{ color: open || claimed ? stage.accentHex : '#7E92A4' }}>
                    Step {stage.stageOrder}
                  </span>
                  <span className="text-[#94A3B8]">
                    {claimed ? 'Done' : open ? 'Open' : 'Locked'}
                  </span>
                </div>
                <div className="mt-1 text-xs font-semibold text-[#F8FAFC] truncate">
                  {stage.dungeonName.replace(' Dungeon', '')}
                </div>
                <div className="mt-0.5 text-[10.5px] text-[#94A3B8] truncate">
                  Rank {stage.rankNumeral} · +{stage.powerMultiplierPct}%
                </div>
              </button>
            );
          })}
        </section>

        {/* Main Split: Interactive Body Energy Spine + Detail & Crafting Deck */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          {/* Interactive Human Body Chakra Silhouette — Aura Farming Stage */}
          <div
            className="xl:col-span-5 xl:sticky xl:top-2 rounded-xl border bg-[#0B0F16] p-4 flex flex-col justify-between relative overflow-hidden min-h-[420px] transition-shadow duration-500"
            style={{
              borderColor:
                stats.upgradeRank >= 2 ? `${aura.primaryHex}88` : stats.fullAlignment ? '#22C55E55' : '#222E3A',
              boxShadow:
                stats.upgradeRank >= 2
                  ? `0 0 ${18 + stats.upgradeRank * 8}px ${aura.primaryHex}2E, inset 0 0 ${24 + stats.upgradeRank * 8}px ${aura.primaryHex}18`
                  : undefined,
            }}
          >
            {/* Dynamic rank-matched radial + pillar atmospheric aura backdrop */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 transition-opacity duration-500"
              style={{
                background: `radial-gradient(circle at 50% 42%, ${aura.primaryHex}${stats.upgradeRank >= 4 ? '38' : stats.upgradeRank >= 2 ? '2A' : '18'} 0%, ${aura.secondaryHex}14 42%, transparent 74%)`,
              }}
            />
            {stats.fullAlignment && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-[24%] top-6 bottom-10 rounded-full bs-aura-breath"
                style={{
                  ['--aura-breath-dur' as string]: `${aura.breathDurationSec}s`,
                  background: `radial-gradient(ellipse at 50% 56%, ${aura.primaryHex}33 0%, ${aura.glowHex}18 38%, transparent 72%)`,
                }}
              />
            )}

            <div className="flex items-start justify-between gap-2 relative z-10">
              <div className="space-y-0.5">
                <div className="text-xs font-semibold text-[#F8FAFC] flex items-center gap-1.5">
                  <Flame
                    className="w-3.5 h-3.5 shrink-0"
                    style={{ color: aura.primaryHex }}
                    aria-hidden="true"
                  />
                  <span>{aura.title}</span>
                </div>
                <div className="text-[10.5px] text-[#94A3B8]">{aura.subtitle}</div>
              </div>
              <div className="text-right font-mono tabular-nums shrink-0">
                <div
                  className="text-xs font-bold tracking-tight"
                  style={{ color: stats.upgradeRank >= 1 ? aura.glowHex : '#94A3B8' }}
                >
                  AURA {aura.auraScore}/100
                </div>
                <div className="text-[10px] text-[#7E92A4]">
                  Boss tier Lv.{stats.bossReadinessLevel}
                </div>
              </div>
            </div>

            {/* Thin luminous aura power bar */}
            <div className="relative z-10 mt-2 h-1 w-full rounded-full bg-[#161F29] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500 bs-aura-shimmer"
                style={{
                  width: `${aura.auraScore}%`,
                  background: `linear-gradient(90deg, ${aura.secondaryHex}, ${aura.primaryHex}, ${aura.glowHex})`,
                }}
              />
            </div>

            <div className="relative flex-1 flex items-center justify-center py-1">
              <svg
                viewBox="0 10 280 374"
                className="w-full max-w-[285px] h-[332px] select-none overflow-visible"
                role="img"
                aria-label="Interactive human body diagram with 7 clickable chakra centers and boss-grade aura"
              >
                <defs>
                  <linearGradient id="bsSushumna" x1="0" y1="1" x2="0" y2="0">
                    <stop offset="0%" stopColor="#EF4444" />
                    <stop offset="20%" stopColor="#F97316" />
                    <stop offset="36%" stopColor="#EAB308" />
                    <stop offset="52%" stopColor="#22C55E" />
                    <stop offset="68%" stopColor="#06B6D4" />
                    <stop offset="84%" stopColor="#6366F1" />
                    <stop offset="100%" stopColor="#A855F7" />
                  </linearGradient>
                  <linearGradient id="bsAuraBeam" x1="0" y1="1" x2="0" y2="0">
                    <stop offset="0%" stopColor={aura.primaryHex} stopOpacity="0" />
                    <stop offset="35%" stopColor={aura.primaryHex} stopOpacity="0.34" />
                    <stop offset="78%" stopColor={aura.glowHex} stopOpacity="0.28" />
                    <stop offset="100%" stopColor={aura.glowHex} stopOpacity="0" />
                  </linearGradient>
                  <radialGradient id="bsHaloCore" cx="50%" cy="50%" r="50%">
                    <stop offset="0%" stopColor={aura.glowHex} stopOpacity="0.45" />
                    <stop offset="55%" stopColor={aura.primaryHex} stopOpacity="0.18" />
                    <stop offset="100%" stopColor={aura.primaryHex} stopOpacity="0" />
                  </radialGradient>
                  <filter id="bsChakraGlow" x="-40%" y="-40%" width="180%" height="180%">
                    <feGaussianBlur stdDeviation="2.6" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                  <filter id="bsStrongAura" x="-50%" y="-50%" width="200%" height="200%">
                    <feGaussianBlur stdDeviation="3.4" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>

                {/* Layer 1: Expanding Ground Shockwaves beneath lotus seat */}
                {aura.showShockwave && (
                  <g pointerEvents="none">
                    <ellipse
                      cx="140"
                      cy="352"
                      rx="84"
                      ry="18"
                      fill="none"
                      stroke={aura.primaryHex}
                      strokeWidth="2"
                      className="bs-aura-ripple"
                      style={{ ['--aura-ripple-dur' as string]: `${aura.breathDurationSec}s` }}
                    />
                    <ellipse
                      cx="140"
                      cy="352"
                      rx="84"
                      ry="18"
                      fill="none"
                      stroke={aura.glowHex}
                      strokeWidth="1.2"
                      className="bs-aura-ripple"
                      style={{
                        ['--aura-ripple-dur' as string]: `${aura.breathDurationSec}s`,
                        animationDelay: `${(aura.breathDurationSec / 2).toFixed(2)}s`,
                      }}
                    />
                  </g>
                )}

                {/* Layer 2: Soft Core Halo Flare + Vertical Divine Aura Pillar */}
                <g pointerEvents="none">
                  <circle
                    cx="140"
                    cy="112"
                    r={stats.upgradeRank >= 4 ? 92 : stats.fullAlignment ? 74 : 48}
                    fill="url(#bsHaloCore)"
                    className={stats.fullAlignment ? 'bs-aura-breath' : undefined}
                    style={{ ['--aura-breath-dur' as string]: `${aura.breathDurationSec}s` }}
                  />
                  {stats.unlockedCount >= 3 && (
                    <path
                      d="M 88 358 L 106 18 L 174 18 L 192 358 Z"
                      fill="url(#bsAuraBeam)"
                      opacity={stats.upgradeRank >= 3 ? 0.9 : 0.45}
                    />
                  )}
                </g>

                {/* Layer 3: Counter-Rotating Sacred Geometry Mandala & Rank Signature Halos */}
                <g pointerEvents="none">
                  {/* Outer ornate dashed mandala ring */}
                  <g
                    className={stats.fullAlignment ? 'bs-aura-spin-cw' : undefined}
                    style={{ ['--aura-spin-dur' as string]: `${aura.spinDurationSec}s` }}
                  >
                    <circle
                      cx="140"
                      cy="196"
                      r="122"
                      fill="none"
                      stroke={stats.fullAlignment ? aura.primaryHex : '#1E293B'}
                      strokeOpacity={stats.upgradeRank >= 3 ? 0.6 : stats.fullAlignment ? 0.42 : 0.7}
                      strokeWidth={stats.upgradeRank >= 4 ? 1.8 : 1.1}
                      strokeDasharray={stats.upgradeRank >= 2 ? '10 6 2 6' : '4 6'}
                    />
                    {stats.fullAlignment &&
                      Array.from({ length: Math.max(6, aura.haloSpokes) }).map((_, i) => {
                        const n = Math.max(6, aura.haloSpokes);
                        const deg = (360 / n) * i;
                        return (
                          <polygon
                            key={`outer-tip-${i}`}
                            points="140,66 135,79 145,79"
                            fill={i % 2 === 0 ? aura.glowHex : aura.primaryHex}
                            fillOpacity={stats.upgradeRank >= 4 ? 0.85 : 0.5}
                            transform={`rotate(${deg} 140 196)`}
                          />
                        );
                      })}
                  </g>

                  {/* Inner counter-rotating sacred star polygon */}
                  <g
                    className={stats.upgradeRank >= 2 ? 'bs-aura-spin-ccw' : undefined}
                    style={{ ['--aura-spin-dur' as string]: `${Math.max(8, aura.spinDurationSec * 0.78)}s` }}
                  >
                    <circle
                      cx="140"
                      cy="196"
                      r="92"
                      fill="none"
                      stroke={stats.upgradeRank >= 2 ? aura.secondaryHex : '#1E293B'}
                      strokeOpacity={stats.upgradeRank >= 2 ? 0.48 : 0.85}
                      strokeWidth="1.2"
                      strokeDasharray={stats.upgradeRank >= 3 ? '6 5' : undefined}
                    />
                    {stats.upgradeRank >= 2 && (
                      <>
                        <polygon
                          points="140,104 220,242 60,242"
                          fill="none"
                          stroke={aura.primaryHex}
                          strokeOpacity="0.4"
                          strokeWidth="1.2"
                        />
                        <polygon
                          points="140,288 60,150 220,150"
                          fill="none"
                          stroke={aura.glowHex}
                          strokeOpacity="0.34"
                          strokeWidth="1.1"
                        />
                      </>
                    )}
                  </g>

                  {/* Signature Crown Halo behind Head: Vaishnava 12-Spoke Sudarshana Chakra */}
                  {aura.showSudarshana && (
                    <g
                      className="bs-aura-spin-cw"
                      style={{ ['--aura-spin-dur' as string]: '9s' }}
                    >
                      <circle
                        cx="140"
                        cy="88"
                        r="55"
                        fill="none"
                        stroke="#F59E0B"
                        strokeOpacity="0.28"
                        strokeWidth="8"
                      />
                      <circle
                        cx="140"
                        cy="88"
                        r="54"
                        fill="none"
                        stroke="#FDE047"
                        strokeWidth="2.8"
                      />
                      <circle
                        cx="140"
                        cy="88"
                        r="44"
                        fill="none"
                        stroke="#F59E0B"
                        strokeWidth="1.8"
                        strokeDasharray="4 4"
                      />
                      {Array.from({ length: 12 }).map((_, i) => (
                        <g key={`sudar-${i}`} transform={`rotate(${i * 30} 140 88)`}>
                          <line
                            x1="140"
                            y1="38"
                            x2="140"
                            y2="58"
                            stroke="#FEF08A"
                            strokeWidth="2"
                          />
                          <polygon points="140,24 134,39 146,39" fill="#F59E0B" />
                        </g>
                      ))}
                    </g>
                  )}

                  {/* Signature Crown Halo: Shaiva Crescent Moon + Frost Crown */}
                  {aura.showCrescent && (
                    <g>
                      <path
                        d="M 102 68 A 40 40 0 1 0 178 68 A 33 33 0 1 1 102 68 Z"
                        fill="#38BDF8"
                        fillOpacity="0.28"
                        transform="scale(1.06) translate(-8 -5)"
                      />
                      <path
                        d="M 102 68 A 40 40 0 1 0 178 68 A 33 33 0 1 1 102 68 Z"
                        fill="#BAE6FD"
                        fillOpacity="0.92"
                      />
                      <circle
                        cx="140"
                        cy="88"
                        r="50"
                        fill="none"
                        stroke="#38BDF8"
                        strokeWidth="1.6"
                        strokeDasharray="8 6"
                        className="bs-aura-spin-ccw"
                        style={{ ['--aura-spin-dur' as string]: '13s' }}
                      />
                    </g>
                  )}

                  {/* Signature Asura / Void Crown Halo */}
                  {aura.showHalo && !aura.showSudarshana && !aura.showCrescent && (
                    <circle
                      cx="140"
                      cy="88"
                      r={stats.upgradeRank === 3 ? 48 : 42}
                      fill="none"
                      stroke={aura.glowHex}
                      strokeWidth={stats.upgradeRank === 3 ? 2.2 : 1.5}
                      strokeOpacity="0.72"
                      strokeDasharray={stats.upgradeRank === 3 ? '6 4' : '12 5'}
                      className="bs-aura-spin-cw"
                      style={{ ['--aura-spin-dur' as string]: `${Math.max(10, aura.spinDurationSec * 0.6)}s` }}
                    />
                  )}
                </g>

                {/* Layer 4: Rising Energy Flame Wisps */}
                {aura.wispCount > 0 && (
                  <g pointerEvents="none">
                    {AURA_WISPS.slice(0, aura.wispCount).map((w, i) => (
                      <circle
                        key={`wisp-${i}`}
                        cx={w.cx}
                        cy={w.cy}
                        r={w.r}
                        fill={i % 2 === 0 ? aura.glowHex : aura.primaryHex}
                        className="bs-aura-rise"
                        style={{
                          ['--aura-rise-dur' as string]: w.dur,
                          animationDelay: w.delay,
                        }}
                      />
                    ))}
                  </g>
                )}

                {/* Layer 5: Crackling Lightning / Divine Plasma Arcs (Rank III+) */}
                {aura.showLightning && (
                  <g pointerEvents="none" fill="none" strokeLinecap="round" strokeLinejoin="round">
                    <path
                      d="M 52 140 L 68 176 L 56 206 L 78 248 L 62 288"
                      stroke={aura.glowHex}
                      strokeWidth="2.1"
                      filter="url(#bsChakraGlow)"
                      className="bs-aura-bolt"
                      style={{ ['--aura-bolt-dur' as string]: '2.4s' }}
                    />
                    <path
                      d="M 228 134 L 210 174 L 224 210 L 198 250 L 218 292"
                      stroke={aura.primaryHex}
                      strokeWidth="2.2"
                      filter="url(#bsChakraGlow)"
                      className="bs-aura-bolt"
                      style={{ ['--aura-bolt-dur' as string]: '2.9s', animationDelay: '0.8s' }}
                    />
                    {stats.upgradeRank >= 4 && (
                      <path
                        d="M 86 78 L 104 106 L 90 128 M 194 74 L 176 104 L 190 126"
                        stroke={aura.glowHex}
                        strokeWidth="1.8"
                        className="bs-aura-bolt"
                        style={{ ['--aura-bolt-dur' as string]: '1.9s', animationDelay: '0.3s' }}
                      />
                    )}
                  </g>
                )}

                {/* Layer 6: Refined Meditating Silhouette with Rank Rim Aura */}
                <g
                  pointerEvents="none"
                  fill="#0D1219"
                  stroke={stats.fullAlignment ? aura.glowHex : '#2A3948'}
                  strokeOpacity={stats.upgradeRank >= 3 ? 0.92 : stats.fullAlignment ? 0.7 : 1}
                  strokeWidth={stats.upgradeRank >= 3 ? 2 : 1.5}
                  strokeLinejoin="round"
                  filter={stats.upgradeRank >= 3 ? 'url(#bsChakraGlow)' : undefined}
                >
                  {/* Head */}
                  <circle cx="140" cy="88" r="26" />
                  {/* Neck */}
                  <rect x="130" y="112" width="20" height="16" rx="6" />
                  {/* Tapered arms in calm lotus posture */}
                  <path
                    d="M 88 152 C 66 176, 56 226, 62 280 C 66 296, 82 302, 92 290 C 89 242, 95 202, 108 178 Z"
                    fill="#0A0E14"
                  />
                  <path
                    d="M 192 152 C 214 176, 224 226, 218 280 C 214 296, 198 302, 188 290 C 191 242, 185 202, 172 178 Z"
                    fill="#0A0E14"
                  />
                  {/* Shoulders & Torso */}
                  <path d="M 88 152 Q 140 120 192 152 L 176 268 Q 140 282 104 268 Z" />
                  {/* Folded lotus legs base */}
                  <path d="M 104 268 C 66 284, 46 312, 46 334 C 46 356, 92 366, 140 366 C 188 366, 234 356, 234 334 C 234 312, 214 284, 176 268 Z" />
                </g>

                {/* Helical Ida & Pingala energy channels */}
                <g pointerEvents="none">
                  <path
                    d="M 140 340 C 102 310, 178 265, 140 232 C 102 200, 178 156, 140 126 C 118 106, 140 84, 140 42"
                    fill="none"
                    stroke="#38BDF8"
                    strokeOpacity={stats.unlockedCount >= 3 ? 0.65 : 0.16}
                    strokeWidth={stats.upgradeRank >= 3 ? 2.2 : 1.5}
                    className={stats.upgradeRank >= 3 ? 'bs-aura-shimmer' : undefined}
                  />
                  <path
                    d="M 140 340 C 178 310, 102 265, 140 232 C 178 200, 102 156, 140 126 C 162 106, 140 84, 140 42"
                    fill="none"
                    stroke={stats.upgradeRank >= 5 ? '#FDE047' : '#F97316'}
                    strokeOpacity={stats.unlockedCount >= 3 ? 0.65 : 0.16}
                    strokeWidth={stats.upgradeRank >= 3 ? 2.2 : 1.5}
                    className={stats.upgradeRank >= 3 ? 'bs-aura-shimmer' : undefined}
                  />
                  {/* Central Sushumna Spine */}
                  <line
                    x1="140"
                    y1="340"
                    x2="140"
                    y2="34"
                    stroke="url(#bsSushumna)"
                    strokeWidth={stats.upgradeRank >= 4 ? 5.5 : stats.fullAlignment ? 4.5 : 2.5}
                    strokeOpacity={stats.unlockedCount > 0 ? 0.95 : 0.25}
                    filter={stats.fullAlignment ? 'url(#bsChakraGlow)' : undefined}
                  />
                </g>

                {/* Clickable Ripple Burst Ring */}
                {pulseSeq > 0 && (
                  <circle
                    key={pulseSeq}
                    pointerEvents="none"
                    cx="140"
                    cy={Math.round((pulseY / 100) * 380 + 10)}
                    r="16"
                    fill="none"
                    stroke={pulseColor}
                    strokeWidth="3"
                    opacity="0.95"
                  >
                    <animate attributeName="r" from="12" to="92" dur="0.72s" fill="freeze" />
                    <animate
                      attributeName="opacity"
                      from="0.95"
                      to="0"
                      dur="0.72s"
                      fill="freeze"
                    />
                  </circle>
                )}

                {/* Layer 7: 7 Interactive Chakra Lotus Nodes */}
                {CHAKRAS.map((chakra) => {
                  const cy = Math.round((chakra.diagramY / 100) * 380 + 10);
                  const active = unlockedChakras.includes(chakra.id);
                  const isSelected = selection.kind === 'chakra' && selection.id === chakra.id;
                  const labelOnRight = chakra.order % 2 === 1;
                  return (
                    <g
                      key={chakra.id}
                      role="button"
                      tabIndex={0}
                      aria-label={`${chakra.sanskritName} ${chakra.englishName} (${active ? 'Awakened' : 'Locked'})`}
                      onClick={() => {
                        setSelection({ kind: 'chakra', id: chakra.id });
                        triggerVisualPulse(chakra.colorHex, chakra.diagramY);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelection({ kind: 'chakra', id: chakra.id });
                          triggerVisualPulse(chakra.colorHex, chakra.diagramY);
                        }
                      }}
                      className="cursor-pointer outline-none"
                    >
                      <rect
                        x={labelOnRight ? 118 : 54}
                        y={cy - 18}
                        width={108}
                        height={36}
                        rx="8"
                        fill="transparent"
                        pointerEvents="all"
                      />
                      {isSelected && (
                        <circle
                          cx="140"
                          cy={cy}
                          r="23"
                          fill="none"
                          stroke={chakra.glowHex}
                          strokeWidth="1.8"
                          strokeDasharray="4 3"
                          pointerEvents="none"
                          className="bs-aura-spin-cw"
                          style={{ ['--aura-spin-dur' as string]: '6s' }}
                        />
                      )}
                      <circle
                        cx="140"
                        cy={cy}
                        r={isSelected ? 15.5 : active ? 13 : 11.5}
                        fill={active ? chakra.colorHex : '#1E293B'}
                        fillOpacity={active ? 0.96 : 0.65}
                        stroke={isSelected ? '#FFFFFF' : active ? chakra.glowHex : '#475569'}
                        strokeWidth={isSelected ? 2.4 : 1.7}
                        filter={active ? 'url(#bsStrongAura)' : undefined}
                      />
                      <circle
                        cx="140"
                        cy={cy}
                        r={active ? 5 : 4}
                        fill={active ? '#FFFFFF' : '#475569'}
                        fillOpacity={active ? 0.98 : 0.5}
                        pointerEvents="none"
                      />
                      <text
                        x={labelOnRight ? 166 : 114}
                        y={cy + 4}
                        textAnchor={labelOnRight ? 'start' : 'end'}
                        fontSize="11.5"
                        fontWeight={isSelected ? '700' : '600'}
                        fill={active ? '#F8FAFC' : '#7E92A4'}
                      >
                        {chakra.shortLabel}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            {/* Alignment Live Totals Bar */}
            <div className="grid grid-cols-4 gap-2 pt-3 border-t border-[#1E2933] relative z-10">
              <div>
                <div className="text-[10px] text-[#7E92A4]">Damage</div>
                <div className="text-xs font-mono font-semibold tabular-nums text-[#F8FAFC]">
                  +{stats.totalDamagePct}%
                </div>
              </div>
              <div>
                <div className="text-[10px] text-[#7E92A4]">Defense</div>
                <div className="text-xs font-mono font-semibold tabular-nums text-[#F8FAFC]">
                  +{stats.totalDefensePct}%
                </div>
              </div>
              <div>
                <div className="text-[10px] text-[#7E92A4]">Hearts</div>
                <div className="text-xs font-mono font-semibold tabular-nums text-[#F8FAFC]">
                  +{stats.totalBonusHearts}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-[#7E92A4]">CD Cut</div>
                <div className="text-xs font-mono font-semibold tabular-nums text-[#F8FAFC]">
                  -{stats.cooldownReductionPct}%
                </div>
              </div>
            </div>
          </div>

          {/* Right Detail & Authentic Crafting Deck */}
          <div className="xl:col-span-7 flex flex-col gap-4">
            {selection.kind === 'chakra' && (
              <>
                <div className="rounded-xl border border-[#222E3A] bg-[#0F141B] p-4 sm:p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <img
                        src={orbUrls[selectedChakra.id]}
                        alt={selectedChakra.englishName}
                        className="w-12 h-12 shrink-0"
                        style={{ imageRendering: 'pixelated' }}
                      />
                      <div>
                        <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
                          {selectedChakra.sanskritName} — {selectedChakra.englishName}
                        </h2>
                        <div className="text-xs text-[#8C9FB0]">
                          {selectedChakra.element} · Bija {selectedChakra.bijaMantra} ·{' '}
                          {selectedChakra.petals} petals · {selectedChakra.bodyZone}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          triggerVisualPulse(selectedChakra.colorHex, selectedChakra.diagramY)
                        }
                        className="px-3 py-1.5 rounded-md border border-[#344353] bg-[#161E27] hover:bg-[#1E2A36] text-xs font-medium text-[#F1F5F8] flex items-center gap-1.5 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Pulse</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleChakra(selectedChakra.id)}
                        className="px-3 py-1.5 rounded-md text-xs font-semibold text-[#0B0F14] transition-opacity hover:opacity-90 cursor-pointer"
                        style={{ backgroundColor: selectedChakra.colorHex }}
                      >
                        {unlockedChakras.includes(selectedChakra.id) ? 'Awakened' : 'Awaken'}
                      </button>
                    </div>
                  </div>

                  <p className="text-xs sm:text-[13px] text-[#CBD5E1] leading-relaxed">
                    {selectedChakra.summary}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div className="rounded-lg border border-[#1E2933] bg-[#121820] p-3 space-y-1.5">
                      <div className="text-[11px] font-semibold text-[#94A3B8] flex items-center gap-1.5">
                        <Shield className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
                        <span>Passive Bedrock Auras</span>
                      </div>
                      <div className="text-xs text-[#E2E8F0] space-y-0.5">
                        {selectedChakra.passiveEffects.map((e) => {
                          const bonusAmp =
                            stats.upgradeRank >= 5
                              ? 2
                              : stats.upgradeRank >= 3
                                ? 1
                                : config.effectTierMode === 'mythic'
                                  ? 1
                                  : 0;
                          const roman = ['I', 'II', 'III', 'IV'][
                            Math.min(3, e.amplifier + bonusAmp)
                          ];
                          return (
                            <div key={e.id}>
                              {e.label} {roman}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="rounded-lg border border-[#1E2933] bg-[#121820] p-3 space-y-1.5">
                      <div className="text-[11px] font-semibold text-[#94A3B8] flex items-center gap-1.5">
                        <Zap className="w-3.5 h-3.5 text-[#F59E0B]" aria-hidden="true" />
                        <span>Active Burst · {selectedChakra.ability.name}</span>
                      </div>
                      <p className="text-xs text-[#CBD5E1] leading-snug">
                        {selectedChakra.ability.shortDesc}
                      </p>
                      <div className="text-[10.5px] font-mono tabular-nums text-[#7E92A4]">
                        {getEffectiveCooldownSec(
                          selectedChakra,
                          config.cooldownScale,
                          stats.cooldownReductionPct
                        )}
                        s CD · {selectedChakra.ability.radiusBlocks}m radius
                      </div>
                    </div>
                  </div>
                </div>

                <MinecraftCraftingGrid
                  title={`${selectedChakra.shortLabel} Chakra Orb Recipe`}
                  pattern={selectedChakra.recipePattern}
                  keyMap={selectedChakra.recipeKey}
                  resultName={`${selectedChakra.sanskritName} Orb`}
                  resultId={selectedChakra.itemId}
                  resultCount={1}
                  resultIconUrl={orbUrls[selectedChakra.id]}
                  accentHex={selectedChakra.colorHex}
                  enabled={config.enableCrafting}
                />
              </>
            )}

            {selection.kind === 'medallion' && (
              <>
                <div className="rounded-xl border border-[#222E3A] bg-[#0F141B] p-4 sm:p-5 space-y-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={medallionUrl}
                      alt="Kundalini Lotus Core"
                      className="w-12 h-12 shrink-0"
                      style={{ imageRendering: 'pixelated' }}
                    />
                    <div>
                      <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
                        Kundalini Lotus Core
                      </h2>
                      <div className="text-xs text-[#8C9FB0]">
                        Master controller item for all 7 awakened Chakras
                      </div>
                    </div>
                  </div>
                  <p className="text-xs sm:text-[13px] text-[#CBD5E1] leading-relaxed">
                    Craft or obtain once in survival. Right-click to trigger your currently selected
                    Chakra&apos;s Elemental Burst skill, or Sneak + Right-click to rotate between
                    your awakened Chakras.
                  </p>
                </div>

                <MinecraftCraftingGrid
                  title="Kundalini Lotus Core Recipe"
                  pattern={CHAKRA_MEDALLION_RECIPE.pattern}
                  keyMap={CHAKRA_MEDALLION_RECIPE.key}
                  resultName="Kundalini Lotus Core"
                  resultId={CHAKRA_MEDALLION_ID}
                  resultCount={1}
                  resultIconUrl={medallionUrl}
                  accentHex="#F59E0B"
                  enabled={config.enableCrafting}
                />
              </>
            )}

            {selection.kind === 'stage' && selectedStage && (
              <div className="rounded-xl border border-[#222E3A] bg-[#0F141B] p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <img
                      src={sealUrls[selectedStage.dungeonId]}
                      alt={selectedStage.upgradeName}
                      className="w-12 h-12 shrink-0"
                      style={{ imageRendering: 'pixelated' }}
                    />
                    <div>
                      <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
                        Step {selectedStage.stageOrder} · {selectedStage.dungeonName}
                      </h2>
                      <div className="text-xs text-[#8C9FB0]">
                        Grants {selectedStage.upgradeName} · Rank {selectedStage.rankNumeral}{' '}
                        {selectedStage.rankLabel}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {onInspectDungeon && (
                      <button
                        type="button"
                        onClick={() => onInspectDungeon(selectedStage.dungeonId)}
                        className="px-3 py-1.5 rounded-md border border-[#344353] bg-[#161E27] hover:bg-[#1E2A36] text-xs font-medium text-[#E2E8F0] flex items-center gap-1 cursor-pointer"
                      >
                        <span>View 3D</span>
                        <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={
                        !canEnterDungeon(
                          selectedStage.dungeonId,
                          unlockedChakras,
                          claimedUpgrades
                        ) && !claimedUpgrades.includes(selectedStage.dungeonId)
                      }
                      onClick={() => toggleStageClaim(selectedStage.dungeonId)}
                      className="px-3 py-1.5 rounded-md text-xs font-semibold text-[#0B0F14] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                      style={{ backgroundColor: selectedStage.accentHex }}
                    >
                      {claimedUpgrades.includes(selectedStage.dungeonId)
                        ? 'Seal Claimed'
                        : canEnterDungeon(
                              selectedStage.dungeonId,
                              unlockedChakras,
                              claimedUpgrades
                            )
                          ? 'Claim Upgrade Seal'
                          : 'Locked'}
                    </button>
                  </div>
                </div>

                <p className="text-xs sm:text-[13px] text-[#CBD5E1] leading-relaxed">
                  {selectedStage.summary}
                </p>

                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-lg border border-[#1E2933] bg-[#121820] p-3">
                    <div className="text-[10px] text-[#7E92A4]">Power Boost</div>
                    <div
                      className="text-sm font-mono font-bold tabular-nums"
                      style={{ color: selectedStage.accentHex }}
                    >
                      +{selectedStage.powerMultiplierPct}%
                    </div>
                  </div>
                  <div className="rounded-lg border border-[#1E2933] bg-[#121820] p-3">
                    <div className="text-[10px] text-[#7E92A4]">Cooldown Cut</div>
                    <div className="text-sm font-mono font-bold tabular-nums text-[#F8FAFC]">
                      -{selectedStage.cooldownReductionPct}%
                    </div>
                  </div>
                  <div className="rounded-lg border border-[#1E2933] bg-[#121820] p-3">
                    <div className="text-[10px] text-[#7E92A4]">Gate Requirement</div>
                    <div className="text-[11px] font-medium text-[#E2E8F0] leading-tight mt-0.5">
                      {selectedStage.requirementLabel}
                    </div>
                  </div>
                </div>

                <div className="rounded-lg border border-[#1E2933] bg-[#121820] p-3 space-y-1.5">
                  <div className="text-[11px] font-semibold text-[#94A3B8]">
                    Added Rank {selectedStage.rankNumeral} Passive Bonuses
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[#E2E8F0]">
                    {selectedStage.extraEffects.map((e) => (
                      <span key={`${selectedStage.dungeonId}-${e.id}`}>
                        {e.label} {e.levelRoman}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Interactive Level 1–10 Boss Spawn Gate Tracker */}
                <div className="rounded-lg border border-[#243242] bg-[#111822] p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-[11px] font-semibold text-[#E2E8F0]">
                      {lang === 'hi'
                        ? `मुख्य बॉस द्वार: लेवल ${completedLevels[selectedStage.dungeonId]}/${REQUIRED_BOSS_LEVEL}`
                        : `Main Boss Spawn Gate: Level ${completedLevels[selectedStage.dungeonId]}/${REQUIRED_BOSS_LEVEL}`}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => stepDungeonLevel(selectedStage.dungeonId, 1)}
                        className="px-2 py-0.5 rounded border border-[#334155] bg-[#1A2431] hover:bg-[#243244] text-[10.5px] font-medium text-[#E2E8F0] cursor-pointer"
                      >
                        +1 Lv
                      </button>
                      <button
                        type="button"
                        onClick={() => setDungeonLevelExact(selectedStage.dungeonId, REQUIRED_BOSS_LEVEL)}
                        className="px-2 py-0.5 rounded border border-[#475569] bg-[#223042] hover:bg-[#2B3C52] text-[10.5px] font-semibold text-[#F8FAFC] cursor-pointer"
                      >
                        Lv.10
                      </button>
                      <button
                        type="button"
                        onClick={() => setDungeonLevelExact(selectedStage.dungeonId, 0)}
                        className="px-2 py-0.5 rounded border border-[#263240] bg-transparent hover:bg-[#1A2431] text-[10.5px] text-[#94A3B8] cursor-pointer"
                      >
                        Reset
                      </button>
                    </div>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#1B2531] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${(completedLevels[selectedStage.dungeonId] / REQUIRED_BOSS_LEVEL) * 100}%`,
                        backgroundColor: selectedStage.accentHex,
                      }}
                    />
                  </div>
                  <div className="text-[10.5px] text-[#94A3B8]">
                    {completedLevels[selectedStage.dungeonId] >= REQUIRED_BOSS_LEVEL
                      ? lang === 'hi'
                        ? 'लेवल 10 पूर्ण — इस कालकोठरी का मुख्य बॉस अनलॉक है!'
                        : 'Level 10 completed — Main Boss is unlocked to spawn!'
                      : lang === 'hi'
                        ? `मुख्य बॉस केवल लेवल 10 पूर्ण होने के बाद ही प्रकट होगा (/function bs_chakra/complete_level_${selectedStage.dungeonId})`
                        : `Main Boss spawns ONLY after completing Level 10 (/function bs_chakra/complete_level_${selectedStage.dungeonId})`}
                  </div>
                </div>

                {selectedStage.dungeonId === 'ancient' ? (
                  <button
                    type="button"
                    onClick={() => setSelection({ kind: 'boss', id: 'kaliya_naag' })}
                    className="w-full rounded-lg border border-[#A855F7]/50 bg-[#1A1026] hover:bg-[#241536] px-4 py-2.5 flex items-center justify-between text-xs font-semibold text-[#F3E8FF] transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Swords className="w-4 h-4 text-[#C084FC]" aria-hidden="true" />
                      <span>
                        {lang === 'hi'
                          ? 'बॉस 01: कालिया नाग के हमले और संवाद देखें'
                          : 'Inspect Boss 01: Kaliya Naag Attacks & EN/HI Dialogues'}
                      </span>
                    </span>
                    <ChevronRight className="w-4 h-4 text-[#C084FC]" aria-hidden="true" />
                  </button>
                ) : selectedStage.dungeonId === 'asura' ? (
                  <button
                    type="button"
                    onClick={() => setSelection({ kind: 'boss', id: 'raktabija' })}
                    className="w-full rounded-lg border border-[#EF4444]/50 bg-[#240D12] hover:bg-[#321219] px-4 py-2.5 flex items-center justify-between text-xs font-semibold text-[#FEE2E2] transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Flame className="w-4 h-4 text-[#F87171]" aria-hidden="true" />
                      <span>
                        {lang === 'hi'
                          ? 'बॉस 02: रक्तबीज की आभा-एनिमेशन और संवाद देखें'
                          : 'Inspect Boss 02: Raktabija Aura-Farming & EN/HI Dialogues'}
                      </span>
                    </span>
                    <ChevronRight className="w-4 h-4 text-[#F87171]" aria-hidden="true" />
                  </button>
                ) : selectedStage.dungeonId === 'shaiva' ? (
                  <button
                    type="button"
                    onClick={() => setSelection({ kind: 'boss', id: 'mahadev' })}
                    className="w-full rounded-lg border border-[#38BDF8]/50 bg-[#0B1E2E] hover:bg-[#112A40] px-4 py-2.5 flex items-center justify-between text-xs font-semibold text-[#E0F2FE] transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Zap className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
                      <span>
                        {lang === 'hi'
                          ? 'बॉस 03: महादेव की परीक्षा, महावीर तलवार और संवाद देखें'
                          : 'Inspect Boss 03: Mahadev Trial, Mahavira Sword & EN/HI Dialogues'}
                      </span>
                    </span>
                    <ChevronRight className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
                  </button>
                ) : (
                  <div className="rounded-lg border border-[#1E2933] bg-[#0D1218] px-3.5 py-2.5 text-[11.5px] text-[#7E92A4]">
                    {lang === 'hi'
                      ? 'अंतिम कालकोठरी का बॉस अभी जोड़ा जाना बाकी है — पहले कालिया नाग, रक्तबीज और महादेव तैयार हैं।'
                      : 'Final boss encounter for Vaishnava Dungeon is coming next. Bosses 01–03 (Kaliya Naag, Raktabija, Mahadev) are live right now.'}
                  </div>
                )}
              </div>
            )}

            {selection.kind === 'boss' && selection.id === 'kaliya_naag' && (
              <div className="rounded-xl border border-[#581C87]/70 bg-[#0E0B16] p-4 sm:p-5 space-y-4">
                {/* Boss Header with Stylized 7-Hooded Kaliya Naag SVG Emblem */}
                <div className="space-y-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-[74px] h-[74px] shrink-0 rounded-xl border border-[#7E22CE]/60 bg-[#090610] flex items-center justify-center overflow-hidden">
                      <svg
                        viewBox="0 0 100 100"
                        className="w-16 h-16"
                        role="img"
                        aria-label="Seven-hooded Kaliya Naag serpent emblem"
                      >
                        {/* Outer flared 6 flanking cobra hoods */}
                        {[
                          { cx: 18, cy: 52, rot: -48, s: 0.7 },
                          { cx: 82, cy: 52, rot: 48, s: 0.7 },
                          { cx: 28, cy: 36, rot: -30, s: 0.8 },
                          { cx: 72, cy: 36, rot: 30, s: 0.8 },
                          { cx: 39, cy: 26, rot: -15, s: 0.88 },
                          { cx: 61, cy: 26, rot: 15, s: 0.88 },
                        ].map((h, i) => (
                          <g
                            key={`hood-${i}`}
                            transform={`translate(${h.cx} ${h.cy}) rotate(${h.rot}) scale(${h.s})`}
                          >
                            <path
                              d="M0 -13 C11 -8, 13 6, 4 17 L0 26 L-4 17 C-13 6, -11 -8, 0 -13 Z"
                              fill="#160D28"
                              stroke="#A855F7"
                              strokeWidth="1.6"
                            />
                            <circle cx="-3" cy="-2" r="1.4" fill="#E879F9" />
                            <circle cx="3" cy="-2" r="1.4" fill="#E879F9" />
                          </g>
                        ))}
                        {/* Central King Hood */}
                        <g transform="translate(50 28)">
                          <path
                            d="M0 -17 C15 -10, 17 8, 6 24 L0 36 L-6 24 C-17 8, -15 -10, 0 -17 Z"
                            fill="#1A0E30"
                            stroke="#F59E0B"
                            strokeWidth="1.9"
                          />
                          <path
                            d="M0 -12 L5 -2 L0 10 L-5 -2 Z"
                            fill="#6B21A8"
                            fillOpacity="0.65"
                          />
                          <circle cx="-4.2" cy="-3" r="1.9" fill="#F0ABFC" />
                          <circle cx="4.2" cy="-3" r="1.9" fill="#F0ABFC" />
                          <polygon points="-2.5,5 -1,11 0,5" fill="#F8FAFC" />
                          <polygon points="2.5,5 1,11 0,5" fill="#F8FAFC" />
                        </g>
                        {/* Armored Coils */}
                        <path
                          d="M22 76 C22 64, 78 64, 78 76 C78 88, 22 88, 22 76 Z"
                          fill="#120B20"
                          stroke="#9333EA"
                          strokeWidth="1.6"
                        />
                        <path
                          d="M32 76 C36 70, 64 70, 68 76"
                          fill="none"
                          stroke="#F59E0B"
                          strokeWidth="1.2"
                          strokeOpacity="0.7"
                        />
                      </svg>
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10.5px] font-mono text-[#C084FC]">
                        {KALIYA_ENTITY_ID} · Ancient Dungeon (63×52×63)
                      </div>
                      <h2 className="font-display text-base sm:text-lg font-bold text-[#FAF5FF] leading-tight">
                        {lang === 'hi'
                          ? 'बॉस 01: कालिया नाग — विषैला सर्प'
                          : 'Boss 01: Kaliya Naag — The Poisoned Serpent'}
                      </h2>
                      <div className="text-xs text-[#A78BFA]/90">
                        {KALIYA_BASE_HP} base HP (scales Lv.1–10) · {KALIYA_BASE_DMG} base DMG ·{' '}
                        {lang === 'hi' ? 'सहस्रार एवं आज्ञा चक्र समन्वय' : 'Sahasrara & Ajna Synergy'}
                      </div>
                    </div>
                  </div>

                  {/* Player Skin Rule Badge (Full Width) */}
                  <div className="rounded-lg border border-[#3B2654] bg-[#140F22] px-3 py-2 text-[11px] text-[#E9D5FF]">
                    <span className="font-semibold text-[#FDE68A]">
                      {lang === 'hi' ? 'खिलाड़ी-स्किन नियम:' : 'Skin-Adaptive Player Rule:'}
                    </span>{' '}
                    <span className="text-[#CBD5E1] leading-snug">
                      {lang === 'hi'
                        ? 'कोई स्थिर नायक मॉडल नहीं — हमेशा आपकी असली Minecraft स्किन और नाम।'
                        : 'No fixed hero/Krishna model — always uses your real Minecraft skin & name.'}
                    </span>
                  </div>
                </div>

                {/* Level 10 Boss Spawn Gate Tracker (Ancient Dungeon) */}
                <div className="rounded-lg border border-[#3B2654] bg-[#140F22] p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-[#E9D5FF]">
                      {lang === 'hi'
                        ? `बॉस उदय शर्त: प्राचीन कालकोठरी लेवल ${completedLevels.ancient}/10`
                        : `Spawn Gate: Ancient Dungeon Level ${completedLevels.ancient}/10`}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => stepDungeonLevel('ancient', 1)}
                        className="px-2 py-0.5 rounded border border-[#4C3273] bg-[#1E1433] hover:bg-[#2A1B47] text-[10.5px] text-[#F3E8FF] cursor-pointer"
                      >
                        +1 Lv
                      </button>
                      <button
                        type="button"
                        onClick={() => setDungeonLevelExact('ancient', REQUIRED_BOSS_LEVEL)}
                        className="px-2 py-0.5 rounded border border-[#A855F7]/70 bg-[#7C3AED] hover:bg-[#6D28D9] text-[10.5px] font-semibold text-[#FAF5FF] cursor-pointer"
                      >
                        Lv.10
                      </button>
                      <button
                        type="button"
                        onClick={() => setDungeonLevelExact('ancient', 0)}
                        className="px-2 py-0.5 rounded border border-[#3B2654] text-[10.5px] text-[#A78BFA] hover:text-[#FAF5FF] cursor-pointer"
                      >
                        Reset
                      </button>
                    </div>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#221738] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#A855F7] transition-all duration-300"
                      style={{ width: `${(completedLevels.ancient / REQUIRED_BOSS_LEVEL) * 100}%` }}
                    />
                  </div>
                  <div className="text-[10.5px] text-[#C4B5FD]">
                    {completedLevels.ancient >= REQUIRED_BOSS_LEVEL
                      ? lang === 'hi'
                        ? 'लेवल 10 पूर्ण! कालिया नाग प्रकट होने के लिए तैयार है।'
                        : 'Level 10 Cleared! Kaliya Naag is ready to spawn.'
                      : lang === 'hi'
                        ? 'मुख्य बॉस लेवल 10 पूर्ण करने के बाद ही प्रकट होता है।'
                        : 'Kaliya Naag spawns ONLY after completing Ancient Dungeon Level 10.'}
                  </div>
                </div>

                {/* Phase I–III Selector */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {KALIYA_PHASES.map((ph) => {
                    const active = selectedBossPhase === ph.phase;
                    return (
                      <button
                        key={ph.phase}
                        type="button"
                        onClick={() => setSelectedBossPhase(ph.phase)}
                        className={`rounded-lg border p-2.5 text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#1D1333] border-[#C084FC]'
                            : 'bg-[#120D1F] border-[#2C2042] hover:border-[#4C3273]'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[10.5px] font-mono">
                          <span style={{ color: ph.accentHex }}>
                            {lang === 'hi' ? `चरण ${ph.phase}` : `Phase ${ph.phase}`}
                          </span>
                          <span className="text-[#94A3B8]">{ph.hpRange}</span>
                        </div>
                        <div className="text-xs font-semibold text-[#FAF5FF] mt-0.5">
                          {lang === 'hi' ? ph.nameHi : ph.nameEn}
                        </div>
                        <div className="text-[10.5px] text-[#B8C0CC] leading-snug mt-1">
                          {lang === 'hi' ? ph.behaviorHi : ph.behaviorEn}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* 4 Visual Attack-Style Cards + Upgrade Comparison */}
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-[#C4B5FD]">
                      {lang === 'hi'
                        ? '4 उन्नत हमला शैलियाँ (एनीमेशन, कूलडाउन व बचाव सहित)'
                        : '4 Upgraded Attack Styles (Bespoke Bedrock Animations & Counterplay)'}
                    </span>
                    <span className="text-[10px] font-mono text-[#E879F9]">
                      bs:attack_anim 1..4
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {KALIYA_ATTACKS.map((atk, idx) => {
                      const unlockedInPhase = atk.phaseUnlock <= selectedBossPhase;
                      return (
                        <div
                          key={atk.id}
                          className={`rounded-xl border overflow-hidden transition-opacity ${
                            unlockedInPhase
                              ? 'bg-[#140F22] border-[#6B21A8]/70'
                              : 'bg-[#0F0B19] border-[#231936] opacity-55'
                          }`}
                        >
                          <div className="h-[112px] w-full bg-[#090414] border-b border-[#3B2654]/70">
                            <KaliyaAttackVisual attackId={atk.id} />
                          </div>
                          <div className="p-2.5 space-y-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-[#F8FAFC]">
                                {idx + 1}. {lang === 'hi' ? atk.nameHi : atk.nameEn}
                              </span>
                              <span className="text-[10px] font-mono tabular-nums text-[#C084FC]">
                                P{atk.phaseUnlock}+ · {atk.cooldownSec}s · {atk.rangeBlocks}m
                              </span>
                            </div>
                            <p className="text-[11px] text-[#CBD5E1] leading-snug">
                              {lang === 'hi' ? atk.summaryHi : atk.summaryEn}
                            </p>
                            <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] font-mono text-[#A78BFA] pt-0.5">
                              <span>
                                {lang === 'hi' ? 'चेतावनी:' : 'Warn:'} {atk.telegraphSec}s
                              </span>
                              <span>
                                {lang === 'hi' ? 'अवधि:' : 'Dur:'} {atk.durationSec}s
                              </span>
                              {atk.multiHit > 1 && (
                                <span>
                                  {lang === 'hi' ? 'प्रहार:' : 'Hits:'} {atk.multiHit}×
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-[#94A3B8] leading-snug">
                              <span className="text-[#F0ABFC] font-semibold">
                                {lang === 'hi' ? 'बचाव:' : 'Counter:'}
                              </span>{' '}
                              {lang === 'hi' ? atk.counterplayHi : atk.counterplayEn}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Reference Style vs Add-on Upgrade Comparison */}
                  <div className="rounded-lg border border-[#4C1D95]/70 bg-[#100B1C] p-3 space-y-2">
                    <div className="text-[11px] font-semibold text-[#FDE68A]">
                      {lang === 'hi'
                        ? 'संदर्भ हमला शैली बनाम उन्नत ऐड-ऑन तुलना'
                        : 'Attack Style Comparison — Before vs Upgraded Add-on'}
                    </div>
                    <div className="space-y-1.5">
                      {KALIYA_ATTACKS.map((atk) => (
                        <div
                          key={`cmp-${atk.id}`}
                          className="rounded border border-[#2C2042] bg-[#0B0714] px-2.5 py-2 text-[10.5px] grid grid-cols-1 sm:grid-cols-[120px_1fr_1.15fr] gap-1.5 items-start"
                        >
                          <span className="font-semibold text-[#E9D5FF]">
                            {lang === 'hi' ? atk.nameHi : atk.nameEn}
                          </span>
                          <span className="text-[#94A3B8] line-through decoration-[#EF4444]/60">
                            {lang === 'hi' ? atk.beforeAddonHi : atk.beforeAddonEn}
                          </span>
                          <span className="text-[#86EFAC]">
                            {lang === 'hi' ? atk.upgradeHi : atk.upgradeEn}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Bilingual Dialogue Preview with Live Dynamic PLAYER_NAME */}
                <div className="rounded-lg border border-[#3B2654] bg-[#120D1F] p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          { id: 'start', en: 'Start (100%)', hi: 'आरंभ (100%)' },
                          { id: 'midgame', en: 'Midgame (50%)', hi: 'मध्य (50%)' },
                          { id: 'defeat', en: 'Defeat', hi: 'पराजय' },
                          { id: 'surrender', en: 'Surrender', hi: 'समर्पण' },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setDialogueTab(tab.id)}
                          className={`px-2.5 py-1 rounded text-[11px] font-medium border transition-colors cursor-pointer ${
                            dialogueTab === tab.id
                              ? 'bg-[#7C3AED] border-[#A855F7] text-[#FAF5FF]'
                              : 'bg-[#0D0A16] border-[#2C2042] text-[#A5B4FC] hover:text-[#FAF5FF]'
                          }`}
                        >
                          {lang === 'hi' ? tab.hi : tab.en}
                        </button>
                      ))}
                    </div>
                    <label className="flex items-center gap-1.5 text-[10.5px] text-[#94A3B8]">
                      <span>{lang === 'hi' ? 'नाम:' : 'Player:'}</span>
                      <input
                        type="text"
                        value={previewPlayerName}
                        onChange={(e) => setPreviewPlayerName(e.target.value)}
                        aria-label="Preview player name in dialogue"
                        className="w-24 rounded border border-[#3B2654] bg-[#0B0812] px-2 py-0.5 text-[11px] text-[#F8FAFC]"
                      />
                    </label>
                  </div>

                  <div className="space-y-1.5">
                    {KALIYA_DIALOGUES[dialogueTab].map((line, i) => {
                      const speakerLabel =
                        line.speaker === 'player'
                          ? previewPlayerName.trim() || 'Warrior'
                          : lang === 'hi'
                            ? 'कालिया नाग'
                            : 'Kaliya Naag';
                      return (
                        <div
                          key={`${dialogueTab}-${i}`}
                          className="rounded-md bg-[#0A0712] border border-[#241A38] px-3 py-2 text-xs leading-relaxed"
                        >
                          <span
                            className={`font-semibold mr-2 ${
                              line.speaker === 'player' ? 'text-[#38BDF8]' : 'text-[#C084FC]'
                            }`}
                          >
                            {speakerLabel}:
                          </span>
                          <span className="text-[#F1F5F9]">
                            {formatDialogueLine(line, lang, previewPlayerName)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Mandatory Alive Surrender Flow Strip */}
                <div className="rounded-lg border border-[#22C55E]/35 bg-[#0D1A14] px-3.5 py-2.5 flex items-start gap-2.5">
                  <HeartHandshake className="w-4 h-4 text-[#4ADE80] shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="text-[11px] text-[#DCFCE7] leading-snug">
                    <span className="font-semibold text-[#86EFAC]">
                      {lang === 'hi'
                        ? 'अनिवार्य समर्पण समाप्ति — कालिया कभी नहीं मरता:'
                        : 'Mandatory Surrender — Kaliya Never Dies:'}
                    </span>{' '}
                    {lang === 'hi'
                      ? 'HP सीमा पर लड़ाई रुकती है, पाँचों फन झुकते हैं, शांत बैंगनी प्रकाश फैलता है, संवाद पूरा होने पर जादुई जल पोर्टल खुलता है, कालिया जीवित लौटता है और प्राचीन शून्य मुद्रा एक ही बार मिलती है।'
                      : 'Fatal hits are blocked. Kaliya bows all 5 hoods, fades hostile poison to calm violet glow, plays Defeat → Surrender lines, opens a magical water portal, departs alive before removal, and grants Ancient Void Seal once (Rank II · unlocks Asura Dungeon).'}
                  </div>
                </div>

                {/* Quick Bilingual / Language Commands */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {[
                    { cmd: '/function bs_chakra/choose_lang', label: lang === 'hi' ? 'भाषा चयन मेनू खोलें' : 'Open EN/HI picker UI' },
                    { cmd: '/function bs_chakra/lang_hi', label: lang === 'hi' ? 'सीधे हिन्दी चुनें' : 'Switch straight to Hindi' },
                  ].map((item) => (
                    <button
                      key={item.cmd}
                      type="button"
                      onClick={() => handleCopy(item.cmd, item.cmd)}
                      className="rounded-md border border-[#2C2042] bg-[#120D1F] hover:bg-[#1B1330] px-2.5 py-1.5 flex items-center justify-between gap-2 text-left cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-[10px] text-[#94A3B8]">{item.label}</div>
                        <code className="block text-[10.5px] font-mono text-[#E9D5FF] truncate">
                          {item.cmd}
                        </code>
                      </div>
                      {copiedKey === item.cmd ? (
                        <Check className="w-3.5 h-3.5 text-[#4ADE80] shrink-0" aria-hidden="true" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" aria-hidden="true" />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {selection.kind === 'boss' && selection.id === 'raktabija' && (
              <div className="rounded-xl border border-[#7F1D1D]/80 bg-[#12080B] p-4 sm:p-5 space-y-4">
                {/* Boss 02 Header with Animated 4-Armed Horned Asura SVG Emblem */}
                <div className="space-y-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`w-[86px] h-[86px] shrink-0 rounded-xl border bg-[#0A0406] flex items-center justify-center overflow-hidden relative transition-colors ${
                        raktabijaAuraAnim === 'overcharge_surge'
                          ? 'border-[#FB7185]'
                          : raktabijaAuraAnim === 'aura_break'
                            ? 'border-[#4ADE80]/70'
                            : 'border-[#B91C1C]/80'
                      }`}
                    >
                      <svg
                        viewBox="0 0 120 120"
                        className={`w-20 h-20 overflow-visible ${
                          raktabijaAuraAnim === 'aura_break' ? 'bs-stagger-shake' : ''
                        }`}
                        role="img"
                        aria-label="Four-armed horned Asura Raktabija emblem with pulsing crimson aura core"
                      >
                        {/* Outer rotating rune halo (GPU-only, zero blur filters) */}
                        <g
                          className={
                            raktabijaAuraAnim === 'overcharge_surge'
                              ? 'bs-aura-spin-cw'
                              : raktabijaAuraAnim === 'aura_harvest' || raktabijaAuraAnim === 'echo_siphon'
                                ? 'bs-aura-spin-ccw'
                                : 'bs-aura-spin-cw'
                          }
                          style={{
                            ['--aura-spin-dur' as string]:
                              raktabijaAuraAnim === 'overcharge_surge'
                                ? '4s'
                                : raktabijaAuraAnim === 'aura_break'
                                  ? '30s'
                                  : '12s',
                          }}
                        >
                          <circle
                            cx="60"
                            cy="60"
                            r="50"
                            fill="none"
                            stroke={raktabijaAuraAnim === 'aura_break' ? '#4ADE80' : '#EF4444'}
                            strokeOpacity={raktabijaAuraAnim === 'aura_break' ? '0.45' : '0.75'}
                            strokeWidth={raktabijaAuraAnim === 'overcharge_surge' ? '2.4' : '1.4'}
                            strokeDasharray="10 6 3 6"
                          />
                        </g>

                        {/* Translucent side Echo silhouettes during Clone Bloom / Echo Siphon */}
                        {(raktabijaAuraAnim === 'clone_bloom' || raktabijaAuraAnim === 'echo_siphon') && (
                          <g opacity="0.52">
                            <path
                              d="M14 54 L24 44 L34 54 L30 84 L18 84 Z"
                              fill="#450A0A"
                              stroke="#F87171"
                              strokeWidth="1"
                            />
                            <path
                              d="M86 54 L96 44 L106 54 L102 84 L90 84 Z"
                              fill="#450A0A"
                              stroke="#F87171"
                              strokeWidth="1"
                            />
                            {raktabijaAuraAnim === 'echo_siphon' && (
                              <>
                                <line x1="28" y1="62" x2="54" y2="62" stroke="#FCA5A5" strokeWidth="1.6" strokeDasharray="3 2" />
                                <line x1="92" y1="62" x2="66" y2="62" stroke="#FCA5A5" strokeWidth="1.6" strokeDasharray="3 2" />
                              </>
                            )}
                          </g>
                        )}

                        {/* Rising stylized crimson energy embers */}
                        {[28, 46, 74, 92].map((ex, i) => (
                          <circle
                            key={`rk-ember-${i}`}
                            cx={ex}
                            cy={88 - (i % 2) * 14}
                            r="2.2"
                            fill={raktabijaAuraAnim === 'aura_break' ? '#86EFAC' : '#FB7185'}
                            className="bs-ember-float"
                            style={{
                              ['--ember-dur' as string]: `${1.7 + i * 0.25}s`,
                              animationDelay: `${i * 0.35}s`,
                            }}
                          />
                        ))}

                        {/* 4 Armored Arms (upper + lower pairs) */}
                        <g
                          stroke={raktabijaAuraAnim === 'overcharge_surge' ? '#FB7185' : '#991B1B'}
                          strokeWidth="1.4"
                          fill="#1B0A0E"
                        >
                          <path
                            d={
                              raktabijaAuraAnim === 'aura_harvest'
                                ? 'M40 50 L16 32 L22 24 L44 42 Z'
                                : 'M42 50 L22 44 L24 56 L42 60 Z'
                            }
                          />
                          <path
                            d={
                              raktabijaAuraAnim === 'aura_harvest'
                                ? 'M80 50 L104 32 L98 24 L76 42 Z'
                                : 'M78 50 L98 44 L96 56 L78 60 Z'
                            }
                          />
                          <path d="M42 62 L20 74 L25 83 L45 71 Z" />
                          <path d="M78 62 L100 74 L95 83 L75 71 Z" />
                        </g>

                        {/* Armored Torso & Broad Pauldrons */}
                        <path
                          d="M36 46 L84 46 L76 92 L44 92 Z"
                          fill="#16080C"
                          stroke="#DC2626"
                          strokeWidth="1.7"
                        />
                        <polygon points="32,46 44,40 46,56 32,56" fill="#220A10" stroke="#F59E0B" strokeWidth="1.1" />
                        <polygon points="88,46 76,40 74,56 88,56" fill="#220A10" stroke="#F59E0B" strokeWidth="1.1" />

                        {/* Horned Crown Helmet & Glowing Red Eyes */}
                        <polygon points="48,30 37,13 44,33" fill="#2A0B12" stroke="#F59E0B" strokeWidth="1.2" />
                        <polygon points="72,30 83,13 76,33" fill="#2A0B12" stroke="#F59E0B" strokeWidth="1.2" />
                        <rect x="46" y="25" width="28" height="22" rx="4" fill="#1C090E" stroke="#EF4444" strokeWidth="1.6" />
                        <circle cx="54" cy="36" r="2.6" fill="#FF4D4F" />
                        <circle cx="66" cy="36" r="2.6" fill="#FF4D4F" />

                        {/* Central Pulsing Crimson Aura Core */}
                        <circle
                          cx="60"
                          cy="66"
                          r={raktabijaAuraAnim === 'overcharge_surge' ? 11.5 : raktabijaAuraAnim === 'aura_break' ? 6 : 9}
                          fill={raktabijaAuraAnim === 'aura_break' ? '#4ADE80' : '#EF4444'}
                          stroke="#FCA5A5"
                          strokeWidth="1.6"
                          className="bs-crimson-pulse"
                          style={{
                            ['--crimson-dur' as string]:
                              raktabijaAuraAnim === 'overcharge_surge' ? '0.9s' : '1.9s',
                          }}
                        />
                        <circle
                          cx="60"
                          cy="66"
                          r="3.5"
                          fill={raktabijaAuraAnim === 'aura_break' ? '#DCFCE7' : '#FEF2F2'}
                        />
                      </svg>
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10.5px] font-mono text-[#F87171]">
                        {RAKTABIJA_ENTITY_ID} · Asura Dungeon (63×52×63)
                      </div>
                      <h2 className="font-display text-base sm:text-lg font-bold text-[#FEF2F2] leading-tight">
                        {lang === 'hi'
                          ? 'बॉस 02: रक्तबीज — रक्त-अंकुर असुर'
                          : 'Boss 02: Raktabija — The Blood-Seed Asura'}
                      </h2>
                      <div className="text-xs text-[#FCA5A5]/90">
                        {RAKTABIJA_BASE_HP} base HP (scales Lv.1–10) · {RAKTABIJA_BASE_DMG} base DMG ·{' '}
                        {lang === 'hi' ? 'मूलाधार एवं मणिपुर चक्र समन्वय' : 'Muladhara & Manipura Synergy'}
                      </div>
                    </div>
                  </div>

                  {/* Skin Rule & Stylized Energy Badge */}
                  <div className="rounded-lg border border-[#591C26] bg-[#1C0A0F] px-3 py-2 text-[11px] text-[#FEE2E2] flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <span className="font-semibold text-[#FDE68A] shrink-0">
                      {lang === 'hi' ? 'खिलाड़ी-स्किन एवं स्वच्छ ऊर्जा नियम:' : 'Real Skin & Stylized Energy:'}
                    </span>
                    <span className="text-[#E2CACA] leading-snug">
                      {lang === 'hi'
                        ? 'कोई स्थिर नायक नहीं — केवल असली Minecraft स्किन। केवल लाल आभा-ऊर्जा, कोई रक्तपात नहीं।'
                        : 'Real Minecraft skin & name only (no Krishna/Kali NPC). Stylized crimson energy — zero gore.'}
                    </span>
                  </div>
                </div>

                {/* Level 10 Boss Spawn Gate Tracker (Asura Dungeon) */}
                <div className="rounded-lg border border-[#591C26] bg-[#1A090E] p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-[#FECACA]">
                      {lang === 'hi'
                        ? `बॉस उदय शर्त: असुर कालकोठरी लेवल ${completedLevels.asura}/10`
                        : `Spawn Gate: Asura Dungeon Level ${completedLevels.asura}/10`}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => stepDungeonLevel('asura', 1)}
                        className="px-2 py-0.5 rounded border border-[#7F1D1D] bg-[#2B0F16] hover:bg-[#3B141E] text-[10.5px] text-[#FEE2E2] cursor-pointer"
                      >
                        +1 Lv
                      </button>
                      <button
                        type="button"
                        onClick={() => setDungeonLevelExact('asura', REQUIRED_BOSS_LEVEL)}
                        className="px-2 py-0.5 rounded border border-[#EF4444]/80 bg-[#DC2626] hover:bg-[#B91C1C] text-[10.5px] font-semibold text-[#FEF2F2] cursor-pointer"
                      >
                        Lv.10
                      </button>
                      <button
                        type="button"
                        onClick={() => setDungeonLevelExact('asura', 0)}
                        className="px-2 py-0.5 rounded border border-[#591C26] text-[10.5px] text-[#FCA5A5] hover:text-[#FEF2F2] cursor-pointer"
                      >
                        Reset
                      </button>
                    </div>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#2B0E15] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#EF4444] transition-all duration-300"
                      style={{ width: `${(completedLevels.asura / REQUIRED_BOSS_LEVEL) * 100}%` }}
                    />
                  </div>
                  <div className="text-[10.5px] text-[#FCA5A5]">
                    {completedLevels.asura >= REQUIRED_BOSS_LEVEL
                      ? lang === 'hi'
                        ? 'लेवल 10 पूर्ण! रक्तबीज प्रकट होने के लिए तैयार है।'
                        : 'Level 10 Cleared! Raktabija is ready to spawn.'
                      : lang === 'hi'
                        ? 'मुख्य बॉस लेवल 10 पूर्ण करने के बाद ही प्रकट होता है।'
                        : 'Raktabija spawns ONLY after completing Asura Dungeon Level 10.'}
                  </div>
                </div>

                {/* Interactive 5-State Aura-Farming Animation Previewer + Capped Aura Meter */}
                <div className="rounded-lg border border-[#7F1D1D]/70 bg-[#18090D] p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-[11px] font-semibold text-[#FECACA] flex items-center gap-1.5">
                      <Flame className="w-3.5 h-3.5 text-[#EF4444]" aria-hidden="true" />
                      <span>
                        {lang === 'hi'
                          ? 'आभा-संचय एनिमेशन पूर्वावलोकन (5 स्थितियाँ)'
                          : 'Aura-Farming Animations (Interactive Preview)'}
                      </span>
                    </div>
                    <div className="text-[11px] font-mono tabular-nums text-[#FCA5A5]">
                      {lang === 'hi' ? 'आभा मीटर:' : 'AURA METER:'}{' '}
                      <span className="font-bold text-[#FEF2F2]">
                        {raktabijaAuraMeter}/{RAKTABIJA_AURA_CAP}
                      </span>
                    </div>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#2B0E15] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300 bs-aura-shimmer"
                      style={{
                        width: `${raktabijaAuraMeter}%`,
                        background:
                          raktabijaAuraAnim === 'aura_break'
                            ? 'linear-gradient(90deg, #16A34A, #86EFAC)'
                            : 'linear-gradient(90deg, #991B1B, #EF4444, #FB7185)',
                      }}
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {RAKTABIJA_AURA_ANIMS.map((anim) => {
                      const active = raktabijaAuraAnim === anim.id;
                      return (
                        <button
                          key={anim.id}
                          type="button"
                          onClick={() => triggerRaktabijaAuraAnim(anim.id)}
                          aria-pressed={active}
                          className={`px-2.5 py-1 rounded text-[11px] font-medium border transition-colors cursor-pointer ${
                            active
                              ? anim.id === 'aura_break'
                                ? 'bg-[#166534] border-[#4ADE80] text-[#F0FDF4]'
                                : 'bg-[#B91C1C] border-[#FB7185] text-[#FEF2F2]'
                              : 'bg-[#12070A] border-[#4B1A22] text-[#FCA5A5] hover:text-[#FEF2F2]'
                          }`}
                        >
                          {lang === 'hi' ? anim.nameHi : anim.nameEn}
                        </button>
                      );
                    })}
                  </div>
                  {(() => {
                    const activeAnim = RAKTABIJA_AURA_ANIMS.find((a) => a.id === raktabijaAuraAnim)!;
                    return (
                      <div className="text-[11px] text-[#E2CACA] leading-snug pt-0.5">
                        <span className="font-semibold text-[#FDE68A]">
                          {lang === 'hi' ? activeAnim.nameHi : activeAnim.nameEn}:
                        </span>{' '}
                        {lang === 'hi' ? activeAnim.actionHi : activeAnim.actionEn}{' '}
                        <span className="text-[#FCA5A5]">
                          ({lang === 'hi' ? activeAnim.purposeHi : activeAnim.purposeEn})
                        </span>
                      </div>
                    );
                  })()}
                </div>

                {/* Phase I–III Selector */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {RAKTABIJA_PHASES.map((ph) => {
                    const active = raktabijaPhase === ph.phase;
                    return (
                      <button
                        key={ph.phase}
                        type="button"
                        onClick={() => setRaktabijaPhase(ph.phase)}
                        className={`rounded-lg border p-2.5 text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#260D13] border-[#F87171]'
                            : 'bg-[#15080B] border-[#3F161E] hover:border-[#7F1D1D]'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[10.5px] font-mono">
                          <span style={{ color: ph.accentHex }}>
                            {lang === 'hi' ? `चरण ${ph.phase}` : `Phase ${ph.phase}`}
                          </span>
                          <span className="text-[#94A3B8]">{ph.hpRange}</span>
                        </div>
                        <div className="text-xs font-semibold text-[#FEF2F2] mt-0.5">
                          {lang === 'hi' ? ph.nameHi : ph.nameEn}
                        </div>
                        <div className="text-[10.5px] text-[#D1B8B8] leading-snug mt-1">
                          {lang === 'hi' ? ph.behaviorHi : ph.behaviorEn}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* 6 Signature Attacks Grid */}
                <div className="space-y-2">
                  <div className="text-[11px] font-semibold text-[#FCA5A5]">
                    {lang === 'hi'
                      ? '6 प्रमुख हमले (चेतावनी व संतुलित क्षति सहित)'
                      : '6 Signature Attacks (Cooldown-Gated & Telegraphed)'}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {RAKTABIJA_ATTACKS.map((atk) => {
                      const unlockedInPhase = atk.phaseUnlock <= raktabijaPhase;
                      return (
                        <div
                          key={atk.id}
                          className={`rounded-lg border p-2.5 transition-opacity ${
                            unlockedInPhase
                              ? 'bg-[#1C0B0F] border-[#591C26]'
                              : 'bg-[#12070A] border-[#33131A] opacity-55'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[#FEF2F2]">
                              {lang === 'hi' ? atk.nameHi : atk.nameEn}
                            </span>
                            <span className="text-[10px] font-mono tabular-nums text-[#F87171]">
                              P{atk.phaseUnlock}+ · {atk.cooldownSec}s · {atk.rangeBlocks}m
                            </span>
                          </div>
                          <p className="text-[11px] text-[#E2CACA] leading-snug mt-1">
                            {lang === 'hi' ? atk.summaryHi : atk.summaryEn}
                          </p>
                          <div className="text-[10px] text-[#B89898] mt-1">
                            {lang === 'hi' ? 'संकेत:' : 'Telegraph:'}{' '}
                            {lang === 'hi' ? atk.telegraphHi : atk.telegraphEn}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 5-Tab Bilingual Dialogue Preview (incl. Departure!) */}
                <div className="rounded-lg border border-[#591C26] bg-[#16080B] p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          { id: 'start', en: 'Start', hi: 'आरंभ' },
                          { id: 'midgame', en: 'Midgame (50%)', hi: 'मध्य (50%)' },
                          { id: 'defeat', en: 'Defeat', hi: 'पराजय' },
                          { id: 'surrender', en: 'Surrender', hi: 'समर्पण' },
                          { id: 'departure', en: 'Departure', hi: 'प्रस्थान' },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setRaktabijaDialogueTab(tab.id)}
                          className={`px-2.5 py-1 rounded text-[11px] font-medium border transition-colors cursor-pointer ${
                            raktabijaDialogueTab === tab.id
                              ? 'bg-[#DC2626] border-[#F87171] text-[#FEF2F2]'
                              : 'bg-[#100608] border-[#4B1A22] text-[#FCA5A5] hover:text-[#FEF2F2]'
                          }`}
                        >
                          {lang === 'hi' ? tab.hi : tab.en}
                        </button>
                      ))}
                    </div>
                    <label className="flex items-center gap-1.5 text-[10.5px] text-[#D1B8B8]">
                      <span>{lang === 'hi' ? 'नाम:' : 'Player:'}</span>
                      <input
                        type="text"
                        value={previewPlayerName}
                        onChange={(e) => setPreviewPlayerName(e.target.value)}
                        aria-label="Preview player name in Raktabija dialogue"
                        className="w-24 rounded border border-[#591C26] bg-[#0C0507] px-2 py-0.5 text-[11px] text-[#FEF2F2]"
                      />
                    </label>
                  </div>

                  <div className="space-y-1.5">
                    {RAKTABIJA_DIALOGUES[raktabijaDialogueTab].map((line, i) => {
                      const speakerLabel =
                        line.speaker === 'player'
                          ? previewPlayerName.trim() || 'Warrior'
                          : lang === 'hi'
                            ? 'रक्तबीज'
                            : 'Raktabija';
                      return (
                        <div
                          key={`rk-${raktabijaDialogueTab}-${i}`}
                          className="rounded-md bg-[#0C0507] border border-[#3B141C] px-3 py-2 text-xs leading-relaxed"
                        >
                          <span
                            className={`font-semibold mr-2 ${
                              line.speaker === 'player' ? 'text-[#38BDF8]' : 'text-[#F87171]'
                            }`}
                          >
                            {speakerLabel}:
                          </span>
                          <span className="text-[#FEF2F2]">
                            {formatDialogueLine(line, lang, previewPlayerName)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Mandatory Alive Surrender Strip */}
                <div className="rounded-lg border border-[#22C55E]/35 bg-[#0D1A14] px-3.5 py-2.5 flex items-start gap-2.5">
                  <HeartHandshake className="w-4 h-4 text-[#4ADE80] shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="text-[11px] text-[#DCFCE7] leading-snug">
                    <span className="font-semibold text-[#86EFAC]">
                      {lang === 'hi'
                        ? 'अनिवार्य समर्पण समाप्ति — रक्तबीज कभी नहीं मरता:'
                        : 'Mandatory Surrender — Raktabija Never Dies:'}
                    </span>{' '}
                    {lang === 'hi'
                      ? 'सभी प्रतिरूप तुरंत समाप्त होते हैं, आभा मीटर शून्य होता है, रक्तबीज झुककर संवाद (प्रस्थान सहित) बोलता है, लाल पोर्टल से जीवित लौटता है और असुर अग्निकुंड मुद्रा एक ही बार मिलती है।'
                      : 'All echoes clear immediately, Aura Meter resets to 0, Raktabija bows, plays Defeat → Surrender → Departure lines, glides alive through a crimson portal before removal, and grants Asura Caldera Seal once (Rank III · unlocks Shaiva Dungeon).'}
                  </div>
                </div>

                {/* Quick Boss 02 Commands */}
                <div className="grid grid-cols-1 gap-2">
                  {[
                    {
                      cmd: '/function bs_chakra/complete_level_asura',
                      label: lang === 'hi' ? 'असुर लेवल +1 (10 पर बॉस उदय)' : 'Advance Asura level (+1 to Lv.10)',
                    },
                    {
                      cmd: '/function bs_chakra/spawn_raktabija',
                      label: lang === 'hi' ? 'रक्तबीज बुलाएँ (केवल Lv.10 के बाद)' : 'Spawn Raktabija (after Lv.10)',
                    },
                  ].map((item) => (
                    <button
                      key={item.cmd}
                      type="button"
                      onClick={() => handleCopy(item.cmd, item.cmd)}
                      className="rounded-md border border-[#591C26] bg-[#18090D] hover:bg-[#240D13] px-2.5 py-1.5 flex items-center justify-between gap-2 text-left cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-[10px] text-[#D1B8B8]">{item.label}</div>
                        <code className="block text-[10.5px] font-mono text-[#FECACA] truncate">
                          {item.cmd}
                        </code>
                      </div>
                      {copiedKey === item.cmd ? (
                        <Check className="w-3.5 h-3.5 text-[#4ADE80] shrink-0" aria-hidden="true" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" aria-hidden="true" />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {selection.kind === 'boss' && selection.id === 'mahadev' && (
              <div className="rounded-xl border border-[#0284C7]/70 bg-[#07131E] p-4 sm:p-5 space-y-4">
                {/* Boss 03 Header with Animated Trishul, Crescent Moon Halo & Third-Eye SVG */}
                <div className="space-y-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`w-[86px] h-[86px] shrink-0 rounded-xl border bg-[#040C14] flex items-center justify-center overflow-hidden relative transition-colors ${
                        mahadevAnimState === 'third_eye_judgment'
                          ? 'border-[#BAE6FD]'
                          : mahadevAnimState === 'blessing'
                            ? 'border-[#FCD34D]/75'
                            : 'border-[#0284C7]/80'
                      }`}
                    >
                      <svg
                        viewBox="0 0 120 120"
                        className="w-20 h-20 overflow-visible"
                        role="img"
                        aria-label="Mahadev Trishul, crescent moon halo, and radiant third-eye emblem"
                      >
                        {/* Outer serene divine ring */}
                        <g
                          className={
                            mahadevAnimState === 'rudra_tandav'
                              ? 'bs-aura-spin-cw'
                              : mahadevAnimState === 'crescent_moon_guard'
                                ? 'bs-aura-spin-ccw'
                                : 'bs-aura-spin-cw'
                          }
                          style={{
                            ['--aura-spin-dur' as string]:
                              mahadevAnimState === 'rudra_tandav'
                                ? '4.5s'
                                : mahadevAnimState === 'crescent_moon_guard'
                                  ? '9s'
                                  : '22s',
                          }}
                        >
                          <circle
                            cx="60"
                            cy="60"
                            r="50"
                            fill="none"
                            stroke={
                              mahadevAnimState === 'blessing'
                                ? '#FCD34D'
                                : mahadevAnimState === 'crescent_moon_guard'
                                  ? '#7DD3FC'
                                  : '#38BDF8'
                            }
                            strokeOpacity={mahadevAnimState === 'crescent_moon_guard' ? '0.92' : '0.62'}
                            strokeWidth={mahadevAnimState === 'crescent_moon_guard' ? '2.5' : '1.3'}
                            strokeDasharray="12 6 3 6"
                          />
                        </g>

                        {/* Drifting gentle blue-white ash/light particles */}
                        {[24, 42, 78, 96].map((ax, i) => (
                          <circle
                            key={`mh-ash-${i}`}
                            cx={ax}
                            cy={86 - (i % 2) * 16}
                            r={mahadevAnimState === 'blessing' ? 2.4 : 1.9}
                            fill={mahadevAnimState === 'blessing' ? '#FEF08A' : '#BAE6FD'}
                            className="bs-ash-float"
                            style={{
                              ['--ash-dur' as string]: `${2.0 + i * 0.3}s`,
                              animationDelay: `${i * 0.4}s`,
                            }}
                          />
                        ))}

                        {/* Crescent Moon Halo */}
                        <path
                          d="M28 50 A34 34 0 1 0 92 50 A26 26 0 1 1 28 50 Z"
                          fill={mahadevAnimState === 'blessing' ? '#FDE68A' : '#E0F2FE'}
                          fillOpacity={mahadevAnimState === 'crescent_moon_guard' ? '0.95' : '0.78'}
                          stroke={mahadevAnimState === 'crescent_moon_guard' ? '#38BDF8' : 'none'}
                          strokeWidth="1.2"
                        />

                        {/* Radiant Trishul Silhouette (lowers slightly in Blessing state) */}
                        <g
                          transform={
                            mahadevAnimState === 'blessing'
                              ? 'rotate(16 60 64)'
                              : mahadevAnimState === 'rudra_tandav'
                                ? 'rotate(-10 60 64)'
                                : 'rotate(0 60 64)'
                          }
                          style={{ transition: 'transform 300ms ease' }}
                        >
                          {/* Shaft */}
                          <rect x="57.5" y="24" width="5" height="78" rx="2" fill="#D97706" />
                          {/* Central Prong */}
                          <polygon points="60,8 65,30 60,27 55,30" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1" />
                          {/* Left & Right Curved Prongs */}
                          <path
                            d="M58 44 C42 44, 34 34, 37 18 C41 27, 45 34, 58 37 Z"
                            fill="#38BDF8"
                            stroke="#BAE6FD"
                            strokeWidth="1"
                          />
                          <path
                            d="M62 44 C78 44, 86 34, 83 18 C79 27, 75 34, 62 37 Z"
                            fill="#38BDF8"
                            stroke="#BAE6FD"
                            strokeWidth="1"
                          />
                        </g>

                        {/* Third-Eye Radiant Flare Core */}
                        <g
                          className="bs-divine-pulse"
                          style={{
                            ['--divine-dur' as string]:
                              mahadevAnimState === 'third_eye_judgment' ? '0.8s' : '2.4s',
                          }}
                        >
                          <ellipse
                            cx="60"
                            cy="57"
                            rx={mahadevAnimState === 'third_eye_judgment' ? 11 : 7}
                            ry={mahadevAnimState === 'third_eye_judgment' ? 16 : 11}
                            fill={mahadevAnimState === 'blessing' ? '#FCD34D' : '#38BDF8'}
                            fillOpacity="0.92"
                            stroke="#E0F2FE"
                            strokeWidth="1.3"
                          />
                          <ellipse
                            cx="60"
                            cy="57"
                            rx="3.2"
                            ry={mahadevAnimState === 'third_eye_judgment' ? 8 : 5.5}
                            fill="#FFFFFF"
                          />
                        </g>
                      </svg>
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10.5px] font-mono text-[#7DD3FC]">
                        {MAHADEV_ENTITY_ID} · Shaiva Dungeon (63×52×63)
                      </div>
                      <h2 className="font-display text-base sm:text-lg font-bold text-[#F0F9FF] leading-tight">
                        {lang === 'hi'
                          ? 'बॉस 03: महादेव — तपस्वी स्वामी'
                          : 'Boss 03: Mahadev — The Ascetic Lord'}
                      </h2>
                      <div className="text-xs text-[#BAE6FD]/90">
                        {MAHADEV_BASE_HP} base HP (scales Lv.1–10) · {MAHADEV_BASE_DMG} base DMG ·{' '}
                        {lang === 'hi' ? 'आज्ञा एवं विशुद्ध चक्र समन्वय' : 'Ajna & Vishuddha Synergy'}
                      </div>
                    </div>
                  </div>

                  {/* Full-width Respectful Guardian & Real Player Skin Badge */}
                  <div className="rounded-lg border border-[#0C4A6E] bg-[#0A1D2C] px-3 py-2 text-[11px] text-[#E0F2FE] flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <span className="font-semibold text-[#FDE68A] shrink-0">
                      {lang === 'hi' ? 'गरिमामय रक्षक एवं असली स्किन नियम:' : 'Respectful Guardian & Real Skin:'}
                    </span>
                    <span className="text-[#CBD5E1] leading-snug">
                      {lang === 'hi'
                        ? 'विनम्र, शांत और ज्ञानी गुरु जो केवल आपकी असली Minecraft स्किन और नाम के साथ परीक्षा लेते हैं — कभी नहीं मरते।'
                        : 'Calm, polite, dignified divine trial. Real Minecraft skin & dynamic name only (no fixed hero NPC). Non-lethal blessing ending.'}
                    </span>
                  </div>
                </div>

                {/* Mahavira Sword Full Concept Showcase */}
                <MahaviraSwordShowcase lang={lang} iconUrl={mahaviraSwordUrl} />

                {/* Level 10 Boss Spawn Gate Tracker (Shaiva Dungeon) */}
                <div className="rounded-lg border border-[#0C4A6E] bg-[#0A1D2C] p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-[#BAE6FD]">
                      {lang === 'hi'
                        ? `बॉस उदय शर्त: शैव कालकोठरी लेवल ${completedLevels.shaiva}/10`
                        : `Spawn Gate: Shaiva Dungeon Level ${completedLevels.shaiva}/10`}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => stepDungeonLevel('shaiva', 1)}
                        className="px-2 py-0.5 rounded border border-[#0369A1] bg-[#0E2B42] hover:bg-[#133A59] text-[10.5px] text-[#E0F2FE] cursor-pointer"
                      >
                        +1 Lv
                      </button>
                      <button
                        type="button"
                        onClick={() => setDungeonLevelExact('shaiva', REQUIRED_BOSS_LEVEL)}
                        className="px-2 py-0.5 rounded border border-[#38BDF8]/80 bg-[#0284C7] hover:bg-[#0369A1] text-[10.5px] font-semibold text-[#F0F9FF] cursor-pointer"
                      >
                        Lv.10
                      </button>
                      <button
                        type="button"
                        onClick={() => setDungeonLevelExact('shaiva', 0)}
                        className="px-2 py-0.5 rounded border border-[#0C4A6E] text-[10.5px] text-[#7DD3FC] hover:text-[#F0F9FF] cursor-pointer"
                      >
                        Reset
                      </button>
                    </div>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#061522] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#38BDF8] transition-all duration-300"
                      style={{ width: `${(completedLevels.shaiva / REQUIRED_BOSS_LEVEL) * 100}%` }}
                    />
                  </div>
                  <div className="text-[10.5px] text-[#7DD3FC]">
                    {completedLevels.shaiva >= REQUIRED_BOSS_LEVEL
                      ? lang === 'hi'
                        ? 'लेवल 10 पूर्ण! महादेव पावन परीक्षा के लिए उपस्थित होने को तैयार हैं।'
                        : 'Level 10 Cleared! Mahadev is ready to appear for the sacred trial.'
                      : lang === 'hi'
                        ? 'महादेव केवल शैव कालकोठरी का लेवल 10 पूर्ण करने के बाद ही प्रकट होते हैं।'
                        : 'Mahadev spawns ONLY after completing Shaiva Dungeon Level 10.'}
                  </div>
                </div>

                {/* 6-State Divine Animation Previewer */}
                <div className="rounded-lg border border-[#0369A1]/60 bg-[#081926] p-3.5 space-y-2.5">
                  <div className="text-[11px] font-semibold text-[#BAE6FD] flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
                    <span>
                      {lang === 'hi'
                        ? 'दिव्य मुद्रा एवं एनिमेशन पूर्वावलोकन (6 स्थितियाँ)'
                        : 'Divine Stance & Animation Preview (6 States)'}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {MAHADEV_ANIM_STATES.map((anim) => {
                      const active = mahadevAnimState === anim.id;
                      return (
                        <button
                          key={anim.id}
                          type="button"
                          onClick={() => setMahadevAnimState(anim.id)}
                          aria-pressed={active}
                          className={`px-2.5 py-1 rounded text-[11px] font-medium border transition-colors cursor-pointer ${
                            active
                              ? anim.id === 'blessing'
                                ? 'bg-[#854D0E] border-[#FCD34D] text-[#FEFCE8]'
                                : 'bg-[#0284C7] border-[#7DD3FC] text-[#F0F9FF]'
                              : 'bg-[#05121D] border-[#163B59] text-[#7DD3FC] hover:text-[#F0F9FF]'
                          }`}
                        >
                          {lang === 'hi' ? anim.nameHi : anim.nameEn}
                        </button>
                      );
                    })}
                  </div>
                  {(() => {
                    const activeAnim = MAHADEV_ANIM_STATES.find((a) => a.id === mahadevAnimState)!;
                    return (
                      <div className="text-[11px] text-[#CBD5E1] leading-snug">
                        <span className="font-semibold text-[#FDE68A]">
                          {lang === 'hi' ? activeAnim.nameHi : activeAnim.nameEn}:
                        </span>{' '}
                        {lang === 'hi' ? activeAnim.actionHi : activeAnim.actionEn}{' '}
                        <span className="text-[#7DD3FC]">
                          ({lang === 'hi' ? activeAnim.purposeHi : activeAnim.purposeEn})
                        </span>
                      </div>
                    );
                  })()}
                </div>

                {/* Phase I–III Selector */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {MAHADEV_PHASES.map((ph) => {
                    const active = mahadevPhase === ph.phase;
                    return (
                      <button
                        key={ph.phase}
                        type="button"
                        onClick={() => setMahadevPhase(ph.phase)}
                        className={`rounded-lg border p-2.5 text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#0D2840] border-[#38BDF8]'
                            : 'bg-[#061522] border-[#143752] hover:border-[#0284C7]'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[10.5px] font-mono">
                          <span style={{ color: ph.accentHex }}>
                            {lang === 'hi' ? `चरण ${ph.phase}` : `Phase ${ph.phase}`}
                          </span>
                          <span className="text-[#94A3B8]">{ph.hpRange}</span>
                        </div>
                        <div className="text-xs font-semibold text-[#F0F9FF] mt-0.5">
                          {lang === 'hi' ? ph.nameHi : ph.nameEn}
                        </div>
                        <div className="text-[10.5px] text-[#CBD5E1] leading-snug mt-1">
                          {lang === 'hi' ? ph.behaviorHi : ph.behaviorEn}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* 8 Signature Attacks Grid */}
                <div className="space-y-2">
                  <div className="text-[11px] font-semibold text-[#7DD3FC]">
                    {lang === 'hi'
                      ? '8 प्रमुख हमले (स्पष्ट चेतावनी और निष्पक्ष बचाव सहित)'
                      : '8 Signature Attacks (Telegraphed & Fair Counterplay)'}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {MAHADEV_ATTACKS.map((atk) => {
                      const unlockedInPhase = atk.phaseUnlock <= mahadevPhase;
                      return (
                        <div
                          key={atk.id}
                          className={`rounded-lg border p-2.5 transition-opacity ${
                            unlockedInPhase
                              ? 'bg-[#0A1D2C] border-[#164E63]'
                              : 'bg-[#06121C] border-[#0E2F3E] opacity-55'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-[#F0F9FF]">
                              {lang === 'hi' ? atk.nameHi : atk.nameEn}
                            </span>
                            <span className="text-[10px] font-mono tabular-nums text-[#38BDF8]">
                              P{atk.phaseUnlock}+ · {atk.cooldownSec}s · {atk.rangeBlocks}m
                            </span>
                          </div>
                          <p className="text-[11px] text-[#CBD5E1] leading-snug mt-1">
                            {lang === 'hi' ? atk.summaryHi : atk.summaryEn}
                          </p>
                          <div className="text-[10px] text-[#7DD3FC] mt-1">
                            {lang === 'hi' ? 'बचाव:' : 'Counterplay:'}{' '}
                            {lang === 'hi' ? atk.counterplayHi : atk.counterplayEn}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 5-Tab Bilingual Dialogue Preview (incl. Final Phase, Blessing & Foreshadowing!) */}
                <div className="rounded-lg border border-[#0C4A6E] bg-[#061522] p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          { id: 'start', en: 'Start', hi: 'आरंभ' },
                          { id: 'midgame', en: 'Midgame (50%)', hi: 'मध्य (50%)' },
                          { id: 'final_phase', en: 'Final Phase', hi: 'अंतिम चरण' },
                          { id: 'blessing', en: 'Blessing', hi: 'आशीर्वाद' },
                          { id: 'foreshadowing', en: 'Foreshadowing', hi: 'भविष्यवाणी' },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setMahadevDialogueTab(tab.id)}
                          className={`px-2.5 py-1 rounded text-[11px] font-medium border transition-colors cursor-pointer ${
                            mahadevDialogueTab === tab.id
                              ? 'bg-[#0284C7] border-[#7DD3FC] text-[#F0F9FF]'
                              : 'bg-[#040E18] border-[#163B59] text-[#7DD3FC] hover:text-[#F0F9FF]'
                          }`}
                        >
                          {lang === 'hi' ? tab.hi : tab.en}
                        </button>
                      ))}
                    </div>
                    <label className="flex items-center gap-1.5 text-[10.5px] text-[#BAE6FD]">
                      <span>{lang === 'hi' ? 'नाम:' : 'Player:'}</span>
                      <input
                        type="text"
                        value={previewPlayerName}
                        onChange={(e) => setPreviewPlayerName(e.target.value)}
                        aria-label="Preview player name in Mahadev dialogue"
                        className="w-24 rounded border border-[#0C4A6E] bg-[#040C14] px-2 py-0.5 text-[11px] text-[#F0F9FF]"
                      />
                    </label>
                  </div>

                  <div className="space-y-1.5">
                    {MAHADEV_DIALOGUES[mahadevDialogueTab].map((line, i) => (
                      <div
                        key={`mh-${mahadevDialogueTab}-${i}`}
                        className="rounded-md bg-[#040C14] border border-[#12304A] px-3 py-2 text-xs leading-relaxed"
                      >
                        <span className="font-semibold mr-2 text-[#38BDF8]">
                          {lang === 'hi' ? 'महादेव' : 'Mahadev'}:
                        </span>
                        <span className="text-[#F0F9FF]">
                          {formatDialogueLine(line, lang, previewPlayerName)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Mandatory Non-Lethal Divine Recognition Strip */}
                <div className="rounded-lg border border-[#FCD34D]/35 bg-[#1B180A] px-3.5 py-2.5 flex items-start gap-2.5">
                  <HeartHandshake className="w-4 h-4 text-[#FCD34D] shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="text-[11px] text-[#FEF9C3] leading-snug">
                    <span className="font-semibold text-[#FDE047]">
                      {lang === 'hi'
                        ? 'पावन समाप्ति — महादेव कभी नहीं मरते:'
                        : 'Divine Recognition — Mahadev Is Never Killed:'}
                    </span>{' '}
                    {lang === 'hi'
                      ? 'नीली ज्वालाएँ शांत प्रकाश बन जाती हैं, त्रिशूल झुकता है, आशीर्वाद और विष्णु व अज्ञात छाया की भविष्यवाणी सुनाई देती है (रहस्य उजागर किए बिना), महावीर तलवार और शैव मुद्रा एक बार मिलती है, रैंक IV (88/100) जागती है और वैष्णव कालकोठरी खुलती है।'
                      : 'Blue flames soften into gentle light, Mahadev lowers the Trishul, speaks the Blessing & Vishnu/unknown-danger Foreshadowing (mystery preserved), awards Mahavira Sword + Shaiva Trishul Seal ONCE, activates Rank IV Mahadev Aura (88/100), unlocks Vaishnava Dungeon, and departs peacefully in divine light.'}
                  </div>
                </div>

                {/* Full-Width Non-Truncated Boss 03 Commands */}
                <div className="grid grid-cols-1 gap-2">
                  {[
                    {
                      cmd: '/function bs_chakra/complete_level_shaiva',
                      label: lang === 'hi' ? 'शैव लेवल +1 (10 पर महादेव प्रकट)' : 'Advance Shaiva level (+1 to Lv.10)',
                    },
                    {
                      cmd: '/function bs_chakra/spawn_mahadev',
                      label: lang === 'hi' ? 'महादेव को बुलाएँ (केवल Lv.10 के बाद)' : 'Spawn Mahadev (after Lv.10)',
                    },
                    {
                      cmd: `/give @s ${MAHAVIRA_SWORD_ID}`,
                      label: lang === 'hi' ? 'महावीर तलवार प्राप्त करें (परीक्षण हेतु)' : 'Give Mahavira Sword (reward weapon)',
                    },
                  ].map((item) => (
                    <button
                      key={item.cmd}
                      type="button"
                      onClick={() => handleCopy(item.cmd, item.cmd)}
                      className="rounded-md border border-[#0C4A6E] bg-[#081926] hover:bg-[#0D2840] px-2.5 py-1.5 flex items-center justify-between gap-2 text-left cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-[10px] text-[#7DD3FC]">{item.label}</div>
                        <code className="block text-[10.5px] font-mono text-[#E0F2FE] break-all">
                          {item.cmd}
                        </code>
                      </div>
                      {copiedKey === item.cmd ? (
                        <Check className="w-3.5 h-3.5 text-[#4ADE80] shrink-0" aria-hidden="true" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" aria-hidden="true" />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {selection.kind === 'boss' && selection.id === 'vishnu' && (
              <VishnuShowcase
                lang={lang}
                previewPlayerName={previewPlayerName}
                onPreviewPlayerNameChange={setPreviewPlayerName}
                completedLevel={completedLevels.vaishnava}
                copiedKey={copiedKey}
                onCopy={handleCopy}
                initialFocus="vishnu"
              />
            )}

            {/* Quick Copy Command Strip */}
            <div className="rounded-xl border border-[#222E3A] bg-[#0F141B] p-3.5 flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="text-[10.5px] text-[#7E92A4]">
                  {selection.kind === 'boss'
                    ? selection.id === 'vishnu'
                      ? lang === 'hi'
                        ? 'बॉस 04 बुलाने का फ़ंक्शन (Lv.10 के बाद)'
                        : 'Boss 04 spawn function (after Lv.10)'
                      : selection.id === 'mahadev'
                        ? lang === 'hi'
                          ? 'बॉस 03 बुलाने का फ़ंक्शन (Lv.10 के बाद)'
                          : 'Boss 03 spawn function (after Lv.10)'
                        : selection.id === 'raktabija'
                          ? lang === 'hi'
                            ? 'बॉस 02 बुलाने का फ़ंक्शन (Lv.10 के बाद)'
                            : 'Boss 02 spawn function (after Lv.10)'
                          : lang === 'hi'
                            ? 'बॉस 01 बुलाने का फ़ंक्शन (Lv.10 के बाद)'
                            : 'Boss 01 spawn function (after Lv.10)'
                    : selection.kind === 'stage'
                      ? 'Gate-checked entry function'
                      : 'Quick /give command'}
                </div>
                <code className="block text-xs font-mono text-[#E2E8F0] truncate">
                  {activeCommand}
                </code>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(activeCommand, activeCommand)}
                className="px-3 py-1.5 rounded-md border border-[#324150] bg-[#161E27] hover:bg-[#1E2A36] text-xs font-medium text-[#E2E8F0] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                {copiedKey === activeCommand ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#4ADE80]" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* All 3 Boss Fighting Arena Previews */}
        <BossArenasPreview
          lang={lang}
          focusArena="all"
          onInspectBoss={(id) => setSelection({ kind: 'boss', id })}
        />

        {/* Downloadable 3-Boss Add-on Posters */}
        <BossPosterGallery lang={lang} />
      </main>
    </div>
  );
}
