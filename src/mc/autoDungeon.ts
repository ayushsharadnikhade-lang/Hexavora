import type { GameCompatMode } from './compat';
import { buildMcPack, type BuiltMcPack } from './mcpack';
import type { BlockLootTableResolver } from './nbt';
import { BLOCK_BY_ID } from './palette';
import type { VoxelGrid } from './voxelizer';

export type DungeonDifficulty = 'easy' | 'normal' | 'hard' | 'hardcore';
export type DungeonLootTier = 'dungeon' | 'boss' | 'supply';
export type DungeonTheme = 'mossy_ruins' | 'deepslate_crypt' | 'obsidian_sanctum';
export type DungeonRoomKind =
  | 'entrance'
  | 'hub'
  | 'barracks'
  | 'library'
  | 'forge'
  | 'crypt_cells'
  | 'boss_sanctum';

export interface DungeonThemeMeta {
  id: DungeonTheme;
  label: string;
  accentHex: string;
  description: string;
}

export const DUNGEON_THEMES: DungeonThemeMeta[] = [
  {
    id: 'mossy_ruins',
    label: 'Mossy Ruins',
    accentHex: '#4ADE80',
    description: 'Overgrown stone brick chambers with warm lanterns and mossy pillars.',
  },
  {
    id: 'deepslate_crypt',
    label: 'Deepslate Crypt',
    accentHex: '#38BDF8',
    description: 'Cold subterranean slate halls lit by cyan soul lanterns and iron bars.',
  },
  {
    id: 'obsidian_sanctum',
    label: 'Obsidian Sanctum',
    accentHex: '#C084FC',
    description: 'Volcanic blackstone fortress with crying obsidian altars and magma hazards.',
  },
];

export interface DungeonChestPlacement {
  x: number;
  y: number;
  z: number;
  tier: DungeonLootTier;
  roomKind: DungeonRoomKind;
  blockId: 'minecraft:chest' | 'minecraft:barrel';
}

export interface DungeonRoomInfo {
  kind: DungeonRoomKind;
  label: string;
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  cx: number;
  cz: number;
}

export interface BedrockLootEntry {
  type: 'item';
  name: string;
  weight: number;
  functions?: Array<
    | { function: 'set_count'; count: { min: number; max: number } }
    | { function: 'enchant_with_levels'; levels: { min: number; max: number }; treasure: boolean }
  >;
}

export interface BedrockLootTableFile {
  tier: DungeonLootTier;
  path: string;
  rollsText: string;
  summaryItems: string[];
  json: {
    pools: {
      rolls: { min: number; max: number };
      entries: BedrockLootEntry[];
    }[];
  };
  content: string;
}

export interface DifficultyLootTierPreview {
  tier: DungeonLootTier;
  label: string;
  path: string;
  rollsText: string;
  highlights: string[];
}

export interface AutoDungeonOptions {
  seed: number;
  difficulty: DungeonDifficulty;
  theme?: DungeonTheme;
  /** Compact 31x9x31 mode for infinite Bedrock chunk-safe whole-world placement. */
  compact?: boolean;
  /** Include chest/barrel containers inside generated rooms. Defaults to true. */
  includeLoot?: boolean;
}

export interface GeneratedAutoDungeon {
  grid: VoxelGrid;
  theme: DungeonTheme;
  difficulty: DungeonDifficulty;
  seed: number;
  rooms: DungeonRoomInfo[];
  chestPlacements: DungeonChestPlacement[];
  bossChestCount: number;
  summaryText: string;
  /** Lookup callback for encodeMcStructure that tags every chest/barrel with its tier LootTable. */
  lootTableResolver: BlockLootTableResolver;
}

function mulberry32(seed: number): () => number {
  let a = (seed | 0) ^ 0x9e3779b9;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getDungeonLootTablePath(
  tier: DungeonLootTier,
  difficulty: DungeonDifficulty
): string {
  return `loot_tables/chests/bwg_${tier}_${difficulty}.json`;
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

/**
 * Generates valid Minecraft Bedrock 1.21+ JSON loot tables scaled by difficulty level.
 * Every tier (dungeon rooms, boss sanctum vault, supply barrels/watchtowers) scales meaningfully
 * from forgiving starter survival on Easy up to high-risk endgame trophies on Hardcore.
 */
export function generateDifficultyLootTables(
  difficulty: DungeonDifficulty
): BedrockLootTableFile[] {
  const specs: Record<
    DungeonDifficulty,
    {
      dungeon: {
        rolls: [number, number];
        highlights: string[];
        pools: BedrockLootTableFile['json']['pools'];
      };
      boss: {
        rolls: [number, number];
        highlights: string[];
        pools: BedrockLootTableFile['json']['pools'];
      };
      supply: {
        rolls: [number, number];
        highlights: string[];
        pools: BedrockLootTableFile['json']['pools'];
      };
    }
  > = {
    easy: {
      dungeon: {
        rolls: [5, 8],
        highlights: ['Bread ×3–6', 'Iron Ingot ×3–7', 'Iron Sword', 'Torch ×8–16', 'Golden Apple'],
        pools: [
          {
            rolls: { min: 5, max: 8 },
            entries: [
              itemEntry('minecraft:bread', 18, 3, 6),
              itemEntry('minecraft:cooked_beef', 14, 2, 5),
              itemEntry('minecraft:iron_ingot', 16, 3, 7),
              itemEntry('minecraft:torch', 16, 8, 16),
              itemEntry('minecraft:coal', 14, 4, 10),
              itemEntry('minecraft:iron_sword', 8, 1, 1),
              itemEntry('minecraft:iron_chestplate', 6, 1, 1),
              itemEntry('minecraft:emerald', 10, 2, 5),
              itemEntry('minecraft:golden_apple', 6, 1, 2),
              itemEntry('minecraft:arrow', 12, 8, 16),
            ],
          },
        ],
      },
      boss: {
        rolls: [5, 7],
        highlights: ['Iron Armor', 'Golden Apple ×2–3', 'Emerald ×4–8', 'Diamond ×1–2', 'Enchanted Book'],
        pools: [
          {
            rolls: { min: 4, max: 5 },
            entries: [
              itemEntry('minecraft:golden_apple', 14, 2, 3),
              itemEntry('minecraft:emerald', 14, 4, 8),
              itemEntry('minecraft:diamond', 10, 1, 2),
              itemEntry('minecraft:gold_ingot', 14, 4, 9),
              itemEntry('minecraft:iron_pickaxe', 10, 1, 1, [8, 16]),
              itemEntry('minecraft:iron_chestplate', 10, 1, 1, [8, 15]),
              itemEntry('minecraft:book', 8, 1, 1, [12, 20]),
            ],
          },
          {
            rolls: { min: 1, max: 2 },
            entries: [
              itemEntry('minecraft:shield', 12, 1, 1),
              itemEntry('minecraft:saddle', 10, 1, 1),
              itemEntry('minecraft:experience_bottle', 12, 3, 6),
            ],
          },
        ],
      },
      supply: {
        rolls: [4, 6],
        highlights: ['Oak Planks ×8–16', 'Bread ×3–5', 'Torch ×6–12', 'Coal ×4–8', 'Iron Ingot ×2–4'],
        pools: [
          {
            rolls: { min: 4, max: 6 },
            entries: [
              itemEntry('minecraft:oak_planks', 16, 8, 16),
              itemEntry('minecraft:bread', 18, 3, 5),
              itemEntry('minecraft:cooked_porkchop', 12, 2, 4),
              itemEntry('minecraft:torch', 16, 6, 12),
              itemEntry('minecraft:coal', 14, 4, 8),
              itemEntry('minecraft:iron_ingot', 10, 2, 4),
              itemEntry('minecraft:stick', 10, 6, 12),
            ],
          },
        ],
      },
    },
    normal: {
      dungeon: {
        rolls: [4, 6],
        highlights: ['Iron Ingot ×2–5', 'Gold Ingot ×2–4', 'Arrow ×6–14', 'Emerald ×1–4', 'Rare Diamond'],
        pools: [
          {
            rolls: { min: 4, max: 6 },
            entries: [
              itemEntry('minecraft:iron_ingot', 16, 2, 5),
              itemEntry('minecraft:gold_ingot', 12, 2, 4),
              itemEntry('minecraft:coal', 14, 3, 8),
              itemEntry('minecraft:bread', 12, 2, 4),
              itemEntry('minecraft:cooked_beef', 10, 1, 3),
              itemEntry('minecraft:arrow', 14, 6, 14),
              itemEntry('minecraft:emerald', 10, 1, 4),
              itemEntry('minecraft:golden_apple', 6, 1, 1),
              itemEntry('minecraft:diamond', 4, 1, 2),
              itemEntry('minecraft:iron_sword', 6, 1, 1, [6, 12]),
            ],
          },
        ],
      },
      boss: {
        rolls: [5, 7],
        highlights: ['Diamond ×2–4', 'Enchanted Iron Sword', 'Golden Apple ×1–2', 'Ender Pearl ×2–4', 'XP Bottles'],
        pools: [
          {
            rolls: { min: 4, max: 5 },
            entries: [
              itemEntry('minecraft:diamond', 14, 2, 4),
              itemEntry('minecraft:emerald', 12, 3, 7),
              itemEntry('minecraft:iron_sword', 10, 1, 1, [14, 22]),
              itemEntry('minecraft:golden_apple', 12, 1, 2),
              itemEntry('minecraft:ender_pearl', 10, 2, 4),
              itemEntry('minecraft:gold_ingot', 12, 4, 8),
              itemEntry('minecraft:book', 8, 1, 1, [16, 26]),
            ],
          },
          {
            rolls: { min: 1, max: 2 },
            entries: [
              itemEntry('minecraft:experience_bottle', 14, 4, 8),
              itemEntry('minecraft:name_tag', 8, 1, 1),
              itemEntry('minecraft:diamond_pickaxe', 5, 1, 1, [12, 20]),
            ],
          },
        ],
      },
      supply: {
        rolls: [3, 5],
        highlights: ['Bread ×2–4', 'Torch ×4–8', 'Arrow ×6–12', 'Coal ×2–6', 'Iron Nugget'],
        pools: [
          {
            rolls: { min: 3, max: 5 },
            entries: [
              itemEntry('minecraft:bread', 16, 2, 4),
              itemEntry('minecraft:torch', 14, 4, 8),
              itemEntry('minecraft:arrow', 14, 6, 12),
              itemEntry('minecraft:coal', 14, 2, 6),
              itemEntry('minecraft:iron_nugget', 12, 4, 10),
              itemEntry('minecraft:leather', 10, 2, 4),
              itemEntry('minecraft:shield', 6, 1, 1),
            ],
          },
        ],
      },
    },
    hard: {
      dungeon: {
        rolls: [4, 6],
        highlights: ['Diamond ×1–3', 'Golden Apple ×1–2', 'Ender Pearl ×2–5', 'Obsidian ×3–6', 'Blaze Powder'],
        pools: [
          {
            rolls: { min: 4, max: 6 },
            entries: [
              itemEntry('minecraft:diamond', 14, 1, 3),
              itemEntry('minecraft:golden_apple', 12, 1, 2),
              itemEntry('minecraft:ender_pearl', 12, 2, 5),
              itemEntry('minecraft:obsidian', 12, 3, 6),
              itemEntry('minecraft:blaze_powder', 10, 2, 4),
              itemEntry('minecraft:gold_ingot', 14, 4, 8),
              itemEntry('minecraft:emerald', 10, 3, 6),
              itemEntry('minecraft:arrow', 12, 10, 20),
              itemEntry('minecraft:iron_leggings', 7, 1, 1, [16, 24]),
              itemEntry('minecraft:netherite_scrap', 4, 1, 2),
            ],
          },
        ],
      },
      boss: {
        rolls: [5, 8],
        highlights: ['Enchanted Diamond Gear', 'Netherite Scrap ×1–3', 'Enchanted Golden Apple', 'Ender Pearl ×4–8', 'Totem Chance'],
        pools: [
          {
            rolls: { min: 4, max: 6 },
            entries: [
              itemEntry('minecraft:diamond_sword', 10, 1, 1, [20, 30]),
              itemEntry('minecraft:diamond_chestplate', 8, 1, 1, [20, 30]),
              itemEntry('minecraft:netherite_scrap', 12, 1, 3),
              itemEntry('minecraft:diamond', 14, 3, 6),
              itemEntry('minecraft:ender_pearl', 12, 4, 8),
              itemEntry('minecraft:golden_apple', 12, 2, 4),
              itemEntry('minecraft:book', 10, 1, 1, [24, 30]),
            ],
          },
          {
            rolls: { min: 1, max: 2 },
            entries: [
              itemEntry('minecraft:enchanted_golden_apple', 8, 1, 1),
              itemEntry('minecraft:totem_of_undying', 5, 1, 1),
              itemEntry('minecraft:experience_bottle', 14, 6, 12),
            ],
          },
        ],
      },
      supply: {
        rolls: [3, 4],
        highlights: ['Arrow ×8–16', 'Golden Carrot ×2–4', 'Torch ×4–8', 'Obsidian ×1–3', 'Iron Ingot ×1–3'],
        pools: [
          {
            rolls: { min: 3, max: 4 },
            entries: [
              itemEntry('minecraft:arrow', 16, 8, 16),
              itemEntry('minecraft:golden_carrot', 14, 2, 4),
              itemEntry('minecraft:torch', 12, 4, 8),
              itemEntry('minecraft:obsidian', 10, 1, 3),
              itemEntry('minecraft:iron_ingot', 12, 1, 3),
              itemEntry('minecraft:flint_and_steel', 8, 1, 1),
            ],
          },
        ],
      },
    },
    hardcore: {
      dungeon: {
        rolls: [3, 6],
        highlights: ['Diamond ×2–5', 'Netherite Scrap ×1–2', 'Enchanted Diamond Sword', 'Obsidian ×4–8', 'Ender Pearl ×3–6'],
        pools: [
          {
            rolls: { min: 3, max: 6 },
            entries: [
              itemEntry('minecraft:diamond', 14, 2, 5),
              itemEntry('minecraft:netherite_scrap', 12, 1, 2),
              itemEntry('minecraft:ender_pearl', 14, 3, 6),
              itemEntry('minecraft:obsidian', 12, 4, 8),
              itemEntry('minecraft:golden_apple', 12, 2, 3),
              itemEntry('minecraft:blaze_powder', 10, 2, 5),
              itemEntry('minecraft:diamond_sword', 8, 1, 1, [24, 30]),
              itemEntry('minecraft:emerald', 10, 4, 8),
              itemEntry('minecraft:experience_bottle', 12, 4, 10),
            ],
          },
        ],
      },
      boss: {
        rolls: [5, 7],
        highlights: ['Totem of Undying', 'Netherite Ingot ×1–2', 'Enchanted Golden Apple ×1–2', 'Diamond Chestplate (Lvl 30)', 'End Crystals'],
        pools: [
          {
            rolls: { min: 3, max: 5 },
            entries: [
              itemEntry('minecraft:netherite_ingot', 14, 1, 2),
              itemEntry('minecraft:diamond_sword', 12, 1, 1, [28, 30]),
              itemEntry('minecraft:diamond_chestplate', 10, 1, 1, [28, 30]),
              itemEntry('minecraft:diamond', 14, 4, 8),
              itemEntry('minecraft:book', 10, 1, 1, [28, 30]),
              itemEntry('minecraft:emerald', 10, 6, 12),
            ],
          },
          {
            rolls: { min: 2, max: 2 },
            entries: [
              itemEntry('minecraft:totem_of_undying', 14, 1, 1),
              itemEntry('minecraft:enchanted_golden_apple', 12, 1, 2),
              itemEntry('minecraft:end_crystal', 8, 1, 2),
              itemEntry('minecraft:experience_bottle', 10, 8, 16),
            ],
          },
        ],
      },
      supply: {
        rolls: [2, 3],
        highlights: ['Golden Carrot ×1–3', 'Arrow ×10–18', 'Ender Pearl ×1–2', 'Obsidian ×2–4'],
        pools: [
          {
            rolls: { min: 2, max: 3 },
            entries: [
              itemEntry('minecraft:golden_carrot', 14, 1, 3),
              itemEntry('minecraft:arrow', 16, 10, 18),
              itemEntry('minecraft:ender_pearl', 10, 1, 2),
              itemEntry('minecraft:obsidian', 12, 2, 4),
              itemEntry('minecraft:string', 10, 3, 6),
              itemEntry('minecraft:torch', 10, 3, 6),
            ],
          },
        ],
      },
    },
  };

  const active = specs[difficulty] ?? specs.normal;
  const tiers: DungeonLootTier[] = ['dungeon', 'boss', 'supply'];
  return tiers.map((tier) => {
    const s = active[tier];
    const json = { pools: s.pools };
    const path = getDungeonLootTablePath(tier, difficulty);
    return {
      tier,
      path,
      rollsText: `${s.rolls[0]}–${s.rolls[1]} rolls`,
      summaryItems: s.highlights,
      json,
      content: JSON.stringify(json, null, 2),
    };
  });
}

export function getDifficultyLootPreview(difficulty: DungeonDifficulty): DifficultyLootTierPreview[] {
  const labels: Record<DungeonLootTier, string> = {
    dungeon: 'Dungeon Rooms',
    boss: 'Boss Vault',
    supply: 'Supply & Camps',
  };
  return generateDifficultyLootTables(difficulty).map((lt) => ({
    tier: lt.tier,
    label: labels[lt.tier],
    path: lt.path,
    rollsText: lt.rollsText,
    highlights: lt.summaryItems,
  }));
}

/**
 * Default container loot resolver for non-dungeon world structures (watchtowers, cabins, pyramids, crypts).
 * Routes chests near dungeon boss centers or high-value rooms to the boss tier automatically.
 */
export function createDefaultLootTableResolver(
  difficulty: DungeonDifficulty,
  defaultTier: DungeonLootTier = 'dungeon'
): BlockLootTableResolver {
  return (_x, _y, _z, blockId) => {
    if (blockId === 'minecraft:barrel') {
      return getDungeonLootTablePath('supply', difficulty);
    }
    if (blockId === 'minecraft:chest' || blockId === 'minecraft:trapped_chest') {
      return getDungeonLootTablePath(defaultTier, difficulty);
    }
    return null;
  };
}

class DungeonGridBuilder {
  readonly sizeX: number;
  readonly sizeY: number;
  readonly sizeZ: number;
  readonly cells: Int32Array;
  private palette: string[] = [];
  private paletteMap = new Map<string, number>();

  constructor(sizeX: number, sizeY: number, sizeZ: number) {
    this.sizeX = sizeX;
    this.sizeY = sizeY;
    this.sizeZ = sizeZ;
    this.cells = new Int32Array(sizeX * sizeY * sizeZ);
    this.cells.fill(-1);
  }

  private paletteIndex(blockId: string | null): number {
    if (!blockId || blockId === 'minecraft:air') return -1;
    const resolved = BLOCK_BY_ID[blockId] ? blockId : 'minecraft:stone_bricks';
    let idx = this.paletteMap.get(resolved);
    if (idx === undefined) {
      idx = this.palette.length;
      this.palette.push(resolved);
      this.paletteMap.set(resolved, idx);
    }
    return idx;
  }

  inBounds(x: number, y: number, z: number): boolean {
    return x >= 0 && x < this.sizeX && y >= 0 && y < this.sizeY && z >= 0 && z < this.sizeZ;
  }

  set(x: number, y: number, z: number, blockId: string | null): void {
    const ix = Math.round(x);
    const iy = Math.round(y);
    const iz = Math.round(z);
    if (!this.inBounds(ix, iy, iz)) return;
    const idx = (ix * this.sizeY + iy) * this.sizeZ + iz;
    this.cells[idx] = this.paletteIndex(blockId);
  }

  fillBox(
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    blockId: string | null
  ): void {
    const minX = Math.max(0, Math.min(Math.round(x0), Math.round(x1)));
    const maxX = Math.min(this.sizeX - 1, Math.max(Math.round(x0), Math.round(x1)));
    const minY = Math.max(0, Math.min(Math.round(y0), Math.round(y1)));
    const maxY = Math.min(this.sizeY - 1, Math.max(Math.round(y0), Math.round(y1)));
    const minZ = Math.max(0, Math.min(Math.round(z0), Math.round(z1)));
    const maxZ = Math.min(this.sizeZ - 1, Math.max(Math.round(z0), Math.round(z1)));
    const pIdx = this.paletteIndex(blockId);
    for (let x = minX; x <= maxX; x++) {
      for (let y = minY; y <= maxY; y++) {
        const base = (x * this.sizeY + y) * this.sizeZ;
        for (let z = minZ; z <= maxZ; z++) {
          this.cells[base + z] = pIdx;
        }
      }
    }
  }

  toVoxelGrid(): VoxelGrid {
    let blockCount = 0;
    const counts: Record<string, number> = {};
    for (let i = 0; i < this.cells.length; i++) {
      const pIdx = this.cells[i];
      if (pIdx < 0) continue;
      blockCount++;
      const id = this.palette[pIdx];
      counts[id] = (counts[id] ?? 0) + 1;
    }

    // Build top-down interior blueprint at floor+1 height so 2D mode shows every room, chest & altar
    const blueprintCells: (string | null)[] = new Array(this.sizeX * this.sizeZ).fill(null);
    const sliceY = Math.min(1, this.sizeY - 1);
    for (let z = 0; z < this.sizeZ; z++) {
      for (let x = 0; x < this.sizeX; x++) {
        const fg = this.cells[(x * this.sizeY + sliceY) * this.sizeZ + z];
        const fl = this.cells[(x * this.sizeY + 0) * this.sizeZ + z];
        const pIdx = fg >= 0 ? fg : fl;
        blueprintCells[z * this.sizeX + x] = pIdx >= 0 ? this.palette[pIdx] : null;
      }
    }

    return {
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
        cells: blueprintCells,
      },
    };
  }
}

interface ThemeBlocks {
  wall: string;
  wallAlt: string;
  floor: string;
  floorAlt: string;
  pillar: string;
  trim: string;
  lamp: string;
  carpet: string;
  altar: string;
}

const THEME_BLOCKS: Record<DungeonTheme, ThemeBlocks> = {
  mossy_ruins: {
    wall: 'minecraft:stone_bricks',
    wallAlt: 'minecraft:mossy_stone_bricks',
    floor: 'minecraft:cobblestone',
    floorAlt: 'minecraft:mossy_cobblestone',
    pillar: 'minecraft:mossy_stone_bricks',
    trim: 'minecraft:spruce_planks',
    lamp: 'minecraft:lantern',
    carpet: 'minecraft:green_wool',
    altar: 'minecraft:emerald_block',
  },
  deepslate_crypt: {
    wall: 'minecraft:deepslate_bricks',
    wallAlt: 'minecraft:deepslate_tiles',
    floor: 'minecraft:polished_deepslate',
    floorAlt: 'minecraft:deepslate_bricks',
    pillar: 'minecraft:deepslate_tiles',
    trim: 'minecraft:dark_oak_planks',
    lamp: 'minecraft:soul_lantern',
    carpet: 'minecraft:cyan_wool',
    altar: 'minecraft:diamond_block',
  },
  obsidian_sanctum: {
    wall: 'minecraft:polished_blackstone',
    wallAlt: 'minecraft:blackstone',
    floor: 'minecraft:deepslate_tiles',
    floorAlt: 'minecraft:blackstone',
    pillar: 'minecraft:crying_obsidian',
    trim: 'minecraft:obsidian',
    lamp: 'minecraft:soul_lantern',
    carpet: 'minecraft:red_wool',
    altar: 'minecraft:netherite_block',
  },
};

const ROOM_LABELS: Record<DungeonRoomKind, string> = {
  entrance: 'Entry Gatehouse',
  hub: 'Central Rotunda',
  barracks: 'Guard Barracks',
  library: 'Arcane Library',
  forge: 'Iron Forge',
  crypt_cells: 'Prison Cellblock',
  boss_sanctum: 'Boss Sanctum',
};

/**
 * Generates a deterministic, interconnected procedural multi-room dungeon with:
 * - Entry gatehouse (South) -> Central Hub -> branching themed rooms + Boss Sanctum (North)
 * - Difficulty-scaled room count & magma/hazard density
 * - Theme-matched architecture, lanterns/soul lanterns, bookshelves, anvils, iron bars
 * - Tagged chest/barrel placements bound to difficulty-scaled Bedrock LootTables
 */
export function buildAutoDungeon(options: AutoDungeonOptions): GeneratedAutoDungeon {
  const {
    seed,
    difficulty,
    theme = difficulty === 'hardcore'
      ? 'obsidian_sanctum'
      : difficulty === 'hard'
        ? 'deepslate_crypt'
        : 'mossy_ruins',
    compact = false,
    includeLoot = true,
  } = options;

  const rng = mulberry32(seed + difficulty.length * 97 + theme.length * 31);
  const mats = THEME_BLOCKS[theme];

  const sizeX = compact ? 31 : 43;
  const sizeY = compact ? 9 : 11;
  const sizeZ = compact ? 31 : 43;
  const ceilY = sizeY - 2;
  const gb = new DungeonGridBuilder(sizeX, sizeY, sizeZ);

  // Fill outer solid bedrock/stone dungeon shell so walls and corridors carve cleanly
  gb.fillBox(0, 0, 0, sizeX - 1, sizeY - 1, sizeZ - 1, mats.wall);
  // Subtle masonry variation on walls
  for (let x = 0; x < sizeX; x++) {
    for (let z = 0; z < sizeZ; z++) {
      if (rng() > 0.72) {
        gb.set(x, ceilY - 1, z, mats.wallAlt);
        gb.set(x, 0, z, mats.floorAlt);
      }
    }
  }

  const cx = Math.floor(sizeX / 2);
  const cz = Math.floor(sizeZ / 2);

  const rooms: DungeonRoomInfo[] = [];
  const chestPlacements: DungeonChestPlacement[] = [];
  const chestTierByKey = new Map<string, DungeonLootTier>();

  const placeContainer = (
    x: number,
    y: number,
    z: number,
    tier: DungeonLootTier,
    roomKind: DungeonRoomKind,
    blockId: 'minecraft:chest' | 'minecraft:barrel' = 'minecraft:chest'
  ) => {
    if (!includeLoot) return;
    const rx = Math.round(x);
    const ry = Math.round(y);
    const rz = Math.round(z);
    if (!gb.inBounds(rx, ry, rz)) return;
    gb.set(rx, ry, rz, blockId);
    const key = `${rx},${ry},${rz}`;
    chestTierByKey.set(key, tier);
    chestPlacements.push({ x: rx, y: ry, z: rz, tier, roomKind, blockId });
  };

  const carveRoom = (
    kind: DungeonRoomKind,
    x0: number,
    z0: number,
    x1: number,
    z1: number,
    height = ceilY - 1
  ): DungeonRoomInfo => {
    const minX = Math.max(1, Math.min(x0, x1));
    const maxX = Math.min(sizeX - 2, Math.max(x0, x1));
    const minZ = Math.max(1, Math.min(z0, z1));
    const maxZ = Math.min(sizeZ - 2, Math.max(z0, z1));

    // Clear interior volume (keep roof at y = ceilY+1..sizeY-1 so slice/Peek Crypt opens cleanly)
    gb.fillBox(minX, 1, minZ, maxX, Math.min(ceilY, height), maxZ, null);
    // Floor paving
    for (let x = minX; x <= maxX; x++) {
      for (let z = minZ; z <= maxZ; z++) {
        gb.set(x, 0, z, (x + z) % 3 === 0 ? mats.floorAlt : mats.floor);
      }
    }
    const info: DungeonRoomInfo = {
      kind,
      label: ROOM_LABELS[kind],
      x0: minX,
      z0: minZ,
      x1: maxX,
      z1: maxZ,
      cx: Math.floor((minX + maxX) / 2),
      cz: Math.floor((minZ + maxZ) / 2),
    };
    rooms.push(info);
    return info;
  };

  const carveCorridor = (ax: number, az: number, bx: number, bz: number, halfW = 1) => {
    const sx = Math.min(ax, bx);
    const ex = Math.max(ax, bx);
    for (let x = sx; x <= ex; x++) {
      gb.fillBox(x, 1, az - halfW, x, Math.min(ceilY - 1, 5), az + halfW, null);
      gb.fillBox(x, 0, az - halfW, x, 0, az + halfW, mats.floor);
    }
    const sz = Math.min(az, bz);
    const ez = Math.max(az, bz);
    for (let z = sz; z <= ez; z++) {
      gb.fillBox(bx - halfW, 1, z, bx + halfW, Math.min(ceilY - 1, 5), z, null);
      gb.fillBox(bx - halfW, 0, z, bx + halfW, 0, z, mats.floor);
    }
  };

  // Room layout offsets depend cleanly on compact vs full multi-room footprint
  const hubR = compact ? 4 : 5;
  const hub = carveRoom('hub', cx - hubR, cz - hubR, cx + hubR, cz + hubR);

  // Hub corner pillars, lamps & centerpiece
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const px = hub.cx + sx * (hubR - 1);
      const pz = hub.cz + sz * (hubR - 1);
      gb.fillBox(px, 1, pz, px, ceilY - 1, pz, mats.pillar);
      gb.set(px - sx, 4, pz, mats.lamp);
    }
  }
  gb.set(hub.cx, 0, hub.cz, mats.carpet);
  gb.set(hub.cx, 1, hub.cz, 'minecraft:cauldron');
  gb.fillBox(hub.cx - 1, 0, hub.cz - 1, hub.cx + 1, 0, hub.cz + 1, mats.carpet);
  gb.set(hub.cx, 4, hub.cz, mats.lamp);

  // South: Entry Gatehouse
  const entW = compact ? 3 : 4;
  const ent = carveRoom('entrance', cx - entW, sizeZ - (compact ? 6 : 8), cx + entW, sizeZ - 2);
  carveCorridor(hub.cx, hub.cz, ent.cx, ent.cz, 1);
  // Open south doorway arch for clear entry sightline
  gb.fillBox(ent.cx - 1, 1, sizeZ - 2, ent.cx + 1, 4, sizeZ - 1, null);
  gb.set(ent.cx - 2, 3, sizeZ - 2, mats.lamp);
  gb.set(ent.cx + 2, 3, sizeZ - 2, mats.lamp);
  placeContainer(ent.x0 + 1, 1, ent.z1 - 1, 'supply', 'entrance', 'minecraft:barrel');
  if (difficulty === 'easy' || difficulty === 'normal') {
    placeContainer(ent.x1 - 1, 1, ent.z1 - 1, 'supply', 'entrance', 'minecraft:chest');
  }

  // North: Boss Sanctum (always included in every difficulty!)
  const bossW = compact ? 5 : 7;
  const boss = carveRoom('boss_sanctum', cx - bossW, 2, cx + bossW, compact ? 9 : 11, ceilY);
  carveCorridor(hub.cx, hub.cz, boss.cx, boss.cz, 1);

  // Carpet runner leading straight from hub into Boss Sanctum
  for (let z = boss.z1; z <= hub.cz; z++) {
    gb.set(cx, 0, z, mats.carpet);
  }
  for (let z = boss.cz + 1; z <= boss.z1; z++) {
    gb.set(cx, 0, z, mats.carpet);
  }
  // Boss altar + glowing pillar ring + difficulty magma traps
  gb.fillBox(boss.cx - 1, 1, boss.cz - 1, boss.cx + 1, 1, boss.cz + 1, mats.pillar);
  gb.set(boss.cx, 2, boss.cz, mats.altar);
  gb.set(boss.cx, 3, boss.cz, 'minecraft:beacon');
  for (const sx of [-1, 1]) {
    const px = boss.cx + sx * (bossW - 1);
    gb.fillBox(px, 1, boss.z0 + 1, px, ceilY - 1, boss.z0 + 1, mats.pillar);
    gb.fillBox(px, 1, boss.z1 - 1, px, ceilY - 1, boss.z1 - 1, mats.pillar);
    gb.set(px, 4, boss.cz, mats.lamp);
  }
  if (difficulty === 'hard' || difficulty === 'hardcore') {
    // Magma danger border inside boss sanctum
    for (let x = boss.x0 + 1; x <= boss.x1 - 1; x++) {
      if (Math.abs(x - boss.cx) <= 1) continue;
      gb.set(x, 0, boss.z0 + 1, 'minecraft:magma');
      gb.set(x, 0, boss.z1 - 1, 'minecraft:magma');
    }
    if (difficulty === 'hardcore') {
      gb.set(boss.cx - 2, 1, boss.cz, 'minecraft:crying_obsidian');
      gb.set(boss.cx + 2, 1, boss.cz, 'minecraft:crying_obsidian');
    }
  }
  // Boss vault chests right behind the altar
  placeContainer(boss.cx - 1, 1, boss.z0 + 1, 'boss', 'boss_sanctum', 'minecraft:chest');
  placeContainer(boss.cx + 1, 1, boss.z0 + 1, 'boss', 'boss_sanctum', 'minecraft:chest');
  if (difficulty === 'hard' || difficulty === 'hardcore') {
    placeContainer(boss.cx, 1, boss.z0, 'boss', 'boss_sanctum', 'minecraft:chest');
  }

  // Side room slots — room count scales cleanly with difficulty (Easy 2 side wings, Normal 3, Hard/Hardcore 4)
  const wingKinds: DungeonRoomKind[] = ['barracks', 'library', 'forge', 'crypt_cells'];
  // Shuffle deterministically by seed
  for (let i = wingKinds.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [wingKinds[i], wingKinds[j]] = [wingKinds[j], wingKinds[i]];
  }
  const desiredWings =
    difficulty === 'easy' ? 2 : difficulty === 'normal' ? 3 : 4;
  const activeWings = wingKinds.slice(0, desiredWings);

  const slots = compact
    ? [
        { x0: 2, z0: 11, x1: 9, z1: 19 }, // West center
        { x0: sizeX - 10, z0: 11, x1: sizeX - 3, z1: 19 }, // East center
        { x0: 2, z0: 21, x1: 9, z1: 27 }, // SW
        { x0: sizeX - 10, z0: 21, x1: sizeX - 3, z1: 27 }, // SE
      ]
    : [
        { x0: 2, z0: 13, x1: 12, z1: 23 }, // West
        { x0: sizeX - 13, z0: 13, x1: sizeX - 3, z1: 23 }, // East
        { x0: 2, z0: 25, x1: 12, z1: 35 }, // SW
        { x0: sizeX - 13, z0: 25, x1: sizeX - 3, z1: 35 }, // SE
      ];

  // Pass 1: carve ALL side wing rooms and corridors first so later corridors never overwrite props or chests
  const wingRooms: { kind: DungeonRoomKind; room: DungeonRoomInfo }[] = [];
  for (let i = 0; i < activeWings.length; i++) {
    const kind = activeWings[i];
    const slot = slots[i];
    const room = carveRoom(kind, slot.x0, slot.z0, slot.x1, slot.z1);
    carveCorridor(hub.cx, hub.cz, room.cx, room.cz, 1);
    wingRooms.push({ kind, room });
  }

  // Pass 2: furnish every carved wing with room props, lighting & safe loot containers
  for (const { kind, room } of wingRooms) {
    if (kind === 'library') {
      for (let z = room.z0 + 1; z <= room.z1 - 1; z += 2) {
        gb.fillBox(room.x0, 1, z, room.x0, 3, z, 'minecraft:bookshelf');
        gb.fillBox(room.x1, 1, z, room.x1, 3, z, 'minecraft:bookshelf');
      }
      gb.set(room.cx, 1, room.cz, 'minecraft:enchanting_table');
      gb.set(room.cx, 1, room.z0 + 1, 'minecraft:lectern');
      gb.set(room.cx, 4, room.cz, mats.lamp);
      placeContainer(room.x0 + 1, 1, room.z0, 'dungeon', kind, 'minecraft:chest');
      if (difficulty !== 'easy') {
        placeContainer(room.x1 - 1, 1, room.z0, 'dungeon', kind, 'minecraft:chest');
      }
    } else if (kind === 'forge') {
      gb.set(room.x0, 1, room.z0 + 1, 'minecraft:blast_furnace');
      gb.set(room.x0, 1, room.z0 + 2, 'minecraft:furnace');
      gb.set(room.cx, 1, room.cz, 'minecraft:anvil');
      gb.set(room.x1, 1, room.z0 + 1, 'minecraft:grindstone');
      gb.set(room.x1, 1, room.z0 + 2, 'minecraft:smithing_table');
      gb.set(room.cx, 0, room.z0 + 1, 'minecraft:magma');
      gb.set(room.cx, 4, room.cz, 'minecraft:lantern');
      placeContainer(room.x0 + 1, 1, room.z0, 'supply', kind, 'minecraft:barrel');
      placeContainer(room.x1 - 1, 1, room.z0, 'dungeon', kind, 'minecraft:chest');
    } else if (kind === 'crypt_cells') {
      const midX = room.cx;
      for (let z = room.z0 + 1; z <= room.z1 - 1; z++) {
        if (z === room.cz) continue;
        gb.fillBox(midX, 1, z, midX, 3, z, 'minecraft:iron_bars');
      }
      gb.set(room.x0 + 1, 4, room.z0 + 1, 'minecraft:soul_lantern');
      gb.set(room.x1 - 1, 4, room.z1 - 1, 'minecraft:soul_lantern');
      placeContainer(room.x0 + 1, 1, room.z0 + 1, 'dungeon', kind, 'minecraft:chest');
      placeContainer(room.x1 - 1, 1, room.z1 - 1, 'dungeon', kind, 'minecraft:chest');
    } else {
      // barracks
      gb.set(room.x0 + 1, 1, room.z0 + 1, 'minecraft:crafting_table');
      placeContainer(room.x0 + 2, 1, room.z0 + 1, 'supply', kind, 'minecraft:barrel');
      gb.set(room.x1 - 1, 1, room.z1 - 1, 'minecraft:hay_block');
      gb.set(room.cx, 4, room.cz, mats.lamp);
      placeContainer(room.x1 - 1, 1, room.z0 + 1, 'supply', kind, 'minecraft:chest');
      placeContainer(room.cx, 1, room.z1, 'dungeon', kind, 'minecraft:chest');
    }
  }

  // Deterministic resolver linking EVERY placed chest/barrel directly to its room tier LootTable!
  const lootTableResolver: BlockLootTableResolver = (x, y, z, blockId) => {
    const exact = chestTierByKey.get(`${x},${y},${z}`);
    if (exact) return getDungeonLootTablePath(exact, difficulty);
    if (blockId === 'minecraft:barrel') return getDungeonLootTablePath('supply', difficulty);
    if (blockId === 'minecraft:chest' || blockId === 'minecraft:trapped_chest') {
      return getDungeonLootTablePath('dungeon', difficulty);
    }
    return null;
  };

  const bossChestCount = chestPlacements.filter((c) => c.tier === 'boss').length;
  const grid = gb.toVoxelGrid();
  const summaryText = `${rooms.length} rooms · ${chestPlacements.length} chests · ${bossChestCount} boss vault`;

  return {
    grid,
    theme,
    difficulty,
    seed,
    rooms,
    chestPlacements,
    bossChestCount,
    summaryText,
    lootTableResolver,
  };
}

/**
 * Packages a standalone procedural Auto Dungeon into a ready-to-import Bedrock `.mcpack`
 * with embedded NBT chest LootTables and matching `loot_tables/chests/bwg_*.json` files.
 */
export async function buildAutoDungeonMcPack(
  options: AutoDungeonOptions,
  compat: GameCompatMode = 'universal'
): Promise<{ pack: BuiltMcPack; dungeon: GeneratedAutoDungeon }> {
  const dungeon = buildAutoDungeon(options);
  const lootTables = generateDifficultyLootTables(options.difficulty);
  const themeMeta = DUNGEON_THEMES.find((t) => t.id === dungeon.theme) ?? DUNGEON_THEMES[0];
  const diffLabel = options.difficulty.charAt(0).toUpperCase() + options.difficulty.slice(1);

  const pack = await buildMcPack(dungeon.grid, {
    name: `${themeMeta.label} Dungeon (${diffLabel})`,
    description: `Auto-generated ${dungeon.rooms.length}-room dungeon (${dungeon.chestPlacements.length} loot chests scaled for ${diffLabel}). Seed ${dungeon.seed}.`,
    namespace: 'bwg_dungeon',
    compat,
    blockLootTable: dungeon.lootTableResolver,
    lootTableFiles: lootTables.map((lt) => ({ path: lt.path, content: lt.content })),
  });

  return { pack, dungeon };
}
