import type {
  BedrockLootEntry,
  BedrockLootTableFile,
  DungeonDifficulty,
  DungeonLootTier,
} from './autoDungeon';
import type { GameCompatMode } from './compat';
import { buildMcPack, type BuiltMcPack } from './mcpack';
import type { BlockLootTableResolver } from './nbt';
import { BLOCK_BY_ID } from './palette';
import type { VoxelGrid } from './voxelizer';

export type MythicDungeonId = 'shaiva' | 'vaishnava' | 'asura' | 'ancient';
export type MythicLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export interface MythicDifficultyLevelMeta {
  level: MythicLevel;
  rankName: string;
  tierGroup: DungeonDifficulty;
  accentHex: string;
  fortificationSummary: string;
  recommendedGear: string;
  bossHpMult: number;
  bossDmgMult: number;
  bossChestCount: number;
  dungeonChestCount: number;
  supplyBarrelCount: number;
  rollsRange: {
    boss: [number, number];
    dungeon: [number, number];
    supply: [number, number];
  };
  lootHighlights: {
    boss: string[];
    dungeon: string[];
    supply: string[];
  };
}

export const MYTHIC_LEVELS: readonly MythicLevel[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export const MYTHIC_DIFFICULTY_LEVELS: readonly MythicDifficultyLevelMeta[] = [
  {
    level: 1,
    rankName: 'Initiate',
    tierGroup: 'easy',
    accentHex: '#4ADE80',
    fortificationSummary: 'Base sanctuary, clean staircase & glowing portal gate',
    recommendedGear: 'Iron gear',
    bossHpMult: 1.0,
    bossDmgMult: 1.0,
    bossChestCount: 2,
    dungeonChestCount: 2,
    supplyBarrelCount: 2,
    rollsRange: { boss: [4, 6], dungeon: [4, 6], supply: [3, 5] },
    lootHighlights: {
      boss: ['Golden Apple ×1–2', 'Iron Armor (Ench.)', 'Diamond ×1–2', 'Emerald ×4–8'],
      dungeon: ['Iron Ingot ×3–6', 'Bread ×4–8', 'Torch ×8–16', 'Coal ×4–10'],
      supply: ['Oak Planks ×8–16', 'Arrow ×8–16', 'Cooked Beef ×2–4'],
    },
  },
  {
    level: 2,
    rankName: 'Seeker',
    tierGroup: 'easy',
    accentHex: '#34D399',
    fortificationSummary: 'Carved terrace balustrades & outer trail lanterns',
    recommendedGear: 'Iron / Enchanted Iron',
    bossHpMult: 1.25,
    bossDmgMult: 1.15,
    bossChestCount: 2,
    dungeonChestCount: 2,
    supplyBarrelCount: 2,
    rollsRange: { boss: [5, 7], dungeon: [5, 7], supply: [4, 5] },
    lootHighlights: {
      boss: ['Golden Apple ×2–3', 'Iron Sword (Ench.)', 'Diamond ×2–3', 'Book (Ench.)'],
      dungeon: ['Iron Ingot ×4–8', 'Gold Ingot ×3–6', 'Emerald ×2–5', 'XP Bottle ×2–4'],
      supply: ['Cooked Beef ×3–6', 'Torch ×10–18', 'Shield'],
    },
  },
  {
    level: 3,
    rankName: 'Acolyte',
    tierGroup: 'normal',
    accentHex: '#2DD4BF',
    fortificationSummary: 'Reinforced gatehouse pilasters & corner watch-braziers',
    recommendedGear: 'Enchanted Iron',
    bossHpMult: 1.5,
    bossDmgMult: 1.3,
    bossChestCount: 3,
    dungeonChestCount: 2,
    supplyBarrelCount: 2,
    rollsRange: { boss: [5, 8], dungeon: [5, 8], supply: [4, 6] },
    lootHighlights: {
      boss: ['Diamond ×2–4', 'Diamond Sword', 'Golden Apple ×2–4', 'Ender Pearl ×2–4'],
      dungeon: ['Gold Ingot ×4–9', 'Iron Armor (Ench.)', 'Emerald ×4–8', 'Lapis ×6–12'],
      supply: ['Bread ×6–10', 'Arrow ×12–24', 'Iron Pickaxe'],
    },
  },
  {
    level: 4,
    rankName: 'Warden',
    tierGroup: 'normal',
    accentHex: '#38BDF8',
    fortificationSummary: 'Stepped wing buttresses, side shrine arches & inner cover pillars',
    recommendedGear: 'Diamond gear',
    bossHpMult: 1.8,
    bossDmgMult: 1.45,
    bossChestCount: 3,
    dungeonChestCount: 2,
    supplyBarrelCount: 2,
    rollsRange: { boss: [6, 8], dungeon: [6, 8], supply: [4, 6] },
    lootHighlights: {
      boss: ['Diamond Armor (Ench.)', 'Diamond ×3–5', 'Golden Carrot ×6–10', 'Book (Lv.20)'],
      dungeon: ['Diamond ×1–3', 'Golden Apple ×1–2', 'XP Bottle ×4–8', 'Obsidian ×3–6'],
      supply: ['Golden Carrot ×4–8', 'Arrow ×16–28', 'Ender Pearl ×2–3'],
    },
  },
  {
    level: 5,
    rankName: 'Champion',
    tierGroup: 'hard',
    accentHex: '#60A5FA',
    fortificationSummary: 'Chained aerial relay pylons & elemental trim inlay bands',
    recommendedGear: 'Enchanted Diamond',
    bossHpMult: 2.15,
    bossDmgMult: 1.65,
    bossChestCount: 3,
    dungeonChestCount: 4,
    supplyBarrelCount: 2,
    rollsRange: { boss: [6, 9], dungeon: [6, 9], supply: [5, 7] },
    lootHighlights: {
      boss: ['Diamond Gear (Lv.24)', 'Netherite Scrap ×1–2', 'Diamond ×4–7', 'Golden Apple ×3–5'],
      dungeon: ['Diamond ×2–4', 'Emerald ×6–12', 'Book (Lv.22)', 'Obsidian ×4–8'],
      supply: ['Golden Carrot ×6–12', 'XP Bottle ×4–8', 'Glowstone ×6–12'],
    },
  },
  {
    level: 6,
    rankName: 'Vanquisher',
    tierGroup: 'hard',
    accentHex: '#818CF8',
    fortificationSummary: 'Double-tier flanking shrines, recessed lancets & treasure alcoves',
    recommendedGear: 'Prot II–III Diamond',
    bossHpMult: 2.55,
    bossDmgMult: 1.85,
    bossChestCount: 3,
    dungeonChestCount: 4,
    supplyBarrelCount: 2,
    rollsRange: { boss: [7, 10], dungeon: [7, 9], supply: [5, 7] },
    lootHighlights: {
      boss: ['Netherite Scrap ×2–3', 'Enchanted Diamond', 'Totem of Undying', 'Emerald ×8–16'],
      dungeon: ['Diamond ×3–5', 'Golden Apple ×2–4', 'XP Bottle ×6–10', 'Quartz ×10–20'],
      supply: ['Arrow ×20–36', 'Ender Pearl ×3–6', 'Brewing Ingredients'],
    },
  },
  {
    level: 7,
    rankName: 'Ascendant',
    tierGroup: 'hard',
    accentHex: '#A78BFA',
    fortificationSummary: 'Outer sentinel obelisks, rune-rimmed gates & vertical energy conduits',
    recommendedGear: 'Prot IV Diamond',
    bossHpMult: 3.0,
    bossDmgMult: 2.1,
    bossChestCount: 4,
    dungeonChestCount: 4,
    supplyBarrelCount: 3,
    rollsRange: { boss: [7, 11], dungeon: [7, 10], supply: [5, 8] },
    lootHighlights: {
      boss: ['Netherite Ingot ×1', 'God Apple (rare)', 'Diamond ×5–9', 'Book (Lv.28)'],
      dungeon: ['Netherite Scrap ×1–2', 'Diamond ×3–6', 'Golden Apple ×3–5', 'Beacon (rare)'],
      supply: ['Golden Carrot ×8–14', 'XP Bottle ×6–12', 'Obsidian ×6–12'],
    },
  },
  {
    level: 8,
    rankName: 'Sovereign',
    tierGroup: 'hardcore',
    accentHex: '#E879F9',
    fortificationSummary: 'Elevated corner citadel crowns, dual chains & ceremonial arena rings',
    recommendedGear: 'Netherite / Prot IV',
    bossHpMult: 3.55,
    bossDmgMult: 2.35,
    bossChestCount: 4,
    dungeonChestCount: 4,
    supplyBarrelCount: 3,
    rollsRange: { boss: [8, 12], dungeon: [8, 10], supply: [6, 8] },
    lootHighlights: {
      boss: ['Netherite Ingot ×1–2', 'Totem of Undying', 'God Apple ×1', 'Diamond Block ×1–2'],
      dungeon: ['Netherite Scrap ×2–3', 'Diamond ×4–8', 'Book (Lv.30)', 'Ender Pearl ×4–8'],
      supply: ['Golden Apple ×2–4', 'Arrow ×28–48', 'XP Bottle ×8–14'],
    },
  },
  {
    level: 9,
    rankName: 'Demigod',
    tierGroup: 'hardcore',
    accentHex: '#F97316',
    fortificationSummary: 'Apex crown horns/halo expansion, twin high sky-monoliths & vault dais',
    recommendedGear: 'Maxed Netherite',
    bossHpMult: 4.2,
    bossDmgMult: 2.65,
    bossChestCount: 5,
    dungeonChestCount: 4,
    supplyBarrelCount: 4,
    rollsRange: { boss: [9, 13], dungeon: [8, 12], supply: [6, 9] },
    lootHighlights: {
      boss: ['Netherite Ingot ×2–3', 'God Apple ×1–2', 'Totem of Undying', 'Nether Star'],
      dungeon: ['Netherite Ingot ×1', 'Diamond Block ×1–2', 'Enchanted Diamond', 'XP Bottle ×10–16'],
      supply: ['Golden Apple ×3–6', 'Golden Carrot ×12–20', 'Obsidian ×8–16'],
    },
  },
  {
    level: 10,
    rankName: 'Mythic',
    tierGroup: 'hardcore',
    accentHex: '#EF4444',
    fortificationSummary: 'Legendary peak: diamond/netherite/gold apex crown, outer spires & glowing core',
    recommendedGear: 'Full Mythic Squad',
    bossHpMult: 5.0,
    bossDmgMult: 3.0,
    bossChestCount: 5,
    dungeonChestCount: 4,
    supplyBarrelCount: 4,
    rollsRange: { boss: [10, 14], dungeon: [9, 13], supply: [7, 10] },
    lootHighlights: {
      boss: ['Netherite Ingot ×3–4', 'God Apple ×2–3', 'Totem ×1–2', 'Nether Star & Beacon'],
      dungeon: ['Netherite Ingot ×1–2', 'Diamond Block ×2–3', 'Book (Lv.30+)', 'Totem (rare)'],
      supply: ['Golden Apple ×4–8', 'XP Bottle ×12–20', 'Diamond ×4–8'],
    },
  },
];

export const MYTHIC_LEVEL_META_BY_NUM: Record<MythicLevel, MythicDifficultyLevelMeta> =
  Object.fromEntries(MYTHIC_DIFFICULTY_LEVELS.map((m) => [m.level, m])) as Record<
    MythicLevel,
    MythicDifficultyLevelMeta
  >;

export function clampMythicLevel(input: number | undefined): MythicLevel {
  const n = Math.round(Number.isFinite(input) ? Number(input) : 1);
  return Math.max(1, Math.min(10, n)) as MythicLevel;
}

export function mapDifficultyToMythicLevel(difficulty: DungeonDifficulty): MythicLevel {
  switch (difficulty) {
    case 'easy':
      return 2;
    case 'normal':
      return 4;
    case 'hard':
      return 7;
    case 'hardcore':
      return 10;
  }
}

export function getMythicLootTablePath(tier: DungeonLootTier, level: MythicLevel): string {
  return `loot_tables/chests/bs_mythic_${tier}_lv${level}.json`;
}

export interface MythicDungeonMeta {
  id: MythicDungeonId;
  name: string;
  subtitle: string;
  accentHex: string;
  glowHex: string;
  tagline: string;
  highlights: string[];
  /** CSS background-position matching that quadrant of the user's reference collage */
  referencePosition: string;
  /** Safe slice height for inspecting the hollow interior boss arena */
  interiorSliceY: number;
}

export const MYTHIC_REFERENCE_IMAGE =
  '/assets/aistudio/file_000000001a2492118c82abbfd2fd32d2_23e68459.png';

export const MYTHIC_DUNGEONS: MythicDungeonMeta[] = [
  {
    id: 'shaiva',
    name: 'Shaiva Dungeon',
    subtitle: 'Abode of Mahadev',
    accentHex: '#38BDF8',
    glowHex: '#0EA5E9',
    tagline:
      'Sharp alpine snow-and-calcite cathedral with jagged basalt ridges, twin foaming waterfalls, razor-edged Trishul spires, a cyan pediment gate, and a double-rim crescent moon sanctum.',
    highlights: [
      'Jagged snow/calcite peaks & blue-ice glacier veins',
      'Twin sharp Trishuls with diamond/sea-lantern tips',
      'Carved cyan pediment gateway & vaulted arena',
      '10-level progressive fortification (Lv.1 → Lv.10)',
    ],
    referencePosition: '2% 8%',
    interiorSliceY: 18,
  },
  {
    id: 'vaishnava',
    name: 'Vaishnava Dungeon',
    subtitle: 'Realm of Lord Vishnu',
    accentHex: '#F59E0B',
    glowHex: '#FBBF24',
    tagline:
      'Royal circular golden citadel ringed by double-tier quartz colonnades, oxidized copper lotus inlays, tiered waterfalls, twin floating vimana shrines, and a 12-spoke Sudarshana Chakra halo.',
    highlights: [
      'Circular quartz, gold & turquoise copper citadel',
      'Sharp 12-spoke Sudarshana Chakra halo crown',
      'Twin floating vimana temple shrines on chains',
      '10-level progressive fortification (Lv.1 → Lv.10)',
    ],
    referencePosition: '98% 8%',
    interiorSliceY: 18,
  },
  {
    id: 'asura',
    name: 'Asura Dungeon',
    subtitle: 'Fortress of the Asuras',
    accentHex: '#EF4444',
    glowHex: '#F97316',
    tagline:
      'Brutalist obsidian and red nether brick citadel split by a roaring molten cascade, buttressed battlements, massive stepped horned crown, and chain-tethered floating watchtowers.',
    highlights: [
      'Roaring molten magma waterfall & caldera moat',
      'Gothic horned obsidian-netherite crown spire',
      'Heavy iron chains tethering floating war towers',
      '10-level progressive fortification (Lv.1 → Lv.10)',
    ],
    referencePosition: '2% 82%',
    interiorSliceY: 17,
  },
  {
    id: 'ancient',
    name: 'Ancient Dungeon',
    subtitle: 'Forgotten Secrets',
    accentHex: '#A855F7',
    glowHex: '#C084FC',
    tagline:
      'High-contrast deepslate, calcite & crying obsidian ruins crowned by a ribbed cylindrical observatory dome, massive concentric purple void portal, and chained floating amethyst obelisks.',
    highlights: [
      'Multi-ring glowing purple void portal gateway',
      'Ribbed cylindrical observatory dome & astrolabe',
      'Chained floating amethyst monolith obelisks',
      '10-level progressive fortification (Lv.1 → Lv.10)',
    ],
    referencePosition: '98% 82%',
    interiorSliceY: 17,
  },
];

export const MYTHIC_DUNGEON_BY_ID: Record<MythicDungeonId, MythicDungeonMeta> =
  Object.fromEntries(MYTHIC_DUNGEONS.map((d) => [d.id, d])) as Record<
    MythicDungeonId,
    MythicDungeonMeta
  >;

export interface MythicChestPlacement {
  x: number;
  y: number;
  z: number;
  tier: DungeonLootTier;
  blockId: 'minecraft:chest' | 'minecraft:barrel';
}

export interface GeneratedMythicDungeon {
  id: MythicDungeonId;
  meta: MythicDungeonMeta;
  level: MythicLevel;
  levelMeta: MythicDifficultyLevelMeta;
  difficulty: DungeonDifficulty;
  grid: VoxelGrid;
  arenaCenter: { x: number; y: number; z: number };
  chestPlacements: MythicChestPlacement[];
  bossChestCount: number;
  summaryText: string;
  lootTableResolver: BlockLootTableResolver;
}

export interface MythicDungeonOptions {
  id: MythicDungeonId;
  /** 1..10 progressive difficulty level (preferred). */
  level?: MythicLevel | number;
  /** Legacy difficulty fallback (maps Easy→2, Normal→4, Hard→7, Hardcore→10). */
  difficulty?: DungeonDifficulty;
  includeLoot?: boolean;
}

// Crisp single-structure Bedrock cap is 64×256×64 — 63×64×63 maximizes horizontal symmetry & vertical grandeur!
const SIZE_X = 63;
const SIZE_Y = 64;
const SIZE_Z = 63;
const CX = 31;
const CZ = 31;

function hashNoise(x: number, y: number, z: number, seed: number): number {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647 + seed * 1274126177) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Smooth coherent wave field in [0..1] for crisp natural drifts, moss & magma rivers. */
function coherentField(x: number, z: number, seed: number): number {
  const s = seed * 0.37;
  const v =
    Math.sin(x * 0.22 + s) * Math.cos(z * 0.2 - s * 0.6) * 0.55 +
    Math.sin((x + z) * 0.13 + s * 1.4) * 0.3 +
    Math.cos((x - z) * 0.18 - s * 0.8) * 0.15;
  return (v + 1) * 0.5;
}

function safeBlockId(id: string): string {
  return BLOCK_BY_ID[id] ? id : 'minecraft:stone_bricks';
}

function itemEntry(
  name: string,
  weight: number,
  min: number,
  max: number,
  enchantLevels?: [number, number]
): BedrockLootEntry {
  const functions: NonNullable<BedrockLootEntry['functions']> = [];
  if (min !== 1 || max !== 1) {
    functions.push({ function: 'set_count', count: { min, max } });
  }
  if (enchantLevels) {
    functions.push({
      function: 'enchant_with_levels',
      levels: { min: enchantLevels[0], max: enchantLevels[1] },
      treasure: true,
    });
  }
  return {
    type: 'item',
    name,
    weight,
    ...(functions.length > 0 ? { functions } : {}),
  };
}

/** Generates valid Bedrock loot tables for ONE Mythic level (3 tiers: boss, dungeon, supply). */
export function generateMythicLevelLootTables(level: MythicLevel): BedrockLootTableFile[] {
  const meta = MYTHIC_LEVEL_META_BY_NUM[clampMythicLevel(level)];
  const lv = meta.level;
  const enchMin = Math.min(30, 6 + lv * 2);
  const enchMax = Math.min(40, 12 + lv * 3);

  const bossEntries: BedrockLootEntry[] = [
    itemEntry('minecraft:golden_apple', 14, Math.max(1, Math.floor(lv / 2)), Math.max(2, lv)),
    itemEntry('minecraft:diamond', 14, Math.max(1, Math.floor(lv * 0.6)), Math.max(2, lv + 1)),
    itemEntry('minecraft:emerald', 12, 2 + lv, 5 + lv * 2),
    itemEntry('minecraft:book', 10, 1, 1, [enchMin, enchMax]),
  ];
  if (lv <= 3) {
    bossEntries.push(
      itemEntry('minecraft:iron_sword', 10, 1, 1, [enchMin, enchMax]),
      itemEntry('minecraft:iron_chestplate', 10, 1, 1, [enchMin, enchMax]),
      itemEntry('minecraft:gold_ingot', 12, 4, 8 + lv)
    );
  }
  if (lv >= 3) {
    bossEntries.push(
      itemEntry('minecraft:diamond_sword', 10, 1, 1, [enchMin, enchMax]),
      itemEntry('minecraft:diamond_chestplate', 9, 1, 1, [enchMin, enchMax]),
      itemEntry('minecraft:ender_pearl', 10, 2, 2 + Math.floor(lv / 2))
    );
  }
  if (lv >= 5) {
    bossEntries.push(
      itemEntry('minecraft:netherite_scrap', 10, Math.max(1, Math.floor((lv - 3) / 2)), Math.max(2, Math.floor(lv / 2)))
    );
  }
  if (lv >= 6) {
    bossEntries.push(itemEntry('minecraft:totem_of_undying', 7 + (lv >= 9 ? 5 : 0), 1, lv >= 10 ? 2 : 1));
  }
  if (lv >= 7) {
    bossEntries.push(
      itemEntry('minecraft:netherite_ingot', 8 + (lv - 7) * 3, Math.max(1, Math.floor((lv - 6) / 2)), Math.max(1, lv - 6)),
      itemEntry('minecraft:enchanted_golden_apple', 6 + (lv - 7) * 2, 1, Math.max(1, lv - 7))
    );
  }
  if (lv >= 8) {
    bossEntries.push(itemEntry('minecraft:diamond_block', 9, 1, lv >= 10 ? 3 : 2));
  }
  if (lv >= 9) {
    bossEntries.push(
      itemEntry('minecraft:nether_star', 6 + (lv === 10 ? 4 : 0), 1, 1),
      itemEntry('minecraft:beacon', 4 + (lv === 10 ? 3 : 0), 1, 1)
    );
  }

  const dungeonEntries: BedrockLootEntry[] = [
    itemEntry('minecraft:iron_ingot', 16, 3 + Math.floor(lv / 2), 6 + lv),
    itemEntry('minecraft:gold_ingot', 14, 2 + Math.floor(lv / 2), 5 + lv),
    itemEntry('minecraft:emerald', 12, 2 + Math.floor(lv / 2), 5 + lv),
    itemEntry('minecraft:experience_bottle', 12, 2 + Math.floor(lv / 2), 4 + lv),
    itemEntry('minecraft:bread', 12, 3, 6 + lv),
    itemEntry('minecraft:lapis_lazuli', 10, 4, 8 + lv),
  ];
  if (lv >= 3) {
    dungeonEntries.push(
      itemEntry('minecraft:golden_apple', 10, 1, Math.max(2, Math.floor(lv / 2))),
      itemEntry('minecraft:obsidian', 10, 3, 4 + lv)
    );
  }
  if (lv >= 4) {
    dungeonEntries.push(itemEntry('minecraft:diamond', 12, 1 + Math.floor(lv / 4), 2 + Math.floor(lv / 2)));
  }
  if (lv >= 5) {
    dungeonEntries.push(itemEntry('minecraft:book', 10, 1, 1, [enchMin - 2, enchMax - 2]));
  }
  if (lv >= 7) {
    dungeonEntries.push(itemEntry('minecraft:netherite_scrap', 8, 1, Math.max(2, Math.floor((lv - 4) / 2))));
  }
  if (lv >= 9) {
    dungeonEntries.push(
      itemEntry('minecraft:netherite_ingot', 7, 1, lv === 10 ? 2 : 1),
      itemEntry('minecraft:diamond_block', 8, 1, lv === 10 ? 3 : 2)
    );
  }

  const supplyEntries: BedrockLootEntry[] = [
    itemEntry('minecraft:cooked_beef', 16, 3, 5 + lv),
    itemEntry('minecraft:torch', 16, 8, 12 + lv * 2),
    itemEntry('minecraft:arrow', 16, 8 + lv * 2, 16 + lv * 3),
    itemEntry('minecraft:oak_planks', 12, 8, 16 + lv),
    itemEntry('minecraft:iron_ingot', 12, 2, 4 + Math.floor(lv / 2)),
  ];
  if (lv >= 4) {
    supplyEntries.push(
      itemEntry('minecraft:golden_carrot', 14, 4, 6 + lv),
      itemEntry('minecraft:ender_pearl', 10, 2, 2 + Math.floor(lv / 2))
    );
  }
  if (lv >= 7) {
    supplyEntries.push(
      itemEntry('minecraft:golden_apple', 10, 1 + Math.floor((lv - 6) / 2), 2 + Math.floor(lv / 2)),
      itemEntry('minecraft:experience_bottle', 12, 6, 8 + lv)
    );
  }
  if (lv >= 9) {
    supplyEntries.push(itemEntry('minecraft:diamond', 8, 2, 4 + (lv === 10 ? 4 : 0)));
  }

  const mkFile = (
    tier: DungeonLootTier,
    rolls: [number, number],
    entries: BedrockLootEntry[],
    highlights: string[]
  ): BedrockLootTableFile => {
    const json = {
      pools: [
        {
          rolls: { min: rolls[0], max: rolls[1] },
          entries,
        },
      ],
    };
    return {
      tier,
      path: getMythicLootTablePath(tier, lv),
      rollsText: `${rolls[0]}–${rolls[1]} rolls`,
      summaryItems: highlights,
      json,
      content: JSON.stringify(json, null, 2),
    };
  };

  return [
    mkFile('boss', meta.rollsRange.boss, bossEntries, meta.lootHighlights.boss),
    mkFile('dungeon', meta.rollsRange.dungeon, dungeonEntries, meta.lootHighlights.dungeon),
    mkFile('supply', meta.rollsRange.supply, supplyEntries, meta.lootHighlights.supply),
  ];
}

/** Generates ALL 30 Bedrock loot tables (10 levels × 3 tiers) bundled inside a single Mythic .mcpack! */
export function generateAllMythicLootTables(): BedrockLootTableFile[] {
  const all: BedrockLootTableFile[] = [];
  for (const lv of MYTHIC_LEVELS) {
    all.push(...generateMythicLevelLootTables(lv));
  }
  return all;
}

class MythicBuilder {
  readonly sizeX = SIZE_X;
  readonly sizeY = SIZE_Y;
  readonly sizeZ = SIZE_Z;
  private cells = new Int32Array(SIZE_X * SIZE_Y * SIZE_Z).fill(-1);
  private palette: string[] = [];
  private paletteMap = new Map<string, number>();
  private lootMap = new Map<string, MythicChestPlacement>();

  private idx(x: number, y: number, z: number): number {
    return (x * this.sizeY + y) * this.sizeZ + z;
  }

  private paletteIndex(blockId: string): number {
    const clean = safeBlockId(blockId);
    const existing = this.paletteMap.get(clean);
    if (existing !== undefined) return existing;
    const next = this.palette.length;
    this.palette.push(clean);
    this.paletteMap.set(clean, next);
    return next;
  }

  inBounds(x: number, y: number, z: number): boolean {
    return x >= 0 && x < this.sizeX && y >= 0 && y < this.sizeY && z >= 0 && z < this.sizeZ;
  }

  set(x: number, y: number, z: number, blockId: string): void {
    const rx = Math.round(x);
    const ry = Math.round(y);
    const rz = Math.round(z);
    if (!this.inBounds(rx, ry, rz)) return;
    this.cells[this.idx(rx, ry, rz)] = this.paletteIndex(blockId);
  }

  clear(x: number, y: number, z: number): void {
    const rx = Math.round(x);
    const ry = Math.round(y);
    const rz = Math.round(z);
    if (!this.inBounds(rx, ry, rz)) return;
    this.cells[this.idx(rx, ry, rz)] = -1;
    this.lootMap.delete(`${rx},${ry},${rz}`);
  }

  fillBox(
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    blockId: string
  ): void {
    const minX = Math.max(0, Math.round(Math.min(x0, x1)));
    const maxX = Math.min(this.sizeX - 1, Math.round(Math.max(x0, x1)));
    const minY = Math.max(0, Math.round(Math.min(y0, y1)));
    const maxY = Math.min(this.sizeY - 1, Math.round(Math.max(y0, y1)));
    const minZ = Math.max(0, Math.round(Math.min(z0, z1)));
    const maxZ = Math.min(this.sizeZ - 1, Math.round(Math.max(z0, z1)));
    const pi = this.paletteIndex(blockId);
    for (let x = minX; x <= maxX; x++) {
      for (let y = minY; y <= maxY; y++) {
        for (let z = minZ; z <= maxZ; z++) {
          this.cells[this.idx(x, y, z)] = pi;
        }
      }
    }
  }

  carveBox(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): void {
    const minX = Math.max(0, Math.round(Math.min(x0, x1)));
    const maxX = Math.min(this.sizeX - 1, Math.round(Math.max(x0, x1)));
    const minY = Math.max(0, Math.round(Math.min(y0, y1)));
    const maxY = Math.min(this.sizeY - 1, Math.round(Math.max(y0, y1)));
    const minZ = Math.max(0, Math.round(Math.min(z0, z1)));
    const maxZ = Math.min(this.sizeZ - 1, Math.round(Math.max(z0, z1)));
    for (let x = minX; x <= maxX; x++) {
      for (let y = minY; y <= maxY; y++) {
        for (let z = minZ; z <= maxZ; z++) {
          this.cells[this.idx(x, y, z)] = -1;
          this.lootMap.delete(`${x},${y},${z}`);
        }
      }
    }
  }

  cylinder(
    cx: number,
    cz: number,
    y0: number,
    y1: number,
    radius: number,
    blockId: string,
    innerRadius = -1
  ): void {
    const r = Math.ceil(radius);
    const minY = Math.max(0, Math.round(Math.min(y0, y1)));
    const maxY = Math.min(this.sizeY - 1, Math.round(Math.max(y0, y1)));
    for (let dx = -r; dx <= r; dx++) {
      for (let dz = -r; dz <= r; dz++) {
        const d = Math.hypot(dx, dz);
        if (d <= radius && d >= innerRadius) {
          for (let y = minY; y <= maxY; y++) {
            this.set(cx + dx, y, cz + dz, blockId);
          }
        }
      }
    }
  }

  carveCylinder(cx: number, cz: number, y0: number, y1: number, radius: number): void {
    const r = Math.ceil(radius);
    for (let dx = -r; dx <= r; dx++) {
      for (let dz = -r; dz <= r; dz++) {
        if (Math.hypot(dx, dz) <= radius) {
          for (let y = Math.round(y0); y <= Math.round(y1); y++) {
            this.clear(cx + dx, y, cz + dz);
          }
        }
      }
    }
  }

  drawLine(
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    blockId: string,
    alternateBlock?: string
  ): void {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), 1);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = Math.round(x0 + (x1 - x0) * t);
      const y = Math.round(y0 + (y1 - y0) * t);
      const z = Math.round(z0 + (z1 - z0) * t);
      this.set(x, y, z, alternateBlock && i % 2 === 1 ? alternateBlock : blockId);
    }
  }

  /** Sharp sculpted floating island with layered strata & tapering spire tip. */
  placeFloatingIslet(
    cx: number,
    topY: number,
    cz: number,
    radiusX: number,
    depth: number,
    capBlock: string,
    bodyBlock: string,
    tipBlock: string,
    seed: number
  ): void {
    const r = Math.ceil(radiusX + 1);
    for (let dx = -r; dx <= r; dx++) {
      for (let dz = -r; dz <= r; dz++) {
        const d = Math.hypot(dx, dz) / radiusX;
        const n = hashNoise(cx + dx, topY, cz + dz, seed) * 0.2 - 0.08;
        if (d + n > 1) continue;
        const h = Math.max(1, Math.round(Math.pow(Math.max(0, 1 - (d + n)), 0.85) * depth));
        for (let dy = 0; dy <= h; dy++) {
          const y = topY - dy;
          if (dy === 0) this.set(cx + dx, y, cz + dz, capBlock);
          else if (dy >= h - 1) this.set(cx + dx, y, cz + dz, tipBlock);
          else this.set(cx + dx, y, cz + dz, bodyBlock);
        }
      }
    }
  }

  /** Draws a bold stepped architectural sentinel pylon with beveled plinth, collar rings & sharp finial. */
  placeSentinelSpire(
    x: number,
    baseY: number,
    z: number,
    height: number,
    baseBlock: string,
    shaftBlock: string,
    trimBlock: string,
    glowBlock: string
  ): void {
    // 3×3 stepped pedestal plinth with bevel collar
    this.fillBox(x - 1, baseY, z - 1, x + 1, baseY + 1, z + 1, baseBlock);
    this.set(x - 1, baseY + 1, z - 1, trimBlock);
    this.set(x + 1, baseY + 1, z - 1, trimBlock);
    this.set(x - 1, baseY + 1, z + 1, trimBlock);
    this.set(x + 1, baseY + 1, z + 1, trimBlock);
    this.fillBox(x - 1, baseY + 2, z - 1, x + 1, baseY + 2, z + 1, trimBlock);
    this.clear(x - 1, baseY + 2, z - 1);
    this.clear(x + 1, baseY + 2, z - 1);
    this.clear(x - 1, baseY + 2, z + 1);
    this.clear(x + 1, baseY + 2, z + 1);

    // Core shaft with mid-tier collar ring & cardinal glow slits
    this.fillBox(x, baseY + 2, z, x, baseY + height, z, shaftBlock);
    const midY = baseY + Math.max(4, Math.floor(height * 0.55));
    this.set(x - 1, midY, z, trimBlock);
    this.set(x + 1, midY, z, trimBlock);
    this.set(x, midY, z - 1, trimBlock);
    this.set(x, midY, z + 1, trimBlock);
    this.set(x, midY, z, glowBlock);
    if (height >= 10) {
      const upperY = baseY + Math.floor(height * 0.8);
      this.set(x - 1, upperY, z, trimBlock);
      this.set(x + 1, upperY, z, trimBlock);
      this.set(x, upperY, z - 1, trimBlock);
      this.set(x, upperY, z + 1, trimBlock);
      this.set(x, upperY - 1, z, glowBlock);
    }

    // Crown lantern collar & tapered finial
    this.set(x - 1, baseY + height - 1, z, baseBlock);
    this.set(x + 1, baseY + height - 1, z, baseBlock);
    this.set(x, baseY + height - 1, z - 1, baseBlock);
    this.set(x, baseY + height - 1, z + 1, baseBlock);
    this.set(x, baseY + height + 1, z, trimBlock);
    this.set(x, baseY + height + 2, z, glowBlock);
    this.set(x, baseY + height + 3, z, 'minecraft:end_rod');
  }

  placeChest(
    x: number,
    y: number,
    z: number,
    tier: DungeonLootTier,
    includeLoot: boolean,
    blockId: 'minecraft:chest' | 'minecraft:barrel' = 'minecraft:chest'
  ): void {
    if (!includeLoot) return;
    const rx = Math.round(x);
    const ry = Math.round(y);
    const rz = Math.round(z);
    if (!this.inBounds(rx, ry, rz)) return;
    this.set(rx, ry, rz, blockId);
    this.lootMap.set(`${rx},${ry},${rz}`, { x: rx, y: ry, z: rz, tier, blockId });
  }

  /** Sharp beveled portal archway with stepped pediment cap and glowing interior rim. */
  placeArchPortal(
    cx: number,
    baseY: number,
    z: number,
    halfW: number,
    height: number,
    frameBlock: string,
    accentBlock: string,
    coreBlock: string,
    glowBlock: string,
    capTrimBlock?: string
  ): void {
    for (let dx = -halfW - 2; dx <= halfW + 2; dx++) {
      for (let dy = 0; dy <= height + 2; dy++) {
        const ax = Math.abs(dx);
        const isArchTop = dy >= height - halfW + 1;
        const archR = isArchTop ? Math.hypot(dx, dy - (height - halfW + 1)) : ax;
        const outerLimit = isArchTop ? halfW + 1.9 : halfW + 1.7;
        const innerLimit = isArchTop ? halfW - 0.15 : halfW - 0.2;

        if (archR <= outerLimit && archR >= innerLimit) {
          this.set(cx + dx, baseY + dy, z, (ax + dy) % 3 === 0 ? accentBlock : frameBlock);
          this.set(cx + dx, baseY + dy, z - 1, frameBlock);
          if (ax >= halfW + 1 && dy % 4 === 0) {
            this.set(cx + dx, baseY + dy, z + 1, accentBlock);
          }
        } else if (archR < innerLimit && dy >= 0) {
          const edge = archR > innerLimit - 1.15;
          this.set(cx + dx, baseY + dy, z, edge ? glowBlock : coreBlock);
        }
      }
    }
    // Crisp triangular pediment crowning the gateway
    if (capTrimBlock) {
      for (let step = 0; step <= 3; step++) {
        const hw = halfW + 2 - step;
        this.fillBox(cx - hw, baseY + height + 2 + step, z + 1, cx + hw, baseY + height + 2 + step, z - 1, step === 3 ? glowBlock : capTrimBlock);
      }
    }
  }

  /**
   * Stamps the exact level-scaled chest/barrel count for Lv.1–10 onto guaranteed walkable pedestals
   * inside each dungeon's arena & side alcoves.
   */
  placeScaledLoot(
    bossSpots: readonly [number, number, number][],
    dungeonSpots: readonly [number, number, number][],
    supplySpots: readonly [number, number, number][],
    levelMeta: MythicDifficultyLevelMeta,
    includeLoot: boolean
  ): void {
    for (let i = 0; i < Math.min(levelMeta.bossChestCount, bossSpots.length); i++) {
      const [x, y, z] = bossSpots[i];
      this.placeChest(x, y, z, 'boss', includeLoot, 'minecraft:chest');
    }
    for (let i = 0; i < Math.min(levelMeta.dungeonChestCount, dungeonSpots.length); i++) {
      const [x, y, z] = dungeonSpots[i];
      this.placeChest(x, y, z, 'dungeon', includeLoot, 'minecraft:chest');
    }
    for (let i = 0; i < Math.min(levelMeta.supplyBarrelCount, supplySpots.length); i++) {
      const [x, y, z] = supplySpots[i];
      this.placeChest(x, y, z, 'supply', includeLoot, 'minecraft:barrel');
    }
  }

  finalize(level: MythicLevel): {
    grid: VoxelGrid;
    chestPlacements: MythicChestPlacement[];
    lootTableResolver: BlockLootTableResolver;
  } {
    const counts: Record<string, number> = {};
    let blockCount = 0;
    for (let i = 0; i < this.cells.length; i++) {
      const p = this.cells[i];
      if (p < 0) continue;
      const id = this.palette[p];
      counts[id] = (counts[id] ?? 0) + 1;
      blockCount++;
    }

    const bpCells: (string | null)[] = new Array(this.sizeX * this.sizeZ).fill(null);
    for (let z = 0; z < this.sizeZ; z++) {
      for (let x = 0; x < this.sizeX; x++) {
        for (let y = this.sizeY - 1; y >= 0; y--) {
          const p = this.cells[this.idx(x, y, z)];
          if (p >= 0) {
            bpCells[z * this.sizeX + x] = this.palette[p];
            break;
          }
        }
      }
    }

    const chestPlacements = Array.from(this.lootMap.values());
    const lootTableResolver: BlockLootTableResolver = (x, y, z, blockId) => {
      const hit = this.lootMap.get(`${x},${y},${z}`);
      if (!hit) return null;
      if (blockId !== 'minecraft:chest' && blockId !== 'minecraft:barrel') return null;
      return getMythicLootTablePath(hit.tier, level);
    };

    return {
      grid: {
        sizeX: this.sizeX,
        sizeY: this.sizeY,
        sizeZ: this.sizeZ,
        cells: this.cells,
        palette: this.palette,
        blockCount,
        hollowedCount: 0,
        counts,
        blueprint: {
          width: this.sizeX,
          height: this.sizeZ,
          cells: bpCells,
        },
      },
      chestPlacements,
      lootTableResolver,
    };
  }
}

// ---------------------------------------------------------------------------
// 1. SHAIVA DUNGEON — Sharp Alpine Mahadev Cathedral, Trishuls & Crescent Moon
// ---------------------------------------------------------------------------
function buildShaivaDungeon(
  b: MythicBuilder,
  lv: MythicLevel,
  levelMeta: MythicDifficultyLevelMeta,
  includeLoot: boolean
): void {
  const apexTrim = lv >= 9 ? 'minecraft:diamond_block' : lv >= 5 ? 'minecraft:quartz_block' : 'minecraft:calcite';
  const highMetal = lv >= 9 ? 'minecraft:diamond_block' : lv >= 6 ? 'minecraft:iron_block' : 'minecraft:polished_diorite';

  // Sculpted sharp alpine massif & crisp glacial snow-and-calcite rear peaks
  for (let x = 1; x < SIZE_X - 1; x++) {
    for (let z = 1; z < SIZE_Z - 1; z++) {
      const d = Math.hypot((x - CX) / 29, (z - (CZ + 1)) / 27);
      const n = (coherentField(x, z, 101) - 0.5) * 0.22;
      if (d + n > 1.03) continue;

      let h = Math.round(Math.max(1, (1 - d) * 6.5));
      // Sharper faceted alpine peak cones behind the cathedral (balanced left & right ridges)
      const leftPeak = Math.pow(Math.max(0, 1 - Math.hypot((x - 9) / 13, (z - 14) / 14)), 1.2) * 31;
      const rightPeak = Math.pow(Math.max(0, 1 - Math.hypot((x - 53) / 13, (z - 13) / 13)), 1.22) * 29;
      const backPeak = Math.pow(Math.max(0, 1 - Math.hypot((x - CX) / 18, (z - 6) / 10)), 1.18) * 35;
      const ridge = Math.max(leftPeak, rightPeak, backPeak);
      if (ridge > 1) {
        h = Math.max(h, Math.round(ridge + coherentField(x * 1.4, z * 1.4, 102) * 2.5));
      }

      const drift = coherentField(x * 0.85, z * 0.85, 103);
      for (let y = 0; y <= Math.min(SIZE_Y - 1, h); y++) {
        if (y === h && h >= 10) {
          b.set(x, y, z, drift > 0.3 ? 'minecraft:snow' : 'minecraft:calcite');
        } else if (y >= h - 1 && h >= 7) {
          b.set(x, y, z, drift > 0.5 ? 'minecraft:snow' : drift > 0.24 ? 'minecraft:blue_ice' : 'minecraft:packed_ice');
        } else if (y === h) {
          b.set(x, y, z, drift > 0.42 ? 'minecraft:snow' : drift > 0.22 ? 'minecraft:polished_andesite' : 'minecraft:stone_bricks');
        } else if (y > h - 3) {
          b.set(x, y, z, 'minecraft:basalt');
        } else {
          b.set(x, y, z, 'minecraft:deepslate');
        }
      }
    }
  }

  // Twin stepped icy plunge pools with glowing sea-lantern beds
  for (const side of [-1, 1]) {
    const px = CX + side * 14;
    b.cylinder(px, 47, 1, 2, 6.2, 'minecraft:deepslate_bricks');
    b.cylinder(px, 47, 3, 3, 6.5, 'minecraft:calcite', 5.4);
    b.carveCylinder(px, 47, 2, 4, 5.2);
    b.cylinder(px, 47, 1, 1, 5.2, 'minecraft:blue_ice');
    b.cylinder(px, 47, 2, 2, 5.0, 'minecraft:water');
    b.set(px, 1, 47, 'minecraft:sea_lantern');
    b.set(px - 2, 1, 47, 'minecraft:sea_lantern');
    b.set(px + 2, 1, 47, 'minecraft:sea_lantern');
  }

  // Crisp stepped multi-layer sanctuary podium terrace
  b.fillBox(CX - 17, 1, 14, CX + 17, 8, 39, 'minecraft:deepslate_bricks');
  b.fillBox(CX - 18, 4, 13, CX + 18, 4, 40, 'minecraft:polished_andesite');
  b.fillBox(CX - 18, 8, 13, CX + 18, 9, 40, 'minecraft:calcite');
  b.fillBox(CX - 17, 9, 14, CX + 17, 9, 39, 'minecraft:deepslate_tiles');
  for (let x = CX - 18; x <= CX + 18; x += 2) {
    b.set(x, 10, 40, 'minecraft:snow');
    if (x % 4 === 0 && Math.abs(x - CX) > 8) {
      b.set(x, 10, 40, 'minecraft:polished_deepslate');
      if (lv >= 2) b.set(x, 11, 40, 'minecraft:soul_lantern');
    }
  }

  // Grand sculpted staircase with stepped balustrades & lantern posts (z=53 → 40)
  for (let step = 0; step <= 9; step++) {
    const z = 52 - step;
    const y = step;
    b.fillBox(CX - 6, 0, z, CX + 6, y, z + 1, step % 2 === 0 ? 'minecraft:deepslate_tiles' : 'minecraft:polished_andesite');
    b.fillBox(CX - 7, 0, z, CX - 7, y + 1, z, 'minecraft:polished_deepslate');
    b.fillBox(CX + 7, 0, z, CX + 7, y + 1, z, 'minecraft:polished_deepslate');
    b.set(CX - 7, y + 2, z, 'minecraft:calcite');
    b.set(CX + 7, y + 2, z, 'minecraft:calcite');
    if (step % 3 === 0) {
      b.set(CX - 8, y + 2, z, 'minecraft:polished_deepslate');
      b.set(CX - 8, y + 3, z, 'minecraft:soul_lantern');
      b.set(CX + 8, y + 2, z, 'minecraft:polished_deepslate');
      b.set(CX + 8, y + 3, z, 'minecraft:soul_lantern');
    }
  }

  // Twin roaring cascading waterfalls with frothy snow ledges
  for (const side of [-1, 1]) {
    const wx = CX + side * 12;
    b.fillBox(wx - 2, 7, 38, wx + 2, 9, 41, 'minecraft:deepslate_bricks');
    b.fillBox(wx - 1, 9, 36, wx + 1, 9, 41, 'minecraft:water');
    b.fillBox(wx - 1, 2, 41, wx + 1, 9, 41, 'minecraft:water');
    b.fillBox(wx - 2, 3, 41, wx - 2, 9, 41, 'minecraft:blue_ice');
    b.fillBox(wx + 2, 3, 41, wx + 2, 9, 41, 'minecraft:blue_ice');
    b.set(wx - 1, 2, 42, 'minecraft:snow');
    b.set(wx + 1, 2, 42, 'minecraft:snow');
    b.set(wx, 10, 39, 'minecraft:sea_lantern');
  }

  // Main Mandapa Cathedral Keep — deeply articulated facade with belt courses & lancet slits
  b.fillBox(CX - 15, 10, 16, CX + 15, 23, 36, 'minecraft:deepslate_bricks');
  b.fillBox(CX - 16, 15, 15, CX + 16, 15, 37, 'minecraft:calcite');
  b.fillBox(CX - 16, 20, 15, CX + 16, 20, 37, 'minecraft:quartz_block');
  b.fillBox(CX - 16, 23, 15, CX + 16, 24, 37, apexTrim);

  // Projecting front & flank pilasters + recessed backlit cyan lancets
  for (const px of [-12, -8, 8, 12]) {
    b.fillBox(CX + px, 10, 37, CX + px, 23, 37, 'minecraft:polished_deepslate');
    b.set(CX + px, 15, 37, 'minecraft:quartz_block');
    b.set(CX + px, 20, 37, highMetal);
    b.set(CX + px, 24, 37, 'minecraft:snow');
    if (lv >= 3) {
      b.set(CX + px, 25, 37, 'minecraft:soul_lantern');
    }
  }
  for (const wx of [-10, 10]) {
    b.fillBox(CX + wx, 11, 36, CX + wx, 19, 36, 'minecraft:blue_ice');
    b.fillBox(CX + wx, 12, 36, CX + wx, 18, 36, 'minecraft:cyan_concrete');
    b.set(CX + wx, 14, 36, 'minecraft:sea_lantern');
    b.set(CX + wx, 17, 36, 'minecraft:sea_lantern');
    b.set(CX + wx, 19, 37, 'minecraft:calcite');
  }
  // Stepped side flying buttresses & tall glowing lancet bays
  for (const wz of [20, 26, 32]) {
    for (const sx of [-15, 15]) {
      const out = sx < 0 ? -1 : 1;
      b.fillBox(CX + sx, 11, wz, CX + sx, 19, wz, 'minecraft:cyan_concrete');
      b.set(CX + sx, 13, wz, 'minecraft:sea_lantern');
      b.set(CX + sx, 17, wz, 'minecraft:sea_lantern');
      b.fillBox(CX + sx + out, 10, wz - 2, CX + sx + out, 21, wz - 2, 'minecraft:polished_deepslate');
      if (lv >= 4) {
        b.fillBox(CX + sx + out * 2, 10, wz - 2, CX + sx + out * 2, 15, wz - 2, 'minecraft:calcite');
        b.set(CX + sx + out * 2, 16, wz - 2, 'minecraft:blue_ice');
      }
    }
  }

  // Four monumental corner bastion towers with crisp battlements & snow finials
  for (const sx of [-15, 15]) {
    for (const sz of [16, 36]) {
      b.fillBox(CX + sx - 2, 10, sz - 2, CX + sx + 2, 26, sz + 2, 'minecraft:polished_deepslate');
      b.fillBox(CX + sx - 2, 16, sz - 2, CX + sx + 2, 16, sz + 2, 'minecraft:calcite');
      b.fillBox(CX + sx - 2, 22, sz - 2, CX + sx + 2, 22, sz + 2, apexTrim);
      b.fillBox(CX + sx - 2, 27, sz - 2, CX + sx + 2, 27, sz + 2, 'minecraft:snow');
      b.set(CX + sx, 28, sz, 'minecraft:blue_ice');
      b.set(CX + sx, 29, sz, 'minecraft:sea_lantern');
      b.set(CX + sx, 30, sz, 'minecraft:end_rod');
      // Corner spire crenellations
      for (const ox of [-2, 2]) {
        for (const oz of [-2, 2]) {
          b.fillBox(CX + sx + ox, 27, sz + oz, CX + sx + ox, lv >= 6 ? 29 : 28, sz + oz, lv >= 8 ? highMetal : 'minecraft:stone_bricks');
        }
      }
    }
  }

  // Tiered Himalayan Shikhara Roof & Sharp Ribbed Crown Spire
  b.fillBox(CX - 12, 25, 18, CX + 12, 27, 34, 'minecraft:deepslate_tiles');
  b.fillBox(CX - 13, 27, 17, CX + 13, 27, 35, 'minecraft:calcite');
  b.fillBox(CX - 9, 28, 20, CX + 9, 30, 32, 'minecraft:stone_bricks');
  b.fillBox(CX - 10, 30, 19, CX + 10, 30, 33, 'minecraft:snow');

  // Four projecting urushringa mini-spires framing the Shikhara shoulders
  for (const ox of [-9, 9]) {
    for (const oz of [21, 31]) {
      b.fillBox(CX + ox - 1, 31, oz - 1, CX + ox + 1, 33, oz + 1, 'minecraft:polished_deepslate');
      b.set(CX + ox, 34, oz, 'minecraft:calcite');
      b.set(CX + ox, 35, oz, apexTrim);
      b.set(CX + ox, 36, oz, 'minecraft:end_rod');
    }
  }

  for (let dy = 0; dy <= 12; dy++) {
    const hw = Math.max(1, Math.round(6.6 - dy * 0.48));
    const zRad = Math.max(1, Math.round(4.6 - dy * 0.28));
    const layerBlock = dy % 3 === 0 ? 'minecraft:calcite' : dy % 2 === 0 ? 'minecraft:deepslate_tiles' : 'minecraft:polished_deepslate';
    b.fillBox(CX - hw, 31 + dy, 26 - zRad, CX + hw, 31 + dy, 26 + zRad, layerBlock);
    // Razor-sharp carved vertical corner ribs along all 4 faces
    const ribBlock = dy % 2 === 0 ? apexTrim : 'minecraft:quartz_block';
    b.set(CX - hw, 31 + dy, 26 - zRad, ribBlock);
    b.set(CX + hw, 31 + dy, 26 - zRad, ribBlock);
    b.set(CX - hw, 31 + dy, 26 + zRad, ribBlock);
    b.set(CX + hw, 31 + dy, 26 + zRad, ribBlock);
    // Stepped glowing cyan/lantern front & rear spine
    if (dy % 2 === 1) {
      b.set(CX, 31 + dy, 26 + zRad, dy % 3 === 0 ? 'minecraft:sea_lantern' : 'minecraft:blue_ice');
      b.set(CX, 31 + dy, 26 - zRad, 'minecraft:sea_lantern');
    }
    if (dy >= 2 && dy <= 9 && hw >= 3) {
      b.set(CX - Math.floor(hw / 2), 31 + dy, 26 + zRad, 'minecraft:quartz_block');
      b.set(CX + Math.floor(hw / 2), 31 + dy, 26 + zRad, 'minecraft:quartz_block');
    }
  }
  b.fillBox(CX, 44, 26, CX, 46, 26, highMetal);
  b.set(CX, 47, 26, 'minecraft:sea_lantern');
  b.set(CX, 48, 26, 'minecraft:end_rod');

  // Crisp glowing double-rim icy Crescent Moon crowning the eastern skyline (raised for clear iso read)
  for (let deg = -145; deg <= 45; deg += 5) {
    const rad = (deg * Math.PI) / 180;
    const mx = Math.round(CX + 13 + Math.cos(rad) * 7.0);
    const my = Math.round(43 + Math.sin(rad) * 6.8);
    b.set(mx, my, 19, 'minecraft:quartz_block');
    b.set(mx, my, 18, deg % 15 === 0 ? 'minecraft:sea_lantern' : 'minecraft:blue_ice');
    if (lv >= 7) {
      const ox = Math.round(CX + 13 + Math.cos(rad) * 8.1);
      const oy = Math.round(43 + Math.sin(rad) * 7.9);
      b.set(ox, oy, 19, lv >= 9 ? 'minecraft:diamond_block' : 'minecraft:calcite');
    }
  }

  // Celestial cyan halo ring framing the Shikhara crown
  for (let deg = 0; deg < 360; deg += 12) {
    const rad = (deg * Math.PI) / 180;
    const hx = Math.round(CX + Math.cos(rad) * (lv >= 8 ? 8.6 : 7.4));
    const hy = Math.round(37 + Math.sin(rad) * (lv >= 8 ? 8.4 : 7.2));
    b.set(hx, hy, 20, deg % 24 === 0 ? 'minecraft:sea_lantern' : lv >= 9 ? 'minecraft:diamond_block' : 'minecraft:light_blue_concrete');
  }

  // Twin monumental razor-sharp Trishuls (Tridents) flanking the sanctuary
  for (const side of [-1, 1]) {
    const tx = CX + side * 22;
    const tz = 26;
    b.fillBox(tx - 2, 1, tz - 2, tx + 2, 13, tz + 2, 'minecraft:basalt');
    b.fillBox(tx - 3, 13, tz - 3, tx + 3, 13, tz + 3, 'minecraft:calcite');
    b.fillBox(tx, 14, tz, tx, 41, tz, 'minecraft:polished_deepslate');
    // Sharp horizontal crossbar & soaring curved side blades
    b.fillBox(tx - 4, 30, tz, tx + 4, 30, tz, 'minecraft:iron_block');
    b.fillBox(tx - 4, 31, tz, tx - 4, 38, tz, highMetal);
    b.fillBox(tx + 4, 31, tz, tx + 4, 38, tz, highMetal);
    b.set(tx - 3, 31, tz, 'minecraft:iron_block');
    b.set(tx + 3, 31, tz, 'minecraft:iron_block');
    b.set(tx - 4, 39, tz, 'minecraft:sea_lantern');
    b.set(tx + 4, 39, tz, 'minecraft:sea_lantern');
    b.fillBox(tx, 38, tz, tx, 43, tz, highMetal);
    b.set(tx, 44, tz, 'minecraft:sea_lantern');
    b.set(tx, 45, tz, 'minecraft:end_rod');
    b.fillBox(tx - 1, 24, tz - 1, tx + 1, 25, tz + 1, 'minecraft:lapis_block');
  }

  // Progressive Level 5–10 outer fortifications & chained aerial ice islets with stalactites
  b.placeFloatingIslet(8, 32, 41, 3.6, 6, 'minecraft:snow', 'minecraft:basalt', 'minecraft:blue_ice', 111);
  b.fillBox(8, 23, 41, 8, 25, 41, 'minecraft:blue_ice');
  b.set(8, 22, 41, 'minecraft:sea_lantern');
  b.placeFloatingIslet(54, 33, 40, 3.8, 6, 'minecraft:snow', 'minecraft:basalt', 'minecraft:blue_ice', 112);
  b.fillBox(54, 24, 40, 54, 26, 40, 'minecraft:blue_ice');
  b.set(54, 23, 40, 'minecraft:sea_lantern');
  if (lv >= 5) {
    for (const side of [-1, 1]) {
      const ix = side < 0 ? 8 : 54;
      b.drawLine(CX + side * 15, 25, 36, ix, 31, 40, 'minecraft:iron_bars', 'minecraft:blue_ice');
      b.placeSentinelSpire(ix, 33, 40, 4, 'minecraft:deepslate_bricks', 'minecraft:calcite', apexTrim, 'minecraft:sea_lantern');
    }
  }
  if (lv >= 7) {
    for (const side of [-1, 1]) {
      b.placeSentinelSpire(CX + side * 24, 2, 43, 12 + (lv >= 9 ? 3 : 0), 'minecraft:deepslate_bricks', 'minecraft:polished_deepslate', apexTrim, 'minecraft:sea_lantern');
    }
  }
  if (lv >= 9) {
    // Apex Mythic floating diamond-capped icy sanctum beacons flanking upper moon
    for (const side of [-1, 1]) {
      const mx = CX + side * 25;
      b.placeFloatingIslet(mx, 39, 13, 3.2, 6, 'minecraft:diamond_block', 'minecraft:blue_ice', 'minecraft:sea_lantern', 150 + side);
      b.drawLine(CX + side * 15, 27, 16, mx, 37, 13, 'minecraft:iron_bars', 'minecraft:diamond_block');
      b.set(mx, 40, 13, 'minecraft:beacon');
      b.set(mx, 41, 13, 'minecraft:end_rod');
    }
  }

  // Grand Hollow Interior Mahadev Arena Hall (boss-ready, zero entities spawned!)
  b.carveBox(CX - 13, 10, 18, CX + 13, 21, 34);
  b.fillBox(CX - 13, 9, 18, CX + 13, 9, 34, 'minecraft:deepslate_tiles');
  // Crisp glacial cross & concentric diamond floor inlay
  for (let x = CX - 12; x <= CX + 12; x++) {
    for (let z = 19; z <= 33; z++) {
      const dist = Math.hypot(x - CX, z - 26);
      if (Math.abs(x - CX) === 0 || Math.abs(z - 26) === 0) {
        b.set(x, 9, z, (x + z) % 2 === 0 ? 'minecraft:sea_lantern' : 'minecraft:blue_ice');
      } else if (Math.abs(dist - 6.5) < 0.65) {
        b.set(x, 9, z, lv >= 8 ? 'minecraft:diamond_block' : 'minecraft:calcite');
      } else if (Math.abs(dist - 10) < 0.65 && lv >= 6) {
        b.set(x, 9, z, 'minecraft:blue_ice');
      }
    }
  }
  // Vaulted interior colonnade pillars
  for (const px of [-8, 8]) {
    for (const pz of [21, 31]) {
      b.fillBox(CX + px, 10, pz, CX + px, 21, pz, 'minecraft:polished_deepslate');
      b.set(CX + px, 10, pz, 'minecraft:calcite');
      b.set(CX + px, 14, pz, 'minecraft:sea_lantern');
      b.set(CX + px, 18, pz, 'minecraft:soul_lantern');
      if (lv >= 4) {
        b.set(CX + px - Math.sign(px), 10, pz, 'minecraft:calcite');
      }
    }
  }
  // Central symbolic Shivalinga dais centerpiece
  b.cylinder(CX, 26, 10, 10, 3.6, 'minecraft:quartz_block');
  b.cylinder(CX, 26, 11, 11, 2.2, lv >= 8 ? 'minecraft:diamond_block' : 'minecraft:polished_deepslate');
  b.fillBox(CX, 12, 26, CX, 14, 26, 'minecraft:obsidian');
  b.set(CX, 15, 26, 'minecraft:sea_lantern');

  // Front carved cyan pediment gateway portal
  b.carveBox(CX - 5, 10, 34, CX + 5, 20, 38);
  b.placeArchPortal(
    CX,
    10,
    36,
    4,
    10,
    'minecraft:polished_deepslate',
    apexTrim,
    'minecraft:light_blue_concrete',
    'minecraft:sea_lantern',
    'minecraft:calcite'
  );
  b.carveBox(CX - 2, 10, 35, CX + 2, 15, 38);

  // Scaled loot chests/barrels inside arena sanctum & alcoves
  b.placeScaledLoot(
    [
      [CX - 2, 10, 20],
      [CX + 2, 10, 20],
      [CX, 10, 19],
      [CX - 4, 10, 20],
      [CX + 4, 10, 20],
    ],
    [
      [CX - 11, 10, 26],
      [CX + 11, 10, 26],
      [CX - 11, 10, 22],
      [CX + 11, 10, 22],
    ],
    [
      [CX - 11, 10, 32],
      [CX + 11, 10, 32],
      [CX - 11, 10, 19],
      [CX + 11, 10, 19],
    ],
    levelMeta,
    includeLoot
  );
}

// ---------------------------------------------------------------------------
// 2. VAISHNAVA DUNGEON — Royal Golden Circular Citadel & 12-Spoke Chakra
// ---------------------------------------------------------------------------
function buildVaishnavaDungeon(
  b: MythicBuilder,
  lv: MythicLevel,
  levelMeta: MythicDifficultyLevelMeta,
  includeLoot: boolean
): void {
  const crownTrim = lv >= 9 ? 'minecraft:diamond_block' : lv >= 5 ? 'minecraft:gold_block' : 'minecraft:copper_block';
  const accentMetal = lv >= 7 ? 'minecraft:oxidized_copper' : 'minecraft:exposed_copper';

  // Grand circular reflecting lotus basin with prismarine seabed & glowing petals
  b.cylinder(CX, 30, 0, 2, 27.5, 'minecraft:smooth_sandstone');
  b.cylinder(CX, 30, 3, 3, 27.8, 'minecraft:quartz_block', 26.5);
  b.cylinder(CX, 30, 1, 2, 25.8, 'minecraft:water');
  b.cylinder(CX, 30, 0, 0, 25.8, 'minecraft:dark_prismarine');
  for (let deg = 0; deg < 360; deg += 30) {
    const rad = (deg * Math.PI) / 180;
    const lx = Math.round(CX + Math.cos(rad) * 22.8);
    const lz = Math.round(30 + Math.sin(rad) * 22.8);
    b.set(lx, 0, lz, 'minecraft:sea_lantern');
    b.set(lx, 2, lz, deg % 60 === 0 ? 'minecraft:pink_terracotta' : 'minecraft:ochre_froglight');
  }

  // Lower circular colonnade terrace with crisp turquoise-copper & gold rim
  b.cylinder(CX, 28, 0, 7, 20.5, 'minecraft:smooth_sandstone');
  b.cylinder(CX, 28, 4, 4, 21.0, 'minecraft:copper_block', 19.6);
  b.cylinder(CX, 28, 8, 8, 21.4, 'minecraft:smooth_quartz');
  b.cylinder(CX, 28, 9, 9, 21.4, 'minecraft:gold_block', 20.1);

  // Sweeping quartz-and-gold staircase up to front courtyard (z=54 → 43)
  for (let step = 0; step <= 8; step++) {
    const z = 54 - step;
    const y = step;
    b.fillBox(CX - 6, 0, z, CX + 6, y, z + 1, step % 2 === 0 ? 'minecraft:smooth_quartz' : 'minecraft:honeycomb_block');
    b.fillBox(CX - 7, 0, z, CX - 7, y + 1, z, 'minecraft:gold_block');
    b.fillBox(CX + 7, 0, z, CX + 7, y + 1, z, 'minecraft:gold_block');
    b.set(CX - 7, y + 2, z, 'minecraft:smooth_quartz');
    b.set(CX + 7, y + 2, z, 'minecraft:smooth_quartz');
    if (step % 2 === 0) {
      b.set(CX - 8, y + 2, z, accentMetal);
      b.set(CX - 8, y + 3, z, 'minecraft:ochre_froglight');
      b.set(CX + 8, y + 2, z, accentMetal);
      b.set(CX + 8, y + 3, z, 'minecraft:ochre_froglight');
    }
  }

  // Twin golden tiered waterfalls spilling into reflecting lotus basin
  for (const side of [-1, 1]) {
    const wx = CX + side * 12;
    b.fillBox(wx - 2, 7, 43, wx + 2, 8, 47, 'minecraft:smooth_sandstone');
    b.fillBox(wx - 1, 1, 45, wx + 1, 8, 46, 'minecraft:water');
    b.fillBox(wx - 1, 9, 39, wx + 1, 15, 40, 'minecraft:water');
    b.set(wx - 2, 9, 45, 'minecraft:ochre_froglight');
    b.set(wx + 2, 9, 45, 'minecraft:ochre_froglight');
    b.set(wx, 15, 40, 'minecraft:sea_lantern');
  }

  // Outer arched circular royal colonnade gallery
  for (let deg = 0; deg < 360; deg += 18) {
    if (deg > 72 && deg < 108) continue;
    const rad = (deg * Math.PI) / 180;
    const px = Math.round(CX + Math.cos(rad) * 18.6);
    const pz = Math.round(28 + Math.sin(rad) * 18.6);
    b.fillBox(px, 9, pz, px, 17, pz, deg % 36 === 0 ? 'minecraft:smooth_quartz' : 'minecraft:smooth_sandstone');
    b.set(px, 17, pz, 'minecraft:gold_block');
    b.set(px, 18, pz, deg % 36 === 0 ? 'minecraft:ochre_froglight' : accentMetal);
  }
  b.cylinder(CX, 28, 17, 17, 19.2, 'minecraft:copper_block', 17.8);

  // Main Golden Circular Sanctum Keep (sharp alternating cornice bands!)
  b.cylinder(CX, 28, 9, 19, 15.0, 'minecraft:smooth_sandstone');
  b.cylinder(CX, 28, 13, 13, 15.4, accentMetal, 14.3);
  b.cylinder(CX, 28, 19, 20, 15.8, 'minecraft:gold_block');
  b.cylinder(CX, 28, 21, 25, 11.4, 'minecraft:smooth_quartz');
  b.cylinder(CX, 28, 25, 26, 12.1, crownTrim);
  // Radial oxidized-copper lotus petal trims & golden terrace bollards around deck
  for (let deg = 0; deg < 360; deg += 30) {
    const rad = (deg * Math.PI) / 180;
    const rx = Math.round(CX + Math.cos(rad) * 14.3);
    const rz = Math.round(28 + Math.sin(rad) * 14.3);
    b.set(rx, 21, rz, accentMetal);
    if (deg % 60 === 0) {
      b.set(rx, 22, rz, 'minecraft:ochre_froglight');
    }
    const innerX = Math.round(CX + Math.cos(rad) * 12.7);
    const innerZ = Math.round(28 + Math.sin(rad) * 12.7);
    b.set(innerX, 21, innerZ, 'minecraft:smooth_quartz');
  }
  // Glowing golden clerestory windows around upper drum
  for (let deg = 0; deg < 360; deg += 30) {
    const rad = (deg * Math.PI) / 180;
    const wx = Math.round(CX + Math.cos(rad) * 11.3);
    const wz = Math.round(28 + Math.sin(rad) * 11.3);
    b.fillBox(wx, 22, wz, wx, 24, wz, 'minecraft:shroomlight');
  }

  // Stepped Dravidian Vimana Gopuram Spire
  for (let tier = 0; tier < 6; tier++) {
    const rad = 9.2 - tier * 1.3;
    b.cylinder(
      CX,
      28,
      27 + tier,
      27 + tier,
      rad,
      tier % 2 === 0 ? 'minecraft:gold_block' : tier % 3 === 0 ? accentMetal : 'minecraft:smooth_quartz'
    );
  }
  b.fillBox(CX, 33, 28, CX, 37, 28, 'minecraft:gold_block');
  b.set(CX, 38, 28, 'minecraft:ochre_froglight');
  b.set(CX, 39, 28, 'minecraft:end_rod');

  // Razor-sharp 12-Spoke Floating Sudarshana Chakra Halo soaring above the temple!
  const chakraY = 41;
  const chakraZ = 22;
  for (let deg = 0; deg < 360; deg += 6) {
    const rad = (deg * Math.PI) / 180;
    const ox = Math.round(CX + Math.cos(rad) * 8.2);
    const oy = Math.round(chakraY + Math.sin(rad) * 6.8);
    b.set(ox, oy, chakraZ, deg % 30 === 0 ? 'minecraft:ochre_froglight' : 'minecraft:gold_block');
    if (deg % 30 === 0) {
      const sx = Math.round(CX + Math.cos(rad) * 10.2);
      const sy = Math.round(chakraY + Math.sin(rad) * 8.4);
      b.set(sx, sy, chakraZ, lv >= 8 ? 'minecraft:diamond_block' : 'minecraft:shroomlight');
      // Sharp spoke connecting rim to core
      b.drawLine(CX, chakraY, chakraZ, ox, oy, chakraZ, 'minecraft:raw_gold_block', 'minecraft:gold_block');
    }
  }
  for (let deg = 0; deg < 360; deg += 15) {
    const rad = (deg * Math.PI) / 180;
    const ix = Math.round(CX + Math.cos(rad) * 3.8);
    const iy = Math.round(chakraY + Math.sin(rad) * 3.2);
    b.set(ix, iy, chakraZ, 'minecraft:ochre_froglight');
  }
  b.set(CX, chakraY, chakraZ, 'minecraft:shroomlight');

  // Twin floating detailed Vimana mini-temple shrines tethered by golden chains
  for (const side of [-1, 1]) {
    const sx = CX + side * 24;
    const sy = 26;
    const sz = 25;
    b.placeFloatingIslet(sx, sy, sz, 4.4, 7, 'minecraft:smooth_quartz', 'minecraft:smooth_sandstone', 'minecraft:gold_block', 220 + side);
    b.fillBox(sx - 2, sy + 1, sz - 2, sx + 2, sy + 6, sz + 2, 'minecraft:smooth_quartz');
    b.carveBox(sx - 1, sy + 1, sz - 1, sx + 1, sy + 5, sz + 1);
    b.fillBox(sx - 3, sy + 7, sz - 3, sx + 3, sy + 7, sz + 3, 'minecraft:gold_block');
    b.fillBox(sx - 2, sy + 8, sz - 2, sx + 2, sy + 8, sz + 2, accentMetal);
    b.fillBox(sx - 1, sy + 9, sz - 1, sx + 1, sy + 10, sz + 1, crownTrim);
    b.set(sx, sy + 11, sz, 'minecraft:ochre_froglight');
    b.set(sx, sy + 3, sz, 'minecraft:shroomlight');
    if (lv >= 5) {
      b.drawLine(CX + side * 14, 21, 27, sx - side * 2, sy + 2, sz, 'minecraft:iron_bars', 'minecraft:gold_block');
    }
  }

  // Progressive Lv.7–10 outer golden obelisk spires & high sky beacons
  if (lv >= 7) {
    for (const side of [-1, 1]) {
      b.placeSentinelSpire(CX + side * 25, 2, 44, 13 + (lv >= 9 ? 3 : 0), 'minecraft:smooth_sandstone', 'minecraft:smooth_quartz', crownTrim, 'minecraft:ochre_froglight');
    }
  }
  if (lv >= 9) {
    for (const side of [-1, 1]) {
      const bx = CX + side * 22;
      b.placeFloatingIslet(bx, 41, 12, 3.0, 5, 'minecraft:gold_block', 'minecraft:smooth_quartz', 'minecraft:ochre_froglight', 280 + side);
      b.drawLine(CX + side * 11, 26, 22, bx, 39, 12, 'minecraft:iron_bars', 'minecraft:gold_block');
      b.set(bx, 42, 12, 'minecraft:beacon');
      b.set(bx, 43, 12, 'minecraft:end_rod');
    }
  }

  // Hollow Circular Royal Lotus Sanctum Arena (boss-ready, zero entities!)
  b.carveCylinder(CX, 28, 9, 18, 12.2);
  b.cylinder(CX, 28, 8, 8, 12.2, 'minecraft:smooth_quartz');
  b.cylinder(CX, 28, 8, 8, 8.2, 'minecraft:yellow_terracotta');
  b.cylinder(CX, 28, 8, 8, 4.8, accentMetal);
  b.cylinder(CX, 28, 8, 8, 2.8, 'minecraft:gold_block');
  b.set(CX, 8, 28, 'minecraft:ochre_froglight');

  for (let deg = 45; deg < 360; deg += 90) {
    const rad = (deg * Math.PI) / 180;
    const px = Math.round(CX + Math.cos(rad) * 8.4);
    const pz = Math.round(28 + Math.sin(rad) * 8.4);
    b.fillBox(px, 9, pz, px, 18, pz, 'minecraft:gold_block');
    b.set(px, 13, pz, 'minecraft:shroomlight');
    b.set(px, 17, pz, accentMetal);
  }
  // Raised gilded lotus altar dais
  b.cylinder(CX, 28, 9, 9, 2.6, 'minecraft:smooth_quartz');
  b.set(CX, 10, 28, lv >= 9 ? 'minecraft:diamond_block' : 'minecraft:gold_block');
  b.set(CX, 11, 28, 'minecraft:beacon');

  // Radiant golden entrance pediment gateway
  b.carveBox(CX - 5, 9, 38, CX + 5, 19, 44);
  b.placeArchPortal(
    CX,
    9,
    42,
    4,
    10,
    'minecraft:gold_block',
    'minecraft:smooth_quartz',
    'minecraft:yellow_concrete',
    'minecraft:ochre_froglight',
    crownTrim
  );
  b.carveBox(CX - 2, 9, 40, CX + 2, 14, 44);

  b.placeScaledLoot(
    [
      [CX - 2, 9, 19],
      [CX + 2, 9, 19],
      [CX, 9, 18],
      [CX - 4, 9, 19],
      [CX + 4, 9, 19],
    ],
    [
      [CX - 10, 9, 28],
      [CX + 10, 9, 28],
      [CX - 9, 9, 22],
      [CX + 9, 9, 22],
    ],
    [
      [CX - 9, 9, 34],
      [CX + 9, 9, 34],
      [CX - 7, 9, 19],
      [CX + 7, 9, 19],
    ],
    levelMeta,
    includeLoot
  );
}

// ---------------------------------------------------------------------------
// 3. ASURA DUNGEON — Brutalist Obsidian Citadel, Molten Cascade & Horned Crown
// ---------------------------------------------------------------------------
function buildAsuraDungeon(
  b: MythicBuilder,
  lv: MythicLevel,
  levelMeta: MythicDifficultyLevelMeta,
  includeLoot: boolean
): void {
  const apexTrim = lv >= 9 ? 'minecraft:netherite_block' : lv >= 5 ? 'minecraft:red_nether_brick' : 'minecraft:nether_brick';
  const emberCore = lv >= 8 ? 'minecraft:shroomlight' : 'minecraft:orange_concrete';

  // Craggy volcanic basalt cliffs & glowing caldera magma moat
  for (let x = 1; x < SIZE_X - 1; x++) {
    for (let z = 1; z < SIZE_Z - 1; z++) {
      const d = Math.hypot((x - CX) / 29, (z - (CZ + 1)) / 27);
      const n = (coherentField(x, z, 301) - 0.5) * 0.22;
      if (d + n > 1.03) continue;

      let h = Math.round(Math.max(1, (1 - d) * 6.5));
      const rearCrag = Math.pow(Math.max(0, 1 - Math.hypot((x - CX) / 20, (z - 9) / 11)), 1.2) * 23;
      const flankL = Math.pow(Math.max(0, 1 - Math.hypot((x - 10) / 11, (z - 16) / 12)), 1.2) * 20;
      const flankR = Math.pow(Math.max(0, 1 - Math.hypot((x - 52) / 11, (z - 16) / 12)), 1.2) * 20;
      h = Math.max(h, Math.round(Math.max(rearCrag, flankL, flankR) + coherentField(x * 1.3, z * 1.3, 302) * 2.5));

      const magmaFlow = coherentField(x * 1.05, z * 1.05, 303);
      for (let y = 0; y <= Math.min(SIZE_Y - 1, h); y++) {
        if (y === h && z > 42 && Math.abs(x - CX) < 20 && Math.abs(x - CX) > 6) {
          b.set(x, y, z, magmaFlow > 0.62 ? 'minecraft:shroomlight' : magmaFlow > 0.28 ? 'minecraft:orange_concrete' : 'minecraft:magma');
        } else if (y === h && h > 11) {
          b.set(x, y, z, magmaFlow > 0.45 ? 'minecraft:polished_blackstone' : 'minecraft:obsidian');
        } else if (y > h - 3) {
          b.set(x, y, z, 'minecraft:basalt');
        } else {
          b.set(x, y, z, 'minecraft:netherrack');
        }
      }
    }
  }

  // Stepped Obsidian Fortress Podium
  b.fillBox(CX - 17, 2, 14, CX + 17, 8, 39, 'minecraft:polished_blackstone');
  b.fillBox(CX - 18, 4, 13, CX + 18, 4, 40, 'minecraft:red_nether_brick');
  b.fillBox(CX - 18, 8, 13, CX + 18, 9, 40, 'minecraft:obsidian');

  // Grand split staircase cleaved by a blazing MOLTEN MAGMA WATERFALL
  for (let step = 0; step <= 9; step++) {
    const z = 53 - step;
    const y = step;
    b.fillBox(CX - 9, 0, z, CX - 3, y, z + 1, 'minecraft:polished_blackstone');
    b.fillBox(CX + 3, 0, z, CX + 9, y, z + 1, 'minecraft:polished_blackstone');
    b.fillBox(CX - 2, 0, z, CX + 2, y, z + 1, step % 2 === 0 ? 'minecraft:shroomlight' : 'minecraft:magma');
    if (y > 0) b.set(CX, y, z, emberCore);
    b.fillBox(CX - 10, 0, z, CX - 10, y + 1, z, 'minecraft:red_nether_brick');
    b.fillBox(CX + 10, 0, z, CX + 10, y + 1, z, 'minecraft:red_nether_brick');
    if (step % 3 === 0) {
      b.set(CX - 10, y + 2, z, 'minecraft:nether_wart_block');
      b.set(CX - 10, y + 3, z, 'minecraft:shroomlight');
      b.set(CX + 10, y + 2, z, 'minecraft:nether_wart_block');
      b.set(CX + 10, y + 3, z, 'minecraft:shroomlight');
    }
  }

  // Main Brutalist Keep Body with projecting pilasters, magma fissures & flying buttresses
  b.fillBox(CX - 15, 10, 16, CX + 15, 23, 36, 'minecraft:blackstone');
  b.fillBox(CX - 16, 15, 15, CX + 16, 15, 37, 'minecraft:red_nether_brick');
  b.fillBox(CX - 16, 20, 15, CX + 16, 20, 37, 'minecraft:polished_blackstone');
  b.fillBox(CX - 16, 23, 15, CX + 16, 24, 37, 'minecraft:red_nether_brick');
  for (const px of [-12, -8, 8, 12]) {
    b.fillBox(CX + px, 10, 37, CX + px, 23, 37, 'minecraft:nether_brick');
    b.set(CX + px, 15, 37, 'minecraft:shroomlight');
    b.set(CX + px, 20, 37, apexTrim);
    b.set(CX + px, 24, 37, 'minecraft:nether_wart_block');
  }
  for (const wx of [-10, 10]) {
    b.fillBox(CX + wx, 11, 36, CX + wx, 21, 36, 'minecraft:magma');
    b.fillBox(CX + wx, 13, 36, CX + wx, 16, 36, 'minecraft:shroomlight');
    b.set(CX + wx, 19, 36, 'minecraft:orange_concrete');
  }
  for (const wz of [20, 26, 32]) {
    for (const sx of [-15, 15]) {
      const out = sx < 0 ? -1 : 1;
      b.fillBox(CX + sx, 11, wz, CX + sx, 20, wz, 'minecraft:magma');
      b.set(CX + sx, 15, wz, 'minecraft:shroomlight');
      b.fillBox(CX + sx + out, 10, wz - 2, CX + sx + out, 22, wz - 2, 'minecraft:red_nether_brick');
      if (lv >= 4) {
        b.fillBox(CX + sx + out * 2, 10, wz - 2, CX + sx + out * 2, 15, wz - 2, 'minecraft:obsidian');
      }
    }
  }

  // Four razor-spiked Corner Bastions
  for (const sx of [-15, 15]) {
    for (const sz of [16, 36]) {
      b.fillBox(CX + sx - 2, 10, sz - 2, CX + sx + 2, 28, sz + 2, 'minecraft:obsidian');
      b.fillBox(CX + sx - 2, 16, sz - 2, CX + sx + 2, 16, sz + 2, 'minecraft:red_nether_brick');
      b.fillBox(CX + sx - 2, 23, sz - 2, CX + sx + 2, 23, sz + 2, apexTrim);
      b.fillBox(CX + sx - 2, 29, sz - 2, CX + sx + 2, 29, sz + 2, 'minecraft:red_nether_brick');
      b.set(CX + sx, 30, sz, 'minecraft:shroomlight');
      b.set(CX + sx, 31, sz, 'minecraft:campfire');
      for (const ox of [-2, 2]) {
        for (const oz of [-2, 2]) {
          b.fillBox(CX + sx + ox, 30, sz + oz, CX + sx + ox, lv >= 6 ? 32 : 30, sz + oz, lv >= 8 ? 'minecraft:netherite_block' : 'minecraft:nether_brick');
        }
      }
    }
  }

  // Monumental Gothic Horned Asura Crown Citadel (zero robot eyes — razor-sharp gothic architecture!)
  b.fillBox(CX - 10, 25, 19, CX + 10, 30, 31, 'minecraft:obsidian');
  b.fillBox(CX - 11, 30, 18, CX + 11, 30, 32, 'minecraft:red_nether_brick');
  b.fillBox(CX - 7, 31, 21, CX + 7, 37, 29, 'minecraft:polished_blackstone');
  b.fillBox(CX - 8, 37, 20, CX + 8, 37, 30, apexTrim);
  for (let bx = -10; bx <= 10; bx += 2) {
    if (bx !== 0 && Math.abs(bx) <= 8) {
      b.fillBox(CX + bx, 26, 31, CX + bx, 29, 31, 'minecraft:magma');
      b.set(CX + bx, 28, 31, 'minecraft:shroomlight');
    }
    b.fillBox(CX + bx, 31, 32, CX + bx, 32, 32, 'minecraft:red_nether_brick');
  }
  b.fillBox(CX - 1, 31, 30, CX + 1, 36, 30, 'minecraft:red_nether_brick');
  b.fillBox(CX, 32, 30, CX, 35, 30, 'minecraft:shroomlight');
  b.fillBox(CX, 38, 25, CX, 43, 25, 'minecraft:obsidian');
  b.set(CX, 44, 25, 'minecraft:shroomlight');
  b.set(CX, 45, 25, 'minecraft:end_rod');

  // Glowing magma ribs & twin roaring war braziers across upper keep roof terrace
  for (const bx of [-10, -5, 5, 10]) {
    b.fillBox(CX + bx, 24, 31, CX + bx, 24, 36, bx % 10 === 0 ? 'minecraft:magma' : 'minecraft:red_nether_brick');
  }
  for (const side of [-1, 1]) {
    b.fillBox(CX + side * 11, 25, 33, CX + side * 11, 26, 33, 'minecraft:red_nether_brick');
    b.set(CX + side * 11, 27, 33, 'minecraft:shroomlight');
    b.set(CX + side * 11, 28, 33, 'minecraft:campfire');
  }

  // Sculpted thick-rooted jagged obsidian-and-crimson crown horns tapering to razor shroomlight tips
  for (const side of [-1, 1]) {
    b.drawLine(CX + side * 7, 33, 25, CX + side * 14, 41, 24, 'minecraft:obsidian', 'minecraft:red_nether_brick');
    b.drawLine(CX + side * 7, 32, 25, CX + side * 13, 40, 24, 'minecraft:red_nether_brick', 'minecraft:obsidian');
    b.drawLine(CX + side * 7, 33, 24, CX + side * 13, 40, 23, 'minecraft:obsidian', 'minecraft:polished_blackstone');
    b.drawLine(CX + side * 14, 41, 24, CX + side * 11, 48, 23, 'minecraft:red_nether_brick', apexTrim);
    b.drawLine(CX + side * 13, 41, 24, CX + side * 11, 47, 23, 'minecraft:obsidian', 'minecraft:red_nether_brick');
    b.set(CX + side * 11, 49, 23, 'minecraft:shroomlight');
    b.set(CX + side * 11, 50, 23, 'minecraft:end_rod');
    if (lv >= 9) {
      b.drawLine(CX + side * 10, 30, 26, CX + side * 18, 38, 25, 'minecraft:netherite_block', 'minecraft:red_nether_brick');
      b.drawLine(CX + side * 10, 29, 26, CX + side * 17, 37, 25, 'minecraft:obsidian', 'minecraft:red_nether_brick');
      b.set(CX + side * 18, 39, 25, 'minecraft:shroomlight');
      b.set(CX + side * 18, 40, 25, 'minecraft:end_rod');
    }
  }

  // Twin floating chained obsidian war watchtowers
  for (const side of [-1, 1]) {
    const tx = CX + side * 25;
    const ty = 27;
    const tz = 26;
    b.placeFloatingIslet(tx, ty, tz, 4.2, 8, 'minecraft:polished_blackstone', 'minecraft:obsidian', 'minecraft:magma', 330 + side);
    b.fillBox(tx - 2, ty + 1, tz - 2, tx + 2, ty + 8, tz + 2, 'minecraft:polished_blackstone');
    b.set(tx, ty + 5, tz + 2, 'minecraft:shroomlight');
    b.fillBox(tx - 2, ty + 9, tz - 2, tx + 2, ty + 9, tz + 2, 'minecraft:red_nether_brick');
    b.set(tx, ty + 10, tz, 'minecraft:campfire');
    b.drawLine(CX + side * 15, 25, 26, tx - side * 2, ty + 4, tz, 'minecraft:iron_bars', 'minecraft:coal_block');
    b.drawLine(CX + side * 15, 18, 24, tx - side * 2, ty, tz - 1, 'minecraft:iron_bars', 'minecraft:obsidian');
  }

  // Progressive Lv.5–10 extra spiked sentinel spires & chained ember islands
  if (lv >= 7) {
    for (const side of [-1, 1]) {
      b.placeSentinelSpire(CX + side * 24, 2, 44, 13 + (lv >= 9 ? 3 : 0), 'minecraft:obsidian', 'minecraft:red_nether_brick', apexTrim, 'minecraft:shroomlight');
    }
  }
  if (lv >= 9) {
    for (const side of [-1, 1]) {
      const fx = CX + side * 24;
      b.placeFloatingIslet(fx, 40, 12, 3.0, 6, 'minecraft:netherite_block', 'minecraft:obsidian', 'minecraft:shroomlight', 380 + side);
      b.drawLine(CX + side * 15, 28, 16, fx, 38, 12, 'minecraft:iron_bars', 'minecraft:red_nether_brick');
      b.set(fx, 41, 12, 'minecraft:shroomlight');
      b.set(fx, 42, 12, 'minecraft:campfire');
    }
  }

  // Hollow Asura War Arena Hall (boss-ready, zero entities!)
  b.carveBox(CX - 13, 10, 18, CX + 13, 21, 34);
  for (let x = CX - 13; x <= CX + 13; x++) {
    for (let z = 18; z <= 34; z++) {
      const dist = Math.hypot(x - CX, z - 26);
      const crack = Math.abs(x - CX) <= 1 || Math.abs(z - 26) <= 1 || Math.abs(dist - 8) < 0.7;
      b.set(x, 9, z, crack ? (lv >= 8 ? 'minecraft:shroomlight' : 'minecraft:magma') : 'minecraft:polished_blackstone');
    }
  }
  for (const px of [-8, 8]) {
    for (const pz of [21, 31]) {
      b.fillBox(CX + px, 10, pz, CX + px, 21, pz, 'minecraft:red_nether_brick');
      b.set(CX + px, 14, pz, 'minecraft:shroomlight');
      b.set(CX + px, 18, pz, 'minecraft:nether_wart_block');
    }
  }
  // Obsidian war-forge altar dais
  b.cylinder(CX, 26, 10, 10, 3.2, 'minecraft:obsidian');
  b.set(CX, 11, 26, 'minecraft:netherite_block');
  b.set(CX, 12, 26, 'minecraft:shroomlight');
  b.set(CX - 2, 11, 26, 'minecraft:anvil');
  b.set(CX + 2, 11, 26, 'minecraft:cauldron');

  // Blazing crimson pediment gateway
  b.carveBox(CX - 5, 10, 34, CX + 5, 20, 38);
  b.placeArchPortal(
    CX,
    10,
    36,
    4,
    10,
    'minecraft:red_nether_brick',
    'minecraft:obsidian',
    'minecraft:red_concrete',
    'minecraft:shroomlight',
    apexTrim
  );
  b.carveBox(CX - 2, 10, 35, CX + 2, 15, 38);

  b.placeScaledLoot(
    [
      [CX - 2, 10, 20],
      [CX + 2, 10, 20],
      [CX, 10, 19],
      [CX - 4, 10, 20],
      [CX + 4, 10, 20],
    ],
    [
      [CX - 11, 10, 26],
      [CX + 11, 10, 26],
      [CX - 11, 10, 21],
      [CX + 11, 10, 21],
    ],
    [
      [CX - 11, 10, 32],
      [CX + 11, 10, 32],
      [CX - 11, 10, 19],
      [CX + 11, 10, 19],
    ],
    levelMeta,
    includeLoot
  );
}

// ---------------------------------------------------------------------------
// 4. ANCIENT DUNGEON — Sharp Void Ruins, Observatory Dome & Circular Portal
// ---------------------------------------------------------------------------
function buildAncientDungeon(
  b: MythicBuilder,
  lv: MythicLevel,
  levelMeta: MythicDifficultyLevelMeta,
  includeLoot: boolean
): void {
  const apexTrim = lv >= 9 ? 'minecraft:amethyst_block' : lv >= 5 ? 'minecraft:calcite' : 'minecraft:polished_diorite';

  // Shattered mossy-deepslate & crying-obsidian ruined terrace plateau
  for (let x = 2; x < SIZE_X - 2; x++) {
    for (let z = 3; z < SIZE_Z - 2; z++) {
      const d = Math.hypot((x - CX) / 28, (z - (CZ + 1)) / 26);
      const n = (coherentField(x, z, 401) - 0.5) * 0.25;
      if (d + n > 1.02) continue;
      const h = Math.round(Math.max(1, (1 - d) * 6.5));
      const moss = coherentField(x * 0.85, z * 0.85, 402);
      for (let y = 0; y <= h; y++) {
        if (y === h) {
          b.set(
            x,
            y,
            z,
            moss > 0.72
              ? 'minecraft:moss_block'
              : moss > 0.55
                ? 'minecraft:mossy_stone_bricks'
                : moss > 0.26
                  ? 'minecraft:deepslate_tiles'
                  : 'minecraft:crying_obsidian'
          );
        } else {
          b.set(x, y, z, 'minecraft:deepslate');
        }
      }
    }
  }

  // Sharp multi-layer sunken plaza podium
  b.fillBox(CX - 16, 2, 14, CX + 16, 8, 39, 'minecraft:deepslate_bricks');
  b.fillBox(CX - 17, 4, 13, CX + 17, 4, 40, 'minecraft:crying_obsidian');
  b.fillBox(CX - 17, 8, 13, CX + 17, 8, 40, apexTrim);
  b.fillBox(CX - 16, 9, 14, CX + 16, 9, 39, 'minecraft:polished_deepslate');

  // Broad weathered ancient staircase (z=53 → 40)
  for (let step = 0; step <= 8; step++) {
    const z = 53 - step;
    const y = step;
    for (let x = CX - 6; x <= CX + 6; x++) {
      if (step < 6 && hashNoise(x, y, z, 403) > 0.94) continue;
      b.fillBox(x, 0, z, x, y, z + 1, step % 2 === 0 ? 'minecraft:deepslate_tiles' : 'minecraft:tuff');
    }
    b.fillBox(CX - 7, 0, z, CX - 7, y + 1, z, 'minecraft:crying_obsidian');
    b.fillBox(CX + 7, 0, z, CX + 7, y + 1, z, 'minecraft:crying_obsidian');
    b.set(CX - 7, y + 2, z, apexTrim);
    b.set(CX + 7, y + 2, z, apexTrim);
    if (step % 3 === 0) {
      b.set(CX - 8, y + 2, z, 'minecraft:crying_obsidian');
      b.set(CX - 8, y + 3, z, 'minecraft:pearlescent_froglight');
      b.set(CX + 8, y + 2, z, 'minecraft:crying_obsidian');
      b.set(CX + 8, y + 3, z, 'minecraft:pearlescent_froglight');
    }
  }

  // Ruined sentinel arch pillars flanking courtyard
  for (const [px, pz, ph] of [
    [CX - 15, 45, 13],
    [CX + 15, 45, 15],
    [CX - 19, 33, 12],
    [CX + 19, 33, 14],
  ]) {
    b.placeSentinelSpire(px, 1, pz, ph, 'minecraft:deepslate_bricks', 'minecraft:crying_obsidian', apexTrim, 'minecraft:pearlescent_froglight');
  }

  // Main Gothic Void Citadel Keep with calcite/amethyst trim bands & violet lancets
  b.fillBox(CX - 15, 10, 15, CX + 15, 22, 35, 'minecraft:deepslate_bricks');
  b.fillBox(CX - 16, 15, 14, CX + 16, 15, 36, 'minecraft:crying_obsidian');
  b.fillBox(CX - 16, 20, 14, CX + 16, 20, 36, apexTrim);
  b.fillBox(CX - 16, 22, 14, CX + 16, 23, 36, 'minecraft:polished_deepslate');
  for (const px of [-11, 11]) {
    b.fillBox(CX + px, 10, 36, CX + px, 22, 36, 'minecraft:polished_deepslate');
    b.fillBox(CX + px, 12, 35, CX + px, 19, 35, 'minecraft:amethyst_block');
    b.set(CX + px, 15, 36, 'minecraft:pearlescent_froglight');
    b.set(CX + px, 20, 36, 'minecraft:end_rod');
  }
  for (const wz of [19, 25, 31]) {
    for (const sx of [-15, 15]) {
      const out = sx < 0 ? -1 : 1;
      b.fillBox(CX + sx, 11, wz, CX + sx, 19, wz, 'minecraft:amethyst_block');
      b.set(CX + sx, 15, wz, 'minecraft:pearlescent_froglight');
      b.fillBox(CX + sx + out, 10, wz - 2, CX + sx + out, 21, wz - 2, 'minecraft:crying_obsidian');
    }
  }
  for (const sx of [-15, 15]) {
    for (const sz of [15, 35]) {
      b.fillBox(CX + sx - 2, 10, sz - 2, CX + sx + 2, 25, sz + 2, 'minecraft:polished_deepslate');
      b.fillBox(CX + sx - 2, 20, sz - 2, CX + sx + 2, 20, sz + 2, apexTrim);
      b.set(CX + sx, 26, sz, 'minecraft:amethyst_block');
      b.set(CX + sx, 27, sz, 'minecraft:pearlescent_froglight');
      b.set(CX + sx, 28, sz, 'minecraft:end_rod');
    }
  }

  // Ribbed Cylindrical Observatory Dome & Floating Astrolabe Ring Halo
  b.cylinder(CX, 25, 23, 33, 9.8, 'minecraft:deepslate_tiles', 8.0);
  b.cylinder(CX, 25, 23, 24, 10.6, 'minecraft:crying_obsidian', 7.6);
  for (let deg = 0; deg < 360; deg += 30) {
    const rad = (deg * Math.PI) / 180;
    const wx = Math.round(CX + Math.cos(rad) * 9.4);
    const wz = Math.round(25 + Math.sin(rad) * 9.4);
    b.fillBox(wx, 26, wz, wx, 30, wz, 'minecraft:amethyst_block');
    b.set(wx, 28, wz, 'minecraft:pearlescent_froglight');
  }
  for (let dy = 0; dy <= 8; dy++) {
    const r = Math.sqrt(Math.max(0, 8.6 * 8.6 - dy * dy));
    b.cylinder(CX, 25, 34 + dy, 34 + dy, r, dy % 2 === 0 ? 'minecraft:obsidian' : 'minecraft:crying_obsidian', Math.max(0, r - 1.5));
  }
  // Sharp tilted astrolabe energy ring circling the dome peak
  for (let deg = 0; deg < 360; deg += 12) {
    const rad = (deg * Math.PI) / 180;
    const ax = Math.round(CX + Math.cos(rad) * (lv >= 8 ? 11.4 : 10.2));
    const az = Math.round(25 + Math.sin(rad) * (lv >= 8 ? 11.4 : 10.2));
    const ay = Math.round(37 + Math.sin(rad) * 3.0);
    b.set(ax, ay, az, deg % 36 === 0 ? 'minecraft:pearlescent_froglight' : 'minecraft:amethyst_block');
  }
  b.set(CX, 43, 25, 'minecraft:amethyst_block');
  b.set(CX, 44, 25, 'minecraft:pearlescent_froglight');
  b.set(CX, 45, 25, 'minecraft:end_rod');

  // Carved radial astrolabe ring & void braziers decorating the flat roof terrace
  for (let deg = 0; deg < 360; deg += 30) {
    const rad = (deg * Math.PI) / 180;
    const rx = Math.round(CX + Math.cos(rad) * 12.2);
    const rz = Math.round(25 + Math.sin(rad) * 12.2);
    b.set(rx, 24, rz, deg % 60 === 0 ? apexTrim : 'minecraft:crying_obsidian');
  }
  for (const ox of [-12, 12]) {
    b.set(CX + ox, 24, 33, 'minecraft:amethyst_block');
    b.set(CX + ox, 25, 33, 'minecraft:pearlescent_froglight');
  }

  // Floating Chained Amethyst Monolith Obelisks with vertical calcite ribs & rune collars
  for (const side of [-1, 1]) {
    const ox = CX + side * 25;
    const oy = 25;
    const oz = 26;
    b.placeFloatingIslet(ox, oy, oz, 3.8, 7, 'minecraft:crying_obsidian', 'minecraft:deepslate', 'minecraft:amethyst_block', 440 + side);
    b.fillBox(ox - 1, oy + 1, oz - 1, ox + 1, oy + 12, oz + 1, 'minecraft:obsidian');
    // Vertical glowing amethyst corner rune strips & calcite collar bands
    b.fillBox(ox, oy + 2, oz + 1, ox, oy + 11, oz + 1, 'minecraft:amethyst_block');
    b.fillBox(ox, oy + 2, oz - 1, ox, oy + 11, oz - 1, 'minecraft:amethyst_block');
    b.fillBox(ox - 1, oy + 5, oz - 1, ox + 1, oy + 5, oz + 1, apexTrim);
    b.fillBox(ox - 1, oy + 9, oz - 1, ox + 1, oy + 9, oz + 1, apexTrim);
    b.set(ox, oy + 7, oz + 1, 'minecraft:pearlescent_froglight');
    b.set(ox, oy + 7, oz - 1, 'minecraft:pearlescent_froglight');
    b.set(ox - 1, oy + 7, oz, 'minecraft:pearlescent_froglight');
    b.set(ox + 1, oy + 7, oz, 'minecraft:pearlescent_froglight');
    b.set(ox, oy + 13, oz, 'minecraft:amethyst_block');
    b.set(ox, oy + 14, oz, 'minecraft:pearlescent_froglight');
    b.set(ox, oy + 15, oz, 'minecraft:end_rod');
    b.drawLine(CX + side * 9, 28, 25, ox - side * 1, oy + 6, oz, 'minecraft:iron_bars', 'minecraft:crying_obsidian');
    b.drawLine(CX + side * 15, 19, 25, ox - side * 1, oy, oz, 'minecraft:iron_bars', 'minecraft:polished_deepslate');
  }

  // Progressive Lv.9–10 high sky amethyst beacons tethered to observatory
  if (lv >= 9) {
    for (const side of [-1, 1]) {
      const mx = CX + side * 23;
      b.placeFloatingIslet(mx, 41, 13, 2.8, 6, 'minecraft:amethyst_block', 'minecraft:crying_obsidian', 'minecraft:pearlescent_froglight', 480 + side);
      b.drawLine(CX + side * 9, 31, 22, mx, 39, 13, 'minecraft:iron_bars', 'minecraft:amethyst_block');
      b.set(mx, 42, 13, 'minecraft:beacon');
      b.set(mx, 43, 13, 'minecraft:end_rod');
    }
  }

  // Hollow Ancient Void Sanctum Arena Hall (boss-ready, zero entities!)
  b.carveBox(CX - 13, 10, 17, CX + 13, 20, 33);
  for (let x = CX - 13; x <= CX + 13; x++) {
    for (let z = 17; z <= 33; z++) {
      const dist = Math.hypot(x - CX, z - 25);
      if (dist < 2.7) b.set(x, 9, z, 'minecraft:pearlescent_froglight');
      else if (Math.abs(dist - 5.8) < 0.65 || Math.abs(dist - 9.8) < 0.65) {
        b.set(x, 9, z, 'minecraft:amethyst_block');
      } else {
        b.set(x, 9, z, (x + z) % 2 === 0 ? 'minecraft:deepslate_tiles' : 'minecraft:obsidian');
      }
    }
  }
  for (const px of [-8, 8]) {
    for (const pz of [20, 30]) {
      b.fillBox(CX + px, 10, pz, CX + px, 20, pz, 'minecraft:crying_obsidian');
      b.set(CX + px, 14, pz, 'minecraft:pearlescent_froglight');
      b.set(CX + px, 18, pz, apexTrim);
    }
  }
  // Arcane Void altar dais
  b.cylinder(CX, 25, 10, 10, 2.8, 'minecraft:purpur_block');
  b.set(CX, 11, 25, 'minecraft:enchanting_table');
  b.set(CX - 2, 11, 25, 'minecraft:lectern');
  b.set(CX + 2, 11, 25, 'minecraft:ender_chest');

  // Dramatic massive CIRCULAR glowing purple void portal archway with crisp beveled rim
  b.carveBox(CX - 6, 10, 33, CX + 6, 21, 38);
  for (let dx = -8; dx <= 8; dx++) {
    for (let dy = -1; dy <= 14; dy++) {
      const d = Math.hypot(dx, dy - 5.5);
      if (d <= 7.8 && d > 7.0) {
        if ((Math.abs(dx) + dy) % 2 === 0) {
          b.set(CX + dx, 10 + dy, 35, 'minecraft:amethyst_block');
        }
      } else if (d <= 7.1 && d >= 4.7) {
        b.set(CX + dx, 10 + dy, 36, Math.abs(dx) % 2 === 0 ? 'minecraft:crying_obsidian' : apexTrim);
        b.set(CX + dx, 10 + dy, 35, 'minecraft:amethyst_block');
      } else if (d < 4.7 && dy >= 0) {
        const rim = d > 3.5;
        b.set(CX + dx, 10 + dy, 36, rim ? 'minecraft:pearlescent_froglight' : d > 2.2 ? 'minecraft:magenta_concrete' : 'minecraft:purple_concrete');
      }
    }
  }
  b.carveBox(CX - 2, 10, 34, CX + 2, 15, 38);

  b.placeScaledLoot(
    [
      [CX - 2, 10, 19],
      [CX + 2, 10, 19],
      [CX, 10, 18],
      [CX - 4, 10, 19],
      [CX + 4, 10, 19],
    ],
    [
      [CX - 11, 10, 25],
      [CX + 11, 10, 25],
      [CX - 11, 10, 20],
      [CX + 11, 10, 20],
    ],
    [
      [CX - 11, 10, 31],
      [CX + 11, 10, 31],
      [CX - 11, 10, 18],
      [CX + 11, 10, 18],
    ],
    levelMeta,
    includeLoot
  );
}

export function buildMythicDungeon(options: MythicDungeonOptions): GeneratedMythicDungeon {
  const includeLoot = options.includeLoot !== false;
  const level: MythicLevel = options.level
    ? clampMythicLevel(options.level)
    : options.difficulty
      ? mapDifficultyToMythicLevel(options.difficulty)
      : 1;
  const levelMeta = MYTHIC_LEVEL_META_BY_NUM[level];
  const meta = MYTHIC_DUNGEON_BY_ID[options.id] ?? MYTHIC_DUNGEONS[0];
  const builder = new MythicBuilder();

  let arenaCenter = { x: CX, y: 10, z: 26 };
  switch (meta.id) {
    case 'shaiva':
      buildShaivaDungeon(builder, level, levelMeta, includeLoot);
      arenaCenter = { x: CX, y: 10, z: 26 };
      break;
    case 'vaishnava':
      buildVaishnavaDungeon(builder, level, levelMeta, includeLoot);
      arenaCenter = { x: CX, y: 9, z: 28 };
      break;
    case 'asura':
      buildAsuraDungeon(builder, level, levelMeta, includeLoot);
      arenaCenter = { x: CX, y: 10, z: 26 };
      break;
    case 'ancient':
      buildAncientDungeon(builder, level, levelMeta, includeLoot);
      arenaCenter = { x: CX, y: 10, z: 25 };
      break;
  }

  // Monumental Mythic Sky-Crown & corner spires utilizing the expanded 64-block height
  // (keeps interior hollow arena & chest placements completely untouched!)
  const skyTheme =
    meta.id === 'shaiva'
      ? { ring: 'minecraft:calcite', accent: 'minecraft:diamond_block', glow: 'minecraft:sea_lantern', spire: 'minecraft:blue_ice' }
      : meta.id === 'vaishnava'
        ? { ring: 'minecraft:smooth_quartz', accent: 'minecraft:gold_block', glow: 'minecraft:ochre_froglight', spire: 'minecraft:oxidized_copper' }
        : meta.id === 'asura'
          ? { ring: 'minecraft:polished_blackstone', accent: 'minecraft:obsidian', glow: 'minecraft:shroomlight', spire: 'minecraft:red_nether_brick' }
          : { ring: 'minecraft:deepslate_tiles', accent: 'minecraft:crying_obsidian', glow: 'minecraft:sea_lantern', spire: 'minecraft:amethyst_block' };

  const crownY = 53;
  const crownRadius = 11 + Math.min(4, Math.floor(level / 3));
  for (let deg = 0; deg < 360; deg += 10) {
    const rad = (deg * Math.PI) / 180;
    const rx = Math.round(CX + Math.cos(rad) * crownRadius);
    const rz = Math.round(CZ - 2 + Math.sin(rad) * crownRadius);
    builder.set(rx, crownY, rz, deg % 30 === 0 ? skyTheme.accent : skyTheme.ring);
    if (deg % 45 === 0) {
      builder.set(rx, crownY + 1, rz, skyTheme.glow);
      if (level >= 4) builder.set(rx, crownY + 2, rz, skyTheme.spire);
      if (level >= 7) builder.set(rx, crownY + 3, rz, 'minecraft:end_rod');
    }
  }
  // 4 floating cardinal spire fins rising into y=55..62
  const cardinalOffsets = [
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
  ];
  const finHeight = 3 + Math.min(6, Math.floor(level * 0.65));
  for (const [ox, oz] of cardinalOffsets) {
    const fx = CX + ox * (crownRadius + 2);
    const fz = CZ - 2 + oz * (crownRadius + 2);
    for (let dy = 0; dy < finHeight; dy++) {
      builder.set(fx, crownY + dy, fz, dy % 2 === 0 ? skyTheme.accent : skyTheme.spire);
    }
    builder.set(fx, crownY + finHeight, fz, skyTheme.glow);
    if (level >= 6 && crownY + finHeight + 1 < SIZE_Y) {
      builder.set(fx, crownY + finHeight + 1, fz, 'minecraft:end_rod');
    }
  }

  const { grid, chestPlacements, lootTableResolver } = builder.finalize(level);
  const bossChestCount = chestPlacements.filter((c) => c.tier === 'boss').length;

  return {
    id: meta.id,
    meta,
    level,
    levelMeta,
    difficulty: levelMeta.tierGroup,
    grid,
    arenaCenter,
    chestPlacements,
    bossChestCount,
    summaryText: `${meta.name} · Lv.${level} ${levelMeta.rankName} · ${SIZE_X}×${SIZE_Y}×${SIZE_Z} · ${chestPlacements.length} chests (no boss)`,
    lootTableResolver,
  };
}

export async function buildMythicDungeonMcPack(
  options: MythicDungeonOptions,
  compat: GameCompatMode = 'universal'
): Promise<{ pack: BuiltMcPack; dungeon: GeneratedMythicDungeon }> {
  const dungeon = buildMythicDungeon(options);
  // Bundle ALL 10 difficulty levels (30 Bedrock loot JSON files) inside one single .mcpack!
  const allLootTables = generateAllMythicLootTables();
  const lootTableFiles = allLootTables.map((t) => ({ path: t.path, content: t.content }));

  // Attach clean boss-ready metadata JSON so future boss encounters plug directly into all 10 tiers
  const bossConfigManifest = {
    path: `data/${dungeon.id}_mythic_tiers.json`,
    content: JSON.stringify(
      {
        dungeonId: dungeon.id,
        name: dungeon.meta.name,
        selectedLevel: dungeon.level,
        structureSize: { x: SIZE_X, y: SIZE_Y, z: SIZE_Z },
        arenaCenter: dungeon.arenaCenter,
        bossesEnabled: false,
        tiers: MYTHIC_DIFFICULTY_LEVELS.map((m) => ({
          level: m.level,
          rankName: m.rankName,
          bossHpMult: m.bossHpMult,
          bossDmgMult: m.bossDmgMult,
          chests: {
            boss: m.bossChestCount,
            dungeon: m.dungeonChestCount,
            supply: m.supplyBarrelCount,
          },
          lootTables: {
            boss: getMythicLootTablePath('boss', m.level),
            dungeon: getMythicLootTablePath('dungeon', m.level),
            supply: getMythicLootTablePath('supply', m.level),
          },
        })),
      },
      null,
      2
    ),
  };

  const pack = await buildMcPack(dungeon.grid, {
    name: `${dungeon.meta.name} (Lv.${dungeon.level} ${dungeon.levelMeta.rankName})`,
    description: `${dungeon.meta.subtitle} sharp cathedral dungeon (Lv.1–10 tiers, all 30 loot tables bundled, no bosses spawned yet).`,
    namespace: `bs_${dungeon.id}`,
    compat,
    blockLootTable: dungeon.lootTableResolver,
    lootTableFiles: [...lootTableFiles, bossConfigManifest],
  });

  return { pack, dungeon };
}
