import JSZip from 'jszip';
import { getCompatProfile, type GameCompatMode } from './compat';
import { sanitizeSlug } from './mcfunction';

export type PaintingFitMode = 'cover' | 'contain' | 'stretch';
export type PaintingStyleMode = 'hd' | 'pixel';
export type PaintingFrameMode = 'none' | 'wood' | 'gold' | 'obsidian';
export type PaintingResolution = 1 | 2 | 4 | 8; // 1x=256px, 2x=512px, 4x=1024px, 8x=2048px

export interface PaintingSlot {
  id: string;
  name: string;
  /** Width in Minecraft blocks (1..4). */
  blocksW: number;
  /** Height in Minecraft blocks (1..4). */
  blocksH: number;
  /** Base X pixel coordinate inside 256×256 kz.png atlas. */
  x: number;
  /** Base Y pixel coordinate inside 256×256 kz.png atlas. */
  y: number;
  /** Base width in pixels inside 256×256 kz.png atlas (blocksW * 16). */
  w: number;
  /** Base height in pixels inside 256×256 kz.png atlas (blocksH * 16). */
  h: number;
  /** Classic placeholder swatch colors for visual atlas recognition. */
  swatch: [string, string];
}

export interface PaintingAssignment {
  slotId: string;
  imageUrl: string;
  imageLabel: string;
  fit: PaintingFitMode;
  style: PaintingStyleMode;
  frame: PaintingFrameMode;
  matteColor: string;
}

export interface PaintingPackOptions {
  name: string;
  description?: string;
  resolution: PaintingResolution;
  assignedCount: number;
  /** Optional custom PNG bytes for pack_icon.png. */
  iconBytes?: Uint8Array;
  /** Target compatibility mode ('universal' defaults to 1.20.0 for MC + Crafting & Building). */
  compat?: GameCompatMode;
}

export interface BuiltPaintingPack {
  filename: string;
  bytes: Uint8Array;
  blob: Blob;
  atlasSize: number;
  assignedCount: number;
}

/**
 * Verified classic Minecraft Bedrock `textures/painting/kz.png` atlas layout
 * (256×256 base canvas, 16px per block). Higher resolutions scale uniformly.
 */
export const PAINTING_SLOTS: PaintingSlot[] = [
  // 1×1 (y = 0)
  { id: 'kebab', name: 'Kebab', blocksW: 1, blocksH: 1, x: 0, y: 0, w: 16, h: 16, swatch: ['#8B5A2B', '#D9A066'] },
  { id: 'aztec', name: 'Aztec', blocksW: 1, blocksH: 1, x: 16, y: 0, w: 16, h: 16, swatch: ['#5C6F49', '#B89B72'] },
  { id: 'alban', name: 'Alban', blocksW: 1, blocksH: 1, x: 32, y: 0, w: 16, h: 16, swatch: ['#8F2D2D', '#D9C398'] },
  { id: 'aztec2', name: 'Aztec 2', blocksW: 1, blocksH: 1, x: 48, y: 0, w: 16, h: 16, swatch: ['#6B7A58', '#A68E67'] },
  { id: 'bomb', name: 'Bomb', blocksW: 1, blocksH: 1, x: 64, y: 0, w: 16, h: 16, swatch: ['#B57E48', '#3F3A32'] },
  { id: 'plant', name: 'Plant', blocksW: 1, blocksH: 1, x: 80, y: 0, w: 16, h: 16, swatch: ['#4C7A3D', '#C4A882'] },
  { id: 'wasteland', name: 'Wasteland', blocksW: 1, blocksH: 1, x: 96, y: 0, w: 16, h: 16, swatch: ['#7E6551', '#B79C7C'] },

  // 2×1 (y = 32)
  { id: 'pool', name: 'Pool', blocksW: 2, blocksH: 1, x: 0, y: 32, w: 32, h: 16, swatch: ['#3C8DAD', '#E8D5B7'] },
  { id: 'courbet', name: 'Courbet', blocksW: 2, blocksH: 1, x: 32, y: 32, w: 32, h: 16, swatch: ['#5A7D56', '#8FB2D9'] },
  { id: 'sea', name: 'Sea', blocksW: 2, blocksH: 1, x: 64, y: 32, w: 32, h: 16, swatch: ['#33658A', '#7FB3D5'] },
  { id: 'sunset', name: 'Sunset', blocksW: 2, blocksH: 1, x: 96, y: 32, w: 32, h: 16, swatch: ['#D96B27', '#F2C14E'] },
  { id: 'creebet', name: 'Creebet', blocksW: 2, blocksH: 1, x: 128, y: 32, w: 32, h: 16, swatch: ['#4B7C3B', '#A8C6DF'] },

  // 1×2 (y = 64)
  { id: 'wanderer', name: 'Wanderer', blocksW: 1, blocksH: 2, x: 0, y: 64, w: 16, h: 32, swatch: ['#546A7B', '#B8C4CC'] },
  { id: 'graham', name: 'Graham', blocksW: 1, blocksH: 2, x: 16, y: 64, w: 16, h: 32, swatch: ['#5A4E4D', '#C9A88D'] },

  // 4×2 (y = 96)
  { id: 'fighters', name: 'Fighters', blocksW: 4, blocksH: 2, x: 0, y: 96, w: 64, h: 32, swatch: ['#6E473B', '#D9B89C'] },

  // 2×2 (y = 128)
  { id: 'match', name: 'Match', blocksW: 2, blocksH: 2, x: 0, y: 128, w: 32, h: 32, swatch: ['#3A3330', '#E57A44'] },
  { id: 'bust', name: 'Bust', blocksW: 2, blocksH: 2, x: 32, y: 128, w: 32, h: 32, swatch: ['#4E5A5E', '#D5C7B2'] },
  { id: 'stage', name: 'Stage', blocksW: 2, blocksH: 2, x: 64, y: 128, w: 32, h: 32, swatch: ['#2F3542', '#D97B48'] },
  { id: 'void', name: 'Void', blocksW: 2, blocksH: 2, x: 96, y: 128, w: 32, h: 32, swatch: ['#23273A', '#7A6F9B'] },
  { id: 'skull_and_roses', name: 'Skull & Roses', blocksW: 2, blocksH: 2, x: 128, y: 128, w: 32, h: 32, swatch: ['#2D2A32', '#C0392B'] },
  { id: 'wither', name: 'Wither', blocksW: 2, blocksH: 2, x: 160, y: 128, w: 32, h: 32, swatch: ['#2E2C36', '#9B89B3'] },

  // 4×3 (x = 192)
  { id: 'skeleton', name: 'Skeleton', blocksW: 4, blocksH: 3, x: 192, y: 64, w: 64, h: 48, swatch: ['#3E4C3E', '#CFC4AE'] },
  { id: 'donkey_kong', name: 'Kong', blocksW: 4, blocksH: 3, x: 192, y: 112, w: 64, h: 48, swatch: ['#7A3B2E', '#E3A857'] },

  // 4×4 (y = 192)
  { id: 'pointer', name: 'Pointer', blocksW: 4, blocksH: 4, x: 0, y: 192, w: 64, h: 64, swatch: ['#3C4F65', '#E8B86D'] },
  { id: 'pigscene', name: 'Pigscene', blocksW: 4, blocksH: 4, x: 64, y: 192, w: 64, h: 64, swatch: ['#8E5B4E', '#E8B4BC'] },
  { id: 'burning_skull', name: 'Burning Skull', blocksW: 4, blocksH: 4, x: 128, y: 192, w: 64, h: 64, swatch: ['#2B1B17', '#F39C12'] },
];

export const PAINTING_SLOT_BY_ID: Record<string, PaintingSlot> = Object.fromEntries(
  PAINTING_SLOTS.map((s) => [s.id, s])
);

export const PAINTING_SIZE_FILTERS = ['all', '1x1', '2x1', '1x2', '2x2', '4x2', '4x3', '4x4'] as const;
export type PaintingSizeFilter = (typeof PAINTING_SIZE_FILTERS)[number];

export const PAINTING_RESOLUTIONS: { value: PaintingResolution; label: string; atlasPx: number }[] = [
  { value: 1, label: '1× Classic', atlasPx: 256 },
  { value: 2, label: '2× Crisp', atlasPx: 512 },
  { value: 4, label: '4× HD', atlasPx: 1024 },
  { value: 8, label: '8× Ultra', atlasPx: 2048 },
];

export const PAINTING_BASE_ATLAS_SIZE = 256;

export function getSlotSizeKey(slot: PaintingSlot): Exclude<PaintingSizeFilter, 'all'> {
  return `${slot.blocksW}x${slot.blocksH}` as Exclude<PaintingSizeFilter, 'all'>;
}

export function filterPaintingSlots(size: PaintingSizeFilter): PaintingSlot[] {
  if (size === 'all') return PAINTING_SLOTS;
  return PAINTING_SLOTS.filter((s) => getSlotSizeKey(s) === size);
}

/** Verifies zero overlapping rectangles and strict 256×256 atlas bounds. */
export function validatePaintingAtlasNoOverlaps(slots: PaintingSlot[] = PAINTING_SLOTS): boolean {
  for (let i = 0; i < slots.length; i++) {
    const a = slots[i];
    if (a.x < 0 || a.y < 0 || a.w <= 0 || a.h <= 0) return false;
    if (a.x + a.w > PAINTING_BASE_ATLAS_SIZE || a.y + a.h > PAINTING_BASE_ATLAS_SIZE) return false;
    if (a.w !== a.blocksW * 16 || a.h !== a.blocksH * 16) return false;

    for (let j = i + 1; j < slots.length; j++) {
      const b = slots[j];
      const overlaps =
        a.x < b.x + b.w &&
        a.x + a.w > b.x &&
        a.y < b.y + b.h &&
        a.y + a.h > b.y;
      if (overlaps) return false;
    }
  }
  return true;
}

/** Computes source crop rect and destination draw rect for fit/cover/stretch rendering. */
export function computeFitRect(
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number,
  fit: PaintingFitMode
): {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
  dx: number;
  dy: number;
  dw: number;
  dh: number;
} {
  const safeSrcW = Math.max(1, srcW);
  const safeSrcH = Math.max(1, srcH);
  const safeDstW = Math.max(1, dstW);
  const safeDstH = Math.max(1, dstH);

  if (fit === 'stretch') {
    return { sx: 0, sy: 0, sw: safeSrcW, sh: safeSrcH, dx: 0, dy: 0, dw: safeDstW, dh: safeDstH };
  }

  const srcAspect = safeSrcW / safeSrcH;
  const dstAspect = safeDstW / safeDstH;

  if (fit === 'cover') {
    if (srcAspect > dstAspect) {
      const sw = safeSrcH * dstAspect;
      return {
        sx: (safeSrcW - sw) * 0.5,
        sy: 0,
        sw,
        sh: safeSrcH,
        dx: 0,
        dy: 0,
        dw: safeDstW,
        dh: safeDstH,
      };
    }
    const sh = safeSrcW / dstAspect;
    return {
      sx: 0,
      sy: (safeSrcH - sh) * 0.5,
      sw: safeSrcW,
      sh,
      dx: 0,
      dy: 0,
      dw: safeDstW,
      dh: safeDstH,
    };
  }

  // contain (letterbox inside target frame)
  if (srcAspect > dstAspect) {
    const dh = safeDstW / srcAspect;
    return {
      sx: 0,
      sy: 0,
      sw: safeSrcW,
      sh: safeSrcH,
      dx: 0,
      dy: (safeDstH - dh) * 0.5,
      dw: safeDstW,
      dh,
    };
  }
  const dw = safeDstH * srcAspect;
  return {
    sx: 0,
    sy: 0,
    sw: safeSrcW,
    sh: safeSrcH,
    dx: (safeDstW - dw) * 0.5,
    dy: 0,
    dw,
    dh: safeDstH,
  };
}

function makeUuid(seedText: string): string {
  // Pure deterministic UUID v4-shaped identifier when crypto.randomUUID isn't desired
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < seedText.length; i++) {
    const ch = seedText.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193);
    h2 = Math.imul(h2 ^ (ch + i * 17), 0x85ebca6b);
  }
  const hex = (n: number, len: number) => ((n >>> 0).toString(16)).padStart(len, '0').slice(-len);
  const p1 = hex(h1, 8);
  const p2 = hex(h2, 4);
  const p3 = '4' + hex(h1 ^ h2, 3);
  const p4 = '8' + hex((h1 >>> 5) ^ h2, 3);
  const p5 = hex(h1 * 31, 6) + hex(h2 * 13, 6);
  return `${p1}-${p2}-${p3}-${p4}-${p5}`;
}

function safeRandomUuid(fallbackSeed: string): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
  } catch {
    // Fallback below
  }
  return makeUuid(fallbackSeed);
}

export function buildPaintingManifest(options: PaintingPackOptions) {
  const cleanName = options.name.trim().slice(0, 48) || 'Custom Paintings Pack';
  const atlasPx = PAINTING_BASE_ATLAS_SIZE * options.resolution;
  const cleanDesc =
    options.description?.trim().slice(0, 140) ||
    `${options.assignedCount} custom photo painting${options.assignedCount === 1 ? '' : 's'} (${atlasPx}×${atlasPx} HD atlas) created with Hexavora.`;

  return {
    format_version: 2,
    header: {
      name: cleanName,
      description: cleanDesc,
      uuid: safeRandomUuid(`hdr:${cleanName}:${atlasPx}`),
      version: [1, 0, 0],
      min_engine_version: getCompatProfile(options.compat ?? 'universal').minEngineVersion,
    },
    modules: [
      {
        type: 'resources',
        uuid: safeRandomUuid(`mod:${cleanName}:${atlasPx}`),
        version: [1, 0, 0],
      },
    ],
  };
}

export async function buildPaintingsMcPack(
  kzPngBytes: Uint8Array,
  options: PaintingPackOptions
): Promise<BuiltPaintingPack> {
  const zip = new JSZip();
  const slug = sanitizeSlug(options.name, 'custom_paintings');
  const atlasSize = PAINTING_BASE_ATLAS_SIZE * options.resolution;
  const manifest = buildPaintingManifest(options);

  zip.file('manifest.json', JSON.stringify(manifest, null, 2));
  zip.file('textures/painting/kz.png', kzPngBytes);

  if (options.iconBytes && options.iconBytes.length > 0) {
    zip.file('pack_icon.png', options.iconBytes);
  }

  zip.file(
    'README.txt',
    [
      `${manifest.header.name}`,
      '====================================',
      `Atlas Resolution: ${atlasSize}x${atlasSize} px (${options.resolution}x)`,
      `Custom Paintings Replaced: ${options.assignedCount}`,
      '',
      'How to install in Minecraft Bedrock / Crafting and Building:',
      '1. Open the downloaded .mcpack file and pick Minecraft OR Crafting and Building.',
      '2. Open Settings -> Global Resources (or World -> Resource Packs).',
      '3. Activate this pack ABOVE Default Resources.',
      '4. Place a Painting item on any wall to see your custom photos!',
      '   (In Bedrock 1.21+, break and re-place until your slot appears.)',
      '',
      'Tip: All 26 classic painting slots live inside textures/painting/kz.png,',
      'which works across both Minecraft Bedrock and Crafting and Building.',
    ].join('\n')
  );

  const bytes = await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
  const blobBytes = new Uint8Array(bytes.byteLength);
  blobBytes.set(bytes);
  const blob = new Blob([blobBytes], { type: 'application/octet-stream' });

  return {
    filename: `${slug}_paintings.mcpack`,
    bytes,
    blob,
    atlasSize,
    assignedCount: options.assignedCount,
  };
}
