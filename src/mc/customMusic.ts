import JSZip from 'jszip';
import { getCompatProfile, type GameCompatMode } from './compat';
import { sanitizeSlug } from './mcfunction';

export interface CustomMusicTrack {
  id: string;
  /** Human-readable song title displayed in-game and in the studio */
  title: string;
  /** Optional artist or label shown on the disc tooltip */
  artist: string;
  /** Sanitized Bedrock-safe identifier segment (unique per track inside pack) */
  slug: string;
  /** Hex color for the vinyl center label and particle accent */
  labelHex: string;
  /** Encoded Ogg Vorbis (.ogg) audio bytes ready for Bedrock RP/sounds/custom_discs/ */
  oggBytes: Uint8Array;
  /** Duration in seconds after trimming */
  durationSec: number;
  /** 1 = mono (3D positional fade from noteblock), 2 = stereo (full music) */
  channels: 1 | 2;
  /** Playback volume multiplier (0.2..2.0) */
  volume: number;
}

export interface CustomMusicPackOptions {
  packName: string;
  namespace?: string;
  tracks: CustomMusicTrack[];
  /** Enable ambient note particle bursts while a track plays from the Custom Noteblock */
  noteParticles?: boolean;
  /** Include survival crafting recipes for the Custom Noteblock and every custom disc */
  includeRecipes?: boolean;
  compat?: GameCompatMode;
}

export interface BuiltCustomMusicPack {
  blob: Blob;
  bytes: Uint8Array;
  filename: string;
  namespace: string;
  trackCount: number;
  giveAllCommand: string;
  stopCommand: string;
  noteblockGiveCommand: string;
  discCommands: { slug: string; title: string; giveCommand: string; playCommand: string }[];
  fileList: { path: string; sizeBytes: number }[];
  guideText: string;
}

export const DISC_LABEL_COLORS: { name: string; hex: string }[] = [
  { name: 'Amber Gold', hex: '#F59E0B' },
  { name: 'Emerald', hex: '#22C55E' },
  { name: 'Cyan Pulse', hex: '#00F0FF' },
  { name: 'Crimson', hex: '#EF4444' },
  { name: 'Amethyst', hex: '#A855F7' },
  { name: 'Rose Pink', hex: '#EC4899' },
  { name: 'Cobalt', hex: '#3B82F6' },
  { name: 'Pearl White', hex: '#E2E8F0' },
];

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

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const num = parseInt(clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean, 16);
  if (!Number.isFinite(num)) return [245, 158, 11];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

// ---------------------------------------------------------------------------
// Minimal pure-TypeScript PNG encoder (works identically in Browser & Node!)
// ---------------------------------------------------------------------------

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function adler32(bytes: Uint8Array): number {
  let s1 = 1;
  let s2 = 0;
  for (let i = 0; i < bytes.length; i++) {
    s1 = (s1 + bytes[i]) % 65521;
    s2 = (s2 + s1) % 65521;
  }
  return ((s2 << 16) | s1) >>> 0;
}

function writeU32BE(out: Uint8Array, offset: number, val: number): void {
  out[offset] = (val >>> 24) & 0xff;
  out[offset + 1] = (val >>> 16) & 0xff;
  out[offset + 2] = (val >>> 8) & 0xff;
  out[offset + 3] = val & 0xff;
}

function makePngChunk(type: string, data: Uint8Array): Uint8Array {
  const chunk = new Uint8Array(12 + data.length);
  writeU32BE(chunk, 0, data.length);
  for (let i = 0; i < 4; i++) chunk[4 + i] = type.charCodeAt(i);
  chunk.set(data, 8);
  writeU32BE(chunk, 8 + data.length, crc32(chunk.subarray(4, 8 + data.length)));
  return chunk;
}

function encodeRgbaToPng(width: number, height: number, rgba: Uint8Array): Uint8Array {
  const raw = new Uint8Array((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowOff = y * (width * 4 + 1);
    raw[rowOff] = 0; // filter: None
    raw.set(rgba.subarray(y * width * 4, (y + 1) * width * 4), rowOff + 1);
  }

  // Zlib stream using uncompressed stored DEFLATE blocks (compact for 16x16 & 64x64 sprites)
  const blocks: Uint8Array[] = [];
  const maxBlock = 65535;
  for (let off = 0; off < raw.length; off += maxBlock) {
    const len = Math.min(maxBlock, raw.length - off);
    const isFinal = off + len >= raw.length ? 1 : 0;
    const b = new Uint8Array(5 + len);
    b[0] = isFinal;
    b[1] = len & 0xff;
    b[2] = (len >>> 8) & 0xff;
    const nlen = ~len & 0xffff;
    b[3] = nlen & 0xff;
    b[4] = (nlen >>> 8) & 0xff;
    b.set(raw.subarray(off, off + len), 5);
    blocks.push(b);
  }
  const zlibLen = 2 + blocks.reduce((acc, b) => acc + b.length, 0) + 4;
  const zlib = new Uint8Array(zlibLen);
  zlib[0] = 0x78;
  zlib[1] = 0x01;
  let zOff = 2;
  for (const b of blocks) {
    zlib.set(b, zOff);
    zOff += b.length;
  }
  writeU32BE(zlib, zOff, adler32(raw));

  const sig = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = new Uint8Array(13);
  writeU32BE(ihdr, 0, width);
  writeU32BE(ihdr, 4, height);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const ihdrChunk = makePngChunk('IHDR', ihdr);
  const idatChunk = makePngChunk('IDAT', zlib);
  const iendChunk = makePngChunk('IEND', new Uint8Array(0));

  const png = new Uint8Array(sig.length + ihdrChunk.length + idatChunk.length + iendChunk.length);
  let p = 0;
  for (const part of [sig, ihdrChunk, idatChunk, iendChunk]) {
    png.set(part, p);
    p += part.length;
  }
  return png;
}

/** Generates a crisp 16x16 Minecraft-style vinyl music disc sprite with custom center label color. */
export function renderDiscIconPng(labelHex: string): Uint8Array {
  const size = 16;
  const rgba = new Uint8Array(size * size * 4);
  const [lr, lg, lb] = hexToRgb(labelHex);

  const setPx = (x: number, y: number, r: number, g: number, b: number, a = 255) => {
    const idx = (y * size + x) * 4;
    rgba[idx] = clampByte(r);
    rgba[idx + 1] = clampByte(g);
    rgba[idx + 2] = clampByte(b);
    rgba[idx + 3] = clampByte(a);
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Classic Minecraft music disc flattened oval perspective
      const dx = (x - 7.5) / 6.2;
      const dy = (y - 7.5) / 4.4;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d > 1.05) continue;
      if (d > 0.92) {
        // Dark rim outline
        setPx(x, y, 16, 16, 20);
      } else if (d < 0.16) {
        // Center spindle hole
        setPx(x, y, 0, 0, 0, 0);
      } else if (d < 0.44) {
        // Custom colored vinyl label
        const shade = y < 8 ? 1.1 : 0.85;
        setPx(x, y, lr * shade, lg * shade, lb * shade);
      } else {
        // Grooved vinyl with subtle diagonal specular glint
        const groove = (x + y) % 3 === 0 ? 12 : 0;
        const glint = x < 6 && y < 7 ? 38 : x > 10 && y > 8 ? 22 : 0;
        const base = 30 + groove + glint;
        setPx(x, y, base, base + 2, base + 6);
      }
    }
  }
  return encodeRgbaToPng(size, size, rgba);
}

/** Generates a 16x16 Custom Noteblock texture (side or top) with warm wood grain, golden trim & note glyph. */
export function renderNoteblockTexturePng(face: 'side' | 'top', accentHex = '#F59E0B'): Uint8Array {
  const size = 16;
  const rgba = new Uint8Array(size * size * 4);
  const [ar, ag, ab] = hexToRgb(accentHex);

  const setPx = (x: number, y: number, r: number, g: number, b: number) => {
    const idx = (y * size + x) * 4;
    rgba[idx] = clampByte(r);
    rgba[idx + 1] = clampByte(g);
    rgba[idx + 2] = clampByte(b);
    rgba[idx + 3] = 255;
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const border = x === 0 || y === 0 || x === 15 || y === 15;
      const trim = x === 1 || y === 1 || x === 14 || y === 14;
      if (border) {
        setPx(x, y, 42, 27, 18);
      } else if (trim) {
        // Metallic gold/accent trim distinguishes Custom Noteblock from vanilla Note Block!
        setPx(x, y, ar * 0.9, ag * 0.9, ab * 0.9);
      } else if (face === 'top') {
        // Disc slot groove centered on top
        const inSlot = y >= 7 && y <= 8 && x >= 4 && x <= 11;
        const woodGrain = ((x * 7 + y * 3) % 5) * 4;
        if (inSlot) setPx(x, y, 14, 14, 18);
        else setPx(x, y, 92 + woodGrain, 62 + woodGrain * 0.7, 38 + woodGrain * 0.5);
      } else {
        // Dark speaker cavity with wood frame
        const grain = ((y * 5 + x * 2) % 4) * 5;
        setPx(x, y, 76 + grain, 48 + grain * 0.6, 30 + grain * 0.4);
      }
    }
  }

  if (face === 'side') {
    // Draw a glowing musical eighth-note glyph in the center
    const notePixels: [number, number][] = [
      [8, 4], [9, 4], [10, 4], [11, 5],
      [8, 5], [8, 6], [8, 7], [8, 8], [8, 9], [8, 10],
      [5, 9], [6, 9], [7, 9], [5, 10], [6, 10], [7, 10], [6, 11], [7, 11],
    ];
    for (const [nx, ny] of notePixels) {
      setPx(nx, ny, ar, ag, ab);
    }
  }

  return encodeRgbaToPng(size, size, rgba);
}

/** Generates a 64x64 pack_icon.png blending the Custom Noteblock & vinyl disc. */
export function renderMusicPackIconPng(accentHex = '#F59E0B'): Uint8Array {
  const size = 64;
  const rgba = new Uint8Array(size * size * 4);
  const [ar, ag, ab] = hexToRgb(accentHex);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const dx = x - 31.5;
      const dy = y - 31.5;
      const d = Math.hypot(dx, dy);

      if (d < 24) {
        if (d < 4) {
          rgba[idx] = 18; rgba[idx + 1] = 22; rgba[idx + 2] = 28;
        } else if (d < 9.5) {
          rgba[idx] = clampByte(ar); rgba[idx + 1] = clampByte(ag); rgba[idx + 2] = clampByte(ab);
        } else {
          const groove = Math.sin(d * 1.4) > 0.35 ? 16 : 0;
          const glint = dx < -4 && dy < -4 ? 26 : 0;
          const base = 24 + groove + glint;
          rgba[idx] = base; rgba[idx + 1] = base + 3; rgba[idx + 2] = base + 8;
        }
      } else {
        const bg = 14 + Math.round((y / size) * 14);
        const frame = x < 4 || y < 4 || x >= 60 || y >= 60;
        rgba[idx] = frame ? clampByte(ar * 0.85) : bg;
        rgba[idx + 1] = frame ? clampByte(ag * 0.85) : bg + 4;
        rgba[idx + 2] = frame ? clampByte(ab * 0.85) : bg + 10;
      }
      rgba[idx + 3] = 255;
    }
  }
  return encodeRgbaToPng(size, size, rgba);
}

/** Ensures every track has a unique, Bedrock-safe lowercase slug. */
export function ensureUniqueTrackSlugs(tracks: CustomMusicTrack[]): CustomMusicTrack[] {
  const used = new Set<string>();
  return tracks.map((t, idx) => {
    const base = sanitizeSlug(t.slug || t.title, `track_${idx + 1}`).slice(0, 28);
    let candidate = base;
    let n = 2;
    while (used.has(candidate)) {
      candidate = `${base}_${n++}`;
    }
    used.add(candidate);
    return { ...t, slug: candidate };
  });
}

function generateMainScriptJs(namespace: string, tracks: CustomMusicTrack[], noteParticles: boolean): string {
  const trackMeta = tracks.map((t) => ({
    itemId: `${namespace}:disc_${t.slug}`,
    soundId: `${namespace}.disc.${t.slug}`,
    title: t.title,
    volume: Number(Math.max(0.2, Math.min(2.0, t.volume)).toFixed(2)),
    durationSec: Math.max(2, Math.round(t.durationSec)),
  }));

  return `// Hexavora Custom Disc & Noteblock Player — works in BOTH vanilla Jukeboxes & Custom Noteblocks!
// ZERO vanilla discs replaced.
import { world, system, EquipmentSlot } from "@minecraft/server";

const TRACKS = ${JSON.stringify(trackMeta, null, 2)};
const NOTE_PARTICLES = ${noteParticles ? 'true' : 'false'};
const activeByBlock = new Map();

function blockKey(block) {
  return \`\${block.dimension.id}:\${block.location.x},\${block.location.y},\${block.location.z}\`;
}

function showActionBar(player, msg) {
  if (!player) return;
  try {
    player.onScreenDisplay.setActionBar(msg);
  } catch {}
}

function findTrackByItemId(typeId) {
  if (!typeId) return undefined;
  return TRACKS.find((t) => t.itemId === typeId);
}

function stopBlockPlayback(key, dimension, player) {
  const prev = activeByBlock.get(key);
  if (!prev) return false;
  if (prev.particleRunId !== undefined) {
    try {
      system.clearRun(prev.particleRunId);
    } catch {}
  }
  try {
    dimension.runCommandAsync(\`stopsound @a \${prev.soundId}\`);
  } catch {}
  activeByBlock.delete(key);
  showActionBar(player, "■ Stopped: " + prev.title);
  return true;
}

function startBlockPlayback(block, track, player, sourceLabel) {
  const key = blockKey(block);
  const dim = block.dimension;
  stopBlockPlayback(key, dim, null);

  const center = {
    x: block.location.x + 0.5,
    y: block.location.y + 0.5,
    z: block.location.z + 0.5,
  };

  try {
    dim.playSound(track.soundId, center, {
      volume: track.volume,
      pitch: 1.0,
    });
  } catch {}

  let particleRunId;
  if (NOTE_PARTICLES) {
    let ticks = 0;
    const maxTicks = track.durationSec * 20;
    particleRunId = system.runInterval(() => {
      ticks += 10;
      if (ticks >= maxTicks || !activeByBlock.has(key)) {
        try {
          system.clearRun(particleRunId);
        } catch {}
        activeByBlock.delete(key);
        return;
      }
      try {
        dim.spawnParticle("minecraft:note_particle", {
          x: center.x + (Math.random() - 0.5) * 0.6,
          y: center.y + 0.72 + Math.random() * 0.25,
          z: center.z + (Math.random() - 0.5) * 0.6,
        });
      } catch {}
    }, 10);
  }

  activeByBlock.set(key, {
    soundId: track.soundId,
    title: track.title,
    itemId: track.itemId,
    trackIndex: TRACKS.findIndex((t) => t.soundId === track.soundId),
    particleRunId,
    source: sourceLabel || "jukebox",
  });

  showActionBar(player, "♪ Now Playing: " + track.title);
}

// ---------------------------------------------------------------------------
// 1. Vanilla Jukebox support (minecraft:jukebox)
// beforeEvents runs in read-only mode, so we cancel immediately and run
// playSound / particles / actionbar inside system.run().
// ---------------------------------------------------------------------------
world.beforeEvents.playerInteractWithBlock.subscribe((event) => {
  if (event.isFirstEvent === false) return;
  const { block, player, itemStack } = event;
  if (!block || !player || TRACKS.length === 0) return;
  if (block.typeId !== "minecraft:jukebox") return;

  const key = blockKey(block);
  const cur = activeByBlock.get(key);
  const matched = findTrackByItemId(itemStack ? itemStack.typeId : undefined);

  // Player tapped a vanilla Jukebox while holding one of our custom discs
  if (matched) {
    event.cancel = true;
    system.run(() => {
      if (cur && cur.itemId === matched.itemId) {
        stopBlockPlayback(key, block.dimension, player);
      } else {
        startBlockPlayback(block, matched, player, "jukebox");
      }
    });
    return;
  }

  // Player tapped a Jukebox that is currently playing one of our custom discs -> stop it
  if (cur) {
    event.cancel = true;
    system.run(() => {
      stopBlockPlayback(key, block.dimension, player);
    });
  }
  // Otherwise let vanilla Jukebox handle vanilla discs (cat, 13, pigstep, etc.) normally!
});

// Stop custom audio if a playing vanilla Jukebox is broken
world.afterEvents.playerBreakBlock.subscribe((event) => {
  const key = blockKey(event.block);
  if (activeByBlock.has(key)) {
    stopBlockPlayback(key, event.block.dimension, null);
  }
});

// ---------------------------------------------------------------------------
// 2. Custom Noteblock support (${namespace}:custom_noteblock)
// ---------------------------------------------------------------------------
world.beforeEvents.worldInitialize.subscribe((initEvent) => {
  initEvent.blockComponentRegistry.registerCustomComponent("${namespace}:noteblock_player", {
    onPlayerInteract(event) {
      const { block, player } = event;
      if (!block || !player || TRACKS.length === 0) return;

      const key = blockKey(block);
      system.run(() => {
        // Sneak + Tap stops playback immediately
        if (player.isSneaking) {
          if (!stopBlockPlayback(key, block.dimension, player)) {
            showActionBar(player, "Custom Noteblock ready — tap with a disc!");
          }
          return;
        }

        // Check if player is holding one of our custom disc items
        const eq = player.getComponent("minecraft:equippable");
        const held = eq ? eq.getEquipment(EquipmentSlot.Mainhand) : undefined;
        const matched = findTrackByItemId(held ? held.typeId : undefined);
        if (matched) {
          startBlockPlayback(block, matched, player, "noteblock");
          return;
        }

        // Empty hand (or non-disc item): cycle cleanly through all tracks -> Stop
        const cur = activeByBlock.get(key);
        if (!cur) {
          startBlockPlayback(block, TRACKS[0], player, "noteblock");
        } else if (cur.trackIndex + 1 < TRACKS.length) {
          startBlockPlayback(block, TRACKS[cur.trackIndex + 1], player, "noteblock");
        } else {
          stopBlockPlayback(key, block.dimension, player);
        }
      });
    },
    onPlayerDestroy(event) {
      const key = blockKey(event.block);
      const dim = event.block.dimension;
      system.run(() => {
        stopBlockPlayback(key, dim, null);
      });
    },
  });
});
`;
}

/**
 * Generates a complete, non-replacing Minecraft Bedrock `.mcaddon` (Behavior Pack + Resource Pack)
 * containing a brand-new `Custom Noteblock` block, one brand-new custom Music Disc item per MP3 track,
 * streaming Ogg Vorbis audio files, pixel-art vinyl textures, survival recipes, and slash-command fallbacks.
 * ZERO vanilla music discs are overwritten or replaced.
 */
export async function buildCustomMusicMcAddon(
  options: CustomMusicPackOptions
): Promise<BuiltCustomMusicPack> {
  if (!options.tracks || options.tracks.length === 0) {
    throw new Error('Add at least one audio track before exporting your Custom Discs pack.');
  }

  const profile = getCompatProfile(options.compat);
  const namespace = sanitizeSlug(options.namespace ?? 'bs_music', 'bs_music').slice(0, 16);
  const packTitle = options.packName.trim() || 'Custom Noteblock Discs';
  const packSlug = sanitizeSlug(packTitle, 'custom_music');
  const tracks = ensureUniqueTrackSlugs(options.tracks);
  const noteParticles = options.noteParticles !== false;
  const includeRecipes = options.includeRecipes !== false;
  const accentHex = tracks[0]?.labelHex ?? '#F59E0B';

  const rpUuid = generateUuidV4();
  const bpUuid = generateUuidV4();
  const minVer = profile.id === 'universal' ? [1, 21, 0] : [1, 21, 0];

  const bpManifest = {
    format_version: 2,
    header: {
      name: `${packTitle} (BP)`,
      description: `${tracks.length} custom noteblock audio track${tracks.length === 1 ? '' : 's'} — zero vanilla discs replaced!`,
      uuid: bpUuid,
      version: [1, 0, 0],
      min_engine_version: minVer,
    },
    modules: [
      {
        type: 'data',
        uuid: generateUuidV4(),
        version: [1, 0, 0],
      },
      {
        type: 'script',
        language: 'javascript',
        uuid: generateUuidV4(),
        entry: 'scripts/main.js',
        version: [1, 0, 0],
      },
    ],
    dependencies: [
      { uuid: rpUuid, version: [1, 0, 0] },
      { module_name: '@minecraft/server', version: '1.14.0' },
    ],
  };

  const rpManifest = {
    format_version: 2,
    header: {
      name: `${packTitle} (RP)`,
      description: `Streaming Ogg Vorbis audio & vinyl disc icons for ${tracks.length} custom track${tracks.length === 1 ? '' : 's'}.`,
      uuid: rpUuid,
      version: [1, 0, 0],
      min_engine_version: minVer,
    },
    modules: [
      {
        type: 'resources',
        uuid: generateUuidV4(),
        version: [1, 0, 0],
      },
    ],
  };

  const bpFolder = `${packSlug}_BP`;
  const rpFolder = `${packSlug}_RP`;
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

  const iconPng = renderMusicPackIconPng(accentHex);
  addText(`${bpFolder}/manifest.json`, JSON.stringify(bpManifest, null, 2));
  addText(`${rpFolder}/manifest.json`, JSON.stringify(rpManifest, null, 2));
  addBinary(`${bpFolder}/pack_icon.png`, iconPng);
  addBinary(`${rpFolder}/pack_icon.png`, iconPng);

  // Custom Noteblock textures & definitions
  addBinary(`${rpFolder}/textures/blocks/custom_noteblock_side.png`, renderNoteblockTexturePng('side', accentHex));
  addBinary(`${rpFolder}/textures/blocks/custom_noteblock_top.png`, renderNoteblockTexturePng('top', accentHex));
  addText(
    `${rpFolder}/textures/terrain_texture.json`,
    JSON.stringify(
      {
        resource_pack_name: packSlug,
        texture_name: 'atlas.terrain',
        padding: 8,
        num_mip_levels: 4,
        texture_data: {
          [`${namespace}_noteblock_side`]: { textures: 'textures/blocks/custom_noteblock_side' },
          [`${namespace}_noteblock_top`]: { textures: 'textures/blocks/custom_noteblock_top' },
        },
      },
      null,
      2
    )
  );
  addText(
    `${rpFolder}/blocks.json`,
    JSON.stringify(
      {
        format_version: [1, 1, 0],
        [`${namespace}:custom_noteblock`]: {
          sound: 'wood',
          textures: {
            up: `${namespace}_noteblock_top`,
            down: `${namespace}_noteblock_side`,
            side: `${namespace}_noteblock_side`,
          },
        },
      },
      null,
      2
    )
  );

  // Custom Noteblock block definition in BP
  addText(
    `${bpFolder}/blocks/custom_noteblock.json`,
    JSON.stringify(
      {
        format_version: '1.21.0',
        'minecraft:block': {
          description: {
            identifier: `${namespace}:custom_noteblock`,
            menu_category: {
              category: 'items',
            },
          },
          components: {
            'minecraft:collision_box': true,
            'minecraft:selection_box': true,
            'minecraft:destructible_by_mining': { seconds_to_destroy: 1.2 },
            'minecraft:destructible_by_explosion': { explosion_resistance: 4.0 },
            'minecraft:geometry': 'minecraft:geometry.full_block',
            'minecraft:material_instances': {
              '*': { texture: `${namespace}_noteblock_side`, render_method: 'opaque' },
              up: { texture: `${namespace}_noteblock_top`, render_method: 'opaque' },
            },
            'minecraft:map_color': accentHex,
            [`${namespace}:noteblock_player`]: {},
          },
        },
      },
      null,
      2
    )
  );

  if (includeRecipes) {
    addText(
      `${bpFolder}/recipes/custom_noteblock.json`,
      JSON.stringify(
        {
          format_version: '1.20.10',
          'minecraft:recipe_shaped': {
            description: { identifier: `${namespace}:custom_noteblock` },
            tags: ['crafting_table'],
            pattern: ['PPP', 'RNR', 'PPP'],
            key: {
              P: { tag: 'minecraft:planks' },
              R: { item: 'minecraft:redstone' },
              N: { item: 'minecraft:noteblock' },
            },
            result: { item: `${namespace}:custom_noteblock`, count: 1 },
          },
        },
        null,
        2
      )
    );
  }

  // Per-track resources: Ogg Vorbis audio, sound_definitions, item JSON, vinyl texture, recipe & commands
  const soundDefinitions: Record<string, unknown> = {};
  const itemTextureData: Record<string, { textures: string }> = {};
  const langLines: string[] = [
    `tile.${namespace}:custom_noteblock.name=Custom Noteblock`,
  ];
  const discCommands: BuiltCustomMusicPack['discCommands'] = [];
  const giveAllLines: string[] = [
    `# Gives Custom Noteblock + all ${tracks.length} custom discs (zero vanilla discs replaced!)`,
    `give @s ${namespace}:custom_noteblock 1`,
  ];
  const stopLines: string[] = ['# Stops all custom tracks in this pack'];

  for (const track of tracks) {
    const soundId = `${namespace}.disc.${track.slug}`;
    const itemId = `${namespace}:disc_${track.slug}`;
    const textureKey = `${namespace}_disc_${track.slug}`;
    const displayLabel = track.artist.trim()
      ? `${track.title} — ${track.artist}`
      : track.title;

    addBinary(`${rpFolder}/sounds/custom_discs/${track.slug}.ogg`, track.oggBytes);
    addBinary(`${rpFolder}/textures/items/disc_${track.slug}.png`, renderDiscIconPng(track.labelHex));

    soundDefinitions[soundId] = {
      category: 'record',
      sounds: [
        {
          name: `sounds/custom_discs/${track.slug}`,
          stream: true,
          volume: Number(Math.max(0.2, Math.min(2.0, track.volume)).toFixed(2)),
        },
      ],
    };

    itemTextureData[textureKey] = {
      textures: `textures/items/disc_${track.slug}`,
    };

    langLines.push(`item.${itemId}.name=Disc: ${displayLabel}`);

    addText(
      `${bpFolder}/items/disc_${track.slug}.json`,
      JSON.stringify(
        {
          format_version: '1.21.0',
          'minecraft:item': {
            description: {
              identifier: itemId,
              menu_category: { category: 'items' },
            },
            components: {
              'minecraft:icon': textureKey,
              'minecraft:display_name': { value: `§eMusic Disc§r\n§7${displayLabel}` },
              'minecraft:max_stack_size': 1,
              'minecraft:hand_equipped': false,
            },
          },
        },
        null,
        2
      )
    );

    if (includeRecipes) {
      addText(
        `${bpFolder}/recipes/disc_${track.slug}.json`,
        JSON.stringify(
          {
            format_version: '1.20.10',
            'minecraft:recipe_shapeless': {
              description: { identifier: `${namespace}:disc_${track.slug}` },
              tags: ['crafting_table'],
              ingredients: [
                { item: 'minecraft:iron_ingot' },
                { item: 'minecraft:redstone' },
                { item: 'minecraft:paper' },
              ],
              result: { item: itemId, count: 1 },
            },
          },
          null,
          2
        )
      );
    }

    const playFnName = `play_${track.slug}`;
    addText(
      `${bpFolder}/functions/${playFnName}.mcfunction`,
      `# Plays "${displayLabel}" from player position\nplaysound ${soundId} @a ~ ~ ~ ${track.volume.toFixed(2)} 1.0\ntellraw @s {"rawtext":[{"text":"§e♪ Now Playing: §f${displayLabel.replace(/"/g, "'")}"}]}\n`
    );

    giveAllLines.push(`give @s ${itemId} 1`);
    stopLines.push(`stopsound @a ${soundId}`);
    discCommands.push({
      slug: track.slug,
      title: track.title,
      giveCommand: `/give @s ${itemId} 1`,
      playCommand: `/function ${playFnName}`,
    });
  }

  addText(
    `${rpFolder}/sounds/sound_definitions.json`,
    JSON.stringify(
      {
        format_version: '1.14.0',
        sound_definitions: soundDefinitions,
      },
      null,
      2
    )
  );

  addText(
    `${rpFolder}/textures/item_texture.json`,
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

  addText(`${rpFolder}/texts/en_US.lang`, `${langLines.join('\n')}\n`);
  addText(`${rpFolder}/texts/languages.json`, JSON.stringify(['en_US'], null, 2));

  addText(`${bpFolder}/scripts/main.js`, generateMainScriptJs(namespace, tracks, noteParticles));

  const giveAllFn = `${namespace}_give_all`;
  const stopFn = `${namespace}_stop`;
  addText(`${bpFolder}/functions/${giveAllFn}.mcfunction`, `${giveAllLines.join('\n')}\n`);
  addText(`${bpFolder}/functions/${stopFn}.mcfunction`, `${stopLines.join('\n')}\n`);

  const guideText = [
    `${packTitle} — Custom Noteblock MP3 Discs (.mcaddon)`,
    '====================================================================',
    '',
    'ZERO VANILLA DISCS REPLACED!',
    'All standard Minecraft discs (cat, 13, pigstep, otherside, etc.) remain untouched.',
    '',
    `Tracks included: ${tracks.length}`,
    ...tracks.map((t, i) => `  ${i + 1}. ${t.title}${t.artist ? ` — ${t.artist}` : ''} (${t.durationSec.toFixed(1)}s, ${t.channels === 1 ? 'Mono 3D' : 'Stereo'})`),
    '',
    'HOW TO INSTALL & PLAY:',
    '1. Tap/open this .mcaddon file in Minecraft Bedrock (both BP & RP auto-import).',
    '2. Edit your world -> Behavior Packs -> ACTIVATE this pack.',
    '   (Resource Pack auto-links; confirm it shows in Active too.)',
    '3. Play your Custom Discs in EITHER a vanilla Jukebox OR a Custom Noteblock:',
    `   (Run /function ${giveAllFn} to get all discs + a Custom Noteblock.)`,
    '   - Vanilla Jukebox: Hold any Custom Disc and tap/right-click a Jukebox to play!',
    '     Tap the playing Jukebox again (or break it) to stop. Vanilla discs still work normally.',
    '   - Custom Noteblock: Hold a disc to play, empty hand to cycle tracks, Sneak + tap to stop.',
    '',
    'NO SOUND? Close and reopen Minecraft once after importing (Bedrock caches new .ogg audio on launch).',
    '',
    'DIRECT SLASH COMMAND FALLBACKS:',
    ...discCommands.map((d) => `  - ${d.title}: ${d.playCommand}`),
    `  - Stop all audio: /function ${stopFn}`,
    '',
  ].join('\n');
  addText(`${bpFolder}/MUSIC_GUIDE.txt`, guideText);

  const bytes = await zip.generateAsync({
    type: 'uint8array',
    compression: 'DEFLATE',
    compressionOptions: { level: 3 }, // OGG is already compressed
  });
  const blob = new Blob([bytes.slice()], { type: 'application/octet-stream' });

  return {
    blob,
    bytes,
    filename: `${packSlug}.mcaddon`,
    namespace,
    trackCount: tracks.length,
    giveAllCommand: `/function ${giveAllFn}`,
    stopCommand: `/function ${stopFn}`,
    noteblockGiveCommand: `/give @s ${namespace}:custom_noteblock 1`,
    discCommands,
    fileList,
    guideText,
  };
}

/**
 * Generates a short, pleasant stereo PCM WAV chiptune demo loop (pure TypeScript, no external files)
 * so users can audition the Custom Noteblock & export a working .mcaddon before uploading an MP3.
 */
export function synthesizeDemoWavBytes(preset: 'arcade' | 'lofi' = 'arcade'): Uint8Array {
  const sampleRate = 22050;
  const durationSec = 8;
  const numSamples = sampleRate * durationSec;
  const dataSize = numSamples * 2; // 16-bit mono PCM
  const buf = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buf);

  const writeStr = (off: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  // Nostalgic Minecraft-like pentatonic arpeggio notes (Hz)
  const melody =
    preset === 'arcade'
      ? [523.25, 659.25, 783.99, 659.25, 587.33, 739.99, 880.0, 739.99]
      : [261.63, 329.63, 392.0, 493.88, 220.0, 261.63, 329.63, 392.0];
  const stepSec = 0.5;

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const stepIdx = Math.floor(t / stepSec) % melody.length;
    const localT = t % stepSec;
    const freq = melody[stepIdx];
    const env = Math.exp(-localT * (preset === 'arcade' ? 5.5 : 3.2)) * Math.min(1, localT * 45);
    const wave =
      preset === 'arcade'
        ? Math.sin(2 * Math.PI * freq * t) * 0.6 + (Math.sin(4 * Math.PI * freq * t) > 0 ? 0.25 : -0.25)
        : Math.sin(2 * Math.PI * freq * t) * 0.72 + Math.sin(2 * Math.PI * freq * 0.5 * t) * 0.28;
    const sample = Math.max(-1, Math.min(1, wave * env * 0.55));
    view.setInt16(44 + i * 2, Math.round(sample * 32767), true);
  }

  return new Uint8Array(buf);
}
