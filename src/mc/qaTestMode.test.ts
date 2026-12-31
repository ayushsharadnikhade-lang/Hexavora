import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import {
  buildQaArenaStructureBytes,
  buildQaModeScriptSection,
  buildQaReportTemplateText,
  QA_ARENA_SIZE,
  QA_ARENA_ZONES,
  QA_ARMOUR_CHECKLIST,
  QA_BOSS_ANIM_PREVIEW_SPEC,
  QA_DEV_TAG,
  QA_FUNCTION_LIST,
  QA_LIGHTING_SCENARIOS,
  QA_MULTIPLAYER_CHECKLIST,
  QA_PLAYER_ANIM_CHECKLIST,
  QA_PREVIEW_TAG,
} from './qaTestMode';
import { decodeMcStructure } from './nbt';
import {
  buildChakraMcAddon,
  DEFAULT_CHAKRA_CONFIG,
  type ChakraAssets,
  type ChakraId,
} from './chakraSystem';
import { buildAmplifiedMythicTemplateAddon } from './amplifiedMythicTemplate';
import { KALIYA_ENTITY_ID } from './kaliyaNaag';
import { RAKTABIJA_ENTITY_ID } from './raktabija';
import { MAHADEV_ENTITY_ID } from './mahadev';
import { VISHNU_ENTITY_ID } from './vishnu';

function makeStubAssets(): ChakraAssets {
  const png = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const ids: ChakraId[] = ['root', 'sacral', 'solar', 'heart', 'throat', 'third_eye', 'crown'];
  return {
    orbIcons: Object.fromEntries(ids.map((id) => [id, png])) as Record<ChakraId, Uint8Array>,
    medallionIcon: png,
    suryaputraArmourTexture: png,
  };
}

test('QA Test Arena builds valid 48x14x48 Bedrock .mcstructure with all 6 zones cleanly inside bounds', () => {
  const bytes = buildQaArenaStructureBytes();
  const decoded = decodeMcStructure(bytes);
  assert.deepEqual(decoded.size, QA_ARENA_SIZE);
  assert.equal(QA_ARENA_ZONES.length, 6);

  for (const zone of QA_ARENA_ZONES) {
    const [x, y, z] = zone.localOffset;
    assert.ok(x >= 1 && x < QA_ARENA_SIZE[0] - 1, `Zone ${zone.id} X out of bounds`);
    assert.ok(y >= 1 && y < QA_ARENA_SIZE[1] - 1, `Zone ${zone.id} Y out of bounds`);
    assert.ok(z >= 1 && z < QA_ARENA_SIZE[2] - 1, `Zone ${zone.id} Z out of bounds`);
  }

  for (const expectedBlock of ['minecraft:water', 'minecraft:ladder', 'minecraft:glowstone', 'minecraft:sea_lantern', 'minecraft:obsidian', 'minecraft:gold_block']) {
    assert.ok(
      decoded.palette.some((p) => p.name === expectedBlock),
      `QA arena missing key block: ${expectedBlock}`
    );
  }
});

test('QA checklists cover every required test item and never pre-mark unexecuted checks as PASS', () => {
  assert.equal(QA_PLAYER_ANIM_CHECKLIST.length, 15);
  assert.equal(QA_ARMOUR_CHECKLIST.length, 13);
  assert.equal(QA_LIGHTING_SCENARIOS.length, 10);
  assert.equal(QA_MULTIPLAYER_CHECKLIST.length, 9);

  for (const item of [
    ...QA_PLAYER_ANIM_CHECKLIST,
    ...QA_ARMOUR_CHECKLIST,
    ...QA_LIGHTING_SCENARIOS,
    ...QA_MULTIPLAYER_CHECKLIST,
  ]) {
    assert.notEqual(item.defaultStatus, 'PASS', `Unexecuted item must not default to PASS: ${item.id}`);
  }

  // Exact 4 existing boss IDs with 9 preview animation states each (no duplicate entities)
  assert.deepEqual(
    QA_BOSS_ANIM_PREVIEW_SPEC.map((b) => b.entityId),
    [KALIYA_ENTITY_ID, RAKTABIJA_ENTITY_ID, MAHADEV_ENTITY_ID, VISHNU_ENTITY_ID]
  );
  for (const boss of QA_BOSS_ANIM_PREVIEW_SPEC) {
    assert.equal(boss.states.length, 9, `${boss.displayName} must expose all 9 preview states`);
  }

  // QA script section adds zero repeating timers and zero duplicate event listeners
  const qaScript = buildQaModeScriptSection();
  assert.equal(qaScript.includes('runInterval'), false, 'QA mode must not add repeating timers');
  assert.equal(qaScript.includes('scriptEventReceive.subscribe'), false, 'QA mode must reuse existing listener');
  assert.ok(qaScript.includes(QA_DEV_TAG) && qaScript.includes(QA_PREVIEW_TAG));
  assert.ok(qaScript.includes('MANUAL CHECK REQUIRED'));

  const templateText = buildQaReportTemplateText();
  assert.ok(templateText.includes('Graphics Mode'));
  assert.ok(templateText.includes('Second Client (Multiplayer)'));
});

test('Both standalone Chakras addon & Amplified Mythic Template bundle optional QA Mode cleanly', async () => {
  const assets = makeStubAssets();
  const built = await buildChakraMcAddon(DEFAULT_CHAKRA_CONFIG, assets);
  const zip = await JSZip.loadAsync(built.bytes);

  assert.ok(zip.file('behavior_pack/structures/bs_qa/test_arena.mcstructure'));
  assert.ok(zip.file('QA_TEST_GUIDE_AND_REPORT_TEMPLATE.txt'));
  for (const fn of QA_FUNCTION_LIST) {
    assert.ok(zip.file(`behavior_pack/functions/${fn}.mcfunction`), `Missing QA function: ${fn}`);
  }

  // Confirm all 4 boss loops skip bs_qa_preview entities and exactly 1 scriptEventReceive listener exists
  const script = await zip.file('behavior_pack/scripts/main.js')!.async('string');
  const listenerMatches = script.match(/scriptEventReceive\.subscribe/g) ?? [];
  assert.equal(listenerMatches.length, 1, 'Must keep exactly ONE scriptEventReceive listener');
  const guardMatches = script.match(/hasTag\("bs_qa_preview"\)/g) ?? [];
  assert.equal(guardMatches.length, 4, 'All 4 boss monitor loops must ignore bs_qa_preview entities');

  // Verify Amplified Mythic Template inherits QA mode automatically
  const tpl = await buildAmplifiedMythicTemplateAddon(
    {
      packName: 'QA Template Test',
      difficulty: 'hard',
      seed: 99,
      size: 64,
      relief: 90,
      waterLevel: 26,
      mythicLevel: 1,
      includeNormalDungeons: true,
      includeInfiniteWorldGen: true,
      includeTrees: true,
      includeStructures: true,
      includeWaterfalls: true,
      includeLoot: true,
      compat: 'universal',
    },
    assets
  );
  const tZip = await JSZip.loadAsync(tpl.bytes);
  assert.ok(tZip.file('behavior_pack/structures/bs_qa/test_arena.mcstructure'));
  assert.ok(tZip.file('behavior_pack/functions/bs_qa/enable_dev.mcfunction'));
  assert.ok(tZip.file('QA_TEST_GUIDE_AND_REPORT_TEMPLATE.txt'));
});
