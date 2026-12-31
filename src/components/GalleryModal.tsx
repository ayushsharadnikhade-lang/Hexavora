import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  Maximize2,
  Search,
  X,
} from 'lucide-react';
import {
  ASSET_TYPE_LABELS,
  countGalleryByCategory,
  filterGalleryItems,
  formatGalleryMetaLine,
  GALLERY_CATEGORIES,
  validateGalleryItem,
  type GalleryFilter,
} from '../mc/galleryData';
import { TERRAIN_STYLE_OPTIONS } from '../mc/terrainEngine';
import {
  getResolvedGalleryItems,
  type ResolvedGalleryItem,
} from '../mc/galleryAssets';

export type GalleryContextMode = 'structure' | 'scene' | 'painting';

interface GalleryModalProps {
  open: boolean;
  context: GalleryContextMode;
  initialCategory?: GalleryFilter;
  onClose: () => void;
  onSelectItem: (item: ResolvedGalleryItem) => void | Promise<void>;
}

const CONTEXT_COPY: Record<
  GalleryContextMode,
  { title: string; subtitle: string; ctaLabel: string }
> = {
  structure: {
    title: 'Inbuilt Gallery',
    subtitle: 'Pick from 19 curated nature vistas, Minecraft scenes, Technoblade tributes, architecture, and fantasy art to build in 3D.',
    ctaLabel: 'Use in Structure',
  },
  scene: {
    title: 'Inbuilt Gallery',
    subtitle: 'Add nature, Minecraft, Technoblade, architecture, or fantasy artwork directly as 3D layers in your scene.',
    ctaLabel: 'Add to Scene',
  },
  painting: {
    title: 'Inbuilt Gallery',
    subtitle: 'Hang curated nature, Minecraft, Technoblade, architecture, or fantasy artworks as custom wall paintings.',
    ctaLabel: 'Use as Painting',
  },
};

function getTerrainPresetLabel(item: ResolvedGalleryItem): string | null {
  if (item.assetType !== 'terrain_scene' || !item.recommendedTerrainStyle) return null;
  const match = TERRAIN_STYLE_OPTIONS.find((opt) => opt.id === item.recommendedTerrainStyle);
  return match ? `${match.label} preset` : item.recommendedTerrainStyle;
}

function GalleryImage({
  item,
  className,
  pixelated,
}: {
  item: ResolvedGalleryItem;
  className?: string;
  pixelated?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setFailed(false);
    setLoaded(false);
  }, [item.id, item.imageUrl]);

  if (failed || !item.imageUrl) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#1C2630] via-[#131B24] to-[#0E1318] text-[#97A8B8] p-4 ${className ?? ''}`}
      >
        <ImageIcon className="w-7 h-7 opacity-60" aria-hidden="true" />
        <span className="text-xs font-medium text-center text-[#DCE6EF]">{item.title}</span>
        <span className="text-[11px] text-[#7E92A4]">Image unavailable</span>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full">
      {!loaded && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[#18212B] animate-pulse"
        />
      )}
      <img
        src={item.imageUrl}
        alt={item.title}
        decoding="async"
        referrerPolicy="no-referrer"
        onLoad={() => setLoaded(true)}
        onError={() => setFailed(true)}
        className={`${className ?? ''} ${loaded ? 'opacity-100' : 'opacity-0'} transition-opacity duration-150`}
        style={pixelated ? { imageRendering: 'pixelated' } : undefined}
      />
    </div>
  );
}

export function GalleryModal({
  open,
  context,
  initialCategory = 'all',
  onClose,
  onSelectItem,
}: GalleryModalProps) {
  const items = useMemo(() => getResolvedGalleryItems(), []);
  const counts = useMemo(() => countGalleryByCategory(items), [items]);
  const [category, setCategory] = useState<GalleryFilter>(initialCategory);
  const [query, setQuery] = useState('');
  const [lightboxId, setLightboxId] = useState<string | null>(null);
  const [selectingId, setSelectingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const savedScrollTopRef = useRef<number>(0);
  const applyingRef = useRef<boolean>(false);
  const prevOpenRef = useRef<boolean>(false);

  useEffect(() => {
    if (open && !prevOpenRef.current) {
      setCategory(initialCategory);
      setError(null);
      setLightboxId(null);
      setSelectingId(null);
      applyingRef.current = false;
      savedScrollTopRef.current = 0;
    }
    prevOpenRef.current = open;
  }, [open, initialCategory]);

  const openLightbox = (itemId: string) => {
    if (scrollContainerRef.current) {
      savedScrollTopRef.current = scrollContainerRef.current.scrollTop;
    }
    setLightboxId(itemId);
  };

  const closeLightbox = () => {
    setLightboxId(null);
    requestAnimationFrame(() => {
      if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = savedScrollTopRef.current;
      }
    });
  };

  const filteredItems = useMemo(
    () => filterGalleryItems(items, category, query),
    [items, category, query]
  );

  const lightboxIndex = useMemo(
    () => (lightboxId ? filteredItems.findIndex((i) => i.id === lightboxId) : -1),
    [filteredItems, lightboxId]
  );
  const lightboxItem = lightboxIndex >= 0 ? filteredItems[lightboxIndex] : null;

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (lightboxId) {
          closeLightbox();
        } else {
          onClose();
        }
      } else if (lightboxItem && e.key === 'ArrowRight') {
        const nextIdx = (lightboxIndex + 1) % filteredItems.length;
        setLightboxId(filteredItems[nextIdx]?.id ?? null);
      } else if (lightboxItem && e.key === 'ArrowLeft') {
        const prevIdx = (lightboxIndex - 1 + filteredItems.length) % filteredItems.length;
        setLightboxId(filteredItems[prevIdx]?.id ?? null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, lightboxId, lightboxItem, lightboxIndex, filteredItems, onClose]);

  if (!open) return null;

  const copy = CONTEXT_COPY[context];
  const metaMode = context === 'painting' ? 'painting' : 'builder';

  const handleUse = async (item: ResolvedGalleryItem) => {
    if (applyingRef.current) return;
    const validation = validateGalleryItem(item);
    if (!validation.valid) {
      setError(`Cannot apply "${item.title}": ${validation.errors.join(' ')}`);
      return;
    }
    applyingRef.current = true;
    setError(null);
    setSelectingId(item.id);
    try {
      await onSelectItem(item);
      setLightboxId(null);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load that gallery image.');
    } finally {
      applyingRef.current = false;
      setSelectingId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 sm:p-6"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          if (lightboxId) closeLightbox();
          else onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="gallery-modal-title"
        className="w-full max-w-5xl max-h-[90dvh] bg-[#0B0F13] border border-[#232E38] rounded-xl flex flex-col overflow-hidden shadow-2xl"
      >
        {/* Modal Header */}
        <div className="shrink-0 px-5 sm:px-6 py-4 border-b border-[#1F2933] flex items-start justify-between gap-4 bg-[#12181E]">
          <div className="min-w-0">
            <h2
              id="gallery-modal-title"
              className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#F1F5F8]"
            >
              {copy.title}
            </h2>
            <p className="text-xs sm:text-sm text-[#97A8B8] mt-0.5 max-w-2xl">
              {copy.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close gallery"
            className="w-9 h-9 rounded-lg border border-[#2A3744] bg-[#0E1318] text-[#C6D4E0] hover:text-[#F1F5F8] hover:border-[#3E5062] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Filter & Search Toolbar */}
        <div className="shrink-0 px-5 sm:px-6 py-3 border-b border-[#1F2933] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#0E1318]">
          <div
            role="tablist"
            aria-label="Gallery categories"
            className="flex items-center gap-1 p-1 rounded-lg bg-[#12181E] border border-[#232E38] w-full sm:w-auto overflow-x-auto"
          >
            {GALLERY_CATEGORIES.map((cat) => {
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setCategory(cat.id);
                    setLightboxId(null);
                  }}
                  className={`px-2.5 sm:px-3 py-1.5 text-[11.5px] sm:text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                    active
                      ? 'bg-[#E59A38] text-[#141008] font-semibold'
                      : 'text-[#97A8B8] hover:text-[#F1F5F8]'
                  }`}
                >
                  <span>{cat.label}</span>
                  <span
                    className={`hidden sm:inline font-mono text-[11px] tabular-nums ${
                      active ? 'text-[#141008]/75' : 'text-[#6F8294]'
                    }`}
                  >
                    {counts[cat.id]}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-64">
            <Search
              className="w-3.5 h-3.5 text-[#7E92A4] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search gallery..."
              aria-label="Search gallery images"
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#12181E] border border-[#232E38] rounded-lg text-[#F1F5F8] placeholder:text-[#6F8294] focus:outline-none focus:ring-2 focus:ring-[#E59A38]/35 focus:border-[#E59A38]"
            />
          </div>
        </div>

        {error && (
          <div className="shrink-0 px-5 sm:px-6 py-2 bg-[#2B1518] border-b border-[#5B272E]">
            <p role="alert" className="text-xs text-[#F89BA2]">
              {error}
            </p>
          </div>
        )}

        {/* Media Grid */}
        <div
          ref={scrollContainerRef}
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-5 sm:p-6"
        >
          {filteredItems.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <ImageIcon className="w-8 h-8 text-[#64748B] mx-auto" aria-hidden="true" />
              <p className="text-sm font-medium text-[#DCE6EF]">No matching gallery images</p>
              <p className="text-xs text-[#8C9FB0]">
                Try clearing your search or choosing another category.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setCategory('all');
                }}
                className="mt-2 px-3 py-1.5 text-xs font-medium text-[#F2AD4E] bg-[#161E26] border border-[#2A3744] rounded-md hover:border-[#E59A38]/55 cursor-pointer"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
              {filteredItems.map((item) => {
                const busy = selectingId === item.id;
                const terrainPresetLabel = context !== 'painting' ? getTerrainPresetLabel(item) : null;
                return (
                  <article
                    key={item.id}
                    className="group flex flex-col bg-[#12181E] border border-[#232E38] rounded-xl overflow-hidden transition-colors hover:border-[#3A4A5A]"
                  >
                    <button
                      type="button"
                      onClick={() => openLightbox(item.id)}
                      aria-label={`Preview ${item.title}`}
                      className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-[#0E1318] cursor-pointer block"
                    >
                      <GalleryImage
                        item={item}
                        pixelated={item.sourceKind === 'sample'}
                        className="w-full h-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.03]"
                      />
                      <span
                        className={`absolute left-2.5 top-2.5 px-2 py-0.5 rounded text-[10.5px] font-semibold tracking-wide pointer-events-none ${
                          item.assetType === 'terrain_scene'
                            ? 'bg-[#E59A38] text-[#141008]'
                            : 'bg-[#0B0F13]/85 text-[#DCE6EF] border border-[#2A3744]'
                        }`}
                      >
                        {context === 'painting'
                          ? item.recommendedStyle === 'pixel'
                            ? 'Pixel Art'
                            : 'Wall Art'
                          : ASSET_TYPE_LABELS[item.assetType]}
                      </span>
                      <span
                        aria-hidden="true"
                        className="absolute right-2.5 bottom-2.5 w-8 h-8 rounded-md bg-black/70 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                      </span>
                    </button>

                    <div className="p-4 flex flex-col flex-1 gap-2 min-w-0">
                      <div className="min-w-0">
                        <h3 className="font-display text-sm font-semibold text-[#F1F5F8] leading-snug truncate">
                          {item.title}
                        </h3>
                        <p className="text-[11.5px] text-[#8C9FB0] mt-0.5 tabular-nums truncate">
                          {formatGalleryMetaLine(item, metaMode)}
                          {terrainPresetLabel ? ` · ${terrainPresetLabel}` : ''}
                        </p>
                      </div>

                      <p className="text-xs text-[#97A8B8] leading-relaxed line-clamp-2 flex-1">
                        {item.description}
                      </p>

                      <div className="pt-2 mt-auto flex items-center gap-2">
                        <button
                          type="button"
                          disabled={Boolean(selectingId)}
                          onClick={() => void handleUse(item)}
                          className="flex-1 py-2 px-3 text-xs font-semibold text-[#141008] bg-[#E59A38] rounded-md hover:bg-[#F2AD4E] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          {busy ? 'Loading…' : copy.ctaLabel}
                        </button>
                        <button
                          type="button"
                          onClick={() => openLightbox(item.id)}
                          className="py-2 px-3 text-xs font-medium text-[#DCE6EF] bg-[#0E1318] border border-[#26323D] rounded-md hover:border-[#3E5062] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          Preview
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Fullscreen Lightbox Viewer */}
      {lightboxItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Full preview of ${lightboxItem.title}`}
          className="fixed inset-0 z-[60] bg-black/92 flex flex-col"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeLightbox();
          }}
        >
          <div className="shrink-0 px-4 sm:px-6 py-3.5 flex items-center justify-between gap-4 border-b border-white/10">
            <div className="min-w-0">
              <div className="flex items-center gap-2 min-w-0">
                <h3 className="font-display text-base sm:text-lg font-semibold text-[#F1F5F8] truncate">
                  {lightboxItem.title}
                </h3>
                <span
                  className={`shrink-0 px-2 py-0.5 rounded text-[10.5px] font-semibold ${
                    lightboxItem.assetType === 'terrain_scene'
                      ? 'bg-[#E59A38] text-[#141008]'
                      : 'bg-[#18212B] text-[#DCE6EF] border border-[#2A3744]'
                  }`}
                >
                  {context === 'painting'
                    ? lightboxItem.recommendedStyle === 'pixel'
                      ? 'Pixel Art'
                      : 'Wall Art'
                    : ASSET_TYPE_LABELS[lightboxItem.assetType]}
                </span>
              </div>
              <p className="text-xs text-[#97A8B8] tabular-nums">
                {formatGalleryMetaLine(lightboxItem, metaMode)}
                {context !== 'painting' && getTerrainPresetLabel(lightboxItem)
                  ? ` · ${getTerrainPresetLabel(lightboxItem)}`
                  : ''}
                {filteredItems.length > 1 && (
                  <>
                    {' '}
                    · {lightboxIndex + 1} / {filteredItems.length}
                  </>
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={closeLightbox}
              aria-label="Close full preview"
              className="w-9 h-9 rounded-lg border border-white/15 bg-white/5 text-white hover:bg-white/15 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex-1 min-h-0 flex items-center justify-center p-4 sm:p-8 relative">
            {filteredItems.length > 1 && (
              <button
                type="button"
                aria-label="Previous image"
                onClick={() => {
                  const prevIdx =
                    (lightboxIndex - 1 + filteredItems.length) % filteredItems.length;
                  setLightboxId(filteredItems[prevIdx]?.id ?? null);
                }}
                className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/65 border border-white/15 text-white hover:bg-black/90 flex items-center justify-center cursor-pointer z-10"
              >
                <ChevronLeft className="w-5 h-5" aria-hidden="true" />
              </button>
            )}

            <GalleryImage
              item={lightboxItem}
              pixelated={lightboxItem.sourceKind === 'sample'}
              className="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
            />

            {filteredItems.length > 1 && (
              <button
                type="button"
                aria-label="Next image"
                onClick={() => {
                  const nextIdx = (lightboxIndex + 1) % filteredItems.length;
                  setLightboxId(filteredItems[nextIdx]?.id ?? null);
                }}
                className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/65 border border-white/15 text-white hover:bg-black/90 flex items-center justify-center cursor-pointer z-10"
              >
                <ChevronRight className="w-5 h-5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="shrink-0 px-4 sm:px-6 py-4 border-t border-white/10 bg-[#0B0F13]/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs sm:text-sm text-[#C6D4E0] max-w-2xl leading-relaxed">
              {lightboxItem.description}
            </p>
            <button
              type="button"
              disabled={Boolean(selectingId)}
              onClick={() => void handleUse(lightboxItem)}
              className="px-5 py-2.5 text-sm font-semibold text-[#141008] bg-[#E59A38] rounded-lg hover:bg-[#F2AD4E] disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
            >
              {selectingId === lightboxItem.id ? 'Loading…' : copy.ctaLabel}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
