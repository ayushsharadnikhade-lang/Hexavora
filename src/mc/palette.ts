export type BlockCategory =
  | 'concrete'
  | 'wool'
  | 'terracotta'
  | 'wood'
  | 'stone'
  | 'natural';

export interface MinecraftBlock {
  /** Modern flattened Bedrock Edition block identifier (1.20.50+/1.21+) */
  id: string;
  name: string;
  category: BlockCategory;
  rgb: [number, number, number];
  /** Precomputed OKLab perceptual color coordinates [L, a, b] for high-accuracy matching */
  oklab: [number, number, number];
  hex: string;
  /** Surface finish hint for 3D preview shader/material variance */
  finish: 'matte' | 'rough' | 'smooth' | 'mineral';
  /** True for light-emitting blocks that glow brightly in Sunset/Night 3D preview */
  emissive?: boolean;
  /** Non-cube rendering shape hint for 3D preview */
  shape?: 'rod' | 'glass' | 'bars';
}

export const CATEGORY_LABELS: Record<BlockCategory, string> = {
  concrete: 'Concrete',
  wool: 'Wool',
  terracotta: 'Terracotta',
  wood: 'Planks & Wood',
  stone: 'Stone & Brick',
  natural: 'Natural & Ore',
};

export const ALL_CATEGORIES: BlockCategory[] = [
  'concrete',
  'wool',
  'terracotta',
  'wood',
  'stone',
  'natural',
];

function rgbToHex(r: number, g: number, b: number): string {
  const to = (n: number) => n.toString(16).padStart(2, '0');
  return `#${to(r)}${to(g)}${to(b)}`.toUpperCase();
}

/** Convert 8-bit sRGB [0..255] to perceptual OKLab [L, a, b] (Björn Ottosson). */
function srgbToLinear(c: number): number {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

export function rgbToOkLab(r: number, g: number, bl: number): [number, number, number] {
  const lr = srgbToLinear(r);
  const lg = srgbToLinear(g);
  const lb = srgbToLinear(bl);

  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);

  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function b(
  id: string,
  name: string,
  category: BlockCategory,
  r: number,
  g: number,
  bl: number,
  finish: MinecraftBlock['finish'] = 'matte',
  emissive = false,
  shape?: MinecraftBlock['shape']
): MinecraftBlock {
  return {
    id,
    name,
    category,
    rgb: [r, g, bl],
    oklab: rgbToOkLab(r, g, bl),
    hex: rgbToHex(r, g, bl),
    finish,
    ...(emissive ? { emissive: true } : {}),
    ...(shape ? { shape } : {}),
  };
}

/**
 * Curated Minecraft Bedrock Edition building block palette.
 * Uses flattened Bedrock identifiers supported across MCPE 1.20.50+ and 1.21+.
 * Average RGB values reflect standard vanilla block textures.
 */
export const MINECRAFT_BLOCKS: MinecraftBlock[] = [
  // Concrete (16)
  b('minecraft:white_concrete', 'White Concrete', 'concrete', 207, 213, 214, 'smooth'),
  b('minecraft:light_gray_concrete', 'Light Gray Concrete', 'concrete', 125, 125, 115, 'smooth'),
  b('minecraft:gray_concrete', 'Gray Concrete', 'concrete', 54, 57, 61, 'smooth'),
  b('minecraft:black_concrete', 'Black Concrete', 'concrete', 8, 10, 15, 'smooth'),
  b('minecraft:brown_concrete', 'Brown Concrete', 'concrete', 96, 59, 31, 'smooth'),
  b('minecraft:red_concrete', 'Red Concrete', 'concrete', 142, 32, 32, 'smooth'),
  b('minecraft:orange_concrete', 'Orange Concrete', 'concrete', 224, 97, 0, 'smooth'),
  b('minecraft:yellow_concrete', 'Yellow Concrete', 'concrete', 240, 175, 21, 'smooth'),
  b('minecraft:lime_concrete', 'Lime Concrete', 'concrete', 94, 168, 24, 'smooth'),
  b('minecraft:green_concrete', 'Green Concrete', 'concrete', 73, 91, 36, 'smooth'),
  b('minecraft:cyan_concrete', 'Cyan Concrete', 'concrete', 21, 119, 136, 'smooth'),
  b('minecraft:light_blue_concrete', 'Light Blue Concrete', 'concrete', 35, 137, 198, 'smooth'),
  b('minecraft:blue_concrete', 'Blue Concrete', 'concrete', 44, 46, 143, 'smooth'),
  b('minecraft:purple_concrete', 'Purple Concrete', 'concrete', 100, 31, 156, 'smooth'),
  b('minecraft:magenta_concrete', 'Magenta Concrete', 'concrete', 169, 48, 159, 'smooth'),
  b('minecraft:pink_concrete', 'Pink Concrete', 'concrete', 213, 101, 142, 'smooth'),

  // Wool (16)
  b('minecraft:white_wool', 'White Wool', 'wool', 233, 236, 236, 'rough'),
  b('minecraft:light_gray_wool', 'Light Gray Wool', 'wool', 142, 142, 134, 'rough'),
  b('minecraft:gray_wool', 'Gray Wool', 'wool', 62, 68, 71, 'rough'),
  b('minecraft:black_wool', 'Black Wool', 'wool', 20, 21, 25, 'rough'),
  b('minecraft:brown_wool', 'Brown Wool', 'wool', 114, 71, 40, 'rough'),
  b('minecraft:red_wool', 'Red Wool', 'wool', 160, 39, 34, 'rough'),
  b('minecraft:orange_wool', 'Orange Wool', 'wool', 240, 118, 19, 'rough'),
  b('minecraft:yellow_wool', 'Yellow Wool', 'wool', 248, 197, 39, 'rough'),
  b('minecraft:lime_wool', 'Lime Wool', 'wool', 112, 185, 25, 'rough'),
  b('minecraft:green_wool', 'Green Wool', 'wool', 84, 109, 27, 'rough'),
  b('minecraft:cyan_wool', 'Cyan Wool', 'wool', 21, 137, 145, 'rough'),
  b('minecraft:light_blue_wool', 'Light Blue Wool', 'wool', 58, 175, 217, 'rough'),
  b('minecraft:blue_wool', 'Blue Wool', 'wool', 53, 57, 157, 'rough'),
  b('minecraft:purple_wool', 'Purple Wool', 'wool', 121, 42, 172, 'rough'),
  b('minecraft:magenta_wool', 'Magenta Wool', 'wool', 189, 68, 179, 'rough'),
  b('minecraft:pink_wool', 'Pink Wool', 'wool', 237, 141, 172, 'rough'),

  // Terracotta (16)
  b('minecraft:white_terracotta', 'White Terracotta', 'terracotta', 209, 178, 161, 'matte'),
  b('minecraft:light_gray_terracotta', 'Light Gray Terracotta', 'terracotta', 135, 106, 97, 'matte'),
  b('minecraft:gray_terracotta', 'Gray Terracotta', 'terracotta', 57, 42, 35, 'matte'),
  b('minecraft:black_terracotta', 'Black Terracotta', 'terracotta', 37, 22, 16, 'matte'),
  b('minecraft:brown_terracotta', 'Brown Terracotta', 'terracotta', 77, 51, 35, 'matte'),
  b('minecraft:red_terracotta', 'Red Terracotta', 'terracotta', 143, 61, 46, 'matte'),
  b('minecraft:orange_terracotta', 'Orange Terracotta', 'terracotta', 161, 83, 37, 'matte'),
  b('minecraft:yellow_terracotta', 'Yellow Terracotta', 'terracotta', 186, 133, 35, 'matte'),
  b('minecraft:lime_terracotta', 'Lime Terracotta', 'terracotta', 103, 117, 52, 'matte'),
  b('minecraft:green_terracotta', 'Green Terracotta', 'terracotta', 76, 83, 42, 'matte'),
  b('minecraft:cyan_terracotta', 'Cyan Terracotta', 'terracotta', 86, 91, 91, 'matte'),
  b('minecraft:light_blue_terracotta', 'Light Blue Terracotta', 'terracotta', 113, 108, 137, 'matte'),
  b('minecraft:blue_terracotta', 'Blue Terracotta', 'terracotta', 74, 59, 91, 'matte'),
  b('minecraft:purple_terracotta', 'Purple Terracotta', 'terracotta', 118, 70, 86, 'matte'),
  b('minecraft:magenta_terracotta', 'Magenta Terracotta', 'terracotta', 149, 88, 108, 'matte'),
  b('minecraft:pink_terracotta', 'Pink Terracotta', 'terracotta', 161, 78, 78, 'matte'),

  // Planks, Stripped Logs & Wood (20) — rich warm skin, leather, and bronze transitions
  b('minecraft:oak_planks', 'Oak Planks', 'wood', 162, 130, 78, 'rough'),
  b('minecraft:spruce_planks', 'Spruce Planks', 'wood', 114, 84, 48, 'rough'),
  b('minecraft:birch_planks', 'Birch Planks', 'wood', 192, 175, 121, 'rough'),
  b('minecraft:jungle_planks', 'Jungle Planks', 'wood', 160, 115, 80, 'rough'),
  b('minecraft:acacia_planks', 'Acacia Planks', 'wood', 168, 90, 50, 'rough'),
  b('minecraft:dark_oak_planks', 'Dark Oak Planks', 'wood', 66, 43, 20, 'rough'),
  b('minecraft:mangrove_planks', 'Mangrove Planks', 'wood', 117, 54, 48, 'rough'),
  b('minecraft:cherry_planks', 'Cherry Planks', 'wood', 226, 178, 172, 'rough'),
  b('minecraft:bamboo_planks', 'Bamboo Planks', 'wood', 193, 173, 80, 'rough'),
  b('minecraft:crimson_planks', 'Crimson Planks', 'wood', 101, 48, 70, 'rough'),
  b('minecraft:warped_planks', 'Warped Planks', 'wood', 43, 104, 99, 'rough'),
  b('minecraft:stripped_oak_log', 'Stripped Oak Log', 'wood', 177, 144, 86, 'smooth'),
  b('minecraft:stripped_birch_log', 'Stripped Birch Log', 'wood', 196, 176, 118, 'smooth'),
  b('minecraft:stripped_jungle_log', 'Stripped Jungle Log', 'wood', 171, 132, 84, 'smooth'),
  b('minecraft:stripped_acacia_log', 'Stripped Acacia Log', 'wood', 174, 92, 59, 'smooth'),
  b('minecraft:stripped_spruce_log', 'Stripped Spruce Log', 'wood', 115, 89, 52, 'smooth'),
  b('minecraft:stripped_dark_oak_log', 'Stripped Dark Oak Log', 'wood', 72, 56, 36, 'smooth'),
  b('minecraft:stripped_cherry_log', 'Stripped Cherry Log', 'wood', 215, 145, 148, 'smooth'),
  b('minecraft:stripped_mangrove_log', 'Stripped Mangrove Log', 'wood', 119, 54, 47, 'smooth'),
  b('minecraft:bamboo_mosaic', 'Bamboo Mosaic', 'wood', 190, 170, 78, 'rough'),

  // Stone, Metal & Brick (30)
  b('minecraft:stone', 'Stone', 'stone', 125, 125, 125, 'rough'),
  b('minecraft:cobblestone', 'Cobblestone', 'stone', 127, 127, 127, 'rough'),
  b('minecraft:mossy_cobblestone', 'Mossy Cobblestone', 'stone', 110, 118, 94, 'rough'),
  b('minecraft:stone_bricks', 'Stone Bricks', 'stone', 122, 121, 122, 'rough'),
  b('minecraft:mossy_stone_bricks', 'Mossy Stone Bricks', 'stone', 115, 121, 105, 'rough'),
  b('minecraft:deepslate', 'Deepslate', 'stone', 80, 80, 82, 'rough'),
  b('minecraft:polished_deepslate', 'Polished Deepslate', 'stone', 72, 72, 73, 'smooth'),
  b('minecraft:deepslate_bricks', 'Deepslate Bricks', 'stone', 70, 70, 71, 'rough'),
  b('minecraft:deepslate_tiles', 'Deepslate Tiles', 'stone', 54, 54, 55, 'rough'),
  b('minecraft:tuff', 'Tuff', 'stone', 108, 109, 102, 'rough'),
  b('minecraft:basalt', 'Basalt', 'stone', 74, 72, 78, 'rough'),
  b('minecraft:andesite', 'Andesite', 'stone', 136, 136, 136, 'rough'),
  b('minecraft:diorite', 'Diorite', 'stone', 188, 188, 188, 'rough'),
  b('minecraft:granite', 'Granite', 'stone', 149, 103, 85, 'rough'),
  b('minecraft:blackstone', 'Blackstone', 'stone', 42, 35, 40, 'rough'),
  b('minecraft:polished_blackstone', 'Polished Blackstone', 'stone', 53, 48, 56, 'smooth'),
  b('minecraft:quartz_block', 'Quartz Block', 'stone', 235, 229, 222, 'smooth'),
  b('minecraft:smooth_quartz', 'Smooth Quartz', 'stone', 235, 230, 223, 'smooth'),
  b('minecraft:calcite', 'Calcite', 'stone', 223, 224, 220, 'matte'),
  b('minecraft:brick_block', 'Bricks', 'stone', 150, 97, 83, 'rough'),
  b('minecraft:nether_brick', 'Nether Bricks', 'stone', 44, 21, 26, 'rough'),
  b('minecraft:red_nether_brick', 'Red Nether Bricks', 'stone', 69, 7, 9, 'rough'),
  b('minecraft:mud_bricks', 'Mud Bricks', 'stone', 137, 103, 79, 'rough'),
  b('minecraft:packed_mud', 'Packed Mud', 'stone', 142, 106, 79, 'matte'),
  b('minecraft:hardened_clay', 'Terracotta', 'stone', 152, 94, 67, 'matte'),
  b('minecraft:sandstone', 'Sandstone', 'stone', 216, 203, 155, 'rough'),
  b('minecraft:red_sandstone', 'Red Sandstone', 'stone', 186, 99, 29, 'rough'),
  b('minecraft:coal_block', 'Coal Block', 'stone', 16, 15, 15, 'matte'),
  b('minecraft:netherite_block', 'Netherite Block', 'stone', 66, 61, 63, 'mineral'),
  b('minecraft:obsidian', 'Obsidian', 'stone', 15, 10, 24, 'mineral'),
  b('minecraft:smooth_stone', 'Smooth Stone', 'stone', 158, 158, 158, 'smooth'),
  b('minecraft:polished_andesite', 'Polished Andesite', 'stone', 132, 134, 133, 'smooth'),
  b('minecraft:polished_diorite', 'Polished Diorite', 'stone', 192, 193, 194, 'smooth'),
  b('minecraft:polished_granite', 'Polished Granite', 'stone', 154, 106, 89, 'smooth'),
  b('minecraft:smooth_sandstone', 'Smooth Sandstone', 'stone', 223, 214, 170, 'smooth'),
  b('minecraft:smooth_red_sandstone', 'Smooth Red Sandstone', 'stone', 181, 97, 31, 'smooth'),
  b('minecraft:bone_block', 'Bone Block', 'stone', 229, 225, 207, 'smooth'),
  b('minecraft:end_bricks', 'End Stone Bricks', 'stone', 218, 224, 162, 'rough'),
  b('minecraft:purpur_block', 'Purpur Block', 'stone', 169, 125, 169, 'smooth'),
  b('minecraft:crying_obsidian', 'Crying Obsidian', 'stone', 32, 10, 60, 'mineral'),

  // Natural, Ore & Glow Lights (43)
  b('minecraft:grass_block', 'Grass Block', 'natural', 121, 162, 74, 'rough'),
  b('minecraft:dirt', 'Dirt', 'natural', 134, 96, 67, 'rough'),
  b('minecraft:coarse_dirt', 'Coarse Dirt', 'natural', 119, 85, 59, 'rough'),
  b('minecraft:podzol', 'Podzol', 'natural', 91, 63, 24, 'rough'),
  b('minecraft:soul_soil', 'Soul Soil', 'natural', 75, 57, 46, 'rough'),
  b('minecraft:moss_block', 'Moss Block', 'natural', 89, 109, 45, 'rough'),
  b('minecraft:dried_kelp_block', 'Dried Kelp Block', 'natural', 50, 58, 38, 'rough'),
  b('minecraft:spruce_log', 'Spruce Log', 'natural', 58, 37, 16, 'rough'),
  b('minecraft:dark_oak_log', 'Dark Oak Log', 'natural', 60, 46, 26, 'rough'),
  b('minecraft:sand', 'Sand', 'natural', 219, 207, 163, 'matte'),
  b('minecraft:red_sand', 'Red Sand', 'natural', 190, 102, 33, 'matte'),
  b('minecraft:hay_block', 'Hay Bale', 'natural', 166, 136, 38, 'rough'),
  b('minecraft:honeycomb_block', 'Honeycomb Block', 'natural', 229, 148, 29, 'smooth'),
  b('minecraft:brown_mushroom_block', 'Brown Mushroom Block', 'natural', 149, 111, 81, 'matte'),
  b('minecraft:red_mushroom_block', 'Red Mushroom Block', 'natural', 200, 46, 45, 'matte'),
  b('minecraft:snow', 'Snow Block', 'natural', 249, 254, 254, 'matte'),
  b('minecraft:packed_ice', 'Packed Ice', 'natural', 141, 180, 250, 'smooth'),
  b('minecraft:blue_ice', 'Blue Ice', 'natural', 116, 167, 253, 'smooth'),
  b('minecraft:prismarine', 'Prismarine', 'natural', 99, 156, 151, 'mineral'),
  b('minecraft:dark_prismarine', 'Dark Prismarine', 'natural', 51, 91, 75, 'mineral'),
  b('minecraft:gold_block', 'Gold Block', 'natural', 246, 208, 61, 'mineral'),
  b('minecraft:raw_gold_block', 'Raw Gold Block', 'natural', 221, 169, 46, 'mineral'),
  b('minecraft:iron_block', 'Iron Block', 'natural', 220, 220, 220, 'mineral'),
  b('minecraft:raw_iron_block', 'Raw Iron Block', 'natural', 166, 135, 107, 'mineral'),
  b('minecraft:diamond_block', 'Diamond Block', 'natural', 98, 237, 228, 'mineral'),
  b('minecraft:emerald_block', 'Emerald Block', 'natural', 42, 203, 87, 'mineral'),
  b('minecraft:lapis_block', 'Lapis Block', 'natural', 30, 67, 140, 'mineral'),
  b('minecraft:copper_block', 'Copper Block', 'natural', 192, 107, 79, 'mineral'),
  b('minecraft:exposed_copper', 'Exposed Copper', 'natural', 161, 125, 103, 'mineral'),
  b('minecraft:weathered_copper', 'Weathered Copper', 'natural', 108, 153, 110, 'mineral'),
  b('minecraft:oxidized_copper', 'Oxidized Copper', 'natural', 82, 162, 132, 'mineral'),
  b('minecraft:amethyst_block', 'Amethyst Block', 'natural', 133, 97, 191, 'mineral'),
  b('minecraft:netherrack', 'Netherrack', 'natural', 97, 38, 38, 'rough'),
  b('minecraft:nether_wart_block', 'Nether Wart Block', 'natural', 114, 2, 2, 'rough'),
  b('minecraft:end_stone', 'End Stone', 'natural', 219, 222, 158, 'rough'),
  b('minecraft:glowstone', 'Glowstone', 'natural', 171, 131, 84, 'mineral', true),
  b('minecraft:ochre_froglight', 'Ochre Froglight', 'natural', 250, 245, 206, 'smooth', true),
  b('minecraft:pearlescent_froglight', 'Pearlescent Froglight', 'natural', 235, 224, 232, 'smooth', true),
  b('minecraft:verdant_froglight', 'Verdant Froglight', 'natural', 212, 241, 208, 'smooth', true),
  b('minecraft:shroomlight', 'Shroomlight', 'natural', 240, 146, 70, 'mineral', true),
  b('minecraft:sea_lantern', 'Sea Lantern', 'natural', 172, 199, 190, 'smooth', true),
  b('minecraft:lit_pumpkin', 'Jack o\'Lantern', 'natural', 214, 152, 52, 'rough', true),
  b('minecraft:magma', 'Magma Block', 'natural', 142, 63, 31, 'rough', true),
  // Specialty sculpting blocks (used explicitly in Single-block mode so solid photos stay solid)
  b('minecraft:end_rod', 'End Rod', 'natural', 244, 239, 224, 'smooth', true, 'rod'),
  b('minecraft:glass', 'Glass', 'stone', 210, 232, 238, 'smooth', false, 'glass'),
  b('minecraft:iron_bars', 'Iron Bars', 'stone', 148, 152, 156, 'mineral', false, 'bars'),
];

/**
 * Standalone single-block functional survival blocks valid in Bedrock 1.21.0.3+.
 * Kept separate from MINECRAFT_BLOCKS so photo-to-voxel matching never picks chests or furnaces.
 */
export const FUNCTIONAL_SURVIVAL_BLOCKS: MinecraftBlock[] = [
  b('minecraft:crafting_table', 'Crafting Table', 'wood', 168, 123, 73, 'rough'),
  b('minecraft:furnace', 'Furnace', 'stone', 112, 112, 112, 'rough'),
  b('minecraft:blast_furnace', 'Blast Furnace', 'stone', 86, 86, 88, 'mineral'),
  b('minecraft:smoker', 'Smoker', 'wood', 101, 82, 61, 'rough'),
  b('minecraft:chest', 'Chest', 'wood', 164, 114, 40, 'rough'),
  b('minecraft:barrel', 'Barrel', 'wood', 132, 97, 59, 'rough'),
  b('minecraft:ender_chest', 'Ender Chest', 'stone', 32, 62, 65, 'mineral', true),
  b('minecraft:enchanting_table', 'Enchanting Table', 'stone', 126, 42, 58, 'mineral', true),
  b('minecraft:bookshelf', 'Bookshelf', 'wood', 140, 108, 68, 'rough'),
  b('minecraft:anvil', 'Anvil', 'stone', 64, 64, 68, 'mineral'),
  b('minecraft:smithing_table', 'Smithing Table', 'stone', 60, 58, 70, 'mineral'),
  b('minecraft:grindstone', 'Grindstone', 'stone', 138, 138, 138, 'rough'),
  b('minecraft:cartography_table', 'Cartography Table', 'wood', 122, 94, 66, 'rough'),
  b('minecraft:loom', 'Loom', 'wood', 150, 122, 88, 'rough'),
  b('minecraft:cauldron', 'Cauldron', 'stone', 72, 72, 74, 'mineral'),
  b('minecraft:brewing_stand', 'Brewing Stand', 'stone', 146, 128, 74, 'mineral', true),
  b('minecraft:lectern', 'Lectern', 'wood', 162, 128, 76, 'rough'),
  b('minecraft:composter', 'Composter', 'wood', 118, 86, 46, 'rough'),
  b('minecraft:lantern', 'Lantern', 'natural', 238, 178, 78, 'mineral', true),
  b('minecraft:soul_lantern', 'Soul Lantern', 'natural', 94, 212, 224, 'mineral', true),
  b('minecraft:beacon', 'Beacon', 'natural', 168, 240, 238, 'smooth', true),
  b('minecraft:hay_block', 'Hay Bale', 'natural', 186, 152, 42, 'rough'),
  b('minecraft:water', 'Water', 'natural', 48, 122, 208, 'smooth', false, 'glass'),
  b('minecraft:campfire', 'Campfire', 'natural', 214, 122, 42, 'rough', true),
];

export const BLOCK_BY_ID: Record<string, MinecraftBlock> = Object.fromEntries(
  [...MINECRAFT_BLOCKS, ...FUNCTIONAL_SURVIVAL_BLOCKS].map((block) => [block.id, block])
);

export const SPECIALTY_BLOCK_IDS = new Set<string>(
  MINECRAFT_BLOCKS.filter((block) => Boolean(block.shape)).map((block) => block.id)
);

export const MONO_BLOCK_PRESETS: { id: string; label: string }[] = [
  { id: 'minecraft:end_rod', label: 'End Rod' },
  { id: 'minecraft:sea_lantern', label: 'Sea Lantern' },
  { id: 'minecraft:ochre_froglight', label: 'Froglight' },
  { id: 'minecraft:gold_block', label: 'Gold' },
  { id: 'minecraft:diamond_block', label: 'Diamond' },
  { id: 'minecraft:quartz_block', label: 'Quartz' },
  { id: 'minecraft:obsidian', label: 'Obsidian' },
  { id: 'minecraft:glass', label: 'Glass' },
  { id: 'minecraft:iron_bars', label: 'Iron Bars' },
];

export const EMISSIVE_BLOCK_IDS = new Set<string>(
  [...MINECRAFT_BLOCKS, ...FUNCTIONAL_SURVIVAL_BLOCKS]
    .filter((block) => block.emissive)
    .map((block) => block.id)
);

export type PalettePresetId =
  | 'all'
  | 'cinematic'
  | 'survival'
  | 'wool'
  | 'concrete'
  | 'terracotta_stone'
  | 'natural';

export const RARE_SURVIVAL_BLOCK_IDS = new Set<string>([
  'minecraft:diamond_block',
  'minecraft:emerald_block',
  'minecraft:gold_block',
  'minecraft:raw_gold_block',
  'minecraft:lapis_block',
  'minecraft:iron_block',
  'minecraft:raw_iron_block',
  'minecraft:copper_block',
  'minecraft:exposed_copper',
  'minecraft:weathered_copper',
  'minecraft:oxidized_copper',
  'minecraft:netherite_block',
  'minecraft:amethyst_block',
  'minecraft:obsidian',
  'minecraft:prismarine',
  'minecraft:dark_prismarine',
  'minecraft:glowstone',
  'minecraft:ochre_froglight',
  'minecraft:pearlescent_froglight',
  'minecraft:verdant_froglight',
  'minecraft:shroomlight',
  'minecraft:sea_lantern',
  'minecraft:magma',
  'minecraft:blue_ice',
  'minecraft:packed_ice',
  'minecraft:end_stone',
  'minecraft:crimson_planks',
  'minecraft:warped_planks',
]);

export const PALETTE_PRESETS: { id: PalettePresetId; label: string; categories: BlockCategory[] }[] = [
  { id: 'all', label: 'All Blocks', categories: ['concrete', 'wool', 'terracotta', 'wood', 'stone', 'natural'] },
  { id: 'cinematic', label: 'Cinematic', categories: ['concrete', 'terracotta', 'stone', 'wood', 'natural'] },
  { id: 'survival', label: 'Survival Easy', categories: ['concrete', 'wool', 'terracotta', 'wood', 'stone', 'natural'] },
  { id: 'concrete', label: 'Concrete', categories: ['concrete'] },
  { id: 'wool', label: 'Wool', categories: ['wool'] },
  { id: 'terracotta_stone', label: 'Terracotta & Stone', categories: ['terracotta', 'stone'] },
  { id: 'natural', label: 'Natural', categories: ['natural', 'stone', 'wood'] },
];

/**
 * Perceptual "Redmean" RGB color distance squared.
 * Better approximates human visual perception than flat Euclidean distance
 * without the cost of full CIELAB conversion per pixel.
 */
export function colorDistanceSq(
  r1: number,
  g1: number,
  b1: number,
  r2: number,
  g2: number,
  b2: number
): number {
  const rMean = (r1 + r2) * 0.5;
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return (
    (2 + rMean / 256) * dr * dr +
    4 * dg * dg +
    (2 + (255 - rMean) / 256) * db * db
  );
}

/** Match an RGB color to the closest available Minecraft block using perceptual OKLab distance. */
export function findNearestBlock(
  r: number,
  g: number,
  bl: number,
  activeBlocks: MinecraftBlock[]
): MinecraftBlock {
  const pool = activeBlocks.length > 0 ? activeBlocks : MINECRAFT_BLOCKS;
  const [L, a, bVal] = rgbToOkLab(r, g, bl);
  let best = pool[0];
  let bestDist = Infinity;

  for (let i = 0; i < pool.length; i++) {
    const candidate = pool[i];
    const [cL, ca, cb] = candidate.oklab;
    const dL = L - cL;
    const da = a - ca;
    const db = bVal - cb;
    // Slight extra weight on lightness preserves crisp armor shading and facial contrast
    const d = dL * dL * 1.18 + da * da + db * db;
    if (d < bestDist) {
      bestDist = d;
      best = candidate;
    }
  }

  return best;
}

/** Relative perceptual luminance in [0, 1]. */
export function luminance(r: number, g: number, bl: number): number {
  return (0.2126 * r + 0.7152 * g + 0.0722 * bl) / 255;
}
