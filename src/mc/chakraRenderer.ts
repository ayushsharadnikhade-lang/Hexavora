import {
  CHAKRAS,
  DUNGEON_PROGRESSION_STAGES,
  type ChakraAssets,
  type ChakraId,
} from './chakraSystem';
import type { MythicDungeonId } from './mythicDungeons';

function canvasToPngBytes(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Failed to encode Chakra PNG bytes.'));
        return;
      }
      blob
        .arrayBuffer()
        .then((buf) => resolve(new Uint8Array(buf)))
        .catch(reject);
    }, 'image/png');
  });
}

function drawPixels(
  ctx: CanvasRenderingContext2D,
  rows: readonly string[],
  palette: Record<string, string>,
  scale: number
): void {
  for (let y = 0; y < 16; y++) {
    const row = rows[y] ?? '';
    for (let x = 0; x < 16; x++) {
      const col = palette[row[x] ?? '.'];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  }
}

const ORB_ROWS: readonly string[] = [
  '................',
  '.......oo.......',
  '.....ooggoo.....',
  '....ogccccgo....',
  '...ogcwwwwcgo...',
  '..ogcwwggwwcgo..',
  '..ogcwgccgwcgo..',
  '.ogcwgcwwcgwcgo.',
  '.ogcwgcwwcgwcgo.',
  '..ogcwgccgwcgo..',
  '..ogcwwggwwcgo..',
  '...ogcwwwwcgo...',
  '....ogccccgo....',
  '.....oorroo.....',
  '.......oo.......',
  '................',
];

const MEDALLION_ROWS: readonly string[] = [
  '.......oo.......',
  '......oPPo......',
  '.....oPppPo.....',
  '..oo.oPwwPo.oo..',
  '.oGGo.oCCo.oGGo.',
  '.oGgooRGGrooGo..',
  '..ogRGGYYGGRgo..',
  '..oRGYBwwBYGRo..',
  '..oRGYBwwBYGRo..',
  '..ogRGGYYGGRgo..',
  '.oGgooRGGrooGo..',
  '.oGGo.oCCo.oGGo.',
  '..oo.oEeeEo.oo..',
  '.....oEeeEo.....',
  '......oEEo......',
  '.......oo.......',
];

const SEAL_ROWS: readonly string[] = [
  '.......oo.......',
  '......occo......',
  '....oocwwcoo....',
  '...orccwwccro...',
  '..orcggggggcro..',
  '..ocgwwwwwwgco..',
  '.ocgwgccccgwcco.',
  'ocgwgwccccwgwcco',
  'ocgwgwccccwgwcco',
  '.ocgwgccccgwcco.',
  '..ocgwwwwwwgco..',
  '..orcggggggcro..',
  '...orccwwccro...',
  '....oocwwcoo....',
  '......occo......',
  '.......oo.......',
];

export function renderChakraOrbCanvas(
  colorHex: string,
  rimHex: string,
  glowHex: string,
  size = 64
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const scale = size / 16;
  drawPixels(
    ctx,
    ORB_ROWS,
    {
      o: '#0B0D14',
      r: rimHex,
      g: rimHex,
      c: colorHex,
      w: glowHex,
    },
    scale
  );
  return canvas;
}

export function renderChakraMedallionCanvas(size = 64): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const scale = size / 16;
  drawPixels(
    ctx,
    MEDALLION_ROWS,
    {
      o: '#120C1C',
      P: '#A855F7',
      p: '#E9D5FF',
      w: '#FFFFFF',
      C: '#06B6D4',
      G: '#F59E0B',
      g: '#B45309',
      R: '#EF4444',
      Y: '#FDE047',
      B: '#38BDF8',
      E: '#22C55E',
      e: '#86EFAC',
    },
    scale
  );
  return canvas;
}

export function renderChakraSealCanvas(
  colorHex: string,
  rimHex: string,
  glowHex: string,
  size = 64
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const scale = size / 16;
  drawPixels(
    ctx,
    SEAL_ROWS,
    {
      o: '#09090D',
      r: rimHex,
      g: '#F59E0B',
      c: colorHex,
      w: glowHex,
    },
    scale
  );
  return canvas;
}

export async function renderChakraAssets(): Promise<ChakraAssets> {
  const orbIcons = {} as Record<ChakraId, Uint8Array>;
  for (const chakra of CHAKRAS) {
    orbIcons[chakra.id] = await canvasToPngBytes(
      renderChakraOrbCanvas(chakra.colorHex, chakra.rimHex, chakra.glowHex, 64)
    );
  }
  const sealIcons: Partial<Record<MythicDungeonId, Uint8Array>> = {};
  for (const stage of DUNGEON_PROGRESSION_STAGES) {
    sealIcons[stage.dungeonId] = await canvasToPngBytes(
      renderChakraSealCanvas(stage.accentHex, stage.rimHex, stage.glowHex, 64)
    );
  }
  const medallionIcon = await canvasToPngBytes(renderChakraMedallionCanvas(64));
  return {
    orbIcons,
    medallionIcon,
    sealIcons,
    packIconBytes: medallionIcon,
  };
}
