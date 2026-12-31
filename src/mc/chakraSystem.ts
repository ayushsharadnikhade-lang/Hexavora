import JSZip from 'jszip';
import { getCompatProfile, type GameCompatMode } from './compat';
import { sanitizeSlug } from './mcfunction';
import { encodeMcStructure } from './nbt';
import {
  buildMythicDungeon,
  generateAllMythicLootTables,
  getMythicLootTablePath,
  MYTHIC_LEVEL_META_BY_NUM,
  type MythicDungeonId,
  type MythicLevel,
} from './mythicDungeons';
import {
  KALIYA_ATTACKS,
  KALIYA_BASE_DMG,
  KALIYA_BASE_HP,
  KALIYA_DIALOGUES,
  KALIYA_ENTITY_ID,
  KALIYA_PHASES,
  KALIYA_SURRENDER_HP_FLOOR,
  LANGUAGE_PROMPT_TEXT,
  buildEmptyLootTableJson,
  buildKaliyaAnimationControllerJson,
  buildKaliyaAnimationsJson,
  buildKaliyaBehaviorEntityJson,
  buildKaliyaClientEntityJson,
  buildKaliyaGeometryJson,
  buildKaliyaRenderControllerJson,
} from './kaliyaNaag';
import { getKaliyaFallbackPng } from './kaliyaNaagTexture';
import {
  RAKTABIJA_ATTACKS,
  RAKTABIJA_AURA_ANIMS,
  RAKTABIJA_AURA_CAP,
  RAKTABIJA_BASE_DMG,
  RAKTABIJA_BASE_HP,
  RAKTABIJA_DIALOGUES,
  RAKTABIJA_ECHO_ID,
  RAKTABIJA_ENTITY_ID,
  RAKTABIJA_MAX_ECHOES,
  RAKTABIJA_PHASES,
  RAKTABIJA_SURRENDER_HP_FLOOR,
  buildRaktabijaAnimationControllerJson,
  buildRaktabijaAnimationsJson,
  buildRaktabijaBehaviorEntityJson,
  buildRaktabijaClientEntityJson,
  buildRaktabijaEchoAnimationsJson,
  buildRaktabijaEchoBehaviorEntityJson,
  buildRaktabijaEchoClientEntityJson,
  buildRaktabijaEchoGeometryJson,
  buildRaktabijaEchoRenderControllerJson,
  buildRaktabijaGeometryJson,
  buildRaktabijaRenderControllerJson,
} from './raktabija';
import { getRaktabijaFallbackPng } from './raktabijaTexture';
import {
  MAHADEV_ANIM_STATES,
  MAHADEV_ATTACKS,
  MAHADEV_BASE_DMG,
  MAHADEV_BASE_HP,
  MAHADEV_DIALOGUES,
  MAHADEV_ENTITY_ID,
  MAHADEV_PHASES,
  MAHADEV_SURRENDER_HP_FLOOR,
  MAHADEV_VOICE_PARIKSHA_EVENT,
  MAHAVIRA_SWORD_ICON_KEY,
  MAHAVIRA_SWORD_ID,
  MAHAVIRA_SWORD_STATS,
  buildMahadevAnimationControllerJson,
  buildMahadevAnimationsJson,
  buildMahadevBehaviorEntityJson,
  buildMahadevClientEntityJson,
  buildMahadevGeometryJson,
  buildMahadevRenderControllerJson,
  buildMahadevSoundDefinitionsEntries,
  buildMahaviraSwordAttachableJson,
  buildMahaviraSwordAnimationsJson,
  buildMahaviraSwordGeometryJson,
  buildMahaviraSwordItemJson,
} from './mahadev';
import { sanitizeDialogueMapForMcpe } from './hinglish';
import {
  getMahadevFallbackPng,
  getMahaviraSwordFallbackPng,
  getMahaviraSwordModelFallbackPng,
} from './mahadevTexture';
import {
  SURYAPUTRA_PIECES,
  SURYAPUTRA_POWERS,
  SURYAPUTRA_POWER_CONFIG,
  VISHNU_ANIM_STATES,
  VISHNU_ATTACKS,
  VISHNU_BASE_DMG,
  VISHNU_BASE_HP,
  VISHNU_DIALOGUES,
  VISHNU_ENTITY_ID,
  VISHNU_PHASES,
  VISHNU_REST_QUEST_TICKS,
  VISHNU_SURRENDER_HP_FLOOR,
  VISHNU_VOICE_LONG_EVENT,
  VISHNU_VOICE_SHORT_EVENT,
  buildSuryaputraArmourAnimationsJson,
  buildSuryaputraArmourGeometryJson,
  buildSuryaputraAttachableJson,
  buildSuryaputraItemJson,
  buildSuryaputraRenderControllersJson,
  buildVishnuAnimationControllerJson,
  buildVishnuAnimationsJson,
  buildVishnuBehaviorEntityJson,
  buildVishnuClientEntityJson,
  buildVishnuGeometryJson,
  buildVishnuRenderControllerJson,
  buildVishnuSoundDefinitionsJson,
} from './vishnu';
import { getSuryaputraFallbackPng, getVishnuFallbackPng } from './vishnuTexture';
import { appendQaModeAssets, buildQaModeScriptSection } from './qaTestMode';

export type ChakraId =
  | 'root'
  | 'sacral'
  | 'solar'
  | 'heart'
  | 'throat'
  | 'third_eye'
  | 'crown';

export type ChakraItemKey =
  | ChakraId
  | 'medallion'
  | 'mahavira_sword'
  | 'suryaputra_crown'
  | 'suryaputra_kavacha'
  | 'suryaputra_bracers'
  | 'suryaputra_greaves'
  | `upgrade_${MythicDungeonId}`;

export type MythicAffinityId = MythicDungeonId;

export interface ChakraEffectSpec {
  id: string;
  label: string;
  amplifier: number;
  levelRoman: string;
}

export interface ChakraAbilitySpec {
  name: string;
  shortDesc: string;
  baseCooldownSec: number;
  radiusBlocks: number;
  particle: string;
  sound: string;
  powerKind: 'shield' | 'tidal' | 'flame' | 'heal' | 'sonic' | 'sight' | 'cosmic';
}

export interface ChakraSpec {
  id: ChakraId;
  order: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  itemId: string;
  iconKey: string;
  sanskritName: string;
  englishName: string;
  shortLabel: string;
  bijaMantra: string;
  element: string;
  petals: number;
  bodyZone: string;
  diagramY: number;
  colorHex: string;
  rimHex: string;
  glowHex: string;
  chatColor: string;
  tagline: string;
  summary: string;
  passiveEffects: ChakraEffectSpec[];
  ability: ChakraAbilitySpec;
  bonusDamagePct: number;
  bonusDefensePct: number;
  bonusHpHearts: number;
  dungeonSynergies: MythicAffinityId[];
  recipePattern: [string, string, string];
  recipeKey: Record<string, string>;
}

/**
 * Sequential 4-Dungeon Chakra Upgrade Chain (ZERO bosses spawned yet):
 *   7/7 Chakras → Ancient Dungeon → Upgrade Seal II (Void)
 *               → Asura Dungeon   → Upgrade Seal III (Asura)
 *               → Shaiva Dungeon  → Upgrade Seal IV (Shaiva)
 *               → Vaishnava Dungeon → Upgrade Seal V (Vaishnava Supreme)
 */
export interface DungeonProgressionStage {
  stageOrder: 1 | 2 | 3 | 4;
  dungeonId: MythicDungeonId;
  dungeonName: string;
  upgradeItemId: string;
  upgradeIconKey: string;
  upgradeName: string;
  rankLabel: string;
  rankNumeral: 'II' | 'III' | 'IV' | 'V';
  requiresStage: 'seven_chakras' | MythicDungeonId;
  requirementLabel: string;
  accentHex: string;
  rimHex: string;
  glowHex: string;
  chatColor: string;
  powerMultiplierPct: number; // Added power bonus over base 7-chakra stats
  cooldownReductionPct: number;
  effectBoostAmp: number; // +amplifier added to passive effects at this tier
  extraEffects: ChakraEffectSpec[];
  summary: string;
  unlockFunction: string;
  enterFunction: string;
}

export interface ChakraAddonConfig {
  packName: string;
  compat: GameCompatMode;
  enablePassiveAuras: boolean;
  enableActiveBursts: boolean;
  enableCrafting: boolean;
  enableBossHook: boolean;
  enableFullAlignmentBonus: boolean;
  includeMythicDungeons: boolean;
  dungeonStructureLevel: MythicLevel;
  cooldownScale: number; // 0.5 .. 2.0
  effectTierMode: 'balanced' | 'mythic';
}

export interface ChakraAssets {
  orbIcons: Record<ChakraId, Uint8Array>;
  medallionIcon: Uint8Array;
  sealIcons?: Partial<Record<MythicDungeonId, Uint8Array>>;
  kaliyaTexture?: Uint8Array;
  raktabijaTexture?: Uint8Array;
  raktabijaEchoTexture?: Uint8Array;
  mahadevTexture?: Uint8Array;
  mahadevVoiceParikshaOgg?: Uint8Array;
  mahaviraSwordIcon?: Uint8Array;
  mahaviraSwordModelTexture?: Uint8Array;
  vishnuTexture?: Uint8Array;
  vishnuVoiceLongOgg?: Uint8Array;
  vishnuVoiceShortOgg?: Uint8Array;
  suryaputraIcons?: Partial<Record<'crown' | 'kavacha' | 'bracers' | 'greaves', Uint8Array>>;
  suryaputraArmourTexture?: Uint8Array;
  packIconBytes?: Uint8Array;
}

export interface BuiltChakraAddon {
  filename: string;
  bytes: Uint8Array;
  blob: Blob;
  chakraCount: number;
  upgradeSealCount: number;
  dungeonStructureCount: number;
  lootTableCount: number;
  itemCount: number;
  recipeCount: number;
  functionCount: number;
  bossCount: number;
  languages: ('en' | 'hi')[];
  compat: GameCompatMode;
  commands: { id: ChakraItemKey; name: string; itemId: string; giveCommand: string }[];
  functions: string[];
}

export interface AlignmentStats {
  unlockedCount: number;
  upgradeRank: 0 | 1 | 2 | 3 | 4 | 5;
  upgradeRankLabel: string;
  totalDamagePct: number;
  totalDefensePct: number;
  totalBonusHearts: number;
  cooldownReductionPct: number;
  fullAlignment: boolean;
  tierLabel: string;
  nextGateDungeon: MythicDungeonId | 'complete';
  nextGateLabel: string;
  unlockedDungeons: MythicDungeonId[];
  bossReadinessLevel: number;
}

export interface AuraProfile {
  auraScore: number; // 0..100
  title: string;
  subtitle: string;
  primaryHex: string;
  secondaryHex: string;
  glowHex: string;
  spinDurationSec: number;
  breathDurationSec: number;
  wispCount: number;
  showHalo: boolean;
  showLightning: boolean;
  showShockwave: boolean;
  showSudarshana: boolean;
  showCrescent: boolean;
  haloSpokes: number;
  ringParticles: string[];
}

export const CHAKRA_NAMESPACE = 'blocksmith';
export const CHAKRA_MEDALLION_ID = `${CHAKRA_NAMESPACE}:chakra_medallion`;
export const CHAKRA_MEDALLION_ICON_KEY = 'blocksmith_chakra_medallion';
export const REQUIRED_BOSS_LEVEL = 10;

export function canSpawnMainBoss(completedLevel: number): boolean {
  return completedLevel >= REQUIRED_BOSS_LEVEL;
}

export const DEFAULT_CHAKRA_CONFIG: ChakraAddonConfig = {
  packName: 'Chakras & Mythic Dungeons',
  compat: 'universal',
  enablePassiveAuras: true,
  enableActiveBursts: true,
  enableCrafting: true,
  enableBossHook: true,
  enableFullAlignmentBonus: true,
  includeMythicDungeons: true,
  dungeonStructureLevel: 10,
  cooldownScale: 1.0,
  effectTierMode: 'balanced',
};

export const DUNGEON_PROGRESSION_ORDER: readonly MythicDungeonId[] = [
  'ancient',
  'asura',
  'shaiva',
  'vaishnava',
];

export const DUNGEON_PROGRESSION_STAGES: readonly DungeonProgressionStage[] = [
  {
    stageOrder: 1,
    dungeonId: 'ancient',
    dungeonName: 'Ancient Dungeon',
    upgradeItemId: `${CHAKRA_NAMESPACE}:chakra_upgrade_ancient`,
    upgradeIconKey: 'blocksmith_seal_ancient',
    upgradeName: 'Ancient Void Seal',
    rankLabel: 'Void Awakened',
    rankNumeral: 'II',
    requiresStage: 'seven_chakras',
    requirementLabel: 'Activate all 7 Chakras first',
    accentHex: '#A855F7',
    rimHex: '#4C1D95',
    glowHex: '#E9D5FF',
    chatColor: '§d',
    powerMultiplierPct: 30,
    cooldownReductionPct: 15,
    effectBoostAmp: 0,
    extraEffects: [{ id: 'resistance', label: 'Resistance', amplifier: 0, levelRoman: 'I' }],
    summary:
      'Claimed inside the Ancient Dungeon void sanctum. Elevates all 7 Chakras to Void Tier (+30% power, -15% cooldowns) and unlocks Asura Dungeon.',
    unlockFunction: 'bs_chakra/enter_ancient',
    enterFunction: 'bs_chakra/enter_ancient',
  },
  {
    stageOrder: 2,
    dungeonId: 'asura',
    dungeonName: 'Asura Dungeon',
    upgradeItemId: `${CHAKRA_NAMESPACE}:chakra_upgrade_asura`,
    upgradeIconKey: 'blocksmith_seal_asura',
    upgradeName: 'Asura Caldera Seal',
    rankLabel: 'Asura Forged',
    rankNumeral: 'III',
    requiresStage: 'ancient',
    requirementLabel: 'Claim Ancient Void Seal',
    accentHex: '#EF4444',
    rimHex: '#7F1D1D',
    glowHex: '#FCA5A5',
    chatColor: '§c',
    powerMultiplierPct: 65,
    cooldownReductionPct: 28,
    effectBoostAmp: 1,
    extraEffects: [{ id: 'strength', label: 'Strength', amplifier: 1, levelRoman: 'II' }],
    summary:
      'Forged in the molten Asura fortress. Drives all 7 Chakras to +65% power, +1 passive tier, -28% cooldowns, and unlocks Shaiva Dungeon.',
    unlockFunction: 'bs_chakra/enter_asura',
    enterFunction: 'bs_chakra/enter_asura',
  },
  {
    stageOrder: 3,
    dungeonId: 'shaiva',
    dungeonName: 'Shaiva Dungeon',
    upgradeItemId: `${CHAKRA_NAMESPACE}:chakra_upgrade_shaiva`,
    upgradeIconKey: 'blocksmith_seal_shaiva',
    upgradeName: 'Shaiva Trishul Seal',
    rankLabel: 'Mahadev Blessed',
    rankNumeral: 'IV',
    requiresStage: 'asura',
    requirementLabel: 'Claim Asura Caldera Seal',
    accentHex: '#38BDF8',
    rimHex: '#0C4A6E',
    glowHex: '#BAE6FD',
    chatColor: '§b',
    powerMultiplierPct: 110,
    cooldownReductionPct: 40,
    effectBoostAmp: 1,
    extraEffects: [
      { id: 'speed', label: 'Speed', amplifier: 1, levelRoman: 'II' },
      { id: 'resistance', label: 'Resistance', amplifier: 1, levelRoman: 'II' },
    ],
    summary:
      'Sanctified beneath Shiva’s crescent moon cathedral. Boosts all 7 Chakras to +110% power, -40% cooldowns, and unlocks Vaishnava Dungeon.',
    unlockFunction: 'bs_chakra/enter_shaiva',
    enterFunction: 'bs_chakra/enter_shaiva',
  },
  {
    stageOrder: 4,
    dungeonId: 'vaishnava',
    dungeonName: 'Vaishnava Dungeon',
    upgradeItemId: `${CHAKRA_NAMESPACE}:chakra_upgrade_vaishnava`,
    upgradeIconKey: 'blocksmith_seal_vaishnava',
    upgradeName: 'Vaishnava Sudarshana Seal',
    rankLabel: 'Supreme Sovereign',
    rankNumeral: 'V',
    requiresStage: 'shaiva',
    requirementLabel: 'Claim Shaiva Trishul Seal',
    accentHex: '#F59E0B',
    rimHex: '#78350F',
    glowHex: '#FEF08A',
    chatColor: '§6',
    powerMultiplierPct: 175,
    cooldownReductionPct: 50,
    effectBoostAmp: 2,
    extraEffects: [
      { id: 'absorption', label: 'Absorption', amplifier: 2, levelRoman: 'III' },
      { id: 'regeneration', label: 'Regeneration', amplifier: 1, levelRoman: 'II' },
      { id: 'strength', label: 'Strength', amplifier: 2, levelRoman: 'III' },
    ],
    summary:
      'The ultimate Sudarshana Chakra ascension from the golden lotus citadel (+175% power, -50% cooldowns). Ready for Mythic bosses next.',
    unlockFunction: 'bs_chakra/enter_vaishnava',
    enterFunction: 'bs_chakra/enter_vaishnava',
  },
];

export const DUNGEON_STAGE_BY_ID: Record<MythicDungeonId, DungeonProgressionStage> =
  Object.fromEntries(DUNGEON_PROGRESSION_STAGES.map((s) => [s.dungeonId, s])) as Record<
    MythicDungeonId,
    DungeonProgressionStage
  >;

export const CHAKRA_MEDALLION_RECIPE = {
  pattern: ['RGS', 'ACA', 'EHP'] as [string, string, string],
  key: {
    R: 'minecraft:redstone',
    G: 'minecraft:gold_ingot',
    S: 'minecraft:blaze_powder',
    A: 'minecraft:amethyst_shard',
    C: 'minecraft:nether_star',
    E: 'minecraft:emerald',
    H: 'minecraft:diamond',
    P: 'minecraft:prismarine_shard',
  } as Record<string, string>,
};

export const CHAKRAS: readonly ChakraSpec[] = [
  {
    id: 'root',
    order: 1,
    itemId: `${CHAKRA_NAMESPACE}:chakra_root`,
    iconKey: 'blocksmith_chakra_root',
    sanskritName: 'Muladhara',
    englishName: 'Root Chakra',
    shortLabel: 'Root',
    bijaMantra: 'LAM',
    element: 'Earth',
    petals: 4,
    bodyZone: 'Base of Spine',
    diagramY: 84,
    colorHex: '#EF4444',
    rimHex: '#7F1D1D',
    glowHex: '#FCA5A5',
    chatColor: '§c',
    tagline: 'Grounding armor & stone-breaking shockwave',
    summary:
      'Anchors your body to the earth. Permanently grants Resistance and fires a knockback slam that throws nearby mobs back.',
    passiveEffects: [{ id: 'resistance', label: 'Resistance', amplifier: 0, levelRoman: 'I' }],
    ability: {
      name: 'Earth Guard',
      shortDesc: 'Shatters nearby attackers outward with brief Resistance II.',
      baseCooldownSec: 12,
      radiusBlocks: 5,
      particle: 'minecraft:huge_explosion_emitter',
      sound: 'random.anvil_land',
      powerKind: 'shield',
    },
    bonusDamagePct: 5,
    bonusDefensePct: 12,
    bonusHpHearts: 1,
    dungeonSynergies: ['asura'],
    recipePattern: ['ORO', 'RDR', 'ORO'],
    recipeKey: {
      O: 'minecraft:obsidian',
      R: 'minecraft:redstone',
      D: 'minecraft:iron_ingot',
    },
  },
  {
    id: 'sacral',
    order: 2,
    itemId: `${CHAKRA_NAMESPACE}:chakra_sacral`,
    iconKey: 'blocksmith_chakra_sacral',
    sanskritName: 'Svadhishthana',
    englishName: 'Sacral Chakra',
    shortLabel: 'Sacral',
    bijaMantra: 'VAM',
    element: 'Water',
    petals: 6,
    bodyZone: 'Lower Abdomen',
    diagramY: 71,
    colorHex: '#F97316',
    rimHex: '#7C2D12',
    glowHex: '#FDBA74',
    chatColor: '§6',
    tagline: 'Fluid underwater breathing & tidal surge',
    summary:
      'Unlocks effortless movement across rivers, oceans, and flooded temple basins with a forward tidal surge dash.',
    passiveEffects: [
      { id: 'water_breathing', label: 'Water Breathing', amplifier: 0, levelRoman: 'I' },
    ],
    ability: {
      name: 'Tide Flow',
      shortDesc: 'Surge forward rapidly while clearing danger and slowing foes.',
      baseCooldownSec: 10,
      radiusBlocks: 4,
      particle: 'minecraft:water_splash_particle',
      sound: 'liquid.splash',
      powerKind: 'tidal',
    },
    bonusDamagePct: 8,
    bonusDefensePct: 6,
    bonusHpHearts: 1,
    dungeonSynergies: ['shaiva'],
    recipePattern: ['POP', 'OGO', 'POP'],
    recipeKey: {
      P: 'minecraft:prismarine_shard',
      O: 'minecraft:orange_dye',
      G: 'minecraft:gold_ingot',
    },
  },
  {
    id: 'solar',
    order: 3,
    itemId: `${CHAKRA_NAMESPACE}:chakra_solar`,
    iconKey: 'blocksmith_chakra_solar',
    sanskritName: 'Manipura',
    englishName: 'Solar Plexus',
    shortLabel: 'Solar',
    bijaMantra: 'RAM',
    element: 'Fire',
    petals: 10,
    bodyZone: 'Solar Core',
    diagramY: 58,
    colorHex: '#EAB308',
    rimHex: '#713F12',
    glowHex: '#FEF08A',
    chatColor: '§e',
    tagline: 'Radiant fire immunity & flame nova burst',
    summary:
      'Ignites inner willpower with permanent Fire Resistance and raw combat Strength, plus an expanding solar blast.',
    passiveEffects: [
      { id: 'fire_resistance', label: 'Fire Resistance', amplifier: 0, levelRoman: 'I' },
      { id: 'strength', label: 'Strength', amplifier: 0, levelRoman: 'I' },
    ],
    ability: {
      name: 'Solar Ember',
      shortDesc: 'Ignites and damages hostile mobs in a fiery ring around you.',
      baseCooldownSec: 14,
      radiusBlocks: 6,
      particle: 'minecraft:mobflame_single',
      sound: 'mob.blaze.shoot',
      powerKind: 'flame',
    },
    bonusDamagePct: 18,
    bonusDefensePct: 5,
    bonusHpHearts: 1,
    dungeonSynergies: ['asura', 'vaishnava'],
    recipePattern: ['BGB', 'GLG', 'BGB'],
    recipeKey: {
      B: 'minecraft:blaze_powder',
      G: 'minecraft:gold_ingot',
      L: 'minecraft:glowstone_dust',
    },
  },
  {
    id: 'heart',
    order: 4,
    itemId: `${CHAKRA_NAMESPACE}:chakra_heart`,
    iconKey: 'blocksmith_chakra_heart',
    sanskritName: 'Anahata',
    englishName: 'Heart Chakra',
    shortLabel: 'Heart',
    bijaMantra: 'YAM',
    element: 'Air',
    petals: 12,
    bodyZone: 'Chest Center',
    diagramY: 45,
    colorHex: '#22C55E',
    rimHex: '#14532D',
    glowHex: '#86EFAC',
    chatColor: '§a',
    tagline: 'Steady regeneration & lotus healing pulse',
    summary:
      'Balances offense and survival with steady Regeneration and an instant healing wave for you and nearby allies.',
    passiveEffects: [
      { id: 'regeneration', label: 'Regeneration', amplifier: 0, levelRoman: 'I' },
      { id: 'health_boost', label: 'Health Boost', amplifier: 0, levelRoman: 'I' },
    ],
    ability: {
      name: 'Prana Pulse',
      shortDesc: 'Restores health with Absorption hearts and pushes danger away.',
      baseCooldownSec: 16,
      radiusBlocks: 6,
      particle: 'minecraft:heart_particle',
      sound: 'random.levelup',
      powerKind: 'heal',
    },
    bonusDamagePct: 6,
    bonusDefensePct: 12,
    bonusHpHearts: 2,
    dungeonSynergies: ['vaishnava'],
    recipePattern: ['MEM', 'EDE', 'MEM'],
    recipeKey: {
      M: 'minecraft:lime_dye',
      E: 'minecraft:emerald',
      D: 'minecraft:diamond',
    },
  },
  {
    id: 'throat',
    order: 5,
    itemId: `${CHAKRA_NAMESPACE}:chakra_throat`,
    iconKey: 'blocksmith_chakra_throat',
    sanskritName: 'Vishuddha',
    englishName: 'Throat Chakra',
    shortLabel: 'Throat',
    bijaMantra: 'HAM',
    element: 'Ether',
    petals: 16,
    bodyZone: 'Throat',
    diagramY: 33,
    colorHex: '#06B6D4',
    rimHex: '#164E63',
    glowHex: '#67E8F9',
    chatColor: '§b',
    tagline: 'Swift strikes, haste & sonic shockwave',
    summary:
      'Sharpens breath and cadence for faster movement, quicker swings, and a resonant sonic cone that staggers foes.',
    passiveEffects: [
      { id: 'speed', label: 'Speed', amplifier: 0, levelRoman: 'I' },
      { id: 'haste', label: 'Haste', amplifier: 0, levelRoman: 'I' },
    ],
    ability: {
      name: 'Aether Voice',
      shortDesc: 'Launches a piercing ether shockwave that slows and knocks back.',
      baseCooldownSec: 13,
      radiusBlocks: 7,
      particle: 'minecraft:sonic_explosion',
      sound: 'mob.warden.sonic_boom',
      powerKind: 'sonic',
    },
    bonusDamagePct: 12,
    bonusDefensePct: 6,
    bonusHpHearts: 1,
    dungeonSynergies: ['shaiva'],
    recipePattern: ['CLC', 'LGL', 'CLC'],
    recipeKey: {
      C: 'minecraft:cyan_dye',
      L: 'minecraft:lapis_lazuli',
      G: 'minecraft:diamond',
    },
  },
  {
    id: 'third_eye',
    order: 6,
    itemId: `${CHAKRA_NAMESPACE}:chakra_third_eye`,
    iconKey: 'blocksmith_chakra_third_eye',
    sanskritName: 'Ajna',
    englishName: 'Third Eye',
    shortLabel: 'Third Eye',
    bijaMantra: 'OM',
    element: 'Light',
    petals: 2,
    bodyZone: 'Brow Center',
    diagramY: 22,
    colorHex: '#6366F1',
    rimHex: '#312E81',
    glowHex: '#A5B4FC',
    chatColor: '§9',
    tagline: 'Darkness-piercing sight & weakpoint mark',
    summary:
      'Cuts through dungeon gloom with Night Vision and feather-light descents while exposing nearby enemies.',
    passiveEffects: [
      { id: 'night_vision', label: 'Night Vision', amplifier: 0, levelRoman: 'I' },
      { id: 'slow_falling', label: 'Slow Falling', amplifier: 0, levelRoman: 'I' },
    ],
    ability: {
      name: 'True Sight',
      shortDesc: 'Reveals and weakens every hostile mob around the arena.',
      baseCooldownSec: 15,
      radiusBlocks: 10,
      particle: 'minecraft:endrod',
      sound: 'block.bell.hit',
      powerKind: 'sight',
    },
    bonusDamagePct: 14,
    bonusDefensePct: 8,
    bonusHpHearts: 1,
    dungeonSynergies: ['shaiva', 'ancient'],
    recipePattern: ['AEA', 'EDE', 'AEA'],
    recipeKey: {
      A: 'minecraft:amethyst_shard',
      E: 'minecraft:ender_pearl',
      D: 'minecraft:diamond',
    },
  },
  {
    id: 'crown',
    order: 7,
    itemId: `${CHAKRA_NAMESPACE}:chakra_crown`,
    iconKey: 'blocksmith_chakra_crown',
    sanskritName: 'Sahasrara',
    englishName: 'Crown Chakra',
    shortLabel: 'Crown',
    bijaMantra: 'AH',
    element: 'Cosmic',
    petals: 1000,
    bodyZone: 'Crown',
    diagramY: 9,
    colorHex: '#A855F7',
    rimHex: '#4C1D95',
    glowHex: '#E9D5FF',
    chatColor: '§d',
    tagline: 'Thousand-petal sovereignty & cosmic ascent',
    summary:
      'The apex gate uniting all six lower centers. Grants sustained Absorption, Saturation, and a devastating celestial blast.',
    passiveEffects: [
      { id: 'absorption', label: 'Absorption', amplifier: 1, levelRoman: 'II' },
      { id: 'saturation', label: 'Saturation', amplifier: 0, levelRoman: 'I' },
    ],
    ability: {
      name: 'Sovereign Halo',
      shortDesc: 'Calls down radiant cosmic energy shattering all nearby foes.',
      baseCooldownSec: 20,
      radiusBlocks: 8,
      particle: 'minecraft:totem_particle',
      sound: 'beacon.activate',
      powerKind: 'cosmic',
    },
    bonusDamagePct: 22,
    bonusDefensePct: 14,
    bonusHpHearts: 3,
    dungeonSynergies: ['ancient'],
    recipePattern: ['PSP', 'ANA', 'PGP'],
    recipeKey: {
      P: 'minecraft:purple_dye',
      S: 'minecraft:amethyst_shard',
      A: 'minecraft:diamond',
      N: 'minecraft:nether_star',
      G: 'minecraft:gold_ingot',
    },
  },
];

export const CHAKRA_BY_ID: Record<ChakraId, ChakraSpec> = Object.fromEntries(
  CHAKRAS.map((c) => [c.id, c])
) as Record<ChakraId, ChakraSpec>;

export const MYTHIC_CHAKRA_SYNERGIES: Record<
  MythicAffinityId,
  {
    name: string;
    accentHex: string;
    chakras: [ChakraId, ChakraId];
    shortNote: string;
  }
> = {
  ancient: {
    name: 'Ancient Dungeon',
    accentHex: '#A855F7',
    chakras: ['crown', 'third_eye'],
    shortNote: 'Stage 1 · Unlocks after 7/7 Chakras · Drops Void Seal (Rank II).',
  },
  asura: {
    name: 'Asura Dungeon',
    accentHex: '#EF4444',
    chakras: ['root', 'solar'],
    shortNote: 'Stage 2 · Unlocks after Ancient Seal · Drops Caldera Seal (Rank III).',
  },
  shaiva: {
    name: 'Shaiva Dungeon',
    accentHex: '#38BDF8',
    chakras: ['third_eye', 'throat'],
    shortNote: 'Stage 3 · Unlocks after Asura Seal · Drops Trishul Seal (Rank IV).',
  },
  vaishnava: {
    name: 'Vaishnava Dungeon',
    accentHex: '#F59E0B',
    chakras: ['heart', 'solar'],
    shortNote: 'Stage 4 · Unlocks after Shaiva Seal · Drops Sudarshana Seal (Rank V).',
  },
};

export function getEffectiveCooldownSec(
  chakra: ChakraSpec,
  cooldownScale: number,
  upgradeReductionPct = 0
): number {
  const safeScale = Math.min(2, Math.max(0.5, cooldownScale));
  const upgradeFactor = Math.max(0.35, 1 - upgradeReductionPct / 100);
  return Math.max(3, Math.round(chakra.ability.baseCooldownSec * safeScale * upgradeFactor));
}

export function getSequentialUpgradeRank(
  claimedUpgrades: readonly MythicDungeonId[]
): 0 | 1 | 2 | 3 | 4 {
  const set = new Set(claimedUpgrades);
  let rank = 0;
  for (const id of DUNGEON_PROGRESSION_ORDER) {
    if (set.has(id)) rank++;
    else break;
  }
  return rank as 0 | 1 | 2 | 3 | 4;
}

export function canEnterDungeon(
  dungeonId: MythicDungeonId,
  unlockedChakras: readonly ChakraId[],
  claimedUpgrades: readonly MythicDungeonId[]
): boolean {
  const allSeven = new Set(unlockedChakras).size >= CHAKRAS.length;
  if (!allSeven) return false;
  const stage = DUNGEON_STAGE_BY_ID[dungeonId];
  if (stage.requiresStage === 'seven_chakras') return true;
  const seqRank = getSequentialUpgradeRank(claimedUpgrades);
  const reqIdx = DUNGEON_PROGRESSION_ORDER.indexOf(stage.requiresStage);
  return seqRank >= reqIdx + 1;
}

export function computeAlignmentStats(
  unlockedIds: readonly ChakraId[],
  enableFullAlignmentBonus = true,
  claimedUpgrades: readonly MythicDungeonId[] = []
): AlignmentStats {
  const unique = Array.from(new Set(unlockedIds)).filter((id) => Boolean(CHAKRA_BY_ID[id]));
  let totalDamagePct = 0;
  let totalDefensePct = 0;
  let totalBonusHearts = 0;
  for (const id of unique) {
    const spec = CHAKRA_BY_ID[id];
    totalDamagePct += spec.bonusDamagePct;
    totalDefensePct += spec.bonusDefensePct;
    totalBonusHearts += spec.bonusHpHearts;
  }
  const fullAlignment = unique.length === CHAKRAS.length;
  if (fullAlignment && enableFullAlignmentBonus) {
    totalDamagePct += 25;
    totalDefensePct += 15;
    totalBonusHearts += 2;
  }

  const seqRank = fullAlignment ? getSequentialUpgradeRank(claimedUpgrades) : 0;
  const activeStage = seqRank > 0 ? DUNGEON_PROGRESSION_STAGES[seqRank - 1] : null;
  if (activeStage) {
    totalDamagePct = Math.round(totalDamagePct * (1 + activeStage.powerMultiplierPct / 100));
    totalDefensePct = Math.round(totalDefensePct * (1 + activeStage.powerMultiplierPct / 200));
    totalBonusHearts += seqRank * 2;
  }

  const upgradeRank = (fullAlignment ? 1 + seqRank : 0) as 0 | 1 | 2 | 3 | 4 | 5;
  const upgradeRankLabel = activeStage
    ? `Rank ${activeStage.rankNumeral} · ${activeStage.rankLabel}`
    : fullAlignment
      ? 'Rank I · Base Aligned'
      : 'Unaligned';

  const unlockedDungeons: MythicDungeonId[] = DUNGEON_PROGRESSION_ORDER.filter((d) =>
    canEnterDungeon(d, unique, claimedUpgrades)
  );

  let nextGateDungeon: MythicDungeonId | 'complete' = 'ancient';
  let nextGateLabel = `Awaken ${CHAKRAS.length - unique.length} more Chakra(s) to unlock Ancient Dungeon`;
  if (fullAlignment) {
    if (seqRank === 0) {
      nextGateDungeon = 'ancient';
      nextGateLabel = 'Enter Ancient Dungeon → Claim Void Seal';
    } else if (seqRank === 1) {
      nextGateDungeon = 'asura';
      nextGateLabel = 'Enter Asura Dungeon → Claim Caldera Seal';
    } else if (seqRank === 2) {
      nextGateDungeon = 'shaiva';
      nextGateLabel = 'Enter Shaiva Dungeon → Claim Trishul Seal';
    } else if (seqRank === 3) {
      nextGateDungeon = 'vaishnava';
      nextGateLabel = 'Enter Vaishnava Dungeon → Claim Sudarshana Seal';
    } else {
      nextGateDungeon = 'complete';
      nextGateLabel = 'Supreme Vaishnava Rank V · Ready for Bosses';
    }
  }

  let tierLabel = 'Dormant';
  if (seqRank === 4) tierLabel = 'Supreme (V)';
  else if (seqRank === 3) tierLabel = 'Mahadev (IV)';
  else if (seqRank === 2) tierLabel = 'Asura (III)';
  else if (seqRank === 1) tierLabel = 'Void (II)';
  else if (fullAlignment) tierLabel = 'Aligned (I)';
  else if (unique.length >= 5) tierLabel = 'Ascended';
  else if (unique.length >= 3) tierLabel = 'Balanced';
  else if (unique.length >= 1) tierLabel = 'Awakening';

  const bossReadinessLevel = Math.min(
    10,
    Math.max(1, seqRank === 4 ? 10 : fullAlignment ? 5 + seqRank : Math.round(1 + unique.length * 0.6))
  );

  return {
    unlockedCount: unique.length,
    upgradeRank,
    upgradeRankLabel,
    totalDamagePct,
    totalDefensePct,
    totalBonusHearts,
    cooldownReductionPct: activeStage?.cooldownReductionPct ?? 0,
    fullAlignment,
    tierLabel,
    nextGateDungeon,
    nextGateLabel,
    unlockedDungeons,
    bossReadinessLevel,
  };
}

export function getAuraProfile(stats: AlignmentStats): AuraProfile {
  if (stats.upgradeRank === 5) {
    return {
      auraScore: 100,
      title: 'SOVEREIGN AURA',
      subtitle: 'Vaishnava Sudarshana · Max Boss Power',
      primaryHex: '#F59E0B',
      secondaryHex: '#38BDF8',
      glowHex: '#FEF08A',
      spinDurationSec: 12,
      breathDurationSec: 2.0,
      wispCount: 14,
      showHalo: true,
      showLightning: true,
      showShockwave: true,
      showSudarshana: true,
      showCrescent: false,
      haloSpokes: 12,
      ringParticles: ['minecraft:totem_particle', 'minecraft:endrod'],
    };
  }
  if (stats.upgradeRank === 4) {
    return {
      auraScore: 88,
      title: 'MAHADEV AURA',
      subtitle: 'Shaiva Trishul · Celestial Storm',
      primaryHex: '#38BDF8',
      secondaryHex: '#E0F2FE',
      glowHex: '#BAE6FD',
      spinDurationSec: 15,
      breathDurationSec: 2.3,
      wispCount: 12,
      showHalo: true,
      showLightning: true,
      showShockwave: true,
      showSudarshana: false,
      showCrescent: true,
      haloSpokes: 8,
      ringParticles: ['minecraft:blue_flame_particle', 'minecraft:endrod'],
    };
  }
  if (stats.upgradeRank === 3) {
    return {
      auraScore: 76,
      title: 'ASURA AURA',
      subtitle: 'Molten Caldera · Wrath Unbound',
      primaryHex: '#EF4444',
      secondaryHex: '#F97316',
      glowHex: '#FCA5A5',
      spinDurationSec: 17,
      breathDurationSec: 2.5,
      wispCount: 10,
      showHalo: true,
      showLightning: true,
      showShockwave: true,
      showSudarshana: false,
      showCrescent: false,
      haloSpokes: 6,
      ringParticles: ['minecraft:mobflame_single', 'minecraft:lava_particle'],
    };
  }
  if (stats.upgradeRank === 2) {
    return {
      auraScore: 64,
      title: 'VOID AURA',
      subtitle: 'Ancient Rift · Astral Crown',
      primaryHex: '#A855F7',
      secondaryHex: '#6366F1',
      glowHex: '#E9D5FF',
      spinDurationSec: 20,
      breathDurationSec: 2.8,
      wispCount: 8,
      showHalo: true,
      showLightning: false,
      showShockwave: true,
      showSudarshana: false,
      showCrescent: false,
      haloSpokes: 6,
      ringParticles: ['minecraft:portal_particle', 'minecraft:dragon_breath_trail'],
    };
  }
  if (stats.fullAlignment) {
    return {
      auraScore: 52,
      title: 'AWAKENED AURA',
      subtitle: '7/7 Kundalini Aligned · Gate Open',
      primaryHex: '#22C55E',
      secondaryHex: '#A855F7',
      glowHex: '#86EFAC',
      spinDurationSec: 26,
      breathDurationSec: 3.1,
      wispCount: 7,
      showHalo: true,
      showLightning: false,
      showShockwave: false,
      showSudarshana: false,
      showCrescent: false,
      haloSpokes: 7,
      ringParticles: ['minecraft:endrod', 'minecraft:enchanting_table_particle'],
    };
  }
  const pct = Math.round((stats.unlockedCount / CHAKRAS.length) * 44);
  return {
    auraScore: pct,
    title: stats.unlockedCount === 0 ? 'DORMANT' : 'RISING AURA',
    subtitle: `${stats.unlockedCount}/7 Chakras · Awaken all 7 to farm Void Aura`,
    primaryHex: stats.unlockedCount >= 4 ? '#06B6D4' : '#64748B',
    secondaryHex: '#334155',
    glowHex: stats.unlockedCount >= 4 ? '#67E8F9' : '#94A3B8',
    spinDurationSec: 34,
    breathDurationSec: 3.8,
    wispCount: Math.max(0, stats.unlockedCount),
    showHalo: false,
    showLightning: false,
    showShockwave: false,
    showSudarshana: false,
    showCrescent: false,
    haloSpokes: 0,
    ringParticles: ['minecraft:enchanting_table_particle'],
  };
}

export function getChakraSynergyMatchCount(
  unlockedIds: readonly ChakraId[],
  dungeonId: MythicAffinityId
): number {
  const set = new Set(unlockedIds);
  return MYTHIC_CHAKRA_SYNERGIES[dungeonId].chakras.filter((c) => set.has(c)).length;
}

/** Injects each dungeon's Chakra Upgrade Seal into the matching dungeon's Lv.10 boss loot table note/info. */
function makeUuid(seedText: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < seedText.length; i++) {
    const c = seedText.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (c + i * 17), 0x85ebca6b) >>> 0;
  }
  const bytes = new Uint8Array(16);
  for (let i = 0; i < 16; i++) {
    h1 = Math.imul(h1 ^ (h2 >>> (i % 8)), 0x27d4eb2d) >>> 0;
    h2 = (h2 + 0x9e3779b9) >>> 0;
    bytes[i] = (h1 ^ h2) & 0xff;
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function makeFallbackSealPng(): Uint8Array {
  // Valid minimal 1×1 violet PNG fallback strictly for headless unit tests if sealIcons aren't passed
  return Uint8Array.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
    0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4,
    0x89, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x44, 0x41, 0x54, 0x78, 0x9c, 0x63, 0xa8, 0x55, 0xf7, 0xff,
    0x03, 0x00, 0x04, 0x4f, 0x01, 0xf9, 0x7c, 0xb7, 0x8e, 0x49, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45,
    0x4e, 0x44, 0xae, 0x42, 0x60, 0x82,
  ]);
}

function buildChakraScriptJs(config: ChakraAddonConfig): string {
  const boostAmp = config.effectTierMode === 'mythic' ? 1 : 0;
  const runtimeData = CHAKRAS.map((c) => ({
    id: c.id,
    itemId: c.itemId,
    name: `${c.sanskritName} (${c.shortLabel})`,
    chatColor: c.chatColor,
    order: c.order,
    bija: c.bijaMantra,
    element: c.element,
    passiveEffects: c.passiveEffects.map((e) => ({
      id: e.id,
      amplifier: e.amplifier + boostAmp,
    })),
    ability: {
      name: c.ability.name,
      cooldownTicks: getEffectiveCooldownSec(c, config.cooldownScale) * 20,
      radius: c.ability.radiusBlocks,
      particle: c.ability.particle,
      sound: c.ability.sound,
      kind: c.ability.powerKind,
    },
  }));

  const stageData = DUNGEON_PROGRESSION_STAGES.map((s) => ({
    order: s.stageOrder,
    dungeonId: s.dungeonId,
    dungeonName: s.dungeonName,
    upgradeItemId: s.upgradeItemId,
    upgradeName: s.upgradeName,
    rankLabel: s.rankLabel,
    rankNumeral: s.rankNumeral,
    requiresStage: s.requiresStage,
    requirementLabel: s.requirementLabel,
    chatColor: s.chatColor,
    cdFactor: Math.max(0.35, 1 - s.cooldownReductionPct / 100),
    effectBoostAmp: s.effectBoostAmp,
    extraEffects: s.extraEffects.map((e) => ({ id: e.id, amplifier: e.amplifier })),
  }));

  const levelMeta = MYTHIC_LEVEL_META_BY_NUM[config.dungeonStructureLevel];
  const kaliyaScaledHp = Math.max(120, Math.round(KALIYA_BASE_HP * levelMeta.bossHpMult));
  const kaliyaScaledDmg = Math.max(3, Math.round(KALIYA_BASE_DMG * levelMeta.bossDmgMult));
  const raktabijaScaledHp = Math.max(180, Math.round(RAKTABIJA_BASE_HP * levelMeta.bossHpMult));
  const raktabijaScaledDmg = Math.max(4, Math.round(RAKTABIJA_BASE_DMG * levelMeta.bossDmgMult));
  const mahadevScaledHp = Math.max(240, Math.round(MAHADEV_BASE_HP * levelMeta.bossHpMult));
  const mahadevScaledDmg = Math.max(5, Math.round(MAHADEV_BASE_DMG * levelMeta.bossDmgMult));
  const vishnuScaledHp = Math.max(320, Math.round(VISHNU_BASE_HP * levelMeta.bossHpMult));
  const vishnuScaledDmg = Math.max(6, Math.round(VISHNU_BASE_DMG * levelMeta.bossDmgMult));
  const ancientBossLootTable = getMythicLootTablePath('boss', config.dungeonStructureLevel).replace(
    /^loot_tables\//,
    ''
  );
  const ancientStage = DUNGEON_STAGE_BY_ID.ancient;
  const asuraStage = DUNGEON_STAGE_BY_ID.asura;
  const shaivaStage = DUNGEON_STAGE_BY_ID.shaiva;
  const vaishnavaStage = DUNGEON_STAGE_BY_ID.vaishnava;

  return `// Hexavora — Unified 7 Chakras, 4 Mythic Dungeons, Bilingual (EN/HI) Picker, Bosses 01–04 (Kaliya Naag, Raktabija, Mahadev, Lord Vishnu) + Suryaputra Armour
// Player-Skin Rule: ZERO fixed hero/NPC model. Real Minecraft player & dynamic player.name only.
// Main Boss Rule: In EVERY dungeon, the Main Boss spawns ONLY after completing Level 10 (10/10).
// Mandatory Non-Lethal Ending: Bosses NEVER die normally; Vishnu reveals Vishvarupa, grants Vaishnava Seal & Suryaputra Armour, and begins a 48,000-tick rest quest.
import { world, system } from "@minecraft/server";

const CONFIG = ${JSON.stringify(
    {
      enablePassiveAuras: config.enablePassiveAuras,
      enableActiveBursts: config.enableActiveBursts,
      enableBossHook: config.enableBossHook,
      enableFullAlignmentBonus: config.enableFullAlignmentBonus,
      includeMythicDungeons: config.includeMythicDungeons,
      dungeonLevel: config.dungeonStructureLevel,
      bossLootTable: ancientBossLootTable,
      medallionId: CHAKRA_MEDALLION_ID,
      kaliyaId: KALIYA_ENTITY_ID,
      kaliyaMaxHp: kaliyaScaledHp,
      kaliyaDmg: kaliyaScaledDmg,
      kaliyaSurrenderFloor: KALIYA_SURRENDER_HP_FLOOR,
      ancientUpgradeId: ancientStage.upgradeItemId,
      raktabijaId: RAKTABIJA_ENTITY_ID,
      raktabijaEchoId: RAKTABIJA_ECHO_ID,
      raktabijaMaxHp: raktabijaScaledHp,
      raktabijaDmg: raktabijaScaledDmg,
      raktabijaSurrenderFloor: RAKTABIJA_SURRENDER_HP_FLOOR,
      raktabijaAuraCap: RAKTABIJA_AURA_CAP,
      raktabijaMaxEchoes: RAKTABIJA_MAX_ECHOES,
      asuraUpgradeId: asuraStage.upgradeItemId,
      mahadevId: MAHADEV_ENTITY_ID,
      mahadevMaxHp: mahadevScaledHp,
      mahadevDmg: mahadevScaledDmg,
      mahadevSurrenderFloor: MAHADEV_SURRENDER_HP_FLOOR,
      mahadevVoiceParikshaEvent: MAHADEV_VOICE_PARIKSHA_EVENT,
      shaivaUpgradeId: shaivaStage.upgradeItemId,
      mahaviraSwordId: MAHAVIRA_SWORD_ID,
      mahaviraSlashCdTicks: MAHAVIRA_SWORD_STATS.slashCooldownSec * 20,
      mahaviraSlashRange: MAHAVIRA_SWORD_STATS.slashRangeBlocks,
      mahaviraSlashBonus: MAHAVIRA_SWORD_STATS.slashDamageBonus,
      vishnuId: VISHNU_ENTITY_ID,
      vishnuMaxHp: vishnuScaledHp,
      vishnuDmg: vishnuScaledDmg,
      vishnuSurrenderFloor: VISHNU_SURRENDER_HP_FLOOR,
      vishnuRestQuestTicks: VISHNU_REST_QUEST_TICKS,
      vishnuVoiceLongEvent: VISHNU_VOICE_LONG_EVENT,
      vishnuVoiceShortEvent: VISHNU_VOICE_SHORT_EVENT,
      vaishnavaUpgradeId: vaishnavaStage.upgradeItemId,
      suryaputraIds: SURYAPUTRA_PIECES.map((p) => p.id),
      suryaputraPowerConfig: SURYAPUTRA_POWER_CONFIG,
    },
    null,
    2
  )};

const CHAKRAS = ${JSON.stringify(runtimeData)};
const STAGES = ${JSON.stringify(stageData)};
const KALIYA_DIALOGUES = ${JSON.stringify(sanitizeDialogueMapForMcpe(KALIYA_DIALOGUES))};
const KALIYA_ATTACKS = ${JSON.stringify(
    KALIYA_ATTACKS.map((a) => ({
      id: a.id,
      animId: a.animId,
      phaseUnlock: a.phaseUnlock,
      cooldownTicks: a.cooldownSec * 20,
      range: a.rangeBlocks,
      telegraphTicks: Math.round(a.telegraphSec * 20),
      durationTicks: Math.round(a.durationSec * 20),
      nameEn: a.nameEn,
      nameHi: sanitizeDialogueMapForMcpe(a.nameHi),
    }))
  )};
const RAKTABIJA_DIALOGUES = ${JSON.stringify(sanitizeDialogueMapForMcpe(RAKTABIJA_DIALOGUES))};
const RAKTABIJA_ATTACKS = ${JSON.stringify(
    RAKTABIJA_ATTACKS.map((a) => ({
      id: a.id,
      phaseUnlock: a.phaseUnlock,
      cooldownTicks: a.cooldownSec * 20,
      range: a.rangeBlocks,
    }))
  )};
const RAKTABIJA_AURA_ANIMS = ${JSON.stringify(
    RAKTABIJA_AURA_ANIMS.map((a) => ({
      id: a.id,
      stateCode: a.stateCode,
      auraDelta: a.auraDelta,
      interruptible: a.interruptible,
    }))
  )};
const MAHADEV_DIALOGUES = ${JSON.stringify(sanitizeDialogueMapForMcpe(MAHADEV_DIALOGUES))};
const MAHADEV_ATTACKS = ${JSON.stringify(
    MAHADEV_ATTACKS.map((a) => ({
      id: a.id,
      phaseUnlock: a.phaseUnlock,
      cooldownTicks: a.cooldownSec * 20,
      range: a.rangeBlocks,
    }))
  )};
const VISHNU_DIALOGUES = ${JSON.stringify(sanitizeDialogueMapForMcpe(VISHNU_DIALOGUES))};
const VISHNU_ATTACKS = ${JSON.stringify(
    VISHNU_ATTACKS.map((a) => ({
      id: a.id,
      phaseUnlock: a.phaseUnlock,
      cooldownTicks: a.cooldownSec * 20,
      range: a.rangeBlocks,
    }))
  )};
const LANG_PROMPT = ${JSON.stringify({
    ...sanitizeDialogueMapForMcpe(LANGUAGE_PROMPT_TEXT),
    hindiButton: 'Hindi (Hinglish)',
    setHiMsg: '§a[Bhasha] §fSabhi boss samvaad aur sandesh §eHinglish§f me set kiye gaye! Kabhi bhi badlein: §b/function bs_chakra/choose_lang',
  })};

const CHAKRA_BY_ITEM = new Map(CHAKRAS.map((c) => [c.itemId, c]));
const CHAKRA_BY_ID = new Map(CHAKRAS.map((c) => [c.id, c]));
const STAGE_BY_ITEM = new Map(STAGES.map((s) => [s.upgradeItemId, s]));
const STAGE_BY_ID = new Map(STAGES.map((s) => [s.dungeonId, s]));
const COOLDOWNS = new Map();
const KALIYA_STATE = new Map();
const RAKTABIJA_STATE = new Map();
const MAHADEV_STATE = new Map();
const VISHNU_STATE = new Map();

// Only scan dimensions that currently have at least one valid player (major mobile TPS win)
function getActiveDimensions() {
  const seen = new Map();
  let players = [];
  try { players = world.getAllPlayers(); } catch { return []; }
  for (const p of players) {
    if (!p || !p.isValid()) continue;
    try {
      const d = p.dimension;
      if (d && d.id && !seen.has(d.id)) seen.set(d.id, d);
    } catch {}
  }
  return Array.from(seen.values());
}

// Reclaim memory for unloaded/removed boss entities automatically
function pruneBossStateMap(stateMap, activeIds) {
  if (stateMap.size <= activeIds.size) return;
  for (const id of stateMap.keys()) {
    if (!activeIds.has(id)) stateMap.delete(id);
  }
}

try {
  world.afterEvents.playerLeave.subscribe((ev) => {
    const pid = ev && ev.playerId;
    if (!pid) return;
    const prefix = pid + ":";
    const swordKey = "mahavira_slash:" + pid;
    COOLDOWNS.delete(swordKey);
    for (const k of COOLDOWNS.keys()) {
      if (k.startsWith(prefix)) COOLDOWNS.delete(k);
    }
  });
} catch {}

function getPlayerLang(player) {
  try {
    const raw = player.getDynamicProperty("bs_lang");
    return raw === "hi" ? "hi" : "en";
  } catch {
    return "en";
  }
}

function setPlayerLang(player, lang) {
  const safe = lang === "hi" ? "hi" : "en";
  try {
    player.setDynamicProperty("bs_lang", safe);
  } catch {}
  try {
    player.playSound("random.orb");
  } catch {}
  player.sendMessage(safe === "hi" ? LANG_PROMPT.setHiMsg : LANG_PROMPT.setEnMsg);
}

function formatDialogue(line, lang, playerName) {
  const safeName = (playerName && String(playerName).trim()) || "Warrior";
  const text = lang === "hi" ? line.hi : line.en;
  return text.split("{PLAYER_NAME}").join(safeName);
}

function speakLineToPlayer(player, line, speakerName, bossLabelEn = "Kaliya Naag", bossLabelHi = "Kaliya Naag", bossColor = "§d") {
  const lang = getPlayerLang(player);
  const text = formatDialogue(line, lang, speakerName);
  const prefix =
    line.speaker === "player"
      ? \`§b§l[\${speakerName}] §r§f\`
      : lang === "hi"
        ? \`\${bossColor}§l[\${bossLabelHi}] §r§f\`
        : \`\${bossColor}§l[\${bossLabelEn}] §r§f\`;
  try {
    player.sendMessage(\`\${prefix}\${text}\`);
    player.onScreenDisplay.setActionBar(\`\${prefix}\${text}\`);
  } catch {}
}

async function showLanguagePicker(player) {
  try {
    const ui = await import("@minecraft/server-ui");
    if (ui && ui.ActionFormData) {
      const form = new ui.ActionFormData()
        .title(LANG_PROMPT.titleEn)
        .body(LANG_PROMPT.bodyEn)
        .button(LANG_PROMPT.englishButton)
        .button(LANG_PROMPT.hindiButton);
      const res = await form.show(player);
      if (res && !res.canceled) {
        setPlayerLang(player, res.selection === 1 ? "hi" : "en");
        return;
      }
    }
  } catch {}
  // Fallback chat prompt when UI module is unavailable or dismissed
  player.sendMessage("§e[Language / Bhasha] §fChoose dialogue language: §b/function bs_chakra/lang_en §for §b/function bs_chakra/lang_hi");
}

function readJsonList(player, key, validSet) {
  try {
    const raw = player.getDynamicProperty(key);
    if (typeof raw !== "string" || !raw) return [];
    const list = JSON.parse(raw);
    return Array.isArray(list) ? list.filter((id) => validSet.has(id)) : [];
  } catch {
    return [];
  }
}

function getUnlockedChakras(player) {
  return readJsonList(player, "bs_chakras", CHAKRA_BY_ID);
}

function getClaimedUpgrades(player) {
  return readJsonList(player, "bs_chakra_upgrades", STAGE_BY_ID);
}

function getSequentialRank(upgrades) {
  let rank = 0;
  for (const s of STAGES) {
    if (upgrades.includes(s.dungeonId)) rank++;
    else break;
  }
  return rank;
}

function computeAuraScore(unlockedCount, seqRank) {
  if (unlockedCount < 7) return Math.round((unlockedCount / 7) * 44);
  if (seqRank === 4) return 100;
  return 52 + seqRank * 12;
}

function showAuraBanner(player, title, subtitle) {
  try {
    player.onScreenDisplay.setTitle(title, {
      stayDuration: 55,
      fadeInDuration: 8,
      fadeOutDuration: 18,
      subtitle,
    });
  } catch {
    player.onScreenDisplay.setActionBar(\`\${title} §7— \${subtitle}\`);
  }
}

function saveProgress(player, chakras, upgrades) {
  const uniqueC = Array.from(new Set(chakras)).filter((id) => CHAKRA_BY_ID.has(id));
  const uniqueU = Array.from(new Set(upgrades)).filter((id) => STAGE_BY_ID.has(id));
  player.setDynamicProperty("bs_chakras", JSON.stringify(uniqueC));
  player.setDynamicProperty("bs_chakra_upgrades", JSON.stringify(uniqueU));
  const seqRank = uniqueC.length === 7 ? getSequentialRank(uniqueU) : 0;
  const auraLevel = computeAuraScore(uniqueC.length, seqRank);
  if (CONFIG.enableBossHook) {
    player.setDynamicProperty("bs_chakra_count", uniqueC.length);
    player.setDynamicProperty("bs_chakra_aligned", uniqueC.length === 7);
    player.setDynamicProperty("bs_chakra_rank", uniqueC.length === 7 ? 1 + seqRank : 0);
    player.setDynamicProperty("bs_aura_level", auraLevel);
    player.setDynamicProperty("bs_chakra_tier", Math.min(10, Math.max(1, seqRank === 4 ? 10 : uniqueC.length === 7 ? 5 + seqRank : Math.round(1 + uniqueC.length * 0.6))));
  }
  return { chakras: uniqueC, upgrades: uniqueU, seqRank, auraLevel };
}

function getActiveId(player, unlocked) {
  const raw = player.getDynamicProperty("bs_chakra_active");
  if (typeof raw === "string" && unlocked.includes(raw)) return raw;
  return unlocked[0] || "";
}

function setActiveId(player, id) {
  player.setDynamicProperty("bs_chakra_active", id);
}

function spawnParticleSafe(dim, id, loc) {
  try { dim.spawnParticle(id, loc); } catch {}
}

function awakenChakra(player, chakra) {
  const prevC = getUnlockedChakras(player);
  const prevU = getClaimedUpgrades(player);
  const already = prevC.includes(chakra.id);
  if (!already) prevC.push(chakra.id);
  const saved = saveProgress(player, prevC, prevU);
  setActiveId(player, chakra.id);

  const dim = player.dimension;
  const loc = player.location;
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI * 2 * i) / 6;
    spawnParticleSafe(dim, chakra.ability.particle, { x: loc.x + Math.cos(a) * 1.2, y: loc.y + 1, z: loc.z + Math.sin(a) * 1.2 });
  }
  try { player.playSound(already ? "random.orb" : "beacon.activate"); } catch {}

  player.onScreenDisplay.setActionBar(
    already
      ? \`\${chakra.chatColor}\${chakra.name} [\${chakra.bija}] §7Active (\${saved.chakras.length}/7)\`
      : \`\${chakra.chatColor}§l\${chakra.name} Awakened! §r§7[\${chakra.bija}] \${saved.chakras.length}/7\`
  );
  if (!already && saved.chakras.length === 7) {
    showAuraBanner(player, "§d§l7/7 CHAKRAS ALIGNED", "§eKundalini Awakened · Ancient Dungeon Unsealed");
    player.sendMessage("§d§l[Mythic Path] §r§eAll 7 Chakras Awakened! §7Ancient Dungeon is now unlocked! Run §b/function bs_chakra/enter_ancient");
    try {
      player.playSound("ui.toast.challenge_complete");
      player.playSound("beacon.activate");
    } catch {}
  }
}

function canEnterStage(player, stage) {
  const chakras = getUnlockedChakras(player);
  if (chakras.length < 7) {
    return { ok: false, reason: \`Activate all 7 Chakras first (\${chakras.length}/7)!\` };
  }
  if (stage.requiresStage === "seven_chakras") return { ok: true, reason: "" };
  const upgrades = getClaimedUpgrades(player);
  const reqStage = STAGE_BY_ID.get(stage.requiresStage);
  if (!upgrades.includes(stage.requiresStage)) {
    return { ok: false, reason: \`Claim \${reqStage ? reqStage.upgradeName : stage.requiresStage} first!\` };
  }
  return { ok: true, reason: "" };
}

function claimUpgradeSeal(player, stage) {
  const gate = canEnterStage(player, stage);
  if (!gate.ok) {
    try { player.playSound("note.bass"); } catch {}
    player.onScreenDisplay.setActionBar(\`§cLocked: \${gate.reason}\`);
    return;
  }
  const chakras = getUnlockedChakras(player);
  const upgrades = getClaimedUpgrades(player);
  const already = upgrades.includes(stage.dungeonId);
  if (!already) upgrades.push(stage.dungeonId);
  const saved = saveProgress(player, chakras, upgrades);
  try { player.playSound(already ? "random.orb" : "ui.toast.challenge_complete"); } catch {}
  const dim = player.dimension;
  const loc = player.location;
  for (let i = 0; i < 12; i++) {
    const a = (Math.PI * 2 * i) / 12;
    spawnParticleSafe(dim, "minecraft:totem_particle", { x: loc.x + Math.cos(a) * 1.6, y: loc.y + 1.2, z: loc.z + Math.sin(a) * 1.6 });
  }
  player.onScreenDisplay.setActionBar(
    \`\${stage.chatColor}§l\${stage.upgradeName} — Rank \${stage.rankNumeral} (\${stage.rankLabel})!\`
  );
  if (!already) {
    const next = STAGES[saved.seqRank];
    showAuraBanner(
      player,
      \`\${stage.chatColor}§l\${stage.rankLabel.toUpperCase()} — RANK \${stage.rankNumeral}\`,
      \`§f\${stage.upgradeName} §7· Aura \${saved.auraLevel}/100\`
    );
    try {
      player.playSound(saved.seqRank >= 3 ? "ambient.weather.thunder" : "beacon.activate");
    } catch {}
    if (next) {
      player.sendMessage(\`\${stage.chatColor}§l[Chakra Upgraded] §r§fAll 7 Chakras reached §eRank \${stage.rankNumeral} (\${stage.rankLabel})§f! Next gate unlocked: \${next.chatColor}\${next.dungeonName} §7(/function bs_chakra/enter_\${next.dungeonId})\`);
    } else {
      player.sendMessage("§6§l[SUPREME AURA — RANK V] §r§eVaishnava Sudarshana Halo active! Ready for overpowered Mythic bosses.");
    }
  }
}

const REQUIRED_BOSS_LEVEL = ${REQUIRED_BOSS_LEVEL};

function getDungeonProgressMap(player) {
  try {
    const raw = player.getDynamicProperty("bs_dungeon_progress");
    if (typeof raw !== "string" || !raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function getDungeonCompletedLevel(player, dungeonId) {
  const map = getDungeonProgressMap(player);
  const val = Number(map[dungeonId] || 0);
  if (!Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(REQUIRED_BOSS_LEVEL, Math.floor(val)));
}

function setDungeonCompletedLevel(player, dungeonId, level) {
  const clamped = Math.max(0, Math.min(REQUIRED_BOSS_LEVEL, Math.floor(level)));
  const map = getDungeonProgressMap(player);
  map[dungeonId] = clamped;
  try {
    player.setDynamicProperty("bs_dungeon_progress", JSON.stringify(map));
  } catch {}
  return clamped;
}

// === CUSTOM WORLD 10-LEVEL MYTHIC DUNGEON WAVE ENGINE ===
// Each Mythic Dungeon scales from Level 1 to Level 10 with difficult themed mobs,
// buffs, and real scaled Loot Chest rewards. Clearing Level 10 awakens the Main Boss!
const ACTIVE_WAVES = new Map(); // playerId -> { dungeonId, level, dimId, entityIds: string[] }

const DUNGEON_WAVE_MOBS = {
  ancient: {
    color: "§d",
    label: "Ancient Void",
    low: ["minecraft:wither_skeleton", "minecraft:witch", "minecraft:stray"],
    mid: ["minecraft:vindicator", "minecraft:wither_skeleton", "minecraft:cave_spider", "minecraft:witch"],
    high: ["minecraft:evoker", "minecraft:vindicator", "minecraft:wither_skeleton", "minecraft:ravager"],
  },
  asura: {
    color: "§c",
    label: "Asura Caldera",
    low: ["minecraft:blaze", "minecraft:magma_cube", "minecraft:piglin_brute"],
    mid: ["minecraft:piglin_brute", "minecraft:blaze", "minecraft:wither_skeleton", "minecraft:hoglin"],
    high: ["minecraft:piglin_brute", "minecraft:wither_skeleton", "minecraft:blaze", "minecraft:ravager"],
  },
  shaiva: {
    color: "§b",
    label: "Shaiva Sanctum",
    low: ["minecraft:stray", "minecraft:vindicator", "minecraft:skeleton"],
    mid: ["minecraft:vindicator", "minecraft:stray", "minecraft:phantom", "minecraft:witch"],
    high: ["minecraft:evoker", "minecraft:vindicator", "minecraft:wither_skeleton", "minecraft:shulker"],
  },
  vaishnava: {
    color: "§6",
    label: "Vaishnava Citadel",
    low: ["minecraft:enderman", "minecraft:skeleton", "minecraft:vindicator"],
    mid: ["minecraft:enderman", "minecraft:vindicator", "minecraft:evoker", "minecraft:blaze"],
    high: ["minecraft:evoker", "minecraft:enderman", "minecraft:ravager", "minecraft:wither_skeleton"],
  },
};

function grantDungeonLevelLootChest(player, dungeonId, clearedLevel) {
  const dim = player.dimension;
  const cx = Math.floor(player.location.x) + 1;
  const cy = Math.floor(player.location.y);
  const cz = Math.floor(player.location.z);
  const lv = Math.max(1, Math.min(10, clearedLevel));
  const lootId = \`chests/bs_mythic_dungeon_lv\${lv}\`;
  try {
    dim.runCommandAsync(\`setblock \${cx} \${cy} \${cz} chest\`)
      .then(() => {
        if (player && player.isValid()) {
          dim.runCommandAsync(\`loot replace block \${cx} \${cy} \${cz} slot.container 0 loot "\${lootId}"\`).catch(() => {});
        }
      })
      .catch(() => {});
    // Guaranteed crisp bonus reward directly into inventory so loot always feels great
    const diamonds = Math.max(1, Math.floor(lv * 0.7));
    const gapples = lv >= 8 ? 2 : 1;
    player.runCommandAsync(\`give @s diamond \${diamonds}\`).catch(() => {});
    player.runCommandAsync(\`give @s golden_apple \${gapples}\`).catch(() => {});
    if (lv >= 5) player.runCommandAsync(\`give @s netherite_scrap \${lv >= 9 ? 2 : 1}\`).catch(() => {});
    if (lv >= 7) player.runCommandAsync(\`give @s experience_bottle \${lv}\`).catch(() => {});
    try { player.addExperience(lv * 45); } catch {}
    spawnParticleSafe(dim, "minecraft:totem_particle", { x: cx + 0.5, y: cy + 0.8, z: cz + 0.5 });
    try { player.playSound("random.levelup"); } catch {}
  } catch {}
}

function spawnDungeonWave(player, dungeonId) {
  const stage = STAGE_BY_ID.get(dungeonId);
  if (!stage) return;
  const gate = canEnterStage(player, stage);
  const lang = getPlayerLang(player);
  if (!gate.ok) {
    try { player.playSound("note.bass"); } catch {}
    player.sendMessage(
      lang === "hi"
        ? \`§c[Gate Band] \${stage.dungeonName}: \${gate.reason}\`
        : \`§c[Gate Sealed] \${stage.dungeonName}: \${gate.reason}\`
    );
    return;
  }
  const completed = getDungeonCompletedLevel(player, dungeonId);
  if (completed >= REQUIRED_BOSS_LEVEL) {
    player.sendMessage(
      lang === "hi"
        ? \`\${stage.chatColor}[\${stage.dungeonName}] §fSabhi 10 level complete hain! Main Boss ko jagane ke liye: §b/function bs_chakra/enter_\${dungeonId}\`
        : \`\${stage.chatColor}[\${stage.dungeonName}] §fAll 10 levels cleared! Summon Main Boss via §b/function bs_chakra/enter_\${dungeonId}\`
    );
    return;
  }
  const waveLevel = completed + 1;
  const cfg = DUNGEON_WAVE_MOBS[dungeonId] || DUNGEON_WAVE_MOBS.ancient;
  const pool = waveLevel >= 8 ? cfg.high : waveLevel >= 4 ? cfg.mid : cfg.low;
  const count = Math.min(10, 3 + Math.floor(waveLevel * 0.7));
  const dim = player.dimension;
  const spawnedIds = [];

  for (let i = 0; i < count; i++) {
    const typeId = pool[i % pool.length];
    const angle = (Math.PI * 2 * i) / count;
    const dist = 7 + (i % 3) * 2;
    const sx = Math.floor(player.location.x + Math.cos(angle) * dist);
    const sy = Math.floor(player.location.y) + 1;
    const sz = Math.floor(player.location.z + Math.sin(angle) * dist);
    try {
      const mob = dim.spawnEntity(typeId, { x: sx, y: sy, z: sz });
      mob.nameTag = \`\${cfg.color}\${cfg.label} Guard §7[Lv.\${waveLevel}]\`;
      // Scale combat difficulty cleanly across Levels 1 → 10
      const strAmp = waveLevel >= 9 ? 2 : waveLevel >= 5 ? 1 : 0;
      const resAmp = waveLevel >= 8 ? 2 : waveLevel >= 4 ? 1 : 0;
      try {
        mob.addEffect("strength", 6000, { amplifier: strAmp, showParticles: false });
        mob.addEffect("resistance", 6000, { amplifier: resAmp, showParticles: false });
        if (waveLevel >= 6) mob.addEffect("speed", 6000, { amplifier: 0, showParticles: false });
        mob.addTag("bs_dungeon_wave");
      } catch {}
      spawnParticleSafe(dim, "minecraft:portal_particle", { x: sx, y: sy + 0.8, z: sz });
      spawnedIds.push(mob.id);
    } catch {}
  }

  ACTIVE_WAVES.set(player.id, {
    dungeonId,
    level: waveLevel,
    dimId: dim.id,
    entityIds: spawnedIds,
  });

  try { player.playSound("mob.wither.spawn"); } catch {}
  player.sendMessage(
    lang === "hi"
      ? \`\${cfg.color}§l[\${stage.dungeonName} — Wave \${waveLevel}/10] §r§f\${count} Khatarnak guardians prakat hue! Inhe hara kar loot aur agla level unlock karo!\`
      : \`\${cfg.color}§l[\${stage.dungeonName} — Wave \${waveLevel}/10] §r§f\${count} difficult guardians spawned! Defeat them all for scaled loot & next level!\`
  );
  player.onScreenDisplay.setActionBar(
    lang === "hi"
      ? \`\${cfg.color}Wave \${waveLevel}/10 — \${count} Guards baaki hain!\`
      : \`\${cfg.color}Wave \${waveLevel}/10 — \${count} Guardians remaining!\`
  );
}

// Auto-detect when a player defeats all spawned dungeon wave guardians → drop loot + advance level!
system.runInterval(() => {
  if (ACTIVE_WAVES.size === 0) return;
  let players = [];
  try { players = world.getAllPlayers(); } catch { return; }
  const playerMap = new Map();
  for (const p of players) {
    if (p && p.isValid()) playerMap.set(p.id, p);
  }
  for (const [pid, wave] of ACTIVE_WAVES.entries()) {
    const p = playerMap.get(pid);
    if (!p) {
      ACTIVE_WAVES.delete(pid);
      continue;
    }
    const aliveIds = [];
    for (const eid of wave.entityIds) {
      try {
        const ent = world.getEntity(eid);
        if (ent && ent.isValid()) aliveIds.push(eid);
      } catch {}
    }
    if (aliveIds.length > 0) {
      wave.entityIds = aliveIds;
      continue;
    }
    ACTIVE_WAVES.delete(pid);
    completeDungeonLevel(p, wave.dungeonId);
  }
}, 25);

function completeDungeonLevel(player, dungeonId) {
  const stage = STAGE_BY_ID.get(dungeonId);
  if (!stage) return;
  const gate = canEnterStage(player, stage);
  const lang = getPlayerLang(player);
  if (!gate.ok) {
    try { player.playSound("note.bass"); } catch {}
    player.sendMessage(
      lang === "hi"
        ? \`§c[Gate Band] \${stage.dungeonName}: \${gate.reason}\`
        : \`§c[Gate Sealed] \${stage.dungeonName}: \${gate.reason}\`
    );
    return;
  }
  const prev = getDungeonCompletedLevel(player, dungeonId);
  const next = setDungeonCompletedLevel(player, dungeonId, prev + 1);
  if (next > prev) {
    grantDungeonLevelLootChest(player, dungeonId, next);
  }
  try { player.playSound(next >= REQUIRED_BOSS_LEVEL ? "ui.toast.challenge_complete" : "random.orb"); } catch {}

  if (next < REQUIRED_BOSS_LEVEL) {
    player.sendMessage(
      lang === "hi"
        ? \`\${stage.chatColor}[\${stage.dungeonName}] §fLevel \${next}/\${REQUIRED_BOSS_LEVEL} clear! Loot chest prapt hua! Agla wave: §b/function bs_chakra/wave_\${dungeonId}\`
        : \`\${stage.chatColor}[\${stage.dungeonName}] §fLevel \${next}/\${REQUIRED_BOSS_LEVEL} cleared! Loot chest awarded! Next wave: §b/function bs_chakra/wave_\${dungeonId}\`
    );
    player.onScreenDisplay.setActionBar(
      lang === "hi"
        ? \`\${stage.chatColor}Level \${next}/\${REQUIRED_BOSS_LEVEL} Clear — Boss ke liye \${REQUIRED_BOSS_LEVEL - next} baaki\`
        : \`\${stage.chatColor}Level \${next}/\${REQUIRED_BOSS_LEVEL} Cleared — \${REQUIRED_BOSS_LEVEL - next} left for Main Boss\`
    );
    return;
  }

  // Reached Level 10/10 — unlock the dungeon's Main Boss!
  if (dungeonId === "ancient") {
    const spawnLoc = {
      x: Math.floor(player.location.x),
      y: Math.floor(player.location.y) + 1,
      z: Math.floor(player.location.z) + 18,
    };
    showAuraBanner(
      player,
      lang === "hi" ? "§d§lMAIN BOSS PRAGAT!" : "§d§lMAIN BOSS UNLEASHED!",
      lang === "hi"
        ? "§fLevel 10 Clear · Kaliya Naag ka Uday!"
        : "§fLevel 10 Cleared · Kaliya Naag Rises!"
    );
    spawnKaliyaIfNeeded(player.dimension, spawnLoc, player);
    return;
  }

  if (dungeonId === "asura") {
    const spawnLoc = {
      x: Math.floor(player.location.x),
      y: Math.floor(player.location.y) + 1,
      z: Math.floor(player.location.z) + 18,
    };
    showAuraBanner(
      player,
      lang === "hi" ? "§c§lMAIN BOSS PRAGAT!" : "§c§lMAIN BOSS UNLEASHED!",
      lang === "hi"
        ? "§fLevel 10 Clear · Raktabija ka Uday!"
        : "§fLevel 10 Cleared · Raktabija Rises!"
    );
    spawnRaktabijaIfNeeded(player.dimension, spawnLoc, player);
    return;
  }

  if (dungeonId === "shaiva") {
    const spawnLoc = {
      x: Math.floor(player.location.x),
      y: Math.floor(player.location.y) + 1,
      z: Math.floor(player.location.z) + 18,
    };
    showAuraBanner(
      player,
      lang === "hi" ? "§b§lDIVYA PARIKSHA SHURU!" : "§b§lSACRED TRIAL UNSEALED!",
      lang === "hi"
        ? "§fLevel 10 Clear · Mahadev Aapki Pratiksha Kar Rahe Hain!"
        : "§fLevel 10 Cleared · Mahadev Awaits Your Resolve!"
    );
    spawnMahadevIfNeeded(player.dimension, spawnLoc, player);
    return;
  }
  if (dungeonId === "vaishnava") {
    const spawnLoc = {
      x: Math.floor(player.location.x),
      y: Math.floor(player.location.y) + 1,
      z: Math.floor(player.location.z) + 18,
    };
    showAuraBanner(
      player,
      lang === "hi" ? "§6§lVAIKUNTHA DARSHAN SHURU!" : "§6§lETERNAL TRIAL UNSEALED!",
      lang === "hi"
        ? "§fLevel 10 Clear · Lord Vishnu Aapki Pratiksha Kar Rahe Hain!"
        : "§fLevel 10 Cleared · Lord Vishnu Awaits Your Resolve!"
    );
    spawnVishnuIfNeeded(player.dimension, spawnLoc, player);
    return;
  }
}

function enterDungeon(player, dungeonId) {
  const stage = STAGE_BY_ID.get(dungeonId);
  if (!stage) return;
  const gate = canEnterStage(player, stage);
  const lang = getPlayerLang(player);
  if (!gate.ok) {
    try { player.playSound("note.bass"); } catch {}
    player.sendMessage(
      lang === "hi"
        ? \`§c[Gate Band] \${stage.dungeonName}: \${gate.reason}\`
        : \`§c[Gate Sealed] \${stage.dungeonName}: \${gate.reason}\`
    );
    player.onScreenDisplay.setActionBar(\`§c\${stage.dungeonName} Sealed — \${gate.reason}\`);
    return;
  }
  const loc = player.location;
  const bx = Math.floor(loc.x) - 31;
  const by = Math.floor(loc.y) - 1;
  const bz = Math.floor(loc.z) + 6;
  if (CONFIG.includeMythicDungeons) {
    player.runCommandAsync(\`structure load bs_mythic:\${dungeonId} \${bx} \${by} \${bz}\`).catch(() => {});
  }
  try { player.playSound("portal.travel"); } catch {}

  const completedLvl = getDungeonCompletedLevel(player, dungeonId);

  if (dungeonId === "ancient") {
    // Boss 01: Kaliya Naag ONLY spawns after Ancient Dungeon Level 10 is completed!
    if (completedLvl >= REQUIRED_BOSS_LEVEL) {
      const spawnLoc = { x: Math.floor(loc.x), y: Math.floor(loc.y) + 1, z: Math.floor(loc.z) + 22 };
      spawnKaliyaIfNeeded(player.dimension, spawnLoc, player);
      player.sendMessage(
        lang === "hi"
          ? \`\${stage.chatColor}§l[Ancient Dungeon] §r§fLevel 10 clear hai! §dKaliya Naag§f samne prakat ho raha hai!\`
          : \`\${stage.chatColor}§l[Ancient Dungeon] §r§fLevel 10 cleared! §dKaliya Naag§f rises ahead. Defeat him to witness his surrender and earn the Ancient Void Seal!\`
      );
      player.onScreenDisplay.setActionBar(
        lang === "hi" ? "§dKaliya Naag — Main Boss!" : "§dAncient Dungeon — Main Boss Kaliya Naag!"
      );
      return;
    }

    player.sendMessage(
      lang === "hi"
        ? \`\${stage.chatColor}§l[Ancient Dungeon] §r§fDwar khul gaya! Pragati: §e\${completedLvl}/\${REQUIRED_BOSS_LEVEL}§f. Wave fight shuru: §b/function bs_chakra/wave_ancient §7(Boss Lv.10 ke baad aayega)\`
        : \`\${stage.chatColor}§l[Ancient Dungeon] §r§fGate unsealed! Progress: §e\${completedLvl}/\${REQUIRED_BOSS_LEVEL}§f. Start wave combat: §b/function bs_chakra/wave_ancient §7(Boss after Lv.10)\`
    );
    player.onScreenDisplay.setActionBar(
      lang === "hi"
        ? \`§dAncient Dungeon — Lv.\${completedLvl}/\${REQUIRED_BOSS_LEVEL}\`
        : \`§dAncient Dungeon — Lv.\${completedLvl}/\${REQUIRED_BOSS_LEVEL} (Boss after Lv.10)\`
    );
    return;
  }

  if (dungeonId === "asura") {
    // Boss 02: Raktabija ONLY spawns after Asura Dungeon Level 10 is completed!
    if (completedLvl >= REQUIRED_BOSS_LEVEL) {
      const spawnLoc = { x: Math.floor(loc.x), y: Math.floor(loc.y) + 1, z: Math.floor(loc.z) + 22 };
      spawnRaktabijaIfNeeded(player.dimension, spawnLoc, player);
      player.sendMessage(
        lang === "hi"
          ? \`\${stage.chatColor}§l[Asura Dungeon] §r§fLevel 10 clear hai! §cRaktabija§f samne prakat ho raha hai! Uski Aura Harvest channel ko tod kar Asura Caldera Seal jeeto.\`
          : \`\${stage.chatColor}§l[Asura Dungeon] §r§fLevel 10 cleared! §cRaktabija§f emerges ahead. Interrupt his Aura Harvest & Echo Siphon to earn the Asura Caldera Seal!\`
      );
      player.onScreenDisplay.setActionBar(
        lang === "hi" ? "§cRaktabija — Main Boss!" : "§cAsura Dungeon — Main Boss Raktabija!"
      );
      return;
    }

    player.sendMessage(
      lang === "hi"
        ? \`\${stage.chatColor}§l[Asura Dungeon] §r§fDwar khul gaya! Pragati: §e\${completedLvl}/\${REQUIRED_BOSS_LEVEL}§f. Wave fight shuru: §b/function bs_chakra/wave_asura §7(Boss Lv.10 ke baad aayega)\`
        : \`\${stage.chatColor}§l[Asura Dungeon] §r§fGate unsealed! Progress: §e\${completedLvl}/\${REQUIRED_BOSS_LEVEL}§f. Start wave combat: §b/function bs_chakra/wave_asura §7(Boss after Lv.10)\`
    );
    player.onScreenDisplay.setActionBar(
      lang === "hi"
        ? \`§cAsura Dungeon — Lv.\${completedLvl}/\${REQUIRED_BOSS_LEVEL}\`
        : \`§cAsura Dungeon — Lv.\${completedLvl}/\${REQUIRED_BOSS_LEVEL} (Boss after Lv.10)\`
    );
    return;
  }

  if (dungeonId === "shaiva") {
    // Boss 03: Mahadev ONLY spawns after Shaiva Dungeon Level 10 is completed!
    if (completedLvl >= REQUIRED_BOSS_LEVEL) {
      const spawnLoc = { x: Math.floor(loc.x), y: Math.floor(loc.y) + 1, z: Math.floor(loc.z) + 22 };
      spawnMahadevIfNeeded(player.dimension, spawnLoc, player);
      player.sendMessage(
        lang === "hi"
          ? \`\${stage.chatColor}§l[Shaiva Dungeon] §r§fLevel 10 clear hai! §bMahadev§f aapki divya pariksha ke liye upasthit hain. Jeet kar Mahavira Sword aur Shaiva Trishul Seal prapt karo!\`
          : \`\${stage.chatColor}§l[Shaiva Dungeon] §r§fLevel 10 cleared! §bMahadev§f awaits ahead for the sacred trial. Prove your courage to earn the Mahavira Sword and Shaiva Trishul Seal!\`
      );
      player.onScreenDisplay.setActionBar(
        lang === "hi" ? "§bMahadev — Divya Pariksha!" : "§bShaiva Dungeon — Sacred Trial of Mahadev!"
      );
      return;
    }

    player.sendMessage(
      lang === "hi"
        ? \`\${stage.chatColor}§l[Shaiva Dungeon] §r§fDwar khul gaya! Pragati: §e\${completedLvl}/\${REQUIRED_BOSS_LEVEL}§f. Wave fight shuru: §b/function bs_chakra/wave_shaiva §7(Boss Lv.10 ke baad aayega)\`
        : \`\${stage.chatColor}§l[Shaiva Dungeon] §r§fGate unsealed! Progress: §e\${completedLvl}/\${REQUIRED_BOSS_LEVEL}§f. Start wave combat: §b/function bs_chakra/wave_shaiva §7(Boss after Lv.10)\`
    );
    player.onScreenDisplay.setActionBar(
      lang === "hi"
        ? \`§bShaiva Dungeon — Lv.\${completedLvl}/\${REQUIRED_BOSS_LEVEL}\`
        : \`§bShaiva Dungeon — Lv.\${completedLvl}/\${REQUIRED_BOSS_LEVEL} (Boss after Lv.10)\`
    );
    return;
  }

  if (dungeonId === "vaishnava") {
    // Boss 04: Lord Vishnu ONLY spawns after Vaishnava Dungeon Level 10 is completed!
    if (completedLvl >= REQUIRED_BOSS_LEVEL) {
      const spawnLoc = { x: Math.floor(loc.x), y: Math.floor(loc.y) + 1, z: Math.floor(loc.z) + 22 };
      spawnVishnuIfNeeded(player.dimension, spawnLoc, player);
      player.sendMessage(
        lang === "hi"
          ? \`\${stage.chatColor}§l[Vaishnava Dungeon] §r§fLevel 10 clear hai! §6Lord Vishnu§f aapki divya pariksha ke liye upasthit hain. Jeet kar Vishvarupa Darshan, Suryaputra Armour aur Vaishnava Seal prapt karo!\`
          : \`\${stage.chatColor}§l[Vaishnava Dungeon] §r§fLevel 10 cleared! §6Lord Vishnu§f awaits ahead for the Eternal Trial. Prove your dharma to earn the Suryaputra Armour Set and Vaishnava Sudarshana Seal!\`
      );
      player.onScreenDisplay.setActionBar(
        lang === "hi" ? "§6Lord Vishnu — Vaikuntha Darshan!" : "§6Vaishnava Dungeon — Eternal Trial of Lord Vishnu!"
      );
      return;
    }

    player.sendMessage(
      lang === "hi"
        ? \`\${stage.chatColor}§l[Vaishnava Dungeon] §r§fDwar khul gaya! Pragati: §e\${completedLvl}/\${REQUIRED_BOSS_LEVEL}§f. Wave fight shuru: §b/function bs_chakra/wave_vaishnava §7(Boss Lv.10 ke baad aayega)\`
        : \`\${stage.chatColor}§l[Vaishnava Dungeon] §r§fGate unsealed! Progress: §e\${completedLvl}/\${REQUIRED_BOSS_LEVEL}§f. Start wave combat: §b/function bs_chakra/wave_vaishnava §7(Boss after Lv.10)\`
    );
    player.onScreenDisplay.setActionBar(
      lang === "hi"
        ? \`§6Vaishnava Dungeon — Lv.\${completedLvl}/\${REQUIRED_BOSS_LEVEL}\`
        : \`§6Vaishnava Dungeon — Lv.\${completedLvl}/\${REQUIRED_BOSS_LEVEL} (Boss after Lv.10)\`
    );
    return;
  }
}

function getKaliyaState(entity) {
  let st = KALIYA_STATE.get(entity.id);
  if (!st) {
    st = {
      phase: 1,
      started: false,
      midgamePlayed: false,
      surrendering: false,
      departing: false,
      rewardGranted: false,
      lastAttackTick: {},
      portalCenter: null,
      primaryPlayerName: "Warrior",
    };
    KALIYA_STATE.set(entity.id, st);
  }
  return st;
}

function setEntityPropSafe(entity, prop, val) {
  try {
    entity.setProperty(prop, val);
  } catch {}
}

function spawnKaliyaIfNeeded(dim, loc, triggeringPlayer) {
  try {
    const existing = dim.getEntities({
      type: CONFIG.kaliyaId,
      location: loc,
      maxDistance: 48,
    });
    if (existing.length > 0) {
      return existing[0];
    }
  } catch {}
  try {
    const boss = dim.spawnEntity(CONFIG.kaliyaId, loc);
    const st = getKaliyaState(boss);
    st.primaryPlayerName = (triggeringPlayer && triggeringPlayer.name) || "Warrior";
    st.started = true;
    setEntityPropSafe(boss, "bs:phase", 1);
    setEntityPropSafe(boss, "bs:surrendering", false);
    setEntityPropSafe(boss, "bs:attack_anim", 0);

    let players = [];
    try {
      players = dim.getPlayers({ location: loc, maxDistance: 44 });
    } catch {}
    if (triggeringPlayer && !players.some((p) => p.id === triggeringPlayer.id)) {
      players.push(triggeringPlayer);
    }
    try {
      dim.playSound("mob.enderdragon.growl", loc);
    } catch {}
    KALIYA_DIALOGUES.start.forEach((line, idx) => {
      system.runTimeout(() => {
        for (const p of players) {
          speakLineToPlayer(p, line, p.name);
        }
      }, idx * 45);
    });
    return boss;
  } catch {
    return null;
  }
}

function awardAncientSealOnce(player) {
  try {
    const alreadyCleared = player.getDynamicProperty("bs_boss_ancient_cleared");
    const upgrades = getClaimedUpgrades(player);
    if (alreadyCleared === true || upgrades.includes("ancient")) {
      return;
    }
    player.setDynamicProperty("bs_boss_ancient_cleared", true);
    const chakras = getUnlockedChakras(player);
    upgrades.push("ancient");
    const saved = saveProgress(player, chakras, upgrades);
    player.runCommandAsync(\`give @s \${CONFIG.ancientUpgradeId}\`).catch(() => {});
    const lang = getPlayerLang(player);
    showAuraBanner(
      player,
      lang === "hi" ? "§d§lSHOONYA AURA — RANK II" : "§d§lVOID AURA — RANK II",
      lang === "hi"
        ? "§fKaliya Naag ne samarpan kiya · Asura Dungeon khula!"
        : "§fAncient Void Seal Earned · Asura Dungeon Unlocked!"
    );
    player.sendMessage(
      lang === "hi"
        ? \`§d§l[Kaliya Naag Parast] §r§eAncient Void Seal§f prapt hui! Sabhi 7 Chakra +30% shakti, -15% cooldown, Resistance I. Aura \${saved.auraLevel}/100. Agla dwar: §c/function bs_chakra/enter_asura\`
        : \`§d§l[Kaliya Naag Spared] §r§eAncient Void Seal§f earned! All 7 Chakras boosted (+30% power, -15% cooldown, Resistance I). Aura \${saved.auraLevel}/100. Next gate unlocked: §c/function bs_chakra/enter_asura\`
    );
    try {
      player.playSound("ui.toast.challenge_complete");
      player.playSound("beacon.activate");
    } catch {}
  } catch {}
}

function spawnWaterPortalRing(dim, center, calmOnly) {
  const pts = 14;
  for (let i = 0; i < pts; i++) {
    const a = (Math.PI * 2 * i) / pts;
    spawnParticleSafe(dim, calmOnly ? "minecraft:water_splash_particle" : "minecraft:portal_particle", {
      x: center.x + Math.cos(a) * 1.9,
      y: center.y + 1.8 + Math.sin(a) * 2.2,
      z: center.z + Math.sin(a) * 0.5,
    });
  }
  spawnParticleSafe(dim, "minecraft:endrod", { x: center.x, y: center.y + 2.0, z: center.z });
}

function beginKaliyaSurrender(boss, dim, nearbyPlayers) {
  const st = getKaliyaState(boss);
  if (st.surrendering) return;
  st.surrendering = true;

  // Step 1-3: Stop combat, enter peaceful surrender state (NO kill command, NO normal death!)
  try {
    boss.triggerEvent("bs:enter_surrender");
  } catch {}
  setEntityPropSafe(boss, "bs:surrendering", true);
  setEntityPropSafe(boss, "bs:attack_anim", 0);
  try {
    const hpComp = boss.getComponent("minecraft:health");
    if (hpComp) hpComp.setCurrentValue(Math.max(CONFIG.kaliyaSurrenderFloor, 12));
  } catch {}

  const heroName =
    (nearbyPlayers[0] && nearbyPlayers[0].name) || st.primaryPlayerName || "Warrior";
  st.primaryPlayerName = heroName;

  // Step 4: Calm violet aura particles
  for (let i = 0; i < 12; i++) {
    const a = (Math.PI * 2 * i) / 12;
    spawnParticleSafe(dim, "minecraft:endrod", {
      x: boss.location.x + Math.cos(a) * 2.2,
      y: boss.location.y + 1.4,
      z: boss.location.z + Math.sin(a) * 2.2,
    });
  }
  try {
    dim.playSound("block.bell.hit", boss.location);
  } catch {}

  // Step 5: Defeat → Surrender bilingual dialogues with real dynamic player.name
  const seq = [...KALIYA_DIALOGUES.defeat, ...KALIYA_DIALOGUES.surrender];
  seq.forEach((line, idx) => {
    system.runTimeout(() => {
      for (const p of nearbyPlayers) {
        speakLineToPlayer(p, line, p.name || heroName);
      }
    }, idx * 45);
  });

  const portalStartTick = seq.length * 45 + 20;
  // Step 6: Open magical water departure portal AFTER dialogue finishes
  system.runTimeout(() => {
    if (!boss.isValid()) return;
    st.departing = true;
    st.portalCenter = {
      x: boss.location.x,
      y: boss.location.y,
      z: boss.location.z + 8,
    };
    spawnWaterPortalRing(dim, st.portalCenter, false);
    try {
      dim.playSound("portal.travel", st.portalCenter);
    } catch {}
  }, portalStartTick);

  // Step 7: Glide Kaliya alive toward the portal (4 steps)
  for (let step = 1; step <= 4; step++) {
    system.runTimeout(() => {
      if (!boss.isValid() || !st.portalCenter) return;
      spawnWaterPortalRing(dim, st.portalCenter, true);
      try {
        const nextLoc = {
          x: boss.location.x + (st.portalCenter.x - boss.location.x) * 0.35,
          y: boss.location.y,
          z: boss.location.z + (st.portalCenter.z - boss.location.z) * 0.35,
        };
        boss.teleport(nextLoc);
      } catch {}
    }, portalStartTick + step * 20);
  }

  // Step 8-9: Remove Kaliya alive ONLY after departure completes, place chest & grant reward ONCE
  system.runTimeout(() => {
    if (!st.rewardGranted) {
      st.rewardGranted = true;
      const chestLoc = st.portalCenter
        ? { x: Math.floor(st.portalCenter.x), y: Math.floor(st.portalCenter.y), z: Math.floor(st.portalCenter.z) }
        : boss.isValid()
          ? { x: Math.floor(boss.location.x), y: Math.floor(boss.location.y), z: Math.floor(boss.location.z) }
          : null;
      if (chestLoc) {
        try {
          const lootCmd = \`loot replace block \${chestLoc.x} \${chestLoc.y} \${chestLoc.z} slot.container 0 loot "\${CONFIG.bossLootTable.replace(/\\.json$/, "")}"\`;
          dim.runCommandAsync(
            \`setblock \${chestLoc.x} \${chestLoc.y} \${chestLoc.z} chest\`
          ).then(() => dim.runCommandAsync(lootCmd)).catch(() => {});
        } catch {}
      }
      let recipients = nearbyPlayers;
      try {
        const live = dim.getPlayers({ location: chestLoc, maxDistance: 56 });
        if (live.length > 0) recipients = live;
      } catch {}
      for (const p of recipients) {
        awardAncientSealOnce(p);
      }
    }
    KALIYA_STATE.delete(boss.id);
    try {
      if (boss.isValid()) boss.remove();
    } catch {}
  }, portalStartTick + 100);
}

function spawnKaliyaMistRing(dim, center, radius, count, yOffset, particleId) {
  for (let i = 0; i < count; i++) {
    const a = (Math.PI * 2 * i) / count;
    spawnParticleSafe(dim, particleId, {
      x: center.x + Math.cos(a) * radius,
      y: center.y + yOffset,
      z: center.z + Math.sin(a) * radius,
    });
  }
}

function executeKaliyaAttack(boss, dim, target, atk, st, now) {
  st.lastAttackTick[atk.id] = now;
  const bLoc = { x: boss.location.x, y: boss.location.y, z: boss.location.z };
  const tLoc = { x: target.location.x, y: target.location.y, z: target.location.z };
  const animId = atk.animId || 1;
  setEntityPropSafe(boss, "bs:attack_anim", animId);
  const resetTicks = Math.max(24, Math.min(40, (atk.telegraphTicks || 10) + 22));
  system.runTimeout(() => {
    if (boss.isValid() && !st.surrendering) setEntityPropSafe(boss, "bs:attack_anim", 0);
  }, resetTicks);

  // Bilingual telegraph action-bar cue for nearby players
  try {
    const watchers = dim.getPlayers({ location: bLoc, maxDistance: 24 });
    for (const p of watchers) {
      const lang = getPlayerLang(p);
      p.onScreenDisplay.setActionBar(
        lang === "hi"
          ? \`§d§lKaliya Naag: §f\${atk.nameHi}!\`
          : \`§d§lKaliya Naag: §f\${atk.nameEn}!\`
      );
    }
  } catch {}

  if (atk.id === "poison_breath") {
    // Telegraph: violet hiss & flaring aura around hoods
    try { dim.playSound("mob.enderdragon.growl", bLoc); } catch {}
    spawnKaliyaMistRing(dim, tLoc, 2.8, 12, 0.25, "minecraft:witchspell_emitter");

    // Multi-head breath stream sweeping from Kaliya's hoods to target
    system.runTimeout(() => {
      if (!boss.isValid() || st.surrendering) return;
      try { dim.playSound("mob.enderdragon.shoot", bLoc); } catch {}
      const origin = boss.location;
      for (let s = 1; s <= 10; s++) {
        const frac = s / 10;
        for (const side of [-0.9, 0, 0.9]) {
          spawnParticleSafe(dim, "minecraft:dragon_breath_trail", {
            x: origin.x + (tLoc.x - origin.x) * frac + side,
            y: origin.y + 2.2 - frac * 1.4,
            z: origin.z + (tLoc.z - origin.z) * frac - side * 0.5,
          });
        }
      }
      // Persistent 4-second poisonous purple cloud (4 gentle ticks, dodgeable by exiting)
      const cloudCenter = { x: tLoc.x, y: tLoc.y, z: tLoc.z };
      for (let tickIdx = 0; tickIdx < 4; tickIdx++) {
        system.runTimeout(() => {
          if (!boss.isValid() || st.surrendering) return;
          spawnKaliyaMistRing(dim, cloudCenter, 2.6, 10, 0.55, "minecraft:dragon_breath_trail");
          spawnKaliyaMistRing(dim, cloudCenter, 1.4, 6, 0.9, "minecraft:witchspell_emitter");
          try {
            const victims = dim.getPlayers({ location: cloudCenter, maxDistance: 3.1 });
            for (const p of victims) {
              p.addEffect("poison", 70, { amplifier: 0 });
              p.applyDamage(Math.max(1, Math.round(CONFIG.kaliyaDmg * 0.35)));
            }
          } catch {}
        }, tickIdx * 20);
      }
    }, 10);
  } else if (atk.id === "serpent_strike") {
    // True multi-head sequential lunges (3 hits P1, 4 hits P2, 5 hits P3)
    const strikes = st.phase >= 3 ? 5 : st.phase === 2 ? 4 : 3;
    const lateralOffsets = [-1.6, 1.6, 0, -2.4, 2.4];
    for (let k = 0; k < strikes; k++) {
      system.runTimeout(() => {
        if (!boss.isValid() || st.surrendering) return;
        const origin = boss.location;
        const curTarget = target && target.isValid() ? target : null;
        const goal = curTarget ? curTarget.location : tLoc;
        const lat = lateralOffsets[k % lateralOffsets.length];
        for (let i = 0; i < 8; i++) {
          const frac = i / 8;
          spawnParticleSafe(dim, i % 2 === 0 ? "minecraft:portal_particle" : "minecraft:witchspell_emitter", {
            x: origin.x + (goal.x - origin.x) * frac + lat * (1 - frac),
            y: origin.y + 2.0 - frac * 0.7,
            z: origin.z + (goal.z - origin.z) * frac,
          });
        }
        try {
          dim.playSound(k === 2 ? "mob.ravager.bite" : "mob.phantom.bite", origin);
          if (curTarget) {
            const d = Math.hypot(curTarget.location.x - origin.x, curTarget.location.z - origin.z);
            if (d <= atk.range + 2.2) {
              curTarget.applyDamage(Math.max(2, Math.round(CONFIG.kaliyaDmg * (k === 2 ? 0.65 : 0.4))));
            }
          }
        } catch {}
      }, 6 + k * 7);
    }
  } else if (atk.id === "constricting_coil") {
    // Shrinking spiral coil warning -> 4.5s active binding zone slowing only players inside
    const zoneCenter = { x: tLoc.x, y: tLoc.y, z: tLoc.z };
    try { dim.playSound("mob.shulker.ambient", zoneCenter); } catch {}
    spawnKaliyaMistRing(dim, zoneCenter, 4.0, 14, 0.2, "minecraft:witchspell_emitter");

    system.runTimeout(() => {
      if (!boss.isValid() || st.surrendering) return;
      try { dim.playSound("mob.shulker.close", zoneCenter); } catch {}
      for (let pulse = 0; pulse < 9; pulse++) {
        system.runTimeout(() => {
          if (!boss.isValid() || st.surrendering) return;
          const spin = pulse * 0.45;
          for (let i = 0; i < 12; i++) {
            const a = (Math.PI * 2 * i) / 12 + spin;
            spawnParticleSafe(dim, "minecraft:obsidian_glow_dust_particle", {
              x: zoneCenter.x + Math.cos(a) * 3.1,
              y: zoneCenter.y + 0.35 + ((pulse % 2) * 0.45),
              z: zoneCenter.z + Math.sin(a) * 3.1,
            });
          }
          spawnKaliyaMistRing(dim, zoneCenter, 1.8, 6, 0.75, "minecraft:witchspell_emitter");
          try {
            const caught = dim.getPlayers({ location: zoneCenter, maxDistance: 3.3 });
            for (const p of caught) {
              p.addEffect("slowness", 28, { amplifier: 1 });
              const dx = zoneCenter.x - p.location.x;
              const dz = zoneCenter.z - p.location.z;
              const d = Math.hypot(dx, dz);
              if (d > 0.6) p.applyKnockback(dx / d, dz / d, 0.25, 0.05);
            }
          } catch {}
        }, pulse * 10);
      }
    }, 12);
  } else if (atk.id === "toxic_wave") {
    // Rising dark-violet splash telegraph -> traveling corrupted-water wave sweeping 2m..14m
    try { dim.playSound("ambient.weather.thunder", bLoc); } catch {}
    spawnKaliyaMistRing(dim, bLoc, 2.2, 14, 1.1, "minecraft:water_splash_particle");
    const hitIds = new Set();
    for (let step = 0; step < 7; step++) {
      const radius = 2.4 + step * 1.9;
      system.runTimeout(() => {
        if (!boss.isValid() || st.surrendering) return;
        const origin = boss.location;
        spawnKaliyaMistRing(dim, origin, radius, 16 + step * 2, 0.55, "minecraft:water_splash_particle");
        spawnKaliyaMistRing(dim, origin, radius, 12 + step, 1.15, "minecraft:portal_particle");
        spawnKaliyaMistRing(dim, origin, Math.max(1.5, radius - 0.6), 8, 1.45, "minecraft:dragon_breath_trail");
        if (step % 2 === 0) {
          try { dim.playSound("liquid.splash", origin); } catch {}
        }
        try {
          const players = dim.getPlayers({ location: origin, maxDistance: radius + 1.4 });
          for (const p of players) {
            if (hitIds.has(p.id)) continue;
            const d = Math.hypot(p.location.x - origin.x, p.location.z - origin.z);
            if (d >= radius - 1.5 && d <= radius + 1.4) {
              hitIds.add(p.id);
              const dx = p.location.x - origin.x;
              const dz = p.location.z - origin.z;
              const norm = Math.max(0.25, Math.hypot(dx, dz));
              p.applyKnockback(dx / norm, dz / norm, 1.75, 0.42);
              p.addEffect("poison", 60, { amplifier: 0 });
              p.applyDamage(Math.max(3, Math.round(CONFIG.kaliyaDmg * 0.85)));
            }
          }
        } catch {}
      }, 14 + step * 4);
    }
  }
}

function triggerBurst(player, chakra) {
  if (!CONFIG.enableActiveBursts) return;
  const upgrades = getClaimedUpgrades(player);
  const seqRank = getUnlockedChakras(player).length === 7 ? getSequentialRank(upgrades) : 0;
  const stage = seqRank > 0 ? STAGES[seqRank - 1] : null;
  const cdFactor = stage ? stage.cdFactor : 1;
  const bonusDmg = seqRank * 3;

  const key = \`\${player.id}:\${chakra.id}\`;
  const now = system.currentTick;
  const readyTick = COOLDOWNS.get(key) || 0;
  if (now < readyTick) {
    const secs = Math.ceil((readyTick - now) / 20);
    player.onScreenDisplay.setActionBar(\`\${chakra.chatColor}\${chakra.ability.name} §7recharging (\${secs}s)\`);
    return;
  }
  COOLDOWNS.set(key, now + Math.max(60, Math.round(chakra.ability.cooldownTicks * cdFactor)));

  const dim = player.dimension;
  const loc = player.location;
  try {
    player.playSound(chakra.ability.sound);
    if (seqRank >= 2) player.playSound("mob.warden.sonic_boom");
    if (seqRank >= 4) player.playSound("ambient.weather.thunder");
  } catch {}

  const ringCount = 12 + seqRank * 4;
  const outerR = Math.min(5.2, chakra.ability.radius * 0.65 + seqRank * 0.35);
  for (let i = 0; i < ringCount; i++) {
    const a = (Math.PI * 2 * i) / ringCount;
    spawnParticleSafe(dim, chakra.ability.particle, {
      x: loc.x + Math.cos(a) * outerR,
      y: loc.y + 0.8 + (i % 2) * 0.45,
      z: loc.z + Math.sin(a) * outerR,
    });
    if (seqRank >= 2 && i % 2 === 0) {
      spawnParticleSafe(dim, "minecraft:endrod", {
        x: loc.x + Math.cos(a) * (outerR * 0.55),
        y: loc.y + 0.3 + (i % 4) * 0.65,
        z: loc.z + Math.sin(a) * (outerR * 0.55),
      });
    }
  }
  // Vertical sky pillar burst at Rank III+
  if (seqRank >= 2) {
    for (let h = 0; h < 6 + seqRank; h++) {
      spawnParticleSafe(dim, seqRank === 4 ? "minecraft:totem_particle" : "minecraft:endrod", {
        x: loc.x,
        y: loc.y + 0.5 + h * 0.75,
        z: loc.z,
      });
    }
  }

  let targets = [];
  try {
    targets = dim.getEntities({
      location: loc,
      maxDistance: chakra.ability.radius + seqRank,
      excludeTypes: ["minecraft:player", "minecraft:item", "minecraft:xp_orb"],
    });
  } catch {}

  const kind = chakra.ability.kind;
  if (kind === "shield") {
    player.addEffect("resistance", 140, { amplifier: Math.min(3, 1 + Math.floor(seqRank / 2)), showParticles: false });
  } else if (kind === "tidal") {
    player.addEffect("speed", 120, { amplifier: Math.min(3, 1 + Math.floor(seqRank / 2)), showParticles: false });
  } else if (kind === "heal") {
    player.addEffect("regeneration", 120, { amplifier: Math.min(3, 2 + Math.floor(seqRank / 2)), showParticles: false });
    player.addEffect("absorption", 240, { amplifier: Math.min(3, 1 + Math.floor(seqRank / 2)), showParticles: false });
  } else if (kind === "cosmic") {
    player.addEffect("strength", 180, { amplifier: Math.min(3, 1 + Math.floor(seqRank / 2)), showParticles: false });
    player.addEffect("resistance", 180, { amplifier: Math.min(3, 1 + Math.floor(seqRank / 2)), showParticles: false });
    player.addEffect("absorption", 260, { amplifier: Math.min(4, 2 + Math.floor(seqRank / 2)), showParticles: false });
  }

  for (const mob of targets) {
    try {
      const dx = mob.location.x - loc.x;
      const dz = mob.location.z - loc.z;
      const d = Math.max(0.2, Math.hypot(dx, dz));
      if (kind === "shield" || kind === "sonic" || kind === "cosmic" || kind === "heal") {
        mob.applyKnockback(dx / d, dz / d, kind === "cosmic" ? 2.5 : 1.7, 0.45);
      }
      if (kind === "flame") {
        mob.setOnFire(6 + seqRank, true);
        mob.applyDamage(6 + bonusDmg);
      } else if (kind === "sonic") {
        mob.addEffect("slowness", 100, { amplifier: 1 });
        mob.applyDamage(7 + bonusDmg);
      } else if (kind === "sight") {
        mob.addEffect("weakness", 160, { amplifier: Math.min(2, 1 + Math.floor(seqRank / 2)) });
        mob.addEffect("slowness", 100, { amplifier: 0 });
      } else if (kind === "cosmic") {
        mob.applyDamage(12 + bonusDmg);
      } else if (kind === "tidal") {
        mob.addEffect("slowness", 100, { amplifier: 1 });
      }
    } catch {}
  }
  const rankTag = stage ? \` §7[Rank \${stage.rankNumeral}]\` : "";
  player.onScreenDisplay.setActionBar(\`\${chakra.chatColor}§l\${chakra.ability.name}!\${rankTag}\`);
}

world.afterEvents.itemUse.subscribe((ev) => {
  const player = ev.source;
  const item = ev.itemStack;
  if (!player || !item) return;

  const chakra = CHAKRA_BY_ITEM.get(item.typeId);
  if (chakra) {
    awakenChakra(player, chakra);
    return;
  }

  const upgradeStage = STAGE_BY_ITEM.get(item.typeId);
  if (upgradeStage) {
    claimUpgradeSeal(player, upgradeStage);
    return;
  }

  if (item.typeId === CONFIG.mahaviraSwordId) {
    const key = \`mahavira_slash:\${player.id}\`;
    const now = system.currentTick;
    const readyAt = COOLDOWNS.get(key) || 0;
    const lang = getPlayerLang(player);
    if (now < readyAt) {
      const secs = Math.ceil((readyAt - now) / 20);
      player.onScreenDisplay.setActionBar(
        lang === "hi"
          ? \`§bMahavira Divine Slash §7recharge (\${secs}s)\`
          : \`§bDivine Slash §7recharging (\${secs}s)\`
      );
      return;
    }
    COOLDOWNS.set(key, now + CONFIG.mahaviraSlashCdTicks);
    const dim = player.dimension;
    const origin = player.location;
    const dir = player.getViewDirection();
    const baseAngle = Math.atan2(dir.z, dir.x);
    const flatLen = Math.max(0.001, Math.hypot(dir.x, dir.z));
    const fx = dir.x / flatLen;
    const fz = dir.z / flatLen;
    try {
      player.playSound("mob.warden.sonic_boom");
      player.playSound("beacon.power");
    } catch {}
    // Sweeping Divine Slash crescent arc + sacred Om particle ring
    for (let step = 0; step < 3; step++) {
      const r = 2.0 + step * 1.9;
      system.runTimeout(() => {
        for (let i = -5; i <= 5; i++) {
          const a = baseAngle + i * 0.14;
          spawnParticleSafe(dim, i % 2 === 0 ? "minecraft:blue_flame_particle" : "minecraft:enchanting_table_particle", {
            x: origin.x + Math.cos(a) * r,
            y: origin.y + 1.05 + Math.abs(i) * 0.04,
            z: origin.z + Math.sin(a) * r,
          });
        }
        try {
          const targets = dim.getEntities({ location: origin, maxDistance: r + 1.4 });
          for (const e of targets) {
            if (!e.isValid() || e.id === player.id) continue;
            if (e.typeId === "minecraft:player") continue;
            const dx = e.location.x - origin.x;
            const dz = e.location.z - origin.z;
            const d = Math.hypot(dx, dz);
            if (d < 0.2 || d > CONFIG.mahaviraSlashRange + 0.6) continue;
            const dot = (dx * fx + dz * fz) / d;
            if (dot < 0.25) continue;
            if (step === 0) {
              try {
                e.applyDamage(CONFIG.mahaviraSlashBonus);
                e.applyKnockback(dx / d, dz / d, 0.9, 0.22);
              } catch {}
            }
          }
        } catch {}
      }, step * 2);
    }
    player.onScreenDisplay.setActionBar(
      lang === "hi"
        ? "§b§lOm Divya Prahar Tarang!"
        : "§b§lDivine Slash Unleashed!"
    );
    return;
  }

  if (item.typeId === CONFIG.medallionId) {
    const unlocked = getUnlockedChakras(player);
    if (unlocked.length === 0) {
      player.onScreenDisplay.setActionBar("§7Use any Chakra Orb to awaken your first center (0/7)");
      return;
    }
    const activeId = getActiveId(player, unlocked);
    if (player.isSneaking) {
      const idx = unlocked.indexOf(activeId);
      const nextId = unlocked[(idx + 1) % unlocked.length];
      setActiveId(player, nextId);
      const next = CHAKRA_BY_ID.get(nextId);
      if (next) {
        try { player.playSound("random.click"); } catch {}
        player.onScreenDisplay.setActionBar(
          \`\${next.chatColor}Active: \${next.name} [\${next.bija}] §7— \${next.ability.name} (\${unlocked.length}/7)\`
        );
      }
      return;
    }
    const current = CHAKRA_BY_ID.get(activeId);
    if (current) triggerBurst(player, current);
  }
});

// Mahavira Sword Om Particles on melee strikes + passive Blue Aura Trail & Spiritual Glow
world.afterEvents.entityHurt.subscribe((ev) => {
  const attacker = ev.damageSource && ev.damageSource.damagingEntity;
  const victim = ev.hurtEntity;
  if (!attacker || !victim || attacker.typeId !== "minecraft:player") return;
  try {
    const eq = attacker.getComponent("minecraft:equippable");
    const held = eq && eq.getEquipment("Mainhand");
    if (!held || held.typeId !== CONFIG.mahaviraSwordId) return;
    const dim = victim.dimension;
    const loc = victim.location;
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI * 2 * i) / 8;
      spawnParticleSafe(dim, i % 2 === 0 ? "minecraft:blue_flame_particle" : "minecraft:enchanting_table_particle", {
        x: loc.x + Math.cos(a) * 1.1,
        y: loc.y + 1.0 + Math.sin(a * 2) * 0.3,
        z: loc.z + Math.sin(a) * 1.1,
      });
    }
    dim.playSound("random.orb", loc);
  } catch {}
});

system.runInterval(() => {
  const now = system.currentTick;
  for (const player of world.getAllPlayers()) {
    if (!player || !player.isValid()) continue;
    try {
      const eq = player.getComponent("minecraft:equippable");
      const held = eq && eq.getEquipment("Mainhand");
      if (!held || held.typeId !== CONFIG.mahaviraSwordId) continue;
      // Spiritual Glow (calm protective blessing while wielding Mahavira Sword)
      player.addEffect("speed", 40, { amplifier: 0, showParticles: false });
      player.addEffect("resistance", 40, { amplifier: 0, showParticles: false });
      // Sleek Blue Aura Trail kept below eye-line so it never blocks first-person crosshair!
      const a = now * 0.32;
      spawnParticleSafe(player.dimension, "minecraft:blue_flame_particle", {
        x: player.location.x + Math.cos(a) * 1.05,
        y: player.location.y + 0.45,
        z: player.location.z + Math.sin(a) * 1.05,
      });
      if (now % 24 === 0) {
        spawnParticleSafe(player.dimension, "minecraft:enchanting_table_particle", {
          x: player.location.x - Math.cos(a) * 1.15,
          y: player.location.y + 0.65,
          z: player.location.z - Math.sin(a) * 1.15,
        });
      }
    } catch {}
  }
}, 12);

// First world entry language selector (English / Hinglish)
world.afterEvents.playerSpawn.subscribe((ev) => {
  const player = ev.player;
  if (!player) return;
  try {
    const existing = player.getDynamicProperty("bs_lang");
    if (ev.initialSpawn && !existing) {
      system.runTimeout(() => {
        showLanguagePicker(player);
      }, 25);
    }
  } catch {}
});

// ScriptEvent bridge for gated dungeon entry, Kaliya Naag spawn & bilingual language switcher
system.afterEvents.scriptEventReceive.subscribe((ev) => {
  const player = ev.sourceEntity;
  if (!player || player.typeId !== "minecraft:player") return;
  if (handleQaScriptEvent(ev, player)) return;
  if (ev.id === "bs_chakra:enter_ancient") enterDungeon(player, "ancient");
  else if (ev.id === "bs_chakra:enter_asura") enterDungeon(player, "asura");
  else if (ev.id === "bs_chakra:enter_shaiva") enterDungeon(player, "shaiva");
  else if (ev.id === "bs_chakra:enter_vaishnava") enterDungeon(player, "vaishnava");
  else if (ev.id === "bs_chakra:complete_level_ancient") completeDungeonLevel(player, "ancient");
  else if (ev.id === "bs_chakra:complete_level_asura") completeDungeonLevel(player, "asura");
  else if (ev.id === "bs_chakra:complete_level_shaiva") completeDungeonLevel(player, "shaiva");
  else if (ev.id === "bs_chakra:complete_level_vaishnava") completeDungeonLevel(player, "vaishnava");
  else if (ev.id === "bs_chakra:wave_ancient") spawnDungeonWave(player, "ancient");
  else if (ev.id === "bs_chakra:wave_asura") spawnDungeonWave(player, "asura");
  else if (ev.id === "bs_chakra:wave_shaiva") spawnDungeonWave(player, "shaiva");
  else if (ev.id === "bs_chakra:wave_vaishnava") spawnDungeonWave(player, "vaishnava");
  else if (ev.id === "bs_chakra:spawn_kaliya") {
    const completed = getDungeonCompletedLevel(player, "ancient");
    const lang = getPlayerLang(player);
    if (completed < REQUIRED_BOSS_LEVEL) {
      try { player.playSound("note.bass"); } catch {}
      player.sendMessage(
        lang === "hi"
          ? \`§c[Main Boss Band] Kaliya Naag tabhi prakat hoga jab Ancient Dungeon ka Level 10 poora ho! (Abhi: \${completed}/\${REQUIRED_BOSS_LEVEL}) · Wave: §b/function bs_chakra/wave_ancient\`
          : \`§c[Main Boss Locked] Kaliya Naag spawns only after completing Ancient Dungeon Level 10! (Progress: \${completed}/\${REQUIRED_BOSS_LEVEL}) · Wave: §b/function bs_chakra/wave_ancient\`
      );
      return;
    }
    const loc = {
      x: Math.floor(player.location.x),
      y: Math.floor(player.location.y) + 1,
      z: Math.floor(player.location.z) + 10,
    };
    spawnKaliyaIfNeeded(player.dimension, loc, player);
  } else if (ev.id === "bs_chakra:spawn_raktabija") {
    const completed = getDungeonCompletedLevel(player, "asura");
    const lang = getPlayerLang(player);
    if (completed < REQUIRED_BOSS_LEVEL) {
      try { player.playSound("note.bass"); } catch {}
      player.sendMessage(
        lang === "hi"
          ? \`§c[Main Boss Band] Raktabija tabhi prakat hoga jab Asura Dungeon ka Level 10 poora ho! (Abhi: \${completed}/\${REQUIRED_BOSS_LEVEL}) · Wave: §b/function bs_chakra/wave_asura\`
          : \`§c[Main Boss Locked] Raktabija spawns only after completing Asura Dungeon Level 10! (Progress: \${completed}/\${REQUIRED_BOSS_LEVEL}) · Wave: §b/function bs_chakra/wave_asura\`
      );
      return;
    }
    const loc = {
      x: Math.floor(player.location.x),
      y: Math.floor(player.location.y) + 1,
      z: Math.floor(player.location.z) + 10,
    };
    spawnRaktabijaIfNeeded(player.dimension, loc, player);
  } else if (ev.id === "bs_chakra:spawn_mahadev") {
    const completed = getDungeonCompletedLevel(player, "shaiva");
    const lang = getPlayerLang(player);
    if (completed < REQUIRED_BOSS_LEVEL) {
      try { player.playSound("note.bass"); } catch {}
      player.sendMessage(
        lang === "hi"
          ? \`§c[Main Boss Band] Mahadev tabhi prakat honge jab Shaiva Dungeon ka Level 10 poora ho! (Abhi: \${completed}/\${REQUIRED_BOSS_LEVEL}) · Wave: §b/function bs_chakra/wave_shaiva\`
          : \`§c[Main Boss Locked] Mahadev spawns only after completing Shaiva Dungeon Level 10! (Progress: \${completed}/\${REQUIRED_BOSS_LEVEL}) · Wave: §b/function bs_chakra/wave_shaiva\`
      );
      return;
    }
    const loc = {
      x: Math.floor(player.location.x),
      y: Math.floor(player.location.y) + 1,
      z: Math.floor(player.location.z) + 10,
    };
    spawnMahadevIfNeeded(player.dimension, loc, player);
  } else if (ev.id === "bs_chakra:spawn_vishnu") {
    const completed = getDungeonCompletedLevel(player, "vaishnava");
    const lang = getPlayerLang(player);
    if (completed < REQUIRED_BOSS_LEVEL) {
      try { player.playSound("note.bass"); } catch {}
      player.sendMessage(
        lang === "hi"
          ? \`§c[Main Boss Band] Lord Vishnu tabhi prakat honge jab Vaishnava Dungeon ka Level 10 poora ho! (Abhi: \${completed}/\${REQUIRED_BOSS_LEVEL}) · Wave: §b/function bs_chakra/wave_vaishnava\`
          : \`§c[Main Boss Locked] Lord Vishnu spawns only after completing Vaishnava Dungeon Level 10! (Progress: \${completed}/\${REQUIRED_BOSS_LEVEL}) · Wave: §b/function bs_chakra/wave_vaishnava\`
      );
      return;
    }
    const loc = {
      x: Math.floor(player.location.x),
      y: Math.floor(player.location.y) + 1,
      z: Math.floor(player.location.z) + 12,
    };
    spawnVishnuIfNeeded(player.dimension, loc, player);
  } else if (ev.id === "bs_chakra:surya_tej") {
    triggerSuryaputraPower(player, "surya_tej");
  } else if (ev.id === "bs_chakra:karna_kavach") {
    triggerSuryaputraPower(player, "karna_kavach");
  } else if (ev.id === "bs_chakra:daanveer_blessing") {
    triggerSuryaputraPower(player, "daanveer_blessing");
  } else if (ev.id === "bs_chakra:rath_chakra") {
    triggerSuryaputraPower(player, "rath_chakra");
  } else if (ev.id === "bs_chakra:solar_radiance") {
    triggerSuryaputraPower(player, "solar_radiance");
  } else if (ev.id === "bs_chakra:choose_lang") {
    showLanguagePicker(player);
  } else if (ev.id === "bs_chakra:lang_en") {
    setPlayerLang(player, "en");
  } else if (ev.id === "bs_chakra:lang_hi") {
    setPlayerLang(player, "hi");
  } else if (ev.id === "bs_chakra:reset") {
    saveProgress(player, [], []);
    try {
      player.setDynamicProperty("bs_boss_ancient_cleared", false);
      player.setDynamicProperty("bs_boss_asura_cleared", false);
      player.setDynamicProperty("bs_boss_shaiva_cleared", false);
      player.setDynamicProperty("bs_dungeon_progress", "{}");
    } catch {}
    player.sendMessage("§7[7 Chakras] Progress reset to 0/7 & all dungeon levels reset to 0/10.");
  }
});

// Boss 01: Kaliya Naag 3-phase combat & mandatory surrender monitor (every 20 ticks)
system.runInterval(() => {
  const now = system.currentTick;
  const activeDims = getActiveDimensions();
  if (activeDims.length === 0) {
    if (KALIYA_STATE.size > 0) KALIYA_STATE.clear();
    return;
  }
  const seenKaliyaIds = new Set();
  for (const dim of activeDims) {
    let bosses = [];
    try { bosses = dim.getEntities({ type: CONFIG.kaliyaId }); } catch { continue; }
    for (const boss of bosses) {
      if (!boss.isValid() || boss.hasTag("bs_qa_preview")) continue;
      seenKaliyaIds.add(boss.id);
      const st = getKaliyaState(boss);
      if (st.surrendering) continue;

      const hpComp = boss.getComponent("minecraft:health");
      if (!hpComp) continue;
      const curHp = hpComp.currentValue;
      const maxHp = Math.max(1, hpComp.effectiveMax || CONFIG.kaliyaMaxHp);
      const ratio = curHp / maxHp;

      let nearby = [];
      try { nearby = dim.getPlayers({ location: boss.location, maxDistance: 44 }); } catch {}

      if (curHp <= CONFIG.kaliyaSurrenderFloor) {
        beginKaliyaSurrender(boss, dim, nearby);
        continue;
      }

      const nextPhase = ratio <= 0.35 ? 3 : ratio <= 0.7 ? 2 : 1;
      if (nextPhase !== st.phase) {
        st.phase = nextPhase;
        setEntityPropSafe(boss, "bs:phase", nextPhase);
        try { dim.playSound("mob.enderdragon.growl", boss.location); } catch {}
      }

      if (!st.midgamePlayed && ratio <= 0.5) {
        st.midgamePlayed = true;
        KALIYA_DIALOGUES.midgame.forEach((line, idx) => {
          system.runTimeout(() => {
            for (const p of nearby) {
              speakLineToPlayer(p, line, p.name);
            }
          }, idx * 45);
        });
      }

      if (nearby.length === 0) continue;
      st.targetIdx = ((st.targetIdx || 0) + 1) % nearby.length;
      const target = nearby[st.targetIdx];
      const dist = Math.hypot(
        target.location.x - boss.location.x,
        target.location.z - boss.location.z
      );

      // Pick first unlocked, off-cooldown attack within range
      for (const atk of KALIYA_ATTACKS) {
        if (atk.phaseUnlock > st.phase) continue;
        if (dist > atk.range + 2) continue;
        const readyAt = (st.lastAttackTick[atk.id] || 0) + atk.cooldownTicks;
        if (now >= readyAt) {
          executeKaliyaAttack(boss, dim, target, atk, st, now);
          break;
        }
      }

      // Passive poison aura ring during combat
      spawnParticleSafe(dim, "minecraft:dragon_breath_trail", {
        x: boss.location.x + Math.cos(now * 0.25) * 2.8,
        y: boss.location.y + 1.2 + (st.phase - 1) * 0.4,
        z: boss.location.z + Math.sin(now * 0.25) * 2.8,
      });
    }
  }
  pruneBossStateMap(KALIYA_STATE, seenKaliyaIds);
}, 20);

// === BOSS 02: RAKTABIJA (THE BLOOD-SEED ASURA) — ASURA DUNGEON ===
// Stylized crimson energy only (no blood/gore). Signature Aura-Farming Meter (0..100 capped),
// interruptible Aura Harvest & Echo Siphon channels, short-lived translucent echoes,
// 6 telegraphed attacks, 3 phases, bilingual EN/HI dialogues (incl. departure line),
// and MANDATORY alive surrender ending through a crimson portal.
function getRaktabijaState(entity) {
  let st = RAKTABIJA_STATE.get(entity.id);
  if (!st) {
    st = {
      phase: 1,
      aura: 15,
      auraState: 0, // 0=none, 1=harvest, 2=siphon, 3=bloom, 4=overcharge, 5=break
      auraStateEndTick: 0,
      lastAuraTick: 0,
      midgamePlayed: false,
      surrendering: false,
      departing: false,
      rewardGranted: false,
      staggerUntilTick: 0,
      lastAttackTick: {},
      lastBloodDropTick: 0,
      echoIds: [],
      portalCenter: null,
      primaryPlayerName: "Warrior",
    };
    RAKTABIJA_STATE.set(entity.id, st);
  }
  return st;
}

function clampAura(val) {
  return Math.max(0, Math.min(CONFIG.raktabijaAuraCap, Math.round(val)));
}

function speakRaktabijaLine(player, line, speakerName) {
  speakLineToPlayer(player, line, speakerName, "Raktabija", "Raktabija", "§c");
}

function cleanupRaktabijaEchoes(dim, bossLoc, st) {
  try {
    const echoes = dim.getEntities({
      type: CONFIG.raktabijaEchoId,
      location: bossLoc,
      maxDistance: 56,
    });
    for (const e of echoes) {
      if (e.isValid()) {
        spawnParticleSafe(dim, "minecraft:redstone_ore_dust_particle", e.location);
        e.remove();
      }
    }
  } catch {}
  if (st) st.echoIds = [];
}

function spawnRaktabijaIfNeeded(dim, loc, triggeringPlayer) {
  try {
    const existing = dim.getEntities({
      type: CONFIG.raktabijaId,
      location: loc,
      maxDistance: 48,
    });
    if (existing.length > 0) return existing[0];
  } catch {}
  try {
    const boss = dim.spawnEntity(CONFIG.raktabijaId, loc);
    const st = getRaktabijaState(boss);
    st.primaryPlayerName = (triggeringPlayer && triggeringPlayer.name) || "Warrior";
    st.lastAuraTick = system.currentTick;
    setEntityPropSafe(boss, "bs:phase", 1);
    setEntityPropSafe(boss, "bs:aura_state", 0);
    setEntityPropSafe(boss, "bs:surrendering", false);
    setEntityPropSafe(boss, "bs:attack_anim", 0);

    let players = [];
    try { players = dim.getPlayers({ location: loc, maxDistance: 48 }); } catch {}
    if (triggeringPlayer && !players.some((p) => p.id === triggeringPlayer.id)) {
      players.push(triggeringPlayer);
    }
    try { dim.playSound("mob.wither.spawn", loc); } catch {}
    for (let i = 0; i < 16; i++) {
      const a = (Math.PI * 2 * i) / 16;
      spawnParticleSafe(dim, "minecraft:lava_particle", {
        x: loc.x + Math.cos(a) * 3.2,
        y: loc.y + 1.4,
        z: loc.z + Math.sin(a) * 3.2,
      });
    }
    RAKTABIJA_DIALOGUES.start.forEach((line, idx) => {
      system.runTimeout(() => {
        for (const p of players) {
          speakRaktabijaLine(p, line, p.name);
        }
      }, idx * 48);
    });
    return boss;
  } catch {
    return null;
  }
}

function awardAsuraSealOnce(player) {
  try {
    const alreadyCleared = player.getDynamicProperty("bs_boss_asura_cleared");
    const upgrades = getClaimedUpgrades(player);
    if (alreadyCleared === true || upgrades.includes("asura")) return;
    player.setDynamicProperty("bs_boss_asura_cleared", true);
    const chakras = getUnlockedChakras(player);
    if (!upgrades.includes("ancient")) upgrades.push("ancient");
    upgrades.push("asura");
    const saved = saveProgress(player, chakras, upgrades);
    player.runCommandAsync(\`give @s \${CONFIG.asuraUpgradeId}\`).catch(() => {});
    const lang = getPlayerLang(player);
    showAuraBanner(
      player,
      lang === "hi" ? "§c§lASURA AURA — RANK III" : "§c§lASURA AURA — RANK III",
      lang === "hi"
        ? "§fRaktabija ne samarpan kiya · Shaiva Dungeon khula!"
        : "§fAsura Caldera Seal Earned · Shaiva Dungeon Unlocked!"
    );
    player.sendMessage(
      lang === "hi"
        ? \`§c§l[Raktabija Parast] §r§eAsura Caldera Seal§f prapt hui! Sabhi 7 Chakra +65% shakti, -28% cooldown, Strength II. Aura \${saved.auraLevel}/100. Agla dwar: §b/function bs_chakra/enter_shaiva\`
        : \`§c§l[Raktabija Spared] §r§eAsura Caldera Seal§f earned! All 7 Chakras boosted (+65% power, -28% cooldown, Strength II). Aura \${saved.auraLevel}/100. Next gate unlocked: §b/function bs_chakra/enter_shaiva\`
    );
    try {
      player.playSound("ui.toast.challenge_complete");
      player.playSound("ambient.weather.thunder");
    } catch {}
  } catch {}
}

function spawnCrimsonPortalRing(dim, center, calmOnly) {
  const pts = 16;
  for (let i = 0; i < pts; i++) {
    const a = (Math.PI * 2 * i) / pts;
    spawnParticleSafe(dim, calmOnly ? "minecraft:endrod" : "minecraft:lava_particle", {
      x: center.x + Math.cos(a) * 2.1,
      y: center.y + 2.0 + Math.sin(a) * 2.4,
      z: center.z + Math.sin(a) * 0.5,
    });
  }
  spawnParticleSafe(dim, "minecraft:redstone_ore_dust_particle", {
    x: center.x,
    y: center.y + 2.2,
    z: center.z,
  });
}

function spawnBloodDropMiniRaktabija(boss, dim, st, startLoc, landPos, notifyPlayer) {
  let active = [];
  try {
    active = dim.getEntities({
      type: CONFIG.raktabijaEchoId,
      location: boss.location,
      maxDistance: 46,
    });
  } catch {}
  if (active.length >= CONFIG.raktabijaMaxEchoes) return false;

  // Parabolic glowing crimson blood-drop arcing from Raktabija onto land (5 frames / 10 ticks)
  const steps = 5;
  for (let s = 1; s <= steps; s++) {
    const t = s / steps;
    const fx = startLoc.x + (landPos.x - startLoc.x) * t;
    const fz = startLoc.z + (landPos.z - startLoc.z) * t;
    const fy = startLoc.y + (landPos.y - startLoc.y) * t + Math.sin(t * Math.PI) * 2.2;
    system.runTimeout(() => {
      spawnParticleSafe(dim, "minecraft:redstone_ore_dust_particle", { x: fx, y: fy, z: fz });
      if (s === steps - 1 || s === steps) {
        spawnParticleSafe(dim, "minecraft:lava_particle", { x: fx, y: fy, z: fz });
      }
    }, s * 2);
  }

  // The moment the drop touches land -> summon Mini Raktabija from a crimson ring!
  system.runTimeout(() => {
    if (!boss.isValid() || st.surrendering) return;
    let liveNow = [];
    try {
      liveNow = dim.getEntities({
        type: CONFIG.raktabijaEchoId,
        location: boss.location,
        maxDistance: 46,
      });
    } catch {}
    if (liveNow.length >= CONFIG.raktabijaMaxEchoes) return;

    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * 2 * i) / 12;
      spawnParticleSafe(dim, "minecraft:redstone_ore_dust_particle", {
        x: landPos.x + Math.cos(a) * 1.4,
        y: landPos.y + 0.25,
        z: landPos.z + Math.sin(a) * 1.4,
      });
    }
    try {
      const echo = dim.spawnEntity(CONFIG.raktabijaEchoId, landPos);
      st.echoIds.push(echo.id);
      dim.playSound("mob.evocation_illager.prepare_summon", landPos);
      spawnParticleSafe(dim, "minecraft:mobflame_single", {
        x: landPos.x,
        y: landPos.y + 1.0,
        z: landPos.z,
      });
      if (notifyPlayer && notifyPlayer.isValid()) {
        const lang = getPlayerLang(notifyPlayer);
        notifyPlayer.onScreenDisplay.setActionBar(
          lang === "hi"
            ? "§c§lVARDAAN! §r§fRakt ki boond zameen par giri — Mini Raktabija utha!"
            : "§c§lVARDAAN! §r§fA blood drop hit the land — Mini Raktabija rises!"
        );
      }
      // Mini Raktabija dissolves cleanly after 14s to keep combat fair & lag-free
      system.runTimeout(() => {
        try {
          if (echo.isValid()) {
            spawnParticleSafe(dim, "minecraft:redstone_ore_dust_particle", echo.location);
            echo.remove();
          }
        } catch {}
      }, 280);
    } catch {}
  }, steps * 2 + 2);
  return true;
}

function spawnRaktabijaEchoes(boss, dim, st, maxCount) {
  let active = [];
  try {
    active = dim.getEntities({
      type: CONFIG.raktabijaEchoId,
      location: boss.location,
      maxDistance: 44,
    });
  } catch {}
  const room = Math.max(0, Math.min(maxCount, CONFIG.raktabijaMaxEchoes) - active.length);
  const origin = { x: boss.location.x, y: boss.location.y + 1.8, z: boss.location.z };
  for (let i = 0; i < room; i++) {
    const angle = (Math.PI * 2 * (active.length + i)) / CONFIG.raktabijaMaxEchoes;
    const spawnPos = {
      x: boss.location.x + Math.cos(angle) * 4.2,
      y: boss.location.y,
      z: boss.location.z + Math.sin(angle) * 4.2,
    };
    spawnBloodDropMiniRaktabija(boss, dim, st, origin, spawnPos, null);
  }
}

function beginRaktabijaSurrender(boss, dim, nearbyPlayers) {
  const st = getRaktabijaState(boss);
  if (st.surrendering) return;
  st.surrendering = true;
  st.aura = 0;
  st.auraState = 0;

  // Step 1-3: Stop combat, remove echoes, zero aura, enter alive surrender state (no kill command!)
  cleanupRaktabijaEchoes(dim, boss.location, st);
  try { boss.triggerEvent("bs:enter_surrender"); } catch {}
  setEntityPropSafe(boss, "bs:surrendering", true);
  setEntityPropSafe(boss, "bs:aura_state", 0);
  setEntityPropSafe(boss, "bs:attack_anim", 0);
  try {
    const hpComp = boss.getComponent("minecraft:health");
    if (hpComp) hpComp.setCurrentValue(Math.max(CONFIG.raktabijaSurrenderFloor, 12));
  } catch {}

  const heroName = (nearbyPlayers[0] && nearbyPlayers[0].name) || st.primaryPlayerName || "Warrior";
  st.primaryPlayerName = heroName;

  for (let i = 0; i < 14; i++) {
    const a = (Math.PI * 2 * i) / 14;
    spawnParticleSafe(dim, "minecraft:endrod", {
      x: boss.location.x + Math.cos(a) * 2.4,
      y: boss.location.y + 1.5,
      z: boss.location.z + Math.sin(a) * 2.4,
    });
  }
  try { dim.playSound("block.bell.hit", boss.location); } catch {}

  // Step 4-5: Defeat → Surrender → Departure bilingual dialogues with dynamic player.name
  const seq = [
    ...RAKTABIJA_DIALOGUES.defeat,
    ...RAKTABIJA_DIALOGUES.surrender,
    ...RAKTABIJA_DIALOGUES.departure,
  ];
  seq.forEach((line, idx) => {
    system.runTimeout(() => {
      for (const p of nearbyPlayers) {
        speakRaktabijaLine(p, line, p.name || heroName);
      }
    }, idx * 45);
  });

  const portalStartTick = seq.length * 45 + 20;
  // Step 6: Open crimson departure portal AFTER dialogue finishes
  system.runTimeout(() => {
    if (!boss.isValid()) return;
    st.departing = true;
    st.portalCenter = {
      x: boss.location.x,
      y: boss.location.y,
      z: boss.location.z + 8,
    };
    spawnCrimsonPortalRing(dim, st.portalCenter, false);
    try { dim.playSound("portal.travel", st.portalCenter); } catch {}
  }, portalStartTick);

  // Step 7: Glide Raktabija alive into crimson portal
  for (let step = 1; step <= 4; step++) {
    system.runTimeout(() => {
      if (!boss.isValid() || !st.portalCenter) return;
      spawnCrimsonPortalRing(dim, st.portalCenter, true);
      try {
        boss.teleport({
          x: boss.location.x + (st.portalCenter.x - boss.location.x) * 0.35,
          y: boss.location.y,
          z: boss.location.z + (st.portalCenter.z - boss.location.z) * 0.35,
        });
      } catch {}
    }, portalStartTick + step * 20);
  }

  // Step 8: Remove alive ONLY after departure completes, place chest & award Asura Caldera Seal ONCE
  system.runTimeout(() => {
    if (!st.rewardGranted) {
      st.rewardGranted = true;
      const chestLoc = st.portalCenter
        ? { x: Math.floor(st.portalCenter.x), y: Math.floor(st.portalCenter.y), z: Math.floor(st.portalCenter.z) }
        : boss.isValid()
          ? { x: Math.floor(boss.location.x), y: Math.floor(boss.location.y), z: Math.floor(boss.location.z) }
          : null;
      if (chestLoc) {
        try {
          const lootCmd = \`loot replace block \${chestLoc.x} \${chestLoc.y} \${chestLoc.z} slot.container 0 loot "\${CONFIG.bossLootTable.replace(/\\.json$/, "")}"\`;
          dim.runCommandAsync(\`setblock \${chestLoc.x} \${chestLoc.y} \${chestLoc.z} chest\`)
            .then(() => dim.runCommandAsync(lootCmd))
            .catch(() => {});
        } catch {}
      }
      let recipients = nearbyPlayers;
      try {
        const live = dim.getPlayers({ location: chestLoc, maxDistance: 56 });
        if (live.length > 0) recipients = live;
      } catch {}
      for (const p of recipients) {
        awardAsuraSealOnce(p);
      }
    }
    RAKTABIJA_STATE.delete(boss.id);
    try {
      if (boss.isValid()) boss.remove();
    } catch {}
  }, portalStartTick + 100);
}

function executeRaktabijaAttack(boss, dim, target, atk, st, now) {
  st.lastAttackTick[atk.id] = now;
  const bLoc = boss.location;
  const tLoc = target.location;
  const empowered = st.aura >= 65;
  const dmgScale = empowered ? 1.25 : 1.0;

  if (empowered && atk.id !== "crimson_echoes" && atk.id !== "aura_devour") {
    // Trigger Overcharge Surge visual state and spend stored aura
    st.aura = clampAura(st.aura - 35);
    st.auraState = 4;
    st.auraStateEndTick = now + 28;
    setEntityPropSafe(boss, "bs:aura_state", 4);
    try { dim.playSound("mob.wither.shoot", bLoc); } catch {}
  } else {
    setEntityPropSafe(boss, "bs:attack_anim", 1);
    system.runTimeout(() => {
      if (boss.isValid() && !st.surrendering) setEntityPropSafe(boss, "bs:attack_anim", 0);
    }, 18);
  }

  if (atk.id === "crimson_echoes") {
    st.auraState = 3;
    st.auraStateEndTick = now + 26;
    setEntityPropSafe(boss, "bs:aura_state", 3);
    spawnRaktabijaEchoes(boss, dim, st, st.phase === 1 ? 2 : 3);
    try { dim.playSound("mob.evocation_illager.prepare_summon", bLoc); } catch {}
  } else if (atk.id === "raktabija_aura") {
    for (let i = 0; i < 14; i++) {
      const a = (Math.PI * 2 * i) / 14;
      spawnParticleSafe(dim, "minecraft:mobflame_single", {
        x: bLoc.x + Math.cos(a) * 3.8,
        y: bLoc.y + 0.9,
        z: bLoc.z + Math.sin(a) * 3.8,
      });
    }
    try {
      dim.playSound("mob.blaze.shoot", bLoc);
      const players = dim.getPlayers({ location: bLoc, maxDistance: 8 });
      for (const p of players) {
        const dx = p.location.x - bLoc.x;
        const dz = p.location.z - bLoc.z;
        const d = Math.max(0.25, Math.hypot(dx, dz));
        p.applyKnockback(dx / d, dz / d, 1.8, 0.35);
        p.applyDamage(Math.max(3, Math.round(CONFIG.raktabijaDmg * 0.85 * dmgScale)));
      }
    } catch {}
  } else if (atk.id === "blood_seed_tempest") {
    for (let i = 0; i < 16; i++) {
      const a = (Math.PI * 2 * i) / 16 + now * 0.1;
      spawnParticleSafe(dim, "minecraft:redstone_ore_dust_particle", {
        x: bLoc.x + Math.cos(a) * 5.2,
        y: bLoc.y + 1.15,
        z: bLoc.z + Math.sin(a) * 5.2,
      });
    }
    try {
      dim.playSound("mob.ghast.fireball", bLoc);
      const victims = dim.getPlayers({ location: bLoc, maxDistance: 6.2 });
      for (const p of victims) {
        p.applyDamage(Math.max(3, Math.round(CONFIG.raktabijaDmg * 0.95 * dmgScale)));
      }
    } catch {}
  } else if (atk.id === "aura_devour") {
    // Interruptible Echo Siphon channel
    st.auraState = 2;
    st.auraStateEndTick = now + 55;
    st.lastAuraTick = now;
    setEntityPropSafe(boss, "bs:aura_state", 2);
    st.aura = clampAura(st.aura + 20);
    try { dim.playSound("mob.warden.heartbeat", bLoc); } catch {}
    let echoes = [];
    try { echoes = dim.getEntities({ type: CONFIG.raktabijaEchoId, location: bLoc, maxDistance: 32 }); } catch {}
    for (const e of echoes) {
      spawnParticleSafe(dim, "minecraft:lava_particle", {
        x: (e.location.x + bLoc.x) * 0.5,
        y: (e.location.y + bLoc.y) * 0.5 + 1.4,
        z: (e.location.z + bLoc.z) * 0.5,
      });
    }
  } else if (atk.id === "crimson_rain") {
    // Staggered telegraphed waves — zero instant-kill
    for (let wave = 0; wave < 2; wave++) {
      const dropPos = { x: tLoc.x + (wave === 0 ? 0 : 1.5), y: tLoc.y, z: tLoc.z };
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8;
        spawnParticleSafe(dim, "minecraft:redstone_ore_dust_particle", {
          x: dropPos.x + Math.cos(a) * 2.1,
          y: dropPos.y + 0.25,
          z: dropPos.z + Math.sin(a) * 2.1,
        });
      }
      system.runTimeout(() => {
        if (!boss.isValid() || st.surrendering) return;
        spawnParticleSafe(dim, "minecraft:huge_explosion_emitter", {
          x: dropPos.x,
          y: dropPos.y + 0.8,
          z: dropPos.z,
        });
        try {
          dim.playSound("random.explode", dropPos);
          const hit = dim.getPlayers({ location: dropPos, maxDistance: 2.8 });
          for (const p of hit) {
            p.applyDamage(Math.max(4, Math.round(CONFIG.raktabijaDmg * 1.0 * dmgScale)));
          }
        } catch {}
      }, 22 + wave * 18);
    }
  } else if (atk.id === "caldera_rupture") {
    // Telegraphed floor hazard lines leading away from boss — dodgeable sideways!
    const dx = tLoc.x - bLoc.x;
    const dz = tLoc.z - bLoc.z;
    const d = Math.max(0.5, Math.hypot(dx, dz));
    const nx = dx / d;
    const nz = dz / d;
    for (let step = 1; step <= 6; step++) {
      const fx = bLoc.x + nx * step * 1.9;
      const fz = bLoc.z + nz * step * 1.9;
      spawnParticleSafe(dim, "minecraft:lava_particle", { x: fx, y: bLoc.y + 0.2, z: fz });
    }
    system.runTimeout(() => {
      if (!boss.isValid() || st.surrendering) return;
      try {
        dim.playSound("random.fizz", bLoc);
        const candidates = dim.getPlayers({ location: bLoc, maxDistance: 13 });
        for (const p of candidates) {
          const px = p.location.x - bLoc.x;
          const pz = p.location.z - bLoc.z;
          const along = px * nx + pz * nz;
          const perp = Math.abs(px * -nz + pz * nx);
          if (along >= 1.2 && along <= 12.2 && perp <= 1.8) {
            p.applyDamage(Math.max(4, Math.round(CONFIG.raktabijaDmg * 1.1 * dmgScale)));
          }
        }
      } catch {}
    }, 24);
  }
}

// Interruptible Aura Break mechanic: hitting Raktabija during Aura Harvest (1) or Echo Siphon (2)
world.afterEvents.entityHurt.subscribe((ev) => {
  const hurt = ev.hurtEntity;
  const attacker = ev.damageSource && ev.damageSource.damagingEntity;
  if (!hurt || hurt.typeId !== CONFIG.raktabijaId) return;
  if (!attacker || attacker.typeId !== "minecraft:player") return;
  const st = getRaktabijaState(hurt);
  if (st.surrendering) return;
  if (st.auraState === 1 || st.auraState === 2) {
    st.auraState = 5; // aura_break stagger!
    st.aura = clampAura(st.aura - 45);
    st.staggerUntilTick = system.currentTick + 45;
    st.auraStateEndTick = system.currentTick + 40;
    setEntityPropSafe(hurt, "bs:aura_state", 5);
    try {
      hurt.dimension.playSound("random.anvil_break", hurt.location);
      attacker.playSound("random.orb");
    } catch {}
    for (let i = 0; i < 12; i++) {
      const a = (Math.PI * 2 * i) / 12;
      spawnParticleSafe(hurt.dimension, "minecraft:endrod", {
        x: hurt.location.x + Math.cos(a) * 2.2,
        y: hurt.location.y + 2.0,
        z: hurt.location.z + Math.sin(a) * 2.2,
      });
    }
    const lang = getPlayerLang(attacker);
    attacker.onScreenDisplay.setActionBar(
      lang === "hi"
        ? "§e§lAURA BREAK! §r§fRaktabija ladkhadaya — ab Vardaan ruka hua hai!"
        : "§e§lAURA BREAK! §r§fRaktabija staggered — Vardaan halted!"
    );
    return;
  }

  // Raktabija's legendary Vardaan: when he bleeds and a drop hits the land, a Mini Raktabija spawns!
  const now = system.currentTick;
  const cdTicks = st.phase === 3 ? 28 : st.phase === 2 ? 38 : 50;
  if (now >= st.staggerUntilTick && now - (st.lastBloodDropTick || 0) >= cdTicks && ev.damage >= 1) {
    st.lastBloodDropTick = now;
    const bLoc = hurt.location;
    const angle = Math.random() * Math.PI * 2;
    const dist = 2.6 + Math.random() * 1.6;
    const landPos = {
      x: bLoc.x + Math.cos(angle) * dist,
      y: bLoc.y,
      z: bLoc.z + Math.sin(angle) * dist,
    };
    const woundLoc = { x: bLoc.x, y: bLoc.y + 1.85, z: bLoc.z };
    spawnBloodDropMiniRaktabija(hurt, hurt.dimension, st, woundLoc, landPos, attacker);
  }
});

// Boss 02: Raktabija 3-phase Aura-Farming & mandatory alive surrender monitor (every 20 ticks)
system.runInterval(() => {
  const now = system.currentTick;
  const activeDims = getActiveDimensions();
  if (activeDims.length === 0) {
    if (RAKTABIJA_STATE.size > 0) RAKTABIJA_STATE.clear();
    return;
  }
  const seenRaktabijaIds = new Set();
  for (const dim of activeDims) {
    let bosses = [];
    try { bosses = dim.getEntities({ type: CONFIG.raktabijaId }); } catch { continue; }
    for (const boss of bosses) {
      if (!boss.isValid() || boss.hasTag("bs_qa_preview")) continue;
      seenRaktabijaIds.add(boss.id);
      const st = getRaktabijaState(boss);
      if (st.surrendering) continue;

      const hpComp = boss.getComponent("minecraft:health");
      if (!hpComp) continue;
      const curHp = hpComp.currentValue;
      const maxHp = Math.max(1, hpComp.effectiveMax || CONFIG.raktabijaMaxHp);
      const ratio = curHp / maxHp;

      let nearby = [];
      try { nearby = dim.getPlayers({ location: boss.location, maxDistance: 46 }); } catch {}

      if (curHp <= CONFIG.raktabijaSurrenderFloor) {
        beginRaktabijaSurrender(boss, dim, nearby);
        continue;
      }

      const nextPhase = ratio <= 0.35 ? 3 : ratio <= 0.7 ? 2 : 1;
      if (nextPhase !== st.phase) {
        st.phase = nextPhase;
        setEntityPropSafe(boss, "bs:phase", nextPhase);
        try { dim.playSound("mob.wither.spawn", boss.location); } catch {}
      }

      if (!st.midgamePlayed && ratio <= 0.5) {
        st.midgamePlayed = true;
        RAKTABIJA_DIALOGUES.midgame.forEach((line, idx) => {
          system.runTimeout(() => {
            for (const p of nearby) {
              speakRaktabijaLine(p, line, p.name);
            }
          }, idx * 45);
        });
      }

      // Reset transient aura animation state cleanly
      if (st.auraState !== 0 && now >= st.auraStateEndTick) {
        st.auraState = 0;
        setEntityPropSafe(boss, "bs:aura_state", 0);
      }

      if (nearby.length === 0) continue;
      st.targetIdx = ((st.targetIdx || 0) + 1) % nearby.length;
      const target = nearby[st.targetIdx];

      // Show live capped Aura Meter readout on nearby players' action bars
      if (now % 40 === 0) {
        const lang = getPlayerLang(target);
        const stateTag =
          st.auraState === 1
            ? lang === "hi" ? " §e[Aura Harvest — HIT to break!]" : " §e[Aura Harvest — HIT to break!]"
            : st.auraState === 2
              ? lang === "hi" ? " §e[Echo Siphon — HIT to break!]" : " §e[Echo Siphon — HIT to break!]"
              : st.auraState === 5
                ? lang === "hi" ? " §a[AURA BREAK!]" : " §a[AURA BROKEN!]"
                : "";
        try {
          target.onScreenDisplay.setActionBar(
            \`§c§lRaktabija §r§7Aura: §c\${st.aura}/\${CONFIG.raktabijaAuraCap}\${stateTag}\`
          );
        } catch {}
      }

      // Skip attacks during Aura Break stagger window
      if (now < st.staggerUntilTick) continue;

      // Periodic Aura Harvest channel (fills capped Aura Meter; interruptible!)
      if (st.auraState === 0 && st.aura < 75 && now - st.lastAuraTick >= 220) {
        st.auraState = 1;
        st.auraStateEndTick = now + 55;
        st.lastAuraTick = now;
        st.aura = clampAura(st.aura + 28);
        setEntityPropSafe(boss, "bs:aura_state", 1);
        for (let i = 0; i < 8; i++) {
          const a = (Math.PI * 2 * i) / 8;
          spawnParticleSafe(dim, "minecraft:redstone_ore_dust_particle", {
            x: boss.location.x + Math.cos(a) * 3.0,
            y: boss.location.y + 1.8,
            z: boss.location.z + Math.sin(a) * 3.0,
          });
        }
        try { dim.playSound("beacon.power", boss.location); } catch {}
        continue;
      }

      const dist = Math.hypot(
        target.location.x - boss.location.x,
        target.location.z - boss.location.z
      );
      for (const atk of RAKTABIJA_ATTACKS) {
        if (atk.phaseUnlock > st.phase) continue;
        if (dist > atk.range + 2) continue;
        const readyAt = (st.lastAttackTick[atk.id] || 0) + atk.cooldownTicks;
        if (now >= readyAt) {
          executeRaktabijaAttack(boss, dim, target, atk, st, now);
          break;
        }
      }

      // Passive crimson aura orbit during combat
      spawnParticleSafe(dim, "minecraft:redstone_ore_dust_particle", {
        x: boss.location.x + Math.cos(now * 0.3) * 2.6,
        y: boss.location.y + 1.6 + (st.phase - 1) * 0.35,
        z: boss.location.z + Math.sin(now * 0.3) * 2.6,
      });
    }
  }
  pruneBossStateMap(RAKTABIJA_STATE, seenRaktabijaIds);
}, 20);

// === BOSS 03: MAHADEV (THE ASCETIC LORD) — SHAIVA DUNGEON ===
// Polite, calm, dignified divine guardian. 8 telegraphed attacks across 3 phases,
// Crescent Moon Guard stance counter-break, respectful EN/HI dialogues (incl. final_phase,
// blessing & Vishnu/unknown-danger foreshadowing), Mahavira Sword + Shaiva Trishul Seal
// granted ONCE, Rank IV Mahadev Aura, and peaceful non-lethal departure in divine light.
function getMahadevState(entity) {
  let st = MAHADEV_STATE.get(entity.id);
  if (!st) {
    st = {
      phase: 1,
      actionState: 0,
      actionEndTick: 0,
      guarding: false,
      guardEndTick: 0,
      midgamePlayed: false,
      finalPhasePlayed: false,
      blessing: false,
      departing: false,
      rewardGranted: false,
      staggerUntilTick: 0,
      lastAttackTick: {},
      portalCenter: null,
      primaryPlayerName: "Warrior",
    };
    MAHADEV_STATE.set(entity.id, st);
  }
  return st;
}

function speakMahadevLine(player, line, speakerName) {
  speakLineToPlayer(player, line, speakerName, "Mahadev", "Mahadev", "§b");
}

function spawnDivineLightRing(dim, center, calmOnly) {
  const pts = 18;
  for (let i = 0; i < pts; i++) {
    const a = (Math.PI * 2 * i) / pts;
    spawnParticleSafe(
      dim,
      calmOnly ? "minecraft:enchanting_table_particle" : "minecraft:blue_flame_particle",
      {
        x: center.x + Math.cos(a) * 2.2,
        y: center.y + 1.85 + Math.sin(a) * 2.1,
        z: center.z + Math.sin(a) * 0.45,
      }
    );
  }
  spawnParticleSafe(dim, "minecraft:wax_on", {
    x: center.x,
    y: center.y + 2.2,
    z: center.z,
  });
}

function spawnMahadevIfNeeded(dim, loc, triggeringPlayer) {
  try {
    const existing = dim.getEntities({
      type: CONFIG.mahadevId,
      location: loc,
      maxDistance: 52,
    });
    if (existing.length > 0) return existing[0];
  } catch {}
  try {
    const boss = dim.spawnEntity(CONFIG.mahadevId, loc);
    const st = getMahadevState(boss);
    st.primaryPlayerName = (triggeringPlayer && triggeringPlayer.name) || "Warrior";
    st.actionState = 1; // greeting stance
    st.actionEndTick = system.currentTick + 55;
    setEntityPropSafe(boss, "bs:phase", 1);
    setEntityPropSafe(boss, "bs:action_state", 1);
    setEntityPropSafe(boss, "bs:guarding", false);
    setEntityPropSafe(boss, "bs:blessing", false);
    setEntityPropSafe(boss, "bs:attack_anim", 0);

    let players = [];
    try { players = dim.getPlayers({ location: loc, maxDistance: 48 }); } catch {}
    if (triggeringPlayer && !players.some((p) => p.id === triggeringPlayer.id)) {
      players.push(triggeringPlayer);
    }
    try { dim.playSound("beacon.activate", loc); } catch {}
    for (const p of players) {
      try { p.playSound(CONFIG.mahadevVoiceParikshaEvent); } catch {}
    }
    for (let i = 0; i < 16; i++) {
      const a = (Math.PI * 2 * i) / 16;
      spawnParticleSafe(dim, "minecraft:blue_flame_particle", {
        x: loc.x + Math.cos(a) * 3.0,
        y: loc.y + 1.3,
        z: loc.z + Math.sin(a) * 3.0,
      });
    }
    MAHADEV_DIALOGUES.start.forEach((line, idx) => {
      system.runTimeout(() => {
        for (const p of players) {
          speakMahadevLine(p, line, p.name);
        }
      }, idx * 55);
    });
    return boss;
  } catch {
    return null;
  }
}

function awardShaivaRewardsOnce(player) {
  try {
    const alreadyCleared = player.getDynamicProperty("bs_boss_shaiva_cleared");
    const upgrades = getClaimedUpgrades(player);
    if (alreadyCleared === true || upgrades.includes("shaiva")) return;
    player.setDynamicProperty("bs_boss_shaiva_cleared", true);
    const chakras = getUnlockedChakras(player);
    if (!upgrades.includes("ancient")) upgrades.push("ancient");
    if (!upgrades.includes("asura")) upgrades.push("asura");
    upgrades.push("shaiva");
    const saved = saveProgress(player, chakras, upgrades);
    player.runCommandAsync(\`give @s \${CONFIG.mahaviraSwordId}\`).catch(() => {});
    player.runCommandAsync(\`give @s \${CONFIG.shaivaUpgradeId}\`).catch(() => {});
    const lang = getPlayerLang(player);
    showAuraBanner(
      player,
      lang === "hi" ? "§b§lMAHADEV AURA — RANK IV" : "§b§lMAHADEV AURA — RANK IV",
      lang === "hi"
        ? "§fMahavira Sword aur Shaiva Seal prapt · Vaishnava Dungeon khula!"
        : "§fMahavira Sword & Trishul Seal Earned · Vaishnava Dungeon Unlocked!"
    );
    player.sendMessage(
      lang === "hi"
        ? \`§b§l[Mahadev ka Aashirvaad] §r§eMahavira Sword§f aur §bShaiva Trishul Seal§f prapt hui! Sabhi 7 Chakra +110% shakti, -40% cooldown, Speed II, Resistance II. Aura \${saved.auraLevel}/100. Agla dwar: §6/function bs_chakra/enter_vaishnava\`
        : \`§b§l[Mahadev's Blessing] §r§eMahavira Sword§f and §bShaiva Trishul Seal§f earned! All 7 Chakras boosted (+110% power, -40% cooldown, Speed II, Resistance II). Aura \${saved.auraLevel}/100. Next gate unlocked: §6/function bs_chakra/enter_vaishnava\`
    );
    try {
      player.playSound("ui.toast.challenge_complete");
      player.playSound("beacon.activate");
    } catch {}
  } catch {}
}

function beginMahadevBlessing(boss, dim, nearbyPlayers) {
  const st = getMahadevState(boss);
  if (st.blessing) return;
  st.blessing = true;
  st.guarding = false;
  st.actionState = 6;

  // Step 1-3: End combat, calm flames, lower Trishul peacefully (no death, no corpse, no kill command)
  try { boss.triggerEvent("bs:enter_blessing"); } catch {}
  setEntityPropSafe(boss, "bs:blessing", true);
  setEntityPropSafe(boss, "bs:guarding", false);
  setEntityPropSafe(boss, "bs:action_state", 6);
  setEntityPropSafe(boss, "bs:attack_anim", 0);
  try {
    const hpComp = boss.getComponent("minecraft:health");
    if (hpComp) hpComp.setCurrentValue(Math.max(CONFIG.mahadevSurrenderFloor, 12));
  } catch {}

  const heroName = (nearbyPlayers[0] && nearbyPlayers[0].name) || st.primaryPlayerName || "Warrior";
  st.primaryPlayerName = heroName;

  for (let i = 0; i < 16; i++) {
    const a = (Math.PI * 2 * i) / 16;
    spawnParticleSafe(dim, i % 2 === 0 ? "minecraft:blue_flame_particle" : "minecraft:wax_on", {
      x: boss.location.x + Math.cos(a) * 2.5,
      y: boss.location.y + 1.5,
      z: boss.location.z + Math.sin(a) * 2.5,
    });
  }
  try { dim.playSound("block.bell.hit", boss.location); } catch {}

  // Step 4-7: Respectful Blessing → Vishnu & unknown greater danger Foreshadowing (do NOT spoil shadow identity)
  const seq = [...MAHADEV_DIALOGUES.blessing, ...MAHADEV_DIALOGUES.foreshadowing];
  seq.forEach((line, idx) => {
    system.runTimeout(() => {
      for (const p of nearbyPlayers) {
        speakMahadevLine(p, line, p.name || heroName);
      }
    }, idx * 50);
  });

  const departStartTick = seq.length * 50 + 25;
  system.runTimeout(() => {
    if (!boss.isValid()) return;
    st.departing = true;
    st.portalCenter = {
      x: boss.location.x,
      y: boss.location.y,
      z: boss.location.z + 8,
    };
    spawnDivineLightRing(dim, st.portalCenter, false);
    try { dim.playSound("portal.travel", st.portalCenter); } catch {}
  }, departStartTick);

  for (let step = 1; step <= 4; step++) {
    system.runTimeout(() => {
      if (!boss.isValid() || !st.portalCenter) return;
      spawnDivineLightRing(dim, st.portalCenter, true);
      try {
        boss.teleport({
          x: boss.location.x + (st.portalCenter.x - boss.location.x) * 0.35,
          y: boss.location.y,
          z: boss.location.z + (st.portalCenter.z - boss.location.z) * 0.35,
        });
      } catch {}
    }, departStartTick + step * 20);
  }

  // Step 8: Grant Mahavira Sword + Shaiva Trishul Seal ONCE, place boss loot chest, depart in divine light
  system.runTimeout(() => {
    if (!st.rewardGranted) {
      st.rewardGranted = true;
      const chestLoc = st.portalCenter
        ? { x: Math.floor(st.portalCenter.x), y: Math.floor(st.portalCenter.y), z: Math.floor(st.portalCenter.z) }
        : boss.isValid()
          ? { x: Math.floor(boss.location.x), y: Math.floor(boss.location.y), z: Math.floor(boss.location.z) }
          : null;
      if (chestLoc) {
        try {
          const lootCmd = \`loot replace block \${chestLoc.x} \${chestLoc.y} \${chestLoc.z} slot.container 0 loot "\${CONFIG.bossLootTable.replace(/\\.json$/, "")}"\`;
          dim.runCommandAsync(\`setblock \${chestLoc.x} \${chestLoc.y} \${chestLoc.z} chest\`)
            .then(() => dim.runCommandAsync(lootCmd))
            .catch(() => {});
        } catch {}
      }
      let recipients = nearbyPlayers;
      try {
        const live = dim.getPlayers({ location: chestLoc, maxDistance: 58 });
        if (live.length > 0) recipients = live;
      } catch {}
      for (const p of recipients) {
        awardShaivaRewardsOnce(p);
      }
    }
    MAHADEV_STATE.delete(boss.id);
    try {
      if (boss.isValid()) boss.remove();
    } catch {}
  }, departStartTick + 100);
}

function executeMahadevAttack(boss, dim, target, atk, st, now) {
  st.lastAttackTick[atk.id] = now;
  const bLoc = boss.location;
  const tLoc = target.location;
  const dx = tLoc.x - bLoc.x;
  const dz = tLoc.z - bLoc.z;
  const dist = Math.max(0.5, Math.hypot(dx, dz));
  const nx = dx / dist;
  const nz = dz / dist;

  if (atk.id === "trishul_strike") {
    // 3 razor-neat parallel Trident lanes with traveling blue-flame crests & clean dodge gaps
    st.actionState = 2;
    st.actionEndTick = now + 30;
    setEntityPropSafe(boss, "bs:action_state", 2);
    setEntityPropSafe(boss, "bs:attack_anim", 2); // charge windup first
    for (let lane = -1; lane <= 1; lane++) {
      const px = -nz * lane * 2.2;
      const pz = nx * lane * 2.2;
      for (let step = 1; step <= 6; step++) {
        spawnParticleSafe(dim, "minecraft:enchanting_table_particle", {
          x: bLoc.x + nx * step * 1.9 + px,
          y: bLoc.y + 0.35,
          z: bLoc.z + nz * step * 1.9 + pz,
        });
      }
    }
    try { dim.playSound("item.trident.thunder", bLoc); } catch {}
    system.runTimeout(() => {
      if (!boss.isValid() || st.blessing) return;
      setEntityPropSafe(boss, "bs:attack_anim", 1); // crisp forward Trishul strike!
      for (let step = 1; step <= 6; step++) {
        system.runTimeout(() => {
          if (!boss.isValid() || st.blessing) return;
          for (let lane = -1; lane <= 1; lane++) {
            const px = -nz * lane * 2.2;
            const pz = nx * lane * 2.2;
            const wx = bLoc.x + nx * step * 1.9 + px;
            const wz = bLoc.z + nz * step * 1.9 + pz;
            spawnParticleSafe(dim, "minecraft:blue_flame_particle", { x: wx, y: bLoc.y + 0.55, z: wz });
            spawnParticleSafe(dim, "minecraft:blue_flame_particle", { x: wx, y: bLoc.y + 1.25, z: wz });
          }
        }, (step - 1) * 2);
      }
      try {
        const candidates = dim.getPlayers({ location: bLoc, maxDistance: 13 });
        for (const p of candidates) {
          const px = p.location.x - bLoc.x;
          const pz = p.location.z - bLoc.z;
          const along = px * nx + pz * nz;
          const perp = Math.abs(px * -nz + pz * nx);
          const inLane = Math.abs(perp) <= 0.9 || Math.abs(perp - 2.2) <= 0.9;
          if (along >= 1.2 && along <= 12.2 && inLane) {
            p.applyDamage(Math.max(4, Math.round(CONFIG.mahadevDmg * 0.9)));
          }
        }
      } catch {}
      system.runTimeout(() => {
        if (boss.isValid() && !st.blessing) setEntityPropSafe(boss, "bs:attack_anim", 0);
      }, 14);
    }, 16);
  } else if (atk.id === "mahakaal_aura") {
    // Smooth expanding concentric sacred Mandala ring (2.2 -> 4.8 -> 7.4)
    try { dim.playSound("block.bell.hit", bLoc); } catch {}
    const radii = [2.2, 4.8, 7.4];
    radii.forEach((r, ri) => {
      system.runTimeout(() => {
        if (!boss.isValid() || st.blessing) return;
        const pts = 18 + ri * 4;
        for (let i = 0; i < pts; i++) {
          const a = (Math.PI * 2 * i) / pts;
          spawnParticleSafe(dim, ri === 0 ? "minecraft:wax_on" : "minecraft:blue_flame_particle", {
            x: bLoc.x + Math.cos(a) * r,
            y: bLoc.y + 0.45,
            z: bLoc.z + Math.sin(a) * r,
          });
        }
        if (ri === radii.length - 1) {
          try {
            const near = dim.getPlayers({ location: bLoc, maxDistance: 7.8 });
            for (const p of near) {
              p.addEffect("slowness", 50, { amplifier: 0 });
              p.applyDamage(Math.max(3, Math.round(CONFIG.mahadevDmg * 0.75)));
            }
          } catch {}
        }
      }, ri * 6);
    });
  } else if (atk.id === "neelkanth_wave") {
    // Graceful sweeping curved crescent wave traveling smoothly forward across 5 steps
    setEntityPropSafe(boss, "bs:attack_anim", 1);
    try { dim.playSound("mob.warden.sonic_boom", bLoc); } catch {}
    for (let step = 0; step < 5; step++) {
      const distOut = 2.4 + step * 2.0;
      system.runTimeout(() => {
        if (!boss.isValid() || st.blessing) return;
        for (let s = -3; s <= 3; s++) {
          const curve = (s * s) * 0.14;
          const wx = bLoc.x + nx * (distOut - curve) + -nz * s * 0.85;
          const wz = bLoc.z + nz * (distOut - curve) + nx * s * 0.85;
          spawnParticleSafe(dim, "minecraft:blue_flame_particle", { x: wx, y: bLoc.y + 0.65, z: wz });
          if (Math.abs(s) <= 2) {
            spawnParticleSafe(dim, "minecraft:blue_flame_particle", { x: wx, y: bLoc.y + 1.4, z: wz });
          }
        }
      }, 6 + step * 3);
    }
    system.runTimeout(() => {
      if (!boss.isValid() || st.blessing) return;
      try {
        const candidates = dim.getPlayers({ location: bLoc, maxDistance: 12 });
        for (const p of candidates) {
          const px = p.location.x - bLoc.x;
          const pz = p.location.z - bLoc.z;
          const along = px * nx + pz * nz;
          const perp = Math.abs(px * -nz + pz * nx);
          if (along >= 1.5 && along <= 10.8 && perp <= 2.5) {
            p.applyDamage(Math.max(4, Math.round(CONFIG.mahadevDmg * 0.95)));
          }
        }
      } catch {}
      setEntityPropSafe(boss, "bs:attack_anim", 0);
    }, 20);
  } else if (atk.id === "rudra_tandav") {
    // Neat 3-beat twin-spiral lotus vortex orbiting around Mahadev
    st.actionState = 3;
    st.actionEndTick = now + 54;
    setEntityPropSafe(boss, "bs:action_state", 3);
    try { dim.playSound("ambient.weather.thunder", bLoc); } catch {}
    for (let beat = 0; beat < 3; beat++) {
      system.runTimeout(() => {
        if (!boss.isValid() || st.blessing) return;
        const r = 3.6 + beat * 0.7;
        for (let i = 0; i < 14; i++) {
          const a = (Math.PI * 2 * i) / 14 + beat * 0.55;
          const waveY = 0.7 + Math.sin(a * 3) * 0.5 + beat * 0.25;
          spawnParticleSafe(dim, i % 3 === 0 ? "minecraft:wax_on" : "minecraft:blue_flame_particle", {
            x: boss.location.x + Math.cos(a) * r,
            y: boss.location.y + waveY,
            z: boss.location.z + Math.sin(a) * r,
          });
        }
        try {
          dim.playSound("block.bell.hit", boss.location);
          const near = dim.getPlayers({ location: boss.location, maxDistance: r + 1.2 });
          for (const p of near) {
            p.applyDamage(Math.max(3, Math.round(CONFIG.mahadevDmg * 0.65)));
          }
        } catch {}
      }, 14 + beat * 16);
    }
  } else if (atk.id === "trishul_rain") {
    // Clean circular cyan ground sigils followed by falling vertical spectral Trishul pillars!
    for (let wave = 0; wave < 2; wave++) {
      const strikePos = { x: tLoc.x + (wave === 0 ? -1.6 : 2.1), y: tLoc.y, z: tLoc.z };
      for (let i = 0; i < 12; i++) {
        const a = (Math.PI * 2 * i) / 12;
        spawnParticleSafe(dim, "minecraft:enchanting_table_particle", {
          x: strikePos.x + Math.cos(a) * 1.9,
          y: strikePos.y + 0.25,
          z: strikePos.z + Math.sin(a) * 1.9,
        });
      }
      // Vertical descending cyan spear streak
      for (let drop = 0; drop < 4; drop++) {
        system.runTimeout(() => {
          if (!boss.isValid() || st.blessing) return;
          const dy = 7.6 - drop * 2.1;
          spawnParticleSafe(dim, "minecraft:blue_flame_particle", {
            x: strikePos.x,
            y: strikePos.y + dy,
            z: strikePos.z,
          });
        }, 12 + wave * 18 + drop * 2);
      }
      system.runTimeout(() => {
        if (!boss.isValid() || st.blessing) return;
        for (let i = 0; i < 10; i++) {
          const a = (Math.PI * 2 * i) / 10;
          spawnParticleSafe(dim, "minecraft:blue_flame_particle", {
            x: strikePos.x + Math.cos(a) * 1.5,
            y: strikePos.y + 0.45,
            z: strikePos.z + Math.sin(a) * 1.5,
          });
        }
        try {
          dim.playSound("item.trident.hit_ground", strikePos);
          const near = dim.getPlayers({ location: strikePos, maxDistance: 2.4 });
          for (const p of near) {
            p.applyDamage(Math.max(4, Math.round(CONFIG.mahadevDmg * 0.85)));
          }
        } catch {}
      }, 22 + wave * 18);
    }
  } else if (atk.id === "crescent_moon_guard") {
    // Graceful curved upright Crescent Moon shield arc framing Mahadev
    st.guarding = true;
    st.guardEndTick = now + 80;
    st.actionState = 4;
    st.actionEndTick = now + 80;
    try { boss.triggerEvent("bs:guard_active"); } catch {}
    setEntityPropSafe(boss, "bs:guarding", true);
    setEntityPropSafe(boss, "bs:action_state", 4);
    for (let i = -5; i <= 5; i++) {
      const a = (i / 5) * 1.1;
      spawnParticleSafe(dim, i % 2 === 0 ? "minecraft:wax_on" : "minecraft:blue_flame_particle", {
        x: bLoc.x + nx * 1.6 + -nz * Math.sin(a) * 2.1,
        y: bLoc.y + 2.0 + Math.cos(a) * 1.1,
        z: bLoc.z + nz * 1.6 + nx * Math.sin(a) * 2.1,
      });
    }
    try { dim.playSound("beacon.power", bLoc); } catch {}
  } else if (atk.id === "shiva_tandav") {
    // Dual sequential cosmic rings with exact safe-gap donut hitboxes!
    st.actionState = 5;
    st.actionEndTick = now + 68;
    setEntityPropSafe(boss, "bs:action_state", 5);
    try { dim.playSound("ambient.weather.thunder", bLoc); } catch {}
    const bands = [
      { r: 3.4, min: 1.0, max: 4.4, delay: 22 },
      { r: 6.8, min: 5.0, max: 8.2, delay: 44 },
    ];
    for (const band of bands) {
      for (let i = 0; i < 20; i++) {
        const a = (Math.PI * 2 * i) / 20;
        spawnParticleSafe(dim, "minecraft:enchanting_table_particle", {
          x: bLoc.x + Math.cos(a) * band.r,
          y: bLoc.y + 0.35,
          z: bLoc.z + Math.sin(a) * band.r,
        });
      }
      system.runTimeout(() => {
        if (!boss.isValid() || st.blessing) return;
        for (let i = 0; i < 20; i++) {
          const a = (Math.PI * 2 * i) / 20;
          spawnParticleSafe(dim, "minecraft:blue_flame_particle", {
            x: bLoc.x + Math.cos(a) * band.r,
            y: bLoc.y + 0.85,
            z: bLoc.z + Math.sin(a) * band.r,
          });
        }
        try {
          dim.playSound("item.trident.thunder", bLoc);
          const near = dim.getPlayers({ location: bLoc, maxDistance: band.max + 0.4 });
          for (const p of near) {
            const d = Math.hypot(p.location.x - bLoc.x, p.location.z - bLoc.z);
            if (d >= band.min && d <= band.max) {
              p.applyDamage(Math.max(5, Math.round(CONFIG.mahadevDmg * 1.05)));
            }
          }
        } catch {}
      }, band.delay);
    }
  } else if (atk.id === "third_eye_judgment") {
    // Focused Third-Eye beam firing smoothly from Mahadev's brow down a clean marked line!
    st.actionState = 5;
    st.actionEndTick = now + 46;
    setEntityPropSafe(boss, "bs:action_state", 5);
    setEntityPropSafe(boss, "bs:attack_anim", 2);
    for (let step = 1; step <= 10; step++) {
      const t = step / 10;
      spawnParticleSafe(dim, "minecraft:enchanting_table_particle", {
        x: bLoc.x + nx * step * 1.5,
        y: bLoc.y + 3.2 - t * 2.0,
        z: bLoc.z + nz * step * 1.5,
      });
    }
    try { dim.playSound("beacon.activate", bLoc); } catch {}
    system.runTimeout(() => {
      if (!boss.isValid() || st.blessing) return;
      for (let step = 1; step <= 10; step++) {
        const t = step / 10;
        const bx = bLoc.x + nx * step * 1.5;
        const by = bLoc.y + 3.2 - t * 2.0;
        const bz = bLoc.z + nz * step * 1.5;
        spawnParticleSafe(dim, step % 2 === 0 ? "minecraft:wax_on" : "minecraft:blue_flame_particle", {
          x: bx,
          y: by,
          z: bz,
        });
      }
      try {
        dim.playSound("item.trident.thunder", bLoc);
        const candidates = dim.getPlayers({ location: bLoc, maxDistance: 16 });
        for (const p of candidates) {
          const px = p.location.x - bLoc.x;
          const pz = p.location.z - bLoc.z;
          const along = px * nx + pz * nz;
          const perp = Math.abs(px * -nz + pz * nx);
          if (along >= 1.2 && along <= 15.2 && perp <= 1.7) {
            p.applyDamage(Math.max(6, Math.round(CONFIG.mahadevDmg * 1.2)));
          }
        }
      } catch {}
      setEntityPropSafe(boss, "bs:attack_anim", 0);
    }, 28);
  }
}

// Timed counter-break for Mahadev's Crescent Moon Guard stance
world.afterEvents.entityHurt.subscribe((ev) => {
  const hurt = ev.hurtEntity;
  const attacker = ev.damageSource && ev.damageSource.damagingEntity;
  if (!hurt || hurt.typeId !== CONFIG.mahadevId) return;
  if (!attacker || attacker.typeId !== "minecraft:player") return;
  const st = getMahadevState(hurt);
  if (st.blessing || !st.guarding) return;
  // Note: guard stance applies 0.45x damage_multiplier, so post-reduction 3+ corresponds to ~7+ raw hit (diamond sword+)
  if (ev.damage >= 3) {
    st.guarding = false;
    st.actionState = 0;
    st.staggerUntilTick = system.currentTick + 36;
    try { hurt.triggerEvent("bs:guard_off"); } catch {}
    setEntityPropSafe(hurt, "bs:guarding", false);
    setEntityPropSafe(hurt, "bs:attack_anim", 3);
    system.runTimeout(() => {
      if (hurt.isValid() && !st.blessing) {
        setEntityPropSafe(hurt, "bs:attack_anim", 0);
      }
    }, 36);
    try {
      hurt.dimension.playSound("block.bell.hit", hurt.location);
      attacker.playSound("random.orb");
    } catch {}
    const lang = getPlayerLang(attacker);
    attacker.onScreenDisplay.setActionBar(
      lang === "hi"
        ? "§b§lGUARD BREAK! §r§fSateek prahar se mauka mila!"
        : "§b§lGUARD BROKEN! §r§fClean timing — strike now!"
    );
  }
});

// Boss 03: Mahadev 3-phase sacred trial & non-lethal blessing monitor (every 20 ticks)
system.runInterval(() => {
  const now = system.currentTick;
  const activeDims = getActiveDimensions();
  if (activeDims.length === 0) {
    if (MAHADEV_STATE.size > 0) MAHADEV_STATE.clear();
    return;
  }
  const seenMahadevIds = new Set();
  for (const dim of activeDims) {
    let bosses = [];
    try { bosses = dim.getEntities({ type: CONFIG.mahadevId }); } catch { continue; }
    for (const boss of bosses) {
      if (!boss.isValid() || boss.hasTag("bs_qa_preview")) continue;
      seenMahadevIds.add(boss.id);
      const st = getMahadevState(boss);
      if (st.blessing) continue;

      const hpComp = boss.getComponent("minecraft:health");
      if (!hpComp) continue;
      const curHp = hpComp.currentValue;
      const maxHp = Math.max(1, hpComp.effectiveMax || CONFIG.mahadevMaxHp);
      const ratio = curHp / maxHp;

      let nearby = [];
      try { nearby = dim.getPlayers({ location: boss.location, maxDistance: 48 }); } catch {}

      if (curHp <= CONFIG.mahadevSurrenderFloor) {
        beginMahadevBlessing(boss, dim, nearby);
        continue;
      }

      const nextPhase = ratio <= 0.35 ? 3 : ratio <= 0.7 ? 2 : 1;
      if (nextPhase !== st.phase) {
        st.phase = nextPhase;
        setEntityPropSafe(boss, "bs:phase", nextPhase);
        try { dim.playSound("beacon.activate", boss.location); } catch {}
      }

      if (!st.midgamePlayed && ratio <= 0.5) {
        st.midgamePlayed = true;
        MAHADEV_DIALOGUES.midgame.forEach((line, idx) => {
          system.runTimeout(() => {
            for (const p of nearby) {
              speakMahadevLine(p, line, p.name);
            }
          }, idx * 48);
        });
      }

      if (!st.finalPhasePlayed && ratio <= 0.35) {
        st.finalPhasePlayed = true;
        MAHADEV_DIALOGUES.final_phase.forEach((line, idx) => {
          system.runTimeout(() => {
            for (const p of nearby) {
              speakMahadevLine(p, line, p.name);
            }
          }, idx * 48);
        });
      }

      if (st.guarding && now >= st.guardEndTick) {
        st.guarding = false;
        try { boss.triggerEvent("bs:guard_off"); } catch {}
        setEntityPropSafe(boss, "bs:guarding", false);
      }

      if (st.actionState !== 0 && now >= st.actionEndTick) {
        st.actionState = 0;
        setEntityPropSafe(boss, "bs:action_state", 0);
      }

      if (nearby.length === 0 || now < st.staggerUntilTick) continue;
      st.targetIdx = ((st.targetIdx || 0) + 1) % nearby.length;
      const target = nearby[st.targetIdx];
      const dist = Math.hypot(
        target.location.x - boss.location.x,
        target.location.z - boss.location.z
      );

      for (const atk of MAHADEV_ATTACKS) {
        if (atk.phaseUnlock > st.phase) continue;
        if (dist > atk.range + 2) continue;
        const readyAt = (st.lastAttackTick[atk.id] || 0) + atk.cooldownTicks;
        if (now >= readyAt) {
          executeMahadevAttack(boss, dim, target, atk, st, now);
          break;
        }
      }

      // Calm divine blue flame orbit
      spawnParticleSafe(dim, "minecraft:blue_flame_particle", {
        x: boss.location.x + Math.cos(now * 0.25) * 2.5,
        y: boss.location.y + 1.5 + (st.phase - 1) * 0.35,
        z: boss.location.z + Math.sin(now * 0.25) * 2.5,
      });
    }
  }
  pruneBossStateMap(MAHADEV_STATE, seenMahadevIds);
}, 20);

// === FINAL BOSS 04: LORD VISHNU (THE ETERNAL PRESERVER) — VAISHNAVA DUNGEON ===
// Includes real Hindi MP3/OGG voice lines triggered when the player starts getting defeated,
// 8 neat geometric divine attacks across 3 phases, non-lethal Vishvarupa Darshan reveal,
// Vaishnava Seal (Rank V) + Suryaputra Armour once-only reward, teleport near saved spawn,
// and persistent 48,000-tick (2 Minecraft days) rest quest!
function getVishnuState(entity) {
  let st = VISHNU_STATE.get(entity.id);
  if (!st) {
    st = {
      phase: 1,
      actionState: 0,
      actionEndTick: 0,
      vishvarupaPlayed: false,
      midgamePlayed: false,
      blessing: false,
      departing: false,
      rewardGranted: false,
      lastAttackTick: {},
      lastVoiceLongTick: -9999,
      lastVoiceShortTick: -9999,
      targetIdx: 0,
      primaryPlayerName: "Warrior",
    };
    VISHNU_STATE.set(entity.id, st);
  }
  return st;
}

function speakVishnuLine(player, line, speakerName) {
  speakLineToPlayer(player, line, speakerName, "Lord Vishnu", "Lord Vishnu", "§6");
}

function spawnVishnuIfNeeded(dim, loc, triggeringPlayer) {
  try {
    const existing = dim.getEntities({
      type: CONFIG.vishnuId,
      location: loc,
      maxDistance: 56,
    });
    if (existing.length > 0) return existing[0];
  } catch {}
  try {
    const boss = dim.spawnEntity(CONFIG.vishnuId, loc);
    const st = getVishnuState(boss);
    st.primaryPlayerName = (triggeringPlayer && triggeringPlayer.name) || "Warrior";
    st.actionState = 1;
    st.actionEndTick = system.currentTick + 55;
    setEntityPropSafe(boss, "bs:phase", 1);
    setEntityPropSafe(boss, "bs:action_state", 1);
    setEntityPropSafe(boss, "bs:vishvarupa", false);
    setEntityPropSafe(boss, "bs:blessing", false);
    setEntityPropSafe(boss, "bs:attack_anim", 0);

    let players = [];
    try { players = dim.getPlayers({ location: loc, maxDistance: 52 }); } catch {}
    if (triggeringPlayer && !players.some((p) => p.id === triggeringPlayer.id)) {
      players.push(triggeringPlayer);
    }
    try { dim.playSound("beacon.activate", loc); } catch {}
    for (let i = 0; i < 20; i++) {
      const a = (Math.PI * 2 * i) / 20;
      spawnParticleSafe(dim, i % 2 === 0 ? "minecraft:totem_particle" : "minecraft:wax_on", {
        x: loc.x + Math.cos(a) * 3.4,
        y: loc.y + 1.4,
        z: loc.z + Math.sin(a) * 3.4,
      });
    }
    VISHNU_DIALOGUES.start.forEach((line, idx) => {
      system.runTimeout(() => {
        for (const p of players) speakVishnuLine(p, line, p.name);
      }, idx * 52);
    });
    return boss;
  } catch {
    return null;
  }
}

function awardVaishnavaRewardsOnce(player) {
  try {
    const alreadyCleared = player.getDynamicProperty("bs_boss_vaishnava_cleared");
    const upgrades = getClaimedUpgrades(player);
    if (alreadyCleared === true || upgrades.includes("vaishnava")) return;
    player.setDynamicProperty("bs_boss_vaishnava_cleared", true);

    const chakras = getUnlockedChakras(player);
    for (const id of ["ancient", "asura", "shaiva", "vaishnava"]) {
      if (!upgrades.includes(id)) upgrades.push(id);
    }
    const saved = saveProgress(player, chakras, upgrades);
    player.runCommandAsync(\`give @s \${CONFIG.vaishnavaUpgradeId}\`).catch(() => {});
    for (const itemId of CONFIG.suryaputraIds) {
      player.runCommandAsync(\`give @s \${itemId}\`).catch(() => {});
    }

    // Save return position + start persistent 2-Minecraft-day rest quest (48,000 ticks)
    const rLoc = player.location;
    player.setDynamicProperty(
      "bs_vishnu_return_pos",
      JSON.stringify({ x: Math.floor(rLoc.x), y: Math.floor(rLoc.y), z: Math.floor(rLoc.z), dim: player.dimension.id })
    );
    player.setDynamicProperty("bs_rest_quest_start", system.currentTick);
    player.setDynamicProperty("bs_rest_quest_done", false);

    // Teleport gently near saved world spawn/respawn point
    try {
      const sp = player.getSpawnPoint() || world.getDefaultSpawnLocation();
      if (sp) {
        const dest = { x: sp.x, y: Math.max(sp.y, 64), z: sp.z };
        system.runTimeout(() => {
          if (player.isValid()) {
            try { player.teleport(dest); } catch {}
          }
        }, 60);
      }
    } catch {}

    const lang = getPlayerLang(player);
    showAuraBanner(
      player,
      "§6§lSURYAPUTRA — RANK V",
      lang === "hi"
        ? "§fVaishnava Seal & Suryaputra Armour Prapt · 2 Din Vishram!"
        : "§fVaishnava Seal & Suryaputra Armour Earned · Rest 2 Days!"
    );
    player.sendMessage(
      lang === "hi"
        ? \`§6§l[Vishnu ka Aashirvaad] §r§eSuryaputra Armour Set§f (4 pieces) aur §6Vaishnava Sudarshana Seal§f prapt! Rank V: 100/100 Aura, +175% shakti, -50% cooldown. 2 Minecraft din (48,000 ticks) vishram karein!\`
        : \`§6§l[Vishnu's Blessing] §r§eSuryaputra Armour Set§f (4 pieces) and §6Vaishnava Sudarshana Seal§f granted! Rank V: \${saved.auraLevel}/100 Aura, +175% power, -50% cooldown. Rest for 2 Minecraft days (48,000 ticks)!\`
    );
    try {
      player.playSound("ui.toast.challenge_complete");
      player.playSound("beacon.activate");
    } catch {}
  } catch {}
}

function triggerVishvarupaReveal(boss, dim, nearby, st, now) {
  if (st.vishvarupaPlayed) return;
  st.vishvarupaPlayed = true;
  st.actionState = 5;
  st.actionEndTick = now + 72;
  setEntityPropSafe(boss, "bs:vishvarupa", true);
  setEntityPropSafe(boss, "bs:action_state", 5);
  try { dim.playSound("beacon.activate", boss.location); } catch {}
  for (let r = 1; r <= 3; r++) {
    const rad = r * 3.8;
    system.runTimeout(() => {
      if (!boss.isValid()) return;
      for (let i = 0; i < 24; i++) {
        const a = (Math.PI * 2 * i) / 24;
        spawnParticleSafe(dim, i % 2 === 0 ? "minecraft:wax_on" : "minecraft:enchanting_table_particle", {
          x: boss.location.x + Math.cos(a) * rad,
          y: boss.location.y + 2.2 + Math.sin(a * 2) * 1.4,
          z: boss.location.z + Math.sin(a) * rad,
        });
      }
    }, r * 14);
  }
  VISHNU_DIALOGUES.final_phase.forEach((line, idx) => {
    system.runTimeout(() => {
      for (const p of nearby) speakVishnuLine(p, line, p.name);
    }, idx * 45);
  });
  system.runTimeout(() => {
    if (boss.isValid() && !st.blessing) {
      setEntityPropSafe(boss, "bs:vishvarupa", false);
      setEntityPropSafe(boss, "bs:action_state", 0);
    }
  }, 72);
}

function beginVishnuVictory(boss, dim, nearbyPlayers) {
  const st = getVishnuState(boss);
  if (st.blessing) return;
  st.blessing = true;
  st.actionState = 6;
  try { boss.triggerEvent("bs:enter_blessing"); } catch {}
  setEntityPropSafe(boss, "bs:blessing", true);
  setEntityPropSafe(boss, "bs:vishvarupa", false);
  setEntityPropSafe(boss, "bs:action_state", 6);
  setEntityPropSafe(boss, "bs:attack_anim", 0);
  try {
    const hpComp = boss.getComponent("minecraft:health");
    if (hpComp) hpComp.setCurrentValue(Math.max(CONFIG.vishnuSurrenderFloor, 14));
  } catch {}
  for (let i = 0; i < 24; i++) {
    const a = (Math.PI * 2 * i) / 24;
    spawnParticleSafe(dim, i % 2 === 0 ? "minecraft:totem_particle" : "minecraft:wax_on", {
      x: boss.location.x + Math.cos(a) * 3.0,
      y: boss.location.y + 1.8,
      z: boss.location.z + Math.sin(a) * 3.0,
    });
  }
  try { dim.playSound("block.bell.hit", boss.location); } catch {}
  const heroName = (nearbyPlayers[0] && nearbyPlayers[0].name) || st.primaryPlayerName || "Warrior";
  VISHNU_DIALOGUES.victory.forEach((line, idx) => {
    system.runTimeout(() => {
      for (const p of nearbyPlayers) speakVishnuLine(p, line, p.name || heroName);
    }, idx * 54);
  });

  const finishTick = VISHNU_DIALOGUES.victory.length * 54 + 40;
  system.runTimeout(() => {
    if (!st.rewardGranted) {
      st.rewardGranted = true;
      const chestLoc = boss.isValid()
        ? { x: Math.floor(boss.location.x), y: Math.floor(boss.location.y), z: Math.floor(boss.location.z) + 4 }
        : null;
      if (chestLoc) {
        try {
          const lootCmd = \`loot replace block \${chestLoc.x} \${chestLoc.y} \${chestLoc.z} slot.container 0 loot "\${CONFIG.bossLootTable.replace(/\\.json$/, "")}"\`;
          dim.runCommandAsync(\`setblock \${chestLoc.x} \${chestLoc.y} \${chestLoc.z} chest\`)
            .then(() => dim.runCommandAsync(lootCmd))
            .catch(() => {});
        } catch {}
      }
      let recipients = nearbyPlayers;
      try {
        if (chestLoc) {
          const live = dim.getPlayers({ location: chestLoc, maxDistance: 64 });
          if (live.length > 0) recipients = live;
        }
      } catch {}
      for (const p of recipients) awardVaishnavaRewardsOnce(p);
    }
    VISHNU_STATE.delete(boss.id);
    try { if (boss.isValid()) boss.remove(); } catch {}
  }, finishTick);
}

function executeVishnuAttack(boss, dim, target, atk, st, now) {
  st.lastAttackTick[atk.id] = now;
  const bLoc = boss.location;
  const tLoc = target.location;
  const dx = tLoc.x - bLoc.x;
  const dz = tLoc.z - bLoc.z;
  const dist = Math.max(0.5, Math.hypot(dx, dz));
  const nx = dx / dist;
  const nz = dz / dist;

  if (atk.id === "sudarshana_orbit") {
    // 3 radial golden Chakra lanes with clear safe gaps
    st.actionState = 2;
    st.actionEndTick = now + 28;
    setEntityPropSafe(boss, "bs:action_state", 2);
    setEntityPropSafe(boss, "bs:attack_anim", 1);
    for (let lane = -1; lane <= 1; lane++) {
      const px = -nz * lane * 2.4;
      const pz = nx * lane * 2.4;
      for (let step = 1; step <= 6; step++) {
        spawnParticleSafe(dim, "minecraft:wax_on", {
          x: bLoc.x + nx * step * 2.0 + px,
          y: bLoc.y + 0.5,
          z: bLoc.z + nz * step * 2.0 + pz,
        });
      }
    }
    try { dim.playSound("item.trident.thunder", bLoc); } catch {}
    system.runTimeout(() => {
      if (!boss.isValid() || st.blessing) return;
      for (let step = 1; step <= 6; step++) {
        for (let lane = -1; lane <= 1; lane++) {
          const px = -nz * lane * 2.4;
          const pz = nx * lane * 2.4;
          spawnParticleSafe(dim, "minecraft:totem_particle", {
            x: bLoc.x + nx * step * 2.0 + px,
            y: bLoc.y + 0.9,
            z: bLoc.z + nz * step * 2.0 + pz,
          });
        }
      }
      try {
        const candidates = dim.getPlayers({ location: bLoc, maxDistance: 14 });
        for (const p of candidates) {
          const px = p.location.x - bLoc.x;
          const pz = p.location.z - bLoc.z;
          const along = px * nx + pz * nz;
          const perp = Math.abs(px * -nz + pz * nx);
          if (along >= 1.2 && along <= 13.0 && (perp <= 0.9 || Math.abs(perp - 2.4) <= 0.9)) {
            p.applyDamage(Math.max(4, Math.round(CONFIG.vishnuDmg * 0.9)));
          }
        }
      } catch {}
      setEntityPropSafe(boss, "bs:attack_anim", 0);
    }, 18);
  } else if (atk.id === "panchajanya_resonance") {
    try { dim.playSound("block.bell.hit", bLoc); } catch {}
    [2.6, 5.4, 8.2].forEach((r, ri) => {
      system.runTimeout(() => {
        if (!boss.isValid() || st.blessing) return;
        for (let i = 0; i < 20; i++) {
          const a = (Math.PI * 2 * i) / 20;
          spawnParticleSafe(dim, "minecraft:blue_flame_particle", {
            x: bLoc.x + Math.cos(a) * r,
            y: bLoc.y + 0.6,
            z: bLoc.z + Math.sin(a) * r,
          });
        }
        if (ri === 2) {
          try {
            const near = dim.getPlayers({ location: bLoc, maxDistance: 8.6 });
            for (const p of near) {
              p.applyKnockback((p.location.x - bLoc.x) / Math.max(0.5, Math.hypot(p.location.x - bLoc.x, p.location.z - bLoc.z)), (p.location.z - bLoc.z) / Math.max(0.5, Math.hypot(p.location.x - bLoc.x, p.location.z - bLoc.z)), 1.4, 0.25);
              p.applyDamage(Math.max(4, Math.round(CONFIG.vishnuDmg * 0.8)));
            }
          } catch {}
        }
      }, ri * 6);
    });
  } else if (atk.id === "vaikuntha_pillars") {
    setEntityPropSafe(boss, "bs:attack_anim", 2);
    const spots = [
      { x: tLoc.x, y: tLoc.y, z: tLoc.z },
      { x: tLoc.x + 3.2, y: tLoc.y, z: tLoc.z - 2.4 },
      { x: tLoc.x - 3.2, y: tLoc.y, z: tLoc.z + 2.4 },
    ];
    for (const sp of spots) {
      for (let i = 0; i < 10; i++) {
        const a = (Math.PI * 2 * i) / 10;
        spawnParticleSafe(dim, "minecraft:wax_on", { x: sp.x + Math.cos(a) * 1.6, y: sp.y + 0.3, z: sp.z + Math.sin(a) * 1.6 });
      }
      system.runTimeout(() => {
        if (!boss.isValid() || st.blessing) return;
        for (let y = 0; y <= 6; y += 1.5) {
          spawnParticleSafe(dim, "minecraft:totem_particle", { x: sp.x, y: sp.y + y, z: sp.z });
        }
        try {
          dim.playSound("item.trident.hit_ground", sp);
          const near = dim.getPlayers({ location: sp, maxDistance: 2.1 });
          for (const p of near) p.applyDamage(Math.max(4, Math.round(CONFIG.vishnuDmg * 0.85)));
        } catch {}
      }, 24);
    }
    system.runTimeout(() => { if (boss.isValid()) setEntityPropSafe(boss, "bs:attack_anim", 0); }, 28);
  } else if (atk.id === "kshira_sagara_tide") {
    st.actionState = 3;
    st.actionEndTick = now + 44;
    setEntityPropSafe(boss, "bs:action_state", 3);
    for (let wave = 0; wave < 2; wave++) {
      system.runTimeout(() => {
        if (!boss.isValid() || st.blessing) return;
        for (let s = -4; s <= 4; s++) {
          if (Math.abs(s) <= 0.5) continue; // open center safe band!
          const wx = bLoc.x + nx * (4.0 + wave * 3.5) + -nz * s * 1.1;
          const wz = bLoc.z + nz * (4.0 + wave * 3.5) + nx * s * 1.1;
          spawnParticleSafe(dim, "minecraft:blue_flame_particle", { x: wx, y: bLoc.y + 0.8, z: wz });
        }
        try {
          dim.playSound("ambient.weather.thunder", bLoc);
          const near = dim.getPlayers({ location: bLoc, maxDistance: 13 });
          for (const p of near) {
            const perp = Math.abs((p.location.x - bLoc.x) * -nz + (p.location.z - bLoc.z) * nx);
            if (perp > 1.2 && perp < 5.2) p.applyDamage(Math.max(4, Math.round(CONFIG.vishnuDmg * 0.85)));
          }
        } catch {}
      }, 14 + wave * 18);
    }
  } else if (atk.id === "dharma_constellation") {
    setEntityPropSafe(boss, "bs:attack_anim", 2);
    for (let step = 1; step <= 8; step++) {
      const r = step * 1.4;
      spawnParticleSafe(dim, "minecraft:enchanting_table_particle", { x: bLoc.x + r, y: bLoc.y + 0.6, z: bLoc.z });
      spawnParticleSafe(dim, "minecraft:enchanting_table_particle", { x: bLoc.x - r, y: bLoc.y + 0.6, z: bLoc.z });
      spawnParticleSafe(dim, "minecraft:enchanting_table_particle", { x: bLoc.x, y: bLoc.y + 0.6, z: bLoc.z + r });
      spawnParticleSafe(dim, "minecraft:enchanting_table_particle", { x: bLoc.x, y: bLoc.y + 0.6, z: bLoc.z - r });
    }
    system.runTimeout(() => {
      if (!boss.isValid() || st.blessing) return;
      try {
        dim.playSound("beacon.power", bLoc);
        const near = dim.getPlayers({ location: bLoc, maxDistance: 12 });
        for (const p of near) {
          const adx = Math.abs(p.location.x - bLoc.x);
          const adz = Math.abs(p.location.z - bLoc.z);
          if (adx <= 1.2 || adz <= 1.2) p.applyDamage(Math.max(4, Math.round(CONFIG.vishnuDmg * 0.9)));
        }
      } catch {}
      setEntityPropSafe(boss, "bs:attack_anim", 0);
    }, 24);
  } else if (atk.id === "ananta_spiral") {
    for (let i = 0; i < 24; i++) {
      const a = (Math.PI * 2 * i) / 24 + now * 0.1;
      spawnParticleSafe(dim, i % 2 === 0 ? "minecraft:wax_on" : "minecraft:blue_flame_particle", {
        x: bLoc.x + Math.cos(a) * 8.5,
        y: bLoc.y + 0.7,
        z: bLoc.z + Math.sin(a) * 8.5,
      });
    }
    system.runTimeout(() => {
      if (!boss.isValid() || st.blessing) return;
      try {
        const near = dim.getPlayers({ location: bLoc, maxDistance: 12 });
        for (const p of near) {
          const d = Math.hypot(p.location.x - bLoc.x, p.location.z - bLoc.z);
          if (d >= 7.0 && d <= 10.6) p.applyDamage(Math.max(5, Math.round(CONFIG.vishnuDmg * 0.95)));
        }
      } catch {}
    }, 20);
  } else if (atk.id === "garuda_gale") {
    for (let step = 1; step <= 6; step++) {
      spawnParticleSafe(dim, "minecraft:enchanting_table_particle", {
        x: bLoc.x + nx * step * 1.9,
        y: bLoc.y + 1.2,
        z: bLoc.z + nz * step * 1.9,
      });
    }
    system.runTimeout(() => {
      if (!boss.isValid() || st.blessing) return;
      try {
        dim.playSound("mob.enderdragon.flap", bLoc);
        const near = dim.getPlayers({ location: bLoc, maxDistance: 13 });
        for (const p of near) {
          const px = p.location.x - bLoc.x;
          const pz = p.location.z - bLoc.z;
          const along = px * nx + pz * nz;
          const perp = Math.abs(px * -nz + pz * nx);
          if (along >= 1 && along <= 12 && perp <= 2.4) {
            p.applyKnockback(nx, nz, 2.2, 0.35);
            p.applyDamage(Math.max(4, Math.round(CONFIG.vishnuDmg * 0.75)));
          }
        }
      } catch {}
    }, 18);
  } else if (atk.id === "vishvarupa_radiance") {
    // Non-damaging cosmic universal-form reveal!
    triggerVishvarupaReveal(boss, dim, [target], st, now);
  }
}

// Final Boss 04: Lord Vishnu monitor + Real Hindi MP3/OGG voice triggers when player starts losing!
system.runInterval(() => {
  const now = system.currentTick;
  const activeDims = getActiveDimensions();
  if (activeDims.length === 0) {
    if (VISHNU_STATE.size > 0) VISHNU_STATE.clear();
    return;
  }
  const seenVishnuIds = new Set();
  for (const dim of activeDims) {
    let bosses = [];
    try { bosses = dim.getEntities({ type: CONFIG.vishnuId }); } catch { continue; }
    for (const boss of bosses) {
      if (!boss.isValid() || boss.hasTag("bs_qa_preview")) continue;
      seenVishnuIds.add(boss.id);
      const st = getVishnuState(boss);
      if (st.blessing) continue;

      const hpComp = boss.getComponent("minecraft:health");
      if (!hpComp) continue;
      const curHp = hpComp.currentValue;
      const maxHp = Math.max(1, hpComp.effectiveMax || CONFIG.vishnuMaxHp);
      const ratio = curHp / maxHp;

      let nearby = [];
      try { nearby = dim.getPlayers({ location: boss.location, maxDistance: 54 }); } catch {}

      if (curHp <= CONFIG.vishnuSurrenderFloor) {
        beginVishnuVictory(boss, dim, nearby);
        continue;
      }

      // Check player low HP -> play the user's real Hindi MP3/OGG Gita dialogues!
      for (const p of nearby) {
        const pHp = p.getComponent("minecraft:health");
        if (!pHp) continue;
        const pRatio = pHp.currentValue / Math.max(1, pHp.effectiveMax || 20);
        if (pRatio <= 0.30 && now - st.lastVoiceShortTick >= 560) {
          st.lastVoiceShortTick = now;
          try { p.playSound(CONFIG.vishnuVoiceShortEvent); } catch {}
          speakVishnuLine(p, VISHNU_DIALOGUES.signature_low_hp[1], p.name);
        } else if (pRatio <= 0.55 && now - st.lastVoiceLongTick >= 1200) {
          st.lastVoiceLongTick = now;
          try { p.playSound(CONFIG.vishnuVoiceLongEvent); } catch {}
          speakVishnuLine(p, VISHNU_DIALOGUES.signature_low_hp[0], p.name);
        }
      }

      const nextPhase = ratio <= 0.35 ? 3 : ratio <= 0.7 ? 2 : 1;
      if (nextPhase !== st.phase) {
        st.phase = nextPhase;
        setEntityPropSafe(boss, "bs:phase", nextPhase);
        try { dim.playSound("beacon.activate", boss.location); } catch {}
        if (nextPhase === 2 && !st.midgamePlayed) {
          st.midgamePlayed = true;
          VISHNU_DIALOGUES.midgame.forEach((line, idx) => {
            system.runTimeout(() => { for (const p of nearby) speakVishnuLine(p, line, p.name); }, idx * 48);
          });
        } else if (nextPhase === 3) {
          triggerVishvarupaReveal(boss, dim, nearby, st, now);
        }
      }

      if (st.actionState !== 0 && now >= st.actionEndTick) {
        st.actionState = 0;
        setEntityPropSafe(boss, "bs:action_state", 0);
      }

      if (nearby.length === 0) continue;
      st.targetIdx = ((st.targetIdx || 0) + 1) % nearby.length;
      const target = nearby[st.targetIdx];
      const dist = Math.hypot(target.location.x - boss.location.x, target.location.z - boss.location.z);
      for (const atk of VISHNU_ATTACKS) {
        if (atk.phaseUnlock > st.phase) continue;
        if (dist > atk.range + 2) continue;
        if (now >= (st.lastAttackTick[atk.id] || 0) + atk.cooldownTicks) {
          executeVishnuAttack(boss, dim, target, atk, st, now);
          break;
        }
      }
      spawnParticleSafe(dim, "minecraft:wax_on", {
        x: boss.location.x + Math.cos(now * 0.25) * 2.8,
        y: boss.location.y + 1.8,
        z: boss.location.z + Math.sin(now * 0.25) * 2.8,
      });
    }
  }
  pruneBossStateMap(VISHNU_STATE, seenVishnuIds);
}, 20);

// === SURYAPUTRA ARMOUR — CENTRALIZED 5 LEGENDARY SOLAR POWERS + 48,000-TICK REST QUEST ===
const SURYAPUTRA_COOLDOWNS = new Map();
const SURYAPUTRA_ACTIVE = new Map();
const SURYAPUTRA_FRIENDLY_TYPES = new Set([
  "minecraft:player",
  "minecraft:villager",
  "minecraft:villager_v2",
  "minecraft:wandering_trader",
  "minecraft:iron_golem",
  "minecraft:snow_golem",
  "minecraft:allay",
  "minecraft:wolf",
  "minecraft:cat",
  "minecraft:horse",
  "minecraft:donkey",
  "minecraft:mule",
  "minecraft:llama",
  "minecraft:camel",
  "minecraft:parrot",
  "minecraft:bee",
  "minecraft:axolotl",
  "minecraft:turtle",
  "minecraft:dolphin",
  "minecraft:panda",
  "minecraft:fox",
  "minecraft:rabbit",
  "minecraft:sheep",
  "minecraft:cow",
  "minecraft:pig",
  "minecraft:chicken",
  "minecraft:mooshroom",
  "minecraft:goat",
  "minecraft:frog",
  "minecraft:strider",
  "minecraft:sniffer",
  "minecraft:armadillo",
  "minecraft:item",
  "minecraft:xp_orb",
  "minecraft:arrow",
  "minecraft:thrown_trident",
  "minecraft:armor_stand",
  "minecraft:npc",
  "bs:mahadev_guardian",
  "bs:vishnu_guardian",
]);

function getSuryaputraState(playerId) {
  let state = SURYAPUTRA_ACTIVE.get(playerId);
  if (!state) {
    state = {
      suryaTejUntil: 0,
      karnaKavachUntil: 0,
      daanveerUntil: 0,
      solarRadianceUntil: 0,
      lastBlockedFxTick: 0,
      lastWorn: 0,
    };
    SURYAPUTRA_ACTIVE.set(playerId, state);
  }
  return state;
}

function clearSuryaputraActive(playerId, keepCooldowns = true) {
  const st = SURYAPUTRA_ACTIVE.get(playerId);
  if (st) {
    st.suryaTejUntil = 0;
    st.karnaKavachUntil = 0;
    st.daanveerUntil = 0;
    st.solarRadianceUntil = 0;
  }
  if (!keepCooldowns) {
    SURYAPUTRA_ACTIVE.delete(playerId);
    SURYAPUTRA_COOLDOWNS.delete(playerId);
  }
}

function countSuryaputraPieces(player) {
  let count = 0;
  try {
    const eq = player.getComponent("minecraft:equippable");
    if (!eq) return 0;
    for (const slot of ["Head", "Chest", "Legs", "Feet"]) {
      const it = eq.getEquipment(slot);
      if (it && CONFIG.suryaputraIds.includes(it.typeId)) count++;
    }
  } catch {}
  return count;
}

function isSuryaputraHostileTarget(entity, owner) {
  if (!entity || !entity.isValid()) return false;
  if (owner && entity.id === owner.id) return false;
  if (SURYAPUTRA_FRIENDLY_TYPES.has(entity.typeId)) return false;
  try {
    if (entity.getComponent("minecraft:is_tamed")) return false;
  } catch {}
  return true;
}

function getSuryaputraCooldownRemaining(playerId, powerId, now) {
  const perPlayer = SURYAPUTRA_COOLDOWNS.get(playerId);
  if (!perPlayer) return 0;
  const readyAt = perPlayer.get(powerId) || 0;
  return Math.max(0, readyAt - now);
}

function setSuryaputraCooldown(playerId, powerId, now, cooldownTicks) {
  let perPlayer = SURYAPUTRA_COOLDOWNS.get(playerId);
  if (!perPlayer) {
    perPlayer = new Map();
    SURYAPUTRA_COOLDOWNS.set(playerId, perPlayer);
  }
  perPlayer.set(powerId, now + cooldownTicks);
}

function scheduleSuryaputraEndCue(player, powerId, soundEnd, expectedUntil) {
  const cfg = CONFIG.suryaputraPowerConfig[powerId];
  if (!cfg) return;
  system.runTimeout(() => {
    if (!player || !player.isValid()) return;
    const st = SURYAPUTRA_ACTIVE.get(player.id);
    if (!st) return;
    const currentUntil =
      powerId === "surya_tej"
        ? st.suryaTejUntil
        : powerId === "karna_kavach"
          ? st.karnaKavachUntil
          : powerId === "daanveer_blessing"
            ? st.daanveerUntil
            : powerId === "solar_radiance"
              ? st.solarRadianceUntil
              : 0;
    if (expectedUntil > 0 && currentUntil !== expectedUntil) return;
    try { player.dimension.playSound(soundEnd, player.location, { volume: 0.55 }); } catch {}
  }, cfg.durationTicks);
}

function spawnSolarRing(dim, center, radius, count, yOffset, primaryParticle, secondaryParticle) {
  for (let i = 0; i < count; i++) {
    const a = (Math.PI * 2 * i) / count;
    spawnParticleSafe(dim, i % 2 === 0 ? primaryParticle : secondaryParticle, {
      x: center.x + Math.cos(a) * radius,
      y: center.y + yOffset,
      z: center.z + Math.sin(a) * radius,
    });
  }
}

function triggerSuryaputraPower(player, powerId) {
  if (!player || !player.isValid()) return;
  const cfg = CONFIG.suryaputraPowerConfig[powerId];
  if (!cfg) return;
  const lang = getPlayerLang(player);
  const worn = countSuryaputraPieces(player);
  if (worn < cfg.minPieces) {
    try { player.playSound("note.bass"); } catch {}
    player.onScreenDisplay.setActionBar(
      lang === "hi"
        ? \`§cSuryaputra Armour ke kam se kam \${cfg.minPieces} hisse pehnein (\${worn}/4).\`
        : \`§cEquip at least \${cfg.minPieces} Suryaputra piece(s) to invoke this power (\${worn}/4).\`
    );
    return;
  }

  const now = system.currentTick;
  const remaining = getSuryaputraCooldownRemaining(player.id, powerId, now);
  if (remaining > 0) {
    const sec = (remaining / 20).toFixed(1);
    try { player.playSound("note.bass"); } catch {}
    player.onScreenDisplay.setActionBar(
      lang === "hi"
        ? \`§e[Suryaputra] Cooldown: \${sec}s baki\`
        : \`§e[Suryaputra] Cooling down: \${sec}s remaining\`
    );
    return;
  }

  const cooldownTicks = Math.max(40, Math.round(cfg.cooldownTicks * CONFIG.cooldownScale));
  setSuryaputraCooldown(player.id, powerId, now, cooldownTicks);
  const state = getSuryaputraState(player.id);
  const loc = player.location;
  const dim = player.dimension;

  if (powerId === "surya_tej") {
    state.suryaTejUntil = now + cfg.durationTicks;
    try {
      dim.playSound(cfg.soundStart, loc, { volume: 0.7 });
      player.addEffect("night_vision", Math.max(260, cfg.durationTicks + 40), { amplifier: 0, showParticles: false });
      player.addEffect("strength", cfg.durationTicks, { amplifier: worn >= 4 ? 1 : 0, showParticles: false });
    } catch {}
    spawnSolarRing(dim, loc, 2.2, 16, 1.0, "minecraft:wax_on", "minecraft:end_rod");
    scheduleSuryaputraEndCue(player, powerId, cfg.soundEnd, state.suryaTejUntil);
    player.onScreenDisplay.setActionBar(
      lang === "hi"
        ? "§6§lSurya Tej! §r§eDivya prakash aur shakti jagrit!"
        : "§6§lSurya Tej! §r§eRadiant solar aura empowered!"
    );
    return;
  }

  if (powerId === "karna_kavach") {
    state.karnaKavachUntil = now + cfg.durationTicks;
    try {
      dim.playSound(cfg.soundStart, loc, { volume: 0.8 });
      player.addEffect("resistance", cfg.durationTicks, { amplifier: worn >= 4 ? 1 : 0, showParticles: false });
      player.addEffect("absorption", cfg.durationTicks, { amplifier: worn >= 4 ? 2 : 1, showParticles: false });
    } catch {}
    spawnSolarRing(dim, loc, 1.65, 14, 1.25, "minecraft:totem_particle", "minecraft:wax_on");
    scheduleSuryaputraEndCue(player, powerId, cfg.soundEnd, state.karnaKavachUntil);
    player.onScreenDisplay.setActionBar(
      lang === "hi"
        ? "§6§lKarna Kavach! §r§eDivya suraksha kavach sakriya!"
        : "§6§lKarna Kavach! §r§eDivine protective shield raised!"
    );
    return;
  }

  if (powerId === "daanveer_blessing") {
    let missingHp = true;
    try {
      const hp = player.getComponent("minecraft:health");
      if (hp && hp.currentValue >= hp.effectiveMax) missingHp = false;
    } catch {}
    state.daanveerUntil = now + cfg.durationTicks;
    try {
      dim.playSound(cfg.soundStart, loc, { volume: 0.7 });
      player.addEffect("regeneration", cfg.durationTicks, { amplifier: worn >= 4 ? 1 : 0, showParticles: false });
    } catch {}
    spawnSolarRing(dim, loc, 1.8, 12, 0.9, "minecraft:heart_particle", "minecraft:wax_on");
    scheduleSuryaputraEndCue(player, powerId, cfg.soundEnd, state.daanveerUntil);
    player.onScreenDisplay.setActionBar(
      missingHp
        ? lang === "hi"
          ? "§e§lDaanveer's Blessing! §r§fSwasthya dheere-dheere laut raha hai!"
          : "§e§lDaanveer's Blessing! §r§fSolar restoration flowing!"
        : lang === "hi"
          ? "§e§lDaanveer's Blessing! §r§fSwasthya poorna hai — raksha jaari."
          : "§e§lDaanveer's Blessing! §r§fHealth full — gentle ward active."
    );
    return;
  }

  if (powerId === "rath_chakra") {
    try { dim.playSound(cfg.soundStart, loc, { volume: 0.85 }); } catch {}
    // Controlled single expanding solar burst (inner wave now, outer ring 6 ticks later)
    spawnSolarRing(dim, loc, 2.8, 16, 0.85, "minecraft:totem_particle", "minecraft:wax_on");
    system.runTimeout(() => {
      if (!player || !player.isValid()) return;
      spawnSolarRing(player.dimension, player.location, cfg.radiusBlocks - 1.0, 22, 0.9, "minecraft:wax_on", "minecraft:totem_particle");
    }, 6);
    try {
      const mobs = dim.getEntities({ location: loc, maxDistance: cfg.radiusBlocks, excludeTypes: ["minecraft:player"] });
      for (const m of mobs) {
        if (!isSuryaputraHostileTarget(m, player)) continue;
        const dx = m.location.x - loc.x;
        const dz = m.location.z - loc.z;
        const d = Math.max(0.4, Math.hypot(dx, dz));
        try { m.applyKnockback(dx / d, dz / d, 1.85, 0.28); } catch {}
        try { m.applyDamage(cfg.damage, { cause: "entityAttack", damagingEntity: player }); } catch {}
      }
    } catch {}
    scheduleSuryaputraEndCue(player, powerId, cfg.soundEnd, 0);
    player.onScreenDisplay.setActionBar(
      lang === "hi"
        ? "§6§lRath Chakra! §r§eGolakar surya-urja visfot!"
        : "§6§lRath Chakra! §r§eCircular solar burst unleashed!"
    );
    return;
  }

  if (powerId === "solar_radiance") {
    state.solarRadianceUntil = now + cfg.durationTicks;
    try {
      dim.playSound(cfg.soundStart, loc, { volume: 0.75 });
      player.addEffect("night_vision", Math.max(200, cfg.durationTicks), { amplifier: 0, showParticles: false });
    } catch {}
    spawnSolarRing(dim, loc, 4.5, 20, 1.35, "minecraft:wax_on", "minecraft:end_rod");
    try {
      const mobs = dim.getEntities({ location: loc, maxDistance: cfg.radiusBlocks, excludeTypes: ["minecraft:player"] });
      for (const m of mobs) {
        if (!isSuryaputraHostileTarget(m, player)) continue;
        try {
          m.addEffect("weakness", cfg.durationTicks, { amplifier: 1 });
          m.addEffect("slowness", Math.min(100, cfg.durationTicks), { amplifier: 0 });
        } catch {}
      }
    } catch {}
    scheduleSuryaputraEndCue(player, powerId, cfg.soundEnd, state.solarRadianceUntil);
    player.onScreenDisplay.setActionBar(
      lang === "hi"
        ? "§e§lSolar Radiance! §r§fAas-paas ke shatru durbal hue!"
        : "§e§lSolar Radiance! §r§fNearby hostile enemies weakened!"
    );
  }
}

// Karna Kavach blocked-hit ripple & audio feedback (no extra damage reduction hacks)
if (world.afterEvents && world.afterEvents.entityHurt) {
  world.afterEvents.entityHurt.subscribe((ev) => {
    const hurt = ev.hurtEntity;
    if (!hurt || hurt.typeId !== "minecraft:player" || !hurt.isValid()) return;
    const st = SURYAPUTRA_ACTIVE.get(hurt.id);
    if (!st) return;
    const now = system.currentTick;
    if (st.karnaKavachUntil > now && now - st.lastBlockedFxTick >= 10) {
      st.lastBlockedFxTick = now;
      const cfg = CONFIG.suryaputraPowerConfig.karna_kavach;
      try {
        if (cfg && cfg.soundBlocked) hurt.dimension.playSound(cfg.soundBlocked, hurt.location, { volume: 0.5, pitch: 1.25 });
      } catch {}
      spawnSolarRing(hurt.dimension, hurt.location, 1.25, 8, 1.15, "minecraft:totem_particle", "minecraft:wax_on");
    }
  });
}

// Clean up active Suryaputra state & cooldowns on player logout / death
if (world.afterEvents && world.afterEvents.playerLeave) {
  world.afterEvents.playerLeave.subscribe((ev) => {
    if (ev && ev.playerId) clearSuryaputraActive(ev.playerId, false);
  });
}
if (world.afterEvents && world.afterEvents.entityDie) {
  world.afterEvents.entityDie.subscribe((ev) => {
    const dead = ev.deadEntity;
    if (dead && dead.typeId === "minecraft:player") clearSuryaputraActive(dead.id, true);
  });
}

// Persistent Suryaputra equip/unequip feedback, gentle aura maintenance + 2-day rest quest checker
system.runInterval(() => {
  const now = system.currentTick;
  for (const player of world.getAllPlayers()) {
    if (!player || !player.isValid()) continue;

    // 1) Check persistent 48,000-tick two-Minecraft-day rest quest
    const qStart = player.getDynamicProperty("bs_rest_quest_start");
    const qDone = player.getDynamicProperty("bs_rest_quest_done");
    if (typeof qStart === "number" && qDone !== true && now - qStart >= CONFIG.vishnuRestQuestTicks) {
      player.setDynamicProperty("bs_rest_quest_done", true);
      speakVishnuLine(player, VISHNU_DIALOGUES.rest_complete[0], player.name);
      try { player.playSound("block.bell.hit"); } catch {}
    }

    // 2) Equip/unequip transitions & cleanup when unequipped
    const worn = countSuryaputraPieces(player);
    const st = getSuryaputraState(player.id);
    if (worn !== st.lastWorn) {
      if (st.lastWorn === 0 && worn > 0) {
        try { player.playSound("armor.equip_gold"); } catch {}
      } else if (st.lastWorn > 0 && worn === 0) {
        clearSuryaputraActive(player.id, true);
        try { player.playSound("note.hat"); } catch {}
      } else if (st.lastWorn < 4 && worn === 4) {
        try { player.playSound("beacon.activate", { volume: 0.45, pitch: 1.2 }); } catch {}
        spawnSolarRing(player.dimension, player.location, 1.9, 14, 1.1, "minecraft:wax_on", "minecraft:totem_particle");
      }
      st.lastWorn = worn;
    }

    if (worn === 0) continue;

    // Expire active windows gracefully if player dropped below required pieces
    if (worn < CONFIG.suryaputraPowerConfig.karna_kavach.minPieces) st.karnaKavachUntil = 0;
    if (worn < CONFIG.suryaputraPowerConfig.daanveer_blessing.minPieces) st.daanveerUntil = 0;

    // Gentle passive illumination while wearing Suryaputra Armour (never stacks burst/shield loops)
    try {
      player.addEffect("night_vision", 260, { amplifier: 0, showParticles: false });
    } catch {}

    // Subtle single rotating solar mote around wearer (2+ pieces)
    if (worn >= 2) {
      const a = now * 0.14;
      spawnParticleSafe(player.dimension, "minecraft:wax_on", {
        x: player.location.x + Math.cos(a) * 1.15,
        y: player.location.y + 1.25,
        z: player.location.z + Math.sin(a) * 1.15,
      });
    }

    // Full 4/4 set sneaking shortcut triggers Solar Radiance through the unified cooldown system
    if (worn >= 4 && player.isSneaking && getSuryaputraCooldownRemaining(player.id, "solar_radiance", now) === 0) {
      triggerSuryaputraPower(player, "solar_radiance");
    }
  }
}, 40);

let AURA_TICK = 0;
if (CONFIG.enablePassiveAuras) {
  // Continuous orbiting boss-grade aura-farming particle halos every 20 ticks (1s)
  system.runInterval(() => {
    AURA_TICK++;
    const spin = AURA_TICK * 0.45;
    for (const player of world.getAllPlayers()) {
      if (!player || !player.isValid()) continue;
      const unlocked = getUnlockedChakras(player);
      if (unlocked.length === 0) continue;
      const upgrades = getClaimedUpgrades(player);
      const seqRank = unlocked.length === 7 ? getSequentialRank(upgrades) : 0;
      const loc = player.location;
      const dim = player.dimension;

      // Ground orbiting Kundalini / Seal Ring
      const count = seqRank === 4 ? 12 : seqRank >= 2 ? 8 : unlocked.length === 7 ? 7 : 3;
      const radius = seqRank === 4 ? 1.85 : seqRank >= 2 ? 1.5 : 1.2;
      const ringParticle =
        seqRank === 4
          ? "minecraft:totem_particle"
          : seqRank === 3
            ? "minecraft:blue_flame_particle"
            : seqRank === 2
              ? "minecraft:mobflame_single"
              : seqRank === 1
                ? "minecraft:portal_particle"
                : "minecraft:enchanting_table_particle";

      for (let i = 0; i < count; i++) {
        const a = spin + (Math.PI * 2 * i) / count;
        spawnParticleSafe(dim, ringParticle, {
          x: loc.x + Math.cos(a) * radius,
          y: loc.y + 0.35 + (seqRank >= 3 ? Math.sin(spin * 2 + i) * 0.35 : 0.25),
          z: loc.z + Math.sin(a) * radius,
        });
      }

      // Elevated Crown / Sudarshana Halo behind head at Rank I+
      if (unlocked.length === 7) {
        const haloPts = seqRank === 4 ? 12 : 6;
        const haloR = seqRank === 4 ? 1.25 : 0.9;
        const haloParticle =
          seqRank === 4
            ? "minecraft:totem_particle"
            : seqRank === 3
              ? "minecraft:blue_flame_particle"
              : seqRank === 2
                ? "minecraft:lava_particle"
                : seqRank === 1
                  ? "minecraft:dragon_breath_trail"
                  : "minecraft:enchanting_table_particle";
        for (let i = 0; i < haloPts; i++) {
          const a = -spin * 1.4 + (Math.PI * 2 * i) / haloPts;
          spawnParticleSafe(dim, haloParticle, {
            x: loc.x + Math.cos(a) * haloR,
            y: loc.y + 2.35 + (seqRank === 4 ? Math.sin(a) * 0.55 : 0),
            z: loc.z + Math.sin(a) * haloR,
          });
        }
      }

      // Refresh passive buffs every 60 ticks (3s) to stay silky & lag-free
      if (AURA_TICK % 3 === 0) {
        const stage = seqRank > 0 ? STAGES[seqRank - 1] : null;
        const ampBonus = stage ? stage.effectBoostAmp : 0;

        for (const id of unlocked) {
          const spec = CHAKRA_BY_ID.get(id);
          if (!spec) continue;
          for (const eff of spec.passiveEffects) {
            try {
              player.addEffect(eff.id, 140, { amplifier: Math.min(3, eff.amplifier + ampBonus), showParticles: false });
            } catch {}
          }
        }
        if (CONFIG.enableFullAlignmentBonus && unlocked.length === 7) {
          try {
            player.addEffect("resistance", 140, { amplifier: Math.min(3, 1 + Math.floor(seqRank / 2)), showParticles: false });
            player.addEffect("strength", 140, { amplifier: Math.min(3, 1 + Math.floor(seqRank / 2)), showParticles: false });
          } catch {}
        }
        if (stage) {
          for (const ex of stage.extraEffects) {
            try {
              player.addEffect(ex.id, 140, { amplifier: ex.amplifier, showParticles: false });
            } catch {}
          }
        }
      }
    }
  }, 20);
}
${buildQaModeScriptSection()}
`;
}

function buildChakraItemJson(
  identifier: string,
  iconKey: string,
  displayName: string,
  category = 'items'
): object {
  return {
    format_version: '1.20.80',
    'minecraft:item': {
      description: {
        identifier,
        menu_category: { category },
      },
      components: {
        'minecraft:icon': {
          textures: {
            default: iconKey,
          },
        },
        'minecraft:display_name': {
          value: displayName,
        },
        'minecraft:max_stack_size': 1,
        'minecraft:hand_equipped': false,
      },
    },
  };
}

export async function buildChakraMcAddon(
  config: ChakraAddonConfig,
  assets: ChakraAssets
): Promise<BuiltChakraAddon> {
  if (!assets.medallionIcon?.length) {
    throw new Error('Missing Kundalini Lotus Core icon bytes.');
  }
  for (const chakra of CHAKRAS) {
    if (!assets.orbIcons[chakra.id]?.length) {
      throw new Error(`Missing icon bytes for ${chakra.sanskritName} Chakra Orb.`);
    }
  }

  const profile = getCompatProfile(config.compat);
  const cleanName = config.packName.trim() || 'Chakras & Mythic Dungeons';
  const slug = sanitizeSlug(cleanName, 'chakras_mythic');
  const scriptApiVersion = profile.id === 'bedrock121' ? '1.11.0' : '1.10.0';

  const rpHeaderUuid = makeUuid(`chakra-rp-hdr:${cleanName}`);
  const rpModuleUuid = makeUuid(`chakra-rp-mod:${cleanName}`);
  const bpHeaderUuid = makeUuid(`chakra-bp-hdr:${cleanName}`);
  const bpDataUuid = makeUuid(`chakra-bp-data:${cleanName}`);
  const bpScriptUuid = makeUuid(`chakra-bp-script:${cleanName}`);

  const scriptUiVersion = profile.id === 'bedrock121' ? '1.2.0' : '1.1.0';
  const desc =
    'Unified progression add-on: Bilingual English/Hindi picker, 7 body Chakras, 4 Mythic Dungeons (Lv.10 main-boss gate), Boss 01: Kaliya Naag, Boss 02: Raktabija & Boss 03: Mahadev with Mahavira Sword reward and non-lethal endings.';

  const rpManifest = {
    format_version: 2,
    header: {
      name: `${cleanName} RP`,
      description: desc,
      uuid: rpHeaderUuid,
      version: [1, 0, 0],
      min_engine_version: [...profile.minEngineVersion],
    },
    modules: [{ type: 'resources', uuid: rpModuleUuid, version: [1, 0, 0] }],
  };

  const bpManifest = {
    format_version: 2,
    header: {
      name: `${cleanName} BP`,
      description: desc,
      uuid: bpHeaderUuid,
      version: [1, 0, 0],
      min_engine_version: [...profile.minEngineVersion],
    },
    modules: [
      { type: 'data', uuid: bpDataUuid, version: [1, 0, 0] },
      {
        type: 'script',
        language: 'javascript',
        uuid: bpScriptUuid,
        entry: 'scripts/main.js',
        version: [1, 0, 0],
      },
    ],
    dependencies: [
      { uuid: rpHeaderUuid, version: [1, 0, 0] },
      { module_name: '@minecraft/server', version: scriptApiVersion },
      { module_name: '@minecraft/server-ui', version: scriptUiVersion },
    ],
  };

  const zip = new JSZip();
  zip.file('behavior_pack/manifest.json', JSON.stringify(bpManifest, null, 2));
  zip.file('resource_pack/manifest.json', JSON.stringify(rpManifest, null, 2));

  const packIcon = assets.packIconBytes ?? assets.medallionIcon;
  zip.file('behavior_pack/pack_icon.png', packIcon);
  zip.file('resource_pack/pack_icon.png', packIcon);

  zip.file('behavior_pack/scripts/main.js', buildChakraScriptJs(config));

  const textureData: Record<string, { textures: string }> = {};
  const langLines: string[] = [
    `pack.name=${cleanName}`,
    `pack.description=${desc}`,
    `item.${CHAKRA_MEDALLION_ID}.name=§dKundalini Lotus Core`,
  ];

  // 7 Chakra Orbs
  for (const chakra of CHAKRAS) {
    const label = `${chakra.chatColor}${chakra.sanskritName} (${chakra.shortLabel}) Orb`;
    zip.file(
      `behavior_pack/items/chakra_${chakra.id}.json`,
      JSON.stringify(buildChakraItemJson(chakra.itemId, chakra.iconKey, label, 'items'), null, 2)
    );
    zip.file(`resource_pack/textures/items/${chakra.iconKey}.png`, assets.orbIcons[chakra.id]);
    textureData[chakra.iconKey] = { textures: `textures/items/${chakra.iconKey}` };
    langLines.push(`item.${chakra.itemId}.name=${label}`);
  }

  // Kundalini Lotus Core Medallion
  zip.file(
    'behavior_pack/items/chakra_medallion.json',
    JSON.stringify(
      buildChakraItemJson(
        CHAKRA_MEDALLION_ID,
        CHAKRA_MEDALLION_ICON_KEY,
        '§dKundalini Lotus Core',
        'equipment'
      ),
      null,
      2
    )
  );
  zip.file(`resource_pack/textures/items/${CHAKRA_MEDALLION_ICON_KEY}.png`, assets.medallionIcon);
  textureData[CHAKRA_MEDALLION_ICON_KEY] = {
    textures: `textures/items/${CHAKRA_MEDALLION_ICON_KEY}`,
  };

  // 4 Dungeon Chakra Upgrade Seals (Ancient → Asura → Shaiva → Vaishnava)
  const fallbackSeal = makeFallbackSealPng();
  for (const stage of DUNGEON_PROGRESSION_STAGES) {
    const sealBytes = assets.sealIcons?.[stage.dungeonId] ?? fallbackSeal;
    const label = `${stage.chatColor}${stage.upgradeName} §7(Rank ${stage.rankNumeral})`;
    zip.file(
      `behavior_pack/items/chakra_upgrade_${stage.dungeonId}.json`,
      JSON.stringify(
        buildChakraItemJson(stage.upgradeItemId, stage.upgradeIconKey, label, 'items'),
        null,
        2
      )
    );
    zip.file(`resource_pack/textures/items/${stage.upgradeIconKey}.png`, sealBytes);
    textureData[stage.upgradeIconKey] = { textures: `textures/items/${stage.upgradeIconKey}` };
    langLines.push(`item.${stage.upgradeItemId}.name=${label}`);
  }

  // Unique Reward Weapon: Mahavira Sword (HD icon + 3D held attachable matching design sheet)
  const swordBytes = assets.mahaviraSwordIcon?.length
    ? assets.mahaviraSwordIcon
    : getMahaviraSwordFallbackPng();
  const swordModelBytes = assets.mahaviraSwordModelTexture?.length
    ? assets.mahaviraSwordModelTexture
    : getMahaviraSwordModelFallbackPng();
  zip.file(
    'behavior_pack/items/mahavira_sword.json',
    JSON.stringify(buildMahaviraSwordItemJson(), null, 2)
  );
  zip.file(`resource_pack/textures/items/${MAHAVIRA_SWORD_ICON_KEY}.png`, swordBytes);
  zip.file(
    'resource_pack/textures/items/blocksmith_mahavira_sword_model.png',
    swordModelBytes
  );
  zip.file(
    'resource_pack/models/entity/mahavira_sword.geo.json',
    JSON.stringify(buildMahaviraSwordGeometryJson())
  );
  zip.file(
    'resource_pack/animations/mahavira_sword.animation.json',
    JSON.stringify(buildMahaviraSwordAnimationsJson())
  );
  zip.file(
    'resource_pack/attachables/mahavira_sword.attachable.json',
    JSON.stringify(buildMahaviraSwordAttachableJson())
  );
  textureData[MAHAVIRA_SWORD_ICON_KEY] = {
    textures: `textures/items/${MAHAVIRA_SWORD_ICON_KEY}`,
  };
  langLines.push(`item.${MAHAVIRA_SWORD_ID}.name=${MAHAVIRA_SWORD_STATS.minecraftDisplayName}`);

  // Suryaputra Armour (4 mythic pieces inspired by Karna & Surya Dev — real player-worn attachables!)
  const suryaputraArmourTex = assets.suryaputraArmourTexture?.length
    ? assets.suryaputraArmourTexture
    : getSuryaputraFallbackPng();
  zip.file(
    'resource_pack/models/entity/suryaputra_armour.geo.json',
    JSON.stringify(buildSuryaputraArmourGeometryJson())
  );
  zip.file(
    'resource_pack/textures/models/armor/suryaputra_armour.png',
    suryaputraArmourTex
  );
  zip.file(
    'resource_pack/animations/suryaputra_armour.animation.json',
    JSON.stringify(buildSuryaputraArmourAnimationsJson())
  );
  zip.file(
    'resource_pack/render_controllers/suryaputra_armour.render_controllers.json',
    JSON.stringify(buildSuryaputraRenderControllersJson())
  );
  for (const piece of SURYAPUTRA_PIECES) {
    const pieceBytes = assets.suryaputraIcons?.[piece.slot] ?? getSuryaputraFallbackPng();
    zip.file(
      `behavior_pack/items/suryaputra_${piece.slot}.json`,
      JSON.stringify(buildSuryaputraItemJson(piece), null, 2)
    );
    zip.file(
      `resource_pack/attachables/suryaputra_${piece.slot}.attachable.json`,
      JSON.stringify(buildSuryaputraAttachableJson(piece), null, 2)
    );
    zip.file(`resource_pack/textures/items/${piece.iconKey}.png`, pieceBytes);
    textureData[piece.iconKey] = { textures: `textures/items/${piece.iconKey}` };
    langLines.push(`item.${piece.id}.name=${piece.displayName}`);
  }

  langLines.push(`entity.${KALIYA_ENTITY_ID}.name=§dKaliya Naag — The Poisoned Serpent`);
  langLines.push(`entity.${RAKTABIJA_ENTITY_ID}.name=§cRaktabija — The Blood-Seed Asura`);
  langLines.push(`entity.${RAKTABIJA_ECHO_ID}.name=§4Crimson Aura Echo`);
  langLines.push(`entity.${MAHADEV_ENTITY_ID}.name=§bMahadev — The Ascetic Lord`);
  langLines.push(`entity.${VISHNU_ENTITY_ID}.name=§6Lord Vishnu — The Eternal Preserver`);

  zip.file(
    'resource_pack/textures/item_texture.json',
    JSON.stringify(
      {
        resource_pack_name: cleanName,
        texture_name: 'atlas.items',
        texture_data: textureData,
      },
      null,
      2
    )
  );
  zip.file('resource_pack/texts/en_US.lang', langLines.join('\n') + '\n');
  zip.file('resource_pack/texts/languages.json', JSON.stringify(['en_US']));

  // Boss 01 ONLY: Kaliya Naag (Ancient Dungeon) — ZERO other dungeon bosses yet
  const kaliyaMeta = MYTHIC_LEVEL_META_BY_NUM[config.dungeonStructureLevel];
  const kaliyaHp = Math.max(120, Math.round(KALIYA_BASE_HP * kaliyaMeta.bossHpMult));
  const kaliyaTex = assets.kaliyaTexture?.length ? assets.kaliyaTexture : getKaliyaFallbackPng();
  zip.file('behavior_pack/entities/kaliya_naag.json', JSON.stringify(buildKaliyaBehaviorEntityJson(kaliyaHp)));
  zip.file('behavior_pack/loot_tables/entities/empty.json', JSON.stringify(buildEmptyLootTableJson()));
  zip.file('resource_pack/entity/kaliya_naag.entity.json', JSON.stringify(buildKaliyaClientEntityJson()));
  zip.file('resource_pack/models/entity/kaliya_naag.geo.json', JSON.stringify(buildKaliyaGeometryJson()));
  zip.file('resource_pack/textures/entity/kaliya_naag.png', kaliyaTex);
  zip.file('resource_pack/animations/kaliya_naag.animation.json', JSON.stringify(buildKaliyaAnimationsJson()));
  zip.file('resource_pack/animation_controllers/kaliya_naag.animation_controllers.json', JSON.stringify(buildKaliyaAnimationControllerJson()));
  zip.file('resource_pack/render_controllers/kaliya_naag.render_controllers.json', JSON.stringify(buildKaliyaRenderControllerJson()));

  // Boss 02: Raktabija (Asura Dungeon) + short-lived Crimson Aura Echo construct
  // (Shaiva & Vaishnava bosses are NOT implemented yet.)
  const raktabijaHp = Math.max(180, Math.round(RAKTABIJA_BASE_HP * kaliyaMeta.bossHpMult));
  const raktabijaTex = assets.raktabijaTexture?.length
    ? assets.raktabijaTexture
    : getRaktabijaFallbackPng();
  const raktabijaEchoTex = assets.raktabijaEchoTexture?.length
    ? assets.raktabijaEchoTexture
    : getRaktabijaFallbackPng();
  zip.file('behavior_pack/entities/raktabija.json', JSON.stringify(buildRaktabijaBehaviorEntityJson(raktabijaHp)));
  zip.file('behavior_pack/entities/raktabija_echo.json', JSON.stringify(buildRaktabijaEchoBehaviorEntityJson()));
  zip.file('resource_pack/entity/raktabija.entity.json', JSON.stringify(buildRaktabijaClientEntityJson()));
  zip.file('resource_pack/entity/raktabija_echo.entity.json', JSON.stringify(buildRaktabijaEchoClientEntityJson()));
  zip.file('resource_pack/models/entity/raktabija.geo.json', JSON.stringify(buildRaktabijaGeometryJson()));
  zip.file('resource_pack/models/entity/raktabija_echo.geo.json', JSON.stringify(buildRaktabijaEchoGeometryJson()));
  zip.file('resource_pack/textures/entity/raktabija.png', raktabijaTex);
  zip.file('resource_pack/textures/entity/raktabija_echo.png', raktabijaEchoTex);
  zip.file('resource_pack/animations/raktabija.animation.json', JSON.stringify(buildRaktabijaAnimationsJson()));
  zip.file('resource_pack/animations/raktabija_echo.animation.json', JSON.stringify(buildRaktabijaEchoAnimationsJson()));
  zip.file('resource_pack/animation_controllers/raktabija.animation_controllers.json', JSON.stringify(buildRaktabijaAnimationControllerJson()));
  zip.file('resource_pack/render_controllers/raktabija.render_controllers.json', JSON.stringify(buildRaktabijaRenderControllerJson()));
  zip.file('resource_pack/render_controllers/raktabija_echo.render_controllers.json', JSON.stringify(buildRaktabijaEchoRenderControllerJson()));

  // Boss 03: Mahadev (Shaiva Dungeon) — Vaishnava boss (Vishnu) is NOT implemented yet.
  const mahadevHp = Math.max(240, Math.round(MAHADEV_BASE_HP * kaliyaMeta.bossHpMult));
  const mahadevTex = assets.mahadevTexture?.length
    ? assets.mahadevTexture
    : getMahadevFallbackPng();
  zip.file('behavior_pack/entities/mahadev.json', JSON.stringify(buildMahadevBehaviorEntityJson(mahadevHp)));
  zip.file('resource_pack/entity/mahadev.entity.json', JSON.stringify(buildMahadevClientEntityJson()));
  zip.file('resource_pack/models/entity/mahadev.geo.json', JSON.stringify(buildMahadevGeometryJson()));
  zip.file('resource_pack/textures/entity/mahadev.png', mahadevTex);
  zip.file('resource_pack/animations/mahadev.animation.json', JSON.stringify(buildMahadevAnimationsJson()));
  zip.file('resource_pack/animation_controllers/mahadev.animation_controllers.json', JSON.stringify(buildMahadevAnimationControllerJson()));
  zip.file('resource_pack/render_controllers/mahadev.render_controllers.json', JSON.stringify(buildMahadevRenderControllerJson()));

  // Final Boss 04: Lord Vishnu (Vaishnava Dungeon — Vaikuntha Mandapa) + real Hindi MP3/OGG voice lines!
  const vishnuHp = Math.max(320, Math.round(VISHNU_BASE_HP * kaliyaMeta.bossHpMult));
  const vishnuTex = assets.vishnuTexture?.length ? assets.vishnuTexture : getVishnuFallbackPng();
  zip.file('behavior_pack/entities/vishnu_guardian.json', JSON.stringify(buildVishnuBehaviorEntityJson(vishnuHp)));
  zip.file('resource_pack/entity/vishnu_guardian.entity.json', JSON.stringify(buildVishnuClientEntityJson()));
  zip.file('resource_pack/models/entity/vishnu_guardian.geo.json', JSON.stringify(buildVishnuGeometryJson()));
  zip.file('resource_pack/textures/entity/vishnu_guardian.png', vishnuTex);
  zip.file('resource_pack/animations/vishnu_guardian.animation.json', JSON.stringify(buildVishnuAnimationsJson()));
  zip.file('resource_pack/animation_controllers/vishnu_guardian.animation_controllers.json', JSON.stringify(buildVishnuAnimationControllerJson()));
  zip.file('resource_pack/render_controllers/vishnu_guardian.render_controllers.json', JSON.stringify(buildVishnuRenderControllerJson()));
  const vishnuDefs = buildVishnuSoundDefinitionsJson() as {
    format_version: string;
    sound_definitions: Record<string, object>;
  };
  const mergedSoundDefs = {
    format_version: vishnuDefs.format_version,
    sound_definitions: {
      ...vishnuDefs.sound_definitions,
      ...buildMahadevSoundDefinitionsEntries(),
    },
  };
  zip.file('resource_pack/sounds/sound_definitions.json', JSON.stringify(mergedSoundDefs, null, 2));
  if (assets.mahadevVoiceParikshaOgg?.length) {
    zip.file('resource_pack/sounds/bs_mahadev/pariksha.ogg', assets.mahadevVoiceParikshaOgg);
  }
  if (assets.vishnuVoiceLongOgg?.length) {
    zip.file('resource_pack/sounds/bs_vishnu/parth_long.ogg', assets.vishnuVoiceLongOgg);
  }
  if (assets.vishnuVoiceShortOgg?.length) {
    zip.file('resource_pack/sounds/bs_vishnu/parth_short.ogg', assets.vishnuVoiceShortOgg);
  }

  // Optional Survival Crafting Recipes for the 7 Chakra Orbs + Kundalini Lotus Core
  let recipeCount = 0;
  if (config.enableCrafting) {
    for (const chakra of CHAKRAS) {
      zip.file(
        `behavior_pack/recipes/chakra_${chakra.id}.json`,
        JSON.stringify(
          {
            format_version: '1.12.0',
            'minecraft:recipe_shaped': {
              description: { identifier: `${CHAKRA_NAMESPACE}:recipe_chakra_${chakra.id}` },
              tags: ['crafting_table'],
              pattern: [...chakra.recipePattern],
              key: Object.fromEntries(
                Object.entries(chakra.recipeKey).map(([k, v]) => [k, { item: v }])
              ),
              result: { item: chakra.itemId, count: 1 },
            },
          },
          null,
          2
        )
      );
      recipeCount++;
    }
    zip.file(
      'behavior_pack/recipes/chakra_medallion.json',
      JSON.stringify(
        {
          format_version: '1.12.0',
          'minecraft:recipe_shaped': {
            description: { identifier: `${CHAKRA_NAMESPACE}:recipe_chakra_medallion` },
            tags: ['crafting_table'],
            pattern: [...CHAKRA_MEDALLION_RECIPE.pattern],
            key: Object.fromEntries(
              Object.entries(CHAKRA_MEDALLION_RECIPE.key).map(([k, v]) => [k, { item: v }])
            ),
            result: { item: CHAKRA_MEDALLION_ID, count: 1 },
          },
        },
        null,
        2
      )
    );
    recipeCount++;
  }

  // Optional: Bundle ALL 4 Mythic Dungeon .mcstructure arenas + ALL 30 loot tables right inside the ONE .mcaddon!
  let dungeonStructureCount = 0;
  let lootTableCount = 0;
  if (config.includeMythicDungeons) {
    for (const stage of DUNGEON_PROGRESSION_STAGES) {
      const dungeon = buildMythicDungeon({
        id: stage.dungeonId,
        level: config.dungeonStructureLevel,
        includeLoot: true,
      });
      const structBytes = encodeMcStructure(dungeon.grid, {
        blockVersion: profile.structureBlockVersion,
        blockLootTable: dungeon.lootTableResolver,
      });
      zip.file(`behavior_pack/structures/bs_mythic/${stage.dungeonId}.mcstructure`, structBytes);
      dungeonStructureCount++;
    }
    const lootTables = generateAllMythicLootTables();
    for (const lt of lootTables) {
      zip.file(`behavior_pack/${lt.path}`, lt.content);
      lootTableCount++;
    }
  }

  // Unified progression manifest (Bosses 01–03 live; Stage 4 Vaishnava boss not yet enabled)
  zip.file(
    'behavior_pack/data/mythic_chakra_progression.json',
    JSON.stringify(
      {
        version: '1.4.0',
        bossesEnabled: true,
        mainBossSpawnRule: 'after_level_10_complete',
        requiredLevelToSpawnBoss: REQUIRED_BOSS_LEVEL,
        bossesEnabledByDungeon: {
          ancient: true,
          asura: true,
          shaiva: true,
          vaishnava: true,
        },
        implementedBosses: [KALIYA_ENTITY_ID, RAKTABIJA_ENTITY_ID, MAHADEV_ENTITY_ID, VISHNU_ENTITY_ID],
        languages: ['en', 'hi'],
        bossHookEnabled: config.enableBossHook,
        progressionOrder: ['seven_chakras', ...DUNGEON_PROGRESSION_ORDER],
        dynamicProperties: {
          unlockedChakras: 'bs_chakras',
          claimedUpgrades: 'bs_chakra_upgrades',
          activeChakra: 'bs_chakra_active',
          unlockedCount: 'bs_chakra_count',
          alignedFlag: 'bs_chakra_aligned',
          upgradeRank: 'bs_chakra_rank',
          auraLevel: 'bs_aura_level',
          readinessTier: 'bs_chakra_tier',
          playerLanguage: 'bs_lang',
          ancientBossCleared: 'bs_boss_ancient_cleared',
          asuraBossCleared: 'bs_boss_asura_cleared',
          shaivaBossCleared: 'bs_boss_shaiva_cleared',
          dungeonLevelProgress: 'bs_dungeon_progress',
        },
        kaliyaNaag: {
          entityId: KALIYA_ENTITY_ID,
          dungeonId: 'ancient',
          spawnsAfterLevel: REQUIRED_BOSS_LEVEL,
          surrenderEnding: true,
          playerModelMode: 'real_player_skin_only',
          baseHp: KALIYA_BASE_HP,
          scaledHp: kaliyaHp,
          dungeonLevel: config.dungeonStructureLevel,
          phases: KALIYA_PHASES,
          attacks: KALIYA_ATTACKS,
          dialogues: KALIYA_DIALOGUES,
        },
        raktabija: {
          entityId: RAKTABIJA_ENTITY_ID,
          echoEntityId: RAKTABIJA_ECHO_ID,
          dungeonId: 'asura',
          spawnsAfterLevel: REQUIRED_BOSS_LEVEL,
          surrenderEnding: true,
          playerModelMode: 'real_player_skin_only',
          stylizedEnergyOnly: true,
          auraCap: RAKTABIJA_AURA_CAP,
          maxEchoes: RAKTABIJA_MAX_ECHOES,
          baseHp: RAKTABIJA_BASE_HP,
          scaledHp: raktabijaHp,
          dungeonLevel: config.dungeonStructureLevel,
          auraAnimations: RAKTABIJA_AURA_ANIMS,
          phases: RAKTABIJA_PHASES,
          attacks: RAKTABIJA_ATTACKS,
          dialogues: RAKTABIJA_DIALOGUES,
        },
        mahadev: {
          entityId: MAHADEV_ENTITY_ID,
          dungeonId: 'shaiva',
          spawnsAfterLevel: REQUIRED_BOSS_LEVEL,
          nonLethalBlessingEnding: true,
          playerModelMode: 'real_player_skin_only',
          voiceEvents: [MAHADEV_VOICE_PARIKSHA_EVENT],
          rewardWeapon: {
            id: MAHAVIRA_SWORD_ID,
            iconKey: MAHAVIRA_SWORD_ICON_KEY,
            ...MAHAVIRA_SWORD_STATS,
          },
          baseHp: MAHADEV_BASE_HP,
          scaledHp: mahadevHp,
          dungeonLevel: config.dungeonStructureLevel,
          animationStates: MAHADEV_ANIM_STATES,
          phases: MAHADEV_PHASES,
          attacks: MAHADEV_ATTACKS,
          dialogues: MAHADEV_DIALOGUES,
        },
        vishnu: {
          entityId: VISHNU_ENTITY_ID,
          dungeonId: 'vaishnava',
          spawnsAfterLevel: REQUIRED_BOSS_LEVEL,
          nonLethalVishvarupaEnding: true,
          restQuestTicks: VISHNU_REST_QUEST_TICKS,
          voiceEvents: [VISHNU_VOICE_LONG_EVENT, VISHNU_VOICE_SHORT_EVENT],
          suryaputraArmour: SURYAPUTRA_PIECES,
          suryaputraPowers: SURYAPUTRA_POWERS,
          suryaputraPowerConfig: SURYAPUTRA_POWER_CONFIG,
          baseHp: VISHNU_BASE_HP,
          scaledHp: vishnuHp,
          dungeonLevel: config.dungeonStructureLevel,
          animationStates: VISHNU_ANIM_STATES,
          phases: VISHNU_PHASES,
          attacks: VISHNU_ATTACKS,
          dialogues: VISHNU_DIALOGUES,
        },
        stages: DUNGEON_PROGRESSION_STAGES.map((s) => ({
          order: s.stageOrder,
          dungeonId: s.dungeonId,
          structurePath: `structures/bs_mythic/${s.dungeonId}.mcstructure`,
          upgradeItemId: s.upgradeItemId,
          rankNumeral: s.rankNumeral,
          rankLabel: s.rankLabel,
          requiresStage: s.requiresStage,
          powerMultiplierPct: s.powerMultiplierPct,
          cooldownReductionPct: s.cooldownReductionPct,
          bossImplemented: true,
          mainBossSpawnsAfterLevel: REQUIRED_BOSS_LEVEL,
        })),
        chakras: CHAKRAS.map((c) => ({
          id: c.id,
          order: c.order,
          sanskritName: c.sanskritName,
          englishName: c.englishName,
          element: c.element,
          bijaMantra: c.bijaMantra,
          itemId: c.itemId,
          ability: c.ability.name,
        })),
      },
      null,
      2
    )
  );

  // Gated dungeon entry, Lv.1–10 completion, Boss 01–03 spawn, bilingual language picker & reset .mcfunction files
  const functions = [
    'bs_chakra/give_orbs',
    'bs_chakra/enter_ancient',
    'bs_chakra/enter_asura',
    'bs_chakra/enter_shaiva',
    'bs_chakra/enter_vaishnava',
    'bs_chakra/complete_level_ancient',
    'bs_chakra/complete_level_asura',
    'bs_chakra/complete_level_shaiva',
    'bs_chakra/complete_level_vaishnava',
    'bs_chakra/wave_ancient',
    'bs_chakra/wave_asura',
    'bs_chakra/wave_shaiva',
    'bs_chakra/wave_vaishnava',
    'bs_chakra/place_ancient',
    'bs_chakra/place_asura',
    'bs_chakra/place_shaiva',
    'bs_chakra/place_vaishnava',
    'bs_chakra/reset_chakras',
    'bs_chakra/spawn_kaliya',
    'bs_chakra/spawn_raktabija',
    'bs_chakra/spawn_mahadev',
    'bs_chakra/spawn_vishnu',
    'bs_chakra/surya_tej',
    'bs_chakra/karna_kavach',
    'bs_chakra/daanveer_blessing',
    'bs_chakra/rath_chakra',
    'bs_chakra/solar_radiance',
    'bs_chakra/choose_lang',
    'bs_chakra/lang_en',
    'bs_chakra/lang_hi',
  ];
  zip.file(
    'behavior_pack/functions/bs_chakra/give_orbs.mcfunction',
    [...CHAKRAS.map((c) => `give @s ${c.itemId}`), `give @s ${CHAKRA_MEDALLION_ID}`].join('\n') +
      '\n'
  );
  for (const stage of DUNGEON_PROGRESSION_STAGES) {
    zip.file(
      `behavior_pack/functions/bs_chakra/enter_${stage.dungeonId}.mcfunction`,
      `scriptevent bs_chakra:enter_${stage.dungeonId}\n`
    );
    zip.file(
      `behavior_pack/functions/bs_chakra/complete_level_${stage.dungeonId}.mcfunction`,
      `scriptevent bs_chakra:complete_level_${stage.dungeonId}\n`
    );
    zip.file(
      `behavior_pack/functions/bs_chakra/wave_${stage.dungeonId}.mcfunction`,
      `scriptevent bs_chakra:wave_${stage.dungeonId}\n`
    );
    zip.file(
      `behavior_pack/functions/bs_chakra/place_${stage.dungeonId}.mcfunction`,
      [
        `# Places ${stage.dungeonName} ONCE per world (persistent bs_mythic_once scoreboard guard)`,
        'scoreboard objectives add bs_mythic_once dummy',
        `scoreboard players add #${stage.dungeonId} bs_mythic_once 0`,
        `execute if score #${stage.dungeonId} bs_mythic_once matches 1.. run tellraw @s {"rawtext":[{"text":"§e[Mythic] §f${stage.dungeonName} has already been placed once in this world."}]}`,
        `execute if score #${stage.dungeonId} bs_mythic_once matches 0 run structure load bs_mythic:${stage.dungeonId} ~-31 ~-1 ~6`,
        `execute if score #${stage.dungeonId} bs_mythic_once matches 0 run tellraw @s {"rawtext":[{"text":"§a[Mythic] §fPlaced ${stage.dungeonName} — unique per world."}]}`,
        `execute if score #${stage.dungeonId} bs_mythic_once matches 0 run scoreboard players set #${stage.dungeonId} bs_mythic_once 1`,
      ].join('\n') + '\n'
    );
  }
  zip.file(
    'behavior_pack/functions/bs_chakra/reset_chakras.mcfunction',
    ['scriptevent bs_chakra:reset', 'effect @s clear'].join('\n') + '\n'
  );
  zip.file(
    'behavior_pack/functions/bs_chakra/spawn_kaliya.mcfunction',
    'scriptevent bs_chakra:spawn_kaliya\n'
  );
  zip.file(
    'behavior_pack/functions/bs_chakra/spawn_raktabija.mcfunction',
    'scriptevent bs_chakra:spawn_raktabija\n'
  );
  zip.file(
    'behavior_pack/functions/bs_chakra/spawn_mahadev.mcfunction',
    'scriptevent bs_chakra:spawn_mahadev\n'
  );
  zip.file(
    'behavior_pack/functions/bs_chakra/spawn_vishnu.mcfunction',
    'scriptevent bs_chakra:spawn_vishnu\n'
  );
  zip.file(
    'behavior_pack/functions/bs_chakra/surya_tej.mcfunction',
    'scriptevent bs_chakra:surya_tej\n'
  );
  zip.file(
    'behavior_pack/functions/bs_chakra/karna_kavach.mcfunction',
    'scriptevent bs_chakra:karna_kavach\n'
  );
  zip.file(
    'behavior_pack/functions/bs_chakra/daanveer_blessing.mcfunction',
    'scriptevent bs_chakra:daanveer_blessing\n'
  );
  zip.file(
    'behavior_pack/functions/bs_chakra/rath_chakra.mcfunction',
    'scriptevent bs_chakra:rath_chakra\n'
  );
  zip.file(
    'behavior_pack/functions/bs_chakra/solar_radiance.mcfunction',
    'scriptevent bs_chakra:solar_radiance\n'
  );
  zip.file(
    'behavior_pack/functions/bs_chakra/choose_lang.mcfunction',
    'scriptevent bs_chakra:choose_lang\n'
  );
  zip.file(
    'behavior_pack/functions/bs_chakra/lang_en.mcfunction',
    'scriptevent bs_chakra:lang_en\n'
  );
  zip.file(
    'behavior_pack/functions/bs_chakra/lang_hi.mcfunction',
    'scriptevent bs_chakra:lang_hi\n'
  );

  // Optional developer-only QA Test Mode (arena .mcstructure, bs_qa/* commands & report template)
  const qaFunctions = appendQaModeAssets(zip, profile.structureBlockVersion);
  functions.push(...qaFunctions);

  zip.file(
    'INSTALL_INSTRUCTIONS.txt',
    [
      `${cleanName} — Unified Minecraft Bedrock .mcaddon`,
      `Compatibility: ${profile.label} (min_engine_version ${profile.minEngineVersion.join('.')})`,
      '',
      '1. Import the ONE .mcaddon file into Minecraft Bedrock / MCPE.',
      '2. Enable BOTH Behavior Pack and Resource Pack.',
      '3. When you first enter the world, choose English or Hindi (Hinglish).',
      '   Switch anytime: /function bs_chakra/choose_lang | lang_en | lang_hi',
      '4. Player-Skin Rule: Always uses your real Minecraft skin & name — zero fixed hero NPC.',
      '5. Main Boss Rule: In EVERY dungeon, the Main Boss spawns ONLY AFTER completing Level 10 (10/10).',
      '   Advance dungeon level: /function bs_chakra/complete_level_<ancient|asura|shaiva|vaishnava>',
      '6. ALL FOUR Mythic Bosses are live: Kaliya Naag, Raktabija, Mahadev & Lord Vishnu.',
      '   None die normally: Kaliya & Raktabija surrender alive; Mahadev grants Mahavira Sword; Vishnu reveals Vishvarupa Darshan & bestows Suryaputra Armour.',
      '   Vishnu features real voiced Hindi battle lines triggered when player HP drops low.',
      '',
      'Exact Progression Chain:',
      '  Step 0: Activate all 7 Chakras (Root → Crown) using the orbs.',
      '  Step 1: Enter Ancient Dungeon → Complete Lv.1–10 → Kaliya Naag Spawns → Earn Ancient Void Seal (Rank II).',
      '          Advance level: /function bs_chakra/complete_level_ancient',
      '          Respawn after Lv.10: /function bs_chakra/spawn_kaliya',
      '  Step 2: Enter Asura Dungeon → Complete Lv.1–10 → Raktabija Spawns → Earn Asura Caldera Seal (Rank III).',
      '          Advance level: /function bs_chakra/complete_level_asura',
      '          Respawn after Lv.10: /function bs_chakra/spawn_raktabija',
      '  Step 3: Enter Shaiva Dungeon → Complete Lv.1–10 → Mahadev Trial → Earn Mahavira Sword + Shaiva Trishul Seal (Rank IV).',
      '          Advance level: /function bs_chakra/complete_level_shaiva',
      '          Respawn after Lv.10: /function bs_chakra/spawn_mahadev',
      '  Step 4: Enter Vaishnava Dungeon → Complete Lv.1–10 → Lord Vishnu Trial → Earn Suryaputra Armour (4 pcs) + Vaishnava Seal (Rank V).',
      '          Advance level: /function bs_chakra/complete_level_vaishnava',
      '          Respawn after Lv.10: /function bs_chakra/spawn_vishnu',
      '          Suryaputra Powers: /function bs_chakra/surya_tej | karna_kavach | daanveer_blessing | rath_chakra | solar_radiance',
      '          Rest Quest: After Vishnu blesses you, survive/rest 2 Minecraft days (48,000 ticks) for the next omen.',
      '',
      'Medallion Controls:',
      '- Use Kundalini Lotus Core: fire your active Elemental Burst.',
      '- Sneak + Use: cycle between awakened Chakras.',
    ].join('\n')
  );

  const bytes = await zip.generateAsync({
    type: 'uint8array',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/octet-stream' });

  const commands: BuiltChakraAddon['commands'] = [
    ...CHAKRAS.map((c) => ({
      id: c.id as ChakraItemKey,
      name: `${c.sanskritName} (${c.shortLabel})`,
      itemId: c.itemId,
      giveCommand: `/give @s ${c.itemId}`,
    })),
    {
      id: 'medallion',
      name: 'Kundalini Lotus Core',
      itemId: CHAKRA_MEDALLION_ID,
      giveCommand: `/give @s ${CHAKRA_MEDALLION_ID}`,
    },
    {
      id: 'mahavira_sword',
      name: MAHAVIRA_SWORD_STATS.displayNameEn,
      itemId: MAHAVIRA_SWORD_ID,
      giveCommand: `/give @s ${MAHAVIRA_SWORD_ID}`,
    },
    ...SURYAPUTRA_PIECES.map((p) => ({
      id: `suryaputra_${p.slot}` as ChakraItemKey,
      name: p.nameEn,
      itemId: p.id,
      giveCommand: `/give @s ${p.id}`,
    })),
    ...DUNGEON_PROGRESSION_STAGES.map((s) => ({
      id: `upgrade_${s.dungeonId}` as ChakraItemKey,
      name: s.upgradeName,
      itemId: s.upgradeItemId,
      giveCommand: `/give @s ${s.upgradeItemId}`,
    })),
  ];

  return {
    filename: `${slug}.mcaddon`,
    bytes,
    blob,
    chakraCount: CHAKRAS.length,
    upgradeSealCount: DUNGEON_PROGRESSION_STAGES.length,
    dungeonStructureCount,
    lootTableCount,
    itemCount: CHAKRAS.length + 2 + SURYAPUTRA_PIECES.length + DUNGEON_PROGRESSION_STAGES.length,
    recipeCount,
    functionCount: functions.length,
    bossCount: 4,
    languages: ['en', 'hi'],
    compat: config.compat,
    commands,
    functions,
  };
}
