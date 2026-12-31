import type { BuildMode } from './voxelizer';
import type { TerrainStyle } from './terrainEngine';

export type GalleryCategory =
  | 'nature'
  | 'technoblade'
  | 'minecraft'
  | 'architecture'
  | 'fantasy';
export type GalleryFilter = 'all' | GalleryCategory;
export type GalleryAssetType =
  | 'terrain_scene'
  | 'relief_sculpture'
  | 'wall_mural'
  | 'pixel_blueprint';

export type GalleryAssetKey =
  | 'nature_alpine'
  | 'nature_waterfall'
  | 'nature_aurora'
  | 'nature_canyon'
  | 'techno_king'
  | 'techno_monument'
  | 'techno_banner'
  | 'mc_cherry_village'
  | 'mc_sunset_isle'
  | 'mc_end_citadel'
  | 'mc_nether_bastion'
  | 'mc_ocean_temple'
  | 'arch_marble_palace'
  | 'arch_torii_pond'
  | 'fantasy_jade_dragon'
  | 'fantasy_crystal_cavern'
  | 'tpl_castle_crest'
  | 'tpl_alpine_peak'
  | 'tpl_emerald_face';

export interface GalleryItemMeta {
  id: string;
  title: string;
  shortTitle: string;
  category: GalleryCategory;
  assetKey: GalleryAssetKey;
  assetType: GalleryAssetType;
  sourceKind: 'photo' | 'sample';
  description: string;
  tags: string[];
  aspectLabel: '4:3' | '1:1';
  recommendedBuildMode: BuildMode;
  recommendedWidth: number;
  recommendedDepth: number;
  recommendedPaintingW: number;
  recommendedPaintingH: number;
  recommendedStyle: 'hd' | 'pixel';
  recommendedTerrainStyle?: TerrainStyle;
  recommendedTerrainWaterLevel?: number;
  recommendedTerrainTrees?: boolean;
  recommendedTerrainStrata?: boolean;
  recommendedTerrainTrimSky?: boolean;
  recommendedTerrainSeed?: number;
}

export interface GalleryCategoryInfo {
  id: GalleryFilter;
  label: string;
}

export const GALLERY_CATEGORIES: GalleryCategoryInfo[] = [
  { id: 'all', label: 'All' },
  { id: 'nature', label: 'Nature' },
  { id: 'minecraft', label: 'Minecraft' },
  { id: 'technoblade', label: 'Technoblade' },
  { id: 'architecture', label: 'Architecture' },
  { id: 'fantasy', label: 'Fantasy' },
];

export const GALLERY_ITEMS_META: GalleryItemMeta[] = [
  {
    id: 'techno_king',
    title: 'Technoblade',
    shortTitle: 'Technoblade',
    category: 'technoblade',
    assetKey: 'techno_king',
    assetType: 'relief_sculpture',
    sourceKind: 'photo',
    description:
      'Original tribute artwork of a crowned pig warrior in a crimson fur cape holding an enchanted diamond blade over a golden sunset fortress.',
    tags: ['technoblade', 'legend', 'pig', 'crown', 'king', 'sword', 'cape', 'fortress', 'sunset', 'tribute'],
    aspectLabel: '4:3',
    recommendedBuildMode: 'relief',
    recommendedWidth: 96,
    recommendedDepth: 10,
    recommendedPaintingW: 4,
    recommendedPaintingH: 3,
    recommendedStyle: 'hd',
  },
  {
    id: 'techno_monument',
    title: 'Crown & Poppy Shrine',
    shortTitle: 'Crown Shrine',
    category: 'technoblade',
    assetKey: 'techno_monument',
    assetType: 'wall_mural',
    sourceKind: 'photo',
    description:
      'Golden crown resting atop an obsidian and marble pedestal beside a planted diamond sword, blooming red poppies, and terraced potato crops at dusk.',
    tags: ['technoblade', 'crown', 'shrine', 'memorial', 'poppy', 'potato', 'sword', 'tribute', 'sunset'],
    aspectLabel: '4:3',
    recommendedBuildMode: 'wall',
    recommendedWidth: 96,
    recommendedDepth: 2,
    recommendedPaintingW: 4,
    recommendedPaintingH: 3,
    recommendedStyle: 'hd',
  },
  {
    id: 'mc_cherry_village',
    title: 'Cherry Blossom Village',
    shortTitle: 'Cherry Grove',
    category: 'minecraft',
    assetKey: 'mc_cherry_village',
    assetType: 'wall_mural',
    sourceKind: 'photo',
    description:
      'Warm shader vista of timber cottages tucked into a blooming pink cherry grove above a turquoise river bridge and snowy mountain peak.',
    tags: ['minecraft', 'cherry', 'blossom', 'village', 'shaders', 'mountain', 'river', 'bridge', 'cozy'],
    aspectLabel: '4:3',
    recommendedBuildMode: 'wall',
    recommendedWidth: 112,
    recommendedDepth: 2,
    recommendedPaintingW: 4,
    recommendedPaintingH: 3,
    recommendedStyle: 'hd',
  },
  {
    id: 'mc_sunset_isle',
    title: 'Sky Isle Shrine',
    shortTitle: 'Sky Isle',
    category: 'minecraft',
    assetKey: 'mc_sunset_isle',
    assetType: 'terrain_scene',
    sourceKind: 'photo',
    description:
      'Mossy coastal and sky island crowned with oak trees and glowing twin waterfalls pouring into misty canyon waters at golden hour.',
    tags: ['minecraft', 'floating', 'island', 'shrine', 'waterfall', 'sunset', 'shaders', 'sky', 'fantasy', 'terrain'],
    aspectLabel: '4:3',
    recommendedBuildMode: 'terrain',
    recommendedWidth: 72,
    recommendedDepth: 28,
    recommendedPaintingW: 4,
    recommendedPaintingH: 3,
    recommendedStyle: 'hd',
    recommendedTerrainStyle: 'island',
    recommendedTerrainWaterLevel: 22,
    recommendedTerrainTrees: true,
    recommendedTerrainStrata: true,
    recommendedTerrainTrimSky: true,
    recommendedTerrainSeed: 404,
  },
  {
    id: 'nature_alpine',
    title: 'Dolomite Sunrise Lake',
    shortTitle: 'Alpine Lake',
    category: 'nature',
    assetKey: 'nature_alpine',
    assetType: 'terrain_scene',
    sourceKind: 'photo',
    description:
      'Crystal-clear emerald alpine lake mirroring jagged snow-dusted peaks, conifer slopes, and morning pine mist under golden sunrise light.',
    tags: ['nature', 'lake', 'mountain', 'dolomite', 'sunrise', 'forest', 'pine', 'water', 'landscape', 'terrain'],
    aspectLabel: '4:3',
    recommendedBuildMode: 'terrain',
    recommendedWidth: 80,
    recommendedDepth: 32,
    recommendedPaintingW: 4,
    recommendedPaintingH: 3,
    recommendedStyle: 'hd',
    recommendedTerrainStyle: 'alpine',
    recommendedTerrainWaterLevel: 26,
    recommendedTerrainTrees: true,
    recommendedTerrainStrata: true,
    recommendedTerrainTrimSky: true,
    recommendedTerrainSeed: 101,
  },
  {
    id: 'nature_waterfall',
    title: 'Autumn Cascade Falls',
    shortTitle: 'Waterfall',
    category: 'nature',
    assetKey: 'nature_waterfall',
    assetType: 'terrain_scene',
    sourceKind: 'photo',
    description:
      'Multi-tier forest waterfall framed by amber and crimson autumn maples, mossy boulders, turquoise rapids, and soft golden sunbeams.',
    tags: ['nature', 'waterfall', 'autumn', 'forest', 'trees', 'river', 'sunbeams', 'moss', 'landscape', 'terrain'],
    aspectLabel: '4:3',
    recommendedBuildMode: 'terrain',
    recommendedWidth: 80,
    recommendedDepth: 32,
    recommendedPaintingW: 4,
    recommendedPaintingH: 3,
    recommendedStyle: 'hd',
    recommendedTerrainStyle: 'spot',
    recommendedTerrainWaterLevel: 24,
    recommendedTerrainTrees: true,
    recommendedTerrainStrata: true,
    recommendedTerrainTrimSky: true,
    recommendedTerrainSeed: 202,
  },
  {
    id: 'nature_aurora',
    title: 'Aurora Borealis Fjord',
    shortTitle: 'Aurora Fjord',
    category: 'nature',
    assetKey: 'nature_aurora',
    assetType: 'wall_mural',
    sourceKind: 'photo',
    description:
      'Vivid emerald and violet northern lights arching over a mirror-still Nordic fjord, jagged snowy peaks, and warm pine shoreline cabins.',
    tags: ['nature', 'aurora', 'northern', 'lights', 'fjord', 'snow', 'night', 'cabin', 'lake', 'landscape'],
    aspectLabel: '4:3',
    recommendedBuildMode: 'wall',
    recommendedWidth: 112,
    recommendedDepth: 2,
    recommendedPaintingW: 4,
    recommendedPaintingH: 3,
    recommendedStyle: 'hd',
  },
  {
    id: 'nature_canyon',
    title: 'Red Rock Arch Sunset',
    shortTitle: 'Canyon Arch',
    category: 'nature',
    assetKey: 'nature_canyon',
    assetType: 'terrain_scene',
    sourceKind: 'photo',
    description:
      'Stepped terracotta mesas and red sandstone cliffs carved by a winding turquoise river canyon glowing in sunset amber.',
    tags: ['nature', 'canyon', 'desert', 'arch', 'terracotta', 'sunset', 'mesa', 'river', 'landscape', 'terrain'],
    aspectLabel: '4:3',
    recommendedBuildMode: 'terrain',
    recommendedWidth: 76,
    recommendedDepth: 30,
    recommendedPaintingW: 4,
    recommendedPaintingH: 3,
    recommendedStyle: 'hd',
    recommendedTerrainStyle: 'canyon',
    recommendedTerrainWaterLevel: 18,
    recommendedTerrainTrees: false,
    recommendedTerrainStrata: true,
    recommendedTerrainTrimSky: true,
    recommendedTerrainSeed: 303,
  },
  {
    id: 'mc_end_citadel',
    title: 'Ender Obsidian Citadel',
    shortTitle: 'End Citadel',
    category: 'minecraft',
    assetKey: 'mc_end_citadel',
    assetType: 'relief_sculpture',
    sourceKind: 'photo',
    description:
      'Floating obsidian and purpur spire rising through swirling cosmic violet mist with glowing end rods and a golden beacon beam.',
    tags: ['minecraft', 'end', 'obsidian', 'purpur', 'citadel', 'floating', 'beacon', 'void', 'castle'],
    aspectLabel: '4:3',
    recommendedBuildMode: 'relief',
    recommendedWidth: 96,
    recommendedDepth: 12,
    recommendedPaintingW: 4,
    recommendedPaintingH: 3,
    recommendedStyle: 'hd',
  },
  {
    id: 'mc_nether_bastion',
    title: 'Molten Nether Bridge',
    shortTitle: 'Nether Bridge',
    category: 'minecraft',
    assetKey: 'mc_nether_bastion',
    assetType: 'terrain_scene',
    sourceKind: 'photo',
    description:
      'Grounded basalt and blackstone volcanic caldera terrain with magma fissures and rugged dark ridges inspired by the Nether.',
    tags: ['minecraft', 'nether', 'bastion', 'bridge', 'lava', 'blackstone', 'soul', 'lantern', 'fortress', 'volcanic', 'terrain'],
    aspectLabel: '4:3',
    recommendedBuildMode: 'terrain',
    recommendedWidth: 72,
    recommendedDepth: 28,
    recommendedPaintingW: 4,
    recommendedPaintingH: 3,
    recommendedStyle: 'hd',
    recommendedTerrainStyle: 'volcanic',
    recommendedTerrainWaterLevel: 0,
    recommendedTerrainTrees: false,
    recommendedTerrainStrata: true,
    recommendedTerrainTrimSky: true,
    recommendedTerrainSeed: 505,
  },
  {
    id: 'mc_ocean_temple',
    title: 'Prismarine Ocean Monument',
    shortTitle: 'Ocean Temple',
    category: 'minecraft',
    assetKey: 'mc_ocean_temple',
    assetType: 'wall_mural',
    sourceKind: 'photo',
    description:
      'Sunlit underwater prismarine temple glowing with sea lanterns amid vibrant coral reefs and shimmering sapphire sunbeams.',
    tags: ['minecraft', 'ocean', 'monument', 'temple', 'prismarine', 'coral', 'underwater', 'sea', 'lantern'],
    aspectLabel: '4:3',
    recommendedBuildMode: 'wall',
    recommendedWidth: 112,
    recommendedDepth: 2,
    recommendedPaintingW: 4,
    recommendedPaintingH: 3,
    recommendedStyle: 'hd',
  },
  {
    id: 'techno_banner',
    title: 'Royal Crown Banner',
    shortTitle: 'Crown Banner',
    category: 'technoblade',
    assetKey: 'techno_banner',
    assetType: 'wall_mural',
    sourceKind: 'photo',
    description:
      'Crimson-and-gold royal banner bearing an ornate golden crown flying proudly over sunlit stone battlements, wheat fields, and red poppies.',
    tags: ['technoblade', 'banner', 'flag', 'crown', 'crimson', 'gold', 'fortress', 'poppy', 'tribute', 'sunset'],
    aspectLabel: '4:3',
    recommendedBuildMode: 'wall',
    recommendedWidth: 96,
    recommendedDepth: 2,
    recommendedPaintingW: 4,
    recommendedPaintingH: 3,
    recommendedStyle: 'hd',
  },
  {
    id: 'arch_marble_palace',
    title: 'Ivory Marble Palace',
    shortTitle: 'Marble Palace',
    category: 'architecture',
    assetKey: 'arch_marble_palace',
    assetType: 'relief_sculpture',
    sourceKind: 'photo',
    description:
      'Symmetrical white marble domed mausoleum with slender minarets mirrored across a serene lotus reflecting pool at rose-gold dawn.',
    tags: ['architecture', 'marble', 'palace', 'dome', 'symmetry', 'dawn', 'reflection', 'lotus', 'monument'],
    aspectLabel: '4:3',
    recommendedBuildMode: 'relief',
    recommendedWidth: 112,
    recommendedDepth: 12,
    recommendedPaintingW: 4,
    recommendedPaintingH: 3,
    recommendedStyle: 'hd',
  },
  {
    id: 'arch_torii_pond',
    title: 'Bamboo Torii Sanctuary',
    shortTitle: 'Torii Pond',
    category: 'architecture',
    assetKey: 'arch_torii_pond',
    assetType: 'relief_sculpture',
    sourceKind: 'photo',
    description:
      'Vermilion torii gate rising above a mossy koi pond framed by towering emerald bamboo, cherry blossoms, and warm stone lanterns.',
    tags: ['architecture', 'torii', 'shrine', 'japanese', 'bamboo', 'koi', 'pond', 'sakura', 'lantern', 'bridge'],
    aspectLabel: '4:3',
    recommendedBuildMode: 'relief',
    recommendedWidth: 96,
    recommendedDepth: 12,
    recommendedPaintingW: 4,
    recommendedPaintingH: 3,
    recommendedStyle: 'hd',
  },
  {
    id: 'fantasy_jade_dragon',
    title: 'Celestial Jade Dragon',
    shortTitle: 'Jade Dragon',
    category: 'fantasy',
    assetKey: 'fantasy_jade_dragon',
    assetType: 'wall_mural',
    sourceKind: 'photo',
    description:
      'Luminous emerald jade and burnished gold eastern dragon coiled around a misty floating spire mountain with glowing hanging lanterns.',
    tags: ['fantasy', 'dragon', 'jade', 'emerald', 'gold', 'mythic', 'sky', 'clouds', 'lantern', 'mountain'],
    aspectLabel: '4:3',
    recommendedBuildMode: 'wall',
    recommendedWidth: 112,
    recommendedDepth: 2,
    recommendedPaintingW: 4,
    recommendedPaintingH: 3,
    recommendedStyle: 'hd',
  },
  {
    id: 'fantasy_crystal_cavern',
    title: 'Amethyst Crystal Cavern',
    shortTitle: 'Crystal Cave',
    category: 'fantasy',
    assetKey: 'fantasy_crystal_cavern',
    assetType: 'wall_mural',
    sourceKind: 'photo',
    description:
      'Subterranean cavern bursting with glowing violet amethyst and cyan crystal clusters reflecting across a quiet lantern-lit lagoon.',
    tags: ['fantasy', 'crystal', 'cavern', 'amethyst', 'cyan', 'cave', 'glow', 'lagoon', 'lantern', 'underground'],
    aspectLabel: '4:3',
    recommendedBuildMode: 'wall',
    recommendedWidth: 112,
    recommendedDepth: 2,
    recommendedPaintingW: 4,
    recommendedPaintingH: 3,
    recommendedStyle: 'hd',
  },
  {
    id: 'tpl_castle_crest',
    title: 'Castle Crest',
    shortTitle: 'Castle',
    category: 'minecraft',
    assetKey: 'tpl_castle_crest',
    assetType: 'pixel_blueprint',
    sourceKind: 'sample',
    description:
      'Classic 32×32 heraldic shield pixel emblem with stone towers, terracotta roofs, meadow base, and a small royal crown.',
    tags: ['minecraft', 'castle', 'crest', 'shield', 'pixel', 'starter', 'build'],
    aspectLabel: '1:1',
    recommendedBuildMode: 'wall',
    recommendedWidth: 32,
    recommendedDepth: 2,
    recommendedPaintingW: 2,
    recommendedPaintingH: 2,
    recommendedStyle: 'pixel',
  },
  {
    id: 'tpl_alpine_peak',
    title: 'Voxel Alpine Peak',
    shortTitle: 'Peak',
    category: 'nature',
    assetKey: 'tpl_alpine_peak',
    assetType: 'relief_sculpture',
    sourceKind: 'sample',
    description:
      'Crisp 32×32 blocky snow-capped peak above evergreen foothills and a reflective blue lake — great for quick 3D relief builds.',
    tags: ['nature', 'mountain', 'snow', 'lake', 'pixel', 'relief', 'starter'],
    aspectLabel: '1:1',
    recommendedBuildMode: 'relief',
    recommendedWidth: 32,
    recommendedDepth: 10,
    recommendedPaintingW: 2,
    recommendedPaintingH: 2,
    recommendedStyle: 'pixel',
  },
  {
    id: 'tpl_emerald_face',
    title: 'Moss Guardian',
    shortTitle: 'Guardian',
    category: 'minecraft',
    assetKey: 'tpl_emerald_face',
    assetType: 'pixel_blueprint',
    sourceKind: 'sample',
    description:
      'Iconic 16×16 mossy voxel mosaic inspired by classic block textures — ideal for compact 1×1 paintings or starter walls.',
    tags: ['minecraft', 'moss', 'green', 'pixel', 'block', 'starter', 'emblem'],
    aspectLabel: '1:1',
    recommendedBuildMode: 'wall',
    recommendedWidth: 16,
    recommendedDepth: 2,
    recommendedPaintingW: 1,
    recommendedPaintingH: 1,
    recommendedStyle: 'pixel',
  },
];

export const ASSET_TYPE_LABELS: Record<GalleryAssetType, string> = {
  terrain_scene: '3D Terrain',
  relief_sculpture: '3D Relief',
  wall_mural: 'Wall Build',
  pixel_blueprint: 'Blueprint',
};

export function validateGalleryItem(item: GalleryItemMeta): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (!item.id || !/^[a-z0-9_]+$/.test(item.id)) errors.push('Invalid item id.');
  if (!item.title.trim()) errors.push('Missing title.');
  if (!item.description.trim()) errors.push('Missing description.');
  if (item.recommendedWidth < 4 || item.recommendedWidth > 320) errors.push('Width out of range.');
  if (item.recommendedDepth < 1 || item.recommendedDepth > 128) errors.push('Depth out of range.');
  if (item.assetType === 'terrain_scene') {
    if (item.recommendedBuildMode !== 'terrain') {
      errors.push('Terrain scene must use terrain build mode.');
    }
    if (!item.recommendedTerrainStyle) {
      errors.push('Terrain scene missing recommendedTerrainStyle.');
    }
  }
  return { valid: errors.length === 0, errors };
}

export const CATEGORY_LABELS: Record<GalleryCategory, string> = {
  nature: 'Nature',
  technoblade: 'Technoblade',
  minecraft: 'Minecraft',
  architecture: 'Architecture',
  fantasy: 'Fantasy',
};

export function filterGalleryItems<T extends Pick<GalleryItemMeta, 'category' | 'title' | 'description' | 'tags'>>(
  items: T[],
  category: GalleryFilter,
  query = ''
): T[] {
  const normalized = query.trim().toLowerCase();
  return items.filter((item) => {
    if (category !== 'all' && item.category !== category) return false;
    if (!normalized) return true;
    if (item.title.toLowerCase().includes(normalized)) return true;
    if (item.description.toLowerCase().includes(normalized)) return true;
    if (item.category.toLowerCase().includes(normalized)) return true;
    return item.tags.some((tag) => tag.toLowerCase().includes(normalized));
  });
}

export function countGalleryByCategory(
  items: Pick<GalleryItemMeta, 'category'>[]
): Record<GalleryFilter, number> {
  const counts: Record<GalleryFilter, number> = {
    all: items.length,
    nature: 0,
    technoblade: 0,
    minecraft: 0,
    architecture: 0,
    fantasy: 0,
  };
  for (const item of items) {
    counts[item.category] += 1;
  }
  return counts;
}

export function getGalleryItemById<T extends Pick<GalleryItemMeta, 'id'>>(
  items: T[],
  id: string
): T | undefined {
  return items.find((item) => item.id === id);
}

export function formatGalleryMetaLine(item: GalleryItemMeta, context: 'builder' | 'painting'): string {
  const cat = CATEGORY_LABELS[item.category];
  if (context === 'painting') {
    const styleLabel = item.recommendedStyle === 'pixel' ? 'Pixel art' : 'HD photo';
    return `${cat} · ${item.recommendedPaintingW}×${item.recommendedPaintingH} blocks · ${styleLabel}`;
  }
  const modeLabel =
    item.recommendedBuildMode.charAt(0).toUpperCase() + item.recommendedBuildMode.slice(1);
  return `${cat} · ${modeLabel} · ${item.recommendedWidth} blocks`;
}
