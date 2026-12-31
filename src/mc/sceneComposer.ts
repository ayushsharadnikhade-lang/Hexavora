import { PREFAB_BY_ID, type MaterialThemeId, type PrefabId } from './prefabs';
import type { CompiledSceneLayer, LayerRotationY, SceneLayer } from './sceneMerger';

export type AutoCreatePresetId =
  | 'arrange_current'
  | 'survival_hex'
  | 'hex_fortress'
  | 'castle_keep'
  | 'village_square';

export interface AutoCreatePreset {
  id: AutoCreatePresetId;
  label: string;
  description: string;
}

export const AUTO_CREATE_PRESETS: AutoCreatePreset[] = [
  {
    id: 'arrange_current',
    label: 'Auto-Arrange My Pieces',
    description: 'Snap bases at center, towers on corners, houses & accents flush inside.',
  },
  {
    id: 'survival_hex',
    label: 'Playable Survival Hex Base',
    description: 'Walkable MCPE base: Storage Vault, Forge, Level-30 Enchant Tower, House, Lightable Portal & Towers.',
  },
  {
    id: 'hex_fortress',
    label: 'Hex Fortress Base',
    description: 'Hex Base + 2 Watchtowers + House + Enchanting Tower + Forge + Portal + Fountain.',
  },
  {
    id: 'castle_keep',
    label: 'Castle Keep',
    description: 'Walled courtyard with 4 corner Watchtowers, Forge, House, Storage & Fountain.',
  },
  {
    id: 'village_square',
    label: 'Village Square',
    description: 'Central Fountain surrounded by Houses, Enchanting Tower, Storage & Pine Trees.',
  },
];

const EMPTY_BUFFER = { width: 1, height: 1, data: new Uint8ClampedArray([0, 0, 0, 0]) };

export function createPrefabLayer(
  prefabId: PrefabId,
  overrides: Partial<SceneLayer> = {},
  seq: number = Date.now()
): SceneLayer {
  const def = PREFAB_BY_ID[prefabId];
  return {
    id: `prefab_${prefabId}_${seq}_${Math.random().toString(36).slice(2, 6)}`,
    kind: 'prefab',
    prefabId,
    materialTheme: 'default' as MaterialThemeId,
    scale: 1,
    flipX: false,
    locked: false,
    name: def.name,
    sourceId: `prefab_${prefabId}`,
    buffer: EMPTY_BUFFER,
    previewUrl: '',
    originalWidth: 16,
    originalHeight: 16,
    isSample: true,
    visible: true,
    accentColor: def.accentHex,
    mode: 'statue',
    width: 16,
    depth: 16,
    facing: 'south',
    alphaThreshold: 128,
    dither: false,
    hollow: false,
    invertDepth: false,
    smoothHeight: true,
    addPedestal: false,
    sculptStyle: 'cinematic',
    sculptDetail: 60,
    removeBg: false,
    bgTolerance: 24,
    brightness: 0,
    contrast: 0,
    saturation: 0,
    sharpen: 0,
    x: 0,
    y: 0,
    z: 0,
    rotationY: 0,
    ...overrides,
  };
}

function getRole(layer: SceneLayer): 'base' | 'tower' | 'building' | 'accent' | 'wall' | 'foliage' {
  if (layer.kind === 'prefab' && layer.prefabId) {
    return PREFAB_BY_ID[layer.prefabId].role;
  }
  return layer.mode === 'floor' ? 'base' : 'building';
}

export function getBaseDeckY(baseLayer: SceneLayer, fallbackHeight = 1): number {
  if (baseLayer.kind === 'prefab' && baseLayer.prefabId === 'hex_base') {
    const scale = Math.max(0.5, Math.min(2.0, baseLayer.scale ?? 1));
    const nsy = Math.abs(scale - 1) < 0.04 ? 6 : Math.max(1, Math.round(6 * scale));
    // Grass deck sits at unscaled y=4 (spanning [4, 5)); top of highest scaled row matching sy=4 is exact flush Y.
    return baseLayer.y + Math.ceil((5 * nsy) / 6);
  }
  const baseDef = baseLayer.prefabId ? PREFAB_BY_ID[baseLayer.prefabId] : null;
  if (baseDef && baseDef.surfaceOffsetY > 0) {
    return baseLayer.y + Math.round(baseDef.surfaceOffsetY * (baseLayer.scale ?? 1));
  }
  return baseLayer.y + Math.max(1, fallbackHeight);
}

/**
 * Smartly auto-arranges ANY mix of bases, watchtowers, houses, enchanting towers,
 * accents, trees, and uploaded photos into a cohesive non-overlapping 3D base layout.
 */
export function autoArrangeExistingLayers(
  layers: SceneLayer[],
  compiledLayers?: CompiledSceneLayer[],
  allowAdminEdits = true
): SceneLayer[] {
  if (layers.length === 0) return layers;

  const sizeMap = new Map<string, { sx: number; sy: number; sz: number }>();
  if (compiledLayers) {
    for (const cl of compiledLayers) {
      sizeMap.set(cl.layer.id, {
        sx: cl.grid.sizeX,
        sy: cl.grid.sizeY,
        sz: cl.grid.sizeZ,
      });
    }
  }

  const getDim = (l: SceneLayer) => {
    const found = sizeMap.get(l.id);
    if (found) return found;
    return { sx: Math.max(6, l.width), sy: 10, sz: Math.max(6, l.depth) };
  };

  const baseLayer = layers.find((l) => l.visible && getRole(l) === 'base');
  const groundY = baseLayer ? getBaseDeckY(baseLayer, getDim(baseLayer).sy) : 0;
  const baseRadius = baseLayer ? Math.round(Math.min(getDim(baseLayer).sx, getDim(baseLayer).sz) * 0.36) : 22;

  const towers: SceneLayer[] = [];
  const buildings: SceneLayer[] = [];
  const accents: SceneLayer[] = [];
  const walls: SceneLayer[] = [];
  const foliage: SceneLayer[] = [];

  for (const l of layers) {
    if (baseLayer && l.id === baseLayer.id) continue;
    const role = getRole(l);
    if (role === 'tower') towers.push(l);
    else if (role === 'accent') accents.push(l);
    else if (role === 'wall') walls.push(l);
    else if (role === 'foliage') foliage.push(l);
    else buildings.push(l);
  }

  const placement = new Map<string, Partial<SceneLayer>>();
  if (baseLayer) {
    placement.set(baseLayer.id, { x: 0, y: 0, z: 0, rotationY: 0 });
  }

  // Place towers around the outer corners of the base deck
  const towerSpots: { x: number; z: number; rot: LayerRotationY }[] = [
    { x: -Math.round(baseRadius * 0.72), z: -Math.round(baseRadius * 0.62), rot: 0 },
    { x: Math.round(baseRadius * 0.72), z: -Math.round(baseRadius * 0.62), rot: 0 },
    { x: -Math.round(baseRadius * 0.72), z: Math.round(baseRadius * 0.62), rot: 180 },
    { x: Math.round(baseRadius * 0.72), z: Math.round(baseRadius * 0.62), rot: 180 },
  ];
  towers.forEach((t, idx) => {
    const slot = towerSpots[idx % towerSpots.length];
    const ringBoost = Math.floor(idx / towerSpots.length) * 10;
    placement.set(t.id, {
      x: slot.x + Math.sign(slot.x) * ringBoost,
      y: groundY,
      z: slot.z + Math.sign(slot.z) * ringBoost,
      rotationY: slot.rot,
    });
  });

  // Place centerpiece accent (e.g. Fountain / Portal) in front/center
  accents.forEach((a, idx) => {
    if (idx === 0) {
      placement.set(a.id, { x: 0, y: groundY, z: 0, rotationY: 0 });
    } else {
      const side = idx % 2 === 1 ? -1 : 1;
      placement.set(a.id, {
        x: side * Math.round(baseRadius * 0.48),
        y: groundY,
        z: Math.round(baseRadius * 0.42),
        rotationY: side < 0 ? 90 : 270,
      });
    }
  });

  // Place houses, forges, storage, and custom photos in a clean horseshoe ring around center
  const buildingSpots: { x: number; z: number; rot: LayerRotationY }[] = [
    { x: 0, z: -Math.round(baseRadius * 0.62), rot: 0 },
    { x: -Math.round(baseRadius * 0.62), z: 0, rot: 90 },
    { x: Math.round(baseRadius * 0.62), z: 0, rot: 270 },
    { x: 0, z: Math.round(baseRadius * 0.62), rot: 180 },
  ];
  buildings.forEach((bld, idx) => {
    const slot = buildingSpots[idx % buildingSpots.length];
    const expand = Math.floor(idx / buildingSpots.length) * 13;
    const x = slot.x === 0 ? (idx >= 4 ? (idx % 2 === 0 ? -12 : 12) : 0) : slot.x + Math.sign(slot.x) * expand;
    const z = slot.z === 0 ? (idx >= 4 ? (idx % 2 === 0 ? -10 : 10) : 0) : slot.z + Math.sign(slot.z) * expand;
    placement.set(bld.id, { x, y: groundY, z, rotationY: slot.rot });
  });

  // Place wall segments along outer edges
  const wallSpots: { x: number; z: number; rot: LayerRotationY }[] = [
    { x: 0, z: -baseRadius - 3, rot: 0 },
    { x: baseRadius + 3, z: 0, rot: 90 },
    { x: -baseRadius - 3, z: 0, rot: 270 },
    { x: 0, z: baseRadius + 3, rot: 180 },
  ];
  walls.forEach((w, idx) => {
    const slot = wallSpots[idx % wallSpots.length];
    placement.set(w.id, { x: slot.x, y: groundY, z: slot.z, rotationY: slot.rot });
  });

  // Place pine trees neatly around inner corners
  const treeSpots = [
    { x: -Math.round(baseRadius * 0.36), z: -Math.round(baseRadius * 0.36) },
    { x: Math.round(baseRadius * 0.36), z: -Math.round(baseRadius * 0.36) },
    { x: -Math.round(baseRadius * 0.36), z: Math.round(baseRadius * 0.36) },
    { x: Math.round(baseRadius * 0.36), z: Math.round(baseRadius * 0.36) },
  ];
  foliage.forEach((tr, idx) => {
    const slot = treeSpots[idx % treeSpots.length];
    placement.set(tr.id, { x: slot.x, y: groundY, z: slot.z, rotationY: 0 });
  });

  return layers.map((l) => {
    const patch = placement.get(l.id);
    if (!patch || l.locked || (l.adminOnly && !allowAdminEdits)) return l;
    return { ...l, ...patch };
  });
}

/**
 * Starter scene opened immediately in the 3D Builder:
 * Hexagonal Base with Watchtower, Cozy House, and Enchanting Tower sitting flush on deck.
 */
export function createStarterBuilderLayers(): SceneLayer[] {
  const base = createPrefabLayer('hex_base', { x: 0, y: 0, z: 0, rotationY: 0, scale: 1.3 }, 1);
  const deckY = getBaseDeckY(base);
  return [
    base,
    createPrefabLayer('watchtower', { x: -12, y: deckY, z: -11, rotationY: 0 }, 2),
    createPrefabLayer('enchant_tower', { x: 12, y: deckY, z: -10, rotationY: 0 }, 3),
    createPrefabLayer('house', { x: -2, y: deckY, z: 8, rotationY: 0 }, 4),
    createPrefabLayer('pine_tree', { x: 11, y: deckY, z: 9, rotationY: 0 }, 5),
  ];
}

/**
 * Generates a full modular 3D scene from scratch for one-tap Auto Create presets.
 */
export function generateAutoPresetLayers(presetId: Exclude<AutoCreatePresetId, 'arrange_current'>): SceneLayer[] {
  let seq = 1;
  const p = (id: PrefabId, overrides: Partial<SceneLayer>) => createPrefabLayer(id, overrides, seq++);

  if (presetId === 'survival_hex') {
    const base = p('hex_base', { x: 0, y: 0, z: 0, rotationY: 0, scale: 1.55 });
    const deckY = getBaseDeckY(base);
    return [
      base,
      p('fountain', { name: 'Central Oasis', x: 0, y: deckY, z: 0, rotationY: 0 }),
      p('enchant_tower', { name: 'Level-30 Enchant Spire', x: 0, y: deckY, z: -17, rotationY: 0, materialTheme: 'deepslate' }),
      p('house', { name: 'Starter Cabin', x: -16, y: deckY, z: -3, rotationY: 90, materialTheme: 'spruce' }),
      p('forge', { name: 'Smelter & Forge', x: 16, y: deckY, z: -3, rotationY: 270, materialTheme: 'stone' }),
      p('storage_vault', { name: 'Loot Vault', x: -15, y: deckY, z: 12, rotationY: 90, materialTheme: 'deepslate' }),
      p('portal_shrine', { name: 'Nether Gate', x: 15, y: deckY, z: 12, rotationY: 270, materialTheme: 'nether' }),
      p('watchtower', { name: 'NW Lookout', x: -16, y: deckY, z: -16, rotationY: 0, materialTheme: 'stone' }),
      p('watchtower', { name: 'NE Lookout', x: 16, y: deckY, z: -16, rotationY: 0, materialTheme: 'stone' }),
    ];
  }

  if (presetId === 'hex_fortress') {
    const base = p('hex_base', { x: 0, y: 0, z: 0, rotationY: 0, scale: 1.5 });
    const deckY = getBaseDeckY(base);
    return [
      base,
      p('watchtower', { x: -15, y: deckY, z: -13, rotationY: 0 }),
      p('watchtower', { x: 15, y: deckY, z: -13, rotationY: 0 }),
      p('enchant_tower', { x: -16, y: deckY, z: 7, rotationY: 90 }),
      p('house', { x: 15, y: deckY, z: 5, rotationY: 270 }),
      p('forge', { x: 0, y: deckY, z: -15, rotationY: 0 }),
      p('portal_shrine', { x: 0, y: deckY, z: 15, rotationY: 180 }),
      p('fountain', { x: 0, y: deckY, z: 0, rotationY: 0 }),
      p('pine_tree', { x: -9, y: deckY, z: -4, rotationY: 0 }),
      p('pine_tree', { x: 9, y: deckY, z: -4, rotationY: 0 }),
    ];
  }

  if (presetId === 'castle_keep') {
    return [
      p('fountain', { x: 0, y: 0, z: 0, rotationY: 0 }),
      p('house', { x: -11, y: 0, z: -2, rotationY: 90 }),
      p('forge', { x: 11, y: 0, z: -2, rotationY: 270 }),
      p('storage_vault', { x: 0, y: 0, z: -12, rotationY: 0 }),
      p('watchtower', { x: -18, y: 0, z: -18, rotationY: 0 }),
      p('watchtower', { x: 18, y: 0, z: -18, rotationY: 0 }),
      p('watchtower', { x: -18, y: 0, z: 16, rotationY: 180 }),
      p('watchtower', { x: 18, y: 0, z: 16, rotationY: 180 }),
      p('wall_segment', { x: -7, y: 0, z: -19, rotationY: 0 }),
      p('wall_segment', { x: 7, y: 0, z: -19, rotationY: 0 }),
      p('wall_segment', { x: -19, y: 0, z: -1, rotationY: 270 }),
      p('wall_segment', { x: 19, y: 0, z: -1, rotationY: 90 }),
      p('arch_bridge', { x: 0, y: 0, z: 16, rotationY: 90 }),
    ];
  }

  // village_square
  return [
    p('fountain', { x: 0, y: 0, z: 0, rotationY: 0 }),
    p('house', { x: -13, y: 0, z: -10, rotationY: 0 }),
    p('house', { x: 13, y: 0, z: -10, rotationY: 0, materialTheme: 'spruce' }),
    p('enchant_tower', { x: 0, y: 0, z: -16, rotationY: 0 }),
    p('storage_vault', { x: -14, y: 0, z: 7, rotationY: 90 }),
    p('forge', { x: 14, y: 0, z: 7, rotationY: 270 }),
    p('pine_tree', { x: -7, y: 0, z: 14, rotationY: 0 }),
    p('pine_tree', { x: 7, y: 0, z: 14, rotationY: 0 }),
    p('pine_tree', { x: -9, y: 0, z: -1, rotationY: 0 }),
  ];
}
