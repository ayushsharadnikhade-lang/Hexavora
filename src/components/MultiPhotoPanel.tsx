import { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Cloud,
  Copy,
  Crosshair,
  Download,
  Eye,
  EyeOff,
  FlipHorizontal2,
  ImagePlus,
  Layers,
  LayoutGrid,
  Lock,
  Minus,
  Plus,
  Redo2,
  RotateCw,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Undo2,
  Unlock,
  Box,
} from 'lucide-react';
import type { BuildMode, RawImageBuffer } from '../mc/voxelizer';
import {
  MATERIAL_THEMES,
  PREFAB_BY_ID,
  PREFAB_LIBRARY,
  type MaterialThemeId,
  type PrefabId,
} from '../mc/prefabs';
import {
  AUTO_CREATE_PRESETS,
  type AutoCreatePresetId,
} from '../mc/sceneComposer';
import {
  computeStackOnTopY,
  snapValue,
  type LayerRotationY,
  type MergedSceneResult,
  type MergeOverlapMode,
  type SceneLayer,
  type SceneLayoutPreset,
} from '../mc/sceneMerger';
import { MultiPhotoViewport3D } from './MultiPhotoViewport3D';
import { AiAssistantTab } from './AiAssistantTab';
import type { AiBuilderAction, SceneSummaryPayload } from '../mc/aiTools';
import { summarizeSurvivalGear } from '../mc/styleLibrary';
import { canEditLayer } from '../mc/adminLayerRules';
import type { AdminLayerDoc } from '../firebase/adminLayers';
import {
  getResolvedGalleryItems,
  type ResolvedGalleryItem,
} from '../mc/galleryAssets';

interface SampleItem {
  id: string;
  name: string;
  buffer: RawImageBuffer;
  previewUrl: string;
  defaultMode: BuildMode;
  defaultWidth: number;
  defaultDepth: number;
}

interface MultiPhotoPanelProps {
  layers: SceneLayer[];
  merged: MergedSceneResult;
  selectedLayerId: string | null;
  onSelectLayer: (id: string | null) => void;
  onAddFiles: (files: FileList | File[]) => void;
  onAddSample: (sampleId: string) => void;
  onAddGalleryItem: (item: ResolvedGalleryItem) => void | Promise<void>;
  onOpenGallery: () => void;
  onAddPrefab: (prefabId: PrefabId) => void;
  onUpdateLayer: (id: string, patch: Partial<SceneLayer>) => void;
  onRemoveLayer: (id: string) => void;
  onDuplicateLayer: (id: string) => void;
  onReorderLayer: (id: string, dir: -1 | 1) => void;
  onApplyPreset: (preset: SceneLayoutPreset) => void;
  onAutoCreate: (preset: AutoCreatePresetId) => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  overlapMode: MergeOverlapMode;
  onChangeOverlapMode: (mode: MergeOverlapMode) => void;
  sceneName: string;
  onChangeSceneName: (name: string) => void;
  sampleItems: SampleItem[];
  uploadError: string | null;
  onExportMerged: () => void;
  onApplyAiActions: (actions: AiBuilderAction[]) => string[];
  fitSignal: number;
  isAdmin: boolean;
  cloudAdminLayers: AdminLayerDoc[];
  onCloudAdminLayersChange: (next: AdminLayerDoc[]) => void;
  onLoadCloudAdminLayer: (docItem: AdminLayerDoc) => void;
  onSyncLayerToCloud: (layer: SceneLayer) => Promise<void>;
}

type EditorTab = 'add' | 'adjust' | 'layers' | 'ai';

const LAYER_MODES: { id: BuildMode; label: string }[] = [
  { id: 'wall', label: 'Wall' },
  { id: 'floor', label: 'Floor' },
  { id: 'relief', label: 'Relief' },
  { id: 'statue', label: 'Statue' },
  { id: 'terrain', label: 'Terrain' },
];

const LAYOUT_PRESETS: { id: SceneLayoutPreset; label: string }[] = [
  { id: 'side_by_side', label: 'Side by Side' },
  { id: 'l_corner', label: 'L-Corner' },
  { id: 'courtyard', label: 'Courtyard' },
  { id: 'stacked', label: 'Stacked' },
];

const SNAP_STEPS = [1, 2, 4] as const;

export function MultiPhotoPanel({
  layers,
  merged,
  selectedLayerId,
  onSelectLayer,
  onAddFiles,
  onAddSample,
  onAddGalleryItem,
  onOpenGallery,
  onAddPrefab,
  onUpdateLayer,
  onRemoveLayer,
  onDuplicateLayer,
  onReorderLayer,
  onApplyPreset,
  onAutoCreate,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
  overlapMode,
  onChangeOverlapMode,
  sceneName,
  onChangeSceneName,
  sampleItems,
  uploadError,
  onExportMerged,
  onApplyAiActions,
  fitSignal,
  isAdmin,
  cloudAdminLayers,
  onCloudAdminLayersChange,
  onLoadCloudAdminLayer,
  onSyncLayerToCloud,
}: MultiPhotoPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [previewMode, setPreviewMode] = useState<'layers' | 'merged'>('layers');
  const [editorTab, setEditorTab] = useState<EditorTab>('add');
  const [autoMenuOpen, setAutoMenuOpen] = useState(false);
  const [snapStep, setSnapStep] = useState<number>(1);
  const [syncingLayerId, setSyncingLayerId] = useState<string | null>(null);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const galleryPhotoItems = getResolvedGalleryItems().filter((i) => i.sourceKind === 'photo');

  const selectedLayer = layers.find((l) => l.id === selectedLayerId) ?? layers[0] ?? null;
  const selectedCompiled = selectedLayer
    ? merged.compiledLayers.find((c) => c.layer.id === selectedLayer.id)
    : undefined;
  const isSelectedPrefab = selectedLayer?.kind === 'prefab' && Boolean(selectedLayer.prefabId);
  const isSelectedAdminProtected = Boolean(selectedLayer && !canEditLayer(selectedLayer, isAdmin));
  const isSelectedLocked = Boolean(selectedLayer?.locked) || isSelectedAdminProtected;

  const triggerSyncToCloud = async (layer: SceneLayer) => {
    if (!isAdmin || layer.kind !== 'prefab') return;
    setSyncingLayerId(layer.id);
    setSyncMessage(null);
    try {
      await onSyncLayerToCloud(layer);
      setSyncMessage(`Synced "${layer.name}" to Admin cloud layers.`);
    } catch {
      setSyncMessage('Could not sync to cloud. Verify Admin access and try again.');
    } finally {
      setSyncingLayerId(null);
    }
  };

  const sceneSummary: SceneSummaryPayload = {
    sceneName,
    selectedLayerId: selectedLayer?.id ?? null,
    blockCount: merged.grid.blockCount,
    dimensions: `${merged.grid.sizeX}×${merged.grid.sizeY}×${merged.grid.sizeZ}`,
    layers: layers.map((l) => ({
      id: l.id,
      name: l.name,
      kind: l.kind === 'prefab' ? 'prefab' : 'photo',
      prefabId: l.prefabId,
      materialTheme: l.materialTheme,
      x: l.x,
      y: l.y,
      z: l.z,
      rotationY: l.rotationY,
      scale: l.scale ?? 1,
      locked: Boolean(l.locked),
      adminOnly: Boolean(l.adminOnly),
      visible: l.visible,
    })),
  };

  const rotateSelected = () => {
    if (!selectedLayer || isSelectedLocked) return;
    const next = ((selectedLayer.rotationY + 90) % 360) as LayerRotationY;
    onUpdateLayer(selectedLayer.id, { rotationY: next });
  };

  const nudgeAxis = (axis: 'x' | 'y' | 'z', delta: number) => {
    if (!selectedLayer || isSelectedLocked) return;
    const step = delta * snapStep;
    const next =
      axis === 'y'
        ? Math.max(0, Math.min(160, selectedLayer.y + step))
        : Math.max(-160, Math.min(160, selectedLayer[axis] + step));
    onUpdateLayer(selectedLayer.id, { [axis]: next });
  };

  const handleStackOnTop = () => {
    if (!selectedLayer || isSelectedLocked) return;
    const targetY = computeStackOnTopY(selectedLayer.id, merged.compiledLayers);
    onUpdateLayer(selectedLayer.id, { y: targetY });
  };

  const handleMoveFrom3D = (id: string, x: number, y: number, z: number) => {
    onUpdateLayer(id, {
      x: snapValue(x, snapStep),
      y,
      z: snapValue(z, snapStep),
    });
  };

  const handleSelectFrom3D = (id: string | null) => {
    onSelectLayer(id);
  };

  const triggerAutoCreate = (presetId: AutoCreatePresetId) => {
    setAutoMenuOpen(false);
    onAutoCreate(presetId);
  };

  return (
    <div className="flex-1 flex flex-col-reverse lg:flex-row min-h-0 overflow-hidden">
      {/* Left / Mobile-Bottom Interactive Builder Rail */}
      <aside
        aria-label="3D structure builder controls"
        className="w-full lg:w-[368px] shrink-0 bg-[#12181E] lg:border-r border-t lg:border-t-0 border-[#232E38] flex flex-col flex-1 min-h-0 lg:flex-none lg:h-full overflow-hidden"
      >
        {/* Persistent Action Strip: Undo/Redo + Auto Create */}
        <div className="shrink-0 px-3 sm:px-4 py-2.5 border-b border-[#1F2933] flex items-center justify-between gap-2 bg-[#10161C]">
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={!canUndo}
              onClick={onUndo}
              aria-label="Undo last change"
              title="Undo"
              className="p-2 rounded-md border border-[#232E38] bg-[#0E1318] text-[#C8D4E0] hover:text-white hover:border-[#3A4A5A] disabled:opacity-30 cursor-pointer transition-colors"
            >
              <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              disabled={!canRedo}
              onClick={onRedo}
              aria-label="Redo change"
              title="Redo"
              className="p-2 rounded-md border border-[#232E38] bg-[#0E1318] text-[#C8D4E0] hover:text-white hover:border-[#3A4A5A] disabled:opacity-30 cursor-pointer transition-colors"
            >
              <Redo2 className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="relative flex-1 flex justify-end">
            <button
              type="button"
              onClick={() => setAutoMenuOpen((v) => !v)}
              aria-expanded={autoMenuOpen}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#141008] bg-[#E59A38] rounded-md hover:bg-[#F2AD4E] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              Auto Create
            </button>

            {autoMenuOpen && (
              <div
                role="menu"
                aria-label="Auto create structure presets"
                className="absolute right-0 bottom-full lg:bottom-auto lg:top-full mb-2 lg:mb-0 lg:mt-2 w-72 max-w-[85vw] p-2 bg-[#141B22] border border-[#2E3C48] rounded-lg shadow-2xl z-40 space-y-1"
              >
                <div className="px-2 py-1 text-[11px] font-medium text-[#8FA2B5]">
                  Auto Create a complete 3D build
                </div>
                {AUTO_CREATE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    role="menuitem"
                    disabled={preset.id === 'arrange_current' && layers.length === 0}
                    onClick={() => triggerAutoCreate(preset.id)}
                    className="w-full text-left px-2.5 py-2 rounded-md hover:bg-[#1E2832] disabled:opacity-35 transition-colors cursor-pointer"
                  >
                    <div className="text-xs font-semibold text-[#F1F5F8] flex items-center gap-1.5">
                      <Sparkles className="w-3 h-3 text-[#E59A38]" aria-hidden="true" />
                      {preset.label}
                    </div>
                    <div className="text-[11px] text-[#8FA2B5] mt-0.5 leading-snug">
                      {preset.description}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Clean 4-Tab Editor Switcher (Add | Adjust | Layers | AI) */}
        <div
          role="tablist"
          aria-label="Builder panels"
          className="shrink-0 grid grid-cols-4 border-b border-[#232E38] bg-[#12181E]"
        >
          {(
            [
              ['add', 'Add', Plus],
              ['adjust', 'Adjust', SlidersHorizontal],
              ['layers', `Layers`, Layers],
              ['ai', 'AI', Sparkles],
            ] as const
          ).map(([id, label, Icon]) => {
            const active = editorTab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={id === 'layers' ? `Layers (${layers.length})` : label}
                onClick={() => setEditorTab(id)}
                className={`relative flex items-center justify-center gap-1 py-2.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? id === 'ai'
                      ? 'text-[#F2AD4E] bg-[#161E26]'
                      : 'text-[#F1F5F8] bg-[#161E26]'
                    : 'text-[#8C9FB0] hover:text-[#F1F5F8]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{label}</span>
                {id === 'layers' && (
                  <span className="text-[10px] font-mono text-[#7D8F9F] tabular-nums">
                    {layers.length}
                  </span>
                )}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#E59A38]"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Scrollable Tab Content */}
        <div className={`flex-1 min-h-0 ${editorTab === 'ai' ? 'overflow-hidden flex flex-col' : 'overflow-y-auto pb-20 lg:pb-0'}`}>
          {/* TAB 4: SIDE-BY-SIDE HYBRID AI ASSISTANT */}
          {editorTab === 'ai' && (
            <AiAssistantTab
              sceneSummary={sceneSummary}
              onApplyActions={onApplyAiActions}
              onUndo={onUndo}
              canUndo={canUndo}
            />
          )}

          {/* TAB 1: ADD (3D Modular Prefabs + Photos) */}
          {editorTab === 'add' && (
            <div className="divide-y divide-[#1F2933]">
              {/* Handcrafted 3D Structures */}
              <section className="p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-sm font-semibold text-[#F1F5F8]">
                    3D Structures
                  </h2>
                  <span className="text-[11px] text-[#7D8F9F]">Tap to add</span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {PREFAB_LIBRARY.map((prefab) => (
                    <button
                      key={prefab.id}
                      type="button"
                      onClick={() => {
                        onAddPrefab(prefab.id);
                      }}
                      className="flex items-center gap-2.5 p-2 rounded-lg border border-[#232E38] bg-[#0E1318] hover:border-[#E59A38]/65 hover:bg-[#172029] active:scale-[0.98] transition-all text-left cursor-pointer"
                    >
                      <span
                        className="w-8 h-8 rounded-md shrink-0 flex items-center justify-center border"
                        style={{
                          backgroundColor: `${prefab.accentHex}1F`,
                          borderColor: `${prefab.accentHex}66`,
                        }}
                      >
                        <Box
                          className="w-4 h-4"
                          style={{ color: prefab.accentHex }}
                          aria-hidden="true"
                        />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-medium text-[#F1F5F8] truncate">
                          {prefab.shortName}
                        </span>
                        <span className="block text-[10px] font-mono text-[#7D8F9F] tabular-nums">
                          {prefab.sizeLabel}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              </section>

              {/* Upload Multiple Photos */}
              <section className="p-4 space-y-3">
                <h2 className="font-display text-sm font-semibold text-[#F1F5F8]">
                  Import Photos
                </h2>
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOver(false);
                    if (e.dataTransfer.files?.length) {
                      onAddFiles(e.dataTransfer.files);
                    }
                  }}
                  className={`rounded-lg border border-dashed p-3 text-center transition-colors ${
                    dragOver
                      ? 'border-[#E59A38] bg-[#E59A38]/10'
                      : 'border-[#2E3C48] bg-[#0E1318]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-[#F1F5F8] bg-[#1C2630] border border-[#2F3E4B] rounded-md hover:border-[#E59A38]/60 transition-colors cursor-pointer"
                  >
                    <ImagePlus className="w-4 h-4 text-[#E59A38]" aria-hidden="true" />
                    Add photos to 3D scene
                  </button>
                  <p className="text-[11px] text-[#7D8F9F] mt-1.5">
                    PNG, JPG, or WebP — merges with your 3D structures
                  </p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    multiple
                    aria-label="Add multiple photos to 3D scene"
                    className="sr-only"
                    onChange={(e) => {
                      if (e.target.files?.length) {
                        onAddFiles(e.target.files);
                      }
                      e.target.value = '';
                    }}
                  />
                </div>

                {uploadError && (
                  <p role="alert" className="text-xs text-[#F08C8C]">
                    {uploadError}
                  </p>
                )}

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[11px] text-[#7D8F9F]">Inbuilt gallery</span>
                    <button
                      type="button"
                      onClick={onOpenGallery}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#E59A38] hover:text-[#F2AD4E] cursor-pointer"
                    >
                      <LayoutGrid className="w-3 h-3" aria-hidden="true" />
                      Browse all {getResolvedGalleryItems().length}
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {galleryPhotoItems.slice(0, 9).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => void onAddGalleryItem(item)}
                        title={`Add ${item.title} to scene`}
                        className="group flex flex-col items-center gap-1 p-1 rounded-md border border-[#232E38] bg-[#0E1318] hover:border-[#E59A38]/60 transition-colors text-left cursor-pointer"
                      >
                        <div className="w-full aspect-[4/3] rounded-sm overflow-hidden bg-[#182028]">
                          <img
                            src={item.imageUrl}
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover transition-transform duration-150 group-hover:scale-105"
                          />
                        </div>
                        <span className="text-[10.5px] font-medium text-[#D5E0EA] truncate max-w-full">
                          + {item.shortTitle}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] text-[#7D8F9F] mb-1.5">Starter photo shapes</div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {sampleItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onAddSample(item.id)}
                        className="flex items-center gap-1.5 px-2 py-1.5 rounded-md border border-[#232E38] bg-[#0E1318] hover:border-[#E59A38]/60 hover:bg-[#171F27] transition-colors text-left cursor-pointer"
                      >
                        <img
                          src={item.previewUrl}
                          alt=""
                          className="w-6 h-6 object-contain shrink-0"
                          style={{ imageRendering: 'pixelated' }}
                        />
                        <span className="text-[11px] font-medium text-[#D5E0EA] truncate">
                          + {item.name.split(' ')[0]}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </section>
            </div>
          )}

          {/* TAB 2: ADJUST (Full Transform, Snap, Scale, Flip, Theme & Photo Tuning) */}
          {editorTab === 'adjust' && (
            <div className="divide-y divide-[#1F2933]">
              {!selectedLayer ? (
                <div className="p-6 text-center space-y-2">
                  <p className="text-xs text-[#8FA2B5]">
                    Tap any structure in the 3D scene or add one first to adjust it.
                  </p>
                  <button
                    type="button"
                    onClick={() => setEditorTab('add')}
                    className="px-3 py-1.5 text-xs font-semibold text-[#141008] bg-[#E59A38] rounded-md cursor-pointer"
                  >
                    Browse 3D Structures
                  </button>
                </div>
              ) : (
                <>
                  {/* Selected Header + Lock / Flip / Name */}
                  <section className="p-4 space-y-3">
                    {isSelectedAdminProtected && (
                      <div
                        role="status"
                        className="flex items-start gap-2 p-2.5 rounded-lg border border-[#E59A38]/40 bg-[#E59A38]/10 text-[11px] text-[#F2D19C] leading-snug"
                      >
                        <Shield className="w-3.5 h-3.5 text-[#E59A38] shrink-0 mt-0.5" aria-hidden="true" />
                        <span>
                          Admin-only layer. Duplicate it to create your own editable copy, or sign in as Admin in the Layers tab.
                        </span>
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        aria-label="Structure name"
                        value={selectedLayer.name}
                        maxLength={32}
                        disabled={isSelectedAdminProtected}
                        onChange={(e) =>
                          onUpdateLayer(selectedLayer.id, { name: e.target.value })
                        }
                        className="flex-1 min-w-0 px-2.5 py-1.5 text-xs font-semibold bg-[#0E1318] border border-[#232E38] rounded-md text-[#F1F5F8] focus:outline-none focus:border-[#E59A38] disabled:opacity-55"
                      />
                      <button
                        type="button"
                        disabled={isSelectedAdminProtected}
                        onClick={() =>
                          onUpdateLayer(selectedLayer.id, { locked: !selectedLayer.locked })
                        }
                        aria-label={selectedLayer.locked ? 'Unlock structure' : 'Lock structure'}
                        title={selectedLayer.locked ? 'Unlock' : 'Lock position'}
                        className={`p-2 rounded-md border transition-colors cursor-pointer shrink-0 disabled:opacity-35 ${
                          selectedLayer.locked
                            ? 'bg-[#E59A38]/20 border-[#E59A38]/55 text-[#F2AD4E]'
                            : 'bg-[#0E1318] border-[#232E38] text-[#8FA2B5] hover:text-white'
                        }`}
                      >
                        {selectedLayer.locked ? (
                          <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={isSelectedLocked}
                        onClick={() =>
                          onUpdateLayer(selectedLayer.id, { flipX: !selectedLayer.flipX })
                        }
                        aria-label="Mirror structure horizontally"
                        title="Mirror X"
                        className={`p-2 rounded-md border transition-colors cursor-pointer shrink-0 disabled:opacity-35 ${
                          selectedLayer.flipX
                            ? 'bg-[#E59A38]/20 border-[#E59A38]/55 text-[#F2AD4E]'
                            : 'bg-[#0E1318] border-[#232E38] text-[#8FA2B5] hover:text-white'
                        }`}
                      >
                        <FlipHorizontal2 className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    {/* Explicit Rotation Picker */}
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] text-[#8FA2B5] mr-1">Rotate</span>
                      <div className="flex-1 grid grid-cols-4 gap-1">
                        {([0, 90, 180, 270] as LayerRotationY[]).map((deg) => (
                          <button
                            key={deg}
                            type="button"
                            disabled={isSelectedLocked}
                            onClick={() =>
                              onUpdateLayer(selectedLayer.id, { rotationY: deg })
                            }
                            aria-pressed={selectedLayer.rotationY === deg}
                            className={`py-1.5 text-[11px] font-mono rounded border transition-colors cursor-pointer disabled:opacity-35 ${
                              selectedLayer.rotationY === deg
                                ? 'bg-[#E59A38] border-[#E59A38] text-[#141008] font-semibold'
                                : 'bg-[#0E1318] border-[#232E38] text-[#C8D4E0] hover:border-[#3A4A5A]'
                            }`}
                          >
                            {deg}°
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Quick Alignment & Snap Grid */}
                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        disabled={isSelectedLocked}
                        onClick={() => onUpdateLayer(selectedLayer.id, { y: 0 })}
                        className="px-2 py-1.5 text-[11px] font-medium text-[#DCE6EF] bg-[#0E1318] border border-[#232E38] rounded hover:border-[#E59A38]/55 disabled:opacity-35 cursor-pointer"
                      >
                        Ground Y=0
                      </button>
                      <button
                        type="button"
                        disabled={isSelectedLocked}
                        onClick={handleStackOnTop}
                        className="px-2 py-1.5 text-[11px] font-medium text-[#E59A38] bg-[#E59A38]/12 border border-[#E59A38]/40 rounded hover:bg-[#E59A38]/20 disabled:opacity-35 cursor-pointer"
                      >
                        Stack on Top
                      </button>
                      <button
                        type="button"
                        disabled={isSelectedLocked}
                        onClick={() => onUpdateLayer(selectedLayer.id, { x: 0, z: 0 })}
                        className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-medium text-[#DCE6EF] bg-[#0E1318] border border-[#232E38] rounded hover:border-[#E59A38]/55 disabled:opacity-35 cursor-pointer"
                      >
                        <Crosshair className="w-3 h-3" aria-hidden="true" />
                        Center
                      </button>
                    </div>
                  </section>

                  {/* Position Sliders with -/+ Nudge Buttons */}
                  <section className="p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-semibold text-[#F1F5F8]">Position</h3>
                      <div className="flex items-center gap-1 text-[11px]">
                        <span className="text-[#7D8F9F]">Snap:</span>
                        {SNAP_STEPS.map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => setSnapStep(st)}
                            aria-pressed={snapStep === st}
                            className={`px-1.5 py-0.5 rounded font-mono cursor-pointer ${
                              snapStep === st
                                ? 'bg-[#E59A38]/20 text-[#F2AD4E]'
                                : 'text-[#8FA2B5] hover:text-white'
                            }`}
                          >
                            {st}
                          </button>
                        ))}
                      </div>
                    </div>

                    {(
                      [
                        ['x', 'Left / Right (X)', -96, 96, selectedLayer.x],
                        ['y', 'Height (Y)', 0, 96, selectedLayer.y],
                        ['z', 'Back / Front (Z)', -96, 96, selectedLayer.z],
                      ] as const
                    ).map(([axis, label, min, max, value]) => (
                      <div key={axis}>
                        <div className="flex items-center justify-between text-xs mb-1">
                          <label htmlFor={`adj-${axis}-slider`} className="text-[#97A8B8]">
                            {label}
                          </label>
                          <span className="font-mono text-[#F1F5F8] tabular-nums">{value}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={isSelectedLocked || (axis === 'y' && value <= 0)}
                            onClick={() => nudgeAxis(axis, -1)}
                            aria-label={`Decrease ${label}`}
                            className="w-8 h-8 rounded-md border border-[#232E38] bg-[#0E1318] flex items-center justify-center text-[#DCE6EF] hover:border-[#E59A38]/60 disabled:opacity-30 shrink-0 cursor-pointer"
                          >
                            <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                          <input
                            id={`adj-${axis}-slider`}
                            type="range"
                            min={min}
                            max={max}
                            step={snapStep}
                            disabled={isSelectedLocked}
                            value={Math.max(min, Math.min(max, value))}
                            onChange={(e) =>
                              onUpdateLayer(selectedLayer.id, { [axis]: Number(e.target.value) })
                            }
                            className="studio-slider flex-1"
                          />
                          <button
                            type="button"
                            disabled={isSelectedLocked}
                            onClick={() => nudgeAxis(axis, 1)}
                            aria-label={`Increase ${label}`}
                            className="w-8 h-8 rounded-md border border-[#232E38] bg-[#0E1318] flex items-center justify-center text-[#DCE6EF] hover:border-[#E59A38]/60 disabled:opacity-30 shrink-0 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </section>

                  {/* Scale & Material Theme */}
                  <section className="p-4 space-y-3">
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1">
                        <label htmlFor="adj-scale-slider" className="text-[#97A8B8]">
                          Scale
                        </label>
                        <span className="font-mono text-[#F1F5F8] tabular-nums">
                          {Math.round((selectedLayer.scale ?? 1) * 100)}%
                        </span>
                      </div>
                      <input
                        id="adj-scale-slider"
                        type="range"
                        min={50}
                        max={180}
                        step={5}
                        disabled={isSelectedLocked}
                        value={Math.round((selectedLayer.scale ?? 1) * 100)}
                        onChange={(e) =>
                          onUpdateLayer(selectedLayer.id, {
                            scale: Number(e.target.value) / 100,
                          })
                        }
                        className="studio-slider w-full"
                      />
                    </div>

                    {isSelectedPrefab && (
                      <div className="space-y-1.5">
                        <div className="text-xs text-[#97A8B8]">Material theme</div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {MATERIAL_THEMES.map((theme, idx) => {
                            const active = (selectedLayer.materialTheme ?? 'default') === theme.id;
                            const isOddLast =
                              idx === MATERIAL_THEMES.length - 1 && MATERIAL_THEMES.length % 2 === 1;
                            return (
                              <button
                                key={theme.id}
                                type="button"
                                disabled={isSelectedAdminProtected}
                                onClick={() =>
                                  onUpdateLayer(selectedLayer.id, {
                                    materialTheme: theme.id as MaterialThemeId,
                                  })
                                }
                                aria-pressed={active}
                                className={`flex items-center gap-2 px-2.5 py-1.5 rounded-md border text-xs transition-colors cursor-pointer disabled:opacity-40 ${
                                  isOddLast ? 'col-span-2' : ''
                                } ${
                                  active
                                    ? 'bg-[#E59A38]/16 border-[#E59A38] text-[#F2AD4E] font-medium'
                                    : 'bg-[#0E1318] border-[#232E38] text-[#C8D4E0] hover:border-[#3A4A5A]'
                                }`}
                              >
                                <span
                                  className="w-3 h-3 rounded-sm shrink-0 border border-white/15"
                                  style={{ backgroundColor: theme.swatchHex }}
                                />
                                <span className="truncate">{theme.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Photo-specific settings */}
                    {!isSelectedPrefab && (
                      <div className="space-y-3 pt-1">
                        <div
                          role="group"
                          aria-label="Selected photo build mode"
                          className="grid grid-cols-5 gap-0.5 p-0.5 bg-[#0B0F13] border border-[#232E38] rounded-md"
                        >
                          {LAYER_MODES.map((m) => (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => {
                                const nextDepth =
                                  m.id === 'statue' && selectedLayer.depth < 10
                                    ? 14
                                    : m.id === 'terrain'
                                    ? Math.max(24, selectedLayer.depth)
                                    : m.id === 'relief'
                                    ? Math.max(8, selectedLayer.depth)
                                    : m.id === 'wall' || m.id === 'floor'
                                    ? Math.min(6, selectedLayer.depth)
                                    : selectedLayer.depth;
                                onUpdateLayer(selectedLayer.id, { mode: m.id, depth: nextDepth });
                              }}
                              aria-pressed={selectedLayer.mode === m.id}
                              className={`py-1 text-[11px] font-medium rounded transition-colors cursor-pointer ${
                                selectedLayer.mode === m.id
                                  ? 'bg-[#212B35] text-[#E59A38]'
                                  : 'text-[#8FA2B5] hover:text-white'
                              }`}
                            >
                              {m.label}
                            </button>
                          ))}
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <div className="flex items-center justify-between text-[11px] mb-1">
                              <label htmlFor="layer-width-slider" className="text-[#97A8B8]">
                                Width
                              </label>
                              <span className="font-mono text-[#F1F5F8] tabular-nums">
                                {selectedLayer.width}
                              </span>
                            </div>
                            <input
                              id="layer-width-slider"
                              type="range"
                              min={8}
                              max={96}
                              step={2}
                              value={selectedLayer.width}
                              onChange={(e) =>
                                onUpdateLayer(selectedLayer.id, { width: Number(e.target.value) })
                              }
                              className="studio-slider w-full"
                            />
                          </div>
                          <div>
                            <div className="flex items-center justify-between text-[11px] mb-1">
                              <label htmlFor="layer-depth-slider" className="text-[#97A8B8]">
                                Depth
                              </label>
                              <span className="font-mono text-[#F1F5F8] tabular-nums">
                                {selectedLayer.depth}
                              </span>
                            </div>
                            <input
                              id="layer-depth-slider"
                              type="range"
                              min={1}
                              max={36}
                              step={1}
                              value={selectedLayer.depth}
                              onChange={(e) =>
                                onUpdateLayer(selectedLayer.id, { depth: Number(e.target.value) })
                              }
                              className="studio-slider w-full"
                            />
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-[#C8D4E0]">
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={selectedLayer.removeBg}
                              onChange={(e) =>
                                onUpdateLayer(selectedLayer.id, { removeBg: e.target.checked })
                              }
                              className="w-3.5 h-3.5 accent-[#E59A38] rounded"
                            />
                            <span>Cut backdrop</span>
                          </label>
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={selectedLayer.hollow}
                              onChange={(e) =>
                                onUpdateLayer(selectedLayer.id, { hollow: e.target.checked })
                              }
                              className="w-3.5 h-3.5 accent-[#E59A38] rounded"
                            />
                            <span>Hollow</span>
                          </label>
                          <label className="flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={selectedLayer.invertDepth}
                              onChange={(e) =>
                                onUpdateLayer(selectedLayer.id, { invertDepth: e.target.checked })
                              }
                              className="w-3.5 h-3.5 accent-[#E59A38] rounded"
                            />
                            <span>Invert depth</span>
                          </label>
                        </div>

                        <div className="grid grid-cols-2 gap-3 pt-1">
                          <div>
                            <div className="flex items-center justify-between text-[11px] mb-1">
                              <span className="text-[#97A8B8]">Brightness</span>
                              <span className="font-mono text-[#F1F5F8] tabular-nums">
                                {selectedLayer.brightness}
                              </span>
                            </div>
                            <input
                              type="range"
                              min={-80}
                              max={80}
                              step={5}
                              value={selectedLayer.brightness}
                              onChange={(e) =>
                                onUpdateLayer(selectedLayer.id, {
                                  brightness: Number(e.target.value),
                                })
                              }
                              className="studio-slider w-full"
                            />
                          </div>
                          <div>
                            <div className="flex items-center justify-between text-[11px] mb-1">
                              <span className="text-[#97A8B8]">Contrast</span>
                              <span className="font-mono text-[#F1F5F8] tabular-nums">
                                {selectedLayer.contrast}
                              </span>
                            </div>
                            <input
                              type="range"
                              min={-80}
                              max={80}
                              step={5}
                              value={selectedLayer.contrast}
                              onChange={(e) =>
                                onUpdateLayer(selectedLayer.id, {
                                  contrast: Number(e.target.value),
                                })
                              }
                              className="studio-slider w-full"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {selectedCompiled && (
                      <div className="text-[11px] font-mono text-[#7D8F9F] tabular-nums pt-1">
                        Size: {selectedCompiled.grid.sizeX}×{selectedCompiled.grid.sizeY}×
                        {selectedCompiled.grid.sizeZ} ·{' '}
                        {selectedCompiled.grid.blockCount.toLocaleString()} blocks
                      </div>
                    )}
                  </section>

                  {/* Quick Layer Actions */}
                  <section className="p-4 space-y-2.5">
                    {isAdmin && (
                      <div className="p-2.5 rounded-lg border border-[#263645] bg-[#0B0F13] space-y-2">
                        <label className="flex items-center gap-2 text-xs text-[#DCE6EF] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(selectedLayer.adminOnly)}
                            onChange={(e) =>
                              onUpdateLayer(selectedLayer.id, { adminOnly: e.target.checked })
                            }
                            className="w-3.5 h-3.5 accent-[#E59A38] rounded"
                          />
                          <span>Admin-only editable layer</span>
                        </label>
                        {isSelectedPrefab && (
                          <button
                            type="button"
                            disabled={syncingLayerId === selectedLayer.id}
                            onClick={() => void triggerSyncToCloud(selectedLayer)}
                            className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-semibold text-[#141008] bg-[#E59A38] rounded-md hover:bg-[#F2AD4E] disabled:opacity-45 cursor-pointer"
                          >
                            <Cloud className="w-3.5 h-3.5" aria-hidden="true" />
                            {syncingLayerId === selectedLayer.id
                              ? 'Syncing…'
                              : selectedLayer.cloudLayerId
                              ? 'Update Cloud Admin Layer'
                              : 'Save to Cloud Admin Layers'}
                          </button>
                        )}
                        {syncMessage && (
                          <p className="text-[11px] text-[#3FB984] leading-snug">{syncMessage}</p>
                        )}
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onDuplicateLayer(selectedLayer.id)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium text-[#DCE6EF] bg-[#0E1318] border border-[#232E38] rounded-md hover:border-[#3A4A5A] cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        Duplicate
                      </button>
                      <button
                        type="button"
                        disabled={isSelectedAdminProtected}
                        onClick={() => onRemoveLayer(selectedLayer.id)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium text-[#F08C8C] bg-[#0E1318] border border-[#3B2629] rounded-md hover:bg-[#2A191B] disabled:opacity-35 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        Delete
                      </button>
                    </div>
                  </section>
                </>
              )}
            </div>
          )}

          {/* TAB 3: LAYERS, QUICK ARRANGE & EXPORT */}
          {editorTab === 'layers' && (
            <div className="divide-y divide-[#1F2933]">
              <section className="p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-sm font-semibold text-[#F1F5F8]">
                    Scene pieces
                  </h2>
                  <span className="text-[11px] font-mono text-[#7D8F9F] tabular-nums">
                    {layers.length} total
                  </span>
                </div>

                {layers.length === 0 ? (
                  <p className="text-xs text-[#7D8F9F] py-3 text-center">
                    No pieces yet. Use Add or Auto Create to start building.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {layers.map((layer, index) => {
                      const isSelected = selectedLayer?.id === layer.id;
                      const compiled = merged.compiledLayers.find((c) => c.layer.id === layer.id);
                      const prefabDef =
                        layer.kind === 'prefab' && layer.prefabId
                          ? PREFAB_BY_ID[layer.prefabId]
                          : null;
                      return (
                        <div
                          key={layer.id}
                          className={`p-2 rounded-lg border transition-colors ${
                            isSelected
                              ? 'border-[#E59A38] bg-[#E59A38]/10'
                              : 'border-[#232E38] bg-[#0E1318] hover:border-[#32414F]'
                          } ${!layer.visible ? 'opacity-55' : ''}`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              onSelectLayer(layer.id);
                              setEditorTab('adjust');
                            }}
                            className="w-full flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
                          >
                            <div
                              className="w-9 h-9 rounded border shrink-0 overflow-hidden bg-[#171F27] flex items-center justify-center"
                              style={{ borderColor: layer.accentColor }}
                            >
                              {prefabDef ? (
                                <Box
                                  className="w-4 h-4"
                                  style={{ color: layer.accentColor }}
                                  aria-hidden="true"
                                />
                              ) : (
                                <img
                                  src={layer.previewUrl}
                                  alt={layer.name}
                                  className="w-full h-full object-contain"
                                  style={{
                                    imageRendering: layer.originalWidth <= 64 ? 'pixelated' : 'auto',
                                  }}
                                />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="text-xs font-medium text-[#F1F5F8] truncate">
                                  {layer.name}
                                </span>
                                {layer.adminOnly && (
                                  <span className="inline-flex items-center gap-0.5 px-1 py-0.5 rounded bg-[#E59A38]/15 border border-[#E59A38]/40 text-[9px] font-semibold text-[#F2AD4E] uppercase tracking-wide shrink-0">
                                    <Shield className="w-2.5 h-2.5" aria-hidden="true" />
                                    Admin
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] font-mono text-[#8FA2B5] tabular-nums whitespace-nowrap">
                                {prefabDef ? prefabDef.role : layer.mode}
                                {compiled
                                  ? ` · ${compiled.grid.sizeX}×${compiled.grid.sizeY}×${compiled.grid.sizeZ}`
                                  : ''}
                                {layer.rotationY ? ` · ${layer.rotationY}°` : ''}
                              </div>
                            </div>
                          </button>

                          {(() => {
                            const rowProtected = !canEditLayer(layer, isAdmin);
                            return (
                              <div className="flex items-center justify-end gap-0.5 mt-1.5 pt-1.5 border-t border-[#1D2630] shrink-0">
                                {isAdmin && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onUpdateLayer(layer.id, { adminOnly: !layer.adminOnly })
                                    }
                                    aria-label={
                                      layer.adminOnly
                                        ? `Remove Admin-only protection from ${layer.name}`
                                        : `Protect ${layer.name} as Admin-only`
                                    }
                                    title={layer.adminOnly ? 'Admin-only (click to open)' : 'Mark Admin-only'}
                                    className={`p-1 rounded cursor-pointer ${
                                      layer.adminOnly
                                        ? 'text-[#E59A38]'
                                        : 'text-[#8FA2B5] hover:text-white'
                                    }`}
                                  >
                                    <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  disabled={rowProtected}
                                  onClick={() =>
                                    onUpdateLayer(layer.id, { locked: !layer.locked })
                                  }
                                  aria-label={layer.locked ? `Unlock ${layer.name}` : `Lock ${layer.name}`}
                                  className={`p-1 rounded cursor-pointer disabled:opacity-25 ${
                                    layer.locked
                                      ? 'text-[#E59A38]'
                                      : 'text-[#8FA2B5] hover:text-white'
                                  }`}
                                >
                                  {layer.locked ? (
                                    <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                                  ) : (
                                    <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  disabled={rowProtected}
                                  onClick={() =>
                                    onUpdateLayer(layer.id, { visible: !layer.visible })
                                  }
                                  aria-label={layer.visible ? `Hide ${layer.name}` : `Show ${layer.name}`}
                                  className="p-1 text-[#8FA2B5] hover:text-white disabled:opacity-25 rounded cursor-pointer"
                                >
                                  {layer.visible ? (
                                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                                  ) : (
                                    <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  disabled={rowProtected || index === 0}
                                  onClick={() => onReorderLayer(layer.id, -1)}
                                  aria-label={`Move ${layer.name} down`}
                                  className="p-1 text-[#8FA2B5] hover:text-white disabled:opacity-25 rounded cursor-pointer"
                                >
                                  <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  disabled={rowProtected || index === layers.length - 1}
                                  onClick={() => onReorderLayer(layer.id, 1)}
                                  aria-label={`Move ${layer.name} up`}
                                  className="p-1 text-[#8FA2B5] hover:text-white disabled:opacity-25 rounded cursor-pointer"
                                >
                                  <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDuplicateLayer(layer.id)}
                                  aria-label={`Duplicate ${layer.name}`}
                                  className="p-1 text-[#8FA2B5] hover:text-white rounded cursor-pointer"
                                >
                                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  disabled={rowProtected}
                                  onClick={() => onRemoveLayer(layer.id)}
                                  aria-label={`Delete ${layer.name}`}
                                  className="p-1 text-[#8FA2B5] hover:text-[#F08C8C] disabled:opacity-25 rounded cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                              </div>
                            );
                          })()}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              <section className="p-4 space-y-2">
                <h3 className="text-xs font-semibold text-[#F1F5F8]">Quick arrange</h3>
                <div className="grid grid-cols-2 gap-1.5">
                  {LAYOUT_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      disabled={layers.length === 0}
                      onClick={() => onApplyPreset(preset.id)}
                      className="px-2.5 py-1.5 text-xs font-medium text-[#C8D4E0] bg-[#0E1318] border border-[#232E38] rounded-md hover:border-[#E59A38]/60 hover:text-white disabled:opacity-40 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </section>

              <section className="p-4 space-y-3">
                <div>
                  <label htmlFor="merged-name-input" className="block text-xs text-[#97A8B8] mb-1">
                    Export pack name
                  </label>
                  <input
                    id="merged-name-input"
                    type="text"
                    value={sceneName}
                    onChange={(e) => onChangeSceneName(e.target.value)}
                    maxLength={48}
                    className="w-full px-2.5 py-1.5 text-xs bg-[#0E1318] border border-[#232E38] rounded-md text-[#F1F5F8] focus:outline-none focus:ring-2 focus:ring-[#E59A38]/40 focus:border-[#E59A38]"
                  />
                </div>

                <div>
                  <div className="text-[11px] text-[#97A8B8] mb-1.5">When pieces overlap</div>
                  <div className="grid grid-cols-2 gap-1 p-0.5 bg-[#0B0F13] border border-[#232E38] rounded-md">
                    {(
                      [
                        ['top_wins', 'Top layer wins'],
                        ['solid_wins', 'Keep bottom'],
                      ] as const
                    ).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onChangeOverlapMode(id)}
                        aria-pressed={overlapMode === id}
                        className={`py-1.5 text-[11px] font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                          overlapMode === id
                            ? 'bg-[#212B35] text-[#E59A38]'
                            : 'text-[#8FA2B5] hover:text-white'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {(() => {
                  const gear = summarizeSurvivalGear(merged.grid.counts);
                  if (gear.totalFunctional === 0) return null;
                  return (
                    <div className="p-2.5 rounded-lg bg-[#0E1318] border border-[#232E38] space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-medium text-[#3FB984]">Playable survival gear</span>
                        <span className="font-mono text-[#9DB0C2] tabular-nums">
                          {gear.totalFunctional} stations
                        </span>
                      </div>
                      <p className="text-[11px] font-mono text-[#C8D4E0] leading-relaxed">
                        {gear.compactLine}
                      </p>
                      <p className="text-[10px] text-[#7D8F9F]">
                        Walkable doors &amp; stairs ready. Add a bed on the cabin wool alcove and light the portal with flint &amp; steel.
                      </p>
                    </div>
                  );
                })()}

                <button
                  type="button"
                  disabled={merged.grid.blockCount === 0}
                  onClick={onExportMerged}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#141008] bg-[#E59A38] rounded-lg hover:bg-[#F2AD4E] disabled:opacity-40 transition-colors cursor-pointer"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  Export Merged .mcpack
                </button>
              </section>
            </div>
          )}
        </div>
      </aside>

      {/* Main 3D Interactive Builder Canvas */}
      <main
        className={`relative min-w-0 shrink-0 ${
          editorTab === 'ai' ? 'h-[28%]' : 'h-[46%]'
        } lg:h-full lg:flex-1 overflow-hidden transition-[height] duration-200`}
      >
        <MultiPhotoViewport3D
          merged={merged}
          selectedLayerId={selectedLayer?.id ?? null}
          onSelectLayer={handleSelectFrom3D}
          onMoveLayer={handleMoveFrom3D}
          previewMode={previewMode}
          onChangePreviewMode={setPreviewMode}
          snapStep={snapStep}
          fitSignal={fitSignal}
          onOpenAdjust={() => setEditorTab('adjust')}
          onRotateSelected={rotateSelected}
          onNudgeSelectedY={(delta) => nudgeAxis('y', delta)}
          onDuplicateSelected={() => {
            if (selectedLayer) onDuplicateLayer(selectedLayer.id);
          }}
          onDeleteSelected={() => {
            if (selectedLayer && canEditLayer(selectedLayer, isAdmin)) {
              onRemoveLayer(selectedLayer.id);
            }
          }}
          isAdmin={isAdmin}
        />
      </main>
    </div>
  );
}
