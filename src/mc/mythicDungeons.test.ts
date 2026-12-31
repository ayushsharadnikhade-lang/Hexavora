import assert from 'node:assert/strict';
import test from 'node:test';
import JSZip from 'jszip';
import { decodeMcStructure } from './nbt';
import {
  buildMythicDungeon,
  buildMythicDungeonMcPack,
  generateAllMythicLootTables,
  getMythicLootTablePath,
  MYTHIC_DIFFICULTY_LEVELS,
  MYTHIC_DUNGEONS,
  MYTHIC_LEVELS,
  type MythicDungeonId,
} from './mythicDungeons';

const ALL_IDS: MythicDungeonId[] = ['shaiva', 'vaishnava', 'asura', 'ancient'];

test('all 4 Mythic Dungeons fit Bedrock 64x64x256 cap across levels 1, 5, and 10 with rich palettes', () => {
  assert.equal(MYTHIC_DUNGEONS.length, 4);
  assert.equal(MYTHIC_DIFFICULTY_LEVELS.length, 10);

  for (const id of ALL_IDS) {
    const lv1 = buildMythicDungeon({ id, level: 1, includeLoot: true });
    const lv5 = buildMythicDungeon({ id, level: 5, includeLoot: true });
    const lv10 = buildMythicDungeon({ id, level: 10, includeLoot: true });

    for (const built of [lv1, lv5, lv10]) {
      const { grid } = built;
      assert.ok(grid.sizeX <= 64 && grid.sizeZ <= 64 && grid.sizeY <= 256, `${id} lv${built.level} exceeds cap`);
      assert.ok(grid.blockCount > 9000, `${id} lv${built.level} expected detailed build, got ${grid.blockCount}`);
      assert.ok(grid.palette.length >= 12, `${id} lv${built.level} expected varied palette`);
      assert.ok(!grid.palette.includes('minecraft:air'), `${id} must store air as -1`);
      assert.ok(grid.cells.some((c) => c === -1), `${id} must contain hollow interior air`);
    }

    // Progressive difficulty scaling: Lv.10 physically fortifies & adds more loot than Lv.1!
    assert.ok(lv10.grid.blockCount > lv1.grid.blockCount, `${id} Lv.10 must fortify beyond Lv.1`);
    assert.ok(lv10.chestPlacements.length > lv1.chestPlacements.length, `${id} Lv.10 must reward more chests`);
    assert.equal(lv1.bossChestCount, 2);
    assert.equal(lv10.bossChestCount, 5);
    assert.equal(lv1.chestPlacements.length, 6);
    assert.equal(lv10.chestPlacements.length, 13);
  }
});

test('all 4 Mythic Dungeons contain sharp signature landmarks from reference artwork', () => {
  const shaiva = buildMythicDungeon({ id: 'shaiva', level: 10 }).grid;
  assert.ok(shaiva.counts['minecraft:snow'] > 120, 'Shaiva needs crisp snow peaks');
  assert.ok(shaiva.counts['minecraft:calcite'] > 80, 'Shaiva needs sharp calcite trim contrast');
  assert.ok(shaiva.counts['minecraft:water'] > 15, 'Shaiva needs twin waterfalls & plunge pools');
  assert.ok(shaiva.counts['minecraft:sea_lantern'] > 30, 'Shaiva needs cyan glow accents');

  const vaishnava = buildMythicDungeon({ id: 'vaishnava', level: 10 }).grid;
  assert.ok(vaishnava.counts['minecraft:gold_block'] > 250, 'Vaishnava needs golden citadel & Chakra');
  assert.ok(vaishnava.counts['minecraft:oxidized_copper'] > 30, 'Vaishnava needs royal copper contrast');
  assert.ok(vaishnava.counts['minecraft:water'] > 100, 'Vaishnava needs reflecting lotus basin');

  const asura = buildMythicDungeon({ id: 'asura', level: 10 }).grid;
  assert.ok(asura.counts['minecraft:obsidian'] > 250, 'Asura needs obsidian fortress');
  assert.ok(asura.counts['minecraft:magma'] > 50, 'Asura needs molten cascade & fissures');
  assert.ok(asura.counts['minecraft:iron_bars'] > 20, 'Asura needs heavy chains on floating towers');

  const ancient = buildMythicDungeon({ id: 'ancient', level: 10 }).grid;
  assert.ok(ancient.counts['minecraft:crying_obsidian'] > 100, 'Ancient needs crying obsidian ruins');
  assert.ok(ancient.counts['minecraft:amethyst_block'] > 60, 'Ancient needs amethyst monoliths & dome rings');
  assert.ok(ancient.counts['minecraft:iron_bars'] > 20, 'Ancient needs chained obelisks');
});

test('all 30 loot tables (10 levels × 3 tiers) scale monotonically in rolls & rewards', () => {
  const all = generateAllMythicLootTables();
  assert.equal(all.length, 30);

  const lv1Boss = all.find((t) => t.path === getMythicLootTablePath('boss', 1))!;
  const lv10Boss = all.find((t) => t.path === getMythicLootTablePath('boss', 10))!;
  assert.ok(lv10Boss.json.pools[0].rolls.max > lv1Boss.json.pools[0].rolls.max);
  assert.ok(lv10Boss.json.pools[0].entries.some((e) => e.name === 'minecraft:nether_star'));
  assert.ok(lv10Boss.json.pools[0].entries.some((e) => e.name === 'minecraft:netherite_ingot'));
  assert.ok(!lv1Boss.json.pools[0].entries.some((e) => e.name === 'minecraft:nether_star'));

  for (const lv of MYTHIC_LEVELS) {
    assert.ok(all.some((t) => t.path === getMythicLootTablePath('boss', lv)));
    assert.ok(all.some((t) => t.path === getMythicLootTablePath('dungeon', lv)));
    assert.ok(all.some((t) => t.path === getMythicLootTablePath('supply', lv)));
  }
});

test('buildMythicDungeonMcPack bundles all 30 loot tables, tier manifest, NBT LootTables & zero bosses', async () => {
  const { pack, dungeon } = await buildMythicDungeonMcPack(
    { id: 'shaiva', level: 8, includeLoot: true },
    'universal'
  );

  assert.equal(pack.tileCount, 1);
  const zip = await JSZip.loadAsync(pack.bytes);
  const paths = Object.keys(zip.files).filter((p) => !zip.files[p].dir);

  assert.ok(paths.every((p) => !p.includes('/entities/')), 'Must not spawn bosses yet');
  assert.ok(!dungeon.grid.palette.includes('minecraft:mob_spawner'));

  // All 30 loot tables (Lv.1–10 × 3 tiers) must be bundled in ONE single pack
  for (const lv of MYTHIC_LEVELS) {
    assert.ok(zip.file(getMythicLootTablePath('boss', lv)), `Missing boss lv${lv} loot table`);
    assert.ok(zip.file(getMythicLootTablePath('dungeon', lv)), `Missing dungeon lv${lv} loot table`);
    assert.ok(zip.file(getMythicLootTablePath('supply', lv)), `Missing supply lv${lv} loot table`);
  }
  assert.ok(zip.file('data/shaiva_mythic_tiers.json'), 'Missing boss-ready 10-tier manifest');

  // Verify embedded LootTable NBT points to Level 8 inside decoded .mcstructure
  const structEntry = paths.find((p) => p.endsWith('.mcstructure'));
  assert.ok(structEntry);
  const rawBytes = await zip.file(structEntry!)!.async('uint8array');
  const decoded = decodeMcStructure(rawBytes);
  const entries = Object.values(decoded.blockPositionData);
  assert.equal(entries.length, dungeon.chestPlacements.length);
  assert.ok(
    entries.some((e) => e.block_entity_data?.LootTable === getMythicLootTablePath('boss', 8))
  );
});

test('includeLoot=false omits chests cleanly', () => {
  const empty = buildMythicDungeon({ id: 'ancient', level: 10, includeLoot: false });
  assert.equal(empty.chestPlacements.length, 0);
  assert.equal(empty.grid.counts['minecraft:chest'] ?? 0, 0);
});
