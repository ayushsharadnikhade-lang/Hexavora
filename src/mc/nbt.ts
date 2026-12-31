import type { VoxelGrid } from './voxelizer';

/**
 * Pure TypeScript Little-Endian NBT encoder & decoder for Minecraft Bedrock `.mcstructure` files.
 *
 * Bedrock Edition stores structures as uncompressed little-endian NBT with:
 * - format_version: TAG_Int (1)
 * - size: TAG_List<TAG_Int> [sizeX, sizeY, sizeZ]
 * - structure_world_origin: TAG_List<TAG_Int> [0, 0, 0]
 * - structure:
 *   - block_indices: TAG_List<TAG_List<TAG_Int>> (2 layers: primary blocks + waterlog layer of -1s)
 *     Flattened index order: (x * sizeY + y) * sizeZ + z
 *   - entities: TAG_List<TAG_Compound> (empty)
 *   - palette.default:
 *     - block_palette: TAG_List<TAG_Compound> [{ name, states: {}, version }]
 *     - block_position_data: TAG_Compound {}
 */

const TAG_END = 0;
const TAG_INT = 3;
const TAG_STRING = 8;
const TAG_LIST = 9;
const TAG_COMPOUND = 10;

// Bedrock block state version integer corresponding to 1.21.0.3 (flattened identifiers + modern block states)
export const BEDROCK_BLOCK_VERSION = 18153475;

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

class LittleEndianWriter {
  private buffer: Uint8Array;
  private view: DataView;
  private offset = 0;

  constructor(initialCapacity = 1024) {
    this.buffer = new Uint8Array(initialCapacity);
    this.view = new DataView(this.buffer.buffer);
  }

  private ensure(extra: number): void {
    const required = this.offset + extra;
    if (required <= this.buffer.length) return;
    let nextCap = this.buffer.length * 2;
    while (nextCap < required) nextCap *= 2;
    const next = new Uint8Array(nextCap);
    next.set(this.buffer);
    this.buffer = next;
    this.view = new DataView(this.buffer.buffer);
  }

  u8(value: number): void {
    this.ensure(1);
    this.buffer[this.offset++] = value & 0xff;
  }

  u16(value: number): void {
    this.ensure(2);
    this.view.setUint16(this.offset, value, true);
    this.offset += 2;
  }

  i32(value: number): void {
    this.ensure(4);
    this.view.setInt32(this.offset, value, true);
    this.offset += 4;
  }

  string(value: string): void {
    const bytes = textEncoder.encode(value);
    this.u16(bytes.length);
    this.ensure(bytes.length);
    this.buffer.set(bytes, this.offset);
    this.offset += bytes.length;
  }

  tagHeader(type: number, name: string): void {
    this.u8(type);
    this.string(name);
  }

  intTag(name: string, value: number): void {
    this.tagHeader(TAG_INT, name);
    this.i32(value);
  }

  stringTag(name: string, value: string): void {
    this.tagHeader(TAG_STRING, name);
    this.string(value);
  }

  end(): void {
    this.u8(TAG_END);
  }

  toUint8Array(): Uint8Array {
    return this.buffer.slice(0, this.offset);
  }
}

export type BlockLootTableResolver = (
  x: number,
  y: number,
  z: number,
  blockId: string
) => string | null;

export interface EncodeMcStructureOptions {
  /** Override Bedrock block palette version integer (defaults to 18153475 for 1.21+). */
  blockVersion?: number;
  /** Optional resolver returning a Bedrock loot table path (e.g. "loot_tables/chests/bwg_dungeon_hard.json") for chest/barrel cells. */
  blockLootTable?: BlockLootTableResolver;
  /** Optional LootTableSeed integer (0 = randomize loot on every world spawn). */
  lootTableSeed?: number;
}

const LOOT_CONTAINER_ENTITY_ID: Record<string, string> = {
  'minecraft:chest': 'Chest',
  'minecraft:trapped_chest': 'Chest',
  'minecraft:barrel': 'Barrel',
};

export function encodeMcStructure(
  grid: VoxelGrid,
  options?: EncodeMcStructureOptions
): Uint8Array {
  const blockVersion = options?.blockVersion ?? BEDROCK_BLOCK_VERSION;
  const { sizeX, sizeY, sizeZ, cells, palette } = grid;
  const totalCells = cells.length;
  const lootResolver = options?.blockLootTable;
  const lootSeed = options?.lootTableSeed ?? 0;

  // Collect block_position_data entries only when a loot resolver is supplied
  const blockEntityEntries: {
    index: number;
    id: string;
    x: number;
    y: number;
    z: number;
    lootTable: string;
  }[] = [];

  if (lootResolver) {
    const containerPaletteIndices = new Set<number>();
    for (let i = 0; i < palette.length; i++) {
      if (LOOT_CONTAINER_ENTITY_ID[palette[i]]) {
        containerPaletteIndices.add(i);
      }
    }
    if (containerPaletteIndices.size > 0) {
      for (let x = 0; x < sizeX; x++) {
        for (let y = 0; y < sizeY; y++) {
          const base = (x * sizeY + y) * sizeZ;
          for (let z = 0; z < sizeZ; z++) {
            const idx = base + z;
            const pIdx = cells[idx];
            if (!containerPaletteIndices.has(pIdx)) continue;
            const blockId = palette[pIdx];
            const lootTable = lootResolver(x, y, z, blockId);
            if (!lootTable) continue;
            blockEntityEntries.push({
              index: idx,
              id: LOOT_CONTAINER_ENTITY_ID[blockId],
              x,
              y,
              z,
              lootTable,
            });
          }
        }
      }
    }
  }

  // Pre-allocate approximately 8 bytes per cell (2 int32 layers) + palette & block entity overhead
  const writer = new LittleEndianWriter(
    totalCells * 8 + palette.length * 128 + blockEntityEntries.length * 160 + 512
  );

  // Root compound ""
  writer.tagHeader(TAG_COMPOUND, '');

  // format_version = 1
  writer.intTag('format_version', 1);

  // size = [sizeX, sizeY, sizeZ]
  writer.tagHeader(TAG_LIST, 'size');
  writer.u8(TAG_INT);
  writer.i32(3);
  writer.i32(sizeX);
  writer.i32(sizeY);
  writer.i32(sizeZ);

  // structure compound
  writer.tagHeader(TAG_COMPOUND, 'structure');

  // block_indices: list of 2 lists of ints
  writer.tagHeader(TAG_LIST, 'block_indices');
  writer.u8(TAG_LIST);
  writer.i32(2);

  // Layer 0: primary blocks
  writer.u8(TAG_INT);
  writer.i32(totalCells);
  for (let i = 0; i < totalCells; i++) {
    writer.i32(cells[i]);
  }

  // Layer 1: secondary / waterlogging layer (all -1 = empty)
  writer.u8(TAG_INT);
  writer.i32(totalCells);
  for (let i = 0; i < totalCells; i++) {
    writer.i32(-1);
  }

  // entities: empty list of compounds
  writer.tagHeader(TAG_LIST, 'entities');
  writer.u8(TAG_COMPOUND);
  writer.i32(0);

  // palette compound
  writer.tagHeader(TAG_COMPOUND, 'palette');
  writer.tagHeader(TAG_COMPOUND, 'default');

  // block_palette: list of compounds
  writer.tagHeader(TAG_LIST, 'block_palette');
  writer.u8(TAG_COMPOUND);
  writer.i32(palette.length);
  for (let i = 0; i < palette.length; i++) {
    writer.stringTag('name', palette[i]);
    writer.tagHeader(TAG_COMPOUND, 'states');
    if (palette[i] === 'minecraft:end_rod') {
      // 1 = up (upright glowing rod in Bedrock Edition 1.20.50+/1.21+)
      writer.intTag('facing_direction', 1);
    }
    writer.end();
    writer.intTag('version', blockVersion);
    writer.end();
  }

  // block_position_data: maps stringified flat cell index -> block_entity_data compound
  writer.tagHeader(TAG_COMPOUND, 'block_position_data');
  for (let i = 0; i < blockEntityEntries.length; i++) {
    const entry = blockEntityEntries[i];
    writer.tagHeader(TAG_COMPOUND, String(entry.index));
    writer.tagHeader(TAG_COMPOUND, 'block_entity_data');
    writer.stringTag('id', entry.id);
    writer.intTag('x', entry.x);
    writer.intTag('y', entry.y);
    writer.intTag('z', entry.z);
    writer.stringTag('LootTable', entry.lootTable);
    writer.intTag('LootTableSeed', lootSeed);
    writer.end(); // block_entity_data
    writer.end(); // <index>
  }
  writer.end(); // block_position_data

  writer.end(); // default
  writer.end(); // palette
  writer.end(); // structure

  // structure_world_origin = [0, 0, 0]
  writer.tagHeader(TAG_LIST, 'structure_world_origin');
  writer.u8(TAG_INT);
  writer.i32(3);
  writer.i32(0);
  writer.i32(0);
  writer.i32(0);

  writer.end(); // root
  return writer.toUint8Array();
}

export interface DecodedBlockPositionDataEntry {
  block_entity_data?: {
    id?: string;
    x?: number;
    y?: number;
    z?: number;
    LootTable?: string;
    LootTableSeed?: number;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

export interface DecodedMcStructure {
  formatVersion: number;
  size: [number, number, number];
  origin: [number, number, number];
  layer0: number[];
  layer1: number[];
  palette: { name: string; version: number; states: Record<string, unknown> }[];
  blockPositionData: Record<string, DecodedBlockPositionDataEntry>;
}

/**
 * Lightweight Bedrock Little-Endian NBT decoder used to validate exported `.mcstructure` binaries.
 */
export function decodeMcStructure(bytes: Uint8Array): DecodedMcStructure {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = 0;

  const readU8 = () => view.getUint8(offset++);
  const readU16 = () => {
    const v = view.getUint16(offset, true);
    offset += 2;
    return v;
  };
  const readI32 = () => {
    const v = view.getInt32(offset, true);
    offset += 4;
    return v;
  };
  const readStr = () => {
    const len = readU16();
    const s = textDecoder.decode(bytes.subarray(offset, offset + len));
    offset += len;
    return s;
  };

  function readPayload(type: number): unknown {
    switch (type) {
      case TAG_INT:
        return readI32();
      case TAG_STRING:
        return readStr();
      case TAG_LIST: {
        const elemType = readU8();
        const len = readI32();
        const arr: unknown[] = [];
        for (let i = 0; i < len; i++) {
          arr.push(readPayload(elemType));
        }
        return arr;
      }
      case TAG_COMPOUND: {
        const obj: Record<string, unknown> = {};
        while (offset < bytes.length) {
          const t = readU8();
          if (t === TAG_END) break;
          const name = readStr();
          obj[name] = readPayload(t);
        }
        return obj;
      }
      default:
        throw new Error(`Unsupported NBT tag type: ${type}`);
    }
  }

  const rootType = readU8();
  if (rootType !== TAG_COMPOUND) {
    throw new Error(`Expected root TAG_Compound (10), got ${rootType}`);
  }
  readStr(); // root name
  const root = readPayload(TAG_COMPOUND) as Record<string, unknown>;
  const structure = root.structure as Record<string, unknown>;
  const blockIndices = structure.block_indices as number[][];
  const paletteRoot = structure.palette as Record<string, unknown>;
  const defaultPalette = paletteRoot.default as Record<string, unknown>;
  const rawPalette = defaultPalette.block_palette as Array<{
    name: string;
    version: number;
    states?: Record<string, unknown>;
  }>;
  const rawBlockPosData =
    (defaultPalette.block_position_data as Record<string, DecodedBlockPositionDataEntry>) ?? {};

  return {
    formatVersion: root.format_version as number,
    size: root.size as [number, number, number],
    origin: root.structure_world_origin as [number, number, number],
    layer0: blockIndices[0],
    layer1: blockIndices[1],
    palette: rawPalette.map((p) => ({
      name: p.name,
      version: p.version,
      states: p.states ?? {},
    })),
    blockPositionData: rawBlockPosData,
  };
}
