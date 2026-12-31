import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import {
  buildChakraMcAddon,
  canEnterDungeon,
  canSpawnMainBoss,
  CHAKRA_MEDALLION_ID,
  CHAKRA_MEDALLION_RECIPE,
  CHAKRAS,
  computeAlignmentStats,
  DEFAULT_CHAKRA_CONFIG,
  DUNGEON_PROGRESSION_ORDER,
  DUNGEON_PROGRESSION_STAGES,
  getAuraProfile,
  getEffectiveCooldownSec,
  getSequentialUpgradeRank,
  REQUIRED_BOSS_LEVEL,
  type ChakraAssets,
  type ChakraId,
} from './chakraSystem';
import { getMcItemIcon } from './mcItemIcons';

function makeDummyPng(): Uint8Array {
  return Uint8Array.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
    0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4,
    0x89, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x44, 0x41, 0x54, 0x78, 0x9c, 0x63, 0x60, 0xa0, 0x3c, 0xff,
    0x03, 0x00, 0x03, 0x09, 0x01, 0x01, 0x2c, 0x5d, 0x89, 0xa2, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45,
    0x4e, 0x44, 0xae, 0x42, 0x60, 0x82,
  ]);
}

function makeDummyAssets(): ChakraAssets {
  const png = makeDummyPng();
  const orbIcons = Object.fromEntries(CHAKRAS.map((c) => [c.id, png])) as Record<
    ChakraId,
    Uint8Array
  >;
  return {
    orbIcons,
    medallionIcon: png,
    sealIcons: {
      ancient: png,
      asura: png,
      shaiva: png,
      vaishnava: png,
    },
    packIconBytes: png,
  };
}

const ALL_CHAKRA_IDS: ChakraId[] = CHAKRAS.map((c) => c.id);

test('all 7 Chakras exist in exact body order with unique IDs and non-fallback recipe icons', () => {
  assert.deepEqual(ALL_CHAKRA_IDS, [
    'root',
    'sacral',
    'solar',
    'heart',
    'throat',
    'third_eye',
    'crown',
  ]);
  assert.equal(new Set(CHAKRAS.map((c) => c.itemId)).size, 7);
  assert.equal(new Set(CHAKRAS.map((c) => c.iconKey)).size, 7);

  for (const chakra of CHAKRAS) {
    assert.equal(chakra.recipePattern.length, 3);
    for (const row of chakra.recipePattern) {
      assert.equal(row.length, 3);
      for (const ch of row) {
        if (ch !== ' ') assert.ok(chakra.recipeKey[ch], `${chakra.id} missing key for "${ch}"`);
      }
    }
    for (const ingredient of Object.values(chakra.recipeKey)) {
      const icon = getMcItemIcon(ingredient);
      assert.equal(
        icon.isFallback,
        undefined,
        `${chakra.id} ingredient "${ingredient}" fell back to missing placeholder`
      );
    }
  }

  for (const ingredient of Object.values(CHAKRA_MEDALLION_RECIPE.key)) {
    const icon = getMcItemIcon(ingredient);
    assert.equal(
      icon.isFallback,
      undefined,
      `medallion ingredient "${ingredient}" fell back to missing placeholder`
    );
  }
});

test('sequential dungeon gate enforces 7 Chakras -> Ancient -> Asura -> Shaiva -> Vaishnava', () => {
  assert.deepEqual(DUNGEON_PROGRESSION_ORDER, ['ancient', 'asura', 'shaiva', 'vaishnava']);

  // Fewer than 7 Chakras locks every single dungeon
  const sixChakras = ALL_CHAKRA_IDS.slice(0, 6);
  for (const dungeonId of DUNGEON_PROGRESSION_ORDER) {
    assert.equal(canEnterDungeon(dungeonId, sixChakras, []), false);
    assert.equal(canEnterDungeon(dungeonId, sixChakras, ['ancient', 'asura', 'shaiva']), false);
  }

  // All 7 Chakras with zero seals unlocks ONLY Ancient
  assert.equal(canEnterDungeon('ancient', ALL_CHAKRA_IDS, []), true);
  assert.equal(canEnterDungeon('asura', ALL_CHAKRA_IDS, []), false);
  assert.equal(canEnterDungeon('shaiva', ALL_CHAKRA_IDS, []), false);
  assert.equal(canEnterDungeon('vaishnava', ALL_CHAKRA_IDS, []), false);

  // Out-of-order seals do NOT advance rank or unlock later gates
  assert.equal(getSequentialUpgradeRank(['asura']), 0);
  assert.equal(getSequentialUpgradeRank(['shaiva', 'vaishnava']), 0);
  assert.equal(canEnterDungeon('asura', ALL_CHAKRA_IDS, ['asura']), false);
  assert.equal(canEnterDungeon('shaiva', ALL_CHAKRA_IDS, ['asura']), false);

  // Claiming Ancient unlocks Asura only
  assert.equal(getSequentialUpgradeRank(['ancient']), 1);
  assert.equal(canEnterDungeon('asura', ALL_CHAKRA_IDS, ['ancient']), true);
  assert.equal(canEnterDungeon('shaiva', ALL_CHAKRA_IDS, ['ancient']), false);
  assert.equal(canEnterDungeon('vaishnava', ALL_CHAKRA_IDS, ['ancient']), false);

  // Claiming Ancient + Asura unlocks Shaiva only
  assert.equal(getSequentialUpgradeRank(['ancient', 'asura']), 2);
  assert.equal(canEnterDungeon('shaiva', ALL_CHAKRA_IDS, ['ancient', 'asura']), true);
  assert.equal(canEnterDungeon('vaishnava', ALL_CHAKRA_IDS, ['ancient', 'asura']), false);

  // Claiming Ancient + Asura + Shaiva unlocks Vaishnava
  assert.equal(getSequentialUpgradeRank(['ancient', 'asura', 'shaiva']), 3);
  assert.equal(canEnterDungeon('vaishnava', ALL_CHAKRA_IDS, ['ancient', 'asura', 'shaiva']), true);

  // Completing all 4 seals yields rank 4 (Supreme Rank V)
  assert.equal(getSequentialUpgradeRank(['ancient', 'asura', 'shaiva', 'vaishnava']), 4);
});

test('computeAlignmentStats scales monotonically across 0/7 -> 7/7 -> Rank II..V', () => {
  const snapshots = [
    computeAlignmentStats([], true, []),
    computeAlignmentStats(ALL_CHAKRA_IDS.slice(0, 4), true, []),
    computeAlignmentStats(ALL_CHAKRA_IDS, true, []),
    computeAlignmentStats(ALL_CHAKRA_IDS, true, ['ancient']),
    computeAlignmentStats(ALL_CHAKRA_IDS, true, ['ancient', 'asura']),
    computeAlignmentStats(ALL_CHAKRA_IDS, true, ['ancient', 'asura', 'shaiva']),
    computeAlignmentStats(ALL_CHAKRA_IDS, true, ['ancient', 'asura', 'shaiva', 'vaishnava']),
  ];

  for (let i = 1; i < snapshots.length; i++) {
    assert.ok(
      snapshots[i].totalDamagePct > snapshots[i - 1].totalDamagePct,
      `step ${i} damage should exceed step ${i - 1}`
    );
    assert.ok(
      snapshots[i].cooldownReductionPct >= snapshots[i - 1].cooldownReductionPct,
      `step ${i} CD cut should not decrease`
    );
    assert.ok(
      snapshots[i].bossReadinessLevel >= snapshots[i - 1].bossReadinessLevel,
      `step ${i} boss readiness should not decrease`
    );
  }

  assert.equal(snapshots[2].upgradeRank, 1);
  assert.equal(snapshots[2].nextGateDungeon, 'ancient');
  assert.equal(snapshots[6].upgradeRank, 5);
  assert.equal(snapshots[6].nextGateDungeon, 'complete');
  assert.equal(snapshots[6].cooldownReductionPct, 50);

  // Effective cooldown respects upgrade reduction and floor
  const crown = CHAKRAS[6];
  const baseCd = getEffectiveCooldownSec(crown, 1.0, 0);
  const upgradedCd = getEffectiveCooldownSec(crown, 1.0, 50);
  assert.ok(upgradedCd < baseCd);
  assert.ok(getEffectiveCooldownSec(CHAKRAS[1], 0.5, 50) >= 3);

  // Aura profile scales monotonically with rank-signature boss halos
  const auras = snapshots.map((s) => getAuraProfile(s));
  for (let i = 1; i < auras.length; i++) {
    assert.ok(auras[i].auraScore > auras[i - 1].auraScore);
  }
  assert.equal(auras[0].auraScore, 0);
  assert.equal(auras[4].showLightning, true); // Asura Rank III+
  assert.equal(auras[5].showCrescent, true); // Shaiva Rank IV
  assert.equal(auras[6].showSudarshana, true); // Vaishnava Rank V
  assert.equal(auras[6].auraScore, 100);
});

test('main boss spawn gate strictly requires completing Level 10 in every dungeon', () => {
  assert.equal(REQUIRED_BOSS_LEVEL, 10);
  for (let lvl = 0; lvl < 10; lvl++) {
    assert.equal(canSpawnMainBoss(lvl), false);
  }
  assert.equal(canSpawnMainBoss(10), true);
  assert.equal(canSpawnMainBoss(11), true);
});

test('buildChakraMcAddon emits ONE unified .mcaddon with Boss 01 (Kaliya Naag), Boss 02 (Raktabija + Echo), Boss 03 (Mahadev + Mahavira Sword), Lv.10 gate, EN/HI picker, 13 items, 4 structures, and 30 chest loot tables', async () => {
  const built = await buildChakraMcAddon(
    { ...DEFAULT_CHAKRA_CONFIG, includeMythicDungeons: true, enableCrafting: true },
    makeDummyAssets()
  );

  assert.match(built.filename, /\.mcaddon$/);
  assert.equal(built.chakraCount, 7);
  assert.equal(built.upgradeSealCount, 4);
  assert.equal(built.itemCount, 17);
  assert.equal(built.recipeCount, 8);
  assert.equal(built.dungeonStructureCount, 4);
  assert.equal(built.lootTableCount, 30);
  assert.equal(built.bossCount, 4);
  assert.deepEqual(built.languages, ['en', 'hi']);
  assert.equal(built.functionCount, 48);

  const zip = await JSZip.loadAsync(built.bytes);
  const paths = Object.keys(zip.files);
  const filePaths = paths.filter((p) => !zip.files[p].dir);

  // Manifests & script (@minecraft/server + @minecraft/server-ui)
  const bpManifest = JSON.parse(await zip.file('behavior_pack/manifest.json')!.async('string'));
  const rpManifest = JSON.parse(await zip.file('resource_pack/manifest.json')!.async('string'));
  assert.equal(bpManifest.format_version, 2);
  assert.equal(rpManifest.format_version, 2);
  assert.ok(
    bpManifest.dependencies.some(
      (d: { module_name?: string }) => d.module_name === '@minecraft/server'
    )
  );
  assert.ok(
    bpManifest.dependencies.some(
      (d: { module_name?: string }) => d.module_name === '@minecraft/server-ui'
    )
  );
  assert.ok(paths.includes('behavior_pack/scripts/main.js'));

  const scriptText = await zip.file('behavior_pack/scripts/main.js')!.async('string');
  assert.ok(scriptText.includes('bs_chakra:enter_ancient'));
  assert.ok(scriptText.includes('bs_chakra:enter_vaishnava'));
  assert.ok(scriptText.includes('bs_aura_level'));
  assert.ok(scriptText.includes('showAuraBanner'));
  assert.ok(scriptText.includes('minecraft:totem_particle'));
  assert.ok(scriptText.includes(CHAKRA_MEDALLION_ID));

  // Bilingual world-entry picker + Lv.10 boss gate + mandatory non-lethal endings (NO .kill()!)
  assert.ok(scriptText.includes('bs_lang'));
  assert.ok(scriptText.includes('ActionFormData'));
  assert.ok(scriptText.includes('bs_dungeon_progress'));
  assert.ok(scriptText.includes('REQUIRED_BOSS_LEVEL'));
  assert.ok(scriptText.includes('bs_chakra:complete_level_asura'));
  assert.ok(scriptText.includes('bs_chakra:complete_level_shaiva'));
  assert.ok(scriptText.includes('bs:enter_surrender'));
  assert.ok(scriptText.includes('bs:enter_blessing'));
  assert.ok(scriptText.includes('boss.remove()'));
  assert.equal(scriptText.includes('.kill('), false, 'Bosses must NEVER be killed normally');
  assert.ok(scriptText.includes('bs_boss_ancient_cleared'));
  assert.ok(scriptText.includes('bs_boss_asura_cleared'));
  assert.ok(scriptText.includes('bs_boss_shaiva_cleared'));
  assert.ok(scriptText.includes('bs_chakra:spawn_kaliya'));
  assert.ok(scriptText.includes('bs_chakra:spawn_raktabija'));
  assert.ok(scriptText.includes('bs_chakra:spawn_mahadev'));
  assert.ok(scriptText.includes('blocksmith:mahavira_sword'));
  assert.ok(scriptText.includes('cleanupRaktabijaEchoes'));
  assert.ok(scriptText.includes('bs_chakra:lang_hi'));
  // Regex escape inside emitted JS must keep literal backslash-dot
  assert.ok(scriptText.includes('replace(/\\.json$/, "")'));

  // All 13 items + matching textures
  for (const chakra of CHAKRAS) {
    assert.ok(paths.includes(`behavior_pack/items/chakra_${chakra.id}.json`));
    assert.ok(paths.includes(`resource_pack/textures/items/${chakra.iconKey}.png`));
    assert.ok(paths.includes(`behavior_pack/recipes/chakra_${chakra.id}.json`));
  }
  assert.ok(paths.includes('behavior_pack/items/chakra_medallion.json'));
  assert.ok(paths.includes('behavior_pack/recipes/chakra_medallion.json'));
  assert.ok(paths.includes('behavior_pack/items/mahavira_sword.json'));
  assert.ok(paths.includes('resource_pack/textures/items/blocksmith_mahavira_sword.png'));
  for (const stage of DUNGEON_PROGRESSION_STAGES) {
    assert.ok(paths.includes(`behavior_pack/items/chakra_upgrade_${stage.dungeonId}.json`));
    assert.ok(paths.includes(`resource_pack/textures/items/${stage.upgradeIconKey}.png`));
    assert.ok(paths.includes(`behavior_pack/structures/bs_mythic/${stage.dungeonId}.mcstructure`));
    assert.ok(paths.includes(`behavior_pack/functions/bs_chakra/enter_${stage.dungeonId}.mcfunction`));
  }

  // 30 mythic chest loot tables + 1 empty entity loot table + 16 mcfunctions
  const chestLootPaths = filePaths.filter((p) => p.startsWith('behavior_pack/loot_tables/chests/'));
  const fnPaths = filePaths.filter((p) => p.endsWith('.mcfunction'));
  assert.equal(chestLootPaths.length, 30);
  assert.ok(filePaths.includes('behavior_pack/loot_tables/entities/empty.json'));
  assert.equal(fnPaths.length, 48);
  assert.ok(filePaths.includes('behavior_pack/functions/bs_qa/enable_dev.mcfunction'));
  assert.ok(filePaths.includes('behavior_pack/structures/bs_qa/test_arena.mcstructure'));
  assert.ok(filePaths.includes('QA_TEST_GUIDE_AND_REPORT_TEMPLATE.txt'));
  assert.ok(filePaths.includes('behavior_pack/functions/bs_chakra/spawn_kaliya.mcfunction'));
  assert.ok(filePaths.includes('behavior_pack/functions/bs_chakra/spawn_raktabija.mcfunction'));
  assert.ok(filePaths.includes('behavior_pack/functions/bs_chakra/spawn_mahadev.mcfunction'));
  assert.ok(filePaths.includes('behavior_pack/functions/bs_chakra/spawn_vishnu.mcfunction'));
  assert.ok(filePaths.includes('behavior_pack/functions/bs_chakra/surya_tej.mcfunction'));
  assert.ok(filePaths.includes('behavior_pack/functions/bs_chakra/karna_kavach.mcfunction'));
  assert.ok(filePaths.includes('behavior_pack/functions/bs_chakra/daanveer_blessing.mcfunction'));
  assert.ok(filePaths.includes('behavior_pack/functions/bs_chakra/rath_chakra.mcfunction'));
  assert.ok(filePaths.includes('behavior_pack/functions/bs_chakra/solar_radiance.mcfunction'));
  assert.ok(filePaths.includes('behavior_pack/functions/bs_chakra/complete_level_ancient.mcfunction'));
  assert.ok(filePaths.includes('behavior_pack/functions/bs_chakra/complete_level_asura.mcfunction'));
  assert.ok(filePaths.includes('behavior_pack/functions/bs_chakra/complete_level_shaiva.mcfunction'));
  assert.ok(filePaths.includes('behavior_pack/functions/bs_chakra/complete_level_vaishnava.mcfunction'));
  assert.ok(filePaths.includes('behavior_pack/functions/bs_chakra/choose_lang.mcfunction'));
  assert.ok(filePaths.includes('behavior_pack/functions/bs_chakra/lang_en.mcfunction'));
  assert.ok(filePaths.includes('behavior_pack/functions/bs_chakra/lang_hi.mcfunction'));

  // Progression manifest reports Ancient (Kaliya), Asura (Raktabija) & Shaiva (Mahadev) enabled ONLY
  const progression = JSON.parse(
    await zip.file('behavior_pack/data/mythic_chakra_progression.json')!.async('string')
  );
  assert.equal(progression.bossesEnabled, true);
  assert.equal(progression.mainBossSpawnRule, 'after_level_10_complete');
  assert.equal(progression.requiredLevelToSpawnBoss, 10);
  assert.deepEqual(progression.bossesEnabledByDungeon, {
    ancient: true,
    asura: true,
    shaiva: true,
    vaishnava: true,
  });
  assert.deepEqual(progression.implementedBosses, [
    'bs:kaliya_naag',
    'bs:raktabija',
    'bs:mahadev',
    'bs:vishnu_guardian',
  ]);
  assert.equal(progression.mahadev.rewardWeapon.id, 'blocksmith:mahavira_sword');
  assert.deepEqual(progression.languages, ['en', 'hi']);
  assert.deepEqual(progression.progressionOrder, [
    'seven_chakras',
    'ancient',
    'asura',
    'shaiva',
    'vaishnava',
  ]);

  // All 4 mythic bosses + Raktabija Echo exist
  const entityFiles = filePaths.filter((p) => p.startsWith('behavior_pack/entities/')).sort();
  assert.deepEqual(entityFiles, [
    'behavior_pack/entities/kaliya_naag.json',
    'behavior_pack/entities/mahadev.json',
    'behavior_pack/entities/raktabija.json',
    'behavior_pack/entities/raktabija_echo.json',
    'behavior_pack/entities/vishnu_guardian.json',
  ]);

  // Matching resource pack files for Kaliya Naag, Raktabija + Echo, and Mahadev
  assert.ok(filePaths.includes('resource_pack/entity/kaliya_naag.entity.json'));
  assert.ok(filePaths.includes('resource_pack/models/entity/kaliya_naag.geo.json'));
  assert.ok(filePaths.includes('resource_pack/textures/entity/kaliya_naag.png'));
  assert.ok(filePaths.includes('resource_pack/animations/kaliya_naag.animation.json'));
  assert.ok(
    filePaths.includes('resource_pack/animation_controllers/kaliya_naag.animation_controllers.json')
  );
  assert.ok(
    filePaths.includes('resource_pack/render_controllers/kaliya_naag.render_controllers.json')
  );
  assert.ok(filePaths.includes('resource_pack/entity/raktabija.entity.json'));
  assert.ok(filePaths.includes('resource_pack/entity/raktabija_echo.entity.json'));
  assert.ok(filePaths.includes('resource_pack/models/entity/raktabija.geo.json'));
  assert.ok(filePaths.includes('resource_pack/models/entity/raktabija_echo.geo.json'));
  assert.ok(filePaths.includes('resource_pack/textures/entity/raktabija.png'));
  assert.ok(filePaths.includes('resource_pack/textures/entity/raktabija_echo.png'));
  assert.ok(filePaths.includes('resource_pack/animations/raktabija.animation.json'));
  assert.ok(filePaths.includes('resource_pack/animations/raktabija_echo.animation.json'));
  assert.ok(
    filePaths.includes('resource_pack/animation_controllers/raktabija.animation_controllers.json')
  );
  assert.ok(
    filePaths.includes('resource_pack/render_controllers/raktabija.render_controllers.json')
  );
  assert.ok(
    filePaths.includes('resource_pack/render_controllers/raktabija_echo.render_controllers.json')
  );
  assert.ok(filePaths.includes('resource_pack/entity/mahadev.entity.json'));
  assert.ok(filePaths.includes('resource_pack/models/entity/mahadev.geo.json'));
  assert.ok(filePaths.includes('resource_pack/textures/entity/mahadev.png'));
  assert.ok(filePaths.includes('resource_pack/animations/mahadev.animation.json'));
  assert.ok(
    filePaths.includes('resource_pack/animation_controllers/mahadev.animation_controllers.json')
  );
  assert.ok(
    filePaths.includes('resource_pack/render_controllers/mahadev.render_controllers.json')
  );
  assert.ok(filePaths.includes('resource_pack/entity/vishnu_guardian.entity.json'));
  assert.ok(filePaths.includes('resource_pack/models/entity/vishnu_guardian.geo.json'));
  assert.ok(filePaths.includes('resource_pack/textures/entity/vishnu_guardian.png'));
  assert.ok(filePaths.includes('resource_pack/animations/vishnu_guardian.animation.json'));
  assert.ok(
    filePaths.includes('resource_pack/animation_controllers/vishnu_guardian.animation_controllers.json')
  );
  assert.ok(
    filePaths.includes('resource_pack/render_controllers/vishnu_guardian.render_controllers.json')
  );
  assert.ok(filePaths.includes('resource_pack/sounds/sound_definitions.json'));

  // Language file includes Mahavira Sword, Mahadev, Vishnu & Suryaputra Armour
  const enLang = await zip.file('resource_pack/texts/en_US.lang')!.async('string');
  assert.ok(enLang.includes('item.blocksmith:mahavira_sword.name='));
  assert.ok(enLang.includes('entity.bs:mahadev.name='));
  assert.ok(enLang.includes('entity.bs:vishnu_guardian.name='));
  assert.ok(enLang.includes('item.blocksmith:solar_kavacha.name='));

  for (const p of filePaths) {
    if (p.endsWith('.json') || p.endsWith('.js') || p.endsWith('.mcfunction')) {
      const content = await zip.file(p)!.async('string');
      assert.equal(
        content.includes('mob_spawner'),
        false,
        `unexpected mob_spawner reference in ${p}`
      );
    }
  }

  // Regression: All 4 boss client entities register controllers in description.animations (1.10.0 standard)
  for (const [path, ctrlKey, ctrlId] of [
    ['resource_pack/entity/kaliya_naag.entity.json', 'kaliya_ctrl', 'controller.animation.kaliya_naag.main'],
    ['resource_pack/entity/raktabija.entity.json', 'raktabija_ctrl', 'controller.animation.raktabija.main'],
    ['resource_pack/entity/mahadev.entity.json', 'mahadev_ctrl', 'controller.animation.mahadev.main'],
    ['resource_pack/entity/vishnu_guardian.entity.json', 'vishnu_ctrl', 'controller.animation.vishnu.main'],
  ] as const) {
    const ent = JSON.parse(await zip.file(path)!.async('string'))['minecraft:client_entity'].description;
    assert.equal(ent.animations[ctrlKey], ctrlId, `${path} missing controller in description.animations`);
    assert.equal(ent.animation_controllers, undefined, `${path} must not use deprecated 1.8 animation_controllers array`);
    assert.ok(ent.scripts.animate.includes(ctrlKey), `${path} scripts.animate missing ${ctrlKey}`);
  }

  // Regression: Mahavira Sword attachable geometry uses 1.16.0 for bone binding
  const swordGeo = JSON.parse(
    await zip.file('resource_pack/models/entity/mahavira_sword.geo.json')!.async('string')
  );
  assert.equal(swordGeo.format_version, '1.16.0');
  assert.equal(
    swordGeo['minecraft:geometry'][0].bones[0].binding,
    'q.item_slot_to_bone_name(c.item_slot)'
  );

  // Regression: Raktabija stalk state can transition into all aura/attack animations
  const rakCtrl = JSON.parse(
    await zip.file('resource_pack/animation_controllers/raktabija.animation_controllers.json')!.async('string')
  );
  const stalkTargets = rakCtrl.animation_controllers['controller.animation.raktabija.main'].states.stalk.transitions.map(
    (t: Record<string, string>) => Object.keys(t)[0]
  );
  for (const req of ['echo_siphon', 'clone_bloom', 'overcharge_surge', 'aura_break', 'attack']) {
    assert.ok(stalkTargets.includes(req), `raktabija stalk state missing transition to ${req}`);
  }

  // Regression: Mahadev trishul_stance allows stagger, final_trial, and tandav interrupts
  const mahCtrl = JSON.parse(
    await zip.file('resource_pack/animation_controllers/mahadev.animation_controllers.json')!.async('string')
  );
  const stanceTargets = mahCtrl.animation_controllers['controller.animation.mahadev.main'].states.trishul_stance.transitions.map(
    (t: Record<string, string>) => Object.keys(t)[0]
  );
  for (const req of ['stagger', 'final_trial', 'tandav']) {
    assert.ok(stanceTargets.includes(req), `mahadev trishul_stance missing transition to ${req}`);
  }

  // Regression: scripts/main.js uses valid Bedrock particles, sequential chest loot, normalized slash, and round-robin targeting
  const mainJs = await zip.file('behavior_pack/scripts/main.js')!.async('string');
  assert.equal(mainJs.includes('soul_fire_flame'), false, 'Java-only particle soul_fire_flame must not appear');
  assert.ok(mainJs.includes('minecraft:blue_flame_particle'));
  assert.ok(mainJs.includes('.then(() => dim.runCommandAsync(lootCmd))'));
  assert.ok(mainJs.includes('st.targetIdx'));
  assert.ok(mainJs.includes('ev.damage >= 3'));
  assert.equal(mainJs.includes('.kill('), false);
});

