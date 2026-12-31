/**
 * High-Definition 256x256 Bedrock texture atlas for Boss 02: Raktabija
 * Overhauled for clean material separation (obsidian plate, controlled crimson energy veins,
 * molten-gold filigree, sculpted horned Asura face, recessed chest Aura Core, battle-skirt pteruges).
 *
 * Atlas Regions (256x256, per-face UV mapped):
 *   [0,   0]  64x64   Obsidian-basalt heavy armored plates with riveted bevels & edge wear
 *   [64,  0]  64x64   Controlled molten-crimson rune energy channels
 *   [128, 0]  64x64   Hammered ancient Asura gold filigree trim
 *   [192, 0]  64x64   Sweeping demon horn (charcoal root -> crimson -> aged ivory tip)
 *   [0,  64]  128x80  Asura war-crown face (brow band, blazing amber-red eyes, cheek runes, tusks)
 *   [128,64]  128x80  Recessed concentric blazing Aura Core (radiant amber-gold heart)
 *   [0, 144]  64x64   Layered crimson battle-skirt (pteruges) with gold studs
 *   [64,144]  64x64   Magma-veined clawed gauntlet armor
 */

const FALLBACK_PNG_BYTES = Uint8Array.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4,
  0x89, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x44, 0x41, 0x54, 0x78, 0x9c, 0x63, 0xf8, 0x4f, 0x4f, 0xff,
  0x03, 0x00, 0x04, 0x0a, 0x01, 0x95, 0x2f, 0x87, 0x64, 0x21, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45,
  0x4e, 0x44, 0xae, 0x42, 0x60, 0x82,
]);

function drawObsidianArmor(ctx: CanvasRenderingContext2D, ox: number, oy: number, w: number, h: number) {
  ctx.fillStyle = '#0A0608';
  ctx.fillRect(ox, oy, w, h);
  const ph = 16;
  const pw = 16;
  for (let y = 0; y < h; y += ph) {
    for (let x = 0; x < w; x += pw) {
      // Main hammered dark basalt plate with subtle alternating sheen
      ctx.fillStyle = (x + y) % 32 === 0 ? '#21141A' : '#180E13';
      ctx.fillRect(ox + x + 1, oy + y + 1, pw - 2, ph - 2);
      // Forged brushed-metal diagonal micro-sheen
      ctx.fillStyle = 'rgba(148, 108, 118, 0.14)';
      ctx.fillRect(ox + x + 3, oy + y + 4, pw - 6, 3);
      // Top bevel catchlight
      ctx.fillStyle = '#4B2F39';
      ctx.fillRect(ox + x + 2, oy + y + 1, pw - 4, 2);
      // Left metallic edge highlight
      ctx.fillStyle = '#321F27';
      ctx.fillRect(ox + x + 1, oy + y + 3, 1, ph - 5);
      // Bottom & right deep shadow lips
      ctx.fillStyle = '#080305';
      ctx.fillRect(ox + x + 1, oy + y + ph - 2, pw - 2, 1);
      ctx.fillRect(ox + x + pw - 2, oy + y + 2, 1, ph - 3);
      // Forged bronze-iron corner rivets with tiny specular dot
      ctx.fillStyle = '#6E4735';
      ctx.fillRect(ox + x + 2, oy + y + 2, 2, 2);
      ctx.fillRect(ox + x + pw - 4, oy + y + ph - 4, 2, 2);
      ctx.fillStyle = '#B88766';
      ctx.fillRect(ox + x + 2, oy + y + 2, 1, 1);
    }
  }
}

function drawMoltenRuneArmor(ctx: CanvasRenderingContext2D, ox: number, oy: number, w: number, h: number) {
  drawObsidianArmor(ctx, ox, oy, w, h);
  // Crisp geometric forged crimson energy channels with carved dark flanking bevel
  const drawChannels = () => {
    ctx.beginPath();
    ctx.moveTo(ox + 12, oy + 4);
    ctx.lineTo(ox + 22, oy + 24);
    ctx.lineTo(ox + 14, oy + 46);
    ctx.lineTo(ox + 28, oy + 60);
    ctx.moveTo(ox + 52, oy + 4);
    ctx.lineTo(ox + 42, oy + 24);
    ctx.lineTo(ox + 50, oy + 46);
    ctx.lineTo(ox + 36, oy + 60);
  };
  ctx.strokeStyle = '#070204';
  ctx.lineWidth = 6.2;
  drawChannels();
  ctx.stroke();

  ctx.strokeStyle = '#7F1D1D';
  ctx.lineWidth = 3.8;
  drawChannels();
  ctx.stroke();

  ctx.strokeStyle = '#DC2626';
  ctx.lineWidth = 2;
  drawChannels();
  ctx.stroke();

  ctx.strokeStyle = '#FDBA74';
  ctx.lineWidth = 0.85;
  drawChannels();
  ctx.stroke();

  // Central diamond ember rune node tying the twin channels together
  ctx.fillStyle = '#7F1D1D';
  ctx.fillRect(ox + 28, oy + 20, 8, 8);
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(ox + 30, oy + 22, 4, 4);
}

function drawGoldFiligree(ctx: CanvasRenderingContext2D, ox: number, oy: number, w: number, h: number) {
  const grad = ctx.createLinearGradient(ox, oy, ox + w, oy + h);
  grad.addColorStop(0, '#5E240C');
  grad.addColorStop(0.32, '#C27418');
  grad.addColorStop(0.58, '#F9DC78');
  grad.addColorStop(0.84, '#A35A11');
  grad.addColorStop(1, '#4E1C07');
  ctx.fillStyle = grad;
  ctx.fillRect(ox, oy, w, h);
  ctx.strokeStyle = '#331203';
  ctx.lineWidth = 2.4;
  ctx.strokeRect(ox + 2, oy + 2, w - 4, h - 4);
  ctx.strokeStyle = '#7C320E';
  ctx.lineWidth = 1.4;
  for (let i = 10; i < w - 8; i += 14) {
    ctx.strokeRect(ox + i + 1, oy + 9, 8, h - 18);
  }
  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = 1;
  for (let i = 10; i < w - 8; i += 14) {
    ctx.strokeRect(ox + i, oy + 8, 8, h - 16);
  }
}

function drawDemonHorn(ctx: CanvasRenderingContext2D, ox: number, oy: number, w: number, h: number) {
  const grad = ctx.createLinearGradient(ox, oy + h, ox, oy);
  grad.addColorStop(0, '#16080C');
  grad.addColorStop(0.34, '#6E1616');
  grad.addColorStop(0.7, '#A66320');
  grad.addColorStop(1, '#F6EDE0');
  ctx.fillStyle = grad;
  ctx.fillRect(ox, oy, w, h);
  // Organic horn growth ridges with warm upper catchlight
  for (let y = 7; y < h; y += 9) {
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.fillRect(ox, oy + y, w, 2);
    ctx.fillStyle = 'rgba(255,235,200,0.18)';
    ctx.fillRect(ox, oy + y + 2, w, 1);
  }
  ctx.fillStyle = 'rgba(255,245,220,0.28)';
  ctx.fillRect(ox + 10, oy, 8, h);
}

function drawAsuraFace(ctx: CanvasRenderingContext2D, ox: number, oy: number, w: number, h: number) {
  drawObsidianArmor(ctx, ox, oy, w, h);
  // Warm ash-charcoal armored visage with directional top-down shading
  const visage = ctx.createLinearGradient(ox, oy, ox, oy + h);
  visage.addColorStop(0, '#2C131A');
  visage.addColorStop(0.6, '#210E14');
  visage.addColorStop(1, '#12070A');
  ctx.fillStyle = visage;
  ctx.fillRect(ox + 4, oy + 4, w - 8, h - 8);
  // Recessed cheek & jaw bevel shading + subtle cheekbone edge highlight
  ctx.fillStyle = '#15080C';
  ctx.fillRect(ox + 4, oy + h - 18, w - 8, 14);
  ctx.fillStyle = '#4A242F';
  ctx.fillRect(ox + 12, oy + 45, 22, 3);
  ctx.fillRect(ox + w - 34, oy + 45, 22, 3);
  // Golden war-brow crown band with shadow lip underneath
  ctx.fillStyle = '#090305';
  ctx.fillRect(ox, oy + 10, w, 3);
  ctx.fillStyle = '#B45309';
  ctx.fillRect(ox, oy, w, 10);
  ctx.fillStyle = '#F7CD62';
  ctx.fillRect(ox + 10, oy + 2, w - 20, 4);
  // Central vertical crimson-gold Tilak mark framed in obsidian
  ctx.fillStyle = '#0B0406';
  ctx.fillRect(ox + w * 0.5 - 5, oy + 11, 10, 19);
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(ox + w * 0.5 - 4, oy + 12, 8, 17);
  ctx.fillStyle = '#FEF08A';
  ctx.fillRect(ox + w * 0.5 - 1.5, oy + 14, 3, 12);

  // Fierce sharp angular Asura eyes inside deep armored sockets
  for (const dir of [-1, 1]) {
    const ex = ox + w * 0.5 + dir * 28;
    const ey = oy + 36;
    ctx.fillStyle = '#2B0608';
    ctx.beginPath();
    ctx.moveTo(ex - dir * 19, ey + 7);
    ctx.lineTo(ex + dir * 17, ey - 9);
    ctx.lineTo(ex + dir * 17, ey + 8);
    ctx.lineTo(ex - dir * 15, ey + 11);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.moveTo(ex - dir * 13, ey + 5);
    ctx.lineTo(ex + dir * 12, ey - 5);
    ctx.lineTo(ex + dir * 11, ey + 5);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(ex - 4, ey, 8, 3.5);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(ex - 1, ey, 2.5, 2);
  }
  // Sculpted nasal ridge, grim jaw & ivory tusks with subtle root shadow
  ctx.fillStyle = '#3E2028';
  ctx.fillRect(ox + w * 0.5 - 5, oy + 34, 10, 19);
  ctx.fillStyle = '#5C303A';
  ctx.fillRect(ox + w * 0.5 - 2, oy + 34, 4, 17);
  ctx.fillStyle = '#991B1B';
  ctx.fillRect(ox + 16, oy + 54, w - 32, 2.5);
  ctx.fillStyle = '#0D0609';
  ctx.fillRect(ox + 26, oy + 60, w - 52, 11);
  ctx.fillStyle = '#E5D5BE';
  ctx.fillRect(ox + 29, oy + 57, 7, 10);
  ctx.fillRect(ox + w - 36, oy + 57, 7, 10);
  ctx.fillStyle = '#FFF9EE';
  ctx.fillRect(ox + 30, oy + 57, 3, 5);
  ctx.fillRect(ox + w - 35, oy + 57, 3, 5);
}

function drawAuraCore(ctx: CanvasRenderingContext2D, ox: number, oy: number, w: number, h: number) {
  ctx.fillStyle = '#120509';
  ctx.fillRect(ox, oy, w, h);
  const cx = ox + w * 0.5;
  const cy = oy + h * 0.5;
  const r = Math.min(w, h) * 0.37;
  const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, Math.min(w, h) * 0.46);
  grad.addColorStop(0, '#FFFBEB');
  grad.addColorStop(0.22, '#FDE047');
  grad.addColorStop(0.45, '#DC2626');
  grad.addColorStop(0.76, '#7F1D1D');
  grad.addColorStop(1, '#1A070B');
  ctx.fillStyle = grad;
  ctx.fillRect(ox + 2, oy + 2, w - 4, h - 4);
  // Concentric obsidian-and-gold forged containment ring with 8 radial anchor ticks
  ctx.strokeStyle = '#3B1504';
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r - 5), cy + Math.sin(a) * (r - 5));
    ctx.lineTo(cx + Math.cos(a) * (r + 5), cy + Math.sin(a) * (r + 5));
    ctx.stroke();
  }
}

function drawBattleSkirt(ctx: CanvasRenderingContext2D, ox: number, oy: number, w: number, h: number) {
  ctx.fillStyle = '#32080B';
  ctx.fillRect(ox, oy, w, h);
  for (let x = 0; x < w; x += 16) {
    ctx.fillStyle = '#5E1116';
    ctx.fillRect(ox + x + 1, oy + 2, 13, h - 6);
    ctx.fillStyle = '#991B1B';
    ctx.fillRect(ox + x + 3, oy + 4, 9, h - 12);
    // Subtle center cloth weave crease
    ctx.fillStyle = '#B91C1C';
    ctx.fillRect(ox + x + 6, oy + 4, 3, h - 15);
    ctx.fillStyle = '#D49A3A';
    ctx.fillRect(ox + x + 1, oy + h - 6, 13, 3);
    ctx.fillRect(ox + x + 6, oy + 12, 3, 3);
    ctx.fillStyle = '#FDE68A';
    ctx.fillRect(ox + x + 2, oy + h - 6, 11, 1);
  }
}

function drawGauntlet(ctx: CanvasRenderingContext2D, ox: number, oy: number, w: number, h: number) {
  drawObsidianArmor(ctx, ox, oy, w, h);
  // Layered knuckle plates & crimson ember grooves
  ctx.fillStyle = '#2B151D';
  ctx.fillRect(ox + 2, oy + 18, w - 4, 12);
  ctx.fillStyle = '#B91C1C';
  ctx.fillRect(ox + 4, oy + 10, w - 8, 4);
  ctx.fillRect(ox + 4, oy + 32, w - 8, 4);
  ctx.fillStyle = '#D97706';
  ctx.fillRect(ox, oy + h - 8, w, 4);
  ctx.fillStyle = '#FDE68A';
  ctx.fillRect(ox + 6, oy + h - 8, w - 12, 1);
  ctx.fillStyle = '#FDBA74';
  ctx.fillRect(ox + 12, oy + 11, w - 24, 1.8);
  ctx.fillRect(ox + 12, oy + 33, w - 24, 1.4);
}

export function renderRaktabijaTextureBytes(): Promise<Uint8Array> {
  if (typeof document === 'undefined') {
    return Promise.resolve(FALLBACK_PNG_BYTES);
  }
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return Promise.resolve(FALLBACK_PNG_BYTES);

  drawObsidianArmor(ctx, 0, 0, size, size);
  drawObsidianArmor(ctx, 0, 0, 64, 64);
  drawMoltenRuneArmor(ctx, 64, 0, 64, 64);
  drawGoldFiligree(ctx, 128, 0, 64, 64);
  drawDemonHorn(ctx, 192, 0, 64, 64);
  drawAsuraFace(ctx, 0, 64, 128, 80);
  drawAuraCore(ctx, 128, 64, 128, 80);
  drawBattleSkirt(ctx, 0, 144, 64, 64);
  drawGauntlet(ctx, 64, 144, 64, 64);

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

export function renderRaktabijaEchoTextureBytes(): Promise<Uint8Array> {
  if (typeof document === 'undefined') {
    return Promise.resolve(FALLBACK_PNG_BYTES);
  }
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return Promise.resolve(FALLBACK_PNG_BYTES);

  // [0, 0, 64x64]: Translucent dark crimson-obsidian armor with forged rib bevels & blood-seed veins
  ctx.fillStyle = 'rgba(28, 8, 13, 0.86)';
  ctx.fillRect(0, 0, 64, 64);
  ctx.strokeStyle = 'rgba(185, 28, 28, 0.78)';
  ctx.lineWidth = 2;
  ctx.strokeRect(2, 2, 60, 60);
  for (let y = 12; y < 56; y += 14) {
    ctx.fillStyle = 'rgba(127, 29, 29, 0.42)';
    ctx.fillRect(5, y - 2, 54, 4);
    ctx.fillStyle = 'rgba(220, 38, 38, 0.62)';
    ctx.fillRect(5, y, 54, 2);
  }
  ctx.fillStyle = 'rgba(217, 119, 6, 0.72)';
  ctx.fillRect(0, 58, 64, 4);
  ctx.fillStyle = 'rgba(254, 240, 138, 0.55)';
  ctx.fillRect(4, 58, 56, 1);

  // [64, 0, 64x64]: Echo Asura face matching main Raktabija (dimmer crimson glow)
  ctx.fillStyle = 'rgba(24, 8, 14, 0.90)';
  ctx.fillRect(64, 0, 64, 64);
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(92, 8, 8, 12);
  ctx.fillStyle = '#FDE68A';
  ctx.fillRect(94, 10, 4, 8);
  for (const ex of [73, 101]) {
    ctx.fillStyle = '#7F1D1D';
    ctx.fillRect(ex - 1, 25, 20, 11);
    ctx.fillStyle = '#B91C1C';
    ctx.fillRect(ex, 26, 18, 9);
    ctx.fillStyle = '#FDE68A';
    ctx.fillRect(ex + 4, 28, 10, 4);
  }
  ctx.fillStyle = '#7F1D1D';
  ctx.fillRect(78, 46, 36, 5);
  ctx.fillStyle = '#D97706';
  ctx.fillRect(66, 2, 60, 3);

  // [0, 64, 64x64]: Dimmer pulsing blood-seed Aura Core
  const cGrad = ctx.createRadialGradient(32, 96, 3, 32, 96, 26);
  cGrad.addColorStop(0, '#FEF08A');
  cGrad.addColorStop(0.32, '#EF4444');
  cGrad.addColorStop(0.7, '#7F1D1D');
  cGrad.addColorStop(1, 'rgba(69, 10, 10, 0.72)');
  ctx.fillStyle = cGrad;
  ctx.fillRect(0, 64, 64, 64);
  ctx.strokeStyle = 'rgba(217, 119, 6, 0.8)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(32, 96, 21, 0, Math.PI * 2);
  ctx.stroke();

  // [64, 64, 64x64]: Crimson-bronze horn & trim with subtle growth rings
  const hGrad = ctx.createLinearGradient(64, 64, 128, 128);
  hGrad.addColorStop(0, '#E7D8C3');
  hGrad.addColorStop(0.42, '#991B1B');
  hGrad.addColorStop(1, '#2B090C');
  ctx.fillStyle = hGrad;
  ctx.fillRect(64, 64, 64, 64);
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  for (let y = 72; y < 128; y += 10) {
    ctx.fillRect(64, y, 64, 2);
  }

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

export function getRaktabijaFallbackPng(): Uint8Array {
  return FALLBACK_PNG_BYTES;
}
