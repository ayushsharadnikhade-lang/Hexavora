import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileArchive,
  FileCode2,
  FileSpreadsheet,
  Image as ImageIcon,
  X,
} from 'lucide-react';
import { GAME_COMPAT_PROFILES, type GameCompatMode } from '../mc/compat';
import type { BuiltMcPack } from '../mc/mcpack';
import { exportBlueprintPng } from './BlueprintView2D';
import { exportMaterialCsv } from './PalettePanel';
import type { VoxelGrid } from '../mc/voxelizer';

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
  builtPack: BuiltMcPack | null;
  building: boolean;
  error: string | null;
  grid: VoxelGrid;
  packName: string;
  gameCompat: GameCompatMode;
  onGameCompatChange: (mode: GameCompatMode) => void;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ExportModal({
  open,
  onClose,
  builtPack,
  building,
  error,
  grid,
  packName,
  gameCompat,
  onGameCompatChange,
}: ExportModalProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const copyCmd = (key: string, value: string) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1500);
  };

  const handleDownloadMcPack = () => {
    if (!builtPack) return;
    triggerDownload(builtPack.blob, builtPack.filename);
  };

  const handleDownloadStructure = () => {
    if (!builtPack) return;
    const blob = new Blob([builtPack.mcstructureBytes.slice()], {
      type: 'application/octet-stream',
    });
    triggerDownload(blob, builtPack.structureFilename);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-xl bg-[#12181E] border border-[#2A3744] rounded-xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#232E38]">
          <div>
            <h2
              id="export-modal-title"
              className="font-display text-xl font-semibold text-[#F1F5F8]"
            >
              Export Structure Pack
            </h2>
            <p className="text-xs text-[#97A8B8] font-mono tabular-nums mt-0.5">
              {grid.sizeX}×{grid.sizeY}×{grid.sizeZ} · {grid.blockCount.toLocaleString()} blocks ·{' '}
              {grid.palette.length} {grid.palette.length === 1 ? 'type' : 'types'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export dialog"
            className="p-1.5 text-[#8FA2B5] hover:text-white hover:bg-[#1E2832] rounded-md transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="px-6 py-5 overflow-y-auto space-y-5">
          {/* Target Game Selector */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#97A8B8]">Target game</span>
              <span className="text-[10.5px] font-mono text-[#7E92A4]">
                min_engine {GAME_COMPAT_PROFILES[gameCompat].minEngineVersion.join('.')}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-[#0E1318] border border-[#232E38]">
              {(['universal', 'bedrock121'] as const).map((id) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={gameCompat === id}
                  onClick={() => onGameCompatChange(id)}
                  className={`py-1.5 px-2.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    gameCompat === id
                      ? 'bg-[#E59A38] text-[#141008]'
                      : 'text-[#97A8B8] hover:text-[#F1F5F8]'
                  }`}
                >
                  {GAME_COMPAT_PROFILES[id].label}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-[#7E92A4]">
              {GAME_COMPAT_PROFILES[gameCompat].description}
            </p>
          </div>

          {building && (
            <div className="py-10 text-center text-sm text-[#97A8B8]">
              Building .mcpack archive and compiling structure data...
            </div>
          )}

          {error && (
            <div className="p-3.5 text-sm text-[#F5A3A3] bg-[#2B1517] border border-[#6E2C30] rounded-lg">
              {error}
            </div>
          )}

          {!building && !error && builtPack && (
            <>
              {/* Summary metrics (unboxed row with hairline separators) */}
              <div className="grid grid-cols-3 divide-x divide-[#232E38] border border-[#232E38] rounded-lg py-3 bg-[#0E1318]">
                <div className="px-3 text-center">
                  <div className="text-xs text-[#8FA2B5]">Archive size</div>
                  <div className="mt-0.5 font-mono text-sm font-medium text-[#F1F5F8] tabular-nums">
                    {formatBytes(builtPack.bytes.byteLength)}
                  </div>
                </div>
                <div className="px-3 text-center">
                  <div className="text-xs text-[#8FA2B5]">Script lines</div>
                  <div className="mt-0.5 font-mono text-sm font-medium text-[#F1F5F8] tabular-nums">
                    {builtPack.functions.totalCommands.toLocaleString()}
                  </div>
                </div>
                <div className="px-3 text-center">
                  <div className="text-xs text-[#8FA2B5]">RLE savings</div>
                  <div className="mt-0.5 font-mono text-sm font-medium text-[#3FB984] tabular-nums">
                    {Math.round(builtPack.functions.compressionRatio * 100)}%
                  </div>
                </div>
              </div>

              {builtPack.exceedsStructureLimit && (
                <p className="text-xs text-[#C8D4E0] bg-[#0E1318] border border-[#2A3B31] rounded-lg px-3.5 py-2.5 leading-relaxed">
                  Megastructure auto-tiled into{' '}
                  <strong className="tabular-nums text-[#3FB984]">{builtPack.tileCount} structure tiles</strong>{' '}
                  (each ≤64×256×64). Spawning is instant — on mobile MCPE (4-chunk sim distance),
                  run{' '}
                  <span className="font-mono font-medium text-[#E59A38]">
                    {builtPack.preloadCommand ?? `/function ${builtPack.slug}_preload`}
                  </span>
                  , wait 3 seconds, then run{' '}
                  <span className="font-mono font-medium text-[#E59A38]">{builtPack.structureCommand}</span>.
                </p>
              )}

              {/* Copyable in-game commands */}
              <div className="space-y-2">
                <div className="text-xs font-medium text-[#97A8B8]">
                  In-game commands (Minecraft &amp; Crafting &amp; Building)
                </div>
                {(
                  [
                    ...(builtPack.preloadCommand
                      ? [['preload', 'Preload chunks first (wait 3s)', builtPack.preloadCommand] as const]
                      : []),
                    [
                      'struct',
                      builtPack.exceedsStructureLimit
                        ? `Load all ${builtPack.tileCount} tiles (instant)`
                        : 'Load structure (instant)',
                      builtPack.structureCommand,
                    ] as const,
                    ['func', 'Run RLE script', builtPack.functionCommand] as const,
                    ['clear', 'Clear area', builtPack.clearCommand] as const,
                  ]
                ).map(([key, label, cmd]) => (
                  <div
                    key={key}
                    className="flex items-center justify-between gap-2 px-3 py-2 bg-[#0E1318] border border-[#232E38] rounded-lg"
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] text-[#8FA2B5]">{label}</div>
                      <code className="block font-mono text-xs text-[#F1F5F8] truncate">
                        {cmd}
                      </code>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyCmd(key, cmd)}
                      aria-label={`Copy ${label} command`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#C8D4E0] bg-[#171F27] border border-[#2A3744] rounded-md hover:bg-[#222D38] hover:text-white transition-colors shrink-0 cursor-pointer"
                    >
                      {copiedKey === key ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#3FB984]" aria-hidden="true" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                ))}
                <p className="text-[11px] text-[#8FA2B5] leading-relaxed pt-1">
                  Open the pack with <strong>Minecraft</strong> or{' '}
                  <strong>Crafting and Building</strong>. If{' '}
                  <span className="font-mono">/structure load</span> isn&apos;t supported on your
                  C&amp;B version, run{' '}
                  <span className="font-mono text-[#E59A38]">{builtPack.functionCommand}</span>{' '}
                  instead. Stand below Y=150 for tall builds.
                </p>
              </div>

              {/* Pack contents manifest */}
              <div>
                <div className="text-xs font-medium text-[#97A8B8] mb-1.5">
                  Included inside {builtPack.filename}
                </div>
                <div className="border border-[#232E38] rounded-lg divide-y divide-[#1B242D] text-xs font-mono bg-[#0E1318]">
                  {builtPack.fileList.map((file) => (
                    <div
                      key={file.path}
                      className="flex items-center justify-between gap-3 px-3 py-2"
                    >
                      <span className="text-[#F1F5F8] truncate">{file.path}</span>
                      <span className="text-[#7D8F9F] tabular-nums shrink-0">
                        {formatBytes(file.sizeBytes)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="px-6 py-4 border-t border-[#232E38] bg-[#0E1318] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={!builtPack || building || builtPack.exceedsStructureLimit}
              title={
                builtPack?.exceedsStructureLimit
                  ? 'Tiled into multiple .mcstructure files inside the .mcpack download'
                  : 'Download standalone .mcstructure file'
              }
              onClick={handleDownloadStructure}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#C8D4E0] bg-[#171F27] border border-[#2A3744] rounded-lg hover:bg-[#222D38] hover:text-white disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileCode2 className="w-3.5 h-3.5" aria-hidden="true" />
              {builtPack?.exceedsStructureLimit ? `${builtPack.tileCount} tiles in pack` : '.mcstructure'}
            </button>
            <button
              type="button"
              onClick={() => exportBlueprintPng(grid, packName)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#C8D4E0] bg-[#171F27] border border-[#2A3744] rounded-lg hover:bg-[#222D38] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
              Blueprint
            </button>
            <button
              type="button"
              onClick={() => exportMaterialCsv(grid, packName)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#C8D4E0] bg-[#171F27] border border-[#2A3744] rounded-lg hover:bg-[#222D38] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
              CSV
            </button>
          </div>

          <button
            type="button"
            disabled={!builtPack || building}
            onClick={handleDownloadMcPack}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#141008] bg-[#E59A38] rounded-lg hover:bg-[#F2AD4E] disabled:opacity-45 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {builtPack ? (
              <Download className="w-4 h-4" aria-hidden="true" />
            ) : (
              <FileArchive className="w-4 h-4" aria-hidden="true" />
            )}
            Download .mcpack
          </button>
        </div>
      </div>
    </div>
  );
}
