import type { RawImageBuffer } from './voxelizer';
import { luminance, type MinecraftBlock } from './palette';

export type TerrainStyle =
  | 'spot'
  | 'alpine'
  | 'canyon'
  | 'island'
  | 'volcanic'
  | 'terraced'
  | 'heightmap';
export type TreeKind = 'pine' | 'oak' | 'autumn' | 'cherry';
export type BiomeKind =
  | 'alpine'
  | 'autumn'
  | 'cherry'
  | 'lush'
  | 'canyon'
  | 'volcanic'
  | 'mixed';

export const TERRAIN_STYLE_OPTIONS: ReadonlyArray<{
  id: TerrainStyle;
  label: string;
  hint: string;
}> = [
  { id: 'spot', label: 'Spot', hint: 'Auto-detected landscape spot with sky trim, water & trees' },
  { id: 'alpine', label: 'Alpine', hint: 'Steep snow-capped peaks, conifer slopes & glacial lakes' },
  { id: 'canyon', label: 'Canyon', hint: 'Layered red terracotta mesas, sandstone cliffs & river' },
  { id: 'island', label: 'Island', hint: 'Tapered coastal island framed by beaches & calm water' },
  { id: 'volcanic', label: 'Volcanic', hint: 'Basalt & blackstone caldera ridges with magma fissures' },
  { id: 'terraced', label: 'Terrace', hint: 'Stepped plateau terraces ideal for base building' },
  { id: 'heightmap', label: 'Map', hint: 'Direct top-down brightness-to-elevation heightmap' },
];

export interface TerrainOptions {
  style: TerrainStyle;
  /** Smoothing strength [0..100] (default 60) */
  smooth: number;
  /** Water basin level as % of height [0..55] (default 24; 0 disables water) */
  waterLevel: number;
  /** Paint natural Minecraft soil/rock/strata layers on ground & cliff faces */
  strata: boolean;
  /** Detect foliage & place upright 3D standing trees (+Y) on land */
  trees: boolean;
  /** Trim sky/clouds at the top of perspective landscape photos */
  trimSky: boolean;
  /** Invert depth mapping (higher contrast dark-as-high) */
  invertDepth: boolean;
  /** Deterministic variation seed (same preset + same seed => identical terrain) */
  seed?: number;
  /** Optional fallback solid stone block ID */
  stoneFallbackId: string;
  /** Active palette pool (used for checking optional fallback ids) */
  activeBlocks: MinecraftBlock[];
}

export interface DetectedWaterfall {
  xStart: number;
  xEnd: number;
  zTop: number;
  zBot: number;
  width: number;
  strength: number;
}

export interface DetectedTree {
  x: number;
  z: number;
  kind: TreeKind;
  height: number;
  radius: number;
  score: number;
}

export interface TerrainAnalysisSummary {
  skyColumnsTrimmed: number;
  skyCoveragePct: number;
  waterfallCount: number;
  waterCoveragePct: number;
  treeCount: number;
  waterLevelY: number;
  dominantBiome: BiomeKind;
  directionHint: string;
  waterfallPositions: { x: number; zTop: number; zBot: number; width: number }[];
  treePositions: { x: number; z: number; kind: TreeKind; height: number }[];
}

export interface TerrainBuildResult {
  heights: Int16Array;
  skyMask: Uint8Array;
  waterMask: Uint8Array;
  waterfallMask: Uint8Array;
  summary: TerrainAnalysisSummary;
}

const enum CellClass {
  Ground = 0,
  Sky = 1,
  Water = 2,
  Waterfall = 3,
  Snow = 4,
  Rock = 5,
  Shore = 6,
  Pine = 7,
  Oak = 8,
  Autumn = 9,
  Cherry = 10,
}

function rgbToHsv(r: number, g: number, b: number): [number, number, number] {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  const s = max > 0 ? d / max : 0;
  let h = 0;
  if (d > 1e-5) {
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (max === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }
  return [h, s, max];
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function hash2D(x: number, y: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

/** Smoothly interpolated value noise in [0..1] for organic non-confetti biome patches and ridges. */
export function smoothNoise2D(x: number, y: number, seed = 0): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const n00 = hash2D(xi + seed * 31, yi + seed * 17);
  const n10 = hash2D(xi + 1 + seed * 31, yi + seed * 17);
  const n01 = hash2D(xi + seed * 31, yi + 1 + seed * 17);
  const n11 = hash2D(xi + 1 + seed * 31, yi + 1 + seed * 17);
  const nx0 = n00 + (n10 - n00) * u;
  const nx1 = n01 + (n11 - n01) * u;
  return nx0 + (nx1 - nx0) * v;
}

/** Multi-octave fractional Brownian motion in [0..1] for authentic Minecraft hills & mountain ridges. */
export function fbm2D(x: number, y: number, octaves = 3, seed = 0): number {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let o = 0; o < octaves; o++) {
    sum += smoothNoise2D(x * freq, y * freq, seed + o * 13) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.02;
  }
  return norm > 0 ? sum / norm : 0.5;
}

/** Pick a block ID if available in the palette/known set, falling back to stoneFallbackId. */
function makeBlockPicker(activeBlocks: MinecraftBlock[], fallbackId: string) {
  const known = new Set<string>(activeBlocks.map((b) => b.id));
  // Ensure core Minecraft terrain blocks are always usable when natural strata are enabled
  const guaranteed = [
    'minecraft:water',
    'minecraft:grass_block',
    'minecraft:dirt',
    'minecraft:coarse_dirt',
    'minecraft:podzol',
    'minecraft:moss_block',
    'minecraft:dried_kelp_block',
    'minecraft:sand',
    'minecraft:sandstone',
    'minecraft:red_sand',
    'minecraft:red_sandstone',
    'minecraft:smooth_red_sandstone',
    'minecraft:stone',
    'minecraft:cobblestone',
    'minecraft:mossy_cobblestone',
    'minecraft:andesite',
    'minecraft:diorite',
    'minecraft:granite',
    'minecraft:tuff',
    'minecraft:deepslate',
    'minecraft:basalt',
    'minecraft:blackstone',
    'minecraft:obsidian',
    'minecraft:magma',
    'minecraft:calcite',
    'minecraft:snow',
    'minecraft:packed_ice',
    'minecraft:blue_ice',
    'minecraft:white_wool',
    'minecraft:spruce_log',
    'minecraft:dark_oak_log',
    'minecraft:oak_planks',
    'minecraft:spruce_planks',
    'minecraft:green_wool',
    'minecraft:green_terracotta',
    'minecraft:lime_terracotta',
    'minecraft:orange_terracotta',
    'minecraft:red_terracotta',
    'minecraft:yellow_terracotta',
    'minecraft:orange_wool',
    'minecraft:hay_block',
    'minecraft:cherry_planks',
    'minecraft:stripped_cherry_log',
    'minecraft:pink_wool',
    'minecraft:pink_terracotta',
  ];
  for (const id of guaranteed) known.add(id);
  return (preferred: string): string => (known.has(preferred) ? preferred : fallbackId);
}

/** Compute Sobel gradient magnitude split into horizontal (gx) and vertical (gy) components. */
function computeDirectionalEdges(lum: Float32Array, w: number, h: number) {
  const gxAbs = new Float32Array(w * h);
  const gyAbs = new Float32Array(w * h);
  const mag = new Float32Array(w * h);
  if (w < 3 || h < 3) return { gxAbs, gyAbs, mag };

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const tl = lum[i - w - 1];
      const t = lum[i - w];
      const tr = lum[i - w + 1];
      const l = lum[i - 1];
      const r = lum[i + 1];
      const bl = lum[i + w - 1];
      const b = lum[i + w];
      const br = lum[i + w + 1];

      const gx = Math.abs(-tl + tr - 2 * l + 2 * r - bl + br);
      const gy = Math.abs(-tl - 2 * t - tr + bl + 2 * b + br);
      gxAbs[i] = gx;
      gyAbs[i] = gy;
      mag[i] = Math.sqrt(gx * gx + gy * gy);
    }
  }
  return { gxAbs, gyAbs, mag };
}

/** Multi-pass weighted 3x3 smoothing that respects sky mask so mountain skylines stay crisp. */
function smoothLandField(
  src: Float32Array,
  skyMask: Uint8Array,
  w: number,
  h: number,
  passes: number
): Float32Array {
  let curr = new Float32Array(src);
  for (let p = 0; p < passes; p++) {
    const next = new Float32Array(curr.length);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (skyMask[i]) {
          next[i] = curr[i];
          continue;
        }
        let sum = 0;
        let wSum = 0;
        for (let dy = -1; dy <= 1; dy++) {
          const ny = y + dy;
          if (ny < 0 || ny >= h) continue;
          for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx;
            if (nx < 0 || nx >= w) continue;
            const ni = ny * w + nx;
            if (skyMask[ni]) continue;
            const wt = dx === 0 && dy === 0 ? 4 : dx === 0 || dy === 0 ? 2 : 1;
            sum += curr[ni] * wt;
            wSum += wt;
          }
        }
        next[i] = wSum > 0 ? sum / wSum : curr[i];
      }
    }
    curr = next;
  }
  return curr;
}

/** Percentile [pLow, pHigh] normalization helper so terrain never collapses flat or hits ceiling. */
function computePercentiles(
  values: Float32Array,
  skyMask: Uint8Array,
  pLow = 0.05,
  pHigh = 0.95
): [number, number] {
  const land: number[] = [];
  for (let i = 0; i < values.length; i++) {
    if (!skyMask[i]) land.push(values[i]);
  }
  if (land.length < 4) return [0, 1];
  land.sort((a, b) => a - b);
  const lo = land[Math.floor((land.length - 1) * pLow)];
  const hi = land[Math.floor((land.length - 1) * pHigh)];
  if (hi - lo < 0.04) return [Math.max(0, lo - 0.1), Math.min(1, hi + 0.1)];
  return [lo, hi];
}

/** Flood-fill connected smooth sky/cloud pixels down from the top image border. */
function detectSkyMask(
  sampled: RawImageBuffer,
  lum: Float32Array,
  edgeMag: Float32Array,
  w: number,
  h: number,
  enabled: boolean
): Uint8Array {
  const sky = new Uint8Array(w * h);
  if (!enabled || h < 6 || w < 6) return sky;

  const isSkyCandidate = (x: number, y: number): boolean => {
    // Never treat the bottom ~38% of a landscape photo as sky
    if (y > Math.floor(h * 0.62)) return false;
    const i = y * w + x;
    const a = sampled.data[i * 4 + 3];
    if (a < 64) return true; // transparent background is definitely sky/air

    const r = sampled.data[i * 4] / 255;
    const g = sampled.data[i * 4 + 1] / 255;
    const b = sampled.data[i * 4 + 2] / 255;
    const [, sat, val] = rgbToHsv(r, g, b);
    const e = edgeMag[i];
    const rowRatio = y / Math.max(1, h - 1);

    // Clear blue/cyan/periwinkle sky
    const coolSky = b >= r + 0.05 && b >= g - 0.03 && val > 0.36 && e < 0.42;
    // Soft overcast / bright cloud / misty upper sky
    const cloudSky = val > 0.72 && sat < 0.28 && e < 0.34 && rowRatio < 0.45;
    // Golden / sunrise / sunset horizon sky (smooth warm glow near top)
    const warmSky =
      r >= b + 0.06 &&
      g >= b * 0.92 &&
      val > 0.56 &&
      e < 0.28 &&
      rowRatio < 0.42 &&
      !(r > 0.75 && g < 0.42); // keep bright crimson autumn leaves

    return coolSky || cloudSky || warmSky;
  };

  // Require at least some top-row sky presence before trimming to avoid eating top-down maps
  let topMatches = 0;
  for (let x = 0; x < w; x++) {
    if (isSkyCandidate(x, 0)) topMatches++;
  }
  if (topMatches < Math.max(2, Math.floor(w * 0.14))) return sky;

  const queue: number[] = [];
  for (let x = 0; x < w; x++) {
    if (isSkyCandidate(x, 0)) {
      sky[x] = 1;
      queue.push(x);
    }
  }

  let head = 0;
  while (head < queue.length) {
    const idx = queue[head++];
    const x = idx % w;
    const y = (idx - x) / w;
    const curLum = lum[idx];
    const r0 = sampled.data[idx * 4] / 255;
    const g0 = sampled.data[idx * 4 + 1] / 255;
    const b0 = sampled.data[idx * 4 + 2] / 255;

    const neighbors: [number, number][] = [
      [x - 1, y],
      [x + 1, y],
      [x, y + 1],
      [x, y - 1],
    ];
    for (const [nx, ny] of neighbors) {
      if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
      const ni = ny * w + nx;
      if (sky[ni]) continue;
      if (!isSkyCandidate(nx, ny)) continue;

      const rn = sampled.data[ni * 4] / 255;
      const gn = sampled.data[ni * 4 + 1] / 255;
      const bn = sampled.data[ni * 4 + 2] / 255;
      const colorJump = Math.abs(rn - r0) + Math.abs(gn - g0) + Math.abs(bn - b0);
      const lumJump = Math.abs(lum[ni] - curLum);
      if (colorJump < 0.42 && lumJump < 0.24) {
        sky[ni] = 1;
        queue.push(ni);
      }
    }
  }

  // Keep sky mask bounded so we never discard > 58% of the photo
  let skyCount = 0;
  for (let i = 0; i < sky.length; i++) skyCount += sky[i];
  if (skyCount > sky.length * 0.58) {
    sky.fill(0);
  }
  return sky;
}

/** Detect falling vertical waterfall streaks and confirm downward cliff -> basin direction. */
function detectWaterfalls(
  sampled: RawImageBuffer,
  lum: Float32Array,
  gxAbs: Float32Array,
  gyAbs: Float32Array,
  skyMask: Uint8Array,
  w: number,
  h: number
): { waterfalls: DetectedWaterfall[]; mask: Uint8Array } {
  const mask = new Uint8Array(w * h);
  if (w < 8 || h < 8) return { waterfalls: [], mask };

  const minRun = Math.max(3, Math.round(h * 0.08));
  const colHit = new Uint8Array(w * h);

  // Per-pixel waterfall foam/falling-water candidate
  const isFoamPixel = (x: number, y: number): boolean => {
    const i = y * w + x;
    if (skyMask[i]) return false;
    if (sampled.data[i * 4 + 3] < 128) return false;
    const r = sampled.data[i * 4] / 255;
    const g = sampled.data[i * 4 + 1] / 255;
    const b = sampled.data[i * 4 + 2] / 255;
    const [, sat] = rgbToHsv(r, g, b);
    const l = lum[i];

    // Bright white/mist foam OR pale cyan/aqua rushing cascade water
    const foamColor = l >= 0.56 && sat <= 0.40 && b >= r * 0.90;
    const aquaStreak = b >= r + 0.06 && g >= r * 0.98 && l >= 0.42 && l <= 0.92 && sat <= 0.58;
    if (!foamColor && !aquaStreak) return false;

    // Directional edge check: waterfalls have vertical side walls (stronger gx than gy)
    // OR stand out significantly brighter than immediate dark rock/foliage neighbors.
    const leftLum = x > 0 ? lum[i - 1] : l;
    const rightLum = x < w - 1 ? lum[i + 1] : l;
    const sideContrast = l - (leftLum + rightLum) * 0.5;
    const verticalCoherence = gxAbs[i] >= gyAbs[i] * 0.85 || sideContrast > 0.08;
    return verticalCoherence || (foamColor && l > 0.72 && sideContrast > 0.04);
  };

  // Scan each column for contiguous vertical falling streaks
  for (let x = 1; x < w - 1; x++) {
    let y = 0;
    while (y < h) {
      if (!isFoamPixel(x, y)) {
        y++;
        continue;
      }
      const startY = y;
      let brightSum = 0;
      let contrastHits = 0;
      while (y < h && isFoamPixel(x, y)) {
        const i = y * w + x;
        brightSum += lum[i];
        const lSide = lum[i - 1];
        const rSide = lum[i + 1];
        if (lum[i] - Math.min(lSide, rSide) > 0.14) contrastHits++;
        y++;
      }
      const endY = y - 1;
      const runLen = endY - startY + 1;
      // Ignore very flat bright snow sheets sitting only at the top 25% of the frame
      const endsBelowHorizon = endY >= Math.floor(h * 0.34);
      const meanBright = brightSum / runLen;

      if (runLen >= minRun && endsBelowHorizon && (contrastHits >= 2 || meanBright > 0.70)) {
        for (let ry = startY; ry <= endY; ry++) {
          colHit[ry * w + x] = 1;
        }
      }
    }
  }

  // Merge adjacent waterfall columns into discrete cascades
  const maxCascadeWidth = Math.max(3, Math.round(w * 0.12));
  const waterfalls: DetectedWaterfall[] = [];
  let x = 0;
  while (x < w) {
    let colCount = 0;
    let minY = h;
    let maxY = -1;
    for (let y = 0; y < h; y++) {
      if (colHit[y * w + x]) {
        colCount++;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
    if (colCount < minRun) {
      x++;
      continue;
    }

    const xStart = x;
    let xEnd = x;
    let zTop = minY;
    let zBot = maxY;
    let hits = colCount;
    x++;

    while (x < w) {
      let c = 0;
      let y0 = h;
      let y1 = -1;
      for (let y = 0; y < h; y++) {
        if (colHit[y * w + x]) {
          c++;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
      }
      if (c >= Math.max(2, Math.floor(minRun * 0.6))) {
        xEnd = x;
        if (y0 < zTop) zTop = y0;
        if (y1 > zBot) zBot = y1;
        hits += c;
        x++;
      } else {
        break;
      }
    }

    const width = xEnd - xStart + 1;
    const verticalSpan = zBot - zTop + 1;
    // Reject tiny 1px speckles on large terrains and broad horizontal snowfields/triangles
    const minWidth = w >= 64 ? 2 : 1;
    if (
      width < minWidth ||
      width > maxCascadeWidth ||
      verticalSpan < Math.max(minRun, Math.round(width * 1.25))
    ) {
      continue;
    }

    const centerRatio = ((zTop + zBot) * 0.5) / Math.max(1, h - 1);
    if (centerRatio >= 0.88) continue;

    // Verify waterfall is framed by darker rock/foliage banks on BOTH left and right sides
    // (distinguishes falling water chutes from wide bright snowy mountain caps)
    let centerLum = 0;
    let centerCount = 0;
    let leftBankLum = 0;
    let leftCount = 0;
    let rightBankLum = 0;
    let rightCount = 0;
    let topTouchesSky = 0;
    const bankPad = Math.max(2, Math.round(width * 0.7));

    for (let wx = xStart; wx <= xEnd; wx++) {
      if (zTop <= 1 || skyMask[(zTop - 1) * w + wx]) topTouchesSky++;
    }
    if (topTouchesSky > width * 0.5) continue;

    for (let wy = zTop; wy <= zBot; wy++) {
      for (let wx = xStart; wx <= xEnd; wx++) {
        centerLum += lum[wy * w + wx];
        centerCount++;
      }
      for (let bx = Math.max(0, xStart - bankPad); bx < xStart; bx++) {
        if (!skyMask[wy * w + bx]) {
          leftBankLum += lum[wy * w + bx];
          leftCount++;
        }
      }
      for (let bx = xEnd + 1; bx <= Math.min(w - 1, xEnd + bankPad); bx++) {
        if (!skyMask[wy * w + bx]) {
          rightBankLum += lum[wy * w + bx];
          rightCount++;
        }
      }
    }

    const cMean = centerCount > 0 ? centerLum / centerCount : 0;
    const lMean = leftCount > 0 ? leftBankLum / leftCount : cMean;
    const rMean = rightCount > 0 ? rightBankLum / rightCount : cMean;
    if (leftCount === 0 || rightCount === 0) continue;
    if (cMean - lMean < 0.09 || cMean - rMean < 0.09) continue;

    const wf: DetectedWaterfall = {
      xStart,
      xEnd,
      zTop,
      zBot,
      width,
      strength: Math.min(1, hits / Math.max(1, width * verticalSpan)),
    };
    waterfalls.push(wf);
    for (let wy = zTop; wy <= zBot; wy++) {
      for (let wx = xStart; wx <= xEnd; wx++) {
        mask[wy * w + wx] = 1;
      }
    }
  }

  return { waterfalls, mask };
}

/** Classify each pixel semantically for biome-aware terrain & upright standing trees. */
function classifyScenePixels(
  sampled: RawImageBuffer,
  lum: Float32Array,
  edgeMag: Float32Array,
  skyMask: Uint8Array,
  waterfallMask: Uint8Array,
  w: number,
  h: number
): { classes: Uint8Array; waterMask: Uint8Array; biomeCounts: Record<TreeKind, number> } {
  const classes = new Uint8Array(w * h);
  const waterMask = new Uint8Array(w * h);
  const biomeCounts: Record<TreeKind, number> = { pine: 0, oak: 0, autumn: 0, cherry: 0 };

  for (let y = 0; y < h; y++) {
    const rowRatio = y / Math.max(1, h - 1);
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (skyMask[i]) {
        classes[i] = CellClass.Sky;
        continue;
      }
      if (waterfallMask[i]) {
        classes[i] = CellClass.Waterfall;
        continue;
      }
      const a = sampled.data[i * 4 + 3];
      if (a < 64) {
        classes[i] = CellClass.Sky;
        continue;
      }

      const r = sampled.data[i * 4] / 255;
      const g = sampled.data[i * 4 + 1] / 255;
      const b = sampled.data[i * 4 + 2] / 255;
      const [hue, sat, val] = rgbToHsv(r, g, b);
      const l = lum[i];
      const e = edgeMag[i];

      // Flat horizontal water bodies (lakes, rivers, alpine mirrors, turquoise pools)
      const isBlueTealWater =
        rowRatio > 0.34 &&
        hue >= 0.44 &&
        hue <= 0.68 &&
        sat >= 0.18 &&
        val >= 0.18 &&
        val <= 0.88 &&
        e < 0.36;
      const isCalmMirrorWater =
        rowRatio > 0.60 && b >= r + 0.04 && g >= r * 0.96 && l >= 0.22 && l <= 0.78 && e < 0.22;
      if (isBlueTealWater || isCalmMirrorWater) {
        classes[i] = CellClass.Water;
        waterMask[i] = 1;
        continue;
      }

      // Snow-capped high mountain ridges (non-sky bright cool white)
      if (rowRatio < 0.56 && l > 0.72 && sat < 0.24) {
        classes[i] = CellClass.Snow;
        continue;
      }

      // Cherry blossom pink trees (only in lush/mid-to-lower areas, never pink sunrise alpenglow on icy peaks!)
      if (
        rowRatio > 0.28 &&
        r > 0.62 &&
        r > g + 0.11 &&
        b > g * 0.92 &&
        b > 0.42 &&
        sat >= 0.22 &&
        l < 0.80
      ) {
        classes[i] = CellClass.Cherry;
        biomeCounts.cherry++;
        continue;
      }

      // Autumn amber / orange / crimson foliage (avoid dark rocks, pale sand, or sunrise peaks)
      if (
        rowRatio > 0.18 &&
        r > 0.48 &&
        r > b + 0.20 &&
        g > 0.14 &&
        g < r * 0.88 &&
        sat >= 0.40 &&
        l >= 0.18 &&
        l <= 0.64
      ) {
        classes[i] = CellClass.Autumn;
        biomeCounts.autumn++;
        continue;
      }

      // Dark evergreen pine / spruce canopies
      if (g >= r * 1.03 && g >= b * 0.94 && g > 0.13 && l >= 0.08 && l < 0.36 && sat >= 0.14) {
        classes[i] = CellClass.Pine;
        biomeCounts.pine++;
        continue;
      }

      // Vibrant / lush broadleaf oak / moss canopies
      if (g >= r * 1.04 && g >= b * 1.06 && l >= 0.24 && l < 0.72 && sat >= 0.18) {
        classes[i] = CellClass.Oak;
        biomeCounts.oak++;
        continue;
      }

      // Warm sandy shoreline / sandstone
      if (r > 0.56 && g > 0.48 && b > 0.28 && r >= g && g >= b && sat >= 0.12 && sat < 0.48) {
        classes[i] = CellClass.Shore;
        continue;
      }

      // Exposed rock / cliff faces
      if (sat < 0.20 && (e > 0.18 || l < 0.55)) {
        classes[i] = CellClass.Rock;
        continue;
      }

      classes[i] = CellClass.Ground;
    }
  }

  return { classes, waterMask, biomeCounts };
}

/** Detect upright standing tree placement sites from foliage clusters & trunk cues. */
function detectStandingTrees(
  sampled: RawImageBuffer,
  lum: Float32Array,
  classes: Uint8Array,
  waterMask: Uint8Array,
  waterfallMask: Uint8Array,
  heights: Int16Array,
  waterLevelY: number,
  snowLineY: number,
  dominantBiome: BiomeKind,
  maxAllowedY: number,
  w: number,
  h: number,
  enabled: boolean
): DetectedTree[] {
  if (!enabled || w < 14 || h < 14) return [];

  const isTreeClass = (c: number): TreeKind | null => {
    if (c === CellClass.Pine) return 'pine';
    if (c === CellClass.Oak) return 'oak';
    if (c === CellClass.Autumn) return 'autumn';
    if (c === CellClass.Cherry) return 'cherry';
    return null;
  };

  interface Candidate {
    x: number;
    z: number;
    kind: TreeKind;
    score: number;
  }
  const candidates: Candidate[] = [];
  const step = Math.max(2, Math.floor(Math.min(w, h) / 28));

  for (let y = 2; y < h - 2; y += step) {
    for (let x = 2; x < w - 2; x += step) {
      const i = y * w + x;
      if (waterMask[i] || waterfallMask[i]) continue;
      if (classes[i] === CellClass.Sky || classes[i] === CellClass.Snow) continue;

      const baseY = heights[i];
      // Never plant trees underwater, on bare alpine glaciers/snowlines, or right at ceiling
      if (baseY <= waterLevelY || baseY >= snowLineY - 2 || baseY >= maxAllowedY - 5) continue;

      // Keep trees clear of waterfall chutes so they frame the cascade cleanly
      let nearWaterfall = false;
      for (let dy = -2; dy <= 2 && !nearWaterfall; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && nx < w && ny >= 0 && ny < h && waterfallMask[ny * w + nx]) {
            nearWaterfall = true;
            break;
          }
        }
      }
      if (nearWaterfall) continue;

      // Count canopy pixels in local 3x3 crown + check vertical trunk support cue just below
      const counts: Record<TreeKind, number> = { pine: 0, oak: 0, autumn: 0, cherry: 0 };
      let totalFoliage = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const k = isTreeClass(classes[(y + dy) * w + (x + dx)]);
          if (k) {
            counts[k]++;
            totalFoliage++;
          }
        }
      }
      if (totalFoliage < 4) continue;

      let trunkBonus = 0;
      for (let ty = 1; ty <= 3; ty++) {
        const ny = y + ty;
        if (ny >= h) break;
        const ni = ny * w + x;
        const r = sampled.data[ni * 4] / 255;
        const g = sampled.data[ni * 4 + 1] / 255;
        const b = sampled.data[ni * 4 + 2] / 255;
        if (r > b + 0.04 && r >= g * 0.92 && lum[ni] < 0.44) trunkBonus += 1.2;
      }

      // Enforce biome coherence so sunrise glow on alpine peaks never becomes random cherry/autumn trees
      let bestKind: TreeKind = dominantBiome === 'alpine' ? 'pine' : dominantBiome === 'autumn' ? 'autumn' : dominantBiome === 'cherry' ? 'cherry' : 'oak';
      let bestCount = -1;
      for (const k of ['pine', 'oak', 'autumn', 'cherry'] as TreeKind[]) {
        if (dominantBiome === 'alpine' && (k === 'cherry' || k === 'autumn') && counts[k] < 7) continue;
        if (counts[k] > bestCount) {
          bestCount = counts[k];
          bestKind = k;
        }
      }

      // Prefer moderate slopes (trees don't stand on vertical sheer cliffs)
      const hL = heights[y * w + (x - 1)];
      const hR = heights[y * w + (x + 1)];
      const hU = heights[(y - 1) * w + x];
      const hD = heights[(y + 1) * w + x];
      const slope = Math.max(
        Math.abs(hL - baseY),
        Math.abs(hR - baseY),
        Math.abs(hU - baseY),
        Math.abs(hD - baseY)
      );
      if (slope >= 4) continue;

      const score = totalFoliage + trunkBonus + hash2D(x, y) * 0.9 - slope * 0.45;
      candidates.push({ x, z: y, kind: bestKind, score });
    }
  }

  candidates.sort((a, b) => b.score - a.score);

  const minDist = Math.max(4, Math.round(Math.min(w, h) / 10));
  const maxTrees = Math.min(48, Math.max(6, Math.round((w * h) / 190)));
  const selected: DetectedTree[] = [];

  for (const c of candidates) {
    if (selected.length >= maxTrees) break;
    const tooClose = selected.some(
      (t) => Math.hypot(t.x - c.x, t.z - c.z) < minDist
    );
    if (tooClose) continue;

    const jitter = hash2D(c.x * 7, c.z * 13);
    const availableHeadroom = maxAllowedY - heights[c.z * w + c.x] - 1;
    if (availableHeadroom < 4) continue;

    const baseHeight =
      c.kind === 'pine'
        ? 7 + Math.round(jitter * 5)
        : c.kind === 'cherry'
        ? 5 + Math.round(jitter * 3)
        : 6 + Math.round(jitter * 4);
    const height = Math.max(4, Math.min(availableHeadroom, baseHeight));
    const radius = c.kind === 'pine' ? 2 : height >= 8 ? 3 : 2;

    selected.push({
      x: c.x,
      z: c.z,
      kind: c.kind,
      height,
      radius,
      score: c.score,
    });
  }

  return selected;
}

/** Pick natural stratified Minecraft block ID for a land voxel column & Y layer. */
function pickStrataBlock(
  y: number,
  surfaceY: number,
  waterLevelY: number,
  snowLineY: number,
  cellClass: number,
  steepSlope: boolean,
  originalBlockId: string,
  dominantBiome: BiomeKind,
  x: number,
  z: number,
  pick: (id: string) => string,
  seed = 0
): string {
  const depthBelow = surfaceY - y;
  const patch = fbm2D(x * 0.14, z * 0.14, 2, 7 + seed);
  const strataNoise = smoothNoise2D(x * 0.16, y * 0.35 + z * 0.08, 19 + seed);

  // Volcanic / basalt biome: dark obsidian/blackstone/basalt with restrained magma glow fissures
  if (dominantBiome === 'volcanic') {
    if (y <= 1) return pick('minecraft:obsidian');
    if (depthBelow >= 5) {
      return patch > 0.72 && y <= Math.max(3, Math.floor(surfaceY * 0.4))
        ? pick('minecraft:magma')
        : pick('minecraft:deepslate');
    }
    if (steepSlope) {
      const band = Math.floor(y + strataNoise * 1.4) % 4;
      if (band === 0) return pick('minecraft:blackstone');
      if (band === 1) return pick('minecraft:basalt');
      if (band === 2) return pick('minecraft:tuff');
      return pick('minecraft:obsidian');
    }
    if (depthBelow === 0) {
      if (surfaceY <= Math.max(2, waterLevelY + 1) && patch > 0.74) {
        return pick('minecraft:magma');
      }
      if (patch > 0.68) return pick('minecraft:basalt');
      if (patch > 0.36) return pick('minecraft:blackstone');
      return pick('minecraft:tuff');
    }
    return depthBelow <= 2 ? pick('minecraft:basalt') : pick('minecraft:deepslate');
  }

  // Deep bedrock/slate strata bands (smooth horizontal geology, zero random speckle)
  if (depthBelow >= 6 || y <= 1) {
    if (dominantBiome === 'canyon') {
      const band = Math.floor(y + strataNoise * 1.4) % 4;
      if (band === 0) return pick('minecraft:red_sandstone');
      if (band === 1) return pick('minecraft:orange_terracotta');
      if (band === 2) return pick('minecraft:red_terracotta');
      return pick('minecraft:stone');
    }
    if (y <= Math.max(2, Math.floor(surfaceY * 0.28))) return pick('minecraft:deepslate');
    const band = Math.floor(y + strataNoise * 1.8) % 5;
    if (band === 0) return pick('minecraft:andesite');
    if (band === 1) return pick('minecraft:tuff');
    return pick('minecraft:stone');
  }

  // Steep exposed cliff walls show clean layered geological rock bands
  if (steepSlope && depthBelow >= 0) {
    if (dominantBiome === 'alpine' && surfaceY >= snowLineY && depthBelow <= 1) {
      return patch > 0.45 ? pick('minecraft:calcite') : pick('minecraft:diorite');
    }
    if (dominantBiome === 'canyon') {
      const band = Math.floor(y + strataNoise * 1.4) % 5;
      if (band === 0) return pick('minecraft:red_sandstone');
      if (band === 1) return pick('minecraft:orange_terracotta');
      if (band === 2) return pick('minecraft:yellow_terracotta');
      if (band === 3) return pick('minecraft:granite');
      return pick('minecraft:red_terracotta');
    }
    const band = Math.floor(y + strataNoise * 1.5) % 4;
    if (band === 0) return pick('minecraft:andesite');
    if (band === 1) return pick('minecraft:tuff');
    if (band === 2) return pick('minecraft:cobblestone');
    return pick('minecraft:stone');
  }

  // Underwater riverbed — smooth clean sand/gravel bed visible through clear blue water
  if (surfaceY < waterLevelY && waterLevelY > 0) {
    if (depthBelow === 0) {
      if (dominantBiome === 'canyon') return patch > 0.5 ? pick('minecraft:sand') : pick('minecraft:red_sand');
      if (patch > 0.66) return pick('minecraft:sand');
      if (patch > 0.36) return pick('minecraft:dirt');
      return pick('minecraft:andesite');
    }
    return depthBelow <= 2
      ? pick(dominantBiome === 'canyon' ? 'minecraft:red_sandstone' : 'minecraft:sandstone')
      : pick('minecraft:stone');
  }

  // Canyon mesa flat tops & terraces
  if (dominantBiome === 'canyon') {
    if (depthBelow === 0) {
      const band = Math.floor(surfaceY + strataNoise * 1.2) % 4;
      if (band === 0) return pick('minecraft:smooth_red_sandstone');
      if (band === 1) return pick('minecraft:orange_terracotta');
      if (band === 2) return pick('minecraft:red_sand');
      return pick('minecraft:yellow_terracotta');
    }
    if (depthBelow <= 2) return pick('minecraft:red_sandstone');
    return pick('minecraft:orange_terracotta');
  }

  // High snow peaks strictly ONLY in cold alpine biomes (never behind warm autumn/cherry waterfalls!)
  const allowSnow = dominantBiome === 'alpine';
  if (allowSnow && (cellClass === CellClass.Snow || surfaceY >= snowLineY)) {
    if (depthBelow === 0) {
      return patch > 0.84 ? pick('minecraft:packed_ice') : pick('minecraft:snow');
    }
    if (depthBelow === 1) return pick('minecraft:calcite');
    if (depthBelow <= 3) return pick('minecraft:diorite');
    return pick('minecraft:stone');
  }

  // Shorelines adjacent to water — smooth cohesive sand/moss banks (zero noisy brown/white gravel!)
  if (waterLevelY > 0 && surfaceY <= waterLevelY + 1) {
    if (depthBelow === 0) {
      if (dominantBiome === 'alpine') {
        return patch > 0.56 ? pick('minecraft:sand') : pick('minecraft:moss_block');
      }
      if (dominantBiome === 'autumn') {
        return patch > 0.62 ? pick('minecraft:moss_block') : pick('minecraft:grass_block');
      }
      return patch > 0.52 ? pick('minecraft:grass_block') : pick('minecraft:moss_block');
    }
    return depthBelow <= 1 ? pick('minecraft:dirt') : pick('minecraft:stone');
  }

  // Top surface cap: smooth rolling Minecraft grass/moss/podzol/rock meadows
  if (depthBelow === 0) {
    if (cellClass === CellClass.Rock) {
      return pick(patch > 0.55 ? 'minecraft:andesite' : 'minecraft:stone');
    }
    if (dominantBiome === 'autumn') {
      return pick(
        patch > 0.62
          ? 'minecraft:moss_block'
          : patch > 0.30
          ? 'minecraft:grass_block'
          : 'minecraft:podzol'
      );
    }
    if (dominantBiome === 'cherry') {
      return pick(patch > 0.52 ? 'minecraft:grass_block' : 'minecraft:moss_block');
    }
    if (dominantBiome === 'alpine') {
      if (surfaceY >= Math.max(4, snowLineY - 4)) {
        return pick(patch > 0.48 ? 'minecraft:stone' : 'minecraft:andesite');
      }
      return pick(patch > 0.48 ? 'minecraft:grass_block' : 'minecraft:moss_block');
    }
    return pick(patch > 0.52 ? 'minecraft:grass_block' : 'minecraft:moss_block');
  }

  // Natural soil subsurface (1..3 blocks down)
  if (depthBelow <= 2) {
    if (cellClass === CellClass.Rock) return pick('minecraft:andesite');
    return pick('minecraft:dirt');
  }

  if (depthBelow === 3) {
    return pick(patch > 0.55 ? 'minecraft:stone' : 'minecraft:andesite');
  }
  return pick('minecraft:stone');
}

/** Place an upright standing 3D voxel tree growing vertically along +Y from groundY. */
function placeStandingTree(
  tree: DetectedTree,
  groundY: number,
  maxY: number,
  setVoxel: (x: number, y: number, z: number, blockId: string) => void,
  pick: (id: string) => string,
  snowLineY: number,
  sizeX: number,
  sizeZ: number,
  allowSnow = true
): void {
  const { x, z, kind, height } = tree;
  const trunkTopY = Math.min(maxY - 2, groundY + height - 2);
  const trunkBlock =
    kind === 'pine'
      ? pick('minecraft:spruce_log')
      : kind === 'cherry'
      ? pick('minecraft:dark_oak_log')
      : kind === 'autumn'
      ? pick('minecraft:dark_oak_log')
      : pick('minecraft:spruce_log');

  const safeSet = (vx: number, vy: number, vz: number, id: string) => {
    if (vx < 0 || vx >= sizeX || vz < 0 || vz >= sizeZ || vy < 0 || vy >= maxY) return;
    setVoxel(vx, vy, vz, id);
  };

  // Vertical trunk rising straight UP (+Y) from ground
  for (let y = groundY + 1; y <= trunkTopY; y++) {
    safeSet(x, y, z, trunkBlock);
  }

  const pickLeaf = (vx: number, vy: number, vz: number): string => {
    const n = hash2D(vx * 11 + vy * 3, vz * 7 + vy * 5);
    if (kind === 'pine') {
      if (allowSnow && vy >= snowLineY && n > 0.65) return pick('minecraft:snow');
      return n > 0.62
        ? pick('minecraft:dried_kelp_block')
        : n > 0.30
        ? pick('minecraft:green_terracotta')
        : pick('minecraft:green_wool');
    }
    if (kind === 'autumn') {
      return n > 0.72
        ? pick('minecraft:yellow_terracotta')
        : n > 0.42
        ? pick('minecraft:orange_terracotta')
        : n > 0.18
        ? pick('minecraft:red_terracotta')
        : pick('minecraft:orange_wool');
    }
    if (kind === 'cherry') {
      return n > 0.62
        ? pick('minecraft:pink_wool')
        : n > 0.32
        ? pick('minecraft:cherry_planks')
        : n > 0.14
        ? pick('minecraft:pink_terracotta')
        : pick('minecraft:white_wool');
    }
    // Lush oak
    return n > 0.62
      ? pick('minecraft:moss_block')
      : n > 0.28
      ? pick('minecraft:grass_block')
      : pick('minecraft:green_wool');
  };

  if (kind === 'pine') {
    // Tall tiered spruce conifer with broad lower boughs tapering to a sharp spire
    const crownStart = groundY + Math.max(2, Math.floor(height * 0.24));
    const tipY = Math.min(maxY - 1, groundY + height);
    for (let y = crownStart; y <= tipY; y++) {
      const progress = (y - crownStart) / Math.max(1, tipY - crownStart);
      const r =
        progress > 0.88
          ? 0
          : progress > 0.56
          ? 1
          : (y - crownStart) % 2 === 0
          ? 2
          : 1;
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          const dist = Math.abs(dx) + Math.abs(dz);
          if (r === 2 && dist > 3) continue;
          if (r === 2 && dist === 3 && hash2D(x + dx + y, z + dz) > 0.5) continue;
          if (r === 1 && dist > 1 && hash2D(x + dx + y, z + dz) > 0.4) continue;
          safeSet(x + dx, y, z + dz, pickLeaf(x + dx, y, z + dz));
        }
      }
    }
    return;
  }

  // Fuller natural asymmetric broadleaf crown (oak / autumn / cherry)
  const crownCenterY = trunkTopY;
  const rx = kind === 'cherry' ? 3 : tree.radius >= 3 ? 3 : 2;
  const topLayer = kind === 'cherry' ? 1 : 2;
  for (let dy = -1; dy <= topLayer; dy++) {
    const vy = crownCenterY + dy;
    if (vy <= groundY + 1 || vy >= maxY) continue;
    const layerR = dy === topLayer ? Math.max(1, rx - 1) : dy === -1 ? Math.max(1, rx - 1) : rx;
    for (let dz = -layerR; dz <= layerR; dz++) {
      for (let dx = -layerR; dx <= layerR; dx++) {
        const manhattan = Math.abs(dx) + Math.abs(dz);
        if (layerR === 3 && (Math.abs(dx) === 3 && Math.abs(dz) === 3)) continue;
        if (layerR === 3 && manhattan >= 5) continue;
        if (layerR === 3 && manhattan === 4 && hash2D(x + dx, z + dz + dy) > 0.45) continue;
        if (layerR === 2 && manhattan >= 4) continue;
        if (layerR === 2 && manhattan === 3 && hash2D(x + dx, z + dz + dy) > 0.6) continue;
        safeSet(x + dx, vy, z + dz, pickLeaf(x + dx, vy, z + dz));
      }
    }
  }
}

function chooseDominantBiome(
  biomeCounts: Record<TreeKind, number>,
  snowCount: number,
  warmRockCount: number,
  darkVolcanicCount: number,
  totalLand: number,
  style: TerrainStyle
): BiomeKind {
  if (style === 'canyon') return 'canyon';
  if (style === 'volcanic') return 'volcanic';
  if (style === 'alpine') return 'alpine';
  if (totalLand <= 0) return 'mixed';
  if (warmRockCount > totalLand * 0.22 && biomeCounts.oak + biomeCounts.pine < totalLand * 0.14) {
    return 'canyon';
  }
  if (darkVolcanicCount > totalLand * 0.42 && snowCount < totalLand * 0.06) {
    return 'volcanic';
  }
  if (biomeCounts.cherry > totalLand * 0.06) return 'cherry';
  if (biomeCounts.autumn > totalLand * 0.045 && biomeCounts.autumn >= snowCount * 0.45) {
    return 'autumn';
  }
  if (snowCount > totalLand * 0.08 && biomeCounts.pine >= biomeCounts.oak * 0.4) return 'alpine';
  if (biomeCounts.pine > biomeCounts.oak && biomeCounts.pine > totalLand * 0.08) return 'alpine';
  if (biomeCounts.oak + biomeCounts.pine > totalLand * 0.12) return 'lush';
  return 'mixed';
}

/**
 * Analyze a landscape photo for directional cues (sky horizon, falling waterfalls,
 * calm water basins, and standing upright trees) and build a grounded Minecraft terrain spot.
 */
export function buildTerrainSpot(
  sampled: RawImageBuffer,
  blockIds: (string | null)[],
  rawHeights: Float32Array,
  sizeY: number,
  options: TerrainOptions,
  setVoxel: (bx: number, by: number, bz: number, blockId: string) => void
): TerrainBuildResult {
  const w = sampled.width;
  const h = sampled.height;
  const total = w * h;
  const pick = makeBlockPicker(options.activeBlocks, options.stoneFallbackId);

  const lum = new Float32Array(total);
  for (let i = 0; i < total; i++) {
    lum[i] = options.invertDepth ? 1 - rawHeights[i] : rawHeights[i];
  }

  const isHeightmapMode = options.style === 'heightmap';
  const { gxAbs, gyAbs, mag: edgeMag } = computeDirectionalEdges(lum, w, h);

  // 1. Detect sky horizon at the top so sky never becomes a giant vertical stone wall
  const skyMask = detectSkyMask(sampled, lum, edgeMag, w, h, !isHeightmapMode && options.trimSky);

  // 2. Detect falling vertical waterfall streaks before water-basin classification
  //    (skip for heightmaps, volcanic calderas, and waterless builds)
  const disableWaterfalls =
    isHeightmapMode || options.style === 'volcanic' || options.waterLevel <= 0;
  const { waterfalls, mask: waterfallMask } = disableWaterfalls
    ? { waterfalls: [] as DetectedWaterfall[], mask: new Uint8Array(total) }
    : detectWaterfalls(sampled, lum, gxAbs, gyAbs, skyMask, w, h);

  // 3. Classify semantic terrain regions (water basins, snow peaks, rocks, trees, shore)
  const { classes, waterMask, biomeCounts } = classifyScenePixels(
    sampled,
    lum,
    edgeMag,
    skyMask,
    waterfallMask,
    w,
    h
  );

  // Count scene statistics (including warm canyon sandstone & dark volcanic rock)
  let skyColumnsTrimmed = 0;
  let snowCount = 0;
  let warmRockCount = 0;
  let darkVolcanicCount = 0;
  let landCount = 0;
  let waterPixels = 0;
  for (let i = 0; i < total; i++) {
    if (skyMask[i]) {
      skyColumnsTrimmed++;
      continue;
    }
    landCount++;
    if (classes[i] === CellClass.Snow) snowCount++;
    if (waterMask[i]) waterPixels++;
    const r = sampled.data[i * 4] / 255;
    const g = sampled.data[i * 4 + 1] / 255;
    const b = sampled.data[i * 4 + 2] / 255;
    if (r > 0.45 && r > g + 0.08 && g > b + 0.06) warmRockCount++;
    if (r < 0.24 && g < 0.22 && b < 0.25) darkVolcanicCount++;
  }
  const seed = Math.round(options.seed ?? 0);
  const dominantBiome = chooseDominantBiome(
    biomeCounts,
    snowCount,
    warmRockCount,
    darkVolcanicCount,
    landCount,
    options.style
  );

  // 4. Compute perspective-aware normalized elevation field [0..1]
  // Reserve vertical headroom when upright standing trees are enabled so canopies never clip
  const treesEnabled =
    options.trees &&
    !isHeightmapMode &&
    options.style !== 'canyon' &&
    options.style !== 'volcanic';
  const maxGroundY = Math.max(
    2,
    sizeY <= 6 ? sizeY - 1 : Math.round((sizeY - 1) * (treesEnabled ? 0.78 : 0.96))
  );
  const waterLevelY =
    options.waterLevel > 0 && sizeY >= 4 && options.style !== 'volcanic'
      ? Math.max(1, Math.min(maxGroundY - 2, Math.round((sizeY - 1) * (options.waterLevel / 100))))
      : 0;

  const [pLo, pHi] = computePercentiles(lum, skyMask, 0.05, 0.95);
  const span = Math.max(0.05, pHi - pLo);

  const elev = new Float32Array(total);
  for (let y = 0; y < h; y++) {
    const ny = h > 1 ? y / (h - 1) : 0.5;
    // Perspective slope rising smoothly toward the back without forming a flat ceiling box
    const backSlope = Math.pow(1 - ny, 1.15);
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (skyMask[i]) {
        elev[i] = 0;
        continue;
      }

      const normLum = clamp01((lum[i] - pLo) / span);
      const cls = classes[i];

      if (isHeightmapMode) {
        elev[i] = normLum;
        continue;
      }

      const nx = x / Math.max(1, w - 1);
      // Domain-warped multi-octave ridge profile so peaks rise in natural jagged clusters
      // and sides taper gently instead of creating a flat wall across the rear edge!
      const warpX = fbm2D(nx * 2.2, ny * 2.2, 2, 3 + seed) * 0.35;
      const ridgeField = fbm2D(nx * 3.1 + warpX, ny * 2.1, 3, 11 + seed);
      const ridgedPeak = 1 - Math.abs(ridgeField * 2 - 1);
      const edgeTaper = 1 - Math.pow(Math.abs(nx - 0.5) * 1.92, 2.6) * 0.34;
      const backMassif = backSlope * (0.34 + ridgedPeak * 0.58) * Math.max(0.45, edgeTaper);

      let hVal: number;
      if (options.style === 'alpine') {
        hVal =
          backMassif * 1.12 +
          normLum * 0.22 +
          (cls === CellClass.Snow && dominantBiome === 'alpine' ? 0.16 : 0) +
          (cls === CellClass.Rock ? 0.05 : 0);
        hVal = Math.pow(clamp01(hVal), 1.28);
      } else if (options.style === 'canyon') {
        // Winding turquoise river gorge carved between stepped flat-topped terracotta mesas
        const riverCenter = 0.5 + Math.sin(ny * Math.PI * 2.0 + seed * 0.7) * 0.16;
        const riverDist = Math.abs(nx - riverCenter);
        const mesaNoise = fbm2D(nx * 2.8 + warpX, ny * 2.4, 3, 23 + seed);
        if (riverDist < 0.11) {
          hVal = 0.04 + (riverDist / 0.11) * 0.08;
          if (waterLevelY > 0) waterMask[i] = 1;
        } else {
          const rim = clamp01((riverDist - 0.11) / 0.18);
          const rawMesa = 0.34 + rim * (0.38 + mesaNoise * 0.26) + normLum * 0.14;
          hVal = Math.round(clamp01(rawMesa) * 5) / 5;
          waterMask[i] = 0;
        }
      } else if (options.style === 'island') {
        // Tapered natural island dome rising above a calm surrounding sea ring
        const dx = (nx - 0.5) * 2.15;
        const dz = (ny - 0.5) * 2.15;
        const coastWarp = (fbm2D(nx * 3.4, ny * 3.4, 2, 31 + seed) - 0.5) * 0.32;
        const radial = Math.hypot(dx, dz) + coastWarp;
        if (radial > 0.86) {
          hVal = 0.04;
          if (waterLevelY > 0) waterMask[i] = 1;
        } else {
          const falloff = Math.pow(clamp01(1 - radial / 0.86), 0.72);
          hVal = clamp01(0.14 + falloff * (0.52 + ridgedPeak * 0.28 + normLum * 0.18));
          waterMask[i] = 0;
        }
      } else if (options.style === 'volcanic') {
        // Dramatic basalt/obsidian volcano cone with sunken central crater rim
        const dx = (nx - 0.5) * 2.05;
        const dz = (ny - 0.46) * 2.05;
        const rDist = Math.hypot(dx, dz) + (fbm2D(nx * 3.0, ny * 3.0, 2, 53 + seed) - 0.5) * 0.2;
        if (rDist < 0.22) {
          hVal = 0.42 + (rDist / 0.22) * 0.18;
        } else {
          const cone = Math.pow(clamp01(1 - (rDist - 0.22) / 0.88), 1.35);
          hVal = clamp01(0.10 + cone * (0.72 + ridgedPeak * 0.22) + normLum * 0.12);
        }
        waterMask[i] = 0;
      } else {
        hVal =
          backMassif * 0.86 +
          normLum * 0.22 +
          smoothNoise2D(nx * 5.2, ny * 5.2, 29 + seed) * 0.08;
        if (cls === CellClass.Snow && dominantBiome === 'alpine') hVal = Math.min(0.94, hVal + 0.09);
        if (cls === CellClass.Rock) hVal = Math.min(0.96, hVal + 0.04);
      }

      // Gently frame foreground lakes inside curved mossy/sandy banks instead of cutting edge-to-edge
      const nearCornerEdge = ny > 0.72 && (nx < 0.10 || nx > 0.90);
      if (waterMask[i] && !nearCornerEdge && options.style !== 'island') {
        hVal = Math.min(hVal, 0.11);
      } else if (nearCornerEdge && waterMask[i] && options.style !== 'island') {
        waterMask[i] = 0;
        hVal = Math.max(hVal, 0.24 + smoothNoise2D(nx * 6, ny * 6, 41 + seed) * 0.08);
      } else if (cls === CellClass.Shore && ny > 0.50 && options.style === 'spot') {
        hVal = Math.min(hVal, 0.28);
      }

      // Keep waterfall foam from distorting slope smoothing
      if (waterfallMask[i]) {
        hVal = backSlope * 0.58 + 0.10;
      }

      elev[i] = clamp01(hVal);
    }
  }

  // Smooth elevation field proportionally to user's Smoothing slider (default 60 -> 2-3 passes)
  const smoothPasses =
    options.smooth <= 0
      ? 0
      : Math.max(1, Math.min(6, Math.round((options.smooth / 100) * (Math.max(w, h) >= 72 ? 5 : 4))));
  const smoothed = smoothPasses > 0 ? smoothLandField(elev, skyMask, w, h, smoothPasses) : elev;

  // Apply terraced canyon/meadow plateaus if selected
  if (options.style === 'terraced' || options.style === 'canyon') {
    const levels = options.style === 'canyon' ? 5 : 6;
    for (let i = 0; i < total; i++) {
      if (skyMask[i] || waterMask[i] || waterfallMask[i]) continue;
      const stepped = Math.round(smoothed[i] * levels) / levels;
      smoothed[i] = smoothed[i] * 0.22 + stepped * 0.78;
    }
  }

  // Re-normalize smoothed land values cleanly to integer block heights [0..maxGroundY]
  const [sLo, sHi] = computePercentiles(smoothed, skyMask, 0.02, 0.98);
  const sSpan = Math.max(0.05, sHi - sLo);
  const heights = new Int16Array(total);
  const snowLineY = Math.max(3, Math.round(maxGroundY * 0.78));

  for (let i = 0; i < total; i++) {
    if (skyMask[i]) {
      heights[i] = -1;
      continue;
    }
    const t = clamp01((smoothed[i] - sLo) / sSpan);
    if (waterMask[i] && waterLevelY > 0) {
      // Smoothly dish riverbed 1-3 blocks beneath flat water surface
      heights[i] = Math.max(0, waterLevelY - 1 - Math.round((1 - t) * 1.5));
    } else {
      heights[i] = Math.max(0, Math.min(maxGroundY, Math.round(t * maxGroundY)));
    }
  }

  // 5. Carve dramatic 2-tier plunging waterfall chutes into a rounded splash basin
  for (const wf of waterfalls) {
    const wfTopTarget = Math.min(
      maxGroundY,
      Math.max(
        waterLevelY + 6,
        Math.round(maxGroundY * (0.68 + 0.18 * (1 - wf.zTop / Math.max(1, h - 1))))
      )
    );
    const wfMidY = Math.max(waterLevelY + 2, Math.round((wfTopTarget + Math.max(1, waterLevelY)) * 0.48));
    const wfBotTarget = waterLevelY > 0 ? Math.max(0, waterLevelY - 2) : 1;
    const zSpan = Math.max(1, wf.zBot - wf.zTop);

    for (let z = wf.zTop; z <= wf.zBot; z++) {
      const p = (z - wf.zTop) / zSpan;
      // Authentic 2-tier plunge cascade: upper shelf -> sheer drop -> mid plunge pool -> drop to basin
      let chuteY: number;
      if (p < 0.22) chuteY = wfTopTarget;
      else if (p < 0.46) chuteY = wfMidY;
      else if (p < 0.72) chuteY = Math.max(wfBotTarget + 1, wfMidY - Math.round((wfMidY - wfBotTarget) * 0.45));
      else chuteY = wfBotTarget;

      for (let x = wf.xStart; x <= wf.xEnd; x++) {
        const idx = z * w + x;
        if (!skyMask[idx]) {
          heights[idx] = chuteY;
        }
      }
    }

    // Carve a rounded calm splash pool directly beneath each waterfall
    if (waterLevelY > 0) {
      const cx = (wf.xStart + wf.xEnd) * 0.5;
      const cz = Math.min(h - 3, wf.zBot + 3);
      const rx = Math.max(3, Math.round(wf.width * 0.85) + 2);
      const rz = 5;
      for (let z = Math.max(0, cz - rz); z <= Math.min(h - 1, cz + rz); z++) {
        for (let x = Math.max(0, Math.floor(cx - rx)); x <= Math.min(w - 1, Math.ceil(cx + rx)); x++) {
          const dist = Math.hypot((x - cx) / rx, (z - cz) / rz);
          if (dist <= 1.0) {
            const idx = z * w + x;
            if (!skyMask[idx]) {
              const depth = dist < 0.6 ? 2 : 1;
              heights[idx] = Math.min(heights[idx], Math.max(0, waterLevelY - depth));
              waterMask[idx] = 1;
            }
          }
        }
      }
    }
  }

  // 6. Place solid terrain columns + natural strata + exposed cliff rockwork
  let waterPlaced = 0;
  for (let z = 0; z < h; z++) {
    for (let x = 0; x < w; x++) {
      const i = z * w + x;
      if (skyMask[i]) continue;
      const baseId = blockIds[i];
      if (!baseId) continue;

      const surfaceY = heights[i];
      if (surfaceY < 0) continue;

      // Measure steepest neighboring drop to reveal realistic rock strata on cliff walls
      let maxDrop = 0;
      const neighbors: [number, number][] = [
        [x - 1, z],
        [x + 1, z],
        [x, z - 1],
        [x, z + 1],
      ];
      for (const [nx, nz] of neighbors) {
        if (nx < 0 || nx >= w || nz < 0 || nz >= h) continue;
        const nh = heights[nz * w + nx];
        if (nh >= 0 && surfaceY - nh > maxDrop) maxDrop = surfaceY - nh;
      }
      const steepSlope = maxDrop >= 2;
      const cls = classes[i];

      for (let y = 0; y <= surfaceY; y++) {
        let id: string;
        if (waterfallMask[i] && y === surfaceY) {
          // Wet dark stone bed directly beneath rushing waterfall
          id = pick(hash2D(x, z) > 0.5 ? 'minecraft:mossy_cobblestone' : 'minecraft:cobblestone');
        } else if (options.strata) {
          id = pickStrataBlock(
            y,
            surfaceY,
            waterLevelY,
            snowLineY,
            cls,
            steepSlope,
            baseId,
            dominantBiome,
            x,
            z,
            pick,
            seed
          );
        } else {
          id = y === surfaceY ? baseId : options.stoneFallbackId;
        }
        setVoxel(x, y, z, id);
      }

      // Fill calm level water basins only inside validated waterMask (prevents stray corner water pillars)
      if (waterLevelY > 0 && surfaceY < waterLevelY && waterMask[i]) {
        for (let wy = surfaceY + 1; wy <= waterLevelY; wy++) {
          setVoxel(x, wy, z, pick('minecraft:water'));
          waterPlaced++;
        }
      }
    }
  }

  // 7. Paint cascading water sheets + foam crest along detected falling waterfalls
  const waterId = pick('minecraft:water');
  const foamId = pick('minecraft:white_wool');
  const mistId = pick('minecraft:calcite');
  for (const wf of waterfalls) {
    for (let z = wf.zTop; z <= wf.zBot; z++) {
      for (let x = wf.xStart; x <= wf.xEnd; x++) {
        const i = z * w + x;
        const surfaceY = heights[i];
        if (surfaceY < 0) continue;

        const isLip = z === wf.zTop;
        const isBase = z >= wf.zBot - 1;
        const n = hash2D(x * 7, z * 11);

        // Place continuous falling curtain down toward the next downhill cell
        const nextZ = Math.min(h - 1, z + 1);
        const nextY = heights[nextZ * w + x];
        const dropBottomY =
          nextY >= 0 && nextY < surfaceY ? nextY + 1 : Math.max(surfaceY + 1, waterLevelY);
        const topWaterY = Math.min(sizeY - 1, surfaceY + 1);

        if (isLip && n > 0.35) {
          setVoxel(x, topWaterY, z, foamId);
        } else if (isBase && n > 0.42 && waterLevelY > 0) {
          setVoxel(x, Math.min(sizeY - 1, waterLevelY), z, n > 0.68 ? foamId : mistId);
        } else {
          setVoxel(x, topWaterY, z, waterId);
          waterPlaced++;
        }

        // Fill vertical curtain face between upper step and lower step so water visibly drops!
        if (nextY >= 0 && nextY < surfaceY - 1 && z < wf.zBot) {
          for (let cy = dropBottomY; cy <= surfaceY; cy++) {
            setVoxel(x, cy, nextZ, waterId);
            waterPlaced++;
          }
        }
      }
    }
  }

  // 8. Analyze standing tree sites & grow upright 3D voxel trees (+Y)
  const trees = detectStandingTrees(
    sampled,
    lum,
    classes,
    waterMask,
    waterfallMask,
    heights,
    waterLevelY,
    snowLineY,
    dominantBiome,
    sizeY,
    w,
    h,
    treesEnabled
  );
  const allowSnowOnTrees = dominantBiome === 'alpine';
  for (const tree of trees) {
    const gY = heights[tree.z * w + tree.x];
    if (gY >= 0) {
      placeStandingTree(tree, gY, sizeY, setVoxel, pick, snowLineY, w, h, allowSnowOnTrees);
    }
  }

  const skyCoveragePct = total > 0 ? Math.round((skyColumnsTrimmed / total) * 100) : 0;
  const waterCoveragePct =
    landCount > 0 ? Math.round((Math.min(landCount, waterPixels) / landCount) * 100) : 0;

  let directionHint = 'Top-down elevation';
  if (!isHeightmapMode) {
    if (waterfalls.length > 0 && waterLevelY > 0) directionHint = 'Cliff back → Cascade → Basin';
    else if (waterfalls.length > 0) directionHint = 'Upper cliff → Falling cascade';
    else if (waterCoveragePct >= 12) directionHint = 'Ridge back → Flat lake front';
    else if (skyColumnsTrimmed > 0) directionHint = 'Mountain back → Valley front';
    else directionHint = 'High back → Foreground slope';
  }

  return {
    heights,
    skyMask,
    waterMask,
    waterfallMask,
    summary: {
      skyColumnsTrimmed,
      skyCoveragePct,
      waterfallCount: waterfalls.length,
      waterCoveragePct,
      treeCount: trees.length,
      waterLevelY,
      dominantBiome,
      directionHint,
      waterfallPositions: waterfalls.map((wf) => ({
        x: Math.round((wf.xStart + wf.xEnd) * 0.5),
        zTop: wf.zTop,
        zBot: wf.zBot,
        width: wf.width,
      })),
      treePositions: trees.map((t) => ({
        x: t.x,
        z: t.z,
        kind: t.kind,
        height: t.height,
      })),
    },
  };
}

export interface TerrainValidationReport {
  valid: boolean;
  errors: string[];
  warnings: string[];
  baseCoveragePct: number;
}

/**
 * Validates a generated 3D terrain voxel grid before applying/exporting:
 * - Non-zero dimensions and matching flat cell buffer length
 * - At least one placed block
 * - All referenced palette IDs look like valid Bedrock/Minecraft identifiers
 * - Grounded base layer (y=0) coverage so terrain does not float
 * - Mobile performance block-count advisory threshold
 */
export function validateTerrainGrid(grid: {
  sizeX: number;
  sizeY: number;
  sizeZ: number;
  cells: Int32Array;
  palette: string[];
  blockCount: number;
}): TerrainValidationReport {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (grid.sizeX <= 0 || grid.sizeY <= 0 || grid.sizeZ <= 0) {
    errors.push('Terrain dimensions must be positive.');
  }
  const expectedLen = grid.sizeX * grid.sizeY * grid.sizeZ;
  if (grid.cells.length !== expectedLen) {
    errors.push(`Cell buffer length mismatch (${grid.cells.length} vs ${expectedLen}).`);
  }
  if (grid.blockCount <= 0) {
    errors.push('Terrain contains no solid blocks.');
  }

  for (const id of grid.palette) {
    if (!id || !id.includes(':')) {
      errors.push(`Invalid material ID in palette: "${id}".`);
    }
  }

  let baseCells = 0;
  let baseFilled = 0;
  if (grid.sizeX > 0 && grid.sizeY > 0 && grid.sizeZ > 0 && grid.cells.length === expectedLen) {
    baseCells = grid.sizeX * grid.sizeZ;
    for (let x = 0; x < grid.sizeX; x++) {
      for (let z = 0; z < grid.sizeZ; z++) {
        const idx = x * grid.sizeY * grid.sizeZ + z; // y = 0
        if (grid.cells[idx] >= 0) baseFilled++;
      }
    }
  }

  const baseCoveragePct = baseCells > 0 ? Math.round((baseFilled / baseCells) * 100) : 0;
  if (baseCells > 0 && baseFilled === 0) {
    errors.push('Terrain base layer (y=0) is empty; build would float in-game.');
  } else if (baseCells > 0 && baseCoveragePct < 60) {
    warnings.push(`Partial base footprint (${baseCoveragePct}% grounded at y=0).`);
  }

  if (grid.blockCount > 180000) {
    warnings.push(
      `High block count (${grid.blockCount.toLocaleString()}). Consider lowering width/height for smooth Android MCPE performance.`
    );
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    baseCoveragePct,
  };
}

