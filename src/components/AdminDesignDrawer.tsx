import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  Layers,
  Layout,
  LogOut,
  Palette,
  Plus,
  RotateCcw,
  Shield,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../firebase/AuthContext';
import { useAccess } from '../ui/AccessContext';
import { PRIMARY_ADMIN_EMAIL } from '../firebase/config';
import { useDesign } from '../ui/DesignContext';
import {
  ALL_DESIGN_TABS,
  ANNOUNCEMENT_TONES,
  DEFAULT_TIER_OPTIONS,
  DEFAULT_UI_LAYER_INPUT,
  DESIGN_PRESETS,
  DESIGN_TAB_LABELS,
  UI_DESIGN_SLOTS,
  type AnnouncementTone,
  type DesignTabId,
  type UiDesignLayerDoc,
  type UiDesignLayerInput,
  type UiDesignSlot,
  type UiDesignTargetTab,
} from '../ui/designConfig';
import { DEVICE_TIER_PROFILES, type DeviceTierMode } from '../ui/deviceTheme';

type DesignerTab = 'theme' | 'layout' | 'layers';

const TIER_LABELS: Record<DeviceTierMode, string> = {
  auto: 'Auto-detect by RAM',
  blueprint: `${DEVICE_TIER_PROFILES.blueprint.name} (${DEVICE_TIER_PROFILES.blueprint.shortLabel})`,
  command: `${DEVICE_TIER_PROFILES.command.name} (${DEVICE_TIER_PROFILES.command.shortLabel})`,
  workshop: `${DEVICE_TIER_PROFILES.workshop.name} (${DEVICE_TIER_PROFILES.workshop.shortLabel})`,
  glass: `${DEVICE_TIER_PROFILES.glass.name} (${DEVICE_TIER_PROFILES.glass.shortLabel})`,
};

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (hex: string) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-2 p-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-input)]">
      <span className="text-xs text-[var(--text-primary)]">{label}</span>
      <span className="flex items-center gap-2">
        <span className="text-[11px] font-mono text-[var(--text-secondary)] uppercase">
          {value}
        </span>
        <input
          type="color"
          aria-label={label}
          value={value}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          className="w-7 h-7 rounded cursor-pointer border border-[var(--border-strong)] bg-transparent p-0"
        />
      </span>
    </label>
  );
}

function ToggleRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label className="flex items-start justify-between gap-3 p-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-input)] cursor-pointer">
      <span className="min-w-0">
        <span className="block text-xs font-medium text-[var(--text-primary)]">{label}</span>
        {hint && (
          <span className="block text-[11px] text-[var(--text-secondary)] mt-0.5 leading-snug">
            {hint}
          </span>
        )}
      </span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 w-4 h-4 accent-[var(--accent)] shrink-0 cursor-pointer"
      />
    </label>
  );
}

function LayerEditorForm({
  initial,
  submitLabel,
  busy,
  onSubmit,
  onCancel,
}: {
  initial: UiDesignLayerInput;
  submitLabel: string;
  busy: boolean;
  onSubmit: (data: UiDesignLayerInput) => Promise<void>;
  onCancel?: () => void;
}) {
  const [form, setForm] = useState<UiDesignLayerInput>(initial);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void onSubmit(form);
      }}
      className="space-y-2.5 p-3 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)]"
    >
      <div>
        <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
          Title
        </label>
        <input
          type="text"
          required
          maxLength={64}
          value={form.title}
          onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
          className="w-full px-2.5 py-1.5 text-xs rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
          placeholder="e.g. Weekend Pack Drop"
        />
      </div>

      <div>
        <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
          Message
        </label>
        <textarea
          rows={2}
          maxLength={180}
          value={form.body}
          onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))}
          className="w-full px-2.5 py-1.5 text-xs rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)] resize-none"
          placeholder="Short message shown to users"
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
            Placement
          </label>
          <select
            value={form.slot}
            onChange={(e) => setForm((f) => ({ ...f, slot: e.target.value as UiDesignSlot }))}
            className="w-full px-2 py-1.5 text-xs rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
          >
            {UI_DESIGN_SLOTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
            Button opens
          </label>
          <select
            value={form.ctaTab}
            onChange={(e) =>
              setForm((f) => ({ ...f, ctaTab: e.target.value as UiDesignTargetTab }))
            }
            className="w-full px-2 py-1.5 text-xs rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
          >
            <option value="none">No button</option>
            {ALL_DESIGN_TABS.map((t) => (
              <option key={t} value={t}>
                {DESIGN_TAB_LABELS[t]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {form.ctaTab !== 'none' && (
        <div>
          <label className="block text-[11px] font-medium text-[var(--text-secondary)] mb-1">
            Button text
          </label>
          <input
            type="text"
            maxLength={28}
            value={form.ctaLabel}
            onChange={(e) => setForm((f) => ({ ...f, ctaLabel: e.target.value }))}
            className="w-full px-2.5 py-1.5 text-xs rounded-md border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
            placeholder="e.g. Open Builder"
          />
        </div>
      )}

      <div className="grid grid-cols-3 gap-2">
        <label className="flex flex-col gap-1 text-[10px] text-[var(--text-secondary)]">
          <span>Background</span>
          <input
            type="color"
            value={form.bgHex}
            onChange={(e) => setForm((f) => ({ ...f, bgHex: e.target.value.toUpperCase() }))}
            className="w-full h-7 rounded cursor-pointer border border-[var(--border-strong)] bg-transparent p-0"
          />
        </label>
        <label className="flex flex-col gap-1 text-[10px] text-[var(--text-secondary)]">
          <span>Text</span>
          <input
            type="color"
            value={form.textHex}
            onChange={(e) => setForm((f) => ({ ...f, textHex: e.target.value.toUpperCase() }))}
            className="w-full h-7 rounded cursor-pointer border border-[var(--border-strong)] bg-transparent p-0"
          />
        </label>
        <label className="flex flex-col gap-1 text-[10px] text-[var(--text-secondary)]">
          <span>Border</span>
          <input
            type="color"
            value={form.borderHex}
            onChange={(e) => setForm((f) => ({ ...f, borderHex: e.target.value.toUpperCase() }))}
            className="w-full h-7 rounded cursor-pointer border border-[var(--border-strong)] bg-transparent p-0"
          />
        </label>
      </div>

      <label className="flex items-center gap-2 text-xs text-[var(--text-primary)] cursor-pointer pt-0.5">
        <input
          type="checkbox"
          checked={form.enabled}
          onChange={(e) => setForm((f) => ({ ...f, enabled: e.target.checked }))}
          className="w-4 h-4 accent-[var(--accent)] cursor-pointer"
        />
        <span>Visible to all users immediately</span>
      </label>

      <div className="flex items-center gap-2 pt-1">
        <button
          type="submit"
          disabled={busy}
          className="flex-1 px-3 py-1.5 rounded-md text-xs font-semibold bg-[var(--accent)] text-[var(--accent-ink)] hover:opacity-90 disabled:opacity-50 cursor-pointer"
        >
          {busy ? 'Saving...' : submitLabel}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-3 py-1.5 rounded-md text-xs font-medium border border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

export function AdminDesignDrawer() {
  const { user, authReady, isAdmin, roleChecking, authError, signInWithGoogle, signOutUser } =
    useAuth();
  const { isDeveloper, lock } = useAccess();
  const canOpenDesigner = isAdmin || isDeveloper;
  const {
    draftConfig,
    hasDraftChanges,
    uiLayers,
    designerOpen,
    publishing,
    publishError,
    publishSuccess,
    layerBusyId,
    layerError,
    closeDesigner,
    updateDraft,
    applyPreset,
    discardDraft,
    resetDraftToDefaults,
    publishDraft,
    addLayer,
    editLayer,
    removeLayer,
    moveLayerOrder,
  } = useDesign();

  const [tab, setTab] = useState<DesignerTab>('theme');
  const [creatingLayer, setCreatingLayer] = useState(false);
  const [editingLayerId, setEditingLayerId] = useState<string | null>(null);

  useEffect(() => {
    if (!designerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDesigner();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [designerOpen, closeDesigner]);

  if (!designerOpen) return null;

  const toggleVisibleTab = (tabId: DesignTabId) => {
    const exists = draftConfig.visibleTabs.includes(tabId);
    if (exists && draftConfig.visibleTabs.length <= 1) return;
    const next = exists
      ? draftConfig.visibleTabs.filter((t) => t !== tabId)
      : [...draftConfig.visibleTabs, tabId];
    updateDraft({ visibleTabs: next });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/55"
      role="dialog"
      aria-modal="true"
      aria-label="Admin UI and UX Designer"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeDesigner();
      }}
    >
      <div className="w-full sm:w-[400px] max-w-full h-full flex flex-col border-l border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-2xl">
        {/* Drawer Header */}
        <div className="shrink-0 px-4 py-3 border-b border-[var(--border-hairline)] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Shield className="w-4 h-4 text-[var(--accent)] shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <h2 className="font-display text-sm font-semibold truncate">
                Admin UI/UX Designer
              </h2>
              <p className="text-[11px] text-[var(--text-secondary)] truncate">
                {canOpenDesigner ? 'Live draft preview active' : 'Developer access key required'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeDesigner}
            aria-label="Close Admin Designer"
            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Auth Gate when neither Developer Key nor verified Admin is active */}
        {!canOpenDesigner && (!authReady || roleChecking) ? (
          <div className="flex-1 flex items-center justify-center p-6 text-center text-xs text-[var(--text-secondary)]">
            Checking admin access...
          </div>
        ) : !canOpenDesigner ? (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center gap-4">
            <div className="w-12 h-12 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] flex items-center justify-center">
              <Shield className="w-6 h-6 text-[var(--accent)]" aria-hidden="true" />
            </div>
            <div className="space-y-1.5 max-w-[300px]">
              <h3 className="font-display text-base font-semibold">Developer Access Required</h3>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                Open the <span className="font-semibold text-[var(--text-primary)]">Under Development</span> section and unlock with the Developer access key to access Admin UI/UX controls.
              </p>
            </div>
          </div>
        ) : (
          <>
            {/* Admin Account Strip */}
            <div className="shrink-0 px-4 py-2 bg-[var(--bg-input)] border-b border-[var(--border-hairline)] flex items-center justify-between gap-2 text-[11px]">
              <span className="text-[var(--text-secondary)] truncate">
                {isAdmin ? (
                  <>
                    Cloud Owner: <span className="text-[var(--text-primary)] font-mono">{user?.email}</span>
                  </>
                ) : (
                  <>
                    Mode: <span className="text-[var(--accent)] font-semibold">Developer Key (Local Draft)</span>
                  </>
                )}
              </span>
              <button
                type="button"
                onClick={() => {
                  if (isDeveloper) void lock();
                  if (user) void signOutUser();
                  closeDesigner();
                }}
                className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
              >
                <LogOut className="w-3 h-3" aria-hidden="true" />
                {isDeveloper ? 'Lock' : 'Sign out'}
              </button>
            </div>
            {isDeveloper && !isAdmin && (
              <div className="shrink-0 px-4 py-2 bg-[#E59A38]/10 border-b border-[#E59A38]/25 flex items-center justify-between gap-2 text-[11px]">
                <span className="text-[#FDE68A] leading-snug">
                  Preview edits live now. Link <span className="font-mono">{PRIMARY_ADMIN_EMAIL}</span> to publish globally.
                </span>
                <button
                  type="button"
                  onClick={() => void signInWithGoogle()}
                  className="px-2.5 py-1 rounded-md text-[10px] font-semibold bg-[#E59A38] text-[#141008] hover:bg-[#F2AD4E] shrink-0 cursor-pointer"
                >
                  Sync Cloud
                </button>
              </div>
            )}
            {authError && (
              <div className="shrink-0 px-4 py-1.5 bg-rose-500/10 border-b border-rose-500/25 text-[11px] text-rose-200">
                {authError}
              </div>
            )}

            {/* Section Tabs */}
            <div
              role="tablist"
              aria-label="Design sections"
              className="shrink-0 grid grid-cols-3 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]"
            >
              {(
                [
                  { id: 'theme', label: 'Theme', Icon: Palette },
                  { id: 'layout', label: 'Layout', Icon: Layout },
                  { id: 'layers', label: 'UI Layers', Icon: Layers },
                ] as const
              ).map(({ id, label, Icon }) => {
                const active = tab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setTab(id)}
                    className={`relative flex items-center justify-center gap-1.5 py-2.5 text-xs font-medium cursor-pointer transition-colors ${
                      active
                        ? 'text-[var(--text-primary)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Icon
                      className={`w-3.5 h-3.5 ${active ? 'text-[var(--accent)]' : ''}`}
                      aria-hidden="true"
                    />
                    <span>{label}</span>
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0 left-3 right-3 h-[2px] bg-[var(--accent)]"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {tab === 'theme' && (
                <>
                  <section className="space-y-2">
                    <h3 className="text-xs font-semibold text-[var(--text-primary)]">
                      Quick Theme Presets
                    </h3>
                    <div className="grid grid-cols-2 gap-2">
                      {DESIGN_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => applyPreset(preset)}
                          className="p-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-input)] hover:border-[var(--accent)] text-left transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-1 mb-1.5">
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-white/20"
                              style={{ backgroundColor: preset.colors.accentHex }}
                            />
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-white/20"
                              style={{ backgroundColor: preset.colors.bgHex }}
                            />
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-white/20"
                              style={{ backgroundColor: preset.colors.surfaceHex }}
                            />
                          </div>
                          <div className="text-xs font-semibold text-[var(--text-primary)]">
                            {preset.name}
                          </div>
                          <div className="text-[10px] text-[var(--text-secondary)]">
                            {preset.tagline}
                          </div>
                        </button>
                      ))}
                    </div>
                  </section>

                  <ToggleRow
                    label="Use custom brand colors"
                    hint="Override all device-grade theme palettes with your colors below."
                    checked={draftConfig.useCustomColors}
                    onChange={(v) => updateDraft({ useCustomColors: v })}
                  />

                  <section className="space-y-2">
                    <h3 className="text-xs font-semibold text-[var(--text-primary)]">
                      Brand &amp; Surface Colors
                    </h3>
                    <div className="space-y-1.5">
                      <ColorField
                        label="Accent color"
                        value={draftConfig.accentHex}
                        onChange={(v) => updateDraft({ accentHex: v, useCustomColors: true })}
                      />
                      <ColorField
                        label="Accent hover"
                        value={draftConfig.accentHoverHex}
                        onChange={(v) => updateDraft({ accentHoverHex: v, useCustomColors: true })}
                      />
                      <ColorField
                        label="Button text on accent"
                        value={draftConfig.accentInkHex}
                        onChange={(v) => updateDraft({ accentInkHex: v, useCustomColors: true })}
                      />
                      <ColorField
                        label="App background"
                        value={draftConfig.bgHex}
                        onChange={(v) => updateDraft({ bgHex: v, useCustomColors: true })}
                      />
                      <ColorField
                        label="Panels & header"
                        value={draftConfig.surfaceHex}
                        onChange={(v) => updateDraft({ surfaceHex: v, useCustomColors: true })}
                      />
                      <ColorField
                        label="Borders & dividers"
                        value={draftConfig.borderHex}
                        onChange={(v) => updateDraft({ borderHex: v, useCustomColors: true })}
                      />
                      <ColorField
                        label="Primary text"
                        value={draftConfig.textHex}
                        onChange={(v) => updateDraft({ textHex: v, useCustomColors: true })}
                      />
                    </div>
                  </section>

                  <section className="space-y-3">
                    <h3 className="text-xs font-semibold text-[var(--text-primary)]">
                      Shape &amp; Typography
                    </h3>
                    <div className="p-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-input)] space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span>Corner roundness</span>
                        <span className="font-mono text-[var(--accent)] tabular-nums">
                          {draftConfig.radiusPx}px
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={20}
                        step={1}
                        aria-label="Corner roundness"
                        value={draftConfig.radiusPx}
                        onChange={(e) => updateDraft({ radiusPx: Number(e.target.value) })}
                        className="studio-slider w-full"
                      />
                    </div>

                    <div className="p-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-input)] space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span>Text size scale</span>
                        <span className="font-mono text-[var(--accent)] tabular-nums">
                          {Math.round(draftConfig.fontScale * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.85}
                        max={1.2}
                        step={0.05}
                        aria-label="Text size scale"
                        value={draftConfig.fontScale}
                        onChange={(e) => updateDraft({ fontScale: Number(e.target.value) })}
                        className="studio-slider w-full"
                      />
                    </div>

                    <ToggleRow
                      label="Compact top header"
                      hint="Reduces top navigation height for extra 3D workspace."
                      checked={draftConfig.compactHeader}
                      onChange={(v) => updateDraft({ compactHeader: v })}
                    />
                  </section>
                </>
              )}

              {tab === 'layout' && (
                <>
                  <section className="space-y-2">
                    <h3 className="text-xs font-semibold text-[var(--text-primary)]">
                      Device UI Grade Control
                    </h3>
                    <label className="block space-y-1">
                      <span className="text-[11px] text-[var(--text-secondary)]">
                        Default UI theme for visitors
                      </span>
                      <select
                        value={draftConfig.defaultTier}
                        onChange={(e) =>
                          updateDraft({ defaultTier: e.target.value as DeviceTierMode })
                        }
                        className="w-full px-2.5 py-2 text-xs rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] text-[var(--text-primary)]"
                      >
                        {DEFAULT_TIER_OPTIONS.map((t) => (
                          <option key={t} value={t}>
                            {TIER_LABELS[t]}
                          </option>
                        ))}
                      </select>
                    </label>
                    <ToggleRow
                      label="Lock UI grade for regular users"
                      hint="When enabled, non-admin visitors always see the default theme selected above."
                      checked={draftConfig.lockTierForUsers}
                      onChange={(v) => updateDraft({ lockTierForUsers: v })}
                    />
                  </section>

                  <section className="space-y-2">
                    <h3 className="text-xs font-semibold text-[var(--text-primary)]">
                      Header &amp; Branding
                    </h3>
                    <label className="block space-y-1">
                      <span className="text-[11px] text-[var(--text-secondary)]">
                        Brand subtitle (optional)
                      </span>
                      <input
                        type="text"
                        maxLength={32}
                        value={draftConfig.brandSubtitle}
                        onChange={(e) => updateDraft({ brandSubtitle: e.target.value })}
                        placeholder="e.g. Beta, Pro, v2"
                        className="w-full px-2.5 py-2 text-xs rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] text-[var(--text-primary)]"
                      />
                    </label>
                    <ToggleRow
                      label="Show Get App button"
                      checked={draftConfig.showGetAppButton}
                      onChange={(v) => updateDraft({ showGetAppButton: v })}
                    />
                    <ToggleRow
                      label="Show Change UI button to users"
                      hint="You will always keep a discreet Admin shield trigger so you never get locked out."
                      checked={draftConfig.showChangeUiButton}
                      onChange={(v) => updateDraft({ showChangeUiButton: v })}
                    />
                  </section>

                  <section className="space-y-2">
                    <h3 className="text-xs font-semibold text-[var(--text-primary)]">
                      Visible Navigation Tabs
                    </h3>
                    <p className="text-[11px] text-[var(--text-secondary)]">
                      At least one tab must remain visible.
                    </p>
                    <div className="space-y-1.5">
                      {ALL_DESIGN_TABS.map((tabId) => {
                        const checked = draftConfig.visibleTabs.includes(tabId);
                        const onlyOne = checked && draftConfig.visibleTabs.length <= 1;
                        return (
                          <label
                            key={tabId}
                            className={`flex items-center justify-between px-3 py-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-input)] ${
                              onlyOne ? 'opacity-65 cursor-not-allowed' : 'cursor-pointer'
                            }`}
                          >
                            <span className="text-xs font-medium text-[var(--text-primary)]">
                              {DESIGN_TAB_LABELS[tabId]}
                            </span>
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={onlyOne}
                              onChange={() => toggleVisibleTab(tabId)}
                              className="w-4 h-4 accent-[var(--accent)] cursor-pointer"
                            />
                          </label>
                        );
                      })}
                    </div>
                  </section>

                  <section className="space-y-2">
                    <h3 className="text-xs font-semibold text-[var(--text-primary)]">
                      Top Announcement Strip
                    </h3>
                    <ToggleRow
                      label="Show announcement banner"
                      checked={draftConfig.announcementEnabled}
                      onChange={(v) => updateDraft({ announcementEnabled: v })}
                    />
                    {draftConfig.announcementEnabled && (
                      <div className="space-y-2">
                        <textarea
                          rows={2}
                          maxLength={140}
                          value={draftConfig.announcementText}
                          onChange={(e) => updateDraft({ announcementText: e.target.value })}
                          placeholder="e.g. New Hex Base update is live — export now!"
                          className="w-full px-2.5 py-2 text-xs rounded-lg border border-[var(--border-strong)] bg-[var(--bg-input)] text-[var(--text-primary)] resize-none"
                        />
                        <div className="grid grid-cols-4 gap-1.5">
                          {ANNOUNCEMENT_TONES.map((tone) => (
                            <button
                              key={tone}
                              type="button"
                              onClick={() => updateDraft({ announcementTone: tone as AnnouncementTone })}
                              className={`py-1.5 rounded-md text-[11px] font-medium capitalize border cursor-pointer ${
                                draftConfig.announcementTone === tone
                                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                                  : 'border-[var(--border-hairline)] bg-[var(--bg-input)] text-[var(--text-secondary)]'
                              }`}
                            >
                              {tone}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </section>
                </>
              )}

              {tab === 'layers' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-xs font-semibold text-[var(--text-primary)]">
                        Live UI/UX Layers
                      </h3>
                      <p className="text-[11px] text-[var(--text-secondary)]">
                        Add banners, notice cards, floating badges, or bottom ribbons.
                      </p>
                    </div>
                    {!creatingLayer && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingLayerId(null);
                          setCreatingLayer(true);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold bg-[var(--accent)] text-[var(--accent-ink)] shrink-0 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        Add Layer
                      </button>
                    )}
                  </div>

                  {layerError && (
                    <p className="text-[11px] px-2.5 py-2 rounded-md border border-rose-500/40 bg-rose-500/10 text-rose-200">
                      {layerError}
                    </p>
                  )}

                  {creatingLayer && (
                    <LayerEditorForm
                      initial={{ ...DEFAULT_UI_LAYER_INPUT, order: uiLayers.length }}
                      submitLabel="Publish UI Layer"
                      busy={layerBusyId === 'new'}
                      onCancel={() => setCreatingLayer(false)}
                      onSubmit={async (data) => {
                        const ok = await addLayer(data);
                        if (ok) setCreatingLayer(false);
                      }}
                    />
                  )}

                  {uiLayers.length === 0 && !creatingLayer ? (
                    <div className="p-5 rounded-lg border border-dashed border-[var(--border-strong)] text-center text-xs text-[var(--text-secondary)]">
                      No custom UI layers yet. Tap <strong className="text-[var(--text-primary)]">Add Layer</strong> to place a banner, notice, or badge anywhere on the app.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {uiLayers.map((layer: UiDesignLayerDoc) => {
                        const isEditing = editingLayerId === layer.id;
                        const busy = layerBusyId === layer.id;
                        if (isEditing) {
                          return (
                            <LayerEditorForm
                              key={layer.id}
                              initial={{
                                title: layer.title,
                                body: layer.body,
                                slot: layer.slot,
                                ctaLabel: layer.ctaLabel,
                                ctaTab: layer.ctaTab,
                                bgHex: layer.bgHex,
                                textHex: layer.textHex,
                                borderHex: layer.borderHex,
                                order: layer.order,
                                enabled: layer.enabled,
                              }}
                              submitLabel="Save Layer"
                              busy={busy}
                              onCancel={() => setEditingLayerId(null)}
                              onSubmit={async (data) => {
                                const ok = await editLayer(layer.id, data);
                                if (ok) setEditingLayerId(null);
                              }}
                            />
                          );
                        }

                        const slotLabel =
                          UI_DESIGN_SLOTS.find((s) => s.id === layer.slot)?.label ?? layer.slot;

                        return (
                          <div
                            key={layer.id}
                            className="p-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-input)] space-y-2"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5">
                                  <span
                                    className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/25"
                                    style={{ backgroundColor: layer.borderHex }}
                                  />
                                  <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                                    {layer.title}
                                  </span>
                                </div>
                                <div className="text-[10px] text-[var(--text-secondary)] mt-0.5">
                                  {slotLabel} · {layer.enabled ? 'Visible' : 'Hidden'}
                                </div>
                              </div>
                              <div className="flex items-center gap-0.5 shrink-0">
                                <button
                                  type="button"
                                  disabled={busy}
                                  aria-label={`Move ${layer.title} up`}
                                  onClick={() => void moveLayerOrder(layer.id, -1)}
                                  className="p-1 rounded text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer disabled:opacity-40"
                                >
                                  <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  disabled={busy}
                                  aria-label={`Move ${layer.title} down`}
                                  onClick={() => void moveLayerOrder(layer.id, 1)}
                                  className="p-1 rounded text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer disabled:opacity-40"
                                >
                                  <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                                <button
                                  type="button"
                                  disabled={busy}
                                  aria-label={layer.enabled ? `Hide ${layer.title}` : `Show ${layer.title}`}
                                  onClick={() => void editLayer(layer.id, { enabled: !layer.enabled })}
                                  className="p-1 rounded text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer disabled:opacity-40"
                                >
                                  {layer.enabled ? (
                                    <Eye className="w-3.5 h-3.5 text-[var(--accent)]" aria-hidden="true" />
                                  ) : (
                                    <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  disabled={busy}
                                  aria-label={`Delete ${layer.title}`}
                                  onClick={() => void removeLayer(layer.id)}
                                  className="p-1 rounded text-[var(--text-secondary)] hover:text-rose-400 cursor-pointer disabled:opacity-40"
                                >
                                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                              </div>
                            </div>

                            {layer.body && (
                              <p className="text-[11px] text-[var(--text-secondary)] line-clamp-2">
                                {layer.body}
                              </p>
                            )}

                            <button
                              type="button"
                              onClick={() => {
                                setCreatingLayer(false);
                                setEditingLayerId(layer.id);
                              }}
                              className="text-[11px] font-medium text-[var(--accent)] hover:underline cursor-pointer"
                            >
                              Edit layer
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Footer Publish Bar */}
            <div className="shrink-0 p-3.5 border-t border-[var(--border-hairline)] bg-[var(--bg-input)] space-y-2">
              {publishError && (
                <p className="text-[11px] text-rose-300 leading-snug">{publishError}</p>
              )}
              {publishSuccess && (
                <p className="text-[11px] text-emerald-400 flex items-center gap-1">
                  <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{publishSuccess}</span>
                </p>
              )}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={resetDraftToDefaults}
                  title="Reset draft to default theme"
                  className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs font-medium border border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  Reset
                </button>
                {hasDraftChanges && (
                  <button
                    type="button"
                    onClick={discardDraft}
                    className="px-2.5 py-2 rounded-lg text-xs font-medium border border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
                  >
                    Discard
                  </button>
                )}
                <button
                  type="button"
                  disabled={publishing || !hasDraftChanges}
                  onClick={() => void publishDraft()}
                  className="flex-1 px-3 py-2 rounded-lg text-xs font-semibold bg-[var(--accent)] text-[var(--accent-ink)] hover:opacity-90 disabled:opacity-45 cursor-pointer"
                >
                  {publishing
                    ? 'Publishing...'
                    : hasDraftChanges
                    ? 'Publish Live'
                    : 'All Changes Live'}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
