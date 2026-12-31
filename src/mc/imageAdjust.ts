import type { RawImageBuffer } from './voxelizer';

export interface ImageAdjustments {
  /** Exposure / brightness adjustment in [-100, 100] */
  brightness: number;
  /** Contrast adjustment in [-100, 100] */
  contrast: number;
  /** Color saturation adjustment in [-100, 100] */
  saturation: number;
  /** Edge micro-detail sharpening (unsharp mask) in [0, 100] */
  sharpen: number;
  /** Flood-fill background removal starting from image edges */
  removeBg: boolean;
  /** Color distance tolerance in [5, 100] for background removal */
  bgTolerance: number;
}

export const DEFAULT_IMAGE_ADJUSTMENTS: ImageAdjustments = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  sharpen: 0,
  removeBg: false,
  bgTolerance: 28,
};

export function hasActiveAdjustments(adj: ImageAdjustments): boolean {
  return (
    adj.brightness !== 0 ||
    adj.contrast !== 0 ||
    adj.saturation !== 0 ||
    adj.sharpen > 0 ||
    adj.removeBg
  );
}

function clampByte(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

/**
 * Fast 3x3 unsharp mask pass on opaque RGBA pixels.
 * Restores crisp edges on faces, armor lines, shields, logos, and glows
 * before area-averaged downsampling to Minecraft blocks.
 */
export function applySharpen(
  src: RawImageBuffer,
  strengthPercent: number
): RawImageBuffer {
  const { width, height, data } = src;
  const amount = Math.max(0, Math.min(1, strengthPercent / 100)) * 1.15;
  if (amount <= 0 || width < 3 || height < 3) return src;

  const out = new Uint8ClampedArray(data);
  const rowStride = width * 4;

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = y * rowStride + x * 4;
      if (data[idx + 3] === 0) continue;

      const idxL = idx - 4;
      const idxR = idx + 4;
      const idxU = idx - rowStride;
      const idxD = idx + rowStride;

      for (let c = 0; c < 3; c++) {
        const center = data[idx + c];
        const blur = (data[idxL + c] + data[idxR + c] + data[idxU + c] + data[idxD + c]) * 0.25;
        out[idx + c] = clampByte(center + (center - blur) * amount);
      }
    }
  }

  return { width, height, data: out };
}

/**
 * Flood-fill from the four corners and border pixels matching the dominant border color,
 * setting their alpha channel to 0 so statues & logos stand cleanly with no square backdrop.
 */
export function removeBorderBackground(
  buf: RawImageBuffer,
  tolerance: number
): RawImageBuffer {
  const { width, height, data } = buf;
  const out = new Uint8ClampedArray(data);
  if (width < 2 || height < 2) return { width, height, data: out };

  // Sample average color of the four corner pixels that aren't already transparent
  const corners = [
    0,
    (width - 1) * 4,
    (height - 1) * width * 4,
    ((height - 1) * width + (width - 1)) * 4,
  ];
  let refR = 0;
  let refG = 0;
  let refB = 0;
  let count = 0;
  for (const idx of corners) {
    if (out[idx + 3] > 20) {
      refR += out[idx];
      refG += out[idx + 1];
      refB += out[idx + 2];
      count++;
    }
  }
  if (count === 0) return { width, height, data: out };
  refR /= count;
  refG /= count;
  refB /= count;

  const tolSq = tolerance * tolerance * 3;
  const visited = new Uint8Array(width * height);
  const queue = new Int32Array(width * height);
  let head = 0;
  let tail = 0;

  const matches = (pixelIdx: number): boolean => {
    const o = pixelIdx * 4;
    if (out[o + 3] === 0) return true;
    const dr = out[o] - refR;
    const dg = out[o + 1] - refG;
    const db = out[o + 2] - refB;
    return dr * dr + dg * dg + db * db <= tolSq;
  };

  const enqueue = (x: number, y: number) => {
    const idx = y * width + x;
    if (visited[idx]) return;
    if (!matches(idx)) return;
    visited[idx] = 1;
    queue[tail++] = idx;
  };

  // Seed along all 4 borders
  for (let x = 0; x < width; x++) {
    enqueue(x, 0);
    enqueue(x, height - 1);
  }
  for (let y = 1; y < height - 1; y++) {
    enqueue(0, y);
    enqueue(width - 1, y);
  }

  while (head < tail) {
    const idx = queue[head++];
    out[idx * 4 + 3] = 0;
    const x = idx % width;
    const y = (idx - x) / width;

    if (x > 0) enqueue(x - 1, y);
    if (x + 1 < width) enqueue(x + 1, y);
    if (y > 0) enqueue(x, y - 1);
    if (y + 1 < height) enqueue(x, y + 1);
  }

  return { width, height, data: out };
}

/**
 * Apply brightness, contrast, saturation, edge sharpening, and optional edge background removal
 * cleanly to an RGBA image buffer before voxel quantization.
 */
export function applyImageAdjustments(
  src: RawImageBuffer,
  adj: ImageAdjustments
): RawImageBuffer {
  if (!hasActiveAdjustments(adj)) return src;

  let base = adj.removeBg
    ? removeBorderBackground(src, adj.bgTolerance)
    : { width: src.width, height: src.height, data: new Uint8ClampedArray(src.data) };

  if (adj.brightness !== 0 || adj.contrast !== 0 || adj.saturation !== 0) {
    const out = base.data;
    const brightOffset = (adj.brightness / 100) * 120;
    // Standard Photoshop-style contrast factor
    const cVal = (adj.contrast / 100) * 180;
    const contrastFactor = (259 * (cVal + 255)) / (255 * (259 - cVal));
    const satFactor = 1 + adj.saturation / 100;

    for (let i = 0; i < out.length; i += 4) {
      if (out[i + 3] === 0) continue;

      let r = out[i];
      let g = out[i + 1];
      let b = out[i + 2];

      // Brightness & contrast
      r = contrastFactor * (r + brightOffset - 128) + 128;
      g = contrastFactor * (g + brightOffset - 128) + 128;
      b = contrastFactor * (b + brightOffset - 128) + 128;

      // Saturation around perceptual luma
      if (satFactor !== 1) {
        const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
        r = luma + (r - luma) * satFactor;
        g = luma + (g - luma) * satFactor;
        b = luma + (b - luma) * satFactor;
      }

      out[i] = clampByte(r);
      out[i + 1] = clampByte(g);
      out[i + 2] = clampByte(b);
    }
  }

  if (adj.sharpen > 0) {
    base = applySharpen(base, adj.sharpen);
  }

  return base;
}
