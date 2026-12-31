import JSZip from 'jszip';
import { MAX_COMMANDS_PER_FUNCTION, sanitizeNamespace, sanitizeSlug } from './mcfunction';

/**
 * 3-Tier Concentric Floating Hexagonal Mega-Base Generator (Bedrock / MCPE 1.20+ & 1.21+).
 *
 * Uses a **tick-driven scoreboard + invisible armor stand state machine** (`functions/tick.json`)
 * proven to work reliably on Android MCPE / iOS / Windows Bedrock 1.20+ & 1.21+ even at
 * 4-chunk simulation distance:
 * - ONE command (`/function hexbase_final`) spawns a gold-block-anchored invisible armor stand
 *   and loads 4 quadrant waves sequentially (`NW -> NE -> SW -> SE`).
 * - Waits 45 game ticks (~2.25s) AFTER adding each quadrant's ticking areas (max 4 active at
 *   ANY moment, <=90 chunks each) before issuing ANY `fill` or `setblock` commands.
 * - Splits every quadrant into separate `floors`, `canals`, and `details` ticks so every single
 *   tick stays far below Bedrock's 10,000 command cap and never freezes mobile RAM.
 * - Uses plain verified Bedrock block IDs (`brick_block`, `nether_brick`, `lit_pumpkin`, etc.),
 *   plain `0` Y-coords for `tickingarea add`, zero `fill ... hollow`, and `tellraw @a` for progress.
 * - Auto-cleans all temporary ticking areas and kills the anchor armor stand when finished.
 *
 * Locked dimensions (centered at X=0, Z=0, flat-top concentric regular hexagons):
 * - Outer Ring:  s = 250 blocks/side (500 x 433 footprint), surface Y-1
 * - Middle Ring: s = 200 blocks/side (400 x 346 footprint), surface Y+6
 * - Inner Core:  s = 160 blocks/side (320 x 277 footprint), surface Y+13 (open moss sanctuary)
 * - Explicitly excludes giant tridents and suspended floating-island treehouse.
 */

export const SQRT3 = Math.sqrt(3);
export const HEX_APOTHEM_FACTOR = SQRT3 / 2;

export type HexStructureId =
  | 'forge'
  | 'enchant'
  | 'portal'
  | 'storage'
  | 'smelter'
  | 'elytra';

export interface HexStructureSpec {
  id: HexStructureId;
  name: string;
  shortName: string;
  locationLabel: string;
  x: number;
  z: number;
  /** Foot elevation relative to player base Y=0 (all Outer Ring structures sit on Y-1) */
  yOffset: number;
  functionName: string;
  summary: string;
  colorHex: string;
  accentHex: string;
}

export const HEX_BASE_LOCKED_SPEC = {
  outerSide: 250,
  outerSurfaceY: -1,
  middleSide: 200,
  middleSurfaceY: 6,
  innerSide: 160,
  innerSurfaceY: 13,
  innerCanalStart: 161,
  innerCanalEnd: 172,
  outerCanalStart: 201,
  outerCanalEnd: 212,
  planterRingSide: 185,
  planterCount: 36,
  structureRingSide: 230,
  cliffDepth: 16,
  outerFootprintX: 500,
  outerFootprintZ: 433,
  middleFootprintX: 400,
  middleFootprintZ: 346,
  innerFootprintX: 320,
  innerFootprintZ: 277,
  quadrantMaxAreasPerWave: 4,
  quadrantMaxChunksPerArea: 90,
} as const;

export const HEX_STRUCTURES: HexStructureSpec[] = [
  {
    id: 'forge',
    name: 'Forge & Trading Hall',
    shortName: 'Forge',
    locationLabel: 'West (-201, -50)',
    x: -201,
    z: -50,
    yOffset: HEX_BASE_LOCKED_SPEC.outerSurfaceY,
    functionName: 'build_forge',
    summary: 'Cobblestone & oak smithy with brick chimney, campfire smoke, blast furnaces, anvil, and 3 villager trading stalls.',
    colorHex: '#9C5A4A',
    accentHex: '#F09246',
  },
  {
    id: 'enchant',
    name: 'Enchanting Tower',
    shortName: 'Enchant',
    locationLabel: 'Northwest (-152, -135)',
    x: -152,
    z: -135,
    yOffset: HEX_BASE_LOCKED_SPEC.outerSurfaceY,
    functionName: 'build_enchant',
    summary: '32-tall tiered deepslate & amethyst spire with purple stained glass and a full bookshelf enchanting sanctuary.',
    colorHex: '#6F4F9B',
    accentHex: '#8DE2FF',
  },
  {
    id: 'portal',
    name: 'Nether Portal Shrine',
    shortName: 'Portal',
    locationLabel: 'North-Center (0, -199)',
    x: 0,
    z: -199,
    yOffset: HEX_BASE_LOCKED_SPEC.outerSurfaceY,
    functionName: 'build_portal',
    summary: 'Polished blackstone shrine with lava troughs, soul lantern pillars, gilded crown, and a lit obsidian portal.',
    colorHex: '#2C2234',
    accentHex: '#D04BE8',
  },
  {
    id: 'storage',
    name: 'Storage & Crafting Vault',
    shortName: 'Storage',
    locationLabel: 'Northeast (+152, -135)',
    x: 152,
    z: -135,
    yOffset: HEX_BASE_LOCKED_SPEC.outerSurfaceY,
    functionName: 'build_storage',
    summary: 'Oak & deepslate vault with pitched spruce roof, glass windows, full barrel storage walls, and central crafting table island.',
    colorHex: '#8B6B46',
    accentHex: '#E0C082',
  },
  {
    id: 'smelter',
    name: 'Big Smelting Area',
    shortName: 'Smelter',
    locationLabel: 'East (+201, -50)',
    x: 201,
    z: -50,
    yOffset: HEX_BASE_LOCKED_SPEC.outerSurfaceY,
    functionName: 'build_smelter',
    summary: 'Deepslate smelter hall with triple brick smokestacks, campfire smoke, furnace walls, lava floor under glass, and ore bins.',
    colorHex: '#B66A4E',
    accentHex: '#FFD27A',
  },
  {
    id: 'elytra',
    name: 'Elytra Launching Area',
    shortName: 'Elytra',
    locationLabel: 'Southwest (-152, +135)',
    x: -152,
    z: 135,
    yOffset: HEX_BASE_LOCKED_SPEC.outerSurfaceY,
    functionName: 'build_elytra',
    summary: 'Purpur & end_bricks End Gate anchored on the SW ring with a glowing launch runway extending over the void.',
    colorHex: '#9C73A8',
    accentHex: '#9FEBF2',
  },
];

export interface HexBaseConfig {
  name: string;
  namespace: string;
  /** Which of the 6 outer-ring Phase-1 special structures to include */
  enabledStructures: Record<HexStructureId, boolean>;
  /** Include fortified outer perimeter walls + 6 corner watchtowers */
  includeWallsAndTowers: boolean;
  /** Include 2-block-deep sea_lantern canals + 12 tier waterfalls + 12 void waterfalls */
  includeCanalsAndWaterfalls: boolean;
  /** Include 12 stepped radial bridges across both canals */
  includeBridges: boolean;
  /** Include 36 evenly spaced 5x5 stone-bordered dirt planters strictly on Middle 200-block ring (s=185) */
  includePlanters: boolean;
  /** Include 16-block-deep tapered 3D cliff underside (stone, deepslate, deepslate_bricks) */
  includeCliffUnderside: boolean;
  /** Target world elevation hint displayed in export notes */
  baseElevationLabel: 'Y+0 (base level)' | 'Y+13 (Inner Core)';
}

export const DEFAULT_HEX_BASE_CONFIG: HexBaseConfig = {
  name: 'HexBase Final v6.2',
  namespace: 'hexbase',
  enabledStructures: {
    forge: true,
    enchant: true,
    portal: true,
    storage: true,
    smelter: true,
    elytra: true,
  },
  includeWallsAndTowers: true,
  includeCanalsAndWaterfalls: true,
  includeBridges: true,
  includePlanters: true,
  includeCliffUnderside: true,
  baseElevationLabel: 'Y+0 (base level)',
};

export type HexQuadrantId = 'nw' | 'ne' | 'sw' | 'se';

export interface TickingAreaBox {
  id: HexQuadrantId;
  name: string;
  waveIndex: number;
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  chunksX: number;
  chunksZ: number;
  chunkCount: number;
}

/**
 * Compute flat-top regular hexagon X span half-width at a given integer Z row.
 * Vertex radius = `side`, apothem = `side * sqrt(3)/2`.
 * Returns null if `z` is strictly outside the hexagon.
 */
export function flatTopHexHalfWidthAtZ(side: number, z: number): number | null {
  const halfH = side * HEX_APOTHEM_FACTOR;
  const az = Math.abs(z);
  if (az > halfH) return null;
  if (halfH <= 0) return 0;
  const t = az / halfH;
  return side * (1 - 0.5 * t);
}

/** Return the 6 corner vertices [x, z] of a flat-top hexagon of side length `side`. */
export function hexCorners(side: number): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i;
    pts.push([
      Math.round(Math.cos(angle) * side),
      Math.round(Math.sin(angle) * side),
    ]);
  }
  return pts;
}

/**
 * Sample `count` evenly spaced points along the perimeter of a flat-top hexagon of side `side`.
 * Used for the 36 planters on the Middle ring (s=185) and the 12 void waterfalls on the Outer ring.
 */
export function sampleHexPerimeter(
  side: number,
  count: number
): { x: number; z: number; nx: number; nz: number }[] {
  const corners = hexCorners(side);
  const out: { x: number; z: number; nx: number; nz: number }[] = [];
  const perEdge = Math.max(1, Math.round(count / 6));
  for (let e = 0; e < 6; e++) {
    const [ax, az] = corners[e];
    const [bx, bz] = corners[(e + 1) % 6];
    const mx = (ax + bx) * 0.5;
    const mz = (az + bz) * 0.5;
    const nLen = Math.hypot(mx, mz) || 1;
    const nx = mx / nLen;
    const nz = mz / nLen;

    for (let k = 0; k < perEdge; k++) {
      if (out.length >= count) break;
      const t = (k + 0.5) / perEdge;
      out.push({
        x: Math.round(ax + (bx - ax) * t),
        z: Math.round(az + (bz - az) * t),
        nx,
        nz,
      });
    }
  }
  return out;
}

/** Return the 12 outer void waterfall anchors (2 per outer flat-top edge). */
export function getVoidWaterfallAnchors(): { x: number; z: number; nx: number; nz: number }[] {
  return sampleHexPerimeter(HEX_BASE_LOCKED_SPEC.outerSide, 12);
}

/** Return the 12 stepped radial bridge anchors (6 Inner->Middle, 6 Middle->Outer). */
export function getBridgeAnchors(): {
  tier: 'inner' | 'outer';
  x1: number;
  z1: number;
  x2: number;
  z2: number;
  yHigh: number;
  yLow: number;
  angle: number;
}[] {
  const bridges: {
    tier: 'inner' | 'outer';
    x1: number;
    z1: number;
    x2: number;
    z2: number;
    yHigh: number;
    yLow: number;
    angle: number;
  }[] = [];

  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i + Math.PI / 6;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const innerEdge = HEX_BASE_LOCKED_SPEC.innerSide * HEX_APOTHEM_FACTOR;
    const middleEdge = HEX_BASE_LOCKED_SPEC.middleSide * HEX_APOTHEM_FACTOR;
    const outerEdge = HEX_BASE_LOCKED_SPEC.outerSide * HEX_APOTHEM_FACTOR;

    bridges.push({
      tier: 'inner',
      x1: Math.round(cos * (innerEdge - 2)),
      z1: Math.round(sin * (innerEdge - 2)),
      x2: Math.round(cos * (innerEdge + 16)),
      z2: Math.round(sin * (innerEdge + 16)),
      yHigh: HEX_BASE_LOCKED_SPEC.innerSurfaceY,
      yLow: HEX_BASE_LOCKED_SPEC.middleSurfaceY,
      angle,
    });

    bridges.push({
      tier: 'outer',
      x1: Math.round(cos * (middleEdge - 2)),
      z1: Math.round(sin * (middleEdge - 2)),
      x2: Math.round(cos * (outerEdge - 26)),
      z2: Math.round(sin * (outerEdge - 26)),
      yHigh: HEX_BASE_LOCKED_SPEC.middleSurfaceY,
      yLow: HEX_BASE_LOCKED_SPEC.outerSurfaceY,
      angle,
    });
  }
  return bridges;
}

/**
 * Compute 4-wave quadrant ticking areas (NW -> NE -> SW -> SE), strictly <= 4 active areas per wave
 * and <= 90 chunks per area (matching Bedrock's 10-area/100-chunk limits with headroom for existing areas).
 * NW's inner east edge extends slightly to +12 so the North-Center Nether Portal Shrine (x=0, ±10)
 * stays 100% loaded during the NW wave.
 */
export function buildQuadrantTickingAreas(
  halfSpanX = 260,
  halfSpanZ = 226,
  maxChunksPerArea = HEX_BASE_LOCKED_SPEC.quadrantMaxChunksPerArea
): TickingAreaBox[] {
  const safeCap = Math.max(16, Math.min(90, Math.floor(maxChunksPerArea)));
  const waves: { id: HexQuadrantId; xMin: number; xMax: number; zMin: number; zMax: number }[] = [
    { id: 'nw', xMin: -halfSpanX, xMax: 12, zMin: -halfSpanZ, zMax: 2 },
    { id: 'ne', xMin: 0, xMax: halfSpanX, zMin: -halfSpanZ, zMax: 2 },
    { id: 'sw', xMin: -halfSpanX, xMax: 0, zMin: -2, zMax: halfSpanZ },
    { id: 'se', xMin: 0, xMax: halfSpanX, zMin: -2, zMax: halfSpanZ },
  ];

  const areas: TickingAreaBox[] = [];
  waves.forEach((quad, waveIndex) => {
    const qWidthBlocks = Math.abs(quad.xMax - quad.xMin);
    const qDepthBlocks = Math.abs(quad.zMax - quad.zMin);
    const totalChunksX = Math.max(1, Math.ceil(qWidthBlocks / 16));
    const totalChunksZ = Math.max(1, Math.ceil(qDepthBlocks / 16));

    const splitX = totalChunksX * totalChunksZ <= safeCap ? 1 : 2;
    const splitZ = Math.ceil(totalChunksX / splitX) * totalChunksZ <= safeCap ? 1 : 2;

    const subW = Math.ceil((quad.xMax - quad.xMin) / splitX);
    const subD = Math.ceil((quad.zMax - quad.zMin) / splitZ);

    let subIdx = 1;
    for (let sx = 0; sx < splitX; sx++) {
      const x1 = quad.xMin + sx * subW;
      const x2 = sx === splitX - 1 ? quad.xMax : Math.min(quad.xMax, x1 + subW - 1);
      for (let sz = 0; sz < splitZ; sz++) {
        const z1 = quad.zMin + sz * subD;
        const z2 = sz === splitZ - 1 ? quad.zMax : Math.min(quad.zMax, z1 + subD - 1);
        const chunksX = Math.max(1, Math.floor(x2 / 16) - Math.floor(x1 / 16) + 1);
        const chunksZ = Math.max(1, Math.floor(z2 / 16) - Math.floor(z1 / 16) + 1);
        areas.push({
          id: quad.id,
          name: `q${quad.id}_${subIdx}`,
          waveIndex,
          x1,
          z1,
          x2,
          z2,
          chunksX,
          chunksZ,
          chunkCount: chunksX * chunksZ,
        });
        subIdx++;
      }
    }
  });
  return areas;
}

/**
 * Emit a hollow rectangular shell using TWO plain `fill` commands (outer solid + inner air).
 * Never emits `fill ... hollow` without `[]` (which Bedrock 1.19.70+ silently rejects!).
 */
export function hollowBoxCommands(
  x1: number,
  y1: number,
  z1: number,
  x2: number,
  y2: number,
  z2: number,
  wallBlock: string
): string[] {
  const lx1 = Math.min(x1, x2);
  const lx2 = Math.max(x1, x2);
  const ly1 = Math.min(y1, y2);
  const ly2 = Math.max(y1, y2);
  const lz1 = Math.min(z1, z2);
  const lz2 = Math.max(z1, z2);
  const cmds = [`fill ~${lx1} ~${ly1} ~${lz1} ~${lx2} ~${ly2} ~${lz2} ${wallBlock}`];
  if (lx2 - lx1 >= 2 && ly2 - ly1 >= 2 && lz2 - lz1 >= 2) {
    cmds.push(`fill ~${lx1 + 1} ~${ly1 + 1} ~${lz1 + 1} ~${lx2 - 1} ~${ly2 - 1} ~${lz2 - 1} air`);
  }
  return cmds;
}

/** Emit plain `fill` commands guaranteed <= 32,000 blocks per command. */
function safeFill(
  x1: number,
  y1: number,
  z1: number,
  x2: number,
  y2: number,
  z2: number,
  blockId: string
): string[] {
  const lx1 = Math.min(x1, x2);
  const lx2 = Math.max(x1, x2);
  const ly1 = Math.min(y1, y2);
  const ly2 = Math.max(y1, y2);
  const lz1 = Math.min(z1, z2);
  const lz2 = Math.max(z1, z2);

  const w = lx2 - lx1 + 1;
  const h = ly2 - ly1 + 1;
  const d = lz2 - lz1 + 1;
  if (w * h * d <= 32000) {
    return [`fill ~${lx1} ~${ly1} ~${lz1} ~${lx2} ~${ly2} ~${lz2} ${blockId}`];
  }

  const out: string[] = [];
  const stepX = Math.max(1, Math.min(w, Math.floor(32000 / Math.max(1, h * Math.min(d, 16)))));
  const stepZ = Math.max(1, Math.min(d, Math.floor(32000 / Math.max(1, h * stepX))));
  for (let x = lx1; x <= lx2; x += stepX) {
    const ex = Math.min(lx2, x + stepX - 1);
    for (let z = lz1; z <= lz2; z += stepZ) {
      const ez = Math.min(lz2, z + stepZ - 1);
      out.push(`fill ~${x} ~${ly1} ~${z} ~${ex} ~${ly2} ~${ez} ${blockId}`);
    }
  }
  return out;
}

/**
 * Helper: strip optional `minecraft:` prefix to emit crisp Bedrock-native command block names
 * matching the verified v6.2 pack format (`stone`, `deepslate_bricks`, `brick_block`, etc.).
 */
function b(id: string): string {
  return id.startsWith('minecraft:') ? id.slice('minecraft:'.length) : id;
}

/**
 * Generate the Bedrock `.mcfunction` commands for one of the 6 outer-ring special structures.
 * When `overrideCenter` is omitted, places directly in front of the player (`0, -14, yOffset=0`)
 * so standalone `/function build_<id>` ALWAYS spawns immediately inside loaded chunks!
 * Pass `overrideCenter` with the locked outer-ring coordinates when placing inside the mega-base.
 */
export function buildHexStructureCommands(
  id: HexStructureId,
  overrideCenter?: { x: number; z: number; yOffset: number; includeAnnounce?: boolean }
): string[] {
  const spec = HEX_STRUCTURES.find((s) => s.id === id)!;
  const cx = overrideCenter ? overrideCenter.x : 0;
  const cz = overrideCenter ? overrideCenter.z : -14;
  const fy = overrideCenter ? overrideCenter.yOffset : 0;
  const announce = overrideCenter?.includeAnnounce ?? true;
  const cmds: string[] = [];

  switch (id) {
    case 'forge': {
      // Cobblestone & oak smithy + brick chimney + campfire smoke + lava forge + 3 wool-awning villager stalls
      cmds.push(`fill ~${cx - 10} ~${fy - 1} ~${cz - 9} ~${cx + 10} ~${fy - 1} ~${cz + 9} smooth_stone`);
      cmds.push(`fill ~${cx - 8} ~${fy} ~${cz - 6} ~${cx + 4} ~${fy + 7} ~${cz + 4} cobblestone`);
      cmds.push(`fill ~${cx - 7} ~${fy + 1} ~${cz - 5} ~${cx + 3} ~${fy + 6} ~${cz + 3} air`);
      for (const [lx, lz] of [[-8, -6], [-8, 4], [4, -6], [4, 4]]) {
        cmds.push(`fill ~${cx + lx} ~${fy} ~${cz + lz} ~${cx + lx} ~${fy + 7} ~${cz + lz} oak_log`);
      }
      for (let i = 0; i <= 5; i++) {
        cmds.push(`fill ~${cx - 9} ~${fy + 7 + i} ~${cz - 7 + i} ~${cx + 5} ~${fy + 7 + i} ~${cz + 5 - i} spruce_planks`);
      }
      cmds.push(`fill ~${cx - 7} ~${fy} ~${cz - 5} ~${cx - 5} ~${fy + 15} ~${cz - 3} brick_block`);
      cmds.push(`setblock ~${cx - 6} ~${fy + 15} ~${cz - 4} campfire`);
      cmds.push(`fill ~${cx - 4} ~${fy + 1} ~${cz + 4} ~${cx} ~${fy + 3} ~${cz + 4} air`);
      cmds.push(`fill ~${cx - 6} ~${fy + 1} ~${cz - 4} ~${cx - 4} ~${fy + 1} ~${cz - 4} lava`);
      cmds.push(`fill ~${cx - 2} ~${fy + 1} ~${cz - 5} ~${cx + 2} ~${fy + 2} ~${cz - 5} blast_furnace`);
      cmds.push(`setblock ~${cx + 1} ~${fy + 1} ~${cz + 1} anvil`);
      cmds.push(`setblock ~${cx - 1} ~${fy + 6} ~${cz - 1} glowstone`);
      // 3 villager trading stalls with colored awnings & barrels
      const stalls: [number, number, string][] = [
        [5, -5, 'red_wool'],
        [5, 1, 'yellow_wool'],
        [-1, 6, 'cyan_wool'],
      ];
      for (const [sx, sz, awning] of stalls) {
        cmds.push(`fill ~${cx + sx} ~${fy} ~${cz + sz} ~${cx + sx + 4} ~${fy} ~${cz + sz + 2} oak_planks`);
        cmds.push(`fill ~${cx + sx} ~${fy + 1} ~${cz + sz} ~${cx + sx} ~${fy + 3} ~${cz + sz} oak_fence`);
        cmds.push(`fill ~${cx + sx + 4} ~${fy + 1} ~${cz + sz} ~${cx + sx + 4} ~${fy + 3} ~${cz + sz} oak_fence`);
        cmds.push(`fill ~${cx + sx} ~${fy + 1} ~${cz + sz + 2} ~${cx + sx} ~${fy + 3} ~${cz + sz + 2} oak_fence`);
        cmds.push(`fill ~${cx + sx + 4} ~${fy + 1} ~${cz + sz + 2} ~${cx + sx + 4} ~${fy + 3} ~${cz + sz + 2} oak_fence`);
        cmds.push(`fill ~${cx + sx} ~${fy + 3} ~${cz + sz} ~${cx + sx + 4} ~${fy + 3} ~${cz + sz + 2} ${awning}`);
        cmds.push(`setblock ~${cx + sx + 2} ~${fy + 1} ~${cz + sz + 1} barrel`);
      }
      break;
    }

    case 'enchant': {
      // 32-tall tiered deepslate & amethyst Enchanting Tower with purple stained glass & bookshelf ring
      cmds.push(`fill ~${cx - 8} ~${fy} ~${cz - 8} ~${cx + 8} ~${fy + 1} ~${cz + 8} deepslate_bricks`);
      cmds.push(`fill ~${cx - 5} ~${fy + 2} ~${cz - 5} ~${cx + 5} ~${fy + 12} ~${cz + 5} deepslate_bricks`);
      cmds.push(`fill ~${cx - 4} ~${fy + 3} ~${cz - 4} ~${cx + 4} ~${fy + 11} ~${cz + 4} air`);
      cmds.push(`fill ~${cx - 3} ~${fy + 13} ~${cz - 3} ~${cx + 3} ~${fy + 25} ~${cz + 3} polished_deepslate`);
      cmds.push(`fill ~${cx - 2} ~${fy + 14} ~${cz - 2} ~${cx + 2} ~${fy + 24} ~${cz + 2} air`);
      for (const [px, pz] of [[-5, -5], [-5, 5], [5, -5], [5, 5]]) {
        cmds.push(`fill ~${cx + px} ~${fy + 2} ~${cz + pz} ~${cx + px} ~${fy + 14} ~${cz + pz} polished_deepslate`);
        cmds.push(`fill ~${cx + px} ~${fy + 15} ~${cz + pz} ~${cx + px} ~${fy + 17} ~${cz + pz} amethyst_block`);
      }
      for (const [px, pz] of [[-3, -3], [-3, 3], [3, -3], [3, 3]]) {
        cmds.push(`fill ~${cx + px} ~${fy + 13} ~${cz + pz} ~${cx + px} ~${fy + 27} ~${cz + pz} amethyst_block`);
      }
      for (const yBase of [5, 16]) {
        cmds.push(`fill ~${cx - 1} ~${fy + yBase} ~${cz - 3} ~${cx + 1} ~${fy + yBase + 3} ~${cz - 3} purple_stained_glass`);
        cmds.push(`fill ~${cx - 1} ~${fy + yBase} ~${cz + 3} ~${cx + 1} ~${fy + yBase + 3} ~${cz + 3} purple_stained_glass`);
        cmds.push(`fill ~${cx - 3} ~${fy + yBase} ~${cz - 1} ~${cx - 3} ~${fy + yBase + 3} ~${cz + 1} purple_stained_glass`);
        cmds.push(`fill ~${cx + 3} ~${fy + yBase} ~${cz - 1} ~${cx + 3} ~${fy + yBase + 3} ~${cz + 1} purple_stained_glass`);
      }
      cmds.push(`fill ~${cx - 2} ~${fy + 2} ~${cz - 2} ~${cx + 2} ~${fy + 3} ~${cz + 2} bookshelf`);
      cmds.push(`fill ~${cx - 1} ~${fy + 2} ~${cz - 1} ~${cx + 1} ~${fy + 3} ~${cz + 1} air`);
      cmds.push(`setblock ~${cx} ~${fy + 2} ~${cz} enchanting_table`);
      cmds.push(`setblock ~${cx} ~${fy + 11} ~${cz} sea_lantern`);
      cmds.push(`fill ~${cx - 1} ~${fy + 2} ~${cz + 5} ~${cx + 1} ~${fy + 4} ~${cz + 5} air`);
      cmds.push(`fill ~${cx - 2} ~${fy + 26} ~${cz - 2} ~${cx + 2} ~${fy + 27} ~${cz + 2} deepslate_bricks`);
      cmds.push(`fill ~${cx - 1} ~${fy + 28} ~${cz - 1} ~${cx + 1} ~${fy + 29} ~${cz + 1} amethyst_block`);
      cmds.push(`fill ~${cx} ~${fy + 30} ~${cz} ~${cx} ~${fy + 32} ~${cz} sea_lantern`);
      break;
    }

    case 'portal': {
      // Nether Portal Shrine with lava troughs, soul lanterns, gilded crown & lit portal
      cmds.push(`fill ~${cx - 10} ~${fy - 1} ~${cz - 8} ~${cx + 10} ~${fy - 1} ~${cz + 8} netherrack`);
      cmds.push(`fill ~${cx - 8} ~${fy} ~${cz - 6} ~${cx + 8} ~${fy} ~${cz + 6} polished_blackstone_bricks`);
      cmds.push(`fill ~${cx - 9} ~${fy - 1} ~${cz - 3} ~${cx - 6} ~${fy - 1} ~${cz + 3} lava`);
      cmds.push(`fill ~${cx + 6} ~${fy - 1} ~${cz - 3} ~${cx + 9} ~${fy - 1} ~${cz + 3} lava`);
      cmds.push(`fill ~${cx - 4} ~${fy + 1} ~${cz} ~${cx + 4} ~${fy + 12} ~${cz} obsidian`);
      cmds.push(`fill ~${cx - 3} ~${fy + 2} ~${cz} ~${cx + 3} ~${fy + 11} ~${cz} air`);
      cmds.push(`fill ~${cx - 5} ~${fy + 1} ~${cz - 1} ~${cx - 5} ~${fy + 13} ~${cz + 1} polished_blackstone_bricks`);
      cmds.push(`fill ~${cx + 5} ~${fy + 1} ~${cz - 1} ~${cx + 5} ~${fy + 13} ~${cz + 1} polished_blackstone_bricks`);
      cmds.push(`fill ~${cx - 6} ~${fy + 12} ~${cz - 1} ~${cx - 6} ~${fy + 16} ~${cz + 1} polished_blackstone_bricks`);
      cmds.push(`fill ~${cx + 6} ~${fy + 12} ~${cz - 1} ~${cx + 6} ~${fy + 16} ~${cz + 1} polished_blackstone_bricks`);
      cmds.push(`fill ~${cx - 3} ~${fy + 13} ~${cz - 1} ~${cx + 3} ~${fy + 14} ~${cz + 1} gilded_blackstone`);
      for (const [px, pz] of [[-7, -5], [-7, 5], [7, -5], [7, 5]]) {
        cmds.push(`fill ~${cx + px} ~${fy + 1} ~${cz + pz} ~${cx + px} ~${fy + 3} ~${cz + pz} polished_blackstone_bricks`);
        cmds.push(`setblock ~${cx + px} ~${fy + 4} ~${cz + pz} soul_lantern`);
      }
      cmds.push(`setblock ~${cx} ~${fy + 2} ~${cz} fire`);
      break;
    }

    case 'storage': {
      // Storage & Crafting Vault with pitched spruce roof, glass windows, full barrel walls & crafting island
      cmds.push(`fill ~${cx - 10} ~${fy - 1} ~${cz - 8} ~${cx + 10} ~${fy - 1} ~${cz + 8} smooth_stone`);
      cmds.push(`fill ~${cx - 9} ~${fy} ~${cz - 6} ~${cx + 9} ~${fy + 8} ~${cz + 6} oak_planks`);
      cmds.push(`fill ~${cx - 8} ~${fy + 1} ~${cz - 5} ~${cx + 8} ~${fy + 7} ~${cz + 5} air`);
      cmds.push(`fill ~${cx - 9} ~${fy} ~${cz - 6} ~${cx + 9} ~${fy + 1} ~${cz + 6} deepslate_bricks`);
      cmds.push(`fill ~${cx - 8} ~${fy + 1} ~${cz - 5} ~${cx + 8} ~${fy + 1} ~${cz + 5} air`);
      for (const [lx, lz] of [[-9, -6], [-9, 6], [0, -6], [0, 6], [9, -6], [9, 6]]) {
        cmds.push(`fill ~${cx + lx} ~${fy} ~${cz + lz} ~${cx + lx} ~${fy + 8} ~${cz + lz} oak_log`);
      }
      for (let i = 0; i <= 6; i++) {
        cmds.push(`fill ~${cx - 10} ~${fy + 8 + i} ~${cz - 7 + i} ~${cx + 10} ~${fy + 8 + i} ~${cz + 7 - i} spruce_planks`);
      }
      cmds.push(`fill ~${cx - 2} ~${fy + 1} ~${cz + 6} ~${cx + 2} ~${fy + 4} ~${cz + 6} air`);
      cmds.push(`fill ~${cx - 6} ~${fy + 3} ~${cz + 6} ~${cx - 4} ~${fy + 5} ~${cz + 6} glass`);
      cmds.push(`fill ~${cx + 4} ~${fy + 3} ~${cz + 6} ~${cx + 6} ~${fy + 5} ~${cz + 6} glass`);
      cmds.push(`fill ~${cx - 7} ~${fy + 1} ~${cz - 5} ~${cx + 7} ~${fy + 4} ~${cz - 5} barrel`);
      cmds.push(`fill ~${cx - 8} ~${fy + 1} ~${cz - 4} ~${cx - 8} ~${fy + 4} ~${cz + 4} barrel`);
      cmds.push(`fill ~${cx + 8} ~${fy + 1} ~${cz - 4} ~${cx + 8} ~${fy + 4} ~${cz + 4} barrel`);
      cmds.push(`fill ~${cx - 2} ~${fy + 1} ~${cz} ~${cx + 2} ~${fy + 1} ~${cz} crafting_table`);
      cmds.push(`fill ~${cx - 4} ~${fy + 7} ~${cz} ~${cx + 4} ~${fy + 7} ~${cz} sea_lantern`);
      break;
    }

    case 'smelter': {
      // Industrial Big Smelting Area with 3 brick smokestacks, blast furnace & furnace arrays, lava under glass
      cmds.push(`fill ~${cx - 10} ~${fy - 1} ~${cz - 9} ~${cx + 10} ~${fy - 1} ~${cz + 9} polished_deepslate`);
      cmds.push(`fill ~${cx - 7} ~${fy} ~${cz - 6} ~${cx + 7} ~${fy + 8} ~${cz + 6} deepslate_bricks`);
      cmds.push(`fill ~${cx - 6} ~${fy + 1} ~${cz - 5} ~${cx + 6} ~${fy + 7} ~${cz + 5} air`);
      for (const sx of [-5, 0, 5]) {
        cmds.push(`fill ~${cx + sx - 1} ~${fy} ~${cz - 6} ~${cx + sx + 1} ~${fy + 19} ~${cz - 4} brick_block`);
        cmds.push(`setblock ~${cx + sx} ~${fy + 19} ~${cz - 5} campfire`);
      }
      cmds.push(`fill ~${cx - 5} ~${fy + 1} ~${cz - 3} ~${cx + 5} ~${fy + 3} ~${cz - 3} blast_furnace`);
      cmds.push(`fill ~${cx - 5} ~${fy + 1} ~${cz + 3} ~${cx + 5} ~${fy + 3} ~${cz + 3} furnace`);
      cmds.push(`fill ~${cx - 6} ~${fy - 1} ~${cz} ~${cx + 6} ~${fy - 1} ~${cz} lava`);
      cmds.push(`fill ~${cx - 6} ~${fy} ~${cz} ~${cx + 6} ~${fy} ~${cz} glass`);
      cmds.push(`fill ~${cx - 7} ~${fy + 1} ~${cz - 2} ~${cx - 7} ~${fy + 5} ~${cz + 2} air`);
      cmds.push(`fill ~${cx - 9} ~${fy} ~${cz + 5} ~${cx - 7} ~${fy + 1} ~${cz + 7} coal_block`);
      cmds.push(`fill ~${cx + 7} ~${fy} ~${cz + 5} ~${cx + 9} ~${fy + 1} ~${cz + 7} iron_block`);
      cmds.push(`fill ~${cx - 4} ~${fy + 7} ~${cz} ~${cx + 4} ~${fy + 7} ~${cz} glowstone`);
      break;
    }

    case 'elytra': {
      // Southwest End Gate with glowing purpur runway shooting out over the void
      const nx = -HEX_APOTHEM_FACTOR;
      const nz = 0.5;
      cmds.push(...safeFill(cx - 8, fy, cz - 8, cx + 8, fy, cz + 8, 'end_bricks'));
      cmds.push(...safeFill(cx - 7, fy + 1, cz - 7, cx + 7, fy + 1, cz + 7, 'purpur_block'));
      cmds.push(`fill ~${cx - 8} ~${fy + 1} ~${cz + 2} ~${cx - 8} ~${fy + 10} ~${cz + 2} purpur_block`);
      cmds.push(`fill ~${cx - 4} ~${fy + 1} ~${cz + 9} ~${cx - 4} ~${fy + 10} ~${cz + 9} purpur_block`);
      cmds.push(`fill ~${cx - 8} ~${fy + 10} ~${cz + 2} ~${cx - 4} ~${fy + 10} ~${cz + 9} obsidian`);
      for (let d = 8; d <= 52; d += 4) {
        const rx = Math.round(cx + nx * d);
        const rz = Math.round(cz + nz * d);
        cmds.push(`fill ~${rx - 3} ~${fy + 1} ~${rz - 3} ~${rx + 3} ~${fy + 1} ~${rz + 3} purpur_block`);
        cmds.push(`fill ~${rx - 1} ~${fy} ~${rz - 1} ~${rx + 1} ~${fy} ~${rz + 1} sea_lantern`);
        if (d >= 20 && d % 8 === 0) {
          cmds.push(`setblock ~${rx - 3} ~${fy + 2} ~${rz - 3} end_rod`);
          cmds.push(`setblock ~${rx + 3} ~${fy + 2} ~${rz + 3} end_rod`);
        }
      }
      break;
    }
  }

  if (announce) {
    cmds.push(`tellraw @a {"rawtext":[{"text":"§a[HexBase] §fBuilt §e${spec.name}§f!"}]}`);
  }
  return cmds;
}

/** Filter check for assigning details cleanly to the quadrant where their chunks are loaded. */
function inQuadrant(x: number, z: number, quad: HexQuadrantId): boolean {
  if (quad === 'nw') return x <= 0 && z <= 0;
  if (quad === 'ne') return x > 0 && z <= 0;
  if (quad === 'sw') return x <= 0 && z > 0;
  return x > 0 && z > 0;
}

/**
 * Compile the 3-tier **floating** concentric hexagonal floor slabs + tapered 16-deep cliff underside
 * strictly clipped to quadrant box `[qx1..qx2, qz1..qz2]`.
 *
 * Uses hollow floating decks (Outer Y=-2..-1, Middle Y=5..6, Inner Core Y=12..13) — matching the
 * proven v6.2 architecture so players are NEVER buried inside solid brick!
 */
function buildQuadrantFloors(
  qx1: number,
  qz1: number,
  qx2: number,
  qz2: number,
  config: HexBaseConfig
): string[] {
  const cmds: string[] = [];
  const {
    outerSide,
    outerSurfaceY,
    middleSide,
    middleSurfaceY,
    innerSide,
    innerSurfaceY,
    cliffDepth,
  } = HEX_BASE_LOCKED_SPEC;

  const zStart = Math.max(qz1, -Math.ceil(outerSide * HEX_APOTHEM_FACTOR));
  const zEnd = Math.min(qz2, Math.ceil(outerSide * HEX_APOTHEM_FACTOR));
  const clampX = (hw: number | null): [number, number] | null => {
    if (hw === null) return null;
    const x1 = Math.max(qx1, -Math.floor(hw));
    const x2 = Math.min(qx2, Math.floor(hw));
    return x1 <= x2 ? [x1, x2] : null;
  };

  for (let z = zStart; z <= zEnd; z += 2) {
    const zNext = Math.min(zEnd, z + 1);
    const zSample = Math.round((z + zNext) * 0.5);

    const outerSpan = clampX(flatTopHexHalfWidthAtZ(outerSide, zSample));
    if (!outerSpan) continue;

    // Outer floating terrace (moss_block surface over deepslate base)
    cmds.push(...safeFill(outerSpan[0], outerSurfaceY - 1, z, outerSpan[1], outerSurfaceY - 1, zNext, 'deepslate'));
    cmds.push(...safeFill(outerSpan[0], outerSurfaceY, z, outerSpan[1], outerSurfaceY, zNext, 'moss_block'));

    // Optional tapered 16-block cliff underside along the outer rim
    if (config.includeCliffUnderside) {
      const c1 = clampX(flatTopHexHalfWidthAtZ(outerSide - 6, zSample));
      const c2 = clampX(flatTopHexHalfWidthAtZ(outerSide - 18, zSample));
      if (c1) cmds.push(...safeFill(c1[0], outerSurfaceY - 5, z, c1[1], outerSurfaceY - 2, zNext, 'stone'));
      if (c2) cmds.push(...safeFill(c2[0], outerSurfaceY - 10, z, c2[1], outerSurfaceY - 6, zNext, 'deepslate'));
      const c3 = clampX(flatTopHexHalfWidthAtZ(outerSide - 34, zSample));
      if (c3) cmds.push(...safeFill(c3[0], outerSurfaceY - cliffDepth, z, c3[1], outerSurfaceY - 11, zNext, 'deepslate_bricks'));
    }

    // Middle 200-block floating ring (smooth_stone over deepslate)
    const midSpan = clampX(flatTopHexHalfWidthAtZ(middleSide, zSample));
    if (midSpan) {
      cmds.push(...safeFill(midSpan[0], middleSurfaceY - 1, z, midSpan[1], middleSurfaceY - 1, zNext, 'deepslate'));
      cmds.push(...safeFill(midSpan[0], middleSurfaceY, z, midSpan[1], middleSurfaceY, zNext, 'smooth_stone'));
    }

    // Inner Core 160-block lush moss sanctuary (moss_block over stone, open floating deck!)
    const innerSpan = clampX(flatTopHexHalfWidthAtZ(innerSide, zSample));
    if (innerSpan) {
      cmds.push(...safeFill(innerSpan[0], innerSurfaceY - 1, z, innerSpan[1], innerSurfaceY - 1, zNext, 'stone'));
      cmds.push(...safeFill(innerSpan[0], innerSurfaceY, z, innerSpan[1], innerSurfaceY, zNext, 'moss_block'));
    }
  }

  // Gold center beacon block on the Inner Core sanctuary deck
  if (qx1 <= 0 && qx2 >= 0 && qz1 <= 0 && qz2 >= 0) {
    cmds.push(`setblock ~0 ~${innerSurfaceY} ~0 gold_block`);
  }
  return cmds;
}

/**
 * Compile the glowing turquoise perimeter canals (sea_lantern beds + 2-block water) and tier retaining walls
 * strictly clipped to quadrant box `[qx1..qx2, qz1..qz2]`.
 */
function buildQuadrantCanals(
  qx1: number,
  qz1: number,
  qx2: number,
  qz2: number,
  config: HexBaseConfig
): string[] {
  const cmds: string[] = [];
  const {
    outerSide,
    outerSurfaceY,
    middleSide,
    middleSurfaceY,
    innerSide,
    innerSurfaceY,
    innerCanalStart,
    innerCanalEnd,
    outerCanalStart,
    outerCanalEnd,
  } = HEX_BASE_LOCKED_SPEC;

  const zStart = Math.max(qz1, -Math.ceil(outerSide * HEX_APOTHEM_FACTOR));
  const zEnd = Math.min(qz2, Math.ceil(outerSide * HEX_APOTHEM_FACTOR));

  const ringBand = (
    innerS: number,
    outerS: number,
    y1: number,
    y2: number,
    z: number,
    zNext: number,
    block: string
  ) => {
    const zSample = Math.round((z + zNext) * 0.5);
    const outHW = flatTopHexHalfWidthAtZ(outerS, zSample);
    if (outHW === null) return;
    const inHW = flatTopHexHalfWidthAtZ(innerS, zSample);
    if (inHW === null) {
      const x1 = Math.max(qx1, -Math.floor(outHW));
      const x2 = Math.min(qx2, Math.floor(outHW));
      if (x1 <= x2) cmds.push(...safeFill(x1, y1, z, x2, y2, zNext, b(block)));
      return;
    }
    const lx1 = Math.max(qx1, -Math.floor(outHW));
    const lx2 = Math.min(qx2, -Math.floor(inHW));
    if (lx1 <= lx2) cmds.push(...safeFill(lx1, y1, z, lx2, y2, zNext, b(block)));
    const rx1 = Math.max(qx1, Math.floor(inHW));
    const rx2 = Math.min(qx2, Math.floor(outHW));
    if (rx1 <= rx2) cmds.push(...safeFill(rx1, y1, z, rx2, y2, zNext, b(block)));
  };

  for (let z = zStart; z <= zEnd; z += 2) {
    const zNext = Math.min(zEnd, z + 1);
    // Tier retaining rim walls (quartz on Inner Core, polished_blackstone_bricks on Middle, deepslate_bricks on Outer)
    ringBand(innerSide - 2, innerSide, middleSurfaceY + 1, innerSurfaceY, z, zNext, 'quartz_block');
    ringBand(middleSide - 2, middleSide, outerSurfaceY + 1, middleSurfaceY, z, zNext, 'polished_blackstone_bricks');
    if (config.includeWallsAndTowers) {
      ringBand(outerSide - 2, outerSide, outerSurfaceY + 1, outerSurfaceY + 4, z, zNext, 'deepslate_bricks');
    }

    if (config.includeCanalsAndWaterfalls) {
      // Inner canal (s=161..172 at Y+6, 2-block-deep water with sea_lantern bed)
      ringBand(innerCanalStart, innerCanalEnd, middleSurfaceY - 2, middleSurfaceY - 2, z, zNext, 'deepslate');
      ringBand(innerCanalStart + 2, innerCanalEnd - 2, middleSurfaceY - 2, middleSurfaceY - 2, z, zNext, 'sea_lantern');
      ringBand(innerCanalStart, innerCanalEnd, middleSurfaceY - 1, middleSurfaceY, z, zNext, 'quartz_block');
      ringBand(innerCanalStart + 1, innerCanalEnd - 1, middleSurfaceY - 1, middleSurfaceY, z, zNext, 'water');

      // Outer canal (s=201..212 at Y-1, 2-block-deep water with sea_lantern bed)
      ringBand(outerCanalStart, outerCanalEnd, outerSurfaceY - 2, outerSurfaceY - 2, z, zNext, 'deepslate');
      ringBand(outerCanalStart + 2, outerCanalEnd - 2, outerSurfaceY - 2, outerSurfaceY - 2, z, zNext, 'sea_lantern');
      ringBand(outerCanalStart, outerCanalEnd, outerSurfaceY - 1, outerSurfaceY, z, zNext, 'polished_deepslate');
      ringBand(outerCanalStart + 1, outerCanalEnd - 1, outerSurfaceY - 1, outerSurfaceY, z, zNext, 'water');
    }
  }

  return cmds;
}

/** Generate watchtowers, planters, bridges, and waterfalls scoped strictly to one quadrant. */
function buildQuadrantDetails(config: HexBaseConfig, quad: HexQuadrantId): string[] {
  const cmds: string[] = [];
  const { outerSide, outerSurfaceY, middleSurfaceY, innerSurfaceY, planterRingSide, planterCount } =
    HEX_BASE_LOCKED_SPEC;

  // 1. Fortified outer corner watchtowers (27-tall detailed towers matching v6.2 spec)
  if (config.includeWallsAndTowers) {
    const corners = hexCorners(outerSide - 6);
    for (const [cx, cz] of corners) {
      if (!inQuadrant(cx, cz, quad)) continue;
      cmds.push(`fill ~${cx - 5} ~${outerSurfaceY + 1} ~${cz - 5} ~${cx + 5} ~${outerSurfaceY + 4} ~${cz + 5} deepslate_bricks`);
      cmds.push(...hollowBoxCommands(cx - 4, outerSurfaceY + 5, cz - 4, cx + 4, outerSurfaceY + 18, cz + 4, 'deepslate_bricks'));
      for (const [px, pz] of [[-4, -4], [-4, 4], [4, -4], [4, 4]]) {
        cmds.push(`fill ~${cx + px} ~${outerSurfaceY + 1} ~${cz + pz} ~${cx + px} ~${outerSurfaceY + 19} ~${cz + pz} polished_deepslate`);
      }
      cmds.push(`fill ~${cx - 3} ~${outerSurfaceY + 10} ~${cz - 3} ~${cx + 3} ~${outerSurfaceY + 10} ~${cz + 3} smooth_stone`);
      cmds.push(`fill ~${cx - 3} ~${outerSurfaceY + 16} ~${cz - 3} ~${cx + 3} ~${outerSurfaceY + 16} ~${cz + 3} smooth_stone`);
      for (const yWin of [7, 12]) {
        cmds.push(`fill ~${cx - 1} ~${outerSurfaceY + yWin} ~${cz - 4} ~${cx + 1} ~${outerSurfaceY + yWin + 2} ~${cz - 4} glass`);
        cmds.push(`fill ~${cx - 1} ~${outerSurfaceY + yWin} ~${cz + 4} ~${cx + 1} ~${outerSurfaceY + yWin + 2} ~${cz + 4} glass`);
        cmds.push(`fill ~${cx - 4} ~${outerSurfaceY + yWin} ~${cz - 1} ~${cx - 4} ~${outerSurfaceY + yWin + 2} ~${cz + 1} glass`);
        cmds.push(`fill ~${cx + 4} ~${outerSurfaceY + yWin} ~${cz - 1} ~${cx + 4} ~${outerSurfaceY + yWin + 2} ~${cz + 1} glass`);
      }
      cmds.push(`fill ~${cx - 5} ~${outerSurfaceY + 19} ~${cz - 5} ~${cx + 5} ~${outerSurfaceY + 20} ~${cz + 5} polished_blackstone_bricks`);
      cmds.push(`fill ~${cx - 4} ~${outerSurfaceY + 20} ~${cz - 4} ~${cx + 4} ~${outerSurfaceY + 20} ~${cz + 4} air`);
      for (const [gx, gz] of [[-5, -5], [-5, 5], [5, -5], [5, 5]]) {
        cmds.push(`setblock ~${cx + gx} ~${outerSurfaceY + 21} ~${cz + gz} glowstone`);
      }
      cmds.push(`fill ~${cx - 3} ~${outerSurfaceY + 21} ~${cz - 3} ~${cx + 3} ~${outerSurfaceY + 22} ~${cz + 3} polished_blackstone_bricks`);
      cmds.push(`fill ~${cx - 2} ~${outerSurfaceY + 23} ~${cz - 2} ~${cx + 2} ~${outerSurfaceY + 24} ~${cz + 2} deepslate_bricks`);
      cmds.push(`fill ~${cx - 1} ~${outerSurfaceY + 25} ~${cz - 1} ~${cx + 1} ~${outerSurfaceY + 26} ~${cz + 1} polished_deepslate`);
      cmds.push(`setblock ~${cx} ~${outerSurfaceY + 27} ~${cz} gold_block`);
      cmds.push(`setblock ~${cx} ~${outerSurfaceY + 28} ~${cz} sea_lantern`);
    }
  }

  // 2. 36 evenly spaced 5x5 dirt planters with corner sea_lanterns on Middle ring (s=185)
  if (config.includePlanters) {
    const planters = sampleHexPerimeter(planterRingSide, planterCount).filter((p) => inQuadrant(p.x, p.z, quad));
    for (const p of planters) {
      cmds.push(`fill ~${p.x - 2} ~${middleSurfaceY} ~${p.z - 2} ~${p.x + 2} ~${middleSurfaceY + 1} ~${p.z + 2} polished_deepslate`);
      cmds.push(`fill ~${p.x - 1} ~${middleSurfaceY} ~${p.z - 1} ~${p.x + 1} ~${middleSurfaceY + 1} ~${p.z + 1} dirt`);
      cmds.push(`setblock ~${p.x - 2} ~${middleSurfaceY + 1} ~${p.z - 2} sea_lantern`);
      cmds.push(`setblock ~${p.x + 2} ~${middleSurfaceY + 1} ~${p.z + 2} sea_lantern`);
    }
  }

  // 3. 12 stepped radial bridges with support pillars
  if (config.includeBridges) {
    const bridges = getBridgeAnchors().filter((br) =>
      inQuadrant(Math.round((br.x1 + br.x2) * 0.5), Math.round((br.z1 + br.z2) * 0.5), quad)
    );
    for (const br of bridges) {
      const deckBlock = br.tier === 'inner' ? 'quartz_block' : 'smooth_stone';
      const steps = 10;
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const bx = Math.round(br.x1 + (br.x2 - br.x1) * t);
        const bz = Math.round(br.z1 + (br.z2 - br.z1) * t);
        const by = Math.round(br.yHigh + (br.yLow - br.yHigh) * t);
        cmds.push(`fill ~${bx - 2} ~${by} ~${bz - 2} ~${bx + 2} ~${by} ~${bz + 2} ${deckBlock}`);
        cmds.push(`fill ~${bx - 1} ~${by + 1} ~${bz - 1} ~${bx + 1} ~${by + 4} ~${bz + 1} air`);
        if (s % 5 === 0) {
          cmds.push(`fill ~${bx - 2} ~${br.yLow - 2} ~${bz - 2} ~${bx - 2} ~${by} ~${bz - 2} polished_deepslate`);
          cmds.push(`fill ~${bx + 2} ~${br.yLow - 2} ~${bz + 2} ~${bx + 2} ~${by} ~${bz + 2} polished_deepslate`);
        }
      }
    }
  }

  // 4. 12 falling void waterfalls + 12 tier-to-tier waterfalls
  if (config.includeCanalsAndWaterfalls) {
    for (const wf of getVoidWaterfallAnchors().filter((w) => inQuadrant(w.x, w.z, quad))) {
      const ox = Math.round(wf.x + wf.nx * 1);
      const oz = Math.round(wf.z + wf.nz * 1);
      cmds.push(`fill ~${ox - 1} ~${outerSurfaceY - 21} ~${oz - 1} ~${ox + 1} ~${outerSurfaceY} ~${oz + 1} water`);
      cmds.push(`setblock ~${wf.x} ~${outerSurfaceY} ~${wf.z} sea_lantern`);
    }
    for (const tf of sampleHexPerimeter(HEX_BASE_LOCKED_SPEC.innerSide, 6).filter((w) => inQuadrant(w.x, w.z, quad))) {
      cmds.push(`fill ~${tf.x - 1} ~${middleSurfaceY} ~${tf.z - 1} ~${tf.x + 1} ~${innerSurfaceY} ~${tf.z + 1} water`);
      cmds.push(`setblock ~${tf.x} ~${innerSurfaceY - 1} ~${tf.z} sea_lantern`);
    }
    for (const tf of sampleHexPerimeter(HEX_BASE_LOCKED_SPEC.middleSide, 6).filter((w) => inQuadrant(w.x, w.z, quad))) {
      cmds.push(`fill ~${tf.x - 1} ~${outerSurfaceY} ~${tf.z - 1} ~${tf.x + 1} ~${middleSurfaceY} ~${tf.z + 1} water`);
      cmds.push(`setblock ~${tf.x} ~${middleSurfaceY - 1} ~${tf.z} sea_lantern`);
    }
  }

  return cmds;
}

/** Only planters scoped to a single quadrant (used by `/function hexstructures`). */
function buildQuadrantPlantersOnly(config: HexBaseConfig, quad: HexQuadrantId): string[] {
  if (!config.includePlanters) return [];
  const { middleSurfaceY, planterRingSide, planterCount } = HEX_BASE_LOCKED_SPEC;
  const cmds: string[] = [];
  for (const p of sampleHexPerimeter(planterRingSide, planterCount).filter((pt) => inQuadrant(pt.x, pt.z, quad))) {
    cmds.push(`fill ~${p.x - 2} ~${middleSurfaceY} ~${p.z - 2} ~${p.x + 2} ~${middleSurfaceY + 1} ~${p.z + 2} polished_deepslate`);
    cmds.push(`fill ~${p.x - 1} ~${middleSurfaceY} ~${p.z - 1} ~${p.x + 1} ~${middleSurfaceY + 1} ~${p.z + 1} dirt`);
    cmds.push(`setblock ~${p.x - 2} ~${middleSurfaceY + 1} ~${p.z - 2} sea_lantern`);
    cmds.push(`setblock ~${p.x + 2} ~${middleSurfaceY + 1} ~${p.z + 2} sea_lantern`);
  }
  return cmds;
}

export interface BuiltHexBasePack {
  blob: Blob;
  bytes: Uint8Array;
  filename: string;
  mainCommand: string;
  structuresCoreCommand: string;
  structuresBaseCommand: string;
  cleanupCommand: string;
  waveCommands: { id: HexQuadrantId; label: string; command: string; chunkAreas: number }[];
  structureCommands: { id: HexStructureId; name: string; command: string }[];
  fileList: { path: string; sizeBytes: number }[];
  totalCommands: number;
  tickingAreas: TickAreaSummary;
}

export interface TickAreaSummary {
  totalAreas: number;
  maxActivePerWave: number;
  maxChunksPerArea: number;
  areas: TickingAreaBox[];
}

export function getHexBaseStats(config: HexBaseConfig): {
  footprint: string;
  planterCount: number;
  bridgeCount: number;
  waterfallCount: number;
  watchtowerCount: number;
  enabledStructureCount: number;
  ticking: TickAreaSummary;
} {
  const areas = buildQuadrantTickingAreas();
  const countsByWave = [0, 0, 0, 0];
  let maxChunks = 0;
  for (const a of areas) {
    countsByWave[a.waveIndex]++;
    if (a.chunkCount > maxChunks) maxChunks = a.chunkCount;
  }

  return {
    footprint: `${HEX_BASE_LOCKED_SPEC.outerFootprintX}×${HEX_BASE_LOCKED_SPEC.outerFootprintZ}`,
    planterCount: config.includePlanters ? HEX_BASE_LOCKED_SPEC.planterCount : 0,
    bridgeCount: config.includeBridges ? 12 : 0,
    waterfallCount: config.includeCanalsAndWaterfalls ? 24 : 0,
    watchtowerCount: config.includeWallsAndTowers ? 6 : 0,
    enabledStructureCount: HEX_STRUCTURES.filter((s) => config.enabledStructures[s.id]).length,
    ticking: {
      totalAreas: areas.length,
      maxActivePerWave: Math.max(...countsByWave),
      maxChunksPerArea: maxChunks,
      areas,
    },
  };
}

function generateUuidV4(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function splitAndAddFunction(
  addText: (path: string, content: string) => void,
  name: string,
  commands: string[],
  headerComment: string
): number {
  if (commands.length <= MAX_COMMANDS_PER_FUNCTION) {
    addText(`functions/${name}.mcfunction`, `# ${headerComment}\n${commands.join('\n')}\n`);
    return commands.length;
  }
  const partNames: string[] = [];
  for (let i = 0; i < commands.length; i += MAX_COMMANDS_PER_FUNCTION) {
    const partIndex = partNames.length + 1;
    const partName = `${name}_p${partIndex}`;
    partNames.push(partName);
    const slice = commands.slice(i, i + MAX_COMMANDS_PER_FUNCTION);
    addText(`functions/${partName}.mcfunction`, `# ${headerComment} (Part ${partIndex})\n${slice.join('\n')}\n`);
  }
  addText(
    `functions/${name}.mcfunction`,
    `# ${headerComment} (Dispatcher)\n${partNames.map((n) => `function ${n}`).join('\n')}\n`
  );
  return commands.length + partNames.length;
}

/**
 * Build the complete, 1-command automatic tick-driven Minecraft Bedrock `.mcpack` archive
 * for the 3-tier concentric Hexagonal Mega-Base (`min_engine_version: [1, 20, 0]`).
 */
export async function buildHexBasePack(
  config: HexBaseConfig,
  iconPngBytes?: Uint8Array
): Promise<BuiltHexBasePack> {
  const safeSlug = sanitizeSlug(config.name || 'hexbase_final', 'hexbase_final');
  const namespace = sanitizeNamespace(config.namespace || 'hexbase');

  const manifest = {
    format_version: 2,
    header: {
      name: config.name || 'HexBase Final v6.2',
      description:
        '3-Tier Floating Hexagonal Mega-Base (250/200/160) with automatic tick.json 4-wave chunk loading, 6 buildings, watchtowers & 36 planters.',
      uuid: generateUuidV4(),
      version: [6, 2, 0],
      min_engine_version: [1, 20, 0],
    },
    modules: [
      {
        type: 'data',
        uuid: generateUuidV4(),
        version: [6, 2, 0],
        description: `Verified Bedrock-syntax 250/200/160 base (${namespace})`,
      },
    ],
  };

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
  if (iconPngBytes && iconPngBytes.byteLength > 0) {
    addBinary('pack_icon.png', iconPngBytes);
  }

  let totalCommands = 0;

  // 1. Quadrant ticking areas (max 4 active at ANY moment, <= 90 chunks each, plain integer Y=0!)
  const allAreas = buildQuadrantTickingAreas();
  const quads: {
    id: HexQuadrantId;
    label: string;
    waveIndex: number;
    x1: number;
    z1: number;
    x2: number;
    z2: number;
    waveLabel: string;
  }[] = [
    { id: 'nw', label: 'NW Quadrant', waveIndex: 0, x1: -260, z1: -226, x2: 0, z2: 0, waveLabel: '1/4' },
    { id: 'ne', label: 'NE Quadrant', waveIndex: 1, x1: 1, z1: -226, x2: 260, z2: 0, waveLabel: '2/4' },
    { id: 'sw', label: 'SW Quadrant', waveIndex: 2, x1: -260, z1: 1, x2: 0, z2: 226, waveLabel: '3/4' },
    { id: 'se', label: 'SE Quadrant', waveIndex: 3, x1: 1, z1: 1, x2: 260, z2: 226, waveLabel: '4/4' },
  ];

  const removeAllAreas = allAreas.map((a) => `tickingarea remove ${a.name}`);
  const cleanupLines = [
    ...removeAllAreas,
    'kill @e[type=armor_stand,tag=hb_center]',
    'tellraw @a {"rawtext":[{"text":"§a[HexBase] §bALL DONE! §fEvery ring, structure, and planter is built!"}]}',
  ];
  totalCommands += splitAndAddFunction(addText, 'hexbase_cleanup', cleanupLines, 'Remove all ticking areas & anchor stand');

  // Helper: assign each outer-ring structure to the exact quadrant loaded for it
  // Portal sits at (0, -199) and NW's ticking area extends to +12 so Portal builds safely in NW!
  const structsForQuad = (quadId: HexQuadrantId) =>
    HEX_STRUCTURES.filter((s) => {
      if (!config.enabledStructures[s.id]) return false;
      if (s.id === 'portal') return quadId === 'nw';
      return inQuadrant(s.x, s.z, quadId);
    });

  // 2. Per-quadrant loaders + tick-separated geometry (floors, canals, details) + structures-only files
  const waveCommands: BuiltHexBasePack['waveCommands'] = [];
  for (const q of quads) {
    const qAreas = allAreas.filter((a) => a.id === q.id);
    const loadCmds = [
      ...removeAllAreas,
      ...qAreas.map((a) => `tickingarea add ~${a.x1} 0 ~${a.z1} ~${a.x2} 0 ~${a.z2} ${a.name}`),
    ];
    totalCommands += splitAndAddFunction(addText, `hb_load_${q.id}`, loadCmds, `Load ${q.label} ticking areas`);

    const floorCmds = buildQuadrantFloors(q.x1, q.z1, q.x2, q.z2, config);
    const canalCmds = buildQuadrantCanals(q.x1, q.z1, q.x2, q.z2, config);
    const qStructs = structsForQuad(q.id);
    const stLines: string[] = [];
    for (const s of qStructs) {
      stLines.push(...buildHexStructureCommands(s.id, { x: s.x, z: s.z, yOffset: s.yOffset, includeAnnounce: false }));
    }
    const detailCmds = [
      ...buildQuadrantDetails(config, q.id),
      ...stLines,
      `tellraw @a {"rawtext":[{"text":"§a[HexBase] §f${q.waveLabel} Built §e${q.label}§f!"}]}`,
    ];

    totalCommands += splitAndAddFunction(addText, `hb_${q.id}_floors`, floorCmds, `${q.label} floating decks`);
    totalCommands += splitAndAddFunction(addText, `hb_${q.id}_canals`, canalCmds, `${q.label} canals & rim walls`);
    totalCommands += splitAndAddFunction(addText, `hb_${q.id}_details`, detailCmds, `${q.label} towers, planters, bridges, waterfalls & buildings`);

    const stOnlyCmds = [
      ...stLines,
      ...buildQuadrantPlantersOnly(config, q.id),
      `tellraw @a {"rawtext":[{"text":"§a[HexBase] §f${q.waveLabel} Built §e${q.label} structures & planters§f!"}]}`,
    ];
    totalCommands += splitAndAddFunction(addText, `hb_st_${q.id}`, stOnlyCmds, `${q.label} structures & planters`);

    // Manual single-quadrant helper for debugging/inspection
    totalCommands += splitAndAddFunction(
      addText,
      `hexbase_wave_${q.id}`,
      [`function hb_${q.id}_floors`, `function hb_${q.id}_canals`, `function hb_${q.id}_details`],
      `${q.label} manual wave runner`
    );

    waveCommands.push({
      id: q.id,
      label: q.label,
      command: `/function hexbase_wave_${q.id}`,
      chunkAreas: qAreas.length,
    });
  }

  // 3. Individual building builders (spawn right in front of the player at ~0 ~0 ~-14!)
  const structureCommands: BuiltHexBasePack['structureCommands'] = [];
  for (const spec of HEX_STRUCTURES) {
    const cmds = buildHexStructureCommands(spec.id);
    totalCommands += splitAndAddFunction(addText, spec.functionName, cmds, `${spec.name} (spawns 14 blocks ahead)`);
    if (config.enabledStructures[spec.id]) {
      structureCommands.push({
        id: spec.id,
        name: spec.name,
        command: `/function ${spec.functionName}`,
      });
    }
  }

  // 4. Tick-driven state machine (`functions/tick.json` + `functions/hb_tick.mcfunction`)
  // Automatically runs every game tick (20 ticks/s) when an invisible armor stand `hb_center` is active!
  addText('functions/tick.json', JSON.stringify({ values: ['hb_tick'] }, null, 2));
  const tickLines = [
    'scoreboard players add @e[type=armor_stand,tag=hb_center] hb_t 1',
    // --- Full Base (`hb_full`): 45-tick load wait per quadrant, separate ticks for floors/canals/details ---
    'execute as @e[type=armor_stand,tag=hb_center,tag=hb_full,scores={hb_t=45}] at @s run function hb_nw_floors',
    'execute as @e[type=armor_stand,tag=hb_center,tag=hb_full,scores={hb_t=60}] at @s run function hb_nw_canals',
    'execute as @e[type=armor_stand,tag=hb_center,tag=hb_full,scores={hb_t=75}] at @s run function hb_nw_details',
    'execute as @e[type=armor_stand,tag=hb_center,tag=hb_full,scores={hb_t=85}] at @s run function hb_load_ne',
    'execute as @e[type=armor_stand,tag=hb_center,tag=hb_full,scores={hb_t=130}] at @s run function hb_ne_floors',
    'execute as @e[type=armor_stand,tag=hb_center,tag=hb_full,scores={hb_t=145}] at @s run function hb_ne_canals',
    'execute as @e[type=armor_stand,tag=hb_center,tag=hb_full,scores={hb_t=160}] at @s run function hb_ne_details',
    'execute as @e[type=armor_stand,tag=hb_center,tag=hb_full,scores={hb_t=170}] at @s run function hb_load_sw',
    'execute as @e[type=armor_stand,tag=hb_center,tag=hb_full,scores={hb_t=215}] at @s run function hb_sw_floors',
    'execute as @e[type=armor_stand,tag=hb_center,tag=hb_full,scores={hb_t=230}] at @s run function hb_sw_canals',
    'execute as @e[type=armor_stand,tag=hb_center,tag=hb_full,scores={hb_t=245}] at @s run function hb_sw_details',
    'execute as @e[type=armor_stand,tag=hb_center,tag=hb_full,scores={hb_t=255}] at @s run function hb_load_se',
    'execute as @e[type=armor_stand,tag=hb_center,tag=hb_full,scores={hb_t=300}] at @s run function hb_se_floors',
    'execute as @e[type=armor_stand,tag=hb_center,tag=hb_full,scores={hb_t=315}] at @s run function hb_se_canals',
    'execute as @e[type=armor_stand,tag=hb_center,tag=hb_full,scores={hb_t=330}] at @s run function hb_se_details',
    'execute as @e[type=armor_stand,tag=hb_center,tag=hb_full,scores={hb_t=340}] at @s run function hexbase_cleanup',
    // --- Structures + 36 Planters only (`hb_only`) ---
    'execute as @e[type=armor_stand,tag=hb_center,tag=hb_only,scores={hb_t=45}] at @s run function hb_st_nw',
    'execute as @e[type=armor_stand,tag=hb_center,tag=hb_only,scores={hb_t=55}] at @s run function hb_load_ne',
    'execute as @e[type=armor_stand,tag=hb_center,tag=hb_only,scores={hb_t=100}] at @s run function hb_st_ne',
    'execute as @e[type=armor_stand,tag=hb_center,tag=hb_only,scores={hb_t=110}] at @s run function hb_load_sw',
    'execute as @e[type=armor_stand,tag=hb_center,tag=hb_only,scores={hb_t=155}] at @s run function hb_st_sw',
    'execute as @e[type=armor_stand,tag=hb_center,tag=hb_only,scores={hb_t=165}] at @s run function hb_load_se',
    'execute as @e[type=armor_stand,tag=hb_center,tag=hb_only,scores={hb_t=210}] at @s run function hb_st_se',
    'execute as @e[type=armor_stand,tag=hb_center,tag=hb_only,scores={hb_t=220}] at @s run function hexbase_cleanup',
  ];
  totalCommands += splitAndAddFunction(addText, 'hb_tick', tickLines, 'Automatic tick.json 4-wave scheduler');

  // 5. One-command launchers (`/function hexbase_final`, `/function hexstructures`, `/function hexstructures_core`)
  const makeLauncher = (modeTag: 'hb_full' | 'hb_only', msg: string) => [
    'scoreboard objectives add hb_t dummy',
    'kill @e[type=armor_stand,tag=hb_center]',
    'setblock ~ ~-1 ~ gold_block',
    'summon armor_stand ~ ~ ~',
    'tag @e[type=armor_stand,c=1,r=3] add hb_center',
    `tag @e[type=armor_stand,tag=hb_center] add ${modeTag}`,
    'effect @e[type=armor_stand,tag=hb_center] invisibility 45 1 true',
    'scoreboard players set @e[type=armor_stand,tag=hb_center] hb_t 1',
    'function hb_load_nw',
    `tellraw @a {"rawtext":[{"text":"${msg}"}]}`,
  ];

  totalCommands += splitAndAddFunction(
    addText,
    'hexbase_final',
    makeLauncher(
      'hb_full',
      '§a[HexBase] §fStarting §e250/200/160 Base + Structures + 36 Planters§f... Please wait ~17 seconds!'
    ),
    'One-command full automatic HexBase builder'
  );

  totalCommands += splitAndAddFunction(
    addText,
    'hexstructures',
    makeLauncher(
      'hb_only',
      '§a[HexBase] §fStarting §eOuter Ring Structures + 36 Planters§f... Please wait ~11 seconds!'
    ),
    'One-command structures & planters builder at Y+0'
  );

  totalCommands += splitAndAddFunction(
    addText,
    'hexstructures_core',
    ['execute positioned ~ ~-13 ~ run function hexstructures'],
    'Structures & planters from Inner Core (Y+13)'
  );

  const instructions = [
    `${config.name || 'HexBase Final v6.2'} — Automatic Tick-Driven Hexagonal Mega-Base`,
    '================================================================================',
    '',
    'HOW IT WORKS (100% Automatic — ONE command!):',
    'Uses functions/tick.json + an invisible gold-block-anchored armor stand to automatically',
    'load 4 quadrant waves (NW -> NE -> SW -> SE, max 4 active ticking areas at a time), wait',
    '45 game ticks (~2.25s) for chunks to finish loading, build floors/canals/details/buildings',
    'on separate ticks, and clean up every temporary ticking area when complete.',
    '',
    'INSTALL:',
    '1. Remove any OLD HexBase pack in Settings -> Storage -> Behavior Packs first.',
    '2. Tap/open this .mcpack to import into Minecraft Bedrock / MCPE.',
    '3. Enable Cheats & activate this pack under Behavior Packs -> My Packs.',
    '',
    'RUN ONE COMMAND:',
    '  /function hexbase_final        Full 3-tier mega-base (~17 sec auto-build, stand at Y+0)',
    '  /function hexstructures_core   Structures + 36 planters when standing on Inner Core (Y+13)',
    '  /function hexstructures        Structures + 36 planters when standing at Y+0',
    '  /function hexbase_cleanup      Emergency remove all ticking areas & anchor stand',
    '',
    'SPAWN ANY SINGLE BUILDING RIGHT IN FRONT OF YOU (14 blocks ahead):',
    ...HEX_STRUCTURES.map((s) => `  /function ${s.functionName.padEnd(18)} ${s.name}`),
    '',
    'LOCKED DIMENSIONS (centered at X=0, Z=0):',
    '- Outer Ring:  250/side (500 x 433), floating deck Y-1',
    '- Middle Ring: 200/side (400 x 346), floating deck Y+6 (36 planters at s=185)',
    '- Inner Core:  160/side (320 x 277), floating deck Y+13 (open moss sanctuary)',
    '',
  ].join('\n');
  addText('BUILD_INSTRUCTIONS.txt', instructions);

  const bytes = await zip.generateAsync({
    type: 'uint8array',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });

  const stats = getHexBaseStats(config);
  return {
    blob: new Blob([bytes.slice()], { type: 'application/octet-stream' }),
    bytes,
    filename: `${safeSlug}.mcpack`,
    mainCommand: '/function hexbase_final',
    structuresCoreCommand: '/function hexstructures_core',
    structuresBaseCommand: '/function hexstructures',
    cleanupCommand: '/function hexbase_cleanup',
    waveCommands,
    structureCommands,
    fileList,
    totalCommands,
    tickingAreas: stats.ticking,
  };
}
