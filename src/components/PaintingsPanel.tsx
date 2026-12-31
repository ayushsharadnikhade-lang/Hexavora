import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Download,
  Frame,
  Grid,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  buildPaintingsMcPack,
  filterPaintingSlots,
  getSlotSizeKey,
  PAINTING_BASE_ATLAS_SIZE,
  PAINTING_RESOLUTIONS,
  PAINTING_SIZE_FILTERS,
  PAINTING_SLOT_BY_ID,
  PAINTING_SLOTS,
  type PaintingAssignment,
  type PaintingFitMode,
  type PaintingFrameMode,
  type PaintingResolution,
  type PaintingSizeFilter,
  type PaintingStyleMode,
} from '../mc/paintings';
import {
  assignUniquePaintingSlugs,
  buildCustomPaintingMcAddon,
  CUSTOM_PAINTING_NAMESPACE,
  CUSTOM_PAINTING_SIZES,
  type CustomPaintingEntry,
} from '../mc/paintingAddon';
import { GAME_COMPAT_PROFILES, type GameCompatMode } from '../mc/compat';
import {
  canvasToPngBytes,
  drawPaintingIntoRect,
  loadHtmlImage,
  renderPackIconBytes,
  renderPaintingAtlasCanvas,
  renderPaintingItemIconBytes,
  renderStandalonePaintingTextureBytes,
} from '../mc/paintingRenderer';
import { GalleryModal } from './GalleryModal';
import {
  getResolvedGalleryItems,
  type ResolvedGalleryItem,
} from '../mc/galleryAssets';

interface PaintingsPanelProps {
  studioImageUrl?: string;
  studioImageLabel?: string;
  gameCompat?: GameCompatMode;
  onGameCompatChange?: (mode: GameCompatMode) => void;
}

type PaintingPackMode = 'addon' | 'replace';
type WallBackdropId = 'oak' | 'stone' | 'deepslate';

const WALL_STYLES: Record<WallBackdropId, { label: string; bg: string; pattern: string }> = {
  oak: {
    label: 'Oak Planks',
    bg: '#8C6239',
    pattern:
      'repeating-linear-gradient(0deg, rgba(58,36,16,0.38) 0px, rgba(58,36,16,0.38) 2px, transparent 2px, transparent 48px), repeating-linear-gradient(90deg, rgba(58,36,16,0.14) 0px, rgba(58,36,16,0.14) 2px, transparent 2px, transparent 96px)',
  },
  stone: {
    label: 'Stone Bricks',
    bg: '#6E7378',
    pattern:
      'repeating-linear-gradient(0deg, rgba(35,38,42,0.45) 0px, rgba(35,38,42,0.45) 2px, transparent 2px, transparent 44px), repeating-linear-gradient(90deg, rgba(35,38,42,0.28) 0px, rgba(35,38,42,0.28) 2px, transparent 2px, transparent 88px)',
  },
  deepslate: {
    label: 'Deepslate',
    bg: '#2D3136',
    pattern:
      'repeating-linear-gradient(0deg, rgba(12,14,18,0.58) 0px, rgba(12,14,18,0.58) 2px, transparent 2px, transparent 40px), repeating-linear-gradient(90deg, rgba(12,14,18,0.35) 0px, rgba(12,14,18,0.35) 2px, transparent 2px, transparent 80px)',
  },
};

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read that image file.'));
    reader.readAsDataURL(file);
  });
}

function makeEntryId(): string {
  return `cp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function PaintingsPanel({
  studioImageUrl,
  studioImageLabel = 'Studio Image',
  gameCompat = 'universal',
  onGameCompatChange,
}: PaintingsPanelProps) {
  const [packMode, setPackMode] = useState<PaintingPackMode>('addon');
  const [wallBackdrop, setWallBackdrop] = useState<WallBackdropId>('oak');
  const [resolution, setResolution] = useState<PaintingResolution>(4);
  const [packName, setPackName] = useState<string>('Hexavora Paintings');
  const [dragOver, setDragOver] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [showTileGrid, setShowTileGrid] = useState(true);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const galleryPhotoItems = useMemo(
    () => getResolvedGalleryItems().filter((item) => item.sourceKind === 'photo'),
    []
  );

  // ---- Standalone Add-on (keeps ALL 26 vanilla paintings!) ----
  const [addonEntries, setAddonEntries] = useState<CustomPaintingEntry[]>(
    (): CustomPaintingEntry[] => {
      if (!studioImageUrl) return [];
      return [
        {
          id: 'cp_initial',
          name: studioImageLabel || 'Castle Crest',
          blocksW: 2,
          blocksH: 2,
          imageUrl: studioImageUrl,
          imageLabel: studioImageLabel || 'Castle Crest',
          fit: 'cover',
          style: 'hd',
          frame: 'wood',
          matteColor: '#1A1614',
        },
      ];
    }
  );
  const [selectedAddonId, setSelectedAddonId] = useState<string>('cp_initial');

  // ---- Classic 26 Replacement Atlas (kz.png) ----
  const [selectedSlotId, setSelectedSlotId] = useState<string>('donkey_kong');
  const [sizeFilter, setSizeFilter] = useState<PaintingSizeFilter>('all');
  const [replaceViewMode, setReplaceViewMode] = useState<'wall' | 'atlas'>('wall');
  const [assignments, setAssignments] = useState<Record<string, PaintingAssignment>>(
    (): Record<string, PaintingAssignment> => {
      if (!studioImageUrl) return {};
      return {
        donkey_kong: {
          slotId: 'donkey_kong',
          imageUrl: studioImageUrl,
          imageLabel: studioImageLabel,
          fit: 'cover',
          style: 'hd',
          frame: 'wood',
          matteColor: '#1A1614',
        },
      };
    }
  );

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const addNewFileInputRef = useRef<HTMLInputElement | null>(null);
  const wallCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const atlasCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const selectedAddon =
    addonEntries.find((e) => e.id === selectedAddonId) ?? addonEntries[0] ?? null;
  const addonSlugMap = useMemo(() => assignUniquePaintingSlugs(addonEntries), [addonEntries]);

  const selectedSlot = PAINTING_SLOT_BY_ID[selectedSlotId] ?? PAINTING_SLOTS[0];
  const currentAssignment = assignments[selectedSlot.id];
  const filteredSlots = useMemo(() => filterPaintingSlots(sizeFilter), [sizeFilter]);
  const assignedCount = Object.keys(assignments).length;
  const atlasSizePx = PAINTING_BASE_ATLAS_SIZE * resolution;
  const tilePx = 16 * resolution;

  // Shared helpers
  const updateSelectedAddon = (patch: Partial<CustomPaintingEntry>) => {
    if (!selectedAddon) return;
    setAddonEntries((prev) =>
      prev.map((item) => (item.id === selectedAddon.id ? { ...item, ...patch } : item))
    );
  };

  const handleAddNewPaintingFile = async (file: File | undefined) => {
    if (!file) return;
    setUploadError(null);
    if (!file.type.startsWith('image/')) {
      setUploadError('Please choose a PNG, JPG, WebP, or GIF image file.');
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const label = file.name.replace(/\.[^.]+$/, '').slice(0, 32) || `Painting ${addonEntries.length + 1}`;
      const newEntry: CustomPaintingEntry = {
        id: makeEntryId(),
        name: label,
        blocksW: 2,
        blocksH: 2,
        imageUrl: dataUrl,
        imageLabel: label,
        fit: 'cover',
        style: 'hd',
        frame: 'wood',
        matteColor: '#1A1614',
      };
      setAddonEntries((prev) => [...prev, newEntry]);
      setSelectedAddonId(newEntry.id);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to load image.');
    }
  };

  const handleAddFromStudioImage = () => {
    if (!studioImageUrl) return;
    const label = studioImageLabel || `Painting ${addonEntries.length + 1}`;
    const newEntry: CustomPaintingEntry = {
      id: makeEntryId(),
      name: addonEntries.length === 0 ? label : `${label} ${addonEntries.length + 1}`,
      blocksW: 2,
      blocksH: 2,
      imageUrl: studioImageUrl,
      imageLabel: label,
      fit: 'cover',
      style: 'hd',
      frame: 'wood',
      matteColor: '#1A1614',
    };
    setAddonEntries((prev) => [...prev, newEntry]);
    setSelectedAddonId(newEntry.id);
  };

  const handleSelectGalleryItem = (item: ResolvedGalleryItem) => {
    setUploadError(null);
    if (packMode === 'addon') {
      const newEntry: CustomPaintingEntry = {
        id: makeEntryId(),
        name: item.title.slice(0, 32),
        blocksW: item.recommendedPaintingW,
        blocksH: item.recommendedPaintingH,
        imageUrl: item.imageUrl,
        imageLabel: item.title,
        fit: 'cover',
        style: item.recommendedStyle,
        frame: 'wood',
        matteColor: '#1A1614',
      };
      setAddonEntries((prev) => [...prev, newEntry]);
      setSelectedAddonId(newEntry.id);
    } else {
      setAssignments((prev) => {
        const existing = prev[selectedSlot.id];
        return {
          ...prev,
          [selectedSlot.id]: {
            slotId: selectedSlot.id,
            imageUrl: item.imageUrl,
            imageLabel: item.title,
            fit: existing?.fit ?? 'cover',
            style: item.recommendedStyle,
            frame: existing?.frame ?? 'wood',
            matteColor: existing?.matteColor ?? '#1A1614',
          },
        };
      });
    }
  };

  const handleDeleteAddon = (id: string) => {
    const next = addonEntries.filter((item) => item.id !== id);
    setAddonEntries(next);
    if (selectedAddonId === id) {
      setSelectedAddonId(next[0]?.id ?? '');
    }
  };

  const updateCurrentAssignment = (patch: Partial<PaintingAssignment>) => {
    setAssignments((prev) => {
      const existing = prev[selectedSlot.id];
      if (!existing) return prev;
      return {
        ...prev,
        [selectedSlot.id]: { ...existing, ...patch },
      };
    });
  };

  const assignPhotoToSlot = (slotId: string, imageUrl: string, imageLabel: string) => {
    setAssignments((prev) => {
      const existing = prev[slotId];
      return {
        ...prev,
        [slotId]: {
          slotId,
          imageUrl,
          imageLabel,
          fit: existing?.fit ?? 'cover',
          style: existing?.style ?? 'hd',
          frame: existing?.frame ?? 'wood',
          matteColor: existing?.matteColor ?? '#1A1614',
        },
      };
    });
  };

  const handleReplaceImportFile = async (file: File | undefined) => {
    if (!file) return;
    setUploadError(null);
    if (!file.type.startsWith('image/')) {
      setUploadError('Please choose a PNG, JPG, WebP, or GIF image file.');
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const label = file.name.replace(/\.[^.]+$/, '').slice(0, 32) || 'Custom Photo';
      if (packMode === 'addon') {
        if (selectedAddon) {
          updateSelectedAddon({ imageUrl: dataUrl, imageLabel: label });
        } else {
          const newEntry: CustomPaintingEntry = {
            id: makeEntryId(),
            name: label,
            blocksW: 2,
            blocksH: 2,
            imageUrl: dataUrl,
            imageLabel: label,
            fit: 'cover',
            style: 'hd',
            frame: 'wood',
            matteColor: '#1A1614',
          };
          setAddonEntries([newEntry]);
          setSelectedAddonId(newEntry.id);
        }
      } else {
        assignPhotoToSlot(selectedSlot.id, dataUrl, label);
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to load image.');
    }
  };

  const handleApplyToAll = () => {
    const source =
      currentAssignment ??
      (studioImageUrl
        ? {
            slotId: selectedSlot.id,
            imageUrl: studioImageUrl,
            imageLabel: studioImageLabel,
            fit: 'cover' as PaintingFitMode,
            style: 'hd' as PaintingStyleMode,
            frame: 'wood' as PaintingFrameMode,
            matteColor: '#1A1614',
          }
        : null);
    if (!source) return;
    const next: Record<string, PaintingAssignment> = {};
    for (const slot of PAINTING_SLOTS) {
      next[slot.id] = { ...source, slotId: slot.id };
    }
    setAssignments(next);
  };

  const handleRemoveSlot = (slotId: string) => {
    setAssignments((prev) => {
      const next = { ...prev };
      delete next[slotId];
      return next;
    });
  };

  // Render Wall Preview (for both Add-on and Replace modes)
  const activeWallW = packMode === 'addon' ? (selectedAddon?.blocksW ?? 2) : selectedSlot.blocksW;
  const activeWallH = packMode === 'addon' ? (selectedAddon?.blocksH ?? 2) : selectedSlot.blocksH;
  const activeWallLabel =
    packMode === 'addon' ? (selectedAddon?.name || 'New Painting') : selectedSlot.name;
  const activeWallVisual = packMode === 'addon' ? selectedAddon : currentAssignment;

  useEffect(() => {
    if (packMode === 'replace' && replaceViewMode !== 'wall') return;
    const canvas = wallCanvasRef.current;
    if (!canvas) return;
    const previewUnit = 96;
    const w = activeWallW * previewUnit;
    const h = activeWallH * previewUnit;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let cancelled = false;
    if (!activeWallVisual) {
      const swatch = packMode === 'replace' ? selectedSlot.swatch : ['#28323C', '#1A222A'];
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, swatch[0]);
      grad.addColorStop(1, swatch[1]);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#3B2818';
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, w - 10, h - 10);
      ctx.fillStyle = 'rgba(255,255,255,0.88)';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(activeWallLabel, w / 2, h / 2 - 12);
      ctx.font = '13px monospace';
      ctx.fillStyle = 'rgba(255,255,255,0.72)';
      ctx.fillText(`${activeWallW}×${activeWallH} blocks · Drop photo`, w / 2, h / 2 + 14);
      return;
    }

    loadHtmlImage(activeWallVisual.imageUrl)
      .then((img) => {
        if (cancelled) return;
        ctx.clearRect(0, 0, w, h);
        const scale = Math.max(1, previewUnit / 16);
        drawPaintingIntoRect(
          ctx,
          img,
          0,
          0,
          w,
          h,
          {
            slotId: activeWallLabel,
            imageUrl: activeWallVisual.imageUrl,
            imageLabel: activeWallVisual.imageLabel,
            fit: activeWallVisual.fit,
            style: activeWallVisual.style,
            frame: activeWallVisual.frame,
            matteColor: activeWallVisual.matteColor,
          },
          scale
        );

        // Subtle tile seams preview for multi-block standalone paintings
        if (packMode === 'addon' && showTileGrid && (activeWallW > 1 || activeWallH > 1)) {
          ctx.save();
          ctx.strokeStyle = 'rgba(255,255,255,0.34)';
          ctx.setLineDash([5, 5]);
          ctx.lineWidth = 1.5;
          for (let c = 1; c < activeWallW; c++) {
            ctx.beginPath();
            ctx.moveTo(c * previewUnit, 0);
            ctx.lineTo(c * previewUnit, h);
            ctx.stroke();
          }
          for (let r = 1; r < activeWallH; r++) {
            ctx.beginPath();
            ctx.moveTo(0, r * previewUnit);
            ctx.lineTo(w, r * previewUnit);
            ctx.stroke();
          }
          ctx.restore();
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [
    packMode,
    replaceViewMode,
    activeWallW,
    activeWallH,
    activeWallLabel,
    activeWallVisual,
    selectedSlot.swatch,
    showTileGrid,
  ]);

  // Render interactive kz.png Atlas in Replace mode
  useEffect(() => {
    if (packMode !== 'replace' || replaceViewMode !== 'atlas') return;
    const target = atlasCanvasRef.current;
    if (!target) return;
    let cancelled = false;

    renderPaintingAtlasCanvas(assignments, 2, true).then((srcCanvas) => {
      if (cancelled) return;
      target.width = srcCanvas.width;
      target.height = srcCanvas.height;
      const ctx = target.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(srcCanvas, 0, 0);

      for (const slot of PAINTING_SLOTS) {
        const x = slot.x * 2;
        const y = slot.y * 2;
        const w = slot.w * 2;
        const h = slot.h * 2;
        const isSelected = slot.id === selectedSlotId;
        const isAssigned = Boolean(assignments[slot.id]);
        if (isSelected) {
          ctx.strokeStyle = '#E59A38';
          ctx.lineWidth = 4;
          ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);
        } else if (isAssigned) {
          ctx.strokeStyle = '#22C55E';
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
        }
      }
    }).catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [packMode, replaceViewMode, assignments, selectedSlotId]);

  const handleAtlasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = atlasCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const ax = ((e.clientX - rect.left) / rect.width) * PAINTING_BASE_ATLAS_SIZE;
    const ay = ((e.clientY - rect.top) / rect.height) * PAINTING_BASE_ATLAS_SIZE;
    const hit = PAINTING_SLOTS.find(
      (s) => ax >= s.x && ax <= s.x + s.w && ay >= s.y && ay <= s.y + s.h
    );
    if (hit) setSelectedSlotId(hit.id);
  };

  const triggerDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleExportAddon = async () => {
    if (addonEntries.length === 0) return;
    setExporting(true);
    setExportNotice(null);
    setUploadError(null);
    try {
      const assets = await Promise.all(
        addonEntries.map(async (entry) => {
          const [textureBytes, iconBytes] = await Promise.all([
            renderStandalonePaintingTextureBytes(entry, resolution),
            renderPaintingItemIconBytes(entry),
          ]);
          return {
            entryId: entry.id,
            textureBytes,
            iconBytes,
          };
        })
      );

      const iconBytes = await renderPackIconBytes(
        selectedAddon?.imageUrl ?? addonEntries[0]?.imageUrl,
        packName
      );

      const addon = await buildCustomPaintingMcAddon({
        packName,
        resolution,
        entries: addonEntries,
        assets,
        iconBytes,
        compat: gameCompat,
      });

      triggerDownload(addon.blob, addon.filename);
      const firstCmd = addon.commands[0];
      const tip = firstCmd?.giveCommand
        ? `Grab via Creative → Items or ${firstCmd.giveCommand}`
        : 'Grab via Creative → Items.';
      setExportNotice(
        `Downloaded ${addon.filename} (${addon.paintingCount} standalone painting${addon.paintingCount === 1 ? '' : 's'}, 0 replaced). ${tip}`
      );
      window.setTimeout(() => setExportNotice(null), 8000);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Could not build the paintings add-on. Please try again.'
      );
    } finally {
      setExporting(false);
    }
  };

  const handleExportReplacePack = async () => {
    if (assignedCount === 0) return;
    setExporting(true);
    setExportNotice(null);
    setUploadError(null);
    try {
      const atlasCanvas = await renderPaintingAtlasCanvas(assignments, resolution, true);
      const kzBytes = await canvasToPngBytes(atlasCanvas);
      const featured = currentAssignment?.imageUrl ?? Object.values(assignments)[0]?.imageUrl;
      const iconBytes = await renderPackIconBytes(featured, packName);
      const pack = await buildPaintingsMcPack(kzBytes, {
        name: packName,
        resolution,
        assignedCount,
        iconBytes,
        compat: gameCompat,
      });

      triggerDownload(pack.blob, pack.filename);
      setExportNotice(`Downloaded ${pack.filename} (${pack.atlasSize}×${pack.atlasSize} px)`);
      window.setTimeout(() => setExportNotice(null), 5000);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Could not build the paintings pack. Please try again.'
      );
    } finally {
      setExporting(false);
    }
  };

  const wallStyle = WALL_STYLES[wallBackdrop];
  const activeStyleItem = packMode === 'addon' ? selectedAddon : currentAssignment;
  const selectedAddonSlug = selectedAddon ? addonSlugMap.get(selectedAddon.id) : undefined;
  const selectedAddonCommand =
    selectedAddon && selectedAddonSlug
      ? `/give @s ${CUSTOM_PAINTING_NAMESPACE}:${selectedAddonSlug}`
      : '';

  return (
    <div className="flex-1 flex flex-col-reverse lg:flex-row min-h-0">
      {/* Left Paintings Inspector Rail */}
      <aside
        aria-label="Custom paintings pack settings"
        className="w-full lg:w-[376px] shrink-0 bg-[#12181E] lg:border-r border-t lg:border-t-0 border-[#232E38] lg:overflow-y-auto pb-20 lg:pb-0"
      >
        <div className="divide-y divide-[#1F2933]">
          {/* Mode Switcher: Keep All 26 vs Replace Classic 26 */}
          <section className="p-3.5 space-y-2 bg-[#0E1318]">
            <div className="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-[#12181E] border border-[#232E38]">
              <button
                type="button"
                aria-pressed={packMode === 'addon'}
                onClick={() => {
                  setPackMode('addon');
                  setExportNotice(null);
                }}
                className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  packMode === 'addon'
                    ? 'bg-[#E59A38] text-[#141008]'
                    : 'text-[#97A8B8] hover:text-[#F1F5F8]'
                }`}
              >
                Add New (Keep 26)
              </button>
              <button
                type="button"
                aria-pressed={packMode === 'replace'}
                onClick={() => {
                  setPackMode('replace');
                  setExportNotice(null);
                }}
                className={`py-1.5 px-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  packMode === 'replace'
                    ? 'bg-[#E59A38] text-[#141008]'
                    : 'text-[#97A8B8] hover:text-[#F1F5F8]'
                }`}
              >
                Replace Classic 26
              </button>
            </div>
            <p className="text-[10.5px] text-[#97A8B8] leading-snug">
              {packMode === 'addon'
                ? 'Adds real 1-item wall paintings as a .mcaddon — tap any wall to hang facing you, punch once to break. All 26 classic paintings stay untouched.'
                : 'Swaps classic painting slots inside textures/painting/kz.png as a .mcpack (best for Crafting & Building).'}
            </p>
          </section>

          {packMode === 'addon' ? (
            <>
              {/* Add-on Gallery List */}
              <section className="p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-display text-sm font-semibold text-[#F1F5F8]">
                    New paintings ({addonEntries.length})
                  </h2>
                  <button
                    type="button"
                    onClick={() => addNewFileInputRef.current?.click()}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md bg-[#E59A38] text-[#141008] hover:bg-[#F2AD4E] transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    Add photo
                  </button>
                  <input
                    ref={addNewFileInputRef}
                    type="file"
                    accept="image/*"
                    aria-label="Add new custom painting photo"
                    className="sr-only"
                    onChange={(e) => {
                      void handleAddNewPaintingFile(e.target.files?.[0]);
                      e.target.value = '';
                    }}
                  />
                </div>

                {addonEntries.length === 0 ? (
                  <div className="p-3 rounded-lg border border-dashed border-[#334250] bg-[#0E1318] text-center space-y-2">
                    <p className="text-xs text-[#97A8B8]">
                      Add as many custom paintings as you want — none replace the classic 26.
                    </p>
                    <div className="flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => addNewFileInputRef.current?.click()}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#E59A38] hover:text-[#F2AD4E] cursor-pointer"
                      >
                        <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                        Upload photo
                      </button>
                      {studioImageUrl && (
                        <button
                          type="button"
                          onClick={handleAddFromStudioImage}
                          className="text-xs text-[#97A8B8] hover:text-[#F1F5F8] cursor-pointer"
                        >
                          Use Studio image
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-1.5 max-h-[168px] overflow-y-auto pr-0.5">
                    {addonEntries.map((item) => {
                      const active = item.id === selectedAddon?.id;
                      return (
                        <div
                          key={item.id}
                          className={`flex items-center gap-1.5 pr-1.5 rounded-md border transition-colors ${
                            active
                              ? 'bg-[#E59A38]/15 border-[#E59A38] text-[#F1F5F8]'
                              : 'bg-[#0E1318] border-[#232E38] text-[#C6D4E0] hover:border-[#3A4A5A]'
                          }`}
                        >
                          <button
                            type="button"
                            aria-pressed={active}
                            onClick={() => setSelectedAddonId(item.id)}
                            className="flex items-center gap-2.5 flex-1 min-w-0 px-2 py-1.5 text-left cursor-pointer"
                          >
                            <img
                              src={item.imageUrl}
                              alt={item.name}
                              className="w-9 h-9 rounded object-cover border border-white/10 shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-medium truncate">{item.name}</div>
                              <div className="text-[10px] font-mono text-[#7E92A4]">
                                1 item · {item.blocksW}×{item.blocksH} blocks
                              </div>
                            </div>
                          </button>
                          <button
                            type="button"
                            aria-label={`Remove ${item.name}`}
                            onClick={() => handleDeleteAddon(item.id)}
                            className="p-1.5 text-[#7E92A4] hover:text-[#F07178] cursor-pointer shrink-0 rounded"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {studioImageUrl && addonEntries.length > 0 && (
                  <button
                    type="button"
                    onClick={handleAddFromStudioImage}
                    className="w-full py-1 px-2 text-[11px] font-medium rounded-md border border-[#2A3744] bg-[#0E1318] text-[#97A8B8] hover:text-[#F1F5F8] hover:border-[#E59A38]/50 transition-colors cursor-pointer"
                  >
                    + Duplicate Studio image as new painting
                  </button>
                )}

                <div className="pt-1">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-[11px] text-[#8C9FB0]">Inbuilt gallery</span>
                    <button
                      type="button"
                      onClick={() => setGalleryOpen(true)}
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
                        onClick={() => handleSelectGalleryItem(item)}
                        title={`Add ${item.title} (${item.recommendedPaintingW}×${item.recommendedPaintingH})`}
                        className="group flex flex-col items-center gap-1 p-1 rounded-md border border-[#232E38] bg-[#0E1318] hover:border-[#E59A38]/60 transition-colors cursor-pointer"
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
              </section>

              {/* Selected Add-on Painting Editor */}
              {selectedAddon && (
                <section className="p-4 space-y-3">
                  <div>
                    <label
                      htmlFor="addon-painting-name"
                      className="block text-[11px] text-[#97A8B8] mb-1"
                    >
                      Painting name
                    </label>
                    <input
                      id="addon-painting-name"
                      type="text"
                      maxLength={32}
                      value={selectedAddon.name}
                      onChange={(e) => updateSelectedAddon({ name: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-xs bg-[#0E1318] border border-[#26323D] rounded-md text-[#F1F5F8] focus:outline-none focus:ring-2 focus:ring-[#E59A38]/35 focus:border-[#E59A38]"
                    />
                  </div>

                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOver(true);
                    }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragOver(false);
                      void handleReplaceImportFile(e.dataTransfer.files?.[0]);
                    }}
                    className={`p-2.5 rounded-lg border border-dashed flex items-center justify-between gap-2 transition-colors ${
                      dragOver
                        ? 'border-[#E59A38] bg-[#E59A38]/12'
                        : 'border-[#334250] bg-[#0E1318]'
                    }`}
                  >
                    <span className="text-[11px] text-[#97A8B8] truncate">
                      Photo: <span className="text-[#F1F5F8]">{selectedAddon.imageLabel}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="shrink-0 inline-flex items-center gap-1 text-[11px] font-medium text-[#E59A38] hover:text-[#F2AD4E] cursor-pointer"
                    >
                      <Upload className="w-3 h-3" aria-hidden="true" />
                      Swap
                    </button>
                  </div>

                  <div>
                    <div className="text-[11px] text-[#97A8B8] mb-1.5">Wall size (blocks)</div>
                    <div className="grid grid-cols-4 gap-1">
                      {CUSTOM_PAINTING_SIZES.map((sz) => {
                        const active =
                          selectedAddon.blocksW === sz.w && selectedAddon.blocksH === sz.h;
                        return (
                          <button
                            key={sz.label}
                            type="button"
                            aria-pressed={active}
                            onClick={() =>
                              updateSelectedAddon({ blocksW: sz.w, blocksH: sz.h })
                            }
                            className={`py-1.5 text-[11px] font-mono rounded-md border transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#E59A38]/18 border-[#E59A38]/60 text-[#F2AD4E]'
                                : 'bg-[#0E1318] border-[#232E38] text-[#8C9FB0] hover:text-[#F1F5F8]'
                            }`}
                          >
                            {sz.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </section>
              )}
            </>
          ) : (
            <>
              {/* Classic 26 Slot Photo Upload */}
              <section className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-sm font-semibold text-[#F1F5F8]">
                    Photo for {selectedSlot.name}
                  </h2>
                  <span className="text-[11px] font-mono text-[#E59A38] tabular-nums">
                    {selectedSlot.blocksW}×{selectedSlot.blocksH} blocks
                  </span>
                </div>

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOver(false);
                    void handleReplaceImportFile(e.dataTransfer.files?.[0]);
                  }}
                  className={`p-3 rounded-lg border border-dashed transition-colors ${
                    dragOver
                      ? 'border-[#E59A38] bg-[#E59A38]/12'
                      : 'border-[#334250] bg-[#0E1318]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-md bg-[#182028] border border-[#26323D] overflow-hidden shrink-0 flex items-center justify-center">
                      {currentAssignment ? (
                        <img
                          src={currentAssignment.imageUrl}
                          alt={currentAssignment.imageLabel}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <ImageIcon className="w-5 h-5 text-[#64748B]" aria-hidden="true" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-[#F1F5F8] truncate">
                        {currentAssignment ? currentAssignment.imageLabel : 'No photo assigned'}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#E59A38] hover:text-[#F2AD4E] cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                          Import photo
                        </button>
                        <button
                          type="button"
                          onClick={() => setGalleryOpen(true)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#DCE6EF] hover:text-[#F2AD4E] cursor-pointer"
                        >
                          <LayoutGrid className="w-3 h-3 text-[#E59A38]" aria-hidden="true" />
                          Gallery
                        </button>
                        {studioImageUrl && (
                          <button
                            type="button"
                            onClick={() =>
                              assignPhotoToSlot(selectedSlot.id, studioImageUrl, studioImageLabel)
                            }
                            className="text-[11px] text-[#97A8B8] hover:text-[#F1F5F8] cursor-pointer"
                          >
                            Use Studio image
                          </button>
                        )}
                        {currentAssignment && (
                          <button
                            type="button"
                            aria-label={`Clear ${selectedSlot.name}`}
                            onClick={() => handleRemoveSlot(selectedSlot.id)}
                            className="p-0.5 text-[#7E92A4] hover:text-[#F07178] cursor-pointer ml-auto"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleApplyToAll}
                  disabled={!currentAssignment && !studioImageUrl}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-3 text-xs font-medium rounded-md border border-[#2A3744] bg-[#0E1318] text-[#DCE6EF] hover:border-[#E59A38]/60 hover:text-[#F2AD4E] disabled:opacity-45 transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#E59A38]" aria-hidden="true" />
                  Fill all 26 painting slots with this photo
                </button>
              </section>
            </>
          )}

          {/* Hidden shared photo swap file input */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            aria-label="Import painting photo"
            className="sr-only"
            onChange={(e) => {
              void handleReplaceImportFile(e.target.files?.[0]);
              e.target.value = '';
            }}
          />

          {uploadError && (
            <div className="px-4 py-2">
              <p role="alert" className="text-xs text-[#F07178]">
                {uploadError}
              </p>
            </div>
          )}

          {/* Shared Style Controls (Fit, Art Style, Frame Border) */}
          {activeStyleItem && (
            <section className="p-4 space-y-3">
              <div>
                <div className="text-[11px] text-[#97A8B8] mb-1.5">Photo fit</div>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      ['cover', 'Crop Fill'],
                      ['contain', 'Fit Inside'],
                      ['stretch', 'Stretch'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={activeStyleItem.fit === id}
                      onClick={() =>
                        packMode === 'addon'
                          ? updateSelectedAddon({ fit: id as PaintingFitMode })
                          : updateCurrentAssignment({ fit: id as PaintingFitMode })
                      }
                      className={`py-1.5 text-[11px] font-medium rounded-md border transition-colors cursor-pointer ${
                        activeStyleItem.fit === id
                          ? 'bg-[#E59A38]/18 border-[#E59A38]/60 text-[#F2AD4E]'
                          : 'bg-[#0E1318] border-[#232E38] text-[#8C9FB0] hover:text-[#F1F5F8]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[11px] text-[#97A8B8] mb-1.5">Art style</div>
                <div className="grid grid-cols-2 gap-1">
                  {(
                    [
                      ['hd', 'Crisp HD Photo'],
                      ['pixel', 'Minecraft Pixel Art'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={activeStyleItem.style === id}
                      onClick={() =>
                        packMode === 'addon'
                          ? updateSelectedAddon({ style: id as PaintingStyleMode })
                          : updateCurrentAssignment({ style: id as PaintingStyleMode })
                      }
                      className={`py-1.5 text-[11px] font-medium rounded-md border transition-colors cursor-pointer ${
                        activeStyleItem.style === id
                          ? 'bg-[#E59A38]/18 border-[#E59A38]/60 text-[#F2AD4E]'
                          : 'bg-[#0E1318] border-[#232E38] text-[#8C9FB0] hover:text-[#F1F5F8]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[11px] text-[#97A8B8] mb-1.5 flex items-center gap-1">
                  <Frame className="w-3 h-3" aria-hidden="true" />
                  Frame border
                </div>
                <div className="grid grid-cols-4 gap-1">
                  {(
                    [
                      ['none', 'None'],
                      ['wood', 'Oak'],
                      ['gold', 'Gold'],
                      ['obsidian', 'Void'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={activeStyleItem.frame === id}
                      onClick={() =>
                        packMode === 'addon'
                          ? updateSelectedAddon({ frame: id as PaintingFrameMode })
                          : updateCurrentAssignment({ frame: id as PaintingFrameMode })
                      }
                      className={`py-1.5 text-[11px] font-medium rounded-md border transition-colors cursor-pointer ${
                        activeStyleItem.frame === id
                          ? 'bg-[#E59A38]/18 border-[#E59A38]/60 text-[#F2AD4E]'
                          : 'bg-[#0E1318] border-[#232E38] text-[#8C9FB0] hover:text-[#F1F5F8]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* Classic 26 Slots Picker (only in Replace mode) */}
          {packMode === 'replace' && (
            <section className="p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-sm font-semibold text-[#F1F5F8]">
                  Painting slots
                </h2>
                <span className="text-[11px] font-mono text-[#7E92A4] tabular-nums">
                  {assignedCount}/26 custom
                </span>
              </div>

              <div className="flex flex-wrap gap-1">
                {PAINTING_SIZE_FILTERS.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    aria-pressed={sizeFilter === sz}
                    onClick={() => setSizeFilter(sz)}
                    className={`px-2 py-0.5 text-[10px] font-mono uppercase rounded border transition-colors cursor-pointer ${
                      sizeFilter === sz
                        ? 'bg-[#1F2B36] border-[#E59A38]/60 text-[#F2AD4E]'
                        : 'bg-[#0E1318] border-[#232E38] text-[#8C9FB0] hover:text-[#F1F5F8]'
                    }`}
                  >
                    {sz === 'all' ? 'All' : sz.replace('x', '×')}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-1.5 max-h-[210px] overflow-y-auto pr-0.5">
                {filteredSlots.map((slot) => {
                  const active = slot.id === selectedSlotId;
                  const assigned = Boolean(assignments[slot.id]);
                  return (
                    <button
                      key={slot.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSelectedSlotId(slot.id)}
                      className={`flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-md border text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#E59A38]/15 border-[#E59A38] text-[#F1F5F8]'
                          : 'bg-[#0E1318] border-[#232E38] text-[#C6D4E0] hover:border-[#3A4A5A]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-[11px] font-medium truncate">{slot.name}</div>
                        <div className="text-[10px] font-mono text-[#7E92A4]">
                          {getSlotSizeKey(slot).replace('x', '×')}
                        </div>
                      </div>
                      {assigned ? (
                        <Check className="w-3.5 h-3.5 text-[#4ADE80] shrink-0" aria-hidden="true" />
                      ) : (
                        <span
                          className="w-3 h-3 rounded-sm border border-white/15 shrink-0"
                          style={{
                            background: `linear-gradient(135deg, ${slot.swatch[0]}, ${slot.swatch[1]})`,
                          }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Export Pack / Add-on */}
          <section className="p-4 space-y-3">
            <div>
              <label htmlFor="painting-pack-name" className="block text-[11px] text-[#97A8B8] mb-1">
                {packMode === 'addon' ? 'Add-on name' : 'Resource pack name'}
              </label>
              <input
                id="painting-pack-name"
                type="text"
                maxLength={48}
                value={packName}
                onChange={(e) => setPackName(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs bg-[#0E1318] border border-[#26323D] rounded-md text-[#F1F5F8] focus:outline-none focus:ring-2 focus:ring-[#E59A38]/35 focus:border-[#E59A38]"
              />
            </div>

            <div>
              <div className="text-[11px] text-[#97A8B8] mb-1.5">Texture sharpness</div>
              <div className="grid grid-cols-4 gap-1">
                {PAINTING_RESOLUTIONS.map((r) => (
                  <button
                    key={r.value}
                    type="button"
                    aria-pressed={resolution === r.value}
                    onClick={() => setResolution(r.value)}
                    className={`py-1.5 text-[10px] font-medium rounded-md border transition-colors cursor-pointer ${
                      resolution === r.value
                        ? 'bg-[#E59A38]/18 border-[#E59A38]/60 text-[#F2AD4E]'
                        : 'bg-[#0E1318] border-[#232E38] text-[#8C9FB0] hover:text-[#F1F5F8]'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>

            {onGameCompatChange && (
              <div>
                <div className="text-[11px] text-[#97A8B8] mb-1.5">Target game</div>
                <div className="grid grid-cols-2 gap-1">
                  {(['universal', 'bedrock121'] as const).map((id) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={gameCompat === id}
                      onClick={() => onGameCompatChange(id)}
                      className={`py-1.5 text-[10.5px] font-medium rounded-md border transition-colors cursor-pointer ${
                        gameCompat === id
                          ? 'bg-[#E59A38]/18 border-[#E59A38]/60 text-[#F2AD4E]'
                          : 'bg-[#0E1318] border-[#232E38] text-[#8C9FB0] hover:text-[#F1F5F8]'
                      }`}
                    >
                      {GAME_COMPAT_PROFILES[id].shortLabel}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <button
              type="button"
              disabled={
                exporting || (packMode === 'addon' ? addonEntries.length === 0 : assignedCount === 0)
              }
              onClick={() =>
                void (packMode === 'addon' ? handleExportAddon() : handleExportReplacePack())
              }
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#141008] bg-[#E59A38] rounded-lg hover:bg-[#F2AD4E] disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              {exporting
                ? packMode === 'addon'
                  ? 'Packing .mcaddon…'
                  : 'Packing .mcpack…'
                : packMode === 'addon'
                  ? 'Export Add-on .mcaddon'
                  : 'Export Paintings .mcpack'}
            </button>

            {exportNotice && (
              <p className="text-[11px] text-[#4ADE80] leading-snug">{exportNotice}</p>
            )}

            <p className="text-[10px] text-[#7E92A4] leading-relaxed">
              {packMode === 'addon' ? (
                <>
                  Creates {addonEntries.length} standalone painting
                  {addonEntries.length === 1 ? '' : 's'} (1 item each, seamless{' '}
                  {tilePx}×{tilePx}px per block, no experimental toggles) inside a linked BP+RP{' '}
                  <span className="font-mono">.mcaddon</span>. All 26 classic paintings stay
                  untouched.
                </>
              ) : (
                <>
                  Exports a Minecraft Bedrock Resource Pack (<span className="font-mono">kz.png</span>{' '}
                  at {atlasSizePx}×{atlasSizePx}px). Activate under Global Resources or World
                  Resource Packs.
                </>
              )}
            </p>
          </section>
        </div>
      </aside>

      {/* Right Main Wall / Atlas Preview */}
      <main className="shrink-0 w-full min-w-0 h-[360px] sm:h-[460px] lg:flex-1 lg:h-full relative overflow-hidden flex flex-col bg-[#0E1318]">
        {/* Top Preview Bar */}
        <div className="shrink-0 px-3 sm:px-4 py-2 bg-[#0E1318]/95 border-b border-[#232E38] flex flex-wrap items-center justify-between gap-2">
          {packMode === 'addon' ? (
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md bg-[#E59A38] text-[#141008]">
                <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                Wall Preview
              </span>
              {(activeWallW > 1 || activeWallH > 1) && (
                <button
                  type="button"
                  aria-pressed={showTileGrid}
                  onClick={() => setShowTileGrid((v) => !v)}
                  className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border transition-colors cursor-pointer ${
                    showTileGrid
                      ? 'bg-[#1F2B36] border-[#E59A38]/60 text-[#F2AD4E]'
                      : 'bg-[#12181E] border-[#232E38] text-[#8C9FB0] hover:text-[#F1F5F8]'
                  }`}
                >
                  <Grid className="w-3 h-3" aria-hidden="true" />
                  Block guide
                </button>
              )}
            </div>
          ) : (
            <div className="inline-flex items-center p-0.5 rounded-lg bg-[#12181E] border border-[#232E38]">
              <button
                type="button"
                onClick={() => setReplaceViewMode('wall')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  replaceViewMode === 'wall'
                    ? 'bg-[#E59A38] text-[#141008]'
                    : 'text-[#8C9FB0] hover:text-[#F1F5F8]'
                }`}
              >
                <Layers className="w-3.5 h-3.5" aria-hidden="true" />
                Wall Preview
              </button>
              <button
                type="button"
                onClick={() => setReplaceViewMode('atlas')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  replaceViewMode === 'atlas'
                    ? 'bg-[#E59A38] text-[#141008]'
                    : 'text-[#8C9FB0] hover:text-[#F1F5F8]'
                }`}
              >
                <Grid className="w-3.5 h-3.5" aria-hidden="true" />
                Full Atlas
              </button>
            </div>
          )}

          {packMode === 'addon' || replaceViewMode === 'wall' ? (
            <div className="flex items-center gap-1">
              {(Object.keys(WALL_STYLES) as WallBackdropId[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setWallBackdrop(id)}
                  className={`px-2 py-1 text-[11px] font-medium rounded border transition-colors cursor-pointer ${
                    wallBackdrop === id
                      ? 'bg-[#1F2B36] border-[#E59A38]/60 text-[#F2AD4E]'
                      : 'bg-[#12181E] border-[#232E38] text-[#8C9FB0] hover:text-[#F1F5F8]'
                  }`}
                >
                  {WALL_STYLES[id].label}
                </button>
              ))}
            </div>
          ) : (
            <span className="text-[11px] font-mono text-[#8C9FB0]">
              Click any painting slot on kz.png to edit
            </span>
          )}
        </div>

        {/* Canvas Area */}
        {packMode === 'addon' || replaceViewMode === 'wall' ? (
          <div
            className="flex-1 min-h-0 flex flex-col items-center justify-center p-6 sm:p-10 relative overflow-hidden"
            style={{
              backgroundColor: wallStyle.bg,
              backgroundImage: wallStyle.pattern,
            }}
          >
            <canvas
              ref={wallCanvasRef}
              aria-label={`Wall preview of ${activeWallLabel} painting`}
              className="max-w-[88%] max-h-[calc(100%-64px)] w-auto h-auto object-contain shadow-[0_18px_42px_rgba(0,0,0,0.65)] rounded-[2px]"
            />
            <div className="shrink-0 mt-3 px-3 py-1.5 rounded-md bg-[#0B0F13]/85 border border-[#2A3744] text-[11px] font-mono text-[#E2E8F0] tabular-nums max-w-full text-center leading-snug">
              <div className="truncate">
                {activeWallLabel} · {activeWallW}×{activeWallH} blocks ·{' '}
                {packMode === 'addon'
                  ? `${activeWallW * tilePx}×${activeWallH * tilePx} px`
                  : `${selectedSlot.w * resolution}×${selectedSlot.h * resolution} px`}
              </div>
              {packMode === 'addon' && selectedAddonCommand && (
                <div className="text-[10.5px] text-[#F2AD4E] break-all">
                  {selectedAddonCommand}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="flex-1 min-h-0 flex flex-col items-center justify-center p-4 sm:p-6 bg-[#0B0F13] overflow-auto">
            <canvas
              ref={atlasCanvasRef}
              onClick={handleAtlasClick}
              aria-label="Interactive kz.png Minecraft painting atlas"
              className="max-w-full max-h-[calc(100%-36px)] aspect-square object-contain border border-[#2A3744] rounded-md shadow-2xl cursor-pointer"
            />
            <div className="mt-2.5 flex items-center gap-4 text-[11px] text-[#97A8B8]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 border-2 border-[#E59A38] inline-block" />
                Selected
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 border-2 border-[#22C55E] inline-block" />
                Custom Photo
              </span>
            </div>
          </div>
        )}
      </main>

      <GalleryModal
        open={galleryOpen}
        context="painting"
        onClose={() => setGalleryOpen(false)}
        onSelectItem={handleSelectGalleryItem}
      />
    </div>
  );
}
