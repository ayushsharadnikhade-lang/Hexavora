import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Download,
  Image as ImageIcon,
  Loader2,
  Maximize2,
  Share2,
  X,
} from 'lucide-react';
import type { DialogueLang } from '../mc/kaliyaNaag';
import posterWide from '../assets/images/mythic_bosses_poster_1798294058189.jpg';
import posterVertical from '../assets/images/mythic_poster_vertical_1798294058219.jpg';

interface BossPosterItem {
  id: 'wide' | 'vertical';
  src: string;
  downloadName: string;
  ratioLabel: string;
  aspectClass: string;
  colSpanClass: string;
  titleEn: string;
  titleHi: string;
  captionEn: string;
  captionHi: string;
  btnLabelEn: string;
  btnLabelHi: string;
}

const BOSS_POSTERS: BossPosterItem[] = [
  {
    id: 'wide',
    src: posterWide,
    downloadName: 'mythic-dungeons-3-bosses-poster-16x9.jpg',
    ratioLabel: '16:9 HD · Widescreen',
    aspectClass: 'aspect-video',
    colSpanClass: 'lg:col-span-2',
    titleEn: 'Add-on Key Art Banner',
    titleHi: 'ऐड-ऑन मुख्य पोस्टर बैनर',
    captionEn:
      'Kaliya Naag rises from corrupted lightning water, Mahadev anchors the crescent-halo sanctuary, and Raktabija blazes in molten caldera fire — all facing the real player wielding the Mahavira Sword.',
    captionHi:
      'कालिया नाग दूषित बिजली वाले जल से उठता है, महादेव अर्धचंद्र-प्रभामंडल सहित केंद्र में खड़े हैं, और रक्तबीज ज्वालामुखीय अग्नि में धधकता है — सामने महावीर तलवार लिए असली खिलाड़ी।',
    btnLabelEn: 'Download 16:9 Poster',
    btnLabelHi: '16:9 पोस्टर डाउनलोड करें',
  },
  {
    id: 'vertical',
    src: posterVertical,
    downloadName: 'mythic-dungeons-3-bosses-poster-vertical.jpg',
    ratioLabel: '3:4 HD · Vertical',
    aspectClass: 'aspect-[3/4]',
    colSpanClass: 'lg:col-span-1',
    titleEn: 'Vertical Collector Edition',
    titleHi: 'वर्टिकल कलेक्टर संस्करण',
    captionEn:
      'Phone wallpaper & vertical showcase featuring all three guardians stacked in full voxel aura behind the player.',
    captionHi:
      'फ़ोन वॉलपेपर और वर्टिकल शोकेस — खिलाड़ी के पीछे तीनों संरक्षकों की पूरी दिव्य आभा के साथ।',
    btnLabelEn: 'Download Vertical',
    btnLabelHi: 'वर्टिकल डाउनलोड करें',
  },
];

interface BossPosterGalleryProps {
  lang: DialogueLang;
}

/**
 * Triggers a client-side blob download identical to the studio's .mcaddon exporter.
 * Using a blob: URL prevents mobile browsers and sandboxed preview iframes from
 * blocking direct HTTP file downloads via <a href="/assets/..." download>.
 */
function triggerBlobDownload(blob: Blob, filename: string): void {
  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = filename;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  // Generous timeout so slower mobile download managers finish reading the blob.
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 8000);
}

/**
 * Encodes an already-loaded <img> element to a JPEG Blob via offscreen canvas.
 * Needs zero network request if fetch() is ever blocked.
 */
function imgElementToJpegBlob(img: HTMLImageElement | null): Promise<Blob | null> {
  return new Promise((resolve) => {
    if (!img || !img.complete || img.naturalWidth === 0) {
      resolve(null);
      return;
    }
    try {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(null);
        return;
      }
      ctx.drawImage(img, 0, 0);
      canvas.toBlob((blob) => resolve(blob), 'image/jpeg', 0.95);
    } catch {
      resolve(null);
    }
  });
}

function canShareImageFiles(): boolean {
  if (typeof navigator === 'undefined') return false;
  if (typeof navigator.share !== 'function' || typeof navigator.canShare !== 'function') {
    return false;
  }
  try {
    const testFile = new File([new Uint8Array([0xff, 0xd8, 0xff])], 'test.jpg', {
      type: 'image/jpeg',
    });
    return navigator.canShare({ files: [testFile] });
  } catch {
    return false;
  }
}

export function BossPosterGallery({ lang }: BossPosterGalleryProps) {
  const [zoomedPoster, setZoomedPoster] = useState<BossPosterItem | null>(null);
  const [busyId, setBusyId] = useState<'wide' | 'vertical' | null>(null);
  const [savedId, setSavedId] = useState<'wide' | 'vertical' | null>(null);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'info'; text: string } | null>(null);
  const [supportsShare, setSupportsShare] = useState(false);

  const blobCacheRef = useRef<Partial<Record<'wide' | 'vertical', Blob>>>({});
  const imgRefs = useRef<Partial<Record<'wide' | 'vertical', HTMLImageElement | null>>>({});

  // Pre-warm in-memory Blobs on mount so tapping Download fires synchronously
  // inside the mobile user gesture (avoids blocked HTTP anchor requests & gesture timeouts).
  useEffect(() => {
    setSupportsShare(canShareImageFiles());
    let cancelled = false;

    for (const poster of BOSS_POSTERS) {
      fetch(poster.src, { credentials: 'same-origin' })
        .then((res) => (res.ok ? res.blob() : null))
        .then((blob) => {
          if (!cancelled && blob && blob.size > 0) {
            blobCacheRef.current[poster.id] = blob;
          }
        })
        .catch(() => {
          // Canvas fallback handles download from the already-loaded <img>.
        });
    }

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!zoomedPoster) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setZoomedPoster(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [zoomedPoster]);

  useEffect(() => {
    if (!savedId) return;
    const timer = window.setTimeout(() => setSavedId(null), 2600);
    return () => window.clearTimeout(timer);
  }, [savedId]);

  const resolvePosterBlob = async (poster: BossPosterItem): Promise<Blob | null> => {
    const cached = blobCacheRef.current[poster.id];
    if (cached && cached.size > 0) return cached;

    try {
      const res = await fetch(poster.src, { credentials: 'same-origin' });
      if (res.ok) {
        const blob = await res.blob();
        if (blob.size > 0) {
          blobCacheRef.current[poster.id] = blob;
          return blob;
        }
      }
    } catch {
      // Fall through to canvas encoding from the rendered <img>.
    }

    const canvasBlob = await imgElementToJpegBlob(imgRefs.current[poster.id] ?? null);
    if (canvasBlob && canvasBlob.size > 0) {
      blobCacheRef.current[poster.id] = canvasBlob;
      return canvasBlob;
    }

    return null;
  };

  const handleDownload = async (poster: BossPosterItem) => {
    // Fast synchronous path when pre-warmed Blob is already in memory (best for mobile).
    const cached = blobCacheRef.current[poster.id];
    if (cached && cached.size > 0) {
      try {
        triggerBlobDownload(cached, poster.downloadName);
        setSavedId(poster.id);
        setNotice({
          kind: 'ok',
          text:
            lang === 'hi'
              ? `${poster.downloadName} डाउनलोड शुरू हो गया। यदि ब्राउज़र रोके, तो पूरा आकार खोलकर चित्र को देर तक दबाकर सहेजें।`
              : `Download started: ${poster.downloadName}. If your browser restricts it, tap Share or open Full View and long-press the image.`,
        });
        return;
      } catch {
        // Fall through to async path below.
      }
    }

    setBusyId(poster.id);
    setNotice(null);
    try {
      const blob = await resolvePosterBlob(poster);
      if (!blob) {
        setZoomedPoster(poster);
        setNotice({
          kind: 'info',
          text:
            lang === 'hi'
              ? 'सीधा डाउनलोड उपलब्ध नहीं हो सका — पूरा आकार खोल दिया गया है, सहेजने के लिए चित्र पर देर तक दबाएँ।'
              : 'Direct download was blocked by the browser — Full View is open so you can long-press the image to save it.',
        });
        return;
      }
      triggerBlobDownload(blob, poster.downloadName);
      setSavedId(poster.id);
      setNotice({
        kind: 'ok',
        text:
          lang === 'hi'
            ? `${poster.downloadName} डाउनलोड शुरू हो गया।`
            : `Download started: ${poster.downloadName}.`,
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleShareSave = async (poster: BossPosterItem) => {
    setBusyId(poster.id);
    setNotice(null);
    try {
      const blob = await resolvePosterBlob(poster);
      if (!blob) {
        setZoomedPoster(poster);
        return;
      }
      const file = new File([blob], poster.downloadName, {
        type: blob.type || 'image/jpeg',
      });
      if (typeof navigator.share === 'function') {
        await navigator.share({
          files: [file],
          title: lang === 'hi' ? poster.titleHi : poster.titleEn,
        });
        setSavedId(poster.id);
      } else {
        triggerBlobDownload(blob, poster.downloadName);
        setSavedId(poster.id);
      }
    } catch (err) {
      if (!(err instanceof DOMException && err.name === 'AbortError')) {
        const cached = blobCacheRef.current[poster.id];
        if (cached) {
          triggerBlobDownload(cached, poster.downloadName);
          setSavedId(poster.id);
        } else {
          setZoomedPoster(poster);
        }
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section
      id="bs-boss-posters"
      className="rounded-xl border border-[#3B334E] bg-gradient-to-b from-[#13101D] via-[#0F131C] to-[#0B0E14] overflow-hidden shadow-[0_12px_40px_rgba(0,0,0,0.45)]"
      aria-labelledby="bs-boss-posters-title"
    >
      {/* Header */}
      <div className="px-4 sm:px-5 py-4 border-b border-[#262335] bg-[#120F1C]/80 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#FDE68A]">
            <ImageIcon className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" aria-hidden="true" />
            <span>
              {lang === 'hi'
                ? 'पौराणिक कालकोठरी · आधिकारिक कला पोस्टर'
                : 'Mythic Dungeons · Official Key Art'}
            </span>
          </div>
          <h2
            id="bs-boss-posters-title"
            className="text-lg sm:text-xl font-bold tracking-tight text-[#F8FAFC]"
          >
            {lang === 'hi'
              ? 'तीनों बॉस का ऐड-ऑन पोस्टर (डाउनलोड योग्य)'
              : 'All Three Bosses — Downloadable Add-on Posters'}
          </h2>
          <p className="text-xs sm:text-sm text-[#94A3B8]">
            {lang === 'hi'
              ? 'कालिया नाग, महादेव और रक्तबीज की पूरी दिव्य आभा के साथ वॉक्सेल कला — मोबाइल और डेस्कटॉप पर सीधे डाउनलोड करें।'
              : 'Voxel key art featuring Kaliya Naag, Mahadev, and Raktabija in full aura alongside the player holding the Mahavira Sword — mobile & desktop ready.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleDownload(BOSS_POSTERS[0])}
            disabled={busyId === 'wide'}
            className="px-3 py-1.5 rounded-md bg-[#F59E0B] hover:bg-[#D97706] disabled:opacity-60 text-[#110D04] text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
          >
            {busyId === 'wide' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : savedId === 'wide' ? (
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{lang === 'hi' ? '16:9 सहेजें' : 'Save 16:9'}</span>
          </button>
          <button
            type="button"
            onClick={() => handleDownload(BOSS_POSTERS[1])}
            disabled={busyId === 'vertical'}
            className="px-3 py-1.5 rounded-md border border-[#F59E0B]/45 bg-[#F59E0B]/15 hover:bg-[#F59E0B]/25 disabled:opacity-60 text-[#FDE68A] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
          >
            {busyId === 'vertical' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : savedId === 'vertical' ? (
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{lang === 'hi' ? 'वर्टिकल सहेजें' : 'Save Vertical'}</span>
          </button>
        </div>
      </div>

      {/* Inline Mobile/Download Notice */}
      {notice && (
        <div
          className={`px-4 sm:px-5 py-2.5 border-b text-xs flex items-center justify-between gap-2 ${
            notice.kind === 'ok'
              ? 'bg-[#0C211A] border-[#1B4A38] text-[#A7F3D0]'
              : 'bg-[#1D182A] border-[#3F335C] text-[#E9D5FF]'
          }`}
          role="status"
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="p-1 rounded hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            aria-label={lang === 'hi' ? 'संदेश बंद करें' : 'Dismiss notice'}
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Responsive Gallery Grid */}
      <div className="p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5 items-stretch">
        {BOSS_POSTERS.map((poster) => {
          const isBusy = busyId === poster.id;
          const isSaved = savedId === poster.id;
          return (
            <article
              key={poster.id}
              className={`${poster.colSpanClass} flex flex-col rounded-lg border border-[#2C283B] bg-[#0B0E15] overflow-hidden group`}
            >
              <div className={`relative w-full ${poster.aspectClass} bg-[#07090F] overflow-hidden`}>
                <img
                  ref={(el) => {
                    imgRefs.current[poster.id] = el;
                  }}
                  src={poster.src}
                  alt={lang === 'hi' ? poster.titleHi : poster.titleEn}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.02]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#07090F]/80 via-transparent to-[#07090F]/20 pointer-events-none" />

                <button
                  type="button"
                  onClick={() => setZoomedPoster(poster)}
                  className="absolute top-3 right-3 px-2.5 py-1.5 rounded-md border border-white/20 bg-black/65 hover:bg-black/85 text-[#F8FAFC] text-[11px] font-semibold inline-flex items-center gap-1.5 backdrop-blur-sm transition-colors cursor-pointer"
                  aria-label={
                    lang === 'hi'
                      ? `${poster.titleHi} पूरा आकार देखें`
                      : `View ${poster.titleEn} full size`
                  }
                >
                  <Maximize2 className="w-3.5 h-3.5 text-[#FDE68A]" aria-hidden="true" />
                  <span>{lang === 'hi' ? 'बड़ा करें' : 'Full View'}</span>
                </button>

                <span className="absolute bottom-3 left-3 px-2 py-0.5 rounded bg-black/70 border border-white/15 text-[10px] font-mono font-semibold text-[#FDE68A] backdrop-blur-sm">
                  {poster.ratioLabel}
                </span>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-1.5">
                  <h3 className="text-sm sm:text-base font-bold text-[#F1F5F9]">
                    {lang === 'hi' ? poster.titleHi : poster.titleEn}
                  </h3>
                  <p className="text-xs leading-relaxed text-[#94A3B8]">
                    {lang === 'hi' ? poster.captionHi : poster.captionEn}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handleDownload(poster)}
                    disabled={isBusy}
                    className="flex-1 min-w-0 px-3 py-2 rounded-md bg-gradient-to-r from-[#7C3AED] to-[#2563EB] hover:from-[#6D28D9] hover:to-[#1D4ED8] disabled:opacity-60 text-[#FAF5FF] text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-all shadow-[0_4px_16px_rgba(124,58,237,0.3)] cursor-pointer"
                  >
                    {isBusy ? (
                      <Loader2 className="w-3.5 h-3.5 shrink-0 animate-spin" aria-hidden="true" />
                    ) : isSaved ? (
                      <Check className="w-3.5 h-3.5 shrink-0 text-[#A7F3D0]" aria-hidden="true" />
                    ) : (
                      <Download className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <span className="truncate">
                      {isSaved
                        ? lang === 'hi'
                          ? 'सहेजा गया!'
                          : 'Saved!'
                        : lang === 'hi'
                          ? poster.btnLabelHi
                          : poster.btnLabelEn}
                    </span>
                  </button>

                  {supportsShare && (
                    <button
                      type="button"
                      onClick={() => handleShareSave(poster)}
                      disabled={isBusy}
                      aria-label={
                        lang === 'hi'
                          ? `${poster.titleHi} साझा करें या गैलरी में सहेजें`
                          : `Share or save ${poster.titleEn} to gallery`
                      }
                      title={lang === 'hi' ? 'गैलरी / साझा करें' : 'Save / Share'}
                      className="shrink-0 px-2.5 py-2 rounded-md border border-[#F59E0B]/45 bg-[#231A0B] hover:bg-[#33250F] disabled:opacity-60 text-[#FDE68A] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                      {poster.id === 'wide' && (
                        <span>{lang === 'hi' ? 'सहेजें' : 'Share'}</span>
                      )}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setZoomedPoster(poster)}
                    aria-label={lang === 'hi' ? 'पूर्वावलोकन' : 'Preview'}
                    title={lang === 'hi' ? 'पूर्वावलोकन' : 'Preview'}
                    className="shrink-0 px-3 py-2 rounded-md border border-[#324150] bg-[#141B23] hover:bg-[#1C2632] text-[#E2E8F0] text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Maximize2 className="w-3.5 h-3.5 text-[#94A3B8]" aria-hidden="true" />
                    {poster.id === 'wide' && !supportsShare && (
                      <span>{lang === 'hi' ? 'पूर्वावलोकन' : 'Preview'}</span>
                    )}
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Legend Strip */}
      <div className="px-4 sm:px-5 py-3 border-t border-[#221F30] bg-[#090C12] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#94A3B8]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#C084FC]" aria-hidden="true" />
            <span>{lang === 'hi' ? 'बॉस 01: कालिया नाग' : 'Boss 01: Kaliya Naag'}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#38BDF8]" aria-hidden="true" />
            <span>{lang === 'hi' ? 'बॉस 03: महादेव' : 'Boss 03: Mahadev'}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#F87171]" aria-hidden="true" />
            <span>{lang === 'hi' ? 'बॉस 02: रक्तबीज' : 'Boss 02: Raktabija'}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-[#FDE68A]" aria-hidden="true" />
            <span>{lang === 'hi' ? 'खिलाड़ी + महावीर तलवार' : 'Player + Mahavira Sword'}</span>
          </span>
        </div>
        <span className="font-mono text-[#64748B]">JPG · In-Memory Blob Download · Mobile Ready</span>
      </div>

      {/* Full-Size In-App Lightbox Modal */}
      {zoomedPoster && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={lang === 'hi' ? zoomedPoster.titleHi : zoomedPoster.titleEn}
          onClick={() => setZoomedPoster(null)}
        >
          <div
            className="relative w-full max-w-6xl max-h-[92vh] rounded-xl border border-[#3B334E] bg-[#0B0E15] overflow-hidden flex flex-col shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-[#252236] flex flex-wrap items-center justify-between gap-2 bg-[#110E1A]">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-[#F8FAFC] truncate">
                  {lang === 'hi' ? zoomedPoster.titleHi : zoomedPoster.titleEn}
                </h3>
                <p className="text-[11px] font-mono text-[#FDE68A]">{zoomedPoster.ratioLabel}</p>
              </div>
              <div className="flex items-center gap-2">
                {supportsShare && (
                  <button
                    type="button"
                    onClick={() => handleShareSave(zoomedPoster)}
                    disabled={busyId === zoomedPoster.id}
                    className="px-3 py-1.5 rounded-md border border-[#F59E0B]/45 bg-[#231A0B] hover:bg-[#33250F] text-[#FDE68A] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{lang === 'hi' ? 'गैलरी में सहेजें' : 'Save / Share'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleDownload(zoomedPoster)}
                  disabled={busyId === zoomedPoster.id}
                  className="px-3 py-1.5 rounded-md bg-[#F59E0B] hover:bg-[#D97706] disabled:opacity-60 text-[#110D04] text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                >
                  {busyId === zoomedPoster.id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : savedId === zoomedPoster.id ? (
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {lang === 'hi' ? zoomedPoster.btnLabelHi : zoomedPoster.btnLabelEn}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setZoomedPoster(null)}
                  className="p-1.5 rounded-md border border-[#324150] bg-[#141B23] hover:bg-[#1E293B] text-[#E2E8F0] transition-colors cursor-pointer"
                  aria-label={lang === 'hi' ? 'बंद करें' : 'Close preview'}
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-auto p-3 sm:p-4 flex flex-col items-center justify-center gap-2.5 bg-[#06080D]">
              <img
                src={zoomedPoster.src}
                alt={lang === 'hi' ? zoomedPoster.titleHi : zoomedPoster.titleEn}
                referrerPolicy="no-referrer"
                className="max-h-[70vh] w-auto max-w-full object-contain rounded-lg border border-white/10"
              />
              <p className="text-[11px] text-[#94A3B8] text-center">
                {lang === 'hi'
                  ? 'मोबाइल टिप: यदि डाउनलोड अवरुद्ध हो, तो इस चित्र को देर तक दबाएँ (Long-Press) और "इमेज डाउनलोड करें / फ़ोटो में सहेजें" चुनें।'
                  : 'Mobile tip: If downloads are restricted in your browser preview, long-press the image above and choose "Download image" / "Save to Photos".'}
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
