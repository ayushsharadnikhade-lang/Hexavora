import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSuryaputraArmourAnimationsJson,
  buildSuryaputraArmourGeometryJson,
  buildSuryaputraItemJson,
  buildVishnuAnimationControllerJson,
  buildVishnuAnimationsJson,
  buildVishnuBehaviorEntityJson,
  buildVishnuClientEntityJson,
  buildVishnuGeometryJson,
  buildVishnuSoundDefinitionsJson,
  SURYAPUTRA_ARMOUR_IDS,
  SURYAPUTRA_PIECES,
  SURYAPUTRA_POWERS,
  VISHNU_ANIM_STATES,
  VISHNU_ATTACKS,
  VISHNU_BASE_HP,
  VISHNU_DIALOGUES,
  VISHNU_ENTITY_ID,
  VISHNU_PHASES,
  VISHNU_REST_QUEST_TICKS,
  VISHNU_VOICE_LONG_EVENT,
  VISHNU_VOICE_SHORT_EVENT,
} from './vishnu';
import { parseBedrockAnimations, parseBedrockGeometry } from './bedrockPreviewParser';

test('Lord Vishnu defines exactly 4 articulated arms with permanent sacred attributes and golden mandala halo', () => {
  const parsed = parseBedrockGeometry(buildVishnuGeometryJson());
  const names = new Set(parsed.bones.map((b) => b.name));
  assert.equal(parsed.identifier, 'geometry.bs_vishnu_guardian');
  for (const required of [
    'mandala_halo',
    'crown',
    'arm_upper_right',
    'sudarshana_chakra',
    'arm_upper_left',
    'panchajanya_conch',
    'arm_lower_right',
    'pink_lotus',
    'arm_lower_left',
    'kaumodaki_mace',
  ]) {
    assert.ok(names.has(required), `Missing Vishnu bone: ${required}`);
  }
  const armBones = parsed.bones.filter((b) => b.name.startsWith('arm_'));
  assert.equal(armBones.length, 4, 'Vishnu must have EXACTLY 4 articulated arms');
});

test('Lord Vishnu defines 3 phases, 8 divine attacks, exact Devanagari Hindi lines, and 48,000-tick rest quest', () => {
  assert.equal(VISHNU_ENTITY_ID, 'bs:vishnu_guardian');
  assert.equal(VISHNU_PHASES.length, 3);
  assert.equal(VISHNU_ATTACKS.length, 8);
  assert.equal(VISHNU_ANIM_STATES.length, 6);
  assert.equal(VISHNU_REST_QUEST_TICKS, 48000);
  assert.equal(VISHNU_BASE_HP, 1050);

  // Exact Hindi signature dialogue from PDF
  const lowHpHi = VISHNU_DIALOGUES.signature_low_hp.map((l) => l.hi).join(' ');
  assert.ok(lowHpHi.includes('ये नपुंसकता तुम्हें शोभा नहीं देती, पार्थ!'));
  assert.ok(VISHNU_DIALOGUES.victory.length >= 4);
  assert.ok(VISHNU_DIALOGUES.final_phase[0].hi.includes('विराट स्वरूप'));

  // Non-lethal fatal damage guard + blessing transition
  const bp = buildVishnuBehaviorEntityJson() as {
    'minecraft:entity': {
      components: { 'minecraft:damage_sensor': { triggers: Array<{ on_damage?: { filters?: { value?: string } }; deals_damage?: boolean }> } };
      events: Record<string, unknown>;
    };
  };
  assert.ok(bp['minecraft:entity'].events['bs:enter_blessing']);
  assert.ok(
    bp['minecraft:entity'].components['minecraft:damage_sensor'].triggers.some(
      (t) => t.on_damage?.filters?.value === 'fatal' && t.deals_damage === false
    ),
    'Vishnu must never die from fatal damage'
  );

  // Client entity uses 1.10.0 standard animation controller registration
  const rp = buildVishnuClientEntityJson() as {
    'minecraft:client_entity': {
      description: {
        animations: Record<string, string>;
        scripts: { animate: string[] };
        animation_controllers?: unknown;
      };
    };
  };
  assert.equal(rp['minecraft:client_entity'].description.animations.vishnu_ctrl, 'controller.animation.vishnu.main');
  assert.equal(rp['minecraft:client_entity'].description.animation_controllers, undefined);
  assert.ok(rp['minecraft:client_entity'].description.scripts.animate.includes('vishnu_ctrl'));

  const anims = parseBedrockAnimations(buildVishnuAnimationsJson());
  for (const key of ['idle', 'greeting', 'chakra_stance', 'attack', 'tide', 'constellation', 'stagger', 'vishvarupa', 'blessing', 'depart']) {
    assert.ok(anims[key], `Missing Vishnu animation: ${key}`);
  }
  const ctrl = buildVishnuAnimationControllerJson() as {
    animation_controllers: Record<string, { states: Record<string, unknown> }>;
  };
  assert.ok(ctrl.animation_controllers['controller.animation.vishnu.main'].states.vishvarupa);
  assert.ok(ctrl.animation_controllers['controller.animation.vishnu.main'].states.blessing);
});

test('Vishnu sound definitions wire both real Hindi voice OGG events', () => {
  const defs = buildVishnuSoundDefinitionsJson() as {
    sound_definitions: Record<string, { sounds: Array<{ name: string }> }>;
  };
  assert.equal(
    defs.sound_definitions[VISHNU_VOICE_LONG_EVENT].sounds[0].name,
    'sounds/bs_vishnu/parth_long'
  );
  assert.equal(
    defs.sound_definitions[VISHNU_VOICE_SHORT_EVENT].sounds[0].name,
    'sounds/bs_vishnu/parth_short'
  );
});

test('Suryaputra Armour defines 4 wearable mythic pieces, 5 legendary powers, and valid 3D preview geometry', () => {
  assert.equal(SURYAPUTRA_PIECES.length, 4);
  assert.equal(SURYAPUTRA_POWERS.length, 5);
  assert.deepEqual(
    SURYAPUTRA_POWERS.map((p) => p.nameEn),
    ['Surya Tej', 'Karna Kavach', "Daanveer's Blessing", 'Rath Chakra', 'Solar Radiance']
  );
  assert.equal(Object.keys(SURYAPUTRA_ARMOUR_IDS).length, 4);
  for (const p of SURYAPUTRA_PIECES) {
    const item = buildSuryaputraItemJson(p) as {
      'minecraft:item': { description: { identifier: string }; components: Record<string, unknown> };
    };
    assert.equal(item['minecraft:item'].description.identifier, p.id);
    assert.ok(item['minecraft:item'].components['minecraft:wearable']);
    assert.ok(item['minecraft:item'].components['minecraft:durability']);
  }
  const geo = parseBedrockGeometry(buildSuryaputraArmourGeometryJson());
  assert.ok(geo.bones.some((b) => b.name === 'solar_halo'));
  const anims = parseBedrockAnimations(buildSuryaputraArmourAnimationsJson());
  assert.ok(anims.idle && anims.rath_chakra);
});
