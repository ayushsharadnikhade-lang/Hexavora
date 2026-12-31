import { useEffect, useRef, useState } from 'react';
import { BLOCK_BY_ID } from '../mc/palette';
import type { VoxelGrid } from '../mc/voxelizer';

interface BlueprintView2DProps {
  grid: VoxelGrid;
  showGrid: boolean;
}

export function BlueprintView2D({ grid, showGrid }: BlueprintView2DProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hovered, setHovered] = useState<{
    x: number;
    y: number;
    blockId: string;
  } | null>(null);

  const { width, height, cells } = grid.blueprint;
  const cellSize = Math.max(8, Math.min(24, Math.floor(540 / Math.max(width, height, 1))));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = width * cellSize;
    canvas.height = height * cellSize;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isLightMono =
      (grid.counts['minecraft:end_rod'] ?? 0) > grid.blockCount * 0.5 && grid.blockCount > 0;

    // Subtle transparency checkerboard (dark slate for glowing ivory End Rods so every dot pops clearly)
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        ctx.fillStyle = isLightMono
          ? (x + y) % 2 === 0
            ? '#18232D'
            : '#1F2C38'
          : (x + y) % 2 === 0
          ? '#EEF2EF'
          : '#E3E9E4';
        ctx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);

        const id = cells[y * width + x];
        if (!id) continue;
        const block = BLOCK_BY_ID[id];
        ctx.fillStyle = block ? block.hex : '#888888';
        ctx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);
      }
    }

    if (showGrid && cellSize >= 8) {
      ctx.strokeStyle = isLightMono
        ? 'rgba(255, 255, 255, 0.09)'
        : 'rgba(24, 32, 27, 0.16)';
      ctx.lineWidth = 1;
      for (let x = 0; x <= width; x++) {
        ctx.beginPath();
        ctx.moveTo(x * cellSize + 0.5, 0);
        ctx.lineTo(x * cellSize + 0.5, height * cellSize);
        ctx.stroke();
      }
      for (let y = 0; y <= height; y++) {
        ctx.beginPath();
        ctx.moveTo(0, y * cellSize + 0.5);
        ctx.lineTo(width * cellSize, y * cellSize + 0.5);
        ctx.stroke();
      }
      // Every 8 blocks emphasize chunk-helper drafting line
      ctx.strokeStyle = isLightMono
        ? 'rgba(130, 196, 158, 0.34)'
        : 'rgba(47, 111, 78, 0.38)';
      ctx.lineWidth = 1.5;
      for (let x = 0; x <= width; x += 8) {
        ctx.beginPath();
        ctx.moveTo(x * cellSize + 0.5, 0);
        ctx.lineTo(x * cellSize + 0.5, height * cellSize);
        ctx.stroke();
      }
      for (let y = 0; y <= height; y += 8) {
        ctx.beginPath();
        ctx.moveTo(0, y * cellSize + 0.5);
        ctx.lineTo(width * cellSize, y * cellSize + 0.5);
        ctx.stroke();
      }
    }
  }, [width, height, cells, cellSize, showGrid, grid.blockCount, grid.counts]);

  const handleMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = Math.floor(((e.clientX - rect.left) / rect.width) * width);
    const py = Math.floor(((e.clientY - rect.top) / rect.height) * height);
    if (px < 0 || px >= width || py < 0 || py >= height) {
      setHovered(null);
      return;
    }
    const id = cells[py * width + px];
    if (!id) {
      setHovered(null);
      return;
    }
    setHovered({ x: px, y: height - 1 - py, blockId: id });
  };

  const hoveredBlock = hovered ? BLOCK_BY_ID[hovered.blockId] : null;

  return (
    <div className="flex flex-col items-center gap-3 max-w-full max-h-full">
      <div className="p-2 bg-[#12181E] border border-[#26323D] rounded-lg shadow-lg max-w-full max-h-[68vh] overflow-auto">
        <canvas
          ref={canvasRef}
          onMouseMove={handleMove}
          onMouseLeave={() => setHovered(null)}
          data-testid="blueprint-canvas"
          aria-label="2D block blueprint preview"
          className="block max-w-full h-auto cursor-crosshair"
          style={{ imageRendering: 'pixelated' }}
        />
      </div>

      <div className="h-6 flex items-center gap-2 text-xs text-[#97A8B8]">
        {hovered && hoveredBlock ? (
          <>
            <span
              className="w-3.5 h-3.5 rounded-xs border border-white/20 shrink-0"
              style={{ backgroundColor: hoveredBlock.hex }}
            />
            <span className="font-medium text-[#F1F5F8]">{hoveredBlock.name}</span>
            <span aria-hidden="true" className="text-[#546677]">·</span>
            <span className="font-mono text-[11px]">{hoveredBlock.id}</span>
            <span aria-hidden="true" className="text-[#546677]">·</span>
            <span className="font-mono tabular-nums text-[#E59A38]">
              X:{hovered.x} Y:{hovered.y}
            </span>
          </>
        ) : (
          <span>Hover over any block to inspect its Minecraft ID and coordinates</span>
        )}
      </div>
    </div>
  );
}

/** Generate a downloadable high-res PNG blueprint sheet with gridlines and material legend. */
export function exportBlueprintPng(grid: VoxelGrid, title: string): void {
  const { width, height, cells } = grid.blueprint;
  const cell = Math.max(10, Math.min(28, Math.floor(800 / Math.max(width, height, 1))));
  const pad = 28;
  const entries = Object.entries(grid.counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 18);
  const legendWidth = 260;

  const canvas = document.createElement('canvas');
  canvas.width = pad * 2 + width * cell + legendWidth;
  canvas.height = Math.max(pad * 2 + 44 + height * cell, pad * 2 + 72 + entries.length * 24);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Header
  ctx.fillStyle = '#18201B';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(title || 'Hexavora Structure', pad, pad + 18);
  ctx.fillStyle = '#526056';
  ctx.font = '13px monospace';
  ctx.fillText(
    `${grid.sizeX}x${grid.sizeY}x${grid.sizeZ} · ${grid.blockCount.toLocaleString()} blocks · ${grid.palette.length} block types`,
    pad,
    pad + 38
  );

  const gx = pad;
  const gy = pad + 54;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#F2F5F3' : '#E8EDE9';
      ctx.fillRect(gx + x * cell, gy + y * cell, cell, cell);
      const id = cells[y * width + x];
      if (!id) continue;
      const b = BLOCK_BY_ID[id];
      ctx.fillStyle = b ? b.hex : '#888';
      ctx.fillRect(gx + x * cell, gy + y * cell, cell, cell);
    }
  }

  ctx.strokeStyle = 'rgba(24, 32, 27, 0.2)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= width; x++) {
    ctx.beginPath();
    ctx.moveTo(gx + x * cell, gy);
    ctx.lineTo(gx + x * cell, gy + height * cell);
    ctx.stroke();
  }
  for (let y = 0; y <= height; y++) {
    ctx.beginPath();
    ctx.moveTo(gx, gy + y * cell);
    ctx.lineTo(gx + width * cell, gy + y * cell);
    ctx.stroke();
  }

  // Material legend
  const lx = gx + width * cell + 24;
  ctx.fillStyle = '#18201B';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('Top Materials', lx, gy + 12);

  entries.forEach(([id, count], idx) => {
    const b = BLOCK_BY_ID[id];
    const ry = gy + 28 + idx * 24;
    ctx.fillStyle = b ? b.hex : '#888';
    ctx.fillRect(lx, ry, 14, 14);
    ctx.strokeStyle = 'rgba(0,0,0,0.2)';
    ctx.strokeRect(lx, ry, 14, 14);

    ctx.fillStyle = '#18201B';
    ctx.font = '12px sans-serif';
    ctx.fillText(b ? b.name : id, lx + 22, ry + 11);

    ctx.fillStyle = '#526056';
    ctx.font = '12px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(count.toLocaleString(), canvas.width - pad, ry + 11);
    ctx.textAlign = 'left';
  });

  const url = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = url;
  a.download = `${(title || 'structure').toLowerCase().replace(/[^a-z0-9]+/g, '_')}_blueprint.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
