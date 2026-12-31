/**
 * Final Boss 04: Lord Vishnu — The Eternal Preserver (Vaishnava Dungeon / Vaikuntha Mandapa)
 * Faithfully matching Vishnu_Final_Boss_04_Design_Guide_Hindi_Fixed_1.pdf
 * PLUS the Suryaputra Armour ("The Divine Armour of Karna") with all 5 legendary solar powers
 * and both real Hindi MP3/OGG voice triggers when the player starts getting defeated.
 */
import type { BilingualLine } from './kaliyaNaag';

export const VISHNU_ENTITY_ID = 'bs:vishnu_guardian';
export const VISHNU_BASE_HP = 1050;
export const VISHNU_BASE_DMG = 11;
export const VISHNU_SURRENDER_HP_FLOOR = 14;
export const VISHNU_REST_QUEST_TICKS = 48000; // Two Minecraft days!

export const VISHNU_VOICE_LONG_EVENT = 'bs_vishnu.parth_long';
export const VISHNU_VOICE_SHORT_EVENT = 'bs_vishnu.parth_short';

export const SURYAPUTRA_ARMOUR_IDS = {
  crown: 'blocksmith:suryaputra_crown',
  kavacha: 'blocksmith:solar_kavacha',
  bracers: 'blocksmith:radiant_bracers',
  greaves: 'blocksmith:sunstep_greaves',
} as const;

export const SURYAPUTRA_ARMOUR_ICONS = {
  crown: 'blocksmith_suryaputra_crown',
  kavacha: 'blocksmith_solar_kavacha',
  bracers: 'blocksmith_radiant_bracers',
  greaves: 'blocksmith_sunstep_greaves',
} as const;

export interface SuryaputraPieceSpec {
  slot: 'crown' | 'kavacha' | 'bracers' | 'greaves';
  id: string;
  iconKey: string;
  nameEn: string;
  minecraftSlot: 'slot.armor.head' | 'slot.armor.chest' | 'slot.armor.legs' | 'slot.armor.feet';
  protection: number;
  durability: number;
  displayName: string;
}

export const SURYAPUTRA_PIECES: readonly SuryaputraPieceSpec[] = [
  {
    slot: 'crown',
    id: SURYAPUTRA_ARMOUR_IDS.crown,
    iconKey: SURYAPUTRA_ARMOUR_ICONS.crown,
    nameEn: 'Suryaputra Crown',
    minecraftSlot: 'slot.armor.head',
    protection: 4,
    durability: 920,
    displayName: '§6§lSuryaputra Crown §7(Mythic)',
  },
  {
    slot: 'kavacha',
    id: SURYAPUTRA_ARMOUR_IDS.kavacha,
    iconKey: SURYAPUTRA_ARMOUR_ICONS.kavacha,
    nameEn: 'Solar Kavacha',
    minecraftSlot: 'slot.armor.chest',
    protection: 9,
    durability: 1180,
    displayName: '§6§lSolar Kavacha §7(Mythic)',
  },
  {
    slot: 'bracers',
    id: SURYAPUTRA_ARMOUR_IDS.bracers,
    iconKey: SURYAPUTRA_ARMOUR_ICONS.bracers,
    nameEn: 'Radiant Bracers',
    minecraftSlot: 'slot.armor.legs',
    protection: 7,
    durability: 1080,
    displayName: '§6§lRadiant Bracers §7(Mythic)',
  },
  {
    slot: 'greaves',
    id: SURYAPUTRA_ARMOUR_IDS.greaves,
    iconKey: SURYAPUTRA_ARMOUR_ICONS.greaves,
    nameEn: 'Sunstep Greaves',
    minecraftSlot: 'slot.armor.feet',
    protection: 4,
    durability: 960,
    displayName: '§6§lSunstep Greaves §7(Mythic)',
  },
];

export interface SuryaputraPowerSpec {
  id: 'surya_tej' | 'karna_kavach' | 'daanveer_blessing' | 'rath_chakra' | 'solar_radiance';
  nameEn: string;
  subtitleEn: string;
  effectEn: string;
  effectHi: string;
  accentHex: string;
}

export const SURYAPUTRA_POWERS: readonly SuryaputraPowerSpec[] = [
  {
    id: 'surya_tej',
    nameEn: 'Surya Tej',
    subtitleEn: 'Blazing Solar Aura',
    effectEn: 'Creates a radiant solar aura that illuminates the area and empowers the wearer.',
    effectHi: 'दिव्य सूर्य आभा जो क्षेत्र को आलोकित करती है और धारक को शक्ति प्रदान करती है।',
    accentHex: '#FDE047',
  },
  {
    id: 'karna_kavach',
    nameEn: 'Karna Kavach',
    subtitleEn: 'Divine Shield',
    effectEn: 'Activates a temporary divine shield that absorbs incoming damage.',
    effectHi: 'अस्थायी दिव्य कवच जो आने वाली क्षति को सोख लेता है।',
    accentHex: '#F59E0B',
  },
  {
    id: 'daanveer_blessing',
    nameEn: "Daanveer's Blessing",
    subtitleEn: 'Healing Aura',
    effectEn: 'Slowly restores health while the wearer is protected.',
    effectHi: 'रक्षा के दौरान धारक के स्वास्थ्य को धीरे-धीरे पुनः स्थापित करता है।',
    accentHex: '#FBBF24',
  },
  {
    id: 'rath_chakra',
    nameEn: 'Rath Chakra',
    subtitleEn: 'Offensive Solar Burst',
    effectEn: 'Releases a circular solar-energy burst that damages nearby enemies.',
    effectHi: 'गोलाकार सूर्य-ऊर्जा विस्फोट जो समीप के शत्रुओं को क्षति पहुँचाता है।',
    accentHex: '#FB923C',
  },
  {
    id: 'solar_radiance',
    nameEn: 'Solar Radiance',
    subtitleEn: 'Sunburst Weaken',
    effectEn: 'Unleashes a brilliant sunburst that briefly weakens hostile enemies.',
    effectHi: 'तेजस्वी सूर्य-प्रभा जो शत्रु प्राणियों को कुछ समय के लिए दुर्बल करती है।',
    accentHex: '#FEF08A',
  },
];

/**
 * Centralized single source of truth for all 5 Suryaputra Armour divine powers.
 * Every script handler, cooldown check, duration, radius, and audio cue reads from here
 * so values are never duplicated or scattered across files.
 */
export interface SuryaputraPowerConfigEntry {
  id: SuryaputraPowerSpec['id'];
  minPieces: number;
  cooldownTicks: number;
  durationTicks: number;
  radiusBlocks: number;
  damage: number;
  soundStart: string;
  soundEnd: string;
  soundBlocked?: string;
  functionName: string;
}

export const SURYAPUTRA_POWER_CONFIG: Record<SuryaputraPowerSpec['id'], SuryaputraPowerConfigEntry> = {
  surya_tej: {
    id: 'surya_tej',
    minPieces: 1,
    cooldownTicks: 300, // 15s
    durationTicks: 240, // 12s empowerment window
    radiusBlocks: 0,
    damage: 0,
    soundStart: 'beacon.activate',
    soundEnd: 'beacon.deactivate',
    functionName: 'bs_chakra/surya_tej',
  },
  karna_kavach: {
    id: 'karna_kavach',
    minPieces: 2,
    cooldownTicks: 400, // 20s
    durationTicks: 200, // 10s divine shield
    radiusBlocks: 0,
    damage: 0,
    soundStart: 'item.shield.block',
    soundEnd: 'random.break',
    soundBlocked: 'item.trident.return',
    functionName: 'bs_chakra/karna_kavach',
  },
  daanveer_blessing: {
    id: 'daanveer_blessing',
    minPieces: 3,
    cooldownTicks: 480, // 24s
    durationTicks: 160, // 8s gentle restoration
    radiusBlocks: 0,
    damage: 0,
    soundStart: 'random.orb',
    soundEnd: 'note.chime',
    functionName: 'bs_chakra/daanveer_blessing',
  },
  rath_chakra: {
    id: 'rath_chakra',
    minPieces: 2,
    cooldownTicks: 240, // 12s
    durationTicks: 24, // 1.2s burst sequence
    radiusBlocks: 6.5,
    damage: 12,
    soundStart: 'item.trident.thunder',
    soundEnd: 'fire.extinguish',
    functionName: 'bs_chakra/rath_chakra',
  },
  solar_radiance: {
    id: 'solar_radiance',
    minPieces: 2,
    cooldownTicks: 320, // 16s
    durationTicks: 140, // 7s weaken effect
    radiusBlocks: 9.0,
    damage: 0,
    soundStart: 'beacon.power',
    soundEnd: 'note.bell',
    functionName: 'bs_chakra/solar_radiance',
  },
};

export type VishnuAnimPreviewId =
  | 'idle'
  | 'sudarshana_orbit'
  | 'panchajanya_resonance'
  | 'vishvarupa_radiance'
  | 'blessing'
  | 'depart';

export interface VishnuAnimStateSpec {
  id: VishnuAnimPreviewId;
  stateCode: number;
  nameEn: string;
  nameHi: string;
  actionEn: string;
  actionHi: string;
  purposeEn: string;
  purposeHi: string;
}

export const VISHNU_ANIM_STATES: readonly VishnuAnimStateSpec[] = [
  {
    id: 'idle',
    stateCode: 0,
    nameEn: 'Eternal Poise',
    nameHi: 'शांत मुद्रा',
    actionEn: 'Serene floating stance; Sudarshana Chakra and golden mandala halo spin gracefully.',
    actionHi: 'शांत दिव्य मुद्रा; सुदर्शन चक्र और सुनहरा प्रभामंडल घूमते रहते हैं।',
    purposeEn: 'Baseline composure across Vaikuntha Mandapa.',
    purposeHi: 'वैकुंठ मंडप की आधारभूत शांत मुद्रा।',
  },
  {
    id: 'sudarshana_orbit',
    stateCode: 2,
    nameEn: 'Sudarshana Orbit',
    nameHi: 'सुदर्शन परिभ्रमण',
    actionEn: 'Raises the glowing Chakra arm to sweep golden floor lanes with marked safe gaps.',
    actionHi: 'सुदर्शन चक्र उठाकर सुरक्षित मार्गों सहित सुनहरी ऊर्जा-रेखाएँ फैलाते हैं।',
    purposeEn: 'Primary Phase 1 readable lane attack.',
    purposeHi: 'चरण 1 का प्रमुख पठनीय प्रहार।',
  },
  {
    id: 'panchajanya_resonance',
    stateCode: 3,
    nameEn: 'Panchajanya Resonance',
    nameHi: 'पाञ्चजन्य नाद',
    actionEn: 'Resonates the ivory-gold conch sending outward azure sound waves.',
    actionHi: 'पाञ्चजन्य शंख के नाद से चारों ओर नीली ध्वनि-तरंगें फैलती हैं।',
    purposeEn: 'Shockwave ring countered behind sanctum pillars.',
    purposeHi: 'स्तंभों की आड़ लेकर बचने योग्य ध्वनि-तरंग।',
  },
  {
    id: 'vishvarupa_radiance',
    stateCode: 5,
    nameEn: 'Vishvarupa Darshan',
    nameHi: 'विश्वरूप दर्शन',
    actionEn: 'Non-damaging universal-form reveal as the golden mandala expands across the sky.',
    actionHi: 'निःक्षति विश्वरूप दर्शन; दिव्य प्रभामंडल आकाश में विस्तार पाता है।',
    purposeEn: 'Phase 3 cinematic tribute inspired by Bhagavad Gita Ch. 11.',
    purposeHi: 'श्रीमद्भगवद्गीता अध्याय 11 से प्रेरित दिव्य दर्शन।',
  },
  {
    id: 'blessing',
    stateCode: 6,
    nameEn: 'Eternal Blessing',
    nameHi: 'विष्णु आशीर्वाद',
    actionEn: 'Lowers Kaumodaki mace and raises the pink lotus hand peacefully.',
    actionHi: 'कौमोदकी गदा शांत कर कमल हस्त से आशीर्वाद देते हैं।',
    purposeEn: 'Grants Vaishnava Seal (Rank V) & Suryaputra Armour once only.',
    purposeHi: 'वैष्णव मुद्रा (रैंक V) और सूर्यपुत्र कवच का वरदान।',
  },
  {
    id: 'depart',
    stateCode: 7,
    nameEn: 'Two-Day Counsel',
    nameHi: 'विश्राम संदेश',
    actionEn: 'Returns warrior near spawn and begins the persistent 48,000-tick rest quest.',
    actionHi: 'योद्धा को सुरक्षित लौटाकर दो दिवस (48,000 टिक) की विश्राम यात्रा आरंभ करते हैं।',
    purposeEn: 'Respectful closing chapter foreshadowing a greater shadow.',
    purposeHi: 'महान छाया की पूर्व-सूचना सहित सम्मानजनक विदाई।',
  },
];

export interface VishnuPhaseSpec {
  phase: 1 | 2 | 3;
  nameEn: string;
  nameHi: string;
  hpRange: string;
  behaviorEn: string;
  behaviorHi: string;
  accentHex: string;
}

export const VISHNU_PHASES: readonly VishnuPhaseSpec[] = [
  {
    phase: 1,
    nameEn: 'Gentle Preserver',
    nameHi: 'सौम्य पालक',
    hpRange: '100% – 70%',
    behaviorEn: 'Teaches movement & timing with Sudarshana Orbit, Panchajanya Resonance, and Vaikuntha Pillars.',
    behaviorHi: 'सुदर्शन परिभ्रमण, पाञ्चजन्य नाद और वैकुंठ स्तंभ से धैर्य व लय की शिक्षा।',
    accentHex: '#FBBF24',
  },
  {
    phase: 2,
    nameEn: 'Cosmic Balance',
    nameHi: 'ब्रह्मांड संतुलन',
    hpRange: '70% – 35%',
    behaviorEn: "Combines Kshira Sagara Tide, Dharma Constellation, Ananta's Spiral, and Garuda's Gale.",
    behaviorHi: 'क्षीरसागर लहर, धर्म नक्षत्र, अनंत सर्पिल और गरुड़ पवन का संतुलित संगम।',
    accentHex: '#60A5FA',
  },
  {
    phase: 3,
    nameEn: 'Eternal Form',
    nameHi: 'अनंत स्वरूप',
    hpRange: '35% – 0%',
    behaviorEn: 'Triggers non-damaging Vishvarupa Radiance reveal, then full telegraphed divine patterns with recovery pauses.',
    behaviorHi: 'निःक्षति विश्वरूप दर्शन के पश्चात स्पष्ट विश्राम अवसरों सहित अंतिम दिव्य परीक्षा।',
    accentHex: '#FEF08A',
  },
];

export interface VishnuAttackSpec {
  id:
    | 'sudarshana_orbit'
    | 'panchajanya_resonance'
    | 'vaikuntha_pillars'
    | 'kshira_sagara_tide'
    | 'dharma_constellation'
    | 'ananta_spiral'
    | 'garuda_gale'
    | 'vishvarupa_radiance';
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

export const VISHNU_ATTACKS: readonly VishnuAttackSpec[] = [
  {
    id: 'sudarshana_orbit',
    nameEn: 'Sudarshana Orbit',
    nameHi: 'सुदर्शन परिभ्रमण',
    phaseUnlock: 1,
    cooldownSec: 8,
    rangeBlocks: 14,
    summaryEn: 'Expanding luminous golden floor lanes with marked safe gaps & recovery pause.',
    summaryHi: 'चमकती सुनहरी ऊर्जा-रेखाएँ और स्पष्ट सुरक्षित अंतराल।',
    telegraphEn: 'Golden wheel runes light 3 radial lanes before spinning out',
    telegraphHi: 'तीन दिशामार्गों पर सुनहरे चक्र चिन्ह चमकते हैं',
    counterplayEn: 'Step into the marked gap between golden spokes.',
    counterplayHi: 'चक्र रेखाओं के बीच सुरक्षित स्थान में खड़े रहें।',
  },
  {
    id: 'panchajanya_resonance',
    nameEn: 'Panchajanya Resonance',
    nameHi: 'पाञ्चजन्य नाद',
    phaseUnlock: 1,
    cooldownSec: 10,
    rangeBlocks: 14,
    summaryEn: 'Expanding concentric azure sound rings echoing from the conch shell.',
    summaryHi: 'पाञ्चजन्य शंख से उठती हुई नीली ध्वनि-तरंगें।',
    telegraphEn: 'Deep conch note and rising azure crest ring',
    telegraphHi: 'गंभीर शंखनाद और उठता हुआ नीला चक्र',
    counterplayEn: 'Keep distance or slip behind Vaikuntha pillars.',
    counterplayHi: 'दूरी बनाए रखें या स्तंभ की आड़ लें।',
  },
  {
    id: 'vaikuntha_pillars',
    nameEn: 'Vaikuntha Pillars',
    nameHi: 'वैकुंठ स्तंभ',
    phaseUnlock: 1,
    cooldownSec: 9,
    rangeBlocks: 15,
    summaryEn: 'Golden-blue light columns rise from warning sigils; never cover all tiles.',
    summaryHi: 'चेतावनी चिन्हों से दिव्य प्रकाश-स्तंभ प्रकट होते हैं।',
    telegraphEn: 'Circular saffron sigils shimmer beneath target spots',
    telegraphHi: 'जमीन पर सुनहरे-नीले वृत्त चमकते हैं',
    counterplayEn: 'Sidestep onto open unlit marble tiles.',
    counterplayHi: 'बिना रोशनी वाले सुरक्षित स्थान पर हटें।',
  },
  {
    id: 'kshira_sagara_tide',
    nameEn: 'Kshira Sagara Tide',
    nameHi: 'क्षीरसागर लहर',
    phaseUnlock: 2,
    cooldownSec: 11,
    rangeBlocks: 15,
    summaryEn: 'Two staggered ocean-light waves sweep forward while central safe band stays open.',
    summaryHi: 'दो क्रमबद्ध दिव्य सागर लहरें आगे बढ़ती हैं।',
    telegraphEn: 'Twin cyan wave crests gather along the horizon',
    telegraphHi: 'क्षितिज पर दो नीली जल-ज्योति लहरें उठती हैं',
    counterplayEn: 'Time movement through the clear gap between waves.',
    counterplayHi: 'लहरों के अंतराल के बीच से सुरक्षित निकलें।',
  },
  {
    id: 'dharma_constellation',
    nameEn: 'Dharma Constellation',
    nameHi: 'धर्म नक्षत्र',
    phaseUnlock: 2,
    cooldownSec: 12,
    rangeBlocks: 14,
    summaryEn: 'Star nodes connect into luminous cross hazard lines; unlit quadrants are safe.',
    summaryHi: 'नक्षत्र बिंदु जुड़कर प्रकाश-रेखाएँ बनाते हैं।',
    telegraphEn: 'Four star orbs hover before linking along cardinal lines',
    telegraphHi: 'चार तारा बिंदु जुड़ने से पूर्व चमकते हैं',
    counterplayEn: 'Stand inside the dark diagonal quadrants.',
    counterplayHi: 'तिरछे सुरक्षित कोणों में स्थान लें।',
  },
  {
    id: 'ananta_spiral',
    nameEn: "Ananta's Spiral",
    nameHi: 'अनंत सर्पिल',
    phaseUnlock: 2,
    cooldownSec: 13,
    rangeBlocks: 14,
    summaryEn: 'Cosmic gold-blue ribbon narrows the outer ring; center platform stays safe.',
    summaryHi: 'बाहरी चक्र पर घूमता ब्रह्मांडीय प्रकाश-सर्पिल।',
    telegraphEn: 'Outer perimeter flares with twisting celestial motes',
    telegraphHi: 'बाहरी परिधि पर सुनहरा-नीला सर्पिल बनता है',
    counterplayEn: 'Move inward toward the serene lotus center.',
    counterplayHi: 'भीतरी शांत कमल मंच की ओर आएँ।',
  },
  {
    id: 'garuda_gale',
    nameEn: "Garuda's Gale",
    nameHi: 'गरुड़ पवन',
    phaseUnlock: 2,
    cooldownSec: 12,
    rangeBlocks: 13,
    summaryEn: 'Directional golden wind push with clear gust trails & recovery pause.',
    summaryHi: 'दिशात्मक दिव्य पवन झोंका और विश्राम अंतराल।',
    telegraphEn: 'Sweeping amber-cyan air ribbons gather ahead',
    telegraphHi: 'सामने सुनहरी-नीली वायु-धाराएँ एकत्र होती हैं',
    counterplayEn: 'Strafe sideways out of the gust lane.',
    counterplayHi: 'वायु-मार्ग से बगल की ओर हटें।',
  },
  {
    id: 'vishvarupa_radiance',
    nameEn: 'Vishvarupa Radiance',
    nameHi: 'विश्वरूप प्रभा',
    phaseUnlock: 3,
    cooldownSec: 20,
    rangeBlocks: 24,
    summaryEn: 'Non-damaging universal-form reveal expanding the sky mandala; pauses combat briefly.',
    summaryHi: 'निःक्षति विश्वरूप दर्शन; आकाश में विशाल प्रभामंडल प्रकट होता है।',
    telegraphEn: 'Arena dims softly as golden stars rise into a giant halo',
    telegraphHi: 'अखाड़ा शांत नीले प्रकाश में डूबकर तारों से चमक उठता है',
    counterplayEn: 'Behold the Darshan peacefully and prepare for the final rhythm.',
    counterplayHi: 'शांत भाव से दर्शन करें और अगले चरण की तैयारी करें।',
  },
];

/** Exact Devanagari Hindi dialogues from Vishnu_Final_Boss_04_Design_Guide_Hindi_Fixed_1.pdf Page 3 */
export const VISHNU_DIALOGUES: {
  signature_low_hp: readonly BilingualLine[];
  start: readonly BilingualLine[];
  midgame: readonly BilingualLine[];
  final_phase: readonly BilingualLine[];
  victory: readonly BilingualLine[];
  rest_complete: readonly BilingualLine[];
} = {
  signature_low_hp: [
    {
      speaker: 'kaliya',
      en: 'You argue like the wise, {PLAYER_NAME}, yet speak folly. This weakness does not become you, Parth — rise and lift your weapon!',
      hi: 'ये नपुंसकता तुम्हें शोभा नहीं देती, पार्थ! युद्ध करना तुम्हारा कर्तव्य है — शस्त्र उठाओ!',
    },
    {
      speaker: 'kaliya',
      en: 'This helplessness does not befit you, Parth! Stand firm, {PLAYER_NAME}!',
      hi: 'ये नपुंसकता तुम्हें शोभा नहीं देती, पार्थ!',
    },
  ],
  start: [
    {
      speaker: 'kaliya',
      en: 'Welcome, {PLAYER_NAME}. This battle tests not your pride, but your patience and dharma.',
      hi: 'स्वागत है, {PLAYER_NAME}। यह युद्ध तुम्हारे अहंकार की नहीं, तुम्हारे धैर्य और धर्म की परीक्षा है।',
    },
    {
      speaker: 'kaliya',
      en: 'I am not your enemy; I have come to measure the strength within you.',
      hi: 'मैं तुम्हारा शत्रु नहीं; मैं तुम्हारी क्षमता को परखने आया हूँ।',
    },
    {
      speaker: 'kaliya',
      en: 'Focus on your duty, and let not fear of the outcome halt your steps.',
      hi: 'कर्म पर ध्यान दो, फल के भय से अपने कदम मत रोकना।',
    },
  ],
  midgame: [
    {
      speaker: 'kaliya',
      en: 'Keep your balance, {PLAYER_NAME} — that alone is true power.',
      hi: 'संतुलन बनाए रखो, {PLAYER_NAME}। यही सच्ची शक्ति है।',
    },
    {
      speaker: 'kaliya',
      en: 'Rise, and recognize the courage that dwells inside you.',
      hi: 'उठो, अपने भीतर के साहस को पहचानो।',
    },
  ],
  final_phase: [
    {
      speaker: 'kaliya',
      en: 'You have shown patience and valor until now. Behold now my universal form.',
      hi: 'तुमने अब तक धैर्य और साहस दिखाया है। अब मेरे विराट स्वरूप का दर्शन करो।',
    },
  ],
  victory: [
    {
      speaker: 'kaliya',
      en: '{PLAYER_NAME}, you have passed the trial.',
      hi: '{PLAYER_NAME}, तुमने परीक्षा उत्तीर्ण कर ली है।',
    },
    {
      speaker: 'kaliya',
      en: 'Now you are ready to face the Asura whose shadow reaches far beyond these four realms.',
      hi: 'अब तुम उस असुर का सामना करने के लिए तैयार हो, जिसकी छाया इन चारों लोकों से भी आगे तक फैली है।',
    },
    {
      speaker: 'kaliya',
      en: 'But rest is essential now. Return to your realm and rest for two full days. When the time comes, I shall reveal who it is.',
      hi: 'लेकिन अभी विश्राम आवश्यक है। अपने लोक लौटो और दो पूर्ण दिन विश्राम करो। समय आने पर मैं तुम्हें बताऊँगा कि वह कौन है।',
    },
    {
      speaker: 'kaliya',
      en: 'Accept this Suryaputra Kavach. May my grace and blessings stay with you.',
      hi: 'यह सूर्यपुत्र कवच स्वीकार करो। मेरी कृपा और आशीर्वाद तुम्हारे साथ रहें।',
    },
  ],
  rest_complete: [
    {
      speaker: 'kaliya',
      en: '{PLAYER_NAME}, your two days of rest are complete. Keep the Suryaputra Kavach close — the next chapter awakens soon.',
      hi: '{PLAYER_NAME}, तुम्हारे दो दिनों का विश्राम पूर्ण हुआ। सूर्यपुत्र कवच सदैव अपने साथ रखना — अगला अध्याय शीघ्र जागने वाला है।',
    },
  ],
};

function vUvBox(u: number, v: number, w: number, h: number) {
  const f = { uv: [u, v] as [number, number], uv_size: [w, h] as [number, number] };
  return { north: f, south: f, east: f, west: f, up: f, down: f };
}

/**
 * High-detail sculpted Lord Vishnu geometry (256x256 per-face UV atlas):
 * - Royal blue complexion, serene Vaishnava tilak face, tall ornate Kiritamukuta crown + peacock feather
 * - EXACTLY 4 articulated arms, each permanently carrying its sacred attribute:
 *   Upper Right -> Sudarshana Chakra | Upper Left -> Panchajanya Conch
 *   Lower Right -> Pink Lotus        | Lower Left -> Kaumodaki Mace
 * - Long pink-and-white Vaijayanti garland, saffron-gold Pitambara dhoti, royal blue silk shawl
 * - Refined 12-spoke golden celestial Mandala Halo centered behind shoulders on a clean hub!
 */
export function buildVishnuGeometryJson(): object {
  const UV_SKIN = vUvBox(0, 0, 64, 64);
  const UV_GOLD = vUvBox(64, 0, 64, 64);
  const UV_DHOTI = vUvBox(128, 0, 64, 64);
  const UV_SILK = vUvBox(192, 0, 64, 64);
  const UV_FACE = vUvBox(0, 64, 128, 80);
  const UV_CHAKRA = vUvBox(128, 64, 64, 64);
  const UV_CONCH = vUvBox(192, 64, 64, 64);
  const UV_GARLAND = vUvBox(0, 144, 64, 64);
  const UV_LOTUS = vUvBox(64, 144, 64, 64);
  const UV_HALO = vUvBox(128, 144, 64, 64);
  const UV_PEACOCK = vUvBox(192, 144, 64, 64);
  const UV_IVORY = vUvBox(0, 208, 128, 48);

  // Multi-ring celestial halo with a clean back mount hub and EXACTLY 12 radial spokes
  const haloCubes: object[] = [];
  const cy = 55.5;
  const hz = 9.0;
  const rOuter = 19.2;
  const rInner = 11.8;
  const outerSegs = 24;
  const innerSegs = 12;
  const spokeCount = 12;

  // Back mount hub anchoring halo securely to upper back / shawl
  haloCubes.push(
    { origin: [-3.2, cy - 3.2, hz - 3.2], size: [6.4, 6.4, 4.4], uv: UV_GOLD },
    { origin: [-1.8, cy - 1.8, hz + 0.9], size: [3.6, 3.6, 0.9], uv: UV_PEACOCK }
  );

  // Continuous outer celestial ring (24 stepped arc segments)
  for (let i = 0; i < outerSegs; i++) {
    const deg = (i / outerSegs) * 360;
    const rad = (deg * Math.PI) / 180;
    const ox = Math.cos(rad) * rOuter;
    const oy = cy + Math.sin(rad) * rOuter;
    haloCubes.push({
      origin: [ox - 3.0, oy - 1.0, hz],
      size: [6.0, 2.0, 1.1],
      pivot: [ox, oy, hz + 0.55],
      rotation: [0, 0, deg + 90],
      uv: UV_HALO,
    });
  }

  // Continuous inner ring (12 arc segments)
  for (let i = 0; i < innerSegs; i++) {
    const deg = (i / innerSegs) * 360;
    const rad = (deg * Math.PI) / 180;
    const ix = Math.cos(rad) * rInner;
    const iy = cy + Math.sin(rad) * rInner;
    haloCubes.push({
      origin: [ix - 3.4, iy - 0.75, hz + 0.1],
      size: [6.8, 1.5, 0.9],
      pivot: [ix, iy, hz + 0.55],
      rotation: [0, 0, deg + 90],
      uv: UV_GOLD,
    });
  }

  // EXACTLY 12 radial spokes uniting hub, inner ring, and outer celestial ring
  for (let i = 0; i < spokeCount; i++) {
    const deg = i * 30;
    const rad = (deg * Math.PI) / 180;
    const spokeLen = rOuter - 2.6;
    const midR = 2.6 + spokeLen * 0.5;
    const sx = Math.cos(rad) * midR;
    const sy = cy + Math.sin(rad) * midR;
    haloCubes.push({
      origin: [sx - 0.65, sy - spokeLen * 0.5, hz + 0.15],
      size: [1.3, spokeLen, 0.75],
      pivot: [sx, sy, hz + 0.525],
      rotation: [0, 0, deg - 90],
      uv: i % 3 === 0 ? UV_IVORY : UV_GOLD,
    });
  }

  return {
    format_version: '1.12.0',
    'minecraft:geometry': [
      {
        description: {
          identifier: 'geometry.bs_vishnu_guardian',
          texture_width: 256,
          texture_height: 256,
          visible_bounds_width: 7.0,
          visible_bounds_height: 9.0,
          visible_bounds_offset: [0, 4.0, 0],
        },
        bones: [
          { name: 'root', pivot: [0, 0, 0] },
          {
            name: 'legs',
            parent: 'root',
            pivot: [0, 24, 0],
            cubes: [
              // Connected hip bridge anchoring upper Pitambara dhoti
              { origin: [-10.0, 20.5, -5.4], size: [20.0, 4.2, 10.8], uv: UV_DHOTI },
            ],
          },
          {
            name: 'leg_left',
            parent: 'legs',
            pivot: [-5.4, 23.0, 0],
            cubes: [
              { origin: [-9.8, 12.0, -5.0], size: [8.8, 11.4, 10.0], uv: UV_DHOTI },
              { origin: [-11.4, 12.2, -4.4], size: [2.4, 11.8, 8.8], uv: UV_SILK },
            ],
          },
          {
            name: 'shin_left',
            parent: 'leg_left',
            pivot: [-5.4, 12.2, 0],
            cubes: [
              { origin: [-9.4, 3.0, -4.7], size: [8.0, 9.6, 9.4], uv: UV_DHOTI },
              { origin: [-10.8, 4.4, -4.2], size: [2.0, 8.2, 8.4], uv: UV_SILK },
            ],
          },
          {
            name: 'foot_left',
            parent: 'shin_left',
            pivot: [-5.4, 2.4, 0],
            cubes: [
              { origin: [-9.2, 1.8, -4.6], size: [7.6, 1.7, 9.2], uv: UV_GOLD },
              { origin: [-8.9, 0, -6.0], size: [7.0, 2.0, 10.0], uv: UV_SKIN },
              { origin: [-9.1, 1.2, -5.2], size: [7.4, 0.9, 2.2], uv: UV_GOLD },
            ],
          },
          {
            name: 'leg_right',
            parent: 'legs',
            pivot: [5.4, 23.0, 0],
            cubes: [
              { origin: [1.0, 12.0, -5.0], size: [8.8, 11.4, 10.0], uv: UV_DHOTI },
              { origin: [9.0, 12.2, -4.4], size: [2.4, 11.8, 8.8], uv: UV_SILK },
            ],
          },
          {
            name: 'shin_right',
            parent: 'leg_right',
            pivot: [5.4, 12.2, 0],
            cubes: [
              { origin: [1.4, 3.0, -4.7], size: [8.0, 9.6, 9.4], uv: UV_DHOTI },
              { origin: [8.8, 4.4, -4.2], size: [2.0, 8.2, 8.4], uv: UV_SILK },
            ],
          },
          {
            name: 'foot_right',
            parent: 'shin_right',
            pivot: [5.4, 2.4, 0],
            cubes: [
              { origin: [1.6, 1.8, -4.6], size: [7.6, 1.7, 9.2], uv: UV_GOLD },
              { origin: [1.9, 0, -6.0], size: [7.0, 2.0, 10.0], uv: UV_SKIN },
              { origin: [1.7, 1.2, -5.2], size: [7.4, 0.9, 2.2], uv: UV_GOLD },
            ],
          },
          {
            name: 'torso',
            parent: 'root',
            pivot: [0, 24, 0],
            cubes: [
              // Ornate golden waist girdle, royal blue center sash & side knot bevels
              { origin: [-11.0, 22.8, -6.2], size: [22.0, 3.4, 12.4], uv: UV_GOLD },
              { origin: [-11.6, 20.6, -2.4], size: [1.6, 4.0, 4.8], uv: UV_IVORY },
              { origin: [10.0, 20.6, -2.4], size: [1.6, 4.0, 4.8], uv: UV_IVORY },
              { origin: [-3.8, 10.0, -6.4], size: [7.6, 13.4, 1.2], uv: UV_SILK },
              { origin: [-3.2, 15.2, -6.8], size: [6.4, 3.8, 1.0], uv: UV_GOLD },
              // Sculpted abdomen & broad serene royal-blue chest
              { origin: [-9.8, 25.6, -5.5], size: [19.6, 10.2, 11.0], uv: UV_SKIN },
              { origin: [-12.4, 35.4, -6.2], size: [24.8, 13.4, 12.4], uv: UV_SKIN },
              // Integrated shoulder caps supporting upper & lower arm pairs
              { origin: [-14.0, 36.4, -4.6], size: [3.2, 11.4, 9.2], uv: UV_SKIN },
              { origin: [10.8, 36.4, -4.6], size: [3.2, 11.4, 9.2], uv: UV_SKIN },
              // Layered necklaces + central Kaustubha sapphire jewel
              { origin: [-10.8, 44.2, -6.7], size: [21.6, 3.8, 13.4], uv: UV_GOLD },
              { origin: [-2.4, 40.4, -7.1], size: [4.8, 4.0, 1.1], uv: UV_PEACOCK },
              // Flowing ivory-and-blue upper silk shawl behind shoulders with gold hem trim
              { origin: [-13.2, 30.8, 5.0], size: [26.4, 17.4, 2.0], uv: UV_SILK },
              { origin: [-13.4, 29.8, 5.2], size: [26.8, 1.6, 1.8], uv: UV_GOLD },
              { origin: [-13.4, 43.2, -2.4], size: [2.8, 5.8, 9.6], uv: UV_IVORY },
              { origin: [10.6, 43.2, -2.4], size: [2.8, 5.8, 9.6], uv: UV_IVORY },
              // Long pink-and-white Vaijayanti flower garland resting cleanly across chest
              { origin: [-6.6, 15.0, -6.8], size: [2.8, 30.2, 1.5], uv: UV_GARLAND },
              { origin: [3.8, 15.0, -6.8], size: [2.8, 30.2, 1.5], uv: UV_GARLAND },
              { origin: [-5.6, 13.2, -6.9], size: [11.2, 2.6, 1.6], uv: UV_GARLAND },
            ],
          },
          // Multi-ring 12-spoke glowing golden celestial Mandala Halo anchored to torso
          {
            name: 'mandala_halo',
            parent: 'torso',
            pivot: [0, cy, hz],
            cubes: haloCubes,
          },
          {
            name: 'head',
            parent: 'torso',
            pivot: [0, 49.0, 0],
            cubes: [
              // Neck bridge cleanly rooting head inside collar
              { origin: [-4.4, 47.6, -4.2], size: [8.8, 2.6, 8.4], uv: UV_SKIN },
              // Calm expressive face with Vaishnava tilak on north face
              { origin: [-6.2, 49.6, -6.0], size: [12.4, 12.2, 12.0], uv: { ...UV_SKIN, north: UV_FACE.north } },
              // Ornate golden kundala earrings attached to sides of head
              { origin: [-7.9, 51.4, -1.6], size: [1.9, 4.4, 3.2], uv: UV_GOLD },
              { origin: [6.0, 51.4, -1.6], size: [1.9, 4.4, 3.2], uv: UV_GOLD },
              // Flowing dark silk hair at back
              { origin: [-6.8, 44.8, 4.2], size: [13.6, 13.8, 3.0], uv: UV_SILK },
            ],
          },
          {
            name: 'crown',
            parent: 'head',
            pivot: [0, 61.5, 0],
            cubes: [
              // Tall layered Kiritamukuta royal gold crown + jewels
              { origin: [-7.0, 60.2, -6.8], size: [14.0, 5.0, 13.6], uv: UV_GOLD },
              { origin: [-5.4, 65.0, -5.2], size: [10.8, 4.8, 10.4], uv: UV_GOLD },
              { origin: [-3.6, 69.6, -3.4], size: [7.2, 4.4, 6.8], uv: UV_GOLD },
              { origin: [-1.7, 73.8, -1.7], size: [3.4, 3.8, 3.4], uv: UV_GOLD },
              // Peacock-feather crest seated cleanly on crown rim
              { origin: [3.4, 67.6, -2.2], size: [3.8, 7.6, 1.3], pivot: [4.6, 67.6, -1.55], rotation: [0, 0, -22], uv: UV_PEACOCK },
            ],
          },
          // Upper Right Arm -> forearm_upper_right -> hand_upper_right -> SUDARSHANA CHAKRA
          {
            name: 'arm_upper_right',
            parent: 'torso',
            pivot: [13.0, 46.2, 0],
            cubes: [
              { origin: [12.0, 40.6, -3.2], size: [6.4, 7.2, 6.4], uv: UV_SKIN },
              { origin: [11.6, 41.2, -3.6], size: [7.2, 2.2, 7.2], uv: UV_GOLD },
            ],
          },
          {
            name: 'forearm_upper_right',
            parent: 'arm_upper_right',
            pivot: [17.0, 41.4, 0],
            cubes: [
              { origin: [14.6, 40.4, -3.0], size: [5.4, 12.0, 6.0], uv: UV_SKIN },
              { origin: [14.2, 49.4, -3.4], size: [6.2, 2.4, 6.8], uv: UV_GOLD },
            ],
          },
          {
            name: 'hand_upper_right',
            parent: 'forearm_upper_right',
            pivot: [17.3, 52.2, 0],
            cubes: [
              { origin: [15.0, 52.0, -2.6], size: [4.6, 3.4, 5.2], uv: UV_SKIN },
              // Raised index finger supporting Sudarshana Chakra + curled fingers & thumb
              { origin: [16.6, 55.2, -1.1], size: [1.4, 2.0, 1.8], uv: UV_SKIN },
              { origin: [18.4, 54.4, -2.2], size: [1.4, 1.8, 3.6], uv: UV_SKIN },
              { origin: [14.0, 53.6, -2.2], size: [1.3, 2.2, 1.6], pivot: [15.0, 53.6, -1.4], rotation: [0, 0, -20], uv: UV_SKIN },
            ],
          },
          {
            name: 'sudarshana_chakra',
            parent: 'hand_upper_right',
            pivot: [17.3, 58.6, -0.2],
            cubes: [
              // Radiant golden disc poised cleanly above raised index finger
              { origin: [11.5, 58.0, -6.0], size: [11.6, 1.2, 11.6], uv: UV_CHAKRA },
              { origin: [16.0, 57.1, -1.5], size: [2.6, 3.0, 2.6], uv: UV_GOLD },
            ],
          },
          // Upper Left Arm -> forearm_upper_left -> hand_upper_left -> PANCHAJANYA CONCH
          {
            name: 'arm_upper_left',
            parent: 'torso',
            pivot: [-13.0, 46.2, 0],
            cubes: [
              { origin: [-18.4, 40.6, -3.2], size: [6.4, 7.2, 6.4], uv: UV_SKIN },
              { origin: [-18.8, 41.2, -3.6], size: [7.2, 2.2, 7.2], uv: UV_GOLD },
            ],
          },
          {
            name: 'forearm_upper_left',
            parent: 'arm_upper_left',
            pivot: [-17.0, 41.4, 0],
            cubes: [
              { origin: [-20.0, 40.4, -3.0], size: [5.4, 12.0, 6.0], uv: UV_SKIN },
              { origin: [-20.4, 49.4, -3.4], size: [6.2, 2.4, 6.8], uv: UV_GOLD },
            ],
          },
          {
            name: 'hand_upper_left',
            parent: 'forearm_upper_left',
            pivot: [-17.3, 52.2, 0],
            cubes: [
              { origin: [-19.6, 52.0, -2.6], size: [4.6, 3.4, 5.2], uv: UV_SKIN },
              // Sculpted fingers & thumb cradling Panchajanya Conch base
              { origin: [-20.4, 54.4, -2.6], size: [1.4, 2.6, 4.4], pivot: [-19.6, 54.4, -0.4], rotation: [0, 0, -14], uv: UV_SKIN },
              { origin: [-15.3, 54.0, -2.0], size: [1.3, 2.4, 1.8], pivot: [-15.3, 54.0, -1.1], rotation: [0, 0, 18], uv: UV_SKIN },
            ],
          },
          {
            name: 'panchajanya_conch',
            parent: 'hand_upper_left',
            pivot: [-17.4, 56.2, -0.4],
            cubes: [
              // Ivory-gold conch nestled securely in upper left palm
              { origin: [-20.6, 53.6, -3.6], size: [6.4, 6.8, 6.4], pivot: [-17.4, 56.8, -0.4], rotation: [0, 0, -18], uv: UV_CONCH },
              { origin: [-21.8, 59.4, -2.0], size: [3.2, 3.8, 3.2], pivot: [-20.2, 59.4, -0.4], rotation: [0, 0, -24], uv: UV_GOLD },
            ],
          },
          // Lower Right Arm -> forearm_lower_right -> hand_lower_right -> PINK LOTUS
          {
            name: 'arm_lower_right',
            parent: 'torso',
            pivot: [12.4, 38.2, 0],
            cubes: [
              { origin: [11.6, 31.2, -3.0], size: [6.0, 7.8, 6.0], uv: UV_SKIN },
              { origin: [11.2, 31.8, -3.4], size: [6.8, 2.2, 6.8], uv: UV_GOLD },
            ],
          },
          {
            name: 'forearm_lower_right',
            parent: 'arm_lower_right',
            pivot: [14.6, 31.8, 0],
            cubes: [
              { origin: [12.2, 27.6, -5.8], size: [5.0, 5.2, 7.6], uv: UV_SKIN },
              { origin: [11.8, 27.3, -4.6], size: [5.8, 5.6, 2.4], uv: UV_GOLD },
            ],
          },
          {
            name: 'hand_lower_right',
            parent: 'forearm_lower_right',
            pivot: [14.7, 29.8, -6.0],
            cubes: [
              { origin: [12.6, 28.0, -9.0], size: [4.4, 3.2, 3.6], uv: UV_SKIN },
              // Open-palm fingers & thumb gently presenting Pink Lotus
              { origin: [12.8, 28.8, -11.0], size: [4.0, 1.5, 2.2], pivot: [14.8, 28.8, -9.0], rotation: [14, 0, 0], uv: UV_SKIN },
              { origin: [11.5, 29.0, -8.8], size: [1.3, 1.8, 2.2], pivot: [12.6, 29.0, -7.7], rotation: [0, 0, -16], uv: UV_SKIN },
            ],
          },
          {
            name: 'pink_lotus',
            parent: 'hand_lower_right',
            pivot: [14.8, 31.2, -7.2],
            cubes: [
              // Lotus stem rooted in open palm + layered pink blossom petals
              { origin: [13.9, 29.4, -8.1], size: [1.8, 3.8, 1.8], uv: UV_PEACOCK },
              { origin: [10.8, 32.6, -11.2], size: [8.0, 3.8, 8.0], uv: UV_LOTUS },
              { origin: [12.3, 35.4, -9.7], size: [5.0, 3.0, 5.0], uv: UV_LOTUS },
            ],
          },
          // Lower Left Arm -> forearm_lower_left -> hand_lower_left -> KAUMODAKI MACE (GADA)
          {
            name: 'arm_lower_left',
            parent: 'torso',
            pivot: [-12.4, 38.2, 0],
            cubes: [
              { origin: [-17.6, 31.2, -3.0], size: [6.0, 7.8, 6.0], uv: UV_SKIN },
              { origin: [-18.0, 31.8, -3.4], size: [6.8, 2.2, 6.8], uv: UV_GOLD },
            ],
          },
          {
            name: 'forearm_lower_left',
            parent: 'arm_lower_left',
            pivot: [-14.6, 31.8, 0],
            cubes: [
              { origin: [-17.2, 26.8, -4.4], size: [5.0, 5.8, 6.0], uv: UV_SKIN },
              { origin: [-17.6, 27.6, -4.8], size: [5.8, 2.4, 6.8], uv: UV_GOLD },
            ],
          },
          {
            name: 'hand_lower_left',
            parent: 'forearm_lower_left',
            pivot: [-14.7, 27.4, -2.6],
            cubes: [
              { origin: [-17.0, 25.0, -4.8], size: [4.6, 3.6, 4.4], uv: UV_SKIN },
              // Wrapped grip fingers & thumb closing cleanly around Kaumodaki Mace shaft
              { origin: [-16.6, 25.4, -5.8], size: [3.8, 2.8, 1.4], uv: UV_SKIN },
              { origin: [-12.6, 25.8, -4.0], size: [1.3, 2.4, 2.0], pivot: [-12.6, 25.8, -3.0], rotation: [0, 0, 16], uv: UV_SKIN },
            ],
          },
          {
            name: 'kaumodaki_mace',
            parent: 'hand_lower_left',
            pivot: [-14.7, 26.8, -2.6],
            cubes: [
              // Carved golden shaft passing straight through palm grip center [-14.7, 26.8, -2.6]
              { origin: [-15.9, 11.4, -3.8], size: [2.4, 21.8, 2.4], uv: UV_GOLD },
              // Ornate pommel cap above grip
              { origin: [-16.5, 32.8, -4.4], size: [3.6, 2.2, 3.6], uv: UV_IVORY },
              // Fluted royal golden mace head & ivory tip
              { origin: [-19.1, 3.4, -7.0], size: [8.8, 8.8, 8.8], uv: UV_GOLD },
              { origin: [-17.5, 1.4, -5.4], size: [5.6, 2.4, 5.6], uv: UV_IVORY },
            ],
          },
        ],
      },
    ],
  };
}

/**
 * Player-worn Suryaputra Armour geometry (`geometry.bs_suryaputra_armour`)
 * fitted cleanly to the real Minecraft Bedrock player skeleton (`head`, `body`,
 * `waist`, `rightArm`, `leftArm`, `rightLeg`, `leftLeg`) so the player's own
 * skin, face, hair & name always stay intact!
 * - Open-front regal Suryaputra Crown (never hides the player's face!)
 * - Solar Kavacha breastplate with integrated solar-disc centerpiece & balanced pauldrons
 * - Optional deep-crimson Solar Cape attached to `body` back (controlled length, no ground clipping)
 * - Radiant Bracers & waist tassets fitted to forearms and upper legs
 * - Sunstep Greaves with distinct knee, shin, ankle & foot guards
 *
 * Also exported with standard preview bone compatibility (`torso`, `arm_right`, etc. not needed
 * when BossModelViewport3D uses the same clean humanoid bone hierarchy!).
 */
export function buildSuryaputraArmourGeometryJson(): object {
  const UV_PLATE = vUvBox(0, 0, 64, 64);
  const UV_SUN = vUvBox(64, 0, 64, 64);
  const UV_CAPE = vUvBox(0, 64, 64, 64);
  const UV_GOLD = vUvBox(64, 64, 64, 64);

  return {
    format_version: '1.12.0',
    'minecraft:geometry': [
      {
        description: {
          identifier: 'geometry.bs_suryaputra_armour',
          texture_width: 128,
          texture_height: 128,
          visible_bounds_width: 4.5,
          visible_bounds_height: 5.5,
          visible_bounds_offset: [0, 2.2, 0],
        },
        bones: [
          { name: 'root', pivot: [0, 0, 0] },
          {
            name: 'waist',
            parent: 'root',
            pivot: [0, 12, 0],
            cubes: [
              // Sculpted solar waist belt & front buckle (stays locked to hips)
              { origin: [-4.6, 11.2, -2.7], size: [9.2, 2.4, 5.4], uv: UV_GOLD },
              { origin: [-1.8, 10.6, -3.1], size: [3.6, 3.2, 0.8], uv: UV_SUN },
            ],
          },
          {
            name: 'body',
            parent: 'waist',
            pivot: [0, 24, 0],
            cubes: [
              // Main Solar Kavacha breastplate & layered abdomen plates
              { origin: [-4.5, 13.0, -2.5], size: [9.0, 11.2, 5.0], uv: UV_PLATE },
              { origin: [-4.2, 13.6, -2.9], size: [8.4, 3.8, 0.7], uv: UV_GOLD },
              { origin: [-4.3, 17.8, -2.9], size: [8.6, 5.6, 0.7], uv: UV_GOLD },
              // Integrated blazing solar-disc centerpiece (recessed flush on chest, not a floating cube)
              { origin: [-2.6, 17.4, -3.35], size: [5.2, 5.2, 0.9], uv: UV_SUN },
              // Back solar crest mount supporting cape & halo
              { origin: [-3.4, 19.6, 2.3], size: [6.8, 4.2, 0.8], uv: UV_GOLD },
            ],
          },
          {
            name: 'cape',
            parent: 'body',
            pivot: [0, 23.6, 2.7],
            cubes: [
              // Deep crimson solar cape (controlled knee-calf length so it never clips the ground!)
              { origin: [-5.4, 6.2, 2.75], size: [10.8, 17.4, 0.65], rotation: [6, 0, 0], uv: UV_CAPE },
              // Fine golden lower hem trim
              { origin: [-5.4, 5.6, 2.7], size: [10.8, 1.1, 0.75], rotation: [6, 0, 0], uv: UV_GOLD },
            ],
          },
          {
            name: 'solar_halo',
            parent: 'body',
            pivot: [0, 26.8, 3.7],
            cubes: [
              // Subtle celestial golden solar aura disc behind wearer's shoulders
              { origin: [-6.8, 20.0, 3.65], size: [13.6, 13.6, 0.6], uv: UV_SUN },
            ],
          },
          {
            name: 'rightArm',
            parent: 'body',
            pivot: [-5, 22, 0],
            cubes: [
              // Balanced layered golden shoulder pauldron (clear separation from chest!)
              { origin: [-8.9, 20.4, -2.9], size: [4.8, 4.2, 5.8], pivot: [-5.4, 22.4, 0], rotation: [0, 0, 14], uv: UV_GOLD },
              { origin: [-9.9, 23.4, -2.2], size: [3.2, 1.8, 4.4], pivot: [-7.2, 24.0, 0], rotation: [0, 0, 24], uv: UV_SUN },
              // Upper arm dark-bronze backing sleeve + ornate Radiant Bracer forearm cuff
              { origin: [-8.5, 16.0, -2.3], size: [4.2, 5.0, 4.6], uv: UV_PLATE },
              { origin: [-8.75, 12.1, -2.55], size: [4.7, 4.0, 5.1], uv: UV_GOLD },
              { origin: [-8.9, 13.3, -2.7], size: [5.0, 1.4, 5.4], uv: UV_SUN },
            ],
          },
          {
            name: 'leftArm',
            parent: 'body',
            pivot: [5, 22, 0],
            cubes: [
              { origin: [4.1, 20.4, -2.9], size: [4.8, 4.2, 5.8], pivot: [5.4, 22.4, 0], rotation: [0, 0, -14], uv: UV_GOLD },
              { origin: [6.7, 23.4, -2.2], size: [3.2, 1.8, 4.4], pivot: [7.2, 24.0, 0], rotation: [0, 0, -24], uv: UV_SUN },
              { origin: [4.3, 16.0, -2.3], size: [4.2, 5.0, 4.6], uv: UV_PLATE },
              { origin: [4.05, 12.1, -2.55], size: [4.7, 4.0, 5.1], uv: UV_GOLD },
              { origin: [3.9, 13.3, -2.7], size: [5.0, 1.4, 5.4], uv: UV_SUN },
            ],
          },
          {
            name: 'rightLeg',
            parent: 'root',
            pivot: [-1.9, 12, 0],
            cubes: [
              // Thigh guard & layered crimson-gold tasset plate
              { origin: [-4.2, 6.2, -2.35], size: [4.2, 5.9, 4.7], uv: UV_PLATE },
              { origin: [-4.6, 6.8, -2.95], size: [4.3, 5.4, 0.75], rotation: [-4, 0, 0], uv: UV_CAPE },
              // Distinct knee cap, Sunstep shin guard & grounded ankle/boot
              { origin: [-4.45, 5.0, -2.65], size: [4.7, 1.9, 5.3], uv: UV_GOLD },
              { origin: [-4.3, 2.2, -2.45], size: [4.4, 3.0, 4.9], uv: UV_PLATE },
              { origin: [-4.5, 0.0, -2.85], size: [4.8, 2.4, 5.5], uv: UV_GOLD },
            ],
          },
          {
            name: 'leftLeg',
            parent: 'root',
            pivot: [1.9, 12, 0],
            cubes: [
              { origin: [0.0, 6.2, -2.35], size: [4.2, 5.9, 4.7], uv: UV_PLATE },
              { origin: [0.3, 6.8, -2.95], size: [4.3, 5.4, 0.75], rotation: [-4, 0, 0], uv: UV_CAPE },
              { origin: [-0.25, 5.0, -2.65], size: [4.7, 1.9, 5.3], uv: UV_GOLD },
              { origin: [-0.1, 2.2, -2.45], size: [4.4, 3.0, 4.9], uv: UV_PLATE },
              { origin: [-0.3, 0.0, -2.85], size: [4.8, 2.4, 5.5], uv: UV_GOLD },
            ],
          },
          {
            name: 'head',
            parent: 'body',
            pivot: [0, 24, 0],
            cubes: [
              // Open-front regal Suryaputra Crown (keeps real player face, eyes & skin clearly visible!)
              // Front brow band + left/right/back crown walls
              { origin: [-4.6, 29.6, -4.75], size: [9.2, 2.8, 1.1], uv: UV_GOLD },
              { origin: [-4.75, 29.6, -4.1], size: [1.1, 2.8, 8.7], uv: UV_GOLD },
              { origin: [3.65, 29.6, -4.1], size: [1.1, 2.8, 8.7], uv: UV_GOLD },
              { origin: [-4.6, 28.4, 3.65], size: [9.2, 4.0, 1.1], uv: UV_GOLD },
              // Layered solar crown peaks (left, center spire + ruby jewel, right)
              { origin: [-3.9, 32.3, -4.75], size: [2.2, 2.2, 1.0], uv: UV_GOLD },
              { origin: [1.7, 32.3, -4.75], size: [2.2, 2.2, 1.0], uv: UV_GOLD },
              { origin: [-1.7, 32.3, -4.85], size: [3.4, 4.1, 1.2], uv: UV_GOLD },
              { origin: [-0.9, 30.8, -5.1], size: [1.8, 2.8, 0.65], uv: UV_CAPE },
              // Swept golden Kundala side ornaments (cheek/ear protection without hiding face!)
              { origin: [-5.6, 25.8, -1.6], size: [1.1, 4.4, 3.2], pivot: [-4.6, 29.4, 0], rotation: [0, 0, 12], uv: UV_SUN },
              { origin: [4.5, 25.8, -1.6], size: [1.1, 4.4, 3.2], pivot: [4.6, 29.4, 0], rotation: [0, 0, -12], uv: UV_SUN },
              // Subtle rear dark-crimson crown trim band
              { origin: [-4.2, 27.6, 3.9], size: [8.4, 1.2, 0.7], uv: UV_CAPE },
            ],
          },
        ],
      },
    ],
  };
}

/**
 * Generates an official Minecraft Bedrock 1.10.0 wearable attachable JSON so each
 * Suryaputra Armour piece renders directly on the REAL player's own Minecraft skin
 * across singleplayer and multiplayer (never spawning a fake NPC or replacing skin!).
 */
export function buildSuryaputraAttachableJson(piece: SuryaputraPieceSpec): object {
  const showHead = piece.slot === 'crown';
  const showChest = piece.slot === 'kavacha';
  const showLegs = piece.slot === 'bracers';
  const showFeet = piece.slot === 'greaves';

  return {
    format_version: '1.10.0',
    'minecraft:attachable': {
      description: {
        identifier: piece.id,
        materials: {
          default: 'armor',
          enchanted: 'armor_enchanted',
        },
        textures: {
          default: 'textures/models/armor/suryaputra_armour',
          enchanted: 'textures/misc/enchanted_item_glint',
        },
        geometry: {
          default: 'geometry.bs_suryaputra_armour',
        },
        animations: {
          idle: 'animation.suryaputra_armour.idle',
        },
        scripts: {
          parent_setup: [
            `variable.helmet_layer_visible = ${showHead ? '0.0' : '1.0'};`,
            `variable.chest_layer_visible = ${showChest ? '0.0' : '1.0'};`,
            `variable.leg_layer_visible = ${showLegs ? '0.0' : '1.0'};`,
            `variable.boot_layer_visible = ${showFeet ? '0.0' : '1.0'};`,
          ].join(' '),
          animate: ['idle'],
        },
        render_controllers: [`controller.render.suryaputra_${piece.slot}`],
      },
    },
  };
}

export function buildSuryaputraRenderControllersJson(): object {
  return {
    format_version: '1.8.0',
    render_controllers: {
      'controller.render.suryaputra_crown': {
        geometry: 'Geometry.default',
        materials: [{ '*': 'variable.is_enchanted ? Material.enchanted : Material.default' }],
        textures: ['Texture.default'],
        part_visibility: [{ '*': false }, { head: true }],
      },
      'controller.render.suryaputra_kavacha': {
        geometry: 'Geometry.default',
        materials: [{ '*': 'variable.is_enchanted ? Material.enchanted : Material.default' }],
        textures: ['Texture.default'],
        part_visibility: [{ '*': false }, { body: true }, { waist: true }, { cape: true }, { solar_halo: true }],
      },
      'controller.render.suryaputra_bracers': {
        geometry: 'Geometry.default',
        materials: [{ '*': 'variable.is_enchanted ? Material.enchanted : Material.default' }],
        textures: ['Texture.default'],
        part_visibility: [{ '*': false }, { leftArm: true }, { rightArm: true }],
      },
      'controller.render.suryaputra_greaves': {
        geometry: 'Geometry.default',
        materials: [{ '*': 'variable.is_enchanted ? Material.enchanted : Material.default' }],
        textures: ['Texture.default'],
        part_visibility: [{ '*': false }, { leftLeg: true }, { rightLeg: true }],
      },
    },
  };
}

export function buildSuryaputraArmourAnimationsJson(): object {
  return {
    format_version: '1.8.0',
    animations: {
      'animation.suryaputra_armour.idle': {
        loop: true,
        bones: {
          // Restrained secondary motion ONLY on solar halo & cape — core armour plates follow player bones verbatim!
          solar_halo: { rotation: [0, 0, 'query.anim_time * 22'] },
          cape: { rotation: ['math.sin(query.anim_time * 75) * 3.5', 0, 0] },
        },
      },
      'animation.suryaputra_armour.rath_chakra': {
        animation_length: 1.2,
        bones: {
          solar_halo: {
            scale: { '0.0': 1.0, '0.45': 1.32, '1.2': 1.0 },
            rotation: { '0.0': [0, 0, 0], '1.2': [0, 0, 360] },
          },
          cape: { rotation: { '0.0': [0, 0, 0], '0.45': [12, 0, 0], '1.2': [0, 0, 0] } },
          rightArm: { rotation: { '0.0': [0, 0, 0], '0.35': [-72, 0, 18], '1.2': [0, 0, 0] } },
          leftArm: { rotation: { '0.0': [0, 0, 0], '0.35': [-72, 0, -18], '1.2': [0, 0, 0] } },
        },
      },
    },
  };
}

export function buildSuryaputraItemJson(piece: SuryaputraPieceSpec): object {
  return {
    format_version: '1.20.80',
    'minecraft:item': {
      description: {
        identifier: piece.id,
        menu_category: {
          category: 'equipment',
          group:
            piece.slot === 'crown'
              ? 'itemGroup.name.helmet'
              : piece.slot === 'kavacha'
                ? 'itemGroup.name.chestplate'
                : piece.slot === 'bracers'
                  ? 'itemGroup.name.leggings'
                  : 'itemGroup.name.boots',
        },
      },
      components: {
        'minecraft:icon': {
          textures: { default: piece.iconKey },
        },
        'minecraft:display_name': {
          value: piece.displayName,
        },
        'minecraft:max_stack_size': 1,
        'minecraft:durability': {
          max_durability: piece.durability,
        },
        'minecraft:wearable': {
          slot: piece.minecraftSlot,
          protection: piece.protection,
        },
        'minecraft:enchantable': {
          value: 25,
          slot:
            piece.slot === 'crown'
              ? 'armor_head'
              : piece.slot === 'kavacha'
                ? 'armor_torso'
                : piece.slot === 'bracers'
                  ? 'armor_legs'
                  : 'armor_feet',
        },
        'minecraft:glint': true,
        'minecraft:repairable': {
          repair_items: [
            {
              items: ['minecraft:gold_ingot', 'minecraft:netherite_ingot'],
              repair_amount: 'query.max_durability * 0.3',
            },
          ],
        },
      },
    },
  };
}

export function buildVishnuBehaviorEntityJson(baseHp = VISHNU_BASE_HP): object {
  return {
    format_version: '1.20.80',
    'minecraft:entity': {
      description: {
        identifier: VISHNU_ENTITY_ID,
        is_spawnable: true,
        is_summonable: true,
        is_experimental: false,
        properties: {
          'bs:phase': { type: 'int', range: [1, 3], default: 1, client_sync: true },
          'bs:action_state': { type: 'int', range: [0, 7], default: 0, client_sync: true },
          'bs:attack_anim': { type: 'int', range: [0, 4], default: 0, client_sync: true },
          'bs:vishvarupa': { type: 'bool', default: false, client_sync: true },
          'bs:blessing': { type: 'bool', default: false, client_sync: true },
        },
      },
      component_groups: {
        'bs:combat_active': {
          'minecraft:behavior.nearest_attackable_target': {
            priority: 2,
            must_see: false,
            entity_types: [
              { filters: { test: 'is_family', subject: 'other', value: 'player' }, max_dist: 48 },
            ],
          },
          'minecraft:behavior.melee_attack': {
            priority: 3,
            speed_multiplier: 1.0,
            track_target: true,
          },
          'minecraft:movement': { value: 0.23 },
          'minecraft:attack': { damage: VISHNU_BASE_DMG },
        },
        'bs:blessing_peaceful': {
          'minecraft:movement': { value: 0.1 },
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
          family: ['vishnu', 'vaishnava', 'guardian', 'boss', 'mythic', 'mob'],
        },
        'minecraft:health': { value: baseHp, max: baseHp },
        'minecraft:boss': {
          name: '§6§lLord Vishnu §7— The Eternal Preserver',
          should_darken_sky: false,
          hud_range: 52,
        },
        'minecraft:collision_box': { width: 2.0, height: 4.8 },
        'minecraft:knockback_resistance': { value: 0.96 },
        'minecraft:fire_immune': {},
        'minecraft:physics': { has_gravity: true, has_collision: true },
        'minecraft:navigation.walk': { can_path_over_water: true, avoid_damage_blocks: false },
        'minecraft:movement.basic': {},
        'minecraft:behavior.look_at_player': { priority: 6, look_distance: 42 },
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
        'bs:enter_blessing': {
          set_property: {
            'bs:blessing': true,
            'bs:vishvarupa': false,
            'bs:action_state': 6,
            'bs:attack_anim': 0,
          },
          remove: { component_groups: ['bs:combat_active'] },
          add: { component_groups: ['bs:blessing_peaceful'] },
        },
      },
    },
  };
}

export function buildVishnuClientEntityJson(): object {
  return {
    format_version: '1.10.0',
    'minecraft:client_entity': {
      description: {
        identifier: VISHNU_ENTITY_ID,
        materials: { default: 'entity_alphatest' },
        textures: { default: 'textures/entity/vishnu_guardian' },
        geometry: { default: 'geometry.bs_vishnu_guardian' },
        animations: {
          idle: 'animation.vishnu.idle',
          greeting: 'animation.vishnu.greeting',
          chakra_stance: 'animation.vishnu.chakra_stance',
          attack: 'animation.vishnu.attack',
          tide: 'animation.vishnu.tide',
          constellation: 'animation.vishnu.constellation',
          stagger: 'animation.vishnu.stagger',
          vishvarupa: 'animation.vishnu.vishvarupa',
          blessing: 'animation.vishnu.blessing',
          depart: 'animation.vishnu.depart',
          vishnu_ctrl: 'controller.animation.vishnu.main',
        },
        scripts: { animate: ['vishnu_ctrl'] },
        render_controllers: ['controller.render.vishnu'],
        spawn_egg: {
          base_color: '#1E3A8A',
          overlay_color: '#FBBF24',
        },
      },
    },
  };
}

export function buildVishnuRenderControllerJson(): object {
  return {
    format_version: '1.8.0',
    render_controllers: {
      'controller.render.vishnu': {
        geometry: 'Geometry.default',
        materials: [{ '*': 'Material.default' }],
        textures: ['Texture.default'],
      },
    },
  };
}

export function buildVishnuAnimationsJson(): object {
  return {
    format_version: '1.8.0',
    animations: {
      'animation.vishnu.idle': {
        loop: true,
        bones: {
          torso: { rotation: ['math.sin(query.anim_time * 48) * 1.4', 0, 0] },
          head: { rotation: ['math.sin(query.anim_time * 48 - 25) * 0.8', 'math.sin(query.anim_time * 24) * 1.2', 0] },
          crown: { rotation: ['math.sin(query.anim_time * 48 - 40) * 0.5', 0, 0] },
          mandala_halo: { rotation: [0, 0, 'query.anim_time * 18'] },
          arm_upper_right: { rotation: ['math.sin(query.anim_time * 48 - 10) * 1.2', 0, 0] },
          forearm_upper_right: { rotation: ['math.sin(query.anim_time * 48) * 2.0', 0, 0] },
          hand_upper_right: { rotation: ['math.sin(query.anim_time * 48 + 20) * 1.4', 0, 0] },
          arm_upper_left: { rotation: ['math.cos(query.anim_time * 48 - 10) * 1.0', 0, 0] },
          forearm_upper_left: { rotation: ['math.cos(query.anim_time * 48) * 1.8', 0, 0] },
          hand_upper_left: { rotation: ['math.cos(query.anim_time * 48 + 20) * 1.2', 0, 0] },
          panchajanya_conch: { rotation: [0, 0, 'math.sin(query.anim_time * 44) * 1.6'] },
          forearm_lower_right: { rotation: ['math.sin(query.anim_time * 48 - 20) * 1.8', 0, 0] },
          hand_lower_right: { rotation: ['math.sin(query.anim_time * 48 - 40) * 1.5', 0, 0] },
          forearm_lower_left: { rotation: ['math.cos(query.anim_time * 48) * 1.2', 0, 0] },
          sudarshana_chakra: { rotation: [0, 'query.anim_time * 280', 0] },
          pink_lotus: { rotation: [0, 0, 'math.sin(query.anim_time * 52) * 3.0'] },
          kaumodaki_mace: { rotation: [0, 0, 'math.cos(query.anim_time * 48) * 1.5'] },
        },
      },
      'animation.vishnu.greeting': {
        animation_length: 1.8,
        bones: {
          torso: { rotation: { '0.0': [0, 0, 0], '0.6': [4, 0, 0], '1.3': [2, 0, 0], '1.8': [0, 0, 0] } },
          head: { rotation: { '0.0': [0, 0, 0], '0.6': [8, 0, 0], '1.3': [4, 0, 0], '1.8': [0, 0, 0] } },
          arm_lower_right: { rotation: { '0.0': [0, 0, 0], '0.6': [-26, -8, 10], '1.3': [-16, -4, 6], '1.8': [0, 0, 0] } },
          forearm_lower_right: { rotation: { '0.0': [0, 0, 0], '0.6': [-14, -6, 4], '1.8': [0, 0, 0] } },
          hand_lower_right: { rotation: { '0.0': [0, 0, 0], '0.6': [-6, 0, 4], '1.8': [0, 0, 0] } },
          pink_lotus: { rotation: { '0.0': [0, 0, 0], '0.6': [0, 0, -6], '1.8': [0, 0, 0] } },
          arm_lower_left: { rotation: { '0.0': [0, 0, 0], '0.6': [4, 0, -4], '1.8': [0, 0, 0] } },
          arm_upper_left: { rotation: { '0.0': [0, 0, 0], '0.6': [-6, 0, -4], '1.8': [0, 0, 0] } },
          sudarshana_chakra: { rotation: [0, 'query.anim_time * 260', 0] },
          mandala_halo: { rotation: [0, 0, 'query.anim_time * 20'] },
        },
      },
      'animation.vishnu.chakra_stance': {
        loop: true,
        bones: {
          torso: { rotation: [0, 'math.sin(query.anim_time * 40) * 2.5', 0] },
          head: { rotation: [0, 'math.sin(query.anim_time * 40 - 20) * -1.4', 0] },
          arm_upper_right: { rotation: [-14, 0, '8 + math.sin(query.anim_time * 80) * 2.5'] },
          forearm_upper_right: { rotation: [-8, 0, 0] },
          hand_upper_right: { rotation: ['math.sin(query.anim_time * 80) * 2.0', 0, 0] },
          arm_upper_left: { rotation: [-10, 0, '-6 + math.cos(query.anim_time * 70) * 1.6'] },
          forearm_upper_left: { rotation: [-6, 0, 0] },
          arm_lower_right: { rotation: [-6, 0, 4] },
          arm_lower_left: { rotation: [6, 0, -4] },
          leg_left: { rotation: [-3, 0, 0] },
          shin_left: { rotation: [4, 0, 0] },
          leg_right: { rotation: [3, 0, 0] },
          shin_right: { rotation: [-2, 0, 0] },
          sudarshana_chakra: { rotation: [0, 'query.anim_time * 420', 0], scale: 1.16 },
          panchajanya_conch: { rotation: [0, 0, 'math.sin(query.anim_time * 60) * 2.0'] },
          mandala_halo: { rotation: [0, 0, 'query.anim_time * 38'] },
        },
      },
      'animation.vishnu.attack': {
        animation_length: 1.0,
        bones: {
          torso: { rotation: { '0.0': [0, 0, 0], '0.3': [-8, -12, 0], '0.55': [10, 14, 0], '0.78': [4, 5, 0], '1.0': [0, 0, 0] } },
          head: { rotation: { '0.0': [0, 0, 0], '0.3': [4, 8, 0], '0.55': [-4, -8, 0], '1.0': [0, 0, 0] } },
          arm_upper_right: { rotation: { '0.0': [0, 0, 0], '0.3': [-34, 0, 16], '0.55': [8, 0, -4], '1.0': [0, 0, 0] } },
          forearm_upper_right: { rotation: { '0.0': [0, 0, 0], '0.3': [-16, 0, 6], '0.55': [6, 0, 0], '1.0': [0, 0, 0] } },
          hand_upper_right: { rotation: { '0.0': [0, 0, 0], '0.3': [-8, 0, 0], '0.55': [10, 0, 0], '1.0': [0, 0, 0] } },
          arm_upper_left: { rotation: { '0.0': [0, 0, 0], '0.3': [-10, 0, -10], '0.55': [8, 0, -4], '1.0': [0, 0, 0] } },
          arm_lower_right: { rotation: { '0.0': [0, 0, 0], '0.3': [-8, 0, 6], '0.55': [6, 0, 2], '1.0': [0, 0, 0] } },
          arm_lower_left: { rotation: { '0.0': [0, 0, 0], '0.3': [-24, 0, -8], '0.55': [16, 0, 4], '1.0': [0, 0, 0] } },
          forearm_lower_left: { rotation: { '0.0': [0, 0, 0], '0.3': [-18, 0, 0], '0.55': [10, 0, 0], '1.0': [0, 0, 0] } },
          kaumodaki_mace: { rotation: { '0.0': [0, 0, 0], '0.3': [-12, 0, -4], '0.55': [14, 0, 4], '1.0': [0, 0, 0] } },
          leg_left: { rotation: { '0.0': [0, 0, 0], '0.3': [4, 0, 0], '0.55': [-5, 0, 0], '1.0': [0, 0, 0] } },
          leg_right: { rotation: { '0.0': [0, 0, 0], '0.3': [-6, 0, 0], '0.55': [8, 0, 0], '1.0': [0, 0, 0] } },
          shin_right: { rotation: { '0.0': [0, 0, 0], '0.3': [8, 0, 0], '0.55': [-6, 0, 0], '1.0': [0, 0, 0] } },
          sudarshana_chakra: { rotation: [0, 'query.anim_time * 520', 0] },
          mandala_halo: { rotation: [0, 0, 'query.anim_time * 48'] },
        },
      },
      'animation.vishnu.tide': {
        loop: true,
        bones: {
          torso: { rotation: ['math.sin(query.anim_time * 65) * 2.0', 0, 'math.sin(query.anim_time * 32) * 1.4'] },
          head: { rotation: ['math.sin(query.anim_time * 65 - 25) * 1.2', 0, 0] },
          arm_upper_left: { rotation: ['-16 + math.sin(query.anim_time * 130) * 12', 0, -10] },
          forearm_upper_left: { rotation: [-10, 0, 0] },
          arm_upper_right: { rotation: ['-16 - math.sin(query.anim_time * 130) * 12', 0, 10] },
          forearm_upper_right: { rotation: [-10, 0, 0] },
          arm_lower_right: { rotation: ['math.cos(query.anim_time * 100) * 4.5', 0, 4] },
          arm_lower_left: { rotation: ['math.sin(query.anim_time * 100) * 4.5', 0, -4] },
          pink_lotus: { rotation: [0, 0, 'math.sin(query.anim_time * 100) * 4.0'] },
          panchajanya_conch: { rotation: [0, 0, 'math.cos(query.anim_time * 95) * 3.0'] },
          mandala_halo: { rotation: [0, 0, 'query.anim_time * 42'] },
          sudarshana_chakra: { rotation: [0, 'query.anim_time * 360', 0] },
        },
      },
      'animation.vishnu.constellation': {
        animation_length: 1.6,
        bones: {
          torso: { rotation: { '0.0': [0, 0, 0], '0.5': [-4, 0, 0], '1.1': [-3, 0, 0], '1.6': [0, 0, 0] } },
          head: { rotation: { '0.0': [0, 0, 0], '0.5': [-6, 0, 0], '1.6': [0, 0, 0] } },
          arm_upper_right: { rotation: { '0.0': [0, 0, 0], '0.5': [-52, 0, 18], '1.6': [0, 0, 0] } },
          forearm_upper_right: { rotation: { '0.0': [0, 0, 0], '0.5': [-14, 0, 4], '1.6': [0, 0, 0] } },
          arm_upper_left: { rotation: { '0.0': [0, 0, 0], '0.5': [-52, 0, -18], '1.6': [0, 0, 0] } },
          forearm_upper_left: { rotation: { '0.0': [0, 0, 0], '0.5': [-14, 0, -4], '1.6': [0, 0, 0] } },
          arm_lower_right: { rotation: { '0.0': [0, 0, 0], '0.55': [-18, 0, 10], '1.6': [0, 0, 0] } },
          arm_lower_left: { rotation: { '0.0': [0, 0, 0], '0.55': [-18, 0, -10], '1.6': [0, 0, 0] } },
          mandala_halo: { scale: { '0.0': 1.0, '0.8': 1.22, '1.6': 1.0 }, rotation: [0, 0, 'query.anim_time * 42'] },
          sudarshana_chakra: { rotation: [0, 'query.anim_time * 460', 0] },
        },
      },
      'animation.vishnu.stagger': {
        animation_length: 1.2,
        bones: {
          torso: { rotation: { '0.0': [0, 0, 0], '0.35': [-8, 0, 0], '0.75': [-4, 0, 0], '1.2': [0, 0, 0] } },
          head: { rotation: { '0.0': [0, 0, 0], '0.4': [8, 0, 0], '1.2': [0, 0, 0] } },
          arm_upper_right: { rotation: { '0.0': [0, 0, 0], '0.35': [10, 0, 8], '1.2': [0, 0, 0] } },
          arm_upper_left: { rotation: { '0.0': [0, 0, 0], '0.35': [10, 0, -8], '1.2': [0, 0, 0] } },
          arm_lower_left: { rotation: { '0.0': [0, 0, 0], '0.35': [12, 0, -6], '1.2': [0, 0, 0] } },
          leg_left: { rotation: { '0.0': [0, 0, 0], '0.35': [-4, 0, 0], '1.2': [0, 0, 0] } },
          shin_left: { rotation: { '0.0': [0, 0, 0], '0.35': [6, 0, 0], '1.2': [0, 0, 0] } },
          sudarshana_chakra: { rotation: [0, 'query.anim_time * 220', 0] },
        },
      },
      'animation.vishnu.vishvarupa': {
        animation_length: 2.6,
        bones: {
          // Keep original Vishnu anatomy completely intact — zero torso lift distortion!
          torso: { rotation: { '0.0': [0, 0, 0], '1.0': [-3, 0, 0], '2.6': [0, 0, 0] } },
          head: { rotation: { '0.0': [0, 0, 0], '1.0': [-5, 0, 0], '2.6': [0, 0, 0] } },
          crown: { rotation: { '0.0': [0, 0, 0], '1.0': [-2, 0, 0], '2.6': [0, 0, 0] } },
          arm_upper_right: { rotation: { '0.0': [0, 0, 0], '1.0': [-62, 0, 22], '2.6': [-18, 0, 8] } },
          forearm_upper_right: { rotation: { '0.0': [0, 0, 0], '1.0': [-16, 0, 4], '2.6': [0, 0, 0] } },
          arm_upper_left: { rotation: { '0.0': [0, 0, 0], '1.0': [-62, 0, -22], '2.6': [-18, 0, -8] } },
          forearm_upper_left: { rotation: { '0.0': [0, 0, 0], '1.0': [-16, 0, -4], '2.6': [0, 0, 0] } },
          arm_lower_right: { rotation: { '0.0': [0, 0, 0], '1.0': [-24, 0, 14], '2.6': [0, 0, 4] } },
          forearm_lower_right: { rotation: { '0.0': [0, 0, 0], '1.0': [-8, 0, 4], '2.6': [0, 0, 0] } },
          arm_lower_left: { rotation: { '0.0': [0, 0, 0], '1.0': [-24, 0, -14], '2.6': [0, 0, -4] } },
          forearm_lower_left: { rotation: { '0.0': [0, 0, 0], '1.0': [-8, 0, -4], '2.6': [0, 0, 0] } },
          mandala_halo: { scale: { '0.0': 1.0, '1.2': 1.26, '2.6': 1.12 }, rotation: [0, 0, 'query.anim_time * 52'] },
          sudarshana_chakra: { scale: { '0.0': 1.0, '1.2': 1.2, '2.6': 1.06 }, rotation: [0, 'query.anim_time * 520', 0] },
        },
      },
      'animation.vishnu.blessing': {
        loop: 'hold_on_last_frame',
        animation_length: 2.0,
        bones: {
          torso: { rotation: { '0.0': [0, 0, 0], '1.2': [3, 0, 0], '2.0': [2, 0, 0] } },
          arm_lower_right: { rotation: { '0.0': [0, 0, 0], '1.2': [-28, -10, 12], '2.0': [-26, -8, 10] } },
          forearm_lower_right: { rotation: { '0.0': [0, 0, 0], '1.2': [-14, -4, 4], '2.0': [-12, -4, 4] } },
          hand_lower_right: { rotation: { '0.0': [0, 0, 0], '1.2': [-6, 0, 4], '2.0': [-5, 0, 3] } },
          pink_lotus: { rotation: { '0.0': [0, 0, 0], '1.2': [0, 0, -6], '2.0': [0, 0, -4] } },
          arm_lower_left: { rotation: { '0.0': [0, 0, 0], '1.4': [10, 0, -4], '2.0': [12, 0, -4] } },
          kaumodaki_mace: { rotation: { '0.0': [0, 0, 0], '1.4': [12, 0, -8], '2.0': [14, 0, -10] } },
          head: { rotation: { '0.0': [0, 0, 0], '1.2': [6, 0, 0], '2.0': [5, 0, 0] } },
          mandala_halo: { scale: 1.15, rotation: [0, 0, 'query.anim_time * 18'] },
          sudarshana_chakra: { rotation: [0, 'query.anim_time * 220', 0] },
        },
      },
      'animation.vishnu.depart': {
        loop: true,
        bones: {
          torso: { rotation: ['math.sin(query.anim_time * 36) * 1.2', 0, 0] },
          head: { rotation: ['math.sin(query.anim_time * 36 - 20) * 0.8', 0, 0] },
          arm_lower_right: { rotation: ['math.sin(query.anim_time * 36) * 1.4', 0, 4] },
          arm_lower_left: { rotation: ['math.cos(query.anim_time * 36) * 1.2', 0, -4] },
          pink_lotus: { rotation: [0, 0, 'math.sin(query.anim_time * 40) * 2.4'] },
          mandala_halo: { scale: '1.12 + math.sin(query.anim_time * 40) * 0.04', rotation: [0, 0, 'query.anim_time * 16'] },
          sudarshana_chakra: { rotation: [0, 'query.anim_time * 180', 0] },
        },
      },
    },
  };
}

export function buildVishnuAnimationControllerJson(): object {
  return {
    format_version: '1.10.0',
    animation_controllers: {
      'controller.animation.vishnu.main': {
        initial_state: 'idle',
        states: {
          idle: {
            animations: ['idle'],
            transitions: [
              { blessing: "query.property('bs:blessing') == true" },
              { vishvarupa: "query.property('bs:vishvarupa') == true || query.property('bs:action_state') == 5" },
              { stagger: "query.property('bs:attack_anim') == 3" },
              { attack: "query.property('bs:attack_anim') == 1" },
              { constellation: "query.property('bs:attack_anim') == 2" },
              { greeting: "query.property('bs:action_state') == 1" },
              { tide: "query.property('bs:action_state') == 3" },
              { chakra_stance: "query.property('bs:action_state') == 2" },
            ],
          },
          greeting: {
            animations: ['greeting'],
            transitions: [
              { blessing: "query.property('bs:blessing') == true" },
              { idle: "query.all_animations_finished && query.property('bs:action_state') != 1" },
            ],
          },
          chakra_stance: {
            animations: ['chakra_stance'],
            transitions: [
              { blessing: "query.property('bs:blessing') == true" },
              { vishvarupa: "query.property('bs:action_state') == 5" },
              { attack: "query.property('bs:attack_anim') == 1" },
              { constellation: "query.property('bs:attack_anim') == 2" },
              { idle: "query.property('bs:action_state') == 0" },
            ],
          },
          attack: {
            animations: ['attack'],
            transitions: [
              { blessing: "query.property('bs:blessing') == true" },
              { idle: 'query.all_animations_finished' },
            ],
          },
          tide: {
            animations: ['tide'],
            transitions: [
              { blessing: "query.property('bs:blessing') == true" },
              { vishvarupa: "query.property('bs:action_state') == 5" },
              { idle: "query.property('bs:action_state') == 0" },
            ],
          },
          constellation: {
            animations: ['constellation'],
            transitions: [
              { blessing: "query.property('bs:blessing') == true" },
              { idle: 'query.all_animations_finished' },
            ],
          },
          stagger: {
            animations: ['stagger'],
            transitions: [
              { blessing: "query.property('bs:blessing') == true" },
              { idle: 'query.all_animations_finished' },
            ],
          },
          vishvarupa: {
            animations: ['vishvarupa'],
            transitions: [
              { blessing: "query.property('bs:blessing') == true" },
              { idle: "query.all_animations_finished && query.property('bs:action_state') != 5" },
            ],
          },
          blessing: {
            animations: ['blessing'],
            transitions: [{ depart: 'query.all_animations_finished' }],
          },
          depart: { animations: ['depart'] },
        },
      },
    },
  };
}

export function buildVishnuSoundDefinitionsJson(): object {
  return {
    format_version: '1.14.0',
    sound_definitions: {
      [VISHNU_VOICE_LONG_EVENT]: {
        category: 'voice',
        max_distance: 64,
        sounds: [
          {
            name: 'sounds/bs_vishnu/parth_long',
            stream: true,
            volume: 1.0,
          },
        ],
      },
      [VISHNU_VOICE_SHORT_EVENT]: {
        category: 'voice',
        max_distance: 64,
        sounds: [
          {
            name: 'sounds/bs_vishnu/parth_short',
            stream: false,
            volume: 1.0,
          },
        ],
      },
    },
  };
}
