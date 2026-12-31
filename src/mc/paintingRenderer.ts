import {
  computeFitRect,
  PAINTING_BASE_ATLAS_SIZE,
  PAINTING_SLOTS,
  type PaintingAssignment,
  type PaintingFrameMode,
  type PaintingResolution,
  type PaintingSlot,
} from './paintings';

const FRAME_COLORS: Record<Exclude<PaintingFrameMode, 'none'>, { outer: string; inner: string; bevel: string }> = {
  wood: { outer: '#5B3A21', inner: '#3D2514', bevel: '#8B5E3C' },
  gold: { outer: '#B8860B', inner: '#6B4D05', bevel: '#F2C94C' },
  obsidian: { outer: '#1C1626', inner: '#0E0A14', bevel: '#5E4B8B' },
};

export function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not load image for painting'));
    img.src = src;
  });
}

function drawFrameBorder(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  frame: PaintingFrameMode,
  scale: number
): number {
  if (frame === 'none') return 0;
  const colors = FRAME_COLORS[frame];
  const thickness = Math.max(1, Math.round(scale * 1.5));

  ctx.save();
  ctx.fillStyle = colors.outer;
  ctx.fillRect(x, y, w, h);

  // Subtle top/left highlight bevel
  ctx.strokeStyle = colors.bevel;
  ctx.lineWidth = Math.max(1, Math.round(thickness * 0.35));
  ctx.beginPath();
  ctx.moveTo(x + 0.5, y + h - 0.5);
  ctx.lineTo(x + 0.5, y + 0.5);
  ctx.lineTo(x + w - 0.5, y + 0.5);
  ctx.stroke();

  // Inner dark shadow groove
  if (w > thickness * 2 + 2 && h > thickness * 2 + 2) {
    ctx.strokeStyle = colors.inner;
    ctx.lineWidth = Math.max(1, Math.round(thickness * 0.35));
    ctx.strokeRect(
      x + thickness - 0.5,
      y + thickness - 0.5,
      w - thickness * 2 + 1,
      h - thickness * 2 + 1
    );
  }
  ctx.restore();
  return thickness;
}

/** Draws a single assigned painting onto a target rectangle of a canvas context. */
export function drawPaintingIntoRect(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  assignment: PaintingAssignment,
  scale: number
) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(dx, dy, dw, dh);
  ctx.clip();

  const inset = drawFrameBorder(ctx, dx, dy, dw, dh, assignment.frame, scale);
  const innerX = dx + inset;
  const innerY = dy + inset;
  const innerW = Math.max(1, dw - inset * 2);
  const innerH = Math.max(1, dh - inset * 2);

  // Matte fill (visible in contain mode or transparent PNGs)
  ctx.fillStyle = assignment.matteColor || '#1A1614';
  ctx.fillRect(innerX, innerY, innerW, innerH);

  const fitRect = computeFitRect(
    img.naturalWidth || img.width,
    img.naturalHeight || img.height,
    innerW,
    innerH,
    assignment.fit
  );

  if (assignment.style === 'pixel') {
    // Render through a crisp low-res buffer matching Minecraft pixel density
    const pixelW = Math.max(8, Math.round(innerW / Math.max(1, scale)));
    const pixelH = Math.max(8, Math.round(innerH / Math.max(1, scale)));
    const off = document.createElement('canvas');
    off.width = pixelW;
    off.height = pixelH;
    const octx = off.getContext('2d');
    if (octx) {
      octx.fillStyle = assignment.matteColor || '#1A1614';
      octx.fillRect(0, 0, pixelW, pixelH);
      const pxFit = computeFitRect(
        img.naturalWidth || img.width,
        img.naturalHeight || img.height,
        pixelW,
        pixelH,
        assignment.fit
      );
      octx.imageSmoothingEnabled = true;
      octx.imageSmoothingQuality = 'medium';
      octx.drawImage(img, pxFit.sx, pxFit.sy, pxFit.sw, pxFit.sh, pxFit.dx, pxFit.dy, pxFit.dw, pxFit.dh);

      // Gentle 6-level per-channel quantization gives an authentic painted Minecraft feel
      const imgData = octx.getImageData(0, 0, pixelW, pixelH);
      const d = imgData.data;
      const step = 255 / 11;
      for (let i = 0; i < d.length; i += 4) {
        d[i] = Math.round(d[i] / step) * step;
        d[i + 1] = Math.round(d[i + 1] / step) * step;
        d[i + 2] = Math.round(d[i + 2] / step) * step;
      }
      octx.putImageData(imgData, 0, 0);

      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(off, 0, 0, pixelW, pixelH, innerX, innerY, innerW, innerH);
    }
  } else {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(
      img,
      fitRect.sx,
      fitRect.sy,
      fitRect.sw,
      fitRect.sh,
      innerX + fitRect.dx,
      innerY + fitRect.dy,
      fitRect.dw,
      fitRect.dh
    );
  }

  ctx.restore();
}

function drawVanillaPlaceholder(
  ctx: CanvasRenderingContext2D,
  slot: PaintingSlot,
  scale: number
) {
  const x = slot.x * scale;
  const y = slot.y * scale;
  const w = slot.w * scale;
  const h = slot.h * scale;

  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, slot.swatch[0]);
  grad.addColorStop(1, slot.swatch[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);

  // Subtle wood border matching vanilla painting framing
  const b = Math.max(1, Math.round(scale));
  ctx.strokeStyle = '#3B2818';
  ctx.lineWidth = b;
  ctx.strokeRect(x + b * 0.5, y + b * 0.5, w - b, h - b);
}

/**
 * Generates the complete Minecraft Bedrock `textures/painting/kz.png` canvas
 * with all 26 classic slots neatly placed at exact verified coordinates.
 */
export async function renderPaintingAtlasCanvas(
  assignments: Record<string, PaintingAssignment>,
  resolution: PaintingResolution,
  drawGridPlaceholders = true
): Promise<HTMLCanvasElement> {
  const size = PAINTING_BASE_ATLAS_SIZE * resolution;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.clearRect(0, 0, size, size);

  if (drawGridPlaceholders) {
    // Soft background canvas so unassigned areas stay tidy if inspected
    ctx.fillStyle = '#181412';
    ctx.fillRect(0, 0, size, size);
  }

  const loadedCache = new Map<string, HTMLImageElement>();

  for (const slot of PAINTING_SLOTS) {
    const a = assignments[slot.id];
    if (a && a.imageUrl) {
      let img = loadedCache.get(a.imageUrl);
      if (!img) {
        try {
          img = await loadHtmlImage(a.imageUrl);
          loadedCache.set(a.imageUrl, img);
        } catch {
          img = undefined;
        }
      }
      if (img) {
        drawPaintingIntoRect(
          ctx,
          img,
          slot.x * resolution,
          slot.y * resolution,
          slot.w * resolution,
          slot.h * resolution,
          a,
          resolution
        );
        continue;
      }
    }

    if (drawGridPlaceholders) {
      drawVanillaPlaceholder(ctx, slot, resolution);
    }
  }

  return canvas;
}

export function canvasToPngBytes(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('Could not encode PNG canvas'));
        return;
      }
      blob
        .arrayBuffer()
        .then((buf) => resolve(new Uint8Array(buf)))
        .catch(reject);
    }, 'image/png');
  });
}

/** Generates a crisp 256×256 pack_icon.png showing the featured custom painting. */
export async function renderPackIconBytes(
  featuredUrl: string | undefined,
  fallbackLabel = 'BS'
): Promise<Uint8Array> {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new Uint8Array();

  ctx.fillStyle = '#12181E';
  ctx.fillRect(0, 0, size, size);

  if (featuredUrl) {
    try {
      const img = await loadHtmlImage(featuredUrl);
      const fit = computeFitRect(img.naturalWidth || img.width, img.naturalHeight || img.height, 224, 224, 'cover');
      ctx.fillStyle = '#5B3A21';
      ctx.fillRect(8, 8, 240, 240);
      ctx.drawImage(img, fit.sx, fit.sy, fit.sw, fit.sh, 16 + fit.dx, 16 + fit.dy, fit.dw, fit.dh);
      return canvasToPngBytes(canvas);
    } catch {
      // Fallback below
    }
  }

  ctx.fillStyle = '#E59A38';
  ctx.fillRect(16, 16, 224, 224);
  ctx.fillStyle = '#141008';
  ctx.font = 'bold 88px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(fallbackLabel.slice(0, 2).toUpperCase(), 128, 132);
  return canvasToPngBytes(canvas);
}

/** Generates a 16×16 backing/side-edge texture for a standalone wall-mounted painting block. */
export async function renderFrameTextureBytes(frame: PaintingFrameMode): Promise<Uint8Array> {
  const size = 16;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new Uint8Array();

  if (frame === 'none') {
    ctx.fillStyle = '#3B2818';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#4B3420';
    for (let y = 0; y < size; y += 4) ctx.fillRect(0, y, size, 1);
  } else {
    const colors = FRAME_COLORS[frame];
    ctx.fillStyle = colors.outer;
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = colors.bevel;
    ctx.fillRect(0, 0, size, 2);
    ctx.fillRect(0, 0, 2, size);
    ctx.fillStyle = colors.inner;
    ctx.fillRect(0, size - 2, size, 2);
    ctx.fillRect(size - 2, 0, 2, size);
    // Subtle grain pixels
    for (let y = 3; y < size - 3; y += 3) {
      ctx.fillStyle = y % 2 === 0 ? colors.inner : colors.bevel;
      ctx.globalAlpha = 0.25;
      ctx.fillRect(2, y, size - 4, 1);
    }
    ctx.globalAlpha = 1;
  }

  return canvasToPngBytes(canvas);
}

/**
 * Renders a standalone custom painting at full (blocksW * tilePx) × (blocksH * tilePx)
 * with outer frame border baked once, then slices into seamless per-block PNG tiles.
 */
export async function renderCustomPaintingTiles(
  entry: {
    id: string;
    blocksW: number;
    blocksH: number;
    imageUrl: string;
    imageLabel: string;
    fit: PaintingAssignment['fit'];
    style: PaintingAssignment['style'];
    frame: PaintingFrameMode;
    matteColor: string;
  },
  resolution: PaintingResolution
): Promise<{ entryId: string; col: number; row: number; pngBytes: Uint8Array }[]> {
  const tilePx = 16 * resolution;
  const fullW = entry.blocksW * tilePx;
  const fullH = entry.blocksH * tilePx;

  const fullCanvas = document.createElement('canvas');
  fullCanvas.width = fullW;
  fullCanvas.height = fullH;
  const fctx = fullCanvas.getContext('2d');
  if (!fctx) return [];

  const img = await loadHtmlImage(entry.imageUrl);
  drawPaintingIntoRect(
    fctx,
    img,
    0,
    0,
    fullW,
    fullH,
    {
      slotId: entry.id,
      imageUrl: entry.imageUrl,
      imageLabel: entry.imageLabel,
      fit: entry.fit,
      style: entry.style,
      frame: entry.frame,
      matteColor: entry.matteColor,
    },
    resolution
  );

  const tiles: { entryId: string; col: number; row: number; pngBytes: Uint8Array }[] = [];
  const sliceCanvas = document.createElement('canvas');
  sliceCanvas.width = tilePx;
  sliceCanvas.height = tilePx;
  const sctx = sliceCanvas.getContext('2d');
  if (!sctx) return [];

  for (let row = 0; row < entry.blocksH; row++) {
    for (let col = 0; col < entry.blocksW; col++) {
      sctx.clearRect(0, 0, tilePx, tilePx);
      sctx.drawImage(
        fullCanvas,
        col * tilePx,
        row * tilePx,
        tilePx,
        tilePx,
        0,
        0,
        tilePx,
        tilePx
      );
      const pngBytes = await canvasToPngBytes(sliceCanvas);
      tiles.push({ entryId: entry.id, col, row, pngBytes });
    }
  }

  return tiles;
}

function drawBackingStrip(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  frame: PaintingFrameMode
) {
  if (frame === 'none') {
    ctx.fillStyle = '#3B2818';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#4B3420';
    for (let row = y; row < y + h; row += Math.max(2, Math.round(h / 4))) {
      ctx.fillRect(x, row, w, Math.max(1, Math.round(h / 16)));
    }
    return;
  }

  const colors = FRAME_COLORS[frame];
  ctx.fillStyle = colors.outer;
  ctx.fillRect(x, y, w, h);

  const edge = Math.max(2, Math.round(h * 0.12));
  ctx.fillStyle = colors.bevel;
  ctx.fillRect(x, y, w, edge);
  ctx.fillStyle = colors.inner;
  ctx.fillRect(x, y + h - edge, w, edge);

  ctx.save();
  ctx.globalAlpha = 0.22;
  const stripe = Math.max(2, Math.round(h / 5));
  for (let row = y + edge; row < y + h - edge; row += stripe) {
    ctx.fillStyle = row % 2 === 0 ? colors.inner : colors.bevel;
    ctx.fillRect(x, row, w, Math.max(1, Math.round(edge * 0.5)));
  }
  ctx.restore();
}

/**
 * Renders ONE seamless full-resolution entity texture PNG for a standalone painting:
 * - Top (blocksW*tilePx) × (blocksH*tilePx): full framed painting artwork with zero tile seams
 * - Bottom strip (blocksW*tilePx) × tilePx: matching frame/backing surface for back & thin edges
 */
export async function renderStandalonePaintingTextureBytes(
  entry: {
    id: string;
    blocksW: number;
    blocksH: number;
    imageUrl: string;
    imageLabel: string;
    fit: PaintingAssignment['fit'];
    style: PaintingAssignment['style'];
    frame: PaintingFrameMode;
    matteColor: string;
  },
  resolution: PaintingResolution
): Promise<Uint8Array> {
  const tilePx = 16 * resolution;
  const artW = entry.blocksW * tilePx;
  const artH = entry.blocksH * tilePx;
  const totalH = artH + tilePx;

  const canvas = document.createElement('canvas');
  canvas.width = artW;
  canvas.height = totalH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new Uint8Array();

  const img = await loadHtmlImage(entry.imageUrl);
  drawPaintingIntoRect(
    ctx,
    img,
    0,
    0,
    artW,
    artH,
    {
      slotId: entry.id,
      imageUrl: entry.imageUrl,
      imageLabel: entry.imageLabel,
      fit: entry.fit,
      style: entry.style,
      frame: entry.frame,
      matteColor: entry.matteColor,
    },
    resolution
  );

  // Fill bottom backing strip so the thin sides & back match the selected frame cleanly
  drawBackingStrip(ctx, 0, artH, artW, tilePx, entry.frame);

  return canvasToPngBytes(canvas);
}

/**
 * Renders a crisp 64×64 square transparent-background item icon thumbnail so each
 * custom painting shows its own framed artwork inside the player's hotbar & inventory.
 */
export async function renderPaintingItemIconBytes(entry: {
  id: string;
  blocksW: number;
  blocksH: number;
  imageUrl: string;
  imageLabel: string;
  fit: PaintingAssignment['fit'];
  style: PaintingAssignment['style'];
  frame: PaintingFrameMode;
  matteColor: string;
}): Promise<Uint8Array> {
  const size = 64;
  const pad = 4;
  const maxBox = size - pad * 2;
  const aspect = Math.max(0.25, Math.min(4, entry.blocksW / Math.max(1, entry.blocksH)));

  let iconW = maxBox;
  let iconH = maxBox;
  if (aspect > 1) {
    iconH = Math.max(24, Math.round(maxBox / aspect));
  } else if (aspect < 1) {
    iconW = Math.max(24, Math.round(maxBox * aspect));
  }

  const dx = Math.round((size - iconW) / 2);
  const dy = Math.round((size - iconH) / 2);

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new Uint8Array();

  ctx.clearRect(0, 0, size, size);

  // Subtle drop shadow behind the framed item icon
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.fillRect(dx + 2, dy + 3, iconW, iconH);

  const img = await loadHtmlImage(entry.imageUrl);
  drawPaintingIntoRect(
    ctx,
    img,
    dx,
    dy,
    iconW,
    iconH,
    {
      slotId: entry.id,
      imageUrl: entry.imageUrl,
      imageLabel: entry.imageLabel,
      fit: entry.fit,
      style: entry.style,
      frame: entry.frame === 'none' ? 'wood' : entry.frame,
      matteColor: entry.matteColor,
    },
    2
  );

  return canvasToPngBytes(canvas);
}
