import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { BLOCK_BY_ID } from './palette';
import {
  buildCustomWorldMcPack,
  DEFAULT_CUSTOM_WORLD_CONFIG,
  DIFFICULTY_PROFILES,
  generateCustomWorld,
  WORLD_TEMPLATES,
  type CustomWorldConfig,
} from './customWorlds';

test('all 6 custom world templates produce valid grids with structures, dungeons, and valid block IDs', () => {
  for (const tpl of WORLD_TEMPLATES) {
    const cfg: CustomWorldConfig = {
      ...DEFAULT_CUSTOM_WORLD_CONFIG,
      templateId: tpl.id,
      difficulty: tpl.recommendedDifficulty,
      size: 64,
      relief: tpl.defaultRelief,
      waterLevel: tpl.defaultWaterLevel,
    };
    const { grid, summary, setupCommands } = generateCustomWorld(cfg);

    assert.equal(grid.sizeX, 64, `${tpl.id} sizeX`);
    assert.equal(grid.sizeZ, 64, `${tpl.id} sizeZ`);
    assert.ok(grid.blockCount > 2500, `${tpl.id} should have rich terrain (got ${grid.blockCount})`);
    assert.ok(summary.structureCount >= 1, `${tpl.id} should include at least 1 structure`);
    assert.ok(summary.dungeonCount >= 1, `${tpl.id} should include at least 1 dungeon`);
    assert.ok(summary.chestCount >= 2, `${tpl.id} should place treasure chests`);
    assert.ok(
      setupCommands.some((c) => c.startsWith('difficulty ')),
      `${tpl.id} setupCommands should configure Bedrock difficulty`
    );

    for (const blockId of grid.palette) {
      assert.ok(BLOCK_BY_ID[blockId], `${tpl.id} emitted unknown block ID: ${blockId}`);
    }
  }
});

test('custom world generation is deterministic for identical seeds and varies across seeds', () => {
  const a = generateCustomWorld({ ...DEFAULT_CUSTOM_WORLD_CONFIG, size: 64, seed: 12345 });
  const b = generateCustomWorld({ ...DEFAULT_CUSTOM_WORLD_CONFIG, size: 64, seed: 12345 });
  const c = generateCustomWorld({ ...DEFAULT_CUSTOM_WORLD_CONFIG, size: 64, seed: 98765 });

  assert.equal(a.grid.blockCount, b.grid.blockCount);
  assert.deepEqual(a.summary, b.summary);
  assert.notEqual(a.grid.blockCount, c.grid.blockCount);
});

test('difficulty scaling adjusts starter kit and chest abundance from Easy to Hardcore', () => {
  const easy = generateCustomWorld({
    ...DEFAULT_CUSTOM_WORLD_CONFIG,
    size: 64,
    difficulty: 'easy',
  });
  const hardcore = generateCustomWorld({
    ...DEFAULT_CUSTOM_WORLD_CONFIG,
    size: 64,
    difficulty: 'hardcore',
  });

  assert.ok(
    DIFFICULTY_PROFILES.easy.starterKit.length > DIFFICULTY_PROFILES.hardcore.starterKit.length,
    'Easy should give more starter kit items than Hardcore'
  );
  assert.ok(
    easy.summary.chestCount > hardcore.summary.chestCount,
    `Easy (${easy.summary.chestCount}) should spawn more chests than Hardcore (${hardcore.summary.chestCount})`
  );
  assert.ok(easy.setupCommands.includes('difficulty easy'));
  assert.ok(hardcore.setupCommands.includes('difficulty hard'));
});

test('feature toggles cleanly omit optional world features', () => {
  const bare = generateCustomWorld({
    ...DEFAULT_CUSTOM_WORLD_CONFIG,
    size: 64,
    includeTrees: false,
    includeStructures: false,
    includeDungeons: false,
    includeWaterfalls: false,
    includeLoot: false,
  });

  assert.equal(bare.summary.treeCount, 0);
  assert.equal(bare.summary.structureCount, 0);
  assert.equal(bare.summary.dungeonCount, 0);
  assert.equal(bare.summary.waterfallCount, 0);
  assert.equal(bare.summary.chestCount, 0);
});

test('buildCustomWorldMcPack bundles manifest, structure data, and setup .mcfunction', async () => {
  const { pack, setupCommand } = await buildCustomWorldMcPack({
    ...DEFAULT_CUSTOM_WORLD_CONFIG,
    templateId: 'meridian_isles',
    difficulty: 'normal',
    size: 64,
  });

  assert.ok(pack.bytes.byteLength > 500, 'Expected non-empty .mcpack zip bytes');
  assert.ok(pack.filename.endsWith('.mcpack'));
  assert.ok(setupCommand.startsWith('/function '));

  const zip = await JSZip.loadAsync(pack.bytes);
  const paths = Object.keys(zip.files);
  assert.ok(paths.includes('manifest.json'), 'Missing manifest.json');
  assert.ok(
    paths.some((p) => p.endsWith('.mcstructure')),
    'Missing .mcstructure payload'
  );
  const setupFnPath = `functions/${setupCommand.replace('/function ', '')}.mcfunction`;
  assert.ok(paths.includes(setupFnPath), `Missing ${setupFnPath} in exported .mcpack`);

  const setupText = await zip.file(setupFnPath)!.async('string');
  assert.ok(setupText.includes('difficulty normal'), 'Setup function should set difficulty normal');
  assert.ok(setupText.includes('Harbor Lighthouse'), 'Setup function should print landmark coordinates');
});
