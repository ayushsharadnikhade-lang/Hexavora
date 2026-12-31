import JSZip from 'jszip';
import { getCompatProfile, type GameCompatMode } from './compat';
import { sanitizeSlug } from './mcfunction';

export type NeonThemeId = 'cyber_cyan' | 'synth_magenta' | 'reactor_lime' | 'plasma_amber' | 'ultraviolet';
export type GunId = 'pulse_pistol' | 'ion_scattergun' | 'arc_rifle' | 'volt_smg' | 'rail_sniper';
export type TracerDensity = 'low' | 'balanced' | 'high';
export type ScopeId = 'iron' | 'holo' | 'tactical' | 'thermal';
export type AttachmentId = 'suppressor' | 'extended_mag' | 'laser_sight' | 'overcharge_core';
export type ImpactSurface = 'metal' | 'glass' | 'water' | 'organic' | 'stone';

export interface ScopeSpec {
  id: ScopeId;
  name: string;
  shortName: string;
  zoomLabel: string;
  fovDeg: number;
  zoomSlownessAmp: number;
  spreadMult: number;
  headshotBonus: number;
  nightVision: boolean;
  reticleGlyph: string;
  description: string;
  recipePattern: [string, string, string];
  recipeKey: Record<string, string>;
}

export interface AttachmentSpec {
  id: AttachmentId;
  name: string;
  shortName: string;
  slot: 'muzzle' | 'mag' | 'underbarrel' | 'core';
  description: string;
  damageMult: number;
  magMult: number;
  reloadTicksDelta: number;
  spreadMult: number;
  heatPerShotMult: number;
  silenced: boolean;
  hasLaserBeam: boolean;
  recipePattern: [string, string, string];
  recipeKey: Record<string, string>;
}

export interface WeaponLoadout {
  scope: ScopeId;
  attachments: AttachmentId[];
  showGlowCore?: boolean;
}

export interface EffectiveWeaponStats {
  damage: number;
  magSize: number;
  reloadTicks: number;
  spreadDeg: number;
  headshotMult: number;
  range: number;
  heatPerShot: number;
  zoomSlownessAmp: number;
  nightVision: boolean;
  silenced: boolean;
  hasLaserBeam: boolean;
  soundKey: string;
}

export interface NeonTheme {
  id: NeonThemeId;
  name: string;
  primaryHex: string;
  secondaryHex: string;
  chassisHex: string;
  chassisDarkHex: string;
  mcColorCode: string;
}

export type GunCubeRole =
  | 'chassis'
  | 'dark'
  | 'neon'
  | 'accent'
  | 'metal'
  | 'vent'
  | 'glass'
  | 'grip';

export interface GunCubeSpec {
  name: string;
  origin: [number, number, number];
  size: [number, number, number];
  role: GunCubeRole;
  /** Optional Bedrock cube rotation in degrees [rx, ry, rz]. */
  rotation?: [number, number, number];
  /** Optional pivot point [px, py, pz] used when rotation is set. */
  pivot?: [number, number, number];
}

export interface NeonWeaponSpec {
  id: GunId;
  name: string;
  shortName: string;
  role: string;
  fireMode: 'Semi-Auto' | 'Pump Spread' | '3-Round Burst' | 'Rapid Flurry' | 'Piercing Rail';
  damage: number;
  pellets: number;
  burstCount: number;
  burstIntervalTicks: number;
  magSize: number;
  cellsPerReload: number;
  reloadTicks: number;
  cooldownTicks: number;
  range: number;
  spreadDeg: number;
  headshotMult: number;
  knockback: number;
  pierceCount: number;
  scopeZoom: boolean;
  speedBonus: boolean;
  soundShoot: string;
  soundPitch: number;
  recipePattern: [string, string, string];
  recipeKey: Record<string, string>;
  cubes: GunCubeSpec[];
}

export interface NeonArsenalConfig {
  packName: string;
  themeId: NeonThemeId;
  compat: GameCompatMode;
  enableHeadshots: boolean;
  enableCrafting: boolean;
  enableScopeZoom: boolean;
  enableCustomSounds?: boolean;
  enableWorldRealism?: boolean;
  enableGlassShatter?: boolean;
  enableOverheat?: boolean;
  tracerDensity: TracerDensity;
  defaultScope?: ScopeId;
  defaultAttachments?: AttachmentId[];
}

export interface NeonArsenalAssets {
  weaponTextures: Record<GunId, Uint8Array>;
  weaponIcons: Record<GunId, Uint8Array>;
  energyCellIcon: Uint8Array;
  beamParticleBytes: Uint8Array;
  packIconBytes?: Uint8Array;
  /** Optional Armory Workbench block face textures (16×16). */
  armoryTableTextures?: {
    top: Uint8Array;
    front: Uint8Array;
    side: Uint8Array;
    bottom: Uint8Array;
  };
  /** Optional custom item icons for scope kit, scopes & attachments. */
  moduleIcons?: Record<string, Uint8Array>;
  /** Optional custom Ogg Vorbis SFX map keyed by sound name (without .ogg). */
  customSounds?: Record<string, Uint8Array>;
  /** Optional soft smoke/ring sprites for environmental FX. */
  smokeParticleBytes?: Uint8Array;
  ringParticleBytes?: Uint8Array;
  /** Optional per-theme 128×64 weapon material atlases for live in-game glow switching. */
  themeAtlases?: Partial<Record<NeonThemeId, Uint8Array>>;
  /** Optional per-theme 64×64 weapon inventory icons for live in-game glow switching. */
  themeWeaponIcons?: Partial<Record<NeonThemeId, Partial<Record<GunId, Uint8Array>>>>;
  /** Optional 64×64 icons for the Glow Core power attachment switcher and 5 glow cores. */
  glowCoreIcons?: Record<string, Uint8Array>;
}

export interface BuiltNeonArsenalAddon {
  filename: string;
  bytes: Uint8Array;
  blob: Blob;
  weaponCount: number;
  recipeCount: number;
  soundCount: number;
  particleCount: number;
  attachmentCount: number;
  glowCoreCount: number;
  hasArmoryTable: boolean;
  compat: GameCompatMode;
  commands: { id: string; name: string; itemId: string; giveCommand: string }[];
}

export const NEON_NAMESPACE = 'blocksmith';
export const ENERGY_CELL_ITEM_ID = `${NEON_NAMESPACE}:energy_cell`;
export const ARMORY_TABLE_BLOCK_ID = `${NEON_NAMESPACE}:armory_table`;
export const SCOPE_SWITCHER_ITEM_ID = `${NEON_NAMESPACE}:scope_switcher`;
export const GLOW_CORE_SWITCHER_ITEM_ID = `${NEON_NAMESPACE}:glow_core_kit`;
export const DEFAULT_GLOW_THEME_ID: NeonThemeId = 'cyber_cyan';
export const BEAM_PARTICLE_ID = `${NEON_NAMESPACE}:neon_beam`;
export const MUZZLE_PARTICLE_ID = `${NEON_NAMESPACE}:neon_muzzle`;
export const SMOKE_PARTICLE_ID = `${NEON_NAMESPACE}:neon_smoke`;
export const SPARK_PARTICLE_ID = `${NEON_NAMESPACE}:neon_spark`;
export const RING_PARTICLE_ID = `${NEON_NAMESPACE}:neon_ring`;
export const SHELL_PARTICLE_ID = `${NEON_NAMESPACE}:neon_shell`;
export const ARSENAL_ATTACHABLE_GEO_PREFIX = 'geometry.blocksmith_neon_';

/** Returns the Bedrock item identifier for a gun in a given glow theme (base ID for default Neon Tech). */
export function getWeaponVariantId(gunId: GunId, themeId: NeonThemeId): string {
  return themeId === DEFAULT_GLOW_THEME_ID
    ? `${NEON_NAMESPACE}:${gunId}`
    : `${NEON_NAMESPACE}:${gunId}_${themeId}`;
}

/** Returns the Bedrock item identifier for a craftable Neon Glow Core power attachment. */
export function getGlowCoreItemId(themeId: NeonThemeId): string {
  return `${NEON_NAMESPACE}:core_${themeId}`;
}

export const NEON_SOUND_NAMES = [
  'pulse_pistol',
  'ion_scattergun',
  'arc_rifle',
  'volt_smg',
  'rail_sniper',
  'suppressor_shot',
  'reload_start',
  'reload_done',
  'scope_toggle',
  'armory_attach',
  'hit_headshot',
  'ricochet',
  'overheat',
] as const;

export type NeonSoundName = (typeof NEON_SOUND_NAMES)[number];

export const NEON_SCOPES: ScopeSpec[] = [
  {
    id: 'iron',
    name: 'Iron Sights',
    shortName: 'Iron 1×',
    zoomLabel: '1.0×',
    fovDeg: 34,
    zoomSlownessAmp: 1,
    spreadMult: 1.0,
    headshotBonus: 0,
    nightVision: false,
    reticleGlyph: '+',
    description: 'Clean open tritium iron sights with fastest handling.',
    recipePattern: ['   ', ' I ', '   '],
    recipeKey: { I: 'minecraft:iron_ingot' },
  },
  {
    id: 'holo',
    name: 'Holo Reflex',
    shortName: 'Holo 1.25×',
    zoomLabel: '1.25×',
    fovDeg: 27,
    zoomSlownessAmp: 1,
    spreadMult: 0.85,
    headshotBonus: 0.08,
    nightVision: false,
    reticleGlyph: '◈',
    description: 'Crisp neon holographic frame for quick close-mid tracking.',
    recipePattern: [' G ', 'IPI', ' R '],
    recipeKey: {
      G: 'minecraft:glass_pane',
      I: 'minecraft:iron_ingot',
      P: 'minecraft:amethyst_shard',
      R: 'minecraft:redstone',
    },
  },
  {
    id: 'tactical',
    name: 'Tactical 2×',
    shortName: 'Tac 2×',
    zoomLabel: '2.0×',
    fovDeg: 18,
    zoomSlownessAmp: 2,
    spreadMult: 0.72,
    headshotBonus: 0.16,
    nightVision: false,
    reticleGlyph: '┼',
    description: 'Precision dual-ring ACOG optic with range ticks.',
    recipePattern: ['IGI', ' R ', 'IPI'],
    recipeKey: {
      G: 'minecraft:glass_pane',
      I: 'minecraft:iron_ingot',
      P: 'minecraft:amethyst_shard',
      R: 'minecraft:redstone',
    },
  },
  {
    id: 'thermal',
    name: 'Thermal Rail 4×',
    shortName: 'Therm 4×',
    zoomLabel: '4.0×',
    fovDeg: 10,
    zoomSlownessAmp: 4,
    spreadMult: 0.56,
    headshotBonus: 0.28,
    nightVision: true,
    reticleGlyph: '[◎]',
    description: 'Long-range night-vision thermal optic highlighting targets in the dark.',
    recipePattern: ['DPD', 'GRG', 'IPI'],
    recipeKey: {
      D: 'minecraft:diamond',
      G: 'minecraft:glass_pane',
      I: 'minecraft:iron_ingot',
      P: 'minecraft:amethyst_shard',
      R: 'minecraft:redstone',
    },
  },
];

export const NEON_SCOPE_BY_ID: Record<ScopeId, ScopeSpec> = Object.fromEntries(
  NEON_SCOPES.map((s) => [s.id, s])
) as Record<ScopeId, ScopeSpec>;

export const NEON_ATTACHMENTS: AttachmentSpec[] = [
  {
    id: 'suppressor',
    name: 'Cryo Suppressor',
    shortName: 'Silencer',
    slot: 'muzzle',
    description: 'Mutes shot sound, cuts muzzle heat by 35%, and trims recoil.',
    damageMult: 0.96,
    magMult: 1.0,
    reloadTicksDelta: 0,
    spreadMult: 0.86,
    heatPerShotMult: 0.65,
    silenced: true,
    hasLaserBeam: false,
    recipePattern: ['III', 'CRC', 'III'],
    recipeKey: {
      I: 'minecraft:iron_ingot',
      C: 'minecraft:copper_ingot',
      R: 'minecraft:redstone',
    },
  },
  {
    id: 'extended_mag',
    name: 'Extended Capacitor',
    shortName: 'Ext Mag',
    slot: 'mag',
    description: 'Boosts magazine capacity by +50% with glowing dual cell stack.',
    damageMult: 1.0,
    magMult: 1.5,
    reloadTicksDelta: 4,
    spreadMult: 1.0,
    heatPerShotMult: 1.0,
    silenced: false,
    hasLaserBeam: false,
    recipePattern: [' G ', 'CRC', 'IRI'],
    recipeKey: {
      I: 'minecraft:iron_ingot',
      C: 'minecraft:copper_ingot',
      G: 'minecraft:amethyst_shard',
      R: 'minecraft:redstone',
    },
  },
  {
    id: 'laser_sight',
    name: 'Neon Laser Module',
    shortName: 'Laser',
    slot: 'underbarrel',
    description: 'Projects a crisp targeting beam & tightens hip-fire spread by 25%.',
    damageMult: 1.0,
    magMult: 1.0,
    reloadTicksDelta: 0,
    spreadMult: 0.75,
    heatPerShotMult: 1.0,
    silenced: false,
    hasLaserBeam: true,
    recipePattern: ['IPI', ' R ', ' I '],
    recipeKey: {
      I: 'minecraft:iron_ingot',
      P: 'minecraft:amethyst_shard',
      R: 'minecraft:redstone',
    },
  },
  {
    id: 'overcharge_core',
    name: 'Overcharge Core',
    shortName: 'Overcharge',
    slot: 'core',
    description: 'Boosts plasma damage by +22% at the cost of +18% barrel heat.',
    damageMult: 1.22,
    magMult: 1.0,
    reloadTicksDelta: 2,
    spreadMult: 1.05,
    heatPerShotMult: 1.18,
    silenced: false,
    hasLaserBeam: false,
    recipePattern: ['PRP', 'GDG', 'PRP'],
    recipeKey: {
      D: 'minecraft:diamond',
      G: 'minecraft:amethyst_shard',
      P: 'minecraft:copper_ingot',
      R: 'minecraft:redstone',
    },
  },
];

export const NEON_ATTACHMENT_BY_ID: Record<AttachmentId, AttachmentSpec> = Object.fromEntries(
  NEON_ATTACHMENTS.map((a) => [a.id, a])
) as Record<AttachmentId, AttachmentSpec>;

export const ARMORY_TABLE_RECIPE: { pattern: [string, string, string]; key: Record<string, string> } = {
  pattern: ['IGI', 'RCR', 'IBI'],
  key: {
    I: 'minecraft:iron_ingot',
    G: 'minecraft:amethyst_shard',
    R: 'minecraft:redstone',
    C: 'minecraft:crafting_table',
    B: 'minecraft:copper_block',
  },
};

export const SCOPE_SWITCHER_RECIPE: { pattern: [string, string, string]; key: Record<string, string> } = {
  pattern: [' G ', 'PRP', ' I '],
  key: {
    G: 'minecraft:glass_pane',
    P: 'minecraft:amethyst_shard',
    R: 'minecraft:redstone',
    I: 'minecraft:iron_ingot',
  },
};

export const GLOW_CORE_SWITCHER_RECIPE: { pattern: [string, string, string]; key: Record<string, string> } = {
  pattern: ['PGP', 'RDR', ' I '],
  key: {
    P: 'minecraft:amethyst_shard',
    G: 'minecraft:glowstone_dust',
    R: 'minecraft:redstone',
    D: 'minecraft:diamond',
    I: 'minecraft:iron_ingot',
  },
};

export const GLOW_CORE_RECIPES: Record<
  NeonThemeId,
  { pattern: [string, string, string]; key: Record<string, string> }
> = {
  cyber_cyan: {
    pattern: [' G ', 'DRD', ' I '],
    key: { G: 'minecraft:glowstone_dust', D: 'minecraft:cyan_dye', R: 'minecraft:redstone', I: 'minecraft:iron_ingot' },
  },
  synth_magenta: {
    pattern: [' G ', 'DRD', ' I '],
    key: { G: 'minecraft:glowstone_dust', D: 'minecraft:magenta_dye', R: 'minecraft:redstone', I: 'minecraft:iron_ingot' },
  },
  reactor_lime: {
    pattern: [' G ', 'DRD', ' I '],
    key: { G: 'minecraft:glowstone_dust', D: 'minecraft:lime_dye', R: 'minecraft:redstone', I: 'minecraft:iron_ingot' },
  },
  plasma_amber: {
    pattern: [' G ', 'DRD', ' I '],
    key: { G: 'minecraft:glowstone_dust', D: 'minecraft:orange_dye', R: 'minecraft:redstone', I: 'minecraft:iron_ingot' },
  },
  ultraviolet: {
    pattern: [' G ', 'DRD', ' I '],
    key: { G: 'minecraft:glowstone_dust', D: 'minecraft:purple_dye', R: 'minecraft:redstone', I: 'minecraft:iron_ingot' },
  },
};

export const NEON_THEMES: NeonTheme[] = [
  {
    id: 'cyber_cyan',
    name: 'Neon Tech',
    primaryHex: '#00E8FF',
    secondaryHex: '#B44CFF',
    chassisHex: '#253044',
    chassisDarkHex: '#0B1220',
    mcColorCode: '§b',
  },
  {
    id: 'synth_magenta',
    name: 'Synthwave',
    primaryHex: '#FF2E93',
    secondaryHex: '#00E5FF',
    chassisHex: '#231A2E',
    chassisDarkHex: '#120C18',
    mcColorCode: '§d',
  },
  {
    id: 'reactor_lime',
    name: 'Reactor Lime',
    primaryHex: '#39FF14',
    secondaryHex: '#00F5D4',
    chassisHex: '#1B2620',
    chassisDarkHex: '#0D1410',
    mcColorCode: '§a',
  },
  {
    id: 'plasma_amber',
    name: 'Plasma Amber',
    primaryHex: '#FF9F1C',
    secondaryHex: '#FF2E63',
    chassisHex: '#28201B',
    chassisDarkHex: '#14100D',
    mcColorCode: '§6',
  },
  {
    id: 'ultraviolet',
    name: 'Ultraviolet',
    primaryHex: '#B84DFF',
    secondaryHex: '#00F0FF',
    chassisHex: '#1F1B2C',
    chassisDarkHex: '#0F0D18',
    mcColorCode: '§5',
  },
];

export const NEON_THEME_BY_ID: Record<NeonThemeId, NeonTheme> = Object.fromEntries(
  NEON_THEMES.map((t) => [t.id, t])
) as Record<NeonThemeId, NeonTheme>;

/**
 * Tight, balanced 5-gun NEON TECH sci-fi + neon roster matching the custom poster:
 * - Electric cyan primary + violet-purple secondary + brushed steel & deep navy gunmetal
 * - Quad-barrel Ion Scattergun, curved ribbed Arc Rifle mag, Volt SMG vertical gills + thumbhole grip,
 *   Rail Sniper violet front plasma slot + twin-vent muzzle brake + cyan Z-chevron, Pulse Pistol beveled silver slide
 */
export const NEON_WEAPONS: NeonWeaponSpec[] = [
  {
    id: 'pulse_pistol',
    name: 'Pulse Pistol',
    shortName: 'Pistol',
    role: 'Fast semi-auto energy sidearm',
    fireMode: 'Semi-Auto',
    damage: 6,
    pellets: 1,
    burstCount: 1,
    burstIntervalTicks: 0,
    magSize: 12,
    cellsPerReload: 1,
    reloadTicks: 20,
    cooldownTicks: 5,
    range: 42,
    spreadDeg: 0.7,
    headshotMult: 1.6,
    knockback: 0.12,
    pierceCount: 1,
    scopeZoom: false,
    speedBonus: false,
    soundShoot: 'random.orb',
    soundPitch: 1.55,
    recipePattern: ['IGI', ' RG', '  I'],
    recipeKey: {
      I: 'minecraft:iron_ingot',
      G: 'minecraft:amethyst_shard',
      R: 'minecraft:redstone',
    },
    cubes: [
      // Swept grip with signature L-shaped cyan side stripe + violet butt-cap
      { name: 'grip_core', origin: [-1.05, -0.4, 1.0], size: [2.1, 5.1, 2.75], role: 'grip', rotation: [-16, 0, 0], pivot: [0, 4.4, 2.5] },
      { name: 'grip_backstrap', origin: [-0.95, 0.2, 3.3], size: [1.9, 4.2, 0.7], role: 'dark', rotation: [-16, 0, 0], pivot: [0, 4.4, 2.5] },
      { name: 'grip_stripe_v', origin: [-1.18, 0.4, 2.25], size: [2.36, 3.2, 0.42], role: 'neon', rotation: [-16, 0, 0], pivot: [0, 4.4, 2.5] },
      { name: 'grip_stripe_h', origin: [-1.18, 0.0, 1.05], size: [2.36, 0.42, 1.9], role: 'neon', rotation: [-16, 0, 0], pivot: [0, 4.4, 2.5] },
      { name: 'mag_base', origin: [-1.22, -0.85, 0.85], size: [2.44, 0.85, 3.1], role: 'dark', rotation: [-16, 0, 0], pivot: [0, 4.4, 2.5] },
      { name: 'mag_violet_rim', origin: [-1.26, -1.12, 0.9], size: [2.52, 0.42, 3.0], role: 'accent', rotation: [-16, 0, 0], pivot: [0, 4.4, 2.5] },
      // Squared trigger guard + trigger
      { name: 'guard_low', origin: [-0.62, 2.35, -2.1], size: [1.24, 0.55, 3.6], role: 'metal' },
      { name: 'guard_front', origin: [-0.62, 2.35, -2.35], size: [1.24, 1.9, 0.58], role: 'metal' },
      { name: 'trigger', origin: [-0.25, 2.95, -0.2], size: [0.5, 1.2, 0.45], role: 'accent', rotation: [-20, 0, 0], pivot: [0, 4.1, -0.1] },
      // Lower navy frame + violet under-slide accent trim + front rail
      { name: 'frame', origin: [-1.35, 4.0, -6.2], size: [2.7, 1.75, 10.0], role: 'dark' },
      { name: 'beavertail', origin: [-1.25, 4.55, 3.2], size: [2.5, 1.25, 1.75], role: 'metal' },
      { name: 'under_rail_trim_l', origin: [-1.42, 5.15, -6.0], size: [0.22, 0.45, 7.6], role: 'accent' },
      { name: 'under_rail_trim_r', origin: [1.2, 5.15, -6.0], size: [0.22, 0.45, 7.6], role: 'accent' },
      { name: 'front_dust_cover', origin: [-1.15, 3.25, -6.5], size: [2.3, 1.0, 4.4], role: 'chassis' },
      { name: 'front_rail_glow', origin: [-0.6, 3.45, -6.7], size: [1.2, 0.48, 0.5], role: 'neon' },
      // Chunky brushed-silver beveled upper slide + long electric cyan energy bar + violet rear collar
      { name: 'slide_core', origin: [-1.52, 5.55, -7.8], size: [3.04, 2.25, 11.7], role: 'chassis' },
      { name: 'slide_silver_l', origin: [-1.62, 6.9, -7.4], size: [0.32, 0.9, 9.2], role: 'metal' },
      { name: 'slide_silver_r', origin: [1.3, 6.9, -7.4], size: [0.32, 0.9, 9.2], role: 'metal' },
      { name: 'slide_top', origin: [-1.22, 7.65, -7.2], size: [2.44, 0.55, 10.6], role: 'metal' },
      { name: 'slide_top_glow', origin: [-0.36, 8.05, -6.2], size: [0.72, 0.24, 5.4], role: 'neon' },
      { name: 'energy_channel_l', origin: [-1.66, 6.08, -7.0], size: [0.24, 0.68, 8.6], role: 'neon' },
      { name: 'energy_channel_r', origin: [1.42, 6.08, -7.0], size: [0.24, 0.68, 8.6], role: 'neon' },
      { name: 'rear_collar', origin: [-1.58, 5.65, 2.2], size: [3.16, 2.15, 2.0], role: 'dark' },
      { name: 'rear_violet_l', origin: [-1.66, 6.25, 2.4], size: [0.22, 1.35, 1.5], role: 'accent' },
      { name: 'rear_violet_r', origin: [1.44, 6.25, 2.4], size: [0.22, 1.35, 1.5], role: 'accent' },
      // Delta badge frame above grip
      { name: 'badge_plate', origin: [-1.58, 4.9, 0.45], size: [3.16, 1.55, 1.65], role: 'dark' },
      // Chamfered muzzle housing + glowing recessed cyan emitter lens
      { name: 'muzzle_frame', origin: [-1.42, 5.05, -8.5], size: [2.84, 2.55, 1.0], role: 'metal' },
      { name: 'muzzle_bore', origin: [-1.05, 5.4, -8.62], size: [2.1, 1.85, 0.3], role: 'dark' },
      { name: 'muzzle_lens', origin: [-0.72, 5.7, -8.72], size: [1.44, 1.25, 0.4], role: 'neon' },
      // Sleek low-profile iron sights (swap to Holo/Tac/Thermal when equipped)
      { name: 'sight_front', origin: [-0.36, 8.15, -7.1], size: [0.72, 0.55, 0.75], role: 'neon' },
      { name: 'sight_rear_l', origin: [-0.95, 8.15, 2.7], size: [0.46, 0.55, 0.8], role: 'accent' },
      { name: 'sight_rear_r', origin: [0.49, 8.15, 2.7], size: [0.46, 0.55, 0.8], role: 'accent' },
    ],
  },
  {
    id: 'ion_scattergun',
    name: 'Ion Scattergun',
    shortName: 'Shotgun',
    role: 'Close-range 6-pellet plasma blast',
    fireMode: 'Pump Spread',
    damage: 4,
    pellets: 6,
    burstCount: 1,
    burstIntervalTicks: 0,
    magSize: 6,
    cellsPerReload: 2,
    reloadTicks: 34,
    cooldownTicks: 16,
    range: 18,
    spreadDeg: 6.8,
    headshotMult: 1.45,
    knockback: 0.42,
    pierceCount: 1,
    scopeZoom: false,
    speedBonus: false,
    soundShoot: 'random.explode',
    soundPitch: 1.85,
    recipePattern: ['IIG', 'RRI', 'I  '],
    recipeKey: {
      I: 'minecraft:iron_ingot',
      G: 'minecraft:amethyst_shard',
      R: 'minecraft:redstone',
    },
    cubes: [
      // Sleek hollow triangular skeleton stock (violet/cyan framed)
      { name: 'stock_upper', origin: [-1.25, 5.5, 4.3], size: [2.5, 1.45, 7.6], role: 'chassis' },
      { name: 'stock_upper_trim', origin: [-1.32, 6.7, 5.2], size: [2.64, 0.42, 6.2], role: 'accent' },
      { name: 'stock_lower_strut', origin: [-1.1, 1.9, 4.4], size: [2.2, 0.95, 7.5], role: 'dark', rotation: [15, 0, 0], pivot: [0, 2.38, 11.7] },
      { name: 'stock_glow_strut', origin: [-1.2, 2.4, 5.5], size: [2.4, 0.4, 5.2], role: 'neon', rotation: [15, 0, 0], pivot: [0, 2.38, 11.7] },
      { name: 'stock_mid_rib', origin: [-1.05, 3.65, 7.9], size: [2.1, 2.3, 0.9], role: 'metal', rotation: [12, 0, 0], pivot: [0, 5.8, 8.2] },
      { name: 'recoil_pad', origin: [-1.45, 1.65, 11.5], size: [2.9, 5.55, 1.2], role: 'grip' },
      { name: 'recoil_violet_trim', origin: [-1.52, 2.0, 11.2], size: [3.04, 4.85, 0.42], role: 'accent' },
      // Pistol grip + trigger guard
      { name: 'grip', origin: [-0.98, 0.1, 2.1], size: [1.96, 4.4, 2.4], role: 'grip', rotation: [-18, 0, 0], pivot: [0, 4.1, 3.1] },
      { name: 'grip_cap', origin: [-1.08, -0.15, 2.0], size: [2.16, 0.55, 2.6], role: 'accent', rotation: [-18, 0, 0], pivot: [0, 4.1, 3.1] },
      { name: 'guard_low', origin: [-0.62, 2.25, -0.8], size: [1.24, 0.55, 3.3], role: 'metal' },
      { name: 'guard_front', origin: [-0.62, 2.25, -0.8], size: [1.24, 1.75, 0.52], role: 'metal' },
      { name: 'trigger', origin: [-0.24, 2.9, 1.15], size: [0.48, 1.05, 0.45], role: 'accent', rotation: [-18, 0, 0], pivot: [0, 3.8, 1.15] },
      // Heavy armored receiver + violet crown + glowing delta badge plate
      { name: 'receiver', origin: [-2.05, 3.85, -4.4], size: [4.1, 4.25, 9.0], role: 'chassis' },
      { name: 'receiver_violet_crown', origin: [-1.8, 7.95, -4.0], size: [3.6, 0.65, 8.2], role: 'accent' },
      { name: 'receiver_top_rail', origin: [-1.15, 8.5, -3.5], size: [2.3, 0.42, 7.4], role: 'metal' },
      { name: 'badge_plate', origin: [-2.22, 5.05, -0.4], size: [4.44, 2.1, 2.6], role: 'dark' },
      { name: 'lower_violet_fin_l', origin: [-2.18, 3.9, -3.8], size: [0.35, 1.15, 3.8], role: 'accent' },
      { name: 'lower_violet_fin_r', origin: [1.83, 3.9, -3.8], size: [0.35, 1.15, 3.8], role: 'accent' },
      // Heavy upper plasma energy side slabs running forward
      { name: 'shroud_core', origin: [-2.0, 5.2, -13.6], size: [4.0, 2.7, 9.4], role: 'dark' },
      { name: 'shroud_top', origin: [-1.65, 7.8, -13.8], size: [3.3, 0.65, 9.8], role: 'metal' },
      { name: 'side_slab_neon_l', origin: [-2.18, 5.95, -13.0], size: [0.3, 1.15, 8.4], role: 'neon' },
      { name: 'side_slab_neon_r', origin: [1.88, 5.95, -13.0], size: [0.3, 1.15, 8.4], role: 'neon' },
      // Signature 2×2 QUAD-BARREL cluster muzzle + dark recessed bores
      { name: 'barrel_tl', origin: [-1.75, 6.25, -15.3], size: [1.55, 1.55, 2.0], role: 'metal' },
      { name: 'barrel_tr', origin: [0.2, 6.25, -15.3], size: [1.55, 1.55, 2.0], role: 'metal' },
      { name: 'barrel_bl', origin: [-1.75, 4.4, -15.3], size: [1.55, 1.55, 2.0], role: 'metal' },
      { name: 'barrel_br', origin: [0.2, 4.4, -15.3], size: [1.55, 1.55, 2.0], role: 'metal' },
      { name: 'bore_tl', origin: [-1.42, 6.58, -15.42], size: [0.9, 0.9, 0.3], role: 'dark' },
      { name: 'bore_tr', origin: [0.52, 6.58, -15.42], size: [0.9, 0.9, 0.3], role: 'dark' },
      { name: 'bore_bl', origin: [-1.42, 4.72, -15.42], size: [0.9, 0.9, 0.3], role: 'dark' },
      { name: 'bore_br', origin: [0.52, 4.72, -15.42], size: [0.9, 0.9, 0.3], role: 'dark' },
      { name: 'quad_collar_violet', origin: [-1.92, 6.95, -14.2], size: [3.84, 0.85, 0.65], role: 'accent' },
      // Lower glowing cyan plasma tube + chunky pump foregrip with 3 angled glowing cyan gills
      { name: 'plasma_tube', origin: [-0.95, 2.85, -14.5], size: [1.9, 1.5, 9.8], role: 'dark' },
      { name: 'plasma_tube_tip', origin: [-0.72, 3.05, -14.75], size: [1.44, 1.1, 0.55], role: 'neon' },
      { name: 'pump_grip', origin: [-1.95, 2.55, -11.4], size: [3.9, 2.15, 6.4], role: 'grip' },
      { name: 'pump_gill_1', origin: [-2.12, 2.95, -10.5], size: [4.24, 1.1, 0.72], role: 'neon', rotation: [18, 0, 0], pivot: [0, 3.5, -10.1] },
      { name: 'pump_gill_2', origin: [-2.12, 2.95, -8.8], size: [4.24, 1.1, 0.72], role: 'neon', rotation: [18, 0, 0], pivot: [0, 3.5, -8.4] },
      { name: 'pump_gill_3', origin: [-2.12, 2.95, -7.1], size: [4.24, 1.1, 0.72], role: 'neon', rotation: [18, 0, 0], pivot: [0, 3.5, -6.7] },
      // Low front tactical bead
      { name: 'front_post', origin: [-0.5, 8.38, -13.3], size: [1.0, 0.6, 0.8], role: 'neon' },
    ],
  },
  {
    id: 'arc_rifle',
    name: 'Arc Rifle',
    shortName: 'Rifle',
    role: 'Balanced 3-round neon burst rifle',
    fireMode: '3-Round Burst',
    damage: 5,
    pellets: 1,
    burstCount: 3,
    burstIntervalTicks: 2,
    magSize: 24,
    cellsPerReload: 2,
    reloadTicks: 30,
    cooldownTicks: 10,
    range: 56,
    spreadDeg: 1.4,
    headshotMult: 1.65,
    knockback: 0.16,
    pierceCount: 1,
    scopeZoom: false,
    speedBonus: false,
    soundShoot: 'fire.ignite',
    soundPitch: 1.7,
    recipePattern: [' GI', 'RII', 'IC '],
    recipeKey: {
      I: 'minecraft:iron_ingot',
      G: 'minecraft:amethyst_shard',
      R: 'minecraft:redstone',
      C: 'minecraft:copper_ingot',
    },
    cubes: [
      // Skeletonized A-frame triangular stock with glowing cyan/violet rails
      { name: 'stock_upper', origin: [-1.15, 5.45, 4.9], size: [2.3, 1.35, 6.8], role: 'chassis' },
      { name: 'stock_upper_neon', origin: [-1.22, 6.45, 5.3], size: [2.44, 0.42, 6.0], role: 'neon' },
      { name: 'stock_lower', origin: [-1.0, 2.15, 4.8], size: [2.0, 0.9, 6.9], role: 'dark', rotation: [15, 0, 0], pivot: [0, 2.6, 11.5] },
      { name: 'stock_lower_violet', origin: [-1.08, 2.6, 5.8], size: [2.16, 0.36, 4.9], role: 'accent', rotation: [15, 0, 0], pivot: [0, 2.6, 11.5] },
      { name: 'stock_mid_rib', origin: [-0.95, 3.7, 8.2], size: [1.9, 2.1, 0.85], role: 'metal', rotation: [14, 0, 0], pivot: [0, 5.6, 8.4] },
      { name: 'stock_pad', origin: [-1.32, 2.1, 11.4], size: [2.64, 4.9, 1.0], role: 'grip' },
      // Swept pistol grip + trigger guard
      { name: 'grip', origin: [-0.92, 0.1, 2.4], size: [1.84, 4.2, 2.2], role: 'grip', rotation: [-18, 0, 0], pivot: [0, 3.8, 3.3] },
      { name: 'grip_trim', origin: [-1.0, 0.0, 2.35], size: [2.0, 0.5, 2.35], role: 'accent', rotation: [-18, 0, 0], pivot: [0, 3.8, 3.3] },
      { name: 'guard_low', origin: [-0.55, 2.2, -0.5], size: [1.1, 0.5, 3.1], role: 'metal' },
      { name: 'guard_front', origin: [-0.55, 2.2, -0.5], size: [1.1, 1.75, 0.48], role: 'metal' },
      { name: 'trigger', origin: [-0.22, 2.8, 1.25], size: [0.44, 1.0, 0.4], role: 'accent', rotation: [-20, 0, 0], pivot: [0, 3.7, 1.25] },
      // Distinctive curved ribbed cyan/violet magazine (two angled segments!)
      { name: 'mag_well', origin: [-1.3, 3.05, -3.5], size: [2.6, 1.5, 3.2], role: 'dark' },
      { name: 'mag_seg_top', origin: [-1.08, 1.0, -3.25], size: [2.16, 2.4, 2.65], role: 'dark', rotation: [10, 0, 0], pivot: [0, 3.3, -2.0] },
      { name: 'mag_seg_bot', origin: [-1.05, -0.95, -3.55], size: [2.1, 2.45, 2.6], role: 'chassis', rotation: [20, 0, 0], pivot: [0, 1.2, -2.4] },
      { name: 'mag_rib_cyan', origin: [-1.18, -0.35, -3.05], size: [2.36, 1.95, 0.65], role: 'neon', rotation: [20, 0, 0], pivot: [0, 1.2, -2.4] },
      { name: 'mag_rib_violet', origin: [-1.18, 1.4, -2.55], size: [2.36, 1.75, 0.55], role: 'accent', rotation: [10, 0, 0], pivot: [0, 3.3, -2.0] },
      { name: 'mag_base_cap', origin: [-1.15, -1.2, -3.7], size: [2.3, 0.48, 2.85], role: 'neon', rotation: [20, 0, 0], pivot: [0, 1.2, -2.4] },
      // Armored receiver + delta badge plate + violet angled collar
      { name: 'receiver', origin: [-1.55, 3.9, -5.1], size: [3.1, 3.6, 10.6], role: 'chassis' },
      { name: 'badge_plate', origin: [-1.72, 4.75, -0.7], size: [3.44, 1.95, 2.4], role: 'dark' },
      { name: 'receiver_violet_l', origin: [-1.7, 6.4, -2.5], size: [0.28, 0.65, 6.8], role: 'accent' },
      { name: 'receiver_violet_r', origin: [1.42, 6.4, -2.5], size: [0.28, 0.65, 6.8], role: 'accent' },
      // Slotted cyan forend handguard + cooling vents
      { name: 'handguard', origin: [-1.45, 4.25, -12.6], size: [2.9, 3.05, 7.8], role: 'chassis' },
      { name: 'handguard_cyan_l', origin: [-1.62, 5.25, -11.9], size: [0.24, 0.9, 6.2], role: 'neon' },
      { name: 'handguard_cyan_r', origin: [1.38, 5.25, -11.9], size: [0.24, 0.9, 6.2], role: 'neon' },
      { name: 'vent_l', origin: [-1.58, 4.45, -10.8], size: [0.18, 0.65, 4.4], role: 'vent' },
      { name: 'vent_r', origin: [1.4, 4.45, -10.8], size: [0.18, 0.65, 4.4], role: 'vent' },
      { name: 'neon_spine', origin: [-0.65, 7.3, -12.2], size: [1.3, 0.55, 16.4], role: 'neon' },
      { name: 'top_rail', origin: [-0.98, 7.8, -11.4], size: [1.96, 0.42, 15.0], role: 'metal' },
      // Brushed steel muzzle cylinder tipped with glowing cyan ring
      { name: 'barrel_core', origin: [-0.88, 5.05, -16.4], size: [1.76, 1.55, 4.2], role: 'metal' },
      { name: 'muzzle_ring_cyan', origin: [-1.02, 4.92, -16.8], size: [2.04, 1.82, 0.72], role: 'neon' },
      { name: 'muzzle_bore', origin: [-0.56, 5.38, -16.95], size: [1.12, 0.9, 0.28], role: 'dark' },
      // Compact tube scope matching poster (cyan front/rear rings)
      { name: 'optic_mount_f', origin: [-0.8, 8.2, -3.0], size: [1.6, 0.8, 0.9], role: 'dark' },
      { name: 'optic_mount_r', origin: [-0.8, 8.2, 0.8], size: [1.6, 0.8, 0.9], role: 'dark' },
      { name: 'optic_tube', origin: [-1.0, 8.95, -4.0], size: [2.0, 1.85, 6.2], role: 'chassis' },
      { name: 'optic_ring_f', origin: [-1.14, 8.82, -4.2], size: [2.28, 2.1, 0.65], role: 'neon' },
      { name: 'optic_ring_r', origin: [-1.12, 8.85, 1.85], size: [2.24, 2.05, 0.55], role: 'accent' },
      { name: 'optic_lens', origin: [-0.82, 9.15, -4.32], size: [1.64, 1.45, 0.25], role: 'glass' },
    ],
  },
  {
    id: 'volt_smg',
    name: 'Volt SMG',
    shortName: 'SMG',
    role: 'Ultra-fast run-and-gun flurry',
    fireMode: 'Rapid Flurry',
    damage: 3.5,
    pellets: 1,
    burstCount: 4,
    burstIntervalTicks: 1,
    magSize: 32,
    cellsPerReload: 2,
    reloadTicks: 24,
    cooldownTicks: 7,
    range: 34,
    spreadDeg: 2.9,
    headshotMult: 1.5,
    knockback: 0.08,
    pierceCount: 1,
    scopeZoom: false,
    speedBonus: true,
    soundShoot: 'random.click',
    soundPitch: 1.9,
    recipePattern: ['CI ', 'RGI', ' I '],
    recipeKey: {
      I: 'minecraft:iron_ingot',
      G: 'minecraft:amethyst_shard',
      R: 'minecraft:redstone',
      C: 'minecraft:copper_ingot',
    },
    cubes: [
      // Compact hollow triangle folding stock
      { name: 'brace_bar_top', origin: [-0.95, 5.4, 4.3], size: [1.9, 0.95, 5.4], role: 'chassis' },
      { name: 'brace_top_neon', origin: [-1.02, 6.18, 4.6], size: [2.04, 0.34, 4.8], role: 'neon' },
      { name: 'brace_bar_low', origin: [-0.92, 2.4, 4.3], size: [1.84, 0.8, 5.3], role: 'dark', rotation: [14, 0, 0], pivot: [0, 2.8, 9.4] },
      { name: 'brace_pad', origin: [-1.22, 2.35, 9.3], size: [2.44, 4.2, 0.95], role: 'grip' },
      { name: 'brace_pad_trim', origin: [-1.28, 2.65, 9.05], size: [2.56, 3.55, 0.38], role: 'accent' },
      // Angled grip + knuckle guard
      { name: 'grip', origin: [-0.9, 0.15, 2.2], size: [1.8, 4.0, 2.1], role: 'grip', rotation: [-18, 0, 0], pivot: [0, 3.7, 3.0] },
      { name: 'grip_violet_cap', origin: [-0.98, 0.0, 2.1], size: [1.96, 0.45, 2.25], role: 'accent', rotation: [-18, 0, 0], pivot: [0, 3.7, 3.0] },
      { name: 'knuckle_guard', origin: [-0.62, 1.95, -0.4], size: [1.24, 0.55, 2.9], role: 'metal' },
      { name: 'guard_front', origin: [-0.62, 1.95, -0.4], size: [1.24, 1.85, 0.48], role: 'metal' },
      // Chunky SMG receiver + continuous top cyan strip + delta badge
      { name: 'body', origin: [-1.62, 3.65, -5.8], size: [3.24, 3.8, 10.4], role: 'chassis' },
      { name: 'top_cyan_strip', origin: [-0.95, 7.32, -7.8], size: [1.9, 0.46, 11.8], role: 'neon' },
      { name: 'top_rail', origin: [-1.1, 7.72, -1.6], size: [2.2, 0.35, 5.4], role: 'metal' },
      { name: 'badge_plate', origin: [-1.78, 4.75, -1.2], size: [3.56, 1.9, 2.4], role: 'dark' },
      // Signature 3 VERTICAL VIOLET COOLING GILLS on both sides of front shroud!
      { name: 'shroud', origin: [-1.45, 4.0, -9.2], size: [2.9, 3.35, 3.8], role: 'dark' },
      { name: 'gill_1', origin: [-1.62, 4.85, -8.3], size: [3.24, 1.7, 0.46], role: 'accent', rotation: [10, 0, 0], pivot: [0, 5.7, -8.0] },
      { name: 'gill_2', origin: [-1.62, 4.85, -7.3], size: [3.24, 1.7, 0.46], role: 'accent', rotation: [10, 0, 0], pivot: [0, 5.7, -7.0] },
      { name: 'gill_3', origin: [-1.62, 4.85, -6.3], size: [3.24, 1.7, 0.46], role: 'accent', rotation: [10, 0, 0], pivot: [0, 5.7, -6.0] },
      // Tight C-clamp angled thumbhole foregrip wrapping back into the frame!
      { name: 'foregrip_front', origin: [-0.95, 0.85, -8.0], size: [1.9, 3.35, 1.55], role: 'grip', rotation: [18, 0, 0], pivot: [0, 4.1, -7.3] },
      { name: 'foregrip_bridge', origin: [-0.9, 0.72, -8.3], size: [1.8, 0.82, 4.7], role: 'dark' },
      { name: 'foregrip_cyan_edge', origin: [-1.04, 1.25, -8.1], size: [2.08, 2.2, 0.38], role: 'neon', rotation: [18, 0, 0], pivot: [0, 4.1, -7.3] },
      // Chunky forward-angled cyan-footed magazine
      { name: 'mag_well', origin: [-1.25, 2.8, -4.4], size: [2.5, 1.4, 2.9], role: 'dark' },
      { name: 'mag_body', origin: [-1.1, -0.35, -4.3], size: [2.2, 3.45, 2.5], role: 'dark', rotation: [14, 0, 0], pivot: [0, 3.1, -3.0] },
      { name: 'mag_side_glow', origin: [-1.22, 0.45, -3.85], size: [2.44, 2.1, 0.72], role: 'neon', rotation: [14, 0, 0], pivot: [0, 3.1, -3.0] },
      { name: 'mag_foot', origin: [-1.28, -0.68, -4.5], size: [2.56, 0.6, 2.9], role: 'neon', rotation: [14, 0, 0], pivot: [0, 3.1, -3.0] },
      // Stubby cyan-tipped glowing barrel nozzle
      { name: 'barrel_base', origin: [-1.02, 4.85, -10.8], size: [2.04, 1.65, 1.9], role: 'metal' },
      { name: 'muzzle_cyan_tip', origin: [-0.88, 5.0, -11.9], size: [1.76, 1.35, 1.3], role: 'neon' },
      { name: 'muzzle_bore', origin: [-0.52, 5.34, -12.02], size: [1.04, 0.68, 0.28], role: 'dark' },
      // Low-profile boxy reflex sight hood with bright violet rim
      { name: 'optic_base', origin: [-1.05, 8.0, -0.2], size: [2.1, 0.48, 3.0], role: 'dark' },
      { name: 'optic_wall_l', origin: [-1.15, 8.45, 0.0], size: [0.3, 1.35, 2.6], role: 'chassis' },
      { name: 'optic_wall_r', origin: [0.85, 8.45, 0.0], size: [0.3, 1.35, 2.6], role: 'chassis' },
      { name: 'optic_roof', origin: [-1.18, 9.65, 0.0], size: [2.36, 0.36, 2.6], role: 'accent' },
      { name: 'optic_glass', origin: [-0.85, 8.5, 0.4], size: [1.7, 1.15, 0.25], role: 'glass' },
      { name: 'optic_dot', origin: [-0.24, 8.95, 0.72], size: [0.48, 0.42, 0.2], role: 'neon' },
    ],
  },
  {
    id: 'rail_sniper',
    name: 'Rail Sniper',
    shortName: 'Sniper',
    role: 'Long-range piercing railgun + zoom',
    fireMode: 'Piercing Rail',
    damage: 20,
    pellets: 1,
    burstCount: 1,
    burstIntervalTicks: 0,
    magSize: 4,
    cellsPerReload: 3,
    reloadTicks: 42,
    cooldownTicks: 26,
    range: 92,
    spreadDeg: 0.1,
    headshotMult: 1.75,
    knockback: 0.55,
    pierceCount: 3,
    scopeZoom: true,
    speedBonus: false,
    soundShoot: 'mob.warden.sonic_boom',
    soundPitch: 1.9,
    recipePattern: ['DGG', 'IRI', 'I  '],
    recipeKey: {
      D: 'minecraft:diamond',
      I: 'minecraft:iron_ingot',
      G: 'minecraft:amethyst_shard',
      R: 'minecraft:redstone',
    },
    cubes: [
      // Sleek hollow triangular sniper stock with cyan/violet trim
      { name: 'stock_upper', origin: [-1.2, 5.15, 5.1], size: [2.4, 1.65, 7.6], role: 'chassis' },
      { name: 'stock_upper_cyan', origin: [-1.32, 6.2, 5.6], size: [2.64, 0.48, 6.6], role: 'neon' },
      { name: 'stock_lower', origin: [-1.05, 1.85, 5.1], size: [2.1, 0.95, 7.6], role: 'dark', rotation: [14, 0, 0], pivot: [0, 2.3, 12.5] },
      { name: 'stock_lower_violet', origin: [-1.14, 2.35, 6.0], size: [2.28, 0.36, 5.8], role: 'accent', rotation: [14, 0, 0], pivot: [0, 2.3, 12.5] },
      { name: 'stock_mid_rib', origin: [-1.0, 3.25, 8.8], size: [2.0, 2.3, 0.9], role: 'metal', rotation: [14, 0, 0], pivot: [0, 5.5, 9.0] },
      { name: 'buttpad', origin: [-1.42, 1.75, 12.4], size: [2.84, 5.35, 1.15], role: 'grip' },
      // Angled sniper grip + trigger guard
      { name: 'grip', origin: [-0.92, 0.1, 2.5], size: [1.84, 4.15, 2.2], role: 'grip', rotation: [-18, 0, 0], pivot: [0, 3.8, 3.4] },
      { name: 'grip_violet_rim', origin: [-1.0, -0.05, 2.45], size: [2.0, 0.48, 2.35], role: 'accent', rotation: [-18, 0, 0], pivot: [0, 3.8, 3.4] },
      { name: 'guard_low', origin: [-0.58, 2.15, -0.3], size: [1.16, 0.55, 2.9], role: 'metal' },
      { name: 'trigger', origin: [-0.22, 2.75, 1.25], size: [0.44, 1.05, 0.42], role: 'accent', rotation: [-20, 0, 0], pivot: [0, 3.7, 1.25] },
      // Armored core receiver + sweeping cyan Z-chevron strip down to magwell + delta badge
      { name: 'receiver', origin: [-1.62, 3.7, -5.8], size: [3.24, 3.65, 11.2], role: 'chassis' },
      { name: 'badge_plate', origin: [-1.78, 4.6, -1.2], size: [3.56, 2.15, 2.7], role: 'dark' },
      { name: 'magwell', origin: [-1.32, 1.9, -4.6], size: [2.64, 2.1, 3.8], role: 'dark' },
      { name: 'chevron_top', origin: [-1.78, 5.25, -12.8], size: [3.56, 0.65, 8.8], role: 'neon' },
      { name: 'chevron_drop', origin: [-1.78, 2.75, -4.6], size: [3.56, 3.05, 0.62], role: 'neon', rotation: [34, 0, 0], pivot: [0, 5.6, -4.2] },
      { name: 'chevron_mag_lip', origin: [-1.42, 2.45, -4.65], size: [2.84, 0.55, 3.2], role: 'neon' },
      { name: 'chevron_violet_hi', origin: [-1.72, 6.75, -5.6], size: [3.44, 0.48, 9.6], role: 'accent' },
      // Ultra-long continuous railgun barrel with VIOLET FRONT PLASMA SLOT!
      { name: 'rail_top', origin: [-1.15, 6.2, -21.2], size: [2.3, 1.15, 15.8], role: 'metal' },
      { name: 'rail_low', origin: [-1.15, 4.0, -21.2], size: [2.3, 1.1, 15.8], role: 'chassis' },
      { name: 'barrel_spine_dark', origin: [-1.22, 5.05, -20.8], size: [2.44, 1.18, 8.0], role: 'dark' },
      // Signature front glowing VIOLET plasma rail slot!
      { name: 'plasma_front_core', origin: [-1.32, 5.1, -20.2], size: [2.64, 1.08, 6.6], role: 'accent' },
      // Blocky muzzle brake with TWIN VERTICAL CYAN VENT SLOTS
      { name: 'muzzle_brake', origin: [-1.52, 4.15, -23.6], size: [3.04, 3.1, 2.8], role: 'dark' },
      { name: 'muzzle_cap', origin: [-1.62, 4.35, -24.1], size: [3.24, 2.7, 0.65], role: 'metal' },
      { name: 'muzzle_vent_1', origin: [-1.66, 4.75, -22.9], size: [3.32, 1.9, 0.46], role: 'neon' },
      { name: 'muzzle_vent_2', origin: [-1.66, 4.75, -21.95], size: [3.32, 1.9, 0.46], role: 'neon' },
      { name: 'muzzle_bore', origin: [-0.82, 4.95, -24.22], size: [1.64, 1.5, 0.3], role: 'dark' },
      // High-mounted bi-colored tactical scope (BRIGHT CYAN front bell + violet rear eyepiece)
      { name: 'scope_mount_f', origin: [-0.85, 7.25, -4.0], size: [1.7, 1.15, 1.0], role: 'dark' },
      { name: 'scope_mount_r', origin: [-0.85, 7.25, 1.2], size: [1.7, 1.15, 1.0], role: 'dark' },
      { name: 'scope_tube', origin: [-1.1, 8.2, -4.6], size: [2.2, 2.15, 7.8], role: 'dark' },
      { name: 'scope_bell_cyan', origin: [-1.42, 7.88, -7.2], size: [2.84, 2.8, 2.9], role: 'neon' },
      { name: 'scope_bell_ring', origin: [-1.52, 7.8, -5.0], size: [3.04, 2.95, 0.55], role: 'metal' },
      { name: 'scope_lens_f', origin: [-1.18, 8.1, -7.36], size: [2.36, 2.36, 0.32], role: 'glass' },
      { name: 'scope_rear_violet', origin: [-1.25, 8.05, 2.3], size: [2.5, 2.45, 0.9], role: 'accent' },
      { name: 'scope_turret', origin: [-0.65, 10.25, -1.6], size: [1.3, 0.72, 1.3], role: 'metal' },
    ],
  },
];

export const NEON_WEAPON_BY_ID: Record<GunId, NeonWeaponSpec> = Object.fromEntries(
  NEON_WEAPONS.map((w) => [w.id, w])
) as Record<GunId, NeonWeaponSpec>;

export const DEFAULT_NEON_ARSENAL_CONFIG: NeonArsenalConfig = {
  packName: 'Neon Pulse Arsenal',
  themeId: 'cyber_cyan',
  compat: 'universal',
  enableHeadshots: true,
  enableCrafting: true,
  enableScopeZoom: true,
  enableCustomSounds: true,
  enableWorldRealism: true,
  enableGlassShatter: false,
  enableOverheat: true,
  tracerDensity: 'balanced',
  defaultScope: 'iron',
  defaultAttachments: [],
};

function deterministicUuid(seedText: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < seedText.length; i++) {
    const ch = seedText.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193);
    h2 = Math.imul(h2 ^ (ch + i * 29), 0x85ebca6b);
  }
  const hex = (n: number, len: number) => (n >>> 0).toString(16).padStart(len, '0').slice(-len);
  return `${hex(h1, 8)}-${hex(h2, 4)}-4${hex(h1 ^ h2, 3)}-8${hex((h1 >>> 5) ^ h2, 3)}-${hex(h1 * 37, 6)}${hex(h2 * 17, 6)}`;
}

function makeUuid(seedText: string): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
  } catch {
    // Fallback below
  }
  return deterministicUuid(seedText);
}

/** Converts #RRGGBB to normalized RGB tuple [0..1, 0..1, 0..1] for Bedrock Molang particles. */
export function hexToNormalizedRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) {
    return [0, 0.94, 1];
  }
  return [
    Number((r / 255).toFixed(3)),
    Number((g / 255).toFixed(3)),
    Number((b / 255).toFixed(3)),
  ];
}

/** Pure headshot test: upper 28% of a target entity's estimated bounding height. */
export function isHeadshotHit(
  hitY: number,
  entityBaseY: number,
  entityHeight = 1.8
): boolean {
  const threshold = entityBaseY + Math.max(0.5, entityHeight) * 0.72;
  return hitY >= threshold;
}

/** Builds a clean Unicode neon ammo bar for the mobile action bar HUD. */
export function formatAmmoBar(current: number, max: number, barSegments = 10): string {
  const safeMax = Math.max(1, max);
  const clamped = Math.max(0, Math.min(safeMax, Math.round(current)));
  const filled = Math.round((clamped / safeMax) * barSegments);
  return '■'.repeat(filled) + '□'.repeat(Math.max(0, barSegments - filled));
}

/** Deterministic angular spread helper for raycast pellet/burst dispersion tests. */
export function computeSpreadDirection(
  baseDir: { x: number; y: number; z: number },
  yawOffsetDeg: number,
  pitchOffsetDeg: number
): { x: number; y: number; z: number } {
  const len = Math.hypot(baseDir.x, baseDir.y, baseDir.z) || 1;
  const nx = baseDir.x / len;
  const ny = baseDir.y / len;
  const nz = baseDir.z / len;

  const yawRad = (yawOffsetDeg * Math.PI) / 180;
  const pitchRad = (pitchOffsetDeg * Math.PI) / 180;

  // Rotate slightly around world Y for yaw offset
  const cosY = Math.cos(yawRad);
  const sinY = Math.sin(yawRad);
  const rx = nx * cosY - nz * sinY;
  const rz = nx * sinY + nz * cosY;

  const outX = rx;
  const outY = ny + Math.sin(pitchRad);
  const outZ = rz;
  const outLen = Math.hypot(outX, outY, outZ) || 1;
  return { x: outX / outLen, y: outY / outLen, z: outZ / outLen };
}

/** Smooth realistic distance falloff (Rail Sniper holds full punch to 92m; shotgun rewards close range). */
export function computeFalloffDamage(
  baseDamage: number,
  distance: number,
  range: number
): number {
  const safeRange = Math.max(4, range);
  const ratio = Math.max(0, Math.min(1, distance / safeRange));
  // Full damage through first 40% of range, smoothly fades down to 48% at max range
  if (ratio <= 0.4) return Number(baseDamage.toFixed(2));
  const t = (ratio - 0.4) / 0.6;
  const mult = 1 - t * 0.52;
  return Number((baseDamage * mult).toFixed(2));
}

/** Barrel heat accumulation clamped cleanly to [0..100]. */
export function computeHeatLevel(currentHeat: number, addHeat: number, maxHeat = 100): number {
  return Math.max(0, Math.min(maxHeat, Number((currentHeat + addHeat).toFixed(1))));
}

/** Classifies a hit Minecraft block ID into a realistic surface material for sparks/sound FX. */
export function classifyImpactSurface(blockTypeId: string): ImpactSurface {
  const id = blockTypeId.toLowerCase();
  if (id.includes('water') || id.includes('bubble')) return 'water';
  if (id.includes('glass') || id.includes('ice') || id.includes('lantern')) return 'glass';
  if (
    id.includes('iron') ||
    id.includes('copper') ||
    id.includes('gold') ||
    id.includes('netherite') ||
    id.includes('anvil') ||
    id.includes('chain') ||
    id.includes('metal')
  ) {
    return 'metal';
  }
  if (
    id.includes('wood') ||
    id.includes('plank') ||
    id.includes('log') ||
    id.includes('leaves') ||
    id.includes('grass') ||
    id.includes('dirt') ||
    id.includes('moss') ||
    id.includes('wool')
  ) {
    return 'organic';
  }
  return 'stone';
}

/** Pure stat calculator combining base weapon stats + equipped scope + installed attachments. */
export function computeEffectiveWeaponStats(
  weapon: NeonWeaponSpec,
  loadout: WeaponLoadout
): EffectiveWeaponStats {
  const scope = NEON_SCOPE_BY_ID[loadout.scope] ?? NEON_SCOPES[0];
  let dmgMult = 1.0;
  let magMult = 1.0;
  let reloadDelta = 0;
  let spreadMult = scope.spreadMult;
  let heatMult = 1.0;
  let silenced = false;
  let hasLaserBeam = false;

  for (const aid of loadout.attachments) {
    const a = NEON_ATTACHMENT_BY_ID[aid];
    if (!a) continue;
    dmgMult *= a.damageMult;
    magMult *= a.magMult;
    reloadDelta += a.reloadTicksDelta;
    spreadMult *= a.spreadMult;
    heatMult *= a.heatPerShotMult;
    if (a.silenced) silenced = true;
    if (a.hasLaserBeam) hasLaserBeam = true;
  }

  const baseHeat =
    weapon.id === 'rail_sniper' ? 32 : weapon.id === 'ion_scattergun' ? 24 : weapon.id === 'volt_smg' ? 7 : weapon.id === 'arc_rifle' ? 11 : 13;

  return {
    damage: Number((weapon.damage * dmgMult).toFixed(1)),
    magSize: Math.max(2, Math.round(weapon.magSize * magMult)),
    reloadTicks: Math.max(12, weapon.reloadTicks + reloadDelta),
    spreadDeg: Number((weapon.spreadDeg * spreadMult).toFixed(2)),
    headshotMult: Number((weapon.headshotMult + scope.headshotBonus).toFixed(2)),
    range: scope.id === 'thermal' ? Math.round(weapon.range * 1.25) : scope.id === 'tactical' ? Math.round(weapon.range * 1.12) : weapon.range,
    heatPerShot: Number((baseHeat * heatMult).toFixed(1)),
    zoomSlownessAmp: weapon.scopeZoom ? Math.max(scope.zoomSlownessAmp, 3) : scope.zoomSlownessAmp,
    nightVision: scope.nightVision,
    silenced,
    hasLaserBeam,
    soundKey: silenced ? 'suppressor_shot' : weapon.id,
  };
}

/**
 * Returns the full sculpted 3D cube list for a weapon PLUS any physically mounted
 * scope upgrade & attachments (suppressor, extended mag, laser pod, overcharge fins).
 * Shared verbatim by both the Three.js 3D viewer and the 2D Blueprint renderer!
 */
export function buildWeaponLoadoutCubes(
  weapon: NeonWeaponSpec,
  loadout: WeaponLoadout
): GunCubeSpec[] {
  const baseCubes = [...weapon.cubes];
  let minZ = Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let muzzleY = 5.6;
  let topRailY = 7.8;

  for (const c of weapon.cubes) {
    if (c.origin[2] < minZ) {
      minZ = c.origin[2];
      muzzleY = c.origin[1] + c.size[1] * 0.5;
    }
    minY = Math.min(minY, c.origin[1]);
    maxY = Math.max(maxY, c.origin[1] + c.size[1]);
    if (c.origin[2] >= -6 && c.origin[2] <= 2 && c.origin[1] + c.size[1] > topRailY && !c.name.includes('optic') && !c.name.includes('scope') && !c.name.includes('sight')) {
      topRailY = c.origin[1] + c.size[1];
    }
  }

  // Fallback top rail height aligned to upper receiver
  const opticAnchorY = weapon.id === 'rail_sniper' ? 7.3 : weapon.id === 'arc_rifle' ? 8.15 : weapon.id === 'ion_scattergun' ? 8.85 : weapon.id === 'volt_smg' ? 8.0 : 8.1;
  const opticAnchorZ = weapon.id === 'rail_sniper' ? -1.8 : weapon.id === 'arc_rifle' ? -1.2 : weapon.id === 'ion_scattergun' ? -0.8 : weapon.id === 'volt_smg' ? 1.0 : 0.4;
  const barrelY = weapon.id === 'rail_sniper' ? 5.7 : weapon.id === 'ion_scattergun' ? 6.1 : weapon.id === 'arc_rifle' ? 5.82 : weapon.id === 'volt_smg' ? 5.65 : muzzleY;

  // Swap mounted scope housing when player equips Holo / Tactical 2x / Thermal 4x
  if (loadout.scope !== 'iron') {
    const filtered = baseCubes.filter(
      (c) =>
        !c.name.startsWith('optic_') &&
        !c.name.startsWith('scope_') &&
        !c.name.startsWith('rangefinder')
    );
    baseCubes.length = 0;
    baseCubes.push(...filtered);

    if (loadout.scope === 'holo') {
      baseCubes.push(
        { name: 'att_holo_base', origin: [-1.1, opticAnchorY, opticAnchorZ - 2.0], size: [2.2, 0.45, 4.0], role: 'dark' },
        { name: 'att_holo_l', origin: [-1.15, opticAnchorY + 0.4, opticAnchorZ - 1.6], size: [0.3, 1.45, 3.0], role: 'chassis' },
        { name: 'att_holo_r', origin: [0.85, opticAnchorY + 0.4, opticAnchorZ - 1.6], size: [0.3, 1.45, 3.0], role: 'chassis' },
        { name: 'att_holo_top', origin: [-1.15, opticAnchorY + 1.75, opticAnchorZ - 1.6], size: [2.3, 0.3, 3.0], role: 'metal' },
        { name: 'att_holo_glass', origin: [-0.85, opticAnchorY + 0.45, opticAnchorZ - 1.0], size: [1.7, 1.3, 0.2], role: 'glass' },
        { name: 'att_holo_dot', origin: [-0.2, opticAnchorY + 0.95, opticAnchorZ - 0.8], size: [0.4, 0.4, 0.2], role: 'neon' }
      );
    } else if (loadout.scope === 'tactical') {
      baseCubes.push(
        { name: 'att_tac_mount', origin: [-0.95, opticAnchorY, opticAnchorZ - 2.4], size: [1.9, 0.7, 5.2], role: 'dark' },
        { name: 'att_tac_tube', origin: [-1.05, opticAnchorY + 0.65, opticAnchorZ - 3.0], size: [2.1, 1.9, 6.2], role: 'chassis' },
        { name: 'att_tac_bell', origin: [-1.25, opticAnchorY + 0.45, opticAnchorZ - 4.4], size: [2.5, 2.3, 1.8], role: 'metal' },
        { name: 'att_tac_ring_f', origin: [-1.32, opticAnchorY + 0.4, opticAnchorZ - 4.1], size: [2.64, 2.4, 0.38], role: 'accent' },
        { name: 'att_tac_ring_r', origin: [-1.12, opticAnchorY + 0.6, opticAnchorZ + 2.8], size: [2.24, 2.0, 0.38], role: 'neon' },
        { name: 'att_tac_lens', origin: [-1.0, opticAnchorY + 0.7, opticAnchorZ - 4.55], size: [2.0, 1.8, 0.25], role: 'glass' }
      );
    } else if (loadout.scope === 'thermal') {
      baseCubes.push(
        { name: 'att_thm_mount_f', origin: [-0.95, opticAnchorY, opticAnchorZ - 2.8], size: [1.9, 0.85, 1.2], role: 'dark' },
        { name: 'att_thm_mount_r', origin: [-0.95, opticAnchorY, opticAnchorZ + 1.8], size: [1.9, 0.85, 1.2], role: 'dark' },
        { name: 'att_thm_body', origin: [-1.3, opticAnchorY + 0.75, opticAnchorZ - 4.2], size: [2.6, 2.45, 7.6], role: 'chassis' },
        { name: 'att_thm_hood', origin: [-1.6, opticAnchorY + 0.45, opticAnchorZ - 6.8], size: [3.2, 3.05, 3.0], role: 'dark' },
        { name: 'att_thm_ring_f', origin: [-1.68, opticAnchorY + 0.4, opticAnchorZ - 6.5], size: [3.36, 3.15, 0.45], role: 'accent' },
        { name: 'att_thm_ring_r', origin: [-1.38, opticAnchorY + 0.7, opticAnchorZ + 3.0], size: [2.76, 2.55, 0.45], role: 'neon' },
        { name: 'att_thm_lens', origin: [-1.32, opticAnchorY + 0.75, opticAnchorZ - 7.0], size: [2.64, 2.45, 0.3], role: 'glass' },
        { name: 'att_thm_pod', origin: [1.3, opticAnchorY + 1.0, opticAnchorZ - 2.8], size: [1.1, 1.2, 3.6], role: 'metal' },
        { name: 'att_thm_eye', origin: [1.45, opticAnchorY + 1.25, opticAnchorZ - 3.15], size: [0.8, 0.7, 0.4], role: 'accent' }
      );
    }
  }

  // Cryo Suppressor extending cleanly from muzzle
  if (loadout.attachments.includes('suppressor')) {
    const supLen = weapon.id === 'rail_sniper' ? 5.8 : weapon.id === 'pulse_pistol' ? 4.4 : 5.0;
    const supR = weapon.id === 'ion_scattergun' ? 1.75 : 1.15;
    baseCubes.push(
      { name: 'att_sup_collar', origin: [-supR, barrelY - supR, minZ - 0.8], size: [supR * 2, supR * 2, 1.0], role: 'metal' },
      { name: 'att_sup_body', origin: [-supR * 0.92, barrelY - supR * 0.92, minZ - supLen], size: [supR * 1.84, supR * 1.84, supLen - 0.6], role: 'dark' },
      { name: 'att_sup_vent', origin: [-supR * 0.96, barrelY - 0.4, minZ - supLen + 1.1], size: [supR * 1.92, 0.8, supLen - 2.2], role: 'vent' },
      { name: 'att_sup_ring', origin: [-supR * 0.98, barrelY - supR * 0.98, minZ - supLen + 0.3], size: [supR * 1.96, supR * 1.96, 0.45], role: 'neon' }
    );
  }

  // Extended glowing plasma capacitor mag under receiver
  if (loadout.attachments.includes('extended_mag')) {
    const magZ = weapon.id === 'pulse_pistol' ? 0.6 : weapon.id === 'ion_scattergun' ? -2.2 : -2.9;
    const magTop = weapon.id === 'pulse_pistol' ? 1.6 : 2.6;
    baseCubes.push(
      { name: 'att_extmag_body', origin: [-1.4, magTop - 4.0, magZ - 1.5], size: [2.8, 4.2, 3.0], role: 'dark' },
      { name: 'att_extmag_core_l', origin: [-1.52, magTop - 3.4, magZ - 0.8], size: [0.22, 3.1, 1.6], role: 'neon' },
      { name: 'att_extmag_core_r', origin: [1.3, magTop - 3.4, magZ - 0.8], size: [0.22, 3.1, 1.6], role: 'neon' },
      { name: 'att_extmag_foot', origin: [-1.55, magTop - 4.4, magZ - 1.75], size: [3.1, 0.65, 3.5], role: 'accent' }
    );
  }

  // Under-barrel Neon Laser Sight Emitter Pod
  if (loadout.attachments.includes('laser_sight')) {
    const lasZ = Math.min(-4.2, minZ + 3.2);
    const lasY =
      weapon.id === 'pulse_pistol'
        ? 2.8
        : weapon.id === 'arc_rifle'
          ? 3.85
          : weapon.id === 'ion_scattergun'
            ? 2.45
            : weapon.id === 'rail_sniper'
              ? 3.65
              : 3.55;
    baseCubes.push(
      { name: 'att_laser_pod', origin: [-0.85, lasY - 0.55, lasZ - 1.6], size: [1.7, 1.1, 3.2], role: 'dark' },
      { name: 'att_laser_clamp', origin: [-1.05, lasY - 0.1, lasZ - 0.6], size: [2.1, 0.95, 1.2], role: 'metal' },
      { name: 'att_laser_lens', origin: [-0.45, lasY - 0.35, lasZ - 1.85], size: [0.9, 0.7, 0.3], role: 'accent' }
    );
  }

  // Overcharge Core Plasma Cooling Fins on both sides of receiver
  if (loadout.attachments.includes('overcharge_core')) {
    const finY = weapon.id === 'pulse_pistol' ? 6.0 : 5.4;
    const finZ = -2.2;
    baseCubes.push(
      { name: 'att_ov_fin_l', origin: [-2.45, finY - 0.7, finZ - 2.6], size: [0.9, 1.4, 5.2], role: 'chassis' },
      { name: 'att_ov_fin_r', origin: [1.55, finY - 0.7, finZ - 2.6], size: [0.9, 1.4, 5.2], role: 'chassis' },
      { name: 'att_ov_core_l', origin: [-2.6, finY - 0.35, finZ - 2.2], size: [0.26, 0.7, 4.4], role: 'accent' },
      { name: 'att_ov_core_r', origin: [2.34, finY - 0.35, finZ - 2.2], size: [0.26, 0.7, 4.4], role: 'accent' }
    );
  }

  // Side-mounted Neon Glow Power Core pod (lights up with the active Neon/Synthwave/Reactor/Plasma/Ultraviolet core!)
  if (loadout.showGlowCore !== false) {
    const coreY = weapon.id === 'pulse_pistol' ? 5.65 : weapon.id === 'ion_scattergun' ? 6.1 : 5.7;
    const coreZ = weapon.id === 'pulse_pistol' ? -3.4 : weapon.id === 'volt_smg' ? -3.5 : -4.4;
    const coreX = weapon.id === 'ion_scattergun' ? 2.1 : weapon.id === 'pulse_pistol' ? 1.55 : 1.65;
    baseCubes.push(
      { name: 'att_glowcore_housing', origin: [coreX, coreY - 0.65, coreZ - 1.15], size: [0.68, 1.3, 2.3], role: 'dark' },
      { name: 'att_glowcore_cap_f', origin: [coreX - 0.04, coreY - 0.72, coreZ - 1.35], size: [0.76, 1.44, 0.38], role: 'metal' },
      { name: 'att_glowcore_cap_r', origin: [coreX - 0.04, coreY - 0.72, coreZ + 0.98], size: [0.76, 1.44, 0.38], role: 'metal' },
      { name: 'att_glowcore_crystal', origin: [coreX + 0.24, coreY - 0.42, coreZ - 0.85], size: [0.52, 0.84, 1.7], role: 'neon' },
      { name: 'att_glowcore_ring', origin: [coreX + 0.32, coreY - 0.5, coreZ - 0.22], size: [0.48, 1.0, 0.44], role: 'accent' }
    );
  }

  void topRailY;
  void minY;
  void maxY;
  return baseCubes;
}

/**
 * Generates a Bedrock 1.12.0 attachable 3D model geometry for a weapon.
 * Uses a 128×64 (4×2 tiles of 32×32) sci-fi material atlas so every role
 * (chassis, dark, neon, accent, metal, vent, glass, grip) gets distinct panel-lined detail!
 */
export function buildWeaponGeometry(weapon: NeonWeaponSpec) {
  const uvByRole: Record<GunCubeRole, { uv: [number, number]; uv_size: [number, number] }> = {
    chassis: { uv: [0, 0], uv_size: [32, 32] },
    dark: { uv: [32, 0], uv_size: [32, 32] },
    neon: { uv: [64, 0], uv_size: [32, 32] },
    accent: { uv: [96, 0], uv_size: [32, 32] },
    metal: { uv: [0, 32], uv_size: [32, 32] },
    vent: { uv: [32, 32], uv_size: [32, 32] },
    glass: { uv: [64, 32], uv_size: [32, 32] },
    grip: { uv: [96, 32], uv_size: [32, 32] },
  };

  return {
    format_version: '1.12.0',
    'minecraft:geometry': [
      {
        description: {
          identifier: `${ARSENAL_ATTACHABLE_GEO_PREFIX}${weapon.id}`,
          texture_width: 128,
          texture_height: 64,
          visible_bounds_width: 3.5,
          visible_bounds_height: 2.2,
          visible_bounds_offset: [0, 0.5, 0],
        },
        bones: [
          {
            name: 'rightItem',
            pivot: [0, 0, 0],
            cubes: weapon.cubes.map((c) => {
              const mapped = uvByRole[c.role];
              const entry: Record<string, unknown> = {
                origin: c.origin,
                size: c.size,
                uv: {
                  north: mapped,
                  south: mapped,
                  east: mapped,
                  west: mapped,
                  up: mapped,
                  down: mapped,
                },
              };
              if (c.rotation) {
                entry.rotation = c.rotation;
                entry.pivot = c.pivot ?? [
                  c.origin[0] + c.size[0] * 0.5,
                  c.origin[1] + c.size[1] * 0.5,
                  c.origin[2] + c.size[2] * 0.5,
                ];
              }
              return entry;
            }),
          },
        ],
      },
    ],
  };
}

/**
 * Generates attachable animations for first-person and third-person views
 * WITHOUT touching or overwriting `player.json` (zero conflict with Actions & Stuff!).
 */
export function buildWeaponAttachableAnimations() {
  return {
    format_version: '1.8.0',
    animations: {
      'animation.blocksmith_neon_gun.first_person': {
        loop: true,
        bones: {
          rightItem: {
            position: [1.5, 4.5, -2.5],
            rotation: [82, 0, 0],
            scale: 0.72,
          },
        },
      },
      'animation.blocksmith_neon_gun.third_person': {
        loop: true,
        bones: {
          rightItem: {
            position: [-0.5, 2.5, -1.0],
            rotation: [90, 0, 0],
            scale: 0.68,
          },
        },
      },
    },
  };
}

export function buildWeaponAttachableJson(
  weapon: NeonWeaponSpec,
  options?: { itemId?: string; texturePath?: string }
) {
  return {
    format_version: '1.10.0',
    'minecraft:attachable': {
      description: {
        identifier: options?.itemId ?? `${NEON_NAMESPACE}:${weapon.id}`,
        materials: {
          default: 'entity_alphatest',
          enchanted: 'entity_alphatest_glint',
        },
        textures: {
          default: options?.texturePath ?? `textures/entity/blocksmith_neon_${weapon.id}`,
        },
        geometry: {
          default: `${ARSENAL_ATTACHABLE_GEO_PREFIX}${weapon.id}`,
        },
        animations: {
          first_person: 'animation.blocksmith_neon_gun.first_person',
          third_person: 'animation.blocksmith_neon_gun.third_person',
        },
        scripts: {
          animate: [
            { first_person: 'context.is_first_person == 1.0' },
            { third_person: 'context.is_first_person == 0.0' },
          ],
        },
        render_controllers: ['controller.render.default'],
      },
    },
  };
}

export function buildNeonParticleJson(
  identifier: string,
  texturePath: string,
  options: {
    maxLifetime: number;
    defaultSize: number;
    speed?: number;
    gravity?: number;
    fadeOut?: boolean;
    facing?: 'rotate_xyz' | 'emitter_transform_xz';
  }
) {
  const sizeExpr = options.fadeOut
    ? `variable.size ?? ${options.defaultSize}`
    : `variable.size ?? ${options.defaultSize}`;
  return {
    format_version: '1.10.0',
    particle_effect: {
      description: {
        identifier,
        basic_render_parameters: {
          material: 'particles_alpha',
          texture: texturePath,
        },
      },
      components: {
        'minecraft:emitter_rate_instant': { num_particles: 1 },
        'minecraft:emitter_lifetime_once': { active_time: Math.max(0.08, options.maxLifetime * 0.6) },
        'minecraft:emitter_shape_point': { offset: [0, 0, 0] },
        'minecraft:particle_lifetime_expression': { max_lifetime: options.maxLifetime },
        'minecraft:particle_initial_speed': options.speed ?? 0,
        ...(options.gravity
          ? {
              'minecraft:particle_motion_dynamic': {
                linear_acceleration: [0, options.gravity, 0],
              },
            }
          : {}),
        'minecraft:particle_appearance_billboard': {
          size: [sizeExpr, sizeExpr],
          facing_camera_mode: options.facing ?? 'rotate_xyz',
          uv: {
            texture_width: 16,
            texture_height: 16,
            uv: [0, 0],
            uv_size: [16, 16],
          },
        },
        'minecraft:particle_appearance_tinting': {
          color: [
            'variable.color.r ?? 0.0',
            'variable.color.g ?? 0.94',
            'variable.color.b ?? 1.0',
            options.fadeOut === false
              ? '1.0'
              : '1.0 - (variable.particle_age / variable.particle_lifetime)',
          ],
        },
      },
    },
  };
}

export function buildArmoryTableBlockJson(compat?: GameCompatMode) {
  const formatVersion = compat === 'bedrock121' ? '1.21.0' : '1.20.80';
  return {
    format_version: formatVersion,
    'minecraft:block': {
      description: {
        identifier: ARMORY_TABLE_BLOCK_ID,
        menu_category: {
          category: 'construction',
        },
      },
      components: {
        'minecraft:display_name': 'Neon Armory Workbench',
        'minecraft:destructible_by_mining': { seconds_to_destroy: 1.5 },
        'minecraft:destructible_by_explosion': { explosion_resistance: 8 },
        'minecraft:light_emission': 7,
        'minecraft:map_color': '#0E1F2E',
        'minecraft:material_instances': {
          '*': { texture: 'blocksmith_armory_side', render_method: 'opaque' },
          up: { texture: 'blocksmith_armory_top', render_method: 'opaque' },
          down: { texture: 'blocksmith_armory_bottom', render_method: 'opaque' },
          north: { texture: 'blocksmith_armory_front', render_method: 'opaque' },
        },
      },
    },
  };
}

export function buildSimpleModuleItemJson(
  identifier: string,
  displayName: string,
  iconKey: string,
  compat?: GameCompatMode
) {
  const formatVersion = compat === 'bedrock121' ? '1.21.0' : '1.20.80';
  return {
    format_version: formatVersion,
    'minecraft:item': {
      description: {
        identifier,
        menu_category: {
          category: 'equipment',
        },
      },
      components: {
        'minecraft:icon': iconKey,
        'minecraft:display_name': {
          value: displayName,
        },
        'minecraft:max_stack_size': 16,
        'minecraft:hand_equipped': false,
      },
    },
  };
}

export function buildWeaponItemJson(
  weapon: NeonWeaponSpec,
  compat?: GameCompatMode,
  options?: { itemId?: string; iconKey?: string; displayName?: string; hiddenInCreative?: boolean }
) {
  const formatVersion = compat === 'bedrock121' ? '1.21.0' : '1.20.80';
  return {
    format_version: formatVersion,
    'minecraft:item': {
      description: {
        identifier: options?.itemId ?? `${NEON_NAMESPACE}:${weapon.id}`,
        menu_category: {
          category: options?.hiddenInCreative ? 'none' : 'equipment',
        },
      },
      components: {
        'minecraft:icon': options?.iconKey ?? `blocksmith_neon_${weapon.id}`,
        'minecraft:display_name': {
          value: options?.displayName ?? weapon.name,
        },
        'minecraft:max_stack_size': 1,
        'minecraft:hand_equipped': true,
        'minecraft:cooldown': {
          category: `blocksmith_${weapon.id}`,
          duration: Number((weapon.cooldownTicks / 20).toFixed(2)),
        },
      },
    },
  };
}

export function buildEnergyCellItemJson(compat?: GameCompatMode) {
  const formatVersion = compat === 'bedrock121' ? '1.21.0' : '1.20.80';
  return {
    format_version: formatVersion,
    'minecraft:item': {
      description: {
        identifier: ENERGY_CELL_ITEM_ID,
        menu_category: {
          category: 'items',
        },
      },
      components: {
        'minecraft:icon': 'blocksmith_neon_energy_cell',
        'minecraft:display_name': {
          value: 'Neon Energy Cell',
        },
        'minecraft:max_stack_size': 64,
        'minecraft:hand_equipped': false,
      },
    },
  };
}

export function buildShapedRecipeJson(
  identifier: string,
  pattern: [string, string, string],
  key: Record<string, string>,
  resultItem: string,
  resultCount: number
) {
  const firstUnlockItem = Object.values(key)[0] ?? 'minecraft:iron_ingot';
  return {
    format_version: '1.20.0',
    'minecraft:recipe_shaped': {
      description: {
        identifier,
      },
      tags: ['crafting_table'],
      pattern,
      key: Object.fromEntries(Object.entries(key).map(([k, item]) => [k, { item }])),
      unlock: [{ item: firstUnlockItem }],
      result: {
        item: resultItem,
        count: resultCount,
      },
    },
  };
}

export function buildSoundDefinitionsJson(useCustomSounds: boolean) {
  const defs: Record<string, { category: string; sounds: Array<{ name: string; volume?: number }> }> = {};
  if (useCustomSounds) {
    for (const s of NEON_SOUND_NAMES) {
      defs[`blocksmith.neon.${s}`] = {
        category: s === 'overheat' || s === 'ricochet' ? 'ambient' : 'player',
        sounds: [{ name: `sounds/blocksmith_neon/${s}`, volume: s === 'rail_sniper' ? 1.0 : 0.85 }],
      };
    }
  }
  return {
    format_version: '1.14.0',
    sound_definitions: defs,
  };
}

/**
 * Generates the mobile-first, non-experimental `@minecraft/server` combat script with:
 * - Scope switching (`Iron` / `Holo 1.25×` / `Tac 2×` / `Thermal 4×`) + night-vision thermal ADS + HUD reticle
 * - Armory Workbench (`blocksmith:armory_table`) for installing attachments, cycling scopes & crafting Energy Cells
 * - Custom Ogg Vorbis SFX per gun + suppressor mute + reload/scope/attach/headshot/ricochet/overheat sounds
 * - Realistic environmental FX: surface-aware wall impact sparks/steam/glass crack, shell casings, shockwave rings, barrel heat smoke
 * - Realistic gunplay: distance damage falloff, crouch stability, overheat cooldown, low-ammo ping
 */
export function buildNeonArsenalScriptJs(config: NeonArsenalConfig): string {
  const defaultTheme = NEON_THEME_BY_ID[config.themeId] ?? NEON_THEMES[0];

  const glowThemeMap = Object.fromEntries(
    NEON_THEMES.map((t) => [
      t.id,
      {
        id: t.id,
        name: t.name,
        colorCode: t.mcColorCode,
        primaryHex: t.primaryHex,
        secondaryHex: t.secondaryHex,
        primaryRgb: hexToNormalizedRgb(t.primaryHex),
        secondaryRgb: hexToNormalizedRgb(t.secondaryHex),
      },
    ])
  );
  const glowCoreItemMap = Object.fromEntries(
    NEON_THEMES.map((t) => [getGlowCoreItemId(t.id), t.id])
  );

  const stepSize = config.tracerDensity === 'high' ? 1.1 : config.tracerDensity === 'low' ? 3.2 : 1.9;
  const maxParticlesPerShot = config.tracerDensity === 'high' ? 42 : config.tracerDensity === 'low' ? 14 : 24;

  const enableCustomSounds = config.enableCustomSounds !== false;
  const enableWorldRealism = config.enableWorldRealism !== false;
  const enableGlassShatter = Boolean(config.enableGlassShatter);
  const enableOverheat = config.enableOverheat !== false;
  const defaultScope: ScopeId = config.defaultScope ?? 'iron';
  const defaultAtts: AttachmentId[] = config.defaultAttachments ?? [];

  const weaponMap: Record<string, Record<string, unknown>> = {};
  for (const w of NEON_WEAPONS) {
    const baseHeat =
      w.id === 'rail_sniper' ? 32 : w.id === 'ion_scattergun' ? 24 : w.id === 'volt_smg' ? 7 : w.id === 'arc_rifle' ? 11 : 13;
    for (const t of NEON_THEMES) {
      const variantId = getWeaponVariantId(w.id, t.id);
      weaponMap[variantId] = {
        id: w.id,
        itemId: variantId,
        themeId: t.id,
        name: w.name,
        damage: w.damage,
        pellets: w.pellets,
        burstCount: w.burstCount,
        burstIntervalTicks: w.burstIntervalTicks,
        magSize: w.magSize,
        cellsPerReload: w.cellsPerReload,
        reloadTicks: w.reloadTicks,
        cooldownTicks: w.cooldownTicks,
        range: w.range,
        spreadDeg: w.spreadDeg,
        headshotMult: w.headshotMult,
        knockback: w.knockback,
        pierceCount: w.pierceCount,
        scopeZoom: w.scopeZoom,
        speedBonus: w.speedBonus,
        soundShoot: w.soundShoot,
        soundPitch: w.soundPitch,
        baseHeat,
      };
    }
  }

  const scopeMap = Object.fromEntries(
    NEON_SCOPES.map((s) => [
      s.id,
      {
        id: s.id,
        name: s.name,
        shortName: s.shortName,
        zoomLabel: s.zoomLabel,
        zoomSlownessAmp: s.zoomSlownessAmp,
        spreadMult: s.spreadMult,
        headshotBonus: s.headshotBonus,
        nightVision: s.nightVision,
        reticleGlyph: s.reticleGlyph,
      },
    ])
  );

  const attachmentMap = Object.fromEntries(
    NEON_ATTACHMENTS.map((a) => [
      a.id,
      {
        id: a.id,
        name: a.name,
        shortName: a.shortName,
        itemId: `${NEON_NAMESPACE}:att_${a.id}`,
        damageMult: a.damageMult,
        magMult: a.magMult,
        reloadTicksDelta: a.reloadTicksDelta,
        spreadMult: a.spreadMult,
        heatPerShotMult: a.heatPerShotMult,
        silenced: a.silenced,
      },
    ])
  );

  return `import { world, system, MolangVariableMap, EntityDamageCause, GameMode, ItemStack } from "@minecraft/server";

const WEAPONS = ${JSON.stringify(weaponMap, null, 2)};
const GLOW_THEMES = ${JSON.stringify(glowThemeMap, null, 2)};
const GLOW_ORDER = ${JSON.stringify(NEON_THEMES.map((t) => t.id))};
const GLOW_CORE_ITEMS = ${JSON.stringify(glowCoreItemMap, null, 2)};
const DEFAULT_GLOW_THEME = "${DEFAULT_GLOW_THEME_ID}";
const SELECTED_DEFAULT_THEME = "${defaultTheme.id}";
const SCOPES = ${JSON.stringify(scopeMap, null, 2)};
const SCOPE_ORDER = ${JSON.stringify(NEON_SCOPES.map((s) => s.id))};
const ATTACHMENTS = ${JSON.stringify(attachmentMap, null, 2)};

const ENERGY_CELL_ID = "${ENERGY_CELL_ITEM_ID}";
const ARMORY_TABLE_ID = "${ARMORY_TABLE_BLOCK_ID}";
const SCOPE_SWITCHER_ID = "${SCOPE_SWITCHER_ITEM_ID}";
const GLOW_CORE_SWITCHER_ID = "${GLOW_CORE_SWITCHER_ITEM_ID}";
const BEAM_PARTICLE_ID = "${BEAM_PARTICLE_ID}";
const MUZZLE_PARTICLE_ID = "${MUZZLE_PARTICLE_ID}";
const SMOKE_PARTICLE_ID = "${SMOKE_PARTICLE_ID}";
const SPARK_PARTICLE_ID = "${SPARK_PARTICLE_ID}";
const RING_PARTICLE_ID = "${RING_PARTICLE_ID}";
const SHELL_PARTICLE_ID = "${SHELL_PARTICLE_ID}";

const ENABLE_HEADSHOTS = ${config.enableHeadshots};
const ENABLE_SCOPE_ZOOM = ${config.enableScopeZoom};
const ENABLE_CUSTOM_SOUNDS = ${enableCustomSounds};
const ENABLE_WORLD_REALISM = ${enableWorldRealism};
const ENABLE_GLASS_SHATTER = ${enableGlassShatter};
const ENABLE_OVERHEAT = ${enableOverheat};
const DEFAULT_SCOPE = "${defaultScope}";
const DEFAULT_ATTACHMENTS = ${JSON.stringify(defaultAtts)};
const TRACER_STEP = ${stepSize};
const MAX_TRACERS_PER_SHOT = ${maxParticlesPerShot};

const LAST_FIRE_TICK = new Map();
const RELOADING_UNTIL = new Map();
const FALLBACK_AMMO = new Map();
const FALLBACK_SCOPE = new Map();
const FALLBACK_ATTS = new Map();
const WEAPON_HEAT = new Map();

function getThemeForSpec(spec) {
  return GLOW_THEMES[spec && spec.themeId] || GLOW_THEMES[SELECTED_DEFAULT_THEME] || GLOW_THEMES[DEFAULT_GLOW_THEME];
}

function getVariantId(baseId, themeId) {
  return themeId === DEFAULT_GLOW_THEME ? "blocksmith:" + baseId : "blocksmith:" + baseId + "_" + themeId;
}

function playSfx(target, customId, fallbackId, opts) {
  try {
    if (ENABLE_CUSTOM_SOUNDS && customId) {
      target.playSound(customId, { pitch: opts?.pitch ?? 1.0, volume: opts?.volume ?? 0.85 });
    } else if (fallbackId) {
      target.playSound(fallbackId, { pitch: opts?.pitch ?? 1.0, volume: opts?.volume ?? 0.7 });
    }
  } catch {}
}

function playDimSfx(dimension, loc, customId, fallbackId, opts) {
  try {
    if (ENABLE_CUSTOM_SOUNDS && customId) {
      dimension.playSound(customId, loc, { pitch: opts?.pitch ?? 1.0, volume: opts?.volume ?? 0.85 });
    } else if (fallbackId) {
      dimension.playSound(fallbackId, loc, { pitch: opts?.pitch ?? 1.0, volume: opts?.volume ?? 0.7 });
    }
  } catch {}
}

function buildAmmoBar(current, max) {
  const segs = 8;
  const filled = Math.max(0, Math.min(segs, Math.round((current / Math.max(1, max)) * segs)));
  return "■".repeat(filled) + "□".repeat(segs - filled);
}

function getPlayerContainer(player) {
  try {
    const inv = player.getComponent("minecraft:inventory");
    return inv ? inv.container : null;
  } catch {
    return null;
  }
}

function countItem(player, typeId) {
  const container = getPlayerContainer(player);
  if (!container) return 0;
  let total = 0;
  for (let i = 0; i < container.size; i++) {
    const stack = container.getItem(i);
    if (stack && stack.typeId === typeId) total += stack.amount;
  }
  return total;
}

function consumeItem(player, typeId, needed) {
  try {
    if (player.getGameMode() === GameMode.creative) return true;
  } catch {}
  const container = getPlayerContainer(player);
  if (!container) return false;
  if (countItem(player, typeId) < needed) return false;
  let rem = needed;
  for (let i = 0; i < container.size && rem > 0; i++) {
    const stack = container.getItem(i);
    if (!stack || stack.typeId !== typeId) continue;
    if (stack.amount <= rem) {
      rem -= stack.amount;
      container.setItem(i, undefined);
    } else {
      stack.amount -= rem;
      container.setItem(i, stack);
      rem = 0;
    }
  }
  return rem === 0;
}

function readScope(player, item, spec) {
  const key = player.id + ":" + spec.id;
  try {
    const saved = item && item.getDynamicProperty("blocksmith:scope");
    if (typeof saved === "string" && SCOPES[saved]) return saved;
  } catch {}
  if (FALLBACK_SCOPE.has(key)) return FALLBACK_SCOPE.get(key);
  return DEFAULT_SCOPE;
}

function readAttachments(player, item, spec) {
  const key = player.id + ":" + spec.id;
  try {
    const saved = item && item.getDynamicProperty("blocksmith:atts");
    if (typeof saved === "string" && saved.length > 0) {
      const parsed = saved.split(",").filter((id) => Boolean(ATTACHMENTS[id]));
      return parsed;
    }
  } catch {}
  if (FALLBACK_ATTS.has(key)) return FALLBACK_ATTS.get(key);
  return [...DEFAULT_ATTACHMENTS];
}

function getEffectiveStats(spec, scopeId, attIds) {
  const scope = SCOPES[scopeId] || SCOPES.iron;
  let dmgMult = 1.0;
  let magMult = 1.0;
  let reloadDelta = 0;
  let spreadMult = scope.spreadMult;
  let heatMult = 1.0;
  let silenced = false;

  for (const aid of attIds) {
    const a = ATTACHMENTS[aid];
    if (!a) continue;
    dmgMult *= a.damageMult;
    magMult *= a.magMult;
    reloadDelta += a.reloadTicksDelta;
    spreadMult *= a.spreadMult;
    heatMult *= a.heatPerShotMult;
    if (a.silenced) silenced = true;
  }

  return {
    damage: spec.damage * dmgMult,
    magSize: Math.max(2, Math.round(spec.magSize * magMult)),
    reloadTicks: Math.max(12, spec.reloadTicks + reloadDelta),
    spreadDeg: spec.spreadDeg * spreadMult,
    headshotMult: spec.headshotMult + scope.headshotBonus,
    range: scopeId === "thermal" ? Math.round(spec.range * 1.25) : scopeId === "tactical" ? Math.round(spec.range * 1.12) : spec.range,
    heatPerShot: spec.baseHeat * heatMult,
    zoomSlownessAmp: spec.scopeZoom ? Math.max(scope.zoomSlownessAmp, 3) : scope.zoomSlownessAmp,
    nightVision: scope.nightVision,
    silenced,
    scope,
  };
}

function saveWeaponState(player, spec, slotIndex, ammo, scopeId, attIds) {
  const key = player.id + ":" + spec.id;
  FALLBACK_AMMO.set(key, ammo);
  FALLBACK_SCOPE.set(key, scopeId);
  FALLBACK_ATTS.set(key, attIds);
  try {
    const container = getPlayerContainer(player);
    if (!container || slotIndex < 0) return;
    const current = container.getItem(slotIndex);
    const curSpec = current && WEAPONS[current.typeId];
    if (!curSpec || curSpec.id !== spec.id) return;
    const theme = getThemeForSpec(curSpec);
    try {
      current.setDynamicProperty("blocksmith:ammo", ammo);
      current.setDynamicProperty("blocksmith:scope", scopeId);
      current.setDynamicProperty("blocksmith:atts", attIds.join(","));
    } catch {}
    const scopeName = (SCOPES[scopeId] || SCOPES.iron).shortName;
    const eff = getEffectiveStats(curSpec, scopeId, attIds);
    const modLine = attIds.length > 0 ? attIds.map((id) => ATTACHMENTS[id]?.shortName || id).join(", ") : "Stock";
    current.setLore([
      theme.colorCode + curSpec.name + " §8[" + theme.name + "]",
      "§7Ammo: §f" + ammo + "/" + eff.magSize + "  §b[" + scopeName + "]",
      "§7Glow Core: " + theme.colorCode + theme.name,
      "§7Mods: §e" + modLine,
      "§8Use at Armory Table to customize",
    ]);
    container.setItem(slotIndex, current);
  } catch {}
}

function readMagAmmo(player, item, spec, maxMag) {
  const key = player.id + ":" + spec.id;
  try {
    const saved = item && item.getDynamicProperty("blocksmith:ammo");
    if (typeof saved === "number" && Number.isFinite(saved)) {
      return Math.max(0, Math.min(maxMag, Math.round(saved)));
    }
  } catch {}
  if (FALLBACK_AMMO.has(key)) return Math.min(maxMag, FALLBACK_AMMO.get(key));
  return maxMag;
}

function showAmmoHud(player, spec, ammo, eff, heat, note) {
  try {
    const theme = getThemeForSpec(spec);
    const cells = countItem(player, ENERGY_CELL_ID);
    const heatTxt = ENABLE_OVERHEAT && heat >= 50 ? (heat >= 85 ? " §cHOT" : " §6" + Math.round(heat) + "%") : "";
    const adsPrefix = ENABLE_SCOPE_ZOOM && player.isSneaking ? theme.colorCode + eff.scope.reticleGlyph + " " + eff.scope.zoomLabel + "  " : "";
    const tail = note ? "  " + note : "  §7Cells:§f" + cells + heatTxt;
    player.onScreenDisplay.setActionBar(
      adsPrefix + theme.colorCode + spec.name + " §f[" + theme.colorCode + buildAmmoBar(ammo, eff.magSize) + "§f] §e" + ammo + "/" + eff.magSize + tail
    );
  } catch {}
}

function applySpread(dir, spreadDeg) {
  if (spreadDeg <= 0) return dir;
  const yaw = ((Math.random() - 0.5) * 2 * spreadDeg * Math.PI) / 180;
  const pitch = ((Math.random() - 0.5) * 2 * spreadDeg * Math.PI) / 180;
  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  const rx = dir.x * cosY - dir.z * sinY;
  const rz = dir.x * sinY + dir.z * cosY;
  const ry = dir.y + Math.sin(pitch);
  const len = Math.hypot(rx, ry, rz) || 1;
  return { x: rx / len, y: ry / len, z: rz / len };
}

function spawnParticleColored(dimension, particleId, pos, rgb, size) {
  try {
    const vars = new MolangVariableMap();
    vars.setColorRGBA("variable.color", { red: rgb[0], green: rgb[1], blue: rgb[2], alpha: 1.0 });
    vars.setFloat("variable.size", size);
    dimension.spawnParticle(particleId, pos, vars);
  } catch {}
}

function spawnNeonTracer(dimension, start, dir, maxDist, rgb, size) {
  try {
    const vars = new MolangVariableMap();
    vars.setColorRGBA("variable.color", { red: rgb[0], green: rgb[1], blue: rgb[2], alpha: 1.0 });
    vars.setFloat("variable.size", size);
    const step = Math.max(TRACER_STEP, maxDist / MAX_TRACERS_PER_SHOT);
    for (let d = 0.9; d <= maxDist; d += step) {
      dimension.spawnParticle(
        BEAM_PARTICLE_ID,
        {
          x: start.x + dir.x * d,
          y: start.y + dir.y * d,
          z: start.z + dir.z * d,
        },
        vars
      );
    }
  } catch {}
}

function classifySurface(typeId) {
  const id = (typeId || "").toLowerCase();
  if (id.includes("water") || id.includes("bubble")) return "water";
  if (id.includes("glass") || id.includes("ice") || id.includes("lantern")) return "glass";
  if (id.includes("iron") || id.includes("copper") || id.includes("gold") || id.includes("netherite") || id.includes("anvil") || id.includes("chain")) return "metal";
  if (id.includes("wood") || id.includes("plank") || id.includes("log") || id.includes("leaves") || id.includes("grass") || id.includes("dirt") || id.includes("wool")) return "organic";
  return "stone";
}

function fireSingleRound(player, spec, eff) {
  const dimension = player.dimension;
  const theme = getThemeForSpec(spec);
  const eye = player.getHeadLocation();
  const baseDir = player.getViewDirection();
  const rightX = -baseDir.z;
  const rightZ = baseDir.x;
  const muzzlePos = {
    x: eye.x + baseDir.x * 0.85 + rightX * 0.2,
    y: eye.y + baseDir.y * 0.85 - 0.14,
    z: eye.z + baseDir.z * 0.85 + rightZ * 0.2,
  };

  let anyHeadshot = false;
  let anyHit = false;
  const spreadUse = player.isSneaking ? eff.spreadDeg * 0.6 : eff.spreadDeg;

  // Muzzle flash, shockwave ring & ejected glowing energy casing
  spawnParticleColored(dimension, MUZZLE_PARTICLE_ID, muzzlePos, eff.silenced ? theme.primaryRgb : theme.secondaryRgb, eff.silenced ? 0.18 : 0.34);
  if (ENABLE_WORLD_REALISM) {
    if (spec.id === "ion_scattergun" || spec.id === "rail_sniper") {
      spawnParticleColored(dimension, RING_PARTICLE_ID, muzzlePos, theme.primaryRgb, spec.id === "rail_sniper" ? 0.55 : 0.42);
    }
    const casingPos = {
      x: muzzlePos.x + rightX * 0.38,
      y: muzzlePos.y - 0.04,
      z: muzzlePos.z + rightZ * 0.38,
    };
    spawnParticleColored(dimension, SHELL_PARTICLE_ID, casingPos, [1.0, 0.78, 0.28], 0.09);
  }

  for (let p = 0; p < spec.pellets; p++) {
    const dir = applySpread(baseDir, spreadUse);

    let hitDist = eff.range;
    let hitBlock = null;
    let hitPos = null;
    try {
      const blockHit = dimension.getBlockFromRay(eye, dir, {
        maxDistance: eff.range,
        includePassableBlocks: false,
        includeLiquidBlocks: ENABLE_WORLD_REALISM,
      });
      if (blockHit && blockHit.block) {
        const bp = blockHit.block.location;
        const fl = blockHit.faceLocation || { x: 0.5, y: 0.5, z: 0.5 };
        const px = bp.x + fl.x;
        const py = bp.y + fl.y;
        const pz = bp.z + fl.z;
        const bd = Math.hypot(px - eye.x, py - eye.y, pz - eye.z);
        if (bd > 0.4 && bd < hitDist) {
          hitDist = bd;
          hitBlock = blockHit.block;
          hitPos = { x: px, y: py, z: pz };
        }
      }
    } catch {}

    try {
      const entityHits = dimension.getEntitiesFromRay(eye, dir, {
        maxDistance: hitDist,
        excludeFamilies: ["inanimate", "blocksmith_painting"],
      });

      let pierced = 0;
      for (const hit of entityHits) {
        const target = hit.entity;
        if (!target || target.id === player.id) continue;
        if (hit.distance > hitDist) continue;

        const impactY = eye.y + dir.y * hit.distance;
        const baseY = target.location.y;
        const estHeight = target.typeId === "minecraft:enderman" ? 2.9 : target.typeId === "minecraft:creeper" ? 1.7 : 1.8;
        const headshot = ENABLE_HEADSHOTS && impactY >= baseY + estHeight * 0.72;

        // Smooth realistic range falloff
        const distRatio = Math.max(0, Math.min(1, hit.distance / Math.max(4, eff.range)));
        const falloff = distRatio <= 0.4 ? 1.0 : 1.0 - ((distRatio - 0.4) / 0.6) * 0.52;
        const finalDmg = Math.max(1, eff.damage * falloff * (headshot ? eff.headshotMult : 1.0));

        try {
          target.applyDamage(finalDmg, {
            cause: EntityDamageCause.projectile,
            damagingEntity: player,
          });
        } catch {}

        try {
          target.applyKnockback(dir.x, dir.z, spec.knockback, 0.08);
        } catch {}

        const impactPos = { x: eye.x + dir.x * hit.distance, y: impactY, z: eye.z + dir.z * hit.distance };
        spawnParticleColored(dimension, SPARK_PARTICLE_ID, impactPos, headshot ? theme.secondaryRgb : theme.primaryRgb, headshot ? 0.34 : 0.22);
        if (headshot) {
          spawnParticleColored(dimension, RING_PARTICLE_ID, impactPos, theme.secondaryRgb, 0.46);
        }
        anyHit = true;
        if (headshot) anyHeadshot = true;

        pierced++;
        if (pierced >= spec.pierceCount) {
          hitDist = Math.min(hitDist, hit.distance);
          hitBlock = null;
          break;
        }
      }
    } catch {}

    // Surface-aware environmental wall impact FX
    if (ENABLE_WORLD_REALISM && hitBlock && hitPos && p < 2) {
      const surface = classifySurface(hitBlock.typeId);
      if (surface === "water") {
        spawnParticleColored(dimension, SMOKE_PARTICLE_ID, hitPos, [0.85, 0.96, 1.0], 0.34);
        playDimSfx(dimension, hitPos, "blocksmith.neon.overheat", "random.fizz", { pitch: 1.5, volume: 0.35 });
      } else if (surface === "glass") {
        spawnParticleColored(dimension, SPARK_PARTICLE_ID, hitPos, [0.7, 0.95, 1.0], 0.3);
        if (ENABLE_GLASS_SHATTER) {
          try {
            hitBlock.setType("minecraft:air");
          } catch {}
          playDimSfx(dimension, hitPos, null, "random.glass", { pitch: 1.2, volume: 0.65 });
        }
      } else if (surface === "metal" || surface === "stone") {
        spawnParticleColored(dimension, SPARK_PARTICLE_ID, hitPos, [1.0, 0.85, 0.38], 0.24);
        spawnParticleColored(dimension, SMOKE_PARTICLE_ID, hitPos, [0.45, 0.52, 0.58], 0.2);
        if (surface === "metal" && p === 0) {
          playDimSfx(dimension, hitPos, "blocksmith.neon.ricochet", "random.orb", { pitch: 2.0, volume: 0.32 });
        }
      } else {
        spawnParticleColored(dimension, SMOKE_PARTICLE_ID, hitPos, [0.65, 0.6, 0.52], 0.22);
      }
    }

    if (p < 3 || spec.pellets === 1) {
      spawnNeonTracer(
        dimension,
        muzzlePos,
        dir,
        Math.max(1, hitDist - 0.8),
        spec.scopeZoom || eff.silenced ? theme.secondaryRgb : theme.primaryRgb,
        spec.scopeZoom ? 0.2 : 0.14
      );
    }
  }

  // Barrel heat buildup + steam vent when running hot
  if (ENABLE_OVERHEAT) {
    const prevHeat = WEAPON_HEAT.get(player.id) ?? 0;
    const nextHeat = Math.min(100, prevHeat + eff.heatPerShot);
    WEAPON_HEAT.set(player.id, nextHeat);
    if (nextHeat >= 85) {
      spawnParticleColored(dimension, SMOKE_PARTICLE_ID, muzzlePos, [0.82, 0.9, 0.96], 0.32);
      playSfx(player, "blocksmith.neon.overheat", "random.fizz", { pitch: 1.35, volume: 0.45 });
    }
  }

  const customSound = eff.silenced ? "blocksmith.neon.suppressor_shot" : "blocksmith.neon." + spec.id;
  playDimSfx(dimension, muzzlePos, customSound, spec.soundShoot, {
    pitch: eff.silenced ? 1.05 : 1.0,
    volume: eff.silenced ? 0.5 : 0.88,
  });

  if (anyHit) {
    playSfx(player, anyHeadshot ? "blocksmith.neon.hit_headshot" : null, "random.orb", {
      pitch: anyHeadshot ? 1.05 : 1.28,
      volume: anyHeadshot ? 0.9 : 0.65,
    });
  }
}

function startReload(player, spec, slotIndex, scopeId, attIds, eff) {
  const now = system.currentTick;
  const until = RELOADING_UNTIL.get(player.id) ?? 0;
  if (now < until) return;

  if (!consumeItem(player, ENERGY_CELL_ID, spec.cellsPerReload)) {
    playSfx(player, null, "random.click", { pitch: 0.55, volume: 0.6 });
    showAmmoHud(player, spec, 0, eff, WEAPON_HEAT.get(player.id) ?? 0, "§cNeed " + spec.cellsPerReload + " Cell" + (spec.cellsPerReload > 1 ? "s" : ""));
    return;
  }

  RELOADING_UNTIL.set(player.id, now + eff.reloadTicks);
  playSfx(player, "blocksmith.neon.reload_start", "random.click", { pitch: 1.0, volume: 0.8 });
  showAmmoHud(player, spec, 0, eff, WEAPON_HEAT.get(player.id) ?? 0, "§eReloading...");

  system.runTimeout(() => {
    try {
      saveWeaponState(player, spec, slotIndex, eff.magSize, scopeId, attIds);
      WEAPON_HEAT.set(player.id, Math.max(0, (WEAPON_HEAT.get(player.id) ?? 0) - 45));
      playSfx(player, "blocksmith.neon.reload_done", "random.anvil_land", { pitch: 1.0, volume: 0.78 });
      showAmmoHud(player, spec, eff.magSize, eff, 0, "§aREADY");
    } catch {}
  }, eff.reloadTicks);
}

function cycleScopeOnSlot(player, slotIndex, item, spec) {
  const curScope = readScope(player, item, spec);
  const nextIdx = (SCOPE_ORDER.indexOf(curScope) + 1) % SCOPE_ORDER.length;
  const nextScope = SCOPE_ORDER[nextIdx];
  const attIds = readAttachments(player, item, spec);
  const eff = getEffectiveStats(spec, nextScope, attIds);
  const ammo = readMagAmmo(player, item, spec, eff.magSize);
  saveWeaponState(player, spec, slotIndex, ammo, nextScope, attIds);
  playSfx(player, "blocksmith.neon.scope_toggle", "random.click", { pitch: 1.15, volume: 0.85 });
  showAmmoHud(player, spec, ammo, eff, WEAPON_HEAT.get(player.id) ?? 0, "§bScope: " + SCOPES[nextScope].name);
}

function applyGlowCoreOnSlot(player, slotIndex, item, spec, nextThemeId, fxPos) {
  const container = getPlayerContainer(player);
  if (!container) return false;
  const nextTheme = GLOW_THEMES[nextThemeId] || GLOW_THEMES[DEFAULT_GLOW_THEME];
  const nextVariantId = getVariantId(spec.id, nextTheme.id);
  const nextSpec = WEAPONS[nextVariantId] || spec;
  const scopeId = readScope(player, item, spec);
  const attIds = readAttachments(player, item, spec);
  const eff = getEffectiveStats(nextSpec, scopeId, attIds);
  const ammo = readMagAmmo(player, item, spec, eff.magSize);

  const nextStack = new ItemStack(nextVariantId, 1);
  try {
    nextStack.setDynamicProperty("blocksmith:ammo", ammo);
    nextStack.setDynamicProperty("blocksmith:scope", scopeId);
    nextStack.setDynamicProperty("blocksmith:atts", attIds.join(","));
  } catch {}
  const scopeName = (SCOPES[scopeId] || SCOPES.iron).shortName;
  const modLine = attIds.length > 0 ? attIds.map((id) => ATTACHMENTS[id]?.shortName || id).join(", ") : "Stock";
  nextStack.setLore([
    nextTheme.colorCode + nextSpec.name + " §8[" + nextTheme.name + "]",
    "§7Ammo: §f" + ammo + "/" + eff.magSize + "  §b[" + scopeName + "]",
    "§7Glow Core: " + nextTheme.colorCode + nextTheme.name,
    "§7Mods: §e" + modLine,
    "§8Use at Armory Table to customize",
  ]);
  container.setItem(slotIndex, nextStack);

  const pos = fxPos || { x: player.location.x, y: player.location.y + 1.25, z: player.location.z };
  spawnParticleColored(player.dimension, SPARK_PARTICLE_ID, pos, nextTheme.primaryRgb, 0.34);
  spawnParticleColored(player.dimension, RING_PARTICLE_ID, pos, nextTheme.secondaryRgb, 0.48);
  playSfx(player, "blocksmith.neon.armory_attach", "random.anvil_use", { pitch: 1.15, volume: 0.9 });
  showAmmoHud(player, nextSpec, ammo, eff, WEAPON_HEAT.get(player.id) ?? 0, nextTheme.colorCode + "Glow: " + nextTheme.name);
  return true;
}

function cycleGlowCoreOnSlot(player, slotIndex, item, spec, fxPos) {
  const curIdx = GLOW_ORDER.indexOf(spec.themeId || DEFAULT_GLOW_THEME);
  const nextThemeId = GLOW_ORDER[(curIdx + 1) % GLOW_ORDER.length];
  return applyGlowCoreOnSlot(player, slotIndex, item, spec, nextThemeId, fxPos);
}

function findWeaponSlot(container) {
  for (let i = 0; i < 9; i++) {
    const it = container.getItem(i);
    if (it && WEAPONS[it.typeId]) return { slot: i, item: it, spec: WEAPONS[it.typeId] };
  }
  return null;
}

// Armory Workbench interaction: attach modules, weld Glow Cores, cycle scopes, or craft Energy Cells!
world.beforeEvents.playerInteractWithBlock.subscribe((ev) => {
  const block = ev.block;
  if (!block || block.typeId !== ARMORY_TABLE_ID) return;
  const player = ev.player;
  const held = ev.itemStack;
  ev.cancel = true;

  system.run(() => {
    try {
      const container = getPlayerContainer(player);
      if (!container) return;
      const fxPos = { x: block.location.x + 0.5, y: block.location.y + 1.15, z: block.location.z + 0.5 };

      // 1) Holding a Scope, Attachment, or Glow Core installs it onto the first gun on your hotbar!
      if (held) {
        const scopeMatch = SCOPE_ORDER.find((sid) => held.typeId === "blocksmith:scope_" + sid);
        const attMatch = Object.values(ATTACHMENTS).find((a) => held.typeId === a.itemId);
        const glowThemeMatch = GLOW_CORE_ITEMS[held.typeId];

        if (held.typeId === GLOW_CORE_SWITCHER_ID || glowThemeMatch) {
          const target = findWeaponSlot(container);
          if (!target) {
            player.sendMessage("§e[Armory] §7Keep a Neon Gun on your hotbar (slots 1–9) to swap its Glow Core.");
            return;
          }
          if (held.typeId === GLOW_CORE_SWITCHER_ID) {
            const curIdx = GLOW_ORDER.indexOf(target.spec.themeId || DEFAULT_GLOW_THEME);
            const nextId = GLOW_ORDER[(curIdx + 1) % GLOW_ORDER.length];
            applyGlowCoreOnSlot(player, target.slot, target.item, target.spec, nextId, fxPos);
            player.sendMessage("§b[Armory] §fCycled Glow Core to " + GLOW_THEMES[nextId].colorCode + GLOW_THEMES[nextId].name + "!");
          } else {
            if (target.spec.themeId === glowThemeMatch) {
              player.sendMessage("§e[Armory] §7" + target.spec.name + " is already glowing " + GLOW_THEMES[glowThemeMatch].name + ".");
              return;
            }
            applyGlowCoreOnSlot(player, target.slot, target.item, target.spec, glowThemeMatch, fxPos);
            consumeItem(player, held.typeId, 1);
            player.sendMessage("§b[Armory] §fInstalled " + GLOW_THEMES[glowThemeMatch].colorCode + GLOW_THEMES[glowThemeMatch].name + " Glow Core §fon §f" + target.spec.name + "!");
          }
          return;
        }

        if (scopeMatch || attMatch) {
          const target = findWeaponSlot(container);
          if (!target) {
            player.sendMessage("§e[Armory] §7Keep a Neon Gun on your hotbar (slots 1–9) to install this module.");
            return;
          }
          const curTheme = getThemeForSpec(target.spec);
          const curScope = readScope(player, target.item, target.spec);
          const curAtts = readAttachments(player, target.item, target.spec);

          if (scopeMatch) {
            const eff = getEffectiveStats(target.spec, scopeMatch, curAtts);
            const ammo = readMagAmmo(player, target.item, target.spec, eff.magSize);
            saveWeaponState(player, target.spec, target.slot, ammo, scopeMatch, curAtts);
            consumeItem(player, held.typeId, 1);
            player.sendMessage("§b[Armory] §fInstalled §b" + SCOPES[scopeMatch].name + " §fon §f" + target.spec.name + "!");
          } else if (attMatch) {
            if (curAtts.includes(attMatch.id)) {
              player.sendMessage("§e[Armory] §7" + attMatch.name + " is already mounted on " + target.spec.name + ".");
              return;
            }
            const nextAtts = [...curAtts, attMatch.id];
            const eff = getEffectiveStats(target.spec, curScope, nextAtts);
            saveWeaponState(player, target.spec, target.slot, eff.magSize, curScope, nextAtts);
            consumeItem(player, held.typeId, 1);
            player.sendMessage("§b[Armory] §fWelded §e" + attMatch.name + " §fonto §f" + target.spec.name + "!");
          }
          spawnParticleColored(player.dimension, SPARK_PARTICLE_ID, fxPos, curTheme.primaryRgb, 0.36);
          spawnParticleColored(player.dimension, RING_PARTICLE_ID, fxPos, curTheme.secondaryRgb, 0.45);
          playSfx(player, "blocksmith.neon.armory_attach", "random.anvil_use", { pitch: 1.0, volume: 0.9 });
          return;
        }

        // 2) Holding a Gun + tap Armory Table cycles scope (or prints full loadout summary)
        const heldSpec = WEAPONS[held.typeId];
        if (heldSpec) {
          const heldTheme = getThemeForSpec(heldSpec);
          const slot = player.selectedSlotIndex;
          if (player.isSneaking) {
            cycleScopeOnSlot(player, slot, held, heldSpec);
          } else {
            const sc = readScope(player, held, heldSpec);
            const atts = readAttachments(player, held, heldSpec);
            const eff = getEffectiveStats(heldSpec, sc, atts);
            const modNames = atts.length ? atts.map((id) => ATTACHMENTS[id]?.shortName || id).join(", ") : "Stock";
            player.sendMessage(
              "§b[Armory] §f" + heldSpec.name + " §7| Glow: " + heldTheme.colorCode + heldTheme.name + " §7| Scope: §b" + SCOPES[sc].name + " §7| Mods: §e" + modNames + " §7| DMG: §f" + eff.damage.toFixed(1) + " §7| Mag: §f" + eff.magSize
            );
            player.sendMessage("§8Sneak + Tap with gun to cycle scope, or tap holding a Glow Core / Attachment / Scope to weld it on!");
          }
          spawnParticleColored(player.dimension, MUZZLE_PARTICLE_ID, fxPos, heldTheme.primaryRgb, 0.25);
          playSfx(player, "blocksmith.neon.scope_toggle", "random.click", { pitch: 1.1, volume: 0.65 });
          return;
        }
      }

      // 3) Empty-handed tap quick-crafts 4x Neon Energy Cells if player has materials!
      const benchTheme = GLOW_THEMES[SELECTED_DEFAULT_THEME] || GLOW_THEMES[DEFAULT_GLOW_THEME];
      const hasMats =
        countItem(player, "minecraft:amethyst_shard") >= 1 &&
        countItem(player, "minecraft:copper_ingot") >= 2 &&
        countItem(player, "minecraft:redstone") >= 1 &&
        countItem(player, "minecraft:iron_ingot") >= 1;
      if (hasMats) {
        consumeItem(player, "minecraft:amethyst_shard", 1);
        consumeItem(player, "minecraft:copper_ingot", 2);
        consumeItem(player, "minecraft:redstone", 1);
        consumeItem(player, "minecraft:iron_ingot", 1);
        container.addItem(new ItemStack(ENERGY_CELL_ID, 4));
        spawnParticleColored(player.dimension, RING_PARTICLE_ID, fxPos, benchTheme.primaryRgb, 0.42);
        playSfx(player, "blocksmith.neon.armory_attach", "random.orb", { pitch: 1.1, volume: 0.85 });
        player.sendMessage("§b[Armory] §aForged 4× Neon Energy Cells!");
      } else {
        player.sendMessage("§b[Armory Workbench] §7Tap with a gun to inspect/cycle scopes, tap with a Glow Core/Attachment/Scope to weld it, or bring 1 Amethyst + 2 Copper + 1 Redstone + 1 Iron to forge 4× Energy Cells!");
      }
    } catch {}
  });
});

world.afterEvents.itemUse.subscribe((ev) => {
  const player = ev.source;
  const item = ev.itemStack;
  if (!player || !item) return;

  // Glow Core Switcher Kit cycles neon glow on first gun in hotbar (all 5 modes!)
  if (item.typeId === GLOW_CORE_SWITCHER_ID) {
    const container = getPlayerContainer(player);
    if (!container) return;
    const target = findWeaponSlot(container);
    if (!target) {
      player.sendMessage("§e[Glow Core] §7Hold a Neon Gun in your hotbar (slots 1–9) to switch its glow type.");
      return;
    }
    cycleGlowCoreOnSlot(player, target.slot, target.item, target.spec);
    return;
  }

  // Individual Glow Core power attachment applies that exact glow directly to hotbar gun
  const glowCoreTheme = GLOW_CORE_ITEMS[item.typeId];
  if (glowCoreTheme) {
    const container = getPlayerContainer(player);
    if (!container) return;
    const target = findWeaponSlot(container);
    if (!target) {
      player.sendMessage("§e[Glow Core] §7Hold a Neon Gun in your hotbar (slots 1–9) to install this Glow Core.");
      return;
    }
    if (target.spec.themeId === glowCoreTheme) {
      player.sendMessage("§e[Glow Core] §7" + target.spec.name + " already has " + GLOW_THEMES[glowCoreTheme].name + " glow active.");
      return;
    }
    applyGlowCoreOnSlot(player, target.slot, target.item, target.spec, glowCoreTheme);
    consumeItem(player, item.typeId, 1);
    return;
  }

  // Scope Switcher Kit cycles optic on first gun in hotbar
  if (item.typeId === SCOPE_SWITCHER_ID) {
    const container = getPlayerContainer(player);
    if (!container) return;
    const target = findWeaponSlot(container);
    if (!target) {
      player.sendMessage("§e[Scope Kit] §7Hold a Neon Gun in your hotbar (slots 1–9) to switch optics.");
      return;
    }
    cycleScopeOnSlot(player, target.slot, target.item, target.spec);
    return;
  }

  const spec = WEAPONS[item.typeId];
  if (!spec) return;

  const slot = player.selectedSlotIndex;
  const now = system.currentTick;
  const scopeId = readScope(player, item, spec);
  const attIds = readAttachments(player, item, spec);
  const eff = getEffectiveStats(spec, scopeId, attIds);

  const reloadDone = RELOADING_UNTIL.get(player.id) ?? 0;
  if (now < reloadDone) {
    showAmmoHud(player, spec, 0, eff, WEAPON_HEAT.get(player.id) ?? 0, "§eReloading...");
    return;
  }

  const ammo = readMagAmmo(player, item, spec, eff.magSize);

  // Sneak + Tap reloads manually on un-scoped weapons (scoped guns & Rail Sniper always fire zoomed precision shots!)
  const canSneakReload = scopeId === "iron" && !spec.scopeZoom;
  if (player.isSneaking && canSneakReload && ammo < eff.magSize) {
    startReload(player, spec, slot, scopeId, attIds, eff);
    return;
  }

  const lastFire = LAST_FIRE_TICK.get(player.id) ?? -100;
  if (now - lastFire < spec.cooldownTicks) return;

  if (ammo <= 0) {
    startReload(player, spec, slot, scopeId, attIds, eff);
    return;
  }

  LAST_FIRE_TICK.set(player.id, now);
  const shots = Math.min(ammo, spec.burstCount);
  const remaining = ammo - shots;
  saveWeaponState(player, spec, slot, remaining, scopeId, attIds);
  const lowAmmoNote = remaining === 0 ? "§eTap to reload" : remaining <= Math.ceil(eff.magSize * 0.25) ? "§cLOW AMMO" : "";
  if (remaining > 0 && remaining <= Math.ceil(eff.magSize * 0.25)) {
    playSfx(player, null, "random.click", { pitch: 1.8, volume: 0.45 });
  }
  showAmmoHud(player, spec, remaining, eff, WEAPON_HEAT.get(player.id) ?? 0, lowAmmoNote);

  for (let s = 0; s < shots; s++) {
    if (s === 0) {
      fireSingleRound(player, spec, eff);
    } else {
      system.runTimeout(() => {
        try {
          fireSingleRound(player, spec, eff);
        } catch {}
      }, s * spec.burstIntervalTicks);
    }
  }
});

// Live ADS scope zoom, Thermal night-vision, cooling barrel heat, and live HUD
system.runInterval(() => {
  for (const player of world.getAllPlayers()) {
    try {
      const prevHeat = WEAPON_HEAT.get(player.id) ?? 0;
      if (prevHeat > 0) {
        WEAPON_HEAT.set(player.id, Math.max(0, prevHeat - 7));
      }

      const container = getPlayerContainer(player);
      if (!container) continue;
      const slot = player.selectedSlotIndex;
      const held = container.getItem(slot);
      if (!held) continue;
      const spec = WEAPONS[held.typeId];
      if (!spec) continue;

      const scopeId = readScope(player, held, spec);
      const attIds = readAttachments(player, held, spec);
      const eff = getEffectiveStats(spec, scopeId, attIds);

      if (ENABLE_SCOPE_ZOOM && player.isSneaking && (spec.scopeZoom || scopeId !== "iron")) {
        player.addEffect("slowness", 14, { amplifier: eff.zoomSlownessAmp, showParticles: false });
        if (eff.nightVision) {
          player.addEffect("night_vision", 24, { amplifier: 0, showParticles: false });
        }
      }
      if (spec.speedBonus) {
        player.addEffect("speed", 14, { amplifier: 0, showParticles: false });
      }

      const now = system.currentTick;
      if (now >= (RELOADING_UNTIL.get(player.id) ?? 0)) {
        showAmmoHud(player, spec, readMagAmmo(player, held, spec, eff.magSize), eff, WEAPON_HEAT.get(player.id) ?? 0, "");
      }
    } catch {}
  }
}, 8);
`;
}

export function buildNeonArsenalManifests(options: {
  packName: string;
  themeId: NeonThemeId;
  compat?: GameCompatMode;
}) {
  const profile = getCompatProfile(options.compat);
  const theme = NEON_THEME_BY_ID[options.themeId] ?? NEON_THEMES[0];
  const cleanName = options.packName.trim().slice(0, 48) || 'Neon Pulse Arsenal';
  const desc = `5 sculpted sci-fi guns with swappable 5-mode Glow Core power attachment (Neon Tech, Synthwave, Reactor Lime, Plasma Amber, Ultraviolet), Armory Workbench, scopes & custom .ogg SFX. Zero player.json conflicts!`;

  const rpHeaderUuid = makeUuid(`neon-rp-hdr:${cleanName}:${theme.id}`);
  const rpModuleUuid = makeUuid(`neon-rp-mod:${cleanName}:${theme.id}`);
  const bpHeaderUuid = makeUuid(`neon-bp-hdr:${cleanName}:${theme.id}`);
  const bpDataUuid = makeUuid(`neon-bp-data:${cleanName}:${theme.id}`);
  const bpScriptUuid = makeUuid(`neon-bp-script:${cleanName}:${theme.id}`);

  const scriptApiVersion = profile.id === 'bedrock121' ? '1.11.0' : '1.10.0';

  const resourceManifest = {
    format_version: 2,
    header: {
      name: `${cleanName} RP`,
      description: desc,
      uuid: rpHeaderUuid,
      version: [1, 1, 0],
      min_engine_version: [...profile.minEngineVersion],
    },
    modules: [
      {
        type: 'resources',
        uuid: rpModuleUuid,
        version: [1, 1, 0],
      },
    ],
  };

  const behaviorManifest = {
    format_version: 2,
    header: {
      name: `${cleanName} BP`,
      description: desc,
      uuid: bpHeaderUuid,
      version: [1, 1, 0],
      min_engine_version: [...profile.minEngineVersion],
    },
    modules: [
      {
        type: 'data',
        uuid: bpDataUuid,
        version: [1, 1, 0],
      },
      {
        type: 'script',
        language: 'javascript',
        uuid: bpScriptUuid,
        entry: 'scripts/main.js',
        version: [1, 1, 0],
      },
    ],
    dependencies: [
      {
        uuid: rpHeaderUuid,
        version: [1, 1, 0],
      },
      {
        module_name: '@minecraft/server',
        version: scriptApiVersion,
      },
    ],
  };

  return { resourceManifest, behaviorManifest };
}

/**
 * Builds the complete ready-to-import Sci-Fi + Neon 5-gun `.mcaddon`:
 * - 5 sculpted 3D attachable guns (NO `player.json` overwrite!)
 * - Armory Workbench block (`blocksmith:armory_table`) + face textures + crafting recipe
 * - Scope Switcher kit + 3 craftable optics (`Holo`, `Tac 2×`, `Thermal 4×`) + 4 craftable attachments
 * - 13 real Ogg Vorbis `.ogg` sci-fi SFX + `sound_definitions.json`
 * - 6 custom realistic particles (tracer, muzzle flash, smoke, sparks, shockwave ring, shell casing)
 * - Universal Neon Energy Cell ammo item + stable non-experimental `@minecraft/server` script
 */
export async function buildNeonArsenalMcAddon(
  config: NeonArsenalConfig,
  assets: NeonArsenalAssets
): Promise<BuiltNeonArsenalAddon> {
  if (!assets.energyCellIcon || assets.energyCellIcon.length === 0) {
    throw new Error('Missing rendered Neon Energy Cell icon.');
  }
  if (!assets.beamParticleBytes || assets.beamParticleBytes.length === 0) {
    throw new Error('Missing rendered neon beam particle sprite.');
  }
  for (const w of NEON_WEAPONS) {
    if (!assets.weaponTextures[w.id] || assets.weaponTextures[w.id].length === 0) {
      throw new Error(`Missing 3D texture for ${w.name}.`);
    }
    if (!assets.weaponIcons[w.id] || assets.weaponIcons[w.id].length === 0) {
      throw new Error(`Missing item icon for ${w.name}.`);
    }
  }

  const profile = getCompatProfile(config.compat);
  const theme = NEON_THEME_BY_ID[config.themeId] ?? NEON_THEMES[0];
  const packSlug = sanitizeSlug(config.packName, 'neon_pulse_arsenal');
  const zip = new JSZip();

  const { resourceManifest, behaviorManifest } = buildNeonArsenalManifests({
    packName: config.packName,
    themeId: config.themeId,
    compat: profile.id,
  });

  const bp = zip.folder('behavior_pack')!;
  const rp = zip.folder('resource_pack')!;

  bp.file('manifest.json', JSON.stringify(behaviorManifest, null, 2));
  rp.file('manifest.json', JSON.stringify(resourceManifest, null, 2));

  if (assets.packIconBytes && assets.packIconBytes.length > 0) {
    bp.file('pack_icon.png', assets.packIconBytes);
    rp.file('pack_icon.png', assets.packIconBytes);
  }

  // Attachable animations (NEVER touches player.json!)
  rp.file(
    'animations/blocksmith_neon_gun.animation.json',
    JSON.stringify(buildWeaponAttachableAnimations(), null, 2)
  );

  // 6 custom glowing & realistic particles
  rp.file('textures/particle/blocksmith_neon_orb.png', assets.beamParticleBytes);
  rp.file(
    'textures/particle/blocksmith_neon_smoke.png',
    assets.smokeParticleBytes && assets.smokeParticleBytes.length > 0 ? assets.smokeParticleBytes : assets.beamParticleBytes
  );
  rp.file(
    'textures/particle/blocksmith_neon_ring.png',
    assets.ringParticleBytes && assets.ringParticleBytes.length > 0 ? assets.ringParticleBytes : assets.beamParticleBytes
  );

  const particleFiles: Array<[string, Record<string, unknown>]> = [
    [
      'blocksmith_neon_beam.json',
      buildNeonParticleJson(BEAM_PARTICLE_ID, 'textures/particle/blocksmith_neon_orb', {
        maxLifetime: 0.18,
        defaultSize: 0.14,
      }),
    ],
    [
      'blocksmith_neon_muzzle.json',
      buildNeonParticleJson(MUZZLE_PARTICLE_ID, 'textures/particle/blocksmith_neon_orb', {
        maxLifetime: 0.11,
        defaultSize: 0.34,
      }),
    ],
    [
      'blocksmith_neon_smoke.json',
      buildNeonParticleJson(SMOKE_PARTICLE_ID, 'textures/particle/blocksmith_neon_smoke', {
        maxLifetime: 0.85,
        defaultSize: 0.28,
        speed: 0.45,
        gravity: 0.9,
      }),
    ],
    [
      'blocksmith_neon_spark.json',
      buildNeonParticleJson(SPARK_PARTICLE_ID, 'textures/particle/blocksmith_neon_orb', {
        maxLifetime: 0.32,
        defaultSize: 0.18,
        speed: 2.2,
        gravity: -6.5,
      }),
    ],
    [
      'blocksmith_neon_ring.json',
      buildNeonParticleJson(RING_PARTICLE_ID, 'textures/particle/blocksmith_neon_ring', {
        maxLifetime: 0.24,
        defaultSize: 0.42,
      }),
    ],
    [
      'blocksmith_neon_shell.json',
      buildNeonParticleJson(SHELL_PARTICLE_ID, 'textures/particle/blocksmith_neon_orb', {
        maxLifetime: 0.52,
        defaultSize: 0.09,
        speed: 1.5,
        gravity: -9.8,
      }),
    ],
  ];
  for (const [fileName, data] of particleFiles) {
    rp.file(`particles/${fileName}`, JSON.stringify(data, null, 2));
  }

  // Custom sound effects (.ogg Vorbis + sound_definitions.json)
  let soundCount = 0;
  const wantsSounds = config.enableCustomSounds !== false;
  if (wantsSounds && assets.customSounds) {
    for (const name of NEON_SOUND_NAMES) {
      const bytes = assets.customSounds[name];
      if (bytes && bytes.length > 0) {
        rp.file(`sounds/blocksmith_neon/${name}.ogg`, bytes);
        soundCount++;
      }
    }
  }
  rp.file('sounds/sound_definitions.json', JSON.stringify(buildSoundDefinitionsJson(soundCount > 0), null, 2));

  // Armory Workbench custom block + textures
  const hasArmoryTable = Boolean(assets.armoryTableTextures);
  const itemTextureData: Record<string, { textures: string }> = {
    blocksmith_neon_energy_cell: { textures: 'textures/items/blocksmith_neon_energy_cell' },
  };
  const langLines: string[] = [`item.${ENERGY_CELL_ITEM_ID}.name=Neon Energy Cell`];
  const commands: BuiltNeonArsenalAddon['commands'] = [];
  let recipeCount = 0;

  if (hasArmoryTable && assets.armoryTableTextures) {
    bp.file('blocks/armory_table.json', JSON.stringify(buildArmoryTableBlockJson(profile.id), null, 2));
    rp.file('textures/blocks/blocksmith_armory_top.png', assets.armoryTableTextures.top);
    rp.file('textures/blocks/blocksmith_armory_front.png', assets.armoryTableTextures.front);
    rp.file('textures/blocks/blocksmith_armory_side.png', assets.armoryTableTextures.side);
    rp.file('textures/blocks/blocksmith_armory_bottom.png', assets.armoryTableTextures.bottom);
    rp.file(
      'textures/terrain_texture.json',
      JSON.stringify(
        {
          resource_pack_name: packSlug,
          texture_name: 'atlas.terrain',
          padding: 8,
          num_mip_levels: 4,
          texture_data: {
            blocksmith_armory_top: { textures: 'textures/blocks/blocksmith_armory_top' },
            blocksmith_armory_front: { textures: 'textures/blocks/blocksmith_armory_front' },
            blocksmith_armory_side: { textures: 'textures/blocks/blocksmith_armory_side' },
            blocksmith_armory_bottom: { textures: 'textures/blocks/blocksmith_armory_bottom' },
          },
        },
        null,
        2
      )
    );
    rp.file(
      'blocks.json',
      JSON.stringify(
        {
          format_version: [1, 1, 0],
          [ARMORY_TABLE_BLOCK_ID]: {
            sound: 'metal',
          },
        },
        null,
        2
      )
    );
    langLines.push(`tile.${ARMORY_TABLE_BLOCK_ID}.name=Neon Armory Workbench`);

    if (config.enableCrafting) {
      bp.file(
        'recipes/armory_table.json',
        JSON.stringify(
          buildShapedRecipeJson(
            `${NEON_NAMESPACE}:recipe_armory_table`,
            ARMORY_TABLE_RECIPE.pattern,
            ARMORY_TABLE_RECIPE.key,
            ARMORY_TABLE_BLOCK_ID,
            1
          ),
          null,
          2
        )
      );
      recipeCount++;
    }
    commands.push({
      id: 'armory_table',
      name: 'Neon Armory Workbench',
      itemId: ARMORY_TABLE_BLOCK_ID,
      giveCommand: `/give @s ${ARMORY_TABLE_BLOCK_ID}`,
    });
  }

  // Scope Switcher Kit item + icon
  const fallbackModuleIcon = assets.energyCellIcon;
  bp.file(
    'items/scope_switcher.json',
    JSON.stringify(
      buildSimpleModuleItemJson(SCOPE_SWITCHER_ITEM_ID, 'Scope Switcher Kit', 'blocksmith_neon_scope_switcher', profile.id),
      null,
      2
    )
  );
  rp.file(
    'textures/items/blocksmith_neon_scope_switcher.png',
    assets.moduleIcons?.scope_switcher ?? fallbackModuleIcon
  );
  itemTextureData.blocksmith_neon_scope_switcher = { textures: 'textures/items/blocksmith_neon_scope_switcher' };
  langLines.push(`item.${SCOPE_SWITCHER_ITEM_ID}.name=Scope Switcher Kit`);
  if (config.enableCrafting) {
    bp.file(
      'recipes/scope_switcher.json',
      JSON.stringify(
        buildShapedRecipeJson(
          `${NEON_NAMESPACE}:recipe_scope_switcher`,
          SCOPE_SWITCHER_RECIPE.pattern,
          SCOPE_SWITCHER_RECIPE.key,
          SCOPE_SWITCHER_ITEM_ID,
          1
        ),
        null,
        2
      )
    );
    recipeCount++;
  }

  // Craftable Scope optic items (Holo, Tactical 2x, Thermal 4x)
  for (const sc of NEON_SCOPES) {
    if (sc.id === 'iron') continue;
    const itemId = `${NEON_NAMESPACE}:scope_${sc.id}`;
    const iconKey = `blocksmith_neon_scope_${sc.id}`;
    bp.file(
      `items/scope_${sc.id}.json`,
      JSON.stringify(buildSimpleModuleItemJson(itemId, `${sc.name} Optic`, iconKey, profile.id), null, 2)
    );
    rp.file(`textures/items/${iconKey}.png`, assets.moduleIcons?.[`scope_${sc.id}`] ?? fallbackModuleIcon);
    itemTextureData[iconKey] = { textures: `textures/items/${iconKey}` };
    langLines.push(`item.${itemId}.name=${sc.name} Optic`);
    if (config.enableCrafting) {
      bp.file(
        `recipes/scope_${sc.id}.json`,
        JSON.stringify(
          buildShapedRecipeJson(`${NEON_NAMESPACE}:recipe_scope_${sc.id}`, sc.recipePattern, sc.recipeKey, itemId, 1),
          null,
          2
        )
      );
      recipeCount++;
    }
  }

  // Craftable Attachment module items (Suppressor, Ext Mag, Laser Sight, Overcharge Core)
  for (const att of NEON_ATTACHMENTS) {
    const itemId = `${NEON_NAMESPACE}:att_${att.id}`;
    const iconKey = `blocksmith_neon_att_${att.id}`;
    bp.file(
      `items/att_${att.id}.json`,
      JSON.stringify(buildSimpleModuleItemJson(itemId, att.name, iconKey, profile.id), null, 2)
    );
    rp.file(`textures/items/${iconKey}.png`, assets.moduleIcons?.[`att_${att.id}`] ?? fallbackModuleIcon);
    itemTextureData[iconKey] = { textures: `textures/items/${iconKey}` };
    langLines.push(`item.${itemId}.name=${att.name}`);
    if (config.enableCrafting) {
      bp.file(
        `recipes/att_${att.id}.json`,
        JSON.stringify(
          buildShapedRecipeJson(`${NEON_NAMESPACE}:recipe_att_${att.id}`, att.recipePattern, att.recipeKey, itemId, 1),
          null,
          2
        )
      );
      recipeCount++;
    }
    commands.push({
      id: `att_${att.id}`,
      name: att.name,
      itemId,
      giveCommand: `/give @s ${itemId}`,
    });
  }

  // Universal Energy Cell item + icon
  bp.file('items/energy_cell.json', JSON.stringify(buildEnergyCellItemJson(profile.id), null, 2));
  rp.file('textures/items/blocksmith_neon_energy_cell.png', assets.energyCellIcon);

  if (config.enableCrafting) {
    bp.file(
      'recipes/energy_cell.json',
      JSON.stringify(
        buildShapedRecipeJson(
          `${NEON_NAMESPACE}:recipe_energy_cell`,
          [' G ', 'CRC', ' I '],
          {
            G: 'minecraft:amethyst_shard',
            C: 'minecraft:copper_ingot',
            R: 'minecraft:redstone',
            I: 'minecraft:iron_ingot',
          },
          ENERGY_CELL_ITEM_ID,
          4
        ),
        null,
        2
      )
    );
    recipeCount++;
  }

  // Glow Core Switcher Kit (reusable power attachment that cycles all 5 neon glow types!)
  bp.file(
    'items/glow_core_kit.json',
    JSON.stringify(
      buildSimpleModuleItemJson(GLOW_CORE_SWITCHER_ITEM_ID, 'Glow Core Switcher Kit', 'blocksmith_neon_glow_core_kit', profile.id),
      null,
      2
    )
  );
  rp.file(
    'textures/items/blocksmith_neon_glow_core_kit.png',
    assets.glowCoreIcons?.glow_core_kit ?? fallbackModuleIcon
  );
  itemTextureData.blocksmith_neon_glow_core_kit = { textures: 'textures/items/blocksmith_neon_glow_core_kit' };
  langLines.push(`item.${GLOW_CORE_SWITCHER_ITEM_ID}.name=Glow Core Switcher Kit`);
  if (config.enableCrafting) {
    bp.file(
      'recipes/glow_core_kit.json',
      JSON.stringify(
        buildShapedRecipeJson(
          `${NEON_NAMESPACE}:recipe_glow_core_kit`,
          GLOW_CORE_SWITCHER_RECIPE.pattern,
          GLOW_CORE_SWITCHER_RECIPE.key,
          GLOW_CORE_SWITCHER_ITEM_ID,
          1
        ),
        null,
        2
      )
    );
    recipeCount++;
  }

  // Bundle all 5 theme 128×64 atlases + 5 individual craftable Glow Core power attachment items
  for (const t of NEON_THEMES) {
    const atlasBytes = assets.themeAtlases?.[t.id] ?? assets.weaponTextures[NEON_WEAPONS[0].id];
    rp.file(`textures/entity/blocksmith_neon_atlas_${t.id}.png`, atlasBytes);

    const coreId = getGlowCoreItemId(t.id);
    const coreKey = `blocksmith_neon_core_${t.id}`;
    bp.file(
      `items/core_${t.id}.json`,
      JSON.stringify(buildSimpleModuleItemJson(coreId, `${t.name} Glow Core`, coreKey, profile.id), null, 2)
    );
    rp.file(`textures/items/${coreKey}.png`, assets.glowCoreIcons?.[`core_${t.id}`] ?? fallbackModuleIcon);
    itemTextureData[coreKey] = { textures: `textures/items/${coreKey}` };
    langLines.push(`item.${coreId}.name=${t.name} Glow Core`);
    if (config.enableCrafting) {
      const coreRecipe = GLOW_CORE_RECIPES[t.id];
      bp.file(
        `recipes/core_${t.id}.json`,
        JSON.stringify(
          buildShapedRecipeJson(`${NEON_NAMESPACE}:recipe_core_${t.id}`, coreRecipe.pattern, coreRecipe.key, coreId, 1),
          null,
          2
        )
      );
      recipeCount++;
    }
    commands.push({
      id: `core_${t.id}`,
      name: `${t.name} Glow Core`,
      itemId: coreId,
      giveCommand: `/give @s ${coreId}`,
    });
  }

  for (const weapon of NEON_WEAPONS) {
    rp.file(
      `models/entity/neon_${weapon.id}.geo.json`,
      JSON.stringify(buildWeaponGeometry(weapon), null, 2)
    );
    // Keep legacy base texture path for default theme compatibility
    rp.file(`textures/entity/blocksmith_neon_${weapon.id}.png`, assets.weaponTextures[weapon.id]);

    for (const t of NEON_THEMES) {
      const isDefault = t.id === DEFAULT_GLOW_THEME_ID;
      const itemId = getWeaponVariantId(weapon.id, t.id);
      const slug = isDefault ? weapon.id : `${weapon.id}_${t.id}`;
      const iconKey = `blocksmith_neon_${slug}`;
      const texturePath = isDefault
        ? `textures/entity/blocksmith_neon_atlas_${t.id}`
        : `textures/entity/blocksmith_neon_atlas_${t.id}`;

      bp.file(
        `items/${slug}.json`,
        JSON.stringify(
          buildWeaponItemJson(weapon, profile.id, {
            itemId,
            iconKey,
            displayName: isDefault ? weapon.name : `${weapon.name} (${t.name})`,
            hiddenInCreative: !isDefault,
          }),
          null,
          2
        )
      );
      rp.file(
        `attachables/${slug}.json`,
        JSON.stringify(
          buildWeaponAttachableJson(weapon, {
            itemId,
            texturePath,
          }),
          null,
          2
        )
      );
      rp.file(
        `textures/items/${iconKey}.png`,
        assets.themeWeaponIcons?.[t.id]?.[weapon.id] ?? assets.weaponIcons[weapon.id]
      );

      itemTextureData[iconKey] = { textures: `textures/items/${iconKey}` };
      langLines.push(`item.${itemId}.name=${isDefault ? weapon.name : `${weapon.name} (${t.name})`}`);

      if (isDefault && config.enableCrafting) {
        bp.file(
          `recipes/${weapon.id}.json`,
          JSON.stringify(
            buildShapedRecipeJson(
              `${NEON_NAMESPACE}:recipe_${weapon.id}`,
              weapon.recipePattern,
              weapon.recipeKey,
              itemId,
              1
            ),
            null,
            2
          )
        );
        recipeCount++;
      }

      if (isDefault) {
        commands.unshift({
          id: weapon.id,
          name: weapon.name,
          itemId,
          giveCommand: `/give @s ${itemId}`,
        });
      }
    }
  }

  commands.push({
    id: 'energy_cell',
    name: 'Neon Energy Cell',
    itemId: ENERGY_CELL_ITEM_ID,
    giveCommand: `/give @s ${ENERGY_CELL_ITEM_ID} 64`,
  });
  commands.push({
    id: 'scope_switcher',
    name: 'Scope Switcher Kit',
    itemId: SCOPE_SWITCHER_ITEM_ID,
    giveCommand: `/give @s ${SCOPE_SWITCHER_ITEM_ID}`,
  });
  commands.push({
    id: 'glow_core_kit',
    name: 'Glow Core Switcher Kit',
    itemId: GLOW_CORE_SWITCHER_ITEM_ID,
    giveCommand: `/give @s ${GLOW_CORE_SWITCHER_ITEM_ID}`,
  });

  bp.file('scripts/main.js', buildNeonArsenalScriptJs(config));

  rp.file(
    'textures/item_texture.json',
    JSON.stringify(
      {
        resource_pack_name: packSlug,
        texture_name: 'atlas.items',
        texture_data: itemTextureData,
      },
      null,
      2
    )
  );
  rp.file('texts/en_US.lang', langLines.join('\n') + '\n');

  const readmeLines = [
    `${config.packName.trim() || 'Neon Pulse Arsenal'} — Sci-Fi + Neon 5-Gun Add-on (Glow Core Edition)`,
    '=========================================================================================',
    `Default Preview Glow: ${theme.name} (${theme.primaryHex} / ${theme.secondaryHex})`,
    `Bundled Glow Core Modes (${NEON_THEMES.length}): ${NEON_THEMES.map((t) => t.name).join(', ')}`,
    `Compatibility: ${profile.label} (min_engine_version ${profile.minEngineVersion.join('.')})`,
    `Custom Ogg Vorbis SFX: ${soundCount} sound files`,
    `Realistic Particle FX: ${particleFiles.length} particle systems`,
    `Armory Workbench Block: ${hasArmoryTable ? ARMORY_TABLE_BLOCK_ID : 'Not bundled'}`,
    'Conflicts: ZERO player.json overwrite (safe with Actions & Stuff and other add-ons!)',
    'Experimental Toggles: NONE required (uses stable @minecraft/server)',
    '',
    'Controls & Features:',
    '- Tap / Right-Click: Fire laser burst with glow-matched muzzle flash, tracers, shockwave ring & sparks',
    '- Glow Core Switcher Kit: Tap anywhere to cycle Neon Tech → Synthwave → Reactor Lime → Plasma Amber → Ultraviolet',
    '- Individual Glow Cores: Craft any of the 5 Glow Cores & tap in hand or at the Armory Workbench to weld it on',
    '- Sneak + Hold: ADS Scope Zoom + reticle overlay (Thermal 4× adds Night Vision!)',
    '- Scope Switcher Kit: Tap anywhere to cycle Iron → Holo 1.25× → Tac 2× → Thermal 4×',
    '- Armory Workbench: Place the block; tap holding a Glow Core/Scope/Attachment to weld it onto your hotbar gun,',
    '  tap with a gun to inspect/cycle optics, or tap empty-handed with materials to forge 4× Energy Cells!',
    '- Sneak + Tap with partial mag: Manual reload using Neon Energy Cells',
    '',
    'Quick Give Commands:',
    ...commands.map((c) => `- ${c.name}: ${c.giveCommand}`),
  ];
  zip.file('README.txt', readmeLines.join('\n') + '\n');

  const bytes = await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
  const blobBytes = new Uint8Array(bytes.byteLength);
  blobBytes.set(bytes);
  const blob = new Blob([blobBytes], { type: 'application/octet-stream' });

  return {
    filename: `${packSlug}_neon_guns.mcaddon`,
    bytes,
    blob,
    weaponCount: NEON_WEAPONS.length,
    recipeCount,
    soundCount,
    particleCount: particleFiles.length,
    attachmentCount: NEON_ATTACHMENTS.length + (NEON_SCOPES.length - 1),
    glowCoreCount: NEON_THEMES.length,
    hasArmoryTable,
    compat: profile.id,
    commands,
  };
}
