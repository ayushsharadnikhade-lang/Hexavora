import JSZip from 'jszip';
import { getCompatProfile, type GameCompatMode } from './compat';
import { buildMcPack, type BuiltMcPack } from './mcpack';
import { sanitizeSlug } from './mcfunction';
import { BLOCK_BY_ID } from './palette';
import {
  createDefaultLootTableResolver,
  generateDifficultyLootTables,
} from './autoDungeon';
import { fbm2D, smoothNoise2D } from './terrainEngine';
import { gridIndex, type VoxelGrid } from './voxelizer';

export type WorldDifficulty = 'easy' | 'normal' | 'hard' | 'hardcore';

export type WorldTemplateId =
  | 'amplified_mythic'
  | 'emerald_valley'
  | 'meridian_isles'
  | 'better_peaks'
  | 'crimson_canyon'
  | 'obsidian_citadel'
  | 'shattered_skies';

export type WorldSize = 64 | 96 | 112;

export interface CustomWorldConfig {
  templateId: WorldTemplateId;
  difficulty: WorldDifficulty;
  seed: number;
  size: WorldSize;
  /** Relief amplitude multiplier [0..100] */
  relief: number;
  /** Water/sea level [0..100] */
  waterLevel: number;
  includeTrees: boolean;
  includeStructures: boolean;
  includeDungeons: boolean;
  includeWaterfalls: boolean;
  includeLoot: boolean;
}

export interface WorldTemplateMeta {
  id: WorldTemplateId;
  name: string;
  inspiredBy: string;
  recommendedDifficulty: WorldDifficulty;
  biomeLabel: string;
  accentHex: string;
  summary: string;
  defaultRelief: number;
  defaultWaterLevel: number;
  highlights: string[];
}

export interface WorldPointOfInterest {
  kind: 'spawn_camp' | 'watchtower' | 'dungeon' | 'pyramid' | 'citadel' | 'lighthouse' | 'shrine' | 'waterfall';
  label: string;
  x: number;
  y: number;
  z: number;
}

export interface WorldFeatureSummary {
  templateName: string;
  difficulty: WorldDifficulty;
  sizeX: number;
  sizeY: number;
  sizeZ: number;
  treeCount: number;
  structureCount: number;
  dungeonCount: number;
  waterfallCount: number;
  chestCount: number;
  waterLevelY: number;
  pointsOfInterest: WorldPointOfInterest[];
}

export interface GeneratedCustomWorld {
  grid: VoxelGrid;
  summary: WorldFeatureSummary;
  setupCommands: string[];
}

export interface DifficultyProfile {
  id: WorldDifficulty;
  label: string;
  mcDifficulty: 'easy' | 'normal' | 'hard';
  accentHex: string;
  tagline: string;
  lootMultiplier: number;
  structureDefense: number;
  starterKit: string[];
}

export const DIFFICULTY_PROFILES: Record<WorldDifficulty, DifficultyProfile> = {
  easy: {
    id: 'easy',
    label: 'Easy',
    mcDifficulty: 'easy',
    accentHex: '#22C55E',
    tagline: 'Generous shelter, extra campfires, lantern-lit paths, starter iron gear.',
    lootMultiplier: 1.5,
    structureDefense: 0,
    starterKit: [
      'give @s iron_sword 1',
      'give @s iron_pickaxe 1',
      'give @s iron_axe 1',
      'give @s bread 24',
      'give @s torch 32',
      'give @s oak_planks 32',
      'give @s shield 1',
      'give @s leather_chestplate 1',
    ],
  },
  normal: {
    id: 'normal',
    label: 'Normal',
    mcDifficulty: 'normal',
    accentHex: '#38BDF8',
    tagline: 'Balanced survival camp, stone tools, hidden crypts with fair risk and reward.',
    lootMultiplier: 1.0,
    structureDefense: 1,
    starterKit: [
      'give @s stone_sword 1',
      'give @s stone_pickaxe 1',
      'give @s cooked_beef 12',
      'give @s torch 16',
      'give @s oak_planks 16',
    ],
  },
  hard: {
    id: 'hard',
    label: 'Hard',
    mcDifficulty: 'hard',
    accentHex: '#F59E0B',
    tagline: 'Sparse shelter, iron-barred dungeons, steeper cliffs, tougher raids.',
    lootMultiplier: 0.75,
    structureDefense: 2,
    starterKit: [
      'give @s wooden_sword 1',
      'give @s wooden_pickaxe 1',
      'give @s bread 6',
      'give @s torch 8',
    ],
  },
  hardcore: {
    id: 'hardcore',
    label: 'Hardcore',
    mcDifficulty: 'hard',
    accentHex: '#EF4444',
    tagline: 'Minimal camp, high-risk vaults, treacherous verticality, true one-life start.',
    lootMultiplier: 0.5,
    structureDefense: 3,
    starterKit: [
      'give @s wooden_pickaxe 1',
      'give @s apple 3',
      'give @s torch 4',
    ],
  },
};

export const WORLD_TEMPLATES: WorldTemplateMeta[] = [
  {
    id: 'amplified_mythic',
    name: 'Amplified Mythic Realm',
    inspiredBy: '4 Mythic Dungeons · Amplified',
    recommendedDifficulty: 'hard',
    biomeLabel: 'Amplified Highlands',
    accentHex: '#F59E0B',
    summary: 'Towering quad-biome amplified peaks & twin waterfalls hosting normal watchtowers/crypts plus ALL 4 Mythic Dungeons (Ancient, Asura, Shaiva, Vaishnava) and all 4 overhauled bosses.',
    defaultRelief: 90,
    defaultWaterLevel: 26,
    highlights: ['All 4 Mythic Dungeons + bosses', 'Amplified quad-biome peaks', 'Normal dungeons & world-gen'],
  },
  {
    id: 'emerald_valley',
    name: 'Emerald Valley',
    inspiredBy: 'McMeddon · Vraktus',
    recommendedDifficulty: 'easy',
    biomeLabel: 'Alpine Basin',
    accentHex: '#22C55E',
    summary: 'Lush valley ringed by snow-capped peaks, a calm river lake, watchtower camp, and mossy well dungeon.',
    defaultRelief: 62,
    defaultWaterLevel: 32,
    highlights: ['Village watchtower', 'Mossy well dungeon', 'Alpine waterfall'],
  },
  {
    id: 'meridian_isles',
    name: 'Meridian Isles',
    inspiredBy: 'Meridian · Horizon Islands',
    recommendedDifficulty: 'normal',
    biomeLabel: 'Archipelago',
    accentHex: '#38BDF8',
    summary: 'Sunlit survival islands surrounded by deep sea, coral-toned shoals, harbor lighthouse, and sunken vault.',
    defaultRelief: 54,
    defaultWaterLevel: 42,
    highlights: ['Harbor lighthouse', 'Tidal vault crypt', 'Sandy cove bridge'],
  },
  {
    id: 'better_peaks',
    name: 'Better Peaks',
    inspiredBy: 'Better on Bedrock',
    recommendedDifficulty: 'normal',
    biomeLabel: 'Autumn Highlands',
    accentHex: '#E59A38',
    summary: 'Terraced autumn and pine ridges with plunging waterfalls, ranger timber cabin, and deep deepslate crypt.',
    defaultRelief: 74,
    defaultWaterLevel: 28,
    highlights: ['Ranger cabin', 'Deepslate crypt', 'Dual cascades'],
  },
  {
    id: 'crimson_canyon',
    name: 'Crimson Canyon',
    inspiredBy: 'Better Structures',
    recommendedDifficulty: 'hard',
    biomeLabel: 'Mesa Badlands',
    accentHex: '#F97316',
    summary: 'Layered terracotta mesas around a red-sand chasm with a grand stepped pyramid tomb and oasis vault.',
    defaultRelief: 76,
    defaultWaterLevel: 20,
    highlights: ['Grand mesa pyramid', 'Buried tomb chamber', 'Oasis fissure'],
  },
  {
    id: 'obsidian_citadel',
    name: 'Obsidian Citadel',
    inspiredBy: 'Dark Dungeon Overhaul',
    recommendedDifficulty: 'hard',
    biomeLabel: 'Volcanic Caldera',
    accentHex: '#A855F7',
    summary: 'Blackstone and basalt ridges encircling magma vents, an obsidian keep, and a soul-lit boss arena underneath.',
    defaultRelief: 80,
    defaultWaterLevel: 24,
    highlights: ['Obsidian fortress keep', 'Underground boss arena', 'Magma moat'],
  },
  {
    id: 'shattered_skies',
    name: 'Shattered Skies',
    inspiredBy: 'Sky Progression',
    recommendedDifficulty: 'hardcore',
    biomeLabel: 'Sky Islands',
    accentHex: '#2DD4BF',
    summary: 'Five floating islands linked by narrow plank bridges, void waterfalls, starter shrine, and a hollow core vault.',
    defaultRelief: 66,
    defaultWaterLevel: 0,
    highlights: ['5 floating islands', 'Hollow core vault', 'Void waterfall'],
  },
];

export const WORLD_TEMPLATE_BY_ID: Record<WorldTemplateId, WorldTemplateMeta> = Object.fromEntries(
  WORLD_TEMPLATES.map((t) => [t.id, t])
) as Record<WorldTemplateId, WorldTemplateMeta>;

export const DEFAULT_CUSTOM_WORLD_CONFIG: CustomWorldConfig = {
  templateId: 'emerald_valley',
  difficulty: 'easy',
  seed: 42071,
  size: 96,
  relief: 62,
  waterLevel: 32,
  includeTrees: true,
  includeStructures: true,
  includeDungeons: true,
  includeWaterfalls: true,
  includeLoot: true,
};

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/** Deterministic PRNG (Mulberry32) so identical seeds always rebuild identical survival worlds. */
export function createRng(seed: number): () => number {
  let state = (Math.floor(seed) | 0) ^ 0x9e3779b9;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class WorldBuilder {
  readonly sizeX: number;
  readonly sizeY: number;
  readonly sizeZ: number;
  readonly cells: Int32Array;
  readonly palette: string[] = [];
  private readonly paletteIndex = new Map<string, number>();

  constructor(sizeX: number, sizeY: number, sizeZ: number) {
    this.sizeX = sizeX;
    this.sizeY = sizeY;
    this.sizeZ = sizeZ;
    this.cells = new Int32Array(sizeX * sizeY * sizeZ);
    this.cells.fill(-1);
  }

  private getOrAdd(blockId: string): number {
    const safeId = BLOCK_BY_ID[blockId] ? blockId : 'minecraft:stone';
    let idx = this.paletteIndex.get(safeId);
    if (idx === undefined) {
      idx = this.palette.length;
      this.palette.push(safeId);
      this.paletteIndex.set(safeId, idx);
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
    this.cells[gridIndex(ix, iy, iz, this.sizeY, this.sizeZ)] =
      blockId === null ? -1 : this.getOrAdd(blockId);
  }

  get(x: number, y: number, z: number): string | null {
    const ix = Math.round(x);
    const iy = Math.round(y);
    const iz = Math.round(z);
    if (!this.inBounds(ix, iy, iz)) return null;
    const p = this.cells[gridIndex(ix, iy, iz, this.sizeY, this.sizeZ)];
    return p >= 0 ? this.palette[p] : null;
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
    const p = blockId === null ? -1 : this.getOrAdd(blockId);
    for (let x = minX; x <= maxX; x++) {
      for (let y = minY; y <= maxY; y++) {
        const base = (x * this.sizeY + y) * this.sizeZ;
        for (let z = minZ; z <= maxZ; z++) {
          this.cells[base + z] = p;
        }
      }
    }
  }

  surfaceY(x: number, z: number): number {
    const ix = clamp(Math.round(x), 0, this.sizeX - 1);
    const iz = clamp(Math.round(z), 0, this.sizeZ - 1);
    for (let y = this.sizeY - 1; y >= 0; y--) {
      const p = this.cells[gridIndex(ix, y, iz, this.sizeY, this.sizeZ)];
      if (p >= 0 && this.palette[p] !== 'minecraft:water') {
        return y;
      }
    }
    return 0;
  }

  toVoxelGrid(summary: WorldFeatureSummary): VoxelGrid {
    const counts: Record<string, number> = {};
    let blockCount = 0;
    for (let i = 0; i < this.cells.length; i++) {
      const p = this.cells[i];
      if (p >= 0) {
        const id = this.palette[p];
        counts[id] = (counts[id] ?? 0) + 1;
        blockCount++;
      }
    }

    // Build top-down orthographic blueprint so 2D view displays roads, water, roofs, and mountains
    const bpW = this.sizeX;
    const bpH = this.sizeZ;
    const bpCells: (string | null)[] = new Array(bpW * bpH).fill(null);
    for (let z = 0; z < this.sizeZ; z++) {
      for (let x = 0; x < this.sizeX; x++) {
        for (let y = this.sizeY - 1; y >= 0; y--) {
          const p = this.cells[gridIndex(x, y, z, this.sizeY, this.sizeZ)];
          if (p >= 0) {
            bpCells[z * bpW + x] = this.palette[p];
            break;
          }
        }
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
        width: bpW,
        height: bpH,
        cells: bpCells,
      },
      terrainSummary: {
        skyColumnsTrimmed: 0,
        skyCoveragePct: 0,
        waterfallCount: summary.waterfallCount,
        waterCoveragePct: Math.round(
          ((counts['minecraft:water'] ?? 0) / Math.max(1, this.sizeX * this.sizeZ)) * 100
        ),
        treeCount: summary.treeCount,
        waterLevelY: summary.waterLevelY,
        dominantBiome:
          summary.templateName === 'Crimson Canyon'
            ? 'canyon'
            : summary.templateName === 'Better Peaks'
              ? 'autumn'
              : summary.templateName === 'Emerald Valley'
                ? 'alpine'
                : 'lush',
        directionHint: `${summary.templateName} · ${DIFFICULTY_PROFILES[summary.difficulty].label} survival (${summary.structureCount} structures, ${summary.dungeonCount} dungeons)`,
        waterfallPositions: summary.pointsOfInterest
          .filter((p) => p.kind === 'waterfall')
          .map((p) => ({ x: p.x, zTop: p.z, zBot: Math.min(this.sizeZ - 1, p.z + 6), width: 3 })),
        treePositions: [],
      },
    };
  }
}

export function buildTree(
  wb: WorldBuilder,
  x: number,
  y: number,
  z: number,
  style: 'spruce' | 'oak' | 'autumn' | 'palm' | 'crimson' | 'cherry',
  rng: () => number
): boolean {
  if (x < 3 || x >= wb.sizeX - 3 || z < 3 || z >= wb.sizeZ - 3 || y < 2 || y >= wb.sizeY - 12) {
    return false;
  }

  if (style === 'spruce') {
    const h = 7 + Math.floor(rng() * 4);
    for (let dy = 0; dy < h; dy++) wb.set(x, y + dy, z, 'minecraft:spruce_log');
    for (let tier = 0; tier < 4; tier++) {
      const ly = y + 2 + tier * 2;
      const r = Math.max(0, 3 - Math.floor(tier * 0.8));
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.abs(dx) + Math.abs(dz) > r + 1) continue;
          if (dx === 0 && dz === 0 && ly < y + h) continue;
          wb.set(x + dx, ly, z + dz, tier % 2 === 0 ? 'minecraft:dried_kelp_block' : 'minecraft:green_terracotta');
          if (r >= 2 && Math.abs(dx) + Math.abs(dz) <= r - 1) {
            wb.set(x + dx, ly + 1, z + dz, 'minecraft:green_terracotta');
          }
        }
      }
    }
    wb.set(x, y + h, z, 'minecraft:dried_kelp_block');
    return true;
  }

  if (style === 'palm') {
    const h = 6 + Math.floor(rng() * 3);
    const leanX = rng() > 0.5 ? 1 : -1;
    for (let dy = 0; dy < h; dy++) {
      const ox = dy >= 3 ? leanX : 0;
      wb.set(x + ox, y + dy, z, 'minecraft:stripped_oak_log');
    }
    const tx = x + leanX;
    const ty = y + h;
    wb.set(tx, ty, z, 'minecraft:moss_block');
    for (let dir = 0; dir < 4; dir++) {
      const dx = dir === 0 ? 1 : dir === 1 ? -1 : 0;
      const dz = dir === 2 ? 1 : dir === 3 ? -1 : 0;
      wb.set(tx + dx, ty, z + dz, 'minecraft:green_wool');
      wb.set(tx + dx * 2, ty, z + dz * 2, 'minecraft:lime_terracotta');
      wb.set(tx + dx * 3, ty - 1, z + dz * 3, 'minecraft:green_terracotta');
    }
    return true;
  }

  // Broadleaf: oak / autumn / cherry / crimson
  const trunkH = 4 + Math.floor(rng() * 2);
  const trunkBlock =
    style === 'crimson'
      ? 'minecraft:crimson_planks'
      : style === 'cherry'
        ? 'minecraft:stripped_cherry_log'
        : 'minecraft:dark_oak_log';
  const leafA =
    style === 'autumn'
      ? 'minecraft:orange_terracotta'
      : style === 'cherry'
        ? 'minecraft:pink_wool'
        : style === 'crimson'
          ? 'minecraft:nether_wart_block'
          : 'minecraft:moss_block';
  const leafB =
    style === 'autumn'
      ? 'minecraft:yellow_terracotta'
      : style === 'cherry'
        ? 'minecraft:pink_terracotta'
        : style === 'crimson'
          ? 'minecraft:red_nether_brick'
          : 'minecraft:green_terracotta';

  for (let dy = 0; dy < trunkH; dy++) wb.set(x, y + dy, z, trunkBlock);
  const cy = y + trunkH;
  for (let dy = -1; dy <= 2; dy++) {
    const r = dy === 2 ? 1 : dy === 1 ? 2 : 2;
    for (let dz = -r; dz <= r; dz++) {
      for (let dx = -r; dx <= r; dx++) {
        const d = Math.abs(dx) + Math.abs(dz) + Math.max(0, dy);
        if (d > 4) continue;
        if (dx === 0 && dz === 0 && dy <= 0) continue;
        wb.set(x + dx, cy + dy, z + dz, (dx + dz + dy) % 2 === 0 ? leafA : leafB);
      }
    }
  }
  return true;
}

/** Build a raised flat stone pad so structures never float over slopes. */
export function buildFoundationPad(
  wb: WorldBuilder,
  cx: number,
  cz: number,
  baseY: number,
  rx: number,
  rz: number,
  mat: string
): void {
  for (let z = cz - rz; z <= cz + rz; z++) {
    for (let x = cx - rx; x <= cx + rx; x++) {
      if (!wb.inBounds(x, baseY, z)) continue;
      wb.set(x, baseY, z, mat);
      for (let y = baseY - 1; y >= Math.max(1, baseY - 8); y--) {
        const existing = wb.get(x, y, z);
        if (existing !== null && existing !== 'minecraft:water') break;
        wb.set(x, y, z, 'minecraft:cobblestone');
      }
    }
  }
}

/** Build an open walkable Village Watchtower + Starter Camp scaled by difficulty. */
export function buildWatchtowerCamp(
  wb: WorldBuilder,
  cx: number,
  cz: number,
  baseY: number,
  diff: WorldDifficulty,
  includeLoot: boolean,
  theme: 'timber' | 'desert' | 'obsidian' | 'coastal'
): { chests: number; poi: WorldPointOfInterest[] } {
  let chests = 0;
  const poi: WorldPointOfInterest[] = [];
  const wallMat =
    theme === 'obsidian'
      ? 'minecraft:polished_blackstone'
      : theme === 'desert'
        ? 'minecraft:smooth_sandstone'
        : theme === 'coastal'
          ? 'minecraft:calcite'
          : 'minecraft:stone_bricks';
  const trimMat =
    theme === 'obsidian'
      ? 'minecraft:obsidian'
      : theme === 'desert'
        ? 'minecraft:red_sandstone'
        : theme === 'coastal'
          ? 'minecraft:red_terracotta'
          : 'minecraft:spruce_log';
  const floorMat =
    theme === 'obsidian'
      ? 'minecraft:deepslate_tiles'
      : theme === 'desert'
        ? 'minecraft:sandstone'
        : 'minecraft:spruce_planks';
  const lightMat = theme === 'obsidian' ? 'minecraft:soul_lantern' : 'minecraft:lantern';
  const beaconMat = theme === 'coastal' ? 'minecraft:sea_lantern' : theme === 'obsidian' ? 'minecraft:shroomlight' : lightMat;

  buildFoundationPad(wb, cx, cz, baseY, 5, 5, wallMat);
  // Clear headroom
  wb.fillBox(cx - 4, baseY + 1, cz - 4, cx + 4, baseY + 16, cz + 4, null);

  // Tower body (7x7 footprint, height scales subtly by difficulty)
  const towerH = diff === 'easy' ? 11 : diff === 'hardcore' ? 8 : 10;
  for (let y = baseY + 1; y <= baseY + towerH; y++) {
    const isBand = y === baseY + 5 || y === baseY + towerH;
    for (let z = cz - 3; z <= cz + 3; z++) {
      for (let x = cx - 3; x <= cx + 3; x++) {
        const edgeX = x === cx - 3 || x === cx + 3;
        const edgeZ = z === cz - 3 || z === cz + 3;
        if (!edgeX && !edgeZ) continue;
        const corner = edgeX && edgeZ;
        if (corner) {
          wb.set(x, y, z, trimMat);
        } else if (theme === 'coastal' && (y - baseY) % 4 < 2) {
          wb.set(x, y, z, 'minecraft:red_terracotta');
        } else if (isBand) {
          wb.set(x, y, z, trimMat);
        } else {
          wb.set(x, y, z, wallMat);
        }
      }
    }
  }

  // Open walkable doorway facing south (+Z)
  wb.fillBox(cx - 1, baseY + 1, cz + 3, cx + 1, baseY + 3, cz + 3, null);
  // Arrow slit windows
  wb.set(cx - 3, baseY + 3, cz, 'minecraft:iron_bars');
  wb.set(cx + 3, baseY + 3, cz, 'minecraft:iron_bars');
  wb.set(cx, baseY + 3, cz - 3, 'minecraft:iron_bars');
  wb.set(cx - 3, baseY + 7, cz, 'minecraft:glass');
  wb.set(cx + 3, baseY + 7, cz, 'minecraft:glass');
  wb.set(cx, baseY + 7, cz + 3, 'minecraft:glass');

  // Interior floor & upper lookout deck
  wb.fillBox(cx - 2, baseY, cz - 2, cx + 2, baseY, cz + 2, floorMat);
  wb.fillBox(cx - 2, baseY + 5, cz - 2, cx + 2, baseY + 5, cz + 2, floorMat);
  wb.fillBox(cx - 4, baseY + towerH, cz - 4, cx + 4, baseY + towerH, cz + 4, floorMat);
  wb.fillBox(cx - 3, baseY + towerH + 1, cz - 3, cx + 3, baseY + towerH + 1, cz + 3, null);

  // Crenellations / lighthouse lantern cap
  if (theme === 'coastal') {
    for (let dx = -2; dx <= 2; dx += 4) {
      for (let dz = -2; dz <= 2; dz += 4) {
        wb.fillBox(cx + dx, baseY + towerH + 1, cz + dz, cx + dx, baseY + towerH + 3, cz + dz, 'minecraft:iron_bars');
      }
    }
    wb.fillBox(cx - 1, baseY + towerH + 1, cz - 1, cx + 1, baseY + towerH + 2, cz + 1, beaconMat);
    wb.fillBox(cx - 2, baseY + towerH + 3, cz - 2, cx + 2, baseY + towerH + 3, cz + 2, 'minecraft:red_terracotta');
    wb.set(cx, baseY + towerH + 4, cz, 'minecraft:polished_deepslate');
  } else {
    for (let dx = -4; dx <= 4; dx++) {
      for (let dz = -4; dz <= 4; dz++) {
        if (Math.abs(dx) === 4 || Math.abs(dz) === 4) {
          if ((dx + dz) % 2 === 0) {
            wb.set(cx + dx, baseY + towerH + 1, cz + dz, wallMat);
          }
        }
      }
    }
    // Corner rooftop beacons
    wb.set(cx - 4, baseY + towerH + 2, cz - 4, beaconMat);
    wb.set(cx + 4, baseY + towerH + 2, cz - 4, beaconMat);
    wb.set(cx - 4, baseY + towerH + 2, cz + 4, beaconMat);
    wb.set(cx + 4, baseY + towerH + 2, cz + 4, beaconMat);
  }

  // Interior survival stations
  wb.set(cx - 2, baseY + 1, cz - 2, 'minecraft:crafting_table');
  wb.set(cx - 1, baseY + 1, cz - 2, 'minecraft:furnace');
  wb.set(cx, baseY + 1, cz - 2, diff === 'easy' ? 'minecraft:anvil' : 'minecraft:barrel');
  wb.set(cx + 2, baseY + 4, cz + 2, lightMat);
  wb.set(cx - 2, baseY + 4, cz - 2, lightMat);

  if (includeLoot) {
    wb.set(cx + 2, baseY + 1, cz - 2, 'minecraft:chest');
    chests++;
    if (diff === 'easy' || diff === 'normal') {
      wb.set(cx + 2, baseY + 1, cz - 1, 'minecraft:chest');
      chests++;
    }
    if (diff === 'easy') {
      wb.set(cx - 2, baseY + 6, cz - 2, 'minecraft:chest');
      chests++;
    }
  }

  // Exterior campfire & hay bales near doorway
  if (diff !== 'hardcore') {
    wb.set(cx + 3, baseY + 1, cz + 5, 'minecraft:campfire');
    wb.set(cx + 4, baseY + 1, cz + 5, 'minecraft:hay_block');
    if (diff === 'easy') {
      wb.set(cx - 3, baseY + 1, cz + 5, 'minecraft:lantern');
      wb.set(cx - 4, baseY + 1, cz + 4, 'minecraft:hay_block');
    }
  }

  poi.push({
    kind: theme === 'coastal' ? 'lighthouse' : theme === 'obsidian' ? 'citadel' : 'watchtower',
    label:
      theme === 'coastal'
        ? 'Harbor Lighthouse'
        : theme === 'obsidian'
          ? 'Obsidian Citadel'
          : 'Starter Watchtower',
    x: cx,
    y: baseY + 1,
    z: cz,
  });

  return { chests, poi };
}

/** Build a carved subterranean Dungeon / Crypt with descending entrance well, iron-bar chambers & loot chests. */
export function buildWellDungeon(
  wb: WorldBuilder,
  cx: number,
  cz: number,
  surfaceY: number,
  diff: WorldDifficulty,
  includeLoot: boolean,
  style: 'well' | 'crypt' | 'tomb' | 'arena'
): { chests: number; poi: WorldPointOfInterest } {
  let chests = 0;
  const floorY = Math.max(3, surfaceY - (style === 'arena' ? 11 : 9));
  const roomRx = style === 'arena' ? 8 : 6;
  const roomRz = style === 'arena' ? 8 : 6;
  const roomH = style === 'arena' ? 6 : 5;

  const brickMat =
    style === 'tomb'
      ? 'minecraft:red_sandstone'
      : style === 'arena'
        ? 'minecraft:deepslate_bricks'
        : style === 'crypt'
          ? 'minecraft:deepslate_tiles'
          : 'minecraft:mossy_stone_bricks';
  const floorMat =
    style === 'tomb'
      ? 'minecraft:smooth_sandstone'
      : style === 'arena'
        ? 'minecraft:polished_blackstone'
        : 'minecraft:deepslate_bricks';
  const accentMat =
    style === 'tomb'
      ? 'minecraft:gold_block'
      : style === 'arena'
        ? 'minecraft:crying_obsidian'
        : 'minecraft:mossy_cobblestone';
  const lampMat =
    style === 'arena' || style === 'crypt' ? 'minecraft:soul_lantern' : 'minecraft:lantern';

  // Build surface wellhead / crypt portal
  buildFoundationPad(wb, cx, cz, surfaceY, 3, 3, brickMat);
  for (let dx = -2; dx <= 2; dx += 4) {
    for (let dz = -2; dz <= 2; dz += 4) {
      wb.fillBox(cx + dx, surfaceY + 1, cz + dz, cx + dx, surfaceY + 4, cz + dz, brickMat);
    }
  }
  wb.fillBox(cx - 2, surfaceY + 4, cz - 2, cx + 2, surfaceY + 4, cz + 2, brickMat);
  wb.set(cx, surfaceY + 5, cz, lampMat);

  // Hollow vertical entrance shaft connecting surface to dungeon chamber
  wb.fillBox(cx - 1, floorY + 1, cz - 1, cx + 1, surfaceY + 2, cz + 1, null);
  for (let y = floorY + 1; y <= surfaceY; y++) {
    wb.set(cx - 2, y, cz, brickMat);
    wb.set(cx + 2, y, cz, brickMat);
    wb.set(cx, y, cz - 2, brickMat);
    wb.set(cx, y, cz + 2, brickMat);
  }

  // Enclose & carve underground dungeon chamber (clearly visible with Layer Slice in 3D!)
  wb.fillBox(
    cx - roomRx - 1,
    floorY - 1,
    cz - roomRz - 1,
    cx + roomRx + 1,
    floorY + roomH + 1,
    cz + roomRz + 1,
    brickMat
  );
  wb.fillBox(
    cx - roomRx,
    floorY + 1,
    cz - roomRz,
    cx + roomRx,
    floorY + roomH,
    cz + roomRz,
    null
  );
  wb.fillBox(cx - roomRx, floorY, cz - roomRz, cx + roomRx, floorY, cz + roomRz, floorMat);

  // Corner pillars, iron bars & central altar
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const px = cx + sx * (roomRx - 2);
      const pz = cz + sz * (roomRz - 2);
      wb.fillBox(px, floorY + 1, pz, px, floorY + roomH, pz, accentMat);
      wb.set(px - sx, floorY + 2, pz, 'minecraft:iron_bars');
      wb.set(px, floorY + 2, pz - sz, 'minecraft:iron_bars');
      wb.set(px, floorY + roomH - 1, pz - sz, lampMat);
    }
  }

  // Central treasure pedestal
  wb.fillBox(cx - 1, floorY + 1, cz - 1, cx + 1, floorY + 1, cz + 1, accentMat);
  wb.set(cx, floorY + 2, cz, style === 'arena' ? 'minecraft:enchanting_table' : style === 'tomb' ? 'minecraft:emerald_block' : 'minecraft:glowstone');

  if (style === 'arena') {
    // Magma danger ring inside boss arena
    for (let dx = -roomRx + 1; dx <= roomRx - 1; dx++) {
      wb.set(cx + dx, floorY, cz - roomRz + 1, 'minecraft:magma');
      wb.set(cx + dx, floorY, cz + roomRz - 1, 'minecraft:magma');
    }
  }

  if (includeLoot) {
    wb.set(cx - roomRx + 1, floorY + 1, cz, 'minecraft:chest');
    wb.set(cx + roomRx - 1, floorY + 1, cz, 'minecraft:chest');
    chests += 2;
    if (style === 'arena' || diff === 'easy') {
      wb.set(cx, floorY + 1, cz - roomRz + 1, 'minecraft:ender_chest');
      chests++;
    }
  }

  return {
    chests,
    poi: {
      kind: 'dungeon',
      label:
        style === 'arena'
          ? 'Boss Arena Dungeon'
          : style === 'tomb'
            ? 'Pyramid Burial Tomb'
            : style === 'crypt'
              ? 'Deepslate Crypt'
              : 'Mossy Well Dungeon',
      x: cx,
      y: floorY + 1,
      z: cz,
    },
  };
}

/** Build a grand stepped sandstone Pyramid above ground (Crimson Canyon landmark). */
export function buildGrandPyramid(
  wb: WorldBuilder,
  cx: number,
  cz: number,
  baseY: number,
  includeLoot: boolean
): { chests: number; poi: WorldPointOfInterest } {
  let chests = 0;
  const maxHalf = 11;
  buildFoundationPad(wb, cx, cz, baseY, maxHalf + 1, maxHalf + 1, 'minecraft:red_sandstone');
  for (let h = 0; h <= maxHalf; h++) {
    const r = maxHalf - h;
    const mat = h % 3 === 0 ? 'minecraft:red_sandstone' : h % 3 === 1 ? 'minecraft:orange_terracotta' : 'minecraft:smooth_sandstone';
    wb.fillBox(cx - r, baseY + h, cz - r, cx + r, baseY + h, cz + r, mat);
  }
  // Hollow inner temple hall with walkable entrance on +Z
  wb.fillBox(cx - 5, baseY + 1, cz - 5, cx + 5, baseY + 5, cz + 5, null);
  wb.fillBox(cx - 1, baseY + 1, cz + 5, cx + 1, baseY + 3, cz + maxHalf + 1, null);
  wb.fillBox(cx - 4, baseY, cz - 4, cx + 4, baseY, cz + 4, 'minecraft:smooth_sandstone');
  wb.set(cx, baseY + 1, cz, 'minecraft:gold_block');
  wb.set(cx - 4, baseY + 3, cz - 4, 'minecraft:lantern');
  wb.set(cx + 4, baseY + 3, cz - 4, 'minecraft:lantern');
  wb.set(cx, baseY + maxHalf + 1, cz, 'minecraft:beacon');

  if (includeLoot) {
    wb.set(cx - 3, baseY + 1, cz - 3, 'minecraft:chest');
    wb.set(cx + 3, baseY + 1, cz - 3, 'minecraft:chest');
    chests += 2;
  }

  return {
    chests,
    poi: { kind: 'pyramid', label: 'Grand Mesa Pyramid', x: cx, y: baseY + 1, z: cz },
  };
}

/** Build a cozy timber Ranger Cabin (Better peaks landmark). */
export function buildRangerCabin(
  wb: WorldBuilder,
  cx: number,
  cz: number,
  baseY: number,
  includeLoot: boolean
): { chests: number; poi: WorldPointOfInterest } {
  let chests = 0;
  buildFoundationPad(wb, cx, cz, baseY, 5, 4, 'minecraft:cobblestone');
  wb.fillBox(cx - 4, baseY + 1, cz - 3, cx + 4, baseY + 8, cz + 3, null);
  // Walls
  for (let y = baseY + 1; y <= baseY + 4; y++) {
    for (let z = cz - 3; z <= cz + 3; z++) {
      for (let x = cx - 4; x <= cx + 4; x++) {
        const edgeX = x === cx - 4 || x === cx + 4;
        const edgeZ = z === cz - 3 || z === cz + 3;
        if (!edgeX && !edgeZ) continue;
        wb.set(x, y, z, edgeX && edgeZ ? 'minecraft:spruce_log' : 'minecraft:spruce_planks');
      }
    }
  }
  wb.fillBox(cx - 3, baseY, cz - 2, cx + 3, baseY, cz + 2, 'minecraft:oak_planks');
  wb.fillBox(cx - 1, baseY + 1, cz + 3, cx + 1, baseY + 3, cz + 3, null);
  wb.set(cx - 4, baseY + 2, cz, 'minecraft:glass');
  wb.set(cx + 4, baseY + 2, cz, 'minecraft:glass');
  // Pitched roof
  for (let step = 0; step <= 4; step++) {
    wb.fillBox(cx - 5, baseY + 4 + step, cz - 4 + step, cx + 5, baseY + 4 + step, cz + 4 - step, step === 4 ? 'minecraft:spruce_log' : 'minecraft:dark_oak_planks');
  }
  wb.set(cx - 3, baseY + 1, cz - 2, 'minecraft:crafting_table');
  wb.set(cx - 2, baseY + 1, cz - 2, 'minecraft:furnace');
  wb.set(cx + 2, baseY + 1, cz - 2, 'minecraft:barrel');
  wb.set(cx, baseY + 3, cz + 4, 'minecraft:lantern');
  wb.set(cx + 5, baseY + 1, cz + 3, 'minecraft:campfire');
  if (includeLoot) {
    wb.set(cx + 3, baseY + 1, cz - 2, 'minecraft:chest');
    chests++;
  }
  return {
    chests,
    poi: { kind: 'spawn_camp', label: 'Ranger Timber Cabin', x: cx, y: baseY + 1, z: cz },
  };
}

/** Build a narrow wooden bridge between two 3D points (sky islands & archipelagos). */
export function buildBridge(
  wb: WorldBuilder,
  x0: number,
  y0: number,
  z0: number,
  x1: number,
  y1: number,
  z1: number,
  plankBlock: string,
  railBlock: string
): void {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(z1 - z0), 1);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = Math.round(x0 + (x1 - x0) * t);
    const z = Math.round(z0 + (z1 - z0) * t);
    // Subtle natural rope-bridge dip
    const sag = Math.sin(t * Math.PI) * 1.4;
    const y = Math.round(y0 + (y1 - y0) * t - sag);
    wb.set(x, y, z, plankBlock);
    if (Math.abs(x1 - x0) >= Math.abs(z1 - z0)) {
      wb.set(x, y, z + 1, plankBlock);
      if (i % 3 === 0) wb.set(x, y + 1, z - 1, railBlock);
    } else {
      wb.set(x + 1, y, z, plankBlock);
      if (i % 3 === 0) wb.set(x - 1, y + 1, z, railBlock);
    }
  }
}

/** Carve a vertical waterfall from a high ridge into a lower basin or void. */
function carveWaterfall(
  wb: WorldBuilder,
  xCenter: number,
  zStart: number,
  zEnd: number,
  halfWidth: number,
  waterLevelY: number
): WorldPointOfInterest {
  const dir = zEnd >= zStart ? 1 : -1;
  const topY = wb.surfaceY(xCenter, zStart);
  let lastY = topY;
  for (let z = zStart; dir > 0 ? z <= zEnd : z >= zEnd; z += dir) {
    const sy = wb.surfaceY(xCenter, z);
    const curY = Math.max(waterLevelY, Math.min(lastY, sy));
    for (let dx = -halfWidth; dx <= halfWidth; dx++) {
      const wx = xCenter + dx;
      if (!wb.inBounds(wx, curY, z)) continue;
      // Carve channel slightly open above water
      wb.fillBox(wx, curY + 1, z, wx, Math.min(wb.sizeY - 1, curY + 4), z, null);
      // Fill plunging cascade curtain between previous lip and current drop
      const dropBottom = Math.max(waterLevelY, curY);
      wb.fillBox(wx, dropBottom, z, wx, Math.max(dropBottom, lastY), z, 'minecraft:water');
      if (dropBottom - 1 >= 1 && wb.get(wx, dropBottom - 1, z) === null) {
        wb.set(wx, dropBottom - 1, z, 'minecraft:stone');
      }
    }
    lastY = curY;
  }
  return {
    kind: 'waterfall',
    label: 'Cascade Waterfall',
    x: xCenter,
    y: topY,
    z: zStart,
  };
}

/** Generate a complete custom survival world grid, summary metrics, and Bedrock setup commands. */
export function generateCustomWorld(config: CustomWorldConfig): GeneratedCustomWorld {
  const template = WORLD_TEMPLATE_BY_ID[config.templateId] ?? WORLD_TEMPLATES[0];
  const diff = DIFFICULTY_PROFILES[config.difficulty] ?? DIFFICULTY_PROFILES.easy;
  const size = config.size;
  const heightCap = size >= 96 ? 60 : 48;
  const wb = new WorldBuilder(size, heightCap, size);
  const rng = createRng(config.seed);
  const seedA = Math.floor(rng() * 9999);
  const seedB = Math.floor(rng() * 9999);
  const reliefScale = 0.55 + clamp01(config.relief / 100) * 0.85;
  const waterLevelY =
    config.templateId === 'shattered_skies' || config.waterLevel <= 0
      ? 0
      : clamp(Math.round((config.waterLevel / 100) * (heightCap * 0.58)), 4, Math.floor(heightCap * 0.42));

  const poi: WorldPointOfInterest[] = [];
  let treeCount = 0;
  let structureCount = 0;
  let dungeonCount = 0;
  let waterfallCount = 0;
  let chestCount = 0;

  if (config.templateId === 'shattered_skies') {
    // 5 floating multi-tier islands connected by wooden skybridges
    const islands = [
      { cx: Math.round(size * 0.5), cz: Math.round(size * 0.5), y: Math.round(heightCap * 0.58), rx: Math.round(size * 0.16), rz: Math.round(size * 0.15), depth: 15, top: 'minecraft:grass_block', kind: 'hub' },
      { cx: Math.round(size * 0.24), cz: Math.round(size * 0.3), y: Math.round(heightCap * 0.52), rx: Math.round(size * 0.11), rz: Math.round(size * 0.11), depth: 11, top: 'minecraft:moss_block', kind: 'forest' },
      { cx: Math.round(size * 0.77), cz: Math.round(size * 0.32), y: Math.round(heightCap * 0.66), rx: Math.round(size * 0.12), rz: Math.round(size * 0.11), depth: 12, top: 'minecraft:sand', kind: 'desert' },
      { cx: Math.round(size * 0.28), cz: Math.round(size * 0.75), y: Math.round(heightCap * 0.48), rx: Math.round(size * 0.11), rz: Math.round(size * 0.1), depth: 10, top: 'minecraft:podzol', kind: 'autumn' },
      { cx: Math.round(size * 0.74), cz: Math.round(size * 0.74), y: Math.round(heightCap * 0.62), rx: Math.round(size * 0.12), rz: Math.round(size * 0.11), depth: 13, top: 'minecraft:snow', kind: 'frost' },
    ];

    for (const isl of islands) {
      for (let z = isl.cz - isl.rz; z <= isl.cz + isl.rz; z++) {
        for (let x = isl.cx - isl.rx; x <= isl.cx + isl.rx; x++) {
          if (x < 1 || x >= size - 1 || z < 1 || z >= size - 1) continue;
          const dx = (x - isl.cx) / isl.rx;
          const dz = (z - isl.cz) / isl.rz;
          const dist = Math.sqrt(dx * dx + dz * dz);
          const edgeWarp = fbm2D(x * 0.1, z * 0.1, 2, seedA) * 0.34 - 0.17;
          if (dist + edgeWarp > 1.0) continue;

          const topH = isl.y + Math.round((fbm2D(x * 0.08, z * 0.08, 3, seedB) - 0.45) * 4 * reliefScale);
          const taper = Math.pow(clamp01(1 - (dist + edgeWarp)), 0.75);
          const bottomH = Math.max(3, Math.round(isl.y - isl.depth * taper - fbm2D(x * 0.16, z * 0.16, 2, seedA + 7) * 4));
          for (let y = bottomH; y <= topH; y++) {
            if (y === topH) {
              wb.set(x, y, z, isl.top);
            } else if (y >= topH - 2) {
              wb.set(x, y, z, isl.kind === 'desert' ? 'minecraft:sandstone' : isl.kind === 'frost' ? 'minecraft:packed_ice' : 'minecraft:dirt');
            } else if (y <= bottomH + 2) {
              wb.set(x, y, z, 'minecraft:deepslate');
            } else {
              wb.set(x, y, z, 'minecraft:stone');
            }
          }
        }
      }
    }

    const hub = islands[0];
    // Connect hub to outer islands with wooden plank bridges
    if (config.includeStructures) {
      for (let i = 1; i < islands.length; i++) {
        buildBridge(
          wb,
          hub.cx,
          hub.y,
          hub.cz,
          islands[i].cx,
          islands[i].y,
          islands[i].cz,
          'minecraft:oak_planks',
          'minecraft:spruce_log'
        );
      }
      const tower = buildWatchtowerCamp(
        wb,
        hub.cx,
        hub.cz,
        wb.surfaceY(hub.cx, hub.cz),
        config.difficulty,
        config.includeLoot,
        'timber'
      );
      structureCount++;
      chestCount += tower.chests;
      poi.push(...tower.poi);
    }

    if (config.includeDungeons) {
      const vault = buildWellDungeon(
        wb,
        islands[4].cx,
        islands[4].cz,
        wb.surfaceY(islands[4].cx, islands[4].cz),
        config.difficulty,
        config.includeLoot,
        'crypt'
      );
      dungeonCount++;
      chestCount += vault.chests;
      poi.push(vault.poi);
    }

    if (config.includeWaterfalls) {
      const wfX = hub.cx + Math.round(hub.rx * 0.65);
      const wfZ = hub.cz + Math.round(hub.rz * 0.65);
      const topY = wb.surfaceY(wfX, wfZ);
      for (let y = 4; y <= topY; y++) {
        wb.set(wfX, y, wfZ, 'minecraft:water');
        wb.set(wfX + 1, y, wfZ, 'minecraft:water');
      }
      waterfallCount++;
      poi.push({ kind: 'waterfall', label: 'Void Waterfall', x: wfX, y: topY, z: wfZ });
    }

    if (config.includeTrees) {
      for (let i = 0; i < islands.length; i++) {
        const isl = islands[i];
        const count = i === 0 ? 5 : 4;
        for (let t = 0; t < count; t++) {
          const tx = isl.cx + Math.round((rng() - 0.5) * isl.rx * 1.4);
          const tz = isl.cz + Math.round((rng() - 0.5) * isl.rz * 1.4);
          if (i === 0 && Math.hypot(tx - hub.cx, tz - hub.cz) < 7) continue;
          const sy = wb.surfaceY(tx, tz);
          if (sy < 12) continue;
          const treeStyle =
            isl.kind === 'desert' ? 'palm' : isl.kind === 'autumn' ? 'autumn' : isl.kind === 'frost' ? 'spruce' : 'cherry';
          if (buildTree(wb, tx, sy + 1, tz, treeStyle, rng)) treeCount++;
        }
      }
    }
  } else {
    // Grounded terrain generation with domain-warped fbm2D ridges & cohesive Minecraft strata
    const heights = new Int16Array(size * size);
    const maxLandY = heightCap - 14;
    const isIsland = config.templateId === 'meridian_isles';
    const isCanyon = config.templateId === 'crimson_canyon';
    const isVolcanic = config.templateId === 'obsidian_citadel';
    const isValley = config.templateId === 'emerald_valley';
    const isPeaks = config.templateId === 'better_peaks';
    const isAmplified = config.templateId === 'amplified_mythic';

    for (let z = 0; z < size; z++) {
      const nz = z / Math.max(1, size - 1);
      for (let x = 0; x < size; x++) {
        const nx = x / Math.max(1, size - 1);
        const warpX = (fbm2D(nx * 2.4, nz * 2.4, 2, seedA) - 0.5) * 0.24;
        const warpZ = (fbm2D(nx * 2.4 + 4.1, nz * 2.4 + 2.7, 2, seedB) - 0.5) * 0.24;
        const wx = nx + warpX;
        const wz = nz + warpZ;
        const baseN = fbm2D(wx * 3.1, wz * 3.1, 4, seedA);
        const ridgeRaw = 1 - Math.abs(fbm2D(wx * 2.5, wz * 2.5, 3, seedB) * 2 - 1);
        const ridge = ridgeRaw * ridgeRaw;

        let elev = 0.3;
        if (isValley) {
          // Scenic bowl valley: high curved northern/side peaks descending to a serene central meadow & front lake
          const backArc = clamp01(1 - nz * 1.15);
          const sideRim = Math.pow(Math.abs(nx - 0.5) * 2, 1.8) * 0.45;
          const basin = Math.exp(-Math.pow((nx - 0.48) * 3.1, 2) - Math.pow((nz - 0.72) * 3.5, 2));
          elev =
            0.26 +
            (backArc * 0.56 + sideRim * 0.34) * (0.48 + ridge * 0.72) * reliefScale +
            baseN * 0.14 -
            basin * 0.3;
        } else if (isIsland) {
          // Archipelago: 3 sunlit tropical islands with broad sandy beaches & gentle grassy plateaus
          const dMain = Math.hypot((nx - 0.5) * 1.12, (nz - 0.48) * 1.12);
          const dWest = Math.hypot((nx - 0.22) * 1.35, (nz - 0.72) * 1.35);
          const dEast = Math.hypot((nx - 0.79) * 1.35, (nz - 0.26) * 1.35);
          const maskRaw = Math.max(
            clamp01(1 - dMain * 2.45),
            clamp01(1 - dWest * 3.0),
            clamp01(1 - dEast * 2.95)
          );
          const mask = Math.pow(maskRaw, 0.72);
          elev = 0.08 + mask * (0.34 + baseN * 0.22 + ridge * 0.14) * reliefScale;
        } else if (isPeaks) {
          // Better on Bedrock style terraced highland ridges
          const raw = baseN * 0.48 + ridge * 0.55 * reliefScale;
          const terrace = Math.round(raw * 8) / 8;
          const mix = terrace * 0.55 + raw * 0.45;
          const valleyDip = Math.exp(-Math.pow((nx - 0.52) * 3.4, 2) - Math.pow((nz - 0.65) * 2.6, 2));
          elev = 0.22 + mix * 0.62 - valleyDip * 0.2;
        } else if (isCanyon) {
          // Stepped mesa plateaus carved by a sinuous canyon floor
          const mesaDist = Math.abs(nx - 0.52 + Math.sin(nz * 5.2 + seedA) * 0.12);
          const canyonCut = clamp01((mesaDist - 0.12) / 0.22);
          const stepH = Math.floor((0.26 + canyonCut * (0.5 + baseN * 0.22) * reliefScale) * 7) / 7;
          elev = stepH + (canyonCut < 0.2 ? 0.06 * baseN : 0);
        } else if (isAmplified) {
          // Towering amplified peaks in the 4 corners cradling a navigable central basin + river
          const dCenter = Math.hypot((nx - 0.5) * 1.9, (nz - 0.5) * 1.9);
          const cornerAmp = Math.pow(clamp01(dCenter * 0.92), 1.4);
          const spires = Math.pow(ridge, 0.85) * 0.62 * reliefScale;
          const basin = Math.exp(-Math.pow((nx - 0.5) * 3.2, 2) - Math.pow((nz - 0.5) * 3.2, 2));
          elev = 0.2 + cornerAmp * 0.42 * reliefScale + spires * 0.58 + baseN * 0.16 - basin * 0.22;
        } else if (isVolcanic) {
          // Dramatic jagged caldera ring around glowing obsidian/magma basin (stays below ceiling!)
          const distCenter = Math.hypot((nx - 0.5) * 2, (nz - 0.5) * 2);
          const rim = Math.exp(-Math.pow((distCenter - 0.74) * 3.4, 2));
          const crater = clamp01(1 - distCenter * 1.9);
          const jagged = 0.55 + ridge * 0.65;
          elev = 0.22 + rim * 0.36 * jagged * reliefScale + baseN * 0.14 - crater * 0.18;
        }

        const h = clamp(Math.round(elev * maxLandY), 2, maxLandY);
        heights[z * size + x] = h;
      }
    }

    // Paint coherent biome columns (zero confetti!)
    for (let z = 0; z < size; z++) {
      for (let x = 0; x < size; x++) {
        const h = heights[z * size + x];
        const patch = fbm2D(x * 0.065, z * 0.065, 2, seedB);
        const strataBand = (h + Math.round(smoothNoise2D(x * 0.07, z * 0.07, seedA) * 2)) % 6;
        const slope =
          Math.abs(h - heights[z * size + Math.max(0, x - 1)]) +
          Math.abs(h - heights[Math.max(0, z - 1) * size + x]);

        // Fill bedrock/stone body up to h
        for (let y = 0; y <= h; y++) {
          if (y === 0) {
            wb.set(x, y, z, 'minecraft:deepslate');
            continue;
          }
          if (y === h) {
            if (isVolcanic) {
              if (y <= waterLevelY + 1) {
                wb.set(x, y, z, patch > 0.62 ? 'minecraft:magma' : 'minecraft:obsidian');
              } else if (y > maxLandY * 0.72) {
                wb.set(x, y, z, 'minecraft:basalt');
              } else {
                wb.set(x, y, z, patch > 0.56 ? 'minecraft:blackstone' : 'minecraft:basalt');
              }
            } else if (isCanyon) {
              if (y <= waterLevelY + 1) {
                wb.set(x, y, z, 'minecraft:sand');
              } else if (y >= maxLandY * 0.55) {
                wb.set(x, y, z, patch > 0.5 ? 'minecraft:orange_terracotta' : 'minecraft:red_terracotta');
              } else {
                wb.set(x, y, z, patch > 0.52 ? 'minecraft:red_sand' : 'minecraft:red_sandstone');
              }
            } else if (isIsland) {
              if (y <= waterLevelY + 2) {
                wb.set(x, y, z, 'minecraft:sand');
              } else if (slope >= 3) {
                wb.set(x, y, z, 'minecraft:stone');
              } else {
                wb.set(x, y, z, patch > 0.6 ? 'minecraft:moss_block' : 'minecraft:grass_block');
              }
            } else if (isPeaks) {
              if (y <= waterLevelY + 1) {
                wb.set(x, y, z, 'minecraft:sand');
              } else if (y >= maxLandY * 0.74) {
                wb.set(x, y, z, 'minecraft:snow');
              } else if (slope >= 3) {
                wb.set(x, y, z, patch > 0.5 ? 'minecraft:andesite' : 'minecraft:stone');
              } else {
                wb.set(x, y, z, patch > 0.58 ? 'minecraft:podzol' : patch > 0.25 ? 'minecraft:grass_block' : 'minecraft:moss_block');
              }
            } else if (isAmplified) {
              // Quad-biome amplified realm matching the 4 Mythic Dungeons around a central emerald valley!
              if (y <= waterLevelY + 1) {
                wb.set(x, y, z, 'minecraft:sand');
              } else if (x < size * 0.38 && z < size * 0.38) {
                wb.set(x, y, z, y >= maxLandY * 0.52 ? 'minecraft:snow' : 'minecraft:packed_ice');
              } else if (x > size * 0.62 && z < size * 0.38) {
                wb.set(x, y, z, y >= maxLandY * 0.52 ? 'minecraft:cut_sandstone' : 'minecraft:sandstone');
              } else if (x < size * 0.38 && z > size * 0.62) {
                wb.set(x, y, z, y >= maxLandY * 0.52 ? 'minecraft:basalt' : 'minecraft:blackstone');
              } else if (x > size * 0.62 && z > size * 0.62) {
                wb.set(x, y, z, y >= maxLandY * 0.52 ? 'minecraft:deepslate' : 'minecraft:crying_obsidian');
              } else if (y >= maxLandY * 0.7) {
                wb.set(x, y, z, 'minecraft:snow');
              } else if (slope >= 3) {
                wb.set(x, y, z, 'minecraft:stone');
              } else {
                wb.set(x, y, z, patch > 0.55 ? 'minecraft:moss_block' : 'minecraft:grass_block');
              }
            } else {
              // Emerald Valley
              if (y <= waterLevelY + 1) {
                wb.set(x, y, z, 'minecraft:sand');
              } else if (y >= maxLandY * 0.68) {
                wb.set(x, y, z, 'minecraft:snow');
              } else if (slope >= 3) {
                wb.set(x, y, z, 'minecraft:stone');
              } else {
                wb.set(x, y, z, patch > 0.62 ? 'minecraft:moss_block' : 'minecraft:grass_block');
              }
            }
          } else if (y >= h - 2) {
            if (isCanyon) {
              wb.set(x, y, z, strataBand <= 1 ? 'minecraft:orange_terracotta' : strataBand === 3 ? 'minecraft:red_terracotta' : 'minecraft:red_sandstone');
            } else if (isVolcanic) {
              wb.set(x, y, z, 'minecraft:basalt');
            } else if ((isValley || isPeaks || isAmplified) && h >= maxLandY * 0.62) {
              // Keep pristine stone/calcite under snow caps so zero brown dirt peeks through glaciers
              wb.set(x, y, z, y === h - 1 ? 'minecraft:calcite' : 'minecraft:stone');
            } else if (h <= waterLevelY + 2 && isIsland) {
              wb.set(x, y, z, 'minecraft:sandstone');
            } else {
              wb.set(x, y, z, 'minecraft:dirt');
            }
          } else {
            if (isCanyon) {
              wb.set(x, y, z, y % 5 === 0 ? 'minecraft:white_terracotta' : y % 3 === 0 ? 'minecraft:orange_terracotta' : 'minecraft:red_sandstone');
            } else if (isVolcanic) {
              wb.set(x, y, z, y < 10 ? 'minecraft:deepslate' : 'minecraft:blackstone');
            } else {
              wb.set(x, y, z, y < 9 ? 'minecraft:deepslate' : 'minecraft:stone');
            }
          }
        }

        // Fill calm flat water/magma moat up to waterLevelY
        if (waterLevelY > 0 && h < waterLevelY) {
          for (let y = h + 1; y <= waterLevelY; y++) {
            wb.set(x, y, z, isVolcanic ? 'minecraft:magma' : 'minecraft:water');
          }
        }
      }
    }

    // Place signature structures scaled by template & difficulty
    if (config.includeStructures) {
      if (isCanyon) {
        const px = Math.round(size * 0.5);
        const pz = Math.round(size * 0.48);
        const pyr = buildGrandPyramid(wb, px, pz, Math.max(waterLevelY + 2, wb.surfaceY(px, pz)), config.includeLoot);
        structureCount++;
        chestCount += pyr.chests;
        poi.push(pyr.poi);
      } else if (isPeaks) {
        const cx = Math.round(size * 0.5);
        const cz = Math.round(size * 0.62);
        const cabin = buildRangerCabin(wb, cx, cz, Math.max(waterLevelY + 2, wb.surfaceY(cx, cz)), config.includeLoot);
        structureCount++;
        chestCount += cabin.chests;
        poi.push(cabin.poi);
      } else {
        const tx = isIsland ? Math.round(size * 0.5) : Math.round(size * 0.38);
        const tz = isIsland ? Math.round(size * 0.48) : Math.round(size * 0.56);
        const tower = buildWatchtowerCamp(
          wb,
          tx,
          tz,
          Math.max(waterLevelY + 2, wb.surfaceY(tx, tz)),
          config.difficulty,
          config.includeLoot,
          isIsland ? 'coastal' : isVolcanic ? 'obsidian' : 'timber'
        );
        structureCount++;
        chestCount += tower.chests;
        poi.push(...tower.poi);
      }

      // Add low coastal harbor wooden bridge for Meridian Isles anchored at shore height (never roof!)
      if (isIsland) {
        const bridgeY = waterLevelY + 2;
        buildBridge(
          wb,
          Math.round(size * 0.42),
          bridgeY,
          Math.round(size * 0.56),
          Math.round(size * 0.25),
          bridgeY,
          Math.round(size * 0.69),
          'minecraft:oak_planks',
          'minecraft:spruce_log'
        );
      }
    }

    // Place subterranean Dungeon / Crypt / Boss Arena (inspectable via Layer Slice)
    if (config.includeDungeons) {
      const dx = isCanyon ? Math.round(size * 0.26) : isVolcanic ? Math.round(size * 0.5) : Math.round(size * 0.68);
      const dz = isCanyon ? Math.round(size * 0.72) : isVolcanic ? Math.round(size * 0.24) : Math.round(size * 0.34);
      const dStyle = isVolcanic ? 'arena' : isCanyon ? 'tomb' : isPeaks ? 'crypt' : 'well';
      const baseDungeonY = Math.max(12, wb.surfaceY(dx, dz));
      const dng = buildWellDungeon(wb, dx, dz, baseDungeonY, config.difficulty, config.includeLoot, dStyle);
      dungeonCount++;
      chestCount += dng.chests;
      poi.push(dng.poi);

      if (isAmplified) {
        // Extra normal crypt dungeon in the southern valley + 4 glowing Mythic Dungeon sanctum pads!
        const cx = Math.round(size * 0.35);
        const cz = Math.round(size * 0.52);
        const crypt = buildWellDungeon(wb, cx, cz, Math.max(12, wb.surfaceY(cx, cz)), config.difficulty, config.includeLoot, 'crypt');
        dungeonCount++;
        chestCount += crypt.chests;
        poi.push(crypt.poi);

        const sanctums: Array<{
          id: 'shaiva' | 'vaishnava' | 'asura' | 'ancient';
          label: string;
          x: number;
          z: number;
          base: string;
          step: string;
          pillar: string;
          beacon: string;
        }> = [
          { id: 'shaiva', label: 'NW Shaiva — Mahadev (/function bs_amplified/tp_shaiva)', x: Math.round(size * 0.2), z: Math.round(size * 0.2), base: 'minecraft:packed_ice', step: 'minecraft:quartz_block', pillar: 'minecraft:calcite', beacon: 'minecraft:sea_lantern' },
          { id: 'vaishnava', label: 'NE Vaishnava — Vishnu (/function bs_amplified/tp_vaishnava)', x: Math.round(size * 0.8), z: Math.round(size * 0.2), base: 'minecraft:cut_sandstone', step: 'minecraft:sandstone', pillar: 'minecraft:gold_block', beacon: 'minecraft:glowstone' },
          { id: 'asura', label: 'SW Asura — Raktabija (/function bs_amplified/tp_asura)', x: Math.round(size * 0.2), z: Math.round(size * 0.8), base: 'minecraft:blackstone', step: 'minecraft:basalt', pillar: 'minecraft:obsidian', beacon: 'minecraft:magma' },
          { id: 'ancient', label: 'SE Ancient — Kaliya Naag (/function bs_amplified/tp_ancient)', x: Math.round(size * 0.8), z: Math.round(size * 0.8), base: 'minecraft:deepslate', step: 'minecraft:polished_deepslate', pillar: 'minecraft:crying_obsidian', beacon: 'minecraft:amethyst_block' },
        ];
        for (const s of sanctums) {
          const sy = Math.max(waterLevelY + 2, wb.surfaceY(s.x, s.z));
          // Tiered monument foundation grounding cleanly into amplified peaks
          for (let ox = -4; ox <= 4; ox++) {
            for (let oz = -4; oz <= 4; oz++) {
              for (let dy = -2; dy < 0; dy++) wb.set(s.x + ox, sy + dy, s.z + oz, s.step);
              wb.set(s.x + ox, sy, s.z + oz, Math.abs(ox) === 4 || Math.abs(oz) === 4 ? s.pillar : s.base);
            }
          }
          for (let ox = -2; ox <= 2; ox++) {
            for (let oz = -2; oz <= 2; oz++) {
              wb.set(s.x + ox, sy + 1, s.z + oz, s.step);
            }
          }
          // Four corner braziers
          for (const [px, pz] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) {
            for (let h = 1; h <= 5; h++) wb.set(s.x + px, sy + h, s.z + pz, s.pillar);
            wb.set(s.x + px, sy + 6, s.z + pz, s.beacon);
          }
          // Distinct Mythic silhouette spire per quadrant
          if (s.id === 'shaiva') {
            // Trishul crest spire
            for (let h = 2; h <= 8; h++) wb.set(s.x, sy + h, s.z, s.pillar);
            for (const ox of [-2, -1, 1, 2]) wb.set(s.x + ox, sy + 6, s.z, s.beacon);
            for (const ox of [-2, 2]) {
              wb.set(s.x + ox, sy + 7, s.z, s.pillar);
              wb.set(s.x + ox, sy + 8, s.z, s.beacon);
            }
            wb.set(s.x, sy + 9, s.z, s.beacon);
          } else if (s.id === 'vaishnava') {
            // Golden mandapa arch with radiant solar halo crown
            for (let h = 2; h <= 7; h++) {
              wb.set(s.x - 2, sy + h, s.z, s.pillar);
              wb.set(s.x + 2, sy + h, s.z, s.pillar);
            }
            for (let ox = -2; ox <= 2; ox++) wb.set(s.x + ox, sy + 8, s.z, s.pillar);
            wb.set(s.x, sy + 6, s.z, s.beacon);
            wb.set(s.x, sy + 9, s.z, s.beacon);
          } else if (s.id === 'asura') {
            // Caldera obsidian altar + glowing magma core
            for (const [ox, oz] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) {
              for (let h = 2; h <= 5; h++) wb.set(s.x + ox, sy + h, s.z + oz, s.pillar);
              wb.set(s.x + ox, sy + 6, s.z + oz, s.beacon);
            }
            wb.set(s.x, sy + 2, s.z, s.beacon);
            wb.set(s.x, sy + 3, s.z, s.beacon);
          } else {
            // Twin serpent hood gate + glowing amethyst eye crest
            for (let h = 2; h <= 6; h++) {
              wb.set(s.x - 2, sy + h, s.z, s.pillar);
              wb.set(s.x + 2, sy + h, s.z, s.pillar);
            }
            wb.set(s.x - 1, sy + 7, s.z, s.pillar);
            wb.set(s.x + 1, sy + 7, s.z, s.pillar);
            wb.set(s.x, sy + 7, s.z, s.beacon);
            wb.set(s.x, sy + 2, s.z, s.beacon);
          }
          dungeonCount++;
          poi.push({ kind: 'shrine', label: s.label, x: s.x, y: sy + 2, z: s.z });
        }
      }
    }

    // Carve waterfalls from high ground down toward front basin
    if (config.includeWaterfalls && waterLevelY > 0 && !isVolcanic && !isIsland) {
      const wfX = Math.round(size * 0.52);
      const wfEnd = isValley ? Math.round(size * 0.58) : Math.round(size * 0.46);
      const wf1 = carveWaterfall(wb, wfX, Math.round(size * 0.16), wfEnd, 1, waterLevelY);
      waterfallCount++;
      poi.push(wf1);
      if (isPeaks || isAmplified) {
        const wf2 = carveWaterfall(wb, Math.round(size * 0.28), Math.round(size * 0.18), Math.round(size * 0.44), 1, waterLevelY);
        waterfallCount++;
        poi.push(wf2);
      }
    }

    // Scatter biome-accurate standing trees (never on water, snow, or inside structures)
    if (config.includeTrees && !isCanyon) {
      const targetTrees = isIsland ? 14 : isVolcanic ? 8 : 26;
      let attempts = 0;
      while (treeCount < targetTrees && attempts < targetTrees * 12) {
        attempts++;
        const tx = 5 + Math.floor(rng() * (size - 10));
        const tz = 5 + Math.floor(rng() * (size - 10));
        const nearPoi = poi.some((p) => Math.hypot(tx - p.x, tz - p.z) < 8);
        if (nearPoi) continue;
        const sy = wb.surfaceY(tx, tz);
        if (sy <= waterLevelY + 1 || sy >= heightCap - 14) continue;
        const topBlock = wb.get(tx, sy, tz);
        if (
          topBlock !== 'minecraft:grass_block' &&
          topBlock !== 'minecraft:moss_block' &&
          topBlock !== 'minecraft:podzol' &&
          topBlock !== 'minecraft:sand' &&
          topBlock !== 'minecraft:basalt'
        ) {
          continue;
        }
        const style = isIsland
          ? 'palm'
          : isVolcanic
            ? 'crimson'
            : isPeaks
              ? rng() > 0.45
                ? 'autumn'
                : 'spruce'
              : rng() > 0.3
                ? 'spruce'
                : 'oak';
        if (buildTree(wb, tx, sy + 1, tz, style, rng)) {
          treeCount++;
        }
      }
    }
  }

  const summary: WorldFeatureSummary = {
    templateName: template.name,
    difficulty: config.difficulty,
    sizeX: wb.sizeX,
    sizeY: wb.sizeY,
    sizeZ: wb.sizeZ,
    treeCount,
    structureCount,
    dungeonCount,
    waterfallCount,
    chestCount,
    waterLevelY,
    pointsOfInterest: poi,
  };

  const slug = sanitizeSlug(template.name, 'world');
  const setupCommands: string[] = [
    `# Hexavora Custom World Setup — ${template.name} (${diff.label})`,
    `difficulty ${diff.mcDifficulty}`,
    ...diff.starterKit,
    `tellraw @s {"rawtext":[{"text":"[Hexavora] ${template.name} (${diff.label}) ready! ${structureCount} structures · ${dungeonCount} dungeons · ${chestCount} chests."}]}`,
    ...poi.map(
      (p) =>
        `tellraw @s {"rawtext":[{"text":"  - ${p.label}: ~${p.x} ~${p.y} ~${p.z}"}]}`
    ),
    `# Run /function ${slug}_tiles (or /structure load) first to spawn the terrain.`,
    ...(config.templateId === 'amplified_mythic'
      ? [
          '# Unified Amplified Mythic Template Commands (.mcaddon):',
          '# /function bs_amplified/setup               (Difficulty, kit & 7 Chakra Orbs)',
          '# /function bs_amplified/place_region        (Sculpted quad-biome hub)',
          '# /function bs_amplified/place_all_dungeons  (ALL 4 Mythic Dungeons in NW/NE/SW/SE)',
          '# /function bs_chakra/enter_ancient          (SE · Kaliya Naag after Lv.10)',
          '# /function bs_chakra/enter_asura            (SW · Raktabija after Lv.10)',
          '# /function bs_chakra/enter_shaiva           (NW · Mahadev after Lv.10)',
          '# /function bs_chakra/enter_vaishnava        (NE · Lord Vishnu after Lv.10)',
        ]
      : []),
  ];

  return {
    grid: wb.toVoxelGrid(summary),
    summary,
    setupCommands,
  };
}

/** Package a generated Custom World into an importable Bedrock .mcpack with terrain + survival setup .mcfunction. */
export async function buildCustomWorldMcPack(
  config: CustomWorldConfig,
  compat: GameCompatMode = 'universal'
): Promise<{ pack: BuiltMcPack; world: GeneratedCustomWorld; setupCommand: string }> {
  const template = WORLD_TEMPLATE_BY_ID[config.templateId] ?? WORLD_TEMPLATES[0];
  const diff = DIFFICULTY_PROFILES[config.difficulty] ?? DIFFICULTY_PROFILES.easy;
  const world = generateCustomWorld(config);
  const slug = sanitizeSlug(`${template.name} ${diff.label}`, 'custom_world');
  const setupFnName = `${slug}_setup`;
  const setupCommand = `/function ${setupFnName}`;
  const profile = getCompatProfile(compat);

  const lootTables = config.includeLoot
    ? generateDifficultyLootTables(config.difficulty)
    : [];

  const basePack = await buildMcPack(world.grid, {
    name: `${template.name} (${diff.label})`,
    description: `${template.summary} Seed ${config.seed}. ${profile.label}.`,
    namespace: 'blocksmith_world',
    compat,
    blockLootTable: config.includeLoot
      ? (x, y, z, blockId) => {
          const nearDungeon = world.summary.pointsOfInterest.some(
            (p) => p.kind === 'dungeon' && Math.hypot(x - p.x, z - p.z) <= 10 && Math.abs(y - p.y) <= 6
          );
          const tier =
            blockId === 'minecraft:barrel'
              ? 'supply'
              : nearDungeon && config.templateId === 'obsidian_citadel'
                ? 'boss'
                : nearDungeon
                  ? 'dungeon'
                  : 'supply';
          return createDefaultLootTableResolver(config.difficulty, tier)(x, y, z, blockId);
        }
      : undefined,
    lootTableFiles: lootTables.map((lt) => ({ path: lt.path, content: lt.content })),
  });

  // Inject the difficulty & coordinate-guide setup function into the exported .mcpack ZIP
  const zip = await JSZip.loadAsync(basePack.bytes);
  const setupContent = `${world.setupCommands.join('\n')}\n`;
  zip.file(`functions/${setupFnName}.mcfunction`, setupContent);

  const updatedBytes = await zip.generateAsync({
    type: 'uint8array',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
  const updatedBlob = new Blob([updatedBytes.slice()], { type: 'application/octet-stream' });

  return {
    pack: {
      ...basePack,
      bytes: updatedBytes,
      blob: updatedBlob,
      fileList: [
        ...basePack.fileList,
        { path: `functions/${setupFnName}.mcfunction`, sizeBytes: new TextEncoder().encode(setupContent).byteLength },
      ],
    },
    world,
    setupCommand,
  };
}
