import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildRaktabijaAnimationControllerJson,
  buildRaktabijaAnimationsJson,
  buildRaktabijaBehaviorEntityJson,
  buildRaktabijaClientEntityJson,
  buildRaktabijaEchoBehaviorEntityJson,
  buildRaktabijaEchoClientEntityJson,
  buildRaktabijaEchoGeometryJson,
  buildRaktabijaGeometryJson,
  RAKTABIJA_ATTACKS,
  RAKTABIJA_AURA_ANIMS,
  RAKTABIJA_AURA_CAP,
  RAKTABIJA_BASE_HP,
  RAKTABIJA_DIALOGUES,
  RAKTABIJA_ECHO_ID,
  RAKTABIJA_ENTITY_ID,
  RAKTABIJA_MAX_ECHOES,
  RAKTABIJA_PHASES,
} from './raktabija';
import { formatDialogueLine } from './kaliyaNaag';

test('Raktabija has all 5 bilingual EN/HI dialogue groups with dynamic {PLAYER_NAME} substitution', () => {
  const groups = ['start', 'midgame', 'defeat', 'surrender', 'departure'] as const;
  for (const group of groups) {
    const lines = RAKTABIJA_DIALOGUES[group];
    assert.ok(lines.length > 0, `group ${group} must have lines`);
    for (const line of lines) {
      assert.ok(line.en.trim().length > 0);
      assert.ok(line.hi.trim().length > 0);
      const renderedEn = formatDialogueLine(line, 'en', 'Aarav');
      const renderedHi = formatDialogueLine(line, 'hi', 'Aarav');
      assert.equal(renderedEn.includes('{PLAYER_NAME}'), false);
      assert.equal(renderedHi.includes('{PLAYER_NAME}'), false);
      if (line.en.includes('{PLAYER_NAME}')) {
        assert.ok(renderedEn.includes('Aarav'));
        assert.ok(renderedHi.includes('Aarav'));
      }
    }
  }
  // Exact departure wisdom line
  assert.equal(
    formatDialogueLine(RAKTABIJA_DIALOGUES.departure[0], 'en', 'Aarav'),
    'Remember this, Aarav: power without control destroys its master.'
  );
  // Devanagari script present in Hindi lines
  assert.match(RAKTABIJA_DIALOGUES.departure[0].hi, /[\u0900-\u097F]/);
});

test('Raktabija defines 5 aura-farming animations, 6 attacks, 3 phases, and capped aura/echoes', () => {
  assert.equal(RAKTABIJA_AURA_CAP, 100);
  assert.equal(RAKTABIJA_MAX_ECHOES, 3);
  assert.deepEqual(
    RAKTABIJA_AURA_ANIMS.map((a) => a.id),
    ['aura_harvest', 'echo_siphon', 'clone_bloom', 'overcharge_surge', 'aura_break']
  );
  // Aura Harvest and Echo Siphon must be interruptible
  const harvest = RAKTABIJA_AURA_ANIMS.find((a) => a.id === 'aura_harvest')!;
  const siphon = RAKTABIJA_AURA_ANIMS.find((a) => a.id === 'echo_siphon')!;
  assert.equal(harvest.interruptible, true);
  assert.equal(siphon.interruptible, true);

  assert.equal(RAKTABIJA_PHASES.length, 3);
  assert.equal(RAKTABIJA_ATTACKS.length, 6);
  for (const atk of RAKTABIJA_ATTACKS) {
    assert.ok(atk.cooldownSec >= 5);
    assert.ok(atk.rangeBlocks >= 5);
    assert.ok(atk.telegraphEn.length > 0 && atk.telegraphHi.length > 0);
  }
});

test('Raktabija behavior entity blocks fatal damage and transitions into alive surrender', () => {
  const bp = buildRaktabijaBehaviorEntityJson(RAKTABIJA_BASE_HP) as {
    'minecraft:entity': {
      description: { identifier: string; properties: Record<string, unknown> };
      components: Record<string, unknown>;
      events: Record<string, { set_property?: Record<string, unknown> }>;
    };
  };
  const entity = bp['minecraft:entity'];
  assert.equal(entity.description.identifier, RAKTABIJA_ENTITY_ID);
  assert.ok(entity.description.properties['bs:aura_state']);
  assert.ok(entity.description.properties['bs:surrendering']);
  assert.ok(entity.description.properties['bs:phase']);

  const sensor = entity.components['minecraft:damage_sensor'] as {
    triggers: { on_damage?: { filters?: { value?: string } }; deals_damage?: boolean }[];
  };
  assert.ok(
    sensor.triggers.some(
      (t) => t.on_damage?.filters?.value === 'fatal' && t.deals_damage === false
    ),
    'fatal damage must be blocked so Raktabija surrenders alive'
  );
  assert.deepEqual(entity.components['minecraft:loot'], {
    table: 'loot_tables/entities/empty.json',
  });
  assert.equal(entity.events['bs:enter_surrender'].set_property?.['bs:surrendering'], true);
  assert.equal(entity.events['bs:enter_surrender'].set_property?.['bs:aura_state'], 0);

  // Echo construct is distinct, non-spawnable via egg, and drops no corpse loot
  const echoBp = buildRaktabijaEchoBehaviorEntityJson() as {
    'minecraft:entity': {
      description: { identifier: string; is_spawnable: boolean };
      components: Record<string, unknown>;
    };
  };
  assert.equal(echoBp['minecraft:entity'].description.identifier, RAKTABIJA_ECHO_ID);
  assert.equal(echoBp['minecraft:entity'].description.is_spawnable, false);
  assert.deepEqual(echoBp['minecraft:entity'].components['minecraft:loot'], {
    table: 'loot_tables/entities/empty.json',
  });
});

test('Raktabija geometry has 4 arms and aura_core; animations & controller wire all aura states and surrender', () => {
  const geo = buildRaktabijaGeometryJson() as {
    'minecraft:geometry': { bones: { name: string }[] }[];
  };
  const boneNames = geo['minecraft:geometry'][0].bones.map((b) => b.name);
  for (const required of [
    'torso',
    'head',
    'aura_core',
    'arm_upper_left',
    'arm_upper_right',
    'arm_lower_left',
    'arm_lower_right',
  ]) {
    assert.ok(boneNames.includes(required), `missing bone ${required}`);
  }

  const echoGeo = buildRaktabijaEchoGeometryJson() as {
    'minecraft:geometry': { description: { identifier: string } }[];
  };
  assert.equal(echoGeo['minecraft:geometry'][0].description.identifier, 'geometry.bs_raktabija_echo');

  const anims = buildRaktabijaAnimationsJson() as { animations: Record<string, unknown> };
  for (const animName of [
    'animation.raktabija.idle',
    'animation.raktabija.stalk',
    'animation.raktabija.attack',
    'animation.raktabija.aura_harvest',
    'animation.raktabija.echo_siphon',
    'animation.raktabija.clone_bloom',
    'animation.raktabija.overcharge_surge',
    'animation.raktabija.aura_break',
    'animation.raktabija.surrender',
    'animation.raktabija.depart',
  ]) {
    assert.ok(anims.animations[animName], `missing animation ${animName}`);
  }

  const ctrl = buildRaktabijaAnimationControllerJson() as {
    animation_controllers: Record<string, { states: Record<string, unknown> }>;
  };
  const states = ctrl.animation_controllers['controller.animation.raktabija.main'].states;
  for (const st of ['aura_harvest', 'echo_siphon', 'clone_bloom', 'overcharge_surge', 'aura_break', 'surrender', 'depart']) {
    assert.ok(states[st], `missing controller state ${st}`);
  }

  const rp = buildRaktabijaClientEntityJson() as {
    'minecraft:client_entity': { description: { identifier: string } };
  };
  assert.equal(rp['minecraft:client_entity'].description.identifier, RAKTABIJA_ENTITY_ID);

  const echoRp = buildRaktabijaEchoClientEntityJson() as {
    'minecraft:client_entity': { description: { materials: { default: string } } };
  };
  assert.equal(echoRp['minecraft:client_entity'].description.materials.default, 'entity_alphablend');
});
