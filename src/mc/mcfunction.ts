import { gridIndex, type VoxelGrid } from './voxelizer';

/**
 * Bedrock caps a single .mcfunction execution at 10,000 commands by default.
 * Keeping chunks below 9,000 guarantees reliable execution without needing gamerule changes.
 */
export const MAX_COMMANDS_PER_FUNCTION = 9000;

export interface FunctionFile {
  /** Filename without directory prefix, e.g. "castle_crest.mcfunction" */
  filename: string;
  content: string;
  commandCount: number;
}

export interface GeneratedFunctions {
  files: FunctionFile[];
  clearFile: FunctionFile;
  totalCommands: number;
  rawBlockCount: number;
  compressionRatio: number;
  primaryFunctionName: string;
}

/** Convert an arbitrary pack name to a safe Bedrock identifier slug (lowercase a-z, 0-9, _). */
export function sanitizeSlug(input: string, fallback = 'structure'): string {
  const cleaned = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32);
  return cleaned.length > 0 ? cleaned : fallback;
}

/** Convert a namespace string to a safe Bedrock namespace (lowercase a-z, 0-9, _). */
export function sanitizeNamespace(input: string): string {
  const s = sanitizeSlug(input, 'blocksmith');
  return /^[0-9]/.test(s) ? `ns_${s}` : s;
}

/**
 * Compile a VoxelGrid into 2D greedy rectangular `/fill` and `/setblock` commands.
 * Merges contiguous identical blocks along X, then expands along Z inside each Y layer,
 * dramatically cutting script line counts on large terrains, floors, walls, and statues.
 */
export function compileFillCommands(grid: VoxelGrid): string[] {
  const { sizeX, sizeY, sizeZ, cells, palette } = grid;
  const commands: string[] = [];
  const used = new Uint8Array(sizeX * sizeZ);

  for (let y = 0; y < sizeY; y++) {
    used.fill(0);
    for (let z = 0; z < sizeZ; z++) {
      for (let x = 0; x < sizeX; x++) {
        const flatXZ = z * sizeX + x;
        if (used[flatXZ]) continue;

        const pIdx = cells[gridIndex(x, y, z, sizeY, sizeZ)];
        if (pIdx === -1) continue;

        // Expand width along +X
        let endX = x;
        while (
          endX + 1 < sizeX &&
          !used[z * sizeX + (endX + 1)] &&
          cells[gridIndex(endX + 1, y, z, sizeY, sizeZ)] === pIdx
        ) {
          endX++;
        }

        // Expand depth along +Z while keeping the entire [x..endX] span identical
        // and within Bedrock's single /fill volume limit (32,768 blocks)
        const spanW = endX - x + 1;
        let endZ = z;
        while (endZ + 1 < sizeZ && spanW * (endZ + 1 - z + 1) <= 32000) {
          let rowMatches = true;
          for (let tx = x; tx <= endX; tx++) {
            if (
              used[(endZ + 1) * sizeX + tx] ||
              cells[gridIndex(tx, y, endZ + 1, sizeY, sizeZ)] !== pIdx
            ) {
              rowMatches = false;
              break;
            }
          }
          if (!rowMatches) break;
          endZ++;
        }

        // Mark covered rectangle as emitted
        for (let tz = z; tz <= endZ; tz++) {
          for (let tx = x; tx <= endX; tx++) {
            used[tz * sizeX + tx] = 1;
          }
        }

        const rawBlockId = palette[pIdx];
        const blockSpec =
          rawBlockId === 'minecraft:end_rod'
            ? 'minecraft:end_rod ["facing_direction"=1]'
            : rawBlockId;
        if (x === endX && z === endZ) {
          commands.push(`setblock ~${x} ~${y} ~${z} ${blockSpec}`);
        } else {
          commands.push(
            `fill ~${x} ~${y} ~${z} ~${endX} ~${y} ~${endZ} ${blockSpec}`
          );
        }
      }
    }
  }

  return commands;
}

export function generateMcFunctions(
  grid: VoxelGrid,
  slugInput: string,
  packTitle: string
): GeneratedFunctions {
  const slug = sanitizeSlug(slugInput);
  const commands = compileFillCommands(grid);
  const header = [
    `# Built by Hexavora — ${packTitle}`,
    `# Dimensions: ${grid.sizeX} x ${grid.sizeY} x ${grid.sizeZ} (${grid.blockCount} blocks)`,
    `# Commands: ${commands.length} (RLE optimized from ${grid.blockCount} blocks)`,
    '',
  ].join('\n');

  const files: FunctionFile[] = [];

  if (commands.length <= MAX_COMMANDS_PER_FUNCTION) {
    const doneMsg = `Placed ${grid.blockCount.toLocaleString()} blocks (${grid.sizeX}x${grid.sizeY}x${grid.sizeZ})`;
    files.push({
      filename: `${slug}.mcfunction`,
      content: `${header}${commands.join('\n')}\ntitle @s actionbar ${doneMsg}\ntellraw @s {"rawtext":[{"text":"[Hexavora] ${doneMsg}"}]}\n`,
      commandCount: commands.length + 2,
    });
  } else {
    let partIndex = 1;
    const partNames: string[] = [];
    for (let i = 0; i < commands.length; i += MAX_COMMANDS_PER_FUNCTION) {
      const slice = commands.slice(i, i + MAX_COMMANDS_PER_FUNCTION);
      const partName = `${slug}_part${partIndex}`;
      partNames.push(partName);
      files.push({
        filename: `${partName}.mcfunction`,
        content: `# Part ${partIndex} of ${Math.ceil(commands.length / MAX_COMMANDS_PER_FUNCTION)}\n${slice.join('\n')}\n`,
        commandCount: slice.length,
      });
      partIndex++;
    }
    const doneMsg = `Placed ${grid.blockCount.toLocaleString()} blocks in ${partNames.length} parts (${grid.sizeX}x${grid.sizeY}x${grid.sizeZ})`;
    const masterLines = partNames.map((n) => `function ${n}`);
    masterLines.push(`title @s actionbar ${doneMsg}`);
    masterLines.push(`tellraw @s {"rawtext":[{"text":"[Hexavora] ${doneMsg}"}]}`);
    files.unshift({
      filename: `${slug}.mcfunction`,
      content: `${header}${masterLines.join('\n')}\n`,
      commandCount: masterLines.length,
    });
  }

  // Clear helper (tiles X/Z into <=64x64 regions and slices Y so every /fill stays under Bedrock's 32,768 block cap)
  const clearCommands: string[] = [
    `# Clears the ${grid.sizeX} x ${grid.sizeY} x ${grid.sizeZ} area starting at your feet`,
  ];
  const tileStep = 64;
  let clearCount = 0;
  for (let ox = 0; ox < grid.sizeX; ox += tileStep) {
    const endX = Math.min(grid.sizeX - 1, ox + tileStep - 1);
    const tileW = endX - ox + 1;
    for (let oz = 0; oz < grid.sizeZ; oz += tileStep) {
      const endZ = Math.min(grid.sizeZ - 1, oz + tileStep - 1);
      const tileD = endZ - oz + 1;
      const maxYStep = Math.max(1, Math.floor(32000 / Math.max(1, tileW * tileD)));
      for (let y = 0; y < grid.sizeY; y += maxYStep) {
        const endY = Math.min(grid.sizeY - 1, y + maxYStep - 1);
        clearCommands.push(
          `fill ~${ox} ~${y} ~${oz} ~${endX} ~${endY} ~${endZ} air`
        );
        clearCount++;
      }
    }
  }
  clearCommands.push(`title @s actionbar Area cleared`);
  clearCommands.push(`tellraw @s {"rawtext":[{"text":"[Hexavora] Cleared ${grid.sizeX}x${grid.sizeY}x${grid.sizeZ} area"}]}`);
  clearCount += 2;

  const clearFile: FunctionFile = {
    filename: `${slug}_clear.mcfunction`,
    content: `${clearCommands.join('\n')}\n`,
    commandCount: clearCount,
  };

  const ratio =
    grid.blockCount > 0 ? Math.max(0, 1 - commands.length / grid.blockCount) : 0;

  return {
    files,
    clearFile,
    totalCommands: commands.length,
    rawBlockCount: grid.blockCount,
    compressionRatio: ratio,
    primaryFunctionName: slug,
  };
}
