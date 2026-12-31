import JSZip from 'jszip';
import { getCompatProfile, type GameCompatMode } from './compat';
import { sanitizeSlug } from './mcfunction';
import type {
  PaintingFitMode,
  PaintingFrameMode,
  PaintingResolution,
  PaintingStyleMode,
} from './paintings';

export interface CustomPaintingEntry {
  id: string;
  name: string;
  /** Width in Minecraft blocks (1..4). */
  blocksW: number;
  /** Height in Minecraft blocks (1..4). */
  blocksH: number;
  imageUrl: string;
  imageLabel: string;
  fit: PaintingFitMode;
  style: PaintingStyleMode;
  frame: PaintingFrameMode;
  matteColor: string;
}

export interface StandalonePaintingAsset {
  entryId: string;
  /** Full seamless PNG texture: (blocksW * tilePx) × ((blocksH + 1) * tilePx). */
  textureBytes: Uint8Array;
  /** Framed 64×64 square item icon PNG for hotbar & Creative inventory. */
  iconBytes: Uint8Array;
}

export interface CustomPaintingAddonOptions {
  packName: string;
  description?: string;
  resolution: PaintingResolution;
  entries: CustomPaintingEntry[];
  assets: StandalonePaintingAsset[];
  iconBytes?: Uint8Array;
  /** Target compatibility mode ('universal' targets Bedrock 1.20.80+, 'bedrock121' targets 1.21+). */
  compat?: GameCompatMode;
}

export interface BuiltCustomPaintingAddon {
  filename: string;
  bytes: Uint8Array;
  blob: Blob;
  paintingCount: number;
  tilePx: number;
  compat: GameCompatMode;
  commands: { paintingId: string; name: string; itemId: string; entityId: string; giveCommand: string }[];
}

export type WallFace = 'North' | 'South' | 'East' | 'West';

export interface WallPlacementResult {
  location: { x: number; y: number; z: number };
  /** Bedrock entity yaw in degrees so local front (-Z) points OUT away from the wall. */
  yaw: number;
  /** Unit outward normal vector pointing from the wall into the room toward the player. */
  normal: { x: number; y: number; z: number };
}

export const CUSTOM_PAINTING_SIZES: { label: string; w: number; h: number }[] = [
  { label: '1×1', w: 1, h: 1 },
  { label: '2×1', w: 2, h: 1 },
  { label: '1×2', w: 1, h: 2 },
  { label: '2×2', w: 2, h: 2 },
  { label: '3×2', w: 3, h: 2 },
  { label: '4×2', w: 4, h: 2 },
  { label: '4×3', w: 4, h: 3 },
  { label: '4×4', w: 4, h: 4 },
];

export const CUSTOM_PAINTING_NAMESPACE = 'blocksmith';
export const PAINTING_RENDER_CONTROLLER_ID = 'controller.render.blocksmith_painting';

/** Tiny offset from the wall surface to eliminate z-fighting flicker against solid blocks. */
export const WALL_SURFACE_CLEARANCE = 0.008;

function deterministicUuid(seedText: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < seedText.length; i++) {
    const ch = seedText.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193);
    h2 = Math.imul(h2 ^ (ch + i * 17), 0x85ebca6b);
  }
  const hex = (n: number, len: number) => (n >>> 0).toString(16).padStart(len, '0').slice(-len);
  return `${hex(h1, 8)}-${hex(h2, 4)}-4${hex(h1 ^ h2, 3)}-8${hex((h1 >>> 5) ^ h2, 3)}-${hex(h1 * 31, 6)}${hex(h2 * 13, 6)}`;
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

/** Ensures every custom painting receives a unique, valid Bedrock identifier slug. */
export function assignUniquePaintingSlugs(entries: CustomPaintingEntry[]): Map<string, string> {
  const used = new Set<string>();
  const map = new Map<string, string>();
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    const base = sanitizeSlug(entry.name || entry.imageLabel, `painting_${i + 1}`).slice(0, 28);
    let candidate = base || `painting_${i + 1}`;
    let suffix = 2;
    while (used.has(candidate)) {
      candidate = `${base.slice(0, 24)}_${suffix}`;
      suffix++;
    }
    used.add(candidate);
    map.set(entry.id, candidate);
  }
  return map;
}

export function getPaintingGeometryId(blocksW: number, blocksH: number): string {
  return `geometry.blocksmith_painting_${blocksW}x${blocksH}`;
}

/**
 * Pure wall-mount placement math verified against Bedrock's official yaw convention:
 * - Entity model front face is authored on local North (-Z) with its back at local z = 0.
 * - At entity yaw = 0°, local front (-Z) faces World South (+Z).
 * - At entity yaw = 90°, local front (-Z) faces World West (-X).
 * - At entity yaw = 180°, local front (-Z) faces World North (-Z).
 * - At entity yaw = -90°, local front (-Z) faces World East (+X).
 *
 * Therefore, tapping any vertical wall face places the painting flush on that surface
 * with its artwork facing strictly OUT toward the player (never backwards!).
 */
export function computePaintingWallPlacement(
  block: { x: number; y: number; z: number },
  face: WallFace,
  blocksW: number,
  _blocksH: number
): WallPlacementResult {
  const evenOffset = blocksW % 2 === 0 ? 0.5 : 0;
  const eps = WALL_SURFACE_CLEARANCE;

  switch (face) {
    case 'South':
      return {
        location: { x: block.x + 0.5 + evenOffset, y: block.y, z: block.z + 1 + eps },
        yaw: 0,
        normal: { x: 0, y: 0, z: 1 },
      };
    case 'West':
      return {
        location: { x: block.x - eps, y: block.y, z: block.z + 0.5 + evenOffset },
        yaw: 90,
        normal: { x: -1, y: 0, z: 0 },
      };
    case 'North':
      return {
        location: { x: block.x + 0.5 - evenOffset, y: block.y, z: block.z - eps },
        yaw: 180,
        normal: { x: 0, y: 0, z: -1 },
      };
    case 'East':
      return {
        location: { x: block.x + 1 + eps, y: block.y, z: block.z + 0.5 - evenOffset },
        yaw: -90,
        normal: { x: 1, y: 0, z: 0 },
      };
  }
}

/**
 * Generates a single seamless W×H-block wall-mounted entity geometry (`format_version: "1.12.0"`).
 * - Front artwork is mapped to the `north` (-Z) face at local z = -1 (1px proud of the wall).
 * - Back (`south`) sits flush at local z = 0 against the wall block.
 * - Backing & thin edges sample strictly inside the bottom backing strip `[2, heightU + 2]`
 *   so zero artwork pixels ever bleed onto the frame back or sides.
 */
export function buildStandalonePaintingGeometry(blocksW: number, blocksH: number) {
  const w = Math.max(1, Math.min(4, Math.round(blocksW)));
  const h = Math.max(1, Math.min(4, Math.round(blocksH)));
  const widthU = w * 16;
  const heightU = h * 16;
  const depthU = 1;
  const totalTexH = heightU + 16;
  const backV = heightU + 2;

  return {
    format_version: '1.12.0',
    'minecraft:geometry': [
      {
        description: {
          identifier: getPaintingGeometryId(w, h),
          texture_width: widthU,
          texture_height: totalTexH,
          visible_bounds_width: Math.max(2, w + 1),
          visible_bounds_height: Math.max(2, h + 1),
          visible_bounds_offset: [0, h * 0.5, 0],
        },
        bones: [
          {
            name: 'painting',
            pivot: [0, 0, 0],
            cubes: [
              {
                // Back sits at local z=0; front artwork sits at local z=-1 pointing outward (-Z)
                origin: [-widthU / 2, 0, -depthU],
                size: [widthU, heightU, depthU],
                uv: {
                  north: { uv: [0, 0], uv_size: [widthU, heightU] },
                  south: { uv: [2, backV], uv_size: [12, 12] },
                  east: { uv: [2, backV], uv_size: [1, 12] },
                  west: { uv: [2, backV], uv_size: [1, 12] },
                  up: { uv: [2, backV], uv_size: [12, 1] },
                  down: { uv: [2, backV], uv_size: [12, 1] },
                },
              },
            ],
          },
        ],
      },
    ],
  };
}

export function buildPaintingRenderController() {
  return {
    format_version: '1.8.0',
    render_controllers: {
      [PAINTING_RENDER_CONTROLLER_ID]: {
        geometry: 'Geometry.default',
        materials: [{ '*': 'Material.default' }],
        textures: ['Texture.default'],
      },
    },
  };
}

export function buildPaintingClientEntityJson(
  identifier: string,
  slug: string,
  blocksW: number,
  blocksH: number
) {
  return {
    format_version: '1.10.0',
    'minecraft:client_entity': {
      description: {
        identifier,
        materials: {
          default: 'entity_alphatest',
        },
        textures: {
          default: `textures/entity/blocksmith_painting_${slug}`,
        },
        geometry: {
          default: getPaintingGeometryId(blocksW, blocksH),
        },
        render_controllers: [PAINTING_RENDER_CONTROLLER_ID],
      },
    },
  };
}

export function buildPaintingBehaviorEntityJson(
  identifier: string,
  slug: string,
  blocksW: number,
  blocksH: number
) {
  // Generous yet non-intrusive punch target along the center of the mounted painting
  const hitWidth =
    blocksW === 1 ? 0.85 : Math.min(1.5, Math.max(0.95, Number((blocksW * 0.5).toFixed(2))));
  const hitHeight = Math.max(0.9, blocksH);

  return {
    format_version: '1.20.0',
    'minecraft:entity': {
      description: {
        identifier,
        is_spawnable: false,
        is_summonable: true,
        is_experimental: false,
      },
      components: {
        'minecraft:type_family': {
          family: ['inanimate', 'blocksmith_painting'],
        },
        'minecraft:health': {
          value: 1,
          max: 1,
        },
        'minecraft:collision_box': {
          width: hitWidth,
          height: hitHeight,
        },
        'minecraft:physics': {
          has_gravity: false,
          has_collision: false,
        },
        'minecraft:pushable': {
          is_pushable: false,
          is_pushable_by_piston: false,
        },
        'minecraft:knockback_resistance': {
          value: 1.0,
        },
        'minecraft:persistent': {},
        'minecraft:breathable': {
          total_supply: 15,
          suffocate_time: 0,
          breathes_air: true,
          breathes_water: true,
          breathes_solids: true,
        },
        'minecraft:damage_sensor': {
          triggers: [
            { cause: 'suffocation', deals_damage: false },
            { cause: 'drowning', deals_damage: false },
            { cause: 'fall', deals_damage: false },
            { cause: 'all', deals_damage: true },
          ],
        },
        'minecraft:loot': {
          table: `loot_tables/entities/${slug}.json`,
        },
      },
    },
  };
}

export function buildPaintingLootTableJson(itemId: string) {
  return {
    pools: [
      {
        rolls: 1,
        entries: [
          {
            type: 'item',
            name: itemId,
            weight: 1,
          },
        ],
      },
    ],
  };
}

export function buildPaintingItemJson(
  identifier: string,
  displayName: string,
  iconKey: string,
  compat?: GameCompatMode
) {
  const formatVersion = compat === 'bedrock121' ? '1.21.0' : '1.20.80';
  return {
    format_version: formatVersion,
    'minecraft:item': {
      description: {
        identifier,
        menu_category: {
          category: 'items',
        },
      },
      components: {
        'minecraft:icon': iconKey,
        'minecraft:display_name': {
          value: displayName,
        },
        'minecraft:max_stack_size': 64,
        'minecraft:hand_equipped': false,
      },
    },
  };
}

/**
 * Generates the non-experimental `@minecraft/server` behavior script that:
 * 1. Places each single custom painting item flat against any wall face (N/S/E/W)
 *    with the front artwork facing STRICTLY OUT toward the player.
 * 2. Ignores floor/ceiling taps with a quick action-bar hint.
 * 3. Breaks placed paintings cleanly in 1 hit with break sound & drops the single item back.
 */
export function buildPaintingScriptJs(
  items: { itemId: string; entityId: string; blocksW: number; blocksH: number; name: string }[]
): string {
  const registry: Record<string, { entityId: string; blocksW: number; blocksH: number; name: string }> = {};
  const byEntity: Record<string, { itemId: string; blocksH: number }> = {};
  for (const it of items) {
    registry[it.itemId] = {
      entityId: it.entityId,
      blocksW: it.blocksW,
      blocksH: it.blocksH,
      name: it.name,
    };
    byEntity[it.entityId] = {
      itemId: it.itemId,
      blocksH: it.blocksH,
    };
  }

  return `import { world, system, ItemStack, GameMode } from "@minecraft/server";

const PAINTINGS_BY_ITEM = ${JSON.stringify(registry, null, 2)};
const PAINTINGS_BY_ENTITY = ${JSON.stringify(byEntity, null, 2)};
const WALL_CLEARANCE = ${WALL_SURFACE_CLEARANCE};
const LAST_PLACE_TICK = new Map();

function computeWallPlacement(block, face, blocksW) {
  const evenOffset = blocksW % 2 === 0 ? 0.5 : 0;
  switch (face) {
    case "South":
      return { location: { x: block.x + 0.5 + evenOffset, y: block.y, z: block.z + 1 + WALL_CLEARANCE }, yaw: 0 };
    case "West":
      return { location: { x: block.x - WALL_CLEARANCE, y: block.y, z: block.z + 0.5 + evenOffset }, yaw: 90 };
    case "North":
      return { location: { x: block.x + 0.5 - evenOffset, y: block.y, z: block.z - WALL_CLEARANCE }, yaw: 180 };
    case "East":
      return { location: { x: block.x + 1 + WALL_CLEARANCE, y: block.y, z: block.z + 0.5 - evenOffset }, yaw: -90 };
    default:
      return null;
  }
}

world.beforeEvents.playerInteractWithBlock.subscribe((ev) => {
  const item = ev.itemStack;
  if (!item) return;
  const spec = PAINTINGS_BY_ITEM[item.typeId];
  if (!spec) return;

  // Prevent continuous hold firing twice on mobile touch screens
  if (ev.isFirstEvent === false) {
    ev.cancel = true;
    return;
  }

  const face = ev.blockFace ?? ev.face;
  const placement = computeWallPlacement(ev.block.location, face, spec.blocksW);
  if (!placement) {
    ev.cancel = true;
    const player = ev.player;
    system.run(() => {
      try {
        player.onScreenDisplay.setActionBar("Tap a wall side to hang this painting.");
      } catch {}
    });
    return;
  }

  ev.cancel = true;
  const player = ev.player;
  const dimension = ev.block.dimension;
  const itemId = item.typeId;
  const tickNow = system.currentTick;
  const lastTick = LAST_PLACE_TICK.get(player.id) ?? -100;
  if (tickNow - lastTick < 4) return;
  LAST_PLACE_TICK.set(player.id, tickNow);

  system.run(() => {
    try {
      const entity = dimension.spawnEntity(spec.entityId, placement.location);
      entity.setRotation({ x: 0, y: placement.yaw });
      try {
        dimension.playSound("entity.painting.place", placement.location);
      } catch {}

      let isCreative = false;
      try {
        isCreative = player.getGameMode() === GameMode.creative;
      } catch {}

      if (!isCreative) {
        const inv = player.getComponent("minecraft:inventory");
        const container = inv?.container;
        const slot = player.selectedSlotIndex;
        if (container && slot >= 0) {
          const held = container.getItem(slot);
          if (held && held.typeId === itemId) {
            if (held.amount > 1) {
              held.amount -= 1;
              container.setItem(slot, held);
            } else {
              container.setItem(slot, undefined);
            }
          }
        }
      }
    } catch {}
  });
});

// Clean instant 1-hit removal (no mob red-flash death animation), drops the single painting item
world.afterEvents.entityHitEntity.subscribe((ev) => {
  const target = ev.hitEntity;
  if (!target) return;
  const info = PAINTINGS_BY_ENTITY[target.typeId];
  if (!info) return;

  const damager = ev.damagingEntity;
  const loc = target.location;
  const dim = target.dimension;
  const dropPos = { x: loc.x, y: loc.y + info.blocksH * 0.5, z: loc.z };

  let isCreative = false;
  try {
    if (damager && typeof damager.getGameMode === "function") {
      isCreative = damager.getGameMode() === GameMode.creative;
    }
  } catch {}

  try {
    dim.playSound("entity.painting.break", dropPos);
  } catch {}
  if (!isCreative) {
    try {
      dim.spawnItem(new ItemStack(info.itemId, 1), dropPos);
    } catch {}
  }
  try {
    target.remove();
  } catch {}
});
`;
}

export function buildPaintingAddonManifests(options: {
  packName: string;
  description?: string;
  paintingCount: number;
  compat?: GameCompatMode;
}) {
  const profile = getCompatProfile(options.compat);
  const cleanName = options.packName.trim().slice(0, 48) || 'Hexavora Custom Paintings';
  const desc =
    options.description?.trim().slice(0, 140) ||
    `Adds ${options.paintingCount} standalone wall painting${options.paintingCount === 1 ? '' : 's'} WITHOUT replacing any of the 26 vanilla paintings.`;

  const rpHeaderUuid = makeUuid(`rp-hdr:${cleanName}:${options.paintingCount}`);
  const rpModuleUuid = makeUuid(`rp-mod:${cleanName}:${options.paintingCount}`);
  const bpHeaderUuid = makeUuid(`bp-hdr:${cleanName}:${options.paintingCount}`);
  const bpDataModuleUuid = makeUuid(`bp-data:${cleanName}:${options.paintingCount}`);
  const bpScriptModuleUuid = makeUuid(`bp-script:${cleanName}:${options.paintingCount}`);

  // Stable non-experimental @minecraft/server version (no Beta APIs toggle required!)
  const scriptApiVersion = profile.id === 'bedrock121' ? '1.11.0' : '1.10.0';

  const resourceManifest = {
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

  const behaviorManifest = {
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
        uuid: bpDataModuleUuid,
        version: [1, 0, 0],
      },
      {
        type: 'script',
        language: 'javascript',
        uuid: bpScriptModuleUuid,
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

  return { resourceManifest, behaviorManifest };
}

/**
 * Packages standalone custom paintings into a ready-to-import Bedrock `.mcaddon`:
 * - ONE single painting item per painting (no split block clutter!)
 * - ONE single seamless W×H wall-mounted painting entity facing OUT toward the player
 * - Zero experimental toggles required (uses stable @minecraft/server)
 * - Leaves ALL 26 classic vanilla paintings untouched!
 */
export async function buildCustomPaintingMcAddon(
  options: CustomPaintingAddonOptions
): Promise<BuiltCustomPaintingAddon> {
  const profile = getCompatProfile(options.compat);
  const zip = new JSZip();
  const packSlug = sanitizeSlug(options.packName, 'blocksmith_paintings');
  const tilePx = 16 * options.resolution;
  const slugMap = assignUniquePaintingSlugs(options.entries);

  const { resourceManifest, behaviorManifest } = buildPaintingAddonManifests({
    packName: options.packName,
    description: options.description,
    paintingCount: options.entries.length,
    compat: profile.id,
  });

  const bpFolder = zip.folder('behavior_pack')!;
  const rpFolder = zip.folder('resource_pack')!;

  bpFolder.file('manifest.json', JSON.stringify(behaviorManifest, null, 2));
  rpFolder.file('manifest.json', JSON.stringify(resourceManifest, null, 2));
  rpFolder.file(
    'render_controllers/blocksmith_painting.render_controllers.json',
    JSON.stringify(buildPaintingRenderController(), null, 2)
  );

  if (options.iconBytes && options.iconBytes.length > 0) {
    bpFolder.file('pack_icon.png', options.iconBytes);
    rpFolder.file('pack_icon.png', options.iconBytes);
  }

  const assetLookup = new Map<string, StandalonePaintingAsset>();
  for (const asset of options.assets) {
    assetLookup.set(asset.entryId, asset);
  }

  const generatedGeos = new Set<string>();
  const itemTextureData: Record<string, { textures: string }> = {};
  const langLines: string[] = [];
  const commands: BuiltCustomPaintingAddon['commands'] = [];
  const scriptItems: {
    itemId: string;
    entityId: string;
    blocksW: number;
    blocksH: number;
    name: string;
  }[] = [];

  for (const entry of options.entries) {
    const slug = slugMap.get(entry.id) ?? sanitizeSlug(entry.name, 'painting');
    const asset = assetLookup.get(entry.id);
    if (!asset || !asset.textureBytes || asset.textureBytes.length === 0) {
      throw new Error(
        `Missing rendered painting texture for "${entry.name || entry.id}".`
      );
    }
    if (!asset.iconBytes || asset.iconBytes.length === 0) {
      throw new Error(
        `Missing rendered item icon for "${entry.name || entry.id}".`
      );
    }

    const displayName = entry.name.trim() || 'Custom Painting';
    const itemId = `${CUSTOM_PAINTING_NAMESPACE}:${slug}`;
    const entityId = `${CUSTOM_PAINTING_NAMESPACE}:painting_${slug}`;
    const iconKey = `blocksmith_item_${slug}`;
    const geoKey = `${entry.blocksW}x${entry.blocksH}`;

    if (!generatedGeos.has(geoKey)) {
      generatedGeos.add(geoKey);
      rpFolder.file(
        `models/entity/blocksmith_painting_${geoKey}.geo.json`,
        JSON.stringify(buildStandalonePaintingGeometry(entry.blocksW, entry.blocksH), null, 2)
      );
    }

    // Seamless entity texture + crisp framed item icon thumbnail
    rpFolder.file(`textures/entity/blocksmith_painting_${slug}.png`, asset.textureBytes);
    rpFolder.file(`textures/items/${iconKey}.png`, asset.iconBytes);
    itemTextureData[iconKey] = { textures: `textures/items/${iconKey}` };

    // Client entity definition
    rpFolder.file(
      `entity/${slug}.entity.json`,
      JSON.stringify(
        buildPaintingClientEntityJson(entityId, slug, entry.blocksW, entry.blocksH),
        null,
        2
      )
    );

    // Behavior entity + single-item drop loot table + single painting item
    bpFolder.file(
      `entities/${slug}.json`,
      JSON.stringify(
        buildPaintingBehaviorEntityJson(entityId, slug, entry.blocksW, entry.blocksH),
        null,
        2
      )
    );
    bpFolder.file(
      `loot_tables/entities/${slug}.json`,
      JSON.stringify(buildPaintingLootTableJson(itemId), null, 2)
    );
    bpFolder.file(
      `items/${slug}.json`,
      JSON.stringify(buildPaintingItemJson(itemId, displayName, iconKey, profile.id), null, 2)
    );

    langLines.push(`item.${itemId}.name=${displayName}`);
    langLines.push(`entity.${entityId}.name=${displayName}`);

    scriptItems.push({
      itemId,
      entityId,
      blocksW: entry.blocksW,
      blocksH: entry.blocksH,
      name: displayName,
    });

    commands.push({
      paintingId: entry.id,
      name: displayName,
      itemId,
      entityId,
      giveCommand: `/give @s ${itemId}`,
    });
  }

  bpFolder.file('scripts/main.js', buildPaintingScriptJs(scriptItems));

  rpFolder.file(
    'textures/item_texture.json',
    JSON.stringify(
      {
        resource_pack_name: packSlug,
        texture_name: 'atlas.items',
        texture_data: itemTextureData,
      },
      null,
      2
    )
  );

  rpFolder.file('texts/en_US.lang', langLines.join('\n') + '\n');

  const readmeLines = [
    `${options.packName.trim() || 'Hexavora Custom Paintings'} (Standalone Painting Add-on)`,
    '====================================================================',
    `Compatibility: ${profile.label} (min_engine_version ${profile.minEngineVersion.join('.')})`,
    `New Paintings Added: ${options.entries.length} (1 standalone item per painting!)`,
    `Texture Resolution: ${tilePx}x${tilePx} px per block (${options.resolution}x)`,
    'Vanilla Paintings Replaced: 0 (ALL 26 classic paintings stay untouched!)',
    '',
    'How to install in Minecraft Bedrock:',
    '1. Open the downloaded .mcaddon file and choose Minecraft.',
    '   (On older apps like Crafting and Building that lack script APIs,',
    '    use "Replace Classic 26" mode in Hexavora to export a .mcpack.)',
    '2. Create or edit a world -> activate BOTH the Behavior Pack and Resource Pack.',
    '   (No experimental toggles or Beta APIs needed!)',
    '3. Open Creative Inventory -> Items tab to grab your custom painting item.',
    '   Tap any vertical wall (North, South, East, or West) to hang it flat',
    '   facing straight OUT toward you. Punch once to break and pick it back up!',
    '',
    'Quick Give Commands:',
    ...commands.map((c) => `- ${c.name}: ${c.giveCommand}`),
  ];
  zip.file('README.txt', readmeLines.join('\n') + '\n');

  const bytes = await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
  const blobBytes = new Uint8Array(bytes.byteLength);
  blobBytes.set(bytes);
  const blob = new Blob([blobBytes], { type: 'application/octet-stream' });

  return {
    filename: `${packSlug}_addon.mcaddon`,
    bytes,
    blob,
    paintingCount: options.entries.length,
    tilePx,
    compat: profile.id,
    commands,
  };
}
