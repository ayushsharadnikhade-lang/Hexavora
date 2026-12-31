import { useMemo, useState } from 'react';
import { Download, Search } from 'lucide-react';
import {
  ALL_CATEGORIES,
  BLOCK_BY_ID,
  CATEGORY_LABELS,
  MINECRAFT_BLOCKS,
  type BlockCategory,
} from '../mc/palette';
import type { VoxelGrid } from '../mc/voxelizer';

interface PalettePanelProps {
  grid: VoxelGrid;
  baseCounts: Record<string, number>;
  enabledCategories: BlockCategory[];
  disabledBlockIds: Set<string>;
  blockSwaps: Record<string, string>;
  onToggleBlock: (id: string) => void;
  onSwapBlock: (fromId: string, toId: string) => void;
  onClearSwaps: () => void;
  onEnableAll: () => void;
  onResetCustom: () => void;
  packName: string;
}

export function exportMaterialCsv(grid: VoxelGrid, title: string): void {
  const entries = Object.entries(grid.counts).sort((a, b) => b[1] - a[1]);
  const lines = ['Block Name,Bedrock ID,Category,Hex Color,Count,Stacks (64)'];
  for (const [id, count] of entries) {
    const b = BLOCK_BY_ID[id];
    const name = (b?.name ?? id).replace(/"/g, '""');
    const cat = b ? CATEGORY_LABELS[b.category] : 'Other';
    const hex = b?.hex ?? '';
    const stacks = Math.ceil(count / 64);
    lines.push(`"${name}","${id}","${cat}","${hex}",${count},${stacks}`);
  }
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${(title || 'structure').toLowerCase().replace(/[^a-z0-9]+/g, '_')}_materials.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function PalettePanel({
  grid,
  baseCounts,
  enabledCategories,
  disabledBlockIds,
  blockSwaps,
  onToggleBlock,
  onSwapBlock,
  onClearSwaps,
  onEnableAll,
  onResetCustom,
  packName,
}: PalettePanelProps) {
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'used' | BlockCategory>('all');

  const swapCount = Object.keys(blockSwaps).length;

  const sortedOptions = useMemo(
    () => [...MINECRAFT_BLOCKS].sort((a, b) => a.name.localeCompare(b.name)),
    []
  );

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MINECRAFT_BLOCKS.map((block) => {
      const count = grid.counts[block.id] ?? 0;
      const baseCount = baseCounts[block.id] ?? 0;
      const swappedTo = blockSwaps[block.id] ?? '';
      const inCategory = enabledCategories.includes(block.category);
      const active = inCategory && !disabledBlockIds.has(block.id);
      return { block, count, baseCount, swappedTo, inCategory, active };
    })
      .filter(({ block, count, baseCount }) => {
        if (categoryFilter === 'used' && count === 0 && baseCount === 0) return false;
        if (
          categoryFilter !== 'all' &&
          categoryFilter !== 'used' &&
          block.category !== categoryFilter
        ) {
          return false;
        }
        if (q) {
          return (
            block.name.toLowerCase().includes(q) ||
            block.id.toLowerCase().includes(q) ||
            block.hex.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (categoryFilter === 'used') return b.count - a.count || b.baseCount - a.baseCount;
        if (b.count !== a.count) return b.count - a.count;
        if (b.baseCount !== a.baseCount) return b.baseCount - a.baseCount;
        return a.block.name.localeCompare(b.block.name);
      });
  }, [grid.counts, baseCounts, blockSwaps, enabledCategories, disabledBlockIds, query, categoryFilter]);

  const activeCount = MINECRAFT_BLOCKS.filter(
    (b) => enabledCategories.includes(b.category) && !disabledBlockIds.has(b.id)
  ).length;

  return (
    <main className="flex-1 overflow-y-auto bg-[#0B0F13]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-6 border-b border-[#232E38]">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#F1F5F8]">
              Block Palette &amp; Material List
            </h1>
            <p className="mt-1.5 text-sm text-[#97A8B8]">
              <span>{activeCount} of {MINECRAFT_BLOCKS.length} Bedrock blocks enabled</span>
              <span aria-hidden="true" className="mx-2 text-[#546677]">·</span>
              <span className="font-mono tabular-nums">{grid.palette.length} used in build</span>
              <span aria-hidden="true" className="mx-2 text-[#546677]">·</span>
              <span className="font-mono tabular-nums">{grid.blockCount.toLocaleString()} total blocks</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => exportMaterialCsv(grid, packName)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#F1F5F8] bg-[#12181E] border border-[#26323D] rounded-md hover:bg-[#1B242D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={onEnableAll}
              className="px-3 py-1.5 text-xs font-medium text-[#F1F5F8] bg-[#12181E] border border-[#26323D] rounded-md hover:bg-[#1B242D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Enable all
            </button>
            {swapCount > 0 && (
              <button
                type="button"
                onClick={onClearSwaps}
                className="px-3 py-1.5 text-xs font-medium text-[#E59A38] bg-[#E59A38]/15 border border-[#E59A38]/35 rounded-md hover:bg-[#E59A38]/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Clear swaps ({swapCount})
              </button>
            )}
            {disabledBlockIds.size > 0 && (
              <button
                type="button"
                onClick={onResetCustom}
                className="px-3 py-1.5 text-xs font-medium text-[#E59A38] bg-[#E59A38]/15 border border-[#E59A38]/35 rounded-md hover:bg-[#E59A38]/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Reset toggles ({disabledBlockIds.size})
              </button>
            )}
          </div>
        </div>

        {/* Search & filter bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 py-5">
          <div className="flex items-center gap-1 p-1 bg-[#12181E] border border-[#232E38] rounded-lg overflow-x-auto max-w-full">
            {(
              [
                ['all', 'All'],
                ['used', 'In Build'],
                ...ALL_CATEGORIES.map((c) => [c, CATEGORY_LABELS[c]] as const),
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setCategoryFilter(key)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  categoryFilter === key
                    ? 'bg-[#212B35] text-[#E59A38]'
                    : 'text-[#8FA2B5] hover:text-[#F1F5F8]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-64 shrink-0">
            <Search
              className="w-4 h-4 text-[#6C7D8D] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search block name or ID"
              aria-label="Search Minecraft blocks"
              className="w-full pl-9 pr-3 py-1.5 text-sm bg-[#12181E] border border-[#26323D] rounded-lg text-[#F1F5F8] placeholder:text-[#6C7D8D] focus:outline-none focus:ring-2 focus:ring-[#E59A38]/35 focus:border-[#E59A38]"
            />
          </div>
        </div>

        {/* Flat single-elevation table */}
        <div className="bg-[#12181E] border border-[#232E38] rounded-lg overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#232E38] text-xs font-medium text-[#8FA2B5]">
                <th className="py-2.5 px-4 w-12">Use</th>
                <th className="py-2.5 px-3">Block</th>
                <th className="py-2.5 px-3 hidden sm:table-cell">Bedrock ID</th>
                <th className="py-2.5 px-3 hidden lg:table-cell">Swap in build</th>
                <th className="py-2.5 px-4 text-right">Count</th>
                <th className="py-2.5 px-4 text-right hidden md:table-cell">Stacks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1B242D] text-sm">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 px-4 text-center text-sm text-[#8FA2B5]">
                    No blocks match your current filter.
                  </td>
                </tr>
              ) : (
                rows.map(({ block, count, baseCount, swappedTo, inCategory, active }) => (
                  <tr
                    key={block.id}
                    className={`transition-colors hover:bg-[#171F27] ${
                      !active ? 'opacity-45' : ''
                    }`}
                  >
                    <td className="py-2.5 px-4">
                      <input
                        type="checkbox"
                        checked={active}
                        onChange={() => onToggleBlock(block.id)}
                        disabled={!inCategory}
                        aria-label={`Include ${block.name} in block palette`}
                        className="w-4 h-4 accent-[#E59A38] rounded cursor-pointer disabled:cursor-not-allowed"
                      />
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-5 h-5 rounded-xs border border-white/15 shrink-0"
                          style={{ backgroundColor: block.hex }}
                        />
                        <span className="font-medium text-[#F1F5F8]">{block.name}</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 hidden sm:table-cell font-mono text-xs text-[#97A8B8]">
                      {block.id}
                    </td>
                    <td className="py-2 px-3 hidden lg:table-cell">
                      {baseCount > 0 || swappedTo ? (
                        <select
                          aria-label={`Replace ${block.name} with another block`}
                          value={swappedTo}
                          onChange={(e) => onSwapBlock(block.id, e.target.value)}
                          className="w-44 px-2 py-1 text-xs bg-[#0E1318] border border-[#26323D] rounded-md text-[#F1F5F8] focus:outline-none focus:ring-2 focus:ring-[#E59A38]/35 focus:border-[#E59A38]"
                        >
                          <option value="">Keep original</option>
                          {sortedOptions
                            .filter((opt) => opt.id !== block.id)
                            .map((opt) => (
                              <option key={opt.id} value={opt.id}>
                                → {opt.name}
                              </option>
                            ))}
                        </select>
                      ) : (
                        <span className="text-xs text-[#546677]">—</span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums">
                      {count > 0 ? (
                        <span className="font-medium text-[#F1F5F8]">
                          {count.toLocaleString()}
                        </span>
                      ) : swappedTo ? (
                        <span className="text-[#E59A38]">swapped</span>
                      ) : (
                        <span className="text-[#546677]">0</span>
                      )}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums hidden md:table-cell text-[#97A8B8]">
                      {count > 0 ? Math.ceil(count / 64).toLocaleString() : '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
