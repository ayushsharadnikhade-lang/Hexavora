import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Check,
  Copy,
  Crosshair,
  Download,
  Eye,
  RotateCw,
  ShieldCheck,
  Sparkles,
  Volume2,
  Wrench,
  Zap,
} from 'lucide-react';
import { GAME_COMPAT_PROFILES, type GameCompatMode } from '../mc/compat';
import {
  ARMORY_TABLE_BLOCK_ID,
  ARMORY_TABLE_RECIPE,
  buildNeonArsenalMcAddon,
  buildWeaponLoadoutCubes,
  computeEffectiveWeaponStats,
  DEFAULT_NEON_ARSENAL_CONFIG,
  ENERGY_CELL_ITEM_ID,
  NEON_ATTACHMENTS,
  NEON_NAMESPACE,
  NEON_SCOPE_BY_ID,
  NEON_SCOPES,
  NEON_THEME_BY_ID,
  NEON_THEMES,
  NEON_WEAPONS,
  type AttachmentId,
  type GunId,
  type NeonArsenalConfig,
  type NeonSoundName,
  type ScopeId,
  type TracerDensity,
  type WeaponLoadout,
} from '../mc/neonArsenal';
import { playNeonSfx } from '../mc/neonAudio';
import {
  drawWeaponSilhouette,
  renderAllNeonArsenalAssets,
  renderArmoryTableFaceCanvas,
  renderEnergyCellIconCanvas,
  renderWeaponIconCanvas,
} from '../mc/neonRenderer';
import { NeonWeaponViewport3D, type NeonPreviewKind } from './NeonWeaponViewport3D';
import { MinecraftCraftingGrid } from './MinecraftCraftingGrid';

interface NeonArsenalPanelProps {
  gameCompat?: GameCompatMode;
  onGameCompatChange?: (mode: GameCompatMode) => void;
}


const ENERGY_CELL_RECIPE: { pattern: [string, string, string]; key: Record<string, string> } = {
  pattern: [' G ', 'CRC', ' I '],
  key: {
    G: 'minecraft:amethyst_shard',
    C: 'minecraft:copper_ingot',
    R: 'minecraft:redstone',
    I: 'minecraft:iron_ingot',
  },
};

type SelectedEntryId = GunId | 'energy_cell' | 'armory_table';

const SFX_PREVIEW_BUTTONS: { id: NeonSoundName; label: string }[] = [
  { id: 'rail_sniper', label: 'Rail' },
  { id: 'suppressor_shot', label: 'Silenced' },
  { id: 'reload_start', label: 'Reload' },
  { id: 'scope_toggle', label: 'Scope' },
  { id: 'armory_attach', label: 'Attach' },
  { id: 'hit_headshot', label: 'Headshot' },
  { id: 'ricochet', label: 'Ricochet' },
  { id: 'overheat', label: 'Overheat' },
];

export function NeonArsenalPanel({
  gameCompat = 'universal',
  onGameCompatChange,
}: NeonArsenalPanelProps) {
  const [config, setConfig] = useState<NeonArsenalConfig>(() => ({
    ...DEFAULT_NEON_ARSENAL_CONFIG,
    compat: gameCompat,
  }));
  const [selectedId, setSelectedId] = useState<SelectedEntryId>('rail_sniper');
  const [viewMode, setViewMode] = useState<'3d' | 'blueprint'>('3d');
  const [autoSpin, setAutoSpin] = useState(true);
  const [fireSignal, setFireSignal] = useState(0);
  const [scopeId, setScopeId] = useState<ScopeId>('tactical');
  const [attachments, setAttachments] = useState<AttachmentId[]>(['laser_sight']);
  const [showGlowCore, setShowGlowCore] = useState(true);
  const [scopeAdsOpen, setScopeAdsOpen] = useState(false);
  const [lastSfx, setLastSfx] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [copiedCmd, setCopiedCmd] = useState(false);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    setConfig((prev) => (prev.compat === gameCompat ? prev : { ...prev, compat: gameCompat }));
  }, [gameCompat]);

  const theme = NEON_THEME_BY_ID[config.themeId] ?? NEON_THEMES[0];
  const selectedWeapon = useMemo(
    () =>
      selectedId === 'energy_cell' || selectedId === 'armory_table'
        ? null
        : NEON_WEAPONS.find((w) => w.id === selectedId) ?? NEON_WEAPONS[0],
    [selectedId]
  );

  const previewKind: NeonPreviewKind =
    selectedId === 'armory_table'
      ? 'armory_table'
      : selectedId === 'energy_cell'
        ? 'energy_cell'
        : 'weapon';

  const loadout: WeaponLoadout = useMemo(
    () => ({ scope: scopeId, attachments, showGlowCore }),
    [scopeId, attachments, showGlowCore]
  );

  const effectiveStats = useMemo(
    () => (selectedWeapon ? computeEffectiveWeaponStats(selectedWeapon, loadout) : null),
    [selectedWeapon, loadout]
  );

  const activeScopeSpec = NEON_SCOPE_BY_ID[scopeId];

  // Crisp thumbnails for weapons, energy cell, and Armory Workbench
  const rosterIcons = useMemo(() => {
    const map = {} as Record<SelectedEntryId, string>;
    for (const w of NEON_WEAPONS) {
      try {
        map[w.id] = renderWeaponIconCanvas(w, theme).toDataURL('image/png');
      } catch {
        map[w.id] = '';
      }
    }
    try {
      map.energy_cell = renderEnergyCellIconCanvas(theme).toDataURL('image/png');
    } catch {
      map.energy_cell = '';
    }
    try {
      map.armory_table = renderArmoryTableFaceCanvas(theme, 'top').toDataURL('image/png');
    } catch {
      map.armory_table = '';
    }
    return map;
  }, [theme]);

  const activeGiveCmd =
    selectedId === 'armory_table'
      ? `/give @s ${ARMORY_TABLE_BLOCK_ID}`
      : selectedId === 'energy_cell'
        ? `/give @s ${ENERGY_CELL_ITEM_ID} 64`
        : `/give @s ${NEON_NAMESPACE}:${selectedId}`;

  const activeRecipe =
    selectedId === 'armory_table'
      ? { pattern: ARMORY_TABLE_RECIPE.pattern, key: ARMORY_TABLE_RECIPE.key, count: 1 }
      : selectedWeapon
        ? { pattern: selectedWeapon.recipePattern, key: selectedWeapon.recipeKey, count: 1 }
        : { ...ENERGY_CELL_RECIPE, count: 4 };

  const activeLoadoutCubes = useMemo(
    () => (selectedWeapon ? buildWeaponLoadoutCubes(selectedWeapon, loadout) : []),
    [selectedWeapon, loadout]
  );

  const triggerSfx = (name: NeonSoundName, volume = 0.72) => {
    setLastSfx(name);
    if (config.enableCustomSounds !== false) {
      void playNeonSfx(name, volume);
    }
    window.setTimeout(() => {
      setLastSfx((cur) => (cur === name ? null : cur));
    }, 650);
  };

  const handleScopeSelect = (next: ScopeId) => {
    setScopeId(next);
    setConfig((prev) => ({ ...prev, defaultScope: next }));
    triggerSfx('scope_toggle', 0.6);
  };

  const handleAttachmentToggle = (attId: AttachmentId) => {
    setAttachments((prev) => {
      const exists = prev.includes(attId);
      const next = exists ? prev.filter((id) => id !== attId) : [...prev, attId];
      setConfig((cfg) => ({ ...cfg, defaultAttachments: next }));
      return next;
    });
    triggerSfx('armory_attach', 0.68);
  };

  const handleTestFire = () => {
    setFireSignal((n) => n + 1);
    if (effectiveStats) {
      triggerSfx(effectiveStats.soundKey as NeonSoundName, 0.78);
    }
  };

  // Render crisp 2D Blueprint schematic canvas when Blueprint view is active
  useEffect(() => {
    if (viewMode !== 'blueprint') return;
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const w = 640;
    const h = 300;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = '#090D16';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = `${theme.primaryHex}22`;
    ctx.lineWidth = 1;
    for (let x = 0; x <= w; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 0; y <= h; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    const aura = ctx.createRadialGradient(w * 0.5, h * 0.5, 20, w * 0.5, h * 0.5, 250);
    aura.addColorStop(0, `${theme.primaryHex}28`);
    aura.addColorStop(0.55, `${theme.secondaryHex}10`);
    aura.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = aura;
    ctx.fillRect(0, 0, w, h);

    if (selectedWeapon) {
      ctx.save();
      const beamY = h * 0.44;
      const beamGrad = ctx.createLinearGradient(w * 0.62, beamY, w, beamY);
      const beamColor = selectedWeapon.scopeZoom ? theme.secondaryHex : theme.primaryHex;
      beamGrad.addColorStop(0, beamColor);
      beamGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.strokeStyle = beamGrad;
      ctx.lineWidth = attachments.includes('suppressor') ? 2 : selectedWeapon.scopeZoom ? 4 : 2.5;
      ctx.shadowColor = beamColor;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(w * 0.64, beamY);
      ctx.lineTo(w - 16, beamY);
      ctx.stroke();
      ctx.restore();

      drawWeaponSilhouette(ctx, selectedWeapon, theme, w, h, {
        glow: true,
        paddingRatio: 0.16,
        cubesOverride: activeLoadoutCubes,
      });
    } else if (previewKind === 'armory_table') {
      const topCanvas = renderArmoryTableFaceCanvas(theme, 'top');
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(topCanvas, w / 2 - 104, h / 2 - 104, 208, 208);
    } else {
      const cellCanvas = renderEnergyCellIconCanvas(theme);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(cellCanvas, w / 2 - 110, h / 2 - 110, 220, 220);
    }

    ctx.strokeStyle = `${theme.primaryHex}66`;
    ctx.lineWidth = 2;
    const m = 18;
    const t = 14;
    ctx.beginPath();
    ctx.moveTo(m, m + t);
    ctx.lineTo(m, m);
    ctx.lineTo(m + t, m);
    ctx.moveTo(w - m - t, m);
    ctx.lineTo(w - m, m);
    ctx.lineTo(w - m, m + t);
    ctx.moveTo(m, h - m - t);
    ctx.lineTo(m, h - m);
    ctx.lineTo(m + t, h - m);
    ctx.moveTo(w - m - t, h - m);
    ctx.lineTo(w - m, h - m);
    ctx.lineTo(w - m, h - m - t);
    ctx.stroke();
  }, [selectedWeapon, previewKind, theme, viewMode, activeLoadoutCubes, attachments]);

  const handleCopyCommand = async () => {
    try {
      await navigator.clipboard.writeText(activeGiveCmd);
      setCopiedCmd(true);
      window.setTimeout(() => setCopiedCmd(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted iframes
    }
  };

  const handleExport = async () => {
    setExporting(true);
    setExportError(null);
    setExportNotice(null);
    try {
      const assets = await renderAllNeonArsenalAssets(config.themeId);
      const built = await buildNeonArsenalMcAddon(config, assets);

      const url = URL.createObjectURL(built.blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = built.filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);

      setExportNotice(
        `Downloaded ${built.filename} (${built.weaponCount} guns, ${built.glowCoreCount} Glow Core modes, ${built.soundCount} .ogg SFX, ${built.particleCount} FX particles, ${built.attachmentCount} attachments/scopes${built.hasArmoryTable ? ', Armory Workbench' : ''}${built.recipeCount > 0 ? `, ${built.recipeCount} recipes` : ''}). Activate both packs — no experimental toggles needed!`
      );
      window.setTimeout(() => setExportNotice(null), 10000);
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : 'Could not build the Neon Guns add-on.'
      );
    } finally {
      setExporting(false);
    }
  };

  const activeTitle =
    selectedId === 'armory_table'
      ? 'Armory Workbench'
      : selectedWeapon
        ? selectedWeapon.name
        : 'Neon Energy Cell';

  return (
    <div className="flex-1 flex flex-col-reverse lg:flex-row min-h-0">
      {/* Left Inspector Rail */}
      <aside
        aria-label="Sci-Fi Neon gun add-on settings"
        className="w-full lg:w-[376px] shrink-0 bg-[#12181E] lg:border-r border-t lg:border-t-0 border-[#232E38] lg:overflow-y-auto pb-20 lg:pb-0"
      >
        <div className="divide-y divide-[#1F2933]">
          {/* Glow Core Power Attachment (All 5 bundled!) */}
          <section className="p-4 space-y-2.5 bg-[#0E1318]">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-sm font-semibold text-[#F1F5F8] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" style={{ color: theme.primaryHex }} aria-hidden="true" />
                Glow Core power attachment
              </h2>
              <span className="text-[10px] font-mono text-[#4ADE80]">
                All 5 bundled
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {NEON_THEMES.map((t) => {
                const active = config.themeId === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    aria-label={`${t.name} Glow Core`}
                    aria-pressed={active}
                    onClick={() => {
                      setConfig((prev) => ({ ...prev, themeId: t.id }));
                      triggerSfx('armory_attach', 0.56);
                    }}
                    className={`p-1 rounded-md border flex flex-col items-center gap-1 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1A242E] border-white/70 text-[#F1F5F8]'
                        : 'bg-[#12181E] border-[#232E38] text-[#8C9FB0] hover:border-[#3A4A5A]'
                    }`}
                  >
                    <span
                      className="w-full h-4 rounded-sm"
                      style={{
                        background: `linear-gradient(90deg, ${t.primaryHex} 0%, ${t.secondaryHex} 100%)`,
                      }}
                    />
                    <span className="text-[9.5px] leading-none truncate w-full text-center">
                      {t.name.split(' ')[0]}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <span className="text-[10.5px] text-[#97A8B8]">
                Active: <span className="font-semibold" style={{ color: theme.primaryHex }}>{theme.name}</span>
              </span>
              <label className="inline-flex items-center gap-1.5 text-[10.5px] text-[#C6D4E0] cursor-pointer">
                <input
                  type="checkbox"
                  checked={showGlowCore}
                  onChange={(e) => {
                    setShowGlowCore(e.target.checked);
                    triggerSfx('armory_attach', 0.5);
                  }}
                  className="rounded border-[#334250] bg-[#12181E] accent-[#E59A38]"
                />
                <span>Show Core pod</span>
              </label>
            </div>
          </section>

          {/* 5-Gun Roster + Armory Workbench + Energy Cell */}
          <section className="p-4 space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-[#F1F5F8]">
                Arsenal roster (5 + bench + ammo)
              </h2>
              <span className="text-[10.5px] font-mono text-[#7E92A4]">No player.json</span>
            </div>

            <div className="grid grid-cols-1 gap-1.5">
              {NEON_WEAPONS.map((w) => {
                const active = selectedId === w.id;
                const thumb = rosterIcons[w.id];
                return (
                  <button
                    key={w.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedId(w.id)}
                    className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-md border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#18222C] border-[#E59A38] text-[#F1F5F8]'
                        : 'bg-[#0E1318] border-[#232E38] text-[#C6D4E0] hover:border-[#3A4A5A]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-10 h-10 rounded bg-[#070B13] border border-[#232E38] shrink-0 flex items-center justify-center overflow-hidden">
                        {thumb ? (
                          <img src={thumb} alt="" className="w-9 h-9 object-contain" />
                        ) : (
                          <span
                            className="w-2.5 h-2.5 rounded-full"
                            style={{ backgroundColor: w.scopeZoom ? theme.secondaryHex : theme.primaryHex }}
                          />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">{w.name}</div>
                        <div className="text-[10px] text-[#7E92A4] truncate">{w.role}</div>
                      </div>
                    </div>
                    <div className="text-right shrink-0 font-mono">
                      <div className="text-[10.5px] text-[#F2AD4E]">
                        {w.pellets > 1 ? `${w.damage}×${w.pellets}` : w.damage} dmg
                      </div>
                      <div className="text-[9.5px] text-[#7E92A4]">{w.magSize} mag</div>
                    </div>
                  </button>
                );
              })}

              <button
                type="button"
                aria-pressed={selectedId === 'armory_table'}
                onClick={() => {
                  setSelectedId('armory_table');
                  setScopeAdsOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-md border text-left transition-colors cursor-pointer ${
                  selectedId === 'armory_table'
                    ? 'bg-[#18222C] border-[#E59A38] text-[#F1F5F8]'
                    : 'bg-[#0E1318] border-[#232E38] text-[#C6D4E0] hover:border-[#3A4A5A]'
                }`}
              >
                <div className="min-w-0 flex items-center gap-2">
                  <div className="w-10 h-10 rounded bg-[#070B13] border border-[#232E38] shrink-0 flex items-center justify-center overflow-hidden">
                    {rosterIcons.armory_table ? (
                      <img
                        src={rosterIcons.armory_table}
                        alt=""
                        className="w-9 h-9 object-contain"
                        style={{ imageRendering: 'pixelated' }}
                      />
                    ) : (
                      <Wrench className="w-4 h-4" style={{ color: theme.secondaryHex }} aria-hidden="true" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold truncate">Armory Workbench</div>
                    <div className="text-[10px] text-[#7E92A4] truncate">Weld scopes &amp; forge cells</div>
                  </div>
                </div>
                <span className="text-[10px] font-mono text-[#7E92A4] shrink-0">Block</span>
              </button>

              <button
                type="button"
                aria-pressed={selectedId === 'energy_cell'}
                onClick={() => {
                  setSelectedId('energy_cell');
                  setScopeAdsOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-md border text-left transition-colors cursor-pointer ${
                  selectedId === 'energy_cell'
                    ? 'bg-[#18222C] border-[#E59A38] text-[#F1F5F8]'
                    : 'bg-[#0E1318] border-[#232E38] text-[#C6D4E0] hover:border-[#3A4A5A]'
                }`}
              >
                <div className="min-w-0 flex items-center gap-2">
                  <div className="w-10 h-10 rounded bg-[#070B13] border border-[#232E38] shrink-0 flex items-center justify-center overflow-hidden">
                    {rosterIcons.energy_cell ? (
                      <img src={rosterIcons.energy_cell} alt="" className="w-9 h-9 object-contain" />
                    ) : (
                      <Zap className="w-3.5 h-3.5" style={{ color: theme.primaryHex }} aria-hidden="true" />
                    )}
                  </div>
                  <div>
                    <div className="text-xs font-semibold">Neon Energy Cell</div>
                    <div className="text-[10px] text-[#7E92A4]">Universal ammo for all 5 guns</div>
                  </div>
                </div>
                <span className="text-[10px] font-mono text-[#7E92A4] shrink-0">×4 / craft</span>
              </button>
            </div>
          </section>

          {/* Scope Switching & Attachments */}
          <section className="p-4 space-y-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-sm font-semibold text-[#F1F5F8]">
                  Active scope optic
                </h2>
                <span className="text-[10px] font-mono" style={{ color: theme.primaryHex }}>
                  {activeScopeSpec.zoomLabel}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1">
                {NEON_SCOPES.map((s) => {
                  const active = scopeId === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleScopeSelect(s.id)}
                      className={`py-1.5 px-1 text-[10.5px] font-medium rounded-md border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#172330] border-[#E59A38] text-[#F1F5F8]'
                          : 'bg-[#0E1318] border-[#232E38] text-[#8C9FB0] hover:text-[#F1F5F8]'
                      }`}
                    >
                      <div className="leading-tight truncate">{s.shortName.replace(/\s*\d+(\.\d+)?×$/, '')}</div>
                      <div className="text-[9px] font-mono opacity-75">{s.zoomLabel}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-sm font-semibold text-[#F1F5F8]">
                  Armory attachments
                </h2>
                <span className="text-[10px] font-mono text-[#7E92A4]">
                  {attachments.length} mounted
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {NEON_ATTACHMENTS.map((att) => {
                  const active = attachments.includes(att.id);
                  return (
                    <button
                      key={att.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleAttachmentToggle(att.id)}
                      className={`px-2 py-1.5 rounded-md border text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#172330] border-[#E59A38] text-[#F1F5F8]'
                          : 'bg-[#0E1318] border-[#232E38] text-[#97A8B8] hover:border-[#3A4A5A]'
                      }`}
                    >
                      <div className="text-[11px] font-semibold leading-tight truncate">
                        {att.shortName}
                      </div>
                      <div className="text-[9.5px] text-[#7E92A4] leading-tight mt-0.5 capitalize">
                        {att.slot}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Realism, Sound & World Effects */}
          <section className="p-4 space-y-2.5">
            <h2 className="font-display text-sm font-semibold text-[#F1F5F8]">
              Sound &amp; world realism
            </h2>
            <div className="space-y-1.5">
              {[
                {
                  label: 'Custom .ogg sci-fi sound effects (13)',
                  checked: config.enableCustomSounds !== false,
                  onChange: (v: boolean) => setConfig((p) => ({ ...p, enableCustomSounds: v })),
                },
                {
                  label: 'World FX (sparks, steam, rings, shells)',
                  checked: config.enableWorldRealism !== false,
                  onChange: (v: boolean) => setConfig((p) => ({ ...p, enableWorldRealism: v })),
                },
                {
                  label: 'Barrel heat & overheat steam vent',
                  checked: config.enableOverheat !== false,
                  onChange: (v: boolean) => setConfig((p) => ({ ...p, enableOverheat: v })),
                },
                {
                  label: 'Rail beam shatters glass (off = safe)',
                  checked: Boolean(config.enableGlassShatter),
                  onChange: (v: boolean) => setConfig((p) => ({ ...p, enableGlassShatter: v })),
                },
                {
                  label: 'Headshot bonus damage',
                  checked: config.enableHeadshots,
                  onChange: (v: boolean) => setConfig((p) => ({ ...p, enableHeadshots: v })),
                },
                {
                  label: 'Survival crafting recipes',
                  checked: config.enableCrafting,
                  onChange: (v: boolean) => setConfig((p) => ({ ...p, enableCrafting: v })),
                },
                {
                  label: 'Scope zoom while crouching',
                  checked: config.enableScopeZoom,
                  onChange: (v: boolean) => setConfig((p) => ({ ...p, enableScopeZoom: v })),
                },
              ].map((opt) => (
                <label
                  key={opt.label}
                  className="flex items-center gap-2 text-xs text-[#C6D4E0] cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={opt.checked}
                    onChange={(e) => opt.onChange(e.target.checked)}
                    className="rounded border-[#334250] bg-[#0E1318] accent-[#E59A38]"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>

            <div className="pt-1">
              <div className="flex items-center justify-between text-[11px] text-[#97A8B8] mb-1.5">
                <span className="inline-flex items-center gap-1">
                  <Volume2 className="w-3 h-3" aria-hidden="true" />
                  Preview .ogg sound effects
                </span>
                {lastSfx && (
                  <span className="text-[9.5px] font-mono" style={{ color: theme.primaryHex }}>
                    {lastSfx}.ogg
                  </span>
                )}
              </div>
              <div className="grid grid-cols-4 gap-1">
                {SFX_PREVIEW_BUTTONS.map((btn) => (
                  <button
                    key={btn.id}
                    type="button"
                    onClick={() => triggerSfx(btn.id, 0.72)}
                    className={`py-1 px-1 text-[10px] font-medium rounded border transition-colors cursor-pointer ${
                      lastSfx === btn.id
                        ? 'bg-[#172330] border-[#E59A38] text-[#F2AD4E]'
                        : 'bg-[#0E1318] border-[#232E38] text-[#97A8B8] hover:text-[#F1F5F8] hover:border-[#3A4A5A]'
                    }`}
                  >
                    {btn.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-[11px] text-[#97A8B8] mb-1.5">Neon tracer density (mobile FPS)</div>
              <div className="grid grid-cols-3 gap-1">
                {(['low', 'balanced', 'high'] as TracerDensity[]).map((d) => (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={config.tracerDensity === d}
                    onClick={() => setConfig((p) => ({ ...p, tracerDensity: d }))}
                    className={`py-1.5 text-[11px] capitalize font-medium rounded-md border transition-colors cursor-pointer ${
                      config.tracerDensity === d
                        ? 'bg-[#E59A38]/18 border-[#E59A38]/60 text-[#F2AD4E]'
                        : 'bg-[#0E1318] border-[#232E38] text-[#8C9FB0] hover:text-[#F1F5F8]'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Export Pack */}
          <section className="p-4 space-y-3">
            <div>
              <label htmlFor="neon-pack-name" className="block text-[11px] text-[#97A8B8] mb-1">
                Add-on name
              </label>
              <input
                id="neon-pack-name"
                type="text"
                maxLength={48}
                value={config.packName}
                onChange={(e) => setConfig((p) => ({ ...p, packName: e.target.value }))}
                className="w-full px-2.5 py-1.5 text-xs bg-[#0E1318] border border-[#26323D] rounded-md text-[#F1F5F8] focus:outline-none focus:ring-2 focus:ring-[#E59A38]/35 focus:border-[#E59A38]"
              />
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
              disabled={exporting}
              onClick={() => void handleExport()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#141008] bg-[#E59A38] rounded-lg hover:bg-[#F2AD4E] disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              {exporting ? 'Packing .mcaddon…' : 'Export Neon Guns .mcaddon'}
            </button>

            {exportError && (
              <p role="alert" className="text-[11px] text-[#F07178] leading-snug">
                {exportError}
              </p>
            )}
            {exportNotice && (
              <p className="text-[11px] text-[#4ADE80] leading-snug">{exportNotice}</p>
            )}

            <p className="text-[10px] text-[#7E92A4] leading-relaxed flex items-start gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-[#4ADE80] mt-0.5" aria-hidden="true" />
              <span>
                Uses 3D attachables, bundled <span className="font-mono">.ogg</span> SFX, custom
                block &amp; stable <span className="font-mono">@minecraft/server</span>. Zero{' '}
                <span className="font-mono">player.json</span> conflicts.
              </span>
            </p>
          </section>
        </div>
      </aside>

      {/* Right Main Holographic Showcase */}
      <main className="shrink-0 w-full min-w-0 lg:flex-1 lg:h-full bg-[#0B0F16] flex flex-col overflow-y-auto">
        <div className="shrink-0 px-4 py-2.5 bg-[#0E1318] border-b border-[#232E38] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Crosshair className="w-4 h-4 shrink-0" style={{ color: theme.primaryHex }} aria-hidden="true" />
            <h1 className="font-display text-sm sm:text-base font-semibold text-[#F1F5F8] truncate">
              {activeTitle}
            </h1>
            {selectedWeapon && (
              <span className="text-[10.5px] font-mono px-2 py-0.5 rounded bg-[#151D26] border border-[#2A3744] text-[#CBD5E1]">
                {selectedWeapon.fireMode}
              </span>
            )}
            {selectedId === 'armory_table' && (
              <span className="text-[10.5px] font-mono px-2 py-0.5 rounded bg-[#151D26] border border-[#2A3744] text-[#CBD5E1]">
                Custom Block
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => void handleCopyCommand()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono rounded-md bg-[#12181E] border border-[#2A3744] text-[#F2AD4E] hover:border-[#E59A38] transition-colors cursor-pointer max-w-full"
          >
            {copiedCmd ? (
              <Check className="w-3.5 h-3.5 text-[#4ADE80] shrink-0" aria-hidden="true" />
            ) : (
              <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            )}
            <span className="truncate">{activeGiveCmd}</span>
          </button>
        </div>

        <div className="flex-1 p-4 sm:p-6 space-y-5 max-w-[920px] w-full mx-auto">
          {/* Interactive 3D / Blueprint Showcase */}
          <div className="rounded-xl overflow-hidden border border-[#232E38] bg-[#070B13] shadow-2xl">
            <div className="px-3 py-2 bg-[#0D131C] border-b border-[#1E2836] flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center p-0.5 rounded-md bg-[#090D16] border border-[#232E38]">
                <button
                  type="button"
                  aria-pressed={viewMode === '3d'}
                  onClick={() => setViewMode('3d')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded transition-colors cursor-pointer ${
                    viewMode === '3d'
                      ? 'bg-[#1C2836] text-[#F1F5F8]'
                      : 'text-[#8C9FB0] hover:text-[#F1F5F8]'
                  }`}
                >
                  <Box className="w-3 h-3" aria-hidden="true" />
                  3D Model
                </button>
                <button
                  type="button"
                  aria-pressed={viewMode === 'blueprint'}
                  onClick={() => setViewMode('blueprint')}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded transition-colors cursor-pointer ${
                    viewMode === 'blueprint'
                      ? 'bg-[#1C2836] text-[#F1F5F8]'
                      : 'text-[#8C9FB0] hover:text-[#F1F5F8]'
                  }`}
                >
                  Blueprint
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {selectedWeapon && (
                  <span className="hidden md:inline text-[10px] font-mono text-[#7E92A4] mr-1">
                    {activeLoadoutCubes.length} parts
                  </span>
                )}
                {viewMode === '3d' && (
                  <>
                    {selectedWeapon && (
                      <button
                        type="button"
                        aria-pressed={scopeAdsOpen}
                        onClick={() => {
                          setScopeAdsOpen((open) => !open);
                          triggerSfx('scope_toggle', 0.55);
                        }}
                        className={`inline-flex items-center gap-1 px-2 py-1 text-[10.5px] font-medium rounded border transition-colors cursor-pointer ${
                          scopeAdsOpen
                            ? 'bg-[#10B981]/20 border-[#10B981]/70 text-[#6EE7B7]'
                            : 'bg-[#090D16] border-[#232E38] text-[#97A8B8] hover:text-[#F1F5F8]'
                        }`}
                      >
                        <Eye className="w-3 h-3" aria-hidden="true" />
                        ADS Scope
                      </button>
                    )}
                    <button
                      type="button"
                      aria-pressed={autoSpin}
                      onClick={() => setAutoSpin((s) => !s)}
                      className={`inline-flex items-center gap-1 px-2 py-1 text-[10.5px] font-medium rounded border transition-colors cursor-pointer ${
                        autoSpin
                          ? 'bg-[#172330] border-[#38506B] text-[#DCE6EF]'
                          : 'bg-[#090D16] border-[#232E38] text-[#7E92A4] hover:text-[#F1F5F8]'
                      }`}
                    >
                      <RotateCw className="w-3 h-3" aria-hidden="true" />
                      Spin
                    </button>
                    {selectedWeapon && (
                      <button
                        type="button"
                        onClick={handleTestFire}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-[10.5px] font-semibold rounded border transition-colors cursor-pointer"
                        style={{
                          backgroundColor: `${theme.primaryHex}22`,
                          borderColor: `${theme.primaryHex}88`,
                          color: theme.primaryHex,
                        }}
                      >
                        <Zap className="w-3 h-3" aria-hidden="true" />
                        Test Fire
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>

            {viewMode === '3d' ? (
              <div className="h-[300px] sm:h-[360px] w-full">
                <NeonWeaponViewport3D
                  previewKind={previewKind}
                  weapon={selectedWeapon}
                  theme={theme}
                  loadout={loadout}
                  autoSpin={autoSpin}
                  fireSignal={fireSignal}
                  scopeAdsOpen={scopeAdsOpen}
                  enableWorldFx={config.enableWorldRealism !== false}
                />
              </div>
            ) : (
              <canvas
                ref={previewCanvasRef}
                aria-label={`Neon blueprint preview of ${activeTitle}`}
                className="w-full h-auto block max-h-[340px] object-contain"
              />
            )}
          </div>

          {/* Live Computed Stats Grid (reflects mounted Scope + Attachments!) */}
          {selectedWeapon && effectiveStats ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                {
                  label: 'Damage',
                  value:
                    selectedWeapon.pellets > 1
                      ? `${effectiveStats.damage}×${selectedWeapon.pellets} (${effectiveStats.damage * selectedWeapon.pellets})`
                      : `${effectiveStats.damage} HP`,
                },
                { label: 'Magazine', value: `${effectiveStats.magSize} cells` },
                { label: 'Range', value: `${effectiveStats.range} blocks` },
                {
                  label: 'Headshot',
                  value: config.enableHeadshots ? `${effectiveStats.headshotMult.toFixed(2)}× bonus` : 'Off',
                },
                { label: 'Reload', value: `${(effectiveStats.reloadTicks / 20).toFixed(1)}s` },
                { label: 'Spread', value: `${effectiveStats.spreadDeg.toFixed(1)}°` },
                { label: 'Heat / Shot', value: `${effectiveStats.heatPerShot.toFixed(0)}%` },
                {
                  label: 'Loadout',
                  value: `${activeScopeSpec.shortName}${effectiveStats.silenced ? ' · Quiet' : ''}${effectiveStats.hasLaserBeam ? ' · Laser' : ''}`,
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="p-3 rounded-lg bg-[#12181E] border border-[#232E38]"
                >
                  <div className="text-[10px] uppercase tracking-wider text-[#7E92A4]">
                    {stat.label}
                  </div>
                  <div className="mt-1 text-xs sm:text-sm font-mono font-semibold text-[#F1F5F8] tabular-nums">
                    {stat.value}
                  </div>
                </div>
              ))}
            </div>
          ) : selectedId === 'armory_table' ? (
            <div className="p-4 rounded-lg bg-[#12181E] border border-[#232E38] text-xs text-[#C6D4E0] leading-relaxed">
              Place the glowing <span className="text-[#F1F5F8] font-medium">Armory Workbench</span>{' '}
              in your base. Right-click / tap it while holding a Scope or Attachment to weld it onto
              your gun, tap with a gun to cycle optics &amp; inspect its loadout, or tap empty-handed
              with Copper + Redstone + Amethyst to forge 4× Neon Energy Cells on the spot.
            </div>
          ) : (
            <div className="p-4 rounded-lg bg-[#12181E] border border-[#232E38] text-xs text-[#C6D4E0] leading-relaxed">
              One universal glowing ammo cell powers all 5 sci-fi weapons — zero inventory clutter
              with 5 separate bullet types. Craft 4 cells at a time using Amethyst, Copper,
              Redstone, and Iron, or forge them at your Armory Workbench.
            </div>
          )}

          {/* Crafting Recipe + In-Game Controls */}
          <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] gap-4">
            <MinecraftCraftingGrid
              title="Crafting table recipe"
              pattern={activeRecipe.pattern}
              keyMap={activeRecipe.key}
              resultName={activeTitle}
              resultId={
                selectedId === 'armory_table'
                  ? ARMORY_TABLE_BLOCK_ID
                  : selectedId === 'energy_cell'
                    ? ENERGY_CELL_ITEM_ID
                    : `${NEON_NAMESPACE}:${selectedId}`
              }
              resultCount={activeRecipe.count}
              resultIconUrl={rosterIcons[selectedId]}
              accentHex={theme.primaryHex}
              enabled={config.enableCrafting}
            />

            <div className="p-4 rounded-lg bg-[#12181E] border border-[#232E38] space-y-2">
              <h2 className="text-xs font-semibold text-[#F1F5F8]">In-game controls &amp; realism</h2>
              <ul className="text-xs text-[#97A8B8] space-y-1.5 leading-snug">
                <li>
                  <span className="text-[#F1F5F8] font-medium">Glow Core Kit:</span> Tap anywhere
                  to swap live between Neon Tech, Synthwave, Reactor Lime, Plasma Amber &amp; Ultraviolet.
                </li>
                <li>
                  <span className="text-[#F1F5F8] font-medium">Tap / Use:</span> Fires beam with
                  glow-matched flash, shell casing &amp; shockwave ring.
                </li>
                <li>
                  <span className="text-[#F1F5F8] font-medium">Sneak + Hold:</span> Engages mounted
                  scope zoom, HUD reticle &amp; Thermal Night Vision.
                </li>
                <li>
                  <span className="text-[#F1F5F8] font-medium">Scope Switcher:</span> Tap the kit
                  to cycle Iron / Holo 1.25× / Tactical 2× / Thermal 4×.
                </li>
                <li>
                  <span className="text-[#F1F5F8] font-medium">World impacts:</span> Ricochet sparks
                  on stone/metal, steam hiss on water, overheat vent smoke.
                </li>
              </ul>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
