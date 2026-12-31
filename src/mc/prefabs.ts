import { gridIndex, type VoxelGrid } from './voxelizer';

export type PrefabId =
  | 'hex_base'
  | 'watchtower'
  | 'house'
  | 'enchant_tower'
  | 'forge'
  | 'portal_shrine'
  | 'storage_vault'
  | 'wall_segment'
  | 'arch_bridge'
  | 'fountain'
  | 'pine_tree';

export type PrefabRole = 'base' | 'tower' | 'building' | 'accent' | 'wall' | 'foliage';

export type MaterialThemeId =
  | 'default'
  | 'stone'
  | 'deepslate'
  | 'sandstone'
  | 'spruce'
  | 'prismarine'
  | 'nether';

export interface MaterialTheme {
  id: MaterialThemeId;
  label: string;
  swatchHex: string;
  replacements: Record<string, string>;
}

export const MATERIAL_THEMES: MaterialTheme[] = [
  {
    id: 'default',
    label: 'Default',
    swatchHex: '#9DA5AD',
    replacements: {},
  },
  {
    id: 'stone',
    label: 'Castle Stone',
    swatchHex: '#7A797A',
    replacements: {
      'minecraft:deepslate_bricks': 'minecraft:stone_bricks',
      'minecraft:deepslate_tiles': 'minecraft:cobblestone',
      'minecraft:polished_deepslate': 'minecraft:polished_andesite',
      'minecraft:sandstone': 'minecraft:stone_bricks',
      'minecraft:purpur_block': 'minecraft:stone_bricks',
      'minecraft:obsidian': 'minecraft:polished_blackstone',
    },
  },
  {
    id: 'deepslate',
    label: 'Deepslate',
    swatchHex: '#464647',
    replacements: {
      'minecraft:stone_bricks': 'minecraft:deepslate_bricks',
      'minecraft:cobblestone': 'minecraft:deepslate',
      'minecraft:andesite': 'minecraft:polished_deepslate',
      'minecraft:polished_andesite': 'minecraft:deepslate_tiles',
      'minecraft:oak_planks': 'minecraft:dark_oak_planks',
      'minecraft:spruce_planks': 'minecraft:deepslate_tiles',
      'minecraft:sandstone': 'minecraft:deepslate_bricks',
      'minecraft:quartz_block': 'minecraft:polished_deepslate',
      'minecraft:smooth_quartz': 'minecraft:deepslate_tiles',
    },
  },
  {
    id: 'sandstone',
    label: 'Sandstone',
    swatchHex: '#D8CB9B',
    replacements: {
      'minecraft:stone_bricks': 'minecraft:sandstone',
      'minecraft:cobblestone': 'minecraft:smooth_sandstone',
      'minecraft:deepslate_bricks': 'minecraft:red_sandstone',
      'minecraft:deepslate_tiles': 'minecraft:smooth_red_sandstone',
      'minecraft:polished_deepslate': 'minecraft:red_sandstone',
      'minecraft:andesite': 'minecraft:sandstone',
      'minecraft:polished_andesite': 'minecraft:smooth_sandstone',
      'minecraft:oak_planks': 'minecraft:birch_planks',
      'minecraft:spruce_planks': 'minecraft:acacia_planks',
      'minecraft:dark_oak_planks': 'minecraft:red_sandstone',
      'minecraft:spruce_log': 'minecraft:stripped_acacia_log',
      'minecraft:grass_block': 'minecraft:sand',
    },
  },
  {
    id: 'spruce',
    label: 'Nordic Spruce',
    swatchHex: '#725430',
    replacements: {
      'minecraft:oak_planks': 'minecraft:spruce_planks',
      'minecraft:brick_block': 'minecraft:spruce_planks',
      'minecraft:purpur_block': 'minecraft:spruce_planks',
      'minecraft:copper_block': 'minecraft:stripped_spruce_log',
      'minecraft:stone_bricks': 'minecraft:cobblestone',
      'minecraft:sandstone': 'minecraft:oak_planks',
    },
  },
  {
    id: 'prismarine',
    label: 'Prismarine',
    swatchHex: '#639C97',
    replacements: {
      'minecraft:stone_bricks': 'minecraft:prismarine',
      'minecraft:cobblestone': 'minecraft:prismarine',
      'minecraft:deepslate_bricks': 'minecraft:dark_prismarine',
      'minecraft:deepslate_tiles': 'minecraft:dark_prismarine',
      'minecraft:spruce_planks': 'minecraft:warped_planks',
      'minecraft:oak_planks': 'minecraft:prismarine',
      'minecraft:purpur_block': 'minecraft:dark_prismarine',
      'minecraft:copper_block': 'minecraft:oxidized_copper',
      'minecraft:grass_block': 'minecraft:moss_block',
    },
  },
  {
    id: 'nether',
    label: 'Nether',
    swatchHex: '#521E24',
    replacements: {
      'minecraft:stone_bricks': 'minecraft:nether_brick',
      'minecraft:cobblestone': 'minecraft:blackstone',
      'minecraft:deepslate_bricks': 'minecraft:red_nether_brick',
      'minecraft:deepslate_tiles': 'minecraft:polished_blackstone',
      'minecraft:polished_andesite': 'minecraft:polished_blackstone',
      'minecraft:oak_planks': 'minecraft:crimson_planks',
      'minecraft:spruce_planks': 'minecraft:red_nether_brick',
      'minecraft:dark_oak_planks': 'minecraft:nether_brick',
      'minecraft:spruce_log': 'minecraft:basalt',
      'minecraft:grass_block': 'minecraft:netherrack',
      'minecraft:sea_lantern': 'minecraft:shroomlight',
      'minecraft:light_blue_concrete': 'minecraft:magma',
      'minecraft:cyan_concrete': 'minecraft:orange_concrete',
    },
  },
];

export interface PrefabDefinition {
  id: PrefabId;
  name: string;
  shortName: string;
  role: PrefabRole;
  accentHex: string;
  description: string;
  /** Default vertical offset above Y=0 where child structures can stand (non-zero for platforms/bases) */
  surfaceOffsetY: number;
  /** Approximate unscaled size label */
  sizeLabel: string;
}

export const PREFAB_LIBRARY: PrefabDefinition[] = [
  {
    id: 'hex_base',
    name: 'Hexagonal Base',
    shortName: 'Hex Base',
    role: 'base',
    accentHex: '#4AC4D6',
    description: 'Floating hex island with lit water canal, cross walkways, lanterns & supply crates.',
    surfaceOffsetY: 5,
    sizeLabel: '48×6×42',
  },
  {
    id: 'watchtower',
    name: 'Watchtower',
    shortName: 'Tower',
    role: 'tower',
    accentHex: '#E59A38',
    description: 'Walkable stone lookout with spiral stairs, supply chests, crafting table & lanterns.',
    surfaceOffsetY: 0,
    sizeLabel: '9×20×9',
  },
  {
    id: 'house',
    name: 'Cozy House',
    shortName: 'House',
    role: 'building',
    accentHex: '#C98952',
    description: 'Open-door cabin with sleeping alcove, chests, crafting, furnace, smoker & lectern.',
    surfaceOffsetY: 0,
    sizeLabel: '13×11×11',
  },
  {
    id: 'enchant_tower',
    name: 'Enchanting Tower',
    shortName: 'Enchant',
    role: 'tower',
    accentHex: '#B68BF2',
    description: 'Walkable spire with brewing room, stairs, level-30 enchanting ring & beacon crown.',
    surfaceOffsetY: 0,
    sizeLabel: '11×22×11',
  },
  {
    id: 'forge',
    name: 'Forge & Smithy',
    shortName: 'Forge',
    role: 'building',
    accentHex: '#E06C75',
    description: 'Smelting & gear workshop: blast furnaces, anvil, smithing table, grindstone & chests.',
    surfaceOffsetY: 0,
    sizeLabel: '13×11×11',
  },
  {
    id: 'portal_shrine',
    name: 'Nether Portal',
    shortName: 'Portal',
    role: 'accent',
    accentHex: '#A76BF2',
    description: 'Lightable obsidian portal frame with ender chest, prep chest & soul lanterns.',
    surfaceOffsetY: 0,
    sizeLabel: '11×13×7',
  },
  {
    id: 'storage_vault',
    name: 'Storage Vault',
    shortName: 'Storage',
    role: 'building',
    accentHex: '#D1A054',
    description: 'Open vault hall with 24 chests & barrels, ender chest, anvil, loom & cartography.',
    surfaceOffsetY: 0,
    sizeLabel: '13×10×11',
  },
  {
    id: 'wall_segment',
    name: 'Castle Wall',
    shortName: 'Wall',
    role: 'wall',
    accentHex: '#94A3B3',
    description: 'Crenellated defensive wall section with upper walkway and lanterns.',
    surfaceOffsetY: 0,
    sizeLabel: '13×8×5',
  },
  {
    id: 'arch_bridge',
    name: 'Arch Bridge',
    shortName: 'Bridge',
    role: 'wall',
    accentHex: '#8E9EAD',
    description: 'Arched stone bridge with timber deck and glowing corner lantern posts.',
    surfaceOffsetY: 0,
    sizeLabel: '13×6×7',
  },
  {
    id: 'fountain',
    name: 'Fountain',
    shortName: 'Fountain',
    role: 'accent',
    accentHex: '#4AC4D6',
    description: 'Quartz courtyard fountain with real glowing water pool and lantern spire.',
    surfaceOffsetY: 0,
    sizeLabel: '9×6×9',
  },
  {
    id: 'pine_tree',
    name: 'Pine Tree',
    shortName: 'Tree',
    role: 'foliage',
    accentHex: '#3FB984',
    description: 'Layered spruce conifer tree to frame paths, courtyards, and bases.',
    surfaceOffsetY: 0,
    sizeLabel: '7×13×7',
  },
];

export const PREFAB_BY_ID: Record<PrefabId, PrefabDefinition> = Object.fromEntries(
  PREFAB_LIBRARY.map((p) => [p.id, p])
) as Record<PrefabId, PrefabDefinition>;

class VoxelBuilder {
  readonly sizeX: number;
  readonly sizeY: number;
  readonly sizeZ: number;
  readonly cells: Int32Array;
  readonly palette: string[] = [];
  private readonly paletteMap = new Map<string, number>();

  constructor(sizeX: number, sizeY: number, sizeZ: number) {
    this.sizeX = sizeX;
    this.sizeY = sizeY;
    this.sizeZ = sizeZ;
    this.cells = new Int32Array(sizeX * sizeY * sizeZ);
    this.cells.fill(-1);
  }

  private getIdx(blockId: string): number {
    const existing = this.paletteMap.get(blockId);
    if (existing !== undefined) return existing;
    const idx = this.palette.length;
    this.palette.push(blockId);
    this.paletteMap.set(blockId, idx);
    return idx;
  }

  set(x: number, y: number, z: number, blockId: string | null) {
    const ix = Math.round(x);
    const iy = Math.round(y);
    const iz = Math.round(z);
    if (ix < 0 || ix >= this.sizeX || iy < 0 || iy >= this.sizeY || iz < 0 || iz >= this.sizeZ) {
      return;
    }
    const pos = gridIndex(ix, iy, iz, this.sizeY, this.sizeZ);
    this.cells[pos] = blockId === null ? -1 : this.getIdx(blockId);
  }

  fill(x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, blockId: string | null) {
    const minX = Math.max(0, Math.min(x1, x2));
    const maxX = Math.min(this.sizeX - 1, Math.max(x1, x2));
    const minY = Math.max(0, Math.min(y1, y2));
    const maxY = Math.min(this.sizeY - 1, Math.max(y1, y2));
    const minZ = Math.max(0, Math.min(z1, z2));
    const maxZ = Math.min(this.sizeZ - 1, Math.max(z1, z2));
    const val = blockId === null ? -1 : this.getIdx(blockId);
    for (let x = minX; x <= maxX; x++) {
      for (let y = minY; y <= maxY; y++) {
        for (let z = minZ; z <= maxZ; z++) {
          this.cells[gridIndex(x, y, z, this.sizeY, this.sizeZ)] = val;
        }
      }
    }
  }

  hollowBox(x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, blockId: string) {
    this.fill(x1, y1, z1, x2, y2, z2, blockId);
    if (x2 - x1 >= 2 && y2 - y1 >= 2 && z2 - z1 >= 2) {
      this.fill(x1 + 1, y1 + 1, z1 + 1, x2 - 1, y2 - 1, z2 - 1, null);
    }
  }

  toVoxelGrid(): VoxelGrid {
    const counts: Record<string, number> = {};
    let blockCount = 0;
    for (let i = 0; i < this.cells.length; i++) {
      const pIdx = this.cells[i];
      if (pIdx < 0) continue;
      const id = this.palette[pIdx];
      counts[id] = (counts[id] ?? 0) + 1;
      blockCount++;
    }
    const bpCells: (string | null)[] = new Array(this.sizeX * this.sizeY).fill(null);
    for (let y = 0; y < this.sizeY; y++) {
      const bpRow = this.sizeY - 1 - y;
      for (let x = 0; x < this.sizeX; x++) {
        for (let z = this.sizeZ - 1; z >= 0; z--) {
          const pIdx = this.cells[gridIndex(x, y, z, this.sizeY, this.sizeZ)];
          if (pIdx >= 0) {
            bpCells[bpRow * this.sizeX + x] = this.palette[pIdx] ?? null;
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
      blueprint: { width: this.sizeX, height: this.sizeY, cells: bpCells },
    };
  }
}

function insideFlatTopHex(dx: number, dz: number, radius: number): boolean {
  const ax = Math.abs(dx);
  const az = Math.abs(dz);
  const h = radius * 0.8660254;
  return az <= h && ax + az * 0.57735027 <= radius;
}

function buildHexBase(): VoxelGrid {
  const b = new VoxelBuilder(48, 6, 42);
  const cx = 23.5;
  const cz = 20.5;

  for (let x = 0; x < b.sizeX; x++) {
    for (let z = 0; z < b.sizeZ; z++) {
      const dx = x - cx;
      const dz = z - cz;

      // Tapered floating cliff underside
      if (insideFlatTopHex(dx, dz, 16)) {
        b.set(x, 0, z, 'minecraft:deepslate');
      }
      if (insideFlatTopHex(dx, dz, 19)) {
        b.set(x, 1, z, 'minecraft:deepslate_bricks');
      }
      if (insideFlatTopHex(dx, dz, 21.5)) {
        b.set(x, 2, z, 'minecraft:stone_bricks');
      }
      if (insideFlatTopHex(dx, dz, 23)) {
        b.set(x, 3, z, 'minecraft:stone_bricks');
        b.set(x, 4, z, 'minecraft:grass_block');
      }

      // Outer stone rim & real lit water canal ring
      const inOuter = insideFlatTopHex(dx, dz, 23);
      const inInnerRim = insideFlatTopHex(dx, dz, 21.2);
      const inCanalOuter = insideFlatTopHex(dx, dz, 19.6);
      const inCanalInner = insideFlatTopHex(dx, dz, 17.6);
      const inCoreRim = insideFlatTopHex(dx, dz, 16.4);
      const inCoreGrass = insideFlatTopHex(dx, dz, 15.2);

      if (inOuter && !inInnerRim) {
        b.set(x, 4, z, 'minecraft:polished_andesite');
        b.set(x, 5, z, (x + z) % 6 === 0 ? 'minecraft:lantern' : 'minecraft:stone_bricks');
      } else if (inCanalOuter && !inCanalInner) {
        // Real Bedrock water channel over glowing sea_lantern floor so mobs never spawn in the dark
        b.set(x, 3, z, (x + z) % 4 === 0 ? 'minecraft:sea_lantern' : 'minecraft:prismarine');
        b.set(x, 4, z, 'minecraft:water');
      } else if (inCoreRim && !inCoreGrass) {
        b.set(x, 4, z, (x + z) % 7 === 0 ? 'minecraft:sea_lantern' : 'minecraft:polished_andesite');
      }
    }
  }

  // Four cardinal stone walkway bridges over the canal ring with entry lanterns
  b.fill(22, 4, 2, 25, 4, 6, 'minecraft:polished_andesite');
  b.fill(22, 4, 35, 25, 4, 39, 'minecraft:polished_andesite');
  b.fill(2, 4, 19, 6, 4, 22, 'minecraft:polished_andesite');
  b.fill(41, 4, 19, 45, 4, 22, 'minecraft:polished_andesite');
  for (const [lx, lz] of [
    [22, 2],
    [25, 2],
    [22, 39],
    [25, 39],
    [2, 19],
    [2, 22],
    [45, 19],
    [45, 22],
  ]) {
    b.set(lx, 5, lz, 'minecraft:lantern');
  }

  // Central cross walkways to connect all survival zones clearly
  b.fill(23, 4, 7, 24, 4, 34, 'minecraft:stone_bricks');
  b.fill(7, 4, 20, 40, 4, 21, 'minecraft:stone_bricks');

  // Corner survival utility crates (hay bales, composters, barrels) right along outer rim
  b.set(16, 5, 5, 'minecraft:hay_block');
  b.set(17, 5, 5, 'minecraft:composter');
  b.set(30, 5, 5, 'minecraft:hay_block');
  b.set(31, 5, 5, 'minecraft:barrel');
  b.set(16, 5, 36, 'minecraft:barrel');
  b.set(31, 5, 36, 'minecraft:campfire');

  return b.toVoxelGrid();
}

function buildWatchtower(): VoxelGrid {
  const b = new VoxelBuilder(9, 20, 9);

  // Heavy foundation plinth
  b.fill(0, 0, 0, 8, 1, 8, 'minecraft:deepslate_bricks');

  // Hollow main stone shaft (walkable interior Y=2..13)
  b.hollowBox(1, 2, 1, 7, 13, 7, 'minecraft:stone_bricks');
  b.fill(2, 1, 2, 6, 1, 6, 'minecraft:spruce_planks');

  // Reinforced corner pillars
  for (const [px, pz] of [
    [1, 1],
    [7, 1],
    [1, 7],
    [7, 7],
  ]) {
    b.fill(px, 2, pz, px, 14, pz, 'minecraft:deepslate_bricks');
  }

  // Real OPEN walkable doorway facing +Z (front)
  b.fill(4, 2, 7, 4, 4, 7, null);
  b.fill(3, 5, 7, 5, 5, 7, 'minecraft:polished_andesite');
  b.set(3, 4, 8, 'minecraft:lantern');
  b.set(5, 4, 8, 'minecraft:lantern');
  // Entry step up to Y=2 floor
  b.fill(3, 1, 8, 5, 1, 8, 'minecraft:polished_andesite');

  // Ground-floor guard supply station
  b.set(2, 2, 2, 'minecraft:crafting_table');
  b.set(3, 2, 2, 'minecraft:chest');
  b.set(5, 2, 2, 'minecraft:barrel');
  b.set(6, 2, 2, 'minecraft:furnace');
  b.set(4, 5, 4, 'minecraft:lantern');

  // Spiral walkable interior step blocks climbing from Y=2 to Y=15 lookout deck
  const spiral: [number, number, number][] = [
    [2, 2, 5], [2, 3, 4], [2, 4, 3], [3, 5, 2],
    [4, 6, 2], [5, 7, 2], [6, 8, 3], [6, 9, 4],
    [6, 10, 5], [5, 11, 6], [4, 12, 6], [3, 13, 6],
    [2, 14, 5],
  ];
  for (const [sx, sy, sz] of spiral) {
    b.set(sx, sy, sz, 'minecraft:spruce_planks');
  }

  // Arrow-slit windows & warm interior lighting
  for (const wy of [7, 10]) {
    b.set(4, wy, 1, 'minecraft:glass');
    b.set(4, wy, 7, 'minecraft:glass');
    b.set(1, wy, 4, 'minecraft:glass');
    b.set(7, wy, 4, 'minecraft:glass');
    b.set(4, wy, 4, 'minecraft:lantern');
  }

  // Flared upper observation deck with open stairwell hatchway at (2, 14, 4..5)
  b.fill(0, 14, 0, 8, 14, 8, 'minecraft:polished_andesite');
  b.fill(1, 15, 1, 7, 15, 7, 'minecraft:spruce_planks');
  b.fill(2, 14, 4, 3, 15, 5, null);
  // Lookout supply chest & barrel on open perimeter deck clear of roof spire
  b.set(1, 16, 1, 'minecraft:chest');
  b.set(7, 16, 1, 'minecraft:barrel');

  // Corner battlements & crenellations
  for (let i = 0; i <= 8; i++) {
    const merlon = i % 2 === 0;
    const h = merlon ? 16 : 15;
    b.fill(i, 15, 0, i, h, 0, 'minecraft:stone_bricks');
    b.fill(i, 15, 8, i, h, 8, 'minecraft:stone_bricks');
    b.fill(0, 15, i, 0, h, i, 'minecraft:stone_bricks');
    b.fill(8, 15, i, 8, h, i, 'minecraft:stone_bricks');
  }

  // Inner beacon roof spire
  b.fill(2, 16, 2, 6, 16, 6, 'minecraft:spruce_planks');
  b.fill(3, 17, 3, 5, 17, 5, 'minecraft:deepslate_tiles');
  b.set(4, 18, 4, 'minecraft:ochre_froglight');
  b.set(4, 19, 4, 'minecraft:iron_bars');

  // Corner lanterns on deck
  b.set(0, 17, 0, 'minecraft:lantern');
  b.set(8, 17, 0, 'minecraft:lantern');
  b.set(0, 17, 8, 'minecraft:lantern');
  b.set(8, 17, 8, 'minecraft:lantern');

  return b.toVoxelGrid();
}

function buildHouse(): VoxelGrid {
  const b = new VoxelBuilder(13, 11, 11);

  // Stone foundation & warm plank floor
  b.fill(1, 0, 1, 11, 0, 9, 'minecraft:cobblestone');
  b.fill(2, 0, 2, 10, 0, 8, 'minecraft:oak_planks');
  // Red carpet center runner
  b.fill(5, 0, 3, 7, 0, 8, 'minecraft:red_wool');

  // Hollow oak plank walls (open walkable interior Y=1..4)
  b.hollowBox(1, 1, 1, 11, 5, 9, 'minecraft:oak_planks');
  // Clear ceiling gap for airy interior under pitched roof
  b.fill(2, 4, 2, 10, 4, 8, null);

  // Corner spruce log beams
  for (const [lx, lz] of [
    [1, 1],
    [11, 1],
    [1, 9],
    [11, 9],
  ]) {
    b.fill(lx, 1, lz, lx, 5, lz, 'minecraft:spruce_log');
  }

  // Real OPEN walkable doorway facing +Z (+ porch deck & lanterns)
  b.fill(6, 1, 9, 6, 3, 9, null);
  b.set(6, 3, 9, 'minecraft:spruce_planks');
  b.set(5, 3, 10, 'minecraft:lantern');
  b.set(7, 3, 10, 'minecraft:lantern');
  b.fill(5, 0, 10, 7, 0, 10, 'minecraft:stone_bricks');

  // Furnished survival bedroom & starter crafting nook inside!
  // Sleeping alcove (back-left: red & white wool base ready for player's bed)
  b.set(2, 1, 2, 'minecraft:white_wool');
  b.set(3, 1, 2, 'minecraft:red_wool');
  b.set(2, 1, 3, 'minecraft:chest');
  b.set(2, 1, 4, 'minecraft:barrel');
  b.set(2, 2, 4, 'minecraft:lantern');

  // Study/library corner (back-right)
  b.fill(8, 1, 2, 10, 2, 2, 'minecraft:bookshelf');
  b.set(10, 1, 3, 'minecraft:lectern');

  // Kitchen & crafting station (right wall)
  b.set(10, 1, 5, 'minecraft:crafting_table');
  b.set(10, 1, 6, 'minecraft:furnace');
  b.set(10, 1, 7, 'minecraft:smoker');
  b.set(10, 1, 8, 'minecraft:chest');

  // Windows on front, back, and sides
  b.fill(3, 2, 9, 4, 3, 9, 'minecraft:glass');
  b.fill(8, 2, 9, 9, 3, 9, 'minecraft:glass');
  b.fill(3, 2, 1, 4, 3, 1, 'minecraft:glass');
  b.fill(8, 2, 1, 9, 3, 1, 'minecraft:glass');
  b.fill(1, 2, 4, 1, 3, 6, 'minecraft:glass');
  b.fill(11, 2, 4, 11, 3, 6, 'minecraft:glass');

  // Hanging ceiling warm lanterns
  b.set(4, 4, 5, 'minecraft:lantern');
  b.set(8, 4, 5, 'minecraft:lantern');

  // Pitched gabled roof with overhang
  for (let step = 0; step <= 4; step++) {
    const y = 5 + step;
    const zMin = step;
    const zMax = 10 - step;
    b.fill(0, y, zMin, 12, y, zMin, step % 2 === 0 ? 'minecraft:spruce_planks' : 'minecraft:deepslate_tiles');
    b.fill(0, y, zMax, 12, y, zMax, step % 2 === 0 ? 'minecraft:spruce_planks' : 'minecraft:deepslate_tiles');
    if (zMin + 1 <= zMax - 1) {
      b.fill(1, y, zMin + 1, 1, y, zMax - 1, 'minecraft:oak_planks');
      b.fill(11, y, zMin + 1, 11, y, zMax - 1, 'minecraft:oak_planks');
    }
  }
  b.fill(0, 9, 5, 12, 9, 5, 'minecraft:deepslate_tiles');

  // Brick chimney
  b.fill(9, 5, 2, 10, 10, 3, 'minecraft:brick_block');
  b.set(9, 10, 2, 'minecraft:cobblestone');

  return b.toVoxelGrid();
}

function buildEnchantTower(): VoxelGrid {
  const b = new VoxelBuilder(11, 22, 11);

  // Obsidian stepped dais
  b.fill(1, 0, 1, 9, 0, 9, 'minecraft:obsidian');
  b.fill(2, 1, 2, 8, 1, 8, 'minecraft:deepslate_bricks');

  // Lower brewing & alchemy chamber (walkable Y=2..6)
  b.hollowBox(2, 2, 2, 8, 7, 8, 'minecraft:deepslate_bricks');
  for (const [px, pz] of [
    [2, 2],
    [8, 2],
    [2, 8],
    [8, 8],
  ]) {
    b.fill(px, 2, pz, px, 13, pz, 'minecraft:obsidian');
  }

  // Real OPEN doorway facing +Z (+ entry step)
  b.fill(5, 2, 8, 5, 4, 8, null);
  b.fill(4, 1, 9, 6, 1, 9, 'minecraft:polished_andesite');
  b.set(4, 3, 9, 'minecraft:soul_lantern');
  b.set(6, 3, 9, 'minecraft:soul_lantern');

  // Lower alchemy gear
  b.set(3, 2, 3, 'minecraft:brewing_stand');
  b.set(4, 2, 3, 'minecraft:cauldron');
  b.set(6, 2, 3, 'minecraft:ender_chest');
  b.set(7, 2, 3, 'minecraft:chest');
  b.set(7, 2, 4, 'minecraft:crafting_table');
  b.set(5, 6, 5, 'minecraft:soul_lantern');

  // Upper level-30 enchanting library floor (with open stairwell corner at x=3, z=6..7)
  b.hollowBox(2, 8, 2, 8, 13, 8, 'minecraft:purpur_block');
  b.fill(3, 7, 3, 7, 7, 7, 'minecraft:deepslate_tiles');
  b.fill(3, 7, 6, 3, 8, 7, null);
  // Stepping stairs climbing cleanly from lower chamber (Y=2) up to enchanting deck (Y=8)
  b.set(3, 2, 7, 'minecraft:purpur_block');
  b.set(3, 3, 6, 'minecraft:purpur_block');
  b.set(3, 4, 5, 'minecraft:purpur_block');
  b.set(3, 5, 4, 'minecraft:purpur_block');
  b.set(3, 6, 5, 'minecraft:purpur_block');
  b.set(3, 7, 6, 'minecraft:purpur_block');

  // FULL Level-30 Enchanting Table surrounded by 15 Bookshelves (1-block air gap!)
  b.set(5, 8, 5, 'minecraft:enchanting_table');
  const shelfCoords: [number, number][] = [
    [3, 3], [4, 3], [5, 3], [6, 3], [7, 3],
    [3, 4], [7, 4],
    [3, 5], [7, 5],
    [7, 6],
    [5, 7], [6, 7], [7, 7],
  ];
  for (const [bx, bz] of shelfCoords) {
    b.set(bx, 8, bz, 'minecraft:bookshelf');
    if (bx === 3 || bx === 7 || bz === 3) {
      b.set(bx, 9, bz, 'minecraft:bookshelf');
    }
  }
  b.set(5, 12, 5, 'minecraft:soul_lantern');

  for (const wy of [4, 5, 10, 11]) {
    b.set(5, wy, 2, 'minecraft:sea_lantern');
    b.set(5, wy, 8, 'minecraft:sea_lantern');
    b.set(2, wy, 5, 'minecraft:sea_lantern');
    b.set(8, wy, 5, 'minecraft:sea_lantern');
  }

  // Flared rune balcony
  b.fill(1, 14, 1, 9, 14, 9, 'minecraft:obsidian');
  b.set(1, 15, 1, 'minecraft:amethyst_block');
  b.set(9, 15, 1, 'minecraft:amethyst_block');
  b.set(1, 15, 9, 'minecraft:amethyst_block');
  b.set(9, 15, 9, 'minecraft:amethyst_block');

  // Pointed wizard roof crowned with real Beacon + End Rod
  b.fill(1, 15, 1, 9, 15, 9, 'minecraft:amethyst_block');
  b.fill(2, 16, 2, 8, 16, 8, 'minecraft:purple_concrete');
  b.fill(3, 17, 3, 7, 17, 7, 'minecraft:amethyst_block');
  b.fill(4, 18, 4, 6, 18, 6, 'minecraft:purple_concrete');
  b.fill(4, 19, 4, 6, 19, 6, 'minecraft:obsidian');
  b.set(5, 20, 5, 'minecraft:beacon');
  b.set(5, 21, 5, 'minecraft:end_rod');

  return b.toVoxelGrid();
}

function buildForge(): VoxelGrid {
  const b = new VoxelBuilder(13, 11, 11);

  // Heavy blackstone/deepslate base
  b.fill(0, 0, 0, 12, 0, 10, 'minecraft:deepslate_bricks');

  // Hollow stone workshop body (wide walkable interior!)
  b.hollowBox(1, 1, 1, 11, 5, 8, 'minecraft:stone_bricks');

  // Open front workshop bay (+Z side)
  b.fill(3, 1, 8, 9, 3, 8, null);
  b.fill(4, 1, 2, 8, 1, 3, 'minecraft:magma');
  b.fill(4, 2, 3, 8, 2, 3, 'minecraft:iron_bars');
  b.set(2, 3, 9, 'minecraft:lantern');
  b.set(10, 3, 9, 'minecraft:lantern');

  // Complete MCPE survival smithing & smelting line inside!
  b.set(2, 1, 2, 'minecraft:blast_furnace');
  b.set(3, 1, 2, 'minecraft:blast_furnace');
  b.set(9, 1, 2, 'minecraft:furnace');
  b.set(10, 1, 2, 'minecraft:furnace');
  b.set(2, 1, 4, 'minecraft:anvil');
  b.set(2, 1, 5, 'minecraft:smithing_table');
  b.set(2, 1, 6, 'minecraft:grindstone');
  b.set(10, 1, 4, 'minecraft:cauldron');
  b.set(10, 1, 5, 'minecraft:crafting_table');
  b.set(10, 1, 6, 'minecraft:chest');
  b.set(10, 1, 7, 'minecraft:barrel');
  b.set(6, 4, 5, 'minecraft:lantern');

  // Stepped dark roof with overhang
  for (let s = 0; s <= 3; s++) {
    const y = 5 + s;
    b.fill(0, y, s, 12, y, 9 - s, 'minecraft:deepslate_tiles');
  }

  // Twin industrial smelter chimneys
  b.fill(2, 6, 1, 4, 10, 3, 'minecraft:brick_block');
  b.set(3, 10, 2, 'minecraft:coal_block');
  b.fill(8, 6, 1, 10, 9, 3, 'minecraft:cobblestone');
  b.set(9, 9, 2, 'minecraft:magma');

  return b.toVoxelGrid();
}

function buildPortalShrine(): VoxelGrid {
  const b = new VoxelBuilder(11, 13, 7);

  // Stepped blackstone dais
  b.fill(0, 0, 0, 10, 0, 6, 'minecraft:polished_blackstone');
  b.fill(1, 1, 1, 9, 1, 5, 'minecraft:blackstone');

  // True LIGHTABLE hollow Obsidian Nether Portal frame (walk up & light with flint and steel!)
  b.fill(2, 2, 3, 8, 10, 3, 'minecraft:obsidian');
  b.fill(3, 3, 3, 7, 9, 3, null);

  // Crying obsidian corner inlays & gold crown
  b.set(2, 2, 3, 'minecraft:crying_obsidian');
  b.set(8, 2, 3, 'minecraft:crying_obsidian');
  b.set(2, 10, 3, 'minecraft:crying_obsidian');
  b.set(8, 10, 3, 'minecraft:crying_obsidian');
  b.fill(4, 11, 3, 6, 11, 3, 'minecraft:gold_block');
  b.set(5, 12, 3, 'minecraft:shroomlight');

  // Survival Nether prep chests + ender chest + soul lantern braziers
  b.set(1, 2, 2, 'minecraft:ender_chest');
  b.set(9, 2, 2, 'minecraft:chest');
  b.set(9, 2, 1, 'minecraft:crafting_table');
  for (const bx of [1, 9]) {
    b.fill(bx, 2, 5, bx, 3, 5, 'minecraft:polished_blackstone');
    b.set(bx, 4, 5, 'minecraft:soul_lantern');
  }

  return b.toVoxelGrid();
}

function buildStorageVault(): VoxelGrid {
  const b = new VoxelBuilder(13, 10, 11);

  b.fill(0, 0, 0, 12, 0, 10, 'minecraft:deepslate_bricks');
  b.fill(2, 0, 2, 10, 0, 8, 'minecraft:spruce_planks');
  b.hollowBox(1, 1, 1, 11, 5, 9, 'minecraft:spruce_planks');

  // Stone corner reinforcements
  for (const [px, pz] of [
    [1, 1],
    [11, 1],
    [1, 9],
    [11, 9],
  ]) {
    b.fill(px, 1, pz, px, 6, pz, 'minecraft:polished_andesite');
  }

  // Grand OPEN 3×3 walkable vault entrance with gold crest
  b.fill(5, 1, 9, 7, 3, 9, null);
  b.fill(5, 4, 9, 7, 4, 9, 'minecraft:gold_block');
  b.set(4, 3, 10, 'minecraft:lantern');
  b.set(8, 3, 10, 'minecraft:lantern');

  // Double-row Survival Chest & Barrel Hall (16 storage containers + central aisle!)
  for (let z = 2; z <= 7; z++) {
    b.set(2, 1, z, z % 2 === 0 ? 'minecraft:chest' : 'minecraft:barrel');
    b.set(2, 2, z, z % 2 === 0 ? 'minecraft:barrel' : 'minecraft:chest');
    b.set(10, 1, z, z % 2 === 0 ? 'minecraft:chest' : 'minecraft:barrel');
    b.set(10, 2, z, z % 2 === 0 ? 'minecraft:barrel' : 'minecraft:chest');
  }
  // Back wall master station: Ender Chest, Crafting Table, Cartography Table, Anvil
  b.set(5, 1, 2, 'minecraft:ender_chest');
  b.set(6, 1, 2, 'minecraft:crafting_table');
  b.set(7, 1, 2, 'minecraft:cartography_table');
  b.set(4, 1, 2, 'minecraft:anvil');
  b.set(8, 1, 2, 'minecraft:loom');

  // Bright interior ceiling lanterns
  b.set(4, 4, 5, 'minecraft:lantern');
  b.set(8, 4, 5, 'minecraft:lantern');
  b.set(6, 4, 3, 'minecraft:lantern');

  // Side windows
  b.fill(1, 3, 3, 1, 4, 7, 'minecraft:glass');
  b.fill(11, 3, 3, 11, 4, 7, 'minecraft:glass');

  // Copper-trimmed vaulted roof
  for (let s = 0; s <= 3; s++) {
    const y = 6 + s;
    const xPad = s;
    const zPad = s;
    b.fill(xPad, y, zPad, 12 - xPad, y, 10 - zPad, s % 2 === 0 ? 'minecraft:copper_block' : 'minecraft:spruce_planks');
  }
  b.fill(4, 9, 4, 8, 9, 6, 'minecraft:gold_block');

  return b.toVoxelGrid();
}

function buildWallSegment(): VoxelGrid {
  const b = new VoxelBuilder(13, 8, 5);
  b.fill(0, 0, 0, 12, 1, 4, 'minecraft:deepslate_bricks');
  b.fill(0, 2, 1, 12, 5, 3, 'minecraft:stone_bricks');
  b.fill(0, 5, 1, 12, 5, 3, 'minecraft:polished_andesite');

  // Front & back battlements with lantern lighting along the patrol walkway
  for (let x = 0; x < 13; x++) {
    const h = x % 2 === 0 ? 7 : 6;
    b.fill(x, 6, 0, x, h, 0, 'minecraft:stone_bricks');
    b.fill(x, 6, 4, x, 6, 4, 'minecraft:stone_bricks');
  }
  b.set(2, 7, 2, 'minecraft:lantern');
  b.set(6, 7, 2, 'minecraft:lantern');
  b.set(10, 7, 2, 'minecraft:lantern');
  return b.toVoxelGrid();
}

function buildArchBridge(): VoxelGrid {
  const b = new VoxelBuilder(13, 6, 7);
  for (let x = 0; x < 13; x++) {
    const distFromCenter = Math.abs(x - 6);
    const archH = Math.round(2.5 - (distFromCenter * distFromCenter) / 16);
    b.fill(x, Math.max(0, archH - 1), 0, x, archH, 6, 'minecraft:stone_bricks');
    b.fill(x, archH + 1, 1, x, archH + 1, 5, 'minecraft:spruce_planks');
    b.set(x, archH + 2, 0, 'minecraft:polished_andesite');
    b.set(x, archH + 2, 6, 'minecraft:polished_andesite');
  }
  // Corner lantern posts
  for (const [lx, lz] of [
    [0, 0],
    [12, 0],
    [0, 6],
    [12, 6],
  ]) {
    b.set(lx, 2, lz, 'minecraft:stone_bricks');
    b.set(lx, 3, lz, 'minecraft:lantern');
  }
  return b.toVoxelGrid();
}

function buildFountain(): VoxelGrid {
  const b = new VoxelBuilder(9, 6, 9);
  b.fill(0, 0, 0, 8, 0, 8, 'minecraft:quartz_block');
  // Real shimmering Bedrock water pool over sea_lantern under-lighting
  b.fill(1, 0, 1, 7, 0, 7, 'minecraft:sea_lantern');
  b.fill(1, 1, 1, 7, 1, 7, 'minecraft:water');
  for (let i = 0; i <= 8; i++) {
    b.set(i, 1, 0, 'minecraft:smooth_quartz');
    b.set(i, 1, 8, 'minecraft:smooth_quartz');
    b.set(0, 1, i, 'minecraft:smooth_quartz');
    b.set(8, 1, i, 'minecraft:smooth_quartz');
  }
  // Remove outer corners for rounded octagonal look
  for (const [cx, cz] of [
    [0, 0],
    [8, 0],
    [0, 8],
    [8, 8],
  ]) {
    b.set(cx, 0, cz, null);
    b.set(cx, 1, cz, null);
  }
  // Center spire jet
  b.fill(4, 1, 4, 4, 4, 4, 'minecraft:prismarine');
  b.set(4, 5, 4, 'minecraft:sea_lantern');
  b.set(3, 3, 4, 'minecraft:water');
  b.set(5, 3, 4, 'minecraft:water');
  b.set(4, 3, 3, 'minecraft:water');
  b.set(4, 3, 5, 'minecraft:water');
  return b.toVoxelGrid();
}

function buildPineTree(): VoxelGrid {
  const b = new VoxelBuilder(7, 13, 7);
  b.fill(3, 0, 3, 3, 5, 3, 'minecraft:spruce_log');
  // Layered conifer rings
  const layers: { y: number; r: number; block: string }[] = [
    { y: 3, r: 3, block: 'minecraft:green_concrete' },
    { y: 4, r: 2, block: 'minecraft:moss_block' },
    { y: 5, r: 3, block: 'minecraft:green_concrete' },
    { y: 6, r: 2, block: 'minecraft:moss_block' },
    { y: 7, r: 2, block: 'minecraft:green_concrete' },
    { y: 8, r: 1, block: 'minecraft:moss_block' },
    { y: 9, r: 2, block: 'minecraft:green_concrete' },
    { y: 10, r: 1, block: 'minecraft:moss_block' },
    { y: 11, r: 1, block: 'minecraft:green_concrete' },
    { y: 12, r: 0, block: 'minecraft:moss_block' },
  ];
  for (const l of layers) {
    for (let dx = -l.r; dx <= l.r; dx++) {
      for (let dz = -l.r; dz <= l.r; dz++) {
        if (Math.abs(dx) + Math.abs(dz) <= l.r + (l.r >= 2 ? 1 : 0)) {
          b.set(3 + dx, l.y, 3 + dz, l.block);
        }
      }
    }
  }
  return b.toVoxelGrid();
}

export function applyMaterialTheme(grid: VoxelGrid, themeId: MaterialThemeId): VoxelGrid {
  if (themeId === 'default') return grid;
  const theme = MATERIAL_THEMES.find((t) => t.id === themeId);
  if (!theme) return grid;

  const map = theme.replacements;
  const newPalette: string[] = [];
  const pIndexMap = new Map<string, number>();
  const remap = grid.palette.map((id) => {
    const nextId = map[id] ?? id;
    const existing = pIndexMap.get(nextId);
    if (existing !== undefined) return existing;
    const idx = newPalette.length;
    newPalette.push(nextId);
    pIndexMap.set(nextId, idx);
    return idx;
  });

  const cells = new Int32Array(grid.cells.length);
  const counts: Record<string, number> = {};
  let blockCount = 0;
  for (let i = 0; i < grid.cells.length; i++) {
    const src = grid.cells[i];
    if (src < 0) {
      cells[i] = -1;
      continue;
    }
    const dst = remap[src];
    cells[i] = dst;
    const blockId = newPalette[dst];
    counts[blockId] = (counts[blockId] ?? 0) + 1;
    blockCount++;
  }

  return {
    ...grid,
    cells,
    palette: newPalette,
    blockCount,
    counts,
    blueprint: {
      ...grid.blueprint,
      cells: grid.blueprint.cells.map((id) => (id ? (map[id] ?? id) : null)),
    },
  };
}

export function generatePrefabGrid(
  id: PrefabId,
  themeId: MaterialThemeId = 'default'
): VoxelGrid {
  let raw: VoxelGrid;
  switch (id) {
    case 'hex_base':
      raw = buildHexBase();
      break;
    case 'watchtower':
      raw = buildWatchtower();
      break;
    case 'house':
      raw = buildHouse();
      break;
    case 'enchant_tower':
      raw = buildEnchantTower();
      break;
    case 'forge':
      raw = buildForge();
      break;
    case 'portal_shrine':
      raw = buildPortalShrine();
      break;
    case 'storage_vault':
      raw = buildStorageVault();
      break;
    case 'wall_segment':
      raw = buildWallSegment();
      break;
    case 'arch_bridge':
      raw = buildArchBridge();
      break;
    case 'fountain':
      raw = buildFountain();
      break;
    case 'pine_tree':
      raw = buildPineTree();
      break;
  }
  return applyMaterialTheme(raw, themeId);
}
