import { MATERIAL_THEMES, PREFAB_BY_ID, PREFAB_LIBRARY, type MaterialThemeId, type PrefabId } from './prefabs';
import {
  autoArrangeExistingLayers,
  createPrefabLayer,
  generateAutoPresetLayers,
  getBaseDeckY,
  type AutoCreatePresetId,
} from './sceneComposer';
import {
  computeStackOnTopY,
  type CompiledSceneLayer,
  type LayerRotationY,
  type SceneLayer,
} from './sceneMerger';
import { canEditLayer } from './adminLayerRules';

export type AiRoutingMode = 'auto' | 'offline' | 'online';

export type AiBuilderAction =
  | {
      type: 'add_prefab';
      prefabId: PrefabId;
      count?: number;
      x?: number;
      y?: number;
      z?: number;
      rotationY?: LayerRotationY;
      scale?: number;
      materialTheme?: MaterialThemeId;
      name?: string;
    }
  | {
      type: 'update_layer';
      target: string;
      x?: number;
      y?: number;
      z?: number;
      dx?: number;
      dy?: number;
      dz?: number;
      rotationY?: LayerRotationY;
      rotateBy?: number;
      scale?: number;
      scaleDelta?: number;
      flipX?: boolean;
      materialTheme?: MaterialThemeId;
      locked?: boolean;
      visible?: boolean;
      name?: string;
    }
  | { type: 'remove_layer'; target: string }
  | { type: 'duplicate_layer'; target: string; dx?: number; dz?: number }
  | { type: 'auto_create'; preset: AutoCreatePresetId }
  | { type: 'apply_theme_all'; materialTheme: MaterialThemeId }
  | { type: 'ground_selected' }
  | { type: 'stack_selected' }
  | { type: 'center_selected' }
  | { type: 'set_scene_name'; name: string }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'clear_scene' };

export interface SceneSummaryLayer {
  id: string;
  name: string;
  kind: 'prefab' | 'photo';
  prefabId?: string;
  materialTheme?: string;
  x: number;
  y: number;
  z: number;
  rotationY: number;
  scale: number;
  locked: boolean;
  adminOnly?: boolean;
  visible: boolean;
}

export interface SceneSummaryPayload {
  sceneName: string;
  selectedLayerId: string | null;
  blockCount: number;
  dimensions: string;
  layers: SceneSummaryLayer[];
}

export interface ApplyAiActionsResult {
  nextLayers: SceneLayer[];
  nextSelectedId: string | null;
  nextSceneName: string | null;
  appliedLabels: string[];
  shouldFitCamera: boolean;
  requestedHistory: 'undo' | 'redo' | null;
}

const VALID_PREFAB_IDS = new Set<string>(PREFAB_LIBRARY.map((p) => p.id));
const VALID_THEME_IDS = new Set<string>(MATERIAL_THEMES.map((t) => t.id));
const VALID_PRESET_IDS = new Set<string>([
  'arrange_current',
  'survival_hex',
  'hex_fortress',
  'castle_keep',
  'village_square',
]);

function clampNum(val: unknown, min: number, max: number): number | undefined {
  if (typeof val !== 'number' || !Number.isFinite(val)) return undefined;
  return Math.max(min, Math.min(max, val));
}

function normalizeRot(val: unknown): LayerRotationY | undefined {
  if (typeof val !== 'number' || !Number.isFinite(val)) return undefined;
  const snapped = ((Math.round(val / 90) * 90) % 360 + 360) % 360;
  return snapped as LayerRotationY;
}

function cleanText(val: unknown, maxLen: number): string | undefined {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim().slice(0, maxLen);
  return trimmed.length > 0 ? trimmed : undefined;
}

/**
 * Validates and clamps any untrusted tool call (from either cloud LLM or local router)
 * into a safe, executable AiBuilderAction.
 */
export function validateAiAction(name: string, args: unknown): AiBuilderAction | null {
  const obj = args && typeof args === 'object' ? (args as Record<string, unknown>) : {};

  switch (name) {
    case 'add_prefab': {
      const prefabId = typeof obj.prefabId === 'string' ? obj.prefabId : '';
      if (!VALID_PREFAB_IDS.has(prefabId)) return null;
      const count = clampNum(obj.count, 1, 8);
      const theme =
        typeof obj.materialTheme === 'string' && VALID_THEME_IDS.has(obj.materialTheme)
          ? (obj.materialTheme as MaterialThemeId)
          : undefined;
      return {
        type: 'add_prefab',
        prefabId: prefabId as PrefabId,
        count: count !== undefined ? Math.round(count) : 1,
        x: clampNum(obj.x, -160, 160),
        y: clampNum(obj.y, 0, 160),
        z: clampNum(obj.z, -160, 160),
        rotationY: normalizeRot(obj.rotationY),
        scale: clampNum(obj.scale, 0.5, 2.0),
        materialTheme: theme,
        name: cleanText(obj.name, 34),
      };
    }

    case 'update_layer': {
      const target = cleanText(obj.target, 48) ?? 'selected';
      const theme =
        typeof obj.materialTheme === 'string' && VALID_THEME_IDS.has(obj.materialTheme)
          ? (obj.materialTheme as MaterialThemeId)
          : undefined;
      return {
        type: 'update_layer',
        target,
        x: clampNum(obj.x, -160, 160),
        y: clampNum(obj.y, 0, 160),
        z: clampNum(obj.z, -160, 160),
        dx: clampNum(obj.dx, -120, 120),
        dy: clampNum(obj.dy, -80, 80),
        dz: clampNum(obj.dz, -120, 120),
        rotationY: normalizeRot(obj.rotationY),
        rotateBy: clampNum(obj.rotateBy, -270, 270),
        scale: clampNum(obj.scale, 0.5, 2.0),
        scaleDelta: clampNum(obj.scaleDelta, -0.8, 0.8),
        flipX: typeof obj.flipX === 'boolean' ? obj.flipX : undefined,
        materialTheme: theme,
        locked: typeof obj.locked === 'boolean' ? obj.locked : undefined,
        visible: typeof obj.visible === 'boolean' ? obj.visible : undefined,
        name: cleanText(obj.name, 34),
      };
    }

    case 'remove_layer':
      return {
        type: 'remove_layer',
        target: cleanText(obj.target, 48) ?? 'selected',
      };

    case 'duplicate_layer':
      return {
        type: 'duplicate_layer',
        target: cleanText(obj.target, 48) ?? 'selected',
        dx: clampNum(obj.dx, -80, 80),
        dz: clampNum(obj.dz, -80, 80),
      };

    case 'auto_create': {
      const preset = typeof obj.preset === 'string' ? obj.preset : '';
      if (!VALID_PRESET_IDS.has(preset)) return null;
      return { type: 'auto_create', preset: preset as AutoCreatePresetId };
    }

    case 'apply_theme_all': {
      const theme = typeof obj.materialTheme === 'string' ? obj.materialTheme : '';
      if (!VALID_THEME_IDS.has(theme)) return null;
      return { type: 'apply_theme_all', materialTheme: theme as MaterialThemeId };
    }

    case 'ground_selected':
      return { type: 'ground_selected' };
    case 'stack_selected':
      return { type: 'stack_selected' };
    case 'center_selected':
      return { type: 'center_selected' };
    case 'undo':
      return { type: 'undo' };
    case 'redo':
      return { type: 'redo' };
    case 'clear_scene':
      return { type: 'clear_scene' };

    case 'set_scene_name': {
      const sceneName = cleanText(obj.name, 48);
      if (!sceneName) return null;
      return { type: 'set_scene_name', name: sceneName };
    }

    default:
      return null;
  }
}

export function validateAiActions(rawList: unknown): AiBuilderAction[] {
  if (!Array.isArray(rawList)) return [];
  const out: AiBuilderAction[] = [];
  for (const item of rawList.slice(0, 24)) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    if (typeof rec.type !== 'string') continue;
    const validated = validateAiAction(rec.type, rec);
    if (validated) out.push(validated);
  }
  return out;
}

function resolveTargetLayers(
  layers: SceneLayer[],
  target: string,
  selectedId: string | null
): SceneLayer[] {
  const t = target.trim().toLowerCase();
  if (t === 'all' || t === 'everything') return layers;
  if (t === 'selected' || t === 'current' || t === 'it' || t === 'this') {
    const found = layers.find((l) => l.id === selectedId) ?? layers[0];
    return found ? [found] : [];
  }
  if (t === 'last' || t === 'latest') {
    return layers.length > 0 ? [layers[layers.length - 1]] : [];
  }
  const byId = layers.find((l) => l.id.toLowerCase() === t);
  if (byId) return [byId];

  // Match by prefabId or fuzzy name
  const matches = layers.filter((l) => {
    const nameLow = l.name.toLowerCase();
    const pidLow = (l.prefabId ?? '').toLowerCase();
    const shortLow = l.prefabId ? (PREFAB_BY_ID[l.prefabId]?.shortName.toLowerCase() ?? '') : '';
    return nameLow.includes(t) || pidLow === t || pidLow.includes(t) || shortLow === t;
  });
  if (matches.length > 0) return [matches[matches.length - 1]];
  return [];
}

function themeLabel(id: MaterialThemeId): string {
  return MATERIAL_THEMES.find((t) => t.id === id)?.label ?? id;
}

const DEFAULT_RING_OFFSETS: [number, number][] = [
  [-15, -13],
  [15, -13],
  [-16, 8],
  [16, 8],
  [0, -16],
  [0, 15],
  [-19, -2],
  [19, -2],
  [-10, -16],
  [10, -16],
  [-10, 15],
  [10, 15],
];

function pickOpenRingSlot(existingLayers: SceneLayer[]): [number, number] {
  const obstacles = existingLayers.filter((l) => l.visible && l.prefabId !== 'hex_base');
  if (obstacles.length === 0) return DEFAULT_RING_OFFSETS[0];

  let bestSlot = DEFAULT_RING_OFFSETS[obstacles.length % DEFAULT_RING_OFFSETS.length];
  let bestScore = -1;
  for (const candidate of DEFAULT_RING_OFFSETS) {
    let minDistSq = Infinity;
    for (const obs of obstacles) {
      const dx = candidate[0] - obs.x;
      const dz = candidate[1] - obs.z;
      const dSq = dx * dx + dz * dz;
      if (dSq < minDistSq) minDistSq = dSq;
    }
    if (minDistSq > bestScore) {
      bestScore = minDistSq;
      bestSlot = candidate;
    }
  }
  return bestSlot;
}

/**
 * Deterministically executes a batch of validated AI builder actions on the live scene.
 * Pure function so it can be unit-tested cleanly without React or Three.js.
 */
export function applyAiActionsToLayers(
  initialLayers: SceneLayer[],
  initialSelectedId: string | null,
  actions: AiBuilderAction[],
  compiledLayers: CompiledSceneLayer[] = [],
  allowAdminEdits = false
): ApplyAiActionsResult {
  let layers = initialLayers.map((l) => ({ ...l }));
  let selectedId = initialSelectedId;
  let nextSceneName: string | null = null;
  const appliedLabels: string[] = [];
  let shouldFitCamera = false;
  let requestedHistory: 'undo' | 'redo' | null = null;
  let seq = Date.now();

  for (const action of actions) {
    switch (action.type) {
      case 'undo':
        requestedHistory = 'undo';
        appliedLabels.push('Undo last step');
        break;
      case 'redo':
        requestedHistory = 'redo';
        appliedLabels.push('Redo step');
        break;
      case 'clear_scene':
        layers = allowAdminEdits ? [] : layers.filter((l) => l.adminOnly);
        selectedId = layers[0]?.id ?? null;
        appliedLabels.push(allowAdminEdits ? 'Cleared scene' : 'Cleared user layers');
        shouldFitCamera = true;
        break;
      case 'set_scene_name':
        nextSceneName = action.name;
        appliedLabels.push(`Renamed → ${action.name}`);
        break;
      case 'apply_theme_all': {
        let count = 0;
        layers = layers.map((l) => {
          if (l.kind !== 'prefab' || l.locked || !canEditLayer(l, allowAdminEdits)) return l;
          count++;
          return { ...l, materialTheme: action.materialTheme };
        });
        appliedLabels.push(`Theme ${themeLabel(action.materialTheme)} (${count} pieces)`);
        break;
      }
      case 'auto_create': {
        if (action.preset === 'arrange_current') {
          layers = autoArrangeExistingLayers(layers, compiledLayers, allowAdminEdits);
          appliedLabels.push('Auto-arranged pieces');
          shouldFitCamera = true;
        } else {
          const preservedAdmin = allowAdminEdits ? [] : layers.filter((l) => l.adminOnly);
          const generated = generateAutoPresetLayers(action.preset);
          layers = [...preservedAdmin, ...generated];
          const labels: Record<Exclude<AutoCreatePresetId, 'arrange_current'>, string> = {
            survival_hex: 'Playable Survival Hex Base',
            hex_fortress: 'Hex Fortress Base',
            castle_keep: 'Castle Keep',
            village_square: 'Village Square',
          };
          nextSceneName = labels[action.preset];
          selectedId = (layers.find((l) => l.prefabId !== 'hex_base') ?? layers[0])?.id ?? null;
          appliedLabels.push(`Built ${labels[action.preset]}`);
          shouldFitCamera = true;
        }
        break;
      }
      case 'add_prefab': {
        const count = action.count ?? 1;
        const def = PREFAB_BY_ID[action.prefabId];
        const baseLayer = layers.find(
          (l) => l.visible && l.kind === 'prefab' && l.prefabId === 'hex_base'
        );
        const deckY = baseLayer ? getBaseDeckY(baseLayer) : 0;

        for (let i = 0; i < count; i++) {
          const isHex = action.prefabId === 'hex_base';
          const slot = isHex ? ([0, 0] as [number, number]) : pickOpenRingSlot(layers);
          const created = createPrefabLayer(
            action.prefabId,
            {
              x: action.x !== undefined ? Math.round(action.x + i * 12) : slot[0],
              y: action.y !== undefined ? Math.round(action.y) : isHex ? 0 : deckY,
              z: action.z !== undefined ? Math.round(action.z) : slot[1],
              rotationY: action.rotationY ?? 0,
              scale: action.scale ?? (isHex ? 1.4 : 1),
              materialTheme: action.materialTheme ?? 'default',
              name: action.name ?? def.name,
            },
            seq++
          );
          if (isHex) {
            layers = [created, ...layers];
            shouldFitCamera = true;
          } else {
            layers = [...layers, created];
          }
          selectedId = created.id;
        }
        const themeNote =
          action.materialTheme && action.materialTheme !== 'default'
            ? ` (${themeLabel(action.materialTheme)})`
            : '';
        appliedLabels.push(`Added ${count > 1 ? `${count}× ` : ''}${def.shortName}${themeNote}`);
        break;
      }
      case 'update_layer': {
        const targets = resolveTargetLayers(layers, action.target, selectedId);
        if (targets.length === 0) break;
        const targetIds = new Set(targets.map((t) => t.id));
        layers = layers.map((l) => {
          if (!targetIds.has(l.id)) return l;
          if (!canEditLayer(l, allowAdminEdits)) return l;
          if (l.locked && action.locked === undefined) return l;
          const nextX =
            action.x !== undefined
              ? Math.round(action.x)
              : action.dx !== undefined
              ? Math.round(l.x + action.dx)
              : l.x;
          const nextY =
            action.y !== undefined
              ? Math.round(action.y)
              : action.dy !== undefined
              ? Math.round(l.y + action.dy)
              : l.y;
          const nextZ =
            action.z !== undefined
              ? Math.round(action.z)
              : action.dz !== undefined
              ? Math.round(l.z + action.dz)
              : l.z;
          const nextRot =
            action.rotationY !== undefined
              ? action.rotationY
              : action.rotateBy !== undefined
              ? ((((l.rotationY + Math.round(action.rotateBy / 90) * 90) % 360) + 360) %
                  360 as LayerRotationY)
              : l.rotationY;
          const nextScale =
            action.scale !== undefined
              ? Math.max(0.5, Math.min(2.0, action.scale))
              : action.scaleDelta !== undefined
              ? Math.max(0.5, Math.min(2.0, (l.scale ?? 1) + action.scaleDelta))
              : l.scale ?? 1;

          return {
            ...l,
            x: Math.max(-160, Math.min(160, nextX)),
            y: Math.max(0, Math.min(160, nextY)),
            z: Math.max(-160, Math.min(160, nextZ)),
            rotationY: nextRot,
            scale: Number(nextScale.toFixed(2)),
            flipX: action.flipX !== undefined ? action.flipX : l.flipX,
            materialTheme: action.materialTheme ?? l.materialTheme,
            locked: action.locked !== undefined ? action.locked : l.locked,
            visible: action.visible !== undefined ? action.visible : l.visible,
            name: action.name ?? l.name,
          };
        });
        const labelTarget = targets.length === 1 ? targets[0].name : `${targets.length} pieces`;
        if (action.materialTheme) {
          appliedLabels.push(`${labelTarget} → ${themeLabel(action.materialTheme)}`);
        } else if (action.rotateBy !== undefined || action.rotationY !== undefined) {
          appliedLabels.push(`Rotated ${labelTarget}`);
        } else if (action.scale !== undefined || action.scaleDelta !== undefined) {
          appliedLabels.push(`Scaled ${labelTarget}`);
        } else if (action.flipX !== undefined) {
          appliedLabels.push(`Mirrored ${labelTarget}`);
        } else {
          appliedLabels.push(`Adjusted ${labelTarget}`);
        }
        break;
      }
      case 'remove_layer': {
        const targets = resolveTargetLayers(layers, action.target, selectedId).filter((t) =>
          canEditLayer(t, allowAdminEdits)
        );
        if (targets.length === 0) break;
        const removeIds = new Set(targets.map((t) => t.id));
        layers = layers.filter((l) => !removeIds.has(l.id));
        if (selectedId && removeIds.has(selectedId)) {
          selectedId = layers[0]?.id ?? null;
        }
        appliedLabels.push(`Removed ${targets.map((t) => t.name).join(', ')}`);
        break;
      }
      case 'duplicate_layer': {
        const targets = resolveTargetLayers(layers, action.target, selectedId);
        const orig = targets[0];
        if (!orig) break;
        const copy = {
          ...orig,
          id: `layer_ai_dup_${seq++}_${Math.random().toString(36).slice(2, 6)}`,
          name: `${orig.name} Copy`.slice(0, 34),
          locked: false,
          adminOnly: allowAdminEdits ? orig.adminOnly : false,
          cloudLayerId: undefined,
          x: Math.max(-160, Math.min(160, Math.round(orig.x + (action.dx ?? 12)))),
          z: Math.max(-160, Math.min(160, Math.round(orig.z + (action.dz ?? 10)))),
        };
        layers = [...layers, copy];
        selectedId = copy.id;
        appliedLabels.push(`Duplicated ${orig.name}`);
        break;
      }
      case 'ground_selected': {
        const sel = layers.find((l) => l.id === selectedId);
        if (!sel || sel.locked || !canEditLayer(sel, allowAdminEdits)) break;
        layers = layers.map((l) => (l.id === sel.id ? { ...l, y: 0 } : l));
        appliedLabels.push(`Grounded ${sel.name}`);
        break;
      }
      case 'stack_selected': {
        const sel = layers.find((l) => l.id === selectedId);
        if (!sel || sel.locked || !canEditLayer(sel, allowAdminEdits)) break;
        const baseLayer = layers.find(
          (l) => l.visible && l.id !== sel.id && l.kind === 'prefab' && l.prefabId === 'hex_base'
        );
        const y = baseLayer ? getBaseDeckY(baseLayer) : computeStackOnTopY(sel.id, compiledLayers);
        layers = layers.map((l) => (l.id === sel.id ? { ...l, y } : l));
        appliedLabels.push(`Stacked ${sel.name} at Y=${y}`);
        break;
      }
      case 'center_selected': {
        const sel = layers.find((l) => l.id === selectedId);
        if (!sel || sel.locked || !canEditLayer(sel, allowAdminEdits)) break;
        layers = layers.map((l) => (l.id === sel.id ? { ...l, x: 0, z: 0 } : l));
        appliedLabels.push(`Centered ${sel.name}`);
        break;
      }
    }
  }

  return {
    nextLayers: layers,
    nextSelectedId: selectedId,
    nextSceneName,
    appliedLabels,
    shouldFitCamera,
    requestedHistory,
  };
}

/**
 * Gemini Interactions API function tool declarations for the Cloud Creative Architect.
 */
export const GEMINI_BUILDER_TOOLS = [
  {
    type: 'function' as const,
    name: 'add_prefab',
    description:
      'Add one or more modular 3D Minecraft Bedrock structures to the scene. Leave x/y/z empty to automatically seat flush on the active hex_base deck.',
    parameters: {
      type: 'object',
      properties: {
        prefabId: {
          type: 'string',
          enum: PREFAB_LIBRARY.map((p) => p.id),
          description: 'Which 3D prefab structure to add.',
        },
        count: {
          type: 'integer',
          description: 'Number of copies to place (1 to 8).',
        },
        x: { type: 'number', description: 'Optional world X coordinate (-160 to 160).' },
        y: { type: 'number', description: 'Optional world Y coordinate (0 to 160).' },
        z: { type: 'number', description: 'Optional world Z coordinate (-160 to 160).' },
        rotationY: { type: 'integer', enum: [0, 90, 180, 270] },
        scale: { type: 'number', description: 'Scale factor from 0.5 to 2.0.' },
        materialTheme: {
          type: 'string',
          enum: MATERIAL_THEMES.map((t) => t.id),
        },
        name: { type: 'string', description: 'Optional friendly display name.' },
      },
      required: ['prefabId'],
    },
  },
  {
    type: 'function' as const,
    name: 'update_layer',
    description:
      'Move, nudge, rotate, mirror, resize, lock, hide, rename, or change the material theme of an existing structure.',
    parameters: {
      type: 'object',
      properties: {
        target: {
          type: 'string',
          description: 'Structure id, name, prefabId, "selected", "last", or "all".',
        },
        x: { type: 'number' },
        y: { type: 'number' },
        z: { type: 'number' },
        dx: { type: 'number', description: 'Relative X offset.' },
        dy: { type: 'number', description: 'Relative Y offset.' },
        dz: { type: 'number', description: 'Relative Z offset.' },
        rotationY: { type: 'integer', enum: [0, 90, 180, 270] },
        rotateBy: { type: 'number', description: 'Relative clockwise degrees (multiples of 90).' },
        scale: { type: 'number' },
        flipX: { type: 'boolean' },
        materialTheme: {
          type: 'string',
          enum: MATERIAL_THEMES.map((t) => t.id),
        },
        name: { type: 'string' },
      },
      required: ['target'],
    },
  },
  {
    type: 'function' as const,
    name: 'apply_theme_all',
    description: 'Swap every unlocked modular structure in the scene to a unified material palette.',
    parameters: {
      type: 'object',
      properties: {
        materialTheme: {
          type: 'string',
          enum: MATERIAL_THEMES.map((t) => t.id),
        },
      },
      required: ['materialTheme'],
    },
  },
  {
    type: 'function' as const,
    name: 'auto_create',
    description:
      'Auto-arrange the user’s existing structures cleanly or generate a full curated 3D preset composition.',
    parameters: {
      type: 'object',
      properties: {
        preset: {
          type: 'string',
          enum: ['arrange_current', 'survival_hex', 'hex_fortress', 'castle_keep', 'village_square'],
        },
      },
      required: ['preset'],
    },
  },
  {
    type: 'function' as const,
    name: 'remove_layer',
    description: 'Remove a structure from the scene.',
    parameters: {
      type: 'object',
      properties: {
        target: { type: 'string', description: 'Structure name, prefabId, "selected", or "last".' },
      },
      required: ['target'],
    },
  },
  {
    type: 'function' as const,
    name: 'duplicate_layer',
    description: 'Duplicate an existing structure slightly offset on the XZ plane.',
    parameters: {
      type: 'object',
      properties: {
        target: { type: 'string' },
        dx: { type: 'number' },
        dz: { type: 'number' },
      },
      required: ['target'],
    },
  },
  {
    type: 'function' as const,
    name: 'set_scene_name',
    description: 'Give the exported Minecraft pack a fitting, evocative name.',
    parameters: {
      type: 'object',
      properties: {
        name: { type: 'string' },
      },
      required: ['name'],
    },
  },
  {
    type: 'function' as const,
    name: 'clear_scene',
    description: 'Clear all structures from the scene before composing a brand new layout from scratch.',
    parameters: {
      type: 'object',
      properties: {},
    },
  },
];
