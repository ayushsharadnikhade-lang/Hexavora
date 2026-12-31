import type { AiBuilderAction, SceneSummaryPayload } from './aiTools';
import { PREFAB_BY_ID, type MaterialThemeId, type PrefabId } from './prefabs';

export interface CuratedStyleBlueprint {
  id:
    | 'dark_citadel'
    | 'nordic_village'
    | 'desert_oasis'
    | 'ocean_sanctum'
    | 'nether_bastion'
    | 'medieval_keep';
  name: string;
  tagline: string;
  primaryTheme: MaterialThemeId;
  accentTheme: MaterialThemeId;
  matchPattern: RegExp;
  inspirationNotes: string;
  actions: AiBuilderAction[];
}

/**
 * Architectural principles inspired by top community Minecraft Bedrock/Java bases.
 * Shared between the offline AI engine and the online Cloud Architect system prompt.
 */
export const ARCHITECTURAL_STYLE_RULES = [
  'Silhouette hierarchy: place one dominant focal tower/keep slightly off-center or at the back crest, flanked by medium functional buildings and lower courtyard accents.',
  '60-30-10 color harmony: use one primary structural theme (~60%), a contrasting secondary/roof theme (~30%), and glowing beacon/portal/fountain focal points (~10%).',
  'Clean sightlines & spacing: keep non-base structures at least 12–16 blocks apart so walkways and doorways stay clear with zero overlapping walls.',
  'Survival base zoning: group core survival roles intentionally — shelter (house), defense (watchtowers/walls), crafting (forge), enchanting (enchant_tower), loot (storage_vault), travel (portal_shrine), and landmark hub (fountain).',
  'Grounded foundation: always place structures flush on the hex_base deck (omit y so the composer snaps cleanly) or at Y=0 for ground-level settlements.',
];

/**
 * Curated offline blueprints "trained" on proven community Minecraft build layouts.
 * Every coordinate is pre-spaced to avoid overlapping walls inside the 3D scene.
 */
export const CURATED_STYLES: CuratedStyleBlueprint[] = [
  {
    id: 'dark_citadel',
    name: 'Dark Citadel',
    tagline: 'Gothic deepslate fortress with arcane & nether contrast',
    primaryTheme: 'deepslate',
    accentTheme: 'nether',
    matchPattern: /\b(?:dark|gothic|obsidian|shadow)\s*(?:fantasy\s*)?(?:citadel|fortress|base|castle|keep)\b/,
    inspirationNotes:
      'High rear spire silhouette, twin flanking guard towers, glowing portal anchor, and forge tucked in the industrial wing.',
    actions: [
      { type: 'clear_scene' },
      { type: 'set_scene_name', name: 'Dark Citadel' },
      { type: 'add_prefab', prefabId: 'hex_base', scale: 1.5, materialTheme: 'deepslate', x: 0, y: 0, z: 0 },
      { type: 'add_prefab', prefabId: 'enchant_tower', name: 'Arcane Spire', x: 0, z: -15, rotationY: 0, materialTheme: 'deepslate' },
      { type: 'add_prefab', prefabId: 'watchtower', name: 'West Bastion', x: -17, z: -6, rotationY: 90, materialTheme: 'nether' },
      { type: 'add_prefab', prefabId: 'watchtower', name: 'East Bastion', x: 17, z: -6, rotationY: 270, materialTheme: 'nether' },
      { type: 'add_prefab', prefabId: 'portal_shrine', name: 'Rift Gate', x: -14, z: 11, rotationY: 0, materialTheme: 'nether' },
      { type: 'add_prefab', prefabId: 'forge', name: 'Blacksmith Foundry', x: 14, z: 11, rotationY: 180, materialTheme: 'deepslate' },
      { type: 'add_prefab', prefabId: 'fountain', name: 'Shadow Court', x: 0, z: 3, rotationY: 0, materialTheme: 'prismarine' },
    ],
  },
  {
    id: 'nordic_village',
    name: 'Nordic Village',
    tagline: 'Cozy spruce timber settlement framed by pines and a central well',
    primaryTheme: 'spruce',
    accentTheme: 'stone',
    matchPattern: /\b(?:nordic|viking|spruce|mountain|forest|cozy)\s*(?:village|town|base|hamlet|settlement|outpost)\b/,
    inspirationNotes:
      'Clustered timber gables around a central stone fountain, asymmetric pine framing, and a warm forge near the trail entrance.',
    actions: [
      { type: 'clear_scene' },
      { type: 'set_scene_name', name: 'Nordic Village' },
      { type: 'add_prefab', prefabId: 'fountain', name: 'Village Well', x: 0, z: 0, materialTheme: 'stone' },
      { type: 'add_prefab', prefabId: 'house', name: 'Jarl Hall', x: -15, z: -12, rotationY: 0, materialTheme: 'spruce' },
      { type: 'add_prefab', prefabId: 'house', name: 'Ranger Cottage', x: 15, z: -11, rotationY: 180, materialTheme: 'spruce' },
      { type: 'add_prefab', prefabId: 'forge', name: 'Iron Smithy', x: 16, z: 11, rotationY: 270, materialTheme: 'stone' },
      { type: 'add_prefab', prefabId: 'storage_vault', name: 'Timber Storehouse', x: -15, z: 12, rotationY: 90, materialTheme: 'spruce' },
      { type: 'add_prefab', prefabId: 'watchtower', name: 'North Lookout', x: 0, z: -20, rotationY: 0, materialTheme: 'spruce' },
      { type: 'add_prefab', prefabId: 'pine_tree', name: 'Pine Grove W', x: -24, z: 0, materialTheme: 'default' },
      { type: 'add_prefab', prefabId: 'pine_tree', name: 'Pine Grove E', x: 24, z: 1, materialTheme: 'default' },
    ],
  },
  {
    id: 'desert_oasis',
    name: 'Desert Oasis',
    tagline: 'Sun-bleached sandstone palace with turquoise prismarine water hub',
    primaryTheme: 'sandstone',
    accentTheme: 'prismarine',
    matchPattern: /\b(?:desert|sand\s*stone|egypt(?:ian)?|pharaoh|oasis)\s+(?:oasis|palace|temple|town|citadel|village|base|fortress)\b|\bdesert\s+oasis\b/,
    inspirationNotes:
      'Symmetrical sandstone skyline contrasting with cool prismarine water accents at the heart of the hex oasis.',
    actions: [
      { type: 'clear_scene' },
      { type: 'set_scene_name', name: 'Desert Oasis' },
      { type: 'add_prefab', prefabId: 'hex_base', scale: 1.5, materialTheme: 'sandstone', x: 0, y: 0, z: 0 },
      { type: 'add_prefab', prefabId: 'fountain', name: 'Oasis Pool', x: 0, z: 0, materialTheme: 'prismarine' },
      { type: 'add_prefab', prefabId: 'enchant_tower', name: 'Sun Obelisk', x: 0, z: -16, rotationY: 0, materialTheme: 'sandstone' },
      { type: 'add_prefab', prefabId: 'storage_vault', name: 'Spice Treasury', x: -16, z: -2, rotationY: 90, materialTheme: 'sandstone' },
      { type: 'add_prefab', prefabId: 'house', name: 'Merchant Villa', x: 16, z: -2, rotationY: 270, materialTheme: 'sandstone' },
      { type: 'add_prefab', prefabId: 'watchtower', name: 'Dune Gate W', x: -13, z: 13, rotationY: 0, materialTheme: 'sandstone' },
      { type: 'add_prefab', prefabId: 'watchtower', name: 'Dune Gate E', x: 13, z: 13, rotationY: 0, materialTheme: 'sandstone' },
    ],
  },
  {
    id: 'ocean_sanctum',
    name: 'Ocean Sanctum',
    tagline: 'Prismarine sea temple perched on an elevated hexagonal atoll',
    primaryTheme: 'prismarine',
    accentTheme: 'stone',
    matchPattern: /\b(?:ocean|atlantis|sea|aqua|prismarine|underwater)\s+(?:sanctum|temple|monument|base|citadel|fortress|palace|village)\b|\bocean\s+sanctum\b/,
    inspirationNotes:
      'Elevated island sanctuary using glowing sea-lantern sightlines, twin tide towers, and an arched ceremonial bridge.',
    actions: [
      { type: 'clear_scene' },
      { type: 'set_scene_name', name: 'Ocean Sanctum' },
      { type: 'add_prefab', prefabId: 'hex_base', scale: 1.5, materialTheme: 'prismarine', x: 0, y: 0, z: 0 },
      { type: 'add_prefab', prefabId: 'enchant_tower', name: 'Tide Conduit Spire', x: 0, z: -14, rotationY: 0, materialTheme: 'prismarine' },
      { type: 'add_prefab', prefabId: 'fountain', name: 'Lagoon Altar', x: 0, z: 4, materialTheme: 'prismarine' },
      { type: 'add_prefab', prefabId: 'watchtower', name: 'Coral Beacon W', x: -17, z: -4, rotationY: 90, materialTheme: 'prismarine' },
      { type: 'add_prefab', prefabId: 'watchtower', name: 'Coral Beacon E', x: 17, z: -4, rotationY: 270, materialTheme: 'prismarine' },
      { type: 'add_prefab', prefabId: 'storage_vault', name: 'Pearl Vault', x: -14, z: 12, rotationY: 0, materialTheme: 'stone' },
      { type: 'add_prefab', prefabId: 'portal_shrine', name: 'Abyssal Gate', x: 14, z: 12, rotationY: 0, materialTheme: 'prismarine' },
    ],
  },
  {
    id: 'nether_bastion',
    name: 'Nether Bastion',
    tagline: 'Blackstone and crimson war-hub centered on a portal shrine',
    primaryTheme: 'nether',
    accentTheme: 'deepslate',
    matchPattern: /\b(?:nether|hell|crimson|lava|volcan(?:o|ic))\s*(?:bastion|fortress|keep|citadel|base|hub)\b/,
    inspirationNotes:
      'Symmetrical twin defense bastions flanking a central portal gate, backed by a smelter forge and obsidian vault.',
    actions: [
      { type: 'clear_scene' },
      { type: 'set_scene_name', name: 'Nether Bastion' },
      { type: 'add_prefab', prefabId: 'hex_base', scale: 1.5, materialTheme: 'nether', x: 0, y: 0, z: 0 },
      { type: 'add_prefab', prefabId: 'portal_shrine', name: 'War Gate Portal', x: 0, z: -14, rotationY: 0, materialTheme: 'nether' },
      { type: 'add_prefab', prefabId: 'forge', name: 'Smelter Core', x: -15, z: 0, rotationY: 90, materialTheme: 'nether' },
      { type: 'add_prefab', prefabId: 'storage_vault', name: 'Gold Treasury', x: 15, z: 0, rotationY: 270, materialTheme: 'deepslate' },
      { type: 'add_prefab', prefabId: 'watchtower', name: 'Flame Tower W', x: -14, z: 13, rotationY: 0, materialTheme: 'nether' },
      { type: 'add_prefab', prefabId: 'watchtower', name: 'Flame Tower E', x: 14, z: 13, rotationY: 0, materialTheme: 'deepslate' },
      { type: 'add_prefab', prefabId: 'enchant_tower', name: 'Soul Spire', x: 0, z: 14, rotationY: 180, materialTheme: 'deepslate' },
    ],
  },
  {
    id: 'medieval_keep',
    name: 'Medieval Keep',
    tagline: 'Classic walled stone courtyard with corner towers and craft wing',
    primaryTheme: 'stone',
    accentTheme: 'spruce',
    matchPattern: /\b(?:medieval|classic|knight|stone)\s*(?:keep|castle|citadel|fortress|base|courtyard)\b/,
    inspirationNotes:
      'Strong outer wall perimeter framing a cozy spruce living wing, stone smithy, treasury, and central well.',
    actions: [
      { type: 'clear_scene' },
      { type: 'set_scene_name', name: 'Medieval Keep' },
      { type: 'add_prefab', prefabId: 'fountain', name: 'Courtyard Well', x: 0, z: 0, materialTheme: 'stone' },
      { type: 'add_prefab', prefabId: 'watchtower', name: 'NW Tower', x: -20, z: -18, rotationY: 0, materialTheme: 'stone' },
      { type: 'add_prefab', prefabId: 'watchtower', name: 'NE Tower', x: 20, z: -18, rotationY: 90, materialTheme: 'stone' },
      { type: 'add_prefab', prefabId: 'watchtower', name: 'SW Tower', x: -20, z: 18, rotationY: 270, materialTheme: 'stone' },
      { type: 'add_prefab', prefabId: 'watchtower', name: 'SE Tower', x: 20, z: 18, rotationY: 180, materialTheme: 'stone' },
      { type: 'add_prefab', prefabId: 'wall_segment', name: 'North Wall', x: 0, z: -18, rotationY: 0, materialTheme: 'stone' },
      { type: 'add_prefab', prefabId: 'house', name: 'Lord Hall', x: -10, z: -7, rotationY: 0, materialTheme: 'spruce' },
      { type: 'add_prefab', prefabId: 'forge', name: 'Armory Forge', x: 11, z: -7, rotationY: 180, materialTheme: 'stone' },
      { type: 'add_prefab', prefabId: 'storage_vault', name: 'Royal Vault', x: -10, z: 9, rotationY: 90, materialTheme: 'stone' },
      { type: 'add_prefab', prefabId: 'enchant_tower', name: 'Chapel Tower', x: 11, z: 9, rotationY: 0, materialTheme: 'deepslate' },
    ],
  },
];

export function matchCuratedStyle(text: string): CuratedStyleBlueprint | undefined {
  return CURATED_STYLES.find((s) => s.matchPattern.test(text));
}

export interface SceneInspection {
  presentPrefabs: PrefabId[];
  missingCoreRoles: { prefabId: PrefabId; label: string; reason: string }[];
  themesUsed: string[];
  summary: string;
}

const SURVIVAL_CORE_ROLES: { prefabId: PrefabId; label: string; reason: string }[] = [
  { prefabId: 'house', label: 'Shelter (House)', reason: 'bed & safe spawn point' },
  { prefabId: 'storage_vault', label: 'Storage Vault', reason: 'organized chest hall & loot sorting' },
  { prefabId: 'forge', label: 'Forge', reason: 'smelting, anvils & crafting wing' },
  { prefabId: 'enchant_tower', label: 'Enchant Tower', reason: 'level-30 enchanting & potions' },
  { prefabId: 'portal_shrine', label: 'Portal Shrine', reason: 'fast Nether hub travel' },
  { prefabId: 'watchtower', label: 'Watchtower', reason: 'vertical skyline & perimeter defense' },
];

/**
 * Pure offline architectural critique of the user's current 3D build.
 */
export function inspectSceneBalance(scene?: SceneSummaryPayload | null): SceneInspection {
  if (!scene || scene.layers.length === 0) {
    return {
      presentPrefabs: [],
      missingCoreRoles: SURVIVAL_CORE_ROLES,
      themesUsed: [],
      summary:
        'Your 3D build is empty right now. Try "build a dark citadel", "build a nordic village", or add a hex base to start!',
    };
  }

  const presentSet = new Set<PrefabId>();
  const themeSet = new Set<string>();
  for (const layer of scene.layers) {
    if (layer.kind === 'prefab' && layer.prefabId && layer.prefabId in PREFAB_BY_ID) {
      presentSet.add(layer.prefabId as PrefabId);
    }
    if (layer.materialTheme && layer.materialTheme !== 'default') {
      themeSet.add(layer.materialTheme);
    }
  }

  const missingCoreRoles = SURVIVAL_CORE_ROLES.filter((r) => !presentSet.has(r.prefabId));
  const towerCount = scene.layers.filter((l) => l.prefabId === 'watchtower' || l.prefabId === 'enchant_tower').length;

  const tips: string[] = [];
  if (missingCoreRoles.length === 0) {
    tips.push('All core survival zones are covered — great balance!');
  } else {
    const topMissing = missingCoreRoles.slice(0, 3).map((m) => m.label).join(', ');
    tips.push(`Missing survival zones: ${topMissing}.`);
  }

  if (themeSet.size > 3) {
    tips.push(`Using ${themeSet.size} material themes — try narrowing to 2–3 (60-30-10 rule) for cleaner cohesion.`);
  } else if (themeSet.size === 1) {
    tips.push(`Monochrome ${Array.from(themeSet)[0]} palette — add one contrasting accent theme (e.g. nether, prismarine, or spruce) for depth.`);
  }

  if (towerCount === 0) {
    tips.push('Add a watchtower or enchant tower for vertical silhouette height.');
  }

  return {
    presentPrefabs: Array.from(presentSet),
    missingCoreRoles,
    themesUsed: Array.from(themeSet),
    summary: `Build check for "${scene.sceneName}" (${scene.layers.length} layers, ${scene.blockCount.toLocaleString()} blocks): ${tips.join(' ')}`,
  };
}

export interface SurvivalGearSummary {
  storageContainers: number;
  craftingTables: number;
  furnaces: number;
  enchantingTables: number;
  bookshelves: number;
  anvilsAndSmithing: number;
  lights: number;
  enderChests: number;
  totalFunctional: number;
  compactLine: string;
}

/**
 * Counts real playable Bedrock 1.21 survival blocks inside a merged structure's block counts.
 */
export function summarizeSurvivalGear(counts: Record<string, number>): SurvivalGearSummary {
  const get = (id: string) => counts[id] ?? 0;
  const storageContainers = get('minecraft:chest') + get('minecraft:barrel');
  const craftingTables = get('minecraft:crafting_table');
  const furnaces = get('minecraft:furnace') + get('minecraft:blast_furnace') + get('minecraft:smoker');
  const enchantingTables = get('minecraft:enchanting_table');
  const bookshelves = get('minecraft:bookshelf');
  const anvilsAndSmithing =
    get('minecraft:anvil') + get('minecraft:smithing_table') + get('minecraft:grindstone');
  const lights =
    get('minecraft:lantern') + get('minecraft:soul_lantern') + get('minecraft:beacon');
  const enderChests = get('minecraft:ender_chest');
  const totalFunctional =
    storageContainers +
    craftingTables +
    furnaces +
    enchantingTables +
    bookshelves +
    anvilsAndSmithing +
    enderChests +
    get('minecraft:brewing_stand') +
    get('minecraft:cauldron') +
    get('minecraft:cartography_table') +
    get('minecraft:loom') +
    get('minecraft:lectern') +
    get('minecraft:composter');

  const parts: string[] = [];
  if (storageContainers > 0) parts.push(`${storageContainers} storage`);
  if (craftingTables > 0) parts.push(`${craftingTables} craft`);
  if (furnaces > 0) parts.push(`${furnaces} forge`);
  if (enchantingTables > 0) parts.push(`${enchantingTables} enchant (${bookshelves} shelves)`);
  if (anvilsAndSmithing > 0) parts.push(`${anvilsAndSmithing} anvil/smith`);
  if (lights > 0) parts.push(`${lights} lights`);

  return {
    storageContainers,
    craftingTables,
    furnaces,
    enchantingTables,
    bookshelves,
    anvilsAndSmithing,
    lights,
    enderChests,
    totalFunctional,
    compactLine: parts.join(' · '),
  };
}

