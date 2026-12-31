import {
  findNearestBlock,
  luminance,
  MINECRAFT_BLOCKS,
  type MinecraftBlock,
} from './palette';
import {
  buildTerrainSpot,
  type TerrainAnalysisSummary,
  type TerrainStyle,
} from './terrainEngine';

export type { TerrainAnalysisSummary, TerrainStyle };
export type BuildMode = 'wall' | 'floor' | 'relief' | 'terrain' | 'statue';
export type FacingDirection = 'south' | 'north' | 'east' | 'west';
export type StatueSculptStyle = 'cinematic' | 'high_relief' | 'rounded';
export type MonoPattern = 'light_sculpt' | 'outline' | 'silhouette';

export const MAX_WIDTH_BLOCKS = 320;
export const MAX_HEIGHT_BLOCKS = 320;
export const MAX_DEPTH_BLOCKS = 128;

export interface ConversionOptions {
  mode: BuildMode;
  width: number;
  /** Relief / Terrain / Statue depth or max height, OR Wall / Floor slab thickness */
  depth: number;
  facing: FacingDirection;
  alphaThreshold: number;
  dither: boolean;
  hollow: boolean;
  /** Invert luminance mapping for Relief/Terrain/Statue (dark = high instead of bright = high) */
  invertDepth: boolean;
  /** Smooth height transitions (3x3 box pass) for cleaner natural terrains and rounded statues */
  smoothHeight?: boolean;
  /** Add a stepped architectural stone plinth beneath freestanding Statue builds */
  addPedestal?: boolean;
  /** Sculpt profile for 3D Statue mode: cinematic multi-cue diorama, deep high-relief, or classic rounded cutout */
  sculptStyle?: StatueSculptStyle;
  /** Edge & armor detail carving strength in [0, 100] (default 65) */
  sculptDetail?: number;
  /** Optional single-block sculpture material (e.g. 'minecraft:end_rod') */
  monoBlockId?: string | null;
  /** Pattern strategy when sculpting with a single block (light stipple, edge wireframe, or solid silhouette) */
  monoPattern?: MonoPattern;
  /** Brightness/edge cutoff in [0, 100] for single-block sculptures (higher = airier, more negative space) */
  monoThreshold?: number;
  /** Optional dark matte backdrop plane behind single-block sculptures */
  monoBacking?: boolean;
  /** Terrain generation style: directional Terrain Spot, Alpine peaks, Terraced plateaus, or faithful Heightmap */
  terrainStyle?: TerrainStyle;
  /** Terrain smoothing strength [0..100] (default 60) */
  terrainSmooth?: number;
  /** Terrain water basin level as % of height [0..55] (default 24; 0 disables water) */
  terrainWaterLevel?: number;
  /** Paint natural Minecraft soil, rock, sand, snow & cliff strata layers */
  terrainStrata?: boolean;
  /** Detect foliage & place upright 3D standing trees (+Y) on land */
  terrainTrees?: boolean;
  /** Detect & trim upper sky/cloud regions so sky never becomes a giant vertical cliff wall */
  terrainTrimSky?: boolean;
  /** Deterministic variation seed (same preset + same seed => identical terrain) */
  terrainSeed?: number;
}

export interface Voxel {
  x: number;
  y: number;
  z: number;
  blockId: string;
}

export interface VoxelGrid {
  sizeX: number;
  sizeY: number;
  sizeZ: number;
  /** Flat array of length sizeX * sizeY * sizeZ storing palette index, or -1 for air.
   * Index layout matches Bedrock .mcstructure: (x * sizeY + y) * sizeZ + z */
  cells: Int32Array;
  /** Unique Minecraft block IDs referenced by cells */
  palette: string[];
  /** Total non-air blocks placed */
  blockCount: number;
  /** Blocks removed by hollow culling */
  hollowedCount: number;
  /** Material bill of quantities (blockId -> count) */
  counts: Record<string, number>;
  /** 2D front/top preview metadata for blueprint rendering */
  blueprint: {
    width: number;
    height: number;
    cells: (string | null)[];
  };
  /** Optional directional terrain analysis summary (set in Terrain mode) */
  terrainSummary?: TerrainAnalysisSummary;
}

export interface RawImageBuffer {
  width: number;
  height: number;
  /** Standard RGBA byte array of length width * height * 4 */
  data: Uint8ClampedArray;
}

export function gridIndex(
  x: number,
  y: number,
  z: number,
  sizeY: number,
  sizeZ: number
): number {
  return (x * sizeY + y) * sizeZ + z;
}

/**
 * Area-averaged box downsample from an arbitrary RGBA image buffer
 * to target integer width x height, preserving clean edges and colors.
 */
export function downsampleImage(
  src: RawImageBuffer,
  targetWidth: number,
  targetHeight: number
): RawImageBuffer {
  const tw = Math.max(1, Math.round(targetWidth));
  const th = Math.max(1, Math.round(targetHeight));
  const out = new Uint8ClampedArray(tw * th * 4);

  const scaleX = src.width / tw;
  const scaleY = src.height / th;

  for (let ty = 0; ty < th; ty++) {
    const sy0 = ty * scaleY;
    const sy1 = (ty + 1) * scaleY;
    const iy0 = Math.floor(sy0);
    const iy1 = Math.min(src.height - 1, Math.floor(Math.max(sy0, sy1 - 1e-6)));

    for (let tx = 0; tx < tw; tx++) {
      const sx0 = tx * scaleX;
      const sx1 = (tx + 1) * scaleX;
      const ix0 = Math.floor(sx0);
      const ix1 = Math.min(src.width - 1, Math.floor(Math.max(sx0, sx1 - 1e-6)));

      let sumR = 0;
      let sumG = 0;
      let sumB = 0;
      let sumA = 0;
      let weightAlpha = 0;
      let totalWeight = 0;

      for (let sy = iy0; sy <= iy1; sy++) {
        const wy = Math.min(sy + 1, sy1) - Math.max(sy, sy0);
        if (wy <= 0) continue;
        for (let sx = ix0; sx <= ix1; sx++) {
          const wx = Math.min(sx + 1, sx1) - Math.max(sx, sx0);
          if (wx <= 0) continue;
          const w = wx * wy;
          const idx = (sy * src.width + sx) * 4;
          const a = src.data[idx + 3] / 255;
          sumR += src.data[idx] * a * w;
          sumG += src.data[idx + 1] * a * w;
          sumB += src.data[idx + 2] * a * w;
          sumA += src.data[idx + 3] * w;
          weightAlpha += a * w;
          totalWeight += w;
        }
      }

      const oIdx = (ty * tw + tx) * 4;
      if (totalWeight > 0 && weightAlpha > 1e-6) {
        out[oIdx] = Math.round(Math.min(255, Math.max(0, sumR / weightAlpha)));
        out[oIdx + 1] = Math.round(Math.min(255, Math.max(0, sumG / weightAlpha)));
        out[oIdx + 2] = Math.round(Math.min(255, Math.max(0, sumB / weightAlpha)));
        out[oIdx + 3] = Math.round(Math.min(255, Math.max(0, sumA / totalWeight)));
      }
    }
  }

  return { width: tw, height: th, data: out };
}

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : v;
}

/**
 * Compute target 2D pixel grid dimensions preserving aspect ratio
 * within extended megastructure MCPE build limits (up to 160 wide, 192 tall).
 */
export function computeTargetDimensions(
  srcWidth: number,
  srcHeight: number,
  targetWidth: number
): { width: number; height: number } {
  const safeW = Math.max(4, Math.min(MAX_WIDTH_BLOCKS, Math.round(targetWidth)));
  const ratio = srcWidth > 0 ? srcHeight / srcWidth : 1;
  const rawH = Math.round(safeW * ratio);
  const safeH = Math.max(4, Math.min(MAX_HEIGHT_BLOCKS, rawH));
  return { width: safeW, height: safeH };
}

/**
 * Quantize an RGBA image buffer into a 2D array of Minecraft block IDs (or null for air)
 * with optional Floyd-Steinberg error-diffusion dithering.
 */
export function quantizeImageToBlocks(
  img: RawImageBuffer,
  activeBlocks: MinecraftBlock[],
  alphaThreshold: number,
  dither: boolean
): { blockIds: (string | null)[]; heights: Float32Array } {
  const pool = activeBlocks.length > 0 ? activeBlocks : MINECRAFT_BLOCKS;
  const total = img.width * img.height;
  const blockIds: (string | null)[] = new Array(total).fill(null);
  const heights = new Float32Array(total);

  const rgb = new Float32Array(total * 3);
  for (let i = 0; i < total; i++) {
    rgb[i * 3] = img.data[i * 4];
    rgb[i * 3 + 1] = img.data[i * 4 + 1];
    rgb[i * 3 + 2] = img.data[i * 4 + 2];
    heights[i] = luminance(img.data[i * 4], img.data[i * 4 + 1], img.data[i * 4 + 2]);
  }

  for (let y = 0; y < img.height; y++) {
    // Serpentine (alternating row direction) prevents diagonal streaking on smooth skies & glows
    const reverse = dither && y % 2 === 1;
    const xStart = reverse ? img.width - 1 : 0;
    const xEnd = reverse ? -1 : img.width;
    const xStep = reverse ? -1 : 1;

    for (let x = xStart; x !== xEnd; x += xStep) {
      const i = y * img.width + x;
      const alpha = img.data[i * 4 + 3];
      if (alpha < alphaThreshold) {
        blockIds[i] = null;
        continue;
      }

      const r = clampByte(rgb[i * 3]);
      const g = clampByte(rgb[i * 3 + 1]);
      const b = clampByte(rgb[i * 3 + 2]);
      const match = findNearestBlock(r, g, b, pool);
      blockIds[i] = match.id;

      if (dither) {
        // Gentle 82% error damping avoids ringing halos around sharp high-contrast armor/faces
        const errR = Math.max(-52, Math.min(52, (r - match.rgb[0]) * 0.82));
        const errG = Math.max(-52, Math.min(52, (g - match.rgb[1]) * 0.82));
        const errB = Math.max(-52, Math.min(52, (b - match.rgb[2]) * 0.82));

        const spread = (nx: number, ny: number, factor: number) => {
          if (nx < 0 || nx >= img.width || ny < 0 || ny >= img.height) return;
          const ni = ny * img.width + nx;
          if (img.data[ni * 4 + 3] < alphaThreshold) return;
          rgb[ni * 3] += errR * factor;
          rgb[ni * 3 + 1] += errG * factor;
          rgb[ni * 3 + 2] += errB * factor;
        };

        spread(x + xStep, y, 7 / 16);
        spread(x - xStep, y + 1, 3 / 16);
        spread(x, y + 1, 5 / 16);
        spread(x + xStep, y + 1, 1 / 16);
      }
    }
  }

  return { blockIds, heights };
}

/**
 * 2-pass Chamfer distance transform normalized to [0, 1] inside the solid silhouette.
 * Produces smooth rounded volume thickness so double-sided statues swell organically
 * at their core and taper toward edges (arms, crown, shield rim).
 */
export function computeSilhouetteThickness(
  blockIds: (string | null)[],
  width: number,
  height: number
): Float32Array {
  const total = width * height;
  const dist = new Float32Array(total);
  const INF = 1e6;

  // Seed boundary pixels against background/out-of-bounds
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      if (!blockIds[i]) {
        dist[i] = 0;
      } else if (x === 0 || y === 0 || x === width - 1 || y === height - 1) {
        dist[i] = 1;
      } else {
        dist[i] = INF;
      }
    }
  }

  // Forward pass
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      if (dist[i] === 0) continue;
      let d = dist[i];
      if (x > 0) d = Math.min(d, dist[i - 1] + 1);
      if (y > 0) d = Math.min(d, dist[i - width] + 1);
      if (x > 0 && y > 0) d = Math.min(d, dist[i - width - 1] + 1.414);
      if (x + 1 < width && y > 0) d = Math.min(d, dist[i - width + 1] + 1.414);
      dist[i] = d;
    }
  }

  // Backward pass
  let maxDist = 1;
  for (let y = height - 1; y >= 0; y--) {
    for (let x = width - 1; x >= 0; x--) {
      const i = y * width + x;
      if (dist[i] === 0) continue;
      let d = dist[i];
      if (x + 1 < width) d = Math.min(d, dist[i + 1] + 1);
      if (y + 1 < height) d = Math.min(d, dist[i + width] + 1);
      if (x + 1 < width && y + 1 < height) d = Math.min(d, dist[i + width + 1] + 1.414);
      if (x > 0 && y + 1 < height) d = Math.min(d, dist[i + width - 1] + 1.414);
      dist[i] = d;
      if (d > maxDist) maxDist = d;
    }
  }

  // Elliptical profile curve (sqrt(1 - (1 - t)^2)) for natural rounded sculpture curvature
  const normalized = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    if (!blockIds[i]) continue;
    const t = Math.min(1, dist[i] / maxDist);
    normalized[i] = Math.sqrt(Math.max(0, 1 - (1 - t) * (1 - t)));
  }
  return normalized;
}

/**
 * Compute normalized Sobel edge-detail magnitude in [0, 1].
 * Highlights sharp armor plates, faces, shields, capes, ruins, and energy outlines
 * so complex artwork carves crisp raised features in 3D instead of melting into a soft pillow.
 */
export function computeEdgeDetailField(
  heights: Float32Array,
  width: number,
  height: number
): Float32Array {
  const out = new Float32Array(width * height);
  if (width < 3 || height < 3) return out;

  let maxMag = 0.001;
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x;
      const tl = heights[i - width - 1];
      const t = heights[i - width];
      const tr = heights[i - width + 1];
      const l = heights[i - 1];
      const r = heights[i + 1];
      const bl = heights[i + width - 1];
      const b = heights[i + width];
      const br = heights[i + width + 1];

      const gx = -tl + tr - 2 * l + 2 * r - bl + br;
      const gy = -tl - 2 * t - tr + bl + 2 * b + br;
      const mag = Math.sqrt(gx * gx + gy * gy);
      out[i] = mag;
      if (mag > maxMag) maxMag = mag;
    }
  }

  for (let i = 0; i < out.length; i++) {
    // Gentle gamma boosts subtle armor/face contours without blowing out hard borders
    out[i] = Math.pow(Math.min(1, out[i] / maxMag), 0.65);
  }
  return out;
}

/**
 * Compute warm/focal saliency bias in [0, 1] from sampled RGBA buffer.
 * Helps golden beams, glowing reactors, crimson capes, and sunlit faces separate
 * cleanly from cool slate smoke and distant skies.
 */
function computeFocalField(img: RawImageBuffer): Float32Array {
  const total = img.width * img.height;
  const out = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    const r = img.data[i * 4] / 255;
    const g = img.data[i * 4 + 1] / 255;
    const b = img.data[i * 4 + 2] / 255;
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const sat = maxC > 0 ? (maxC - minC) / maxC : 0;
    const warmth = Math.max(0, Math.min(1, 0.5 + (r - b) * 0.65));
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    out[i] = Math.min(1, sat * 0.45 + warmth * 0.25 + lum * 0.3);
  }
  return out;
}

/** 3x3 weighted Gaussian-like height smoothing pass (only over solid pixels). */
function smoothField(
  src: Float32Array,
  blockIds: (string | null)[],
  width: number,
  height: number,
  passes = 1
): Float32Array {
  let curr = new Float32Array(src);
  for (let p = 0; p < passes; p++) {
    const next = new Float32Array(curr.length);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = y * width + x;
        if (!blockIds[i]) continue;
        let sum = 0;
        let wSum = 0;
        for (let dy = -1; dy <= 1; dy++) {
          const ny = y + dy;
          if (ny < 0 || ny >= height) continue;
          for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx;
            if (nx < 0 || nx >= width) continue;
            const ni = ny * width + nx;
            if (!blockIds[ni]) continue;
            const w = dx === 0 && dy === 0 ? 4 : dx === 0 || dy === 0 ? 2 : 1;
            sum += curr[ni] * w;
            wSum += w;
          }
        }
        next[i] = wSum > 0 ? sum / wSum : curr[i];
      }
    }
    curr = next;
  }
  return curr;
}

/** Rotate a voxel grid around the vertical Y axis so the structure faces the chosen direction. */
function rotateCoords(
  x: number,
  y: number,
  z: number,
  sizeX: number,
  sizeZ: number,
  facing: FacingDirection
): [number, number, number] {
  switch (facing) {
    case 'south':
      return [x, y, z];
    case 'north':
      return [sizeX - 1 - x, y, sizeZ - 1 - z];
    case 'east':
      return [z, y, sizeX - 1 - x];
    case 'west':
      return [sizeZ - 1 - z, y, x];
  }
}

/**
 * Remove fully enclosed interior voxels (all 6 orthogonal neighbors are solid)
 * while preserving the exact exterior silhouette of the structure.
 */
function hollowGrid(
  cells: Int32Array,
  sizeX: number,
  sizeY: number,
  sizeZ: number,
  transparentIndices?: Set<number>
): { result: Int32Array<ArrayBuffer>; removed: number } {
  const result = new Int32Array(cells.length);
  result.set(cells);
  let removed = 0;

  const isOpaque = (idx: number) => {
    const v = cells[idx];
    if (v === -1) return false;
    if (transparentIndices && transparentIndices.has(v)) return false;
    return true;
  };

  for (let x = 1; x < sizeX - 1; x++) {
    for (let y = 1; y < sizeY - 1; y++) {
      for (let z = 1; z < sizeZ - 1; z++) {
        const idx = gridIndex(x, y, z, sizeY, sizeZ);
        if (!isOpaque(idx)) continue;

        const n1 = isOpaque(gridIndex(x - 1, y, z, sizeY, sizeZ));
        const n2 = isOpaque(gridIndex(x + 1, y, z, sizeY, sizeZ));
        const n3 = isOpaque(gridIndex(x, y - 1, z, sizeY, sizeZ));
        const n4 = isOpaque(gridIndex(x, y + 1, z, sizeY, sizeZ));
        const n5 = isOpaque(gridIndex(x, y, z - 1, sizeY, sizeZ));
        const n6 = isOpaque(gridIndex(x, y, z + 1, sizeY, sizeZ));

        if (n1 && n2 && n3 && n4 && n5 && n6) {
          result[idx] = -1;
          removed++;
        }
      }
    }
  }

  return { result, removed };
}

/**
 * Convert a raw RGBA image buffer into a complete Minecraft Bedrock VoxelGrid.
 */
export function voxelizeImage(
  src: RawImageBuffer,
  activeBlocks: MinecraftBlock[],
  options: ConversionOptions
): VoxelGrid {
  const { width: tw, height: th } = computeTargetDimensions(
    src.width,
    src.height,
    options.width
  );
  const sampled = downsampleImage(src, tw, th);
  const { blockIds: baseBlockIds, heights: rawHeights } = quantizeImageToBlocks(
    sampled,
    activeBlocks,
    options.alphaThreshold,
    options.dither
  );

  const monoId = options.monoBlockId || null;
  const monoPattern: MonoPattern = options.monoPattern ?? 'light_sculpt';
  const monoThreshold = Math.max(0, Math.min(1, (options.monoThreshold ?? 30) / 100));
  const isMono = Boolean(monoId);
  const isEndRodOrAiry =
    monoId === 'minecraft:end_rod' ||
    monoId === 'minecraft:iron_bars' ||
    monoId === 'minecraft:glass';

  // Ordered 4x4 Bayer threshold matrix gives crisp holographic light-sculpture lattices
  const bayer4 = [
    0 / 16, 8 / 16, 2 / 16, 10 / 16,
    12 / 16, 4 / 16, 14 / 16, 6 / 16,
    3 / 16, 11 / 16, 1 / 16, 9 / 16,
    15 / 16, 7 / 16, 13 / 16, 5 / 16,
  ];

  // Precompute edge field early when mono outline / light_sculpt / relief / statue needs it
  const monoEdgeField = isMono ? computeEdgeDetailField(rawHeights, tw, th) : null;

  const blockIds: (string | null)[] = isMono
    ? baseBlockIds.map((orig, i) => {
        if (!orig) return null;
        if (monoPattern === 'silhouette') return monoId;
        const x = i % tw;
        const y = (i - x) / tw;
        const lum = options.invertDepth ? 1 - rawHeights[i] : rawHeights[i];
        const edge = monoEdgeField ? monoEdgeField[i] : 0;

        if (monoPattern === 'outline') {
          // Trace sharp armor plates, faces, shields, capes & silhouettes in luminous wireframes
          const cutoff = 0.14 + monoThreshold * 0.56;
          return edge >= cutoff ? monoId : null;
        }

        // 'light_sculpt': bright subjects & edges pack densely; mid-tones stipple cleanly; dark background clears away
        const signal = Math.min(1, Math.pow(lum, 0.82) * 0.78 + edge * 0.56);
        if (signal < monoThreshold * 0.56) return null;
        const remapped = Math.max(
          0,
          Math.min(1, (signal - monoThreshold * 0.36) / Math.max(0.15, 1 - monoThreshold * 0.36))
        );
        const threshold = bayer4[(y & 3) * 4 + (x & 3)];
        return remapped >= threshold ? monoId : null;
      })
    : baseBlockIds;

  const heights = options.smoothHeight
    ? smoothField(rawHeights, blockIds, tw, th, tw >= 64 ? 2 : 1)
    : rawHeights;

  const depthClamped = Math.max(1, Math.min(MAX_DEPTH_BLOCKS, Math.round(options.depth)));
  const usePedestal = options.mode === 'statue' && Boolean(options.addPedestal) && !isMono;
  const pedestalHeight = usePedestal ? Math.max(3, Math.min(8, Math.round(th * 0.08))) : 0;

  let baseX: number;
  let baseY: number;
  let baseZ: number;

  if (options.mode === 'wall') {
    baseX = tw;
    baseY = th;
    baseZ = depthClamped;
  } else if (options.mode === 'floor') {
    baseX = tw;
    baseY = depthClamped;
    baseZ = th;
  } else if (options.mode === 'relief') {
    baseX = tw;
    baseY = th;
    baseZ = Math.max(2, depthClamped);
  } else if (options.mode === 'statue') {
    // Double-sided freestanding rounded sculpture
    baseX = tw;
    baseY = th + pedestalHeight;
    baseZ = Math.max(isMono ? 2 : 4, depthClamped);
  } else {
    // terrain heightmap
    baseX = tw;
    baseY = Math.max(2, depthClamped);
    baseZ = th;
  }

  const rotated = options.facing === 'east' || options.facing === 'west';
  const sizeX = rotated ? baseZ : baseX;
  const sizeY = baseY;
  const sizeZ = rotated ? baseX : baseZ;

  const palette: string[] = [];
  const paletteIndex = new Map<string, number>();
  const getPaletteIdx = (blockId: string): number => {
    const existing = paletteIndex.get(blockId);
    if (existing !== undefined) return existing;
    const next = palette.length;
    palette.push(blockId);
    paletteIndex.set(blockId, next);
    return next;
  };

  const rawCells = new Int32Array(sizeX * sizeY * sizeZ);
  rawCells.fill(-1);

  const setVoxel = (bx: number, by: number, bz: number, blockId: string) => {
    const [rx, ry, rz] = rotateCoords(bx, by, bz, baseX, baseZ, options.facing);
    if (rx < 0 || rx >= sizeX || ry < 0 || ry >= sizeY || rz < 0 || rz >= sizeZ) return;
    rawCells[gridIndex(rx, ry, rz, sizeY, sizeZ)] = getPaletteIdx(blockId);
  };

  const stoneFallbackId =
    isMono && monoId
      ? monoId
      : activeBlocks.find((b) => b.id === 'minecraft:stone')?.id ??
        activeBlocks[0]?.id ??
        'minecraft:stone';
  const plinthDarkId =
    isMono && monoId
      ? monoId
      : activeBlocks.find((b) => b.id === 'minecraft:deepslate_bricks')?.id ??
        activeBlocks.find((b) => b.id === 'minecraft:stone_bricks')?.id ??
        stoneFallbackId;
  const plinthTrimId =
    isMono && monoId
      ? monoId
      : activeBlocks.find((b) => b.id === 'minecraft:stone_bricks')?.id ??
        activeBlocks.find((b) => b.id === 'minecraft:polished_andesite')?.id ??
        stoneFallbackId;

  const sculptStyle: StatueSculptStyle = options.sculptStyle ?? 'cinematic';
  const detailStrength = Math.max(0, Math.min(1, (options.sculptDetail ?? 65) / 100));

  // Count transparent pixels to detect isolated cutouts vs full-bleed cinematic scenes
  let solidPixels = 0;
  for (let i = 0; i < blockIds.length; i++) {
    if (blockIds[i]) solidPixels++;
  }
  const solidRatio = blockIds.length > 0 ? solidPixels / blockIds.length : 1;
  const isFullFrameScene = solidRatio > 0.94;

  const thicknessField =
    options.mode === 'statue'
      ? smoothField(
          computeSilhouetteThickness(blockIds, tw, th),
          blockIds,
          tw,
          th,
          options.smoothHeight ? 2 : 1
        )
      : null;

  const needsDetailField =
    (options.mode === 'statue' || options.mode === 'relief') &&
    (sculptStyle !== 'rounded' || detailStrength > 0.05);
  const edgeField = needsDetailField
    ? monoEdgeField ?? computeEdgeDetailField(rawHeights, tw, th)
    : null;
  const focalField =
    options.mode === 'statue' && sculptStyle !== 'rounded'
      ? computeFocalField(sampled)
      : null;

  // Optional dark shadow backdrop so floating End Rod statues pop in bright daylight MCPE worlds
  if (isMono && options.monoBacking && (options.mode === 'statue' || options.mode === 'wall' || options.mode === 'relief')) {
    for (let py = 0; py < th; py++) {
      const worldY = th - 1 - py + pedestalHeight;
      for (let px = 0; px < tw; px++) {
        setVoxel(px, worldY, 0, 'minecraft:black_concrete');
      }
    }
  }

  let terrainSummary: TerrainAnalysisSummary | undefined;

  if (options.mode === 'terrain' && !isMono) {
    const smoothVal =
      options.terrainSmooth !== undefined
        ? options.terrainSmooth
        : options.smoothHeight === false
        ? 0
        : 60;
    const terrainResult = buildTerrainSpot(
      sampled,
      blockIds,
      rawHeights,
      baseY,
      {
        style: options.terrainStyle ?? 'spot',
        smooth: smoothVal,
        waterLevel: options.terrainWaterLevel ?? 24,
        strata: options.terrainStrata ?? true,
        trees: options.terrainTrees ?? true,
        trimSky: options.terrainTrimSky ?? true,
        invertDepth: options.invertDepth,
        seed: options.terrainSeed ?? 0,
        stoneFallbackId,
        activeBlocks,
      },
      setVoxel
    );
    terrainSummary = terrainResult.summary;
  } else {
    for (let py = 0; py < th; py++) {
    // Vertical perspective ratio: 0 = top sky/background, 1 = bottom foreground heroes
    const perspY = th > 1 ? py / (th - 1) : 0.5;
    for (let px = 0; px < tw; px++) {
      const i = py * tw + px;
      const blockId = blockIds[i];
      if (!blockId) continue;

      const lum = options.invertDepth ? 1 - heights[i] : heights[i];
      const edge = edgeField ? edgeField[i] : 0;
      const focal = focalField ? focalField[i] : lum;

      if (options.mode === 'wall') {
        const worldY = th - 1 - py;
        const zStart = isMono && options.monoBacking ? 1 : 0;
        if (isEndRodOrAiry && monoPattern !== 'silhouette') {
          setVoxel(px, worldY, Math.min(baseZ - 1, zStart), blockId);
        } else {
          for (let z = zStart; z < baseZ; z++) {
            setVoxel(px, worldY, z, blockId);
          }
        }
      } else if (options.mode === 'floor') {
        if (isEndRodOrAiry && monoPattern !== 'silhouette') {
          setVoxel(px, 0, py, blockId);
        } else {
          for (let y = 0; y < baseY; y++) {
            setVoxel(px, y, py, blockId);
          }
        }
      } else if (options.mode === 'relief') {
        const worldY = th - 1 - py;
        const reliefSignal = Math.min(
          1,
          Math.max(0, lum * (1 - detailStrength * 0.25) + edge * detailStrength * 0.35)
        );
        const extrusion = Math.max(
          1,
          Math.min(baseZ, Math.round(reliefSignal * (baseZ - 1)) + 1)
        );
        const zStart = isMono && options.monoBacking ? 1 : 0;
        if (isEndRodOrAiry && monoPattern !== 'silhouette') {
          // Place a crisp single sculptural shell at the carved depth so End Rods float in clean 3D layers
          setVoxel(px, worldY, Math.max(zStart, extrusion - 1), blockId);
        } else {
          for (let z = zStart; z < extrusion; z++) {
            setVoxel(px, worldY, z, z >= extrusion - 2 ? blockId : stoneFallbackId);
          }
        }
      } else if (options.mode === 'statue' && thicknessField) {
        const worldY = th - 1 - py + pedestalHeight;

        if (isEndRodOrAiry && monoPattern !== 'silhouette') {
          // True floating 3D holographic End Rod sculpture: place each rod on its sculpted 3D depth coordinate
          // instead of packing thick solid slabs behind it!
          const depthSignal = Math.max(
            0,
            Math.min(1, lum * 0.42 + focal * 0.28 + edge * detailStrength * 0.24 + perspY * 0.2)
          );
          const minZ = options.monoBacking ? 1 : 0;
          const targetZ = Math.max(minZ, Math.min(baseZ - 1, Math.round(depthSignal * (baseZ - 1))));
          setVoxel(px, worldY, targetZ, blockId);
        } else if (sculptStyle === 'high_relief' || (sculptStyle === 'cinematic' && isFullFrameScene)) {
          // Multi-plane 3D diorama sculpt for complex full-frame scenes
          const baseDepth =
            sculptStyle === 'high_relief'
              ? lum * 0.42 + focal * 0.3 + edge * detailStrength * 0.36 + perspY * 0.22
              : lum * 0.36 + focal * 0.28 + edge * detailStrength * 0.32 + perspY * 0.28;
          const factor = Math.max(0.12, Math.min(1, baseDepth * 0.92));
          const span = Math.max(2, Math.min(baseZ, Math.round(factor * (baseZ - 1)) + 1));

          const backPad = sculptStyle === 'cinematic' ? Math.max(1, Math.min(2, Math.floor(baseZ * 0.08))) : 0;
          const zMin = isMono && options.monoBacking ? 1 : 0;
          const zStart = Math.max(zMin, Math.floor(baseZ * 0.14) - Math.round(factor * backPad));
          const zEnd = Math.min(baseZ - 1, zStart + span - 1);

          for (let z = zStart; z <= zEnd; z++) {
            const isFrontShell = z >= zEnd - 1;
            const isBackShell = z === zStart;
            if (isFrontShell) {
              setVoxel(px, worldY, z, blockId);
            } else if (isBackShell) {
              setVoxel(px, worldY, z, sculptStyle === 'cinematic' ? blockId : plinthDarkId);
            } else {
              setVoxel(px, worldY, z, stoneFallbackId);
            }
          }
        } else {
          // Double-sided rounded freestanding sculpture for isolated characters / cutouts
          const sculptureFactor = Math.min(
            1,
            thicknessField[i] * 0.55 +
              lum * 0.28 +
              edge * detailStrength * 0.22
          );
          const halfMax = (baseZ - 1) * 0.5;
          const centerZ = halfMax;
          const halfSpan = Math.max(0.5, sculptureFactor * halfMax);
          const zStart = Math.max(isMono && options.monoBacking ? 1 : 0, Math.round(centerZ - halfSpan));
          const zEnd = Math.min(baseZ - 1, Math.round(centerZ + halfSpan));

          for (let z = zStart; z <= zEnd; z++) {
            const isShell = z <= zStart + 1 || z >= zEnd - 1;
            setVoxel(px, worldY, z, isShell ? blockId : stoneFallbackId);
          }
        }
      } else {
        // single-block terrain heightmap fallback
        const columnHeight = Math.max(1, Math.min(baseY, Math.round(lum * (baseY - 1)) + 1));
        for (let y = 0; y < columnHeight; y++) {
          setVoxel(px, y, py, y === columnHeight - 1 ? blockId : stoneFallbackId);
        }
      }
    }
    }
  }

  // Add stepped architectural plinth directly beneath statue footprint
  if (usePedestal && pedestalHeight > 0) {
    let minX = baseX;
    let maxX = -1;
    for (let py = 0; py < th; py++) {
      for (let px = 0; px < tw; px++) {
        if (blockIds[py * tw + px]) {
          if (px < minX) minX = px;
          if (px > maxX) maxX = px;
        }
      }
    }
    if (maxX >= minX) {
      for (let y = 0; y < pedestalHeight; y++) {
        const isStep = y === 0;
        const padX = isStep ? 0 : Math.min(1, Math.floor((maxX - minX) * 0.08));
        const padZ = isStep ? 0 : Math.min(1, Math.floor(baseZ * 0.08));
        const id = y === pedestalHeight - 1 || y === 0 ? plinthTrimId : plinthDarkId;
        for (let x = Math.max(0, minX + padX); x <= Math.min(baseX - 1, maxX - padX); x++) {
          for (let z = padZ; z < baseZ - padZ; z++) {
            setVoxel(x, y, z, id);
          }
        }
      }
    }
  }

  let finalCells = rawCells;
  let hollowedCount = 0;
  // Skip interior hollow culling on translucent single-block End Rod/Glass/Iron Bars builds
  if (options.hollow && !isEndRodOrAiry) {
    const transparentIndices = new Set<number>();
    const waterIdx = paletteIndex.get('minecraft:water');
    if (waterIdx !== undefined) transparentIndices.add(waterIdx);
    const hollowed = hollowGrid(rawCells, sizeX, sizeY, sizeZ, transparentIndices);
    finalCells = hollowed.result;
    hollowedCount = hollowed.removed;
  }

  const counts: Record<string, number> = {};
  let blockCount = 0;
  for (let i = 0; i < finalCells.length; i++) {
    const pIdx = finalCells[i];
    if (pIdx === -1) continue;
    const id = palette[pIdx];
    counts[id] = (counts[id] ?? 0) + 1;
    blockCount++;
  }

  const usedPalette: string[] = [];
  const remap = new Int32Array(palette.length).fill(-1);
  for (let i = 0; i < palette.length; i++) {
    if (counts[palette[i]]) {
      remap[i] = usedPalette.length;
      usedPalette.push(palette[i]);
    }
  }
  for (let i = 0; i < finalCells.length; i++) {
    const oldIdx = finalCells[i];
    if (oldIdx !== -1) {
      finalCells[i] = remap[oldIdx];
    }
  }

  return {
    sizeX,
    sizeY,
    sizeZ,
    cells: finalCells,
    palette: usedPalette,
    blockCount,
    hollowedCount,
    counts,
    blueprint: {
      width: tw,
      height: th,
      cells: blockIds,
    },
    ...(terrainSummary ? { terrainSummary } : {}),
  };
}

/**
 * Extract only exposed voxels (at least one orthogonal neighbor is air or out of bounds)
 * for fast 3D InstancedMesh rendering without changing exterior appearance.
 */
export function extractSurfaceVoxels(grid: VoxelGrid): Voxel[] {
  const { sizeX, sizeY, sizeZ, cells, palette } = grid;
  const out: Voxel[] = [];

  for (let x = 0; x < sizeX; x++) {
    for (let y = 0; y < sizeY; y++) {
      for (let z = 0; z < sizeZ; z++) {
        const pIdx = cells[gridIndex(x, y, z, sizeY, sizeZ)];
        if (pIdx === -1) continue;

        const isExposed =
          x === 0 ||
          x === sizeX - 1 ||
          y === 0 ||
          y === sizeY - 1 ||
          z === 0 ||
          z === sizeZ - 1 ||
          cells[gridIndex(x - 1, y, z, sizeY, sizeZ)] === -1 ||
          cells[gridIndex(x + 1, y, z, sizeY, sizeZ)] === -1 ||
          cells[gridIndex(x, y - 1, z, sizeY, sizeZ)] === -1 ||
          cells[gridIndex(x, y + 1, z, sizeY, sizeZ)] === -1 ||
          cells[gridIndex(x, y, z - 1, sizeY, sizeZ)] === -1 ||
          cells[gridIndex(x, y, z + 1, sizeY, sizeZ)] === -1;

        if (isExposed) {
          out.push({ x, y, z, blockId: palette[pIdx] });
        }
      }
    }
  }

  return out;
}

/**
 * Remap block IDs inside a VoxelGrid (e.g. swap Gold Block -> Yellow Concrete)
 * and recompute merged palette indices and exact bill-of-quantities counts.
 */
export function remapGridBlocks(
  grid: VoxelGrid,
  swapMap: Record<string, string>
): VoxelGrid {
  const activeEntries = Object.entries(swapMap).filter(
    ([from, to]) => from && to && from !== to
  );
  if (activeEntries.length === 0) return grid;

  const newPalette: string[] = [];
  const newPaletteMap = new Map<string, number>();
  const oldToNew = new Int32Array(grid.palette.length);

  for (let i = 0; i < grid.palette.length; i++) {
    const orig = grid.palette[i];
    const target = swapMap[orig] || orig;
    let idx = newPaletteMap.get(target);
    if (idx === undefined) {
      idx = newPalette.length;
      newPalette.push(target);
      newPaletteMap.set(target, idx);
    }
    oldToNew[i] = idx;
  }

  const newCells = new Int32Array(grid.cells.length);
  const newCounts: Record<string, number> = {};
  let blockCount = 0;
  for (let i = 0; i < grid.cells.length; i++) {
    const oldIdx = grid.cells[i];
    if (oldIdx === -1) {
      newCells[i] = -1;
      continue;
    }
    const nextIdx = oldToNew[oldIdx];
    newCells[i] = nextIdx;
    const id = newPalette[nextIdx];
    newCounts[id] = (newCounts[id] ?? 0) + 1;
    blockCount++;
  }

  return {
    ...grid,
    cells: newCells,
    palette: newPalette,
    counts: newCounts,
    blockCount,
    blueprint: {
      ...grid.blueprint,
      cells: grid.blueprint.cells.map((id) => (id ? swapMap[id] || id : null)),
    },
  };
}

/**
 * Slice a large VoxelGrid into Bedrock-compatible horizontal tiles (max 64x64 X/Z each)
 * so massive 160-block structures can load instantaneously via `/structure load` tiles!
 */
export interface StructureTile {
  offsetX: number;
  offsetY: number;
  offsetZ: number;
  tileX: number;
  tileY: number;
  tileZ: number;
  grid: VoxelGrid;
}

export function sliceGridIntoTiles(
  grid: VoxelGrid,
  maxTileSize = 64,
  maxTileHeight = 256
): StructureTile[] {
  const tiles: StructureTile[] = [];
  const stepXZ = Math.max(16, Math.min(64, Math.round(maxTileSize)));
  const stepY = Math.max(16, Math.min(256, Math.round(maxTileHeight)));

  for (let tx = 0, ox = 0; ox < grid.sizeX; ox += stepXZ, tx++) {
    const tw = Math.min(stepXZ, grid.sizeX - ox);
    for (let ty = 0, oy = 0; oy < grid.sizeY; oy += stepY, ty++) {
      const th = Math.min(stepY, grid.sizeY - oy);
      for (let tz = 0, oz = 0; oz < grid.sizeZ; oz += stepXZ, tz++) {
        const td = Math.min(stepXZ, grid.sizeZ - oz);
        const subCells = new Int32Array(tw * th * td);
        subCells.fill(-1);

        const usedMap = new Map<string, number>();
        const subPalette: string[] = [];
        let nonEmpty = 0;

        for (let x = 0; x < tw; x++) {
          for (let y = 0; y < th; y++) {
            for (let z = 0; z < td; z++) {
              const pIdx = grid.cells[gridIndex(ox + x, oy + y, oz + z, grid.sizeY, grid.sizeZ)];
              if (pIdx === -1) continue;
              const id = grid.palette[pIdx];
              let localIdx = usedMap.get(id);
              if (localIdx === undefined) {
                localIdx = subPalette.length;
                subPalette.push(id);
                usedMap.set(id, localIdx);
              }
              subCells[gridIndex(x, y, z, th, td)] = localIdx;
              nonEmpty++;
            }
          }
        }

        if (nonEmpty === 0) continue;

        tiles.push({
          offsetX: ox,
          offsetY: oy,
          offsetZ: oz,
          tileX: tx,
          tileY: ty,
          tileZ: tz,
          grid: {
            sizeX: tw,
            sizeY: th,
            sizeZ: td,
            cells: subCells,
            palette: subPalette,
            blockCount: nonEmpty,
            hollowedCount: 0,
            counts: {},
            blueprint: { width: 0, height: 0, cells: [] },
          },
        });
      }
    }
  }

  return tiles;
}
