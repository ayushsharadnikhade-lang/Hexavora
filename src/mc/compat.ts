export type GameCompatMode = 'universal' | 'bedrock121';

export interface GameCompatProfile {
  id: GameCompatMode;
  label: string;
  shortLabel: string;
  description: string;
  /** Minimum engine version written to manifest.json header. */
  minEngineVersion: [number, number, number];
  /** Bedrock NBT block_palette version integer for .mcstructure files. */
  structureBlockVersion: number;
  /** Geometry JSON format_version for custom flat wall painting blocks. */
  paintingGeoFormatVersion: string;
  /** Block definition JSON format_version for custom wall painting blocks. */
  paintingBlockFormatVersion: string;
}

/**
 * Bedrock block version integers:
 * - 17959425 (1.18.30): Widely supported baseline accepted by Crafting and Building
 *   and auto-upgraded seamlessly by official Minecraft Bedrock 1.20 / 1.21+.
 * - 18153475 (1.21.0.3): Native latest Bedrock 1.21+ block state version.
 */
export const COMPAT_BLOCK_VERSION_UNIVERSAL = 17959425;
export const COMPAT_BLOCK_VERSION_121 = 18153475;

export const GAME_COMPAT_PROFILES: Record<GameCompatMode, GameCompatProfile> = {
  universal: {
    id: 'universal',
    label: 'Minecraft + Crafting & Building',
    shortLabel: 'MC + C&B',
    description:
      'Works in both official Minecraft Bedrock (1.20/1.21+) and Crafting & Building.',
    minEngineVersion: [1, 20, 0],
    structureBlockVersion: COMPAT_BLOCK_VERSION_UNIVERSAL,
    paintingGeoFormatVersion: '1.19.80',
    paintingBlockFormatVersion: '1.20.20',
  },
  bedrock121: {
    id: 'bedrock121',
    label: 'Minecraft 1.21+ Only',
    shortLabel: 'MC 1.21+',
    description:
      'Uses native Bedrock 1.21+ manifest and block schema versions.',
    minEngineVersion: [1, 21, 0],
    structureBlockVersion: COMPAT_BLOCK_VERSION_121,
    paintingGeoFormatVersion: '1.21.0',
    paintingBlockFormatVersion: '1.21.30',
  },
};

export function getCompatProfile(mode: GameCompatMode | undefined): GameCompatProfile {
  return GAME_COMPAT_PROFILES[mode === 'universal' ? 'universal' : 'bedrock121'];
}

export const CB_COMPAT_STORAGE_KEY = 'blocksmith:game_compat';

export function readStoredGameCompat(): GameCompatMode {
  try {
    const raw = globalThis.localStorage?.getItem(CB_COMPAT_STORAGE_KEY);
    if (raw === 'bedrock121' || raw === 'universal') return raw;
  } catch {
    // Ignore storage errors
  }
  return 'universal';
}

export function writeStoredGameCompat(mode: GameCompatMode): void {
  try {
    globalThis.localStorage?.setItem(CB_COMPAT_STORAGE_KEY, mode);
  } catch {
    // Ignore storage errors
  }
}
