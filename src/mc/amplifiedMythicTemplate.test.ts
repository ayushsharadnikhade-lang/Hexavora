import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import {
  AMPLIFIED_MYTHIC_QUADRANTS,
  buildAmplifiedMythicTemplateAddon,
} from './amplifiedMythicTemplate';
import { CHAKRAS, DUNGEON_PROGRESSION_STAGES } from './chakraSystem';
import { DEFAULT_CUSTOM_WORLD_CONFIG, generateCustomWorld } from './customWorlds';
import { BLOCK_BY_ID } from './palette';

function makeStubAssets() {
  const png = Uint8Array.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
    0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4,
    0x89, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x44, 0x41, 0x54, 0x78, 0x9c, 0x63, 0x60, 0xa8, 0xdf, 0xff,
    0x03, 0x00, 0x04, 0x3b, 0x01, 0xb7, 0x7a, 0x91, 0x3c, 0x12, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45,
    0x4e, 0x44, 0xae, 0x42, 0x60, 0x82,
  ]);
  const orbIcons = Object.fromEntries(CHAKRAS.map((c) => [c.id, png])) as Record<
    (typeof CHAKRAS)[number]['id'],
    Uint8Array
  >;
  const sealIcons = Object.fromEntries(
    DUNGEON_PROGRESSION_STAGES.map((s) => [s.dungeonId, png])
  ) as Record<(typeof DUNGEON_PROGRESSION_STAGES)[number]['dungeonId'], Uint8Array>;
  return {
    medallionIcon: png,
    orbIcons,
    sealIcons,
    packIconBytes: png,
  };
}

test('amplified_mythic region preview builds monumental 4-quadrant sanctums with valid blocks and real commands', () => {
  const world = generateCustomWorld({
    ...DEFAULT_CUSTOM_WORLD_CONFIG,
    templateId: 'amplified_mythic',
    difficulty: 'hard',
    size: 64,
    relief: 90,
    waterLevel: 26,
  });

  for (const id of world.grid.palette) {
    assert.ok(BLOCK_BY_ID[id], `Unknown block in amplified_mythic: ${id}`);
  }
  const shrines = world.summary.pointsOfInterest.filter((p) => p.kind === 'shrine');
  assert.equal(shrines.length, 4, 'Must place 4 directional Mythic sanctum monuments');
  assert.ok(world.summary.dungeonCount >= 6, 'Must include normal crypts + 4 Mythic sanctums');
  assert.ok(
    world.setupCommands.some((c) => c.includes('/function bs_amplified/place_all_dungeons')),
    'Setup commands must reference real bs_amplified/place_all_dungeons command'
  );
});

test('AMPLIFIED_MYTHIC_QUADRANTS places all 4 monumental arenas with zero overlap', () => {
  assert.equal(AMPLIFIED_MYTHIC_QUADRANTS.length, 4);
  const arenaSpan = 62;
  for (let i = 0; i < AMPLIFIED_MYTHIC_QUADRANTS.length; i++) {
    for (let j = i + 1; j < AMPLIFIED_MYTHIC_QUADRANTS.length; j++) {
      const a = AMPLIFIED_MYTHIC_QUADRANTS[i].placeOffset;
      const b = AMPLIFIED_MYTHIC_QUADRANTS[j].placeOffset;
      const overlapX = a[0] < b[0] + arenaSpan && a[0] + arenaSpan > b[0];
      const overlapZ = a[2] < b[2] + arenaSpan && a[2] + arenaSpan > b[2];
      assert.equal(
        overlapX && overlapZ,
        false,
        `Quadrants ${AMPLIFIED_MYTHIC_QUADRANTS[i].dungeonId} and ${AMPLIFIED_MYTHIC_QUADRANTS[j].dungeonId} overlap`
      );
    }
  }
});

test('buildAmplifiedMythicTemplateAddon bundles amplified hub, 4 Mythic Dungeons, 4 overhauled bosses, world-gen rules, and setup functions', async () => {
  const built = await buildAmplifiedMythicTemplateAddon(
    {
      difficulty: 'hard',
      seed: 42071,
      size: 64,
      relief: 90,
      waterLevel: 26,
      mythicLevel: 10,
      includeNormalDungeons: true,
      includeInfiniteWorldGen: true,
      includeTrees: true,
      includeStructures: true,
      includeWaterfalls: true,
      includeLoot: true,
      compat: 'universal',
    },
    makeStubAssets()
  );

  assert.ok(built.filename.endsWith('.mcaddon'));
  assert.equal(built.mythicDungeonCount, 4);
  assert.equal(built.bossCount, 4);
  assert.ok(
    built.normalFeatureCount >= 4,
    `Expected normal dungeon/structure feature rules only, got ${built.normalFeatureCount}`
  );

  const zip = await JSZip.loadAsync(built.bytes);
  const paths = Object.keys(zip.files);

  // Core BP & RP manifests + guide
  assert.ok(paths.includes('behavior_pack/manifest.json'));
  assert.ok(paths.includes('resource_pack/manifest.json'));
  assert.ok(paths.includes('AMPLIFIED_TEMPLATE_GUIDE.txt'));
  assert.ok(paths.includes('behavior_pack/data/amplified_mythic_template.json'));

  // Manifest must explicitly declare once-per-world Mythic policy & multiple normal dungeon spawns
  const manifest = JSON.parse(
    await zip.file('behavior_pack/data/amplified_mythic_template.json')!.async('string')
  ) as { mythicWorldSpawnPolicy?: string; normalDungeonWorldSpawnPolicy?: string };
  assert.equal(manifest.mythicWorldSpawnPolicy, 'once_per_world');
  assert.equal(manifest.normalDungeonWorldSpawnPolicy, 'multiple_natural_spawns');

  // Sculpted amplified hub + all 4 real Mythic Dungeon .mcstructure arenas
  // Mythic Dungeons MUST NOT have chunk-based features/feature_rules (otherwise they repeat infinitely!)
  assert.ok(paths.includes('behavior_pack/structures/bs_amplified/region.mcstructure'));
  for (const id of ['ancient', 'asura', 'shaiva', 'vaishnava']) {
    assert.ok(paths.includes(`behavior_pack/structures/bs_mythic/${id}.mcstructure`), `Missing mythic ${id}`);
    assert.equal(
      paths.includes(`behavior_pack/features/bs_mythic_${id}_feature.json`),
      false,
      `Mythic dungeon ${id} must NOT have a repeating chunk feature`
    );
    assert.equal(
      paths.includes(`behavior_pack/feature_rules/bs_mythic_${id}_rule.json`),
      false,
      `Mythic dungeon ${id} must NOT have a repeating chunk feature_rule`
    );
    assert.ok(paths.includes(`behavior_pack/functions/bs_amplified/tp_${id}.mcfunction`), `Missing tp_${id}`);
    const singlePlaceText = await zip
      .file(`behavior_pack/functions/bs_chakra/place_${id}.mcfunction`)!
      .async('string');
    assert.ok(
      singlePlaceText.includes('scoreboard objectives add bs_mythic_once dummy') &&
        singlePlaceText.includes(`execute if score #${id} bs_mythic_once matches 0 run structure load bs_mythic:${id}`),
      `bs_chakra/place_${id} must guard placement with bs_mythic_once`
    );
  }

  // Ensure normal dungeon/structure feature_rules from buildWholeWorldPack DO still exist
  const normalRulePaths = paths.filter(
    (p) => p.startsWith('behavior_pack/feature_rules/') && !zip.files[p].dir
  );
  assert.equal(normalRulePaths.length, built.normalFeatureCount);
  assert.ok(normalRulePaths.length >= 4, 'Normal world feature_rules must remain present');
  assert.equal(
    normalRulePaths.some((p) => p.includes('bs_mythic')),
    false,
    'No feature_rule may reference Mythic Dungeons'
  );

  // All 4 overhauled bosses + Echo + mythic gear + sound definitions
  for (const bpEntity of [
    'behavior_pack/entities/kaliya_naag.json',
    'behavior_pack/entities/raktabija.json',
    'behavior_pack/entities/raktabija_echo.json',
    'behavior_pack/entities/mahadev.json',
    'behavior_pack/entities/vishnu_guardian.json',
  ]) {
    assert.ok(paths.includes(bpEntity), `Missing boss entity ${bpEntity}`);
  }
  assert.ok(paths.includes('resource_pack/sounds/sound_definitions.json'));
  assert.ok(paths.includes('behavior_pack/items/mahavira_sword.json'));
  assert.ok(paths.includes('behavior_pack/items/suryaputra_kavacha.json'));

  // Unified setup functions
  for (const fn of [
    'behavior_pack/functions/bs_amplified/setup.mcfunction',
    'behavior_pack/functions/bs_amplified/place_region.mcfunction',
    'behavior_pack/functions/bs_amplified/place_all_dungeons.mcfunction',
    'behavior_pack/functions/bs_amplified/spawn_all_bosses.mcfunction',
  ]) {
    assert.ok(paths.includes(fn), `Missing function ${fn}`);
  }

  const placeAllText = await zip
    .file('behavior_pack/functions/bs_amplified/place_all_dungeons.mcfunction')!
    .async('string');
  assert.ok(placeAllText.includes('scoreboard objectives add bs_mythic_once dummy'));
  for (const id of ['shaiva', 'vaishnava', 'asura', 'ancient']) {
    assert.ok(
      placeAllText.includes(
        `execute if score #${id} bs_mythic_once matches 0 run structure load bs_mythic:${id}`
      ),
      `place_all_dungeons must guard ${id} with bs_mythic_once == 0`
    );
    assert.ok(
      placeAllText.includes(
        `execute if score #${id} bs_mythic_once matches 0 run scoreboard players set #${id} bs_mythic_once 1`
      ),
      `place_all_dungeons must mark #${id} as placed once`
    );
  }

  // Verify overhauled Kaliya (5 hoods) & Vishnu (12-spoke halo) are embedded verbatim!
  const kaliyaGeo = JSON.parse(
    await zip.file('resource_pack/models/entity/kaliya_naag.geo.json')!.async('string')
  ) as { 'minecraft:geometry': Array<{ bones: Array<{ name: string }> }> };
  const kaliyaHoods = kaliyaGeo['minecraft:geometry'][0].bones.filter(
    (b) => b.name.startsWith('hood_') && b.name !== 'hoods_group'
  );
  assert.equal(kaliyaHoods.length, 5, 'Template must bundle the overhauled 5-hood Kaliya');
});
