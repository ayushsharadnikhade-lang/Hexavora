export type DeviceTierId = 'blueprint' | 'command' | 'workshop' | 'glass';
export type DeviceTierMode = 'auto' | DeviceTierId;

export interface DeviceHints {
  /** Reported by navigator.deviceMemory in GB (typically 0.25, 0.5, 1, 2, 4, 8). */
  deviceMemoryGb?: number;
  /** Reported by navigator.hardwareConcurrency. */
  hardwareConcurrency?: number;
  /** True on touch-first mobile/tablet devices. */
  coarsePointer?: boolean;
  /** Viewport width in CSS pixels. */
  viewportWidth?: number;
  /** Prefers reduced motion accessibility flag. */
  prefersReducedMotion?: boolean;
}

export interface DeviceTierProfile {
  id: DeviceTierId;
  shortLabel: string;
  name: string;
  ramBadge: string;
  tagline: string;
  description: string;
  colorScheme: 'light' | 'dark';
  effects: 'none' | 'low' | 'standard' | 'glass';
  /** Maximum WebGL pixel ratio capped per tier to avoid GPU/RAM spikes. */
  maxPixelRatio: number;
  /** Enable real-time shadow maps only on higher tiers. */
  enableShadows: boolean;
  /** Request antialiasing on WebGL renderer init. */
  preferAntialias: boolean;
  /** Default 3D canvas backdrop hex matching the theme. */
  canvasBg: string;
  /** Accent hexes for preview swatches inside the switcher. */
  swatches: [string, string, string];
  renderNote: string;
}

export const DEVICE_TIER_ORDER: DeviceTierId[] = [
  'blueprint',
  'command',
  'workshop',
  'glass',
];

export const DEVICE_TIER_PROFILES: Record<DeviceTierId, DeviceTierProfile> = {
  blueprint: {
    id: 'blueprint',
    shortLabel: 'Light',
    name: 'Tactile Blueprint',
    ramBadge: '~500 MB RAM',
    tagline: 'Daylight drafting table',
    description: 'Ultra-light paper grid, zero blur, crisp 2D/3D readability for low-RAM phones.',
    colorScheme: 'light',
    effects: 'none',
    maxPixelRatio: 1,
    enableShadows: false,
    preferAntialias: false,
    canvasBg: '#EAE6DC',
    swatches: ['#F4F1EA', '#2563EB', '#EA580C'],
    renderNote: '1× DPR · No shadows · Zero blur',
  },
  command: {
    id: 'command',
    shortLabel: 'Balanced',
    name: 'Command Deck',
    ramBadge: '1–2 GB RAM',
    tagline: 'Blocky stone & quick hotbar',
    description: 'Deepslate beveled surfaces with a thumb-friendly Minecraft-style bottom hotbar.',
    colorScheme: 'dark',
    effects: 'low',
    maxPixelRatio: 1.25,
    enableShadows: false,
    preferAntialias: true,
    canvasBg: '#0F131A',
    swatches: ['#151921', '#4ADE80', '#A855F7'],
    renderNote: '1.25× DPR · No shadows · Fast FX',
  },
  workshop: {
    id: 'workshop',
    shortLabel: 'Pro',
    name: 'Workshop Studio',
    ramBadge: '3–4 GB RAM',
    tagline: 'Left-rail dark workbench',
    description: 'Refined charcoal studio with slim tool rail, copper accents, and soft shadows.',
    colorScheme: 'dark',
    effects: 'standard',
    maxPixelRatio: 1.75,
    enableShadows: true,
    preferAntialias: true,
    canvasBg: '#0B0F13',
    swatches: ['#12181E', '#E59A38', '#3FB984'],
    renderNote: '1.75× DPR · Soft shadows',
  },
  glass: {
    id: 'glass',
    shortLabel: 'Ultra',
    name: 'Glass Stage',
    ramBadge: '6–8 GB RAM',
    tagline: 'Frosted floating stage',
    description: 'Full-bleed 3D stage behind frosted translucent bars, glow edges, and max sharpness.',
    colorScheme: 'dark',
    effects: 'glass',
    maxPixelRatio: 2,
    enableShadows: true,
    preferAntialias: true,
    canvasBg: '#0A1020',
    swatches: ['#131B2E', '#F0B44C', '#38BDF8'],
    renderNote: '2× DPR · Soft shadows · Glass FX',
  },
};

export const UI_TIER_STORAGE_KEY = 'blocksmith_ui_tier_v1';

/**
 * Pure heuristic that maps hardware hints into one of the 4 UI/performance grades.
 * Tested independently with node:test.
 */
export function detectDeviceTier(hints: DeviceHints): DeviceTierId {
  const mem = hints.deviceMemoryGb;
  const cores = hints.hardwareConcurrency;
  const mobile = Boolean(hints.coarsePointer) || (hints.viewportWidth ?? 1280) < 768;

  if (typeof mem === 'number' && Number.isFinite(mem) && mem > 0) {
    if (mem <= 1) return 'blueprint';
    if (mem <= 2) return 'command';
    if (mem <= 4) return 'workshop';
    return hints.prefersReducedMotion ? 'workshop' : 'glass';
  }

  // Fallback when navigator.deviceMemory is unavailable (Safari, Firefox, older WebViews)
  if (typeof cores === 'number' && Number.isFinite(cores) && cores > 0) {
    if (cores <= 2) return 'blueprint';
    if (cores <= 4 && mobile) return 'command';
    if (cores <= 4) return 'workshop';
    if (!mobile && cores >= 8 && !hints.prefersReducedMotion) return 'glass';
    return mobile ? 'command' : 'workshop';
  }

  return mobile ? 'command' : 'workshop';
}

export function gatherBrowserDeviceHints(): DeviceHints {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {};
  }
  const nav = navigator as Navigator & { deviceMemory?: number };
  const coarsePointer =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(pointer: coarse)').matches
      : false;
  const prefersReducedMotion =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false;

  return {
    deviceMemoryGb: typeof nav.deviceMemory === 'number' ? nav.deviceMemory : undefined,
    hardwareConcurrency:
      typeof navigator.hardwareConcurrency === 'number'
        ? navigator.hardwareConcurrency
        : undefined,
    coarsePointer,
    viewportWidth: window.innerWidth,
    prefersReducedMotion,
  };
}

export function isDeviceTierMode(value: unknown): value is DeviceTierMode {
  return (
    value === 'auto' ||
    value === 'blueprint' ||
    value === 'command' ||
    value === 'workshop' ||
    value === 'glass'
  );
}

export function readStoredTierMode(): DeviceTierMode {
  if (typeof window === 'undefined') return 'auto';
  try {
    const raw = window.localStorage.getItem(UI_TIER_STORAGE_KEY);
    return isDeviceTierMode(raw) ? raw : 'auto';
  } catch {
    return 'auto';
  }
}

export function writeStoredTierMode(mode: DeviceTierMode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(UI_TIER_STORAGE_KEY, mode);
  } catch {
    // ignore storage quota errors
  }
}
