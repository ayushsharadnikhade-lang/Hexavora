import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Disc3,
  Download,
  Music,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import type { GameCompatMode } from '../mc/compat';
import {
  buildCustomMusicMcAddon,
  DISC_LABEL_COLORS,
  synthesizeDemoWavBytes,
  type BuiltCustomMusicPack,
  type CustomMusicTrack,
} from '../mc/customMusic';
import { sanitizeSlug } from '../mc/mcfunction';
import {
  renderCustomDiscIconUrl,
  renderCustomNoteblockIconUrl,
  shapelessItemsToGrid,
} from '../mc/mcItemIcons';
import { MinecraftCraftingGrid } from './MinecraftCraftingGrid';
import { apiUrl } from '../config/api';

const NOTEBLOCK_RECIPE: { pattern: [string, string, string]; key: Record<string, string> } = {
  pattern: ['PPP', 'RNR', 'PPP'],
  key: {
    P: 'minecraft:planks',
    R: 'minecraft:redstone',
    N: 'minecraft:noteblock',
  },
};

const CUSTOM_DISC_GRID = shapelessItemsToGrid([
  'minecraft:iron_ingot',
  'minecraft:redstone',
  'minecraft:paper',
]);

interface CustomMusicPanelProps {
  gameCompat?: GameCompatMode;
  onGameCompatChange?: (mode: GameCompatMode) => void;
}

interface StudioTrackItem {
  id: string;
  title: string;
  artist: string;
  slug: string;
  labelHex: string;
  sourceBlob: Blob;
  previewUrl: string;
  sourceDurationSec: number;
  startSec: number;
  endSec: number;
  channels: 1 | 2;
  volume: number;
  oggBytes: Uint8Array | null;
  status: 'converting' | 'ready' | 'error';
  errorMessage?: string;
}

const MAX_TRACKS = 8;

function formatTime(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function stripExtension(filename: string): string {
  return filename.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1200);
}

async function probeAudioDuration(blob: Blob): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const el = new Audio();
    el.preload = 'metadata';
    let settled = false;
    const timer = window.setTimeout(() => done(10), 4000);
    const done = (val: number) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      el.removeAttribute('src');
      el.load();
      URL.revokeObjectURL(url);
      resolve(Number.isFinite(val) && val > 0 ? val : 10);
    };
    el.addEventListener('loadedmetadata', () => done(el.duration), { once: true });
    el.addEventListener('error', () => done(10), { once: true });
    el.src = url;
  });
}

async function convertBlobToOgg(
  blob: Blob,
  opts: { startSec: number; endSec: number; channels: 1 | 2; volume: number }
): Promise<Uint8Array> {
  const params = new URLSearchParams({
    startSec: opts.startSec.toFixed(2),
    endSec: opts.endSec.toFixed(2),
    channels: String(opts.channels),
    volume: opts.volume.toFixed(2),
    quality: '4',
  });
  const res = await fetch(apiUrl(`/api/audio/convert-ogg?${params.toString()}`), {
    method: 'POST',
    headers: { 'Content-Type': blob.type || 'application/octet-stream' },
    body: blob,
  });
  if (!res.ok) {
    let msg = 'Audio conversion failed.';
    try {
      const data = (await res.json()) as { error?: string };
      if (data.error) msg = data.error;
    } catch {
      // Keep default error message
    }
    throw new Error(msg);
  }
  const buf = await res.arrayBuffer();
  return new Uint8Array(buf);
}

export function CustomMusicPanel({ gameCompat = 'universal' }: CustomMusicPanelProps) {
  const [packName, setPackName] = useState('Custom Noteblock Discs');
  const [noteParticles, setNoteParticles] = useState(true);
  const [includeRecipes, setIncludeRecipes] = useState(true);
  const [tracks, setTracks] = useState<StudioTrackItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [playingId, setPlayingId] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [lastPack, setLastPack] = useState<BuiltCustomMusicPack | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const selectedTrack = useMemo(
    () => tracks.find((t) => t.id === selectedId) ?? tracks[0] ?? null,
    [tracks, selectedId]
  );

  const tracksRef = useRef<StudioTrackItem[]>(tracks);
  tracksRef.current = tracks;

  // Clean up object URLs & audio element on unmount
  useEffect(() => {
    const audioEl = audioRef.current;
    return () => {
      if (audioEl) {
        audioEl.pause();
        audioEl.removeAttribute('src');
        audioEl.load();
      }
      for (const t of tracksRef.current) {
        URL.revokeObjectURL(t.previewUrl);
      }
    };
  }, []);

  const stopAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
    }
    setPlayingId(null);
    setCurrentTime(0);
  };

  const togglePlay = (track: StudioTrackItem) => {
    if (playingId === track.id) {
      stopAudio();
      return;
    }
    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.addEventListener('timeupdate', () => {
        setCurrentTime(audioRef.current?.currentTime ?? 0);
      });
      audioRef.current.addEventListener('ended', () => {
        setPlayingId(null);
        setCurrentTime(0);
      });
    }
    const audio = audioRef.current;
    audio.pause();
    audio.src = track.previewUrl;
    audio.volume = Math.max(0.1, Math.min(1, track.volume));
    audio.currentTime = Math.max(0, Math.min(track.startSec, track.sourceDurationSec - 0.5));
    void audio.play().catch(() => {
      setPlayingId(null);
    });
    setPlayingId(track.id);
    setSelectedId(track.id);
  };

  // Enforce live preview trim stop point
  useEffect(() => {
    if (!playingId || !audioRef.current) return;
    const t = tracks.find((tr) => tr.id === playingId);
    if (!t) return;
    if (currentTime >= t.endSec) {
      stopAudio();
    }
  }, [currentTime, playingId, tracks]);

  const runConversion = async (track: StudioTrackItem) => {
    setTracks((prev) =>
      prev.map((item) =>
        item.id === track.id ? { ...item, status: 'converting', errorMessage: undefined } : item
      )
    );
    try {
      const oggBytes = await convertBlobToOgg(track.sourceBlob, {
        startSec: track.startSec,
        endSec: track.endSec,
        channels: track.channels,
        volume: track.volume,
      });
      setTracks((prev) =>
        prev.map((item) =>
          item.id === track.id
            ? { ...item, oggBytes, status: 'ready', errorMessage: undefined }
            : item
        )
      );
    } catch (err) {
      setTracks((prev) =>
        prev.map((item) =>
          item.id === track.id
            ? {
                ...item,
                status: 'error',
                errorMessage: err instanceof Error ? err.message : 'Conversion failed.',
              }
            : item
        )
      );
    }
  };

  const addAudioBlob = async (blob: Blob, rawTitle: string, artist = '') => {
    if (tracks.length >= MAX_TRACKS) {
      setExportError(`Maximum ${MAX_TRACKS} custom discs per .mcaddon pack.`);
      return;
    }
    setExportError(null);
    const id = `trk-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const color = DISC_LABEL_COLORS[tracks.length % DISC_LABEL_COLORS.length].hex;
    const duration = await probeAudioDuration(blob);
    const endSec = Math.min(duration, 600);
    const previewUrl = URL.createObjectURL(blob);
    const title = rawTitle.trim().slice(0, 40) || `Track ${tracks.length + 1}`;
    const newTrack: StudioTrackItem = {
      id,
      title,
      artist,
      slug: sanitizeSlug(title, `track_${tracks.length + 1}`).slice(0, 26),
      labelHex: color,
      sourceBlob: blob,
      previewUrl,
      sourceDurationSec: duration,
      startSec: 0,
      endSec,
      channels: 1,
      volume: 1.0,
      oggBytes: null,
      status: 'converting',
    };

    setTracks((prev) => [...prev, newTrack]);
    setSelectedId(id);
    setLastPack(null);
    void runConversion(newTrack);
  };

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList) return;
    const allowed = Array.from(fileList).slice(0, Math.max(0, MAX_TRACKS - tracks.length));
    for (const file of allowed) {
      if (file.size > 25 * 1024 * 1024) {
        setExportError(`"${file.name}" exceeds 25 MB. Trim it slightly before uploading.`);
        continue;
      }
      void addAudioBlob(file, stripExtension(file.name));
    }
  };

  const handleAddDemo = (preset: 'arcade' | 'lofi') => {
    const wavBytes = synthesizeDemoWavBytes(preset);
    const blob = new Blob([wavBytes.slice()], { type: 'audio/wav' });
    void addAudioBlob(
      blob,
      preset === 'arcade' ? 'Noteblock Arcade Loop' : 'Twilight Lofi Chords',
      'Hexavora Synth'
    );
  };

  const handleRemove = (id: string) => {
    if (playingId === id) stopAudio();
    const target = tracks.find((t) => t.id === id);
    if (target) URL.revokeObjectURL(target.previewUrl);
    const remaining = tracks.filter((t) => t.id !== id);
    setTracks(remaining);
    if (selectedId === id) {
      setSelectedId(remaining[0]?.id ?? null);
    }
    setLastPack(null);
  };

  const updateTrackField = (
    id: string,
    patch: Partial<Pick<StudioTrackItem, 'title' | 'artist' | 'labelHex' | 'startSec' | 'endSec' | 'channels' | 'volume'>>
  ) => {
    setTracks((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const next = { ...item, ...patch };
        if (patch.title !== undefined) {
          next.slug = sanitizeSlug(patch.title, item.slug).slice(0, 26);
        }
        return next;
      })
    );
    if (playingId === id && patch.volume !== undefined && audioRef.current) {
      audioRef.current.volume = Math.max(0.1, Math.min(1, patch.volume));
    }
    setLastPack(null);
  };

  const readyTracks = tracks.filter((t) => t.status === 'ready' && t.oggBytes);
  const convertingCount = tracks.filter((t) => t.status === 'converting').length;

  const handleExport = async () => {
    if (readyTracks.length === 0) return;
    setExporting(true);
    setExportError(null);
    try {
      const payload: CustomMusicTrack[] = readyTracks.map((t) => ({
        id: t.id,
        title: t.title,
        artist: t.artist,
        slug: t.slug,
        labelHex: t.labelHex,
        oggBytes: t.oggBytes!,
        durationSec: Math.max(0.5, t.endSec - t.startSec),
        channels: t.channels,
        volume: t.volume,
      }));
      const pack = await buildCustomMusicMcAddon({
        packName,
        tracks: payload,
        noteParticles,
        includeRecipes,
        compat: gameCompat,
      });
      triggerDownload(pack.blob, pack.filename);
      setLastPack(pack);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Failed to export Custom Discs add-on.');
    } finally {
      setExporting(false);
    }
  };

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1500);
    } catch {
      // Clipboard blocked in restricted iframe
    }
  };

  const isSelectedPlaying = selectedTrack && playingId === selectedTrack.id;
  const trimPctStart =
    selectedTrack && selectedTrack.sourceDurationSec > 0
      ? (selectedTrack.startSec / selectedTrack.sourceDurationSec) * 100
      : 0;
  const trimPctEnd =
    selectedTrack && selectedTrack.sourceDurationSec > 0
      ? (selectedTrack.endSec / selectedTrack.sourceDurationSec) * 100
      : 100;

  return (
    <div className="flex-1 flex flex-col-reverse lg:flex-row min-h-0 bg-[#0B0F13]">
      {/* Left Inspector: Track Upload, Playlist & Export */}
      <aside
        aria-label="Custom discs controls"
        className="w-full lg:w-[356px] shrink-0 bg-[#12181E] lg:border-r border-t lg:border-t-0 border-[#232E38] lg:overflow-y-auto pb-20 lg:pb-0"
      >
        <div className="divide-y divide-[#1F2933]">
          <section className="p-4 sm:p-5 space-y-3">
            <div>
              <h2 className="font-display text-base font-semibold text-[#F1F5F8] flex items-center gap-2">
                <Disc3 className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
                <span>Custom Noteblock Discs</span>
              </h2>
              <p className="text-[11.5px] text-[#8C9FB0] mt-1 leading-relaxed">
                Convert any MP3, WAV, M4A, or OGG into brand-new playable discs that work in both
                vanilla Jukeboxes and Custom Noteblocks. Zero vanilla discs are replaced.
              </p>
            </div>

            <div className="space-y-1">
              <label htmlFor="cm-pack-name" className="text-xs font-medium text-[#CBD5E1]">
                Pack name
              </label>
              <input
                id="cm-pack-name"
                type="text"
                value={packName}
                maxLength={40}
                onChange={(e) => {
                  setPackName(e.target.value);
                  setLastPack(null);
                }}
                className="w-full px-3 py-1.5 text-sm text-[#F1F5F8] bg-[#0B0F13] border border-[#283440] rounded-lg focus:outline-none focus:border-[#F59E0B]"
              />
            </div>

            <button
              type="button"
              onClick={handleExport}
              disabled={exporting || readyTracks.length === 0 || convertingCount > 0}
              className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 text-sm font-semibold text-[#1B1002] bg-[#F59E0B] rounded-lg hover:bg-[#FBBF24] disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>
                {exporting
                  ? 'Packaging .mcaddon...'
                  : convertingCount > 0
                    ? `Converting ${convertingCount} track${convertingCount === 1 ? '' : 's'}...`
                    : `Export ${readyTracks.length > 0 ? `${readyTracks.length} ` : ''}Custom Disc${readyTracks.length === 1 ? '' : 's'} (.mcaddon)`}
              </span>
            </button>

            {exportError && (
              <p className="text-xs text-[#FCA5A5] leading-snug" role="alert">
                {exportError}
              </p>
            )}

            {lastPack && (
              <div className="space-y-2 bg-[#0C1116] border border-[#2A3744] rounded-lg p-3">
                <p className="text-xs text-[#FCD34D] leading-snug">
                  Exported <strong>{lastPack.filename}</strong> ({lastPack.trackCount} custom disc
                  {lastPack.trackCount === 1 ? '' : 's'} + Custom Noteblock, vanilla discs untouched).
                </p>
                {[
                  { key: 'all', label: 'Get Noteblock + all discs', cmd: lastPack.giveAllCommand },
                  { key: 'stop', label: 'Stop custom audio', cmd: lastPack.stopCommand },
                ].map((row) => (
                  <div key={row.key} className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-[10px] text-[#7E92A4]">{row.label}</div>
                      <code className="text-[11px] font-mono text-[#E2E8F0] truncate block">
                        {row.cmd}
                      </code>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleCopy(row.key, row.cmd)}
                      className="p-1.5 rounded hover:bg-[#1A242E] text-[#94A3B8] hover:text-[#F1F5F8] cursor-pointer shrink-0"
                      aria-label={`Copy ${row.label}`}
                    >
                      {copiedKey === row.key ? (
                        <Check className="w-3.5 h-3.5 text-[#4ADE80]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Upload Zone + Quick Demo Tracks */}
          <section className="p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                Add Audio Tracks
              </h3>
              <span className="text-[11px] font-mono text-[#64748B]">
                {tracks.length}/{MAX_TRACKS}
              </span>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                handleFiles(e.dataTransfer.files);
              }}
              className={`border border-dashed rounded-lg p-4 text-center transition-colors ${
                isDragging
                  ? 'border-[#F59E0B] bg-[#F59E0B]/10'
                  : 'border-[#2D3B47] bg-[#0B0F13] hover:border-[#475969]'
              }`}
            >
              <Upload className="w-5 h-5 text-[#F59E0B] mx-auto mb-1.5" aria-hidden="true" />
              <p className="text-xs text-[#CBD5E1]">Drop MP3, WAV, M4A, or OGG files here</p>
              <p className="text-[10.5px] text-[#7E92A4] mt-0.5">
                Auto-converted to streaming Ogg Vorbis · Max 25 MB
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*,.mp3,.wav,.m4a,.aac,.flac,.ogg"
                multiple
                className="hidden"
                onChange={(e) => {
                  handleFiles(e.target.files);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={tracks.length >= MAX_TRACKS}
                className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#F1F5F8] bg-[#1A242E] border border-[#2D3B47] rounded-md hover:border-[#F59E0B]/70 disabled:opacity-50 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                Choose MP3 File
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => handleAddDemo('arcade')}
                disabled={tracks.length >= MAX_TRACKS}
                className="px-2.5 py-1.5 text-[11px] font-medium text-[#CBD5E1] bg-[#0F151A] border border-[#232E38] rounded-md hover:border-[#F59E0B]/50 disabled:opacity-50 cursor-pointer"
              >
                + Demo Arcade
              </button>
              <button
                type="button"
                onClick={() => handleAddDemo('lofi')}
                disabled={tracks.length >= MAX_TRACKS}
                className="px-2.5 py-1.5 text-[11px] font-medium text-[#CBD5E1] bg-[#0F151A] border border-[#232E38] rounded-md hover:border-[#F59E0B]/50 disabled:opacity-50 cursor-pointer"
              >
                + Demo Lofi
              </button>
            </div>
          </section>

          {/* Playlist */}
          {tracks.length > 0 && (
            <section className="p-4 sm:p-5 space-y-2">
              <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                Custom Disc Playlist
              </h3>
              <ul className="space-y-1.5">
                {tracks.map((t) => {
                  const active = selectedTrack?.id === t.id;
                  const playing = playingId === t.id;
                  return (
                    <li
                      key={t.id}
                      onClick={() => setSelectedId(t.id)}
                      className={`flex items-center gap-2.5 p-2 rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#1A2128] border-[#F59E0B]/70'
                          : 'bg-[#0F151A] border-[#222C36] hover:border-[#344352]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          togglePlay(t);
                        }}
                        aria-label={playing ? `Pause ${t.title}` : `Play ${t.title}`}
                        className="w-7 h-7 rounded-full shrink-0 flex items-center justify-center border border-[#2D3B47] hover:scale-105 transition-transform cursor-pointer"
                        style={{ backgroundColor: `${t.labelHex}22`, color: t.labelHex }}
                      >
                        {playing ? (
                          <Pause className="w-3.5 h-3.5" />
                        ) : (
                          <Play className="w-3.5 h-3.5 ml-0.5" />
                        )}
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold text-[#F1F5F8] truncate">
                          {t.title}
                        </div>
                        <div className="text-[10.5px] font-mono text-[#7E92A4] truncate">
                          {t.status === 'converting'
                            ? 'Converting to OGG...'
                            : t.status === 'error'
                              ? 'Conversion error'
                              : `${formatTime(t.endSec - t.startSec)} · OGG ${t.oggBytes ? formatBytes(t.oggBytes.byteLength) : ''}`}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemove(t.id);
                        }}
                        aria-label={`Remove ${t.title}`}
                        className="p-1.5 rounded text-[#7E92A4] hover:text-[#FCA5A5] hover:bg-[#2A171B] cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {/* Addon Options */}
          <section className="p-4 sm:p-5 space-y-2.5">
            <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
              Noteblock Behavior
            </h3>
            <label className="flex items-center justify-between gap-2 text-xs text-[#CBD5E1] cursor-pointer select-none">
              <span>Spawn note particles while playing</span>
              <input
                type="checkbox"
                checked={noteParticles}
                onChange={(e) => setNoteParticles(e.target.checked)}
                className="w-4 h-4 accent-[#F59E0B] cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between gap-2 text-xs text-[#CBD5E1] cursor-pointer select-none">
              <span>Survival crafting recipes</span>
              <input
                type="checkbox"
                checked={includeRecipes}
                onChange={(e) => setIncludeRecipes(e.target.checked)}
                className="w-4 h-4 accent-[#F59E0B] cursor-pointer"
              />
            </label>
            <p className="text-[11px] text-[#7E92A4] leading-relaxed pt-1">
              In Minecraft: hold any Custom Disc and tap a <strong className="text-[#CBD5E1]">vanilla Jukebox</strong> or Custom Noteblock to play it. Tap again (or Sneak + tap) to stop. If silent after first import, restart Minecraft once.
            </p>
          </section>
        </div>
      </aside>

      {/* Main Interactive Vinyl Disc & Noteblock Stage */}
      <main className="flex-1 flex flex-col min-w-0 min-h-[380px] lg:overflow-y-auto">
        <div className="shrink-0 px-5 py-3 bg-[#0E1318] border-b border-[#232E38] flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <h1 className="font-display text-sm sm:text-base font-semibold text-[#F1F5F8] truncate">
              {selectedTrack ? selectedTrack.title : 'Custom Noteblock Audio Studio'}
            </h1>
            <p className="text-[11px] font-mono text-[#8C9FB0] truncate">
              {selectedTrack
                ? `bs_music:disc_${selectedTrack.slug} · ${selectedTrack.channels === 1 ? 'Mono 3D positional' : 'Stereo music'} · Non-replacing`
                : 'Bedrock 1.21+ · Works in vanilla Jukeboxes & Custom Noteblocks · Vanilla discs untouched'}
            </p>
          </div>
          <span className="text-[11px] text-[#94A3B8] hidden sm:inline">
            Zero vanilla discs replaced
          </span>
        </div>

        <div className="flex-1 flex flex-col items-center justify-center p-6 sm:p-10 bg-[radial-gradient(circle_at_center,#171D24_0%,#0B0F13_72%)]">
          {!selectedTrack ? (
            <div className="w-full max-w-3xl space-y-6">
              <div className="max-w-md mx-auto text-center space-y-4">
                <div className="w-24 h-24 mx-auto rounded-full bg-[#141A21] border border-[#283440] flex items-center justify-center shadow-[0_0_60px_rgba(245,158,11,0.12)]">
                  <Music className="w-9 h-9 text-[#F59E0B]" aria-hidden="true" />
                </div>
                <h2 className="font-display text-xl font-semibold text-[#F1F5F8]">
                  Drop Any MP3 Into a Custom Noteblock
                </h2>
                <p className="text-sm text-[#8C9FB0] leading-relaxed">
                  Every song becomes its own brand-new disc item that plays inside both vanilla
                  Jukeboxes and Custom Noteblocks in Minecraft Bedrock—leaving <em>cat</em>,{' '}
                  <em>pigstep</em>, and every other vanilla disc 100% intact.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#1B1002] bg-[#F59E0B] rounded-lg hover:bg-[#FBBF24] cursor-pointer"
                  >
                    <Upload className="w-4 h-4" aria-hidden="true" />
                    Upload MP3
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddDemo('arcade')}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#CBD5E1] bg-[#161E26] border border-[#2B3844] rounded-lg hover:border-[#F59E0B]/60 cursor-pointer"
                  >
                    Try Demo Loop
                  </button>
                </div>
              </div>
              <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
                <MinecraftCraftingGrid
                  title="Custom Noteblock"
                  pattern={NOTEBLOCK_RECIPE.pattern}
                  keyMap={NOTEBLOCK_RECIPE.key}
                  resultName="Custom Noteblock"
                  resultId="bs_music:custom_noteblock"
                  resultIconUrl={renderCustomNoteblockIconUrl('#F59E0B')}
                  accentHex="#F59E0B"
                  enabled={includeRecipes}
                  compact
                />
                <MinecraftCraftingGrid
                  title="Custom Music Disc"
                  pattern={CUSTOM_DISC_GRID.pattern}
                  keyMap={CUSTOM_DISC_GRID.key}
                  resultName="Custom Music Disc"
                  resultId="bs_music:disc_track"
                  resultIconUrl={renderCustomDiscIconUrl('#F59E0B')}
                  accentHex="#F59E0B"
                  enabled={includeRecipes}
                  shapeless
                  compact
                />
              </div>
            </div>
          ) : (
            <div className="w-full max-w-3xl space-y-6">
              {/* Spinning Vinyl Turntable Visual */}
              <div className="flex flex-col sm:flex-row items-center gap-6 bg-[#10161C]/90 border border-[#232E38] rounded-2xl p-6">
                <button
                  type="button"
                  onClick={() => togglePlay(selectedTrack)}
                  aria-label={isSelectedPlaying ? 'Pause preview' : 'Play preview'}
                  className="relative w-36 h-36 sm:w-44 sm:h-44 shrink-0 rounded-full cursor-pointer group focus:outline-none"
                >
                  <div
                    className={`w-full h-full rounded-full border-4 border-[#070A0D] shadow-2xl flex items-center justify-center transition-shadow ${
                      isSelectedPlaying
                        ? 'animate-[spin_6s_linear_infinite]'
                        : ''
                    }`}
                    style={{
                      background:
                        'repeating-radial-gradient(circle at center, #14171c 0px, #14171c 3px, #20252d 4px, #14171c 6px)',
                      boxShadow: isSelectedPlaying
                        ? `0 0 42px ${selectedTrack.labelHex}44`
                        : '0 14px 40px rgba(0,0,0,0.55)',
                    }}
                  >
                    <div
                      className="w-14 h-14 sm:w-16 sm:h-16 rounded-full flex items-center justify-center border-2 border-[#0B0F13]"
                      style={{ backgroundColor: selectedTrack.labelHex }}
                    >
                      <div className="w-3.5 h-3.5 rounded-full bg-[#0B0F13]" />
                    </div>
                  </div>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="w-10 h-10 rounded-full bg-black/55 backdrop-blur-sm flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity">
                      {isSelectedPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                    </span>
                  </div>
                </button>

                <div className="flex-1 min-w-0 w-full space-y-3 text-center sm:text-left">
                  <div className="flex items-center justify-center sm:justify-start gap-2">
                    <button
                      type="button"
                      onClick={() => togglePlay(selectedTrack)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#1B1002] bg-[#F59E0B] rounded-lg hover:bg-[#FBBF24] cursor-pointer"
                    >
                      {isSelectedPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      {isSelectedPlaying ? 'Pause' : 'Play Preview'}
                    </button>
                    <span className="text-[11px] font-mono text-[#94A3B8]">
                      {selectedTrack.status === 'ready'
                        ? `OGG Ready · ${selectedTrack.oggBytes ? formatBytes(selectedTrack.oggBytes.byteLength) : ''}`
                        : selectedTrack.status === 'converting'
                          ? 'Encoding Vorbis...'
                          : 'Needs re-encode'}
                    </span>
                  </div>

                  {selectedTrack.errorMessage && (
                    <p className="text-xs text-[#FCA5A5]">{selectedTrack.errorMessage}</p>
                  )}

                  {/* Scrubber bar showing trim range */}
                  <div className="space-y-1">
                    <div className="relative h-2 bg-[#0B0F13] rounded-full overflow-hidden border border-[#232E38]">
                      <div
                        className="absolute top-0 bottom-0 opacity-45"
                        style={{
                          left: `${trimPctStart}%`,
                          width: `${Math.max(1, trimPctEnd - trimPctStart)}%`,
                          backgroundColor: selectedTrack.labelHex,
                        }}
                      />
                      {isSelectedPlaying && selectedTrack.sourceDurationSec > 0 && (
                        <div
                          className="absolute top-0 bottom-0 w-0.5 bg-white"
                          style={{
                            left: `${Math.min(100, (currentTime / selectedTrack.sourceDurationSec) * 100)}%`,
                          }}
                        />
                      )}
                    </div>
                    <div className="flex justify-between text-[10.5px] font-mono text-[#7E92A4] tabular-nums">
                      <span>Clip: {formatTime(selectedTrack.startSec)} – {formatTime(selectedTrack.endSec)}</span>
                      <span>{formatTime(selectedTrack.endSec - selectedTrack.startSec)} length</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Disc Metadata, Color, Trim & Audio Settings */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#10161C]/90 border border-[#232E38] rounded-2xl p-5">
                <div className="space-y-1">
                  <label htmlFor="cm-title" className="text-xs font-medium text-[#CBD5E1]">
                    Disc title
                  </label>
                  <input
                    id="cm-title"
                    type="text"
                    maxLength={40}
                    value={selectedTrack.title}
                    onChange={(e) => updateTrackField(selectedTrack.id, { title: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs text-[#F1F5F8] bg-[#0B0F13] border border-[#283440] rounded-lg focus:outline-none focus:border-[#F59E0B]"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="cm-artist" className="text-xs font-medium text-[#CBD5E1]">
                    Artist / subtitle (optional)
                  </label>
                  <input
                    id="cm-artist"
                    type="text"
                    maxLength={32}
                    value={selectedTrack.artist}
                    onChange={(e) => updateTrackField(selectedTrack.id, { artist: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs text-[#F1F5F8] bg-[#0B0F13] border border-[#283440] rounded-lg focus:outline-none focus:border-[#F59E0B]"
                  />
                </div>

                {/* Label Color Picker */}
                <div className="sm:col-span-2 space-y-1.5">
                  <span className="text-xs font-medium text-[#CBD5E1]">Disc label color</span>
                  <div className="flex flex-wrap gap-2">
                    {DISC_LABEL_COLORS.map((c) => {
                      const active = selectedTrack.labelHex.toLowerCase() === c.hex.toLowerCase();
                      return (
                        <button
                          key={c.hex}
                          type="button"
                          title={c.name}
                          onClick={() => updateTrackField(selectedTrack.id, { labelHex: c.hex })}
                          className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer ${
                            active ? 'border-white scale-110' : 'border-transparent hover:scale-105'
                          }`}
                          style={{ backgroundColor: c.hex }}
                          aria-label={c.name}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Trim Controls */}
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <label htmlFor="cm-start" className="text-[#CBD5E1]">Trim start</label>
                    <span className="font-mono text-[#8C9FB0] tabular-nums">{formatTime(selectedTrack.startSec)}</span>
                  </div>
                  <input
                    id="cm-start"
                    type="range"
                    min={0}
                    max={Math.max(0, Math.floor(selectedTrack.endSec - 1))}
                    step={0.5}
                    value={selectedTrack.startSec}
                    onChange={(e) =>
                      updateTrackField(selectedTrack.id, { startSec: Number(e.target.value) })
                    }
                    className="w-full accent-[#F59E0B] cursor-pointer"
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <label htmlFor="cm-end" className="text-[#CBD5E1]">Trim end</label>
                    <span className="font-mono text-[#8C9FB0] tabular-nums">{formatTime(selectedTrack.endSec)}</span>
                  </div>
                  <input
                    id="cm-end"
                    type="range"
                    min={Math.min(selectedTrack.sourceDurationSec, selectedTrack.startSec + 1)}
                    max={Math.max(1, Math.min(600, selectedTrack.sourceDurationSec))}
                    step={0.5}
                    value={selectedTrack.endSec}
                    onChange={(e) =>
                      updateTrackField(selectedTrack.id, { endSec: Number(e.target.value) })
                    }
                    className="w-full accent-[#F59E0B] cursor-pointer"
                  />
                </div>

                {/* Channels & Volume */}
                <div className="space-y-1.5">
                  <span className="text-xs font-medium text-[#CBD5E1]">Spatial audio mode</span>
                  <div className="grid grid-cols-2 gap-1 bg-[#0B0F13] p-1 rounded-lg border border-[#232E38]">
                    <button
                      type="button"
                      onClick={() => updateTrackField(selectedTrack.id, { channels: 1 })}
                      className={`py-1 text-[11px] font-semibold rounded cursor-pointer ${
                        selectedTrack.channels === 1
                          ? 'bg-[#F59E0B] text-[#1B1002]'
                          : 'text-[#8C9FB0] hover:text-[#F1F5F8]'
                      }`}
                    >
                      Mono (3D)
                    </button>
                    <button
                      type="button"
                      onClick={() => updateTrackField(selectedTrack.id, { channels: 2 })}
                      className={`py-1 text-[11px] font-semibold rounded cursor-pointer ${
                        selectedTrack.channels === 2
                          ? 'bg-[#F59E0B] text-[#1B1002]'
                          : 'text-[#8C9FB0] hover:text-[#F1F5F8]'
                      }`}
                    >
                      Stereo
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <label htmlFor="cm-vol" className="text-[#CBD5E1] inline-flex items-center gap-1">
                      <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Volume boost
                    </label>
                    <span className="font-mono text-[#8C9FB0] tabular-nums">
                      {Math.round(selectedTrack.volume * 100)}%
                    </span>
                  </div>
                  <input
                    id="cm-vol"
                    type="range"
                    min={0.2}
                    max={2.0}
                    step={0.1}
                    value={selectedTrack.volume}
                    onChange={(e) =>
                      updateTrackField(selectedTrack.id, { volume: Number(e.target.value) })
                    }
                    className="w-full accent-[#F59E0B] cursor-pointer"
                  />
                </div>

                <div className="sm:col-span-2 flex items-center justify-between pt-1 border-t border-[#1F2933]">
                  <span className="text-[11px] text-[#7E92A4]">
                    Re-encode after changing trim, volume, or mono/stereo.
                  </span>
                  <button
                    type="button"
                    onClick={() => void runConversion(selectedTrack)}
                    disabled={selectedTrack.status === 'converting'}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#FCD34D] bg-[#F59E0B]/15 border border-[#F59E0B]/40 rounded-md hover:bg-[#F59E0B]/25 disabled:opacity-50 cursor-pointer"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${selectedTrack.status === 'converting' ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                    Re-encode OGG
                  </button>
                </div>
              </div>

              {/* Survival Crafting Recipes */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <MinecraftCraftingGrid
                  title="Custom Noteblock"
                  pattern={NOTEBLOCK_RECIPE.pattern}
                  keyMap={NOTEBLOCK_RECIPE.key}
                  resultName="Custom Noteblock"
                  resultId="bs_music:custom_noteblock"
                  resultIconUrl={renderCustomNoteblockIconUrl('#F59E0B')}
                  accentHex="#F59E0B"
                  enabled={includeRecipes}
                  compact
                />
                <MinecraftCraftingGrid
                  title="Custom Music Disc"
                  pattern={CUSTOM_DISC_GRID.pattern}
                  keyMap={CUSTOM_DISC_GRID.key}
                  resultName={selectedTrack.title}
                  resultId={`bs_music:disc_${selectedTrack.slug}`}
                  resultIconUrl={renderCustomDiscIconUrl(selectedTrack.labelHex)}
                  accentHex={selectedTrack.labelHex}
                  enabled={includeRecipes}
                  shapeless
                  compact
                />
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
