import type { NeonSoundName } from './neonArsenal';

let cachedCtx: AudioContext | null = null;
const decodedCache = new Map<string, AudioBuffer>();

function getAudioContext(): AudioContext | null {
  try {
    if (typeof window === 'undefined') return null;
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    if (!cachedCtx) {
      cachedCtx = new Ctor();
    }
    if (cachedCtx.state === 'suspended') {
      void cachedCtx.resume();
    }
    return cachedCtx;
  } catch {
    return null;
  }
}

/**
 * Plays the real exported Ogg Vorbis `.ogg` sci-fi SFX directly from `/sounds/neon/<name>.ogg`
 * so the sound heard in Hexavora matches what plays inside Minecraft Bedrock!
 * Falls back silently if audio is blocked or offline.
 */
export async function playNeonSfx(name: NeonSoundName, volume = 0.72): Promise<void> {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    let buffer = decodedCache.get(name);
    if (!buffer) {
      const res = await fetch(`/sounds/neon/${name}.ogg`);
      if (!res.ok) return;
      const arr = await res.arrayBuffer();
      buffer = await ctx.decodeAudioData(arr.slice(0));
      decodedCache.set(name, buffer);
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.value = Math.max(0.05, Math.min(1, volume));
    src.connect(gain);
    gain.connect(ctx.destination);
    src.start(0);
  } catch {
    // Fallback synth chirp if browser blocks OGG decode
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = name === 'rail_sniper' ? 'sawtooth' : 'triangle';
      const now = ctx.currentTime;
      osc.frequency.setValueAtTime(name === 'rail_sniper' ? 420 : name === 'scope_toggle' ? 1400 : 980, now);
      osc.frequency.exponentialRampToValueAtTime(name === 'scope_toggle' ? 1900 : 140, now + 0.16);
      gain.gain.setValueAtTime(0.18 * volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.19);
    } catch {
      // Audio unavailable
    }
  }
}

/** Fetches all bundled `.ogg` SFX bytes from `/sounds/neon/` for inclusion inside the exported `.mcaddon`. */
export async function fetchAllNeonSoundBytes(
  names: readonly NeonSoundName[]
): Promise<Record<string, Uint8Array>> {
  const out: Record<string, Uint8Array> = {};
  await Promise.all(
    names.map(async (name) => {
      try {
        const res = await fetch(`/sounds/neon/${name}.ogg`);
        if (!res.ok) return;
        const buf = await res.arrayBuffer();
        if (buf.byteLength > 0) {
          out[name] = new Uint8Array(buf);
        }
      } catch {
        // Skip unavailable sound file
      }
    })
  );
  return out;
}
