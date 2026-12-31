import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildMahadevAnimationControllerJson,
  buildMahadevAnimationsJson,
  buildMahadevBehaviorEntityJson,
  buildMahadevClientEntityJson,
  buildMahadevGeometryJson,
  buildMahadevRenderControllerJson,
  buildMahadevSoundDefinitionsEntries,
  buildMahaviraSwordAttachableJson,
  buildMahaviraSwordGeometryJson,
  buildMahaviraSwordItemJson,
  MAHADEV_ANIM_STATES,
  MAHADEV_ATTACKS,
  MAHADEV_BASE_HP,
  MAHADEV_DIALOGUES,
  MAHADEV_ENTITY_ID,
  MAHADEV_PHASES,
  MAHADEV_VOICE_PARIKSHA_EVENT,
  MAHADEV_VOICE_PARIKSHA_PATH,
  MAHAVIRA_SWORD_EFFECTS,
  MAHAVIRA_SWORD_ICON_KEY,
  MAHAVIRA_SWORD_ID,
  MAHAVIRA_SWORD_QUOTES,
  MAHAVIRA_SWORD_STATS,
} from './mahadev';
import { formatDialogueLine } from './kaliyaNaag';

test('Boss 03 Mahadev defines all 8 telegraphed attacks across 3 phases and 6 preview animations', () => {
  assert.equal(MAHADEV_ENTITY_ID, 'bs:mahadev');
  assert.equal(MAHADEV_ATTACKS.length, 8);
  assert.deepEqual(
    MAHADEV_ATTACKS.map((a) => a.id),
    [
      'trishul_strike',
      'mahakaal_aura',
      'neelkanth_wave',
      'rudra_tandav',
      'trishul_rain',
      'crescent_moon_guard',
      'shiva_tandav',
      'third_eye_judgment',
    ]
  );
  assert.equal(MAHADEV_PHASES.length, 3);
  assert.deepEqual(
    MAHADEV_PHASES.map((p) => p.hpRange),
    ['100% – 70%', '70% – 35%', '35% – 0%']
  );
  assert.equal(MAHADEV_ANIM_STATES.length, 6);
  for (const atk of MAHADEV_ATTACKS) {
    assert.ok(atk.cooldownSec >= 6);
    assert.ok(atk.telegraphEn.length > 5 && atk.telegraphHi.length > 5);
    assert.ok(atk.counterplayEn.length > 5 && atk.counterplayHi.length > 5);
  }
});

test('Boss 03 Mahadev bilingual EN/HI dialogues match spec, stay respectful, dynamically swap player name, and preserve foreshadowing mystery', () => {
  const groups = ['start', 'midgame', 'final_phase', 'blessing', 'foreshadowing'] as const;
  for (const g of groups) {
    assert.ok(MAHADEV_DIALOGUES[g].length >= 2, `${g} should contain lines`);
    for (const line of MAHADEV_DIALOGUES[g]) {
      assert.ok(/[\u0900-\u097F]/.test(line.hi), `${g} Hindi line must use Devanagari`);
      const en = formatDialogueLine(line, 'en', 'Aarav');
      const hi = formatDialogueLine(line, 'hi', 'Aarav');
      assert.equal(en.includes('{PLAYER_NAME}'), false);
      assert.equal(hi.includes('{PLAYER_NAME}'), false);
    }
  }

  // Exact dynamic name substitution in Start, Midgame, and Blessing lines
  assert.ok(
    MAHADEV_DIALOGUES.start[0].hi.includes('जो भी मेरी पूजा करेगा') &&
      MAHADEV_DIALOGUES.start[0].hi.includes('परीक्षा तो देनी ही होगी')
  );
  assert.equal(
    formatDialogueLine(MAHADEV_DIALOGUES.start[1], 'en', 'Aarav'),
    'Welcome, brave Aarav. Few have reached this sacred place.'
  );
  assert.equal(
    formatDialogueLine(MAHADEV_DIALOGUES.midgame[0], 'en', 'Aarav'),
    'Your resolve is strong, Aarav. Yet the trial has only deepened.'
  );
  assert.equal(
    formatDialogueLine(MAHADEV_DIALOGUES.blessing[0], 'en', 'Aarav'),
    'I am impressed by you, Aarav.'
  );
  assert.equal(
    formatDialogueLine(MAHADEV_DIALOGUES.blessing[2], 'en', 'Aarav'),
    'Take this Mahavira Sword. May it guide your hand toward what is right.'
  );

  // Foreshadowing warns about Vishnu and an unnamed greater shadow without spoiling identity
  const foreshadowAll = MAHADEV_DIALOGUES.foreshadowing.map((l) => l.en).join(' ');
  assert.ok(foreshadowAll.includes('Vishnu'));
  assert.ok(foreshadowAll.includes('something far more dangerous stirs'));
  assert.equal(/kali|ravana|shani|yamraj/i.test(foreshadowAll), false);
});

test('Boss 03 Mahadev entity blocks fatal hits, enters peaceful blessing, and includes full geometry & 10 animations', () => {
  const bp = buildMahadevBehaviorEntityJson(MAHADEV_BASE_HP) as {
    'minecraft:entity': {
      description: { identifier: string; properties: Record<string, unknown> };
      component_groups: Record<string, unknown>;
      components: {
        'minecraft:damage_sensor': { triggers: Array<{ on_damage?: { filters?: { value?: string } }; deals_damage?: boolean }> };
        'minecraft:loot': { table: string };
      };
      events: Record<string, unknown>;
    };
  };
  assert.equal(bp['minecraft:entity'].description.identifier, MAHADEV_ENTITY_ID);
  assert.ok(bp['minecraft:entity'].description.properties['bs:blessing']);
  assert.ok(bp['minecraft:entity'].description.properties['bs:guarding']);
  assert.ok(bp['minecraft:entity'].component_groups['bs:guard_stance']);
  assert.ok(bp['minecraft:entity'].component_groups['bs:blessing_peaceful']);
  assert.ok(bp['minecraft:entity'].events['bs:enter_blessing']);
  assert.ok(bp['minecraft:entity'].events['bs:guard_active']);
  assert.ok(bp['minecraft:entity'].events['bs:guard_off']);
  assert.equal(bp['minecraft:entity'].components['minecraft:loot'].table, 'loot_tables/entities/empty.json');
  assert.ok(
    bp['minecraft:entity'].components['minecraft:damage_sensor'].triggers.some(
      (t) => t.on_damage?.filters?.value === 'fatal' && t.deals_damage === false
    )
  );

  const geo = buildMahadevGeometryJson() as {
    'minecraft:geometry': Array<{ description: { identifier: string }; bones: Array<{ name: string }> }>;
  };
  assert.equal(geo['minecraft:geometry'][0].description.identifier, 'geometry.bs_mahadev');
  const boneNames = geo['minecraft:geometry'][0].bones.map((b) => b.name);
  assert.ok(boneNames.includes('trishul'));
  assert.ok(boneNames.includes('crescent_halo'));
  assert.ok(boneNames.includes('third_eye'));
  assert.ok(boneNames.includes('hair'));

  const anims = buildMahadevAnimationsJson() as { animations: Record<string, unknown> };
  const expectedAnims = [
    'idle',
    'greeting',
    'trishul_stance',
    'charge',
    'strike',
    'tandav',
    'stagger',
    'final_trial',
    'blessing',
    'depart',
  ];
  assert.equal(Object.keys(anims.animations).length, 10);
  for (const name of expectedAnims) {
    assert.ok(anims.animations[`animation.mahadev.${name}`], `missing animation ${name}`);
  }

  const ctrl = buildMahadevAnimationControllerJson() as {
    animation_controllers: Record<string, { states: Record<string, unknown> }>;
  };
  const states = ctrl.animation_controllers['controller.animation.mahadev.main'].states;
  assert.ok(states.blessing && states.depart && states.tandav && states.final_trial);
  assert.ok(buildMahadevClientEntityJson());
  assert.ok(buildMahadevRenderControllerJson());
});

test('Mahavira Sword reward item has balanced stats, durability, glint, and icon wiring', () => {
  const sword = buildMahaviraSwordItemJson() as {
    'minecraft:item': {
      description: { identifier: string };
      components: {
        'minecraft:icon': { textures: { default: string } };
        'minecraft:hand_equipped': boolean;
        'minecraft:damage': number;
        'minecraft:durability': { max_durability: number };
        'minecraft:max_stack_size': number;
        'minecraft:glint': boolean;
      };
    };
  };
  assert.equal(sword['minecraft:item'].description.identifier, MAHAVIRA_SWORD_ID);
  assert.equal(sword['minecraft:item'].components['minecraft:icon'].textures.default, MAHAVIRA_SWORD_ICON_KEY);
  assert.equal(sword['minecraft:item'].components['minecraft:hand_equipped'], true);
  assert.equal(sword['minecraft:item'].components['minecraft:damage'], MAHAVIRA_SWORD_STATS.damage);
  assert.equal(
    sword['minecraft:item'].components['minecraft:durability'].max_durability,
    MAHAVIRA_SWORD_STATS.durability
  );
  assert.equal(sword['minecraft:item'].components['minecraft:max_stack_size'], 1);
  assert.equal(sword['minecraft:item'].components['minecraft:glint'], true);

  // Concept-sheet upgrades: 3D attachable + geometry + Mythic rarity + 4 in-game effects + quotes
  const geo = buildMahaviraSwordGeometryJson() as {
    'minecraft:geometry': { description: { identifier: string }; bones: { cubes: unknown[] }[] }[];
  };
  assert.equal(geo['minecraft:geometry'][0].description.identifier, 'geometry.bs_mahavira_sword');
  assert.ok(geo['minecraft:geometry'][0].bones[0].cubes.length >= 12);

  const attachable = buildMahaviraSwordAttachableJson() as {
    'minecraft:attachable': { description: { identifier: string; geometry: { default: string } } };
  };
  assert.equal(attachable['minecraft:attachable'].description.identifier, MAHAVIRA_SWORD_ID);
  assert.equal(
    attachable['minecraft:attachable'].description.geometry.default,
    'geometry.bs_mahavira_sword'
  );
  assert.equal(MAHAVIRA_SWORD_STATS.rarityEn, 'Mythic');
  assert.equal(MAHAVIRA_SWORD_EFFECTS.length, 4);
  assert.ok(MAHAVIRA_SWORD_QUOTES.primaryEn.includes('divine purpose'));
  assert.ok(MAHAVIRA_SWORD_QUOTES.secondaryEn.includes('truth and victory'));
});

test('Mahadev sound definitions wire the real Hindi pariksha voice OGG event', () => {
  const entries = buildMahadevSoundDefinitionsEntries() as Record<
    string,
    { category: string; sounds: Array<{ name: string; stream: boolean }> }
  >;
  assert.equal(entries[MAHADEV_VOICE_PARIKSHA_EVENT].category, 'voice');
  assert.equal(entries[MAHADEV_VOICE_PARIKSHA_EVENT].sounds[0].name, MAHADEV_VOICE_PARIKSHA_PATH);
  assert.equal(entries[MAHADEV_VOICE_PARIKSHA_EVENT].sounds[0].stream, true);
});
