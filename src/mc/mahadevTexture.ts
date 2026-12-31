/**
 * High-Definition 256x256 Bedrock texture atlas for Boss 03: Mahadev
 * Faithfully matching Mahadev_Boss_03_Design_Guide.pdf Page 1:
 *  - Serene cobalt-blue-ash skin, crisp white Tripundra forehead lines, luminous cyan eyes
 *  - Dark matted Jata hair with slate vertical lock highlights
 *  - Beaded golden Rudraksha mala chains & diagonal obsidian sacred strap
 *  - Tiger-skin & obsidian ascetic dhoti wrap + hanging royal gold/cobalt sash
 *  - Ivory-gold glowing Crescent Moon Halo & vertical cyan-gold Third Eye
 *  - Ornate carved bronze-gold Trishul shaft, damaru drum & blazing cyan-white prongs
 * Plus 128x128 HD 3D texture for the Mahavira Sword & crisp 64x64 inventory icon.
 *
 * Atlas Regions (256x256, per-face UV mapped):
 *   [0,   0]  64x64   Serene cobalt-blue-ash divine skin
 *   [64,  0]  64x64   Dark matted indigo-obsidian Jata hair
 *   [128, 0]  64x64   Beaded golden Rudraksha mala & strap
 *   [192, 0]  64x64   Hammered royal gold armlets / belt / trim
 *   [0,  64]  128x80  Noble calm face (3 white Tripundra lines, serene glowing cyan eyes)
 *   [128,64]  128x80  Blazing electric cyan-white Trishul energy blade
 *   [0, 144]  64x64   Tiger-skin & obsidian ascetic dhoti wrap
 *   [64,144]  64x64   Ivory-gold luminous Crescent Moon Halo
 *   [128,144] 64x64   Glowing cyan-gold vertical Third Eye (Ajna)
 *   [192,144] 64x64   Bronze-gold carved Trishul shaft & Damaru drum
 *   [0, 208]  64x48   Glowing cyan Om chest/sash emblem
 */

const FALLBACK_PNG_BYTES = Uint8Array.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4,
  0x89, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x44, 0x41, 0x54, 0x78, 0x9c, 0x63, 0x60, 0xa8, 0xdf, 0xff,
  0x03, 0x00, 0x04, 0x3b, 0x01, 0xb7, 0x7a, 0x91, 0x3c, 0x12, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45,
  0x4e, 0x44, 0xae, 0x42, 0x60, 0x82,
]);

function drawBlueAshSkin(ctx: CanvasRenderingContext2D, ox: number, oy: number, w: number, h: number) {
  const grad = ctx.createLinearGradient(ox, oy, ox + w, oy + h);
  grad.addColorStop(0, '#6293BB');
  grad.addColorStop(0.45, '#41739C');
  grad.addColorStop(1, '#234666');
  ctx.fillStyle = grad;
  ctx.fillRect(ox, oy, w, h);
  // Subtle Himalayan vibhuti ash dusting & calm ambient sky highlight
  ctx.fillStyle = 'rgba(226, 238, 248, 0.16)';
  ctx.fillRect(ox + 6, oy + 5, w - 12, 6);
  ctx.fillRect(ox + 8, oy + 24, w - 16, 4);
  ctx.fillStyle = 'rgba(203, 224, 242, 0.08)';
  ctx.fillRect(ox + 10, oy + 40, w - 20, 4);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.18)';
  ctx.fillRect(ox, oy + h - 8, w, 8);
}

function drawJataHair(ctx: CanvasRenderingContext2D, ox: number, oy: number, w: number, h: number) {
  ctx.fillStyle = '#0B111E';
  ctx.fillRect(ox, oy, w, h);
  for (let x = 0; x < w; x += 6) {
    ctx.fillStyle = x % 12 === 0 ? '#1F2D49' : '#141E33';
    ctx.fillRect(ox + x, oy, 4, h);
    ctx.fillStyle = '#090E1A';
    ctx.fillRect(ox + x + 4, oy, 2, h);
    // Subtle coiled lock highlight ridge
    ctx.fillStyle = '#3C537D';
    ctx.fillRect(ox + x + 1, oy + 2, 1, h - 4);
    ctx.fillStyle = 'rgba(186, 204, 230, 0.22)';
    ctx.fillRect(ox + x + 1, oy + 6, 1, 8);
  }
}

function drawRudraksha(ctx: CanvasRenderingContext2D, ox: number, oy: number, w: number, h: number) {
  ctx.fillStyle = '#1C110D';
  ctx.fillRect(ox, oy, w, h);
  // Subtle braided thread joining each bead row
  ctx.fillStyle = '#4A2B18';
  for (let y = 6; y < h; y += 10) {
    ctx.fillRect(ox, oy + y, w, 1.5);
  }
  for (let y = 4; y < h; y += 10) {
    for (let x = 4; x < w; x += 10) {
      ctx.fillStyle = '#522510';
      ctx.beginPath();
      ctx.arc(ox + x + 2, oy + y + 2, 4.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7C3D1C';
      ctx.beginPath();
      ctx.arc(ox + x + 1.8, oy + y + 1.8, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#C27435';
      ctx.beginPath();
      ctx.arc(ox + x + 1.4, oy + y + 1.4, 2.0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F0D2AB';
      ctx.fillRect(ox + x, oy + y, 1.4, 1.4);
    }
  }
}

function drawRoyalGold(ctx: CanvasRenderingContext2D, ox: number, oy: number, w: number, h: number) {
  const grad = ctx.createLinearGradient(ox, oy, ox + w, oy + h);
  grad.addColorStop(0, '#724317');
  grad.addColorStop(0.38, '#CC973C');
  grad.addColorStop(0.65, '#F6E8BE');
  grad.addColorStop(1, '#84561E');
  ctx.fillStyle = grad;
  ctx.fillRect(ox, oy, w, h);
  ctx.strokeStyle = '#52320C';
  ctx.lineWidth = 2;
  ctx.strokeRect(ox + 2, oy + 2, w - 4, h - 4);
  ctx.strokeStyle = 'rgba(254, 243, 199, 0.55)';
  ctx.lineWidth = 1;
  ctx.strokeRect(ox + 5, oy + 5, w - 10, h - 10);
}

function drawMahadevFace(ctx: CanvasRenderingContext2D, ox: number, oy: number, w: number, h: number) {
  drawBlueAshSkin(ctx, ox, oy, w, h);
  // Subtle serene cheekbone, temple & jawline modeling
  ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
  ctx.fillRect(ox, oy + h - 12, w, 12);
  ctx.fillRect(ox, oy + 10, 12, h - 22);
  ctx.fillRect(ox + w - 12, oy + 10, 12, h - 22);
  ctx.fillStyle = 'rgba(226, 240, 252, 0.18)';
  ctx.fillRect(ox + 18, oy + 52, 22, 5);
  ctx.fillRect(ox + w - 40, oy + 52, 22, 5);
  ctx.fillStyle = 'rgba(241, 245, 249, 0.90)';
  // Crisp refined sacred white Tripundra (three fine horizontal ash lines)
  ctx.fillRect(ox + 24, oy + 12, w - 48, 3.0);
  ctx.fillRect(ox + 21, oy + 19, w - 42, 3.0);
  ctx.fillRect(ox + 25, oy + 26, w - 50, 3.0);
  // Dignified calm subtly arched brows
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(ox + 20, oy + 35, 28, 3.0);
  ctx.fillRect(ox + w - 48, oy + 35, 28, 3.0);
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(ox + 24, oy + 34, 18, 1.5);
  ctx.fillRect(ox + w - 42, oy + 34, 18, 1.5);
  // Calm meditative eyes (serene ice-blue iris, poised upper lid, gentle catchlight)
  for (const ex of [ox + 24, ox + w - 46]) {
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(ex - 1, oy + 41, 24, 10);
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(ex + 1, oy + 42.5, 20, 7);
    ctx.fillStyle = '#1E5B88';
    ctx.fillRect(ex + 6, oy + 42.5, 10, 7);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(ex + 7.5, oy + 46, 7, 2.2);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(ex + 8.5, oy + 44, 5, 4);
    ctx.fillStyle = '#F0F9FF';
    ctx.fillRect(ex + 9, oy + 43.2, 2, 2);
  }
  // Subtle nose bridge highlight & tranquil composed lips
  ctx.fillStyle = 'rgba(226, 240, 252, 0.36)';
  ctx.fillRect(ox + w * 0.5 - 2.5, oy + 41, 5, 16);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
  ctx.fillRect(ox + w * 0.5 - 5, oy + 57, 10, 2);
  ctx.fillStyle = '#1E3A5F';
  ctx.fillRect(ox + w * 0.5 - 10, oy + 65, 20, 2.5);
  ctx.fillStyle = 'rgba(226, 240, 252, 0.26)';
  ctx.fillRect(ox + w * 0.5 - 6, oy + 67.5, 12, 1.5);
}

function drawTrishulEnergy(ctx: CanvasRenderingContext2D, ox: number, oy: number, w: number, h: number) {
  const grad = ctx.createLinearGradient(ox, oy, ox + w, oy);
  grad.addColorStop(0, '#0C4A6E');
  grad.addColorStop(0.28, '#38BDF8');
  grad.addColorStop(0.5, '#F8FAFC');
  grad.addColorStop(0.72, '#38BDF8');
  grad.addColorStop(1, '#0C4A6E');
  ctx.fillStyle = grad;
  ctx.fillRect(ox, oy, w, h);
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.8)';
  ctx.lineWidth = 2;
  ctx.strokeRect(ox + 6, oy + 4, w - 12, h - 8);
  // Sharp central fuller glint line
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(ox + w * 0.5 - 1.5, oy + 6, 3, h - 12);
}

function drawTigerDhoti(ctx: CanvasRenderingContext2D, ox: number, oy: number, w: number, h: number) {
  const grad = ctx.createLinearGradient(ox, oy, ox, oy + h);
  grad.addColorStop(0, '#BD6D24');
  grad.addColorStop(0.5, '#8F4815');
  grad.addColorStop(1, '#4A2309');
  ctx.fillStyle = grad;
  ctx.fillRect(ox, oy, w, h);
  // Organic tiger stripes
  ctx.fillStyle = '#1B0D07';
  for (let y = 4; y < h; y += 11) {
    ctx.beginPath();
    ctx.moveTo(ox, oy + y);
    ctx.lineTo(ox + w * 0.55, oy + y + 4);
    ctx.lineTo(ox + w * 0.45, oy + y + 8);
    ctx.lineTo(ox, oy + y + 5);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(ox + w, oy + y + 5);
    ctx.lineTo(ox + w * 0.48, oy + y + 8);
    ctx.lineTo(ox + w * 0.58, oy + y + 12);
    ctx.lineTo(ox + w, oy + y + 9);
    ctx.closePath();
    ctx.fill();
  }
  // Vertical draped cloth fold shadows separating fabric pleats
  for (let x = 12; x < w; x += 16) {
    ctx.fillStyle = 'rgba(20, 9, 4, 0.28)';
    ctx.fillRect(ox + x, oy, 3, h - 5);
    ctx.fillStyle = 'rgba(245, 200, 140, 0.14)';
    ctx.fillRect(ox + x + 3, oy, 2, h - 5);
  }
  ctx.fillStyle = '#C9953B';
  ctx.fillRect(ox, oy + h - 5, w, 3);
  ctx.fillStyle = '#F6E8BE';
  ctx.fillRect(ox, oy + h - 5, w, 1);
}

function drawMoonHalo(ctx: CanvasRenderingContext2D, ox: number, oy: number, w: number, h: number) {
  const grad = ctx.createLinearGradient(ox, oy, ox + w, oy + h);
  grad.addColorStop(0, '#FFFFFF');
  grad.addColorStop(0.45, '#E2E8F0');
  grad.addColorStop(0.8, '#BAE6FD');
  grad.addColorStop(1, '#CBD5E1');
  ctx.fillStyle = grad;
  ctx.fillRect(ox, oy, w, h);
}

function drawThirdEye(ctx: CanvasRenderingContext2D, ox: number, oy: number, w: number, h: number) {
  ctx.fillStyle = '#264B6C';
  ctx.fillRect(ox, oy, w, h);
  const cx = ox + w * 0.5;
  const cy = oy + h * 0.5;
  const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, 22);
  grad.addColorStop(0, '#FFFFFF');
  grad.addColorStop(0.4, '#7DD3FC');
  grad.addColorStop(0.75, '#0369A1');
  grad.addColorStop(1, 'rgba(38, 75, 108, 0.2)');
  ctx.fillStyle = grad;
  ctx.fillRect(ox, oy, w, h);
  ctx.fillStyle = '#BAE6FD';
  ctx.beginPath();
  ctx.ellipse(cx, cy, 6, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.ellipse(cx, cy, 3.2, 10, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawTrishulShaft(ctx: CanvasRenderingContext2D, ox: number, oy: number, w: number, h: number) {
  const grad = ctx.createLinearGradient(ox, oy, ox + w, oy);
  grad.addColorStop(0, '#6B2F0C');
  grad.addColorStop(0.45, '#E59B28');
  grad.addColorStop(0.58, '#FDE68A');
  grad.addColorStop(1, '#3D1703');
  ctx.fillStyle = grad;
  ctx.fillRect(ox, oy, w, h);
  for (let y = 6; y < h; y += 14) {
    ctx.fillStyle = '#3D1703';
    ctx.fillRect(ox, oy + y + 3, w, 1.5);
    ctx.fillStyle = '#FDE68A';
    ctx.fillRect(ox, oy + y, w, 3);
  }
}

function drawOmSash(ctx: CanvasRenderingContext2D, ox: number, oy: number, w: number, h: number) {
  ctx.fillStyle = '#0C2D48';
  ctx.fillRect(ox, oy, w, h);
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 3;
  ctx.strokeRect(ox + 2, oy + 2, w - 4, h - 4);
  drawOmGlyph(ctx, ox + w * 0.5, oy + h * 0.53, 0.72, '#E0F2FE', '#38BDF8', 1.25);
}

export function renderMahadevTextureBytes(): Promise<Uint8Array> {
  if (typeof document === 'undefined') {
    return Promise.resolve(FALLBACK_PNG_BYTES);
  }
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return Promise.resolve(FALLBACK_PNG_BYTES);

  drawBlueAshSkin(ctx, 0, 0, size, size);
  drawBlueAshSkin(ctx, 0, 0, 64, 64);
  drawJataHair(ctx, 64, 0, 64, 64);
  drawRudraksha(ctx, 128, 0, 64, 64);
  drawRoyalGold(ctx, 192, 0, 64, 64);
  drawMahadevFace(ctx, 0, 64, 128, 80);
  drawTrishulEnergy(ctx, 128, 64, 128, 80);
  drawTigerDhoti(ctx, 0, 144, 64, 64);
  drawMoonHalo(ctx, 64, 144, 64, 64);
  drawThirdEye(ctx, 128, 144, 64, 64);
  drawTrishulShaft(ctx, 192, 144, 64, 64);
  drawOmSash(ctx, 0, 208, 64, 48);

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

/**
 * Font-independent sculptural vector Om (ॐ) glyph renderer.
 * Draws the exact rounded curves, sweeping tail, chandra-crescent, and bindu dot
 * cleanly in Canvas2D on EVERY platform (desktop, mobile, Android/MCPE) with zero
 * missing-font tofu fallback boxes!
 */
function drawOmGlyph(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  color: string,
  glowColor?: string,
  lineWidthScale = 1
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  if (glowColor) {
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 7;
  }

  // Main upper-left & lower-left "3"-like body loop (U/A curves)
  ctx.lineWidth = 4.2 * lineWidthScale;
  ctx.beginPath();
  ctx.moveTo(-12.5, -6.5);
  ctx.bezierCurveTo(-11.5, -14.5, 1.5, -15.5, 2.2, -6.8);
  ctx.bezierCurveTo(2.6, -1.8, -2.6, 0.2, -7.2, 0.4);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-6.2, 0.2);
  ctx.bezierCurveTo(3.5, -0.5, 6.2, 10.5, -1.2, 14.5);
  ctx.bezierCurveTo(-7.8, 17.8, -16.8, 12.2, -16.2, 3.8);
  ctx.stroke();

  // Flowing sweeping right tail curve rising upward
  ctx.lineWidth = 3.9 * lineWidthScale;
  ctx.beginPath();
  ctx.moveTo(1.2, 2.5);
  ctx.bezierCurveTo(5.8, -2.2, 13.8, -1.5, 15.2, 5.2);
  ctx.bezierCurveTo(16.6, 12.2, 9.2, 16.4, 3.5, 10.8);
  ctx.stroke();

  // Graceful curved Chandrabindu crescent arc overhead
  ctx.lineWidth = 3.1 * lineWidthScale;
  ctx.beginPath();
  ctx.moveTo(-0.5, -15.2);
  ctx.quadraticCurveTo(8.5, -8.5, 16.5, -15.8);
  ctx.stroke();

  // Radiant Bindu dot nested above crescent
  ctx.beginPath();
  ctx.arc(8.2, -18.2, 2.9 * lineWidthScale, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Draws the ornate baroque golden lotus & flame aura accents shared by the
 * Mahavira Sword 128x128 HD icon matching Front View of the reference sheet.
 */
function drawMahaviraSwordOnCanvas(canvas: HTMLCanvasElement): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const s = canvas.width;
  const k = s / 128; // native 128x128 coordinate space
  ctx.clearRect(0, 0, s, s);

  ctx.save();
  ctx.scale(k, k);
  ctx.translate(64, 64);
  ctx.rotate((45 * Math.PI) / 180);
  ctx.translate(-64, -64);

  // Radiant blue outer fire halo wrapping the entire blade
  const aura = ctx.createRadialGradient(64, 38, 4, 64, 42, 42);
  aura.addColorStop(0, 'rgba(224, 242, 254, 0.85)');
  aura.addColorStop(0.35, 'rgba(56, 189, 248, 0.55)');
  aura.addColorStop(0.7, 'rgba(2, 132, 199, 0.22)');
  aura.addColorStop(1, 'rgba(14, 165, 233, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.ellipse(64, 40, 22, 42, 0, 0, Math.PI * 2);
  ctx.fill();

  // Electric azure flame wisps licking around the blade
  ctx.fillStyle = '#0284C7';
  ctx.beginPath();
  ctx.moveTo(54, 62);
  ctx.quadraticCurveTo(42, 44, 52, 26);
  ctx.quadraticCurveTo(48, 16, 64, 2);
  ctx.quadraticCurveTo(80, 16, 76, 26);
  ctx.quadraticCurveTo(86, 44, 74, 62);
  ctx.closePath();
  ctx.fill();

  // Bright cyan inner fire tongues
  ctx.fillStyle = '#38BDF8';
  ctx.beginPath();
  ctx.moveTo(56, 60);
  ctx.quadraticCurveTo(47, 44, 56, 24);
  ctx.lineTo(64, 4);
  ctx.lineTo(72, 24);
  ctx.quadraticCurveTo(81, 44, 72, 60);
  ctx.closePath();
  ctx.fill();

  // Sharp beveled midnight-indigo blade body
  const bladeGrad = ctx.createLinearGradient(54, 0, 74, 0);
  bladeGrad.addColorStop(0, '#E0F2FE');
  bladeGrad.addColorStop(0.2, '#38BDF8');
  bladeGrad.addColorStop(0.42, '#0B1739');
  bladeGrad.addColorStop(0.5, '#1D4ED8');
  bladeGrad.addColorStop(0.58, '#0B1739');
  bladeGrad.addColorStop(0.8, '#38BDF8');
  bladeGrad.addColorStop(1, '#E0F2FE');
  ctx.fillStyle = bladeGrad;
  ctx.beginPath();
  ctx.moveTo(64, 3);
  ctx.lineTo(73, 28);
  ctx.lineTo(72, 66);
  ctx.lineTo(56, 66);
  ctx.lineTo(55, 28);
  ctx.closePath();
  ctx.fill();

  // Crisp glowing white-cyan fuller spine near the tip
  ctx.strokeStyle = '#BAE6FD';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(64, 4);
  ctx.lineTo(64, 32);
  ctx.stroke();

  // Prominent glowing white-cyan vector Om etched right in the blade fuller!
  drawOmGlyph(ctx, 64, 45.5, 0.34, '#FFFFFF', '#38BDF8', 1.25);

  // Ornate baroque golden lotus throat clasping up the lower third of the blade
  ctx.fillStyle = '#B45309';
  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(51, 66);
  ctx.quadraticCurveTo(53, 52, 57.5, 48);
  ctx.lineTo(59, 60);
  ctx.lineTo(64, 54);
  ctx.lineTo(69, 60);
  ctx.lineTo(70.5, 48);
  ctx.quadraticCurveTo(75, 52, 77, 66);
  ctx.lineTo(72, 72);
  ctx.lineTo(56, 72);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Huge sculptural golden winged crossguard with swept horn quillons
  const goldGrad = ctx.createLinearGradient(34, 62, 94, 84);
  goldGrad.addColorStop(0, '#92400E');
  goldGrad.addColorStop(0.35, '#F59E0B');
  goldGrad.addColorStop(0.55, '#FEF08A');
  goldGrad.addColorStop(1, '#B45309');
  ctx.fillStyle = goldGrad;
  ctx.beginPath();
  ctx.moveTo(31, 68);
  ctx.quadraticCurveTo(42, 60, 52, 68);
  ctx.lineTo(64, 60);
  ctx.lineTo(76, 68);
  ctx.quadraticCurveTo(86, 60, 97, 68);
  ctx.quadraticCurveTo(92, 75, 86, 76);
  ctx.lineTo(92, 83);
  ctx.quadraticCurveTo(81, 80, 74, 82);
  ctx.lineTo(64, 89);
  ctx.lineTo(54, 82);
  ctx.quadraticCurveTo(47, 80, 36, 83);
  ctx.lineTo(42, 76);
  ctx.quadraticCurveTo(36, 75, 31, 68);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Central luminous sapphire Om medallion in crossguard
  ctx.fillStyle = '#0369A1';
  ctx.beginPath();
  ctx.arc(64, 74, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FCD34D';
  ctx.lineWidth = 2.6;
  ctx.stroke();

  const medGrad = ctx.createRadialGradient(64, 74, 1, 64, 74, 9.5);
  medGrad.addColorStop(0, '#38BDF8');
  medGrad.addColorStop(0.65, '#0284C7');
  medGrad.addColorStop(1, '#0B1739');
  ctx.fillStyle = medGrad;
  ctx.beginPath();
  ctx.arc(64, 74, 8.6, 0, Math.PI * 2);
  ctx.fill();

  drawOmGlyph(ctx, 64, 74.8, 0.36, '#FFFFFF', '#7DD3FC', 1.3);

  // Dark obsidian grip with tight electric-cyan spiral wraps & gold collars
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(57, 87, 14, 3.6);
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(59, 90, 10, 19);
  ctx.strokeStyle = '#38BDF8';
  ctx.lineWidth = 2.1;
  for (let y = 92; y <= 106; y += 5) {
    ctx.beginPath();
    ctx.moveTo(59, y);
    ctx.lineTo(69, y + 3);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(69, y);
    ctx.lineTo(59, y + 3);
    ctx.stroke();
  }
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(57, 107.5, 14, 3.5);

  // Golden sweeping claw cradle holding royal sapphire diamond crystal pommel
  ctx.fillStyle = '#D97706';
  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(54, 111);
  ctx.lineTo(74, 111);
  ctx.lineTo(70, 120);
  ctx.lineTo(58, 120);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#0284C7';
  ctx.beginPath();
  ctx.moveTo(64, 125);
  ctx.lineTo(71.5, 116.5);
  ctx.lineTo(64, 109.5);
  ctx.lineTo(56.5, 116.5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#BAE6FD';
  ctx.beginPath();
  ctx.moveTo(64, 110.8);
  ctx.lineTo(68.2, 116.5);
  ctx.lineTo(64, 118.2);
  ctx.lineTo(59.8, 116.5);
  ctx.closePath();
  ctx.fill();

  ctx.restore();

  // Crisp glowing azure spark motes around the blade
  ctx.fillStyle = '#E0F2FE';
  ctx.fillRect(88, 22, 4, 4);
  ctx.fillRect(102, 42, 3, 3);
  ctx.fillStyle = '#38BDF8';
  ctx.fillRect(42, 48, 4, 4);
  ctx.fillStyle = '#FEF08A';
  ctx.fillRect(46, 78, 3, 3);
}

/**
 * Ultra-crisp 256x256 3D texture atlas for the Mahavira Sword attachable geometry
 * matching EVERY view of the official concept sheet (Front View, Side View, Back View):
 *   [0,   0]  64x192  Full-length blade front/back (golden lotus base, dark indigo fuller,
 *                     prominent glowing vector Om rune, electric-cyan bevels, white spear tip)
 *   [64,  0]  64x64   Front View crossguard: glowing sapphire Om medallion inside gold bezel
 *   [128, 0]  64x64   Back View crossguard: sculpted golden 4-point star boss + cyan crystal heart
 *   [192, 0]  64x64   Hammered ancient royal gold filigree (crossguard, lotus throat, collars)
 *   [64, 64]  64x64   Obsidian leather grip with crisp cyan-blue spiral cross-wraps
 *   [128,64]  64x64   Faceted royal sapphire diamond pommel crystal
 *   [192,64]  64x192  Glowing electric azure divine flame aura ribbon (alpha-cutout silhouette!)
 *   [0, 192] 128x64   Side View blade edge/spine bevel with gold ribs & electric-cyan edge
 */
export function renderMahaviraSwordModelTextureBytes(): Promise<Uint8Array> {
  if (typeof document === 'undefined') {
    return Promise.resolve(FALLBACK_PNG_BYTES);
  }
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return Promise.resolve(FALLBACK_PNG_BYTES);
  ctx.clearRect(0, 0, 256, 256);

  // ------------------------------------------------------------------
  // [0..64, 0..192] — Full-length beveled blade with lotus base & etched Om rune!
  // (y=0 = sharp tip, y=192 = hilt/lotus base)
  // ------------------------------------------------------------------
  const bladeGrad = ctx.createLinearGradient(0, 0, 64, 0);
  bladeGrad.addColorStop(0.0, '#E0F2FE');
  bladeGrad.addColorStop(0.14, '#38BDF8');
  bladeGrad.addColorStop(0.28, '#1D4ED8');
  bladeGrad.addColorStop(0.42, '#0A132C');
  bladeGrad.addColorStop(0.5, '#1E3A8A');
  bladeGrad.addColorStop(0.58, '#0A132C');
  bladeGrad.addColorStop(0.72, '#1D4ED8');
  bladeGrad.addColorStop(0.86, '#38BDF8');
  bladeGrad.addColorStop(1.0, '#E0F2FE');
  ctx.fillStyle = bladeGrad;
  ctx.fillRect(0, 0, 64, 192);

  // Soft ice-white brightening toward the spear tip (y = 0..56)
  const tipGrad = ctx.createLinearGradient(0, 0, 0, 64);
  tipGrad.addColorStop(0, 'rgba(255,255,255,0.88)');
  tipGrad.addColorStop(0.45, 'rgba(125,211,252,0.45)');
  tipGrad.addColorStop(1, 'rgba(56,189,248,0)');
  ctx.fillStyle = tipGrad;
  ctx.fillRect(0, 0, 64, 64);

  // Sharp glowing central fuller ridge line above & below the Om rune
  ctx.fillStyle = '#7DD3FC';
  ctx.fillRect(31, 6, 2, 74);
  ctx.fillRect(31, 132, 2, 40);

  // Crisp glowing blue-white energy vein streaks up the blade
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.72)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(10, 148);
  ctx.lineTo(14, 70);
  ctx.lineTo(26, 24);
  ctx.moveTo(54, 148);
  ctx.lineTo(50, 70);
  ctx.lineTo(38, 24);
  ctx.stroke();

  // Prominent glowing white-cyan sacred vector ॐ etched in the blade fuller!
  drawOmGlyph(ctx, 32, 108, 1.05, '#FFFFFF', '#38BDF8', 1.25);

  // Ornate golden lotus filigree clasping up the lower hilt end of the blade
  ctx.fillStyle = '#B45309';
  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, 192);
  ctx.lineTo(0, 152);
  ctx.quadraticCurveTo(10, 142, 18, 166);
  ctx.lineTo(25, 174);
  ctx.lineTo(32, 160);
  ctx.lineTo(39, 174);
  ctx.lineTo(46, 166);
  ctx.quadraticCurveTo(54, 142, 64, 152);
  ctx.lineTo(64, 192);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // ------------------------------------------------------------------
  // [64..128, 0..64] — Front View: Glowing sapphire Om medallion
  // ------------------------------------------------------------------
  ctx.fillStyle = '#B45309';
  ctx.fillRect(64, 0, 64, 64);
  const bezelGrad = ctx.createLinearGradient(64, 0, 128, 64);
  bezelGrad.addColorStop(0, '#92400E');
  bezelGrad.addColorStop(0.35, '#F59E0B');
  bezelGrad.addColorStop(0.55, '#FEF08A');
  bezelGrad.addColorStop(1, '#92400E');
  ctx.fillStyle = bezelGrad;
  ctx.fillRect(64, 0, 64, 64);

  const omBg = ctx.createRadialGradient(96, 32, 4, 96, 32, 26);
  omBg.addColorStop(0, '#38BDF8');
  omBg.addColorStop(0.55, '#0284C7');
  omBg.addColorStop(1, '#0B1739');
  ctx.fillStyle = omBg;
  ctx.beginPath();
  ctx.arc(96, 32, 25, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = 4;
  ctx.stroke();

  drawOmGlyph(ctx, 96, 34, 1.15, '#FFFFFF', '#7DD3FC', 1.3);

  // ------------------------------------------------------------------
  // [128..192, 0..64] — Back View: Golden faceted star boss + blue gem heart
  // ------------------------------------------------------------------
  ctx.fillStyle = bezelGrad;
  ctx.fillRect(128, 0, 64, 64);
  ctx.strokeStyle = '#78350F';
  ctx.lineWidth = 3;
  ctx.strokeRect(131, 3, 58, 58);

  ctx.fillStyle = '#0B1739';
  ctx.beginPath();
  ctx.arc(160, 32, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Raised golden 4-point faceted star crest
  ctx.fillStyle = '#F59E0B';
  ctx.beginPath();
  ctx.moveTo(160, 6);
  ctx.lineTo(168, 24);
  ctx.lineTo(186, 32);
  ctx.lineTo(168, 40);
  ctx.lineTo(160, 58);
  ctx.lineTo(152, 40);
  ctx.lineTo(134, 32);
  ctx.lineTo(152, 24);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Tiny cyan crystal heart at center of back star boss
  ctx.fillStyle = '#7DD3FC';
  ctx.beginPath();
  ctx.moveTo(160, 23);
  ctx.lineTo(167, 32);
  ctx.lineTo(160, 41);
  ctx.lineTo(153, 32);
  ctx.closePath();
  ctx.fill();

  // ------------------------------------------------------------------
  // [192..256, 0..64] — Hammered ancient royal gold filigree
  // ------------------------------------------------------------------
  drawRoyalGold(ctx, 192, 0, 64, 64);
  ctx.strokeStyle = '#78350F';
  ctx.lineWidth = 2;
  ctx.strokeRect(198, 8, 52, 48);
  ctx.fillStyle = '#FEF08A';
  ctx.fillRect(202, 10, 44, 6);
  ctx.fillRect(202, 48, 44, 4);

  // ------------------------------------------------------------------
  // [64..128, 64..128] — Wrapped obsidian grip with crisp cyan spiral cross-wraps
  // ------------------------------------------------------------------
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(64, 64, 64, 64);
  for (let y = 64; y < 128; y += 16) {
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(64, y + 1, 64, 13);
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(64, y);
    ctx.lineTo(128, y + 14);
    ctx.moveTo(128, y);
    ctx.lineTo(64, y + 14);
    ctx.stroke();
    ctx.strokeStyle = '#E0F2FE';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // ------------------------------------------------------------------
  // [128..192, 64..128] — Faceted royal sapphire crystal diamond pommel
  // ------------------------------------------------------------------
  const pGrad = ctx.createLinearGradient(128, 64, 192, 128);
  pGrad.addColorStop(0, '#FFFFFF');
  pGrad.addColorStop(0.28, '#7DD3FC');
  pGrad.addColorStop(0.58, '#0284C7');
  pGrad.addColorStop(1, '#1E3A8A');
  ctx.fillStyle = pGrad;
  ctx.fillRect(128, 64, 64, 64);
  ctx.strokeStyle = '#E0F2FE';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(160, 64);
  ctx.lineTo(192, 96);
  ctx.lineTo(160, 128);
  ctx.lineTo(128, 96);
  ctx.closePath();
  ctx.stroke();

  // ------------------------------------------------------------------
  // [192..256, 64..256] — Wavy glowing electric azure divine flame aura fins!
  // Uses solid bright alpha cutout silhouettes so alphaTest: 0.4 preserves razor flame tips
  // ------------------------------------------------------------------
  const flameGrad = ctx.createLinearGradient(192, 64, 256, 256);
  flameGrad.addColorStop(0, '#E0F2FE');
  flameGrad.addColorStop(0.35, '#38BDF8');
  flameGrad.addColorStop(0.75, '#0284C7');
  flameGrad.addColorStop(1, '#1D4ED8');
  ctx.fillStyle = flameGrad;
  ctx.beginPath();
  ctx.moveTo(224, 68);
  ctx.quadraticCurveTo(246, 98, 232, 128);
  ctx.quadraticCurveTo(254, 152, 236, 184);
  ctx.quadraticCurveTo(256, 214, 230, 252);
  ctx.lineTo(208, 248);
  ctx.quadraticCurveTo(196, 216, 214, 190);
  ctx.quadraticCurveTo(194, 160, 212, 134);
  ctx.quadraticCurveTo(198, 98, 224, 68);
  ctx.closePath();
  ctx.fill();

  // Inner ice-white lightning core inside the flame ribbon
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(224, 82);
  ctx.quadraticCurveTo(234, 128, 222, 178);
  ctx.quadraticCurveTo(232, 210, 218, 242);
  ctx.lineTo(214, 242);
  ctx.quadraticCurveTo(220, 206, 214, 176);
  ctx.quadraticCurveTo(222, 126, 224, 82);
  ctx.closePath();
  ctx.fill();

  // ------------------------------------------------------------------
  // [0..128, 192..256] — Blade side-view bevel/edge strip
  // ------------------------------------------------------------------
  const sideGrad = ctx.createLinearGradient(0, 192, 0, 256);
  sideGrad.addColorStop(0, '#38BDF8');
  sideGrad.addColorStop(0.5, '#0F172A');
  sideGrad.addColorStop(1, '#38BDF8');
  ctx.fillStyle = sideGrad;
  ctx.fillRect(0, 192, 128, 64);
  ctx.fillStyle = '#E0F2FE';
  ctx.fillRect(0, 221, 128, 6);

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

export function renderMahaviraSwordIconBytes(): Promise<Uint8Array> {
  if (typeof document === 'undefined') {
    return Promise.resolve(FALLBACK_PNG_BYTES);
  }
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  drawMahaviraSwordOnCanvas(canvas);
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

export function renderMahaviraSwordIconUrl(): string {
  if (typeof document === 'undefined') {
    return '';
  }
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  drawMahaviraSwordOnCanvas(canvas);
  return canvas.toDataURL('image/png');
}

export function getMahadevFallbackPng(): Uint8Array {
  return FALLBACK_PNG_BYTES;
}

export function getMahaviraSwordFallbackPng(): Uint8Array {
  return FALLBACK_PNG_BYTES;
}

export function getMahaviraSwordModelFallbackPng(): Uint8Array {
  return FALLBACK_PNG_BYTES;
}
