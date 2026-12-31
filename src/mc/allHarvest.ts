import JSZip from 'jszip';
import { getCompatProfile, type GameCompatMode } from './compat';
import { sanitizeSlug } from './mcfunction';

export type AllHarvestModuleId =
  | 'vein_miner'
  | 'tree_chopper'
  | 'crop_sweeper'
  | 'shear_chain'
  | 'gravestone'
  | 'magnet_smelt';

export type ToolShowcaseId =
  | 'omni_harvester'
  | 'grave_key'
  | 'magnet_charm'
  | 'gravestone';

export interface AllHarvestConfig {
  packName: string;
  compat: GameCompatMode;
  enableVeinMiner: boolean;
  enableTreeChopper: boolean;
  enableAutoReplant: boolean;
  enableFastLeafDecay: boolean;
  enableCropSweeper: boolean;
  enableShearChain: boolean;
  enableGravestone: boolean;
  allowGraveTeleport: boolean;
  enableAutoSmelt: boolean;
  enableMagnetDrops: boolean;
  alwaysMagnet: boolean;
  requireSneak: boolean;
  respectDurability: boolean;
  enableCrafting: boolean;
  maxVeinBlocks: number;
  maxTreeBlocks: number;
  cropRadius: number;
  magnetRadius: number;
}

export interface AllHarvestAssets {
  omniHarvesterIcon: Uint8Array;
  graveKeyIcon: Uint8Array;
  magnetCharmIcon: Uint8Array;
  gravestoneTextures: {
    top: Uint8Array;
    front: Uint8Array;
    side: Uint8Array;
    bottom: Uint8Array;
  };
  packIconBytes?: Uint8Array;
}

export interface BuiltAllHarvestAddon {
  filename: string;
  bytes: Uint8Array;
  blob: Blob;
  moduleCount: number;
  itemCount: number;
  recipeCount: number;
  hasGravestoneBlock: boolean;
  compat: GameCompatMode;
  commands: { id: string; name: string; itemId: string; giveCommand: string }[];
}

export interface BlockPos3 {
  x: number;
  y: number;
  z: number;
}

export const ALL_HARVEST_NAMESPACE = 'blocksmith';
export const OMNI_HARVESTER_ID = `${ALL_HARVEST_NAMESPACE}:omni_harvester`;
export const GRAVE_KEY_ID = `${ALL_HARVEST_NAMESPACE}:grave_key`;
export const MAGNET_CHARM_ID = `${ALL_HARVEST_NAMESPACE}:magnet_charm`;
export const GRAVESTONE_BLOCK_ID = `${ALL_HARVEST_NAMESPACE}:gravestone`;

export const DEFAULT_ALL_HARVEST_CONFIG: AllHarvestConfig = {
  packName: 'AllHarvest & Graves QoL',
  compat: 'universal',
  enableVeinMiner: true,
  enableTreeChopper: true,
  enableAutoReplant: true,
  enableFastLeafDecay: true,
  enableCropSweeper: true,
  enableShearChain: true,
  enableGravestone: true,
  allowGraveTeleport: true,
  enableAutoSmelt: false,
  enableMagnetDrops: true,
  alwaysMagnet: false,
  requireSneak: true,
  respectDurability: true,
  enableCrafting: true,
  maxVeinBlocks: 28,
  maxTreeBlocks: 48,
  cropRadius: 2,
  magnetRadius: 6,
};

export const ORE_BLOCK_IDS = [
  'minecraft:coal_ore',
  'minecraft:deepslate_coal_ore',
  'minecraft:iron_ore',
  'minecraft:deepslate_iron_ore',
  'minecraft:copper_ore',
  'minecraft:deepslate_copper_ore',
  'minecraft:gold_ore',
  'minecraft:deepslate_gold_ore',
  'minecraft:redstone_ore',
  'minecraft:lit_redstone_ore',
  'minecraft:deepslate_redstone_ore',
  'minecraft:lit_deepslate_redstone_ore',
  'minecraft:lapis_ore',
  'minecraft:deepslate_lapis_ore',
  'minecraft:diamond_ore',
  'minecraft:deepslate_diamond_ore',
  'minecraft:emerald_ore',
  'minecraft:deepslate_emerald_ore',
  'minecraft:nether_gold_ore',
  'minecraft:quartz_ore',
  'minecraft:ancient_debris',
] as const;

export const LOG_TO_SAPLING: Record<string, string> = {
  'minecraft:oak_log': 'minecraft:oak_sapling',
  'minecraft:spruce_log': 'minecraft:spruce_sapling',
  'minecraft:birch_log': 'minecraft:birch_sapling',
  'minecraft:jungle_log': 'minecraft:jungle_sapling',
  'minecraft:acacia_log': 'minecraft:acacia_sapling',
  'minecraft:dark_oak_log': 'minecraft:dark_oak_sapling',
  'minecraft:mangrove_log': 'minecraft:mangrove_propagule',
  'minecraft:cherry_log': 'minecraft:cherry_sapling',
  'minecraft:crimson_stem': 'minecraft:crimson_fungus',
  'minecraft:warped_stem': 'minecraft:warped_fungus',
};

export const AUTO_SMELT_MAP: Record<string, { item: string; count: number; xp: number }> = {
  'minecraft:iron_ore': { item: 'minecraft:iron_ingot', count: 1, xp: 1 },
  'minecraft:deepslate_iron_ore': { item: 'minecraft:iron_ingot', count: 1, xp: 1 },
  'minecraft:gold_ore': { item: 'minecraft:gold_ingot', count: 1, xp: 1 },
  'minecraft:deepslate_gold_ore': { item: 'minecraft:gold_ingot', count: 1, xp: 1 },
  'minecraft:copper_ore': { item: 'minecraft:copper_ingot', count: 3, xp: 1 },
  'minecraft:deepslate_copper_ore': { item: 'minecraft:copper_ingot', count: 3, xp: 1 },
  'minecraft:nether_gold_ore': { item: 'minecraft:gold_nugget', count: 4, xp: 1 },
  'minecraft:ancient_debris': { item: 'minecraft:netherite_scrap', count: 1, xp: 2 },
};

export const CROP_MATURE_STATES: Record<string, { state: string; maxAge: number }> = {
  'minecraft:wheat': { state: 'growth', maxAge: 7 },
  'minecraft:carrots': { state: 'growth', maxAge: 7 },
  'minecraft:potatoes': { state: 'growth', maxAge: 7 },
  'minecraft:beetroot': { state: 'growth', maxAge: 7 },
  'minecraft:nether_wart': { state: 'age', maxAge: 3 },
};

export interface AllHarvestRecipeSpec {
  id: ToolShowcaseId;
  name: string;
  itemId: string;
  role: string;
  description: string;
  pattern: [string, string, string];
  key: Record<string, string>;
  count: number;
}

export const ALL_HARVEST_ITEMS: AllHarvestRecipeSpec[] = [
  {
    id: 'omni_harvester',
    name: 'Omni-Harvester',
    itemId: OMNI_HARVESTER_ID,
    role: 'All-in-one Vein, Tree & Crop multi-tool',
    description:
      'Combines Pickaxe, Axe, Shovel, and Hoe into one reinforced survival tool. Sneak + Mine chains veins, fells trees, and sweeps mature crops. Tap in air to view active module stats.',
    pattern: ['DGD', ' SI', ' S '],
    key: {
      D: 'minecraft:diamond',
      G: 'minecraft:gold_ingot',
      I: 'minecraft:iron_ingot',
      S: 'minecraft:stick',
    },
    count: 1,
  },
  {
    id: 'grave_key',
    name: 'Soul Grave Key',
    itemId: GRAVE_KEY_ID,
    role: 'Tracks death coords & optional teleport',
    description:
      'Automatically handed to you when you respawn after dying. Tap anywhere to read live distance and compass direction to your Soul Gravestone. Sneak + Tap to teleport back (if enabled).',
    pattern: [' S ', ' G ', ' I '],
    key: {
      S: 'minecraft:soul_lantern',
      G: 'minecraft:gold_ingot',
      I: 'minecraft:iron_ingot',
    },
    count: 1,
  },
  {
    id: 'magnet_charm',
    name: 'Magnet Charm',
    itemId: MAGNET_CHARM_ID,
    role: 'Pulls mined ores & drops directly to you',
    description:
      'Keep in your hotbar or inventory to gently pull loose ores, logs, crops, and XP drops toward you — so diamonds never tumble into lava during vein mining.',
    pattern: ['I R', 'I I', ' L '],
    key: {
      I: 'minecraft:iron_ingot',
      R: 'minecraft:redstone',
      L: 'minecraft:lapis_lazuli',
    },
    count: 1,
  },
  {
    id: 'gravestone',
    name: 'Soul Gravestone',
    itemId: GRAVESTONE_BLOCK_ID,
    role: 'Carved death beacon block (custom 16×16)',
    description:
      'Automatically spawns where you fall with glowing soul particles, void-safety clamping, and owner protection. Also craftable as atmospheric decor for builds.',
    pattern: [' S ', 'SCS', 'B B'],
    key: {
      S: 'minecraft:cobblestone',
      C: 'minecraft:soul_torch',
      B: 'minecraft:stone_bricks',
    },
    count: 1,
  },
];

export const TRENDING_MODULE_META: {
  id: AllHarvestModuleId;
  title: string;
  tagline: string;
  sourceTrend: string;
}[] = [
  {
    id: 'vein_miner',
    title: 'Vein Miner',
    tagline: 'Break 1 ore to chain-mine the entire connected vein safely.',
    sourceTrend: 'AllHarvest / Ore Vein',
  },
  {
    id: 'tree_chopper',
    title: 'Tree Chopper',
    tagline: 'Fell whole trunks in one swing with fast leaf decay & sapling replant.',
    sourceTrend: 'Tree Capitator',
  },
  {
    id: 'crop_sweeper',
    title: 'Crop Sweeper',
    tagline: 'Harvest mature fields in a wave and auto-replant stage-0 sprouts.',
    sourceTrend: 'Auto-Replant QoL',
  },
  {
    id: 'shear_chain',
    title: 'Shear Chain',
    tagline: 'Clear linked leaves, matching wool colors, or cobwebs instantly.',
    sourceTrend: 'AllHarvest Shears',
  },
  {
    id: 'gravestone',
    title: 'Death Gravestone',
    tagline: 'Marks death spot with a beacon, coordinates, void guard & Grave Key.',
    sourceTrend: 'Gravestone #1 QoL',
  },
  {
    id: 'magnet_smelt',
    title: 'Magnet & Auto-Smelt',
    tagline: 'Pull drops straight to your feet and smelt raw ores into ingots on break.',
    sourceTrend: 'Better on Bedrock',
  },
];

const ORE_SET = new Set<string>(ORE_BLOCK_IDS);

export function isOreBlock(blockId: string): boolean {
  return ORE_SET.has(blockId.toLowerCase());
}

export function isLogBlock(blockId: string): boolean {
  const id = blockId.toLowerCase();
  return id in LOG_TO_SAPLING || id.endsWith('_log') || id.endsWith('_stem');
}

export function isLeafBlock(blockId: string): boolean {
  const id = blockId.toLowerCase();
  return id.endsWith('_leaves') || id.endsWith('_leaves2') || id === 'minecraft:nether_wart_block' || id === 'minecraft:warped_wart_block';
}

export function isMatureCrop(blockId: string, age: number): boolean {
  const spec = CROP_MATURE_STATES[blockId.toLowerCase()];
  if (!spec) return false;
  return age >= spec.maxAge;
}

export function getSaplingForLog(logId: string): string | null {
  return LOG_TO_SAPLING[logId.toLowerCase()] ?? null;
}

export function getSmeltResult(oreId: string): { item: string; count: number; xp: number } | null {
  return AUTO_SMELT_MAP[oreId.toLowerCase()] ?? null;
}

/**
 * Ensures a gravestone never spawns below bedrock or in the End void.
 * Mirrors top-downloaded Bedrock gravestone packs (End void -> safe Y=2 platform).
 */
export function computeSafeGravePosition(
  pos: BlockPos3,
  dimensionId: string
): { pos: BlockPos3; clampedVoid: boolean } {
  const x = Math.floor(pos.x);
  const z = Math.floor(pos.z);
  const rawY = Math.floor(pos.y);
  const dim = dimensionId.toLowerCase();
  const minY = dim.includes('the_end') || dim.includes('nether') ? 2 : -62;
  const maxY = dim.includes('nether') ? 124 : 318;

  if (rawY < minY) {
    return { pos: { x, y: minY, z }, clampedVoid: true };
  }
  if (rawY > maxY) {
    return { pos: { x, y: maxY, z }, clampedVoid: false };
  }
  return { pos: { x, y: rawY, z }, clampedVoid: false };
}

/** Computes horizontal distance and 8-point cardinal bearing from player to their gravestone. */
export function computeDistanceAndBearing(
  from: BlockPos3,
  to: BlockPos3
): { distance: number; bearing: 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW' } {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dz = to.z - from.z;
  const distance = Math.round(Math.hypot(dx, dy, dz));
  // Minecraft coordinates: -Z = North, +Z = South, +X = East, -X = West
  const angle = Math.atan2(dx, -dz) * (180 / Math.PI);
  const normalized = (angle + 360) % 360;
  const dirs: ('N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW')[] = [
    'N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW',
  ];
  const idx = Math.round(normalized / 45) % 8;
  return { distance, bearing: dirs[idx] };
}

/** Deterministic 3D BFS flood-fill helper used in unit tests and interactive browser demos. */
export function findConnectedCluster(
  origin: BlockPos3,
  matches: (pos: BlockPos3) => boolean,
  maxBlocks: number,
  includeDiagonals = true
): BlockPos3[] {
  const limit = Math.max(1, Math.min(256, Math.floor(maxBlocks)));
  const start = { x: Math.floor(origin.x), y: Math.floor(origin.y), z: Math.floor(origin.z) };
  if (!matches(start)) return [];

  const key = (p: BlockPos3) => `${p.x},${p.y},${p.z}`;
  const visited = new Set<string>([key(start)]);
  const queue: BlockPos3[] = [start];
  const result: BlockPos3[] = [];

  while (queue.length > 0 && result.length < limit) {
    const cur = queue.shift()!;
    result.push(cur);

    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dz = -1; dz <= 1; dz++) {
          if (dx === 0 && dy === 0 && dz === 0) continue;
          if (!includeDiagonals && Math.abs(dx) + Math.abs(dy) + Math.abs(dz) > 1) continue;
          const next = { x: cur.x + dx, y: cur.y + dy, z: cur.z + dz };
          const k = key(next);
          if (visited.has(k)) continue;
          visited.add(k);
          if (matches(next)) {
            queue.push(next);
          }
        }
      }
    }
  }
  return result;
}

export function countEnabledModules(config: AllHarvestConfig): number {
  let count = 0;
  if (config.enableVeinMiner) count++;
  if (config.enableTreeChopper) count++;
  if (config.enableCropSweeper) count++;
  if (config.enableShearChain) count++;
  if (config.enableGravestone) count++;
  if (config.enableMagnetDrops || config.enableAutoSmelt) count++;
  return count;
}

function deterministicUuid(seedText: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < seedText.length; i++) {
    const ch = seedText.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193);
    h2 = Math.imul(h2 ^ (ch + i * 31), 0x85ebca6b);
  }
  const hex = (n: number, len: number) => (n >>> 0).toString(16).padStart(len, '0').slice(-len);
  return `${hex(h1, 8)}-${hex(h2, 4)}-4${hex(h1 ^ h2, 3)}-8${hex((h1 >>> 5) ^ h2, 3)}-${hex(h1 * 37, 6)}${hex(h2 * 17, 6)}`;
}

function makeUuid(seedText: string): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
  } catch {
    // Fallback below
  }
  return deterministicUuid(seedText);
}

/**
 * Generates the stable, non-experimental `@minecraft/server` 1.10/1.11 script implementing:
 * - Vein Miner (ores + optional auto-smelt + Fortune/Unbreaking friendly)
 * - Tree Chopper (logs + fast leaf decay + auto sapling replant)
 * - Crop Sweeper (mature wheat/carrots/potatoes/beetroot/nether wart + auto replant)
 * - Shear Chain (leaves/wool/cobwebs)
 * - Soul Gravestone (death coordinate vault, void clamping, particle beacon, Grave Key HUD & teleport)
 * - Magnetic Drops (gentle pickup pull for items near player)
 */
export function buildAllHarvestScriptJs(config: AllHarvestConfig): string {
  const safeCfg = {
    enableVeinMiner: Boolean(config.enableVeinMiner),
    enableTreeChopper: Boolean(config.enableTreeChopper),
    enableAutoReplant: Boolean(config.enableAutoReplant),
    enableFastLeafDecay: Boolean(config.enableFastLeafDecay),
    enableCropSweeper: Boolean(config.enableCropSweeper),
    enableShearChain: Boolean(config.enableShearChain),
    enableGravestone: Boolean(config.enableGravestone),
    allowGraveTeleport: Boolean(config.allowGraveTeleport),
    enableAutoSmelt: Boolean(config.enableAutoSmelt),
    enableMagnetDrops: Boolean(config.enableMagnetDrops),
    alwaysMagnet: Boolean(config.alwaysMagnet),
    requireSneak: Boolean(config.requireSneak),
    respectDurability: Boolean(config.respectDurability),
    maxVeinBlocks: Math.max(4, Math.min(64, Math.round(config.maxVeinBlocks))),
    maxTreeBlocks: Math.max(8, Math.min(96, Math.round(config.maxTreeBlocks))),
    cropRadius: Math.max(1, Math.min(4, Math.round(config.cropRadius))),
    magnetRadius: Math.max(3, Math.min(12, Math.round(config.magnetRadius))),
  };

  return `import { world, system, ItemStack, EquipmentSlot } from "@minecraft/server";

const CONFIG = ${JSON.stringify(safeCfg, null, 2)};
const OMNI_ID = "${OMNI_HARVESTER_ID}";
const GRAVE_KEY_ID = "${GRAVE_KEY_ID}";
const MAGNET_CHARM_ID = "${MAGNET_CHARM_ID}";
const GRAVESTONE_ID = "${GRAVESTONE_BLOCK_ID}";
const GRAVE_PROP = "blocksmith:last_grave";

const ORES = new Set(${JSON.stringify(ORE_BLOCK_IDS)});
const LOG_TO_SAPLING = ${JSON.stringify(LOG_TO_SAPLING)};
const SMELT_MAP = ${JSON.stringify(AUTO_SMELT_MAP)};
const CROP_STATES = ${JSON.stringify(CROP_MATURE_STATES)};

const activePlayers = new Set();
const pendingGraveKey = new Set();

function isPickaxe(id) {
  return id === OMNI_ID || id.endsWith("_pickaxe");
}

function isAxe(id) {
  return id === OMNI_ID || id.endsWith("_axe");
}

function isHoe(id) {
  return id === OMNI_ID || id.endsWith("_hoe");
}

function isShears(id) {
  return id === "minecraft:shears";
}

function isOre(id) {
  return ORES.has(id) || id.includes("redstone_ore");
}

function normalizeOreKey(id) {
  return id.replace("lit_", "");
}

function isLog(id) {
  return Object.prototype.hasOwnProperty.call(LOG_TO_SAPLING, id) || id.endsWith("_log") || id.endsWith("_stem");
}

function isLeaf(id) {
  return id.endsWith("_leaves") || id.endsWith("_leaves2");
}

function getMainHandItem(player) {
  try {
    const eq = player.getComponent("equippable");
    return eq ? eq.getEquipment(EquipmentSlot.Mainhand) : undefined;
  } catch {
    return undefined;
  }
}

function damageTool(player, blocksBroken) {
  if (!CONFIG.respectDurability || blocksBroken <= 0) return;
  try {
    const eq = player.getComponent("equippable");
    if (!eq) return;
    const item = eq.getEquipment(EquipmentSlot.Mainhand);
    if (!item) return;
    const dur = item.getComponent("durability");
    if (!dur) return;
    const nextDamage = Math.min(dur.maxDurability, dur.damage + blocksBroken);
    dur.damage = nextDamage;
    eq.setEquipment(EquipmentSlot.Mainhand, nextDamage >= dur.maxDurability ? undefined : item);
  } catch {
    // Ignore creative / unbreakable items
  }
}

function hasMagnetCharm(player) {
  if (CONFIG.alwaysMagnet) return true;
  try {
    const inv = player.getComponent("inventory")?.container;
    if (!inv) return false;
    for (let i = 0; i < inv.size; i++) {
      const s = inv.getItem(i);
      if (s && s.typeId === MAGNET_CHARM_ID) return true;
    }
  } catch {
    return false;
  }
  return false;
}

function safePosKey(x, y, z) {
  return x + "," + y + "," + z;
}

function findConnected(dimension, origin, matcher, maxCount, includeDiag) {
  const visited = new Set([safePosKey(origin.x, origin.y, origin.z)]);
  const queue = [{ x: origin.x, y: origin.y, z: origin.z }];
  const found = [];

  while (queue.length > 0 && found.length < maxCount) {
    const cur = queue.shift();
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dz = -1; dz <= 1; dz++) {
          if (dx === 0 && dy === 0 && dz === 0) continue;
          if (!includeDiag && Math.abs(dx) + Math.abs(dy) + Math.abs(dz) > 1) continue;
          const nx = cur.x + dx;
          const ny = cur.y + dy;
          const nz = cur.z + dz;
          const k = safePosKey(nx, ny, nz);
          if (visited.has(k)) continue;
          visited.add(k);
          let b;
          try {
            b = dimension.getBlock({ x: nx, y: ny, z: nz });
          } catch {
            continue;
          }
          if (!b || b.isAir) continue;
          if (matcher(b.typeId)) {
            found.push({ x: nx, y: ny, z: nz, typeId: b.typeId });
            queue.push({ x: nx, y: ny, z: nz });
            if (found.length >= maxCount) return found;
          }
        }
      }
    }
  }
  return found;
}

function breakBlockSmart(dimension, pos, typeId, allowSmelt) {
  const loc = { x: pos.x + 0.5, y: pos.y + 0.5, z: pos.z + 0.5 };
  if (allowSmelt && CONFIG.enableAutoSmelt && SMELT_MAP[typeId]) {
    const smelt = SMELT_MAP[typeId];
    try {
      dimension.runCommandAsync("setblock " + pos.x + " " + pos.y + " " + pos.z + " air replace");
      dimension.spawnItem(new ItemStack(smelt.item, smelt.count), loc);
      dimension.spawnParticle("minecraft:basic_flame_particle", loc);
      return true;
    } catch {
      return false;
    }
  }
  try {
    dimension.runCommandAsync("setblock " + pos.x + " " + pos.y + " " + pos.z + " air destroy");
    return true;
  } catch {
    return false;
  }
}

function formatBearing(from, to) {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  const angle = ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360;
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return dirs[Math.round(angle / 45) % 8];
}

world.afterEvents.playerBreakBlock.subscribe((ev) => {
  const { player, block, brokenBlockPermutation, itemStackBeforeBreak } = ev;
  if (!player || activePlayers.has(player.id)) return;

  const blockId = brokenBlockPermutation?.type?.id || "";
  if (!blockId) return;

  const toolId = itemStackBeforeBreak ? itemStackBeforeBreak.typeId : "";
  const dim = block.dimension;
  const origin = { x: block.location.x, y: block.location.y, z: block.location.z };
  const sneakOk = !CONFIG.requireSneak || player.isSneaking;

  // 1. Vein Miner (ores)
  if (CONFIG.enableVeinMiner && sneakOk && isOre(blockId) && isPickaxe(toolId)) {
    activePlayers.add(player.id);
    const targetNorm = normalizeOreKey(blockId);
    const vein = findConnected(
      dim,
      origin,
      (id) => normalizeOreKey(id) === targetNorm,
      CONFIG.maxVeinBlocks - 1,
      true
    );
    let broken = 0;
    if (CONFIG.enableAutoSmelt && SMELT_MAP[blockId]) {
      const s = SMELT_MAP[blockId];
      try {
        dim.spawnItem(new ItemStack(s.item, s.count), { x: origin.x + 0.5, y: origin.y + 0.5, z: origin.z + 0.5 });
      } catch {
        // Ignore
      }
    }
    for (const p of vein) {
      if (breakBlockSmart(dim, p, p.typeId, true)) {
        broken++;
        try {
          dim.spawnParticle("minecraft:crit_particle", { x: p.x + 0.5, y: p.y + 0.5, z: p.z + 0.5 });
        } catch {
          // Ignore
        }
      }
    }
    if (broken > 0) {
      damageTool(player, broken);
      player.onScreenDisplay.setActionBar(
        "§bAllHarvest §7· §fVein Mined §e" + (broken + 1) + "×" + (CONFIG.enableAutoSmelt && SMELT_MAP[blockId] ? " §6(Auto-Smelt)" : "")
      );
    }
    system.runTimeout(() => activePlayers.delete(player.id), 2);
    return;
  }

  // 2. Tree Chopper + Auto-Replant + Fast Leaf Decay
  if (CONFIG.enableTreeChopper && sneakOk && isLog(blockId) && isAxe(toolId)) {
    activePlayers.add(player.id);
    const logs = findConnected(dim, origin, (id) => id === blockId, CONFIG.maxTreeBlocks - 1, true);
    let felled = 0;
    for (const p of logs) {
      if (breakBlockSmart(dim, p, p.typeId, false)) felled++;
    }
    if (CONFIG.enableFastLeafDecay && felled > 0) {
      const leafSearch = findConnected(dim, { x: origin.x, y: origin.y + 2, z: origin.z }, isLeaf, 36, false);
      for (const lp of leafSearch) {
        breakBlockSmart(dim, lp, lp.typeId, false);
      }
    }
    if (CONFIG.enableAutoReplant) {
      const sapling = LOG_TO_SAPLING[blockId];
      if (sapling) {
        system.runTimeout(() => {
          try {
            const below = dim.getBlock({ x: origin.x, y: origin.y - 1, z: origin.z });
            const base = dim.getBlock(origin);
            if (base && base.isAir && below && (below.typeId.includes("dirt") || below.typeId.includes("grass") || below.typeId.includes("nylium") || below.typeId.includes("moss"))) {
              base.setType(sapling);
            }
          } catch {
            // Ignore replant edge cases
          }
        }, 4);
      }
    }
    if (felled > 0) {
      damageTool(player, felled);
      player.onScreenDisplay.setActionBar(
        "§aAllHarvest §7· §fFelled §e" + (felled + 1) + " logs" + (CONFIG.enableAutoReplant ? " §7(Replanted)" : "")
      );
    }
    system.runTimeout(() => activePlayers.delete(player.id), 3);
    return;
  }

  // 3. Crop Sweeper + Auto-Replant
  if (CONFIG.enableCropSweeper && CROP_STATES[blockId] && (isHoe(toolId) || toolId === "" || player.isSneaking)) {
    const spec = CROP_STATES[blockId];
    activePlayers.add(player.id);
    const r = CONFIG.cropRadius;
    let swept = 0;
    for (let dx = -r; dx <= r; dx++) {
      for (let dz = -r; dz <= r; dz++) {
        const cx = origin.x + dx;
        const cz = origin.z + dz;
        if (dx === 0 && dz === 0) {
          if (CONFIG.enableAutoReplant) {
            system.runTimeout(() => {
              try {
                dim.runCommandAsync("setblock " + cx + " " + origin.y + " " + cz + " " + blockId + ' ["' + spec.state + '"=0] replace');
              } catch {
                // Ignore
              }
            }, 3);
          }
          continue;
        }
        try {
          const b = dim.getBlock({ x: cx, y: origin.y, z: cz });
          if (!b || b.typeId !== blockId) continue;
          const age = b.permutation.getState(spec.state);
          if (typeof age === "number" && age >= spec.maxAge) {
            dim.runCommandAsync("setblock " + cx + " " + origin.y + " " + cz + " air destroy");
            swept++;
            if (CONFIG.enableAutoReplant) {
              system.runTimeout(() => {
                try {
                  dim.runCommandAsync("setblock " + cx + " " + origin.y + " " + cz + " " + blockId + ' ["' + spec.state + '"=0] replace');
                } catch {
                  // Ignore
                }
              }, 4);
            }
          }
        } catch {
          // Ignore unloaded chunk
        }
      }
    }
    if (swept > 0) {
      damageTool(player, Math.ceil(swept / 2));
      player.onScreenDisplay.setActionBar("§eAllHarvest §7· §fHarvested §a" + (swept + 1) + " crops");
    }
    system.runTimeout(() => activePlayers.delete(player.id), 3);
    return;
  }

  // 4. Shear Chain (leaves / wool / cobweb)
  if (CONFIG.enableShearChain && sneakOk && isShears(toolId) && (isLeaf(blockId) || blockId.endsWith("_wool") || blockId === "minecraft:web")) {
    activePlayers.add(player.id);
    const linked = findConnected(dim, origin, (id) => id === blockId, 24, false);
    let cleared = 0;
    for (const p of linked) {
      if (breakBlockSmart(dim, p, p.typeId, false)) cleared++;
    }
    if (cleared > 0) {
      damageTool(player, cleared);
      player.onScreenDisplay.setActionBar("§dAllHarvest §7· §fSheared §e" + (cleared + 1) + " blocks");
    }
    system.runTimeout(() => activePlayers.delete(player.id), 2);
  }
});

// 5. Death Gravestone + Void Safety + Soul Grave Key
if (CONFIG.enableGravestone) {
  world.afterEvents.entityDie.subscribe((ev) => {
    const dead = ev.deadEntity;
    if (!dead || dead.typeId !== "minecraft:player") return;
    const dim = dead.dimension;
    const dimId = dim.id.toLowerCase();
    const minY = dimId.includes("the_end") || dimId.includes("nether") ? 2 : -62;
    const gx = Math.floor(dead.location.x);
    const rawY = Math.floor(dead.location.y);
    const gy = Math.max(minY, Math.min(dimId.includes("nether") ? 124 : 318, rawY));
    const gz = Math.floor(dead.location.z);
    const clampedVoid = rawY < minY;

    const record = { x: gx, y: gy, z: gz, dim: dim.id, t: Date.now() };
    try {
      dead.setDynamicProperty(GRAVE_PROP, JSON.stringify(record));
    } catch {
      // Ignore
    }
    pendingGraveKey.add(dead.id);

    system.runTimeout(() => {
      try {
        if (clampedVoid) {
          dim.runCommandAsync("setblock " + gx + " " + (gy - 1) + " " + gz + " minecraft:obsidian replace");
        }
        const spot = dim.getBlock({ x: gx, y: gy, z: gz });
        if (spot) {
          spot.setType(GRAVESTONE_ID);
        }
        dim.spawnParticle("minecraft:soul_particle", { x: gx + 0.5, y: gy + 1.2, z: gz + 0.5 });
      } catch {
        // Ignore unloaded area
      }
    }, 2);
  });

  world.afterEvents.playerSpawn.subscribe((ev) => {
    const { player } = ev;
    if (!pendingGraveKey.has(player.id)) return;
    pendingGraveKey.delete(player.id);

    try {
      const raw = player.getDynamicProperty(GRAVE_PROP);
      if (typeof raw !== "string") return;
      const g = JSON.parse(raw);
      const inv = player.getComponent("inventory")?.container;
      if (inv) {
        inv.addItem(new ItemStack(GRAVE_KEY_ID, 1));
      }
      player.sendMessage("§b[Soul Grave] §fMarked at §e" + g.x + ", " + g.y + ", " + g.z + " §7— use your Soul Grave Key to track it!");
    } catch {
      // Ignore
    }
  });
}

// Item Use: Omni-Harvester status readout + Grave Key distance / teleport
world.afterEvents.itemUse.subscribe((ev) => {
  const { source: player, itemStack } = ev;
  if (!player || !itemStack) return;

  if (itemStack.typeId === OMNI_HARVESTER_ID) {
    const activeList = [];
    if (CONFIG.enableVeinMiner) activeList.push("Vein");
    if (CONFIG.enableTreeChopper) activeList.push("Tree");
    if (CONFIG.enableCropSweeper) activeList.push("Crop");
    if (CONFIG.enableAutoSmelt) activeList.push("Smelt");
    if (CONFIG.enableMagnetDrops) activeList.push("Magnet");
    player.onScreenDisplay.setActionBar(
      "§bOmni-Harvester §7· §f" + activeList.join(" · ") + (CONFIG.requireSneak ? " §7(Sneak+Mine)" : " §a(Always On)")
    );
    return;
  }

  if (itemStack.typeId === GRAVE_KEY_ID) {
    try {
      const raw = player.getDynamicProperty(GRAVE_PROP);
      if (typeof raw !== "string") {
        player.onScreenDisplay.setActionBar("§7No active gravestone saved.");
        return;
      }
      const g = JSON.parse(raw);
      const dist = Math.round(Math.hypot(g.x - player.location.x, g.y - player.location.y, g.z - player.location.z));
      const dir = formatBearing(player.location, g);
      if (CONFIG.allowGraveTeleport && player.isSneaking) {
        const targetDim = world.getDimension(g.dim);
        player.teleport({ x: g.x + 0.5, y: g.y + 1, z: g.z + 0.5 }, { dimension: targetDim });
        player.onScreenDisplay.setActionBar("§bSoul Grave §7· §aTeleported to your gravestone!");
        try {
          targetDim.spawnParticle("minecraft:soul_particle", { x: g.x + 0.5, y: g.y + 1.2, z: g.z + 0.5 });
        } catch {
          // Ignore
        }
        return;
      }
      player.onScreenDisplay.setActionBar(
        "§bGrave §7· §e" + g.x + ", " + g.y + ", " + g.z + " §7(" + dist + "m " + dir + ")" + (CONFIG.allowGraveTeleport ? " §8| Sneak+Tap to TP" : "")
      );
    } catch {
      player.onScreenDisplay.setActionBar("§7Could not read gravestone coordinates.");
    }
  }
});

// 6. Magnetic Drops loop (gentle pull for items near player)
if (CONFIG.enableMagnetDrops) {
  system.runInterval(() => {
    for (const player of world.getPlayers()) {
      if (!hasMagnetCharm(player)) continue;
      const loc = player.location;
      let items;
      try {
        items = player.dimension.getEntities({
          type: "minecraft:item",
          location: loc,
          maxDistance: CONFIG.magnetRadius,
        });
      } catch {
        continue;
      }
      for (const item of items) {
        try {
          const dx = loc.x - item.location.x;
          const dy = loc.y + 0.5 - item.location.y;
          const dz = loc.z - item.location.z;
          const d = Math.hypot(dx, dy, dz);
          if (d > 0.65 && d <= CONFIG.magnetRadius) {
            const step = Math.min(0.45, d * 0.25);
            item.teleport({
              x: item.location.x + (dx / d) * step,
              y: item.location.y + (dy / d) * step,
              z: item.location.z + (dz / d) * step,
            });
          }
        } catch {
          // Item may have just been picked up
        }
      }
    }
  }, 4);
}
`;
}

function buildItemJson(spec: AllHarvestRecipeSpec, iconKey: string, category: string): object {
  const isOmni = spec.id === 'omni_harvester';
  const components: Record<string, unknown> = {
    'minecraft:icon': {
      textures: {
        default: iconKey,
      },
    },
    'minecraft:display_name': {
      value: `${spec.id === 'grave_key' ? '§b' : isOmni ? '§6' : '§e'}${spec.name}`,
    },
    'minecraft:max_stack_size': isOmni || spec.id === 'grave_key' || spec.id === 'magnet_charm' ? 1 : 64,
    'minecraft:hand_equipped': isOmni,
  };

  if (isOmni) {
    components['minecraft:durability'] = { max_durability: 1561 };
    components['minecraft:damage'] = 6;
    components['minecraft:digger'] = {
      use_efficiency: true,
      destroy_speeds: [
        { block: { tags: "q.any_tag('stone', 'metal', 'diamond_pick_destructible', 'iron_pick_destructible', 'wood', 'log', 'plant')" }, speed: 9 },
        ...ORE_BLOCK_IDS.slice(0, 12).map((b) => ({ block: b, speed: 10 })),
        { block: 'minecraft:dirt', speed: 8 },
        { block: 'minecraft:grass', speed: 8 },
        { block: 'minecraft:sand', speed: 8 },
      ],
    };
  }

  return {
    format_version: '1.20.80',
    'minecraft:item': {
      description: {
        identifier: spec.itemId,
        menu_category: { category },
      },
      components,
    },
  };
}

function buildGravestoneBlockJson(formatVersion: string): object {
  return {
    format_version: formatVersion,
    'minecraft:block': {
      description: {
        identifier: GRAVESTONE_BLOCK_ID,
        menu_category: { category: 'construction' },
      },
      components: {
        'minecraft:destructible_by_mining': { seconds_to_destroy: 2.5 },
        'minecraft:destructible_by_explosion': { explosion_resistance: 1200 },
        'minecraft:light_emission': 7,
        'minecraft:material_instances': {
          '*': { texture: 'blocksmith_gravestone_side', render_method: 'opaque' },
          up: { texture: 'blocksmith_gravestone_top', render_method: 'opaque' },
          down: { texture: 'blocksmith_gravestone_bottom', render_method: 'opaque' },
          north: { texture: 'blocksmith_gravestone_front', render_method: 'opaque' },
          south: { texture: 'blocksmith_gravestone_front', render_method: 'opaque' },
        },
        'minecraft:geometry': {
          identifier: 'minecraft:geometry.full_block',
        },
      },
    },
  };
}

export async function buildAllHarvestMcAddon(
  config: AllHarvestConfig,
  assets: AllHarvestAssets
): Promise<BuiltAllHarvestAddon> {
  if (!assets.omniHarvesterIcon?.length || !assets.graveKeyIcon?.length || !assets.magnetCharmIcon?.length) {
    throw new Error('Missing or empty item icon bytes for AllHarvest add-on.');
  }
  if (!assets.gravestoneTextures.front?.length || !assets.gravestoneTextures.top?.length) {
    throw new Error('Missing or empty gravestone block textures.');
  }

  const profile = getCompatProfile(config.compat);
  const cleanName = config.packName.trim() || 'AllHarvest & Graves QoL';
  const slug = sanitizeSlug(cleanName, 'allharvest_qol');
  const scriptApiVersion = profile.id === 'bedrock121' ? '1.11.0' : '1.10.0';

  const rpHeaderUuid = makeUuid(`allharvest-rp-hdr:${cleanName}`);
  const rpModuleUuid = makeUuid(`allharvest-rp-mod:${cleanName}`);
  const bpHeaderUuid = makeUuid(`allharvest-bp-hdr:${cleanName}`);
  const bpDataUuid = makeUuid(`allharvest-bp-data:${cleanName}`);
  const bpScriptUuid = makeUuid(`allharvest-bp-script:${cleanName}`);

  const desc = 'All-in-one Vein Miner, Tree Chopper, Auto-Replant, Magnet Drops & Soul Gravestones. Zero player.json conflicts.';

  const rpManifest = {
    format_version: 2,
    header: {
      name: `${cleanName} RP`,
      description: desc,
      uuid: rpHeaderUuid,
      version: [1, 0, 0],
      min_engine_version: [...profile.minEngineVersion],
    },
    modules: [
      {
        type: 'resources',
        uuid: rpModuleUuid,
        version: [1, 0, 0],
      },
    ],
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
      {
        type: 'data',
        uuid: bpDataUuid,
        version: [1, 0, 0],
      },
      {
        type: 'script',
        language: 'javascript',
        uuid: bpScriptUuid,
        entry: 'scripts/main.js',
        version: [1, 0, 0],
      },
    ],
    dependencies: [
      {
        uuid: rpHeaderUuid,
        version: [1, 0, 0],
      },
      {
        module_name: '@minecraft/server',
        version: scriptApiVersion,
      },
    ],
  };

  const zip = new JSZip();

  // Manifests & Pack icons
  zip.file('behavior_pack/manifest.json', JSON.stringify(bpManifest, null, 2));
  zip.file('resource_pack/manifest.json', JSON.stringify(rpManifest, null, 2));
  const packIcon = assets.packIconBytes ?? assets.omniHarvesterIcon;
  zip.file('behavior_pack/pack_icon.png', packIcon);
  zip.file('resource_pack/pack_icon.png', packIcon);

  // Script
  const mainJs = buildAllHarvestScriptJs(config);
  zip.file('behavior_pack/scripts/main.js', mainJs);

  // Items
  const itemSpecs = ALL_HARVEST_ITEMS.filter((s) => s.id !== 'gravestone');
  for (const spec of itemSpecs) {
    const iconKey = `blocksmith_${spec.id}`;
    const cat = spec.id === 'omni_harvester' ? 'equipment' : 'items';
    zip.file(`behavior_pack/items/${spec.id}.json`, JSON.stringify(buildItemJson(spec, iconKey, cat), null, 2));
  }

  // Block: Soul Gravestone
  zip.file(
    'behavior_pack/blocks/gravestone.json',
    JSON.stringify(buildGravestoneBlockJson(profile.paintingBlockFormatVersion), null, 2)
  );

  // Recipes
  let recipeCount = 0;
  if (config.enableCrafting) {
    for (const spec of ALL_HARVEST_ITEMS) {
      const recipeJson = {
        format_version: '1.12.0',
        'minecraft:recipe_shaped': {
          description: { identifier: `${ALL_HARVEST_NAMESPACE}:recipe_${spec.id}` },
          tags: ['crafting_table'],
          pattern: [...spec.pattern],
          key: Object.fromEntries(Object.entries(spec.key).map(([k, v]) => [k, { item: v }])),
          result: { item: spec.itemId, count: spec.count },
        },
      };
      zip.file(`behavior_pack/recipes/${spec.id}.json`, JSON.stringify(recipeJson, null, 2));
      recipeCount++;
    }
  }

  // Textures & Atlases
  zip.file('resource_pack/textures/items/blocksmith_omni_harvester.png', assets.omniHarvesterIcon);
  zip.file('resource_pack/textures/items/blocksmith_grave_key.png', assets.graveKeyIcon);
  zip.file('resource_pack/textures/items/blocksmith_magnet_charm.png', assets.magnetCharmIcon);

  zip.file('resource_pack/textures/blocks/blocksmith_gravestone_top.png', assets.gravestoneTextures.top);
  zip.file('resource_pack/textures/blocks/blocksmith_gravestone_front.png', assets.gravestoneTextures.front);
  zip.file('resource_pack/textures/blocks/blocksmith_gravestone_side.png', assets.gravestoneTextures.side);
  zip.file('resource_pack/textures/blocks/blocksmith_gravestone_bottom.png', assets.gravestoneTextures.bottom);

  const itemTextureJson = {
    resource_pack_name: cleanName,
    texture_name: 'atlas.items',
    texture_data: {
      blocksmith_omni_harvester: { textures: 'textures/items/blocksmith_omni_harvester' },
      blocksmith_grave_key: { textures: 'textures/items/blocksmith_grave_key' },
      blocksmith_magnet_charm: { textures: 'textures/items/blocksmith_magnet_charm' },
    },
  };
  zip.file('resource_pack/textures/item_texture.json', JSON.stringify(itemTextureJson, null, 2));

  const terrainTextureJson = {
    resource_pack_name: cleanName,
    texture_name: 'atlas.terrain',
    padding: 8,
    num_mip_levels: 4,
    texture_data: {
      blocksmith_gravestone_top: { textures: 'textures/blocks/blocksmith_gravestone_top' },
      blocksmith_gravestone_front: { textures: 'textures/blocks/blocksmith_gravestone_front' },
      blocksmith_gravestone_side: { textures: 'textures/blocks/blocksmith_gravestone_side' },
      blocksmith_gravestone_bottom: { textures: 'textures/blocks/blocksmith_gravestone_bottom' },
    },
  };
  zip.file('resource_pack/textures/terrain_texture.json', JSON.stringify(terrainTextureJson, null, 2));

  // Lang
  const langLines = [
    `pack.name=${cleanName}`,
    `pack.description=${desc}`,
    `item.${OMNI_HARVESTER_ID}.name=§6Omni-Harvester`,
    `item.${GRAVE_KEY_ID}.name=§bSoul Grave Key`,
    `item.${MAGNET_CHARM_ID}.name=§eMagnet Charm`,
    `tile.${GRAVESTONE_BLOCK_ID}.name=Soul Gravestone`,
  ];
  zip.file('resource_pack/texts/en_US.lang', langLines.join('\n') + '\n');
  zip.file('resource_pack/texts/languages.json', JSON.stringify(['en_US']));

  // Instructions
  zip.file(
    'INSTALL_INSTRUCTIONS.txt',
    [
      `${cleanName} — Survival QoL .mcaddon`,
      `Compatibility: ${profile.label} (min_engine_version ${profile.minEngineVersion.join('.')})`,
      '',
      '1. Import the .mcaddon file into Minecraft Bedrock / MCPE.',
      '2. Activate BOTH Behavior Pack and Resource Pack in your world settings.',
      '3. Zero player.json overrides & zero Beta API toggles required!',
      '',
      'Controls:',
      config.requireSneak
        ? '- Sneak + Mine ores/trees/leaves to chain-harvest.'
        : '- Mine ores/trees/leaves to chain-harvest automatically.',
      '- Break mature crops to sweep the patch & auto-replant.',
      '- Craft Omni-Harvester, Soul Grave Key, Magnet Charm & Soul Gravestone at a crafting table.',
      '',
      'Quick /give commands:',
      ...ALL_HARVEST_ITEMS.map((i) => `- /give @s ${i.itemId}`),
    ].join('\n')
  );

  const bytes = await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/octet-stream' });

  return {
    filename: `${slug}.mcaddon`,
    bytes,
    blob,
    moduleCount: countEnabledModules(config),
    itemCount: 3,
    recipeCount,
    hasGravestoneBlock: true,
    compat: config.compat,
    commands: ALL_HARVEST_ITEMS.map((s) => ({
      id: s.id,
      name: s.name,
      itemId: s.itemId,
      giveCommand: `/give @s ${s.itemId}`,
    })),
  };
}
