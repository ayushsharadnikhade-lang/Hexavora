import { useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Box,
  Check,
  Copy,
  Download,
  Image as ImageIcon,
  LayoutGrid,
  Mountain,
  Paintbrush,
  RotateCcw,
  Trash2,
  Upload,
  Zap,
} from 'lucide-react';
import { HexavoraLogo } from './HexavoraLogo';
import { VoxelViewport3D } from './VoxelViewport3D';
import { BlueprintView2D } from './BlueprintView2D';
import { GalleryModal } from './GalleryModal';
import {
  buildJavaAddonDatapack,
  buildJavaPaintingResourcePack,
  buildJavaStructureDatapack,
  JAVA_ADDON_PRESETS,
  JAVA_VERSIONS,
  type JavaAddonId,
  type JavaBuiltPack,
  type JavaVersionId,
} from '../mc/javaEdition';
import {
  PAINTING_RESOLUTIONS,
  PAINTING_SIZE_FILTERS,
  PAINTING_SLOTS,
  getSlotSizeKey,
  type PaintingAssignment,
  type PaintingFitMode,
  type PaintingFrameMode,
  type PaintingResolution,
  type PaintingSizeFilter,
  type PaintingStyleMode,
} from '../mc/paintings';
import { MINECRAFT_BLOCKS } from '../mc/palette';
import {
  voxelizeImage,
  type BuildMode,
  type RawImageBuffer,
  type TerrainStyle,
} from '../mc/voxelizer';
import {
  TERRAIN_STYLE_OPTIONS,
  validateTerrainGrid,
} from '../mc/terrainEngine';
import {
  bufferToDataUrl,
  loadImageFile,
  SAMPLE_TEMPLATES,
} from '../mc/samples';
import {
  loadGalleryItemAsBuffer,
  type ResolvedGalleryItem,
} from '../mc/galleryAssets';

type JavaTab = 'structures' | 'terrains' | 'paintings' | 'addons';

interface JavaWorkspaceProps {
  onSwitchEdition: () => void;
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function JavaWorkspace({ onSwitchEdition }: JavaWorkspaceProps) {
  const [tab, setTab] = useState<JavaTab>('structures');
  const [javaVersion, setJavaVersion] = useState<JavaVersionId>('1.21.4');
  const [galleryOpen, setGalleryOpen] = useState<boolean>(false);
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState<boolean>(false);
  const [showGridFloor, setShowGridFloor] = useState<boolean>(true);
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');
  const [maxLayer, setMaxLayer] = useState<number>(999);

  // Initial sample buffer for instant 3D preview
  const initialSample = useMemo(() => {
    const tpl = SAMPLE_TEMPLATES[0];
    const buffer = tpl.render();
    let previewUrl = '';
    try {
      previewUrl = bufferToDataUrl(buffer, 4);
    } catch {
      previewUrl = '';
    }
    return {
      label: tpl.name,
      buffer,
      previewUrl,
    };
  }, []);

  // Structures & Terrains shared source
  const [sourceLabel, setSourceLabel] = useState<string>(initialSample.label);
  const [sourceBuffer, setSourceBuffer] = useState<RawImageBuffer>(initialSample.buffer);
  const [sourcePreviewUrl, setSourcePreviewUrl] = useState<string>(initialSample.previewUrl);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Structure settings
  const [packName, setPackName] = useState<string>('Hexavora Build');
  const [namespace, setNamespace] = useState<string>('hexavora');
  const [buildMode, setBuildMode] = useState<Exclude<BuildMode, 'terrain'>>('relief');
  const [width, setWidth] = useState<number>(48);
  const [depth, setDepth] = useState<number>(10);
  const [hollow, setHollow] = useState<boolean>(true);
  const [dither, setDither] = useState<boolean>(true);
  const [lastDatapack, setLastDatapack] = useState<JavaBuiltPack | null>(null);

  // Terrain settings
  const [terrainStyle, setTerrainStyle] = useState<TerrainStyle>('alpine');
  const [terrainWidth, setTerrainWidth] = useState<number>(48);
  const [terrainHeight, setTerrainHeight] = useState<number>(28);
  const [terrainWaterLevel, setTerrainWaterLevel] = useState<number>(22);
  const [terrainSmooth, setTerrainSmooth] = useState<number>(58);
  const [terrainTrees, setTerrainTrees] = useState<boolean>(true);
  const [terrainStrata, setTerrainStrata] = useState<boolean>(true);
  const [terrainTrimSky, setTerrainTrimSky] = useState<boolean>(true);
  const [terrainSeed, setTerrainSeed] = useState<number>(101);

  // Paintings state (26 vanilla Java individual PNG textures)
  const [paintingPackName, setPaintingPackName] = useState<string>('Hexavora Java Paintings');
  const [paintingResolution, setPaintingResolution] = useState<PaintingResolution>(2);
  const [paintingSizeFilter, setPaintingSizeFilter] = useState<PaintingSizeFilter>('all');
  const [selectedSlotId, setSelectedSlotId] = useState<string>('sunset');
  const [assignments, setAssignments] = useState<Record<string, PaintingAssignment>>({});
  const paintingFileRef = useRef<HTMLInputElement | null>(null);

  // Addon state
  const [addonId, setAddonId] = useState<JavaAddonId>('all_harvest_qol');
  const [addonNamespace, setAddonNamespace] = useState<string>('hx_all_harvest');
  const [lastAddonPack, setLastAddonPack] = useState<JavaBuiltPack | null>(null);

  // Live 3D VoxelGrid (Structures or Terrains tab)
  const structureGrid = useMemo(
    () =>
      voxelizeImage(sourceBuffer, MINECRAFT_BLOCKS, {
        mode: buildMode,
        width,
        depth,
        facing: 'south',
        alphaThreshold: 128,
        dither,
        hollow,
        invertDepth: false,
      }),
    [sourceBuffer, buildMode, width, depth, dither, hollow]
  );

  const terrainGrid = useMemo(
    () =>
      voxelizeImage(sourceBuffer, MINECRAFT_BLOCKS, {
        mode: 'terrain',
        width: terrainWidth,
        depth: terrainHeight,
        facing: 'south',
        alphaThreshold: 128,
        dither: false,
        hollow: false,
        invertDepth: false,
        terrainStyle,
        terrainSmooth,
        terrainWaterLevel,
        terrainTrees,
        terrainStrata,
        terrainTrimSky,
        terrainSeed,
      }),
    [
      sourceBuffer,
      terrainWidth,
      terrainHeight,
      terrainStyle,
      terrainSmooth,
      terrainWaterLevel,
      terrainTrees,
      terrainStrata,
      terrainTrimSky,
      terrainSeed,
    ]
  );

  const terrainValidation = useMemo(() => validateTerrainGrid(terrainGrid), [terrainGrid]);

  const activeGrid = tab === 'terrains' ? terrainGrid : structureGrid;

  const filteredSlots = useMemo(() => {
    if (paintingSizeFilter === 'all') return PAINTING_SLOTS;
    return PAINTING_SLOTS.filter((s) => getSlotSizeKey(s) === paintingSizeFilter);
  }, [paintingSizeFilter]);

  const selectedSlot = PAINTING_SLOTS.find((s) => s.id === selectedSlotId) ?? PAINTING_SLOTS[0];
  const selectedAssignment = assignments[selectedSlot.id];

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCmd(text);
      setTimeout(() => setCopiedCmd(null), 1600);
    } catch {
      // Clipboard unavailable in restricted webview
    }
  };

  const handleUploadImage = async (file: File | undefined) => {
    if (!file) return;
    setStatusMsg(null);
    try {
      const loaded = await loadImageFile(file);
      setSourceBuffer(loaded.buffer);
      setSourcePreviewUrl(loaded.dataUrl);
      const label = file.name.replace(/\.[^.]+$/, '');
      setSourceLabel(label);
      setPackName(label);
      setStatusMsg({ kind: 'ok', text: `Loaded "${label}" for Java Edition.` });
    } catch (err) {
      setStatusMsg({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Unable to read that image.',
      });
    }
  };

  const handleUploadPaintingImage = async (file: File | undefined) => {
    if (!file) return;
    setStatusMsg(null);
    try {
      const loaded = await loadImageFile(file);
      setAssignments((prev) => ({
        ...prev,
        [selectedSlot.id]: {
          slotId: selectedSlot.id,
          imageUrl: loaded.dataUrl,
          imageLabel: file.name.replace(/\.[^.]+$/, ''),
          fit: prev[selectedSlot.id]?.fit ?? 'cover',
          style: prev[selectedSlot.id]?.style ?? 'hd',
          frame: prev[selectedSlot.id]?.frame ?? 'wood',
          matteColor: prev[selectedSlot.id]?.matteColor ?? '#12181E',
        },
      }));
      setStatusMsg({ kind: 'ok', text: `Assigned image to "${selectedSlot.name}".` });
    } catch (err) {
      setStatusMsg({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Unable to load painting image.',
      });
    }
  };

  const handleSelectGalleryItem = async (item: ResolvedGalleryItem) => {
    setStatusMsg(null);
    const loaded = await loadGalleryItemAsBuffer(item);
    if (tab === 'paintings') {
      setAssignments((prev) => ({
        ...prev,
        [selectedSlot.id]: {
          slotId: selectedSlot.id,
          imageUrl: loaded.dataUrl,
          imageLabel: item.title,
          fit: prev[selectedSlot.id]?.fit ?? 'cover',
          style: item.recommendedStyle,
          frame: prev[selectedSlot.id]?.frame ?? 'wood',
          matteColor: prev[selectedSlot.id]?.matteColor ?? '#12181E',
        },
      }));
      setStatusMsg({ kind: 'ok', text: `Assigned "${item.title}" to ${selectedSlot.name}.` });
      return;
    }

    setSourceBuffer(loaded.buffer);
    setSourcePreviewUrl(loaded.dataUrl);
    setSourceLabel(item.title);
    setPackName(item.title);
    if (tab === 'terrains' || item.assetType === 'terrain_scene') {
      setTab('terrains');
      setTerrainStyle(item.recommendedTerrainStyle ?? 'alpine');
      if (item.recommendedTerrainWaterLevel !== undefined) {
        setTerrainWaterLevel(item.recommendedTerrainWaterLevel);
      }
      if (item.recommendedTerrainTrees !== undefined) setTerrainTrees(item.recommendedTerrainTrees);
      if (item.recommendedTerrainStrata !== undefined) setTerrainStrata(item.recommendedTerrainStrata);
      if (item.recommendedTerrainTrimSky !== undefined) setTerrainTrimSky(item.recommendedTerrainTrimSky);
      if (item.recommendedTerrainSeed !== undefined) setTerrainSeed(item.recommendedTerrainSeed);
      setStatusMsg({ kind: 'ok', text: `Loaded terrain preset "${item.title}".` });
    } else {
      if (item.recommendedBuildMode !== 'terrain') {
        setBuildMode(item.recommendedBuildMode);
      }
      setWidth(Math.min(96, Math.max(16, item.recommendedWidth)));
      setDepth(Math.min(48, Math.max(1, item.recommendedDepth)));
      setStatusMsg({ kind: 'ok', text: `Loaded "${item.title}" for Java datapack export.` });
    }
  };

  const handleExportStructureOrTerrain = async (kind: 'structure' | 'terrain') => {
    setBusy(true);
    setStatusMsg(null);
    try {
      const targetGrid = kind === 'terrain' ? terrainGrid : structureGrid;
      const built = await buildJavaStructureDatapack(targetGrid, {
        name: packName || (kind === 'terrain' ? 'Hexavora Terrain' : 'Hexavora Structure'),
        namespace,
        version: javaVersion,
        kind,
      });
      setLastDatapack(built);
      triggerDownload(built.blob, built.filename);
      setStatusMsg({
        kind: 'ok',
        text: `Downloaded ${built.filename}. Drop into saves/<world>/datapacks/, run /reload then ${built.buildCommand}`,
      });
    } catch (err) {
      setStatusMsg({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Failed to build Java datapack.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleExportPaintings = async () => {
    setBusy(true);
    setStatusMsg(null);
    try {
      const built = await buildJavaPaintingResourcePack({
        name: paintingPackName || 'Hexavora Java Paintings',
        version: javaVersion,
        resolution: paintingResolution,
        assignments,
      });
      triggerDownload(built.blob, built.filename);
      setStatusMsg({
        kind: 'ok',
        text: `Downloaded ${built.filename} (${built.assignedCount} painting PNGs). Drop into .minecraft/resourcepacks/!`,
      });
    } catch (err) {
      setStatusMsg({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Failed to build Java painting resource pack.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleExportAddon = async () => {
    setBusy(true);
    setStatusMsg(null);
    try {
      const built = await buildJavaAddonDatapack(addonId, {
        namespace: addonNamespace,
        version: javaVersion,
      });
      setLastAddonPack(built);
      triggerDownload(built.blob, built.filename);
      setStatusMsg({
        kind: 'ok',
        text: `Downloaded ${built.filename}. Run /reload then ${built.buildCommand}`,
      });
    } catch (err) {
      setStatusMsg({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Failed to export Java addon datapack.',
      });
    } finally {
      setBusy(false);
    }
  };

  const activeAddonPreset = JAVA_ADDON_PRESETS.find((p) => p.id === addonId) ?? JAVA_ADDON_PRESETS[0];

  const updateSelectedPainting = (patch: Partial<PaintingAssignment>) => {
    setAssignments((prev) => {
      const existing = prev[selectedSlot.id];
      if (!existing) return prev;
      return {
        ...prev,
        [selectedSlot.id]: { ...existing, ...patch },
      };
    });
  };

  const tabs: { id: JavaTab; label: string; Icon: typeof Box }[] = [
    { id: 'structures', label: 'Structures', Icon: Box },
    { id: 'terrains', label: 'Terrains', Icon: Mountain },
    { id: 'paintings', label: 'Paintings', Icon: Paintbrush },
    { id: 'addons', label: 'Addons', Icon: Zap },
  ];

  return (
    <div className="min-h-[100dvh] lg:h-[100dvh] flex flex-col bg-[#0B0F13] text-[#F1F5F8]">
      {/* Dedicated Java Edition Top Bar */}
      <header className="h-14 shrink-0 px-3 sm:px-6 bg-[#0F1713] border-b border-[#1E3527] flex items-center justify-between gap-2 sm:gap-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <HexavoraLogo className="w-7 h-7 shrink-0" />
          <span className="font-display text-base sm:text-lg font-bold tracking-tight text-[#F1F5F8] truncate">
            Hexavora
          </span>
          <span className="hidden xs:inline-flex items-center px-2 py-0.5 rounded text-[10.5px] font-semibold tracking-wide bg-[#22C55E]/15 text-[#4ADE80] border border-[#22C55E]/40 whitespace-nowrap">
            JAVA EDITION
          </span>
        </div>

        <nav className="hidden md:flex items-center gap-1 p-1 rounded-lg bg-[#0A100D] border border-[#1E3527]">
          {tabs.map(({ id, label, Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setTab(id);
                  setStatusMsg(null);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#22C55E] text-[#05140A] font-semibold'
                    : 'text-[#97A8B8] hover:text-[#F1F5F8]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                {label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <select
            aria-label="Minecraft Java Edition version"
            value={javaVersion}
            onChange={(e) => setJavaVersion(e.target.value as JavaVersionId)}
            className="hidden sm:block px-2.5 py-1.5 rounded-md text-xs bg-[#0B120E] border border-[#223B2B] text-[#DCE6EF] focus:outline-none focus:border-[#22C55E]"
          >
            {JAVA_VERSIONS.map((v) => (
              <option key={v.id} value={v.id}>
                {v.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={onSwitchEdition}
            className="px-2.5 sm:px-3 py-1.5 rounded-md text-xs font-medium bg-[#12181E] border border-[#2A3744] text-[#DCE6EF] hover:border-[#E59A38]/60 hover:text-[#F2AD4E] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Switch Edition</span>
          </button>
        </div>
      </header>

      {/* Mobile Tab Bar */}
      <nav className="md:hidden shrink-0 px-3 py-2 bg-[#0D1410] border-b border-[#1E3527] flex items-center gap-1 overflow-x-auto">
        {tabs.map(({ id, label, Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setTab(id);
                setStatusMsg(null);
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[#22C55E] text-[#05140A] font-semibold'
                  : 'text-[#97A8B8] bg-[#12181E] border border-[#232E38]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" aria-hidden="true" />
              {label}
            </button>
          );
        })}
      </nav>

      {/* Global Status Banner */}
      {statusMsg && (
        <div
          role={statusMsg.kind === 'err' ? 'alert' : 'status'}
          className={`shrink-0 px-4 sm:px-6 py-2 text-xs border-b flex items-center justify-between gap-3 ${
            statusMsg.kind === 'err'
              ? 'bg-[#2B1518] border-[#5B272E] text-[#F89BA2]'
              : 'bg-[#0F2417] border-[#1F4A2F] text-[#86EFAC]'
          }`}
        >
          <span className="truncate">{statusMsg.text}</span>
          <button
            type="button"
            onClick={() => setStatusMsg(null)}
            className="text-current/70 hover:text-current cursor-pointer shrink-0"
          >
            ×
          </button>
        </div>
      )}

      {/* STRUCTURES & TERRAINS WORKSPACE */}
      {(tab === 'structures' || tab === 'terrains') && (
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row">
          <aside className="w-full lg:w-[360px] shrink-0 overflow-y-auto border-b lg:border-b-0 lg:border-r border-[#1F2933] bg-[#10161B] divide-y divide-[#1F2933]">
            {/* Source Image */}
            <section className="p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-sm font-semibold text-[#F1F5F8]">
                  Source Image
                </h2>
                <span className="text-[11px] text-[#4ADE80] font-mono">
                  {javaVersion}
                </span>
              </div>
              <div className="flex items-center gap-3 p-2.5 rounded-lg bg-[#0B0F13] border border-[#232E38]">
                <div className="w-16 aspect-[4/3] rounded overflow-hidden bg-[#182028] shrink-0">
                  {sourcePreviewUrl ? (
                    <img src={sourcePreviewUrl} alt={sourceLabel} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#6F8294]">
                      <ImageIcon className="w-4 h-4" />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-[#F1F5F8] truncate">{sourceLabel}</p>
                  <div className="mt-1.5 flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#4ADE80] hover:text-[#86EFAC] cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                      Upload
                    </button>
                    <button
                      type="button"
                      onClick={() => setGalleryOpen(true)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#DCE6EF] hover:text-[#4ADE80] cursor-pointer"
                    >
                      <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                      Gallery
                    </button>
                  </div>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => {
                    void handleUploadImage(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
              </div>
            </section>

            {tab === 'structures' ? (
              <section className="p-4 sm:p-5 space-y-3.5">
                <h2 className="font-display text-sm font-semibold text-[#F1F5F8]">
                  Java Structure Settings
                </h2>
                <div className="grid grid-cols-4 gap-1 p-0.5 bg-[#0B0F13] border border-[#232E38] rounded-md">
                  {(['wall', 'floor', 'relief', 'statue'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setBuildMode(m)}
                      className={`py-1.5 text-[11px] font-medium capitalize rounded transition-colors cursor-pointer ${
                        buildMode === m
                          ? 'bg-[#22C55E] text-[#05140A] font-semibold'
                          : 'text-[#97A8B8] hover:text-[#F1F5F8]'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#97A8B8]">Width</span>
                    <span className="font-mono text-[#F1F5F8]">{width} blocks</span>
                  </div>
                  <input
                    type="range"
                    min={12}
                    max={128}
                    value={width}
                    onChange={(e) => setWidth(Number(e.target.value))}
                    className="studio-slider w-full"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#97A8B8]">Depth / Height</span>
                    <span className="font-mono text-[#F1F5F8]">{depth} blocks</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={48}
                    value={depth}
                    onChange={(e) => setDepth(Number(e.target.value))}
                    className="studio-slider w-full"
                  />
                </div>

                <div className="flex items-center gap-5 pt-1">
                  <label className="inline-flex items-center gap-2 text-xs text-[#C6D4E0] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={hollow}
                      onChange={(e) => setHollow(e.target.checked)}
                      className="w-4 h-4 accent-[#22C55E]"
                    />
                    Hollow interior
                  </label>
                  <label className="inline-flex items-center gap-2 text-xs text-[#C6D4E0] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={dither}
                      onChange={(e) => setDither(e.target.checked)}
                      className="w-4 h-4 accent-[#22C55E]"
                    />
                    Dither
                  </label>
                </div>
              </section>
            ) : (
              <section className="p-4 sm:p-5 space-y-3.5">
                <h2 className="font-display text-sm font-semibold text-[#F1F5F8]">
                  Java Terrain Settings
                </h2>
                <div className="grid grid-cols-4 gap-0.5 p-0.5 bg-[#0B0F13] border border-[#232E38] rounded-md">
                  {TERRAIN_STYLE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setTerrainStyle(opt.id)}
                      title={opt.hint}
                      className={`py-1.5 text-[11px] font-medium rounded transition-colors cursor-pointer ${
                        terrainStyle === opt.id
                          ? 'bg-[#22C55E] text-[#05140A] font-semibold'
                          : 'text-[#97A8B8] hover:text-[#F1F5F8]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-[#97A8B8]">Seed</span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={0}
                      max={999999}
                      value={terrainSeed}
                      onChange={(e) => {
                        const next = Number.parseInt(e.target.value, 10);
                        setTerrainSeed(Number.isFinite(next) ? Math.max(0, Math.min(999999, next)) : 0);
                      }}
                      className="w-24 px-2 py-1 text-xs font-mono bg-[#0B0F13] border border-[#232E38] rounded-md text-[#F1F5F8]"
                    />
                    <button
                      type="button"
                      onClick={() => setTerrainSeed(Math.floor(Math.random() * 9999) + 1)}
                      className="px-2 py-1 text-[11px] font-medium rounded-md bg-[#161E26] border border-[#2A3744] text-[#DCE6EF] hover:border-[#22C55E]/60 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3 inline mr-1" />
                      Rand
                    </button>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#97A8B8]">Width</span>
                    <span className="font-mono text-[#F1F5F8]">{terrainWidth} blocks</span>
                  </div>
                  <input
                    type="range"
                    min={16}
                    max={96}
                    value={terrainWidth}
                    onChange={(e) => setTerrainWidth(Number(e.target.value))}
                    className="studio-slider w-full"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#97A8B8]">Max Height</span>
                    <span className="font-mono text-[#F1F5F8]">{terrainHeight} blocks</span>
                  </div>
                  <input
                    type="range"
                    min={12}
                    max={56}
                    value={terrainHeight}
                    onChange={(e) => setTerrainHeight(Number(e.target.value))}
                    className="studio-slider w-full"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#97A8B8]">Water Level</span>
                    <span className="font-mono text-[#F1F5F8]">
                      {terrainWaterLevel === 0 ? 'Off' : `${terrainWaterLevel}%`}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={55}
                    value={terrainWaterLevel}
                    onChange={(e) => setTerrainWaterLevel(Number(e.target.value))}
                    className="studio-slider w-full"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[#97A8B8]">Slope Smoothing</span>
                    <span className="font-mono text-[#F1F5F8]">{terrainSmooth}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={terrainSmooth}
                    onChange={(e) => setTerrainSmooth(Number(e.target.value))}
                    className="studio-slider w-full"
                  />
                </div>

                <div className="space-y-1.5 text-xs text-[#C6D4E0]">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={terrainTrees}
                      onChange={(e) => setTerrainTrees(e.target.checked)}
                      className="w-4 h-4 accent-[#22C55E]"
                    />
                    Standing trees
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={terrainTrimSky}
                      onChange={(e) => setTerrainTrimSky(e.target.checked)}
                      className="w-4 h-4 accent-[#22C55E]"
                    />
                    Trim sky horizon
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={terrainStrata}
                      onChange={(e) => setTerrainStrata(e.target.checked)}
                      className="w-4 h-4 accent-[#22C55E]"
                    />
                    Layered soil &amp; rock strata
                  </label>
                </div>

                <p className={`text-[11px] ${terrainValidation.valid ? 'text-[#86EFAC]' : 'text-[#F89BA2]'}`}>
                  {terrainValidation.valid
                    ? `Validated Java terrain · ${terrainValidation.baseCoveragePct}% grounded base`
                    : terrainValidation.errors.join(' ')}
                </p>
              </section>
            )}

            {/* Export Datapack Box */}
            <section className="p-4 sm:p-5 space-y-3">
              <h2 className="font-display text-sm font-semibold text-[#F1F5F8]">
                Export Java Datapack (.zip)
              </h2>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={packName}
                  onChange={(e) => setPackName(e.target.value)}
                  placeholder="Pack name"
                  aria-label="Pack name"
                  className="px-2.5 py-1.5 text-xs bg-[#0B0F13] border border-[#232E38] rounded-md text-[#F1F5F8]"
                />
                <input
                  type="text"
                  value={namespace}
                  onChange={(e) => setNamespace(e.target.value)}
                  placeholder="namespace"
                  aria-label="Datapack namespace"
                  className="px-2.5 py-1.5 text-xs font-mono bg-[#0B0F13] border border-[#232E38] rounded-md text-[#F1F5F8]"
                />
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={() => void handleExportStructureOrTerrain(tab === 'terrains' ? 'terrain' : 'structure')}
                className="w-full py-2.5 px-4 rounded-lg text-xs font-semibold bg-[#22C55E] text-[#05140A] hover:bg-[#4ADE80] disabled:opacity-50 inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                {busy
                  ? 'Building Datapack…'
                  : tab === 'terrains'
                  ? 'Download Terrain Datapack (.zip)'
                  : 'Download Structure Datapack (.zip)'}
              </button>

              {lastDatapack && (
                <div className="p-2.5 rounded-lg bg-[#0A130D] border border-[#1E3B28] space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#86EFAC]">
                    <span className="truncate">{lastDatapack.buildCommand}</span>
                    <button
                      type="button"
                      onClick={() => void handleCopy(lastDatapack.buildCommand)}
                      className="text-[#4ADE80] hover:text-white cursor-pointer shrink-0"
                      aria-label="Copy build command"
                    >
                      {copiedCmd === lastDatapack.buildCommand ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                  <p className="text-[10.5px] text-[#8C9FB0]">
                    {lastDatapack.commandCount.toLocaleString()} commands · {lastDatapack.chunkCount} chunk{lastDatapack.chunkCount === 1 ? '' : 's'} · Drop in <code className="text-[#C6D4E0]">saves/&lt;world&gt;/datapacks/</code>
                  </p>
                </div>
              )}
            </section>
          </aside>

          {/* Shared Interactive 3D Voxel Preview */}
          <main className="flex-1 min-h-[380px] lg:min-h-0 flex flex-col bg-[#0B0F13]">
            <div className="shrink-0 px-4 py-2 border-b border-[#1F2933] flex items-center justify-between text-xs text-[#97A8B8]">
              <span>
                Live Java 3D Preview ·{' '}
                <strong className="text-[#F1F5F8] tabular-nums">
                  {activeGrid.sizeX}×{activeGrid.sizeY}×{activeGrid.sizeZ}
                </strong>{' '}
                ({activeGrid.blockCount.toLocaleString()} blocks)
              </span>
              <span className="hidden sm:inline font-mono text-[#4ADE80]">
                Auto-maps Bedrock block IDs → Java {javaVersion}
              </span>
            </div>
            <div className="flex-1 min-h-0 relative">
              <VoxelViewport3D
                grid={activeGrid}
                showGridFloor={showGridFloor}
                onToggleGridFloor={() => setShowGridFloor((v) => !v)}
                viewMode={viewMode}
                onChangeViewMode={setViewMode}
                maxLayer={Math.min(maxLayer, Math.max(0, activeGrid.sizeY - 1))}
                onChangeMaxLayer={setMaxLayer}
                children2D={<BlueprintView2D grid={activeGrid} showGrid={showGridFloor} />}
              />
            </div>
          </main>
        </div>
      )}

      {/* JAVA PAINTINGS RESOURCE PACK WORKSPACE */}
      {tab === 'paintings' && (
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6">
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h1 className="font-display text-xl font-bold text-[#F1F5F8]">
                    Java Edition Custom Paintings
                  </h1>
                  <p className="text-xs text-[#97A8B8] mt-0.5">
                    Exports individual <code className="text-[#86EFAC]">assets/minecraft/textures/painting/&lt;name&gt;.png</code> files for Java resource packs.
                  </p>
                </div>
                <div className="flex flex-wrap gap-1">
                  {PAINTING_SIZE_FILTERS.map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setPaintingSizeFilter(f)}
                      className={`px-2.5 py-1 text-[11px] font-medium rounded-md cursor-pointer ${
                        paintingSizeFilter === f
                          ? 'bg-[#22C55E] text-[#05140A] font-semibold'
                          : 'bg-[#12181E] border border-[#232E38] text-[#97A8B8] hover:text-[#F1F5F8]'
                      }`}
                    >
                      {f === 'all' ? 'All 26' : f}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {filteredSlots.map((slot) => {
                  const assigned = assignments[slot.id];
                  const active = selectedSlotId === slot.id;
                  return (
                    <button
                      key={slot.id}
                      type="button"
                      onClick={() => setSelectedSlotId(slot.id)}
                      className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#132219] border-[#22C55E]'
                          : 'bg-[#12181E] border-[#232E38] hover:border-[#3A4A5A]'
                      }`}
                    >
                      <div
                        className="w-full aspect-[4/3] rounded-md overflow-hidden mb-2 flex items-center justify-center border border-black/30"
                        style={
                          assigned
                            ? undefined
                            : { background: `linear-gradient(135deg, ${slot.swatch[0]}, ${slot.swatch[1]})` }
                        }
                      >
                        {assigned ? (
                          <img
                            src={assigned.imageUrl}
                            alt={slot.name}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-[10px] font-mono font-semibold text-white/85 bg-black/45 px-1.5 py-0.5 rounded">
                            {slot.blocksW}×{slot.blocksH}
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-semibold text-[#F1F5F8] truncate">{slot.name}</p>
                      <p className="text-[10.5px] font-mono text-[#8C9FB0] truncate">
                        {slot.id}.png {assigned ? '· Custom' : ''}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right Inspector */}
            <aside className="p-4 sm:p-5 rounded-xl bg-[#12181E] border border-[#232E38] space-y-4 h-fit">
              <div>
                <h2 className="font-display text-base font-bold text-[#F1F5F8]">
                  {selectedSlot.name} ({selectedSlot.blocksW}×{selectedSlot.blocksH})
                </h2>
                <p className="text-[11px] font-mono text-[#86EFAC] mt-0.5">
                  assets/minecraft/textures/painting/{selectedSlot.id}.png
                </p>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => paintingFileRef.current?.click()}
                  className="flex-1 py-2 px-3 text-xs font-semibold rounded-md bg-[#22C55E] text-[#05140A] hover:bg-[#4ADE80] cursor-pointer inline-flex items-center justify-center gap-1.5"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Upload Image
                </button>
                <button
                  type="button"
                  onClick={() => setGalleryOpen(true)}
                  className="py-2 px-3 text-xs font-medium rounded-md bg-[#0E1318] border border-[#2A3744] text-[#DCE6EF] hover:border-[#22C55E]/60 cursor-pointer inline-flex items-center gap-1.5"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  Gallery
                </button>
                <input
                  ref={paintingFileRef}
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => {
                    void handleUploadPaintingImage(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
              </div>

              {selectedAssignment && (
                <div className="space-y-3 pt-2 border-t border-[#1F2933]">
                  <div className="grid grid-cols-3 gap-1">
                    {(['cover', 'contain', 'stretch'] as PaintingFitMode[]).map((fit) => (
                      <button
                        key={fit}
                        type="button"
                        onClick={() => updateSelectedPainting({ fit })}
                        className={`py-1.5 text-[11px] rounded capitalize cursor-pointer ${
                          selectedAssignment.fit === fit
                            ? 'bg-[#22C55E] text-[#05140A] font-semibold'
                            : 'bg-[#0E1318] text-[#97A8B8] border border-[#232E38]'
                        }`}
                      >
                        {fit}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    {(['hd', 'pixel'] as PaintingStyleMode[]).map((style) => (
                      <button
                        key={style}
                        type="button"
                        onClick={() => updateSelectedPainting({ style })}
                        className={`py-1.5 text-[11px] rounded uppercase cursor-pointer ${
                          selectedAssignment.style === style
                            ? 'bg-[#22C55E] text-[#05140A] font-semibold'
                            : 'bg-[#0E1318] text-[#97A8B8] border border-[#232E38]'
                        }`}
                      >
                        {style}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {(['none', 'wood', 'gold', 'obsidian'] as PaintingFrameMode[]).map((frame) => (
                      <button
                        key={frame}
                        type="button"
                        onClick={() => updateSelectedPainting({ frame })}
                        className={`py-1.5 text-[10.5px] rounded capitalize cursor-pointer ${
                          selectedAssignment.frame === frame
                            ? 'bg-[#22C55E] text-[#05140A] font-semibold'
                            : 'bg-[#0E1318] text-[#97A8B8] border border-[#232E38]'
                        }`}
                      >
                        {frame}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setAssignments((prev) => {
                        const next = { ...prev };
                        delete next[selectedSlot.id];
                        return next;
                      })
                    }
                    className="w-full py-1.5 text-xs text-[#F89BA2] bg-[#2B1518] border border-[#5B272E] rounded-md inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove Painting
                  </button>
                </div>
              )}

              <div className="space-y-2.5 pt-3 border-t border-[#1F2933]">
                <input
                  type="text"
                  value={paintingPackName}
                  onChange={(e) => setPaintingPackName(e.target.value)}
                  placeholder="Resource pack name"
                  className="w-full px-2.5 py-1.5 text-xs bg-[#0B0F13] border border-[#232E38] rounded-md text-[#F1F5F8]"
                />
                <div className="grid grid-cols-4 gap-1">
                  {PAINTING_RESOLUTIONS.map((r) => (
                    <button
                      key={r.value}
                      type="button"
                      onClick={() => setPaintingResolution(r.value)}
                      className={`py-1.5 text-[11px] rounded cursor-pointer ${
                        paintingResolution === r.value
                          ? 'bg-[#22C55E] text-[#05140A] font-semibold'
                          : 'bg-[#0E1318] text-[#97A8B8] border border-[#232E38]'
                      }`}
                    >
                      {r.value}×
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={busy || Object.keys(assignments).length === 0}
                  onClick={() => void handleExportPaintings()}
                  className="w-full py-2.5 px-4 rounded-lg text-xs font-semibold bg-[#22C55E] text-[#05140A] hover:bg-[#4ADE80] disabled:opacity-45 inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Export Resource Pack ({Object.keys(assignments).length})
                </button>
              </div>
            </aside>
          </div>
        </div>
      )}

      {/* JAVA ADDONS (DATAPACKS) WORKSPACE */}
      {tab === 'addons' && (
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6">
          <div className="max-w-5xl mx-auto space-y-6">
            <div>
              <h1 className="font-display text-2xl font-bold text-[#F1F5F8]">
                Java Edition Datapack Addons
              </h1>
              <p className="text-xs sm:text-sm text-[#97A8B8] mt-1">
                Zero-mod vanilla datapacks for Minecraft Java {javaVersion}. Drop the `.zip` into <code className="text-[#86EFAC]">saves/&lt;world&gt;/datapacks/</code> and run <code className="text-[#86EFAC]">/reload</code>.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {JAVA_ADDON_PRESETS.map((preset) => {
                const active = addonId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setAddonId(preset.id);
                      setAddonNamespace(`hx_${preset.id}`);
                    }}
                    className={`p-5 rounded-xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'bg-[#121F17] border-[#22C55E] shadow-lg'
                        : 'bg-[#12181E] border-[#232E38] hover:border-[#3A4A5A]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="font-display text-base font-bold text-[#F1F5F8]">
                        {preset.title}
                      </span>
                      <span
                        className="text-[10.5px] font-semibold px-2 py-0.5 rounded bg-black/40 border border-white/10"
                        style={{ color: preset.accentHex }}
                      >
                        {preset.tagline}
                      </span>
                    </div>
                    <p className="text-xs text-[#97A8B8] leading-relaxed mb-3">
                      {preset.description}
                    </p>
                    <ul className="space-y-1 text-xs text-[#C6D4E0]">
                      {preset.features.map((f) => (
                        <li key={f}>• {f}</li>
                      ))}
                    </ul>
                  </button>
                );
              })}
            </div>

            <div className="p-5 rounded-xl bg-[#12181E] border border-[#232E38] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-1.5 flex-1">
                <label htmlFor="java-addon-ns" className="text-xs text-[#97A8B8] block">
                  Addon Namespace ({activeAddonPreset.title})
                </label>
                <input
                  id="java-addon-ns"
                  type="text"
                  value={addonNamespace}
                  onChange={(e) => setAddonNamespace(e.target.value)}
                  className="w-full sm:w-72 px-3 py-2 text-xs font-mono bg-[#0B0F13] border border-[#232E38] rounded-md text-[#F1F5F8]"
                />
                {lastAddonPack && (
                  <p className="text-[11px] font-mono text-[#86EFAC] pt-1">
                    Last exported: {lastAddonPack.buildCommand}
                  </p>
                )}
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={() => void handleExportAddon()}
                className="px-5 py-2.5 rounded-lg text-xs font-semibold bg-[#22C55E] text-[#05140A] hover:bg-[#4ADE80] disabled:opacity-50 inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Download className="w-4 h-4" />
                {busy ? 'Generating…' : 'Download Java Addon (.zip)'}
              </button>
            </div>
          </div>
        </div>
      )}

      <GalleryModal
        open={galleryOpen}
        context={tab === 'paintings' ? 'painting' : 'structure'}
        initialCategory={tab === 'terrains' ? 'nature' : 'all'}
        onClose={() => setGalleryOpen(false)}
        onSelectItem={handleSelectGalleryItem}
      />
    </div>
  );
}
