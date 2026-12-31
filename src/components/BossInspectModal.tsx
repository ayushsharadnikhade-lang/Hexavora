import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import {
  BOSS_INSPECT_TARGETS,
  type BossInspectTargetId,
} from '../mc/bedrockPreviewParser';
import { BossModelViewport3D } from './BossModelViewport3D';

interface BossInspectModalProps {
  initialTarget: BossInspectTargetId;
  lang: 'en' | 'hi';
  onClose: () => void;
  onOpenFullPanel?: (bossId: 'kaliya_naag' | 'raktabija' | 'mahadev') => void;
}

const SPEEDS = [0.5, 1, 1.5, 2] as const;

export const BossInspectModal: React.FC<BossInspectModalProps> = ({
  initialTarget,
  lang,
  onClose,
  onOpenFullPanel,
}) => {
  const [targetId, setTargetId] = useState<BossInspectTargetId>(initialTarget);
  const meta =
    BOSS_INSPECT_TARGETS.find((t) => t.id === targetId) ?? BOSS_INSPECT_TARGETS[0];

  const [animShortId, setAnimShortId] = useState<string>(meta.defaultAnim);
  const [playing, setPlaying] = useState<boolean>(true);
  const [speed, setSpeed] = useState<number>(1);
  const [resetSignal, setResetSignal] = useState<number>(0);
  const [dockOpen, setDockOpen] = useState<boolean>(true);
  const [timeState, setTimeState] = useState({ current: 0, duration: 2.5 });
  const [scrubTime, setScrubTime] = useState<number | null>(null);

  useEffect(() => {
    const nextMeta =
      BOSS_INSPECT_TARGETS.find((t) => t.id === targetId) ?? BOSS_INSPECT_TARGETS[0];
    setAnimShortId(nextMeta.defaultAnim);
    setPlaying(true);
    setScrubTime(null);
    setTimeState({ current: 0, duration: 2.5 });
  }, [targetId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === ' ') {
        e.preventDefault();
        setPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const activeAnimMeta =
    meta.animations.find((a) => a.shortId === animShortId) ?? meta.animations[0];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-2 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={`${meta.nameEn} 3D Model & Animation Inspector`}
    >
      <div className="flex h-full max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-slate-700/80 bg-[#0b101b] shadow-2xl">
        {/* Top Minimal Bar — solid dark panel (no backdrop-blur over WebGL) */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#0f1624] px-3 py-2.5 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-700/70"
              style={{ backgroundColor: `${meta.accentHex}22`, color: meta.accentHex }}
            >
              <Sparkles className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="truncate text-sm font-bold text-white sm:text-base">
                  {lang === 'hi' ? `${meta.nameHi} (${meta.nameEn})` : meta.nameEn}
                </h3>
                <span className="hidden rounded-md border border-slate-700 bg-slate-800/80 px-2 py-0.5 text-[10px] font-medium text-slate-300 sm:inline">
                  {meta.dungeonLabel}
                </span>
              </div>
              <p className="truncate text-[11px] text-slate-400">
                {lang === 'hi' ? meta.roleHi : meta.roleEn}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onOpenFullPanel &&
              (targetId === 'kaliya_naag' || targetId === 'raktabija' || targetId === 'mahadev') && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenFullPanel(targetId);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-500 hover:bg-slate-700"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">
                  {lang === 'hi' ? 'पूरा विवरण' : 'Full Details'}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-800 text-slate-300 transition hover:border-slate-500 hover:text-white"
              aria-label="Close 3D Inspector"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Entity / Weapon Switcher Row */}
        <div className="flex items-center gap-1.5 overflow-x-auto border-b border-slate-800/90 bg-[#0d1320] px-3 py-2 sm:px-5">
          {BOSS_INSPECT_TARGETS.map((item) => {
            const active = item.id === targetId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTargetId(item.id)}
                className={`shrink-0 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'text-white'
                    : 'border-slate-700/70 bg-slate-900 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                }`}
                style={
                  active
                    ? {
                        borderColor: item.accentHex,
                        backgroundColor: `${item.accentHex}24`,
                      }
                    : undefined
                }
              >
                {lang === 'hi' ? item.nameHi : item.nameEn}
              </button>
            );
          })}
          <span className="ml-auto hidden text-[11px] text-slate-500 md:inline">
            {lang === 'hi' ? 'खींचें: घुमाएँ · स्क्रॉल: ज़ूम' : 'Drag: Orbit · Scroll: Zoom'}
          </span>
        </div>

        {/* Unobstructed 3D WebGL Viewport */}
        <div className="relative min-h-[260px] flex-1 bg-[#090d16] p-1.5 sm:p-2">
          <BossModelViewport3D
            targetId={targetId}
            animShortId={animShortId}
            playing={playing}
            speed={speed}
            resetSignal={resetSignal}
            scrubTime={scrubTime}
            onTimeUpdate={(current, duration) => {
              if (scrubTime === null) setTimeState({ current, duration });
            }}
          />
          <button
            type="button"
            onClick={() => setDockOpen((v) => !v)}
            className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-[#0f1624] px-2.5 py-1 text-[11px] font-medium text-slate-200 shadow-lg hover:border-slate-500"
          >
            {dockOpen ? (
              <>
                <ChevronDown className="h-3.5 w-3.5" />
                {lang === 'hi' ? 'नियंत्रण छुपाएँ' : 'Hide Controls'}
              </>
            ) : (
              <>
                <ChevronUp className="h-3.5 w-3.5" />
                {lang === 'hi' ? 'एनीमेशन नियंत्रण' : 'Animations'}
              </>
            )}
          </button>
        </div>

        {/* Collapsible Bottom Animation Control Dock */}
        {dockOpen && (
          <div className="space-y-2.5 border-t border-slate-800 bg-[#0f1624] px-3 py-3 sm:px-5">
            {/* Playback Controls + Timeline Scrubber */}
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => {
                  setScrubTime(null);
                  setPlaying((p) => !p);
                }}
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-600 bg-slate-800 text-white hover:bg-slate-700"
                aria-label={playing ? 'Pause animation' : 'Play animation'}
              >
                {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => setResetSignal((s) => s + 1)}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 text-xs font-medium text-slate-300 hover:border-slate-500 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{lang === 'hi' ? 'कैमरा' : 'Reset'}</span>
              </button>

              <div className="flex min-w-[140px] flex-1 items-center gap-2">
                <input
                  type="range"
                  min={0}
                  max={Math.max(0.1, timeState.duration)}
                  step={0.02}
                  value={Math.min(timeState.duration, scrubTime ?? timeState.current)}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setPlaying(false);
                    setScrubTime(val);
                    setTimeState((prev) => ({ ...prev, current: val }));
                  }}
                  onMouseUp={() => setScrubTime(null)}
                  onTouchEnd={() => setScrubTime(null)}
                  className="h-1.5 flex-1 cursor-pointer accent-sky-400"
                  aria-label="Animation timeline scrubber"
                />
                <span className="w-16 shrink-0 text-right font-mono text-[11px] text-slate-400">
                  {(scrubTime ?? timeState.current).toFixed(1)}s / {timeState.duration.toFixed(1)}s
                </span>
              </div>

              <div className="flex items-center gap-1">
                {SPEEDS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSpeed(s)}
                    className={`rounded-md border px-2 py-1 text-[11px] font-semibold transition ${
                      speed === s
                        ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                        : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-white'
                    }`}
                  >
                    {s}×
                  </button>
                ))}
              </div>
            </div>

            {/* Real In-Game Animation Selector Chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {meta.animations.map((anim) => {
                const active = anim.shortId === animShortId;
                return (
                  <button
                    key={anim.shortId}
                    type="button"
                    onClick={() => {
                      setAnimShortId(anim.shortId);
                      setScrubTime(null);
                      setPlaying(true);
                    }}
                    className={`shrink-0 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                      active
                        ? 'text-white'
                        : 'border-slate-700/80 bg-slate-900/90 text-slate-300 hover:border-slate-500 hover:text-white'
                    }`}
                    style={
                      active
                        ? {
                            borderColor: anim.fxColor,
                            backgroundColor: `${anim.fxColor}28`,
                          }
                        : undefined
                    }
                  >
                    {lang === 'hi' ? anim.labelHi : anim.labelEn}
                  </button>
                );
              })}
            </div>

            {/* One-line In-Game Cue Description */}
            <p className="truncate text-xs text-slate-300">
              <span className="font-semibold" style={{ color: activeAnimMeta.fxColor }}>
                {lang === 'hi' ? activeAnimMeta.labelHi : activeAnimMeta.labelEn}:
              </span>{' '}
              {lang === 'hi' ? activeAnimMeta.summaryHi : activeAnimMeta.summaryEn}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
