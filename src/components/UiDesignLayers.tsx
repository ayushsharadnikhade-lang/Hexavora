import { ArrowRight } from 'lucide-react';
import { useDesign } from '../ui/DesignContext';
import type { AnnouncementTone, DesignTabId, UiDesignLayerDoc, UiDesignSlot } from '../ui/designConfig';

interface UiDesignLayerSlotProps {
  slot: UiDesignSlot;
  onNavigateTab: (tab: DesignTabId) => void;
}

const TONE_STYLES: Record<AnnouncementTone, { bg: string; text: string; border: string }> = {
  amber: { bg: '#1F180D', text: '#FDE68A', border: '#E59A38' },
  emerald: { bg: '#0D211B', text: '#A7F3D0', border: '#10B981' },
  sky: { bg: '#0D1B2A', text: '#BAE6FD', border: '#38BDF8' },
  rose: { bg: '#261017', text: '#FECDD3', border: '#F43F5E' },
};

export function AnnouncementBanner() {
  const { activeConfig } = useDesign();
  if (!activeConfig.announcementEnabled || !activeConfig.announcementText.trim()) {
    return null;
  }
  const tone = TONE_STYLES[activeConfig.announcementTone] ?? TONE_STYLES.amber;
  return (
    <div
      role="status"
      className="shrink-0 px-3 sm:px-6 py-1.5 text-xs font-medium text-center border-b"
      style={{
        backgroundColor: tone.bg,
        color: tone.text,
        borderColor: tone.border,
      }}
    >
      {activeConfig.announcementText}
    </div>
  );
}

function LayerCtaButton({
  layer,
  onNavigateTab,
}: {
  layer: UiDesignLayerDoc;
  onNavigateTab: (tab: DesignTabId) => void;
}) {
  if (layer.ctaTab === 'none' || !layer.ctaLabel.trim()) return null;
  return (
    <button
      type="button"
      onClick={() => onNavigateTab(layer.ctaTab as DesignTabId)}
      className="inline-flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition-opacity hover:opacity-85"
      style={{
        borderColor: layer.borderHex,
        color: layer.textHex,
      }}
    >
      <span>{layer.ctaLabel}</span>
      <ArrowRight className="w-3 h-3 shrink-0" aria-hidden="true" />
    </button>
  );
}

export function UiDesignLayerSlot({ slot, onNavigateTab }: UiDesignLayerSlotProps) {
  const { uiLayers } = useDesign();
  const visible = uiLayers.filter((l) => l.enabled && l.slot === slot);
  if (visible.length === 0) return null;

  if (slot === 'top_banner') {
    return (
      <div className="shrink-0 flex flex-col">
        {visible.map((layer) => (
          <div
            key={layer.id}
            className="px-3 sm:px-6 py-2 border-b flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-xs"
            style={{
              backgroundColor: layer.bgHex,
              color: layer.textHex,
              borderColor: layer.borderHex,
            }}
          >
            <span className="font-semibold">{layer.title}</span>
            {layer.body && <span className="opacity-90">{layer.body}</span>}
            <LayerCtaButton layer={layer} onNavigateTab={onNavigateTab} />
          </div>
        ))}
      </div>
    );
  }

  if (slot === 'studio_notice') {
    return (
      <div className="shrink-0 px-3 sm:px-5 pt-2.5 flex flex-col gap-2">
        {visible.map((layer) => (
          <div
            key={layer.id}
            className="px-3.5 py-2.5 rounded-lg border flex flex-wrap items-center justify-between gap-2 text-xs"
            style={{
              backgroundColor: layer.bgHex,
              color: layer.textHex,
              borderColor: layer.borderHex,
            }}
          >
            <div className="min-w-0">
              <p className="font-semibold leading-snug">{layer.title}</p>
              {layer.body && <p className="opacity-85 mt-0.5 leading-snug">{layer.body}</p>}
            </div>
            <LayerCtaButton layer={layer} onNavigateTab={onNavigateTab} />
          </div>
        ))}
      </div>
    );
  }

  if (slot === 'floating_badge') {
    return (
      <div className="fixed left-3.5 bottom-4 sm:bottom-5 z-30 flex flex-col gap-2 max-w-[calc(100vw-160px)] sm:max-w-[280px] pointer-events-none">
        {visible.map((layer) => (
          <div
            key={layer.id}
            className="pointer-events-auto px-3 py-2 rounded-lg border shadow-lg text-xs"
            style={{
              backgroundColor: layer.bgHex,
              color: layer.textHex,
              borderColor: layer.borderHex,
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold truncate">{layer.title}</span>
              <LayerCtaButton layer={layer} onNavigateTab={onNavigateTab} />
            </div>
            {layer.body && (
              <p className="opacity-85 text-[11px] mt-0.5 leading-snug">{layer.body}</p>
            )}
          </div>
        ))}
      </div>
    );
  }

  // bottom_ribbon
  return (
    <div className="shrink-0 flex flex-col">
      {visible.map((layer) => (
        <div
          key={layer.id}
          className="px-3 sm:px-6 py-1.5 border-t flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px]"
          style={{
            backgroundColor: layer.bgHex,
            color: layer.textHex,
            borderColor: layer.borderHex,
          }}
        >
          <span className="font-semibold">{layer.title}</span>
          {layer.body && <span className="opacity-85">{layer.body}</span>}
          <LayerCtaButton layer={layer} onNavigateTab={onNavigateTab} />
        </div>
      ))}
    </div>
  );
}
