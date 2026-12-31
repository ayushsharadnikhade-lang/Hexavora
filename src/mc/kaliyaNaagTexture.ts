/**
 * High-Definition 256x256 Minecraft Bedrock entity texture atlas for Boss 01: Kaliya Naag
 * Overhauled to match the ancient Emerald & Violet five-hooded serpent identity:
 *  - Rich emerald-jade overlapping diamond scales with deep forest grooves & violet iridescence
 *  - Warm bronze-gold ribbed ventral belly scutes down the chest, coils, and curved necks
 *  - Controlled luminous violet poison runes & dorsal crest energy
 *  - Flared cobra hood fans with layered emerald-violet scales, rib rays & twin golden-violet eyespots
 *  - Refined, readable serpent cranium with armored brow ridge, fierce slit eyes & ivory fangs
 *
 * Atlas Regions (256x256, Bedrock per-face UV mapped):
 *   [0,   0]  64x64   Emerald-jade & deep violet iridescent armored serpent scales
 *   [64,  0]  64x64   Bronze-gold ribbed ventral belly scutes
 *   [128, 0]  64x64   Controlled luminous violet poison crest & dorsal spine energy
 *   [192, 0]  64x64   Ivory fangs, brow horns & venom-tipped bone highlights
 *   [0,  64]  128x80  Flared cobra hood fan (emerald rim, violet inner membrane, rib rays & eyespots)
 *   [128,64]  128x80  Serpent face (emerald brow ridge, golden crown chevron, sharp glowing eyes, nostrils)
 *   [0, 144]  64x64   Forked violet-magenta venom tongue & shadowed maw lining
 *   [64,144]  64x64   Hammered ancient gold collar/crest trim inlaid with emerald & amethyst gems
 */

const FALLBACK_PNG_BYTES = Uint8Array.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4,
  0x89, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x44, 0x41, 0x54, 0x78, 0x9c, 0x63, 0x38, 0x20, 0x48, 0xff,
  0x03, 0x00, 0x02, 0x62, 0x01, 0x1f, 0x87, 0x1e, 0xa2, 0x91, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45,
  0x4e, 0x44, 0xae, 0x42, 0x60, 0x82,
]);

function drawEmeraldVioletScaleTile(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  w: number,
  h: number
) {
  ctx.fillStyle = '#061412';
  ctx.fillRect(ox, oy, w, h);
  const sw = 8;
  const sh = 6;
  for (let row = 0; row * sh < h + sh; row++) {
    const shift = (row % 2) * (sw / 2);
    for (let col = -1; col * sw < w + sw; col++) {
      const x = ox + col * sw + shift;
      const y = oy + row * sh;
      // Deep overlapping shadow groove beneath preceding scale lip
      ctx.fillStyle = '#040C0B';
      ctx.fillRect(x, y, sw, sh);
      // Alternating emerald-jade & subtle royal-violet iridescent dorsal sheen
      const pattern = (row * 3 + col * 5 + 100) % 7;
      ctx.fillStyle =
        pattern === 0
          ? '#2D174E'
          : pattern === 1
            ? '#0B4638'
            : pattern <= 3
              ? '#0F624B'
              : pattern === 4
                ? '#0D5240'
                : '#123F38';
      ctx.fillRect(x + 1, y + 1, sw - 2, sh - 2);
      // Beveled diamond keel ridge catching directional rim light
      ctx.fillStyle = pattern === 0 ? '#7E3AF2' : '#22A87C';
      ctx.fillRect(x + 2, y + 1, sw - 4, 1);
      ctx.fillStyle = pattern === 0 ? '#5B21B6' : '#0A3B2F';
      ctx.fillRect(x + 1, y + 1, 1, sh - 2);
      // Crisp emerald/amethyst directional specular fleck
      ctx.fillStyle = pattern === 0 ? '#C084FC' : '#34D399';
      ctx.fillRect(x + 2, y + 2, 2, 1);
      // Subtle lower-lip dark bevel + corner taper for authentic diamond scales
      ctx.fillStyle = '#06201A';
      ctx.fillRect(x + 1, y + sh - 2, sw - 2, 1);
      ctx.fillStyle = '#040C0B';
      ctx.fillRect(x + 1, y + sh - 1, 1, 1);
      ctx.fillRect(x + sw - 2, y + sh - 1, 1, 1);
    }
  }
}

function drawGoldBellyTile(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  w: number,
  h: number
) {
  ctx.fillStyle = '#4B3112';
  ctx.fillRect(ox, oy, w, h);
  for (let y = 0; y < h; y += 6) {
    // Deep recessed plate seam
    ctx.fillStyle = '#251707';
    ctx.fillRect(ox, oy + y + 5, w, 1);
    // Warm shaded bronze lower bevel
    ctx.fillStyle = '#7C5420';
    ctx.fillRect(ox, oy + y + 3, w, 2);
    // Mid brushed antique gold ventral scute
    ctx.fillStyle = '#C2913A';
    ctx.fillRect(ox, oy + y + 1, w, 2);
    // Rounded-cylinder brightness falloff at flanks for dimensional torso volume
    ctx.fillStyle = '#8F6427';
    ctx.fillRect(ox, oy + y + 1, 6, 2);
    ctx.fillRect(ox + w - 6, oy + y + 1, 6, 2);
    // Burnished top edge specular highlight
    ctx.fillStyle = '#F2D88A';
    ctx.fillRect(ox + 9, oy + y, w - 18, 1);
    ctx.fillStyle = '#C99B44';
    ctx.fillRect(ox + 4, oy + y, 5, 1);
    ctx.fillRect(ox + w - 9, oy + y, 5, 1);
    ctx.fillStyle = '#7A541F';
    ctx.fillRect(ox, oy + y, 4, 1);
    ctx.fillRect(ox + w - 4, oy + y, 4, 1);
    // Faint center seam & subtle outer emerald edge shadow
    ctx.fillStyle = 'rgba(37, 23, 7, 0.38)';
    ctx.fillRect(ox + Math.floor(w * 0.5), oy + y, 1, 5);
    ctx.fillStyle = 'rgba(6, 32, 26, 0.45)';
    ctx.fillRect(ox, oy + y, 2, 6);
    ctx.fillRect(ox + w - 2, oy + y, 2, 6);
  }
}

function drawPoisonEnergyTile(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  w: number,
  h: number
) {
  const grad = ctx.createLinearGradient(ox, oy, ox, oy + h);
  grad.addColorStop(0, '#1B0E34');
  grad.addColorStop(0.45, '#5B21B6');
  grad.addColorStop(0.75, '#0F5143');
  grad.addColorStop(1, '#092B24');
  ctx.fillStyle = grad;
  ctx.fillRect(ox, oy, w, h);

  // Restrained diagonal poison-rune veins (emerald & violet harmony)
  ctx.strokeStyle = '#10B981';
  ctx.lineWidth = 1.6;
  for (let i = -h; i < w + h; i += 20) {
    ctx.beginPath();
    ctx.moveTo(ox + i, oy);
    ctx.lineTo(ox + i + 16, oy + h);
    ctx.stroke();
  }
  ctx.strokeStyle = '#A855F7';
  ctx.lineWidth = 1.8;
  for (let i = -h; i < w + h; i += 20) {
    ctx.beginPath();
    ctx.moveTo(ox + i + 8, oy);
    ctx.lineTo(ox + i + 24, oy + h);
    ctx.stroke();
  }
  // Controlled luminous rune core filaments & nodes (never blown-out white)
  ctx.strokeStyle = '#E9D5FF';
  ctx.lineWidth = 0.85;
  for (let i = -h; i < w + h; i += 40) {
    ctx.beginPath();
    ctx.moveTo(ox + i + 9, oy);
    ctx.lineTo(ox + i + 25, oy + h);
    ctx.stroke();
  }
  for (let y = 12; y < h; y += 22) {
    for (let x = 14; x < w; x += 22) {
      ctx.fillStyle = '#34D399';
      ctx.fillRect(ox + x, oy + y, 2, 2);
      ctx.fillStyle = '#F5D0FE';
      ctx.fillRect(ox + x + 1, oy + y, 1, 1);
    }
  }
}

function drawIvoryFangTile(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  w: number,
  h: number
) {
  const grad = ctx.createLinearGradient(ox, oy, ox, oy + h);
  grad.addColorStop(0, '#F5F2EB');
  grad.addColorStop(0.55, '#D8D1C4');
  grad.addColorStop(0.84, '#6EE7B7');
  grad.addColorStop(1, '#7E22CE');
  ctx.fillStyle = grad;
  ctx.fillRect(ox, oy, w, h);
  // Crisp enamel highlight band + darker bone side shading
  ctx.fillStyle = 'rgba(255,255,255,0.58)';
  ctx.fillRect(ox + 10, oy, 7, h);
  ctx.fillStyle = 'rgba(15,23,42,0.18)';
  ctx.fillRect(ox, oy, 6, h);
  ctx.fillRect(ox + w - 8, oy, 8, h);
  // Subtle organic bone growth striations
  ctx.fillStyle = 'rgba(30,41,59,0.16)';
  for (let y = 8; y < h; y += 10) {
    ctx.fillRect(ox, oy + y, w, 1.5);
  }
}

function drawCobraHoodTile(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  w: number,
  h: number
) {
  drawEmeraldVioletScaleTile(ctx, ox, oy, w, h);
  // Inner emerald-to-royal-violet hood flare membrane
  const grad = ctx.createRadialGradient(
    ox + w * 0.5,
    oy + h * 0.58,
    8,
    ox + w * 0.5,
    oy + h * 0.5,
    w * 0.56
  );
  grad.addColorStop(0, 'rgba(124, 58, 237, 0.86)');
  grad.addColorStop(0.42, 'rgba(67, 25, 132, 0.84)');
  grad.addColorStop(0.75, 'rgba(11, 70, 56, 0.88)');
  grad.addColorStop(1, 'rgba(6, 20, 18, 0.96)');
  ctx.fillStyle = grad;
  ctx.fillRect(ox + 4, oy + 4, w - 8, h - 8);

  // Scalloped hood rib rays with shadowed flanking edge for 3D pleat relief
  for (let i = -3; i <= 3; i++) {
    ctx.strokeStyle = 'rgba(4, 15, 13, 0.65)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(ox + w * 0.5 + 1.5, oy + h - 4);
    ctx.lineTo(ox + w * 0.5 + i * 16 + 1.5, oy + 9);
    ctx.stroke();

    ctx.strokeStyle = i === 0 ? 'rgba(167, 139, 250, 0.72)' : 'rgba(52, 211, 153, 0.58)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(ox + w * 0.5, oy + h - 4);
    ctx.lineTo(ox + w * 0.5 + i * 16, oy + 9);
    ctx.stroke();
  }

  // Hammered antique gold border trim with delicate corner chevrons
  ctx.strokeStyle = '#6B4614';
  ctx.lineWidth = 4;
  ctx.strokeRect(ox + 2.5, oy + 2.5, w - 5, h - 5);
  ctx.strokeStyle = '#C9963B';
  ctx.lineWidth = 2.2;
  ctx.strokeRect(ox + 3.5, oy + 3.5, w - 7, h - 7);
  ctx.strokeStyle = '#F4D47A';
  ctx.lineWidth = 1;
  ctx.strokeRect(ox + 6.5, oy + 6.5, w - 13, h - 13);

  // Central golden cobra spine crest joining the twin spectacle markings
  ctx.strokeStyle = '#D4AF37';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(ox + w * 0.28, oy + h * 0.62);
  ctx.quadraticCurveTo(ox + w * 0.5, oy + h * 0.74, ox + w * 0.72, oy + h * 0.62);
  ctx.stroke();

  // Twin cobra spectacle eyespots (obsidian socket, hammered gold ring, emerald, violet iris, glint)
  for (const ex of [ox + w * 0.28, ox + w * 0.72]) {
    const ey = oy + h * 0.42;
    ctx.fillStyle = '#061412';
    ctx.beginPath();
    ctx.ellipse(ex, ey, 14.5, 18.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#D4AF37';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    ctx.fillStyle = '#0D9488';
    ctx.beginPath();
    ctx.ellipse(ex, ey, 10.5, 14.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#10B981';
    ctx.beginPath();
    ctx.ellipse(ex, ey - 1, 8.2, 11.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#7E22CE';
    ctx.beginPath();
    ctx.ellipse(ex, ey, 6, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#F5D0FE';
    ctx.fillRect(ex - 1.5, ey - 5, 3, 10);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(ex - 3, ey - 5, 2, 2);
  }
}

function drawSerpentHeadTile(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  w: number,
  h: number
) {
  drawEmeraldVioletScaleTile(ctx, ox, oy, w, h);
  // Sculpted armored dark emerald cranium plates with directional shading
  const faceGrad = ctx.createLinearGradient(ox, oy, ox, oy + h);
  faceGrad.addColorStop(0, '#093129');
  faceGrad.addColorStop(0.5, '#0E4438');
  faceGrad.addColorStop(1, '#07221D');
  ctx.fillStyle = faceGrad;
  ctx.fillRect(ox + 5, oy + 5, w - 10, h - 10);

  // Heavy bronze-gold armored brow plates with recessed shadow underneath
  ctx.fillStyle = '#040D0B';
  ctx.fillRect(ox + 8, oy + 11, w - 16, 4);
  ctx.fillStyle = '#B48332';
  ctx.fillRect(ox + 8, oy + 5, w - 16, 6);
  ctx.fillStyle = '#F3CE73';
  ctx.fillRect(ox + 14, oy + 6, w - 28, 2.5);

  // Cheekbone scale bevels framing the viper jaw
  ctx.strokeStyle = '#1E9B72';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(ox + 10, oy + h - 18);
  ctx.lineTo(ox + 28, oy + h - 26);
  ctx.moveTo(ox + w - 10, oy + h - 18);
  ctx.lineTo(ox + w - 28, oy + h - 26);
  ctx.stroke();

  // Ancient amethyst forehead crest diamond
  ctx.fillStyle = '#581C87';
  ctx.beginPath();
  ctx.moveTo(ox + w * 0.5, oy + 8);
  ctx.lineTo(ox + w * 0.5 + 9, oy + 20);
  ctx.lineTo(ox + w * 0.5, oy + 32);
  ctx.lineTo(ox + w * 0.5 - 9, oy + 20);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#D4AF37';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.fillStyle = '#A855F7';
  ctx.fillRect(ox + w * 0.5 - 3, oy + 15, 6, 9);
  ctx.fillStyle = '#F3E8FF';
  ctx.fillRect(ox + w * 0.5 - 1.5, oy + 17, 3, 5);

  // Sharp, readable angled serpent eyes with deep socket shadow & tear-track poison mark
  for (const dir of [-1, 1]) {
    const ex = ox + w * 0.5 + dir * 32;
    const ey = oy + h * 0.44;
    ctx.fillStyle = '#040B0A';
    ctx.beginPath();
    ctx.moveTo(ex - dir * 19, ey + 6);
    ctx.lineTo(ex + dir * 17, ey - 10);
    ctx.lineTo(ex + dir * 17, ey + 9);
    ctx.lineTo(ex - dir * 15, ey + 11);
    ctx.closePath();
    ctx.fill();
    // Subtle violet poison marking beneath each eye
    ctx.fillStyle = 'rgba(126, 34, 206, 0.55)';
    ctx.fillRect(ex - 2, ey + 9, 4, 8);
    // Luminous violet-amber serpent iris
    ctx.fillStyle = '#9333EA';
    ctx.beginPath();
    ctx.moveTo(ex - dir * 13, ey + 4);
    ctx.lineTo(ex + dir * 12, ey - 6);
    ctx.lineTo(ex + dir * 12, ey + 5);
    ctx.lineTo(ex - dir * 10, ey + 7);
    ctx.closePath();
    ctx.fill();
    // Vertical glowing slit pupil + crisp specular dot
    ctx.fillStyle = '#FDE047';
    ctx.fillRect(ex - 2, ey - 4, 4, 9);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(ex + dir * 3, ey - 3, 2, 2);
  }

  // Carved snout nostrils with emerald rim highlight & clean jaw separation line
  for (const nx of [ox + w * 0.36, ox + w * 0.64 - 8]) {
    ctx.fillStyle = '#1E9B72';
    ctx.fillRect(nx - 1, oy + h - 23, 10, 7);
    ctx.fillStyle = '#040B0A';
    ctx.fillRect(nx, oy + h - 22, 8, 5);
  }
  ctx.fillStyle = '#1E9B72';
  ctx.fillRect(ox + 12, oy + h - 13, w - 24, 3);
  ctx.fillStyle = '#C084FC';
  ctx.fillRect(ox + 20, oy + h - 12, w - 40, 1.5);
  ctx.fillStyle = '#040B0A';
  ctx.fillRect(ox + 10, oy + h - 9, w - 20, 2);
}

function drawTongueTile(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  w: number,
  h: number
) {
  const grad = ctx.createLinearGradient(ox, oy, ox, oy + h);
  grad.addColorStop(0, '#320654');
  grad.addColorStop(0.5, '#A21CAF');
  grad.addColorStop(1, '#F0ABFC');
  ctx.fillStyle = grad;
  ctx.fillRect(ox, oy, w, h);
  // Subtle glistening wet sheen along center line
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.fillRect(ox + w * 0.44, oy, w * 0.12, h);
}

function drawGoldTrimTile(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  w: number,
  h: number
) {
  const grad = ctx.createLinearGradient(ox, oy, ox + w, oy + h);
  grad.addColorStop(0, '#4E300D');
  grad.addColorStop(0.32, '#B48332');
  grad.addColorStop(0.62, '#F5D57C');
  grad.addColorStop(1, '#6B4412');
  ctx.fillStyle = grad;
  ctx.fillRect(ox, oy, w, h);
  // Recessed hammered border edge
  ctx.strokeStyle = '#3B2308';
  ctx.lineWidth = 2;
  ctx.strokeRect(ox + 1, oy + 1, w - 2, h - 2);
  ctx.strokeStyle = '#FDE68A';
  ctx.lineWidth = 1;
  ctx.strokeRect(ox + 3, oy + 3, w - 6, h - 6);
  // Alternating emerald & amethyst inlaid cabochon jewels with dark bezel prongs
  for (let y = 10; y < h; y += 22) {
    for (let x = 10; x < w; x += 22) {
      const isEmerald = (x + y) % 44 === 0;
      ctx.fillStyle = '#2B1906';
      ctx.fillRect(ox + x - 1, oy + y - 1, 11, 11);
      ctx.fillStyle = isEmerald ? '#047857' : '#6B21A8';
      ctx.fillRect(ox + x, oy + y, 9, 9);
      ctx.fillStyle = isEmerald ? '#10B981' : '#9333EA';
      ctx.fillRect(ox + x + 1, oy + y + 1, 6, 6);
      ctx.fillStyle = isEmerald ? '#D1FAE5' : '#F3E8FF';
      ctx.fillRect(ox + x + 2, oy + y + 2, 2.5, 2.5);
    }
  }
}

export function renderKaliyaTextureBytes(): Promise<Uint8Array> {
  if (typeof document === 'undefined') {
    return Promise.resolve(FALLBACK_PNG_BYTES);
  }
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return Promise.resolve(FALLBACK_PNG_BYTES);

  // Fill entire atlas with emerald-violet scales so zero UV bleed can appear white
  drawEmeraldVioletScaleTile(ctx, 0, 0, size, size);
  // Dedicated high-detail painted atlas zones
  drawEmeraldVioletScaleTile(ctx, 0, 0, 64, 64);
  drawGoldBellyTile(ctx, 64, 0, 64, 64);
  drawPoisonEnergyTile(ctx, 128, 0, 64, 64);
  drawIvoryFangTile(ctx, 192, 0, 64, 64);
  drawCobraHoodTile(ctx, 0, 64, 128, 80);
  drawSerpentHeadTile(ctx, 128, 64, 128, 80);
  drawTongueTile(ctx, 0, 144, 64, 64);
  drawGoldTrimTile(ctx, 64, 144, 64, 64);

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

export function getKaliyaFallbackPng(): Uint8Array {
  return FALLBACK_PNG_BYTES;
}
