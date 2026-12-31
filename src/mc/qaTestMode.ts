/**
 * Hexavora In-Game QA & Device Validation Mode (Optional, Developer-Only)
 *
 * Strictly separate from normal dungeon progression, player saves, and live boss encounters.
 * - Zero duplicate boss entities (reuses existing entity IDs tagged `bs_qa_preview`).
 * - Zero repeating timers (strictly event-driven on `scriptevent bs_qa:*`).
 * - Zero duplicate event listeners (routed through the single existing scriptEventReceive handler).
 * - Disabled by default during ordinary gameplay; gated behind developer tag `bs_qa_dev`.
 * - Never falsely reports visual, rendering, lighting, or multiplayer tests as PASS.
 */

import type JSZip from 'jszip';
import { encodeMcStructure, BEDROCK_BLOCK_VERSION } from './nbt';
import type { VoxelGrid } from './voxelizer';
import { KALIYA_ENTITY_ID } from './kaliyaNaag';
import { RAKTABIJA_ENTITY_ID } from './raktabija';
import { MAHADEV_ENTITY_ID, MAHAVIRA_SWORD_ID } from './mahadev';
import { SURYAPUTRA_ARMOUR_IDS, VISHNU_ENTITY_ID } from './vishnu';

export const QA_ARENA_STRUCTURE_ID = 'bs_qa:test_arena';
export const QA_DEV_TAG = 'bs_qa_dev';
export const QA_PREVIEW_TAG = 'bs_qa_preview';
export const QA_REPORT_PROP = 'bs_qa_report';

export type QaStatus = 'PASS' | 'FAIL' | 'MANUAL CHECK REQUIRED' | 'NOT TESTED';

export const QA_STATUS_VALUES: readonly QaStatus[] = [
  'PASS',
  'FAIL',
  'MANUAL CHECK REQUIRED',
  'NOT TESTED',
];

export type QaZoneId =
  | 'armour'
  | 'movement'
  | 'boss'
  | 'lighting'
  | 'multiplayer'
  | 'ability';

export interface QaZoneSpec {
  id: QaZoneId;
  label: string;
  /** Offset relative to the structure origin (x, y, z) inside the 48x14x48 QA arena. */
  localOffset: [number, number, number];
  purpose: string;
  functionName: string;
}

export const QA_ARENA_SIZE: [number, number, number] = [48, 14, 48];

export const QA_ARENA_ZONES: readonly QaZoneSpec[] = [
  {
    id: 'armour',
    label: 'Armour Display Area',
    localOffset: [8, 2, 8],
    purpose: 'Inspect Suryaputra Crown, Solar Kavacha, Radiant Bracers, Sunstep Greaves & cape individually and as a full set.',
    functionName: 'bs_qa/tp_armour',
  },
  {
    id: 'movement',
    label: 'Player Movement Test Area',
    localOffset: [38, 2, 8],
    purpose: 'Walk, sprint, jump, fall/land, crouch arch, swim pool, ladder climb tower, and flat riding lane.',
    functionName: 'bs_qa/tp_movement',
  },
  {
    id: 'boss',
    label: 'Boss Animation Test Area',
    localOffset: [24, 2, 18],
    purpose: 'Preview Kaliya Naag, Raktabija, Mahadev, and Vishnu animations using frozen bs_qa_preview instances.',
    functionName: 'bs_qa/tp_boss',
  },
  {
    id: 'lighting',
    label: 'Lighting Test Area',
    localOffset: [8, 2, 38],
    purpose: 'Warm glowstone/lantern alcove, cool sea/soul-lantern alcove, and enclosed darkness room.',
    functionName: 'bs_qa/tp_lighting',
  },
  {
    id: 'multiplayer',
    label: 'Multiplayer Test Area',
    localOffset: [38, 2, 38],
    purpose: 'Paired Player A & Player B facing pads with 4m, 8m, and 12m sightline markers.',
    functionName: 'bs_qa/tp_multiplayer',
  },
  {
    id: 'ability',
    label: 'Ability Testing Area',
    localOffset: [24, 2, 34],
    purpose: 'Marked 3m, 6.5m (Rath Chakra), and 9m (Solar Radiance) rings for cooldown & effect checks.',
    functionName: 'bs_qa/tp_ability',
  },
];

export interface QaChecklistItem {
  id: string;
  category: 'player_anim' | 'armour' | 'lighting' | 'multiplayer';
  name: string;
  targetId: string;
  defaultStatus: QaStatus;
  guidance: string;
}

export const QA_PLAYER_ANIM_CHECKLIST: readonly QaChecklistItem[] = [
  { id: 'anim_fpv', category: 'player_anim', name: 'First-person rendering', targetId: 'minecraft:player', defaultStatus: 'NOT TESTED', guidance: 'Confirm held item, Mahavira Sword & Suryaputra sleeves do not obstruct screen.' },
  { id: 'anim_tp_front', category: 'player_anim', name: 'Third-person front view', targetId: 'minecraft:player', defaultStatus: 'NOT TESTED', guidance: 'Confirm real player face/eyes remain visible behind open-front Suryaputra Crown.' },
  { id: 'anim_tp_rear', category: 'player_anim', name: 'Third-person rear view', targetId: 'minecraft:player', defaultStatus: 'NOT TESTED', guidance: 'Confirm crimson cape, golden hem & solar_halo sit cleanly behind back.' },
  { id: 'anim_idle', category: 'player_anim', name: 'Idle', targetId: 'animation.suryaputra_armour.idle', defaultStatus: 'NOT TESTED', guidance: 'Verify subtle halo rotation and gentle cape sway with zero armour drift.' },
  { id: 'anim_walk', category: 'player_anim', name: 'Walking', targetId: 'geometry.bs_suryaputra_armour', defaultStatus: 'NOT TESTED', guidance: 'Check Sunstep Greaves track legs cleanly without thigh/knee clipping.' },
  { id: 'anim_sprint', category: 'player_anim', name: 'Sprinting', targetId: 'geometry.bs_suryaputra_armour', defaultStatus: 'NOT TESTED', guidance: 'Verify cape and pauldrons stay attached at sprint speed with no stretching.' },
  { id: 'anim_jump', category: 'player_anim', name: 'Jumping', targetId: 'geometry.bs_suryaputra_armour', defaultStatus: 'NOT TESTED', guidance: 'Jump across movement pads; verify waist belt & legs remain aligned.' },
  { id: 'anim_fall_land', category: 'player_anim', name: 'Falling and landing', targetId: 'geometry.bs_suryaputra_armour', defaultStatus: 'NOT TESTED', guidance: 'Drop off movement tower; check cape & boots do not clip below ground.' },
  { id: 'anim_crouch', category: 'player_anim', name: 'Crouching', targetId: 'geometry.bs_suryaputra_armour', defaultStatus: 'NOT TESTED', guidance: 'Walk beneath 1.5-block lintel; check chestplate & crown follow torso pitch.' },
  { id: 'anim_swim', category: 'player_anim', name: 'Swimming', targetId: 'geometry.bs_suryaputra_armour', defaultStatus: 'NOT TESTED', guidance: 'Sprint-swim in basin; verify horizontal body rotation keeps armour seated.' },
  { id: 'anim_climb', category: 'player_anim', name: 'Climbing', targetId: 'geometry.bs_suryaputra_armour', defaultStatus: 'NOT TESTED', guidance: 'Climb ladder tower; check Radiant Bracers stay locked to forearms.' },
  { id: 'anim_ride', category: 'player_anim', name: 'Riding', targetId: 'geometry.bs_suryaputra_armour', defaultStatus: 'NOT TESTED', guidance: 'Mount a horse/boat on riding lane; check greaves & cape clearance.' },
  { id: 'anim_block', category: 'player_anim', name: 'Blocking', targetId: 'minecraft:shield', defaultStatus: 'NOT TESTED', guidance: 'Sneak with shield in off-hand; check shield does not clip bracer/pauldron.' },
  { id: 'anim_main_atk', category: 'player_anim', name: 'Main-hand attacks', targetId: MAHAVIRA_SWORD_ID, defaultStatus: 'NOT TESTED', guidance: 'Swing Mahavira Sword; check blade alignment & swing arc.' },
  { id: 'anim_offhand', category: 'player_anim', name: 'Off-hand item use', targetId: 'minecraft:player', defaultStatus: 'NOT TESTED', guidance: 'Hold torch/totem/shield in off-hand; confirm clean wrist placement.' },
];

export const QA_ARMOUR_CHECKLIST: readonly QaChecklistItem[] = [
  { id: 'arm_crown_piece', category: 'armour', name: 'Individual: Suryaputra Crown', targetId: SURYAPUTRA_ARMOUR_IDS.crown, defaultStatus: 'NOT TESTED', guidance: 'Equip head slot only; confirm only head armour renders.' },
  { id: 'arm_kavacha_piece', category: 'armour', name: 'Individual: Solar Kavacha', targetId: SURYAPUTRA_ARMOUR_IDS.kavacha, defaultStatus: 'NOT TESTED', guidance: 'Equip chest slot only; confirm torso, cape & halo render cleanly.' },
  { id: 'arm_bracers_piece', category: 'armour', name: 'Individual: Radiant Bracers', targetId: SURYAPUTRA_ARMOUR_IDS.bracers, defaultStatus: 'NOT TESTED', guidance: 'Equip legs slot (bracers attachable); confirm forearms track arms.' },
  { id: 'arm_greaves_piece', category: 'armour', name: 'Individual: Sunstep Greaves', targetId: SURYAPUTRA_ARMOUR_IDS.greaves, defaultStatus: 'NOT TESTED', guidance: 'Equip feet slot; confirm thighs, shins & boots track legs.' },
  { id: 'arm_full_set', category: 'armour', name: 'Complete 4/4 set alignment', targetId: 'geometry.bs_suryaputra_armour', defaultStatus: 'NOT TESTED', guidance: 'Inspect seams between crown, pauldrons, belt, bracers & greaves.' },
  { id: 'arm_head', category: 'armour', name: 'Head attachment', targetId: SURYAPUTRA_ARMOUR_IDS.crown, defaultStatus: 'NOT TESTED', guidance: 'Rotate pitch/yaw rapidly; confirm crown never drifts off head pivot.' },
  { id: 'arm_torso', category: 'armour', name: 'Torso attachment', targetId: SURYAPUTRA_ARMOUR_IDS.kavacha, defaultStatus: 'NOT TESTED', guidance: 'Confirm breastplate & solar disc sit flush on chest.' },
  { id: 'arm_arms', category: 'armour', name: 'Left & right arm attachment', targetId: SURYAPUTRA_ARMOUR_IDS.bracers, defaultStatus: 'NOT TESTED', guidance: 'Verify both cuffs track leftArm/rightArm cleanly without swapping.' },
  { id: 'arm_legs_feet', category: 'armour', name: 'Leg & foot attachment', targetId: SURYAPUTRA_ARMOUR_IDS.greaves, defaultStatus: 'NOT TESTED', guidance: 'Verify leftLeg/rightLeg do not cross or z-fight on ground.' },
  { id: 'arm_cape', category: 'armour', name: 'Cape attachment', targetId: SURYAPUTRA_ARMOUR_IDS.kavacha, defaultStatus: 'NOT TESTED', guidance: 'Confirm controlled knee/calf length with zero ground clipping.' },
  { id: 'arm_skin', category: 'armour', name: 'Player skin preservation', targetId: 'minecraft:player', defaultStatus: 'NOT TESTED', guidance: 'Confirm your real skin, face, hair, and name remain visible.' },
  { id: 'arm_held_item', category: 'armour', name: 'Held-item compatibility', targetId: MAHAVIRA_SWORD_ID, defaultStatus: 'NOT TESTED', guidance: 'Hold Mahavira Sword, pickaxe, bow & shield while wearing full set.' },
  { id: 'arm_tex_geo', category: 'armour', name: 'Geometry & texture availability', targetId: 'textures/models/armor/suryaputra_armour', defaultStatus: 'MANUAL CHECK REQUIRED', guidance: 'Verify zero purple/black missing-texture checkerboard in game.' },
];

export const QA_LIGHTING_SCENARIOS: readonly QaChecklistItem[] = [
  { id: 'fx_daylight', category: 'lighting', name: 'Daylight', targetId: 'time:day', defaultStatus: 'NOT TESTED', guidance: 'Check metallic gold readability and crimson saturation outdoors.' },
  { id: 'fx_night', category: 'lighting', name: 'Night', targetId: 'time:night', defaultStatus: 'NOT TESTED', guidance: 'Check silhouette clarity and restrained emissive accents at night.' },
  { id: 'fx_darkness', category: 'lighting', name: 'Underground darkness', targetId: 'qa:darkness_alcove', defaultStatus: 'NOT TESTED', guidance: 'Enter obsidian alcove; check visibility without harsh blowout.' },
  { id: 'fx_warm', category: 'lighting', name: 'Warm lighting', targetId: 'qa:warm_alcove', defaultStatus: 'NOT TESTED', guidance: 'Stand beside lanterns/glowstone; check gold trim stays distinct.' },
  { id: 'fx_cool', category: 'lighting', name: 'Cool lighting', targetId: 'qa:cool_alcove', defaultStatus: 'NOT TESTED', guidance: 'Stand beside sea/soul lanterns; check Mahadev & Vishnu blue hues.' },
  { id: 'fx_emissive', category: 'lighting', name: 'Emissive armour textures', targetId: 'textures/models/armor/suryaputra_armour', defaultStatus: 'NOT TESTED', guidance: 'Note graphics mode (Simple / Fancy / Vibrant Visuals) & device.' },
  { id: 'fx_solar', category: 'lighting', name: 'Golden solar effects', targetId: 'bs_chakra:rath_chakra', defaultStatus: 'NOT TESTED', guidance: 'Verify particles frame player clearly without blinding screen.' },
  { id: 'fx_void', category: 'lighting', name: 'Purple void effects', targetId: KALIYA_ENTITY_ID, defaultStatus: 'NOT TESTED', guidance: 'Verify Kaliya emerald-violet poison motes stay readable.' },
  { id: 'fx_blue_divine', category: 'lighting', name: 'Blue divine effects', targetId: MAHADEV_ENTITY_ID, defaultStatus: 'NOT TESTED', guidance: 'Verify Mahadev/Vishnu azure divine particles match palette.' },
  { id: 'fx_particles', category: 'lighting', name: 'Particle visibility', targetId: 'qa:fx_burst', defaultStatus: 'NOT TESTED', guidance: 'Confirm no excessive particle lag on target mobile/PC device.' },
];

export const QA_MULTIPLAYER_CHECKLIST: readonly QaChecklistItem[] = [
  { id: 'mp_a_sees_b', category: 'multiplayer', name: "Player A sees Player B's armour", targetId: 'geometry.bs_suryaputra_armour', defaultStatus: 'NOT TESTED', guidance: 'Requires 2 separate real Bedrock clients.' },
  { id: 'mp_b_sees_a', category: 'multiplayer', name: "Player B sees Player A's armour", targetId: 'geometry.bs_suryaputra_armour', defaultStatus: 'NOT TESTED', guidance: 'Requires 2 separate real Bedrock clients.' },
  { id: 'mp_attach_move', category: 'multiplayer', name: 'Armour remains attached during movement', targetId: 'geometry.bs_suryaputra_armour', defaultStatus: 'NOT TESTED', guidance: 'Both players sprint, jump, crouch, and swim across MP corridor.' },
  { id: 'mp_ability_sync', category: 'multiplayer', name: 'Ability activation is synchronised', targetId: 'bs_chakra:rath_chakra', defaultStatus: 'NOT TESTED', guidance: 'Player A casts Rath Chakra; verify Player B sees ring & sound.' },
  { id: 'mp_cooldown_once', category: 'multiplayer', name: 'Cooldowns are not duplicated', targetId: 'SURYAPUTRA_COOLDOWNS', defaultStatus: 'NOT TESTED', guidance: 'Spam power trigger; verify single per-player cooldown timer.' },
  { id: 'mp_damage_once', category: 'multiplayer', name: 'Damage is not applied twice', targetId: 'bs_chakra:rath_chakra', defaultStatus: 'NOT TESTED', guidance: 'Test against dummy hostile mob; verify single damage pop & zero friendly fire.' },
  { id: 'mp_boss_phase', category: 'multiplayer', name: 'Boss phase changes are consistent', targetId: 'bs:phase', defaultStatus: 'NOT TESTED', guidance: 'Both players confirm identical boss phase & visual state.' },
  { id: 'mp_names_dialog', category: 'multiplayer', name: 'Player names and dialogue are correct', targetId: 'minecraft:player', defaultStatus: 'NOT TESTED', guidance: 'Verify {PLAYER_NAME} shows each real player name, not host only.' },
  { id: 'mp_fx_expire', category: 'multiplayer', name: 'Effects disappear correctly after duration', targetId: 'SURYAPUTRA_ACTIVE', defaultStatus: 'NOT TESTED', guidance: 'Wait full duration for Surya Tej / Karna Kavach / Daanveer; confirm clean expiry.' },
];

export interface QaBossPreviewState {
  id:
    | 'idle'
    | 'movement'
    | 'anticipation'
    | 'execution'
    | 'recovery'
    | 'hit_reaction'
    | 'phase_transition'
    | 'special_ability'
    | 'defeat_surrender';
  label: string;
  props: Record<string, number | boolean>;
  note: string;
}

export interface QaBossPreviewSpec {
  key: 'kaliya' | 'raktabija' | 'mahadev' | 'vishnu';
  entityId: string;
  displayName: string;
  functionName: string;
  states: readonly QaBossPreviewState[];
}

export const QA_BOSS_ANIM_PREVIEW_SPEC: readonly QaBossPreviewSpec[] = [
  {
    key: 'kaliya',
    entityId: KALIYA_ENTITY_ID,
    displayName: 'Kaliya Naag',
    functionName: 'bs_qa/preview_kaliya',
    states: [
      { id: 'idle', label: 'Idle', props: { 'bs:phase': 1, 'bs:attack_anim': 0, 'bs:surrendering': false }, note: 'Five hoods gentle sway.' },
      { id: 'movement', label: 'Movement', props: { 'bs:phase': 1, 'bs:attack_anim': 0, 'bs:surrendering': false }, note: 'Manual nudge/walk observation.' },
      { id: 'anticipation', label: 'Attack anticipation', props: { 'bs:phase': 1, 'bs:attack_anim': 1, 'bs:surrendering': false }, note: 'Poison breath inhale wind-up.' },
      { id: 'execution', label: 'Attack execution', props: { 'bs:phase': 2, 'bs:attack_anim': 2, 'bs:surrendering': false }, note: 'Serpent fang strike.' },
      { id: 'recovery', label: 'Recovery', props: { 'bs:phase': 1, 'bs:attack_anim': 0, 'bs:surrendering': false }, note: 'Return to idle pose.' },
      { id: 'hit_reaction', label: 'Hit reaction', props: { 'bs:phase': 2, 'bs:attack_anim': 3, 'bs:surrendering': false }, note: 'Constricting coil / recoil state.' },
      { id: 'phase_transition', label: 'Phase transition', props: { 'bs:phase': 3, 'bs:attack_anim': 0, 'bs:surrendering': false }, note: 'Sets bs:phase = 3.' },
      { id: 'special_ability', label: 'Special ability', props: { 'bs:phase': 3, 'bs:attack_anim': 4, 'bs:surrendering': false }, note: 'Toxic wave hood sequence.' },
      { id: 'defeat_surrender', label: 'Defeat / Surrender', props: { 'bs:phase': 3, 'bs:attack_anim': 0, 'bs:surrendering': true }, note: 'Alive surrender pose.' },
    ],
  },
  {
    key: 'raktabija',
    entityId: RAKTABIJA_ENTITY_ID,
    displayName: 'Raktabija',
    functionName: 'bs_qa/preview_raktabija',
    states: [
      { id: 'idle', label: 'Idle', props: { 'bs:phase': 1, 'bs:aura_state': 0, 'bs:attack_anim': 0, 'bs:surrendering': false }, note: 'Four-arm warrior stance.' },
      { id: 'movement', label: 'Movement', props: { 'bs:phase': 1, 'bs:aura_state': 0, 'bs:attack_anim': 0, 'bs:surrendering': false }, note: 'Heavy stalk observation.' },
      { id: 'anticipation', label: 'Attack anticipation', props: { 'bs:phase': 1, 'bs:aura_state': 1, 'bs:attack_anim': 0, 'bs:surrendering': false }, note: 'Aura harvest ritual pose.' },
      { id: 'execution', label: 'Attack execution', props: { 'bs:phase': 2, 'bs:aura_state': 0, 'bs:attack_anim': 1, 'bs:surrendering': false }, note: 'Caldera slam attack.' },
      { id: 'recovery', label: 'Recovery', props: { 'bs:phase': 1, 'bs:aura_state': 0, 'bs:attack_anim': 0, 'bs:surrendering': false }, note: 'Return to balanced idle.' },
      { id: 'hit_reaction', label: 'Hit reaction', props: { 'bs:phase': 2, 'bs:aura_state': 5, 'bs:attack_anim': 0, 'bs:surrendering': false }, note: 'Aura break stagger.' },
      { id: 'phase_transition', label: 'Phase transition', props: { 'bs:phase': 3, 'bs:aura_state': 4, 'bs:attack_anim': 0, 'bs:surrendering': false }, note: 'Overcharge surge.' },
      { id: 'special_ability', label: 'Special ability', props: { 'bs:phase': 2, 'bs:aura_state': 3, 'bs:attack_anim': 0, 'bs:surrendering': false }, note: 'Clone bloom / echo siphon.' },
      { id: 'defeat_surrender', label: 'Defeat / Surrender', props: { 'bs:phase': 3, 'bs:aura_state': 0, 'bs:attack_anim': 0, 'bs:surrendering': true }, note: 'Alive surrender pose.' },
    ],
  },
  {
    key: 'mahadev',
    entityId: MAHADEV_ENTITY_ID,
    displayName: 'Mahadev',
    functionName: 'bs_qa/preview_mahadev',
    states: [
      { id: 'idle', label: 'Idle', props: { 'bs:phase': 1, 'bs:action_state': 0, 'bs:attack_anim': 0, 'bs:guarding': false, 'bs:blessing': false }, note: 'Dignified divine idle.' },
      { id: 'movement', label: 'Movement', props: { 'bs:phase': 1, 'bs:action_state': 1, 'bs:attack_anim': 0, 'bs:guarding': false, 'bs:blessing': false }, note: 'Greeting / poised stance.' },
      { id: 'anticipation', label: 'Attack anticipation', props: { 'bs:phase': 1, 'bs:action_state': 2, 'bs:attack_anim': 2, 'bs:guarding': false, 'bs:blessing': false }, note: 'Trishul charge wind-up.' },
      { id: 'execution', label: 'Attack execution', props: { 'bs:phase': 2, 'bs:action_state': 2, 'bs:attack_anim': 1, 'bs:guarding': false, 'bs:blessing': false }, note: 'Trishul forward strike.' },
      { id: 'recovery', label: 'Recovery', props: { 'bs:phase': 1, 'bs:action_state': 0, 'bs:attack_anim': 0, 'bs:guarding': false, 'bs:blessing': false }, note: 'Return to calm stance.' },
      { id: 'hit_reaction', label: 'Hit reaction', props: { 'bs:phase': 2, 'bs:action_state': 0, 'bs:attack_anim': 3, 'bs:guarding': false, 'bs:blessing': false }, note: 'Stagger reaction.' },
      { id: 'phase_transition', label: 'Phase transition', props: { 'bs:phase': 3, 'bs:action_state': 4, 'bs:attack_anim': 0, 'bs:guarding': true, 'bs:blessing': false }, note: 'Crescent guard transition.' },
      { id: 'special_ability', label: 'Special ability', props: { 'bs:phase': 3, 'bs:action_state': 3, 'bs:attack_anim': 0, 'bs:guarding': false, 'bs:blessing': false }, note: 'Rudra Tandav choreography.' },
      { id: 'defeat_surrender', label: 'Defeat / Surrender', props: { 'bs:phase': 3, 'bs:action_state': 6, 'bs:attack_anim': 0, 'bs:guarding': false, 'bs:blessing': true }, note: 'Peaceful blessing ending.' },
    ],
  },
  {
    key: 'vishnu',
    entityId: VISHNU_ENTITY_ID,
    displayName: 'Lord Vishnu',
    functionName: 'bs_qa/preview_vishnu',
    states: [
      { id: 'idle', label: 'Idle', props: { 'bs:phase': 1, 'bs:action_state': 0, 'bs:attack_anim': 0, 'bs:vishvarupa': false, 'bs:blessing': false }, note: 'Eternal poise with 12-spoke halo.' },
      { id: 'movement', label: 'Movement', props: { 'bs:phase': 1, 'bs:action_state': 1, 'bs:attack_anim': 0, 'bs:vishvarupa': false, 'bs:blessing': false }, note: 'Vaikuntha welcome stance.' },
      { id: 'anticipation', label: 'Attack anticipation', props: { 'bs:phase': 1, 'bs:action_state': 2, 'bs:attack_anim': 0, 'bs:vishvarupa': false, 'bs:blessing': false }, note: 'Sudarshana Chakra orbit stance.' },
      { id: 'execution', label: 'Attack execution', props: { 'bs:phase': 2, 'bs:action_state': 2, 'bs:attack_anim': 1, 'bs:vishvarupa': false, 'bs:blessing': false }, note: 'Kaumodaki strike / attack.' },
      { id: 'recovery', label: 'Recovery', props: { 'bs:phase': 1, 'bs:action_state': 0, 'bs:attack_anim': 0, 'bs:vishvarupa': false, 'bs:blessing': false }, note: 'Return to serene poise.' },
      { id: 'hit_reaction', label: 'Hit reaction', props: { 'bs:phase': 2, 'bs:action_state': 0, 'bs:attack_anim': 3, 'bs:vishvarupa': false, 'bs:blessing': false }, note: 'Stagger recoil.' },
      { id: 'phase_transition', label: 'Phase transition', props: { 'bs:phase': 2, 'bs:action_state': 3, 'bs:attack_anim': 2, 'bs:vishvarupa': false, 'bs:blessing': false }, note: 'Kshira Sagara / Constellation.' },
      { id: 'special_ability', label: 'Special ability', props: { 'bs:phase': 3, 'bs:action_state': 5, 'bs:attack_anim': 0, 'bs:vishvarupa': true, 'bs:blessing': false }, note: 'Vishvarupa radiance (undistorted model).' },
      { id: 'defeat_surrender', label: 'Defeat / Surrender', props: { 'bs:phase': 3, 'bs:action_state': 6, 'bs:attack_anim': 0, 'bs:vishvarupa': false, 'bs:blessing': true }, note: 'Eternal blessing pose.' },
    ],
  },
];

export const QA_FUNCTION_LIST: readonly string[] = [
  'bs_qa/enable_dev',
  'bs_qa/disable_dev',
  'bs_qa/menu',
  'bs_qa/place_arena',
  'bs_qa/tp_armour',
  'bs_qa/tp_movement',
  'bs_qa/tp_boss',
  'bs_qa/tp_lighting',
  'bs_qa/tp_multiplayer',
  'bs_qa/tp_ability',
  'bs_qa/check_auto',
  'bs_qa/report',
  'bs_qa/record_fail',
  'bs_qa/preview_kaliya',
  'bs_qa/preview_raktabija',
  'bs_qa/preview_mahadev',
  'bs_qa/preview_vishnu',
  'bs_qa/cleanup_previews',
];

/**
 * Builds the dedicated 48x14x48 Hexavora QA Test Arena `.mcstructure`.
 * Completely separate from normal dungeon structures & progression.
 */
export function buildQaArenaStructureBytes(blockVersion = BEDROCK_BLOCK_VERSION): Uint8Array {
  const [SX, SY, SZ] = QA_ARENA_SIZE;
  const palette: string[] = ['minecraft:air'];
  const palIdx = new Map<string, number>([['minecraft:air', 0]]);
  const getId = (block: string): number => {
    let id = palIdx.get(block);
    if (id === undefined) {
      id = palette.length;
      palette.push(block);
      palIdx.set(block, id);
    }
    return id;
  };

  const cells = new Int32Array(SX * SY * SZ);
  const set = (x: number, y: number, z: number, block: string) => {
    if (x < 0 || y < 0 || z < 0 || x >= SX || y >= SY || z >= SZ) return;
    cells[(x * SY + y) * SZ + z] = getId(block);
  };
  const fill = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, block: string) => {
    for (let x = x0; x <= x1; x++) {
      for (let y = y0; y <= y1; y++) {
        for (let z = z0; z <= z1; z++) set(x, y, z, block);
      }
    }
  };

  // Base solid foundation & neutral gray testing slab
  fill(0, 0, 0, SX - 1, 0, SZ - 1, 'minecraft:bedrock');
  fill(0, 1, 0, SX - 1, 1, SZ - 1, 'minecraft:smooth_stone');

  // Outer perimeter curb so players clearly recognize the QA boundary
  fill(0, 2, 0, SX - 1, 2, 0, 'minecraft:polished_deepslate');
  fill(0, 2, SZ - 1, SX - 1, 2, SZ - 1, 'minecraft:polished_deepslate');
  fill(0, 2, 0, 0, 2, SZ - 1, 'minecraft:polished_deepslate');
  fill(SX - 1, 2, 0, SX - 1, 2, SZ - 1, 'minecraft:polished_deepslate');

  // 1) Armour Display Area (NW: x 2..15, z 2..15) — gold-bordered showcase pad + plinths
  fill(2, 1, 2, 15, 1, 15, 'minecraft:white_concrete');
  fill(2, 1, 2, 15, 1, 2, 'minecraft:gold_block');
  fill(2, 1, 15, 15, 1, 15, 'minecraft:gold_block');
  fill(2, 1, 2, 2, 1, 15, 'minecraft:gold_block');
  fill(15, 1, 2, 15, 1, 15, 'minecraft:gold_block');
  // Five display plinths (4 individual pieces + 1 full-set hero dais)
  for (const px of [4, 7, 10, 13]) set(px, 2, 4, 'minecraft:chiseled_quartz_block');
  fill(7, 2, 11, 9, 2, 13, 'minecraft:quartz_bricks');
  set(8, 2, 12, 'minecraft:gold_block');
  set(3, 2, 3, 'minecraft:sea_lantern');
  set(14, 2, 3, 'minecraft:sea_lantern');

  // 2) Player Movement Test Area (NE: x 32..45, z 2..15)
  fill(32, 1, 2, 45, 1, 15, 'minecraft:gray_concrete');
  // Swimming pool basin (x 33..37, z 4..8)
  fill(33, 1, 4, 37, 1, 8, 'minecraft:water');
  fill(33, 0, 4, 37, 0, 8, 'minecraft:prismarine');
  // Jump / landing pads rising east-to-west
  set(39, 2, 4, 'minecraft:yellow_concrete');
  set(41, 3, 4, 'minecraft:orange_concrete');
  set(43, 4, 4, 'minecraft:red_concrete');
  // Climbing & drop tower (x 43..44, z 7..8) with solid column + ladder rungs
  fill(44, 2, 7, 44, 8, 7, 'minecraft:oak_planks');
  for (let y = 2; y <= 8; y++) set(43, y, 7, 'minecraft:ladder');
  // Crouch lintel arch (leaves exactly 1.5/2-block tight visual check at z 11)
  fill(35, 3, 10, 38, 4, 10, 'minecraft:stone_bricks');
  set(35, 2, 10, 'minecraft:stone_bricks');
  set(38, 2, 10, 'minecraft:stone_bricks');
  // Flat riding/sprint runway along z 13
  fill(33, 1, 13, 44, 1, 13, 'minecraft:light_gray_concrete');

  // 3) Boss Animation Test Area (Center: x 17..30, z 11..24) with dark rear contrast wall
  fill(17, 1, 11, 30, 1, 24, 'minecraft:polished_blackstone');
  fill(17, 1, 11, 30, 1, 11, 'minecraft:quartz_block');
  fill(17, 1, 24, 30, 1, 24, 'minecraft:quartz_block');
  fill(23, 1, 17, 24, 1, 18, 'minecraft:gold_block');
  fill(17, 2, 11, 30, 7, 11, 'minecraft:gray_concrete');
  set(18, 2, 23, 'minecraft:sea_lantern');
  set(29, 2, 23, 'minecraft:sea_lantern');

  // 4) Lighting Test Area (SW: x 2..15, z 32..45)
  // Warm alcove (glowstone / shroomlight)
  fill(2, 1, 32, 7, 1, 38, 'minecraft:oak_planks');
  fill(2, 2, 32, 2, 5, 38, 'minecraft:oak_planks');
  set(3, 2, 33, 'minecraft:glowstone');
  set(6, 2, 33, 'minecraft:shroomlight');
  // Cool alcove (sea lanterns)
  fill(9, 1, 32, 15, 1, 38, 'minecraft:packed_ice');
  set(10, 2, 33, 'minecraft:sea_lantern');
  set(14, 2, 33, 'minecraft:sea_lantern');
  // Enclosed underground darkness chamber (obsidian box with open front doorway)
  fill(2, 1, 40, 10, 1, 46, 'minecraft:obsidian');
  fill(2, 2, 40, 10, 5, 40, 'minecraft:obsidian');
  fill(2, 2, 46, 10, 5, 46, 'minecraft:obsidian');
  fill(2, 2, 40, 2, 5, 46, 'minecraft:obsidian');
  fill(10, 2, 40, 10, 5, 46, 'minecraft:obsidian');
  fill(2, 6, 40, 10, 6, 46, 'minecraft:obsidian');
  fill(5, 2, 40, 7, 4, 40, 'minecraft:air');

  // 5) Multiplayer Test Area (SE: x 32..45, z 32..45) — facing pads at 4, 8, 12 block markers
  fill(32, 1, 32, 45, 1, 45, 'minecraft:light_blue_concrete');
  set(34, 1, 38, 'minecraft:lime_concrete'); // Player A pad
  set(38, 1, 38, 'minecraft:yellow_concrete'); // 4m mark
  set(42, 1, 38, 'minecraft:orange_concrete'); // 8m mark
  set(45, 1, 38, 'minecraft:red_concrete'); // 12m mark / Player B pad
  fill(32, 1, 35, 45, 1, 35, 'minecraft:white_concrete');
  fill(32, 1, 41, 45, 1, 41, 'minecraft:white_concrete');

  // 6) Ability Testing Area (Center-South: x 16..31, z 26..42) — concentric radius rings (3m, 6.5m, 9m)
  const acx = 24;
  const acz = 34;
  for (let x = 15; x <= 33; x++) {
    for (let z = 25; z <= 43; z++) {
      const d = Math.hypot(x - acx, z - acz);
      if (Math.abs(d - 3.0) < 0.6) set(x, 1, z, 'minecraft:yellow_concrete');
      else if (Math.abs(d - 6.5) < 0.6) set(x, 1, z, 'minecraft:orange_concrete');
      else if (Math.abs(d - 9.0) < 0.6) set(x, 1, z, 'minecraft:light_blue_concrete');
      else if (d < 9.5) set(x, 1, z, 'minecraft:smooth_stone');
    }
  }
  set(acx, 1, acz, 'minecraft:gold_block');

  const counts: Record<string, number> = {};
  let blockCount = 0;
  for (let i = 0; i < cells.length; i++) {
    const idx = cells[i];
    if (idx > 0) {
      blockCount++;
      const b = palette[idx];
      counts[b] = (counts[b] ?? 0) + 1;
    }
  }

  const grid: VoxelGrid = {
    sizeX: SX,
    sizeY: SY,
    sizeZ: SZ,
    palette,
    cells,
    blockCount,
    hollowedCount: 0,
    counts,
    blueprint: { width: SX, height: SZ, cells: [] },
  };
  return encodeMcStructure(grid, { blockVersion });
}

/**
 * Generates the event-driven QA Test Mode script block embedded inside main.js.
 * ZERO repeating timers and ZERO duplicate event listeners — invoked solely from
 * the existing `system.afterEvents.scriptEventReceive` listener when `ev.id` starts
 * with `bs_qa:`.
 */
export function buildQaModeScriptSection(): string {
  const zonesJson = JSON.stringify(QA_ARENA_ZONES);
  const bossSpecsJson = JSON.stringify(QA_BOSS_ANIM_PREVIEW_SPEC);
  const allChecksJson = JSON.stringify([
    ...QA_PLAYER_ANIM_CHECKLIST,
    ...QA_ARMOUR_CHECKLIST,
    ...QA_LIGHTING_SCENARIOS,
    ...QA_MULTIPLAYER_CHECKLIST,
  ]);
  const armourIdsJson = JSON.stringify(SURYAPUTRA_ARMOUR_IDS);

  return `
// === HEXAVORA OPTIONAL QA TEST MODE (DEV-ONLY, ZERO TIMERS, ZERO GAMEPLAY IMPACT) ===
const QA_ZONES = ${zonesJson};
const QA_BOSS_SPECS = ${bossSpecsJson};
const QA_ALL_CHECKS = ${allChecksJson};
const QA_ARMOUR_IDS = ${armourIdsJson};
const QA_DEV_TAG = "${QA_DEV_TAG}";
const QA_PREVIEW_TAG = "${QA_PREVIEW_TAG}";
const QA_REPORT_PROP = "${QA_REPORT_PROP}";
const QA_ORIGIN_PROP = "bs_qa_origin";
const QA_STATUS_LIST = ["PASS", "FAIL", "MANUAL CHECK REQUIRED", "NOT TESTED"];

async function loadQaUi() {
  try { return await import("@minecraft/server-ui"); } catch { return null; }
}

function isQaDev(player) {
  try { return player.hasTag(QA_DEV_TAG); } catch { return false; }
}

function getQaReport(player) {
  try {
    const raw = player.getDynamicProperty(QA_REPORT_PROP);
    if (typeof raw === "string" && raw.length > 0) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") return parsed;
    }
  } catch {}
  return { device: "unrecorded", graphics: "unrecorded", entries: {} };
}

function saveQaReport(player, report) {
  try {
    const serialized = JSON.stringify(report);
    if (serialized.length < 30000) player.setDynamicProperty(QA_REPORT_PROP, serialized);
  } catch {}
}

function getQaOrigin(player) {
  try {
    const raw = player.getDynamicProperty(QA_ORIGIN_PROP);
    if (typeof raw === "string" && raw.length > 0) {
      const o = JSON.parse(raw);
      if (o && typeof o.x === "number" && typeof o.y === "number" && typeof o.z === "number") return o;
    }
  } catch {}
  return null;
}

function cleanupQaPreviews(dim, nearLoc) {
  let removed = 0;
  try {
    const targets = dim.getEntities({ tags: [QA_PREVIEW_TAG], location: nearLoc, maxDistance: 120 });
    for (const e of targets) {
      if (e && e.isValid()) {
        try { e.remove(); removed++; } catch {}
      }
    }
  } catch {}
  return removed;
}

function applyQaBossState(entity, state) {
  if (!entity || !entity.isValid() || !state || !state.props) return;
  for (const [k, v] of Object.entries(state.props)) {
    setEntityPropSafe(entity, k, v);
  }
}

function runQaAutoChecks(player) {
  const report = getQaReport(player);
  const record = (id, status, targetId, error, fix) => {
    report.entries[id] = {
      status,
      targetId,
      error: error || "",
      fix: fix || "",
      ts: system.currentTick,
    };
  };

  // State-only checks (NEVER claim visual/rendering/lighting/multiplayer correctness!)
  let eqOk = false;
  let worn = 0;
  try {
    const eq = player.getComponent("minecraft:equippable");
    if (eq) {
      eqOk = true;
      for (const slot of ["Head", "Chest", "Legs", "Feet"]) {
        const it = eq.getEquipment(slot);
        if (it && CONFIG.suryaputraIds.includes(it.typeId)) worn++;
      }
    }
  } catch {}

  record(
    "qa_auto_equippable",
    eqOk ? "PASS" : "FAIL",
    "minecraft:equippable",
    eqOk ? "" : "Could not read player equippable component.",
    eqOk ? "" : "Verify @minecraft/server version and player entity state."
  );

  record(
    "qa_auto_power_cfg",
    CONFIG.suryaputraPowerConfig && Object.keys(CONFIG.suryaputraPowerConfig).length === 5 ? "PASS" : "FAIL",
    "SURYAPUTRA_POWER_CONFIG",
    "",
    "Ensure all 5 Suryaputra power definitions exist."
  );

  // Visual / device / MP items remain strictly MANUAL CHECK REQUIRED
  record(
    "arm_tex_geo",
    "MANUAL CHECK REQUIRED",
    "textures/models/armor/suryaputra_armour",
    "Visual inspection cannot be automated via Script API.",
    "Check Armour Display Area on real device (" + worn + "/4 pieces currently equipped)."
  );

  saveQaReport(player, report);
  player.sendMessage("§b[QA Auto Check] §fState-only checks done (" + worn + "/4 Suryaputra worn). Visual, animation, lighting & multiplayer tests remain §eMANUAL CHECK REQUIRED / NOT TESTED§f.");
}

function printQaReport(player) {
  const report = getQaReport(player);
  const counts = { "PASS": 0, "FAIL": 0, "MANUAL CHECK REQUIRED": 0, "NOT TESTED": 0 };
  const lines = [];
  for (const item of QA_ALL_CHECKS) {
    const entry = report.entries[item.id];
    const st = entry && QA_STATUS_LIST.includes(entry.status) ? entry.status : item.defaultStatus;
    counts[st] = (counts[st] || 0) + 1;
    if (st === "FAIL" || st === "PASS") {
      lines.push((st === "FAIL" ? "§c[FAIL] " : "§a[PASS] ") + item.name + " §7(" + item.targetId + ")" + (entry && entry.error ? " — " + entry.error : ""));
    }
  }
  player.sendMessage("§6§l=== Hexavora QA Report ===");
  player.sendMessage("§7Device: §f" + (report.device || "unrecorded") + " §7| Graphics: §f" + (report.graphics || "unrecorded"));
  player.sendMessage("§aPASS: " + counts["PASS"] + " §cFAIL: " + counts["FAIL"] + " §eMANUAL: " + counts["MANUAL CHECK REQUIRED"] + " §7NOT TESTED: " + counts["NOT TESTED"]);
  for (const l of lines.slice(0, 14)) player.sendMessage(l);
  if (lines.length === 0) player.sendMessage("§7No manual PASS/FAIL marks recorded yet. Use §b/function bs_qa/record_fail§7 or §b/function bs_qa/menu§7.");
}

async function openQaRecordForm(player, preselectId) {
  const ui = await loadQaUi();
  if (!ui || !ui.ModalFormData) {
    player.sendMessage("§e[QA] UI module unavailable. Record failures manually in QA_TEST_GUIDE_AND_REPORT_TEMPLATE.txt.");
    return;
  }
  const labels = QA_ALL_CHECKS.map((c) => "[" + c.category + "] " + c.name);
  const defaultIdx = Math.max(0, QA_ALL_CHECKS.findIndex((c) => c.id === preselectId));
  const form = new ui.ModalFormData()
    .title("Record QA Result")
    .dropdown("Test Item", labels, defaultIdx)
    .dropdown("Status", QA_STATUS_LIST, 1)
    .textField("Device / Model", "e.g. Android 14 / MCPE 1.21.50", getQaReport(player).device || "")
    .textField("Graphics Mode", "Simple / Fancy / Vibrant Visuals", getQaReport(player).graphics || "")
    .textField("Error Details", "Describe clipping, missing texture, desync...", "")
    .textField("Suggested Correction", "Optional fix note", "");

  form.show(player).then((res) => {
    if (!res || res.canceled || !res.formValues) return;
    const item = QA_ALL_CHECKS[Number(res.formValues[0]) || 0];
    const status = QA_STATUS_LIST[Number(res.formValues[1]) || 2];
    const report = getQaReport(player);
    report.device = String(res.formValues[2] || "unrecorded");
    report.graphics = String(res.formValues[3] || "unrecorded");
    report.entries[item.id] = {
      status,
      targetId: item.targetId,
      error: String(res.formValues[4] || ""),
      fix: String(res.formValues[5] || ""),
      ts: system.currentTick,
    };
    saveQaReport(player, report);
    player.sendMessage("§b[QA Saved] §f" + item.name + " → §e" + status + " §7(" + item.targetId + ")");
  }).catch(() => {});
}

async function openQaBossPreviewMenu(player, bossKey) {
  const spec = QA_BOSS_SPECS.find((b) => b.key === bossKey);
  if (!spec) return;
  const ui = await loadQaUi();
  if (!ui || !ui.ActionFormData) return;
  const form = new ui.ActionFormData()
    .title("QA Boss Preview: " + spec.displayName)
    .body("Entity: " + spec.entityId + "\\nSpawns a frozen bs_qa_preview instance. Does NOT alter live dungeon progression.");
  for (const st of spec.states) {
    form.button(st.label + "\\n§8" + st.note);
  }
  form.button("Remove Preview Boss");

  form.show(player).then((res) => {
    if (!res || res.canceled) return;
    if (res.selection === spec.states.length) {
      const removed = cleanupQaPreviews(player.dimension, player.location);
      player.sendMessage("§7[QA] Removed " + removed + " preview entity/entities.");
      return;
    }
    const chosen = spec.states[res.selection];
    if (!chosen) return;
    cleanupQaPreviews(player.dimension, player.location);
    const origin = {
      x: Math.floor(player.location.x),
      y: Math.floor(player.location.y),
      z: Math.floor(player.location.z) + 6,
    };
    try {
      const ent = player.dimension.spawnEntity(spec.entityId, origin);
      ent.addTag(QA_PREVIEW_TAG);
      ent.nameTag = "§e[QA PREVIEW] §f" + spec.displayName + " — " + chosen.label;
      applyQaBossState(ent, chosen);
      player.onScreenDisplay.setActionBar("§b[QA Preview] §f" + spec.displayName + ": §e" + chosen.label);
      player.sendMessage("§b[QA Boss] §f" + spec.displayName + " (" + spec.entityId + ") → §e" + chosen.label + "§7. " + chosen.note);
    } catch (err) {
      player.sendMessage("§c[QA Boss] Could not spawn preview entity " + spec.entityId + ".");
    }
  }).catch(() => {});
}

async function openQaMenu(player) {
  const ui = await loadQaUi();
  if (!ui || !ui.ActionFormData) {
    player.sendMessage("§b[QA Menu] §fUse /function bs_qa/place_arena | tp_armour | tp_movement | tp_boss | tp_lighting | tp_multiplayer | tp_ability | check_auto | record_fail | report");
    return;
  }
  const form = new ui.ActionFormData()
    .title("Hexavora QA Test Mode")
    .body("Optional developer testing menu. Zero changes to normal dungeon progression.")
    .button("Place QA Arena (48x14x48)")
    .button("Teleport: QA Zones")
    .button("Equip Suryaputra / Test Gear")
    .button("Boss Animation Preview (4 Bosses)")
    .button("Lighting & FX Scenarios")
    .button("Run Auto State Checks")
    .button("Record Manual Test Result")
    .button("View QA Test Report")
    .button("Cleanup Preview Entities");

  form.show(player).then((res) => {
    if (!res || res.canceled) return;
    const dim = player.dimension;
    if (res.selection === 0) {
      const ox = Math.floor(player.location.x) - 24;
      const oy = Math.floor(player.location.y) - 1;
      const oz = Math.floor(player.location.z) + 12;
      player.setDynamicProperty(QA_ORIGIN_PROP, JSON.stringify({ x: ox, y: oy, z: oz }));
      try { dim.runCommand("structure load ${QA_ARENA_STRUCTURE_ID} " + ox + " " + oy + " " + oz); } catch {}
      player.sendMessage("§a[QA Arena] Placed at " + ox + ", " + oy + ", " + oz + " (separate from dungeons).");
    } else if (res.selection === 1) {
      const zf = new ui.ActionFormData().title("QA Arena Zones");
      for (const z of QA_ZONES) zf.button(z.label);
      zf.show(player).then((zr) => {
        if (!zr || zr.canceled) return;
        const zone = QA_ZONES[zr.selection];
        if (zone) teleportToQaZone(player, zone.id);
      }).catch(() => {});
    } else if (res.selection === 2) {
      const gf = new ui.ActionFormData().title("QA Test Gear")
        .button("Give All 4 Suryaputra Pieces")
        .button("Give Crown Only")
        .button("Give Solar Kavacha Only")
        .button("Give Radiant Bracers Only")
        .button("Give Sunstep Greaves Only")
        .button("Give Mahavira Sword + Shield");
      gf.show(player).then((gr) => {
        if (!gr || gr.canceled) return;
        const cmds = [
          ["give @s " + QA_ARMOUR_IDS.crown, "give @s " + QA_ARMOUR_IDS.kavacha, "give @s " + QA_ARMOUR_IDS.bracers, "give @s " + QA_ARMOUR_IDS.greaves],
          ["give @s " + QA_ARMOUR_IDS.crown],
          ["give @s " + QA_ARMOUR_IDS.kavacha],
          ["give @s " + QA_ARMOUR_IDS.bracers],
          ["give @s " + QA_ARMOUR_IDS.greaves],
          ["give @s " + CONFIG.mahaviraSwordId, "give @s minecraft:shield"],
        ][gr.selection];
        if (cmds) for (const c of cmds) { try { player.runCommand(c); } catch {} }
        player.sendMessage("§a[QA Gear] Requested test items delivered.");
      }).catch(() => {});
    } else if (res.selection === 3) {
      const bf = new ui.ActionFormData().title("QA Boss Animation Preview");
      for (const b of QA_BOSS_SPECS) bf.button(b.displayName);
      bf.show(player).then((br) => {
        if (!br || br.canceled) return;
        const b = QA_BOSS_SPECS[br.selection];
        if (b) openQaBossPreviewMenu(player, b.key);
      }).catch(() => {});
    } else if (res.selection === 4) {
      const lf = new ui.ActionFormData().title("Lighting & FX Scenarios")
        .button("Daylight")
        .button("Night")
        .button("Burst: Golden Solar FX")
        .button("Burst: Purple Void FX")
        .button("Burst: Blue Divine FX");
      lf.show(player).then((lr) => {
        if (!lr || lr.canceled) return;
        if (lr.selection === 0) { try { dim.runCommand("time set day"); } catch {} }
        else if (lr.selection === 1) { try { dim.runCommand("time set midnight"); } catch {} }
        else if (lr.selection === 2) spawnSolarRing(dim, player.location, 3.0, 14, 1.2, "minecraft:wax_on", "minecraft:totem_particle");
        else if (lr.selection === 3) spawnSolarRing(dim, player.location, 3.0, 14, 1.2, "minecraft:portal_particle", "minecraft:dragon_breath_trail");
        else if (lr.selection === 4) spawnSolarRing(dim, player.location, 3.0, 14, 1.2, "minecraft:blue_flame_particle", "minecraft:end_rod");
      }).catch(() => {});
    } else if (res.selection === 5) {
      runQaAutoChecks(player);
    } else if (res.selection === 6) {
      openQaRecordForm(player, "");
    } else if (res.selection === 7) {
      printQaReport(player);
    } else if (res.selection === 8) {
      const removed = cleanupQaPreviews(dim, player.location);
      player.sendMessage("§7[QA] Removed " + removed + " preview entity/entities.");
    }
  }).catch(() => {});
}

function teleportToQaZone(player, zoneId) {
  const origin = getQaOrigin(player);
  const zone = QA_ZONES.find((z) => z.id === zoneId);
  if (!zone) return;
  if (!origin) {
    player.sendMessage("§e[QA] Place the QA Arena first with §b/function bs_qa/place_arena§e.");
    return;
  }
  const dest = { x: origin.x + zone.localOffset[0], y: origin.y + zone.localOffset[1], z: origin.z + zone.localOffset[2] };
  try { player.teleport(dest, { dimension: player.dimension }); } catch {}
  player.onScreenDisplay.setActionBar("§b[QA Zone] §f" + zone.label);
  player.sendMessage("§b[QA Zone] §f" + zone.label + " — §7" + zone.purpose);
}

function handleQaScriptEvent(ev, player) {
  if (!ev || typeof ev.id !== "string" || !ev.id.startsWith("bs_qa:")) return false;
  if (!player) return true;
  if (!isQaDev(player)) {
    try { player.playSound("note.bass"); } catch {}
    player.sendMessage("§c[QA Locked] Developer-only mode. An authorised operator must run §b/function bs_qa/enable_dev§c.");
    return true;
  }
  const action = ev.id.slice("bs_qa:".length);
  if (action === "menu") { void openQaMenu(player); }
  else if (action === "place_arena") {
    const ox = Math.floor(player.location.x) - 24;
    const oy = Math.floor(player.location.y) - 1;
    const oz = Math.floor(player.location.z) + 12;
    player.setDynamicProperty(QA_ORIGIN_PROP, JSON.stringify({ x: ox, y: oy, z: oz }));
    try { player.dimension.runCommand("structure load ${QA_ARENA_STRUCTURE_ID} " + ox + " " + oy + " " + oz); } catch {}
    player.sendMessage("§a[QA Arena] Loaded at " + ox + ", " + oy + ", " + oz + ".");
  } else if (action.startsWith("tp_")) teleportToQaZone(player, action.slice(3));
  else if (action === "check_auto") runQaAutoChecks(player);
  else if (action === "report") printQaReport(player);
  else if (action === "record_fail") { void openQaRecordForm(player, ""); }
  else if (action.startsWith("preview_")) { void openQaBossPreviewMenu(player, action.slice("preview_".length)); }
  else if (action === "cleanup_previews") {
    const removed = cleanupQaPreviews(player.dimension, player.location);
    player.sendMessage("§7[QA] Removed " + removed + " preview entity/entities.");
  }
  return true;
}
`;
}

/**
 * Adds all QA `.mcstructure`, developer-gated `.mcfunction` files, and the
 * printable QA test guide + manual report template into the exported `.mcaddon` zip.
 */
export function appendQaModeAssets(zip: JSZip, blockVersion = BEDROCK_BLOCK_VERSION): string[] {
  zip.file('behavior_pack/structures/bs_qa/test_arena.mcstructure', buildQaArenaStructureBytes(blockVersion));

  const fnContents: Record<string, string> = {
    'bs_qa/enable_dev': [
      `tag @s add ${QA_DEV_TAG}`,
      'tellraw @s {"rawtext":[{"text":"§a[Hexavora QA] Developer QA Test Mode enabled. Run /function bs_qa/menu to open the hub."}]}',
    ].join('\n'),
    'bs_qa/disable_dev': [
      `kill @e[tag=${QA_PREVIEW_TAG}]`,
      `tag @s remove ${QA_DEV_TAG}`,
      'tellraw @s {"rawtext":[{"text":"§7[Hexavora QA] Developer QA Test Mode disabled & preview entities removed."}]}',
    ].join('\n'),
    'bs_qa/menu': 'scriptevent bs_qa:menu',
    'bs_qa/place_arena': 'scriptevent bs_qa:place_arena',
    'bs_qa/tp_armour': 'scriptevent bs_qa:tp_armour',
    'bs_qa/tp_movement': 'scriptevent bs_qa:tp_movement',
    'bs_qa/tp_boss': 'scriptevent bs_qa:tp_boss',
    'bs_qa/tp_lighting': 'scriptevent bs_qa:tp_lighting',
    'bs_qa/tp_multiplayer': 'scriptevent bs_qa:tp_multiplayer',
    'bs_qa/tp_ability': 'scriptevent bs_qa:tp_ability',
    'bs_qa/check_auto': 'scriptevent bs_qa:check_auto',
    'bs_qa/report': 'scriptevent bs_qa:report',
    'bs_qa/record_fail': 'scriptevent bs_qa:record_fail',
    'bs_qa/preview_kaliya': 'scriptevent bs_qa:preview_kaliya',
    'bs_qa/preview_raktabija': 'scriptevent bs_qa:preview_raktabija',
    'bs_qa/preview_mahadev': 'scriptevent bs_qa:preview_mahadev',
    'bs_qa/preview_vishnu': 'scriptevent bs_qa:preview_vishnu',
    'bs_qa/cleanup_previews': `kill @e[tag=${QA_PREVIEW_TAG}]`,
  };

  for (const [fn, content] of Object.entries(fnContents)) {
    zip.file(`behavior_pack/functions/${fn}.mcfunction`, content + '\n');
  }

  zip.file('QA_TEST_GUIDE_AND_REPORT_TEMPLATE.txt', buildQaReportTemplateText());
  return Object.keys(fnContents);
}

export function buildQaReportTemplateText(): string {
  const lines: string[] = [
    'HEXAVORA — IN-GAME QA & DEVICE VALIDATION GUIDE + REPORT TEMPLATE',
    '=================================================================',
    '',
    'Status Values:',
    '  PASS                    — successfully verified on target device',
    '  FAIL                    — problem reproduced',
    '  MANUAL CHECK REQUIRED   — cannot be verified automatically',
    '  NOT TESTED              — test was not performed',
    '',
    'Quick Start (Developer Only):',
    '  1. Import the .mcaddon and enable BOTH Behavior Pack and Resource Pack.',
    '  2. Operator enables QA mode:   /function bs_qa/enable_dev',
    '  3. Open interactive QA hub:    /function bs_qa/menu',
    '  4. Place separate QA arena:    /function bs_qa/place_arena',
    '  5. Run state-only checks:      /function bs_qa/check_auto',
    '  6. Record manual PASS/FAIL:    /function bs_qa/record_fail',
    '  7. View report summary:        /function bs_qa/report',
    '  8. Disable & clean up QA:      /function bs_qa/disable_dev',
    '',
    'Device Info:',
    '  Device / OS: ________________________',
    '  Minecraft Bedrock Version: __________',
    '  Graphics Mode (Simple/Fancy/Vibrant): ________________________',
    '  Second Client (Multiplayer): ________',
    '',
    '--- MANUAL TEST REPORT TABLE ---',
    'Test Name | Status | Entity / Item ID | Error Details | Suggested Correction',
    '--------------------------------------------------------------------------',
  ];

  const all = [
    ...QA_PLAYER_ANIM_CHECKLIST,
    ...QA_ARMOUR_CHECKLIST,
    ...QA_LIGHTING_SCENARIOS,
    ...QA_MULTIPLAYER_CHECKLIST,
  ];
  for (const item of all) {
    lines.push(`${item.name} | ${item.defaultStatus} | ${item.targetId} |  | `);
  }
  lines.push('');
  lines.push('--- BOSS ANIMATION PREVIEW CHECKLIST ---');
  for (const b of QA_BOSS_ANIM_PREVIEW_SPEC) {
    lines.push(`${b.displayName} (${b.entityId}):`);
    for (const s of b.states) {
      lines.push(`  - ${s.label} | NOT TESTED | ${b.entityId} |  | `);
    }
  }
  lines.push('');
  return lines.join('\n');
}
