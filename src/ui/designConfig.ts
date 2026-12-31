import type { DeviceTierMode } from './deviceTheme';

export type DesignTabId = 'studio' | 'merger' | 'hexbase' | 'palette' | 'guide';
export type UiDesignSlot = 'top_banner' | 'studio_notice' | 'floating_badge' | 'bottom_ribbon';
export type UiDesignTargetTab = 'none' | DesignTabId;
export type AnnouncementTone = 'amber' | 'emerald' | 'sky' | 'rose';

export const ALL_DESIGN_TABS: DesignTabId[] = [
  'studio',
  'merger',
  'hexbase',
  'palette',
  'guide',
];

export const DESIGN_TAB_LABELS: Record<DesignTabId, string> = {
  studio: 'Studio',
  merger: 'Builder',
  hexbase: 'Hex Base',
  palette: 'Palette',
  guide: 'Guide',
};

export const UI_DESIGN_SLOTS: { id: UiDesignSlot; label: string; hint: string }[] = [
  { id: 'top_banner', label: 'Top Banner', hint: 'Full-width strip right below the header' },
  { id: 'studio_notice', label: 'Page Notice', hint: 'Compact card at the top of the main view' },
  { id: 'floating_badge', label: 'Floating Badge', hint: 'Small badge in the bottom-left corner' },
  { id: 'bottom_ribbon', label: 'Bottom Ribbon', hint: 'Sleek footer ribbon across the bottom' },
];

export const DEFAULT_TIER_OPTIONS: DeviceTierMode[] = [
  'auto',
  'blueprint',
  'command',
  'workshop',
  'glass',
];

export const ANNOUNCEMENT_TONES: AnnouncementTone[] = ['amber', 'emerald', 'sky', 'rose'];

export const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/;

export interface SiteDesignConfig {
  useCustomColors: boolean;
  accentHex: string;
  accentHoverHex: string;
  accentInkHex: string;
  bgHex: string;
  surfaceHex: string;
  borderHex: string;
  textHex: string;
  radiusPx: number;
  fontScale: number;
  compactHeader: boolean;
  defaultTier: DeviceTierMode;
  lockTierForUsers: boolean;
  visibleTabs: DesignTabId[];
  brandSubtitle: string;
  showGetAppButton: boolean;
  showChangeUiButton: boolean;
  announcementEnabled: boolean;
  announcementText: string;
  announcementTone: AnnouncementTone;
}

export interface SiteDesignDoc extends SiteDesignConfig {
  updatedBy: string;
  updatedAtMs: number;
}

export interface UiDesignLayerInput {
  title: string;
  body: string;
  slot: UiDesignSlot;
  ctaLabel: string;
  ctaTab: UiDesignTargetTab;
  bgHex: string;
  textHex: string;
  borderHex: string;
  order: number;
  enabled: boolean;
}

export interface UiDesignLayerDoc extends UiDesignLayerInput {
  id: string;
  createdBy: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface DesignPreset {
  id: string;
  name: string;
  tagline: string;
  colors: Pick<
    SiteDesignConfig,
    | 'accentHex'
    | 'accentHoverHex'
    | 'accentInkHex'
    | 'bgHex'
    | 'surfaceHex'
    | 'borderHex'
    | 'textHex'
  >;
  radiusPx: number;
}

export const DEFAULT_SITE_DESIGN: SiteDesignConfig = {
  useCustomColors: false,
  accentHex: '#E59A38',
  accentHoverHex: '#F2AD4E',
  accentInkHex: '#141008',
  bgHex: '#0B0F13',
  surfaceHex: '#12181E',
  borderHex: '#232E38',
  textHex: '#F1F5F8',
  radiusPx: 8,
  fontScale: 1,
  compactHeader: false,
  defaultTier: 'auto',
  lockTierForUsers: false,
  visibleTabs: ['studio', 'merger', 'hexbase', 'palette', 'guide'],
  brandSubtitle: '',
  showGetAppButton: true,
  showChangeUiButton: true,
  announcementEnabled: false,
  announcementText: '',
  announcementTone: 'amber',
};

export const DESIGN_PRESETS: DesignPreset[] = [
  {
    id: 'workshop_amber',
    name: 'Workshop Amber',
    tagline: 'Charcoal & copper forge',
    colors: {
      accentHex: '#E59A38',
      accentHoverHex: '#F2AD4E',
      accentInkHex: '#141008',
      bgHex: '#0B0F13',
      surfaceHex: '#12181E',
      borderHex: '#232E38',
      textHex: '#F1F5F8',
    },
    radiusPx: 8,
  },
  {
    id: 'emerald_craft',
    name: 'Emerald Craft',
    tagline: 'Deep pine & vivid emerald',
    colors: {
      accentHex: '#10B981',
      accentHoverHex: '#34D399',
      accentInkHex: '#041A12',
      bgHex: '#081210',
      surfaceHex: '#0E1E1A',
      borderHex: '#1C3A32',
      textHex: '#ECFDF5',
    },
    radiusPx: 8,
  },
  {
    id: 'cyber_amethyst',
    name: 'Amethyst Deck',
    tagline: 'Obsidian & crystal purple',
    colors: {
      accentHex: '#A855F7',
      accentHoverHex: '#C084FC',
      accentInkHex: '#FFFFFF',
      bgHex: '#0D0B14',
      surfaceHex: '#151221',
      borderHex: '#2D2645',
      textHex: '#F5F3FF',
    },
    radiusPx: 6,
  },
  {
    id: 'nether_crimson',
    name: 'Nether Crimson',
    tagline: 'Basalt & glowing ember',
    colors: {
      accentHex: '#F43F5E',
      accentHoverHex: '#FB7185',
      accentInkHex: '#FFFFFF',
      bgHex: '#140B0E',
      surfaceHex: '#1E1115',
      borderHex: '#3C222A',
      textHex: '#FFF1F2',
    },
    radiusPx: 8,
  },
  {
    id: 'blueprint_paper',
    name: 'Drafting Paper',
    tagline: 'Warm light drafting sheet',
    colors: {
      accentHex: '#1D4ED8',
      accentHoverHex: '#1E40AF',
      accentInkHex: '#FFFFFF',
      bgHex: '#F4F1EA',
      surfaceHex: '#FAF8F4',
      borderHex: '#CBD5E1',
      textHex: '#17202E',
    },
    radiusPx: 4,
  },
];

export const DEFAULT_UI_LAYER_INPUT: UiDesignLayerInput = {
  title: 'New Update',
  body: 'Write a short announcement, tip, or highlight for everyone.',
  slot: 'top_banner',
  ctaLabel: 'Open Builder',
  ctaTab: 'merger',
  bgHex: '#1B160D',
  textHex: '#FDE68A',
  borderHex: '#E59A38',
  order: 0,
  enabled: true,
};

function sanitizeHex(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim().toUpperCase();
  return HEX_COLOR_PATTERN.test(trimmed) ? trimmed : fallback;
}

function clampNumber(raw: unknown, min: number, max: number, fallback: number): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return fallback;
  return Math.max(min, Math.min(max, raw));
}

function sanitizePlainText(raw: unknown, maxLen: number, fallback = ''): string {
  if (typeof raw !== 'string') return fallback;
  return raw.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

export function ensureAtLeastOneVisibleTab(raw: unknown): DesignTabId[] {
  if (!Array.isArray(raw)) return [...ALL_DESIGN_TABS];
  const validSet = new Set<DesignTabId>();
  for (const item of raw) {
    if (typeof item === 'string' && ALL_DESIGN_TABS.includes(item as DesignTabId)) {
      validSet.add(item as DesignTabId);
    }
  }
  if (validSet.size === 0) return ['studio'];
  return ALL_DESIGN_TABS.filter((tab) => validSet.has(tab));
}

export function sanitizeSiteDesignConfig(raw: Partial<SiteDesignConfig> | null | undefined): SiteDesignConfig {
  const src = raw ?? {};
  const defaultTier: DeviceTierMode =
    typeof src.defaultTier === 'string' &&
    DEFAULT_TIER_OPTIONS.includes(src.defaultTier as DeviceTierMode)
      ? (src.defaultTier as DeviceTierMode)
      : DEFAULT_SITE_DESIGN.defaultTier;

  const announcementTone: AnnouncementTone =
    typeof src.announcementTone === 'string' &&
    ANNOUNCEMENT_TONES.includes(src.announcementTone as AnnouncementTone)
      ? (src.announcementTone as AnnouncementTone)
      : DEFAULT_SITE_DESIGN.announcementTone;

  return {
    useCustomColors: Boolean(src.useCustomColors),
    accentHex: sanitizeHex(src.accentHex, DEFAULT_SITE_DESIGN.accentHex),
    accentHoverHex: sanitizeHex(src.accentHoverHex, DEFAULT_SITE_DESIGN.accentHoverHex),
    accentInkHex: sanitizeHex(src.accentInkHex, DEFAULT_SITE_DESIGN.accentInkHex),
    bgHex: sanitizeHex(src.bgHex, DEFAULT_SITE_DESIGN.bgHex),
    surfaceHex: sanitizeHex(src.surfaceHex, DEFAULT_SITE_DESIGN.surfaceHex),
    borderHex: sanitizeHex(src.borderHex, DEFAULT_SITE_DESIGN.borderHex),
    textHex: sanitizeHex(src.textHex, DEFAULT_SITE_DESIGN.textHex),
    radiusPx: Math.round(clampNumber(src.radiusPx, 0, 20, DEFAULT_SITE_DESIGN.radiusPx)),
    fontScale: Number(clampNumber(src.fontScale, 0.85, 1.2, DEFAULT_SITE_DESIGN.fontScale).toFixed(2)),
    compactHeader: Boolean(src.compactHeader),
    defaultTier,
    lockTierForUsers: Boolean(src.lockTierForUsers),
    visibleTabs: ensureAtLeastOneVisibleTab(src.visibleTabs),
    brandSubtitle: sanitizePlainText(src.brandSubtitle, 32, ''),
    showGetAppButton:
      typeof src.showGetAppButton === 'boolean'
        ? src.showGetAppButton
        : DEFAULT_SITE_DESIGN.showGetAppButton,
    showChangeUiButton:
      typeof src.showChangeUiButton === 'boolean'
        ? src.showChangeUiButton
        : DEFAULT_SITE_DESIGN.showChangeUiButton,
    announcementEnabled: Boolean(src.announcementEnabled),
    announcementText: sanitizePlainText(src.announcementText, 140, ''),
    announcementTone,
  };
}

export function sanitizeUiDesignLayer(
  raw: Partial<UiDesignLayerInput> | null | undefined
): UiDesignLayerInput {
  const src = raw ?? {};
  const slot: UiDesignSlot =
    typeof src.slot === 'string' && UI_DESIGN_SLOTS.some((s) => s.id === src.slot)
      ? (src.slot as UiDesignSlot)
      : DEFAULT_UI_LAYER_INPUT.slot;

  const ctaTab: UiDesignTargetTab =
    typeof src.ctaTab === 'string' &&
    (src.ctaTab === 'none' || ALL_DESIGN_TABS.includes(src.ctaTab as DesignTabId))
      ? (src.ctaTab as UiDesignTargetTab)
      : 'none';

  const rawTitle = sanitizePlainText(src.title, 64, '');
  const title = rawTitle.length > 0 ? rawTitle : 'Untitled Layer';

  return {
    title,
    body: sanitizePlainText(src.body, 180, ''),
    slot,
    ctaLabel: sanitizePlainText(src.ctaLabel, 28, ''),
    ctaTab,
    bgHex: sanitizeHex(src.bgHex, DEFAULT_UI_LAYER_INPUT.bgHex),
    textHex: sanitizeHex(src.textHex, DEFAULT_UI_LAYER_INPUT.textHex),
    borderHex: sanitizeHex(src.borderHex, DEFAULT_UI_LAYER_INPUT.borderHex),
    order: Math.round(clampNumber(src.order, 0, 50, DEFAULT_UI_LAYER_INPUT.order)),
    enabled: typeof src.enabled === 'boolean' ? src.enabled : true,
  };
}

export function isCustomColorConfig(config: SiteDesignConfig): boolean {
  return Boolean(config.useCustomColors);
}

export function hexToRgba(hex: string, alpha: number): string {
  const safe = sanitizeHex(hex, '#E59A38');
  const r = parseInt(safe.slice(1, 3), 16);
  const g = parseInt(safe.slice(3, 5), 16);
  const b = parseInt(safe.slice(5, 7), 16);
  const a = Math.max(0, Math.min(1, alpha));
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

export function isLightHex(hex: string): boolean {
  const safe = sanitizeHex(hex, '#0B0F13');
  const r = parseInt(safe.slice(1, 3), 16) / 255;
  const g = parseInt(safe.slice(3, 5), 16) / 255;
  const b = parseInt(safe.slice(5, 7), 16) / 255;
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 0.52;
}

export function computeDesignCssVars(config: SiteDesignConfig): Record<string, string> {
  const safe = sanitizeSiteDesignConfig(config);
  const light = isLightHex(safe.bgHex);
  return {
    '--bs-accent': safe.accentHex,
    '--bs-accent-hover': safe.accentHoverHex,
    '--bs-accent-ink': safe.accentInkHex,
    '--bs-accent-soft': hexToRgba(safe.accentHex, 0.16),
    '--bs-bg': safe.bgHex,
    '--bs-surface': safe.surfaceHex,
    '--bs-elevated': light ? '#FFFFFF' : '#1B242D',
    '--bs-input': light ? '#EFEAE0' : '#0E1318',
    '--bs-border': safe.borderHex,
    '--bs-text': safe.textHex,
    '--bs-text-secondary': light ? '#3F4F63' : '#A6B6C5',
    '--bs-radius': `${safe.radiusPx}px`,
    '--bs-font-scale': String(safe.fontScale),
  };
}

export function configsEqual(a: SiteDesignConfig, b: SiteDesignConfig): boolean {
  return JSON.stringify(sanitizeSiteDesignConfig(a)) === JSON.stringify(sanitizeSiteDesignConfig(b));
}

export function sortUiDesignLayers(layers: UiDesignLayerDoc[]): UiDesignLayerDoc[] {
  return [...layers].sort((a, b) => a.order - b.order || a.createdAtMs - b.createdAtMs);
}
