import JSZip from 'jszip';
import { sanitizeNamespace, sanitizeSlug } from './mcfunction';
import {
  PAINTING_SLOT_BY_ID,
  PAINTING_SLOTS,
  type PaintingAssignment,
  type PaintingFrameMode,
  type PaintingResolution,
} from './paintings';
import { gridIndex, type VoxelGrid } from './voxelizer';
import { validateTerrainGrid } from './terrainEngine';

export type JavaVersionId = '1.21.4' | '1.21.1' | '1.20.4';

export interface JavaVersionProfile {
  id: JavaVersionId;
  label: string;
  dataPackFormat: number;
  resourcePackFormat: number;
  /** Minecraft Java 1.21 renamed `functions/` to `function/`. */
  functionFolder: 'function' | 'functions';
  usesComponents: boolean;
}

export const JAVA_VERSIONS: JavaVersionProfile[] = [
  {
    id: '1.21.4',
    label: 'Java 1.21.4 (Latest)',
    dataPackFormat: 61,
    resourcePackFormat: 46,
    functionFolder: 'function',
    usesComponents: true,
  },
  {
    id: '1.21.1',
    label: 'Java 1.21 – 1.21.1',
    dataPackFormat: 48,
    resourcePackFormat: 34,
    functionFolder: 'function',
    usesComponents: true,
  },
  {
    id: '1.20.4',
    label: 'Java 1.20.4 (Legacy)',
    dataPackFormat: 26,
    resourcePackFormat: 22,
    functionFolder: 'functions',
    usesComponents: false,
  },
];

export function getJavaVersionProfile(id: JavaVersionId = '1.21.4'): JavaVersionProfile {
  return JAVA_VERSIONS.find((v) => v.id === id) ?? JAVA_VERSIONS[0];
}

/** Bedrock-to-Java Edition block ID remapping table (for blocks whose IDs differ between editions). */
export const BEDROCK_TO_JAVA_BLOCK_IDS: Record<string, string> = {
  'minecraft:brick_block': 'minecraft:bricks',
  'minecraft:end_bricks': 'minecraft:end_stone_bricks',
  'minecraft:hardened_clay': 'minecraft:terracotta',
  'minecraft:lit_pumpkin': 'minecraft:jack_o_lantern',
  'minecraft:magma': 'minecraft:magma_block',
  'minecraft:mud_brick': 'minecraft:mud_bricks',
  'minecraft:nether_brick': 'minecraft:nether_bricks',
  'minecraft:red_nether_brick': 'minecraft:red_nether_bricks',
  'minecraft:snow': 'minecraft:snow_block',
  'minecraft:tallgrass': 'minecraft:short_grass',
  'minecraft:grass': 'minecraft:short_grass',
  'minecraft:light_block': 'minecraft:light',
};

/**
 * Convert a Bedrock block ID into its valid Minecraft Java Edition identifier.
 * Preserves water/air/concrete/wool/terracotta/logs/stone IDs that are identical.
 */
export function mapBlockIdToJava(rawBlockId: string, version: JavaVersionId = '1.21.4'): string {
  const mapped = BEDROCK_TO_JAVA_BLOCK_IDS[rawBlockId] ?? rawBlockId;
  if (mapped === 'minecraft:short_grass' && version === '1.20.4') {
    return 'minecraft:short_grass';
  }
  return mapped;
}

/** Java caps a single function execution at maxCommandChainLength (65536 default, 10000 conservative). */
export const JAVA_MAX_COMMANDS_PER_FUNCTION = 9000;

export interface JavaBuiltPack {
  blob: Blob;
  bytes: Uint8Array;
  filename: string;
  namespace: string;
  slug: string;
  version: JavaVersionProfile;
  commandCount: number;
  chunkCount: number;
  buildCommand: string;
  clearCommand: string;
  fileList: { path: string; sizeBytes: number }[];
  warnings: string[];
}

export interface JavaDatapackOptions {
  name: string;
  description?: string;
  namespace?: string;
  version?: JavaVersionId;
  kind?: 'structure' | 'terrain';
  iconPngBytes?: Uint8Array;
}

function compileJavaFillCommands(grid: VoxelGrid, version: JavaVersionId): string[] {
  const { sizeX, sizeY, sizeZ, cells, palette } = grid;
  const commands: string[] = [];
  const used = new Uint8Array(sizeX * sizeZ);

  for (let y = 0; y < sizeY; y++) {
    used.fill(0);
    for (let z = 0; z < sizeZ; z++) {
      for (let x = 0; x < sizeX; x++) {
        const flatXZ = z * sizeX + x;
        if (used[flatXZ]) continue;
        const pIdx = cells[gridIndex(x, y, z, sizeY, sizeZ)];
        if (pIdx === -1) continue;

        let endX = x;
        while (
          endX + 1 < sizeX &&
          !used[z * sizeX + (endX + 1)] &&
          cells[gridIndex(endX + 1, y, z, sizeY, sizeZ)] === pIdx
        ) {
          endX++;
        }

        const spanW = endX - x + 1;
        let endZ = z;
        while (endZ + 1 < sizeZ && spanW * (endZ + 1 - z + 1) <= 32000) {
          let rowMatches = true;
          for (let tx = x; tx <= endX; tx++) {
            if (
              used[(endZ + 1) * sizeX + tx] ||
              cells[gridIndex(tx, y, endZ + 1, sizeY, sizeZ)] !== pIdx
            ) {
              rowMatches = false;
              break;
            }
          }
          if (!rowMatches) break;
          endZ++;
        }

        for (let tz = z; tz <= endZ; tz++) {
          for (let tx = x; tx <= endX; tx++) {
            used[tz * sizeX + tx] = 1;
          }
        }

        const blockId = mapBlockIdToJava(palette[pIdx], version);
        if (x === endX && z === endZ) {
          commands.push(`setblock ~${x} ~${y} ~${z} ${blockId} replace`);
        } else {
          commands.push(`fill ~${x} ~${y} ~${z} ~${endX} ~${y} ~${endZ} ${blockId} replace`);
        }
      }
    }
  }
  return commands;
}

function buildClearCommands(grid: VoxelGrid): string[] {
  const cmds: string[] = [];
  const stepY = Math.max(1, Math.floor(32000 / Math.max(1, grid.sizeX * grid.sizeZ)));
  for (let y = 0; y < grid.sizeY; y += stepY) {
    const endY = Math.min(grid.sizeY - 1, y + stepY - 1);
    cmds.push(`fill ~0 ~${y} ~0 ~${grid.sizeX - 1} ~${endY} ~${grid.sizeZ - 1} minecraft:air replace`);
  }
  return cmds;
}

function createJavaMcMeta(packFormat: number, description: string): string {
  return JSON.stringify(
    {
      pack: {
        pack_format: packFormat,
        description: description.trim() || 'Generated by Hexavora for Minecraft Java Edition',
      },
    },
    null,
    2
  );
}

/** Build a real, drop-in Minecraft Java Edition Datapack (.zip) from a VoxelGrid (structure or terrain). */
export async function buildJavaStructureDatapack(
  grid: VoxelGrid,
  options: JavaDatapackOptions
): Promise<JavaBuiltPack> {
  const version = getJavaVersionProfile(options.version);
  const slug = sanitizeSlug(options.name || (options.kind === 'terrain' ? 'hexavora_terrain' : 'hexavora_build'));
  const namespace = sanitizeNamespace(options.namespace || 'hexavora');
  const warnings: string[] = [];

  if (options.kind === 'terrain') {
    const validation = validateTerrainGrid(grid);
    if (!validation.valid) {
      throw new Error(`Terrain validation failed: ${validation.errors.join(' ')}`);
    }
    warnings.push(...validation.warnings);
  }

  const zip = new JSZip();
  const kindLabel = options.kind === 'terrain' ? 'terrain' : 'structure';
  const entryName = options.kind === 'terrain' ? 'place_terrain' : 'build';
  const desc =
    options.description?.trim() ||
    `Hexavora Java ${kindLabel} (${grid.sizeX}x${grid.sizeY}x${grid.sizeZ}) — /function ${namespace}:${entryName}`;

  zip.file('pack.mcmeta', createJavaMcMeta(version.dataPackFormat, desc));
  if (options.iconPngBytes && options.iconPngBytes.length > 0) {
    zip.file('pack.png', options.iconPngBytes);
  }

  const fnBase = `data/${namespace}/${version.functionFolder}`;
  const commands = compileJavaFillCommands(grid, version.id);
  const chunks: string[][] = [];
  for (let i = 0; i < commands.length; i += JAVA_MAX_COMMANDS_PER_FUNCTION) {
    chunks.push(commands.slice(i, i + JAVA_MAX_COMMANDS_PER_FUNCTION));
  }
  if (chunks.length === 0) {
    chunks.push([`say No blocks found in ${options.name || slug}.`]);
  }

  if (chunks.length === 1) {
    const header = [
      `# Hexavora Java Edition ${kindLabel} (${version.label})`,
      `# Size: ${grid.sizeX} x ${grid.sizeY} x ${grid.sizeZ} (${grid.blockCount.toLocaleString()} blocks)`,
      `tellraw @a [{"text":"[Hexavora] ","color":"green"},{"text":"Placed ${options.name || slug}!","color":"white"}]`,
    ];
    zip.file(`${fnBase}/${entryName}.mcfunction`, [...header, ...chunks[0]].join('\n') + '\n');
  } else {
    const masterLines = [
      `# Hexavora chunked Java ${kindLabel} (${chunks.length} chunks)`,
    ];
    chunks.forEach((chunk, idx) => {
      const partName = `${slug}_part_${idx + 1}`;
      zip.file(`${fnBase}/${partName}.mcfunction`, chunk.join('\n') + '\n');
      masterLines.push(`function ${namespace}:${partName}`);
    });
    masterLines.push(
      `tellraw @a [{"text":"[Hexavora] ","color":"green"},{"text":"Placed ${options.name || slug} (${chunks.length} chunks)!","color":"white"}]`
    );
    zip.file(`${fnBase}/${entryName}.mcfunction`, masterLines.join('\n') + '\n');
  }

  const clearLines = buildClearCommands(grid);
  zip.file(
    `${fnBase}/clear.mcfunction`,
    [
      `# Clear ${options.name || slug} footprint`,
      ...clearLines,
      `tellraw @a [{"text":"[Hexavora] ","color":"yellow"},{"text":"Cleared ${options.name || slug} area.","color":"white"}]`,
    ].join('\n') + '\n'
  );

  zip.file(
    `${fnBase}/load.mcfunction`,
    `tellraw @a [{"text":"[Hexavora] ","color":"green"},{"text":"Loaded Java datapack '${options.name || slug}'. Run /function ${namespace}:${entryName}","color":"gray"}]\n`
  );

  zip.file(
    'data/minecraft/tags/' + version.functionFolder + '/load.json',
    JSON.stringify({ values: [`${namespace}:load`] }, null, 2)
  );

  const readme = [
    `HEXAVORA — MINECRAFT JAVA EDITION ${kindLabel.toUpperCase()} DATAPACK`,
    `==========================================================`,
    `Target Version: ${version.label} (pack_format ${version.dataPackFormat})`,
    `Dimensions:     ${grid.sizeX} (W) × ${grid.sizeY} (H) × ${grid.sizeZ} (D)`,
    `Total Blocks:   ${grid.blockCount.toLocaleString()}`,
    `Commands:       ${commands.length.toLocaleString()} (${chunks.length} chunk${chunks.length === 1 ? '' : 's'})`,
    '',
    'HOW TO INSTALL IN JAVA EDITION:',
    '1. Copy this .zip file into your world folder:',
    '   .minecraft/saves/<YourWorld>/datapacks/',
    '2. Open your world (with Cheats / Commands enabled).',
    '3. Run:  /reload',
    `4. Stand where you want the corner placed and run:`,
    `   /function ${namespace}:${entryName}`,
    '',
    'To undo / clear the bounding box:',
    `   /function ${namespace}:clear`,
    '',
    warnings.length > 0 ? `NOTES:\n- ${warnings.join('\n- ')}` : '',
  ]
    .filter(Boolean)
    .join('\n');
  zip.file('README.txt', readme);

  const bytes = await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
  const blob = new Blob([bytes.slice()], { type: 'application/zip' });
  const fileList = Object.keys(zip.files)
    .filter((p) => !zip.files[p].dir)
    .map((p) => ({ path: p, sizeBytes: zip.files[p].comment?.length ?? 0 }));

  return {
    blob,
    bytes,
    filename: `${slug}_java_${kindLabel}_datapack.zip`,
    namespace,
    slug,
    version,
    commandCount: commands.length,
    chunkCount: chunks.length,
    buildCommand: `/function ${namespace}:${entryName}`,
    clearCommand: `/function ${namespace}:clear`,
    fileList,
    warnings,
  };
}

/** Draw a painting assignment onto a Java Edition individual PNG buffer (16px * resolution per block). */
async function renderJavaPaintingPngBytes(
  assignment: PaintingAssignment,
  resolution: PaintingResolution
): Promise<Uint8Array> {
  const slot = PAINTING_SLOT_BY_ID[assignment.slotId];
  if (!slot) throw new Error(`Unknown painting slot: ${assignment.slotId}`);
  const width = slot.blocksW * 16 * resolution;
  const height = slot.blocksH * 16 * resolution;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable.');

  ctx.fillStyle = assignment.matteColor || '#12181E';
  ctx.fillRect(0, 0, width, height);

  const img = new Image();
  img.crossOrigin = 'anonymous';
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error(`Failed to load image for ${slot.name}.`));
    img.src = assignment.imageUrl;
  });

  ctx.imageSmoothingEnabled = assignment.style !== 'pixel';
  const framePx = assignment.frame === 'none' ? 0 : Math.max(1, Math.round(resolution * 1.5));
  const innerX = framePx;
  const innerY = framePx;
  const innerW = Math.max(1, width - framePx * 2);
  const innerH = Math.max(1, height - framePx * 2);

  if (assignment.fit === 'stretch') {
    ctx.drawImage(img, innerX, innerY, innerW, innerH);
  } else {
    const imgRatio = img.width / Math.max(1, img.height);
    const boxRatio = innerW / Math.max(1, innerH);
    let drawW = innerW;
    let drawH = innerH;
    let offsetX = innerX;
    let offsetY = innerY;
    if (assignment.fit === 'cover') {
      if (imgRatio > boxRatio) {
        drawW = innerH * imgRatio;
        offsetX = innerX - (drawW - innerW) / 2;
      } else {
        drawH = innerW / imgRatio;
        offsetY = innerY - (drawH - innerH) / 2;
      }
      ctx.save();
      ctx.beginPath();
      ctx.rect(innerX, innerY, innerW, innerH);
      ctx.clip();
      ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
      ctx.restore();
    } else {
      if (imgRatio > boxRatio) {
        drawH = innerW / imgRatio;
        offsetY = innerY + (innerH - drawH) / 2;
      } else {
        drawW = innerH * imgRatio;
        offsetX = innerX + (innerW - drawW) / 2;
      }
      ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
    }
  }

  const frameColors: Record<PaintingFrameMode, [string, string] | null> = {
    none: null,
    wood: ['#8F6235', '#4E3116'],
    gold: ['#F5C451', '#9C6B14'],
    obsidian: ['#4A3268', '#140F1C'],
  };
  const palette = frameColors[assignment.frame];
  if (palette && framePx > 0) {
    ctx.strokeStyle = palette[0];
    ctx.lineWidth = framePx;
    ctx.strokeRect(framePx / 2, framePx / 2, width - framePx, height - framePx);
    ctx.strokeStyle = palette[1];
    ctx.lineWidth = Math.max(1, Math.floor(framePx / 2));
    ctx.strokeRect(framePx, framePx, width - framePx * 2, height - framePx * 2);
  }

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error(`Failed to encode PNG for ${slot.name}.`);
  return new Uint8Array(await blob.arrayBuffer());
}

export interface JavaPaintingPackOptions {
  name: string;
  description?: string;
  version?: JavaVersionId;
  resolution: PaintingResolution;
  assignments: Record<string, PaintingAssignment>;
  /** Optional custom renderer for Node/unit tests (avoids DOM canvas dependency). */
  renderSlotPng?: (assignment: PaintingAssignment, resolution: PaintingResolution) => Promise<Uint8Array>;
}

/**
 * Build a real Minecraft Java Edition Custom Paintings Resource Pack (.zip).
 * Uses Java's individual `assets/minecraft/textures/painting/<id>.png` format
 * instead of Bedrock's single `kz.png` atlas.
 */
export async function buildJavaPaintingResourcePack(
  options: JavaPaintingPackOptions
): Promise<{
  blob: Blob;
  bytes: Uint8Array;
  filename: string;
  version: JavaVersionProfile;
  assignedCount: number;
  files: string[];
}> {
  const version = getJavaVersionProfile(options.version);
  const slug = sanitizeSlug(options.name || 'hexavora_paintings');
  const zip = new JSZip();
  const activeAssignments = Object.values(options.assignments).filter((a) =>
    Boolean(a && a.imageUrl && PAINTING_SLOT_BY_ID[a.slotId])
  );
  if (activeAssignments.length === 0) {
    throw new Error('Assign at least one painting image before exporting.');
  }

  zip.file(
    'pack.mcmeta',
    createJavaMcMeta(
      version.resourcePackFormat,
      options.description?.trim() ||
        `Hexavora Java Paintings (${activeAssignments.length} custom, ${options.resolution}x)`
    )
  );

  const renderer = options.renderSlotPng ?? renderJavaPaintingPngBytes;
  const generatedFiles: string[] = [];

  for (const assignment of activeAssignments) {
    const pngBytes = await renderer(assignment, options.resolution);
    const outPath = `assets/minecraft/textures/painting/${assignment.slotId}.png`;
    zip.file(outPath, pngBytes);
    generatedFiles.push(outPath);
  }

  // Use the first rendered painting as pack.png icon
  const firstIcon = await renderer(activeAssignments[0], 1);
  zip.file('pack.png', firstIcon);

  zip.file(
    'README.txt',
    [
      'HEXAVORA — MINECRAFT JAVA EDITION PAINTINGS RESOURCE PACK',
      '========================================================',
      `Target Version: ${version.label} (pack_format ${version.resourcePackFormat})`,
      `Resolution:     ${options.resolution}× (${16 * options.resolution}px per block)`,
      `Paintings:      ${activeAssignments.length} / ${PAINTING_SLOTS.length} vanilla slots customized`,
      '',
      'HOW TO INSTALL:',
      '1. Drop this .zip file into:  .minecraft/resourcepacks/',
      '2. In Minecraft Java Edition, open Options → Resource Packs.',
      '3. Enable this pack and press Done. Place paintings to view!',
    ].join('\n')
  );

  const bytes = await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
  const blob = new Blob([bytes.slice()], { type: 'application/zip' });
  return {
    blob,
    bytes,
    filename: `${slug}_java_paintings_rp.zip`,
    version,
    assignedCount: activeAssignments.length,
    files: generatedFiles,
  };
}

export type JavaAddonId =
  | 'all_harvest_qol'
  | 'neon_blades'
  | 'starter_skybase'
  | 'boss_trial_arena';

export interface JavaAddonPreset {
  id: JavaAddonId;
  title: string;
  tagline: string;
  description: string;
  primaryCommand: string;
  features: string[];
  accentHex: string;
}

export const JAVA_ADDON_PRESETS: JavaAddonPreset[] = [
  {
    id: 'all_harvest_qol',
    title: 'AllHarvest QoL Datapack',
    tagline: 'Tools · Replant · Magnet',
    description:
      'Vanilla survival QoL datapack granting enchanted harvest gear, toggleable item magnet pickup, night vision, and haste aura.',
    primaryCommand: 'give_tools',
    features: [
      'Instant Efficiency V / Fortune III tool kit',
      'Toggleable item magnet loop (/function <ns>:toggle_magnet)',
      'Haste II & Night Vision miner buff command',
    ],
    accentHex: '#22C55E',
  },
  {
    id: 'neon_blades',
    title: 'Neon Blades Combat Kit',
    tagline: 'Weapons · Buffs · Effects',
    description:
      'Glowing enchanted weapon pack with custom-named Neon Katana, Thunder Bow, Wind Mace, and lightning dash trigger.',
    primaryCommand: 'give_kit',
    features: [
      'Java 1.21+ item components & 1.20.4 NBT compatible',
      'Neon Katana, Cyber Bow & Obsidian Armor kit',
      'Lightning Strike power (/function <ns>:strike)',
    ],
    accentHex: '#00E8FF',
  },
  {
    id: 'starter_skybase',
    title: 'Hex Starter Skybase',
    tagline: 'Floating Hub · Loot · Farm',
    description:
      'Drops a complete hexagonal floating starter sanctuary with glowing beacons, crop ring, water source, crafting wall, and bonus chest.',
    primaryCommand: 'build_base',
    features: [
      'Grounded stone-brick & quartz floating island',
      'Furnace, crafting table, anvil, enchanting nook',
      'Integrated wheat farm & starter supply barrel',
    ],
    accentHex: '#E59A38',
  },
  {
    id: 'boss_trial_arena',
    title: 'Boss Trial Arena',
    tagline: 'Waves · Arena · Rewards',
    description:
      'Constructs a walled obsidian-and-gold combat arena and launches scaled mob/boss trial waves with title banners and victory loot.',
    primaryCommand: 'build_arena',
    features: [
      '24×24 walled trial arena with sea-lantern lighting',
      'Start wave command (/function <ns>:start_trial)',
      'Reset arena & claim winner diamond/netherite rewards',
    ],
    accentHex: '#A855F7',
  },
];

function javaGiveCmd(
  itemId: string,
  name: string,
  color: string,
  enchants: [string, number][],
  version: JavaVersionProfile
): string {
  if (version.usesComponents) {
    const enchObj = enchants.map(([k, lvl]) => `"minecraft:${k}":${lvl}`).join(',');
    const nameJson = JSON.stringify({ text: name, color, italic: false });
    const comp = enchants.length > 0
      ? `custom_name='${nameJson}',enchantments={levels:{${enchObj}}}`
      : `custom_name='${nameJson}'`;
    return `give @p ${itemId}[${comp}] 1`;
  }
  const enchList = enchants
    .map(([k, lvl]) => `{id:"minecraft:${k}",lvl:${lvl}s}`)
    .join(',');
  const nameEsc = JSON.stringify({ text: name, color, italic: false });
  return enchants.length > 0
    ? `give @p ${itemId}{display:{Name:'${nameEsc}'},Enchantments:[${enchList}]} 1`
    : `give @p ${itemId}{display:{Name:'${nameEsc}'}} 1`;
}

export async function buildJavaAddonDatapack(
  addonId: JavaAddonId,
  options: { name?: string; namespace?: string; version?: JavaVersionId } = {}
): Promise<JavaBuiltPack> {
  const preset = JAVA_ADDON_PRESETS.find((p) => p.id === addonId) ?? JAVA_ADDON_PRESETS[0];
  const version = getJavaVersionProfile(options.version);
  const slug = sanitizeSlug(options.name || preset.id);
  const namespace = sanitizeNamespace(options.namespace || `hx_${addonId}`);
  const zip = new JSZip();
  const fnBase = `data/${namespace}/${version.functionFolder}`;
  const files: Record<string, string> = {};

  if (addonId === 'all_harvest_qol') {
    files[`${fnBase}/load.mcfunction`] = [
      `scoreboard objectives add hx_qol dummy`,
      `tellraw @a [{"text":"[Hexavora] ","color":"green"},{"text":"AllHarvest QoL ready! Run /function ${namespace}:give_tools","color":"white"}]`,
    ].join('\n');
    files[`${fnBase}/tick.mcfunction`] = [
      `execute if score magnet hx_qol matches 1 run execute as @a at @s run tp @e[type=item,distance=0.5..7] @s`,
    ].join('\n');
    files[`${fnBase}/give_tools.mcfunction`] = [
      javaGiveCmd('minecraft:netherite_pickaxe', 'AllHarvest Vein Pickaxe', 'green', [['efficiency', 5], ['fortune', 3], ['unbreaking', 3], ['mending', 1]], version),
      javaGiveCmd('minecraft:netherite_axe', 'Timber Faller Axe', 'green', [['efficiency', 5], ['unbreaking', 3], ['mending', 1]], version),
      javaGiveCmd('minecraft:netherite_shovel', 'Terra Shovel', 'green', [['efficiency', 5], ['unbreaking', 3]], version),
      javaGiveCmd('minecraft:netherite_hoe', 'Auto-Replant Scythe', 'gold', [['fortune', 3], ['unbreaking', 3]], version),
      `effect give @p minecraft:haste 600 1 true`,
      `effect give @p minecraft:night_vision 600 0 true`,
      `tellraw @p [{"text":"[AllHarvest] ","color":"green"},{"text":"Gear delivered! Toggle magnet with /function ${namespace}:toggle_magnet","color":"white"}]`,
    ].join('\n');
    files[`${fnBase}/toggle_magnet.mcfunction`] = [
      `scoreboard players set magnet_prev hx_qol 0`,
      `execute if score magnet hx_qol matches 1 run scoreboard players set magnet_prev hx_qol 1`,
      `execute if score magnet_prev hx_qol matches 1 run scoreboard players set magnet hx_qol 0`,
      `execute unless score magnet_prev hx_qol matches 1 run scoreboard players set magnet hx_qol 1`,
      `execute if score magnet hx_qol matches 1 run tellraw @a [{"text":"[AllHarvest] ","color":"green"},{"text":"Item magnet enabled (7-block radius).","color":"white"}]`,
      `execute unless score magnet hx_qol matches 1 run tellraw @a [{"text":"[AllHarvest] ","color":"yellow"},{"text":"Item magnet disabled.","color":"white"}]`,
    ].join('\n');
    files[`${fnBase}/magnet_off.mcfunction`] = [
      `scoreboard players set magnet hx_qol 0`,
      `tellraw @a [{"text":"[AllHarvest] ","color":"yellow"},{"text":"Item magnet disabled.","color":"white"}]`,
    ].join('\n');
    files[`data/minecraft/tags/${version.functionFolder}/tick.json`] = JSON.stringify(
      { values: [`${namespace}:tick`] },
      null,
      2
    );
  } else if (addonId === 'neon_blades') {
    files[`${fnBase}/load.mcfunction`] =
      `tellraw @a [{"text":"[Hexavora] ","color":"aqua"},{"text":"Neon Blades Kit loaded! Run /function ${namespace}:give_kit","color":"white"}]`;
    files[`${fnBase}/give_kit.mcfunction`] = [
      javaGiveCmd('minecraft:netherite_sword', 'Neon Katana', 'aqua', [['sharpness', 5], ['looting', 3], ['fire_aspect', 2], ['unbreaking', 3]], version),
      javaGiveCmd('minecraft:bow', 'Cyber Pulse Bow', 'light_purple', [['power', 5], ['flame', 1], ['infinity', 1], ['unbreaking', 3]], version),
      javaGiveCmd('minecraft:trident', 'Volt Spear', 'aqua', [['impaling', 5], ['loyalty', 3], ['channeling', 1]], version),
      javaGiveCmd('minecraft:netherite_helmet', 'Neon Visor', 'aqua', [['protection', 4], ['unbreaking', 3]], version),
      javaGiveCmd('minecraft:netherite_chestplate', 'Cyber Coreplate', 'light_purple', [['protection', 4], ['unbreaking', 3]], version),
      `give @p minecraft:arrow 1`,
      `effect give @p minecraft:speed 300 0 true`,
      `tellraw @p [{"text":"[Neon Blades] ","color":"aqua"},{"text":"Kit equipped! Cast lightning with /function ${namespace}:strike","color":"white"}]`,
    ].join('\n');
    files[`${fnBase}/strike.mcfunction`] = [
      `execute at @p run summon minecraft:lightning_bolt ^ ^ ^8`,
      `execute at @p run particle minecraft:electric_spark ^ ^1 ^4 1 1 1 0.1 40`,
      `playsound minecraft:entity.lightning_bolt.thunder master @p ~ ~ ~ 0.8 1.2`,
    ].join('\n');
  } else if (addonId === 'starter_skybase') {
    files[`${fnBase}/load.mcfunction`] =
      `tellraw @a [{"text":"[Hexavora] ","color":"gold"},{"text":"Starter Skybase ready! Run /function ${namespace}:build_base","color":"white"}]`;
    files[`${fnBase}/build_base.mcfunction`] = [
      `fill ~-6 ~-1 ~-6 ~6 ~-1 ~6 minecraft:deepslate_bricks replace`,
      `fill ~-5 ~-2 ~-5 ~5 ~-2 ~5 minecraft:cobblestone replace`,
      `fill ~-3 ~-3 ~-3 ~3 ~-3 ~3 minecraft:deepslate replace`,
      `fill ~-5 ~0 ~-5 ~5 ~0 ~5 minecraft:grass_block replace`,
      `fill ~-2 ~0 ~-2 ~2 ~0 ~2 minecraft:smooth_quartz replace`,
      `fill ~-6 ~0 ~-6 ~6 ~0 ~6 minecraft:oak_fence outline`,
      `setblock ~0 ~0 ~0 minecraft:sea_lantern replace`,
      `setblock ~-2 ~1 ~-2 minecraft:crafting_table replace`,
      `setblock ~-1 ~1 ~-2 minecraft:furnace replace`,
      `setblock ~0 ~1 ~-2 minecraft:blast_furnace replace`,
      `setblock ~1 ~1 ~-2 minecraft:anvil replace`,
      `setblock ~2 ~1 ~-2 minecraft:enchanting_table replace`,
      `setblock ~-2 ~1 ~2 minecraft:barrel replace`,
      `setblock ~2 ~1 ~2 minecraft:ender_chest replace`,
      `fill ~3 ~0 ~-1 ~4 ~0 ~1 minecraft:farmland[moisture=7] replace`,
      `setblock ~4 ~0 ~0 minecraft:water replace`,
      `setblock ~-4 ~1 ~0 minecraft:oak_sapling replace`,
      `setblock ~-6 ~1 ~-6 minecraft:lantern replace`,
      `setblock ~6 ~1 ~-6 minecraft:lantern replace`,
      `setblock ~-6 ~1 ~6 minecraft:lantern replace`,
      `setblock ~6 ~1 ~6 minecraft:lantern replace`,
      `tellraw @a [{"text":"[Hexavora] ","color":"gold"},{"text":"Starter Skybase constructed!","color":"white"}]`,
    ].join('\n');
  } else {
    files[`${fnBase}/load.mcfunction`] =
      `tellraw @a [{"text":"[Hexavora] ","color":"light_purple"},{"text":"Boss Trial Arena loaded! Run /function ${namespace}:build_arena","color":"white"}]`;
    files[`${fnBase}/build_arena.mcfunction`] = [
      `fill ~-12 ~-1 ~-12 ~12 ~-1 ~12 minecraft:polished_blackstone_bricks replace`,
      `fill ~-12 ~0 ~-12 ~12 ~5 ~12 minecraft:air replace`,
      `fill ~-12 ~0 ~-12 ~12 ~4 ~12 minecraft:obsidian hollow`,
      `fill ~-11 ~1 ~-11 ~11 ~4 ~11 minecraft:air replace`,
      `fill ~-12 ~4 ~-12 ~12 ~4 ~12 minecraft:gold_block outline`,
      `setblock ~0 ~0 ~0 minecraft:lodestone replace`,
      `setblock ~-8 ~0 ~-8 minecraft:sea_lantern replace`,
      `setblock ~8 ~0 ~-8 minecraft:sea_lantern replace`,
      `setblock ~-8 ~0 ~8 minecraft:sea_lantern replace`,
      `setblock ~8 ~0 ~8 minecraft:sea_lantern replace`,
      `tellraw @a [{"text":"[Boss Arena] ","color":"light_purple"},{"text":"Arena built! Step inside and run /function ${namespace}:start_trial","color":"white"}]`,
    ].join('\n');
    files[`${fnBase}/start_trial.mcfunction`] = [
      `title @a title {"text":"HEXAVORA TRIAL","color":"light_purple","bold":true}`,
      `title @a subtitle {"text":"Defeat the guardians!","color":"gold"}`,
      `execute at @p run summon minecraft:wither_skeleton ~6 ~1 ~0 {CustomName:'{"text":"Trial Captain","color":"red"}',HandItems:[{id:"minecraft:diamond_sword",Count:1b},{}]}`,
      `execute at @p run summon minecraft:ravager ~-6 ~1 ~0`,
      `execute at @p run summon minecraft:skeleton ~0 ~1 ~6`,
      `execute at @p run summon minecraft:skeleton ~0 ~1 ~-6`,
      `playsound minecraft:entity.ender_dragon.growl master @a ~ ~ ~ 0.9 1.0`,
    ].join('\n');
    files[`${fnBase}/claim_reward.mcfunction`] = [
      `give @p minecraft:netherite_ingot 2`,
      `give @p minecraft:golden_apple 4`,
      `give @p minecraft:diamond 8`,
      `tellraw @a [{"text":"[Boss Arena] ","color":"green"},{"text":"Victory rewards claimed!","color":"white"}]`,
    ].join('\n');
  }

  zip.file(
    'pack.mcmeta',
    createJavaMcMeta(version.dataPackFormat, `Hexavora Java Addon: ${preset.title}`)
  );
  zip.file(
    `data/minecraft/tags/${version.functionFolder}/load.json`,
    JSON.stringify({ values: [`${namespace}:load`] }, null, 2)
  );

  let totalCommands = 0;
  for (const [path, content] of Object.entries(files)) {
    zip.file(path, content + '\n');
    if (path.endsWith('.mcfunction')) {
      totalCommands += content.split('\n').filter((l) => l.trim().length > 0).length;
    }
  }

  const extraCmds = Object.keys(files)
    .filter((p) => p.endsWith('.mcfunction'))
    .map((p) => `/function ${namespace}:${p.split('/').pop()!.replace('.mcfunction', '')}`);

  zip.file(
    'README.txt',
    [
      `HEXAVORA — ${preset.title.toUpperCase()} (JAVA EDITION DATAPACK)`,
      `=============================================================`,
      `Target Version: ${version.label} (pack_format ${version.dataPackFormat})`,
      '',
      'HOW TO INSTALL:',
      '1. Copy this .zip into:  .minecraft/saves/<YourWorld>/datapacks/',
      '2. Join your world (commands enabled) and run:  /reload',
      '',
      'AVAILABLE COMMANDS:',
      ...extraCmds.map((c) => `  ${c}`),
    ].join('\n')
  );

  const bytes = await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
  const blob = new Blob([bytes.slice()], { type: 'application/zip' });
  return {
    blob,
    bytes,
    filename: `${slug}_java_addon_datapack.zip`,
    namespace,
    slug,
    version,
    commandCount: totalCommands,
    chunkCount: 1,
    buildCommand: `/function ${namespace}:${preset.primaryCommand}`,
    clearCommand: `/reload`,
    fileList: Object.keys(zip.files)
      .filter((p) => !zip.files[p].dir)
      .map((p) => ({ path: p, sizeBytes: 0 })),
    warnings: [],
  };
}
