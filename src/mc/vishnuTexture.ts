/**
 * High-Definition 256x256 Bedrock texture atlas for Final Boss 04: Lord Vishnu
 * Faithfully matching Vishnu_Final_Boss_04_Design_Guide_Hindi_Fixed_1.pdf Page 1:
 *  - Luminous royal celestial blue skin & serene calm face with Vaishnava tilak
 *  - Tall ornate Kiritamukuta gold crown with sapphire/ruby/emerald filigree & peacock feather
 *  - Royal blue, saffron-gold, and warm ivory Pitambara garments
 *  - Long pink-and-white Vaijayanti flower garland & Kaustubha chest gem
 *  - Sudarshana Chakra (blazing spinning golden disc), Panchajanya conch (ivory-gold),
 *    layered pink lotus blossom, and carved golden Kaumodaki mace
 *  - Multi-ring golden celestial mandala halo
 *
 * Plus 128x128 3D wearable texture atlas & 4 crisp 64x64 HD inventory icons for the
 * Suryaputra Armour ("The Divine Armour of Karna"):
 *   - Suryaputra Crown (helmet)
 *   - Solar Kavacha (chestplate + crimson solar cape)
 *   - Radiant Bracers (leggings/waist guards)
 *   - Sunstep Greaves (boots)
 *
 * Vishnu Atlas Regions (256x256, per-face UV mapped):
 *   [0,   0]  64x64   Celestial royal-blue luminous skin
 *   [64,  0]  64x64   Ornate royal gold crown / ornaments / mace
 *   [128, 0]  64x64   Saffron-gold embroidered Pitambara dhoti
 *   [192, 0]  64x64   Royal blue embroidered silk scarf / shawl
 *   [0,  64] 128x80   Serene compassionate face (Vaishnava tilak & calm radiant eyes)
 *   [128,64]  64x64   Sudarshana Chakra blazing golden energy disc
 *   [192,64]  64x64   Ivory-gold Panchajanya conch shell
 *   [0, 144]  64x64   Pink-and-white Vaijayanti flower garland
 *   [64,144]  64x64   Layered pink lotus petals
 *   [128,144] 64x64   Golden celestial Mandala Halo
 *   [192,144] 64x64   Peacock feather crest & sapphire/ruby gems
 *   [0, 208] 128x48   Warm ivory & gold border trim / sash
 */

const FALLBACK_PNG_BYTES = Uint8Array.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4,
  0x89, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x44, 0x41, 0x54, 0x78, 0x9c, 0x63, 0x60, 0xa8, 0xdf, 0xff,
  0x03, 0x00, 0x04, 0x3b, 0x01, 0xb7, 0x7a, 0x91, 0x3c, 0x12, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45,
  0x4e, 0x44, 0xae, 0x42, 0x60, 0x82,
]);

function drawVishnuSkin(ctx: CanvasRenderingContext2D, ox: number, oy: number, w: number, h: number) {
  // Regal royal cerulean-sapphire complexion with luminous celestial modeling
  const grad = ctx.createLinearGradient(ox, oy, ox + w, oy + h);
  grad.addColorStop(0, '#60A5FA');
  grad.addColorStop(0.28, '#3B82F6');
  grad.addColorStop(0.62, '#1D4ED8');
  grad.addColorStop(1, '#1E3A8A');
  ctx.fillStyle = grad;
  ctx.fillRect(ox, oy, w, h);
  // Subtle celestial sky-blue musculature highlights & clavicle/pectoral contour
  ctx.fillStyle = 'rgba(191, 219, 254, 0.24)';
  ctx.fillRect(ox + 6, oy + 5, w - 12, 7);
  ctx.fillRect(ox + 10, oy + 22, w - 20, 5);
  ctx.fillStyle = 'rgba(147, 197, 253, 0.14)';
  ctx.fillRect(ox + 8, oy + 34, w * 0.34, 8);
  ctx.fillRect(ox + w - 8 - w * 0.34, oy + 34, w * 0.34, 8);
  // Deep cobalt edge contour for clear silhouette readability in daylight & shade
  ctx.fillStyle = 'rgba(23, 37, 84, 0.26)';
  ctx.fillRect(ox, oy + h - 8, w, 8);
  ctx.fillRect(ox, oy, 4, h);
  ctx.fillRect(ox + w - 4, oy, 4, h);
}

function drawRoyalGold(ctx: CanvasRenderingContext2D, ox: number, oy: number, w: number, h: number) {
  const grad = ctx.createLinearGradient(ox, oy, ox + w, oy + h);
  grad.addColorStop(0, '#78350F');
  grad.addColorStop(0.24, '#D97706');
  grad.addColorStop(0.48, '#FEF08A');
  grad.addColorStop(0.62, '#F59E0B');
  grad.addColorStop(0.84, '#92400E');
  grad.addColorStop(1, '#5B2507');
  ctx.fillStyle = grad;
  ctx.fillRect(ox, oy, w, h);
  // Outer bevel dark groove + crisp sunlit specular inner frame
  ctx.strokeStyle = '#6C2E09';
  ctx.lineWidth = 2;
  ctx.strokeRect(ox + 2, oy + 2, w - 4, h - 4);
  ctx.strokeStyle = 'rgba(255, 251, 235, 0.58)';
  ctx.lineWidth = 1;
  ctx.strokeRect(ox + 5, oy + 5, w - 10, h - 10);
  // Repousse filigree scrollwork bands
  ctx.fillStyle = 'rgba(254, 243, 199, 0.35)';
  for (let x = 9; x < w - 9; x += 12) {
    ctx.fillRect(ox + x, oy + 20, 6, 2);
    ctx.fillRect(ox + x + 2, oy + h - 20, 4, 2);
  }
  // Inset ruby, sapphire & emerald royal bezel jewels with bright specular ticks
  ctx.fillStyle = '#450A0A';
  ctx.fillRect(ox + w * 0.5 - 4, oy + 8, 8, 8);
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(ox + w * 0.5 - 3, oy + 9, 6, 6);
  ctx.fillStyle = '#FCA5A5';
  ctx.fillRect(ox + w * 0.5 - 2, oy + 10, 2, 2);
  ctx.fillStyle = '#172554';
  ctx.fillRect(ox + 9, oy + 9, 7, 7);
  ctx.fillStyle = '#2563EB';
  ctx.fillRect(ox + 10, oy + 10, 5, 5);
  ctx.fillStyle = '#93C5FD';
  ctx.fillRect(ox + 11, oy + 11, 2, 2);
  ctx.fillStyle = '#064E3B';
  ctx.fillRect(ox + w - 16, oy + 9, 7, 7);
  ctx.fillStyle = '#059669';
  ctx.fillRect(ox + w - 15, oy + 10, 5, 5);
  ctx.fillStyle = '#6EE7B7';
  ctx.fillRect(ox + w - 14, oy + 11, 2, 2);
  // Lower chased relief groove
  ctx.fillStyle = 'rgba(120, 53, 15, 0.5)';
  ctx.fillRect(ox + 6, oy + h - 13, w - 12, 3);
  ctx.fillStyle = 'rgba(254, 243, 199, 0.42)';
  ctx.fillRect(ox + 6, oy + h - 10, w - 12, 1);
}

function drawSaffronDhoti(ctx: CanvasRenderingContext2D, ox: number, oy: number, w: number, h: number) {
  const grad = ctx.createLinearGradient(ox, oy, ox, oy + h);
  grad.addColorStop(0, '#FEF9C3');
  grad.addColorStop(0.28, '#FACC15');
  grad.addColorStop(0.58, '#F59E0B');
  grad.addColorStop(1, '#92400E');
  ctx.fillStyle = grad;
  ctx.fillRect(ox, oy, w, h);
  // Woven vertical silk pleat folds with directional trough shadow & crest highlight
  for (let x = 5; x < w; x += 10) {
    ctx.fillStyle = 'rgba(120, 53, 15, 0.34)';
    ctx.fillRect(ox + x, oy, 3, h - 12);
    ctx.fillStyle = 'rgba(255, 251, 235, 0.28)';
    ctx.fillRect(ox + x + 3, oy, 2, h - 12);
  }
  // Faint golden weft weave shimmer
  ctx.fillStyle = 'rgba(254, 240, 138, 0.14)';
  for (let y = 4; y < h - 14; y += 8) {
    ctx.fillRect(ox, oy + y, w, 1);
  }
  // Ornate royal sapphire & gold brocade hem with diamond motifs
  ctx.fillStyle = '#1E3A8A';
  ctx.fillRect(ox, oy + h - 12, w, 12);
  ctx.fillStyle = '#FDE68A';
  ctx.fillRect(ox, oy + h - 12, w, 2);
  ctx.fillRect(ox, oy + h - 3, w, 2);
  for (let x = 5; x < w - 4; x += 10) {
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(ox + x, oy + h - 8, 4, 3);
    ctx.fillStyle = '#FEF9C3';
    ctx.fillRect(ox + x + 1, oy + h - 7, 2, 1);
  }
}

function drawRoyalSilk(ctx: CanvasRenderingContext2D, ox: number, oy: number, w: number, h: number) {
  const grad = ctx.createLinearGradient(ox, oy, ox + w, oy + h);
  grad.addColorStop(0, '#2563EB');
  grad.addColorStop(0.5, '#1E3A8A');
  grad.addColorStop(1, '#0F172A');
  ctx.fillStyle = grad;
  ctx.fillRect(ox, oy, w, h);
  // Crisp silk drape folds
  for (let x = 7; x < w; x += 14) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.34)';
    ctx.fillRect(ox + x - 2, oy + 4, 2, h - 14);
    ctx.fillStyle = 'rgba(147, 197, 253, 0.18)';
    ctx.fillRect(ox + x, oy + 4, 2, h - 14);
  }
  // Embroidered double golden border & subtle lotus-bud motif row
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(ox + 2, oy + 2, w - 4, h - 4);
  ctx.strokeStyle = 'rgba(254, 240, 138, 0.45)';
  ctx.lineWidth = 1;
  ctx.strokeRect(ox + 5, oy + 5, w - 10, h - 10);
  for (let x = 8; x < w - 8; x += 12) {
    ctx.fillStyle = '#FDE68A';
    ctx.fillRect(ox + x, oy + h - 9, 4, 4);
    ctx.fillStyle = '#F472B6';
    ctx.fillRect(ox + x + 1, oy + h - 8, 2, 2);
  }
}

function drawVishnuFace(ctx: CanvasRenderingContext2D, ox: number, oy: number, w: number, h: number) {
  drawVishnuSkin(ctx, ox, oy, w, h);
  // Soft temple, cheek & jawline contour shading for noble symmetry
  ctx.fillStyle = 'rgba(23, 37, 84, 0.30)';
  ctx.fillRect(ox, oy + h - 12, w, 12);
  ctx.fillRect(ox, oy, 10, h);
  ctx.fillRect(ox + w - 10, oy, 10, h);
  ctx.fillStyle = 'rgba(147, 197, 253, 0.22)';
  ctx.fillRect(ox + 12, oy + 48, 12, 8);
  ctx.fillRect(ox + w - 24, oy + 48, 12, 8);

  // Subtle nose bridge highlight & soft tip shadow
  const cx = ox + w * 0.5;
  ctx.fillStyle = 'rgba(219, 234, 254, 0.36)';
  ctx.fillRect(cx - 2.5, oy + 37, 5, 16);
  ctx.fillStyle = 'rgba(23, 37, 84, 0.32)';
  ctx.fillRect(cx - 6, oy + 52, 12, 3);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.fillRect(cx - 1.5, oy + 51, 3, 2);

  // Iconic Vaishnava Urdhva Pundra Tilak (ivory-cream U with crisp vermilion Shri line)
  ctx.strokeStyle = '#FFFBEB';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(cx - 9, oy + 7);
  ctx.lineTo(cx - 7, oy + 29);
  ctx.quadraticCurveTo(cx, oy + 35, cx + 7, oy + 29);
  ctx.lineTo(cx + 9, oy + 7);
  ctx.stroke();
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(cx - 1.5, oy + 10, 3, 19);
  ctx.fillStyle = '#FCA5A5';
  ctx.fillRect(cx - 0.5, oy + 11, 1, 12);

  // Serene arched brows & compassionate lotus-shaped eyes
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(ox + 20, oy + 35, 26, 2.5);
  ctx.fillRect(ox + w - 46, oy + 35, 26, 2.5);
  ctx.fillStyle = 'rgba(191, 219, 254, 0.24)';
  ctx.fillRect(ox + 21, oy + 38, 24, 2);
  ctx.fillRect(ox + w - 45, oy + 38, 24, 2);
  for (const ex of [ox + 24, ox + w - 47]) {
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(ex - 1, oy + 40, 25, 2);
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(ex, oy + 42, 23, 9);
    ctx.fillStyle = '#1E40AF';
    ctx.fillRect(ex + 6, oy + 42, 11, 8);
    ctx.fillStyle = '#3B82F6';
    ctx.fillRect(ex + 7, oy + 43, 9, 6);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(ex + 9, oy + 44, 5, 4);
    ctx.fillStyle = '#E0F2FE';
    ctx.fillRect(ex + 10, oy + 43, 2, 2);
    // Crisp lower lash contour
    ctx.fillStyle = 'rgba(15, 23, 42, 0.65)';
    ctx.fillRect(ex + 2, oy + 50, 19, 1);
  }
  // Serene, warm, natural gentle smile
  ctx.strokeStyle = '#7F5A6A';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(cx, oy + 58, 11, 0.28, Math.PI - 0.28);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(219, 234, 254, 0.34)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(cx, oy + 60, 9, 0.45, Math.PI - 0.45);
  ctx.stroke();
}

function drawSudarshana(ctx: CanvasRenderingContext2D, ox: number, oy: number, w: number, h: number) {
  const cx = ox + w * 0.5;
  const cy = oy + h * 0.5;
  ctx.clearRect(ox, oy, w, h);
  const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 31);
  glow.addColorStop(0, '#FFFFFF');
  glow.addColorStop(0.24, '#FEF08A');
  glow.addColorStop(0.55, '#F59E0B');
  glow.addColorStop(0.84, '#EA580C');
  glow.addColorStop(1, 'rgba(234, 88, 12, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(ox, oy, w, h);

  // Crisp serrated outer wheel teeth rim
  ctx.fillStyle = '#FEF9C3';
  for (let i = 0; i < 16; i++) {
    const a = (Math.PI * 2 * i) / 16;
    ctx.save();
    ctx.translate(cx + Math.cos(a) * 25, cy + Math.sin(a) * 25);
    ctx.rotate(a);
    ctx.fillRect(-2, -1.8, 5, 3.6);
    ctx.restore();
  }
  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 21, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#B45309';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(cx, cy, 18.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    const a = (Math.PI * 2 * i) / 12;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 6, cy + Math.sin(a) * 6);
    ctx.lineTo(cx + Math.cos(a) * 24, cy + Math.sin(a) * 24);
    ctx.stroke();
  }
  ctx.fillStyle = '#1D4ED8';
  ctx.beginPath();
  ctx.arc(cx, cy, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#38BDF8';
  ctx.beginPath();
  ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#E0F2FE';
  ctx.fillRect(cx - 1.5, cy - 2.5, 2, 2);
}

function drawConch(ctx: CanvasRenderingContext2D, ox: number, oy: number, w: number, h: number) {
  const grad = ctx.createLinearGradient(ox, oy, ox + w, oy + h);
  grad.addColorStop(0, '#FFFFFF');
  grad.addColorStop(0.45, '#FFFBEB');
  grad.addColorStop(0.75, '#FEF3C7');
  grad.addColorStop(1, '#A8A29E');
  ctx.fillStyle = grad;
  ctx.fillRect(ox, oy, w, h);
  // Subtle pearlescent spiral shell ridges
  ctx.strokeStyle = 'rgba(120, 113, 108, 0.32)';
  ctx.lineWidth = 2;
  for (let y = 18; y < 44; y += 7) {
    ctx.beginPath();
    ctx.moveTo(ox + 2, oy + y);
    ctx.quadraticCurveTo(ox + w * 0.5, oy + y - 3, ox + w - 2, oy + y + 2);
    ctx.stroke();
  }
  // Ornate golden cap bands with crisp highlight edges
  ctx.fillStyle = '#B45309';
  ctx.fillRect(ox, oy + 11, w, 7);
  ctx.fillStyle = '#FDE68A';
  ctx.fillRect(ox, oy + 12, w, 3);
  ctx.fillStyle = '#B45309';
  ctx.fillRect(ox, oy + 42, w, 7);
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(ox, oy + 43, w, 3);
  // Soft coral-pink conch aperture lip
  ctx.fillStyle = '#BE185D';
  ctx.fillRect(ox + 17, oy + 22, 30, 13);
  ctx.fillStyle = '#F472B6';
  ctx.fillRect(ox + 19, oy + 24, 26, 9);
  ctx.fillStyle = '#FCE7F3';
  ctx.fillRect(ox + 22, oy + 26, 18, 3);
}

function drawFlowerGarland(ctx: CanvasRenderingContext2D, ox: number, oy: number, w: number, h: number) {
  ctx.fillStyle = '#1E3A8A';
  ctx.fillRect(ox, oy, w, h);
  for (let y = 6; y < h; y += 12) {
    for (let x = 6; x < w; x += 14) {
      ctx.fillStyle = (x + y) % 24 === 0 ? '#F472B6' : '#FDF2F8';
      ctx.beginPath();
      ctx.arc(ox + x, oy + y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(157, 23, 77, 0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#FBBF24';
      ctx.fillRect(ox + x - 1.5, oy + y - 1.5, 3, 3);
    }
  }
}

function drawPinkLotus(ctx: CanvasRenderingContext2D, ox: number, oy: number, w: number, h: number) {
  const cx = ox + w * 0.5;
  const cy = oy + h * 0.5;
  ctx.fillStyle = '#9D174D';
  ctx.fillRect(ox, oy, w, h);
  const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 30);
  grad.addColorStop(0, '#FEF08A');
  grad.addColorStop(0.28, '#FDF2F8');
  grad.addColorStop(0.62, '#F472B6');
  grad.addColorStop(1, '#831843');
  ctx.fillStyle = grad;
  ctx.fillRect(ox, oy, w, h);
  // Distinct layered petal wedges converging on the golden heart
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI * 2 * i) / 8;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(253, 242, 248, 0.65)' : 'rgba(244, 114, 182, 0.72)';
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.quadraticCurveTo(6, -16, 0, -28);
    ctx.quadraticCurveTo(-6, -16, 0, -4);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.arc(cx, cy, 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawMandalaHalo(ctx: CanvasRenderingContext2D, ox: number, oy: number, w: number, h: number) {
  const grad = ctx.createLinearGradient(ox, oy, ox + w, oy + h);
  grad.addColorStop(0, '#FFFBEB');
  grad.addColorStop(0.28, '#FDE68A');
  grad.addColorStop(0.62, '#D97706');
  grad.addColorStop(1, '#F59E0B');
  ctx.fillStyle = grad;
  ctx.fillRect(ox, oy, w, h);
  ctx.strokeStyle = '#FFFBEB';
  ctx.lineWidth = 2;
  ctx.strokeRect(ox + 3, oy + 3, w - 6, h - 6);
  ctx.strokeStyle = 'rgba(180, 83, 9, 0.62)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(ox + 9, oy + 9, w - 18, h - 18);
  // Subtle radiant bezel ticks along borders
  ctx.fillStyle = '#FFFBEB';
  for (let p = 14; p < w - 12; p += 10) {
    ctx.fillRect(ox + p, oy + 5, 3, 2);
    ctx.fillRect(ox + p, oy + h - 7, 3, 2);
  }
}

function drawPeacockGem(ctx: CanvasRenderingContext2D, ox: number, oy: number, w: number, h: number) {
  const cx = ox + w * 0.5;
  const cy = oy + h * 0.5;
  const grad = ctx.createRadialGradient(cx, cy, 3, cx, cy, 30);
  grad.addColorStop(0, '#0F172A');
  grad.addColorStop(0.26, '#1D4ED8');
  grad.addColorStop(0.52, '#06B6D4');
  grad.addColorStop(0.78, '#10B981');
  grad.addColorStop(1, '#F59E0B');
  ctx.fillStyle = grad;
  ctx.fillRect(ox, oy, w, h);
  // Crisp peacock-eye iris glint
  ctx.strokeStyle = 'rgba(254, 240, 138, 0.6)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 18, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#E0F2FE';
  ctx.fillRect(cx - 4, cy - 5, 4, 4);
}

function drawIvoryTrim(ctx: CanvasRenderingContext2D, ox: number, oy: number, w: number, h: number) {
  const grad = ctx.createLinearGradient(ox, oy, ox, oy + h);
  grad.addColorStop(0, '#FFFBEB');
  grad.addColorStop(0.58, '#FEF3C7');
  grad.addColorStop(1, '#D97706');
  ctx.fillStyle = grad;
  ctx.fillRect(ox, oy, w, h);
  ctx.fillStyle = '#92400E';
  ctx.fillRect(ox, oy + h - 7, w, 5);
  ctx.fillStyle = '#FEF08A';
  ctx.fillRect(ox, oy + h - 10, w, 2);
}

export function renderVishnuTextureBytes(): Promise<Uint8Array> {
  if (typeof document === 'undefined') return Promise.resolve(FALLBACK_PNG_BYTES);
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return Promise.resolve(FALLBACK_PNG_BYTES);

  drawVishnuSkin(ctx, 0, 0, size, size);
  drawVishnuSkin(ctx, 0, 0, 64, 64);
  drawRoyalGold(ctx, 64, 0, 64, 64);
  drawSaffronDhoti(ctx, 128, 0, 64, 64);
  drawRoyalSilk(ctx, 192, 0, 64, 64);
  drawVishnuFace(ctx, 0, 64, 128, 80);
  drawSudarshana(ctx, 128, 64, 64, 64);
  drawConch(ctx, 192, 64, 64, 64);
  drawFlowerGarland(ctx, 0, 144, 64, 64);
  drawPinkLotus(ctx, 64, 144, 64, 64);
  drawMandalaHalo(ctx, 128, 144, 64, 64);
  drawPeacockGem(ctx, 192, 144, 64, 64);
  drawIvoryTrim(ctx, 0, 208, 128, 48);

  return canvasToPngBytes(canvas);
}

/**
 * 128x128 Suryaputra Armour texture atlas matching the Karna concept sheet & PDF §5.2:
 *   [0,  0]  64x64   Dark bronze-obsidian plate with crimson insets & sun-gold beveled trim
 *   [64, 0]  64x64   Blazing sun-gold solar emblem / chest medallion (restrained emissive core)
 *   [0, 64]  64x64   Deep crimson royal solar cape with golden sun insignia & lower embroidery
 *   [64,64]  64x64   Metallic sun-gold hammered plate, warm amber highlights & ruby inlay
 */
export function renderSuryaputraArmourTextureBytes(): Promise<Uint8Array> {
  if (typeof document === 'undefined') return Promise.resolve(FALLBACK_PNG_BYTES);
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return Promise.resolve(FALLBACK_PNG_BYTES);

  // [0,0,64,64] Dark bronze-obsidian armor plate with shaded bevels, crimson insets & sun-gold trim
  const pGrad = ctx.createLinearGradient(0, 0, 64, 64);
  pGrad.addColorStop(0, '#2B1B15');
  pGrad.addColorStop(0.5, '#1A1110');
  pGrad.addColorStop(1, '#0F0A0A');
  ctx.fillStyle = pGrad;
  ctx.fillRect(0, 0, 64, 64);
  ctx.strokeStyle = '#D97706';
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, 60, 60);
  ctx.strokeStyle = 'rgba(254, 243, 199, 0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(5, 5, 54, 54);
  // Crimson recessed inlays
  ctx.fillStyle = '#7F1D1D';
  ctx.fillRect(9, 9, 46, 15);
  ctx.fillRect(9, 36, 46, 19);
  ctx.fillStyle = '#991B1B';
  ctx.fillRect(11, 11, 42, 4);
  ctx.fillRect(11, 38, 42, 4);
  // Central engraved gold-amber spine & belt line
  ctx.fillStyle = '#B45309';
  ctx.fillRect(28, 7, 8, 50);
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(30, 8, 4, 48);
  ctx.fillStyle = '#FDE68A';
  ctx.fillRect(7, 28, 50, 2.5);
  // Corner bronze rivets
  ctx.fillStyle = '#FDE68A';
  for (const [rx, ry] of [[8, 8], [54, 8], [8, 54], [54, 54]]) {
    ctx.fillRect(rx, ry, 2, 2);
  }

  // [64,0,64,64] Blazing Solar Kavacha sunburst medallion (restrained core glow, crisp metallic rays)
  ctx.fillStyle = '#451A03';
  ctx.fillRect(64, 0, 64, 64);
  const sunGrad = ctx.createRadialGradient(96, 32, 3, 96, 32, 29);
  sunGrad.addColorStop(0, '#FFFBEB');
  sunGrad.addColorStop(0.22, '#FEF08A');
  sunGrad.addColorStop(0.52, '#F59E0B');
  sunGrad.addColorStop(0.84, '#B45309');
  sunGrad.addColorStop(1, '#451A03');
  ctx.fillStyle = sunGrad;
  ctx.fillRect(64, 0, 64, 64);
  ctx.strokeStyle = '#78350F';
  ctx.lineWidth = 2;
  ctx.strokeRect(66, 2, 60, 60);
  ctx.strokeStyle = '#FEF3C7';
  ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    const a = (Math.PI * 2 * i) / 12;
    const len = i % 2 === 0 ? 27 : 20;
    ctx.beginPath();
    ctx.moveTo(96 + Math.cos(a) * 8, 32 + Math.sin(a) * 8);
    ctx.lineTo(96 + Math.cos(a) * len, 32 + Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.strokeStyle = '#D97706';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(96, 32, 11, 0, Math.PI * 2);
  ctx.stroke();

  // [0,64,64,64] Royal deep crimson solar cape with golden sun insignia & lower embroidery
  const capeGrad = ctx.createLinearGradient(0, 64, 0, 128);
  capeGrad.addColorStop(0, '#6B1212');
  capeGrad.addColorStop(0.55, '#991B1B');
  capeGrad.addColorStop(1, '#450A0A');
  ctx.fillStyle = capeGrad;
  ctx.fillRect(0, 64, 64, 64);
  // Subtle woven fabric folds
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  for (let x = 10; x < 56; x += 14) {
    ctx.fillRect(x, 66, 3, 58);
  }
  // Fine gold border & lower-edge filigree
  ctx.strokeStyle = '#D97706';
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 66, 60, 60);
  ctx.fillStyle = '#FDE68A';
  for (let x = 8; x < 56; x += 8) {
    ctx.fillRect(x, 120, 4, 3);
  }
  // Golden solar crest emblem on upper-mid back
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.arc(32, 90, 9.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FEF08A';
  ctx.beginPath();
  ctx.arc(32, 90, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FDE68A';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI * 2 * i) / 8;
    ctx.beginPath();
    ctx.moveTo(32 + Math.cos(a) * 10, 90 + Math.sin(a) * 10);
    ctx.lineTo(32 + Math.cos(a) * 16, 90 + Math.sin(a) * 16);
    ctx.stroke();
  }

  // [64,64,64,64] Metallic sun-gold plate, warm amber highlights, bronze shadows & ruby jewel inlay
  const gGrad = ctx.createLinearGradient(64, 64, 128, 128);
  gGrad.addColorStop(0, '#78350F');
  gGrad.addColorStop(0.28, '#D97706');
  gGrad.addColorStop(0.52, '#FDE68A');
  gGrad.addColorStop(0.76, '#B45309');
  gGrad.addColorStop(1, '#5C2506');
  ctx.fillStyle = gGrad;
  ctx.fillRect(64, 64, 64, 64);
  // Subtle engraved sun-ray bevel lines
  ctx.strokeStyle = 'rgba(255, 251, 235, 0.45)';
  ctx.lineWidth = 1.4;
  ctx.strokeRect(66, 66, 60, 60);
  ctx.strokeStyle = 'rgba(120, 53, 15, 0.5)';
  ctx.strokeRect(70, 70, 52, 52);
  // Central royal ruby inlay
  ctx.fillStyle = '#B91C1C';
  ctx.fillRect(90, 88, 12, 16);
  ctx.fillStyle = '#F87171';
  ctx.fillRect(92, 90, 4, 6);

  return canvasToPngBytes(canvas);
}

/** Crisp 64x64 HD inventory icon for each Suryaputra Armour piece */
export function renderSuryaputraPieceIconBytes(
  slot: 'crown' | 'kavacha' | 'bracers' | 'greaves'
): Promise<Uint8Array> {
  if (typeof document === 'undefined') return Promise.resolve(FALLBACK_PNG_BYTES);
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (!ctx) return Promise.resolve(FALLBACK_PNG_BYTES);

  // Warm solar aura backing
  const bg = ctx.createRadialGradient(32, 32, 3, 32, 32, 30);
  bg.addColorStop(0, 'rgba(254, 240, 138, 0.55)');
  bg.addColorStop(0.65, 'rgba(245, 158, 11, 0.2)');
  bg.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 64, 64);

  const gold = ctx.createLinearGradient(12, 8, 52, 56);
  gold.addColorStop(0, '#FEF08A');
  gold.addColorStop(0.45, '#F59E0B');
  gold.addColorStop(1, '#92400E');
  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = 1.6;

  if (slot === 'crown') {
    ctx.fillStyle = gold;
    ctx.beginPath();
    ctx.moveTo(10, 44);
    ctx.lineTo(14, 20);
    ctx.lineTo(24, 30);
    ctx.lineTo(32, 10);
    ctx.lineTo(40, 30);
    ctx.lineTo(50, 20);
    ctx.lineTo(54, 44);
    ctx.lineTo(44, 50);
    ctx.lineTo(20, 50);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(28, 28, 8, 12);
    ctx.fillStyle = '#1A1110';
    ctx.fillRect(20, 42, 24, 8);
  } else if (slot === 'kavacha') {
    ctx.fillStyle = '#991B1B';
    ctx.fillRect(10, 14, 44, 38);
    ctx.fillStyle = gold;
    ctx.beginPath();
    ctx.moveTo(8, 18);
    ctx.lineTo(20, 10);
    ctx.lineTo(44, 10);
    ctx.lineTo(56, 18);
    ctx.lineTo(50, 32);
    ctx.lineTo(44, 54);
    ctx.lineTo(20, 54);
    ctx.lineTo(14, 32);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Blazing solar medallion in center
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(32, 28, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  } else if (slot === 'bracers') {
    ctx.fillStyle = '#1A1110';
    ctx.fillRect(16, 12, 32, 42);
    ctx.fillStyle = gold;
    ctx.fillRect(14, 10, 36, 10);
    ctx.fillRect(14, 20, 13, 34);
    ctx.fillRect(37, 20, 13, 34);
    ctx.fillStyle = '#B91C1C';
    ctx.fillRect(27, 20, 10, 26);
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(28, 12, 8, 6);
  } else {
    ctx.fillStyle = gold;
    ctx.beginPath();
    ctx.moveTo(12, 16);
    ctx.lineTo(28, 16);
    ctx.lineTo(28, 48);
    ctx.lineTo(10, 48);
    ctx.closePath();
    ctx.moveTo(36, 16);
    ctx.lineTo(52, 16);
    ctx.lineTo(54, 48);
    ctx.lineTo(36, 48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#B91C1C';
    ctx.fillRect(14, 26, 10, 10);
    ctx.fillRect(40, 26, 10, 10);
  }

  return canvasToPngBytes(canvas);
}

function canvasToPngBytes(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        resolve(FALLBACK_PNG_BYTES);
        return;
      }
      blob
        .arrayBuffer()
        .then((buf) => resolve(new Uint8Array(buf)))
        .catch(() => resolve(FALLBACK_PNG_BYTES));
    }, 'image/png');
  });
}

export function getVishnuFallbackPng(): Uint8Array {
  return FALLBACK_PNG_BYTES;
}

export function getSuryaputraFallbackPng(): Uint8Array {
  return FALLBACK_PNG_BYTES;
}
