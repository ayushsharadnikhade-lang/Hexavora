/**
 * Boss 01: Kaliya Naag — The Poisoned Serpent (Ancient Dungeon)
 *
 * Strictly adheres to the Revised Player-Skin Design Guide:
 * - NO predefined Krishna / hero / NPC model; ALWAYS uses the real Minecraft player.
 * - Dynamic PLAYER_NAME replacement for each player in singleplayer and multiplayer.
 * - Bilingual English ('en') & Hindi ('hi') dialogues with persistent world-entry picker.
 * - Mandatory surrender ending: Kaliya NEVER dies, bows all 5 hoods, opens a calm
 *   magical water portal, departs alive, and awards Ancient Void Seal ONCE.
 * - Zero other bosses are created here (Asura, Shaiva, Vaishnava bosses stay disabled).
 */

export type DialogueLang = 'en' | 'hi';

export interface BilingualLine {
  speaker: 'kaliya' | 'player';
  en: string;
  hi: string;
}

export interface KaliyaAttackSpec {
  id: 'poison_breath' | 'serpent_strike' | 'constricting_coil' | 'toxic_wave';
  animId: 1 | 2 | 3 | 4;
  nameEn: string;
  nameHi: string;
  phaseUnlock: 1 | 2 | 3;
  cooldownSec: number;
  rangeBlocks: number;
  telegraphSec: number;
  durationSec: number;
  multiHit: number;
  summaryEn: string;
  summaryHi: string;
  telegraphEn: string;
  telegraphHi: string;
  counterplayEn: string;
  counterplayHi: string;
  beforeAddonEn: string;
  beforeAddonHi: string;
  upgradeEn: string;
  upgradeHi: string;
}

export interface KaliyaPhaseSpec {
  phase: 1 | 2 | 3;
  nameEn: string;
  nameHi: string;
  hpRange: string;
  behaviorEn: string;
  behaviorHi: string;
  accentHex: string;
}

export const KALIYA_ENTITY_ID = 'bs:kaliya_naag';
export const KALIYA_BASE_HP = 450;
export const KALIYA_BASE_DMG = 6;
export const KALIYA_SURRENDER_HP_FLOOR = 8;

export const KALIYA_PHASES: readonly KaliyaPhaseSpec[] = [
  {
    phase: 1,
    nameEn: 'Serpent King',
    nameHi: 'नागराज',
    hpRange: '100% – 70%',
    behaviorEn: 'Lingering Poison Breath clouds and 3-hit sequential Serpent Strikes.',
    behaviorHi: 'ज़मीन पर फैलते विष-श्वास बादल और 3-प्रहार क्रमिक नाग झपट्टे।',
    accentHex: '#A855F7',
  },
  {
    phase: 2,
    nameEn: 'Void Awakening',
    nameHi: 'शून्य जागरण',
    hpRange: '70% – 35%',
    behaviorEn: '4-hit Serpent Strikes, persistent Constricting Coil binding zone, denser mist.',
    behaviorHi: '4-प्रहार नाग झपट्टे, स्थायी नागपाश कुंडली बंधन क्षेत्र और घनी बैंगनी धुंध।',
    accentHex: '#C084FC',
  },
  {
    phase: 3,
    nameEn: 'Corrupted Waters',
    nameHi: 'दूषित जल',
    hpRange: '35% – 0%',
    behaviorEn: '5-hit combos + sweeping arena-wide Toxic Wave until Kaliya surrenders alive.',
    behaviorHi: '5-प्रहार संयोजन + पूरे अखाड़े में बहती विषैली लहर, जब तक कालिया जीवित समर्पण न करे।',
    accentHex: '#E879F9',
  },
];

export const KALIYA_ATTACKS: readonly KaliyaAttackSpec[] = [
  {
    id: 'poison_breath',
    animId: 1,
    nameEn: 'Poison Breath',
    nameHi: 'विष-श्वास',
    phaseUnlock: 1,
    cooldownSec: 8,
    rangeBlocks: 11,
    telegraphSec: 0.5,
    durationSec: 4,
    multiHit: 4,
    summaryEn: 'Multiple hoods exhale a glowing violet poison cone that settles into a lingering toxic cloud.',
    summaryHi: 'कई फन मिलकर चमकता बैंगनी विष-प्रवाह छोड़ते हैं जो ज़मीन पर विषैले बादल के रूप में टिका रहता है।',
    telegraphEn: 'Hoods flare wide, violet jaws glow & hiss',
    telegraphHi: 'फन फैलते हैं, बैंगनी जबड़े चमकते हैं और फुफकार गूँजती है',
    counterplayEn: 'Sidestep the breath lane; step outside the purple cloud before ticks stack.',
    counterplayHi: 'श्वास की सीध से हटें और बैंगनी बादल के बाहर निकल जाएँ।',
    beforeAddonEn: 'Single instant ring of 10 particles & 1 hit',
    beforeAddonHi: 'केवल 1 पल का छोटा चक्र और 1 सीधा प्रहार',
    upgradeEn: 'Telegraphed multi-head cone + 4s drifting poison cloud pulsing 4 ticks',
    upgradeHi: 'चेतावनी के साथ बहु-फन प्रवाह + 4 सेकंड टिका रहने वाला विषैला बादल (4 झटके)',
  },
  {
    id: 'serpent_strike',
    animId: 2,
    nameEn: 'Serpent Strike',
    nameHi: 'नाग प्रहार',
    phaseUnlock: 1,
    cooldownSec: 6.5,
    rangeBlocks: 8,
    telegraphSec: 0.4,
    durationSec: 1.8,
    multiHit: 3,
    summaryEn: 'Multiple serpent heads lunge in rapid succession across the arena (3/4/5 hits by phase).',
    summaryHi: 'कई नाग फन एक के बाद एक क्रम से झपट्टा मारते हैं (चरण के अनुसार 3/4/5 प्रहार)।',
    telegraphEn: 'Flanking hoods coil back sequentially before lunging',
    telegraphHi: 'बाहरी फन एक-एक कर पीछे तनते हैं और फिर झपटते हैं',
    counterplayEn: 'Strafe sideways between staggered head bites to punish the recovery pause.',
    counterplayHi: 'हर प्रहार के बीच बगल में हटें और विराम के समय वार करें।',
    beforeAddonEn: '1 straight line of dots & 1 flat melee bite',
    beforeAddonHi: 'केवल 1 सीधी रेखा और 1 सामान्य दंश',
    upgradeEn: 'Staggered multi-head lunges (L→R→Center, +outer hoods in P2/P3) with directional trails',
    upgradeHi: 'क्रमिक बहु-फन हमले (बायाँ→दायाँ→मध्य, P2/P3 में बाहरी फन भी) और दिशात्मक चमक',
  },
  {
    id: 'constricting_coil',
    animId: 3,
    nameEn: 'Constricting Coil',
    nameHi: 'नागपाश कुंडली',
    phaseUnlock: 2,
    cooldownSec: 12,
    rangeBlocks: 10,
    telegraphSec: 0.6,
    durationSec: 4.5,
    multiHit: 3,
    summaryEn: 'Creates a swirling magenta-violet binding zone that slows and tethers players caught inside.',
    summaryHi: 'एक घूमता हुआ बैंगनी-गुलाबी बंधन क्षेत्र बनता है जो भीतर फँसे खिलाड़ियों को धीमा कर जकड़ता है।',
    telegraphEn: 'Shrinking ground spiral coil & shulker chime',
    telegraphHi: 'सिकुड़ता ज़मीनी कुंडली चक्र और चेतावनी ध्वनि',
    counterplayEn: 'Dash past the glowing outer rim before the spiral locks in, or exit the zone.',
    counterplayHi: 'चक्र लॉक होने से पहले बाहरी किनारे से बाहर निकलें।',
    beforeAddonEn: '1 instant particle ring + slowness, zero real zone',
    beforeAddonHi: 'सिर्फ़ 1 पल का छल्ला और धीमी गति, कोई वास्तविक क्षेत्र नहीं',
    upgradeEn: '4.5s active double-helix binding zone slowing/pulling only targets inside the rim',
    upgradeHi: '4.5 सेकंड सक्रिय दोहरी-कुंडली बंधन क्षेत्र जो केवल भीतर के लक्ष्य को धीमा और आकर्षित करे',
  },
  {
    id: 'toxic_wave',
    animId: 4,
    nameEn: 'Toxic Wave',
    nameHi: 'विषैली लहर',
    phaseUnlock: 3,
    cooldownSec: 11,
    rangeBlocks: 14,
    telegraphSec: 0.7,
    durationSec: 2.2,
    multiHit: 1,
    summaryEn: 'Sends a rising wall of corrupted purple water surging outward across the stone arena.',
    summaryHi: 'अखाड़े के पार दूषित बैंगनी जल की ऊँची लहर फैलती है और खिलाड़ियों को पीछे धकेलती है।',
    telegraphEn: 'Churning dark-violet splash crest & deep rumble',
    telegraphHi: 'उठता हुआ काला-बैंगनी जल-शिखर और गहरी गड़गड़ाहट',
    counterplayEn: 'Sprint toward the outer pillars or jump cleanly over the crest as it sweeps past.',
    counterplayHi: 'बाहरी स्तंभों की ओर भागें या लहर के गुज़रते समय ठीक वक्त पर कूदें।',
    beforeAddonEn: 'Instant static ring at 4.5m — never travels',
    beforeAddonHi: '4.5m पर स्थिर छल्ला — लहर आगे नहीं बढ़ती थी',
    upgradeEn: 'Traveling corrupted-water crest sweeping 2m → 14m, hitting each player once on contact',
    upgradeHi: '2m से 14m तक यात्रा करती दूषित जल-लहर जो संपर्क के क्षण ही प्रहार करे',
  },
];

export const KALIYA_DIALOGUES: {
  start: readonly BilingualLine[];
  midgame: readonly BilingualLine[];
  defeat: readonly BilingualLine[];
  surrender: readonly BilingualLine[];
} = {
  start: [
    {
      speaker: 'kaliya',
      en: 'Who dares enter my forgotten domain?',
      hi: 'मेरे इस भूले-बिसरे साम्राज्य में कदम रखने का साहस किसने किया?',
    },
    {
      speaker: 'kaliya',
      en: 'Ahh… {PLAYER_NAME}! Another warrior foolish enough to challenge the serpent king!',
      hi: 'आह… {PLAYER_NAME}! एक और योद्धा, जो नागराज को चुनौती देने की मूर्खता कर रहा है!',
    },
    {
      speaker: 'kaliya',
      en: 'These ancient waters belong to me. Prepare yourself!',
      hi: 'ये प्राचीन जल मेरे हैं। खुद को तैयार कर लो!',
    },
  ],
  midgame: [
    {
      speaker: 'kaliya',
      en: 'What?! How can you withstand my venom?',
      hi: 'क्या?! तुम मेरे विष को कैसे सह पा रहे हो?',
    },
    {
      speaker: 'kaliya',
      en: 'You may have wounded me, {PLAYER_NAME}, but the full power of the void has yet to awaken!',
      hi: 'तुमने मुझे घायल भले ही कर दिया हो, {PLAYER_NAME}, पर शून्य की पूरी शक्ति अभी जागना बाकी है!',
    },
  ],
  defeat: [
    {
      speaker: 'player',
      en: 'Your reign over these waters ends here!',
      hi: 'इन जलों पर तुम्हारा शासन यहीं समाप्त होता है!',
    },
    {
      speaker: 'kaliya',
      en: 'Impossible… I have ruled these waters for ages…',
      hi: 'असंभव… मैंने युगों तक इन जलों पर राज किया है…',
    },
    {
      speaker: 'kaliya',
      en: 'Very well, {PLAYER_NAME}. You have proven your strength.',
      hi: 'ठीक है, {PLAYER_NAME}। तुमने अपनी शक्ति सिद्ध कर दी।',
    },
  ],
  surrender: [
    {
      speaker: 'kaliya',
      en: 'Enough…! Your strength surpasses mine, {PLAYER_NAME}!',
      hi: 'बस करो…! तुम्हारी शक्ति मुझसे कहीं अधिक है, {PLAYER_NAME}!',
    },
    {
      speaker: 'kaliya',
      en: 'I surrender. I shall no longer poison these ancient waters.',
      hi: 'मैं समर्पण करता हूँ। अब मैं इन प्राचीन जलों को कभी विषैला नहीं करूँगा।',
    },
    {
      speaker: 'player',
      en: 'Then leave this realm in peace. Let life return to these waters.',
      hi: 'तो इस लोक को शांति से छोड़ दो। इन जलों में जीवन लौट आने दो।',
    },
    {
      speaker: 'kaliya',
      en: 'I accept your mercy, {PLAYER_NAME}. This domain is yours.',
      hi: 'मैं तुम्हारी दया स्वीकार करता हूँ, {PLAYER_NAME}। अब यह साम्राज्य तुम्हारा है।',
    },
  ],
};

export const LANGUAGE_PROMPT_TEXT = {
  titleEn: 'Choose Your Language / अपनी भाषा चुनें',
  bodyEn: 'Pick English or Hindi (हिन्दी) for all Mythic Dungeon boss dialogues and awakening banners.',
  englishButton: 'English (अंग्रेज़ी)',
  hindiButton: 'हिन्दी (Hindi)',
  setEnMsg: '§a[Language] §fEnglish selected for all boss dialogues & banners. Switch anytime: §b/function bs_chakra/choose_lang',
  setHiMsg: '§a[भाषा] §fसभी बॉस संवादों और संदेशों के लिए हिन्दी चुनी गई। कभी भी बदलें: §b/function bs_chakra/choose_lang',
};

export function formatDialogueLine(
  line: BilingualLine,
  lang: DialogueLang,
  playerName: string
): string {
  const safeName = (playerName || 'Warrior').trim() || 'Warrior';
  const raw = lang === 'hi' ? line.hi : line.en;
  return raw.replaceAll('{PLAYER_NAME}', safeName);
}

/**
 * Behavior Pack entity JSON for bs:kaliya_naag.
 * Uses property `bs:surrendering` (bool) & `bs:phase` (int) so the boss
 * can NEVER die normally; lethal hits are intercepted and routed into
 * the mandatory surrender + departure portal sequence.
 */
export function buildKaliyaBehaviorEntityJson(baseHp = KALIYA_BASE_HP): object {
  return {
    format_version: '1.20.80',
    'minecraft:entity': {
      description: {
        identifier: KALIYA_ENTITY_ID,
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
                max_dist: 36,
              },
            ],
          },
          'minecraft:behavior.melee_attack': {
            priority: 3,
            speed_multiplier: 1.05,
            track_target: true,
          },
          'minecraft:movement': { value: 0.24 },
          'minecraft:attack': { damage: KALIYA_BASE_DMG },
        },
        'bs:surrender_peaceful': {
          'minecraft:movement': { value: 0.16 },
          'minecraft:damage_sensor': {
            triggers: [
              {
                cause: 'all',
                deals_damage: false,
              },
            ],
          },
          'minecraft:pushable': {
            is_pushable: false,
            is_pushable_by_piston: false,
          },
        },
      },
      components: {
        'minecraft:type_family': {
          family: ['kaliya_naag', 'boss', 'mythic', 'mob'],
        },
        'minecraft:health': {
          value: baseHp,
          max: baseHp,
        },
        'minecraft:boss': {
          name: '§d§lKaliya Naag §7— The Poisoned Serpent',
          should_darken_sky: true,
          hud_range: 42,
        },
        'minecraft:collision_box': {
          width: 3.8,
          height: 5.4,
        },
        'minecraft:knockback_resistance': {
          value: 0.95,
        },
        'minecraft:fire_immune': {},
        'minecraft:water_movement': {
          drag_factor: 0.98,
        },
        'minecraft:physics': {
          has_gravity: true,
          has_collision: true,
        },
        'minecraft:navigation.walk': {
          can_path_over_water: true,
          avoid_damage_blocks: false,
          can_sink: false,
        },
        'minecraft:movement.basic': {},
        'minecraft:behavior.look_at_player': {
          priority: 6,
          look_distance: 28,
        },
        'minecraft:behavior.random_stroll': {
          priority: 7,
          speed_multiplier: 0.7,
        },
        'minecraft:damage_sensor': {
          triggers: [
            {
              on_damage: {
                filters: { test: 'has_damage', value: 'fatal' },
              },
              deals_damage: false,
            },
            {
              cause: 'fall',
              deals_damage: false,
            },
            {
              cause: 'drowning',
              deals_damage: false,
            },
          ],
        },
        'minecraft:loot': {
          table: 'loot_tables/entities/empty.json',
        },
      },
      events: {
        'minecraft:entity_spawned': {
          add: { component_groups: ['bs:combat_active'] },
        },
        'bs:enter_surrender': {
          set_property: { 'bs:surrendering': true, 'bs:attack_anim': 0 },
          remove: { component_groups: ['bs:combat_active'] },
          add: { component_groups: ['bs:surrender_peaceful'] },
        },
      },
    },
  };
}

export function buildKaliyaClientEntityJson(): object {
  return {
    format_version: '1.10.0',
    'minecraft:client_entity': {
      description: {
        identifier: KALIYA_ENTITY_ID,
        materials: { default: 'entity_alphatest' },
        textures: { default: 'textures/entity/kaliya_naag' },
        geometry: { default: 'geometry.bs_kaliya_naag' },
        animations: {
          idle: 'animation.kaliya_naag.idle',
          move: 'animation.kaliya_naag.move',
          attack: 'animation.kaliya_naag.attack',
          poison_breath: 'animation.kaliya_naag.poison_breath',
          serpent_strike: 'animation.kaliya_naag.serpent_strike',
          constricting_coil: 'animation.kaliya_naag.constricting_coil',
          toxic_wave: 'animation.kaliya_naag.toxic_wave',
          phase_roar: 'animation.kaliya_naag.phase_roar',
          surrender: 'animation.kaliya_naag.surrender',
          depart: 'animation.kaliya_naag.depart',
          kaliya_ctrl: 'controller.animation.kaliya_naag.main',
        },
        scripts: {
          animate: ['kaliya_ctrl'],
        },
        render_controllers: ['controller.render.kaliya_naag'],
        spawn_egg: {
          base_color: '#1A1026',
          overlay_color: '#A855F7',
        },
      },
    },
  };
}

export function buildKaliyaRenderControllerJson(): object {
  return {
    format_version: '1.8.0',
    render_controllers: {
      'controller.render.kaliya_naag': {
        geometry: 'Geometry.default',
        materials: [{ '*': 'Material.default' }],
        textures: ['Texture.default'],
      },
    },
  };
}

function uvBox(u: number, v: number, w: number, h: number) {
  const f = { uv: [u, v] as [number, number], uv_size: [w, h] as [number, number] };
  return { north: f, south: f, east: f, west: f, up: f, down: f };
}

/**
 * Overhauled 5-hooded Kaliya Naag Bedrock geometry (256x256 per-face UV atlas):
 * - Continuous, weight-grounded 3-tier tapered serpent coil flowing seamlessly into torso_crest
 * - 3-bone articulated tail chain (tail_segment -> tail_mid -> tail_tip) for travelling waves
 * - Broad muscular rising cobra torso with bronze-gold ventral scutes & inlaid emerald-gold collar
 * - EXACTLY FIVE cobra hoods (1 dominant central + 2 secondary per side) emerging from a coherent
 *   curved collar-and-neck structure — ZERO detached arms or floating necks
 * - Each hood contains articulated child bones: hood_* (curved neck + cobra hood fan) ->
 *   head_* (readable cranium, brow ridges, nostrils, horns) -> jaw_* (hinged lower jaw, fangs, tongue)
 */
export function buildKaliyaGeometryJson(): object {
  const UV_SCALES = uvBox(0, 0, 64, 64);
  const UV_BELLY = uvBox(64, 0, 64, 64);
  const UV_VOID = uvBox(128, 0, 64, 64);
  const UV_FANG = uvBox(192, 0, 64, 64);
  const UV_HOOD = uvBox(0, 64, 128, 80);
  const UV_HEAD = uvBox(128, 64, 128, 80);
  const UV_TONGUE = uvBox(0, 144, 64, 64);
  const UV_GOLD = uvBox(64, 144, 64, 64);

  const coilCubes: object[] = [];
  // Three continuously overlapping tapered coil rings anchored tightly to the ground
  const ringSpecs = [
    { rx: 20.5, rz: 18.0, y: 0, h: 9.5, w: 12.2, len: 16.0, count: 12, offsetDeg: 0 },
    { rx: 14.8, rz: 13.0, y: 8.0, h: 8.6, w: 10.6, len: 13.8, count: 10, offsetDeg: 18 },
    { rx: 9.5, rz: 8.5, y: 15.2, h: 8.2, w: 9.2, len: 11.8, count: 8, offsetDeg: 0 },
  ];
  for (const r of ringSpecs) {
    for (let i = 0; i < r.count; i++) {
      const deg = r.offsetDeg + (i * 360) / r.count;
      const rad = (deg * Math.PI) / 180;
      const cx = Math.cos(rad) * r.rx;
      const cz = Math.sin(rad) * r.rz;
      const yaw = -deg;
      coilCubes.push({
        origin: [cx - r.w / 2, r.y, cz - r.len / 2],
        size: [r.w, r.h, r.len],
        pivot: [cx, r.y + r.h / 2, cz],
        rotation: [0, yaw, 0],
        uv: {
          north: UV_SCALES.north,
          south: UV_SCALES.south,
          east: UV_BELLY.east,
          west: UV_SCALES.west,
          up: UV_SCALES.up,
          down: UV_BELLY.down,
        },
      });
      // Restrained dorsal ridge spine on every second outer segment
      if (i % 2 === 0 && r.rx >= 14.8) {
        coilCubes.push({
          origin: [cx - 1.2, r.y + r.h - 0.8, cz - 2.6],
          size: [2.4, 3.0, 5.2],
          pivot: [cx, r.y + r.h, cz],
          rotation: [-10, yaw, 0],
          uv: UV_VOID,
        });
      }
    }
  }
  // Solid inner tapered body core sealing the coil rings into one continuous serpent mass
  coilCubes.push(
    { origin: [-14, 0, -12], size: [28, 12, 24], uv: UV_SCALES },
    { origin: [-11.5, 11, -9.5], size: [23, 14, 19], uv: { ...UV_SCALES, north: UV_BELLY.north } },
    { origin: [-9.2, 13, -10.2], size: [18.4, 13, 1.8], uv: UV_BELLY },
    // Bridge joining the coil core continuously into the rear tail root
    { origin: [-7.5, 1.5, 10], size: [15, 10, 10], uv: { ...UV_SCALES, down: UV_BELLY.down } }
  );

  // Broad muscular rising cobra torso transitioning seamlessly into the 5-neck crown base
  const torsoCubes: object[] = [
    // Lower waist seated deeply inside coil plinth (zero seam)
    { origin: [-9.6, 22, -7.2], size: [19.2, 13, 14.4], uv: { ...UV_SCALES, north: UV_BELLY.north } },
    // Mid-chest widening into serpent neck-fan base
    { origin: [-11.8, 34, -7.4], size: [23.6, 11, 14.8], uv: { ...UV_SCALES, north: UV_BELLY.north } },
    // Broad upper neck-bridge cradle supporting all 5 curved necks cleanly
    { origin: [-14.2, 44, -7.2], size: [28.4, 9.5, 14.2], uv: { ...UV_SCALES, north: UV_BELLY.north } },
    // Continuous bronze-gold ventral belly scutes down front chest
    { origin: [-8.8, 22, -8.1], size: [17.6, 30.5, 1.6], uv: UV_BELLY },
    // Sculpted flanking emerald rib bevels framing the torso silhouette
    { origin: [-15.8, 41.5, -5.2], size: [3.2, 11.5, 10.4], pivot: [-14.0, 47.0, 0], rotation: [0, 8, -12], uv: UV_SCALES },
    { origin: [12.6, 41.5, -5.2], size: [3.2, 11.5, 10.4], pivot: [14.0, 47.0, 0], rotation: [0, -8, 12], uv: UV_SCALES },
    // Restrained violet poison veins running along chest flanks
    { origin: [-13.4, 39, -7.2], size: [1.6, 11.5, 1.4], pivot: [-12.6, 45, -6.5], rotation: [0, 0, -6], uv: UV_VOID },
    { origin: [11.8, 39, -7.2], size: [1.6, 11.5, 1.4], pivot: [12.6, 45, -6.5], rotation: [0, 0, 6], uv: UV_VOID },
    // Hammered ancient gold royal collar anchoring all five neck roots
    { origin: [-15.8, 51.2, -8.0], size: [31.6, 3.6, 15.8], uv: UV_GOLD },
    { origin: [-3.2, 49.4, -9.0], size: [6.4, 6.4, 1.8], pivot: [0, 52.6, -8.1], rotation: [0, 0, 45], uv: UV_VOID },
    // Clean dorsal spines along back spine
    { origin: [-1.4, 27, 6.8], size: [2.8, 5.2, 4.2], rotation: [-16, 0, 0], uv: UV_VOID },
    { origin: [-1.4, 35, 7.0], size: [2.8, 6.0, 4.4], rotation: [-16, 0, 0], uv: UV_VOID },
    { origin: [-1.4, 43, 7.0], size: [2.8, 5.6, 4.2], rotation: [-16, 0, 0], uv: UV_VOID },
  ];

  const bones: object[] = [
    { name: 'root', pivot: [0, 0, 0] },
    { name: 'coil_base', parent: 'root', pivot: [0, 8, 0], cubes: coilCubes },
    // Connected 3-bone articulated serpent tail (tail_segment -> tail_mid -> tail_tip)
    {
      name: 'tail_segment',
      parent: 'coil_base',
      pivot: [0, 6.5, 17],
      cubes: [
        { origin: [-6.4, 2.2, 16.5], size: [12.8, 8.6, 13.5], uv: { ...UV_SCALES, down: UV_BELLY.down } },
        { origin: [-1.3, 10.2, 19.5], size: [2.6, 2.8, 6.5], rotation: [-14, 0, 0], uv: UV_VOID },
      ],
    },
    {
      name: 'tail_mid',
      parent: 'tail_segment',
      pivot: [0, 6.8, 29],
      cubes: [
        { origin: [-4.8, 3.6, 28.0], size: [9.6, 6.8, 12.2], uv: { ...UV_SCALES, down: UV_BELLY.down } },
        { origin: [-1.1, 9.8, 30.8], size: [2.2, 3.2, 6.0], rotation: [-18, 0, 0], uv: UV_VOID },
      ],
    },
    {
      name: 'tail_tip',
      parent: 'tail_mid',
      pivot: [0, 7.2, 39.2],
      cubes: [
        { origin: [-3.2, 4.8, 38.2], size: [6.4, 4.8, 10.5], uv: UV_SCALES },
        { origin: [-1.0, 7.5, 42.0], size: [2.0, 5.2, 10.0], rotation: [12, 0, 0], uv: UV_VOID },
        { origin: [-1.6, 5.6, 47.2], size: [3.2, 3.2, 6.5], uv: UV_GOLD },
      ],
    },
    { name: 'torso_crest', parent: 'coil_base', pivot: [0, 26, 0], cubes: torsoCubes },
    { name: 'hoods_group', parent: 'torso_crest', pivot: [0, 52, 0] },
  ];

  // EXACTLY FIVE coherent cobra hoods (1 dominant central + 2 secondary per side)
  // Every neck is rooted deeply inside the golden collar [bx, 51, bz] so zero gaps can open!
  const hoodSpecs = [
    { name: 'hood_center',  suffix: 'center',  bx:   0.0, bz: -1.5, len: 29.0, rotZ:   0, scale: 1.18, forwardArch: -6 },
    { name: 'hood_left_1',  suffix: 'left_1',  bx:  -6.8, bz: -0.5, len: 25.0, rotZ: -17, scale: 0.96, forwardArch: -4 },
    { name: 'hood_right_1', suffix: 'right_1', bx:   6.8, bz: -0.5, len: 25.0, rotZ:  17, scale: 0.96, forwardArch: -4 },
    { name: 'hood_left_2',  suffix: 'left_2',  bx: -11.6, bz:  1.4, len: 21.5, rotZ: -35, scale: 0.84, forwardArch: -2 },
    { name: 'hood_right_2', suffix: 'right_2', bx:  11.6, bz:  1.4, len: 21.5, rotZ:  35, scale: 0.84, forwardArch: -2 },
  ];

  for (const h of hoodSpecs) {
    const s = h.scale;
    const by = 51.0;
    const nw = 6.8 * s;
    const nd = 7.0 * s;
    const hy = by + h.len;
    const hw = 16.8 * s;
    const hh = 17.6 * s;
    const hz = h.bz - 2.6 * s;

    // Neck + expanded cobra hood bone pivoted right at the golden collar socket!
    bones.push({
      name: h.name,
      parent: 'hoods_group',
      pivot: [h.bx, by, h.bz],
      rotation: [h.forwardArch, 0, h.rotZ],
      cubes: [
        // Seated muscular lower neck root buried inside the collar
        {
          origin: [h.bx - nw * 0.56, by - 2.0, h.bz - nd * 0.54],
          size: [nw * 1.12, h.len * 0.58 + 2.0, nd * 1.08],
          uv: { ...UV_SCALES, north: UV_BELLY.north },
        },
        // Upper tapering forward-arching neck segment connecting cleanly to hood & head
        {
          origin: [h.bx - nw * 0.48, by + h.len * 0.46, hz - nd * 0.44],
          size: [nw * 0.96, h.len * 0.58, nd * 0.92],
          pivot: [h.bx, by + h.len * 0.48, h.bz],
          rotation: [8, 0, 0],
          uv: { ...UV_SCALES, north: UV_BELLY.north },
        },
        // Ancient bronze-gold collar socket sleeve hugging the lower neck root
        {
          origin: [h.bx - nw * 0.64, by - 0.8, h.bz - nd * 0.60],
          size: [nw * 1.28, 2.4 * s, nd * 1.20],
          uv: UV_GOLD,
        },
        // Dorsal neck ridge spines curving behind each neck for profile readability
        {
          origin: [h.bx - 0.9 * s, by + h.len * 0.24, h.bz + nd * 0.34],
          size: [1.8 * s, 4.2 * s, 3.0 * s],
          pivot: [h.bx, by + h.len * 0.24, h.bz + nd * 0.34],
          rotation: [-18, 0, 0],
          uv: UV_VOID,
        },
        {
          origin: [h.bx - 0.85 * s, by + h.len * 0.56, hz + nd * 0.30],
          size: [1.7 * s, 3.8 * s, 2.8 * s],
          pivot: [h.bx, by + h.len * 0.56, hz + nd * 0.30],
          rotation: [-16, 0, 0],
          uv: UV_VOID,
        },
        // Ancient bronze-gold neck ring under hood flare
        {
          origin: [h.bx - nw * 0.62, hy - 3.6 * s, hz - nd * 0.52],
          size: [nw * 1.24, 2.2 * s, nd * 1.04],
          uv: UV_GOLD,
        },
        // Wide flared cobra hood central shield (spectacle eyespots on north/south)
        {
          origin: [h.bx - hw / 2, hy - 2.4 * s, hz - 0.6],
          size: [hw, hh, 2.8],
          uv: { ...UV_SCALES, north: UV_HOOD.north, south: UV_HOOD.south },
        },
        // Left & right scalloped cobra hood wings angled subtly forward for 3D depth
        {
          origin: [h.bx - hw * 0.66, hy + 0.8 * s, hz - 0.2],
          size: [hw * 0.34, hh * 0.74, 2.2],
          pivot: [h.bx - hw * 0.46, hy + 5.0 * s, hz + 0.8],
          rotation: [0, 18, -8],
          uv: { ...UV_SCALES, north: UV_HOOD.north, south: UV_HOOD.south },
        },
        {
          origin: [h.bx + hw * 0.32, hy + 0.8 * s, hz - 0.2],
          size: [hw * 0.34, hh * 0.74, 2.2],
          pivot: [h.bx + hw * 0.46, hy + 5.0 * s, hz + 0.8],
          rotation: [0, -18, 8],
          uv: { ...UV_SCALES, north: UV_HOOD.north, south: UV_HOOD.south },
        },
        // Golden crest rim crowning the hood silhouette
        {
          origin: [h.bx - hw * 0.38, hy + hh - 2.6 * s, hz - 1.0],
          size: [hw * 0.76, 2.0 * s, 3.2],
          uv: UV_GOLD,
        },
      ],
    });

    // Articulated head child bone pivoted where the neck enters the skull
    const headPivotY = hy + 5.2 * s;
    const headPivotZ = hz - 1.2;
    bones.push({
      name: `head_${h.suffix}`,
      parent: h.name,
      pivot: [h.bx, headPivotY, headPivotZ],
      cubes: [
        // Sculpted emerald-violet serpent cranium
        {
          origin: [h.bx - 4.4 * s, hy + 3.8 * s, hz - 9.8 * s],
          size: [8.8 * s, 6.0 * s, 9.6 * s],
          uv: { ...UV_SCALES, north: UV_HEAD.north, east: UV_HEAD.east, west: UV_HEAD.west },
        },
        // Tapered forward snout bridge
        {
          origin: [h.bx - 3.3 * s, hy + 4.3 * s, hz - 14.0 * s],
          size: [6.6 * s, 3.8 * s, 5.0 * s],
          uv: { ...UV_SCALES, north: UV_HEAD.north },
        },
        // Sculpted overhanging supraorbital brow ridges for fierce readable eyes
        {
          origin: [h.bx - 4.8 * s, hy + 8.0 * s, hz - 10.6 * s],
          size: [2.8 * s, 1.5 * s, 4.8 * s],
          pivot: [h.bx - 3.4 * s, hy + 8.6 * s, hz - 8.2 * s],
          rotation: [6, 8, -10],
          uv: UV_GOLD,
        },
        {
          origin: [h.bx + 2.0 * s, hy + 8.0 * s, hz - 10.6 * s],
          size: [2.8 * s, 1.5 * s, 4.8 * s],
          pivot: [h.bx + 3.4 * s, hy + 8.6 * s, hz - 8.2 * s],
          rotation: [6, -8, 10],
          uv: UV_GOLD,
        },
        // Tapered viper cheekbone bevel plates widening the skull silhouette
        {
          origin: [h.bx - 5.4 * s, hy + 4.0 * s, hz - 7.8 * s],
          size: [1.6 * s, 3.0 * s, 5.4 * s],
          pivot: [h.bx - 4.6 * s, hy + 5.5 * s, hz - 5.0 * s],
          rotation: [0, -14, -6],
          uv: UV_SCALES,
        },
        {
          origin: [h.bx + 3.8 * s, hy + 4.0 * s, hz - 7.8 * s],
          size: [1.6 * s, 3.0 * s, 5.4 * s],
          pivot: [h.bx + 4.6 * s, hy + 5.5 * s, hz - 5.0 * s],
          rotation: [0, 14, 6],
          uv: UV_SCALES,
        },
        // Sculpted flared snout nostril crest bumps
        {
          origin: [h.bx - 2.6 * s, hy + 7.2 * s, hz - 13.6 * s],
          size: [1.5 * s, 1.3 * s, 2.2 * s],
          uv: UV_SCALES,
        },
        {
          origin: [h.bx + 1.1 * s, hy + 7.2 * s, hz - 13.6 * s],
          size: [1.5 * s, 1.3 * s, 2.2 * s],
          uv: UV_SCALES,
        },
        // Swept-back curved brow horns
        {
          origin: [h.bx - 4.6 * s, hy + 9.0 * s, hz - 4.8 * s],
          size: [1.9 * s, 2.0 * s, 7.2 * s],
          pivot: [h.bx - 3.6 * s, hy + 9.6 * s, hz - 4.8 * s],
          rotation: [24, -14, 0],
          uv: UV_FANG,
        },
        {
          origin: [h.bx + 2.7 * s, hy + 9.0 * s, hz - 4.8 * s],
          size: [1.9 * s, 2.0 * s, 7.2 * s],
          pivot: [h.bx + 3.6 * s, hy + 9.6 * s, hz - 4.8 * s],
          rotation: [24, 14, 0],
          uv: UV_FANG,
        },
        // Controlled luminous violet central forehead crest horn
        {
          origin: [h.bx - 1.0 * s, hy + 9.4 * s, hz - 8.6 * s],
          size: [2.0 * s, 3.0 * s, 4.2 * s],
          pivot: [h.bx, hy + 9.6 * s, hz - 8.6 * s],
          rotation: [30, 0, 0],
          uv: UV_VOID,
        },
        // Upper sharp ivory fangs attached cleanly under upper snout
        {
          origin: [h.bx - 2.5 * s, hy + 2.0 * s, hz - 12.8 * s],
          size: [1.0 * s, 2.8 * s, 1.0 * s],
          pivot: [h.bx - 2.0 * s, hy + 4.4 * s, hz - 12.3 * s],
          rotation: [-8, 0, 0],
          uv: UV_FANG,
        },
        {
          origin: [h.bx + 1.5 * s, hy + 2.0 * s, hz - 12.8 * s],
          size: [1.0 * s, 2.8 * s, 1.0 * s],
          pivot: [h.bx + 2.0 * s, hy + 4.4 * s, hz - 12.3 * s],
          rotation: [-8, 0, 0],
          uv: UV_FANG,
        },
      ],
    });

    // Hinged lower jaw child bone for clean bite & poison-breath mouth animation
    bones.push({
      name: `jaw_${h.suffix}`,
      parent: `head_${h.suffix}`,
      pivot: [h.bx, hy + 3.0 * s, hz - 5.2 * s],
      cubes: [
        {
          origin: [h.bx - 3.0 * s, hy + 1.6 * s, hz - 13.0 * s],
          size: [6.0 * s, 2.1 * s, 7.8 * s],
          uv: { ...UV_SCALES, up: UV_TONGUE.up, down: UV_BELLY.down },
        },
        // Lower interlocking ivory fangs visible when jaw drops in hiss/breath
        {
          origin: [h.bx - 1.9 * s, hy + 3.1 * s, hz - 11.4 * s],
          size: [0.8 * s, 1.5 * s, 0.8 * s],
          pivot: [h.bx - 1.5 * s, hy + 3.2 * s, hz - 11.0 * s],
          rotation: [10, 0, 0],
          uv: UV_FANG,
        },
        {
          origin: [h.bx + 1.1 * s, hy + 3.1 * s, hz - 11.4 * s],
          size: [0.8 * s, 1.5 * s, 0.8 * s],
          pivot: [h.bx + 1.5 * s, hy + 3.2 * s, hz - 11.0 * s],
          rotation: [10, 0, 0],
          uv: UV_FANG,
        },
        // Forked glowing violet venom tongue emerging from open maw
        {
          origin: [h.bx - 0.5 * s, hy + 2.6 * s, hz - 16.8 * s],
          size: [1.0 * s, 0.6 * s, 4.6 * s],
          uv: UV_TONGUE,
        },
        {
          origin: [h.bx - 1.5 * s, hy + 2.5 * s, hz - 18.8 * s],
          size: [0.75 * s, 0.55 * s, 2.4 * s],
          pivot: [h.bx - 0.6 * s, hy + 2.7 * s, hz - 16.6 * s],
          rotation: [8, -22, 0],
          uv: UV_TONGUE,
        },
        {
          origin: [h.bx + 0.75 * s, hy + 2.5 * s, hz - 18.8 * s],
          size: [0.75 * s, 0.55 * s, 2.4 * s],
          pivot: [h.bx + 0.6 * s, hy + 2.7 * s, hz - 16.6 * s],
          rotation: [8, 22, 0],
          uv: UV_TONGUE,
        },
      ],
    });
  }

  return {
    format_version: '1.12.0',
    'minecraft:geometry': [
      {
        description: {
          identifier: 'geometry.bs_kaliya_naag',
          texture_width: 256,
          texture_height: 256,
          visible_bounds_width: 8,
          visible_bounds_height: 9,
          visible_bounds_offset: [0, 4.0, 0],
        },
        bones,
      },
    ],
  };
}

export function buildKaliyaAnimationsJson(): object {
  return {
    format_version: '1.8.0',
    animations: {
      // Kaliya Idle Sway: grounded body, 5 distinct independent head attention rhythms, calm tail wave
      'animation.kaliya_naag.idle': {
        loop: true,
        bones: {
          torso_crest: {
            rotation: ['math.sin(query.anim_time * 58) * 2.5', 'math.sin(query.anim_time * 36) * 3.5', 0],
          },
          hood_center: {
            rotation: ['math.sin(query.anim_time * 66) * 4.5', 'math.sin(query.anim_time * 42) * 3.0', 0],
          },
          head_center: {
            rotation: ['math.cos(query.anim_time * 66) * 3.0', 'math.sin(query.anim_time * 28) * 4.0', 0],
          },
          jaw_center: {
            rotation: ['4 + math.sin(query.anim_time * 90) * 3.5', 0, 0],
          },
          hood_left_1: {
            rotation: ['math.sin(query.anim_time * 72 + 45) * 4.8', 'math.sin(query.anim_time * 38) * 3.2', 'math.cos(query.anim_time * 52) * 2.0'],
          },
          head_left_1: {
            rotation: ['math.cos(query.anim_time * 72 + 55) * 3.2', '5 + math.sin(query.anim_time * 32 + 90) * 5.0', 0],
          },
          hood_right_1: {
            rotation: ['math.sin(query.anim_time * 72 + 165) * 4.8', '-math.sin(query.anim_time * 38) * 3.2', '-math.cos(query.anim_time * 52) * 2.0'],
          },
          head_right_1: {
            rotation: ['math.cos(query.anim_time * 72 + 175) * 3.2', '-5 + math.sin(query.anim_time * 30 + 210) * 5.0', 0],
          },
          hood_left_2: {
            rotation: ['math.sin(query.anim_time * 60 + 95) * 5.2', 'math.cos(query.anim_time * 44) * 3.5', 'math.sin(query.anim_time * 48) * 2.2'],
          },
          head_left_2: {
            rotation: ['math.sin(query.anim_time * 60 + 130) * 3.4', '8 + math.cos(query.anim_time * 26 + 40) * 5.5', 0],
          },
          hood_right_2: {
            rotation: ['math.sin(query.anim_time * 60 + 225) * 5.2', '-math.cos(query.anim_time * 44) * 3.5', '-math.sin(query.anim_time * 48) * 2.2'],
          },
          head_right_2: {
            rotation: ['math.sin(query.anim_time * 60 + 260) * 3.4', '-8 + math.cos(query.anim_time * 27 + 160) * 5.5', 0],
          },
          jaw_left_1: { rotation: ['3 + math.sin(query.anim_time * 84 + 60) * 2.8', 0, 0] },
          jaw_right_1: { rotation: ['3 + math.sin(query.anim_time * 84 + 180) * 2.8', 0, 0] },
          jaw_left_2: { rotation: ['2 + math.sin(query.anim_time * 76 + 115) * 2.6', 0, 0] },
          jaw_right_2: { rotation: ['2 + math.sin(query.anim_time * 76 + 245) * 2.6', 0, 0] },
          tail_segment: { rotation: [0, 'math.sin(query.anim_time * 54) * 10', 0] },
          tail_mid: { rotation: [0, 'math.sin(query.anim_time * 54 - 55) * 14', 0] },
          tail_tip: { rotation: [0, 'math.sin(query.anim_time * 54 - 110) * 18', 0] },
        },
      },
      // Serpentine Slither: continuous travelling wave propagating from head -> torso -> coil -> tail
      'animation.kaliya_naag.move': {
        loop: true,
        bones: {
          coil_base: {
            rotation: [0, 'math.sin(query.anim_time * 150) * 9', 'math.cos(query.anim_time * 150) * 2.0'],
          },
          torso_crest: {
            rotation: ['6 + math.sin(query.anim_time * 150 + 35) * 3.5', 'math.sin(query.anim_time * 150 - 30) * 7', 0],
          },
          hood_center: {
            rotation: ['4 + math.sin(query.anim_time * 150 + 70) * 4', '-math.sin(query.anim_time * 150 - 45) * 5', 0],
          },
          head_center: {
            rotation: ['-3 + math.cos(query.anim_time * 150 + 70) * 2.5', 'math.sin(query.anim_time * 150 - 65) * 3.5', 0],
          },
          hood_left_1: { rotation: ['math.sin(query.anim_time * 150 + 55) * 4', 0, 'math.sin(query.anim_time * 150) * 3'] },
          head_left_1: { rotation: ['math.cos(query.anim_time * 150 + 55) * 2.8', '3', 0] },
          hood_right_1: { rotation: ['math.sin(query.anim_time * 150 + 130) * 4', 0, '-math.sin(query.anim_time * 150) * 3'] },
          head_right_1: { rotation: ['math.cos(query.anim_time * 150 + 130) * 2.8', '-3', 0] },
          hood_left_2: { rotation: ['math.sin(query.anim_time * 150 + 95) * 4.5', '2', 'math.sin(query.anim_time * 150 + 25) * 3.5'] },
          hood_right_2: { rotation: ['math.sin(query.anim_time * 150 + 195) * 4.5', '-2', '-math.sin(query.anim_time * 150 + 25) * 3.5'] },
          tail_segment: { rotation: [0, 'math.sin(query.anim_time * 150 - 70) * 16', 0] },
          tail_mid: { rotation: [0, 'math.sin(query.anim_time * 150 - 135) * 22', 0] },
          tail_tip: { rotation: [0, 'math.sin(query.anim_time * 150 - 200) * 28', 0] },
        },
      },
      // Fang Lunge: coil-back anticipation -> neck-arch lunge -> jaw bite -> counterbalance recovery
      'animation.kaliya_naag.attack': {
        animation_length: 1.0,
        bones: {
          coil_base: {
            rotation: {
              '0.0': [0, 0, 0],
              '0.28': [-4, -4, 0],
              '0.5': [6, 3, 0],
              '0.76': [2, 0, 0],
              '1.0': [0, 0, 0],
            },
          },
          torso_crest: {
            rotation: {
              '0.0': [0, 0, 0],
              '0.28': [-16, 0, 0],
              '0.5': [22, 0, 0],
              '0.74': [8, 0, 0],
              '1.0': [0, 0, 0],
            },
          },
          hood_center: {
            rotation: {
              '0.0': [0, 0, 0],
              '0.28': [-22, 0, 0],
              '0.5': [34, 0, 0],
              '0.74': [10, 0, 0],
              '1.0': [0, 0, 0],
            },
          },
          head_center: {
            rotation: {
              '0.0': [0, 0, 0],
              '0.28': [18, 0, 0],
              '0.5': [-14, 0, 0],
              '0.74': [-4, 0, 0],
              '1.0': [0, 0, 0],
            },
          },
          jaw_center: {
            rotation: {
              '0.0': [0, 0, 0],
              '0.28': [26, 0, 0],
              '0.5': [4, 0, 0],
              '0.74': [10, 0, 0],
              '1.0': [0, 0, 0],
            },
          },
          hood_left_1: {
            rotation: { '0.0': [0, 0, 0], '0.28': [-12, 8, -4], '0.5': [12, 4, -2], '0.78': [4, 2, -1], '1.0': [0, 0, 0] },
          },
          head_left_1: {
            rotation: { '0.0': [0, 0, 0], '0.3': [10, 4, 0], '0.56': [-8, -2, 0], '1.0': [0, 0, 0] },
          },
          hood_right_1: {
            rotation: { '0.0': [0, 0, 0], '0.28': [-12, -8, 4], '0.5': [12, -4, 2], '0.78': [4, -2, 1], '1.0': [0, 0, 0] },
          },
          head_right_1: {
            rotation: { '0.0': [0, 0, 0], '0.3': [10, -4, 0], '0.56': [-8, 2, 0], '1.0': [0, 0, 0] },
          },
          hood_left_2: {
            rotation: { '0.0': [0, 0, 0], '0.32': [-10, 10, -6], '0.58': [8, 5, -2], '1.0': [0, 0, 0] },
          },
          hood_right_2: {
            rotation: { '0.0': [0, 0, 0], '0.32': [-10, -10, 6], '0.58': [8, -5, 2], '1.0': [0, 0, 0] },
          },
          tail_segment: {
            rotation: { '0.0': [0, 0, 0], '0.3': [0, 12, 0], '0.58': [0, -14, 0], '1.0': [0, 0, 0] },
          },
          tail_mid: {
            rotation: { '0.0': [0, 0, 0], '0.36': [0, 16, 0], '0.64': [0, -18, 0], '1.0': [0, 0, 0] },
          },
        },
      },
      // Poison Breath: visible inhalation rise -> all 5 hoods flare & jaws open -> sweeping exhale -> close
      'animation.kaliya_naag.poison_breath': {
        animation_length: 1.8,
        bones: {
          coil_base: {
            rotation: {
              '0.0': [0, 0, 0],
              '0.45': [-5, 0, 0],
              '0.85': [4, -4, 0],
              '1.25': [4, 4, 0],
              '1.8': [0, 0, 0],
            },
          },
          torso_crest: {
            rotation: {
              '0.0': [0, 0, 0],
              '0.45': [-20, 0, 0],
              '0.8': [16, -10, 0],
              '1.2': [14, 10, 0],
              '1.5': [6, 0, 0],
              '1.8': [0, 0, 0],
            },
          },
          hood_center: {
            rotation: {
              '0.0': [0, 0, 0],
              '0.45': [-18, 0, 0],
              '0.8': [24, -8, 0],
              '1.2': [22, 8, 0],
              '1.8': [0, 0, 0],
            },
          },
          head_center: {
            rotation: {
              '0.0': [0, 0, 0],
              '0.45': [12, 0, 0],
              '0.82': [-10, -4, 0],
              '1.24': [-10, 4, 0],
              '1.8': [0, 0, 0],
            },
          },
          jaw_center: {
            rotation: {
              '0.0': [0, 0, 0],
              '0.45': [8, 0, 0],
              '0.75': [32, 0, 0],
              '1.35': [28, 0, 0],
              '1.8': [0, 0, 0],
            },
          },
          hood_left_1: {
            rotation: {
              '0.0': [0, 0, 0],
              '0.48': [-14, 10, -8],
              '0.85': [18, 4, -5],
              '1.3': [16, -4, -3],
              '1.8': [0, 0, 0],
            },
          },
          head_left_1: {
            rotation: { '0.0': [0, 0, 0], '0.52': [8, 6, 0], '0.9': [-8, 2, 0], '1.35': [-6, -2, 0], '1.8': [0, 0, 0] },
          },
          hood_right_1: {
            rotation: {
              '0.0': [0, 0, 0],
              '0.48': [-14, -10, 8],
              '0.85': [18, -4, 5],
              '1.3': [16, 4, 3],
              '1.8': [0, 0, 0],
            },
          },
          head_right_1: {
            rotation: { '0.0': [0, 0, 0], '0.52': [8, -6, 0], '0.9': [-8, -2, 0], '1.35': [-6, 2, 0], '1.8': [0, 0, 0] },
          },
          jaw_left_1: {
            rotation: { '0.0': [0, 0, 0], '0.6': [24, 0, 0], '1.35': [22, 0, 0], '1.8': [0, 0, 0] },
          },
          jaw_right_1: {
            rotation: { '0.0': [0, 0, 0], '0.6': [24, 0, 0], '1.35': [22, 0, 0], '1.8': [0, 0, 0] },
          },
          hood_left_2: {
            rotation: { '0.0': [0, 0, 0], '0.5': [-10, 8, -8], '1.2': [12, 4, -4], '1.8': [0, 0, 0] },
          },
          head_left_2: {
            rotation: { '0.0': [0, 0, 0], '0.55': [6, 8, 0], '1.25': [-6, 2, 0], '1.8': [0, 0, 0] },
          },
          jaw_left_2: {
            rotation: { '0.0': [0, 0, 0], '0.68': [20, 0, 0], '1.35': [18, 0, 0], '1.8': [0, 0, 0] },
          },
          hood_right_2: {
            rotation: { '0.0': [0, 0, 0], '0.5': [-10, -8, 8], '1.2': [12, -4, 4], '1.8': [0, 0, 0] },
          },
          head_right_2: {
            rotation: { '0.0': [0, 0, 0], '0.55': [6, -8, 0], '1.25': [-6, -2, 0], '1.8': [0, 0, 0] },
          },
          jaw_right_2: {
            rotation: { '0.0': [0, 0, 0], '0.68': [20, 0, 0], '1.35': [18, 0, 0], '1.8': [0, 0, 0] },
          },
          tail_segment: {
            rotation: { '0.0': [0, 0, 0], '0.8': [0, 14, 0], '1.2': [0, -14, 0], '1.8': [0, 0, 0] },
          },
        },
      },
      // Coordinated Hood Attack: staggered rotation strikes across all 5 attached necks (ZERO position detachment!)
      'animation.kaliya_naag.serpent_strike': {
        animation_length: 1.9,
        bones: {
          coil_base: {
            rotation: {
              '0.0': [0, 0, 0],
              '0.3': [0, 5, 0],
              '0.65': [0, -5, 0],
              '1.05': [5, 0, 0],
              '1.9': [0, 0, 0],
            },
          },
          torso_crest: {
            rotation: {
              '0.0': [0, 0, 0],
              '0.3': [-8, -10, 0],
              '0.65': [6, 10, 0],
              '1.05': [14, 0, 0],
              '1.45': [8, 0, 0],
              '1.9': [0, 0, 0],
            },
          },
          hood_left_1: {
            rotation: {
              '0.0': [0, 0, 0],
              '0.18': [-18, 8, -4],
              '0.36': [34, -10, 6],
              '0.62': [0, 0, 0],
            },
          },
          head_left_1: {
            rotation: { '0.0': [0, 0, 0], '0.2': [14, 0, 0], '0.38': [-14, -4, 0], '0.62': [0, 0, 0] },
          },
          jaw_left_1: {
            rotation: { '0.0': [0, 0, 0], '0.22': [28, 0, 0], '0.4': [4, 0, 0], '0.62': [0, 0, 0] },
          },
          hood_right_1: {
            rotation: {
              '0.0': [0, 0, 0],
              '0.44': [-18, -8, 4],
              '0.64': [34, 10, -6],
              '0.9': [0, 0, 0],
            },
          },
          head_right_1: {
            rotation: { '0.0': [0, 0, 0], '0.46': [14, 0, 0], '0.66': [-14, 4, 0], '0.9': [0, 0, 0] },
          },
          jaw_right_1: {
            rotation: { '0.0': [0, 0, 0], '0.48': [28, 0, 0], '0.68': [4, 0, 0], '0.9': [0, 0, 0] },
          },
          hood_center: {
            rotation: {
              '0.0': [0, 0, 0],
              '0.78': [-22, 0, 0],
              '1.02': [38, 0, 0],
              '1.36': [0, 0, 0],
            },
          },
          head_center: {
            rotation: { '0.0': [0, 0, 0], '0.8': [18, 0, 0], '1.04': [-16, 0, 0], '1.36': [0, 0, 0] },
          },
          jaw_center: {
            rotation: { '0.0': [0, 0, 0], '0.82': [32, 0, 0], '1.06': [4, 0, 0], '1.36': [0, 0, 0] },
          },
          hood_left_2: {
            rotation: {
              '0.0': [0, 0, 0],
              '1.06': [-14, 10, -5],
              '1.28': [28, -8, 6],
              '1.62': [0, 0, 0],
            },
          },
          head_left_2: {
            rotation: { '0.0': [0, 0, 0], '1.08': [12, 0, 0], '1.3': [-10, -4, 0], '1.62': [0, 0, 0] },
          },
          jaw_left_2: {
            rotation: { '0.0': [0, 0, 0], '1.1': [22, 0, 0], '1.32': [4, 0, 0], '1.62': [0, 0, 0] },
          },
          hood_right_2: {
            rotation: {
              '0.0': [0, 0, 0],
              '1.24': [-14, -10, 5],
              '1.46': [28, 8, -6],
              '1.85': [0, 0, 0],
            },
          },
          head_right_2: {
            rotation: { '0.0': [0, 0, 0], '1.26': [12, 0, 0], '1.48': [-10, 4, 0], '1.85': [0, 0, 0] },
          },
          jaw_right_2: {
            rotation: { '0.0': [0, 0, 0], '1.28': [22, 0, 0], '1.5': [4, 0, 0], '1.85': [0, 0, 0] },
          },
          tail_segment: {
            rotation: { '0.0': [0, 0, 0], '0.36': [0, -14, 0], '0.68': [0, 14, 0], '1.08': [0, -10, 0], '1.9': [0, 0, 0] },
          },
          tail_mid: {
            rotation: { '0.0': [0, 0, 0], '0.46': [0, -18, 0], '0.78': [0, 18, 0], '1.2': [0, -14, 0], '1.9': [0, 0, 0] },
          },
        },
      },
      // Constricting Coil: deliberate tightening coil twist without unnatural full spin snap
      'animation.kaliya_naag.constricting_coil': {
        animation_length: 1.6,
        bones: {
          coil_base: {
            rotation: {
              '0.0': [0, 0, 0],
              '0.45': [0, -32, 0],
              '1.0': [0, 38, 0],
              '1.6': [0, 0, 0],
            },
            scale: {
              '0.0': 1.0,
              '0.55': 1.08,
              '1.1': 0.96,
              '1.6': 1.0,
            },
          },
          torso_crest: {
            rotation: {
              '0.0': [0, 0, 0],
              '0.5': [-14, 18, 0],
              '1.0': [20, -18, 0],
              '1.6': [0, 0, 0],
            },
          },
          hood_center: {
            rotation: { '0.0': [0, 0, 0], '0.5': [-10, 0, 0], '1.0': [22, 0, 0], '1.6': [0, 0, 0] },
          },
          head_center: {
            rotation: { '0.0': [0, 0, 0], '0.5': [8, -10, 0], '1.0': [-8, 10, 0], '1.6': [0, 0, 0] },
          },
          hood_left_2: {
            rotation: { '0.0': [0, 0, 0], '0.55': [-6, 12, -6], '1.05': [16, -8, 6], '1.6': [0, 0, 0] },
          },
          hood_right_2: {
            rotation: { '0.0': [0, 0, 0], '0.55': [-6, -12, 6], '1.05': [16, 8, -6], '1.6': [0, 0, 0] },
          },
          tail_segment: {
            rotation: { '0.0': [0, 0, 0], '0.45': [0, -30, 0], '1.05': [0, 36, 0], '1.6': [0, 0, 0] },
          },
          tail_mid: {
            rotation: { '0.0': [0, 0, 0], '0.55': [0, -36, 0], '1.15': [0, 42, 0], '1.6': [0, 0, 0] },
          },
          tail_tip: {
            rotation: { '0.0': [0, 0, 0], '0.65': [0, -40, 0], '1.25': [0, 44, 0], '1.6': [0, 0, 0] },
          },
        },
      },
      // Toxic Wave: coherent rearing rise & slamming crest wave using bone rotations only
      'animation.kaliya_naag.toxic_wave': {
        animation_length: 1.8,
        bones: {
          coil_base: {
            rotation: { '0.0': [0, 0, 0], '0.52': [-6, 0, 0], '0.88': [7, 0, 0], '1.35': [2, 0, 0], '1.8': [0, 0, 0] },
          },
          torso_crest: {
            rotation: {
              '0.0': [0, 0, 0],
              '0.52': [-24, 0, 0],
              '0.88': [32, 0, 0],
              '1.32': [14, 0, 0],
              '1.8': [0, 0, 0],
            },
          },
          hood_center: {
            rotation: { '0.0': [0, 0, 0], '0.52': [-16, 0, 0], '0.88': [24, 0, 0], '1.8': [0, 0, 0] },
          },
          head_center: {
            rotation: { '0.0': [0, 0, 0], '0.52': [14, 0, 0], '0.88': [-12, 0, 0], '1.8': [0, 0, 0] },
          },
          jaw_center: {
            rotation: { '0.0': [0, 0, 0], '0.52': [20, 0, 0], '0.92': [26, 0, 0], '1.4': [6, 0, 0], '1.8': [0, 0, 0] },
          },
          hood_left_1: {
            rotation: { '0.0': [0, 0, 0], '0.52': [-12, 0, -6], '0.88': [20, 0, 4], '1.8': [0, 0, 0] },
          },
          hood_right_1: {
            rotation: { '0.0': [0, 0, 0], '0.52': [-12, 0, 6], '0.88': [20, 0, -4], '1.8': [0, 0, 0] },
          },
          hood_left_2: {
            rotation: { '0.0': [0, 0, 0], '0.58': [-10, 6, -10], '0.94': [16, -2, 6], '1.8': [0, 0, 0] },
          },
          hood_right_2: {
            rotation: { '0.0': [0, 0, 0], '0.58': [-10, -6, 10], '0.94': [16, 2, -6], '1.8': [0, 0, 0] },
          },
          tail_segment: {
            rotation: { '0.0': [0, 0, 0], '0.52': [-12, 0, 0], '0.9': [18, 0, 0], '1.8': [0, 0, 0] },
          },
          tail_mid: {
            rotation: { '0.0': [0, 0, 0], '0.6': [-14, 0, 0], '0.98': [20, 0, 0], '1.8': [0, 0, 0] },
          },
          tail_tip: {
            rotation: { '0.0': [0, 0, 0], '0.68': [-16, 0, 0], '1.06': [24, 0, 0], '1.8': [0, 0, 0] },
          },
        },
      },
      // Five-Hood Threat Display: all 5 hoods gradually rise, fan outward, and roar with staggered jaws
      'animation.kaliya_naag.phase_roar': {
        animation_length: 1.6,
        bones: {
          coil_base: {
            scale: { '0.0': 1.0, '0.52': 1.04, '1.1': 1.02, '1.6': 1.0 },
          },
          torso_crest: {
            rotation: {
              '0.0': [0, 0, 0],
              '0.48': [-18, 0, 0],
              '1.08': [-14, 0, 0],
              '1.6': [0, 0, 0],
            },
          },
          hood_center: {
            rotation: { '0.0': [0, 0, 0], '0.5': [-10, 0, 0], '1.08': [8, 0, 0], '1.6': [0, 0, 0] },
          },
          head_center: {
            rotation: { '0.0': [0, 0, 0], '0.52': [-12, 0, 0], '1.08': [-6, 0, 0], '1.6': [0, 0, 0] },
          },
          jaw_center: {
            rotation: { '0.0': [0, 0, 0], '0.55': [28, 0, 0], '1.1': [22, 0, 0], '1.6': [0, 0, 0] },
          },
          hood_left_1: {
            rotation: { '0.0': [0, 0, 0], '0.5': [-8, 10, -8], '1.08': [-4, 8, -10], '1.6': [0, 0, 0] },
          },
          head_left_1: {
            rotation: { '0.0': [0, 0, 0], '0.56': [-8, 6, 0], '1.12': [-4, 4, 0], '1.6': [0, 0, 0] },
          },
          jaw_left_1: {
            rotation: { '0.0': [0, 0, 0], '0.6': [22, 0, 0], '1.14': [18, 0, 0], '1.6': [0, 0, 0] },
          },
          hood_right_1: {
            rotation: { '0.0': [0, 0, 0], '0.5': [-8, -10, 8], '1.08': [-4, -8, 10], '1.6': [0, 0, 0] },
          },
          head_right_1: {
            rotation: { '0.0': [0, 0, 0], '0.56': [-8, -6, 0], '1.12': [-4, -4, 0], '1.6': [0, 0, 0] },
          },
          jaw_right_1: {
            rotation: { '0.0': [0, 0, 0], '0.62': [22, 0, 0], '1.16': [18, 0, 0], '1.6': [0, 0, 0] },
          },
          hood_left_2: {
            rotation: { '0.0': [0, 0, 0], '0.55': [-6, 12, -10], '1.12': [-2, 10, -12], '1.6': [0, 0, 0] },
          },
          head_left_2: {
            rotation: { '0.0': [0, 0, 0], '0.6': [-6, 8, 0], '1.16': [-2, 6, 0], '1.6': [0, 0, 0] },
          },
          jaw_left_2: {
            rotation: { '0.0': [0, 0, 0], '0.66': [18, 0, 0], '1.18': [14, 0, 0], '1.6': [0, 0, 0] },
          },
          hood_right_2: {
            rotation: { '0.0': [0, 0, 0], '0.55': [-6, -12, 10], '1.12': [-2, -10, 12], '1.6': [0, 0, 0] },
          },
          head_right_2: {
            rotation: { '0.0': [0, 0, 0], '0.6': [-6, -8, 0], '1.16': [-2, -6, 0], '1.6': [0, 0, 0] },
          },
          jaw_right_2: {
            rotation: { '0.0': [0, 0, 0], '0.68': [18, 0, 0], '1.2': [14, 0, 0], '1.6': [0, 0, 0] },
          },
          tail_segment: {
            rotation: { '0.0': [0, 0, 0], '0.5': [0, 14, 0], '1.05': [0, -14, 0], '1.6': [0, 0, 0] },
          },
        },
      },
      // Respectful Alive Surrender: all 5 curved necks & heads bow smoothly forward (ZERO torso clipping!)
      'animation.kaliya_naag.surrender': {
        loop: 'hold_on_last_frame',
        animation_length: 2.2,
        bones: {
          torso_crest: {
            rotation: {
              '0.0': [0, 0, 0],
              '1.3': [28, 0, 0],
              '2.2': [36, 0, 0],
            },
          },
          hood_center: {
            rotation: { '0.0': [0, 0, 0], '1.4': [24, 0, 0], '2.2': [30, 0, 0] },
          },
          head_center: {
            rotation: { '0.0': [0, 0, 0], '1.5': [12, 0, 0], '2.2': [16, 0, 0] },
          },
          hood_left_1: {
            rotation: { '0.0': [0, 0, 0], '1.5': [20, 6, 4], '2.2': [26, 8, 6] },
          },
          head_left_1: {
            rotation: { '0.0': [0, 0, 0], '1.6': [10, 4, 0], '2.2': [12, 4, 0] },
          },
          hood_right_1: {
            rotation: { '0.0': [0, 0, 0], '1.5': [20, -6, -4], '2.2': [26, -8, -6] },
          },
          head_right_1: {
            rotation: { '0.0': [0, 0, 0], '1.6': [10, -4, 0], '2.2': [12, -4, 0] },
          },
          hood_left_2: {
            rotation: { '0.0': [0, 0, 0], '1.6': [16, 10, 6], '2.2': [22, 12, 8] },
          },
          head_left_2: {
            rotation: { '0.0': [0, 0, 0], '1.7': [8, 4, 0], '2.2': [10, 4, 0] },
          },
          hood_right_2: {
            rotation: { '0.0': [0, 0, 0], '1.6': [16, -10, -6], '2.2': [22, -12, -8] },
          },
          head_right_2: {
            rotation: { '0.0': [0, 0, 0], '1.7': [8, -4, 0], '2.2': [10, -4, 0] },
          },
          jaw_center: {
            rotation: { '0.0': [0, 0, 0], '1.2': [-2, 0, 0], '2.2': [-2, 0, 0] },
          },
          tail_segment: {
            rotation: { '0.0': [0, 0, 0], '1.5': [0, -8, 0], '2.2': [0, -6, 0] },
          },
          tail_mid: {
            rotation: { '0.0': [0, 0, 0], '1.7': [0, -10, 0], '2.2': [0, -8, 0] },
          },
        },
      },
      'animation.kaliya_naag.depart': {
        loop: true,
        bones: {
          coil_base: {
            rotation: [0, 'math.sin(query.anim_time * 90) * 8', 0],
          },
          torso_crest: {
            rotation: [26, 0, 0],
          },
          hood_center: { rotation: [22, 0, 0] },
          head_center: { rotation: [12, 0, 0] },
          hood_left_1: { rotation: [18, 6, 4] },
          hood_right_1: { rotation: [18, -6, -4] },
          hood_left_2: { rotation: [14, 10, 6] },
          hood_right_2: { rotation: [14, -10, -6] },
          tail_segment: { rotation: [0, 'math.sin(query.anim_time * 90 - 45) * 12', 0] },
          tail_mid: { rotation: [0, 'math.sin(query.anim_time * 90 - 95) * 16', 0] },
          tail_tip: { rotation: [0, 'math.sin(query.anim_time * 90 - 140) * 18', 0] },
        },
      },
    },
  };
}

export function buildKaliyaAnimationControllerJson(): object {
  const attackTransitions = [
    { surrender: "query.property('bs:surrendering') == true" },
    { poison_breath: "query.property('bs:attack_anim') == 1" },
    { serpent_strike: "query.property('bs:attack_anim') == 2" },
    { constricting_coil: "query.property('bs:attack_anim') == 3" },
    { toxic_wave: "query.property('bs:attack_anim') == 4" },
  ];
  return {
    format_version: '1.10.0',
    animation_controllers: {
      'controller.animation.kaliya_naag.main': {
        initial_state: 'idle',
        states: {
          idle: {
            animations: ['idle'],
            transitions: [
              ...attackTransitions,
              { move: 'query.ground_speed > 0.1' },
            ],
          },
          move: {
            animations: ['move', 'idle'],
            transitions: [
              ...attackTransitions,
              { idle: 'query.ground_speed <= 0.1' },
            ],
          },
          poison_breath: {
            animations: ['poison_breath'],
            transitions: [
              { surrender: "query.property('bs:surrendering') == true" },
              { idle: "query.all_animations_finished && query.property('bs:attack_anim') == 0" },
            ],
          },
          serpent_strike: {
            animations: ['serpent_strike'],
            transitions: [
              { surrender: "query.property('bs:surrendering') == true" },
              { idle: "query.all_animations_finished && query.property('bs:attack_anim') == 0" },
            ],
          },
          constricting_coil: {
            animations: ['constricting_coil'],
            transitions: [
              { surrender: "query.property('bs:surrendering') == true" },
              { idle: "query.all_animations_finished && query.property('bs:attack_anim') == 0" },
            ],
          },
          toxic_wave: {
            animations: ['toxic_wave'],
            transitions: [
              { surrender: "query.property('bs:surrendering') == true" },
              { idle: "query.all_animations_finished && query.property('bs:attack_anim') == 0" },
            ],
          },
          attack: {
            animations: ['attack'],
            transitions: [
              { surrender: "query.property('bs:surrendering') == true" },
              { idle: "query.all_animations_finished && query.property('bs:attack_anim') == 0" },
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

/** Minimal empty loot table so Kaliya NEVER drops normal mob corpse loot on death. */
export function buildEmptyLootTableJson(): object {
  return {
    pools: [],
  };
}
