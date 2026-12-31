export type BossInspectTargetId =
  | 'kaliya_naag'
  | 'raktabija'
  | 'mahadev'
  | 'vishnu'
  | 'mahavira_sword'
  | 'suryaputra_armour';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export type BedrockFaceName = 'north' | 'south' | 'east' | 'west' | 'up' | 'down';

export interface BedrockPerFaceUvEntry {
  uv: [number, number];
  uv_size: [number, number];
}

export type BedrockPerFaceUvMap = Partial<Record<BedrockFaceName, BedrockPerFaceUvEntry>>;

export interface BedrockCubeDef {
  origin: [number, number, number];
  size: [number, number, number];
  uv: [number, number];
  perFaceUv?: BedrockPerFaceUvMap;
  inflate: number;
  mirror: boolean;
  rotation?: [number, number, number];
  pivot?: [number, number, number];
}

export interface BedrockBoneDef {
  name: string;
  parent?: string;
  pivot: [number, number, number];
  rotation: [number, number, number];
  cubes: BedrockCubeDef[];
}

export interface ParsedBedrockGeometry {
  identifier: string;
  textureWidth: number;
  textureHeight: number;
  bones: BedrockBoneDef[];
}

export type AnimChannelValue = number | string | (number | string)[];

export interface ParsedKeyframe {
  time: number;
  value: AnimChannelValue;
}

export interface ParsedAnimChannel {
  staticValue?: AnimChannelValue;
  keyframes?: ParsedKeyframe[];
}

export interface ParsedBoneAnimation {
  rotation?: ParsedAnimChannel;
  position?: ParsedAnimChannel;
  scale?: ParsedAnimChannel;
}

export interface ParsedBedrockAnimation {
  key: string;
  shortId: string;
  loop: boolean;
  holdOnLastFrame: boolean;
  length: number;
  bones: Record<string, ParsedBoneAnimation>;
}

export interface SampledBonePose {
  rotationDeg: Vec3;
  position: Vec3;
  scale: Vec3;
}

export interface BossAnimCatalogEntry {
  shortId: string;
  animKey: string;
  labelEn: string;
  labelHi: string;
  category: 'idle' | 'combat' | 'aura' | 'ending';
  summaryEn: string;
  summaryHi: string;
  fxColor: string;
}

export interface BossInspectTargetMeta {
  id: BossInspectTargetId;
  nameEn: string;
  nameHi: string;
  roleEn: string;
  roleHi: string;
  dungeonLabel: string;
  accentHex: string;
  secondaryHex: string;
  defaultAnim: string;
  animations: BossAnimCatalogEntry[];
}

// ---------------------------------------------------------------------------
// Safe recursive-descent Molang expression evaluator (zero eval / new Function)
// ---------------------------------------------------------------------------
interface MolangToken {
  type: 'num' | 'ident' | 'op' | 'lparen' | 'rparen' | 'comma';
  value: string;
}

function tokenizeMolang(expr: string): MolangToken[] {
  const tokens: MolangToken[] = [];
  let i = 0;
  const n = expr.length;
  while (i < n) {
    const ch = expr[i];
    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') {
      i++;
      continue;
    }
    if ((ch >= '0' && ch <= '9') || ch === '.') {
      let end = i + 1;
      while (end < n && ((expr[end] >= '0' && expr[end] <= '9') || expr[end] === '.')) end++;
      tokens.push({ type: 'num', value: expr.slice(i, end) });
      i = end;
      continue;
    }
    if ((ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || ch === '_') {
      let end = i + 1;
      while (
        end < n &&
        ((expr[end] >= 'a' && expr[end] <= 'z') ||
          (expr[end] >= 'A' && expr[end] <= 'Z') ||
          (expr[end] >= '0' && expr[end] <= '9') ||
          expr[end] === '_' ||
          expr[end] === '.')
      ) {
        end++;
      }
      tokens.push({ type: 'ident', value: expr.slice(i, end).toLowerCase() });
      i = end;
      continue;
    }
    if (ch === '+' || ch === '-' || ch === '*' || ch === '/') {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }
    if (ch === '(') {
      tokens.push({ type: 'lparen', value: ch });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen', value: ch });
      i++;
      continue;
    }
    if (ch === ',') {
      tokens.push({ type: 'comma', value: ch });
      i++;
      continue;
    }
    i++;
  }
  return tokens;
}

const DEG_TO_RAD = Math.PI / 180;

export function evalMolang(input: number | string, animTime: number): number {
  if (typeof input === 'number') return Number.isFinite(input) ? input : 0;
  const trimmed = input.trim();
  if (!trimmed) return 0;
  const direct = Number(trimmed);
  if (Number.isFinite(direct)) return direct;

  const tokens = tokenizeMolang(trimmed);
  let pos = 0;

  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  function parseExpression(): number {
    let left = parseTerm();
    while (peek()?.type === 'op' && (peek()!.value === '+' || peek()!.value === '-')) {
      const op = consume().value;
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  function parseTerm(): number {
    let left = parseUnary();
    while (peek()?.type === 'op' && (peek()!.value === '*' || peek()!.value === '/')) {
      const op = consume().value;
      const right = parseUnary();
      left = op === '*' ? left * right : right === 0 ? 0 : left / right;
    }
    return left;
  }

  function parseUnary(): number {
    if (peek()?.type === 'op' && peek()!.value === '+') {
      consume();
      return parseUnary();
    }
    if (peek()?.type === 'op' && peek()!.value === '-') {
      consume();
      return -parseUnary();
    }
    return parsePrimary();
  }

  function parsePrimary(): number {
    const tok = peek();
    if (!tok) return 0;

    if (tok.type === 'num') {
      consume();
      const v = Number(tok.value);
      return Number.isFinite(v) ? v : 0;
    }

    if (tok.type === 'lparen') {
      consume();
      const v = parseExpression();
      if (peek()?.type === 'rparen') consume();
      return v;
    }

    if (tok.type === 'ident') {
      consume();
      const id = tok.value;
      if (peek()?.type === 'lparen') {
        consume();
        const args: number[] = [];
        if (peek()?.type !== 'rparen') {
          args.push(parseExpression());
          while (peek()?.type === 'comma') {
            consume();
            args.push(parseExpression());
          }
        }
        if (peek()?.type === 'rparen') consume();
        const a0 = args[0] ?? 0;
        const a1 = args[1] ?? 0;
        switch (id) {
          case 'math.sin':
            return Math.sin(a0 * DEG_TO_RAD);
          case 'math.cos':
            return Math.cos(a0 * DEG_TO_RAD);
          case 'math.abs':
            return Math.abs(a0);
          case 'math.min':
            return Math.min(a0, a1);
          case 'math.max':
            return Math.max(a0, a1);
          case 'math.floor':
            return Math.floor(a0);
          case 'math.ceil':
            return Math.ceil(a0);
          case 'math.clamp':
            return Math.max(a1, Math.min(args[2] ?? a1, a0));
          default:
            return a0;
        }
      }
      if (
        id === 'query.anim_time' ||
        id === 'q.anim_time' ||
        id === 'query.life_time' ||
        id === 'q.life_time'
      ) {
        return animTime;
      }
      if (id === 'query.modified_move_speed' || id === 'q.modified_move_speed') return 0.7;
      return 0;
    }

    consume();
    return 0;
  }

  const result = parseExpression();
  return Number.isFinite(result) ? result : 0;
}

function evalChannelValue(val: AnimChannelValue | undefined, animTime: number, fallback: number): Vec3 {
  if (val === undefined) return { x: fallback, y: fallback, z: fallback };
  if (typeof val === 'number' || typeof val === 'string') {
    const s = evalMolang(val, animTime);
    return { x: s, y: s, z: s };
  }
  return {
    x: evalMolang(val[0] ?? fallback, animTime),
    y: evalMolang(val[1] ?? fallback, animTime),
    z: evalMolang(val[2] ?? fallback, animTime),
  };
}

// ---------------------------------------------------------------------------
// Bedrock geometry parser + Box-UV face calculator
// ---------------------------------------------------------------------------
export function parseBedrockGeometry(raw: unknown): ParsedBedrockGeometry {
  const root = raw as {
    'minecraft:geometry'?: Array<{
      description?: {
        identifier?: string;
        texture_width?: number;
        texture_height?: number;
      };
      bones?: Array<{
        name: string;
        parent?: string;
        pivot?: [number, number, number];
        rotation?: [number, number, number];
        cubes?: Array<{
          origin?: [number, number, number];
          size?: [number, number, number];
          uv?: [number, number] | BedrockPerFaceUvMap;
          inflate?: number;
          mirror?: boolean;
          rotation?: [number, number, number];
          pivot?: [number, number, number];
        }>;
      }>;
    }>;
  };
  const geo = root?.['minecraft:geometry']?.[0];
  if (!geo) {
    return { identifier: 'unknown', textureWidth: 64, textureHeight: 64, bones: [] };
  }
  return {
    identifier: geo.description?.identifier ?? 'geometry.unknown',
    textureWidth: geo.description?.texture_width ?? 64,
    textureHeight: geo.description?.texture_height ?? 64,
    bones: (geo.bones ?? []).map((b) => ({
      name: b.name,
      parent: b.parent,
      pivot: b.pivot ?? [0, 0, 0],
      rotation: b.rotation ?? [0, 0, 0],
      cubes: (b.cubes ?? []).map((c) => {
        const isPerFace = c.uv !== undefined && !Array.isArray(c.uv) && typeof c.uv === 'object';
        return {
          origin: c.origin ?? [0, 0, 0],
          size: c.size ?? [1, 1, 1],
          uv: isPerFace ? [0, 0] : ((c.uv as [number, number] | undefined) ?? [0, 0]),
          perFaceUv: isPerFace ? (c.uv as BedrockPerFaceUvMap) : undefined,
          inflate: c.inflate ?? 0,
          mirror: Boolean(c.mirror),
          rotation: c.rotation,
          pivot: c.pivot,
        };
      }),
    })),
  };
}

export interface UvRect {
  u0: number;
  v0: number;
  u1: number;
  v1: number;
}

/**
 * Standard Minecraft Bedrock box-UV unwrap mapped to Three.js BoxGeometry material order:
 * 0: +X (right/east), 1: -X (left/west), 2: +Y (top/up), 3: -Y (bottom/down), 4: +Z (back/south), 5: -Z (front/north)
 */
export function computeBedrockBoxUvRects(
  u: number,
  v: number,
  sx: number,
  sy: number,
  sz: number,
  tw: number,
  th: number,
  mirror = false
): [UvRect, UvRect, UvRect, UvRect, UvRect, UvRect] {
  const dx = Math.max(0.5, Math.abs(sx));
  const dy = Math.max(0.5, Math.abs(sy));
  const dz = Math.max(0.5, Math.abs(sz));
  const toRect = (x0: number, y0: number, w: number, h: number, flipX = false): UvRect => {
    const a = (x0 + (flipX ? w : 0)) / tw;
    const b = (x0 + (flipX ? 0 : w)) / tw;
    // Note: CanvasTexture default flipY = true => v=1 is top of image, v=0 is bottom
    const vt = 1 - y0 / th;
    const vb = 1 - (y0 + h) / th;
    return { u0: a, v0: vb, u1: b, v1: vt };
  };

  const east = toRect(u, v + dz, dz, dy, mirror);
  const north = toRect(u + dz, v + dz, dx, dy, mirror);
  const west = toRect(u + dz + dx, v + dz, dz, dy, mirror);
  const south = toRect(u + dz + dx + dz, v + dz, dx, dy, mirror);
  const up = toRect(u + dz, v, dx, dz, mirror);
  const down = toRect(u + dz + dx, v, dx, dz, mirror);

  return mirror
    ? [east, west, up, down, south, north]
    : [west, east, up, down, south, north];
}

/**
 * Maps Bedrock per-face UV entries onto Three.js BoxGeometry material order:
 * 0: +X (west after X mirror), 1: -X (east after X mirror), 2: +Y (up), 3: -Y (down), 4: +Z (south), 5: -Z (north)
 */
export function computeBedrockPerFaceUvRects(
  perFace: BedrockPerFaceUvMap,
  tw: number,
  th: number,
  mirror = false
): [UvRect, UvRect, UvRect, UvRect, UvRect, UvRect] {
  const fallback: UvRect = { u0: 0, v0: 1 - 1 / th, u1: 1 / tw, v1: 1 };
  const entryToRect = (entry: BedrockPerFaceUvEntry | undefined): UvRect => {
    if (!entry) return fallback;
    const [u, v] = entry.uv;
    const [w, h] = entry.uv_size;
    // Note: CanvasTexture flipY = true => v=1 is top, v=0 is bottom
    const x0 = Math.min(u, u + w);
    const x1 = Math.max(u, u + w);
    const y0 = Math.min(v, v + h);
    const y1 = Math.max(v, v + h);
    return {
      u0: (mirror ? x1 : x0) / tw,
      u1: (mirror ? x0 : x1) / tw,
      v0: 1 - y1 / th,
      v1: 1 - y0 / th,
    };
  };
  const east = entryToRect(perFace.east ?? perFace.north);
  const west = entryToRect(perFace.west ?? perFace.north);
  const up = entryToRect(perFace.up ?? perFace.north);
  const down = entryToRect(perFace.down ?? perFace.north);
  const south = entryToRect(perFace.south ?? perFace.north);
  const north = entryToRect(perFace.north ?? perFace.south);
  return mirror
    ? [east, west, up, down, south, north]
    : [west, east, up, down, south, north];
}

// ---------------------------------------------------------------------------
// Bedrock animation JSON parser & frame sampler
// ---------------------------------------------------------------------------
function parseChannel(raw: unknown): ParsedAnimChannel | undefined {
  if (raw === undefined || raw === null) return undefined;
  if (typeof raw === 'number' || typeof raw === 'string' || Array.isArray(raw)) {
    return { staticValue: raw as AnimChannelValue };
  }
  if (typeof raw === 'object') {
    const keyframes: ParsedKeyframe[] = [];
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      const t = Number(k);
      if (!Number.isFinite(t)) continue;
      if (v && typeof v === 'object' && !Array.isArray(v)) {
        const obj = v as { post?: AnimChannelValue; pre?: AnimChannelValue };
        keyframes.push({ time: t, value: obj.post ?? obj.pre ?? 0 });
      } else {
        keyframes.push({ time: t, value: v as AnimChannelValue });
      }
    }
    keyframes.sort((a, b) => a.time - b.time);
    if (keyframes.length === 0) return undefined;
    return { keyframes };
  }
  return undefined;
}

function sampleChannel(channel: ParsedAnimChannel | undefined, animTime: number, fallback: number): Vec3 {
  if (!channel) return { x: fallback, y: fallback, z: fallback };
  if (channel.staticValue !== undefined) return evalChannelValue(channel.staticValue, animTime, fallback);
  const kfs = channel.keyframes;
  if (!kfs || kfs.length === 0) return { x: fallback, y: fallback, z: fallback };
  if (kfs.length === 1 || animTime <= kfs[0].time) {
    return evalChannelValue(kfs[0].value, animTime, fallback);
  }
  const last = kfs[kfs.length - 1];
  if (animTime >= last.time) {
    return evalChannelValue(last.value, animTime, fallback);
  }
  for (let i = 0; i < kfs.length - 1; i++) {
    const a = kfs[i];
    const b = kfs[i + 1];
    if (animTime >= a.time && animTime <= b.time) {
      const span = Math.max(0.0001, b.time - a.time);
      const u = (animTime - a.time) / span;
      // Smoothstep easing gives fluid magical motion between keyframes
      const s = u * u * (3 - 2 * u);
      const va = evalChannelValue(a.value, animTime, fallback);
      const vb = evalChannelValue(b.value, animTime, fallback);
      return {
        x: va.x + (vb.x - va.x) * s,
        y: va.y + (vb.y - va.y) * s,
        z: va.z + (vb.z - va.z) * s,
      };
    }
  }
  return { x: fallback, y: fallback, z: fallback };
}

export function parseBedrockAnimations(raw: unknown): Record<string, ParsedBedrockAnimation> {
  const root = raw as {
    animations?: Record<
      string,
      {
        loop?: boolean | string;
        animation_length?: number;
        bones?: Record<
          string,
          {
            rotation?: unknown;
            position?: unknown;
            scale?: unknown;
          }
        >;
      }
    >;
  };
  const out: Record<string, ParsedBedrockAnimation> = {};
  const anims = root?.animations ?? {};
  for (const [key, def] of Object.entries(anims)) {
    const parts = key.split('.');
    const shortId = parts[parts.length - 1] ?? key;
    const holdOnLastFrame = def.loop === 'hold_on_last_frame';
    const loop = def.loop === true;
    const bones: Record<string, ParsedBoneAnimation> = {};
    let maxKf = 0;
    for (const [boneName, channels] of Object.entries(def.bones ?? {})) {
      const rotation = parseChannel(channels.rotation);
      const position = parseChannel(channels.position);
      const scale = parseChannel(channels.scale);
      for (const ch of [rotation, position, scale]) {
        const last = ch?.keyframes?.[ch.keyframes.length - 1];
        if (last && last.time > maxKf) maxKf = last.time;
      }
      bones[boneName] = { rotation, position, scale };
    }
    const length =
      typeof def.animation_length === 'number' && def.animation_length > 0
        ? def.animation_length
        : maxKf > 0
          ? maxKf
          : 4.0;
    out[shortId] = { key, shortId, loop, holdOnLastFrame, length, bones };
  }
  return out;
}

export function sampleBonePose(
  anim: ParsedBedrockAnimation | undefined,
  boneName: string,
  animTime: number
): SampledBonePose {
  if (!anim) {
    return {
      rotationDeg: { x: 0, y: 0, z: 0 },
      position: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    };
  }
  const b = anim.bones[boneName];
  if (!b) {
    return {
      rotationDeg: { x: 0, y: 0, z: 0 },
      position: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    };
  }
  const t = anim.holdOnLastFrame
    ? Math.min(anim.length, Math.max(0, animTime))
    : anim.length > 0
      ? ((animTime % anim.length) + anim.length) % anim.length
      : animTime;
  return {
    rotationDeg: sampleChannel(b.rotation, t, 0),
    position: sampleChannel(b.position, t, 0),
    scale: sampleChannel(b.scale, t, 1),
  };
}

// ---------------------------------------------------------------------------
// Complete In-Game Animation Catalog for all 4 Bosses + Mythic Gear
// ---------------------------------------------------------------------------
export const BOSS_INSPECT_TARGETS: readonly BossInspectTargetMeta[] = [
  {
    id: 'kaliya_naag',
    nameEn: 'Kaliya Naag',
    nameHi: 'कालिया नाग',
    roleEn: 'Main Boss 01 · The Poisoned Serpent',
    roleHi: 'मुख्य बॉस 01 · विषैला नागराज',
    dungeonLabel: 'Ancient Dungeon (Lv.10)',
    accentHex: '#A855F7',
    secondaryHex: '#22D3EE',
    defaultAnim: 'idle',
    animations: [
      { shortId: 'idle', animKey: 'animation.kaliya_naag.idle', labelEn: 'Idle Sway', labelHi: 'विश्राम', category: 'idle', summaryEn: 'Five emerald-violet hoods sway calmly above the lagoon.', summaryHi: 'पाँचों फन शांत लहर के साथ डोलते हैं।', fxColor: '#A855F7' },
      { shortId: 'move', animKey: 'animation.kaliya_naag.move', labelEn: 'Slither', labelHi: 'सर्प गति', category: 'idle', summaryEn: 'Coiled tail and crest sweep smoothly across the arena.', summaryHi: 'कुंडली और पूँछ तेज़ी से आगे बढ़ते हैं।', fxColor: '#34D399' },
      { shortId: 'attack', animKey: 'animation.kaliya_naag.attack', labelEn: 'Fang Lunge', labelHi: 'डंक प्रहार', category: 'combat', summaryEn: 'Central hood rears back and snaps forward.', summaryHi: 'केंद्रीय फन पीछे हटकर तेज़ी से झपट्टा मारता है।', fxColor: '#C084FC' },
      { shortId: 'poison_breath', animKey: 'animation.kaliya_naag.poison_breath', labelEn: 'Poison Breath', labelHi: 'विष-श्वास', category: 'combat', summaryEn: 'All hoods flare wide and exhale a lingering violet toxic cone.', summaryHi: 'फन फैलकर बैंगनी विष-प्रवाह छोड़ते हैं।', fxColor: '#A855F7' },
      { shortId: 'serpent_strike', animKey: 'animation.kaliya_naag.serpent_strike', labelEn: 'Serpent Strike', labelHi: 'नाग झपट्टा', category: 'combat', summaryEn: 'Rapid 3/4/5-head sequential strikes across the arena.', summaryHi: 'कई फन क्रमबद्ध होकर लगातार वार करते हैं।', fxColor: '#E879F9' },
      { shortId: 'constricting_coil', animKey: 'animation.kaliya_naag.constricting_coil', labelEn: 'Constricting Coil', labelHi: 'नागपाश कुंडली', category: 'aura', summaryEn: 'Full 360° serpent coil spin trapping nearby warriors.', summaryHi: '360° कुंडली घुमाकर क्षेत्र को घेरता है।', fxColor: '#8B5CF6' },
      { shortId: 'toxic_wave', animKey: 'animation.kaliya_naag.toxic_wave', labelEn: 'Toxic Wave', labelHi: 'विषैली लहर', category: 'combat', summaryEn: 'Massive Phase 3 slam unleashing an arena-wide violet tide.', summaryHi: 'चरण 3 में पूरे अखाड़े में विषैली लहर।', fxColor: '#D946EF' },
      { shortId: 'surrender', animKey: 'animation.kaliya_naag.surrender', labelEn: 'Surrender (Alive)', labelHi: 'जीवित समर्पण', category: 'ending', summaryEn: 'Bows low with respectful hoods — never dies normally.', summaryHi: 'सिर झुकाकर जीवित समर्पण करता है।', fxColor: '#FDE047' },
      { shortId: 'depart', animKey: 'animation.kaliya_naag.depart', labelEn: 'Depart', labelHi: 'प्रस्थान', category: 'ending', summaryEn: 'Calmly sinks back into the purified lagoon waters.', summaryHi: 'शांत जल में पुनः लौट जाता है।', fxColor: '#38BDF8' },
    ],
  },
  {
    id: 'raktabija',
    nameEn: 'Raktabija',
    nameHi: 'रक्तबीज',
    roleEn: 'Main Boss 02 · The Blood-Seed Asura',
    roleHi: 'मुख्य बॉस 02 · रक्तबीज असुर',
    dungeonLabel: 'Asura Dungeon (Lv.10)',
    accentHex: '#EF4444',
    secondaryHex: '#F97316',
    defaultAnim: 'idle',
    animations: [
      { shortId: 'idle', animKey: 'animation.raktabija.idle', labelEn: 'Idle Pulse', labelHi: 'विश्राम', category: 'idle', summaryEn: 'Four obsidian arms breathe around the pulsing crimson aura core.', summaryHi: 'चारों भुजाएँ चमकते केंद्र के साथ साँस लेती हैं।', fxColor: '#EF4444' },
      { shortId: 'stalk', animKey: 'animation.raktabija.stalk', labelEn: 'Stalk', labelHi: 'पीछा', category: 'idle', summaryEn: 'Heavy armored stride advancing through the caldera.', summaryHi: 'भारी कवच के साथ आगे बढ़ता है।', fxColor: '#F97316' },
      { shortId: 'attack', animKey: 'animation.raktabija.attack', labelEn: 'Caldera Slam', labelHi: 'अग्नि प्रहार', category: 'combat', summaryEn: 'Twin upper arms wind back and smash the obsidian floor.', summaryHi: 'ऊपरी भुजाएँ ज़मीन पर ज़ोरदार वार करती हैं।', fxColor: '#DC2626' },
      { shortId: 'aura_harvest', animKey: 'animation.raktabija.aura_harvest', labelEn: 'Aura Harvest', labelHi: 'आभा संचय', category: 'aura', summaryEn: 'Spreads all 4 arms to channel Aura (HIT to interrupt!).', summaryHi: 'चारों भुजाएँ फैलाकर आभा खींचता है।', fxColor: '#FB7185' },
      { shortId: 'echo_siphon', animKey: 'animation.raktabija.echo_siphon', labelEn: 'Echo Siphon', labelHi: 'प्रतिरूप अवशोषण', category: 'aura', summaryEn: 'Draws crimson beams back from active echoes.', summaryHi: 'सक्रिय प्रतिरूपों से ऊर्जा खींचता है।', fxColor: '#F43F5E' },
      { shortId: 'clone_bloom', animKey: 'animation.raktabija.clone_bloom', labelEn: 'Clone Bloom', labelHi: 'प्रतिरूप प्रस्फुटन', category: 'aura', summaryEn: 'Core swells violently to unfold translucent crimson echoes.', summaryHi: 'केंद्र चमककर अल्पकालिक प्रतिरूप बनाता है।', fxColor: '#F59E0B' },
      { shortId: 'overcharge_surge', animKey: 'animation.raktabija.overcharge_surge', labelEn: 'Overcharge Surge', labelHi: 'अति-ऊर्जा विस्फोट', category: 'combat', summaryEn: 'Raises arms skyward as magma core overcharges.', summaryHi: 'अति-ऊर्जा एकत्र कर विस्फोटक हमला।', fxColor: '#FB923C' },
      { shortId: 'aura_break', animKey: 'animation.raktabija.aura_break', labelEn: 'Aura Break', labelHi: 'आभा भंग', category: 'combat', summaryEn: 'Counter-hit stagger when you interrupt a channel.', summaryHi: 'प्रहार से आभा टूटने पर लड़खड़ाहट।', fxColor: '#FDE047' },
      { shortId: 'surrender', animKey: 'animation.raktabija.surrender', labelEn: 'Surrender (Alive)', labelHi: 'जीवित समर्पण', category: 'ending', summaryEn: 'Drops knees and yields alive before opening a crimson portal.', summaryHi: 'घुटने टेककर जीवित समर्पण करता है।', fxColor: '#FBBF24' },
      { shortId: 'depart', animKey: 'animation.raktabija.depart', labelEn: 'Depart', labelHi: 'प्रस्थान', category: 'ending', summaryEn: 'Core dims quietly as he steps into the exit portal.', summaryHi: 'लाल द्वार से शांत प्रस्थान।', fxColor: '#9CA3AF' },
    ],
  },
  {
    id: 'mahadev',
    nameEn: 'Mahadev',
    nameHi: 'महादेव',
    roleEn: 'Main Boss 03 · The Ascetic Lord',
    roleHi: 'मुख्य बॉस 03 · महादेव',
    dungeonLabel: 'Shaiva Dungeon (Lv.10)',
    accentHex: '#38BDF8',
    secondaryHex: '#FBBF24',
    defaultAnim: 'idle',
    animations: [
      { shortId: 'idle', animKey: 'animation.mahadev.idle', labelEn: 'Calm Ascetic', labelHi: 'शांत मुद्रा', category: 'idle', summaryEn: 'Serene floating crescent halo and steady golden trishul.', summaryHi: 'शांत अर्धचंद्र आभा और स्थिर त्रिशूल।', fxColor: '#38BDF8' },
      { shortId: 'greeting', animKey: 'animation.mahadev.greeting', labelEn: 'Sacred Greeting', labelHi: 'पावन स्वागत', category: 'aura', summaryEn: 'Polite bow and calm gesture welcoming the warrior.', summaryHi: 'योद्धा का शांत एवं आदरपूर्वक स्वागत।', fxColor: '#7DD3FC' },
      { shortId: 'trishul_stance', animKey: 'animation.mahadev.trishul_stance', labelEn: 'Trishul Stance', labelHi: 'त्रिशूल रक्षा', category: 'aura', summaryEn: 'Crescent Moon Guard stance — time a clean strike to break it.', summaryHi: 'अर्धचंद्र रक्षा मुद्रा — सही समय पर तोड़ें।', fxColor: '#60A5FA' },
      { shortId: 'charge', animKey: 'animation.mahadev.charge', labelEn: 'Divine Charge', labelHi: 'दिव्य संचय', category: 'combat', summaryEn: 'Draws the trishul back as the third eye ignites.', summaryHi: 'तीसरा नेत्र चमकते हुए त्रिशूल तैयार।', fxColor: '#0EA5E9' },
      { shortId: 'strike', animKey: 'animation.mahadev.strike', labelEn: 'Trishul Strike', labelHi: 'त्रिशूल प्रहार', category: 'combat', summaryEn: 'Decisive arc strike cutting through the sanctum.', summaryHi: 'सटीक एवं तीव्र त्रिशूल प्रहार।', fxColor: '#38BDF8' },
      { shortId: 'tandav', animKey: 'animation.mahadev.tandav', labelEn: 'Rudra Tandav', labelHi: 'रुद्र तांडव', category: 'combat', summaryEn: 'Cosmic spinning dance with rapid rotating crescent halo.', summaryHi: 'घूमते अर्धचंद्र के साथ दिव्य तांडव।', fxColor: '#818CF8' },
      { shortId: 'stagger', animKey: 'animation.mahadev.stagger', labelEn: 'Guard Broken', labelHi: 'रक्षा भंग', category: 'combat', summaryEn: 'Respectful step back when the player counters cleanly.', summaryHi: 'सटीक प्रहार पर क्षणिक विराम।', fxColor: '#FDE047' },
      { shortId: 'final_trial', animKey: 'animation.mahadev.final_trial', labelEn: 'Third Eye Trial', labelHi: 'तीसरा नेत्र परीक्षा', category: 'aura', summaryEn: 'Both arms rise and the third eye flares brightly in Phase 3.', summaryHi: 'चरण 3 में तीसरा नेत्र प्रज्वलित।', fxColor: '#F59E0B' },
      { shortId: 'blessing', animKey: 'animation.mahadev.blessing', labelEn: 'Blessing', labelHi: 'आशीर्वाद', category: 'ending', summaryEn: 'Bestows the Mahavira Sword & Shaiva Trishul Seal.', summaryHi: 'महावीर तलवार व त्रिशूल मुद्रा प्रदान।', fxColor: '#FBBF24' },
      { shortId: 'depart', animKey: 'animation.mahadev.depart', labelEn: 'Divine Ascent', labelHi: 'दिव्य प्रस्थान', category: 'ending', summaryEn: 'Departs peacefully inside radiant sapphire and gold light.', summaryHi: 'नीली व सुनहरी ज्योति में शांत प्रस्थान।', fxColor: '#E0F2FE' },
    ],
  },
  {
    id: 'vishnu',
    nameEn: 'Lord Vishnu',
    nameHi: 'भगवान विष्णु',
    roleEn: 'Final Boss 04 · The Eternal Preserver',
    roleHi: 'अंतिम बॉस 04 · अनंत पालक',
    dungeonLabel: 'Vaishnava Dungeon (Lv.10)',
    accentHex: '#FBBF24',
    secondaryHex: '#60A5FA',
    defaultAnim: 'idle',
    animations: [
      { shortId: 'idle', animKey: 'animation.vishnu.idle', labelEn: 'Eternal Poise', labelHi: 'शांत मुद्रा', category: 'idle', summaryEn: 'Serene floating stance; Sudarshana Chakra and golden mandala halo spin gracefully.', summaryHi: 'सुदर्शन चक्र और सुनहरा प्रभामंडल घूमते रहते हैं।', fxColor: '#FBBF24' },
      { shortId: 'greeting', animKey: 'animation.vishnu.greeting', labelEn: 'Vaikuntha Welcome', labelHi: 'पावन स्वागत', category: 'aura', summaryEn: 'Welcomes the warrior peacefully before testing patience and dharma.', summaryHi: 'धैर्य व धर्म की परीक्षा हेतु शांत स्वागत।', fxColor: '#60A5FA' },
      { shortId: 'chakra_stance', animKey: 'animation.vishnu.chakra_stance', labelEn: 'Sudarshana Orbit', labelHi: 'सुदर्शन परिभ्रमण', category: 'combat', summaryEn: 'Raises the spinning Chakra arm to project golden floor lanes.', summaryHi: 'चमकती सुनहरी ऊर्जा-रेखाएँ और सुरक्षित मार्ग।', fxColor: '#FDE047' },
      { shortId: 'attack', animKey: 'animation.vishnu.attack', labelEn: 'Panchajanya Resonance', labelHi: 'पाञ्चजन्य नाद', category: 'combat', summaryEn: 'Resonates the conch shell unleashing concentric azure waves.', summaryHi: 'पाञ्चजन्य शंख से उठती नीली ध्वनि-तरंगें।', fxColor: '#38BDF8' },
      { shortId: 'tide', animKey: 'animation.vishnu.tide', labelEn: 'Kshira Sagara Tide', labelHi: 'क्षीरसागर लहर', category: 'combat', summaryEn: 'Sweeps twin ocean-light waves with a clear central safe band.', summaryHi: 'दो क्रमबद्ध दिव्य सागर लहरें।', fxColor: '#22D3EE' },
      { shortId: 'constellation', animKey: 'animation.vishnu.constellation', labelEn: 'Dharma Constellation', labelHi: 'धर्म नक्षत्र', category: 'combat', summaryEn: 'Connects cosmic star nodes along luminous cardinal lanes.', summaryHi: 'नक्षत्र बिंदु जुड़कर प्रकाश-रेखाएँ बनाते हैं।', fxColor: '#93C5FD' },
      { shortId: 'stagger', animKey: 'animation.vishnu.stagger', labelEn: 'Pause & Reflect', labelHi: 'विराम मुद्रा', category: 'combat', summaryEn: 'Recovery pause after each divine pattern.', summaryHi: 'हर दिव्य प्रहार के बाद क्षणिक विराम।', fxColor: '#FCD34D' },
      { shortId: 'vishvarupa', animKey: 'animation.vishnu.vishvarupa', labelEn: 'Vishvarupa Darshan', labelHi: 'विश्वरूप दर्शन', category: 'aura', summaryEn: 'Non-damaging universal-form reveal as the golden halo expands wide.', summaryHi: 'निःक्षति विश्वरूप दर्शन; दिव्य प्रभामंडल का विस्तार।', fxColor: '#FEF08A' },
      { shortId: 'blessing', animKey: 'animation.vishnu.blessing', labelEn: 'Eternal Blessing', labelHi: 'विष्णु आशीर्वाद', category: 'ending', summaryEn: 'Lowers mace and grants Suryaputra Armour & Vaishnava Seal.', summaryHi: 'सूर्यपुत्र कवच व वैष्णव मुद्रा प्रदान।', fxColor: '#F59E0B' },
      { shortId: 'depart', animKey: 'animation.vishnu.depart', labelEn: 'Two-Day Counsel', labelHi: 'विश्राम संदेश', category: 'ending', summaryEn: 'Returns warrior near spawn to rest for 2 Minecraft days (48,000 ticks).', summaryHi: 'दो पूर्ण दिन (48,000 टिक) विश्राम का संदेश।', fxColor: '#60A5FA' },
    ],
  },
  {
    id: 'mahavira_sword',
    nameEn: 'Mahavira Sword',
    nameHi: 'महावीर तलवार',
    roleEn: 'Mythic Reward Weapon · Fixed Hold Pose',
    roleHi: 'पौराणिक शस्त्र · सही पकड़ कोण',
    dungeonLabel: "Reward: Mahadev's Trial",
    accentHex: '#0EA5E9',
    secondaryHex: '#FBBF24',
    defaultAnim: 'showcase',
    animations: [
      { shortId: 'showcase', animKey: 'showcase', labelEn: '360° Showcase', labelHi: '360° दर्शन', category: 'idle', summaryEn: 'Inspect the sapphire Om crossguard, gold wings & cobalt fuller blade.', summaryHi: 'नीलमणि ॐ गार्ड व स्वर्ण पंख देखें।', fxColor: '#38BDF8' },
      { shortId: 'first_person', animKey: 'animation.mahavira_sword.first_person', labelEn: 'Fixed 1st-Person', labelHi: 'सही पकड़ कोण', category: 'aura', summaryEn: 'Exact upright MCPE hold pose (blade pointing UP & forward!).', summaryHi: 'अब तलवार सीधी ऊपर व आगे दिखेगी!', fxColor: '#FBBF24' },
      { shortId: 'divine_slash', animKey: 'divine_slash', labelEn: 'Divine Slash', labelHi: 'दिव्य प्रहार तरंग', category: 'combat', summaryEn: 'Sweeping azure crescent wave (no blocking white endrod!).', summaryHi: 'स्वच्छ नीली ऊर्जा तरंग।', fxColor: '#0EA5E9' },
    ],
  },
  {
    id: 'suryaputra_armour',
    nameEn: 'Suryaputra Armour',
    nameHi: 'सूर्यपुत्र कवच',
    roleEn: 'Divine Armour of Karna · 5 Solar Powers',
    roleHi: 'कर्ण का दिव्य कवच · 5 सूर्य शक्तियाँ',
    dungeonLabel: "Reward: Lord Vishnu's Blessing",
    accentHex: '#F59E0B',
    secondaryHex: '#EF4444',
    defaultAnim: 'idle',
    animations: [
      { shortId: 'idle', animKey: 'animation.suryaputra_armour.idle', labelEn: 'Solar Halo Aura', labelHi: 'सूर्य तेज आभा', category: 'idle', summaryEn: 'Radiant golden solar disc spins behind the crimson cape and Kavacha plate.', summaryHi: 'लाल चोगे के पीछे सुनहरा सूर्य-चक्र घूमता है।', fxColor: '#FDE047' },
      { shortId: 'rath_chakra', animKey: 'animation.suryaputra_armour.rath_chakra', labelEn: 'Rath Chakra Burst', labelHi: 'रथ चक्र विस्फोट', category: 'combat', summaryEn: 'Circular solar-energy burst unleashing blinding amber radiance.', summaryHi: 'गोलाकार सूर्य-ऊर्जा विस्फोट।', fxColor: '#FB923C' },
    ],
  },
];
