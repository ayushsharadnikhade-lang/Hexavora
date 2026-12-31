import React, { useMemo, useState } from 'react';
import {
  getMcItemIcon,
  summarizeRecipeIngredients,
  type McItemIconMeta,
} from '../mc/mcItemIcons';

export interface MinecraftCraftingGridProps {
  title?: string;
  pattern: readonly [string, string, string];
  keyMap: Record<string, string>;
  resultName: string;
  resultId?: string;
  resultCount?: number;
  resultIconUrl?: string;
  accentHex?: string;
  enabled?: boolean;
  shapeless?: boolean;
  compact?: boolean;
}

interface HoveredSlotInfo {
  name: string;
  id: string;
  isResult?: boolean;
  count?: number;
}

/** Crisp stepped pixel-art arrow matching Minecraft's Crafting Table GUI. */
function PixelCraftingArrow({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 22 15"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      <rect x="0" y="6" width="15" height="3" fill="#64748B" />
      <rect x="0" y="7" width="15" height="1" fill="#94A3B8" />
      <rect x="13" y="2" width="2" height="11" fill="#64748B" />
      <rect x="15" y="3" width="2" height="9" fill="#94A3B8" />
      <rect x="17" y="4" width="2" height="7" fill="#CBD5E1" />
      <rect x="19" y="5" width="2" height="5" fill="#94A3B8" />
      <rect x="21" y="6" width="1" height="3" fill="#64748B" />
    </svg>
  );
}

/**
 * Authentic dark-workshop-styled Minecraft Crafting Table GUI.
 * Renders real 16×16 pixel-art item icons inside recessed beveled slots,
 * a pixel crafting arrow, the actual crafted result slot with stacked count badge,
 * interactive Minecraft-style hover tooltips, and a compact materials summary strip.
 */
export function MinecraftCraftingGrid({
  title = 'Crafting table recipe',
  pattern,
  keyMap,
  resultName,
  resultId,
  resultCount = 1,
  resultIconUrl,
  accentHex = '#E59A38',
  enabled = true,
  shapeless = false,
  compact = false,
}: MinecraftCraftingGridProps) {
  const [hovered, setHovered] = useState<HoveredSlotInfo | null>(null);
  const [activeSlotKey, setActiveSlotKey] = useState<string | null>(null);

  const summary = useMemo(
    () => summarizeRecipeIngredients(pattern, keyMap),
    [pattern, keyMap]
  );

  const slots = useMemo(() => {
    const out: Array<{ key: string; meta: McItemIconMeta | null }> = [];
    for (let r = 0; r < 3; r++) {
      const row = pattern[r] ?? '';
      for (let c = 0; c < 3; c++) {
        const ch = row[c] ?? ' ';
        const rawId = ch !== ' ' ? keyMap[ch] : undefined;
        out.push({
          key: `${r}-${c}`,
          meta: rawId ? getMcItemIcon(rawId) : null,
        });
      }
    }
    return out;
  }, [pattern, keyMap]);

  const slotSizeClass = compact
    ? 'w-10 h-10 sm:w-[42px] sm:h-[42px]'
    : 'w-11 h-11 sm:w-[52px] sm:h-[52px]';
  const iconSizeClass = compact ? 'w-7 h-7' : 'w-8 h-8 sm:w-9 sm:h-9';
  const resultSlotClass = compact
    ? 'w-12 h-12 sm:w-[54px] sm:h-[54px]'
    : 'w-14 h-14 sm:w-[64px] sm:h-[64px]';
  const resultIconClass = compact ? 'w-9 h-9 sm:w-10 sm:h-10' : 'w-11 h-11 sm:w-12 sm:h-12';

  return (
    <div className="p-3.5 sm:p-4 rounded-xl bg-[#12181E] border border-[#232E38] flex flex-col gap-3 min-w-0">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <img
            src={getMcItemIcon('minecraft:crafting_table').dataUrl}
            alt=""
            className="w-4 h-4 shrink-0"
            style={{ imageRendering: 'pixelated' }}
          />
          <h2 className="text-xs font-semibold text-[#F1F5F8] whitespace-nowrap">
            {title}
          </h2>
          {shapeless && (
            <span className="text-[9.5px] font-mono px-1.5 py-0.5 rounded bg-[#1A242E] border border-[#2C3A48] text-[#94A3B8] shrink-0">
              Shapeless
            </span>
          )}
        </div>
        <span
          className={`text-[10px] font-mono shrink-0 ${
            enabled ? 'text-[#4ADE80]' : 'text-[#7E92A4]'
          }`}
        >
          {enabled ? `${resultCount}× Output` : 'Disabled'}
        </span>
      </div>

      {/* Beveled Minecraft Crafting GUI Panel */}
      <div
        className={`relative rounded-lg bg-[#1A2027] ${
          compact ? 'p-2 sm:p-2.5' : 'p-2.5 sm:p-3'
        } border border-[#0B0F14] shadow-[inset_1px_1px_0_#313C49,inset_-1px_-1px_0_#0D1117] transition-opacity overflow-hidden ${
          enabled ? 'opacity-100' : 'opacity-45'
        }`}
      >
        <div className={`flex items-center justify-center ${compact ? 'gap-2 sm:gap-2.5' : 'gap-2 sm:gap-3.5'} flex-nowrap`}>
          {/* 3×3 Input Grid */}
          <div
            className="grid grid-cols-3 gap-1 shrink-0"
            role="grid"
            aria-label={`Crafting grid for ${resultName}`}
          >
            {slots.map(({ key, meta }) => {
              const isSelected = activeSlotKey === key;
              return (
                <button
                  key={key}
                  type="button"
                  title={meta ? `${meta.label} (${meta.id})` : 'Empty slot'}
                  onMouseEnter={() => {
                    if (meta) {
                      setHovered({ name: meta.label, id: meta.id });
                      setActiveSlotKey(key);
                    } else {
                      setHovered(null);
                      setActiveSlotKey(null);
                    }
                  }}
                  onMouseLeave={() => {
                    setHovered(null);
                    setActiveSlotKey(null);
                  }}
                  onFocus={() => {
                    if (meta) {
                      setHovered({ name: meta.label, id: meta.id });
                      setActiveSlotKey(key);
                    }
                  }}
                  onBlur={() => {
                    setHovered(null);
                    setActiveSlotKey(null);
                  }}
                  onClick={() => {
                    if (meta) {
                      setHovered({ name: meta.label, id: meta.id });
                      setActiveSlotKey(key);
                    }
                  }}
                  className={`${slotSizeClass} relative rounded-[3px] bg-[#0F141A] flex items-center justify-center transition-colors focus:outline-none ${
                    meta ? 'cursor-pointer hover:bg-[#232D38]' : 'cursor-default'
                  } ${
                    isSelected
                      ? 'shadow-[inset_2px_2px_0_#090C10,inset_-2px_-2px_0_#526478,0_0_0_1px_#E2E8F0]'
                      : 'shadow-[inset_2px_2px_0_#090C10,inset_-2px_-2px_0_#2F3A47]'
                  }`}
                >
                  {meta && (
                    <img
                      src={meta.dataUrl}
                      alt={meta.label}
                      draggable={false}
                      className={`${iconSizeClass} select-none pointer-events-none drop-shadow-[0_1px_1px_rgba(0,0,0,0.65)]`}
                      style={{ imageRendering: 'pixelated' }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Pixel-Art Crafting Arrow */}
          <div className="shrink-0 flex flex-col items-center justify-center px-0.5">
            <PixelCraftingArrow className={compact ? 'w-5 h-3.5' : 'w-6 h-4 sm:w-8 sm:h-5'} />
          </div>

          {/* Beveled Result Output Slot */}
          <button
            type="button"
            title={`${resultName}${resultCount > 1 ? ` ×${resultCount}` : ''}${resultId ? ` (${resultId})` : ''}`}
            onMouseEnter={() => {
              setHovered({
                name: resultName,
                id: resultId ?? 'Custom Item',
                isResult: true,
                count: resultCount,
              });
              setActiveSlotKey('result');
            }}
            onMouseLeave={() => {
              setHovered(null);
              setActiveSlotKey(null);
            }}
            onFocus={() => {
              setHovered({
                name: resultName,
                id: resultId ?? 'Custom Item',
                isResult: true,
                count: resultCount,
              });
              setActiveSlotKey('result');
            }}
            onBlur={() => {
              setHovered(null);
              setActiveSlotKey(null);
            }}
            onClick={() => {
              setHovered({
                name: resultName,
                id: resultId ?? 'Custom Item',
                isResult: true,
                count: resultCount,
              });
              setActiveSlotKey('result');
            }}
            className={`${resultSlotClass} shrink-0 relative rounded-[4px] bg-[#121922] flex items-center justify-center cursor-pointer transition-all hover:bg-[#1E2936] focus:outline-none`}
            style={{
              boxShadow:
                activeSlotKey === 'result'
                  ? `inset 2px 2px 0 #080B0F, inset -2px -2px 0 #64748B, 0 0 0 1px ${accentHex}, 0 0 18px ${accentHex}38`
                  : `inset 2px 2px 0 #080B0F, inset -2px -2px 0 #3A4757, 0 0 14px ${accentHex}1F`,
            }}
          >
            {resultIconUrl ? (
              <img
                src={resultIconUrl}
                alt={resultName}
                draggable={false}
                className={`${resultIconClass} object-contain select-none pointer-events-none drop-shadow-[0_2px_3px_rgba(0,0,0,0.75)]`}
                style={{ imageRendering: 'pixelated' }}
              />
            ) : (
              <span className="text-[10px] font-mono text-[#CBD5E1] text-center px-1 leading-tight">
                {resultName}
              </span>
            )}
            {resultCount > 1 && (
              <span
                className="absolute bottom-0.5 right-1 font-mono text-xs sm:text-[13px] font-extrabold text-white leading-none select-none pointer-events-none"
                style={{ textShadow: '1.5px 1.5px 0 #111827, -1px -1px 0 #111827' }}
              >
                {resultCount}
              </span>
            )}
          </button>
        </div>

        {/* Live Minecraft-Style Slot Readout / Tooltip Bar */}
        <div
          className="mt-2.5 min-h-[28px] px-2.5 py-1 rounded bg-[#100614]/90 border border-[#3B1764]/80 flex items-center justify-between gap-2 text-[11px]"
          aria-live="polite"
        >
          {hovered ? (
            <>
              <span
                className="font-semibold truncate"
                style={{ color: hovered.isResult ? accentHex : '#F8FAFC' }}
              >
                {hovered.name}
                {hovered.count && hovered.count > 1 ? ` ×${hovered.count}` : ''}
              </span>
              <span className="font-mono text-[10px] text-[#A5B4FC] truncate shrink-0 max-w-[55%]">
                {hovered.id}
              </span>
            </>
          ) : (
            <>
              <span className="text-[#CBD5E1] truncate">
                Creates <strong className="text-[#F8FAFC]">{resultName}</strong>
                {resultCount > 1 ? ` (×${resultCount})` : ''}
              </span>
              {!compact && (
                <span className="text-[10px] text-[#7E92A4] shrink-0">
                  Hover or tap slot
                </span>
              )}
            </>
          )}
        </div>
      </div>

      {/* Total Materials Needed Strip */}
      {summary.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 pt-0.5">
          {summary.map(({ meta, count }) => (
            <div
              key={meta.id}
              className="inline-flex items-center gap-1.5 text-[11px] text-[#CBD5E1]"
              title={meta.id}
            >
              <img
                src={meta.dataUrl}
                alt=""
                className="w-4 h-4 shrink-0"
                style={{ imageRendering: 'pixelated' }}
              />
              <span className="truncate max-w-[120px]">{meta.label}</span>
              <span className="font-mono text-[10px] text-[#7E92A4] tabular-nums">
                ×{count}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
