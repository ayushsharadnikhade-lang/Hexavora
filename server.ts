import 'dotenv/config';
import express from 'express';
import path from 'path';
import os from 'os';
import crypto from 'crypto';
import fs from 'fs/promises';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  GEMINI_BUILDER_TOOLS,
  validateAiAction,
  type AiBuilderAction,
  type SceneSummaryPayload,
} from './src/mc/aiTools.ts';
import { MATERIAL_THEMES, PREFAB_LIBRARY } from './src/mc/prefabs.ts';
import { ARCHITECTURAL_STYLE_RULES, CURATED_STYLES } from './src/mc/styleLibrary.ts';

const execFileAsync = promisify(execFile);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const SYSTEM_INSTRUCTION = [
  'You are Hexavora Architect, a creative Minecraft Bedrock/MCPE 1.21+ base designer embedded side-by-side inside a 3D voxel builder.',
  'You have real artistic taste for silhouettes, focal points, symmetry vs asymmetry, color contrast, height variation, and playable survival base flow.',
  'ONLINE PLAYER-BUILD RESEARCH (IMPORTANT): When the user asks to design, invent, upgrade, or research a base theme/style (or asks what players build online), use the google_search tool FIRST to scan real player-built Minecraft & MCPE bases matching their request (for example: popular r/Minecraftbuilds, Planet Minecraft, YouTube showcase layouts, survival mega-base guides).',
  'Extract the designing style from those player builds before calling builder tools:',
  '1) Silhouette & vertical focal point (dominant central/rear keep or spire flanked by lower wings and perimeter towers).',
  '2) 60-30-10 material palette & contrast (primary wall theme, darker trim/roof contrast, glowing beacon/portal/fountain focal points mapped cleanly to our available themes).',
  '3) Functional survival zoning (living shelter, storage vault, forge, enchanting tower, nether portal shrine, defensive watchtowers/walls, central courtyard landmark).',
  '4) Spatial depth & zero overlap (keep non-base structures cleanly spaced 13–20 blocks apart with clear sightlines and walkways).',
  'Shared architectural rules: ' + ARCHITECTURAL_STYLE_RULES.join(' '),
  'Built-in reference styles you can build upon or remix: ' +
    CURATED_STYLES.map((s) => `${s.name} (${s.primaryTheme}/${s.accentTheme}: ${s.tagline})`).join('; ') +
    '.',
  'When modifying the 3D scene, call the provided builder tool functions directly so the user’s 3D viewport updates live right beside this chat.',
  'Available prefabs: ' +
    PREFAB_LIBRARY.map((p) => `${p.id} (${p.name}, ${p.role}, ${p.sizeLabel})`).join('; ') +
    '.',
  'Available material themes: ' +
    MATERIAL_THEMES.map((t) => `${t.id} (${t.label})`).join(', ') +
    '.',
  'PLAYABLE MCPE SURVIVAL BASE: Every prefab now has REAL open walkable doorways, interior stairs (watchtower & enchant_tower), and functional Bedrock 1.21 blocks (crafting_table, furnace, blast_furnace, smoker, anvil, smithing_table, grindstone, enchanting_table + 15 bookshelves, brewing_stand, cauldron, ender_chest, chests & barrels, lanterns, water canals, lightable hollow obsidian portal frame). Mention the real playable rooms you combined! For a full ready-to-play hub, you can also call auto_create with preset "survival_hex".',
  'Spatial tip: hex_base spans ~48x42 unscaled (scale 1.4-1.6 gives generous deck space). Deck top is Y=Math.ceil((5*Math.round(6*scale))/6), so omitting y on add_prefab seats structures flush on the hex deck automatically.',
  'Keep coordinates clean and non-overlapping inside radius ~18 on a scaled hex_base, or use wider spacing (14-22 blocks apart) for ground castles/villages.',
  'ALWAYS finish with a concise, enthusiastic 2-4 sentence reply that names the specific player-build design style patterns you used (silhouette, palette contrast, survival flow) and what you applied in the 3D viewport.',
].join(' ');

export interface GroundedSource {
  url: string;
  title?: string;
}

function sanitizeSourceUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 500) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

function extractGroundedSources(steps: unknown[] | undefined): GroundedSource[] {
  const byUrl = new Map<string, GroundedSource>();
  if (!Array.isArray(steps)) return [];

  for (const step of steps) {
    if (!step || typeof step !== 'object') continue;
    const rec = step as { type?: string; content?: unknown[] };
    if (rec.type !== 'model_output' || !Array.isArray(rec.content)) continue;
    for (const block of rec.content) {
      if (!block || typeof block !== 'object') continue;
      const b = block as { type?: string; annotations?: unknown[] };
      if (b.type !== 'text' || !Array.isArray(b.annotations)) continue;
      for (const ann of b.annotations) {
        if (!ann || typeof ann !== 'object') continue;
        const a = ann as { type?: string; url?: unknown; title?: unknown };
        if (a.type !== 'url_citation') continue;
        const safeUrl = sanitizeSourceUrl(a.url);
        if (!safeUrl || byUrl.has(safeUrl)) continue;
        const title =
          typeof a.title === 'string' && a.title.trim().length > 0
            ? a.title.trim().slice(0, 90)
            : undefined;
        byUrl.set(safeUrl, { url: safeUrl, title });
        if (byUrl.size >= 5) return Array.from(byUrl.values());
      }
    }
  }

  return Array.from(byUrl.values());
}

let searchQuotaCooldownUntil = 0;

const WEB_SCAN_INTENT =
  /\b(scan|search|browse|look\s*up|online|internet|web|reddit|planet\s*minecraft|youtube|latest|trending)\b/i;

function getGeminiClient(maxRetries?: number): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: { 'User-Agent': 'aistudio-build' },
      ...(maxRetries !== undefined ? { retryOptions: { attempts: Math.max(1, maxRetries + 1) } } : {}),
    },
  });
}

function sanitizeSceneSummary(raw: unknown): SceneSummaryPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const layersRaw = Array.isArray(obj.layers) ? obj.layers.slice(0, 40) : [];
  return {
    sceneName: typeof obj.sceneName === 'string' ? obj.sceneName.slice(0, 48) : 'Untitled Build',
    selectedLayerId: typeof obj.selectedLayerId === 'string' ? obj.selectedLayerId.slice(0, 64) : null,
    blockCount: typeof obj.blockCount === 'number' && Number.isFinite(obj.blockCount) ? Math.round(obj.blockCount) : 0,
    dimensions: typeof obj.dimensions === 'string' ? obj.dimensions.slice(0, 32) : '0×0×0',
    layers: layersRaw
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .map((l) => ({
        id: typeof l.id === 'string' ? l.id.slice(0, 64) : '',
        name: typeof l.name === 'string' ? l.name.slice(0, 36) : 'Layer',
        kind: l.kind === 'photo' ? 'photo' : 'prefab',
        prefabId: typeof l.prefabId === 'string' ? l.prefabId.slice(0, 32) : undefined,
        materialTheme: typeof l.materialTheme === 'string' ? l.materialTheme.slice(0, 24) : undefined,
        x: typeof l.x === 'number' && Number.isFinite(l.x) ? Math.round(l.x) : 0,
        y: typeof l.y === 'number' && Number.isFinite(l.y) ? Math.round(l.y) : 0,
        z: typeof l.z === 'number' && Number.isFinite(l.z) ? Math.round(l.z) : 0,
        rotationY: typeof l.rotationY === 'number' && Number.isFinite(l.rotationY) ? Math.round(l.rotationY) : 0,
        scale: typeof l.scale === 'number' && Number.isFinite(l.scale) ? Number(l.scale.toFixed(2)) : 1,
        locked: Boolean(l.locked),
        visible: l.visible !== false,
      })),
  };
}

function summarizeSceneForPrompt(scene: SceneSummaryPayload | null): string {
  if (!scene || scene.layers.length === 0) {
    return 'Current 3D scene is empty.';
  }
  const lines = scene.layers.map((l) => {
    const sel = l.id === scene.selectedLayerId ? ' [SELECTED]' : '';
    const lock = l.locked ? ' [LOCKED]' : '';
    const theme = l.materialTheme && l.materialTheme !== 'default' ? ` theme=${l.materialTheme}` : '';
    return `- ${l.name} (${l.prefabId ?? l.kind}) at (${l.x},${l.y},${l.z}) rot=${l.rotationY}° scale=${l.scale}${theme}${sel}${lock}`;
  });
  return `Current scene "${scene.sceneName}" (${scene.dimensions}, ${scene.blockCount} blocks):\n${lines.join('\n')}`;
}

type AccessRole = 'developer' | 'tester';

interface ScryptKeyRecord {
  saltHex: string;
  hashHex: string;
}

interface AccessSessionPayload {
  role: AccessRole;
  jti: string;
  iat: number;
  exp: number;
}

const SESSION_SIGNING_KEY =
  process.env.SESSION_SIGNING_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

const DEVELOPER_TTL_SEC = 12 * 60 * 60;
const TESTER_TTL_SEC = 6 * 60 * 60;

// In-memory salted scrypt hashes for one-time first-run preview setup when env vars are unset.
let claimedDeveloperHash: ScryptKeyRecord | null = null;
let claimedTesterHash: ScryptKeyRecord | null = null;

// Revoked session token IDs so signed-out tokens cannot be replayed.
const revokedJtis = new Map<string, number>();

// Per-IP + global brute-force protection state.
interface AttemptBucket {
  failures: number;
  lockUntil: number;
  lockLevel: number;
  lastAttempt: number;
}
const ipAttempts = new Map<string, AttemptBucket>();
const globalAttempts: AttemptBucket = {
  failures: 0,
  lockUntil: 0,
  lockLevel: 0,
  lastAttempt: 0,
};
const MAX_FAILED_ATTEMPTS = 5;
const GLOBAL_MAX_FAILED_ATTEMPTS = 25;
const LOCKOUT_DURATIONS_MS = [60_000, 5 * 60_000, 15 * 60_000];
const ATTEMPT_WINDOW_MS = 15 * 60_000;

function hashAccessKey(plain: string, saltHex?: string): ScryptKeyRecord {
  const salt = saltHex ? Buffer.from(saltHex, 'hex') : crypto.randomBytes(16);
  const derived = crypto.scryptSync(plain, salt, 64, { N: 16384, r: 8, p: 1 });
  return { saltHex: salt.toString('hex'), hashHex: derived.toString('hex') };
}

function verifyAgainstHash(candidate: string, record: ScryptKeyRecord | null): boolean {
  // Always run scrypt even if record is missing so response timing stays uniform.
  const dummySalt = '00112233445566778899aabbccddeeff';
  const dummyHash = Buffer.alloc(64);
  const saltHex = record ? record.saltHex : dummySalt;
  const expected = record ? Buffer.from(record.hashHex, 'hex') : dummyHash;
  const actual = crypto.scryptSync(candidate, Buffer.from(saltHex, 'hex'), 64, {
    N: 16384,
    r: 8,
    p: 1,
  });
  const matched =
    actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
  return Boolean(record && matched);
}

function getEnvAccessKeys(): { developer: string; tester: string } {
  return {
    developer: process.env.DEVELOPER_ACCESS_KEY?.trim() || '',
    tester: process.env.TESTER_ACCESS_KEY?.trim() || '',
  };
}

// Cache env-var scrypt hashes in memory keyed by a short HMAC fingerprint so env changes reflect instantly.
let cachedEnvFingerprint = '';
let cachedEnvDevHash: ScryptKeyRecord | null = null;
let cachedEnvTesterHash: ScryptKeyRecord | null = null;

function resolveActiveKeyHashes(): {
  configured: boolean;
  envLocked: boolean;
  devHash: ScryptKeyRecord | null;
  testerHash: ScryptKeyRecord | null;
} {
  const env = getEnvAccessKeys();
  const hasEnvBoth = env.developer.length >= 6 && env.tester.length >= 6;
  if (hasEnvBoth) {
    const fp = crypto
      .createHmac('sha256', SESSION_SIGNING_KEY)
      .update(`${env.developer}\0${env.tester}`)
      .digest('hex');
    if (fp !== cachedEnvFingerprint) {
      cachedEnvDevHash = hashAccessKey(env.developer);
      cachedEnvTesterHash = hashAccessKey(env.tester);
      cachedEnvFingerprint = fp;
    }
    return {
      configured: true,
      envLocked: true,
      devHash: cachedEnvDevHash,
      testerHash: cachedEnvTesterHash,
    };
  }
  const hasClaimed = Boolean(claimedDeveloperHash && claimedTesterHash);
  return {
    configured: hasClaimed,
    envLocked: false,
    devHash: claimedDeveloperHash,
    testerHash: claimedTesterHash,
  };
}

function signAccessToken(role: AccessRole): { token: string; session: AccessSessionPayload } {
  const nowSec = Math.floor(Date.now() / 1000);
  const ttl = role === 'developer' ? DEVELOPER_TTL_SEC : TESTER_TTL_SEC;
  const payload: AccessSessionPayload = {
    role,
    jti: crypto.randomUUID(),
    iat: nowSec,
    exp: nowSec + ttl,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SIGNING_KEY)
    .update(encoded)
    .digest('base64url');
  return { token: `${encoded}.${sig}`, session: payload };
}

function pruneRevokedJtis() {
  const nowSec = Math.floor(Date.now() / 1000);
  for (const [jti, exp] of revokedJtis.entries()) {
    if (exp <= nowSec) revokedJtis.delete(jti);
  }
}

function verifyAccessToken(rawToken: string | null): AccessSessionPayload | null {
  if (!rawToken || rawToken.length > 1024) return null;
  const dotIdx = rawToken.indexOf('.');
  if (dotIdx <= 0 || dotIdx === rawToken.length - 1) return null;
  if (rawToken.indexOf('.', dotIdx + 1) !== -1) return null;

  const encoded = rawToken.slice(0, dotIdx);
  const providedSig = rawToken.slice(dotIdx + 1);
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SIGNING_KEY)
    .update(encoded)
    .digest('base64url');

  const a = Buffer.from(providedSig, 'utf8');
  const b = Buffer.from(expectedSig, 'utf8');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as Partial<AccessSessionPayload>;
    if (parsed.role !== 'developer' && parsed.role !== 'tester') return null;
    if (typeof parsed.jti !== 'string' || !parsed.jti) return null;
    if (typeof parsed.exp !== 'number' || typeof parsed.iat !== 'number') return null;
    const nowSec = Math.floor(Date.now() / 1000);
    if (parsed.exp <= nowSec) return null;
    pruneRevokedJtis();
    if (revokedJtis.has(parsed.jti)) return null;
    return {
      role: parsed.role,
      jti: parsed.jti,
      iat: parsed.iat,
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

function readBearerToken(req: express.Request): string | null {
  const header = req.headers.authorization;
  if (typeof header !== 'string') return null;
  const match = header.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}

function getClientKey(req: express.Request): string {
  // Combine socket address + bounded forwarded header so trivial header spoofing cannot reset buckets.
  const socketIp = req.socket.remoteAddress || 'unknown';
  const fwd = typeof req.headers['x-forwarded-for'] === 'string'
    ? req.headers['x-forwarded-for'].split(',')[0].trim().slice(0, 64)
    : '';
  return fwd ? `${socketIp}|${fwd}` : socketIp;
}

function getLockoutRemainingSec(clientKey: string): number {
  const now = Date.now();
  const ipBucket = ipAttempts.get(clientKey);
  const ipWait = ipBucket && ipBucket.lockUntil > now ? ipBucket.lockUntil - now : 0;
  const globalWait = globalAttempts.lockUntil > now ? globalAttempts.lockUntil - now : 0;
  const waitMs = Math.max(ipWait, globalWait);
  return waitMs > 0 ? Math.ceil(waitMs / 1000) : 0;
}

function recordFailedAttempt(clientKey: string): number {
  const now = Date.now();
  if (ipAttempts.size > 2000) {
    for (const [k, v] of ipAttempts.entries()) {
      if (now - v.lastAttempt > ATTEMPT_WINDOW_MS && v.lockUntil <= now) {
        ipAttempts.delete(k);
      }
    }
  }
  const bucket = ipAttempts.get(clientKey) ?? {
    failures: 0,
    lockUntil: 0,
    lockLevel: 0,
    lastAttempt: now,
  };
  if (now - bucket.lastAttempt > ATTEMPT_WINDOW_MS && bucket.lockUntil <= now) {
    bucket.failures = 0;
  }
  bucket.failures += 1;
  bucket.lastAttempt = now;
  if (bucket.failures >= MAX_FAILED_ATTEMPTS) {
    const duration =
      LOCKOUT_DURATIONS_MS[Math.min(bucket.lockLevel, LOCKOUT_DURATIONS_MS.length - 1)];
    bucket.lockUntil = now + duration;
    bucket.lockLevel = Math.min(bucket.lockLevel + 1, LOCKOUT_DURATIONS_MS.length - 1);
    bucket.failures = 0;
  }
  ipAttempts.set(clientKey, bucket);

  if (now - globalAttempts.lastAttempt > ATTEMPT_WINDOW_MS && globalAttempts.lockUntil <= now) {
    globalAttempts.failures = 0;
  }
  globalAttempts.failures += 1;
  globalAttempts.lastAttempt = now;
  if (globalAttempts.failures >= GLOBAL_MAX_FAILED_ATTEMPTS) {
    globalAttempts.lockUntil = now + LOCKOUT_DURATIONS_MS[0];
    globalAttempts.failures = 0;
  }

  return getLockoutRemainingSec(clientKey);
}

function clearFailedAttempts(clientKey: string) {
  ipAttempts.delete(clientKey);
}

function formatSessionResponse(session: AccessSessionPayload | null) {
  if (!session) return null;
  return {
    role: session.role,
    label: session.role === 'developer' ? 'Developer Admin' : 'Tester',
    exp: session.exp,
  };
}

function normalizeOrigin(raw: string): string | null {
  const trimmed = raw.trim().replace(/\/+$/, '');
  if (!trimmed) return null;
  if (trimmed === 'capacitor://localhost') return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.origin;
    }
  } catch {
    return null;
  }
  return null;
}

function buildAllowedOrigins(): Set<string> {
  const allowed = new Set<string>([
    'https://localhost',
    'capacitor://localhost',
    'http://localhost',
    'http://localhost:3000',
    'http://127.0.0.1:3000',
  ]);

  const appUrlOrigin = process.env.APP_URL ? normalizeOrigin(process.env.APP_URL) : null;
  if (appUrlOrigin) {
    allowed.add(appUrlOrigin);
  }

  const extra = process.env.ALLOWED_ORIGINS || '';
  for (const entry of extra.split(',')) {
    const normalized = normalizeOrigin(entry);
    if (normalized) {
      allowed.add(normalized);
    }
  }

  return allowed;
}

async function startServer() {
  const app = express();
  const allowedOrigins = buildAllowedOrigins();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader('Cache-Control', 'no-store');
    next();
  });
  app.use('/api', (req, res, next) => {
    const rawOrigin = typeof req.headers.origin === 'string' ? req.headers.origin : '';
    const origin = rawOrigin ? normalizeOrigin(rawOrigin) : null;
    if (rawOrigin) {
      res.setHeader('Vary', 'Origin');
    }
    if (origin && allowedOrigins.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Max-Age', '86400');
    }
    if (req.method === 'OPTIONS') {
      if (rawOrigin && (!origin || !allowedOrigins.has(origin))) {
        res.status(403).end();
        return;
      }
      res.status(204).end();
      return;
    }
    next();
  });
  app.use(express.json({ limit: '256kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      cloudAiAvailable: Boolean(getGeminiClient()),
      webResearchEnabled: Date.now() >= searchQuotaCooldownUntil,
    });
  });

  // Returns current access wall status & verifies any active Bearer token.
  app.get('/api/access/status', (req, res) => {
    const state = resolveActiveKeyHashes();
    const session = verifyAccessToken(readBearerToken(req));
    res.json({
      configured: state.configured,
      envLocked: state.envLocked,
      session: formatSessionResponse(session),
    });
  });

  // One-time preview setup route: only works while neither env vars nor claimed hashes exist.
  app.post('/api/access/setup', (req, res) => {
    const clientKey = getClientKey(req);
    const waitSec = getLockoutRemainingSec(clientKey);
    if (waitSec > 0) {
      res.setHeader('Retry-After', String(waitSec));
      res.status(429).json({
        error: `Too many attempts. Try again in ${waitSec}s.`,
        retryAfterSec: waitSec,
      });
      return;
    }

    const state = resolveActiveKeyHashes();
    if (state.configured || state.envLocked) {
      res.status(403).json({ error: 'Access keys are already configured and locked.' });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const developerKey = typeof body.developerKey === 'string' ? body.developerKey.trim() : '';
    const testerKey = typeof body.testerKey === 'string' ? body.testerKey.trim() : '';

    if (developerKey.length < 6 || developerKey.length > 128) {
      res.status(400).json({ error: 'Developer key must be between 6 and 128 characters.' });
      return;
    }
    if (testerKey.length < 6 || testerKey.length > 128) {
      res.status(400).json({ error: 'Tester key must be between 6 and 128 characters.' });
      return;
    }
    if (developerKey.toLowerCase() === testerKey.toLowerCase()) {
      res.status(400).json({ error: 'Developer key and Tester key must be different.' });
      return;
    }

    claimedDeveloperHash = hashAccessKey(developerKey);
    claimedTesterHash = hashAccessKey(testerKey);
    clearFailedAttempts(clientKey);

    const { token, session } = signAccessToken('developer');
    res.status(201).json({
      token,
      configured: true,
      envLocked: false,
      session: formatSessionResponse(session),
    });
  });

  // Verifies an entered access key on the server using scrypt + constant-time comparison.
  app.post('/api/access/unlock', (req, res) => {
    const clientKey = getClientKey(req);
    const waitSec = getLockoutRemainingSec(clientKey);
    if (waitSec > 0) {
      res.setHeader('Retry-After', String(waitSec));
      res.status(429).json({
        error: `Protection wall locked. Try again in ${waitSec}s.`,
        retryAfterSec: waitSec,
      });
      return;
    }

    const state = resolveActiveKeyHashes();
    if (!state.configured) {
      res.status(409).json({
        error: 'Access keys have not been configured yet.',
        code: 'NOT_CONFIGURED',
      });
      return;
    }

    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const key = typeof body.key === 'string' ? body.key.trim() : '';
    if (!key || key.length > 128) {
      const retryAfterSec = recordFailedAttempt(clientKey);
      if (retryAfterSec > 0) {
        res.setHeader('Retry-After', String(retryAfterSec));
        res.status(429).json({
          error: `Protection wall locked. Try again in ${retryAfterSec}s.`,
          retryAfterSec,
        });
        return;
      }
      res.status(401).json({ error: 'Invalid access key.' });
      return;
    }

    // Check both hashes unconditionally to avoid leaking which role matched via timing.
    const matchesDeveloper = verifyAgainstHash(key, state.devHash);
    const matchesTester = verifyAgainstHash(key, state.testerHash);

    if (!matchesDeveloper && !matchesTester) {
      const retryAfterSec = recordFailedAttempt(clientKey);
      if (retryAfterSec > 0) {
        res.setHeader('Retry-After', String(retryAfterSec));
        res.status(429).json({
          error: `Too many failed attempts. Locked for ${retryAfterSec}s.`,
          retryAfterSec,
        });
        return;
      }
      const remaining = Math.max(
        0,
        MAX_FAILED_ATTEMPTS - (ipAttempts.get(clientKey)?.failures ?? 0)
      );
      res.status(401).json({
        error:
          remaining > 0
            ? `Invalid access key. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining before lockout.`
            : 'Invalid access key.',
        attemptsRemaining: remaining,
      });
      return;
    }

    clearFailedAttempts(clientKey);
    const role: AccessRole = matchesDeveloper ? 'developer' : 'tester';
    const { token, session } = signAccessToken(role);
    res.json({
      token,
      session: formatSessionResponse(session),
    });
  });

  // Revokes the active Bearer session token immediately on the server.
  app.post('/api/access/logout', (req, res) => {
    const session = verifyAccessToken(readBearerToken(req));
    if (session) {
      revokedJtis.set(session.jti, session.exp);
    }
    res.json({ ok: true });
  });

  // Converts any uploaded MP3/WAV/M4A/FLAC/OGG audio into streaming-ready Ogg Vorbis (.ogg)
  // for Minecraft Bedrock custom music discs & noteblocks.
  app.post(
    '/api/audio/convert-ogg',
    express.raw({
      type: ['audio/*', 'application/octet-stream'],
      limit: '25mb',
    }),
    async (req, res) => {
      const inputBuf = req.body;
      if (!Buffer.isBuffer(inputBuf) || inputBuf.byteLength < 64) {
        res.status(400).json({ error: 'Please upload a valid audio file (MP3, WAV, M4A, or OGG).' });
        return;
      }

      const rawStart = Number(req.query.startSec);
      const rawEnd = Number(req.query.endSec);
      const rawChannels = Number(req.query.channels);
      const rawQuality = Number(req.query.quality);
      const rawVolume = Number(req.query.volume);

      const startSec = Number.isFinite(rawStart) ? Math.max(0, Math.min(3600, rawStart)) : 0;
      const maxClipLen = 600; // cap to 10 minutes per disc to keep mobile packs lean
      const endSec =
        Number.isFinite(rawEnd) && rawEnd > startSec + 0.5
          ? Math.min(startSec + maxClipLen, rawEnd)
          : startSec + maxClipLen;
      const channels = rawChannels === 2 ? 2 : 1; // Mono enables true 3D positional fade-off in Bedrock
      const quality = Number.isFinite(rawQuality)
        ? Math.max(1, Math.min(6, Math.round(rawQuality)))
        : 4;
      const volume = Number.isFinite(rawVolume)
        ? Math.max(0.2, Math.min(2.0, rawVolume))
        : 1.0;

      const tmpId = crypto.randomUUID();
      const inPath = path.join(os.tmpdir(), `bs-audio-in-${tmpId}.bin`);
      const outPath = path.join(os.tmpdir(), `bs-audio-out-${tmpId}.ogg`);

      try {
        await fs.writeFile(inPath, inputBuf);

        const args = [
          '-hide_banner',
          '-loglevel',
          'error',
          '-y',
          '-i',
          inPath,
          '-ss',
          startSec.toFixed(2),
          '-t',
          (endSec - startSec).toFixed(2),
          '-vn',
          '-map_metadata',
          '-1',
          '-ac',
          String(channels),
          '-ar',
          '44100',
          '-af',
          `volume=${volume.toFixed(2)}`,
          '-c:a',
          'libvorbis',
          '-q:a',
          String(quality),
          '-fs',
          '40M',
          outPath,
        ];

        await execFileAsync('ffmpeg', args, { timeout: 60_000, maxBuffer: 2 * 1024 * 1024 });

        const oggBuf = await fs.readFile(outPath);
        if (
          oggBuf.byteLength < 64 ||
          oggBuf[0] !== 0x4f || // O
          oggBuf[1] !== 0x67 || // g
          oggBuf[2] !== 0x67 || // g
          oggBuf[3] !== 0x53    // S
        ) {
          res.status(422).json({ error: 'Could not encode valid Ogg Vorbis audio from this file.' });
          return;
        }

        res.setHeader('Content-Type', 'audio/ogg');
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.send(oggBuf);
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        if (/ENOENT/i.test(msg)) {
          res.status(503).json({ error: 'Audio converter is unavailable on this server.' });
        } else {
          res.status(422).json({
            error: 'Could not decode that audio file. Try a standard MP3, WAV, M4A, or OGG file.',
          });
        }
      } finally {
        await Promise.allSettled([fs.unlink(inPath), fs.unlink(outPath)]);
      }
    }
  );

  app.post('/api/ai/chat', async (req, res) => {
    const body = req.body && typeof req.body === 'object' ? (req.body as Record<string, unknown>) : {};
    const message = typeof body.message === 'string' ? body.message.trim().slice(0, 1500) : '';
    if (!message) {
      res.status(400).json({ error: 'Please enter a message for the AI builder.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Cloud Architect is not configured yet. You can still run instant commands in Offline mode.',
        code: 'CLOUD_UNAVAILABLE',
      });
      return;
    }

    const scene = sanitizeSceneSummary(body.scene);
    const historyRaw = Array.isArray(body.history) ? body.history.slice(-10) : [];
    const historyLines = historyRaw
      .filter((h): h is Record<string, unknown> => Boolean(h && typeof h === 'object'))
      .map((h) => {
        const role = h.role === 'assistant' ? 'Architect' : 'User';
        const text = typeof h.text === 'string' ? h.text.trim().slice(0, 500) : '';
        return text ? `${role}: ${text}` : '';
      })
      .filter(Boolean);

    const promptSections = [
      summarizeSceneForPrompt(scene),
      historyLines.length > 0 ? `Recent chat:\n${historyLines.join('\n')}` : '',
      `User request: ${message}`,
    ].filter(Boolean);

    try {
      const wantsLiveWebScan = WEB_SCAN_INTENT.test(message);
      let interaction: Awaited<ReturnType<typeof ai.interactions.create>> | null = null;
      let webSearchStatus: 'used' | 'quota_limited' | 'skipped' = 'skipped';

      if (wantsLiveWebScan && Date.now() >= searchQuotaCooldownUntil) {
        const searchAi = getGeminiClient(0) ?? ai;
        try {
          interaction = await searchAi.interactions.create({
            model: 'gemini-helium',
            system_instruction: SYSTEM_INSTRUCTION,
            input: promptSections.join('\n\n'),
            tools: [{ type: 'google_search' as const }, ...GEMINI_BUILDER_TOOLS],
            generation_config: {
              thinking_level: 'low',
            },
            store: false,
          });
          webSearchStatus = 'used';
        } catch (searchErr: unknown) {
          const sStatus =
            searchErr && typeof searchErr === 'object' && 'status' in searchErr && typeof searchErr.status === 'number'
              ? searchErr.status
              : 0;
          if (sStatus === 429) {
            searchQuotaCooldownUntil = Date.now() + 10 * 60_000;
            webSearchStatus = 'quota_limited';
          } else {
            throw searchErr;
          }
        }
      } else if (wantsLiveWebScan) {
        webSearchStatus = 'quota_limited';
      }

      if (!interaction) {
        interaction = await ai.interactions.create({
          model: 'gemini-helium',
          system_instruction:
            SYSTEM_INSTRUCTION +
            (webSearchStatus === 'quota_limited'
              ? ' Note: Live web search is temporarily rate-limited on this key, so draw directly on your deep knowledge of real player-built Minecraft/MCPE bases (Hermitcraft, Reddit r/Minecraftbuilds, Planet Minecraft styles) and honestly mention that you used learned player-build design patterns.'
              : ''),
          input: promptSections.join('\n\n'),
          tools: GEMINI_BUILDER_TOOLS,
          generation_config: {
            thinking_level: 'low',
          },
          store: false,
        });
      }

      const actions: AiBuilderAction[] = [];
      for (const step of interaction.steps ?? []) {
        if (step.type === 'function_call' && typeof step.name === 'string') {
          const validated = validateAiAction(step.name, step.arguments);
          if (validated) actions.push(validated);
        }
      }

      const sources = extractGroundedSources(interaction.steps);

      const replyText =
        interaction.output_text?.trim() ||
        (actions.length > 0
          ? `Applied ${actions.length} player-style design ${actions.length === 1 ? 'change' : 'changes'} to your 3D base.`
          : 'Tell me what kind of Minecraft base, player style, or structure you want to build next.');

      res.json({
        reply: replyText,
        actions,
        sources,
        webSearchStatus,
        model: 'gemini-helium',
      });
    } catch (err: unknown) {
      const status =
        err && typeof err === 'object' && 'status' in err && typeof err.status === 'number'
          ? err.status
          : 500;
      const rawMsg = err instanceof Error ? err.message : 'Cloud AI request failed.';
      if (status === 429) {
        res.status(429).json({
          error: 'Cloud Architect hit a rate limit. Wait a moment or switch to Offline mode.',
          code: 'RATE_LIMIT',
        });
        return;
      }
      if (status === 401 || status === 403 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(rawMsg)) {
        res.status(403).json({
          error:
            'Cloud Architect needs a valid API key in Settings > Secrets. Offline commands still work instantly.',
          code: 'AUTH_ERROR',
        });
        return;
      }
      res.status(502).json({
        error: 'Cloud Architect could not reach the model right now. Try again or use Offline mode.',
        code: 'UPSTREAM_ERROR',
      });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });
    // Because HMR & WS are disabled in middlewareMode, prevent Vite's injected client
    // from dialing ws://...:24678 and logging "WebSocket closed without opened." errors.
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result?.code) {
          next();
          return;
        }
        const patched = result.code
          .replace('async connect(handlers) {', 'async connect() { return;')
          .replace('wsTransport.send(data);', 'return;');
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.send(patched);
      } catch {
        next();
      }
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Hexavora server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Hexavora server:', err);
  process.exit(1);
});
