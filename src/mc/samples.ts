import type { RawImageBuffer } from './voxelizer';

export interface SampleTemplate {
  id: string;
  name: string;
  subtitle: string;
  defaultMode: 'wall' | 'floor' | 'relief' | 'terrain';
  defaultWidth: number;
  defaultDepth: number;
  render: () => RawImageBuffer;
}

function createBuffer(w: number, h: number): RawImageBuffer {
  return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) };
}

function setPx(
  buf: RawImageBuffer,
  x: number,
  y: number,
  r: number,
  g: number,
  b: number,
  a = 255
): void {
  if (x < 0 || x >= buf.width || y < 0 || y >= buf.height) return;
  const i = (y * buf.width + x) * 4;
  buf.data[i] = r;
  buf.data[i + 1] = g;
  buf.data[i + 2] = b;
  buf.data[i + 3] = a;
}

function fillRect(
  buf: RawImageBuffer,
  x0: number,
  y0: number,
  w: number,
  h: number,
  r: number,
  g: number,
  b: number,
  a = 255
): void {
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) {
      setPx(buf, x, y, r, g, b, a);
    }
  }
}

/** Crisp 32x32 Royal Castle Crest with sky gradient, stone towers, emerald banner, and gold crown. */
function renderCastleCrest(): RawImageBuffer {
  const w = 32;
  const h = 32;
  const buf = createBuffer(w, h);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      // Shield silhouette cutout for clean architectural profile
      const dx = Math.abs(x - 15.5) / 15.5;
      const dy = y / 31;
      const inShield =
        dy < 0.58
          ? dx <= 0.94
          : dx <= Math.max(0, 0.94 * (1 - Math.pow((dy - 0.58) / 0.42, 1.35)));
      if (!inShield) continue;

      // Sky gradient inside shield
      const t = y / h;
      const sr = Math.round(52 + t * 110);
      const sg = Math.round(135 + t * 65);
      const sb = Math.round(198 + t * 25);
      setPx(buf, x, y, sr, sg, sb, 255);

      // Gold border rim
      const nearEdge =
        dy < 0.58
          ? dx >= 0.82
          : dx >= Math.max(0, 0.82 * (1 - Math.pow((dy - 0.58) / 0.42, 1.35)));
      if (nearEdge || y <= 1) {
        setPx(buf, x, y, 240, 195, 58, 255);
      }
    }
  }

  // Rolling emerald meadow base
  for (let y = 22; y < 31; y++) {
    for (let x = 2; x < 30; x++) {
      const idx = (y * w + x) * 4;
      if (buf.data[idx + 3] === 0) continue;
      if (buf.data[idx] === 240 && buf.data[idx + 1] === 195) continue;
      setPx(buf, x, y, 78 + ((x + y) % 2) * 14, 148, 52, 255);
    }
  }

  // Main castle keep
  fillRect(buf, 10, 10, 12, 14, 165, 166, 170);
  fillRect(buf, 10, 10, 2, 14, 195, 196, 200);
  fillRect(buf, 20, 10, 2, 14, 118, 118, 122);
  // Battlements on keep
  fillRect(buf, 10, 8, 2, 2, 195, 196, 200);
  fillRect(buf, 14, 8, 4, 2, 172, 172, 176);
  fillRect(buf, 20, 8, 2, 2, 128, 128, 132);

  // Side turrets
  fillRect(buf, 6, 14, 4, 10, 145, 146, 150);
  fillRect(buf, 22, 14, 4, 10, 130, 131, 135);
  // Turret roofs (rich terracotta red)
  fillRect(buf, 6, 12, 4, 2, 168, 48, 44);
  fillRect(buf, 7, 10, 2, 2, 198, 62, 52);
  fillRect(buf, 22, 12, 4, 2, 168, 48, 44);
  fillRect(buf, 23, 10, 2, 2, 198, 62, 52);

  // Arch gate
  fillRect(buf, 14, 19, 4, 5, 58, 38, 24);
  fillRect(buf, 15, 18, 2, 1, 58, 38, 24);

  // Glowing golden windows
  fillRect(buf, 13, 13, 2, 2, 248, 212, 72);
  fillRect(buf, 17, 13, 2, 2, 248, 212, 72);
  fillRect(buf, 7, 17, 2, 2, 248, 212, 72);
  fillRect(buf, 23, 17, 2, 2, 248, 212, 72);

  // Small crown crest in sky
  fillRect(buf, 15, 4, 2, 3, 246, 208, 61);
  fillRect(buf, 13, 5, 1, 2, 246, 208, 61);
  fillRect(buf, 18, 5, 1, 2, 246, 208, 61);

  return buf;
}

/** Crisp 32x32 sunlit Alpine Mountain & Pine Lake scene — ideal for Wall and 3D Relief/Terrain! */
function renderAlpinePeak(): RawImageBuffer {
  const w = 32;
  const h = 32;
  const buf = createBuffer(w, h);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      // Daylight sky gradient
      const t = y / 22;
      const sr = Math.round(70 + Math.min(1, t) * 145);
      const sg = Math.round(145 + Math.min(1, t) * 78);
      const sb = Math.round(218 + Math.min(1, t) * 28);
      setPx(buf, x, y, sr, sg, sb, 255);

      // Warm sun disc
      const sunDx = x - 24;
      const sunDy = y - 7;
      if (sunDx * sunDx + sunDy * sunDy <= 7.5) {
        setPx(buf, x, y, 252, 224, 96, 255);
      }

      // Main alpine peak height
      const peak1 = 6 + Math.abs(x - 13) * 1.15;
      const peak2 = 11 + Math.abs(x - 24) * 1.05;
      const ridge = Math.min(peak1, peak2);

      if (y >= ridge && y < 23) {
        const isMain = peak1 <= peak2;
        const snowLine = isMain ? 12.5 : 14.5;
        if (y < snowLine + Math.sin(x * 1.2) * 0.8) {
          // Snow-capped summit (brighter on sunlit right slope)
          const lit = (isMain ? x > 13 : x > 24) ? 248 : 210;
          setPx(buf, x, y, lit, lit + 2, 254, 255);
        } else {
          // Slate / stone slopes
          const lit = (isMain ? x > 13 : x > 24) ? 132 : 84;
          setPx(buf, x, y, lit, lit + 4, lit + 10, 255);
        }
      }

      // Forest foothills
      if (y >= 20 && y < 24) {
        const treeLine = 20 + ((x * 7) % 3 === 0 ? 0 : 1);
        if (y >= treeLine) {
          const green = (x + y) % 2 === 0 ? 74 : 52;
          setPx(buf, x, y, green - 12, green + 44, 34, 255);
        }
      }

      // Reflective turquoise lake foreground
      if (y >= 24) {
        const shimmer = (x + y * 2) % 7 === 0 ? 28 : 0;
        setPx(buf, x, y, 36 + shimmer, 128 + shimmer, 184 + shimmer, 255);
      }
    }
  }

  return buf;
}

/** Iconic 16x16 blocky Emerald Guardian mosaic (classic Minecraft voxel palette). */
function renderEmeraldGuardian(): RawImageBuffer {
  const w = 16;
  const h = 16;
  const buf = createBuffer(w, h);

  const greens: [number, number, number][] = [
    [92, 168, 56],
    [112, 188, 68],
    [72, 142, 42],
    [134, 206, 92],
    [60, 122, 34],
  ];

  // Deterministic mossy pixel pattern
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const hash = (x * 37 + y * 17 + x * y * 13) % greens.length;
      const [r, g, b] = greens[hash];
      setPx(buf, x, y, r, g, b, 255);
    }
  }

  // Face features
  fillRect(buf, 3, 4, 3, 3, 18, 22, 18); // Left eye
  fillRect(buf, 10, 4, 3, 3, 18, 22, 18); // Right eye
  fillRect(buf, 6, 7, 4, 3, 18, 22, 18); // Nose
  fillRect(buf, 4, 9, 8, 3, 18, 22, 18); // Mouth
  fillRect(buf, 4, 12, 2, 2, 18, 22, 18); // Left fang
  fillRect(buf, 10, 12, 2, 2, 18, 22, 18); // Right fang

  return buf;
}

export const SAMPLE_TEMPLATES: SampleTemplate[] = [
  {
    id: 'castle_crest',
    name: 'Castle Crest',
    subtitle: '32×32 heraldic shield',
    defaultMode: 'wall',
    defaultWidth: 32,
    defaultDepth: 2,
    render: renderCastleCrest,
  },
  {
    id: 'alpine_peak',
    name: 'Alpine Peak',
    subtitle: '32×32 mountain vista',
    defaultMode: 'relief',
    defaultWidth: 32,
    defaultDepth: 10,
    render: renderAlpinePeak,
  },
  {
    id: 'emerald_face',
    name: 'Moss Guardian',
    subtitle: '16×16 voxel emblem',
    defaultMode: 'wall',
    defaultWidth: 16,
    defaultDepth: 2,
    render: renderEmeraldGuardian,
  },
];

/** Encode a RawImageBuffer into a PNG data URL (browser only). */
export function bufferToDataUrl(buf: RawImageBuffer, scale = 8): string {
  const canvas = document.createElement('canvas');
  canvas.width = buf.width;
  canvas.height = buf.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  const imgData = new ImageData(new Uint8ClampedArray(buf.data), buf.width, buf.height);
  ctx.putImageData(imgData, 0, 0);

  if (scale <= 1) {
    return canvas.toDataURL('image/png');
  }
  const scaled = document.createElement('canvas');
  scaled.width = buf.width * scale;
  scaled.height = buf.height * scale;
  const sCtx = scaled.getContext('2d');
  if (!sCtx) return canvas.toDataURL('image/png');
  sCtx.imageSmoothingEnabled = false;
  sCtx.drawImage(canvas, 0, 0, scaled.width, scaled.height);
  return scaled.toDataURL('image/png');
}

/** Generate a crisp 128x128 PNG byte array for `pack_icon.png` inside the `.mcpack`. */
export async function bufferToPackIconBytes(buf: RawImageBuffer): Promise<Uint8Array> {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return new Uint8Array();

  // Subtle sunlit drafting background in case image has transparency
  ctx.fillStyle = '#E8EDE9';
  ctx.fillRect(0, 0, size, size);

  const tmp = document.createElement('canvas');
  tmp.width = buf.width;
  tmp.height = buf.height;
  const tCtx = tmp.getContext('2d');
  if (!tCtx) return new Uint8Array();
  tCtx.putImageData(
    new ImageData(new Uint8ClampedArray(buf.data), buf.width, buf.height),
    0,
    0
  );

  // Fit inside square preserving aspect ratio
  const scale = Math.min(size / buf.width, size / buf.height);
  const dw = buf.width * scale;
  const dh = buf.height * scale;
  const dx = (size - dw) * 0.5;
  const dy = (size - dh) * 0.5;
  ctx.imageSmoothingEnabled = buf.width > 64;
  ctx.drawImage(tmp, dx, dy, dw, dh);

  return new Promise<Uint8Array>((resolve) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        resolve(new Uint8Array());
        return;
      }
      blob.arrayBuffer().then((ab) => resolve(new Uint8Array(ab)));
    }, 'image/png');
  });
}

/** Load a user-selected image File into a RawImageBuffer (clamped to max 640px source dimension for crisp 320-block oversampling). */
export async function loadImageFile(file: File): Promise<{
  buffer: RawImageBuffer;
  dataUrl: string;
  originalWidth: number;
  originalHeight: number;
}> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Unsupported or corrupted image format.'));
    el.src = dataUrl;
  });

  const maxDim = 960;
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not initialize canvas context.');
  ctx.drawImage(img, 0, 0, w, h);
  const imgData = ctx.getImageData(0, 0, w, h);

  return {
    buffer: { width: w, height: h, data: imgData.data },
    dataUrl,
    originalWidth: img.width,
    originalHeight: img.height,
  };
}
