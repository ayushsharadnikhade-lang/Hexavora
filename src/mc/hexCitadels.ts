import type { VoxelGrid } from './voxelizer';
import { BLOCK_BY_ID } from './palette';

export type CitadelId =
  | 'clockwork'
  | 'amethyst'
  | 'biodome'
  | 'abyssal'
  | 'magma'
  | 'skyreach';

export type SplicerThemeId =
  | 'native'
  | 'nether_blackstone'
  | 'ocean_prismarine'
  | 'void_amethyst'
  | 'royal_quartz'
  | 'eco_moss';

export type CitadelDensity = 'minimal' | 'standard' | 'fortified';

export type CitadelSliceId = 0 | 1 | 2 | 3 | 4;

export interface CitadelBlueprintParams {
  ringScale: number; // 0.85 .. 1.25
  towerHeight: number; // 0.75 .. 1.35
  density: CitadelDensity;
}

export interface CitadelPaletteRoles {
  base: string;
  wall: string;
  trim: string;
  accent: string;
  roof: string;
  fluid: string;
  glow: string;
  foliage: string;
  glass: string;
  chain: string;
  timber: string;
  altGlow: string;
}

export interface CitadelSpec {
  id: CitadelId;
  code: string;
  name: string;
  shortName: string;
  category: string;
  tagline: string;
  highlight: string;
  swatches: [string, string, string];
  defaultTime: 'day' | 'sunset' | 'night';
  palette: CitadelPaletteRoles;
  sliceLabels: [string, string, string, string, string];
}

export interface SplicerThemeSpec {
  id: SplicerThemeId;
  name: string;
  swatches: [string, string, string];
  roles: Partial<CitadelPaletteRoles>;
}

export interface CitadelVoxel {
  x: number;
  y: number;
  z: number;
  blockId: string;
  slice: CitadelSliceId;
  role: keyof CitadelPaletteRoles;
  emissive: boolean;
  translucent: boolean;
  lit?: boolean;
  spawnRisk?: boolean;
}

export interface CitadelSliceSummary {
  slice: CitadelSliceId;
  label: string;
  minY: number;
  maxY: number;
  blockCount: number;
}

export interface CitadelSimulationStats {
  totalBlocks: number;
  surfaceWalkableCount: number;
  litCount: number;
  spawnRiskCount: number;
  lightCoveragePct: number;
  emissiveCount: number;
  turretCount: number;
  defenseRatingPct: number;
}

export interface BuiltCitadel {
  spec: CitadelSpec;
  splicerId: SplicerThemeId;
  params: CitadelBlueprintParams;
  voxels: CitadelVoxel[];
  bounds: {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    minZ: number;
    maxZ: number;
    sizeX: number;
    sizeY: number;
    sizeZ: number;
  };
  slices: CitadelSliceSummary[];
  simulation: CitadelSimulationStats;
  grid: VoxelGrid;
}

export const DEFAULT_CITADEL_PARAMS: CitadelBlueprintParams = {
  ringScale: 1,
  towerHeight: 1,
  density: 'standard',
};

export const CITADEL_SPECS: CitadelSpec[] = [
  {
    id: 'clockwork',
    code: '01',
    name: 'Clockwork Steam-Forge Citadel',
    shortName: 'Clockwork Forge',
    category: 'Industrial · Steampunk',
    tagline: 'Gear-cog hex terraces, oxidized copper chimneys & lava vertex channels.',
    highlight: 'Central blast-furnace keep with smoking stacks, 6 radial lava sluices & corner crane bastions.',
    swatches: ['#C06B4F', '#52A284', '#F09246'],
    defaultTime: 'sunset',
    palette: {
      base: 'minecraft:deepslate_tiles',
      wall: 'minecraft:copper_block',
      trim: 'minecraft:oxidized_copper',
      accent: 'minecraft:iron_block',
      roof: 'minecraft:exposed_copper',
      fluid: 'minecraft:orange_concrete',
      glow: 'minecraft:magma',
      foliage: 'minecraft:weathered_copper',
      glass: 'minecraft:glass',
      chain: 'minecraft:iron_bars',
      timber: 'minecraft:dark_oak_log',
      altGlow: 'minecraft:shroomlight',
    },
    sliceLabels: ['Geothermal Base', 'Lava Channels', 'Cog Ramparts', 'Blast-Furnace Keep', 'Chimneys & Cranes'],
  },
  {
    id: 'amethyst',
    code: '02',
    name: 'Void-Amethyst Levitating Bastion',
    shortName: 'Void Amethyst',
    category: 'Arcane · Floating Void',
    tagline: 'Detached floating crystal keep tethered by iron chains over a violet rift.',
    highlight: 'Hovering hex strata rings, 6 detached crystal turrets & luminous energy conduits.',
    swatches: ['#8561BF', '#200A3C', '#A97DA9'],
    defaultTime: 'night',
    palette: {
      base: 'minecraft:obsidian',
      wall: 'minecraft:deepslate_bricks',
      trim: 'minecraft:purpur_block',
      accent: 'minecraft:amethyst_block',
      roof: 'minecraft:purple_concrete',
      fluid: 'minecraft:magenta_concrete',
      glow: 'minecraft:pearlescent_froglight',
      foliage: 'minecraft:crying_obsidian',
      glass: 'minecraft:glass',
      chain: 'minecraft:iron_bars',
      timber: 'minecraft:crying_obsidian',
      altGlow: 'minecraft:end_rod',
    },
    sliceLabels: ['Lower Void Rift', 'Energy Conduit', 'Floating Hex Ring', 'Levitating Keep', 'Crystal Spires'],
  },
  {
    id: 'biodome',
    code: '03',
    name: 'Bio-Dome Solarium & Eco-Citadel',
    shortName: 'Bio-Dome Solarium',
    category: 'Solarpunk · Biosphere',
    tagline: 'Geodesic glass arboretum enclosing a World Tree with tiered waterfall rings.',
    highlight: 'Lush mossy hex ramparts, terraced farm decks & copper-framed glass dome.',
    swatches: ['#596D2D', '#2389C6', '#D2E8EE'],
    defaultTime: 'day',
    palette: {
      base: 'minecraft:mud_bricks',
      wall: 'minecraft:mossy_stone_bricks',
      trim: 'minecraft:copper_block',
      accent: 'minecraft:moss_block',
      roof: 'minecraft:oxidized_copper',
      fluid: 'minecraft:light_blue_concrete',
      glow: 'minecraft:verdant_froglight',
      foliage: 'minecraft:lime_concrete',
      glass: 'minecraft:glass',
      chain: 'minecraft:iron_bars',
      timber: 'minecraft:spruce_log',
      altGlow: 'minecraft:sea_lantern',
    },
    sliceLabels: ['Earth Foundation', 'Outer Water Moat', 'Moss Terraces', 'World Tree Core', 'Glass Bio-Dome'],
  },
  {
    id: 'abyssal',
    code: '04',
    name: 'Abyssal Trench Hex-Station',
    shortName: 'Abyssal Station',
    category: 'Submerged · Oceanic',
    tagline: 'Deep-sea prismarine hub with glass viewing tunnels & conduit beacons.',
    highlight: 'Underwater hex corridors, wave-breaker corner towers & glowing cyan trench grid.',
    swatches: ['#335B4B', '#639C97', '#ACC7BE'],
    defaultTime: 'night',
    palette: {
      base: 'minecraft:deepslate_tiles',
      wall: 'minecraft:dark_prismarine',
      trim: 'minecraft:prismarine',
      accent: 'minecraft:oxidized_copper',
      roof: 'minecraft:weathered_copper',
      fluid: 'minecraft:cyan_concrete',
      glow: 'minecraft:sea_lantern',
      foliage: 'minecraft:diamond_block',
      glass: 'minecraft:glass',
      chain: 'minecraft:iron_bars',
      timber: 'minecraft:polished_deepslate',
      altGlow: 'minecraft:blue_ice',
    },
    sliceLabels: ['Trench Foundation', 'Viewing Tunnels', 'Wave-Breaker Ring', 'Central Sea Hub', 'Conduit Beacons'],
  },
  {
    id: 'magma',
    code: '05',
    name: 'Magma-Aegis Nether Fortress',
    shortName: 'Magma-Aegis Keep',
    category: 'Volcanic · Nether Defense',
    tagline: 'Brutalist blackstone citadel over a roaring lava moat & soul-fire beacons.',
    highlight: 'Stepped obsidian battlements, fortified drawbridges & blue-fire contrast braziers.',
    swatches: ['#353038', '#E06100', '#3AB8E6'],
    defaultTime: 'night',
    palette: {
      base: 'minecraft:blackstone',
      wall: 'minecraft:polished_blackstone',
      trim: 'minecraft:basalt',
      accent: 'minecraft:red_nether_brick',
      roof: 'minecraft:nether_brick',
      fluid: 'minecraft:orange_concrete',
      glow: 'minecraft:magma',
      foliage: 'minecraft:nether_wart_block',
      glass: 'minecraft:glass',
      chain: 'minecraft:iron_bars',
      timber: 'minecraft:obsidian',
      altGlow: 'minecraft:diamond_block',
    },
    sliceLabels: ['Basalt Bedrock', 'Magma Lava Moat', 'Spiked Ramparts', 'Obsidian Citadel', 'Soul-Fire Braziers'],
  },
  {
    id: 'skyreach',
    code: '06',
    name: 'Sky-Reach Cloud Citadel',
    shortName: 'Sky-Reach Citadel',
    category: 'Aviation · Sky Outpost',
    tagline: 'Airborne quartz & calcite palace with tethered airships & wind-rotors.',
    highlight: 'Tapered sky-island underside, chain-hung rotor pods & twin docked voxel airships.',
    swatches: ['#EBE6DF', '#35399D', '#C06B4F'],
    defaultTime: 'day',
    palette: {
      base: 'minecraft:tuff',
      wall: 'minecraft:quartz_block',
      trim: 'minecraft:calcite',
      accent: 'minecraft:blue_wool',
      roof: 'minecraft:spruce_planks',
      fluid: 'minecraft:light_blue_wool',
      glow: 'minecraft:glowstone',
      foliage: 'minecraft:copper_block',
      glass: 'minecraft:glass',
      chain: 'minecraft:iron_bars',
      timber: 'minecraft:spruce_log',
      altGlow: 'minecraft:gold_block',
    },
    sliceLabels: ['Sky Island Taper', 'Chain Rotor Pods', 'Cloud Courtyards', 'Quartz Palace', 'Spires & Airships'],
  },
];

export const SPLICER_THEMES: SplicerThemeSpec[] = [
  {
    id: 'native',
    name: 'Original Concept',
    swatches: ['#E59A38', '#334155', '#3FB984'],
    roles: {},
  },
  {
    id: 'nether_blackstone',
    name: 'Nether Blackstone',
    swatches: ['#353038', '#8E2020', '#F09246'],
    roles: {
      base: 'minecraft:blackstone',
      wall: 'minecraft:polished_blackstone',
      trim: 'minecraft:red_nether_brick',
      accent: 'minecraft:nether_brick',
      roof: 'minecraft:basalt',
      fluid: 'minecraft:orange_concrete',
      glow: 'minecraft:magma',
      altGlow: 'minecraft:shroomlight',
    },
  },
  {
    id: 'ocean_prismarine',
    name: 'Ocean Prismarine',
    swatches: ['#335B4B', '#639C97', '#ACC7BE'],
    roles: {
      base: 'minecraft:deepslate_tiles',
      wall: 'minecraft:dark_prismarine',
      trim: 'minecraft:prismarine',
      accent: 'minecraft:oxidized_copper',
      roof: 'minecraft:cyan_concrete',
      fluid: 'minecraft:light_blue_concrete',
      glow: 'minecraft:sea_lantern',
      altGlow: 'minecraft:blue_ice',
    },
  },
  {
    id: 'void_amethyst',
    name: 'Void Amethyst',
    swatches: ['#8561BF', '#200A3C', '#EBDCE8'],
    roles: {
      base: 'minecraft:obsidian',
      wall: 'minecraft:deepslate_bricks',
      trim: 'minecraft:purpur_block',
      accent: 'minecraft:amethyst_block',
      roof: 'minecraft:purple_concrete',
      fluid: 'minecraft:magenta_concrete',
      glow: 'minecraft:pearlescent_froglight',
      altGlow: 'minecraft:end_rod',
    },
  },
  {
    id: 'royal_quartz',
    name: 'Royal Quartz',
    swatches: ['#EBE6DF', '#F6D03D', '#1E438C'],
    roles: {
      base: 'minecraft:smooth_stone',
      wall: 'minecraft:quartz_block',
      trim: 'minecraft:calcite',
      accent: 'minecraft:gold_block',
      roof: 'minecraft:lapis_block',
      fluid: 'minecraft:light_blue_concrete',
      glow: 'minecraft:ochre_froglight',
      altGlow: 'minecraft:glowstone',
    },
  },
  {
    id: 'eco_moss',
    name: 'Overgrown Solarpunk',
    swatches: ['#596D2D', '#89674F', '#D4F1D0'],
    roles: {
      base: 'minecraft:mud_bricks',
      wall: 'minecraft:mossy_stone_bricks',
      trim: 'minecraft:spruce_planks',
      accent: 'minecraft:moss_block',
      roof: 'minecraft:oxidized_copper',
      fluid: 'minecraft:light_blue_concrete',
      glow: 'minecraft:verdant_froglight',
      altGlow: 'minecraft:sea_lantern',
    },
  },
];

export const CITADEL_BY_ID: Record<CitadelId, CitadelSpec> = Object.fromEntries(
  CITADEL_SPECS.map((s) => [s.id, s])
) as Record<CitadelId, CitadelSpec>;

export const SPLICER_BY_ID: Record<SplicerThemeId, SplicerThemeSpec> = Object.fromEntries(
  SPLICER_THEMES.map((t) => [t.id, t])
) as Record<SplicerThemeId, SplicerThemeSpec>;

/** Flat-topped regular hexagon normalized distance (<= 1 is inside radius r). */
function hexDist(x: number, z: number, radius: number): number {
  const ax = Math.abs(x);
  const az = Math.abs(z);
  return Math.max(ax, ax * 0.5 + az * 0.8660254) / Math.max(1, radius);
}

function getHexVertices(radius: number): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 3) * i + Math.PI / 6;
    pts.push([Math.round(Math.cos(angle) * radius), Math.round(Math.sin(angle) * radius)]);
  }
  return pts;
}

class CitadelCanvas {
  private map = new Map<string, CitadelVoxel>();
  private palette: CitadelPaletteRoles;

  constructor(palette: CitadelPaletteRoles) {
    this.palette = palette;
  }

  private key(x: number, y: number, z: number) {
    return `${x},${y},${z}`;
  }

  set(x: number, y: number, z: number, role: keyof CitadelPaletteRoles, slice: CitadelSliceId) {
    const rx = Math.round(x);
    const ry = Math.round(y);
    const rz = Math.round(z);
    if (Math.abs(rx) > 34 || Math.abs(rz) > 34 || ry < -10 || ry > 42) return;
    const blockId = this.palette[role];
    const meta = BLOCK_BY_ID[blockId];
    this.map.set(this.key(rx, ry, rz), {
      x: rx,
      y: ry,
      z: rz,
      blockId,
      slice,
      role,
      emissive: Boolean(meta?.emissive) || role === 'glow' || role === 'altGlow',
      translucent: blockId === 'minecraft:glass',
    });
  }

  del(x: number, y: number, z: number) {
    this.map.delete(this.key(Math.round(x), Math.round(y), Math.round(z)));
  }

  has(x: number, y: number, z: number): boolean {
    return this.map.has(this.key(Math.round(x), Math.round(y), Math.round(z)));
  }

  hexPlate(
    radius: number,
    y: number,
    role: keyof CitadelPaletteRoles,
    slice: CitadelSliceId,
    innerRadius = 0
  ) {
    const bound = Math.ceil(radius + 1);
    for (let x = -bound; x <= bound; x++) {
      for (let z = -bound; z <= bound; z++) {
        const d = hexDist(x, z, radius);
        if (d <= 1 && (innerRadius <= 0 || hexDist(x, z, innerRadius) > 1)) {
          this.set(x, y, z, role, slice);
        }
      }
    }
  }

  hexRingWall(
    radius: number,
    y0: number,
    y1: number,
    thickness: number,
    role: keyof CitadelPaletteRoles,
    slice: CitadelSliceId,
    trimTop?: keyof CitadelPaletteRoles
  ) {
    const bound = Math.ceil(radius + 1);
    const inner = Math.max(1, radius - thickness);
    for (let x = -bound; x <= bound; x++) {
      for (let z = -bound; z <= bound; z++) {
        const d = hexDist(x, z, radius);
        const di = hexDist(x, z, inner);
        if (d <= 1 && di > 1) {
          for (let y = y0; y <= y1; y++) {
            const isTop = y === y1;
            if (trimTop && isTop) {
              this.set(x, y, z, trimTop, slice);
            } else {
              this.set(x, y, z, role, slice);
            }
          }
        }
      }
    }
  }

  tower(
    cx: number,
    cz: number,
    y0: number,
    height: number,
    radius: number,
    wallRole: keyof CitadelPaletteRoles,
    trimRole: keyof CitadelPaletteRoles,
    glowRole: keyof CitadelPaletteRoles,
    slice: CitadelSliceId,
    roofRole?: keyof CitadelPaletteRoles
  ) {
    const yTop = y0 + height;
    for (let y = y0; y <= yTop; y++) {
      const r = y === yTop ? radius + 0.5 : radius;
      for (let dx = -Math.ceil(r); dx <= Math.ceil(r); dx++) {
        for (let dz = -Math.ceil(r); dz <= Math.ceil(r); dz++) {
          if (Math.hypot(dx, dz) > r) continue;
          const isEdge = Math.hypot(dx, dz) >= r - 1.05;
          if (isEdge || y === y0 || y === yTop) {
            const battlement = y === yTop && (Math.abs(dx) + Math.abs(dz)) % 2 === 0;
            if (battlement) {
              this.set(cx + dx, y + 1, cz + dz, trimRole, Math.min(4, slice + 1) as CitadelSliceId);
            }
            this.set(
              cx + dx,
              y,
              cz + dz,
              y === yTop || y === y0 ? trimRole : wallRole,
              slice
            );
          }
        }
      }
    }
    this.set(cx, yTop + 1, cz, glowRole, Math.min(4, slice + 1) as CitadelSliceId);
    if (roofRole) {
      for (let ry = 1; ry <= 3; ry++) {
        const rr = Math.max(0, radius + 1 - ry);
        for (let dx = -rr; dx <= rr; dx++) {
          for (let dz = -rr; dz <= rr; dz++) {
            if (Math.abs(dx) + Math.abs(dz) <= rr + 0.5) {
              this.set(cx + dx, yTop + ry, cz + dz, roofRole, 4);
            }
          }
        }
      }
      this.set(cx, yTop + 4, cz, glowRole, 4);
    }
  }

  line(
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    role: keyof CitadelPaletteRoles,
    slice: CitadelSliceId,
    width = 0
  ) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), 1);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = Math.round(x0 + (x1 - x0) * t);
      const y = Math.round(y0 + (y1 - y0) * t);
      const z = Math.round(z0 + (z1 - z0) * t);
      this.set(x, y, z, role, slice);
      if (width > 0) {
        this.set(x + 1, y, z, role, slice);
        this.set(x, y, z + 1, role, slice);
      }
    }
  }

  values(): CitadelVoxel[] {
    return Array.from(this.map.values());
  }
}

export function clampCitadelParams(
  params?: Partial<CitadelBlueprintParams>
): CitadelBlueprintParams {
  const ringScale =
    typeof params?.ringScale === 'number' && Number.isFinite(params.ringScale)
      ? Math.max(0.85, Math.min(1.25, params.ringScale))
      : DEFAULT_CITADEL_PARAMS.ringScale;
  const towerHeight =
    typeof params?.towerHeight === 'number' && Number.isFinite(params.towerHeight)
      ? Math.max(0.75, Math.min(1.35, params.towerHeight))
      : DEFAULT_CITADEL_PARAMS.towerHeight;
  const density: CitadelDensity =
    params?.density === 'minimal' || params?.density === 'fortified'
      ? params.density
      : 'standard';
  return {
    ringScale: Number(ringScale.toFixed(2)),
    towerHeight: Number(towerHeight.toFixed(2)),
    density,
  };
}

function resolvePalette(spec: CitadelSpec, splicerId: SplicerThemeId): CitadelPaletteRoles {
  const splicer = SPLICER_BY_ID[splicerId];
  return { ...spec.palette, ...(splicer?.roles ?? {}) };
}

function buildCitadelVoxels(
  spec: CitadelSpec,
  palette: CitadelPaletteRoles,
  params: CitadelBlueprintParams
): { voxels: CitadelVoxel[]; turretCount: number } {
  const c = new CitadelCanvas(palette);
  const R = Math.round(18 * params.ringScale);
  const Rmid = Math.round(11 * params.ringScale);
  const Rcore = Math.round(6 * params.ringScale);
  const th = (base: number) => Math.max(4, Math.round(base * params.towerHeight));
  const verts = getHexVertices(R);
  const midVerts = getHexVertices(Rmid);
  const isFortified = params.density === 'fortified';
  const showExtras = params.density !== 'minimal';
  let turretCount = 6;

  if (spec.id === 'clockwork') {
    // Foundation + geothermal magma canals radiating to 6 vertices
    c.hexPlate(R + 2, 0, 'base', 0);
    c.hexPlate(R + 2, -1, 'base', 0);
    for (const [vx, vz] of verts) {
      c.line(0, 1, 0, vx, 1, vz, 'fluid', 1, 1);
      c.line(0, 0, 0, vx, 0, vz, 'glow', 1);
    }
    // Cog-shaped outer ring ramparts
    c.hexRingWall(R, 1, 5, 2, 'wall', 2, 'trim');
    c.hexPlate(R - 1, 2, 'base', 2, Rmid + 1);
    // Corner bastions with smoking copper chimney cranes
    for (let i = 0; i < 6; i++) {
      const [vx, vz] = verts[i];
      c.tower(vx, vz, 1, th(8), 2, 'wall', 'trim', 'altGlow', 2, 'roof');
      if (showExtras && i % 2 === 0) {
        c.line(vx, th(8) + 2, vz, Math.round(vx * 0.72), th(8) + 2, Math.round(vz * 0.72), 'accent', 4);
        c.line(
          Math.round(vx * 0.72),
          th(8) + 2,
          Math.round(vz * 0.72),
          Math.round(vx * 0.72),
          th(8) - 2,
          Math.round(vz * 0.72),
          'chain',
          4
        );
      }
      if (isFortified) {
        const [mx, mz] = midVerts[i];
        c.tower(mx, mz, 2, th(5), 1.3, 'base', 'accent', 'glow', 2);
        turretCount++;
      }
    }
    // Central blast-furnace keep
    c.hexPlate(Rcore + 1, 3, 'base', 3);
    c.hexRingWall(Rcore, 4, 4 + th(8), 2, 'wall', 3, 'accent');
    c.hexPlate(Rcore - 1, 4 + th(8), 'roof', 3);
    c.hexPlate(3, 5 + th(8), 'glow', 3);
    // 4 tall smoking forge chimneys
    for (const [cx, cz] of [
      [-3, -3],
      [3, -3],
      [-3, 3],
      [3, 3],
    ]) {
      for (let y = 5 + th(8); y <= 11 + th(8); y++) {
        c.set(cx, y, cz, y % 2 === 0 ? 'trim' : 'wall', 4);
      }
      c.set(cx, 12 + th(8), cz, 'altGlow', 4);
      c.set(cx, 14 + th(8), cz, 'glass', 4);
    }
  } else if (spec.id === 'amethyst') {
    // Lower void rift island
    c.hexPlate(9, -3, 'base', 0);
    c.hexPlate(6, -4, 'foliage', 0);
    c.hexPlate(3, -5, 'accent', 0);
    c.hexPlate(4, -2, 'fluid', 0);
    c.hexPlate(2, -2, 'glow', 0);
    // Central glowing energy conduit beam
    for (let y = -1; y <= 6; y++) {
      c.set(0, y, 0, y % 2 === 0 ? 'altGlow' : 'fluid', 1);
      if (y % 2 === 0) {
        c.set(1, y, 0, 'accent', 1);
        c.set(-1, y, 0, 'accent', 1);
        c.set(0, y, 1, 'accent', 1);
        c.set(0, y, -1, 'accent', 1);
      }
    }
    // Floating outer hex ring & hovering corner turrets tethered by chains
    c.hexRingWall(R - 1, 3, 4, 2, 'wall', 2, 'trim');
    for (const [vx, vz] of verts) {
      const tx = Math.round(vx * 0.92);
      const tz = Math.round(vz * 0.92);
      c.line(Math.round(vx * 0.42), 8, Math.round(vz * 0.42), tx, 6, tz, 'chain', 2);
      c.tower(tx, tz, 4, th(6), 1.8, 'wall', 'accent', 'glow', 2, 'roof');
      // Tapered floating rock under each turret
      c.set(tx, 3, tz, 'base', 0);
      c.set(tx, 2, tz, 'accent', 0);
      if (showExtras) {
        c.set(tx, 1, tz, 'glow', 1);
      }
    }
    if (isFortified) {
      for (const [mx, mz] of midVerts) {
        c.set(mx, 9, mz, 'accent', 4);
        c.set(mx, 10, mz, 'altGlow', 4);
        turretCount++;
      }
    }
    // Levitating central amethyst keep
    c.hexPlate(Rcore + 1, 6, 'base', 3);
    c.hexRingWall(Rcore, 7, 7 + th(7), 1.6, 'wall', 3, 'accent');
    c.hexPlate(Rcore - 1, 7 + th(7), 'trim', 3);
    // Floating crystal spire crown
    for (let y = 9 + th(7); y <= 14 + th(7); y++) {
      const rr = Math.max(0, 3 - Math.floor((y - (9 + th(7))) / 2));
      c.hexPlate(rr, y, y % 2 === 0 ? 'accent' : 'roof', 4);
    }
    c.set(0, 15 + th(7), 0, 'altGlow', 4);
  } else if (spec.id === 'biodome') {
    // Lush earthen base + outer moat
    c.hexPlate(R + 2, 0, 'base', 0);
    c.hexPlate(R + 2, 1, 'fluid', 1, R - 1);
    c.hexPlate(R - 1, 2, 'accent', 2);
    c.hexPlate(Rmid + 1, 4, 'accent', 2);
    c.hexRingWall(R - 2, 2, 3, 1.2, 'wall', 2, 'trim');
    // 6 radial terraced waterfalls flowing into outer moat
    for (const [vx, vz] of verts) {
      const mx = Math.round(vx * 0.62);
      const mz = Math.round(vz * 0.62);
      c.line(mx, 4, mz, vx, 1, vz, 'fluid', 1, 1);
      c.tower(vx, vz, 1, th(6), 1.8, 'wall', 'trim', 'altGlow', 2, 'foliage');
      if (showExtras) {
        // Mini copper glass biodome cap on outer towers
        c.set(vx, 2 + th(6), vz, 'glass', 4);
        c.set(vx, 3 + th(6), vz, 'glow', 4);
      }
    }
    // World Tree inside central conservatory
    for (let y = 4; y <= 4 + th(9); y++) {
      c.set(0, y, 0, 'timber', 3);
      if (y <= 7) {
        c.set(1, y, 0, 'timber', 3);
        c.set(-1, y, 0, 'timber', 3);
      }
    }
    for (let dx = -4; dx <= 4; dx++) {
      for (let dz = -4; dz <= 4; dz++) {
        for (let dy = 0; dy <= 3; dy++) {
          const dist = Math.hypot(dx, dy * 1.4, dz);
          if (dist <= 4.2 && dist >= 1.5) {
            c.set(dx, 5 + th(6) + dy, dz, (dx + dz + dy) % 4 === 0 ? 'accent' : 'foliage', 3);
          }
        }
      }
    }
    // Translucent geodesic glass dome with copper ribs
    const domeR = Math.round(Rcore + 2.5);
    for (let x = -domeR; x <= domeR; x++) {
      for (let z = -domeR; z <= domeR; z++) {
        for (let y = 4; y <= 4 + domeR; y++) {
          const d = Math.hypot(x, (y - 4) * 1.05, z);
          if (d >= domeR - 0.9 && d <= domeR + 0.15) {
            const isRib = Math.abs(x) <= 0 || Math.abs(z) <= 0 || Math.abs(Math.abs(x) - Math.abs(z)) === 0;
            c.set(x, y, z, isRib || y === 4 ? 'trim' : 'glass', 4);
          }
        }
      }
    }
    c.set(0, 5 + domeR, 0, 'glow', 4);
  } else if (spec.id === 'abyssal') {
    // Deep trench base + glowing cyan underwater floor grid
    c.hexPlate(R + 1, 0, 'base', 0);
    for (let x = -R; x <= R; x += 4) {
      for (let z = -R; z <= R; z++) {
        if (hexDist(x, z, R) <= 0.95) c.set(x, 0, z, 'glow', 0);
      }
    }
    // Glass-encased viewing corridors cutting to all 6 corners
    for (const [vx, vz] of verts) {
      c.line(0, 1, 0, vx, 1, vz, 'wall', 1, 1);
      c.line(0, 3, 0, vx, 3, vz, 'glass', 1, 1);
      c.line(0, 4, 0, vx, 4, vz, 'trim', 1);
      c.tower(vx, vz, 0, th(9), 2, 'wall', 'accent', 'glow', 2, 'roof');
    }
    // Outer wave-breaker ring + ocean surface sheen
    c.hexRingWall(R - 1, 1, 4, 1.5, 'wall', 2, 'accent');
    c.hexPlate(R - 2, 2, 'fluid', 2, Rmid + 1);
    if (showExtras) {
      for (const [mx, mz] of midVerts) {
        c.set(mx, 5, mz, 'glow', 2);
        c.set(mx, 6, mz, 'foliage', 4);
        if (isFortified) {
          c.tower(mx, mz, 1, th(6), 1.4, 'wall', 'trim', 'altGlow', 2);
          turretCount++;
        }
      }
    }
    // Central oceanic spire & submerged hub
    c.hexPlate(Rcore + 2, 2, 'wall', 3);
    c.hexRingWall(Rcore, 3, 3 + th(8), 1.8, 'wall', 3, 'trim');
    for (let y = 4 + th(8); y <= 9 + th(8); y++) {
      const rr = Math.max(0, Math.round(Rcore - (y - (3 + th(8))) * 0.9));
      c.hexPlate(rr, y, y % 2 === 0 ? 'accent' : 'wall', 4);
    }
    c.set(0, 10 + th(8), 0, 'glow', 4);
  } else if (spec.id === 'magma') {
    // Basalt volcanic bedrock + roaring outer lava moat
    c.hexPlate(R + 2, 0, 'base', 0);
    c.hexPlate(R + 2, 1, 'fluid', 1, R - 2);
    for (let x = -R; x <= R; x += 3) {
      for (let z = -R; z <= R; z += 3) {
        const d = hexDist(x, z, R + 1);
        if (d <= 1 && d >= 0.82) c.set(x, 1, z, 'glow', 1);
      }
    }
    // Fortified drawbridges on 3 primary axes
    for (let i = 0; i < 6; i += 2) {
      const [vx, vz] = verts[i];
      c.line(0, 2, 0, Math.round(vx * 1.15), 2, Math.round(vz * 1.15), 'trim', 2, 1);
    }
    // Stepped blackstone ramparts & jagged corner bastions
    c.hexRingWall(R - 2, 1, 6, 2, 'wall', 2, 'accent');
    for (const [vx, vz] of verts) {
      const tx = Math.round(vx * 0.9);
      const tz = Math.round(vz * 0.9);
      c.tower(tx, tz, 1, th(10), 2.1, 'wall', 'accent', 'altGlow', 2);
      // Burning soul-fire brazier spikes
      c.set(tx, 2 + th(10), tz, 'base', 4);
      c.set(tx, 3 + th(10), tz, 'altGlow', 4);
      c.set(tx + 2, 2 + th(10), tz, 'timber', 4);
      c.set(tx - 2, 2 + th(10), tz, 'timber', 4);
      c.set(tx, 2 + th(10), tz + 2, 'timber', 4);
      c.set(tx, 2 + th(10), tz - 2, 'timber', 4);
    }
    // Obsidian inner citadel
    c.hexPlate(Rcore + 2, 2, 'base', 3);
    c.hexRingWall(Rcore, 3, 3 + th(9), 2, 'timber', 3, 'accent');
    c.hexPlate(Rcore - 1, 3 + th(9), 'wall', 3);
    for (let y = 4 + th(9); y <= 9 + th(9); y++) {
      const rr = Math.max(0, 4 - (y - (4 + th(9))));
      c.hexPlate(rr, y, y % 2 === 0 ? 'timber' : 'accent', 4);
    }
    c.set(0, 10 + th(9), 0, 'altGlow', 4);
    if (isFortified) {
      for (const [mx, mz] of midVerts) {
        c.tower(mx, mz, 2, th(5), 1.4, 'timber', 'accent', 'glow', 2);
        turretCount++;
      }
    }
  } else {
    // skyreach — Levitating quartz & calcite island with chain rotor pods & airships
    for (let y = 0; y >= -6; y--) {
      const r = Math.max(2, Math.round(R * (0.85 + y * 0.11)));
      c.hexPlate(r, y, y === 0 ? 'wall' : 'base', 0);
    }
    c.hexPlate(R - 1, 1, 'trim', 2);
    c.hexRingWall(R - 1, 2, 4, 1.4, 'wall', 2, 'accent');
    // Corner spires & chain-hung copper wind-rotor pods
    for (let i = 0; i < 6; i++) {
      const [vx, vz] = verts[i];
      c.tower(Math.round(vx * 0.92), Math.round(vz * 0.92), 1, th(8), 1.8, 'wall', 'trim', 'altGlow', 2, 'roof');
      if (showExtras) {
        const px = Math.round(vx * 1.18);
        const pz = Math.round(vz * 1.18);
        c.line(vx, 3, vz, px, -1, pz, 'chain', 1);
        c.set(px, -1, pz, 'foliage', 1);
        c.set(px, 0, pz, 'glow', 1);
        // Wind rotor blades
        c.set(px + 1, 0, pz, 'trim', 1);
        c.set(px - 1, 0, pz, 'trim', 1);
        c.set(px, 0, pz + 1, 'trim', 1);
        c.set(px, 0, pz - 1, 'trim', 1);
      }
    }
    // Central white quartz stepped palace
    c.hexPlate(Rcore + 2, 2, 'wall', 3);
    c.hexRingWall(Rcore, 3, 3 + th(8), 1.5, 'wall', 3, 'trim');
    c.hexPlate(Rcore - 1, 3 + th(8), 'roof', 3);
    for (let y = 4 + th(8); y <= 9 + th(8); y++) {
      const rr = Math.max(0, 4 - (y - (4 + th(8))));
      c.hexPlate(rr, y, y % 2 === 0 ? 'wall' : 'accent', 4);
    }
    c.set(0, 10 + th(8), 0, 'altGlow', 4);
    // Two floating voxel airships docked off east & west flanks
    if (showExtras) {
      for (const side of [-1, 1]) {
        const ax = side * (R + 6);
        const ay = 10;
        for (let dz = -4; dz <= 4; dz++) {
          const hullR = Math.max(0, 2 - Math.floor(Math.abs(dz) / 2));
          for (let dx = -hullR; dx <= hullR; dx++) {
            c.set(ax + dx, ay, dz, 'roof', 4);
          }
          if (Math.abs(dz) <= 2) {
            c.set(ax, ay + 3, dz, 'wall', 4);
            c.set(ax, ay + 4, dz, 'accent', 4);
            c.set(ax, ay + 5, dz, 'wall', 4);
          }
        }
        c.set(ax, ay + 2, 0, 'glow', 4);
      }
    }
  }

  return { voxels: c.values(), turretCount };
}

function analyzeCitadelSimulation(
  voxels: CitadelVoxel[],
  turretCount: number
): CitadelSimulationStats {
  const occupied = new Set<string>();
  const lightSources: { x: number; y: number; z: number }[] = [];

  for (const v of voxels) {
    occupied.add(`${v.x},${v.y},${v.z}`);
    if (v.emissive) {
      lightSources.push({ x: v.x, y: v.y, z: v.z });
    }
  }

  let surfaceWalkableCount = 0;
  let litCount = 0;
  let spawnRiskCount = 0;

  for (const v of voxels) {
    if (v.translucent) continue;
    const aboveOpen = !occupied.has(`${v.x},${v.y + 1},${v.z}`);
    if (!aboveOpen) continue;
    surfaceWalkableCount++;
    let isLit = v.emissive;
    if (!isLit) {
      for (const ls of lightSources) {
        const d = Math.abs(v.x - ls.x) + Math.abs(v.y - ls.y) + Math.abs(v.z - ls.z);
        if (d <= 9) {
          isLit = true;
          break;
        }
      }
    }
    v.lit = isLit;
    v.spawnRisk = !isLit;
    if (isLit) litCount++;
    else spawnRiskCount++;
  }

  const lightCoveragePct =
    surfaceWalkableCount > 0 ? Math.round((litCount / surfaceWalkableCount) * 100) : 100;
  const defenseRatingPct = Math.min(
    100,
    Math.round(lightCoveragePct * 0.55 + Math.min(1, turretCount / 10) * 45)
  );

  return {
    totalBlocks: voxels.length,
    surfaceWalkableCount,
    litCount,
    spawnRiskCount,
    lightCoveragePct,
    emissiveCount: lightSources.length,
    turretCount,
    defenseRatingPct,
  };
}

function voxelsToGrid(voxels: CitadelVoxel[]): {
  grid: VoxelGrid;
  bounds: BuiltCitadel['bounds'];
} {
  if (voxels.length === 0) {
    return {
      grid: {
        sizeX: 1,
        sizeY: 1,
        sizeZ: 1,
        cells: new Int32Array([-1]),
        palette: [],
        blockCount: 0,
        hollowedCount: 0,
        counts: {},
        blueprint: { width: 1, height: 1, cells: [] },
      },
      bounds: { minX: 0, maxX: 0, minY: 0, maxY: 0, minZ: 0, maxZ: 0, sizeX: 1, sizeY: 1, sizeZ: 1 },
    };
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;

  for (const v of voxels) {
    if (v.x < minX) minX = v.x;
    if (v.x > maxX) maxX = v.x;
    if (v.y < minY) minY = v.y;
    if (v.y > maxY) maxY = v.y;
    if (v.z < minZ) minZ = v.z;
    if (v.z > maxZ) maxZ = v.z;
  }

  const sizeX = maxX - minX + 1;
  const sizeY = maxY - minY + 1;
  const sizeZ = maxZ - minZ + 1;
  const cells = new Int32Array(sizeX * sizeY * sizeZ).fill(-1);
  const palette: string[] = [];
  const paletteIdx = new Map<string, number>();
  const counts: Record<string, number> = {};

  for (const v of voxels) {
    let idx = paletteIdx.get(v.blockId);
    if (idx === undefined) {
      idx = palette.length;
      palette.push(v.blockId);
      paletteIdx.set(v.blockId, idx);
    }
    const gx = v.x - minX;
    const gy = v.y - minY;
    const gz = v.z - minZ;
    cells[(gx * sizeY + gy) * sizeZ + gz] = idx;
    counts[v.blockId] = (counts[v.blockId] ?? 0) + 1;
  }

  return {
    grid: {
      sizeX,
      sizeY,
      sizeZ,
      cells,
      palette,
      blockCount: voxels.length,
      hollowedCount: 0,
      counts,
      blueprint: { width: sizeX, height: sizeZ, cells: [] },
    },
    bounds: { minX, maxX, minY, maxY, minZ, maxZ, sizeX, sizeY, sizeZ },
  };
}

export function buildHexCitadel(
  id: CitadelId,
  splicerId: SplicerThemeId = 'native',
  rawParams?: Partial<CitadelBlueprintParams>
): BuiltCitadel {
  const spec = CITADEL_BY_ID[id];
  const params = clampCitadelParams(rawParams);
  const palette = resolvePalette(spec, splicerId);
  const { voxels, turretCount } = buildCitadelVoxels(spec, palette, params);
  const simulation = analyzeCitadelSimulation(voxels, turretCount);

  const sliceBuckets = new Map<CitadelSliceId, CitadelVoxel[]>();
  for (let s = 0; s < 5; s++) {
    sliceBuckets.set(s as CitadelSliceId, []);
  }
  for (const v of voxels) {
    sliceBuckets.get(v.slice)?.push(v);
  }

  const slices: CitadelSliceSummary[] = ([0, 1, 2, 3, 4] as CitadelSliceId[]).map((s) => {
    const list = sliceBuckets.get(s) ?? [];
    let minY = 0;
    let maxY = 0;
    if (list.length > 0) {
      minY = Math.min(...list.map((v) => v.y));
      maxY = Math.max(...list.map((v) => v.y));
    }
    return {
      slice: s,
      label: spec.sliceLabels[s],
      minY,
      maxY,
      blockCount: list.length,
    };
  });

  const { grid, bounds } = voxelsToGrid(voxels);

  return {
    spec,
    splicerId,
    params,
    voxels,
    bounds,
    slices,
    simulation,
    grid,
  };
}
