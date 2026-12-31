import test from 'node:test';
import assert from 'node:assert/strict';
import { MINECRAFT_BLOCKS } from './palette';
import { TERRAIN_STYLE_OPTIONS, validateTerrainGrid } from './terrainEngine';
import { gridIndex, voxelizeImage, type RawImageBuffer } from './voxelizer';

/** Build a synthetic perspective landscape: blue sky, dark rocky ridge, white-cyan falling waterfall, lush green trees, and foreground turquoise lake. */
function makeLandscapeBuffer(w = 48, h = 36): RawImageBuffer {
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      let r = 90;
      let g = 100;
      let b = 85;

      if (y < 7) {
        // Clear blue upper sky
        r = 128;
        g = 186;
        b = 240;
      } else if (y < 14) {
        // Rocky cliff ridge with snowy crest
        const snowCap = y < 10 && x >= 18 && x <= 30;
        r = snowCap ? 236 : 98;
        g = snowCap ? 240 : 96;
        b = snowCap ? 244 : 94;
      } else if (y >= 26) {
        // Foreground calm turquoise lake basin
        r = 32;
        g = 118;
        b = 162;
      } else {
        // Forested hillsides flanking the waterfall
        r = 62;
        g = 118;
        b = 46;
        // Darker trunk-like band near bottom of canopy clusters
        if (y >= 23 && ((x >= 8 && x <= 10) || (x >= 36 && x <= 38))) {
          r = 92;
          g = 62;
          b = 38;
        }
      }

      // Falling vertical waterfall streak running down the center cliff into the lake
      if (y >= 10 && y <= 26 && x >= 22 && x <= 25) {
        r = 228;
        g = 246;
        b = 252;
      }

      data[i] = r;
      data[i + 1] = g;
      data[i + 2] = b;
      data[i + 3] = 255;
    }
  }
  return { width: w, height: h, data };
}

test('terrain spot detects sky, falling waterfall, water basin, and standing trees', () => {
  const src = makeLandscapeBuffer(48, 36);
  const grid = voxelizeImage(src, MINECRAFT_BLOCKS, {
    mode: 'terrain',
    width: 48,
    depth: 30,
    facing: 'south',
    alphaThreshold: 128,
    dither: false,
    hollow: true,
    invertDepth: false,
    terrainStyle: 'spot',
    terrainSmooth: 60,
    terrainWaterLevel: 24,
    terrainStrata: true,
    terrainTrees: true,
    terrainTrimSky: true,
  });

  assert.ok(grid.terrainSummary, 'Expected terrainSummary to be attached');
  const s = grid.terrainSummary!;

  assert.ok(s.skyColumnsTrimmed > 0, 'Expected upper blue sky to be trimmed instead of becoming a cliff wall');
  assert.ok(s.waterfallCount >= 1, `Expected falling waterfall detection, got ${s.waterfallCount}`);
  assert.ok(s.waterCoveragePct >= 15, `Expected lake basin detection, got ${s.waterCoveragePct}%`);
  assert.ok(s.treeCount >= 2, `Expected standing trees on forest banks, got ${s.treeCount}`);

  // Confirm real Minecraft water, logs, and natural strata exist in the built grid
  assert.ok((grid.counts['minecraft:water'] ?? 0) > 20, 'Expected real water blocks in waterfall and basin');
  const trunkCount =
    (grid.counts['minecraft:spruce_log'] ?? 0) + (grid.counts['minecraft:dark_oak_log'] ?? 0);
  assert.ok(trunkCount >= 4, 'Expected upright vertical tree trunks');
  assert.ok(
    (grid.counts['minecraft:deepslate'] ?? 0) > 0 || (grid.counts['minecraft:stone'] ?? 0) > 0,
    'Expected natural stone/deepslate strata'
  );

  // Confirm waterfall direction: top lip of chute sits higher in Y than water basin at bottom
  const wf = s.waterfallPositions[0];
  const highestWaterAt = (x: number, z: number): number => {
    const waterIdx = grid.palette.indexOf('minecraft:water');
    if (waterIdx === -1) return -1;
    for (let y = grid.sizeY - 1; y >= 0; y--) {
      if (grid.cells[gridIndex(x, y, z, grid.sizeY, grid.sizeZ)] === waterIdx) return y;
    }
    return -1;
  };
  const topY = highestWaterAt(wf.x, Math.min(grid.sizeZ - 1, wf.zTop + 1));
  const botY = highestWaterAt(wf.x, Math.min(grid.sizeZ - 1, wf.zBot + 1));
  assert.ok(topY > botY, `Expected waterfall to drop downward (topY=${topY} > botY=${botY})`);

  // Confirm seabed beneath flat water is NOT hollow-culled away (stays solid beneath translucent water)
  const waterIdx = grid.palette.indexOf('minecraft:water');
  const sampleLakeZ = 31;
  const sampleLakeX = 12;
  let foundWaterWithSolidBed = false;
  for (let y = 1; y < grid.sizeY; y++) {
    const p = grid.cells[gridIndex(sampleLakeX, y, sampleLakeZ, grid.sizeY, grid.sizeZ)];
    const below = grid.cells[gridIndex(sampleLakeX, y - 1, sampleLakeZ, grid.sizeY, grid.sizeZ)];
    if (p === waterIdx && below !== -1 && below !== waterIdx) {
      foundWaterWithSolidBed = true;
      break;
    }
  }
  assert.ok(foundWaterWithSolidBed, 'Expected solid riverbed preserved underneath translucent water');
});

test('all 7 terrain styles build valid, grounded 3D voxel terrain', () => {
  const src = makeLandscapeBuffer(40, 30);
  assert.equal(TERRAIN_STYLE_OPTIONS.length, 7);
  for (const { id: style } of TERRAIN_STYLE_OPTIONS) {
    const grid = voxelizeImage(src, MINECRAFT_BLOCKS, {
      mode: 'terrain',
      width: 40,
      depth: 24,
      facing: 'south',
      alphaThreshold: 128,
      dither: false,
      hollow: true,
      invertDepth: false,
      terrainStyle: style,
      terrainSmooth: 55,
      terrainWaterLevel: style === 'volcanic' ? 0 : 22,
      terrainStrata: true,
      terrainTrees: style !== 'canyon' && style !== 'volcanic',
      terrainTrimSky: true,
      terrainSeed: 42,
    });
    assert.equal(grid.sizeX, 40);
    assert.equal(grid.sizeY, 24);
    assert.equal(grid.sizeZ, 30);
    assert.ok(grid.blockCount > 100, `Expected non-empty terrain for ${style}`);

    const report = validateTerrainGrid(grid);
    assert.equal(report.valid, true, `Expected valid terrain for ${style}, got ${report.errors.join('; ')}`);
    assert.ok(
      report.baseCoveragePct >= 60,
      `Expected grounded terrain base >= 60% for ${style} (accounting for sky trim), got ${report.baseCoveragePct}%`
    );
  }
});

test('terrain generation is deterministic per seed and varies across seeds', () => {
  const src = makeLandscapeBuffer(36, 27);
  const runWithSeed = (seed: number) =>
    voxelizeImage(src, MINECRAFT_BLOCKS, {
      mode: 'terrain',
      width: 36,
      depth: 22,
      facing: 'south',
      alphaThreshold: 128,
      dither: false,
      hollow: false,
      invertDepth: false,
      terrainStyle: 'volcanic',
      terrainSmooth: 50,
      terrainWaterLevel: 0,
      terrainStrata: true,
      terrainTrees: false,
      terrainTrimSky: true,
      terrainSeed: seed,
    });

  const a = runWithSeed(123);
  const b = runWithSeed(123);
  const c = runWithSeed(987);

  assert.deepEqual(a.palette, b.palette);
  assert.deepEqual(a.cells, b.cells);

  let diffCount = 0;
  for (let i = 0; i < a.cells.length; i++) {
    const idA = a.cells[i] >= 0 ? a.palette[a.cells[i]] : null;
    const idC = c.cells[i] >= 0 ? c.palette[c.cells[i]] : null;
    if (idA !== idC) diffCount++;
  }
  assert.ok(diffCount > 20, `Expected different seeds to vary terrain, diffCount=${diffCount}`);
});

test('canyon and volcanic biomes use authentic layered materials without invalid features', () => {
  const src = makeLandscapeBuffer(40, 30);

  const canyon = voxelizeImage(src, MINECRAFT_BLOCKS, {
    mode: 'terrain',
    width: 40,
    depth: 24,
    facing: 'south',
    alphaThreshold: 128,
    dither: false,
    hollow: false,
    invertDepth: false,
    terrainStyle: 'canyon',
    terrainWaterLevel: 18,
    terrainStrata: true,
    terrainTrees: false,
    terrainTrimSky: true,
    terrainSeed: 303,
  });
  assert.equal(canyon.terrainSummary?.dominantBiome, 'canyon');
  assert.ok(
    (canyon.counts['minecraft:red_sandstone'] ?? 0) +
      (canyon.counts['minecraft:orange_terracotta'] ?? 0) +
      (canyon.counts['minecraft:red_terracotta'] ?? 0) >
      20,
    'Expected layered sandstone/terracotta strata in canyon terrain'
  );
  assert.equal(canyon.counts['minecraft:snow_block'] ?? 0, 0, 'Canyon should not spawn snow caps');

  const volcanic = voxelizeImage(src, MINECRAFT_BLOCKS, {
    mode: 'terrain',
    width: 40,
    depth: 24,
    facing: 'south',
    alphaThreshold: 128,
    dither: false,
    hollow: false,
    invertDepth: false,
    terrainStyle: 'volcanic',
    terrainWaterLevel: 0,
    terrainStrata: true,
    terrainTrees: false,
    terrainTrimSky: true,
    terrainSeed: 505,
  });
  assert.equal(volcanic.terrainSummary?.dominantBiome, 'volcanic');
  assert.ok(
    (volcanic.counts['minecraft:basalt'] ?? 0) +
      (volcanic.counts['minecraft:blackstone'] ?? 0) +
      (volcanic.counts['minecraft:obsidian'] ?? 0) >
      20,
    'Expected basalt/blackstone/obsidian strata in volcanic terrain'
  );
  assert.equal(volcanic.counts['minecraft:water'] ?? 0, 0, 'Volcanic caldera should not spawn water');
  assert.equal(volcanic.terrainSummary?.treeCount, 0, 'Volcanic caldera should not spawn trees');
});

test('validateTerrainGrid rejects empty, mismatched, invalid-material, and floating grids', () => {
  const empty = validateTerrainGrid({
    sizeX: 4,
    sizeY: 4,
    sizeZ: 4,
    cells: new Int32Array(64).fill(-1),
    palette: [],
    blockCount: 0,
  });
  assert.equal(empty.valid, false);
  assert.ok(empty.errors.length >= 2);

  const mismatch = validateTerrainGrid({
    sizeX: 4,
    sizeY: 4,
    sizeZ: 4,
    cells: new Int32Array(10),
    palette: ['minecraft:stone'],
    blockCount: 1,
  });
  assert.equal(mismatch.valid, false);
  assert.ok(mismatch.errors.some((e) => e.includes('mismatch')));

  const floatingCells = new Int32Array(4 * 4 * 4).fill(-1);
  // Put one block at y=2 (leaves y=0 completely empty)
  floatingCells[(0 * 4 + 2) * 4 + 0] = 0;
  const floating = validateTerrainGrid({
    sizeX: 4,
    sizeY: 4,
    sizeZ: 4,
    cells: floatingCells,
    palette: ['invalid_id'],
    blockCount: 1,
  });
  assert.equal(floating.valid, false);
  assert.ok(floating.errors.some((e) => e.includes('Invalid material ID')));
  assert.ok(floating.errors.some((e) => e.includes('base layer')));
});

test('terrain mode handles small uniform images gracefully without crashing', () => {
  const data = new Uint8ClampedArray(8 * 8 * 4);
  for (let i = 0; i < 8 * 8; i++) {
    data[i * 4] = 120;
    data[i * 4 + 1] = 155;
    data[i * 4 + 2] = 90;
    data[i * 4 + 3] = 255;
  }
  const grid = voxelizeImage({ width: 8, height: 8, data }, MINECRAFT_BLOCKS, {
    mode: 'terrain',
    width: 8,
    depth: 10,
    facing: 'south',
    alphaThreshold: 128,
    dither: false,
    hollow: false,
    invertDepth: false,
  });
  assert.equal(grid.sizeX, 8);
  assert.equal(grid.sizeY, 10);
  assert.equal(grid.sizeZ, 8);
  assert.ok(grid.blockCount >= 64);
  assert.equal(validateTerrainGrid(grid).valid, true);
});

