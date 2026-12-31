import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Cpu,
  Layers,
  Lock,
  Monitor,
  Palette,
  Shield,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import {
  DEVICE_TIER_ORDER,
  DEVICE_TIER_PROFILES,
  type DeviceTierId,
} from '../ui/deviceTheme';
import { useDeviceTheme } from '../ui/ThemeContext';
import { useDesign } from '../ui/DesignContext';
import { useAuth } from '../firebase/AuthContext';
import { useAccess } from '../ui/AccessContext';

const TIER_ICONS: Record<DeviceTierId, typeof Layers> = {
  blueprint: SlidersHorizontal,
  command: Layers,
  workshop: Monitor,
  glass: Sparkles,
};

export function DeviceTierSwitcher() {
  const { mode, detectedTier, resolvedTier, profile, lockedByAdmin, setMode } = useDeviceTheme();
  const { activeConfig, openDesigner, hasDraftChanges } = useDesign();
  const { isAdmin } = useAuth();
  const { isDeveloper } = useAccess();
  const canEditUi = isAdmin || isDeveloper;
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  // Hide cleanly when disabled for regular visitors.
  if (!activeConfig.showChangeUiButton && !canEditUi) {
    return null;
  }

  const detectedProfile = DEVICE_TIER_PROFILES[detectedTier];

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Change UI theme: ${profile.name} (${profile.ramBadge})`}
        title={`Change UI theme (${profile.shortLabel} · ${profile.ramBadge})`}
        className={`inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          open
            ? 'text-[var(--accent)] bg-[var(--accent-soft)] border-[var(--accent)]/60'
            : 'text-[#DCE6EF] bg-[#171F27] border-[#2A3744] hover:bg-[#222D38] hover:text-white'
        }`}
      >
        <Palette className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" aria-hidden="true" />
        <span className="hidden lg:inline">Change UI</span>
        <span className="hidden xl:inline font-mono text-[10px] text-[var(--accent)]">
          {profile.shortLabel}
        </span>
        {hasDraftChanges && canEditUi && (
          <span
            aria-label="Unsaved draft changes"
            className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] shrink-0"
          />
        )}
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Choose device-grade UI theme"
          className="bs-tier-menu fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-[60px] sm:top-full sm:mt-2 sm:w-[318px] max-w-[340px] sm:max-w-none max-h-[calc(100dvh-84px)] overflow-y-auto rounded-xl border p-2 z-50 shadow-2xl mx-auto sm:mx-0"
        >
          <div className="px-2.5 pt-1.5 pb-2 border-b border-[var(--border-hairline)]">
            <div className="text-xs font-semibold text-[var(--text-primary)] flex items-center justify-between gap-2">
              <span>UI Grade &amp; Theme</span>
              {lockedByAdmin && (
                <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[var(--accent)]">
                  <Lock className="w-3 h-3" aria-hidden="true" />
                  Managed
                </span>
              )}
            </div>
            <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 leading-snug">
              {lockedByAdmin
                ? 'The app owner currently manages the active UI grade for all users.'
                : 'Choose the interface style and 3D detail level for your device RAM.'}
            </p>
          </div>

          {!lockedByAdmin && (
            <div className="py-1.5 space-y-1">
              {/* Auto option */}
              <button
                type="button"
                role="menuitemradio"
                aria-checked={mode === 'auto'}
                onClick={() => {
                  setMode('auto');
                  setOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left transition-colors cursor-pointer border ${
                  mode === 'auto'
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                    : 'border-transparent hover:bg-[var(--bg-elevated)]'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-medium text-[var(--text-primary)] flex items-center gap-1.5">
                    <Cpu className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" aria-hidden="true" />
                    <span>Auto-detect</span>
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)] mt-0.5 truncate">
                    Detected: {detectedProfile.name} ({detectedProfile.ramBadge})
                  </div>
                </div>
                {mode === 'auto' && (
                  <Check className="w-4 h-4 text-[var(--accent)] shrink-0" aria-hidden="true" />
                )}
              </button>

              <div className="my-1 border-t border-[var(--border-hairline)]" />

              {DEVICE_TIER_ORDER.map((tierId) => {
                const item = DEVICE_TIER_PROFILES[tierId];
                const Icon = TIER_ICONS[tierId];
                const isSelected = mode === tierId;
                const isActiveResolved = resolvedTier === tierId;

                return (
                  <button
                    key={tierId}
                    type="button"
                    role="menuitemradio"
                    aria-checked={isSelected}
                    onClick={() => {
                      setMode(tierId);
                      setOpen(false);
                    }}
                    className={`w-full flex items-start justify-between gap-2 px-2.5 py-2 rounded-lg text-left transition-colors cursor-pointer border ${
                      isSelected
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                        : 'border-transparent hover:bg-[var(--bg-elevated)]'
                    }`}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span
                        aria-hidden="true"
                        className="mt-0.5 w-8 h-8 rounded-md border border-[var(--border-strong)] shrink-0 overflow-hidden flex flex-col"
                      >
                        <span className="flex-1" style={{ backgroundColor: item.swatches[0] }} />
                        <span className="h-2.5 flex">
                          <span className="flex-1" style={{ backgroundColor: item.swatches[1] }} />
                          <span className="flex-1" style={{ backgroundColor: item.swatches[2] }} />
                        </span>
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                          <Icon className="w-3.5 h-3.5 shrink-0 opacity-80" aria-hidden="true" />
                          <span className="truncate">{item.name}</span>
                        </div>
                        <div className="text-[11px] text-[var(--accent)] font-mono tabular-nums mt-0.5">
                          {item.shortLabel} · {item.ramBadge}
                        </div>
                        <div className="text-[11px] text-[var(--text-secondary)] leading-snug mt-0.5">
                          {item.renderNote}
                        </div>
                      </div>
                    </div>
                    {isActiveResolved && (
                      <Check
                        className="w-4 h-4 text-[var(--accent)] shrink-0 mt-1"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Developer-only Admin UI/UX Designer entry point (hidden from public & testers) */}
          {canEditUi && (
            <div className="mt-1 pt-1.5 border-t border-[var(--border-hairline)]">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  openDesigner();
                }}
                className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left border border-transparent hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Shield className="w-4 h-4 text-[var(--accent)] shrink-0" aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold text-[var(--text-primary)]">
                      Admin UI/UX Designer
                    </span>
                    <span className="block text-[10px] text-[var(--text-secondary)] truncate">
                      {hasDraftChanges
                        ? 'Draft changes waiting to publish'
                        : 'Edit theme, layout, tabs & UI layers'}
                    </span>
                  </span>
                </span>
                {hasDraftChanges && (
                  <span
                    aria-hidden="true"
                    className="w-2 h-2 rounded-full bg-[var(--accent)] shrink-0"
                  />
                )}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
