import { canvasToPngBytes } from './paintingRenderer';
import {
  NEON_ATTACHMENTS,
  NEON_SCOPES,
  NEON_SOUND_NAMES,
  NEON_THEMES,
  NEON_WEAPONS,
  type GunCubeRole,
  type GunCubeSpec,
  type GunId,
  type NeonArsenalAssets,
  type NeonTheme,
  type NeonWeaponSpec,
} from './neonArsenal';
import { fetchAllNeonSoundBytes } from './neonAudio';

function hexToRgba(hex: string, alpha = 1): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) || 0;
  const g = parseInt(clean.slice(2, 4), 16) || 0;
  const b = parseInt(clean.slice(4, 6), 16) || 0;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function adjustHex(hex: string, delta: number): string {
  const clean = hex.replace('#', '');
  const r = Math.max(0, Math.min(255, (parseInt(clean.slice(0, 2), 16) || 0) + delta));
  const g = Math.max(0, Math.min(255, (parseInt(clean.slice(2, 4), 16) || 0) + delta));
  const b = Math.max(0, Math.min(255, (parseInt(clean.slice(4, 6), 16) || 0) + delta));
  return `rgb(${r}, ${g}, ${b})`;
}

/**
 * Generates the crisp 128×64 (4×2 grid of 32×32 tiles) sci-fi material atlas used by BOTH
 * the exported Bedrock 3D attachable models AND the live Three.js 3D showcase:
 *  - Row 0: chassis [0,0], dark [32,0], neon [64,0], accent [96,0]
 *  - Row 1: metal [0,32], vent [32,32], glass [64,32], grip [96,32]
 */
export function renderWeaponSwatchTexture(theme: NeonTheme): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  // 1) Chassis [0, 0] — brushed titanium armor plate with seam lines, rivets & edge bevel
  const cGrad = ctx.createLinearGradient(0, 0, 0, 32);
  cGrad.addColorStop(0, adjustHex(theme.chassisHex, 26));
  cGrad.addColorStop(0.5, theme.chassisHex);
  cGrad.addColorStop(1, adjustHex(theme.chassisHex, -18));
  ctx.fillStyle = cGrad;
  ctx.fillRect(0, 0, 32, 32);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fillRect(0, 0, 32, 2);
  ctx.fillRect(0, 0, 2, 32);
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.fillRect(0, 30, 32, 2);
  ctx.fillRect(30, 0, 2, 32);
  // Subtle panel seam + corner rivets
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.fillRect(3, 15, 26, 2);
  ctx.fillStyle = 'rgba(255,255,255,0.09)';
  ctx.fillRect(3, 17, 26, 1);
  ctx.fillStyle = hexToRgba(theme.primaryHex, 0.25);
  ctx.fillRect(4, 15, 6, 1);
  const rivets = [
    [4, 4],
    [26, 4],
    [4, 26],
    [26, 26],
  ];
  for (const [rx, ry] of rivets) {
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(rx, ry, 2, 2);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(rx, ry, 1, 1);
  }

  // 2) Dark [32, 0] — carbon-fiber weave armor polymer
  ctx.fillStyle = theme.chassisDarkHex;
  ctx.fillRect(32, 0, 32, 32);
  for (let y = 0; y < 32; y += 4) {
    for (let x = 0; x < 32; x += 4) {
      const alt = ((x + y) / 4) % 2 === 0;
      ctx.fillStyle = alt ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.28)';
      ctx.fillRect(32 + x, y, 2, 2);
      ctx.fillStyle = alt ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.18)';
      ctx.fillRect(32 + x + 2, y + 2, 2, 2);
    }
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.1)';
  ctx.lineWidth = 2;
  ctx.strokeRect(33, 1, 30, 30);

  // 3) Primary Neon Core [64, 0] — blinding plasma core with electric gradient
  const nGrad = ctx.createLinearGradient(64, 0, 64, 32);
  nGrad.addColorStop(0, theme.primaryHex);
  nGrad.addColorStop(0.24, '#FFFFFF');
  nGrad.addColorStop(0.5, theme.primaryHex);
  nGrad.addColorStop(0.76, '#FFFFFF');
  nGrad.addColorStop(1, theme.primaryHex);
  ctx.fillStyle = nGrad;
  ctx.fillRect(64, 0, 32, 32);
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.fillRect(64, 13, 32, 6);

  // 4) Secondary Accent [96, 0] — glowing diagonal energy strip
  const aGrad = ctx.createLinearGradient(96, 0, 128, 32);
  aGrad.addColorStop(0, theme.secondaryHex);
  aGrad.addColorStop(0.5, '#FFFFFF');
  aGrad.addColorStop(1, theme.secondaryHex);
  ctx.fillStyle = aGrad;
  ctx.fillRect(96, 0, 32, 32);
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fillRect(96, 4, 32, 3);
  ctx.fillRect(96, 25, 32, 3);

  // 5) Machined Metal [0, 32] — bright brushed steel trim with subtle edge sheen
  const mGrad = ctx.createLinearGradient(0, 32, 0, 64);
  mGrad.addColorStop(0, '#8A9AB0');
  mGrad.addColorStop(0.35, '#596779');
  mGrad.addColorStop(0.75, '#3E4958');
  mGrad.addColorStop(1, '#2D3541');
  ctx.fillStyle = mGrad;
  ctx.fillRect(0, 32, 32, 32);
  for (let x = 2; x < 30; x += 3) {
    ctx.fillStyle = x % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(x, 32, 1, 32);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.24)';
  ctx.fillRect(0, 32, 32, 2);
  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.fillRect(0, 62, 32, 2);

  // 6) Cooling Vents [32, 32] — dark louver slats with neon internal bounce glow
  ctx.fillStyle = '#090D14';
  ctx.fillRect(32, 32, 32, 32);
  for (let y = 34; y < 62; y += 5) {
    ctx.fillStyle = hexToRgba(theme.primaryHex, 0.72);
    ctx.fillRect(35, y + 2, 26, 2);
    ctx.fillStyle = adjustHex(theme.chassisHex, 14);
    ctx.fillRect(34, y, 28, 2);
  }
  ctx.strokeStyle = adjustHex(theme.chassisDarkHex, -4);
  ctx.lineWidth = 2;
  ctx.strokeRect(33, 33, 30, 30);

  // 7) Holographic Optic Glass [64, 32] — translucent icy-cyan lens with specular streak
  const gGrad = ctx.createLinearGradient(64, 32, 96, 64);
  gGrad.addColorStop(0, hexToRgba(theme.primaryHex, 0.92));
  gGrad.addColorStop(0.5, '#0F2537');
  gGrad.addColorStop(1, hexToRgba(theme.secondaryHex, 0.85));
  ctx.fillStyle = gGrad;
  ctx.fillRect(64, 32, 32, 32);
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 2;
  ctx.strokeRect(65, 33, 30, 30);
  // Crisp diagonal glass glare
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.moveTo(68, 56);
  ctx.lineTo(86, 36);
  ctx.lineTo(91, 36);
  ctx.lineTo(73, 56);
  ctx.closePath();
  ctx.fill();

  // 8) Knurled Grip Rubber [96, 32] — tactical diamond pattern
  ctx.fillStyle = '#12161E';
  ctx.fillRect(96, 32, 32, 32);
  for (let y = 32; y < 64; y += 4) {
    for (let x = 96; x < 128; x += 4) {
      ctx.fillStyle = 'rgba(255,255,255,0.1)';
      ctx.fillRect(x + 1, y, 2, 2);
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(x + 2, y + 2, 2, 2);
    }
  }
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fillRect(96, 32, 2, 32);
  ctx.fillRect(126, 32, 2, 32);

  return canvas;
}

const ROLE_ORDER: Record<GunCubeRole, number> = {
  grip: 1,
  dark: 2,
  chassis: 3,
  metal: 4,
  vent: 5,
  glass: 6,
  neon: 7,
  accent: 8,
};

function drawDeltaBadge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  theme: NeonTheme,
  glow: boolean
) {
  ctx.save();
  ctx.lineJoin = 'round';
  const topY = cy - radius * 0.72;
  const botY = cy + radius * 0.88;
  const halfW = radius * 0.92;

  if (glow) {
    ctx.shadowColor = theme.secondaryHex;
    ctx.shadowBlur = Math.max(2, radius * 0.85);
  }
  ctx.strokeStyle = theme.secondaryHex;
  ctx.lineWidth = Math.max(1.2, radius * 0.34);
  ctx.beginPath();
  ctx.moveTo(cx - halfW, topY);
  ctx.lineTo(cx + halfW, topY);
  ctx.lineTo(cx, botY);
  ctx.closePath();
  ctx.stroke();

  if (glow) {
    ctx.shadowColor = theme.primaryHex;
    ctx.shadowBlur = Math.max(1.5, radius * 0.55);
  }
  ctx.strokeStyle = theme.primaryHex;
  ctx.lineWidth = Math.max(0.8, radius * 0.2);
  ctx.beginPath();
  ctx.moveTo(cx - halfW * 0.68, topY + radius * 0.2);
  ctx.lineTo(cx + halfW * 0.68, topY + radius * 0.2);
  ctx.lineTo(cx, botY - radius * 0.3);
  ctx.closePath();
  ctx.stroke();

  ctx.shadowBlur = 0;
  ctx.fillStyle = '#E8FCFF';
  ctx.beginPath();
  ctx.moveTo(cx - halfW * 0.28, cy - radius * 0.22);
  ctx.lineTo(cx + halfW * 0.28, cy - radius * 0.22);
  ctx.lineTo(cx, cy + radius * 0.3);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/**
 * Draws a crisp, heavily shaded side-profile silhouette of a weapon onto any canvas context
 * (shared across 64×64 item icons, 256×256 pack icon, and 2D Blueprint preview).
 * Supports rotated grips/stocks/foregrips, bevel highlights, vent louvers, and neon bloom!
 */
export function drawWeaponSilhouette(
  ctx: CanvasRenderingContext2D,
  weapon: NeonWeaponSpec,
  theme: NeonTheme,
  width: number,
  height: number,
  options?: { glow?: boolean; paddingRatio?: number; angleDeg?: number; cubesOverride?: GunCubeSpec[] }
) {
  const glow = options?.glow ?? true;
  const padRatio = options?.paddingRatio ?? 0.12;
  const angleDeg = options?.angleDeg ?? 0;
  const cubes = options?.cubesOverride ?? weapon.cubes;

  let minZ = Infinity;
  let maxZ = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const c of cubes) {
    minZ = Math.min(minZ, c.origin[2]);
    maxZ = Math.max(maxZ, c.origin[2] + c.size[2]);
    minY = Math.min(minY, c.origin[1]);
    maxY = Math.max(maxY, c.origin[1] + c.size[1]);
  }
  const spanZ = Math.max(1, maxZ - minZ + 2);
  const spanY = Math.max(1, maxY - minY + 2);

  const availW = width * (1 - padRatio * 2);
  const availH = height * (1 - padRatio * 2);
  const scale = Math.min(availW / spanZ, availH / spanY);
  const drawW = (maxZ - minZ) * scale;
  const drawH = (maxY - minY) * scale;
  const ox = (width - drawW) * 0.5;
  const oy = (height - drawH) * 0.5;

  // Sort layers so metal/armor sits crisp behind glowing neon coils and accents
  const sorted = [...cubes].sort((a, b) => ROLE_ORDER[a.role] - ROLE_ORDER[b.role]);

  ctx.save();
  if (angleDeg !== 0) {
    ctx.translate(width * 0.5, height * 0.5);
    ctx.rotate((angleDeg * Math.PI) / 180);
    ctx.translate(-width * 0.5, -height * 0.5);
  }

  for (const c of sorted) {
    const x = ox + (maxZ - (c.origin[2] + c.size[2])) * scale;
    const y = oy + (maxY - (c.origin[1] + c.size[1])) * scale;
    const w = Math.max(1.2, c.size[2] * scale);
    const h = Math.max(1.2, c.size[1] * scale);

    ctx.save();
    // Apply X-axis rotation matching Bedrock right-hand rule (muzzle -Z points RIGHT on canvas!)
    const rx = c.rotation?.[0] ?? 0;
    if (rx !== 0) {
      const pivZ = c.pivot ? c.pivot[2] : c.origin[2] + c.size[2] * 0.5;
      const pivY = c.pivot ? c.pivot[1] : c.origin[1] + c.size[1] * 0.5;
      const px = ox + (maxZ - pivZ) * scale;
      const py = oy + (maxY - pivY) * scale;
      ctx.translate(px, py);
      ctx.rotate((-rx * Math.PI) / 180);
      ctx.translate(-px, -py);
    }

    if (c.role === 'neon' || c.role === 'accent') {
      const col = c.role === 'neon' ? theme.primaryHex : theme.secondaryHex;
      if (glow) {
        ctx.shadowColor = col;
        ctx.shadowBlur = Math.max(4, width * 0.09);
      }
      ctx.fillStyle = col;
      ctx.fillRect(x, y, w, h);
      // Hot white filament core
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255,255,255,0.82)';
      const coreH = Math.max(1, h * 0.32);
      ctx.fillRect(x + 0.5, y + (h - coreH) * 0.5, Math.max(1, w - 1), coreH);
    } else if (c.role === 'glass') {
      const gGrad = ctx.createLinearGradient(x, y, x + w, y + h);
      gGrad.addColorStop(0, hexToRgba(theme.primaryHex, 0.9));
      gGrad.addColorStop(0.5, '#132A3E');
      gGrad.addColorStop(1, hexToRgba(theme.secondaryHex, 0.85));
      ctx.fillStyle = gGrad;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.fillRect(x, y, Math.max(1, w * 0.45), Math.max(1, h * 0.3));
    } else if (c.role === 'vent') {
      ctx.fillStyle = '#070A10';
      ctx.fillRect(x, y, w, h);
      const slats = Math.max(2, Math.floor(h / Math.max(2, width * 0.02)));
      for (let i = 0; i < slats; i++) {
        const sy = y + (i / slats) * h;
        ctx.fillStyle = hexToRgba(theme.primaryHex, 0.72);
        ctx.fillRect(x + 1, sy + Math.max(0.8, h / slats * 0.4), Math.max(1, w - 2), Math.max(0.8, h / slats * 0.35));
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = Math.max(0.7, width * 0.004);
      ctx.strokeRect(x, y, w, h);
    } else if (c.role === 'metal') {
      const mGrad = ctx.createLinearGradient(x, y, x, y + h);
      mGrad.addColorStop(0, '#96A7BC');
      mGrad.addColorStop(0.45, '#596779');
      mGrad.addColorStop(1, '#2B333E');
      ctx.fillStyle = mGrad;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = 'rgba(255,255,255,0.34)';
      ctx.fillRect(x, y, w, Math.max(0.8, h * 0.22));
      ctx.strokeStyle = 'rgba(0,0,0,0.45)';
      ctx.lineWidth = Math.max(0.6, width * 0.004);
      ctx.strokeRect(x, y, w, h);
    } else if (c.role === 'chassis') {
      const cGrad = ctx.createLinearGradient(x, y, x, y + h);
      cGrad.addColorStop(0, adjustHex(theme.chassisHex, 32));
      cGrad.addColorStop(0.55, theme.chassisHex);
      cGrad.addColorStop(1, adjustHex(theme.chassisHex, -18));
      ctx.fillStyle = cGrad;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(x, y, w, Math.max(0.8, h * 0.16));
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = Math.max(0.6, width * 0.004);
      ctx.strokeRect(x, y, w, h);
    } else if (c.role === 'grip') {
      ctx.fillStyle = '#141923';
      ctx.fillRect(x, y, w, h);
      const steps = Math.max(2, Math.floor(h / Math.max(2.5, width * 0.025)));
      ctx.fillStyle = 'rgba(255,255,255,0.11)';
      for (let i = 0; i < steps; i++) {
        ctx.fillRect(x + 1, y + (i + 0.5) * (h / steps), Math.max(1, w - 2), 1);
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = Math.max(0.6, width * 0.004);
      ctx.strokeRect(x, y, w, h);
    } else {
      // dark carbon polymer
      const dGrad = ctx.createLinearGradient(x, y, x, y + h);
      dGrad.addColorStop(0, adjustHex(theme.chassisDarkHex, 18));
      dGrad.addColorStop(1, adjustHex(theme.chassisDarkHex, -10));
      ctx.fillStyle = dGrad;
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = Math.max(0.6, width * 0.004);
      ctx.strokeRect(x, y, w, h);
    }
    ctx.restore();
  }

  // Draw signature Neon Tech triangle badge on every weapon's badge_plate cube
  const badgeCube = cubes.find((c) => c.name === 'badge_plate');
  if (badgeCube) {
    const bx = ox + (maxZ - (badgeCube.origin[2] + badgeCube.size[2])) * scale;
    const by = oy + (maxY - (badgeCube.origin[1] + badgeCube.size[1])) * scale;
    const bw = badgeCube.size[2] * scale;
    const bh = badgeCube.size[1] * scale;
    drawDeltaBadge(ctx, bx + bw * 0.5, by + bh * 0.5, Math.max(2.2, Math.min(bw, bh) * 0.38), theme, glow);
  }

  ctx.restore();
}

export function renderWeaponIconCanvas(weapon: NeonWeaponSpec, theme: NeonTheme): HTMLCanvasElement {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.clearRect(0, 0, size, size);
  const bg = ctx.createRadialGradient(size * 0.5, size * 0.52, 4, size * 0.5, size * 0.52, size * 0.52);
  bg.addColorStop(0, hexToRgba(theme.primaryHex, 0.34));
  bg.addColorStop(0.6, hexToRgba(theme.secondaryHex, 0.12));
  bg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Subtle dark silhouette drop shadow for crisp inventory contrast
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.85)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 2;
  drawWeaponSilhouette(ctx, weapon, theme, size, size, {
    glow: true,
    paddingRatio: 0.06,
    angleDeg: -16,
  });
  ctx.restore();
  return canvas;
}

export function renderEnergyCellIconCanvas(theme: NeonTheme): HTMLCanvasElement {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.clearRect(0, 0, size, size);
  const aura = ctx.createRadialGradient(32, 32, 4, 32, 32, 31);
  aura.addColorStop(0, hexToRgba(theme.primaryHex, 0.5));
  aura.addColorStop(0.62, hexToRgba(theme.secondaryHex, 0.2));
  aura.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, size, size);

  ctx.save();
  ctx.translate(32, 32);
  ctx.rotate(0.32);

  // Chamfered top & bottom gunmetal caps
  const capGrad = ctx.createLinearGradient(-15, 0, 15, 0);
  capGrad.addColorStop(0, '#1C2432');
  capGrad.addColorStop(0.45, '#7C90AA');
  capGrad.addColorStop(1, '#121824');
  ctx.fillStyle = capGrad;
  ctx.fillRect(-12, -25, 24, 4);
  ctx.fillRect(-15, -21, 30, 6);
  ctx.fillRect(-15, 15, 30, 6);
  ctx.fillRect(-12, 21, 24, 4);

  // Frosted glowing cyan plasma cylinder core
  ctx.save();
  ctx.shadowColor = theme.primaryHex;
  ctx.shadowBlur = 12;
  const pGrad = ctx.createLinearGradient(-12, 0, 12, 0);
  pGrad.addColorStop(0, theme.primaryHex);
  pGrad.addColorStop(0.48, '#D8FFFF');
  pGrad.addColorStop(1, theme.primaryHex);
  ctx.fillStyle = pGrad;
  ctx.fillRect(-12, -15, 24, 30);
  ctx.restore();

  // Sleek dark corner struts hugging edges
  ctx.fillStyle = theme.chassisDarkHex;
  ctx.fillRect(-14, -15, 3.2, 30);
  ctx.fillRect(10.8, -15, 3.2, 30);

  // Cyan top ring + glowing violet bottom ring matching poster
  ctx.save();
  ctx.shadowColor = theme.primaryHex;
  ctx.shadowBlur = 6;
  ctx.fillStyle = theme.primaryHex;
  ctx.fillRect(-15, -16, 30, 2.5);
  ctx.shadowColor = theme.secondaryHex;
  ctx.shadowBlur = 9;
  ctx.fillStyle = theme.secondaryHex;
  ctx.fillRect(-15, 13.5, 30, 3);
  ctx.restore();

  // Signature Neon Tech delta triangle badge centered on canister
  drawDeltaBadge(ctx, 0, 0, 7.2, theme, true);

  ctx.restore();
  return canvas;
}

export function renderNeonBeamOrbCanvas(): HTMLCanvasElement {
  const size = 16;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.clearRect(0, 0, size, size);
  const grad = ctx.createRadialGradient(8, 8, 1, 8, 8, 8);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.92)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

export function renderNeonPackIconCanvas(theme: NeonTheme): HTMLCanvasElement {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  // Deep dramatic dual-tone synth backdrop
  const bg = ctx.createLinearGradient(0, 0, size, size);
  bg.addColorStop(0, '#070B14');
  bg.addColorStop(0.55, theme.chassisDarkHex);
  bg.addColorStop(1, '#050811');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Diagonal neon glow flare
  const flare = ctx.createRadialGradient(size * 0.55, size * 0.45, 10, size * 0.5, size * 0.5, size * 0.62);
  flare.addColorStop(0, hexToRgba(theme.primaryHex, 0.34));
  flare.addColorStop(0.45, hexToRgba(theme.secondaryHex, 0.16));
  flare.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = flare;
  ctx.fillRect(0, 0, size, size);

  // Crisp cyber grid
  ctx.strokeStyle = hexToRgba(theme.primaryHex, 0.18);
  ctx.lineWidth = 1.5;
  for (let i = 32; i < size; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  // Outer glowing dual-tone border
  ctx.save();
  const bGrad = ctx.createLinearGradient(0, 0, size, size);
  bGrad.addColorStop(0, theme.primaryHex);
  bGrad.addColorStop(1, theme.secondaryHex);
  ctx.strokeStyle = bGrad;
  ctx.lineWidth = 10;
  ctx.shadowColor = theme.primaryHex;
  ctx.shadowBlur = 20;
  ctx.strokeRect(8, 8, size - 16, size - 16);
  ctx.restore();

  // Dynamic angled Rail Sniper showcase
  const hero = NEON_WEAPONS[4];
  drawWeaponSilhouette(ctx, hero, theme, size, size, {
    glow: true,
    paddingRatio: 0.06,
    angleDeg: -22,
  });

  return canvas;
}

export function renderNeonSmokeCanvas(): HTMLCanvasElement {
  const size = 16;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.clearRect(0, 0, size, size);
  const grad = ctx.createRadialGradient(8, 8, 1, 8, 8, 7.5);
  grad.addColorStop(0, 'rgba(220,235,245,0.75)');
  grad.addColorStop(0.55, 'rgba(148,163,184,0.35)');
  grad.addColorStop(1, 'rgba(100,116,139,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

export function renderNeonRingCanvas(): HTMLCanvasElement {
  const size = 16;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.clearRect(0, 0, size, size);
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 2.1;
  ctx.beginPath();
  ctx.arc(8, 8, 5.8, 0, Math.PI * 2);
  ctx.stroke();
  return canvas;
}

/** Procedural 16×16 Bedrock block face textures for the Neon Armory Workbench. */
export function renderArmoryTableFaceCanvas(
  theme: NeonTheme,
  face: 'top' | 'front' | 'side' | 'bottom'
): HTMLCanvasElement {
  const s = 16;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.fillStyle = theme.chassisDarkHex;
  ctx.fillRect(0, 0, s, s);
  // Metal edge bevel
  ctx.fillStyle = adjustHex(theme.chassisHex, 24);
  ctx.fillRect(0, 0, s, 1);
  ctx.fillRect(0, 0, 1, s);
  ctx.fillStyle = '#070A10';
  ctx.fillRect(0, s - 1, s, 1);
  ctx.fillRect(s - 1, 0, 1, s);

  if (face === 'top') {
    // Glowing holographic weapon grid pad
    ctx.fillStyle = '#0B1420';
    ctx.fillRect(2, 2, 12, 12);
    ctx.fillStyle = hexToRgba(theme.primaryHex, 0.24);
    for (let i = 4; i < 14; i += 3) {
      ctx.fillRect(i, 2, 1, 12);
      ctx.fillRect(2, i, 12, 1);
    }
    // Glowing gun silhouette etched in neon on workbench top
    ctx.fillStyle = theme.primaryHex;
    ctx.fillRect(4, 6, 8, 2);
    ctx.fillRect(5, 8, 2, 3);
    ctx.fillStyle = theme.secondaryHex;
    ctx.fillRect(10, 5, 2, 1);
    // Corner clamps
    ctx.fillStyle = '#8FA0B5';
    ctx.fillRect(1, 1, 2, 2);
    ctx.fillRect(13, 1, 2, 2);
    ctx.fillRect(1, 13, 2, 2);
    ctx.fillRect(13, 13, 2, 2);
  } else if (face === 'front') {
    // Console screen + neon status bar + tool drawer
    ctx.fillStyle = theme.chassisHex;
    ctx.fillRect(1, 1, 14, 14);
    ctx.fillStyle = '#08111D';
    ctx.fillRect(3, 3, 10, 5);
    ctx.fillStyle = theme.primaryHex;
    ctx.fillRect(4, 4, 5, 1);
    ctx.fillRect(4, 6, 8, 1);
    ctx.fillStyle = theme.secondaryHex;
    ctx.fillRect(10, 4, 2, 1);
    // Drawer recess
    ctx.fillStyle = '#0B0F16';
    ctx.fillRect(2, 10, 12, 4);
    ctx.fillStyle = '#7E90A8';
    ctx.fillRect(6, 11, 4, 1);
    ctx.fillStyle = hexToRgba(theme.primaryHex, 0.8);
    ctx.fillRect(2, 9, 12, 1);
  } else if (face === 'side') {
    ctx.fillStyle = theme.chassisHex;
    ctx.fillRect(1, 1, 14, 14);
    // Cooling louver vents + side power stripe
    ctx.fillStyle = '#090D14';
    ctx.fillRect(3, 4, 10, 6);
    for (let y = 5; y <= 8; y += 2) {
      ctx.fillStyle = hexToRgba(theme.primaryHex, 0.7);
      ctx.fillRect(4, y, 8, 1);
    }
    ctx.fillStyle = theme.secondaryHex;
    ctx.fillRect(2, 12, 12, 1);
  } else {
    // Reinforced dark steel baseplate
    ctx.fillStyle = '#18202B';
    ctx.fillRect(2, 2, 12, 12);
    ctx.fillStyle = '#313D4D';
    ctx.fillRect(3, 3, 10, 1);
    ctx.fillRect(3, 12, 10, 1);
  }
  return canvas;
}

/** Crisp 64×64 icons for scopes, scope switcher kit, and attachments. */
export function renderModuleIconCanvas(theme: NeonTheme, kind: string): HTMLCanvasElement {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.clearRect(0, 0, size, size);
  const bg = ctx.createRadialGradient(32, 32, 4, 32, 32, 28);
  bg.addColorStop(0, hexToRgba(kind.includes('thermal') || kind.includes('overcharge') ? theme.secondaryHex : theme.primaryHex, 0.36));
  bg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  if (kind.startsWith('scope_')) {
    const isThermal = kind === 'scope_thermal';
    const isTac = kind === 'scope_tactical';
    const isKit = kind === 'scope_switcher';
    const accent = isThermal ? theme.secondaryHex : theme.primaryHex;

    // Optic body
    ctx.fillStyle = '#1F2937';
    ctx.fillRect(isKit ? 14 : 10, 22, isKit ? 36 : 44, 18);
    ctx.fillStyle = '#64748B';
    ctx.fillRect(isKit ? 14 : 10, 22, isKit ? 36 : 44, 4);
    ctx.fillStyle = '#0B0F16';
    ctx.fillRect(24, 40, 16, 8);
    if (isTac || isThermal) {
      ctx.fillStyle = '#334155';
      ctx.fillRect(46, 18, 10, 26);
    }
    // Glowing lens / reticle
    ctx.save();
    ctx.shadowColor = accent;
    ctx.shadowBlur = 10;
    ctx.fillStyle = accent;
    if (isKit) {
      ctx.beginPath();
      ctx.arc(32, 31, 10, 0, Math.PI * 2);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillRect(30, 18, 4, 26);
      ctx.fillRect(19, 29, 26, 4);
    } else {
      ctx.fillRect(isTac || isThermal ? 54 : 46, 22, 4, 18);
      ctx.fillRect(12, 26, 4, 10);
      ctx.fillRect(26, 28, 12, 4);
    }
    ctx.restore();
  } else if (kind === 'att_suppressor') {
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(8, 22, 48, 20);
    ctx.fillStyle = '#64748B';
    ctx.fillRect(8, 22, 10, 20);
    ctx.fillStyle = theme.primaryHex;
    ctx.fillRect(48, 22, 4, 20);
    for (let x = 22; x <= 40; x += 6) {
      ctx.fillStyle = '#090D14';
      ctx.fillRect(x, 26, 3, 12);
    }
  } else if (kind === 'att_extended_mag') {
    ctx.save();
    ctx.translate(32, 32);
    ctx.rotate(0.18);
    ctx.fillStyle = '#1A222E';
    ctx.fillRect(-12, -22, 24, 44);
    ctx.fillStyle = theme.primaryHex;
    ctx.shadowColor = theme.primaryHex;
    ctx.shadowBlur = 8;
    ctx.fillRect(-7, -15, 14, 28);
    ctx.shadowBlur = 0;
    ctx.fillStyle = theme.secondaryHex;
    ctx.fillRect(-14, 16, 28, 6);
    ctx.restore();
  } else if (kind === 'att_laser_sight') {
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(10, 24, 28, 16);
    ctx.fillStyle = '#64748B';
    ctx.fillRect(18, 18, 12, 8);
    ctx.save();
    ctx.shadowColor = theme.secondaryHex;
    ctx.shadowBlur = 10;
    ctx.fillStyle = theme.secondaryHex;
    ctx.fillRect(36, 28, 6, 8);
    ctx.fillRect(42, 30, 18, 4);
    ctx.restore();
  } else {
    // overcharge_core
    ctx.fillStyle = '#1F2937';
    ctx.fillRect(14, 18, 36, 28);
    ctx.save();
    ctx.shadowColor = theme.secondaryHex;
    ctx.shadowBlur = 12;
    ctx.fillStyle = theme.secondaryHex;
    ctx.fillRect(20, 24, 24, 16);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(26, 28, 12, 8);
    ctx.restore();
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(18, 14, 8, 4);
    ctx.fillRect(38, 14, 8, 4);
    ctx.fillRect(18, 46, 8, 4);
    ctx.fillRect(38, 46, 8, 4);
  }

  return canvas;
}

/** Crisp 64×64 icon for the Glow Core power attachment (or rainbow multi-glow Switcher Kit). */
export function renderGlowCoreIconCanvas(theme: NeonTheme, isKit = false): HTMLCanvasElement {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.clearRect(0, 0, size, size);
  const bg = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  bg.addColorStop(0, hexToRgba(isKit ? '#FFFFFF' : theme.primaryHex, 0.32));
  bg.addColorStop(0.55, hexToRgba(theme.secondaryHex, 0.22));
  bg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  ctx.save();
  ctx.translate(32, 32);

  // Outer hexagonal/octagon power frame
  ctx.fillStyle = '#182230';
  ctx.strokeStyle = '#64748B';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-12, -22);
  ctx.lineTo(12, -22);
  ctx.lineTo(22, -12);
  ctx.lineTo(22, 12);
  ctx.lineTo(12, 22);
  ctx.lineTo(-12, 22);
  ctx.lineTo(-22, 12);
  ctx.lineTo(-22, -12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (isKit) {
    // 5-segment spectrum ring showing all 5 bundled neon glow modes
    const segColors = NEON_THEMES.map((t) => t.primaryHex);
    const step = (Math.PI * 2) / segColors.length;
    ctx.lineWidth = 5;
    segColors.forEach((col, idx) => {
      ctx.save();
      ctx.shadowColor = col;
      ctx.shadowBlur = 8;
      ctx.strokeStyle = col;
      ctx.beginPath();
      ctx.arc(0, 0, 14, -Math.PI / 2 + idx * step + 0.08, -Math.PI / 2 + (idx + 1) * step - 0.08);
      ctx.stroke();
      ctx.restore();
    });
    // Crisp white energy diamond core
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(8, 0);
    ctx.lineTo(0, 8);
    ctx.lineTo(-8, 0);
    ctx.closePath();
    ctx.fill();
  } else {
    // Single glowing crystal pod matching the selected Neon Glow Core theme
    ctx.save();
    ctx.shadowColor = theme.primaryHex;
    ctx.shadowBlur = 12;
    const cGrad = ctx.createLinearGradient(-12, -14, 12, 14);
    cGrad.addColorStop(0, theme.primaryHex);
    cGrad.addColorStop(0.5, '#FFFFFF');
    cGrad.addColorStop(1, theme.secondaryHex);
    ctx.fillStyle = cGrad;
    ctx.beginPath();
    ctx.moveTo(0, -15);
    ctx.lineTo(13, 0);
    ctx.lineTo(0, 15);
    ctx.lineTo(-13, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Top/bottom metal retention pins
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(-5, -24, 10, 4);
    ctx.fillRect(-5, 20, 10, 4);
    ctx.fillStyle = theme.secondaryHex;
    ctx.fillRect(-24, -4, 4, 8);
    ctx.fillRect(20, -4, 4, 8);
  }

  ctx.restore();
  return canvas;
}

export async function renderAllNeonArsenalAssets(themeId: NeonTheme['id']): Promise<NeonArsenalAssets> {
  const theme = NEON_THEMES.find((t) => t.id === themeId) ?? NEON_THEMES[0];

  // Render 128×64 atlases & weapon icons for ALL 5 glow themes so in-game Glow Core switching swaps real 3D textures!
  const themeAtlases: Partial<Record<NeonTheme['id'], Uint8Array>> = {};
  const themeWeaponIcons: Partial<Record<NeonTheme['id'], Partial<Record<GunId, Uint8Array>>>> = {};
  const glowCoreIcons: Record<string, Uint8Array> = {};

  glowCoreIcons.glow_core_kit = await canvasToPngBytes(renderGlowCoreIconCanvas(theme, true));
  for (const t of NEON_THEMES) {
    themeAtlases[t.id] = await canvasToPngBytes(renderWeaponSwatchTexture(t));
    glowCoreIcons[`core_${t.id}`] = await canvasToPngBytes(renderGlowCoreIconCanvas(t, false));
    const iconMap: Partial<Record<GunId, Uint8Array>> = {};
    for (const w of NEON_WEAPONS) {
      iconMap[w.id] = await canvasToPngBytes(renderWeaponIconCanvas(w, t));
    }
    themeWeaponIcons[t.id] = iconMap;
  }

  const swatchBytes = themeAtlases[theme.id]!;
  const weaponTextures = {} as Record<GunId, Uint8Array>;
  const weaponIcons = {} as Record<GunId, Uint8Array>;

  for (const w of NEON_WEAPONS) {
    weaponTextures[w.id] = swatchBytes;
    weaponIcons[w.id] = themeWeaponIcons[theme.id]![w.id]!;
  }

  const moduleKeys = [
    'scope_switcher',
    ...NEON_SCOPES.filter((s) => s.id !== 'iron').map((s) => `scope_${s.id}`),
    ...NEON_ATTACHMENTS.map((a) => `att_${a.id}`),
  ];
  const moduleIcons: Record<string, Uint8Array> = {};
  await Promise.all(
    moduleKeys.map(async (key) => {
      moduleIcons[key] = await canvasToPngBytes(renderModuleIconCanvas(theme, key));
    })
  );

  const [
    energyCellIcon,
    beamParticleBytes,
    smokeParticleBytes,
    ringParticleBytes,
    packIconBytes,
    top,
    front,
    side,
    bottom,
    customSounds,
  ] = await Promise.all([
    canvasToPngBytes(renderEnergyCellIconCanvas(theme)),
    canvasToPngBytes(renderNeonBeamOrbCanvas()),
    canvasToPngBytes(renderNeonSmokeCanvas()),
    canvasToPngBytes(renderNeonRingCanvas()),
    canvasToPngBytes(renderNeonPackIconCanvas(theme)),
    canvasToPngBytes(renderArmoryTableFaceCanvas(theme, 'top')),
    canvasToPngBytes(renderArmoryTableFaceCanvas(theme, 'front')),
    canvasToPngBytes(renderArmoryTableFaceCanvas(theme, 'side')),
    canvasToPngBytes(renderArmoryTableFaceCanvas(theme, 'bottom')),
    fetchAllNeonSoundBytes(NEON_SOUND_NAMES),
  ]);

  return {
    weaponTextures,
    weaponIcons,
    energyCellIcon,
    beamParticleBytes,
    smokeParticleBytes,
    ringParticleBytes,
    packIconBytes,
    armoryTableTextures: { top, front, side, bottom },
    moduleIcons,
    customSounds,
    themeAtlases,
    themeWeaponIcons,
    glowCoreIcons,
  };
}
