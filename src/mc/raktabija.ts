/**
 * Boss 02: Raktabija — The Blood-Seed Asura (Asura Dungeon)
 *
 * Strictly adheres to the Boss 02 Design Guide:
 * - Real Minecraft player ONLY (NO Krishna, Kali, hero NPC, or cloned player model).
 * - Dynamic {PLAYER_NAME} substitution in English ('en') & Hindi ('hi').
 * - Stylized crimson aura energy ONLY (NO graphic blood or gore).
 * - Signature Aura-Farming system: Aura Meter (0..100 capped), Aura Harvest, Echo Siphon,
 *   Clone Bloom (short-lived translucent bs:raktabija_echo constructs), Overcharge Surge,
 *   and interruptible Aura Break stagger recovery.
 * - Spawns ONLY after completing Asura Dungeon Level 10 (10/10).
 * - Mandatory alive surrender ending: NEVER dies, bows, opens crimson portal,
 *   departs alive before removal, and grants Asura Caldera Seal ONCE.
 */

import type { BilingualLine } from './kaliyaNaag';

export const RAKTABIJA_ENTITY_ID = 'bs:raktabija';
export const RAKTABIJA_ECHO_ID = 'bs:raktabija_echo';
export const RAKTABIJA_BASE_HP = 650;
export const RAKTABIJA_BASE_DMG = 9;
export const RAKTABIJA_SURRENDER_HP_FLOOR = 10;
export const RAKTABIJA_AURA_CAP = 100;
export const RAKTABIJA_MAX_ECHOES = 3;

export type RaktabijaAuraAnimId =
  | 'aura_harvest'
  | 'echo_siphon'
  | 'clone_bloom'
  | 'overcharge_surge'
  | 'aura_break';

export interface RaktabijaAuraAnimSpec {
  id: RaktabijaAuraAnimId;
  stateCode: 1 | 2 | 3 | 4 | 5;
  nameEn: string;
  nameHi: string;
  actionEn: string;
  actionHi: string;
  purposeEn: string;
  purposeHi: string;
  auraDelta: number;
  interruptible: boolean;
}

export interface RaktabijaAttackSpec {
  id:
    | 'crimson_echoes'
    | 'blood_seed_tempest'
    | 'raktabija_aura'
    | 'crimson_rain'
    | 'caldera_rupture'
    | 'aura_devour';
  nameEn: string;
  nameHi: string;
  phaseUnlock: 1 | 2 | 3;
  cooldownSec: number;
  rangeBlocks: number;
  summaryEn: string;
  summaryHi: string;
  telegraphEn: string;
  telegraphHi: string;
}

export interface RaktabijaPhaseSpec {
  phase: 1 | 2 | 3;
  nameEn: string;
  nameHi: string;
  hpRange: string;
  behaviorEn: string;
  behaviorHi: string;
  accentHex: string;
}

export const RAKTABIJA_AURA_ANIMS: readonly RaktabijaAuraAnimSpec[] = [
  {
    id: 'aura_harvest',
    stateCode: 1,
    nameEn: 'Aura Harvest',
    nameHi: 'आभा संचय',
    actionEn: 'Plants feet, spreads all 4 arms; crimson motes stream inward.',
    actionHi: 'चारों भुजाएँ फैलाकर खड़ा होता है; लाल ऊर्जा-कण भीतर खिंचते हैं।',
    purposeEn: 'Fills capped Aura Meter (0–100); interruptible channel.',
    purposeHi: 'आभा मीटर भरता है (सीमा 100); बाधित किया जा सकता है।',
    auraDelta: 28,
    interruptible: true,
  },
  {
    id: 'echo_siphon',
    stateCode: 2,
    nameEn: 'Echo Siphon',
    nameHi: 'प्रतिरूप अवशोषण',
    actionEn: 'Crimson beams pull stored energy back from active echoes.',
    actionHi: 'सक्रिय प्रतिरूपों से लाल ऊर्जा-धाराएँ वापस खींचता है।',
    purposeEn: 'Limited aura refill if echoes remain alive.',
    purposeHi: 'यदि प्रतिरूप जीवित रहें तो आभा फिर बढ़ती है।',
    auraDelta: 20,
    interruptible: true,
  },
  {
    id: 'clone_bloom',
    stateCode: 3,
    nameEn: 'Clone Bloom',
    nameHi: 'प्रतिरूप प्रस्फुटन',
    actionEn: 'Crimson rune sigils flare and unfold translucent aura echoes.',
    actionHi: 'लाल चक्र खुलते हैं और अल्पकालिक आभा प्रतिरूप प्रकट होते हैं।',
    purposeEn: 'Spawns up to 3 short-lived echoes with distinct dim cores.',
    purposeHi: 'अधिकतम 3 अल्पकालिक प्रतिरूप बनाता है (धुंधले केंद्र वाले)।',
    auraDelta: -15,
    interruptible: false,
  },
  {
    id: 'overcharge_surge',
    stateCode: 4,
    nameEn: 'Overcharge Surge',
    nameHi: 'अति-ऊर्जा विस्फोट',
    actionEn: 'Stored aura spirals around obsidian armor as runes pulse brightly.',
    actionHi: 'कवच के चारों ओर तीव्र लाल ऊर्जा घूमती है और चिन्ह चमकते हैं।',
    purposeEn: 'Empowers one heavily telegraphed attack window.',
    purposeHi: 'एक स्पष्ट चेतावनी वाले हमले को अधिक शक्तिशाली बनाता है।',
    auraDelta: -35,
    interruptible: false,
  },
  {
    id: 'aura_break',
    stateCode: 5,
    nameEn: 'Aura Break',
    nameHi: 'आभा भंग',
    actionEn: 'Stored energy fractures into fading sparks; boss staggers back.',
    actionHi: 'जमा हुई ऊर्जा चिंगारियों में बिखरती है और असुर लड़खड़ाता है।',
    purposeEn: 'Interrupting a channel grants a clean counter-attack window.',
    purposeHi: 'ऊर्जा-चैनल तोड़ने पर प्रहार का सुनहरा अवसर मिलता है।',
    auraDelta: -45,
    interruptible: false,
  },
];

export const RAKTABIJA_PHASES: readonly RaktabijaPhaseSpec[] = [
  {
    phase: 1,
    nameEn: 'Blood-Seed Awakening',
    nameHi: 'रक्तबीज जागरण',
    hpRange: '100% – 70%',
    behaviorEn: 'Basic attacks, first Aura Harvest channel, and limited echoes.',
    behaviorHi: 'मूल हमले, पहला आभा संचय और सीमित प्रतिरूप।',
    accentHex: '#EF4444',
  },
  {
    phase: 2,
    nameEn: 'Multiplying Asura',
    nameHi: 'असुर विस्तार',
    hpRange: '70% – 35%',
    behaviorEn: 'Faster echo cycles, Blood-Seed Tempest, and Aura Devour.',
    behaviorHi: 'तेज़ प्रतिरूप चक्र, रक्तबीज चक्रवात और आभा भक्षण।',
    accentHex: '#F97316',
  },
  {
    phase: 3,
    nameEn: 'Crimson Overlord',
    nameHi: 'रक्त सम्राट',
    hpRange: '35% – 0%',
    behaviorEn: 'Caldera Rupture and Crimson Rain rotate until alive surrender.',
    behaviorHi: 'अग्निकुंड दरार और रक्त-किरण वर्षा, जीवित समर्पण तक।',
    accentHex: '#FB7185',
  },
];

export const RAKTABIJA_ATTACKS: readonly RaktabijaAttackSpec[] = [
  {
    id: 'crimson_echoes',
    nameEn: 'Crimson Echoes',
    nameHi: 'रक्त आभा प्रतिरूप',
    phaseUnlock: 1,
    cooldownSec: 12,
    rangeBlocks: 10,
    summaryEn: 'Summons up to 3 short-lived red-black aura clones that expire cleanly.',
    summaryHi: 'अधिकतम 3 अल्पकालिक लाल-काले आभा प्रतिरूप बुलाता है जो स्वयं समाप्त हो जाते हैं।',
    telegraphEn: 'Spinning ground sigils before echo bloom',
    telegraphHi: 'प्रतिरूप बनने से पहले ज़मीन पर घूमते चक्र',
  },
  {
    id: 'raktabija_aura',
    nameEn: "Raktabija's Aura",
    nameHi: 'रक्तबीज आभा विस्फोट',
    phaseUnlock: 1,
    cooldownSec: 9,
    rangeBlocks: 7,
    summaryEn: 'Charged close-range crimson pulse damages and pushes nearby players back.',
    summaryHi: 'समीप की लाल ऊर्जा तरंग पास के खिलाड़ियों को क्षति देकर पीछे धकेलती है।',
    telegraphEn: 'Expanding rune ring & charge rumble',
    telegraphHi: 'फैलता हुआ चिन्ह-चक्र और गड़गड़ाहट',
  },
  {
    id: 'blood_seed_tempest',
    nameEn: 'Blood-Seed Tempest',
    nameHi: 'रक्तबीज चक्रवात',
    phaseUnlock: 2,
    cooldownSec: 11,
    rangeBlocks: 11,
    summaryEn: 'Rotating crimson energy bolts sweep marked lanes with safe dodge gaps.',
    summaryHi: 'घूमती हुई लाल ऊर्जा-किरणें चिन्हित रास्तों पर चलती हैं; बचने के लिए सुरक्षित स्थान।',
    telegraphEn: 'Spiral ember ring telegraph',
    telegraphHi: 'चक्राकार चिंगारी संकेत',
  },
  {
    id: 'aura_devour',
    nameEn: 'Aura Devour',
    nameHi: 'आभा भक्षण',
    phaseUnlock: 2,
    cooldownSec: 13,
    rangeBlocks: 12,
    summaryEn: 'Pulls energy from active echoes to refill capped Aura Meter. Interruptible!',
    summaryHi: 'प्रतिरूपों से ऊर्जा खींचकर आभा मीटर भरता है। प्रहार से बाधित किया जा सकता है!',
    telegraphEn: '4 arms raised & crimson tether beams',
    telegraphHi: 'चारों भुजाएँ ऊपर उठती हैं और लाल किरणें जुड़ती हैं',
  },
  {
    id: 'crimson_rain',
    nameEn: 'Crimson Rain',
    nameHi: 'रक्त-किरण वर्षा',
    phaseUnlock: 3,
    cooldownSec: 12,
    rangeBlocks: 12,
    summaryEn: 'Staggered waves of stylized crimson energy fall on marked zones (no insta-kill).',
    summaryHi: 'चिन्हित क्षेत्रों पर चरणबद्ध लाल ऊर्जा-किरणें गिरती हैं (कोई तत्काल मृत्यु नहीं)।',
    telegraphEn: 'Glowing ground circles flash before drop',
    telegraphHi: 'गिरने से पहले ज़मीन पर चमकते गोले',
  },
  {
    id: 'caldera_rupture',
    nameEn: 'Caldera Rupture',
    nameHi: 'अग्निकुंड दरार',
    phaseUnlock: 3,
    cooldownSec: 14,
    rangeBlocks: 13,
    summaryEn: 'Temporary glowing hazard lines erupt across the stone floor along clear paths.',
    summaryHi: 'फर्श पर चमकती हुई अस्थायी दरार-रेखाएँ फूटती हैं जिन्हें देखकर बचा जा सकता है।',
    telegraphEn: 'Molten orange crack warning lines',
    telegraphHi: 'चमकती नारंगी दरार चेतावनी रेखाएँ',
  },
];

export const RAKTABIJA_DIALOGUES: {
  start: readonly BilingualLine[];
  midgame: readonly BilingualLine[];
  defeat: readonly BilingualLine[];
  surrender: readonly BilingualLine[];
  departure: readonly BilingualLine[];
} = {
  start: [
    {
      speaker: 'kaliya', // reused union slot 'kaliya' means boss speaker
      en: 'So… another challenger has entered my fortress.',
      hi: 'तो… एक और चुनौती देने वाला मेरे दुर्ग में प्रवेश कर चुका है।',
    },
    {
      speaker: 'kaliya',
      en: '{PLAYER_NAME}, every spark of power here answers to me!',
      hi: '{PLAYER_NAME}, यहाँ की हर शक्ति-चिंगारी केवल मेरी आज्ञा मानती है!',
    },
    {
      speaker: 'kaliya',
      en: 'Come then. Let us see how long your strength endures.',
      hi: 'आओ फिर। देखते हैं तुम्हारी शक्ति कितनी देर टिकती है।',
    },
  ],
  midgame: [
    {
      speaker: 'kaliya',
      en: 'You keep breaking my echoes… yet my aura returns!',
      hi: 'तुम मेरे प्रतिरूप तोड़ते जा रहे हो… फिर भी मेरी आभा लौट आती है!',
    },
    {
      speaker: 'kaliya',
      en: '{PLAYER_NAME}! You have forced me to draw upon the heart of the caldera!',
      hi: '{PLAYER_NAME}! तुमने मुझे इस अग्निकुंड के हृदय की शक्ति जगाने पर मजबूर कर दिया!',
    },
  ],
  defeat: [
    {
      speaker: 'player',
      en: 'Your aura no longer controls this fortress!',
      hi: 'अब तुम्हारी आभा का इस दुर्ग पर कोई नियंत्रण नहीं!',
    },
    {
      speaker: 'kaliya',
      en: 'No… my echoes are fading. My power is slipping away…',
      hi: 'नहीं… मेरे प्रतिरूप धुंधले पड़ रहे हैं। मेरी शक्ति हाथ से फिसल रही है…',
    },
    {
      speaker: 'kaliya',
      en: 'You have overcome the Blood-Seed…',
      hi: 'तुमने रक्तबीज पर विजय पा ली है…',
    },
  ],
  surrender: [
    {
      speaker: 'kaliya',
      en: 'Enough, {PLAYER_NAME}. I yield. The caldera answers to you now.',
      hi: 'बस करो, {PLAYER_NAME}। मैं हार स्वीकार करता हूँ। अब यह अग्निकुंड तुम्हारे अधीन है।',
    },
    {
      speaker: 'player',
      en: 'Then let your power protect this realm, not consume it.',
      hi: 'तो अपनी शक्ति से इस लोक की रक्षा करो, इसे नष्ट मत करो।',
    },
    {
      speaker: 'kaliya',
      en: 'I shall withdraw. The Asura Caldera Seal is yours.',
      hi: 'मैं पीछे हट रहा हूँ। असुर अग्निकुंड मुद्रा अब तुम्हारी है।',
    },
  ],
  departure: [
    {
      speaker: 'kaliya',
      en: 'Remember this, {PLAYER_NAME}: power without control destroys its master.',
      hi: 'यह याद रखना, {PLAYER_NAME}: बिना नियंत्रण की शक्ति अपने स्वामी को ही नष्ट कर देती है।',
    },
  ],
};

/**
 * Behavior Pack entity JSON for bs:raktabija (Main Boss 02 — Asura Dungeon).
 * Blocks fatal damage so Raktabija ALWAYS surrenders alive and never drops a corpse.
 */
export function buildRaktabijaBehaviorEntityJson(baseHp = RAKTABIJA_BASE_HP): object {
  return {
    format_version: '1.20.80',
    'minecraft:entity': {
      description: {
        identifier: RAKTABIJA_ENTITY_ID,
        is_spawnable: true,
        is_summonable: true,
        is_experimental: false,
        properties: {
          'bs:phase': {
            type: 'int',
            range: [1, 3],
            default: 1,
            client_sync: true,
          },
          'bs:aura_state': {
            type: 'int',
            range: [0, 5],
            default: 0,
            client_sync: true,
          },
          'bs:surrendering': {
            type: 'bool',
            default: false,
            client_sync: true,
          },
          'bs:attack_anim': {
            type: 'int',
            range: [0, 4],
            default: 0,
            client_sync: true,
          },
        },
      },
      component_groups: {
        'bs:combat_active': {
          'minecraft:behavior.nearest_attackable_target': {
            priority: 2,
            must_see: false,
            entity_types: [
              {
                filters: { test: 'is_family', subject: 'other', value: 'player' },
                max_dist: 38,
              },
            ],
          },
          'minecraft:behavior.melee_attack': {
            priority: 3,
            speed_multiplier: 1.08,
            track_target: true,
          },
          'minecraft:movement': { value: 0.25 },
          'minecraft:attack': { damage: RAKTABIJA_BASE_DMG },
        },
        'bs:surrender_peaceful': {
          'minecraft:movement': { value: 0.14 },
          'minecraft:damage_sensor': {
            triggers: [{ cause: 'all', deals_damage: false }],
          },
          'minecraft:pushable': {
            is_pushable: false,
            is_pushable_by_piston: false,
          },
        },
      },
      components: {
        'minecraft:type_family': {
          family: ['raktabija', 'asura', 'boss', 'mythic', 'mob'],
        },
        'minecraft:health': { value: baseHp, max: baseHp },
        'minecraft:boss': {
          name: '§c§lRaktabija §7— The Blood-Seed Asura',
          should_darken_sky: true,
          hud_range: 44,
        },
        'minecraft:collision_box': { width: 2.2, height: 4.8 },
        'minecraft:knockback_resistance': { value: 0.92 },
        'minecraft:fire_immune': {},
        'minecraft:physics': { has_gravity: true, has_collision: true },
        'minecraft:navigation.walk': {
          can_path_over_water: false,
          avoid_damage_blocks: false,
        },
        'minecraft:movement.basic': {},
        'minecraft:behavior.look_at_player': { priority: 6, look_distance: 32 },
        'minecraft:damage_sensor': {
          triggers: [
            {
              on_damage: { filters: { test: 'has_damage', value: 'fatal' } },
              deals_damage: false,
            },
            { cause: 'fall', deals_damage: false },
            { cause: 'lava', deals_damage: false },
            { cause: 'fire', deals_damage: false },
          ],
        },
        'minecraft:loot': { table: 'loot_tables/entities/empty.json' },
      },
      events: {
        'minecraft:entity_spawned': {
          add: { component_groups: ['bs:combat_active'] },
        },
        'bs:enter_surrender': {
          set_property: {
            'bs:surrendering': true,
            'bs:aura_state': 0,
            'bs:attack_anim': 0,
          },
          remove: { component_groups: ['bs:combat_active'] },
          add: { component_groups: ['bs:surrender_peaceful'] },
        },
      },
    },
  };
}

/**
 * Short-lived Crimson Echo clone construct (visually distinct dimmer core, expires automatically).
 */
export function buildRaktabijaEchoBehaviorEntityJson(): object {
  return {
    format_version: '1.20.80',
    'minecraft:entity': {
      description: {
        identifier: RAKTABIJA_ECHO_ID,
        is_spawnable: false,
        is_summonable: true,
        is_experimental: false,
      },
      components: {
        'minecraft:type_family': {
          family: ['raktabija_echo', 'asura_echo', 'mob'],
        },
        'minecraft:health': { value: 36, max: 36 },
        'minecraft:collision_box': { width: 1.0, height: 2.6 },
        'minecraft:movement': { value: 0.3 },
        'minecraft:movement.basic': {},
        'minecraft:navigation.walk': { can_path_over_water: false },
        'minecraft:attack': { damage: 4 },
        'minecraft:fire_immune': {},
        'minecraft:behavior.nearest_attackable_target': {
          priority: 2,
          entity_types: [
            { filters: { test: 'is_family', subject: 'other', value: 'player' }, max_dist: 28 },
          ],
        },
        'minecraft:behavior.melee_attack': {
          priority: 3,
          speed_multiplier: 1.12,
          track_target: true,
        },
        'minecraft:loot': { table: 'loot_tables/entities/empty.json' },
      },
    },
  };
}

export function buildRaktabijaClientEntityJson(): object {
  return {
    format_version: '1.10.0',
    'minecraft:client_entity': {
      description: {
        identifier: RAKTABIJA_ENTITY_ID,
        materials: { default: 'entity_alphatest' },
        textures: { default: 'textures/entity/raktabija' },
        geometry: { default: 'geometry.bs_raktabija' },
        animations: {
          idle: 'animation.raktabija.idle',
          stalk: 'animation.raktabija.stalk',
          attack: 'animation.raktabija.attack',
          aura_harvest: 'animation.raktabija.aura_harvest',
          echo_siphon: 'animation.raktabija.echo_siphon',
          clone_bloom: 'animation.raktabija.clone_bloom',
          overcharge_surge: 'animation.raktabija.overcharge_surge',
          aura_break: 'animation.raktabija.aura_break',
          surrender: 'animation.raktabija.surrender',
          depart: 'animation.raktabija.depart',
          raktabija_ctrl: 'controller.animation.raktabija.main',
        },
        scripts: { animate: ['raktabija_ctrl'] },
        render_controllers: ['controller.render.raktabija'],
        spawn_egg: {
          base_color: '#19090D',
          overlay_color: '#EF4444',
        },
      },
    },
  };
}

export function buildRaktabijaEchoClientEntityJson(): object {
  return {
    format_version: '1.10.0',
    'minecraft:client_entity': {
      description: {
        identifier: RAKTABIJA_ECHO_ID,
        materials: { default: 'entity_alphablend' },
        textures: { default: 'textures/entity/raktabija_echo' },
        geometry: { default: 'geometry.bs_raktabija_echo' },
        animations: {
          idle: 'animation.raktabija_echo.idle',
        },
        scripts: { animate: ['idle'] },
        render_controllers: ['controller.render.raktabija_echo'],
      },
    },
  };
}

export function buildRaktabijaRenderControllerJson(): object {
  return {
    format_version: '1.8.0',
    render_controllers: {
      'controller.render.raktabija': {
        geometry: 'Geometry.default',
        materials: [{ '*': 'Material.default' }],
        textures: ['Texture.default'],
      },
    },
  };
}

export function buildRaktabijaEchoRenderControllerJson(): object {
  return {
    format_version: '1.8.0',
    render_controllers: {
      'controller.render.raktabija_echo': {
        geometry: 'Geometry.default',
        materials: [{ '*': 'Material.default' }],
        textures: ['Texture.default'],
      },
    },
  };
}

function rUvBox(u: number, v: number, w: number, h: number) {
  const f = { uv: [u, v] as [number, number], uv_size: [w, h] as [number, number] };
  return { north: f, south: f, east: f, west: f, up: f, down: f };
}

/**
 * Overhauled 4-armed obsidian Asura Warlord geometry (256x256 per-face UV atlas):
 * - Broad V-tapered armored torso with molten-crimson channels & recessed armor-caged Aura Core
 * - Connected hip -> thigh -> knee -> shin -> ankle -> foot articulated legs (alternating heavy stride!)
 * - Connected shoulder -> upper arm -> elbow -> forearm -> wrist -> clawed hand for ALL 4 arms
 * - Layered horned crown & battle-skirt pteruges following the body seamlessly
 */
export function buildRaktabijaGeometryJson(): object {
  const UV_PLATE = rUvBox(0, 0, 64, 64);
  const UV_RUNE = rUvBox(64, 0, 64, 64);
  const UV_GOLD = rUvBox(128, 0, 64, 64);
  const UV_HORN = rUvBox(192, 0, 64, 64);
  const UV_FACE = rUvBox(0, 64, 128, 80);
  const UV_CORE = rUvBox(128, 64, 128, 80);
  const UV_SKIRT = rUvBox(0, 144, 64, 64);
  const UV_GAUNT = rUvBox(64, 144, 64, 64);

  return {
    format_version: '1.12.0',
    'minecraft:geometry': [
      {
        description: {
          identifier: 'geometry.bs_raktabija',
          texture_width: 256,
          texture_height: 256,
          visible_bounds_width: 7,
          visible_bounds_height: 8,
          visible_bounds_offset: [0, 3.5, 0],
        },
        bones: [
          { name: 'root', pivot: [0, 0, 0] },
          // Hip group holding articulated left and right legs
          { name: 'legs', parent: 'root', pivot: [0, 22, 0] },
          // Left Leg: hip -> leg_left (thigh) -> shin_left (knee/greave) -> foot_left (ankle/sabaton)
          {
            name: 'leg_left',
            parent: 'legs',
            pivot: [-6.2, 22, 0],
            cubes: [
              { origin: [-10.4, 11.2, -4.6], size: [8.4, 11.4, 9.2], uv: UV_PLATE },
              { origin: [-10.6, 13.0, -5.1], size: [8.8, 2.0, 1.0], uv: UV_GOLD },
            ],
          },
          {
            name: 'shin_left',
            parent: 'leg_left',
            pivot: [-6.2, 11.2, 0],
            cubes: [
              { origin: [-10.8, 9.8, -5.6], size: [9.2, 3.8, 2.2], uv: UV_GOLD },
              { origin: [-10.6, 2.6, -5.0], size: [8.8, 8.8, 10.0], uv: { ...UV_PLATE, north: UV_RUNE.north } },
            ],
          },
          {
            name: 'foot_left',
            parent: 'shin_left',
            pivot: [-6.2, 2.6, 0],
            cubes: [
              { origin: [-10.9, 2.2, -5.2], size: [9.4, 1.8, 10.2], uv: UV_GOLD },
              { origin: [-11.2, 0, -8.2], size: [10.0, 2.8, 13.0], uv: UV_PLATE },
              { origin: [-10.4, 0, -9.8], size: [2.0, 1.8, 2.0], uv: UV_HORN },
              { origin: [-7.2, 0, -10.2], size: [2.0, 1.8, 2.2], uv: UV_HORN },
              { origin: [-4.0, 0, -9.8], size: [2.0, 1.8, 2.0], uv: UV_HORN },
            ],
          },
          // Right Leg: hip -> leg_right (thigh) -> shin_right (knee/greave) -> foot_right (ankle/sabaton)
          {
            name: 'leg_right',
            parent: 'legs',
            pivot: [6.2, 22, 0],
            cubes: [
              { origin: [2.0, 11.2, -4.6], size: [8.4, 11.4, 9.2], uv: UV_PLATE },
              { origin: [1.8, 13.0, -5.1], size: [8.8, 2.0, 1.0], uv: UV_GOLD },
            ],
          },
          {
            name: 'shin_right',
            parent: 'leg_right',
            pivot: [6.2, 11.2, 0],
            cubes: [
              { origin: [1.6, 9.8, -5.6], size: [9.2, 3.8, 2.2], uv: UV_GOLD },
              { origin: [1.8, 2.6, -5.0], size: [8.8, 8.8, 10.0], uv: { ...UV_PLATE, north: UV_RUNE.north } },
            ],
          },
          {
            name: 'foot_right',
            parent: 'shin_right',
            pivot: [6.2, 2.6, 0],
            cubes: [
              { origin: [1.5, 2.2, -5.2], size: [9.4, 1.8, 10.2], uv: UV_GOLD },
              { origin: [1.2, 0, -8.2], size: [10.0, 2.8, 13.0], uv: UV_PLATE },
              { origin: [8.4, 0, -9.8], size: [2.0, 1.8, 2.0], uv: UV_HORN },
              { origin: [5.2, 0, -10.2], size: [2.0, 1.8, 2.2], uv: UV_HORN },
              { origin: [2.0, 0, -9.8], size: [2.0, 1.8, 2.0], uv: UV_HORN },
            ],
          },
          // Heavy V-tapered Asura torso with recessed chest frame for the integrated Aura Core
          {
            name: 'torso',
            parent: 'root',
            pivot: [0, 22, 0],
            cubes: [
              // Armored waist belt & diamond buckle
              { origin: [-11.4, 21.5, -6.4], size: [22.8, 3.6, 12.8], uv: UV_GOLD },
              { origin: [-3.4, 20.8, -7.4], size: [6.8, 4.8, 1.8], pivot: [0, 23.2, -6.5], rotation: [0, 0, 45], uv: UV_CORE },
              // Layered crimson battle-skirt (pteruges) following hip contour
              { origin: [-11.0, 12.8, -6.8], size: [22.0, 9.2, 1.6], pivot: [0, 22, -6.2], rotation: [-7, 0, 0], uv: UV_SKIRT },
              { origin: [-11.0, 12.8, 5.2], size: [22.0, 9.2, 1.6], pivot: [0, 22, 6.2], rotation: [8, 0, 0], uv: UV_SKIRT },
              { origin: [-11.8, 13.6, -5.8], size: [1.6, 8.4, 11.6], pivot: [-11.0, 22, 0], rotation: [0, 0, 7], uv: UV_SKIRT },
              { origin: [10.2, 13.6, -5.8], size: [1.6, 8.4, 11.6], pivot: [11.0, 22, 0], rotation: [0, 0, -7], uv: UV_SKIRT },
              // Sculpted muscular waist/abdomen (V-taper) with layered obsidian lames
              { origin: [-10.4, 25, -6.0], size: [20.8, 9.2, 12.0], uv: { ...UV_PLATE, north: UV_RUNE.north } },
              { origin: [-8.6, 25.8, -6.7], size: [17.2, 2.2, 1.2], uv: UV_PLATE },
              { origin: [-9.2, 29.0, -6.8], size: [18.4, 2.2, 1.2], uv: UV_PLATE },
              { origin: [-9.8, 32.0, -6.9], size: [19.6, 2.0, 1.2], uv: UV_GOLD },
              // Broad heavy Asura chest cuirass
              { origin: [-15.2, 34, -7.6], size: [30.4, 16.0, 15.2], uv: { ...UV_PLATE, north: UV_RUNE.north, south: UV_RUNE.south } },
              // Beveled obsidian-and-gold chest cage framing the recessed Aura Core seamlessly
              { origin: [-13.6, 35.2, -8.8], size: [7.6, 13.6, 1.8], pivot: [-9.8, 42.0, -7.9], rotation: [0, 10, -8], uv: UV_PLATE },
              { origin: [6.0, 35.2, -8.8], size: [7.6, 13.6, 1.8], pivot: [9.8, 42.0, -7.9], rotation: [0, -10, 8], uv: UV_PLATE },
              { origin: [-7.0, 46.2, -9.0], size: [14.0, 2.4, 2.0], uv: UV_GOLD },
              { origin: [-6.4, 34.8, -9.0], size: [12.8, 2.2, 2.0], uv: UV_GOLD },
              // Heavy golden war-collar supporting the horned helm
              { origin: [-11.2, 49.0, -6.4], size: [22.4, 3.0, 14.0], uv: UV_GOLD },
              { origin: [-9.0, 50.8, 5.2], size: [18.0, 7.6, 2.8], pivot: [0, 50.8, 6.6], rotation: [16, 0, 0], uv: UV_PLATE },
              // Integrated shoulder bridges connecting deltoid sockets solidly into chest
              { origin: [-19.4, 43.0, -6.5], size: [6.0, 7.2, 13.0], uv: UV_PLATE },
              { origin: [13.4, 43.0, -6.5], size: [6.0, 7.2, 13.0], uv: UV_PLATE },
              // Lower-arm armored rib sockets anchoring the secondary arms cleanly into torso
              { origin: [-16.6, 32.0, -0.8], size: [4.2, 6.8, 7.2], uv: UV_PLATE },
              { origin: [12.4, 32.0, -0.8], size: [4.2, 6.8, 7.2], uv: UV_PLATE },
              // Connected dorsal armor spines
              { origin: [-1.8, 36.0, 7.2], size: [3.6, 6.8, 4.0], rotation: [-16, 0, 0], uv: UV_RUNE },
              { origin: [-1.8, 43.6, 7.4], size: [3.6, 7.4, 4.4], rotation: [-16, 0, 0], uv: UV_HORN },
            ],
          },
          // Integrated concentric crimson Aura Core recessed cleanly INSIDE the chest cage!
          {
            name: 'aura_core',
            parent: 'torso',
            pivot: [0, 41.2, -8.1],
            cubes: [
              { origin: [-5.2, 36.4, -8.6], size: [10.4, 9.8, 1.8], uv: UV_CORE },
              { origin: [-3.1, 38.2, -9.2], size: [6.2, 6.2, 1.2], pivot: [0, 41.3, -8.6], rotation: [0, 0, 45], uv: UV_CORE },
            ],
          },
          {
            name: 'head',
            parent: 'torso',
            pivot: [0, 50.2, 0],
            cubes: [
              // Sculpted armored Asura war-mask head with blazing red-gold eyes
              { origin: [-6.6, 50.6, -7.0], size: [13.2, 13.2, 13.2], uv: { ...UV_PLATE, north: UV_FACE.north } },
              // Angular overhanging brow ridge & cheek-plate bevel guards
              { origin: [-6.8, 58.6, -8.2], size: [5.4, 1.8, 2.2], pivot: [-4.1, 59.5, -7.1], rotation: [8, 0, -10], uv: UV_PLATE },
              { origin: [1.4, 58.6, -8.2], size: [5.4, 1.8, 2.2], pivot: [4.1, 59.5, -7.1], rotation: [8, 0, 10], uv: UV_PLATE },
              { origin: [-7.6, 51.4, -5.8], size: [1.4, 6.2, 6.0], pivot: [-6.8, 54.5, -2.8], rotation: [0, -10, -8], uv: UV_PLATE },
              { origin: [6.2, 51.4, -5.8], size: [1.4, 6.2, 6.0], pivot: [6.8, 54.5, -2.8], rotation: [0, 10, 8], uv: UV_PLATE },
              // Sculpted chin visor bevel
              { origin: [-4.2, 49.8, -7.6], size: [8.4, 1.8, 1.8], uv: UV_GOLD },
              // Heavy gold brow tiara crown
              { origin: [-7.4, 61.4, -7.8], size: [14.8, 3.0, 14.8], uv: UV_GOLD },
              // Towering central crown crest spike
              { origin: [-2.1, 63.8, -8.2], size: [4.2, 8.8, 2.6], pivot: [0, 63.8, -6.9], rotation: [-10, 0, 0], uv: UV_GOLD },
              { origin: [-1.1, 66.2, -8.8], size: [2.2, 5.6, 1.4], pivot: [0, 66.2, -8.1], rotation: [-10, 0, 0], uv: UV_CORE },
              // Left sweeping 3-segment curved demon horn
              { origin: [-10.0, 62.0, -2.4], size: [3.4, 5.8, 3.6], pivot: [-6.8, 62.0, -0.6], rotation: [-8, 0, -26], uv: UV_HORN },
              { origin: [-13.6, 66.4, -2.2], size: [2.8, 6.6, 2.8], pivot: [-11.2, 66.8, -0.8], rotation: [-18, 0, -14], uv: UV_HORN },
              { origin: [-14.6, 72.2, -3.2], size: [1.9, 6.2, 2.1], pivot: [-13.5, 72.2, -2.1], rotation: [-26, 0, 10], uv: UV_HORN },
              // Right sweeping 3-segment curved demon horn
              { origin: [6.6, 62.0, -2.4], size: [3.4, 5.8, 3.6], pivot: [6.8, 62.0, -0.6], rotation: [-8, 0, 26], uv: UV_HORN },
              { origin: [10.8, 66.4, -2.2], size: [2.8, 6.6, 2.8], pivot: [11.2, 66.8, -0.8], rotation: [-18, 0, 14], uv: UV_HORN },
              { origin: [12.7, 72.2, -3.2], size: [1.9, 6.2, 2.1], pivot: [13.5, 72.2, -2.1], rotation: [-26, 0, -10], uv: UV_HORN },
              // Jaw tusk spikes
              { origin: [-5.6, 50.6, -8.4], size: [1.7, 3.4, 1.7], rotation: [12, 0, -14], uv: UV_HORN },
              { origin: [3.9, 50.6, -8.4], size: [1.7, 3.4, 1.7], rotation: [12, 0, 14], uv: UV_HORN },
            ],
          },
          // === UPPER LEFT ARM (shoulder + pauldron -> elbow -> forearm -> wrist -> clawed hand) ===
          {
            name: 'arm_upper_left',
            parent: 'torso',
            pivot: [-16.6, 46.2, 0],
            cubes: [
              // Attached gold-edged shoulder pauldron seated tightly on deltoid socket
              { origin: [-23.4, 43.2, -7.8], size: [10.6, 6.8, 15.6], pivot: [-16.6, 46.2, 0], rotation: [0, 0, -14], uv: { ...UV_PLATE, up: UV_GOLD.up } },
              { origin: [-22.6, 49.6, -2.0], size: [2.8, 6.8, 3.6], pivot: [-21.0, 49.2, 0], rotation: [0, 0, -20], uv: UV_HORN },
              // Muscular upper arm (bicep/tricep)
              { origin: [-23.2, 34.4, -4.0], size: [7.6, 12.2, 8.0], uv: UV_PLATE },
              // Gold elbow guard cuff
              { origin: [-23.8, 33.4, -4.5], size: [8.8, 2.4, 9.0], uv: UV_GOLD },
            ],
          },
          {
            name: 'forearm_upper_left',
            parent: 'arm_upper_left',
            pivot: [-19.4, 34.2, 0],
            cubes: [
              { origin: [-23.6, 23.4, -4.3], size: [8.4, 11.2, 8.6], uv: UV_GAUNT },
              { origin: [-25.0, 32.2, 1.4], size: [2.6, 3.8, 3.8], pivot: [-23.2, 33.6, 2.0], rotation: [20, 0, -18], uv: UV_HORN },
              { origin: [-24.6, 25.4, -2.2], size: [1.4, 7.6, 4.4], uv: UV_PLATE },
              { origin: [-23.9, 23.0, -4.6], size: [9.0, 2.2, 9.2], uv: UV_GOLD },
            ],
          },
          {
            name: 'hand_upper_left',
            parent: 'forearm_upper_left',
            pivot: [-19.4, 23.2, 0],
            cubes: [
              { origin: [-23.4, 18.6, -4.2], size: [8.0, 5.0, 8.4], uv: UV_GAUNT },
              // Gold armored knuckle ridge & opposable thumb
              { origin: [-23.7, 18.4, -4.6], size: [8.6, 1.8, 2.2], uv: UV_GOLD },
              { origin: [-15.8, 17.6, -2.8], size: [2.0, 3.6, 2.6], pivot: [-15.8, 20.6, -1.6], rotation: [10, 0, 26], uv: UV_GAUNT },
              { origin: [-15.4, 15.6, -2.4], size: [1.4, 2.4, 1.6], pivot: [-15.2, 17.8, -1.6], rotation: [14, 0, 18], uv: UV_HORN },
              { origin: [-23.0, 15.2, -3.6], size: [1.6, 3.8, 1.8], uv: UV_HORN },
              { origin: [-20.2, 14.8, -4.0], size: [1.6, 4.2, 1.8], uv: UV_HORN },
              { origin: [-17.4, 15.2, -3.6], size: [1.6, 3.8, 1.8], uv: UV_HORN },
            ],
          },
          // === UPPER RIGHT ARM (shoulder + pauldron -> elbow -> forearm -> wrist -> clawed hand) ===
          {
            name: 'arm_upper_right',
            parent: 'torso',
            pivot: [16.6, 46.2, 0],
            cubes: [
              { origin: [12.8, 43.2, -7.8], size: [10.6, 6.8, 15.6], pivot: [16.6, 46.2, 0], rotation: [0, 0, 14], uv: { ...UV_PLATE, up: UV_GOLD.up } },
              { origin: [19.8, 49.6, -2.0], size: [2.8, 6.8, 3.6], pivot: [21.0, 49.2, 0], rotation: [0, 0, 20], uv: UV_HORN },
              { origin: [15.6, 34.4, -4.0], size: [7.6, 12.2, 8.0], uv: UV_PLATE },
              { origin: [15.0, 33.4, -4.5], size: [8.8, 2.4, 9.0], uv: UV_GOLD },
            ],
          },
          {
            name: 'forearm_upper_right',
            parent: 'arm_upper_right',
            pivot: [19.4, 34.2, 0],
            cubes: [
              { origin: [15.2, 23.4, -4.3], size: [8.4, 11.2, 8.6], uv: UV_GAUNT },
              { origin: [22.4, 32.2, 1.4], size: [2.6, 3.8, 3.8], pivot: [23.2, 33.6, 2.0], rotation: [20, 0, 18], uv: UV_HORN },
              { origin: [23.2, 25.4, -2.2], size: [1.4, 7.6, 4.4], uv: UV_PLATE },
              { origin: [14.9, 23.0, -4.6], size: [9.0, 2.2, 9.2], uv: UV_GOLD },
            ],
          },
          {
            name: 'hand_upper_right',
            parent: 'forearm_upper_right',
            pivot: [19.4, 23.2, 0],
            cubes: [
              { origin: [15.4, 18.6, -4.2], size: [8.0, 5.0, 8.4], uv: UV_GAUNT },
              // Gold armored knuckle ridge & opposable thumb
              { origin: [15.1, 18.4, -4.6], size: [8.6, 1.8, 2.2], uv: UV_GOLD },
              { origin: [13.8, 17.6, -2.8], size: [2.0, 3.6, 2.6], pivot: [15.8, 20.6, -1.6], rotation: [10, 0, -26], uv: UV_GAUNT },
              { origin: [14.0, 15.6, -2.4], size: [1.4, 2.4, 1.6], pivot: [15.2, 17.8, -1.6], rotation: [14, 0, -18], uv: UV_HORN },
              { origin: [21.4, 15.2, -3.6], size: [1.6, 3.8, 1.8], uv: UV_HORN },
              { origin: [18.6, 14.8, -4.0], size: [1.6, 4.2, 1.8], uv: UV_HORN },
              { origin: [15.8, 15.2, -3.6], size: [1.6, 3.8, 1.8], uv: UV_HORN },
            ],
          },
          // === LOWER LEFT ARM (mid-rib shoulder -> elbow -> forearm -> wrist -> hand) ===
          {
            name: 'arm_lower_left',
            parent: 'torso',
            pivot: [-13.8, 35.8, 2.6],
            cubes: [
              { origin: [-20.4, 30.8, -0.8], size: [7.6, 7.6, 7.0], uv: { ...UV_PLATE, up: UV_GOLD.up } },
              { origin: [-21.0, 29.8, -1.2], size: [8.4, 2.0, 7.8], uv: UV_GOLD },
            ],
          },
          {
            name: 'forearm_lower_left',
            parent: 'arm_lower_left',
            pivot: [-17.4, 30.2, 2.7],
            cubes: [
              { origin: [-21.0, 20.6, -1.0], size: [7.2, 10.0, 7.4], uv: UV_GAUNT },
              { origin: [-21.3, 20.2, -1.3], size: [7.8, 2.0, 8.0], uv: UV_GOLD },
            ],
          },
          {
            name: 'hand_lower_left',
            parent: 'forearm_lower_left',
            pivot: [-17.4, 20.4, 2.7],
            cubes: [
              { origin: [-20.8, 16.4, -0.8], size: [6.8, 4.2, 7.0], uv: UV_GAUNT },
              { origin: [-21.1, 16.2, -1.1], size: [7.4, 1.5, 1.8], uv: UV_GOLD },
              // Opposable thumb & 3 balanced gauntlet fingers
              { origin: [-14.2, 15.6, 0.4], size: [1.7, 2.8, 2.0], pivot: [-14.2, 18.0, 1.4], rotation: [10, 0, 24], uv: UV_HORN },
              { origin: [-20.4, 13.4, -0.4], size: [1.4, 3.2, 1.5], uv: UV_HORN },
              { origin: [-18.1, 13.1, -0.6], size: [1.4, 3.5, 1.5], uv: UV_HORN },
              { origin: [-15.8, 13.4, -0.4], size: [1.4, 3.2, 1.5], uv: UV_HORN },
            ],
          },
          // === LOWER RIGHT ARM (mid-rib shoulder -> elbow -> forearm -> wrist -> hand) ===
          {
            name: 'arm_lower_right',
            parent: 'torso',
            pivot: [13.8, 35.8, 2.6],
            cubes: [
              { origin: [12.8, 30.8, -0.8], size: [7.6, 7.6, 7.0], uv: { ...UV_PLATE, up: UV_GOLD.up } },
              { origin: [12.6, 29.8, -1.2], size: [8.4, 2.0, 7.8], uv: UV_GOLD },
            ],
          },
          {
            name: 'forearm_lower_right',
            parent: 'arm_lower_right',
            pivot: [17.4, 30.2, 2.7],
            cubes: [
              { origin: [13.8, 20.6, -1.0], size: [7.2, 10.0, 7.4], uv: UV_GAUNT },
              { origin: [13.5, 20.2, -1.3], size: [7.8, 2.0, 8.0], uv: UV_GOLD },
            ],
          },
          {
            name: 'hand_lower_right',
            parent: 'forearm_lower_right',
            pivot: [17.4, 20.4, 2.7],
            cubes: [
              { origin: [14.0, 16.4, -0.8], size: [6.8, 4.2, 7.0], uv: UV_GAUNT },
              { origin: [13.7, 16.2, -1.1], size: [7.4, 1.5, 1.8], uv: UV_GOLD },
              // Opposable thumb & 3 balanced gauntlet fingers
              { origin: [12.5, 15.6, 0.4], size: [1.7, 2.8, 2.0], pivot: [14.2, 18.0, 1.4], rotation: [10, 0, -24], uv: UV_HORN },
              { origin: [19.0, 13.4, -0.4], size: [1.4, 3.2, 1.5], uv: UV_HORN },
              { origin: [16.7, 13.1, -0.6], size: [1.4, 3.5, 1.5], uv: UV_HORN },
              { origin: [14.4, 13.4, -0.4], size: [1.4, 3.2, 1.5], uv: UV_HORN },
            ],
          },
        ],
      },
    ],
  };
}

/**
 * Connected miniature clone silhouette matching the corrected 4-armed Raktabija anatomy.
 * Preserves the exact 'geometry.bs_raktabija_echo' ID and translucent echo texture atlas.
 */
export function buildRaktabijaEchoGeometryJson(): object {
  const UV_ARMOR = rUvBox(0, 0, 64, 64);
  const UV_FACE = rUvBox(64, 0, 64, 64);
  const UV_CORE = rUvBox(0, 64, 64, 64);
  const UV_HORN = rUvBox(64, 64, 64, 64);
  return {
    format_version: '1.12.0',
    'minecraft:geometry': [
      {
        description: {
          identifier: 'geometry.bs_raktabija_echo',
          texture_width: 128,
          texture_height: 128,
          visible_bounds_width: 2.6,
          visible_bounds_height: 3.2,
          visible_bounds_offset: [0, 1.5, 0],
        },
        bones: [
          { name: 'body', pivot: [0, 12, 0] },
          {
            name: 'leg_left',
            parent: 'body',
            pivot: [-2.6, 10.6, 0],
            cubes: [
              { origin: [-4.4, 0, -2.2], size: [3.6, 10.8, 4.4], uv: UV_ARMOR },
              { origin: [-4.6, 0, -3.4], size: [4.0, 1.6, 5.4], uv: UV_ARMOR },
            ],
          },
          {
            name: 'leg_right',
            parent: 'body',
            pivot: [2.6, 10.6, 0],
            cubes: [
              { origin: [0.8, 0, -2.2], size: [3.6, 10.8, 4.4], uv: UV_ARMOR },
              { origin: [0.6, 0, -3.4], size: [4.0, 1.6, 5.4], uv: UV_ARMOR },
            ],
          },
          {
            name: 'torso',
            parent: 'body',
            pivot: [0, 10.6, 0],
            cubes: [
              { origin: [-4.8, 10.4, -2.8], size: [9.6, 4.6, 5.6], uv: UV_ARMOR },
              { origin: [-6.6, 14.8, -3.5], size: [13.2, 8.2, 7.0], uv: UV_ARMOR },
              // Integrated recessed dim crimson echo core
              { origin: [-2.4, 16.4, -4.0], size: [4.8, 4.8, 1.2], uv: UV_CORE },
            ],
          },
          {
            name: 'head',
            parent: 'torso',
            pivot: [0, 23.0, 0],
            cubes: [
              { origin: [-3.4, 23.0, -3.4], size: [6.8, 6.8, 6.8], uv: { ...UV_ARMOR, north: UV_FACE.north } },
              { origin: [-4.8, 28.4, -1.0], size: [1.6, 4.4, 1.6], pivot: [-3.8, 28.6, -0.2], rotation: [-10, 0, -24], uv: UV_HORN },
              { origin: [3.2, 28.4, -1.0], size: [1.6, 4.4, 1.6], pivot: [3.8, 28.6, -0.2], rotation: [-10, 0, 24], uv: UV_HORN },
            ],
          },
          {
            name: 'arm_upper_left',
            parent: 'torso',
            pivot: [-7.0, 21.4, 0],
            cubes: [
              { origin: [-9.8, 19.8, -3.0], size: [4.2, 3.0, 6.0], pivot: [-7.0, 21.4, 0], rotation: [0, 0, -14], uv: UV_HORN },
              { origin: [-9.8, 12.6, -1.9], size: [3.2, 8.8, 3.8], uv: UV_ARMOR },
            ],
          },
          {
            name: 'arm_upper_right',
            parent: 'torso',
            pivot: [7.0, 21.4, 0],
            cubes: [
              { origin: [5.6, 19.8, -3.0], size: [4.2, 3.0, 6.0], pivot: [7.0, 21.4, 0], rotation: [0, 0, 14], uv: UV_HORN },
              { origin: [6.6, 12.6, -1.9], size: [3.2, 8.8, 3.8], uv: UV_ARMOR },
            ],
          },
          {
            name: 'arm_lower_left',
            parent: 'torso',
            pivot: [-6.4, 16.4, 1.2],
            cubes: [{ origin: [-9.0, 8.8, -0.6], size: [2.8, 7.8, 3.2], uv: UV_HORN }],
          },
          {
            name: 'arm_lower_right',
            parent: 'torso',
            pivot: [6.4, 16.4, 1.2],
            cubes: [{ origin: [6.2, 8.8, -0.6], size: [2.8, 7.8, 3.2], uv: UV_HORN }],
          },
        ],
      },
    ],
  };
}

export function buildRaktabijaAnimationsJson(): object {
  return {
    format_version: '1.8.0',
    animations: {
      // Asura Idle: grounded heavy breathing, asymmetric 4-arm readiness, hand nuance, subtle core pulse
      'animation.raktabija.idle': {
        loop: true,
        bones: {
          torso: { rotation: ['math.sin(query.anim_time * 52) * 1.6', 0, 0] },
          head: { rotation: ['math.cos(query.anim_time * 52) * 1.2', 'math.sin(query.anim_time * 28) * 2.5', 0] },
          aura_core: { scale: '1.0 + math.sin(query.anim_time * 130) * 0.08' },
          arm_upper_left: { rotation: [-6, 0, '-6 + math.sin(query.anim_time * 52) * 2.5'] },
          forearm_upper_left: { rotation: ['-18 + math.sin(query.anim_time * 52) * 2', 0, 0] },
          hand_upper_left: { rotation: ['-6 + math.cos(query.anim_time * 52) * 4', 0, 0] },
          arm_upper_right: { rotation: [-10, 0, '8 - math.sin(query.anim_time * 52) * 2.5'] },
          forearm_upper_right: { rotation: ['-24 - math.sin(query.anim_time * 52) * 2', 0, 0] },
          hand_upper_right: { rotation: ['-8 - math.cos(query.anim_time * 52) * 4', 0, 0] },
          arm_lower_left: { rotation: [-14, 10, '-12 - math.sin(query.anim_time * 62) * 2.2'] },
          forearm_lower_left: { rotation: [-26, 0, 0] },
          hand_lower_left: { rotation: ['math.sin(query.anim_time * 62) * 4', 0, 0] },
          arm_lower_right: { rotation: [-8, -10, '10 + math.sin(query.anim_time * 62) * 2.2'] },
          forearm_lower_right: { rotation: [-20, 0, 0] },
          hand_lower_right: { rotation: ['-math.sin(query.anim_time * 62) * 4', 0, 0] },
        },
      },
      // Warrior Stalk: heavy alternating leg stride with knee bend & counter-balancing 4 arms
      'animation.raktabija.stalk': {
        loop: true,
        bones: {
          torso: { rotation: [5, 'math.sin(query.anim_time * 140) * 5', 'math.cos(query.anim_time * 140) * 2'] },
          head: { rotation: [-3, '-math.sin(query.anim_time * 140) * 3', 0] },
          leg_left: { rotation: ['math.sin(query.anim_time * 140) * 20', 0, 0] },
          shin_left: { rotation: ['math.max(0, -math.sin(query.anim_time * 140)) * 22', 0, 0] },
          foot_left: { rotation: ['math.min(0, math.sin(query.anim_time * 140)) * 8', 0, 0] },
          leg_right: { rotation: ['-math.sin(query.anim_time * 140) * 20', 0, 0] },
          shin_right: { rotation: ['math.max(0, math.sin(query.anim_time * 140)) * 22', 0, 0] },
          foot_right: { rotation: ['math.min(0, -math.sin(query.anim_time * 140)) * 8', 0, 0] },
          arm_upper_left: { rotation: ['-10 - math.sin(query.anim_time * 140) * 14', 0, -6] },
          forearm_upper_left: { rotation: [-22, 0, 0] },
          hand_upper_left: { rotation: ['-8 - math.sin(query.anim_time * 140) * 6', 0, 0] },
          arm_upper_right: { rotation: ['-10 + math.sin(query.anim_time * 140) * 14', 0, 6] },
          forearm_upper_right: { rotation: [-22, 0, 0] },
          hand_upper_right: { rotation: ['-8 + math.sin(query.anim_time * 140) * 6', 0, 0] },
          arm_lower_left: { rotation: ['-6 + math.sin(query.anim_time * 140) * 10', 0, -10] },
          forearm_lower_left: { rotation: [-18, 0, 0] },
          arm_lower_right: { rotation: ['-6 - math.sin(query.anim_time * 140) * 10', 0, 10] },
          forearm_lower_right: { rotation: [-18, 0, 0] },
        },
      },
      // Caldera Slam: weight shift anticipation -> raised upper slam -> bracing lower arms -> smooth recovery
      'animation.raktabija.attack': {
        animation_length: 1.0,
        bones: {
          torso: {
            rotation: {
              '0.0': [0, 0, 0],
              '0.3': [-16, 0, 0],
              '0.54': [24, 0, 0],
              '0.78': [10, 0, 0],
              '1.0': [0, 0, 0],
            },
          },
          head: {
            rotation: { '0.0': [0, 0, 0], '0.3': [-10, 0, 0], '0.54': [12, 0, 0], '0.8': [4, 0, 0], '1.0': [0, 0, 0] },
          },
          arm_upper_left: {
            rotation: {
              '0.0': [0, 0, -4],
              '0.3': [-92, -10, -22],
              '0.54': [28, 8, -2],
              '0.78': [10, 0, -4],
              '1.0': [0, 0, -4],
            },
          },
          forearm_upper_left: {
            rotation: { '0.0': [-16, 0, 0], '0.3': [-28, 0, 0], '0.54': [-8, 0, 0], '1.0': [-16, 0, 0] },
          },
          hand_upper_left: {
            rotation: { '0.0': [0, 0, 0], '0.3': [-18, 0, 0], '0.54': [16, 0, 0], '1.0': [0, 0, 0] },
          },
          arm_upper_right: {
            rotation: {
              '0.0': [0, 0, 4],
              '0.3': [-96, 10, 22],
              '0.54': [30, -8, 2],
              '0.78': [10, 0, 4],
              '1.0': [0, 0, 4],
            },
          },
          forearm_upper_right: {
            rotation: { '0.0': [-16, 0, 0], '0.3': [-30, 0, 0], '0.54': [-8, 0, 0], '1.0': [-16, 0, 0] },
          },
          hand_upper_right: {
            rotation: { '0.0': [0, 0, 0], '0.3': [-18, 0, 0], '0.54': [16, 0, 0], '1.0': [0, 0, 0] },
          },
          arm_lower_left: {
            rotation: { '0.0': [-10, 0, -8], '0.3': [16, -12, -24], '0.54': [-36, 12, -8], '1.0': [-10, 0, -8] },
          },
          forearm_lower_left: {
            rotation: { '0.0': [-18, 0, 0], '0.3': [-10, 0, 0], '0.54': [-34, 0, 0], '1.0': [-18, 0, 0] },
          },
          arm_lower_right: {
            rotation: { '0.0': [-10, 0, 8], '0.3': [16, 12, 24], '0.54': [-36, -12, 8], '1.0': [-10, 0, 8] },
          },
          forearm_lower_right: {
            rotation: { '0.0': [-18, 0, 0], '0.3': [-10, 0, 0], '0.54': [-34, 0, 0], '1.0': [-18, 0, 0] },
          },
          leg_left: { rotation: { '0.0': [0, 0, 0], '0.3': [-8, 0, 0], '0.54': [10, 0, 0], '1.0': [0, 0, 0] } },
          shin_left: { rotation: { '0.0': [0, 0, 0], '0.3': [10, 0, 0], '0.54': [4, 0, 0], '1.0': [0, 0, 0] } },
          leg_right: { rotation: { '0.0': [0, 0, 0], '0.3': [8, 0, 0], '0.54': [-12, 0, 0], '1.0': [0, 0, 0] } },
          shin_right: { rotation: { '0.0': [0, 0, 0], '0.3': [4, 0, 0], '0.54': [14, 0, 0], '1.0': [0, 0, 0] } },
        },
      },
      // Aura Harvest: 4 arms spread in deliberate ritual formation without stretching or detaching
      'animation.raktabija.aura_harvest': {
        loop: true,
        bones: {
          torso: { rotation: ['-6 + math.sin(query.anim_time * 90) * 1.5', 0, 0] },
          head: { rotation: [-14, 0, 0] },
          arm_upper_left: { rotation: [-24, -12, -52] },
          forearm_upper_left: { rotation: [-22, -14, -8] },
          hand_upper_left: { rotation: [-18, 0, -10] },
          arm_upper_right: { rotation: [-24, 12, 52] },
          forearm_upper_right: { rotation: [-22, 14, 8] },
          hand_upper_right: { rotation: [-18, 0, 10] },
          arm_lower_left: { rotation: [-10, -10, -40] },
          forearm_lower_left: { rotation: [-16, 0, -8] },
          hand_lower_left: { rotation: [-12, 0, -8] },
          arm_lower_right: { rotation: [-10, 10, 40] },
          forearm_lower_right: { rotation: [-16, 0, 8] },
          hand_lower_right: { rotation: [-12, 0, 8] },
          aura_core: { scale: '1.16 + math.sin(query.anim_time * 240) * 0.12' },
        },
      },
      // Echo Siphon: stable upright torso, controlled siphoning hand gestures (ZERO whole-body spinning!)
      'animation.raktabija.echo_siphon': {
        loop: true,
        bones: {
          torso: { rotation: ['math.sin(query.anim_time * 80) * 1.5', 0, 0] },
          head: { rotation: ['6 + math.sin(query.anim_time * 80) * 1.5', 0, 0] },
          arm_upper_left: { rotation: [-58, -14, -22] },
          forearm_upper_left: { rotation: ['-28 + math.sin(query.anim_time * 180) * 5', 0, 0] },
          hand_upper_left: { rotation: ['-18 + math.cos(query.anim_time * 180) * 8', 0, 0] },
          arm_upper_right: { rotation: [-58, 14, 22] },
          forearm_upper_right: { rotation: ['-28 - math.sin(query.anim_time * 180) * 5', 0, 0] },
          hand_upper_right: { rotation: ['-18 - math.cos(query.anim_time * 180) * 8', 0, 0] },
          arm_lower_left: { rotation: [-24, 16, -8] },
          forearm_lower_left: { rotation: [-34, 10, 0] },
          arm_lower_right: { rotation: [-24, -16, 8] },
          forearm_lower_right: { rotation: [-34, -10, 0] },
          aura_core: { scale: '1.14 + math.cos(query.anim_time * 260) * 0.12' },
        },
      },
      'animation.raktabija.clone_bloom': {
        animation_length: 1.3,
        bones: {
          torso: { rotation: { '0.0': [0, 0, 0], '0.48': [-16, 0, 0], '0.85': [6, 0, 0], '1.3': [0, 0, 0] } },
          head: { rotation: { '0.0': [0, 0, 0], '0.48': [-12, 0, 0], '0.88': [8, 0, 0], '1.3': [0, 0, 0] } },
          arm_upper_left: { rotation: { '0.0': [0, 0, -6], '0.48': [-30, 0, -34], '1.3': [0, 0, -6] } },
          forearm_upper_left: { rotation: { '0.0': [-14, 0, 0], '0.5': [-24, -10, -8], '1.3': [-14, 0, 0] } },
          arm_upper_right: { rotation: { '0.0': [0, 0, 6], '0.48': [-30, 0, 34], '1.3': [0, 0, 6] } },
          forearm_upper_right: { rotation: { '0.0': [-14, 0, 0], '0.5': [-24, 10, 8], '1.3': [-14, 0, 0] } },
          arm_lower_left: { rotation: { '0.0': [0, 0, -10], '0.52': [-46, -12, -52], '1.3': [0, 0, -10] } },
          forearm_lower_left: { rotation: { '0.0': [-14, 0, 0], '0.54': [-28, -8, -8], '1.3': [-14, 0, 0] } },
          arm_lower_right: { rotation: { '0.0': [0, 0, 10], '0.52': [-46, 12, 52], '1.3': [0, 0, 10] } },
          forearm_lower_right: { rotation: { '0.0': [-14, 0, 0], '0.54': [-28, 8, 8], '1.3': [-14, 0, 0] } },
          leg_left: { rotation: { '0.0': [0, 0, 0], '0.48': [-6, 0, -3], '1.3': [0, 0, 0] } },
          leg_right: { rotation: { '0.0': [0, 0, 0], '0.48': [-6, 0, 3], '1.3': [0, 0, 0] } },
          aura_core: { scale: { '0.0': 1.0, '0.55': 1.28, '1.3': 1.0 } },
        },
      },
      'animation.raktabija.overcharge_surge': {
        animation_length: 1.4,
        bones: {
          torso: { rotation: { '0.0': [0, 0, 0], '0.55': [-18, 0, 0], '0.96': [14, 0, 0], '1.4': [0, 0, 0] } },
          head: { rotation: { '0.0': [0, 0, 0], '0.58': [-16, 0, 0], '0.98': [10, 0, 0], '1.4': [0, 0, 0] } },
          aura_core: { scale: { '0.0': 1.0, '0.68': 1.32, '1.4': 1.06 } },
          arm_upper_left: { rotation: { '0.0': [0, 0, -6], '0.6': [-104, -10, -28], '1.4': [0, 0, -6] } },
          forearm_upper_left: { rotation: { '0.0': [-14, 0, 0], '0.62': [-22, -8, -6], '1.4': [-14, 0, 0] } },
          hand_upper_left: { rotation: { '0.0': [0, 0, 0], '0.62': [-24, 0, -8], '1.4': [0, 0, 0] } },
          arm_upper_right: { rotation: { '0.0': [0, 0, 6], '0.6': [-104, 10, 28], '1.4': [0, 0, 6] } },
          forearm_upper_right: { rotation: { '0.0': [-14, 0, 0], '0.62': [-22, 8, 6], '1.4': [-14, 0, 0] } },
          hand_upper_right: { rotation: { '0.0': [0, 0, 0], '0.62': [-24, 0, 8], '1.4': [0, 0, 0] } },
          arm_lower_left: { rotation: { '0.0': [0, 0, -10], '0.62': [-34, -8, -42], '1.4': [0, 0, -10] } },
          forearm_lower_left: { rotation: { '0.0': [-14, 0, 0], '0.64': [-26, 0, -6], '1.4': [-14, 0, 0] } },
          arm_lower_right: { rotation: { '0.0': [0, 0, 10], '0.62': [-34, 8, 42], '1.4': [0, 0, 10] } },
          forearm_lower_right: { rotation: { '0.0': [-14, 0, 0], '0.64': [-26, 0, 6], '1.4': [-14, 0, 0] } },
          shin_left: { rotation: { '0.0': [0, 0, 0], '0.56': [10, 0, 0], '1.4': [0, 0, 0] } },
          shin_right: { rotation: { '0.0': [0, 0, 0], '0.56': [10, 0, 0], '1.4': [0, 0, 0] } },
        },
      },
      'animation.raktabija.aura_break': {
        animation_length: 1.6,
        bones: {
          torso: { rotation: { '0.0': [0, 0, 0], '0.32': [-22, 0, 0], '0.88': [20, 0, 0], '1.6': [0, 0, 0] } },
          head: { rotation: { '0.0': [0, 0, 0], '0.38': [24, 0, 0], '0.9': [14, 0, 0], '1.6': [0, 0, 0] } },
          arm_upper_left: { rotation: { '0.0': [0, 0, -6], '0.35': [-14, 0, -24], '0.92': [12, 0, -10], '1.6': [0, 0, -6] } },
          forearm_upper_left: { rotation: { '0.0': [-14, 0, 0], '0.38': [-32, 0, -10], '1.6': [-14, 0, 0] } },
          arm_upper_right: { rotation: { '0.0': [0, 0, 6], '0.35': [-14, 0, 24], '0.92': [12, 0, 10], '1.6': [0, 0, 6] } },
          forearm_upper_right: { rotation: { '0.0': [-14, 0, 0], '0.38': [-32, 0, 10], '1.6': [-14, 0, 0] } },
          arm_lower_left: { rotation: { '0.0': [0, 0, -10], '0.4': [16, 0, -18], '1.6': [0, 0, -10] } },
          arm_lower_right: { rotation: { '0.0': [0, 0, 10], '0.4': [16, 0, 18], '1.6': [0, 0, 10] } },
          leg_left: { rotation: { '0.0': [0, 0, 0], '0.42': [-12, 0, 0], '1.6': [0, 0, 0] } },
          shin_left: { rotation: { '0.0': [0, 0, 0], '0.42': [18, 0, 0], '1.6': [0, 0, 0] } },
          leg_right: { rotation: { '0.0': [0, 0, 0], '0.42': [8, 0, 0], '1.6': [0, 0, 0] } },
          shin_right: { rotation: { '0.0': [0, 0, 0], '0.42': [12, 0, 0], '1.6': [0, 0, 0] } },
          aura_core: { scale: { '0.0': 1.15, '0.4': 0.65, '1.6': 1.0 } },
        },
      },
      'animation.raktabija.surrender': {
        loop: 'hold_on_last_frame',
        animation_length: 2.2,
        bones: {
          torso: { rotation: { '0.0': [0, 0, 0], '1.4': [22, 0, 0], '2.2': [28, 0, 0] } },
          head: { rotation: { '0.0': [0, 0, 0], '2.2': [26, 0, 0] } },
          arm_upper_left: { rotation: { '0.0': [0, 0, -6], '2.2': [20, 0, -2] } },
          forearm_upper_left: { rotation: { '0.0': [-14, 0, 0], '2.2': [-24, 0, 0] } },
          hand_upper_left: { rotation: { '0.0': [0, 0, 0], '2.2': [10, 0, 0] } },
          arm_upper_right: { rotation: { '0.0': [0, 0, 6], '2.2': [20, 0, 2] } },
          forearm_upper_right: { rotation: { '0.0': [-14, 0, 0], '2.2': [-24, 0, 0] } },
          hand_upper_right: { rotation: { '0.0': [0, 0, 0], '2.2': [10, 0, 0] } },
          arm_lower_left: { rotation: { '0.0': [0, 0, -10], '2.2': [18, 0, -4] } },
          arm_lower_right: { rotation: { '0.0': [0, 0, 10], '2.2': [18, 0, 4] } },
          leg_left: { rotation: { '0.0': [0, 0, 0], '2.2': [-8, 0, 0] } },
          shin_left: { rotation: { '0.0': [0, 0, 0], '2.2': [10, 0, 0] } },
          leg_right: { rotation: { '0.0': [0, 0, 0], '2.2': [-8, 0, 0] } },
          shin_right: { rotation: { '0.0': [0, 0, 0], '2.2': [10, 0, 0] } },
          aura_core: { scale: { '0.0': 1.0, '2.2': 0.55 } },
        },
      },
      'animation.raktabija.depart': {
        loop: true,
        bones: {
          torso: { rotation: [24, 0, 0] },
          head: { rotation: [22, 0, 0] },
          arm_upper_left: { rotation: [18, 0, -2] },
          arm_upper_right: { rotation: [18, 0, 2] },
          arm_lower_left: { rotation: [16, 0, -4] },
          arm_lower_right: { rotation: [16, 0, 4] },
          aura_core: { scale: 0.45 },
        },
      },
    },
  };
}

export function buildRaktabijaEchoAnimationsJson(): object {
  return {
    format_version: '1.8.0',
    animations: {
      'animation.raktabija_echo.idle': {
        loop: true,
        bones: {
          body: {
            position: [0, 'math.sin(query.anim_time * 160) * 0.6', 0],
          },
          torso: {
            rotation: ['math.sin(query.anim_time * 120) * 2.5', 0, 0],
          },
          arm_upper_left: { rotation: [-6, 0, '-6 + math.sin(query.anim_time * 140) * 4'] },
          arm_upper_right: { rotation: [-6, 0, '6 - math.sin(query.anim_time * 140) * 4'] },
          arm_lower_left: { rotation: [-10, 0, -10] },
          arm_lower_right: { rotation: [-10, 0, 10] },
          leg_left: { rotation: ['math.sin(query.anim_time * 140) * 8', 0, 0] },
          leg_right: { rotation: ['-math.sin(query.anim_time * 140) * 8', 0, 0] },
        },
      },
    },
  };
}

export function buildRaktabijaAnimationControllerJson(): object {
  return {
    format_version: '1.10.0',
    animation_controllers: {
      'controller.animation.raktabija.main': {
        initial_state: 'idle',
        states: {
          idle: {
            animations: ['idle'],
            transitions: [
              { surrender: "query.property('bs:surrendering') == true" },
              { aura_harvest: "query.property('bs:aura_state') == 1" },
              { echo_siphon: "query.property('bs:aura_state') == 2" },
              { clone_bloom: "query.property('bs:aura_state') == 3" },
              { overcharge_surge: "query.property('bs:aura_state') == 4" },
              { aura_break: "query.property('bs:aura_state') == 5" },
              { attack: "query.property('bs:attack_anim') > 0" },
              { stalk: 'query.ground_speed > 0.1' },
            ],
          },
          stalk: {
            animations: ['stalk', 'idle'],
            transitions: [
              { surrender: "query.property('bs:surrendering') == true" },
              { aura_harvest: "query.property('bs:aura_state') == 1" },
              { echo_siphon: "query.property('bs:aura_state') == 2" },
              { clone_bloom: "query.property('bs:aura_state') == 3" },
              { overcharge_surge: "query.property('bs:aura_state') == 4" },
              { aura_break: "query.property('bs:aura_state') == 5" },
              { attack: "query.property('bs:attack_anim') > 0" },
              { idle: 'query.ground_speed <= 0.1' },
            ],
          },
          attack: {
            animations: ['attack'],
            transitions: [
              { surrender: "query.property('bs:surrendering') == true" },
              { idle: "query.all_animations_finished && query.property('bs:attack_anim') == 0" },
            ],
          },
          aura_harvest: {
            animations: ['aura_harvest'],
            transitions: [
              { surrender: "query.property('bs:surrendering') == true" },
              { aura_break: "query.property('bs:aura_state') == 5" },
              { idle: "query.property('bs:aura_state') == 0" },
            ],
          },
          echo_siphon: {
            animations: ['echo_siphon'],
            transitions: [
              { surrender: "query.property('bs:surrendering') == true" },
              { aura_break: "query.property('bs:aura_state') == 5" },
              { idle: "query.property('bs:aura_state') == 0" },
            ],
          },
          clone_bloom: {
            animations: ['clone_bloom'],
            transitions: [
              { surrender: "query.property('bs:surrendering') == true" },
              { idle: "query.property('bs:aura_state') == 0" },
            ],
          },
          overcharge_surge: {
            animations: ['overcharge_surge'],
            transitions: [
              { surrender: "query.property('bs:surrendering') == true" },
              { idle: "query.property('bs:aura_state') == 0" },
            ],
          },
          aura_break: {
            animations: ['aura_break'],
            transitions: [
              { surrender: "query.property('bs:surrendering') == true" },
              { idle: "query.property('bs:aura_state') == 0" },
            ],
          },
          surrender: {
            animations: ['surrender'],
            transitions: [{ depart: 'query.all_animations_finished' }],
          },
          depart: {
            animations: ['depart'],
          },
        },
      },
    },
  };
}
