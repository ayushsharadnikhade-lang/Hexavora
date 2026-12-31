import type { MinecraftBlock } from './palette';
import { applyImageAdjustments } from './imageAdjust';
import { generatePrefabGrid, type MaterialThemeId, type PrefabId } from './prefabs';
import {
  gridIndex,
  voxelizeImage,
  type BuildMode,
  type FacingDirection,
  type RawImageBuffer,
  type StatueSculptStyle,
  type VoxelGrid,
} from './voxelizer';

export type LayerRotationY = 0 | 90 | 180 | 270;
export type MergeOverlapMode = 'top_wins' | 'solid_wins';
export type SceneLayoutPreset = 'side_by_side' | 'l_corner' | 'courtyard' | 'stacked';

export interface SceneLayer {
  id: string;
  /** Unified scene layer type: uploaded photo or handcrafted 3D modular prefab */
  kind?: 'photo' | 'prefab';
  prefabId?: PrefabId;
  materialTheme?: MaterialThemeId;
  /** Uniform scale multiplier (0.5 to 2.0) */
  scale?: number;
  /** Mirror geometry left/right */
  flipX?: boolean;
  /** Prevent accidental drag or auto-arrange movement */
  locked?: boolean;
  /** Restrict editing, dragging, reordering, and deletion exclusively to verified Admins */
  adminOnly?: boolean;
  /** Firestore document ID when synced with /adminLayers */
  cloudLayerId?: string;
  name: string;
  sourceId: string;
  buffer: RawImageBuffer;
  previewUrl: string;
  originalWidth: number;
  originalHeight: number;
  isSample: boolean;
  visible: boolean;
  accentColor: string;
  // Structure conversion settings
  mode: BuildMode;
  width: number;
  depth: number;
  facing: FacingDirection;
  alphaThreshold: number;
  dither: boolean;
  hollow: boolean;
  invertDepth: boolean;
  smoothHeight: boolean;
  addPedestal: boolean;
  sculptStyle: StatueSculptStyle;
  sculptDetail: number;
  // Image tuning
  removeBg: boolean;
  bgTolerance: number;
  brightness: number;
  contrast: number;
  saturation: number;
  sharpen: number;
  // 3D scene placement (in Minecraft blocks relative to world origin 0,0,0)
  x: number;
  y: number;
  z: number;
  rotationY: LayerRotationY;
}

export interface CompiledSceneLayer {
  layer: SceneLayer;
  grid: VoxelGrid;
  /** World-space minimum corner (integer blocks) */
  minX: number;
  minY: number;
  minZ: number;
  /** World-space exclusive maximum corner */
  maxX: number;
  maxY: number;
  maxZ: number;
}

export interface MergedSceneResult {
  grid: VoxelGrid;
  compiledLayers: CompiledSceneLayer[];
  /** World-space origin subtracted when packing into the tight output VoxelGrid */
  originX: number;
  originY: number;
  originZ: number;
  overlapReplacedCount: number;
}

export const LAYER_ACCENT_COLORS = [
  '#E59A38', // Craft Amber
  '#4AC4D6', // Prismarine Cyan
  '#3FB984', // Emerald
  '#E06C75', // Redstone Coral
  '#B68BF2', // Amethyst
  '#E8C55A', // Glowstone Gold
];

export const MAX_SCENE_DIMENSION = 256;

export function createEmptyVoxelGrid(): VoxelGrid {
  return {
    sizeX: 1,
    sizeY: 1,
    sizeZ: 1,
    cells: new Int32Array([-1]),
    palette: [],
    blockCount: 0,
    hollowedCount: 0,
    counts: {},
    blueprint: { width: 1, height: 1, cells: [null] },
  };
}

/**
 * Rotates a VoxelGrid clockwise around the vertical Y axis (viewed from above)
 * by 0, 90, 180, or 270 degrees, keeping exact palette indices and block counts.
 */
export function rotateVoxelGridY(grid: VoxelGrid, rotationY: LayerRotationY): VoxelGrid {
  if (rotationY === 0) return grid;

  const { sizeX: sx, sizeY: sy, sizeZ: sz, cells } = grid;
  const nsx = rotationY === 90 || rotationY === 270 ? sz : sx;
  const nsz = rotationY === 90 || rotationY === 270 ? sx : sz;
  const out = new Int32Array(nsx * sy * nsz);
  out.fill(-1);

  for (let x = 0; x < sx; x++) {
    for (let y = 0; y < sy; y++) {
      for (let z = 0; z < sz; z++) {
        const val = cells[gridIndex(x, y, z, sy, sz)];
        if (val < 0) continue;

        let nx = x;
        let nz = z;
        if (rotationY === 90) {
          nx = sz - 1 - z;
          nz = x;
        } else if (rotationY === 180) {
          nx = sx - 1 - x;
          nz = sz - 1 - z;
        } else if (rotationY === 270) {
          nx = z;
          nz = sx - 1 - x;
        }
        out[gridIndex(nx, y, nz, sy, nsz)] = val;
      }
    }
  }

  return {
    sizeX: nsx,
    sizeY: sy,
    sizeZ: nsz,
    cells: out,
    palette: [...grid.palette],
    blockCount: grid.blockCount,
    hollowedCount: grid.hollowedCount,
    counts: { ...grid.counts },
    blueprint: buildFrontBlueprint(out, nsx, sy, nsz, grid.palette),
  };
}

function buildFrontBlueprint(
  cells: Int32Array,
  sizeX: number,
  sizeY: number,
  sizeZ: number,
  palette: string[]
): { width: number; height: number; cells: (string | null)[] } {
  const bpCells: (string | null)[] = new Array(sizeX * sizeY).fill(null);
  for (let y = 0; y < sizeY; y++) {
    const bpRow = sizeY - 1 - y;
    for (let x = 0; x < sizeX; x++) {
      for (let z = sizeZ - 1; z >= 0; z--) {
        const pIdx = cells[gridIndex(x, y, z, sizeY, sizeZ)];
        if (pIdx >= 0) {
          bpCells[bpRow * sizeX + x] = palette[pIdx] ?? null;
          break;
        }
      }
    }
  }
  return { width: sizeX, height: sizeY, cells: bpCells };
}

const prefabGridCache = new Map<string, VoxelGrid>();

function getCachedPrefabGrid(prefabId: PrefabId, themeId: MaterialThemeId): VoxelGrid {
  const key = `${prefabId}:${themeId}`;
  const cached = prefabGridCache.get(key);
  if (cached) return cached;
  const built = generatePrefabGrid(prefabId, themeId);
  if (prefabGridCache.size > 48) {
    prefabGridCache.clear();
  }
  prefabGridCache.set(key, built);
  return built;
}

/** Mirror a VoxelGrid horizontally along its local X axis. */
export function flipVoxelGridX(grid: VoxelGrid): VoxelGrid {
  const { sizeX: sx, sizeY: sy, sizeZ: sz, cells } = grid;
  const out = new Int32Array(cells.length);
  out.fill(-1);
  for (let x = 0; x < sx; x++) {
    const nx = sx - 1 - x;
    for (let y = 0; y < sy; y++) {
      for (let z = 0; z < sz; z++) {
        out[gridIndex(nx, y, z, sy, sz)] = cells[gridIndex(x, y, z, sy, sz)];
      }
    }
  }
  return {
    ...grid,
    cells: out,
    blueprint: buildFrontBlueprint(out, sx, sy, sz, grid.palette),
  };
}

/** Nearest-neighbor uniform scale for voxel grids (clamped to MAX_SCENE_DIMENSION). */
export function scaleVoxelGrid(grid: VoxelGrid, factor: number): VoxelGrid {
  const clamped = Math.max(0.5, Math.min(2.0, factor));
  if (Math.abs(clamped - 1) < 0.04) return grid;

  const nsx = Math.max(1, Math.min(MAX_SCENE_DIMENSION, Math.round(grid.sizeX * clamped)));
  const nsy = Math.max(1, Math.min(MAX_SCENE_DIMENSION, Math.round(grid.sizeY * clamped)));
  const nsz = Math.max(1, Math.min(MAX_SCENE_DIMENSION, Math.round(grid.sizeZ * clamped)));
  const out = new Int32Array(nsx * nsy * nsz);
  out.fill(-1);

  const counts: Record<string, number> = {};
  let blockCount = 0;
  for (let x = 0; x < nsx; x++) {
    const sx = Math.min(grid.sizeX - 1, Math.floor((x / nsx) * grid.sizeX));
    for (let y = 0; y < nsy; y++) {
      const sy = Math.min(grid.sizeY - 1, Math.floor((y / nsy) * grid.sizeY));
      for (let z = 0; z < nsz; z++) {
        const sz = Math.min(grid.sizeZ - 1, Math.floor((z / nsz) * grid.sizeZ));
        const val = grid.cells[gridIndex(sx, sy, sz, grid.sizeY, grid.sizeZ)];
        if (val < 0) continue;
        out[gridIndex(x, y, z, nsy, nsz)] = val;
        const id = grid.palette[val];
        counts[id] = (counts[id] ?? 0) + 1;
        blockCount++;
      }
    }
  }

  return {
    sizeX: nsx,
    sizeY: nsy,
    sizeZ: nsz,
    cells: out,
    palette: [...grid.palette],
    blockCount,
    hollowedCount: 0,
    counts,
    blueprint: buildFrontBlueprint(out, nsx, nsy, nsz, grid.palette),
  };
}

/** Snap an integer world coordinate to a grid step (0 = off / 1-block precision). */
export function snapValue(value: number, step: number): number {
  if (step <= 1) return Math.round(value);
  return Math.round(value / step) * step;
}

/**
 * Compute the ideal Y elevation so a target layer rests directly on top of
 * the highest overlapping visible layer underneath it (or Y=0 if none).
 */
export function computeStackOnTopY(
  targetId: string,
  compiledLayers: CompiledSceneLayer[]
): number {
  const target = compiledLayers.find((c) => c.layer.id === targetId);
  if (!target) return 0;

  let supportY = 0;
  for (const other of compiledLayers) {
    if (other.layer.id === targetId || !other.layer.visible) continue;
    const overlapX = target.minX < other.maxX && target.maxX > other.minX;
    const overlapZ = target.minZ < other.maxZ && target.maxZ > other.minZ;
    if (overlapX && overlapZ) {
      if (other.maxY > supportY) supportY = other.maxY;
    }
  }
  return Math.max(0, Math.min(160, Math.round(supportY)));
}

/**
 * Compile a single SceneLayer (either handcrafted 3D prefab or tuned photo -> voxel -> flip -> scale -> Y rotate).
 */
export function buildCompiledLayer(
  layer: SceneLayer,
  activeBlocks: MinecraftBlock[]
): CompiledSceneLayer {
  let rawGrid: VoxelGrid;

  if (layer.kind === 'prefab' && layer.prefabId) {
    rawGrid = getCachedPrefabGrid(layer.prefabId, layer.materialTheme ?? 'default');
  } else {
    const adjusted = applyImageAdjustments(layer.buffer, {
      removeBg: layer.removeBg,
      bgTolerance: layer.bgTolerance,
      brightness: layer.brightness,
      contrast: layer.contrast,
      saturation: layer.saturation,
      sharpen: layer.sharpen,
    });

    rawGrid = voxelizeImage(adjusted, activeBlocks, {
      mode: layer.mode,
      width: layer.width,
      depth: layer.depth,
      facing: layer.facing,
      alphaThreshold: layer.alphaThreshold,
      dither: layer.dither,
      hollow: layer.hollow,
      invertDepth: layer.invertDepth,
      smoothHeight: layer.smoothHeight,
      addPedestal: layer.addPedestal,
      sculptStyle: layer.sculptStyle,
      sculptDetail: layer.sculptDetail,
    });
  }

  const flipped = layer.flipX ? flipVoxelGridX(rawGrid) : rawGrid;
  const scaled = scaleVoxelGrid(flipped, layer.scale ?? 1);
  const grid = rotateVoxelGridY(scaled, layer.rotationY);
  const cx = Math.round(layer.x);
  const cy = Math.round(layer.y);
  const cz = Math.round(layer.z);

  const minX = cx - Math.floor(grid.sizeX / 2);
  const minY = cy;
  const minZ = cz - Math.floor(grid.sizeZ / 2);

  return {
    layer,
    grid,
    minX,
    minY,
    minZ,
    maxX: minX + grid.sizeX,
    maxY: minY + grid.sizeY,
    maxZ: minZ + grid.sizeZ,
  };
}

/** Clamp layer coordinates into safe interactive scene bounds. */
export function clampLayerPosition(x: number, y: number, z: number): { x: number; y: number; z: number } {
  return {
    x: Math.max(-160, Math.min(160, Math.round(x))),
    y: Math.max(0, Math.min(160, Math.round(y))),
    z: Math.max(-160, Math.min(160, Math.round(z))),
  };
}

/**
 * Merge any number of positioned SceneLayers into a single tight Bedrock VoxelGrid.
 * Layer order: index 0 is bottom/first, last index is top/latest.
 * - `'top_wins'`: later (top) layers overwrite earlier layers where both are solid.
 * - `'solid_wins'`: earlier layers keep existing blocks; later layers fill open air gaps.
 */
export function mergeCompiledLayers(
  compiledLayers: CompiledSceneLayer[],
  overlapMode: MergeOverlapMode = 'top_wins',
  maxDim: number = MAX_SCENE_DIMENSION
): MergedSceneResult {
  const visible = compiledLayers.filter((cl) => cl.layer.visible && cl.grid.blockCount > 0);
  if (visible.length === 0) {
    return {
      grid: createEmptyVoxelGrid(),
      compiledLayers,
      originX: 0,
      originY: 0,
      originZ: 0,
      overlapReplacedCount: 0,
    };
  }

  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;

  for (const cl of visible) {
    if (cl.minX < minX) minX = cl.minX;
    if (cl.minY < minY) minY = cl.minY;
    if (cl.minZ < minZ) minZ = cl.minZ;
    if (cl.maxX > maxX) maxX = cl.maxX;
    if (cl.maxY > maxY) maxY = cl.maxY;
    if (cl.maxZ > maxZ) maxZ = cl.maxZ;
  }

  const sizeX = Math.max(1, Math.min(maxDim, maxX - minX));
  const sizeY = Math.max(1, Math.min(maxDim, maxY - minY));
  const sizeZ = Math.max(1, Math.min(maxDim, maxZ - minZ));

  const cells = new Int32Array(sizeX * sizeY * sizeZ);
  cells.fill(-1);

  const palette: string[] = [];
  const paletteMap = new Map<string, number>();
  const getPaletteIdx = (blockId: string): number => {
    const existing = paletteMap.get(blockId);
    if (existing !== undefined) return existing;
    const idx = palette.length;
    palette.push(blockId);
    paletteMap.set(blockId, idx);
    return idx;
  };

  let overlapReplacedCount = 0;

  for (const cl of visible) {
    const { grid } = cl;
    const localToMerged = grid.palette.map((id) => getPaletteIdx(id));
    const ox = cl.minX - minX;
    const oy = cl.minY - minY;
    const oz = cl.minZ - minZ;

    for (let x = 0; x < grid.sizeX; x++) {
      const tx = ox + x;
      if (tx < 0 || tx >= sizeX) continue;
      for (let y = 0; y < grid.sizeY; y++) {
        const ty = oy + y;
        if (ty < 0 || ty >= sizeY) continue;
        for (let z = 0; z < grid.sizeZ; z++) {
          const tz = oz + z;
          if (tz < 0 || tz >= sizeZ) continue;

          const srcIdx = grid.cells[gridIndex(x, y, z, grid.sizeY, grid.sizeZ)];
          if (srcIdx < 0) continue;

          const dstPos = gridIndex(tx, ty, tz, sizeY, sizeZ);
          const existing = cells[dstPos];
          if (existing >= 0) {
            if (overlapMode === 'solid_wins') continue;
            overlapReplacedCount++;
          }
          cells[dstPos] = localToMerged[srcIdx];
        }
      }
    }
  }

  // Compute exact counts & active palette compaction
  const counts: Record<string, number> = {};
  let blockCount = 0;
  for (let i = 0; i < cells.length; i++) {
    const pIdx = cells[i];
    if (pIdx < 0) continue;
    const blockId = palette[pIdx];
    counts[blockId] = (counts[blockId] ?? 0) + 1;
    blockCount++;
  }

  const totalHollowed = visible.reduce((sum, cl) => sum + cl.grid.hollowedCount, 0);

  return {
    grid: {
      sizeX,
      sizeY,
      sizeZ,
      cells,
      palette,
      blockCount,
      hollowedCount: totalHollowed,
      counts,
      blueprint: buildFrontBlueprint(cells, sizeX, sizeY, sizeZ, palette),
    },
    compiledLayers,
    originX: minX,
    originY: minY,
    originZ: minZ,
    overlapReplacedCount,
  };
}

/**
 * Convenience function: compile and merge SceneLayers in a single call.
 */
export function mergeSceneLayers(
  layers: SceneLayer[],
  activeBlocks: MinecraftBlock[],
  overlapMode: MergeOverlapMode = 'top_wins',
  maxDim: number = MAX_SCENE_DIMENSION
): MergedSceneResult {
  const compiled = layers.map((layer) => buildCompiledLayer(layer, activeBlocks));
  return mergeCompiledLayers(compiled, overlapMode, maxDim);
}

/**
 * Automatically arrange scene layers into a clean architectural composition.
 */
export function applyLayoutPreset(
  layers: SceneLayer[],
  preset: SceneLayoutPreset,
  compiledLayers?: CompiledSceneLayer[]
): SceneLayer[] {
  if (layers.length === 0) return layers;

  const sizeMap = new Map<string, { sx: number; sy: number; sz: number }>();
  if (compiledLayers) {
    for (const cl of compiledLayers) {
      sizeMap.set(cl.layer.id, {
        sx: cl.grid.sizeX,
        sy: cl.grid.sizeY,
        sz: cl.grid.sizeZ,
      });
    }
  }
  const dim = (l: SceneLayer) =>
    sizeMap.get(l.id) ?? {
      sx: Math.max(8, l.width),
      sy: Math.max(8, Math.round(l.width * (l.originalHeight / Math.max(1, l.originalWidth)))),
      sz: Math.max(2, l.depth),
    };

  if (preset === 'side_by_side') {
    const gap = 3;
    const totalW = layers.reduce((acc, l, idx) => acc + dim(l).sx + (idx > 0 ? gap : 0), 0);
    let cursorX = -Math.round(totalW / 2);
    return layers.map((l) => {
      const { sx } = dim(l);
      const nextX = cursorX + Math.floor(sx / 2);
      cursorX += sx + gap;
      return { ...l, x: nextX, y: 0, z: 0, rotationY: 0 };
    });
  }

  if (preset === 'stacked') {
    let cursorY = 0;
    return layers.map((l) => {
      const { sy } = dim(l);
      const next = { ...l, x: 0, y: cursorY, z: 0 };
      cursorY += Math.max(1, sy);
      return next;
    });
  }

  if (preset === 'l_corner') {
    return layers.map((l, idx) => {
      const d = dim(l);
      if (idx === 0) {
        return { ...l, x: 0, y: 0, z: -Math.round(d.sx * 0.45), rotationY: 0 };
      }
      if (idx === 1) {
        const ref = dim(layers[0]);
        return {
          ...l,
          x: Math.round(ref.sx * 0.48),
          y: 0,
          z: 0,
          rotationY: 90,
        };
      }
      const step = Math.floor(idx / 2);
      return {
        ...l,
        x: idx % 2 === 0 ? -Math.round(d.sx * 0.52 * step) : Math.round(d.sx * 0.52 * step),
        y: 0,
        z: Math.round(d.sx * 0.52),
        rotationY: idx % 2 === 0 ? 180 : 270,
      };
    });
  }

  // 'courtyard' — arranges layers around a shared central square courtyard without overlap
  const maxW = Math.max(...layers.map((l) => Math.max(dim(l).sx, dim(l).sz)), 16);
  const maxD = Math.max(...layers.map((l) => Math.min(dim(l).sx, dim(l).sz)), 2);
  const radius = Math.max(14, Math.round(maxW * 0.58) + Math.ceil(maxD * 0.7));
  const rotations: LayerRotationY[] = [0, 90, 180, 270];
  return layers.map((l, idx) => {
    const slot = idx % 4;
    const ring = Math.floor(idx / 4);
    const r = radius + ring * 10;
    if (slot === 0) return { ...l, x: 0, y: 0, z: -r, rotationY: rotations[0] };
    if (slot === 1) return { ...l, x: r, y: 0, z: 0, rotationY: rotations[1] };
    if (slot === 2) return { ...l, x: 0, y: 0, z: r, rotationY: rotations[2] };
    return { ...l, x: -r, y: 0, z: 0, rotationY: rotations[3] };
  });
}
