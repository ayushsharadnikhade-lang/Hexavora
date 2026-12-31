import assert from 'node:assert/strict';
import test from 'node:test';
import JSZip from 'jszip';
import {
  buildAutoDungeon,
  buildAutoDungeonMcPack,
  generateDifficultyLootTables,
  getDifficultyLootPreview,
  getDungeonLootTablePath,
  type DungeonDifficulty,
} from './autoDungeon';
import { buildCustomWorldMcPack, DEFAULT_CUSTOM_WORLD_CONFIG } from './customWorlds';
import { decodeMcStructure, encodeMcStructure } from './nbt';
import { BLOCK_BY_ID } from './palette';
import { buildWholeWorldPack } from './wholeWorldPack';

test('autoDungeon room count scales by difficulty and stays deterministic per seed', () => {
  const easy = buildAutoDungeon({ seed: 42100, difficulty: 'easy', theme: 'mossy_ruins' });
  const normal = buildAutoDungeon({ seed: 42100, difficulty: 'normal', theme: 'mossy_ruins' });
  const hard = buildAutoDungeon({ seed: 42100, difficulty: 'hard', theme: 'deepslate_crypt' });
  const hardcore = buildAutoDungeon({ seed: 42100, difficulty: 'hardcore', theme: 'obsidian_sanctum' });

  // Easy: hub + entrance + boss + 2 wings = 5
  assert.equal(easy.rooms.length, 5);
  // Normal: hub + entrance + boss + 3 wings = 6
  assert.equal(normal.rooms.length, 6);
  // Hard/Hardcore: hub + entrance + boss + 4 wings = 7
  assert.equal(hard.rooms.length, 7);
  assert.equal(hardcore.rooms.length, 7);

  // Determinism
  const hardRepeat = buildAutoDungeon({ seed: 42100, difficulty: 'hard', theme: 'deepslate_crypt' });
  assert.deepEqual(hard.rooms, hardRepeat.rooms);
  assert.deepEqual(hard.chestPlacements, hardRepeat.chestPlacements);
  assert.equal(hard.grid.blockCount, hardRepeat.grid.blockCount);

  // Boss vault always present
  assert.ok(easy.bossChestCount >= 2);
  assert.ok(hardcore.bossChestCount >= 3);

  // Every emitted block id is valid in palette
  for (const id of hard.grid.palette) {
    if (id === 'minecraft:air') continue;
    assert.ok(BLOCK_BY_ID[id], `Unknown palette block: ${id}`);
  }
});

test('autoDungeon encodes and round-trips real chest/barrel LootTable NBT in .mcstructure', () => {
  const dungeon = buildAutoDungeon({
    seed: 13370,
    difficulty: 'hard',
    theme: 'deepslate_crypt',
  });
  const bytes = encodeMcStructure(dungeon.grid, {
    blockLootTable: dungeon.lootTableResolver,
  });
  const decoded = decodeMcStructure(bytes);

  assert.equal(decoded.formatVersion, 1);
  assert.deepEqual(decoded.size, [dungeon.grid.sizeX, dungeon.grid.sizeY, dungeon.grid.sizeZ]);

  const entries = Object.values(decoded.blockPositionData);
  assert.equal(
    entries.length,
    dungeon.chestPlacements.length,
    'Every placed chest/barrel should have a block_position_data LootTable entry'
  );

  let foundBoss = false;
  let foundDungeon = false;
  let foundSupply = false;

  for (const entry of entries) {
    const be = entry.block_entity_data;
    assert.ok(be, 'block_entity_data missing');
    assert.ok(be.id === 'Chest' || be.id === 'Barrel', `Unexpected block entity id: ${be.id}`);
    assert.equal(typeof be.LootTable, 'string');
    assert.equal(be.LootTableSeed, 0);
    if (be.LootTable === getDungeonLootTablePath('boss', 'hard')) foundBoss = true;
    if (be.LootTable === getDungeonLootTablePath('dungeon', 'hard')) foundDungeon = true;
    if (be.LootTable === getDungeonLootTablePath('supply', 'hard')) foundSupply = true;
  }

  assert.ok(foundBoss, 'Expected at least one boss vault chest LootTable');
  assert.ok(foundDungeon, 'Expected at least one dungeon room chest LootTable');
  assert.ok(foundSupply, 'Expected at least one supply barrel/chest LootTable');
});

test('generateDifficultyLootTables produces valid Bedrock JSON scaled across all 4 difficulties', () => {
  const difficulties: DungeonDifficulty[] = ['easy', 'normal', 'hard', 'hardcore'];
  const bossItemSets: Record<DungeonDifficulty, Set<string>> = {
    easy: new Set(),
    normal: new Set(),
    hard: new Set(),
    hardcore: new Set(),
  };

  for (const diff of difficulties) {
    const files = generateDifficultyLootTables(diff);
    assert.equal(files.length, 3);
    const preview = getDifficultyLootPreview(diff);
    assert.equal(preview.length, 3);

    for (const file of files) {
      const parsed = JSON.parse(file.content) as {
        pools: { rolls: { min: number; max: number }; entries: { type: string; name: string; weight: number }[] }[];
      };
      assert.ok(Array.isArray(parsed.pools) && parsed.pools.length > 0);
      for (const pool of parsed.pools) {
        assert.ok(pool.rolls.min >= 1 && pool.rolls.max >= pool.rolls.min);
        assert.ok(pool.entries.length >= 3);
        for (const e of pool.entries) {
          assert.equal(e.type, 'item');
          assert.ok(e.name.startsWith('minecraft:'));
          assert.ok(e.weight > 0);
          if (file.tier === 'boss') bossItemSets[diff].add(e.name);
        }
      }
    }
  }

  // Easy favors starter food/iron; Hardcore boss vault drops endgame trophy loot
  assert.ok(bossItemSets.easy.has('minecraft:iron_chestplate'));
  assert.ok(!bossItemSets.easy.has('minecraft:totem_of_undying'));
  assert.ok(bossItemSets.hardcore.has('minecraft:totem_of_undying'));
  assert.ok(bossItemSets.hardcore.has('minecraft:netherite_ingot'));
});

test('buildAutoDungeonMcPack bundles .mcstructure with NBT loot and all 3 loot_tables JSON files', async () => {
  const { pack, dungeon } = await buildAutoDungeonMcPack({
    seed: 98765,
    difficulty: 'hardcore',
    theme: 'obsidian_sanctum',
  });
  const zip = await JSZip.loadAsync(pack.bytes);
  const paths = Object.keys(zip.files);

  assert.ok(paths.includes('manifest.json'));
  assert.ok(paths.includes('loot_tables/chests/bwg_dungeon_hardcore.json'));
  assert.ok(paths.includes('loot_tables/chests/bwg_boss_hardcore.json'));
  assert.ok(paths.includes('loot_tables/chests/bwg_supply_hardcore.json'));

  const structPath = paths.find((p) => p.endsWith('.mcstructure'));
  assert.ok(structPath, 'Expected .mcstructure inside dungeon .mcpack');
  const structBytes = await zip.file(structPath)!.async('uint8array');
  const decoded = decodeMcStructure(structBytes);
  assert.equal(Object.keys(decoded.blockPositionData).length, dungeon.chestPlacements.length);
});

test('buildWholeWorldPack includes auto_dungeon variants, loot tables, and embedded NBT chest loot', async () => {
  const pack = await buildWholeWorldPack({
    templateId: 'emerald_valley',
    difficulty: 'hard',
    seed: 55123,
    allBiomes: true,
    rarity: 'balanced',
    includeTrees: true,
    includeStructures: true,
    includeDungeons: true,
    includeSkyIslands: true,
    includeLoot: true,
  });
  const zip = await JSZip.loadAsync(pack.bytes);
  const paths = Object.keys(zip.files);

  assert.ok(paths.includes('loot_tables/chests/bwg_dungeon_hard.json'));
  assert.ok(paths.includes('loot_tables/chests/bwg_boss_hard.json'));
  assert.ok(paths.includes('loot_tables/chests/bwg_supply_hard.json'));

  for (const id of ['auto_dungeon_ruins', 'auto_dungeon_crypt', 'auto_dungeon_sanctum']) {
    assert.ok(paths.includes(`structures/bwg/${id}.mcstructure`), `Missing structure ${id}`);
    assert.ok(paths.includes(`features/${id}_feature.json`), `Missing feature ${id}`);
    assert.ok(paths.includes(`feature_rules/${id}_rule.json`), `Missing feature rule ${id}`);
  }

  const sanctumBytes = await zip
    .file('structures/bwg/auto_dungeon_sanctum.mcstructure')!
    .async('uint8array');
  const sanctumDecoded = decodeMcStructure(sanctumBytes);
  const beEntries = Object.values(sanctumDecoded.blockPositionData);
  assert.ok(beEntries.length >= 6, 'Auto dungeon sanctum should have multiple looted chests');
  assert.ok(
    beEntries.some((e) => e.block_entity_data?.LootTable === 'loot_tables/chests/bwg_boss_hard.json'),
    'Sanctum should embed boss loot table'
  );
});

test('buildCustomWorldMcPack embeds difficulty loot tables in single-region export', async () => {
  const { pack } = await buildCustomWorldMcPack({
    ...DEFAULT_CUSTOM_WORLD_CONFIG,
    size: 64,
    difficulty: 'normal',
    includeLoot: true,
  });
  const zip = await JSZip.loadAsync(pack.bytes);
  const paths = Object.keys(zip.files);
  assert.ok(paths.includes('loot_tables/chests/bwg_dungeon_normal.json'));
  assert.ok(paths.includes('loot_tables/chests/bwg_boss_normal.json'));
  assert.ok(paths.includes('loot_tables/chests/bwg_supply_normal.json'));
});
