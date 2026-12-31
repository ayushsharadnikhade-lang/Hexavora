import type { AllHarvestAssets } from './allHarvest';

function canvasToPngBytes(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Failed to encode PNG canvas bytes.'));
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
  grid: string[],
  palette: Record<string, string>,
  scale: number
): void {
  for (let y = 0; y < grid.length; y++) {
    const row = grid[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      const col = palette[ch];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  }
}

/** Crisp 16×16 pixel-art Omni-Harvester multi-tool (diamond + gold + netherite shaft). */
export function renderOmniHarvesterCanvas(size = 64): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const scale = size / 16;

  const grid = [
    '......dddd......',
    '.....dDCCDd.....',
    '....dDCCCCGg....',
    '....dDC..GGgG...',
    '.....dd.sGggg...',
    '.......sS.GGg...',
    '......sS...g....',
    '.....sS.........',
    '....sS..........',
    '...sS...........',
    '..sS............',
    '.gS.............',
    '.Gg.............',
    '.gg.............',
    '................',
    '................',
  ];
  const palette: Record<string, string> = {
    d: '#0B5C6E',
    D: '#14B8C4',
    C: '#5CEEFF',
    g: '#8C5314',
    G: '#F59E0B',
    s: '#4B3621',
    S: '#8A623B',
  };
  drawPixels(ctx, grid, palette, scale);
  return canvas;
}

/** Crisp 16×16 pixel-art Soul Grave Key with glowing cyan lantern bow. */
export function renderGraveKeyCanvas(size = 64): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const scale = size / 16;

  const grid = [
    '......gggg......',
    '.....gG..Gg.....',
    '....gG.cc.Gg....',
    '....gG.CC.Gg....',
    '....gG.cc.Gg....',
    '.....gG..Gg.....',
    '......gGGg......',
    '.......ss.......',
    '.......sS.......',
    '.......sSgg.....',
    '.......sS.G.....',
    '.......sSgg.....',
    '.......sS.......',
    '.......sSg......',
    '.......ssG......',
    '................',
  ];
  const palette: Record<string, string> = {
    g: '#78440E',
    G: '#F2AD4E',
    c: '#0891B2',
    C: '#67E8F9',
    s: '#334155',
    S: '#94A3B8',
  };
  drawPixels(ctx, grid, palette, scale);
  return canvas;
}

/** Crisp 16×16 pixel-art Harvest Magnet Charm (classic horseshoe + glowing lapis/redstone tips). */
export function renderMagnetCharmCanvas(size = 64): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const scale = size / 16;

  const grid = [
    '................',
    '...rrr....bbb...',
    '...rRr....bBb...',
    '...rrr....bbb...',
    '...sSs....sSs...',
    '...sSs....sSs...',
    '...sSs....sSs...',
    '...sSs....sSs...',
    '...sSSssssSSs...',
    '....sSSSSSSs....',
    '.....sSSSSs.....',
    '......sSSs......',
    '.......GG.......',
    '................',
    '................',
    '................',
  ];
  const palette: Record<string, string> = {
    r: '#991B1B',
    R: '#F87171',
    b: '#1D4ED8',
    B: '#60A5FA',
    s: '#334155',
    S: '#CBD5E1',
    G: '#FACC15',
  };
  drawPixels(ctx, grid, palette, scale);
  return canvas;
}

/** Crisp 16×16 Soul Gravestone block face textures. */
export function renderGravestoneFaceCanvas(
  face: 'top' | 'front' | 'side' | 'bottom',
  size = 64
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const scale = size / 16;

  const base = '#2B323B';
  const dark = '#1A1F26';
  const mid = '#3F4A58';
  const hi = '#5C6B7D';
  const glow = '#38BDF8';
  const glowHi = '#BAE6FD';

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  // Subtle chiseled stone noise
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const hash = ((x * 37 + y * 91) ^ (x * y * 13)) & 7;
      ctx.fillStyle = hash < 2 ? dark : hash > 5 ? mid : base;
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  }

  // Border frame
  ctx.fillStyle = hi;
  ctx.fillRect(0, 0, size, scale);
  ctx.fillRect(0, 0, scale, size);
  ctx.fillStyle = dark;
  ctx.fillRect(0, size - scale, size, scale);
  ctx.fillRect(size - scale, 0, scale, size);

  if (face === 'front') {
    // Glowing carved soul rune / cross emblem
    ctx.fillStyle = dark;
    ctx.fillRect(3 * scale, 2 * scale, 10 * scale, 12 * scale);
    ctx.fillStyle = mid;
    ctx.fillRect(4 * scale, 3 * scale, 8 * scale, 10 * scale);
    ctx.fillStyle = glow;
    ctx.fillRect(7 * scale, 4 * scale, 2 * scale, 6 * scale);
    ctx.fillRect(5 * scale, 6 * scale, 6 * scale, 2 * scale);
    ctx.fillStyle = glowHi;
    ctx.fillRect(7.4 * scale, 5.5 * scale, 1.2 * scale, 3 * scale);
    // Inscribed lines
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(5 * scale, 11 * scale, 6 * scale, scale);
  } else if (face === 'top') {
    ctx.fillStyle = glow;
    ctx.fillRect(6 * scale, 6 * scale, 4 * scale, 4 * scale);
    ctx.fillStyle = glowHi;
    ctx.fillRect(7 * scale, 7 * scale, 2 * scale, 2 * scale);
  } else if (face === 'side') {
    ctx.fillStyle = dark;
    ctx.fillRect(2 * scale, 5 * scale, 12 * scale, scale);
    ctx.fillRect(2 * scale, 10 * scale, 12 * scale, scale);
    ctx.fillStyle = glow;
    ctx.fillRect(7 * scale, 7 * scale, 2 * scale, 2 * scale);
  }

  return canvas;
}

export async function renderAllHarvestAssets(): Promise<AllHarvestAssets> {
  const [omniHarvesterIcon, graveKeyIcon, magnetCharmIcon, top, front, side, bottom] =
    await Promise.all([
      canvasToPngBytes(renderOmniHarvesterCanvas(64)),
      canvasToPngBytes(renderGraveKeyCanvas(64)),
      canvasToPngBytes(renderMagnetCharmCanvas(64)),
      canvasToPngBytes(renderGravestoneFaceCanvas('top', 64)),
      canvasToPngBytes(renderGravestoneFaceCanvas('front', 64)),
      canvasToPngBytes(renderGravestoneFaceCanvas('side', 64)),
      canvasToPngBytes(renderGravestoneFaceCanvas('bottom', 64)),
    ]);

  return {
    omniHarvesterIcon,
    graveKeyIcon,
    magnetCharmIcon,
    gravestoneTextures: { top, front, side, bottom },
    packIconBytes: omniHarvesterIcon,
  };
}
