import test from 'node:test';
import assert from 'node:assert/strict';
import {
  KALIYA_ATTACKS,
  KALIYA_DIALOGUES,
  KALIYA_ENTITY_ID,
  KALIYA_PHASES,
  LANGUAGE_PROMPT_TEXT,
  buildEmptyLootTableJson,
  buildKaliyaAnimationControllerJson,
  buildKaliyaAnimationsJson,
  buildKaliyaBehaviorEntityJson,
  buildKaliyaClientEntityJson,
  buildKaliyaGeometryJson,
  buildKaliyaRenderControllerJson,
  formatDialogueLine,
} from './kaliyaNaag';

test('all Kaliya Naag dialogues exist in both English and Devanagari Hindi with dynamic PLAYER_NAME', () => {
  const groups = ['start', 'midgame', 'defeat', 'surrender'] as const;
  const devanagariRe = /[\u0900-\u097F]/;

  for (const group of groups) {
    const lines = KALIYA_DIALOGUES[group];
    assert.ok(lines.length >= 2, `${group} dialogue should have multiple lines`);
    for (const line of lines) {
      assert.ok(line.en.trim().length > 5, `${group} missing English line`);
      assert.ok(devanagariRe.test(line.hi), `${group} Hindi line must use Devanagari: ${line.hi}`);
    }
  }

  // Exact dynamic multiplayer substitution (no hardcoded sample name)
  const enNamed = formatDialogueLine(KALIYA_DIALOGUES.start[1], 'en', 'Aarav');
  const hiNamed = formatDialogueLine(KALIYA_DIALOGUES.start[1], 'hi', 'Priya');
  assert.ok(enNamed.includes('Aarav') && !enNamed.includes('{PLAYER_NAME}'));
  assert.ok(hiNamed.includes('Priya') && !hiNamed.includes('{PLAYER_NAME}'));

  // Blank player name falls back safely without leaking token
  const blank = formatDialogueLine(KALIYA_DIALOGUES.surrender[3], 'en', '   ');
  assert.ok(blank.includes('Warrior') && !blank.includes('{PLAYER_NAME}'));

  assert.ok(devanagariRe.test(LANGUAGE_PROMPT_TEXT.hindiButton));
});

test('Kaliya Naag geometry defines exactly 5 distinct serpent hoods and all required animations', () => {
  const geo = buildKaliyaGeometryJson() as {
    'minecraft:geometry': { bones: { name: string }[] }[];
  };
  const boneNames = geo['minecraft:geometry'][0].bones.map((b) => b.name);
  const hoodBones = boneNames.filter((n) => n.startsWith('hood_') && n !== 'hoods_group');
  assert.deepEqual(
    hoodBones,
    ['hood_center', 'hood_left_1', 'hood_right_1', 'hood_left_2', 'hood_right_2'],
    'Kaliya Naag must have EXACTLY 5 connected serpent hoods'
  );
  assert.equal(boneNames.includes('hood_left_3'), false);
  assert.equal(boneNames.includes('hood_right_3'), false);

  const anims = buildKaliyaAnimationsJson() as { animations: Record<string, unknown> };
  for (const animName of [
    'animation.kaliya_naag.idle',
    'animation.kaliya_naag.move',
    'animation.kaliya_naag.attack',
    'animation.kaliya_naag.poison_breath',
    'animation.kaliya_naag.serpent_strike',
    'animation.kaliya_naag.constricting_coil',
    'animation.kaliya_naag.toxic_wave',
    'animation.kaliya_naag.phase_roar',
    'animation.kaliya_naag.surrender',
    'animation.kaliya_naag.depart',
  ]) {
    assert.ok(anims.animations[animName], `missing animation ${animName}`);
  }

  const ctrl = buildKaliyaAnimationControllerJson() as {
    animation_controllers: Record<string, { states: Record<string, unknown> }>;
  };
  const states = ctrl.animation_controllers['controller.animation.kaliya_naag.main'].states;
  assert.ok(
    states.surrender &&
      states.depart &&
      states.poison_breath &&
      states.serpent_strike &&
      states.constricting_coil &&
      states.toxic_wave
  );
});

test('Kaliya Naag behavior entity blocks fatal damage, supports surrender event, and drops zero corpse loot', () => {
  const bp = buildKaliyaBehaviorEntityJson(450) as {
    'minecraft:entity': {
      description: { identifier: string; properties: Record<string, unknown> };
      components: {
        'minecraft:damage_sensor': { triggers: { on_damage?: { filters?: { value?: string } }; deals_damage?: boolean }[] };
        'minecraft:loot': { table: string };
      };
      events: Record<string, unknown>;
    };
  };
  const ent = bp['minecraft:entity'];
  assert.equal(ent.description.identifier, KALIYA_ENTITY_ID);
  assert.ok(ent.description.properties['bs:surrendering']);
  assert.ok(ent.description.properties['bs:phase']);
  assert.ok(
    ent.components['minecraft:damage_sensor'].triggers.some(
      (t) => t.on_damage?.filters?.value === 'fatal' && t.deals_damage === false
    ),
    'fatal damage must be blocked so Kaliya never dies normally'
  );
  assert.ok(ent.events['bs:enter_surrender']);
  assert.equal(ent.components['minecraft:loot'].table, 'loot_tables/entities/empty.json');

  const empty = buildEmptyLootTableJson() as { pools: unknown[] };
  assert.deepEqual(empty.pools, []);

  // Client entity & render controller sanity
  const rp = buildKaliyaClientEntityJson() as {
    'minecraft:client_entity': { description: { identifier: string } };
  };
  assert.equal(rp['minecraft:client_entity'].description.identifier, KALIYA_ENTITY_ID);
  const rc = buildKaliyaRenderControllerJson() as { render_controllers: Record<string, unknown> };
  assert.ok(rc.render_controllers['controller.render.kaliya_naag']);

  // 3 phases & 4 upgraded attacks with animId 1..4, telegraph, counterplay & comparisons
  assert.equal(KALIYA_PHASES.length, 3);
  assert.equal(KALIYA_ATTACKS.length, 4);
  for (const [i, atk] of KALIYA_ATTACKS.entries()) {
    assert.equal(atk.animId, i + 1);
    assert.ok(atk.cooldownSec > 0 && atk.rangeBlocks > 0 && atk.telegraphSec > 0 && atk.durationSec > 0);
    assert.ok(atk.counterplayEn.length > 5 && atk.counterplayHi.length > 5);
    assert.ok(atk.beforeAddonEn.length > 5 && atk.upgradeEn.length > 5);
  }
});
