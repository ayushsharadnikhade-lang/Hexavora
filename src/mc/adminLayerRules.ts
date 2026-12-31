import type { MaterialThemeId, PrefabId } from './prefabs';
import type { LayerRotationY, SceneLayer } from './sceneMerger';

export const ALLOWED_PREFAB_IDS: readonly PrefabId[] = [
  'hex_base',
  'watchtower',
  'house',
  'enchant_tower',
  'forge',
  'portal_shrine',
  'storage_vault',
  'wall_segment',
  'arch_bridge',
  'fountain',
  'pine_tree',
];

export const ALLOWED_MATERIAL_THEMES: readonly MaterialThemeId[] = [
  'default',
  'stone',
  'deepslate',
  'sandstone',
  'spruce',
  'prismarine',
  'nether',
];

export const ADMIN_LAYER_NAME_MAX = 48;
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

export interface AdminLayerInput {
  name: string;
  prefabId: PrefabId;
  materialTheme: MaterialThemeId;
  accentColor: string;
  x: number;
  y: number;
  z: number;
  rotationY: LayerRotationY;
  scale: number;
  flipX: boolean;
  locked: boolean;
  visible: boolean;
}

/**
 * Pure permission check used across UI, 3D viewport dragging, AI actions, and state handlers.
 * Normal user layers are always editable; adminOnly layers require verified Admin status.
 */
export function canEditLayer(
  layer: Pick<SceneLayer, 'adminOnly'> | null | undefined,
  isAdmin: boolean
): boolean {
  if (!layer) return false;
  return layer.adminOnly ? isAdmin : true;
}

/**
 * Sanitizes and clamps any AdminLayer mutation to match firebase-blueprint.json
 * and firestore.rules verbatim.
 */
export function sanitizeAdminLayerPayload(raw: Partial<AdminLayerInput>): AdminLayerInput {
  const rawName = typeof raw.name === 'string' ? raw.name.trim() : '';
  const name = (rawName || 'Admin Layer').slice(0, ADMIN_LAYER_NAME_MAX);

  const prefabId = ALLOWED_PREFAB_IDS.includes(raw.prefabId as PrefabId)
    ? (raw.prefabId as PrefabId)
    : 'watchtower';

  const materialTheme = ALLOWED_MATERIAL_THEMES.includes(raw.materialTheme as MaterialThemeId)
    ? (raw.materialTheme as MaterialThemeId)
    : 'default';

  const accentColor =
    typeof raw.accentColor === 'string' && HEX_COLOR_RE.test(raw.accentColor)
      ? raw.accentColor
      : '#E59A38';

  const xRaw = typeof raw.x === 'number' && Number.isFinite(raw.x) ? Math.round(raw.x) : 0;
  const yRaw = typeof raw.y === 'number' && Number.isFinite(raw.y) ? Math.round(raw.y) : 0;
  const zRaw = typeof raw.z === 'number' && Number.isFinite(raw.z) ? Math.round(raw.z) : 0;

  const x = Math.max(-160, Math.min(160, xRaw));
  const y = Math.max(0, Math.min(120, yRaw));
  const z = Math.max(-160, Math.min(160, zRaw));

  const rotationCandidates: LayerRotationY[] = [0, 90, 180, 270];
  const rotationY: LayerRotationY = rotationCandidates.includes(raw.rotationY as LayerRotationY)
    ? (raw.rotationY as LayerRotationY)
    : 0;

  const scaleRaw = typeof raw.scale === 'number' && Number.isFinite(raw.scale) ? raw.scale : 1;
  const scale = Number(Math.max(0.5, Math.min(2.0, scaleRaw)).toFixed(2));

  return {
    name,
    prefabId,
    materialTheme,
    accentColor,
    x,
    y,
    z,
    rotationY,
    scale,
    flipX: Boolean(raw.flipX),
    locked: Boolean(raw.locked),
    visible: raw.visible !== false,
  };
}
