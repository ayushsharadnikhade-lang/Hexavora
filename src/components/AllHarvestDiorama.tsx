import { useEffect, useRef, useState } from 'react';
import { Compass, RotateCcw, Sparkles, Sprout, Trees, Zap } from 'lucide-react';
import type { AllHarvestConfig } from '../mc/allHarvest';

export type DioramaMode = 'vein' | 'tree' | 'crop' | 'grave';

interface AllHarvestDioramaProps {
  config: AllHarvestConfig;
  mode: DioramaMode;
  onModeChange: (mode: DioramaMode) => void;
}

interface FloatingParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

interface IsoTile {
  x: number;
  y: number;
  z: number;
  top: string;
  left: string;
  right: string;
  accent?: string;
}

const DEMO_TABS: { id: DioramaMode; label: string; shortLabel: string; Icon: typeof Zap }[] = [
  { id: 'vein', label: 'Vein Miner', shortLabel: 'Vein', Icon: Sparkles },
  { id: 'tree', label: 'Tree Chopper', shortLabel: 'Tree', Icon: Trees },
  { id: 'crop', label: 'Crop Sweeper', shortLabel: 'Crop', Icon: Sprout },
  { id: 'grave', label: 'Soul Grave', shortLabel: 'Grave', Icon: Compass },
];

export function AllHarvestDiorama({
  config,
  mode,
  onModeChange,
}: AllHarvestDioramaProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [actionText, setActionText] = useState<string>('Click Run Demo to watch it chain-break live');
  const [stepProgress, setStepProgress] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [graveTeleported, setGraveTeleported] = useState<boolean>(false);

  const particlesRef = useRef<FloatingParticle[]>([]);
  const progressRef = useRef<number>(0);
  const playingRef = useRef<boolean>(false);

  const resetDemo = () => {
    setStepProgress(0);
    progressRef.current = 0;
    setIsPlaying(false);
    playingRef.current = false;
    setGraveTeleported(false);
    particlesRef.current = [];
    if (mode === 'vein') {
      setActionText('Click Mine Vein to chain-break connected ores');
    } else if (mode === 'tree') {
      setActionText('Click Chop Trunk to fell the tree & auto-replant');
    } else if (mode === 'crop') {
      setActionText('Click Sweep Crops to harvest & replant sprouts');
    } else {
      setActionText('Click Simulate Death to drop a Soul Gravestone');
    }
  };

  useEffect(() => {
    resetDemo();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  const spawnBurst = (cx: number, cy: number, color: string, count = 10) => {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.5;
      const spd = 0.9 + Math.random() * 2.2;
      particlesRef.current.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 1.2,
        color,
        size: 2.5 + Math.random() * 2.5,
        life: 0,
        maxLife: 34 + Math.random() * 20,
      });
    }
  };

  const triggerDemo = () => {
    if (mode === 'grave' && stepProgress >= 1) {
      setGraveTeleported(true);
      setActionText('Grave Key Recall: Teleported back safely to your gravestone (0m)');
      spawnBurst(430, 146, '#38BDF8', 18);
      return;
    }
    setStepProgress(0);
    progressRef.current = 0;
    setGraveTeleported(false);
    setIsPlaying(true);
    playingRef.current = true;
    particlesRef.current = [];
    if (mode === 'vein') {
      setActionText(
        config.enableAutoSmelt
          ? 'Chain-mining ore vein with Auto-Smelt embers…'
          : 'Chain-mining connected Diamond Ore vein…'
      );
    } else if (mode === 'tree') {
      setActionText('Felling Oak trunk & clearing adjacent leaves…');
    } else if (mode === 'crop') {
      setActionText('Sweeping mature wheat patch…');
    } else {
      setActionText('Player fell — spawning Soul Gravestone & Grave Key…');
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 860;
    const H = 310;
    canvas.width = W;
    canvas.height = H;

    let rafId = 0;
    let frame = 0;
    let lastStage = -1;

    const drawIsoCube = (
      cx: number,
      cy: number,
      tileW: number,
      tileH: number,
      depthH: number,
      tile: IsoTile,
      alpha = 1
    ) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      const hw = tileW / 2;
      const hh = tileH / 2;

      // Top face
      ctx.beginPath();
      ctx.moveTo(cx, cy - hh);
      ctx.lineTo(cx + hw, cy);
      ctx.lineTo(cx, cy + hh);
      ctx.lineTo(cx - hw, cy);
      ctx.closePath();
      ctx.fillStyle = tile.top;
      ctx.fill();

      // Left face
      ctx.beginPath();
      ctx.moveTo(cx - hw, cy);
      ctx.lineTo(cx, cy + hh);
      ctx.lineTo(cx, cy + hh + depthH);
      ctx.lineTo(cx - hw, cy + depthH);
      ctx.closePath();
      ctx.fillStyle = tile.left;
      ctx.fill();

      // Right face
      ctx.beginPath();
      ctx.moveTo(cx + hw, cy);
      ctx.lineTo(cx, cy + hh);
      ctx.lineTo(cx, cy + hh + depthH);
      ctx.lineTo(cx + hw, cy + depthH);
      ctx.closePath();
      ctx.fillStyle = tile.right;
      ctx.fill();

      // Crisp edge hairline
      ctx.strokeStyle = 'rgba(0,0,0,0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(cx, cy - hh);
      ctx.lineTo(cx + hw, cy);
      ctx.lineTo(cx, cy + hh);
      ctx.lineTo(cx - hw, cy);
      ctx.closePath();
      ctx.stroke();

      // Optional ore / rune pixel accent
      if (tile.accent) {
        ctx.fillStyle = tile.accent;
        ctx.fillRect(cx - 5, cy - 3, 4, 4);
        ctx.fillRect(cx + 2, cy - 1, 3, 3);
        ctx.fillRect(cx - 8, cy + 7, 4, 4);
        ctx.fillRect(cx + 5, cy + 9, 4, 3);
      }

      ctx.restore();
    };

    const project = (x: number, y: number, z: number) => {
      const tileW = 46;
      const tileH = 23;
      const depthH = 24;
      const sx = W / 2 + (x - z) * (tileW / 2);
      const sy = 205 + (x + z) * (tileH / 2) - y * depthH;
      return { sx, sy, tileW, tileH, depthH };
    };

    const render = () => {
      frame++;

      if (playingRef.current) {
        const next = Math.min(1, progressRef.current + 0.022);
        progressRef.current = next;
        setStepProgress(next);

        const stage = Math.floor(next * 8);
        if (stage !== lastStage && stage > 0 && stage <= 7) {
          lastStage = stage;
          const p = project(0, 1.5, 0);
          const col =
            mode === 'vein'
              ? config.enableAutoSmelt
                ? '#FB923C'
                : '#38BDF8'
              : mode === 'tree'
                ? '#4ADE80'
                : mode === 'crop'
                  ? '#FACC15'
                  : '#67E8F9';
          spawnBurst(p.sx + (Math.random() - 0.5) * 90, p.sy + (Math.random() - 0.5) * 40, col, 6);
        }

        if (next >= 1) {
          playingRef.current = false;
          setIsPlaying(false);
          if (mode === 'vein') {
            setActionText(
              `Vein Mined 9× Diamond Ore${config.enableAutoSmelt ? ' (Auto-Smelt)' : ''}${config.enableMagnetDrops ? ' · Pulled to player' : ''}`
            );
          } else if (mode === 'tree') {
            setActionText(
              `Felled 6 logs${config.enableFastLeafDecay ? ' + cleared leaves' : ''}${config.enableAutoReplant ? ' · Sapling replanted!' : ''}`
            );
          } else if (mode === 'crop') {
            setActionText(
              `Harvested 9 mature wheat${config.enableAutoReplant ? ' · Auto-replanted sprouts!' : ''}`
            );
          } else {
            setActionText('Grave placed at 142, 64, -88 · Click Key Recall to teleport');
          }
        }
      }

      const prog = progressRef.current;

      // Backdrop gradient
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      if (mode === 'grave') {
        bg.addColorStop(0, '#07111C');
        bg.addColorStop(1, '#090D14');
      } else if (mode === 'vein') {
        bg.addColorStop(0, '#0B1018');
        bg.addColorStop(1, '#11161F');
      } else {
        bg.addColorStop(0, '#0D1720');
        bg.addColorStop(1, '#0B1117');
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Subtle horizon glow
      const glowColor =
        mode === 'vein'
          ? 'rgba(56,189,248,0.12)'
          : mode === 'tree'
            ? 'rgba(74,222,128,0.12)'
            : mode === 'crop'
              ? 'rgba(250,204,21,0.11)'
              : 'rgba(56,189,248,0.16)';
      const rad = ctx.createRadialGradient(W / 2, H * 0.56, 16, W / 2, H * 0.56, 240);
      rad.addColorStop(0, glowColor);
      rad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rad;
      ctx.fillRect(0, 0, W, H);

      const tiles: { x: number; y: number; z: number; tile: IsoTile; alpha?: number }[] = [];

      // Base 3×3 ground slab
      for (let gx = -1; gx <= 1; gx++) {
        for (let gz = -1; gz <= 1; gz++) {
          let top = '#4C7C36';
          let left = '#5E4229';
          let right = '#4A331F';
          if (mode === 'vein') {
            top = '#475569';
            left = '#334155';
            right = '#1E293B';
          } else if (mode === 'crop') {
            top = '#5C3B21';
            left = '#452B17';
            right = '#362111';
          } else if (mode === 'grave') {
            top = '#3B424D';
            left = '#262C34';
            right = '#1B2027';
          }
          tiles.push({ x: gx, y: 0, z: gz, tile: { x: gx, y: 0, z: gz, top, left, right } });
        }
      }

      if (mode === 'vein') {
        const ores = [
          [0, 1, 0],
          [1, 1, 0],
          [0, 1, 1],
          [-1, 1, 0],
          [0, 2, 0],
          [1, 2, 0],
          [0, 2, -1],
          [-1, 2, 0],
          [0, 3, 0],
        ];
        const brokenCount = Math.floor(prog * ores.length);
        ores.forEach(([ox, oy, oz], idx) => {
          if (idx < brokenCount) return;
          tiles.push({
            x: ox,
            y: oy,
            z: oz,
            tile: {
              x: ox,
              y: oy,
              z: oz,
              top: '#526071',
              left: '#3B4654',
              right: '#2A333E',
              accent: config.enableAutoSmelt && idx === brokenCount ? '#FB923C' : '#38BDF8',
            },
          });
        });
      } else if (mode === 'tree') {
        const trunkCount = 4;
        const felled = Math.floor(prog * (trunkCount + 1));
        for (let ty = 1; ty <= trunkCount; ty++) {
          if (ty <= felled) continue;
          tiles.push({
            x: 0,
            y: ty,
            z: 0,
            tile: { x: 0, y: ty, z: 0, top: '#A17C53', left: '#6F4E2E', right: '#553B21' },
          });
        }
        const leafAlpha = config.enableFastLeafDecay ? Math.max(0, 1 - prog * 1.35) : 1;
        if (leafAlpha > 0.08) {
          const leafCoords = [
            [-1, 4, 0], [1, 4, 0], [0, 4, -1], [0, 4, 1],
            [-1, 4, -1], [1, 4, 1], [-1, 4, 1], [1, 4, -1],
            [0, 5, 0],
          ];
          for (const [lx, ly, lz] of leafCoords) {
            tiles.push({
              x: lx,
              y: ly,
              z: lz,
              tile: { x: lx, y: ly, z: lz, top: '#4CAF50', left: '#388E3C', right: '#2E7D32' },
              alpha: leafAlpha,
            });
          }
        }
      } else if (mode === 'grave') {
        if (prog > 0.1) {
          tiles.push({
            x: 0,
            y: 1,
            z: 0,
            tile: {
              x: 0,
              y: 1,
              z: 0,
              top: '#475569',
              left: '#2A333E',
              right: '#1B222C',
              accent: '#38BDF8',
            },
          });
        }
      }

      // Painter's sort back-to-front
      tiles.sort((a, b) => a.x + a.z - (b.x + b.z) || a.y - b.y);
      for (const item of tiles) {
        const p = project(item.x, item.y, item.z);
        drawIsoCube(p.sx, p.sy, p.tileW, p.tileH, p.depthH, item.tile, item.alpha ?? 1);
      }

      // Crop wheat overlay
      if (mode === 'crop') {
        const swept = Math.floor(prog * 9);
        let idx = 0;
        for (let gx = -1; gx <= 1; gx++) {
          for (let gz = -1; gz <= 1; gz++) {
            const p = project(gx, 0.85, gz);
            const harvested = idx < swept;
            if (!harvested) {
              ctx.fillStyle = '#EAB308';
              for (let s = -1; s <= 1; s++) {
                ctx.fillRect(p.sx + s * 6 - 1.5, p.sy - 14, 3, 18);
                ctx.fillStyle = '#FACC15';
                ctx.fillRect(p.sx + s * 6 - 2, p.sy - 18, 4, 5);
                ctx.fillStyle = '#EAB308';
              }
            } else if (config.enableAutoReplant) {
              ctx.fillStyle = '#4ADE80';
              ctx.fillRect(p.sx - 6, p.sy - 3, 3, 6);
              ctx.fillRect(p.sx + 2, p.sy - 2, 3, 5);
            }
            idx++;
          }
        }
      }

      // Replanted sapling after tree fell
      if (mode === 'tree' && prog >= 0.88 && config.enableAutoReplant) {
        const sp = project(0, 0.8, 0);
        ctx.fillStyle = '#784E28';
        ctx.fillRect(sp.sx - 2, sp.sy - 2, 4, 10);
        ctx.fillStyle = '#4ADE80';
        ctx.fillRect(sp.sx - 7, sp.sy - 10, 14, 9);
        ctx.fillStyle = '#86EFAC';
        ctx.fillRect(sp.sx - 4, sp.sy - 13, 8, 5);
      }

      // Soul Gravestone beacon beam
      if (mode === 'grave' && prog > 0.12) {
        const gp = project(0, 1.3, 0);
        const pulse = 0.25 + 0.12 * Math.sin(frame * 0.08);
        const beamGrad = ctx.createLinearGradient(gp.sx, gp.sy, gp.sx, 14);
        beamGrad.addColorStop(0, `rgba(56,189,248,${pulse + 0.25})`);
        beamGrad.addColorStop(1, 'rgba(56,189,248,0)');
        ctx.fillStyle = beamGrad;
        ctx.fillRect(gp.sx - 11, 14, 22, gp.sy - 14);

        // Floating HUD tag
        ctx.fillStyle = 'rgba(8,15,24,0.86)';
        ctx.fillRect(gp.sx - 74, 28, 148, 22);
        ctx.strokeStyle = 'rgba(56,189,248,0.55)';
        ctx.strokeRect(gp.sx - 74, 28, 148, 22);
        ctx.fillStyle = '#BAE6FD';
        ctx.font = '600 10.5px ui-monospace, SFMono-Regular, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(
          graveTeleported ? 'RECOVERED · 0m' : '142, 64, -88 · 48m NE',
          gp.sx,
          43
        );
      }

      // Update & draw particles
      const alive: FloatingParticle[] = [];
      for (const pt of particlesRef.current) {
        pt.life++;
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.vy += 0.08;
        if (pt.life < pt.maxLife) {
          const a = 1 - pt.life / pt.maxLife;
          ctx.fillStyle = pt.color;
          ctx.globalAlpha = a;
          ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
          ctx.globalAlpha = 1;
          alive.push(pt);
        }
      }
      particlesRef.current = alive;

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, [mode, config.enableAutoSmelt, config.enableFastLeafDecay, config.enableAutoReplant, config.enableMagnetDrops, graveTeleported]);

  const primaryLabel =
    mode === 'vein'
      ? 'Mine Vein'
      : mode === 'tree'
        ? 'Chop Trunk'
        : mode === 'crop'
          ? 'Sweep Crops'
          : stepProgress >= 1
            ? 'Key Recall'
            : 'Simulate Death';

  return (
    <div className="rounded-xl overflow-hidden border border-[#232E38] bg-[#070B13] shadow-2xl">
      <div className="px-3 py-2 bg-[#0D131C] border-b border-[#1E2836] flex flex-wrap items-center justify-between gap-2">
        <div className="grid grid-cols-4 sm:inline-flex items-center p-0.5 rounded-md bg-[#090D16] border border-[#232E38] w-full sm:w-auto">
          {DEMO_TABS.map(({ id, label, shortLabel, Icon }) => {
            const active = mode === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => onModeChange(id)}
                className={`inline-flex items-center justify-center gap-1.5 px-2 sm:px-2.5 py-1 text-[11px] font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
                  active ? 'bg-[#1C2836] text-[#F1F5F8]' : 'text-[#8C9FB0] hover:text-[#F1F5F8]'
                }`}
              >
                <Icon className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span className="sm:hidden">{shortLabel}</span>
                <span className="hidden sm:inline">{label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 w-full sm:w-auto justify-end">
          <button
            type="button"
            onClick={resetDemo}
            className="inline-flex items-center gap-1 px-2 py-1 text-[10.5px] font-medium rounded border border-[#232E38] bg-[#090D16] text-[#97A8B8] hover:text-[#F1F5F8] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" aria-hidden="true" />
            Reset
          </button>
          <button
            type="button"
            onClick={triggerDemo}
            disabled={isPlaying}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[10.5px] font-semibold rounded bg-[#22C55E] text-[#052010] hover:bg-[#4ADE80] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Zap className="w-3 h-3" aria-hidden="true" />
            {primaryLabel}
          </button>
        </div>
      </div>

      <div className="relative bg-[#090D14]">
        <canvas
          ref={canvasRef}
          aria-label={`Interactive AllHarvest ${mode} preview`}
          onClick={triggerDemo}
          className="w-full h-auto block cursor-pointer"
        />
        <div className="px-3 py-2 bg-[#0A0F17] border-t border-[#1C2633] flex items-center justify-between gap-2 text-[11px] font-mono text-[#CBD5E1]">
          <span className="truncate">{actionText}</span>
          <span className="text-[#4ADE80] shrink-0 tabular-nums">
            {Math.round(stepProgress * 100)}%
          </span>
        </div>
      </div>
    </div>
  );
}
