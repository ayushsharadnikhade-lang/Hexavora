/**
 * Boss 03: Mahadev — The Ascetic Lord (Shaiva Dungeon)
 *
 * Strictly adheres to the Boss 03 Design Guide:
 * - Real Minecraft player ONLY (NO fixed hero model, NO Krishna NPC, NO player replacement).
 * - Dynamic {PLAYER_NAME} substitution in English ('en') & Hindi ('hi').
 * - Polite, calm, wise, dignified divine guardian — NEVER cruel, arrogant, mocking, or parodied.
 * - Spawns ONLY after completing Shaiva Dungeon Level 10 (10/10).
 * - Mandatory non-lethal Divine Recognition ending: NEVER dies, lowers Trishul, calms aura,
 *   delivers blessing + Vishnu/unknown-danger foreshadowing (without revealing the hidden threat),
 *   awards Mahavira Sword + Shaiva Trishul Seal ONCE, grants Rank IV Mahadev Aura, unlocks
 *   Vaishnava Dungeon, and departs peacefully in divine light.
 */

import type { BilingualLine } from './kaliyaNaag';

export const MAHADEV_ENTITY_ID = 'bs:mahadev';
export const MAHAVIRA_SWORD_ID = 'blocksmith:mahavira_sword';
export const MAHAVIRA_SWORD_ICON_KEY = 'blocksmith_mahavira_sword';
export const MAHADEV_BASE_HP = 920;
export const MAHADEV_BASE_DMG = 11;
export const MAHADEV_SURRENDER_HP_FLOOR = 10;

export const MAHADEV_VOICE_PARIKSHA_EVENT = 'bs_mahadev.pariksha';
export const MAHADEV_VOICE_PARIKSHA_PATH = 'sounds/bs_mahadev/pariksha';

export const MAHAVIRA_SWORD_STATS = {
  damage: 11,
  durability: 1850,
  enchantability: 18,
  rarityEn: 'Mythic',
  rarityHi: 'पौराणिक (Mythic)',
  sourceEn: 'Pass Mahadev’s Trial',
  sourceHi: 'महादेव की परीक्षा पूर्ण करने पर',
  effectEn: 'Divine Power, Blessing',
  effectHi: 'दिव्य शक्ति, आशीर्वाद',
  displayNameEn: 'Mahavira Sword',
  displayNameHi: 'महावीर तलवार',
  subtitleEn: 'Divine Blade of Lord Mahadev',
  subtitleHi: 'भगवान महादेव की दिव्य तलवार',
  minecraftDisplayName: '§b§lMahavira Sword §7(Mythic)',
  loreEn: 'Ornate gold-and-sapphire blade etched with the sacred Om and wrapped in azure divine fire.',
  loreHi: 'पावन ॐ और नीली दिव्य अग्नि से सुसज्जित स्वर्ण एवं नीलमणि की दिव्य तलवार।',
  slashCooldownSec: 6,
  slashRangeBlocks: 7,
  slashDamageBonus: 8,
} as const;

export const MAHAVIRA_SWORD_QUOTES = {
  primaryEn: '“A weapon not just of power, but of divine purpose.”',
  primaryHi: '“यह केवल शक्ति का नहीं, बल्कि दिव्य उद्देश्य का शस्त्र है।”',
  secondaryEn: '“May it guide you towards truth and victory.”',
  secondaryHi: '“यह तुम्हें सत्य और विजय के मार्ग की ओर अग्रसर करे।”',
} as const;

export interface MahaviraSwordEffectSpec {
  id: 'blue_aura_trail' | 'om_particles' | 'divine_slash' | 'spiritual_glow';
  nameEn: string;
  nameHi: string;
  summaryEn: string;
  summaryHi: string;
  accentHex: string;
}

export const MAHAVIRA_SWORD_EFFECTS: readonly MahaviraSwordEffectSpec[] = [
  {
    id: 'blue_aura_trail',
    nameEn: 'Blue Aura Trail',
    nameHi: 'नीली आभा धारा',
    summaryEn: 'Azure soul-flame motes stream along the blade while held or sprinting.',
    summaryHi: 'तलवार धारण करते या दौड़ते समय ब्लेड के साथ नीली दिव्य लौ बहती है।',
    accentHex: '#38BDF8',
  },
  {
    id: 'om_particles',
    nameEn: 'Om Particles',
    nameHi: 'ॐ कण प्रभाव',
    summaryEn: 'Radiant sacred blue rune bursts erupt on melee strikes and activations.',
    summaryHi: 'प्रत्येक प्रहार पर पावन नीले ॐ ऊर्जा-कण प्रस्फुटित होते हैं।',
    accentHex: '#60A5FA',
  },
  {
    id: 'divine_slash',
    nameEn: 'Divine Slash Effect',
    nameHi: 'दिव्य प्रहार तरंग',
    summaryEn: 'Use / right-click unleashes a sweeping blue crescent shockwave (6s CD).',
    summaryHi: 'उपयोग करने पर सामने नीली अर्धचंद्र ऊर्जा-तरंग निकलती है (6s कूलडाउन)।',
    accentHex: '#0EA5E9',
  },
  {
    id: 'spiritual_glow',
    nameEn: 'Spiritual Glow',
    nameHi: 'आध्यात्मिक तेज',
    summaryEn: 'Wielding the blade grants calm Speed I & Resistance I divine protection.',
    summaryHi: 'धारक को शांत गति I एवं सुरक्षा I का आध्यात्मिक आशीर्वाद मिलता है।',
    accentHex: '#FBBF24',
  },
];

export type MahadevAnimPreviewId =
  | 'greeting'
  | 'trishul_stance'
  | 'rudra_tandav'
  | 'crescent_moon_guard'
  | 'third_eye_judgment'
  | 'blessing';

export interface MahadevAnimSpec {
  id: MahadevAnimPreviewId;
  stateCode: 1 | 2 | 3 | 4 | 5 | 6;
  nameEn: string;
  nameHi: string;
  actionEn: string;
  actionHi: string;
  purposeEn: string;
  purposeHi: string;
}

export interface MahadevAttackSpec {
  id:
    | 'trishul_strike'
    | 'mahakaal_aura'
    | 'neelkanth_wave'
    | 'rudra_tandav'
    | 'trishul_rain'
    | 'crescent_moon_guard'
    | 'shiva_tandav'
    | 'third_eye_judgment';
  nameEn: string;
  nameHi: string;
  phaseUnlock: 1 | 2 | 3;
  cooldownSec: number;
  rangeBlocks: number;
  summaryEn: string;
  summaryHi: string;
  telegraphEn: string;
  telegraphHi: string;
  counterplayEn: string;
  counterplayHi: string;
}

export interface MahadevPhaseSpec {
  phase: 1 | 2 | 3;
  nameEn: string;
  nameHi: string;
  hpRange: string;
  behaviorEn: string;
  behaviorHi: string;
  accentHex: string;
}

export const MAHADEV_ANIM_STATES: readonly MahadevAnimSpec[] = [
  {
    id: 'greeting',
    stateCode: 1,
    nameEn: 'Greeting',
    nameHi: 'अभिवादन',
    actionEn: 'Rests the Trishul upright with a calm, dignified nod to the challenger.',
    actionHi: 'त्रिशूल सीधा रखकर शांत और गरिमापूर्ण अभिवादन करते हैं।',
    purposeEn: 'Opens the sacred trial respectfully before combat begins.',
    purposeHi: 'युद्ध आरंभ होने से पहले सम्मानपूर्वक परीक्षा का स्वागत।',
  },
  {
    id: 'trishul_stance',
    stateCode: 2,
    nameEn: 'Trishul Stance',
    nameHi: 'त्रिशूल मुद्रा',
    actionEn: 'Blue-white cosmic energy traces the three prongs in measured readiness.',
    actionHi: 'नीली-श्वेत दिव्य ऊर्जा त्रिशूल के तीनों शूलों पर प्रवाहित होती है।',
    purposeEn: 'Prepares sequential shockwave lanes and Neelkanth waves.',
    purposeHi: 'क्रमबद्ध तरंग-रेखाओं और नीलकंठ लहरों की तैयारी।',
  },
  {
    id: 'rudra_tandav',
    stateCode: 3,
    nameEn: 'Rudra Tandav',
    nameHi: 'रुद्र तांडव',
    actionEn: 'Sweeps into rhythmic multi-directional arcs surrounded by storm lightning.',
    actionHi: 'दिव्य विद्युत् के बीच लयबद्ध बहु-दिशा प्रहारों की गति।',
    purposeEn: 'Tests footwork rhythm with readable pauses between strikes.',
    purposeHi: 'प्रहारों के बीच विराम के साथ आपकी लय और संतुलन की परीक्षा।',
  },
  {
    id: 'crescent_moon_guard',
    stateCode: 4,
    nameEn: 'Crescent Guard',
    nameHi: 'अर्धचंद्र रक्षा',
    actionEn: 'The crescent-moon halo expands into a serene azure barrier.',
    actionHi: 'अर्धचंद्र प्रभामंडल एक शांत नीली रक्षा-ढाल में फैलता है।',
    purposeEn: 'Reduces incoming damage; wait it out or timed counter breaks stance.',
    purposeHi: 'क्षति कम होती है; प्रतीक्षा करें या सटीक प्रहार से मुद्रा तोड़ें।',
  },
  {
    id: 'third_eye_judgment',
    stateCode: 5,
    nameEn: 'Third-Eye Flare',
    nameHi: 'त्रिनेत्र दृष्टि',
    actionEn: 'The Ajna mark ignites brightly before projecting a focused beam line.',
    actionHi: 'आज्ञा चक्र तेज़ी से चमकता है और सीधी रेखा में दिव्य किरण साधता है।',
    purposeEn: 'Long warning lets skilled players sidestep safely (no insta-kill).',
    purposeHi: 'लंबी चेतावनी से बगल हटना संभव है (कोई तत्काल मृत्यु नहीं)।',
  },
  {
    id: 'blessing',
    stateCode: 6,
    nameEn: 'Blessing',
    nameHi: 'आशीर्वाद',
    actionEn: 'Lowers the Trishul peacefully; blue flames soften into serene drifting light.',
    actionHi: 'त्रिशूल शांत भाव से नीचे झुकाते हैं; ज्वालाएँ कोमल प्रकाश बन जाती हैं।',
    purposeEn: 'Non-lethal recognition ending granting Mahavira Sword & Seal.',
    purposeHi: 'सम्मानजनक अंत — महावीर तलवार और शैव त्रिशूल मुद्रा का वरदान।',
  },
];

export const MAHADEV_PHASES: readonly MahadevPhaseSpec[] = [
  {
    phase: 1,
    nameEn: 'Sacred Trial',
    nameHi: 'पावन परीक्षा',
    hpRange: '100% – 70%',
    behaviorEn: 'Measured Trishul Strike, Neelkanth Wave, and Mahakaal Aura; teaches timing.',
    behaviorHi: 'संतुलित त्रिशूल प्रहार, नीलकंठ तरंग और महाकाल आभा; समय की समझ सिखाता है।',
    accentHex: '#38BDF8',
  },
  {
    phase: 2,
    nameEn: "Rudra's Rhythm",
    nameHi: 'रुद्र की लय',
    hpRange: '70% – 35%',
    behaviorEn: 'Faster Rudra Tandav, Trishul Rain, and Crescent Moon Guard; tighter fair windows.',
    behaviorHi: 'तेज़ रुद्र तांडव, त्रिशूल वर्षा और अर्धचंद्र रक्षा; चुनौतीपूर्ण किंतु निष्पक्ष अवसर।',
    accentHex: '#60A5FA',
  },
  {
    phase: 3,
    nameEn: "Mahadev's Resolve",
    nameHi: 'महादेव का संकल्प',
    hpRange: '35% – 0%',
    behaviorEn: 'Shiva Tandav and Third-Eye Judgment with clear telegraphs and recovery windows.',
    behaviorHi: 'शिव तांडव और त्रिनेत्र निर्णय; स्पष्ट चेतावनी व विश्राम अवसर सहित।',
    accentHex: '#BAE6FD',
  },
];

export const MAHADEV_ATTACKS: readonly MahadevAttackSpec[] = [
  {
    id: 'trishul_strike',
    nameEn: 'Trishul Strike',
    nameHi: 'त्रिशूल प्रहार',
    phaseUnlock: 1,
    cooldownSec: 8,
    rangeBlocks: 12,
    summaryEn: 'Three sequential blue shockwave lanes surge forward across the sanctum.',
    summaryHi: 'तीन क्रमबद्ध नीली ऊर्जा-तरंगें मंदिर के फर्श पर आगे बढ़ती हैं।',
    telegraphEn: 'Prongs glow bright cyan with 3 forward lane markers',
    telegraphHi: 'त्रिशूल के शूल चमकते हैं और तीन रेखाएँ दिखाई देती हैं',
    counterplayEn: 'Read the lane markers and dodge between waves.',
    counterplayHi: 'रेखाओं को देखकर लहरों के बीच से बचें।',
  },
  {
    id: 'mahakaal_aura',
    nameEn: 'Mahakaal Aura',
    nameHi: 'महाकाल आभा',
    phaseUnlock: 1,
    cooldownSec: 11,
    rangeBlocks: 8,
    summaryEn: 'Expanding divine field applies brief slow/stagger pressure (no stun-lock).',
    summaryHi: 'फैलता हुआ दिव्य क्षेत्र हल्की धीमी गति व दबाव डालता है (कोई निरंतर जकड़न नहीं)।',
    telegraphEn: 'Clear expanding blue ring and resonant bell tone',
    telegraphHi: 'फैलता नीला चक्र और गंभीर घंटी की ध्वनि',
    counterplayEn: 'Step outside the ring telegraph before the pulse.',
    counterplayHi: 'स्पंदन से पहले नीले चक्र से बाहर निकलें।',
  },
  {
    id: 'neelkanth_wave',
    nameEn: 'Neelkanth Wave',
    nameHi: 'नीलकंठ तरंग',
    phaseUnlock: 1,
    cooldownSec: 9,
    rangeBlocks: 14,
    summaryEn: 'Focused blue energy wave sweeps across the arena with clean dodge lanes.',
    summaryHi: 'सघन नीली ऊर्जा-तरंग अखाड़े में सीधी बढ़ती है।',
    telegraphEn: 'Horizontal azure crest gathers ahead of Mahadev',
    telegraphHi: 'सामने क्षैतिज नीली ऊर्जा-शिखा बनती है',
    counterplayEn: 'Dodge sideways or step behind cover.',
    counterplayHi: 'बगल की ओर हटें या आड़ लें।',
  },
  {
    id: 'rudra_tandav',
    nameEn: 'Rudra Tandav',
    nameHi: 'रुद्र तांडव',
    phaseUnlock: 2,
    cooldownSec: 12,
    rangeBlocks: 10,
    summaryEn: 'Rapid multi-directional divine strikes in a rhythmic pattern with pauses.',
    summaryHi: 'विराम के साथ लयबद्ध बहु-दिशा दिव्य प्रहारों की श्रृंखला।',
    telegraphEn: 'Overhead storm crackle and spinning blue arcs',
    telegraphHi: 'आसमान में गर्जना और घूमते नीले चाप',
    counterplayEn: 'Learn the rhythm and strike during the pauses.',
    counterplayHi: 'लय समझें और विराम के क्षण में प्रहार करें।',
  },
  {
    id: 'trishul_rain',
    nameEn: 'Trishul Rain',
    nameHi: 'त्रिशूल वर्षा',
    phaseUnlock: 2,
    cooldownSec: 13,
    rangeBlocks: 14,
    summaryEn: 'Spectral tridents land on marked positions in staggered waves (never whole arena).',
    summaryHi: 'चिन्हित स्थानों पर चरणबद्ध दिव्य त्रिशूल गिरते हैं (पूरा क्षेत्र कभी नहीं ढकता)।',
    telegraphEn: 'Glowing icy runes pinpoint each landing zone',
    telegraphHi: 'चमकते बर्फीले चिन्ह हर गिरने का स्थान दिखाते हैं',
    counterplayEn: 'Keep moving between safe gaps.',
    counterplayHi: 'सुरक्षित स्थानों के बीच चलते रहें।',
  },
  {
    id: 'crescent_moon_guard',
    nameEn: 'Crescent Moon Guard',
    nameHi: 'अर्धचंद्र रक्षा',
    phaseUnlock: 2,
    cooldownSec: 16,
    rangeBlocks: 9,
    summaryEn: 'Temporary protective aura reduces incoming damage until broken or faded.',
    summaryHi: 'अस्थायी सुरक्षा-आभा आने वाली क्षति कम करती है।',
    telegraphEn: 'Crescent halo flares wide around shoulders',
    telegraphHi: 'कंधों के ऊपर अर्धचंद्र प्रभामंडल चौड़ा होता है',
    counterplayEn: 'Wait it out or time a counter hit to break stance.',
    counterplayHi: 'रुकें या सटीक प्रहार से मुद्रा तोड़ें।',
  },
  {
    id: 'shiva_tandav',
    nameEn: 'Shiva Tandav',
    nameHi: 'शिव तांडव',
    phaseUnlock: 3,
    cooldownSec: 15,
    rangeBlocks: 15,
    summaryEn: 'Powerful marked-zone sequence across the sanctum with safe spaces & recovery.',
    summaryHi: 'अखाड़े में सुरक्षित स्थानों और अंतिम विश्राम सहित शक्तिशाली चिन्हित-क्षेत्र प्रहार।',
    telegraphEn: 'Concentric cosmic sigils light sequentially',
    telegraphHi: 'संकेंद्रित दिव्य चक्र क्रमशः चमकते हैं',
    counterplayEn: 'Move between safe zones; punish final recovery window.',
    counterplayHi: 'सुरक्षित क्षेत्रों में रहें और अंतिम अवसर का लाभ उठाएँ।',
  },
  {
    id: 'third_eye_judgment',
    nameEn: 'Third-Eye Judgment',
    nameHi: 'त्रिनेत्र निर्णय',
    phaseUnlock: 3,
    cooldownSec: 14,
    rangeBlocks: 16,
    summaryEn: 'Charged divine beam/flare along a marked line (dangerous, never instant death).',
    summaryHi: 'चिन्हित रेखा पर सघन दिव्य किरण (खतरनाक, पर तत्काल मृत्यु नहीं)।',
    telegraphEn: 'Long glowing white-blue line telegraph & hum',
    telegraphHi: 'लंबी चमकती श्वेत-नीली चेतावनी रेखा व गूँज',
    counterplayEn: 'Leave the line of fire before discharge.',
    counterplayHi: 'किरण छूटने से पहले रेखा से हट जाएँ।',
  },
];

export const MAHADEV_DIALOGUES: {
  start: readonly BilingualLine[];
  midgame: readonly BilingualLine[];
  final_phase: readonly BilingualLine[];
  blessing: readonly BilingualLine[];
  foreshadowing: readonly BilingualLine[];
} = {
  start: [
    {
      speaker: 'kaliya', // reused union slot 'kaliya' means boss speaker
      en: 'Whoever worships Me... must face the sacred trial!',
      hi: 'जो भी मेरी पूजा करेगा... उसे परीक्षा तो देनी ही होगी!',
    },
    {
      speaker: 'kaliya',
      en: 'Welcome, brave {PLAYER_NAME}. Few have reached this sacred place.',
      hi: 'स्वागत है, वीर {PLAYER_NAME}। बहुत कम योद्धा इस पावन स्थान तक पहुँच पाए हैं।',
    },
    {
      speaker: 'kaliya',
      en: 'I do not seek your fear. I wish to see the strength of your spirit.',
      hi: 'मैं तुम्हारा भय नहीं चाहता। मैं तुम्हारी आत्मा की शक्ति देखना चाहता हूँ।',
    },
    {
      speaker: 'kaliya',
      en: 'Come. Let this battle reveal what lies within you.',
      hi: 'आओ। इस संग्राम को प्रकट करने दो कि तुम्हारे भीतर क्या सामर्थ्य है।',
    },
  ],
  midgame: [
    {
      speaker: 'kaliya',
      en: 'Your resolve is strong, {PLAYER_NAME}. Yet the trial has only deepened.',
      hi: 'तुम्हारा संकल्प दृढ़ है, {PLAYER_NAME}। किंतु यह परीक्षा अभी और गहरी हुई है।',
    },
    {
      speaker: 'kaliya',
      en: 'Do not mistake my calm for weakness. Stand firm, and continue.',
      hi: 'मेरी शांति को दुर्बलता मत समझना। दृढ़ खड़े रहो, और आगे बढ़ो।',
    },
    {
      speaker: 'kaliya',
      en: 'Now, witness the force of Rudra.',
      hi: 'अब, रुद्र के प्रबल वेग का साक्षी बनो।',
    },
  ],
  final_phase: [
    {
      speaker: 'kaliya',
      en: 'You have endured much. Show me the full measure of your courage.',
      hi: 'तुमने बहुत सहन किया है। अब मुझे अपने साहस का संपूर्ण प्रमाण दिखाओ।',
    },
    {
      speaker: 'kaliya',
      en: 'The final rhythm begins. Be ready.',
      hi: 'अंतिम लय आरंभ होती है। तैयार रहो।',
    },
  ],
  blessing: [
    {
      speaker: 'kaliya',
      en: 'I am impressed by you, {PLAYER_NAME}.',
      hi: 'मैं तुमसे प्रसन्न हूँ, {PLAYER_NAME}।',
    },
    {
      speaker: 'kaliya',
      en: 'You have shown courage, discipline, and a steady heart.',
      hi: 'तुमने साहस, अनुशासन और एक स्थिर हृदय का परिचय दिया है।',
    },
    {
      speaker: 'kaliya',
      en: 'Take this Mahavira Sword. May it guide your hand toward what is right.',
      hi: 'यह महावीर तलवार स्वीकार करो। यह तुम्हारे हाथ को सदा धर्म के मार्ग पर चलाए।',
    },
    {
      speaker: 'kaliya',
      en: 'My blessings are with you.',
      hi: 'मेरा आशीर्वाद सदैव तुम्हारे साथ है।',
    },
  ],
  foreshadowing: [
    {
      speaker: 'kaliya',
      en: 'Your next trial lies in the realm of Vishnu. Do not expect an easy victory.',
      hi: 'तुम्हारी अगली परीक्षा विष्णु के लोक में होगी। सहज विजय की आशा मत रखना।',
    },
    {
      speaker: 'kaliya',
      en: "The Preserver's strength is beyond ordinary measure, and his test will challenge you in ways you have not yet known.",
      hi: 'पालक की शक्ति सामान्य माप से परे है, और उनकी परीक्षा तुम्हें ऐसे रूपों में परखेगी जिनका तुमने अभी अनुभव नहीं किया।',
    },
    {
      speaker: 'kaliya',
      en: 'And beyond that path… something far more dangerous stirs. Even the wise must not take that shadow lightly.',
      hi: 'और उस मार्ग के पार… कहीं अधिक भयावह कुछ जाग रहा है। ज्ञानी भी उस छाया को हल्के में नहीं ले सकते।',
    },
  ],
};

/**
 * Unique Reward Weapon: Mahavira Sword (awarded ONCE after passing Mahadev's trial).
 */
export function buildMahaviraSwordItemJson(): object {
  return {
    format_version: '1.20.80',
    'minecraft:item': {
      description: {
        identifier: MAHAVIRA_SWORD_ID,
        menu_category: { category: 'equipment', group: 'itemGroup.name.sword' },
      },
      components: {
        'minecraft:icon': {
          textures: {
            default: MAHAVIRA_SWORD_ICON_KEY,
          },
        },
        'minecraft:display_name': {
          value: MAHAVIRA_SWORD_STATS.minecraftDisplayName,
        },
        'minecraft:max_stack_size': 1,
        'minecraft:hand_equipped': true,
        'minecraft:damage': MAHAVIRA_SWORD_STATS.damage,
        'minecraft:durability': {
          max_durability: MAHAVIRA_SWORD_STATS.durability,
        },
        'minecraft:enchantable': {
          value: MAHAVIRA_SWORD_STATS.enchantability,
          slot: 'sword',
        },
        'minecraft:glint': true,
        'minecraft:cooldown': {
          category: 'mahavira_slash',
          duration: MAHAVIRA_SWORD_STATS.slashCooldownSec,
        },
        'minecraft:repairable': {
          repair_items: [
            {
              items: ['minecraft:diamond', 'minecraft:amethyst_shard'],
              repair_amount: 'query.max_durability * 0.25',
            },
          ],
        },
      },
    },
  };
}

function mUvBox(u: number, v: number, w: number, h: number) {
  const f = { uv: [u, v] as [number, number], uv_size: [w, h] as [number, number] };
  return { north: f, south: f, east: f, west: f, up: f, down: f };
}

/**
 * Ornate 3D Bedrock attachable geometry for Mahavira Sword (256x256 per-face UV atlas)
 * faithfully recreating Front View, Side View, and Back View from the design sheet:
 * - Faceted sapphire diamond pommel cradled in sweeping golden V-prongs
 * - Dark obsidian leather grip with crisp cyan spiral cross-wraps & twin gold collars
 * - Sculpted double-winged golden crossguard with swept upper quillons & barbed lower fangs
 * - Front View: luminous sapphire Om medallion (`north`); Back View: golden star boss (`south`)
 * - Layered baroque golden lotus throat clasping the dark indigo fuller blade
 * - Continuous full-length beveled blade featuring the glowing etched ॐ rune
 * - Wavy electric azure flame aura fins on emissive `sword_aura` child bone!
 */
export function buildMahaviraSwordGeometryJson(): object {
  const UV_BLADE = mUvBox(0, 0, 64, 192);
  const UV_SIDE = mUvBox(0, 192, 128, 64);
  const UV_OM_FRONT = mUvBox(64, 0, 64, 64);
  const UV_STAR_BACK = mUvBox(128, 0, 64, 64);
  const UV_GOLD = mUvBox(192, 0, 64, 64);
  const UV_GRIP = mUvBox(64, 64, 64, 64);
  const UV_GEM = mUvBox(128, 64, 64, 64);
  const UV_FLAME = mUvBox(192, 64, 64, 192);

  return {
    format_version: '1.16.0',
    'minecraft:geometry': [
      {
        description: {
          identifier: 'geometry.bs_mahavira_sword',
          texture_width: 256,
          texture_height: 256,
          visible_bounds_width: 3.5,
          visible_bounds_height: 5,
          visible_bounds_offset: [0, 1.9, 0],
        },
        bones: [
          {
            name: 'sword_root',
            pivot: [0, 0, 0],
            binding: 'q.item_slot_to_bone_name(c.item_slot)',
            cubes: [
              // Golden sweeping V-prong pommel cradle + lower crown collar
              { origin: [-2.0, -3.5, -1.6], size: [4.0, 1.3, 3.2], uv: UV_GOLD },
              { origin: [-2.9, -4.6, -1.1], size: [1.3, 2.8, 2.2], pivot: [-2.0, -3.2, 0], rotation: [0, 0, 26], uv: UV_GOLD },
              { origin: [1.6, -4.6, -1.1], size: [1.3, 2.8, 2.2], pivot: [2.0, -3.2, 0], rotation: [0, 0, -26], uv: UV_GOLD },
              // Wrapped obsidian grip with crisp cyan-blue spiral cross-wraps
              { origin: [-1.08, -2.3, -1.08], size: [2.16, 8.6, 2.16], uv: UV_GRIP },
              // Twin hammered golden grip ferrules
              { origin: [-1.75, 5.4, -1.7], size: [3.5, 1.2, 3.4], uv: UV_GOLD },
              { origin: [-1.45, 1.4, -1.45], size: [2.9, 0.85, 2.9], uv: UV_GOLD },
              // Sculptural winged golden crossguard core
              { origin: [-6.0, 6.9, -1.25], size: [12.0, 2.6, 2.5], uv: UV_GOLD },
              // Upper swept claw-wing quillons curving outward & up
              { origin: [-8.6, 8.0, -0.95], size: [3.8, 2.1, 1.9], pivot: [-5.6, 8.2, 0], rotation: [0, 0, -30], uv: UV_GOLD },
              { origin: [4.8, 8.0, -0.95], size: [3.8, 2.1, 1.9], pivot: [5.6, 8.2, 0], rotation: [0, 0, 30], uv: UV_GOLD },
              // Outer curved side-tips curling downward like the reference crossguard
              { origin: [-8.9, 6.2, -0.8], size: [2.0, 2.8, 1.6], pivot: [-7.9, 7.6, 0], rotation: [0, 0, 22], uv: UV_GOLD },
              { origin: [6.9, 6.2, -0.8], size: [2.0, 2.8, 1.6], pivot: [7.9, 7.6, 0], rotation: [0, 0, -22], uv: UV_GOLD },
              // Barbed golden lower horn fangs flanking the lotus throat
              { origin: [-6.2, 5.2, -0.9], size: [2.4, 2.1, 1.8], pivot: [-5.0, 6.8, 0], rotation: [0, 0, 24], uv: UV_GOLD },
              { origin: [3.8, 5.2, -0.9], size: [2.4, 2.1, 1.8], pivot: [5.0, 6.8, 0], rotation: [0, 0, -24], uv: UV_GOLD },
              // Golden medallion frame collar (front = Om, back = sculpted golden star boss!)
              { origin: [-2.8, 5.7, -1.6], size: [5.6, 5.6, 3.2], uv: UV_GOLD },
              // Layered baroque golden lotus throat clasping the dark fuller blade
              { origin: [-3.4, 10.6, -1.05], size: [6.8, 3.2, 2.1], uv: UV_GOLD },
              { origin: [-3.8, 12.6, -0.8], size: [1.7, 5.6, 1.6], pivot: [-3.0, 12.6, 0], rotation: [0, 0, -14], uv: UV_GOLD },
              { origin: [2.1, 12.6, -0.8], size: [1.7, 5.6, 1.6], pivot: [3.0, 12.6, 0], rotation: [0, 0, 14], uv: UV_GOLD },
              // Back-view raised diamond crest behind the medallion (matches Back View!)
              { origin: [-2.6, 5.9, 1.5], size: [5.2, 5.2, 0.7], uv: { ...UV_GOLD, south: UV_STAR_BACK.south, north: UV_STAR_BACK.north } },
              // Continuous full-length beveled midnight-indigo/cyan fuller blade with etched ॐ rune!
              {
                origin: [-2.45, 11.4, -0.58],
                size: [4.9, 18.8, 1.16],
                uv: {
                  north: UV_BLADE.north,
                  south: UV_BLADE.south,
                  east: UV_SIDE.east,
                  west: UV_SIDE.west,
                  up: UV_SIDE.up,
                  down: UV_GOLD.down,
                },
              },
              // Sweeping golden center spire needle at base of blade throat
              { origin: [-1.1, 10.8, -0.92], size: [2.2, 3.8, 1.84], pivot: [0, 11.8, 0], rotation: [0, 0, 45], uv: UV_GOLD },
            ],
          },
          // Emissive child bone: glowing sapphire Om medallion, crystal pommel, ice-white tip & licking blue divine fire!
          {
            name: 'sword_aura',
            parent: 'sword_root',
            pivot: [0, 0, 0],
            cubes: [
              // Radiant glowing sapphire Om medallion (Front View `north`)
              { origin: [-2.6, 5.9, -2.05], size: [5.2, 5.2, 0.65], uv: { ...UV_OM_FRONT, north: UV_OM_FRONT.north, south: UV_OM_FRONT.south } },
              // Glowing faceted sapphire diamond pommel crystal
              { origin: [-1.55, -6.2, -1.55], size: [3.1, 3.1, 3.1], pivot: [0, -4.65, 0], rotation: [0, 0, 45], uv: UV_GEM },
              // Piercing needle-sharp glowing crystalline spear tip
              { origin: [-1.55, 28.4, -0.42], size: [3.1, 3.1, 0.84], pivot: [0, 29.9, 0], rotation: [0, 0, 45], uv: UV_GEM },
              { origin: [-0.95, 30.2, -0.28], size: [1.9, 3.4, 0.56], pivot: [0, 31.0, 0], rotation: [0, 0, 45], uv: UV_GEM },
              // Wavy electric azure divine aura flame fins wrapping the blade edges (alpha-cutout!)
              { origin: [-4.6, 13.0, -0.08], size: [2.8, 16.5, 0.16], pivot: [-2.4, 18.0, 0], rotation: [0, 12, -4], uv: UV_FLAME },
              { origin: [1.8, 13.0, -0.08], size: [2.8, 16.5, 0.16], pivot: [2.4, 18.0, 0], rotation: [0, -12, 4], uv: UV_FLAME },
              // Secondary crossed flame flare for rich 3D volume from Side View
              { origin: [-0.08, 15.0, -2.3], size: [0.16, 13.5, 4.6], pivot: [0, 21.0, 0], rotation: [6, 0, 0], uv: UV_FLAME },
            ],
          },
        ],
      },
    ],
  };
}

export function buildMahaviraSwordAnimationsJson(): object {
  return {
    format_version: '1.8.0',
    animations: {
      'animation.mahavira_sword.first_person': {
        loop: true,
        bones: {
          sword_root: {
            // Empirical fix from MCPE screenshot: 0° held pommel UP & blade DOWN.
            // Rotating ~152° around X flips blade upright & angled forward-left with crisp scale.
            rotation: [152, 16, -12],
            position: [-1.5, -2.5, 2.0],
            scale: 0.56,
          },
        },
      },
      'animation.mahavira_sword.third_person': {
        loop: true,
        bones: {
          sword_root: {
            rotation: [108, 0, 0],
            position: [0, 3.0, -1.0],
            scale: 0.66,
          },
        },
      },
    },
  };
}

export function buildMahaviraSwordAttachableJson(): object {
  return {
    format_version: '1.10.0',
    'minecraft:attachable': {
      description: {
        identifier: MAHAVIRA_SWORD_ID,
        materials: {
          default: 'entity_alphatest',
          enchanted: 'entity_alphatest_glint',
        },
        textures: {
          default: 'textures/items/blocksmith_mahavira_sword_model',
          enchanted: 'textures/misc/enchanted_item_glint',
        },
        geometry: {
          default: 'geometry.bs_mahavira_sword',
        },
        animations: {
          first_person_hold: 'animation.mahavira_sword.first_person',
          third_person_hold: 'animation.mahavira_sword.third_person',
        },
        scripts: {
          animate: [
            { first_person_hold: 'c.is_first_person' },
            { third_person_hold: '!c.is_first_person' },
          ],
        },
        render_controllers: ['controller.render.item_default'],
      },
    },
  };
}

/**
 * Behavior Pack entity JSON for bs:mahadev (Main Boss 03 — Shaiva Dungeon).
 * Blocks fatal damage so Mahadev ALWAYS stays alive to deliver his blessing & foreshadowing.
 */
export function buildMahadevBehaviorEntityJson(baseHp = MAHADEV_BASE_HP): object {
  return {
    format_version: '1.20.80',
    'minecraft:entity': {
      description: {
        identifier: MAHADEV_ENTITY_ID,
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
          'bs:action_state': {
            type: 'int',
            range: [0, 6],
            default: 0,
            client_sync: true,
          },
          'bs:attack_anim': {
            type: 'int',
            range: [0, 4],
            default: 0,
            client_sync: true,
          },
          'bs:guarding': {
            type: 'bool',
            default: false,
            client_sync: true,
          },
          'bs:blessing': {
            type: 'bool',
            default: false,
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
                max_dist: 42,
              },
            ],
          },
          'minecraft:behavior.melee_attack': {
            priority: 3,
            speed_multiplier: 1.04,
            track_target: true,
          },
          'minecraft:movement': { value: 0.24 },
          'minecraft:attack': { damage: MAHADEV_BASE_DMG },
        },
        'bs:guard_stance': {
          'minecraft:movement': { value: 0.14 },
          'minecraft:damage_sensor': {
            triggers: [
              {
                on_damage: { filters: { test: 'has_damage', value: 'fatal' } },
                deals_damage: false,
              },
              { cause: 'all', damage_multiplier: 0.45 },
            ],
          },
        },
        'bs:blessing_peaceful': {
          'minecraft:movement': { value: 0.12 },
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
          family: ['mahadev', 'shaiva', 'guardian', 'boss', 'mythic', 'mob'],
        },
        'minecraft:health': { value: baseHp, max: baseHp },
        'minecraft:boss': {
          name: '§b§lMahadev §7— The Ascetic Lord',
          should_darken_sky: false,
          hud_range: 46,
        },
        'minecraft:collision_box': { width: 1.8, height: 4.5 },
        'minecraft:knockback_resistance': { value: 0.94 },
        'minecraft:fire_immune': {},
        'minecraft:physics': { has_gravity: true, has_collision: true },
        'minecraft:navigation.walk': {
          can_path_over_water: true,
          avoid_damage_blocks: false,
        },
        'minecraft:movement.basic': {},
        'minecraft:behavior.look_at_player': { priority: 6, look_distance: 36 },
        'minecraft:damage_sensor': {
          triggers: [
            {
              on_damage: { filters: { test: 'has_damage', value: 'fatal' } },
              deals_damage: false,
            },
            { cause: 'fall', deals_damage: false },
            { cause: 'freezing', deals_damage: false },
            { cause: 'lightning', deals_damage: false },
          ],
        },
        'minecraft:loot': { table: 'loot_tables/entities/empty.json' },
      },
      events: {
        'minecraft:entity_spawned': {
          add: { component_groups: ['bs:combat_active'] },
        },
        'bs:guard_active': {
          set_property: {
            'bs:guarding': true,
            'bs:action_state': 4,
          },
          add: { component_groups: ['bs:guard_stance'] },
        },
        'bs:guard_off': {
          set_property: {
            'bs:guarding': false,
            'bs:action_state': 0,
          },
          remove: { component_groups: ['bs:guard_stance'] },
        },
        'bs:enter_blessing': {
          set_property: {
            'bs:blessing': true,
            'bs:guarding': false,
            'bs:action_state': 6,
            'bs:attack_anim': 0,
          },
          remove: { component_groups: ['bs:combat_active', 'bs:guard_stance'] },
          add: { component_groups: ['bs:blessing_peaceful'] },
        },
      },
    },
  };
}

export function buildMahadevClientEntityJson(): object {
  return {
    format_version: '1.10.0',
    'minecraft:client_entity': {
      description: {
        identifier: MAHADEV_ENTITY_ID,
        materials: { default: 'entity_alphatest' },
        textures: { default: 'textures/entity/mahadev' },
        geometry: { default: 'geometry.bs_mahadev' },
        animations: {
          idle: 'animation.mahadev.idle',
          greeting: 'animation.mahadev.greeting',
          trishul_stance: 'animation.mahadev.trishul_stance',
          charge: 'animation.mahadev.charge',
          strike: 'animation.mahadev.strike',
          tandav: 'animation.mahadev.tandav',
          stagger: 'animation.mahadev.stagger',
          final_trial: 'animation.mahadev.final_trial',
          blessing: 'animation.mahadev.blessing',
          depart: 'animation.mahadev.depart',
          mahadev_ctrl: 'controller.animation.mahadev.main',
        },
        scripts: { animate: ['mahadev_ctrl'] },
        render_controllers: ['controller.render.mahadev'],
        spawn_egg: {
          base_color: '#0C2D48',
          overlay_color: '#38BDF8',
        },
      },
    },
  };
}

export function buildMahadevRenderControllerJson(): object {
  return {
    format_version: '1.8.0',
    render_controllers: {
      'controller.render.mahadev': {
        geometry: 'Geometry.default',
        materials: [{ '*': 'Material.default' }],
        textures: ['Texture.default'],
      },
    },
  };
}

/**
 * High-detail sculpted Mahadev ascetic titan geometry (256x256 per-face UV atlas):
 * - Serene cobalt-blue-ash athletic body with tiger-skin dhoti wrap & hanging royal gold/Om sash
 * - Layered diagonal sacred strap & golden beaded Rudraksha mala chains
 * - True curved 16-segment glowing ivory-gold Crescent Moon Halo floating behind shoulders
 * - Sculpted Jata matted-hair bun + draped locks + curved brow Crescent Moon (Chandra)
 * - Noble calm face with 3 crisp white Tripundra lines & luminous vertical Third Eye (Ajna)
 * - Towering ornate Trishul with bronze-gold shaft, damaru drum, silk ribbons & sweeping curved cyan prongs!
 */
export function buildMahadevGeometryJson(): object {
  const UV_SKIN = mUvBox(0, 0, 64, 64);
  const UV_HAIR = mUvBox(64, 0, 64, 64);
  const UV_RUDRA = mUvBox(128, 0, 64, 64);
  const UV_GOLD = mUvBox(192, 0, 64, 64);
  const UV_FACE = mUvBox(0, 64, 128, 80);
  const UV_ENERGY = mUvBox(128, 64, 128, 80);
  const UV_DHOTI = mUvBox(0, 144, 64, 64);
  const UV_MOON = mUvBox(64, 144, 64, 64);
  const UV_EYE = mUvBox(128, 144, 64, 64);
  const UV_SHAFT = mUvBox(192, 144, 64, 64);
  const UV_OM_SASH = mUvBox(0, 208, 64, 48);

  // Build TRUE curved glowing Crescent Moon Halo ring (16 smoothly angled arc segments!)
  const haloCubes: object[] = [];
  const haloSegments = 16;
  const haloRadius = 18.5;
  const haloCenterY = 58.5;
  const haloZ = 9.2;
  for (let i = 0; i < haloSegments; i++) {
    // Open slightly at bottom-left/top to evoke a radiant crescent ring
    const deg = -65 + (i / (haloSegments - 1)) * 285;
    const rad = (deg * Math.PI) / 180;
    const thickness = 1.4 + Math.sin((i / (haloSegments - 1)) * Math.PI) * 2.1;
    const hx = Math.cos(rad) * haloRadius;
    const hy = haloCenterY + Math.sin(rad) * haloRadius;
    haloCubes.push({
      origin: [hx - 3.6, hy - thickness / 2, haloZ],
      size: [7.2, thickness, 1.4],
      pivot: [hx, hy, haloZ + 0.7],
      rotation: [0, 0, deg + 90],
      uv: UV_MOON,
    });
  }

  return {
    format_version: '1.12.0',
    'minecraft:geometry': [
      {
        description: {
          identifier: 'geometry.bs_mahadev',
          texture_width: 256,
          texture_height: 256,
          visible_bounds_width: 6.5,
          visible_bounds_height: 8.5,
          visible_bounds_offset: [0, 3.8, 0],
        },
        bones: [
          { name: 'root', pivot: [0, 0, 0] },
          { name: 'legs', parent: 'root', pivot: [0, 22, 0] },
          // Left Leg: hip -> leg_left (thigh in tiger-skin dhoti) -> shin_left (calf) -> foot_left (sandal)
          {
            name: 'leg_left',
            parent: 'legs',
            pivot: [-5.1, 22, 0],
            cubes: [
              { origin: [-9.2, 11.2, -4.4], size: [8.2, 11.4, 8.8], uv: UV_DHOTI },
            ],
          },
          {
            name: 'shin_left',
            parent: 'leg_left',
            pivot: [-5.1, 11.2, 0],
            cubes: [
              { origin: [-8.7, 2.2, -3.9], size: [7.2, 9.6, 7.8], uv: UV_SKIN },
              { origin: [-9.0, 2.2, -4.2], size: [7.8, 1.6, 8.4], uv: UV_GOLD },
            ],
          },
          {
            name: 'foot_left',
            parent: 'shin_left',
            pivot: [-5.1, 2.2, 0],
            cubes: [
              { origin: [-8.9, 0, -6.0], size: [7.6, 2.2, 10.2], uv: UV_GOLD },
            ],
          },
          // Right Leg: hip -> leg_right -> shin_right -> foot_right
          {
            name: 'leg_right',
            parent: 'legs',
            pivot: [5.1, 22, 0],
            cubes: [
              { origin: [1.0, 11.2, -4.4], size: [8.2, 11.4, 8.8], uv: UV_DHOTI },
            ],
          },
          {
            name: 'shin_right',
            parent: 'leg_right',
            pivot: [5.1, 11.2, 0],
            cubes: [
              { origin: [1.5, 2.2, -3.9], size: [7.2, 9.6, 7.8], uv: UV_SKIN },
              { origin: [1.2, 2.2, -4.2], size: [7.8, 1.6, 8.4], uv: UV_GOLD },
            ],
          },
          {
            name: 'foot_right',
            parent: 'shin_right',
            pivot: [5.1, 2.2, 0],
            cubes: [
              { origin: [1.3, 0, -6.0], size: [7.6, 2.2, 10.2], uv: UV_GOLD },
            ],
          },
          {
            name: 'torso',
            parent: 'root',
            pivot: [0, 22, 0],
            cubes: [
              // Golden waist belt & hanging sacred Om sash with side drape knots
              { origin: [-10.6, 21.5, -6.1], size: [21.2, 3.2, 12.2], uv: UV_GOLD },
              { origin: [-3.2, 8.0, -6.7], size: [6.4, 14.0, 1.2], uv: UV_OM_SASH },
              { origin: [-3.2, 6.2, -6.7], size: [6.4, 2.0, 1.2], uv: UV_GOLD },
              { origin: [-11.0, 18.8, -6.5], size: [4.2, 5.2, 1.4], pivot: [-8.9, 21.4, -5.8], rotation: [0, 0, -10], uv: UV_GOLD },
              { origin: [6.8, 18.8, -6.5], size: [4.2, 5.2, 1.4], pivot: [8.9, 21.4, -5.8], rotation: [0, 0, 10], uv: UV_GOLD },
              // Draped tiger-skin dhoti wrap following hips cleanly
              { origin: [-10.4, 15.2, -6.2], size: [20.8, 6.8, 1.2], rotation: [-5, 0, 0], uv: UV_DHOTI },
              { origin: [-10.4, 15.2, 5.0], size: [20.8, 6.8, 1.2], rotation: [6, 0, 0], uv: UV_DHOTI },
              // Calm noble ash-blue athletic waist & broad shoulders
              { origin: [-9.4, 24.4, -5.5], size: [18.8, 10.4, 11.0], uv: UV_SKIN },
              { origin: [-12.0, 34.4, -6.3], size: [24.0, 13.8, 12.6], uv: UV_SKIN },
              // Layered Rudraksha mala resting tightly across shoulders & chest
              { origin: [-12.5, 43.2, -7.0], size: [25.0, 4.0, 14.0], uv: UV_RUDRA },
              { origin: [-7.2, 35.0, -6.9], size: [14.4, 2.0, 1.1], uv: UV_RUDRA },
              // Contoured sacred diagonal chest cord
              { origin: [-11.4, 38.6, -6.7], size: [22.8, 2.2, 13.2], pivot: [0, 39.7, 0], rotation: [0, 0, -28], uv: UV_GOLD },
              // Subtle Om sternum emblem seated flush on chest
              { origin: [-3.0, 37.6, -6.9], size: [6.0, 6.0, 1.0], uv: UV_OM_SASH },
              // Subtle back mount hub anchoring crescent_halo to upper shoulders
              { origin: [-2.0, 44.0, 5.8], size: [4.0, 14.5, 3.8], uv: UV_GOLD },
            ],
          },
          // True curved 16-segment glowing silver-ivory Crescent Moon Halo anchored to torso hub
          {
            name: 'crescent_halo',
            parent: 'torso',
            pivot: [0, haloCenterY, haloZ],
            cubes: haloCubes,
          },
          {
            name: 'head',
            parent: 'torso',
            pivot: [0, 48.5, 0],
            cubes: [
              // Dignified sculpted head with subtle Tripundra & calm meditative eyes
              { origin: [-6.1, 48.5, -6.1], size: [12.2, 12.2, 12.2], uv: { ...UV_SKIN, north: UV_FACE.north } },
              // Connected neck & Rudraksha mala collar
              { origin: [-4.4, 46.8, -4.4], size: [8.8, 2.4, 8.8], uv: UV_RUDRA },
            ],
          },
          {
            name: 'hair',
            parent: 'head',
            pivot: [0, 59.5, 0],
            cubes: [
              // Connected matted Jata hair cap embracing skull cleanly
              { origin: [-6.6, 57.2, -6.4], size: [13.2, 4.8, 13.0], uv: UV_HAIR },
              // Sculpted ascetic Jata top-knot bun + gold Rudraksha band
              { origin: [-4.6, 61.8, -3.4], size: [9.2, 5.4, 9.0], uv: UV_HAIR },
              { origin: [-3.4, 67.0, -2.4], size: [6.8, 3.4, 6.8], uv: UV_HAIR },
              { origin: [-5.0, 61.6, -3.8], size: [10.0, 1.8, 9.8], uv: UV_GOLD },
              // Attached curved silver-ivory Crescent Moon (Chandra) mounted directly into the Jata band
              { origin: [-5.4, 63.0, -4.4], size: [3.8, 2.0, 1.3], pivot: [-3.5, 64.0, -3.7], rotation: [0, 0, 20], uv: UV_MOON },
              { origin: [-7.2, 64.6, -4.4], size: [2.8, 3.0, 1.3], pivot: [-5.8, 66.1, -3.7], rotation: [0, 0, -24], uv: UV_MOON },
              { origin: [-6.6, 67.2, -4.3], size: [2.0, 2.0, 1.2], pivot: [-5.6, 68.2, -3.7], rotation: [0, 0, -52], uv: UV_MOON },
              // Flowing dreadlock drapes attached behind crown & shoulders with tapered ends
              { origin: [-7.4, 43.2, 4.0], size: [14.8, 16.0, 3.8], uv: UV_HAIR },
              { origin: [-6.4, 38.8, 4.4], size: [3.2, 5.2, 2.8], pivot: [-4.8, 43.4, 5.8], rotation: [8, 0, -4], uv: UV_HAIR },
              { origin: [-1.6, 37.8, 4.4], size: [3.2, 6.2, 2.8], pivot: [0, 43.4, 5.8], rotation: [10, 0, 0], uv: UV_HAIR },
              { origin: [3.2, 38.8, 4.4], size: [3.2, 5.2, 2.8], pivot: [4.8, 43.4, 5.8], rotation: [8, 0, 4], uv: UV_HAIR },
              { origin: [-8.6, 46.5, -1.2], size: [2.8, 12.6, 5.8], rotation: [0, 0, 8], uv: UV_HAIR },
              { origin: [5.8, 46.5, -1.2], size: [2.8, 12.6, 5.8], rotation: [0, 0, -8], uv: UV_HAIR },
            ],
          },
          // Integrated vertical Third Eye (Ajna) recessed flush into the forehead brow ridge
          {
            name: 'third_eye',
            parent: 'head',
            pivot: [0, 56.6, -6.15],
            cubes: [{ origin: [-0.95, 55.2, -6.35], size: [1.9, 2.8, 0.55], uv: UV_EYE }],
          },
          // === LEFT ARM (shoulder -> upper arm -> elbow -> forearm -> wrist -> hand) ===
          {
            name: 'arm_left',
            parent: 'torso',
            pivot: [-12.6, 45.2, 0],
            cubes: [
              { origin: [-19.0, 34.4, -3.6], size: [7.2, 12.2, 7.2], uv: UV_SKIN },
              { origin: [-19.5, 39.2, -4.1], size: [8.2, 2.2, 8.2], uv: UV_GOLD },
            ],
          },
          {
            name: 'forearm_left',
            parent: 'arm_left',
            pivot: [-15.4, 34.4, 0],
            cubes: [
              { origin: [-18.7, 25.0, -3.3], size: [6.6, 10.0, 6.6], uv: UV_SKIN },
              { origin: [-19.1, 26.0, -3.7], size: [7.4, 3.0, 7.4], uv: UV_GOLD },
            ],
          },
          {
            name: 'hand_left',
            parent: 'forearm_left',
            pivot: [-15.4, 25.0, 0],
            cubes: [
              { origin: [-18.4, 20.4, -3.1], size: [6.0, 4.8, 6.2], uv: UV_SKIN },
              // Sculpted relaxed fingers & thumb for dignified blessing mudra
              { origin: [-12.8, 19.6, -2.0], size: [1.3, 2.8, 1.6], pivot: [-12.8, 22.0, -1.2], rotation: [8, 0, 18], uv: UV_SKIN },
              { origin: [-18.1, 17.8, -2.4], size: [1.2, 2.8, 1.4], uv: UV_SKIN },
              { origin: [-16.6, 17.6, -2.5], size: [1.2, 3.0, 1.4], uv: UV_SKIN },
              { origin: [-15.1, 17.6, -2.5], size: [1.2, 3.0, 1.4], uv: UV_SKIN },
              { origin: [-13.6, 18.0, -2.2], size: [1.1, 2.5, 1.3], uv: UV_SKIN },
            ],
          },
          // === RIGHT ARM (shoulder -> upper arm -> elbow -> forearm -> wrist -> hand -> trishul) ===
          {
            name: 'arm_right',
            parent: 'torso',
            pivot: [12.6, 45.2, 0],
            cubes: [
              { origin: [11.8, 34.4, -3.6], size: [7.2, 12.2, 7.2], uv: UV_SKIN },
              { origin: [11.3, 39.2, -4.1], size: [8.2, 2.2, 8.2], uv: UV_GOLD },
            ],
          },
          {
            name: 'forearm_right',
            parent: 'arm_right',
            pivot: [15.4, 34.4, 0],
            cubes: [
              { origin: [12.1, 25.0, -3.3], size: [6.6, 10.0, 6.6], uv: UV_SKIN },
              { origin: [11.7, 26.0, -3.7], size: [7.4, 3.0, 7.4], uv: UV_GOLD },
            ],
          },
          {
            name: 'hand_right',
            parent: 'forearm_right',
            pivot: [15.4, 25.0, 0],
            cubes: [
              { origin: [12.4, 20.4, -3.1], size: [6.0, 4.8, 6.2], uv: UV_SKIN },
              // Sculpted wrapped grip fingers & thumb closing cleanly around the Trishul shaft
              { origin: [13.2, 20.8, -3.8], size: [4.4, 3.2, 1.4], uv: UV_SKIN },
              { origin: [11.4, 21.4, -2.6], size: [1.4, 2.6, 1.6], pivot: [12.8, 22.8, -1.8], rotation: [12, 0, -20], uv: UV_SKIN },
            ],
          },
          // Properly proportioned divine Trishul parented directly inside hand_right grip!
          {
            name: 'trishul',
            parent: 'hand_right',
            pivot: [15.4, 22.8, -1.8],
            cubes: [
              // Carved bronze-gold staff passing directly through the right palm + butt cap
              { origin: [14.4, 0, -2.8], size: [2.0, 56.0, 2.0], uv: UV_SHAFT },
              { origin: [14.0, -1.8, -3.2], size: [2.8, 2.4, 2.8], uv: UV_GOLD },
              // Sculpted golden lotus cross-ring & flared collar below prongs
              { origin: [12.8, 52.8, -3.6], size: [5.2, 2.8, 3.6], uv: UV_GOLD },
              { origin: [11.8, 51.6, -3.2], size: [7.2, 1.6, 2.8], uv: UV_GOLD },
              { origin: [13.6, 55.2, -3.0], size: [3.6, 1.6, 2.4], uv: UV_GOLD },
              // Hourglass Damaru drum tied neatly below cross-ring
              { origin: [16.8, 46.2, -3.4], size: [3.8, 3.0, 3.2], pivot: [18.7, 47.7, -1.8], rotation: [0, 0, 22], uv: UV_SHAFT },
              { origin: [17.4, 43.0, -2.4], size: [1.4, 4.6, 0.7], rotation: [0, 0, 18], uv: UV_ENERGY },
              // Symmetrical central spear prong
              { origin: [14.3, 55.4, -2.6], size: [2.2, 13.0, 1.6], uv: UV_ENERGY },
              { origin: [14.6, 67.6, -2.4], size: [1.6, 5.8, 1.2], uv: UV_ENERGY },
              { origin: [14.7, 72.4, -2.2], size: [1.4, 2.8, 0.9], pivot: [15.4, 73.8, -1.8], rotation: [0, 0, 45], uv: UV_ENERGY },
              // Symmetrical LEFT crescent prong
              { origin: [9.6, 54.0, -2.4], size: [5.6, 2.0, 1.2], pivot: [14.4, 55.0, -1.8], rotation: [0, 0, 22], uv: UV_ENERGY },
              { origin: [7.8, 56.0, -2.4], size: [2.2, 8.8, 1.2], pivot: [8.9, 56.0, -1.8], rotation: [0, 0, -14], uv: UV_ENERGY },
              { origin: [9.0, 64.0, -2.3], size: [1.8, 5.2, 1.0], pivot: [9.9, 64.0, -1.8], rotation: [0, 0, 18], uv: UV_ENERGY },
              // Symmetrical RIGHT crescent prong
              { origin: [15.6, 54.0, -2.4], size: [5.6, 2.0, 1.2], pivot: [16.4, 55.0, -1.8], rotation: [0, 0, -22], uv: UV_ENERGY },
              { origin: [20.8, 56.0, -2.4], size: [2.2, 8.8, 1.2], pivot: [21.9, 56.0, -1.8], rotation: [0, 0, 14], uv: UV_ENERGY },
              { origin: [20.0, 64.0, -2.3], size: [1.8, 5.2, 1.0], pivot: [20.9, 64.0, -1.8], rotation: [0, 0, -18], uv: UV_ENERGY },
            ],
          },
        ],
      },
    ],
  };
}

export function buildMahadevAnimationsJson(): object {
  return {
    format_version: '1.8.0',
    animations: {
      // Divine Idle: calm breathing, subtle hair sway, serene halo glow, poised hands & planted Trishul
      'animation.mahadev.idle': {
        loop: true,
        bones: {
          torso: { rotation: ['math.sin(query.anim_time * 44) * 1.2', 0, 0] },
          head: { rotation: ['math.cos(query.anim_time * 44) * 1.0', 'math.sin(query.anim_time * 24) * 1.8', 0] },
          crescent_halo: { rotation: [0, 0, 'math.sin(query.anim_time * 32) * 2.2'] },
          arm_left: { rotation: [-4, 0, '-5 + math.sin(query.anim_time * 44) * 1.4'] },
          forearm_left: { rotation: ['-10 + math.cos(query.anim_time * 44) * 1.5', 0, 0] },
          hand_left: { rotation: ['math.sin(query.anim_time * 44) * 3', 0, 0] },
          arm_right: { rotation: [-2, 0, 4] },
          forearm_right: { rotation: [-12, 0, 0] },
          hand_right: { rotation: ['math.cos(query.anim_time * 44) * 1.5', 0, 0] },
          hair: { rotation: ['math.sin(query.anim_time * 48) * 1.4', 0, 0] },
        },
      },
      'animation.mahadev.greeting': {
        animation_length: 1.9,
        bones: {
          head: { rotation: { '0.0': [0, 0, 0], '0.58': [11, 0, 0], '1.3': [9, 0, 0], '1.9': [0, 0, 0] } },
          hair: { rotation: { '0.0': [0, 0, 0], '0.66': [-6, 0, 0], '1.36': [-4, 0, 0], '1.9': [0, 0, 0] } },
          torso: { rotation: { '0.0': [0, 0, 0], '0.62': [4, 0, 0], '1.9': [0, 0, 0] } },
          arm_left: { rotation: { '0.0': [0, 0, -4], '0.55': [-36, 18, -12], '1.3': [-34, 16, -10], '1.9': [0, 0, -4] } },
          forearm_left: { rotation: { '0.0': [-10, 0, 0], '0.55': [-28, 12, 0], '1.9': [-10, 0, 0] } },
          hand_left: { rotation: { '0.0': [0, 0, 0], '0.6': [-14, 0, -6], '1.32': [-12, 0, -4], '1.9': [0, 0, 0] } },
          arm_right: { rotation: { '0.0': [0, 0, 4], '0.6': [-8, 0, 6], '1.9': [0, 0, 4] } },
          forearm_right: { rotation: { '0.0': [-10, 0, 0], '0.6': [-14, 0, 0], '1.9': [-10, 0, 0] } },
        },
      },
      // Trishul Guard: calm defensive posture with firmly gripped trident & grounded knees
      'animation.mahadev.trishul_stance': {
        loop: true,
        bones: {
          torso: { rotation: [3, -10, 0] },
          head: { rotation: [-2, 8, 0] },
          hair: { rotation: ['math.sin(query.anim_time * 68) * 1.5', 0, 0] },
          leg_left: { rotation: [-6, 0, -3] },
          shin_left: { rotation: [6, 0, 0] },
          leg_right: { rotation: [6, 0, 3] },
          shin_right: { rotation: [8, 0, 0] },
          arm_right: { rotation: [-18, -8, '12 + math.sin(query.anim_time * 68) * 1.6'] },
          forearm_right: { rotation: [-32, 0, 0] },
          arm_left: { rotation: [-18, 14, '-14 - math.sin(query.anim_time * 68) * 1.6'] },
          forearm_left: { rotation: [-28, 0, 0] },
          hand_left: { rotation: [-12, 0, -4] },
          trishul: { rotation: [22, 4, 8] },
          crescent_halo: { scale: '1.04 + math.sin(query.anim_time * 80) * 0.03' },
          third_eye: { scale: '1.04 + math.sin(query.anim_time * 120) * 0.04' },
        },
      },
      // Mahakaal Aura / Attack Prep: controlled stillness & gradual energy buildup
      'animation.mahadev.charge': {
        animation_length: 1.3,
        bones: {
          torso: { rotation: { '0.0': [0, 0, 0], '0.4': [-6, -12, 0], '0.92': [-10, -16, 0], '1.3': [0, 0, 0] } },
          head: { rotation: { '0.0': [0, 0, 0], '0.48': [-6, 8, 0], '0.92': [-8, 10, 0], '1.3': [0, 0, 0] } },
          hair: { rotation: { '0.0': [0, 0, 0], '0.52': [6, 0, 0], '0.96': [8, 0, 0], '1.3': [0, 0, 0] } },
          arm_right: { rotation: { '0.0': [0, 0, 4], '0.4': [-46, -10, 16], '0.92': [-68, -14, 20], '1.3': [0, 0, 4] } },
          forearm_right: { rotation: { '0.0': [-10, 0, 0], '0.5': [-24, 0, 0], '1.3': [-10, 0, 0] } },
          arm_left: { rotation: { '0.0': [0, 0, -4], '0.5': [-36, 16, -20], '0.92': [-50, 20, -22], '1.3': [0, 0, -4] } },
          hand_left: { rotation: { '0.0': [0, 0, 0], '0.52': [-18, 0, -6], '0.92': [-22, 0, -8], '1.3': [0, 0, 0] } },
          leg_left: { rotation: { '0.0': [0, 0, 0], '0.5': [-5, 0, 0], '1.3': [0, 0, 0] } },
          shin_left: { rotation: { '0.0': [0, 0, 0], '0.5': [6, 0, 0], '1.3': [0, 0, 0] } },
          trishul: { rotation: { '0.0': [0, 0, 0], '0.6': [-14, 0, 8], '0.95': [-10, 0, 10], '1.3': [0, 0, 0] } },
          crescent_halo: { scale: { '0.0': 1.0, '0.8': 1.14, '1.3': 1.0 } },
          third_eye: { scale: { '0.0': 1.0, '0.78': 1.18, '1.3': 1.0 } },
        },
      },
      // Trishul Strike: anticipation windup -> clear arc with body momentum -> follow-through -> recovery
      'animation.mahadev.strike': {
        animation_length: 1.05,
        bones: {
          torso: { rotation: { '0.0': [0, 0, 0], '0.28': [-10, -18, 0], '0.52': [12, 16, 0], '0.78': [6, 8, 0], '1.05': [0, 0, 0] } },
          head: { rotation: { '0.0': [0, 0, 0], '0.28': [4, 12, 0], '0.52': [-4, -10, 0], '0.78': [-2, -4, 0], '1.05': [0, 0, 0] } },
          hair: { rotation: { '0.0': [0, 0, 0], '0.32': [8, 4, 0], '0.58': [-12, -6, 0], '1.05': [0, 0, 0] } },
          arm_right: { rotation: { '0.0': [0, 0, 4], '0.28': [-68, -10, 18], '0.52': [16, 14, -6], '0.78': [6, 6, -2], '1.05': [0, 0, 4] } },
          forearm_right: { rotation: { '0.0': [-10, 0, 0], '0.28': [-28, 0, 0], '0.52': [-4, 0, 0], '1.05': [-10, 0, 0] } },
          hand_right: { rotation: { '0.0': [0, 0, 0], '0.28': [-10, 0, 0], '0.54': [12, 0, 0], '1.05': [0, 0, 0] } },
          arm_left: { rotation: { '0.0': [0, 0, -4], '0.28': [-30, 8, -20], '0.52': [12, -6, -12], '1.05': [0, 0, -4] } },
          leg_left: { rotation: { '0.0': [0, 0, 0], '0.28': [-6, 0, 0], '0.52': [8, 0, 0], '1.05': [0, 0, 0] } },
          shin_left: { rotation: { '0.0': [0, 0, 0], '0.28': [8, 0, 0], '0.52': [4, 0, 0], '1.05': [0, 0, 0] } },
          leg_right: { rotation: { '0.0': [0, 0, 0], '0.28': [6, 0, 0], '0.52': [-10, 0, 0], '1.05': [0, 0, 0] } },
          shin_right: { rotation: { '0.0': [0, 0, 0], '0.28': [4, 0, 0], '0.52': [10, 0, 0], '1.05': [0, 0, 0] } },
          trishul: { rotation: { '0.0': [0, 0, 0], '0.28': [-20, 0, 8], '0.52': [36, 0, -4], '0.78': [14, 0, 0], '1.05': [0, 0, 0] } },
        },
      },
      // Rudra / Shiva Tandav: dignified deliberate footwork, turns & Trishul choreography (no chaotic bouncing!)
      'animation.mahadev.tandav': {
        loop: true,
        bones: {
          torso: {
            position: [0, 'math.abs(math.sin(query.anim_time * 120)) * 0.7', 0],
            rotation: ['3 + math.sin(query.anim_time * 120) * 3', 'math.sin(query.anim_time * 120) * 16', 'math.cos(query.anim_time * 60) * 3.5'],
          },
          head: { rotation: ['-2', '-math.sin(query.anim_time * 120) * 10', 0] },
          hair: { rotation: ['math.sin(query.anim_time * 120 - 40) * 6', 0, 'math.cos(query.anim_time * 60 - 40) * 4'] },
          leg_left: { rotation: ['math.sin(query.anim_time * 120) * 14', 0, -4] },
          shin_left: { rotation: ['math.max(0, -math.sin(query.anim_time * 120)) * 18', 0, 0] },
          foot_left: { rotation: ['math.min(0, math.sin(query.anim_time * 120)) * 8', 0, 0] },
          leg_right: { rotation: ['-math.sin(query.anim_time * 120) * 14', 0, 4] },
          shin_right: { rotation: ['math.max(0, math.sin(query.anim_time * 120)) * 18', 0, 0] },
          foot_right: { rotation: ['math.min(0, -math.sin(query.anim_time * 120)) * 8', 0, 0] },
          arm_right: { rotation: ['-40 + math.sin(query.anim_time * 120) * 18', -12, '22 + math.cos(query.anim_time * 120) * 8'] },
          forearm_right: { rotation: [-24, 0, 0] },
          hand_right: { rotation: ['math.cos(query.anim_time * 120) * 8', 0, 0] },
          arm_left: { rotation: ['-34 - math.sin(query.anim_time * 120) * 18', 14, '-24 - math.cos(query.anim_time * 120) * 8'] },
          forearm_left: { rotation: [-28, 0, 0] },
          hand_left: { rotation: ['-math.cos(query.anim_time * 120) * 10', 0, 0] },
          trishul: { rotation: ['10 + math.cos(query.anim_time * 120) * 12', 0, '8 + math.sin(query.anim_time * 120) * 6'] },
          crescent_halo: { rotation: [0, 0, 'query.anim_time * 42'] },
        },
      },
      'animation.mahadev.stagger': {
        animation_length: 1.4,
        bones: {
          torso: { rotation: { '0.0': [0, 0, 0], '0.28': [-10, -6, 0], '0.8': [-5, -3, 0], '1.4': [0, 0, 0] } },
          head: { rotation: { '0.0': [0, 0, 0], '0.32': [10, 0, 0], '1.4': [0, 0, 0] } },
          hair: { rotation: { '0.0': [0, 0, 0], '0.36': [-8, 0, 0], '1.4': [0, 0, 0] } },
          arm_right: { rotation: { '0.0': [0, 0, 4], '0.3': [-14, 0, 18], '1.4': [0, 0, 4] } },
          forearm_right: { rotation: { '0.0': [-10, 0, 0], '0.32': [-22, 0, 0], '1.4': [-10, 0, 0] } },
          arm_left: { rotation: { '0.0': [0, 0, -4], '0.3': [-10, 0, -16], '1.4': [0, 0, -4] } },
          forearm_left: { rotation: { '0.0': [-10, 0, 0], '0.32': [-20, 0, 0], '1.4': [-10, 0, 0] } },
          shin_left: { rotation: { '0.0': [0, 0, 0], '0.34': [8, 0, 0], '1.4': [0, 0, 0] } },
          shin_right: { rotation: { '0.0': [0, 0, 0], '0.34': [6, 0, 0], '1.4': [0, 0, 0] } },
        },
      },
      // Third-Eye Judgment: calm raised head, controlled blue-white light, graceful return
      'animation.mahadev.final_trial': {
        animation_length: 1.9,
        bones: {
          torso: { rotation: { '0.0': [0, 0, 0], '0.6': [-8, 0, 0], '1.25': [-6, 0, 0], '1.9': [0, 0, 0] } },
          head: { rotation: { '0.0': [0, 0, 0], '0.6': [-10, 0, 0], '1.25': [-8, 0, 0], '1.9': [0, 0, 0] } },
          hair: { rotation: { '0.0': [0, 0, 0], '0.68': [7, 0, 0], '1.3': [5, 0, 0], '1.9': [0, 0, 0] } },
          arm_left: { rotation: { '0.0': [0, 0, -4], '0.65': [-94, 12, -24], '1.3': [-88, 10, -22], '1.9': [0, 0, -4] } },
          forearm_left: { rotation: { '0.0': [-10, 0, 0], '0.65': [-16, 0, 0], '1.9': [-10, 0, 0] } },
          hand_left: { rotation: { '0.0': [0, 0, 0], '0.65': [-18, 0, -6], '1.9': [0, 0, 0] } },
          arm_right: { rotation: { '0.0': [0, 0, 4], '0.65': [-94, -12, 24], '1.3': [-88, -10, 22], '1.9': [0, 0, 4] } },
          forearm_right: { rotation: { '0.0': [-10, 0, 0], '0.65': [-16, 0, 0], '1.9': [-10, 0, 0] } },
          trishul: { rotation: { '0.0': [0, 0, 0], '0.7': [14, 0, 8], '1.9': [0, 0, 0] } },
          third_eye: { scale: { '0.0': 1.0, '0.85': 1.24, '1.9': 1.0 } },
          crescent_halo: { scale: { '0.0': 1.0, '0.85': 1.16, '1.9': 1.0 } },
        },
      },
      // Peaceful Victory/Blessing: Mahadev lowers Trishul and acknowledges the player alive
      'animation.mahadev.blessing': {
        loop: 'hold_on_last_frame',
        animation_length: 2.0,
        bones: {
          torso: { rotation: { '0.0': [0, 0, 0], '1.3': [3, 0, 0], '2.0': [2.5, 0, 0] } },
          arm_right: { rotation: { '0.0': [0, 0, 4], '1.2': [10, 0, 10], '2.0': [12, 0, 8] } },
          forearm_right: { rotation: { '0.0': [-10, 0, 0], '1.4': [-16, 0, 0], '2.0': [-14, 0, 0] } },
          arm_left: { rotation: { '0.0': [0, 0, -4], '1.2': [-46, 16, -12], '2.0': [-42, 14, -10] } },
          forearm_left: { rotation: { '0.0': [-10, 0, 0], '1.2': [-24, 10, 0], '2.0': [-22, 10, 0] } },
          hand_left: { rotation: { '0.0': [0, 0, 0], '1.3': [-16, 0, -4], '2.0': [-14, 0, -4] } },
          trishul: { rotation: { '0.0': [0, 0, 0], '1.4': [18, 0, 14], '2.0': [20, 0, 16] } },
          head: { rotation: { '0.0': [0, 0, 0], '1.4': [8, 0, 0], '2.0': [7, 0, 0] } },
          hair: { rotation: { '0.0': [0, 0, 0], '1.5': [-4, 0, 0], '2.0': [-3, 0, 0] } },
          third_eye: { scale: { '0.0': 1.0, '2.0': 0.9 } },
        },
      },
      'animation.mahadev.depart': {
        loop: true,
        bones: {
          torso: { rotation: [2, 0, 0] },
          head: { rotation: [6, 0, 0] },
          arm_left: { rotation: [-40, 14, -10] },
          hand_left: { rotation: [-12, 0, -4] },
          arm_right: { rotation: [12, 0, 8] },
          trishul: { rotation: [18, 0, 14] },
          crescent_halo: { scale: '1.08 + math.sin(query.anim_time * 36) * 0.04' },
        },
      },
    },
  };
}

export function buildMahadevAnimationControllerJson(): object {
  return {
    format_version: '1.10.0',
    animation_controllers: {
      'controller.animation.mahadev.main': {
        initial_state: 'idle',
        states: {
          idle: {
            animations: ['idle'],
            transitions: [
              { blessing: "query.property('bs:blessing') == true" },
              { stagger: "query.property('bs:attack_anim') == 3" },
              { strike: "query.property('bs:attack_anim') == 1" },
              { charge: "query.property('bs:attack_anim') == 2" },
              { greeting: "query.property('bs:action_state') == 1" },
              { tandav: "query.property('bs:action_state') == 3" },
              { final_trial: "query.property('bs:action_state') == 5" },
              { trishul_stance: "query.property('bs:action_state') == 2 || query.property('bs:action_state') == 4" },
            ],
          },
          greeting: {
            animations: ['greeting'],
            transitions: [
              { blessing: "query.property('bs:blessing') == true" },
              { idle: "query.all_animations_finished && query.property('bs:action_state') != 1" },
            ],
          },
          trishul_stance: {
            animations: ['trishul_stance'],
            transitions: [
              { blessing: "query.property('bs:blessing') == true" },
              { stagger: "query.property('bs:attack_anim') == 3" },
              { strike: "query.property('bs:attack_anim') == 1" },
              { charge: "query.property('bs:attack_anim') == 2" },
              { final_trial: "query.property('bs:action_state') == 5" },
              { tandav: "query.property('bs:action_state') == 3" },
              { idle: "query.property('bs:action_state') == 0" },
            ],
          },
          charge: {
            animations: ['charge'],
            transitions: [
              { blessing: "query.property('bs:blessing') == true" },
              { strike: "query.property('bs:attack_anim') == 1" },
              { stagger: "query.property('bs:attack_anim') == 3" },
              { idle: 'query.all_animations_finished' },
            ],
          },
          strike: {
            animations: ['strike'],
            transitions: [
              { blessing: "query.property('bs:blessing') == true" },
              { stagger: "query.property('bs:attack_anim') == 3" },
              { idle: 'query.all_animations_finished' },
            ],
          },
          tandav: {
            animations: ['tandav'],
            transitions: [
              { blessing: "query.property('bs:blessing') == true" },
              { stagger: "query.property('bs:attack_anim') == 3" },
              { idle: "query.property('bs:action_state') == 0" },
            ],
          },
          stagger: {
            animations: ['stagger'],
            transitions: [
              { blessing: "query.property('bs:blessing') == true" },
              { idle: 'query.all_animations_finished' },
            ],
          },
          final_trial: {
            animations: ['final_trial'],
            transitions: [
              { blessing: "query.property('bs:blessing') == true" },
              { charge: "query.property('bs:attack_anim') == 2" },
              { strike: "query.property('bs:attack_anim') == 1" },
              { stagger: "query.property('bs:attack_anim') == 3" },
              { idle: "query.all_animations_finished && query.property('bs:action_state') != 5" },
            ],
          },
          blessing: {
            animations: ['blessing'],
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

export function buildMahadevSoundDefinitionsEntries(): Record<string, object> {
  return {
    [MAHADEV_VOICE_PARIKSHA_EVENT]: {
      category: 'voice',
      max_distance: 64,
      sounds: [
        {
          name: MAHADEV_VOICE_PARIKSHA_PATH,
          stream: true,
          volume: 1.0,
        },
      ],
    },
  };
}
