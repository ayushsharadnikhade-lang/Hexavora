import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { buildWholeWorldPack, type WholeWorldOptions } from './wholeWorldPack';

const BASE_OPTS: WholeWorldOptions = {
  templateId: 'emerald_valley',
  difficulty: 'normal',
  seed: 42071,
  allBiomes: true,
  rarity: 'balanced',
  includeTrees: true,
  includeStructures: true,
  includeDungeons: true,
  includeSkyIslands: true,
  includeLoot: true,
};

test('buildWholeWorldPack exports valid infinite Bedrock features, feature_rules, and structures across all biomes', async () => {
  const pack = await buildWholeWorldPack(BASE_OPTS, 'universal');
  assert.ok(pack.bytes.byteLength > 2000);
  assert.ok(pack.filename.endsWith('.mcpack') && pack.filename.includes('whole_world'));
  assert.equal(pack.featureCount, 15, 'Expected all 15 modular landmarks (including 3 auto dungeons) in all-biomes mode');

  const zip = await JSZip.loadAsync(pack.bytes);
  const paths = Object.keys(zip.files);

  assert.ok(paths.includes('manifest.json'));
  assert.ok(paths.includes('WORLD_GUIDE.txt'));
  assert.ok(paths.some((p) => p.endsWith('_start.mcfunction')));

  // Every feature must have a matching .mcstructure, features/*.json, and feature_rules/*.json
  for (const feat of pack.features) {
    const structPath = `structures/${pack.namespace}/${feat.id}.mcstructure`;
    const featPath = `features/${feat.id}_feature.json`;
    const rulePath = `feature_rules/${feat.id}_rule.json`;

    assert.ok(paths.includes(structPath), `Missing ${structPath}`);
    assert.ok(paths.includes(featPath), `Missing ${featPath}`);
    assert.ok(paths.includes(rulePath), `Missing ${rulePath}`);

    const featJson = JSON.parse(await zip.file(featPath)!.async('string'));
    assert.equal(featJson.format_version, '1.13.0');
    assert.equal(
      featJson['minecraft:structure_template_feature'].structure_name,
      `${pack.namespace}:${feat.id}`
    );

    const ruleJson = JSON.parse(await zip.file(rulePath)!.async('string'));
    assert.equal(ruleJson.format_version, '1.13.0');
    assert.equal(
      ruleJson['minecraft:feature_rules'].description.places_feature,
      `${pack.namespace}:${feat.id}_feature`
    );
    assert.ok(ruleJson['minecraft:feature_rules'].distribution.scatter_chance.denominator >= 8);
  }
});

test('whole-world pack scales spawn rarity and respects focused biome mode and toggles', async () => {
  const easyAbundant = await buildWholeWorldPack({
    ...BASE_OPTS,
    difficulty: 'easy',
    rarity: 'abundant',
  });
  const hardcoreRare = await buildWholeWorldPack({
    ...BASE_OPTS,
    difficulty: 'hardcore',
    rarity: 'rare',
  });

  const easyTower = easyAbundant.features.find((f) => f.id === 'watchtower_camp')!;
  const hcTower = hardcoreRare.features.find((f) => f.id === 'watchtower_camp')!;
  const easyDenom = Number(easyTower.chanceText.match(/\d+/g)![1]);
  const hcDenom = Number(hcTower.chanceText.match(/\d+/g)![1]);
  assert.ok(easyDenom < hcDenom, `Easy abundant (${easyDenom}) should spawn more often than Hardcore rare (${hcDenom})`);

  const canyonOnly = await buildWholeWorldPack({
    ...BASE_OPTS,
    allBiomes: false,
    templateId: 'crimson_canyon',
    includeSkyIslands: false,
  });
  assert.ok(canyonOnly.features.some((f) => f.id === 'mesa_pyramid'));
  assert.ok(!canyonOnly.features.some((f) => f.id === 'harbor_lighthouse'));
  assert.ok(!canyonOnly.features.some((f) => f.id === 'sky_shrine_island'));
});
