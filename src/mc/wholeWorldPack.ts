import JSZip from 'jszip';
import { getCompatProfile, type GameCompatMode } from './compat';
import {
  buildAutoDungeon,
  createDefaultLootTableResolver,
  generateDifficultyLootTables,
  type DungeonLootTier,
} from './autoDungeon';
import {
  buildGrandPyramid,
  buildRangerCabin,
  buildTree,
  buildWatchtowerCamp,
  buildWellDungeon,
  createRng,
  DIFFICULTY_PROFILES,
  WORLD_TEMPLATE_BY_ID,
  WORLD_TEMPLATES,
  WorldBuilder,
  type WorldDifficulty,
  type WorldTemplateId,
} from './customWorlds';
import { sanitizeSlug } from './mcfunction';
import { createManifest } from './mcpack';
import { encodeMcStructure, type BlockLootTableResolver } from './nbt';
import { fbm2D } from './terrainEngine';
import type { VoxelGrid } from './voxelizer';

export type WorldRarity = 'abundant' | 'balanced' | 'rare';

export interface WholeWorldOptions {
  templateId: WorldTemplateId;
  difficulty: WorldDifficulty;
  seed: number;
  /** When true, spawns all 6 biome landmark families across matching vanilla biomes infinitely. */
  allBiomes: boolean;
  rarity: WorldRarity;
  includeTrees: boolean;
  includeStructures: boolean;
  includeDungeons: boolean;
  includeSkyIslands: boolean;
  includeLoot: boolean;
}

export interface WorldGenFeatureInfo {
  id: string;
  label: string;
  category: 'structure' | 'dungeon' | 'sky_island' | 'grove';
  structureName: string;
  biomeTags: string[];
  placementPass: 'surface_pass' | 'after_surface_pass' | 'underground_pass';
  chanceText: string;
  yDescription: string;
}

export interface BuiltWholeWorldPack {
  blob: Blob;
  bytes: Uint8Array;
  filename: string;
  namespace: string;
  setupCommand: string;
  structureCount: number;
  featureCount: number;
  fileList: { path: string; sizeBytes: number }[];
  features: WorldGenFeatureInfo[];
  guideText: string;
}

const RARITY_MULTIPLIER: Record<WorldRarity, number> = {
  abundant: 0.6,
  balanced: 1.0,
  rare: 1.8,
};

function makeEmptySummary(name: string, diff: WorldDifficulty, wb: WorldBuilder) {
  return {
    templateName: name,
    difficulty: diff,
    sizeX: wb.sizeX,
    sizeY: wb.sizeY,
    sizeZ: wb.sizeZ,
    treeCount: 0,
    structureCount: 0,
    dungeonCount: 0,
    waterfallCount: 0,
    chestCount: 0,
    waterLevelY: 0,
    pointsOfInterest: [],
  };
}

function buildFloatingSkyIslandStructure(
  seed: number,
  diff: WorldDifficulty,
  includeLoot: boolean
): WorldBuilder {
  const wb = new WorldBuilder(19, 18, 19);
  const cx = 9;
  const cz = 9;
  const topY = 9;
  for (let z = 1; z < 18; z++) {
    for (let x = 1; x < 18; x++) {
      const dist = Math.hypot((x - cx) / 7.5, (z - cz) / 7.5);
      const warp = fbm2D(x * 0.22, z * 0.22, 2, seed) * 0.25 - 0.12;
      if (dist + warp > 1) continue;
      const taper = Math.max(0, 1 - (dist + warp));
      const botY = Math.max(1, Math.round(topY - taper * 7.5));
      for (let y = botY; y <= topY; y++) {
        if (y === topY) wb.set(x, y, z, dist < 0.35 ? 'minecraft:moss_block' : 'minecraft:grass_block');
        else if (y >= topY - 2) wb.set(x, y, z, 'minecraft:dirt');
        else if (y <= botY + 1) wb.set(x, y, z, 'minecraft:deepslate');
        else wb.set(x, y, z, 'minecraft:stone');
      }
    }
  }
  // Small floating sanctuary shrine
  wb.fillBox(cx - 2, topY + 1, cz - 2, cx + 2, topY + 1, cz + 2, 'minecraft:stone_bricks');
  for (const dx of [-2, 2]) {
    for (const dz of [-2, 2]) {
      wb.fillBox(cx + dx, topY + 2, cz + dz, cx + dx, topY + 5, cz + dz, 'minecraft:polished_deepslate');
    }
  }
  wb.fillBox(cx - 2, topY + 6, cz - 2, cx + 2, topY + 6, cz + 2, 'minecraft:prismarine');
  wb.set(cx, topY + 7, cz, 'minecraft:sea_lantern');
  wb.set(cx, topY + 2, cz, diff === 'hardcore' ? 'minecraft:obsidian' : 'minecraft:enchanting_table');
  if (includeLoot) {
    wb.set(cx + 1, topY + 2, cz - 1, 'minecraft:chest');
    if (diff === 'easy') wb.set(cx - 1, topY + 2, cz - 1, 'minecraft:ender_chest');
  }
  // Decorative edge cherry tree
  buildTree(wb, 4, topY + 1, 5, 'cherry', createRng(seed + 19));
  // Void water cascade hanging down beneath edge
  for (let y = 0; y <= topY; y++) {
    wb.set(cx + 6, y, cz, 'minecraft:water');
  }
  return wb;
}

function buildCustomGroveStructure(
  style: 'autumn' | 'cherry' | 'palm' | 'spruce',
  seed: number
): WorldBuilder {
  const wb = new WorldBuilder(13, 13, 13);
  const rng = createRng(seed);
  // Subtle natural mound patch beneath the grove
  for (let z = 2; z <= 10; z++) {
    for (let x = 2; x <= 10; x++) {
      const d = Math.hypot(x - 6, z - 6);
      if (d > 4.2) continue;
      wb.set(
        x,
        0,
        z,
        style === 'palm' ? 'minecraft:sand' : style === 'autumn' ? 'minecraft:podzol' : 'minecraft:grass_block'
      );
    }
  }
  buildTree(wb, 6, 1, 6, style, rng);
  buildTree(wb, 3, 1, 8, style, rng);
  if (style === 'palm') {
    // Oasis water pool in center
    wb.fillBox(5, 0, 4, 7, 0, 6, 'minecraft:water');
  } else if (style === 'cherry') {
    wb.set(6, 1, 3, 'minecraft:lantern');
  }
  return wb;
}

function buildUndergroundChamberOnly(
  style: 'crypt' | 'arena',
  diff: WorldDifficulty,
  includeLoot: boolean
): WorldBuilder {
  const isArena = style === 'arena';
  const rx = isArena ? 8 : 6;
  const rz = isArena ? 8 : 6;
  const w = rx * 2 + 3;
  const h = isArena ? 9 : 8;
  const d = rz * 2 + 3;
  const wb = new WorldBuilder(w, h, d);
  const cx = Math.floor(w / 2);
  const cz = Math.floor(d / 2);
  const brick = isArena ? 'minecraft:deepslate_bricks' : 'minecraft:deepslate_tiles';
  const floor = isArena ? 'minecraft:polished_blackstone' : 'minecraft:deepslate_bricks';
  const accent = isArena ? 'minecraft:crying_obsidian' : 'minecraft:mossy_stone_bricks';
  const lamp = 'minecraft:soul_lantern';

  wb.fillBox(0, 0, 0, w - 1, h - 1, d - 1, brick);
  wb.fillBox(1, 1, 1, w - 2, h - 2, d - 2, null);
  wb.fillBox(1, 0, 1, w - 2, 0, d - 2, floor);

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const px = cx + sx * (rx - 2);
      const pz = cz + sz * (rz - 2);
      wb.fillBox(px, 1, pz, px, h - 2, pz, accent);
      wb.set(px - sx, 2, pz, 'minecraft:iron_bars');
      wb.set(px, 2, pz - sz, 'minecraft:iron_bars');
      wb.set(px, h - 3, pz - sz, lamp);
    }
  }
  wb.fillBox(cx - 1, 1, cz - 1, cx + 1, 1, cz + 1, accent);
  wb.set(cx, 2, cz, isArena ? 'minecraft:enchanting_table' : 'minecraft:glowstone');
  if (isArena) {
    for (let x = 2; x <= w - 3; x++) {
      wb.set(x, 0, 1, 'minecraft:magma');
      wb.set(x, 0, d - 2, 'minecraft:magma');
    }
  }
  if (includeLoot) {
    wb.set(1, 1, cz, 'minecraft:chest');
    wb.set(w - 2, 1, cz, 'minecraft:chest');
    if (isArena || diff === 'easy') wb.set(cx, 1, 1, 'minecraft:ender_chest');
  }
  return wb;
}

function buildSurfaceWellheadDungeon(diff: WorldDifficulty, includeLoot: boolean): WorldBuilder {
  // Compact 15x18x15 structure: bottom 10 blocks burrow into ground when placed with offset or surface_pass!
  const wb = new WorldBuilder(15, 18, 15);
  // Fill subtle stone earth surround around buried crypt so walls blend naturally
  wb.fillBox(0, 0, 0, 14, 9, 14, 'minecraft:stone');
  buildWellDungeon(wb, 7, 7, 10, diff, includeLoot, 'well');
  return wb;
}

interface ModularPiece {
  id: string;
  label: string;
  category: WorldGenFeatureInfo['category'];
  builder?: () => WorldBuilder;
  gridBuilder?: () => { grid: VoxelGrid; lootResolver?: BlockLootTableResolver };
  lootTier?: DungeonLootTier;
  biomeTags: string[];
  placementPass: WorldGenFeatureInfo['placementPass'];
  baseDenom: number;
  yExpr: string | { distribution: 'uniform'; extent: [number, number] };
  yOffset?: number;
  yDescription: string;
  grounded: boolean;
  unburied: boolean;
  /** Which archetype owns this landmark when allBiomes === false */
  templateIds: WorldTemplateId[];
}

function buildBiomeFilter(tags: string[]): Record<string, unknown> {
  if (tags.length === 1) {
    return { test: 'has_biome_tag', operator: '==', value: tags[0] };
  }
  return {
    any_of: tags.map((t) => ({ test: 'has_biome_tag', operator: '==', value: t })),
  };
}

/**
 * Generates an official Minecraft Bedrock 1.21+ infinite world-generation Behavior Pack (.mcpack).
 * When enabled on a brand-new survival world, custom landmarks, dungeons, floating islands,
 * and biome groves spawn NATURALLY across the entire infinite world chunk by chunk.
 */
export async function buildWholeWorldPack(
  options: WholeWorldOptions,
  compat: GameCompatMode = 'universal'
): Promise<BuiltWholeWorldPack> {
  const profile = getCompatProfile(compat);
  const template = WORLD_TEMPLATE_BY_ID[options.templateId] ?? WORLD_TEMPLATES[0];
  const diff = DIFFICULTY_PROFILES[options.difficulty] ?? DIFFICULTY_PROFILES.easy;
  const rarityMul = RARITY_MULTIPLIER[options.rarity] ?? 1.0;
  const namespace = 'bwg';
  const packTitle = options.allBiomes
    ? `Hexavora Whole World (${diff.label})`
    : `${template.name} World Gen (${diff.label})`;
  const slug = sanitizeSlug(packTitle, 'blocksmith_world');

  // Difficulty-tuned denominators (lower = more frequent)
  const campFactor =
    options.difficulty === 'easy' ? 0.72 : options.difficulty === 'normal' ? 1.0 : options.difficulty === 'hard' ? 1.45 : 1.95;
  const dungeonFactor =
    options.difficulty === 'easy' ? 1.35 : options.difficulty === 'normal' ? 1.0 : options.difficulty === 'hard' ? 0.72 : 0.55;

  const catalog: ModularPiece[] = [
    {
      id: 'watchtower_camp',
      label: 'Starter Watchtower Camp',
      category: 'structure',
      builder: () => {
        const wb = new WorldBuilder(13, 20, 13);
        buildWatchtowerCamp(wb, 6, 6, 2, options.difficulty, options.includeLoot, 'timber');
        return wb;
      },
      biomeTags: ['plains', 'forest', 'meadow'],
      placementPass: 'surface_pass',
      baseDenom: Math.round(42 * campFactor),
      yExpr: 'q.heightmap(v.worldx, v.worldz)',
      yDescription: 'Surface (plains & forests)',
      grounded: true,
      unburied: true,
      templateIds: ['emerald_valley', 'shattered_skies'],
    },
    {
      id: 'ranger_cabin',
      label: 'Ranger Timber Cabin',
      category: 'structure',
      builder: () => {
        const wb = new WorldBuilder(13, 14, 13);
        buildRangerCabin(wb, 6, 6, 2, options.includeLoot);
        return wb;
      },
      biomeTags: ['taiga', 'forest', 'hills'],
      placementPass: 'surface_pass',
      baseDenom: Math.round(46 * campFactor),
      yExpr: 'q.heightmap(v.worldx, v.worldz)',
      yDescription: 'Surface (taiga & highlands)',
      grounded: true,
      unburied: true,
      templateIds: ['better_peaks', 'emerald_valley'],
    },
    {
      id: 'harbor_lighthouse',
      label: 'Coastal Harbor Lighthouse',
      category: 'structure',
      builder: () => {
        const wb = new WorldBuilder(13, 20, 13);
        buildWatchtowerCamp(wb, 6, 6, 2, options.difficulty, options.includeLoot, 'coastal');
        return wb;
      },
      biomeTags: ['beach', 'stone_beach', 'warm'],
      placementPass: 'surface_pass',
      baseDenom: Math.round(48 * campFactor),
      yExpr: 'q.heightmap(v.worldx, v.worldz)',
      yDescription: 'Surface (beaches & coasts)',
      grounded: true,
      unburied: true,
      templateIds: ['meridian_isles'],
    },
    {
      id: 'mesa_pyramid',
      label: 'Grand Mesa Pyramid',
      category: 'structure',
      builder: () => {
        const wb = new WorldBuilder(27, 18, 27);
        buildGrandPyramid(wb, 13, 13, 1, options.includeLoot);
        return wb;
      },
      biomeTags: ['desert', 'mesa', 'savanna'],
      placementPass: 'surface_pass',
      baseDenom: Math.round(78 * campFactor),
      yExpr: 'q.heightmap(v.worldx, v.worldz)',
      yDescription: 'Surface (deserts & mesas)',
      grounded: true,
      unburied: true,
      templateIds: ['crimson_canyon'],
    },
    {
      id: 'obsidian_keep',
      label: 'Obsidian Citadel Keep',
      category: 'structure',
      builder: () => {
        const wb = new WorldBuilder(13, 19, 13);
        buildWatchtowerCamp(wb, 6, 6, 2, options.difficulty, options.includeLoot, 'obsidian');
        return wb;
      },
      biomeTags: ['extreme_hills', 'mountain', 'mesa'],
      placementPass: 'surface_pass',
      baseDenom: Math.round(64 * campFactor),
      yExpr: 'q.heightmap(v.worldx, v.worldz)',
      yDescription: 'Surface (peaks & badlands)',
      grounded: true,
      unburied: true,
      templateIds: ['obsidian_citadel'],
    },
    {
      id: 'well_dungeon',
      label: 'Mossy Well Dungeon',
      category: 'dungeon',
      builder: () => buildSurfaceWellheadDungeon(options.difficulty, options.includeLoot),
      biomeTags: ['plains', 'forest', 'taiga', 'jungle'],
      placementPass: 'surface_pass',
      baseDenom: Math.round(54 * dungeonFactor),
      yExpr: 'q.heightmap(v.worldx, v.worldz) - 10',
      yOffset: -10,
      yDescription: 'Buried shaft (top visible on surface)',
      grounded: false,
      unburied: false,
      templateIds: ['emerald_valley', 'meridian_isles', 'better_peaks'],
    },
    {
      id: 'deepslate_crypt',
      label: 'Deepslate Loot Crypt',
      category: 'dungeon',
      builder: () => buildUndergroundChamberOnly('crypt', options.difficulty, options.includeLoot),
      biomeTags: ['overworld'],
      placementPass: 'underground_pass',
      baseDenom: Math.round(44 * dungeonFactor),
      yExpr: { distribution: 'uniform', extent: [8, 42] },
      yDescription: 'Underground (Y 8 to 42)',
      grounded: false,
      unburied: false,
      templateIds: ['emerald_valley', 'meridian_isles', 'better_peaks', 'crimson_canyon', 'obsidian_citadel', 'shattered_skies'],
    },
    {
      id: 'boss_arena',
      label: 'Soul-Lit Boss Arena',
      category: 'dungeon',
      lootTier: 'boss',
      builder: () => buildUndergroundChamberOnly('arena', options.difficulty, options.includeLoot),
      biomeTags: ['overworld'],
      placementPass: 'underground_pass',
      baseDenom: Math.round(72 * dungeonFactor),
      yExpr: { distribution: 'uniform', extent: [-28, 16] },
      yDescription: 'Deep deepslate (Y -28 to 16)',
      grounded: false,
      unburied: false,
      templateIds: ['obsidian_citadel', 'crimson_canyon', 'better_peaks', 'shattered_skies'],
    },
    {
      id: 'auto_dungeon_ruins',
      label: 'Auto Dungeon (Mossy Ruins)',
      category: 'dungeon',
      gridBuilder: () => {
        const dng = buildAutoDungeon({
          seed: options.seed + 409,
          difficulty: options.difficulty,
          theme: 'mossy_ruins',
          compact: true,
          includeLoot: options.includeLoot,
        });
        return { grid: dng.grid, lootResolver: dng.lootTableResolver };
      },
      biomeTags: ['plains', 'forest', 'meadow', 'taiga'],
      placementPass: 'underground_pass',
      baseDenom: Math.round(58 * dungeonFactor),
      yExpr: { distribution: 'uniform', extent: [4, 34] },
      yDescription: 'Underground multi-room (Y 4 to 34)',
      grounded: false,
      unburied: false,
      templateIds: ['emerald_valley', 'meridian_isles', 'better_peaks'],
    },
    {
      id: 'auto_dungeon_crypt',
      label: 'Auto Dungeon (Deepslate Crypt)',
      category: 'dungeon',
      gridBuilder: () => {
        const dng = buildAutoDungeon({
          seed: options.seed + 719,
          difficulty: options.difficulty,
          theme: 'deepslate_crypt',
          compact: true,
          includeLoot: options.includeLoot,
        });
        return { grid: dng.grid, lootResolver: dng.lootTableResolver };
      },
      biomeTags: ['overworld'],
      placementPass: 'underground_pass',
      baseDenom: Math.round(64 * dungeonFactor),
      yExpr: { distribution: 'uniform', extent: [-22, 18] },
      yDescription: 'Deep multi-room (Y -22 to 18)',
      grounded: false,
      unburied: false,
      templateIds: ['better_peaks', 'crimson_canyon', 'shattered_skies', 'emerald_valley'],
    },
    {
      id: 'auto_dungeon_sanctum',
      label: 'Auto Dungeon (Obsidian Sanctum)',
      category: 'dungeon',
      gridBuilder: () => {
        const dng = buildAutoDungeon({
          seed: options.seed + 1091,
          difficulty: options.difficulty,
          theme: 'obsidian_sanctum',
          compact: true,
          includeLoot: options.includeLoot,
        });
        return { grid: dng.grid, lootResolver: dng.lootTableResolver };
      },
      biomeTags: ['overworld'],
      placementPass: 'underground_pass',
      baseDenom: Math.round(76 * dungeonFactor),
      yExpr: { distribution: 'uniform', extent: [-34, 8] },
      yDescription: 'Abyss multi-room (Y -34 to 8)',
      grounded: false,
      unburied: false,
      templateIds: ['obsidian_citadel', 'crimson_canyon'],
    },
    {
      id: 'sky_shrine_island',
      label: 'Floating Sky Shrine Island',
      category: 'sky_island',
      builder: () => buildFloatingSkyIslandStructure(options.seed + 31, options.difficulty, options.includeLoot),
      biomeTags: ['overworld'],
      placementPass: 'after_surface_pass',
      baseDenom: Math.round(68 * campFactor),
      yExpr: { distribution: 'uniform', extent: [118, 154] },
      yDescription: 'Sky altitude (Y 118 to 154)',
      grounded: false,
      unburied: false,
      templateIds: ['shattered_skies', 'emerald_valley', 'meridian_isles'],
    },
    {
      id: 'autumn_grove',
      label: 'Autumn Maple Grove',
      category: 'grove',
      builder: () => buildCustomGroveStructure('autumn', options.seed + 101),
      biomeTags: ['forest', 'taiga', 'birch'],
      placementPass: 'surface_pass',
      baseDenom: 22,
      yExpr: 'q.heightmap(v.worldx, v.worldz)',
      yDescription: 'Surface (forests & taiga)',
      grounded: true,
      unburied: true,
      templateIds: ['better_peaks', 'emerald_valley'],
    },
    {
      id: 'cherry_grove',
      label: 'Cherry Blossom Shrine',
      category: 'grove',
      builder: () => buildCustomGroveStructure('cherry', options.seed + 211),
      biomeTags: ['plains', 'meadow', 'flower_forest'],
      placementPass: 'surface_pass',
      baseDenom: 26,
      yExpr: 'q.heightmap(v.worldx, v.worldz)',
      yDescription: 'Surface (plains & meadows)',
      grounded: true,
      unburied: true,
      templateIds: ['emerald_valley', 'shattered_skies'],
    },
    {
      id: 'palm_oasis',
      label: 'Desert Palm Oasis',
      category: 'grove',
      builder: () => buildCustomGroveStructure('palm', options.seed + 307),
      biomeTags: ['desert', 'beach'],
      placementPass: 'surface_pass',
      baseDenom: 24,
      yExpr: 'q.heightmap(v.worldx, v.worldz)',
      yDescription: 'Surface (deserts & shores)',
      grounded: true,
      unburied: true,
      templateIds: ['meridian_isles', 'crimson_canyon'],
    },
  ];

  // Select active modular pieces based on toggles & All-Biomes vs focused archetype
  const selectedPieces = catalog.filter((piece) => {
    if (piece.category === 'structure' && !options.includeStructures) return false;
    if (piece.category === 'dungeon' && !options.includeDungeons) return false;
    if (piece.category === 'sky_island' && !options.includeSkyIslands) return false;
    if (piece.category === 'grove' && !options.includeTrees) return false;
    if (options.allBiomes) return true;
    return piece.templateIds.includes(options.templateId);
  });

  // Always include at least one piece so the pack stays meaningful
  const activePieces = selectedPieces.length > 0 ? selectedPieces : [catalog[0]];

  const manifest = createManifest({
    name: packTitle,
    description: `Infinite survival world-gen pack (${options.allBiomes ? 'all biomes' : template.name}) with ${activePieces.length} custom structures, dungeons, sky islands & groves. ${profile.label}.`,
    namespace,
    compat,
  });

  const zip = new JSZip();
  const fileList: { path: string; sizeBytes: number }[] = [];
  const enc = new TextEncoder();

  const addText = (path: string, content: string) => {
    zip.file(path, content);
    fileList.push({ path, sizeBytes: enc.encode(content).byteLength });
  };

  const addBinary = (path: string, content: Uint8Array) => {
    zip.file(path, content);
    fileList.push({ path, sizeBytes: content.byteLength });
  };

  addText('manifest.json', JSON.stringify(manifest, null, 2));

  const lootTables = options.includeLoot ? generateDifficultyLootTables(options.difficulty) : [];
  for (const lt of lootTables) {
    addText(lt.path, lt.content);
  }

  const features: WorldGenFeatureInfo[] = [];

  for (const piece of activePieces) {
    let grid: VoxelGrid;
    let pieceLootResolver: BlockLootTableResolver | undefined;

    if (piece.gridBuilder) {
      const built = piece.gridBuilder();
      grid = built.grid;
      pieceLootResolver = options.includeLoot ? built.lootResolver : undefined;
    } else if (piece.builder) {
      const wb = piece.builder();
      grid = wb.toVoxelGrid(makeEmptySummary(piece.label, options.difficulty, wb));
      const fallbackTier: DungeonLootTier =
        piece.lootTier ?? (piece.category === 'structure' ? 'supply' : 'dungeon');
      pieceLootResolver = options.includeLoot
        ? createDefaultLootTableResolver(options.difficulty, fallbackTier)
        : undefined;
    } else {
      continue;
    }

    const mcstruct = encodeMcStructure(grid, {
      blockVersion: profile.structureBlockVersion,
      blockLootTable: pieceLootResolver,
    });
    const structPath = `structures/${namespace}/${piece.id}.mcstructure`;
    addBinary(structPath, mcstruct);

    const denom = Math.max(8, Math.round(piece.baseDenom * rarityMul));
    const constraints: Record<string, unknown> = {};
    if (piece.grounded) constraints.grounded = {};
    if (piece.unburied) constraints.unburied = {};

    const featureJson: Record<string, unknown> = {
      format_version: '1.13.0',
      'minecraft:structure_template_feature': {
        description: {
          identifier: `${namespace}:${piece.id}_feature`,
        },
        structure_name: `${namespace}:${piece.id}`,
        adjustment_radius: piece.placementPass === 'underground_pass' ? 0 : 4,
        facing_direction: 'random',
        ...(Object.keys(constraints).length > 0 ? { constraints } : {}),
      },
    };
    addText(`features/${piece.id}_feature.json`, JSON.stringify(featureJson, null, 2));

    const ruleJson: Record<string, unknown> = {
      format_version: '1.13.0',
      'minecraft:feature_rules': {
        description: {
          identifier: `${namespace}:${piece.id}_rule`,
          places_feature: `${namespace}:${piece.id}_feature`,
        },
        conditions: {
          placement_pass: piece.placementPass,
          'minecraft:biome_filter': buildBiomeFilter(piece.biomeTags),
        },
        distribution: {
          iterations: 1,
          x: { extent: [0, 16], distribution: 'uniform' },
          y: piece.yExpr,
          z: { extent: [0, 16], distribution: 'uniform' },
          scatter_chance: {
            numerator: 1,
            denominator: denom,
          },
        },
      },
    };
    addText(`feature_rules/${piece.id}_rule.json`, JSON.stringify(ruleJson, null, 2));

    features.push({
      id: piece.id,
      label: piece.label,
      category: piece.category,
      structureName: `${namespace}:${piece.id}`,
      biomeTags: piece.biomeTags,
      placementPass: piece.placementPass,
      chanceText: `1 in ${denom} chunks`,
      yDescription: piece.yDescription,
    });
  }

  // Starter world setup function (sets difficulty, grants starter kit, spawns day-1 starter camp!)
  const setupFnName = `${slug}_start`;
  const setupCommand = `/function ${setupFnName}`;
  const starterStruct = activePieces.find((p) => p.category === 'structure')?.id;
  const setupLines = [
    `# ${packTitle} — Day-1 Infinite World Setup`,
    `difficulty ${diff.mcDifficulty}`,
    ...diff.starterKit,
    ...(starterStruct
      ? [`structure load ${namespace}:${starterStruct} ~6 ~ ~6 0_degrees none true true`]
      : []),
    `tellraw @s {"rawtext":[{"text":"[Hexavora] Whole World Gen ACTIVE (${diff.label}) — ${features.length} custom landmarks now generate infinitely across new chunks!"}]}`,
    ...features.map(
      (f) => `tellraw @s {"rawtext":[{"text":"  - ${f.label}: ${f.chanceText} (${f.yDescription})"}]}`
    ),
  ];
  addText(`functions/${setupFnName}.mcfunction`, `${setupLines.join('\n')}\n`);

  const guideText = [
    `${packTitle} — Infinite Whole-World Generation Pack`,
    '====================================================================',
    '',
    `Compatibility: ${profile.label} (min_engine_version ${profile.minEngineVersion.join('.')})`,
    `Scope: ${options.allBiomes ? 'All Overworld Biomes (Infinite)' : `${template.name} Focus (Infinite)`}`,
    `Difficulty: ${diff.label}  |  Rarity: ${options.rarity}  |  Seed note: ${options.seed}`,
    `Generated Landmarks: ${features.length} modular structures & world-gen rules`,
    '',
    'HOW TO PLAY ACROSS AN ENTIRE INFINITE WORLD:',
    '1. Tap/open this .mcpack file to import it into Minecraft Bedrock (or Crafting & Building).',
    '2. Create a NEW Survival World (recommended seed: ' + options.seed + ').',
    '3. Under Behavior Packs -> My Packs, ACTIVATE this pack.',
    '   (No experimental toggles required — uses native Bedrock feature_rules!)',
    '4. Load into your world. As you explore ANY direction, custom structures,',
    '   underground crypts, boss arenas, sky islands, and groves spawn NATURALLY',
    '   across new chunks forever!',
    `5. Optional (with Cheats ON): run ${setupCommand} on Day 1 to apply ${diff.label}`,
    '   difficulty, claim your starter survival kit, and spawn a starter camp nearby.',
    '',
    'WORLD-GEN SPAWN TABLE:',
    ...features.map(
      (f) => `- ${f.label.padEnd(28)} ${f.chanceText.padEnd(18)} ${f.yDescription}`
    ),
    ...(lootTables.length > 0
      ? [
          '',
          `DIFFICULTY LOOT TABLES (${diff.label.toUpperCase()}):`,
          ...lootTables.map(
            (lt) => `- ${lt.path} (${lt.rollsText}): ${lt.summaryItems.join(', ')}`
          ),
        ]
      : []),
    '',
  ].join('\n');
  addText('WORLD_GUIDE.txt', guideText);

  const bytes = await zip.generateAsync({
    type: 'uint8array',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
  const blob = new Blob([bytes.slice()], { type: 'application/octet-stream' });

  const filename = slug.includes('whole_world') ? `${slug}.mcpack` : `${slug}_whole_world.mcpack`;

  return {
    blob,
    bytes,
    filename,
    namespace,
    setupCommand,
    structureCount: activePieces.length,
    featureCount: features.length,
    fileList,
    features,
    guideText,
  };
}
