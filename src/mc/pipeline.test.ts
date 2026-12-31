import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import {
  EMISSIVE_BLOCK_IDS,
  MINECRAFT_BLOCKS,
  RARE_SURVIVAL_BLOCK_IDS,
  SPECIALTY_BLOCK_IDS,
  findNearestBlock,
  rgbToOkLab,
} from './palette';
import {
  applyImageAdjustments,
  applySharpen,
  DEFAULT_IMAGE_ADJUSTMENTS,
  removeBorderBackground,
} from './imageAdjust';
import {
  MAX_DEPTH_BLOCKS,
  MAX_HEIGHT_BLOCKS,
  MAX_WIDTH_BLOCKS,
  computeEdgeDetailField,
  voxelizeImage,
  remapGridBlocks,
  gridIndex,
  extractSurfaceVoxels,
  sliceGridIntoTiles,
  type RawImageBuffer,
} from './voxelizer';
import { BEDROCK_BLOCK_VERSION, encodeMcStructure, decodeMcStructure } from './nbt';
import {
  compileFillCommands,
  generateMcFunctions,
  sanitizeSlug,
  sanitizeNamespace,
  MAX_COMMANDS_PER_FUNCTION,
} from './mcfunction';
import { buildMcPack } from './mcpack';
import { SAMPLE_TEMPLATES } from './samples';
import {
  ARMORY_TABLE_BLOCK_ID,
  BEAM_PARTICLE_ID,
  buildNeonArsenalMcAddon,
  buildNeonArsenalScriptJs,
  buildWeaponLoadoutCubes,
  classifyImpactSurface,
  computeEffectiveWeaponStats,
  computeFalloffDamage,
  computeHeatLevel,
  computeSpreadDirection,
  DEFAULT_GLOW_THEME_ID,
  DEFAULT_NEON_ARSENAL_CONFIG,
  ENERGY_CELL_ITEM_ID,
  formatAmmoBar,
  getGlowCoreItemId,
  getWeaponVariantId,
  GLOW_CORE_SWITCHER_ITEM_ID,
  hexToNormalizedRgb,
  isHeadshotHit,
  MUZZLE_PARTICLE_ID,
  NEON_ATTACHMENTS,
  NEON_SCOPES,
  NEON_SOUND_NAMES,
  NEON_THEMES,
  NEON_WEAPONS,
  RING_PARTICLE_ID,
  SCOPE_SWITCHER_ITEM_ID,
  SHELL_PARTICLE_ID,
  SMOKE_PARTICLE_ID,
  SPARK_PARTICLE_ID,
  type GunId,
  type NeonArsenalAssets,
} from './neonArsenal';
import {
  ALL_HARVEST_ITEMS,
  buildAllHarvestMcAddon,
  buildAllHarvestScriptJs,
  computeDistanceAndBearing,
  computeSafeGravePosition,
  countEnabledModules,
  DEFAULT_ALL_HARVEST_CONFIG,
  findConnectedCluster,
  getSaplingForLog,
  getSmeltResult,
  GRAVE_KEY_ID,
  GRAVESTONE_BLOCK_ID,
  isLeafBlock,
  isLogBlock,
  isMatureCrop,
  isOreBlock,
  MAGNET_CHARM_ID,
  OMNI_HARVESTER_ID,
  type AllHarvestAssets,
} from './allHarvest';

function makeSolidImage(
  w: number,
  h: number,
  r: number,
  g: number,
  b: number,
  a = 255
): RawImageBuffer {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    data[i * 4] = r;
    data[i * 4 + 1] = g;
    data[i * 4 + 2] = b;
    data[i * 4 + 3] = a;
  }
  return { width: w, height: h, data };
}

test('palette matching picks expected nearest Minecraft blocks', () => {
  const red = findNearestBlock(142, 32, 32, MINECRAFT_BLOCKS);
  assert.equal(red.id, 'minecraft:red_concrete');

  const snow = findNearestBlock(250, 254, 254, MINECRAFT_BLOCKS);
  assert.equal(snow.id, 'minecraft:snow');

  const gold = findNearestBlock(246, 208, 61, MINECRAFT_BLOCKS);
  assert.equal(gold.id, 'minecraft:gold_block');
});

test('slug and namespace sanitizers produce valid Bedrock identifiers', () => {
  assert.equal(sanitizeSlug('My Cool Castle!! 2026'), 'my_cool_castle_2026');
  assert.equal(sanitizeSlug('   ***   '), 'structure');
  assert.equal(sanitizeNamespace('123 Build'), 'ns_123_build');
});

test('voxelizeImage handles wall, floor, relief, and terrain modes accurately', () => {
  const img = makeSolidImage(8, 8, 142, 32, 32);

  const wall = voxelizeImage(img, MINECRAFT_BLOCKS, {
    mode: 'wall',
    width: 8,
    depth: 2,
    facing: 'south',
    alphaThreshold: 128,
    dither: false,
    hollow: false,
    invertDepth: false,
  });
  assert.equal(wall.sizeX, 8);
  assert.equal(wall.sizeY, 8);
  assert.equal(wall.sizeZ, 2);
  assert.equal(wall.blockCount, 8 * 8 * 2);

  const floor = voxelizeImage(img, MINECRAFT_BLOCKS, {
    mode: 'floor',
    width: 8,
    depth: 1,
    facing: 'south',
    alphaThreshold: 128,
    dither: false,
    hollow: false,
    invertDepth: false,
  });
  assert.equal(floor.sizeX, 8);
  assert.equal(floor.sizeY, 1);
  assert.equal(floor.sizeZ, 8);
  assert.equal(floor.blockCount, 64);

  const eastWall = voxelizeImage(img, MINECRAFT_BLOCKS, {
    mode: 'wall',
    width: 8,
    depth: 2,
    facing: 'east',
    alphaThreshold: 128,
    dither: false,
    hollow: false,
    invertDepth: false,
  });
  assert.equal(eastWall.sizeX, 2);
  assert.equal(eastWall.sizeZ, 8);
});

test('hollow culling removes only fully enclosed interior blocks', () => {
  const img = makeSolidImage(6, 6, 207, 213, 214);
  const solid = voxelizeImage(img, MINECRAFT_BLOCKS, {
    mode: 'wall',
    width: 6,
    depth: 3,
    facing: 'south',
    alphaThreshold: 128,
    dither: false,
    hollow: false,
    invertDepth: false,
  });
  const hollow = voxelizeImage(img, MINECRAFT_BLOCKS, {
    mode: 'wall',
    width: 6,
    depth: 3,
    facing: 'south',
    alphaThreshold: 128,
    dither: false,
    hollow: true,
    invertDepth: false,
  });
  // Interior of 6x6x3 is 4x4x1 = 16 blocks
  assert.equal(solid.blockCount - hollow.blockCount, 16);
  assert.equal(hollow.hollowedCount, 16);
  // Exterior surface voxel count matches solid
  assert.equal(extractSurfaceVoxels(solid).length, extractSurfaceVoxels(hollow).length);
});

test('transparent pixels become air cells', () => {
  const img = makeSolidImage(4, 4, 255, 0, 0, 0);
  const grid = voxelizeImage(img, MINECRAFT_BLOCKS, {
    mode: 'wall',
    width: 4,
    depth: 1,
    facing: 'south',
    alphaThreshold: 128,
    dither: false,
    hollow: false,
    invertDepth: false,
  });
  assert.equal(grid.blockCount, 0);
  assert.equal(grid.palette.length, 0);
});

test('RLE fill compiler covers every single non-air voxel with dramatic compression', () => {
  const img = makeSolidImage(10, 4, 240, 175, 21);
  const grid = voxelizeImage(img, MINECRAFT_BLOCKS, {
    mode: 'wall',
    width: 10,
    depth: 1,
    facing: 'south',
    alphaThreshold: 128,
    dither: false,
    hollow: false,
    invertDepth: false,
  });
  const cmds = compileFillCommands(grid);
  // 4 solid rows of 10 identical blocks -> 4 /fill commands instead of 40 setblocks
  assert.equal(cmds.length, 4);
  assert.equal(cmds[0], 'fill ~0 ~0 ~0 ~9 ~0 ~0 minecraft:yellow_concrete');
});

test('Bedrock little-endian NBT .mcstructure round-trips faithfully', () => {
  const sample = SAMPLE_TEMPLATES[0].render();
  const grid = voxelizeImage(sample, MINECRAFT_BLOCKS, {
    mode: 'wall',
    width: 16,
    depth: 2,
    facing: 'south',
    alphaThreshold: 128,
    dither: false,
    hollow: false,
    invertDepth: false,
  });

  const binary = encodeMcStructure(grid);
  const decoded = decodeMcStructure(binary);

  assert.equal(decoded.formatVersion, 1);
  assert.deepEqual(decoded.size, [grid.sizeX, grid.sizeY, grid.sizeZ]);
  assert.deepEqual(decoded.origin, [0, 0, 0]);
  assert.equal(decoded.layer0.length, grid.cells.length);
  assert.equal(decoded.layer1.length, grid.cells.length);
  assert.deepEqual(
    decoded.palette.map((p) => p.name),
    grid.palette
  );

  // Verify every voxel index and secondary layer (-1)
  for (let x = 0; x < grid.sizeX; x++) {
    for (let y = 0; y < grid.sizeY; y++) {
      for (let z = 0; z < grid.sizeZ; z++) {
        const idx = gridIndex(x, y, z, grid.sizeY, grid.sizeZ);
        assert.equal(decoded.layer0[idx], grid.cells[idx]);
        assert.equal(decoded.layer1[idx], -1);
      }
    }
  }
});

test('buildMcPack generates a valid zip archive with manifest, .mcstructure, and .mcfunction files', async () => {
  const sample = SAMPLE_TEMPLATES[1].render();
  const grid = voxelizeImage(sample, MINECRAFT_BLOCKS, {
    mode: 'relief',
    width: 24,
    depth: 6,
    facing: 'south',
    alphaThreshold: 128,
    dither: true,
    hollow: true,
    invertDepth: false,
  });

  const built = await buildMcPack(grid, {
    name: 'Alpine Peak Relief',
    description: 'Mountain relief test pack',
    namespace: 'my studio',
    iconPngBytes: new Uint8Array([137, 80, 78, 71]),
  });

  assert.equal(built.filename, 'alpine_peak_relief.mcpack');
  assert.equal(built.namespace, 'my_studio');
  assert.equal(
    built.structureCommand,
    '/structure load my_studio:alpine_peak_relief ~ ~ ~'
  );
  assert.equal(built.functionCommand, '/function alpine_peak_relief');
  assert.equal(built.exceedsStructureLimit, false);

  const zip = await JSZip.loadAsync(built.bytes);
  assert.ok(zip.file('manifest.json'));
  assert.ok(zip.file('pack_icon.png'));
  assert.ok(zip.file('BUILD_INSTRUCTIONS.txt'));
  assert.ok(zip.file('structures/my_studio/alpine_peak_relief.mcstructure'));
  assert.ok(zip.file('functions/alpine_peak_relief.mcfunction'));
  assert.ok(zip.file('functions/alpine_peak_relief_clear.mcfunction'));

  const manifest = JSON.parse(await zip.file('manifest.json')!.async('string'));
  assert.equal(manifest.format_version, 2);
  assert.deepEqual(manifest.header.min_engine_version, [1, 21, 0]);
  assert.notEqual(manifest.header.uuid, manifest.modules[0].uuid);
  assert.equal(manifest.modules[0].type, 'data');

  const structBytes = await zip
    .file('structures/my_studio/alpine_peak_relief.mcstructure')!
    .async('uint8array');
  const decodedStruct = decodeMcStructure(structBytes);
  assert.equal(decodedStruct.formatVersion, 1);
  assert.deepEqual(decodedStruct.size, [grid.sizeX, grid.sizeY, grid.sizeZ]);
});

test('mcfunction generator splits builds exceeding command limit into parts', () => {
  // Construct alternating checkerboard grid to force 1 command per voxel (> 9000 commands)
  const sizeX = 100;
  const sizeY = 100;
  const sizeZ = 1;
  const cells = new Int32Array(sizeX * sizeY * sizeZ);
  for (let x = 0; x < sizeX; x++) {
    for (let y = 0; y < sizeY; y++) {
      cells[gridIndex(x, y, 0, sizeY, sizeZ)] = (x + y) % 2;
    }
  }
  const fakeGrid = {
    sizeX,
    sizeY,
    sizeZ,
    cells,
    palette: ['minecraft:white_concrete', 'minecraft:black_concrete'],
    blockCount: sizeX * sizeY,
    hollowedCount: 0,
    counts: {
      'minecraft:white_concrete': 5000,
      'minecraft:black_concrete': 5000,
    },
    blueprint: { width: sizeX, height: sizeY, cells: [] },
  };
  const fn = generateMcFunctions(fakeGrid, 'huge_check', 'Huge Check');
  assert.ok(fn.totalCommands > MAX_COMMANDS_PER_FUNCTION);
  assert.ok(fn.files.length >= 3); // master + part1 + part2
  assert.match(fn.files[0].content, /function huge_check_part1/);
  assert.match(fn.files[0].content, /function huge_check_part2/);
});

test('statue mode sculpts double-sided rounded volume with optional pedestal base', () => {
  const sample = SAMPLE_TEMPLATES[0].render(); // Castle Crest with transparent corners
  const noPedestal = voxelizeImage(sample, MINECRAFT_BLOCKS, {
    mode: 'statue',
    width: 24,
    depth: 12,
    facing: 'south',
    alphaThreshold: 128,
    dither: false,
    hollow: true,
    invertDepth: false,
    smoothHeight: true,
    addPedestal: false,
  });
  const withPedestal = voxelizeImage(sample, MINECRAFT_BLOCKS, {
    mode: 'statue',
    width: 24,
    depth: 12,
    facing: 'south',
    alphaThreshold: 128,
    dither: false,
    hollow: true,
    invertDepth: false,
    smoothHeight: true,
    addPedestal: true,
  });

  assert.equal(noPedestal.sizeX, 24);
  assert.equal(noPedestal.sizeY, 24);
  assert.equal(noPedestal.sizeZ, 12);
  assert.ok(withPedestal.sizeY > noPedestal.sizeY);
  assert.ok(withPedestal.blockCount > noPedestal.blockCount);
  assert.ok(noPedestal.blockCount > 0);
});

test('160-block megastructure auto-tiles into <=64x64 .mcstructure files with tile loader', async () => {
  const sample = SAMPLE_TEMPLATES[1].render(); // Alpine Peak
  const mega = voxelizeImage(sample, MINECRAFT_BLOCKS, {
    mode: 'terrain',
    width: 140,
    depth: 48,
    facing: 'south',
    alphaThreshold: 128,
    dither: false,
    hollow: true,
    invertDepth: false,
    smoothHeight: true,
    terrainTrimSky: false,
  });

  assert.equal(mega.sizeX, 140);
  assert.equal(mega.sizeY, 48);
  assert.equal(mega.sizeZ, 140);

  const tiles = sliceGridIntoTiles(mega, 64);
  assert.equal(tiles.length, 9); // 3x3 grid for 140x140 (64 + 64 + 12)
  for (const tile of tiles) {
    assert.ok(tile.grid.sizeX <= 64);
    assert.ok(tile.grid.sizeZ <= 64);
  }

  const pack = await buildMcPack(mega, {
    name: 'Colossal Range',
    description: 'Massive 140x140 mountain terrain',
    namespace: 'mega',
  });

  assert.equal(pack.exceedsStructureLimit, true);
  assert.equal(pack.tileCount, 9);
  assert.equal(pack.structureCommand, '/function colossal_range_tiles');

  const zip = await JSZip.loadAsync(pack.bytes);
  assert.ok(zip.file('functions/colossal_range_tiles.mcfunction'));
  assert.ok(zip.file('functions/colossal_range_preload.mcfunction'));
  assert.ok(zip.file('structures/mega/colossal_range_t0_0.mcstructure'));
  assert.ok(zip.file('structures/mega/colossal_range_t2_2.mcstructure'));

  const loaderText = await zip
    .file('functions/colossal_range_tiles.mcfunction')!
    .async('string');
  assert.match(loaderText, /structure load mega:colossal_range_t0_0 ~0 ~0 ~0 0_degrees none true true/);
  assert.match(loaderText, /structure load mega:colossal_range_t2_2 ~128 ~0 ~128 0_degrees none true true/);
  assert.match(loaderText, /tellraw @s/);

  const cornerBytes = await zip
    .file('structures/mega/colossal_range_t2_2.mcstructure')!
    .async('uint8array');
  const decodedCorner = decodeMcStructure(cornerBytes);
  assert.deepEqual(decodedCorner.size, [12, 48, 12]);
});

test('removeBorderBackground cuts out uniform backdrop while preserving interior subject', () => {
  const w = 6;
  const h = 6;
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const isCenter = x >= 2 && x <= 3 && y >= 2 && y <= 3;
      data[idx] = isCenter ? 20 : 250;
      data[idx + 1] = isCenter ? 140 : 250;
      data[idx + 2] = isCenter ? 40 : 250;
      data[idx + 3] = 255;
    }
  }
  const src: RawImageBuffer = { width: w, height: h, data };
  const cut = removeBorderBackground(src, 20);

  // Corner pixel became transparent
  assert.equal(cut.data[3], 0);
  // Original buffer is untouched
  assert.equal(src.data[3], 255);
  // Center subject stays opaque
  const centerAlpha = cut.data[(2 * w + 2) * 4 + 3];
  assert.equal(centerAlpha, 255);
});

test('applyImageAdjustments modifies brightness, contrast, and saturation without mutating source', () => {
  const src = makeSolidImage(4, 4, 100, 120, 140);
  const bright = applyImageAdjustments(src, {
    ...DEFAULT_IMAGE_ADJUSTMENTS,
    brightness: 40,
  });
  assert.ok(bright.data[0] > src.data[0]);
  assert.equal(src.data[0], 100);

  const gray = applyImageAdjustments(src, {
    ...DEFAULT_IMAGE_ADJUSTMENTS,
    saturation: -100,
  });
  assert.equal(gray.data[0], gray.data[1]);
  assert.equal(gray.data[1], gray.data[2]);
});

test('remapGridBlocks merges swapped blocks and updates counts and blueprint accurately', () => {
  const w = 4;
  const h = 4;
  const data = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const isGold = i < 8;
    data[i * 4] = isGold ? 246 : 240;
    data[i * 4 + 1] = isGold ? 208 : 175;
    data[i * 4 + 2] = isGold ? 61 : 21;
    data[i * 4 + 3] = 255;
  }
  const base = voxelizeImage({ width: w, height: h, data }, MINECRAFT_BLOCKS, {
    mode: 'wall',
    width: 4,
    depth: 1,
    facing: 'south',
    alphaThreshold: 128,
    dither: false,
    hollow: false,
    invertDepth: false,
  });
  assert.equal(base.counts['minecraft:gold_block'], 8);
  assert.equal(base.counts['minecraft:yellow_concrete'], 8);

  const swapped = remapGridBlocks(base, {
    'minecraft:gold_block': 'minecraft:yellow_concrete',
  });
  assert.equal(swapped.palette.length, 1);
  assert.equal(swapped.counts['minecraft:gold_block'], undefined);
  assert.equal(swapped.counts['minecraft:yellow_concrete'], 16);
  assert.equal(swapped.blockCount, 16);
  assert.ok(swapped.blueprint.cells.every((id) => id === 'minecraft:yellow_concrete'));
});

test('2D greedy XZ /fill compiler merges a solid floor slab into a single /fill command', () => {
  const img = makeSolidImage(8, 8, 240, 175, 21);
  const floor = voxelizeImage(img, MINECRAFT_BLOCKS, {
    mode: 'floor',
    width: 8,
    depth: 1,
    facing: 'south',
    alphaThreshold: 128,
    dither: false,
    hollow: false,
    invertDepth: false,
  });
  const cmds = compileFillCommands(floor);
  assert.equal(cmds.length, 1);
  assert.equal(cmds[0], 'fill ~0 ~0 ~0 ~7 ~0 ~7 minecraft:yellow_concrete');
});

test('survival easy filter excludes rare blocks from palette matching pool', () => {
  assert.ok(RARE_SURVIVAL_BLOCK_IDS.has('minecraft:diamond_block'));
  assert.ok(RARE_SURVIVAL_BLOCK_IDS.has('minecraft:gold_block'));
  const survivalPool = MINECRAFT_BLOCKS.filter((b) => !RARE_SURVIVAL_BLOCK_IDS.has(b.id));
  const picked = findNearestBlock(246, 208, 61, survivalPool);
  assert.notEqual(picked.id, 'minecraft:gold_block');
});

test('extended limits support 320x320x128 monumental builds and rich emissive glow blocks', () => {
  assert.equal(MAX_WIDTH_BLOCKS, 320);
  assert.equal(MAX_HEIGHT_BLOCKS, 320);
  assert.equal(MAX_DEPTH_BLOCKS, 128);
  assert.ok(EMISSIVE_BLOCK_IDS.has('minecraft:ochre_froglight'));
  assert.ok(EMISSIVE_BLOCK_IDS.has('minecraft:sea_lantern'));
  assert.ok(EMISSIVE_BLOCK_IDS.has('minecraft:shroomlight'));
  assert.ok(EMISSIVE_BLOCK_IDS.has('minecraft:glowstone'));
  assert.ok(MINECRAFT_BLOCKS.length >= 120);
});

test('computeEdgeDetailField highlights sharp edges while keeping flat regions calm', () => {
  const w = 10;
  const h = 10;
  const heights = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      heights[y * w + x] = x >= 5 ? 1 : 0;
    }
  }
  const edges = computeEdgeDetailField(heights, w, h);
  assert.ok(edges[5 * w + 5] > 0.8);
  assert.equal(edges[5 * w + 2], 0);
  assert.equal(edges[5 * w + 8], 0);
});

test('cinematic statue mode sculpts meaningful multi-plane 3D depth on full-frame scenes', () => {
  const w = 24;
  const h = 16;
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      // Dark sky top-left, blazing golden focal beam center-right, crisp foreground contrast bottom
      const beam = Math.exp(-Math.pow((x - 16) / 2.5, 2));
      const r = Math.min(255, Math.round(25 + beam * 230 + (y > 10 ? 90 : 0)));
      const g = Math.min(255, Math.round(25 + beam * 200 + (y > 10 ? 40 : 0)));
      const b = Math.min(255, Math.round(35 + beam * 120));
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = 255;
    }
  }
  const statue = voxelizeImage({ width: w, height: h, data }, MINECRAFT_BLOCKS, {
    mode: 'statue',
    width: 24,
    depth: 20,
    facing: 'south',
    alphaThreshold: 128,
    dither: false,
    hollow: false,
    invertDepth: false,
    smoothHeight: true,
    addPedestal: false,
    sculptStyle: 'cinematic',
    sculptDetail: 75,
  });

  // Measure variation in front-most Z coordinate between sky corner and bright golden beam
  const maxZAt = (x: number, y: number) => {
    for (let z = statue.sizeZ - 1; z >= 0; z--) {
      if (statue.cells[gridIndex(x, y, z, statue.sizeY, statue.sizeZ)] !== -1) return z;
    }
    return -1;
  };
  const skyZ = maxZAt(2, statue.sizeY - 2);
  const beamZ = maxZAt(16, Math.floor(statue.sizeY * 0.55));
  assert.ok(beamZ > skyZ + 3, `Expected beam (${beamZ}) to stand well forward of sky (${skyZ})`);
});

test('_clear.mcfunction tiles huge 200x40x120 volumes so every /fill stays <= 32768 blocks', () => {
  const fakeHuge = {
    sizeX: 200,
    sizeY: 40,
    sizeZ: 120,
    cells: new Int32Array(0),
    palette: [],
    blockCount: 0,
    hollowedCount: 0,
    counts: {},
    blueprint: { width: 0, height: 0, cells: [] },
  };
  const fn = generateMcFunctions(fakeHuge, 'titan_test', 'Titan Test');
  const lines = fn.clearFile.content
    .split('\n')
    .filter((l) => l.startsWith('fill ~'));
  assert.ok(lines.length >= 8);
  for (const line of lines) {
    const m = line.match(/^fill ~(\d+) ~(\d+) ~(\d+) ~(\d+) ~(\d+) ~(\d+) air$/);
    assert.ok(m, `Unexpected clear line: ${line}`);
    const vol =
      (Number(m[4]) - Number(m[1]) + 1) *
      (Number(m[5]) - Number(m[2]) + 1) *
      (Number(m[6]) - Number(m[3]) + 1);
    assert.ok(vol <= 32768, `Clear /fill exceeded Bedrock limit: ${vol}`);
  }
});

test('rgbToOkLab yields monotonic lightness and accurate perceptual block matching', () => {
  const [darkL] = rgbToOkLab(12, 12, 12);
  const [midL] = rgbToOkLab(128, 128, 128);
  const [lightL] = rgbToOkLab(248, 248, 248);
  assert.ok(darkL < midL && midL < lightL);
  assert.ok(MINECRAFT_BLOCKS.length >= 145);
});

test('applySharpen boosts high-frequency edge contrast while leaving flat areas intact', () => {
  const w = 5;
  const h = 5;
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const val = x === 2 && y === 2 ? 160 : 100;
      data[idx] = val;
      data[idx + 1] = val;
      data[idx + 2] = val;
      data[idx + 3] = 255;
    }
  }
  const sharp = applySharpen({ width: w, height: h, data }, 60);
  const center = sharp.data[(2 * w + 2) * 4];
  const corner = sharp.data[0];
  assert.ok(center > 160, `Expected sharpened center > 160, got ${center}`);
  assert.equal(corner, 100);
});

test('serpentine clamped dithering produces smooth valid blocks without overflow', () => {
  const w = 16;
  const h = 8;
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      data[idx] = Math.round((x / (w - 1)) * 255);
      data[idx + 1] = Math.round((y / (h - 1)) * 180);
      data[idx + 2] = 60;
      data[idx + 3] = 255;
    }
  }
  const out = voxelizeImage({ width: w, height: h, data }, MINECRAFT_BLOCKS, {
    mode: 'wall',
    width: 16,
    depth: 1,
    facing: 'south',
    alphaThreshold: 128,
    dither: true,
    hollow: false,
    invertDepth: false,
  });
  assert.equal(out.blockCount, 128);
  assert.ok(out.palette.length >= 6);
});

test('SPECIALTY_BLOCK_IDS marks end_rod, glass, and iron_bars for explicit mono sculpting', () => {
  assert.ok(SPECIALTY_BLOCK_IDS.has('minecraft:end_rod'));
  assert.ok(SPECIALTY_BLOCK_IDS.has('minecraft:glass'));
  assert.ok(SPECIALTY_BLOCK_IDS.has('minecraft:iron_bars'));
  const standardPool = MINECRAFT_BLOCKS.filter((b) => !SPECIALTY_BLOCK_IDS.has(b.id));
  assert.equal(standardPool.some((b) => b.id === 'minecraft:end_rod'), false);
  assert.equal(standardPool.some((b) => b.id === 'minecraft:glass'), false);
});

test('single-block End Rod mode builds 100% pure End Rod statues across all patterns', () => {
  const w = 16;
  const h = 16;
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const dist = Math.hypot(x - 7.5, y - 7.5);
      const bright = dist < 5.5 ? 245 : 22;
      data[idx] = bright;
      data[idx + 1] = bright;
      data[idx + 2] = bright;
      data[idx + 3] = 255;
    }
  }
  const src: RawImageBuffer = { width: w, height: h, data };

  for (const monoPattern of ['light_sculpt', 'outline', 'silhouette'] as const) {
    const grid = voxelizeImage(src, MINECRAFT_BLOCKS, {
      mode: 'statue',
      width: 16,
      depth: 12,
      facing: 'south',
      alphaThreshold: 128,
      dither: false,
      hollow: true,
      invertDepth: false,
      smoothHeight: true,
      addPedestal: true,
      monoBlockId: 'minecraft:end_rod',
      monoPattern,
      monoThreshold: 28,
      monoBacking: false,
    });
    assert.deepEqual(grid.palette, ['minecraft:end_rod']);
    assert.ok(grid.blockCount > 0, `Expected blocks for pattern ${monoPattern}`);
  }

  const withBacking = voxelizeImage(src, MINECRAFT_BLOCKS, {
    mode: 'statue',
    width: 16,
    depth: 12,
    facing: 'south',
    alphaThreshold: 128,
    dither: false,
    hollow: true,
    invertDepth: false,
    monoBlockId: 'minecraft:end_rod',
    monoPattern: 'light_sculpt',
    monoThreshold: 28,
    monoBacking: true,
  });
  assert.ok(withBacking.palette.includes('minecraft:end_rod'));
  assert.ok(withBacking.palette.includes('minecraft:black_concrete'));
});

test('End Rod exports upright facing_direction=1 in both .mcstructure NBT and .mcfunction commands', () => {
  const src = makeSolidImage(4, 4, 248, 248, 248);
  const grid = voxelizeImage(src, MINECRAFT_BLOCKS, {
    mode: 'wall',
    width: 4,
    depth: 1,
    facing: 'south',
    alphaThreshold: 128,
    dither: false,
    hollow: false,
    invertDepth: false,
    monoBlockId: 'minecraft:end_rod',
    monoPattern: 'silhouette',
    monoBacking: false,
  });

  const binary = encodeMcStructure(grid);
  const decoded = decodeMcStructure(binary);
  assert.equal(decoded.palette.length, 1);
  assert.equal(decoded.palette[0].name, 'minecraft:end_rod');
  assert.equal(decoded.palette[0].states.facing_direction, 1);

  const cmds = compileFillCommands(grid);
  assert.ok(cmds.length > 0);
  assert.ok(
    cmds.every((c) => c.includes('minecraft:end_rod ["facing_direction"=1]')),
    `Unexpected End Rod commands: ${cmds.join('; ')}`
  );

  // Non-silhouette wall & floor modes should produce a single crisp layer (not 16 stacked layers)
  const wallLight = voxelizeImage(src, MINECRAFT_BLOCKS, {
    mode: 'wall',
    width: 8,
    depth: 16,
    facing: 'south',
    alphaThreshold: 128,
    dither: false,
    hollow: false,
    invertDepth: false,
    monoBlockId: 'minecraft:end_rod',
    monoPattern: 'light_sculpt',
    monoThreshold: 20,
    monoBacking: false,
  });
  assert.ok(wallLight.blockCount <= 64, `Expected single-layer wall, got ${wallLight.blockCount}`);

  const floorLight = voxelizeImage(src, MINECRAFT_BLOCKS, {
    mode: 'floor',
    width: 8,
    depth: 16,
    facing: 'south',
    alphaThreshold: 128,
    dither: false,
    hollow: false,
    invertDepth: false,
    monoBlockId: 'minecraft:end_rod',
    monoPattern: 'light_sculpt',
    monoThreshold: 20,
    monoBacking: false,
  });
  assert.ok(floorLight.blockCount <= 64, `Expected single-layer floor, got ${floorLight.blockCount}`);
});

test('Bedrock 1.21 compatibility: valid block IDs, updated NBT version, vertical Y tiling, and preload bounds', async () => {
  const ids = new Set(MINECRAFT_BLOCKS.map((b) => b.id));
  // Verified Bedrock identifiers present
  for (const goodId of [
    'minecraft:nether_brick',
    'minecraft:red_nether_brick',
    'minecraft:hardened_clay',
    'minecraft:end_bricks',
    'minecraft:lit_pumpkin',
    'minecraft:brick_block',
    'minecraft:snow',
    'minecraft:end_rod',
  ]) {
    assert.ok(ids.has(goodId), `Expected Bedrock block ID ${goodId}`);
  }
  // Java-only identifiers absent
  for (const badId of [
    'minecraft:nether_bricks',
    'minecraft:red_nether_bricks',
    'minecraft:terracotta',
    'minecraft:end_stone_bricks',
    'minecraft:jack_o_lantern',
  ]) {
    assert.equal(ids.has(badId), false, `Found invalid Bedrock block ID ${badId}`);
  }

  assert.equal(BEDROCK_BLOCK_VERSION, 18153475);

  // Tall statue (>256 high) must vertically slice into Y tiles <= 256
  const sizeX = 8;
  const sizeY = 280;
  const sizeZ = 4;
  const cells = new Int32Array(sizeX * sizeY * sizeZ).fill(-1);
  cells[gridIndex(0, 10, 0, sizeY, sizeZ)] = 0;
  cells[gridIndex(0, 270, 0, sizeY, sizeZ)] = 0;
  const tallGrid = {
    sizeX,
    sizeY,
    sizeZ,
    cells,
    palette: ['minecraft:end_rod'],
    blockCount: 2,
    hollowedCount: 0,
    counts: { 'minecraft:end_rod': 2 },
    blueprint: { width: 0, height: 0, cells: [] },
  };
  const tallPack = await buildMcPack(tallGrid, {
    name: 'Sky Tower',
    description: 'Tall vertical slice test',
    namespace: 'tower',
  });
  assert.equal(tallPack.exceedsStructureLimit, true);
  assert.equal(tallPack.tileCount, 2);
  assert.equal(tallPack.preloadCommand, '/function sky_tower_preload');

  const zip = await JSZip.loadAsync(tallPack.bytes);
  const loader = await zip.file('functions/sky_tower_tiles.mcfunction')!.async('string');
  assert.match(loader, /structure load tower:sky_tower_t0_0_0 ~0 ~0 ~0 0_degrees none true true/);
  assert.match(loader, /structure load tower:sky_tower_t0_1_0 ~0 ~256 ~0 0_degrees none true true/);

  const topBytes = await zip.file('structures/tower/sky_tower_t0_1_0.mcstructure')!.async('uint8array');
  const decodedTop = decodeMcStructure(topBytes);
  assert.deepEqual(decodedTop.size, [8, 24, 4]);
  assert.equal(decodedTop.palette[0].version, BEDROCK_BLOCK_VERSION);
  assert.equal(decodedTop.palette[0].states.facing_direction, 1);

  const preload = await zip.file('functions/sky_tower_preload.mcfunction')!.async('string');
  assert.match(preload, /tickingarea add ~0 ~0 ~0 ~\d+ ~0 ~\d+ blocksmith_load true/);
  assert.ok(zip.file('functions/sky_tower_cleanup.mcfunction'));
  assert.match(loader, /tickingarea remove blocksmith_load/);
});

test('HexBase generator enforces locked specs, 4-wave ticking areas, zero hollow fills, and verified Bedrock rules', async () => {
  const {
    buildHexBasePack,
    buildQuadrantTickingAreas,
    DEFAULT_HEX_BASE_CONFIG,
    getBridgeAnchors,
    getVoidWaterfallAnchors,
    HEX_BASE_LOCKED_SPEC,
    sampleHexPerimeter,
  } = await import('./hexbase');

  // Locked dimensions
  assert.equal(HEX_BASE_LOCKED_SPEC.outerSide, 250);
  assert.equal(HEX_BASE_LOCKED_SPEC.middleSide, 200);
  assert.equal(HEX_BASE_LOCKED_SPEC.innerSide, 160);
  assert.equal(HEX_BASE_LOCKED_SPEC.outerSurfaceY, -1);
  assert.equal(HEX_BASE_LOCKED_SPEC.middleSurfaceY, 6);
  assert.equal(HEX_BASE_LOCKED_SPEC.innerSurfaceY, 13);

  // Planters (36), bridges (12), void waterfalls (12)
  assert.equal(sampleHexPerimeter(HEX_BASE_LOCKED_SPEC.planterRingSide, 36).length, 36);
  assert.equal(getBridgeAnchors().length, 12);
  assert.equal(getVoidWaterfallAnchors().length, 12);

  // 4-wave quadrant ticking areas strictly <= 4 active per wave and <= 90 chunks per area
  const areas = buildQuadrantTickingAreas();
  const perWave = [0, 0, 0, 0];
  for (const a of areas) {
    perWave[a.waveIndex]++;
    assert.ok(a.chunkCount <= 90, `Ticking area ${a.name} exceeded 90 chunks: ${a.chunkCount}`);
  }
  assert.ok(perWave.every((c) => c > 0 && c <= 4), `Unexpected wave counts: ${perWave.join(',')}`);

  // Build full .mcpack and audit EVERY generated .mcfunction file
  const pack = await buildHexBasePack(DEFAULT_HEX_BASE_CONFIG);
  assert.equal(pack.mainCommand, '/function hexbase_final');
  assert.equal(pack.structuresCoreCommand, '/function hexstructures_core');
  assert.equal(pack.structuresBaseCommand, '/function hexstructures');
  assert.equal(pack.cleanupCommand, '/function hexbase_cleanup');

  const zip = await JSZip.loadAsync(pack.bytes);
  for (const required of [
    'manifest.json',
    'functions/tick.json',
    'functions/hb_tick.mcfunction',
    'functions/hexbase_final.mcfunction',
    'functions/hexstructures_core.mcfunction',
    'functions/hexstructures.mcfunction',
    'functions/hexbase_cleanup.mcfunction',
    'functions/hb_load_nw.mcfunction',
    'functions/hb_load_ne.mcfunction',
    'functions/hb_load_sw.mcfunction',
    'functions/hb_load_se.mcfunction',
    'functions/hb_nw_floors.mcfunction',
    'functions/hb_nw_canals.mcfunction',
    'functions/hb_nw_details.mcfunction',
    'functions/hb_ne_floors.mcfunction',
    'functions/hb_ne_canals.mcfunction',
    'functions/hb_ne_details.mcfunction',
    'functions/hb_sw_floors.mcfunction',
    'functions/hb_sw_canals.mcfunction',
    'functions/hb_sw_details.mcfunction',
    'functions/hb_se_floors.mcfunction',
    'functions/hb_se_canals.mcfunction',
    'functions/hb_se_details.mcfunction',
    'functions/hb_st_nw.mcfunction',
    'functions/hb_st_ne.mcfunction',
    'functions/hb_st_sw.mcfunction',
    'functions/hb_st_se.mcfunction',
    'functions/build_forge.mcfunction',
    'functions/build_enchant.mcfunction',
    'functions/build_portal.mcfunction',
    'functions/build_storage.mcfunction',
    'functions/build_smelter.mcfunction',
    'functions/build_elytra.mcfunction',
  ]) {
    assert.ok(zip.file(required), `Missing required file: ${required}`);
  }

  // Manifest supports Bedrock 1.20.x & 1.21.x
  const manifest = JSON.parse(await zip.file('manifest.json')!.async('string'));
  assert.deepEqual(manifest.header.min_engine_version, [1, 20, 0]);

  // tick.json registers hb_tick
  const tickJson = JSON.parse(await zip.file('functions/tick.json')!.async('string'));
  assert.deepEqual(tickJson.values, ['hb_tick']);

  // NW quadrant covers x <= 12 so North Nether Portal Shrine (x=-10..10) loads in NW wave
  const nwAreas = areas.filter((a) => a.waveIndex === 0);
  const nwMaxX = Math.max(...nwAreas.map((a) => a.x2));
  assert.ok(nwMaxX >= 10, `NW wave must cover North Portal x=+10, got maxX=${nwMaxX}`);

  const coreText = await zip.file('functions/hexstructures_core.mcfunction')!.async('string');
  const coreCode = coreText
    .split('\n')
    .filter((l) => l.trim().length > 0 && !l.trim().startsWith('#'))
    .join('\n');
  assert.match(coreCode, /execute positioned ~ ~-13 ~ run function hexstructures/);
  assert.equal(/tp\s+@s/.test(coreCode), false, 'Must not use same-tick tp @s');

  const fnEntries = Object.keys(zip.files).filter((k) => k.endsWith('.mcfunction'));
  for (const path of fnEntries) {
    const content = await zip.file(path)!.async('string');
    const codeLines = content.split('\n').filter((l) => l.trim().length > 0 && !l.trim().startsWith('#'));
    for (const line of codeLines) {
      assert.equal(/\bhollow\b/.test(line), false, `Forbidden hollow fill in ${path}: ${line}`);
      assert.equal(/\bminecraft:bricks\b|\bbricks\b/.test(line) && !/stone_bricks|deepslate_bricks|blackstone_bricks/.test(line), false, `Use brick_block, not bricks in ${path}: ${line}`);
      assert.equal(/\bnether_bricks\b/.test(line), false, `Use nether_brick in ${path}: ${line}`);
      assert.equal(/\bterracotta\b/.test(line), false, `Use hardened_clay in ${path}: ${line}`);
      assert.equal(/\bjack_o_lantern\b/.test(line), false, `Use lit_pumpkin in ${path}: ${line}`);
      assert.equal(/\bend_rod\s*\[/.test(line), false, `Unsupported end_rod state in ${path}: ${line}`);
      assert.equal(/\btellraw @s\b/.test(line), false, `Use tellraw @a instead of @s in ${path}: ${line}`);
      assert.equal(/\btrident\b/i.test(line), false, `Excluded trident found in ${path}`);
      assert.equal(/\btreehouse\b/i.test(line), false, `Excluded treehouse found in ${path}`);
    }
    assert.ok(codeLines.length <= 9500, `Function ${path} too large: ${codeLines.length} lines`);
  }

  // Automatic tick-driven builder verification
  const finalTxt = await zip.file('functions/hexbase_final.mcfunction')!.async('string');
  assert.match(finalTxt, /setblock ~ ~-1 ~ gold_block/);
  assert.match(finalTxt, /summon armor_stand ~ ~ ~/);
  assert.match(finalTxt, /function hb_load_nw/);
  assert.equal(/\bfill\b/.test(finalTxt), false, 'hexbase_final must not run geometry fills on tick 1');

  const tickTxt = await zip.file('functions/hb_tick.mcfunction')!.async('string');
  assert.match(tickTxt, /scoreboard players add @e\[type=armor_stand,tag=hb_center\] hb_t 1/);
  assert.match(tickTxt, /hb_full,scores=\{hb_t=45\}.*function hb_nw_floors/);
  assert.match(tickTxt, /hb_full,scores=\{hb_t=60\}.*function hb_nw_canals/);
  assert.match(tickTxt, /hb_full,scores=\{hb_t=75\}.*function hb_nw_details/);
  assert.match(tickTxt, /hb_only,scores=\{hb_t=45\}.*function hb_st_nw/);
  assert.match(tickTxt, /run function hexbase_cleanup/);

  // Standalone build_* commands spawn immediately near the player (within 4-chunk loaded radius)
  for (const id of ['forge', 'enchant', 'portal', 'storage', 'smelter', 'elytra']) {
    const txt = await zip.file(`functions/build_${id}.mcfunction`)!.async('string');
    const lines = txt.split('\n').filter((l) => l.trim().length > 0 && !l.trim().startsWith('#'));
    for (const l of lines) {
      const m = l.match(/^(?:fill|setblock) ~(-?\d+) ~-?\d+ ~(-?\d+)(?: ~(-?\d+) ~-?\d+ ~(-?\d+))?/);
      if (m) {
        for (const coord of [m[1], m[2], m[3], m[4]]) {
          if (coord !== undefined) {
            assert.ok(Math.abs(Number(coord)) <= 48, `build_${id} out of immediate 4-chunk range: ${l}`);
          }
        }
      }
    }
  }
});

test('sceneMerger rotates grids accurately across 0/90/180/270 degrees and restores original shape on full cycle', async () => {
  const { rotateVoxelGridY } = await import('./sceneMerger');

  // Asymmetric 3x2x1 wall with red at (0,0,0), gold at (2,0,0), blue at (0,1,0)
  const sizeX = 3;
  const sizeY = 2;
  const sizeZ = 1;
  const cells = new Int32Array(sizeX * sizeY * sizeZ).fill(-1);
  cells[gridIndex(0, 0, 0, sizeY, sizeZ)] = 0;
  cells[gridIndex(2, 0, 0, sizeY, sizeZ)] = 1;
  cells[gridIndex(0, 1, 0, sizeY, sizeZ)] = 2;

  const base = {
    sizeX,
    sizeY,
    sizeZ,
    cells,
    palette: ['minecraft:red_concrete', 'minecraft:gold_block', 'minecraft:blue_concrete'],
    blockCount: 3,
    hollowedCount: 0,
    counts: {
      'minecraft:red_concrete': 1,
      'minecraft:gold_block': 1,
      'minecraft:blue_concrete': 1,
    },
    blueprint: { width: sizeX, height: sizeY, cells: [] },
  };

  const r90 = rotateVoxelGridY(base, 90);
  assert.equal(r90.sizeX, 1);
  assert.equal(r90.sizeY, 2);
  assert.equal(r90.sizeZ, 3);
  assert.equal(r90.blockCount, 3);
  assert.equal(r90.cells[gridIndex(0, 0, 0, 2, 3)], 0);
  assert.equal(r90.cells[gridIndex(0, 0, 2, 2, 3)], 1);

  const r180 = rotateVoxelGridY(r90, 90);
  const r270 = rotateVoxelGridY(r180, 90);
  const r360 = rotateVoxelGridY(r270, 90);
  assert.equal(r360.sizeX, base.sizeX);
  assert.equal(r360.sizeY, base.sizeY);
  assert.equal(r360.sizeZ, base.sizeZ);
  assert.deepEqual(Array.from(r360.cells), Array.from(base.cells));
});

test('sceneMerger merges overlapping layers with top_wins vs solid_wins, skips hidden layers, and clamps coordinates', async () => {
  const {
    buildCompiledLayer,
    clampLayerPosition,
    mergeCompiledLayers,
  } = await import('./sceneMerger');

  const clamped = clampLayerPosition(999, -12, -500);
  assert.deepEqual(clamped, { x: 160, y: 0, z: -160 });

  const redImg = makeSolidImage(4, 4, 142, 32, 32);
  const goldImg = makeSolidImage(4, 4, 246, 208, 61);

  const baseLayer = (id: string, buf: RawImageBuffer, x: number, y: number, visible = true) => ({
    id,
    name: id,
    sourceId: id,
    buffer: buf,
    previewUrl: '',
    originalWidth: buf.width,
    originalHeight: buf.height,
    isSample: true,
    visible,
    accentColor: '#E59A38',
    mode: 'wall' as const,
    width: 4,
    depth: 1,
    facing: 'south' as const,
    alphaThreshold: 128,
    dither: false,
    hollow: false,
    invertDepth: false,
    smoothHeight: true,
    addPedestal: false,
    sculptStyle: 'cinematic' as const,
    sculptDetail: 50,
    removeBg: false,
    bgTolerance: 24,
    brightness: 0,
    contrast: 0,
    saturation: 0,
    sharpen: 0,
    x,
    y,
    z: 0,
    rotationY: 0 as const,
  });

  const c1 = buildCompiledLayer(baseLayer('bottom_red', redImg, 0, 0), MINECRAFT_BLOCKS);
  const c2 = buildCompiledLayer(baseLayer('top_gold', goldImg, 2, 0), MINECRAFT_BLOCKS);
  const cHidden = buildCompiledLayer(baseLayer('hidden', goldImg, 40, 0, false), MINECRAFT_BLOCKS);

  // Overlapping 2x4 column region => 8 voxels overlap
  const topWins = mergeCompiledLayers([c1, c2, cHidden], 'top_wins');
  assert.equal(topWins.grid.sizeX, 6);
  assert.equal(topWins.grid.sizeY, 4);
  assert.equal(topWins.grid.sizeZ, 1);
  assert.equal(topWins.overlapReplacedCount, 8);
  assert.equal(topWins.grid.counts['minecraft:gold_block'], 16);
  assert.equal(topWins.grid.counts['minecraft:red_concrete'], 8);

  const solidWins = mergeCompiledLayers([c1, c2], 'solid_wins');
  assert.equal(solidWins.overlapReplacedCount, 0);
  assert.equal(solidWins.grid.counts['minecraft:red_concrete'], 16);
  assert.equal(solidWins.grid.counts['minecraft:gold_block'], 8);

  const empty = mergeCompiledLayers([cHidden], 'top_wins');
  assert.equal(empty.grid.blockCount, 0);
});

test('sceneMerger applyLayoutPreset arranges layers cleanly for all 4 presets', async () => {
  const { applyLayoutPreset } = await import('./sceneMerger');
  const img = makeSolidImage(4, 4, 240, 175, 21);

  const layers = [0, 1, 2, 3].map((idx) => ({
    id: `l${idx}`,
    name: `Layer ${idx}`,
    sourceId: `s${idx}`,
    buffer: img,
    previewUrl: '',
    originalWidth: 16,
    originalHeight: 16,
    isSample: true,
    visible: true,
    accentColor: '#E59A38',
    mode: 'wall' as const,
    width: 16,
    depth: 2,
    facing: 'south' as const,
    alphaThreshold: 128,
    dither: false,
    hollow: true,
    invertDepth: false,
    smoothHeight: true,
    addPedestal: false,
    sculptStyle: 'cinematic' as const,
    sculptDetail: 50,
    removeBg: false,
    bgTolerance: 24,
    brightness: 0,
    contrast: 0,
    saturation: 0,
    sharpen: 0,
    x: 0,
    y: 0,
    z: 0,
    rotationY: 0 as const,
  }));

  const sideBySide = applyLayoutPreset(layers, 'side_by_side');
  assert.ok(sideBySide[0].x < sideBySide[1].x && sideBySide[1].x < sideBySide[2].x);

  const stacked = applyLayoutPreset(layers, 'stacked');
  assert.ok(stacked[0].y === 0 && stacked[1].y > 0 && stacked[2].y > stacked[1].y);

  const lCorner = applyLayoutPreset(layers, 'l_corner');
  assert.equal(lCorner[0].rotationY, 0);
  assert.equal(lCorner[1].rotationY, 90);

  const courtyard = applyLayoutPreset(layers, 'courtyard');
  assert.deepEqual(
    courtyard.map((l) => l.rotationY),
    [0, 90, 180, 270]
  );
});

test('prefab library generates valid non-empty Bedrock 1.21 voxel structures and swaps themes cleanly', async () => {
  const { PREFAB_LIBRARY, MATERIAL_THEMES, generatePrefabGrid, applyMaterialTheme } = await import('./prefabs');
  const { BLOCK_BY_ID } = await import('./palette');
  assert.ok(PREFAB_LIBRARY.length >= 11);

  for (const def of PREFAB_LIBRARY) {
    const grid = generatePrefabGrid(def.id, 'default');
    assert.ok(grid.blockCount > 0, `Expected blocks for prefab ${def.id}`);
    assert.ok(grid.sizeX > 0 && grid.sizeY > 0 && grid.sizeZ > 0);
    for (const blockId of grid.palette) {
      assert.ok(
        Boolean(BLOCK_BY_ID[blockId]),
        `Unexpected block ID "${blockId}" in prefab ${def.id}`
      );
    }
  }

  const baseTower = generatePrefabGrid('watchtower', 'default');
  const themedTower = applyMaterialTheme(baseTower, 'deepslate');
  assert.equal(themedTower.blockCount, baseTower.blockCount);
  assert.notDeepEqual(themedTower.palette, baseTower.palette);
  assert.ok(MATERIAL_THEMES.length >= 7);
});

test('sceneMerger mirror, scale, snap, and stack-on-top helpers work accurately', async () => {
  const {
    flipVoxelGridX,
    scaleVoxelGrid,
    snapValue,
    computeStackOnTopY,
    buildCompiledLayer,
  } = await import('./sceneMerger');
  const { createPrefabLayer } = await import('./sceneComposer');

  // Mirror X on asymmetric 3x1x1 grid
  const cells = new Int32Array([0, -1, 1]);
  const asym = {
    sizeX: 3,
    sizeY: 1,
    sizeZ: 1,
    cells,
    palette: ['minecraft:red_concrete', 'minecraft:gold_block'],
    blockCount: 2,
    hollowedCount: 0,
    counts: { 'minecraft:red_concrete': 1, 'minecraft:gold_block': 1 },
    blueprint: { width: 3, height: 1, cells: [] },
  };
  const flipped = flipVoxelGridX(asym);
  assert.equal(flipped.cells[0], 1);
  assert.equal(flipped.cells[1], -1);
  assert.equal(flipped.cells[2], 0);

  // Uniform scaling preserves non-empty structure
  const scaled = scaleVoxelGrid(asym, 2);
  assert.equal(scaled.sizeX, 6);
  assert.equal(scaled.sizeY, 2);
  assert.equal(scaled.sizeZ, 2);
  assert.ok(scaled.blockCount > asym.blockCount);

  // Grid snapping
  assert.equal(snapValue(7.4, 1), 7);
  assert.equal(snapValue(7.4, 2), 8);
  assert.equal(snapValue(6.1, 4), 8);

  // Stack on top computes exact maxY of overlapping visible piece beneath
  const base = createPrefabLayer('hex_base', { x: 0, y: 0, z: 0, scale: 1 }, 1);
  const house = createPrefabLayer('house', { x: 0, y: 0, z: 0 }, 2);
  const compiled = [
    buildCompiledLayer(base, MINECRAFT_BLOCKS),
    buildCompiledLayer(house, MINECRAFT_BLOCKS),
  ];
  const stackedY = computeStackOnTopY(house.id, compiled);
  assert.equal(stackedY, 6);
});

test('sceneComposer creates flush hex base starters, respects locked layers, and builds all Auto Create presets', async () => {
  const {
    autoArrangeExistingLayers,
    createPrefabLayer,
    createStarterBuilderLayers,
    generateAutoPresetLayers,
    getBaseDeckY,
  } = await import('./sceneComposer');
  const { buildCompiledLayer, mergeCompiledLayers } = await import('./sceneMerger');

  // Exact deck height formula for hex_base across scales
  assert.equal(getBaseDeckY(createPrefabLayer('hex_base', { y: 0, scale: 1 }, 1)), 5);
  assert.equal(getBaseDeckY(createPrefabLayer('hex_base', { y: 0, scale: 1.5 }, 2)), 8);

  // Starter builder scene seats every non-base piece flush on the hex deck
  const starter = createStarterBuilderLayers();
  const starterBase = starter.find((l) => l.prefabId === 'hex_base')!;
  const starterDeckY = getBaseDeckY(starterBase);
  for (const l of starter) {
    if (l.id !== starterBase.id) {
      assert.equal(l.y, starterDeckY, `${l.name} should sit flush at Y=${starterDeckY}`);
    }
  }

  // autoArrangeExistingLayers keeps locked piece untouched and puts others on deck
  const lockedHouse = createPrefabLayer('house', { x: 33, y: 12, z: -21, locked: true }, 10);
  const freeTower = createPrefabLayer('watchtower', { x: 0, y: 0, z: 0, locked: false }, 11);
  const arranged = autoArrangeExistingLayers([starterBase, lockedHouse, freeTower]);
  const outLocked = arranged.find((l) => l.id === lockedHouse.id)!;
  const outFree = arranged.find((l) => l.id === freeTower.id)!;
  assert.deepEqual({ x: outLocked.x, y: outLocked.y, z: outLocked.z }, { x: 33, y: 12, z: -21 });
  assert.equal(outFree.y, starterDeckY);

  // All 3 Auto Create presets merge into valid non-empty voxel grids with zero floating gaps
  for (const presetId of ['hex_fortress', 'castle_keep', 'village_square'] as const) {
    const layers = generateAutoPresetLayers(presetId);
    assert.ok(layers.length >= 9);
    const compiled = layers.map((l) => buildCompiledLayer(l, MINECRAFT_BLOCKS));
    const merged = mergeCompiledLayers(compiled, 'top_wins');
    assert.ok(merged.grid.blockCount > 2000, `Expected rich scene for ${presetId}`);

    if (presetId === 'hex_fortress') {
      const hex = layers.find((l) => l.prefabId === 'hex_base')!;
      const expectedDeck = getBaseDeckY(hex);
      for (const child of layers) {
        if (child.id !== hex.id) {
          assert.equal(child.y, expectedDeck, `${child.name} in hex_fortress must sit flush at ${expectedDeck}`);
        }
      }
    }
  }
});

test('aiTools validates/clamps untrusted tool calls and applies multi-step edits respecting locked structures', async () => {
  const { validateAiAction, applyAiActionsToLayers } = await import('./aiTools');
  const { createStarterBuilderLayers, getBaseDeckY } = await import('./sceneComposer');

  // Rejects unknown prefabs and clamps out-of-range coordinates/scales
  assert.equal(validateAiAction('add_prefab', { prefabId: 'dragon_statue_evil' }), null);
  const clamped = validateAiAction('add_prefab', {
    prefabId: 'watchtower',
    count: 99,
    x: 9999,
    y: -15,
    rotationY: 93,
    scale: 12,
    materialTheme: 'deepslate',
  });
  assert.ok(clamped && clamped.type === 'add_prefab');
  assert.equal(clamped.count, 8);
  assert.equal(clamped.x, 160);
  assert.equal(clamped.y, 0);
  assert.equal(clamped.rotationY, 90);
  assert.equal(clamped.scale, 2);
  assert.equal(clamped.materialTheme, 'deepslate');

  // Applies multi-step actions atomically and seats new structures flush on hex deck
  const starter = createStarterBuilderLayers();
  const base = starter.find((l) => l.prefabId === 'hex_base')!;
  const lockedStarter = starter.map((l) => (l.id === base.id ? { ...l, locked: true } : l));
  const expectedDeck = getBaseDeckY(base);

  const res = applyAiActionsToLayers(lockedStarter, starter[1].id, [
    { type: 'add_prefab', prefabId: 'forge', count: 2, materialTheme: 'sandstone' },
    { type: 'apply_theme_all', materialTheme: 'prismarine' },
    { type: 'update_layer', target: 'watchtower', rotateBy: 90 },
  ]);

  assert.equal(res.nextLayers.length, starter.length + 2);
  const newForges = res.nextLayers.filter((l) => l.prefabId === 'forge');
  assert.equal(newForges.length, 2);
  assert.equal(newForges[0].y, expectedDeck);
  // Locked base stays default theme while unlocked pieces switch to prismarine
  assert.equal(res.nextLayers.find((l) => l.id === base.id)!.materialTheme, 'default');
  assert.equal(newForges[0].materialTheme, 'prismarine');
  assert.equal(res.nextLayers.find((l) => l.prefabId === 'watchtower')!.rotationY, 90);
});

test('offlineRouter handles concrete commands at high confidence and hands off creative prompts to cloud AI', async () => {
  const { routeOfflineCommand } = await import('./offlineRouter');

  const addCmd = routeOfflineCommand('Add 2 deepslate watchtowers and a fountain');
  assert.equal(addCmd.handled, true);
  assert.ok(addCmd.confidence >= 0.8);
  assert.equal(addCmd.actions.length, 2);
  assert.deepEqual(addCmd.actions[0], {
    type: 'add_prefab',
    prefabId: 'watchtower',
    count: 2,
    materialTheme: 'deepslate',
  });
  assert.deepEqual(addCmd.actions[1], {
    type: 'add_prefab',
    prefabId: 'fountain',
    count: 1,
    materialTheme: 'deepslate',
  });

  const arrangeCmd = routeOfflineCommand('Auto-arrange my pieces neatly');
  assert.equal(arrangeCmd.handled, true);
  assert.ok(arrangeCmd.confidence >= 0.85);
  assert.equal(arrangeCmd.actions[0].type, 'auto_create');

  const themeCmd = routeOfflineCommand('Make the whole base sandstone');
  assert.equal(themeCmd.handled, true);
  assert.ok(themeCmd.confidence >= 0.85);
  assert.deepEqual(themeCmd.actions[0], {
    type: 'apply_theme_all',
    materialTheme: 'sandstone',
  });

  const creativePrompt = routeOfflineCommand('Design a dark fantasy floating citadel on my hex base');
  assert.equal(creativePrompt.handled, false);
  assert.ok(creativePrompt.confidence < 0.78);

  const advicePrompt = routeOfflineCommand('How can I make this feel like a real survival base?');
  assert.equal(advicePrompt.handled, false);
  assert.ok(advicePrompt.confidence < 0.78);
});

test('styleLibrary blueprints build valid flush multi-layer scenes and inspectSceneBalance reports missing roles', async () => {
  const { CURATED_STYLES, inspectSceneBalance } = await import('./styleLibrary');
  const { applyAiActionsToLayers } = await import('./aiTools');
  const { getBaseDeckY } = await import('./sceneComposer');
  const { buildCompiledLayer, mergeCompiledLayers } = await import('./sceneMerger');

  assert.equal(CURATED_STYLES.length, 6);
  for (const style of CURATED_STYLES) {
    const res = applyAiActionsToLayers([], null, style.actions);
    assert.ok(res.nextLayers.length >= 6, `${style.id} should contain >= 6 layers`);
    assert.equal(res.nextSceneName, style.name);

    const hex = res.nextLayers.find((l) => l.prefabId === 'hex_base');
    if (hex) {
      const deckY = getBaseDeckY(hex);
      for (const child of res.nextLayers) {
        if (child.id !== hex.id) {
          assert.equal(child.y, deckY, `${style.id}: ${child.name} must sit flush on hex deck`);
        }
      }
    }

    const compiled = res.nextLayers.map((l) => buildCompiledLayer(l, MINECRAFT_BLOCKS));
    const merged = mergeCompiledLayers(compiled, 'top_wins');
    assert.ok(merged.grid.blockCount > 2000, `${style.id} should compile > 2000 blocks`);
  }

  // Missing-role check on partial scene
  const check = inspectSceneBalance({
    sceneName: 'Starter Test',
    selectedLayerId: null,
    blockCount: 1200,
    dimensions: '20×12×20',
    layers: [
      {
        id: 'h1',
        name: 'Cozy House',
        kind: 'prefab',
        prefabId: 'house',
        materialTheme: 'deepslate',
        x: 0,
        y: 0,
        z: 0,
        rotationY: 0,
        scale: 1,
        locked: false,
        visible: true,
      },
    ],
  });
  assert.ok(check.missingCoreRoles.some((r) => r.prefabId === 'forge'));
  assert.ok(check.missingCoreRoles.some((r) => r.prefabId === 'storage_vault'));
  assert.match(check.summary, /Missing survival zones/i);
  assert.match(check.summary, /accent theme/i);
});

test('trained offlineRouter supports style blueprints, colloquial synonyms, chained commands, and web-research handoff', async () => {
  const { routeOfflineCommand } = await import('./offlineRouter');
  const { applyAiActionsToLayers } = await import('./aiTools');
  const { createStarterBuilderLayers } = await import('./sceneComposer');

  // Curated style blueprint offline
  const nordic = routeOfflineCommand('Build a nordic village');
  assert.equal(nordic.handled, true);
  assert.ok(nordic.confidence >= 0.85);
  assert.equal(nordic.reason, 'style_nordic_village');

  // Colloquial synonyms ("wizard tower" -> enchant_tower, "blacksmith" -> forge)
  const slang = routeOfflineCommand('Add a wizard tower and a blacksmith');
  assert.equal(slang.handled, true);
  assert.ok(slang.actions.some((a) => a.type === 'add_prefab' && a.prefabId === 'enchant_tower'));
  assert.ok(slang.actions.some((a) => a.type === 'add_prefab' && a.prefabId === 'forge'));

  // Compound multi-clause chain
  const chain = routeOfflineCommand('Clear the scene then build a castle keep and make it deepslate');
  assert.equal(chain.handled, true);
  assert.ok(chain.confidence >= 0.85);
  assert.equal(chain.reason, 'chained_commands');
  assert.equal(chain.actions[0].type, 'clear_scene');
  assert.ok(chain.actions.some((a) => a.type === 'auto_create' && a.preset === 'castle_keep'));
  assert.ok(chain.actions.some((a) => a.type === 'apply_theme_all' && a.materialTheme === 'deepslate'));

  // Build inspection & style listing
  const styles = routeOfflineCommand('List styles');
  assert.equal(styles.handled, true);
  assert.match(styles.reply, /Dark Citadel/);
  assert.match(styles.reply, /Desert Oasis/);

  // Explicit online player-build research ALWAYS hands off to Cloud Architect in Auto mode
  const scan = routeOfflineCommand('Scan player-built survival bases online and design an inspired fortress');
  assert.equal(scan.handled, false);
  assert.ok(scan.confidence < 0.78);

  // Open-slot placement picks well-spaced coordinates away from existing starter pieces
  const starter = createStarterBuilderLayers();
  const added = applyAiActionsToLayers(starter, starter[1].id, [
    { type: 'add_prefab', prefabId: 'forge' },
  ]);
  const newForge = added.nextLayers.find((l) => l.prefabId === 'forge')!;
  for (const prev of starter) {
    if (prev.prefabId === 'hex_base') continue;
    const dist = Math.hypot(newForge.x - prev.x, newForge.z - prev.z);
    assert.ok(dist >= 10, `Expected open slot spacing >= 10 from ${prev.name}, got ${dist.toFixed(1)}`);
  }
});

test('playable survival prefabs include open doorways, functional Bedrock 1.21 interiors, and full survival_hex gear', async () => {
  const { generatePrefabGrid } = await import('./prefabs');
  const { generateAutoPresetLayers, getBaseDeckY } = await import('./sceneComposer');
  const { buildCompiledLayer, mergeCompiledLayers } = await import('./sceneMerger');
  const { summarizeSurvivalGear } = await import('./styleLibrary');
  const { routeOfflineCommand } = await import('./offlineRouter');
  const { gridIndex } = await import('./voxelizer');

  // Watchtower has open front doorway (air at x=4, y=2..3, z=7) and interior supply blocks
  const tower = generatePrefabGrid('watchtower');
  assert.equal(tower.cells[gridIndex(4, 2, 7, tower.sizeY, tower.sizeZ)], -1);
  assert.equal(tower.cells[gridIndex(4, 3, 7, tower.sizeY, tower.sizeZ)], -1);
  assert.ok((tower.counts['minecraft:crafting_table'] ?? 0) >= 1);
  assert.ok((tower.counts['minecraft:chest'] ?? 0) >= 2);

  // House has open doorway + crafting/cooking/sleeping alcove
  const house = generatePrefabGrid('house');
  assert.equal(house.cells[gridIndex(6, 1, 9, house.sizeY, house.sizeZ)], -1);
  assert.equal(house.cells[gridIndex(6, 2, 9, house.sizeY, house.sizeZ)], -1);
  assert.ok((house.counts['minecraft:crafting_table'] ?? 0) >= 1);
  assert.ok((house.counts['minecraft:furnace'] ?? 0) >= 1);
  assert.ok((house.counts['minecraft:smoker'] ?? 0) >= 1);

  // Enchant tower has level-30 enchanting table + >= 15 bookshelves + brewing + beacon
  const enchant = generatePrefabGrid('enchant_tower');
  assert.equal(enchant.counts['minecraft:enchanting_table'], 1);
  assert.ok((enchant.counts['minecraft:bookshelf'] ?? 0) >= 15);
  assert.equal(enchant.counts['minecraft:brewing_stand'], 1);
  assert.equal(enchant.counts['minecraft:beacon'], 1);

  // Portal shrine has hollow open frame ready to light with flint & steel
  const portal = generatePrefabGrid('portal_shrine');
  assert.equal(portal.cells[gridIndex(5, 5, 3, portal.sizeY, portal.sizeZ)], -1);
  assert.ok((portal.counts['minecraft:obsidian'] ?? 0) >= 14);
  assert.equal(portal.counts['minecraft:ender_chest'], 1);

  // Storage vault has open 3x3 entrance + >= 24 chest/barrel blocks
  const vault = generatePrefabGrid('storage_vault');
  assert.equal(vault.cells[gridIndex(6, 1, 9, vault.sizeY, vault.sizeZ)], -1);
  assert.ok((vault.counts['minecraft:chest'] ?? 0) + (vault.counts['minecraft:barrel'] ?? 0) >= 24);

  // Hex base uses real water canal + survival crates + lanterns
  const hex = generatePrefabGrid('hex_base');
  assert.ok((hex.counts['minecraft:water'] ?? 0) > 20);
  assert.ok((hex.counts['minecraft:lantern'] ?? 0) > 8);

  // Playable survival_hex preset sits flush on hex deck and packs complete survival gear
  const survivalLayers = generateAutoPresetLayers('survival_hex');
  const hexLayer = survivalLayers.find((l) => l.prefabId === 'hex_base')!;
  const deckY = getBaseDeckY(hexLayer);
  for (const child of survivalLayers) {
    if (child.id !== hexLayer.id) {
      assert.equal(child.y, deckY, `${child.name} must sit flush on deck`);
    }
  }
  const compiled = survivalLayers.map((l) => buildCompiledLayer(l, MINECRAFT_BLOCKS));
  const merged = mergeCompiledLayers(compiled, 'top_wins');
  const gear = summarizeSurvivalGear(merged.grid.counts);
  assert.ok(gear.storageContainers >= 28);
  assert.ok(gear.craftingTables >= 5);
  assert.ok(gear.furnaces >= 6);
  assert.equal(gear.enchantingTables, 1);
  assert.ok(gear.bookshelves >= 15);
  assert.ok(gear.anvilsAndSmithing >= 4);
  assert.ok(gear.totalFunctional >= 60);

  // Offline AI triggers survival_hex cleanly
  const cmd = routeOfflineCommand('Build a playable survival hex base');
  assert.equal(cmd.handled, true);
  assert.equal(cmd.reason, 'preset_survival_hex');
  assert.deepEqual(cmd.actions[0], { type: 'auto_create', preset: 'survival_hex' });
});

test('detectDeviceTier maps 500 MB to 8 GB devices across all 4 UI grades with clean fallbacks', async () => {
  const { detectDeviceTier, DEVICE_TIER_ORDER, DEVICE_TIER_PROFILES, isDeviceTierMode } = await import(
    '../ui/deviceTheme'
  );

  // Explicit RAM-based deviceMemory checks
  assert.equal(detectDeviceTier({ deviceMemoryGb: 0.5, coarsePointer: true }), 'blueprint');
  assert.equal(detectDeviceTier({ deviceMemoryGb: 1, coarsePointer: true }), 'blueprint');
  assert.equal(detectDeviceTier({ deviceMemoryGb: 2, coarsePointer: true }), 'command');
  assert.equal(detectDeviceTier({ deviceMemoryGb: 4, coarsePointer: false }), 'workshop');
  assert.equal(detectDeviceTier({ deviceMemoryGb: 8, coarsePointer: false }), 'glass');
  assert.equal(
    detectDeviceTier({ deviceMemoryGb: 8, coarsePointer: false, prefersReducedMotion: true }),
    'workshop'
  );

  // CPU/viewport fallback when deviceMemory is unavailable (Safari / Firefox)
  assert.equal(detectDeviceTier({ hardwareConcurrency: 2, coarsePointer: true }), 'blueprint');
  assert.equal(detectDeviceTier({ hardwareConcurrency: 4, coarsePointer: true }), 'command');
  assert.equal(detectDeviceTier({ hardwareConcurrency: 4, coarsePointer: false }), 'workshop');
  assert.equal(detectDeviceTier({ hardwareConcurrency: 8, coarsePointer: false }), 'glass');

  // Monotonic GPU scaling guarantees: Blueprint lightest -> Glass heaviest
  assert.equal(DEVICE_TIER_PROFILES.blueprint.maxPixelRatio, 1);
  assert.equal(DEVICE_TIER_PROFILES.blueprint.enableShadows, false);
  assert.equal(DEVICE_TIER_PROFILES.blueprint.effects, 'none');
  assert.equal(DEVICE_TIER_PROFILES.blueprint.colorScheme, 'light');

  assert.equal(DEVICE_TIER_PROFILES.command.enableShadows, false);
  assert.equal(DEVICE_TIER_PROFILES.glass.maxPixelRatio, 2);
  assert.equal(DEVICE_TIER_PROFILES.glass.enableShadows, true);
  assert.equal(DEVICE_TIER_PROFILES.glass.effects, 'glass');

  assert.equal(DEVICE_TIER_ORDER.length, 4);
  assert.equal(isDeviceTierMode('auto'), true);
  assert.equal(isDeviceTierMode('blueprint'), true);
  assert.equal(isDeviceTierMode('invalid'), false);
});

test('admin layer rules match prefabs.ts verbatim and protect adminOnly layers from non-admin edits', async () => {
  const {
    ALLOWED_MATERIAL_THEMES,
    ALLOWED_PREFAB_IDS,
    canEditLayer,
    sanitizeAdminLayerPayload,
  } = await import('./adminLayerRules');
  const { MATERIAL_THEMES, PREFAB_LIBRARY } = await import('./prefabs');
  const { createPrefabLayer } = await import('./sceneComposer');
  const { applyAiActionsToLayers } = await import('./aiTools');

  // Ensure Firestore allowlist parity with prefabs.ts
  assert.deepEqual(
    [...ALLOWED_PREFAB_IDS].sort(),
    PREFAB_LIBRARY.map((p) => p.id).sort()
  );
  assert.deepEqual(
    [...ALLOWED_MATERIAL_THEMES].sort(),
    MATERIAL_THEMES.map((t) => t.id).sort()
  );

  // Pure permission matrix
  assert.equal(canEditLayer(null, true), false);
  assert.equal(canEditLayer({ adminOnly: false }, false), true);
  assert.equal(canEditLayer({ adminOnly: true }, false), false);
  assert.equal(canEditLayer({ adminOnly: true }, true), true);

  // Payload sanitization & bounds clamping
  const clean = sanitizeAdminLayerPayload({
    name: '   '.repeat(3),
    prefabId: 'invalid_prefab' as never,
    materialTheme: 'bogus_theme' as never,
    accentColor: 'red',
    x: 999,
    y: -15,
    z: -500,
    rotationY: 45 as never,
    scale: 9,
    visible: true,
  });
  assert.equal(clean.name, 'Admin Layer');
  assert.equal(clean.prefabId, 'watchtower');
  assert.equal(clean.materialTheme, 'default');
  assert.equal(clean.accentColor, '#E59A38');
  assert.equal(clean.x, 160);
  assert.equal(clean.y, 0);
  assert.equal(clean.z, -160);
  assert.equal(clean.rotationY, 0);
  assert.equal(clean.scale, 2.0);
  assert.equal(clean.visible, true);

  // Non-admin AI actions cannot move, retheme, delete, clear, or preserve-lose adminOnly layers
  const adminTower = createPrefabLayer(
    'watchtower',
    { id: 'adm_1', name: 'Admin Spire', x: 10, y: 5, z: -8, adminOnly: true, locked: false },
    1
  );
  const userHouse = createPrefabLayer(
    'house',
    { id: 'usr_1', name: 'User Cabin', x: 0, y: 5, z: 0, adminOnly: false, locked: false },
    2
  );

  const nonAdminRes = applyAiActionsToLayers(
    [adminTower, userHouse],
    adminTower.id,
    [
      { type: 'update_layer', target: adminTower.id, x: 50, materialTheme: 'nether' },
      { type: 'apply_theme_all', materialTheme: 'deepslate' },
      { type: 'remove_layer', target: adminTower.id },
      { type: 'duplicate_layer', target: adminTower.id, dx: 6, dz: 6 },
      { type: 'clear_scene' },
    ],
    [],
    false
  );
  assert.equal(nonAdminRes.nextLayers.length, 1);
  assert.equal(nonAdminRes.nextLayers[0].id, 'adm_1');
  assert.equal(nonAdminRes.nextLayers[0].x, 10);
  assert.equal(nonAdminRes.nextLayers[0].materialTheme, 'default');

  // Duplicating an adminOnly layer as non-admin yields a normal unlocked user copy
  const dupOnly = applyAiActionsToLayers(
    [adminTower],
    adminTower.id,
    [{ type: 'duplicate_layer', target: adminTower.id, dx: 4, dz: 4 }],
    [],
    false
  );
  assert.equal(dupOnly.nextLayers.length, 2);
  assert.equal(dupOnly.nextLayers[1].adminOnly, false);
  assert.equal(dupOnly.nextLayers[1].cloudLayerId, undefined);

  // Admin AI actions CAN edit and remove adminOnly layers
  const adminRes = applyAiActionsToLayers(
    [adminTower],
    adminTower.id,
    [{ type: 'update_layer', target: adminTower.id, x: 42, materialTheme: 'nether' }],
    [],
    true
  );
  assert.equal(adminRes.nextLayers[0].x, 42);
  assert.equal(adminRes.nextLayers[0].materialTheme, 'nether');
});

test('SiteDesignConfig and UiDesignLayer sanitizers enforce strict bounds, safe defaults, and CSS token mapping', async () => {
  const {
    computeDesignCssVars,
    configsEqual,
    DEFAULT_SITE_DESIGN,
    ensureAtLeastOneVisibleTab,
    isCustomColorConfig,
    sanitizeSiteDesignConfig,
    sanitizeUiDesignLayer,
    sortUiDesignLayers,
  } = await import('../ui/designConfig');

  assert.deepEqual(ensureAtLeastOneVisibleTab([]), ['studio']);
  assert.deepEqual(ensureAtLeastOneVisibleTab(['bogus' as never]), ['studio']);
  assert.deepEqual(ensureAtLeastOneVisibleTab(['guide', 'studio', 'studio']), ['studio', 'guide']);

  const dirty = sanitizeSiteDesignConfig({
    useCustomColors: true,
    accentHex: 'javascript:alert(1)' as never,
    bgHex: '#123abc',
    radiusPx: 99,
    fontScale: 2.5,
    visibleTabs: [],
    brandSubtitle: '  Pro\u0000Build  ' + 'x'.repeat(50),
    announcementText: 'Hello\nWorld',
  });
  assert.equal(dirty.accentHex, DEFAULT_SITE_DESIGN.accentHex);
  assert.equal(dirty.bgHex, '#123ABC');
  assert.equal(dirty.radiusPx, 20);
  assert.equal(dirty.fontScale, 1.2);
  assert.deepEqual(dirty.visibleTabs, ['studio']);
  assert.equal(dirty.brandSubtitle.length, 32);
  assert.equal(dirty.brandSubtitle.includes('\u0000'), false);
  assert.equal(isCustomColorConfig(dirty), true);
  assert.equal(isCustomColorConfig(DEFAULT_SITE_DESIGN), false);
  assert.equal(configsEqual(DEFAULT_SITE_DESIGN, sanitizeSiteDesignConfig({})), true);

  const vars = computeDesignCssVars(dirty);
  assert.equal(vars['--bs-bg'], '#123ABC');
  assert.equal(vars['--bs-radius'], '20px');
  assert.equal(vars['--bs-font-scale'], '1.2');

  const badLayer = sanitizeUiDesignLayer({
    title: '   ',
    body: 'a'.repeat(250),
    slot: 'injected_slot' as never,
    ctaTab: 'evil_tab' as never,
    bgHex: 'red',
    order: -10,
  });
  assert.equal(badLayer.title, 'Untitled Layer');
  assert.equal(badLayer.body.length, 180);
  assert.equal(badLayer.slot, 'top_banner');
  assert.equal(badLayer.ctaTab, 'none');
  assert.equal(badLayer.order, 0);
  assert.match(badLayer.bgHex, /^#[0-9A-F]{6}$/);

  const sorted = sortUiDesignLayers([
    { ...badLayer, id: 'b', createdBy: 'u', createdAtMs: 10, updatedAtMs: 10, order: 5 },
    { ...badLayer, id: 'a', createdBy: 'u', createdAtMs: 20, updatedAtMs: 20, order: 1 },
    { ...badLayer, id: 'c', createdBy: 'u', createdAtMs: 5, updatedAtMs: 5, order: 1 },
  ]);
  assert.deepEqual(sorted.map((x) => x.id), ['c', 'a', 'b']);
});

test('hexCitadels builds all 6 concepts with 5 slices, valid Bedrock IDs, bounded params, splicer swaps, and simulation stats', async () => {
  const {
    buildHexCitadel,
    CITADEL_SPECS,
    clampCitadelParams,
    SPLICER_THEMES,
  } = await import('./hexCitadels');
  const { BLOCK_BY_ID } = await import('./palette');

  assert.equal(CITADEL_SPECS.length, 6);
  assert.equal(SPLICER_THEMES.length, 6);

  const clamped = clampCitadelParams({ ringScale: 9, towerHeight: 0.1, density: 'bogus' as never });
  assert.equal(clamped.ringScale, 1.25);
  assert.equal(clamped.towerHeight, 0.75);
  assert.equal(clamped.density, 'standard');

  for (const spec of CITADEL_SPECS) {
    const built = buildHexCitadel(spec.id, 'native');
    assert.ok(built.voxels.length > 500, `${spec.id} expected >500 voxels, got ${built.voxels.length}`);
    assert.equal(built.grid.blockCount, built.voxels.length);
    assert.equal(built.slices.length, 5);
    for (const s of built.slices) {
      assert.ok(s.blockCount > 0, `${spec.id} slice ${s.slice} should not be empty`);
    }
    for (const blockId of built.grid.palette) {
      assert.ok(Boolean(BLOCK_BY_ID[blockId]), `${spec.id} uses unknown Bedrock block ID: ${blockId}`);
    }
    assert.ok(built.simulation.lightCoveragePct >= 0 && built.simulation.lightCoveragePct <= 100);
    assert.ok(built.simulation.defenseRatingPct >= 0 && built.simulation.defenseRatingPct <= 100);
    assert.ok(built.simulation.emissiveCount > 0, `${spec.id} should contain emissive light sources`);
  }

  // Material Splicer swaps wall palette cleanly
  const spliced = buildHexCitadel('clockwork', 'nether_blackstone', { density: 'fortified' });
  assert.ok(
    spliced.grid.palette.includes('minecraft:polished_blackstone'),
    'Expected nether_blackstone splicer to apply polished_blackstone'
  );
});

test('paintings catalog has 26 non-overlapping verified kz.png slots, accurate fit math, and valid Bedrock resource .mcpack output', async () => {
  const {
    buildPaintingManifest,
    buildPaintingsMcPack,
    computeFitRect,
    filterPaintingSlots,
    PAINTING_SLOTS,
    validatePaintingAtlasNoOverlaps,
  } = await import('./paintings');

  assert.equal(PAINTING_SLOTS.length, 26);
  assert.equal(validatePaintingAtlasNoOverlaps(PAINTING_SLOTS), true);
  assert.equal(filterPaintingSlots('4x3').length, 2);
  assert.equal(filterPaintingSlots('4x4').length, 3);
  assert.equal(filterPaintingSlots('1x1').length, 7);

  // Crop-cover wide image (200x100) into square target (64x64)
  const cover = computeFitRect(200, 100, 64, 64, 'cover');
  assert.equal(cover.sx, 50);
  assert.equal(cover.sw, 100);
  assert.equal(cover.dw, 64);
  assert.equal(cover.dh, 64);

  // Contain wide image (200x100) inside square target (64x64)
  const contain = computeFitRect(200, 100, 64, 64, 'contain');
  assert.equal(contain.dw, 64);
  assert.equal(contain.dh, 32);
  assert.equal(contain.dy, 16);

  // Valid Bedrock resource pack manifest & .mcpack archive
  const manifest = buildPaintingManifest({
    name: 'My Photos',
    resolution: 4,
    assignedCount: 3,
  });
  assert.equal(manifest.format_version, 2);
  assert.equal(manifest.modules[0].type, 'resources');
  assert.deepEqual(manifest.header.min_engine_version, [1, 20, 0]);

  const fakePng = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const pack = await buildPaintingsMcPack(fakePng, {
    name: 'My Photos',
    resolution: 4,
    assignedCount: 3,
  });
  assert.equal(pack.filename, 'my_photos_paintings.mcpack');
  assert.equal(pack.atlasSize, 1024);

  const zip = await JSZip.loadAsync(pack.bytes);
  assert.ok(zip.file('manifest.json'));
  assert.ok(zip.file('textures/painting/kz.png'));
  assert.ok(zip.file('README.txt'));
  const packedManifest = JSON.parse(await zip.file('manifest.json')!.async('string'));
  assert.equal(packedManifest.modules[0].type, 'resources');
});

test('Standalone custom painting .mcaddon creates 1 item + 1 outward-facing wall entity without split blocks or replacing kz.png', async () => {
  const {
    assignUniquePaintingSlugs,
    buildCustomPaintingMcAddon,
    buildStandalonePaintingGeometry,
    computePaintingWallPlacement,
    WALL_SURFACE_CLEARANCE,
  } = await import('./paintingAddon');

  // 1) Verify geometry front face points OUT (-Z) with back flush at z=0 and zero art bleed on edges
  const geo4x4 = buildStandalonePaintingGeometry(4, 4);
  assert.equal(geo4x4.format_version, '1.12.0');
  const desc = geo4x4['minecraft:geometry'][0].description;
  assert.equal(desc.texture_width, 64);
  assert.equal(desc.texture_height, 80); // 64 art + 16 backing strip
  const cube = geo4x4['minecraft:geometry'][0].bones[0].cubes[0];
  assert.deepEqual(cube.origin, [-32, 0, -1]);
  assert.deepEqual(cube.size, [64, 64, 1]);
  assert.deepEqual(cube.uv.north, { uv: [0, 0], uv_size: [64, 64] });
  assert.equal(cube.uv.south.uv[1], 66); // backing strip, never artwork
  assert.equal(cube.uv.east.uv[1], 66);

  // 2) Verify Bedrock yaw convention: local front (-Z) maps to world (-sin(yaw), 0, cos(yaw))
  const cases = [
    { face: 'South' as const, block: { x: 10, y: 155, z: 20 }, expectedYaw: 0, normal: [0, 0, 1] },
    { face: 'West' as const, block: { x: 10, y: 155, z: 20 }, expectedYaw: 90, normal: [-1, 0, 0] },
    { face: 'North' as const, block: { x: 10, y: 155, z: 20 }, expectedYaw: 180, normal: [0, 0, -1] },
    { face: 'East' as const, block: { x: 1160, y: 155, z: 2890 }, expectedYaw: -90, normal: [1, 0, 0] },
  ];
  for (const c of cases) {
    const p = computePaintingWallPlacement(c.block, c.face, 4, 4);
    assert.equal(p.yaw, c.expectedYaw, `Face ${c.face} yaw mismatch`);
    const rad = (p.yaw * Math.PI) / 180;
    const fwdX = -Math.sin(rad);
    const fwdZ = Math.cos(rad);
    const dot = fwdX * c.normal[0] + fwdZ * c.normal[2];
    assert.ok(Math.abs(dot - 1) < 1e-6, `Face ${c.face} front must point strictly outward toward player (dot=${dot})`);
    if (c.face === 'East') {
      assert.ok(Math.abs(p.location.x - (c.block.x + 1 + WALL_SURFACE_CLEARANCE)) < 1e-6);
    }
    if (c.face === 'West') {
      assert.ok(Math.abs(p.location.x - (c.block.x - WALL_SURFACE_CLEARANCE)) < 1e-6);
    }
    if (c.face === 'South') {
      assert.ok(Math.abs(p.location.z - (c.block.z + 1 + WALL_SURFACE_CLEARANCE)) < 1e-6);
    }
    if (c.face === 'North') {
      assert.ok(Math.abs(p.location.z - (c.block.z - WALL_SURFACE_CLEARANCE)) < 1e-6);
    }
  }

  const fakePng = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const entries = [
    {
      id: 'p1',
      name: 'Sunset Crest',
      blocksW: 1,
      blocksH: 1,
      imageUrl: 'data:image/png;base64,iVBORw0KGgo=',
      imageLabel: 'Sunset Crest',
      fit: 'cover' as const,
      style: 'hd' as const,
      frame: 'wood' as const,
      matteColor: '#1A1614',
    },
    {
      id: 'p2',
      name: 'Sunset Crest', // intentional duplicate name tests slug dedupe
      blocksW: 4,
      blocksH: 4,
      imageUrl: 'data:image/png;base64,iVBORw0KGgo=',
      imageLabel: 'Sunset Crest',
      fit: 'cover' as const,
      style: 'pixel' as const,
      frame: 'obsidian' as const,
      matteColor: '#1A1614',
    },
  ];

  const slugMap = assignUniquePaintingSlugs(entries);
  assert.equal(slugMap.get('p1'), 'sunset_crest');
  assert.equal(slugMap.get('p2'), 'sunset_crest_2');

  const addon = await buildCustomPaintingMcAddon({
    packName: 'My Gallery',
    resolution: 4,
    entries,
    assets: [
      { entryId: 'p1', textureBytes: fakePng, iconBytes: fakePng },
      { entryId: 'p2', textureBytes: fakePng, iconBytes: fakePng },
    ],
    iconBytes: fakePng,
    compat: 'bedrock121',
  });

  assert.equal(addon.filename, 'my_gallery_addon.mcaddon');
  assert.equal(addon.paintingCount, 2);
  assert.equal(addon.tilePx, 64);
  assert.equal(addon.blob.type, 'application/octet-stream');
  assert.equal(addon.commands[1].giveCommand, '/give @s blocksmith:sunset_crest_2');

  const zip = await JSZip.loadAsync(addon.bytes);
  const paths = Object.keys(zip.files);

  // MUST NOT split into block tiles or touch vanilla kz.png!
  assert.equal(paths.some((p) => p.startsWith('behavior_pack/blocks/')), false);
  assert.equal(zip.file('resource_pack/textures/painting/kz.png'), null);
  assert.equal(zip.file('textures/painting/kz.png'), null);

  // Every JSON file inside the .mcaddon must parse cleanly
  for (const path of paths) {
    if (path.endsWith('.json')) {
      const raw = await zip.file(path)!.async('string');
      JSON.parse(raw);
    }
  }

  // Linked BP + RP manifests with stable non-beta @minecraft/server
  const bpManifest = JSON.parse(await zip.file('behavior_pack/manifest.json')!.async('string'));
  const rpManifest = JSON.parse(await zip.file('resource_pack/manifest.json')!.async('string'));
  assert.equal(bpManifest.modules[0].type, 'data');
  assert.equal(bpManifest.modules[1].type, 'script');
  assert.equal(bpManifest.modules[1].entry, 'scripts/main.js');
  assert.equal(rpManifest.modules[0].type, 'resources');
  assert.equal(bpManifest.dependencies[0].uuid, rpManifest.header.uuid);
  assert.equal(bpManifest.dependencies[1].module_name, '@minecraft/server');
  assert.equal(bpManifest.dependencies[1].version, '1.11.0');
  assert.equal(/-beta/.test(bpManifest.dependencies[1].version), false);

  // Single 4x4 item, single 4x4 entity, anti-suffocation, and single-item loot table
  const itemJson = JSON.parse(
    await zip.file('behavior_pack/items/sunset_crest_2.json')!.async('string')
  );
  assert.equal(itemJson['minecraft:item'].description.identifier, 'blocksmith:sunset_crest_2');
  assert.equal(itemJson['minecraft:item'].components['minecraft:icon'], 'blocksmith_item_sunset_crest_2');

  const entityJson = JSON.parse(
    await zip.file('behavior_pack/entities/sunset_crest_2.json')!.async('string')
  );
  const comps = entityJson['minecraft:entity'].components;
  assert.equal(comps['minecraft:physics'].has_gravity, false);
  assert.equal(comps['minecraft:physics'].has_collision, false);
  assert.equal(comps['minecraft:pushable'].is_pushable, false);
  assert.equal(comps['minecraft:health'].value, 1);
  assert.ok(
    comps['minecraft:damage_sensor'].triggers.some(
      (t: { cause: string; deals_damage: boolean }) => t.cause === 'suffocation' && t.deals_damage === false
    )
  );

  const lootJson = JSON.parse(
    await zip.file('behavior_pack/loot_tables/entities/sunset_crest_2.json')!.async('string')
  );
  assert.equal(lootJson.pools[0].entries[0].name, 'blocksmith:sunset_crest_2');

  const clientEntity = JSON.parse(
    await zip.file('resource_pack/entity/sunset_crest_2.entity.json')!.async('string')
  );
  assert.equal(
    clientEntity['minecraft:client_entity'].description.geometry.default,
    'geometry.blocksmith_painting_4x4'
  );

  const itemTex = JSON.parse(
    await zip.file('resource_pack/textures/item_texture.json')!.async('string')
  );
  assert.ok(itemTex.texture_data.blocksmith_item_sunset_crest);
  assert.ok(itemTex.texture_data.blocksmith_item_sunset_crest_2);

  const scriptTxt = await zip.file('behavior_pack/scripts/main.js')!.async('string');
  assert.match(scriptTxt, /world\.beforeEvents\.playerInteractWithBlock/);
  assert.match(scriptTxt, /world\.afterEvents\.entityHitEntity/);
  assert.match(scriptTxt, /entity\.setRotation\(\{ x: 0, y: placement\.yaw \}\)/);
  assert.match(scriptTxt, /blocksmith:sunset_crest_2/);

  const lang = await zip.file('resource_pack/texts/en_US.lang')!.async('string');
  assert.match(lang, /item\.blocksmith:sunset_crest\.name=Sunset Crest/);
  assert.match(lang, /entity\.blocksmith:painting_sunset_crest_2\.name=Sunset Crest/);
});

test('Universal Minecraft + Crafting & Building profile emits 1.20.0 manifests, 17959425 NBT blocks, and stable standalone painting manifests', async () => {
  const { COMPAT_BLOCK_VERSION_UNIVERSAL, getCompatProfile } = await import('./compat');
  const { buildCustomPaintingMcAddon, buildPaintingItemJson } = await import('./paintingAddon');

  const profile = getCompatProfile('universal');
  assert.deepEqual(profile.minEngineVersion, [1, 20, 0]);
  assert.equal(profile.structureBlockVersion, COMPAT_BLOCK_VERSION_UNIVERSAL);

  // 1) Structure .mcpack in universal mode
  const sizeX = 2;
  const sizeY = 2;
  const sizeZ = 1;
  const cells = new Int32Array(sizeX * sizeY * sizeZ).fill(0);
  const grid = {
    sizeX,
    sizeY,
    sizeZ,
    cells,
    palette: ['minecraft:stone'],
    blockCount: 4,
    hollowedCount: 0,
    counts: { 'minecraft:stone': 4 },
    blueprint: { width: 0, height: 0, cells: [] },
  };

  const universalPack = await buildMcPack(grid, {
    name: 'CB House',
    description: 'Cross-game test',
    namespace: 'cb',
    compat: 'universal',
  });
  assert.equal(universalPack.compat, 'universal');
  const uManifest = universalPack.manifest as { header: { min_engine_version: number[] } };
  assert.deepEqual(uManifest.header.min_engine_version, [1, 20, 0]);

  const decoded = decodeMcStructure(universalPack.mcstructureBytes);
  assert.equal(decoded.palette[0].version, COMPAT_BLOCK_VERSION_UNIVERSAL);

  const packZip = await JSZip.loadAsync(universalPack.bytes);
  const instructions = await packZip.file('BUILD_INSTRUCTIONS.txt')!.async('string');
  assert.match(instructions, /Crafting and Building/i);
  assert.match(instructions, /\/function cb_house/);

  // 2) Painting .mcaddon in universal mode uses 1.20.80 items + stable @minecraft/server 1.10.0
  const itemJson = buildPaintingItemJson('blocksmith:test', 'Test', 'k', 'universal');
  assert.equal(itemJson.format_version, '1.20.80');

  const fakePng = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const addon = await buildCustomPaintingMcAddon({
    packName: 'CB Gallery',
    resolution: 2,
    compat: 'universal',
    entries: [
      {
        id: 'a1',
        name: 'My Wall Art',
        blocksW: 2,
        blocksH: 2,
        imageUrl: 'data:image/png;base64,iVBORw0KGgo=',
        imageLabel: 'My Wall Art',
        fit: 'cover',
        style: 'hd',
        frame: 'wood',
        matteColor: '#1A1614',
      },
    ],
    assets: [{ entryId: 'a1', textureBytes: fakePng, iconBytes: fakePng }],
  });
  assert.equal(addon.compat, 'universal');
  const addonZip = await JSZip.loadAsync(addon.bytes);
  const bpM = JSON.parse(await addonZip.file('behavior_pack/manifest.json')!.async('string'));
  const rpM = JSON.parse(await addonZip.file('resource_pack/manifest.json')!.async('string'));
  assert.deepEqual(bpM.header.min_engine_version, [1, 20, 0]);
  assert.deepEqual(rpM.header.min_engine_version, [1, 20, 0]);
  assert.equal(bpM.dependencies[1].version, '1.10.0');
  const readme = await addonZip.file('README.txt')!.async('string');
  assert.match(readme, /Crafting and Building/i);
});

test('bugfix regressions: octet-stream MIME, missing painting asset rejection, and Classic 26 compat versioning', async () => {
  const { buildPaintingsMcPack } = await import('./paintings');
  const { buildHexBasePack, DEFAULT_HEX_BASE_CONFIG } = await import('./hexbase');
  const { buildCustomPaintingMcAddon } = await import('./paintingAddon');

  // 1) Structure .mcpack uses application/octet-stream so Android keeps .mcpack extension
  const smallGrid = {
    sizeX: 1,
    sizeY: 1,
    sizeZ: 1,
    cells: new Int32Array([0]),
    palette: ['minecraft:stone'],
    blockCount: 1,
    hollowedCount: 0,
    counts: { 'minecraft:stone': 1 },
    blueprint: { width: 0, height: 0, cells: [] },
  };
  const spack = await buildMcPack(smallGrid, {
    name: 'Mime Test',
    description: 'MIME check',
    namespace: 'bs',
    compat: 'universal',
  });
  assert.equal(spack.blob.type, 'application/octet-stream');

  // 2) HexBase .mcpack uses application/octet-stream
  const hpack = await buildHexBasePack(DEFAULT_HEX_BASE_CONFIG);
  assert.equal(hpack.blob.type, 'application/octet-stream');

  // 3) Classic 26 painting pack respects compat min_engine_version
  const fakePng = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const r121 = await buildPaintingsMcPack(fakePng, {
    name: 'Classic 121',
    resolution: 1,
    assignedCount: 1,
    compat: 'bedrock121',
  });
  assert.equal(r121.blob.type, 'application/octet-stream');
  const z121 = await JSZip.loadAsync(r121.bytes);
  const m121 = JSON.parse(await z121.file('manifest.json')!.async('string'));
  assert.deepEqual(m121.header.min_engine_version, [1, 21, 0]);

  const rUni = await buildPaintingsMcPack(fakePng, {
    name: 'Classic Uni',
    resolution: 1,
    assignedCount: 1,
  });
  const zUni = await JSZip.loadAsync(rUni.bytes);
  const mUni = JSON.parse(await zUni.file('manifest.json')!.async('string'));
  assert.deepEqual(mUni.header.min_engine_version, [1, 20, 0]);

  // 4) Standalone painting add-on throws if a required texture or icon asset is missing
  await assert.rejects(
    () =>
      buildCustomPaintingMcAddon({
        packName: 'Missing Asset Test',
        resolution: 1,
        entries: [
          {
            id: 'mt1',
            name: 'Castle Crest',
            blocksW: 4,
            blocksH: 4,
            imageUrl: 'data:image/png;base64,iVBORw0KGgo=',
            imageLabel: 'Castle Crest',
            fit: 'cover',
            style: 'hd',
            frame: 'obsidian',
            matteColor: '#1A1614',
          },
        ],
        assets: [],
      }),
    /Missing rendered painting texture/
  );
  await assert.rejects(
    () =>
      buildCustomPaintingMcAddon({
        packName: 'Missing Icon Test',
        resolution: 1,
        entries: [
          {
            id: 'mt2',
            name: 'Castle Crest',
            blocksW: 4,
            blocksH: 4,
            imageUrl: 'data:image/png;base64,iVBORw0KGgo=',
            imageLabel: 'Castle Crest',
            fit: 'cover',
            style: 'hd',
            frame: 'obsidian',
            matteColor: '#1A1614',
          },
        ],
        assets: [{ entryId: 'mt2', textureBytes: fakePng, iconBytes: new Uint8Array() }],
      }),
    /Missing rendered item icon/
  );
});

function makeFakeNeonAssets(byte = 1): NeonArsenalAssets {
  const png = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, byte]);
  const ogg = new Uint8Array([79, 103, 103, 83, 0, 2, 0, 0, byte]); // "OggS" header
  const weaponTextures = {} as Record<GunId, Uint8Array>;
  const weaponIcons = {} as Record<GunId, Uint8Array>;
  for (const w of NEON_WEAPONS) {
    weaponTextures[w.id] = png;
    weaponIcons[w.id] = png;
  }
  const moduleIcons: Record<string, Uint8Array> = { scope_switcher: png };
  for (const s of NEON_SCOPES) {
    if (s.id !== 'iron') moduleIcons[`scope_${s.id}`] = png;
  }
  for (const a of NEON_ATTACHMENTS) {
    moduleIcons[`att_${a.id}`] = png;
  }
  const customSounds: Record<string, Uint8Array> = {};
  for (const name of NEON_SOUND_NAMES) {
    customSounds[name] = ogg;
  }
  return {
    weaponTextures,
    weaponIcons,
    energyCellIcon: png,
    beamParticleBytes: png,
    smokeParticleBytes: png,
    ringParticleBytes: png,
    packIconBytes: png,
    armoryTableTextures: { top: png, front: png, side: png, bottom: png },
    moduleIcons,
    customSounds,
  };
}

test('neon arsenal pure helpers compute colors, ammo bars, headshots, and spread accurately', () => {
  const [cr, cg, cb] = hexToNormalizedRgb('#00F0FF');
  assert.equal(cr, 0);
  assert.ok(cg > 0.93 && cg < 0.95);
  assert.equal(cb, 1);

  const barFull = formatAmmoBar(12, 12, 10);
  assert.equal(barFull, '■■■■■■■■■■');

  const barEmpty = formatAmmoBar(0, 12, 10);
  assert.equal(barEmpty, '□□□□□□□□□□');

  const barHalf = formatAmmoBar(6, 12, 10);
  assert.equal(barHalf, '■■■■■□□□□□');

  // Headshot hits upper 28% of target bounding box
  assert.equal(isHeadshotHit(11.8, 10.0, 2.0), true);
  assert.equal(isHeadshotHit(10.5, 10.0, 2.0), false);

  // Zero spread returns normalized original direction
  const base = { x: 0, y: 0, z: 1 };
  const exact = computeSpreadDirection(base, 0, 0);
  assert.ok(Math.abs(exact.x) < 1e-6);
  assert.ok(Math.abs(exact.y) < 1e-6);
  assert.ok(Math.abs(exact.z - 1) < 1e-6);

  // Non-zero spread stays unit length and deviates from center
  const wide = computeSpreadDirection(base, 6, -4);
  const len = Math.hypot(wide.x, wide.y, wide.z);
  assert.ok(Math.abs(len - 1) < 1e-5, `spread vector should be unit length, got ${len}`);
  assert.ok(Math.abs(wide.x) > 0.05 && wide.y < -0.05);
});

test('neon arsenal scope, attachment, falloff, heat, and impact surface helpers work accurately', () => {
  // Distance falloff keeps full damage up close and reduces smoothly at long range
  assert.equal(computeFalloffDamage(20, 4, 40), 20);
  const farDmg = computeFalloffDamage(20, 40, 40);
  assert.ok(farDmg >= 8 && farDmg < 20, `expected reduced far damage, got ${farDmg}`);

  // Barrel heat clamps safely between 0 and maxHeat
  assert.equal(computeHeatLevel(90, 25, 100), 100);
  assert.equal(computeHeatLevel(10, -30, 100), 0);

  // Surface classifier maps Bedrock block IDs cleanly
  assert.equal(classifyImpactSurface('minecraft:iron_block'), 'metal');
  assert.equal(classifyImpactSurface('minecraft:glass_pane'), 'glass');
  assert.equal(classifyImpactSurface('minecraft:water'), 'water');
  assert.equal(classifyImpactSurface('minecraft:oak_leaves'), 'organic');
  assert.equal(classifyImpactSurface('minecraft:stone'), 'stone');

  const rifle = NEON_WEAPONS.find((w) => w.id === 'arc_rifle')!;
  const baseStats = computeEffectiveWeaponStats(rifle, { scope: 'iron', attachments: [] });
  const kittedStats = computeEffectiveWeaponStats(rifle, {
    scope: 'thermal',
    attachments: ['suppressor', 'extended_mag', 'laser_sight', 'overcharge_core'],
  });
  assert.ok(kittedStats.damage > baseStats.damage, 'overcharge core should boost damage');
  assert.ok(kittedStats.magSize > baseStats.magSize, 'extended mag should boost capacity');
  assert.ok(kittedStats.spreadDeg < baseStats.spreadDeg, 'scope + laser should tighten spread');
  assert.equal(kittedStats.nightVision, true, 'thermal scope enables night vision');
  assert.equal(kittedStats.silenced, true, 'suppressor sets silenced');
  assert.equal(kittedStats.hasLaserBeam, true, 'laser sight sets laser beam flag');
  assert.equal(kittedStats.soundKey, 'suppressor_shot');

  // Mounted loadout geometry strictly adds cubes for Glow Core pod, optics & attachments
  const baseCubes = buildWeaponLoadoutCubes(rifle, { scope: 'iron', attachments: [], showGlowCore: false });
  const glowCoreCubes = buildWeaponLoadoutCubes(rifle, { scope: 'iron', attachments: [], showGlowCore: true });
  const fullCubes = buildWeaponLoadoutCubes(rifle, {
    scope: 'tactical',
    attachments: ['suppressor', 'extended_mag', 'laser_sight', 'overcharge_core'],
    showGlowCore: true,
  });
  assert.equal(baseCubes.length, rifle.cubes.length);
  assert.ok(glowCoreCubes.length > baseCubes.length, 'Glow Core pod should add glowing power core cubes');
  assert.ok(glowCoreCubes.some((c) => c.name.startsWith('att_glowcore_')));
  assert.ok(fullCubes.length > glowCoreCubes.length + 6);
});

test('buildNeonArsenalMcAddon exports valid 5-gun sci-fi + neon .mcaddon with Armory Workbench, scopes, attachments, particles, and 13 .ogg SFX', async () => {
  assert.equal(NEON_WEAPONS.length, 5);
  assert.equal(NEON_THEMES.length, 5);
  assert.equal(NEON_SCOPES.length, 4);
  assert.equal(NEON_ATTACHMENTS.length, 4);
  assert.equal(NEON_SOUND_NAMES.length, 13);

  const assets = makeFakeNeonAssets(7);

  for (const compat of ['universal', 'bedrock121'] as const) {
    const built = await buildNeonArsenalMcAddon(
      {
        ...DEFAULT_NEON_ARSENAL_CONFIG,
        packName: 'Cyber Neon Test',
        themeId: 'synth_magenta',
        compat,
        enableCrafting: true,
        enableHeadshots: true,
        enableScopeZoom: true,
        enableCustomSounds: true,
        enableWorldRealism: true,
        enableGlassShatter: false,
        enableOverheat: true,
        tracerDensity: 'high',
      },
      assets
    );

    assert.equal(built.blob.type, 'application/octet-stream');
    assert.ok(built.filename.endsWith('.mcaddon'));
    assert.equal(built.weaponCount, 5);
    assert.equal(built.soundCount, 13);
    assert.equal(built.particleCount, 6);
    assert.equal(built.attachmentCount, 7); // 3 craftable optics + 4 attachments
    assert.equal(built.glowCoreCount, 5); // Neon Tech, Synthwave, Reactor Lime, Plasma Amber, Ultraviolet
    assert.equal(built.hasArmoryTable, true);
    assert.equal(built.recipeCount, 21); // 15 base + 1 glow_core_kit + 5 core_<themeId>
    assert.ok(built.commands.some((c) => c.itemId === ARMORY_TABLE_BLOCK_ID));
    assert.ok(built.commands.some((c) => c.itemId === SCOPE_SWITCHER_ITEM_ID));
    assert.ok(built.commands.some((c) => c.itemId === GLOW_CORE_SWITCHER_ITEM_ID));
    for (const t of NEON_THEMES) {
      assert.ok(built.commands.some((c) => c.itemId === getGlowCoreItemId(t.id)), `missing command for core_${t.id}`);
    }

    const zip = await JSZip.loadAsync(built.bytes);
    const paths = Object.keys(zip.files).filter((p) => !zip.files[p].dir);

    // Must NEVER overwrite player.json or kz.png
    assert.equal(
      paths.some((p) => p.toLowerCase().includes('player.json')),
      false,
      'must never overwrite player.json'
    );
    assert.equal(
      paths.some((p) => p.toLowerCase().includes('kz.png')),
      false,
      'must never touch kz.png'
    );

    // Every JSON file in archive must parse cleanly
    for (const p of paths) {
      if (p.endsWith('.json')) {
        const raw = await zip.file(p)!.async('string');
        assert.doesNotThrow(() => JSON.parse(raw), `invalid JSON in ${p}`);
      }
    }

    // Check manifests use non-beta @minecraft/server matching compat profile
    const bpManifest = JSON.parse(await zip.file('behavior_pack/manifest.json')!.async('string'));
    const rpManifest = JSON.parse(await zip.file('resource_pack/manifest.json')!.async('string'));
    const expectedEngine = compat === 'bedrock121' ? [1, 21, 0] : [1, 20, 0];
    const expectedServer = compat === 'bedrock121' ? '1.11.0' : '1.10.0';
    assert.deepEqual(bpManifest.header.min_engine_version, expectedEngine);
    assert.deepEqual(rpManifest.header.min_engine_version, expectedEngine);
    const serverDep = bpManifest.dependencies.find(
      (d: { module_name?: string }) => d.module_name === '@minecraft/server'
    );
    assert.equal(serverDep.version, expectedServer);
    assert.equal(String(serverDep.version).includes('beta'), false);
    assert.equal(
      bpManifest.dependencies.some((d: { module_name?: string }) => d.module_name === '@minecraft/server-ui'),
      false,
      'should avoid server-ui version lock'
    );

    // Check all 5 weapons have item, attachable, detailed sculpted geometry (128×64 atlas), swatch texture, item icon, and recipe
    for (const w of NEON_WEAPONS) {
      assert.ok(w.cubes.length >= 24, `${w.id} should have detailed sculpted geometry, got ${w.cubes.length} cubes`);
      assert.ok(zip.file(`behavior_pack/items/${w.id}.json`), `missing item for ${w.id}`);
      assert.ok(zip.file(`behavior_pack/recipes/${w.id}.json`), `missing recipe for ${w.id}`);
      assert.ok(zip.file(`resource_pack/attachables/${w.id}.json`), `missing attachable for ${w.id}`);
      const geoRaw = await zip.file(`resource_pack/models/entity/neon_${w.id}.geo.json`)!.async('string');
      const geoJson = JSON.parse(geoRaw);
      const geoDesc = geoJson['minecraft:geometry'][0].description;
      assert.equal(geoDesc.texture_width, 128, `${w.id} should use 128px wide material atlas`);
      assert.equal(geoDesc.texture_height, 64, `${w.id} should use 64px tall material atlas`);
      const cubes = geoJson['minecraft:geometry'][0].bones[0].cubes;
      assert.equal(cubes.length, w.cubes.length);
      assert.ok(
        cubes.some((c: { rotation?: number[] }) => Array.isArray(c.rotation) && c.rotation.length === 3),
        `${w.id} should include angled rotated cubes for sleek silhouette`
      );
      assert.ok(zip.file(`resource_pack/textures/entity/blocksmith_neon_${w.id}.png`), `missing texture for ${w.id}`);
      assert.ok(zip.file(`resource_pack/textures/items/blocksmith_neon_${w.id}.png`), `missing icon for ${w.id}`);

      // Verify all 5 glow variants exist per weapon, with alternates hidden from Creative inventory
      for (const t of NEON_THEMES) {
        const isDefault = t.id === DEFAULT_GLOW_THEME_ID;
        const slug = isDefault ? w.id : `${w.id}_${t.id}`;
        const itemFile = zip.file(`behavior_pack/items/${slug}.json`);
        const attachFile = zip.file(`resource_pack/attachables/${slug}.json`);
        assert.ok(itemFile, `missing variant item ${slug}`);
        assert.ok(attachFile, `missing variant attachable ${slug}`);
        const itemJson = JSON.parse(await itemFile!.async('string'));
        assert.equal(itemJson['minecraft:item'].description.identifier, getWeaponVariantId(w.id, t.id));
        assert.equal(
          itemJson['minecraft:item'].description.menu_category.category,
          isDefault ? 'equipment' : 'none',
          `variant ${slug} creative visibility mismatch`
        );
        const attachJson = JSON.parse(await attachFile!.async('string'));
        assert.equal(
          attachJson['minecraft:attachable'].description.textures.default,
          `textures/entity/blocksmith_neon_atlas_${t.id}`
        );
        assert.ok(zip.file(`resource_pack/textures/items/blocksmith_neon_${slug}.png`), `missing variant icon ${slug}`);
      }
    }

    // All 5 theme atlases + Glow Core Switcher Kit + 5 individual Glow Core items/recipes/icons
    assert.ok(zip.file('behavior_pack/items/glow_core_kit.json'));
    assert.ok(zip.file('behavior_pack/recipes/glow_core_kit.json'));
    assert.ok(zip.file('resource_pack/textures/items/blocksmith_neon_glow_core_kit.png'));
    for (const t of NEON_THEMES) {
      assert.ok(zip.file(`resource_pack/textures/entity/blocksmith_neon_atlas_${t.id}.png`), `missing atlas ${t.id}`);
      assert.ok(zip.file(`behavior_pack/items/core_${t.id}.json`), `missing core item ${t.id}`);
      assert.ok(zip.file(`behavior_pack/recipes/core_${t.id}.json`), `missing core recipe ${t.id}`);
      assert.ok(zip.file(`resource_pack/textures/items/blocksmith_neon_core_${t.id}.png`), `missing core icon ${t.id}`);
    }

    // Armory Workbench block, recipes, textures, blocks.json, terrain_texture.json
    assert.ok(zip.file('behavior_pack/blocks/armory_table.json'));
    assert.ok(zip.file('behavior_pack/recipes/armory_table.json'));
    assert.ok(zip.file('resource_pack/blocks.json'));
    assert.ok(zip.file('resource_pack/textures/terrain_texture.json'));
    for (const face of ['top', 'front', 'side', 'bottom']) {
      assert.ok(zip.file(`resource_pack/textures/blocks/blocksmith_armory_${face}.png`), `missing ${face} texture`);
    }

    // Scope Switcher + craftable scopes + attachments
    assert.ok(zip.file('behavior_pack/items/scope_switcher.json'));
    assert.ok(zip.file('behavior_pack/recipes/scope_switcher.json'));
    assert.ok(zip.file('resource_pack/textures/items/blocksmith_neon_scope_switcher.png'));
    for (const s of NEON_SCOPES.filter((x) => x.id !== 'iron')) {
      assert.ok(zip.file(`behavior_pack/items/scope_${s.id}.json`));
      assert.ok(zip.file(`behavior_pack/recipes/scope_${s.id}.json`));
      assert.ok(zip.file(`resource_pack/textures/items/blocksmith_neon_scope_${s.id}.png`));
    }
    for (const a of NEON_ATTACHMENTS) {
      assert.ok(zip.file(`behavior_pack/items/att_${a.id}.json`));
      assert.ok(zip.file(`behavior_pack/recipes/att_${a.id}.json`));
      assert.ok(zip.file(`resource_pack/textures/items/blocksmith_neon_att_${a.id}.png`));
    }

    // All 6 particles + textures
    for (const pId of [
      BEAM_PARTICLE_ID,
      MUZZLE_PARTICLE_ID,
      SMOKE_PARTICLE_ID,
      SPARK_PARTICLE_ID,
      RING_PARTICLE_ID,
      SHELL_PARTICLE_ID,
    ]) {
      const slug = pId.split(':')[1];
      assert.ok(zip.file(`resource_pack/particles/blocksmith_${slug}.json`), `missing particle ${slug}`);
    }
    assert.ok(zip.file('resource_pack/textures/particle/blocksmith_neon_orb.png'));
    assert.ok(zip.file('resource_pack/textures/particle/blocksmith_neon_smoke.png'));
    assert.ok(zip.file('resource_pack/textures/particle/blocksmith_neon_ring.png'));

    // All 13 custom Ogg Vorbis SFX + sound_definitions.json
    const soundDefs = JSON.parse(await zip.file('resource_pack/sounds/sound_definitions.json')!.async('string'));
    for (const sName of NEON_SOUND_NAMES) {
      const entry = zip.file(`resource_pack/sounds/blocksmith_neon/${sName}.ogg`);
      assert.ok(entry, `missing sound ${sName}.ogg`);
      const bytes = await entry!.async('uint8array');
      assert.equal(String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]), 'OggS', `${sName}.ogg must have OggS header`);
      assert.ok(soundDefs.sound_definitions[`blocksmith.neon.${sName}`], `missing sound_definition for ${sName}`);
    }

    // Energy cell + animation + scripts present
    assert.ok(zip.file('behavior_pack/items/energy_cell.json'));
    assert.ok(zip.file('behavior_pack/recipes/energy_cell.json'));
    assert.ok(zip.file('resource_pack/textures/items/blocksmith_neon_energy_cell.png'));
    assert.ok(zip.file('resource_pack/animations/blocksmith_neon_gun.animation.json'));
    const script = await zip.file('behavior_pack/scripts/main.js')!.async('string');
    assert.ok(script.includes(ENERGY_CELL_ITEM_ID));
    assert.ok(script.includes(ARMORY_TABLE_BLOCK_ID));
    assert.ok(script.includes('GLOW_THEMES'));
    assert.ok(script.includes('GLOW_CORE_SWITCHER_ID'));
    assert.ok(script.includes(GLOW_CORE_SWITCHER_ITEM_ID));
    for (const t of NEON_THEMES) {
      assert.ok(script.includes(t.id), `script missing glow theme ${t.id}`);
    }
    assert.ok(script.includes('world.afterEvents.itemUse'));
    assert.ok(script.includes('world.beforeEvents.playerInteractWithBlock'));
    assert.ok(script.includes('canSneakReload'));
    assert.equal(script.includes('beta'), false);
  }

  // Crafting disabled toggle produces 0 recipes
  const noCraft = await buildNeonArsenalMcAddon(
    {
      ...DEFAULT_NEON_ARSENAL_CONFIG,
      enableCrafting: false,
    },
    assets
  );
  assert.equal(noCraft.recipeCount, 0);
  const noCraftZip = await JSZip.loadAsync(noCraft.bytes);
  const noCraftRecipes = Object.keys(noCraftZip.files).filter((p) => p.includes('/recipes/') && p.endsWith('.json'));
  assert.equal(noCraftRecipes.length, 0);

  // Generated JS uses all 5 Glow Core themes & valid non-empty settings
  const js = buildNeonArsenalScriptJs({
    ...DEFAULT_NEON_ARSENAL_CONFIG,
    themeId: 'reactor_lime',
  });
  assert.ok(js.includes('#39FF14') && js.includes('#00E8FF') && js.includes('#FF2E93') && js.includes('#FF9F1C') && js.includes('#B84DFF'));

  // Missing weapon asset throws explicitly instead of shipping empty bytes
  const brokenAssets = makeFakeNeonAssets(3);
  brokenAssets.weaponTextures.pulse_pistol = new Uint8Array();
  await assert.rejects(
    () => buildNeonArsenalMcAddon(DEFAULT_NEON_ARSENAL_CONFIG, brokenAssets),
    /Missing|empty/i
  );
});

function makeFakeAllHarvestAssets(): AllHarvestAssets {
  const png = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3, 4]);
  return {
    omniHarvesterIcon: png,
    graveKeyIcon: png,
    magnetCharmIcon: png,
    gravestoneTextures: { top: png, front: png, side: png, bottom: png },
    packIconBytes: png,
  };
}

test('AllHarvest block classifiers, sapling replant, auto-smelt, and grave position safety work accurately', () => {
  assert.equal(isOreBlock('minecraft:diamond_ore'), true);
  assert.equal(isOreBlock('minecraft:deepslate_iron_ore'), true);
  assert.equal(isOreBlock('minecraft:stone'), false);

  assert.equal(isLogBlock('minecraft:oak_log'), true);
  assert.equal(isLogBlock('minecraft:crimson_stem'), true);
  assert.equal(isLogBlock('minecraft:oak_planks'), false);

  assert.equal(isLeafBlock('minecraft:oak_leaves'), true);
  assert.equal(isLeafBlock('minecraft:oak_log'), false);

  assert.equal(isMatureCrop('minecraft:wheat', 7), true);
  assert.equal(isMatureCrop('minecraft:wheat', 6), false);
  assert.equal(isMatureCrop('minecraft:nether_wart', 3), true);
  assert.equal(isMatureCrop('minecraft:nether_wart', 2), false);

  assert.equal(getSaplingForLog('minecraft:cherry_log'), 'minecraft:cherry_sapling');
  assert.equal(getSaplingForLog('minecraft:stone'), null);

  assert.deepEqual(getSmeltResult('minecraft:iron_ore'), { item: 'minecraft:iron_ingot', count: 1, xp: 1 });
  assert.deepEqual(getSmeltResult('minecraft:ancient_debris'), { item: 'minecraft:netherite_scrap', count: 1, xp: 2 });
  assert.equal(getSmeltResult('minecraft:diamond_ore'), null);

  // End void safety clamp
  const voidGrave = computeSafeGravePosition({ x: 12.9, y: -40, z: -8.2 }, 'minecraft:the_end');
  assert.equal(voidGrave.clampedVoid, true);
  assert.deepEqual(voidGrave.pos, { x: 12, y: 2, z: -9 });

  const normalGrave = computeSafeGravePosition({ x: 100.4, y: 64.9, z: 50.1 }, 'minecraft:overworld');
  assert.equal(normalGrave.clampedVoid, false);
  assert.deepEqual(normalGrave.pos, { x: 100, y: 64, z: 50 });

  // Bearing calculation
  const north = computeDistanceAndBearing({ x: 0, y: 64, z: 0 }, { x: 0, y: 64, z: -20 });
  assert.equal(north.distance, 20);
  assert.equal(north.bearing, 'N');

  const east = computeDistanceAndBearing({ x: 0, y: 64, z: 0 }, { x: 15, y: 64, z: 0 });
  assert.equal(east.bearing, 'E');
});

test('findConnectedCluster performs deterministic BFS flood-fill with maxBlocks cap', () => {
  const veinSet = new Set([
    '0,0,0', '1,0,0', '2,0,0', '0,1,0', '1,1,1', '10,10,10',
  ]);
  const match = (p: { x: number; y: number; z: number }) => veinSet.has(`${p.x},${p.y},${p.z}`);

  const fullDiag = findConnectedCluster({ x: 0, y: 0, z: 0 }, match, 20, true);
  assert.equal(fullDiag.length, 5); // excludes isolated (10,10,10)

  const capped = findConnectedCluster({ x: 0, y: 0, z: 0 }, match, 3, true);
  assert.equal(capped.length, 3);

  const orthogonalOnly = findConnectedCluster({ x: 0, y: 0, z: 0 }, match, 20, false);
  assert.equal(orthogonalOnly.length, 4); // excludes diagonal (1,1,1)
});

test('buildAllHarvestMcAddon creates a complete valid .mcaddon with zero player.json and zero Beta APIs', async () => {
  const assets = makeFakeAllHarvestAssets();
  assert.equal(countEnabledModules(DEFAULT_ALL_HARVEST_CONFIG), 6);

  for (const compat of ['universal', 'bedrock121'] as const) {
    const built = await buildAllHarvestMcAddon(
      { ...DEFAULT_ALL_HARVEST_CONFIG, compat, enableAutoSmelt: true },
      assets
    );
    assert.equal(built.moduleCount, 6);
    assert.equal(built.itemCount, 3);
    assert.equal(built.recipeCount, ALL_HARVEST_ITEMS.length);
    assert.equal(built.hasGravestoneBlock, true);
    assert.ok(built.filename.endsWith('.mcaddon'));

    const zip = await JSZip.loadAsync(built.bytes);
    const bpManifest = JSON.parse(await zip.file('behavior_pack/manifest.json')!.async('string'));
    const rpManifest = JSON.parse(await zip.file('resource_pack/manifest.json')!.async('string'));
    assert.equal(bpManifest.format_version, 2);
    assert.equal(rpManifest.format_version, 2);
    assert.notEqual(bpManifest.header.uuid, rpManifest.header.uuid);

    // Ensure zero player.json overrides exist
    const hasPlayerJson = Object.keys(zip.files).some((p) => p.includes('player.json'));
    assert.equal(hasPlayerJson, false);

    // Check required items, block, recipes, textures, and lang
    for (const file of [
      'behavior_pack/items/omni_harvester.json',
      'behavior_pack/items/grave_key.json',
      'behavior_pack/items/magnet_charm.json',
      'behavior_pack/blocks/gravestone.json',
      'behavior_pack/recipes/omni_harvester.json',
      'behavior_pack/recipes/grave_key.json',
      'behavior_pack/recipes/magnet_charm.json',
      'behavior_pack/recipes/gravestone.json',
      'resource_pack/textures/items/blocksmith_omni_harvester.png',
      'resource_pack/textures/items/blocksmith_grave_key.png',
      'resource_pack/textures/items/blocksmith_magnet_charm.png',
      'resource_pack/textures/blocks/blocksmith_gravestone_front.png',
      'resource_pack/textures/item_texture.json',
      'resource_pack/textures/terrain_texture.json',
      'resource_pack/texts/en_US.lang',
    ]) {
      assert.ok(zip.file(file), `Missing expected file: ${file}`);
    }

    const script = await zip.file('behavior_pack/scripts/main.js')!.async('string');
    assert.ok(script.includes(OMNI_HARVESTER_ID));
    assert.ok(script.includes(GRAVE_KEY_ID));
    assert.ok(script.includes(MAGNET_CHARM_ID));
    assert.ok(script.includes(GRAVESTONE_BLOCK_ID));
    assert.ok(script.includes('playerBreakBlock'));
    assert.ok(script.includes('entityDie'));
    assert.equal(/beta/i.test(script), false);
  }

  // Crafting disabled produces 0 recipes
  const noCraft = await buildAllHarvestMcAddon(
    { ...DEFAULT_ALL_HARVEST_CONFIG, enableCrafting: false },
    assets
  );
  assert.equal(noCraft.recipeCount, 0);

  // Script generator emits autoSmelt flag accurately
  const js = buildAllHarvestScriptJs({ ...DEFAULT_ALL_HARVEST_CONFIG, enableAutoSmelt: true });
  assert.ok(js.includes('"enableAutoSmelt": true'));

  // Missing asset throws explicitly
  const badAssets = makeFakeAllHarvestAssets();
  badAssets.omniHarvesterIcon = new Uint8Array();
  await assert.rejects(
    () => buildAllHarvestMcAddon(DEFAULT_ALL_HARVEST_CONFIG, badAssets),
    /Missing|empty/i
  );
});
